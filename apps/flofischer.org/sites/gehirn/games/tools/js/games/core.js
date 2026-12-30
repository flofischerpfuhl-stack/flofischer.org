import { gameStorage as localStorage, trialSelection } from './preview-storage.js';
/**
 * Fernwork Games · shared frame for every game on tools/games.html.
 *
 * mountGame(root, game) builds the kit-styled screens around a game's canvas: the menu with level select and saved
 * stars, the HUD (pause, level, progress, score), pause and result screens, and runs a fixed-step loop (60 Hz) while a
 * level is playing. Games only implement the simulation and drawing:
 *
 *   game = { id, title, tagline, howTo, levels: [{ name, world, boss }], create(levelIndex, env) → session, hero }
 *     levels with a `world` (0–3) get the 3D overworld as their menu (overworld.js); progress, stars, best scores
 *     and coins live in the shared profile (profile.js) under level ids w<world>-<nn> / w<world>-boss.
 *   session.update(dt)                    advance the simulation; set session.result = { won, score, stars, reason }
 *   session.render(g, view)               draw (view: { w, h, dpr, dark, reduced, time })
 *   session.pointer(type, x, y)           'down' | 'move' | 'up' in CSS px relative to the canvas
 *   session.key(code, down)               return true when handled
 *   session.hud()                         { progress: 0..1 | null, score, label }
 *   env = { sound, preview, hint }        preview: built only to draw the menu backdrop (no input, no updates);
 *                                         hint(id) asks for a one-time mechanic tip (games-help.js TIPS)
 *
 * Help: a "How to play" card per game (games-help.js HELP) opens from the "?" buttons (menu corner, HUD, pause card,
 * H key), by itself on a game's very first level, and pauses the level while it is open. Mechanic tips show once each
 * as a small banner when their mechanic first turns up.
 *
 * Tests reach the running game through window.__fwGames[game.id] (state, fast-forward, finish).
 */
import { loadingCacheStats } from '../../games-assets/fernworld/runtime/loading-cache.js';
import { loadingBarHTML, bindLoadingStatus } from './loading-status.js';
import { icon } from '../../../assets/kit/icons.js';
import * as Profile from './profile.js';
import { levelMedal } from './expedition-medals.js';
import { ResolutionBudget } from './frame-resolution.js';
import { glProbe } from './gl-probe.js';
import { HELP, TIPS, glyph, introSeen, markIntro, tipSeen, markTip, tipsOn, setTipsOn, tipText } from './games-help.js';

const KEY = 'fw:games:';
export function readJSON(key, fallback) {
  try { const raw = localStorage.getItem(KEY + key); return raw == null ? fallback : JSON.parse(raw); } catch { return fallback; }
}
export function writeJSON(key, value) {
  try { localStorage.setItem(KEY + key, JSON.stringify(value)); } catch { /* private mode: progress stays in memory */ }
}

/**
 * A game's levels mapped onto the shared profile: level i → { world (1-based), n (1… or 'boss'), id }. Levels without
 * a world count as world 1 in order.
 */
export function levelKeys(levels) {
  const seen = new Map();
  return levels.map((lv) => {
    const w = (lv.world ?? 0) + 1;
    const n = lv.boss ? 'boss' : (seen.get(w) ?? 0) + 1;
    if (!lv.boss) seen.set(w, n);
    return { world: w, n, id: Profile.levelId(w, n) };
  });
}
/** Progress view of one game: stars and best per level index, which levels and worlds are open. */
export function gameProgress(gameId, levels) {
  const keys = levelKeys(levels);
  const g = () => Profile.game(gameId);
  return {
    keys,
    get stars() { return keys.map((k) => g().stars[k.id] || 0); },
    get best() { return keys.map((k) => g().best[k.id] || 0); },
    star: (i) => g().stars[keys[i].id] || 0,
    bestOf: (i) => g().best[keys[i].id] || 0,
    open: (i) => Profile.levelOpen(gameId, keys[i].world, keys[i].n),
    worldOpen: (w) => Profile.worldOpen(gameId, w + 1),
    finish: (i, result) => Profile.finishLevel(gameId, keys[i].id, result),
  };
}

// ─────────────────────────────── sound (synthesised, no files) ───────────────────────────────
const soundChannels = new Set();
// One audio device per page, opened only after player interaction. Each
// game keeps its own gain and effect cooldowns when switching tabs.
let audioDevice = null, noise = null;
export class Sound {
  constructor() { this.on = readJSON('sound', true) !== false; this.ctx = null; this.last = new Map(); soundChannels.add(this); }
  unlock() {
    if (!this.on) return;
    if (!audioDevice || audioDevice.state === 'closed') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { audioDevice = new AC(); } catch { return; }
      noise = null;
    }
    if (this.ctx !== audioDevice) {
      this.ctx = audioDevice;
      this.master = this.ctx.createGain(); this.master.gain.value = 0.22; this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    const enabled = !this.on;
    writeJSON('sound', enabled);
    // All four games share the saved preference, including already mounted games.
    for (const channel of soundChannels) {
      channel.on = enabled;
      channel.onChange?.();
    }
    if (enabled) this.unlock();
    else audioDevice?.suspend?.().catch(() => {});
    return enabled;
  }
  dispose() {
    soundChannels.delete(this);
    this.master?.disconnect();
    this.ctx = this.master = null;
    if (!soundChannels.size) {
      audioDevice?.close?.().catch(() => {});
      audioDevice = noise = null;
    }
  }
  tone(freq, dur, { type = 'square', vol = 0.3, to = null, delay = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, { vol = 0.3, freq = 1200, type = 'lowpass', delay = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    if (!noise) {
      const len = Math.floor(c.sampleRate * .5);
      noise = c.createBuffer(1, len, c.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    s.buffer = noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  /** Named effects; `gap` (ms) throttles rapid repeats such as gunfire. */
  play(name, gap = 0) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (gap && now - (this.last.get(name) || 0) < gap) return;
    this.last.set(name, now);
    const fx = SFX[name]; if (fx) fx(this);
  }
}
const SFX = {
  shot: (s) => s.noise(0.05, { vol: 0.12, freq: 2600, type: 'bandpass' }),
  hit: (s) => s.tone(320, 0.05, { vol: 0.08, to: 180 }),
  kill: (s) => { s.noise(0.12, { vol: 0.18, freq: 700 }); s.tone(200, 0.12, { vol: 0.1, to: 70, type: 'sawtooth' }); },
  good: (s) => [523, 659, 784].forEach((f, i) => s.tone(f, 0.12, { vol: 0.16, type: 'triangle', delay: i * 0.06 })),
  bad: (s) => [392, 311, 233].forEach((f, i) => s.tone(f, 0.14, { vol: 0.14, type: 'sawtooth', delay: i * 0.07 })),
  upgrade: (s) => [440, 554, 659, 880].forEach((f, i) => s.tone(f, 0.1, { vol: 0.15, type: 'square', delay: i * 0.05 })),
  hurt: (s) => s.tone(160, 0.16, { vol: 0.16, to: 60, type: 'sawtooth' }),
  boom: (s) => { s.noise(0.5, { vol: 0.5, freq: 380 }); s.tone(90, 0.4, { vol: 0.3, to: 30, type: 'sine' }); },
  coin: (s) => { s.tone(988, 0.06, { vol: 0.1, type: 'square' }); s.tone(1319, 0.12, { vol: 0.1, type: 'square', delay: 0.05 }); },
  pin: (s) => { s.noise(0.18, { vol: 0.16, freq: 3200, type: 'highpass' }); s.tone(600, 0.15, { vol: 0.08, to: 1400, type: 'triangle' }); },
  sizzle: (s) => s.noise(0.35, { vol: 0.16, freq: 4200, type: 'highpass' }),
  splash: (s) => s.noise(0.2, { vol: 0.12, freq: 900, type: 'bandpass' }),
  win: (s) => [523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.22, { vol: 0.18, type: 'triangle', delay: i * 0.1 })),
  lose: (s) => [392, 349, 311, 262].forEach((f, i) => s.tone(f, 0.26, { vol: 0.16, type: 'sawtooth', delay: i * 0.13 })),
  click: (s) => s.tone(880, 0.04, { vol: 0.08, type: 'triangle' }),
};

// ─────────────────────────────── small shared helpers ───────────────────────────────
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Deterministic PRNG (mulberry32) so levels and tests replay the same way. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const FONT = '"Geist", "Inter", ui-sans-serif, system-ui, sans-serif';
/** Canvas text with an outline, the ad look. Size is in canvas units (not a CSS font-size). */
export function label(g, text, x, y, size, fill = '#fff', stroke = 'rgba(0,0,0,.55)', weight = 800) {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * 0.18); g.strokeStyle = stroke; g.strokeText(text, x, y);
  g.fillStyle = fill; g.fillText(text, x, y);
}
const starsHtml = (n, cls = '') => [0, 1, 2].map((i) => `<span class="gm-star${i < n ? ' is-on' : ''}${cls}">${icon('star', { size: 16 })}</span>`).join('');

// ─────────────────────────────── host ───────────────────────────────
const STEP = 1 / 60;
const hasWebGL = () => glProbe().ok;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isDark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  return t ? t === 'dark' : !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
};

export function mountGame(root, game) {
  const sound = new Sound();
  const cups = game.cups ?? [];
  const cupKey = 'cup:' + game.id;
  const storedCup = cups.length && readJSON(cupKey);
  let cup = cups.find(c => c.id === storedCup) ?? cups[0];
  // Both campaigns share a map. Keep a local level view so switching
  // never alters the exported campaign or any other mounted game.
  if (cup) game = { ...game, levels: cup.levels.slice() };
  let progress = game.createProgress?.(Profile, game.levels) ?? gameProgress(cup?.id ?? game.id, game.levels);
  const starters = game.starters ?? [];
  let selectedStarter = readJSON(`starter:${game.id}`, starters[0]?.id);
  if (!starters.some(s => s.id === selectedStarter)) selectedStarter = starters[0]?.id;
  let runStarter = selectedStarter;
  const worlds = game.levels.some((lv) => lv.world != null);
  root.classList.add('gm-game');
  root.dataset.game = game.id;
  root.innerHTML = `
    <div class="gm-stage" data-screen="menu">
      <canvas class="gm-canvas gm-canvas--gl" aria-hidden="true"></canvas>
      <canvas class="gm-canvas" aria-label="${game.title} playfield" role="img"></canvas>
      <div class="gm-hud" hidden>
        <button type="button" class="fw-iconbtn gm-hud__btn" data-act="pause" aria-label="Pause" data-tip="Pause (Esc)">${icon('pause', { size: 20 })}</button>
        <button type="button" class="fw-iconbtn gm-hud__btn" data-act="restart" aria-label="Restart level" title="Restart level (R)" data-tip="Restart level (R)">${icon('rotate-ccw', { size: 20 })}</button>
        <button type="button" class="fw-iconbtn gm-hud__btn" data-act="help" aria-label="How to play" data-tip="How to play (H)">${icon('circle-help', { size: 20 })}</button>
        <button type="button" class="fw-iconbtn gm-hud__btn" data-act="puzzle-hint" aria-label="Owlbert’s puzzle hint" title="Owlbert’s puzzle hint" hidden>?</button>
        <div class="gm-hud__status">
        <div class="gm-hud__mid">
          <div class="gm-hud__level" data-ref="level"></div>
          <div class="gm-hud__bar"><span data-ref="bar"></span></div>
        </div>
        <div class="gm-hud__score"><span class="gm-hud__label" data-ref="label"></span><span class="fw-num" data-ref="score">0</span></div>
        </div>
        <button type="button" class="fw-iconbtn gm-hud__btn" data-act="fullscreen" aria-label="Full screen" data-tip="Full screen (F)">${icon('maximize', { size: 20 })}</button>
      </div>
      <button type="button" class="fw-iconbtn gm-hud__btn gm-fs" data-act="fullscreen" aria-label="Full screen" data-tip="Full screen (F)">${icon('maximize', { size: 20 })}</button>
      <button type="button" class="fw-iconbtn gm-hud__btn gm-helpbtn" data-act="help" aria-label="How to play" data-tip="How to play (H)">${icon('circle-help', { size: 20 })}</button>
      <div class="gm-hint" data-ref="hint" hidden></div>
      <div class="gm-tip" role="status" aria-live="polite" hidden>
        <span class="gm-tip__icon" data-ref="tipicon"></span><span class="gm-tip__text" data-ref="tiptext"></span>
        <button type="button" class="gm-tip__close" data-act="tip-close" aria-label="Dismiss tip">${icon('x', { size: 18 })}</button>
      </div>
      <section class="gm-screen gm-menu" aria-label="${game.title} menu">
        <div class="gm-owhost" hidden></div>
        ${cups.length || game.challenge ? `<div class="gm-cups${!cups.length?' gm-challenge':''}" role="group" aria-label="Campaign">
          ${cups.map(c => `<button type="button" data-cup="${c.id}" aria-pressed="${c === cup}">
            <span>${c.name}</span><small></small></button>`).join('')}
          ${game.challenge ? `<button type="button" class="gm-run" data-act="challenge" title="${game.challenge.title}">${!cups.length||game.challenge.record?`<span>${game.challenge.title}</span><small>${game.challenge.label}</small>`:game.challenge.label}</button>` : ''}
          ${game.editor ? '<button type="button" class="gm-build" data-act="build" title="Build your own table"><span aria-hidden="true">＋</span>Build</button>' : ''}
        </div>` : ''}
        ${starters.length ? `<label class="gm-starter-picker">Dein Fernling
          <select data-ref="starter" aria-label="Deinen Fernling wählen">${starters.map(s => `<option value="${s.id}">${s.label}</option>`).join('')}</select>
          <span data-ref="starter-description"></span></label>` : ''}
        <div class="gm-card">
          ${game.art ? `<img class="gm-art" src="${game.art}" alt="" decoding="async" loading="lazy">` : ''}
          <header class="gm-menu__head">
            <h2 class="gm-title">${game.title}</h2>
            <p class="gm-tagline">${game.tagline}</p>
          </header>
          <button type="button" class="fw-btn fw-btn--primary fw-btn--lg gm-play" data-act="play">${icon('play', { size: 18 })}<span data-ref="playlabel">Play</span></button>
          <div class="gm-levels" role="list" aria-label="Levels" data-ref="levels"></div>
          <p class="gm-howto">${game.howTo}</p>
          ${game.credit ? `<p class="gm-credit">${game.credit}</p>` : ''}
          <div class="gm-menu__foot">
            <span class="gm-total" data-ref="total"></span>
            <button type="button" class="fw-btn fw-btn--ghost fw-btn--sm" data-act="sound" aria-pressed="true"></button>
          </div>
        </div>
      </section>
      <section class="gm-screen gm-loading" hidden>
        ${loadingBarHTML('<button type="button" class="fw-btn fw-btn--ghost fw-btn--sm gm-loadbar__action" data-act="menu">Back to map</button>')}
      </section>
      <section class="gm-screen gm-pause" aria-label="Paused" hidden>
        <div class="gm-card gm-card--small">
          <h2 class="gm-title">Paused</h2>
          <p class="gm-medal" data-ref="pausemedal" hidden></p>
          <button type="button" class="fw-btn fw-btn--primary fw-btn--lg" data-act="resume">${icon('play', { size: 18 })}Resume</button>
          <button type="button" class="fw-btn" data-act="restart">${icon('rotate-ccw', { size: 16 })}Restart level</button>
          <button type="button" class="fw-btn fw-btn--ghost" data-act="help">${icon('circle-help', { size: 16 })}How to play</button>
          <button type="button" class="fw-btn fw-btn--ghost" data-act="sound" aria-pressed="true"></button>
          <button type="button" class="fw-btn fw-btn--ghost" data-act="menu">${icon('layout-grid', { size: 16 })}All levels</button>
        </div>
      </section>
      <section class="gm-screen gm-result" aria-label="Result" aria-live="polite" hidden>
        <div class="gm-card gm-card--small">
          <p class="gm-result__kicker" data-ref="kicker"></p>
          <h2 class="gm-title" data-ref="rtitle"></h2>
          <div class="gm-result__stars" data-ref="rstars"></div>
          <p class="gm-result__reason" data-ref="reason"></p>
          <p class="gm-medal" data-ref="resultmedal" hidden></p>
          <dl class="gm-result__score"><div><dt>Score</dt><dd class="fw-num" data-ref="rscore"></dd></div><div><dt>Best</dt><dd class="fw-num" data-ref="rbest"></dd></div><div data-ref="rcoinsbox" hidden><dt>Coins</dt><dd class="fw-num" data-ref="rcoins"></dd></div></dl>
          <button type="button" class="fw-btn fw-btn--primary fw-btn--lg" data-act="next">Next level${icon('arrow-right', { size: 18 })}</button>
          <button type="button" class="fw-btn" data-act="rewind" hidden>${icon('rotate-ccw', { size: 16 })}Undo last pull</button>
          <button type="button" class="fw-btn" data-act="retry">${icon('rotate-ccw', { size: 16 })}Restart level</button>
          <button type="button" class="fw-btn fw-btn--ghost" data-act="menu">${icon('layout-grid', { size: 16 })}All levels</button>
        </div>
      </section>
      <section class="gm-help" role="dialog" aria-modal="true" aria-labelledby="gm-help-${game.id}-title" hidden>
        <div class="gm-help__card">
          <header class="gm-help__head">
            <div><p class="gm-help__kicker">How to play</p><h2 class="gm-help__title" id="gm-help-${game.id}-title">${game.title}</h2></div>
            <button type="button" class="fw-iconbtn gm-help__close" data-act="help-close" aria-label="Close">${icon('x', { size: 20 })}</button>
          </header>
          <p class="gm-help__goal"><span class="gm-help__icon">${glyph('goal')}</span><span data-ref="helpgoal"></span></p>
          <div class="fw-seg gm-help__tabs" role="tablist" aria-label="Controls">
            <button type="button" role="tab" class="fw-seg__opt" id="gm-help-${game.id}-touch" data-act="help-tab" data-mode="touch" aria-controls="gm-help-${game.id}-panel">${icon('hand', { size: 18 })}Touch</button>
            <button type="button" role="tab" class="fw-seg__opt" id="gm-help-${game.id}-keys" data-act="help-tab" data-mode="keys" aria-controls="gm-help-${game.id}-panel">${icon('keyboard', { size: 18 })}Mouse &amp; keys</button>
          </div>
          <ul class="gm-help__list" role="tabpanel" id="gm-help-${game.id}-panel" data-ref="helpcontrols"></ul>
          <ul class="gm-help__list gm-help__rules" aria-label="Rules" data-ref="helprules"></ul>
          <div class="gm-help__foot">
            <label class="fw-check gm-help__opt"><input type="checkbox" data-ref="helptips">Tips while playing</label>
            <button type="button" class="fw-btn fw-btn--primary gm-help__done" data-act="help-close">Got it</button>
          </div>
        </div>
      </section>
    </div>`;
  const stage = root.querySelector('.gm-stage');
  const canvas = root.querySelector('canvas:not(.gm-canvas--gl)');
  const glCanvas = root.querySelector('.gm-canvas--gl');
  const g = canvas.getContext('2d');
  // The 3D view (Three.js) loads on first activation; until then, or without WebGL, the 2D renderer draws everything.
  let gl = null, glLoading = null;
  const resolution = new ResolutionBudget();
  let levelRequest = 0, preparedSession = null, prepareQueue = Promise.resolve();
  let loadController = null, prefetchController = null, prefetchTimer = 0, loadingMap = false;
  const loadHistory = []; let currentLoad = null;
  function cancelPrefetch() { clearTimeout(prefetchTimer); prefetchController?.abort(); prefetchController = null; }
  function reportProgress(event, request = levelRequest) {
    if (request !== levelRequest || screen !== 'loading' || currentLoad?.error) return;
    loadStatus.update(event);
    if (currentLoad) {
      if(event.done&&Number.isFinite(event.milliseconds))currentLoad.millisecondsByPhase[event.phase]=(currentLoad.millisecondsByPhase[event.phase]??0)+event.milliseconds;
      currentLoad.events.push({ at: performance.now() - currentLoad.started, ...event });
      if (currentLoad.events.length > 256) currentLoad.events.shift();
      if (event.phase === 'download' && event.url && !event.cacheHit) currentLoad.bytes.set(event.url, event.loaded ?? 0);
    }
  }
  // The renderer's one-off set-up for a world (decoding, baking, shader links) runs while the player is still on the map, so Play finds it done.
  // It goes through prepareQueue, so a Play pressed meanwhile waits for it instead of repeating it.
  let warmedWorld = null, warmRun = null;
  function warmUp(i, session, renderer) {
    const world = game.levels[i].world ?? 0;
    if (!renderer.prepare || (warmedWorld === world && !game.warmStart)) return;
    warmedWorld = world;
    const candidate = game.warmStart && !session.preview
      ? { i, cup, starter: selectedStarter, dark: view.dark, session, ready:false } : null;
    warmRun = candidate;
    const work = prepareQueue.catch(() => {}).then(async () => {
      // Only the latest committed selection needs a board. Starting a game
      // before this job begins makes the foreground request its owner.
      if (candidate && candidate !== warmRun) return;
      recoverAtLoad(renderer);
      await renderer.prepare(session, { background: true });
      await renderer.precompile?.(session, view);
      if (!candidate) return;
      // Link time alone doesn't include the tower bake, table antialiasing
      // or their first material uploads. Keep the board alive behind the
      // map. No simulation advances and no input or sound is dispatched.
      if (active && screen === 'menu' && candidate === warmRun)
        renderer.warmBoard?.(session, view);
      candidate.ready = true;
    });
    prepareQueue = work;
    work.catch(error => {
      if (candidate === warmRun) { warmedWorld = null; warmRun = null; }
      if (error?.name !== 'AbortError') console.warn('[games] background preparation failed', error);
    });
  }
  function schedulePrefetch(i) {
    cancelPrefetch();
    if (!active || screen !== 'menu' || !progress.open(i)) return;
    // Selection debounce, never a simulated loading percentage or eager world sweep.
    prefetchTimer = setTimeout(async () => {
      const controller = new AbortController(); prefetchController = controller;
      try {
        await ow?.ready;
        if (controller.signal.aborted || !active || screen !== 'menu') return;
        const renderer = await loadGl();
        if (controller.signal.aborted || !active || screen !== 'menu' || !renderer) return;
        // Opted-in games can prepare the real run on the map. It has no
        // live sound, no input and does not advance until the player starts.
        if (warmRun?.i === i && warmRun.cup === cup && warmRun.starter === selectedStarter && warmRun.dark === view.dark) return;
        const candidate = game.create(i, {
          sound: game.warmStart ? undefined : sound, cup: cup?.id,
          preview: !game.warmStart, starter:selectedStarter, hint: () => false,
        });
        if (renderer.prefetch) await renderer.prefetch(candidate, { signal: controller.signal });
        if (controller.signal.aborted || !active || screen !== 'menu') return;
        warmUp(i, candidate, renderer);
      } catch (error) { if (error.name !== 'AbortError') console.warn('[games] selected level prefetch deferred', error); }
    }, 700);
  }
  // Keep the 2D overlay sharp. Boards with expensive scenery bakes
  // recover at the next level load, never during a shot or pin pull.
  const glDpr = () => Math.min(view.dpr, 1.5) * resolution.scale;
  function recoverAtLoad(renderer) {
    if (renderer && resolution.recover()) renderer.resize(view.w, view.h, glDpr());
  }
  function adapt(frameMs) {
    if (gl && resolution.sample(frameMs, !gl.warmBoard)) {
      gl.resize(view.w, view.h, glDpr());
      repaint = true;
    }
  }
  // Rolling frame cost in ms (exponential average) for the test hook and tuning.
  const perf = { update: 0, gl: 0, overlay: 0, frame: 0 };
  const avg = (k, v) => { perf[k] = perf[k] * 0.9 + v * 0.1; };
  function loadGl() {
    if (!game.view3d || !hasWebGL()) return Promise.resolve(null);
    if (gl) return Promise.resolve(gl);
    if (glLoading) return glLoading;
    glLoading = game.view3d().then((mod) => {
      gl = mod.create(glCanvas);
      window.__glView = gl;
      gl.resize(view.w, view.h, glDpr());
      stage.classList.add('is-3d');
      return gl;
    }).catch((err) => { gl = null; glLoading = null; throw err; });
    return glLoading;
  }
  // Keep the frame loop away from selector walks and unchanged DOM writes.
  const refs = new Map(Array.from(root.querySelectorAll('[data-ref]'), el => [el.dataset.ref, el]));
  const ref = name => refs.get(name);
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const loadStatus = bindLoadingStatus(root.querySelector('.gm-loading'));
  const screens = { menu: root.querySelector('.gm-menu'), pause: root.querySelector('.gm-pause'), result: root.querySelector('.gm-result'), loading: root.querySelector('.gm-loading') };
  const hud = root.querySelector('.gm-hud');
  // keyboard: a mouse-and-keyboard device, or someone who pressed a key; games show key hints only then
  const view = { w: 1, h: 1, dpr: 1, dark: isDark(), reduced: reducedMotion(), time: 0, keyboard: !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches };

  let startedAt = 0;
  let session = null, level = 0, screen = 'menu', active = false, raf = 0, lastT = 0, acc = 0, settlementTime = 0, hintTimer = 0, hintAt = 0, hintAfterChoice = null, resultAt = 0;
  let preview = null;
  let editor, customLevel;
  if (game.editor) {
    screens.editor = document.createElement('section');
    screens.editor.hidden = true;
    stage.append(screens.editor);
  }
  const starterSelect = ref('starter');
  function syncStarter() {
    if (!starterSelect) return;
    starterSelect.value = selectedStarter;
    ref('starter-description').textContent = starters.find(s => s.id === selectedStarter)?.description ?? '';
  }
  function chooseStarter(id) {
    if (screen !== 'menu' || !starters.some(s => s.id === id)) return;
    selectedStarter = id;
    writeJSON(`starter:${game.id}`, selectedStarter);
    preview = warmRun = null;
    syncStarter();
    ow?.refreshHero?.();
    schedulePrefetch(lastPicked ?? nextOpenLevel());
  }
  starterSelect?.addEventListener('change', () => chooseStarter(starterSelect.value));
  syncStarter();

  function setScreen(name) {
    if(screen==='play'&&name!=='play')session?.cancelInput?.();
    if(raf && name!=='play' && name!=='result') {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (screen === 'editor' && name !== 'editor') editor?.hide();
    screen = name;
    stage.dataset.screen = name;
    for (const [key, el] of Object.entries(screens)) el.hidden = key !== name && !(key === 'menu' && name === 'loading' && loadingMap);
    if(name==='pause'||name==='result')screens[name].scrollTop=0;
    if(name==='pause')showMedal('pausemedal',customLevel || session?.challenge ? null : medalFor(level));
    screens.menu.inert = name === 'loading';
    if (ow) { if (name === 'menu' && active) { ow.refresh(); ow.activate(); } else ow.deactivate(); }
    hud.hidden = !(name === 'play' || name === 'pause');
    if (active) document.body.classList.toggle('gm-playing', name === 'play' || name === 'pause');
    const focusEl = helpOpen ? null : name === 'menu' ? root.querySelector('[data-act="play"]') : name === 'pause' ? root.querySelector('[data-act="resume"]')
      : name === 'result' ? root.querySelector('.gm-result [data-act]:not([hidden])') : null;
    if (focusEl && active) focusEl.focus({ preventScroll: true });
    if (name === 'play' && !helpOpen) canvas.focus?.({ preventScroll: true });
    if (name === 'editor') editor.show();
    if (name !== 'play') clearTips();
    syncTools();
  }

  function medalFor(i) {
    return levelMedal(Profile.profile(), cup?.id ?? game.id, progress.keys[i], game.levels[i]);
  }
  function showMedal(where, medal, fresh = false) {
    const node = ref(where);
    node.hidden = !medal;
    if (!medal) return;
    node.classList.toggle('is-earned', fresh || medal.earned);
    const prize = fresh ? 'Medal earned · +'+Profile.MEDAL_COINS
      : medal.earned ? 'Medal won' : 'Medal';
    const readout = !fresh && !medal.earned && session ? medal.status?.(session) : '';
    node.textContent = prize+' · '+(readout ? readout+' · ' : '')+medal.goal;
  }

  function nextOpenLevel() {
    const stars = progress.stars;
    let last = 0;
    for (let i = 0; i < stars.length; i++) {
      if (!progress.open(i)) continue;
      if (stars[i] === 0) return i;
      last = i;
    }
    return last;
  }

  // the overworld replaces the level grid once WebGL is there; it loads with the first activation
  let ow = null, owLoading = null;
  function loadOverworld() {
    if (!worlds || owLoading || !hasWebGL()) return owLoading;
    const host = root.querySelector('.gm-owhost');
    owLoading = import('./overworld.js').then((m) => {
      ow = m.mountOverworld(host, {
        gameId: game.id, levels: game.levels, hero: game.hero, companion: game.companion, title: game.title,
        getHero: starters.length ? () => selectedStarter.toUpperCase() : undefined,
        starters, onStarter: chooseStarter,
        getSound: () => sound.on, onSound: () => sound.toggle(),
        state: {
          profileId: () => cup?.id ?? game.id,
          route: () => cup?.name,
          keepsake: i => (cup ?? game).keepsake?.(i, Profile.profile().games[cup?.id ?? game.id]),
          region: syncChallenge,
          medal: medalFor,
          stars: i => progress.star(i), best: i => progress.bestOf(i),
          open: i => progress.open(i), worldOpen: i => progress.worldOpen(i),
          need: (w) => game.worldRequirement?.(w) ?? (w === 4
            ? 'Complete the Vulkara campaign to unlock Sturmbastion.'
            : `Beat the World ${w} boss and collect ${Profile.STAR_GATES[w]} stars`),
          current: () => lastPicked ?? nextOpenLevel(),
        },
        onSelect: (i) => schedulePrefetch(i),
        onProgress: (event) => { if (screen === 'loading') reportProgress(event); },
        onPlay: (i) => { lastPicked = i; sound.unlock(); sound.play('click'); startLevel(i); },
      });
      host.hidden = false;
      screens.menu.classList.add('has-ow');
      if (screen === 'menu' && active) ow.activate();
      ow.ready?.then(() => schedulePrefetch(ow.selected ?? lastPicked ?? nextOpenLevel()));
      return ow;
    }).catch((err) => {
      console.warn('[games] overworld unavailable, using the level grid', err); ow = null;
      host.hidden = true; screens.menu.classList.remove('has-ow');
    });
    return owLoading;
  }
  let lastPicked = trialSelection(game.id);
  const lastByCup = new Map();
  function selectCup(next) {
    if (!next || next === cup || (screen !== 'menu' && screen !== 'result')) return;
    cancelPrefetch();
    lastByCup.set(cup.id, lastPicked);
    cup = next;
    game.levels.splice(0, game.levels.length, ...cup.levels);
    progress = gameProgress(cup.id, game.levels);
    writeJSON(cupKey, cup.id);
    lastPicked = lastByCup.get(cup.id) ?? null;
    preview = warmRun = null; warmedWorld = null;
    ow?.changeCup();
    if (screen === 'menu') {
      renderMenu(); draw(); schedulePrefetch(lastPicked ?? nextOpenLevel());
    }
  }

  // Select the same region for the record on the launch button and for
  // the actual run, including the grid fallback and a bonus island.
  function challengeLevel(island) {
    const current = nextOpenLevel();
    const world = island != null && progress.worldOpen(island) ? island : game.levels[current].world;
    return game.challenge.index(world);
  }

  function syncChallenge(island) {
    const challenge = game.challenge;
    if (!challenge?.record) return;
    const level = challengeLevel(island);
    const record = challenge.record(Profile, game.levels[level].world);
    const text = record?.score > 0 ? 'Best ' + record.score.toLocaleString('en') : challenge.label;
    const sub = root.querySelector('.gm-run small');
    if (sub.textContent !== text) sub.textContent = text;
  }

  function renderMenu() {
    syncChallenge(ow?.world);
    for (const button of root.querySelectorAll('[data-cup]')) {
      const c = cups.find(c => c.id === button.dataset.cup);
      const n = Object.values(Profile.profile().games[c.id]?.stars ?? {}).filter(v => v > 0).length;
      button.setAttribute('aria-pressed', String(c === cup));
      button.querySelector('small').textContent = n + '/' + c.levels.length;
    }
    const list = ref('levels');
    const scores = progress.stars, n = nextOpenLevel();
    list.innerHTML = game.levels.map((lv, i) => {
      const open = progress.open(i), stars = scores[i];
      const name = `Level ${i + 1}: ${lv.name}` + (open ? `, ${stars} of 3 stars` : ', locked');
      return `<button type="button" role="listitem" class="gm-level${open ? '' : ' is-locked'}${i === n ? ' is-next' : ''}" data-level="${i}" ${open ? '' : 'disabled'} aria-label="${name}" title="${lv.name}">
        <span class="gm-level__n">${open ? i + 1 : icon('lock', { size: 16 })}</span><span class="gm-level__stars">${starsHtml(stars)}</span></button>`;
    }).join('');
    const total = scores.reduce((a, b) => a + b, 0);
    ref('total').innerHTML = `${icon('star', { size: 14 })}<span class="fw-num">${total}</span> / ${game.levels.length * 3}`;
    ref('playlabel').textContent = scores.some((s) => s) ? `Play level ${n + 1}` : 'Play';
    syncSoundButton();
  }
  function syncSoundButton() {
    for (const b of root.querySelectorAll('[data-act="sound"]')) {
      b.innerHTML = `${icon(sound.on ? 'volume-2' : 'volume-x', { size: 16 })}${sound.on ? 'Ton an' : 'Ton aus'}`;
      b.setAttribute('aria-pressed', String(sound.on));
    }
  }
  sound.onChange = () => { syncSoundButton(); ow?.syncSound?.(); };

  // ── sizing and drawing ──
  function resize(force = false) {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // Activating a tab and its first ResizeObserver callback often report
    // identical bounds. Do not clear the backing stores or invalidate a
    // cached table on a redundant callback.
    if (w !== view.w || h !== view.h || dpr !== view.dpr || !canvas.style.width) {
      view.w = w; view.h = h; view.dpr = dpr;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      if (gl) gl.resize(w, h, glDpr());
    } else if (!force) return;
    draw();
  }
  function draw(retainScene = false) {
    if (screen === 'loading' || screen === 'editor') return;
    if (ow && screen === 'menu') { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); return; }
    const s = session || preview || (preview = game.create(screen === 'menu' ? nextOpenLevel() : level, { sound, cup: cup?.id, preview: true, starter: selectedStarter, hint: () => false }));
    // Some start supplies appear after the first simulation steps. Pause an
    // already visible instruction too, rather than letting its wall-clock timer
    // expire while the player reads a card.
    if(s===session&&s.choice&&hintAt){
      if(!Number.isFinite(s.levelHintUntil)||s.t<s.levelHintUntil)hintAfterChoice=ref('hint').textContent;
      clearTimeout(hintTimer);hintAt=0;
    }
    if(s===session&&!s.choice&&screen==='play'&&!helpOpen&&hintAfterChoice)showLevelHint(hintAfterChoice);
    if(s===session){
      // Setting hidden again still mutates an attribute in a browser. Keep
      // expiring instructions and a draft from fighting over the same node.
      const expired=Number.isFinite(s.levelHintUntil) && s.t>=s.levelHintUntil;
      const hint=ref('hint');
      if(s.choice || expired){
        if(!hint.hidden)hint.hidden=true;
        if(s.choice && tipShown)hideTip();
      }else if(hintAt && !helpOpen && hint.hidden)hint.hidden=false;
    }
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    g.clearRect(0, 0, view.w, view.h);
    let t0 = performance.now();
    if (!retainScene && gl && preparedSession === s) {
      try { gl.render(s, view); } catch (err) { showLoadError(err); return; }
    }
    const t1 = performance.now(); avg('gl', t1 - t0); t0 = t1;
    view.gl = preparedSession === s ? gl : null;
    s.render(g, view);
    view.gl = null;
    avg('overlay', performance.now() - t0);
  }
  function syncHud() {
    if (!session) return;
    const h = session.hud();
    setText(ref('score'), h.scoreText ?? String(Math.round(h.score || 0)));
    setText(ref('label'), h.label || '');
    const bar = ref('bar');
    if (bar.parentElement.hidden !== (h.progress == null)) bar.parentElement.hidden = h.progress == null;
    if (h.progress != null) {
      const value = Math.round(clamp(h.progress, 0, 1) * 1000) / 1000;
      if (value !== lastProgress) { lastProgress = value; bar.style.transform = `scaleX(${value})`; }
    }
    syncTools();
  }

  let lastProgress;
  // Turn-based mechanisms and equipment panels can suspend the simulation
  // completely. The panel owns its own inputs while the 3D view is at rest.
  const tools = game.mountTools?.(stage, {
    session: () => screen === 'play' && !helpOpen ? session : null,
    hint: showLevelHint,
    refresh() {
      if (!session || screen !== 'play') return;
      if (!session.result) settlementTime = 0;
      syncHud();
      if (!session.intermission) startLoop();
    },
  });
  function syncTools() {
    tools?.sync(screen === 'play' && !helpOpen ? session : null);
    // Pause the reading time too. A charge about to hit the convoy or
    // a timed arena objective takes precedence over a general tutorial.
    if (tipShown) {
      const covered = tipsCovered();
      if (covered !== tipEl.hidden) {
        tipEl.hidden = covered;
        if (covered) {
          clearTimeout(tipTimer);
          tipLeft = Math.max(0,tipDeadline-performance.now());
        } else runTipTimer(tipLeft);
      }
    }
  }

  // ── loop ──
  // A 120/144/240 Hz panel can present the same fixed pose several
  // times. Redraw it immediately on input. Keep all intermediate frames
  // for games with an interpolated camera or interpolated characters.
  let repaint = true;
  function frame(t) {
    raf = 0;
    if (!active || helpOpen) return; // the help card pauses everything; closing it restarts the loop
    if (screen === 'play' && session?.intermission) { syncTools(); return; }
    const dt = Math.min(0.1, (t - (lastT || t)) / 1000); lastT = t;
    const choice = session?.choice;
    if (screen === 'play' && !choice) { adapt(dt * 1000); avg('frame', dt * 1000); }
    // A 60 Hz display delivers 16.4-16.9 ms frames: unsnapped, the accumulator then alternates 1, 0 and 2 simulation steps and
    // every game without interpolation judders. Within 2.5 % of the step the frame counts as exactly one step (59.94 Hz drifts 0.1 %).
    const stepDt = Math.abs(dt - STEP) < STEP * 0.025 ? STEP : dt;
    // The level keeps animating behind the result card for a few seconds (confetti, the squad walking on).
    const animate = screen === 'play' || (screen === 'result' && performance.now() - resultAt < 6000);
    if (animate && session) {
      acc += stepDt;
      let steps = 0;
      const tu = performance.now();
      while (acc >= STEP && steps < 6 && !session.intermission) { step(); acc -= STEP; steps++; }
      if (steps) avg('update', (performance.now() - tu) / steps);
      if (steps === 6) acc = 0;
      // A synchronous first paint already has the zero-time pose. The
      // next callback establishes the clock without submitting it again.
      if (!steps && !repaint && (dt===0 || game.renderOnStep) && screen === 'play') {
        if (!session.sleeping && !(choice?.t > .55 && !session.autoPick)) raf = requestAnimationFrame(frame);
        return;
      }
      repaint = false;
      syncHud();
    }
    view.time = t / 1000;
    view.alpha = animate && session ? acc / STEP : 1;
    // Keep the 3D canvas while the cards slide in. After the last one
    // settles, both canvases sleep until input, resize, or an explicit draw.
    draw(!!choice && choice === session?.choice && choice.t > 0);
    // finish() can schedule the result animation inside step(). A second
    // request here would keep rendering every pose twice, even on Retry.
    if (!raf && animate && !session?.intermission && !session?.sleeping && !(session?.choice?.t > .55 && !session.autoPick)) {
      raf = requestAnimationFrame(frame);
    }
  }
  function step() {
    session.update(STEP);
    tipTick();
    if (session.result) settlementTime += STEP;
    const resultReady = !session.result || (typeof session.resultReady === 'function' ? session.resultReady() : session.resultReady !== false);
    const settlement = Math.max(session.result?.won ? .9 : 1.1, Number(session.settlementSeconds) || 0);
    if (session.result && resultReady && settlementTime >= settlement) finish(session.result);
  }
  function startLoop(redraw = true) {
    if (helpOpen || (screen !== 'play' && screen !== 'result')) return;
    repaint = redraw;
    if (!raf && active) { lastT = 0; raf = requestAnimationFrame(frame); }
  }

  function showLoadError(error) {
    console.error('[games] region could not be prepared', error);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    setScreen('loading');
    const updated=error?.code==='ASSET_VERSION_MISMATCH';
    loadStatus.fail(updated ? 'The game was updated. Reload the page.' : 'This level could not be loaded. Your progress is saved.',
      { action: updated ? () => location.reload() : () => startLevel(level, { retry: true }), label: updated ? 'Reload' : 'Retry' });
    if (currentLoad) currentLoad.error = String(error);
  }

  async function openEditor(button) {
    if (!game.editor || screen !== 'menu') return;
    if (!editor) {
      button.disabled = true;
      try {
        const mount = await game.editor();
        editor = mount(screens.editor, {
          back: () => { toMenu(); button.focus({preventScroll:true}); },
          play: custom => startLevel(0, { custom }),
        });
      } catch {
        button.textContent = 'Retry build';
        button.title = 'Could not load the table workshop. Tap to retry.';
        return;
      } finally { button.disabled = false; }
    }
    if (!active || screen !== 'menu' || helpOpen) return;
    cancelPrefetch();
    setScreen('editor');
  }

  async function startLevel(i, { retry = false, custom, challenge = false } = {}) {
    if (!Number.isInteger(i) || i < 0 || i >= game.levels.length) return;
    const request = ++levelRequest;
    loadingMap = screen === 'menu' || (screen === 'loading' && loadingMap);
    cancelPrefetch();loadController?.abort();loadController = new AbortController();
    const signal = loadController.signal;
    currentLoad = { level:i, started:performance.now(), bytes:new Map(), millisecondsByPhase:{}, events:[] };
    loadHistory.push(currentLoad);if(loadHistory.length>12)loadHistory.shift();
    sound.unlock();
    session?.cancelInput?.();
    level = i; settlementTime = 0; acc = 0; lastT = 0; hintAfterChoice = null;
    if (!retry) runStarter = selectedStarter;
    if (!retry) customLevel = custom;
    else challenge = !!session?.challenge;
    // The warm run is single-use. A level change, new starter, playtest,
    // retry or challenge always gets its own fresh state. If preparation is
    // still in flight, prepareQueue below joins it without racing the loader.
    const reuse = screen === 'menu' && !retry && !challenge && !customLevel &&
      warmRun?.i === i && warmRun.cup === cup && warmRun.starter === runStarter &&
      warmRun.dark === view.dark && warmRun.session.t === 0 ? warmRun : null;
    warmRun = null;
    session = reuse?.session ?? game.create(i, {
      sound, cup: cup?.id, custom: customLevel, challenge, preview: false, starter: runStarter, hint: requestTip,
    });
    if (reuse) session.sound = sound;
    const levelInfo = session.L ?? customLevel ?? game.levels[i];
    if (game.editor) for (const b of root.querySelectorAll('.gm-pause [data-act="menu"],.gm-result [data-act="menu"]')) {
      b.lastChild.textContent = customLevel ? 'Edit table' : 'All levels';
    }
    const preparing = session;
    preparedSession = null;
    preview = null;
    playT = 0; tickN = 0; clearTips();
    if (reuse?.ready) {
      // The board and its GPU resources already belong to this session.
      // Avoid exposing a loading screen, a second map teardown and a
      // mandatory layout pass for what is now a single state change.
      currentLoad.warm = true;
      preparedSession = preparing;
      warmedWorld = levelInfo.world ?? 0;
    } else {
      loadStatus.begin(levelInfo.name);
      setScreen('loading');
      // A cancelled load cannot overwrite a newer renderer preparation.
      const work = prepareQueue.catch(() => {}).then(async () => {
        if (request !== levelRequest) return;
        const renderer = await loadGl();
        if (request !== levelRequest) return;
        // A failed warm-up leaves ready=false. Always allow a foreground retry.
        currentLoad.warm = !!reuse?.ready;
        if (!currentLoad.warm) {
          recoverAtLoad(renderer);
          await renderer?.prepare?.(preparing, { signal, onProgress: event => reportProgress(event, request) });
          if (request === levelRequest) await renderer?.precompile?.(preparing, view);
        }
        if (request === levelRequest) { preparedSession = preparing; warmedWorld = levelInfo.world ?? 0; }
      });
      prepareQueue = work;
      try { await work; } catch (error) { warmedWorld = null; if (request === levelRequest) showLoadError(error); return; }
      if (request !== levelRequest) return;
      loadStatus.finish();
    }
    startedAt = performance.now();
    currentLoad.milliseconds = startedAt-currentLoad.started;currentLoad.complete = true;
    const k = progress.keys[i];
    ref('level').textContent = session.challenge ? session.challenge.title : customLevel ? 'Playtest · ' + levelInfo.name : worlds ? `${k.n === 'boss' ? `World ${k.world} boss` : `${k.world}-${k.n}`} · ${game.levels[i].name}` : `${i + 1} · ${game.levels[i].name}`;
    setScreen(active ? 'play' : 'pause');
    const text = session.inputHint?.(inputMode) ?? (session.challenge || customLevel ? session.hint : session.hint || game.levels[i].hint);
    // a game's very first level opens the help card first; the level's own hint follows when it closes
    root.querySelector('[data-act="puzzle-hint"]').hidden = !session?.puzzleHintAvailable;
    const intro = session.help ? game.id+'-'+session.mode :
      session.challenge?.help ? game.id+'-challenge' : cup?.help ? cup.id : game.id;
    if (active && HELP[game.id] && !introSeen(intro)) { markIntro(intro); showLevelHint(''); hintAfterHelp = text; openHelp(); }
    else showLevelHint(text);
    syncHud();
    view.alpha = 0;
    if (active) draw(); // lay the board out now, so input in the very first frame lands where it is drawn
    startLoop(false);
  }
  function showLevelHint(text) {
    const hint = ref('hint');
    clearTimeout(hintTimer);
    hintAfterChoice = text && session?.choice ? text : null;
    hint.hidden = !text || !!hintAfterChoice; hint.textContent = text || '';
    hintAt = text && !hintAfterChoice ? performance.now() : 0;
    if (hintAt) hintTimer = setTimeout(() => { hint.hidden = true; hintAt = 0; }, 3200);
  }
  function finish(result) {
    if (screen !== 'play') return;
    const stars = result.won ? clamp(result.stars | 0, 1, 3) : 0;
    const challenge = session?.challenge;
    const separate = customLevel || challenge;
    // Keep side runs and workbench playtests out of level unlocks and rewards.
    const before = challenge ? challenge.saved?.(Profile,session,result.score) ?? 0 : customLevel ? 0 : progress.bestOf(level);
    const medal = separate ? null : medalFor(level);
    const out = separate ? { coins:0 } : progress.finish(level, {
      won: !!result.won, stars, score: result.score | 0, stats: result.stats || {},
      seconds: Math.round((performance.now() - startedAt) / 1000),
      medal: !!(result.won && medal?.met(session)),
    });
    showMedal('resultmedal', medal, out.newMedal);
    ref('rcoinsbox').hidden = !out.coins;
    ref('rcoins').textContent = `+${out.coins}`;
    if (!separate) {
      lastPicked = result.won ? Math.min(level + 1, game.levels.length - 1) : level;
      if (!progress.open(lastPicked)) lastPicked = level;
    }
    sound.play(result.won ? 'win' : 'lose');
    const key = progress.keys[level];
    ref('kicker').textContent = challenge ? challenge.title : customLevel ? 'Workshop · Playtest' : worlds ? (key.n === 'boss' ? `World ${key.world} boss` : `Level ${key.world}-${key.n}`) : `Level ${level + 1}`;
    ref('rtitle').textContent = challenge ? challenge.result(session) : result.won ? (stars === 3 ? 'Perfect!' : 'Level complete') : 'Failed';
    ref('rstars').hidden = !!challenge?.unranked;
    ref('rscore').closest('dl').hidden = !!challenge?.unranked;
    ref('rstars').innerHTML = starsHtml(stars, ' gm-star--pop');
    ref('rstars').setAttribute('aria-label', `${stars} of 3 stars`);
    ref('reason').textContent = (result.reason || '') + (out.bonusUnlocked ? ' Sturmbastion freigeschaltet! In der neuen Sonderwelt warten elf weitere Einsätze.' : '');
    ref('rscore').textContent = String(result.score | 0);
    ref('rbest').parentElement.hidden = !!customLevel;
    ref('rbest').textContent = String(Math.max(before, result.won ? result.score | 0 : 0));
    root.querySelector('.gm-result').dataset.won = String(!!result.won);
    root.querySelector('[data-act="rewind"]').hidden = result.won || !session?.rewind || !session.past?.length;
    const next = root.querySelector('[data-act="next"]');
    const nextCup = cup && cups[cups.indexOf(cup)+1];
    const last = level === game.levels.length - 1;
    next.hidden = !!separate || !result.won || (last ? !nextCup : !progress.open(level + 1));
    if (cup) next.innerHTML = (last && nextCup ? (nextCup.nextLabel || nextCup.name + ' Cup') : 'Next level') + icon('arrow-right', { size: 18 });
    root.querySelector('[data-act="retry"]').classList.toggle('fw-btn--primary', !result.won || level >= game.levels.length - 1);
    resultAt = performance.now();
    setScreen('result');
    startLoop();
  }
  function pause() { if (screen === 'play') { setScreen('pause'); draw(); } }
  function resume() { if (screen === 'pause') { setScreen('play'); startLoop(); } }
  function toMenu() {
    levelRequest++; loadController?.abort(); cancelPrefetch();
    session = null; preparedSession = null; preview = null;
    if (customLevel && editor) {
      customLevel = null;
      loadStatus.finish(); setScreen('editor');
      return;
    }
    renderMenu(); setScreen('menu'); draw(); schedulePrefetch(lastPicked ?? nextOpenLevel());
  }

  // ── help: the How to play card ──
  const helpForLevel = () => session?.help ?? session?.challenge?.help ?? cup?.help ?? HELP[game.id];
  const tips = TIPS[game.id] || [];
  const helpEl = root.querySelector('.gm-help'), tipEl = root.querySelector('.gm-tip');
  let helpOpen = false, helpReturn = null, helpMode = 'keys', hintAfterHelp = null;
  // which controls to explain first: the last input used, else the device (a coarse pointer without hover is touch)
  let inputMode = view.keyboard || !window.matchMedia?.('(pointer: coarse)').matches ? 'keys' : 'touch';
  // view.touch: on-screen buttons (Bounce Brigade's MINE button) show from the start on touch screens, not only
  // while a finger is down
  view.touch = inputMode === 'touch';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const keyCaps = (k) => (k.join('') === 'WASD'
    ? `<span class="gm-help__wasd"><kbd class="fw-kbd">W</kbd><kbd class="fw-kbd">A</kbd><kbd class="fw-kbd">S</kbd><kbd class="fw-kbd">D</kbd></span>`
    : k.map((c) => (c === '…' ? '<span class="gm-help__dots">…</span>' : `<kbd class="fw-kbd">${esc(c)}</kbd>`)).join(''));
  const row = (r) => `<li class="gm-help__row"><span class="gm-help__icon">${r.g ? glyph(r.g, r.k ? 28 : 32) : ''}${r.k ? keyCaps(r.k) : ''}</span>`
    + `<span class="gm-help__text">${r.b ? `<b>${esc(r.b)}:</b> ` : ''}${esc(r.t)}</span></li>`;
  function renderHelp(mode) {
    helpMode = mode;
    const helpData=helpForLevel();
    ref('helpgoal').textContent = helpData.goal;
    ref('helpcontrols').innerHTML = (helpData[mode] || []).map(row).join('');
    ref('helpcontrols').setAttribute('aria-labelledby', `gm-help-${game.id}-${mode}`);
    ref('helprules').innerHTML = (helpData.rules || []).filter(r=>!r.when||r.when(session)).map(row).join('');
    for (const b of helpEl.querySelectorAll('[role="tab"]')) {
      const on = b.dataset.mode === mode;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    }
    ref('helptips').checked = tipsOn();
  }
  function openHelp() {
    if (!helpForLevel() || helpOpen) return;
    session?.cancelInput?.();
    helpReturn = document.activeElement;
    helpOpen = true;
    syncTools();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    renderHelp(inputMode);
    helpEl.hidden = false;
    helpEl.scrollTop = 0;
    stage.classList.add('has-help');
    root.querySelector('.gm-help__done').focus({ preventScroll: true });
  }
  function closeHelp() {
    if (!helpOpen) return;
    helpOpen = false;
    syncTools();
    helpEl.hidden = true;
    stage.classList.remove('has-help');
    if (hintAfterHelp != null && screen === 'play') showLevelHint(hintAfterHelp);
    hintAfterHelp = null;
    const back = helpReturn && root.contains(helpReturn) && helpReturn.offsetParent ? helpReturn : screen === 'play' ? canvas : null;
    back?.focus?.({ preventScroll: true });
    helpReturn = null;
    if (screen === 'play' || screen === 'result') startLoop();
    pumpTips();
  }
  /** Keys while the card is open: Esc closes, Tab stays inside, arrows switch the controls tab. Nothing reaches the game. */
  function helpKey(e) {
    if (e.key === 'Escape' || ((e.code === 'KeyH') && !e.target.closest?.('input'))) { closeHelp(); e.preventDefault(); return; }
    if (e.key === 'Tab') {
      const items = [...helpEl.querySelectorAll('button, input')].filter((el) => el.offsetParent && el.tabIndex >= 0);
      if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i < 0 || i === items.length - 1 ? 0 : i + 1);
      items[next].focus(); e.preventDefault(); return;
    }
    const tab = e.target.closest?.('[role="tab"]');
    if (tab && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End')) {
      renderHelp(helpMode === 'touch' ? 'keys' : 'touch');
      helpEl.querySelector(`[role="tab"][data-mode="${helpMode}"]`).focus();
      e.preventDefault();
    }
  }
  ref('helptips').addEventListener('change', (e) => { setTipsOn(e.target.checked); if (!e.target.checked) clearTips(); });
  helpEl.addEventListener('pointerdown', (e) => { if (e.target === helpEl) e.preventDefault(); }); // a tap beside the card does nothing

  // ── mechanic tips: once each, a small banner while playing (games-help.js TIPS) ──
  let tipQueue = [], tipShown = null, tipTimer = 0, playT = 0, tickN = 0;
  let tipDeadline = 0, tipLeft = 0;
  function tipsCovered() {
    return screen !== 'play' || helpOpen || !!(session?.intermission || session?.choice || tools?.announcing);
  }
  function runTipTimer(ms) {
    tipDeadline = performance.now() + ms;
    tipTimer = setTimeout(hideTip,ms);
  }
  /** Called after every simulation step: play time, and a look at the tips four times a second. */
  function tipTick() {
    playT += STEP;
    if (++tickN >= 15) { tickN = 0; checkTips(); }
  }
  function checkTips() {
    if (!session || session.result || session.choice || session.challenge || session.help || cup?.help || !tips.length || !tipsOn()) return;
    const ctx = { t: playT, mode: inputMode, level };
    for (const tip of tips) {
      if (tip === tipShown || tipQueue.includes(tip) || tipSeen(game.id, tip.id)) continue;
      try {
        if (tip.done?.(session, ctx)) { markTip(game.id, tip.id); continue; }
        if (tip.when(session, ctx)) tipQueue.push(tip);
      } catch { /* a field the tip reads is gone: it stays quiet */ }
    }
    tipQueue.sort((a, b) => tips.indexOf(a) - tips.indexOf(b)); // the list order is the priority
    pumpTips();
  }
  /** env.hint(id): a game asks for one of its tips now. */
  function requestTip(id) {
    const tip = tips.find((t) => t.id === id);
    if (!tip || !tipsOn() || tip === tipShown || tipQueue.includes(tip) || tipSeen(game.id, id)) return false;
    tipQueue.push(tip); pumpTips();
    return true;
  }
  function pumpTips() {
    if (tipShown || !tipQueue.length || tipsCovered()) return;
    // the level's own hint gets a moment first, then a tip takes its place
    const wait = hintAt ? 1600 - (performance.now() - hintAt) : 0;
    clearTimeout(tipTimer);
    if (wait > 0) { tipTimer = setTimeout(pumpTips, wait + 20); return; }
    // A player can discover the action while its tip is queued or
    // while reading another message. Retire that obsolete instruction.
    while (tipQueue[0]?.done) {
      try {
        if (!tipQueue[0].done(session,{t:playT,mode:inputMode,level})) break;
        markTip(game.id, tipQueue.shift().id);
      } catch { tipQueue.shift(); }
    }
    if (!tipQueue.length) return;
    const tip = tipQueue.shift();
    tipShown = tip;
    markTip(game.id, tip.id);
    clearTimeout(hintTimer); ref('hint').hidden = true; hintAt = 0;
    const text = tipText(tip, inputMode);
    ref('tipicon').innerHTML = glyph(tip.g, 32);
    ref('tiptext').textContent = text;
    tipEl.dataset.tip = tip.id;
    tipEl.hidden = false;
    runTipTimer(clamp(2000 + text.length * 55, 4500, 9000));
  }
  function hideTip() {
    clearTimeout(tipTimer);
    tipEl.hidden = true; tipShown = null;
    if (tipQueue.length) tipTimer = setTimeout(pumpTips, 600);
  }
  /** Leaving a level: the banner goes; tips still waiting come back when their mechanic does. */
  function clearTips() {
    clearTimeout(tipTimer); tipQueue = [];
    if (tipEl) { tipEl.hidden = true; }
    tipShown = null;
  }

  // ── input ──
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'play' || !session) return;
    sound.unlock();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or already released pointer */ }
    const choosing = !!session.choice;
    session.pointer('down', ...pos(e), e);
    if (session.intermission) syncTools();
    else if (choosing || !session.sleeping) startLoop();
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (screen !== 'play' || !session || session.intermission) return;
    const selected = session.choice?.sel;
    session.pointer('move', ...pos(e), e);
    repaint = true;
    if (!raf && !session.sleeping && !helpOpen && (!session.choice || selected !== session.choice.sel)) startLoop();
  });
  const up = (e) => { if (session) { session.pointer('up', ...pos(e), e); repaint = true; } };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType) { inputMode = e.pointerType === 'mouse' ? 'keys' : 'touch'; view.touch = inputMode === 'touch'; } }, true);
  // iOS: no page scroll or double-tap zoom while playing.
  stage.addEventListener('touchmove', (e) => { if (screen === 'play' && !helpOpen && !session?.intermission) e.preventDefault(); }, { passive: false });

  root.addEventListener('click', (e) => {
    const tab = e.target.closest('button[data-cup]');
    if (tab && screen === 'menu') {
      sound.unlock(); sound.play('click');
      selectCup(cups.find(c => c.id === tab.dataset.cup)); return;
    }
    const lv = e.target.closest('.gm-level[data-level]');
    if (lv && !lv.disabled) { sound.unlock(); sound.play('click'); startLevel(Number(lv.dataset.level)); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    sound.unlock();
    if (act !== 'pause') sound.play('click');
    if (act === 'build') openEditor(e.target.closest('button'));
    else if (act === 'challenge' && game.challenge?.choose && screen==='menu') {
      const button = e.target.closest('button');
      button.disabled = true;
      game.challenge.choose(stage).then(i=>{
        if (Number.isInteger(i) && active && screen==='menu') startLevel(i,{challenge:true});
      }).catch(error=>{
        console.warn('[games] challenge unavailable',error);
        button.title = 'Could not load. Tap to retry.';
      }).finally(()=>{button.disabled=false;});
    }
    else if (act === 'challenge' && game.challenge && screen==='menu') {
      startLevel(challengeLevel(ow?.world),{challenge:true});
    }
    else if (act === 'play') startLevel(nextOpenLevel());
    else if (act === 'pause') pause();
    else if (act === 'resume') resume();
    else if (act === 'restart') { if (screen === 'play' || screen === 'pause') startLevel(level, { retry: true }); }
    else if (act === 'rewind' && screen === 'result' && session?.rewind?.()) {
      settlementTime = 0; acc = 0; startedAt = performance.now();
      setScreen('play'); syncHud(); draw(); startLoop(false);
    }
    else if (act === 'retry') startLevel(level, { retry: true });
    else if (act === 'next') {
      if (cup && level === game.levels.length - 1 && cups[cups.indexOf(cup)+1]) {
        selectCup(cups[cups.indexOf(cup)+1]); startLevel(nextOpenLevel());
      } else startLevel(Math.min(level+1,game.levels.length-1));
    }
    else if (act === 'menu') toMenu();
    else if (act === 'sound') { sound.toggle(); syncSoundButton(); }
    else if (act === 'fullscreen') toggleFullscreen();
    else if (act === 'puzzle-hint' && screen === 'play') { const hint = session?.takePuzzleHint?.(); if (hint) showLevelHint(hint); root.querySelector('[data-act="puzzle-hint"]').hidden = !session?.puzzleHintAvailable; }
    else if (act === 'help') openHelp();
    else if (act === 'help-close') closeHelp();
    else if (act === 'help-tab') renderHelp(e.target.closest('[data-mode]').dataset.mode);
    else if (act === 'tip-close') hideTip();
  });

  // Full screen: the real Fullscreen API where there is one; iPhone Safari has none for elements, so there the
  // stage simply covers the viewport.
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  function syncFullscreen() {
    const on = fsElement() === stage || stage.classList.contains('is-max');
    stage.classList.toggle('is-fullscreen', on);
    if (active) document.documentElement.classList.toggle('gm-max-open', stage.classList.contains('is-max'));
    for (const b of root.querySelectorAll('[data-act="fullscreen"]')) {
      b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
      b.innerHTML = icon(on ? 'minimize-2' : 'maximize', { size: 20 });
    }
  }
  function toggleFullscreen() {
    if (fsElement()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (stage.classList.contains('is-max')) { stage.classList.remove('is-max'); syncFullscreen(); return; }
    const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    const fallback = () => { stage.classList.add('is-max'); syncFullscreen(); };
    if (!req) { fallback(); return; }
    try { Promise.resolve(req.call(stage, { navigationUI: 'hide' })).catch(fallback); } catch { fallback(); }
  }
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);
  window.addEventListener('keydown', (e) => {
    if (!active || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (helpOpen) { helpKey(e); return; }
    if (screen === 'editor' || e.target.closest?.('dialog, input, textarea, select, [contenteditable]')) return;
    if (screen === 'play' && tools?.key?.(e)) { e.preventDefault(); return; }
    if (/^(Digit|Numpad)[0-9]$/.test(e.code) || e.key.startsWith('Arrow')) view.keyboard = true;
    if (!/^(Shift|Control|Alt|Meta)/.test(e.key)) { inputMode = 'keys'; view.touch = false; }
    if (e.code === 'KeyH' && screen !== 'result') { openHelp(); e.preventDefault(); return; }
    if (e.code === 'KeyF') { toggleFullscreen(); e.preventDefault(); return; }
    if (e.code === 'KeyM') { sound.toggle(); ow?.syncSound?.(); e.preventDefault(); return; }
    if (e.key === 'Escape' && stage.classList.contains('is-max') && screen !== 'play') { toggleFullscreen(); e.preventDefault(); return; }
    if (screen === 'menu' && ow && ow.key(e)) { e.preventDefault(); return; }
    if (screen === 'play' && session) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { pause(); e.preventDefault(); return; }
      if (e.key === 'r' || e.key === 'R') { startLevel(level, { retry: true }); e.preventDefault(); return; }
      const choosing = !!session.choice;
      if (session.key(e.code, true, e)) {
        e.preventDefault();
        if (choosing || !session.sleeping) startLoop();
        if (session.intermission) syncTools();
      }
    } else if (screen === 'pause' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) { resume(); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { if (active && screen === 'play' && session && session.key(e.code, false, e)) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', () => pause());
  window.addEventListener('fw-games-texture', () => { if (active && !raf) draw(); });
  const ro = new ResizeObserver(() => { if (active) resize(); });
  ro.observe(stage);
  const retheme = () => {
    view.dark = isDark();
    if (!active) return;
    if (screen === 'menu' && game.warmStart) schedulePrefetch(ow?.selected ?? lastPicked ?? nextOpenLevel());
    draw();
  };
  document.addEventListener('oo-theme-change', retheme);
  window.addEventListener('fw-theme-change', retheme);
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', retheme);

  renderMenu();
  setScreen('menu');
  // with WebGL the overworld is the menu: its sky covers the stage from the start, so neither the level grid nor the
  // last level shows while it loads (the grid comes back only if the overworld fails)
  if (worlds && hasWebGL()) { root.querySelector('.gm-owhost').hidden = false; screens.menu.classList.add('has-ow'); }

  // Importing a save in the arcade replaces the profile object. A suspended
  // level, a half-painted board and its undo history still belong to the old
  // save. Do not write any of those into the new one on the next visit.
  let mountedProfile = Profile.profile();
  const controller = {
    activate() {
      if (active) return;
      if (mountedProfile !== Profile.profile()) {
        mountedProfile = Profile.profile();
        lastPicked = warmedWorld = customLevel = session = preparedSession = preview = null;
        lastByCup.clear();
        closeHelp();
        ow?.changeCup();
        renderMenu();
        setScreen('menu');
      }
      active = true;
      document.body.classList.toggle('gm-playing', screen === 'play' || screen === 'pause');
      resize(true);
      loadOverworld();
      if (screen === 'menu' && (!worlds || ow)) schedulePrefetch(ow?.selected ?? lastPicked ?? nextOpenLevel());
      if (ow && screen === 'menu') { ow.refresh(); ow.activate(); }
      if (screen === 'play' || screen === 'result') startLoop();
    },
    deactivate() {
      if (!active) return;
      warmRun = null;
      cancelPrefetch();
      loadController?.abort();
      loadStatus.finish();
      if (screen === 'loading') {
        levelRequest++;
        session = preparedSession = customLevel = null;
        setScreen('menu');
      }
      if (screen === 'editor') editor?.hide();
      pause();
      // The next tab may be the arcade rather than another game.
      document.body.classList.remove('gm-playing');
      if (stage.classList.contains('is-max')) {
        stage.classList.remove('is-max');
        syncFullscreen();
      }
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ow?.deactivate();
    },
  };
  // Test hooks (also handy from the console): state, deterministic fast-forward, jump to a result.
  window.__fwGames = window.__fwGames || {};
  window.__fwGames[game.id] = {
    get screen() { return screen; },
    get gl() { return !!gl; },
    loading: () => ({ cache:loadingCacheStats(), readyLevel:warmRun?.ready ? warmRun.i : null, history:loadHistory.map(item=>({...item,bytes:Object.fromEntries(item.bytes)})) }),
    perf: () => ({ ...perf, glScale:resolution.scale, shadows: !!gl?.renderer?.shadowMap?.enabled }),
    get level() { return level; },
    get cup() { return cup?.id; },
    get session() { return session; },
    progress: () => ({ stars: progress.stars, best: progress.best }),
    get overworld() { return ow; },
    start: (i) => startLevel(i),
    /** Run the simulation for `seconds` of game time right now (no rendering); stops at a result. */
    fastForward(seconds) {
      if (!session) return null;
      const n = Math.round(seconds / STEP);
      for (let i = 0; i < n && screen === 'play' && !session.intermission; i++) { session.update(STEP); tipTick(); if (session.result) break; }
      if (session.result) finish(session.result);
      syncHud(); view.alpha = 1; draw();
      if (screen === 'play' && !session.intermission) startLoop();
      return session.result || null;
    },
    finish: (result) => finish(result),
    get helpOpen() { return helpOpen; },
    get tip() { return tipShown?.id || null; },
    get playTime() { return playT; },
    openHelp: () => openHelp(),
    closeHelp: () => closeHelp(),
    hint: (id) => requestTip(id),
    reset() { delete Profile.profile().games[cup?.id ?? game.id]; Profile.save(); toMenu(); },
  };
  return controller;
}
