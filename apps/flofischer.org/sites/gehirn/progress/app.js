"use strict";
(function () {
  var D = null;
  var zustand = { scope: "alle", view: "timeline", auf: {}, erledigte: true, kanbanFertig: false };
  try { var gem = JSON.parse(localStorage.getItem("brett-ui") || "{}"); zustand.auf = gem.auf || {}; if (gem.erledigte === false) zustand.erledigte = false; } catch (e) {}
  function merken() { try { localStorage.setItem("brett-ui", JSON.stringify({ auf: zustand.auf, erledigte: zustand.erledigte })); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var ST = {
    fertig: ["erledigt", "ok"], gelandet: ["auf main", "ok"], pruefung: ["in Prüfung", "check"], eingereiht: ["eingereiht", "check"],
    arbeit: ["in Arbeit", "run"], du: ["wartet auf dich", "du"], niemand: ["niemand dran", "bad"], gesperrt: ["gesperrt", "bad"],
    geplant: ["geplant", "idle"], offen: ["offen", "idle"], pausiert: ["pausiert", "idle"],
    laeuft: ["rechnet", "run"], wartet: ["wartet", "idle"], still: ["still", "du"], ruht: ["ruht", "idle"]
  };
  var klasse = function (s) { return (ST[s] || [s, "idle"])[1]; };
  var chip = function (s) { var x = ST[s] || [s, "idle"]; return '<span class="chip c-' + x[1] + '">' + esc(x[0]) + "</span>"; };
  var istFertig = function (s) { return s === "fertig" || s === "gelandet"; };

  function link(tid, text, env) {
    if (!tid) return esc(text);
    return '<a href="t3-thread://v2/' + esc(env || D.env) + "/" + esc(tid) + '" title="In T3 öffnen">' + esc(text) + "</a>";
  }

  // ---- Index ----
  var PJ = {}, REPO = {};
  function indizieren() {
    PJ = {}; REPO = {};
    D.repos.forEach(function (r) { REPO[r.id] = r; r.projekte.forEach(function (p) { PJ[p.id] = { p: p, repo: r }; }); });
  }
  var farbe = function (pid) { return "var(--p" + ((PJ[pid] && PJ[pid].p.farbe) || 0) + ")"; };
  var pdot = function (pid) { return '<span class="pdot" style="background:' + farbe(pid) + '" aria-hidden="true"></span>'; };
  function projekteImScope() {
    if (zustand.scope === "alle") return Object.keys(PJ);
    if (REPO[zustand.scope]) return REPO[zustand.scope].projekte.map(function (p) { return p.id; });
    return PJ[zustand.scope] ? [zustand.scope] : Object.keys(PJ);
  }
  var kinderVon = function (id) { return D.items.filter(function (i) { return i.in === id; }); };
  var projektVon = function (i) { if (i.in) { var e = D.items.find(function (x) { return x.id === i.in; }); return e ? e.projekt : null; } return i.projekt; };
  var elter = function (i) { return i.in ? D.items.find(function (x) { return x.id === i.in; }) : null; };
  function blaetter(pids) {
    return D.items.filter(function (i) { return pids.indexOf(projektVon(i)) >= 0 && i.status; });
  }
  function msVon(i) { var e = elter(i) || i; return e.vor ? D.meilensteine.find(function (m) { return m.id === e.vor; }) : null; }

  // ---- Leiste ----
  function zaehl(pids) {
    var fr = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; }).length;
    var nie = blaetter(pids).filter(function (i) { return i.status === "niemand"; }).length;
    return (fr ? '<span class="badge du" title="Fragen an dich">' + fr + "</span>" : "") + (nie ? '<span class="badge bad" title="niemand dran">' + nie + "</span>" : "");
  }
  function leiste() {
    var h = '<ul><li><button class="knoten repo" data-s="alle"><span class="pfeil"></span><span class="nm">Überblick</span>' + zaehl(Object.keys(PJ)) + "</button></li>";
    D.repos.forEach(function (r) {
      var auf = zustand.auf[r.id] !== false;
      h += '<li><button class="knoten repo" data-s="' + esc(r.id) + '"><span class="pfeil" data-auf="' + auf + '" data-toggle="' + esc(r.id) + '">▸</span><span class="nm">' + esc(r.name) + "</span>" +
        zaehl(r.projekte.map(function (p) { return p.id; })) + "</button>";
      if (auf) {
        h += "<ul>" + r.projekte.map(function (p) {
          return '<li><button class="knoten proj" data-s="' + esc(p.id) + '">' + pdot(p.id) + '<span class="nm">' + esc(p.name) + "</span>" + zaehl([p.id]) + "</button></li>";
        }).join("") + "</ul>";
      }
      h += "</li>";
    });
    $("baum").innerHTML = h + "</ul>";
    Array.prototype.forEach.call($("baum").querySelectorAll(".knoten"), function (b) { b.setAttribute("aria-current", String(b.dataset.s === zustand.scope)); });
  }

  // ---- Timeline ----
  function balken(items) {
    var reihen = ["ok", "check", "run", "du", "bad", "idle"];
    return '<div class="balken" aria-hidden="true">' + reihen.map(function (k) {
      var n = items.filter(function (i) { return klasse(i.status) === k; }).length;
      return n ? '<i class="b-' + k + '" style="flex:' + n + '"></i>' : "";
    }).join("") + "</div>";
  }
  function karte(i, mitProjekt) {
    var k = klasse(i.status);
    return '<div class="karte s-' + k + (i.optional ? " opt" : "") + '"><div class="zeile">' + chip(i.status) + (i.optional ? '<span class="chip c-idle">optional</span>' : "") + "</div>" +
      '<span class="t">' + esc(i.titel) + "</span>" +
      (mitProjekt ? '<span class="w">' + mitProjekt + "</span>" : "") +
      (i.wer ? '<span class="w">' + link(i.tid, i.wer, i.env) + "</span>" : "") +
      (i.notiz ? '<span class="n">' + esc(i.notiz) + "</span>" : "") + "</div>";
  }
  function gruppe(g) {
    var ks = kinderVon(g.id);
    var offen = ks.filter(function (k) { return !istFertig(k.status); });
    var fertig = ks.filter(function (k) { return istFertig(k.status); });
    var breite = Math.min(Math.max(offen.length, 1), 5) * 188 + 26;
    var h = '<div class="gruppe" style="flex:1 1 ' + breite + 'px"><div class="gruppe-kopf"><span class="t">' + esc(g.titel) + "</span>" +
      (g.wer ? '<span class="w">' + link(g.tid, g.wer, g.env) + "</span>" : "") +
      '<span class="fort">' + balken(ks) + "<span>" + fertig.length + " von " + ks.length + " erledigt</span>" + (g.notiz ? " · " + esc(g.notiz) : "") + "</span></div>";
    if (offen.length) h += '<div class="kinder">' + offen.map(function (k) { return karte(k); }).join("") + "</div>";
    if (fertig.length && zustand.erledigte) {
      h += '<div class="erledigt-zeile">Erledigt: ' + fertig.map(function (k) {
        var kurz = (k.titel.match(/^(F\d+\w?)\b/) || [])[1] || k.titel;
        return '<span class="p" title="' + esc(k.titel) + '">' + esc(kurz.length > 26 ? kurz.slice(0, 24) + "…" : kurz) + "</span>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function ebenen(top) {
    var sicht = top.filter(function (i) {
      if (zustand.erledigte) return true;
      if (i.status) return !istFertig(i.status);
      return kinderVon(i.id).some(function (k) { return !istFertig(k.status); });
    });
    var nrn = Array.from(new Set(sicht.map(function (i) { return i.ebene || 1; }))).sort(function (a, b) { return a - b; });
    return nrn.map(function (n, idx) {
      var row = sicht.filter(function (i) { return (i.ebene || 1) === n; });
      row.sort(function (a, b) { return (a.status ? 1 : 0) - (b.status ? 1 : 0); });
      return (idx ? '<div class="ebene-linie">danach</div>' : "") +
        '<div class="ebene">' + row.map(function (i) { return i.status ? karte(i) : gruppe(i); }).join("") + "</div>";
    }).join("");
  }
  function alleUnter(top) { var r = []; top.forEach(function (i) { if (i.status) r.push(i); else r = r.concat(kinderVon(i.id)); }); return r; }
  function timelineProjekt(pid, nurNaechster) {
    var ms = D.meilensteine.filter(function (m) { return m.projekt === pid; }).sort(function (a, b) { return (a.reihe || 9) - (b.reihe || 9); });
    var top = D.items.filter(function (i) { return i.projekt === pid && !i.in; });
    if (!ms.length && !top.length) return "";
    var info = PJ[pid];
    var h = '<section class="projekt"><div class="projekt-kopf">' + (nurNaechster ? '<h2>' + pdot(pid) + esc(info.repo.name) + " › " + esc(info.p.name) + "</h2>" : "");
    if (nurNaechster && (ms.length > 1 || top.some(function (i) { return !i.vor; })))
      h += '<a class="weiter" href="#' + esc(pid) + '/timeline">ganze Timeline →</a>';
    h += '</div><div class="gleisbild">';
    var liste = nurNaechster ? ms.slice(0, 1) : ms;
    liste.forEach(function (m) {
      var t = top.filter(function (i) { return i.vor === m.id; });
      var alle = alleUnter(t);
      var fertig = alle.filter(function (i) { return istFertig(i.status); }).length;
      h += ebenen(t) +
        '<div class="meilenstein" role="separator"><span class="marke-ms">' + esc(m.titel) + '</span><span class="linie"></span><span class="wann">' + esc(m.wann) + "</span>" +
        '<span class="fort">' + balken(alle) + "<span>" + fertig + " von " + alle.length + " erledigt" +
        (alle.filter(function (i) { return i.status === "niemand"; }).length ? ' · <b style="color:var(--bad)">' + alle.filter(function (i) { return i.status === "niemand"; }).length + " ohne Zuständigen</b>" : "") +
        "</span></span></div>";
    });
    if (!nurNaechster) {
      var sp = top.filter(function (i) { return !i.vor; });
      if (sp.length) h += '<div class="spaeter-linie">Später, ohne Meilenstein</div>' + ebenen(sp);
    } else if (!ms.length) {
      h += '<div class="spaeter-linie">Kein Meilenstein geplant</div>' + ebenen(top);
    }
    return h + "</div></section>";
  }
  function timeline() {
    var pids = projekteImScope();
    var einzeln = pids.length === 1;
    var werkzeug = '<div class="werkzeug"><label><input type="checkbox" id="t-erl"' + (zustand.erledigte ? " checked" : "") + "> Erledigtes zeigen</label>" +
      "<span>Oben ist jetzt. Was nebeneinander steht, läuft gleichzeitig. Dünne Linie: danach. Dicke Linie: Release.</span></div>";
    var teile = pids.map(function (p) { return timelineProjekt(p, !einzeln); }).filter(Boolean);
    return werkzeug + (teile.join("") || '<p class="leer">Hier ist nichts geplant.</p>');
  }

  // ---- Kanban ----
  function kanban() {
    var pids = projekteImScope();
    var it = blaetter(pids);
    var SP = [
      ["Wartet auf dich", ["du"]], ["Niemand dran", ["niemand", "gesperrt"]], ["Offen", ["offen", "geplant", "pausiert"]],
      ["In Arbeit", ["arbeit"]], ["In Prüfung", ["pruefung", "eingereiht"]], ["Erledigt", ["fertig", "gelandet"]]
    ];
    var mehrere = pids.length > 1;
    var spalten = SP.filter(function (s) { return s[0] !== "Erledigt" || zustand.kanbanFertig; }).map(function (s) {
      var k = it.filter(function (i) { return s[1].indexOf(i.status) >= 0; });
      if (!k.length && (s[0] === "Niemand dran" || s[0] === "Wartet auf dich")) return "";
      return '<div class="spalte"><h3>' + s[0] + " <span>" + k.length + "</span></h3>" + k.map(function (i) {
        var e = elter(i), m = msVon(i), pid = projektVon(i);
        var ctx = '<div class="ctx">' + (mehrere ? pdot(pid) + esc(PJ[pid].p.name) : "") + (e ? (mehrere ? " · " : "") + esc(e.titel) : "") +
          (m ? ' <span class="ms">' + esc(m.titel) + "</span>" : ' <span class="ms">später</span>') + "</div>";
        return karte(i).replace('<div class="zeile">', ctx + '<div class="zeile">');
      }).join("") + "</div>";
    }).join("");
    return '<div class="werkzeug"><label><input type="checkbox" id="k-fertig"' + (zustand.kanbanFertig ? " checked" : "") + "> Spalte „Erledigt“ zeigen</label></div>" +
      '<div class="kanban">' + spalten + "</div>";
  }

  // ---- Antworten ----
  function antworten() {
    var pids = projekteImScope();
    var fr = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; });
    var G = [["heute", "Heute, mit Frist"], ["schnell", "In 5 Minuten erledigt"], ["entscheiden", "Entscheiden, nicht eilig"], ["testen", "Selbst testen"]];
    var h = G.map(function (g) {
      var l = fr.filter(function (f) { return f.gruppe === g[0]; });
      if (!l.length) return "";
      return '<div class="korb ' + g[0] + '"><h3>' + g[1] + " <span>" + l.length + "</span></h3><ul>" + l.map(function (f) {
        return "<li><div class=\"meta\">" + pdot(f.projekt) + esc(PJ[f.projekt].repo.name + " › " + PJ[f.projekt].p.name) + (f.frist ? '<span class="frist">bis ' + esc(f.frist) + "</span>" : "") + "</div>" +
          "<span>" + esc(f.text) + "</span>" + (f.wo ? '<span class="wo' + (/[\/~]/.test(f.wo) ? " mono" : "") + '">' + link(f.tid, f.wo, f.env) + "</span>" : "") + "</li>";
      }).join("") + "</ul></div>";
    }).join("");
    return h ? '<div class="koerbe">' + h + "</div>" : '<p class="leer">Hier wartet nichts auf dich.</p>';
  }

  // ---- Agents ----
  function agents() {
    var pids = projekteImScope();
    var chefs = D.agents.filter(function (a) { return !a.chef; });
    var bloecke = chefs.map(function (c) {
      var ks = D.agents.filter(function (a) { return a.chef === c.id && pids.indexOf(a.projekt) >= 0; });
      if (pids.indexOf(c.projekt) < 0 && !ks.length) return "";
      var rows = ks.length ? '<div class="tab-wrap"><table><thead><tr><th>Subagent</th><th>Macht gerade</th><th>Wartet auf</th><th>Stand</th><th>Zuletzt</th></tr></thead><tbody>' + ks.map(function (k) {
        return '<tr><td class="tt">' + link(k.tid, k.titel, k.env) + "</td><td>" + esc(k.tut) + "</td><td>" + esc(k.wartet || "–") + "</td><td>" + chip(k.lage) + '</td><td class="zt">' + esc(k.zuletzt || "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" : "";
      return '<div class="chefblock"><div class="ck"><h3>' + pdot(c.projekt) + link(c.tid, c.titel, c.env) + "</h3>" + chip(c.lage) +
        '<span class="muted" style="font-size:13px;color:var(--muted)">' + (ks.length ? ks.length + " Subagents" : "ohne Subagents") + " · zuletzt " + esc(c.zuletzt || "?") + "</span>" +
        '<span class="rolle">' + esc(c.tut) + (c.wartet ? " · wartet auf: " + esc(c.wartet) : "") + "</span></div>" + rows + "</div>";
    }).filter(Boolean);
    return bloecke.join("") || '<p class="leer">Hier arbeitet gerade kein Agent.</p>';
  }

  // ---- Kopf, Hinweise ----
  function scopeName() {
    if (zustand.scope === "alle") return "Überblick";
    if (REPO[zustand.scope]) return REPO[zustand.scope].name;
    var x = PJ[zustand.scope]; return x ? x.repo.name + " › " + x.p.name : "Überblick";
  }
  function alter() {
    var min = Math.round((Date.now() - new Date(D.stand).getTime()) / 60000);
    var d = new Date(D.stand);
    var t = d.toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
    return { min: min, text: "Stand " + t + (min >= 1 ? " · vor " + (min < 90 ? min + " min" : Math.round(min / 60) + " h") : "") };
  }
  function hinweise() {
    var pids = projekteImScope();
    var h = [];
    var a = alter();
    if (a.min > 45) h.push('<div class="hinweis bad alt"><b>Veraltet</b>Seit ' + a.min + " min nicht aktualisiert. Der Pflege-Lauf hängt vielleicht.</div>");
    var heute = D.fragen.filter(function (f) { return f.gruppe === "heute" && pids.indexOf(f.projekt) >= 0; });
    if (heute.length) h.push('<div class="hinweis du"><b>' + heute.length + " heute</b>" + esc(heute.map(function (f) { return f.frist ? "bis " + f.frist : null; }).filter(Boolean).join(", ") || "mit Frist") + ' · <a href="#' + esc(zustand.scope) + '/antworten">ansehen</a></div>');
    var nie = blaetter(pids).filter(function (i) { return i.status === "niemand"; });
    if (nie.length) h.push('<div class="hinweis bad"><b>Niemand dran</b>' + esc(nie.map(function (i) { return i.titel; }).join(" · ")) + "</div>");
    var still = D.agents.filter(function (x) { return x.lage === "still" && pids.indexOf(x.projekt) >= 0; });
    if (still.length) h.push('<div class="hinweis du"><b>Still</b>' + still.map(function (x) { return link(x.tid, x.titel, x.env) + " seit " + esc(x.zuletzt); }).join(", ") + "</div>");
    $("hinweise").innerHTML = h.join("");
  }

  function zeichnen() {
    if (!D) return;
    leiste();
    $("titel").textContent = scopeName();
    $("menue-txt").textContent = scopeName();
    var a = alter();
    $("stand").textContent = a.text;
    $("stand").className = "stand" + (a.min > 45 ? " alt" : "");
    var pids = projekteImScope();
    var nAntw = D.fragen.filter(function (f) { return pids.indexOf(f.projekt) >= 0; }).length;
    $("n-antw").textContent = nAntw || "";
    Array.prototype.forEach.call($("reiter").querySelectorAll("button"), function (b) { b.setAttribute("aria-selected", String(b.dataset.v === zustand.view)); });
    hinweise();
    var V = { timeline: timeline, kanban: kanban, antworten: antworten, agents: agents };
    $("inhalt").innerHTML = (V[zustand.view] || timeline)();
    document.title = scopeName() + " · Progress";
  }

  // ---- Routing ----
  function ausHash() {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")).split("/");
    zustand.scope = h[0] || "alle";
    zustand.view = h[1] || "timeline";
  }
  function gehe(scope, view) { location.hash = (scope || zustand.scope) + "/" + (view || zustand.view); }
  window.addEventListener("hashchange", function () { ausHash(); zeichnen(); navZu(); });

  $("baum").addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle]");
    if (t) { e.stopPropagation(); zustand.auf[t.dataset.toggle] = !(zustand.auf[t.dataset.toggle] !== false); merken(); leiste(); return; }
    var b = e.target.closest(".knoten"); if (b) gehe(b.dataset.s, zustand.view);
  });
  $("reiter").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) gehe(zustand.scope, b.dataset.v); });
  $("inhalt").addEventListener("change", function (e) {
    if (e.target.id === "t-erl") { zustand.erledigte = e.target.checked; merken(); zeichnen(); }
    if (e.target.id === "k-fertig") { zustand.kanbanFertig = e.target.checked; zeichnen(); }
  });
  function navZu() { $("nav").classList.remove("offen"); $("schleier").hidden = true; $("menue").setAttribute("aria-expanded", "false"); }
  $("menue").addEventListener("click", function () { var o = !$("nav").classList.contains("offen"); $("nav").classList.toggle("offen", o); $("schleier").hidden = !o; $("menue").setAttribute("aria-expanded", String(o)); });
  $("schleier").addEventListener("click", navZu);

  function laden() {
    if (window.__BRETT) { D = window.__BRETT; indizieren(); zeichnen(); return Promise.resolve(); }
    return fetch("brett.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status); return r.json();
    }).then(function (d) { D = d; indizieren(); zeichnen(); }).catch(function (e) {
      if (!D) $("inhalt").innerHTML = '<p class="leer">Daten konnten nicht geladen werden (' + esc(e.message) + "). Seite neu laden.</p>";
    });
  }
  ausHash();
  laden();
  setInterval(laden, 3 * 60 * 1000);
  setInterval(function () { if (D) { var a = alter(); $("stand").textContent = a.text; } }, 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) laden(); });
})();
