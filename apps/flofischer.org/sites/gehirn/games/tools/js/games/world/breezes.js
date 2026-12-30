/** A small volume of wind-blown petals, pollen, snow or ash. The field wraps
 * at its outer edge while each piece stays in world space inside the camera.
 * The leaf has a crease and turned-up edges, so a tumble changes its silhouette. */
import * as T from 'three';

const colours=[
  [0xffceac,0xff85b0,0xffef89],
  [0xeabd68,0xffe6aa,0xeca351],
  [0xfbfdff,0xdafbff,0xbbefff],
  [0xffd798,0xbc96d5,0xffaa61],
];

export class Breezes {
  constructor(scene) {
    const geo=new T.InstancedBufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([
       0,0,-1,  -.64,.29,-.45, .59,.27,-.55,
       0,0,.1,  -.57,.18,.55, .4,.23,.47,  0,.22,1.18
    ],3));
    geo.setIndex([0,1,3,0,3,2,1,4,3,2,3,5,4,6,3,3,6,5]);
    const n=128, seeds=[];
    for (let i=0;i<n;i++) seeds.push(i*.75487766%1,i*.56984029%1,i*.8762439%1,Math.sin(i*12.67));
    geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
    geo.instanceCount=n;
    this.colours=colours.map(p=>p.map(c=>new T.Color(c)));
    this.u={time:{value:0},at:{value:new T.Vector2()},world:{value:0},tints:{value:this.colours[0]}};
    const material=new T.ShaderMaterial({
      depthWrite:false,toneMapped:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      uniforms:this.u,
      vertexShader:`
        attribute vec4 seed;
        varying vec4 tint;
        uniform vec2 at;
        uniform float time;
        uniform int world;
        uniform vec3 tints[3];
        mat2 spin(float a){float c=cos(a), s=sin(a);return mat2(c,s,-s,c);}
        void main(){
          float t=time*(.73+.26*seed.w), a=t+seed.x*61.;
          float pulse=.5+.5*sin(a*2.);
          bool ice=world==2, ember=world==3, sand=world==1;
          float shift=fract(seed.y-t*(sand?.164:ice?.135:.091));
          vec2 offset=vec2(t*(sand?2.45:.66)+.61*sin(a*1.6),.54*sin(a*.74)+.23*t);
          vec2 dist=(fract(seed.xz+(offset-at)/28.)-.5)*28.;
          float height=.2+(ember?1.-shift:shift)*(sand?1.18:4.7);
          vec3 point=position;
          float grain=seed.w>.56||ice||sand||ember?1.:0.;
          point.y+=grain*position.z*position.z*.24;
          point*=mix(.073,.037,grain)*(.93+.46*seed.w);
          point.yz=spin(a*(1.+seed.w*.4))*point.yz;
          point.xz=spin(a*2.)*point.xz;
          point.xy=spin(a*.72)*point.xy;
          point.xz+=at+dist; point.y+=height;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
          float fade=smoothstep(.0,.13,shift)*(1.-smoothstep(.82,1.,shift));
          fade*=1.-smoothstep(10.,14.,max(abs(dist.x),abs(dist.y)));
          tint=vec4(tints[gl_InstanceID%3]*(.81+.38*pulse+.19*position.y),fade*(.69+.22*pulse));
        }`,
      fragmentShader:`
        varying vec4 tint;
        void main() {
          gl_FragColor=tint;
          #include <colorspace_fragment>
        }`,
    });
    this.mesh=new T.Mesh(geo,material);
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.renderOrder=1;
    scene.add(this.mesh);
  }
  update(world,reduced,x,z,time,scroll=0) {
    this.mesh.visible=!reduced;
    if(reduced)return;
    this.mesh.position.z=scroll;
    this.u.at.value.set(x,z);
    this.u.tints.value=this.colours[world];
    this.u.world.value=world;this.u.time.value=time;
  }
  dispose() {
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();
  }
}
