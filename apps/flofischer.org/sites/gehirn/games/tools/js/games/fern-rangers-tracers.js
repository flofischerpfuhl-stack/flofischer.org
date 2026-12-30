/** Tapered streaks in world space. Two triangles per tracer, tip exactly at
 * the projectile and the first tail at its animated muzzle. */
import * as T from 'three';
import { uploadPrefix } from './three-kit.js';
import { nearestMuzzle, shotSegment } from './fern-rangers-formation.js';

export function tracers(scene,capacity) {
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  const start=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4);
  const end=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3);
  geo.setAttribute('tip',start.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('heel',end.setUsage(T.DynamicDrawUsage));
  const color=new T.Color();
  const material=new T.ShaderMaterial({
    uniforms:{ glow:{value:color} },
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    vertexShader:`
      attribute vec4 tip;
      attribute vec3 heel;
      varying vec2 uv0;
      void main(){
        vec4 a=modelViewMatrix*vec4(tip.xyz,1.);
        vec4 b=modelViewMatrix*vec4(heel,1.);
        vec2 d=a.xy*b.z-b.xy*a.z;
        vec2 side=vec2(d.y,-d.x)*inversesqrt(max(dot(d,d),.0000001));
        vec4 p=mix(b,a,position.y);
        p.xy+=side*position.x*tip.w*(.68+.46*position.y);
        gl_Position=projectionMatrix*p;
        uv0=position.xy;
      }`,
    fragmentShader:`
      varying vec2 uv0;
      uniform vec3 glow;
      void main(){
        float core=1.-abs(uv0.x);
        float heat=core*core*(.44+uv0.y);
        float tail=smoothstep(.0,.28,uv0.y);
        float roundHead=1.-smoothstep(.76,1.,uv0.y-.1*core);
        vec3 tint=mix(glow,vec3(1.),min(.96,heat));
        gl_FragColor=vec4(tint,tail*roundHead*smoothstep(.0,.55,core));
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=mesh.visible=false;
  scene.add(mesh);
  const stroke={head:{},tail:{}};
  return {
    mesh,color,
    get count(){return geo.instanceCount;},
    set count(n){geo.instanceCount=n;mesh.visible=n>0;},
    draw(s,places) {
      // Only a projectile inside the formation can attach to a muzzle.
      let reach=2.5;
      for(const p of places)if(-p.mz+1.2>reach)reach=-p.mz+1.2;
      const shot=s.shots;
      let n=0;
      for(let i=0;i<shot.n&&n<capacity;i++){
        const d=shot.d[i]-s.pos,x=shot.x[i],h=shot.heft[i],turret=!!shot.turret[i];
        const muzzle=d<reach&&!turret?nearestMuzzle(places,x):null;
        const segment=shotSegment(x,d,muzzle,h,turret,stroke);
        if(!segment.visible)continue;
        const {head,tail}=segment;
        start.setXYZW(n,head.x,head.y,head.z,.05*Math.min(1.7,1+.18*Math.log2(Math.max(1,h))));
        end.setXYZ(n,tail.x,tail.y,tail.z);
        n++;
      }
      this.count=n;
      uploadPrefix(start,n);uploadPrefix(end,n);
    },
  };
}
