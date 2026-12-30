import { MODULES, STOPS } from './fern-rangers-routes.js';
import { roundRect } from './core.js';
import { reserve, roadWidth } from './fern-rangers-callouts.js';
import { mountBeacon } from './fern-rangers-signals.js';
import { mountWorkshop } from './fern-rangers-workshop-view.js';

const SPEC = {
  fuel: ['Fuel', '#ff9374'], relay: ['Switch', '#81ddff'], safe: ['Vault', '#ffdb69'],
  locomotive: ['Engine', '#ffc376'], escort: ['Guard', '#a7ccfb'], coach: ['Split', '#92e9dd'],
  raider: ['Raider', '#ff8b76'], coil: ['Coil', '#97ecff'], engine: ['Volt', '#a6f69b'],
  plank: ['Beam', '#ffe184'], wall: ['Wall', '#ffe296'], prism: ['Split ×3', '#91fff1'],
};
function plate(g, text, x, y, size, color, fraction = -1, max = 180) {
  const w = Math.min(max, Math.ceil(roadWidth(g,text,size,800,true) + 13));
  const h = size * 1.65;
  g.fillStyle = '#102335f2';
  roundRect(g, x - w / 2, y - h / 2, w, h, h * .25);
  g.fill();
  g.lineWidth = 1.4; g.strokeStyle = color; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(text, x, y, w - 8);
  if (fraction >= 0) {
    g.fillStyle = color;
    g.fillRect(x - w / 2 + 4, y + h / 2 - 2, (w - 8) * fraction, 3.5);
  }
  return w;
}
// All lanes of one decision are shown together, even at the far end of
// the range where the actual frames are closer than the width of a label.
export function drawDecisions(g, s, view, textFor, good) {
  const lanes = s.decisions ??= [];
  lanes.length = 0;
  let depth = 38;
  for (const e of s.ents) {
    if (!e.alive || e.kind !== 'gate') continue;
    const z = e.d - s.pos;
    if (z < -1 || z > depth) continue;
    if (z < depth) { lanes.length = 0; depth = z; }
    lanes.push(e);
  }
  const obstacles = [];
  if (!lanes.length) return obstacles;
  const w = view.w;
  const z = depth - .18;
  const h = view.gl ? 1.42 : .93;
  const n = lanes.length;
  const first = lanes[0], last = lanes[n - 1];
  const center = s.proj((first.x0 + last.x1) * .5, z, h);
  const pitch = Math.min((w - 12) / n, Math.max(72, center.s * (last.x1 - first.x0) / n));
  const half = n * pitch / 2 + 5;
  const cx = Math.max(half, Math.min(w - half, center.x));
  for (let i = 0; i < n; i++) {
    const e = lanes[i];
    const p = s.proj((e.x0 + e.x1) / 2, z, h);
    const x = cx + (i + .5 - n / 2) * pitch;
    const y = p.y;
    const rate = e.op === 'rate';
    const color = !good(e) ? '#c12f4c' : rate ? '#087765' : '#1f63c1';
    const scale = 1 + .08 * Math.max(0, 1 - (s.t - (e.hitAt ?? -1)) * 6);
    const size = Math.round(Math.max(19, Math.min(51, p.s * .72, pitch * .32)) * scale);
    const text = textFor(e);
    const tag = MODULES[e.module];
    const fs = Math.max(11, Math.min(18, Math.round(size * .55)));
    const legend = (tag ? tag.name + (e.forged ? ' II' : '') : '') +
      (rate ? (tag ? ' · RPM' : 'Fire rate') : '');
    const width = Math.min(pitch - 7, Math.max(roadWidth(g,text,size,900,true) + size * .6, legend ? fs * 5 : 0));
    const top = y - size * .7, bottom = y + size * .7;
    // A leader keeps the exact doorway clear if the panel moved sideways.
    if (Math.abs(x - p.x) > 4) {
      g.lineWidth = 2.5;
      g.strokeStyle = '#fff';
      g.beginPath(); g.moveTo(x, bottom - 2); g.lineTo(p.x, bottom + 7); g.stroke();
    }
    g.fillStyle = color;
    roundRect(g, x - width / 2, top, width, size * 1.4, size * .23); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, size * .075); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.fillText(text, x, y + 1, width - .42 * size);
    let extent = width;
    if (legend) {
      const w2 = plate(g, legend, x, top - fs, fs, tag?.color || '#c0ffdd', tag ? e.forge || 0 : -1, pitch - 5);
      extent = Math.max(extent, w2);
    }
    obstacles.push({ left:x - extent / 2, right:x + extent / 2, top:top - (legend ? fs * 2 : 0), bottom });
    if (depth < 14 && view.gl?.gateBounds) view.gl.gateBounds(e, depth, obstacles);
  }
  return obstacles;
}

function fallback(g, s, t, z) {
  const p = s.proj(t.x, z, .47), a = p.s * t.r;
  g.fillStyle = t.item === 'gap' || t.item === 'deal' ? '#eec461' : SPEC[t.item][1];
  roundRect(g, p.x - a, p.y - a, a * 2, a * 1.65, a * .25); g.fill();
  g.lineWidth = 2; g.strokeStyle = '#432a35'; g.stroke();
  g.fillStyle = '#18364b'; g.fillRect(p.x - a, p.y - .34 * a, a * 2, a * .39);
}

function drawVault(g,s,view) {
  const r=s.rally;
  if(r.phase!=='fire') return;
  const z = s.goal-s.pos;
  const [,time,,speed,reward]=r.door;
  const center=s.proj(0,z,2.88);
  const x=Math.max(105,Math.min(view.w-105,center.x));
  const size=Math.round(Math.max(13,Math.min(20,.028*view.h)));
  const y=Math.max(63,center.y);
  const ink=r.clock<1.6?'#ff9292':'#ffe292';
  plate(g,'Door '+(r.opened+1)+'   ×'+reward+'    '+r.clock.toFixed(1)+'s', x,y,size,ink,r.clock/time,view.w-18);
  for(const [i,t] of r.locks.entries()) {
    if(!t.alive)continue;
    const pos=s.proj(t.x,z-.73,.95),a=Math.max(11,pos.s*t.r);
    if(!view.gl) {
      g.fillStyle='#ffcb59';
      roundRect(g,pos.x-a,pos.y-a,2*a,2*a,6);g.fill();
      g.fillStyle='#a43739';g.beginPath();g.arc(pos.x,pos.y,a*.6,0,Math.PI*2);g.fill();
    }
    const p=s.proj(t.x,z-.5,1.96);
    const top=Math.max(y+size*2,p.y),width=Math.max(36,p.s*1.35);
    const tx=Math.max(23,Math.min(view.w-23,p.x));
    plate(g,String(Math.ceil(t.hp)),tx,top,Math.round(size*.92),'#fff4bd',t.hp/t.maxHp,width);
    if(speed)for(let k=1;k<=5;k++) {
      const q=s.proj(r.lane(i,r.elapsed+.069*k),z-.9,.2);
      g.fillStyle='#ffeb7d';g.beginPath();g.arc(q.x,q.y,1+k*.5,0,2*Math.PI);g.fill();
    }
  }
}

export function drawConvoy(g, s, view,blocked=[]) {
  const rig = s.convoy;
  if (s.result) return;
  if(s.rally) drawVault(g,s,view);
  const front=s.decisions?.[0]?.d??Infinity;
  function post(text,x,y,size,color,progress,max,rows=1){
    const w=Math.min(max,Math.max(32,text.length*size*.72+16)),h=size*1.65;
    const spot=reserve(blocked,view,x,y,w,h,rows);
    if(!spot)return;
    if(y-spot.y>5){
      g.strokeStyle=color;g.lineWidth=1.5;
      g.beginPath();g.moveTo(x,y);g.lineTo(spot.x,spot.bottom);g.stroke();
    }
    plate(g,text,spot.x,spot.y,size,color,progress,w);
  }
  if(rig.seals&&s.boss?.d-s.pos<36) {
    for(const t of rig.shields) {
      const o=t.discharge;
      if(!o)continue;
      if(!view.gl) {
        const p=s.proj(o.x,o.z,o.y??1);
        g.fillStyle='#a5fbff';g.beginPath();g.arc(p.x,p.y,Math.max(5,p.s*.26),0,2*Math.PI);g.fill();
      }
      if(o.phase==='return')continue;
      const p=s.proj(1.86*t.side,3.55,1.65);
      const fs=Math.max(12,Math.min(18,Math.round(view.h*.023)));
      const text=o.hold>0?'Hold':t.side<0?'← Catch':'Catch →';
      post(text,Math.max(49,Math.min(view.w-49,p.x)),p.y,fs,'#a5fbff',Math.min(1,o.hold/.23),92,2);
    }
  }
  for (const t of rig.targets) {
    if (!t.alive || t.item==='latch') continue;
    const z = t.d - s.pos;
    if (z > 32 || z < -.6) continue;
    if (!view.gl) fallback(g, s, t, z);
    if(t.d>front+1.5 && t.item!=='coil')continue;
    if (t.item === 'deal' || t.item === 'gap') {
      const bridge = t.item === 'gap', ready = rig.planks >= 2;
      for (const side of [-1, 1]) {
        const pos = s.proj(t.x * side, z, 1.26);
        const text = side === -1 ? (bridge ? 'Armour' : 'Boost') :
          bridge ? (ready ? '+35%' : rig.planks + '/2 · −20%') : '−25% · Gun';
        const color = side === -1 || ready ? '#adffd8' : '#ffc37d';
        post(text, pos.x, pos.y, Math.round(Math.max(11, Math.min(20, pos.s * .36))), color, -1, Math.max(54, pos.s * 2.8));
      }
      continue;
    }
    const [name, color] = SPEC[t.item], size = t.item === 'wall' ? 1.9 : t.item === 'coil' ? 2.34 : 1.4;
    const p = s.proj(t.x, z, size), hp = Math.ceil(t.hp);
    // Keep only the nearest numbers large. Distant targets remain visible in 3D.
    if (z > 23 && (t.item === 'safe' || t.item === 'fuel' || t.item === 'wall' || t.item === 'plank')) continue;
    const text = !t.cost ? name : t.item === 'wall' ? (t.cost > .7 ? 'Drill ' : '') + hp : name + ' ' + hp;
    const width = Math.max(38, p.s * (t.item === 'wall' || t.item === 'escort' ? 1.78 : 2.55));
    post(text, p.x, p.y, Math.round(Math.max(11, Math.min(21, p.s * .38))), color, t.cost ? t.hp / t.maxHp : -1, width);
  }
  // The key visual of each shot is the trail between the actual struck
  // targets. It is also visible in the canvas fallback.
  if (!view.gl) {
    for (const l of rig.bolts) {
      const a = s.proj(l.x, l.d - s.pos, .68), b = s.proj(l.x1, l.d1 - s.pos, .72);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = l.color; g.lineWidth = Math.max(2, a.s * l.size); g.stroke();
    }
  }
}

const set = (el, text) => { if (text !== el.textContent) el.textContent = text; };
const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

// The choice is deliberately outside the simulation clock. Taking a
// device break or reading the next challenge cannot cost a multiplier.
function vaultChoice(stage,api) {
  const panel=document.createElement('div');
  panel.className='cv-vault';panel.hidden=true;
  panel.innerHTML=`
    <section>
      <small></small><h2></h2>
      <div aria-hidden="true">${'<i></i>'.repeat(8)}</div>
      <p></p><footer>
        <button type="button" aria-keyshortcuts="1"><span>Secure score</span><strong></strong></button>
        <button type="button" aria-keyshortcuts="2"><span>Next door</span><strong></strong></button>
      </footer>
    </section>`;
  stage.append(panel);
  const [kicker,title,meter,details,row]=panel.firstElementChild.children;
  const choose=bank=>{
    const s=api.session();
    if(s?.rally?.phase!=='offer')return;
    s.rally.choose(s,bank);
    api.refresh();
  };
  row.firstElementChild.addEventListener('click',()=>choose(true));
  row.lastElementChild.addEventListener('click',()=>choose(false));
  return {
    key(e) {
      if(panel.hidden||!(/^(Digit|Numpad)[12]$/.test(e.code)))return false;
      if(!e.repeat)choose(e.code.endsWith('1'));
      return true;
    },
    sync(s) {
      const r=s?.rally;
      if(r?.phase!=='offer'||s.result){if(!panel.hidden)panel.hidden=true;return;}
      if(!panel.hidden)return;
      panel.hidden=false;
      kicker.textContent=s.L.name+' · Vault '+r.opened+' / 8';
      title.textContent='×'+r.multiplier+' unlocked!';
      for(let i=0;i<8;i++) meter.children[i].classList.toggle('is-lit',i<r.opened);
      const [,time,n,,reward]=r.door;
      details.textContent='Next up, '+n+(n===1?' lock':' locks')+' at '+r.hp(s)+' HP in '+time+'s. On timeout you keep '+r.base+' points.';
      row.firstElementChild.lastElementChild.textContent=String(r.preview);
      row.lastElementChild.lastElementChild.textContent='×'+reward+' · '+r.base*reward;
    },
  };
}

export function mountConvoy(stage, api) {
  const tools = document.createElement('div');
  tools.className = 'cv-tools';
  tools.innerHTML = `<div class="cv-call" role="status" hidden></div>
    <div class="cv-panel">
      <button class="cv-build" type="button" aria-label="Open workshop" title="Workshop (C)">
        ${svg('<path d="M21 5a6 6 0 0 1-7.5 7.5l-8 8a2.1 2.1 0 0 1-3-3l8-8A6 6 0 0 1 18 2l-4 4 3 3Z"/>')}
        <strong></strong><span></span>
      </button>
      <button type="button" class="cv-focus" aria-pressed="false" title="Toggle concentrated fire (Q)">${svg('<path d="M5 8V5H8M16 5H19V8M5 16V19H8M16 19H19V16"/><circle cx="12" cy="12" r="3"/>')}<span>Focus</span></button>
      <button type="button" class="cv-boost" title="Overdrive (E)" aria-label="Overdrive">${svg('<path fill="currentColor" d="M14 2L5 14H11L10 22L20 9H13Z"/>')}<span></span></button>
    </div>`;
  stage.append(tools);
  const [build, focus, boost] = tools.querySelectorAll('button'), strength = tools.querySelector('strong');
  const workshop = mountWorkshop(stage, api, build);
  const vault = vaultChoice(stage,api);
  const beacon = mountBeacon(stage,api);
  const message = tools.firstElementChild, loadout = strength.nextElementSibling;
  focus.addEventListener('click', () => {
    const s = api.session();
    if (s?.convoy) { s.convoy.focused = !s.convoy.focused; s.sound.play('click'); }
  });
  boost.addEventListener('click', () => {
    const s = api.session();
    if (s?.convoy && !s.convoy.ignite(s)) s.convoy.message(s, 'Chain takedowns and crack cases to charge Boost', '#ffe296');
  });
  let last, lastPower, lastCharge = -1, lastAim, lastParts, slot = -1;
  return {
    get announcing() { return !tools.hidden && !message.hidden; },
    key(e) { return vault.key(e) || (api.session()?.rally?.phase !== 'offer' && workshop.key(e)); },
    sync(s) {
      beacon(s);
      vault.sync(s);
      const rig = s?.convoy;
      const hidden = !rig || !!s.result || rig.workshop.open || s.rally?.phase==='offer';
      const changed = tools.hidden !== hidden;
      if (changed) tools.hidden = hidden;
      workshop.sync(s);
      if (hidden) return;
      // The charge indicator and status text are not part of the 60 Hz simulation.
      if (!changed && s === last && Math.floor(s.t * 12) === slot) return;
      slot = Math.floor(s.t * 12);
      const charge = Math.floor(rig.charge);
      if (lastCharge !== charge) {
        lastCharge = charge;
        boost.style.setProperty('--charge', charge + '%');
        boost.classList.toggle('is-ready', charge === 100);
      }
      set(boost.lastElementChild, rig.boost > 0 ? '×2 · ' + Math.ceil(rig.boost) : charge === 100 ? 'Boost' : charge + '%');
      if (lastAim !== rig.focused) {
        lastAim = rig.focused;
        focus.setAttribute('aria-pressed', String(lastAim));
        set(focus.lastElementChild, lastAim ? 'Focused' : 'Focus');
      }
      if (last !== s || lastPower !== rig.power || lastParts !== rig.workshop.newParts) {
        lastPower = rig.power;
        lastParts = rig.workshop.newParts;
        build.classList.toggle('has-pair', lastParts);
        set(loadout, lastParts ? 'Workshop · Merge a pair' : Object.keys(rig.modules).filter(k => rig.modules[k]).map(k =>
          MODULES[k].name + (rig.modules[k] > 1 ? ' ' + rig.modules[k] : '')).join(' · ') || 'Workshop · First gate');
      }
      last = s;
      const badge = [rig.level ? ['','Rover','Hauler','Titan'][rig.level] : 'Patrol',
        rig.armor ? '◆ ' + rig.armor : '', 'Cargo ' + rig.cargo, rig.chain > 2 ? '×' + rig.chain : ''].filter(Boolean).join('  ·  ');
      set(strength, lastParts ? 'Free parts · Cargo ' + rig.cargo : badge);
      const stop = rig.active;
      const approaching = stop && stop.d - s.pos > -19 && stop.d - s.pos < -3;
      const line = s.rally?.phase==='fire' ? '' : approaching ? STOPS[stop.type] : rig.notice?.until > s.t ? rig.notice.text : '';
      if (line) {
        if (message.textContent !== line) {
          message.style.color = approaching ? '#d2f6ff' : rig.notice.color;
          set(message, line);
        }
        if (message.hidden) message.hidden = false;
      } else if (!message.hidden) message.hidden = true;
    },
  };
}
