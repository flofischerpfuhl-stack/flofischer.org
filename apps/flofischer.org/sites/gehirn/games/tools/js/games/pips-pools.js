/**
 * Liquid surface in vault coordinates. A droplet adds density to one of three
 * channels. The second pass shades the continuous surface, from thin crests
 * to deep pools, at display resolution. The simulation owns every position.
 */
import { THREE as T } from './three-kit.js';
import { BOARD_W, BOARD_H } from './pips-tower.js';

const PAD = 18, WIDTH = BOARD_W + PAD * 2, HEIGHT = BOARD_H + PAD * 2;
const stamp = `
  attribute vec3 drop;
  uniform vec2 size;
  varying vec2 vPoint;
  varying vec3 vInk;
  void main(){
    vPoint = position.xy;
    vInk = drop.z < .5 ? vec3(1.,0.,0.) : drop.z < 1.5 ? vec3(0.,1.,0.) : vec3(0.,0.,1.);
    gl_Position = vec4((drop.xy + vPoint * 12.5) * 2. / size, 0., 1.);
  }`;
const ink = `
  varying vec2 vPoint;
  varying vec3 vInk;
  void main(){
    float f = max(0., 1. - dot(vPoint,vPoint));
    gl_FragColor = vec4(vInk * (.64 * f * f * f), 1.);
  }`;
const project = `
  uniform vec2 size;
  varying vec2 vBoard;
  varying vec2 vUV;
  void main(){
    vec4 p = modelMatrix * vec4(position,1.);
    vBoard = p.xy;
    vUV = p.xy / size + .5;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const shade = `
  varying vec2 vBoard;
  varying vec2 vUV;
  uniform sampler2D field;
  uniform float t, night;
  void main(){
    vec3 fill = texture2D(field, vUV).rgb;
    float d = max(max(fill.r,fill.g),fill.b);
    vec2 g = vec2(dFdx(d),dFdy(d));
    float pixel = clamp(length(g),.008,.12);
    if(d < .19 - pixel) discard;
    vec2 n = -g / max(length(g), .005);
    float edge = 1. - smoothstep(.31,.65,d);
    float top = smoothstep(-.2,.95,dot(n,vec2(-.42,.908)));
    float rim = edge * smoothstep(.20,.29,d) * top;
    vec2 p = vBoard;
    float foam = sin(p.x*.23 + t*1.8 + sin(p.y*.38 - t));
    float wave = sin(p.y*.52 + t*.65 + foam*.85);
    float glint = smoothstep(.88,.995,wave) * smoothstep(.0,.9,foam);
    // The palette is specified in display colour, like the resolved vault.
    vec3 col, light;
    float a;
    if (fill.r >= d) {
      // Turquoise glass with a rolled lip and broken whitecaps.
      float sheen = dot(n,vec2(-.6,.8)) * .16 + .26*edge + .14*wave + .05*foam;
      col = mix(vec3(.03,.31,.67),vec3(.10,.85,.98),.47+sheen);
      col = mix(col,vec3(.53,.98,1.),.38*glint+.64*rim);
      col *= 1. - .32 * edge * (1.-top);
      light = vec3(.87,1.,1.);
      a = .89;
    } else if (fill.g >= d) {
      // Molten seams open between slow-moving hot plates.
      float hot = sin(p.y*.26-t+foam) + sin(p.x*.32+t*.6+wave*.65);
      float vein = 1. - smoothstep(.0,.44,abs(hot));
      col = mix(vec3(.84,.12,.028),vec3(1.,.51,.045),.52+.22*hot+.22*edge);
      col = mix(col,vec3(1.,.9,.26),.65*vein+.28*rim);
      light = vec3(1.,.97,.59);
      a = .99;
    } else {
      float bubble = length(fract(p*.087 + vec2(.07*wave,-.11*t+.035*foam))-.5);
      float ring = 1. - smoothstep(.012,.065,abs(bubble-.245));
      col = mix(vec3(.30,.078,.52),vec3(.80,.27,.93),.48+.23*edge+.18*foam);
      col += vec3(.28,.17,.21) * (ring*.7+glint);
      light = vec3(1.,.81,1.);
      a = .96;
    }
    col = mix(col, light, smoothstep(.40,.92,rim+.45*glint));
    col = mix(col, col*vec3(.43,.58,.76), (1.-smoothstep(.20,.31,d))*(1.-top*.84));
    gl_FragColor = vec4(col * mix(1.,.94,night), a * smoothstep(.19-pixel,.23+pixel,d));
  }`;

export class Pools {
  constructor(scene) {
    this.target = new T.WebGLRenderTarget(WIDTH, HEIGHT, {
      minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false,
    });
    this.drops = new T.Scene();
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T.PlaneGeometry(2, 2), size = { value: new T.Vector2(WIDTH, HEIGHT) };
    const g = new T.InstancedBufferGeometry();
    g.setIndex(quad.index);
    g.setAttribute('position', quad.attributes.position);
    this.data = new T.InstancedBufferAttribute(new Float32Array(512 * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('drop', this.data);
    this.stamps = new T.Mesh(g, new T.ShaderMaterial({
      vertexShader: stamp, fragmentShader: ink, uniforms: { size },
      blending: T.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    this.stamps.frustumCulled = false;
    this.drops.add(this.stamps);
    this.uniforms = { size, field: { value: this.target.texture }, t: { value: 0 }, night: { value: 0 } };
    this.surface = new T.Mesh(new T.PlaneGeometry(1,1), new T.ShaderMaterial({
      vertexShader: project, fragmentShader: shade, uniforms: this.uniforms,
      transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.surface.visible = false;
    this.surface.renderOrder = -1;
    scene.add(this.surface);
    this.begin();
  }
  begin() {
    this.n = 0;
    this.x0 = WIDTH; this.x1 = -WIDTH; this.y0 = HEIGHT; this.y1 = -HEIGHT;
  }
  put(x, y, kind) {
    if (this.n === this.data.count) {
      this.stamps.geometry.dispose();
      const larger = new Float32Array(this.data.array.length * 2);
      larger.set(this.data.array);
      this.data = new T.InstancedBufferAttribute(larger, 3).setUsage(T.DynamicDrawUsage);
      this.stamps.geometry.setAttribute('drop', this.data);
    }
    this.data.setXYZ(this.n++, x, y, kind);
    this.x0 = Math.min(this.x0, x); this.x1 = Math.max(this.x1, x);
    this.y0 = Math.min(this.y0, y); this.y1 = Math.max(this.y1, y);
  }
  draw(renderer, time, dark) {
    const s = this.surface;
    s.visible = this.n > 0;
    if (!this.n) return;
    this.uniforms.t.value = time;
    this.uniforms.night.value = +!!dark;
    s.position.set((this.x0 + this.x1) / 2, (this.y0 + this.y1) / 2, -.5);
    s.scale.set(this.x1 - this.x0 + 26, this.y1 - this.y0 + 26, 1);
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0, this.n * 3);
    this.data.needsUpdate = true;
    this.stamps.geometry.instanceCount = this.n;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    // The WebGL renderer's clear colour belongs to the diorama.
    this.drops.background ??= new T.Color(0);
    renderer.render(this.drops, this.cam);
    renderer.setRenderTarget(prev);
  }
  dispose() {
    this.target.dispose();
    for (const m of [this.surface, this.stamps]) {
      m.removeFromParent(); m.geometry.dispose(); m.material.dispose();
    }
  }
}

/** A turbulent contact can boil off hundreds of drops together. Use a
 * soft veil over the lava rather than a stack of additive white spheres. */
export class Steam {
  constructor(scene) {
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
    this.drops=new T.InstancedBufferAttribute(new Float32Array(512*4),4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('drop',this.drops);
    const material=new T.ShaderMaterial({
      depthWrite:false,transparent:true,toneMapped:false,
      vertexShader:`
        attribute vec4 drop;
        varying vec3 pigment;
        varying vec2 at;
        varying float alpha;
        void main() {
          float kind=floor(drop.w);
          alpha=fract(drop.w);
          pigment=kind<.5?vec3(.87,.95,1.):kind<1.5?vec3(.81,.55,.92):kind<2.5?vec3(.52,.46,.43):vec3(1.,.58,.22);
          at=position.xy;
          vec3 point=vec3(drop.xy+vec2(1.,1.16)*at*drop.z,20.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
        }`,
      fragmentShader:`
        varying vec2 at;
        varying float alpha;
        varying vec3 pigment;
        void main() {
          // A lifted lobe and a narrow, sunlit crescent.
          float d=dot(at,at);
          vec2 offset=at+vec2(.21,-.37);
          d=min(d,dot(offset,offset)*1.8);
          float mass=1.-smoothstep(.1,.99,d);
          float lip=smoothstep(.22,.62,d)*(1.-smoothstep(.60,.95,d))*max(0.,at.y);
          gl_FragColor=vec4(mix(pigment*.87,vec3(1.),.18+.28*at.y+.35*lip),alpha*(.24*mass+.34*lip));
        }`,
    });
    this.mesh=new T.Mesh(geo,material);
    this.mesh.renderOrder=3;
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    scene.add(this.mesh);
  }
  begin(){this.n=0;}
  add(f,x,y) {
    if(this.n>=this.drops.count)return;
    const c=f.color, life=f.life/f.max;
    const kind = c.startsWith('rgba(241') ? 0 : c==='#a855f7'||c.startsWith('rgba(216') ? 1 : c==='#fb923c' ? 3 : 2;
    this.drops.setXYZW(this.n++,x,y,1.35*f.size,kind+Math.min(.92,life*1.25));
  }
  end(){
    this.mesh.visible=this.n>0;
    this.mesh.geometry.instanceCount=this.n;
    if(!this.n)return;
    this.drops.clearUpdateRanges();
    this.drops.addUpdateRange(0,4*this.n);
    this.drops.needsUpdate=true;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
