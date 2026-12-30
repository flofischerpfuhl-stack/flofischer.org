/**
 * Leaf disc. A throw has two distinct contacts with each creature. The
 * outward flight follows the sight. The return flight follows the player,
 * including dashes across the line, so it can get behind a guard.
 */
const DISTANCE = 10.8, OUT = 19, BACK = 18, HAND = .72;
const READY = 1.85, WINDOW = 3.8, GRACE = .145;

function playable(s) {
  return !s.preview && !s.choice && !s.result && !s.intermission && s.hp > 0;
}

/** End the ray at the circular rim. Shared by the aiming guide and flight. */
function reach(s, dx, dy) {
  const d = s.x*dx + s.y*dy;
  const chord = Math.max(0, d*d + s.R*s.R - s.x*s.x - s.y*s.y);
  return Math.min(DISTANCE, Math.max(0, Math.sqrt(chord) - d));
}

export class LeafDisc {
  constructor() {
    this.phase = 'idle';
    this.aim = null;
    this.cool = this.until = 0;
    this.combo = this.catches = this.best = this.throws = this.blocks = 0;
    this.x = this.y = this.dx = this.dy = 0;
    this.path = new Float32Array(2*10);
    this.head = 0;
    this.serial = this.rank = 0;
  }
  get inFlight() { return this.phase === 'out' || this.phase === 'back'; }
  get radius() { return .55 + .17 * this.rank; }
  get ready() { return this.phase === 'idle' && this.cool <= 0; }
  get refill() { return 1 - this.cool / READY; }

  /** Pointer IDs, the right button, and Q each own just their own aim. */
  press(s, source) {
    if (!playable(s) || this.aim) return false;
    if (this.ready) {
      this.aim = { source, at:s.t, x:0, y:0, manual:false };
      this.sight(s);
      return true;
    }
    if (this.phase === 'out') {
      this.recall = true;
      return true;
    }
    if (this.phase === 'back' || this.phase === 'hand') {
      if (this.catchable(s)) this.catch(s);
      else if (!this.early && this.phase === 'back') {
        // One attempt per return. Mashing cannot earn a volley.
        this.early = true;
        s.popup('EARLY',s.x,s.y,2.4,'#ffe9b2',.74);
      }
    }
    return false;
  }
  point(s, source, x, y) {
    const a = this.aim;
    if (a?.source !== source) return;
    a.x = x; a.y = y;
    a.manual = source === 'mouse' || x*x + y*y >= 100;
    this.sight(s);
  }
  sight(s) {
    const a = this.aim;
    if (!a) return;
    let x = 0, y = 0;
    if (a.source === 'mouse' && a.manual) {
      const w = s.unproj?.(a.x,a.y);
      if (w) { x = w.x-s.x; y = w.y-s.y; }
      else if (s.layout) {
        const p = s.proj(s.x,s.y);
        x = a.x-p.x; y = (a.y-p.y)/.82;
      }
    } else if (a.manual) {
      x = a.x; y = a.y/.82;
    } else if (a.source === 'key' && s.t-a.at > .13) {
      s.readInput();
      x = s.inX; y = s.inY;
    }
    if (x*x+y*y < .02) {
      const e = s.nearest(s.x,s.y,DISTANCE+1);
      if (e) { x = e.x-s.x; y = e.y-s.y; }
    }
    if (x*x+y*y < .01) { x = Math.sin(s.face); y = Math.cos(s.face); }
    const l = Math.hypot(x,y);
    this.dx = x/l; this.dy = y/l;
    this.range = reach(s,this.dx,this.dy);
  }
  release(s, source) {
    if (this.aim?.source !== source) return false;
    if (!playable(s)) { this.cancel(); return false; }
    this.sight(s);
    this.cancel();
    this.phase = 'out';
    this.x = s.x; this.y = s.y;
    this.early = this.recall = false;
    this.moved = this.targets = this.roots = this.head = 0;
    this.rank = this.combo;
    this.throws++; this.serial++;
    s.sound.play('shot',60);
    return true;
  }
  cancel() { this.aim = null; }
  catchable(s) {
    return !this.early && this.moved >= 2.2 && this.targets > 0 &&
      (this.phase === 'hand' || (this.phase === 'back' && (s.x-this.x)**2 + (s.y-this.y)**2 <= WINDOW**2));
  }
  catch(s) {
    this.catches++;
    this.combo = Math.min(3,this.rank+1);
    this.best = Math.max(this.combo,this.best);
    this.until = s.t+2.6;
    this.cool = 0;
    this.phase = 'idle';
    s.trials.energize(4);
    s.ring(s.x,s.y,1.42,0x9cffca,.3);
    s.spray(s.x,s.y,.93,0xafffe3,7,3.8);
    s.popup('CATCH  ' + '◆'.repeat(this.combo),s.x,s.y,2.3,'#9bffce',.88);
    s.sound.play('coin',110);
  }
  rest() {
    this.phase = 'idle'; this.combo = 0; this.cool = READY;
  }
  turn(s) {
    this.phase = 'back'; this.serial++;
    const color = s.trials.gift.hex;
    s.ring(this.x,this.y,1.16,color,.23);
    if (s.nature === 'ember' && this.moved >= 2.2) {
      // Delayed until the flight has turned. Calling it back over a pack
      // detonates it there instead of at the edge of the arena.
      s.trials.pulse(s,this.x,this.y,2.05+this.rank*.24,4.3+this.rank,.09,color);
    }
  }
  strike(s, e, ux, uy, returning) {
    if (e.dead || e.hidden || e.spawnIn>0 || e.discHit === this.serial) return;
    const d = this.radius+e.r;
    if ((e.x-this.x)**2 + (e.y-this.y)**2 > d*d) return;
    e.discHit = this.serial;
    this.targets++;
    const power = (4.8 + this.rank*1.6) * (1+.13*s.L.world) * s.damageScale;
    const blocked = s.damage(e,power,e.x-ux,e.y-uy,true,.45);
    if (blocked || e.boss || e.dead) return;
    if (s.nature === 'tide' && !returning) e.lockedUntil = Math.max(e.lockedUntil,s.t+1.36);
    if (s.nature === 'green' && returning) {
      e.rootedUntil = Math.max(e.rootedUntil,s.t+1.48);
      if (++this.roots===2) s.trials.heal(s,3);
    }
  }
  collect(s) {
    // Divert sparks on the homeward pass without collecting them remotely.
    const d = this.radius+.73;
    for (let i=0;i<s.gems.n;i++) {
      const g = s.gems.items[i];
      if (!g.pull && (g.x-this.x)**2+(g.y-this.y)**2 < d*d) { g.pull = true; this.targets++; }
    }
    for (let i=s.foeShots.n-1;i>=0;i--) {
      const p = s.foeShots.items[i];
      if ((p.x-this.x)**2+(p.y-this.y)**2 > (p.r+this.radius+.2)**2) continue;
      s.spray(p.x,p.y,.55,0xd4fcff,3);
      s.foeShots.removeAt(i);
      this.targets++; this.blocks++;
      s.trials.energize(2);
    }
  }
  tick(s, dt) {
    if (this.phase === 'idle') {
      this.cool = Math.max(0,this.cool-dt);
      if (this.combo && s.t>this.until) this.combo = 0;
      if (this.aim) this.sight(s);
      return;
    }
    if (this.phase === 'hand') {
      if (s.trials.dashT>0) this.catch(s);
      else if (s.t>this.until) this.rest();
      return;
    }
    this.path[2*(this.head%10)] = this.x;
    this.path[2*(this.head++%10)+1] = this.y;
    const back = this.phase === 'back';
    let dx = this.dx, dy = this.dy, left = this.range-this.moved;
    if (back) {
      dx = s.x-this.x; dy = s.y-this.y;
      left = Math.hypot(dx,dy);
      dx /= left || 1; dy /= left || 1;
    }
    const span = Math.min(left,(back ? BACK : OUT)*dt);
    this.x += dx*span; this.y += dy*span;
    // At 60 Hz one step is shorter than even the smallest hit radius.
    // The enemy pool also contains the boss. Never damage it twice.
    for (let i=s.en.n-1;i>=0;i--) this.strike(s,s.en.items[i],dx,dy,back);
    if (back) {
      this.collect(s);
      if (this.catchable(s) && s.trials.dashT>0) this.catch(s);
      else if (left-span<=HAND) {
        if (this.catchable(s)) { this.phase = 'hand'; this.until = s.t+GRACE; }
        else this.rest();
      }
    } else {
      this.moved += span;
      if (span>=left || (this.recall && this.moved>=2.2)) this.turn(s);
    }
  }
}
