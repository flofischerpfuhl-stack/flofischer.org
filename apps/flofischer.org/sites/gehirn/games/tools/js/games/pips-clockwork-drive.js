import { WIDTH, STONES, clockStep, clockRoute, mechanism, placed } from './pips-clockwork.js';

export const X0=76, DX=52, START=84, SOCKET=494;
export const colX=x => X0+x*DX;
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=k=>k*k*(3-2*k);

/**
 * A turn is a sequence of mechanical clicks. Keep position and roll in board
 * coordinates, including the depth of a hop between crossing tracks. No game
 * clock advances during the instructions, and undo also works mid-drop.
 */
export class ClockDrive {
  constructor(plan) {
    this.b=mechanism(plan);
    this.par=plan.par;
    this.dy=(SOCKET-START)/this.b.rows;
    for(const tile of this.b.tiles){
      tile.x=colX(tile.at%WIDTH);
      tile.y=START+Math.floor(tile.at/WIDTH)*this.dy;
    }
    this.stones=plan.start.map((_,i)=>({color:STONES[i]}));
    this.reset(this.b.initial);
    this.hot=-1;
    this.lit=-1;
  }
  reset(state) {
    this.state=this.frame=this.before=state;
    this.film=null;
    this.pendingKey=null;
    this.lit=-1;
    this.elapsed=this.idle=0;this.k=1;
    this.position();
  }
  get count() {
    let n=0;
    for(const cell of this.frame.at)if(cell>=this.b.size)n++;
    return n;
  }
  y(at) {return START+Math.floor(at/WIDTH)*this.dy;}
  keyAt(x,y) {
    const col=Math.round((x-X0)/DX),row=Math.floor((y-START+this.dy*.38)/this.dy);
    if(col<0||col>=WIDTH||row<0||row>=this.b.rows)return -1;
    return this.b.tiles[row*WIDTH+col].key??-1;
  }
  turn(s,key) {
    if(!this.b.keys.includes(key)||s.result||s.pending)return false;
    if(this.film) {
      this.pendingKey=key;
      return true;
    }
    this.film=[];
    this.next=clockStep(this.b,this.state,key,this.film);
    this.elapsed=0;this.step=0;this.k=0;
    this.before=this.state;this.frame=this.film[0];
    this.pendingKey=null;
    this.lit=key;
    s.past.push(this.state);
    s.pulled++;s.hintControl=-1;
    this.idle=0;
    s.sound.play('pin');
    return true;
  }
  hint() {
    if(this.film)return 'Wait for the stones to settle before looking up a move.';
    const way=clockRoute(this.b,this.state);
    if(!way)return 'These tracks cannot reach every socket any more. Undo a turn.';
    if(way.budget||!way.steps.length)return 'Read each chute backwards from its matching socket.';
    return 'Turn handle '+way.steps[0]+' next. The shortest route from here takes '+way.steps.length+(way.steps.length===1?' turn.':' turns.');
  }
  update(s,dt) {
    if(!this.film) {this.idle+=dt;return;}
    this.elapsed+=dt;
    const interval=this.step===0?.146:Math.max(.09,.154-.013*this.step);
    this.k=Math.min(1,this.elapsed/interval);
    this.position();
    if(this.k<1)return;
    const f=this.frame;
    if(f.flip)s.sound.play('click');
    if(f.fault){
      s.burst(this.stones[f.fault.i].x,this.stones[f.fault.i].y,['#f6725e','#ffdc7e'],15,94);
      s.shake=.2;
      s.pending={lose:true,reason:f.fault.reason,t:.35};
      this.film=null;
      return;
    }
    for(let i=0;i<f.at.length;i++) if(f.at[i]>=this.b.size&&this.before.at[i]<this.b.size){
      const o=this.stones[i];
      s.burst(o.x,o.y,[o.color,'#fff6b8'],12,88);
      s.sound.play('coin');
    }
    s.collected=this.count;
    if(++this.step<this.film.length) {
      this.elapsed-=interval;
      this.before=f;
      this.frame=this.film[this.step];
      this.k=0;
      return;
    }
    const key=this.pendingKey;
    this.reset(this.next);
    if(placed(this.b,this.state))s.win();
    else if(s.roll?.running)s.roll.next(s);
    else if(key!=null)this.turn(s,key);
  }
  position() {
    const a=this.before, b=this.frame, t=this.k;
    for(let i=0;i<this.stones.length;i++){
      const o=this.stones[i], p=a.at[i], q=b.at[i];
      const x=colX(p%WIDTH),y=this.y(p),x1=colX(q%WIDTH);
      const tile=this.b.tiles[p];
      o.x=x;o.y=y;o.z=2;o.scale=1;o.roll=0;
      if(p!==q) {
        const warp=tile.kind==='warp';
        if(warp){
          // The tube has a separate mouth on each side.
          o.scale=Math.min(1,Math.abs(.5-t)*3);
          if(t>.5)o.x=x1;
        }else {
          o.x=mix(x,x1,smooth(t));
          o.roll=(o.x-x)/14;
          if(x1!==x)o.z+=(x1>x?17:4)*Math.sin(Math.PI*t);
        }
        o.y=mix(y,this.y(q),t*t);
      }
      if(b.fault?.i===i) {
        o.x+=b.fault.dir*34*smooth(t);o.y+=30*t*t;
        o.scale=1-t*.27;
      }
    }
  }
}
