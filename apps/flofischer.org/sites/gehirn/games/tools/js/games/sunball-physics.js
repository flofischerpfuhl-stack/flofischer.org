import { SIDE, END, BALL, PLAYER } from './sunball-courts.js';

export const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
export const TICK=1/120;
export const PULSE=3.8;
export function direction(x,y,towards=-1) {
  const d=Math.hypot(x,y);
  return d<.00001 ? {x:0,y:towards} : {x:x/d,y:y/d};
}

/** Predictable moving cushions and goals. State for the dotted aiming
 * line is independent of the live field, but uses the same integrator. */
export class SunField {
  constructor(court){
    this.net=court.net;
    this.posts=[];this.zones=[];this.portals=[];
    this.sun=[];this.bells=[];
    this.marks=court.obstacles.map(o=>{
      const part={...o,x0:o.x,y0:o.y,vx:0,vy:0,heat:0};
      if(o.kind==='post')this.posts.push(part);
      else if(o.kind==='portal')this.portals.push(part);
      else if(o.kind==='sun')this.sun.push(part);
      else if(o.kind==='bell')this.bells.push(part);
      else this.zones.push(part);
      return part;
    });
    this.update(0,0);
  }
  goal(team){return this.centre*team;}
  update(t,dt){
    const net=this.net;
    this.centre=net.travel*Math.sin(t*net.rate);
    for(const o of this.posts)if(o.rate){
      const theta=t*o.rate+o.phase;
      const d=Math.sin(theta),v=Math.cos(theta)*o.rate;
      o.x=o.x0+o.dx*d;o.y=o.y0+o.dy*d;
      o.vx=o.dx*v;o.vy=o.dy*v;
    }
    for(const o of this.bells) {
      const elapsed=(t+o.phase)%PULSE;
      o.heat=clamp(1-(PULSE-elapsed)/1.21,0,1);
      o.fired=elapsed<dt && t>dt;
      o.after=Math.max(0,1-elapsed/.44);
    }
  }
}

export function ice(p,field){
  for(const z of field.zones)if(z.kind==='ice'&&dist2(p,z)<z.r*z.r)return true;
  return false;
}

export function confine(p,field){
  for(const post of field.posts){
    const r=PLAYER+post.r,dx=p.x-post.x,dy=p.y-post.y;
    if(dx*dx+dy*dy>=r*r)continue;
    const n=direction(dx,dy,p.team);
    p.x=post.x+n.x*r;p.y=post.y+n.y*r;
    const k=Math.min(0,(p.vx-post.vx)*n.x+(p.vy-post.vy)*n.y);
    p.vx-=k*n.x;p.vy-=k*n.y;
  }
  p.x=clamp(p.x,PLAYER-SIDE,SIDE-PLAYER);
  p.y=clamp(p.y,PLAYER-END,END-PLAYER);
}

export function looseBall(){
  return {x:0,y:0,vx:0,vy:0,h:BALL,vh:0,spin:0,warp:0,banks:0,age:10,
    from:null,relay:null,power:null,pass:false,pierced:null,boosted:false};
}

function wall(b,nx,ny,vx=0,vy=0) {
  const approach=(b.vx-vx)*nx+(b.vy-vy)*ny;
  if(approach>=0)return;
  // A moving cushion transfers its normal velocity. A tidal strike
  // gains speed on its first bank. Cap energy for narrow pinches.
  const k=b.power==='tide'&&!b.banks?2.16:1.88;
  b.vx-=nx*k*approach;b.vy-=ny*k*approach;
  b.vh=Math.max(b.vh,Math.min(2,-approach*.16));
  b.banks++;
}

/** One substep. Ball centres cross the goal line. Both posts cost a
 * radius, which prevents scoring through the outside edge of the net.
 * Return the scoring team (+1 mint, -1 orange) or zero. */
export function advanceBall(b,f,dt) {
  b.age+=dt;
  b.warp=Math.max(0,b.warp-dt);
  let onIce=false;
  for(const z of f.zones){
    if(dist2(z,b)>z.r*z.r)continue;
    if(z.kind==='ice')onIce=true;
    else {b.vx+=z.dx*23*dt;b.vy+=z.dy*23*dt;}
  }
  for(const z of f.bells)if(z.fired&&dist2(z,b)<z.r*z.r){
    const n=direction(b.x-z.x,b.y-z.y);
    b.vx+=n.x*13;b.vy+=n.y*13;b.vh=3.2;
  }
  const v=Math.hypot(b.vx,b.vy);
  if(v>.0001){
    const next=Math.min(26,Math.max(0,v-(onIce?.1:1.75+v*.085)*dt));
    b.vx*=next/v;b.vy*=next/v;
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  b.vh-=19*dt;b.h+=b.vh*dt;
  if(b.h<=BALL){b.h=BALL;b.vh=b.vh<-.7?-b.vh*.38:0;}
  b.spin+=Math.min(26,v)*dt/BALL;
  for(const p of f.posts){
    const dx=b.x-p.x,dy=b.y-p.y,r=BALL+p.r;
    if(dx*dx+dy*dy>=r*r)continue;
    const n=direction(dx,dy);
    b.x=p.x+n.x*r;b.y=p.y+n.y*r;
    wall(b,n.x,n.y,p.vx,p.vy);
  }
  if(!b.warp&&f.portals.length===2){
    for(let i=0;i<2;i++){
      const p=f.portals[i];
      if(dist2(b,p)>p.r*p.r)continue;
      const dest=f.portals[1-i];
      b.x=dest.x+(b.x-p.x);b.y=dest.y+(b.y-p.y);
      b.warp=.32;b.vh=Math.max(1.7,b.vh);
      break;
    }
  }
  if(Math.abs(b.x)>SIDE-BALL){
    const side=Math.sign(b.x);
    b.x=side*(SIDE-BALL);wall(b,-side,0);
  }
  if(Math.abs(b.y)>=END-BALL){
    const team=b.y<0?1:-1;
    if(Math.abs(b.x-f.goal(team))<f.net.width/2-BALL){
      if(Math.abs(b.y)>=END)return team;
    }else{
      b.y=-team*(END-BALL);wall(b,0,team);
    }
  }
  return 0;
}
