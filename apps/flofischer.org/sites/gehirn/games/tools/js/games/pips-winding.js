/**
 * An optional punch card for a whole chain of turns. Planning never asks the
 * hint solver or changes a latch. A repeat copies the last 2, 3 or 4 actual
 * handle turns, even if they came from an earlier repeat. The drive still
 * executes the usual clock steps, so trips and faults happen when expected.
 */
export const NOTCHES=12;
export const ECHO='bcd';
export const echoSize=token=>ECHO.indexOf(token)+2;

// Smallest card that seats every stone, independently of shortest travel.
// A compact solution can deliberately take a longer physical route.
export const CARD_PAR=Object.freeze([
  2,2,3,4,4,5,5,5,5,6,6,
  2,3,4,6,5,4,5,6,6,7,5,
  2,6,7,2,4,5,6,5,6,8,6,
  5,6,7,6,8,7,10,7,6,8,11,
]);

export function unroll(code,keys) {
  if(typeof code!=='string'||code.length>NOTCHES)return null;
  let turns='',owners='';
  for(let i=0;i<code.length;i++) {
    const mark=code[i];
    let row=mark;
    if(ECHO.includes(mark)){
      const n=echoSize(mark);
      if(turns.length<n)return null;
      row=turns.slice(-n);
    }else if(!'1234'.includes(mark)||!keys.includes(+mark-1))return null;
    turns+=row;
    owners+=String.fromCharCode(65+i).repeat(row.length);
  }
  return {turns,owners};
}

export class Winding {
  constructor(clock,index,best) {
    this.keys=clock.b.keys;
    this.target=CARD_PAR[index];
    this.mode='closed';
    this.best=best?.length===this.target && unroll(best,this.keys)?best:'';
    this.cursor=-1;
    this.load('');
  }
  get active() {return this.mode!=='closed';}
  get running() {return this.mode==='run';}
  get review() {return this.mode==='review';}
  get writing() {return this.mode==='write';}
  get current() {return this.owners.charCodeAt(this.cursor)-65;}
  get gold() {
    return this.running && this.origin===0 && this.cursor===this.turns.length-1 &&
      this.code.length===this.target;
  }
  load(code) {
    const result=unroll(code,this.keys);
    if(!result)return false;
    this.code=code;
    this.turns=result.turns;
    this.owners=result.owners;
    return true;
  }
  toggle(s) {
    if(s.pending||s.result)return false;
    if(this.running) return this.recall(s);
    if(s.clock.film)return false;
    if(this.active) {
      this.mode='closed';this.cursor=-1;
    } else {
      this.mode='write';
      this.origin=s.past.length;
    }
    s.clock.idle=0;s.sound.play('click');
    return true;
  }
  press(s,mark) {
    if(!this.writing||s.pending||s.result)return false;
    const next=mark==='undo'?this.code.slice(0,-1):
      mark==='clear'?'':mark==='best'?this.best:this.code+mark;
    if(next===this.code||!this.load(next))return false;
    s.clock.idle=0;s.sound.play('click');
    return true;
  }
  start(s) {
    if(!this.writing||!this.turns||s.clock.film||s.pending||s.result)return false;
    this.mode='run';this.cursor=-1;
    return this.next(s);
  }
  next(s) {
    if(this.cursor+1===this.turns.length) {
      this.mode='review';
      return false;
    }
    this.cursor++;
    return s.clock.turn(s,+this.turns[this.cursor]-1);
  }
  recall(s) {
    if(!(this.running||this.review)||s.result?.won || this.origin>=s.past.length)return false;
    s.clock.reset(s.past[this.origin]);
    s.past.length=this.origin;
    s.pulled=this.origin;
    this.mode='write';
    this.cursor=-1;
    s.afterRewind();
    return true;
  }
}

/** Centre the working rows between the HUD and the two control rails on
 * a portrait phone. Wider stages keep the card beside the mechanism. */
export function cardFraming(w,h) {
  if ((w>=850&&w/h>=1.15)||(h<=600&&w/h>=1.2))return null;
  const top=59,bottom=163;
  const scale=Math.min(w/336,Math.max(140,h-top-bottom)/510);
  return {scale,offset:(top-bottom)*.5};
}
