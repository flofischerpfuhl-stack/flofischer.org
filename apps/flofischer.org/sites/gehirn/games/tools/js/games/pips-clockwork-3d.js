/** An enamel instrument in the shaft of the existing vault. The static
 * backplate, ribs and socket collars share a batch. Only working parts and
 * the rolling stones change during a turn. */
import * as T from 'three';
import { FieldKit } from './field-kit.js';
import { BX,BY } from './pips-tower-assets.js';
import { START, SOCKET, colX } from './pips-clockwork-drive.js';
import { WIDTH, METALS, STONES, movement } from './pips-clockwork.js';

const COPPER=0xbb763e, GOLD=0xf5c776, INK=0x102536, CREAM=0xfff0cc;
const METAL=[0x235559,0x563942,0x2a4666,0x492f4b];
const HALFTURN=Math.PI*.5;

export class ClockStage {
  constructor(scene,drive,world,env){
    this.frame=new FieldKit(scene,240);
    this.drive=new FieldKit(scene,340);
    const k=this.frame,b=k.block,l=k.light,c=k.round;
    k.begin();
    const stone=METAL[world];
    k.put(b,0,BY(286),-22,270,474,20,0x804825);
    k.put(b,0,BY(286),-16,264,468,14,stone);
    for(let i=0;i<WIDTH;i++){
      const x=BX(colX(i));
      k.put(b,x,BY(284),-11,49,460,6,INK);
      k.put(b,x,BY(282),-9,43,451,4,stone);
      k.put(b,x-18,BY(283),-6,1.3,427,2.4,0x223643);
      k.put(b,x+18,BY(283),-6,1.3,427,2.4,0x223643);
      for(const h of [61,517])k.put(c,x,BY(h),-6,5.5,4,5.5,GOLD,0,0,HALFTURN);
      const n=drive.b.goal.indexOf(i);
      if(n<0){
        k.put(b,x,BY(SOCKET+8),-1,39,12,12,INK);
        for(let j=-1;j<2;j++)k.put(b,x+j*10,BY(SOCKET+8),5,4,9,2,COPPER,0,-.45);
      }else{
        k.put(c,x,BY(SOCKET),-5,43,9,43,COPPER,0,0,HALFTURN);
        k.put(c,x,BY(SOCKET),-1,38,5,38,STONES[n],0,0,HALFTURN);
        k.put(c,x,BY(SOCKET),1,32,5,32,INK,0,0,HALFTURN);
        for(const side of [-1,1])k.put(b,x+17*side,BY(SOCKET+4),6,4,15,12,GOLD,0,-side*.28);
      }
    }
    for(const t of drive.b.tiles){
      const x=BX(t.x),y=BY(t.y);
      if(t.kind==='bar'){
        k.put(b,x,y-17,-2,47,10,6,INK);
        for(const side of [-1,1]) {
          k.put(b,x+21*side,y-17,1,7,13,14,COPPER);
          k.put(l,x+21*side,y-17,8,2,6,1,GOLD);
        }
      } else if(t.kind==='warp'){
        k.put(c,x,y-8,-2,35,6,35,0x9263cb,0,0,HALFTURN);
        k.put(c,x,y-8,1,26,6,26,0x1b1933,0,0,HALFTURN);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          k.put(l,x+14*Math.cos(a),y-8+14*Math.sin(a),4,3,3,3,0xe3bdff);
        }
      } else if(t.kind==='trip'){
        k.put(c,x,y-8,-2,24,7,24,GOLD,0,0,HALFTURN);
        for(let j=0;j<4;j++)k.put(b,x,y-8,-1,6,31,5,GOLD,0,j*Math.PI/4);
      } else if(t.kind==='air'){
        k.put(b,x,y-7,-5,2,10,2,0x193341);
      } else if(t.kind!=='glass') {
        k.put(c,x,y-11,-2,18,8,18,COPPER,0,0,HALFTURN);
      }
    }
    k.end();
    this.stones=new T.InstancedMesh(new T.SphereGeometry(1,20,12),
      new T.MeshStandardMaterial({roughness:.27,metalness:.12,envMap:env,envMapIntensity:.85}),drive.stones.length);
    this.stones.frustumCulled=false;
    for(const [i,t] of drive.stones.entries())this.stones.setColorAt(i,new T.Color(t.color));
    this.matrix=new T.Matrix4();
    scene.add(this.stones);
    this.draw(drive);
  }
  draw(clock) {
    const k=this.drive,b=k.block,c=k.round,l=k.light;
    const {before,frame}=clock;
    const t=clock.k*clock.k*(3-2*clock.k);
    k.begin();
    for(const tile of clock.b.tiles) {
      const x=BX(tile.x),y=BY(tile.y)-17;
      const tint=tile.clock?0xeaf0ff:METALS[tile.key]||GOLD;
      const now=movement(tile,frame.bits,frame.nuts);
      const previous=movement(tile,before.bits,before.nuts);
      const highlight=tile.key!=null && (tile.key===clock.hot || tile.key===clock.lit);
      if(tile.kind==='bar'||tile.kind==='glass'){
        const closed=(previous===null?1-t:0)+(now===null?t:0);
        const glaze=tile.kind==='glass'?(closed?0xb9ccda:0x9fe5fd):tint;
        const w=2+closed*18;
        for(const side of [-1,1]){
          const xx=x+side*(20-w*.5);
          k.put(b,xx,y,5,w,8,12,glaze);
          k.put(l,xx,y+2,11,w,1.8,1,highlight?0xffffff:glaze);
        }
        if(tile.kind==='glass'&&closed<.5) k.put(l,x,y,-1,37,2,2,0x9fe5fd);
      }else if(tile.kind==='ramp'||tile.kind==='fork'||tile.kind==='rocker'){
        const angle=-(previous+(now-previous)*t)*.48;
        k.put(b,x,y+5,3,38,8,11,tint,0,angle);
        k.put(c,x,y+5,7,10,8,10,INK,0,0,HALFTURN);
        if(tile.kind==='rocker')for(const v of [-1,1])
          k.put(l,x+12*v*Math.cos(angle),y+5+12*v*Math.sin(angle),9,4,8,1,INK,0,angle);
      }
    }
    for(const [i,o] of clock.stones.entries()){
      const r=14*Math.max(.002,o.scale);
      this.matrix.makeScale(r,r,r).setPosition(BX(o.x),BY(o.y),o.z+7);
      this.stones.setMatrixAt(i,this.matrix);
      if(frame.at[i]>=clock.b.size) {
        k.put(l,BX(o.x),BY(SOCKET+20),6,18,2,4,CREAM);
      }
    }
    this.stones.instanceMatrix.needsUpdate=true;
    k.end();
  }
  dispose(){
    this.frame.dispose();this.drive.dispose();
    this.stones.removeFromParent();this.stones.dispose();
    this.stones.material.dispose();this.stones.geometry.dispose();
  }
}
