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
    unklar: ['Stand unbestätigt','todo','clock'], unbekannt: ['Unbekannt','todo','clock'],
    fertig: ['Erledigt', 'done', 'done'], gelandet: ['Auf main', 'done', 'done'],
    pruefung: ['In Prüfung', 'review', 'review'], eingereiht: ['Eingereiht', 'review', 'clock'],
    arbeit: ['In Arbeit', 'doing', 'activity'], du: ['Bei dir', 'you', 'user'],
    niemand: ['Nicht zugewiesen', 'issue', 'issue'], gesperrt: ['Blockiert', 'issue', 'block'],
    geplant: ['Geplant', 'todo', 'calendar'], offen: ['Offen', 'todo', 'clock'],
    pausiert: ['Pausiert', 'todo', 'pause'], laeuft: ['Aktiv', 'doing', 'activity'],
    wartet: ['Wartet', 'todo', 'clock'], still: ['Still', 'you', 'moon'], ruht: ['Ruht', 'todo', 'moon']
  };
  const statusOf = s => STATUS[s] || [s || 'Offen', 'todo', 'clock'];
  const taskStatus = i => i.unsicher && !['fertig','gelandet'].includes(i.status) ? 'unklar' : i.status;
  const type = i => statusOf(taskStatus(i))[1];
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

  let data, repos, projects, items, goals, children, searchIndex;
  const childrenOf = i => children.get(i.id) || [];
  const parentOf = i => i.in ? items.get(i.in) : null;
  const projectOf = i => (parentOf(i) || i).projekt;
  const goalOf = i => goals.get((parentOf(i) || i).vor);
  const tasksUnder = list => list.flatMap(i => i.status ? [i] : childrenOf(i));
  const current = i => i.sicht === 'ziel' || i.sicht === 'neben';
  const ask = q => q.sicht === 'frage';
  const ageOf = iso => !iso || !Number.isFinite(Date.parse(iso)) ? Infinity : Math.max(0, (Date.now() - Date.parse(iso)) / 60000);
  const recentOrder = (a,b) => (Date.parse(b.belegt) || 0) - (Date.parse(a.belegt) || 0);
  const priority = i => i.unsicher ? 3 : issue(i) ? 0 : i.status === 'du' ? 1 : ['arbeit','eingereiht','pruefung'].includes(i.status) ? 2 : 4;
  const byPriority = (a,b) => priority(a) - priority(b) || (a.ebene || 1) - (b.ebene || 1);
  // Dieselbe Zielliste speist den Balken, die Vorschau und die Timeline.
  const partOf = (i,m) => {
    if (!m || m.abgeloest || goalOf(i)?.id !== m.id) return false;
    if (Object.hasOwn(i,'zielbezug') && i.zielbezug !== m.id) return false;
    const owner = parentOf(i) || i;
    if (i.optional || owner.optional || i.bereich || owner.bereich) return false;
    return (i.sicht === 'ziel' && !m.erreicht) || i.sicht === 'erledigt';
  };
  const asideNames = {neben:'Parallel', spaeter:'Später', klaeren:'Stand unbestätigt', archiv:'Frühere Ergebnisse'};
  const asideOf = i => partOf(i,goalOf(i)) ? '' : done(i) ? 'archiv' : i.sicht === 'ziel' ? 'klaeren' : i.sicht;
  const hasOpen = i => i.status ? !done(i) : childrenOf(i).some(k => partOf(k,goalOf(i)) && !done(k));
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
    for (const repo of d.repos) for (const p of repo.projekte) {
      const match = o => o.projekt === p.id;
      const milestones = d.meilensteine.filter(match).sort((a, b) => (a.reihe ?? 9) - (b.reihe ?? 9));
      const top = d.items.filter(i => !i.in && match(i));
      const next = milestones.find(m => !m.erreicht) || milestones.at(-1);
      const tasks = tasksUnder(top);
      const target = tasks.filter(i => partOf(i,next));
      const extra = Object.fromEntries(Object.keys(asideNames).map(key =>
        [key, tasks.filter(i => asideOf(i) === key).sort(recentOrder)]));
      const agents = d.agents.filter(match), questions = d.fragen.filter(q => match(q) && ask(q));
      projects.set(p.id, {
        ...p, repo, milestones, next, top, tasks, target, extra, agents, questions,
        finished: count(target, done), problems: target.filter(issue), glyph: projectGlyph(p.name)
      });
    }
    searchIndex = makeIndex();
  }

  function scoped() {
    const list = [...projects.values()].filter(p =>
      ui.scope === 'alle' || ui.scope === p.repo.id || ui.scope === p.id);
    const ids = new Set(list.map(p => p.id));
    return {
      list, ids, tasks: list.flatMap(p => p.target),
      questions: data.fragen.filter(q => ids.has(q.projekt) && ask(q)),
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
  // A tab can outlive a publication outage. Degrade the displayed snapshot
  // locally as well, even if all later fetches fail or return the same data.
  function staleStates(d) {
    const old = ageOf(d.stand) > 15;
    let changed = false;
    for (const a of d.agents) {
      const feed = d.sync?.[a.ort === 'PC' ? 'pc' : 'laptop'];
      if ((old || feed?.fehler || ageOf(feed?.stand || d.stand) > 15) && ['laeuft','wartet'].includes(a.lage)) {
        a.lage = 'unbekannt';
        a.wartet = '';
        changed = true;
      }
    }
    for (const q of d.fragen) {
      if (ask(q) && (ageOf(q.belegt) > 72 * 60 || (q.ablauf && Date.parse(q.ablauf) <= Date.now()))) {
        q.sicht = 'alt';
        changed = true;
      }
    }
    for (const i of d.items) {
      if (current(i) && !i.unsicher && (ageOf(i.belegt) > 48 * 60 ||
        (i.status==='du' && i.frage && !d.fragen.some(q=>q.id===i.frage && ask(q))))) {
        i.unsicher = true;
        if (i.sicht === 'neben') i.sicht = 'klaeren';
        changed = true;
      }
    }
    for (const m of d.meilensteine) {
      if (!m.erreicht && !m.unsicher && ageOf(m.belegt) > 48 * 60) {
        m.unsicher = true;
        changed = true;
      }
    }
    return changed;
  }
  function ageDisplay() {
    if (data && staleStates(data)) {
      index(data);
      draw();
      if (dialog.open) searchResults();
    } else freshness();
  }
  function warnings() {
    const sync = data.sync || {}, info = sync.inhalt || {};
    const list = [];
    if (loadError) list.push('Verbindung unterbrochen. Der letzte geladene Stand bleibt sichtbar.');
    if (data.pflege) list.push(data.pflege);
    if (ageOf(data.stand) > 15) list.push(`Zuletzt veröffentlicht ${stamp(data.stand)}. Die laufenden Aufträge sind derzeit unbekannt.`);
    if (info.fehler) list.push(`Aufgaben zuletzt abgeglichen ${stamp(info.stand)}. ${label(info.offen || 0,'Meldung wartet','Meldungen warten')} auf eine neue Auswertung.`);
    else if (info.modus === 'nacht') list.push('Nachts werden neue Meldungen für den Abgleich ab 7 Uhr gesammelt.');
    else if (info.offen && (info.modus==='rueckstand' || ageOf(info.bis || info.stand) > 20)) list.push(`${label(info.offen,'Meldung wartet','Meldungen warten')} noch auf Auswertung. Ältester Eingang ${stamp(info.bis)}.`);
    const missing = [['pc','PC'],['laptop','Laptop'],['rechner','Rechnerlast']].filter(([key]) => sync[key]?.fehler || (sync[key]?.stand && ageOf(sync[key].stand)>15 && ageOf(data.stand)<=15));
    if (missing.length) list.push(`Keine aktuellen Daten für ${missing.map(x => x[1]).join(' und ')}.`);
    const versions = data.versionen || [];
    const conflicts=versions.filter(v=>v.abweichung);
    if(conflicts.length) list.push('Update und Downloadseite weichen voneinander ab. '+conflicts.map(v=>v.name+' '+v.kanal+' · '+v.version+' im Update, '+v.seiteVersion+' auf der Seite').join(' · ')+'.');
    const pages = versions.filter(v=>v.seiteFehler);
    if(pages.length) list.push('Angebot auf der Downloadseite nicht bestätigt für '+pages.map(v=>v.name+' '+v.kanal).join(', ')+'.');
    const feeds = versions.filter(v => v.fehler);
    if (feeds.length) list.push(`Download nicht prüfbar für ${feeds.map(v => v.name+' '+v.kanal).join(', ')}.`);
    return list;
  }
  function freshness() {
    if (!data) return;
    const updated = new Date(data.stand);
    const age = Math.max(0, Math.floor((Date.now() - updated) / 60000));
    const format = opts => updated.toLocaleString('de-DE', {timeZone: 'Europe/Berlin', ...opts});
    const time = format({hour:'2-digit', minute:'2-digit'});
    const day = format({day:'numeric', month:'long', year:'numeric'});
    const old = age > 15;
    const notes = warnings();
    const warning = notes.length > 0;
    const state = loadError ? 'Abruffehler' : data.pflege ? 'Pflege pausiert' : old ? 'Älterer Stand' : warning ? 'Hinweis' : 'Stand';
    $('stand').className = 'fresh' + (warning ? ' warning' : '');
    $('stand').innerHTML = `${warning ? icon(loadError ? 'issue' : data.pflege ? 'pause' : 'clock', 16) : '<span class="pulse"></span>'}
      <span>${state}</span><span class="time">${warning ? '· ' : ''}${esc(time)}</span>${icon('down', 14)}`;
    $('stand').title = notes.join(' ') || `${day}, ${time} Uhr`;
    const sync = data.sync || {}, info = sync.inhalt || {};
    const pending = info.zuPruefen || 0;
    $('sync-info').innerHTML = `<b>Stand vom ${esc(day)}, ${esc(time)} Uhr</b>
      ${notes.map(m => `<p>${esc(m)}</p>`).join('')}
      <p>${[ ['Inhalt', info.stand], ['Laptop', sync.laptop?.stand], ['PC', sync.pc?.stand] ]
          .filter(([,at]) => at).map(([name,at]) => esc(name + ' · ' + stamp(at))).join('<br>')}</p>
      ${when(pending, `<p>${label(pending,'Meldung ohne eindeutigen Beleg','Meldungen ohne eindeutigen Beleg')} zurückgestellt.</p>`)}
      <p>Abgleich alle fünf Minuten. Die Seite lädt alle zwei Minuten nach.</p>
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
    const unassigned = count(tasks, i => i.status === 'niemand' && !i.unsicher);
    const blocked = count(tasks, i => i.status === 'gesperrt' && !i.unsicher);
    const waiting = count(agents, a => a.lage === 'wartet');
    const subs = count(agents, a => active(a) && (a.kind || a.chef));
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
        ${row(localLink('agents', 'laeuft'), 'activity', 'doing', !working && agents.some(a => a.lage === 'unbekannt') ? 'Aktivität unbekannt' : label(working,'aktiver Agent','aktive Agents'),
          [subs && label(subs,'Subagent','Subagents'), waiting && label(waiting,'wartet','warten')].filter(Boolean).join(' · ') || 'Alle ansehen', localLink('agents'))}
      </section>
    </div>`;
  }

  function progress(list, showCount = true) {
    const total = list.length;
    if (!total) return '<span class="muted">Kein festes Ziel</span>';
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

  function goalCaption(m, list) {
    if (!m) return '';
    if (m.abgeloest) return 'Plan überholt';
    if (m.erreicht) return (m.typ === 'start' ? 'Start erreicht' : m.typ === 'release' ? 'Veröffentlicht' : 'Ziel erreicht') + ' · ' + stamp(m.erreicht);
    const stop = list.find(i => issue(i) && i.status === 'gesperrt');
    if (stop) {
      const first = stop.erklaerung?.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/u)[0];
      return 'Blockiert · ' + (first && first.length <= 78 ? first : stop.titel);
    }
    if (m.teilweise) return 'Erst teilweise veröffentlicht';
    if (list.some(i => i.unsicher)) return 'Stand einzelner Schritte offen';
    if (list.length && list.every(done)) return m.typ === 'release' ? 'Veröffentlichung offen' : 'Bestätigung offen';
    const action = list.filter(i => !done(i)).sort(byPriority)[0];
    return (m.unsicher && !action ? 'Stand unbestätigt' : '') || m.wann || action?.titel || '';
  }

  function projectRow(p) {
    const progressTarget = p.next ? `Ziel ${p.next.titel}` : 'Alle Aufgaben';
    const caption = goalCaption(p.next,p.target);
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
          ${when(caption, `<small>${esc(caption)}</small>`)}
        </div>
        ${ui.layout === 'list' && p.target.length
          ? `<button type="button" class="meter" id="meter-${esc(p.id)}" data-preview="${esc(preview)}" aria-expanded="${open}">
            <span class="sr">${esc(progressTarget)} · Offene Aufgaben </span>${progress(p.target)}</button>`
          : `<div class="meter"><span class="sr">${esc(progressTarget)} </span>${progress(p.target)}</div>`}
        <div class="row-agents"><a href="${href(p.id, 'agents')}" title="${activeCount} von ${p.agents.length} Agents aktiv" aria-label="${esc(p.name)}, ${p.agents.length} Agents, ${activeCount} aktiv">
          <span class="agent-count${activeCount ? ' working' : ''}">${icon('agents',16)}${activeCount || (p.agents.some(a => a.lage === 'unbekannt') ? '–' : 0)}</span><span class="agent-total">/ ${p.agents.length}</span><span class="row-text">aktiv</span>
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

  // Was wirklich draußen ist: kommt ohne Modell aus den Update-Feeds (versionen.py).
  function stamp(iso) {
    if (!iso || !Number.isFinite(Date.parse(iso))) return 'unbekannt';
    const d = new Date(iso), o = {timeZone:'Europe/Berlin'};
    const time = d.toLocaleTimeString('de-DE', {...o, hour:'2-digit', minute:'2-digit'});
    const day = x => x.toLocaleDateString('de-DE', {...o, day:'2-digit', month:'2-digit'});
    return day(d) === day(new Date()) ? `heute ${time}` : `${day(d)} ${time}`;
  }
  function liveVersions(list) {
    const versions = (data.versionen || []).filter(v => list.some(p => p.id === v.projekt));
    if (!versions.length) return '';
    const pills = versions.map(v => {
      const name = [v.name,v.kanal,v.version || 'unbekannt'].filter(Boolean).join(' ');
      const detail = v.abweichung ? 'Seite ' + v.seiteVersion : v.fehler || v.seiteFehler ? 'Stand unbestätigt' : 'geprüft ' + stamp(v.abruf);
      return `<a href="${href(v.projekt,'timeline')}" title="${esc(detail)}"><b>${esc(name)}</b>${when(list.length === 1 || v.abweichung || v.seiteFehler || v.fehler,`<small>${esc(detail)}</small>`)}</a>`;
    });
    return `<div class="live-versions"><span class="live-label">Gerade draußen</span>${pills.join('')}</div>`;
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
      ${liveVersions(s.list)}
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
    const person = i.aid && data.agents.find(a => a.id === i.aid && active(a));
    const owner = person?.titel || i.wer || parent?.wer;
    const thread = i.tid ? i : parent;
    const area = asideNames[asideOf(i)];
    const ctx = source === 'board' ? context(pid, area || (goal ? nextName(projects.get(pid),goal) : '')) : '';
    const head = `<span class="entry-main">
      ${ctx}<span class="entry-title">${esc(i.titel)}</span>
      <span class="entry-meta">${status(taskStatus(i))}
        ${when(i.optional, '<span class="optional">Optional</span>')}
        ${when(owner && owner.toLowerCase() !== 'du', `<span class="by">${icon('agents', 14)}${esc(owner)}</span>`)}
      </span>
    </span>`;
    const actions = [
      person && person.tid !== thread?.tid ? t3(person,'Zum aktiven Auftrag') : '',
      thread?.tid ? t3(thread, i.tid ? 'In T3 öffnen' : 'Gruppe in T3 öffnen') : '',
      source === 'timeline' ? '' : `<a class="link" href="${taskLink(i)}">Zur Aufgabe ${icon('arrow', 15)}</a>`,
      taskStatus(i) === 'du' ? `<a class="link" href="${href(pid, 'antworten', i.frage ? '@'+i.frage : '')}">Fragen ansehen ${icon('arrow', 15)}</a>` : ''
    ].join('');
    return disclosure(i, head, [
      [i.wer ? 'Zuständig' : 'Gruppe', esc(owner)], ['Notiz', esc(i.notiz)],
      ['Teil von', esc(parent?.titel)], ['Ziel', esc(area || goal?.titel)], ['Quelle', esc(i.quelle)], ['Belegt', i.belegt ? esc(stamp(i.belegt)) : ''],
      ['Projekt', esc(projectName(pid))]
    ], actions, 'task');
  }

  function quickTasks(p) {
    const open = p.target.filter(i => !done(i)).sort(byPriority);
    const name = p.next?.titel || p.name;
    const parallel = p.extra.neben.length ? ` <a class="link" href="${href(p.id,'timeline','~neben-'+p.id)}">${p.extra.neben.length} parallel</a>` : '';
    return `<div class="preview-head"><h3>${esc(name)} <span class="num">${open.length} offen</span>${parallel}</h3>
      <a class="link" href="${href(p.id, 'timeline')}">Ganze Timeline ${icon('arrow', 16)}</a></div>
      ${open.length ? `<div class="quick-list">${open.map(i => card(i, 'preview')).join('')}</div>` :
        `<p class="muted">${esc(p.next?.ergebnis || p.next?.erklaerung || 'Hier sind noch keine Aufgaben eingetragen.')}</p>`}`;
  }

  const level = i => (parentOf(i) || i).ebene ?? 1;
  const phaseKey = (p, m) => m?.id || 'later-' + p.id;
  const phaseName = (p, m) => m ? m.titel : p.milestones.length ? 'Später, ohne Termin' : 'Ohne Meilenstein';
  const jump = (p, m) => href(p.id, 'timeline', '~' + phaseKey(p, m));
  function toggleControl(id, text, checked) {
    return `<label class="switch"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}><i></i>${text}</label>`;
  }
  function group(g) {
    const kids = childrenOf(g).filter(i => partOf(i,goalOf(g))), closed = kids.filter(done), open = kids.filter(i => !done(i));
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
    const caption = m.erreicht || m.abgeloest ? goalCaption(m,list) : m.wann;
    const head = `<span class="flag">${icon('flag',17)}${esc(m.titel)}</span>
      <span class="milestone-rule"></span>
      ${when(caption, `<span class="goal-date">${esc(caption)}</span>`)}`;
    return `<div class="goal">
      ${disclosure(m,head,[['Quelle',esc(m.quelle)],['Belegt',esc(stamp(m.belegt))],['Projekt',esc(projectName(m.projekt))]],m.tid ? t3(m,'Zum Nachweis') : '','goal-info')}
      <div class="goal-stats">${progress(list)}
        ${when(problems, `<a class="problem-link" href="${href(m.projekt, 'kanban','issue')}">${icon('issue',15)} ${label(problems, 'Hindernis', 'Hindernisse')}</a>`)}
      </div>
    </div>`;
  }

  function phase(p, m, idx) {
    const top = p.top.filter(i => i.status ? partOf(i,m) : childrenOf(i).some(c => partOf(c,m)));
    const tasks = tasksUnder(top).filter(i => partOf(i,m));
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
      <div class="phase-title"><h2>${esc(phaseName(p,m))}</h2>
      <span>${esc(m.erreicht || !tasks.length ? goalCaption(m,tasks) : (tasks.length - count(tasks, done)) + ' offen')}</span></div>
      <div class="track">${lanes || `<p class="lane-empty">${esc(m.ergebnis || m.erklaerung || 'Noch keine Aufgaben eingetragen.')}</p>`}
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
  function sidePhase(p, m) {
    const list = p.extra[m.extra];
    if (m.extra === 'neben') return `<section class="phase" data-phase="${esc(m.id)}">
      <div class="phase-title"><h2>${esc(m.titel)}</h2><span>${list.length}</span></div>
      <div class="track"><div class="lane"><div class="lanes units-${Math.min(list.length,5)}">${list.map(i => card(i)).join('')}</div></div></div>
    </section>`;
    return `<section class="phase" data-phase="${esc(m.id)}">
      <details class="closed-list panel" ${expanded(m.id)}>
        <summary>${icon(m.extra === 'archiv' ? 'done' : 'clock',16)}${esc(m.titel)} · ${list.length} ${icon('down',14)}</summary>
        <div class="cards">${list.map(i => card(i)).join('')}</div>
      </details>
    </section>`;
  }

  function timeline(s) {
    const p = projects.get(ui.scope);
    if (!p) return overview(s);
    const parts = [...p.milestones].sort((a,b) => Number(!!a.erreicht) - Number(!!b.erreicht));
    for (const [extra, titel] of Object.entries(asideNames)) {
      if (!p.extra[extra].length || (extra === 'archiv' && !ui.completed && !ui.revealDone)) continue;
      parts.push({id: extra + '-' + p.id, extra, titel});
    }
    const controls = toggleControl('t-erl','Erledigte zeigen',ui.completed || ui.revealDone);
    const agents = count(p.agents, active);
    const tools = `<div class="actions">
      <a href="${localLink('agents')}" aria-label="${p.agents.length} Agents, ${agents} aktiv">${icon('agents',16)}<span>${p.agents.length}<span class="long"> ${p.agents.length === 1 ? 'Agent' : 'Agents'} · ${agents} aktiv</span></span></a>
      ${when(p.questions.length, `<a href="${localLink('antworten')}" aria-label="${label(p.questions.length,'Frage','Fragen')}">${icon('antworten',16)}<span>${p.questions.length}<span class="long"> ${p.questions.length === 1 ? 'Frage' : 'Fragen'}</span></span></a>`)}
      ${when(p.problems.length, `<a class="problem-link" href="${localLink('kanban','issue')}" aria-label="${label(p.problems.length,'Hindernis','Hindernisse')}">${icon('issue',15)}<span>${p.problems.length}<span class="long"> ${p.problems.length === 1 ? 'Hindernis' : 'Hindernisse'}</span></span></a>`)}
    </div>`;
    const jumps = parts.length > 1 ? `<nav class="jumps" aria-label="Zu einem Meilenstein springen">${parts.map(m =>
      `<a href="${jump(p,m)}">${icon(m.extra ? 'clock' : 'flag',15)}${esc(phaseName(p,m))}</a>`).join('')}</nav>` : '';
    const jumpMenu = parts.length > 1 ? `<label class="picker jump-mobile">${icon('flag',15)}Ziel wählen ${icon('down',14)}
      <select id="jump" aria-label="Zum Ziel springen"><option value="">Ziel wählen</option>
        ${parts.map(m => `<option value="${jump(p,m)}">${esc(phaseName(p,m))}</option>`).join('')}
      </select></label>` : '';
    return `<div class="timeline">
      ${heading(p.name,tools)}
      ${liveVersions([p])}
      <div class="phase-nav">${jumps}${jumpMenu}${controls}</div>
      ${parts.map((m, n) => m.extra ? sidePhase(p,m) : phase(p,m,n)).join('') || empty('Für dieses Projekt ist noch nichts geplant.', 'flag')}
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
  function kanban({tasks, list: projectsInView}) {
    const side = Object.fromEntries(Object.keys(asideNames).map(key =>
      [key, projectsInView.flatMap(p => p.extra[key])]));
    const other = side[ui.filter];
    const board = !ui.filter ? [...tasks,...side.neben] : tasks;
    const byColumn = Object.keys(columns).map(k => [k, columns[k], tasks.filter(i => type(i) === k)]);
    const waiting = tasks.filter(i => summaryType(i) === 'todo');
    const chosen = ui.filter;
    const predicate = {
      niemand: i => taskStatus(i) === 'niemand', gesperrt: i => taskStatus(i) === 'gesperrt',
      todo: i => summaryType(i) === 'todo', offen: i => type(i) === 'todo'
    };
    const filtered = !!chosen && chosen !== 'all';
    const showClosed = ui.boardDone || chosen === 'all';
    const boardColumns = Object.keys(columns).map(k => [k, columns[k], board.filter(i => type(i) === k)]);
    const liveColumns = boardColumns.filter(([k,, list]) => list.length && (k !== 'done' || showClosed));
    const links = [
      ['', 'Board'],
      ...byColumn.filter(([k, , l]) => l.length || bucketKey(k) === chosen || (k === 'issue' && ['niemand','gesperrt'].includes(chosen)))
        .map(([k, name, list]) => [bucketKey(k), name, list.length])
    ];
    for (const [key, title] of Object.entries(asideNames)) {
      if (side[key].length || chosen === key) links.push([key, title, side[key].length]);
    }
    if (chosen === 'todo') links.splice(1,0,['todo','Ausstehend',waiting.length]);
    const toggle = filtered ? '' : toggleControl('k-fertig','Erledigte zeigen', showClosed);
    const head = heading('Kanban',toggle,other ? asideNames[chosen] :
      `${count(tasks,done)} von ${label(tasks.length,'Aufgabe','Aufgaben')} fürs nächste Ziel erledigt` +
      (!chosen && side.neben.length ? ` · ${side.neben.length} parallel` : ''));
    const showIssues = ['issue', 'niemand', 'gesperrt'].includes(chosen);
    const controls = filters(links, 'Spalten wählen', showIssues ? 'issue' : filtered ? chosen : '');
    if (filtered) {
      const shown = other || (chosen === 'ziel' ? tasks : tasks.filter(predicate[chosen] || (i => type(i) === chosen)));
      const info = chosen === 'todo' ? '<p class="filter-note">Enthält offene, geplante und pausierte Aufgaben sowie Hindernisse und Aufgaben, die auf dich warten.</p>' : '';
      const issueFilters = showIssues
        ? filters([['issue','Alle Hindernisse'],['niemand','Nicht zugewiesen',count(tasks,predicate.niemand)],['gesperrt','Blockiert',count(tasks,predicate.gesperrt)]], 'Hindernisse') : '';
      return head + controls + issueFilters + info + (shown.length ?
        `<div class="cards">${shown.map(i => card(i,'board')).join('')}</div>` :
        empty('Keine Aufgaben mit diesem Status.', 'done', `<a class="link" href="${localLink('kanban')}">Zum Board</a>`));
    }
    const content = liveColumns.map(([k, name, list]) => `<section class="col tone-${k}" data-col="${k}" aria-label="${name}">
      <h2><i></i>${name}<span>${list.length}</span></h2>
      ${list.map(i => card(i,'board')).join('')}
    </section>`).join('');
    return head + controls + (content ?
      `<div class="board" data-columns="${liveColumns.length}" style="--cols:${liveColumns.length}" tabindex="0" role="region" aria-label="Kanban-Spalten">${content}</div>` :
      empty(tasks.length ? 'Alle Aufgaben sind erledigt.' : 'Hier gibt es noch keine Aufgaben.'));
  }

  const groups = {heute:'Für heute', schnell:'Kurz zu klären', entscheiden:'Entscheidungen', testen:'Ausprobieren'};
  const qGlyphs = {heute:'clock', schnell:'activity', entscheiden:'antworten', testen:'review'};
  function question(q) {
    const head = `<span class="entry-main">
      <span class="question-meta">${context(q.projekt)}
        ${when(ask(q) && q.frist, `<span class="deadline">${icon('clock', 14)}bis ${esc(q.frist)}</span>`)}
      </span>
      <span class="entry-title">${esc(q.text)}</span>
    </span>`;
    const actions = [
      q.tid ? t3(q, ask(q) ? 'Antworten in T3' : 'In T3 öffnen') : '',
      `<a class="link" href="${href(q.projekt, 'timeline')}">Zum Projekt ${icon('arrow', 15)}</a>`
    ].join('');
    return disclosure(q, head, [['Wo', esc(q.wo)], ['Notiz', esc(q.notiz)], ['Belegt',q.belegt ? esc(stamp(q.belegt)) : '']], actions, 'question');
  }
  function answers({questions, tasks}) {
    const old = data.fragen.find(q => '@'+q.id === ui.focus && !ask(q));
    if (old) return heading(old.sicht === 'erledigt' ? 'Beantwortet' : 'Frühere Frage') +
      `<div class="question-list panel">${question(old)}</div>`;
    const mine = count(tasks, i => taskStatus(i) === 'du');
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

  const agentStates={still:'Still',laeuft:'Aktiv',wartet:'Wartet',ruht:'Ruht',fertig:'Beendet',unbekannt:'Unbekannt'};
  function agents({agents: scopedAgents,ids}) {
    const doing=scopedAgents.filter(active), subs=count(doing,a=>a.kind || a.chef);
    const n=doing.length-subs;
    const sub=!doing.length && scopedAgents.some(a=>a.lage==='unbekannt') ? `Aktivität unbekannt · ${scopeName()}` : `${label(n,'Hauptagent','Hauptagents')} und ${label(subs,'Subagent','Subagents')} aktiv · ${scopeName()}`;
    const choices=[['','Alle',scopedAgents.length], ...Object.entries(agentStates)
      .map(([k,t])=>[k,t,count(scopedAgents,a=>a.lage===k)]).filter(([k,,size])=>size || k===ui.filter)];
    const all = new Map(data.agents.map(a=>[a.id,a]));
    const hits=scopedAgents.filter(a=>!ui.filter || a.lage===ui.filter);
    const visible=new Set(hits.map(a=>a.id));
    const branches=new Set(visible);
    for(const a of hits) {
      let x=a;
      while(x?.chef && all.has(x.chef) && !branches.has(x.chef)) {
        branches.add(x.chef);x=all.get(x.chef);
      }
    }
    const shown=data.agents.filter(a=>branches.has(a.id));
    const visited=new Set();
    function tree(a,depth=0) {
      if(visited.has(a.id))return '';
      visited.add(a.id);
      const key='agent-'+a.id;
      const kids=shown.filter(k=>k.chef===a.id);
      const short=!visible.has(a.id);
      const detail=[a.modell,a.ort].filter(Boolean).join(' · ');
      const head=`<div class="${depth?'agent-row':'chief-top'}" data-id="${esc(a.id)}">
        ${depth ? `<div class="agent-title">${icon('sub',16)}<div>${t3(a,a.titel)}${context(a.projekt,detail)}</div></div>` :
          `<div class="chief-heading">${context(a.projekt,detail)}<h2>${t3(a,a.titel)}</h2></div>`}
        <div class="agent-task">${short?'Übergeordneter Auftrag':esc(a.unter && !depth?'Unter '+a.unter:a.tut)}${when(!short && a.wartet,`<small>Wartet auf ${esc(a.wartet)}</small>`)}</div>
        ${short?'':`<div class="agent-status">${status(a.lage)}<span title="${a.lage==='laeuft'?'Lauf gestartet':'Letzte Aktivität'}">${esc(a.zuletzt)}</span></div>`}</div>`;
      return head+(kids.length?`<details class="subagents" data-shut="${esc(key)}"${ui.expanded.has(key)?'':' open'}>
        <summary>${icon('down',15)} ${label(kids.length,'Subagent','Subagents')} <span>${count(kids,active)} aktiv</span></summary>${kids.map(k=>tree(k,depth+1)).join('')}</details>`:'');
    }
    const roots=shown.filter(a=>!branches.has(a.chef));
    const sections=roots.map(a=>`<section class="chief panel">${tree(a)}</section>`).join('');
    const collapse=shown.some(a=>a.chef)?'<button class="text-btn" type="button" data-action="collapse-agents"></button>':'';
    const extra=ui.scope==='alle'?(data.sync?.pc?.ohneProjekt||0)+(data.sync?.laptop?.ohneProjekt||0):0;
    return heading('Agents',collapse,sub)+filters(choices,'Agents nach Status')+
      (sections?`<div class="agents">${sections}</div>`:empty('Hier gibt es keine passenden Agents.','agents'))+
      `<p class="muted">Aktiv sind laufende Aufträge in T3. Wartende Aufträge zählen getrennt. Beendete Läufe sind bis zu acht Stunden sichtbar.${extra?' '+label(extra,'weiterer aktiver Auftrag ist','weitere aktive Aufträge sind')+' keinem dieser Projekte zugeordnet.':''}</p>`;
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
          i.status ? statusOf(taskStatus(i))[0] : '', asideNames[asideOf(i)]], taskStatus(i));
    }
    for (const m of data.meilensteine) {
      add(m.projekt, 'Meilenstein', 'flag', m.titel, focusLink(m,'timeline'), [m.wann, m.erklaerung, m.notiz]);
    }
    for (const f of data.fragen) {
      add(f.projekt, ask(f) ? 'Frage' : f.sicht === 'erledigt' ? 'Beantwortet' : 'Frühere Frage', 'antworten', f.text, focusLink(f,'antworten'), [f.wo, f.erklaerung, f.frist, f.notiz]);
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
    if (ui.focus.startsWith('~later-')) ui.focus = '~spaeter-' + ui.scope;
    const alias=ui.view==='timeline' && ui.focus && data.verweise?.[ui.focus.slice(1)];
    if (typeof alias==='string' && (items.has(alias)||goals.has(alias))) ui.focus='@'+alias;
    const allowed = {kanban: ['all','ziel',...Object.keys(asideNames),...Object.keys(columns),'niemand','gesperrt','offen'],
      agents: Object.keys(agentStates), antworten: Object.keys(groups)};
    ui.filter = allowed[ui.view]?.includes(part) ? part : '';
    if (ui.focus.startsWith('~')) {
      const key = ui.focus.slice(1);
      ui.expanded.add(key);
    }
    if(ui.focus.startsWith('@')) {
      const id=ui.focus.slice(1);
      const record=ui.view==='antworten' ? data.fragen.find(q=>q.id===id) : ui.view==='agents' ? data.agents.find(a=>a.id===id) : items.get(id)||goals.get(id);
      if (record && projectOf(record)) ui.scope=projectOf(record);
    }
    const p = projects.get(ui.scope);
    if (p) ui.branches[p.repo.id] = true;
    ui.revealDone = ui.focus.startsWith('~archiv-');
    if (ui.focus.startsWith('@')) {
      const id = ui.focus.slice(1);
      let i = items.get(id);
      // Earlier links can point to a group moved out of a milestone.
      if (i && !i.status && !childrenOf(i).some(k => partOf(k,goalOf(i))) && childrenOf(i).length) {
        i = childrenOf(i)[0];
        ui.focus = '@' + i.id;
        ui.expanded.add(i.id);
      }
      if (i || goals.has(id) || ui.view === 'antworten') ui.expanded.add(id);
      if (i && !i.status) ui.expanded.add('group-'+id);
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
    let parent=target.parentElement;
    while(parent && parent!==$('inhalt')) {
      if(parent.tagName==='DETAILS') parent.open=true;
      parent=parent.parentElement;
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
  const threadsOf = r => Number((r.specs.find(x => /Threads/.test(x)) || '').replace(/\D+/g, '')) || null;
  function loadText(r) {
    if (r.auslastung == null) return '';
    const x = r.auslastung;
    return x <= 1 ? `${Math.round(x * 100)} %` : `${x.toFixed(1).replace('.', ',')}× voll`;
  }
  function job(e, mode) {
    const tags = [
      when(e.prio === 'vorrang', '<span class="job-tag strong" title="Darf vor allen anderen Wartenden">Vorrang</span>'),
      when(e.allein, '<span class="job-tag" title="Braucht den ganzen Rechner, nichts läuft daneben">allein</span>'),
      when(e.reserviert, '<span class="job-tag" title="Wartet bewusst auf ein ruhiges Zeitfenster">ruhiges Fenster</span>'),
      when(e.prio === 'nachrang', '<span class="job-tag" title="Kommt erst, wenn sonst nichts wartet">Nachrang</span>'),
      when(e.platz && e.platz !== 'land', `<span class="job-tag">Platz ${esc(e.platz)}</span>`),
      when(e.platz === 'land', '<span class="job-tag">Landeplatz</span>')].join('');
    const time = e.min == null ? '' : mode === 'laeuft' ? `seit ${minutes(e.min)}` : `wartet ${minutes(e.min)}`;
    const sub = [...new Set([e.art, e.bereich].filter(Boolean))].map(esc).join(' · ');
    return `<li class="job job-${mode}">
      <span class="job-main"><span class="job-name">${esc(e.name || e.label)}</span>
        ${when(sub || tags, `<span class="job-sub">${when(sub, `<span>${sub}</span>`)}${tags}</span>`)}</span>
      <span class="job-time">${esc(time)}</span></li>`;
  }
  function moreList(key, rows, more, tag) {
    if (rows.length <= more) return '';
    return `<details class="more-jobs" data-keep="${esc(key)}"${ui.expanded.has(key) ? ' open' : ''}>
      <summary>${icon('down',15)} ${rows.length - more} weitere</summary><${tag} class="${tag === 'ol' ? 'jobs ordered' : 'jobs'}" start="${more + 1}" style="--start:${more}">${rows.slice(more).join('')}</${tag}></details>`;
  }
  function jobList(id, title, list, mode, more = 4, hint = '') {
    if (!list?.length) return '';
    const rows = list.map(e => job(e, mode));
    const tag = mode === 'wartet' ? 'ol' : 'ul';
    return `<div class="fleet-block"><h3>${esc(title)} <span class="count">${list.length}</span>${when(hint, `<small>${esc(hint)}</small>`)}</h3>
      <${tag} class="${tag === 'ol' ? 'jobs ordered' : 'jobs'}">${rows.slice(0, more).join('')}</${tag}>
      ${moreList(`fleet-${id}-${mode}`, rows, more, tag)}
    </div>`;
  }
  function meter(r) {
    if (r.auslastung == null) return '';
    const pct = r.auslastung * 100, tone = (fleetState[r.zustand] || ['', 'todo'])[1];
    const th = threadsOf(r);
    const facts = [r.load5 != null && th ? `Last ${String(r.load5).replace('.', ',')} auf ${th} Threads` : '',
      r.ram_frei != null ? `${String(r.ram_frei).replace('.', ',')} GB RAM frei` : '',
      r.platte_frei != null ? `${r.platte_frei} GB Platte frei` : ''].filter(Boolean);
    return `<div class="fleet-meter tone-${tone}${pct > 100 ? ' over' : ''}" title="Durchschnittliche Last der letzten 5 Minuten im Verhältnis zu den Threads. Über 100 % heißt: mehr Arbeit, als der Rechner gleichzeitig schafft.">
      <div class="meter-line"><span>Auslastung</span><b>${esc(loadText(r))}</b></div>
      <div class="meter-track"><i style="width:${Math.min(100, pct)}%"></i></div>
      <div class="meter-facts">${facts.map(x => `<span>${esc(x)}</span>`).join('')}</div>
    </div>`;
  }
  function planList(r) {
    if (!r.plan?.length) return '';
    const rows = r.plan.map(t => `<li><span class="plan-time">${esc(clock(t.wann))}</span><span>${esc(t.text)}</span></li>`);
    return `<div class="fleet-block"><h3>Feste Termine <span class="count">${r.plan.length}</span></h3>
      <ul class="plan">${rows.slice(0, 3).join('')}</ul>
      ${when(rows.length > 3, `<details class="more-jobs" data-keep="fleet-${esc(r.id)}-plan"${ui.expanded.has(`fleet-${r.id}-plan`) ? ' open' : ''}>
        <summary>${icon('down',15)} ${rows.length - 3} weitere</summary><ul class="plan">${rows.slice(3).join('')}</ul></details>`)}</div>`;
  }
  function stateChip(r) {
    const [stateName, tone] = fleetState[r.zustand] || [r.zustand || '–', 'todo'];
    return `<span class="status tone-${tone}">${icon(tone === 'issue' ? 'issue' : tone === 'done' ? 'done' : tone === 'you' ? 'user' : 'activity', 14)}${esc(stateName)}</span>`;
  }
  function machine(r) {
    const running = r.laeuft.filter(e => e.label || !r.belegt);
    const idle = !running.length && !r.wartet.length && !r.fwschlange?.length && !r.belegt && r.zustand !== 'ohne Daten';
    return `<section class="machine panel" data-id="m-${esc(r.id)}" style="--mc:var(--m-${esc(r.id)})">
      <div class="machine-head">
        <div><h2><i class="mdot"></i>${esc(r.name)}</h2><small>${esc(r.host)} · ${r.specs.map(esc).join(' · ')}</small></div>
        ${stateChip(r)}
      </div>
      <p class="machine-role">${esc(r.rolle)}</p>
      ${meter(r)}
      ${when(r.belegt, `<p class="machine-note">${icon('user',15)}<span><b>Gerade belegt:</b> ${esc(r.belegt)}</span></p>`)}
      ${jobList(r.id, 'Läuft jetzt', running, 'laeuft')}
      ${jobList(r.id, 'Wartet, in dieser Reihenfolge', r.wartet, 'wartet')}
      ${jobList(r.id + '-fw', 'Fernwork-Schlange', r.fwschlange, 'laeuft', 4, r.projects_frei ? `Projects-Plätze frei: ${r.projects_frei}` : '')}
      ${when(idle, '<p class="machine-idle">Gerade läuft hier nichts.</p>')}
      ${planList(r)}
    </section>`;
  }
  function tile(r) {
    const running = r.laeuft.filter(e => e.label || !r.belegt).length + (r.fwschlange?.length || 0);
    const next = (r.plan || [])[0];
    const pct = r.auslastung == null ? null : r.auslastung * 100;
    const tone = (fleetState[r.zustand] || ['', 'todo'])[1];
    const counts = r.belegt ? 'Belegt durch eine Abnahme' :
      r.zustand === 'ohne Daten' ? 'Hier testest du selbst' :
      [running ? `${running} laufen` : 'nichts läuft', r.wartet.length ? `${r.wartet.length} warten` : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="tile" data-jump="m-${esc(r.id)}" style="--mc:var(--m-${esc(r.id)})">
      <span class="tile-head"><i class="mdot"></i><b>${esc(r.name.replace(/-Testrechner$/, ''))}</b></span>
      <span class="tile-load tone-${tone}${pct > 100 ? ' over' : ''}">${pct == null ? '<small>keine Live-Werte</small>' :
        `<span class="meter-track"><i style="width:${Math.min(100, pct)}%"></i></span><em>${esc(loadText(r))}</em>`}</span>
      <span class="tile-counts">${esc(counts)}</span>
      ${next ? `<span class="tile-next">${icon('clock',13)}${esc(clock(next.wann))} ${esc(next.text)}</span>` : ''}
    </button>`;
  }
  function agenda(ms) {
    const all = ms.flatMap(r => (r.plan || []).map(t => ({...t, r}))).sort((a, b) => a.wann.localeCompare(b.wann));
    if (!all.length) return '';
    const day = x => new Date(x).toLocaleDateString('de-DE', {timeZone:'Europe/Berlin'});
    const today = day(Date.now()), tomorrow = day(Date.now() + 864e5);
    const groups = [];
    all.forEach(t => {
      const d = day(t.wann);
      if (!groups.length || groups.at(-1).d !== d) groups.push({d, items:[]});
      groups.at(-1).items.push(t);
    });
    const hm = x => new Date(x).toLocaleTimeString('de-DE', {timeZone:'Europe/Berlin', hour:'2-digit', minute:'2-digit'});
    const dayName = g => g.d === today ? 'Heute' : g.d === tomorrow ? 'Morgen' :
      new Date(g.items[0].wann).toLocaleDateString('de-DE', {timeZone:'Europe/Berlin', weekday:'long', day:'numeric', month:'numeric'});
    return `<section class="agenda panel"><h2>${icon('calendar',17)} Feste Termine der nächsten 36 Stunden</h2>
      ${groups.map(g => `<h3>${esc(dayName(g))}</h3><ul>${g.items.map(t =>
        `<li style="--mc:var(--m-${esc(t.r.id)})"><span class="plan-time">${esc(hm(t.wann))}</span><span class="agenda-where"><i class="mdot"></i>${esc(t.r.name)}</span><span>${esc(t.text)}</span></li>`).join('')}</ul>`).join('')}
      <small>Feste Zeiten aus den Timern auf Laptop und PC. Alles andere läuft der Reihe nach, sobald ein Platz frei ist.</small></section>`;
  }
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
    const lane = lz ? `<div class="fleet-lane panel">${icon('layers',18)}<div><b>Landezug:</b> ${lz.wartend ? label(lz.wartend, 'Änderung wartet', 'Änderungen warten') + ' darauf, auf main übernommen zu werden.' : 'Keine Änderung wartet aufs Landen.'}
      ${when(lz.spitze, ` Gerade an der Reihe: <span class="mono">${esc(lz.spitze)}</span>${when(lz.seit != null, ` (seit ${minutes(lz.seit)})`)}.`)}
      <small>Jede Änderung wird vor dem Landen auf Oracle neu geprüft, immer eine nach der anderen.</small></div></div>` : '';
    return heading('Rechner', '', sub) + `<div class="fleet-strip">${ms.map(tile).join('')}</div>` + lane +
      `<div class="fleet">${ms.map(machine).join('')}</div>` + agenda(ms);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-jump]');
    if (!t) return;
    const target = document.querySelector(`[data-id="${t.dataset.jump}"]`);
    if (!target) return;
    target.scrollIntoView({behavior:'smooth', block:'start'});
    target.classList.remove('located'); void target.offsetWidth; target.classList.add('located');
  });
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
      if (!Number.isFinite(Date.parse(next.stand)) || !['repos','items','fragen','agents','meilensteine'].every(k => Array.isArray(next[k]))) {
        throw new Error('Daten unvollständig');
      }
      // Ignore older snapshots from another KV replica. Never replace a complete board with a partial response.
      if (data && Date.parse(next.stand)<Date.parse(data.stand)) return;
      if (next.schema!==2) {
        if (data) throw new Error('Datenformat');
        $('stand').textContent='Umstellung';
        $('inhalt').innerHTML=empty(next.pflege || 'Der Projektstand wird gerade umgestellt. Die Seite lädt selbst nach.','clock','<button class="text-btn" type="button" data-action="reload">Erneut laden</button>');
        return;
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
          staleStates(next);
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
      ageDisplay();
    }
  }
  page.classList.toggle('narrow', ui.narrow);
  appearance();
  closeDrawer();
  load();
  if (!window.__BRETT) {
    setInterval(() => { if (!document.hidden) load(); }, 120000);
    setInterval(ageDisplay, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
    window.addEventListener('online', () => load());
  }
})();
