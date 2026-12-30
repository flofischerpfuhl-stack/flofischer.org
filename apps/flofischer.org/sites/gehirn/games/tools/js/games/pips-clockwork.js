/**
 * Clockwork shafts. A key drives every latch and fork bearing its number.
 * Gravity resolves one row at a time, from the bottom up. Two arrivals at
 * the same point queue left to right. Trip wheels click between rows.
 * The renderer, undo stack and hint search all use this exact transition.
 */
export const WIDTH = 5;
export const METALS = ['#ffb02d','#48ccea','#ea72ac','#94db73'];
export const STONES = ['#69ebae','#ff957c','#8eaeff','#fede69','#d697fb'];

export function movement(tile,bits,nuts) {
  switch(tile.kind) {
    case 'bar': return !!(bits&tile.bit)===tile.flip ? null : 0;
    case 'fork': return !!(bits&tile.bit)===tile.flip ? -1 : 1;
    case 'rocker': return !!(nuts&tile.nut)===tile.flip ? -1 : 1;
    case 'ramp': return tile.flip?1:-1;
    case 'warp': return tile.other - tile.at;
    case 'glass': return nuts&tile.nut?null:0;
    default: return 0;
  }
}

export function mechanism({rows,start,goal}) {
  if(!rows.length || rows.some(r=>r.length!==WIDTH))throw Error('Clockwork needs five lanes');
  const keys=new Set(), tiles=[];
  let next=1;
  for(const [at,ch] of [...rows.join('')].entries()){
    const tile={at,ch,kind:'air',flip:false,bit:0,nut:0};
    if('ABCDabcd'.includes(ch)) {
      tile.kind='bar';tile.flip=ch===ch.toLowerCase();tile.key='ABCD'.indexOf(ch.toUpperCase());
    } else if('1234!@#$'.includes(ch)) {
      tile.kind='fork';tile.flip='!@#$'.includes(ch);tile.key='1234!@#$'.indexOf(ch)%4;
    } else if('Hh'.includes(ch)) {
      // The white escapement advances on EVERY key, including a key
      // used only to set a distant fork. A mid-fall trip does not wind it.
      tile.kind='bar';tile.bit=16;tile.flip=ch==='h';tile.clock=true;
    } else if('pqrs'.includes(ch)) {
      tile.kind='trip';tile.key='pqrs'.indexOf(ch);
    } else if('<>'.includes(ch)) {
      tile.kind='ramp';tile.flip=ch==='>';
    } else if('*+~'.includes(ch)) {
      if(next>0x40000000)throw Error('Too many moving parts');
      tile.kind=ch==='~'?'glass':'rocker';tile.flip=ch==='+';
      tile.nut=next;next*=2;
    } else if(ch==='0') {
      tile.kind='warp';
      const row=rows[Math.floor(at/WIDTH)];
      const left=row.indexOf('0'),right=row.lastIndexOf('0');
      if(left===right||row.indexOf('0',left+1)!==right)throw Error('Unpaired tubes');
      tile.other=at+((at%WIDTH)===left?right-left:left-right);
    } else if(ch!=='.')throw Error('Unknown clock part '+ch);
    if(tile.key!=null){tile.bit=1<<tile.key;keys.add(tile.key);}
    tiles.push(tile);
  }
  const size=tiles.length;
  return {tiles,keys:[...keys].sort(),size,rows:rows.length,goal,escapement:tiles.some(t=>t.clock)?16:0,
    initial:{at:start.slice(),bits:0,nuts:0}};
}

export const placed=(b,s)=>s.at.every(at=>at>=b.size);
export const clockKey=s=>s.bits+':'+s.nuts+':'+s.at.join('/');

export function clockStep(b,previous,key,film=null) {
  const at=previous.at.slice();
  let bits=previous.bits^(1<<key)^b.escapement,nuts=previous.nuts;
  if(film)film.push({at:at.slice(),bits,nuts,key});
  const order=[];
  for(let i=0;i<at.length;i++)if(at[i]<b.size)order.push(i);
  for(;;) {
    let moved=false,flip=0,fault=null;
    // A lower marble clears its pocket for the next one on this same beat.
    order.sort((i,j)=>Math.floor(at[j]/WIDTH)-Math.floor(at[i]/WIDTH)||at[i]-at[j]);
    for(const i of order){
      const p=at[i];
      if(p>=b.size)continue;
      const tile=b.tiles[p],dir=movement(tile,bits,nuts);
      if(dir===null)continue;
      const x=p%WIDTH+dir,q=p+WIDTH+dir;
      if(x<0||x>=WIDTH) {
        fault={i,p,dir,reason:'That path leads out of the tower.'};
        break;
      }
      if(q>=b.size && ((b.goal&&x!==b.goal[i])||at.includes(q))) {
        fault={i,p,dir,reason:'The shape on this socket belongs to another stone.'};
        break;
      }
      if(at.includes(q))continue;
      if(tile.kind==='glass'||tile.kind==='rocker')nuts^=tile.nut;
      if(tile.kind==='trip')flip^=tile.bit;
      at[i]=q;moved=true;
    }
    bits^=flip;
    if(film&&(moved||fault))film.push({at:at.slice(),bits,nuts,flip,fault});
    if(fault)return null;
    if(!moved)return {at,bits,nuts};
  }
}

/** Breadth-first hints are optional and bounded. A dead position is
 * distinguishable from an exhausted search budget. */
export function clockRoute(b,initial=b.initial,limit=9000) {
  const states=[initial], paths=[''], seen=new Set([clockKey(initial)]);
  for(let i=0;i<states.length;i++){
    if(i===limit)return {budget:true};
    const s=states[i];
    if(placed(b,s))return {steps:paths[i],explored:i+1};
    for(const key of b.keys){
      const next=clockStep(b,s,key);
      if(!next)continue;
      const id=clockKey(next);
      if(seen.has(id))continue;
      seen.add(id);
      states.push(next);paths.push(paths[i]+(key+1));
    }
  }
  return null;
}
