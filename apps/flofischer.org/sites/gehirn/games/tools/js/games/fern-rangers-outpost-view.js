/** Cutaway of the lookout towers. The visible bottom stair of each
 * column is always the next move. One large focus target per staircase. */
const badge = path => '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#132539" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';

const key = badge('<path d="M22 18a10 10 0 1 1 9 9L16 42h-9v-9Zm10-5a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z" fill="#ffdb6c" fill-rule="evenodd"/><path d="m18 34 3 3m-9 1 13-13"/>');
const guard = badge('<path d="M15 12V6m18 6V6M10 26h28v13H10z" fill="#f69760"/><rect x="7" y="9" width="34" height="24" rx="9" fill="#e77960"/><path d="M11 17q2-6 10-6h10" stroke="#ffd99e"/><rect x="12" y="17" width="24" height="10" rx="5" fill="#193445"/><path d="M17 21h4m6 0h4" stroke="#fff4b7"/><path d="M14 37v6m20-6v6" stroke-width="6"/>');
const scout = badge('<path d="M6 45v-8l9-6h18l9 6v8" fill="#399aa5"/><path d="M10 14h28v10a14 13 0 0 1-28 0Z" fill="#ffce96"/><path d="M17 22v3m14-3v3m-10 5q3 2 6 0"/><path d="M4 13Q-1 3 20 3C35 2 39 5 38 15L13 19Z" fill="#24538a"/><path d="m14 18 29-5-3 5-24 2Z" fill="#102c4a"/><path d="m27 6 4 3-4 4-4-3Z" fill="#f7c861" stroke="none"/>');
const arch = badge('<path d="M5 42V7h8v6h7V7h8v6h7V7h8v35h-9V30a10 10 0 0 0-20 0v12Z" fill="currentColor"/><path d="M5 18h38M9 33v4m30-5v5" stroke-width="3"/>');
const wing = badge('<path fill="#f3724b" d="M3 15h42v8H29l-2 14h7v5H14v-5h7l-2-14H3Z"/><rect x="19" y="5" width="10" height="21" rx="5" fill="#de773d"/><path d="M14 6h20m-11 7h2M8 16v6m32-6v6" stroke="#ffe699"/>');
const lift = badge('<path d="M17 30l4 9m10-9-4 9" stroke="#fff4cf"/><path d="M8 16a16 14 0 1 1 32 0q0 7-10 17H18Q8 23 8 16Z" fill="#68e8c1"/><path d="M24 3q-12 9-2 29h4Q36 12 24 3Z" fill="#ffde73"/><path d="M18 37h12l-2 8h-8Z" fill="#e7953b"/>');
const hill = `<svg class="cv-hills" viewBox="0 0 560 280" preserveAspectRatio="none" aria-hidden="true">
  <circle cx="417" cy="69" r="52" fill="#fffae1" opacity=".82"/>
  <path d="M0 56h55q15-24 37-8 9-34 40-28t31 32l62 6Zm294 20 77-6q6-19 31-10 11-27 46-17 21 6 22 23l70 8Z" fill="#fff" opacity=".64"/>
  <path d="M0 115 56 70l92 73 38-42 32 20 75-62 55 65 34-28 62 45 68-62 48 45v171H0Z" fill="#406580" opacity=".55"/>
  <path d="m238 105 55-46 34 40-25-10-13 12-10-12-19 17-5-8Zm-218-7 36-28 47 36-34-13-5 8-11-8Z" fill="#fff" opacity=".74"/>
  <path d="M0 160Q80 108 175 177t181-2q140-58 204-39v155H0Z" fill="#244b65" opacity=".72"/>
  <path d="M0 210q106-74 266 2 126 36 294-35v110H0Z" fill="#173a56"/>
</svg>`;
const suffix={guard:'',k:'',x:'×','/':'÷','-':'−'};

function floor(p,t,current) {
  const scale=p.size+p.growth*t;
  const token=p.op==='k'?key:p.op==='guard'?guard:arch;
  const kind=p.op==='guard'?'guard':p.op==='k'?'key':p.op==='x'?'bonus':'toll';
  return '<span class="cv-room is-'+kind+(current?' is-current':'')+'">'+token+
    '<strong>'+suffix[p.op]+scale+'</strong>'+
    (p.growth?'<small>↑'+p.growth+'</small>':'')+'</span>';
}

export function mountOutpost(panel,api,returnToRack){
  const area=document.createElement('section');
  area.className='cv-keep';
  area.hidden=true;
  panel.append(area);
  let current;
  const find=name=>area.querySelector('[data-fort="'+name+'"]');
  function layout(s){
    const p=s.convoy.outpost;
    area.dataset.world=s.world;
    const columns=p.plan.towers.map((_,i)=>'<button type="button" class="cv-column" data-fort="'+i+'"></button>');
    const feature=p.plan.towers.flat();
    const legend=[
      'Match or beat a guard’s number to recruit them.',
      p.plan.keys?'Collect every key.':'',
      feature.some(f=>f.growth)?'↑ adds to a guard every move.':'',
      feature.some(f=>f.op==='/')?'÷ rounds down.':'',
    ].filter(Boolean);
    area.innerHTML=`
      <header>
        <div><small>Convoy stopped</small><h2 id="cv-keep-title">Outpost ${s.index+1}</h2></div>
        <button type="button" data-fort="back">‹ Workshop</button>
      </header>
      <div class="cv-columns">${hill}${columns.join('')}</div>
      <div class="cv-muster">
        <div class="cv-force">${scout}<div>Scouts<b></b></div></div>
        <div>Moves<b></b></div>
        ${p.plan.keys?'<div class="cv-keys">Keys<b></b></div>':''}
        <div class="cv-gold">Gold<b>${p.plan.gold}</b></div>
      </div>
      <div class="cv-brief">
        <p role="status"></p>
        <div class="cv-legend">${legend.join(' ')}</div>
        <div class="cv-flight" hidden>
          <button type="button" data-fort="wing">${wing}<span><b>5 · Biplane</b><small></small></span></button>
          <button type="button" data-fort="lift">${lift}<span><b>6 · Airship</b><small></small></span></button>
        </div>
      </div>
      <footer>
        <button type="button" data-fort="undo">Undo</button>
        <button type="button" data-fort="reset">Reset</button>
        <button type="button" data-fort="hint">Scout</button>
      </footer>`;
  }
  function paint(s){
    const p=s.convoy.outpost,{state,plan}=p;
    const labels=area.querySelectorAll('.cv-muster b');
    labels[0].textContent=state.force+' / '+plan.goal;
    labels[1].textContent=p.left+' / '+plan.limit;
    if(plan.keys)labels[2].textContent=state.keys+' / '+plan.keys;
    area.classList.toggle('is-saved',p.rescued);
    area.classList.toggle('is-gold',p.gold);
    for(const [i,tower] of plan.towers.entries()){
      const btn=find(i),start=state.floors[i];
      const next=p.next(i);
      const n=i+1;
      const rooms=tower.map((r,j)=>j<start?'<span class="cv-room is-clear">✓</span>':floor(r,state.t,j===start));
      const preview=p.gold||!p.left?'':start===tower.length?'✓':next?'→ '+next:'×';
      btn.innerHTML='<span class="cv-crown"><i></i><b>'+n+'</b></span>'+rooms.reverse().join('')+
        '<span class="cv-stair">'+preview+'</span>';
      const remaining=tower.slice(start).map(f=>{
        const labels={k:'key guard',guard:'guard',x:'multiply by','/':'divide by','-':'pay'};
        return labels[f.op]+' '+(f.size+f.growth*state.t)+(f.growth?', trains '+f.growth+' per move':'');
      }).join('. ');
      const cue=next?'scouts after this move '+next:remaining?'blocked':'clear';
      btn.setAttribute('aria-label','Tower '+n+', '+cue+'. '+remaining);
      btn.classList.toggle('is-open',!!next&&!p.gold);
      btn.classList.toggle('is-cue',p.cue===i);
    }
    const note=area.querySelector('p');
    note.textContent=p.note;
    const flights=area.querySelector('.cv-flight');
    flights.hidden=!p.rescued;
    area.querySelector('.cv-legend').hidden=p.rescued;
    if(p.rescued){
      find('wing').querySelector('small').textContent='+'+(p.gold?3:2)+' grenades · triple drop';
      find('lift').querySelector('small').textContent='+'+(p.gold?3:2)+' armour · gate recruits';
    }
    find('undo').disabled=find('reset').disabled=!state.t;
    find('hint').disabled=p.gold;
  }
  function act(name){
    const s=api.session(),p=s?.convoy?.outpost;
    if(!p?.open)return;
    const saved=p.rescued;
    if(name==='back')p.open=false;
    else if(name==='undo'||name==='reset')p.rewind(name==='reset');
    else if(name==='hint')p.clue();
    else if(name==='wing'||name==='lift')p.dispatch(s,name);
    else p.climb(s,Number(name));
    if(!p.open){
      returnToRack(s);
      return;
    }
    paint(s);
    if(p.rescued&&!saved)find('wing').focus({preventScroll:true});
  }
  area.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button)act(button.dataset.fort);
  });
  return {
    sync(s){
      const on=!!s?.convoy?.outpost?.open && s.convoy.workshop.open;
      panel.firstElementChild.hidden=on;
      area.hidden=!on;
      panel.setAttribute('aria-labelledby',on?'cv-keep-title':'cv-workshop-title');
      if(!on){current=null;return false;}
      if(current!==s){
        current=s;layout(s);paint(s);
        (area.querySelector('.is-open')||find('back')).focus({preventScroll:true});
        area.scrollTop=0;
      }
      return true;
    },
    key(e){
      if(area.hidden)return false;
      const map={Escape:'back',KeyT:'back',KeyZ:'undo',KeyR:'reset',KeyI:'hint'};
      if(e.code==='Tab') {
        const list=[...area.querySelectorAll('button:enabled')].filter(el=>el.offsetWidth);
        const i=list.indexOf(document.activeElement);
        list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus({preventScroll:true});
      }else if(map[e.code]){
        if(!e.repeat)act(map[e.code]);
      }else if(/^(Digit|Numpad)[1-6]$/.test(e.code)){
        const n=Number(e.code.at(-1));
        if(!e.repeat)act(n>4?n===5?'wing':'lift':String(n-1));
      }else if(e.key==='Enter'||e.code==='Space')return false;
      return true;
    },
  };
}
