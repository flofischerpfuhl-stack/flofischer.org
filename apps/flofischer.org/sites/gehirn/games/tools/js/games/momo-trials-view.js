import { bindDisc, discSight } from './momo-disc-view.js';
import { label } from './core.js';
import { AURAS, RELICS } from './momo-trials.js';
import { mountSunball } from './sunball-view.js';
import { mountOrders } from './momo-orders-view.js';

const set = (el, text) => { if (text !== el.textContent) el.textContent = text; };
const icon = paths => '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
const sparks = {
  ember: icon('<path fill="currentColor" d="M13 3c6 4 9 10 8 15 3-2 4-5 3-7 9 10 2 18-8 18S2 21 9 11c0 3 2 5 3 5 3-5 3-10 1-13Z"/><path stroke="#283449" d="M15 27c-2-2-1-5 2-8l1 5"/>'),
  green: icon('<path d="M5 26Q8 16 21 11M10 22C4 11 13 5 27 4C26 19 20 27 10 22Z"/><path d="m15 17 1-5m-1 5 6-1"/>'),
  tide: icon('<path d="M3 19C12 18 10 5 20 5c7 0 9 7 6 10-2-5-8-4-7 1 1 4 6 6 10 4-7 9-21 7-26-1Z"/><path d="M7 25q9 7 17 1"/>'),
};
const disc = icon('<ellipse cx="16" cy="16" rx="13" ry="9" transform="rotate(-32 16 16)"/><path d="M8 22Q14 15 23 10m-13 9q-1-8 13-9 0 11-11 10"/>');
const dash = icon('<path d="M4 13h8m-8 6h8m5-13 12 10-12 10V6Z" fill="currentColor"/><path d="M11 7l4 4m-4 14 4-4"/>');

export function mountTrials(stage, api) {
  const box = document.createElement('div');
  box.className = 'at-panel'; box.hidden = true;
  box.innerHTML = `<div class="at-quest" hidden>
      <div><b></b><small></small></div><span></span><i></i>
    </div>
    <div class="at-news" hidden role="status"></div>
    <div class="at-chain"><span></span><button class="at-party" title="Party orders (T)" type="button" aria-haspopup="dialog" hidden></button></div>
    <div class="at-actions">
      <button type="button" class="at-gift"><span></span><b></b><small></small></button>
      <button type="button" class="at-sprint" title="Dash (Space or Shift)" aria-label="Dash"><span>${dash}</span><b>Dash</b><small></small></button>
      <button type="button" class="at-disc" title="Leaf disc (Q) · Drag to aim, tap in green to catch">
        <span>${disc}</span><b>Throw</b><small>Q</small>
      </button>
    </div>`;
  stage.append(box);
  const [quest, news, chain, buttons] = box.children;
  const [title, remaining] = quest.firstElementChild.children;
  const [power, sprint, leaf] = buttons.children;
  const syncDisc = bindDisc(leaf,api);
  const orders = mountOrders(stage,api,chain.lastElementChild);
  const match = mountSunball(stage,api);
  const counters=chain.firstElementChild;
  function trigger(kind) {
    const s = api.session();
    if (!s?.trials || s.choice || s.result) return;
    if (!s.trials.action(s, kind) && kind === 'gift') s.trials.message(s, s.trials.gift.help + ' at 100%', s.trials.gift.color);
  }
  for (const [el, action] of [[power, 'gift'], [sprint, 'dash']]) {
    // A second finger can use either button while the first finger keeps
    // steering. Use click for keyboard activation and pointerdown for touch.
    el.addEventListener('pointerdown', e => { if (e.button === 0) { trigger(action); e.preventDefault(); } });
    el.addEventListener('click', e => { if (e.detail === 0) trigger(action); });
  }
  let last, lastTick, lastGift, lastDash, lastFraction, lastF, relics;
  return {
    get announcing() { return !box.hidden && (!quest.hidden || !news.hidden); },
    key(e) { return orders.key(e); },
    sync(s) {
      orders.sync(s);
      match(s);
      // A catch window can open between two ordinary HUD ticks.
      syncDisc(s && !s.choice && !s.result && !s.intermission ? s : null);
      const t = s?.trials;
      if (!t || s.choice || s.result || s.intermission) { if (!box.hidden) box.hidden = true; return; }
      const slot = Math.floor(s.t * 15);
      if (!box.hidden && s === last && slot === lastTick) return;
      if (box.hidden) box.hidden = false;
      if (s !== last) {
        power.firstElementChild.innerHTML = sparks[s.nature];
        power.title = t.gift.name + ' (E) · ' + t.gift.help;
        power.setAttribute('aria-label', t.gift.name);
        set(power.children[1], t.gift.name);
        power.style.setProperty('--at-ink', t.gift.color);
        last = s; relics = -1;
      }
      lastTick = slot;
      const charge = Math.floor(t.energy), frac = Math.round(t.refill / t.cost * 100);
      if (lastGift !== charge) {
        lastGift = charge;
        set(power.lastElementChild, charge === 100 ? 'Ready' : charge + '%');
        power.classList.toggle('is-ready', charge === 100);
        power.style.setProperty('--fill', charge + '%');
      }
      if (lastDash !== t.charges || lastFraction !== frac) {
        lastDash = t.charges; lastFraction = frac;
        set(sprint.lastElementChild, t.charges ? '◆'.repeat(t.charges) + '◇'.repeat(t.capacity - t.charges) : (t.cost-t.refill).toFixed(1));
        sprint.classList.toggle('is-ready', !!t.charges);
        sprint.style.setProperty('--fill', (t.charges * 100 + frac) / t.capacity + '%');
      }
      if (t.relicCount !== relics) {
        relics = t.relicCount;
        counters.title = Object.keys(t.relics).map(id => RELICS[id][0]).join(' · ');
      }
      const marks = t.streak >= 3 ? t.streak + '×' : '';
      const shields = t.ward > 0 ? '◆'.repeat(t.ward) : '';
      const seals = t.shards.length ? 'Seals ' + t.shards.length + ' · ' + Math.ceil(t.expires-s.t) + 's'
        : t.shatter > 0 ? '×2 · ' + Math.ceil(t.shatter) + 's' : '';
      const line = [seals, marks, shields, relics ? '✦ ' + relics : ''].filter(Boolean).join('  ·  ');
      set(counters, line);
      const f = t.work.event;
      if (lastF !== f) {
        quest.hidden = !f;
        if (f) { set(title, f.name); quest.style.setProperty('--ink', f.color); }
        lastF = f;
      }
      if (f) {
        const cd = Math.ceil(Math.min(f.end, f.deadline ?? Infinity) - s.t);
        const count = f.code === 'C' ? '' : Math.floor(f.count) + '/' + f.need + '   ·   ';
        set(remaining, count + cd + 's');
        const detail = f.code === 'V' && f.carrying ? 'Return to the gold shrine' :
          f.code === 'C' && !f.inside ? 'Move close to the lantern' : f.action;
        set(quest.children[1], detail);
        quest.lastElementChild.style.transform = 'scaleX(' + Math.max(.02, f.progress || f.count/f.need) + ')';
      }
      const toast = t.banner;
      if (toast && s.t < toast.until) {
        if (news.hidden) news.hidden = false;
        if (news.textContent !== toast.text) { news.style.color = toast.color; set(news, toast.text); }
      } else if (!news.hidden) news.hidden = true;
    },
  };
}

function marker(g, s, view, p, color, h, tag = '') {
  const { x, y } = s.proj(p.x, p.y, h);
  const outside = x < 15 || x > view.w - 15 || y < 87 || y > view.h - 30;
  if (outside) return s.edgeArrow(g, view.w, view.h, x, y, color);
  const k = view.reduced ? 0 : Math.sin(s.t * 4) * 2.8;
  g.beginPath(); g.moveTo(x-7, y+k-9); g.lineTo(x, y+k); g.lineTo(x+7, y+k-9); g.closePath();
  g.lineWidth = 2.5; g.strokeStyle = '#192135'; g.stroke(); g.fillStyle = color; g.fill();
  if (tag) label(g, tag, x, y+k-18, 12, color, '#0f182a', 850);
}
function ring(g, s, p, r, color) {
  const { x, y, s: scale } = s.proj(p.x,p.y,.1);
  g.beginPath(); g.ellipse(x,y,scale*r,scale*r*.82,0,0,Math.PI*2);
  g.strokeStyle = color; g.lineWidth = 3; g.stroke();
  g.fillStyle = color + '42'; g.fill();
}
export function drawTrials(g, s, view) {
  const t = s.trials, f = t.work.event;
  if (!s.choice) discSight(g,s,view);
  if (f?.target && f.code !== 'P') {
    marker(g,s,view,f.target,f.color,f.code === 'H' ? 2.9 : 1.77,
      f.code === 'D' || f.code === 'J' ? 'DASH' : '');
  }
  if(t.siege)for(const p of t.siege.nodes) {
    if(!view.gl)ring(g,s,p,1.53,p.friendly?'#87faae':'#ff829c');
    if(p.friendly) continue;
    const cue=p.hold>0?'HOLD '+Math.min(99,Math.floor(p.hold*100))+'%':
      p.wake>s.t?'DASH · '+Math.ceil(p.wake-s.t)+'s':'JAMMER';
    marker(g,s,view,p,'#ffa5bb',1.98,cue);
  }
  const camp = t.friends.camp;
  if (camp) {
    if (!view.gl) ring(g,s,camp,camp.r,'#8efec1');
    marker(g,s,view,camp,'#9bffcc',1.64,'CAMP');
  }
  for (const p of t.shards) marker(g,s,view,p,'#f1bcff',1.8,'DASH');
  for (const p of t.friends.guests) {
    if (!p.broken) continue;
    marker(g,s,view,p,'#7affdc',p.h*p.scale+.61,'♥ '+p.skill.name+(p.rank>1?' '+'I'.repeat(p.rank):''));
  }
  for (let i=0;i<s.en.n;i++) {
    const e = s.en.items[i];
    if (!e.dead && e.aura >= 0) {
      const {x,y} = s.proj(e.x,e.y,e.def.h*e.scale+.84);
      label(g, AURAS[e.aura].title, x,y,11,'#ffec93','#1a1b29',850);
    }
  }
  if (!view.gl) {
    for (const p of t.fields) ring(g,s,p,p.r,t.gift.color);
    for (const p of t.friends.guests) ring(g,s,p,1.42,'#7affdc');
    for (const p of t.friends.team) {
      ring(g,s,p,.7,'#7affdc');
      const {x,y}=s.proj(p.x,p.y,.43);
      label(g, '♥'.repeat(p.rank), x,y,15,'#a1ffd5','#182735',850);
    }
    const fence=t.friends.fence;
    if(fence){
      const dx=fence.dy*fence.length,dy=-fence.dx*fence.length;
      const {x,y}=s.proj(fence.x+dx,fence.y+dy,.38);
      const q=s.proj(fence.x-dx,fence.y-dy,.38);
      g.beginPath(); g.moveTo(x,y); g.lineTo(q.x,q.y);
      g.strokeStyle='#7affdc'; g.lineWidth=4; g.stroke();
    }
    for (const p of t.shards) ring(g,s,p,1.52,'#dd87ff');
    if (f?.target) {
      if (f.code === 'P') { if (f.pulse && !f.pulse.hit) ring(g,s,f.pulse,f.pulse.r,'#ff4a56'); }
      else {
        ring(g,s,f.target,f.r,f.color);
        if (f.code === 'C') { ring(g,s,f.light,1.2,'#64ffcb'); ring(g,s,f.flag,1.78,'#ffc980'); }
        if (f.code === 'H') for (const e of f.targets) ring(g,s,e,1.1,f.color);
      }
    }
  }
}
