import { DIRECTIONS, blocked, mirror, slide } from './pips-keyway.js';

const art = (body, angle = 0) => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g transform="rotate(${angle} 32 32)" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
// Miniature enamel pieces. All shapes share one coordinate system with the rails.
const dog = art(`
  <ellipse cx="32" cy="52" rx="22" ry="7" fill="#081925" opacity=".5"/>
  <path d="M13 25Q4 4 10 5Q17 4 25 14Q32 12 39 14Q48 4 54 5Q61 6 52 26L56 40Q50 56 32 55Q13 55 7 40Z" fill="#f3a347" stroke="#502f20" stroke-width="3"/>
  <path d="M13 21L11 10L20 16M51 21L53 10L44 16" fill="#d66241"/>
  <path d="M8 37Q17 40 25 31L31 14Q35 16 39 31Q47 39 56 37Q52 53 33 54Q13 54 8 37" fill="#fff3cf"/>
  <path d="M12 48Q24 57 51 49L47 56L33 60L19 57Z" fill="#22a799" stroke="#103f46" stroke-width="2"/>
  <circle cx="32" cy="57" r="4" fill="#ffe075" stroke="#a95615" stroke-width="2"/>
  <path d="M27 41Q32 37 37 41L36 46Q32 52 28 46Z" fill="#ff9485"/>
  <g fill="#38272a"><ellipse cx="21" cy="29" rx="4" ry="5.3"/><ellipse cx="43" cy="29" rx="4" ry="5.3"/><path d="M27 36Q32 32 37 36Q36 41 32 41T27 36"/></g>
  <path d="M25 42Q28 45 32 41Q36 45 39 42" stroke="#38272a" stroke-width="2.6" fill="none"/>
  <g fill="white"><circle cx="20" cy="27" r="1.7"/><circle cx="42" cy="27" r="1.7"/></g>`);
const bone = art('<path d="M13 31C2 24 15 13 22 21C22 10 39 12 34 24L45 35C58 29 62 46 50 46C59 54 45 63 39 52L22 35C11 43 4 34 13 31Z" fill="#ffe7bc" stroke="#794323" stroke-width="3"/><path d="M20 24L43 47" stroke="#fff9da" stroke-width="4"/>', 90);
const gem = art('<path d="M32 6L53 30L32 57L11 30Z" fill="#ffb62b" stroke="#713914" stroke-width="4"/><path d="M32 8L51 30H13Z" fill="#ffe681"/><path d="M13 30L32 54V30Z" fill="#ed7919"/><path d="M32 9L25 30H13Z" fill="#fffdeb"/><path d="M32 54L39 30H51Z" fill="#ff9016"/><path d="M32 7L52 30L32 55L12 30Z" fill="none" stroke="#ffeab0" stroke-width="2"/>');
const lock = art('<path d="M20 28V18Q20 4 32 4T44 18V28" stroke="currentColor" stroke-width="7" fill="none"/><rect x="10" y="24" width="44" height="34" rx="9" fill="currentColor"/><circle cx="32" cy="38" r="6" fill="#17323a"/><path d="M32 39V48" stroke="#17323a" stroke-width="6"/>');
const keyhole = art('<circle cx="32" cy="32" r="26" fill="#104b48" stroke="#97f4b4" stroke-width="4"/><path d="M32 9L35 13L32 17L29 13Z" fill="#fdffb8"/><path d="M27 34a9 9 0 1 1 10 0l4 14H23Z" fill="#c6ffad"/>');
const rock = art('<path d="M7 17L15 7H50L57 15V49L49 57H15L7 49Z" fill="#24374a" stroke="#0d242f" stroke-width="4"/><path d="M8 19L16 9H49L55 16V41L48 48H17L8 41Z" fill="#73848a"/><path d="M11 20L17 12H47L52 17" stroke="#b6c8c0" fill="none" stroke-width="3"/><path d="M30 22L37 29L30 36L24 29Z" fill="#525f71"/>');
const crate = art('<rect x="6" y="6" width="52" height="52" rx="8" fill="#c57436" stroke="#572e22" stroke-width="4"/><path d="M11 30H53M11 44H53" stroke="#915029" stroke-width="4"/><path d="M12 12L52 52M12 52L52 12" stroke="#ffd28a" stroke-width="7"/><rect x="8" y="8" width="48" height="46" rx="5" stroke="#eda351" stroke-width="4" fill="none"/>');
const sun = '<circle cx="32" cy="32" r="11" fill="#ffcb52" stroke="#ffed97" stroke-width="2"/><path d="M32 9V14M32 50V55M9 32H14M50 32H55M16 16L20 20M44 44L48 48M16 48L20 44M44 20L48 16" stroke="#ffcc58" stroke-width="5"/>';
const moon = '<path d="M44 42A18 18 0 0 1 27 15A18 18 0 1 0 44 42" fill="#bcddff"/>';
const arrow = d => art('<path d="M32 12L52 34H41V51H23V34H12Z" stroke="#173643" stroke-width="4" fill="#94eeec"/><path d="M23 27L32 17L41 27" stroke="white" fill="none" stroke-width="2"/>', d * 90);
const grate = '<path d="M14 47L26 17M26 47L38 17M38 47L50 17" stroke="#ffbf90" stroke-width="6"/>';
const tunnel = t => art(`<ellipse cx="32" cy="32" rx="23" ry="19" fill="#141e36" stroke="${t === '0' ? '#ce9bff' : '#f990b3'}" stroke-width="6"/><path d="M12 26Q25 6 49 22" stroke="#fff" stroke-width="2" fill="none"/><circle cx="${t === '0' ? 32 : 26}" cy="32" r="4" fill="white"/>${t === '0' ? '' : '<circle cx="38" cy="32" r="4" fill="white"/>'}`);
const pieces = {
  '#': rock, '*': gem, '+': bone, '!': art('<rect x="12" y="12" width="40" height="40" rx="11" fill="#15648f" stroke="#64d8ff" stroke-width="3"/><path d="M26 24V40M38 24V40" stroke="#e0fbff" stroke-width="6"/>'),
  a: art(sun), A: art(sun), B: art(moon), '0': tunnel('0'), '1': tunnel('1'),
  '=': art('<rect x="8" y="12" width="48" height="40" rx="6" stroke="#ffbe83" stroke-width="3" stroke-dasharray="4 5" fill="#773d2c"/>' + grate),
  '|': art(grate), '_': art('<rect x="5" y="5" width="54" height="54" rx="14" fill="#071624"/><path d="M12 50L24 38L34 44L43 29L53 49Z" fill="#e4774a"/>'),
  ':': art('<path d="M9 5L29 25L16 32L39 43L46 58M29 25L44 22L58 9" stroke="#96c7da" stroke-width="4" fill="none"/>'),
};
for (const [i, t] of [...'^>v<'].entries()) pieces[t] = arrow(i);

function tile(b, s, i) {
  const ch = b.tiles[i], set = s.mask & b.bits[i];
  if (s.crates.includes(i)) return [crate, ch === '=' ? 'lit' : '', 'Crate'];
  if (ch === 'E') return (s.mask & b.needs) === b.needs ? [keyhole, 'lit', 'Exit'] : [lock, 'sealed', 'Keyhole'];
  if (ch === '/' || ch === '\\') return [art('<path d="M8 32H56" stroke="#1b2128" stroke-width="13"/><path d="M8 32H56" stroke="#90d5ff" stroke-width="8"/><path d="M8 30H56" stroke="#fff" stroke-width="3"/><circle cx="32" cy="32" r="6" fill="#ffe884" stroke="#774319" stroke-width="2"/>', mirror(b, s, i) ? -45 : 45), '', 'Mirror'];
  if (ch === ':' && set) return [rock, '', 'Collapsed tile'];
  if (ch === '_' && set) return [pieces['='], 'lit', 'Bridge'];
  if ('AB|'.includes(ch)) return [pieces[ch], blocked(b, s, i) ? 'bars' : 'raised', ch === 'A' ? 'Sun' : ch === 'B' ? 'Moon' : 'Lift'];
  if (set) return ['', '', ''];
  return [pieces[ch] || '', ch === '*' ? 'tooth' : ch === 'a' ? 'switch' : '', ''];
}

/** Highlight the actual pull grip. The ring still has the same hit area. */
export function drawLock(g, s, view) {
  const k = s.lock, pin = s.pins[k.plan.pin];
  if (!pin || k.open || pin.state !== 'in') return;
  const x = pin.bx + pin.dx * 12, y = pin.by + pin.dy * 12;
  g.save(); g.translate(x, y);
  g.fillStyle = '#17383d'; g.strokeStyle = '#ffcf68'; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, -3, 5, Math.PI, 0); g.stroke();
  g.fillStyle = '#ffe199'; g.fillRect(-7, -3, 14, 11);
  g.fillStyle = '#583911';
  if (view.keyboard || s.hintControl >= 0) {
    g.font = '900 11px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(pin.i + 1), 0, 3);
  } else g.fillRect(-1.5, 0, 3, 5);
  g.restore();
}

const direction = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 };
const undoIcon = art('<path d="M23 14L9 28L23 42M10 28H40Q55 28 52 44Q51 52 36 52" stroke="currentColor" stroke-width="6" fill="none"/>');

export function mountKeyway(stage, api) {
  const dock = document.createElement('div'), panel = document.createElement('section');
  dock.className = 'kw-dock';
  dock.innerHTML = `<button type="button" data-kw="inside" title="Biscuit’s lock (B)">${dog}<span></span></button>
    <button type="button" data-kw="rewind" aria-label="Undo the last pull" title="Undo the last pull (Z)">${undoIcon}</button>`;
  panel.className = 'kw-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'kw-heading');
  panel.innerHTML = `<div class="kw-case">
    <div class="kw-head"><small>Biscuit’s workshop</small><h2 id="kw-heading"></h2></div>
    <div class="kw-rim"><div class="kw-board" role="img"></div></div>
    <div class="kw-notes">
      <div class="kw-stats">${gem}<b></b>
        <button type="button" data-kw="goal" title="Include the bone in clues and par (G)" aria-label="Plan a route with the bone">${bone}<b></b></button>
        <span></span></div>
      <p class="kw-clue" aria-live="polite"></p>
      <p class="kw-how">Swipe or use the arrows. Tap the bone for clues on the longer route.</p>
    </div>
    <div class="kw-keys">
      <div class="kw-moves">${[3,0,2,1].map(d => `<button type="button" data-kw="${d}" aria-label="Slide ${DIRECTIONS[d]}">${arrow(d)}</button>`).join('')}</div>
      <div class="kw-options"><button type="button" data-kw="undo">${undoIcon}Undo</button><button type="button" data-kw="reset">Reset</button><button type="button" data-kw="hint">Clue</button></div>
      <button type="button" class="kw-back" data-kw="back">Back to tower</button>
    </div>
  </div>`;
  stage.append(dock, panel);
  const el = selector => panel.querySelector(selector);
  const board = el('.kw-board'), clue = el('.kw-clue'), back = el('.kw-back'), heading = el('h2');
  const inside = dock.firstElementChild, undo = dock.lastElementChild;
  let session, prev, shown, lastRecord, pointer, pawn, cells, focusFrom;
  const transform = (at, w) => `translate(${at % w * 100}%,${Math.floor(at / w) * 100}%)`;
  const goal = el('[data-kw=goal]');
  function paint(message, animate = false, path) {
    const k = session.lock, { board: b, state: s } = k, at = s.at;
    if (b !== prev) {
      prev = b;
      board.style.setProperty('--cols', b.w);
      board.style.setProperty('--rows', b.h);
      panel.style.setProperty('--kw-ar', b.w / b.h);
      heading.textContent = k.plan.name;
      board.innerHTML = '<i></i>'.repeat(b.tiles.length) + `<span class="kw-dog">${dog}</span>`;
      pawn = board.lastElementChild;
      cells = [...board.querySelectorAll('i')];
    }
    let diamonds = 0, taken = 0;
    for (let i = 0; i < cells.length; i++) {
      const [piece, kind] = tile(b, s, i), cell = cells[i];
      if (b.tiles[i] === '*') { diamonds++; if (s.mask & b.bits[i]) taken++; }
      cell.className = kind;
      if (cell.piece !== piece) { cell.innerHTML = piece; cell.piece = piece; }
    }
    if (path) for (const i of path) cells[i].classList.add('is-clue');
    board.setAttribute('aria-label', `Biscuit in column ${at % b.w + 1}, row ${Math.floor(at / b.w) + 1}. Swipe, tap a direction or use the arrow keys.`);
    pawn.getAnimations().forEach(a => a.cancel());
    pawn.style.transform = transform(at, b.w);
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const points = [k.history.at(-1).at, ...k.trace];
      const frames = points.map((p, i) => ({ transform: transform(p, b.w),
        opacity: p === b.portals[points[i-1]] || p === b.portals[points[i+1]] ? 0 : 1 }));
      frames.at(-1).opacity = frames[0].opacity = 1;
      pawn.animate(frames, { duration: Math.min(440, 90 + points.length * 38), easing: 'ease-out' });
    }
    el('.kw-stats b').textContent = taken + ' / ' + diamonds;
    goal.querySelector('b').textContent = k.treat ? '1/1' : '0/1';
    goal.setAttribute('aria-pressed',String(k.treat || k.seekBone && !k.won));
    el('.kw-head small').textContent = 'Biscuit · ' + session.boneCount + ' bones found';
    el('.kw-stats span').textContent = k.history.length + ' / ' + k.par + ' moves';
    const moves = el('.kw-moves');
    for (const button of moves.children) button.disabled = !slide(b, s, Number(button.dataset.kw));
    el('[data-kw=undo]').disabled = !k.history.length;
    el('[data-kw=hint]').disabled = k.won;
    if (!k.won && [...moves.children].every(button => button.disabled)) message = 'No way out from here. Undo a move to try another route.';
    if(k.won) {
      const best = k.treat ? k.record.full : k.record.best;
      const title = k.treat ? 'Bone found!' : 'Lock opened!';
      clue.textContent = title+' '+(best===k.par?'Shortest route · ':'Best · ')+best+
        ' moves. '+(k.treat ? session.boneCount+' bones found.' : 'Tap the bone to try the detour.');
    } else clue.textContent = message || k.plan.clue;
    panel.classList.toggle('is-solved', k.won);
    back.textContent = k.won && k.plan.pin >= 0 ? 'Return to pin ' + (k.plan.pin + 1) : 'Back to tower';
    if (k.won) back.focus({ preventScroll: true });
  }
  function action(cmd) {
    const s = api.session();
    if (!s || s !== session) return;
    const k = s.lock;
    if (!k.active) {
      if (cmd === 'inside') s.enterLock();
      if (cmd === 'rewind') s.rewind();
      api.refresh();
      return;
    }
    let message, path, moved = false;
    if (cmd === 'back') {
      k.active = false;
      api.refresh();
      if (k.won) api.hint(k.plan.pin < 0 ? s.L.hint : 'The brass pin is free. ' + s.L.hint);
      return;
    }
    if (cmd === 'undo') k.undo();
    else if (cmd === 'reset') k.reset();
    else if (cmd === 'goal') {
      k.seekBone = k.won ? !k.treat : !k.seekBone;
      if (k.won) k.reset();
      message = k.treat ? 'Bone secured. Reach the keyhole with all the diamonds.'
        : k.seekBone ? 'Bone run · Clues now include the bone. Try to finish in '+k.par+' moves.'
          : 'Direct route · The bone is optional. Try to finish in '+k.par+' moves.';
    } else if (cmd === 'hint' && !k.won) {
      const way = k.clue();
      if (way) {
        path = way.path;
        message = 'Slide ' + DIRECTIONS[way.dir] + '. '+way.left+(way.left===1?' move':' moves')+' to the keyhole.';
      } else message = k.seekBone ? 'No route with the bone from here. Undo or switch to the direct route.'
        : 'No route left from here. Undo a move and try again.';
    } else if (/^[0-3]$/.test(cmd) && !k.won) {
      moved = s.slide(Number(cmd));
      if (!moved) message = 'That track is blocked. Try another direction.';
    }
    paint(message, moved, path);
  }
  function click(e) {
    const btn = e.target.closest('[data-kw]');
    if (btn) action(btn.dataset.kw);
  }
  dock.addEventListener('click', click); panel.addEventListener('click', click);
  board.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointercancel', () => { pointer = null; });
  board.addEventListener('pointerup', e => {
    if (!session || e.pointerId !== pointer?.id) return;
    let dx = e.clientX - pointer.x, dy = e.clientY - pointer.y; pointer = null;
    if (Math.hypot(dx, dy) < 12) {
      const r = pawn.getBoundingClientRect();
      dx = e.clientX - r.left - r.width / 2; dy = e.clientY - r.top - r.height / 2;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < r.width * .42) return;
    }
    action(String(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0));
  });
  return {
    sync(s) {
      const next = !!s?.intermission, record = s?.lock.record, pulled = s?.past.length;
      const key = s && (next + '/' + pulled + '/' + !!s.pending + '/' + !!s.result);
      if (s === session && key === shown && record === lastRecord) return;
      session = s; shown = key; lastRecord = record;
      dock.hidden = !s || next || !!s.result?.won;
      panel.hidden = !next;
      if (next) {
        focusFrom = document.activeElement;
        paint();
        back.focus({ preventScroll: true });
      } else {
        pointer = null;
        if (focusFrom && s) focusFrom.focus?.({ preventScroll: true });
        focusFrom = null;
        if (!s) return;
        inside.lastElementChild.textContent = record?.full ? 'Bone found' : s.lock.open || s.lock.plan.pin < 0 ? 'Biscuit' : 'Unlock pin ' + (s.lock.plan.pin + 1);
        inside.disabled = !!s.pending || !!s.result;
        undo.disabled = !pulled;
      }
    },
    key(e) {
      if (!session) return false;
      const code = e.code;
      if (session.intermission) {
        if (code === 'Tab') {
          const btns = [...panel.querySelectorAll('button:enabled')], i = btns.indexOf(document.activeElement);
          btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
        } else if (code in direction) action(String(direction[code]));
        else if (code === 'KeyZ' || code === 'Backspace') action('undo');
        else if (code === 'KeyR') action('reset');
        else if (code === 'KeyG') { if (!e.repeat) action('goal'); }
        else if (code === 'Escape' || code === 'KeyB') action('back');
        else return /^Digit|^Numpad/.test(code);
        return true;
      }
      if (code === 'KeyZ' || code === 'KeyB') { if (!e.repeat) action(code === 'KeyZ' ? 'rewind' : 'inside'); return true; }
      return false;
    },
  };
}
