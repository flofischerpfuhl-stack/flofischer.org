/**
 * Gate prices, the company strength and its body are always legible.
 * Secondary numbers can step up a row or, for a squad change, settle
 * alongside the counter. Avoid drawing a floating reward on top of a
 * different number (in particular +6 on 14).
 */
import { label, roundRect } from './core.js';

// A gate or a squad number is measured in exactly the same font for
// many frames. Canvas text measurement can force style resolution. Keep
// bounded metrics per context and let a late Geist load replace fallback
// measurements. The two coloured plates also need this font for painting.
let metrics=new WeakMap();
const resetWidths=()=>{metrics=new WeakMap();};
globalThis.document?.fonts?.addEventListener?.('loadingdone',resetWidths);

export function roadWidth(g,text,size,weight=800,paint=false){
  let widths=metrics.get(g);
  if(!widths){widths=new Map();metrics.set(g,widths);}
  const key=weight+' '+size+' '+text;
  let width=widths.get(key);
  if(paint||width===undefined)g.font=weight+' '+size+'px Geist, Inter, system-ui, sans-serif';
  if(width===undefined){
    width=g.measureText(text).width;
    if(widths.size>=512)widths.clear();
    widths.set(key,width);
  }
  return width;
}

export function reserve(blocked, view, x, y, w, h, rows=0, gap=3) {
  const edge=w*.5, half=h*.5;
  if(view.w<w+10 || x+edge<0 || x-edge>view.w)return;
  x=Math.max(5+edge,Math.min(view.w-5-edge,x));
  const left=x-edge,right=x+edge;
  const minTop=view.h<430?45:62;
  for(let n=0;n<=rows;n++){
    let top=y-half,bottom=y+half;
    if(top<minTop||bottom>view.h-4)return;
    let above=y;
    for(const other of blocked){
      if(right+gap<=other.left || left>=other.right+gap || top>=other.bottom+gap || bottom+gap<=other.top)continue;
      above=Math.min(above,other.top-gap-half-.5);
    }
    if(above===y){
      const rect={left,right,top,bottom,x,y};
      blocked.push(rect);
      return rect;
    }
    y=above;
  }
}

// Avoid a text measurement when the other side of a gate obscures the
// object. Its model and its hit detection are both still active.
export function roadCaption(g,blocked,view,p,text,fs,color,sub,small,accent){
  const h=fs*1.35,shift=sub?Math.max(h,small*1.42):0;
  let width=roadWidth(g,text,fs);
  if(sub)width=Math.max(width,roadWidth(g,sub,small));
  const pos=reserve(blocked,view,p.x,p.y-shift*.5,width+8,h+shift,1);
  if(!pos)return;
  const y=pos.y+shift*.5;
  if(p.y-y>8){
    g.beginPath();g.moveTo(pos.x,y+h*.5);g.lineTo(p.x,p.y);
    g.strokeStyle='#fffd';g.lineWidth=1.5;g.stroke();
  }
  label(g,text,pos.x,y,fs,color,'rgba(0,0,0,.68)');
  if(sub)label(g,sub,pos.x,y-shift,small,accent,'rgba(0,0,0,.74)');
}

// Interface colours follow the actual gate operation and remaining armour.
export function companyBadge(g,x,y,w,size,shield,n){
  const h=size*1.5,top=y-h/2,ink=shield?'#563892':'#07523a';
  g.fillStyle=ink;
  roundRect(g,x-w/2,top+2.5,w,h,h/2);g.fill();
  g.fillStyle=shield?'#7641d6':'#0a975e';
  roundRect(g,x-w/2,top,w,h,h/2);g.fill();
  g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
  const inset=size*.19;
  g.beginPath();g.moveTo(x-w/2+size*.7,top+inset);
  g.lineTo(x+w/2-size*.7,top+inset);
  g.lineCap='round';g.lineWidth=1.5;g.strokeStyle='#fff8';g.stroke();
  label(g,n,x,y+1,size,'#fff',ink,900);
}

export function roadCalls(g,s,view,obstacles,badge){
  if(!s.popups.length)return;
  const blocked=obstacles.slice();
  if (badge){
    blocked.push(badge);
    if(badge.body)blocked.push(badge.body);
  }
  const compact=view.w<565||view.h<460;
  let latest=false,drawn=0;
  // Stop stacking old gains under the more recent ones. The score already
  // includes every award, even on a 300-target chain.
  for(let i=s.popups.length-1;i>=0&&drawn<7;i--){
    const p=s.popups[i];
    if(p.squad){
      if(latest)continue;
      latest=true;
    }
    const age=1-p.life/p.max;
    const sc=age<.15?.74+age*2.4:1.10-Math.min(.10,age-.15);
    let fs=Math.round((compact?17:23)*p.size*sc);
    let w=roadWidth(g,p.text,fs,900)+14;
    if(w>view.w-16){
      fs=Math.max(11,Math.floor(fs*(view.w-32)/w));
      w=roadWidth(g,p.text,fs,900)+14;
    }
    const h=fs*1.42;
    let spot;
    if(p.squad&&badge){
      const y=badge.y-7*age,dx=w/2+8;
      const left=badge.left-dx,right=badge.right+dx;
      const onRight=right+w/2+5<=view.w;
      spot=reserve(blocked,view,onRight?right:left,y,w,h) ||
           reserve(blocked,view,onRight?left:right,y,w,h) ||
           reserve(blocked,view,badge.x,badge.top-h/2-9,w,h,2);
    }else{
      const z=p.squad?p.z:p.d-s.pos;
      if(z<-.8)continue;
      const pp=s.proj(p.squad?s.px:p.x,z,p.h);
      spot=reserve(blocked,view,pp.x,pp.y,w,h,p.squad?2:0);
    }
    if(!spot)continue;
    g.globalAlpha=Math.min(1,p.life*3);
    if(p.squad){
      g.fillStyle='#102438ed';
      roundRect(g,spot.left,spot.top,w,h,h*.44);g.fill();
      g.lineWidth=1.5;g.strokeStyle=p.color;g.stroke();
    }
    label(g,p.text,spot.x,spot.y+1,fs,p.color,'rgba(0,0,0,.58)',900);
    drawn++;
  }
  g.globalAlpha=1;
}
