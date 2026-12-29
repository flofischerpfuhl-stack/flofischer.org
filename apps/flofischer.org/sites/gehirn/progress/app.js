(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const norm = value => String(value ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replaceAll('ß', 'ss');
  const label = (n, one, many) => `${n} ${n === 1 ? one : many}`;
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
    game: 'M8 6h8c3 0 4 2.8 4.7 6.6l.8 4.3c.4 2.9-2.1 3.5-3.6 1.8L15 15.5H9l-2.9 3.2c-1.5 1.7-4 1.1-3.6-1.8l.8-4.3C4 8.8 5 6 8 6Zm0 3v4m-2-2h4m5 1h.2m2-2h.2',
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

  const VIEWS = {timeline: 'Ziele', kanban: 'Kanban', antworten: 'Fragen', agents: 'Agents', rechner: 'Rechner'};
  const STATUS = {
    fertig: ['Erledigt', 'done', 'done'], gelandet: ['Im Hauptzweig', 'done', 'done'],
    unbekannt: ['Unbekannt','issue','issue'], unklar: ['Unbestätigt','todo','clock'],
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
  const hasOpen = i => i.status ? !done(i) : childrenOf(i).some(k => !done(k));
  const scopeName = () => projects.get(ui.scope)?.name || repos.get(ui.scope)?.name || 'Alle Projekte';
  const projectName = id => projects.get(id)?.name || '';
  const route = (scope, view = ui.view, part = '') =>
    '#' + [scope, view, part].filter(Boolean).map(encodeURIComponent).join('/');
  const href = (scope, view, part) => esc(route(scope, view, part));
  const localLink = (view, part) => href(ui.scope, view, part);
  const taskLink = i => href(projectOf(i), 'timeline', '@' + i.id);
  const focusLink = (obj, view) => href(obj.projekt, view, '@' + obj.id);
  const byTime = (a, b) => (a.frist || '99').localeCompare(b.frist || '99', 'de', {numeric: true});

  // Ziel, parallele Arbeit und Historie haben dieselbe Bedeutung in allen Ansichten.
  const current = i => i.sicht === 'ziel' || i.sicht === 'neben';
  const ask = q => q.sicht === 'frage';
  const ageOf = iso => !iso || !Number.isFinite(Date.parse(iso)) ? Infinity : Math.max(0, (Date.now() - Date.parse(iso)) / 60000);
  const recentOrder = (a,b) => (Date.parse(b.belegt) || 0) - (Date.parse(a.belegt) || 0);
  const priority = i => i.unsicher ? 3 : issue(i) ? 0 : i.status === 'du' ? 1 : ['arbeit','eingereiht','pruefung'].includes(i.status) ? 2 : 4;
  const byPriority = (a,b) => priority(a) - priority(b) || (a.ebene || 1) - (b.ebene || 1);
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
      const milestones = d.meilensteine.filter(match).sort((a,b) => (a.reihe ?? 9) - (b.reihe ?? 9));
      const next = milestones.find(m => !m.erreicht) || milestones.at(-1);
      const tasks = allLeaves.filter(i => projectOf(i) === p.id);
      const target = tasks.filter(i => i.sicht === 'ziel' && goalOf(i)?.id === next?.id).sort(byPriority);
      const agents = d.agents.filter(match), questions = d.fragen.filter(q => match(q) && ask(q));
      const recent = [...tasks.filter(i=>i.belegt && (current(i)||i.sicht==='erledigt')), ...questions,
        ...d.fragen.filter(q=>match(q)&&q.sicht==='erledigt'&&q.belegt), ...milestones].sort(recentOrder);
      const latest = recent[0];
      projects.set(p.id, {
        ...p, repo, milestones, next, tasks, target, agents, questions, recent, latest,
        active: agents.filter(active), waiting: agents.filter(a => a.lage === 'wartet'),
        versions: (d.versionen || []).filter(match), side: tasks.filter(i => i.sicht === 'neben'),
        problems: target.filter(i => !i.unsicher && issue(i)), glyph: projectGlyph(p.name)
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
    if (/spiele|games/.test(text)) return 'game';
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
  const dayFmt=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit'});
  const timeFmt=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
  function stamp(iso) {
    if (!iso || !Number.isFinite(Date.parse(iso))) return 'unbekannt';
    const d=new Date(iso), today=new Date();
    const day=dayFmt.format(d)===dayFmt.format(today) && d.getFullYear()===today.getFullYear()?'heute':dayFmt.format(d);
    return day+' '+timeFmt.format(d);
  }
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
  function recentUpdates() {
    const rows=[...projects.values()].flatMap(p=>p.recent)
      .filter(x=>ageOf(x.belegt)<=24*60).sort(recentOrder).slice(0,8);
    if (!rows.length) return '';
    return `<details class="recent" data-report="changes"><summary>Letzte Änderungen</summary>
      ${rows.map(x=>{
        const isQ=!!x.text;
        const pid=projectOf(x);
        const title=isQ && x.sicht==='erledigt' ? 'Geklärt · '+x.text : x.titel || x.text;
        const url=href(pid,isQ?'antworten':'timeline','@'+x.id);
        return `<a href="${url}"><small>${esc(projectName(pid))} · ${proof(x)}</small><span>${esc(title)}</span></a>`;
      }).join('')}</details>`;
  }
  function freshness() {
    if (!data) return;
    const sync = data.sync || {}, info = sync.inhalt || {};
    const notes = warnings(), warn = !!notes.length;
    const button = $('stand');
    const time = stamp(data.stand).replace('heute ','');
    button.className = 'fresh' + (warn ? ' warning' : '');
    button.innerHTML = `${warn ? icon('issue',16) : '<span class="pulse"></span>'}<span>${warn ? 'Hinweis' : 'Abgleich'}</span><span class="time">${esc(time)}</span>${icon('down',14)}`;
    button.title = warn ? notes.join(' ') : 'Quellen und Datenstand';
    const row = (name,iso,err) => `<dt>${esc(name)}</dt><dd class="${err ? 'uncertain' : ''}">${err ? 'zuletzt ' : ''}${esc(stamp(iso))}</dd>`;
    const noProject = (sync.pc?.ohneProjekt || 0)+(sync.laptop?.ohneProjekt || 0);
    const pop = $('sync-info');
    const opened = new Set([...pop.querySelectorAll('details[open]')].map(e=>e.dataset.report));
    pop.innerHTML = `<b>Datenstand</b>
      ${notes.map(m => `<p class="uncertain">${esc(m)}</p>`).join('')}
      <dl class="observations">${row('Veröffentlicht',data.stand)}${row('Aufgaben abgeglichen',info.stand,info.fehler)}
      ${row('Letzte Änderung',data.inhaltStand)}${row('Agents · Laptop',sync.laptop?.stand,sync.laptop?.fehler)}
      ${row('Agents · PC',sync.pc?.stand,sync.pc?.fehler)}${row('Rechnerlast',data.rechner?.stand,sync.rechner?.fehler)}</dl>
      ${when(info.offen,`<p>${label(info.offen,'Meldung wartet','Meldungen warten')} noch auf Auswertung.</p>`)}
      ${when(info.zuPruefen,`<p>${label(info.zuPruefen,'Änderung aus den letzten 48 Stunden ist','Änderungen aus den letzten 48 Stunden sind')} wegen unklarer Belege zurückgestellt.</p>`)}
      ${when(noProject,`<p>${label(noProject,'aktiver Auftrag','aktive Aufträge')} außerhalb der zugeordneten Projekte.</p>`)}
      ${recentUpdates()}<details data-report="versions"><summary>Updates und Downloads</summary><dl class="observations">${(data.versionen || []).map(x => row(x.name+' · '+x.kanal,x.abruf,x.fehler) + ((x.seiteAbruf || x.seiteFehler) ? row('Downloadseite · '+(x.seiteVersion||'–'),x.seiteAbruf,x.seiteFehler || x.abweichung) : '')).join('')}</dl></details>
      <p>Die Quellen werden alle fünf Minuten abgerufen. Die Seite lädt Änderungen selbst nach.</p>
      <button type="button" class="text-btn" data-action="reload">${icon('refresh',15)}Neu laden</button>`;
    for (const el of pop.querySelectorAll('details')) el.open=opened.has(el.dataset.report);
    const bar = $('datenwarnung');
    bar.hidden = !warn;
    bar.innerHTML = warn ? `${icon('issue',16)}<span>${esc(notes[0])}</span><button class="text-btn" data-action="sources">Datenstand ${icon('right',13)}</button>` : '';
  }
  const projectFilters = {
    '': ['Alle Projekte',() => true],
    fragen:['Mit Fragen', p => p.questions.length],
    probleme:['Mit Hindernissen', p => p.problems.length],
    aktiv:['Mit aktiven Agents', p => p.active.length],
    ziel:['Nächste Releases', p => p.next?.typ === 'release' && !p.next.erreicht],
    erreicht:['Ziel erreicht', p => p.next?.erreicht && !p.next.abgeloest],
    ohne:['Stand prüfen', p => !p.next || p.next.abgeloest || p.next.unsicher || p.target.some(i => i.unsicher)]
  };
  const sorts = {
    name: ['Projekt',p => p.name],
    goal: ['Ziel',p => p.next?.titel || ''],
    progress: ['Offene Schritte',p => p.target.length],
    agents: ['Aktive Agents',p => p.active.length],
    questions: ['Fragen',p => p.questions.length],
    latest: ['Letzter Nachweis',p => Date.parse(p.latest?.belegt) || 0]
  };
  const feedWarning=v=>v.fehler || v.seiteFehler || v.abweichung;
  function versionLabel(p) {
    if (!p.versions.length) return '';
    const same = p.versions.length > 1 && p.versions.every(v => !feedWarning(v) && v.version === p.versions[0].version);
    if (same) return `<span title="Desktop und Android laut Update-Feed">${esc(p.versions[0].version)} · Desktop &amp; Android</span>`;
    return p.versions.map(v => `<span class="${feedWarning(v) ? 'uncertain' : ''}" title="${esc((v.fehler ? 'Letzter erfolgreicher Abruf ' : 'Geprüft ')+stamp(v.abruf))}">${esc(v.kanal)} ${esc(v.version || 'unbekannt')}${feedWarning(v) ? ' ?' : ''}</span>`).join('<i>·</i>');
  }
  const goalKind = {start:'Start', release:'Release', arbeit:'Arbeitsziel', betrieb:'Betrieb'};
  function stepState(m, rows) {
    let glyph='flag',tone='muted',title='Umfang offen';
    if (m?.erreicht) {glyph=m.abgeloest?'clock':'done'; tone=m.abgeloest?'uncertain':'good'; title=m.abgeloest?'Plan überholt':m.typ==='start'?'Start erreicht':m.typ==='release'?'Veröffentlicht':'Ziel erreicht';}
    else if (m?.teilweise) {glyph='clock';tone='uncertain';title='Teilweise online';}
    else if (!m || m.unsicher && !rows.some(i=>!i.unsicher && issue(i))) {title='Stand prüfen'; glyph='clock';}
    else if (rows.some(i=>!i.unsicher && issue(i))) {glyph='block';tone='blocked';title='Blockiert';}
    else if (rows.some(i => i.unsicher)) {glyph='clock'; tone='uncertain';title=`${count(rows,i=>i.unsicher)} zu prüfen`;}
    else if (rows.length) {glyph=rows.some(i => i.status==='du')?'user':'flag';tone=glyph==='user'?'uncertain':m.typ==='release'?'release':'work';title=`${rows.length} offen`;}
    else if (!m.umfangOffen) {glyph='clock'; title=m.typ==='release'?'Release offen':'Bestätigung fehlt';}
    return `<span class="state-pill ${tone}">${icon(glyph,15)}${title}</span>`;
  }
  const proof = o => o?.belegt ? esc(stamp(o.belegt)) : 'Kein aktueller Nachweis';
  const dateFull = iso => new Date(iso).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  function agentLink(p) {
    const n=p.active.length, w=p.waiting.length, unknown=count(p.agents,a => a.lage==='unbekannt');
    const unknownState=ageOf(data.stand)>15 || unknown && !n;
    const title=unknownState ? 'Aktivität unbekannt' : `${label(n,'Agent aktiv','Agents aktiv')}, ${label(w,'wartet','warten')}${unknown?', '+unknown+' unbekannt':''}`;
    return `<a class="actor ${n ? 'on' : ''}" href="${href(p.id,'agents',n?'laeuft':'')}" aria-label="${esc(p.name+' · '+title)}" title="${esc(title)}">${icon('agents',16)}${unknownState?'Unbekannt':n ? n+' aktiv' : w?label(w,'wartet','warten'):'0 aktiv'}</a>`;
  }
  function projectRow(p) {
    const m=p.next, rows=p.target, item=rows[0];
    const key='roll-'+p.id, open=ui.expanded.has(key);
    const achieved=!!m?.erreicht;
    const versions=versionLabel(p);
    const obstacle=item?.status==='gesperrt' && item.erklaerung?.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/u)[0];
    const center=achieved ? m.ergebnis || m.erklaerung : item ? (item.unsicher ? 'Zu prüfen · '+item.titel : obstacle || item.titel) : m?.erklaerung || 'Noch kein bestätigtes Ziel';
    const extra=achieved ? (m.abgeloest?'Abgelöst ':'Erreicht ')+dateFull(m.erreicht)+' Uhr' : versions ? '' : m?.unsicher ? 'Nachweis älter als 48 h' : (goalKind[m?.typ] || 'Projekt');
    const sub = versions || esc(extra);
    const hrefProject=href(p.id,'timeline');
    const badge = p.questions.length ? `<a href="${href(p.id,'antworten')}" class="row-q" title="Offene Fragen" aria-label="${esc(p.name+' · '+label(p.questions.length,'Frage','Fragen'))}">${icon('antworten',14)}${p.questions.length}</a>`:'';
    const title = m?.titel || 'Kein bestätigtes Ziel';
    const other=[['neben','parallel'],['spaeter','später'],['klaeren','unbestätigt']].map(([key,title])=>{
      const n=count(p.tasks,i=>i.sicht===key);
      return n ? `<a href="${href(p.id,'kanban',key)}">${n} ${title} ${icon('right',13)}</a>` : '';
    }).join('');
    const proofTime=stamp(p.latest?.belegt).replace('heute ','');
    const countTxt=rows.length?label(rows.length,'Schritt','Schritte'):achieved?'Nachweis':'Einordnung';
    return `<article class="goal-row${achieved?(m.abgeloest?' superseded':' reached'):''}" data-project="${esc(p.id)}">
      <div class="goal-main">
        <a href="${hrefProject}" class="project-name">${tag(p)}<span><strong>${esc(p.name)}</strong><small>${sub}</small></span></a>
        <a class="goal-copy" href="${hrefProject}"><strong>${esc(title)}</strong>
         <span>${item && !item.unsicher ? icon(statusOf(item.status)[2],13) : ''}${esc(center)}</span></a>
        <button type="button" class="step-button" data-preview="${esc(key)}" aria-controls="${esc(key)}" aria-expanded="${open}" aria-label="${esc(p.name+' · '+countTxt+(open?' ausblenden':' anzeigen'))}">
          <span class="step-info">${stepState(m,rows)}${when(p.latest?.belegt,`<small title="Letzter Nachweis im Projekt">Stand ${esc(proofTime)}</small>`)}</span>${icon('down',14)}</button>
        <div class="actors">${badge}${agentLink(p)}</div>
      </div>
      <div class="quick-view" id="${esc(key)}" ${open?'':'hidden'}>
        <div class="quick-label">${esc(achieved?(m.abgeloest?'Abgelöst':'Erreicht'):m?.typ==='release'?'Bis zum Release':'Zum Ziel')}<small>${proof(m)}</small></div>
        <div class="quick-content"><p>${esc(m?.erklaerung)}</p>
         ${rows.map(i => `<a href="${taskLink(i)}" class="mini-step">${taskState(i)}<span>${esc(i.titel)}</span>${icon('right',14)}</a>`).join('')}
         ${when(m?.wann,`<p class="quick-when">${icon('flag',14)}${esc(m?.wann)}</p>`)}
         ${when(other,`<div class="other-work"><span>Außerhalb des Ziels</span>${other}</div>`)}
         <a class="link" href="${hrefProject}">${esc(p.name)} öffnen ${icon('arrow',15)}</a>
        </div>
      </div></article>`;
  }
  function summaryStrip(s) {
    const runners=s.agents.filter(active), sub=count(runners,a=>a.kind || a.chef);
    const n=s.questions.length, other=count(s.agents,a=>a.lage==='wartet');
    const unknown=count(s.agents,a=>a.lage==='unbekannt');
    const live=unknown && !runners.length ? 'Aktivität unbekannt' : label(runners.length,'Agent aktiv','Agents aktiv');
    return `<div class="strip">
        <a href="${localLink('agents',runners.length?'laeuft':unknown?'unbekannt':'')}">${icon('agents',16)}<strong>${live}</strong>${when(runners.length,`<span>davon ${label(sub,'Subagent','Subagents')}</span>`)}</a>
        ${when(runners.length && unknown,`<a href="${localLink('agents','unbekannt')}" class="uncertain">${unknown} unbekannt</a>`)}
        ${when(other,`<a href="${localLink('agents','wartet')}">${icon('clock',15)}${label(other,'wartet','warten')}</a>`)}
        <a href="${localLink('antworten')}" class="${n ? 'ask-link' : ''}">${icon('antworten',16)} ${n ? label(n,'Frage an dich','Fragen an dich') : 'Keine offenen Fragen'}${icon('right',13)}</a>
      </div>`;
  }
  function overview(s) {
    const list=s.list.filter(projectFilters[ui.projectFilter][1]);
    if (ui.sort) {
      const by=sorts[ui.sort][1];
      list.sort((a,b)=>(ui.desc?-1:1)*(typeof by(a)==='string' ? by(a).localeCompare(by(b),'de') : by(a)-by(b)));
    }
    const sets = ui.sort || ui.scope!=='alle' ? [[ui.sort?'Sortierte Projekte':'Projekte',list]] :
      data.repos.map(r=>[r.name,list.filter(p=>p.repo.id===r.id)]).filter(row=>row[1].length);
    return `<div class="overview" data-layout-mode="${ui.layout}">
      ${heading(ui.scope==='alle'?'Projektübersicht':scopeName(),projectControls())}${summaryStrip(s)}${selections()}
      ${sets.map(([name,group])=>`<section class="project-group">
        <div class="group-titles"><h2>${esc(name)}</h2><span>Ziel und nächster Schritt</span><span>Zum Ziel</span><span>Agents</span></div>
        <div class="goal-list">${group.map(projectRow).join('')}</div>
      </section>`).join('')}
      ${when(!list.length,empty('Keine Projekte passen zu diesem Filter.','empty','<button class="text-btn" type="button" data-action="reset-projects">Alle anzeigen</button>'))}
    </div>`;
  }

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
  function filters(choices, heading, selected = ui.filter) {
    return `<nav class="filters" aria-label="${esc(heading)}">${choices.map(([key, title, size]) =>
      `<a href="${localLink(ui.view, key)}"${selected === key ? ' aria-current="true"' : ''}>
        ${esc(title)}${size == null ? '' : `<span>${size}</span>`}</a>`).join('')}</nav>`;
  }
  const columns = {
    you:'Bei dir', issue:'Hindernisse', todo:'Offen', doing:'In Arbeit', review:'In Prüfung', unklar:'Stand prüfen', done:'Erledigt'
  };
  const areas={ziel:'Zum Ziel', neben:'Parallel', spaeter:'Später', klaeren:'Stand unbestätigt', erledigt:'Erledigt'};
  const taskState = i => i.unsicher || i.sicht==='klaeren' ? status('unklar') :
    i.sicht==='spaeter' && !['pausiert','geplant'].includes(i.status) ? status('geplant') : status(i.status);
  const scopeText = i => i.sicht==='ziel' ? goalOf(i)?.titel || areas.ziel : areas[i.sicht];
  function card(i, source = 'timeline') {
    const parent=parentOf(i), goal=goalOf(i), pid=projectOf(i), agent=data.agents.find(a=>a.id===i.aid);
    const owner=agent?.titel || i.wer || parent?.wer, thread=i.tid ? i : parent;
    const ctx = source === 'board' ? context(pid,scopeText(i)) : '';
    const action = data.fragen.find(q=>q.id===i.frage && ask(q));
    const head=`<span class="entry-main">
      ${ctx}<span class="entry-title">${esc(i.titel)}</span>
      <span class="entry-meta">${taskState(i)}
        ${when(owner && owner.toLowerCase()!=='du' && !i.unsicher && current(i), `<span class="by ${agent && active(agent) ? 'doing-now' : ''}">${icon('agents',14)}${esc(owner)}</span>`)}
        ${when(i.belegt,`<span class="entry-date">${proof(i)}</span>`)}
      </span></span>`;
    const actions=[
      i.bearbeiter ? t3({tid:i.bearbeiter,env:i.bearbeiterEnv},'Zum Auftrag') : '',
      thread?.tid && thread.tid!==i.bearbeiter ? t3(thread,'Quelle in T3') : '',
      source === 'board' ? `<a class="link" href="${taskLink(i)}">Zur Aufgabe ${icon('arrow',15)}</a>` : '',
      action ? `<a class="link" href="${focusLink(action,'antworten')}">Zur Frage ${icon('arrow',15)}</a>` : ''
    ].join('');
    return disclosure(i,head,[
      ['Einordnung',esc(scopeText(i))],['Teil von',esc(parent?.titel)],['Quelle',esc(i.quelle)],['Belegt',i.belegt?proof(i):''],
      [i.unsicher?'Damals':'Zuständig',esc(owner)],['Letzter Status',i.unsicher?esc(statusOf(i.status)[0]):''],
      [i.unsicher?'Frühere Notiz':'Notiz',esc(i.notiz)],['Projekt',esc(projectName(pid))],
      ['Damals geplant',goal && goal.erreicht ? esc(goal.titel) : '']
    ],actions,'task');
  }

  function stack(key,name,rows,render,note='',open=false) {
    if (!rows.length) return '';
    const state=open ? `data-shut="${esc(key)}"${ui.expanded.has(key)?'':' open'}` : expanded(key);
    return `<details class="stack panel" ${state}>
      <summary>${icon('down',16)}<span>${esc(name)}</span><span class="num">${rows.length}</span>${when(note,`<small>${esc(note)}</small>`)}</summary>
      <div class="stack-body">${rows.map(x=>render(x)).join('')}</div>
    </details>`;
  }
  function line(m) {
    const p=projects.get(m.projekt);
    const closed=!!m.erreicht;
    const rest=p.tasks.filter(i=>i.sicht==='ziel' && goalOf(i)?.id===m.id).sort(byPriority);
    const recorded=p.tasks.filter(i=>i.sicht==='erledigt' && goalOf(i)?.id===m.id).sort(recentOrder);
    const proofText=closed ? esc(m.quelle) : m.quelle ? `${esc(m.quelle)} · ${proof(m)}` : proof(m);
    const headline=closed ? (m.abgeloest?'Plan überholt':m.typ==='release'?'Veröffentlicht':'Ziel erreicht')+' · '+dateFull(m.erreicht)+' Uhr' :
      (m.typ==='release'?'Bis zur Veröffentlichung':m.typ==='betrieb'?'Laufende Verbesserung':'Zum Arbeitsziel');
    const end=m.wann || (m.typ==='release'?'Veröffentlichung noch offen':'Abschluss noch offen');
    const action=closed ? '' : rest.length ? `<div class="steps">${rest.map(i=>card(i)).join('')}</div>` :
      `<p class="unassigned">${m.umfangOffen ? 'Derzeit keine verbindliche Liste mit Voraussetzungen.' : 'Keine offenen Schritte belegt. Der Abschluss ist noch nicht bestätigt.'}</p>`;
    return `<section data-id="${esc(m.id)}" data-phase="${esc(m.id)}" class="goal-detail panel${closed?(m.abgeloest?' superseded':' reached'):''}">
      <header><div class="kicker">${icon(closed?(m.abgeloest?'clock':'done'):'flag',16)}${esc(headline)}</div>
       <div class="goal-title"><h2>${esc(m.titel)}</h2>${closed?'':stepState(m,rest)}</div>
       <p>${esc(m.erklaerung || m.ergebnis)}</p>
       <div class="evidence">${when(m.unsicher,`<b class="uncertain">Stand prüfen</b>`)}<span>${proofText}</span>${m.tid?t3(m,'Quelle'):''}</div>
      </header>
      ${when(m.teilweise && !closed,`<p class="partial-release">${icon('issue',15)} Teilweise veröffentlicht · ${esc(Object.entries(m.teilweise||{}).map(([k,v])=>k+' '+v).join(' · '))}. Der übrige Umfang ist noch offen.</p>`)}
      ${action}
      ${when(!closed,`<footer class="cut">${icon('flag',17)}<strong>${esc(end)}</strong>
        ${when(rest.length,`<span>${label(rest.length,'Schritt offen','Schritte offen')}</span>`)}
      </footer>`)}
      ${stack('shipped-'+m.id,closed?'Nachweise zum Ziel':'Schon übernommen',recorded,card)}
    </section>`;
  }
  function team(p) {
    if (!p.active.length && !p.waiting.length && !p.agents.some(a=>a.lage==='unbekannt'))return '';
    const rows=p.active.map(a=>`<a class="doing-line" href="${focusLink(a,'agents')}">${icon(a.kind?'sub':'agents',15)}<span>${esc(a.titel)}</span><small>${esc([a.modell,a.ort].filter(Boolean).join(' · '))}</small>${icon('right',13)}</a>`);
    return `<section class="team panel"><header><h2>${rows.length?'Wer gerade arbeitet':'Agents'}</h2>${agentLink(p)}</header>
      ${rows.slice(0,4).join('')}
      <a class="link" href="${href(p.id,'agents')}">${rows.length>4 ? 'Alle '+rows.length+' aktiven Agents' : 'Zu den Agents'}${p.waiting.length && rows.length ? ' · '+label(p.waiting.length,'wartet','warten') : ''} ${icon('arrow',14)}</a></section>`;
  }
  function timeline(s) {
    const p=projects.get(ui.scope);
    if (!p) return overview(s);
    const more=p.tasks.filter(i=>i.sicht==='erledigt' && !goalOf(i)).sort(recentOrder);
    const past=p.milestones.filter(m=>m!==p.next && m.erreicht);
    const activeGoals=p.milestones.filter(m=>m===p.next || !m.erreicht);
    const versions=versionLabel(p);
    const group=items.get(ui.focus.slice(1));
    const focusGroup=group && !group.status && group.projekt===p.id ? `<div class="panel" data-id="${esc(group.id)}">${disclosure({...group,id:'group-'+group.id},`<b>${esc(group.titel)}</b>`,[],childrenOf(group).map(i=>`<a class="link" href="${taskLink(i)}">${esc(i.titel)}</a>`).join(''))}</div>` : '';
    const notes=data.fragen.filter(q=>q.projekt===p.id && q.sicht==='hinweis');
    return `<div class="project-detail">
     ${heading(p.name,`<a class="link" href="${localLink('kanban')}">${icon('kanban',16)}Kanban ${icon('arrow',14)}</a>`)}
     ${when(versions,`<div class="feed-line">${p.versions.some(feedWarning)?icon('issue',15):icon('check',15)}<b>${p.versions.some(feedWarning)?'Update-Stand':'Im Download'}</b>${versions}</div>`)}
     ${focusGroup}
     <div class="detail-grid"><div class="primary">
     ${activeGoals.length ? activeGoals.map(line).join('') : empty('Kein bestätigtes Ziel für dieses Projekt.','flag')}
     ${stack('side-'+p.id,p.next?.erreicht?'Weitere Arbeiten':'Parallel in Arbeit',p.side.sort(recentOrder),card,p.next?.erreicht?'':'Kein Hindernis für dieses Ziel',true)}
     ${stack('later-'+p.id,'Später',p.tasks.filter(i=>i.sicht==='spaeter').sort(recentOrder),card)}
     ${stack('old-'+p.id,'Stand unbestätigt',p.tasks.filter(i=>i.sicht==='klaeren').sort(recentOrder),card,'Ältere Punkte ohne aktuellen Nachweis')}
     ${stack('prev-'+p.id,'Frühere Ziele',past.reverse(),line)}
     ${stack('done-'+p.id,'Weitere erledigte Aufgaben',more,card)}
     </div><aside class="project-aside">
     ${when(p.questions.length,`<section class="need panel"><h2>Bei dir <span class="num">${p.questions.length}</span></h2>
      ${p.questions.map(q=>`<a href="${focusLink(q,'antworten')}">${esc(q.text)}${icon('right',15)}</a>`).join('')}</section>`)}
     ${team(p)}
     ${stack('notes-'+p.id,'Hinweise',notes,question)}
     ${!p.versions.length?'':`<section class="source-list panel"><h2>Versionen</h2>${p.versions.map(v=>`<div><span>${esc(v.kanal)} ${esc(v.version || '–')}</span><small class="${feedWarning(v)?'uncertain':''}">${v.fehler?'Abruf fehlgeschlagen':v.seiteFehler?'Seite ungeprüft':v.abweichung?'Seite '+esc(v.seiteVersion):esc(stamp(v.abruf))}</small></div>`).join('')}
     ${when(p.versions.some(v=>v.seiteVersion) && !p.versions.some(feedWarning),'<p>Update und Downloadseite stimmen überein.</p>')}</section>`}
     </aside></div></div>`;
  }
  function kanban({tasks}) {
    const key=ui.filter;
    const focus=['spaeter','klaeren','done','neben','ziel'].includes(key);
    const defaultList=tasks.filter(current);
    const chosen=focus ? tasks.filter(i=>i.sicht===(key==='done'?'erledigt':key)) : defaultList;
    const rows=chosen.slice().sort((a,b)=>a.sicht==='ziel' && b.sicht==='neben'?-1:b.sicht==='ziel' && a.sicht==='neben'?1:0);
    const which=i=>i.unsicher?'unklar':type(i);
    const byColumn=Object.entries(columns).map(([k,t])=>[k,t,rows.filter(i=>which(i)===k)]).filter(x=>x[2].length);
    const tabs=[['','Aktuell',defaultList.length],...Object.entries(areas).map(([id,name])=>[id==='erledigt'?'done':id,name,count(tasks,i=>i.sicht===id)])];
    const head=heading('Kanban','',ui.scope==='alle'?'Alle Projekte':scopeName())+filters(tabs,'Aufgabenbereich',focus?key:'');
    if (!rows.length)return head+empty('Keine Aufgaben in diesem Bereich.','kanban');
    const singles=['you','issue','niemand','gesperrt','offen','doing','review','todo','unklar'];
    if (['spaeter','klaeren','done'].includes(key) || singles.includes(key)) {
      const shown=focus?rows:rows.filter(i=>key==='offen'?which(i)==='todo':which(i)===key || i.status===key);
      return head+`<div class="cards">${shown.sort(recentOrder).map(i=>card(i,'board')).join('')}</div>`;
    }
    const board=byColumn.map(([k,name,list])=>`<section class="col tone-${k}" data-col="${k}" aria-label="${esc(name)}">
      <h2><i></i>${esc(name)}<span>${list.length}</span></h2>${list.map(i=>card(i,'board')).join('')}</section>`).join('');
    return head+`<div class="board" data-columns="${byColumn.length}" style="--cols:${byColumn.length}" tabindex="0" role="region" aria-label="Kanban-Spalten">${board}</div>`;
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
      q.tid ? t3(q, ask(q) ? 'Antworten in T3' : 'Quelle in T3') : '',
      `<a class="link" href="${href(q.projekt, 'timeline')}">Zum Projekt ${icon('arrow', 15)}</a>`
    ].join('');
    return disclosure(q, head, [['Quelle', esc(q.quelle||q.wo)], ['Belegt', q.belegt?proof(q):''], ['Notiz', esc(q.notiz)]], actions, 'question');
  }
  function answers({questions,ids}) {
    const all=data.fragen.filter(q=>ids.has(q.projekt));
    const groupsFound=Object.entries(groups).map(([k,t])=>[k,t,questions.filter(q=>q.gruppe===k).sort(byTime)]).filter(x=>x[2].length);
    const sections=groupsFound.filter(x=>!ui.filter||x[0]===ui.filter).map(([key,title,qs])=>
      `<section class="answer-section"><h2>${icon(qGlyphs[key],18)}${title}<span class="num">${qs.length}</span></h2>
      <div class="question-list panel">${qs.map(question).join('')}</div></section>`).join('');
    const extra=[['hinweis','Hinweise'],['spaeter','Ohne Eile'],['alt','Ältere und abgelaufene Fragen'],['erledigt','Geklärt']].map(([key,title])=>
      stack('questions-'+key,title,all.filter(q=>q.sicht===key).sort(recentOrder),question)).join('');
    return heading('Fragen an dich','',scopeName())+
      (groupsFound.length>1 || ui.filter ? filters([['','Alle offenen',questions.length],...groupsFound.map(([k,t,l])=>[k,t,l.length])],'Fragen filtern'):'')+
      (sections ? `<div class="answers">${sections}</div>`:empty('Hier wartet gerade keine Frage auf dich.'))+
      (extra ? `<div class="extras">${extra}</div>`:'');
  }

  const agentStates={laeuft:'Aktiv',wartet:'Wartet',ruht:'Ruht',fertig:'Beendet',unbekannt:'Unbekannt'};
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
        <div class="agent-title">${depth||a.kind?icon('sub',16):''}<div>${t3(a,a.titel)}${context(a.projekt,detail)}</div></div>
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
      `<p class="agent-note">Aktiv sind laufende Aufträge in T3. Wartende Aufträge zählen getrennt. Beendete Läufe sind bis zu acht Stunden sichtbar.${extra?' '+label(extra,'weiterer aktiver Auftrag ist','weitere aktive Aufträge sind')+' keinem dieser Projekte zugeordnet.':''}</p>`;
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
          i.sicht, scopeText(i), i.status ? statusOf(i.status)[0] : ''], i.unsicher?'unklar':i.sicht==='spaeter'?'geplant':i.status);
    }
    for (const m of data.meilensteine) {
      add(m.projekt, 'Meilenstein', 'flag', m.titel, focusLink(m,'timeline'), [m.wann, m.erklaerung, m.notiz]);
    }
    for (const f of data.fragen) {
      add(f.projekt, ({frage:'Frage',alt:'Frühere Frage',hinweis:'Hinweis',spaeter:'Ohne Eile',erledigt:'Geklärt'})[f.sicht] || 'Frage', 'antworten', f.text, focusLink(f,'antworten'), [f.wo, f.erklaerung, f.frist, f.notiz]);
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
    const alias=ui.view==='timeline' && ui.focus && data.verweise?.[ui.focus.slice(1)];
    if (typeof alias==='string' && (items.has(alias)||goals.has(alias))) ui.focus='@'+alias;
    const allowed = {kanban: ['all','ziel','neben','spaeter','klaeren',...Object.keys(columns),'niemand','gesperrt','offen'],
      agents: Object.keys(agentStates), antworten: Object.keys(groups)};
    ui.filter = allowed[ui.view]?.includes(part) ? part : '';
    if(ui.focus.startsWith('@')) {
      const id=ui.focus.slice(1);
      const record=ui.view==='antworten' ? data.fragen.find(q=>q.id===id) : ui.view==='agents' ? data.agents.find(a=>a.id===id) : items.get(id)||goals.get(id);
      if (record && projectOf(record)) ui.scope=projectOf(record);
    }
    const p = projects.get(ui.scope);
    if (p) ui.branches[p.repo.id] = true;
    ui.revealDone = false;
    if (ui.focus.startsWith('@')) {
      const id = ui.focus.slice(1);
      const i = items.get(id);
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
    const sub = age>15 || data.sync?.rechner?.fehler ? `Letzte Momentaufnahme · ${stamp(f.stand)}` : `Stand ${at} · ${label(running, 'Lauf aktiv', 'Läufe aktiv')} · ${label(waiting,'wartet','warten')} · für alle Projekte`;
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
    const name = ['data-preview','data-fold','data-sort','data-layout','id'].find(k => control.hasAttribute(k));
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
      const initial = ['agents','questions','progress','latest'].includes(key);
      if (ui.desc !== initial) {ui.sort = '';ui.desc = false;return;}
      ui.desc = !ui.desc;
    } else ui.desc = ['agents','questions','progress','latest'].includes(key);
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
    else if (d.action === 'sources') { $('stand').click(); $('stand').focus({preventScroll:true}); }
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
          if (previous) {index(previous);draw();}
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
