import { SIDE, END, PLAYER, BALL } from './sunball-courts.js';
import { advanceBall, SunField, TICK, looseBall, clamp, dist2, direction, confine, ice } from './sunball-physics.js';
import { tactics, receiver, shotLine } from './sunball-plays.js';

export const CHARGE=.57, HOLD=3.45, DASH=1.94;
export const KICKS={
  ember:{name:'Fireball',color:0xff9a38,tip:'Power through the first defender'},
  green:{name:'Tangle',color:0x9ceb57,tip:'Vines slow defenders alongside the shot'},
  tide:{name:'Ice bank',color:0x5dcfff,tip:'Freeze a blocker and accelerate off the wall'},
};
const color=team=>team===1?0x59efcb:0xff8641;
const NOMOVE={x:0,y:0};
const player=(team,role,kind)=>({team,role,kind,goalkeeper:role==='keeper',
  x:0,y:0,vx:0,vy:0,face:team===1?Math.PI:0,walk:0,decision:0,plan:NOMOVE,
  cooldown:0,rush:0,stun:0,ignore:0,catchAt:-1,protect:0,kickAt:-1,charged:0,canFinish:false});

function run(p,dx,dy){return direction(dx,dy,-p.team);}
function carry(b,p) {
  const x=p.x+Math.sin(p.face)*.67,y=p.y+Math.cos(p.face)*.67;
  b.x=clamp(x,-SIDE+BALL,SIDE-BALL);
  b.y=clamp(y,-END+BALL,END-BALL);
  b.h=BALL+.042+.056*Math.abs(Math.sin(p.walk*3));
  b.vx=p.vx;b.vy=p.vy;
}
function launch(p,n,speed,power,pass) {
  const b=looseBall();
  b.x=clamp(p.x+n.x*.66,-SIDE+BALL,SIDE-BALL);
  b.y=clamp(p.y+n.y*.66,-END+BALL,END-BALL);
  b.vx=n.x*speed;b.vy=n.y*speed;b.vh=power?3.5:pass?1.88:2.46;
  b.power=power;b.pass=!!pass;b.relay=pass;b.age=0;b.from=p;
  return b;
}

export class Sunball {
  constructor(s){
    this.L=s.L;
    this.field=new SunField(s.L);
    this.forecast=new SunField(s.L);
    this.captain=player(1,'captain',-1);
    this.players=[this.captain,...s.L.players.map(o=>player(o.team,o.role,o.kind))];
    this.ally=this.players.some(p=>p.team===1&&p!==this.captain);
    this.opponents=this.players.filter(p=>p.team<0).length;
    this.tempo=.48+s.index*.011;
    this.clock=this.home=this.away=this.chain=0;
    this.goals=this.passes=this.assists=this.banks=this.steals=this.blocks=this.powerGoals=0;
    this.kicks=this.calls=0;
    this.sudden=false;
    this.nature=s.nature;
    this.trail=[];this.note=null;this.shotPath=[];
    this.ready=0;this.sideways=false;
    this.reset(s);
    this.waiting=true;
  }

  reset(s) {
    this.aim=null;this.queued=null;this.owner=null;this.held=this.call=0;
    this.trail.length=0;this.ball=looseBall();this.chain=0;this.lastPass=null;
    for(const z of this.field.sun)z.next=0;
    const restarts=this.home+this.away;
    const flank=(s.index+restarts)%2===0?1:-1;
    for(const p of this.players){
      const team=p.team,role=p.role;
      Object.assign(p,player(team,role,p.kind));
      if(role==='keeper'){
        p.x=this.field.goal(-team);
        p.y=team*(END-1.3);
      }else if(role==='wing'){
        p.x=team*3.65*flank;p.y=team*2.7;
      }else{
        p.x=team===1?0:flank*1.72;
        p.y=team*(team===1?2.65:3.88);
      }
      confine(p,this.field);
      p.previousX=p.x;p.previousY=p.y;
    }
    if(restarts){
      // Give the side that conceded a protected restart in its own
      // half. Repeating the opening dash cannot win the whole match.
      const team=-this.scorer;
      const server=team===1?this.captain:this.players.find(p=>p.role==='striker')||
        this.players.find(p=>p.team===team);
      if(server){
        server.x=-team*flank*1.63;
        server.y=team*5.7;
        confine(server,this.field);
        server.previousX=server.x;server.previousY=server.y;
        this.owner=server;server.protect=.73;
        carry(this.ball,server);
      }
    }
    this.copy(s);
    s.px=s.x;s.py=s.y;s.pwalk=s.walk;
    this.notice('Kick-off · First to '+this.L.first,0xffdd89,1.08);
  }

  notice(text,tint,seconds=.92) {
    this.note={text,tint,until:this.clock+seconds};
  }
  get remaining(){return Math.max(0,this.L.time-this.clock);}
  get mine(){return this.owner===this.captain;}
  get charge(){return Math.min(1,(this.aim?.held||0)/CHARGE);}
  get active(){return !this.ready&&!this.ended;}
  get currentShot(){return this.captain.charged>0||this.charge===1;}
  get status(){
    if(this.waiting)return 'Move to kick off';
    if(this.ready||this.ended)return this.goalText;
    if(this.sudden)return 'Golden goal';
    return this.note?.until>this.clock?this.note.text:'';
  }

  copy(s){
    const p=this.captain;
    s.x=p.x;s.y=p.y;s.vx=p.vx;s.vy=p.vy;s.walk=p.walk;s.face=p.face;
    s.moving=Math.min(1,Math.hypot(s.vx,s.vy)/5.7);
    s.score=Math.max(0,this.home*700+this.goals*125+this.passes*10+this.steals*40+
      this.blocks*30+this.banks*170+this.powerGoals*80+this.assists*100-this.away*120);
  }

  /** The match stays in world space even if the device is turned mid-flight. */
  fromScreen(dx,dy){return this.sideways?{x:dy,y:-dx}:{x:dx,y:dy};}
  axes(s){
    s.readInput();
    return s.botMove||s.mouse&&s.unproj?{x:s.inX,y:s.inY}:this.fromScreen(s.inX,s.inY);
  }
  cancel(){this.aim=null;this.queued=null;}

  begin(source) {
    if(!this.active||this.aim)return false;
    this.waiting=false;
    this.aim={source,held:0,manual:null};
    return true;
  }
  aimAlong(x,y){
    if(this.aim)this.aim.manual=Math.hypot(x,y)>.01?direction(x,y):null;
  }
  bearing(){
    return this.aim?.manual||shotLine(this,this.captain);
  }
  release(s,source){
    if(this.aim?.source!==source)return false;
    const aim=this.bearing(),power=this.currentShot;
    this.aim=null;
    if(!this.active)return false;
    if(this.mine)return this.kick(s,this.captain,aim,power);
    this.queued={aim,power,until:this.clock+.43};
    return true;
  }
  path(){
    const out=this.shotPath;
    out.length=0;
    if(!this.aim||!this.mine)return out;
    const n=this.bearing(),power=this.currentShot?this.nature:null;
    const b=launch(this.captain,n,this.speed(this.captain,power),power,null);
    // Sampling a short segment of the real flight gives the first two
    // banks. A teleport starts a new stroke. Runners may still intercept.
    for(let i=1;i<=200;i++){
      const before=b.warp;
      this.forecast.update(this.clock+i*TICK,TICK);
      const scored=advanceBall(b,this.forecast,TICK);
      const warp=b.warp>before;
      if(warp||!(i%4)||scored)out.push({x:b.x,y:b.y,h:b.h,warp,scored});
      if(scored||b.banks>2)break;
    }
    return out;
  }

  pass(s){
    if(!this.active||!this.ally)return false;
    this.waiting=false;
    if(!this.mine){
      this.call=2.6;this.calls++;
      this.notice('Here!',0x94ffe0,.67);
      s.ring(this.captain.x,this.captain.y,1.7,color(1),.29);
      return true;
    }
    this.aim=null;
    const q=receiver(this,this.captain);
    return q&&this.feed(s,this.captain,q);
  }
  feed(s,p,q){
    const when=Math.min(.38,Math.sqrt(dist2(q,p))/13);
    const n=run(p,q.x+q.vx*when-p.x,q.y+q.vy*when-p.y);
    return this.kick(s,p,n,false,q);
  }
  speed(p,power) {
    if(p===this.captain)return power?19.9:13.9;
    if(p.team===1)return power?18:14;
    return (power?16.8:10.35)+this.tempo*3.17;
  }
  kick(s,p,n,charged,receiver=null){
    if(p!==this.owner||p.stun>0)return false;
    const power=charged?(p.team===1?this.nature:['green','tide','ember'][this.L.world%3]):null;
    const speed=receiver?14.1:this.speed(p,power);
    this.ball=launch(p,n,speed,power,receiver);
    p.face=Math.atan2(n.x,n.y);
    p.kickAt=s.time;p.ignore=.23;
    p.charged=0;p.plan=NOMOVE;
    this.owner=null;this.held=0;
    if(p===this.captain){
      this.kicks++;s.castAt=s.time;s.castFace=p.face;
      if(power)this.notice(KICKS[power].name,KICKS[power].color);
    }
    s.ring(p.x,p.y,power?1.82:.95,power?KICKS[power].color:color(p.team),.29);
    s.sound.play(power?'boom':'shot',55);
    return true;
  }

  boost(s,p,dx,dy) {
    if(!this.active||p.cooldown>0||p.stun>0||p.rush>0)return false;
    if(Math.hypot(dx,dy)<.15) {
      const q=this.owner&&this.owner!==p?this.owner:this.owner?{x:this.field.goal(p.team),y:-p.team*END}:this.ball;
      dx=q.x-p.x;dy=q.y-p.y;
    }
    const n=run(p,dx,dy);
    p.dx=n.x;p.dy=n.y;p.rush=.168;
    p.cooldown=p===this.captain?DASH:3.94-this.tempo;
    s.ring(p.x,p.y,1.45,color(p.team),.23);
    return true;
  }
  dash(s){
    this.waiting=false;
    const n=this.axes(s);
    return this.boost(s,this.captain,n.x,n.y);
  }
  take(s,p,steal=false) {
    const b=this.ball;
    const pass=b.pass&&b.from!==p&&b.from?.team===p.team;
    if(pass){
      if(p.team===1)this.passes++;
      this.chain++;
      this.lastPass=b.from;
      p.charged=2.6;
      p.cooldown=Math.max(0,p.cooldown-.88);
      if(p.team===1)this.notice('One-two · Charged shot',0xffef87);
    }else{
      this.lastPass=null;this.chain=0;
      if(steal&&p===this.captain){
        this.steals++;this.notice('Steal!',color(1));
      }
    }
    p.canFinish=pass;
    if(p===this.captain)this.call=0;
    this.owner=p;this.held=0;p.catchAt=this.clock;
    p.protect=.34;p.rush=0;
    p.decision=0;
    this.ball=looseBall();
    carry(this.ball,p);
    s.ring(p.x,p.y,1.25,color(p.team),.23);
    if(p===this.captain)s.sound.play('coin',110);
  }

  drive(s,p,dt,input) {
    const me=p===this.captain;
    for(const k of ['cooldown','stun','protect','charged','ignore'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt);
    if(!me && (p.decision-=dt)<=0 && p.stun<=0){
      const plan=p.plan=tactics(this,p);
      p.decision=.32-.175*this.tempo+(p.kind%3)*.016;
      if(plan.dash)this.boost(s,p,plan.x,plan.y);
      if(plan.shoot)this.kick(s,p,plan.shoot,p.charged>0||this.held>1.82);
      if(plan.pass)this.feed(s,p,plan.pass);
    }
    const n=me?input:p.plan;
    if(p.stun>0){
      p.rush=0;
      const damp=Math.exp(-dt*9);p.vx*=damp;p.vy*=damp;
    }else if(p.rush>0){
      p.rush=Math.max(0,p.rush-dt);
      p.vx=p.dx*16.8;p.vy=p.dy*16.8;
    }else{
      const top=me?6.38:p.team===1?5.46:3.26+this.tempo*2.85;
      const speed=top*(this.owner===p ? .87 : 1)*(me&&this.aim?.held>.13 ? .69 : 1);
      const frozen=ice(p,this.field);
      const a=1-Math.exp(-dt*(frozen?3.5:22));
      p.vx+=(n.x*speed-p.vx)*a;p.vy+=(n.y*speed-p.vy)*a;
    }
    if(me&&this.mine&&this.aim?.manual)p.face=Math.atan2(this.aim.manual.x,this.aim.manual.y);
    else if(Math.hypot(p.vx,p.vy)>.6)p.face=Math.atan2(p.vx,p.vy);
    else if(p!==this.owner)p.face=Math.atan2(this.ball.x-p.x,this.ball.y-p.y);
    for(const z of this.field.bells)if(z.fired&&!p.rush&&dist2(z,p)<z.r*z.r){
      const n=run(p,p.x-z.x,p.y-z.y);
      p.vx+=14*n.x;p.vy+=14*n.y;
      p.stun=.19;
      if(this.owner===p)this.kickLoose(p,n,10);
    }
    const x=p.x,y=p.y;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    confine(p,this.field);
    p.walk+=Math.hypot(p.x-x,p.y-y);
  }
  kickLoose(p,n,v) {
    this.ball=launch(p,n,v,null,null);
    this.owner=null;p.ignore=.32;this.held=0;
    this.lastPass=null;
  }
  duel(s,p,q){
    const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
    if(d>PLAYER*2+.16)return;
    const n=d>1e-5?{x:dx/d,y:dy/d}:{x:1,y:0};
    const carrier=this.owner===p?p:this.owner===q?q:null;
    if(carrier&&p.team!==q.team&&!carrier.protect&&!carrier.rush){
      const other=carrier===p?q:p;
      if(other.stun<=0&&!other.ignore&&(other.rush||this.held>2.68)){
        carrier.stun=.36;carrier.ignore=.49;carrier.charged=0;
        carrier.vx=6*n.x*(p===carrier?1:-1);carrier.vy=6*n.y*(p===carrier?1:-1);
        this.take(s,other,true);
      }
    }
    if(d>=PLAYER*2)return;
    const k=(PLAYER*2-d)*.5;
    p.x+=n.x*k;p.y+=n.y*k;q.x-=n.x*k;q.y-=n.y*k;
    confine(p,this.field);confine(q,this.field);
  }
  control(s,dt) {
    const p=this.owner;
    this.held+=dt;
    carry(this.ball,p);
    for(const z of this.field.sun)if(!(z.next>this.clock)&&dist2(p,z)<(z.r+.22)**2){
      p.charged=4.5;
      z.next=this.clock+5;
      if(p.team>0)this.notice('Sun charge · '+KICKS[this.nature].name,0xffdb52);
      s.ring(z.x,z.y,2.1,0xffde55,.3);s.sound.play('upgrade');
    }
    if(this.mine&&this.queued){
      const q=this.queued;this.queued=null;
      this.kick(s,p,q.aim,q.power||p.charged>0);
    }else if(this.held>HOLD){
      // A stalled carrier loses close control. The ball remains live.
      this.kickLoose(p,{x:Math.sin(p.face),y:Math.cos(p.face)},5.6);
      if(p===this.captain)this.notice('Loose ball!',0xffdc7c);
    }
  }
  intercept(s,p,b) {
    if(p.ignore||p.stun>0||p===b.pierced)return;
    const friendly=b.from?.team===p.team;
    const d=dist2(p,b);
    if(b.power==='green'&&!friendly&&d<2.6){p.vx*=.82;p.vy*=.82;}
    const r=PLAYER+BALL+(p.rush?.3:0)+(b.relay===p?.29:0);
    if(d>r*r)return;
    if(friendly&&!b.pass&&!b.banks&&b.age<.52)return;
    const speed=Math.hypot(b.vx,b.vy);
    if(!friendly&&b.from&&b.age<1.6){
      if(b.power==='ember'&&!b.pierced&&!p.rush){
        b.pierced=p;p.stun=.45;
        b.vx*=.82;b.vy*=.82;
        s.ring(p.x,p.y,1.66,0xffa435,.3);
        return;
      }
      if(p===this.captain&&speed>7)this.blocks++;
      if(speed>10.9&&!p.rush&&!(p.goalkeeper&&speed<15)){
        const n=run(p,b.x-p.x,b.y-p.y);
        const approach=Math.min(0,n.x*b.vx+n.y*b.vy);
        b.x=p.x+n.x*(PLAYER+BALL+.01);b.y=p.y+n.y*(PLAYER+BALL+.01);
        b.vx=(b.vx-1.82*n.x*approach)*.65;b.vy=(b.vy-1.82*n.y*approach)*.65;
        b.vh=2.2;
        p.stun=b.power==='tide'?.86:b.power==='green'?.7:.16;
        b.pass=false;b.relay=null;b.power=null;b.pierced=null;this.lastPass=null;
        s.ring(p.x,p.y,1.31,color(p.team),.24);
        return;
      }
    }
    this.take(s,p);
  }
  flight(s,dt){
    const b=this.ball;
    const before=b.banks,warp=b.warp;
    const goal=advanceBall(b,this.field,dt);
    if(goal){this.score(s,goal);return;}
    if(b.warp>warp){
      this.trail.length=0;
      s.ring(b.x,b.y,1.73,0xde84ff,.31);s.sound.play('coin',120);
    }else if(b.banks>before){
      s.ring(b.x,b.y,.85,0xfde49e,.19);s.sound.play('click',75);
    }
    for(const p of this.players){
      this.intercept(s,p,b);
      if(this.owner)break;
    }
  }
  score(s,team){
    const b=this.ball,own=b.from&&b.from.team!==team;
    let title=team===1?'Mint goal':'Orange goal';
    if(team===1){
      this.home++;
      if(!own){
        if(b.from===this.captain)this.goals++;
        if(this.lastPass===this.captain)this.assists++;
        if(b.banks)this.banks++;
        if(b.power)this.powerGoals++;
      }
      if(b.banks&&!own)title='Bank shot';
      else if(this.lastPass&&!own)title='Give and go';
      else if(b.power&&!own)title=KICKS[b.power].name;
    }else this.away++;
    s.ring(b.x,b.y,4,color(team),.58);
    this.goalText=title+'  ·  '+this.home+' – '+this.away;
    this.scorer=team;this.cancel();
    this.ready=1.38;
    this.copy(s);
    s.sound.play(team===1?'upgrade':'boom');
    if(this.sudden||Math.max(this.home,this.away)>=this.L.first)this.finish(s);
  }

  finish(s){
    this.ended=true;this.cancel();
    this.copy(s);
    const won=this.home>this.away;
    const stars=won?this.clock<=this.L.par||(!this.away&&this.home===this.L.first)?3:2:0;
    const reason=[this.home+' – '+this.away,Math.ceil(this.clock)+'s'];
    if(this.sudden)reason.push('Golden goal');
    if(this.assists)reason.push(this.assists+' assists');
    if(this.banks)reason.push(this.banks+' banked');
    if(won)s.score+=Math.ceil(this.remaining)*12+stars*150;
    this.goalText=won?'Mint wins':'Orange wins';
    s.resultAt=s.time;s.settlementSeconds=1.52;
    s.result={won,stars,score:s.score,reason:reason.join(' · ')};
  }

  update(s,dt){
    s.time+=dt;
    s.updateFx(dt);
    if(s.result)return;
    s.px=s.x;s.py=s.y;s.pwalk=s.walk;
    if(this.ready){
      this.ready=Math.max(0,this.ready-dt);
      if(!this.ready)this.reset(s);
      return;
    }
    const n=this.axes(s);
    if(this.waiting){
      if(Math.hypot(n.x,n.y)<.1)return;
      this.waiting=false;
    }
    s.t+=dt;
    if(this.aim){
      this.aim.held+=dt;
      if(this.aim.source==='key'&&this.aim.held>.12)
        this.aimAlong(n.x,n.y);
    }
    this.call=Math.max(0,this.call-dt);
    if(this.queued&&this.clock>this.queued.until)this.queued=null;
    for(const p of this.players){p.previousX=p.x;p.previousY=p.y;}
    const steps=Math.max(1,Math.ceil(dt/TICK)),h=dt/steps;
    for(let sub=0;sub<steps&&!this.ready;sub++){
      this.clock+=h;
      this.field.update(this.clock,h);
      for(const p of this.players)this.drive(s,p,h,n);
      for(let i=1;i<this.players.length;i++)for(let j=0;j<i;j++)this.duel(s,this.players[i],this.players[j]);
      if(this.owner)this.control(s,h);
      else this.flight(s,h);
    }
    if(this.ended)return;
    const b=this.ball;
    if(!this.owner&&Math.abs(b.vx)+Math.abs(b.vy)>2){
      this.trail.push({x:b.x,y:b.y,h:b.h});
      if(this.trail.length>10)this.trail.shift();
    }else if(this.trail.length)this.trail.shift();
    this.copy(s);
    if(!this.remaining){
      if(this.home!==this.away)this.finish(s);
      else this.sudden=true;
    }
  }
}
