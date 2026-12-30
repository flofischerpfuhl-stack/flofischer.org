/**
 * Two rows of sockets on a convoy. The first three are live outriders.
 * A part behind one acts as its battery. Spare parts and cargo only last
 * for the current route. Leave the workshop closed to keep fighting.
 */
export const BOTS = {
  dart:   { name:'Needle', color:'#68e2ff', help:'Shoots the nearest lock, case or enemy in its lane.', delay:.44 },
  rocket: { name:'Comet', color:'#ff996c', help:'Bursts over a pack and hits up to six machines.', delay:2.46 },
  ice:    { name:'Snowcap', color:'#bfacff', help:'Stops the leader and freezes nearby machines.', delay:2.9 },
  guard:  { name:'Sentry', color:'#9bed9a', help:'Catches flying foam. A clean catch charges Boost.', delay:1.75 },
};
// The front sockets form a row. A centre gun can bridge two different
// combinations. A matching pair is a merge opportunity instead.
const links={
  dart:{
    rocket:{name:'Spall',help:'Needles hit a second target behind the first.',color:'#ffad72'},
    ice:{name:'Splinter',help:'Needles deal double damage to frozen targets.',color:'#a9e3ff'},
    guard:{name:'Dynamo',help:'Every Needle hit charges Boost.',color:'#8ffab6'},
  },
  rocket:{
    ice:{name:'Hailstorm',help:'Comet blasts freeze their entire impact area.',color:'#c7aaff'},
    guard:{name:'Return fire',help:'A catch reloads the neighbouring Comet.',color:'#ffd970'},
  },
  ice:{
    guard:{name:'Ice wall',help:'Each catch also grants armour.',color:'#7bfff5'},
  },
};
const CHIPS=Object.keys(BOTS);
export const MAX_RANK=4;

export function wingPosition(s,col) {
  // Compress the rack near a verge so the three mounts remain distinct.
  const k=Math.max(.48,Math.min(1,(2.86-Math.abs(s.px))/1.12));
  const half=1.12*k;
  const centre=Math.max(-2.78+half,Math.min(2.78-half,s.px));
  return centre+(col-1)*half;
}

export class Workshop {
  constructor(level) {
    this.level=level;
    this.rack=Array(6).fill(null);
    this.row=[0,0,0];
    this.selected=-1;this.open=false;
    this.merged=0;this.spent=0;this.built=0;this.moves=0;
    this.crates=0;this.history=[];this.note='';
    this.fired=[-10,-10,-10];
    this.newParts=false;this.ready=false;
  }
  starter() {
    if(this.ready)return;
    const type=['dart','rocket','dart','ice'][this.level%4];
    this.rack[3]={type,rank:1};
    this.rack[5]={type,rank:1};
    this.newParts=true;
    this.ready=true;
    this.note='Two matching parts. Move one onto the other to merge them.';
  }
  show(s) {
    if(s.result)return;
    s.cancelInput();
    this.open=true;this.selected=-1;this.newParts=false;
    this.note=!this.ready?'Pass the first gate to get two free parts.':
      this.moves?'Move a part or buy a new one with cargo.':'Merge the matching pair. Put it in the front row to fire.';
  }
  close(s) {
    if (s.convoy.outpost) s.convoy.outpost.open=false;
    this.open=false;this.selected=-1;this.history.length=0;
    s.cancelInput();
    if(this.ready&&!this.rack[0]&&!this.rack[1]&&!this.rack[2])
      s.convoy.message(s,'Move a part to the front row to deploy it', '#ffe29c',2);
  }
  get next() {
    // Deliver pairs. Reserve the fourth type for the roads with spitters.
    const options=this.foam?4:3;
    return CHIPS[(Math.floor(this.crates/2)+this.level)%options];
  }
  remember(s) {
    this.history.push({
      rack:this.rack.slice(),merged:this.merged,spent:this.spent,
      built:this.built,moves:this.moves,crates:this.crates,cargo:s.convoy.cargo,
    });
    if(this.history.length>24)this.history.shift();
    this.moves++;
  }
  undo(s) {
    if(!this.open||!this.history.length)return false;
    const {cargo,...prev}=this.history.pop();
    Object.assign(this,prev);
    this.selected=-1;s.convoy.cargo=cargo;
    this.note='Last change undone.';
    s.sound.play('click');
    return true;
  }
  buy(s) {
    const rack=this.rack;
    if(!this.open||!this.ready||s.convoy.cargo<2)return false;
    const at=this.selected!==-1&&!rack[this.selected]?this.selected:rack.indexOf(null);
    if(at<0){this.note='Merge a pair or recycle a part to free a socket.';return false;}
    this.remember(s);
    const type=this.next;
    this.crates++;this.spent+=2;s.convoy.cargo-=2;
    this.rack[at]={type,rank:1};this.built++;
    this.selected=-1;
    this.note=BOTS[type].help;
    s.sound.play('coin');
    return true;
  }
  recycle(s) {
    const part=this.rack[this.selected];
    if(!this.open||!part)return false;
    this.remember(s);
    this.rack[this.selected]=null;
    const salvage=2**(part.rank-1);
    s.convoy.cargo+=salvage;this.selected=-1;
    this.note='Recycled '+BOTS[part.type].name+' for '+salvage+' cargo.';
    s.sound.play('coin');
    return true;
  }
  select(s,at) {
    if(!this.open||!this.ready||!Number.isInteger(at)||at<0||at>=6)return false;
    const from=this.selected,other=this.rack[at],part=this.rack[from];
    if(from<0||from===at||!part){
      this.selected=from===at?-1:at;
      this.note=this.selected<0?'Pick any part to see its ability.':other?BOTS[other.type].help:
        at<3?'An outrider here fires into this lane.':'Use this socket as a battery for the outrider above it.';
      s.sound.play('click');
      return true;
    }
    this.remember(s);
    if(part.type===other?.type && part.rank===other.rank && part.rank<MAX_RANK){
      const combined={type:part.type,rank:part.rank+1};
      this.rack[at]=combined;this.rack[from]=null;
      this.selected=-1;this.merged++;
      this.note=BOTS[part.type].name+' reached rank '+combined.rank+'. '+(at<3?'Ready to deploy.':'Move it up front to fire.');
      s.sound.play('upgrade');
    }else{
      this.rack[from]=other;this.rack[at]=part;
      this.selected=-1;
      this.note=BOTS[part.type].name+(at<3?' is on the firing line.':' boosts the socket above it by '+(25*part.rank)+'%.');
      s.sound.play('click');
    }
    return true;
  }
  link(i) {
    if(i<0||i>1)return;
    const a=this.rack[i]?.type,b=this.rack[i+1]?.type;
    return links[a]?.[b] || links[b]?.[a];
  }
  beside(i,type) {
    return (i>0&&this.rack[i-1]?.type===type) || (i<2&&this.rack[i+1]?.type===type);
  }
  ricochet(s,target,power) {
    let next=null,nearest=5;
    for(const e of s.ents) {
      if(e===target||!e.alive||e.kind!=='enemy')continue;
      const d=e.d-target.d;
      if(d<0||d>=nearest||Math.abs(e.x-target.x)>1.3)continue;
      next=e;nearest=d;
    }
    if(!next)return;
    s.convoy.bolt(s,target,next,links.dart.rocket.color,.067);
    s.hit(next,{dmg:power*.68,heft:1});
  }
  // Inspect three lanes only when a gun is ready. Attacks use the game's
  // real damage, freeze, weak-point and salvage paths, including boss rules.
  update(s,dt) {
    if(!this.ready||this.open||s.n<1)return;
    const rig=s.convoy;
    for(let i=0;i<3;i++){
      const part=this.rack[i];
      if(!part)continue;
      this.row[i]-=dt*(1+.25*(this.rack[i+3]?.rank||0));
      if(this.row[i]>0)continue;
      const x=wingPosition(s,i),d=s.pos+1.6;
      const {rank,type}=part,bot=BOTS[type];
      let target=null,nearest=Infinity;
      const shield=type==='guard';
      for(const e of shield?s.goo:s.ents) {
        if(!e.alive)continue;
        if(!shield&&e.kind!=='enemy'&&!(type==='dart'&&(e.kind==='cage'||e.kind==='crate'||(e.kind==='freight'&&e.cost))))continue;
        const z=e.d-s.pos;
        if(z<=.45||z>(shield?14:type==='ice'?13:24))continue;
        const across=Math.abs(e.x-x);
        if(across>(shield?1.6+rank*.45:type==='dart'?(e.r||.48)+.48:1.4+.22*rank))continue;
        const cost=z+across*1.72;
        if(cost<nearest){nearest=cost;target=e;}
      }
      this.row[i]=target?bot.delay/(1+.24*(rank-1)):.14;
      if(!target)continue;
      const power=Math.max(.8,rig.dps(s)*.022)*[0,1,1.64,2.4,3.8][rank];
      this.fired[i]=s.t;
      rig.bolt(s,{x,d,mount:i},target,bot.color,.052+.017*rank);
      if(shield){
        target.alive=false;rig.energize(8*rank);
        if(this.beside(i,'ice'))rig.armor++;
        if(i>0&&this.rack[i-1]?.type==='rocket')this.row[i-1]=0;
        if(i<2&&this.rack[i+1]?.type==='rocket')this.row[i+1]=0;
        s.spray(target.x,target.d,target.h,bot.color,8,2);
        continue;
      }
      if(type==='dart'){
        const shatter=target.frozen>0&&this.beside(i,'ice');
        s.hit(target,{dmg:power*(shatter?2:1),heft:rank});
        if(this.beside(i,'guard'))rig.energize(1+rank);
        if(this.beside(i,'rocket'))this.ricochet(s,target,power);
        continue;
      }
      const cold=type==='ice',frost=cold||this.beside(i,'ice'),radius=1.48+rank*.33;
      const cx=target.x,cd=target.d;
      s.spray(cx,cd,.8,frost&&!cold?links.rocket.ice.color:bot.color,8,2.3);
      let count=0;
      for(let j=-1;j<s.ents.length&&count<6;j++){
        const e=j===-1?target:s.ents[j];
        if(!e.alive||e.kind!=='enemy'||(e===target&&j>=0))continue;
        if((e.x-cx)**2+(e.d-cd)**2>(radius+e.r)**2)continue;
        if(frost)e.frozen=Math.max(e.frozen,e.type==='boss'?.15:.59+.21*rank);
        s.hit(e,{dmg:power*(cold?.72:1.85),heft:rank});
        count++;
      }
    }
  }
}
