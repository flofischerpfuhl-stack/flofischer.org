/**
 * An independent, open-ended run on the currently selected island. Two
 * timed watches lead to a guardian duel. Pick the next threat and its boon
 * together. Fresh patterns accumulate after each visit to the bell tower.
 */
const TAU=2*Math.PI;
const TRAILS='DCLHOWVJFPR';
const GLOW='#ffc477';

export const WATCHES = [
  ['Comet rain','Sidestep falling stars.','ember','+14% damage','power',1],
  ['Lightning','Cross two warning lines.','zap','Two shields','shield',1],
  ['Outriders','Hunt elite pairs.','boots','+20 max HP','heart',2],
  ['Dead ground','Leave your old footprints.','night','Faster dash','dash',1],
  ['Thorn maze','Find a gap in the thorns.','green','Draw a relic','relic',2],
  ['Star wheels','Slip through two spirals.','drones','+30 HP','heal',2],
  ['High tide','Cross three tidal waves.','tide','Full power','gift',1],
  ['Last stand','Escape a double swarm.','armour','Draw a move','kit',2],
  ['Aftershock','Dash past delayed blasts.','frost','+18% damage','surge',2],
  ['Sentries','Sidestep a sniper volley.','blaster','+10 HP per dash','sap',2],
  ['Glass rain','Bait a row of icicles.','ore','Draw a relic','relic',1],
  ['Sun flare','Pass through a sunburst.','light','Two shields','shield',1],
];
const ink=['#acf4f0',GLOW];
function card(i) {
  const [name,threat,icon,reward,boon,risk]=WATCHES[i];
  return {type:'watch',id:i,name,desc:threat+' '+reward+'.',boon,risk,icon,
    tag:risk===2?'DANGER · ×2':'CHALLENGE',color:ink[risk-1]};
}

const readable=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
export const NIGHT = {
  title:'Night watch',
  label:'Endless',
  index:world=>world*11+10,
  record:(profile,world)=>profile.game('momo').nights?.[world],
  result(s) { return s.night.banked?'Safe at dawn':'Watch ended'; },
  saved(profile,s,score) {
    const log=profile.game('momo').nights ??= {};
    const best=log[s.L.world]?.score || 0;
    if (score>best) {
      log[s.L.world]={score,seconds:Math.floor(s.t),waves:s.night.cleared,bosses:s.night.bosses,starter:s.starter};
      profile.save();
    }
    return Math.max(best,score);
  },
};

export class NightWatch {
  constructor(s) {
    this.base=s.L;
    s.L={...s.L, name:'Night watch',rate:s.L.rate.slice(),swarm:s.L.swarm.slice()};
    s.bossDue=false;
    s.hint='Pick a risk after each watch. Defeat a guardian to bank +25%.';
    s.bannerT=0;
    this.bosses=this.cleared=this.risk=this.round=0;
    this.force=1;
    this.memory=[];
    this.sap=0;
    this.current=-1;
    this.start(s);
  }

  get guardian() {return this.round%3===0;}
  get watch() {return this.current===-1?'Moonrise':WATCHES[this.current][0];}
  title(s) {
    return 'WATCH '+this.round+' · '+this.watch.toUpperCase()+(this.guardian?'':'  '+readable(Math.max(0,this.end-s.t)));
  }
  offer(s) {
    const cards=[];
    const rng=()=>Math.floor(s.rand()*WATCHES.length);
    // Always one moderate and one high-stakes option. Do not repeat the
    // current hazard. The final choice becomes a safe exit after a boss.
    for (let k=0;k<3;k++) {
      if (k===2 && this.guardian) {
        cards.push({type:'watch',id:-1,boon:'dawn',name:'Ring the bell',desc:'End the run and bank 25% more points.',icon:'chime',tag:'TAKE HOME',color:'#fce27e'});
        break;
      }
      let i=rng();
      while(i===this.current || cards.some(c=>c.id===i) || (k<2 && WATCHES[i][5]!==k+1)) i=(i+1)%WATCHES.length;
      cards.push(card(i));
    }
    s.trials?.disc.cancel();
    s.choice={cards,reason:'watch',sel:0,t:0};
    s.mouse=s.stick=null;
    s.sound.play('upgrade');
  }
  take(s,c) {
    if(c.boon==='dawn') {
      this.banked=true;
      s.score=Math.round(s.score*1.25);
      this.finish(s);
      return;
    }
    this.current=c.id;
    this.risk=c.risk;
    this.sap=0;
    const t=s.trials;
    switch(c.boon) {
      case 'shield': t.gainWard(2,4);break;
      case 'dash': t.cost=Math.max(1.35,t.cost*.83);t.charges=t.capacity;break;
      case 'heart': s.maxHp+=20;s.hp+=20;break;
      case 'gift': t.energy=100;break;
      case 'power': this.force+=.14;break;
      case 'surge': this.force+=.18;break;
      case 'heal': t.heal(s,30);break;
      case 'sap': this.sap=10;break;
      case 'relic': if (t.relicCount===12) this.force+=.2;else t.pending++;break;
      case 'kit': s.pending++;break;
    }
    this.start(s);
  }
  start(s) {
    this.round++;
    this.started=s.t;
    this.end=s.t+26+Math.min(10,this.bosses*2);
    this.next=s.t+3.4;
    this.beat=0;
    this.waiting=false;
    this.memory.length=0;
    const d=this.round-1;
    const t=s.trials;
    t.bossStep=t.shatter=0;
    t.shards.length=0;
    t.charges=t.capacity;t.refill=0;
    s.iframes=Math.max(1,s.iframes);
    s.swarmT=13;
    s.L.swarm=[Math.max(14,24-d),Math.min(38,9+d)];
    s.L.cap=Math.min(220,74+9*d);
    s.L.dmg=this.base.dmg*(.86+.069*d);
    s.L.hp=this.base.hp*(.8+.085*d+.041*d*d);
    s.L.rate=[1.55+Math.min(4,d*.16),2.6+Math.min(6,d*.24)];
    const work=t.work;
    work.event=null; work.at=s.t+2.6; work.interval=9999;
    // Keep only the next order even on very long runs.
    work.order=TRAILS[(s.L.world*3+this.round*5)%TRAILS.length];
    work.i=0;
    if(this.guardian) {
      this.callKeeper(s);
      s.say('GUARDIAN '+(this.bosses+1),1.75,'#ffc075');
    } else s.say(this.watch.toUpperCase(),1.45,'#bcf7ff');
  }
  callKeeper(s) {
    s.spawnBoss();
    if (!s.boss) return; // A fresh slot may be needed after a very large swarm.
    s.boss.hp=s.boss.maxHp=Math.round(s.boss.hp*(.89+this.bosses*.8+this.bosses**2*.27));
    s.boss.dmg*=1+.08*this.bosses;
  }
  // Defeated enemies are recycled by the pool. Retain the finishing pose
  // separately so fresh spawns cannot become the previous boss.
  defeated(s,b) {
    s.boss={...b};
    this.dawnAt=s.t+(s.L.boss==='drill'?4.7:2.55);
    this.bosses++;
    s.foeShots.n=0; s.haz.n=0;
    s.iframes=Math.max(6,s.iframes);
    s.trials.sweep(s,80);
    s.say('GUARDIAN FREED',1.8,GLOW);
  }
  finish(s) {
    s.choice=null;
    if (this.banked) {
      const bank=s.score;
      s.win();
      s.result.score=s.score=bank;
    }
    else s.lose('The night closed in');
    const r=s.result;
    r.stars=this.banked?Math.min(3,this.bosses):0;
    r.reason=readable(s.t)+' · '+this.cleared+' watches · '+this.bosses+' guardians · '+s.kills+' rescues'+(this.banked?' · Dawn bonus +25%':'');
    r.stats.watches=this.cleared;
  }
  tick(s) {
    if (s.hp<=0) { this.finish(s);return; }
    if (this.guardian && !this.waiting && !s.boss) this.callKeeper(s);
    const done=this.waiting || (this.guardian ? s.boss?.dead && s.t>=this.dawnAt : s.t>=this.end);
    if (!done) {
      if (this.current>=0 && s.t>=this.next && !s.boss?.dead) this.threat(s);
      return;
    }
    if (!this.waiting) {
      this.waiting=true;
      this.cleared++;
      s.score+=(this.guardian?1000:350)*Math.max(1,this.risk);
      if(this.guardian) {s.boss=null;s.trials.heal(s,24);}
      s.trials.work.event=null;
      s.foeShots.n=0; s.haz.n=0;
    }
    if(!s.choice)this.offer(s);
  }

  threat(s) {
    const {x,y}=s, a=this.beat++*1.72+s.L.world*.37;
    const power=11*s.L.dmg;
    const circle=(u,v,r,warning,kind=1,stay=.27)=>s.hazard(0,kind,u,v,0,0,r,warning,stay,power,true);
    const line=(u,v,angle,range,warn,width)=> {
      const dx=Math.cos(angle)*range,dy=Math.sin(angle)*range;
      s.hazard(1,2,u-dx,v-dy,u+dx,v+dy,width,warn,.37,power,true);
    };
    const foe=(dir,elite=false)=>{
      if(s.en.n>=s.L.cap+20)return;
      s.spawnEnemy(s.pickKind(),x+Math.cos(dir)*11,y+Math.sin(dir)*11,elite);
    };
    this.next=s.t+Math.max(3.2,5.45-this.round*.12);
    switch(this.current) {
      case 0:
        for (let i=0;i<5;i++) {
          const d=i*1.44;
          circle(x+Math.cos(a+i*2.7)*d,y+Math.sin(a+i*2.7)*d,1.66,1.4+i*.38);
        }
        break;
      case 1:
        line(x,y,a,12,1.65,1.21);
        line(x,y,a+Math.PI/2,12,2.4,1.21);
        break;
      case 2:
        foe(a,true);foe(a+Math.PI,true);
        this.next+=5.8;
        break;
      case 3: {
        const {memory:m}=this;
        if(m.length>=5)m.shift();
        m.push({x,y});
        const p=m[0];
        circle(x,y,1.78,1.6,4,3);
        if(m.length>1)circle(p.x,p.y,2.1,1.28,4,1.7);
        this.next=s.t+2.55;
        break;
      }
      case 4:
        for(let i=1;i<10;i++) {
          const t=a+TAU*i/10;
          circle(x+Math.cos(t)*4.65,y+Math.sin(t)*4.65,1.34,2,4,2.4);
        }
        circle(x,y,3.55,3.1,4);
        break;
      case 5: {
        for(let i=0;i<14;i++) {
          const shot=s.foeShots.spawn();
          if(!shot)break;
          const t=a+i*TAU/14;
          const d=t+Math.PI+(i%2?.1:-.1);
          const speed=i%2?3.5:5.8;
          Object.assign(shot,{x:x+Math.cos(t)*11,y:y+Math.sin(t)*11,
            vx:Math.cos(d)*speed,vy:Math.sin(d)*speed,life:5.2,r:.19,dmg:power,kind:1});
        }
        break;
      }
      case 6:
        for(let i=-1;i<2;i++)line(x-Math.sin(a)*i*3.1,y+Math.cos(a)*i*3.1,a,12,2.1+.77*i,1.28);
        break;
      case 7:
        for(let i=0;i<16;i++)foe(a+i*.33);
        this.next+=3;
        break;
      case 8:
        for(let i=0;i<3;i++) {
          const t=a+i*TAU/3;
          const u=x+Math.cos(t)*2.8,v=y+Math.sin(t)*2.8;
          circle(u,v,1.83,1.56,1);
          circle(u,v,3,2.77,3);
        }
        break;
      case 9:
        for(let i=-1;i<2;i++)line(x+s.vx*.6,y+s.vy*.6,a+.76*i,10,1.97+i*.38,1.05);
        break;
      case 10:
        for(let i=-3;i<=3;i++)circle(x+Math.cos(a)*i*2.3,y+Math.sin(a)*i*2.3,1.36,2+i*.27,3);
        break;
      case 11:
        for(let i=0;i<4;i++)line(x,y,a+i*TAU/8,9,1.47+.3*i,.8);
        break;
    }
  }
}
