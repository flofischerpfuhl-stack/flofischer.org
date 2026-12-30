import { ECHO, echoSize, NOTCHES } from './pips-winding.js';
import { METALS } from './pips-clockwork.js';

const keyArt='<svg viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 14h12v5m-6-5v4"/><circle cx="10" cy="14" r="7"/><path d="M7 14h2"/></svg>';

export function mountWinding(stage,dock,api) {
  const button=document.createElement('button');
  button.type='button';button.className='cw-wind';button.title='Wind up a punch card (W)';
  button.setAttribute('aria-label','Wind up a punch card');button.innerHTML=keyArt;
  dock.prepend(button);
  const panel=document.createElement('section');
  panel.className='cw-card';panel.hidden=true;panel.setAttribute('aria-label','Winding card');
  panel.innerHTML=`
    <div class="cw-paper">
      <strong data-notches></strong>
      <ol aria-label="Program"></ol>
      <span class="cw-status" role="status"></span>
    </div>
    <div class="cw-program">
      <small>Repeat last</small>
      ${[2,3,4].map(n=>'<button type="button" data-roll="'+ECHO[n-2]+'" title="Repeat last '+n+' handles (Shift+'+n+')" aria-label="Repeat last '+n+' handles">↻ '+n+'</button>').join('')}
      <button type="button" data-roll="clear">Clear</button>
      <button type="button" data-roll="best">Best</button>
      <button type="button" data-roll="go">Run</button>
      <button type="button" data-roll="edit">Edit</button>
    </div>`;
  stage.append(panel);
  const controls=Object.fromEntries([...panel.querySelectorAll('button')].map(b=>[b.dataset.roll,b]));
  const paper=panel.querySelector('ol'),goal=panel.querySelector('strong'),status=panel.querySelector('.cw-status');
  const operate=cmd=>{
    const s=api.session(),r=s?.roll;
    if(!r)return;
    if(cmd==='wind')r.toggle(s);
    else if(cmd==='edit')r.recall(s);
    else if(cmd==='go')r.start(s);
    else r.press(s,cmd);
    api.refresh();
  };
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b)operate(b.dataset.roll);
  });
  button.addEventListener('click',e=>{e.stopPropagation();operate('wind');});
  let previous;
  return {
    sync(s) {
      const r=s?.roll;
      panel.hidden=!r?.active||!!s.result;
      if(!r)return;
      button.disabled=!!s.pending||!!s.result||!!s.clock.film&&!r.running;
      button.setAttribute('aria-pressed',String(r.active));
      button.setAttribute('aria-label',r.running?'Stop and edit':r.active?'Close punch card':'Wind up a punch card');
      button.classList.toggle('has-key',!!r.best);
      if(panel.hidden)return;
      const won=r.origin===0;
      goal.textContent=won?'Key '+r.code.length+'/'+r.target:'+'+r.code.length;
      goal.title=won?'Match this many notches from the start to earn the brass key.':'Resume from this turn. Brass keys need a fresh board.';
      const stamp=r.code+':'+r.current;
      if(stamp!==previous) {
        previous=stamp;paper.replaceChildren();
        const slots=Math.max(r.target,r.code.length,4);
        for(let i=0;i<slots;i++) {
          const mark=r.code[i],item=document.createElement('li');
          if(mark) {
            item.className='is-filled';
            if(ECHO.includes(mark)) {
              item.classList.add('is-echo');
              item.textContent='↻'+echoSize(mark);
              item.setAttribute('aria-label','Repeat '+echoSize(mark));
            } else {
              item.textContent=mark;
              item.style.setProperty('--pin',METALS[+mark-1]);
            }
          }
          if(i===r.current)item.classList.add('is-current');
          paper.append(item);
        }
      }
      status.textContent=r.running?'Turn '+(r.cursor+1)+' / '+r.turns.length:
        r.review?'Card spent. Edit to rewind.':!r.code?'Tap handles, then run.':
        r.code.length===NOTCHES?'Card full':r.turns.length+' turns';
      for(const [cmd,b] of Object.entries(controls)) {
        b.hidden=cmd==='edit'?r.writing:!r.writing||cmd==='best'&&!r.best;
        b.disabled=ECHO.includes(cmd)?r.turns.length<echoSize(cmd)||r.code.length===NOTCHES:
          (cmd==='go'||cmd==='clear')&&!r.code;
      }
      panel.classList.toggle('is-playing',!r.writing);
    },
    key(e) {
      const s=api.session(),r=s?.roll;
      if(!r)return false;
      const k=e.code,repeat=e.shiftKey&&/^(Digit|Numpad)[234]$/.test(k);
      const cmd=k==='KeyW'?'wind':
        r.writing&&repeat?ECHO[+k.at(-1)-2]:
        r.writing&&k==='Delete'?'clear':
        r.active&&(k==='Enter'||k==='NumpadEnter')&&(k!=='Enter'||!e.target.closest?.('button'))?
          r.writing?'go':'edit':null;
      if(!cmd)return false;
      if(!e.repeat)operate(cmd);
      return true;
    },
  };
}
