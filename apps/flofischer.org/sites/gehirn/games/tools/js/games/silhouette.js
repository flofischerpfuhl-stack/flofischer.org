/** Alternative triangle indices for the single-colour, animated outline
 * or depth pass. Each cluster keeps one real vertex with its skin weights.
 * The colour pass has separate, seam-aware detail rules. */
import * as T from 'three';

export function silhouetteFaces(source, cells=24) {
  const pos=source.attributes.position;
  const joints=source.attributes.skinIndex;
  if (!source.boundingBox) source.computeBoundingBox();
  const box=source.boundingBox, span=box.getSize(new T.Vector3());
  const scale=cells/Math.max(span.x,span.y,span.z);
  const n=pos.count,owner=new Map(),best=new Float32Array(n);
  const bins=new Int32Array(n),point=new Uint32Array(n);
  for(let i=0;i<n;i++) {
    const x=(pos.getX(i)-box.min.x)*scale;
    const y=(pos.getY(i)-box.min.y)*scale;
    const z=(pos.getZ(i)-box.min.z)*scale;
    const u=Math.round(x),v=Math.round(y),w=Math.round(z);
    // Keep distinct joints distinct even at a folded wing or bent knee.
    const key=((joints?joints.getX(i):0)*128+u)*16384+v*128+w;
    const d=(x-u)**2+(y-v)**2+(z-w)**2;
    let group=owner.get(key);
    if(group===undefined) {
      group=owner.size; owner.set(key,group);
      best[group]=d;point[group]=i;
    } else if (d<best[group]) {
      best[group]=d;point[group]=i;
    }
    bins[i]=group;
  }
  const faces=source.index.array, out=new faces.constructor(faces.length);
  let length=0;
  for(let f=0;f<faces.length;f+=3) {
    const i=point[bins[faces[f]]],j=point[bins[faces[f+1]]],k=point[bins[faces[f+2]]];
    if (i===j||j===k||i===k)continue;
    out[length++]=i;out[length++]=j;out[length++]=k;
  }
  return out.subarray(0,length);
}

/** Attach the short index range to the private outline geometry. At a
 * projected cell size above 1.8 device pixels use the original contour. */
export function contourRange(geometry) {
  if(!geometry.index || geometry.index.count<9000 || geometry.groups.length ||
     geometry.drawRange.start || geometry.drawRange.count<geometry.index.count)return null;
  const cells=40, short=silhouetteFaces(geometry,cells);
  const full=geometry.index.array;
  if(!short.length || short.length>=full.length*.79)return null;
  const both=new full.constructor(full.length+short.length);
  both.set(full);both.set(short,full.length);
  geometry.setIndex(new T.BufferAttribute(both,1));
  geometry.setDrawRange(0,full.length);
  const size=geometry.boundingBox.getSize(new T.Vector3());
  return {count:full.length,far:short.length,unit:Math.max(size.x,size.y,size.z)/(cells*1.8)};
}
