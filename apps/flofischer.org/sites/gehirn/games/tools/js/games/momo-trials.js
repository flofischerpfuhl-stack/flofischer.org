import { ArchiveSiege } from './momo-siege.js';
import { LeafDisc } from './momo-disc.js';
import { Fieldwork } from './momo-trails.js';
import { Companions } from './momo-companions.js';

const TAU = 2 * Math.PI;
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const bounded = (n, lo, hi) => n < lo ? lo : n > hi ? hi : n;
const HEAL = '#91ffc1', GOLD = '#ffe296', CYAN = '#89eeff';

export const GIFTS = {
  ember: { name: 'Meteor', icon: 'ember', color: '#ffa45e', hex: 0xff922e, help: 'Drop seven meteors and ignite the ground' },
  green: { name: 'Grove', icon: 'green', color: '#a3f489', hex: 0x94ea5f, help: 'Grow a healing grove that roots pursuers' },
  tide: { name: 'Maelstrom', icon: 'tide', color: '#8de8ff', hex: 0x49cfff, help: 'Pull enemies and sparks into a tidal vortex' },
};

// Relics occupy their own slots. A level can still offer its usual moves,
// evolutions, fossils and workshop cards regardless of these choices.
export const RELICS = {
  wing: ['Swift feather', 'Hold a third dash. Refill 25% faster.', 'wind', '#9feaff'],
  comet: ['Twin comet', 'Dash again within 2s for a second burst.', 'star', '#ffe875'],
  mirror: ['Glass bell', 'Perfect dodges return a shockwave.', 'chime', '#d2c1ff'],
  magnet: ['North stone', 'Each dash pulls in nearby sparks.', 'magnet', '#88d5ff'],
  ice: ['Winter seed', 'Dashes freeze. Break the ice with a hit.', 'frost', '#99eeff'],
  thunder: ['Cloud flint', 'Every sixth rescue calls lightning.', 'zap', '#ffe06b'],
  dusk: ['Dusk pearl', 'A shadow repeats your dash after 1s.', 'night', '#e1a6ff'],
  crown: ['Echo crown', 'Powers repeat at half strength.', 'drones', '#ffbcf4'],
  moss: ['Heart moss', 'Recover 4 HP every eight rescues.', 'snacks', '#a8fa93'],
  ward: ['Gate seal', 'Earn a shield every 10 rescues in a row.', 'armour', '#7edfff'],
  sun: ['Sun dial', 'Fill your nature power 45% faster.', 'light', '#ffc376'],
  lens: ['Prism lens', 'Break shields with a dash. Hit bosses harder.', 'ore', '#a5f2d3'],
};
const KEYS = Object.keys(RELICS);
export const PACTS = [
  ['wing', 'comet', 'Tailwind', 'Consecutive dashes restore half a charge.'],
  ['ice', 'thunder', 'Thundersnow', 'Lightning freezes nearby foes.'],
  ['mirror', 'ward', 'Looking glass', 'Perfect dodges restore a shield.'],
  ['moss', 'magnet', 'Home soil', 'Each dash heals inside a nature field.'],
  ['dusk', 'lens', 'Eclipse', 'Shadows double their reach.'],
  ['sun', 'crown', 'Sun corona', 'Repeated powers reach full strength.'],
];

export const AURAS = [
  { title: 'RUSH', color: 0xff8045 }, { title: 'HEX', color: 0xfa77c4 },
  { title: 'WARD', color: 0x70d7ff }, { title: 'CHIME', color: 0xffdc5b },
];

export class Trials {
  constructor(s) {
    this.gift = GIFTS[s.nature];
    this.work = new Fieldwork(s);
    this.siege = s.gen ? new ArchiveSiege() : null;
    this.relics = Object.create(null);
    this.pacts = new Set();
    this.pending = 0; this.draft = 0;
    this.serial = 0; this.parried = false;
    this.cost = 3.8; this.refill = 0; this.charges = this.capacity = 2;
    this.dashT = 0; this.lastDash = -10; this.dx = 0; this.dy = 0;
    this.energy = 25; this.fury = 0; this.ward = 0;
    this.fields = []; this.streak = this.best = 0; this.until = 0;
    this.parries = this.casts = this.totalDashes = this.relicCount = 0;
    this.friends = new Companions();
    this.disc = new LeafDisc();
    this.shards = []; this.shatter = 0; this.bossStep = 0;
    this.mark = 0;
    this.pulses = []; this.dashArc = null;
  }
  message(s, text, color = GOLD, duration = 1.65) {
    this.banner = { text, color, until: s.t + duration };
  }
  energize(n) { this.energy = Math.min(100, this.energy + n * (this.relics.sun ? 1.45 : 1)); }
  gainWard(n = 1, limit = 2) {
    // An ordinary ward cannot remove the extra shields from Night watch.
    if (this.ward < limit) this.ward = Math.min(limit, this.ward + n);
  }
  gainDash(n) {
    if (this.charges >= this.capacity) return;
    this.refill += n;
    if (this.refill >= this.cost) {
      this.charges++;
      this.refill = this.charges === this.capacity ? 0 : this.refill - this.cost;
    }
  }
  cards(s) {
    const pool = KEYS.filter(k => !this.relics[k]);
    const seed = this.draft++ + s.index * 3 + s.L.world + ['ember','green','tide'].indexOf(s.nature);
    // Keep an opportunity for a pact, plus two independent ways to build.
    const options = [];
    for (const [a, b, name] of PACTS) {
      if (!!this.relics[a] === !!this.relics[b]) continue;
      const id = this.relics[a] ? b : a;
      options.push([id, name]); pool.splice(pool.indexOf(id), 1); break;
    }
    while (options.length < 3 && pool.length) {
      const index = (seed * 7 + options.length * 3) % pool.length;
      options.push([pool.splice(index, 1)[0], null]);
    }
    return options.map(([id, pact]) => {
      const [name, desc, icon, color] = RELICS[id];
      return { type: 'relic', id, name, desc, icon, color, pact, lv: 1 };
    });
  }
  award(s, id) {
    if (!RELICS[id] || this.relics[id]) return;
    this.relics[id] = true; this.relicCount++;
    if (id === 'wing') { this.capacity++; this.charges++; this.cost /= 1.25; }
    if (id === 'ward') this.gainWard();
    this.message(s, RELICS[id][0] + ' · ' + RELICS[id][1], RELICS[id][3], 3.3);
    for (const [a, b, name, effect] of PACTS) {
      if (this.pacts.has(name) || !this.relics[a] || !this.relics[b]) continue;
      this.pacts.add(name);
      this.message(s, name + ' · ' + effect, GOLD, 4);
      s.effect('evolution', s.x, s.y, 0, .8);
    }
  }
  draftRelic(s) {
    if (!this.pending || s.choice || s.result || s.hp <= 0) return;
    this.pending--;
    const cards = this.cards(s);
    if (!cards.length) return;
    this.disc.cancel();
    s.choice = { cards, reason: 'relic', t: 0, sel: 0 };
    s.stick = null; s.mouse = null;
  }
  action(s, kind) {
    if (s.result || s.preview || s.choice || s.intermission || s.hp <= 0) return false;
    if (kind === 'dash') {
      if (this.dashT > 0 || !this.charges) return false;
      s.readInput();
      let x = s.inX, y = s.inY, len = Math.hypot(x, y);
      if (len < .12) {
        const job = this.work.event, aim = this.shards[0] || this.siege?.target(s) || job?.target;
        if (aim && d2(s, aim) < 70) { x = aim.x - s.x; y = aim.y - s.y; len = Math.hypot(x, y); }
        if (len < .12) { x = Math.sin(s.face); y = Math.cos(s.face); len = 1; }
      }
      this.dx = x / len; this.dy = y / len;
      this.friends.dash(s, this.dx, this.dy);
      if (s.night?.sap) this.heal(s,s.night.sap);
      this.dashT = .225;
      this.charges--; this.totalDashes++;
      this.parried = false; this.serial++;
      this.followup = this.relics.comet && s.t - this.lastDash < 2;
      if (this.followup && this.relics.wing) this.gainDash(this.cost * .5);
      this.lastDash = s.t;
      this.dashArc = { x: s.x, y: s.y, x2: s.x, y2: s.y, until: s.t + .5 };
      s.iframes = Math.max(.31, s.iframes);
      if (this.relics.magnet) this.sweep(s, 7.8);
      if (this.relics.magnet && this.relics.moss && this.fields.some(f => d2(f, s) < f.r * f.r)) this.heal(s, 4);
      if (s.nature === 'green') this.field(s, 'leaf', s.x, s.y, 1.65, 2.85, 1);
      s.ring(s.x, s.y, 1.47, this.gift.hex, .28);
      s.sound.play('shot', 60);
      return true;
    }
    if (kind !== 'gift' || this.energy < 100) return false;
    this.energy = 0; this.casts++;
    this.fury = 1.7;
    this.friends.rally(s);
    this.cast(s, 1);
    if (this.relics.crown) this.echo = s.t + 2.55;
    this.message(s, this.gift.name + ' · ' + this.gift.help, this.gift.color, 2.2);
    s.shake = Math.max(s.shake, .35); s.sound.play('upgrade');
    return true;
  }
  cast(s, scale) {
    s.castAt = s.time; s.castSlot = 'zap'; s.castFace = s.face;
    s.ring(s.x, s.y, 5, this.gift.hex, .52);
    if (s.nature === 'ember') {
      this.meteors = { count: 7, next: s.t, scale };
    } else if (s.nature === 'green') {
      this.field(s, 'grove', s.x, s.y, 4.65, 5.85, scale);
      this.gainWard();
    } else {
      this.sweep(s, 50);
      this.field(s, 'tide', s.x, s.y, 6, 3.25, scale);
    }
  }
  sweep(s, range) {
    for (let i = 0; i < s.gems.n; i++) if (d2(s, s.gems.items[i]) <= range * range) s.gems.items[i].pull = true;
  }
  heal(s, n) {
    if (s.hp <= 0 || s.hp >= s.maxHp) return;
    const gain = Math.min(n, s.maxHp - s.hp);
    s.hp += gain;
    if (gain >= 1.5) s.popup('+' + Math.round(gain), s.x, s.y, 2.08, HEAL, .77);
  }
  parry(s) {
    if (this.parried || this.dashT <= 0) return false;
    this.parried = true; this.parries++; this.energize(25);
    this.friends.rally(s);
    this.gainDash(this.cost * .52);
    this.message(s, 'Perfect dodge  +25', CYAN);
    s.ring(s.x, s.y, 2.33, 0x83ffeb, .36);
    s.sound.play('good', 120);
    if (this.relics.mirror) {
      this.pulse(s, s.x, s.y, 4.2, 14, .001, 0x9fe5ff);
      if (this.relics.ward) this.gainWard();
    }
    return true;
  }
  block(s) {
    if (this.dashT > 0) { this.parry(s); return true; }
    if (s.iframes > 0) return true;
    if (this.ward > 0) {
      this.ward--; s.iframes = .59;
      this.message(s, 'Shield caught the hit', CYAN);
      s.ring(s.x, s.y, 1.7, 0x8fe6ff, .45);
      return true;
    }
    this.streak = 0;
    return false;
  }
  freed(s, e) {
    this.work.freed(s, e);
    this.streak++; this.until = s.t + 3;
    this.best = Math.max(this.best, this.streak);
    this.energize(e.elite ? 22 : this.streak > 9 ? 2.5 : 1.95);
    if (this.streak % 10 === 0) {
      if (this.relics.ward) this.gainWard();
      s.score += this.streak * 2;
      this.gainDash(this.cost * .4);
    }
    if (this.relics.moss && s.kills % 8 === 0) this.heal(s, 4);
    if (this.relics.thunder && s.kills % 6 === 0) {
      // Defer all secondary area hits until the current grid query is done.
      this.pulse(s, e.x, e.y, 3.35, 10, .18, 0xffec94, this.relics.ice);
    }
  }
  field(s, type, x, y, r, life, scale) {
    if (this.fields.length >= 16) this.fields.shift();
    this.fields.push({ type, x, y, r, scale, end: s.t + life, pulse: s.t, started: s.t });
    s.ring(x, y, r, this.gift.hex, .44);
  }
  pulse(s, x, y, r, power, delay, color, freeze = false) {
    if (this.pulses.length >= 18) return;
    this.pulses.push({ x, y, r, power, due: s.t + delay, color, freeze });
  }
  blast(s, p, r, power, freeze = false, push = 4) {
    const n = s.near(p.x, p.y, r);
    const dmg = power * s.damageScale * (1 + s.L.world * .145);
    for (let i = 0; i < n; i++) {
      const e = s.en.items[s.qbuf[i]];
      if (e.spawnIn > 0) continue;
      s.damage(e, dmg, p.x, p.y, false, push);
      if (freeze) e.lockedUntil = s.t + 1.08;
    }
    const b = s.boss;
    if (b && !b.dead && !b.hidden && b.spawnIn <= 0 && d2(p, b) < (r + b.r) ** 2)
      s.damage(b, dmg, p.x, p.y, false, 0);
  }
  move(s, dt) {
    // Limit the distance on the last fixed step, including on the ice sheets.
    const speed = 19.2 * Math.min(this.dashT, dt) / dt;
    s.vx = this.dx * speed; s.vy = this.dy * speed;
    s.face = Math.atan2(this.dx, this.dy);
  }
  dash(s, dt) {
    const a = this.dashArc;
    a.x2 = s.x; a.y2 = s.y;
    const n = s.near(s.x, s.y, .83);
    for (let i = 0; i < n; i++) this.strike(s, s.en.items[s.qbuf[i]]);
    const boss = s.boss;
    if (boss && d2(s, boss) < (boss.r + .83) ** 2) this.strike(s, boss);
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const shard = this.shards[i];
      if (d2(s, shard) > 1.55 ** 2) continue;
      this.shards.splice(i, 1);
      this.energize(25); this.charges = Math.min(this.capacity, this.charges + 1);
      s.boom(shard.x, shard.y, 2, 0xffc763);
      if (!this.shards.length) {
        this.shatter = 6;
        this.message(s, 'Seal broken · double damage', GOLD, 2.6);
      }
    }
    this.dashT = Math.max(0, this.dashT - dt);
    if (this.dashT > 0) return;
    s.vx *= .24; s.vy *= .24;
    if (s.nature === 'ember') this.field(s, 'ash', s.x, s.y, 1.88, 2.2, 1);
    if (s.nature === 'tide') {
      this.blast(s, s, 2.5, 6, false, 12); this.sweep(s, 4.5);
      s.ring(s.x, s.y, 2.5, this.gift.hex, .4);
    }
    if (this.followup) this.pulse(s, s.x, s.y, 3, 11, .13, 0xffdc6b);
    if (this.relics.dusk) {
      const r = this.relics.lens ? 4.3 : 2.15;
      this.pulse(s, a.x, a.y, r, 13, .94, 0xd5a2ff);
      this.pulse(s, s.x, s.y, r, 13, 1.1, 0xd5a2ff);
    }
  }
  strike(s, e) {
    if (e.dead || e.hidden || e.spawnIn > 0 || e.dashId === this.serial) return;
    e.dashId = this.serial;
    if (this.relics.lens) e.shield = 0;
    s.damage(e, (s.nature === 'ember' ? 8 : 6) * s.damageScale, s.px, s.py, false, 4);
    if (this.relics.ice && !e.boss) e.lockedUntil = s.t + 1.55;
    this.energize(4);
  }

  modify(s, e, damage) {
    if (e.boss) {
      if (this.shards.length) damage *= .68;
      if (this.shatter > 0) damage *= 2;
      if (this.relics.lens) damage *= 1.22;
    } else if (e.lockedUntil > s.t) {
      e.lockedUntil = 0;
      damage *= 1.85;
      s.spray(e.x, e.y, .63, 0x9feaff, 6, 2.8);
    }
    return this.fury > 0 ? damage * 1.22 : damage;
  }
  updateFields(s) {
    const meteor = this.meteors;
    if (meteor && s.t >= meteor.next) {
      const victim = s.nearest(s.x, s.y, 13);
      const x = victim?.x ?? s.x + 2.6 * Math.cos(meteor.count);
      const y = victim?.y ?? s.y + 2.6 * Math.sin(meteor.count);
      this.pulse(s, x, y, 2.7, 18 * meteor.scale, .23, 0xffc74c);
      this.field(s, 'ash', x, y, 1.77, 1.42, meteor.scale);
      meteor.next = s.t + .31;
      if (--meteor.count === 0) this.meteors = null;
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      if (s.t < p.due) continue;
      this.pulses.splice(i, 1);
      this.blast(s, p, p.r, p.power, p.freeze);
      s.boom(p.x, p.y, p.r, p.color);
      s.sound.play('boom', 150);
    }
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      const tide = f.type === 'tide', grove = f.type === 'grove', fire = f.type === 'ash';
      if (s.t > f.end) {
        this.fields.splice(i, 1);
        if (tide) {
          this.blast(s, f, f.r, 30 * f.scale, false, 10);
          s.boom(f.x, f.y, f.r, 0x85e2ff);
        }
        continue;
      }
      if (s.t < f.pulse) continue;
      f.pulse = s.t + (tide ? .18 : .4);
      this.blast(s, f, f.r, (tide ? 2 : grove ? 5 : fire ? 2.4 : 1.8) * f.scale, false, 0);
      if (fire) continue;
      const n = s.near(f.x, f.y, f.r);
      for (let j = 0; j < n; j++) {
        const e = s.en.items[s.qbuf[j]];
        if (tide) {
          e.kx += bounded(f.x - e.x, -1.6, 1.6) * 2;
          e.ky += bounded(f.y - e.y, -1.6, 1.6) * 2;
        } else {
          e.slow = .8;
          if (grove) e.rootedUntil = s.t + .44;
        }
      }
      if (grove || tide) {
        for (let j = s.foeShots.n - 1; j >= 0; j--) if (d2(f, s.foeShots.items[j]) < f.r ** 2) {
          const shot = s.foeShots.items[j];
          s.ring(shot.x, shot.y, .8, this.gift.hex, .21);
          s.foeShots.removeAt(j); this.energize(1.5);
        }
      }
      if (!tide) {
        const hp = (grove ? 1.36 : .53) * f.scale;
        if (d2(f, s) < f.r ** 2) this.heal(s, hp);
        if (s.gen && s.gen.hp > 0 && d2(f, s.gen) < f.r ** 2) s.gen.hp = Math.min(s.gen.max, s.gen.hp + hp);
      }
    }
  }
  elite(s, e) {
    e.aura = (s.index + this.mark++) % Math.min(4, s.L.world + 2);
    e.beat = 3.68;
  }
  heartbeat(s, e, dt) {
    if (d2(s, e) > 10.5 ** 2 || (e.beat -= dt) > 0) return;
    e.beat = 5.8;
    const dx = s.x - e.x, dy = s.y - e.y, len = Math.hypot(dx, dy) || 1;
    const damage = 8 * s.L.dmg;
    if (e.aura === 0) {
      // The line is fixed at the start of the wind-up. Sidestepping works.
      const k = Math.min(8.5, len + 1.9) / len;
      s.hazard(1, 2, e.x, e.y, e.x + dx * k, e.y + dy * k, .96, 1.15, .29, damage, true);
    } else if (e.aura === 1) {
      for (let j = -1; j <= 1; j++) {
        s.hazard(0, 1, s.x - dy / len * 2.24 * j, s.y + dx / len * 2.24 * j, 0, 0, 1.1, 1.32 + j * .2, .15, damage, true);
      }
    } else if (e.aura === 2) {
      e.shield = Math.max(e.shield, 19 * s.L.hp);
      s.ring(e.x, e.y, 2.85, 0x9fefff, .5);
      const n = s.near(e.x, e.y, 3.25);
      for (let j = 0; j < n; j++) {
        const o = s.en.items[s.qbuf[j]];
        if (e !== o) o.shield = Math.max(o.shield, 4 * s.L.hp);
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const b = s.foeShots.spawn();
        if (!b) return;
        const a = i * TAU / 10 + e.face;
        b.x = e.x; b.y = e.y; b.vx = 3.9 * Math.sin(a); b.vy = 3.9 * Math.cos(a);
        b.kind = 1; b.dmg = damage; b.life = 3.2; b.r = .18;
      }
      s.ring(e.x, e.y, 2.1, 0xffdf6d, .4);
    }
  }
  seal(s) {
    const b = s.boss;
    if (!b || b.dead) { this.shards.length = 0; return; }
    if (this.shards.length && s.t > this.expires) this.shards.length = 0;
    if (b.hidden || b.spawnIn > 0 || this.shards.length || this.shatter > 0 || this.bossStep >= 2) return;
    if (b.hp / b.maxHp > (this.bossStep ? .32 : .69)) return;
    this.bossStep++;
    const n = this.bossStep + 1;
    // The seal can always be broken without running into the boss. It also
    // decays on its own, so a player who ignores it can still finish.
    const a = Math.atan2(s.y - b.y, s.x - b.x) + 1.5;
    const k = Math.min(1, (s.R - 6) / Math.max(1, Math.hypot(s.x, s.y)));
    for (let i = 0; i < n; i++) {
      const o = a + i * TAU / n, x = s.x * k + Math.cos(o) * 4.45, y = s.y * k + Math.sin(o) * 4.45;
      this.shards.push({ x, y });
      if (s.L.boss === 'tank') s.hazard(0, 1, (x + b.x) * .5, (y + b.y) * .5, 0, 0, 1.6, 2 + i * .38, .32, 13, true);
      if (s.L.boss === 'drill') s.hazard(0, 4, s.x * k + Math.cos(o + 1) * 3, s.y * k + Math.sin(o + 1) * 3, 0, 0, 2.28, 1.68 + i, .25, 16, true);
      if (s.L.boss === 'walker') s.hazard(0, 3, b.x + Math.cos(o) * 5, b.y + Math.sin(o) * 5, 0, 0, 2.7, 1.4 + i * .87, .43, 14, true);
      if (s.L.boss === 'mothership') s.hazard(1, 2, b.x, b.y, b.x + Math.cos(o + .37) * 17, b.y + Math.sin(o + .37) * 17, 1.25, 1.73 + i * .58, .54, 17, true);
    }
    this.expires = s.t + 15;
    this.charges = this.capacity; this.refill = 0;
    this.message(s, 'Dash through the purple seals for double damage', '#efc3ff', 3.5);
    s.sound.play('boom');
  }
  update(s, dt) {
    this.shatter = Math.max(0, this.shatter - dt);
    this.fury = Math.max(0, this.fury - dt);
    if (this.until < s.t) this.streak = 0;
    this.gainDash(dt);
    this.energize(dt * .85);
    if (s.t >= this.echo) { this.echo = undefined; this.cast(s, this.relics.sun ? 1 : .5); }
    this.work.tick(s, dt, this);
    this.siege?.update(s,this,dt);
    this.seal(s);
    this.disc.tick(s,dt);
    if (this.dashT > 0) this.dash(s, dt);
    if (this.dashArc && this.dashArc.until < s.t) this.dashArc = null;
    this.friends.update(s, dt);
    this.updateFields(s);
  }
  summary(s) {
    const stats = s.result.stats;
    stats.arenaFriends = this.friends.joins; stats.arenaBlocks = this.friends.blocked;
    stats.arenaPacts = this.pacts.size; stats.arenaDodges = this.parries;
    stats.arenaCatches = this.disc.catches; stats.arenaVolley = this.disc.best;
    stats.arenaTrails = this.work.won; stats.arenaCasts = this.casts;
    s.result.reason += ' Trails ' + this.work.won + '/' + this.work.i + ' · Best chain ' + this.best + ' · Powers ' + this.casts + '.';
    if (this.disc.catches) s.result.reason += ' Perfect catches ' + this.disc.catches + '.';
    if(this.siege){
      stats.arenaRelays=this.siege.captured;
      s.result.reason+=' Relays captured '+this.siege.captured+'.';
    }
    if (this.friends.team.length) s.result.reason += ' With ' + this.friends.team.map(p => p.name+' '+'I'.repeat(p.rank)).join(' & ') + '.';
  }
}
