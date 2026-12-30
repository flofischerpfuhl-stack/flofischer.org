/**
 * Optional rescue from the workshop. One local scouting party for each
 * patrol, independent of upgrades, chosen gates and convoy size.
 *
 * Start, move limit, required keys, rescue force, gold force, towers.
 * Towers read from the ground up. A number is a guard who joins when
 * matched. A key guard carries a key, + is growth per move, x / - are gates.
 */
const POSTS = [
  // Viridis · recruitment and tolls
  [5, 3, 0, 21, 31, '4 13', '8 14', '2 7'],
  [5, 4, 0, 32, 50, '8 11 19', '2 7', '5 21 41'],
  [6, 4, 0, 41, 56, '3 x2', '7 12', '5 9 23'],
  [7, 4, 1, 48, 79, '4 k20', '6 12 41', 'x2 37'],
  [5, 4, 1, 34, 42, '5 k7 34', '9 15', '4 x2'],
  [8, 5, 1, 80, 108, '7 24 x2', '3 k12 17', 'x2 36 41'],
  [10, 5, 1, 61, 69, '6 -4 k25', '8 x2 22', '7 13 54'],
  [6, 5, 1, 51, 78, '4 9 16', '3 -5 x3', '8 k19 32'],
  [8, 6, 2, 110, 140, '5 k14 43', 'x2 22 k35', '7 12 51'],
  [7, 5, 1, 93, 156, '6 32 x2', '-4 x3 17', '7 14 k28'],
  [9, 6, 2, 66, 118, '9 -5 k23', '4 15 x2', '7 k19 56'],
  // Sahrun · guards train after each move
  [9, 5, 1, 92, 118, '7+2 k25 34', '6 x2 17', '8 12 47'],
  [7, 5, 1, 92, 109, '4+2 16 k37', '7 x2 14', '-4 9 27'],
  [11, 6, 2, 157, 222, '6 k15 32', '9+3 24 k40', 'x2 43 26'],
  [12, 6, 1, 122, 160, '7 15+4 x2', '9 -6 k35', '8 21 48 73'],
  [10, 6, 2, 200, 378, '4 k17 x3', '10+2 28 k55', '7 9 22 37'],
  [9, 6, 1, 116, 244, '-5 10 29 x2', '7+2 28 57', '5 k12 x2 69'],
  [12, 6, 1, 102, 126, '8 -5 k38 43', '7 11 x2 78', '3+4 19 41 80'],
  [14, 6, 2, 150, 181, '12 k17 29+6 83', '7+6 -8 x2', '6 19 k42 71'],
  [7, 6, 1, 95, 140, '3 6+1 17 k24', '4 13 -7 x3', 'x2 24 48 73'],
  [15, 6, 2, 170, 270, '13 -7 x2 39', '7 13+5 k53 x2', '11 k21 39 61'],
  [14, 7, 2, 250, 347, '7 k19 28+5 103', '12 18 -13 x3', '4+7 k39 72 120'],
  // Hibern · a fourth tower and split gates
  [13, 6, 1, 86, 122, '8 16 24', '9 x2 19', '12 23 48', '7 -11 k30'],
  [10, 6, 2, 150, 219, '4 14 29', '7 k19 54', '6+3 22 71', 'x2 k37 75'],
  [14, 6, 1, 144, 240, '8 11 x3', '-6 28 k60', '10 18+5 111', '9+4 29 x2'],
  [12, 7, 2, 157, 181, '11 k29 68', '7+4 25 x2', '-6 21 k31 62', '5 16 33'],
  [13, 7, 1, 140, 219, '9 /2 x3', '6 21 37', '4+5 14+6 84', '12 -5 k49'],
  [12, 7, 2, 200, 288, '5+4 23 k45', '7 /2 x3', '8 16+4 79', '11 k32 x2'],
  [15, 7, 2, 105, 174, '14 32 k43', '-6 19 x2 114', '8 12 41+8', '6+5 /2 k25 70'],
  [18, 7, 2, 234, 288, '11 26 x2', '9+3 -7 k70 133', '15 /2 x3', '10 k31 61+7'],
  [9, 7, 1, 167, 251, '8 26 /2 x3', '6 13+6 k73', '4+2 19 37+9', '7 -4 22 x2'],
  [12, 8, 3, 235, 254, '7 14 k66', '9+5 k29 67', '10 24 k53', '8 x2 34+8'],
  [20, 8, 2, 381, 395, '12 -9 36+8 k75', '19 /2 x3 107', '7+5 38 57 k101', '10 28 x2 117'],
  // Vulkara · choose which rooms to leave behind
  [15, 7, 2, 265, 315, '9+5 24 35+6 k94', '13 k26 59 102', '12 /2 34 x3', '6 21 x2 74'],
  [20, 8, 2, 117, 201, '10 -9 k38 96', '16+4 24 46 x2', '18 44 -15 x3', '12 /2 k32 73'],
  [16, 8, 2, 385, 710, '14 34 71 k134', '12 /2 x3 135', '7+5 16 k58 x2', '11 19+6 48 163'],
  [14, 8, 2, 351, 419, '7+7 36 k77 90', '8 11 /2 x3', '6 17+4 52 k105', '12 31 -6 x2'],
  [21, 8, 3, 201, 247, '15 33 k83 157', '11 /2 k42 x3', '12 28 -21 61+8', '9+6 k31 68 x2'],
  [18, 8, 2, 371, 506, '13 28+5 84 x2', '6+4 k27 49 151', '11 19 /2 x3', '14 35 65 k137'],
  [22, 8, 2, 258, 377, '16 -17 32+3 k74', '12 33 x2 172', '15 /2 x3 123', '12+4 19+4 k49 133'],
  [19, 9, 3, 320, 408, '17 /2 k54 x3', '13 22+5 57 k137', '15 28 x2 109', '12+6 k47 -28 127'],
  [18, 9, 2, 380, 469, '10 25+4 41+8 x2', '11 29 /2 x3', '16 -14 k65 126', '8+5 27 81 k116'],
  [17, 9, 3, 360, 375, '10+4 k26 /2 x3', '15 26 61 k101', '7+6 23+5 72 134', '9 -6 k88 x2'],
  [24, 10, 3, 760, 1005, '9+6 k38 /2 x3', '15 26+6 78 k165', '17 -18 x2 k201', '16 31 57+11 147'],
];

function room(code) {
  const op = Number.isFinite(+code[0]) ? 'guard' : code[0];
  const [size, growth=0] = (op==='guard' ? code : code.slice(1)).split('+').map(Number);
  return { op, size, growth };
}

export const OUTPOSTS = POSTS.map(([start, limit, keys, goal, gold, ...lanes])=>({
  start, limit, keys, goal, gold,
  towers:lanes.map(lane=>lane.split(' ').map(room)),
}));

export function forceAfter(p, t, force) {
  const n = p.size + p.growth * t;
  if (p.op === 'x') return force * n;
  if (p.op === '/') return Math.floor(force/n);
  if (p.op === '-') return Math.max(0,force-n);
  return force >= n ? force+n : 0;
}

const floorAt = (plan, floors, i) => plan.towers[i]?.[floors[i]];
function move(plan, state, i) {
  const p = floorAt(plan,state.floors,i);
  if (!p || state.t>=plan.limit) return null;
  const force = forceAfter(p,state.t,state.force);
  if (!force) return null;
  const floors = state.floors.slice();
  floors[i]++;
  return { t:state.t+1, floors, force, keys:state.keys+Number(p.op==='k') };
}

/**
 * Best reachable rescue from the actual board. Each extra floor consumes
 * one move. At the same floors the keys and training time are identical,
 * and all gates are monotone in force. Only the strongest party can
 * improve the optimum. At most 5⁴ different positions across all turns.
 */
export function scout(plan, state) {
  let frontier = [{state,first:-1}], best=0, next=-1;
  while (frontier.length) {
    const following = new Map();
    for (const p of frontier) {
      if (p.state.keys>=plan.keys && p.state.force>best) {
        best = p.state.force; next = p.first;
      }
      if (p.state.t>=plan.limit) continue;
      for (let i=0;i<plan.towers.length;i++) {
        const candidate = move(plan,p.state,i);
        if (!candidate) continue;
        const key = candidate.floors.join('.');
        if ((following.get(key)?.state.force ?? 0)<candidate.force)
          following.set(key,{state:candidate,first:p.first===-1 ? i : p.first});
      }
    }
    frontier = [...following.values()];
  }
  return {force:best,next};
}

export class Outpost {
  constructor(index) {
    this.plan = OUTPOSTS[index];
    this.initial = {t:0, floors:this.plan.towers.map(()=>0), force:this.plan.start, keys:0};
    this.state = this.initial;
    this.history = [];
    this.open = false;
    this.claimed = null;
    this.cue = -1;
    this.sent = -10;
    this.resetNote();
  }
  get rescued() { return this.state.force>=this.plan.goal && this.state.keys>=this.plan.keys; }
  get gold() { return this.rescued && this.state.force>=this.plan.gold; }
  get left() { return this.plan.limit-this.state.t; }
  room(i) { return floorAt(this.plan,this.state.floors,i); }
  next(i) { return this.left && this.room(i) ? forceAfter(this.room(i),this.state.t,this.state.force) : 0; }
  resetNote() {
    this.cue = -1;
    this.note = 'Start at the foot of a tower. Reach '+this.plan.goal+' scouts in '+this.plan.limit+' moves.';
  }
  show(s) {
    if (s.result || this.claimed || !s.convoy.workshop.ready) return false;
    if (!s.convoy.workshop.open) s.convoy.workshop.show(s);
    this.open = true;
    return true;
  }
  rewind(all=false) {
    if (!this.open || !this.history.length || this.claimed) return false;
    this.state = all ? this.initial : this.history.pop();
    if (all) this.history.length = 0;
    this.resetNote();
    return true;
  }
  climb(s,i) {
    if (!this.open || this.claimed || this.gold) return false;
    const target = this.room(i), prev = this.state;
    const next = move(this.plan,prev,i);
    this.cue = -1;
    if (!next) {
      this.note = !this.left ? 'No moves left. Undo a move or reset the climb.' :
        !target ? 'That tower is clear.' :
        target.op==='-' || target.op==='/' ? 'Leave at least one scout after a toll.' :
        'Recruit more scouts first. You need '+(target.size+target.growth*prev.t)+' here.';
      s.sound.play('hit',120);
      return false;
    }
    this.history.push(prev);
    this.state = next;
    this.note = this.gold ? 'Gold pennant! Pick an escort, then win this patrol to keep it.' :
      this.rescued ? 'Pick an escort now or keep climbing for gold.' :
      !this.left || !this.plan.towers.some((_,k)=>this.next(k)) ? 'No route left. Undo a move or reset the climb.' :
      prev.force+' → '+next.force+' scouts'+(prev.keys<next.keys?' · Key found!':'')+
      (this.plan.keys>next.keys && next.force>=this.plan.goal?' · Find the gold keys.':'');
    s.sound.play(this.rescued ? 'good' : 'coin',60);
    return true;
  }
  clue() {
    if (!this.open || this.claimed) return;
    const {force,next} = scout(this.plan,this.state);
    this.cue = force>=this.plan.goal ? next : -1;
    this.note = this.gold ? 'Choose an escort. This is the strongest rescue.' :
      force<this.plan.goal ? 'A rescue is no longer possible here. Try Undo.' :
      this.cue===-1 ? 'You can rescue the crew now. Undo to try for gold.' :
      'Try tower '+(next+1)+(force>=this.plan.gold?' for a gold rescue.':'. To reach gold, undo a move first.');
  }
  dispatch(s, kind) {
    const w = s.convoy.workshop;
    if (s.result || !this.open || !w.open || this.claimed || !this.rescued ||
        (kind !== 'wing' && kind !== 'lift')) return false;
    this.claimed = kind;
    this.open = false;
    this.sent = s.t;
    // Older workshop snapshots can undo parts but never the dispatch.
    w.selected = -1;
    if (this.gold) {
      s.convoy.reward(s,2);
      for (const before of w.history) before.cargo += 2;
    }
    if (kind==='wing') {
      s.grenades += this.gold ? 3 : 2;
      w.note = 'Biplane deployed. Every grenade now drops three bombs.';
    } else {
      s.convoy.armor += this.gold ? 3 : 2;
      s.convoy.rescue(s,4);
      w.note = 'Airship deployed. Four recruits now, more at each gate.';
    }
    s.sound.play('upgrade');
    return true;
  }
  gate(s) {
    if (this.claimed!=='lift') return;
    this.sent = s.t;
    s.convoy.rescue(s,this.gold?3:2);
  }
  volley(s, tx, td) {
    if (this.claimed!=='wing') return;
    this.sent = s.t;
    // Use real grenade arcs and damage, staggered across three lanes.
    for (const side of [-1,1]) {
      s.throws.push({x0:-3.24, d0:s.pos+2.7,
        tx:Math.max(-2.44,Math.min(2.44,tx+side*2.15)), td:td+side*2.35,
        t:0,dur:side<0?.45:.88,wing:true});
    }
  }
}
