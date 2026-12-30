import { label, roundRect } from './core.js';
import { TEAM, COLORS, AMMO, FUEL } from './tanks-duel.js';

export function drawDuel(g,s,view) {
  const d=s.duel;
  g.save();
  for(const p of s.tanks) {
    if(!p.alive)continue;
    const c=COLORS[p.seat];
    s.ring(g,p.x,p.y,p===s.player?.68:.56,c);
    const q=s.proj(p.x,p.y,.93);
    const x=Math.max(24,Math.min(view.w-24,q.x)), y=Math.max(54,q.y-6);
    g.fillStyle='#062438e5';
    roundRect(g,x-21,y-6,42,12,5);g.fill();
    for(let i=0;i<5;i++) {
      g.fillStyle=i<p.hp?c:'#ffffff40';
      roundRect(g,x-18+i*7.5,y-3,6,6,1.8);g.fill();
    }
  }
  if(!s.result&&!d.waiting) {
    const cur=d.fired?'Volley':d.ammo.name+' · '+d.ammo.text;
    const text=TEAM[d.seat]+'   '+s.tanks[0].hp+' : '+s.tanks[1].hp+'   '+cur;
    const size=view.w<490?12:14;
    const x=view.w/2,y=view.h-21;
    const w=Math.min(view.w-10,text.length*size*.61+30);
    g.fillStyle='#0c2438e9';roundRect(g,x-w/2,y-14,w,27,11);g.fill();
    g.fillStyle=d.color;roundRect(g,x-w*.44,y+9,w*.88*d.fuel/FUEL,3,1);g.fill();
    label(g,text,x,y-2,size,d.color,'#061523');
  }
  g.restore();
}

export function mountDuel(stage,api) {
  const box=document.createElement('div');
  box.className='dd-turn'; box.hidden=true;
  box.innerHTML=`
    <section>
      <small></small><h2></h2>
      <div class="dd-life"><span></span><b>vs</b><span></span></div>
      <p></p><button type="button">Ready</button>
    </section>
    <div role="group" aria-label="Select ammo">${AMMO.map((a,i)=>`<button type="button" title="${a.text} (${i+1})"><b>${a.symbol}</b>${a.name}</button>`).join('')}</div>`;
  stage.append(box);
  const [cover,rack]=box.children;
  const [kicker,title,life,tip,button]=cover.children;
  const ready=()=>{
    const s=api.session();
    if(!s?.duel?.waiting)return;
    s.duel.ready(s);
    api.refresh();
    stage.querySelector('canvas:not(.gm-canvas--gl)').focus?.({preventScroll:true});
  };
  button.addEventListener('click',ready);
  for (const [i,b] of [...rack.children].entries())b.addEventListener('click',()=>{
    const s=api.session();
    if(s?.duel) {s.duel.equip(s,i);api.refresh();}
  });
  let turn,ammo,shot,waiting,touch,last;
  return {
    key(e) {
      const d=api.session()?.duel;
      if (!d?.waiting || !['Space','Enter'].includes(e.code)) return false;
      if (!e.repeat) ready();
      return true;
    },
    sync(s) {
      const d=s?.duel;
      if(!d||s.result){if(!box.hidden)box.hidden=true;return;}
      if(!box.hidden&&s===last&&turn===d.turn&&ammo===d.round&&shot===d.fired&&waiting===d.waiting&&touch===s.touchMode)return;
      last=s;turn=d.turn;ammo=d.round;shot=d.fired;waiting=d.waiting;touch=s.touchMode;
      box.hidden=false;
      box.classList.toggle('is-waiting',waiting);
      cover.hidden=!waiting;
      rack.hidden=waiting||shot||touch;
      box.style.setProperty('--seat',d.color);
      if(waiting) {
        kicker.textContent=s.L.name+' · Turn '+turn;
        title.textContent=d.name+' to play';
        for(const i of [0,1])life.children[i*2].textContent=TEAM[i]+' '+s.tanks[i].hp;
        tip.textContent=turn>=19?'Sudden death. The next hit wins.':turn===1?
          'Drive up to four tiles, aim, then fire once. A bank shot takes two hearts.':
          'Pass the device to '+d.name+'. You have one drill, fan and crown per match.';
        button.textContent='Ready · '+d.name;
      }
      for(const [i,b] of [...rack.children].entries()) {
        b.disabled=!d.stock[d.seat][i];b.setAttribute('aria-pressed',String(i===ammo));
      }
    },
  };
}
