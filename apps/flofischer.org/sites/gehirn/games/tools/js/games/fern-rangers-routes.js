/**
 * Convoy legs sit between the campaign's encounters. Each row describes the
 * special stops and the two blueprints carried by each of the first gates.
 * The player builds a different rig by driving through different lanes.
 */
export const MODULES = {
  F: { name: 'Flame', color: '#ffac62', effect: 'Scorch a cone in front of the convoy' },
  I: { name: 'Frost', color: '#92eaff', effect: 'Freeze the leading attackers' },
  A: { name: 'Arc', color: '#cab2ff', effect: 'Lightning jumps between close targets' },
  D: { name: 'Drill', color: '#ffe07d', effect: 'Pierce enemy columns and crack shields' },
  S: { name: 'Split', color: '#6cf2cc', effect: 'Extra cannons sweep both flanks' },
  M: { name: 'Medic', color: '#ff97af', effect: 'Bring Rangers back with every eight takedowns' },
  R: { name: 'Ram', color: '#ffe5a0', effect: 'Bash close enemies and absorb hits' },
  V: { name: 'Volt', color: '#a6f69b', effect: 'Charge the engine faster and extend Boost' },
};
export const STOPS = {
  rescue: 'Blast the cage for reinforcements or open the engine case.',
  convoy: 'Break the moving lock before the supply wagon escapes.',
  wall: 'Shoot a hole in the numbered wall. Drive through the opening.',
  fuse: 'Hit a red tank to start a chain reaction in the crowd.',
  bridge: 'Collect two beams to rebuild the gold lane. The green lane is safe.',
  switch: 'Shoot the blue switch to turn off the red fence.',
  train: 'Break the escort cars to expose the armoured engine.',
  rush: 'Hold the line against a swarm. Boost cuts through armour.',
  split: 'Shoot through the prism to split your rounds.',
  bargain: 'Gold lane trades a quarter of your squad for a permanent weapon rank.',
  raid: 'Stop the raider before it steals your cargo. Follow its lane.',
  cache: 'Crack all three locks on the vault for the jackpot.',
};
const R = 'rescue', W = 'wall', B = 'bridge', F = 'fuse', C = 'convoy', T = 'train',
  S = 'switch', H = 'rush', P = 'split', G = 'bargain', A = 'raid', J = 'cache';
export const ROUTES = [
  // Viridis. Give the first patrol its original opening gate and first wave.
  [[R], 'FS MR SI FR'], [[W, R], 'RS IF MA SD'], [[C, H], 'SF RA IF DV'],
  [[P, W], 'AS VM DF FI'], [[R, J], 'MF DA SR IV'], [[W, C, R], 'RD IM SF AV'],
  [[F, W, H], 'FS DF AI RM'], [[G, P, J], 'VM AF SR DI'], [[C, F, W], 'AI RD VF SM'],
  [[W, R, F, J], 'RF AI MD SV SF'], [[R, H, W], 'MD FA RV IS'],

  [[B, C], 'SI RM AF VD'], [[R, B, W], 'MR IV SF AD'], [[W, F, H], 'DI AS FR VM'],
  [[C, S, H], 'RA DS IF MV'], [[B, P, C], 'VM SF AD IR'], [[S, W, J], 'RD MI AS VF'],
  [[R, G, B], 'MF SV RI DA'], [[A, C, F], 'AI DR SM VF'], [[P, A, B], 'DS VI MF RA'],
  [[S, F, H, A], 'VF DI SA RM AF'], [[B, A, W], 'DM IR FS'],

  [[P, W, R], 'IF SM AI DV'], [[S, A, B], 'MI DS VF AR'], [[W, F, P], 'IA VF DR SM'],
  [[R, C, A, R], 'SM DI VM AR'], [[B, W, C], 'IR DS MF VA'], [[G, P, S], 'MR FA SV DI IR SM'],
  [[T, R, H], 'DA VF SI MR'], [[A, F, T], 'VA FM DR SI'], [[W, S, B, J], 'IS RD VM FA SI DM RF'],
  [[P, C, T, B], 'ID AF SV RM DM'], [[T, H, S], 'DI FR AV'],

  [[F, P, A], 'FA DR IM SV'], [[S, B, H], 'MS VI FD'], [[T, G, J], 'DA VM IF SR'],
  [[C, A, W, B], 'VS RM DA FI'], [[P, T, R, A], 'IS AD FV MR'], [[G, H, C, J], 'RM DI SV FA'],
  [[B, F, T, S], 'ID FR AM VS DS'], [[R, A, J, T], 'AM DV FI RS MA'],
  [[S, W, P, H], 'IF VM DR AS RV'], [[T, B, G, A, J], 'SR AI VF DM IR AD'],
  [[W, B, T, H], 'VA FD IM'],
];

/**
 * Insert only at a clear join. Never stretch a fork, an ice sheet or a timed
 * crossing. Rows of a wave stay together and the goal moves with the script.
 */
export function convoyRoute(level, index) {
  const [legs, teams] = ROUTES[index], blueprints = teams.split(' ');
  const events = [], stops = [];
  let shift = 0, gate = 0, occupied = -1;
  const anchors = [];
  for (const [j, e] of level.events.entries()) {
    if (e.len) occupied = Math.max(occupied, e.d + e.len);
    if (e.d >= occupied && e.t === 'gate' && e.d < level.length - 38) anchors.push(j);
  }
  // An extra leg can follow the same gate on fork-heavy roads.
  const insert = new Map();
  for (let i = 0; i < legs.length; i++) {
    const n = Math.floor((i + (legs.length === 1 ? .45 : 0)) * anchors.length / legs.length);
    const anchor = anchors[n] ?? 0;
    if (!insert.has(anchor)) insert.set(anchor, []);
    insert.get(anchor).push(legs[i]);
  }
  for (const [j, e] of level.events.entries()) {
    const copy = { ...e, d: e.d + shift };
    if (e.t === 'gate') {
      const pair = blueprints[gate++ % blueprints.length];
      copy.gates = e.gates.map((g, i) => ({ ...g, module: pair[i % 2] }));
    }
    events.push(copy);
    for (const type of insert.get(j) || []) {
      const d = e.d + shift, side = (index + stops.length) % 2 ? -1 : 1;
      const length = type === B ? 50 : type === T || type === H || type === P ? 46 : 38;
      const stop = { type, d, length, side, index: stops.length };
      stops.push(stop);
      if (type === R) {
        events.push({ t: 'cage', d: d + 24, x: -1.45 * side, hp: 5 + index * 1.4, v: 3 + level.world * 2 });
      } else if (type === S) {
        events.push({ t: 'laser', d: d + 31, x0: side < 0 ? -3 : -.4, x1: side < 0 ? .4 : 3, period: 10, on: 10 });
      } else if (type === P || type === F || type === H) {
        stop.wave = events.reduce((n, ev) => n + (ev.t === 'wave' ? 1 : 0), 0);
        const late = level.world + 1;
        const count = type === H ? 26 + late * 9 : 12 + late * 5;
        events.push({ t: 'wave', d: d + (type === F ? 27 : 32), kind: 'zorbling',
          n: count, x0: -2.55, x1: 2.55, cols: 7, gap: 1.05, speed: .85,
          hp: Math.max(.45, (level.minionHp || 1) * (type === H ? .48 : .56)) });
      }
      shift += length;
    }
  }
  return { ...level, length: level.length + shift, events, stops };
}
