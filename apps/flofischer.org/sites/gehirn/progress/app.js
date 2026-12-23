"use strict";
(function () {
  var D = null;
  var S = { scope: "alle", view: "timeline", auf: {}, erledigte: true, kanbanFertig: false, offen: {}, q: "" };
  try { var g = JSON.parse(localStorage.getItem("brett-ui") || "{}"); S.auf = g.auf || {}; if (g.erledigte === false) S.erledigte = false; } catch (e) {}
  function merken() { try { localStorage.setItem("brett-ui", JSON.stringify({ auf: S.auf, erledigte: S.erledigte })); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var ST = {
    fertig: ["Erledigt", "ok"], gelandet: ["Auf main", "ok"], pruefung: ["In Prüfung", "check"], eingereiht: ["Eingereiht", "check"],
    arbeit: ["In Arbeit", "run"], du: ["Wartet auf dich", "du"], niemand: ["Niemand dran", "bad"], gesperrt: ["Gesperrt", "bad"],
    geplant: ["Geplant", "idle"], offen: ["Offen", "idle"], pausiert: ["Pausiert", "idle"],
    laeuft: ["Rechnet", "run"], wartet: ["Wartet", "idle"], still: ["Still", "du"], ruht: ["Ruht", "idle"]
  };
  var kl = function (s) { return (ST[s] || [s, "idle"])[1]; };
  var st = function (s) { var x = ST[s] || [s, "idle"]; return '<span class="st ' + x[1] + '">' + esc(x[0]) + "</span>"; };
  var fertig = function (s) { return s === "fertig" || s === "gelandet"; };

  var I = {
    chev: '<svg class="chev2" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    side: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flag: '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3.5 14V2.5M3.5 3h8l-1.8 3 1.8 3h-8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2.2l6.2 11H1.8z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/><path d="M8 6.5v3M8 11.6v.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M8 4.8V8l2.2 1.4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13 9.5A5.5 5.5 0 016.5 3a5.5 5.5 0 106.5 6.5z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/></svg>'
  };

  function t3(tid, text, env) {
    if (!tid) return esc(text);
    return '<a href="t3-thread://v2/' + esc(env || D.env) + "/" + esc(tid) + '" title="In T3 öffnen">' + esc(text) + "</a>";
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function avatar(wer) {
    if (!wer) return "";
    if (/^du$/i.test(wer)) return '<span class="avatar me">Du</span>';
    var w = wer.replace(/^[-\s]+/, "").split(/[\s:,+-]+/).filter(Boolean);
    var ini = ((w[0] || "?")[0] + ((w[1] || "")[0] || "")).toUpperCase();
    return '<span class="avatar" style="background:var(--p' + (1 + hash(wer) % 6) + ')">' + esc(ini) + "</span>";
  }

  // ---------- Index ----------
  var PJ = {}, REPO = {};
  function index() {
    PJ = {}; REPO = {};
    D.repos.forEach(function (r) { REPO[r.id] = r; r.projekte.forEach(function (p) { PJ[p.id] = { p: p, repo: r }; }); });
  }
  var dot = function (pid) { return '<span class="dot" style="background:var(--p' + ((PJ[pid] && PJ[pid].p.farbe) || 0) + ')" aria-hidden="true"></span>'; };
  function scopePids() {
    if (S.scope === "alle") return Object.keys(PJ);
    if (REPO[S.scope]) return REPO[S.scope].projekte.map(function (p) { return p.id; });
    return PJ[S.scope] ? [S.scope] : Object.keys(PJ);
  }
  var kids = function (id) { return D.items.filter(function (i) { return i.in === id; }); };
  var parent = function (i) { return i.in ? D.items.find(function (x) { return x.id === i.in; }) : null; };
  var pidOf = function (i) { var e = parent(i); return e ? e.projekt : i.projekt; };
  var leaves = function (pids) { return D.items.filter(function (i) { return i.status && pids.indexOf(pidOf(i)) >= 0; }); };
  var msOf = function (i) { var e = parent(i) || i; return e.vor ? D.meilensteine.find(function (m) { return m.id === e.vor; }) : null; };
  var msSorted = function (pid) { return D.meilensteine.filter(function (m) { return m.projekt === pid; }).sort(function (a, b) { return (a.reihe || 9) - (b.reihe || 9); }); };
  function under(top) { var r = []; top.forEach(function (i) { if (i.status) r.push(i); else r = r.concat(kids(i.id)); }); return r; }

  function bar(items) {
    return '<div class="bar" aria-hidden="true">' + ["ok", "check", "run", "du", "bad", "idle"].map(function (k) {
      var n = items.filter(function (i) { return kl(i.status) === k; }).length;
      return n ? '<i class="' + k + '" style="flex:' + n + '"></i>' : "";
    }).join("") + "</div>";
  }

  // ---------- Karte ----------
  function body(o, facts) {
    var dl = facts.filter(function (f) { return f[1]; }).map(function (f) { return "<dt>" + f[0] + "</dt><dd>" + f[1] + "</dd>"; }).join("");
    return '<div class="card-body"' + (S.offen[o.id] ? "" : " hidden") + ">" +
      (o.erklaerung ? "<p>" + esc(o.erklaerung) + "</p>" : '<p class="none">Für diese Karte gibt es noch keine Erklärung.</p>') +
      (dl ? '<dl class="facts">' + dl + "</dl>" : "") + "</div>";
  }
  function card(i, ctx) {
    var k = kl(i.status), m = msOf(i), e = parent(i), pid = pidOf(i);
    var open = !!S.offen[i.id];
    return '<article class="card s-' + k + (i.optional ? " opt" : "") + (open ? " open" : "") + '" data-id="' + esc(i.id) + '">' +
      '<div class="card-head" role="button" tabindex="0" aria-expanded="' + open + '">' +
      (ctx ? '<div class="ctx">' + ctx + "</div>" : "") +
      '<div class="card-row">' + st(i.status) + (i.optional ? '<span class="tag">optional</span>' : "") + '<span class="sp"></span>' + I.chev + "</div>" +
      '<div class="card-title">' + esc(i.titel) + "</div>" +
      ((i.wer || i.notiz) ? '<div class="card-meta">' + (i.wer ? '<span class="who">' + avatar(i.wer) + esc(i.wer) + "</span>" : "") + (i.notiz && !open ? "<span>" + esc(i.notiz) + "</span>" : "") + "</div>" : "") +
      "</div>" +
      body(i, [["Zuständig", i.wer ? t3(i.tid || (e && e.tid), i.wer, i.env) : ""], ["Notiz", esc(i.notiz || "")], ["Teil von", e ? esc(e.titel) : ""],
        ["Ziel", m ? esc(m.titel) + " · " + esc(m.wann) : "später, ohne Termin"], ["Projekt", PJ[pid] ? esc(PJ[pid].repo.name + " › " + PJ[pid].p.name) : ""]]) +
      "</article>";
  }
  function group(gr) {
    var ks = kids(gr.id), auf = ks.filter(function (k) { return !fertig(k.status); }), zu = ks.filter(function (k) { return fertig(k.status); });
    var open = !!S.offen[gr.id];
    var h = '<section class="group' + (open ? " open" : "") + '" data-id="' + esc(gr.id) + '">' +
      '<div class="card-head" role="button" tabindex="0" aria-expanded="' + open + '">' +
      '<div class="card-row"><span class="group-title">' + esc(gr.titel) + '</span><span class="sp"></span>' + I.chev + "</div>" +
      '<div class="card-meta">' + (gr.wer ? '<span class="who">' + avatar(gr.wer) + esc(gr.wer) + "</span>" : "") + "</div>" +
      '<div class="progress">' + bar(ks) + "<span><b style=\"color:var(--fg)\">" + zu.length + "</b> von " + ks.length + " erledigt</span></div></div>" +
      body(gr, [["Zuständig", gr.wer ? t3(gr.tid, gr.wer, gr.env) : ""], ["Notiz", esc(gr.notiz || "")]]);
    if (auf.length) h += '<div class="kids">' + auf.map(function (k) { return card(k); }).join("") + "</div>";
    if (zu.length && S.erledigte) {
      var offenZu = zu.filter(function (k) { return S.offen[k.id]; });
      h += '<div class="done-row"><span>Erledigt</span>' + zu.map(function (k) {
        var tt = k.titel.replace(/^F\d+\w?\s+/, ""), kurz = tt.length > 34 ? tt.slice(0, 32) + "…" : tt;
        return '<button class="done-chip" data-open="' + esc(k.id) + '" title="' + esc(k.titel) + '">✓ ' + esc(kurz) + "</button>";
      }).join("") + "</div>";
      if (offenZu.length) h += '<div class="kids">' + offenZu.map(function (k) { return card(k); }).join("") + "</div>";
    }
    return h + "</section>";
  }

  // ---------- Timeline ----------
  function lanes(top, first) {
    var vis = top.filter(function (i) {
      if (S.erledigte) return true;
      return i.status ? !fertig(i.status) : kids(i.id).some(function (k) { return !fertig(k.status); });
    });
    var nrs = Array.from(new Set(vis.map(function (i) { return i.ebene || 1; }))).sort(function (a, b) { return a - b; });
    return nrs.map(function (n, idx) {
      var row = vis.filter(function (i) { return (i.ebene || 1) === n; });
      row.sort(function (a, b) { return (a.status ? 1 : 0) - (b.status ? 1 : 0); });
      var label = idx === 0 ? (first === "spaeter" ? "Ohne feste Reihenfolge" : first ? "Jetzt, gleichzeitig" : "Gleichzeitig") : "Danach";
      return '<div class="lane' + (idx === 0 && first === true ? " now" : "") + '"><div class="lane-label">' + label + (row.length > 1 ? ' <span class="hint">' + row.length + " Stränge gleichzeitig</span>" : "") + "</div>" +
        '<div class="cards">' + row.map(function (i) { return i.status ? card(i) : group(i); }).join("") + "</div></div>";
    }).join("");
  }
  function milestone(m, top) {
    var all = under(top), done = all.filter(function (i) { return fertig(i.status); }).length;
    var nie = all.filter(function (i) { return kl(i.status) === "bad"; }).length;
    var du = all.filter(function (i) { return i.status === "du"; }).length;
    var open = !!S.offen[m.id];
    return '<div class="ms" data-id="' + esc(m.id) + '"><div class="ms-line"><button class="ms-flag" data-ms="' + esc(m.id) + '" aria-expanded="' + open + '">' + I.flag + esc(m.titel) + "</button>" +
      '<span class="ms-rule"></span><span class="ms-when">' + esc(m.wann) + "</span></div>" +
      '<div class="ms-sub"><span class="ms-when-m">' + esc(m.wann) + "</span>" + bar(all) + "<span><b>" + done + "</b> von " + all.length + " erledigt</span>" +
      (du ? '<span style="color:var(--du)">' + du + " bei dir</span>" : "") + (nie ? '<span class="warn">' + nie + " ohne Zuständigen</span>" : "") + "</div>" +
      (open ? '<div class="ms-body"><p>' + (m.erklaerung ? esc(m.erklaerung) : "Für diesen Meilenstein gibt es noch keine Erklärung.") + "</p></div>" : "") + "</div>";
  }
  function projTimeline(pid, kurz) {
    var ms = msSorted(pid), top = D.items.filter(function (i) { return i.projekt === pid && !i.in; });
    if (!ms.length && !top.length) return "";
    var info = PJ[pid];
    var h = '<section class="proj-sec">' + (kurz ? '<div class="proj-head"><h2>' + dot(pid) + esc(info.p.name) + '</h2><span style="color:var(--muted);font-size:12.5px">' + esc(info.repo.name) + "</span>" +
      '<a class="link" href="#' + esc(pid) + '/timeline">Ganze Timeline →</a></div>' : "") + '<div class="track">';
    (kurz ? ms.slice(0, 1) : ms).forEach(function (m, n) { var t = top.filter(function (i) { return i.vor === m.id; }); h += lanes(t, n === 0) + milestone(m, t); });
    var sp = top.filter(function (i) { return !i.vor; });
    if (!kurz && sp.length) h += '<div class="later">Später, ohne Termin</div>' + lanes(sp, "spaeter");
    if (kurz && !ms.length) h += lanes(top, "spaeter");
    return h + "</div></section>";
  }
  function overviewCards(pids) {
    return '<div class="overview">' + pids.map(function (pid) {
      var ms = msSorted(pid)[0], top = D.items.filter(function (i) { return i.projekt === pid && !i.in; });
      var all = under(ms ? top.filter(function (i) { return i.vor === ms.id; }) : top);
      if (!all.length && !ms) return "";
      var done = all.filter(function (i) { return fertig(i.status); }).length;
      var fr = D.fragen.filter(function (f) { return f.projekt === pid; }).length;
      var nie = all.filter(function (i) { return kl(i.status) === "bad"; }).length;
      return '<a class="ov" href="#' + esc(pid) + '/timeline"><div class="ov-head">' + dot(pid) + esc(PJ[pid].repo.name) + " › " + esc(PJ[pid].p.name) + "</div>" +
        '<div><div class="ov-ms">' + esc(ms ? ms.titel : "Kein Release geplant") + '</div><div class="ov-when">' + esc(ms ? ms.wann : "") + "</div></div>" +
        bar(all) + '<div class="ov-foot"><span>' + done + " / " + all.length + " erledigt</span>" + (fr ? '<span class="du">' + fr + " Fragen an dich</span>" : "") + (nie ? '<span class="bad">' + nie + " ohne Zuständigen</span>" : "") + "</div></a>";
    }).join("") + "</div>";
  }
  function timeline() {
    var pids = scopePids(), one = pids.length === 1;
    var tb = '<div class="toolbar"><label class="switch"><input type="checkbox" id="t-erl"' + (S.erledigte ? " checked" : "") + "> Erledigtes zeigen</label>" +
      "<span>Oben ist jetzt. Nebeneinander heißt gleichzeitig. Die dicke Linie ist das Release. Karten antippen für die Erklärung.</span></div>";
    if (one) return tb + (projTimeline(pids[0], false) || '<p class="empty">Hier ist nichts geplant.</p>');
    return tb + overviewCards(pids) + '<div class="section-title">Nächstes Release je Projekt</div>' + pids.map(function (p) { return projTimeline(p, true); }).join("");
  }

  // ---------- Kanban ----------
  function kanban() {
    var pids = scopePids(), it = leaves(pids), multi = pids.length > 1;
    var COLS = [["Wartet auf dich", ["du"], "du"], ["Niemand dran", ["niemand", "gesperrt"], "bad"], ["Offen", ["offen", "geplant", "pausiert"], "idle"],
      ["In Arbeit", ["arbeit"], "run"], ["In Prüfung", ["pruefung", "eingereiht"], "check"], ["Erledigt", ["fertig", "gelandet"], "ok"]];
    var cols = COLS.filter(function (c) { return c[0] !== "Erledigt" || S.kanbanFertig; }).map(function (c) {
      var k = it.filter(function (i) { return c[1].indexOf(i.status) >= 0; });
      if (!k.length && c[2] !== "idle" && c[2] !== "run") return "";
      return '<div class="col"><div class="col-head"><span class="st ' + c[2] + '"></span>' + c[0] + ' <span class="n">' + k.length + "</span></div>" + k.map(function (i) {
        var e = parent(i), m = msOf(i), pid = pidOf(i);
        var ctx = (multi ? dot(pid) + esc(PJ[pid].p.name) + " · " : "") + (m ? esc(m.titel) : "später") + (e ? " · " + esc(e.titel) : "");
        return card(i, ctx);
      }).join("") + "</div>";
    }).join("");
    return '<div class="toolbar"><label class="switch"><input type="checkbox" id="k-fertig"' + (S.kanbanFertig ? " checked" : "") + "> Spalte „Erledigt“ zeigen</label></div>" + '<div class="board">' + cols + "</div>";
  }

  // ---------- Antworten ----------
  function frage(f) {
    var open = !!S.offen[f.id];
    return '<article class="card' + (f.gruppe === "heute" ? " s-du" : "") + (open ? " open" : "") + '" data-id="' + esc(f.id) + '"><div class="card-head" role="button" tabindex="0" aria-expanded="' + open + '">' +
      '<div class="card-row"><span class="ctx">' + dot(f.projekt) + esc(PJ[f.projekt].repo.name + " › " + PJ[f.projekt].p.name) + "</span>" + (f.frist ? '<span class="deadline">bis ' + esc(f.frist) + "</span>" : "") + '<span class="sp"></span>' + I.chev + "</div>" +
      '<div class="card-title">' + esc(f.text) + "</div></div>" +
      body(f, [["Wo", f.wo ? (f.tid ? t3(f.tid, f.wo, f.env) : '<span class="mono">' + esc(f.wo) + "</span>") : ""]]) + "</article>";
  }
  function antworten() {
    var pids = scopePids(), fr = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; });
    var G = [["heute", "Heute, mit Frist"], ["schnell", "In fünf Minuten erledigt"], ["entscheiden", "Entscheiden, nicht eilig"], ["testen", "Selbst ausprobieren"]];
    var h = G.map(function (g) {
      var l = fr.filter(function (f) { return f.gruppe === g[0]; });
      if (!l.length) return "";
      return '<div class="q-group"><h3>' + g[1] + ' <span class="n">' + l.length + '</span></h3><div class="q-list">' + l.map(frage).join("") + "</div></div>";
    }).join("");
    return h ? '<div class="qs">' + h + "</div>" : '<p class="empty">Hier wartet gerade nichts auf dich.</p>';
  }

  // ---------- Suche (über alles, auch Erledigtes) ----------
  function norm(x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss"); }
  function suche() {
    var w = norm(S.q).split(/\s+/).filter(Boolean);
    var hit = function (parts) { var t = norm(parts.join(" ")); return w.every(function (x) { return t.indexOf(x) >= 0; }); };
    var it = D.items.filter(function (i) { var e = parent(i); return hit([i.titel, i.erklaerung, i.notiz, i.wer, e && e.titel]); });
    it.sort(function (a, b) { return (fertig(a.status) ? 1 : 0) - (fertig(b.status) ? 1 : 0); });
    var fr = D.fragen.filter(function (f) { return hit([f.text, f.erklaerung, f.wo]); });
    var ag = D.agents.filter(function (a) { return hit([a.titel, a.tut, a.wartet]); });
    var n = it.length + fr.length + ag.length;
    var h = '<p class="search-sum">' + n + (n === 1 ? " Treffer" : " Treffer") + " für „" + esc(S.q.trim()) + "“, in allen Projekten, auch erledigte</p>";
    if (fr.length) h += '<div class="section-title">Fragen an dich</div><div class="q-list">' + fr.map(frage).join("") + "</div>";
    if (it.length) h += '<div class="section-title">Karten</div><div class="hits">' + it.map(function (i) {
      var e = parent(i), pid = pidOf(i), ctx = dot(pid) + esc(PJ[pid] ? PJ[pid].repo.name + " › " + PJ[pid].p.name : "") + (e ? " › " + esc(e.titel) : "");
      if (i.status) return card(i, ctx);
      return '<article class="card' + (S.offen[i.id] ? " open" : "") + '" data-id="' + esc(i.id) + '"><div class="card-head" role="button" tabindex="0" aria-expanded="' + !!S.offen[i.id] + '"><div class="ctx">' + ctx + '</div><div class="card-row"><span class="tag">Gruppe, ' + kids(i.id).length + ' Teile</span><span class="sp"></span>' + I.chev + '</div><div class="card-title">' + esc(i.titel) + "</div></div>" +
        body(i, [["Zuständig", i.wer ? t3(i.tid, i.wer, i.env) : ""], ["Notiz", esc(i.notiz || "")], ["Teile", esc(kids(i.id).map(function (k) { return k.titel; }).join(" · "))]]) + "</article>";
    }).join("") + "</div>";
    if (ag.length) h += '<div class="section-title">Agents</div><div class="hits">' + ag.map(function (a) {
      return '<div class="card"><div class="card-head"><div class="card-row">' + st(a.lage) + '<span class="sp"></span><span class="when">' + esc(a.zuletzt || "") + '</span></div><div class="card-title">' + t3(a.tid, a.titel, a.env) + '</div><div class="card-meta"><span>' + esc(a.tut || "") + "</span></div></div></div>";
    }).join("") + "</div>";
    return '<div class="search-res">' + h + (n ? "" : '<p class="empty">Nichts gefunden. Probier ein anderes Wort, zum Beispiel nur den Anfang.</p>') + "</div>";
  }

  // ---------- Agents ----------
  function agents() {
    var pids = scopePids();
    var b = D.agents.filter(function (a) { return !a.chef; }).map(function (c) {
      var ks = D.agents.filter(function (a) { return a.chef === c.id && pids.indexOf(a.projekt) >= 0; });
      if (pids.indexOf(c.projekt) < 0 && !ks.length) return "";
      return '<div class="chief"><div class="chief-head"><h3>' + dot(c.projekt) + t3(c.tid, c.titel, c.env) + "</h3>" + st(c.lage) + '<span class="when">' + esc(c.zuletzt || "") + "</span>" +
        '<span class="sub">' + esc(c.tut) + (c.wartet ? " · wartet auf " + esc(c.wartet) : "") + "</span></div>" +
        (ks.length ? '<div class="kid kid-head"><span>Subagent</span><span>Macht gerade</span><span>Wartet auf</span><span>Stand</span><span style="text-align:right">Zuletzt</span></div>' : "") +
        ks.map(function (k) {
          return '<div class="kid"><span class="t">' + t3(k.tid, k.titel, k.env) + '</span><span class="d">' + esc(k.tut) + '</span><span class="w">' + esc(k.wartet || "–") + "</span>" + st(k.lage) + '<span class="z">' + esc(k.zuletzt || "") + "</span></div>";
        }).join("") + "</div>";
    }).filter(Boolean);
    return b.length ? '<div class="agents">' + b.join("") + "</div>" : '<p class="empty">Hier arbeitet gerade kein Agent.</p>';
  }

  // ---------- Seitenleiste, Kopf ----------
  function counts(pids) {
    var fr = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; }).length;
    var nie = leaves(pids).filter(function (i) { return i.status === "niemand"; }).length;
    return (fr ? '<span class="cnt du" title="' + fr + ' Fragen an dich">' + fr + "</span>" : "") + (nie ? '<span class="cnt bad" title="' + nie + ' ohne Zuständigen">' + nie + "</span>" : "");
  }
  function tree() {
    var h = '<ul><li><button class="node repo home" data-s="alle"><span class="nm">Überblick</span>' + counts(Object.keys(PJ)) + "</button></li>";
    D.repos.forEach(function (r) {
      var auf = S.auf[r.id] !== false;
      h += '<li><button class="node repo" data-s="' + esc(r.id) + '"><span class="chev" data-toggle="' + esc(r.id) + '" data-open="' + auf + '" title="Auf- und zuklappen">' + I.side + '</span><span class="nm">' + esc(r.name) + "</span>" +
        counts(r.projekte.map(function (p) { return p.id; })) + "</button>";
      if (auf) h += "<ul>" + r.projekte.map(function (p) { return '<li><button class="node proj" data-s="' + esc(p.id) + '">' + dot(p.id) + '<span class="nm">' + esc(p.name) + "</span>" + counts([p.id]) + "</button></li>"; }).join("") + "</ul>";
      h += "</li>";
    });
    $("baum").innerHTML = h + '</ul><div class="side-foot">Gelb: Fragen an dich · Rot: niemand dran</div>';
    Array.prototype.forEach.call($("baum").querySelectorAll(".node"), function (b) { b.setAttribute("aria-current", String(b.dataset.s === S.scope)); });
  }
  function names() {
    if (S.scope === "alle") return ["", "Überblick"];
    if (REPO[S.scope]) return ["Repo", REPO[S.scope].name];
    var x = PJ[S.scope]; return x ? [x.repo.name, x.p.name] : ["", "Überblick"];
  }
  function age() {
    var min = Math.round((Date.now() - new Date(D.stand).getTime()) / 60000);
    var t = new Date(D.stand).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" });
    return { min: min, text: "Stand " + t + (min >= 1 ? " · vor " + (min < 90 ? min + " Min." : Math.round(min / 60) + " Std.") : "") };
  }
  function alerts() {
    var pids = scopePids(), h = [], a = age();
    if (D.pflege) h.push('<div class="alert du">' + I.clock + "<div><b>Hinweis:</b> " + esc(D.pflege) + "</div></div>");
    if (a.min > 40) h.push('<div class="alert bad">' + I.warn + "<div><b>Nicht aktuell.</b> Seit " + a.min + " Minuten keine Aktualisierung. Die Pflege hängt vielleicht.</div></div>");
    var heute = D.fragen.filter(function (f) { return f.gruppe === "heute" && pids.indexOf(f.projekt) >= 0; });
    if (heute.length && S.view !== "antworten") h.push('<div class="alert du">' + I.clock + "<div><b>" + heute.length + (heute.length === 1 ? " Sache wartet" : " Sachen warten") + " heute auf dich</b>" +
      (heute.some(function (f) { return f.frist; }) ? ", die erste bis " + esc(heute.filter(function (f) { return f.frist; }).map(function (f) { return f.frist; }).sort()[0]) : "") + '. <a href="#' + esc(S.scope) + '/antworten">Zu den Antworten</a></div></div>');
    var nie = leaves(pids).filter(function (i) { return i.status === "niemand"; });
    if (nie.length) h.push('<div class="alert bad">' + I.warn + "<div><b>An " + nie.length + (nie.length === 1 ? " Aufgabe arbeitet" : " Aufgaben arbeitet") + " niemand:</b> " + esc(nie.map(function (i) { return i.titel; }).join(" · ")) + "</div></div>");
    var still = D.agents.filter(function (x) { return x.lage === "still" && pids.indexOf(x.projekt) >= 0; });
    if (still.length) h.push('<div class="alert">' + I.moon + "<div><b>Kein Lebenszeichen:</b> " + still.map(function (x) { return t3(x.tid, x.titel, x.env) + " seit " + esc(x.zuletzt); }).join(", ") + "</div></div>");
    $("hinweise").innerHTML = h.join("");
  }

  function draw() {
    if (!D) return;
    tree();
    var n = names();
    $("titel").textContent = n[1];
    $("crumb").textContent = n[0];
    var a = age();
    $("stand").className = "fresh" + (a.min > 40 ? " old" : "");
    $("stand").innerHTML = '<span class="fresh-dot"></span><span>' + esc(a.text) + "</span>";
    var pids = scopePids();
    $("n-antw").textContent = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; }).length || "";
    Array.prototype.forEach.call($("reiter").querySelectorAll("button"), function (b) { b.setAttribute("aria-selected", String(b.dataset.v === S.view)); });
    alerts();
    var V = { timeline: timeline, kanban: kanban, antworten: antworten, agents: agents };
    var y = window.scrollY;
    if (S.q.trim()) { $("titel").textContent = "Suche"; $("crumb").textContent = ""; }
    $("inhalt").innerHTML = S.q.trim() ? suche() : (V[S.view] || timeline)();
    window.scrollTo(0, y);
    document.title = n[1] + " · Progress";
  }

  // ---------- Bedienung ----------
  function readHash() { var h = decodeURIComponent(location.hash.replace(/^#/, "")).split("/"); S.scope = h[0] || "alle"; S.view = h[1] || "timeline"; }
  function go(scope, view) { location.hash = scope + "/" + view; }
  window.addEventListener("hashchange", function () { readHash(); draw(); closeNav(); window.scrollTo(0, 0); });

  $("baum").addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle]");
    if (t) { e.stopPropagation(); var id = t.dataset.toggle; S.auf[id] = S.auf[id] === false; merken(); tree(); return; }
    var b = e.target.closest(".node"); if (b) { var war = S.q; suchAus(); if (war && b.dataset.s === S.scope) draw(); go(b.dataset.s, S.view); }
  });
  $("reiter").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var war = S.q; suchAus(); if (war && b.dataset.v === S.view) draw(); go(S.scope, b.dataset.v); });
  function toggle(id) { if (S.offen[id]) delete S.offen[id]; else S.offen[id] = true; draw(); }
  $("inhalt").addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var chip = e.target.closest("[data-open]"); if (chip) { toggle(chip.dataset.open); return; }
    var ms = e.target.closest("[data-ms]"); if (ms) { toggle(ms.dataset.ms); return; }
    var head = e.target.closest(".card-head"); if (!head) return;
    var c = head.parentElement; if (c && c.dataset.id) toggle(c.dataset.id);
  });
  $("inhalt").addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("card-head")) { e.preventDefault(); toggle(e.target.parentElement.dataset.id); }
  });
  $("inhalt").addEventListener("change", function (e) {
    if (e.target.id === "t-erl") { S.erledigte = e.target.checked; merken(); draw(); }
    if (e.target.id === "k-fertig") { S.kanbanFertig = e.target.checked; draw(); }
  });
  var sinp = $("suche"), sT = 0;
  sinp.addEventListener("input", function () { clearTimeout(sT); sT = setTimeout(function () { S.q = sinp.value; draw(); window.scrollTo(0, 0); }, 120); });
  sinp.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { sinp.blur(); closeNav(); }
    if (e.key === "Escape") { sinp.value = ""; S.q = ""; draw(); sinp.blur(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== sinp && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); sinp.focus(); sinp.select(); }
  });
  function suchAus() { if (S.q) { S.q = ""; sinp.value = ""; } }
  function closeNav() { $("side").classList.remove("open"); $("schleier").hidden = true; $("menue").setAttribute("aria-expanded", "false"); }
  $("menue").addEventListener("click", function () { var o = !$("side").classList.contains("open"); $("side").classList.toggle("open", o); $("schleier").hidden = !o; $("menue").setAttribute("aria-expanded", String(o)); });
  $("schleier").addEventListener("click", closeNav);

  function load() {
    if (window.__BRETT) { D = window.__BRETT; index(); draw(); return Promise.resolve(); }
    return fetch("brett.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { var neu = !D || d.stand !== D.stand; D = d; index(); if (neu) draw(); })
      .catch(function (e) { if (!D) $("inhalt").innerHTML = '<p class="empty">Daten konnten nicht geladen werden (' + esc(e.message) + ").</p>"; });
  }
  readHash();
  load();
  setInterval(load, 2 * 60 * 1000);
  setInterval(function () { if (D) { var a = age(); $("stand").className = "fresh" + (a.min > 40 ? " old" : ""); $("stand").lastChild.textContent = a.text; } }, 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
})();
