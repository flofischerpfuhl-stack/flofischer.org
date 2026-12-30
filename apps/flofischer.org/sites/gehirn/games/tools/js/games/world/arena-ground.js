/** Ground paint uses display colours. The same 10 m tile is mixed with
 * the much larger map of garden beds and paths in the ground shader. */
import { THREE } from '../three-kit.js';

const TAU = Math.PI * 2, TILE = 512;

export const GROUND_PALETTE = [
  { base:'#75a969', pool:'#347c58', tip:'#b5cc7e', light:'164,205,116', dark:'40,108,76', accent:'232,214,124' },
  { base:'#dca970', pool:'#b77553', tip:'#ffda96', light:'255,217,149', dark:'174,105,66', accent:'255,233,185' },
  { base:'#c4dfed', pool:'#749dc7', tip:'#ffffff', light:'235,252,255', dark:'102,155,204', accent:'220,245,255' },
  { base:'#574d67', pool:'#26243e', tip:'#8c7290', light:'153,118,144', dark:'35,31,63', accent:'205,127,99' },
];

function brush(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// Repeat only the strokes which touch a seam. Paths and centres are chosen
// once so opposite sides keep matching even in the outermost mip level.
function stamp(x, y, radius, draw) {
  const x1 = x < radius ? TILE : x > TILE-radius ? -TILE : 0;
  const y1 = y < radius ? TILE : y > TILE-radius ? -TILE : 0;
  draw(x,y);
  if (x1) draw(x+x1,y);
  if (y1) draw(x,y+y1);
  if (x1 && y1) draw(x+x1,y+y1);
}

function basin(g, r, palette) {
  for (let i=0; i<70; i++) {
    const radius=14+r()*108, color=i%3 ? palette.pool : palette.tip;
    stamp(r()*TILE,r()*TILE,radius,(x,y) => {
      const stain=g.createRadialGradient(x,y,0,x,y,radius);
      stain.addColorStop(0,color+'59');stain.addColorStop(1,color+'00');
      g.fillStyle=stain;
      g.fillRect(x-radius,y-radius,radius*2,radius*2);
    });
  }
}

function meadow(g, r) {
  // Folded tufts, clover and little groups of daisies.
  for (let i=0; i<410; i++) {
    const size=.5+r(), dx=3+r()*5, dy=5+r()*4, petals=i%29===1;
    stamp(r()*TILE,r()*TILE,21,(x,y) => {
      g.save(); g.translate(x,y); g.scale(size,size);
      g.fillStyle='#1749343d';g.beginPath();g.ellipse(0,0,6,2.4,-.23,0,TAU);g.fill();
      g.beginPath();g.moveTo(-2,0);g.lineTo(-dx,-dy*.8);g.lineTo(0,-2);
      g.lineTo(2,-dy);g.lineTo(2,-1);g.lineTo(dx,-4);g.lineTo(3,0);
      g.fillStyle=i%4 ? '#30684599' : '#96be64';g.fill();
      g.beginPath();g.moveTo(-2,-.8);g.lineTo(-dx,-dy*.8);g.lineTo(-1,-3);
      g.lineTo(2,-dy);g.lineTo(.7,-2.5);
      g.fillStyle=i%3 ? '#cce875ac' : '#79cb85a1';g.fill();
      if (petals) {
        for(let k=0;k<5;k++) {
          g.rotate(TAU/5);g.beginPath();g.ellipse(0,2.7,1.3,1.8,0,0,TAU);
          g.fillStyle='#fff4c2';g.fill();
        }
        g.fillStyle='#ffae45';g.fillRect(-1.5,-1.5,3,3);
      }
      g.restore();
    });
  }
}

function dunes(g,r,ice) {
  // Cross-bedded wind strokes. Snow ridges catch a much colder rim.
  g.lineCap='round';
  for(let i=0;i<32;i++) {
    const length=12+44*r(), angle=r()*.4-(ice?.56:.4), count=2+Math.floor(r()*4);
    stamp(r()*TILE,r()*TILE,91,(x,y)=>{
      g.save();g.translate(x,y);g.rotate(angle);
      for(let j=0;j<count;j++){
        const d=length*(1-j*.12), h=j*(ice?5:7);
        g.beginPath();g.moveTo(-d,h);
        g.bezierCurveTo(-.5*d,h+2.5,.4*d,h-5,d,h+.6);
        g.strokeStyle=ice?'#4c81b422':'#90472929';g.lineWidth=j?3:6;g.stroke();
        g.translate(0,-1.5);g.strokeStyle=ice?'#ffffff99':'#ffe0a390';
        g.lineWidth=j?1.5:2.5;g.stroke();g.translate(0,1.5);
      }
      g.restore();
    });
  }
  for(let i=0;i<150;i++){
    const s=1+3*r(),a=r()*TAU;
    stamp(r()*TILE,r()*TILE,9,(x,y)=>{
      g.save();g.translate(x,y);g.rotate(a);
      g.fillStyle=ice?'#79acc899':'#94512b77';
      g.beginPath();g.moveTo(0,-s);g.lineTo(1.7*s,0);g.lineTo(0,s);g.lineTo(-s,0);g.fill();
      g.fillStyle=ice?'#f4ffffcc':'#ffcd85ab';g.beginPath();g.moveTo(0,-s);g.lineTo(s,0);g.lineTo(-s,0);g.fill();
      g.restore();
    });
  }
}

function basalt(g,r) {
  // Irregular cooled plates, continuous across the wrap. Shallow bevels
  // have a reflected lavender edge, never the red/orange of live lava.
  const n=7, unit=TILE/n;
  const knots=Array.from({length:n*n},()=>[(r()-.5)*.49,(r()-.5)*.55]);
  const p=(x,z)=>{
    const a=knots[((z+n)%n)*n+(x+n)%n];
    return [(x+a[0]+((z+n)%2?.43:0))*unit,(z+a[1])*unit];
  };
  // Reuse the same row offset at either edge.
  const point=(x,z)=>{
    const iz=(z+n)%n;
    const [u,v]=p(x,iz);
    return [u,v+(z-iz)*unit];
  };
  for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    const t=knots[((j+n)%n)*n+(i+n)%n][1];
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();
    g.fillStyle=t>0?'#ab81973e':'#2321343d';g.fill();g.strokeStyle='#28213f9c';g.lineWidth=2.8;g.stroke();
    g.beginPath();g.moveTo(a[0]+2,a[1]+3);g.lineTo(b[0]-3,b[1]+3);
    g.strokeStyle='#d2a3b44f';g.lineWidth=1.5;g.stroke();
  }
}

const cache = new Map();
export function paintedGround(world) {
  if(cache.has(world))return cache.get(world);
  const cv=document.createElement('canvas');cv.width=cv.height=TILE;
  const g=cv.getContext('2d',{alpha:false}),r=brush(314+73*world),p=GROUND_PALETTE[world];
  g.fillStyle=p.base;g.fillRect(0,0,TILE,TILE);
  basin(g,r,p);
  if(world===0)meadow(g,r);
  else if(world===3)basalt(g,r);
  else dunes(g,r,world===2);
  // Dabs at several scales break the long flat strokes at close range.
  for(let i=0;i<2100;i++){
    g.fillStyle=i%2?p.pool+'42':p.tip+'4c';
    const w=1+r()*3,h=1+r()*1.5;
    stamp(r()*TILE,r()*TILE,5,(x,y)=>g.fillRect(x,y,w,h));
  }
  const tex=new THREE.CanvasTexture(cv);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.flipY=false;
  cache.set(world,tex);
  return tex;
}

/** Concentric bands, an inked playfield border ring and a plaza halo, painted under the routes. */
export function paintArenaRings(g, { world, R, px, scale, plaza }) {
  const P = GROUND_PALETTE[world], ring = (radius, width, rgba) => { g.strokeStyle = rgba; g.lineWidth = width * scale; g.beginPath(); g.arc(px(0), px(0), radius * scale, 0, TAU); g.stroke(); };
  const first = plaza + 1.1, band = 3.3, outer = R - 2.2;
  for (let k = 0, r0 = first; r0 + band * 0.5 < outer; k++, r0 += band) ring(r0 + band / 2, band, `rgba(${k % 2 ? P.light : P.dark},${world === 3 ? 0.22 : 0.15})`);
  ring(outer, 1.5, `rgba(${P.light},0.45)`);
  ring(outer - 0.95, 0.14, `rgba(${P.dark},0.55)`);
  ring(outer + 0.95, 0.14, `rgba(${P.dark},0.55)`);
  ring(plaza + 0.55, 1.1, `rgba(${P.accent},${world === 3 ? 0.35 : 0.3})`);
}

/** A scalloped grass/drift/ash frill (unit radius) with lighter blade tips: sits at the feet of props instead of a flat disc. */
export function frillGeometry(blades = 21) {
  const P = [0, 0, 0], C = [0.78, 0.78, 0.78], I = [];
  for (let k = 0; k < blades * 2; k++) {
    const a = (k / (blades * 2)) * TAU, tip = k % 2 === 0, rad = tip ? 1 : 0.8;
    P.push(Math.cos(a) * rad, tip ? 0.006 : 0, Math.sin(a) * rad); const l = tip ? 1.28 : 0.95; C.push(l, l, l);
  }
  for (let k = 0; k < blades * 2; k++) I.push(0, 1 + ((k + 1) % (blades * 2)), 1 + k);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(I);
  return geo;
}
