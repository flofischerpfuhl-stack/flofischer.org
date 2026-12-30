/** Bounce Brigade: authored remote-controlled toys on a Concordia tournament tabletop. */
import { THREE, studioEnvironment, applyIbl, createRenderer, texture, mat, addLights, Particles, LOW_GPU, compileReady } from './three-kit.js';
import { screw, pad, pitPaint, ventPaint, haloPaint } from './tanks-foundry.js';
import { printCourt, printRailShadow, blockTrim } from './tanks-marquetry.js';
import { copySurface, surfaceQuad, surfaceTarget } from './still-surface.js';
import { EdgePass, contourValue } from './edge-pass.js';
import { CrowdInk } from './crowd-ink.js';
import { FieldKit } from './field-kit.js';
import { paintTricks } from './tanks-trickshot-3d.js';
import { RoundedBoxGeometry } from '../../vendor/three-0.170.0/RoundedBoxGeometry.js';
import { BounceArt, ToyInstances, requiredToys } from './tanks-art.js';
import { paintToy } from './tanks-paint.js';
import { TabletopWorld, TABLETOP_FOLIAGE } from './tanks-tabletop.js';
import { createShading, shadeFromUrl } from './cel-shading.js';
import { SMAAPass } from '../../vendor/three-0.170.0/postprocessing/SMAAPass.js';
import * as Profile from './profile.js';
import { W, H, T } from './tanks-levels.js';
import { safeArea, SIDE_MARGIN } from './tanks-touch.js';

const THEMES = [
  { // Fernhaven Meadows: oak blocks on a mown lawn
    ground: 't-grass', floor: 0xe2c08a, floorAlt: 0xd8b57c, tintWash: 'rgba(84,200,96,.52)', wall: 0xe0b078, wallMap: 't-wood', crate: 0xb07a45, fog: 0xcfe7f5, sky: 0xd6ecff, sun: 0xfff1d6, hemiG: 0x4f6e2c, exposure: 1.05,
  },
  { // Sunbake Dunes: sandstone blocks, canyon cracks
    ground: 't-sand', floor: 0xeac58a, floorAlt: 0xe0b87c, tintWash: 'rgba(244,190,96,.30)', wall: 0xd9a45f, wallMap: 't-stone', crate: 0xa86e3a, fog: 0xf3d6a8, sky: 0xffe3c2, sun: 0xffd29a, hemiG: 0x9a6b3a, exposure: 1.05,
  },
  { // Frostpeak: ice blocks on packed snow
    ground: 't-snow', floor: 0xe6ceaa, floorAlt: 0xdcc29c, tintWash: 'rgba(226,241,255,.74)', wall: 0x9cc8ee, wallMap: 't-wood', crate: 0x8a6a4a, fog: 0xd8e8f8, sky: 0xe0f0ff, sun: 0xffffff, hemiG: 0xb0c4d8, exposure: 0.96,
  },
  { // Ember Isles: basalt blocks, lava pools, vents
    ground: 't-lavarock', floor: 0xb08a7c, floorAlt: 0xa48074, tintWash: 'rgba(84,52,86,.46)', wall: 0x7a5a54, wallMap: 't-wood', crate: 0x5a3a2a, fog: 0x4a2a36, sky: 0xff9a6a, sun: 0xffb27a, hemiG: 0x3a1408, exposure: 1.1, lava: true,
  },
];

const TAU = Math.PI * 2;
const v3 = new THREE.Vector3();

function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
/** One toy-wood grain for every region: pale planks with long fibres, tinted per region by the material colour. */
let woodCache = null;
const woodTex = () => woodCache ??= canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#f6ead6'; g.fillRect(0, 0, w, w);
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(150,106,60,${0.1 + r() * 0.14})`; g.lineWidth = 1 + r() * 2; const y = r() * w; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 3); g.stroke(); }
  g.fillStyle = 'rgba(120,80,40,.16)'; g.fillRect(0, w - 4, w, 4);
}, [1, 1]);
/** Ice tile: pale blue with frosty streaks. */
const iceTex = () => canvasTex(128, 128, (g, w) => {
  g.fillStyle = '#cfeaf9'; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) { g.beginPath(); const y = Math.random() * w; g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 60); g.stroke(); }
  g.strokeStyle = 'rgba(120,170,210,.35)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, w - 2);
});

/** Instanced flat quads on the ground with colour and alpha per instance (tread marks, scorch, rings). */
class Decals {
  constructor(scene, max, frag) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.alpha.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAlpha', this.alpha);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'attribute float aAlpha; varying vec2 vUv; varying vec3 vC; varying float vA; void main() { vUv = uv; vC = instanceColor; vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vA; void main() { ${frag} }`,
    }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 2;
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    scene.add(this.mesh);
    this.max = max; this.n = 0; this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._up = new THREE.Vector3(0, 1, 0);
  }
  begin() { this.n = 0; }
  add(x, z, sx, sz, rot, color, alpha, y = 0.012) {
    if (this.n >= this.max) return;
    this._q.setFromAxisAngle(this._up, rot);
    this._m.compose(this._v.set(x, y, z), this._q, this._s.set(sx, 1, sz));
    this.mesh.setMatrixAt(this.n, this._m); this.mesh.setColorAt(this.n, this._c.set(color));
    this.alpha.array[this.n] = alpha; this.n++;
  }
  end() {
    const m = this.mesh;
    m.count = this.n;
    m.visible = this.n > 0;
    if (this.n) for (const attr of [m.instanceMatrix,m.instanceColor,this.alpha]) {
      attr.clearUpdateRanges(); attr.addUpdateRange(0,this.n*attr.itemSize); attr.needsUpdate = true;
    }
  }
}

class TableScenery extends THREE.Group {
  updateMatrixWorld(force) {
    if (this.visible) super.updateMatrixWorld(force);
  }
}

/**
 * The rails, grandstand, wall tops, table and floor do not move. Keep their
 * exact per-pixel camera depth so a rocket still vanishes behind a block.
 * SMAA runs once on this material-rich layer, including the little pennants.
 * Only live geometry needs another edge pass. The table marks alpha zero.
 */
class TableLayer {
  constructor(aa) {
    this.size = new THREE.Vector2();
    this.back = new TableScenery();
    this.back.name = 'Tourney scenery';
    this.dirty = true;
    this.target = surfaceTarget();
    if (aa) {
      this.smaa = new SMAAPass(1,1);
      this.smaa.renderToScreen = false;
      const blend = this.smaa.materialBlend;
      blend.toneMapped = blend.depthTest = blend.depthWrite = false;
      blend.fragmentShader=blend.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a=0.;\n}');
      this.resolved = new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
      this.ready = Promise.all([this.smaa.areaTexture,this.smaa.searchTexture].map(t=>new Promise((resolve,reject)=>{
        const image=t.image,done=()=>{t.needsUpdate=true;resolve();};
        if(image.complete&&image.naturalWidth)done();
        else {image.addEventListener('load',done,{once:true});image.addEventListener('error',()=>reject(Error('Bounce SMAA lookup image failed')),{once:true});}
      })));
    }
    this.quad = surfaceQuad((this.resolved || this.target).texture,this.target.depthTexture,{layered:aa});
  }
  capture(renderer,scene,camera) {
    if (!this.dirty) return;
    renderer.getDrawingBufferSize(this.size);
    const {x:w, y:h}=this.size;
    this.target.setSize(w,h);
    this.resolved?.setSize(w,h);
    this.smaa?.setSize(w,h);
    const hidden = scene.children.filter(o=>o.visible && !o.isLight && o !== this.back);
    for(const o of hidden)o.visible=false;
    this.back.visible=true;
    renderer.shadowMap.needsUpdate=true;
    const prev = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(this.target);
      renderer.render(scene,camera);
      this.smaa?.render(renderer,this.resolved,this.target);
      this.restore=null;
      if(this.smaa){
        // Keep the original table's depth. Its colour receives the
        // antialiased result once, so both can travel together.
        renderer.setRenderTarget(this.target);
        if(copySurface(renderer,this.resolved,this.target,false))this.restore=this.target;
      }
      this.dirty=false;
    } finally {
      renderer.setRenderTarget(prev);
      for(const o of hidden)o.visible=true;
      this.back.visible=false;
      this.quad.visible=true;
    }
  }
  dispose() {
    this.target.dispose();
    this.resolved?.dispose();
    this.smaa?.dispose();
  }
}

export class Tanks3D {
  constructor(canvas) {
    const aa = !window.__noAA && (window.devicePixelRatio || 1) < 1.5;
    this.renderer = createRenderer(canvas,{ antialias: false });
    const variant=shadeFromUrl();
    this.postAA = aa && !LOW_GPU ? new EdgePass({layered:true,figures:variant==='c'}) : null;
    this.layer = new TableLayer(aa);
    this.renderer.info.autoReset=false;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.matrixAutoUpdate = false;
    this.tricks = new FieldKit(this.scene, 304);
    this.env = studioEnvironment(this.renderer);
    this.shading = variant ? createShading(variant, { ambient: .7 }) : null; if (this.shading) this.env.userData.shading = this.shading;
    this.ink = variant==='c' ? new CrowdInk() : null;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
    this.w = 1; this.h = 1; this.frame = 0; this.session = null; this.themeKey = null; this.rev = -1; this.portrait = false;
    this.time = 0;
    this.build();
    this.scene.matrixAutoUpdate=false; // Identity, so posed actors do not update a second time.
    this.scene.add(this.layer.back, this.layer.quad);
    this.layer.back.add(this.ground, this.rug, this.floor, this.walls, this.wallCaps, this.studs, this.ice);
    this.prepared=null;this.disposed=false;this.prepareEpoch=0;
    this.art=new BounceArt();this.tabletops=new Map();this.preparing=Promise.resolve();
    const vp = new THREE.Matrix4(), out = { x: 0, y: 0, s: 1 };
    this.viewProjection=vp;
    this._proj = (x, y, h = 0) => {
      // The board camera only changes on resize. Its x+1 sample uses the
      // same homogeneous coordinates shifted by the first matrix column.
      const m = vp.elements;
      x -= W/2; y -= H/2;
      const a=m[0]*x + m[4]*h + m[8]*y + m[12];
      const b=m[1]*x + m[5]*h + m[9]*y + m[13];
      const c=m[3]*x + m[7]*h + m[11]*y + m[15];
      out.x=(a/c+1)*this.w*.5; out.y=(1-b/c)*this.h*.5;
      const dx=((a+m[0])/(c+m[3])+1)*this.w*.5-out.x;
      const dy=(1-(b+m[1])/(c+m[3]))*this.h*.5-out.y;
      out.s=Math.sqrt(dx*dx+dy*dy);
      return out;
    };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3), hit = new THREE.Vector3(), gp = { x: 0, y: 0 };
    // the cursor is read at turret height, so aiming feels right on the tilted view
    this.groundAt = (sx, sy) => {
      ndc.set((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      if (!ray.ray.intersectPlane(plane, hit)) return null;
      gp.x = hit.x + W / 2; gp.y = hit.z + H / 2; return gp;
    };
    // screen directions (right, down) → arena directions, for the stick and the keys on a turned camera
    const dir = { x: 0, y: 0 };
    this.dirFn = (mx, my) => {
      if (!this.portrait) { dir.x = mx; dir.y = my; return dir; }
      dir.x = -my; dir.y = mx; return dir;
    };
  }
  projectFn() { return this._proj; }

  build() {
    const s = this.scene;
    this.lights = addLights(s, { intensity: 2.5, ambient: 1.1, dir: [-6, 14, 8], shadowBox: 13, mapSize: LOW_GPU ? 1024 : 2048 });
    this.lights.light.shadow.bias = -0.0008;
    this.geo = {
      rbox: new RoundedBoxGeometry(1, 1, 1, 2, 0.18),
      block: new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
      dome: (() => { const g = new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2); return g; })(),
      tube: new THREE.CylinderGeometry(1, 1, 1, 14),
      wheel: new THREE.CylinderGeometry(1, 1, 1, 16),
      ball: new THREE.SphereGeometry(1, 14, 10),
      ring: new THREE.TorusGeometry(1, 0.22, 8, 18),
      plane: new THREE.PlaneGeometry(1, 1),
    };
    // the world around the arena and the arena floor
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat(0xffffff, { roughness: 0.95 }));
    this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = -2.65; this.ground.receiveShadow = true; this.ground.renderOrder=1; s.add(this.ground);
    this.rug = new THREE.Mesh(new THREE.PlaneGeometry(40, 29), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    this.rug.rotation.x = -Math.PI / 2; this.rug.position.y = -2.64; this.rug.receiveShadow = true; this.rug.renderOrder = 1; s.add(this.rug);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat(0xffffff, { roughness: 0.9 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.floor.renderOrder=1; s.add(this.floor);
    // blocks (walls and the border ring) and crates: one instanced mesh each
    const maxBlocks = W * H + 2 * (W + H) + 8;
    this.walls = new THREE.InstancedMesh(this.geo.block, mat(0xffffff, { roughness: 0.6 }), maxBlocks);
    this.walls.castShadow = this.walls.receiveShadow = true; s.add(this.walls);
    this.wallCaps = new THREE.InstancedMesh(this.geo.block,
      new THREE.MeshPhongMaterial({map:canvasTex(128,128,pad),shininess:24}),maxBlocks);
    this.wallCaps.receiveShadow = true; s.add(this.wallCaps);
    this.studs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5,.52,1,16),
      new THREE.MeshPhongMaterial({map:canvasTex(128,128,screw),specular:0x896a41,shininess:44}),maxBlocks);
    this.studs.castShadow = this.studs.receiveShadow = true; s.add(this.studs);
    // ice, pits / lava, vents
    const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
    this.ice = new THREE.InstancedMesh(flat, mat(0xffffff, { map: iceTex(), roughness: 0.12, metalness: 0.05 }), W * H);
    this.ice.receiveShadow = true; s.add(this.ice);
    this.lavaU = { uTime: { value: 0 }, uLava: { value: 0 } };
    this.pits = new THREE.InstancedMesh(flat, new THREE.ShaderMaterial({
      uniforms: this.lavaU,
      vertexShader: 'attribute vec4 aEdge; varying vec2 vUv; varying vec3 vW; varying vec4 vEdge; void main() { vUv = uv; vEdge = aEdge; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: pitPaint,
    }), W * H);
    this.pits.position.y = 0.006; s.add(this.pits);
    this.pitEdge = new THREE.InstancedBufferAttribute(new Float32Array(W * H * 4), 4);
    this.pits.geometry = flat.clone(); this.pits.geometry.setAttribute('aEdge', this.pitEdge);
    this.vents = new THREE.InstancedMesh(flat, new THREE.ShaderMaterial({
      uniforms: { uTime: this.lavaU.uTime },
      vertexShader: 'attribute float aK; varying vec2 vUv; varying float vK; void main() { vUv = uv; vK = aK; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: ventPaint,
      transparent: true, depthWrite: false,
    }), 32);
    this.ventK = new THREE.InstancedBufferAttribute(new Float32Array(32), 1); this.ventK.setUsage(THREE.DynamicDrawUsage);
    this.vents.geometry = flat.clone(); this.vents.geometry.setAttribute('aK', this.ventK);
    this.vents.position.y = 0.008; s.add(this.vents);
    // decals: tread marks, scorch marks under wrecks and blasts
    this.treads = new Decals(s, 420, 'float e = smoothstep(0.0, 0.25, min(vUv.y, 1.0 - vUv.y)) * step(0.5, fract(vUv.x * 3.0)); gl_FragColor = vec4(vC, vA * e);');
    this.scorch = new Decals(s, 48, 'float r = length(vUv - 0.5) * 2.0; float n = 0.75 + 0.25 * sin(atan(vUv.y - 0.5, vUv.x - 0.5) * 7.0 + r * 5.0); gl_FragColor = vec4(vC, vA * (1.0 - smoothstep(0.35, 1.0, r)) * n);');
    // Pooled toy flashes, confetti and soft puffs; imported projectiles are prepared below.
    this.flames = new Particles(s, 160, this.geo.ball, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.smoke = new Particles(s, 320, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }));
    this.sparks = new Particles(s, 200, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    this.mineLight = new Particles(s, 32, this.geo.ball, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    this.shadows = new Decals(s, 40, 'float r = length(vUv - .5) * 2.0; gl_FragColor = vec4(vC, vA * (1.0 - smoothstep(.2, 1.0, r)));');
    this.crateShade = new Decals(s, W*H, 'float r = max(abs(vUv.x-.5),abs(vUv.y-.5))*2.; gl_FragColor=vec4(vC,vA*(1.-smoothstep(.42,1.,r)));');
    this.wakes = new Decals(s, 100, 'float s = smoothstep(.0,.9,vUv.x); float a = 1.-smoothstep(.0,.5,abs(vUv.y-.5)/max(s,.01)); gl_FragColor=vec4(vC,vA*a*s);');
    this.teamMarks = new Decals(s,1,haloPaint);
  }

  prefetch(session,{signal}={}) {
    const ids=[...requiredToys(session),'RUBBER_SHELL','TOURNAMENT_MINE','TIMBER_BREAK_WALL',...TABLETOP_FOLIAGE[session.L.world]];
    return this.art.library.prefetch([...ids.map(id=>({id,lod:'lo'})),{id:'MINER_HUMAN',lod:'far'}],{signal});
  }

  prepare(session,options={}) {
    const epoch=++this.prepareEpoch;
    const job=this.preparing.then(()=>this.prepareLevel(session,options,epoch));
    this.preparing=job.catch(()=>undefined);return job;
  }

  async prepareLevel(session,{onProgress,signal}={},epoch) {
    const check=()=>{signal?.throwIfAborted();if(this.disposed||epoch!==this.prepareEpoch)throw new DOMException('Bounce preparation superseded','AbortError');};
    check();await this.layer.ready;check();
    if (this.readyBoard === session.L && this.tabletop) {
      this.resetTable(session);
      return;
    }
    const art=this.art;let tabletop,newTable=false;
    try {
      await art.prepare(session,{onProgress,signal});check();
      const [shell,mine,crate]=await Promise.all(['RUBBER_SHELL','TOURNAMENT_MINE','TIMBER_BREAK_WALL'].map(id=>art.library.template(id,'lo')));
      onProgress?.({phase:'prepare',stage:'Setting up the tournament table …',done:false});
      tabletop=this.tabletops.get(session.L.world);
      if(!tabletop){tabletop=await TabletopWorld.create(art.library,session.L.world,this.env);newTable=true;}
      check();this.clearAssets();this.releaseActors();art.clearActors();
      if(newTable)this.tabletops.set(session.L.world,tabletop);
      // Only the current and most recently visited regional table retain GPU scenery.
      this.tabletops.delete(session.L.world);this.tabletops.set(session.L.world,tabletop);
      while(this.tabletops.size>2){const [key,old]=this.tabletops.entries().next().value;this.tabletops.delete(key);old.dispose();}
      this.tabletop=tabletop;
      this.layer.back.add(tabletop.root);
      this.layer.back.visible=true;
      this.layer.quad.visible=false;
      this.scene.add(tabletop.crowd.root); // Live supporters cheer over the stands.
      this.shellBatch=new ToyInstances(shell,this.scene,96);this.mineBatch=new ToyInstances(mine,this.scene,32);this.crateBatch=new ToyInstances(crate,this.scene,W*H);
      this.rev=-1;this.themeKey=null;
      this.bindSession(session);
      for(const tk of session.tanks){const actor=art.actor(tk,this.scene);this.lightActor(actor);actor.pose(tk,session);}
      applyIbl(this.scene,this.env,.65);
      this.setTheme(session,false);this.layout(session);this.rev=session.rev;
      // link every program now, in parallel, so the first frame does not block on them one by one
      await compileReady(this.renderer,this.scene,this.camera,null,4000,this.layer.target);check();
      this.readyBoard=session.L;
      onProgress?.({phase:'prepare',stage:'Tournament table ready',done:true});
    } catch(error) {if(newTable&&this.tabletop!==tabletop)tabletop?.dispose();throw error;}
  }

  warmBoard(s, view) {
    if (this.session !== s || this.disposed) return;
    this.render(s, view);
  }

  bindSession(session) {
    if (this.session) {
      delete this.session.visualMuzzle;
      delete this.session.visualMine;
    }
    this.session=this.prepared=session;
    const ringKey=Profile.profile().cosmetics?.equipped?.['tournament-ring']||'fern';
    this.ringColor=({fern:0x55b582,gold:0xe5bc55,sky:0x6ab9dc,violet:0xae89ce})[ringKey]??0x55b582;
    session.tournamentRingColor='#'+this.ringColor.toString(16).padStart(6,'0');
    session.visualMuzzle=(tk,angle)=>{
      const actor=this.art.actor(tk,this.scene),v=actor.muzzle(tk,angle,session);
      const x=v.x+W/2,y=v.z+H/2;
      // Never cosmetically launch through a wall or across another tank. The
      // unchanged simulation still decides the launch collision and every hit.
      const d=Math.hypot(x-tk.x,y-tk.y),steps=Math.max(1,Math.ceil(d/.06));
      for(let i=1;i<=steps;i++){const xx=tk.x+(x-tk.x)*i/steps,yy=tk.y+(y-tk.y)*i/steps,t=session.tile(xx,yy);if(t===T.WALL||t===T.CRATE)return null;}
      return {x:v.x,y:v.y,z:v.z};
    };
    session.visualMine=tk=>{const actor=this.art.actor(tk,this.scene);actor.pose(tk,session);const node=actor.nodes.get('RearMineSocket');if(!node)return null;const v=new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);const t=session.tile(v.x+W/2,v.z+H/2);return t===T.WALL||t===T.CRATE?null:{x:v.x,y:v.y,z:v.z};};
  }

  // Keep the table, its depth, the audience and the original crews across a
  // retry. Reinforcements can depend on player actions, so their ids cannot
  // be reused. Restore moving doors and crates from the fresh board.
  resetTable(session) {
    this.bindSession(session);
    const crew = new Set(session.tanks.map(t => t.id));
    for (const [id, actor] of this.art.actors) {
      if (crew.has(id)) actor.reset();
      else {
        this.shading?.release(actor.root);
        actor.dispose();
        this.art.actors.delete(id);
      }
    }
    for (const tk of session.tanks) this.art.actor(tk,this.scene).pose(tk,session);
    this.obstacles(session);
  }

  lightActor(actor){
    if(actor.lit)return;
    actor.lit=true;
    const mark=this.postAA?.figures && actor.id!=='TOY_GHOST';
    actor.paint=paintToy(actor,{outline:!mark});
    const layer=actor.paint?.root ?? actor.root;
    for(const material of actor.materials)material.userData.toyFinish=true;
    applyIbl(layer,this.env,.7);
    if(actor.id!=='TOY_GHOST'&&!(mark&&actor.paint))this.shading?.apply(layer,{outline:'skinned',all:true});
    if(this.ink)actor.paint?.finish(this.ink,mark?contourValue(actor.id==='TOY_HAZEL'):null);
  }
  releaseActors(){for(const a of this.art.actors.values())this.shading?.release(a.root);}

  clearAssets(){
    this.readyBoard=null;
    if(this.session){delete this.session.visualMuzzle;delete this.session.visualMine;}
    if(this.tabletop)this.tabletop.root.add(this.tabletop.crowd.root);
    this.tabletop?.root.removeFromParent();this.tabletop=null;
    this.shellBatch?.dispose();this.mineBatch?.dispose();this.crateBatch?.dispose();
    this.shellBatch=this.mineBatch=this.crateBatch=null;
    this.prepared=null;
  }

  setTheme(sess, dark) {
    const key = sess.L.world + (dark ? ':d' : '');
    if (key === this.themeKey) return;
    this.themeKey = key; this.shading?.setDark(!!dark);
    const th = THEMES[sess.L.world];
    if (this.roomWorld !== sess.L.world) {
      this.roomLook(sess.L.world);
      this.roomWorld = sess.L.world;
    }
    const fog = new THREE.Color(th.fog); if (dark) fog.multiplyScalar(0.62);
    this.scene.background = fog; this.scene.fog = new THREE.Fog(fog, (this.camDist || 28) * 1.05, (this.camDist || 28) * 2.6);
    const L = this.lights;
    L.light.color.set(th.sun); L.hemi.color.set(th.sky); L.hemi.groundColor.set(th.hemiG);
    this.renderer.toneMappingExposure = th.exposure * (dark ? 0.88 : 1);
    this.walls.material.map = woodTex();
    this.walls.material.color.set(th.wall);
    this.walls.material.roughness = 0.62; this.walls.material.metalness = 0.02;
    this.walls.material.needsUpdate = true;
    this.wallCaps.material.color.set(0xffffff);
    this.studs.material.color.set(0xffffff);
    this.lavaU.uLava.value = th.lava ? 1 : 0;
    this.rev = -1; // repaint the floor in this world's look
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** The room around the table: floorboards, a play-mat under the table and its soft contact shadow. */
  roomLook(world) {
    const R = [
      { board: ['#d9b27c', '#cfa670'], seam: '#a9804f', rug: '#79a98a', border: '#f1e6c4', dot: '#92bfa0' },
      { board: ['#9a6642', '#8f5e3c'], seam: '#6a4228', rug: '#4f9aa0', border: '#f6e3b8', dot: '#6fb4ba' },
      { board: ['#bccddc', '#b0c3d4'], seam: '#8ea5ba', rug: '#5a82b8', border: '#eaf3fb', dot: '#7fa2d0' },
      { board: ['#463548', '#3d2e40'], seam: '#2a1d2c', rug: '#6e3552', border: '#e5bc55', dot: '#8a4c6a' },
    ][world];
    const room = canvasTex(512, 512, (g, w) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = R.board[i % 2]; g.fillRect(0, i * 64, w, 64); g.fillStyle = R.seam; g.fillRect(0, i * 64, w, 3); g.fillRect(((i * 3) % 4) * 128 + 40, i * 64, 3, 64); }
    }, [140 / 20, 140 / 20]);
    const rug = canvasTex(1024, 760, (g, w, h) => {
      // A woven border catches the side light under the cabinet.
      g.fillStyle=R.rug;g.fillRect(0,0,w,h);
      const wash=g.createLinearGradient(0,0,w,h);
      wash.addColorStop(0,'#1c102556');wash.addColorStop(.52,'#fff6df1c');wash.addColorStop(1,'#0e001c72');
      g.fillStyle=wash;g.fillRect(0,0,w,h);
      g.strokeStyle=R.dot;g.lineWidth=2;
      for(let y=37;y<h;y+=54)for(let x=(y%108)*.5;x<w;x+=54){
        g.beginPath();g.moveTo(x-9,y);g.lineTo(x,y-8);g.lineTo(x+9,y);g.lineTo(x,y+8);g.closePath();g.stroke();
        g.fillStyle=R.dot;g.fillRect(x-2,y-2,4,4);
      }
      g.strokeStyle=R.border;
      for(const inset of [18,32,63,69]){
        g.lineWidth=inset===32?12:2;
        g.strokeRect(inset,inset,w-2*inset,h-2*inset);
      }
      g.lineWidth=4;g.setLineDash([6,5]);
      g.strokeRect(48,48,w-96,h-96);g.setLineDash([]);
      g.fillStyle='#fffbda10';
      for(let i=0;i<h;i+=3)g.fillRect(0,i,w,1);
      g.filter = 'blur(22px)'; g.fillStyle = 'rgba(15,10,25,.55)';
      const sx = w / 40, sz = h / 29; g.fillRect(w / 2 - 13.4 * sx, h / 2 - 9.6 * sz + 14, 26.8 * sx, 19.2 * sz); g.filter = 'none';
    });
    this.roomTex?.dispose(); this.rugTex?.dispose();
    this.roomTex = room; this.rugTex = rug;
    this.ground.material.map = room; this.ground.material.color.set(0xffffff); this.ground.material.needsUpdate = true;
    this.rug.material.map = rug; this.rug.material.needsUpdate = true;
  }

  /** Only the changing tiles need a fresh batch after a demolition. */
  obstacles(sess) {
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3();
    const open=(x,y)=>x<0||y<0||x>=W||y>=H||sess.grid[y*W+x]!==T.PIT?1:0;
    this.crateShade.begin();
    this.crateBatch.begin();
    let np=0;
    for(let i=0;i<sess.grid.length;i++){
      const t=sess.grid[i], x=i%W, y=(i/W)|0, cx=x-W/2+.5,cz=y-H/2+.5;
      if(t===T.CRATE){
        q.setFromAxisAngle(v3.set(0,1,0),Math.sin(sess.L.seed+i*27)*.053);
        this.crateBatch.add(m.compose(p.set(cx,0,cz),q,sc.set(.64,.43,3.7)));
        this.crateShade.add(cx+.07,cz+.07,1.58,1.5,0,0x23152b,.52,.014);
      }else if(t===T.PIT){
        m.compose(p.set(cx,0,cz),q.identity(),sc.set(1,1,1));
        this.pitEdge.setXYZW(np,open(x-1,y),open(x+1,y),open(x,y-1),open(x,y+1));
        this.pits.setMatrixAt(np++,m);
      }
    }
    this.crateShade.end();
    this.crateBatch.end();
    this.pits.count=np;
    this.pits.visible=np>0;
    this.pits.frustumCulled=false;
    this.pits.instanceMatrix.needsUpdate=this.pitEdge.needsUpdate=true;
    this.rev=sess.rev;
  }

  /** The court is independent of switches, shutters and breakable crates. */
  layout(sess) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    let nw = 0, ni = 0;
    const painted = blockTrim(sess.L.world);
    const fixed = (x,y) => x<0 || y<0 || x>=W || y>=H || (sess.grid[y*W+x]===T.WALL && !sess.cup?.cells[y*W+x]);
    const th = THEMES[sess.L.world];
    const rand = ((seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; })(sess.L.seed % 2147483646 + 1);
    const wall = (x, y, h = 1.12) => {
      const j = (rand() - 0.5) * 0.06;
      m.compose(p.set(x - W / 2 + 0.5, h / 2, y - H / 2 + 0.5), q.setFromAxisAngle(v3.set(0, 1, 0), j), sc.set(0.98, h, 0.98));
      this.walls.setMatrixAt(nw, m); this.walls.setColorAt(nw, c.set(0xffffff).multiplyScalar(0.86 + rand() * 0.2));
      m.compose(p.set(x - W / 2 + 0.5, h + 0.04, y - H / 2 + 0.5), q, sc.set(0.84, 0.09, 0.84));
      const outside = x<0 || y<0 || x>=W || y>=H;
      const stripe = ((x < 0 || x >= W ? y : x) + 32) % 4;
      this.wallCaps.setMatrixAt(nw, m);
      this.wallCaps.setColorAt(nw,c.set(outside ? stripe===0 ? painted.ribbon : painted.trim : th.wall).offsetHSL(0,0,outside ? .015 : .075));
      m.compose(p.set(x - W / 2 + 0.5, h + 0.12, y - H / 2 + 0.5), q, sc.set(0.46, 0.1, 0.46));
      this.studs.setMatrixAt(nw, m);
      this.studs.setColorAt(nw,c.set(outside ? stripe===0 ? 0xffe7a9 : painted.trim : th.wall).offsetHSL(0,-.045,.13));
      nw++;
    };
    for (let x = -1; x <= W; x++) { wall(x, -1, 1.25); wall(x, H, 0.75); }
    for (let y = 0; y < H; y++) { wall(-1, y, 1.05); wall(W, y, 1.05); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (fixed(x,y)) wall(x,y);
      else if (sess.grid[y*W+x]===T.ICE) {
        m.compose(p.set(x-W/2+.5,.004,y-H/2+.5),q.identity(),sc.set(1,1,1)); this.ice.setMatrixAt(ni++,m);
      }
    }
    this.walls.count = nw; this.wallCaps.count = nw; this.studs.count = nw; this.ice.count = ni;
    for (const im of [this.walls, this.wallCaps, this.studs, this.ice]) {
      im.instanceMatrix.needsUpdate=true;
      im.frustumCulled=false;
      im.visible=im.count>0;
      if(im.instanceColor) im.instanceColor.needsUpdate=true;
    }
    this.obstacles(sess);
    this.vents.visible = sess.vents.length > 0;
    this.vents.frustumCulled = false;
    this.vents.count = sess.vents.length;
    sess.vents.forEach((v, i) => { m.compose(p.set(v.x - W / 2 + 0.5, 0, v.y - H / 2 + 0.5), q.identity(), sc.set(0.96, 1, 0.96)); this.vents.setMatrixAt(i, m); });
    this.vents.instanceMatrix.needsUpdate = true;
    this.layer.dirty = true;
    // ambient occlusion along the blocks, painted into the floor's light: a canvas of the arena
    const px = 48, cv = document.createElement('canvas'); cv.width = W * px; cv.height = H * px;
    const g = cv.getContext('2d');
    const base = new THREE.Color(th.floor).convertLinearToSRGB(), alt = new THREE.Color(th.floorAlt).convertLinearToSRGB();
    const hex = (c,k=1) => 'rgb('+[c.r,c.g,c.b].map(ch=>Math.min(255,ch*244*k)|0).join(',')+')';
    const world = sess.L.world;
    g.fillStyle = hex(base); g.fillRect(0, 0, cv.width, cv.height);
    // one toy-wood table for every region: planks with long grain, the region only washes it with its colour and props
    const plank = px * 1.5;
    for (let y = 0, i = 0; y < cv.height; y += plank, i++) {
      g.fillStyle = hex(i % 2 ? alt : base, 0.97 + rand() * 0.06); g.fillRect(0, y, cv.width, plank);
      g.fillStyle = 'rgba(90,56,26,.3)'; g.fillRect(0, y, cv.width, 2.5);
      g.fillStyle = 'rgba(90,56,26,.3)'; g.fillRect(((i * 7) % 13 + 2) * px * 1.7, y, 2.5, plank);
      g.strokeStyle = 'rgba(140,96,50,.16)'; g.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) { const yy = y + 6 + rand() * (plank - 12); g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= cv.width; x += 60) g.lineTo(x, yy + Math.sin(x * 0.011 + k + i) * 3); g.stroke(); }
    }
    g.fillStyle = th.tintWash; g.fillRect(0, 0, cv.width, cv.height);
    if (world === 0) {
      for (let x = 0; x < W; x += 2) { g.fillStyle = 'rgba(190,240,120,.14)'; g.fillRect(x * px, 0, px, cv.height); }
      for (let i = 0; i < 28; i++) { g.fillStyle = rand() < 0.7 ? 'rgba(255,255,255,.8)' : 'rgba(255,226,110,.85)'; g.beginPath(); g.arc(rand() * cv.width, rand() * cv.height, 2.4, 0, TAU); g.fill(); }
    } else if (world === 1) {
      g.strokeStyle = 'rgba(120,70,20,.16)'; g.lineWidth = 3;
      for (let y = 10; y < cv.height; y += 30) { g.beginPath(); for (let x = 0; x <= cv.width; x += 16) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 5); g.stroke(); }
    } else if (world === 2) {
      for (let i = 0; i < 70; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 46); const x = rand() * cv.width, y = rand() * cv.height; g.save(); g.translate(x, y); gr.addColorStop(0, 'rgba(150,185,225,.3)'); gr.addColorStop(1, 'rgba(150,185,225,0)'); g.fillStyle = gr; g.fillRect(-46, -46, 92, 92); g.restore(); }
      for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(rand() * cv.width, rand() * cv.height, 1.8, 1.8); }
    } else {
      g.strokeStyle = 'rgba(255,120,50,.28)'; g.lineWidth = 2.5;
      for (let i = 0; i < 20; i++) { g.beginPath(); let x = rand() * cv.width, y = rand() * cv.height; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rand() - 0.5) * 50; y += (rand() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    }
    // a fine tile grid, so ricochet angles are easy to read
    g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 1;
    for (let x = 1; x < W; x++) { g.beginPath(); g.moveTo(x * px, 0); g.lineTo(x * px, cv.height); g.stroke(); }
    for (let y = 1; y < H; y++) { g.beginPath(); g.moveTo(0, y * px); g.lineTo(cv.width, y * px); g.stroke(); }
    printCourt(g,cv.width,cv.height,sess);
    printRailShadow(g,W,H,px,fixed);
    if (this.floorTex) this.floorTex.dispose();
    this.floorTex = new THREE.CanvasTexture(cv); this.floorTex.colorSpace = THREE.SRGBColorSpace; this.floorTex.anisotropy = 4;
    this.floor.material.emissiveMap = null;
    this.floor.material.color.set(0xffffff);
    this.floor.material.map = this.floorTex;
    this.floor.material.needsUpdate = true;
    this.renderer.shadowMap.needsUpdate = true;
  }

  resize(w, h, dpr) {
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(LOW_GPU ? Math.min(1, dpr) : dpr); this.renderer.setSize(w, h, false);
    this.postAA?.resize(this.renderer);
    this.layer.dirty = true;
    this.camera.aspect = w / h;
    this.portrait = h > w * 1.08;
    // Phones (a short side under 560 px) get a longer lens, so the far side of the arena is nearly as big as the near
    // side (bigger tiles, tanks and shells), and a steeper camera when upright, where height is plentiful.
    const compact = Math.min(w, h) < 560;
    this.compact = compact;
    this.camera.fov = compact ? 21 : 30;
    const tilt = compact && this.portrait ? 1.13 : 1.02, yaw = this.portrait ? -Math.PI / 2 : 0;
    // the free box the arena (with its border ring) must fit in, in px: under the HUD; upright phones keep a band for
    // the thumbs below the arena; sideways phones have the HUD in the margins, the thumbs beside the arena
    const sa = compact ? safeArea() : { t: 0, r: 0, b: 0, l: 0 };
    const ins = !compact ? { t: h * 0.07, b: h * 0.03, l: w * 0.015, r: w * 0.015 }
      : this.portrait ? { t: 62 + sa.t, b: Math.max(116, h * 0.16) + sa.b, l: 6 + sa.l, r: 6 + sa.r }
        : { t: 8 + sa.t, b: 6 + sa.b, l: SIDE_MARGIN + sa.l, r: SIDE_MARGIN + sa.r };
    const corners = [];
    const rimX = compact ? 1 : 2.1, rimZ = compact ? 1 : 2.4; // desktop frames the table slab and a strip of the room
    for (const x of [-W / 2 - rimX, W / 2 + rimX]) for (const z of [-H / 2 - rimZ, H / 2 + rimZ]) for (const y of [-1.3, 1]) corners.push(new THREE.Vector3(x, y, z));
    this.camera.clearViewOffset();
    const box = { x0: 0, y0: 0, x1: 0, y1: 0 };
    const place = (d) => {
      this.camera.position.set(Math.sin(yaw) * Math.cos(tilt) * d, Math.sin(tilt) * d, Math.cos(yaw) * Math.cos(tilt) * d);
      this.camera.lookAt(0, 0, 0);
      this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
      box.x0 = box.y0 = Infinity; box.x1 = box.y1 = -Infinity;
      for (const c of corners) {
        v3.copy(c).project(this.camera);
        const sx = (v3.x + 1) / 2 * w, sy = (1 - v3.y) / 2 * h;
        box.x0 = Math.min(box.x0, sx); box.x1 = Math.max(box.x1, sx); box.y0 = Math.min(box.y0, sy); box.y1 = Math.max(box.y1, sy);
      }
    };
    const aw = Math.max(40, w - ins.l - ins.r), ah = Math.max(40, h - ins.t - ins.b);
    let lo = 8, hi = 160;
    for (let i = 0; i < 28; i++) {
      const d = (lo + hi) / 2; place(d);
      if (box.x1 - box.x0 <= aw && box.y1 - box.y0 <= ah) hi = d; else lo = d;
    }
    place(hi);
    // slide the picture (not the camera) so the arena sits in its box: centred, or at the top of it on upright phones
    const tx = ins.l + aw / 2, ty = compact && this.portrait ? ins.t + (box.y1 - box.y0) / 2 : ins.t + ah / 2;
    this.camera.setViewOffset(w, h, (box.x0 + box.x1) / 2 - tx, (box.y0 + box.y1) / 2 - ty, w, h);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    this.viewProjection.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);
    // shells are a few pixels on a phone: bigger there (the overlay adds a rim)
    this.shellK = compact ? 1.5 : 1;
    this.camDist = hi;
    if (this.scene.fog) { this.scene.fog.near = hi * 1.05; this.scene.fog.far = hi * 2.6; }
    this.lights.light.position.set(-7, 15, 9); this.lights.light.target.position.set(0, 0, 0);
    this.renderer.shadowMap.needsUpdate = true;
  }

  render(s, view) {
    if (this.prepared !== s) throw new Error('Bounce assets not prepared');
    this.setTheme(s, view.dark);
    if (this.rev < 0) this.layout(s);
    else if (this.rev !== s.rev) this.obstacles(s);
    this.time = view.time || this.time + 1 / 60;
    this.lavaU.uTime.value = this.time;
    for (let i = 0; i < s.vents.length; i++) this.ventK.array[i] = s.vents[i].state === 2 ? 1 : s.vents[i].k * 0.8;
    this.ventK.needsUpdate = true;
    this.ink?.light(this.lights,this.scene,this.renderer,view.dark);
    paintTricks(this.tricks, s, view);
    this.drawTanks(s);
    this.drawShells(s);
    this.drawGround(s);
    this.drawFx(s);
    this.frame++; // Only static board pieces cast shadows; layout/resize/theme invalidate the map.
    this.renderer.info.reset();
    this.layer.capture(this.renderer,this.scene,this.camera);
    if(this.postAA)this.postAA.render(this.renderer,this.scene,this.camera,this.layer.restore,this.layer.quad);
    else this.renderer.render(this.scene,this.camera);
  }

  drawTanks(s) {
    this.shadows.begin();this.teamMarks.begin();
    for (const tk of s.tanks) {
      const actor=this.art.actor(tk,this.scene);this.lightActor(actor);actor.pose(tk,s);
      if(!actor.root.visible)continue;
      actor.paint?.sort?.(this.camera);
      const anchor=actor.shadow?v3.setFromMatrixPosition(actor.shadow.matrixWorld):v3.set(tk.x-W/2,0,tk.y-H/2);
      const opacity=tk.def?.ghost&&!s.ghostVisible(tk)?.035:.22;
      this.shadows.add(anchor.x,anchor.z,tk.r*3,tk.r*2.6,0,0x203f49,opacity,.012);
      if(tk.team===0&&tk.alive)this.teamMarks.add(tk.x-W/2,tk.y-H/2,1.65,1.65,0,s.duel ? tk.seat?0xffbe47:0x55ffe5 : this.ringColor,.94,.025);
    }
    this.shadows.end();this.teamMarks.end();
    this.tabletop.update(s.t,!!s.result?.won);
  }

  drawShells(s) {
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
    this.wakes.begin();
    this.flames.begin();this.mineLight.begin();this.shellBatch.begin();this.mineBatch.begin();
    for(const sh of s.shells){
      if(!sh.alive)continue;
      const a=Math.atan2(sh.vy,sh.vx),k=this.shellK||1;
      p.set(sh.x-W/2,.42,sh.y-H/2);
      if(sh.renderFrom&&sh.age<.055){
        const join=1-sh.age/.055,from=sh.renderFrom;
        // A cosmetic join is valid only while the whole short segment is clear.
        const steps=Math.max(1,Math.ceil(Math.hypot(from.x-p.x,from.z-p.z)/.06));let clear=true;
        for(let i=0;i<=steps;i++){const t=s.tile(W/2+from.x+(p.x-from.x)*i/steps,H/2+from.z+(p.z-from.z)*i/steps);if(t===T.WALL||t===T.CRATE){clear=false;break;}}
        if(clear)p.lerp(v3.set(from.x,from.y,from.z),join);
      }
      this.shellBatch.add(m.compose(p,q.setFromAxisAngle(up,Math.PI/2-a),sc.setScalar(1.6*k)));
      this.flames.add(p.x,p.y+.03,p.z,.072*k,sh.team===0?0xb8f1bd:0xffb486);
      // Keep wakes on the incoming side at a bank or a portal.
      const speed = sh.speed || 6, length = Math.min(1.24,sh.age*speed,speed*.145);
      const ux=Math.cos(a),uz=Math.sin(a);
      let tail=.04;
      for(;tail<length;tail+=.125) {
        const tile=s.tile(sh.x-tail*ux,sh.y-tail*uz);
        if(tile===T.WALL||tile===T.CRATE)break;
      }
      if(tail>.15) {
        this.wakes.add(p.x-ux*tail*.5,p.z-uz*tail*.5,tail,.33*k,-a,sh.team?0xff4928:0x55ffe5,.84,.42);
        this.wakes.add(p.x-ux*tail*.4,p.z-uz*tail*.4,tail*.8,.135*k,-a,0xfffcdd,.94,.43);
      }
    }
    // The existing mortar warning owns the falling projectile; no second shot is spawned.
    for(const w of s.warn)if(w.kind==='shell'&&!w.done){const k=1-w.t/w.max;p.set(w.x-W/2,.18+(1-k)*6,w.y-H/2);this.shellBatch.add(m.compose(p,q.setFromAxisAngle(v3.set(1,0,0),Math.PI/2),sc.setScalar(2)));}
    this.shellBatch.end();this.wakes.end();
    for(const mi of s.mines){
      if(!mi.alive)continue;p.set(mi.x-W/2,.02,mi.y-H/2);
      if(mi.renderFrom&&mi.age<.15)p.lerp(v3.set(mi.renderFrom.x,mi.renderFrom.y,mi.renderFrom.z),1-mi.age/.15);
      this.mineBatch.add(m.compose(p,q.identity(),sc.setScalar(1.8)));
      const rate=mi.trig>=0?24:mi.fuse<2?12:3;
      if(Math.sin(this.time*rate)>0)this.mineLight.add(p.x,.3,p.z,.045,mi.trig>=0||mi.fuse<2?0xff8563:0xffedab);
    }
    this.mineBatch.end();this.mineLight.end();
    // Flash is sampled at the live authored muzzle, separate from physics.
    for(const tk of s.tanks)if(tk.alive&&s.t-tk.shotAt<.08){const actor=this.art.actor(tk,this.scene);const names=tk.boss==='klonk'?['MuzzleSocket_Left','MuzzleSocket_Center','MuzzleSocket_Right']:tk.boss==='mothership'?['MuzzleSocket_L','MuzzleSocket_R']:tk.type==='swarm'?[`MuzzleSocket_${(tk.shotSerial+2)%3+1}`]:['MuzzleSocket'];for(const name of names){const point=actor.socket(name,v3);this.flames.add(point.x,point.y,point.z,.1,0xffe5a4);}}
  }

  drawGround(s) {
    this.treads.begin();
    for(const mk of s.marks)this.treads.add(mk.x-W/2,mk.y-H/2,.56,.52,mk.ang,0x425c48,Math.min(.13,mk.life*.025));
    this.treads.end();this.scorch.begin();
    for(const f of s.fx) if (f.kind==='boom'||f.kind==='blast'||f.kind==='crate') {
      const k=f.t/f.max, d=(f.r||.83)*(1.3+.68*k);
      this.scorch.add(f.x-W/2,f.y-H/2,d,d,f.x,0x341e3c,.45*(1-k));
    }
    this.scorch.end();
  }

  drawFx(s) {
    this.smoke.begin(); this.sparks.begin();
    const t = this.time;
    for (const f of s.fx) {
      const k = f.t / f.max, x = f.x - W / 2, z = f.y - H / 2;
      if (f.kind === 'boom' || f.kind === 'blast') {
        const R = (f.r || 1) * (f.kind === 'blast' ? 1 : 0.8);
        // Harmless toy pop: coloured confetti and a short pale puff.
        if (k < 0.45) this.flames.add(x, 0.3 + k, z, R * (0.35 + k * 1.1), k < 0.2 ? 0xfff0bc : 0xa6e3cd);
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + f.x, rr = R * (0.2 + k * 0.7);
          this.smoke.add(x + Math.cos(a) * rr, 0.25 + k * 1.6 + (i % 3) * 0.15, z + Math.sin(a) * rr, R * 0.22 * (0.6 + k), k < 0.25 ? 0xe6f4e6 : 0xdbe9e8, a);
        }
        if (k < 0.5) for (let i = 0; i < 10; i++) { const a = i * 0.63 + f.y, rr = R * k * 2.2; this.sparks.add(x + Math.cos(a) * rr, 0.3 + Math.sin(k * 3.1) * 0.6 * (i % 2 + 0.5), z + Math.sin(a) * rr, 0.05 * (1 - k), [0xe5bc55,0x6ab9dc,0xae89ce,0x55b582][i%4], a); }
      } else if (f.kind === 'puff') {
        for (let i = 0; i < 3; i++) this.smoke.add(x + (i - 1) * 0.08, 0.42 + k * 0.4, z, 0.08 + k * 0.1, 0xd8d2c8, i);
      } else if (f.kind === 'spark') {
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.x * 3, rr = 0.1 + k * 0.5; this.sparks.add(x + Math.cos(a) * rr, 0.45 + k * 0.2, z + Math.sin(a) * rr, 0.035 * (1 - k), 0xfff1a0, a); }
      } else if (f.kind === 'crate') {
        for (let i = 0; i < 8; i++) { const a = i * 0.79 + f.x, rr = 0.2 + k * 1.1; this.smoke.add(x + Math.cos(a) * rr, Math.max(0.05, 0.6 * Math.sin(k * 3.1)) , z + Math.sin(a) * rr, 0.09, THEMES[s.L.world].crate, a * 3 + k * 9); }
      }
    }
    // Toy lava bumpers send up bright game particles
    for (const v of s.vents) if (v.state === 2) for (let i = 0; i < 6; i++) { const ph = (t * 1.8 + i / 6) % 1; this.sparks.add(v.x - W / 2 + 0.5 + Math.sin(i * 2.1 + t) * 0.25, ph * 1.8, v.y - H / 2 + 0.5 + Math.cos(i * 1.7) * 0.25, 0.05 * (1 - ph), 0xffa13d, i + t); }
    this.smoke.end(); this.sparks.end(); this.flames.end();
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;this.prepareEpoch++;this.tricks.dispose();this.clearAssets();this.art.dispose();for(const table of this.tabletops.values())table.dispose();this.tabletops.clear();
    const geos=new Set(),mats=new Set(),textures=new Set();
    this.scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.isInstancedMesh)o.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){mats.add(m);if(m.map&&m.map!==this.ground.material.map&&m.map!==this.walls.material.map)textures.add(m.map);}});
    for(const g of Object.values(this.geo))if(g?.isBufferGeometry)geos.add(g);
    for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();
    this.roomTex?.dispose();this.rugTex?.dispose();this.shading?.dispose();this.lights.light.shadow.map?.dispose();this.env.dispose();this.layer.dispose();this.postAA?.dispose();this.renderer.dispose();this.scene.clear();
  }

}

export const create = (canvas) => new Tanks3D(canvas);
