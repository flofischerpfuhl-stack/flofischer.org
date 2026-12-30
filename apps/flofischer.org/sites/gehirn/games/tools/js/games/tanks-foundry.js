/** Ink masks for the reusable cabinet hardware, and the recessed openings.
 * The pit and vent outlines still coincide with the authored tile bounds. */
export function screw(g, size) {
  const d=size/2;
  const metal=g.createLinearGradient(0,0,size,size);
  for(const [x,c] of [[0,'#96969a'],[.36,'#ffffff'],[.65,'#c7c7cf'],[1,'#fafafd']])metal.addColorStop(x,c);
  g.fillStyle=metal;g.fillRect(0,0,size,size);g.translate(d,d);
  for(const [r,c,w] of [[.92,'#fffa',4],[.74,'#59535b',5],[.66,'#fffd',3]]) {
    g.beginPath();g.arc(0,0,d*r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  g.rotate(-.63);g.lineCap='round';
  for(const [y,c] of [[4,'#fffa'],[0,'#514953']]){
    g.beginPath();g.moveTo(-d*.49,y);g.lineTo(d*.49,y);g.lineWidth=11;g.strokeStyle=c;g.stroke();
  }
}

export function pad(g, size) {
  g.fillStyle='#fff';g.fillRect(0,0,size,size);
  for(const [p,c,w] of [[5,'#615252',5],[10,'#c4bcb6',3],[16,'#ddd8ca',2]]){
    g.beginPath();g.roundRect(p,p,size-2*p,size-2*p,15);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  g.beginPath();g.arc(size/2,size/2,size*.33,0,2*Math.PI);
  g.fillStyle='#867675';g.fill();
}

export const pitPaint=`
  uniform float uTime,uLava;
  varying vec2 vUv;
  varying vec3 vW;
  varying vec4 vEdge;
  float stream(vec2 p,float t){
    return sin(p.x*3.2+t+1.6*sin(p.y*4.6-.61*t))
      +.5*sin(p.y*6.4-t*.53+1.7*cos(p.x*4.+t))+.29*cos(p.x*11.+p.y*7.+t*.67);
  }
  void main(){
    // There is no bevel between adjoining tiles.
    vec4 depth=mix(vec4(1.),vec4(vUv.x,1.-vUv.x,1.-vUv.y,vUv.y),vEdge);
    float d=min(min(depth.x,depth.y),min(depth.z,depth.w));
    vec2 p=vW.xz;
    float lit=step(min(depth.y,depth.z),min(depth.x,depth.w));
    float seam=fract((depth.x==d||depth.y==d?p.y:p.x)*2.+.5);
    float bevel=smoothstep(.02,.045,d)*(1.-smoothstep(.082,.096,d));
    vec3 lip=mix(vec3(.12,.09,.16),vec3(.39,.27,.25)+.19*lit,bevel);
    lip*=.55+.45*smoothstep(.01,.048,seam);
    vec3 interior;
    if (uLava>.5) {
      float t=uTime*.82;
      float f=stream(p,t);
      float vein=1.-smoothstep(.02,.21,abs(f));
      float crust=smoothstep(.59,.89,f+.12*cos(16.*p.y+t));
      float k=.5+.5*stream(p*1.34+.5,t*.54);
      interior=mix(vec3(.86,.18,.065),vec3(1.,.67,.08),clamp(k*.8,0.,1.));
      interior=mix(interior,vec3(1.,.93,.48),vein*.95);
      interior=mix(interior,vec3(.32,.08,.14),.84*crust);
      interior*=.71+.29*smoothstep(.10,.29,d);
      lip+=vec3(.32,.11,.015)*smoothstep(.055,.105,d);
    } else {
      float deck=fract((d-.1)*8.);
      float bolt=1.-smoothstep(.013,.029,length(vec2((seam-.5)*.5,d-.151)));
      vec3 wall=mix(vec3(.095,.062,.1),vec3(.25,.16,.17),lit);
      wall+=.082*(1.-smoothstep(.02,.17,deck))+bolt*.24;
      interior=mix(wall,vec3(.045,.033,.073),smoothstep(.13,.41,d));
    }
    gl_FragColor=vec4(mix(lip,interior,smoothstep(.10,.119,d)),1.);
  }`;

export const ventPaint=`
  uniform float uTime;
  varying vec2 vUv;
  varying float vK;
  void main() {
    vec2 p=(vUv-.5)*2.;
    float r=length(p);
    if(r>1.) discard;
    float phase=uTime*12.;
    float stripe=step(.49,fract(atan(p.y,p.x)*1.27324));
    vec3 iron=vec3(.15,.16,.21)+.085*p.y;
    vec3 bolt=mix(iron,vec3(.94,.63,.24),stripe);
    vec3 heat=mix(vec3(.38,.094,.08),vec3(1.,.37,.058),vK);
    heat+=vec3(.49,.54,.24)*vK*(1.-r)*(.78+.18*sin(phase+p.y*6.));
    float slat=1.-smoothstep(.105,.15,abs(fract((p.y+.26*p.x)*3.1)-.5));
    vec3 col=mix(heat,iron*(1.+slat*.3),slat*(1.-.77*vK));
    col=mix(col,iron,smoothstep(.63,.69,r));
    col=mix(col,bolt,smoothstep(.72,.76,r)*(1.-smoothstep(.86,.91,r)));
    float pulse=smoothstep(.39,1.,vK)*(.69+.31*sin(phase));
    col=mix(col,vec3(1.,.61,.12),pulse*.6);
    gl_FragColor=vec4(col,1.-smoothstep(.93,1.,r));
  }`;

export const haloPaint=`
  vec2 p=2.*vUv-1.;
  float r=length(p);
  float tooth=step(.34,abs(p.x*p.y));
  float behind=1.-smoothstep(.915,.99,r);
  float band=smoothstep(.755,.79,r)*(1.-smoothstep(.89,.93,r));
  vec3 shell=mix(vec3(.045,.14,.21),vC,band);
  shell=mix(shell,vec3(1.,.99,.85),band*tooth);
  gl_FragColor=vec4(shell,behind*vA*smoothstep(.64,.7,r));`;
