/**
 * Three relay sockets around the archive. Every jammer has a long warning,
 * then drains the shield until the player turns it. A reclaimed socket is a
 * short-lived tower with the starter's element. It can be taken on the move.
 */
const directions = [0,2,1];
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const colours={ember:0xff9f49,green:0x9ff46a,tide:0x63deff};

export class ArchiveSiege {
  constructor() {
    this.nodes=[];
    this.next=22;
    this.serial=0;
    this.captured=0;
  }
  target(s) {
    let pick=null, best=Infinity;
    for(const p of this.nodes) {
      if(p.friendly)continue;
      const d=dist2(s,p);
      if(d<best){best=d;pick=p;}
    }
    return pick;
  }
  arrive(s,t) {
    for(let i=0;i<3;i++) {
      const slot=directions[this.serial++ % 3];
      if(this.nodes.some(n=>n.slot===slot))continue;
      const angle=.83*s.index+slot*Math.PI*2/3;
      const radius=4.88+.22*s.L.world;
      const x=Math.cos(angle)*radius, y=Math.sin(angle)*radius;
      this.nodes.push({x,y,slot,angle,hold:0,wake:s.t+10,pulse:s.t+10,hit:-10,friendly:false});
      s.ring(x,y,1.51,0xff5578,.54);
      t.message(s,'Dash through the red relay or hold its circle', '#ffbcce',3.3);
      s.sound.play('bad',130);
      break;
    }
  }
  capture(s,t,p) {
    this.captured++;
    p.friendly=true; p.tint=colours[s.nature]; p.end=s.t+19;
    p.pulse=s.t+.44;
    t.gainDash(t.cost);
    t.energize(26);
    s.gen.hp=Math.min(s.gen.max,s.gen.hp+11);
    s.score+=180+40*s.L.world;
    s.ring(p.x,p.y,2.1,p.tint,.58);
    s.boom(p.x,p.y,1.1,p.tint);
    t.message(s,{green:'Relay on · Repair pulses',tide:'Relay on · Frost trap',ember:'Relay on · Fire cannon'}[s.nature],t.gift.color,2.2);
    s.sound.play('upgrade');
  }
  fire(s,t,p) {
    p.pulse=s.t+1.6;
    if(s.nature==='green') {
      s.gen.hp=Math.min(s.gen.max,s.gen.hp+3.4);
      if(dist2(s,p)<6*6)t.heal(s,3);
      s.ring(p.x,p.y,6,p.tint,.48);
      return;
    }
    const e=s.nearest(p.x,p.y,10);
    if(!e)return;
    const frost=s.nature==='tide';
    p.hit=s.t;p.tx=e.x;p.ty=e.y;
    t.pulse(s,e.x,e.y,frost?3.7:2.55,frost?5:13,.14,p.tint,frost);
  }
  update(s,t,dt) {
    if(s.gen.hp<=0)return;
    if(s.t>=this.next && s.t<s.L.time-13) {
      this.arrive(s,t);
      this.next=s.t+27-1.6*s.L.world;
    }
    for(let i=this.nodes.length-1;i>=0;i--){
      const p=this.nodes[i];
      if(p.friendly) {
        if(s.t>=p.end) {
          this.nodes.splice(i,1);
          s.ring(p.x,p.y,1.4,p.tint,.32);
        } else if(s.t>=p.pulse)this.fire(s,t,p);
        continue;
      }
      const inside=dist2(p,s)<1.53**2;
      if(inside && t.dashT>0) p.hold=1;
      else p.hold=Math.max(0,p.hold+(inside?.93:-1.6)*dt);
      if(p.hold>=1) {
        this.capture(s,t,p);
      } else if(s.t>=p.pulse) {
        p.pulse=s.t+3.1; p.hit=s.t;
        s.gen.hp-=8+s.L.world;
        s.gen.flash=1;
        s.ring(s.gen.x,s.gen.y,1.96,0xff527e,.37);
        s.sound.play('hurt',200);
        if(s.gen.hp<=0)break;
      }
    }
  }
}
