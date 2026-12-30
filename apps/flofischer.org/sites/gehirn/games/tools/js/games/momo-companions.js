import { ENEMY_MODELS } from './fernling-canon.js';
import { followHeading, FREED_BREAK, FREED_ESCAPE } from './momo-motion.js';

// The seven roles correspond to the arena's regional Fernlings in KINDS order.
// Draw from the creatures actually freed here. No new encounter or asset rolls.
export const SKILLS = [
  { name: 'Gather', help: 'fetches sparks and fires a seed', tint: 0xbafa82, delay: 2.7 },
  { name: 'Spark', help: 'arcs between enemies', tint: 0xffe58c, delay: 3.2 },
  { name: 'Bramble', help: 'roots a crowd in place', tint: 0x7dffbe, delay: 4.7 },
  { name: 'Reflect', help: 'turns shots into a shield', tint: 0x82e0ff, delay: 4.6 },
  { name: 'Dew', help: 'heals you and the keepstone', tint: 0x91f6db, delay: 6.3 },
  { name: 'Bonfire', help: 'leaves a patch of fire', tint: 0xff9358, delay: 5.3 },
  { name: 'Gale', help: 'blows back attackers and breaks guards', tint: 0xe9d2ff, delay: 4 },
];

export const ORDERS = [
  { id: 'follow', name: 'Follow', detail: 'Keep your friends close. With two friends, a dash lays a tripwire that cuts shots.' },
  { id: 'flank', name: 'Flank', detail: 'Orbit wide and act 30% faster. Dashing sends a bolt from each friend.' },
  { id: 'camp', name: 'Camp here', detail: 'Hold this spot. Slow attackers and heal yourself or the keepstone inside the ring.' },
];

const WHITE = 0xfff8d3, MINT = '#a0ffda';
const sq = (p, q) => (p.x-q.x)**2 + (p.y-q.y)**2;
const modelName = id => id[0] + id.slice(1).toLowerCase();
function follow(p, x, y, speed, dt) {
  const dx = x-p.x, dy = y-p.y, d = Math.hypot(dx, dy);
  p.moving = false;
  if (d < .12) return;
  const step = Math.min(d, speed*dt, d*(1-Math.exp(-7*dt)));
  p.face = followHeading(p.face, Math.atan2(dx, dy), dt, 10);
  p.x += dx/d*step; p.y += dy/d*step;
  p.stride += step;
  p.moving = step > .0008;
}
function released(s, p) {
  const f = s.releaseFernling(p);
  if (!f) return;
  // This friend has already broken the hex. Start at the departure pose.
  f.age = FREED_ESCAPE;
  f.broken = true;
  f.kx = f.ky = 0;
  f.stride = p.stride;
}
function inLine(p, line, padding) {
  const x = p.x-line.x, y = p.y-line.y;
  return Math.abs(line.dx*x + line.dy*y) <= padding &&
    Math.abs(line.dy*x - line.dx*y) < line.length + padding;
}

export class Companions {
  constructor() {
    this.team = []; this.guests = []; this.rays = [];
    this.next = 4;
    this.joins = 0; this.volley = 0;
    this.blocked = 0; this.fences = 0;
    this.invited = 0;
    this.order = 'follow'; this.mapOpen = false;
    this.camp = null; this.nextPulse = 0;
  }
  offer(s, e) {
    if (s.t < this.next || this.guests.length >= 2 || !SKILLS[e.kind] || e.boss || this.complete) return false;
    if (sq(s, e) > 10**2 || this.guests.some(p => p.kind === e.kind)) return false;
    const matched = this.team.find(p => p.kind === e.kind);
    if (matched ? matched.rank === 3 : this.team.length === 2) return false;
    // Let a second species join before offering rank-ups in mixed waves.
    if (matched && this.team.length < 2 && s.t-this.next < 3) return false;
    const id = ENEMY_MODELS[s.L.world][e.kind];
    const p = {
      kind: e.kind, name: modelName(id), skill: SKILLS[e.kind], rank: (matched?.rank || 0)+1,
      x: e.x, y: e.y, face: e.face, stride: 0, moving: false, elite: false, scale: e.scale, h: e.def.h,
      started: s.t, age: 0, leave: s.t+11.6, cast: -10, broken: false, time: .4,
    };
    this.guests.push(p);
    this.invited++;
    if (this.invited === 1) s.trials.message(s, 'Meet the heart to make a friend', MINT, 3.1);
    return true;
  }
  join(s, p) {
    const other = this.team.find(q => q.kind === p.kind);
    if (other) {
      other.rank = p.rank;
      other.scale += .10;
      other.time = 0;
    } else {
      p.scale = .92;
      this.team.push(p);
    }
    for (const q of this.guests) if (q !== p || other) released(s, q);
    this.guests.length = 0;
    this.next = s.t + (this.team.length === 1 ? 12 : 16);
    this.joins++;
    this.complete = this.team.length === 2 && this.team.every(q => q.rank === 3);
    const pair = this.team.length === 2 && !other;
    s.trials.message(s, p.name + ' ' + 'I'.repeat(p.rank) + ' · ' +
      (pair ? 'Dash to set a tripwire!' : p.skill.help), MINT, 3.1);
    s.trials.gainDash(s.trials.cost);
    s.ring(p.x, p.y, 1.9, p.skill.tint, .53);
    s.sound.play('upgrade');
  }
  rally(s) {
    // Successful dodges and nature powers immediately refresh both friends.
    for (const p of this.team) {
      p.time = 0;
      p.empowered = true;
      s.ring(p.x, p.y, 1.08, WHITE, .34);
    }
  }
  orders(s, open) {
    if (open && (s.choice || s.result || s.preview || !this.team.length)) return false;
    this.mapOpen = open;
    s.cancelInput();
    return true;
  }
  command(s, id) {
    if (!this.mapOpen) return false;
    const plan = ORDERS.find(a => a.id === id);
    if (!plan) return false;
    if (this.order !== id) this.fence = null;
    this.camp = null;
    this.order = id;
    if (id === 'camp') {
      const centre = s.gen && sq(s, s.gen) < 3**2 ? s.gen : s;
      this.camp = { x:centre.x, y:centre.y, r:3.26 };
      // Moving the post does not buy an extra pulse.
      this.nextPulse = Math.max(this.nextPulse, s.t + .65);
      s.ring(centre.x, centre.y, this.camp.r, 0x9dffc3, .64);
    }
    this.orders(s, false);
    s.trials.message(s, plan.name, MINT);
    s.sound.play('good');
    return true;
  }
  dash(s, dx, dy) {
    if (this.order === 'flank') {
      for (const p of this.team) {
        const q=s.nearest(p.x,p.y,9.5);
        if (!q) continue;
        this.beam(s,p,q,p.skill.tint);
        s.damage(q,(7 + 3*p.rank)*s.damageScale,p.x,p.y,false,4);
        s.ring(q.x,q.y,.78,p.skill.tint,.3);
      }
      return;
    }
    if (this.camp || this.team.length !== 2) return;
    const length = 2.68 + .28*(this.team[0].rank+this.team[1].rank);
    this.fence = { x: s.x, y: s.y, dx, dy, length, end: s.t+3.45, pulse: s.t+.28 };
    this.fences++;
  }
  protect(s, f) {
    // The light between the friends cuts shots and slows pursuers crossing
    // the line left at the start of the dash. Only the line has collision.
    for (let i=s.foeShots.n-1; i>=0; i--) {
      const o = s.foeShots.items[i];
      if (!inLine(o, f, o.r+.16)) continue;
      s.foeShots.removeAt(i);
      this.blocked++;
      s.ring(o.x, o.y, .6, WHITE, .21);
      s.trials.energize(2);
    }
    if (s.t < f.pulse) return;
    f.pulse = s.t+.43;
    const n = s.near(f.x, f.y, f.length+.23);
    for (let i=0; i<n; i++) {
      const e = s.en.items[s.qbuf[i]];
      if (e.spawnIn > 0 || !inLine(e, f, e.r+.23)) continue;
      e.slow = .8;
      s.damage(e, 3.4*s.damageScale, f.x, f.y, false, 1.3);
    }
  }
  beam(s, p, q, tint) {
    if (this.rays.length >= 12) return;
    this.rays.push({ x:p.x, y:p.y, x2:q.x, y2:q.y, tint, end:s.t+.23 });
  }
  act(s, p) {
    const t = s.trials, { rank, kind, skill } = p;
    const { tint } = skill;
    const k = (1+.36*(rank-1))*(p.empowered ? 1.7 : 1);
    const dmg = k*s.damageScale*(1+.16*s.L.world);
    const target = s.nearest(p.x,p.y,8.5);
    if (!target && kind !== 0 && kind !== 3 && kind !== 4) {
      p.time = .24;
      return;
    }
    p.time = skill.delay / (1+.1*(rank-1)); p.cast = s.t; p.empowered = false;
    this.volley++;
    if (target) p.face = Math.atan2(target.x-p.x, target.y-p.y);
    s.ring(p.x, p.y, .86, tint, .24);
    if (kind === 0) {
      t.sweep(s, 4.6 + rank);
      if (target) {
        this.beam(s, p, target, tint);
        s.damage(target, dmg*6.6, p.x, p.y, true, 1.5);
      }
    } else if (kind === 1) {
      let from = p, q = target;
      const mark = s.ids++;
      for (let i=0; q && i<rank+2; i++) {
        q.hitZ = mark;
        this.beam(s, from, q, tint);
        s.damage(q, dmg*5, from.x, from.y, false, .6);
        from = q; q = s.nearest(from.x, from.y, 4.75, mark);
      }
    } else if (kind === 2 || kind === 6) {
      const gale = kind === 6;
      const center = gale ? s : target, r = (gale ? 3.52 : 1.88)+rank*.34;
      this.beam(s, p, center, tint);
      s.ring(center.x, center.y, r, tint, .46);
      const n = s.near(center.x, center.y, r);
      for (let i=0; i<n; i++) {
        const e = s.en.items[s.qbuf[i]];
        if (e.spawnIn > 0) continue;
        if (gale) e.shield = 0;
        else e.rootedUntil = s.t+.92+.2*rank;
        s.damage(e, dmg*(gale ? 4.5 : 6), center.x, center.y, false, gale ? 14 : 0);
      }
      if (target.boss && sq(center, target) < (r+target.r)**2) s.damage(target, dmg*8, p.x, p.y, false, 0);
    } else if (kind === 3) {
      let caught = 0;
      for (let i=s.foeShots.n-1; i>=0 && caught<rank+1; i--) {
        const shot = s.foeShots.items[i];
        if (sq(s, shot)>7**2) continue;
        this.beam(s, p, shot, tint);
        s.foeShots.removeAt(i);
        caught++; this.blocked++;
      }
      if (caught) t.gainWard();
      if (target) {
        this.beam(s, p, target, tint);
        s.damage(target, dmg*(5+caught*6), p.x, p.y, false, 4);
      }
    } else if (kind === 4) {
      this.beam(s, p, s, tint);
      t.heal(s, 3*k);
      if (s.gen?.hp > 0) {
        this.beam(s, p, s.gen, tint);
        s.gen.hp = Math.min(s.gen.max, s.gen.hp+4*k);
      }
      if (target) t.pulse(s, target.x, target.y, 2.32, 4*k, .3, tint, true);
    } else {
      this.beam(s, p, target, tint);
      t.pulse(s, target.x, target.y, 2.4, 8*k, .21, tint);
      t.field(s, 'ash', target.x, target.y, 1.83+.24*rank, 2.4, k);
    }
  }
  tend(s) {
    const post = this.camp;
    if (s.t < this.nextPulse) return;
    this.nextPulse = s.t + 2.4;
    const n = this.team.length;
    const reach = post.r**2;
    if (sq(s,post) <= reach) s.trials.heal(s, 1+n);
    if (s.gen?.hp > 0 && sq(s.gen, post) <= reach) s.gen.hp = Math.min(s.gen.max,s.gen.hp+1.5*n);
    const count = s.near(post.x,post.y,post.r);
    for(let i=0;i<count;i++) {
      const e=s.en.items[s.qbuf[i]];
      if (e.spawnIn<=0) e.slow=1.6;
    }
    s.ring(post.x,post.y,post.r,0x98ffcb,.65);
  }
  update(s, dt) {
    for (let i=this.rays.length-1;i>=0;i--) if (s.t >= this.rays[i].end) this.rays.splice(i,1);
    for (let i=this.guests.length-1; i>=0; i--) {
      const p = this.guests[i];
      p.age = s.t-p.started;
      if (s.t >= p.leave) {
        released(s, p);
        this.guests.splice(i,1);
        if (!this.guests.length) this.next = s.t+4;
        continue;
      }
      if (p.age >= FREED_BREAK && !p.broken) {
        s.effect('hex_break',p.x,p.y,p.face,.82);
        p.broken = true;
      }
      if (p.age < FREED_ESCAPE) continue;
      p.scale += (.92-p.scale)*(1-Math.exp(-6*dt));
      if (sq(p,s) <= 1.42**2) { this.join(s, p); break; }
      // A guest takes a few steps closer but never claims a slot uninvited.
      if (sq(p,s) > 3.2**2 && p.age < 5) follow(p, s.x, s.y, 1.9, dt);
      else {
        p.moving = false;
        p.face = followHeading(p.face, Math.atan2(s.x-p.x,s.y-p.y),dt);
      }
    }
    if (!this.team.length) return;
    if (this.fence && this.fence.end <= s.t) this.fence = null;
    const f = this.fence;
    if (f) this.protect(s, f);
    if (this.camp) this.tend(s);
    const flank = this.order==='flank';
    for (let i=0; i<this.team.length; i++) {
      const p = this.team[i], side = i ? -1 : 1;
      p.age = s.t-p.started;
      if (f) follow(p, f.x+side*f.dy*f.length, f.y-side*f.dx*f.length, 13, dt);
      else if(this.camp || flank) {
        const centre = this.camp || s;
        const a = s.t * (flank ? 1.65 : .69);
        const r = (flank ? 3.28 : 1.86)*side;
        follow(p,centre.x+r*Math.sin(a),centre.y+r*Math.cos(a),flank?12:9,dt);
      } else {
        const speed = 5.65+Math.min(11, sq(s,p)*.33);
        const dir = s.face+side*2.08;
        follow(p, s.x+Math.sin(dir)*1.59, s.y+Math.cos(dir)*1.59, speed, dt);
      }
      if ((p.time -= flank ? 1.3*dt : dt) <= 0) this.act(s, p);
    }
  }
}
