/**
 * Screen-size detail for the original animated meshes. Only connected short
 * edges can collapse. Each representative is an authored vertex, with its
 * own normal, UV, colour, weights and morph targets. Coincident vertices
 * along UV islands and hard edges are anchors, so a sleeve cannot pull
 * away from the adjacent cuff. No simplified buffers enter the library.
 */
import * as T from 'three';
import { silhouetteFaces } from './silhouette.js';

const cache=new WeakMap();

export function shortEdges(g,cells) {
  const full=g.index.array;
  const {position:p,normal:n,skinIndex:joint,skinWeight:weight,color}=g.attributes;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min:m,max:M}=g.boundingBox;
  const span=Math.max(M.x-m.x,M.y-m.y,M.z-m.z),size=p.count;
  if(!span)return full;
  const key=new Int32Array(size),cost=new Float32Array(size);
  const corners=new Map(),fixed=new Uint8Array(size);
  const parent=new Uint32Array(size);
  const snap=65534/span,scale=cells/span,shift=cells+1;
  for(let i=0;i<size;i++){
    const x=p.getX(i)-m.x,y=p.getY(i)-m.y,z=p.getZ(i)-m.z;
    // Three 16-bit coordinates form one exact integer, including for
    // unquantised templates.
    const seam=(Math.round(x*snap)*65536+Math.round(y*snap))*65536+Math.round(z*snap);
    const prev=corners.get(seam);
    if(prev!==undefined)fixed[prev]=fixed[i]=1;
    else corners.set(seam,i);
    const X=x*scale,Y=y*scale,Z=z*scale;
    const r=Math.round(X),s=Math.round(Y),t=Math.round(Z);
    key[i]=(r*shift+s)*shift+t;
    cost[i]=(X-r)**2+(Y-s)**2+(Z-t)**2;
    parent[i]=i;
  }
  const root=i=>{while(parent[i]!==i)i=parent[i];return i;};
  function collapse(a,b) {
    if(key[a]!==key[b])return;
    const i=root(a),j=root(b);
    if(i===j||fixed[i]&&fixed[j])return;
    if(joint&&(joint.getX(i)!==joint.getX(j)||Math.abs(weight.getX(i)-weight.getX(j))>.18))return;
    if(n.getX(i)*n.getX(j)+n.getY(i)*n.getY(j)+n.getZ(i)*n.getZ(j)<.75)return;
    if(color&&(Math.abs(color.getX(i)-color.getX(j))+Math.abs(color.getY(i)-color.getY(j))+
        Math.abs(color.getZ(i)-color.getZ(j)))>.105)return;
    if(fixed[i]||(!fixed[j]&&cost[i]<cost[j]))parent[j]=i;
    else parent[i]=j;
  }
  for(let i=0;i<full.length;i+=3) {
    const a=full[i],b=full[i+1],c=full[i+2];
    collapse(a,b);collapse(b,c);collapse(c,a);
  }
  for(let i=0;i<size;i++)parent[i]=root(i);

  // Reject a whole cluster if it would flip a face on a narrow fold.
  // Restoring an edge may expose another fold on a neighbouring face.
  const split=new Uint8Array(size);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const before=new T.Vector3(),after=new T.Vector3();
  function normal(out,i,j,k) {
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j);c.fromBufferAttribute(p,k);
    out.crossVectors(b.sub(a),c.sub(a));
  }
  for(let pass=0;pass<7;pass++) {
    let bad=false;
    for(let i=0;i<full.length;i+=3) {
      const u=full[i],v=full[i+1],w=full[i+2];
      const x=parent[u],y=parent[v],z=parent[w];
      if(x===y||x===z||y===z||(x===u&&y===v&&z===w))continue;
      normal(before,u,v,w);normal(after,x,y,z);
      if(before.dot(after)<0){split[x]=split[y]=split[z]=1;bad=true;}
    }
    if(!bad)break;
    if(pass===6)return full;
    for(let i=0;i<size;i++)if(split[parent[i]])parent[i]=i;
  }
  const out=new full.constructor(full.length);
  let length=0;
  for(let i=0;i<full.length;i+=3){
    const x=parent[full[i]],y=parent[full[i+1]],z=parent[full[i+2]];
    if(x===y||x===z||y===z)continue;
    out[length++]=x;out[length++]=y;out[length++]=z;
  }
  return out.slice(0,length);
}

/** Keep short and long ranges in the same index buffer. WebGL never has
 * to delete, allocate or upload a buffer at the cutover. */
export function prepareSkin(root,{cells=0,depth=false}={}) {
  const swaps=[];
  const point=new T.Vector3(), scale=new T.Vector3();
  root.traverse(mesh=>{
    const g=mesh.geometry;
    if(!mesh.isSkinnedMesh||mesh.userData.isHull||!g?.index||g.index.count<6000||
       !g.attributes.normal||g.groups.length||g.drawRange.start||g.drawRange.count<g.index.count||
       Array.isArray(mesh.material)||mesh.material.transparent||mesh.material.alphaTest)return;
    const full=g.index.array;
    const ranges=cache.get(g)??{};
    cache.set(g,ranges);
    const shade=depth&&mesh.castShadow ? ranges.depth??=silhouetteFaces(g) : null;
    const small=cells ? ranges[cells]??=shortEdges(g,cells) : null;
    const shadow=shade?.length && shade.length<full.length*.65 ? shade.length : 0;
    const far=small?.length && small.length<full.length*.82 ? small.length : 0;
    if(!shadow&&!far)return;
    const faces=new full.constructor(full.length+shadow+far);
    faces.set(full);
    if(shadow)faces.set(shade,full.length);
    if(far)faces.set(small,full.length+shadow);
    const merged=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))merged.setAttribute(name,attr);
    merged.morphAttributes=g.morphAttributes;
    merged.morphTargetsRelative=g.morphTargetsRelative;
    merged.setIndex(new T.BufferAttribute(faces,1));
    merged.setDrawRange(0,full.length);
    const {onBeforeShadow,onAfterShadow,onBeforeRender}=mesh;
    mesh.geometry=merged;
    if(shadow) {
      mesh.onBeforeShadow=()=>merged.setDrawRange(full.length,shadow);
      mesh.onAfterShadow=()=>merged.setDrawRange(0,full.length);
    }
    if(far) {
      const bounds=g.boundingBox,centre=bounds.getCenter(new T.Vector3());
      const ext=bounds.getSize(new T.Vector3()),span=Math.max(ext.x,ext.y,ext.z);
      let compact=false;
      mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
        onBeforeRender.call(this,renderer,scene,camera,geometry,material,group);
        scale.setFromMatrixScale(mesh.matrixWorld);
        point.copy(centre).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const size=span*Math.max(scale.x,scale.y,scale.z);
        const d=camera.isPerspectiveCamera?Math.max(.01,-point.z-size*.5):1;
        const pixels=size*renderer.domElement.height*camera.projectionMatrix.elements[5]/(2*d);
        // Hysteresis prevents a cycling gait from flipping back and
        // forth around the two-device-pixel threshold.
        compact=pixels<=cells*(compact?2.08:1.88);
        if(compact)merged.setDrawRange(full.length+shadow,far);
        else merged.setDrawRange(0,full.length);
      };
    }
    swaps.push(()=>{
      mesh.geometry=g;
      mesh.onBeforeShadow=onBeforeShadow;mesh.onAfterShadow=onAfterShadow;mesh.onBeforeRender=onBeforeRender;
      merged.dispose();
    });
  });
  return ()=>{for(const restore of swaps)restore();};
}
