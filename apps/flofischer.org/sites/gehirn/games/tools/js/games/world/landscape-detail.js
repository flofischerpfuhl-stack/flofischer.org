/**
 * Lighting for fixed, vertex-coloured garden / roadside pieces. Their world
 * normals and the sun's direction are invariant under camera translation.
 * Paint the lit and shadow bands once and keep the authored colours and fog.
 * Animated pieces, glossy parts and lights use their own materials as usual.
 */
import * as T from 'three';

/** Linear daylight can exceed one. Half-floats keep the highlights and
 * halve immutable colour storage without quantising world coordinates.
 * Use Three's half attribute and write through a native view when possible. */
export function landscapeColours(count) {
  if(typeof Float16Array!=='function'){
    const values=new Float32Array(count*3);
    return {attribute:new T.BufferAttribute(values,3),values};
  }
  const attribute=new T.Float16BufferAttribute(count*3,3);
  return {attribute,values:new Float16Array(attribute.array.buffer)};
}

export function sunlit(geometry, direction, tint, key = 1) {
  const {color,normal}=geometry.attributes;
  if (!normal || !color) return geometry;
  const [dx,dy,dz]=direction, inv=1/Math.hypot(dx,dy,dz);
  const c=new T.Color(tint);
  const gainR=.84+.16*c.r,gainG=.84+.16*c.g,gainB=.84+.16*c.b;
  for(let i=0;i<color.count;i++) {
    const y=normal.getY(i);
    const dot=(normal.getX(i)*dx+y*dy+normal.getZ(i)*dz)*inv;
    const sun=Math.min(1,Math.max(0,(dot-.12)*9));
    const fill=(.67+.1*y+sun*.26)*key;
    const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
    color.setXYZ(i,
      r*gainR*fill*(sun+(1-sun)*(.68+.25*r)),
      g*gainG*fill*(sun+(1-sun)*(.67+.26*g)),
      b*gainB*fill*(sun+(1-sun)*(.86+.24*b)));
  }
  color.needsUpdate=true;
  return geometry;
}

/** Weld a distant landscape's sub-pixel geometry in world units. The colour
 * is already lit, so duplicate face normals can share a vertex. UV surfaces,
 * motion, trigger shapes, units, and puzzle meshes never enter this path. */
export function distantLandscape(source, step) {
  const {position:p,color:c}=source.attributes, faces=source.index.array;
  const count=p.count;
  if (count < 350) return source;
  const places=new Map(), slots=new Uint32Array(count), val=new Float32Array(count*6), totals=new Uint32Array(count);
  const at=p.array, colours=c.array;
  let n=0;
  for(let i=0,j=0;i<count;i++,j+=3) {
    const x=at[j], y=at[j+1], z=at[j+2];
    const key=(Math.round(x/step)*65536+Math.round(y/step))*65536+Math.round(z/step);
    let id=places.get(key);
    if(id===undefined) {id=n++;places.set(key,id);}
    slots[i]=id;
    const offset=id*6;
    totals[id]++;
    val[offset]+=x;val[offset+1]+=y;val[offset+2]+=z;
    val[offset+3]+=colours[j];val[offset+4]+=colours[j+1];val[offset+5]+=colours[j+2];
  }
  const compact = n>65535 ? new Uint32Array(faces.length) : new Uint16Array(faces.length);
  let length=0;
  for(let i=0;i<faces.length;i+=3) {
    const a=slots[faces[i]],b=slots[faces[i+1]],c=slots[faces[i+2]];
    if(a===b||b===c||a===c)continue;
    compact[length++]=a;compact[length++]=b;compact[length++]=c;
  }
  if(!length || (length>.8*faces.length && n>.7*count))return source;
  const pos=new Float32Array(3*n), rgb=new Float32Array(3*n);
  for(let i=0,j=0;i<n;i++,j+=3) {
    const k=1/totals[i], a=i*6;
    pos[j]=val[a]*k;pos[j+1]=val[a+1]*k;pos[j+2]=val[a+2]*k;
    rgb[j]=val[a+3]*k;rgb[j+1]=val[a+4]*k;rgb[j+2]=val[a+5]*k;
  }
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(compact.slice(0,length),1));
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.boundingSphere=source.boundingSphere.clone();
  return g;
}
