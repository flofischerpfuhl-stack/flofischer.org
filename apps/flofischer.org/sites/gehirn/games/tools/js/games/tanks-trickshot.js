import { W, H, T } from './tanks-levels.js';
import { BELTS } from './tanks-trickshot-levels.js';

const dist2 = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const pos = p => Math.floor(p.y) * W + Math.floor(p.x);
const OPEN = T.FLOOR;
const LIMIT = 7;
// A rebound changes velocity. An encountered piece consumes the shot.
export const REBOUND = 1;

export const GOALS = { duel: 'Clear the board', race: 'Collect the flags', salvo: 'Hit in order',
  hold: 'Claim the ring', banks: 'Bank into stars', boss: 'Championship' };

export class Trickshot {
  constructor(s) {
    this.mode = s.L.mode;
    this.pieces = s.L.pieces.map(p => ({ ...p, used: false, hit: -1, cool: 0 }));
    this.cells = new Array(W * H);
    this.shutters = []; this.lenses = []; this.drums = []; this.hoops = [];
    this.count = 0; this.total = 0;
    this.clock = this.protect = 0;
    this.shield = this.drill = this.chain = this.longest = this.banks = this.tricks = 0;
    this.phase = 0; this.lastHit = -10;
    this.nextDoor = 4.65;
    this.open = false;
    this.detect = { x: 0, y: 0, vx: 0, vy: 0 };
    for (const p of this.pieces) {
      this.cells[p.cell] = p;
      switch (p.kind) {
        case 'flag': if (this.mode === 'race') this.total++; break;
        case 'star': if (this.mode === 'banks') this.total++; break;
        case 'bell': if (this.mode === 'salvo') this.total++; break;
        case 'hill': this.hill = p; this.total = 6; break;
        case 'emitter': p.next = 4 + 1.65 * this.lenses.length; this.lenses.push(p); break;
        case 'portal': this.hoops.push(p); break;
        case 'shutter': this.shutters.push(p); break;
        case 'drum': this.drums.push(p); break;
      }
    }
    if (this.hoops.length === 2) {
      this.hoops[0].to = this.hoops[1].cell;
      this.hoops[1].to = this.hoops[0].cell;
    }
  }
  get goal() { return GOALS[this.mode]; }
  done(s) {
    if (this.total) return this.count >= this.total;
    return s.tanks.every(t => !t.team || !t.alive);
  }
  summary(s) {
    const { result } = s;
    if (result.won) result.reason = this.goal + ' · ' + (s.t - s.readyT).toFixed(1) + 's · Gold under ' + s.L.par + 's.';
    if (result.won && (this.banks || this.tricks)) result.reason += ' Banks ' + this.banks + ' · Tricks ' + this.tricks + '.';
    result.stats.trickshotBanks = this.banks;
    result.stats.trickshotCombos = this.longest;
    result.stats.trickshotWins = result.won ? 1 : 0;
  }
  message(s, text, life = 1.45) {
    this.toast = { text, until: s.t + life };
  }
  bonus(s, p, text, score) {
    this.tricks++; s.score += score;
    p.hit = s.t;
    s.fx.push({ kind: 'pop', x: p.x, y: p.y, t: 0, max: .89, text });
    s.sound.play('coin', 70);
    s.spark(p.x,p.y);
  }
  stopHit(s) {
    if (this.protect > 0) return true;
    if (this.shield < 1) return false;
    this.shield--; this.protect = .8;
    this.bonus(s,s.player,'BLOCK',0);
    s.buzz(25);
    return true;
  }
  hit(s, tk, source) {
    if (!tk.team || !source || source.team !== 0) return;
    this.chain = s.t - this.lastHit < 3.5 ? this.chain + 1 : 1;
    this.lastHit = s.t; this.longest = Math.max(this.longest, this.chain);
    if (source.banks) {
      this.banks++;
      this.bonus(s, tk, source.banks > 1 ? 'DOUBLE BANK' : 'BANK', 100 * Math.min(source.banks, 4));
    }
    if (this.chain > 1) {
      this.message(s,'Combo  ×' + this.chain,1.05);
      s.score += this.chain * 25;
    }
  }
  openGate(s, blue) {
    for (const p of this.pieces) {
      if (p.used || (blue ? p.kind !== 'vault' : p.kind !== 'door' && p.kind !== 'bridge')) continue;
      p.used = true; p.hit = s.t;
      s.grid[p.cell] = OPEN;
      s.rev++; s.distT = 0; s.spark(p.x, p.y);
    }
    this.message(s, blue ? 'Blue gate open' : 'Gold route open');
  }
  contact(s, p, ball, mine = false) {
    const bank = mine || ball?.banks > 0;
    switch (p.kind) {
      case 'drum':
        if (p.fuse == null) p.fuse = mine ? .16 : .58;
        else p.fuse = Math.min(p.fuse, .15);
        s.sound.play('pin', 60);
        return;
      case 'bank': case 'star':
        if (!bank) {
          this.message(s,p.kind === 'star' ? 'Bounce the shot first' : 'Try a bank shot or a mine');
          p.hit = s.t; s.spark(p.x,p.y); return;
        }
        if (p.kind === 'star') {
          if (mine) return;
          if (this.mode === 'banks') this.count++;
          this.shield = Math.min(2, this.shield+1);
          this.banks++;
          this.bonus(s, p, 'STAR', 250);
        } else {
          this.openGate(s,true); this.bonus(s,p,'UNLOCK',120);
        }
        break;
      case 'switch': this.openGate(s,false); this.bonus(s,p,'OPEN',70); break;
      case 'emitter': this.bonus(s,p,'OFF',120); break;
      case 'bell':
        if (Number(p.key) !== this.count + 1) {
          this.message(s,'Aim for ' + (this.count+1) + ' first');
          p.hit = s.t; s.spark(p.x,p.y); return;
        }
        this.count++; this.bonus(s,p,p.key + ' ✓',140);
        break;
      default: return;
    }
    p.used = true;
  }
  blast(s,x,y,r) {
    for (const p of this.pieces) {
      if (p.used || (p.x-x)**2 + (p.y-y)**2 > (r+.22)**2) continue;
      if (p.kind === 'drum' || p.kind === 'bank' || p.kind === 'switch' || p.kind === 'emitter') this.contact(s,p,null,true);
    }
  }
  fresh(s, ball) {
    ball.banks = 0; ball.hops = 0; ball.last = -1;
    if (ball.team === 0 && this.drill > 0) {
      ball.drill = true; ball.bounces++; this.drill--;
    }
  }
  // This is the same tile test for the guide, rivals and live shells. Probes
  // modify only the travelling ray, never the level, score or sound state.
  cross(s, ball, probe = false) {
    const cell = pos(ball);
    if (ball.last === cell) return null;
    ball.last = -1;
    const p = this.cells[cell];
    if (!p || p.used) return null;
    const dx = ball.x - p.x, dy = ball.y - p.y;
    if (p.kind === 'slash' || p.kind === 'backslash') {
      const dir = p.kind === 'slash' ? -1 : 1;
      if (Math.abs(dy - dir * dx) > .082 || Math.abs(ball.vy - dir * ball.vx) < .001) return null;
      const vx = ball.vx;
      ball.vx = dir * ball.vy; ball.vy = dir * vx;
      ball.last = cell; ball.banks++; ball.hops++; ball.renderFrom = null;
      if (!probe) { s.spark(p.x,p.y); s.sound.play('hit',80); p.hit = s.t; }
      return ball.hops > LIMIT ? p : null;
    }
    if (dx * dx + dy * dy > .45 ** 2) return null;
    if (p.kind === 'portal') {
      const peer = this.cells[p.to];
      if (!peer || ++ball.hops > LIMIT) return p;
      ball.x = peer.x + dx; ball.y = peer.y + dy;
      ball.last = p.to; ball.renderFrom = null;
      if (!probe) {
        p.hit = peer.hit = s.t;
        s.spark(ball.x,ball.y); s.sound.play('pin',80);
      }
      return null;
    }
    if (p.kind === 'drum' || (ball.team === 0 && (p.kind === 'bank' || p.kind === 'switch' ||
        p.kind === 'bell' || p.kind === 'star' || p.kind === 'emitter'))) {
      if (!probe) this.contact(s,p,ball);
      return p;
    }
    return null;
  }
  bore(s, x, y) {
    const cell = Math.floor(y)*W + Math.floor(x);
    s.grid[cell] = T.FLOOR; s.rev++; s.distT = 0;
    s.fx.push({kind:'crate', x:Math.floor(x)+.5, y:Math.floor(y)+.5, t:0, max:.6});
    s.sound.play('hit',50);
  }
  // Live shells, the dotted aiming line and rival probes all cross the
  // same tiles, starting with the muzzle's fractional step. A fixed .1
  // stride alone drifts at shallow angles and after a mirror or portal.
  step(s, ball, h, probe=false) {
    const x = ball.x + ball.vx*h, y = ball.y + ball.vy*h;
    const t = s.tile(x,y);
    if (t === T.WALL || (t === T.CRATE && !ball.drill)) {
      const a = s.tile(x,ball.y), b = s.tile(ball.x,y);
      const hx = a === T.WALL || (a === T.CRATE && !ball.drill);
      const hy = b === T.WALL || (b === T.CRATE && !ball.drill);
      if (hx || !hy) ball.vx *= -1;
      if (hy || !hx) ball.vy *= -1;
      ball.bounces--; ball.banks++; ball.renderFrom = null;
      return REBOUND;
    }
    if (!probe && t === T.CRATE && ball.drill) this.bore(s,x,y);
    ball.x = x; ball.y = y;
    if (s.result) return null;
    return this.cross(s,ball,probe);
  }
  trace(s, tk, ang, bounces, maxLen, guide = false, cells = s.indexTargets(tk,guide), speed = 6.2) {
    const ray = this.detect;
    ray.x = tk.x; ray.y = tk.y;
    ray.vx = Math.cos(ang)*speed; ray.vy = Math.sin(ang)*speed;
    ray.team = tk.team; ray.last = -1; ray.hops = 0; ray.banks = 0;
    ray.drill = !tk.team && this.drill > 0;
    ray.bounces = bounces + (ray.drill ? 1 : 0);
    const out = guide ? { pts: [], bounceAt: -1, self: false, drill: ray.drill } : (this.report ||= {});
    out.hit = null; out.len = 0;
    const start = tk.boss ? tk.r+.2 : .62;
    const dt = (tk.team && this.clock > 0 ? .44 : 1)/60;
    let left = speed*(start/speed), age=0, nextDot=start+.35;
    while (out.len < maxLen) {
      if (left <= 1e-6) { left = speed*dt; age += dt; }
      const step = Math.min(.1,left);
      left -= step;
      out.len += step;
      const stop = this.step(s,ray,step/speed,true);
      if (guide && ray.banks && out.bounceAt < 0) out.bounceAt = out.pts.length;
      if (stop === REBOUND) {
        if (ray.bounces < 0) break;
        continue;
      }
      if (stop) {
        if (guide) {
          out.hit = { x:stop.x, y:stop.y, r:.36, piece:stop };
          out.pts.push([ray.x,ray.y]);
        }
        break;
      }
      if (!age) continue;
      if (guide && out.len >= nextDot) {
        out.pts.push([ray.x,ray.y]);
        nextDot += .4;
      }
      const mask = cells[pos(ray)];
      const target = mask && s.sightHit(mask,ray.x,ray.y,tk,age<.25,guide);
      if (target) {
        out.hit = target;
        if (guide) { out.self = target === tk; out.pts.push([ray.x,ray.y]); }
        return out;
      }
      if (guide) for (const m of s.mines) if (m.alive && dist2(ray,m) < .31 ** 2) {
        out.hit = { x:m.x,y:m.y,r:.36 }; return out;
      }
    }
    return out;
  }

  floor(s, tank, dt) {
    if (tank.boss || tank.under || !tank.alive) return;
    const p = this.cells[pos(tank)];
    if (p?.kind !== 'portal') tank.hoop = -1;
    if (!p || p.used) return;
    if (p.kind === 'belt') {
      const [x,y] = BELTS[p.key];
      tank.x += x * 1.52 * dt; tank.y += y * 1.52 * dt;
      s.collideGrid(tank);
      return;
    }
    if (dist2(p, tank) > .67 ** 2) return;
    if (p.kind === 'portal') {
      const peer = this.cells[p.to];
      if (!peer || tank.hoop === p.cell || s.t < tank.coolPortal) return;
      if (s.tanks.some(other => other !== tank && other.alive && !other.under && dist2(other,peer) < (other.r+tank.r+.18)**2)) return;
      tank.hoop = peer.cell; tank.coolPortal = s.t + .52;
      tank.x = peer.x; tank.y = peer.y; p.hit = peer.hit = s.t;
      tank.think = 0; s.distT = 0;
      s.puff(p.x,p.y,.71); s.puff(peer.x,peer.y,.71); s.sound.play('upgrade',120);
      return;
    }
    if (tank.team) return;
    switch (p.kind) {
      case 'flag': this.count++; this.bonus(s,p,'FLAG',175); break;
      case 'shield':
        this.shield = Math.min(2,this.shield+1); this.bonus(s,p,'SHIELD',60); break;
      case 'drill':
        this.drill += 3; this.bonus(s,p,'DRILL ×3',60); break;
      case 'clock':
        this.clock += 4.5; this.bonus(s,p,'SLOW',60); break;
      case 'switch': this.contact(s,p,null); return;
      default: return;
    }
    p.used = true;
  }
  doors(s) {
    const closing = this.open;
    if (closing) {
      for (const p of this.shutters) {
        for (const o of s.tanks) if (o.alive && !o.under && Math.abs(o.x-p.x) < o.r+.51 && Math.abs(o.y-p.y) < o.r+.51) return;
        for (const b of s.shells) if (b.alive && pos(b) === p.cell) return;
        for (const m of s.mines) if (m.alive && pos(m) === p.cell) return;
      }
    }
    this.open = !closing;
    this.nextDoor = s.t + 3.2;
    for (const p of this.shutters) {
      s.grid[p.cell] = this.open ? OPEN : T.WALL;
      p.hit = s.t;
    }
    s.rev++; s.distT = 0; s.sound.play('click',150);
  }
  beam(s, x, y, angle, reach, warning, r) {
    const dx = Math.cos(angle)*.1, dy = Math.sin(angle)*.1;
    let x2 = x, y2 = y;
    for (let i=0; i<reach*10; i++) {
      const tile = s.tile(x2+dx,y2+dy);
      if (tile === T.WALL || tile === T.CRATE) break;
      x2 += dx; y2 += dy;
    }
    s.warn.push({kind:'beam',x,y,x2,y2,r,t:warning,max:warning});
  }
  restage(s) {
    const b = s.boss;
    if (b.under || !b.alive || this.phase >= 2 || b.hp > b.maxHp * (this.phase ? .32 : .68)) return;
    ++this.phase;
    this.message(s, this.phase === 1 ? 'Half-time · return volley' : 'Final volley');
    const p = s.player, a = Math.atan2(p.y - b.y, p.x - b.x);
    switch (b.boss) {
      case 'klonk':
        for (let j=-1;j<=1;j++) s.warn.push({ kind:'shell', x:p.x+j*2.7, y:p.y, r:1.04, t:2+j*.24, max:2+j*.24 });
        break;
      case 'drill':
        for (let j=0;j<2;j++) {
          const t = 1.65+j*.9;
          s.warn.push({kind:'shell',x:p.x+p.vx*j,y:p.y+p.vy*j,r:1.65,t,max:t});
        }
        break;
      case 'walker':
        for (const dir of [-1,0,1]) this.beam(s,b.x,b.y,a+dir*.39,18,1.68+dir*.27,.26);
        break;
      case 'mothership':
        for (let i=0;i<4;i++) this.beam(s,b.x,b.y,a+i*Math.PI/2,23,1.93,.36);
        break;
    }
  }
  update(s, dt) {
    this.protect = Math.max(0, this.protect - dt);
    this.clock = Math.max(0, this.clock - dt);
    if (this.shutters.length && s.t >= this.nextDoor) this.doors(s);
    for (const p of this.drums) {
      if (p.used || p.fuse == null || (p.fuse -= dt) > 0) continue;
      p.used = true;
      s.blast(p.x,p.y,2.1);
    }
    for (const p of this.lenses) {
      if (p.used || p.next > s.t) continue;
      const a = Math.atan2(s.player.y-p.y,s.player.x-p.x);
      this.beam(s,p.x,p.y,a,10.5,1.42,.19);
      p.next = s.t + 5.3; p.hit = s.t;
    }
    if (this.hill) {
      this.contested = s.tanks.some(t => t.team && t.alive && !t.under && dist2(t,this.hill) < 1.95 ** 2);
      this.claiming = !this.contested && dist2(s.player,this.hill) < 1.95 ** 2;
      if (this.claiming) this.count = Math.min(this.total, this.count + dt);
    }
    if (s.boss) this.restage(s);
  }
}
