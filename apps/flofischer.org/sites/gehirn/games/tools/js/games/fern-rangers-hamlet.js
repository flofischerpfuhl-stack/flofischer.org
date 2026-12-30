/** Roadside houses are seen through both gables as well as head-on.
 * Keep windows and shutters on all four sides. Everything goes into the
 * same lit vertex stream as the rest of the gardens. */
import * as T from 'three';
import { Batch,mtx } from './world/decor.js';

export function inn(tint=0xbb4739,shutter=0x488b75) {
  const b=new Batch(),lit=new Batch(),box=new T.BoxGeometry();
  const oat=0xffe6bc,oak=0x774632,walnut=0x513237,stone=0xaf9680,sea=0x325577;
  const block=(x,y,z,w,h,d,c,rot=0,beam=0)=>{
    b.add(box,mtx([x,y,z],[rot,0,beam],[w,h,d]),c);
  };
  block(0,.228,0,.656,.7,.556,oat);
  block(0,.56,0,.647,.396,.396,oat,Math.PI/4);
  block(0,.018,0,.713,.162,.613,stone);
  for(const height of [.127,.523])block(0,height,0,.702,.037,.585,oak);
  for(const side of [-1,1]){
    for(const z of [-.261,.261])block(.314*side,.317,z,.05,.472,.052,oak);
    const x=.334*side;
    block(x,.35,0,.028,.245,.31,walnut);
    for(const k of [-1,1]){
      block(x+.012*side,.357,k*.071,.031,.18,.114,sea);
      lit.add(box,mtx([x+.03*side,.37,k*.071],[0,0,0],[.018,.142,.094]),0xffcf71);
      block(x+.032*side,.303,k*.207,.047,.236,.097,shutter);
    }
    block(x+.036*side,.37,0,.026,.014,.28,oak);
    block(x+.032*side,.237,0,.096,.06,.36,oak);
    block(x+.049*side,.278,0,.086,.041,.33,0x568444);
    block(x,.65,0,.031,.141,.132,oak);
    block(x+side*.012,.656,0,.039,.096,.084,0xd18c42);
    // Door, portico and two illuminated windows.
    const z=side*.291;
    block(0,.255,z,.176,.361,.048,oak);
    block(0,.239,z+.019*side,.13,.32,.034,shutter);
    block(0,.332,z+.04*side,.084,.076,.013,walnut);
    block(0,.095,z+.033*side,.21,.066,.136,stone);
    block(0,.452,z+.019*side,.244,.042,.148,shutter,.168*side);
    for(const k of [-1,1]) {
      block(k*.196,.335,z,.139,.21,.032,walnut);
      lit.add(box,mtx([k*.196,.342,z+.021*side],[0,0,0],[.107,.159,.02]),0xffdd85);
      block(k*.196,.344,z+.037*side,.013,.173,.018,oak);
      block(k*.196,.331,z+.036*side,.134,.015,.017,oak);
      block(k*.196,.225,z+.027*side,.167,.038,.078,shutter);
    }
    // Four overlapping ceramic courses follow the roof rake.
    block(0,.674,side*.18,.782,.057,.509,walnut,side*.775);
    for(let i=0;i<4;i++) {
      const t=i*.092;
      block(0,.845-t,side*(.053+t),.778,.053,.141,tint,side*.68);
    }
    block(0,.55,side*.354,.787,.052,.045,oak);
  }
  block(0,.909,0,.808,.059,.071,tint);
  block(-.218,.865,-.142,.104,.291,.106,stone);
  block(-.218,1.005,-.142,.14,.054,.143,walnut);
  box.dispose();
  return [{mat:'matte',geometry:b.geometry()},{mat:'glow',geometry:lit.geometry()}];
}
