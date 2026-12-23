(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const norm = value => String(value ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replaceAll('ß', 'ss');
  const label = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const pct = (n, total) => total ? Math.round(100 * n / total) : 0;
  const count = (arr, pred) => arr.filter(pred).length;
  const when = (ok, html) => ok ? html : '';
  const mobile = matchMedia('(max-width: 900px)');
  const dark = matchMedia('(prefers-color-scheme: dark)');

  // Kleine, wiederverwendbare Bedienzeichen. Neue Projekte brauchen nur die vorhandenen JSON-Daten.
  const paths = {
    panel: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 4v16',
    close: 'M6 6l12 12M6 18 18 6',
    menu: 'M3 6h18M3 12h18M3 18h18',
    search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
    refresh: 'M20.5 9A9 9 0 0 0 5 6L3 9m0-5v5h5m-4.5 6A9 9 0 0 0 19 18l2-3m0 5v-5h-5',
    grid: 'M4 3.5h5a.7.7 0 0 1 .7.7v5a.7.7 0 0 1-.7.7H4a.7.7 0 0 1-.7-.7v-5a.7.7 0 0 1 .7-.7ZM15 3.5h5q.7 0 .7.7v5q0 .7-.7.7h-5q-.7 0-.7-.7v-5q0-.7.7-.7ZM4 14.2h5q.7 0 .7.7v5q0 .7-.7.7H4q-.7 0-.7-.7v-5q0-.7.7-.7ZM15 14.2h5q.7 0 .7.7v5q0 .7-.7.7h-5q-.7 0-.7-.7v-5q0-.7.7-.7Z',
    list: 'M4 5h16M4 12h16M4 19h16',
    folder: 'M3 7V5.8Q3 4 5 4h5l2 2h7q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM3 9h18',
    cube: 'm12 2.2 9 5v9.6l-9 5-9-5V7.2Zm0 10 9-5m-9 5-9-5m9 5v9.6',
    assembly: 'm12 2 8.7 5-8.7 5-8.7-5Zm-8.7 9 8.7 5 8.7-5m-17.4 4 8.7 5 8.7-5M3.3 7v4m17.4-4v4M12 12v4',
    aperture: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM14 8.54H2.62M16 12 10.32 2.15M14 15.46 19.7 5.61M10 15.46h11.38M8 12l5.68 9.85M10 8.54 4.3 18.39',
    audio: 'M2.5 10v4m3.8-7v10M10 3v18m4-13v8m3.7-11v14m3.8-9v4',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 2c5.4 5.2 5.4 14.8 0 20C6.6 16.8 6.6 7.2 12 2ZM2 12h20',
    file: 'M5 4q0-2 2-2h6l6 6v12q0 2-2 2H7q-2 0-2-2ZM13 2v6h6M8.5 12h7m-7 4h5',
    server: 'M5 3h14q2 0 2 2v3q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm0 11h14q2 0 2 2v3q0 2-2 2H5q-2 0-2-2v-3q0-2 2-2ZM7 6.5h.5M7 17.5h.5',
    layers: 'm12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',
    right: 'm9 6 6 6-6 6',
    expand: 'm6 5 6 5 6-5M6 13l6 5 6-5',
    left: 'm15 6-6 6 6 6',
    down: 'm6 9 6 6 6-6',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    up: 'M12 20V4m-6 6 6-6 6 6',
    external: 'M7 17 18 6M7 6h11v11',
    timeline: 'M3 3v18h18M7 5h6M10 10h10M7 15h9',
    kanban: 'M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2ZM8 8v7m4-7v4m4-4v8',
    antworten: 'M21 13a5 5 0 0 1-5 5H9l-5.7 3v-6a6 6 0 0 1-.3-2V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5ZM8 9h8m-8 4h5',
    agents: 'M12 7V3H9M6 7h12q2 0 2 2v9q0 2-2 2H6q-2 0-2-2V9q0-2 2-2ZM9 12v2m6-2v2M1.5 12v3m21-3v3',
    flag: 'M5 21V4m0 1c5-5 9 4 15-1v10c-6 5-10-4-15 1',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18m-13 5h3',
    check: 'm4 12 5 5 11-11',
    done: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM7.8 12.2l2.8 2.8 5.8-6',
    issue: 'M10.3 4a2 2 0 0 1 3.4 0L22 18a1.8 1.8 0 0 1-1.6 2.7H3.6A1.8 1.8 0 0 1 2 18ZM12 9v4.5m0 3.2v.1',
    pause: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM10 9v6m4-6v6',
    clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.7V12l3.6 2.2',
    review: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    block: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM5.7 5.7l12.6 12.6',
    activity: 'M2 12h4l3-9 5 18 3-9h5',
    moon: 'M20.7 14.3A9.2 9.2 0 0 1 9.7 3.2a9.1 9.1 0 1 0 11 11.1Z',
    sun: 'M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    system: 'M4 4h16q1.5 0 1.5 1.5v10Q21.5 17 20 17H4q-1.5 0-1.5-1.5v-10Q2.5 4 4 4ZM12 17v4m-4 0h8',
    filter: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    sort: 'M8 20V4L4 8m4-4 4 4m4-4v16l4-4m-4 4-4-4',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20a8 6 0 0 1 16 0',
    sub: 'M5 4v9q0 2 2 2h12m-5-5 5 5-5 5',
    empty: 'M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2.5 6 5 5M8 11h6',
    link: 'M10 13.5a4.5 4.5 0 0 1 0-6.4l3-3a4.8 4.8 0 0 1 6.8 6.8l-1.2 1.2M14 10.5a4.5 4.5 0 0 1 0 6.4l-3 3a4.8 4.8 0 0 1-6.8-6.8l1.2-1.2'
  };
  paths.rechner = paths.server;
  const icon = (name, size = 18) => `<svg class="icon i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });

  const VIEWS = {timeline: 'Timeline', kanban: 'Kanban', antworten: 'Antworten', agents: 'Agents', rechner: 'Rechner'};
  const STATUS = {
    fertig: ['Erledigt', 'done', 'done'], gelandet: ['Auf main', 'done', 'done'],
    pruefung: ['In Prüfung', 'review', 'review'], eingereiht: ['Eingereiht', 'review', 'clock'],
    arbeit: ['In Arbeit', 'doing', 'activity'], du: ['Bei dir', 'you', 'user'],
    niemand: ['Nicht zugewiesen', 'issue', 'issue'], gesperrt: ['Blockiert', 'issue', 'block'],
    geplant: ['Geplant', 'todo', 'calendar'], offen: ['Offen', 'todo', 'clock'],
    pausiert: ['Pausiert', 'todo', 'pause'], laeuft: ['Aktiv', 'doing', 'activity'],
    wartet: ['Wartet', 'todo', 'clock'], still: ['Still', 'you', 'moon'], ruht: ['Ruht', 'todo', 'moon']
  };
  const statusOf = s => STATUS[s] || [s || 'Offen', 'todo', 'clock'];
  const type = i => statusOf(i.status)[1];
  const done = i => type(i) === 'done';
  const issue = i => type(i) === 'issue';
  const summaryType = i => ['issue', 'you'].includes(type(i)) ? 'todo' : type(i);
  // Gleiche Reihenfolge für die Skala, die Projektzeilen und die Details zum nächsten Ziel.
  const buckets = {done:'Erledigt', doing:'In Arbeit', review:'In Prüfung', todo:'Offen', you:'Bei dir', issue:'Hindernisse'};
  const distribution = list => Object.keys(buckets).map(k => [k, count(list, i => type(i) === k)]);
  const bucketKey = k => k === 'todo' ? 'offen' : k;
  const active = a => a.lage === 'laeuft';
  const status = s => {
    const [name, key, glyph] = statusOf(s);
    return `<span class="status tone-${key}">${icon(glyph, 14)}${esc(name)}</span>`;
  };

  function readPrefs() {
    try { return JSON.parse(localStorage.getItem('brett-ui')) || {}; } catch { return {}; }
  }
  const prefs = readPrefs();
  const ui = {
    scope: 'alle', view: 'timeline', filter: '', focus: '',
    layout: prefs.layout === 'grid' ? 'grid' : 'list',
    branches: {...prefs.auf}, completed: prefs.erledigte === true,
    boardDone: Boolean(prefs.boardDone), narrow: Boolean(prefs.narrow),
    expanded: new Set(), sort: '', desc: false, projectFilter: '', revealDone: false
  };
  function save() {
    try {
      localStorage.setItem('brett-ui', JSON.stringify({
        auf: ui.branches, erledigte: ui.completed, layout: ui.layout,
        narrow: ui.narrow, boardDone: ui.boardDone
      }));
    } catch { /* Auch in privaten WebViews bedienbar. */ }
  }

  let data, repos, projects, items, goals, children, allLeaves, searchIndex;
  const childrenOf = i => children.get(i.id) || [];
  const parentOf = i => i.in ? items.get(i.in) : null;
  const projectOf = i => (parentOf(i) || i).projekt;
  const goalOf = i => goals.get((parentOf(i) || i).vor);
  const tasksUnder = list => list.flatMap(i => i.status ? [i] : childrenOf(i));
  const hasOpen = i => i.status ? !done(i) : childrenOf(i).some(k => !done(k));
  const scopeName = () => projects.get(ui.scope)?.name || repos.get(ui.scope)?.name || 'Alle Projekte';
  const projectName = id => projects.get(id)?.name || '';
  const route = (scope, view = ui.view, part = '') =>
    '#' + [scope, view, part].filter(Boolean).map(encodeURIComponent).join('/');
  const href = (scope, view, part) => esc(route(scope, view, part));
  const localLink = (view, part) => href(ui.scope, view, part);
  const taskLink = i => href(projectOf(i), 'timeline', '@' + i.id);
  const focusLink = (obj, view) => href(obj.projekt, view, '@' + obj.id);
  const hasTime = a => a.gruppe === 'heute';
  const byTime = (a, b) => (a.frist || '99').localeCompare(b.frist || '99', 'de', {numeric: true});

  // Unterpunkte sind eigene Aufgaben. Die Gruppe zählt nicht noch einmal zum Fortschritt.
  function index(d) {
    repos = new Map(d.repos.map(r => [r.id, r]));
    projects = new Map();
    items = new Map(d.items.map(i => [i.id, i]));
    goals = new Map(d.meilensteine.map(m => [m.id, m]));
    children = new Map();
    for (const i of d.items) {
      if (!i.in) continue;
      if (!children.has(i.in)) children.set(i.in, []);
      children.get(i.in).push(i);
    }
    allLeaves = d.items.filter(i => i.status);
    for (const repo of d.repos) for (const p of repo.projekte) {
      const match = o => o.projekt === p.id;
      const milestones = d.meilensteine.filter(match).sort((a, b) => (a.reihe ?? 9) - (b.reihe ?? 9));
      const top = d.items.filter(i => !i.in && match(i));
      const next = milestones.find(m => !done(m)) || milestones[0];
      const tasks = tasksUnder(top);
      const target = next ? tasksUnder(top.filter(i => i.vor === next.id)) : tasks;
      const agents = d.agents.filter(match), questions = d.fragen.filter(match);
      projects.set(p.id, {
        ...p, repo, milestones, next, top, tasks, target, agents, questions,
        finished: count(target, done), problems: tasks.filter(issue), glyph: projectGlyph(p.name)
      });
    }
    searchIndex = makeIndex();
  }

  function scoped() {
    const list = [...projects.values()].filter(p =>
      ui.scope === 'alle' || ui.scope === p.repo.id || ui.scope === p.id);
    const ids = new Set(list.map(p => p.id));
    return {
      list, ids, tasks: allLeaves.filter(i => ids.has(projectOf(i))),
      questions: data.fragen.filter(q => ids.has(q.projekt)),
      agents: data.agents.filter(a => ids.has(a.projekt))
    };
  }
  // Ein gemeinsamer Zeichensatz reicht auch für künftige Projekte ohne zusätzliche Felder.
  function projectGlyph(name) {
    const text = norm(name);
    if (/builder|cad|3d/.test(text)) return 'cube';
    if (/assembl|baugrupp/.test(text)) return 'assembly';
    if (/photo|foto|bild|image/.test(text)) return 'aperture';
    if (/sound|musik|music|audio/.test(text)) return 'audio';
    if (/pdf|dokument/.test(text)) return 'file';
    if (/rechner|server|betrieb/.test(text)) return 'server';
    if (/web|fernwork|online/.test(text)) return 'globe';
    if (/projekt|project/.test(text)) return 'grid';
    return 'layers';
  }
  const projectIcon = id => icon(projects.get(id)?.glyph || 'layers', 16);
  const tag = p => `<span class="tag" aria-hidden="true">${icon(p.glyph, 19)}</span>`;
  function t3(o, title) {
    if (!o?.tid) return esc(title);
    return `<a class="t3" href="t3-thread://v2/${esc(o.env || data.env)}/${esc(o.tid)}" title="In T3 öffnen">${esc(title)}${icon('external', 14)}</a>`;
  }
  const empty = (text, glyph = 'done', action = '') =>
    `<div class="empty">${icon(glyph, 26)}<span>${esc(text)}</span>${action}</div>`;

  // Navigation und Datenstand bleiben auch in langen Listen erreichbar.
  function navigation(s) {
    const current = id => ui.scope === id ? ' aria-current="page"' : '';
    const branches = data.repos.map(r => {
      const open = ui.branches[r.id] !== false;
      const nodes = r.projekte.map(p => {
        const info = projects.get(p.id);
        const n = info.questions.length, issues = info.problems.length;
        const qTitle = esc(label(n, 'offene Frage', 'offene Fragen') + ' · ' + p.name);
        const issueTitle = esc(label(issues, 'Hindernis', 'Hindernisse') + ' · ' + p.name);
        return `<div class="project-link">
          <a class="node project" href="${href(p.id)}"${current(p.id)}>${projectIcon(p.id)}<span>${esc(p.name)}</span></a>
          ${when(issues, `<a class="side-issue" href="${href(p.id,'kanban','issue')}" title="${issueTitle}" aria-label="${issueTitle}">${icon('issue',14)}</a>`)}
          ${when(n, `<a class="side-num" href="${href(p.id,'antworten')}" title="${qTitle}" aria-label="${qTitle}">${n}</a>`)}
        </div>`;
      }).join('');
      return `<section class="branch">
        <div class="repo">
          <a class="node" href="${href(r.id)}"${current(r.id)}>${icon('folder', 17)}${esc(r.name)}</a>
          <button type="button" class="icon-btn" data-branch="${esc(r.id)}" aria-expanded="${open}" aria-label="${esc(r.name)} ${open ? 'einklappen' : 'ausklappen'}">${icon('down', 15)}</button>
        </div><div class="projects"${open ? '' : ' hidden'}>${nodes}</div>
      </section>`;
    }).join('');
    $('baum').innerHTML = `<a class="node home" href="${href('alle','timeline')}"${ui.view === 'timeline' ? current('alle') : ''}>${icon('grid', 17)}Überblick</a>
      <div class="side-label">Projekte <span title="Offene Fragen je Projekt">${icon('antworten',14)}<span class="sr">Offene Fragen je Projekt</span></span></div>${branches}`;
    $('reiter').innerHTML = Object.entries(VIEWS).map(([v, name]) =>
      `<a class="tab" data-v="${v}" href="${localLink(v)}"${ui.view === v ? ' aria-current="page"' : ''}>
        ${icon(v)}${name}${when(v === 'antworten' && s.questions.length, `<span class="badge" id="n-antw">${s.questions.length}</span>`)}
      </a>`).join('');
    $('side-close').innerHTML = icon(mobile.matches ? 'close' : 'panel', 18);
    $('menue').innerHTML = icon(mobile.matches ? 'menu' : 'panel', 20);
  }

  function appearance() {
    const mode = document.documentElement.dataset.mode || 'system';
    const themes = [['sun', 'light', 'Hell'], ['moon', 'dark', 'Dunkel'], ['system', 'system', 'System']];
    $('appearance').innerHTML = themes.map(([glyph, key, name]) =>
      `<button type="button" data-theme="${key}" aria-pressed="${mode === key}" title="${name}">${icon(glyph, 16)}${name}</button>`).join('');
    const isDark = mode === 'system' ? dark.matches : mode === 'dark';
    const scheme = isDark ? 'dark' : 'light';
    // Beim Wechsel müssen Text und Hintergrund im selben Bild umspringen.
    if (page.dataset.scheme !== scheme) {
      page.classList.add('changing-scheme');
      page.dataset.scheme = scheme;
      requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('changing-scheme')));
    }
    document.querySelector('meta[name="theme-color"]').content = isDark ? '#0e0e0e' : '#fcfcfc';
  }

  let loadError = false, loading = false;
  function freshness() {
    if (!data) return;
    const updated = new Date(data.stand);
    const age = Math.max(0, Math.floor((Date.now() - updated) / 60000));
    const format = opts => updated.toLocaleString('de-DE', {timeZone: 'Europe/Berlin', ...opts});
    const time = format({hour:'2-digit', minute:'2-digit'});
    const day = format({day:'numeric', month:'long', year:'numeric'});
    const old = age > 40;
    const warning = loadError || !!data.pflege || old;
    const state = loadError ? 'Abruffehler' : data.pflege ? 'Pflege pausiert' : old ? 'Älterer Stand' : 'Stand';
    $('stand').className = 'fresh' + (warning ? ' warning' : '');
    $('stand').innerHTML = `${warning ? icon(loadError ? 'issue' : data.pflege ? 'pause' : 'clock', 16) : '<span class="pulse"></span>'}
      <span>${state}</span><span class="time">${warning ? '· ' : ''}${esc(time)}</span>${icon('down', 14)}`;
    $('stand').title = loadError ? 'Letzter Abruf fehlgeschlagen' : data.pflege || `${day}, ${time} Uhr`;
    $('sync-info').innerHTML = `<b>Stand vom ${esc(day)}, ${esc(time)} Uhr</b>
      ${when(loadError, '<p>Die Verbindung ist unterbrochen. Du siehst den zuletzt geladenen Stand.</p>')}
      <p>${esc(data.pflege || (old ? 'Seit über 40 Minuten liegt kein neuer Stand vor. Aufgaben und Fristen können veraltet sein.' :
       'Bei geöffneter Seite wird alle zwei Minuten geprüft, ob es einen neueren Stand gibt.'))}</p>
      ${when(data.pflege, '<p>Fristen und Aufgaben können veraltet sein.</p>')}
      <button type="button" class="text-btn" data-action="reload">${icon('refresh', 15)}Jetzt neu laden</button>`;
  }

  // Überblick: Jeder Wert führt zu den Einträgen, aus denen er berechnet wird.
  function ring(stats, n) {
    // Ein Strich pro Aufgabe. Bei sehr vielen Aufgaben bleibt die Skala auf kleinen Displays lesbar.
    const ticks = n ? n < 48 ? n * Math.ceil(48 / n) : Math.min(n, 160) : 60;
    let pos = 0, end = 0;
    const point = (angle, r) => `${(80 + r*Math.sin(angle)).toFixed(2)} ${(80 - r*Math.cos(angle)).toFixed(2)}`;
    const arcs = (n ? stats : [['todo', 1]]).map(([kind, value]) => {
      end += value;
      const last = Math.round(ticks * end / (n || 1));
      let lines = '';
      for (; pos < last; pos++) {
        const a = 2 * Math.PI * (pos + .5) / ticks;
        lines += `M${point(a, 61)}L${point(a, 77)}`;
      }
      return lines ? `<path class="ink-${kind}" d="${lines}"/>` : '';
    }).join('');
    return `<a class="ring" href="${localLink('kanban', 'all')}" aria-label="Alle ${n} Aufgaben ansehen">
      <svg viewBox="0 0 160 160" aria-hidden="true" fill="none" stroke-width="${Math.min(3.8, 262 / ticks)}" stroke-linecap="round">${arcs}</svg>
      <strong>${n}</strong><span>${n === 1 ? 'Aufgabe' : 'Aufgaben'}</span>
    </a>`;
  }
  function summary({tasks, agents, questions}) {
    const stats = distribution(tasks);
    const today = count(questions, hasTime);
    const unassigned = count(tasks, i => i.status === 'niemand');
    const blocked = count(tasks, i => i.status === 'gesperrt');
    const still = count(agents, a => a.lage === 'still');
    const working = count(agents, active);
    const row = (url, glyph, kind, title, detail, detailUrl) =>
      `<div class="signal tone-${kind}">
        <a href="${url}"><span class="signal-glyph">${icon(glyph, 17)}</span>${title}</a>
        <a class="signal-detail" href="${detailUrl || url}">${esc(detail)} ${icon('right', 15)}</a>
      </div>`;
    return `<div class="summary">
      <section class="panel totals" aria-label="Aufgaben nach Status">
        ${ring(stats, tasks.length)}
        <div class="legend">${stats.map(([kind, n]) => `<a data-slice="${kind}" href="${localLink('kanban', bucketKey(kind))}">
          <i class="ink-${kind}"></i><span>${buckets[kind]}</span><strong>${n}</strong>
        </a>`).join('')}</div>
      </section>
      <section class="panel signals" aria-label="Fragen, Hindernisse und Agents">
        ${row(localLink('antworten'), 'antworten', 'you', label(questions.length, 'offene Frage', 'offene Fragen'),
          today ? `${today} heute` : 'Alle ansehen', today ? localLink('antworten', 'heute') : '')}
        ${row(localLink('kanban', unassigned ? 'niemand' : 'issue'), 'issue', 'issue',
          unassigned ? `${unassigned} ohne Zuständigen` : label(blocked, 'Hindernis', 'Hindernisse'),
          unassigned && blocked ? `${blocked} blockiert` : 'Alle ansehen',
          localLink('kanban', unassigned && blocked ? 'gesperrt' : 'issue'))}
        ${row(localLink('agents', 'laeuft'), 'activity', 'doing', label(working, 'aktiver Agent', 'aktive Agents'),
          still ? `${still} still` : label(agents.length, 'Agent gesamt', 'Agents gesamt'), localLink('agents', still ? 'still' : ''))}
      </section>
    </div>`;
  }

  function progress(list, showCount = true) {
    const total = list.length;
    if (!total) return '<span class="muted">Keine Aufgaben</span>';
    const stats = distribution(list).filter(([,n]) => n);
    const finished = count(list,done);
    const value = pct(finished, total);
    const label = stats.map(([key,n]) => `${buckets[key]} ${n}`).join(' · ');
    const parts = stats.map(([key,n]) => `<i class="ink-${key}" style="flex:${n}"></i>`).join('');
    const marks = total <= 36 ? total * Math.ceil(19 / total) : 32;
    return `<span class="progress" title="${label}">
        <span class="progress-bar" style="--marks:${marks}" role="img" aria-label="${label}">${parts}</span>
        <span class="percent">${value} %</span>
      </span>${when(showCount, `<span class="progress-count">${finished} von ${total} erledigt</span>`)}`;
  }
  function nextName(p, goal = p.next) {
    if (!goal) return 'Ohne Meilenstein';
    const title = goal.titel || '';
    const str = title.startsWith(p.name + ' ') || title.startsWith(p.name + ':') ?
      title.slice(p.name.length).replace(/^:?\s*/, '') : title;
    if (/^\d+\.\d+/.test(str)) return 'Version ' + str;
    return str[0]?.toUpperCase() + str.slice(1) || title;
  }

  const projectFilters = {
    '': ['Alle Projekte', () => true],
    fragen: ['Mit offenen Fragen', p => p.questions.length],
    probleme: ['Mit Hindernissen', p => p.problems.length],
    aktiv: ['Mit aktiven Agents', p => p.agents.some(active)],
    ziel: ['Mit Meilenstein', p => p.next],
    ohne: ['Ohne Meilenstein', p => !p.next]
  };
  const sorts = {
    name: ['Projekt', p => p.name],
    goal: ['Nächster Meilenstein', p => nextName(p)],
    progress: ['Fortschritt', p => p.finished / (p.target.length || 1)],
    agents: ['Agents aktiv', p => count(p.agents, active)],
    questions: ['Fragen', p => p.questions.length]
  };
  function projectControls() {
    const choice = (layout, name) => `<button type="button" data-layout="${layout}" aria-label="${name}" title="${name}" aria-pressed="${ui.layout === layout}">${icon(layout, 16)}</button>`;
    return `<div class="control-row">
      <label class="picker${ui.projectFilter ? ' selected' : ''}">${icon('filter', 16)}
        <span>${ui.projectFilter ? projectFilters[ui.projectFilter][0] : 'Filter'}</span>
        <select id="project-filter" aria-label="Projekte filtern">${Object.entries(projectFilters).map(([key, [title]]) =>
          `<option value="${key}"${key === ui.projectFilter ? ' selected' : ''}>${title}</option>`).join('')}</select>
      </label>
      <label class="picker sort-mobile${ui.sort ? ' selected' : ''}">${icon('sort', 16)}
        <span>${ui.sort ? sorts[ui.sort][0] : 'Sortieren'}</span>
        <select id="project-sort" aria-label="Projekte sortieren"><option value="">Standard</option>${Object.entries(sorts).map(([key, [name]]) =>
          `<option value="${key}"${key === ui.sort ? ' selected' : ''}>${name}</option>`).join('')}</select>
      </label>
      <div class="seg" role="group" aria-label="Projektansicht">${choice('list', 'Listenansicht')}${choice('grid', 'Kartenansicht')}</div>
    </div>`;
  }

  function selections() {
    if (!ui.projectFilter && !ui.sort) return '';
    const clear = (action, name, title) =>
      `<button type="button" data-action="${action}" aria-label="${name} entfernen · ${title}">${title}${icon('close',14)}</button>`;
    return `<div class="selections">
      ${ui.projectFilter ? clear('reset-projects','Filter',projectFilters[ui.projectFilter][0]) : ''}
      ${ui.sort ? clear('reset-sort','Sortierung',sorts[ui.sort][0] + (ui.desc ? ' ↓' : ' ↑')) : ''}
    </div>`;
  }

  function projectRow(p) {
    const progressTarget = p.next ? `Ziel ${p.next.titel}` : 'Alle Aufgaben';
    const preview = 'preview-' + p.id;
    const open = ui.expanded.has(preview);
    const issues = p.problems.length;
    const activeCount = count(p.agents, active);
    const title = `${esc(p.name)} – Timeline öffnen`;
    return `<section class="project-line" data-project="${esc(p.id)}">
      <div class="project-row">
        <button type="button" class="fold" data-fold="${esc(preview)}" aria-expanded="${open}" aria-label="Offene Aufgaben von ${esc(p.name)}" title="Offene Aufgaben ${open ? 'ausblenden' : 'einblenden'}">${icon('right', 16)}</button>
        <a class="project-name" href="${href(p.id, 'timeline')}" aria-label="${title}">
          ${tag(p)}<span><b>${esc(p.name)}</b><small>${esc(p.repo.name)}</small></span>
        </a>
        <div class="milestone-name${p.next ? '' : ' none'}">
          <span>${icon('flag', 14)}${esc(nextName(p))}</span>
          ${when(p.next?.wann, `<small>${esc(p.next?.wann)}</small>`)}
        </div>
        ${ui.layout === 'list' && p.target.length
          ? `<button type="button" class="meter" id="meter-${esc(p.id)}" data-preview="${esc(preview)}" aria-expanded="${open}">
            <span class="sr">${esc(progressTarget)} · Offene Aufgaben </span>${progress(p.target)}</button>`
          : `<div class="meter"><span class="sr">${esc(progressTarget)} </span>${progress(p.target)}</div>`}
        <div class="row-agents"><a href="${href(p.id, 'agents')}" title="${activeCount} von ${p.agents.length} Agents aktiv" aria-label="${esc(p.name)}, ${p.agents.length} Agents, ${activeCount} aktiv">
          <span class="agent-count${activeCount ? ' working' : ''}">${icon('agents',16)}${activeCount}</span><span class="agent-total">/ ${p.agents.length}</span><span class="row-text">aktiv</span>
        </a></div>
        <div class="row-questions">
          <a href="${href(p.id, 'antworten')}" class="${p.questions.length ? 'has-questions' : ''}" aria-label="${esc(p.name)}, ${label(p.questions.length, 'offene Frage', 'offene Fragen')}">
            ${icon('antworten', 15)}${p.questions.length}<span class="row-text">${p.questions.length === 1 ? 'Frage' : 'Fragen'}</span>
          </a>
          ${when(issues, `<a class="row-alert" href="${href(p.id, 'kanban', 'issue')}" title="${label(issues,'Hindernis','Hindernisse')}" aria-label="${esc(p.name)}, ${label(issues,'Hindernis','Hindernisse')}">${icon('issue', 15)}${issues}</a>`)}
        </div>
        <span class="row-arrow">${icon('arrow', 16)}</span>
      </div>
      ${open ? `<div class="preview">${quickTasks(p)}</div>` : ''}
    </section>`;
  }

  function overview(s) {
    const shown = s.list.filter(projectFilters[ui.projectFilter][1]);
    shown.sort((a, b) => {
      if (!ui.sort) return Number(!a.next) - Number(!b.next);
      const get = sorts[ui.sort][1], x = get(a), y = get(b);
      return (ui.desc ? -1 : 1) * (typeof x === 'string' ? x.localeCompare(y, 'de') : x - y);
    });
    const hdr = Object.entries(sorts).map(([key, [title]]) => {
      const sorted = ui.sort === key;
      const direction = sorted ? (ui.desc ? 'absteigend' : 'aufsteigend') + ' sortiert' : '';
      return `<button type="button" data-sort="${key}" class="${sorted ? 'sorted' : ''}" title="Nach ${title} sortieren">${title}${when(direction, `<span class="sr">, ${direction}</span>`)}${icon(sorted ? 'up' : 'sort', 13)}</button>`;
    }).join('');
    const allOpen = shown.every(p => ui.expanded.has('preview-' + p.id));
    const toggleAll = allOpen ? 'Alle Projektzeilen schließen' : 'Alle Projektzeilen aufklappen';
    return `<div class="overview" data-layout-mode="${ui.layout}">
      <div class="heading">
        <h1 id="titel">${esc(repos.get(ui.scope)?.name || 'Projektübersicht')}</h1>
        <div class="date">${icon('calendar', 16)}${esc(new Date().toLocaleDateString('de-DE', {weekday:'long',day:'numeric',month:'long', timeZone:'Europe/Berlin'}))}</div>
      </div>
      ${summary(s)}
      <div class="subhead"><h2>Projekte <span class="num">${shown.length}</span></h2>${projectControls()}</div>
      ${selections()}
      ${shown.length ? `<div class="portfolio ${ui.layout}${ui.desc ? ' desc' : ''}"><div class="table-head">
        <button class="fold-all" type="button" id="fold-all" aria-expanded="${allOpen}" title="${toggleAll}" aria-label="${toggleAll}">${icon('expand',16)}</button>${hdr}</div>
        ${shown.map(projectRow).join('')}</div>` :
        empty('Kein Projekt passt zu diesem Filter.', 'empty', '<button type="button" class="text-btn" data-action="reset-projects">Alle Projekte zeigen</button>')}
    </div>`;
  }

  // Legende und Projektzeilen zeigen immer denselben Status, auch bei Tastaturbedienung.
  function compareStatus(view, kind) {
    view.dataset.highlight = kind;
    for (const row of view.querySelectorAll('.project-line')) {
      const {target,finished} = projects.get(row.dataset.project);
      if (!target.length) continue;
      const n = kind ? count(target, i => type(i) === kind) : finished;
      const text = kind === 'issue' ? label(n,'Hindernis','Hindernisse') :
        kind === 'review' ? `${n} in Prüfung` : kind === 'doing' ? `${n} in Arbeit` :
        kind === 'you' ? `${n} bei dir` : kind === 'todo' ? `${n} offen` : `${finished} von ${target.length} erledigt`;
      row.querySelector('.meter .progress-count').textContent = text;
      row.querySelector('.meter .percent').textContent = pct(n,target.length) + ' %';
    }
  }
  function wireLegend() {
    const view = $('inhalt').querySelector('.overview');
    if (!view) return;
    for (const link of view.querySelectorAll('[data-slice]')) {
      const focus = () => compareStatus(view,link.dataset.slice);
      const reset = () => compareStatus(view,'');
      link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') focus(); });
      link.addEventListener('pointerleave', reset);
      link.addEventListener('focus', focus);
      link.addEventListener('blur', reset);
    }
  }

  // Jede Erklärung ist eine native Aufklappfläche. Öffnen ändert weder Fokus noch Scrollposition.
  const expanded = key => `data-state="${esc(key)}"${ui.expanded.has(key) ? ' open' : ''}`;
  function disclosure(o, head, facts, actions = '', style = '') {
    const rows = facts.filter(([, value]) => value).map(([k, value]) => `<dt>${k}</dt><dd>${value}</dd>`).join('');
    return `<details data-id="${esc(o.id)}" class="entry ${style}" ${expanded(o.id)}>
      <summary class="card-head">${head}${icon('down', 16)}</summary>
      <div class="explanation">
        ${o.erklaerung ? `<p>${esc(o.erklaerung)}</p>` : ''}
        ${rows ? `<dl>${rows}</dl>` : ''}
        ${actions ? `<div class="entry-links">${actions}</div>` : ''}
      </div>
    </details>`;
  }
  function context(pid, text = '') {
    return `<span class="context">${projectIcon(pid)}${esc(projectName(pid))}${text ? ` · ${esc(text)}` : ''}</span>`;
  }
  function card(i, source = 'timeline') {
    const parent = parentOf(i), goal = goalOf(i), pid = projectOf(i);
    const owner = i.wer || parent?.wer;
    const thread = i.tid ? i : parent;
    const ctx = source === 'board' ? context(pid, goal ? nextName(projects.get(pid), goal) : 'Ohne Meilenstein') : '';
    const head = `<span class="entry-main">
      ${ctx}<span class="entry-title">${esc(i.titel)}</span>
      <span class="entry-meta">${status(i.status)}
        ${when(i.optional, '<span class="optional">Optional</span>')}
        ${when(owner && owner.toLowerCase() !== 'du', `<span class="by">${icon('agents', 14)}${esc(owner)}</span>`)}
      </span>
    </span>`;
    const actions = [
      thread?.tid ? t3(thread, i.tid ? 'In T3 öffnen' : 'Gruppe in T3 öffnen') : '',
      source === 'timeline' ? '' : `<a class="link" href="${taskLink(i)}">Zur Aufgabe ${icon('arrow', 15)}</a>`,
      i.status === 'du' ? `<a class="link" href="${href(pid, 'antworten')}">Fragen ansehen ${icon('arrow', 15)}</a>` : ''
    ].join('');
    return disclosure(i, head, [
      [i.wer ? 'Zuständig' : 'Gruppe', esc(owner)], ['Notiz', esc(i.notiz)],
      ['Teil von', esc(parent?.titel)], ['Ziel', goal ? esc([goal.titel, goal.wann].filter(Boolean).join(' · ')) : 'Ohne Meilenstein'],
      ['Projekt', esc(projectName(pid))]
    ], actions, 'task');
  }

  function quickTasks(p) {
    const open = p.target.filter(i => !done(i)).sort((a,b) => level(a) - level(b));
    const name = p.next ? `Bis ${p.next.titel}` : p.name;
    return `<div class="preview-head"><h3>${esc(name)} <span class="num">${open.length} offen</span></h3>
      <a class="link" href="${href(p.id, 'timeline')}">Ganze Timeline ${icon('arrow', 16)}</a></div>
      ${open.length ? `<div class="quick-list">${open.map(i => card(i, 'preview')).join('')}</div>` :
        `<p class="muted">${p.target.length ? 'Alle Aufgaben sind erledigt.' : 'Hier sind noch keine Aufgaben eingetragen.'}</p>`}`;
  }

  const level = i => (parentOf(i) || i).ebene ?? 1;
  const phaseKey = (p, m) => m?.id || 'later-' + p.id;
  const phaseName = (p, m) => m ? m.titel : p.milestones.length ? 'Später, ohne Termin' : 'Ohne Meilenstein';
  const jump = (p, m) => href(p.id, 'timeline', '~' + phaseKey(p, m));
  function toggleControl(id, text, checked) {
    return `<label class="switch"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}><i></i>${text}</label>`;
  }
  function group(g) {
    const kids = childrenOf(g), closed = kids.filter(done), open = kids.filter(i => !done(i));
    const head = `<span class="entry-main">
      <span class="entry-title">${icon('layers', 17)}${esc(g.titel)}</span>
      ${when(g.wer, `<span class="by">${icon('agents', 14)}${esc(g.wer)}</span>`)}
      <span class="group-progress">${progress(kids, false)}<span>${closed.length} von ${kids.length} erledigt</span></span>
    </span>`;
    return `<div class="group">
      ${disclosure(g, head, [['Zuständig', esc(g.wer)], ['Notiz', esc(g.notiz)], ['Ziel', esc(goalOf(g)?.titel)]],
        g.tid ? t3(g, 'Gruppe in T3 öffnen') : '', 'group-info')}
      ${open.map(i => card(i)).join('')}
      ${closed.length && (ui.completed || ui.revealDone) ? `<details class="closed-list" ${expanded('done-' + g.id)}>
        <summary>${icon('done', 16)}${closed.length} erledigt ${icon('down', 14)}</summary>
        ${closed.map(i => card(i)).join('')}
      </details>` : ''}
    </div>`;
  }

  function milestone(m, list) {
    const problems = count(list, issue);
    const head = `<span class="flag">${icon('flag',17)}${esc(m.titel)}</span>
      <span class="milestone-rule"></span>
      ${when(m.wann, `<span class="goal-date">${esc(m.wann)}</span>`)}`;
    return `<div class="goal">
      ${disclosure(m,head,[['Termin',esc(m.wann)],['Notiz',esc(m.notiz)],['Projekt',esc(projectName(m.projekt))]],'','goal-info')}
      <div class="goal-stats">${progress(list)}
        ${when(problems, `<a class="problem-link" href="${href(m.projekt, 'kanban','issue')}">${icon('issue',15)} ${label(problems, 'Hindernis', 'Hindernisse')}</a>`)}
      </div>
    </div>`;
  }

  function phase(p, m, idx) {
    const top = p.top.filter(i => m ? i.vor === m.id : !i.vor || !goals.has(i.vor));
    const tasks = tasksUnder(top);
    const shown = ui.completed || ui.revealDone ? top : top.filter(hasOpen);
    const stages = [...new Set(shown.map(level))].sort((a,b) => a - b);
    const firstPending = Math.min(...top.filter(hasOpen).map(level));
    const lanes = stages.map(n => {
      const row = shown.filter(i => level(i) === n).sort((a,b) => Number(!!a.status) - Number(!!b.status));
      const finished = !row.some(hasOpen);
      const now = !finished && idx === 0 && n === firstPending;
      const title = finished ? 'Erledigt' : !m ? (n === firstPending ? 'Ohne feste Reihenfolge' : 'Danach')
        : now ? 'Jetzt' : n === firstPending ? 'Als Nächstes' : 'Danach';
      const units = row.reduce((sum,i) => sum + (i.status ? 1 : 2), 0);
      return `<div class="lane${now ? ' now' : ''}${finished ? ' finished' : ''}">
        <div class="lane-label"><strong>${title}</strong>${when(row.length > 1, `<span>${row.length} parallel</span>`)}</div>
        <div class="lanes units-${Math.min(units,5)}">${row.map(i => i.status ? card(i) : group(i)).join('')}</div>
      </div>`;
    }).join('');
    if (!m && !top.length) return '';
    return `<section class="phase" data-phase="${esc(phaseKey(p,m))}">
      <div class="phase-title"><h2>${m ? 'Bis ' : ''}${esc(phaseName(p,m))}</h2>
      <span>${tasks.length - count(tasks, done)} offen</span></div>
      <div class="track">${lanes || `<p class="lane-empty">${tasks.length ? 'Alle Aufgaben erledigt.' : 'Noch keine Aufgaben eingetragen.'}</p>`}
        ${m ? milestone(m, tasks) : ''}
      </div>
    </section>`;
  }

  function heading(title, tools = '', subtitle = '') {
    const p = projects.get(ui.scope);
    const crumb = ui.scope === 'alle' ? '' :
      `<div class="crumb"><a href="${href('alle')}">${ui.view === 'timeline' ? 'Überblick' : 'Alle Projekte'}</a>${p ? `${icon('right',13)}<a href="${href(p.repo.id)}">${esc(p.repo.name)}</a>` : ''}
      ${ui.view !== 'timeline' ? `${icon('right',13)}<a href="${localLink('timeline')}">${esc(scopeName())}</a>` : ''}</div>`;
    return `${crumb}<div class="heading section-heading">
      <div><h1 id="titel">${esc(title)}</h1>${when(subtitle, `<p class="subtitle">${esc(subtitle)}</p>`)}</div>
      ${tools}
    </div>`;
  }
  function timeline(s) {
    const p = projects.get(ui.scope);
    if (!p) return overview(s);
    const parts = [...p.milestones];
    if (p.top.some(i => !i.vor || !goals.has(i.vor))) parts.push(null);
    const controls = toggleControl('t-erl','Erledigte zeigen',ui.completed || ui.revealDone);
    const agents = count(p.agents, active);
    const tools = `<div class="actions">
      <a href="${localLink('agents')}" aria-label="${p.agents.length} Agents, ${agents} aktiv">${icon('agents',16)}<span>${p.agents.length}<span class="long"> ${p.agents.length === 1 ? 'Agent' : 'Agents'} · ${agents} aktiv</span></span></a>
      ${when(p.questions.length, `<a href="${localLink('antworten')}" aria-label="${label(p.questions.length,'Frage','Fragen')}">${icon('antworten',16)}<span>${p.questions.length}<span class="long"> ${p.questions.length === 1 ? 'Frage' : 'Fragen'}</span></span></a>`)}
      ${when(p.problems.length, `<a class="problem-link" href="${localLink('kanban','issue')}" aria-label="${label(p.problems.length,'Hindernis','Hindernisse')}">${icon('issue',15)}<span>${p.problems.length}<span class="long"> ${p.problems.length === 1 ? 'Hindernis' : 'Hindernisse'}</span></span></a>`)}
    </div>`;
    const jumps = parts.length > 1 ? `<nav class="jumps" aria-label="Zu einem Meilenstein springen">${parts.map(m =>
      `<a href="${jump(p,m)}">${icon(m ? 'flag' : 'clock',15)}${esc(phaseName(p,m))}</a>`).join('')}</nav>` : '';
    const jumpMenu = parts.length > 1 ? `<label class="picker jump-mobile">${icon('flag',15)}Ziel wählen ${icon('down',14)}
      <select id="jump" aria-label="Zum Ziel springen"><option value="">Ziel wählen</option>
        ${parts.map(m => `<option value="${jump(p,m)}">${esc(phaseName(p,m))}</option>`).join('')}
      </select></label>` : '';
    return `<div class="timeline">
      ${heading(p.name,tools)}
      <div class="phase-nav">${jumps}${jumpMenu}${controls}</div>
      ${parts.map((m, n) => phase(p, m, n)).join('') || empty('Für dieses Projekt ist noch nichts geplant.', 'flag')}
    </div>`;
  }

  // Filter sind als Links adressierbar. Zurück führt wieder zur vorherigen Ansicht.
  function filters(choices, heading, selected = ui.filter) {
    return `<nav class="filters" aria-label="${esc(heading)}">${choices.map(([key, title, size]) =>
      `<a href="${localLink(ui.view, key)}"${selected === key ? ' aria-current="true"' : ''}>
        ${esc(title)}${size == null ? '' : `<span>${size}</span>`}</a>`).join('')}</nav>`;
  }
  const columns = {
    you:'Bei dir', issue:'Hindernisse', todo:'Offen', doing:'In Arbeit', review:'In Prüfung', done:'Erledigt'
  };
  function kanban({tasks}) {
    const byColumn = Object.keys(columns).map(k => [k, columns[k], tasks.filter(i => type(i) === k)]);
    const waiting = tasks.filter(i => summaryType(i) === 'todo');
    const chosen = ui.filter;
    const predicate = {
      niemand: i => i.status === 'niemand', gesperrt: i => i.status === 'gesperrt',
      todo: i => summaryType(i) === 'todo', offen: i => type(i) === 'todo'
    };
    const filtered = !!chosen && chosen !== 'all';
    const showClosed = ui.boardDone || chosen === 'all';
    const liveColumns = byColumn.filter(([k,, list]) => list.length && (k !== 'done' || showClosed));
    const links = [
      ['', 'Board'],
      ...byColumn.filter(([k, , l]) => l.length || bucketKey(k) === chosen || (k === 'issue' && ['niemand','gesperrt'].includes(chosen)))
        .map(([k, name, list]) => [bucketKey(k), name, list.length])
    ];
    if (chosen === 'todo') links.splice(1,0,['todo','Ausstehend',waiting.length]);
    const toggle = filtered ? '' : toggleControl('k-fertig','Erledigte zeigen', showClosed);
    const head = heading('Kanban', toggle, `${count(tasks, done)} von ${label(tasks.length, 'Aufgabe', 'Aufgaben')} erledigt`);
    const showIssues = ['issue', 'niemand', 'gesperrt'].includes(chosen);
    const controls = filters(links, 'Spalten wählen', showIssues ? 'issue' : filtered ? chosen : '');
    if (filtered) {
      const shown = tasks.filter(predicate[chosen] || (i => type(i) === chosen));
      const info = chosen === 'todo' ? '<p class="filter-note">Enthält offene, geplante und pausierte Aufgaben sowie Hindernisse und Aufgaben, die auf dich warten.</p>' : '';
      const issueFilters = showIssues
        ? filters([['issue','Alle Hindernisse'],['niemand','Nicht zugewiesen',count(tasks,predicate.niemand)],['gesperrt','Blockiert',count(tasks,predicate.gesperrt)]], 'Hindernisse') : '';
      return head + controls + issueFilters + info + (shown.length ?
        `<div class="cards">${shown.map(i => card(i,'board')).join('')}</div>` :
        empty('Keine Aufgaben mit diesem Status.', 'done', `<a class="link" href="${localLink('kanban')}">Zum Board</a>`));
    }
    const board = liveColumns.map(([k, name, list]) => `<section class="col tone-${k}" data-col="${k}" aria-label="${name}">
      <h2><i></i>${name}<span>${list.length}</span></h2>
      ${list.map(i => card(i,'board')).join('')}
    </section>`).join('');
    return head + controls + (board ?
      `<div class="board" data-columns="${liveColumns.length}" style="--cols:${liveColumns.length}" tabindex="0" role="region" aria-label="Kanban-Spalten">${board}</div>` :
      empty(tasks.length ? 'Alle Aufgaben sind erledigt.' : 'Hier gibt es noch keine Aufgaben.'));
  }

  const groups = {heute:'Für heute', schnell:'Kurz zu klären', entscheiden:'Entscheidungen', testen:'Ausprobieren'};
  const qGlyphs = {heute:'clock', schnell:'activity', entscheiden:'antworten', testen:'review'};
  function question(q) {
    const head = `<span class="entry-main">
      <span class="question-meta">${context(q.projekt)}
        ${when(q.frist, `<span class="deadline">${icon('clock', 14)}bis ${esc(q.frist)}</span>`)}
      </span>
      <span class="entry-title">${esc(q.text)}</span>
    </span>`;
    const actions = [
      q.tid ? t3(q, 'Antworten in T3') : '',
      `<a class="link" href="${href(q.projekt, 'timeline')}">Zum Projekt ${icon('arrow', 15)}</a>`
    ].join('');
    return disclosure(q, head, [['Wo', esc(q.wo)], ['Notiz', esc(q.notiz)]], actions, 'question');
  }
  function answers({questions, tasks}) {
    const mine = count(tasks, i => i.status === 'du');
    const action = mine ? `<a href="${localLink('kanban','you')}" class="link">${icon('kanban', 16)} ${label(mine,'Aufgabe','Aufgaben')} bei dir ${icon('right', 14)}</a>` : '';
    const head = heading('Antworten', action, label(questions.length,'offene Frage','offene Fragen'));
    const byGroup = Object.entries(groups).map(([key,title]) =>
      [key, title, questions.filter(q => q.gruppe === key).sort(byTime)]);
    const links = [['','Alle',questions.length], ...byGroup.filter(([, , qs]) => qs.length).map(([key,t,qs]) => [key,t,qs.length])];
    const sections = byGroup.filter(([key,,qs]) => (!ui.filter || key === ui.filter) && qs.length).map(([key,t,qs]) =>
      `<section class="answer-section"><h2>${icon(qGlyphs[key],18)}${t}<span class="num">${qs.length}</span></h2>
        <div class="question-list panel">${qs.map(question).join('')}</div>
      </section>`).join('');
    const note = data.pflege && questions.some(q => q.frist) && (!ui.filter || ui.filter === 'heute')
      ? `<p class="deadline-note">${icon('clock',15)}Während der Pflegepause können Fristen veraltet sein.</p>` : '';
    return head + (questions.length ? filters(links,'Fragen filtern') : '') + note +
      (sections ? `<div class="answers">${sections}</div>` : empty('Hier wartet gerade keine Frage auf dich.'));
  }

  const agentStates = {laeuft:'Aktiv', wartet:'Wartet', still:'Still', ruht:'Ruht', fertig:'Fertig'};
  function agentRow(a) {
    return `<div class="agent-row" data-id="${esc(a.id)}">
      <div class="agent-title">${icon('sub',16)}<div>${t3(a,a.titel)}${context(a.projekt)}</div></div>
      <div class="agent-task">${esc(a.tut)}${when(a.wartet, `<small>Wartet auf ${esc(a.wartet)}</small>`)}</div>
      <div class="agent-status">${status(a.lage)}<span title="Letzte Aktivität">${esc(a.zuletzt)}</span></div>
    </div>`;
  }
  function agents({agents: scopedAgents, ids}) {
    const nChiefs = count(scopedAgents,a => !a.chef), nSubs = scopedAgents.length - nChiefs;
    const sub = `${label(nChiefs,'Hauptagent','Hauptagents')} und ${label(nSubs, 'Subagent', 'Subagents')}`;
    const choices = [['','Alle',scopedAgents.length], ...Object.entries(agentStates)
      .map(([k,t]) => [k,t,count(scopedAgents,a => a.lage === k)]).filter(([k,,n]) => n || k === ui.filter)];
    const matches = a => ids.has(a.projekt) && (!ui.filter || a.lage === ui.filter);
    const sections = data.agents.filter(a => !a.chef).map(a => {
      const kids = scopedAgents.filter(k => k.chef === a.id && matches(k));
      const visible = matches(a);
      if (!visible && !kids.length) return '';
      const key = 'agent-' + a.id;
      const title = visible ? `<div class="chief-heading">${context(a.projekt)}<h2>${t3(a,a.titel)}</h2></div>` :
        `<div class="chief-heading"><span class="muted">Unter ${t3(a,a.titel)}</span></div>`;
      return `<section class="chief panel" data-id="${esc(a.id)}">
        <div class="chief-top">${title}
        ${visible ? `<div class="agent-task">${esc(a.tut)}${when(a.wartet, `<small>Wartet auf ${esc(a.wartet)}</small>`)}</div>
          <div class="agent-status">${status(a.lage)}<span title="Letzte Aktivität">${esc(a.zuletzt)}</span></div>` : ''}</div>
        ${kids.length ? `<details class="subagents" data-shut="${esc(key)}"${ui.expanded.has(key) ? '' : ' open'}>
          <summary>${icon('down',15)} ${label(kids.length,'Subagent','Subagents')} <span>${count(kids,active)} aktiv</span></summary>
          ${kids.map(agentRow).join('')}</details>` : ''}
      </section>`;
    }).join('');
    const collapse = scopedAgents.some(a => a.chef && matches(a)) ?
      '<button class="text-btn" type="button" data-action="collapse-agents"></button>' : '';
    return heading('Agents', collapse, sub) + filters(choices,'Agents nach Status') +
      (sections ? `<div class="agents">${sections}</div>` : empty('Hier gibt es keine passenden Agents.', 'agents'));
  }
  function agentControl() {
    const button = $('inhalt').querySelector('[data-action="collapse-agents"]');
    if (!button) return;
    const anyOpen = !!$('inhalt').querySelector('.subagents[open]');
    button.textContent = anyOpen ? 'Subagents einklappen' : 'Subagents ausklappen';
  }

  // Globale Suche. Nur die jeweiligen Treffer kommen ins DOM, auch aus geschlossenen Gruppen.
  function makeIndex() {
    const rows = [];
    function add(pid, kind, glyph, title, url, fields, state = '') {
      const p = projects.get(pid);
      const project = p?.name || '';
      const normalized = norm(title);
      const text = norm([title, kind, p?.repo.name, project, ...fields].join(' '));
      rows.push({pid, kind, glyph, title, url, normalized, project, text, state});
    }
    for (const p of projects.values()) {
      add(p.id,'Projekt','folder',p.name,href(p.id,'timeline'),[p.id]);
    }
    for (const i of data.items) {
      const g = parentOf(i);
      add(projectOf(i), i.status ? 'Aufgabe' : 'Gruppe', i.status ? 'kanban' : 'layers',
        i.titel, taskLink(i), [i.id, g?.titel, g?.wer, i.erklaerung, i.wer, i.notiz, goalOf(i)?.titel,
          i.status ? statusOf(i.status)[0] : ''], i.status);
    }
    for (const m of data.meilensteine) {
      add(m.projekt, 'Meilenstein', 'flag', m.titel, focusLink(m,'timeline'), [m.wann, m.erklaerung, m.notiz]);
    }
    for (const f of data.fragen) {
      add(f.projekt, 'Frage', 'antworten', f.text, focusLink(f,'antworten'), [f.wo, f.erklaerung, f.frist, f.notiz]);
    }
    for (const a of data.agents) {
      add(a.projekt, 'Agent', 'agents', a.titel, focusLink(a,'agents'), [a.tut, a.wartet, statusOf(a.lage)[0]], a.lage);
    }
    return rows;
  }
  const dialog = $('search-dialog'), search = $('suche');
  function highlight(title, terms) {
    const t = norm(title), marks = new Set();
    if (t.length !== title.length) return esc(title);
    for (const word of terms) {
      for (let at = t.indexOf(word); at >= 0; at = t.indexOf(word,at + word.length)) {
        for (let k=at; k<at+word.length; k++) marks.add(k);
      }
    }
    return Array.from(title, (letter,k) => (marks.has(k) && !marks.has(k-1) ? '<mark>' : '') +
      esc(letter) + (marks.has(k) && !marks.has(k+1) ? '</mark>' : '')).join('');
  }
  function searchResults() {
    const query = norm(search.value.trim());
    const words = query.split(/\s+/).filter(Boolean);
    const score = row => (row.normalized === query ? 12 : 0) +
      words.reduce((n,w) => n + (row.normalized.includes(w) ? 3 : 0),0) +
      (row.kind === 'Projekt' ? 2 : 0) - (done({status:row.state}) ? 1 : 0);
    const selected = words.length
      ? searchIndex.filter(row => words.every(k => row.text.includes(k))).sort((a,b) => score(b) - score(a))
      : searchIndex.filter(row => row.kind === 'Projekt');
    dialog.querySelector('[data-action="clear"]').hidden = !search.value;
    $('hits-count').textContent = words.length ? `${selected.length} Treffer · alle Projekte, auch Erledigtes` : 'Direkt zum Projekt';
    $('hits').innerHTML = selected.map(row =>
      `<a class="hit" href="${row.url}">
        ${icon(row.glyph,18)}
        <span class="hit-info"><span>${highlight(row.title || '',words)}</span>
        <small>${projectIcon(row.pid)}${esc(row.kind === 'Projekt' ? projects.get(row.pid).repo.name : row.project + ' · ' + row.kind)}
        ${when(row.state, `<span class="mobile-state"> · ${esc(statusOf(row.state)[0])}</span>`)}</small></span>
        ${row.state ? status(row.state) : icon('right',16)}
      </a>`).join('') || empty('Keine Treffer. Probiere einen kürzeren Suchbegriff.', 'empty');
    $('hits').scrollTop = 0;
  }
  function openSearch() {
    if (!data) return;
    closeDrawer();
    closeSync();
    searchResults();
    dialog.showModal();
    search.focus();
    search.select();
  }
  search.addEventListener('input', searchResults);
  dialog.addEventListener('click', e => {
    if (e.target.closest('.hit')) dialog.close();
    if (e.target === dialog) {
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    }
  });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); dialog.close(); return; }
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && e.target === search) {
      e.preventDefault();
      $('hits').querySelector('.hit')?.click();
    }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const entries = [search, ...$('hits').querySelectorAll('.hit')];
      const index = entries.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      entries[(index + entries.length) % entries.length]?.focus();
    }
  });

  // Navigation, direkte Links zu Karten und Tastaturbedienung.
  const page = document.documentElement;
  function closeSync() {
    $('sync-info').hidden = true;
    $('stand').setAttribute('aria-expanded','false');
  }
  function closeDrawer() {
    const wasOpen = page.classList.contains('drawer');
    page.classList.remove('drawer');
    $('menue').setAttribute('aria-expanded','false');
    $('main').inert = false;
    $('side').inert = mobile.matches;
    $('veil').hidden = true;
    if (wasOpen) $('menue').focus({preventScroll:true});
  }
  function setSide(open) {
    if (!mobile.matches) {
      ui.narrow = !open;
      page.classList.toggle('narrow', ui.narrow);
      save();
      (open ? $('side-close') : $('menue')).focus({preventScroll:true});
    } else if (open) {
      closeSync();
      page.classList.add('drawer');
      $('side').inert = false;
      $('menue').setAttribute('aria-expanded','true');
      $('main').inert = true;
      $('veil').hidden = false;
      $('side-close').focus({preventScroll:true});
    } else closeDrawer();
  }
  function readRoute() {
    let parts;
    try { parts = location.hash.slice(1).split('/').map(decodeURIComponent); } catch { parts = []; }
    const [scope, view, part=''] = parts;
    ui.scope = projects.has(scope) || repos.has(scope) ? scope : 'alle';
    ui.view = Object.hasOwn(VIEWS, view) ? view : 'timeline';
    ui.focus = /^[@~]/.test(part) ? part : '';
    const allowed = {kanban: ['all',...Object.keys(columns),'niemand','gesperrt','offen'],
      agents: Object.keys(agentStates), antworten: Object.keys(groups)};
    ui.filter = allowed[ui.view]?.includes(part) ? part : '';
    const p = projects.get(ui.scope);
    if (p) ui.branches[p.repo.id] = true;
    ui.revealDone = false;
    if (ui.focus.startsWith('@')) {
      const id = ui.focus.slice(1);
      const i = items.get(id);
      if (i || goals.has(id) || ui.view === 'antworten') ui.expanded.add(id);
      if (i && !hasOpen(i)) {
        ui.revealDone = true;
        if (i.in) ui.expanded.add('done-' + i.in);
      }
      const a = data.agents.find(agent => agent.id === id);
      if (a?.chef) ui.expanded.delete('agent-' + a.chef);
    }
  }

  function showDestination() {
    if (!ui.focus) return;
    const attr = ui.focus[0] === '@' ? 'id' : 'phase';
    const target = Array.from($('inhalt').querySelectorAll('[data-' + attr + ']'))
      .find(node => node.dataset[attr] === ui.focus.slice(1));
    if (!target) {
      $('inhalt').insertAdjacentHTML('afterbegin','<div class="notice">Dieser Eintrag ist hier nicht mehr verfügbar.</div>');
      return;
    }
    const handle = target.querySelector('summary, a') || target;
    if (attr === 'id') {
      target.classList.add('located');
      if (!handle.matches('summary,a')) handle.tabIndex = -1;
      handle.focus({preventScroll:true});
    }
    target.scrollIntoView({block:'start',behavior:'instant'});
  }

  // Rechner der Flotte: kommt ohne Modell alle 5 Minuten aus flotte/lastlage und den systemd-Timern (rechner.py).
  const fleetState = {frei:['Frei','done'], ausgelastet:['Ausgelastet','doing'], 'überlastet':['Überlastet','issue'],
    belegt:['Belegt','you'], 'keine Antwort':['Keine Antwort','issue'], 'ohne Daten':['Keine Live-Werte','todo']};
  function clock(iso) {
    const d = new Date(iso), now = new Date();
    const t = d.toLocaleTimeString('de-DE', {timeZone:'Europe/Berlin', hour:'2-digit', minute:'2-digit'});
    const day = x => x.toLocaleDateString('de-DE', {timeZone:'Europe/Berlin'});
    const tomorrow = new Date(now.getTime() + 864e5);
    return day(d) === day(now) ? t : day(d) === day(tomorrow) ? `morgen ${t}` :
      d.toLocaleDateString('de-DE', {timeZone:'Europe/Berlin', weekday:'short', day:'numeric', month:'numeric'}) + ' ' + t;
  }
  const minutes = m => m == null ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim();
  function job(e, mode) {
    const tags = [
      when(e.allein, '<span class="job-tag" title="Braucht den ganzen Rechner, nichts läuft daneben">allein</span>'),
      when(e.reserviert, '<span class="job-tag" title="Wartet bewusst auf ein ruhiges Zeitfenster">reserviert</span>'),
      when(e.prio === 'vorrang', '<span class="job-tag strong" title="Darf vor allen anderen Wartenden">Vorrang</span>'),
      when(e.prio === 'nachrang', '<span class="job-tag" title="Kommt erst, wenn sonst nichts wartet">Nachrang</span>'),
      when(e.platz && e.platz !== 'land', `<span class="job-tag">Platz ${esc(e.platz)}</span>`),
      when(e.platz === 'land', '<span class="job-tag">Landeplatz</span>')].join('');
    const time = mode === 'laeuft' ? (e.min != null ? `seit ${minutes(e.min)}` : '') : (e.min != null ? `wartet ${minutes(e.min)}` : '');
    return `<li class="job"><span class="job-art">${esc(e.art)}</span>
      <span class="job-main"><span class="job-name">${esc(e.name || e.label)}</span>
        ${when(e.bereich || tags, `<span class="job-sub">${esc(e.bereich)}${tags}</span>`)}</span>
      <span class="job-time">${esc(time)}</span></li>`;
  }
  function jobList(title, list, mode, more = 6, hint = '') {
    if (!list?.length) return '';
    const rows = list.map(e => job(e, mode));
    const ordered = mode === 'wartet' ? ' class="jobs ordered"' : ' class="jobs"';
    const key = 'fleet-' + title;
    return `<div class="fleet-block"><h3>${esc(title)} <span>${list.length}</span>${when(hint, `<small>${esc(hint)}</small>`)}</h3>
      <ol${ordered}>${rows.slice(0, more).join('')}</ol>
      ${when(rows.length > more, `<details class="more-jobs" data-keep="${esc(key)}"${ui.expanded.has(key) ? ' open' : ''}>
        <summary>${icon('down',15)} ${rows.length - more} weitere</summary><ol${ordered} start="${more + 1}">${rows.slice(more).join('')}</ol></details>`)}
    </div>`;
  }
  function meter(r) {
    if (r.auslastung == null) return '';
    const pct = Math.round(r.auslastung * 100), w = Math.min(100, pct / 2);
    const tone = (fleetState[r.zustand] || ['', 'todo'])[1];
    return `<div class="fleet-meter tone-${tone}" title="Last der letzten 5 Minuten: ${esc(r.load5)}">
      <div class="meter-line"><span>Auslastung</span><b>${pct} %</b></div>
      <div class="meter-track"><i style="width:${w}%"></i><em style="left:50%" aria-hidden="true"></em></div>
      <div class="meter-facts">${when(r.ram_frei != null, `<span>${esc(String(r.ram_frei).replace('.', ','))} GB RAM frei</span>`)}${when(r.platte_frei != null, `<span>${esc(r.platte_frei)} GB Platte frei</span>`)}</div>
    </div>`;
  }
  function machine(r) {
    const [stateName, tone] = fleetState[r.zustand] || [r.zustand || '–', 'todo'];
    const plan = r.plan?.length ? `<div class="fleet-block"><h3>Geplant <span>${r.plan.length}</span></h3><ul class="plan">${r.plan.map(t =>
      `<li><span class="plan-time">${esc(clock(t.wann))}</span><span>${esc(t.text)}${when(t.gestartet_von && t.gestartet_von !== r.id && t.wo === r.id, ' <small>· gestartet vom PC</small>')}</span></li>`).join('')}</ul></div>` : '';
    const idle = false;
    return `<section class="machine panel" data-id="m-${esc(r.id)}" style="--mc:var(--m-${esc(r.id)})">
      <div class="machine-head">
        <div><h2><i class="mdot"></i>${esc(r.name)}</h2><small>${esc(r.host)}</small></div>
        <span class="status tone-${tone}">${icon(tone === 'issue' ? 'issue' : tone === 'done' ? 'done' : tone === 'you' ? 'user' : 'activity', 14)}${esc(stateName)}</span>
      </div>
      <div class="specs">${r.specs.map(x => `<span>${esc(x)}</span>`).join('')}</div>
      <p class="machine-role">${esc(r.rolle)}</p>
      ${meter(r)}
      ${when(r.belegt, `<p class="machine-note">${icon('user',15)}${esc(r.belegt)}</p>`)}
      ${jobList('Wartet, in dieser Reihenfolge', r.wartet, 'wartet', 6)}
      ${jobList('Fernwork-Schlange', r.fwschlange, 'laeuft', 5, r.projects_frei ? `Projects-Plätze frei: ${r.projects_frei}` : '')}
      ${when(idle, '<p class="machine-idle">Gerade läuft hier nichts aus den Schlangen.</p>')}
    </section>`;
  }

  // Kalender: eine Spalte je Rechner in seiner Farbe. Fertig = gefüllt, läuft = gestrichelt bis jetzt+Schätzung,
  // geschätzt = schraffiert (Reihenfolge der Schlange mit typischer Dauer), Zeitplan = Rahmen (feste Timer).
  const HOUR = 52;
  const CAL_IDS = ['laptop', 'pc', 'oracle', 'oracle-fw', 'win'];
  const dayKey = d => d.toLocaleDateString('sv-SE', {timeZone:'Europe/Berlin'});
  const hm = d => d.toLocaleTimeString('de-DE', {timeZone:'Europe/Berlin', hour:'2-digit', minute:'2-digit'});
  function berlinMidnight(offset) {
    const key = dayKey(new Date(Date.now() + offset * 864e5));
    const [y, m, d] = key.split('-').map(Number);
    const noon = new Date(Date.UTC(y, m - 1, d, 12));
    const off = new Date(noon.toLocaleString('en-US', {timeZone:'Europe/Berlin'})) - new Date(noon.toLocaleString('en-US', {timeZone:'UTC'}));
    return new Date(Date.UTC(y, m - 1, d) - off);
  }
  const typName = {fertig:'Fertig', laeuft:'Läuft gerade', geschaetzt:'Wartet, geschätzt', geplant:'Fester Zeitplan'};
  function layout(evs) {
    evs.sort((a, b) => a.t0 - b.t0 || b.t1 - a.t1);
    let cluster = [], end = -1;
    const flush = () => {
      const lanes = [];
      cluster.forEach(e => {
        let i = lanes.findIndex(t => t <= e.t0);
        if (i < 0) { i = lanes.length; lanes.push(0); }
        lanes[i] = e.t1; e.lane = i;
      });
      cluster.forEach(e => { e.lanes = lanes.length; });
      cluster = [];
    };
    evs.forEach(e => { if (e.t0 >= end && cluster.length) flush(); cluster.push(e); end = Math.max(end, e.t1); });
    if (cluster.length) flush();
    return evs;
  }
  let calEvents = [];
  function calendar(f) {
    const offset = ui.calDay || 0;
    const d0 = berlinMidnight(offset), d1 = new Date(d0.getTime() + 864e5);
    const ms = f.maschinen.filter(r => CAL_IDS.includes(r.id));
    calEvents = [];
    const cols = ms.map(r => {
      const evs = layout((r.kalender || []).map(x => ({...x, a: new Date(x.s), b: new Date(x.e)}))
        .filter(x => x.b > d0 && x.a < d1)
        .map(x => ({...x, t0: Math.max(0, (x.a - d0) / 36e5), t1: Math.min(24, (x.b - d0) / 36e5), rid: r.id})));
      const html = evs.map(e => {
        const k = calEvents.push({...e, machine: r.name}) - 1;
        const top = e.t0 * HOUR, h = Math.max(3, (e.t1 - e.t0) * HOUR - 1);
        const w = 100 / e.lanes, l = e.lane * w;
        const text = h >= 34 ? `<b>${esc(e.name)}</b><span>${hm(e.a)}${e.typ === 'laeuft' ? ' – jetzt' : '–' + hm(e.b)}</span>` : h >= 17 ? `<b>${esc(e.name)}</b>` : '';
        return `<button type="button" class="ev ev-${e.typ}${e.rot ? ' ev-rot' : ''}${ui.calSel === k ? ' sel' : ''}" data-ev="${k}"
          style="top:${top.toFixed(1)}px;height:${h.toFixed(1)}px;left:calc(${l}% + 2px);width:calc(${w}% - 4px)"
          title="${esc(`${typName[e.typ]}${e.art ? ' · ' + e.art : ''} · ${e.name} · ${hm(e.a)}–${hm(e.b)}`)}">${text}</button>`;
      }).join('');
      const [st, tone] = fleetState[r.zustand] || ['–', 'todo'];
      const weight = Math.min(3, Math.max(1, Math.max(0, ...evs.map(e => e.lanes)) / 2.5));
      const nRun = r.laeuft.filter(e => e.label).length + (r.fwschlange?.length || 0);
      return {r, weight, head: `<div class="cal-col-head" style="--mc:var(--m-${esc(r.id)})"><span class="cal-name"><i class="mdot"></i>${esc(r.name)}</span>
          <small><span class="tone-${tone}" style="color:var(--tone)">${esc(st)}</span> · ${nRun} laufen · ${r.wartet.length} warten</small></div>`,
        body: `<div class="cal-col" style="--mc:var(--m-${esc(r.id)})">${html}</div>`};
    });
    const now = new Date(), nowY = (now - d0) / 36e5 * HOUR;
    const showNow = now >= d0 && now < d1;
    const hours = Array.from({length: 24}, (_, i) => `<div class="cal-hour" style="top:${i * HOUR}px"><span>${String(i).padStart(2, '0')}:00</span></div>`).join('');
    const title = d0.toLocaleDateString('de-DE', {timeZone:'Europe/Berlin', weekday:'long', day:'numeric', month:'long'});
    const rel = {'-1':'Gestern', 0:'Heute', 1:'Morgen'}[offset] || '';
    const sel = calEvents[ui.calSel];
    const detail = sel ? `<div class="cal-detail" style="--mc:var(--m-${esc(sel.rid)})"><i class="mdot"></i><b>${esc(sel.machine)}</b>
        <span>${esc(typName[sel.typ])}</span>${when(sel.art, `<span>${esc(sel.art)}</span>`)}<span class="cal-detail-name">${esc(sel.name)}</span>
        ${when(sel.bereich, `<span>${esc(sel.bereich)}</span>`)}<span>${hm(sel.a)}–${hm(sel.b)}${sel.typ === 'laeuft' ? ' (Ende geschätzt)' : sel.typ === 'geplant' && !sel.dauer_bekannt ? ' (Dauer unbekannt)' : ''}</span>
        ${when(sel.rot, '<span class="tone-issue" style="color:var(--tone)">endete rot</span>')}${when(sel.label && sel.label !== sel.name, `<code>${esc(sel.label)}</code>`)}
        <button type="button" class="icon-btn" data-cal="zu" aria-label="Details schließen">${icon('close', 15)}</button></div>`
      : '<div class="cal-detail empty-detail">Tipp: Klick auf einen Block zeigt, was genau dort läuft.</div>';
    return `<section class="cal panel">
      <div class="cal-bar">
        <button type="button" class="cal-today" data-cal="0"${offset === 0 ? ' aria-pressed="true"' : ''}>Heute</button>
        <button type="button" class="icon-btn" data-cal="-1" aria-label="Tag zurück"${offset <= -1 ? ' disabled' : ''}>${icon('left', 17)}</button>
        <button type="button" class="icon-btn" data-cal="+1" aria-label="Tag vor"${offset >= 1 ? ' disabled' : ''}>${icon('right', 17)}</button>
        <h2>${esc(title)}${when(rel && offset !== 0, ` <span>${rel}</span>`)}</h2>
        <div class="cal-legend"><span class="lg lg-fertig">fertig</span><span class="lg lg-laeuft">läuft</span><span class="lg lg-geschaetzt">wartet (geschätzt)</span><span class="lg lg-geplant">fester Zeitplan</span></div>
      </div>
      ${detail}
      <div class="cal-scroll" id="cal-scroll">
        <div class="cal-grid" style="--cols:${cols.length};--tpl:${cols.map(c => `minmax(${Math.round(150 * c.weight)}px,${c.weight.toFixed(2)}fr)`).join(' ')};--minw:${Math.round(cols.reduce((n, c) => n + 150 * c.weight, 0))}px">
          <div class="cal-corner"></div>${cols.map(c => c.head).join('')}
          <div class="cal-times" style="height:${24 * HOUR}px">${hours}</div>
          <div class="cal-cols" style="height:${24 * HOUR}px">${hours.replace(/<span>.*?<\/span>/g, '')}${cols.map(c => c.body).join('')}
            ${when(showNow, `<div class="cal-now" style="top:${nowY.toFixed(1)}px"><span>${hm(now)}</span></div>`)}</div>
        </div>
      </div>
    </section>`;
  }
  function fleetAfter() {
    const sc = $('cal-scroll');
    if (!sc) return;
    if (ui.calScroll != null && ui.calKeep === (ui.calDay || 0)) sc.scrollTop = ui.calScroll;
    else {
      const d0 = berlinMidnight(ui.calDay || 0), h = (Date.now() - d0) / 36e5;
      sc.scrollTop = Math.max(0, ((ui.calDay || 0) === 0 ? h - 2.5 : 6) * HOUR);
    }
    ui.calKeep = ui.calDay || 0;
    sc.addEventListener('scroll', () => { ui.calScroll = sc.scrollTop; }, {passive:true});
  }
  $('inhalt').addEventListener('click', e => {
    const ev = e.target.closest('[data-ev]'), c = e.target.closest('[data-cal]');
    if (!ev && !c) return;
    if (ev) ui.calSel = ui.calSel === +ev.dataset.ev ? null : +ev.dataset.ev;
    else if (c.dataset.cal === 'zu') ui.calSel = null;
    else {
      ui.calDay = c.dataset.cal === '0' ? 0 : Math.max(-1, Math.min(1, (ui.calDay || 0) + +c.dataset.cal));
      ui.calSel = null; ui.calScroll = null;
    }
    renderBody();
  });
  function fleet() {
    const f = data.rechner;
    if (!f) return heading('Rechner') + empty('Für die Rechner liegt noch kein Stand vor.', 'rechner');
    const age = Math.max(0, Math.floor((Date.now() - new Date(f.stand)) / 60000));
    const at = new Date(f.stand).toLocaleTimeString('de-DE', {timeZone:'Europe/Berlin', hour:'2-digit', minute:'2-digit'});
    const ms = f.maschinen;
    const running = ms.reduce((n, r) => n + r.laeuft.length + (r.fwschlange?.length || 0), 0);
    const waiting = ms.reduce((n, r) => n + r.wartet.length, 0);
    const sub = `Stand ${at}${age > 20 ? ` (vor ${minutes(age)})` : ''} · ${label(running, 'Lauf aktiv', 'Läufe aktiv')} · ${waiting} warten · für alle Projekte`;
    const lz = f.landezug;
    const lane = lz ? `<div class="fleet-lane panel">${icon('layers',18)}<div><b>Landezug:</b> ${label(lz.wartend ?? 0, 'Änderung wartet', 'Änderungen warten')} darauf, auf main übernommen zu werden.
      ${when(lz.spitze, ` Gerade an der Reihe: <span class="mono">${esc(lz.spitze)}</span>${when(lz.seit != null, ` (seit ${minutes(lz.seit)})`)}.`)}
      <small>Jede Änderung wird vor dem Landen auf Oracle neu geprüft, immer eine nach der anderen.</small></div></div>` : '';
    const name = Object.fromEntries(ms.map(r => [r.id, r.name]));
    const all = ms.flatMap(r => (r.plan || []).map(t => ({...t, wo: r.id}))).sort((a, b) => a.wann.localeCompare(b.wann));
    const agenda = all.length ? `<section class="agenda panel"><h2>${icon('calendar',17)} Zeitplan der nächsten 36 Stunden</h2><ul>${all.map(t =>
      `<li><span class="plan-time">${esc(clock(t.wann))}</span><span class="agenda-where">${esc(name[t.wo] || t.wo)}</span><span>${esc(t.text)}</span></li>`).join('')}</ul>
      <small>Feste Zeiten aus den Timern auf Laptop und PC. Alles andere läuft der Reihe nach, sobald ein Platz frei ist.</small></section>` : '';
    const quiet = ms.flatMap(r => r.wartet.filter(e => e.reserviert).map(e => ({...e, m: r.name})));
    const quietNote = quiet.length ? `<p class="fleet-quiet">${icon('moon',15)}<span><b>Warten auf ein ruhiges Fenster</b> (im Kalender ohne Zeit): ${quiet.map(e => `${esc(e.name)} <small>(${esc(e.m)})</small>`).join(' · ')}</span></p>` : '';
    return heading('Rechner', '', sub) + calendar(f) + quietNote + lane + '<h2 class="fleet-sub">Die Rechner</h2>' + `<div class="fleet">${ms.map(machine).join('')}</div>`;
  }
  const renderers = {timeline, kanban, antworten: answers, agents, rechner: fleet};
  function boardPosition() {
    const board = $('inhalt').querySelector('.board');
    if (!board) return null;
    return {
      x: board.scrollLeft,
      columns: Object.fromEntries([...board.querySelectorAll('.col')].map(c => [c.dataset.col, c.scrollTop]))
    };
  }
  function renderBody(s = scoped(), position = boardPosition()) {
    $('inhalt').innerHTML = renderers[ui.view](s);
    wireLegend();
    agentControl();
    if (ui.view === 'rechner') fleetAfter();
    const next = $('inhalt').querySelector('.board');
    if (next && position) {
      next.scrollLeft = position.x;
      next.querySelectorAll('.col').forEach(c => { c.scrollTop = position.columns[c.dataset.col] || 0; });
    }
  }
  function draw(position) {
    const s = scoped();
    navigation(s);
    freshness();
    renderBody(s, position);
    document.title = [ui.view === 'timeline' ? '' : VIEWS[ui.view],
      ui.scope === 'alle' ? 'Überblick' : scopeName(), 'Progress'].filter(Boolean).join(' · ');
  }
  // Zurück aus einer Aufgabe führt zur bisherigen Zeile und Spalte.
  const positions = new Map();
  let lastRoute = '';
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function navigate() {
    if (!data) return;
    closeDrawer();
    closeSync();
    if (dialog.open) dialog.close();
    if (lastRoute && !ui.focus) positions.set(lastRoute, {y:window.scrollY, board:boardPosition()});
    readRoute();
    const nextRoute = route(ui.scope,ui.view,ui.focus || ui.filter);
    const restore = lastRoute === nextRoute ? null : positions.get(nextRoute);
    lastRoute = nextRoute;
    draw(restore?.board || null);
    window.scrollTo({top:restore?.y || 0,behavior:'instant'});
    if (ui.focus) showDestination();
    else $('inhalt').focus({preventScroll:true});
  }
  function redrawControl(control) {
    const name = ['data-fold','data-sort','data-layout','id'].find(k => control.hasAttribute(k));
    const key = name && control.getAttribute(name);
    const y = window.scrollY;
    renderBody();
    if (key) {
      const match = [...$('inhalt').querySelectorAll('[' + name + ']')].find(el => el.getAttribute(name) === key);
      match?.focus({preventScroll:true});
    }
    window.scrollTo({top:y,behavior:'instant'});
  }
  function expand(key, on) { if (on) ui.expanded.add(key); else ui.expanded.delete(key); }
  $('inhalt').addEventListener('toggle', e => {
    const el = e.target;
    if (!el.matches('details') || !el.isConnected) return;
    if (el.dataset.state) expand(el.dataset.state, el.open);
    if (el.dataset.shut) { expand(el.dataset.shut, !el.open); agentControl(); }
    if (el.dataset.keep) expand(el.dataset.keep, el.open);
  },true);
  function setSort(key, toggle = false) {
    if (toggle && key === ui.sort) {
      const initial = ['agents','questions','progress'].includes(key);
      if (ui.desc !== initial) {ui.sort = '';ui.desc = false;return;}
      ui.desc = !ui.desc;
    } else ui.desc = ['agents','questions','progress'].includes(key);
    ui.sort = key;
  }

  document.addEventListener('click', e => {
    const target = e.target;
    if (!target.closest('#sync-info,#stand')) closeSync();
    if (target.closest('.skip')) {
      e.preventDefault();
      $('inhalt').focus();
      return;
    }
    const a = target.closest('a[href^="#"]');
    if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      if (a.hash === location.hash) { e.preventDefault(); navigate(); }
      else closeDrawer();
      return;
    }
    const b = target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (b.id === 'stand') {
      $('sync-info').hidden = !$('sync-info').hidden;
      b.setAttribute('aria-expanded', String(!$('sync-info').hidden));
    } else if (b.id === 'refresh' || d.action === 'reload') {
      closeSync();
      load(true);
    } else if (b.id === 'menue') setSide(true);
    else if (b.id === 'side-close') setSide(false);
    else if (b.id === 'search-btn' || d.action === 'search') openSearch();
    else if (d.action === 'dismiss') dialog.close();
    else if (d.action === 'collapse-agents') {
      const open = !$('inhalt').querySelector('.subagents[open]');
      $('inhalt').querySelectorAll('.subagents').forEach(el => { el.open = open; });
      agentControl();
    } else if (d.action === 'up') {
      window.scrollTo({top:0, behavior:'instant'});
      $('inhalt').focus({preventScroll:true});
    } else if (d.action === 'clear') {
      search.value = ''; searchResults(); search.focus();
    } else if (d.theme) {
      page.dataset.mode = d.theme;
      try { localStorage.setItem('progress-theme',d.theme); } catch {}
      appearance();
      $('appearance').querySelector('[data-theme="' + d.theme + '"]').focus({preventScroll:true});
    } else if (d.branch) {
      const open = ui.branches[d.branch] === false;
      ui.branches[d.branch] = open;
      save();
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', repos.get(d.branch).name + (open ? ' einklappen' : ' ausklappen'));
      b.closest('.branch').querySelector('.projects').hidden = !open;
    } else if (b.id === 'fold-all') {
      const open = b.getAttribute('aria-expanded') !== 'true';
      $('inhalt').querySelectorAll('[data-fold]').forEach(node => expand(node.dataset.fold, open));
      redrawControl(b);
    } else if (d.layout || d.sort || d.fold || d.preview || d.action === 'reset-projects' || d.action === 'reset-sort') {
      if (d.layout) { ui.layout = d.layout; save(); }
      if (d.sort) setSort(d.sort,true);
      const key = d.fold || d.preview;
      if (key) expand(key,!ui.expanded.has(key));
      if (d.action === 'reset-projects') ui.projectFilter = '';
      if (d.action === 'reset-sort') setSort('');
      redrawControl(b);
      if (d.action === 'reset-projects') $('project-filter').focus({preventScroll:true});
      if (d.action === 'reset-sort') $('project-sort').focus({preventScroll:true});
    }
  });
  $('veil').addEventListener('click', closeDrawer);
  $('inhalt').addEventListener('change', e => {
    const el = e.target;
    switch (el.id) {
      case 'jump':
        if (el.value) {
          if (el.value === location.hash) showDestination();
          else location.hash = el.value;
          el.value = '';
        }
        return;
      case 'project-sort': setSort(el.value); break;
      case 'project-filter': ui.projectFilter = el.value; break;
      case 't-erl':
        ui.completed = el.checked;
        ui.revealDone = false;
        save(); break;
      case 'k-fertig':
        ui.boardDone = el.checked;
        save();
        if (ui.filter === 'all') {
          ui.filter = '';
          lastRoute = route(ui.scope,ui.view);
          history.replaceState(null, '', route(ui.scope,ui.view));
        }
        break;
      default: return;
    }
    redrawControl(el);
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing) return;
    if (e.key === 'Escape') {
      if (!$('sync-info').hidden) {closeSync();$('stand').focus();}
      else if (!dialog.open) closeDrawer();
    }
    if (dialog.open) return;
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input:not([type=checkbox]),textarea,[contenteditable]')) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch();
    }
    if (e.key === 'Tab' && page.classList.contains('drawer')) {
      const focusable = [...$('side').querySelectorAll('button,a')].filter(el => el.getClientRects().length);
      if (e.shiftKey && e.target === focusable[0]) { e.preventDefault(); focusable.at(-1)?.focus(); }
      if (!e.shiftKey && e.target === focusable.at(-1)) { e.preventDefault(); focusable[0]?.focus(); }
    }
  });
  window.addEventListener('hashchange', navigate);
  const topButton = document.querySelector('.back-top');
  window.addEventListener('scroll', () => { topButton.hidden = window.scrollY < window.innerHeight * .85; }, {passive:true});
  mobile.addEventListener('change', () => { closeDrawer(); if (data) navigation(scoped()); });
  dark.addEventListener('change', appearance);

  // Bestehende Daten bleiben bei einem Netzfehler lesbar. Ein neuer Stand unterbricht kein Tippen.
  let lastPayload = '';
  async function load(manual = false) {
    if (loading) return;
    loading = true;
    $('refresh').setAttribute('aria-busy','true');
    try {
      let next = window.__BRETT;
      if (!next) {
        const response = await fetch('brett.json?t=' + Date.now(), {cache:'no-store', signal:AbortSignal.timeout(20000)});
        if (!response.ok) throw new Error('HTTP ' + response.status);
        next = await response.json();
      }
      if (!next.stand || !['repos','items','fragen','agents','meilensteine'].every(k => Array.isArray(next[k]))) {
        throw new Error('Daten unvollständig');
      }
      loadError = false;
      const payload = JSON.stringify(next);
      if (payload !== lastPayload) {
        const first = !data;
        const previous = data;
        const activeEl = document.activeElement;
        const previousEntry = activeEl.closest('[data-id]')?.dataset.id;
        const previousOffset = activeEl.getBoundingClientRect().top;
        try {
          data = next;
          index(next);
          if (first) navigate();
          else {
            if (!repos.has(ui.scope) && !projects.has(ui.scope)) ui.scope = 'alle';
            draw();
            if (dialog.open) searchResults();
            if (previousEntry && !dialog.open) {
              const entry = [...$('inhalt').querySelectorAll('[data-id]')].find(el => el.dataset.id === previousEntry);
              const restored = entry?.querySelector(activeEl.tagName);
              if (restored) {
                restored.focus({preventScroll:true});
                window.scrollBy(0,restored.getBoundingClientRect().top - previousOffset);
              }
            }
          }
        } catch (error) {
          data = previous;
          if (previous) index(previous);
          throw error;
        }
        lastPayload = payload;
      }
      if (manual) $('message').textContent = 'Daten geladen.';
    } catch (e) {
      loadError = true;
      $('message').textContent = 'Abruf fehlgeschlagen.';
      if (!data) {
        $('inhalt').innerHTML = empty('Projekte konnten nicht geladen werden.','issue',
          '<button type="button" class="text-btn" data-action="reload">Erneut versuchen</button>');
        $('stand').textContent = 'Nicht verbunden';
      }
      if (window.__BRETT) console.error(e);
    } finally {
      loading = false;
      $('refresh').removeAttribute('aria-busy');
      freshness();
    }
  }
  page.classList.toggle('narrow', ui.narrow);
  appearance();
  closeDrawer();
  load();
  if (!window.__BRETT) {
    setInterval(() => { if (!document.hidden) load(); }, 120000);
    setInterval(freshness, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
    window.addEventListener('online', () => load());
  }
})();
