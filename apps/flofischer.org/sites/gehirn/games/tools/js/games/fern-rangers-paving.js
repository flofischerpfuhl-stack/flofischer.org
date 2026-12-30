/** Quartermaster's roads. One seamless, locally generated tile per region.
 * The rolling surface, gilded kerbs and paired wheel ruts use the same UVs.
 * Gold enamel marks the route edge, leaving both firing lanes clear. */
import * as T from 'three';

const paving = {
  meadow: { base:'#927357', pale:'#cbb48e', deep:'#bda07f', edge:'#4d684b', gold:'#ffe69d', leaf:'#658445' },
  dunes:  { base:'#8e674b', pale:'#d0ab79', deep:'#c49465', edge:'#257677', gold:'#ffdb77', leaf:'#c17236' },
  frost:  { base:'#677992', pale:'#b4c6cf', deep:'#98afc4', edge:'#396490', gold:'#d9ffff', leaf:'#ddfbff' },
  ember:  { base:'#342d42', pale:'#766272', deep:'#625466', edge:'#3e344a', gold:'#ffbc71', leaf:'#f18b4e' },
};

export function pavingTile(name, length) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=768;
  const g=tile.getContext('2d'), p=paving[name] || paving.meadow;
  g.scale(1.5,1.5);
  let seed=1209;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle=p.base;g.fillRect(0,0,512,512);
  for(let row=0; row<12; row++) {
    // Identical brick at the left and right seam in alternating rows.
    const y=row*512/12;
    for(let i=0;i<8;i++){
      const left=i*64+(row%2)*32;
      const paint=rand()<.52?p.pale:p.deep;
      for(let x=left;x+65>0;x-=512){
        g.fillStyle=paint;
        g.beginPath();g.roundRect(x+.92,y+.9,62.2,40.5,3.8);g.fill();
        g.fillStyle='#ffefcb3b';g.fillRect(x+5,y+1.6,54,1.7);
        g.fillStyle='#30222b29';g.fillRect(x+5,y+39,54,1.8);
        g.fillStyle='#3c31431f';
        g.beginPath();g.moveTo(x+62,y+25);g.lineTo(x+62,y+39);g.lineTo(x+48,y+39);g.fill();
      }
    }
  }
  for(let i=0;i<4100;i++){
    g.fillStyle=i&1?'#fff5d715':'#31132b0d';
    g.fillRect(rand()*512,rand()*512,.6+rand()*5,.5+rand()*1.7);
  }
  // Diffuse tyre tracks and small triangular tool marks. Their centres
  // follow the two 3 m lanes, with a much fainter pair on the centre line.
  for(const mid of [128,256,384])for(const offset of [-43,43]){
    g.save();
    const x=mid+offset;
    g.globalAlpha=mid===256?.43:.78;
    const rut=g.createLinearGradient(x-16,0,x+16,0);
    rut.addColorStop(0,'#2c182100');rut.addColorStop(.5,'#2c182133');rut.addColorStop(1,'#2c182100');
    g.fillStyle=rut;g.fillRect(x-16,0,32,512);
    for(let i=0;i<36;i++){
      g.save();g.translate(x,(i+.5)*512/36);
      g.rotate(offset<0?-.44:.44);
      g.fillStyle='#3723291f';g.fillRect(-6,-1,12,2.4);g.restore();
    }
    g.restore();
  }
  // Soft occlusion where the raised bank meets the paving, then a narrow
  // enamel ribbon, compass points and the region's inlaid leaf.
  for(const mirrored of [false,true]){
    g.save();
    if(mirrored){g.translate(512,0);g.scale(-1,1);}
    const rim=g.createLinearGradient(0,0,61,0);
    rim.addColorStop(0,'#21152aac');rim.addColorStop(.29,'#341d214e');rim.addColorStop(1,'#28132800');
    g.fillStyle=rim;g.fillRect(0,0,61,512);
    g.fillStyle=p.edge;g.fillRect(6,0,12,512);
    g.fillStyle=p.gold;g.fillRect(7.5,0,1.7,512);g.fillRect(16,0,.9,512);
    for(let i=0;i<4;i++){
      const y=128*i+48;
      g.save();g.translate(12,y);g.scale(1,1.3);g.rotate(Math.PI/4);
      g.fillStyle=p.edge;g.fillRect(-8,-8,16,16);
      g.fillStyle=p.gold;g.fillRect(-6,-6,12,12);
      g.fillStyle=p.edge;g.fillRect(-3,-3,6,6);
      g.restore();
      for(let j=0;j<3;j++){
        g.fillStyle=p.gold;g.globalAlpha=.74-.14*j;
        g.beginPath();g.moveTo(9.7,y+28+7*j);g.lineTo(13,y+24+7*j);
        g.lineTo(15.7,y+28+7*j);g.lineTo(13,y+26+7*j);g.fill();
      }
      g.globalAlpha=1;
      for(let j=0;j<9;j++){
        const d=rand(),x=24+rand()*rand()*34;
        g.fillStyle=j%3===0?p.gold:p.leaf;
        g.globalAlpha=.34+.32*rand();
        g.beginPath();g.ellipse(x,y-35+rand()*98,1.1+d*1.7,.74+d*4.4,rand()*2.2,0,Math.PI*2);g.fill();
      }
      g.globalAlpha=1;
    }
    g.restore();
  }
  const tex=new T.CanvasTexture(tile);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(1,length/8);tex.anisotropy=4;
  return tex;
}
