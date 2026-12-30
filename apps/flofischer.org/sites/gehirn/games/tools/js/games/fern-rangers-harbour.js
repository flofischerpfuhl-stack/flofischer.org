/**
 * The causeway has a fixed lens. Capture its quays, ferries and harbour
 * lights once in display colour with device depth. Orders and crews stay
 * on the live side of the waterline and can pass behind the gate posts.
 */
import * as T from 'three';
import {surfaceTarget,surfaceQuad} from './still-surface.js';
import {FieldKit} from './field-kit.js';
import {SWITCH_FROM,SWITCH_TO,DOUBLE_AT} from './fern-rangers-signals.js';

const cream=0xffe6bd,red=0xc6433c,night=0x293950,rail=0x704740,lamp=0xffdf83;

function harbourWater() {
  const mesh=new T.Mesh(new T.PlaneGeometry(200,190),new T.ShaderMaterial({
    uniforms:{night:{value:0}},toneMapped:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float night;
      float hash(vec2 v){
        vec3 p3=fract(vec3(v.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        vec2 st=p*vec2(.51,2.1);
        float d=abs(p.x)-11.;
        st.x+=floor(st.y)*.43;
        st.y+=sin(.6*p.x+cos(.27*p.y))*.18;
        vec2 q=fract(st)-.5;
        float id=hash(floor(st));
        float nearPier=1.-smoothstep(-2.,6.,d);
        float line=1.-smoothstep(.09,.30,length(vec2(q.x,q.y*3.)));
        float froth=clamp(2.-d+id*.43,0.,1.);
        float foam=(1.-smoothstep(.12,.38,abs(d-1.6-.42*sin(p.y*2.)-.53*id)))*.32;
        vec3 water=mix(vec3(.085,.35,.47),vec3(.11,.64,.68),nearPier);
        water+=.065*sin(p.x*1.14+p.y*.41+sin(p.y*.77))+.035*id;
        water=mix(water,vec3(.36,.78,.79),froth*.46);
        water*=1.-night*.5;
        water+=line*(.08+step(.75,id)*.19)+foam;
        gl_FragColor=vec4(water,1.);
      }`,
  }));
  mesh.rotation.x=-Math.PI*.5;mesh.position.set(0,-.24,-30);
  return mesh;
}

function quays(k) {
  const box=(...args)=>k.put(k.block,...args);
  const post=(x,y,z,w,h,color)=>k.put(k.round,x,y,z,w,h,w,color);
  for(const side of [-1,1]) {
    const x=side*10;
    for(let i=0;i<16;i++){
      const z=2-i*4;
      box(x,.02,z,2,.2,3.98,i%2?0xa47656:0xc19668);
      post(side*10.86,.24,z,.46,1.56,rail);
      post(side*10.86,1,z,.5,.18,cream);
      box(side*5.25,.04,z,.2,.1,3.4,0xecc983);
      if(i%4===0)box(side*5.25,.14,z+.8,.22,.1,.76,0xffffda);
    }
    for(let i=0;i<5;i++){
      const z=-3-i*12+(side<0?-3:0);
      // Mooring decks and painted ferries. The ends narrow in steps.
      box(12*side,-.04,z,3.4,.36,1.8,0xa36b49);
      for(const a of [-.6,0,.6])box(12*side,.17,z+a,3.35,.15,.53,0xd4a172);
      const tint=[0xd4503c,0x259984,0xe5a838,0x2362a6,0xc45c66][(i+(side>0?1:0))%5];
      const b=side*(15+(i%2)*2), f=z-2;
      for(let j=-2;j<=2;j++){
        const w=2.8-(Math.abs(j)===2?.82:0);
        box(b,.12,f+j*1.25,w,.84,1.32,tint);
        box(b,.57,f+j*1.25,w*.95,.18,1.28,cream);
      }
      box(b,1.19,f-.2,1.98,1.36,2.54,cream);
      box(b,1.45,f-.15,2.07,.59,2.56,night);
      box(b,1.95,f-.14,2.33,.24,2.82,tint);
      post(b,2,f-1.73,.54,1.8,night);
      post(b,2.88,f-1.73,.68,.26,red);
      post(b,.71,f+2,.41,.42,rail);
      k.beam(13.45*side,.3,z,b,.94,f+2,.058,0xecd19c);
      k.beam(b,2.06,f+.67,b,3.44,f+.67,.08,0xffe5b1);
      box(b+side*.49,3.17,f+.67,1,.49,.09,tint,0,.08*side);
      for(let a=1;a<6;a++)k.put(k.light,b+Math.sin(a*7)*.7,-.20,f-3.54-a*.53,2.7-a*.42,.03,.13,0x90d5d5);
    }
    for(const z of [-8,-34,-54]) {
      const px=side*8.46;
      post(px,.63,z,3.5,1.4,night);
      post(px,1.48,z,3.01,.26,cream);
      for(let n=0;n<5;n++)post(px,2+n*.87,z,2.5-n*.19,.88,n%2?red:cream);
      post(px,6,z,2.68,.37,night);
      k.put(k.light,px,6.83,z,1.6,1.49,1.6,lamp);
      for(const sx of [-.78,.78])for(const sz of [-.78,.78])post(px+sx,6.84,z+sz,.13,1.6,night);
      post(px,7.63,z,2.78,.27,night);
      for(let n=0;n<4;n++)post(px,7.91+n*.21,z,2.49-.55*n,.28,red);
      post(px,8.95,z,.12,.95,lamp);
    }
    // Bunting over the empty water at the end of each quay.
    for(let n=0;n<9;n++){
      const y=7.6-Math.sin(n*Math.PI/9)*1.62,yn=7.6-Math.sin((n+1)*Math.PI/9)*1.62;
      const x0=side*(8.4-n*.93),x1=side*(8.4-(n+1)*.93);
      k.beam(x0,y,-54,x1,yn,-54,.06,0x613830);
      box((x0+x1)/2,(y+yn)/2-.38,-54,.62,.81,.065,[lamp,0x26ae9d,red][n%3],.1*side,.08*side);
    }
    for(const z of [SWITCH_FROM,SWITCH_TO,DOUBLE_AT]){
      const color=z===DOUBLE_AT?lamp:0x65efbd;
      post(side*4.8,.46,-z,.58,1.15,night);
      k.put(k.light,side*4.8,1.12,-z,.48,.35,.48,color);
    }
  }
}

export class Harbour {
  constructor(scene,back,tiles) {
    this.back=back;
    this.water=harbourWater();back.add(this.water,tiles);
    this.pier=new FieldKit(back,540);
    this.pier.begin();quays(this.pier);this.pier.end();
    this.pulse=new FieldKit(scene,108);
    this.target=surfaceTarget();
    this.copy=surfaceQuad(this.target.texture,this.target.depthTexture);
    this.size=new T.Vector2();
    this.lens=new T.Matrix4().multiplyScalar(0);
    scene.add(this.copy);
  }
  capture(renderer,scene,camera,night) {
    renderer.getDrawingBufferSize(this.size);
    const {x:w,y:h}=this.size;
    if(this.ready&&this.dark===night&&w===this.target.width&&h===this.target.height&&
      this.lens.equals(camera.projectionMatrix))return;
    this.dark=night;
    this.water.material.uniforms.night.value=night?1:0;
    this.target.setSize(w,h);
    const prev=renderer.getRenderTarget(),hide=[];
    this.copy.visible=false;
    this.back.visible=true;
    for(const o of scene.children)if(o.visible&&!o.isLight&&o!==this.back){
      o.visible=false;hide.push(o);
    }
    try{
      renderer.setRenderTarget(this.target);
      renderer.render(scene,camera);
      this.lens.copy(camera.projectionMatrix);
      this.ready=true;
    }finally{
      renderer.setRenderTarget(prev);
      for(const o of hide)o.visible=true;
      this.back.visible=false;
      this.copy.visible=true;
    }
  }
  signal(s,reduced) {
    const t=reduced?0:s.t,b=s.beacon,k=this.pulse;
    k.begin();
    if(b.expires[0]>s.t){
      for(const left of [-4.3,4.3]){
        k.beam(left,.13,-SWITCH_FROM,b.aim,.13,-SWITCH_TO,.07,0x59d5a5);
        for(let i=0;i<5;i++){
          const r=(i+t*3)%5/5;
          k.put(k.light,left+(b.aim-left)*r,.16,-SWITCH_FROM-(SWITCH_TO-SWITCH_FROM)*r,.26,.1,.28,0xd2ffeb);
        }
      }
      k.beam(b.aim,.08,-SWITCH_TO,b.aim,2.58,-SWITCH_TO,.1,0x58ecc4);
      k.put(k.block,b.aim,2.58,-SWITCH_TO,.65,.65,.65,0x62ffc7,t,Math.PI/4);
    }
    if(b.expires[1]>s.t) {
      for(const g of s.groups)if(g.side<0) {
        k.put(k.round,g.x,.13,-g.z,2.3,.14,1.38,0x91ceff);
        k.put(k.light,g.x,1.5,-g.z,.28,.46,.28,0xbef2ff,t,Math.PI/4);
      }
    }
    if(b.expires[2]>s.t) {
      for(const side of [-1,1]){
        k.beam(4.8*side,.27,-DOUBLE_AT,4.8*side,3.4,-DOUBLE_AT,.14,lamp);
        k.beam(4.8*side,3.4,-DOUBLE_AT,1,3.4,-DOUBLE_AT,.13,lamp);
        k.beam(-.81*side,3.08,-DOUBLE_AT,.81*side,3.91,-DOUBLE_AT,.17,0xffeeaf);
      }
      for(let i=0;i<13;i++)k.put(k.light,(i+t*2)%13*.76-4.9,.12,-DOUBLE_AT,.58,.11,.43,0xffd849);
    }
    k.end();
  }
  dispose() {
    this.pier.dispose();this.pulse.dispose();
    this.target.dispose();
    this.copy.removeFromParent();this.copy.geometry.dispose();this.copy.material.dispose();
  }
}
