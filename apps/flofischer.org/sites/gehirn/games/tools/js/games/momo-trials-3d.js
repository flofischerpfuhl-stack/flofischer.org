import { discModel } from './momo-disc-view.js';
import { AURAS } from './momo-trials.js';

const TAU = Math.PI * 2, INK = 0x193847, GOLD = 0xf8af29;
const crystal = (k, x, y, z, size, tint, a) => {
  k.put(k.block,x,y,z,size,size,size,tint,a,.785,.61);
  k.put(k.light,x,y+size*.31,z,size*.6,size*.6,size*.6,0xfff9d5,a,.785,.61);
};

function lantern(k, p, color, bright, a) {
  const x = p.x, z = p.y;
  const h = bright ? .92 + Math.sin(a * 2.4) * .11 : .48;
  const size = bright ? .56 : .33;
  k.put(k.round,x,.085,z,.64,.15,.64,INK);
  k.put(k.round,x,.17,z,.47,.12,.47,bright ? GOLD : 0x61798c);
  if (!bright) {
    k.put(k.block,x,h,z,.23,.23,.23,color,.73,.68);
    return;
  }
  k.put(k.light,x,h,z,size*.63,size,size*.63,color,a);
  k.put(k.round,x,h-.327,z,size,.12,size,INK);
  k.put(k.round,x,h+.333,z,size*1.14,.11,size*1.14,GOLD);
  k.put(k.round,x,h+.445,z,size*.77,.135,size*.77,INK);
  k.put(k.light,x,h+.567,z,.12,.15,.12,color,a);
  for (let i=0; i<4; i++) {
    const t = i*Math.PI/2 + Math.PI/4 - a;
    k.put(k.block,x+Math.cos(t)*.24,h,z+Math.sin(t)*.24,.054,size,.054,INK,a);
  }
}
function gate(k, p, a, color) {
  for (const side of [-1,1]) {
    const x = p.x + Math.cos(a)*side, z = p.y + Math.sin(a)*side;
    k.put(k.round,x,.14,z,.42,.3,.42,INK);
    k.put(k.block,x,.77,z,.116,1.22,.116,GOLD);
    k.put(k.light,x,1.33,z,.24,.24,.24,color,a,.78,.62);
    k.put(k.light,x+Math.cos(a)*side*.28,1.09,z+Math.sin(a)*side*.28,.63,.36,.069,color,-a);
  }
}
function path(k, from, to, phase, color) {
  const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx,dy);
  if (len < 2) return;
  const n = Math.min(20, Math.ceil(len / .54));
  for (let i=1;i<n;i++) {
    const u = (i + phase % 1) / n;
    k.put(k.light, from.x+dx*u,.072,from.y+dy*u,.098,.034,.098,color,.78);
  }
}
function task(k, decals, s, f, a) {
  const p = f.target, tint = f.color;
  if (!p) return;
  if (f.code === 'P') {
    const w = f.pulse;
    if (!w || w.hit) return;
    const r = w.r;
    for (let i=0;i<36;i++) {
      const t = i * TAU / 36;
      k.put(k.light,w.x+Math.sin(t)*r,.23,w.y+Math.cos(t)*r,r*.17,.14,.103,0xff5942,t);
      if (i%2===0) k.put(k.light,w.x+Math.sin(t)*r,.083,w.y+Math.cos(t)*r,r*.25,.028,.092,0xffd498,t);
    }
    decals.add(w.x,w.y,1.94,1.94,0,0xff7241,.88,Math.min(1,w.age/.74),.062);
    return;
  }
  if (f.code === 'C') {
    lantern(k, f.light, tint, true, a);
    gate(k, f.flag, f.angle+Math.PI/2, tint);
    path(k,f.light,f.flag,s.t*1.8,tint);
    decals.add(f.light.x,f.light.y,7.36,7.36,0,tint,.31,.32,.052);
    return;
  }
  if (f.code === 'W' || f.code === 'F') {
    for (let i=0;i<10;i++) {
      const angle = TAU*i/10, x = p.x+Math.cos(angle)*f.r, z = p.y+Math.sin(angle)*f.r;
      const h = i/10 < f.count/f.need ? .61 : .21;
      k.put(k.block,x,h*.5,z,.091,h,.091,0x2b795e);
      k.put(k.light,x,h+.054,z,.149,.149,.149,tint,angle,.7);
    }
  } else if (f.code === 'H') {
    for (const e of f.targets) {
      crystal(k,e.x,2.1+.19*Math.sin(a),e.y,.37,tint,a);
      decals.add(e.x,e.y,e.r*3.4,e.r*3.4,0,tint,.72,1,.047);
    }
    return;
  } else if (f.code === 'V') {
    if (f.carrying) {
      crystal(k,s.x,2.07+.12*Math.sin(a),s.y,.28,tint,a);
      path(k,s,f.home,s.t*2,tint);
    } else lantern(k,p,tint,true,a);
    k.put(k.round,f.home.x,.12,f.home.y,1.54,.21,1.54,INK);
    k.put(k.round,f.home.x,.24,f.home.y,1.26,.1,1.26,GOLD);
  } else {
    for (let i = f.next; i < f.targets.length; i++) {
      const item = f.targets[i], current = i === f.next;
      if (f.code === 'D' || f.code === 'J') {
        crystal(k,item.x,current?.88:.51,item.y,current?.66:.29,current ? tint : 0x46709f,a);
        k.put(k.round,item.x,.122,item.y,.98,.2,.98,INK);
      } else if (f.code === 'R') gate(k,item,Math.atan2(item.y-f.home.y,item.x-f.home.x),current?tint:0x80a1ab);
      else lantern(k,item,tint,current,a);
    }
    if (f.targets[f.next+1]) path(k,p,f.targets[f.next+1],s.t*1.9,tint);
  }
  decals.add(p.x,p.y,f.r*2,f.r*2,0,tint,.58 + Math.sin(a*2)*.12,f.count/f.need,.055);
}

function companions(k, decals, s, a) {
  const { friends } = s.trials;
  const mint = 0x7affcc;
  const p = friends.camp;
  if (p) {
    decals.add(p.x,p.y,2*p.r,2*p.r,0,mint,.8,1,.074);
    // Three brass poles, a pennant and a small cluster of embers.
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      k.beam(p.x+Math.sin(a)*.56,.04,p.y+Math.cos(a)*.56,p.x,1.08,p.y,.075,0xb57a42);
    }
    k.put(k.block,p.x,.072,p.y,1.06,.14,1.06,0x44655b);
    k.put(k.light,p.x+.21,1.11,p.y,.46,.25,.083,mint,.11,0);
    crystal(k,p.x,.34+.06*Math.sin(3*a),p.y,.34,0xffb746,a);
    for(let i=0;i<10;i++){
      const angle=i*TAU/10;
      k.put(k.light,p.x+Math.sin(angle)*p.r,.07,p.y+Math.cos(angle)*p.r,.29,.13,.11,mint,angle);
    }
  }
  for (const p of friends.guests) {
    if (!p.broken) continue;
    decals.add(p.x,p.y,2.85,2.85,0,mint,.8,(p.leave-s.t)/11,.07);
    for(let i=0;i<5;i++){
      const b = i*TAU/5+a;
      k.put(k.light,p.x+Math.sin(b)*1.25,.25+Math.cos(a*2+b)*.16,p.y+Math.cos(b)*1.25,.10,.10,.10,mint,b,.7);
    }
  }
  for (const p of friends.team) {
    const y = p.h*p.scale+.36+Math.sin(a*1.6)*.075;
    decals.add(p.x,p.y,1.58,1.58,0,mint,.82,1,.057);
    // A small leaf circlet always renders with the friend, never an enemy hex.
    for(let i=0;i<p.rank;i++) {
      const o = i-(p.rank-1)*.5;
      k.put(k.light,p.x+o*.195,y-Math.abs(o)*.055,p.y,.15,.15,.15,mint,a,.7,.62);
    }
  }
  const f = friends.fence;
  if (f) {
    const dx = f.dy*f.length, dy = -f.dx*f.length, life = Math.min(1,(f.end-s.t)*3);
    const x = f.x+dx, y = f.y+dy, x1 = f.x-dx, y1 = f.y-dy;
    k.beam(x,.4,y,x1,.4,y1,.09*life,mint);
    k.beam(x,.13,y,x1,.13,y1,.044*life,0x93d8ff);
    for (const side of [-1,1]) {
      const px = f.x+side*dx, pz = f.y+side*dy;
      k.put(k.round,px,.28,pz,.16,.56,.16,GOLD);
      crystal(k,px,.69,pz,.34*life,mint,a);
    }
    for(let i=0;i<12;i++){
      const d = 2*((i/12+a*.25)%1)-1;
      k.put(k.light,f.x+dx*d,.4,f.y+dy*d,.13,.13,.13,0xfffdcc,a,.7);
    }
  }
  for (const b of friends.rays) {
    k.beam(b.x,.73,b.y,b.x2,.72,b.y2,.52*(b.end-s.t),b.tint);
    crystal(k,b.x2,.75,b.y2,.33,b.tint,a);
  }
}

function relays(k,decals,s,a) {
  for(const p of s.trials.siege.nodes) {
    const {x,y:z,friendly}=p;
    const c=friendly?p.tint:0xff4a6b;
    const u=friendly?Math.min(1,(p.end-s.t)/19):Math.min(1,p.hold);
    const age=s.t-p.hit, on=age<.29;
    const h=friendly?1.42:1.04+.117*Math.cos(3*a);
    decals.add(x,z,3.06,3.06,0,c,.77,1,.04);
    k.put(k.round,x,.16,z,1.31,.34,1.31,INK);
    k.put(k.round,x,.38,z,.96,.16,.96,friendly?GOLD:0x61435f);
    k.put(k.round,x,.56,z,.69,.34,.69,INK);
    k.put(k.light,x,.69,z,.83,.082,.83,c);
    crystal(k,x,h,z,.56,c,friendly?a:-a);
    for(let i=0;i<3;i++) {
      const t=i*TAU/3+.5*a, dx=Math.cos(t)*.55,dz=Math.sin(t)*.55;
      k.put(k.block,x+dx,h-.16,z+dz,.22,.93,.22,friendly?GOLD:0x994165,t,friendly?.36:-.18);
      k.put(k.light,x+dx,h+.33,z+dz,.21,.21,.21,c,t,.76);
    }
    for(let i=0;i<12*u;i++) {
      const b=i*TAU/12;
      k.put(k.light,x+1.26*Math.sin(b),.125,z+1.26*Math.cos(b),.47,.07,.155,friendly?c:0xedffc6,b);
    }
    if(friendly) {
      if(on&&p.tx!=null)k.beam(x,h,z,p.tx,.72,p.ty,.16*(1-age/.3),c);
      if(s.nature==='green')path(k,p,s.gen,a*1.6,c);
    } else {
      if(s.t>=p.wake)path(k,p,s.gen,a*2.7,c);
      if(on) k.beam(x,h,z,0,1.2,0,.152*(1-age/.3),c);
    }
  }
}

export function drawFieldwork(k, decals, s, view) {
  k.begin(); decals.begin();
  const t = s.trials;
  if (t && !s.result) {
    const color = t.gift.hex, a = view.reduced ? .6 : s.t * 1.85;
    discModel(k, decals, s, a);
    companions(k, decals, s, a);
    if(t.siege)relays(k,decals,s,a);
    for (const shard of t.shards) {
      crystal(k,shard.x,1.05,shard.y,.82,0xda74ff,a);
      decals.add(shard.x,shard.y,3,3,0,0xdd70ff,.77,1,.066);
      if (s.boss && !s.boss.hidden) path(k,shard,s.boss,s.t*2.7,0xf3b5ff);
    }
    if (t.work.event) task(k,decals,s,t.work.event,a);
    for (const p of t.pulses) {
      const h = (p.due-s.t)*13;
      decals.add(p.x,p.y,2*p.r,2*p.r,0,p.color,.5,.5,.04);
      crystal(k,p.x,.5+h,p.y,.41,p.color,a);
      k.beam(p.x,.51+h,p.y,p.x,3+h,p.y,.091,p.color);
    }
    for (const f of t.fields) {
      const count = f.type === 'tide' ? 23 : f.type === 'grove' ? 15 : 6;
      const life = Math.min(1,(f.end-s.t)*2.1);
      const age = s.t-f.started;
      decals.add(f.x,f.y,2*f.r,2*f.r,0,color,life*.6,1,.05);
      for (let i=0;i<count;i++) {
        const tide = f.type === 'tide', fire = f.type === 'ash';
        const angle = i*TAU/count+(tide?a*1.9:a*.29);
        const dist = f.r * (tide ? .46+.49*Math.sin(angle*2.5-a) : .93);
        const x = f.x+dist*Math.cos(angle), z = f.y+dist*Math.sin(angle);
        const rise = view.reduced ? .54 : (age*1.1 + (i*1.61)%1) % 1;
        if (tide) k.put(k.light,x,.15+rise*.42,z,.37*life,.082,.14,i%3 ? color : 0xe6fffc,-angle+Math.PI/2);
        else if (fire) k.put(k.light,x,.14+rise*.63,z,.11*(1-rise),.27*life,.092,i%2 ? color : 0xffdc54,angle,.13);
        else {
          k.put(k.block,x,.186,z,.18,.57*life,.11,0x45aa6e,angle,.56);
          k.put(k.light,x,.47*life,z,.138,.18,.138,color,angle,.7);
        }
      }
    }
    const arc = t.dashArc;
    if (arc) {
      const power = Math.max(.035, (arc.until-s.t)*.31);
      for (let i=-1;i<=1;i++) {
        const x = t.dy*i*.26, y = -t.dx*i*.26;
        k.beam(arc.x+x,.28,arc.y+y,arc.x2+x,.4,arc.y2+y,power,i ? color : 0xfffced);
      }
    }
    for (let i=0;i<t.ward;i++) {
      const b = a*1.8 + i*Math.PI;
      k.put(k.light,s.x+Math.sin(b),.85,s.y+Math.cos(b),.34,.42,.13,0x85e9ff,b,.78);
    }
    for (let i=0;i<s.en.n;i++) {
      const e = s.en.items[i];
      if (e.dead || e.hidden) continue;
      if (e.elite && e.aura >= 0) {
        const c = AURAS[e.aura].color;
        for (let j=0;j<3;j++) {
          const b = a + TAU*j/3;
          k.put(k.light,e.x+Math.sin(b)*e.r*1.16,1.1,e.y+Math.cos(b)*e.r*1.16,.19,.19,.19,c,b,.7);
        }
      }
      if (e.lockedUntil>s.t) crystal(k,e.x,.54,e.y,e.r*1.8,0x73caff,.45);
      if (e.rootedUntil>s.t) k.put(k.round,e.x,.13,e.y,e.r*2.43,.2,e.r*2.43,0x47a755);
    }
  }
  k.end(); decals.end();
}
