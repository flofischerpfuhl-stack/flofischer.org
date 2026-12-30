/** A local, editable 20 × 12 drawing. Only the cells, theme and gold time are
 * copied into a challenge code. A playtest gets a fresh game grid each time. */
import { W, H } from './tanks-levels.js';
import { PIECES, RIVALS, TRICKSHOT, board } from './tanks-trickshot-levels.js';
import { GOALS } from './tanks-trickshot.js';

export const PALETTES = [
  ['Table', '#xo~^P.'],
  ['Toys', 'rszmbwgaB'],
  ['Goals', 'FH123$'],
  ['Doors', 'SDYKG='],
  ['Motion', 'O/j><UV'],
  ['Gear', '*L+!Z'],
];

export const BRUSHES = {
  '.': ['Floor', 'Erase a tile. Right-click also erases.'],
  '#': ['Wall', 'Bounce a shell off it.'],
  x: ['Crate', 'Block a shot. A mine breaks it open.'],
  o: ['Pit', 'Only shells can cross.'],
  '~': ['Ice', 'Lose traction and slide.'],
  '^': ['Vent', 'Bursts at intervals. Watch the glow.'],
  P: ['Hazel', 'Move the starting position.'],
  r: ['Rookie', 'Waits and aims.'],
  s: ['Scout', 'Patrols and dodges.'],
  z: ['Zipper', 'Fires a fast rocket after a warning.'],
  b: ['Banker', 'Bounces shots twice.'],
  m: ['Miner', 'Lays mines in your path.'],
  w: ['Swarm', 'Fires in quick succession.'],
  g: ['Ghost', 'Hides and shoots around corners.'],
  a: ['Ace', 'A fast rival with mines and rockets.'],
  B: ['Boss', 'Place the top left corner of a 2 × 2 boss. The theme sets the rival.'],
  F: ['Pennant', 'Collect every flag to win.'],
  H: ['Ring', 'Keep the ring clear for six seconds.'],
  '1': ['Bell 1', 'Hit numbered targets in order.'],
  '2': ['Bell 2', 'Hit after the first bell.'],
  '3': ['Bell 3', 'Hit after both other bells.'],
  '$': ['Star', 'Bounce a shot before hitting each star.'],
  S: ['Lever', 'Touch or shoot to open gold gates and bridges.'],
  D: ['Gate', 'The gold lever opens it.'],
  Y: ['Bridge', 'A pit until the gold lever is hit.'],
  K: ['Lock', 'Use a bank shot or a mine to open blue gates.'],
  G: ['Vault', 'A blue lock opens it.'],
  '=': ['Shutter', 'Opens and closes in time.'],
  O: ['Portal', 'Pair of portals for tanks and shots.'],
  '/': ['Mirror ↗', 'Reflects shells. A shot from the left goes up.'],
  j: ['Mirror ↘', 'Reflects shells. A shot from the left goes down.'],
  '>': ['Belt →', 'Pushes tanks right.'], '<': ['Belt ←', 'Pushes tanks left.'],
  U: ['Belt ↑', 'Pushes tanks up.'], V: ['Belt ↓', 'Pushes tanks down.'],
  '*': ['Drum', 'Shoot to light the fuse. Nearby drums light too.'],
  L: ['Laser', 'Aims a warning beam. Shoot to disable it.'],
  '+': ['Shield', 'Survive one hit.'], '!': ['Drill', 'Three shells cut through crates.'],
  Z: ['Slow', 'Slow rivals and their shots for a few seconds.'],
};
const CODES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// Deliberately independent of the order of the tool palette.
const CELLS = '.#xo~^PrszmbwgaBFH123$SDYKG=O/j><UV*L+!Z';
const UNIQUE = 'PBH123';
const SWAP = { '<':'>', '>':'<', '/':'j', j:'/' };
export const BLANK = '.'.repeat(W*H);
const make = (tiles=BLANK,world=0,par=40) => ({tiles,world,par});
export function template(n) {
  const b = TRICKSHOT[[0,11,29,39][n%4]];
  const a = Array.from(b.grid, k => '.#xo~^'[k]);
  for (const p of b.pieces) a[p.cell] = p.key;
  a[b.player[1]*W+b.player[0]] = 'P';
  for (const [type,x,y] of b.enemies) a[y*W+x] = Object.keys(RIVALS).find(k => RIVALS[k] === type);
  if (b.boss) a[(b.boss[1]-1)*W+b.boss[0]-1]='B';
  return make(a.join(''),b.world,b.par);
}
export function encode({tiles,world,par}) {
  let text = 'BB1.'+world+'.'+par+'.';
  for(let i=0;i<tiles.length;) {
    let n=1;
    while(n<64 && tiles[i+n]===tiles[i]) n++;
    text += CODES[CELLS.indexOf(tiles[i])] + CODES[n-1];
    i+=n;
  }
  return text;
}
export function decode(text) {
  if(typeof text !== 'string' || text.length>600) return null;
  const m=/^BB1\.([0-3])\.([1-9][0-9]{0,2})\.([A-Za-z0-9_-]+)$/.exec(text.trim());
  if(!m || m[3].length%2 || +m[2]<5 || +m[2]>240) return null;
  let tiles='';
  for(let i=0;i<m[3].length;i+=2){
    const c=CELLS[CODES.indexOf(m[3][i])],n=CODES.indexOf(m[3][i+1])+1;
    if(!c || tiles.length+n>W*H) return null;
    tiles+=c.repeat(n);
  }
  return tiles.length===W*H ? make(tiles,+m[1],+m[2]) : null;
}

// Flag paths must be drivable. For other goals a shot can reach across a pit.
// Treat crates and shutters as clearable. A lever can also be shot from afar.
function cutOff(tiles) {
  const seen = new Set([tiles.indexOf('P')]);
  for (const i of seen) {
    if (tiles[i]==='O') {
      seen.add(tiles.indexOf('O'));
      seen.add(tiles.lastIndexOf('O'));
    }
    for (const n of [i-W,i+W,i+1,i-1]) {
      if (n<0 || n>=W*H || Math.abs(n%W-i%W)>1 || '#o'.includes(tiles[n])) continue;
      seen.add(n);
    }
  }
  for (let i=0;i<W*H;i++) if (tiles[i]==='F' && !seen.has(i)) return true;
  return false;
}

export function inspect({tiles,world,par}) {
  const count=Object.create(null);
  let rival=0, pieces=0;
  for(const k of tiles){
    count[k]=(count[k]||0)+1;
    if(RIVALS[k])rival++;
    if(PIECES[k])pieces++;
  }
  const goals = [count.F && 'race',count.H && 'hold',(count[1]||count[2]||count[3]) && 'salvo',
    count.$ && 'banks',count.B && 'boss'].filter(Boolean);
  const mode=goals[0] || 'duel';
  let error;
  if (count.P !== 1) error='Place Hazel, the green tank, once.';
  else if (goals.length>1) error='Use one goal. Choose flags, a ring, bells, stars or a boss.';
  else if (rival>12) error='Use up to twelve rival tanks.';
  else if (pieces>28 || count.L>6 || count['^']>28) error='Use up to 28 devices, 6 lasers and 28 vents.';
  else if (UNIQUE.split('').some(k=>count[k]>1)) error='Keep one boss, one ring and one of each bell.';
  else if (count.O && count.O!==2) error='Portals work in pairs. Place exactly two.';
  else if ((count.D || count.Y) && !count.S) error='Gold gates and bridges need a lever.';
  else if (count.G && !count.K) error='Add a blue lock for the vault.';
  else if (mode==='duel' && !rival) error='Place a rival tank or a goal.';
  else if (mode==='salvo' && (!count[1] || (count[3] && !count[2]))) error='Bells must start at 1 without gaps.';
  else if (mode==='race' && cutOff(tiles)) error='A flag is cut off. Add a path or portals.';
  else if (mode==='boss'){
    const n=tiles.indexOf('B');
    if(n%W>=W-1 || n>=W*(H-1) || [n+1,n+W,n+W+1].some(i=>tiles[i]!=='.'))
      error='The boss needs a clear 2 × 2 square to its right and below.';
  }
  if(error) return {mode,error};
  const rows=Array.from({length:H},(_,i)=>tiles.slice(i*W,i*W+W));
  const level=board(world*11,'Your table',mode,par,GOALS[mode]+' · Gold in '+par+' s',rows);
  return {mode,level};
}

export class Blueprint {
  constructor(drawing=template(0)) {
    this.drawing=drawing; this.undoStack=[]; this.redoStack=[];
  }
  start(){ this.starting=this.drawing; }
  paint(i, k) {
    if (!Number.isInteger(i) || i<0 || i>=W*H || !BRUSHES[k]) return;
    let {tiles,world,par}=this.drawing;
    if(tiles[i]===k) return;
    if(UNIQUE.includes(k))tiles=tiles.replaceAll(k,'.');
    this.drawing=make(tiles.slice(0,i)+k+tiles.slice(i+1),world,par);
  }
  finish(){
    if(!this.starting)return false;
    const prev=this.starting;
    this.starting=null;
    if(encode(prev)===encode(this.drawing))return false;
    this.undoStack.push(prev); this.redoStack.length=0;
    if(this.undoStack.length>70)this.undoStack.shift();
    return true;
  }
  replace(next){this.start();this.drawing=next;return this.finish();}
  clear(){this.replace(make(BLANK,this.drawing.world,this.drawing.par));}
  mirror(){
    const a=Array.from(BLANK);
    for(let i=0;i<W*H;i++){
      const k=this.drawing.tiles[i],x=i%W;
      // The boss glyph occupies its top left tile in either orientation.
      const offset=k==='B' && x<W-1 && this.drawing.tiles[i+1]==='.' ? 1 : 0;
      if(k!=='.')a[i+W-1-2*x-offset]=SWAP[k]??k;
    }
    this.replace({...this.drawing,tiles:a.join('')});
  }
  undo(){if(this.undoStack.length){this.redoStack.push(this.drawing);this.drawing=this.undoStack.pop();}}
  redo(){if(this.redoStack.length){this.undoStack.push(this.drawing);this.drawing=this.redoStack.pop();}}
}
