/** Cut basalt, sandstone and weather in the tower's own coordinates.
 * The grains are real faceted solids. Their orientation and colour follow
 * the particle, independent of how the live instance slots are packed. */
import * as T from 'three';

export function crystal(sand=false) {
  return new T.ShaderMaterial({
    uniforms:{night:{value:0}}, toneMapped:false,
    defines:sand?{SAND:1}:{},
    vertexShader:`
      uniform float night;
      varying vec3 ink;
      void main(){
        vec3 n=mat3(instanceMatrix)*normal;
        float id=instanceMatrix[3].z+8.;
        float mineral=fract(id*.48271);
        float k=dot(n,vec3(-.406,.811,.42));
        float shine=smoothstep(.72,.93,k);
        float sun=.7*smoothstep(-.19,.04,k)+.30*max(0.,k);
        #ifdef SAND
          vec3 a=mix(vec3(.58,.29,.12),vec3(.82,.57,.23),mineral);
          vec3 b=mix(vec3(.98,.70,.27),vec3(1.,.92,.66),mineral);
        #else
          vec3 a=mix(vec3(.19,.18,.27),vec3(.32,.33,.41),mineral);
          vec3 b=mix(vec3(.51,.52,.62),vec3(.78,.73,.68),mineral);
        #endif
        ink=mix(a,b,sun)+shine*vec3(.17,.18,.14);
        ink*=mix(vec3(1.),vec3(.8,.85,.98),night);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:'varying vec3 ink; void main(){gl_FragColor=vec4(ink,1.);}',
  });
}

// Precompute the small, fixed rotation once per persistent particle id.
// A falling coin keeps its real three-axis spin and is handled separately.
export class GrainPoses {
  constructor() {
    this.saved=[];
    this.matrix=new T.Matrix4();
    this.angles=new T.Euler();
    this.rotation=new T.Quaternion();
  }
  put(mesh,n,i,x,y,z) {
    const rotation=this.saved[i]??=new Float32Array(
      this.matrix.makeRotationFromQuaternion(this.rotation.setFromEuler(this.angles.set(i,i*.7,0))).elements);
    const out=mesh.instanceMatrix.array, off=n*16;
    out.set(rotation,off);
    out[off+12]=x;out[off+13]=y;out[off+14]=z;
  }
}

/** World-space trails through the air. Original geometry, depth-tested
 * against the tower. Updating three uniforms replaces all per-drop JS,
 * matrix and colour writes. The six lamps remain local to the building. */
export class TowerAir {
  constructor(scene) {
    const base=new T.PlaneGeometry(2,2);
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',base.attributes.position);
    g.setIndex(base.index);
    const seed=new Float32Array(110*4);
    for(let i=0;i<seed.length;i++){
      const v=Math.sin(Math.floor(i/4)*127.1+(i%4+1)*311.7)*43758.5453;
      seed[i]=v-Math.floor(v);
    }
    g.setAttribute('wind',new T.InstancedBufferAttribute(seed,4));
    this.values=new T.Vector3();
    const m=new T.ShaderMaterial({
      uniforms:{weather:{value:this.values}},transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:`
        attribute vec4 wind;
        uniform vec3 weather;
        varying vec2 uv0;
        varying vec4 pigment;
        void main(){
          float t=weather.x,kind=weather.y,night=weather.z;
          float angle=wind.w*6.283+t*(.4+wind.z);
          float base=wind.x*1320.-660., sway=sin(angle)*16.;
          float y,speed=.5+wind.z,size;
          float x=base+sway,depth=wind.y*260.-170.;
          if(kind<.5) {
            // Petals and dancing pollen. A cool light breaks the night.
            y=mod(wind.w*760.-t*speed*12.,760.)-360.;
            x=base+2.*sway;
            size=(1.5+wind.x)*(1.+night*.49);
            float pulse=.56+.44*sin(3.*speed*t+wind.x*300.);
            pigment=vec4(mix(vec3(1.,.87,.50),vec3(.89,1.,.48),night),
                          mix(.74,pulse,night));
          } else if(kind<1.5){
            x=mod(base+t*18.*speed+660.,1320.)-660.;
            y=wind.w*390.-310.+sway;
            size=.9+wind.y*1.1;
            pigment=vec4(1.,.83,.58,.73);
          } else if(kind<2.5) {
            x=mod(base+t*6.+660.,1320.)-660.+sway;
            y=mod(wind.w*760.-t*26.*speed,760.)-360.;
            size=1.6+1.9*wind.x;
            pigment=vec4(.91,.97,1.,.91);
          } else {
            // Rising sparks and falling flakes of ash.
            float ember=step(.31,wind.x);
            y=mod(wind.w*700.+t*speed*mix(-12.,30.,ember),700.)-340.;
            size=1.6+wind.y;
            pigment=vec4(mix(vec3(.8,.7,.74),vec3(1.,.69,.13),ember),.83);
          }
          uv0=position.xy;
          vec2 offset=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xy*size;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x+offset.x,y+offset.y,depth,1.);
        }`,
      fragmentShader:`
        uniform vec3 weather;
        varying vec2 uv0;
        varying vec4 pigment;
        void main(){
          vec2 xy=uv0;
          float r=dot(xy,xy);
          float shape=1.-smoothstep(.15,.83,r);
          vec3 light=pigment.rgb;
          if(weather.y>1.5&&weather.y<2.5){
            vec2 arm=abs(xy);
            float ray=min(arm.x,abs(.5*arm.x-.866*arm.y));
            shape=max(shape*.52,(1.-smoothstep(.06,.30,ray))*(1.-smoothstep(.62,1.,r)));
          } else if(weather.y<.5&&weather.z>.5) {
            light+=vec3(.18,.22,.52)*(1.-smoothstep(.0,.12,r));
            shape*=.18+.82*(1.-smoothstep(.04,.31,r));
          } else shape*=1.-smoothstep(.34,.88,abs(xy.x-.13*xy.y));
          gl_FragColor=vec4(light,shape*pigment.a);
        }`,
    });
    this.mesh=new T.Mesh(g,m);this.mesh.name='Tower weather';
    this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=3;
    scene.add(this.mesh);
  }
  draw(t,world,dark,enabled) {
    this.mesh.visible=!!enabled;
    if(!enabled)return;
    this.values.set(t,world,+!!dark);
    this.mesh.geometry.instanceCount=world===2?110:world?60:dark?50:36;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();this.mesh.material.dispose();
  }
}
