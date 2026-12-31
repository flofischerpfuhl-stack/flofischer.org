import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Build one distant canopy per Blender prototype from the actual leaf positions.
// Keep the original trees around the visitor and the detailed entrance linden.
function treeLevels(scene) {
  const proxies = new Map();
  const trees = scene.children.filter(n => n.name.startsWith("Laubbaum"));
  for (const tree of trees) {
    const key = tree.children[0]?.geometry;
    if (!key) continue;
    if (!proxies.has(key)) {
      const pieces = [], centers = [];
      const add = (geometry, color) => {
        geometry.deleteAttribute("uv");
        const colors = new Float32Array(geometry.attributes.position.count * 3);
        for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
        geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
        pieces.push(geometry);
      };
      for (const part of tree.children) {
        const color = part.material.color;
        if (part.material.name === "Rinde") {
          add(new T.CylinderGeometry(.13, .32, 7, 7).toNonIndexed().translate(0, 3.5, 0), color);
          continue;
        }
        const points = part.geometry.attributes.position;
        for (let i = 0; i < points.count; i += 43) {
          const point = new T.Vector3().fromBufferAttribute(points, i);
          if (centers.some(c => c.distanceToSquared(point) < 2.4)) continue;
          centers.push(point);
          add(new T.IcosahedronGeometry(1.19).translate(point.x, point.y, point.z), color);
        }
      }
      proxies.set(key, new T.Mesh(mergeGeometries(pieces), new T.MeshLambertMaterial({vertexColors:true})));
    }
    const levels = new T.LOD();
    levels.position.copy(tree.position);
    levels.rotation.copy(tree.rotation);
    levels.scale.copy(tree.scale);
    tree.position.set(0, 0, 0);
    tree.rotation.set(0, 0, 0);
    tree.scale.setScalar(1);
    levels.addLevel(tree, 0);
    levels.addLevel(proxies.get(key).clone(), 32 * levels.scale.x, .1);
    scene.add(levels);
  }
}

// Furniture repeated many times in Blender shares geometry. Draw identical
// opaque parts together, leaving roof visibility and glass sorting intact.
function instanceFurniture(root, roof) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.material.transparent || mesh.children.length) return;
    for (let p = mesh; p; p = p.parent) if (p.isLOD || roof.includes(p)) return;
    const key = mesh.geometry.id + "/" + mesh.material.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(mesh);
  });
  for (const group of groups.values()) {
    if (group.length < 4) continue;
    const {geometry, material} = group[0];
    const batch = new T.InstancedMesh(geometry, material, group.length);
    group.forEach((mesh, i) => {
      batch.setMatrixAt(i, mesh.matrixWorld);
      mesh.removeFromParent();
    });
    root.add(batch);
  }
}

export async function createViewer(canvas, stick, buffer, lost) {
  const coarse = matchMedia("(pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  canvas.addEventListener("webglcontextlost", lost, {once:true});
  const draco = new DRACOLoader().setDecoderPath("../fernlings/vendor/addons/libs/draco/gltf/");
  draco.setWorkerLimit(coarse ? 2 : 3);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.parseAsync(buffer, "").finally(() => draco.dispose());
  const scene = gltf.scene;
  const roof = [], views = [];
  scene.traverse(node => {
    if (node.userData.viewerCollection === "02_Halle_Dach") roof.push(node);
    if (node.isCamera) views[parseInt(node.name, 10) - 1] = node;
  });
  if (!roof.length || views.filter(Boolean).length < 6) throw Error("Modell unvollständig");
  treeLevels(scene);
  instanceFurniture(scene, roof);
  scene.add(new T.HemisphereLight(0xfffcf6, 0xffe6ce, 2.05));
  const sun = new T.DirectionalLight(0xfff0d7, 1.85);
  sun.position.set(-15, 20, 6);
  scene.add(sun);
  const perspective = new T.PerspectiveCamera(60, 1, .035, 800);
  const plan = new T.OrthographicCamera(-1, 1, 1, -1, .1, 800);
  let camera = perspective, controls, current, walking = false, frame = 0, last = 0;
  const keys = new Set(), joystick = new T.Vector2(), direction = new T.Vector3();
  const angles = new T.Euler(0, 0, 0, "YXZ");
  const held = code => Number(keys.has(code));
  const clamp = T.MathUtils.clamp;
  const roofState = (on = roof[0].visible) => {
    roof.forEach(n => { n.visible = on; });
    draw();
    return on;
  };

  // Keep the latest pointer state instead of queuing stale views behind a
  // slow GPU. Poll the previous WebGL2 fence without blocking the UI thread.
  const gl = renderer.getContext();
  let pending;
  function draw() {
    if (!frame && !canvas.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (canvas.hidden || gl.isContextLost()) return;
    if (pending) {
      if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return draw();
      gl.deleteSync(pending);
      pending = null;
    }
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (walking) {
      direction.set(held("KeyD") - held("KeyA") + joystick.x, 0,
        held("KeyS") - held("KeyW") + joystick.y).clampLength(0, 1);
      if (direction.lengthSq()) {
        direction.applyAxisAngle(T.Object3D.DEFAULT_UP, angles.y);
        camera.position.addScaledVector(direction, dt * (held("ShiftLeft") ? 4.2 : 2.35));
        draw();
      }
    } else controls.update();
    renderer.render(scene, camera);
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }

  function resize() {
    if (!current || canvas.hidden) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, aspect = w / h;
    renderer.setSize(w, h, false);
    const panel = document.getElementById("views").getBoundingClientRect();
    const shift = Math.min(.15, panel.height / h * .5);
    camera.clearViewOffset();
    if (camera === plan) {
      const width = Math.max(50, 36 * aspect / (1 - 2 * shift));
      plan.left = -width / 2;
      plan.right = width / 2;
      plan.top = width / aspect / 2;
      plan.bottom = -plan.top;
    } else {
      camera.aspect = aspect;
      camera.fov = walking ? (aspect < 1 ? 84 : 68) :
        Math.min(current === views[0] ? 88 : 94,
          T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(current.fov / 2))
          * Math.max(1, (current === views[0] ? 1.42 : 1.1) / aspect))));
    }
    camera.setViewOffset(w, h, 0, shift * h, w, h);
    camera.updateProjectionMatrix();
    draw();
  }

  function jump(i) {
    current = views[i];
    controls?.dispose();
    if (i === 0 || i === 5) walking = false;
    camera = i === 5 ? plan : perspective;
    camera.position.copy(current.position);
    camera.quaternion.copy(current.quaternion);
    camera.zoom = 1;
    controls = new OrbitControls(camera, canvas);
    controls.target.copy(current.position).addScaledVector(current.getWorldDirection(direction),
      current.userData.orbitDistance);
    controls.minDistance = .3;
    controls.maxDistance = 400;
    controls.minZoom = .3;
    controls.maxZoom = 50;
    controls.maxPolarAngle = Math.PI * .83;
    controls.enableDamping = true;
    controls.dampingFactor = .25;
    controls.rotateSpeed = .62;
    controls.addEventListener("change", draw);
    controls.update();
    roofState(i !== 5);
    walk(walking);
  }

  function walk(on) {
    walking = on;
    controls.enabled = !on;
    stop();
    if (on) {
      camera.position.y = 1.62;
      angles.setFromQuaternion(camera.quaternion, "YXZ");
      angles.x = clamp(angles.x, -.55, .55);
      angles.z = 0;
      camera.quaternion.setFromEuler(angles);
    } else {
      camera.getWorldDirection(direction);
      controls.target.copy(camera.position).addScaledVector(direction, current.userData.orbitDistance);
    }
    resize();
  }
  let look, move;
  canvas.addEventListener("pointerdown", e => {
    if (!walking || look) return;
    canvas.setPointerCapture(e.pointerId);
    look = e;
  });
  canvas.addEventListener("pointermove", e => {
    if (!walking || look?.pointerId !== e.pointerId) return;
    const speed = coarse ? .005 : .0035;
    angles.y -= (e.clientX - look.clientX) * speed;
    angles.x = clamp(angles.x - (e.clientY - look.clientY) * speed, -1.42, 1.42);
    camera.quaternion.setFromEuler(angles);
    look = e;
    draw();
  });
  canvas.addEventListener("lostpointercapture", () => { look = null; });
  function steer(e) {
    if (e.pointerId !== move) return;
    const b = stick.getBoundingClientRect();
    joystick.set(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2)
      .divideScalar(35).clampLength(0, 1);
    stick.firstChild.style.transform = `translate(${joystick.x * 32}px,${joystick.y * 32}px)`;
    draw();
  }
  function stop() {
    keys.clear();
    look = move = null;
    joystick.set(0, 0);
    stick.firstChild.style.transform = "";
  }
  stick.onpointerdown = e => {
    move = e.pointerId;
    stick.setPointerCapture(move);
    steer(e);
  };
  stick.onpointermove = steer;
  stick.onlostpointercapture = () => { move = null; joystick.set(0, 0); stick.firstChild.style.transform = ""; };
  window.addEventListener("keydown", e => {
    if (walking && !e.metaKey && !e.ctrlKey && !e.altKey) { keys.add(e.code); draw(); }
  });
  window.addEventListener("keyup", e => keys.delete(e.code));
  window.addEventListener("blur", stop);
  window.addEventListener("resize", resize);
  return {jump, resize, walk, roof:roofState, get walking() { return walking; }};
}
