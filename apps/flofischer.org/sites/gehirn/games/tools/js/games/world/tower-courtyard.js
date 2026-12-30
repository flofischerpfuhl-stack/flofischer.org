/**
 * The four craftsmen's yards around the tower. Everything is measured from
 * the pavement at -286 and joins the wall's opaque or illuminated relief.
 * The approaches end behind the handles and never project across a pin.
 */
import * as T from 'three';
import { mtx, rng } from './decor.js';

const districts=[
  // Water, reflection, bank, plaster, wood, roof, masonry, bloom, leaves
  [0x318e99,0xb5e7c7,0x405e4a,0xffdba3,0x76402a,0xbd462a,0xaea486,0xffb335,0x599845],
  [0x2a909f,0xa0e6dd,0x917650,0xffe6b7,0x914029,0x178689,0xd99054,0xff7252,0x389678],
  [0x73aec9,0xc0f3ff,0x647990,0xe19352,0x613c3a,0x234367,0xd3e4ed,0xe84b58,0x366c6a],
  [0xd23913,0xffb22e,0x312741,0x975249,0x282534,0x502e47,0x6a6275,0xff7430,0x7d394d],
];

export function courtyard({batch,world,seed,low,torches,dark}) {
  const [water,foam,bank,wall,wood,roof,stone,bloom,green]=districts[world];
  const rand=rng(seed*337+7);
  const frost=world===2,forge=world===3,market=world===1;
  const mat=batch('masonry'),glow=batch('glow');
  const brick=new T.BoxGeometry(),lump=new T.IcosahedronGeometry(1,0);
  const tip=new T.ConeGeometry(1,1,7),orb=new T.SphereGeometry(1,10,7);
  const pin=new T.CylinderGeometry(1,1,1,10);
  const rim=new T.TorusGeometry(1,.08,5,28),sun=new T.OctahedronGeometry(1);
  const side=seed%2?1:-1;
  const half=Math.PI*.5;
  const put=(shape,x,y,z,size,c,r=[0,0,0],lit=false)=>
    (lit?glow:mat).add(shape,mtx([x,y-286,z],r,size),c);
  const beam=(x,y,z,w,h,d,c,angle=0,lit=false)=>
    put(brick,x,y,z,[w,h,d],c,[0,0,angle],lit);
  function wheel(x,y,z,r,paddles) {
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/6;
      beam(x,y,z,r*1.94,r*.095,r*.29,wood,a);
      if(!paddles)continue;
      for(const d of [-1,1]) {
        const u=Math.cos(a)*d,v=Math.sin(a)*d;
        beam(x+u*r,y+v*r,z,11,6,24,0xb56a34,a);
        put(pin,x+u*r*.83,y+v*r*.83,z+10,[2.4,2,2.4],0xe9b24b,[half,0,0]);
      }
    }
    for(const d of [-1,1])put(rim,x,y,z+d*r*.18,r*.88,wood);
    put(pin,x,y,z,[r*.23,r*.76,r*.23],0xc48b41,[half,0,0]);
    put(pin,x,y,z+.38*r,[r*.09,3,r*.09],0x384353,[half,0,0]);
  }
  function windows(x,y,z,count,pitch) {
    for(let i=0;i<count;i++) {
      const xx=x+(i-(count-1)*.5)*pitch;
      beam(xx,y,z,13,18,3,wood);
      beam(xx,y,z+1,9,13,2,dark||forge?0xffce68:0x5ca7ac,0,true);
      beam(xx,y,z+2.6,1.3,15,2,wood);
      beam(xx,y+2,z+2.6,11,1.4,2,wood);
      beam(xx,y-9,z+2,17,3,5,stone);
    }
  }
  function hut(x,z,h) {
    const cap=frost?0xfffaff:roof;
    beam(x,h/2,z,98,h,68,wall);
    for(const y of [6,h-4,h-35])beam(x,y,z,104,6,74,wood);
    for(const d of [-1,1]) {
      beam(x+d*45,h/2,z+34,8,h+5,9,wood);
      beam(x+d*24,h+13,z,68,26,69,wall,-d*.49);
      beam(x+d*27,h+20,z,71,7,89,roof,-d*.5);
      beam(x+d*27,h+25,z,72,5,90,cap,-d*.5);
      beam(x+d*28,20,z+35,47,5,3,wood,d*.6);
    }
    windows(x,h-19,z+35,4,21);
    beam(x,h+16,z+37,25,7,6,wood);
    beam(x+22*side,h+35,z-10,15,39,14,stone);
    beam(x+22*side,h+55,z-10,22,6,21,wood);
    if(frost)torches.push({x:x+22*side,y:h+58-286,z:z-10,smoke:true});
    else wheel(x,h+15,z+41,13,false);
  }
  function stall(x,z,reverse) {
    const color=reverse?bloom:roof;
    for(const d of [-1,1]){
      const u=x+d*49;
      beam(u,34,z,5,69,6,wood);
      put(tip,u,73,z,[6,13,6],0xdf9a36);
      beam(u,30,z+22,4,56,4,wood);
    }
    beam(x,39,z-17,102,62,3,wall);
    beam(x,44,z-15,101,5,2,color);
    for(let i=-5;i<=5;i++){
      const c=i%2?color:0xffe1ad,u=x+10*i;
      put(brick,u,64,z+2,[10.1,4,55],c,[.28,0,0]);
      put(lump,u,55,z+29,[6,9,2.8],c);
    }
    beam(x,13,z+30,106,26,22,wood);
    beam(x,17,z+31,108,5,24,0xc57545);
    beam(x,26,z+30,111,5,26,stone);
    for(let i=0;i<4;i++) {
      const u=x+i*24-36;
      const paint=[0x9d5643,0xf7b733,0x389480,0xc53d1e][i];
      put(pin,u,32,z+33,[10,6,10],0xac572d);
      put(tip,u,39,z+33,[10,10+rand()*7,10],paint);
      beam(u,8,z+42,11,11,2,color,Math.PI*.25);
    }
    for(let i=0;i<3;i++) {
      const u=x+(i-1)*26;
      put(orb,u,12,z+57,[10,14,10],i===1?color:0xa64f2d);
      put(pin,u,25,z+57,[6,5,6],0xe3aa66);
    }
  }
  function lift(x,dx) {
    // Suspended gondola or iron skip and its load. Both cables meet
    // the same pair of towers, including the pulley at the end.
    const z=-178,metal=forge?wood:0x4c576c;
    for(let i=0;i<=1;i++) {
      const u=x+dx*i*312,h=139+83*i;
      for(const dir of [-1,1]) {
        beam(u+dir*11,h/2,z,7,h,9,metal,dir*.086);
        beam(u+dir*18,16,z,18,32,17,stone);
      }
      beam(u,h,z,55,7,10,metal);
      for(const dir of [-1,1])wheel(u+dir*17,h+3,z+5,10,false);
    }
    const a=dx*Math.atan2(83,312);
    for(const d of [-1,1])beam(x+dx*156,181+d*8,z+7,325,2.5,2,metal,a);
    const u=x+dx*102,top=166;
    beam(u,top+7,z+6,25,4,6,metal,a);
    beam(u,top-12,z+6,5,41,5,metal);
    if(forge){
      for(let i=-2;i<=2;i++)
        put(lump,u+i*10,top-35,z+6,[12,12+rand()*9,12],i%2?bank:0xff5d19,[0,0,i],i%2===0);
    }
    beam(u,top-56,z+6,58,43,35,forge?stone:0xc93339);
    beam(u,top-36,z+6,65,6,37,metal);
    beam(u,top-77,z+6,56,5,32,metal);
    if(!forge)windows(u,top-49,z+24,3,17);
    else for(const j of [-1,0,1])beam(u+j*22,top-56,z+25,4,37,4,metal);
    beam(u,top-68,z+24,58,3,3,0xffcb53);
  }
  function smelter(x,z) {
    beam(x,34,z,109,68,63,wall);
    for(const u of [-31,0,31]) {
      const h=u===0?153:125;
      put(pin,x+u,h/2,z,[14,h,14],u?wood:stone);
      for(const y of [66,77,h-7,h-21])put(pin,x+u,y,z,[17,5,17],u?stone:wood);
      beam(x+u,36,z+33,18,35,4,wood);
      beam(x+u,34,z+36,11,29,3,0xff6a20,0,true);
      for(const y of [29,37,45])beam(x+u,y,z+38,13,3,2,wood);
    }
    beam(x,63,z,120,7,79,wood);
    torches.push({x,y:153-286,z,smoke:true});
  }

  for(const d of [-1,1]){
    const first=d===side;
    // The outlet below each belfry meets a different watercourse.
    beam(d*594,.4,-46,550,1.3,188,bank);
    beam(d*600,1.2,-46,549,1.6,167,water,0,forge);
    for(let i=0;i<15;i++){
      const u=d*(340+rand()*355),z=rand()*142-117;
      beam(u,2.4,z,6+rand()*32,.7,1.2+rand()*3,foam,0,true);
      if(forge||frost)put(lump,u+6,3,z-3,[17,5,10],stone,[0,rand()*3,0]);
    }
    for(let i=0;i<17;i++){
      const u=d*(327+20*i);
      put(lump,u,3,44+rand()*9,[10+rand()*12,6+rand()*6,13],i%4?stone:bank,[0,i,0]);
    }
    const tx=d*(first?449:468);
    if(market) {
      // The palms are rooted in the rear court, visible over the awnings.
      stall(tx,-148,!first);
      stall(tx+d*132,-169,first);
      for(let j=0;j<3;j++){
        const u=tx+d*(j*71-12),h=104+rand()*48;
        beam(u,h/2,-209,9,h,9,wood,(j-1)*.07);
        for(let i=0;i<9;i++){
          const a=i/9*Math.PI*2;
          put(lump,u+(1-j)*.035*h+Math.sin(a)*23,h,-209+Math.cos(a)*23,
            [10,6,42],i%2?green:0x5bad5a,[.19,a,.16]);
        }
        put(lump,u,h-9,-197,10,wood);
      }
    } else if(frost||forge) {
      if(first)lift(d*373,d);
      if(forge)smelter(first?d*636:tx,-142);
      else {
        hut(first?d*624:tx,-170,66);
        const u=first?d*416:d*548;
        for(const y of [0,29,55]){
          put(tip,u,39+y,-136,[40-y*.28,79,40-y*.28],green);
          put(tip,u,51+y,-136,[31-y*.21,63,31-y*.21],0xf3ffff);
        }
      }
    } else {
      hut(tx,-175,first?72:62);
      if(first) {
        const u=tx-36*d;
        beam(u,27,-93,19,53,85,stone);
        wheel(u,45,-67,46,true);
      } else {
        // A timber landing with hanging lanterns.
        for(const a of [-1,1]){
          const u=tx+a*59;
          beam(u,39,-76,7,78,7,wood);
          beam(u+a*13,74,-76,32,5,5,wood);
          put(sun,u+a*22,61,-76,[9,15,9],0xffc159,[0,0,0],true);
        }
        beam(tx,13,-83,125,7,65,0xa56937);
      }
    }
    const u=d*(first?365:385);
    for(const k of [-1,1]){
      const x=u+26*k;
      for(let j=0;j<6;j++){
        const z=24-30*j;
        beam(x,16,z,6,34,6,wood);
        put(pin,x,35,z,[5,4,5],frost?0xfffeef:stone);
      }
      beam(x,28,-51,4,4,155,wood);
    }
    for(let i=0;i<20;i++)beam(u,8.5,35-i*9,51,6,8.1,i%3?0xb07644:0x995431);
    // Warm flagstones and a brass drain skirt the stone plinth.
    for(let j=0;j<5;j++)for(let i=0;i<11;i++){
      const c=new T.Color(stone).multiplyScalar(.69+rand()*.28);
      beam(d*(200+i*27+j%2*13),1,66+16*j,25,2+rand()*.8,14,c);
    }
    if(!low) {
      for(let i=0;i<23;i++){
        const r=3+rand()*7,x=d*(308+rand()*200),z=51+rand()*46;
        if(Math.abs(x-u)<33)continue;
        if(!forge){
          put(lump,x,4,z,[r*1.35,r*1.23,r],i%2?green:bank);
          for(let j=0;j<3;j++){
            const t=rand()*9+4;
            put(lump,x+rand()*10-4,t,z,[1.8,t+1,2.1],green,[0,i,rand()-.5]);
            put(sun,x,t*1.9,z,[2.8,3,2.8],i%3?bloom:0xfff0c4);
          }
        } else {
          put(sun,x,r,z,[r*.42,r*1.64,r*.54],i%3?stone:bloom,[0,0,rand()-.5],i%3===0);
        }
      }
    }
  }
  for(const g of [brick,lump,tip,orb,pin,rim,sun])g.dispose();
}
