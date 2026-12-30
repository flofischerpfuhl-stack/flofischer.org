/**
 * Opaque actors in a formation never receive a shadow map or screen-space
 * reflections. Light their original animated normals at the vertices. Only
 * the band edges, palette, eyes, team tint and ink need fragment precision.
 * The actual meshes, action blends, bone hooks and sockets stay in the
 * instance batch. Glass, alpha-cut details and morphs with special paints
 * are left to their own materials.
 */
import * as T from 'three';

const vertex = `
  uniform vec3 key;
  uniform vec4 distanceFog;
  uniform vec2 centre;
  #ifdef CLOTH
    uniform float fullHeight;
    varying vec2 jacket;
  #endif
  varying vec3 pigment;
  varying vec4 light;
  varying vec2 fade;
  #ifdef ATLAS
    uniform mat3 paper;
    varying vec2 sampleUV;
  #endif
  void main() {
    #include <beginnormal_vertex>
    #include <begin_vertex>
    #ifdef CLOTH
      // The uniforms are cut to the bind pose, keeping the embroidery
      // stationary on the hem through each stride.
      jacket=position.xy/fullHeight;
    #endif
    // Apply each transform to the two vectors. Forming a distinct
    // model * instance matrix at every skinned vertex costs more.
    vec4 point = vec4(transformed,1.);
    vec3 n = objectNormal;
    #ifndef LACQUER
      point = instanceMatrix * point;
      n = mat3(instanceMatrix) * n;
    #endif
    point = modelMatrix * point;
    n = normalize(mat3(modelMatrix)*n);
    vec3 eye = normalize(cameraPosition-point.xyz);
    light = vec4(dot(n,key),dot(n,eye),n.y,0.);
    #if defined(GLOSS) || defined(LACQUER)
      light.w = dot(n,normalize(eye+key));
    #endif
    pigment = vec3(1.);
    #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
      pigment *= color.rgb;
    #endif
    #ifdef USE_INSTANCING_COLOR
      pigment *= instanceColor;
    #endif
    #ifdef ATLAS
      sampleUV = (paper*vec3(uv,1.)).xy;
    #endif
    vec4 at = viewMatrix*point;
    fade.x = smoothstep(distanceFog.x,distanceFog.y,-at.z);
    #ifdef GARDEN
      vec2 relative = instanceMatrix[3].xz-centre;
      fade.y = smoothstep(13.,126.,dot(relative,relative));
    #else
      fade.y = 0.;
    #endif
    gl_Position=projectionMatrix*at;
  }`;

const fragment = `
  uniform vec3 dye, glow, highTint, lowTint, air;
  #ifdef CLOTH
    uniform vec3 coatColour, ribbon;
    varying vec2 jacket;
  #endif
  #ifdef LACQUER
    uniform float finishAlpha;
  #endif
  uniform vec4 distanceFog;
  varying vec3 pigment;
  varying vec4 light;
  varying vec2 fade;
  #ifdef ATLAS
    varying vec2 sampleUV;
    uniform sampler2D albedo;
  #endif
  #ifdef LAMP
    uniform sampler2D lamp;
  #endif
  void main(){
    vec3 p = pigment*dye;
    #ifdef ATLAS
      p *= texture2D(albedo,sampleUV).rgb;
    #endif
    vec3 shine=glow;
    #ifdef LAMP
      shine*=texture2D(lamp,sampleUV).rgb;
    #endif
    vec4 l=gl_FrontFacing ? light : -light;
    float day=smoothstep(.15,.205,l.x), edge=1.-smoothstep(.06,.32,l.y);
    vec3 sun=highTint*(.94+.08*l.z);
    #ifdef LACQUER
      // Warm edges of the enamel catch the pair of lights in the stands.
      float highlight=smoothstep(.912,.954,l.w);
      p*=mix(vec3(.69,.75,.98),sun,day);
      p+=vec3(.15,.128,.082)*edge*smoothstep(.02,.58,l.x);
      p+=vec3(.27,.246,.21)*highlight*day;
    #elif defined(CLOTH)
      vec3 shade=vec3(.62,.70,.95);
      float brass=smoothstep(.22,.74,l.x)*edge;
      // Only the original blue cloth. Leather, armour, beaks, faces
      // and the brass fixtures keep their authored colour.
      float cloth=smoothstep(.032,.065,p.b-p.r)*(1.-smoothstep(.085,.18,p.r));
      float hem=abs(jacket.y-.368);
      float cap=abs(jacket.y-.854);
      float sash=abs(jacket.y+.63*jacket.x-.532);
      float pixel=max(.004,.58*fwidth(jacket.y));
      float piping=1.-smoothstep(.011-pixel,.011+pixel,min(cap,hem));
      float belt=(1.-smoothstep(.023-pixel,.023+pixel,sash))*
        smoothstep(.34,.39,jacket.y)*(1.-smoothstep(.617,.674,jacket.y));
      vec3 coat=coatColour*(.67+3.1*p.b);
      coat=mix(coat,ribbon,max(piping,belt));
      p=mix(p,coat,.87*cloth*smoothstep(.23,.44,jacket.y));
      p=p*mix(shade*lowTint,sun,day)+vec3(.11,.105,.08)*brass;
    #else
      float y=dot(p,vec3(.26,.64,.10));
      vec3 shade=(.73+.16*p)*lowTint;
      p=mix(p,vec3(y),.1+.2*fade.y)*mix(shade,sun,day);
      p*=1.-edge*.24;
      p*=1.-.24*fade.y;
    #endif
    #if defined(GLOSS) && !defined(LACQUER)
      p+=.21*smoothstep(.95,.995,l.w)*day;
    #endif
    vec3 radiance = (p+shine)*distanceFog.z;
    // Soft shoulder into display RGB. The edge pass reads display values.
    vec3 colour=sqrt(clamp(radiance*(2.08*radiance+.14)/
                           (radiance*(2.0*radiance+.93)+.19),0.,1.));
    gl_FragColor=vec4(mix(colour,air,fade.x),1.);
    #ifdef LACQUER
      gl_FragColor.a=finishAlpha;
    #endif
  }`;

const white = new T.Color(0xffffff);

export class CrowdInk {
  constructor(garden=false) {
    this.garden=garden;
    this.u={
      highTint:{value:new T.Color()}, lowTint:{value:new T.Color()},
      key:{value:new T.Vector3(-.3,.8,.5)}, air:{value:new T.Color()},
      centre:{value:new T.Vector2()}, distanceFog:{value:new T.Vector4(100,200,1,1)},
    };
  }
  light(lights,scene,renderer,dark,x=0,z=0) {
    const {light,hemi}=lights, u=this.u;
    u.key.value.subVectors(light.position,light.target.position).normalize();
    u.highTint.value.copy(white).lerp(light.color,.19).lerp(hemi.color,.13);
    u.lowTint.value.setRGB(.82,.88,1.08).lerp(hemi.groundColor,.19);
    u.centre.value.set(x,z);
    if(scene.fog)u.air.value.copyLinearToSRGB(scene.fog.color);
    u.distanceFog.value.set(scene.fog?.near??100,scene.fog?.far??200,
      renderer.toneMappingExposure*(dark?.66:1),0);
  }
  brush(m,cloth,rigid=false) {
    if(!m?.isMeshStandardMaterial || !m.userData.extraCompile ||
       (!rigid&&(m.transparent || !m.depthWrite)) ||
       m.alphaTest || m.normalMap || (m.emissiveMap&&!m.map)) return m;
    const defs={};
    const uniforms={
      ...this.u, dye:{value:m.color}, glow:{value:m.emissive.clone().multiplyScalar(m.emissiveIntensity)},
    };
    if(m.map) {
      if(m.map.matrixAutoUpdate)m.map.updateMatrix();
      uniforms.paper={value:m.map.matrix}; uniforms.albedo={value:m.map}; defs.ATLAS=1;
    }
    if(m.emissiveMap && uniforms.glow.value.getHex()!==0) {
      uniforms.lamp={value:m.emissiveMap}; defs.LAMP=1;
    }
    if(rigid) {
      defs.LACQUER=1;
      uniforms.glow.value=m.emissive;
      uniforms.finishAlpha={get value(){return m.opacity;}};
    } else if(this.garden)defs.GARDEN=1;
    if(cloth){
      defs.CLOTH=1;
      uniforms.fullHeight={value:cloth.height??1};
      uniforms.coatColour={value:new T.Color(cloth.coat??0x285583)};
      uniforms.ribbon={value:new T.Color(cloth.ribbon??0xf6b746)};
    }
    if(m.roughness<.42)defs.GLOSS=1;
    const shader=new T.ShaderMaterial({
      name:m.name || 'Marching colours', vertexColors:m.vertexColors,
      side:m.side, toneMapped:false, uniforms, defines:defs,
      transparent:m.transparent,depthWrite:m.depthWrite,
      vertexShader:vertex, fragmentShader:fragment,
    });
    // A formation owns a material clone. Rigid toys keep theirs for
    // muzzle flashes, the ink hull and the ghost controller.
    m.userData.extraCompile(shader);
    if(!rigid)m.dispose();
    return shader;
  }
  paint(batch,cloth=false) {
    if(!batch)return;
    for(const mesh of batch.parts) {
      mesh.material=Array.isArray(mesh.material)
        ?mesh.material.map(m=>this.brush(m,cloth)):this.brush(mesh.material,cloth);
    }
  }
}
