/** Optimise the vertex reuse of an exclusively owned, opaque draw batch.
 * Each face keeps its corners, winding and material group. Use a single
 * flat adjacency list instead of one growing JS array per authored vertex.
 * The 32-slot post-transform cache is shared by all triangles in one group.
 */
const SIZE=32;
const scoreAt=Float64Array.from({length:SIZE},(_,i)=>i<3?.75:Math.pow(1-(i-3)/(SIZE-3),1.5));

function orderGroup(original, output, start, count, vertices) {
  if(start%3 || count%3 || start+count>original.length) throw Error('Triangle index range required');
  const n=count/3, emitted=new Uint8Array(n), stamp=new Int32Array(n);
  const links=new Int32Array(count), head=new Int32Array(vertices).fill(-1);
  const live=new Int32Array(vertices), position=new Int32Array(vertices).fill(-1);
  const bonus=new Float64Array(vertices), cache=new Int32Array(SIZE);
  for(let k=0;k<count;k++){
    const v=original[start+k];
    links[k]=head[v];head[v]=k;live[v]++;
  }
  for(let v=0;v<vertices;v++)if(live[v])bonus[v]=2/Math.sqrt(live[v]);
  let next=0, filled=0;
  const score=v=>(position[v]<0?0:scoreAt[position[v]])+bonus[v];
  for(let written=0;written<n;written++){
    let best=-1,bestScore=-Infinity;
    for(let i=0;i<filled;i++){
      const v=cache[i];
      if(!live[v])continue;
      for(let j=head[v];j>=0;j=links[j]){
        const t=Math.floor(j/3);
        if(emitted[t]||stamp[t]===written+1)continue;
        stamp[t]=written+1;
        const p=start+3*t;
        const s=score(original[p])+score(original[p+1])+score(original[p+2]);
        if(s>bestScore || (s===bestScore && t<best)){best=t;bestScore=s;}
      }
    }
    if(best<0){while(emitted[next])next++;best=next;}
    emitted[best]=1;
    for(let k=0;k<3;k++){
      const v=original[start+best*3+k];
      output[start+written*3+k]=v;
      live[v]--;bonus[v]=live[v]>0?2/Math.sqrt(live[v]):0;
      // Promote this corner and shift only the more recent entries.
      let at=position[v];
      if(at<0){
        if(filled===SIZE){at=SIZE-1;position[cache[at]]=-1;}
        else at=filled++;
      }
      while(at>0){const prev=cache[at-1];cache[at]=prev;position[prev]=at--;}
      cache[0]=v;position[v]=0;
    }
  }
}

function misses(indices) {
  const result={};
  for(const size of [16,24,32]){
    const cache=[];
    let misses=0;
    for(const v of indices){
      const at=cache.indexOf(v);
      if(at<0)misses++;else cache.splice(at,1);
      cache.unshift(v);
      if(cache.length>size)cache.pop();
    }
    result[size]=misses;
  }
  return result;
}

export function reorderOpaqueTriangles(geometry) {
  if(!geometry.index)return {indexed:false};
  const source=geometry.index.array.slice(),out=geometry.index.array;
  const groups=geometry.groups.length?geometry.groups:[{start:0,count:source.length}];
  const vertices=geometry.attributes.position.count;
  for(const {start,count} of groups)orderGroup(source,out,start,count,vertices);
  geometry.index.needsUpdate=true;
  // Simulating six cache configurations is only useful when inspecting
  // indexCacheStats. Don't spend this time on the level's loading path.
  let before,after;
  return {indexed:true,vertices,triangles:source.length/3,
    get before(){return before??=misses(source);},
    get after(){return after??=misses(out);},
  };
}
