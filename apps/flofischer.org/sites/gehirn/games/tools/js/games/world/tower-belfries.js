/**
 * The two workshops beside the playable shaft. All the stonework, the gears
 * and the planting share the scenery batches. Only the glass and the tiles
 * have maps of their own. The complete model is part of the one-time bake.
 */
import { THREE as T } from '../three-kit.js';
import { mtx, rng } from './decor.js';
import { canvasTexture, hipRoofGeometry } from './tower-dressing.js';

const districts = [
  {tile:0x28616a, shade:0x153844, rail:0x5d4334, gold:0xe9ae58, leaf:0x498140, light:0xa7c448, stone:0xceab7a, flower:0xffae70,
    glass:['#15455f','#1d8b8b','#69d9bb','#ffe792']},
  {tile:0x198390, shade:0x19404d, rail:0x553535, gold:0xefad4e, leaf:0x238379, light:0x83a44c, stone:0xf0c37f, flower:0xff7963,
    glass:['#483260','#d65d4b','#f4ac52','#fff1bb']},
  {tile:0x4267a2, shade:0x273b62, rail:0x403859, gold:0xf2c67b, leaf:0x547ea5, light:0xb4e9f1, stone:0xc9dce6, flower:0xe2fbfe,
    glass:['#4c3375','#6457c9','#62cdec','#ebffdd']},
  {tile:0x673655, shade:0x31273a, rail:0x351e2c, gold:0xf69a48, leaf:0xa34841, light:0xe98632, stone:0xab8580, flower:0xffc257,
    glass:['#4a1f41','#b12632','#f87830','#ffe886']},
];

function glasswork(palette) {
  return canvasTexture(192,336, (g,w,h)=>{
    const [rim,low,mid,sun]=palette;
    const gradient = g.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,rim],[.22,low],[.68,mid],[1,low]]) gradient.addColorStop(t,c);
    g.fillStyle=gradient;
    g.fillRect(0,0,w,h);
    const line=(x,y,b,d)=>{g.beginPath();g.moveTo(x,y);g.lineTo(b,d);g.stroke();};
    const fill=(color,points)=>{
      g.beginPath();
      for (const [x,y] of points) g.lineTo(x,y);
      g.closePath();g.fillStyle=color;g.fill();g.stroke();
    };
    g.strokeStyle=rim;g.lineWidth=4;
    for(let i=-8;i<8;i++){
      line(i*56,0,i*56+246,h);line(i*56,0,i*56-246,h);
    }
    const backing=g.createRadialGradient(96,164,1,96,164,124);
    backing.addColorStop(0,sun);backing.addColorStop(1,sun+'00');
    g.fillStyle=backing;g.fillRect(0,0,w,h);
    g.translate(96,163);
    g.scale(.94,1.43);
    for(let k=0;k<8;k++){
      fill(k%2===0?sun:mid,[[0,-88],[15,-37],[0,-9],[-15,-37]]);
      g.rotate(Math.PI/4);
    }
    g.scale(1/.94,1/1.43);
    g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fillStyle=sun;g.fill();g.stroke();
    for(const dx of [-79,79]) {
      g.strokeStyle=mid;g.lineWidth=6;
      line(dx,0,dx,173);
    }
  });
}

export function belfries({
  scene, batch, add, plant, geometry, material, texture, box, pierMat, world, seed, variant, dark, S, W, roofMap,
}) {
  const d=districts[world], random=rng(seed*311+19);
  const relief=batch('masonry'), gleam=batch('glow');
  const unit=new T.BoxGeometry(), ball=new T.IcosahedronGeometry(1,0);
  const pin=new T.CylinderGeometry(1,1,1,12), gem=new T.OctahedronGeometry(1);
  const semi=new T.TorusGeometry(1,.17,5,20,Math.PI);
  const ring=new T.TorusGeometry(1,.075,6,36);
  const piece=(g,c,pos,size,rot=[0,0,0],glow=false)=>
    (glow?gleam:relief).add(g,mtx(pos,rot,size),c);
  const plank=(x,y,z,w,h,b,c,rot=0)=>piece(unit,c,[x,y,z],[w,h,b],[0,0,rot]);
  const disc=(x,y,z,r,c,h=3,glow=false)=>piece(pin,c,[x,y,z],[r,h,r],[Math.PI/2,0,0],glow);
  const trim=new T.Color(d.stone).lerp(new T.Color(d.rail),.35);
  const masonry=new T.Color(S.pier).multiplyScalar(.69);
  const sill=(x,y,z,w,depth)=>{
    plank(x,y-8,z,w-18,9,depth-10,d.rail);
    plank(x,y-3,z,w,8,depth,trim);
    plank(x,y+2,z,w+3,4,depth+2,d.stone);
    plank(x,y-7,z+depth*.5,w-3,1.8,2,d.gold);
  };
  // UVs in real arch coordinates leave the crown of the window curved.
  const sh=new T.Shape();
  sh.moveTo(-.5,0);sh.lineTo(-.5,1.25);
  sh.absarc(0,1.25,.5,Math.PI,0,true);sh.lineTo(.5,0);sh.closePath();
  const windowGeo=geometry(new T.ShapeGeometry(sh,12));
  const uv=windowGeo.getAttribute('uv');
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)+.5,uv.getY(i)/1.75);
  const map=texture(glasswork(d.glass));
  const glass=material(0xffffff,.45,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:dark?.52:.16});
  const roof=material(0xffffff,.76,{map:roofMap});
  const topGeo=geometry(hipRoofGeometry(81,74,world===2?5:21,world===2?83:57,1.62));
  const arch=(x,y,z,w)=>{
    const r=w*.5, rise=w*1.25, top=y+rise;
    piece(semi,trim,[x,top,z-2],[r+8,r+8,58]);
    piece(semi,d.rail,[x,top,z],[r+2,r+2,43]);
    for(const side of [-1,1]) {
      plank(x+side*(r+6),y+rise*.5,z-3,15,rise+2,14,trim);
      plank(x+side*(r+2),y+rise*.5,z,6,rise,10,d.rail);
      plank(x+side*(r+7),top,z+2,19,5,19,d.stone);
      plank(x+side*(r+8),y+4,z+1,19,9,19,d.stone);
    }
    for(let i=-3;i<=3;i++) {
      const t=i*Math.PI/8;
      plank(x+Math.sin(t)*(r+9),top+Math.cos(t)*(r+9),z+4,
        i?10:14,i?9:18,10,i?trim:d.gold,-t);
    }
    const pane=new T.Mesh(windowGeo,glass);
    pane.scale.setScalar(w);pane.position.set(x,y,z);scene.add(pane);
    plank(x,y+rise*.5,z+2,2,rise,3,d.rail);
    plank(x,top,z+2,w,3,3,d.rail);
    for(const dx of [-.32,.32])plank(x+dx*w,y+rise*.5,z+2,2,rise,3,d.rail);
    sill(x,y-3,z-3,w+44,27);
  };
  const timepiece=(x,y,z,r,side)=>{
    disc(x,y,z,r+4,d.rail,9);
    disc(x,y,z+6,r,d.shade);
    piece(ring,d.gold,[x,y,z+9],r);
    const hand=(a,len,w,c,k)=>{
      plank(x-Math.sin(a)*len/2,y+Math.cos(a)*len/2,z+11+k,w,len,2,c,a);
    };
    for(let k=0;k<12;k++) {
      const t=k*Math.PI/6;
      plank(x+Math.sin(t)*r*.77,y+Math.cos(t)*r*.77,z+9,k%3?1.6:2.6,k%3?r*.17:r*.25,1.4,d.stone,-t);
    }
    hand(side*(.91+variant*.44),r*.48,3.8,d.gold,0);hand(side*(-.52-variant*.3),r*.69,2.4,S.emblem,2);
    disc(x,y,z+15,3.1,d.gold);
  };
  const plantBox=(x,y,z,side)=>{
    // Cut enamel leaves, crystal pendants on Hibern and iron coals on Vulkara.
    for(let i=0;i<8;i++){
      const anchor=x+side*(i*10-34), c=random()<.6?d.leaf:d.light;
      const h=7+random()*11;
      piece(ball,c,[anchor,y+5,z],[8,6+random()*4,7]);
      piece(gem,i%3?d.light:d.leaf,[anchor+2,y+9,z],[4,h,4],[.23,0,side*(random()-.45)*2]);
      if(i%3===0)piece(ball,d.flower,[anchor-1,y+13,z+4],[4,4,4]);
      if(i%4===0) {
        const n=3+Math.floor(random()*4);
        for(let j=0;j<n;j++)
          piece(gem,j%2?d.light:d.leaf,[anchor+Math.sin(j)*4,y+1-j*8,z+8],[7-j*.52,9-j*.6,3],[0,0,j%2?.54:-.53]);
      }
    }
  };
  for(const side of [-1,1]) {
    const x=side*253, roofY=202+side*(variant-1)*15, z=-111;
    const face=z+54;
    box(x,(roofY-286)/2,z,140,roofY+286,108,pierMat,8);
    box(x,-244,z,152,88,124,pierMat,5);
    for(const j of [-1,1]) {
      const x0=x+j*63;
      plank(x0,(roofY-286)/2,face-2,14,roofY+286,20,masonry);
      for(let y=-276;y<roofY;y+=28) {
        const q=((y+276)/28)%2;
        plank(x0+(q?j*2:0),y,face+6,q?14:21,25,11,q?masonry:trim);
      }
    }
    // Recessed portcullis and a gallery with flowering window boxes.
    const bottom=-274, entrance=68;
    disc(x,bottom+101,face+5,37,trim,12);
    disc(x,bottom+101,face+10,31,d.shade);
    plank(x,bottom+51,face+9,entrance,103,7,d.shade);
    for(let i=-3;i<=3;i++){
      const h=103+Math.sqrt(1000-i*i*76);
      plank(x+8.8*i,bottom+h/2,face+14,6,h,6,i%2?d.rail:masonry);
    }
    for(const dy of [42,90]){
      plank(x,bottom+dy,face+18,entrance,5,6,d.rail);
      for(let i=-1;i<=1;i++)disc(x+i*22,bottom+dy,face+22,2.4,d.gold);
    }
    piece(ring,d.gold,[x,bottom+68,face+25],7.5);
    sill(x,-116,z,161,146);
    for(const j of [-1,1]){
      const px=x+j*44;
      plank(px,-125,face+8,15,32,28,trim);
      plank(px,-131,face+12,11,34,11,d.stone,j*.26);
    }
    arch(x,-81,face+6,64);
    plantBox(x,-77,face+25,side);
    if(W.plant.length)plant(W.plant[(variant+Number(side>0))%W.plant.length],[x+42*side,-109,face+13],31,[0,random()*6,0]);
    sill(x,66,z,149,123);
    const cy=(roofY+66)*.5;
    for(let i=-1;i<=1;i++) {
      const dx=i*38;
      plank(x+dx,cy,face+1,30,roofY-72,6,i===0?d.shade:masonry);
      if(i) {
        plank(x+dx,cy,face+5,16,roofY-72,5,d.tile);
        piece(gem,d.gold,[x+dx,cy,face+9],[6,14,4]);
      }
    }
    timepiece(x,cy,face+11,30,side);
    sill(x,roofY,z,164,140);
    for(let j=-3;j<=3;j++)plank(x+j*21,roofY-13,face+8,9,15,18,trim);
    if(world===1) {
      // Copper ribs on the turquoise domes of Sahrun.
      const dome=new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2);
      piece(dome,d.tile,[x,roofY+4,z],[74,71,69]);
      for(let i=0;i<4;i++)piece(semi,d.gold,[x,roofY+4,z],[74,71,15],[0,i*Math.PI/4,0]);
      dome.dispose();
    } else {
      const cap=new T.Mesh(topGeo,roof);
      cap.position.set(x,roofY+4,z);cap.castShadow=cap.receiveShadow=true;scene.add(cap);
      const h=world===2?83:57, corner=world===2?5:21;
      plank(x,roofY+h+6,z,corner*2+9,7,9,d.rail);
      // Sloping roof hips meet the ridge in 3D.
      for(const dir of [-1,1]) {
        const a=new T.Vector3(x+81*dir,roofY+6,z+74);
        const b=new T.Vector3(x+corner*dir,roofY+6+h,z);
        const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
        relief.add(pin,new T.Matrix4().compose(a.clone().lerp(b,.5),q,new T.Vector3(3.2,a.distanceTo(b),3.2)),world===2?0xe4f7ff:d.rail);
      }
    }
    const apex=roofY+(world===1?73:world===2?86:62);
    plank(x,apex+13,z,3.5,31,3.5,d.rail);
    piece(gem,d.gold,[x,apex+26,z],[6,12,6]);
    disc(x,apex+17,z+1,3,d.gold);
    if(world===2)for(let i=-4;i<=4;i++)piece(gem,0xd3f6ff,[x+i*16,roofY-10,face+19],[5,random()*22+6,4]);
    if(world===3)for(const j of [-1,1]) {
      const xx=x+j*56;
      piece(pin,d.rail,[xx,roofY+8,z+47],[10,37,10]);
      piece(gem,0xff882c,[xx,roofY+41,z+47],[10,23,10],[0,0,j*.22],true);
    }
    if(world===0) {
      for(const dx of [-53,49])add('woodland_ivy_hanging',[x+dx,roofY-13,face+20],62,[0,side*.4,0]);
    }
    if(world===3)add('fw_basalt_columns',[side*363,-299,-107],62,[0,random()*4,0],S.rockTint);
    else add(W.channel[0],[side*347,-303,-112],41,[0,random()*4,0],S.rockTint);
  }
  for(const g of [unit,ball,pin,gem,semi,ring])g.dispose();
}

/** A cut, folded pennant with an embroidered compass. */
export function vane(x, y, z, S, relief) {
  const cloth=new T.PlaneGeometry(1,1,15,3);
  const pos=cloth.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const t=pos.getX(i)+.5, v=pos.getY(i), curve=Math.sin(6.6*t);
    const notch=1-Math.max(0,1-Math.abs(v)*2)*.28;
    pos.setXYZ(i,t*44*notch,v*(23-5*t)+curve*3,curve*5);
  }
  cloth.computeVertexNormals();
  relief.add(cloth,mtx([x,y,z]),S.banner);
  const diamond=new T.OctahedronGeometry(1), sphere=new T.IcosahedronGeometry(1,1);
  relief.add(diamond,mtx([x+12,y+2.7,z+6],[0,0,0],[4.5,7,1.6]),S.emblem);
  relief.add(sphere,mtx([x,y+14,z],[3,0,0],3.2),S.emblem);
  cloth.dispose();diamond.dispose();sphere.dispose();
}
