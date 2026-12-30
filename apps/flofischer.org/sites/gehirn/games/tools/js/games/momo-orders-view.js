/** A pocket field guide. While open, both the fight and the task clocks stop. */
import { ORDERS } from './momo-companions.js';
import { RELICS, PACTS } from './momo-trials.js';

const symbols = [
  '<path d="M5 22q0-13 9-16M27 22q0-13-9-16"/><circle cx="16" cy="9" r="4"/><circle cx="5" cy="23" r="3"/><circle cx="27" cy="23" r="3"/>',
  '<circle cx="16" cy="16" r="4"/><path d="M7 11 2 6m5 5h-5m5 0V6m18 15 5 5m-5-5v5m0-5h5M7 22Q14 34 24 24M25 10Q18-2 8 8"/>',
  '<path d="m3 25 13-18 13 18ZM12 25l4-7 4 7m-6-21 2 3 2-3M4 28h24"/>',
];
const icon = paths => '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
const name = id => ORDERS.find(a => a.id === id).name;

export function mountOrders(stage,api,button) {
  const panel=document.createElement('section');
  panel.className='at-orders';panel.hidden=true;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-labelledby','at-heading');
  panel.innerHTML=`<div>
    <header><div><small>Arena paused</small><h2 id="at-heading">Party orders</h2></div>
      <button type="button" data-order="back">Return</button></header>
    <ul class="at-list"></ul>
    <div class="at-plans">${ORDERS.map((o,i)=>`<button type="button" data-order="${o.id}" aria-keyshortcuts="${i+1}">
      ${icon(symbols[i])}<b>${i+1} · ${o.name}</b><span>${o.detail}</span></button>`).join('')}</div>
    <ul class="at-pacts"></ul>
  </div>`;
  stage.append(panel);
  const buttons=[...panel.querySelectorAll('button')];
  const roster=panel.querySelector('.at-list'), gems=panel.querySelector('.at-pacts');
  const line=(list,title,description,ink)=>{
    const row=document.createElement('li'), heading=document.createElement('b');
    heading.textContent=title;
    heading.style.color=ink;
    row.append(heading,document.createTextNode(description));
    list.append(row);
  };
  function show(t) {
    const f=t.friends;
    roster.replaceChildren();
    for(const p of f.team) {
      const color='#'+p.skill.tint.toString(16).padStart(6,'0');
      line(roster,p.name+' '+'I'.repeat(p.rank),p.skill.name+' · '+p.skill.help,color);
    }
    if(f.team.length===1)line(roster,'Open spot','Meet another species to form a pair.','#9cbcdb');
    let active;
    for(const b of buttons.slice(1)){
      const match=b.dataset.order===f.order;
      b.setAttribute('aria-pressed',String(match));
      if(match)active=b;
    }
    gems.replaceChildren();
    for(const [a,b,pact,help] of PACTS){
      if(!t.relics[a]&&!t.relics[b])continue;
      if(t.pacts.has(pact)) line(gems,pact,help,'#ffdea0');
      else {
        const [own,partner]=t.relics[a]?[a,b]:[b,a];
        const [label,detail,,ink]=RELICS[own];
        line(gems,label,detail+' Find '+RELICS[partner][0]+' for '+pact+'.',ink);
      }
    }
    gems.hidden=!gems.childElementCount;
    panel.hidden=false;
    active?.focus({preventScroll:true});
  }
  function choose(id) {
    const s=api.session(), f=s?.trials?.friends;
    if(!f?.mapOpen)return;
    if(id==='back')f.orders(s,false);
    else f.command(s,id);
    api.refresh();
    stage.querySelector('canvas.gm-canvas:not(.gm-canvas--gl)')?.focus({preventScroll:true});
  }
  function open() {
    const s=api.session();
    if(s?.trials?.friends.orders(s,true))api.refresh();
  }
  button.addEventListener('click',open);
  panel.addEventListener('click',e=>{
    const cmd=e.target.closest('button');
    if(cmd)choose(cmd.dataset.order);
  });
  let shown,count,order;
  return {
    key(e) {
      if(e.code==='KeyT'&&!button.hidden) {
        if(!e.repeat)panel.hidden ? open() : choose('back');
        return true;
      }
      if(panel.hidden)return false;
      if(e.code==='Tab') {
        const i=buttons.indexOf(document.activeElement);
        buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
      } else if(e.code==='Escape')choose('back');
      else if(/^(?:Digit|Numpad)[1-3]$/.test(e.code)) {
        if(!e.repeat)choose(ORDERS[Number(e.code.at(-1))-1].id);
      } else if(e.code==='Enter'||e.code==='Space')return false;
      return true;
    },
    sync(s) {
      const t=s?.trials;
      const f=t&&!s.choice&&!s.result?t.friends:null;
      if(f?.mapOpen) {
        if(shown!==s||panel.hidden)show(t);
      } else if(!panel.hidden)panel.hidden=true;
      shown=s;
      const n=f?.team.length??0;
      if(count===n&&order===f?.order)return;
      count=n;order=f?.order;
      button.hidden=!n;
      if(n){
        button.textContent='♥ '+n+' · '+name(f.order);
        button.setAttribute('aria-label','Party orders. '+n+' '+(n>1?'friends':'friend')+'. '+name(f.order));
      }
    },
  };
}
