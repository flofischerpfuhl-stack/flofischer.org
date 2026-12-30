/** Contact marks share a single instance stream. An idle hex has a little
 * split seal under its feet. The seal opens out to the exact damage radius
 * as the player approaches. It fades and refills during attack recovery. */
import * as T from 'three';
import { uploadPrefix } from './three-kit.js';

const vertexShader=`
  attribute vec4 bounds;     // xz, radius, body / radius
  attribute vec4 warning;    // proximity, elite, rearm, signal strength
  varying vec2 at;
  varying vec3 ink;
  varying vec3 mark;
  void main() {
    at=position.xy;
    float live=step(.999,warning.z);
    ink=mix(vec3(.64,.74,.85),mix(vec3(1.,.32,.34),vec3(1.,.71,.19),warning.y),live);
    mark=vec3(bounds.w,warning.x,warning.w);
    vec3 pt=vec3(bounds.x+at.x*bounds.z,.038,bounds.y+at.y*bounds.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }`;
const fragmentShader=`
  varying vec2 at;
  varying vec3 ink;
  varying vec3 mark;
  void main(){
    float d2=dot(at,at);
    if(d2>1.) discard;
    float r=sqrt(d2);
    float rim=smoothstep(.86,.95,r)*(1.-smoothstep(.962,1.,r));
    float crescents=smoothstep(.16,.3,abs(at.y)+.08*at.x);
    float close=mark.y;
    float line=rim*mix(crescents,1.,close);
    float halo=line*mark.z;
    // The soft shadow leans away from the same sun as the rigged actors.
    vec2 p=at-vec2(.16,-.16)*mark.x;
    float contact=.48*(1.-smoothstep(0.,1.4*mark.x*mark.x,dot(p,p)));
    float alpha=max(halo,contact+.13*close*close);
    gl_FragColor=vec4(mix(vec3(.09,.06,.17),ink,max(halo,.33*close)),alpha);
  }`;

export class Hexes {
  constructor(parent,capacity) {
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
    g.setIndex([0,2,1,0,3,2]);
    g.instanceCount=0;
    this.bounds=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    this.warning=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    for(const a of [this.bounds,this.warning])a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('bounds',this.bounds);
    g.setAttribute('warning',this.warning);
    const m=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,toneMapped:false});
    this.field=new T.Mesh(g,m);
    this.field.frustumCulled=false;
    this.field.name='Hex contact';
    this.field.renderOrder=1;
    this.field.visible=false;
    parent.add(this.field);
  }
  begin(t,reduced) {
    this.n=0;
    this.pulse=reduced?0:.08*Math.sin(t*13);
  }
  add(e,reach,distance) {
    const k=this.n;
    if(k>=this.bounds.count)return;
    const ready=e.spawnIn>0 ? 0 : e.atk>0 ? Math.max(0,1-e.atk/.91) : 1;
    const near=ready===1 ? Math.min(1,Math.max(0,(reach+2.35-distance)*.76)) : 0;
    const small=e.r*(1.15+.28*ready);
    const radius=(small+(reach-small)*near)*1.047;
    this.bounds.setXYZW(k,e.x,e.y,radius,e.r/radius);
    this.warning.setXYZW(k,near,e.elite?1:0,ready,Math.min(1,.68+(e.elite?.18:0)+near*(.25+this.pulse)));
    this.n++;
  }
  end(){
    this.field.visible=this.n>0;
    this.field.geometry.instanceCount=this.n;
    if(this.n){uploadPrefix(this.bounds,this.n);uploadPrefix(this.warning,this.n);}
  }
}
