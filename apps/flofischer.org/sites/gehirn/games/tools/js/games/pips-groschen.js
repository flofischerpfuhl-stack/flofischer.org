import * as T from 'three';

/** Below 24 device pixels a face engraving is subpixel. Preserve the source
 * Groschen diameter and thickness, and make the struck edge a continuous
 * round highlight. The side is real geometry, including the back face. */
export function smallGroschen(native) {
  native.computeBoundingBox();
  const {min,max}=native.boundingBox;
  const r=(max.x-min.x + max.y-min.y)*.25;
  const n=18, positions=[], index=[], coords=[];
  for(const z of [max.z,min.z]) {
    for(let i=0;i<n;i++) {
      const t=2*Math.PI*i/n, x=Math.cos(t), y=Math.sin(t);
      positions.push(x*r,y*r,z);
      coords.push(x,y);
    }
  }
  positions.push(0,0,max.z, 0,0,min.z);
  coords.push(0,0,0,0);
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    index.push(2*n,i,j, 2*n+1,j+n,i+n, i,i+n,j+n, i,j+n,j);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geo.setIndex(index);
  const gold=new T.ShaderMaterial({
    toneMapped:false,
    vertexShader:`
      varying vec2 face, glint;
      varying float flash;
      void main() {
        mat4 pose = modelViewMatrix * instanceMatrix;
        vec4 v = pose * vec4(position,1.);
        face = uv;
        glint = normalize(pose[0].xy)*uv.x + normalize(pose[1].xy)*uv.y;
        flash = .5 + dot(normalize(pose[2].xyz),vec3(-.72,.60,.0));
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader:`
      varying vec2 face, glint;
      varying float flash;
      void main() {
        float d = dot(face,face);
        float light = dot(glint,vec2(-.7071,.7071));
        vec3 color=mix(vec3(.94,.49,.038),vec3(1.,.79,.084),clamp(flash+light*.23,.0,1.));
        float rim = smoothstep(.44,.67,d);
        vec3 edge = mix(vec3(.68,.255,.035),vec3(1.,.965,.74),smoothstep(-.4,.74,light));
        float edgeLight = smoothstep(.56,.72,light) * smoothstep(.24,.45,d);
        float center = 1.-smoothstep(.17,.28,abs(face.x)*.97+abs(face.y)*.62);
        color = mix(color,edge,rim);
        color = mix(color,vec3(1.,.98,.82),max(center*.70,edgeLight));
        color = mix(color,vec3(.62,.24,.016),smoothstep(.853,.962,d)*.77);
        gl_FragColor=vec4(color,1.);
      }`,
  });
  return { geometry:geo, material:gold, diameter:2*r };
}
