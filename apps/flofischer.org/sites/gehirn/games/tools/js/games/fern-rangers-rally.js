/**
 * Four short score attacks with a shooting gallery at the end of the road.
 * Every latch is a real target in the bullet grid. Its number is damage left,
 * independent of the current squad, so gate and workshop choices matter.
 */
const chapters=[
  ['Mint express','zorbling','FD','SI','VR','DR','fuse',1],
  ['Sunken mint','klonk','SV','FR','ID','DA','convoy',1.22],
  ['Frost treasury','zipper','VI','DF','AR','MD','split',1.44],
  ['Royal reserve','shield','AD','VS','DR','IV','raid',1.72],
];

export const RALLY = {
  title:'Vault run',label:'Score attack',
  index:world=>Math.min(3,world)*11,
  record:(profile,world)=>profile.game('fern-rangers').rallies?.[world],
  result(s) {return s.rally.complete?'All vaults open!':s.rally.banked?'Score secured':'Run ended';},
  saved(profile,s,score) {
    const records=profile.game('fern-rangers').rallies ??= {};
    const before=records[s.world]?.score || 0;
    if(score>before) {
      records[s.world]={score,vaults:s.rally.opened,squad:s.n};
      profile.save();
    }
    return Math.max(before,score);
  },
  help:{
    goal:'Build the strongest crew on the way to the vaults. Move sideways to shoot the glowing locks before the timer runs out.',
    touch:[{g:'stick',b:'Steer',t:'drag sideways to aim. The crew shoots automatically.'},
      {g:'tap',b:'Focus',t:'narrows the stream of projectiles. Lead moving targets.'},
      {g:'tap',b:'Boost',t:'doubles damage while the yellow meter drains.'}],
    keys:[{k:['A','D'],b:'Steer',t:'or arrows, mouse and drag'},{k:['Q','E'],b:'Focus and Boost',t:'narrow your fire or double damage'},
      {k:['C'],b:'Workshop',t:'merge matching parts and deploy them in the front row.'},
      {k:['1','2'],b:'After a vault',t:'keep the score or try the next multiplier.'}],
    rules:[
      {g:'goal',t:'Shoot red gates until the numbers turn blue. Each gate also adds a module to the truck.'},
      {g:'spark',t:'Crack every glowing lock on the door. The yellow trail shows where a moving lock is going.'},
      {g:'goal',t:'Secure your points after any door. A timeout loses the multiplier. Each island has its own record.'},
    ],
  },
};

// HP of one lock, time, number of locks, sideways speed, reward.
export const DOORS = [
  [ 110,4.8,1,0,2],
  [ 290,4.6,1,1.3,3],
  [ 410,4.6,2,1.4,5],
  [1550,4.2,1,2.1,8],
  [1150,5.1,2,2.2,12],
  [1380,5.9,3,1.8,18],
  [2650,5.3,2,2.6,26],
  [3250,6.4,3,2.4,40],
];

function route([name,foe,a,b,c,d,leg,scale],world) {
  const events=[];
  function gates(distance,pair,left,right) {
    const lanes=[left,right].map(([op,v,per],i)=>({op,v,per,x0:i?0:-3,x1:i?3:0,module:pair[i]}));
    events.push({t:'gate',d:distance,gates:lanes});
  }
  function crowd(distance,kind,n,cols,hp) {
    events.push({t:'wave',kind,d:distance,n,x0:-2.3,x1:2.3,cols,hp,speed:.86,gap:1.04});
  }
  gates(24,a,['add',-6,.64],['add',5,4]);
  crowd(42,'zorbling',20,5,.88);
  events.push({t:'crate',d:55,x:world%2?1.35:-1.35,hp:18,weapon:2});
  gates(72,b,['mul',2],['add',-10,.81]);
  const stop={type:leg,d:73,index:0,length:38,side:world%2?-1:1};
  if(leg==='fuse'||leg==='split') {
    stop.wave=1;
    crowd(100,'zorbling',42,7,1.32);
  } else crowd(103,'zorbling',20,5,1.4);
  gates(121,c,['rate',-25,2.4],['add',16,2.1]);
  crowd(138,foe,20,5,world===3?.67:1.62);
  events.push({t:'crate',d:154,x:world%2?-1.35:1.35,hp:120,weapon:3});
  events.push({t:'cage',d:154,x:world%2?1.35:-1.35,hp:110,v:28});
  gates(175,d,['add',-15,.72],['mul',2]);
  return {world,name,scale,events,stops:[stop],length:205,speed:6.65+.25*world,
    hint:'Shoot red gates into the blue. Bring the biggest crew to the vaults.',
    start:{soldiers:8,weapon:1,grenades:1},range:34,stars:[2,5],rally:true};
}
export const RUNS=chapters.map(route);

export class Rally {
  constructor() {
    this.opened=0;
    this.phase='run';
    this.locks=[];
    this.clock=0;
    this.base=0;
  }
  get door(){return DOORS[this.opened];}
  get multiplier(){return this.opened ? DOORS[this.opened-1][4] : 1;}
  get preview(){return this.base*this.multiplier;}
  hp(s){return Math.ceil(this.door[0]*s.L.scale);}
  // Each lock has a private section of rail. The two outside locks never
  // cross over one another or overlap on small screens.
  lane(i,at=this.elapsed) {
    const [, ,n,speed]=this.door;
    const pitch=n===3?1.68:n===2?2.54:0;
    const stride=n===3?.22:n===2?.55:1.77;
    const middle=(i-(n-1)*.5)*pitch;
    return speed?middle+stride*Math.sin(at*speed+i*1.35+this.opened):middle;
  }
  begin(s) {
    const [,time,n]=this.door;
    this.phase='fire';
    this.clock=time;
    this.elapsed=0;
    this.locks.length=0;
    const hp=this.hp(s);
    for(let i=0;i<n;i++) {
      const t=s.convoy.target(s,null,'latch',this.lane(i),s.goal,1,n===3?.54:.64);
      t.powered=true;
      t.hp=t.maxHp=hp;
      this.locks.push(t);
    }
    s.convoy.notice=null;
    s.sound.play('pin');
    s.shots.n=0;
  }
  update(s,dt) {
    if(this.phase==='run') {
      if(s.pos<s.goal-10) return;
      this.base=Math.round(s.score+s.n*15+s.convoy.cargo*90);
      s.pos=s.goal-10;
      s.speed=0;
      this.begin(s);
      return;
    }
    if(this.phase!=='fire')return;
    if(this.locks.every(t=>!t.alive)) {
      this.opened++;
      s.shots.n=0;
      s.goodFlash=1;
      s.convoy.energize(32);
      s.sound.play('upgrade');
      if(this.opened===DOORS.length) { this.complete=true; this.finish(s,true);return; }
      this.phase='offer';
      s.cancelInput();
      return;
    }
    this.clock=Math.max(0,this.clock-dt);
    this.elapsed+=dt;
    if(this.clock===0){this.finish(s,false);return;}
    for(let i=0;i<this.locks.length;i++)this.locks[i].x=this.lane(i);
  }
  choose(s,bank) {
    if(this.phase!=='offer'||s.result)return;
    s.cancelInput();
    if(bank)this.finish(s,true);
    else this.begin(s);
  }
  finish(s,bank) {
    if(s.result)return;
    this.phase='done';
    this.banked=bank;
    s.score=bank?this.preview:this.base;
    const reason=this.opened+'/'+DOORS.length+' doors · '+(bank?this.base+' × '+this.multiplier:'Time up. Base score kept.')+' · '+s.n+' Rangers';
    s.result={won:bank,stars:!bank?0:this.complete?3:this.opened>=4?2:1,score:s.score,reason,stats:{}};
    if(bank) s.spray(0,s.pos+6,3,'#ffec69',76,5);
    else s.shake=.8;
  }
}
