import { label, roundRect } from './core.js';

const ICON = {
  star:'★',shield:'+',drill:'»',clock:'◷',portal:'◎',switch:'◆',bank:'◆',
  door:'‖',vault:'‖',shutter:'↔',bridge:'=',emitter:'⊙',flag:'⚑',slash:'/',backslash:'\\',drum:'✹',
};
const COLORS = { drum:'#ff654b', portal:'#eba0ff', bank:'#75cbff', vault:'#75cbff',
  emitter:'#ff764f', shutter:'#48f5d2', drill:'#76ffbf', shield:'#83edff', slash:'#e0faff',backslash:'#e0faff' };
const text = (g, str, x, y, size, tint) => label(g,str,x,y,size,tint,'#10203b',900);

export function drawTrickshots(g, s, view) {
  const c = s.cup;
  for (const p of c.pieces) {
    if (p.used) continue;
    const bell = p.kind === 'bell';
    if (!view.gl && p.kind === 'hill') {
      s.ring(g,p.x,p.y,1.95,c.contested ? '#ff664e' : '#ffe772',.3);
      continue;
    }
    const show = bell || p.kind === 'star' || p.kind === 'drill' || p.kind === 'shield' || p.kind === 'clock';
    if (view.gl && !show) continue;
    const {x,y,s:k} = s.proj(p.x,p.y,show ? .613 : .28);
    let color = COLORS[p.kind] || '#ffdd71';
    if (bell) color = Number(p.key) === c.count+1 ? '#ffffce' : '#a9bdcc';
    if (!view.gl) {
      g.fillStyle = '#1c3649';
      roundRect(g,x-.43*k,y-.43*k,k*.86,k*.86,.168*k); g.fill();
      g.lineWidth = 2; g.strokeStyle = color; g.stroke();
    }
    text(g,bell ? p.key : ICON[p.kind] || (p.key === 'U' ? '↑' : p.key === 'V' ? '↓' : p.key),
      x,y,Math.round(Math.max(13,k*(bell ? .52 : .45))),color);
  }
  if (s.result || s.preview || s.duel || s.t < s.readyT + .44) return;
  const progress = c.total ? '  ' + (c.mode === 'hold' ? c.count.toFixed(1) : c.count) + '/' + c.total : '';
  const badges = [c.shield ? '◆ '+c.shield : '', c.drill ? '» '+c.drill : '', c.clock>0 ? '◷ '+Math.ceil(c.clock) : ''].filter(Boolean);
  const title = c.toast?.until > s.t ? c.toast.text : c.contested && c.hill ? 'Ring contested' : c.goal + progress;
  ribbon(g,s,view,[title,...badges].join('   ·   '),c.toast?.until>s.t,c.contested);
}

export function drawEncore(g,s,view) {
  const card=s.encore;
  if (s.result || s.preview || s.t < s.readyT + .44) return;
  if (card.test==='home') s.ring(g,card.x,card.y,2,card.away?'#fce881':'#a8e7d5',.09);
  const met=card.earned(s);
  ribbon(g,s,view,(met?'◆  ':'◇  ')+card.status(s),met,false);
}

function ribbon(g,s,view,line,earned,warning) {
  const {w,h} = view, phone = s.touchMode && s.pad.portrait, compact = w < 520 || h < 450;
  const size = compact ? 11 : 13;
  g.font = '800 '+size+'px Geist, Inter, system-ui, sans-serif';
  const bw = Math.min(w - 18, Math.ceil(g.measureText(line).width) + 22);
  const top = phone ? Math.min(h-33, s.pad.btn.y + s.pad.btn.r + 26) : h-22;
  const x = w / 2;
  g.fillStyle = '#101e34ed'; roundRect(g,x-bw/2,top-13,bw,26,10);g.fill();
  g.strokeStyle = warning ? '#ff9169' : '#fff3cb71'; g.lineWidth = 1;g.stroke();
  g.textAlign = 'center'; g.textBaseline='middle';
  g.fillStyle = earned ? '#ffde78' : '#fff6dc';
  g.fillText(line,x,top+.5,bw-10);
}

const ENAMEL = ['#155852','#7d3b31','#244476','#592743'];

/** Tournament nameplate, only during the existing pre-round countdown.
 * Give long club names and playtest levels their own measured type size. */
export function drawNameplate(g, view, level, caption, elapsed) {
  const {w,h,reduced}=view;
  const half=Math.min(248,(w-32)/2), height=h<395?70:w<461?80:92;
  const u=reduced?1:Math.min(1,elapsed/.22);
  const x=Math.round(w/2), y=Math.round(h*.42+8-14*(1-u)**3);
  const left=x-half, top=y-height/2;
  g.save();
  g.lineJoin='round';
  g.fillStyle='#140d24c9';
  roundRect(g,left,top+4,half*2,height,17);g.fill();
  g.fillStyle='#ffda81';
  roundRect(g,left,top,half*2,height,17);g.fill();
  const enamel=g.createLinearGradient(0,top,0,top+height);
  enamel.addColorStop(0,ENAMEL[level.world]??ENAMEL[0]);
  enamel.addColorStop(1,'#112334');
  g.fillStyle=enamel;
  roundRect(g,left+3,top+3,half*2-6,height-6,14);g.fill();
  g.lineWidth=1;g.strokeStyle='#ffefb87a';
  roundRect(g,left+6,top+6,half*2-12,height-12,11);g.stroke();
  for(const side of [-1,1]) {
    const sx=x+side*(half-16);
    g.fillStyle='#081526';
    g.beginPath();g.arc(sx,y+1,5,0,Math.PI*2);g.fill();
    g.fillStyle='#ffc15b';
    g.beginPath();g.arc(sx,y,4.4,0,Math.PI*2);g.fill();
    g.strokeStyle='#66351a';g.lineWidth=1.5;
    g.beginPath();g.moveTo(sx-2,y+2*side);g.lineTo(sx+2,y-2*side);g.stroke();
  }
  g.textAlign='center';g.textBaseline='middle';
  const face=' Geist, Inter, system-ui, sans-serif', room=half*2-55;
  const letter=(text,bold,size,min,dy,tint)=>{
    g.font=bold+' '+size+'px'+face;
    const length=g.measureText(text).width;
    if(length>room)g.font=bold+' '+Math.max(min,Math.floor(size*room/length))+'px'+face;
    g.fillStyle='#0c1128';g.fillText(text,x,y+dy+2,room);
    g.fillStyle=tint;g.fillText(text,x,y+dy,room);
  };
  letter(level.name,860,height<80?26:w<461?24:32,15,-.115*height,'#fff9e7');
  letter(caption,690,height<80?14:w<461?13:16,11,.205*height,'#ffdf95');
  g.restore();
}
