import { mountOutpost } from './fern-rangers-outpost-view.js';
import {BOTS, MAX_RANK} from './fern-rangers-workshop.js';

const symbols={
  dart:'<path d="M37 33V14h6v19M23 33V19h6v14M51 33V19h6v14" fill="#b9eef2"/><path d="M37 14h6M23 19h6M51 19h6"/>',
  ice:'<path d="M40 3 52 18 40 33 28 18Z" fill="#e1ddff"/><path d="m40 4-2 14 2 14 6-14Z" fill="currentColor"/><path d="M28 18h24"/>',
  rocket:'<path d="M30 34V19L40 4l10 15v15" fill="#ffefdb"/><path d="m40 4 9 14H31Z" fill="#fe734c"/><path d="M31 26h18"/>',
  guard:'<path d="M23 26V9Q34 10 40 4q6 6 17 5v17L40 38Z" fill="currentColor"/><path d="m32 18 5 5 10-11" fill="none" stroke="#fffacc" stroke-width="4"/>',
};
const pod=type=>`<svg viewBox="0 0 80 66" aria-hidden="true">
  <g stroke="#0a1a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M8 21h9v23h-9zM63 21h9v23h-9z" fill="#95bad1"/>
    <path d="M2 19h21M57 19h21" stroke="#bdfff9"/>
    <path d="m8 48 4 11 4-11M64 48l4 11 4-11" fill="currentColor" stroke="none"/>
    ${symbols[type]}
    <rect x="14" y="24" width="52" height="32" fill="#33506a" rx="14"/>
    <path d="M15 42V35Q16 24 31 24h18q15 0 16 11v7Z" fill="currentColor"/>
    <path d="M24 28h20" stroke="#fff5ce" stroke-width="2"/>
    <rect x="22" y="33" width="36" height="15" rx="7" fill="#0e2b40"/>
    <path d="M30 40h5m10 0h5" stroke="#fffbe0" stroke-width="4"/>
  </g></svg>`;

export function mountWorkshop(stage,api,trigger){
  const panel=document.createElement('section');
  panel.className='cv-workshop';panel.hidden=true;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-labelledby','cv-workshop-title');
  const grid=Array.from({length:6},(_,i)=>`<button type="button" class="cv-cell" data-bay="${i}"></button>`).join('');
  panel.innerHTML=`<div class="cv-case">
    <header><div><small>Convoy stopped</small><h2 id="cv-workshop-title">Outrider workshop</h2></div>
      <button type="button" data-bay="post" title="Rescue air support (T)" hidden>Outpost</button>
      <button type="button" data-bay="close">Drive <span>›</span></button></header>
    <div class="cv-grid">
      <div class="cv-bays">${grid}</div>
      <div class="cv-side">
        <p>Front row fires. Different neighbours link up. Back row powers the gun above it.</p>
        <p class="cv-links"></p>
        <strong class="cv-stock"></strong>
        <button type="button" class="cv-buy" data-bay="buy"></button>
        <div class="cv-craft"><button type="button" data-bay="recycle">Recycle</button>
          <button type="button" data-bay="undo">Undo</button></div>
      </div>
    </div>
    <div class="cv-note" role="status"></div>
  </div>`;
  stage.append(panel);
  const buttons=[...panel.querySelectorAll('button')];
  const cells=buttons.filter(b=>b.classList.contains('cv-cell'));
  const $=key=>panel.querySelector('[data-bay="'+key+'"]');
  const buy=$('buy'),recycle=$('recycle'),undo=$('undo'),close=$('close');
  const stock=panel.querySelector('.cv-stock'),note=panel.querySelector('.cv-note');
  const links=panel.querySelector('.cv-links');
  let session,drag,previous,preventClick=false;
  const entry=$('post');
  const fort=mountOutpost(panel,api,s=>{
    fort.sync(s);
    paint(s);
    (entry.disabled?close:entry).focus({preventScroll:true});
  });
  function paint(s) {
    const rig=s.convoy,w=rig.workshop;
    entry.hidden=!rig.outpost;
    entry.disabled=!w.ready || !!rig.outpost?.claimed;
    entry.textContent=rig.outpost?.claimed==='wing'?'Biplane':rig.outpost?.claimed?'Airship':'Outpost';
    const selected=w.rack[w.selected];
    const active=[w.link(0),w.link(1)];
    links.replaceChildren();
    for(const link of new Set(active)){
      if(!link)continue;
      const p=document.createElement('span');
      p.style.color=link.color;
      p.textContent=link.name+' · '+link.help;
      links.append(p);
    }
    links.classList.toggle('is-linked',!!links.childElementCount);
    if(!links.childElementCount)links.textContent='Drag or tap two identical parts to merge. Move one to an empty socket to deploy it.';
    for(const [i,cell] of cells.entries()){
      const part=w.rack[i],back=i>=3;
      const match=!!(part&&part!==selected&&part.type===selected?.type&&part.rank===selected.rank&&part.rank<MAX_RANK);
      const link=active[i];
      cell.classList.toggle('is-linked',!!link);
      if(link)cell.style.setProperty('--wire',link.color);
      cell.classList.toggle('is-match',match);
      cell.setAttribute('aria-pressed',String(i===w.selected));
      cell.disabled=!w.ready;
      const key=part?.type+':'+part?.rank;
      if(cell.dataset.part===key)continue;
      cell.dataset.part=key;
      const meta=part&&BOTS[part.type];
      const lane=['Left','Middle','Right'][i%3];
      const role=back?'battery':'gun';
      cell.setAttribute('aria-label',lane+' '+role+(part?', '+meta.name+', rank '+part.rank:', empty'));
      cell.style.setProperty('--bay',part?meta.color:'#6a91a6');
      cell.innerHTML=part?`<small>${lane} · ${role}</small>${pod(part.type)}<b>${meta.name} <i>${'I'.repeat(part.rank)}</i></b>`:
        `<small>${lane} · ${role}</small><span class="cv-empty">${back?'ϟ':'+'}</span><b>Empty</b>`;
    }
    buy.disabled=!w.ready||rig.cargo<2||!w.rack.includes(null);
    stock.textContent=rig.cargo+' cargo · '+rig.medals+'/'+rig.stops.length+' stops won';
    buy.innerHTML='Build '+BOTS[w.next].name+' <b>−2</b>';
    recycle.disabled=!selected;
    recycle.textContent=selected?'Recycle +'+2**(selected.rank-1):'Recycle';
    undo.disabled=!w.history.length;
    note.textContent=w.note;
  }
  function apply(cmd){
    const s=api.session(),w=s?.convoy?.workshop;
    if(!w||s.result)return;
    if(cmd==='post'){
      if(!s.convoy.outpost?.show(s)){
        if(!w.ready)s.convoy.message(s,'Pass a gate to reach the outpost');
        return;
      }
      clear();
      s.sound.play('click');
    }
    else if(cmd==='open'&&!w.open){w.show(s);s.sound.play('click');}
    else if(!w.open)return;
    else if(cmd==='close'){w.close(s);s.sound.play('click');}
    else if(cmd==='recycle')w.recycle(s);
    else if(cmd==='buy')w.buy(s);
    else if(cmd==='undo')w.undo(s);
    else w.select(s,Number(cmd));
    api.refresh();
    if(w.open&&!s.convoy.outpost?.open)paint(s);
  }
  trigger.addEventListener('click',()=>apply('open'));
  panel.addEventListener('click',event=>{
    if(preventClick&&event.detail){preventClick=false;return;}
    const b=event.target.closest('button[data-bay]');
    if(b)apply(b.dataset.bay);
  });
  const locate=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.cv-cell');
  const clear=()=>{
    if(!drag)return;
    drag.from.classList.remove('dragging');
    drag.to?.classList.remove('over');
    drag=null;
  };
  panel.addEventListener('pointerdown',e=>{
    preventClick=false;
    const from=e.target.closest('.cv-cell');
    if(!e.isPrimary||e.button!==0||!from||from.disabled||!session?.convoy.workshop.rack[+from.dataset.bay])return;
    drag={from,id:e.pointerId,x:e.clientX,y:e.clientY};
    from.setPointerCapture(e.pointerId);
  });
  panel.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id || Math.abs(drag.x-e.clientX)+Math.abs(drag.y-e.clientY)<7)return;
    drag.from.classList.add('dragging');
    const over=locate(e);
    drag.to?.classList.remove('over');
    drag.to=over;
    if(over!==drag.from)over?.classList.add('over');
  });
  panel.addEventListener('pointercancel',clear);
  panel.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return;
    const {from}=drag,over=locate(e);
    clear();
    if(!over||from===over)return;
    preventClick=true;
    session.convoy.workshop.selected=Number(from.dataset.bay);
    apply(over.dataset.bay);
  });
  return {
    sync(s) {
      const open=!!s?.convoy?.workshop.open;
      if(session===s && panel.hidden===!open && (!open || panel.firstElementChild.hidden===!!s.convoy.outpost?.open))return;
      if(open && panel.hidden)previous=document.activeElement;
      session=s;panel.hidden=!open;
      if(fort.sync(s))return;
      if(open){
        paint(s);
        (cells[3].disabled?close:cells[3]).focus({preventScroll:true});
      }else{
        clear();
        if(s&&previous)previous.focus?.({preventScroll:true});
        previous=null;
      }
    },
    key(e){
      const w=session?.convoy?.workshop;
      if(!w)return false;
      if(e.code==='KeyC'){
        if(!e.repeat)apply(w.open?'close':'open');
        return true;
      }
      if(fort.key(e))return true;
      if(e.code==='KeyT' && session.convoy.outpost){
        if(!e.repeat)apply('post');
        return true;
      }
      if(!w.open)return false;
      if(e.code==='Escape')apply('close');
      else if(e.code==='KeyZ')apply('undo');
      else if(e.code==='KeyB')apply('buy');
      else if(e.code==='Tab'){
        const list=buttons.filter(b=>!b.disabled&&!b.hidden);
        const n=list.indexOf(document.activeElement);
        list[(n+(e.shiftKey?-1:1)+list.length)%list.length].focus({preventScroll:true});
      } else if(/^(Digit|Numpad)[1-6]$/.test(e.code)) {
        if(!e.repeat)apply(String(Number(e.code.at(-1))-1));
      }else if(e.key==='Enter'||e.code==='Space')return false;
      return true;
    },
  };
}
