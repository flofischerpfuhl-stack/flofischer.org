/** Full-resolution edge filter for the four games. The scene
 * target uses r170's per-material display output. Flat areas pass straight
 * through. Only high-contrast contours take samples along their tangent. */
import * as T from 'three';
import { copySurface, surfaceTarget } from './still-surface.js';

// Cached colour uses 0 in the spare alpha channel and ordinary live
// geometry uses 1. Two exact, complementary RGBA8 values distinguish
// adjoining figures without a mask texture or a second set of skeletons.
const tagged=new WeakSet();
export function contourValue(odd){return (odd?178:77)/255;}

export function markFigure(root,odd){
  const value=contourValue(odd);
  root.traverse(node=>{
    if(!node.isMesh || node.userData.isHull)return;
    for(const material of [].concat(node.material)){
      if(!material?.isMeshStandardMaterial || material.transparent || material.alphaTest || tagged.has(material))continue;
      tagged.add(material);
      const compile=material.onBeforeCompile, key=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        shader.uniforms.figureTag={value};
        shader.fragmentShader='uniform float figureTag;\n'+shader.fragmentShader
          .replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a=figureTag;');
      };
      material.customProgramCacheKey=()=>key+'-figure';
      material.needsUpdate=true;
    }
  });
}

export class EdgePass {
  constructor({layered=false,hero=false,figures=false}={}) {
    this.figures=layered&&figures;
    this.mode='Directional edges / full resolution';
    this.mainColorTarget=layered?surfaceTarget():new T.WebGLRenderTarget(1,1,{
      colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8',depthBuffer:true,generateMipmaps:false,
    });
    this.mainColorTarget.isXRRenderTarget=true;
    this.size=new T.Vector2();
    this.texel=new T.Vector2(1,1);
    if(hero)this.focus=new T.Vector4(-10,-10,0,0);
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    this.surface=new T.Mesh(geo,new T.ShaderMaterial({
      depthTest:false,depthWrite:false,toneMapped:false,
      defines:this.figures?{STILL_SURFACE:1,FIGURE_INK:1}:layered?{STILL_SURFACE:1}:hero?{PLAYER_INK:1}:{},
      uniforms:{ field:{value:this.mainColorTarget.texture}, stepUV:{value:this.texel}, focus:{value:this.focus} },
      vertexShader:`
        varying vec2 uv0;
        void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position,1.); }`,
      fragmentShader:`
        varying vec2 uv0;
        uniform vec2 stepUV;
        uniform sampler2D field;
        #ifdef FIGURE_INK
          vec4 stamped(vec4 samples) {
            return 1.-step(vec4(.0017),abs(abs(samples-.5)-(.5-77./255.)));
          }
        #endif
        #ifdef PLAYER_INK
          uniform vec4 focus;
          float body(vec2 offset) { return 1.-smoothstep(.24,.86,texture2D(field,uv0+stepUV*offset).a); }
        #endif
        float value(vec3 rgb) { return dot(rgb,vec3(.27,.63,.1)); }
        void main() {
          vec4 centre=texture2D(field,uv0);
          vec3 mid=centre.rgb;
          #ifdef FIGURE_INK
            // Fetch exact pixel centres so edges don't invent a tag
            // between an opaque object and the cached background.
            vec2 d=stepUV;
          #else
            vec2 d=stepUV*.66;
          #endif
          vec4 nw=texture2D(field,uv0-d);
          vec4 se=texture2D(field,uv0+d);
          #ifdef STILL_SURFACE
            // The stationary scenery already has anti-aliased edges.
            if(centre.a+nw.a+se.a<.001) {
              gl_FragColor=vec4(mid,1.); return;
            }
          #endif
          #ifdef PLAYER_INK
            // The opaque hero writes a zero into the unused alpha plane.
            // Search only a two-metre window around the projected player.
            if(all(lessThan(abs(uv0-focus.xy),focus.zw))) {
              float inside=1.-smoothstep(.24,.86,centre.a);
              float close=max(1.-min(nw.a,se.a),max(body(vec2(-.8,.8)),body(vec2(.8,-.8))));
              float nearEdge=max(max(nw.a,se.a),max(1.-body(vec2(-.8,.8)),1.-body(vec2(.8,-.8))));
              if(inside>.5) {
                mid=mix(mid,vec3(.055,.105,.15),.62*smoothstep(.22,.96,nearEdge));
              } else {
                vec2 axis=vec2(2.35,0.),corner=vec2(1.64);
                float edge=max(max(body(axis),body(-axis)),max(body(axis.yx),body(-axis.yx)));
                edge=max(edge,max(max(body(corner),body(-corner)),max(body(vec2(-1.64,1.64)),body(vec2(1.64,-1.64)))));
                if(edge+close>.035) {
                  vec3 dye=mix(vec3(.50,1.,.88),vec3(.05,.18,.24),.83*smoothstep(.36,1.,close));
                  gl_FragColor=vec4(mix(mid,dye,.91*max(edge,close)),1.);return;
                }
              }
            }
          #endif
          vec4 ne=texture2D(field,uv0+vec2(d.x,-d.y));
          vec4 sw=texture2D(field,uv0+vec2(-d.x,d.y));
          #ifdef FIGURE_INK
            // Surround each silhouette with a narrow, continuous ink wash.
            // A soft particle over the cached table can happen to produce
            // a single alpha equal to a stamp. Require adjacent stamps.
            vec4 around=vec4(nw.a,ne.a,sw.a,se.a);
            vec4 corner=stamped(around);
            bool inside=abs(abs(centre.a-.5)-(.5-77./255.))<.0017;
            bool boundary=inside ? any(greaterThan(abs(around-centre.a),vec4(.002))) :
                                     any(greaterThan(corner,vec4(.5)));
            if(boundary){
              vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
              vec4 crossA=vec4(texture2D(field,uv0+dx).a,texture2D(field,uv0-dx).a,
                                texture2D(field,uv0+dy).a,texture2D(field,uv0-dy).a);
              vec4 adj=stamped(crossA);
              float neighbours=dot(corner+adj,vec4(1.));
              float strength;
              if(inside){
                vec4 side=step(vec4(.002),abs(crossA-centre.a));
                vec4 bend=step(vec4(.002),abs(around-centre.a));
                strength=dot(side,vec4(.165))+dot(bend,vec4(.098));
              }else{
                strength=dot(adj,vec4(.43))+dot(corner,vec4(.178));
              }
              if(neighbours>=2.){
                gl_FragColor=vec4(mix(mid,vec3(.044,.075,.106),min(.91,strength)),1.);
                return;
              }
            }
          #endif
          float a=value(nw.rgb);
          float b=value(ne.rgb);
          float c=value(sw.rgb);
          float e=value(se.rgb);
          float m=value(mid);
          float lo=min(m,min(min(a,b),min(c,e))),hi=max(m,max(max(a,b),max(c,e)));
          float contrast=hi-lo;
          if(contrast>max(.04,hi*.105)) {
            vec2 normal=vec2(b+e-a-c,c+e-a-b);
            float reach=max(abs(normal.x),abs(normal.y));
            vec2 along=vec2(-normal.y,normal.x)*(.75/max(.02,reach))*stepUV;
            vec3 zen=.5*(texture2D(field,uv0-along).rgb+texture2D(field,uv0+along).rgb);
            float stair=abs(.25*(a+b+c+e)-m)/contrast;
            mid=mix(mid,zen,.19+.60*smoothstep(.04,.40,stair));
          }
          gl_FragColor=vec4(mid,1.);
        }`,
    }));
    this.surface.frustumCulled=false;
    this.scene.add(this.surface);
  }
  resize(renderer) {
    renderer.getDrawingBufferSize(this.size);
    const {x:w,y:h}=this.size;
    this.mainColorTarget.setSize(w,h);
    this.texel.set(1/w,1/h);
  }
  track(point,camera) {
    if(!this.focus)return;
    point.applyMatrix4(camera.matrixWorldInverse);
    const projection=camera.projectionMatrix;
    const k=1.28/Math.max(1,-point.z);
    point.applyMatrix4(projection);
    this.focus.set(.5+.5*point.x,.5+.5*point.y,k*projection.elements[0],k*projection.elements[5]);
  }
  render(renderer,scene,camera,underlay=null,quad=null) {
    const prev=renderer.getRenderTarget();
    const auto=renderer.autoClear,sky=scene.background;
    let copied=false;
    try {
      renderer.setRenderTarget(this.mainColorTarget);
      if(underlay && quad?.visible && copySurface(renderer,underlay,this.mainColorTarget)) {
        copied=true;
        quad.visible=false;
        renderer.autoClear=false;
        scene.background=null;
      }
      renderer.render(scene,camera);
    } finally {
      if(copied){quad.visible=true;renderer.autoClear=auto;scene.background=sky;}
      renderer.setRenderTarget(prev);
    }
    renderer.autoClear=false;
    try{renderer.render(this.scene,this.camera);}finally{renderer.autoClear=auto;}
  }
  dispose() {
    this.surface.geometry.dispose();this.surface.material.dispose();
    this.mainColorTarget.dispose();
  }
}
