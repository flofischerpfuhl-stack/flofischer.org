/** Camera-space opaque colour and matching device depth. This only handles
 * static surfaces. Animated pieces, glass, actors and UI are composed live. */
import * as T from 'three';

export function surfaceTarget(samples = 0) {
  const depth = new T.DepthTexture(1,1,T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const target = new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace, internalFormat:'RGBA8', depthTexture:depth, generateMipmaps:false, samples,
  });
  // r170 encodes the XR-style target exactly like the display, including
  // individual toneMapped:false materials. No XR session is created.
  target.isXRRenderTarget = true;
  return target;
}

export function surfaceQuad(color, depth, {layered=false}={}) {
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{ field:{value:color}, z:{value:depth} },
    depthFunc: T.AlwaysDepth, toneMapped:false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform sampler2D field, z;
      void main(){
        ivec2 px = ivec2(gl_FragCoord.xy);
        gl_FragColor = texelFetch(field,px,0);
        ${layered ? 'gl_FragColor.a = 0.;' : ''}
        gl_FragDepth = texelFetch(z,px,0).x;
      }`,
  }));
  quad.frustumCulled = false;
  quad.renderOrder = -1000;
  quad.visible = false;
  return quad;
}

/** Restore the actual display colour and 24-bit device depth in one blit.
 * Both are owned, unmultisampled targets of the pinned r170 renderer. Only
 * the read binding changes, and it is rejoined to the current draw target
 * before Three runs again. Unknown target layouts use the quad instead. */
export function copySurface(renderer, source, target, depth=true) {
  if(!source || source===target || source.samples || target.samples ||
     source.width!==target.width || source.height!==target.height ||
     renderer.getRenderTarget()!==target || renderer.getScissorTest())return false;
  if(depth&&(!source.depthTexture || !target.depthTexture ||
      source.depthTexture.type!==target.depthTexture.type ||
      source.depthTexture.format!==target.depthTexture.format))return false;
  const read=renderer.properties.get(source).__webglFramebuffer;
  const draw=renderer.properties.get(target).__webglFramebuffer;
  if(!read||!draw||Array.isArray(read)||Array.isArray(draw)||read===draw)return false;
  const gl=renderer.getContext();
  const {width:w,height:h}=source;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);
  try {
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,
      gl.COLOR_BUFFER_BIT|(depth?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST);
  } finally {gl.bindFramebuffer(gl.READ_FRAMEBUFFER,draw);}
  return true;
}
