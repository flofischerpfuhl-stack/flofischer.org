/** Small enamel props in three instanced batches. One matrix and colour per
 * visible part, with no scene nodes or material allocations per pickup. */
import * as T from 'three';

function bevelledBlock() {
  const pos = [], colors = [], indices = [];
  const ring = [[-.42,-.5],[.42,-.5],[.5,-.42],[.5,.42],[.42,.5],[-.42,.5],[-.5,.42],[-.5,-.42]];
  const v = (p, k) => { pos.push(...p); colors.push(k, k, k); };
  const corners = (i, y, scale) => [ring[i & 7][0] * scale, y, ring[i & 7][1] * scale];
  for (let i = 0; i < 8; i++) {
    for (const [bottom, top, a, b, low, high] of [[-.5,.39,1,1,.62,.94],[.39,.5,1,.88,1.08,1.19]]) {
      const n = pos.length / 3;
      v(corners(i, bottom, a), low); v(corners(i, top, b), high);
      v(corners(i + 1, top, b), high); v(corners(i + 1, bottom, a), low);
      indices.push(n,n+1,n+2,n,n+2,n+3);
    }
    const n = pos.length / 3;
    v([0,.5,0],1); v(corners(i+1,.5,.88),1); v(corners(i,.5,.88),1);
    v([0,-.5,0],.57); v(corners(i,-.5,1),.57); v(corners(i+1,-.5,1),.57);
    indices.push(n,n+1,n+2,n+3,n+4,n+5);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

export class FieldKit {
  constructor(scene, capacity = 192) {
    this.batches = [];
    const make = (geo, material) => {
      const mesh = new T.InstancedMesh(geo, material, capacity);
      mesh.frustumCulled = false; mesh.visible = false; mesh.count = 0;
      mesh.setColorAt(0, new T.Color(0xffffff));
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      this.batches.push(mesh); scene.add(mesh);
      return mesh;
    };
    this.block = make(bevelledBlock(), new T.MeshLambertMaterial({ vertexColors: true }));
    this.round = make(new T.CylinderGeometry(.5,.5,1,12), new T.MeshLambertMaterial());
    this.light = make(new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }));
    this.matrix = new T.Matrix4(); this.p = new T.Vector3(); this.q = new T.Quaternion();
    this.scale = new T.Vector3(); this.euler = new T.Euler(); this.col = new T.Color();
    this.up = new T.Vector3(0,1,0); this.axis = new T.Vector3();
  }
  begin() { for (const mesh of this.batches) mesh.count = 0; }
  put(mesh, x, y, z, w, h, depth, color, ay = 0, az = 0, ax = 0) {
    if (ay || az || ax) {
      this.q.setFromEuler(this.euler.set(ax, ay, az, 'YXZ'));
      this.matrix.compose(this.p.set(x,y,z), this.q, this.scale.set(w,h,depth));
    } else this.matrix.makeScale(w,h,depth).setPosition(x,y,z);
    this.write(mesh, color);
  }
  beam(x, y, z, x1, y1, z1, width, color) {
    this.axis.set(x1-x,y1-y,z1-z);
    const length = this.axis.length();
    if (length < .002) return;
    this.q.setFromUnitVectors(this.up, this.axis.multiplyScalar(1 / length));
    this.matrix.compose(this.p.set((x+x1)/2,(y+y1)/2,(z+z1)/2), this.q, this.scale.set(width,length,width));
    this.write(this.light, color);
  }
  write(mesh, color) {
    const n = mesh.count;
    if (n >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(n, this.matrix);
    mesh.setColorAt(n, this.col.set(color));
    mesh.count++;
  }
  end() {
    for (const mesh of this.batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges(); attr.addUpdateRange(0, mesh.count * attr.itemSize); attr.needsUpdate = true;
      }
    }
  }
  dispose() {
    for (const mesh of this.batches) {
      mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
    }
  }
}
