/** Draw the little painted pieces on the construction tray. One unit = 40 px.
 * A board only repaints on a stroke, keyboard selection or resize. */
import { W, H } from './tanks-levels.js';

const THEMES = [
  ['#75ab8b','#70a688','#467f6b','#c4f4be','#365e52'],
  ['#dcb37c','#d4ab73','#a2744c','#ffe2ad','#80462c'],
  ['#94c4d2','#89bdce','#5589a8','#dcfbff','#2d5982'],
  ['#b8705c','#b06958','#814843','#f9af7a','#672d37'],
];
const TOY = { P:'#40c890',r:'#d58047',s:'#c3cfda',z:'#66d9dd',m:'#f4c136',
  b:'#92c132',w:'#b080ee',g:'#eeeaff',a:'#6c819d',B:'#ff6951' };
const DARK='#1a3247', GOLD='#ffd163', MOON='#fff6d2', BLUE='#7fcdff';
function block(g,x,y,w,h,r,c) {
  g.fillStyle=c; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
}
function circle(g,x,y,r,c) {
  g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
}
function line(g,ax,ay,bx,by,w,col) {
  g.lineWidth=w; g.strokeStyle=col;
  g.beginPath(); g.moveTo(ax,ay); g.lineTo(bx,by); g.stroke();
}
function letter(g,text,x,y,size,color) {
  g.font='900 '+size+'px system-ui, sans-serif';
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,x,y);
}

function toy(g,k) {
  const col=TOY[k], main=k==='P';
  block(g,2,7,36,32,8,'#0005');
  for(const x of [3,28]) {
    block(g,x,4,9,32,4,DARK);
    for(let i=0;i<5;i++)block(g,x+1,7+i*6,7,3,1,'#577386');
  }
  block(g,8,7,24,28,5,DARK); block(g,9,5,22,25,5,col);
  block(g,10,5,20,3,1,'#fff8');
  circle(g,20,19,10,DARK);
  circle(g,20,18,8,col);
  block(g,16,main ? -1:22,8,main?15:16,2,DARK);
  block(g,18,main ? 0:23,4,13,1,MOON);
  if(main){
    line(g,17,18,20,21,3,DARK); line(g,20,21,24,15,3,DARK);
  }else letter(g,k.toUpperCase(),20,18,13,k==='a'?MOON:DARK);
}
function face(g, k, region) {
  const [,,edge,hi,lo]=THEMES[region];
  if(TOY[k]){toy(g,k);return;}
  if(k==='#'||k==='x') {
    const crate=k==='x';
    block(g,1,4,38,35,5,crate?'#7b432f':lo);
    block(g,1,0,38,34,5,crate?'#ffcd85':hi);
    block(g,4,4,32,28,3,crate?'#b76636':edge);
    if(crate){
      line(g,7,7,33,28,5,'#ffb25f');
      line(g,33,7,7,28,5,'#ffbf6c');
    }else{
      block(g,5,4,30,3,1,'#fff5');
      for(const x of [10,30])for(const y of [10,25])circle(g,x,y,2,hi);
    }
    return;
  }
  if(k==='o'||k==='~'||k==='^') {
    block(g,1,1,38,38,3,k==='~'?'#adf0ff':lo);
    block(g,2,4,36,34,3,k==='~'?'#70cce7':k==='o'?'#132c3d':'#652736');
    if(k==='~'){
      line(g,6,24,22,8,4,MOON);line(g,11,30,32,9,2,MOON);
    }else if(k==='^'){
      for(let i=0;i<3;i++)line(g,9+i*11,14,9+i*11,27,6,'#ff7643');
    }else block(g,3,31,34,6,2,'#345266');
    return;
  }
  if(k==='/'||k==='j'){
    const a=k==='/'?34:6;
    line(g,6,a,34,40-a,10,DARK);line(g,6,a,34,40-a,6,'#8becff');
    line(g,6,a,34,40-a,2,'#f8feff');return;
  }
  if('GDY='.includes(k)){
    const c=k==='G'?BLUE:k==='='?'#74ffe0':GOLD;
    block(g,1,4,38,33,4,DARK);
    for(let x=0;x<3;x++)line(g,6+10*x,28,13+10*x,12,6,c);
    if(k==='Y')for(const y of [6,33])line(g,4,y,36,y,2,c);
    return;
  }
  if(k==='F'){
    block(g,3,29,25,9,3,DARK);
    block(g,10,3,5,31,2,MOON);
    block(g,15,4,21,14,2,'#ff6357');
    block(g,16,4,20,3,1,'#ffb078');
    return;
  }
  if(k==='*'){
    block(g,5,4,30,34,7,DARK);block(g,6,1,28,31,6,'#e54934');
    for(const y of [5,23])block(g,5,y,30,4,1,'#ffd899');
    circle(g,20,16,5,MOON);return;
  }
  if('><UV'.includes(k)){
    block(g,1,3,38,34,5,DARK);
    g.save();g.translate(20,20);
    g.rotate([0,Math.PI,-Math.PI/2,Math.PI/2]['><UV'.indexOf(k)]);
    for(const x of [-10,2]) {
      line(g,x,-8,x+7,0,5,'#96edd0');line(g,x+7,0,x,8,5,'#96edd0');
    }
    g.restore();return;
  }
  if(k==='O'||k==='H'||k==='L'){
    const c=k==='O'?'#ed98ff':k==='H'?GOLD:'#fe6940';
    circle(g,20,21,19,DARK);circle(g,20,19,17,c);circle(g,20,19,12,'#27324e');
    if(k==='L')circle(g,20,19,7,c);
    else if(k==='O'){circle(g,20,19,8,'#a082f2');circle(g,20,19,5,DARK);}
    else letter(g,'H',20,19,18,GOLD);
    return;
  }
  const c='K+'.includes(k)?BLUE:k==='!'?'#8aefbb':GOLD;
  circle(g,20,22,17,DARK);circle(g,20,18,16,MOON);circle(g,20,19,14,c);
  if(k==='Z'){
    line(g,20,19,20,8,4,DARK);line(g,20,19,27,23,4,DARK);
  }else if(k==='K'||k==='S'){
    block(g,10,20,20,8,3,DARK);
    line(g,20,23,25,10,4,DARK);circle(g,25,10,5,'#e2543d');
  }else letter(g,({'$':'★','!':'»'})[k]||k,20,19,24,DARK);
}
export function paintBrush(canvas, k, world) {
  const g=canvas.getContext('2d');
  canvas.width=canvas.height=80;
  g.scale(2,2); g.lineCap='round';
  if(k==='.') {
    block(g,5,5,30,30,6,THEMES[world][0]);
    line(g,10,10,30,30,4,DARK);line(g,30,10,10,30,4,DARK);
  }else face(g,k,world);
}
export function paintBoard(canvas,{tiles,world},cursor) {
  const width = Math.min(1960, Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2)/W)*W);
  if(!width) return;
  if(canvas.width!==width){canvas.width=width;canvas.height=width*H/W;}
  const g=canvas.getContext('2d');
  const scale=width/(W*40);
  g.setTransform(scale,0,0,scale,0,0);
  g.lineCap='round';
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    g.fillStyle=THEMES[world][(x+y)&1];g.fillRect(x*40,y*40,40,40);
    g.fillStyle='#13283826';
    g.fillRect(x*40,y*40,40,.92);g.fillRect(x*40,y*40,.92,40);
  }
  g.strokeStyle='#fffdcd59';g.lineWidth=2;g.setLineDash([6,7]);
  g.beginPath();g.moveTo(W*20,0);g.lineTo(W*20,H*40);g.moveTo(0,H*20);g.lineTo(W*40,H*20);g.stroke();
  g.setLineDash([]);
  const ring=tiles.indexOf('H');
  if(ring>=0){
    const x=(ring%W+.5)*40,y=(Math.floor(ring/W)+.5)*40;
    circle(g,x,y,78,'#ffd23944');
    g.beginPath();g.arc(x,y,78,0,Math.PI*2);g.strokeStyle=GOLD;g.lineWidth=3;g.stroke();
  }
  for(let i=0;i<tiles.length;i++) if(tiles[i]!=='.'){
    g.save();g.translate(i%W*40,Math.floor(i/W)*40);
    if(tiles[i]==='B')g.scale(2,2);
    face(g,tiles[i],world);g.restore();
  }
  if(cursor>=0){
    const x=cursor%W*40,y=Math.floor(cursor/W)*40;
    g.strokeStyle=DARK; g.lineWidth=5;g.strokeRect(x+2,y+2,36,36);
    g.strokeStyle=MOON; g.lineWidth=3;g.strokeRect(x+2,y+2,36,36);
  }
}
