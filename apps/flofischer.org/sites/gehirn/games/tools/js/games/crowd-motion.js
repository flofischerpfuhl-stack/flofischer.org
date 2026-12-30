/**
 * The imported rigs, clips, mesh indices and material boundaries stay intact.
 * Many vertices on one rigid attachment or one skin patch share exactly the
 * same four influences. Resolve that combination once per clip sample, then
 * the vertex shader reads just three affine rows per pose, even for a blend.
 */
import * as T from 'three';
import { uploadPrefix } from './three-kit.js';
export { uploadPrefix };
import { BakedCrowd } from '../../games-assets/fernworld/runtime/baked-crowd.js';

const header = `
  attribute float fwPatch;
  attribute vec3 fwMotion;
  uniform highp sampler2D fwPalette;
  mat3x4 fwRead(float frame) {
    ivec2 uv = ivec2(int(fwPatch)*3, int(frame));
    return mat3x4(texelFetch(fwPalette,uv,0),
      texelFetch(fwPalette,uv+ivec2(1,0),0),texelFetch(fwPalette,uv+ivec2(2,0),0));
  }
`;

function palette(g, part, frames) {
  const { skinIndex: ids, skinWeight: weights } = g.attributes;
  if (!ids || !weights) return;
  // Bound both texture width and memory per batch. For heavily weighted
  // unique vertices the original bone texture is the better representation.
  const limit = Math.min(480, Math.floor(40000/frames));
  const index = new Uint16Array(ids.count), unique = new Map(), joints = [], scales = [];
  for (let i=0; i<ids.count; i++) {
    const bone = ids.getX(i), weight = weights.getX(i);
    const key = weight === 1 && weights.getY(i) === 0 && weights.getZ(i) === 0 && weights.getW(i) === 0
      ? bone : [bone,weight,ids.getY(i),weights.getY(i),ids.getZ(i),weights.getZ(i),ids.getW(i),weights.getW(i)].join(',');
    let n=unique.get(key);
    if (n === undefined) {
      n=unique.size;
      if (n >= limit) return;
      unique.set(key,n);
      for(let j=0;j<4;j++) {
        joints.push(ids.getComponent(i,j)*16);
        scales.push(weights.getComponent(i,j));
      }
    }
    index[i]=n;
  }
  const count=unique.size;
  if(!count) return;
  const data = new Float32Array(frames*count*12), src = part.data;
  for(let f=0; f<frames; f++) {
    const base=f*part.bones*16;
    for(let n=0;n<count;n++) {
      const o=(f*count+n)*12;
      for(let j=n*4;j<n*4+4;j++) {
        const w=scales[j];
        if (!w) continue;
        const b=base+joints[j];
        for(let r=0;r<3;r++) {
          const y=o+r*4;
          data[y] += w*src[b+r];data[y+1] += w*src[b+r+4];
          data[y+2] += w*src[b+r+8];data[y+3] += w*src[b+r+12];
        }
      }
    }
  }
  const tex = new T.DataTexture(data,count*3,frames,T.RGBAFormat,T.FloatType);
  tex.minFilter=tex.magFilter=T.NearestFilter;
  tex.generateMipmaps=false;tex.needsUpdate=true;
  g.setAttribute('fwPatch',new T.BufferAttribute(index,1));
  return tex;
}

function patchMaterial(material,texture) {
  const compile = sh => {
    sh.uniforms.fwPalette={value:texture};
    sh.vertexShader=header+sh.vertexShader
      .replace('void main() {', `void main() {
        mat3x4 fwRows=fwRead(fwMotion.x);
        if(fwMotion.z>0.0001) fwRows=fwRows*(1.-fwMotion.z)+fwRead(fwMotion.y)*fwMotion.z;`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        objectNormal=vec4(objectNormal,0.)*fwRows;
        #ifdef USE_TANGENT
          objectTangent=vec4(objectTangent,0.)*fwRows;
        #endif`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed=vec4(transformed,1.)*fwRows;`);
  };
  material.onBeforeCompile=material.userData.extraCompile=compile;
  material.userData.extraKey='fw-palette';
  material.customProgramCacheKey=()=> 'fw-palette';
}

export class GameCrowd extends BakedCrowd {
  constructor(atlas,capacity) {
    super(atlas,capacity);
    // Each actor moves in the instance buffer. These parts always
    // have an identity local transform relative to the batch.
    for(const part of this.parts)part.matrixAutoUpdate=false;
    this.palettes=[];
    if (atlas.morphTexture) return;
    for(let i=0;i<this.parts.length;i++) {
      const mesh=this.parts[i], part=atlas.parts[i];
      const tex=palette(mesh.geometry,part,atlas.frames);
      if(!tex)continue;
      this.palettes.push(tex);
      for(const m of [].concat(mesh.material))patchMaterial(m,tex);
    }
  }
  flush() {
    const n=this.parts[0]?.count;
    if(!n)return;
    uploadPrefix(this.motion,n);
    for(const mesh of this.parts) {
      uploadPrefix(mesh.instanceMatrix,n);
      uploadPrefix(mesh.instanceColor,n);
    }
  }
  dispose() {
    for(const t of this.palettes)t.dispose();
    super.dispose();
  }
}

/** Enclose every influence by its bind-space box. The weighted vertex is a
 * convex combination of the transformed boxes. Taking their union's AABB is
 * conservative and scales with bones × frames rather than vertices × frames. */
export function poseBounds(atlas) {
  const boxes = Array.from({length:atlas.frames},()=>new T.Box3());
  const coord=new T.Vector3(),m=new T.Matrix4(),posed=new T.Box3();
  for(const part of atlas.parts) {
    const {position,skinWeight,skinIndex}=part.source.geometry.attributes;
    const bind=Array.from({length:part.bones},()=>new T.Box3());
    for (let i=0; i<position.count; i++) {
      coord.fromBufferAttribute(position,i);
      for(let k=0;k<4;k++) if(skinWeight.getComponent(i,k)>0) bind[skinIndex.getComponent(i,k)].expandByPoint(coord);
    }
    for(let b=0;b<bind.length;b++) {
      if(bind[b].isEmpty())continue;
      for (let f=0;f<boxes.length;f++) {
        m.fromArray(part.data,(f*part.bones+b)*16);
        boxes[f].union(posed.copy(bind[b]).applyMatrix4(m));
      }
    }
  }
  return boxes.map(box=>box.expandByScalar(.03).getBoundingSphere(new T.Sphere()));
}
