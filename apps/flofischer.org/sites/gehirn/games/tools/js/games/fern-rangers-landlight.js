/** A continuous shadow layer shared by the road shoulder and the slopes.
 * It follows the models through a wrap. No billboards can float above a
 * hill or poke through a wheel. Coordinates match the 256 m scenery lap. */
import * as T from 'three';

export function landscapeLight(period, footprints) {
  const size=112;
  const cv=document.createElement('canvas'), dab=document.createElement('canvas');
  cv.width=768;cv.height=1536;dab.width=dab.height=80;
  const g=cv.getContext('2d',{alpha:false}),brush=dab.getContext('2d');
  const fill=brush.createRadialGradient(40,40,1.5,40,40,40);
  fill.addColorStop(0,'#000');fill.addColorStop(.52,'#000a');fill.addColorStop(1,'#0000');
  brush.fillStyle=fill;brush.fillRect(0,0,80,80);
  g.fillStyle='white';g.fillRect(0,0,cv.width,cv.height);
  g.scale(cv.width/size,cv.height/period);
  for(const f of footprints) {
    const reach=.65*(f.w+f.d);
    for(let i=-1;i<=1;i++) {
      const row=-f.z+i*period;
      if(row+reach<0 || row-reach>period)continue;
      g.save();g.translate(f.x+size/2,row);g.rotate(f.yaw);
      // The short core is strongest where a building joins the ground.
      g.globalAlpha=f.k===1?.73:.51;
      const w=f.w*1.28,d=f.d*1.28;
      g.drawImage(dab,-w*.5,-d*.5,w,d);
      g.restore();
    }
  }
  const shade=new T.CanvasTexture(cv);
  shade.flipY=false;shade.wrapT=T.RepeatWrapping;
  const targets=[];
  const laps=Math.round(period/10);
  const stretch=new T.Vector3(1/size,1/period,laps/period);
  return {
    apply(material) {
      // A material can cross several islands. Three reuses a compiled
      // shader by key. Keep the uniform objects alive and replace the
      // disposed island texture, even if onBeforeCompile is never called.
      const fields=material.userData.footprints??={
        uForest:{value:null},uStretch:{value:null},uScroll:{value:0},
      };
      fields.uForest.value=shade;fields.uStretch.value=stretch;
      targets.push(fields);
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,fields);
        shader.vertexShader='uniform vec3 uStretch; uniform float uScroll; varying vec2 trail;\n'+
          shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            vec2 field=(modelMatrix*vec4(transformed,1.)).xz;
            vec2 ground=vec2(field.x,uScroll-field.y);
            trail=vec2(.5,0.)+ground*uStretch.xy;
            #ifdef USE_MAP
              vMapUv=ground*vec2(.1,uStretch.z);
            #endif
          `);
        shader.fragmentShader='uniform sampler2D uForest; varying vec2 trail;\n'+
          shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            float light=texture2D(uForest,trail).r;
            diffuseColor.rgb*=mix(vec3(.26,.39,.61),vec3(1.),light);
          `);
      };
      material.customProgramCacheKey=()=> 'terrain-cast';
      material.needsUpdate=true;
    },
    update(offset) {for(const u of targets)u.uScroll.value=offset;},
    dispose(){
      for(const u of targets)if(u.uForest.value===shade)u.uForest.value=null;
      targets.length=0;shade.dispose();
    },
  };
}
