/**
 * The toy's rigid components have individual animations and sockets but
 * share their vertex paint. A tiny uniform palette keeps those transforms
 * independent without submitting every axle, turret and barrel twice.
 * The scene graph is still the authoritative source of every moving point.
 */
import * as T from 'three';
import { smoothNormals } from './cel-shading.js';

const MAX_PARTS=16;
const header=`
  attribute float fwPart;
  uniform mat4 fwPose[${MAX_PARTS}];
  uniform mat3 fwNormal[${MAX_PARTS}];
`;
const position=`
  #include <begin_vertex>
  transformed=(fwPose[int(fwPart)]*vec4(transformed,1.)).xyz;
`;
const smooth=new WeakMap();

function combine(nodes,outline) {
  let count=0,length=0;
  for(const node of nodes) {
    const g=node.geometry;
    count+=g.attributes.position.count;
    length+=g.index.count;
  }
  const pos=new T.BufferAttribute(new Float32Array(count*3),3);
  const normal=pos.clone(),ink=outline?pos.clone():null;
  const channels=nodes[0].geometry.attributes.color.itemSize;
  const color=new T.BufferAttribute(new Float32Array(count*channels),channels);
  const part=new Uint8Array(count);
  const index=count>65535?new Uint32Array(length):new Uint16Array(length);
  let base=0,at=0;
  for(let n=0;n<nodes.length;n++) {
    const g=nodes[n].geometry,a=g.attributes;
    if(outline&&!smooth.has(g))smooth.set(g,smoothNormals(g));
    const sn=smooth.get(g);
    for(let i=0;i<a.position.count;i++) {
      const j=base+i;
      part[j]=n;
      pos.setXYZ(j,a.position.getX(i),a.position.getY(i),a.position.getZ(i));
      normal.setXYZ(j,a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
      ink?.setXYZ(j,sn.getX(i),sn.getY(i),sn.getZ(i));
      color.setXYZ(j,a.color.getX(i),a.color.getY(i),a.color.getZ(i));
      if(channels===4)color.setW(j,a.color.getW(i));
    }
    for(let i=0;i<g.index.count;i++)index[at++]=base+g.index.getX(i);
    base+=a.position.count;
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(new T.BufferAttribute(index,1));
  geometry.setAttribute('position',pos);
  geometry.setAttribute('normal',normal);
  if(ink)geometry.setAttribute('smoothN',ink);
  geometry.setAttribute('color',color);
  geometry.setAttribute('fwPart',new T.BufferAttribute(part,1));
  return geometry;
}

function uniforms(material) {
  const transforms=Array.from({length:MAX_PARTS},()=>new T.Matrix4());
  const normals=Array.from({length:MAX_PARTS},()=>new T.Matrix3());
  function install(shader) {
    shader.uniforms.fwPose={value:transforms};
    shader.uniforms.fwNormal={value:normals};
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',position);
  }
  material.userData.extraCompile=shader=>{
    install(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=fwNormal[int(fwPart)]*objectNormal;
    `);
  };
  material.userData.extraHull=shader=>{
    install(shader);
    shader.vertexShader=shader.vertexShader.replace('vec3 hullN = smoothN;', 'vec3 hullN=fwNormal[int(fwPart)]*smoothN;');
  };
  material.userData.extraKey='painted-rigid';
  return {transforms,normals};
}

// Ghost paint must be blended back to front. Reorder each component's
// original triangle run by its posed centre, exactly as Three sorts its
// separate meshes. Most frames retain the preceding order and upload nothing.
function ghostOrder(nodes,geometry) {
  const centre=new T.Vector3(), index=geometry.index, source=index.array.slice();
  index.setUsage(T.DynamicDrawUsage);
  let start=0;
  const parts=nodes.map((node,i)=>{
    const g=node.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    const at=start;
    start+=g.index.count;
    return {node,i,z:0,triangles:source.subarray(at,start)};
  });
  const held=parts.map(p=>p.i);
  const farFirst=(a,b)=>b.z-a.z||a.node.id-b.node.id;
  return camera=>{
    for(const p of parts) {
      const o=p.node;
      p.z=centre.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).project(camera).z;
    }
    parts.sort(farFirst);
    let same=true;
    for(let i=0;i<parts.length;i++) if(parts[i].i!==held[i]){same=false;break;}
    if(same)return;
    let at=0;
    for(let i=0;i<parts.length;i++) {
      const p=parts[i];
      held[i]=p.i;
      index.array.set(p.triangles,at);
      at+=p.triangles.length;
    }
    index.needsUpdate=true;
  };
}

export function paintToy(actor,{outline=true}={}) {
  const groups=new Map();
  let compatible=true;
  actor.model.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry, a=g.attributes, m=o.material;
    // Only the single-paint translucent ghost has its own sorting path.
    if(!o.visible||!m?.isMeshStandardMaterial||(m.transparent&&actor.id!=='TOY_GHOST')||m.map||m.normalMap||m.alphaMap||
      !a.color||!a.normal||!g.index||o.isSkinnedMesh||o.morphTargetInfluences) {compatible=false;return;}
    if(!groups.has(m))groups.set(m,[]);
    const parts=groups.get(m);
    if(parts.length>=MAX_PARTS || (parts.length&&parts[0].geometry.attributes.color.itemSize!==a.color.itemSize))compatible=false;
    parts.push(o);
  });
  if(!compatible||!groups.size||actor.id==='TOY_GHOST'&&groups.size!==1)return null;
  const root=new T.Group(),batches=[],inverse=new T.Matrix4();
  root.name=actor.id+'_Paint';
  actor.root.add(root);
  for(const [material,nodes] of groups) {
    const mesh=new T.Mesh(combine(nodes,outline),material);
    mesh.name=material.name;
    mesh.frustumCulled=false;
    mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;
    root.add(mesh);
    batches.push({nodes,mesh,...uniforms(material)});
  }
  actor.model.visible=false;
  root.matrixAutoUpdate=false;
  return {
    root,
    finish(ink,tag=null) {
      for(const {mesh} of batches){
        mesh.material=ink.brush(mesh.material,false,true);
        if(tag!=null && !mesh.material.transparent && mesh.material.uniforms?.finishAlpha){
          mesh.material.uniforms.finishAlpha={value:tag};
        }
      }
    },
    sort:actor.id==='TOY_GHOST'?ghostOrder(batches[0].nodes,batches[0].mesh.geometry):null,
    sync() {
      inverse.copy(actor.root.matrixWorld).invert();
      for(const {nodes,transforms,normals} of batches) {
        for(let i=0;i<nodes.length;i++) {
          transforms[i].multiplyMatrices(inverse,nodes[i].matrixWorld);
          normals[i].getNormalMatrix(transforms[i]);
        }
      }
    },
    dispose() {
      root.removeFromParent();
      for(const {mesh} of batches){
        mesh.geometry.dispose();
        if(mesh.material.isShaderMaterial)mesh.material.dispose();
      }
    },
  };
}
