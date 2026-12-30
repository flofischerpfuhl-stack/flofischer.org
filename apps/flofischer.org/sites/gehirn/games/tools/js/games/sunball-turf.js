/** Painted grounds for the four stadiums. Coordinates in metres, as on
 * the pitch. The outer cloth repeats independently below the table. */
import * as T from 'three';
import { SIDE, END } from './sunball-courts.js';

export const FABRICS=[
  {turf:'#448360',dark:'#195753',light:'#7ec883',cloth:'#13293d',line:'#d9ffd2',brass:'#ffc466',rail:0x146858},
  {turf:'#b57143',dark:'#764149',light:'#edbb5e',cloth:'#42273c',line:'#fff0cc',brass:'#ffda7c',rail:0xa94e2e},
  {turf:'#396d9b',dark:'#27486e',light:'#69c8d1',cloth:'#0f2144',line:'#cefffe',brass:'#94f6ff',rail:0x2e578a},
  {turf:'#7d3245',dark:'#361f40',light:'#c65e50',cloth:'#271834',line:'#ffebc2',brass:'#ffc468',rail:0x773842},
];
const TAU=Math.PI*2;
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',{alpha:false});
}
function map(g){
  const t=new T.CanvasTexture(g.canvas);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
function circle(g,r,paint,width=0){
  g.beginPath();g.arc(0,0,r,0,TAU);
  if(width){g.strokeStyle=paint;g.lineWidth=width;g.stroke();}
  else{g.fillStyle=paint;g.fill();}
}
function pointed(g,r,k,n,paint){
  g.beginPath();
  for(let j=0;j<n*2;j++){
    const a=TAU*j/(2*n),d=(j&1)?k:r;
    g.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  }
  g.closePath();g.fillStyle=paint;g.fill();
}
function crest(g,p,world) {
  g.save();
  circle(g,2.52,p.dark+'66');
  circle(g,2.35,p.line+'b7',.041);
  circle(g,1.91,p.line+'69',.031);
  for(let i=0;i<32;i++){
    g.fillStyle=i%4?p.line+'98':p.brass;
    const r=i%4?.061:.195;
    g.fillRect(-.023,-2.27,.046,r);
    g.rotate(TAU/32);
  }
  pointed(g,1.82,.9,[12,8,6,16][world],p.light+'b8');
  circle(g,.95,p.dark);
  circle(g,.85,p.brass,.065);
  if(!world){
    for(let i=0;i<4;i++){
      g.fillStyle=p.light;
      g.beginPath();g.ellipse(.26,-.26,.19,.32,Math.PI/4,0,TAU);g.fill();g.rotate(Math.PI/2);
    }
  }else if(world===2){
    g.strokeStyle=p.line;g.lineWidth=.059;
    for(let j=0;j<6;j++){
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-.7);
      g.moveTo(-.15,-.54);g.lineTo(0,-.39);g.lineTo(.15,-.54);g.stroke();g.rotate(TAU/6);
    }
  }else pointed(g,.67,.34,world===1?8:4,p.brass);
  circle(g,.125,p.line);g.restore();
}
export function pitchMap(world){
  const w=2*SIDE,h=2*END;
  const g=canvas(896,1316),p=FABRICS[world];
  let seed=547+world*313;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  g.scale(70,70);g.translate(SIDE,END);
  const grad=g.createRadialGradient(-1.3,-1,1.4,0,0,12.4);
  grad.addColorStop(0,p.light);grad.addColorStop(.58,p.turf);grad.addColorStop(1,p.dark);
  g.fillStyle=grad;g.fillRect(-SIDE,-END,w,h);
  g.fillStyle=p.dark+'40';g.fillRect(-SIDE,-END,w,h);
  g.fillStyle='#fffbda10';
  for(let i=-5;i<5;i+=2)g.fillRect(-SIDE,i*(h/10),w,h/10);
  // Fine tufts and occasional crossing mower lines.
  for(let i=0;i<5200;i++){
    const x=(random()-.5)*w,y=(random()-.5)*h;
    g.fillStyle=i%3?'#fffbd71e':'#07142518';
    g.fillRect(x,y,.012+random()*.045,.015+random()*.09);
  }
  g.lineWidth=.018;g.strokeStyle=p.line+'15';
  for(let i=-14;i<=14;i++){g.beginPath();g.moveTo(i-7,-END);g.lineTo(i+7,END);g.stroke();}
  g.lineWidth=.06;g.strokeStyle=p.line+'9f';
  g.strokeRect(.14-SIDE,.14-END,w-.28,h-.28);
  g.fillStyle=p.line+'b0';g.fillRect(-SIDE,-.035,w,.07);
  crest(g,p,world);
  for(let end=0;end<2;end++){
    const accent=end?'#49ffd3':'#ff9251';
    g.save();g.translate(0,-END);
    g.fillStyle=accent+'40';
    g.beginPath();g.arc(0,0,3.55,0,Math.PI);g.fill();
    g.lineWidth=.082;g.strokeStyle=p.line+'c8';g.stroke();
    g.beginPath();g.arc(0,0,3.72,0,Math.PI);
    g.lineWidth=.036;g.strokeStyle=accent;g.stroke();
    g.fillStyle=accent;g.fillRect(-SIDE,0,SIDE*2,.155);
    g.fillStyle='#0a1f2c31';
    g.beginPath();g.arc(0,0,1.53,0,Math.PI);g.fill();
    for(const dir of [-1,1]){
      g.save();g.scale(dir,1);
      g.lineWidth=.056;g.strokeStyle=p.line+'be';
      g.beginPath();g.arc(SIDE,0,1.2,.5*Math.PI,Math.PI);g.stroke();
      g.translate(SIDE-.43,.55);
      g.fillStyle=p.brass+'c8';
      for(let j=0;j<28;j++)g.fillRect(-.08,j*.307,j%4?.12:.29,.042);
      g.restore();
    }
    g.restore();
    g.rotate(Math.PI);
  }
  // The cushions and inlaid marquetry cast a soft inner lip.
  for(let i=0;i<12;i++){
    g.lineWidth=(i+1)*.116;g.strokeStyle='#04133109';
    g.strokeRect(-SIDE,-END,w,h);
  }
  return map(g);
}

export function drape(world){
  const g=canvas(384,384),p=FABRICS[world];
  g.fillStyle=p.cloth;g.fillRect(0,0,384,384);
  g.strokeStyle=p.brass+'1c';g.lineWidth=1.6;
  for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
    g.save();g.translate(i*96,j*96);
    g.rotate(Math.PI/4);g.strokeRect(-33.94,-33.94,67.88,67.88);
    if((i+j)%2)pointed(g,20,5,4,p.brass+'18');
    else{circle(g,9,p.light+'33',1.8);circle(g,4,p.light+'21');}
    g.restore();
  }
  const t=map(g);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(16,16);
  return t;
}
