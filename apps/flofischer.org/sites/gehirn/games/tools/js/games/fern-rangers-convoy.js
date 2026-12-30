import { MODULES, STOPS } from './fern-rangers-routes.js';
import { Outpost } from './fern-rangers-outpost.js';
import { Workshop } from './fern-rangers-workshop.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ink = { spark: '#b2ecff', money: '#ffe896', leaf: '#98efab', red: '#ff8b76' };

/**
 * An engine, its loadout and one set of road encounters live for a single
 * patrol. Targets are also in the game's normal shot grid, so enemies can
 * block fire, and a missed shot never counts towards a lock.
 */
export class Convoy {
  constructor(s, weapons) {
    this.weaponsByRank = weapons;
    this.workshop = new Workshop(s.index);
    this.outpost = s.L.rally || s.preview ? null : new Outpost(s.index);
    this.workshop.foam = s.ents.some(e=>e.type==='spitter') || s.boss?.boss==='walker';
    this.modules = { F: 0, I: 0, A: 0, D: 0, M: 0, S: 0, R: 0, V: 0 };
    this.power = 0;
    this.level = 0;
    this.charge = 20;
    this.boost = this.focus = this.armor = 0;
    this.timer = this.ice = 0;
    this.focused = false;
    this.cargo = this.rescued = this.planks = this.medals = 0;
    this.chain = this.longest = this.chainTime = this.streak = 0;
    this.bolts = [];
    this.foes = []; this.conducting = new Set();
    this.targets = [];
    this.stops = s.L.stops.map(stop => ({ ...stop, stars: 0, objects: [] }));
    this.active = null;
    for (const stop of this.stops) this.buildStop(s, stop);
    this.seals = s.boss ? 2 : 0;
    if (s.boss) {
      this.shields = [1, -1].map(side => this.target(s, null, 'coil', side * 1.48, s.boss.d, .95, .48));
      for (const t of this.shields) t.side = Math.sign(t.x);
    }
  }
  // Keep the roster for asset preparation. Activate whole waves in order
  // before they can enter the fog, well beyond shot and pickup range.
  advance(s) {
    if (!this.queue) {
      s.roster = s.ents;
      const front = [];
      for (const e of s.roster) if (e.wave >= 0) front[e.wave] = Math.min(e.d, front[e.wave] ?? Infinity);
      this.queue = s.roster.map(e => ({ e, at: (e.wave >= 0 ? front[e.wave] : e.d) - 94 }))
        .sort((a, b) => a.at - b.at);
      this.cursor = 0;
      s.ents = [];
    }
    while (this.cursor < this.queue.length && this.queue[this.cursor].at <= s.pos) {
      const { e } = this.queue[this.cursor++];
      if (e.alive) s.ents.push(e);
    }
  }
  dps(s) {
    const w = this.weaponsByRank[s.weapon];
    return Math.max(1, s.n) * w.rate * w.dmg * clamp(s.rateMul, .6, 3);
  }
  target(s, stop, item, x, d, cost, r = .55) {
    const t = { kind: 'freight', x, base: x, d, item, r, cost, alive: true, hp: 1, maxHp: 1, powered: false, stop: stop?.index };
    this.targets.push(t);
    stop?.objects.push(t);
    s.ents.push(t);
    return t;
  }
  buildStop(s, stop) {
    const { d, side } = stop;
    const add = (kind, x, z, cost = 0, r) => this.target(s, stop, kind, x * side, d + z, cost, r);
    switch (stop.type) {
      case 'rescue':
        add('engine', 1.45, 24, .69);
        stop.cage = s.ents.find(e => e.kind === 'cage' && e.d === d + 24);
        break;
      case 'wall':
        for (const i of [-1, 0, 1]) add('wall', i * 2, 26, i === 1 ? .81 : i ? .38 : .55, .97);
        break;
      case 'fuse':
        for (let i = 0; i < 4; i++) add('fuel', (i % 2 ? -1 : 1) * (1.3 - i * .24), 17 + 3.2 * i, .18, .45);
        break;
      case 'bridge':
        for (const [i, x] of [-1.22, 1.22, -.9].entries()) add('plank', x, 11 + i * 10);
        add('gap', 1.5, 42);
        break;
      case 'convoy': add('coach', 0, 23, .6, .76); break;
      case 'switch': {
        const node = add('relay', -1.32, 19, .45);
        node.laser = s.ents.find(e => e.kind === 'laser' && e.d === d + 31);
        break;
      }
      case 'train':
        add('escort', -1.56, 22, .28, .62);
        add('escort', 1.56, 22, .28, .62);
        add('locomotive', 0, 34, .6, .88);
        break;
      case 'split': add('prism', .9, 15); break;
      case 'bargain': add('deal', 1.5, 24); break;
      case 'raid': add('raider', .8, 24, .62, .7); break;
      case 'cache':
        for (const [i, x] of [-1.4, .45, 1.46].entries()) add('safe', x, 14 + i * 8, .21, .5);
        break;
    }
  }
  message(s, text, color = ink.money, life = 1.35) {
    this.notice = { until: s.t + life, text, color };
  }
  energize(n) { this.charge = Math.min(100, this.charge + n * (1 + .26 * this.modules.V)); }
  ignite(s) {
    if (this.boost > 0 || s.result || this.charge < 100) return false;
    this.charge = 0;
    this.boost = 3.3 + .8 * this.modules.V;
    this.message(s, 'OVERDRIVE  ×2', ink.spark);
    s.sound.play('upgrade');
    s.shake = Math.max(s.shake, .28);
    return true;
  }
  fit(s, id, ranks = 1) {
    const m = MODULES[id];
    this.modules[id] = Math.min(3, this.modules[id] + ranks);
    this.power += ranks;
    this.level = this.power >= 5 ? 3 : this.power >= 3 ? 2 : 1;
    this.energize(14);
    if (id === 'R') this.armor += ranks * 2;
    if (id === 'M') this.rescue(s, 2 * ranks);
    this.message(s, m.name + ' ' + ['','I','II','III'][this.modules[id]] + ' · ' + m.effect, m.color, 2.4);
    s.sound.play('upgrade');
  }
  gate(s, gate) {
    if (!gate.module || s.n <= 0) return;
    this.fit(s, gate.module, gate.forged ? 2 : 1);
    this.workshop.starter();
    this.outpost?.gate(s);
    if (gate.forged) this.reward(s, 1);
  }
  reward(s, n) {
    this.cargo += n; s.score += 45 * n; this.energize(6 * n);
  }
  rescue(s, n) {
    this.rescued += n;
    s.n = Math.min(500, s.n + n);
    s.syncSlots();
    s.countPop = 1;
    s.visual('reinforcement', { x: s.px, d: s.pos, count: n });
  }
  absorb(s) {
    if (s.buffs.bubble > 0) return false;
    if (this.armor > 0) {
      this.armor--; s.sound.play('hit', 100);
      this.message(s, 'Armour blocked a hit', ink.spark);
      return true;
    }
    this.chain = 0;
    return false;
  }
  defeated(s, e) {
    if (e.kind === 'cage') {
      this.rescued += e.v; this.reward(s, 2);
      const stop = this.stops.find(l => l.cage === e);
      if (stop) this.award(s, stop);
    }
    if (e.kind !== 'enemy') return;
    this.chain++; this.streak++; this.chainTime = 2.2;
    this.longest = Math.max(this.longest, this.chain);
    this.energize(e.type === 'boss' ? 100 : this.chain % 10 ? 1.55 : 9);
    if (this.chain % 10 === 0) { this.reward(s, 1); s.sound.play('coin', 150); }
    if (this.modules.M && this.streak % 8 === 0) this.rescue(s, this.modules.M);
    if (this.active?.type === 'rush' && e.wave === this.active.wave) {
      this.active.stars++;
      if (this.active.stars >= 14 + s.world * 3) this.award(s, this.active);
    }
  }
  award(s, stop) {
    if (stop.medal) return;
    stop.medal = true; this.medals++; this.reward(s, 2);
    s.sound.play('good', 160);
  }
  // The number painted on a case is fixed when it enters firing range. The
  // player keeps the full benefit of later recruits, focus and overdrive.
  powerUp(s, t) {
    t.powered = true;
    const dps = this.dps(s);
    t.maxHp = t.hp = Math.max(1, Math.ceil(dps * t.cost));
  }
  hit(s, t, damage) {
    if (!t.alive || !t.cost) return;
    if (!t.powered) this.powerUp(s, t);
    const stop = this.stops[t.stop];
    if (t.item === 'locomotive' && stop.objects.some(o => o.item === 'escort' && o.alive)) damage *= .1;
    t.hp -= damage * (1 + this.modules.D * .24);
    t.hitAt = s.t;
    if (t.hp > 0) return;
    t.alive = false;
    this.reward(s, 1);
    s.spray(t.x, t.d, .5, ink.money, 12, 2.7);
    s.sound.play('coin', 150);
    switch (t.item) {
      case 'wall':
        if (t.cost > .7) this.fit(s, 'D');
        else this.armor++;
        break;
      case 'relay':
        if (t.laser) t.laser.alive = false;
        this.award(s, stop); this.charge = 100;
        this.message(s, 'Fence off · Boost ready', ink.spark);
        break;
      case 'coach':
        this.fit(s, 'S'); this.award(s, stop); break;
      case 'engine':
        this.fit(s, 'V'); this.award(s, stop); break;
      case 'raider':
        this.reward(s, 3); this.award(s, stop);
        this.message(s, 'Cargo recovered  +3'); break;
      case 'escort': this.armor++; break;
      case 'locomotive':
        this.award(s, stop); this.fit(s, 'R'); s.explode(t.x, t.d, 5); break;
      case 'safe':
        stop.stars++;
        if (stop.stars === 3) {
          this.reward(s, 6); this.award(s, stop); this.fit(s, 'A'); s.grenades++;
          this.message(s, 'JACKPOT · Arc + grenade');
        }
        break;
      case 'fuel':
        this.award(s, stop);
        for (const o of stop.objects) if (o.alive) o.fuse = .12 * Math.abs(t.d - o.d) / 3.2;
        s.explode(t.x, t.d, 4.2, Math.max(8, t.maxHp * 1.6));
        break;
      case 'coil':
        t.discharge = {phase:'incoming', time:0, hold:0, x:t.x, z:t.d-s.pos};
        s.boss.coreOpen = Math.max(3, s.boss.coreOpen);
        s.boss.frozen = .55;
        this.charge = 100;
        this.message(s, t.side < 0 ? 'Move left · Catch the charge' : 'Move right · Catch the charge', ink.spark,2.4);
        break;
    }
  }
  // A coil releases a charge into its own lane. Parking it there keeps the
  // counter possible even if a player first has to dodge a warning. A short
  // hold distinguishes a catch from crossing lanes on the way to safety.
  counter(s, dt) {
    const boss = s.boss;
    const distance = boss.d - s.pos;
    if (!boss.alive || distance > 36) return;
    if (!this.briefed) {
      this.briefed = true;
      this.message(s,'Shoot both coils · Catch the blue sparks',ink.spark,3);
    }
    for (const t of this.shields) {
      const o=t.discharge;
      if (!o) continue;
      o.time += dt;
      const x=t.side*1.86;
      if (o.phase === 'incoming') {
        const f=Math.min(1,o.time/.96);
        o.x=t.x+(x-t.x)*f;
        o.z=3.55+(t.d-s.pos-3.55)*(1-f);
        o.y=.8+Math.sin(Math.PI*f)*2+(1-f)*.7;
        if(f===1){o.phase='catch';o.time=0;}
      } else if (o.phase==='catch') {
        o.hold=s.px*t.side>.88 ? o.hold+dt : 0;
        o.y=.84+.16*Math.sin(o.time*7);
        if(o.hold<.23)continue;
        o.phase='return';o.time=0;
        this.charge=100;
        s.sound.play('upgrade');
        s.spray(o.x,s.pos+o.z,.9,ink.spark,14,2);
      } else {
        const f=Math.min(1,o.time/.46);
        o.x=x+(boss.x-x)*f; o.z=3.55+(distance-3.55)*f;
        o.y=.86+f+.96*Math.sin(f*Math.PI);
        if(f<1)continue;
        this.seals--;
        t.discharge=null;
        boss.coreOpen=4.5;
        boss.frozen=Math.max(.56,boss.frozen);
        boss.attackT=Math.max(.72,boss.attackT);
        s.sound.play('boom',80);
        s.spray(boss.x,boss.d,1.35,ink.money,20,3.8);
        s.shake=Math.max(s.shake,.42);
        this.reward(s,3);
        this.message(s,this.seals?'One shield left · Switch sides':'Core open · Boost now',ink.money,2);
      }
    }
  }
  cross(s, t) {
    const stop = this.stops[t.stop], z = t.d - s.pos;
    const inside = Math.abs(t.x - s.px) <= .84;
    if (t.item === 'plank' && inside && z <= .6 && z > -.65) {
      this.planks++; t.alive = false; this.energize(6); s.sound.play('coin');
      this.message(s, 'Bridge beams  ' + this.planks + ' / 2', ink.money, .82);
    }
    if (z > 0 || !t.alive) return;
    if (t.item === 'gap') {
      if (s.px * stop.side > 0) {
        if (this.planks >= 2) {
          const n = Math.min(24, Math.max(3, Math.round(s.n * .35)));
          this.rescue(s, n); this.award(s, stop);
          this.message(s, 'Bridge open  +' + n + ' Rangers', ink.leaf);
        } else s.hurt(Math.max(1, Math.ceil(s.n * .2)), 'The unfinished bridge split the convoy');
      } else { this.armor++; this.message(s, 'Detour · +1 armour', ink.leaf); }
      this.planks = 0;
    } else if (t.item === 'deal') {
      if (s.px * stop.side > 0 && s.n > 1) {
        const cost = Math.min(s.n - 1, Math.ceil(s.n / 4));
        s.loseSoldiers(cost, 'The workshop needs a crew');
        if (s.weapon + 1 < this.weaponsByRank.length) s.weapon++; else s.rateMul *= 1.35;
        this.award(s, stop);
        this.message(s, 'Workshop crew −' + cost + ' · Weapon up');
      } else { this.charge = 100; this.message(s, 'Free Boost', ink.spark); }
    } else if (t.item === 'raider') {
      const loss = Math.min(this.cargo, 4);
      this.cargo -= loss; s.score = Math.max(0, s.score - loss * 45);
      this.message(s, 'Raider escaped  −' + loss + ' cargo', ink.red);
    } else if (t.item === 'wall' && Math.round(clamp(s.px, -2, 2) / 2) * 2 === t.x) {
      s.hurt(Math.ceil(s.n * .22), 'The armoured wall stopped your convoy');
      stop.crashed = true;
    }
    t.alive = false;
  }
  update(s, dt) {
    this.boost = Math.max(0, this.boost - dt);
    this.focus = clamp(this.focus + (this.focused ? 1 : -1) * dt * 6, 0, 1);
    this.ice -= dt; this.timer -= dt;
    if ((this.chainTime -= dt) <= 0) this.chain = 0;
    while (this.bolts.length && this.bolts[0].end < s.t) this.bolts.shift();
    if (s.result) return;
    for (const stop of this.stops) {
      const ahead = stop.d - s.pos;
      if (!stop.introduced && ahead < 5) {
        stop.introduced = true;
        this.active = stop;
        this.message(s, STOPS[stop.type], ink.spark, 3.2);
      }
      if (!stop.closed && ahead + stop.length < 0) {
        stop.closed = true;
        if (stop.type === 'wall' && !stop.crashed) this.award(s, stop);
        if (stop === this.active) this.active = null;
      }
    }
    for (const t of this.targets) {
      if (!t.alive) continue;
      if (t.item === 'coil') {
        if (!s.boss.alive) { t.alive = false; continue; }
        t.d = s.boss.d - 1.7;
        t.x = clamp(s.boss.x*.38 + t.side * (s.boss.r + .28), -2.23, 2.23);
        // Keep a comeback possible after a large loss in the final volley.
        if (t.powered && t.hp > 2*this.dps(s)) t.hp = Math.ceil(2*this.dps(s));
      }
      const z = t.d - s.pos;
      if (z > 44) continue;
      if (!t.powered && t.cost && z <= 36) this.powerUp(s, t);
      if (t.item === 'coach' || t.item === 'raider') {
        t.x = 1.65 * Math.sin(s.t * (t.item === 'raider' ? 2.15 : 1.35) + t.base);
      }
      if (t.fuse != null && (t.fuse -= dt) <= 0) this.hit(s, t, Infinity);
      if (t.alive && z < .7 && t.item !== 'coil') this.cross(s, t);
    }
    if (this.seals) this.counter(s,dt);
    this.weapons(s);
    this.workshop.update(s,dt);
  }
  bolt(s, from, to, color, size) {
    if (this.bolts.length >= 32) return;
    this.bolts.push({ x: from.x, d: from.d, mount:from.mount, x1: to.x, d1: to.d, color, size, end: s.t + .14 });
  }
  weapons(s) {
    // All secondary weapons share one bounded pulse. No per-bullet crowd scan.
    if (!this.level || this.timer > 0 || s.n < 1) return;
    const m = this.modules, boost = this.boost > 0;
    this.timer = boost ? .13 : .26;
    const origin = { x: s.px, d: s.pos + 1.25 };
    const damage = Math.max(.85, this.dps(s) * .043);
    let front = null, near = 28;
    const foes = this.foes; foes.length = 0;
    for (const e of s.ents) {
      if (!e.alive || e.kind !== 'enemy') continue;
      const z = e.d - s.pos, dx = Math.abs(e.x - s.px);
      if (z < .2 || z > 28) continue;
      foes.push(e);
      if (dx <= e.r + .54 && z < near) { front = e; near = z; }
    }
    const strike = (e, k, color, width, from = origin) => {
      if (!e.alive) return;
      this.bolt(s, from, e, color, width);
      s.hit(e, { dmg: damage * k, heft: 2 });
    };
    if (front) strike(front, this.level * .6, ink.money, .042);
    if (front && m.I && this.ice <= 0) {
      this.ice = 1.65;
      for (const e of foes) if (e.alive && Math.abs(e.d - front.d) < 1.65 && Math.abs(e.x - front.x) < 1.4) {
        e.frozen = Math.max(e.frozen, e.type === 'boss' ? .22 : .54 + .23 * m.I);
        this.bolt(s, front, e, MODULES.I.color, .07);
      }
    }
    if (front && m.A) {
      const seen = this.conducting; seen.clear(); seen.add(front);
      let prev = front;
      for (let i = 0; i < 1 + m.A; i++) {
        let target = null, best = m.I ? 10 : 6;
        for (const e of foes) if (e.alive && !seen.has(e)) {
          const d = (e.x - prev.x) ** 2 + (e.d - prev.d) ** 2;
          if (d < best) { best = d; target = e; }
        }
        if (!target) break;
        strike(target, .82, MODULES.A.color, .067, prev);
        seen.add(target); prev = target;
      }
    }
    let penetrated = 0, flamed = 0;
    for (const e of foes) {
      if (!e.alive) continue;
      const z = e.d - s.pos, dx = Math.abs(e.x - s.px);
      if (m.D && dx < .38 + e.r && penetrated < 1 + m.D) {
        if (e.shield > 0) e.shield = Math.max(0, e.shield - damage * m.D);
        strike(e, 1 + m.D * .25, MODULES.D.color, .085); penetrated++;
      }
      if (m.R && z < 2 && dx < e.r + .9) strike(e, 3 * m.R, MODULES.R.color, .2);
      if (m.F && z < 6 + m.F && dx < z * .29 + .48 && flamed++ < 10) {
        const thaw = e.frozen > 0;
        strike(e, thaw ? 2.2 : .9, MODULES.F.color, .14);
        if (thaw) e.frozen = 0;
      }
    }
    if (m.S) {
      for (const side of [-1, 1]) {
        let best = null, depth = 22;
        for (const e of foes) if (e.alive && (e.x - s.px) * side > .6 && e.d - s.pos < depth) { best = e; depth = e.d - s.pos; }
        if (best) strike(best, .72 * m.S, MODULES.S.color, .048);
      }
    }
  }
  throughPrism(s, shots, i, prev, d) {
    const stop = this.active;
    if (!stop || stop.type !== 'split') return;
    const prism = stop.objects[0];
    if (!prism.alive || prev >= prism.d || d < prism.d || Math.abs(shots.x[i] - prism.x) > .84) return;
    for (const side of [-1, 1]) shots.add(shots.x[i] + side * 1.13, prism.d + .1, shots.dmg[i] * .7, shots.life[i], shots.heft[i], 1);
    if (++stop.stars === 6) this.award(s, stop);
  }
  summary(s) {
    const c = this.cargo, m = this.medals;
    s.result.reason += ' Cargo ' + c + ' · Routes ' + m + '/' + this.stops.length + ' · Best chain ' + this.longest + '.';
    Object.assign(s.result.stats, { convoyCargo: c, convoyRescued: this.rescued, convoyMedals: m, convoyMerges:this.workshop.merged });
    if (this.outpost?.claimed) {
      s.result.stats.outpostRescues = 1;
      if (this.outpost.gold) s.result.stats.outpostPennants = 1;
      s.result.reason += this.outpost.gold && s.result.won ? ' Gold pennant earned!' : ' Outpost rescued.';
    }
    if(this.workshop.merged)s.result.reason+=' Merges '+this.workshop.merged+'.';
  }
}
