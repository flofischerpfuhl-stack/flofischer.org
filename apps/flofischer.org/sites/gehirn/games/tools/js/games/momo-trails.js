/**
 * Optional fieldwork for the four abbeys. Each letter starts a different
 * playable task. The first stops teach walking, staying and dashing before
 * moving targets, escorts, interceptions and timed circuits enter the mix.
 */
export const ORDERS = [
  'LWD', 'DLC', 'WCLV', 'VLDW', 'HCL', 'WHDL', 'CLVW', 'LHDV', 'HVDW', 'VWCDF', 'DH',
  'OLFJ', 'DCOW', 'VWFL', 'JOLDH', 'HDFV', 'OJCHD', 'LWVJO', 'FHOJD', 'HDOLF', 'JOVHFD', 'JHD',
  'PDLO', 'CPOFJ', 'HRPCO', 'VCPWR', 'OJPRD', 'HDPOR', 'RPFJHD', 'VWCRPF', 'PHDORF', 'HRDPO', 'PDH',
  'FRDJP', 'PHJOCR', 'RFDHOJ', 'VCWPFR', 'HFJROD', 'JCDPRFO', 'CVRHJWP', 'PORFJHD', 'HRCJPOF', 'JFDRHOP', 'RPDH',
];

export const JOBS = {
  L: { name: 'Lantern walk', action: 'Touch the lit lanterns in order', need: 3, color: '#ffe076', duration: 20 },
  W: { name: 'Wild garden', action: 'Stay in the circle to grow it', need: 5, color: '#aafa92', duration: 18 },
  D: { name: 'Crystal run', action: 'Dash through the crystals', need: 3, color: '#95ecff', duration: 22 },
  C: { name: 'Homecoming', action: 'Guide the light to the flag', need: 1, color: '#ffe3a2', duration: 24 },
  V: { name: 'Votive sparks', action: 'Bring the spark to the shrine', need: 2, color: '#ffe566', duration: 23 },
  H: { name: 'Nightwatch', action: 'Free the marked pack', need: 3, color: '#ffb2e8', duration: 23 },
  O: { name: 'Orbit', action: 'Catch the whirling lights', need: 4, color: '#8de8ff', duration: 20 },
  J: { name: 'Leapfrog', action: 'Dash onto each moving pad', need: 3, color: '#c4b8ff', duration: 21 },
  F: { name: 'Watchfire', action: 'Free four while inside the ring', need: 4, color: '#ffb27b', duration: 23 },
  P: { name: 'Riposte', action: 'Dash through the red wave', need: 2, color: '#ffbea4', duration: 19 },
  R: { name: 'Sun circuit', action: 'Race between gates before they dim', need: 5, color: '#ffda76', duration: 21 },
};

const TAU = Math.PI * 2;
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const inside = (p, q, r) => d2(p, q) <= r * r;
function polar(x, y, angle, r) { return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r }; }

export class Fieldwork {
  constructor(s) {
    this.order = ORDERS[s.index];
    this.at = 7; this.i = 0; this.event = null; this.won = 0;
    this.interval = (s.L.time - 33) / Math.max(1, this.order.length - 1);
    if (s.L.goal === 'boss') this.interval = 36;
    if (s.L.goal === 'elites') this.interval = Math.min(28, (s.L.par - 22) / this.order.length);
  }
  start(s, code) {
    const job = JOBS[code], a = s.index * 1.31 + this.i * 2.4 + .64;
    const reach = s.gen ? 5.2 : 8, k = Math.min(1, (s.R - reach - 1.8) / Math.max(1, Math.hypot(s.x, s.y)));
    const home = { x: s.gen ? 0 : s.x * k, y: s.gen ? 0 : s.y * k };
    const f = this.event = {
      ...job, code, home, angle: a, started: s.t, end: s.t + job.duration,
      targets: [], count: 0, progress: 0, next: 0, carrying: false, inside: false,
      uid: this.i + 1, pulse: null, target: null, small: !!s.gen,
    };
    const at = (turn, r) => polar(home.x, home.y, a + turn, r * (s.gen ? .75 : 1));
    if (code === 'C') {
      f.light = at(0, 3.8); f.flag = at(Math.PI, 5.2);
      f.targets.push(f.light, f.flag);
    } else if (code === 'V') {
      f.targets.push(at(.3, 5.9), home, at(3.54, 6.3), home);
    } else if (code === 'W' || code === 'F') {
      f.targets.push(at(0, 3)); f.r = code === 'F' ? 3.65 : 2.4;
    } else if (code === 'H') {
      // Draw only from types that this garden already loaded.
      for (let i = 0; i < job.need; i++) {
        const p = at(i * TAU / job.need, 7.5);
        const kind = s.mixKeys[(s.index + i) % s.mixKeys.length];
        const e = s.spawnEnemy(kind, p.x, p.y, false);
        if (!e) break;
        e.hp *= 1.72; e.maxHp = e.hp; e.speed *= 1.1; e.score *= 3; e.toGen = false;
        e.job = f.uid;
        f.targets.push(e);
      }
      f.need = f.targets.length;
      if (!f.need) { this.event = null; return; }
    } else if (code === 'P') {
      f.nextWave = s.t + .7; f.targets.push(at(0, 2.8));
    } else {
      for (let i = 0; i < job.need; i++) {
        const arc = code === 'R' ? TAU / job.need : code === 'O' ? Math.PI / 2 : 1.69;
        f.targets.push(at(i * arc, code === 'R' ? 5.8 : i % 2 ? 5.5 : 3.8));
      }
    }
    f.target = f.targets[0]; f.r ??= 1.28;
    s.sound.play('coin', 80);
  }
  freed(s, e) {
    const f = this.event;
    if (!f) return;
    if (f.code === 'H' && f.targets.includes(e) && e.job === f.uid) {
      f.targets.splice(f.targets.indexOf(e), 1); f.count++;
    } else if (f.code === 'F' && inside(s, f.target, f.r)) f.count++;
  }
  point(s, f) {
    s.ring(s.x, s.y, 1.85, 0xffe083, .32);
    s.sound.play('coin', 70);
    f.next++; f.count++;
    if (f.code === 'R') f.deadline = s.t + 3.55;
    f.target = f.targets[f.next];
  }
  tick(s, dt, power) {
    if (!this.event && this.i < this.order.length && s.t >= this.at) {
      this.start(s, this.order[this.i++]);
      this.at = s.t + this.interval;
    }
    const f = this.event;
    if (!f) return;
    const age = s.t - f.started;
    if (s.t >= f.end || (f.deadline && s.t > f.deadline)) {
      this.event = null; power.message(s, 'The trail faded', '#f3bd97'); return;
    }
    switch (f.code) {
      case 'C': {
        const l = f.light;
        f.inside = inside(l, s, 3.7);
        f.target = f.inside ? f.flag : l;
        const d = Math.sqrt(d2(s, l));
        if (f.inside && d > .45) {
          const k = Math.min(1, dt * 4.65 / d);
          l.x += (s.x - l.x) * k; l.y += (s.y - l.y) * k;
        }
        f.progress = 1 - Math.min(1, Math.sqrt(d2(f.flag, l)) / 9);
        if (inside(f.flag, l, 1.83)) f.count = 1;
        break;
      }
      case 'W': case 'F':
        f.inside = inside(s, f.target, f.r);
        if (f.code === 'W') {
          if (f.inside) f.count += dt;
          f.r = 2.42 - f.count * .18;
        }
        break;
      case 'V':
        if (inside(s, f.target, 1.37)) {
          f.carrying = !f.carrying;
          if (!f.carrying) this.point(s, f);
          else { f.target = f.targets[++f.next]; s.sound.play('coin'); }
        }
        break;
      case 'H': {
        let best = Infinity;
        for (const e of f.targets) {
          const d = d2(s, e);
          if (d < best) { best = d; f.target = e; }
        }
        break;
      }
      case 'P': {
        if (s.t >= f.nextWave) {
          f.pulse = { x: s.x + 4.6 * Math.cos(f.angle), y: s.y + 4.6 * Math.sin(f.angle), r: .1, age: 0 };
          f.nextWave += 4.2;
          f.angle += 1.77;
        }
        const w = f.pulse;
        if (w) {
          w.age += dt; w.r = Math.max(.18, (w.age - .74) * 4.35);
          if (!w.hit && w.age > .74 && Math.abs(Math.sqrt(d2(w, s)) - w.r) < .44) {
            w.hit = true;
            if (power.dashT > 0) {
              power.parry(s);
              f.count++; s.sound.play('good');
            } else s.hurt(6, w.x, w.y);
          }
          if (w.r > 11.6) f.pulse = null;
        }
        f.target = w || f.targets[0];
        break;
      }
      default: {
        const dashOnly = f.code === 'D' || f.code === 'J';
        for (let i = f.next; i < f.targets.length; i++) {
          const p = f.targets[i];
          if (f.code === 'O' || f.code === 'J') {
            const a = f.angle + i * TAU / f.need + age * (f.code === 'O' ? .48 : -.32);
            const radius = (f.small ? 3.8 : 5.4) + (f.code === 'J' ? .95 * Math.cos(1.7 * age) : 0);
            p.x = f.home.x + Math.cos(a) * radius; p.y = f.home.y + Math.sin(a) * radius;
          }
        }
        if (inside(s, f.target, f.r) && (!dashOnly || power.dashT > 0)) this.point(s, f);
        break;
      }
    }
    if (f.count < f.need) return;
    this.won++; this.event = null; power.pending++;
    power.energize(32); power.charges = power.capacity;
    s.score += 220 + 35 * s.L.world;
    if (s.gen) s.gen.hp = Math.min(s.gen.max, s.gen.hp + 10);
    s.ring(s.x, s.y, 4, 0xffd25c, .58);
    s.sound.play('upgrade');
  }
}
