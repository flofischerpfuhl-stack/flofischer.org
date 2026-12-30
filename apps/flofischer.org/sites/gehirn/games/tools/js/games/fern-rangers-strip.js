/**
 * One immutable pair of vertex/index buffers per landscape layer.
 * Changing the visible stretch only moves the two draw ranges. At the
 * join a second mesh reads the head of the same buffer one lap ahead.
 * The vertices themselves keep their original world coordinates.
 */
import * as T from 'three';
import { landscapeColours } from './world/landscape-detail.js';

export class LandscapeStrip {
  constructor(parent, rows, material, pitch, period, name) {
    this.pitch=pitch;
    this.period=period;
    this.offsets=new Uint32Array(rows.length+1);
    let points=0, indices=0, hasUv=false;
    for(let i=0;i<rows.length;i++){
      for(const g of rows[i]) {
        points+=g.attributes.position.count;
        indices+=g.index.count;
        hasUv ||= !!g.attributes.uv;
      }
      this.offsets[i+1]=indices;
    }
    this.parts=[];
    if(!indices)return;
    const pos=new Float32Array(3*points);
    const {attribute:c,values:tint}=landscapeColours(points);
    const uv=hasUv ? new Float32Array(2*points) : null;
    const faces=points>65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    let start=0,write=0;
    for(const row of rows)for(const g of row) {
      const a=g.attributes, local=g.index.array;
      pos.set(a.position.array,3*start);
      tint.set(a.color.array,3*start);
      if(uv)uv.set(a.uv.array,2*start);
      for(let j=0;j<local.length;j++)faces[write++]=start+local[j];
      start+=a.position.count;
    }
    const p=new T.BufferAttribute(pos,3);
    const coords=uv && new T.BufferAttribute(uv,2), index=new T.BufferAttribute(faces,1);
    for(let i=0;i<2;i++){
      const g=new T.BufferGeometry();
      g.setIndex(index);g.setAttribute('position',p);g.setAttribute('color',c);
      if(coords)g.setAttribute('uv',coords);
      g.setDrawRange(0,0);
      const part=new T.Mesh(g,material);
      part.name=name;part.visible=false;
      part.renderOrder=name==='slopes'?8:name.endsWith(' horizon')?6:name.endsWith(' far')?4:2;
      // The visible subrange is already culled. A sphere around all lanes
      // would hide a perfectly visible join on the other side of a bend.
      part.frustumCulled=false;
      part.matrixAutoUpdate=false;
      this.parts.push(part);
      parent.add(part);
    }
  }

  update(offset,front,back) {
    if(!this.parts.length)return;
    const count=this.offsets.length-1, period=this.period;
    const lap=Math.floor((offset+front)/period);
    for(let i=0;i<2;i++) {
      const part=this.parts[i], z=(lap+i)*period;
      const lo=Math.max(0,Math.ceil((offset+front-z)/this.pitch-.5));
      const hi=Math.min(count,Math.ceil((offset+back-z)/this.pitch-.5));
      part.visible=lo<hi && this.offsets[lo]!==this.offsets[hi];
      if(!part.visible)continue;
      if(part.position.z!==-z) {part.position.z=-z;part.updateMatrix();}
      part.geometry.setDrawRange(this.offsets[lo],this.offsets[hi]-this.offsets[lo]);
    }
  }
}

export function roadWindow(parent, chunks, materials, pitch, period, paint, simplify) {
  const sources=new Map();
  function add(name,i,geometry) {
    if(!sources.has(name))sources.set(name,chunks.map(()=>[]));
    sources.get(name)[i].push(geometry);
  }
  for(let i=0;i<chunks.length;i++){
    const c=chunks[i];
    for(const g of c.terrain||[])add('slopes',i,paint(g));
    for(const [name,batch,spacing] of [['verge',c.matte,.16],['groves',c.hills,.26]]) {
      if(batch.empty)continue;
      const hi=paint(batch.geometry());
      const lo=simplify(hi,spacing);
      // In the last 60 metres silhouettes are visible through 45–100%
      // fog. Build this range from the already welded roadside, so lamp
      // heads and tiny leaves cost nothing extra on every new frame.
      const horizon=simplify(lo,spacing*2.35);
      hi.deleteAttribute('normal');
      add(name,i,hi);add(name+' far',i,lo);add(name+' horizon',i,horizon);
    }
    if(!c.glow.empty)add('lamps',i,c.glow.geometry());
    chunks[i]=null;
  }
  const strips={};
  for(const [name,rows] of sources) {
    const m=name==='slopes'?materials.slope:name==='lamps'?materials.glow:materials.matte;
    strips[name]=new LandscapeStrip(parent,rows,m,pitch,period,name);
    // Source arrays become collectible as each layer is built.
    rows.length=0;
  }
  return (offset,aspect)=>{
    // The hills begin outside the shoulder. They enter a narrow screen
    // substantially later than central objects. Leave a full row of slack.
    const scenery=aspect<.79 ? 5 : -8;
    // At 144 m even the closest end of a chunk is obscured by fog.
    const end=144;
    strips.slopes?.update(offset,-8,end);
    strips.lamps?.update(offset,-8,end);
    strips.verge?.update(offset,-8,35);
    strips['verge far']?.update(offset,35,72);
    strips['verge horizon']?.update(offset,72,end);
    strips.groves?.update(offset,scenery,25);
    strips['groves far']?.update(offset,25,66);
    strips['groves horizon']?.update(offset,66,end);
  };
}
