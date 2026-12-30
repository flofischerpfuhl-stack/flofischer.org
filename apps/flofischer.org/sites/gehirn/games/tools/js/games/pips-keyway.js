/**
 * Inside a pin's lock, Biscuit rides the rails from stop to stop. One input is
 * one trip, even through corners or tunnels. A trip is a pure transition. Undo,
 * the route ghost and Owlbert's search therefore all use the same rules.
 */
export const DIRECTIONS = ['up', 'right', 'down', 'left'];
const signs = '^>v<';
const unique = (tiles, ch) => {
  const pos = tiles.indexOf(ch);
  if (pos < 0 || pos !== tiles.lastIndexOf(ch)) throw Error('Expected one ' + ch);
  return pos;
};

export function keyway(rows) {
  const w = rows[0].length, tiles = rows.join('');
  if (rows.some(row => row.length !== w)) throw Error('Uneven keyway');
  const start = unique(tiles, '@'), end = unique(tiles, 'E'), treat = unique(tiles, '+');
  const bits = new Uint32Array(tiles.length), portals = new Int16Array(tiles.length).fill(-1);
  const crates = [], plates = [];
  let mask = 1, needs = 0;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if ('*+:_/\\'.includes(t)) {
      if (mask > 0x40000000) throw Error('Too many moving parts');
      bits[i] = mask; mask *= 2;
      if (t === '*') needs |= bits[i];
    }
    if (t === 'O') crates.push(i);
    if (t === '=') plates.push(i);
    if (t === '0' || t === '1') {
      const first = tiles.indexOf(t), last = tiles.lastIndexOf(t);
      if (first === last || (i !== first && i !== last)) throw Error('Tunnels must be paired');
      portals[i] = i === first ? last : first;
    }
  }
  return { w, h: rows.length, tiles, bits, end, treat, portals, needs, plates, initial: { at: start, mask: 0, sun: false, crates } };
}

export function ahead(board, at, d) {
  const w = board.w;
  if (d === 0) return at >= w ? at - w : -1;
  if (d === 2) return at < board.tiles.length - w ? at + w : -1;
  if (d === 1) return (at + 1) % w ? at + 1 : -1;
  return at % w ? at - 1 : -1;
}
export function blocked(b, s, at) {
  const t = b.tiles[at];
  if (at < 0 || t === '#') return true;
  if (t === 'A') return !s.sun;
  if (t === 'B') return s.sun;
  if (t === '|') return !b.plates.every(i => s.crates.includes(i));
  if (t === ':') return !!(s.mask & b.bits[at]);
  return false;
}
export const complete = (b, s) => s.at === b.end && (s.mask & b.needs) === b.needs;
export const hasTreat = (b, s) => !!(s.mask & b.bits[b.treat]);
export const stateKey = s => s.at + '/' + s.mask + '/' + (+s.sun) + '/' + s.crates.join(',');
export const mirror = (b, s, i) => (b.tiles[i] === '/') !== !!(s.mask & b.bits[i]);

/** Returns null for a wall, a bottomless drop, or a closed loop. Invalid
 * moves never consume treasure or crack a tile. The optional trace includes
 * the two ends of a tunnel so the view can skip the space between them. */
export function slide(b, current, dir, trace) {
  if (dir < 0 || dir > 3 || complete(b, current)) return null;
  const s = { ...current };
  for (let n = 0; n < b.tiles.length * 4; n++) {
    const i = ahead(b, s.at, dir), tile = b.tiles[i];
    if (blocked(b, s, i)) return n ? s : null;
    const c = s.crates.indexOf(i);
    if (c >= 0) {
      const dest = ahead(b, i, dir);
      if (dest < 0 || s.crates.includes(dest) || !'.@O_='.includes(b.tiles[dest])) return n ? s : null;
      s.crates = s.crates.slice();
      if (b.tiles[dest] === '_' && !(s.mask & b.bits[dest])) {
        s.mask |= b.bits[dest]; s.crates.splice(c, 1);
      } else s.crates[c] = dest;
    }
    if (tile === '_' && !(s.mask & b.bits[i])) return null;
    if (b.tiles[s.at] === ':') s.mask |= b.bits[s.at];
    s.at = i;
    trace?.push(i);
    if (tile === '*' || tile === '+') s.mask |= b.bits[i];
    if (tile === 'a') s.sun = !s.sun;
    if (tile === '!' || c >= 0 || complete(b, s)) return s;
    if (b.portals[i] >= 0) { s.at = b.portals[i]; trace?.push(s.at); }
    else if (tile === '/' || tile === '\\') {
      dir ^= mirror(b, s, i) ? 1 : 3;
      s.mask ^= b.bits[i];
    } else {
      const turn = signs.indexOf(tile);
      if (turn >= 0) dir = turn;
    }
  }
  return null;
}

/** Breadth first, only on request. The biscuit is off the critical path. */
export function route(b, initial = b.initial, treat = false, budget = 12000) {
  const queue = [{ s: initial, steps: '' }], seen = new Set([stateKey(initial)]);
  for (let j = 0; j < queue.length && j < budget; j++) {
    const { s, steps } = queue[j];
    if (complete(b, s)) {
      if (!treat || hasTreat(b, s)) return { steps, explored: j + 1 };
      continue;
    }
    for (let d = 0; d < 4; d++) {
      const next = slide(b, s, d);
      if (!next) continue;
      const key = stateKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ s: next, steps: steps + d });
    }
  }
  return null;
}

export class Keyway {
  constructor(plan, record) {
    this.plan = plan;
    this.board = keyway(plan.rows);
    this.history = [];
    this.state = this.board.initial;
    this.record = record;
    this.seekBone = !!record?.best && !record?.full;
    this.open = !!record?.best;
    this.active = false;
    this.trace = [];
  }
  get won() { return complete(this.board, this.state); }
  get treat() { return hasTreat(this.board, this.state); }
  enter() {
    this.active = true;
    if (this.won) {
      this.seekBone = !this.treat;
      this.reset();
    }
  }
  get par() {return this.treat || (this.seekBone && !this.won) ? this.plan.fullPar : this.plan.par;}
  clue() {
    if (this.won) return null;
    // Every suffix of a shortest route is shortest from that point. Keep
    // just the last few hints on the lock, keyed by goal as well as state.
    // Following one, or undoing it, need not search the whole board again.
    const memo = this.hints ??= new Map();
    const prefix = this.seekBone ? 'bone:' : 'direct:';
    const key = prefix + stateKey(this.state);
    let steps = memo.get(key);
    if (!steps) {
      steps = route(this.board, this.state, this.seekBone)?.steps;
      if (!steps) return null;
      if (memo.size >= 64) memo.clear();
      memo.set(key, steps);
    }
    const path = [], dir = Number(steps[0]);
    const next = slide(this.board, this.state, dir, path);
    if (steps.length > 1) memo.set(prefix + stateKey(next), steps.slice(1));
    return { dir, path, left:steps.length };
  }
  reset() {
    this.state = this.board.initial;
    this.history.length = this.trace.length = 0;
  }
  undo() {
    if (!this.history.length) return false;
    this.state = this.history.pop(); this.trace.length = 0;
    return true;
  }
  move(dir) {
    const trace = [], s = slide(this.board, this.state, dir, trace);
    if (!s || stateKey(s) === stateKey(this.state)) return false;
    this.history.push(this.state); this.state = s; this.trace = trace;
    if (this.won) {
      this.open = true;
      const best = Math.min(this.record?.best || Infinity, this.history.length);
      const full = this.treat ? Math.min(this.record?.full || Infinity, this.history.length) : this.record?.full;
      this.record = { best, full };
    }
    return true;
  }
}
