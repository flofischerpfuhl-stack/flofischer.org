/** Control for one extra finger. The main canvas retains its movement
 * pointer, even if the second one leaves the control before release. */
export function bindDisc(button, api) {
  const name = button.querySelector('b'), detail = button.querySelector('small');
  let held, previous, fill = -1;
  button.addEventListener('pointerdown', e => {
    const s = api.session();
    if (!s?.trials || e.button !== 0 || held) return;
    e.preventDefault();
    const d = s.trials.disc;
    d.press(s,e.pointerId);
    if (d.aim?.source !== e.pointerId) return;
    held = { x:e.clientX, y:e.clientY, id:e.pointerId, s };
    try { button.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
  });
  const drag = e => {
    if (held?.id !== e.pointerId) return;
    const {x,y,id,s} = held;
    if (s === api.session()) s.trials.disc.point(s,id,e.clientX-x,e.clientY-y);
  };
  const cancel = e => {
    if (held?.id !== e.pointerId) return;
    held.s.trials.disc.cancel(); held = null;
  };
  button.addEventListener('pointermove',drag);
  button.addEventListener('pointercancel',cancel);
  button.addEventListener('lostpointercapture',cancel);
  button.addEventListener('pointerup',e=>{
    if (held?.id !== e.pointerId) return;
    drag(e);
    const {s,id} = held;
    held = null;
    if (s === api.session()) s.trials.disc.release(s,id);
    else s.trials.disc.cancel();
  });
  button.addEventListener('click',e=>{
    if (e.detail !== 0) return;
    const s = api.session(), d = s?.trials?.disc;
    if (d?.press(s,'key')) d.release(s,'key');
  });

  return s => {
    if (held && (s !== held.s || s?.trials?.disc.aim?.source !== held.id)) {
      if (held.s.trials.disc.aim?.source === held.id) held.s.trials.disc.cancel();
      held = null;
    }
    const d = s?.trials?.disc;
    if (!d) return;
    const can = d.catchable(s);
    const label = can ? 'Catch' : d.phase === 'out' ? 'Recall' :
      d.inFlight ? 'Return' : d.aim ? 'Aim' : 'Throw';
    const value = can ? 'NOW' : d.cool>0 ? d.cool.toFixed(1) :
      d.combo ? '◆'.repeat(d.combo) : d.aim ? 'Release' : 'Q';
    const text = label+value;
    if (previous !== text) {
      previous = text;
      name.textContent = label;
      detail.textContent = value;
      button.setAttribute('aria-label','Leaf disc · '+label);
      button.classList.toggle('is-catch',can);
      button.classList.toggle('is-ready',can || d.ready);
    }
    const height = Math.round(d.refill*100);
    if (fill !== height) button.style.setProperty('--fill',(fill=height)+'%');
  };
}

const MINT = 0x7affbb, GOLD = 0xffc845, INK = 0x132e46;
const TAU = Math.PI*2;
export function discModel(k, decals, s, angle) {
  const d = s.trials.disc;
  if (!d.inFlight && !d.aim) return;
  const color = d.catchable(s) ? MINT : s.trials.gift.hex;
  if (d.aim) {
    for (let r=1;r<d.range;r+=.7) {
      k.put(k.light,s.x+r*d.dx,.16,s.y+r*d.dy,.12,.08,.28,color,Math.atan2(d.dx,d.dy));
    }
    decals.add(s.x+d.dx*d.range,s.y+d.dy*d.range,1.3,1.3,0,color,.75,1,.08);
    return;
  }
  const {x,y,radius:r} = d;
  const h = .88 + Math.sin(angle*2.7)*.08;
  decals.add(x,y,2*r,2*r,0,color,.68,.94,.055);
  k.put(k.round,x,h,y,1.45*r,.15,1.45*r,INK);
  k.put(k.round,x,h+.078,y,1.37*r,.074,1.37*r,GOLD);
  k.put(k.round,x,h+.123,y,.58*r,.082,.58*r,color);
  for (let i=0;i<5;i++) {
    const b = i*TAU/5+angle*5.2;
    const px=x+Math.sin(b)*r*.69, pz=y+Math.cos(b)*r*.69;
    k.put(k.block,px,h+.03,pz,r*.41,.12,r*.7,INK,b-.65);
    k.put(k.light,px,h+.101,pz,r*.29,.037,r*.63,color,b-.65);
    k.put(k.light,x+Math.sin(b)*r*.46,h+.124,y+Math.cos(b)*r*.46,r*.14,.06,r*.28,0xfffee4,b-.44);
  }
  let px = x, pz = y;
  const n = Math.min(d.head,10);
  for (let i=0;i<n;i++) {
    const j = (d.head-i-1)%10;
    const tx = d.path[2*j], tz = d.path[2*j+1];
    k.beam(px,h,pz,tx,h,tz,r*(.35-.029*i),i<3?0xfffee5:color);
    px = tx; pz = tz;
  }
}

// A sight and catch signal remain readable even inside a large crowd.
export function discSight(g,s,view) {
  const d = s.trials.disc;
  if (!d.inFlight && !d.aim && d.phase !== 'hand') return;
  const hot = d.catchable(s);
  const c = hot ? '#87ffbc' : s.trials.gift.color;
  const {x,y,s:k} = s.proj(s.x,s.y,.84);
  const q = d.aim ? s.proj(s.x+d.dx*d.range,s.y+d.dy*d.range,.84)
    : d.inFlight ? s.proj(d.x,d.y,.84) : {x,y,s:k};
  g.save();
  g.lineJoin = g.lineCap = 'round';
  const stroke = (color,w) => {
    g.lineWidth=w+2.7; g.strokeStyle='#11233ccd'; g.stroke();
    g.lineWidth=w; g.strokeStyle=color; g.stroke();
  };
  if (hot) {
    // Split ring and inward clamps, in addition to the button label.
    const r = Math.max(19,k*1.14);
    for (let i=0;i<3;i++) {
      const t = i*TAU/3+.5;
      g.beginPath(); g.arc(x,y,r,t+.16,t+TAU/3-.16); stroke(c,3);
      g.beginPath();
      for (const [a,dist] of [[-.16,r+8],[0,r-1],[.16,r+8]]) g.lineTo(x+Math.cos(t+a)*dist,y+Math.sin(t+a)*dist);
      stroke(c,3);
    }
  } else if (d.aim || (d.phase==='back' && !d.early)) {
    const dx = q.x-x, dy=q.y-y, len=Math.hypot(dx,dy);
    if (len>15) {
      const u=dx/len, v=dy/len, r=Math.min(len,.31*Math.min(view.w,view.h));
      if (d.aim) {
        g.beginPath(); g.moveTo(x+u*12,y+v*12); g.lineTo(x+u*r,y+v*r); stroke('#fffad6',2);
        g.beginPath();
        g.moveTo(x+u*(r-10)-v*7,y+v*(r-10)+u*7);
        g.lineTo(x+u*r,y+v*r);g.lineTo(x+u*(r-10)+v*7,y+v*(r-10)-u*7);
        stroke(c,4);
      } else {
        g.setLineDash([2,10]);g.beginPath();g.moveTo(x,y);g.lineTo(q.x,q.y);
        g.lineWidth=2;g.strokeStyle='#f6ffffc2';g.stroke();
      }
    }
  }
  if (d.inFlight) {
    const r = Math.max(5,q.s*d.radius);
    g.beginPath();g.ellipse(q.x,q.y,r,r*.79,0,0,TAU);
    if (!view.gl) { g.fillStyle=c; g.fill(); }
    stroke(c,1.7);
  }
  g.restore();
}
