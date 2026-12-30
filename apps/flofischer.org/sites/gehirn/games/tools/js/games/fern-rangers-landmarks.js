/**
 * Survey balloons, a sun gate, the glacier observatory and a rail foundry.
 * Drawn with the actual wide camera into the horizon once per region/resize.
 */
import { THREE as T } from './three-kit.js';
import { Batch, mtx } from './world/decor.js';

export function landmarks(scene,world,ground) {
  const structures=new Batch(), lamps=new Batch();
  const box=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,16);
  const ball=new T.SphereGeometry(1,16,10);
  const dome=new T.SphereGeometry(1,16,7,0,Math.PI*2,0,Math.PI*.5);
  const ring=new T.TorusGeometry(1,.125,6,24);
  const block=(p,s,c,r=[0,0,0],glow=false)=>(glow?lamps:structures).add(box,mtx(p,r,s),c);
  const pole=(p,r,h,c,rot=[0,0,0],glow=false)=>(glow?lamps:structures).add(cylinder,mtx(p,rot,[r,h,r]),c);
  const gold=0xefad4b, brass=0xb96b37, blue=0x315079, ink=0x27395a, paper=0xffe6ae;
  const aerostat=(x,y,z,r,paint)=>{
    // An air-filled envelope with twelve sewn panels, a collar and a basket.
    for(let i=0;i<12;i++){
      const segment=new T.SphereGeometry(1,3,13,i*Math.PI/6,Math.PI/6,0,2.7);
      structures.add(segment,mtx([x,y,z],[0,.18,0],[r,r*1.14,r]),i%2?paper:paint);
      segment.dispose();
    }
    pole([x,y-r,z],r*.49,r*.2,paint);
    pole([x,y-1.11*r,z],r*.46,r*.075,gold);
    for(const dir of [-1,1])block([x+dir*r*.31,y-r*1.39,z],[r*.056,r*.57,r*.056],brass,[0,0,-dir*.23]);
    block([x,y-r*1.74,z],[r*.57,r*.36,r*.5],brass);
    block([x,y-r*1.58,z],[r*.65,r*.11,r*.6],ink);
    block([x,y-r*1.17,z],[r*.13,r*.18,r*.16],0xffb661,[0,0,0],true);
  };
  if(world===0) {
    aerostat(-100,35,-262,6.6,0xfe5245);
    aerostat(-61,29,-242,3.8,0x178793);
    aerostat(148,35,-330,4.7,0xf4b840);
    // A ridge village, with pitched roofs, lit attics and a chapel.
    for(const side of [-1,1])for(let i=0;i<7;i++) {
      const x=side*(76+i*16.5),z=-284-i*6,h=ground(x,z)+3;
      const roof=i%3===0?0x2a7082:i%3===1?0xa64e3e:0xd98636;
      const rise=i===2?10:Math.cos(i*3)*1.6;
      block([x,h-5+rise/2,z],[12,14+rise,8],paper);
      block([x,h+2+rise,z],[12.2,1.2,8.2],brass);
      for(const d of [-1,1]){
        block([x+d*3.48,h+rise+4,z],[8.6,1.18,10],roof,[0,0,-d*.61]);
        block([x+d*3,h+rise-.3,z+4],[2,2.4,.72],blue);
        block([x+d*3,h+rise-.3,z+4.4],[1.3,1.6,.24],0xffcc76,[0,0,0],true);
      }
      if(i===2) {
        const spire=new T.ConeGeometry(5,12,8);
        structures.add(spire,mtx([x,h+19+rise,z]),blue);
        spire.dispose();
        pole([x,h+rise+9,z],3.9,10,paper);
        pole([x,h+rise+26,z],.41,6,gold);
      }
    }
  } else if(world===1) {
    const z=-229;
    for(const side of [-1,1]){
      const arc=new T.TorusGeometry(1,.22,6,18,Math.PI);
      for(let j=0;j<7;j++){
        const x=side*(46+20*j), y=19+.022*j;
        block([x,y-12,z],[6,24,7],0xc17250);
        block([x,y,z],[8,2,9],paper);
        if(j) structures.add(arc,mtx([x-side*10,y,z],[0,0,0],[10,9,13]),0xd49356);
        block([x,y+11,z],[21,3,8],0xd19156);
        block([x,y+13,z],[21,1,9],paper);
      }
      arc.dispose();
      const x=side*45;
      block([x,19,z],[13,37,14],0xd78e50);
      for(const h of [26,35,38]) block([x,h,z],[16,1.8,16],h===35?0x277784:paper);
      structures.add(dome,mtx([x,39,z],[0,0,0],6.9),0x198f92);
      pole([x,47,z],.55,7,gold);
    }
  } else if(world===2) {
    for(const [x,z,r] of [[-104,-257,13],[89,-205,9]]){
      const y=ground(x,z)+14;
      pole([x,y-6,z],r,23,blue);
      for(const k of [-5,3,5]) pole([x,y+k,z],r+1,1.35,k===3?brass:paper);
      structures.add(dome,mtx([x,y+5,z],[0,0,0],[r,r*.87,r]),0x6086ac);
      pole([x+5,y+17,z+5],r*.18,r*1.6,brass,[0,0,-.96]);
      pole([x+11,y+21,z+5],r*.22,r*.3,gold,[0,0,-.96]);
      for(let i=-1;i<=1;i++)block([x+i*.58*r,y-1,z+.96*r],[r*.19,3,3],0xffd08b,[0,0,0],true);
    }
  } else {
    for(const [x,z] of [[-89,-223],[75,-237]]){
      const y=ground(x,z)+10;
      block([x,y-6,z],[51,19,25],0x49324f);
      for(let i=-1;i<=1;i++){
        const h=21-i*i*8;
        pole([x+18*i,y+h*.45,z],4,h,0x53303b);
        for(let j=0;j<3;j++)pole([x+18*i,y+h*(.97-.16*j),z],4.6,1.5,j===1?ink:0xff7025,[0,0,0],j!==1);
        for(let j=0;j<4;j++)structures.add(ball,mtx([x+18*i+3*j,y+h+j*4,z],[0,0,0],3.7+j*.68),0x492844);
      }
      lamps.add(ring,mtx([x,y-4,z+13],[0,0,0],6),0xf25122);
    }
  }
  scene.add(structures.mesh({roughness:.89}));
  if(!lamps.empty)scene.add(lamps.mesh({glow:true}));
  for(const g of [box,cylinder,ball,dome,ring])g.dispose();
}
