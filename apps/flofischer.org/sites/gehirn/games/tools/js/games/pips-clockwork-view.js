import { METALS, WIDTH, STONES, movement } from './pips-clockwork.js';
import { mountWinding } from './pips-winding-view.js';
import { NOTCHES } from './pips-winding.js';
import { SOCKET, colX } from './pips-clockwork-drive.js';

const appears = kind => s=>s?.clock?.b.tiles.some(t=>t.kind===kind);
export const CLOCK_HELP={
  goal:'Guide each stone to the socket with the same shape. Take as much time as you like. Match par for three stars.',
  touch:[
    {g:'tap',b:'Turn',t:'tap a number on the board or a coloured handle below it'},
    {g:'pin',b:'Undo',t:'tap the curved arrow, even during a fall'},
    {g:'lever',b:'Wind a card',t:'tap the brass key, enter a chain of handles, then Run. Repeat 2 copies your last two turns into one notch.'},
  ],
  keys:[
    {k:['1','…','4'],b:'Turn',t:'use the numbers or click a mechanism'},
    {k:['Z'],b:'Undo',t:'try a different route, even after a miss'},
    {k:['W'],b:'Wind',t:'open a punch card. Enter starts the run. Shift and 2, 3 or 4 repeat your last turns. Z edits the card.'},
    {k:['R'],b:'Reset',t:'return all stones to their starting pockets'},
  ],
  rules:[
    {g:'pin',t:'One handle moves every pin and fork with that number. A gap lets a stone fall.'},
    {g:'flap',t:'Arrows show the next lane. Set the forks before releasing a stone. On a tie the left stone moves first.'},
    {g:'lever',t:'Optional challenge. Starting on a fresh board, fill every socket with one card matching the notch target. Earn a brass key and three stars, even on a longer route.'},
    {g:'lever',when:appears('rocker'),t:'A striped rocker reverses after a stone travels over it.'},
    {g:'ice',when:appears('glass'),t:'A glass bridge seals after one crossing. Undo if another stone gets stuck.'},
    {g:'portal',when:appears('warp'),t:'Violet pipes drain into the other column on the same row.'},
    {g:'plate',when:appears('trip'),t:'A cog turns the matching handle as a stone passes. This takes effect on the next row.'},
    {g:'pin',when:s=>s?.clock?.b.escapement,t:'Every handle you turn swaps the white pins. A cog leaves them alone.'},
  ],
};

const INK='#102534',GOLD='#ffdb90',MILK='#fff7e2',TAU=2*Math.PI;
function circle(g,x,y,r,color) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
}
function polygon(g,coords,color) {
  g.fillStyle=color;g.beginPath();g.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
  g.closePath();g.fill();
}
const stamps=[
  [-7,0,0,-8,7,0,0,8],
  [0,-7,7,6,-7,6],
  [-2,-7,2,-7,2,-2,7,-2,7,2,2,2,2,7,-2,7,-2,2,-7,2,-7,-2,-2,-2],
  [0,-8,2,-3,8,-2,4,2,5,7,0,4,-5,7,-4,2,-8,-2,-2,-3],
  [-6,-6,6,-6,6,6,-6,6],
];
function emblem(g,i,x,y,scale,tint) {
  g.save();g.translate(x,y);g.scale(scale,scale);
  polygon(g,stamps[i],tint);
  g.restore();
}
function badge(g,x,y,n,tint,hot,scale) {
  circle(g,x,y,(hot?10:9)*scale,hot?MILK:INK);
  circle(g,x,y,7.6*scale,tint);
  g.fillStyle=INK;g.fillText(String(n+1),x,y+.6*scale);
}

function paintTile(g,c,t,flat,scale) {
  const x=t.x,y=t.y,kind=t.kind;
  const dir=movement(t,c.frame.bits,c.frame.nuts);
  const mark=t.key!=null,hot=mark&&(t.key===c.hot||t.key===c.lit);
  const col=t.clock?MILK:METALS[t.key]||GOLD;
  if(hot) {
    g.fillStyle=col+'28';g.strokeStyle=col;g.lineWidth=1.6;
    g.beginPath();g.roundRect(x-23,y-13,46,39,7);g.fill();g.stroke();
  }
  if(kind==='air') {
    if(flat)circle(g,x,y+7,2,'#38636c');
    return;
  }
  if(kind==='warp'){
    if(x<colX(t.other%WIDTH)){
      g.strokeStyle='#c398fa';g.lineWidth=1.6;g.setLineDash([2,4]);
      g.beginPath();g.moveTo(x+17,y+8);g.lineTo(colX(t.other%WIDTH)-17,y+8);g.stroke();g.setLineDash([]);
    }
    if(flat){circle(g,x,y+8,15,'#a37de5');circle(g,x,y+8,11,INK);}
    g.strokeStyle='#ecaaff';g.lineWidth=2;g.beginPath();g.arc(x,y+8,8,Math.PI*.2,Math.PI*1.6);g.stroke();
    polygon(g,[x-4,y,x+5,y,x+3,y+5],'#f4b4ff');
    return;
  }
  if(kind==='trip'){
    g.save();g.translate(x,y+8);
    for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillStyle=col;g.fillRect(-2,-14,4,6);}
    circle(g,0,0,11,col);
    badge(g,0,0,t.key,col,hot,scale);g.restore();
    return;
  }
  if(kind==='glass'){
    g.fillStyle=dir===null?'#6689a3':'#a6efff';g.fillRect(x-20,y+15,40,4);
    polygon(g,[x-9,y+9,x+1,y+11,x-3,y+16,x+9,y+24,x-6,y+19,x-2,y+14],MILK);
    return;
  }
  if(kind==='bar'){
    const shut=dir===null;
    if(flat){
      g.fillStyle=col;
      g.fillRect(x-22,y+13,shut?44:6,8);g.fillRect(x+16,y+13,6,8);
    }
    if(!shut) {
      g.strokeStyle=col;g.lineWidth=1.7;g.setLineDash([3,3]);
      g.beginPath();g.moveTo(x-7,y+17);g.lineTo(x+14,y+17);g.stroke();g.setLineDash([]);
    }
    if(t.clock) {
      circle(g,x-13,y+15,8,INK);
      g.strokeStyle=MILK;g.lineWidth=2;
      g.beginPath();g.arc(x-13,y+15,6,0,TAU);g.moveTo(x-13,y+11);g.lineTo(x-13,y+15);g.lineTo(x-10,y+17);g.stroke();
    }else badge(g,x-14,y+15,t.key,col,hot,scale);
    return;
  }
  // An arrow points along the actual output, including reversed forks.
  g.save();g.translate(x,y+10);g.scale(dir,1);
  if(flat){
    g.save();g.rotate(.48);g.fillStyle=col;g.fillRect(-19,-3.5,38,7);g.restore();
  }
  polygon(g,[7,7,12,-2,22,12],col);
  polygon(g,[10,6,13,2,18,8],INK);
  if(kind==='rocker'){
    g.strokeStyle=INK;g.lineWidth=3;
    g.beginPath();g.moveTo(-14,-3);g.lineTo(-11,-11);g.moveTo(-9,0);g.lineTo(-6,-8);g.stroke();
  }
  g.restore();
  if(mark)badge(g,x-dir*12,y+4,t.key,col,hot,scale);
}

/** Keep numbers, arrows and matching shapes crisp at full device resolution
 * while the physical components can use the adaptive 3D resolution. */
export function drawClockwork(g,s,view) {
  const c=s.clock,b=c.b,flat=!view.gl;
  g.save();
  const scale=Math.min(1.48,Math.max(1,.83/(s.layout?.s||1)));
  g.font='900 '+13*scale+'px system-ui';g.textAlign='center';g.textBaseline='middle';
  g.lineJoin='round';g.lineCap='round';
  if(flat){
    g.fillStyle='#153340';g.fillRect(46,45,268,480);
    for(let i=0;i<WIDTH;i++){g.fillStyle='#21515c';g.fillRect(colX(i)-23,55,46,458);}
  }
  for(const t of b.tiles)paintTile(g,c,t,flat,scale);
  for(let i=0;i<WIDTH;i++){
    const n=b.goal.indexOf(i), x=colX(i);
    if(n===-1){
      if(flat){g.fillStyle='#967252';g.fillRect(x-16,SOCKET+5,32,8);}
      continue;
    }
    if(flat){circle(g,x,SOCKET,19,STONES[n]);circle(g,x,SOCKET,15,INK);}
    if(c.frame.at[n]>=b.size&&c.k>=1){
      circle(g,x,SOCKET,18,STONES[n]);
    }
    emblem(g,n,x,SOCKET,1.35,STONES[n]);
  }
  for(const [i,t] of c.stones.entries()){
    if(t.scale<.03)continue;
    g.save();g.translate(t.x,t.y);g.scale(t.scale,t.scale);
    if(flat){circle(g,0,2,15,INK);circle(g,0,0,14,t.color);}
    circle(g,0,0,9.3,t.color);
    emblem(g,i,0,0,1.03,INK);
    circle(g,-5,-8,1.8,'#ffffffe8');
    g.restore();
  }
  g.restore();
}

export function mountClockwork(stage,api) {
  const dock=document.createElement('div');
  dock.className='cw-handles';dock.hidden=true;
  dock.setAttribute('role','group');dock.setAttribute('aria-label','Clockwork controls');
  dock.innerHTML=METALS.map((t,i)=>'<button type="button" style="--metal:'+t+'" data-shaft="'+i+'" aria-label="Turn handle '+(i+1)+'"><span>'+(i+1)+'</span></button>').join('')+
    '<button type="button" data-shaft="undo" aria-label="Undo the last turn" title="Undo (Z)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3 3 8l5 5M3 8h11a6 6 0 1 1 0 12H9"/></svg></button>';
  stage.append(dock);
  const buttons=[...dock.children],undo=buttons.pop();
  const winding=mountWinding(stage,dock,api);
  let active,last;
  function action(cmd){
    const s=api.session();if(!s?.clock)return;
    if(cmd==='undo')s.rewind();
    else s.pull(+cmd);
    api.refresh();
  }
  dock.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button)action(button.dataset.shaft);
  });
  const point=key=>{
    const s=api.session();
    if(s?.clock){s.highlight(key);api.refresh();}
  };
  buttons.forEach((b,i)=>{
    b.addEventListener('pointerenter',()=>point(i));
    b.addEventListener('pointerleave',()=>point(-1));
    b.addEventListener('focus',()=>point(i));
    b.addEventListener('blur',()=>point(-1));
  });
  return {
    sync(s) {
      const c=s?.clock;
      const bits=c?.frame.bits||0;
      const r=s?.roll;
      const stamp=c?[bits,c.lit,c.hot,c.pendingKey,s.pulled,!!s.result,!!s.pending,
        r?.code,r?.mode,r?.cursor].join(':'):null;
      if(active===s&&stamp===last)return;
      last=stamp;active=s;
      dock.hidden=!c||!!s.result?.won;
      winding.sync(s);
      if(!c)return;
      buttons.forEach((button,key)=>{
        button.hidden=!c.b.keys.includes(key);
        button.disabled=!!s.pending||!!s.result||r.running||r.review||(r.writing&&r.code.length>=NOTCHES);
        button.setAttribute('aria-pressed',String(!!(bits&(1<<key))));
        button.classList.toggle('is-lit',c.lit===key||c.hot===key);
        button.classList.toggle('is-queued',c.pendingKey===key);
      });
      undo.disabled=r.writing?!r.code:!s.pulled;
      undo.setAttribute('aria-label',r.writing?'Remove last notch':r.active?'Rewind card':'Undo the last turn');
    },
    key(e) {
      if(winding.key(e))return true;
      if(e.code!=='KeyZ'&&e.code!=='Backspace')return false;
      if(!e.repeat)action('undo');
      return true;
    },
  };
}
