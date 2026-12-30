/** Surface drawing on the island models. The compressed and full meshes
 * have different UV seams, so lay one small tile down in world space.
 * It remains fixed on the geometry through a zoom or a model swap. */
import * as T from 'three';
import { rng } from './noise.js';

const S=256;

function paper(family) {
  const c=document.createElement('canvas');
  c.width=c.height=S;
  const g=c.getContext('2d'),rand=rng(1135);
  g.fillStyle='#808080';g.fillRect(0,0,S,S);
  // Overlap the borders to keep the mottled pigment seamless.
  for(let i=0;i<32;i++) {
    const x=S*rand(),y=S*rand();
    const ink=i%2?'222,236,255':'27,34,72';
    for(let dx=-S;dx<=S;dx+=S)for(let dy=-S;dy<=S;dy+=S) {
      const px=x+dx,py=y+dy;
      if(px< -66||px>S+66||py< -66||py>S+66)continue;
      const wash=g.createRadialGradient(px,py,0,px,py,66);
      wash.addColorStop(0,'rgba('+ink+',.32)');wash.addColorStop(1,'rgba('+ink+',0)');
      g.fillStyle=wash;g.fillRect(px-66,py-66,132,132);
    }
  }
  g.lineCap='round';
  if(family==='bounce') {
    // The seams and the tiny registration diamonds run with the felt.
    for(let y=0;y<S;y+=4)for(let x=0;x<S;x+=4) {
      const lift=(y+x)%8===0;
      g.fillStyle=lift?'#d7e8b749':'#0a1a224b';
      g.fillRect(x,y,lift?2:4,lift?4:2);
    }
    for(let y=32;y<S;y+=64)for(let x=32;x<S;x+=64){
      g.save();g.translate(x,y);g.rotate(Math.PI/4);
      g.strokeStyle='#e7e18e74';g.lineWidth=1.6;g.strokeRect(-5,-5,10,10);
      g.fillStyle='#e8f3d366';g.fillRect(-2,-2,4,4);g.restore();
    }
  } else if(family==='pip') {
    // Broken seams run around the cliff, with an exposed bright shelf.
    for(let i=0;i<84;i++){
      const x=rand()*S,y=rand()*S,l=5+rand()*43,h=rand()*9-4,w=1+rand()*2;
      for(let d=-S;d<=0;d+=S) {
        const seam=new Path2D();
        seam.moveTo(x+d,y);seam.lineTo(x+.36*l+d,y+h);seam.lineTo(x+l+d,y+h*.54);
        g.lineWidth=w;g.strokeStyle='#3a2a334a';g.stroke(seam);
        g.translate(0,-1.7);g.strokeStyle='#ffe2a441';g.lineWidth=1.4;g.stroke(seam);g.translate(0,1.7);
      }
    }
  } else {
    // Short, paired grass strokes and wildflowers.
    for(let i=0;i<212;i++){
      const x=S*rand(),y=S*rand(),s=2+rand()*4;
      g.beginPath();g.moveTo(x-s*.62,y-s*.56);g.lineTo(x,y);g.lineTo(x+s*.36,y-s);
      g.strokeStyle=i%2?'#31422698':'#d2ec9c91';g.lineWidth=s*.38;g.stroke();
      if(i%13===0){
        g.fillStyle=i%3?'#ffe593':'#fffde6';g.beginPath();g.arc(x+s*.36,y-s,1.72,0,Math.PI*2);g.fill();
      }
    }
  }
  for(let i=0;i<1800;i++){
    g.fillStyle=i%2?'#2920303f':'#fcf6c83d';
    g.fillRect(S*rand(),S*rand(),1+rand()*1.7,1);
  }
  const t=new T.CanvasTexture(c);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.name='Island pigment';
  return t;
}

const MATTE=new Set(['matte','masonry-botany','mineral','01_Masonry','02_Limestone','05_Timber']);

export function islandFinish(family) {
  let texture;
  const cliff=family==='pip', felt=family==='bounce';
  function print(shader) {
    shader.uniforms.islandPaper={value:texture};
    shader.vertexShader='varying vec3 islandInk;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      vec3 place=(modelMatrix*vec4(transformed,1.)).xyz;
      float slope=1.-abs(normalize(mat3(modelMatrix)*objectNormal).y);
      islandInk=vec3(${cliff
        ? 'mix(place.xz/4.0,vec2(place.x-.68*place.z,place.y)/5.8,smoothstep(.35,.68,slope))'
        : '(place.xz+place.y*vec2(.31,.76))*.195'},slope);`);
    shader.fragmentShader='uniform sampler2D islandPaper; varying vec3 islandInk;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 stain=texture2D(islandPaper,islandInk.xy).rgb-.5;
      ${cliff ? `
        diffuseColor.rgb*=1.04+stain*vec3(.87,.86,.96);
        diffuseColor.rgb+=vec3(.012,.017,.031)*islandInk.z;
      ` : felt ? `
        diffuseColor.rgb*=1.06+stain*vec3(.86,.95,1.05);
        diffuseColor.rgb+=max(stain.r,0.)*vec3(.086,.042,.022);
      ` : `
        float grass=smoothstep(.029,.119,diffuseColor.g-diffuseColor.r);
        diffuseColor.rgb*=1.015+stain*mix(.49,1.04,grass);
        diffuseColor.rgb+=max(stain.r-.12,0.)*grass*vec3(.29,.18,.054);
      `}`);
  }
  return {
    apply(root){
      root.traverse(o=>{
        const m=o.material;
        if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!m?.isMeshStandardMaterial||
          m.transparent||m.map||m.userData.extraCompile||m.userData.ibl)return;
        if(!MATTE.has(m.name)&&o.name!=='MountainRock'&&o.name!=='PlayMat')return;
        texture??=paper(family);
        // Keep real reflections on metals, water, glass and enamel.
        m.userData.cheapIbl=true;
        m.userData.extraKey='-paper-'+family;
        m.userData.extraCompile=print;
      });
    },
    dispose(){texture?.dispose();},
  };
}
