/** Grounded silhouettes for moving pieces. A single batch of soft ellipses /
 * capsules supplements the real baked shadows from fixed scenery. */
import { THREE as T } from './three-kit.js';

export class ContactShadows {
  constructor(scene, capacity, vertical = false) {
    const geo = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(2, 2);
    geo.setIndex(quad.index);
    geo.setAttribute('position', quad.attributes.position);
    const attr = name => {
      const a = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name,a);
      return a;
    };
    this.rect = attr('aRect');
    this.style = attr('aStyle');
    this.mesh = new T.Mesh(geo, new T.ShaderMaterial({
      vertexShader: `
        attribute vec4 aRect, aStyle;
        varying vec2 uv0;
        varying float alpha, hold;
        void main(){
          float c = cos(aStyle.x), s = sin(aStyle.x);
          vec2 offset = position.xy * aRect.zw;
          vec2 pos = aRect.xy + mat2(c,s,-s,c) * offset;
          vec3 point = ${vertical?'vec3(pos, aStyle.z)':'vec3(pos.x, aStyle.z, pos.y)'};
          uv0 = position.xy;
          alpha = aStyle.y;
          hold = aStyle.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
        }`,
      fragmentShader: `
        varying vec2 uv0;
        varying float alpha, hold;
        void main(){
          vec2 v = vec2(max(abs(uv0.x)-hold,0.) / (1.-hold),uv0.y);
          float fade = 1. - smoothstep(.08,1.,dot(v,v));
          gl_FragColor = vec4(.072,.048,.105,alpha*fade);
        }`,
      depthWrite: false, transparent: true, toneMapped: false,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = -800;
    scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x,y,width,height,opacity=.24,angle=0,z=.012,hold=0) {
    if (this.n >= this.rect.count) return;
    this.rect.setXYZW(this.n,x,y,width*.5,height*.5);
    this.style.setXYZW(this.n++,angle,opacity,z,hold);
  }
  end() {
    this.mesh.visible = this.n > 0;
    this.mesh.geometry.instanceCount = this.n;
    if (this.n) for (const a of [this.rect,this.style]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0,this.n*4);
      a.needsUpdate = true;
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}
