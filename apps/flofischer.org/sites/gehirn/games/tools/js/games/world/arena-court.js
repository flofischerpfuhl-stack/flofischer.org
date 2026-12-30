/** A glazed compass set into the original bevelled stones. The stone
 * normals, sunlight and moving shadows are still three-dimensional. */
import * as T from 'three';
import { paintedGround } from './arena-ground.js';

const TAU=Math.PI*2;
const courts=[
  ['#b2b18b','#617d69','#435849','#406f60','#91c29a','#e9d596'],
  ['#e5bf8b','#b18054','#74473e','#407d83','#94d3c6','#ffe3a6'],
  ['#c5dae0','#7197ae','#344f74','#547ca2','#aeeaff','#fcfbec'],
  ['#746177','#493951','#312943','#98666f','#e19b81','#fcd88e'],
];

function enamel(world) {
  const size=768,r=size/8,c=size/2;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const g=canvas.getContext('2d',{alpha:false});
  const [stone,rim,ink,glaze,second,brass]=courts[world];
  g.translate(c,c);g.scale(r,r);
  const circle=(d,width,color)=>{
    g.beginPath();g.arc(0,0,d,0,TAU);g.lineWidth=width;g.strokeStyle=color;g.stroke();
  };
  const path=(points,color,weight=0)=>{
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(weight) {g.strokeStyle=color;g.lineWidth=weight;g.stroke();}
    else {g.fillStyle=color;g.fill();}
  };
  function disc(d,fill){
    g.beginPath();g.arc(0,0,d,0,TAU);g.fillStyle=fill;g.fill();
  }
  function orbit(n,phase,draw) {
    g.save();g.rotate(phase);
    for(let i=0;i<n;i++){draw(i);g.rotate(TAU/n);}
    g.restore();
  }

  const wash=g.createRadialGradient(-.62,.75,.35,0,0,3.8);
  wash.addColorStop(0,stone);wash.addColorStop(.85,stone);wash.addColorStop(1,rim);
  g.fillStyle=wash;g.fillRect(-4,-4,8,8);
  // A low-contrast compass rose beneath the playable centre.
  const sides=[8,10,6,9][world];
  orbit(sides,0,()=>{
    path([0,-1.05,-.27,-1.68,0,-2.58,.27,-1.68],rim+'65');
    path([0,-1.05,0,-2.58,.27,-1.68],brass+'70');
    path([0,-1.33,-.105,-1.74,0,-2,.105,-1.74],glaze+'66');
  });
  const inner=g.createRadialGradient(0,0,.4,0,0,1.1);
  inner.addColorStop(0,brass);inner.addColorStop(1,stone);
  disc(1.09,ink+'96');disc(1.04,inner);circle(.985,.019,glaze+'c7');
  circle(1.13,.027,brass);circle(2.62,.022,rim);
  circle(2.7,.035,brass);circle(2.932,.335,glaze+'b6');
  circle(3.075,.067,ink);circle(3.215,.1,ink+'9f');
  circle(3.26,.034,brass);circle(3.55,.026,ink+'ba');
  // Each school has its own motif, seated in the same eleven mounting
  // points as the physical gold studs. Most paint is below their rim.
  orbit(22,Math.PI/22,()=>{
    if(world===0) {
      g.beginPath();g.moveTo(-.31,-2.86);g.quadraticCurveTo(-.05,-3.04,.24,-2.92);
      g.quadraticCurveTo(-.09,-2.72,-.31,-2.86);g.fillStyle=second;g.fill();
      path([-.37,-2.8,-.08,-2.88,.17,-2.914],glaze,.024);
    } else if(world===1) {
      path([-.4,-2.78,0,-3.02,.405,-2.78],brass,.036);
      path([-.14,-2.78,0,-2.91,.14,-2.78],second);
    } else if(world===2) {
      for(const d of [-.25,0,.25]) {
        path([d-.09,-2.865,d,-3,d+.09,-2.865,d,-2.762],d?second:brass);
        path([d,-2.954,d+.045,-2.861,d,-2.79],glaze);
      }
    } else {
      path([-.36,-2.83,-.17,-2.97,.2,-2.97,0,-2.83],brass);
      path([-.12,-2.77,.2,-2.96,.28,-2.82],second);
    }
  });
  orbit(88,0,i=>{
    g.fillStyle=i%4?rim+'88':ink+'a0';
    g.fillRect(-.016,-3.56,.032,i%4?.14:.24);
    if(!(i%4))path([-.062,-3.4,0,-3.53,.062,-3.4,0,-3.27],brass);
  });
  let seed=391+world;
  const next=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<3800;i++) {
    g.fillStyle=i%2?ink+'26':brass+'42';
    g.fillRect(next()*8-4,next()*8-4,.009+next()*.032,.012+next()*.016);
  }
  const tex=new T.CanvasTexture(canvas);tex.flipY=false;
  return tex;
}

// One lookup for the enamel. Two on the surrounding terrain (tile and
// world-sized paths). All three canvases are already in display space.
// Reusing the hero's actual shadow map preserves moving contact shadows.
export function paintedStone(court=false) {
  return new T.ShaderMaterial({
    name:court?'Inlaid compass':'Garden paths',
    vertexColors:court,
    uniforms:{
      art:{value:null}, local:{value:null}, area:{value:new T.Vector3()},
      useSun:{value:false}, sunMap:{value:null}, sun:{value:new T.Matrix4()}, sky:{value:new T.Color()},
      focus:{value:26}, daylight:{value:1},
    },
    toneMapped:false,
    vertexShader:`
      uniform mat4 sun;
      uniform vec3 area;
      uniform float focus;
      varying vec4 uvGround;
      varying vec3 shadowPt;
      varying vec2 lighting;
      void main(){
        vec4 pt=modelMatrix*vec4(position,1.);
        vec4 eye=viewMatrix*pt;
        vec4 q=sun*pt;
        shadowPt=q.xyz/q.w;
        #ifdef USE_COLOR
          uvGround=vec4(pt.xz*.125+.5,0.,0.);
          float edge=dot(normal,vec3(-.348,.813,.465));
          float stone=clamp(dot(color,vec3(.69)),0.,1.4);
          lighting.x=clamp(.65+.38*edge,.50,1.06)*(.91+.135*stone);
        #else
          uvGround=vec4(pt.xz*.10,(pt.xz-area.xy)*area.z);
          lighting.x=1.;
        #endif
        lighting.y=smoothstep(focus,focus+30.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      #include <packing>
      uniform sampler2D art, local, sunMap;
      uniform float daylight;
      uniform bool useSun;
      uniform vec3 sky;
      varying vec4 uvGround;
      varying vec3 shadowPt;
      varying vec2 lighting;
      void main() {
        vec3 base=texture2D(art,uvGround.xy).rgb;
        #ifndef USE_COLOR
          vec4 o=texture2D(local,uvGround.zw);
          base=mix(base,o.rgb,o.a);
        #endif
        base*=lighting.x*daylight;
        if(useSun && all(greaterThan(shadowPt,vec3(0.))) && all(lessThan(shadowPt,vec3(1.)))){
          float sunDepth=unpackRGBAToDepth(texture2D(sunMap,shadowPt.xy));
          if(shadowPt.z-.0007>sunDepth)base*=vec3(.70,.74,.82);
        }
        gl_FragColor=vec4(mix(base,sky,lighting.y),1.);
      }`,
  });
}

export function paintCourt(world, paths, area) {
  const terrain=paintedStone(), stones=paintedStone(true), paint=enamel(world);
  stones.uniforms.art.value=paint;
  terrain.uniforms.art.value=paintedGround(world);
  terrain.uniforms.local.value=paths;
  terrain.uniforms.area.value.set(...area);
  const shared=terrain.uniforms;
  for(const name of ['useSun','sun','sunMap','daylight','focus','sky'])stones.uniforms[name]=shared[name];
  let keyLight;
  function update(renderer, scene, camera) {
    const shadow=keyLight?.shadow;
    shared.useSun.value=!!(renderer.shadowMap.enabled && shadow?.map);
    if(shadow?.map) {
      shared.sunMap.value=shadow.map.texture;
      shared.sun.value=shadow.matrix;
    }
    shared.focus.value=scene.fog?.near ?? camera.far;
    if(scene.fog)shared.sky.value.copyLinearToSRGB(scene.fog.color);
    shared.daylight.value=.5+.5*renderer.toneMappingExposure;
  }
  terrain.onBeforeRender=stones.onBeforeRender=update;
  return {
    terrain, stones,
    light(sun) {keyLight=sun;},
    dispose(){paint.dispose();terrain.dispose();stones.dispose();},
  };
}
