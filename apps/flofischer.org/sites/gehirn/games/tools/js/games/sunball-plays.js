import { SIDE, END, PLAYER } from './sunball-courts.js';
import { dist2, direction, clamp } from './sunball-physics.js';

// How far a straight shot would miss the centre of a moving defender.
// Prediction is short. A late change of direction can still block a shot.
function gap(p,x,y,q) {
  const dx=x-p.x,dy=y-p.y;
  const t=clamp(((q.x-p.x)*dx+(q.y-p.y)*dy)/(dx*dx+dy*dy||1),0,1);
  const ahead=Math.min(.23,t*Math.hypot(dx,dy)/14);
  return Math.hypot(p.x+dx*t-q.x-q.vx*ahead,p.y+dy*t-q.y-q.vy*ahead);
}

export function shotLine(g,p) {
  const net=g.field.net,y=-END*p.team;
  const lead=Math.min(.62,Math.abs(y-p.y)/16);
  const centre=p.team*net.travel*Math.sin((g.clock+lead)*net.rate);
  // Open corners are useful even on a tap. For an intentional bank or a
  // late crosswind, override this direction by dragging the shot button.
  let line;
  for(const a of [0,-.78,.78,-.44,.44]){
    const x=centre+a*(net.width*.5-.48);
    let room=1.42-.15*Math.abs(a);
    for(const o of g.field.posts)room=Math.min(room,gap(p,x,y,o)-o.r-.38);
    for(const q of g.players)if(q.team!==p.team&&q.stun<=0)room=Math.min(room,gap(p,x,y,q)-.99);
    const value=room-.018*Math.abs(x-p.x);
    if(!line||value>line.value)line={...direction(x-p.x,y-p.y,-p.team),value};
  }
  return line;
}

export function receiver(g,p) {
  let best=null,high=-Infinity;
  for(const q of g.players){
    if(q.team!==p.team||q===p||q.stun>.35)continue;
    const dx=Math.abs(p.x-q.x),attack=p.team*(p.y-q.y);
    let worth=(q.role==='keeper'?-7:0)+attack*.6+dx*.5;
    for(const o of g.field.posts)if(gap(p,q.x,q.y,o)<o.r+.38)worth-=4;
    for(const e of g.players)if(e.team!==p.team&&gap(p,q.x,q.y,e)<.87)worth-=2;
    if(worth>high){high=worth;best=q;}
  }
  return best;
}

function steer(p,x,y,field) {
  const dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy);
  if(len<.08)return {x:0,y:0};
  let vx=dx/len,vy=dy/len;
  for(const post of field.posts){
    const rx=post.x-p.x,ry=post.y-p.y,r=post.r+PLAYER+.12;
    const along=rx*vx+ry*vy,across=rx*vy-ry*vx;
    if(along<0||along>Math.min(len,2.1)||Math.abs(across)>r)continue;
    const normal=direction(-rx,-ry);
    const side=across>0?1:-1;
    const push=Math.max(.2,1.3*(r-Math.hypot(rx,ry)+.32));
    vx=side*normal.y+push*normal.x;
    vy=-side*normal.x+push*normal.y;
  }
  const speed=Math.min(1,len*1.6)/(Math.hypot(vx,vy)||1);
  return {x:vx*speed,y:vy*speed};
}

function nearestForward(g,p) {
  for(const q of g.players){
    if(q===p||q.team!==p.team||q.role==='keeper'||q.stun>0)continue;
    if(dist2(q,g.ball)<dist2(p,g.ball)*.89)return false;
  }
  return true;
}

/** Decisions are held between reaction ticks. Opponents have no access
 * to held buttons, future inputs or the path shown by the aiming guide. */
export function tactics(g,p) {
  const f=g.field, ball=g.ball, side=p.team, home=f.goal(-side);
  const keeper=p.role==='keeper',wing=p.role==='wing',friend=side===1;
  const attack=(END+p.y*side),enemyGoal=f.goal(side);
  const ally=receiver(g,p);
  let x=ball.x,y=ball.y,pass=null,shoot=null,dash=false;
  if(g.owner===p){
    const lane=shotLine(g,p);
    const passing=friend&&(keeper||g.call>0||!p.canFinish);
    if(passing){
      if(g.held>.28)pass=g.captain;
    }else if(keeper&&ally){
      if(g.held>.39)pass=ally;
    }else{
      const pressed=g.players.some(q=>q.team!==side&&dist2(p,q)<3.15);
      const short=attack<4.8;
      if(g.held>.29&&(short||pressed||attack<10&&lane.value>.06||g.held>2)){
        if(ally&&ally.role!=='keeper'&&!short&&lane.value<-.22&&
            side*(p.y-ally.y)>.68&&g.held>.39)pass=ally;
        else shoot=lane;
      }
    }
    const route=p.x>0?1:-1;
    x=clamp(enemyGoal+route*(lane.value<-.31?3.9:1.75),-4.9,4.9);
    y=-side*(END-2.65);
    if(keeper&&ally){x=ally.x;y=ally.y;}
  }else if(keeper){
    // Commit to interceptions instead of tracking a striker perfectly.
    const threat=ball.y*side>END-3.85;
    y=side*(END-(g.owner&&threat?2.08:1.21));
    if(threat&&(!g.owner||g.owner.team!==side)){
      x=clamp(ball.x,home-2.55,home+2.55);
      if(!g.owner&&Math.abs(ball.x-home)<3.6)y=ball.y;
    }else x=home+clamp((ball.x-home)*.33,-1.34,1.34);
    dash=threat&&g.owner?.team===-side&&dist2(p,ball)<3.2;
  }else if(!g.owner&&ball.relay===p){
    x=ball.x+ball.vx*.085;y=ball.y+ball.vy*.085;
  }else if(g.owner?.team===side||!nearestForward(g,p)){
    x=(ball.x>.3?-1:ball.x<-.3?1:wing?-1:1)*3.95;
    y=side*clamp(ball.y*side+(g.owner?.team===side?-3.8:1.1),-6.1,5.25);
  }else{
    x+=ball.vx*.088;y+=ball.vy*.088;
    dash=g.owner?.team===-side&&dist2(p,g.owner)<6.4&&dist2(p,g.owner)>1.1;
  }
  x=clamp(x,-SIDE+PLAYER,SIDE-PLAYER);y=clamp(y,-END+PLAYER,END-PLAYER);
  const aim=steer(p,x,y,f);
  return {x:aim.x,y:aim.y,pass,shoot,dash};
}
