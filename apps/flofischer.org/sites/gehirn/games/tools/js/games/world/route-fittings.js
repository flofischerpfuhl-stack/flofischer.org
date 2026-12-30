/**
 * Miniature gateways on the route map. A single coloured casting per theme,
 * repeated at the actual authored positions and headings. These fittings are
 * scenery. Selection still uses the pad, the arch and the painted token.
 */
import * as T from 'three';
import { Batch, mtx } from './decor.js';

const IVORY=0xffefbc, BRASS=0xf2ae49, CHESTNUT=0x9d5537, INK=0x1e3947;
const LIVERY=[0x239780,0xd55943,0x5384cc,0xa74775];

function casting(family,world) {
  const b=new Batch(), accent=LIVERY[world % 4];
  const box=new T.BoxGeometry(), jewel=new T.OctahedronGeometry(.5);
  const drum=new T.CylinderGeometry(.5,.5,1,10);
  const put=g=>(color,x,y,z,w,h,d,az=0,ax=0,ay=0)=>{
    b.add(g,mtx([x,y,z],[ax,ay,az],[w,h,d]),color);
  };
  const block=put(box), cut=put(jewel), turn=put(drum);
  const quarter=Math.PI/2;
  for (const side of [-1,1]) {
    const x=side*.8;
    // Cast-iron feet and ferrules. A different outline for each journey.
    turn(INK,x,.07,0,.38,.14,.38);
    turn(BRASS,x,.15,0,.315,.054,.315);
    turn(BRASS,x,.728,0,.255,.118,.255);
    if(family==='bounce') {
      // Striped kerbs, race flags and a pair of fluted toy wheels.
      for(let j=0;j<3;j++)turn(j===1?IVORY:0xb83f34,x,.24+.109*j,0,.24,.109,.24);
      turn(INK,x,.59,0,.294,.31,.294,0,quarter);
      for(const s of [-1,1])turn(BRASS,x,.59,.164*s,.165,.04,.165,0,quarter);
      block(IVORY,x*1.034,.96,0,.043,1.04,.043);
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        block((i+j)%2?IVORY:INK,x*1.034+side*(.063+.1*i),1.388-j*.098,.029*Math.sin(i*1.65),.103,.098,.038);
      }
      cut(BRASS,x*1.034,1.496,0,.126,.19,.126);
    } else if (family==='pip') {
      // Two toothed brass wheels either side of the pin.
      block(CHESTNUT,x,.417,0,.202,.43,.237);
      for(const s of [-1,1])block(BRASS,x,.41,.122*s,.059,.391,.038);
      for(let s=0;s<4;s++)block(BRASS,x,.75,0,.103,.58,.168,s*quarter/2);
      turn(0xb57332,x,.75,0,.455,.219,.455,0,quarter);
      turn(INK,x,.75,0,.339,.232,.339,0,quarter);
      turn(BRASS,x,.75,0,.232,.27,.232,0,quarter);
      turn(IVORY,x,.75,0,.129,.286,.129,0,quarter);
      block(accent,x-.174*side,1.243,0,.204,.17,.247,-.624*side);
      turn(BRASS,x*1.226,1.05,0,.087,.234,.087);
      cut(IVORY,x*1.226,1.191,0,.179,.241,.179);
    } else if (family==='momo') {
      // A living gateway. The young flower has four two-sided petals.
      for(let i=0;i<4;i++){
        const s=i%2?1:-1;
        cut(i%2?0x88ca63:accent,x+side*(.15-.038*i),.31+.183*i,.099*s,.249,.463,.218,-side*(1.22-.19*i),.31*s);
      }
      const petals=[0xff80a1,0xffb03e,0x78d5fc,0xef795f][world%4];
      for(let j=0;j<4;j++) {
        const a=j*quarter+.38;
        cut(petals,x+.142*Math.sin(a),1.028+.142*Math.cos(a),0,.227,.322,.24,-a);
      }
      cut(IVORY,x,1.028,0,.325,.322,.365);
      cut(BRASS,x,1.028,0,.19,.19,.438);
      cut(0xa6e797,side*.475,1.441,0,.195,.468,.165,side*.21);
    } else {
      // Painted signal box, pennants, finial and hooded carriage lamp.
      block(CHESTNUT,x,.406,0,.203,.454,.206);
      block(IVORY,x,.3,0,.219,.082,.226);
      block(accent,x+side*.126,.585,0,.261,.422,.069);
      block(IVORY,x+side*.126,.468,0,.264,.05,.078);
      block(INK,x,.813,0,.352,.098,.34);
      block(0xffdb74,x,.977,0,.206,.238,.206);
      for (const a of [-1,1])for (const z of [-1,1])block(CHESTNUT,x+.107*a,.977,.107*z,.039,.266,.039);
      turn(INK,x,1.112,0,.392,.082,.392);
      cut(accent,x,1.153,0,.406,.255,.406);
      cut(BRASS,x,1.291,0,.126,.186,.126);
    }
    // Ivory keystones follow the arc, with an enamel trim.
    for(let i=0;i<2;i++){
      const a=side*(.293+.067*i);
      block(i?accent:BRASS,.8*Math.sin(a),.75+.8*Math.cos(a),0,.064,.232,.221,-a);
    }
  }
  // An eight-point compass rose inlaid in the floor of the gate.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cut(i%2?accent:BRASS,.253*Math.sin(a),.075,.253*Math.cos(a),.115,.026,i%2?.212:.36,0,0,a);
  }
  turn(INK,0,.08,0,.251,.025,.251);
  turn(BRASS,0,.099,0,.17,.028,.17);
  return b.geometry();
}

export function mileposts(region, family, world) {
  const group=new T.Group(), shell=casting(family,world);
  const paint=new T.MeshLambertMaterial({vertexColors:true});
  const mesh=new T.InstancedMesh(shell,paint,region.nodePositions.length);
  group.add(mesh);
  mesh.name='Route fittings';
  mesh.castShadow=true;
  const col=new T.Color();
  for(let i=0;i<mesh.count;i++){
    const tangent=region.nodeTangents[i];
    mesh.setMatrixAt(i,mtx(region.nodePositions[i].toArray(),[0,Math.atan2(tangent.x,tangent.z),0],region.unitScale));
    mesh.setColorAt(i,col.setScalar(1));
  }
  return {
    group, state:{ready:true},
    set(i,open,here) {
      mesh.setColorAt(i,col.setScalar(here?1.38:open?1:.6));
      mesh.instanceColor.needsUpdate=true;
    },
    release(){
      group.removeFromParent();mesh.dispose();shell.dispose();paint.dispose();
    },
  };
}
