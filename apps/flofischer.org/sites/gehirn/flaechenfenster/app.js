// Flächenfenster – klickbares Mockup, Runde 4 (statisch, ohne Build). Englische UI wie im Lab; deutsche Texte
// nur im violetten Mockup-Rahmen (Leiste oben, Notizen, Vorschlag-Marken).
// Regeln, gegen die jedes Teil geprüft ist: Wiki › Designsystem, Elementbaum (Listen), Menüs und Popups,
// Eingabefeld, Mauszeiger, Arbeitsfenster; Lab › list.css, work.css, button.css, menu.css, listSelection.ts.
(() => {
  const D = window.DATA;
  // numbers.ts: no grouping, decimal point, real minus, never „−0“.
  const num = (v, d = 0) => (v < 0 && Math.abs(v).toFixed(d) !== (0).toFixed(d) ? '−' : '') + Math.abs(v).toFixed(d);
  // compactCount (surfaceModel.ts): 1284512 → „1.28 M“, 41200 → „41.2 k“.
  const compact = (n) => (n >= 1e6 ? num(n / 1e6, 2) + ' M' : n >= 1e4 ? num(n / 1e3, 1) + ' k' : num(n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const uniq = (a) => [...new Set(a)];
  const ic = (body) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  const I = {
    mountain: ic('<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>'),
    undo: ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: ic('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    x: ic('<path d="M18 6 6 18M6 6l12 12"/>'),
    detach: ic('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4M2 8h20M6 4v4"/>'),
    plus: ic('<path d="M5 12h14M12 5v14"/>'),
    focus: ic('<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/>'),
    pen: ic('<path d="M12 20h9"/><path d="M16.4 3.6a2 2 0 0 1 2.8 2.8L7 18.6 3 20l1.4-4z"/>'),
    crosshair: ic('<circle cx="12" cy="12" r="10"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>'),
    // One icon per element type, the one the element has in the tree (ElementsPanel.tsx TYPE_ICON).
    pin: ic('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
    spline: ic('<circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 17A12 12 0 0 1 17 5"/>'),
    cloud: ic('<path d="M4 5h.1m6-2h.1m7 3h.1m4 5h.1m-8-2h.1m-6 2h.1m-4 5h.1m8 0h.1m7 1h.1m-4 4h.1m-9-1h.1" stroke-width="2.6"/>'),
    chev: '<svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    more: '<svg class="i sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    up: ic('<path d="m18 15-6-6-6 6"/>'),
    down: ic('<path d="m6 9 6 6 6-6"/>'),
    check: '<svg class="i sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    trash: ic('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
    layers: ic('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>'),
    listcheck: ic('<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>'),
  };
  const RI = {
    points: ic('<g fill="currentColor" stroke="none"><circle cx="5" cy="15" r="2"/><circle cx="11" cy="7" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="13" cy="19" r="2"/></g>'),
    breakline: ic('<path d="M3 18 9 8l5 7 7-10"/><rect x="7.5" y="6.5" width="3" height="3" fill="currentColor" stroke="none"/><rect x="12.5" y="13.5" width="3" height="3" fill="currentColor" stroke="none"/>'),
    formline: ic('<path d="M3 16c4-9 7-9 9-4s5 5 9-4" stroke-dasharray="3.2 3.2"/>'),
    boundary: ic('<path d="m12 3 8.5 6.2-3.3 10.3H6.8L3.5 9.2Z"/>'),
    hole: ic('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m12 8 4 3-1.5 5h-5L8 11Z" stroke-dasharray="2.6 2.4"/>'),
    none: '',
  };
  const RL = { points: 'Points', breakline: 'Breakline', formline: 'Form line', boundary: 'Boundary', hole: 'Hole', none: '—' };
  const USE = { points: 'Use as points', breakline: 'Use as breakline', formline: 'Use as form line', boundary: 'Use as boundary', hole: 'Use as hole' };
  const ROLES = ['points', 'breakline', 'formline', 'boundary', 'hole'];
  const ELEV = ['points', 'breakline', 'formline'];
  const PTS = 'Messpunkte', CLOUD = 'Scan Hauptstraße';
  const lineById = Object.fromEntries(D.lines.map((l) => [l.id, l]));
  const pointById = Object.fromEntries(D.points.map((p) => [p.id, p]));

  // ---- State ---------------------------------------------------------------------------------------
  // The recipe: sources, roles, outline and how each place was resolved (`fx`, keyed by place). A place
  // resolved by a fix remembers the fix (`mk`), so the fix can be shown as applied and taken back.
  const base = () => ({
    name: 'Surface 1', roles: {}, removed: [], added: [], fx: {}, leftOut: [], closed: [], near: {}, nearD: 0.1,
    outline: 'hull', maxEdge: 25, crops: [], cloud: false, outside: false,
  });
  let R = base();
  const U = { undo: [], redo: [] };
  const V = {
    editing: false, sel: [], psel: [], open: new Set(), kinds: {}, more: new Set(), plan: true, view: 'issues', resolved: false,
    mode: 'plan', tool: null, cropDraft: [], closing: false, done: null, aside: false, menu: null, renaming: false,
    busy: false, showV: true, theme: 'dark', notes: false, vb: { plan: null, '3d': null }, hover: [], scn: 'start',
    win: null, sideW: 384, issuesW: 400, adding: true, ctx: 35, box: null, pick: {}, preview: null, lit: [], listFocus: null,
  };
  const vt = (n) => (V.showV ? `<i class="v">V${n}</i>` : '');
  const roleOf = (id) => R.roles[id] || 'none';
  const gone = (id) => R.removed.includes(id);
  const inSet = (l) => l.inSel || R.added.includes(l.id);
  const isSrc = (l) => inSet(l) && !gone(l.id);
  const live = () => D.lines.filter(isSrc);
  const leaveSet = () => new Set([...Object.values(R.fx).flatMap((f) => f.leave || []), ...R.leftOut]);
  const closeSet = () => new Set(R.closed);
  /** Runs `fn` on another recipe (the plan looks ahead on a copy). */
  function on(r, fn) {
    const keep = R;
    R = r;
    try { return fn(); } finally { R = keep; }
  }

  let busyTimer;
  const openOrder = () => check().stages.map((s) => ({ id: s.id, open: s.open.map((p) => p.id) }));
  function change(fn) {
    U.undo.push(JSON.stringify(R));
    U.redo = [];
    R = JSON.parse(JSON.stringify(R));
    const before = openOrder();
    fn(R);
    afterChange(before);
  }
  function afterChange(before) {
    V.preview = null;
    V.lit = [];
    const { stages } = check();
    const known = new Set(stages.flatMap((s) => [...s.open.map((p) => p.id), ...s.resolved.map((x) => x.place.id)]));
    const openNow = new Set(stages.flatMap((s) => s.open.map((p) => p.id)));
    // A selected place is resolved: the next open place of its kind takes its place, then the next kind
    // (IDE quick fix, test explorer „next failure“). A resolved place chosen again stays.
    const wasOpen = (id) => before.some((s) => s.open.includes(id));
    const first = V.psel.find((id) => wasOpen(id) && !openNow.has(id));
    let next = null;
    if (first) {
      const st = before.find((s) => s.open.includes(first));
      const now = stages.find((s) => s.id === st.id);
      if (now) {
        const i = st.open.indexOf(first);
        next = st.open.slice(i + 1).find((id) => openNow.has(id)) || now.open[0]?.id || null;
      }
      if (!next) {
        const k = stages.findIndex((s) => s.id === st.id);
        next = [...stages.slice(k + 1), ...stages.slice(0, Math.max(k, 0))].find((s) => s.open.length)?.open[0]?.id || null;
      }
      V.psel = next ? [next] : [];
      LISTS.iss.st.anchor = LISTS.iss.st.focus = next;
    } else V.psel = V.psel.filter((id) => known.has(id));
    V.sel = V.sel.filter((id) => (id === 'pts' || id === 'cloud' ? !gone(id) && (id !== 'cloud' || R.cloud) : lineById[id] && isSrc(lineById[id])));
    V.busy = true;
    render();
    if (next) zoomPlace(next);
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => { V.busy = false; renderStageChrome(); }, 320);
  }
  function undo() {
    if (!U.undo.length) return;
    U.redo.push(JSON.stringify(R));
    R = JSON.parse(U.undo.pop());
    afterChange([]);
  }
  function redo() {
    if (!U.redo.length) return;
    U.undo.push(JSON.stringify(R));
    R = JSON.parse(U.redo.pop());
    afterChange([]);
  }

  // ---- Geometry (mock: Delaunay of the inputs, clipped; the real one is the constrained TIN) ------
  function delaunay(P) {
    const n = P.length;
    if (n < 3) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const d = Math.max(x1 - x0, y1 - y0) * 20, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const pts = P.map((p) => [p[0], p[1]]).concat([[mx - d, my - d], [mx + d, my - d], [mx, my + d]]);
    const circ = (a, b, c) => {
      const [ax, ay] = pts[a], [bx, by] = pts[b], [cx, cy] = pts[c];
      const dd = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / dd;
      const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / dd;
      return { a, b, c, x: ux, y: uy, r: (ax - ux) ** 2 + (ay - uy) ** 2 };
    };
    let tris = [circ(n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i];
      const bad = [], keep = [];
      for (const t of tris) ((px - t.x) ** 2 + (py - t.y) ** 2 < t.r ? bad : keep).push(t);
      const edges = new Map();
      for (const t of bad)
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
          const k = u < v ? u + ',' + v : v + ',' + u;
          edges.set(k, edges.has(k) ? null : [u, v]);
        }
      tris = keep;
      for (const e of edges.values()) if (e) tris.push(circ(e[0], e[1], i));
    }
    return tris.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
  }
  function hull(P) {
    const p = P.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function inside(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  const boundaryLine = () => live().find((l) => roleOf(l.id) === 'boundary');
  /** The boundary as a closed polygon, if there is one. */
  const boundaryPoly = () => {
    const bl = boundaryLine();
    return bl && (bl.closed || R.closed.includes(bl.id)) ? bl.pts.map((q) => [q[0], q[1]]) : null;
  };
  let gcache = { key: null };
  function geometry() {
    const key = JSON.stringify([R.roles, R.removed, R.added, R.fx, R.leftOut, R.closed, R.outline, R.maxEdge, R.crops]);
    if (gcache.key === key) return gcache.g;
    const leave = leaveSet(), closed = closeSet();
    const verts = [], seen = new Set();
    const add = (x, y, z) => {
      if (z == null) return;
      const k = Math.round(x * 50) + ',' + Math.round(y * 50);
      if (seen.has(k)) return;
      seen.add(k);
      verts.push([x, y, z]);
    };
    if (!gone('pts')) for (const p of D.points) if (p.z != null && !leave.has(p.id)) add(p.x, p.y, p.z);
    for (const l of live()) {
      const r = roleOf(l.id);
      if (l.heightless) continue;
      if (ELEV.includes(r) || r === 'boundary') for (const q of l.pts) add(q[0], q[1], q[2]);
    }
    // Shared points the user chose at crossings (and a pair's mean height).
    for (const f of Object.values(R.fx)) if (f.vz) {
      const k = Math.round(f.vz[0] * 50) + ',' + Math.round(f.vz[1] * 50);
      if (!seen.has(k)) { seen.add(k); verts.push(f.vz); }
    }
    const tris0 = delaunay(verts);
    const bl = boundaryLine();
    let outline = boundaryPoly();
    if (!outline && (R.outline === 'hull' || bl)) outline = hull(verts);
    const holes = live().filter((l) => roleOf(l.id) === 'hole' && (l.closed || closed.has(l.id))).map((l) => l.pts.map((q) => [q[0], q[1]]));
    const useEdge = !bl && R.outline === 'edge';
    const tris = tris0.filter(([a, b, c]) => {
      const A = verts[a], B = verts[b], C = verts[c];
      const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
      if (outline && !inside(outline, cx, cy)) return false;
      if (holes.some((h) => inside(h, cx, cy))) return false;
      if (R.crops.some((cp) => !inside(cp, cx, cy))) return false;
      if (useEdge) for (const [P, Q] of [[A, B], [B, C], [C, A]]) if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) > R.maxEdge) return false;
      return true;
    });
    let a2 = 0, zmin = Infinity, zmax = -Infinity;
    for (const [a, b, c] of tris) {
      const A = verts[a], B = verts[b], C = verts[c];
      a2 += Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2;
      for (const P of [A, B, C]) { zmin = Math.min(zmin, P[2]); zmax = Math.max(zmax, P[2]); }
    }
    const g = { verts, tris, outline, holes, a2, zmin, zmax };
    gcache = { key, g };
    return g;
  }

  // ---- Check: kinds, places and their fixes; the plan ---------------------------------------------
  // One model for the three things Florian asked for (2026-11-06): every option at a place belongs to a
  // fix (`mk`). „This“ applies it to the chosen places, „All n“ to every open place that offers the same
  // fix, the Fixes view lists each fix once with how many places it resolves, and the plan is the fewest
  // fixes that resolve everything. A fix can reach across kinds (Remove Rinne 2 resolves its crossings
  // and its cloud points).
  function crossings(a, b) {
    const out = [];
    for (let i = 0; i < a.pts.length - 1; i++)
      for (let j = 0; j < b.pts.length - 1; j++) {
        const [p1, p2] = [a.pts[i], a.pts[i + 1]], [q1, q2] = [b.pts[j], b.pts[j + 1]];
        const d = (p2[0] - p1[0]) * (q2[1] - q1[1]) - (p2[1] - p1[1]) * (q2[0] - q1[0]);
        if (Math.abs(d) < 1e-9) continue;
        const t = ((q1[0] - p1[0]) * (q2[1] - q1[1]) - (q1[1] - p1[1]) * (q2[0] - q1[0])) / d;
        const u = ((q1[0] - p1[0]) * (p2[1] - p1[1]) - (q1[1] - p1[1]) * (p2[0] - p1[0])) / d;
        if (t <= 0.001 || t >= 0.999 || u <= 0.001 || u >= 0.999) continue;
        const la = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), lb = Math.hypot(q2[0] - q1[0], q2[1] - q1[1]);
        out.push({
          x: p1[0] + t * (p2[0] - p1[0]), y: p1[1] + t * (p2[1] - p1[1]),
          za: p1[2] + t * (p2[2] - p1[2]), zb: q1[2] + u * (q2[2] - q1[2]),
          sa: { d: [t * la, (1 - t) * la], z: [p1[2], p2[2]] }, sb: { d: [u * lb, (1 - u) * lb], z: [q1[2], q2[2]] },
        });
      }
    return out;
  }
  const mid = (l) => {
    const q = l.pts[Math.floor((l.pts.length - 1) / 2)];
    return [q[0], q[1], q[2] ?? D.terrain(q[0], q[1])];
  };
  // Cloud samples beside a breakline (S10: „innerhalb x cm um Bruchkanten“): each one gives the line a
  // false edge. The distance is the recipe's (`nearD`); what lies within it is the issue.
  const SCALE = D.cloudCount / D.cloud.length;
  const nearCache = {};
  function nearOf(l) {
    if (nearCache[l.id]) return nearCache[l.id];
    const out = [];
    D.cloud.forEach(([x, y], i) => {
      let best = Infinity;
      for (let k = 0; k < l.pts.length - 1; k++) {
        const p = l.pts[k], q = l.pts[k + 1];
        const vx = q[0] - p[0], vy = q[1] - p[1], L = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / L));
        best = Math.min(best, Math.hypot(x - p[0] - u * vx, y - p[1] - u * vy));
      }
      if (best <= 0.5) out.push({ i, d: best });
    });
    return (nearCache[l.id] = out);
  }
  const isEdge = (l) => ['breakline', 'formline'].includes(roleOf(l.id));
  /** What the cloud gives: per sample `bad` (the open place it belongs to) or `out` (left out). */
  function cloudState() {
    const bad = new Map(), out = new Set();
    if (!R.cloud || gone('cloud')) return { bad, out };
    const poly = boundaryPoly();
    if (poly) D.cloud.forEach(([x, y], i) => { if (!inside(poly, x, y)) (R.outside ? out.add(i) : bad.set(i, 'outside')); });
    for (const l of live()) {
      if (!isEdge(l)) continue;
      for (const q of nearOf(l)) if (q.d <= R.nearD && !out.has(q.i)) (R.near[l.id] ? (bad.delete(q.i), out.add(q.i)) : bad.has(q.i) || bad.set(q.i, 'near:' + l.id));
    }
    return { bad, out };
  }

  const ccache = new Map();
  function check() {
    const key = JSON.stringify([R.roles, R.removed, R.added, R.fx, R.leftOut, R.closed, R.near, R.nearD, R.cloud, R.outside]);
    const hit = ccache.get(key);
    if (hit) return hit;
    const leave = new Set(R.leftOut), closed = closeSet();
    const stages = [];
    const all = live();
    const hasCloud = R.cloud && !gone('cloud');
    const rmLine = (l) => ({
      mk: 'rm:' + l.id, grp: 3, label: 'Remove ' + l.name, single: true, cut: true, plan: false, rank: 9,
      apply: (r) => { if (!r.removed.includes(l.id)) r.removed.push(l.id); },
    });
    const setRole = (role) => (r, ps) => { for (const q of ps) r.roles[q.line] = role; };

    // Line without role: every role the line can take is a fix; none is ever suggested (the role is
    // the user's, 2026-12-03). A 2D line can only cut.
    {
      const open = [], resolved = [];
      for (const l of all) {
        const role = roleOf(l.id);
        const opts = [];
        if (!l.heightless)
          for (const e of ['breakline', 'formline', 'points']) opts.push({ mk: 'role:' + e, label: USE[e], plan: false, rank: 0, apply: setRole(e) });
        // One boundary line is the outline: a fix of this line only. An open line can cut too —
        // „Open boundary“ then asks to close it.
        opts.push({
          mk: 'role:boundary:' + l.id, label: USE.boundary, mlabel: `${l.name} as boundary`, quiet: !l.closed, plan: false, rank: 0,
          apply: (r) => { for (const k of Object.keys(r.roles)) if (r.roles[k] === 'boundary') delete r.roles[k]; r.roles[l.id] = 'boundary'; },
        });
        opts.push(l.closed
          ? { mk: 'role:hole', label: USE.hole, plan: false, rank: 0, apply: setRole('hole') }
          : { mk: 'role:hole:' + l.id, label: USE.hole, quiet: true, plan: false, rank: 0, apply: setRole('hole') });
        opts.push({
          mk: 'rm-norole', grp: 3, label: 'Remove from surface', mlabel: 'Remove lines without role', cut: true, plan: false, rank: 9,
          apply: (r, ps) => { for (const q of ps) if (!r.removed.includes(q.line)) r.removed.push(q.line); },
        });
        const p = { id: 'role:' + l.id, kind: 'roles', label: l.name, detail: l.heightless ? '2D' : '', line: l.id, at: mid(l), opts };
        if (role === 'none') open.push(p);
        else resolved.push({ place: p, how: RL[role], mk: role === 'boundary' ? 'role:boundary:' + l.id : role === 'hole' && !l.closed ? 'role:hole:' + l.id : 'role:' + role });
      }
      stages.push({ id: 'roles', title: 'Line without role', open, resolved });
    }
    // Open boundary: an open line as boundary or hole cuts nothing until it is closed.
    {
      const open = [], resolved = [];
      for (const l of all.filter((l) => ['boundary', 'hole'].includes(roleOf(l.id)) && !l.closed)) {
        const opts = [{ mk: 'close', label: 'Close between its ends', mlabel: 'Close open boundaries', plan: false, rank: 1,
          apply: (r, ps) => { for (const q of ps) if (!r.closed.includes(q.line)) r.closed.push(q.line); } }];
        if (!l.heightless) opts.push({ mk: 'asbl', label: USE.breakline, mlabel: 'Open boundaries as breaklines', plan: false, rank: 2, apply: setRole('breakline') });
        opts.push({ mk: 'rm-open', grp: 3, label: 'Remove from surface', mlabel: 'Remove open boundaries', cut: true, plan: false, rank: 9,
          apply: (r, ps) => { for (const q of ps) if (!r.removed.includes(q.line)) r.removed.push(q.line); } });
        const p = { id: 'open:' + l.id, kind: 'open', label: l.name, detail: RL[roleOf(l.id)], line: l.id, at: mid(l), opts };
        (closed.has(l.id) ? resolved.push({ place: p, how: 'Closed', mk: 'close' }) : open.push(p));
      }
      if (open.length + resolved.length) stages.push({ id: 'open', title: 'Open boundary', open, resolved });
    }
    // Crossing breaklines: two constraint lines meet away from a shared point. A 2.5D surface has one
    // height there, so both lines share a point (the other one bends to it between its neighbours), or
    // one gives way. Every way is offered; the profile draws what each does.
    {
      const el = all.filter(isEdge);
      const open = [], resolved = [];
      for (let i = 0; i < el.length; i++)
        for (let j = i + 1; j < el.length; j++) {
          const [a, b] = el[i].group === 'Rinne' ? [el[j], el[i]] : [el[i], el[j]];
          // „Height from“ names the specification (as the lab), so „All n“ reaches every crossing it
          // takes part in; two lines of one specification are named themselves.
          const side = (L) => (a.group !== b.group ? { key: 'g:' + L.group, name: L.group, line: L.id } : { key: 'l:' + L.id, name: L.name, line: L.id });
          const sa = side(a), sb = side(b);
          crossings(a, b).forEach((c, k) => {
            const dz = c.zb - c.za;
            if (Math.abs(dz) < 0.005) return;
            const id = `x:${a.id}:${b.id}:${k}`;
            const zs = { [sa.key]: c.za, [sb.key]: c.zb };
            const seg = { [a.id]: c.sa, [b.id]: c.sb };
            const scanZ = D.terrain(c.x, c.y);
            const from = (S) => ({
              mk: 'from:' + S.key, grp: 1, label: `Height from ${S.name}`, hint: num(zs[S.key], 3), plan: true,
              rank: hasCloud ? Math.abs(zs[S.key] - scanZ) : 0,
              apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'from:' + S.key, how: `Height from ${S.name}`, vz: [q.at[0], q.at[1], q.zs[S.key]] }; },
            });
            const brk = (L) => ({
              mk: 'brk:' + L.id, grp: 2, label: `Break ${L.name}`, hint: `${num(seg[L.id].d[0] + seg[L.id].d[1], 1)} m`, cut: true, plan: false, rank: 5,
              apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'brk:' + L.id, how: `${L.name} broken` }; },
            });
            const p = {
              id, kind: 'cross', label: `${a.name} × ${b.name}`, detail: 'Δz ' + num(Math.abs(dz), 3), at: [c.x, c.y, (c.za + c.zb) / 2],
              pair: [a.id, b.id], z: { [a.id]: c.za, [b.id]: c.zb }, zs, seg, names: { [a.id]: a.name, [b.id]: b.name },
              sides: { [sa.key]: a.id, [sb.key]: b.id },
              opts: [
                from(sb), from(sa),
                { mk: 'mid', grp: 1, label: 'Middle height', hint: num((c.za + c.zb) / 2, 3), plan: false, rank: 3,
                  apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'mid', how: 'Middle height', vz: [q.at[0], q.at[1], q.at[2]] }; } },
                brk(a), brk(b), rmLine(a), rmLine(b),
              ],
            };
            if (R.fx[id]) resolved.push({ place: p, how: R.fx[id].how, mk: R.fx[id].mk });
            else open.push(p);
          });
        }
      const seenL = {}, allP = [...open, ...resolved.map((r) => r.place)], names = allP.map((p) => p.label);
      for (const p of allP) if (names.filter((n) => n === p.label).length > 1) { seenL[p.label] = (seenL[p.label] || 0) + 1; p.label2 = `${p.label} · ${seenL[p.label]}`; }
      for (const p of allP) if (p.label2) p.label = p.label2;
      if (open.length + resolved.length) stages.push({ id: 'cross', title: 'Crossing breaklines', open, resolved });
    }
    // Same position other height: one point measured twice.
    if (!gone('pts')) {
      const [d1, d2] = D.dup.map((id) => pointById[id]);
      const scanZ = D.terrain(d1.x, d1.y);
      const keep = (k, P, O) => ({
        mk: 'keep:' + k, label: `Keep ${P.no}`, hint: `${P.time} · ${num(P.z, 3)}`, mlabel: k === 'later' ? 'Keep later measurement' : 'Keep first measurement',
        plan: true, rank: hasCloud ? Math.abs(P.z - scanZ) : 0,
        apply: (r) => { r.fx.dup = { mk: 'keep:' + k, how: `Kept ${P.no}`, leave: [O.id] }; },
      });
      const zm = (d1.z + d2.z) / 2;
      const p = { id: 'dup', kind: 'dup', label: `${d1.no} × ${d2.no}`, detail: 'Δz ' + num(Math.abs(d2.z - d1.z), 3), at: [d1.x, d1.y, d1.z], opts: [
        keep('later', d2, d1), keep('first', d1, d2),
        { mk: 'keep:mean', label: 'Mean height', hint: num(zm, 3), plan: false, rank: 3,
          apply: (r) => { r.fx.dup = { mk: 'keep:mean', how: 'Mean height', leave: [d1.id, d2.id], vz: [d1.x, d1.y, zm] }; } },
      ] };
      const st = { id: 'dup', title: 'Same position other height', open: [], resolved: [] };
      if (R.fx.dup) st.resolved.push({ place: p, how: R.fx.dup.how, mk: R.fx.dup.mk });
      else if (leave.has(d1.id) || leave.has(d2.id)) st.resolved.push({ place: p, how: 'Left out' });
      else st.open.push(p);
      stages.push(st);
    }
    // Point without height
    if (!gone('pts')) {
      const sh = pointById[D.shaft];
      const p = { id: 'nh', kind: 'nh', label: sh.no, detail: sh.code, at: [sh.x, sh.y, D.terrain(sh.x, sh.y)], opts: [
        { mk: 'nh:leave', label: 'Leave out point', mlabel: 'Leave out heightless points', plan: true, rank: 0,
          apply: (r) => { r.fx.nh = { mk: 'nh:leave', how: 'Left out', leave: [sh.id] }; } },
        { mk: 'nh:assign', label: 'Assign heights…', tool: true, plan: false, rank: 9, apply: () => {} },
      ] };
      const st = { id: 'nh', title: 'Point without height', open: [], resolved: [] };
      if (R.fx.nh) st.resolved.push({ place: p, how: R.fx.nh.how, mk: R.fx.nh.mk });
      else if (leave.has(sh.id)) st.resolved.push({ place: p, how: 'Left out' });
      else st.open.push(p);
      stages.push(st);
    }
    // The cloud (S10): points outside the boundary, points on breaklines. Fix first — no one leaves out
    // ten thousand points one by one; single points are left out with the view's tool.
    if (hasCloud) {
      const rmCloud = { mk: 'rm:cloud', grp: 3, label: 'Remove ' + CLOUD, single: true, cut: true, plan: false, rank: 9,
        apply: (r) => { if (!r.removed.includes('cloud')) r.removed.push('cloud'); } };
      const poly = boundaryPoly();
      if (poly) {
        const n = D.cloud.filter(([x, y]) => !inside(poly, x, y)).length;
        if (n) {
          const p = { id: 'outside', kind: 'outside', label: CLOUD, detail: compact(n * SCALE) + ' points', fit: true, at: [45, 20, 102], opts: [
            { mk: 'outside', label: 'Leave out all outside', plan: true, rank: 0, apply: (r) => { r.outside = true; } }, rmCloud] };
          stages.push({ id: 'outside', title: 'Points outside boundary', open: R.outside ? [] : [p], resolved: R.outside ? [{ place: p, how: 'Left out', mk: 'outside' }] : [] });
        }
      }
      const st = { id: 'near', title: 'Cloud points on breaklines', open: [], resolved: [], v: 4 };
      for (const l of all.filter(isEdge)) {
        const n = nearOf(l).filter((q) => q.d <= R.nearD).length;
        if (!n) continue;
        const p = { id: 'near:' + l.id, kind: 'near', label: l.name, detail: compact(n * SCALE) + ' points', line: l.id, at: mid(l), opts: [
          { mk: 'near', label: 'Leave out all within', param: true, plan: true, rank: 0, apply: (r, ps) => { for (const q of ps) r.near[q.line] = true; } },
          rmLine(l), rmCloud] };
        if (R.near[l.id]) st.resolved.push({ place: p, how: `Within ${num(R.nearD * 100)} cm`, mk: 'near' });
        else st.open.push(p);
      }
      if (st.open.length + st.resolved.length) stages.push(st);
    }
    const open = stages.reduce((s, st) => s + st.open.length, 0);
    const c = { stages, open, measures: measuresOf(stages) };
    if (ccache.size > 24) ccache.clear();
    ccache.set(key, c);
    return c;
  }
  const ORDER = ['roles', 'open', 'outside', 'near', 'dup', 'nh', 'cross'];
  /** Every place by id: open (`res` null) or resolved. */
  function places() {
    const M = new Map();
    for (const st of check().stages) {
      for (const p of st.open) M.set(p.id, { p, st, res: null });
      for (const r of st.resolved) M.set(r.place.id, { p: r.place, st, res: r });
    }
    return M;
  }
  const selPlaces = () => { const M = places(); return V.psel.map((id) => M.get(id)).filter(Boolean); };

  // Every fix once, with the open places it resolves (across kinds).
  function measuresOf(stages) {
    const M = new Map();
    for (const st of stages)
      for (const p of st.open)
        for (const o of p.opts) {
          if (o.quiet || o.tool) continue;
          let m = M.get(o.mk);
          if (!m) M.set(o.mk, (m = { mk: o.mk, label: o.mlabel || o.label, covers: [], kinds: {}, plan: o.plan, cut: !!o.cut, single: !!o.single, param: !!o.param, rank: 0 }));
          m.covers.push(p);
          m.kinds[st.id] = (m.kinds[st.id] || 0) + 1;
          m.rank += o.rank;
        }
    const out = [...M.values()];
    for (const m of out) {
      m.kind = ORDER.findIndex((k) => m.kinds[k]);
      m.apply = (r) => { for (const p of m.covers) p.opts.find((q) => q.mk === m.mk).apply(r, [p]); };
    }
    // What keeps every source first, then what cuts or removes; inside by kind, then by reach.
    return out.sort((a, b) => a.cut - b.cut || a.kind - b.kind || b.covers.length - a.covers.length || a.rank - b.rank);
  }
  const measureByMk = (mk) => check().measures.find((m) => m.mk === mk);
  // Applied fixes, read from the recipe.
  function appliedMeasures() {
    const A = new Map();
    for (const st of check().stages) for (const r of st.resolved) if (r.mk && !r.mk.startsWith('role:')) {
      const a = A.get(r.mk) || { mk: r.mk, how: r.how, n: 0 };
      a.n++;
      A.set(r.mk, a);
    }
    if (R.leftOut.length) A.set('hand', { mk: 'hand', how: 'Points left out', n: R.leftOut.length });
    for (const id of R.removed) A.set('rm:' + id, { mk: 'rm:' + id, how: 'Removed ' + (lineById[id] ? lineById[id].name : id === 'pts' ? PTS : CLOUD), n: 0 });
    return [...A.values()];
  }
  function unapply(r, mk) {
    for (const [k, f] of Object.entries(r.fx)) if (f.mk === mk) delete r.fx[k];
    if (mk === 'near') r.near = {};
    if (mk === 'close') r.closed = [];
    if (mk === 'outside') r.outside = false;
    if (mk === 'hand') r.leftOut = [];
    if (mk.startsWith('rm:')) r.removed = r.removed.filter((x) => x !== mk.slice(3));
  }

  // The plan: the fewest fixes that resolve everything, in the order that keeps later steps valid — roles
  // first (they decide which crossings exist), then the outline, then what leaves points out, then the
  // heights. Exact, not greedy: every combination of growing size, so the minimum is proven; then the
  // smallest change. What the data cannot decide is never guessed — the step waits for a choice: a role
  // (always the user's), a fix that removes a source, two fixes the data favours equally. The plan looks
  // ahead on a copy: a role chosen in its step shows the steps that follow from it.
  let pcache = { key: null };
  function plan() {
    const key = JSON.stringify([R, V.pick]);
    if (pcache.key === key) return pcache.p;
    const steps = [];
    const sim = JSON.parse(JSON.stringify(R));
    for (let guard = 0; guard < 8; guard++) {
      const c = on(sim, check);
      const st = c.stages.find((s) => s.id === 'roles');
      if (!st.open.length) break;
      const ids = st.open.map((p) => p.id);
      const k = 'roles|' + ids.slice().sort().join('|');
      const alts = c.measures.filter((m) => m.kinds.roles);
      const m = V.pick[k] && alts.find((x) => x.mk === V.pick[k]);
      if (!m) { steps.push({ key: k, m: null, title: st.title, alts, ids: new Set(ids), n: ids.length }); break; }
      steps.push({ key: k, m, alts, ids: new Set(m.covers.map((p) => p.id)), n: m.covers.length });
      m.apply(sim);
    }
    const c = on(sim, check);
    const rest = c.stages.filter((s) => s.id !== 'roles');
    const cand = c.measures.filter((m) => m.plan);
    const reach = new Set(cand.flatMap((m) => m.covers.map((p) => p.id)));
    const goal = rest.flatMap((s) => s.open).filter((p) => reach.has(p.id)).map((p) => p.id);
    let best = [], bestCost = Infinity;
    for (let n = 1; goal.length && n <= cand.length && !best.length; n++) {
      const pick = (start, chosen) => {
        if (chosen.length === n) {
          const cov = new Set(chosen.flatMap((m) => m.covers.map((p) => p.id)));
          if (!goal.every((g) => cov.has(g))) return;
          const cost = chosen.reduce((s, m) => s + m.rank, 0);
          if (cost < bestCost - 1e-9) { bestCost = cost; best = [chosen]; }
          else if (Math.abs(cost - bestCost) < 1e-9) best.push(chosen);
          return;
        }
        for (let i = start; i < cand.length; i++) pick(i + 1, [...chosen, cand[i]]);
      };
      pick(0, []);
    }
    const later = [];
    const covering = (ps) => c.measures.filter((x) => ps.every((p) => x.covers.some((q) => q.id === p.id)));
    for (const m of best[0] || []) {
      const k = m.covers.map((p) => p.id).sort().join('|');
      const alts = covering(m.covers);
      // A tie: another fix the plan may suggest, as small a change, for the same places.
      const tie = alts.some((x) => x !== m && x.plan && Math.abs(x.rank - m.rank) < 1e-9 && x.covers.length === m.covers.length);
      const picked = V.pick[k] && alts.find((x) => x.mk === V.pick[k]);
      const use = picked || (tie ? null : m);
      later.push({ key: k, m: use, title: c.stages.find((s) => s.id === ORDER[m.kind]).title, alts, ids: new Set((use || m).covers.map((p) => p.id)), n: (use || m).covers.length, kind: m.kind });
    }
    // What no suggestable fix reaches (an open boundary: close it, use it as a breakline or take it out
    // is the user's answer): a step of its own that waits.
    for (const s of rest) {
      const ps = s.open.filter((p) => !reach.has(p.id));
      if (!ps.length) continue;
      const groups = covering(ps).length ? [ps] : ps.map((p) => [p]);
      for (const g of groups) {
        const k = s.id + '|' + g.map((p) => p.id).sort().join('|');
        const alts = covering(g);
        const m = V.pick[k] && alts.find((x) => x.mk === V.pick[k]);
        later.push({ key: k, m: m || null, title: s.title, alts, ids: new Set((m ? m.covers : g).map((p) => p.id)), n: (m ? m.covers : g).length, kind: ORDER.indexOf(s.id) });
      }
    }
    steps.push(...later.sort((a, b) => a.kind - b.kind));
    const p = { steps, ready: steps.filter((s) => s.m).length };
    pcache = { key, p };
    return p;
  }
  function applyMeasures(ms) {
    U.undo.push(JSON.stringify(R));
    U.redo = [];
    R = JSON.parse(JSON.stringify(R));
    const before = openOrder();
    for (const m of ms) m.apply(R);
    afterChange(before);
  }

  // ---- Lists of objects: one selection for every list (lab listSelection.ts; Elementbaum R-28) ------
  // Click takes the row alone, Ctrl+click toggles it, Shift+click takes the range from the anchor,
  // Ctrl+Shift adds the range; dragging over rows takes the range; ↑ ↓ Home End PageUp PageDown move
  // (Shift range, Ctrl only the cursor), Space toggles, Ctrl+A takes all. Rows are 32 px without a gap,
  // so a contiguous selection is one block.
  const LISTS = {
    src: { st: { anchor: null, focus: null }, kb: false, rows: () => srcRows(), get: () => V.sel, set: (ids) => { V.sel = ids; } },
    iss: { st: { anchor: null, focus: null }, kb: false, rows: () => issRows(), get: () => V.psel, set: (ids) => { V.psel = ids; } },
  };
  function rangeIds(rows, k1, k2) {
    const i = rows.findIndex((r) => r.key === k1), j = rows.findIndex((r) => r.key === k2);
    if (i < 0 || j < 0) return [];
    return uniq(rows.slice(Math.min(i, j), Math.max(i, j) + 1).flatMap((r) => r.ids));
  }
  function listPress(name, key, ev) {
    const L = LISTS[name], rows = L.rows(), row = rows.find((r) => r.key === key);
    if (!row) return;
    const ctrl = ev.ctrlKey || ev.metaKey;
    const anchor = rows.some((r) => r.key === L.st.anchor) ? L.st.anchor : null;
    if (ev.shiftKey && anchor) {
      const range = rangeIds(rows, anchor, key);
      L.set(ctrl ? uniq([...L.get(), ...range]) : range);
    } else if (ctrl) {
      const has = row.ids.length && row.ids.every((i) => L.get().includes(i));
      L.set(has ? L.get().filter((i) => !row.ids.includes(i)) : uniq([...L.get(), ...row.ids]));
      L.st.anchor = key;
    } else {
      L.set(row.ids.slice());
      L.st.anchor = key;
    }
    L.st.focus = key;
    L.kb = false;
  }
  function afterSel(name, zoom) {
    V.menu = null;
    render();
    if (name === 'iss' && zoom && V.psel.length === 1) zoomPlace(V.psel[0]);
    const L = LISTS[name];
    win.querySelector(`[data-list="${name}"] [data-row="${CSS.escape(L.st.focus || '')}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  function listKey(name, ev) {
    const L = LISTS[name], rows = L.rows();
    if (!rows.length) return false;
    const ctrl = ev.ctrlKey || ev.metaKey, shift = ev.shiftKey;
    const i = rows.findIndex((r) => r.key === L.st.focus);
    const last = rows.length - 1;
    let j;
    switch (ev.key) {
      case 'ArrowDown': j = i < 0 ? 0 : Math.min(last, i + 1); break;
      case 'ArrowUp': j = i < 0 ? last : Math.max(0, i - 1); break;
      case 'Home': j = 0; break;
      case 'End': j = last; break;
      case 'PageDown': j = Math.min(last, Math.max(i, 0) + 8); break;
      case 'PageUp': j = Math.max(0, Math.max(i, 0) - 8); break;
      case ' ': {
        if (i < 0) return false;
        const row = rows[i], has = row.ids.length && row.ids.every((x) => L.get().includes(x));
        L.set(has ? L.get().filter((x) => !row.ids.includes(x)) : uniq([...L.get(), ...row.ids]));
        L.st.anchor = row.key;
        L.kb = true;
        afterSel(name, false);
        return true;
      }
      case 'a': case 'A':
        if (!ctrl) return false;
        L.set(uniq(rows.flatMap((r) => r.ids)));
        afterSel(name, false);
        return true;
      case 'ArrowRight': case 'ArrowLeft': {
        const row = rows[i];
        if (!row || row.twisty === undefined || row.twisty === (ev.key === 'ArrowRight')) return false;
        row.toggle();
        L.kb = true;
        render();
        return true;
      }
      default: return false;
    }
    const key = rows[j].key;
    const anchor = rows.some((r) => r.key === L.st.anchor) ? L.st.anchor : key;
    L.st.focus = key;
    L.kb = true;
    if (shift && ctrl) L.set(uniq([...L.get(), ...rangeIds(rows, anchor, key)]));
    else if (shift) L.set(rangeIds(rows, anchor, key));
    else if (!ctrl) { L.set(rows[j].ids.slice()); L.st.anchor = key; }
    afterSel(name, !shift && !ctrl);
    return true;
  }
  const rowCls = (name, key, selected) => {
    const L = LISTS[name];
    return (selected ? ' is-selected' : '') + (L.kb && V.listFocus === name && L.st.focus === key ? ' is-focus' : '');
  };

  // ---- Sources ---------------------------------------------------------------------------------------
  // Rows as shown: the survey points, the cloud, then the lines by specification (one line stands for
  // itself). The icon says what the element is — the one it has in the tree; closed or 2D are not kinds
  // (2D has its mark, the role has its glyph).
  function srcRows() {
    const out = [];
    const leave = leaveSet();
    if (!gone('pts')) out.push({ key: 'pts', ids: ['pts'], level: 0, icon: I.pin, name: PTS, count: num(D.points.filter((p) => p.z != null && !leave.has(p.id)).length), fixed: 'points', lines: [] });
    if (R.cloud && !gone('cloud')) out.push({ key: 'cloud', ids: ['cloud'], level: 0, icon: I.cloud, name: CLOUD, count: compact(D.cloudCount - cloudState().out.size * SCALE), fixed: 'points', lines: [] });
    const groups = new Map();
    for (const l of live()) groups.set(l.group, [...(groups.get(l.group) || []), l]);
    const lineRow = (l, level) => ({ key: l.id, ids: [l.id], level, icon: I.spline, name: l.name, lines: [l], heightless: l.heightless });
    for (const [name, ls] of groups) {
      if (ls.length === 1) { out.push(lineRow(ls[0], 0)); continue; }
      const key = 'g:' + name, expanded = V.open.has(key);
      out.push({ key, ids: ls.map((l) => l.id), level: 0, icon: I.spline, name, lines: ls, heightless: ls.every((l) => l.heightless), twisty: expanded,
        toggle: () => (V.open.has(key) ? V.open.delete(key) : V.open.add(key)) });
      if (expanded) for (const l of ls) out.push(lineRow(l, 1));
    }
    return out;
  }
  const groupKeyOf = (id) => { const l = lineById[id]; return l && live().filter((x) => x.group === l.group).length > 1 ? 'g:' + l.group : null; };

  // ---- Render: window parts -----------------------------------------------------------------------
  const $ = (s, r = document) => r.querySelector(s);
  const win = $('#win');
  const parts = { head: $('#head'), side: $('#side'), issues: $('#issues'), foot: $('#foot'), vtools: $('#vtools'), readout: $('#readout'), over: $('#over') };

  /** An icon button; one that cannot work says why in its tooltip (lab Button: disabledReason). */
  const tool = (a, label, key, icon, reason) =>
    reason
      ? `<span class="btnwrap" data-tip="${reason}"><button class="tool" aria-label="${label}" disabled>${icon}</button></span>`
      : `<button class="tool" data-a="${a}" data-tip="${label} · ${key}" aria-label="${label}">${icon}</button>`;
  function roleField(row) {
    if (row.fixed) return `<span class="field fixed"><span class="fi">${RI[row.fixed]}</span><span class="fv">${RL[row.fixed]}</span></span>`;
    const roles = row.ids.map(roleOf);
    const value = roles.some((r) => r !== roles[0]) ? null : roles[0];
    const exp = !!(V.menu && V.menu.key === row.key);
    return `<button class="field role${roles.includes('none') ? ' missing' : ''}${value ? '' : ' multi'}" data-a="role" data-key="${esc(row.key)}" data-ids="${row.ids.join(',')}" aria-label="Role of ${esc(row.name)}" aria-haspopup="menu" aria-expanded="${exp}">
      <span class="fi">${value && value !== 'none' ? RI[value] : ''}</span><span class="fv">${value ? RL[value] : 'Multiple'}</span><span class="more">${I.more}</span></button>`;
  }
  function numCell(a, value, unit) {
    return `<label class="num"><input data-a="${a}" value="${value}" inputmode="decimal" aria-label="${a === 'neard' ? 'Distance' : 'Length'}"><span class="unit">${unit}</span></label>`;
  }
  function renderSide() {
    const rows = srcRows(), L = LISTS.src;
    let h = `<div class="phead"><h3>Sources</h3><button class="tool" data-a="add" data-tip="Add selection" aria-label="Add selection">${I.plus}</button></div>
      <div class="list" data-list="src" tabindex="0" role="tree" aria-label="Sources" aria-multiselectable="true">`;
    for (const row of rows) {
      const selected = row.ids.every((id) => V.sel.includes(id));
      const hov = row.ids.some((id) => V.hover.includes(id));
      h += `<div class="row src lvl${row.level}${rowCls('src', row.key, selected)}${hov ? ' hov' : ''}" data-row="${esc(row.key)}" data-ids="${row.ids.join(',')}" role="treeitem" aria-selected="${selected}">
        <span class="tw">${row.twisty === undefined ? '' : `<button class="${row.twisty ? 'open' : ''}" data-a="twisty" data-key="${esc(row.key)}" aria-label="${row.twisty ? 'Collapse' : 'Expand'}">${I.chev}</button>`}</span>
        <span class="ricon">${row.icon}</span><span class="name">${esc(row.name)}</span>
        ${row.heightless ? '<span class="mark">2D</span>' : ''}${row.count ? `<span class="count">${row.count}</span>` : ''}
        ${roleField(row)}</div>`;
    }
    h += '</div>';
    const bl = boundaryLine();
    h += `<div class="phead next"><h3>Outline</h3></div><div class="rows">`;
    if (bl)
      // The boundary line is the outline: said here instead of a locked choice (the reason in sight).
      h += `<div class="frow"><span class="flabel">Boundary${vt(5)}</span><span class="read"><span class="name">${esc(bl.name)}</span></span></div>`;
    else {
      h += `<div class="frow"><span class="seg" role="radiogroup" aria-label="Outline">
        <button class="${R.outline === 'hull' ? 'on' : ''}" data-a="outline" data-val="hull" role="radio" aria-checked="${R.outline === 'hull'}"><span>Hull</span></button>
        <button class="${R.outline === 'edge' ? 'on' : ''}" data-a="outline" data-val="edge" role="radio" aria-checked="${R.outline === 'edge'}"><span>Max edge</span></button></span></div>`;
      if (R.outline === 'edge') h += `<div class="frow"><span class="flabel">Length</span>${numCell('maxedge', R.maxEdge.toFixed(2), 'm')}</div>`;
    }
    R.crops.forEach((cp, i) => {
      h += `<div class="frow crop"><span class="ricon">${I.pen}</span><span class="name">Crop ${i + 1}</span><span class="count">${cp.length} points</span><button class="tool sm" data-a="crop-rm" data-i="${i}" data-tip="Remove" aria-label="Remove">${I.x}</button></div>`;
    });
    if (V.tool === 'crop')
      h += `<div class="frow crop drawing"><span class="ricon">${I.pen}</span><span class="name">Crop ${R.crops.length + 1}</span><span class="prompt">${V.cropDraft.length < 3 ? `Click point ${V.cropDraft.length + 1}` : 'Enter ends'}</span></div>`;
    h += '</div>';
    const t = parts.side.scrollTop;
    parts.side.innerHTML = h;
    parts.side.scrollTop = t;
  }

  // ---- Right column ----------------------------------------------------------------------------------
  // Head: Issues | Fixes, how many are open (said once, here), the way through them (F8). Under it the
  // progress, one segment per place (JetBrains' error stripe). Then the plan, then the same work two
  // ways: by issue (Problems panel: kinds, places) or by fix (ESLint rules, „fix all of this kind“). The
  // fixes of the chosen places stay pinned at the foot, always at the same spot (lab: quick fixes).
  const CAP = 7;
  function shownStages() {
    return check().stages.filter((s) => s.open.length || (V.resolved && s.resolved.length));
  }
  function issRows() {
    if (V.view !== 'issues') return [];
    const out = [];
    for (const st of shownStages()) {
      const key = 'k:' + st.id, expanded = V.kinds[st.id] !== false;
      out.push({ key, ids: st.open.map((p) => p.id), twisty: expanded, toggle: () => { V.kinds[st.id] = !expanded; } });
      if (!expanded) continue;
      for (const p of V.more.has(st.id) ? st.open : st.open.slice(0, CAP)) out.push({ key: p.id, ids: [p.id] });
      if (V.resolved) for (const r of st.resolved) out.push({ key: r.place.id, ids: [r.place.id] });
    }
    return out;
  }
  function renderIssues() {
    const { stages, open, measures } = check();
    const oldScroll = parts.issues.querySelector('.iscroll');
    const top = oldScroll ? oldScroll.scrollTop : 0;
    const tab = (id, label) => `<button class="${V.view === id ? 'on' : ''}" data-a="tab" data-val="${id}" role="tab" aria-selected="${V.view === id}"><span>${label}</span></button>`;
    let h = `<div class="ihead"><span class="seg tabs" role="tablist">${tab('issues', 'Issues')}${tab('fixes', 'Fixes')}</span>
      <span class="cnt">${open ? `<b>${open}</b> open` : ''}</span>${vt(1)}
      <span class="tools">${V.view === 'issues' ? `<button class="tool${V.resolved ? ' on' : ''}" data-a="filter" data-tip="Show resolved" aria-label="Show resolved" aria-pressed="${V.resolved}">${I.listcheck}</button>` : ''}
        ${tool('prev', 'Previous', 'Shift+F8', I.up, open ? '' : 'None open')}${tool('next', 'Next', 'F8', I.down, open ? '' : 'None open')}</span></div>`;
    // Progress: red is what is open, grey what is resolved; the chosen places stand out.
    const segs = [];
    for (const st of stages) {
      for (const r of st.resolved) segs.push({ id: r.place.id, cls: 'done' });
      for (const p of st.open) segs.push({ id: p.id, cls: 'open' });
    }
    const doneN = segs.filter((s) => s.cls === 'done').length;
    if (segs.length)
      h += `<div class="bar${segs.length > 48 ? ' cont' : ''}" role="progressbar" aria-label="Resolved" aria-valuemin="0" aria-valuemax="${segs.length}" aria-valuenow="${doneN}">${
        segs.length > 48 ? `<i class="done" style="flex:${doneN}"></i><i class="open" style="flex:${segs.length - doneN}"></i>`
          : segs.map((s) => `<i class="${s.cls}${V.psel.includes(s.id) ? ' sel' : ''}" data-a="seg" data-id="${esc(s.id)}"></i>`).join('')
      }</div>`;
    h += '<div class="iscroll">';
    // The plan
    const P = plan();
    if (P.steps.length) {
      const n = P.steps.length, all = P.ready === n;
      h += `<div class="plan"><div class="plan-head"><button class="twb${V.plan ? ' open' : ''}" data-a="plan" aria-label="Plan steps" aria-expanded="${V.plan}">${I.chev}</button>
        <span class="plan-t">Plan</span><span class="plan-s">${all ? `${n} ${n === 1 ? 'fix resolves' : 'fixes resolve'} all` : ''}</span>${vt(3)}
        <span class="btnwrap"${P.ready ? '' : ` data-tip="${n} to choose"`}><button class="btn" data-a="applyplan" ${P.ready ? '' : 'disabled'}><span>${all ? 'Apply all' : `Apply ${P.ready} of ${n}`}</span></button></span></div>`;
      if (V.plan) {
        h += '<div class="psteps">';
        P.steps.forEach((s, i) => {
          const exp = !!(V.menu && V.menu.step === i);
          h += `<div class="pstep" data-step="${i}"><span class="no">${i + 1}</span>
            <button class="field pick" data-a="step-menu" data-i="${i}" aria-haspopup="menu" aria-expanded="${exp}" aria-label="Step ${i + 1}">
              ${s.m ? '' : '<i class="dot" aria-label="Open"></i>'}<span class="fv">${esc(s.m ? s.m.label : s.title)}</span><span class="more">${I.more}</span></button>
            <span class="count">${s.n}</span></div>`;
        });
        h += '</div>';
      }
      h += '</div>';
    }
    if (V.view === 'issues') {
      const L = LISTS.iss, shown = shownStages();
      if (!shown.length) h += '<div class="empty">No open issues</div>';
      else {
        h += `<div class="list" data-list="iss" tabindex="0" role="tree" aria-label="Issues" aria-multiselectable="true">`;
        for (const st of shown) {
          const key = 'k:' + st.id, expanded = V.kinds[st.id] !== false;
          const selected = st.open.length > 0 && st.open.every((p) => V.psel.includes(p.id));
          h += `<div class="row kind${st.open.length ? '' : ' is-done'}${rowCls('iss', key, selected)}" data-row="${key}" role="treeitem" aria-expanded="${expanded}" aria-selected="${selected}">
            <span class="tw"><button class="${expanded ? 'open' : ''}" data-a="kind" data-id="${st.id}" aria-label="${expanded ? 'Collapse' : 'Expand'}">${I.chev}</button></span>
            <span class="name">${esc(st.title)}</span>${st.v ? vt(st.v) : ''}${st.open.length ? `<span class="count red">${st.open.length}</span>` : `<span class="ok" aria-label="Resolved">${I.check}</span>`}</div>`;
          if (!expanded) continue;
          for (const p of V.more.has(st.id) ? st.open : st.open.slice(0, CAP))
            h += `<div class="row place lvl1${rowCls('iss', p.id, V.psel.includes(p.id))}" data-row="${esc(p.id)}" role="treeitem" aria-selected="${V.psel.includes(p.id)}"><span class="tw"></span><span class="name">${esc(p.label)}</span><span class="detail">${esc(p.detail || '')}</span></div>`;
          if (st.open.length > CAP && !V.more.has(st.id))
            h += `<button class="row more lvl1" data-a="more" data-id="${st.id}"><span class="tw"></span><span class="name">${st.open.length - CAP} more</span></button>`;
          if (V.resolved)
            for (const r of st.resolved)
              h += `<div class="row place res lvl1${rowCls('iss', r.place.id, V.psel.includes(r.place.id))}" data-row="${esc(r.place.id)}" role="treeitem" aria-selected="${V.psel.includes(r.place.id)}"><span class="tw"></span><span class="name">${esc(r.place.label)}</span><span class="how">${esc(r.how)}</span><span class="ok" aria-label="Resolved">${I.check}</span></div>`;
        }
        h += '</div>';
      }
    } else {
      const applied = appliedMeasures();
      const wide = measures.filter((m) => !(m.single && m.covers.length < 2));
      if (!wide.length && !applied.length) h += '<div class="empty">No fixes needed</div>';
      if (wide.length) {
        h += '<div class="fixes wide">';
        wide.forEach((m, i) => {
          if (i && m.cut && !wide[i - 1].cut) h += '<hr>';
          h += `<div class="fix" data-mk="${esc(m.mk)}" data-lit="1"><span class="fl">${esc(m.label)}</span>${m.param ? numCell('neard', num(R.nearD * 100), 'cm') : ''}<span class="count">${m.covers.length}</span>
            <button class="do" data-a="fx-apply" data-mk="${esc(m.mk)}"><span>Apply</span></button></div>`;
        });
        h += '</div>';
      }
      if (applied.length) {
        h += `<div class="phead next"><h3>Applied</h3></div><div class="fixes wide">`;
        for (const a of applied)
          h += `<div class="fix done"><span class="fl">${esc(a.how)}</span><span class="count">${a.n || ''}</span><button class="tool sm" data-a="unapply" data-mk="${esc(a.mk)}" data-tip="Remove" aria-label="Remove">${I.x}</button></div>`;
        h += '</div>';
      }
    }
    h += '</div>' + pane();
    parts.issues.innerHTML = h;
    const sc = parts.issues.querySelector('.iscroll');
    if (sc) sc.scrollTop = top;
    return open;
  }
  // The chosen places and their fixes, pinned: one place — its numbers, for a crossing the profile of
  // both lines, every fix with „This“ and „All n“; several places — the fixes they share.
  function pane() {
    const sel = selPlaces();
    if (!sel.length || V.view !== 'issues') return '';
    const one = sel.length === 1 ? sel[0] : null;
    const first = sel[0].p;
    const anyRes = sel.some((x) => x.res);
    let h = `<div class="pane"><div class="pane-head"><span class="pt">${one ? esc(first.label) : `${sel.length} places`}</span>${vt(2)}<span class="pd${one && one.res ? ' word' : ''}">${one ? esc(one.res ? one.res.how : first.detail || '') : ''}</span></div>`;
    if (one && first.kind === 'cross') h += profile(first, V.preview);
    // One place: its fixes. Several: every fix that reaches at least two of them, with how many.
    const reach = new Map();
    for (const x of sel) for (const o of x.p.opts) reach.set(o.mk, (reach.get(o.mk) || 0) + 1);
    const opts = uniq(sel.flatMap((x) => x.p.opts.map((o) => o.mk)))
      .map((mk) => sel.find((x) => x.p.opts.some((o) => o.mk === mk)).p.opts.find((o) => o.mk === mk))
      .filter((o) => one || reach.get(o.mk) > 1)
      .map((o, i) => ({ o, i }))
      .sort((a, b) => (a.o.grp || 1) - (b.o.grp || 1) || a.i - b.i)
      .map((e) => e.o);
    if (!opts.length) return h + '<div class="empty">No common fix</div></div>';
    const marked = one && one.res && opts.some((o) => o.mk === one.res.mk);
    h += `<div class="fixes${marked ? ' has-mark' : ''}">`;
    let grp;
    opts.forEach((o, i) => {
      if (i && (o.grp || 1) !== grp) h += '<hr>';
      grp = o.grp || 1;
      const m = measureByMk(o.mk);
      const n = m ? m.covers.length : 0;
      const same = !m || m.covers.every((p) => V.psel.includes(p.id));
      const tip = m ? ` data-tip="${esc(m.label)}"` : '';
      let btn;
      if (o.tool) btn = `<button class="do" data-a="opt-tool" data-mk="${esc(o.mk)}"><span>Open</span></button>`;
      else if (o.single) btn = `<button class="do" data-a="opt-all" data-mk="${esc(o.mk)}"${tip}><span>All ${Math.max(n, 1)}</span></button>`;
      else
        btn = `<button class="do" data-a="opt" data-mk="${esc(o.mk)}"><span>${one ? 'This' : `These ${reach.get(o.mk)}`}</span></button>${
          anyRes ? '' : `<button class="do" data-a="opt-all" data-mk="${esc(o.mk)}"${tip} ${same ? 'disabled' : ''}><span>All ${Math.max(n, reach.get(o.mk))}</span></button>`}`;
      h += `<div class="fix" data-mk="${esc(o.mk)}"><span class="fl">${esc(o.label)}${o.tool ? vt(8) : ''}</span>${o.param ? numCell('neard', num(R.nearD * 100), 'cm') : ''}
        <span class="hint">${one && o.hint ? esc(o.hint) : ''}</span>${marked ? `<span class="mark1">${o.mk === one.res.mk ? I.check : ''}</span>` : ''}${btn}</div>`;
    });
    return h + '</div></div>';
  }
  // Profile of both lines through the crossing, distance from it along each line; the fix under the
  // pointer is drawn into it (yellow = what would change, dashed = as measured).
  function profile(p, mk) {
    const W = 300, H = 92, [A, B] = p.pair;
    const L = Math.max(...p.seg[A].d, ...p.seg[B].d) * 1.08;
    const res = {};
    for (const id of [A, B]) {
      const s = p.seg[id];
      res[id] = { pts: [[-s.d[0], s.z[0]], [0, p.z[id]], [s.d[1], s.z[1]]] };
    }
    if (mk && mk.startsWith('from:') && p.sides[mk.slice(5)]) { const S = p.sides[mk.slice(5)], O = S === A ? B : A; res[O].pts[1] = [0, p.z[S]]; res[O].moved = true; }
    if (mk === 'mid') for (const id of [A, B]) { res[id].pts[1] = [0, p.at[2]]; res[id].moved = true; }
    if (mk && mk.startsWith('brk:') && res[mk.slice(4)]) res[mk.slice(4)].dash = true;
    if (mk && mk.startsWith('rm:') && res[mk.slice(3)]) res[mk.slice(3)].hide = true;
    const zs = [A, B].flatMap((id) => [...p.seg[id].z, p.z[id]]);
    let z0 = Math.min(...zs), z1 = Math.max(...zs);
    const pad = Math.max(0.01, (z1 - z0) * 0.15);
    z0 -= pad; z1 += pad;
    const X = (d) => 8 + ((d + L) / (2 * L)) * (W - 16), Y = (z) => H - 16 - ((z - z0) / (z1 - z0)) * (H - 32);
    const path = (pts) => 'M' + pts.map(([d, z]) => `${X(d).toFixed(1)} ${Y(z).toFixed(1)}`).join('L');
    let s = `<svg class="prof" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profile"><line x1="${X(0)}" y1="4" x2="${X(0)}" y2="${H - 4}" class="pf-x"/>`;
    [A, B].forEach((id, k) => {
      const r = res[id], orig = [[-p.seg[id].d[0], p.seg[id].z[0]], [0, p.z[id]], [p.seg[id].d[1], p.seg[id].z[1]]];
      const cls = k ? 'pf-b' : 'pf-a';
      if (r.moved || r.dash || r.hide) s += `<path d="${path(orig)}" class="${cls} ghost"/>`;
      if (!r.hide) s += `<path d="${path(r.pts)}" class="${cls}${r.moved ? ' moved' : ''}${r.dash ? ' gap' : ''}"/>`;
      if (!r.hide) s += `<circle cx="${X(0)}" cy="${Y(r.pts[1][1])}" r="2.5" class="${r.moved ? 'pf-dot moved' : 'pf-dot'}"/>`;
      const y0 = Y(p.seg[id].z[0]), falls = p.seg[id].z[0] >= p.z[id];
      s += `<text x="${X(-p.seg[id].d[0]) + 2}" y="${Math.max(11, Math.min(H - 4, y0 + (falls ? -6 : 13)))}" class="pf-t">${esc(p.names[id])}</text>`;
    });
    // Heights at the crossing: each distinct one once (a shared point is one label), what moved in yellow.
    const lab = [];
    for (const id of [A, B]) if (!res[id].hide) {
      const zz = res[id].pts[1][1];
      const same = lab.find((q) => Math.abs(q.z - zz) < 1e-6);
      if (same) same.moved = same.moved || res[id].moved; else lab.push({ z: zz, moved: !!res[id].moved });
    }
    lab.sort((a, b) => b.z - a.z).forEach((q, i) => {
      s += `<text x="${X(0) + 6}" y="${Y(q.z) + (lab.length > 1 && i ? 14 : -5)}" class="pf-z${q.moved ? ' moved' : ''}">${num(q.z, 3)}</text>`;
    });
    return s + '</svg>';
  }

  function renderHead() {
    const title = V.renaming ? `<input class="rename" id="rename" value="${esc(R.name)}" aria-label="Name">` : `<span class="title" data-a="rename-start">${esc(R.name)}</span>`;
    parts.head.innerHTML = `<span class="hicon">${I.mountain}</span>${title}<span class="state">${V.editing ? '' : 'Draft'}</span>
      <span class="tools">
        ${tool('undo', 'Undo', 'Ctrl+Z', I.undo, U.undo.length ? '' : 'Nothing to undo')}${tool('redo', 'Redo', 'Ctrl+Y', I.redo, U.redo.length ? '' : 'Nothing to redo')}
        <span class="tdiv"></span>
        <button class="tool" data-a="detach" data-tip="Detach" aria-label="Detach">${I.detach}</button>
        <button class="tool${V.closing ? ' on' : ''}" data-a="close" data-tip="Close" aria-label="Close" aria-expanded="${V.closing}">${I.x}</button></span>`;
    if (V.renaming) { const inp = $('#rename'); inp.focus(); inp.select(); }
  }
  function renderFoot(open) {
    // „Ready“ once nothing is open; how many are open is said once, in the column's head — the primary's
    // tip says why it waits (lab WorkFoot).
    parts.foot.innerHTML = `<span class="ready">${open ? '' : `${I.check}Ready`}</span>
      <span class="fbtns"><button class="btn" data-a="discard"><span>Discard</span></button>
      <span class="btnwrap"${open ? ` data-tip="${open} open"` : ''}><button class="btn primary" data-a="create" ${open ? 'disabled' : ''}><span>${V.editing ? 'Apply' : 'Create'}</span></button></span></span>`;
  }
  function renderStageChrome() {
    const g = geometry();
    const seg = (id, label) => `<button class="${V.mode === id ? 'on' : ''}" data-a="mode" data-val="${id}" role="radio" aria-checked="${V.mode === id}"><span>${label}</span></button>`;
    parts.vtools.innerHTML = `<span class="seg" role="radiogroup" aria-label="View">${seg('plan', 'Plan')}${seg('3d', '3D')}</span>
      <button class="tool" data-a="zoom" data-tip="Zoom to surface" aria-label="Zoom to surface">${I.focus}</button><span class="tdiv"></span>
      <span class="btnwrap" data-tip="${V.mode === '3d' ? 'Plan only' : 'Draw crop'}"><button class="tool${V.tool === 'crop' ? ' on' : ''}" data-a="tool" data-val="crop" aria-label="Draw crop" ${V.mode === '3d' ? 'disabled' : ''}>${I.pen}</button></span>
      <button class="tool${V.tool === 'pick' ? ' on' : ''}" data-a="tool" data-val="pick" data-tip="Leave out points" aria-label="Leave out points">${I.crosshair}</button>
      <span class="tdiv"></span>
      <span class="ctx" data-tip="Other elements · ${V.ctx} %"><span class="ctx-i">${I.layers}</span><span class="slider" data-a="slider" tabindex="0" role="slider" aria-label="Other elements" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${V.ctx}"><span class="track"><span class="fill" style="width:${V.ctx}%"></span></span><span class="thumb" style="left:${V.ctx}%"></span></span></span>${vt(6)}`;
    const tri = R.cloud && !gone('cloud') ? compact(Math.round((D.cloudCount - cloudState().out.size * SCALE) * 1.96)) : num(g.tris.length);
    parts.readout.innerHTML = `${V.busy ? '<span class="dots" aria-label="Updating"><i></i><i></i><i></i></span>' : ''}<span>${tri} triangles · Area 2D ${num(g.a2, 1)} m² · ${Number.isFinite(g.zmin) ? `${num(g.zmin, 2)} – ${num(g.zmax, 2)} m` : '—'}</span>`;
    $('#stage').className = 'stage' + (V.tool ? ' tool-' + V.tool : '');
  }

  // ---- View ----------------------------------------------------------------------------------------
  const svg = $('#view');
  const stage = $('#stage');
  const AZ = -0.5, EL = 0.62, EX = 7, Z0 = 101.8;
  const proj = (mode) =>
    mode === 'plan'
      ? (x, y) => [x, 40 - y]
      : (x, y, z) => {
          const dx = x - 45, dy = y - 20;
          const u = dx * Math.cos(AZ) - dy * Math.sin(AZ), v = dx * Math.sin(AZ) + dy * Math.cos(AZ);
          return [u, -v * Math.sin(EL) - (z - Z0) * EX * Math.cos(EL), v];
        };
  const zOf = (q) => (q[2] == null ? D.terrain(q[0], q[1]) : q[2]);
  let targets = [];
  function fitBox(mode, pad = 0.06) {
    const P = proj(mode);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const take = (x, y, z) => { const [sx, sy] = P(x, y, z); x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); };
    for (const p of D.points) take(p.x, p.y, p.z ?? D.terrain(p.x, p.y));
    for (const l of live()) for (const q of l.pts) take(q[0], q[1], zOf(q));
    return aspect({ x: x0 - (x1 - x0) * pad, y: y0 - (y1 - y0) * pad, w: (x1 - x0) * (1 + 2 * pad), h: (y1 - y0) * (1 + 2 * pad) });
  }
  function aspect(b) {
    const W = stage.clientWidth || 800, H = stage.clientHeight || 600, r = W / H;
    if (b.w / b.h > r) { const h = b.w / r; return { x: b.x, y: b.y - (h - b.h) / 2, w: b.w, h }; }
    const w = b.h * r;
    return { x: b.x - (w - b.w) / 2, y: b.y, w, h: b.h };
  }
  const vb = () => (V.vb[V.mode] ||= fitBox(V.mode));
  const dot = (x, y) => `M${x.toFixed(3)} ${y.toFixed(3)}h0`;
  const NS = 'vector-effect="non-scaling-stroke"';
  const pathOf = (pts, closed) => 'M' + pts.map((p) => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('L') + (closed ? 'Z' : '');
  function segsOf(pts, closed) {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
    if (closed) segs.push([pts[pts.length - 1], pts[0]]);
    return segs;
  }
  // Colours in the view as Trimble Access (Auswahl › Darstellung): selected blue (a line with a filled
  // arrowhead, a point with a filled square behind it), what is being worked on yellow, what a click
  // would take light blue; an open issue red. Roles are strokes in greyscale.
  function renderView() {
    const g = geometry(), P = proj(V.mode), b = vb(), plan = V.mode === 'plan';
    const k = b.w / (stage.clientWidth || 800);
    const out = [];
    targets = [];
    const leave = leaveSet(), closedS = closeSet();
    const { stages } = check();
    const light = V.theme === 'light';
    const worked = (id) => V.psel.includes(id) || V.lit.includes(id);
    if (plan && g.outline) {
      const ring2 = (pts) => 'M' + pts.map((q) => P(q[0], q[1]).map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
      out.push(`<path d="M-200 -200H300V300H-200Z ${ring2(g.outline)}" fill-rule="evenodd" fill="var(--ui-bg-chrome)" fill-opacity=".45"/>`);
      for (const hole of g.holes) out.push(`<path d="${ring2(hole)}" fill="var(--ui-bg-chrome)" fill-opacity=".45"/>`);
    }
    // The surface: shaded triangles (soft in plan, stronger in 3D), the mesh faint on top.
    const Lgt = [-0.45, 0.55, 0.7], ln = Math.hypot(...Lgt);
    const tri = g.tris.map(([a, bb, c]) => {
      const A = g.verts[a], B = g.verts[bb], C = g.verts[c];
      const ex = plan ? 30 : EX;
      const u = [B[0] - A[0], B[1] - A[1], (B[2] - A[2]) * ex], v = [C[0] - A[0], C[1] - A[1], (C[2] - A[2]) * ex];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[2] < 0) n = n.map((q) => -q);
      const lit = Math.max(0, (n[0] * Lgt[0] + n[1] * Lgt[1] + n[2] * Lgt[2]) / (Math.hypot(...n) || 1) / ln);
      const pa = P(...A), pb = P(...B), pc = P(...C);
      return { depth: plan ? 0 : (pa[2] + pb[2] + pc[2]) / 3, pa, pb, pc, lit };
    });
    if (!plan) tri.sort((p, q) => q.depth - p.depth);
    for (const t of tri) {
      const d = `M${t.pa[0].toFixed(2)} ${t.pa[1].toFixed(2)}L${t.pb[0].toFixed(2)} ${t.pb[1].toFixed(2)}L${t.pc[0].toFixed(2)} ${t.pc[1].toFixed(2)}Z`;
      if (plan) {
        const a = (t.lit - 0.55) * 0.5;
        out.push(`<path d="${d}" fill="${a > 0 ? '#fff' : '#000'}" fill-opacity="${Math.min(0.14, Math.abs(a)).toFixed(3)}" stroke="var(--tin)" stroke-width=".75" ${NS}/>`);
      } else {
        const s = light ? 150 + Math.round(t.lit * 95) : 34 + Math.round(t.lit * 70);
        out.push(`<path d="${d}" fill="rgb(${s},${s + 1},${s + 4})" stroke="var(--tin)" stroke-width=".6" ${NS}/>`);
      }
    }
    // The rest of the plan, faint (Photoshop „Select and Mask“: the overlay's opacity).
    if (V.ctx > 0) {
      const ctxOut = [], pre = [];
      for (const l of D.lines) {
        if (isSrc(l)) continue;
        const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
        const hov = V.hover.includes(l.id);
        ctxOut.push(`<path d="${pathOf(pts, l.closed)}" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1" ${l.group === 'Flurstücksgrenze' ? 'stroke-dasharray="8 3 2 3"' : ''} ${NS}/>`);
        if (hov) pre.push(`<path d="${pathOf(pts, l.closed)}" fill="none" stroke="var(--ui-color-blue)" stroke-opacity=".5" stroke-width="2.75" stroke-linejoin="round" ${NS}/>`);
        targets.push({ kind: 'ctx', id: l.id, segs: segsOf(pts, l.closed) });
      }
      for (const m of D.marks) {
        const [sx, sy] = P(m.at[0], m.at[1], D.terrain(m.at[0], m.at[1]));
        if (m.kind === 'text') ctxOut.push(`<text x="${sx}" y="${sy}" font-size="${(m.name.length > 3 ? 12 : 10) * k}" fill="var(--ui-fg-secondary)" font-family="Inter, sans-serif" text-anchor="middle">${esc(m.name)}</text>`);
        else if (m.kind === 'tree') ctxOut.push(`<circle cx="${sx}" cy="${sy}" r="${m.r}" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1" ${NS}/>`);
        else ctxOut.push(`<circle cx="${sx}" cy="${sy}" r="0.45" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1.25" ${NS}/>`);
      }
      out.push(`<g opacity="${(V.ctx / 100).toFixed(2)}">${ctxOut.join('')}</g>`, ...pre);
    }
    if (R.cloud && !gone('cloud')) {
      // Cloud points of an open place red, yellow while that place is worked on, faint once left out.
      const { bad, out: outN } = cloudState();
      let d = '', dOut = '', dBad = '', dLit = '';
      D.cloud.forEach(([x, y, z], i) => {
        const [sx, sy] = P(x, y, z);
        if (bad.has(i)) (worked(bad.get(i)) ? (dLit += dot(sx, sy)) : (dBad += dot(sx, sy)));
        else if (outN.has(i)) dOut += dot(sx, sy);
        else d += dot(sx, sy);
      });
      const selC = V.sel.includes('cloud');
      out.push(`<path d="${d}" stroke="${selC ? 'var(--ui-color-blue)' : 'var(--ui-fg-tertiary)'}" stroke-opacity="${selC ? 1 : 0.5}" stroke-width="${selC ? 2.2 : 1.6}" stroke-linecap="round" ${NS}/>`);
      if (dOut) out.push(`<path d="${dOut}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".15" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
      if (dBad) out.push(`<path d="${dBad}" stroke="var(--ui-color-red)" stroke-width="3" stroke-linecap="round" ${NS}/>`);
      if (dLit) out.push(`<path d="${dLit}" stroke="var(--ui-color-yellow)" stroke-width="3.5" stroke-linecap="round" ${NS}/>`);
    }
    if (!gone('pts')) {
      let d = '', x = '';
      for (const p of D.points) {
        const [sx, sy] = P(p.x, p.y, p.z ?? D.terrain(p.x, p.y));
        if (leave.has(p.id)) { const s = 3 * k; x += `M${sx - s} ${sy - s}L${sx + s} ${sy + s}M${sx - s} ${sy + s}L${sx + s} ${sy - s}`; }
        else if (p.z != null) d += dot(sx, sy);
        targets.push({ kind: 'point', id: p.id, x: sx, y: sy });
      }
      if (V.sel.includes('pts')) out.push(`<path d="${d}" stroke="var(--ui-color-blue)" stroke-width="9" stroke-linecap="square" ${NS}/>`);
      out.push(`<path d="${d}" stroke="var(--ui-fg-secondary)" stroke-width="3.5" stroke-linecap="round" ${NS}/>`);
      if (x) out.push(`<path d="${x}" stroke="var(--ui-fg-secondary)" stroke-width="1.25" ${NS}/>`);
    }
    const ST = {
      none: 'stroke="var(--ui-color-red)" stroke-width="1.5" stroke-dasharray="5 4"',
      breakline: 'stroke="var(--ui-fg-primary)" stroke-width="1.75"',
      formline: 'stroke="var(--ui-fg-secondary)" stroke-width="1.5" stroke-dasharray="7 4"',
      boundary: 'stroke="var(--ui-fg-primary)" stroke-width="2.75"',
      hole: 'stroke="var(--ui-fg-secondary)" stroke-width="2.25"',
      points: 'stroke="var(--ui-fg-tertiary)" stroke-width="1" stroke-dasharray="1 5"',
    };
    const M = places();
    const workedLines = new Set(uniq([...V.psel, ...V.lit]).map((id) => M.get(id)?.p.line).filter(Boolean));
    const arrows = [];
    for (const l of live()) {
      const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
      const closed = l.closed || closedS.has(l.id);
      const d = pathOf(pts, closed);
      const sel = V.sel.includes(l.id), hov = V.hover.includes(l.id);
      const style = workedLines.has(l.id) ? 'stroke="var(--ui-color-yellow)" stroke-width="2.75"' : sel ? 'stroke="var(--ui-color-blue)" stroke-width="2.75"' : ST[roleOf(l.id)];
      out.push(`<path d="${d}" fill="none" ${style} stroke-linejoin="round" ${NS}/>`);
      if (hov && !sel) out.push(`<path d="${d}" fill="none" stroke="var(--ui-color-blue)" stroke-opacity=".5" stroke-width="2.75" stroke-linejoin="round" ${NS}/>`);
      if (sel) {
        const [p1, p2] = [pts[pts.length - 2], pts[pts.length - 1]];
        const a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), s = 10 * k;
        arrows.push(`<path d="M${p2[0]} ${p2[1]}L${p2[0] - s * Math.cos(a - 0.4)} ${p2[1] - s * Math.sin(a - 0.4)}L${p2[0] - s * Math.cos(a + 0.4)} ${p2[1] - s * Math.sin(a + 0.4)}Z" fill="var(--ui-color-blue)"/>`);
      }
      targets.push({ kind: 'line', id: l.id, segs: segsOf(pts, closed) });
    }
    out.push(...arrows);
    for (const cp of R.crops) out.push(`<path d="M${cp.map((q) => P(q[0], q[1]).join(' ')).join('L')}Z" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1.25" stroke-dasharray="3 3" ${NS}/>`);
    if (V.tool === 'crop' && V.cropDraft.length) {
      out.push(`<path d="M${V.cropDraft.map((q) => P(q[0], q[1]).join(' ')).join('L')}" fill="none" stroke="var(--ui-color-yellow)" stroke-width="1.5" ${NS}/>`);
      out.push(`<path d="${V.cropDraft.map((q) => dot(...P(q[0], q[1]))).join('')}" stroke="var(--ui-color-yellow)" stroke-width="6" stroke-linecap="round" ${NS}/>`);
    }
    // Places at a point: a marker, red while open, yellow while worked on.
    for (const st of stages)
      for (const p of st.open) {
        if (p.line || p.fit) continue;
        const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
        const f = V.psel.includes(p.id), lit = V.lit.includes(p.id);
        out.push(`<path d="${dot(sx, sy)}" stroke="var(--ui-bg-view)" stroke-width="${f || lit ? 18 : 13}" stroke-linecap="round" ${NS}/>`);
        out.push(`<path d="${dot(sx, sy)}" stroke="${f || lit ? 'var(--ui-color-yellow)' : 'var(--ui-color-red)'}" stroke-width="${f || lit ? 14 : 9}" stroke-linecap="round" ${NS}/>`);
        targets.push({ kind: 'marker', id: p.id, x: sx, y: sy, label: p.label });
      }
    if (V.box) {
      // Window left to right solid, crossing right to left dashed (lab .lab-select-box, as RIB).
      const { x0, y0, x1, y1 } = V.box, cross = x1 < x0;
      out.push(`<rect x="${Math.min(x0, x1)}" y="${Math.min(y0, y1)}" width="${Math.abs(x1 - x0)}" height="${Math.abs(y1 - y0)}" fill="var(--ui-color-blue)" fill-opacity="${cross ? 0.06 : 0.1}" stroke="var(--ui-color-blue)" stroke-width="1" ${cross ? 'stroke-dasharray="4 3"' : ''} ${NS}/>`);
    }
    svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
    svg.innerHTML = out.join('');
  }

  // ---- Overlays: menus (the library Menu), the close question ---------------------------------------
  // One menu row everywhere: 28 px, icons only when every row has one, the key or the reason at the end,
  // dividers instead of headings, no check where the trigger shows the choice, width from the content.
  function menuItems() {
    if (!V.menu) return [];
    if (V.menu.step !== undefined) {
      const s = plan().steps[V.menu.step];
      if (!s) return [];
      // A step's alternatives: what keeps every source, then after the line what cuts or removes; each
      // with how many places it resolves.
      const row = (m) => ({ a: 'alt', val: m.mk, label: m.label, hint: String(m.covers.length), cur: !!s.m && s.m.mk === m.mk });
      const keep = s.alts.filter((m) => !m.cut).map(row), cut = s.alts.filter((m) => m.cut).map(row);
      return [...keep, ...(keep.length && cut.length ? [{ sep: true }] : []), ...cut];
    }
    const cur = V.menu.ids.map(roleOf);
    const one = cur.every((r) => r === cur[0]) ? cur[0] : null;
    const item = (r, i) => {
      const dis = V.menu.h && ELEV.includes(r);
      return { a: 'mi', val: r, icon: RI[r], label: RL[r], kbd: dis ? '' : String(i + 1), reason: dis ? 'No height' : '', disabled: dis, cur: one === r };
    };
    return [...ELEV.map((r, i) => item(r, i)), { sep: true }, ...['boundary', 'hole'].map((r, i) => item(r, i + 3)), { sep: true }, { a: 'mi', val: 'remove', icon: I.trash, label: 'Remove', kbd: 'Del' }];
  }
  function renderOver() {
    let h = '';
    let anchor = null;
    if (V.menu) {
      anchor = V.menu.step !== undefined ? parts.issues.querySelector(`.pick[data-i="${V.menu.step}"]`) : win.querySelector(`.role[data-key="${CSS.escape(V.menu.key)}"]`);
      const items = menuItems();
      if (!anchor || !items.length) V.menu = null;
      else {
        if (V.menu.hi === undefined) { const c = items.findIndex((it) => it.cur); V.menu.hi = c >= 0 ? c : items.findIndex((it) => !it.sep && !it.disabled); }
        const icons = items.some((it) => it.icon);
        h += `<div class="menu${icons ? ' icons' : ''}" role="menu">${items.map((it, i) => it.sep ? '<hr>' :
          `<button class="mi${i === V.menu.hi ? ' hi' : ''}" role="menuitem" data-i="${i}" data-a="${it.a}" data-val="${esc(it.val)}" ${it.disabled ? 'disabled' : ''}>${it.icon || ''}<span class="ml">${esc(it.label)}</span>${
            it.reason ? `<span class="why">${it.reason}</span>` : it.kbd ? `<kbd>${it.kbd}</kbd>` : it.hint ? `<span class="mh">${it.hint}</span>` : ''}</button>`).join('')}${V.menu.step === undefined ? vt(7) : ''}</div>`;
      }
    }
    if (V.closing)
      h += `<div class="confirm" role="alertdialog" aria-label="Close ${esc(R.name)}?"><div class="ct">Close ${esc(R.name)}?</div><div class="cb"><button class="btn" data-a="c-discard"><span>Discard draft</span></button><button class="btn primary" data-a="c-keep"><span>Keep draft</span></button></div></div>`;
    parts.over.innerHTML = h;
    const mn = parts.over.querySelector('.menu');
    if (mn && anchor) {
      // At its field, inside the window with 8 px to its edge: below, above when only there is room.
      const wr = win.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), s = scale;
      mn.style.minWidth = ar.width / s + 'px';
      mn.style.maxWidth = Math.max(280, ar.width / s) + 'px';
      const W = win.clientWidth, H = win.clientHeight;
      let left = (ar.left - wr.left) / s, top = (ar.bottom - wr.top) / s + 4;
      if (left + mn.offsetWidth > W - 8) left = W - 8 - mn.offsetWidth;
      if (top + mn.offsetHeight > H - 8) top = Math.max(8, (ar.top - wr.top) / s - 4 - mn.offsetHeight);
      mn.style.left = Math.max(8, left) + 'px';
      mn.style.top = top + 'px';
    }
  }
  function menuKey(ev) {
    const items = menuItems();
    const ok = items.map((it, i) => (it.sep || it.disabled ? -1 : i)).filter((i) => i >= 0);
    const at = ok.indexOf(V.menu.hi);
    if (ev.key === 'ArrowDown') V.menu.hi = ok[(at + 1) % ok.length];
    else if (ev.key === 'ArrowUp') V.menu.hi = ok[(at - 1 + ok.length) % ok.length];
    else if (ev.key === 'Home') V.menu.hi = ok[0];
    else if (ev.key === 'End') V.menu.hi = ok[ok.length - 1];
    else if (ev.key === 'Enter' || ev.key === ' ') { const it = items[V.menu.hi]; if (it) act(it.a, { dataset: { val: it.val } }, ev); return true; }
    else return false;
    renderOver();
    return true;
  }
  parts.over.addEventListener('mouseover', (ev) => {
    const mi = ev.target.closest('.mi:not(:disabled)');
    if (!mi || !V.menu || V.menu.hi === +mi.dataset.i) return;
    V.menu.hi = +mi.dataset.i;
    parts.over.querySelectorAll('.mi').forEach((e) => e.classList.toggle('hi', e === mi));
  });
  function closeMenu() {
    if (!V.menu) return;
    V.menu = null;
    renderSide();
    renderIssues();
    renderOver();
    restoreFocus();
  }

  function restoreFocus() {
    if (!V.listFocus || (document.activeElement && document.activeElement !== document.body)) return;
    win.querySelector(`[data-list="${V.listFocus}"]`)?.focus({ preventScroll: true });
  }
  function render() {
    document.documentElement.className = 'hc-theme-' + V.theme + (V.showV ? ' show-v' : '');
    win.classList.toggle('aside', V.aside);
    win.style.display = V.done ? 'none' : '';
    win.style.setProperty('--side-w', V.sideW + 'px');
    win.style.setProperty('--issues-w', V.issuesW + 'px');
    renderHead();
    renderSide();
    const open = renderIssues();
    renderFoot(open);
    renderStageChrome();
    renderView();
    renderOver();
    renderDesk();
    placeSplits();
    restoreFocus();
    document.querySelectorAll('.review [data-scn]').forEach((b) => b.classList.toggle('on', b.dataset.scn === V.scn));
    $('#tg-v').classList.toggle('on', V.showV);
    $('#tg-light').classList.toggle('on', V.theme === 'light');
    $('#notes').hidden = !V.notes;
    $('#tg-notes').classList.toggle('on', V.notes);
  }
  // Around the window everything is the mockup's own (violet): what the app does outside the window is
  // only said, not designed here.
  function renderDesk() {
    const d = $('#deskextra');
    if (V.done)
      d.innerHTML = `<div class="mock-note"><b>Mockup</b><span>Fenster geschlossen. Die Konsole meldet: „${esc(V.done)}“ (kein Toast).</span><button data-a="reopen">Fenster wieder öffnen</button></div>`;
    else if (V.aside)
      d.innerHTML = `<div class="mainview" style="left:${V.win.x}px;top:${V.win.y}px;width:${V.win.w}px;height:${V.win.h}px"></div>
        <div class="mock-note"><b>Mockup</b><span>Das Fenster ist zur Seite getreten. Hier wählt man im Hauptfenster mit dem Auswahlmanager, was dazukommt – im Mockup den Scan.</span>
          <button data-a="add-ok">Scan hinzufügen</button><button data-a="add-cancel">Abbrechen</button></div>`;
    else d.innerHTML = '';
  }
  let hintT;
  function mockHint(text) {
    const el = $('#mockhint');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(hintT);
    hintT = setTimeout(() => { el.hidden = true; }, 5000);
  }

  // ---- Zoom to a place ------------------------------------------------------------------------------
  let anim;
  function animateTo(target) {
    const from = { ...vb() }, t0 = performance.now();
    cancelAnimationFrame(anim);
    const step = (t) => {
      const u = Math.min(1, (t - t0) / 200), e = 1 - (1 - u) ** 3;
      V.vb[V.mode] = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
      renderView();
      if (u < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function zoomPlace(id) {
    const x = places().get(id);
    if (!x) return;
    const p = x.p, P = proj(V.mode);
    if (p.fit) return animateTo(fitBox(V.mode));
    if (p.line) {
      const pts = lineById[p.line].pts.map((q) => P(q[0], q[1], zOf(q)));
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const w = Math.max(x1 - x0, 12), h = Math.max(y1 - y0, 8);
      return animateTo(aspect({ x: (x0 + x1) / 2 - w * 0.65, y: (y0 + y1) / 2 - h * 0.65, w: w * 1.3, h: h * 1.3 }));
    }
    const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
    const w = V.mode === 'plan' ? 18 : 30;
    animateTo(aspect({ x: sx - w / 2, y: sy - w / 2, w, h: w }));
  }
  function selectPlace(id, add) {
    const x = places().get(id);
    if (!x) return;
    V.view = 'issues';
    V.kinds[x.st.id] = true;
    if (x.res) V.resolved = true;
    else if (x.st.open.findIndex((p) => p.id === id) >= CAP) V.more.add(x.st.id);
    V.psel = add ? (V.psel.includes(id) ? V.psel.filter((i) => i !== id) : [...V.psel, id]) : [id];
    LISTS.iss.st.anchor = LISTS.iss.st.focus = id;
    V.listFocus = 'iss';
    afterSel('iss', !add);
  }
  function nav(dir) {
    const all = check().stages.flatMap((s) => s.open.map((p) => p.id));
    if (!all.length) return;
    const i = all.indexOf(LISTS.iss.st.focus);
    selectPlace(all[i < 0 ? (dir > 0 ? 0 : all.length - 1) : (i + dir + all.length) % all.length], false);
  }
  function setRoles(ids, val) {
    if (val === 'remove') return change((r) => { r.removed.push(...ids.filter((i) => !r.removed.includes(i))); });
    const ok = ids.filter((i) => lineById[i] && !(lineById[i].heightless && ELEV.includes(val)));
    if (!ok.length || ok.every((i) => roleOf(i) === val)) return render();
    change((r) => {
      for (const i of ok) r.roles[i] = val;
      // One boundary line is the outline.
      if (val === 'boundary') for (const l of D.lines) if (l.id !== ok[ok.length - 1] && r.roles[l.id] === 'boundary') delete r.roles[l.id];
    });
  }

  // ---- Actions ------------------------------------------------------------------------------------
  function act(a, el, ev) {
    const ds = el.dataset || {};
    switch (a) {
      case 'undo': return undo();
      case 'redo': return redo();
      case 'detach': return mockHint('Mockup: „Detach“ löst das Fenster in ein eigenes Betriebssystem-Fenster (hier nicht gebaut).');
      case 'close': V.closing = !V.closing; V.menu = null; return render();
      case 'c-discard': case 'discard': V.closing = false; V.done = V.editing ? 'Changes discarded' : 'Draft discarded'; return render();
      case 'c-keep': V.closing = false; V.done = `${R.name} kept as draft`; return render();
      case 'create': {
        const g = geometry();
        V.done = `${R.name} ${V.editing ? 'updated' : 'created'} · ${R.cloud && !gone('cloud') ? compact(Math.round(D.cloudCount * 1.96)) : num(g.tris.length)} triangles`;
        return render();
      }
      case 'reopen': V.done = null; return render();
      case 'add': V.aside = true; V.menu = null; return render();
      case 'add-cancel': V.aside = false; return render();
      case 'add-ok': V.aside = false; return change((r) => { r.cloud = true; r.removed = r.removed.filter((x) => x !== 'cloud'); });
      case 'twisty': V.open.has(ds.key) ? V.open.delete(ds.key) : V.open.add(ds.key); return render();
      case 'role': {
        let ids = ds.ids.split(',');
        // A row inside a larger selection sets the role of the whole selection (RIB: the common
        // property of everything marked); the fixed rows (points, cloud) have no role to set.
        if (ids.every((i) => V.sel.includes(i)) && V.sel.length > ids.length) ids = V.sel.filter((i) => lineById[i]);
        // Second click on the trigger closes.
        V.menu = V.menu && V.menu.key === ds.key ? null : { key: ds.key, ids, h: ids.every((i) => lineById[i]?.heightless) };
        renderSide();
        return renderOver();
      }
      case 'mi': { const ids = V.menu.ids; V.menu = null; return setRoles(ids, ds.val); }
      case 'outline': return change((r) => { r.outline = ds.val; });
      case 'crop-rm': return change((r) => { r.crops.splice(+ds.i, 1); });
      case 'unapply': return change((r) => unapply(r, ds.mk));
      case 'tab': V.view = ds.val; V.lit = []; V.menu = null; parts.issues.innerHTML = ''; return render();
      case 'filter': V.resolved = !V.resolved; return render();
      case 'mode': V.mode = ds.val; if (V.mode === '3d' && V.tool === 'crop') V.tool = null; V.hover = []; return render();
      case 'zoom': return animateTo(fitBox(V.mode));
      case 'tool': V.tool = V.tool === ds.val ? null : ds.val; V.cropDraft = []; return render();
      case 'kind': V.kinds[ds.id] = V.kinds[ds.id] === false; return render();
      case 'plan': V.plan = !V.plan; V.menu = null; return render();
      case 'more': V.more.add(ds.id); return render();
      case 'prev': return nav(-1);
      case 'next': return nav(1);
      case 'seg': return selectPlace(ds.id, ev.ctrlKey || ev.metaKey);
      case 'opt': {
        const sel = selPlaces();
        return change((r) => { for (const x of sel) { const o = x.p.opts.find((q) => q.mk === ds.mk); if (o && !o.tool) o.apply(r, [x.p]); } });
      }
      case 'opt-all': case 'fx-apply': { const m = measureByMk(ds.mk); return m && applyMeasures([m]); }
      case 'opt-tool': return mockHint('Mockup: „Assign heights…“ öffnet die Funktion Höhen zuweisen (eigenes Fenster, hier nicht gebaut).');
      case 'applyplan': return applyMeasures(plan().steps.filter((s) => s.m).map((s) => s.m));
      case 'step-menu': {
        V.menu = V.menu && V.menu.step === +ds.i ? null : { step: +ds.i };
        renderIssues();
        return renderOver();
      }
      case 'alt': {
        const s = plan().steps[V.menu.step];
        if (s) V.pick[s.key] = ds.val;
        V.menu = null;
        return render();
      }
    }
  }
  win.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    // A press outside an open menu closes it (and does nothing else, unless it is a control).
    if (V.menu && !ev.target.closest('.menu') && !(el && ['role', 'step-menu'].includes(el.dataset.a))) { closeMenu(); if (!el) return; }
    if (!el || el.disabled) return;
    if (['rename-start', 'maxedge', 'neard', 'slider'].includes(el.dataset.a)) return;
    act(el.dataset.a, el, ev);
  });
  $('#desk').addEventListener('click', (ev) => {
    const el = ev.target.closest('#deskextra [data-a]');
    if (el && !el.disabled) act(el.dataset.a, el, ev);
  });
  win.addEventListener('dblclick', (ev) => { if (ev.target.closest('[data-a="rename-start"]')) { V.renaming = true; renderHead(); } });
  // Number fields: a number is taken (comma or point), anything else stays in the field, red, with its
  // reason at the field (Eingabefeld: nie stumm verwerfen).
  win.addEventListener('change', (ev) => {
    const a = ev.target.dataset.a;
    if (a !== 'maxedge' && a !== 'neard') return;
    const text = String(ev.target.value).trim().replace(',', '.').replace(/\s*(cm|m)$/i, '');
    const v = /^\d*\.?\d+$|^\d+\.$/.test(text) ? parseFloat(text) : NaN;
    if (!(v > 0)) {
      const cell = ev.target.closest('.num');
      cell.classList.add('bad');
      cell.dataset.tip = 'Not a number';
      showTip(cell);
      return;
    }
    if (a === 'maxedge') change((r) => { r.maxEdge = v; });
    else change((r) => { r.nearD = Math.min(0.5, v / 100); });
  });
  win.addEventListener('input', (ev) => {
    const cell = ev.target.closest('.num.bad');
    if (cell) { cell.classList.remove('bad'); delete cell.dataset.tip; }
  });
  win.addEventListener('focusin', (ev) => { if (ev.target.matches('.num input')) ev.target.select(); });
  const endRename = (v) => { V.renaming = false; if (v && v !== R.name) change((r) => { r.name = v; }); else renderHead(); };
  win.addEventListener('keydown', (ev) => {
    if (ev.target.id === 'rename') {
      if (ev.key === 'Enter') endRename(ev.target.value.trim());
      if (ev.key === 'Escape') { V.renaming = false; renderHead(); }
      ev.stopPropagation();
    } else if (ev.target.matches && ev.target.matches('.num input')) {
      if (ev.key === 'Enter') ev.target.blur();
      if (ev.key === 'Escape') { ev.target.value = ev.target.defaultValue; ev.target.blur(); }
      ev.stopPropagation();
    } else if (ev.target.matches && ev.target.matches('.slider')) {
      const d = ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? 5 : ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -5 : 0;
      if (!d) return;
      V.ctx = Math.max(0, Math.min(100, V.ctx + d));
      renderStageChrome();
      renderView();
      $('.slider').focus();
      ev.preventDefault();
      ev.stopPropagation();
    }
  });
  win.addEventListener('focusout', (ev) => { if (ev.target.id === 'rename' && V.renaming) endRename(ev.target.value.trim()); });

  // Lists: press selects (as a file manager), dragging over rows takes the range.
  let dragSel = null;
  win.addEventListener('pointerdown', (ev) => {
    const listEl = ev.target.closest('[data-list]');
    if (listEl) V.listFocus = listEl.dataset.list;
    else if (!ev.target.closest('.menu, .pane, .ihead, .plan')) V.listFocus = null;
    const rowEl = ev.target.closest('[data-row]');
    if (!rowEl || !listEl || ev.button !== 0 || ev.target.closest('button, input, .field')) return;
    if (V.menu) closeMenu();
    const name = listEl.dataset.list, L = LISTS[name], key = rowEl.dataset.row;
    const ctrl = ev.ctrlKey || ev.metaKey;
    listPress(name, key, ev);
    dragSel = { name, base: ctrl ? L.get().slice() : [], from: ev.shiftKey ? L.st.anchor : key, last: key };
    afterSel(name, !ev.shiftKey && !ctrl);
  });
  document.addEventListener('pointermove', (ev) => {
    if (!dragSel) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const rowEl = el && el.closest('[data-row]'), listEl = el && el.closest('[data-list]');
    if (!rowEl || !listEl || listEl.dataset.list !== dragSel.name || rowEl.dataset.row === dragSel.last) return;
    const L = LISTS[dragSel.name];
    dragSel.last = rowEl.dataset.row;
    L.set(uniq([...dragSel.base, ...rangeIds(L.rows(), dragSel.from, dragSel.last)]));
    L.st.focus = dragSel.last;
    afterSel(dragSel.name, false);
  });
  document.addEventListener('pointerup', () => { dragSel = null; });

  // Hover: a source row lights its lines in the view (what a click would take), a line lights its row.
  win.addEventListener('mouseover', (ev) => {
    if (!ev.target.closest('#side') || dragSel) return;
    const row = ev.target.closest('.row.src');
    const ids = row ? row.dataset.ids.split(',') : [];
    if (ids.join() !== V.hover.join()) { V.hover = ids; renderView(); }
  });
  parts.side.addEventListener('mouseleave', () => { if (V.hover.length) { V.hover = []; renderView(); } });
  // The pointer over a fix draws it into the profile; over a plan step, a fix of the Fixes view or an
  // „All n“ it shows the places that would be resolved — in the list, the progress and the view.
  function setLit(lit) {
    if (lit.join() === V.lit.join()) return;
    V.lit = lit;
    renderView();
    parts.issues.querySelectorAll('.bar i[data-id], .row.place').forEach((e) => e.classList.toggle('lit', lit.includes(e.dataset.id || e.dataset.row)));
  }
  parts.issues.addEventListener('mouseover', (ev) => {
    const fix = ev.target.closest('.pane .fix');
    const mk = fix ? fix.dataset.mk : null;
    if (mk !== V.preview) {
      V.preview = mk;
      const pr = parts.issues.querySelector('svg.prof'), sel = selPlaces();
      if (pr && sel.length === 1 && sel[0].p.pair) pr.outerHTML = profile(sel[0].p, mk);
    }
    const st = ev.target.closest('.pstep'), fx = ev.target.closest('.fix[data-lit]'), all = ev.target.closest('[data-a="opt-all"]');
    let lit = [];
    if (st) { const s = plan().steps[+st.dataset.step]; lit = s ? [...s.ids] : []; }
    else if (fx || all) { const m = measureByMk((fx || all).dataset.mk); lit = m ? m.covers.map((p) => p.id) : []; }
    setLit(lit);
  });
  parts.issues.addEventListener('mouseleave', () => {
    setLit([]);
    if (V.preview) { V.preview = null; const pr = parts.issues.querySelector('svg.prof'), sel = selPlaces(); if (pr && sel.length === 1 && sel[0].p.pair) pr.outerHTML = profile(sel[0].p, null); }
  });

  // Keys. Esc never closes the window: it leaves the question, a menu, a tool, then the chosen places,
  // then the selection (Escape-Leiter). Ctrl+Z / Ctrl+Y act on the draft; Enter creates when nothing is
  // open; F8 / Shift+F8 step through the open places; a list with the keyboard takes the list keys; 1–5
  // and Del set the role of the selected lines.
  document.addEventListener('keydown', (ev) => {
    if (V.done || V.aside) return;
    if (ev.target.closest && ev.target.closest('input')) return;
    const ctrl = ev.ctrlKey || ev.metaKey;
    const keySel = () => (V.menu ? V.menu.ids || [] : V.sel);
    const lineSel = () => keySel().filter((i) => lineById[i]);
    let handled = true;
    if (ev.key === 'Escape') {
      if (V.closing) V.closing = false;
      else if (V.menu) return closeMenu(), ev.preventDefault();
      else if (V.tool) { V.tool = null; V.cropDraft = []; }
      else if (V.psel.length) V.psel = [];
      else V.sel = [];
      render();
    } else if (V.menu && menuKey(ev)) handled = true;
    else if (V.listFocus && !V.menu && !V.closing && listKey(V.listFocus, ev)) handled = true;
    else if (ctrl && ev.key.toLowerCase() === 'z' && !ev.shiftKey) undo();
    else if (ctrl && (ev.key.toLowerCase() === 'y' || ev.key.toLowerCase() === 'z')) redo();
    else if (ev.key === 'Enter') {
      if (ev.target.closest && ev.target.closest('button')) return;
      if (V.closing) act('c-keep', document.body, ev);
      else if (V.tool === 'crop' && V.cropDraft.length >= 3) finishCrop();
      else if (!V.tool && !V.menu && check().open === 0) act('create', document.body, ev);
    } else if (/^[1-5]$/.test(ev.key) && !ctrl && lineSel().length) {
      const ids = lineSel();
      V.menu = null;
      setRoles(ids, ROLES[+ev.key - 1]);
    } else if (ev.key === 'Delete' && keySel().length && V.listFocus !== 'iss') {
      const ids = keySel().slice();
      V.menu = null;
      setRoles(ids, 'remove');
    } else if (ev.key === 'F8') nav(ev.shiftKey ? -1 : 1);
    else handled = false;
    if (handled) ev.preventDefault();
  });
  function finishCrop() {
    const pts = V.cropDraft.slice();
    V.cropDraft = [];
    V.tool = null;
    change((r) => { r.crops.push(pts); });
  }

  // ---- Slider (other elements' opacity): drag, arrow keys, double-click resets -----------------------
  win.addEventListener('pointerdown', (ev) => {
    const sl = ev.target.closest('.slider');
    if (!sl) return;
    ev.preventDefault();
    sl.focus();
    const set = (e) => {
      const rc = sl.getBoundingClientRect();
      V.ctx = Math.round(Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)) * 20) * 5;
      sl.querySelector('.fill').style.width = V.ctx + '%';
      sl.querySelector('.thumb').style.left = V.ctx + '%';
      sl.parentElement.dataset.tip = `Other elements · ${V.ctx} %`;
      showTip(sl.parentElement);
      renderView();
    };
    set(ev);
    const up = () => { removeEventListener('pointermove', set); removeEventListener('pointerup', up); hideTip(); };
    addEventListener('pointermove', set);
    addEventListener('pointerup', up);
  });
  win.addEventListener('dblclick', (ev) => { if (ev.target.closest('.slider')) { V.ctx = 35; renderStageChrome(); renderView(); } });

  // ---- View input: wheel zooms, right or middle drag pans, left drag selects (box), click picks -----
  const tip = $('#vtip');
  function toView(ev) {
    const rc = svg.getBoundingClientRect(), b = vb();
    const fx = (ev.clientX - rc.left) / rc.width, fy = (ev.clientY - rc.top) / rc.height;
    return { x: b.x + fx * b.w, y: b.y + fy * b.h, tol: (8 / rc.width) * b.w };
  }
  function hit(ev, kinds) {
    const { x, y, tol } = toView(ev);
    let best = null, bd = tol;
    for (const t of targets) {
      if (!kinds.includes(t.kind)) continue;
      let d;
      if (t.segs) {
        d = Infinity;
        for (const [p, q] of t.segs) {
          const vx = q[0] - p[0], vy = q[1] - p[1], L = vx * vx + vy * vy || 1;
          const u = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / L));
          d = Math.min(d, Math.hypot(x - p[0] - u * vx, y - p[1] - u * vy));
        }
        if (t.kind === 'ctx') d *= 1.4;
      } else d = Math.hypot(t.x - x, t.y - y) * (t.kind === 'marker' ? 0.6 : 1);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  const openGroupOf = (id) => { const k = groupKeyOf(id); if (k) V.open.add(k); };
  let drag = null;
  svg.addEventListener('contextmenu', (ev) => ev.preventDefault());
  svg.addEventListener('pointerdown', (ev) => {
    if (V.menu) closeMenu();
    drag = { x: ev.clientX, y: ev.clientY, vb: { ...vb() }, moved: false, pan: ev.button !== 0, w: toView(ev), ctrl: ev.ctrlKey || ev.metaKey };
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (drag.moved) {
        tip.hidden = true;
        if (drag.pan) {
          const rc = svg.getBoundingClientRect();
          V.vb[V.mode] = { ...drag.vb, x: drag.vb.x - (dx / rc.width) * drag.vb.w, y: drag.vb.y - (dy / rc.height) * drag.vb.h };
        } else if (!V.tool) {
          const w = toView(ev);
          V.box = { x0: drag.w.x, y0: drag.w.y, x1: w.x, y1: w.y };
        }
        renderView();
        return;
      }
    }
    const t = hit(ev, V.tool === 'pick' ? ['marker', 'point'] : ['marker', 'line', 'point', 'ctx']);
    const id = t && (t.kind === 'line' || t.kind === 'ctx') ? [t.id] : [];
    if (id.join() !== V.hover.join()) {
      V.hover = id;
      renderView();
      parts.side.querySelectorAll('.row.src').forEach((r) => r.classList.toggle('hov', r.dataset.ids.split(',').some((i) => id.includes(i))));
    }
    if (t) {
      const sr = stage.getBoundingClientRect();
      let text = '';
      if (t.kind === 'line') { const l = lineById[t.id], r = roleOf(l.id); text = `${esc(l.name)} <span class="t">· ${r === 'none' ? 'No role' : RL[r]}</span>`; }
      else if (t.kind === 'ctx') text = `Add ${esc(lineById[t.id].name)} <span class="t">· Ctrl+click</span>`;
      else if (t.kind === 'marker') text = esc(t.label);
      else { const p = pointById[t.id]; text = `${p.no} <span class="t">· ${leaveSet().has(p.id) ? 'Left out' : p.z == null ? 'No height' : num(p.z, 3)}</span>`; }
      tip.innerHTML = text;
      tip.style.left = (ev.clientX - sr.left) / scale + 14 + 'px';
      tip.style.top = (ev.clientY - sr.top) / scale + 14 + 'px';
      tip.hidden = false;
    } else tip.hidden = true;
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; if (V.hover.length && !drag) { V.hover = []; renderView(); } });
  svg.addEventListener('pointerup', (ev) => {
    const d = drag;
    drag = null;
    if (!d) return;
    V.listFocus = null;
    if (V.box) {
      // Window left to right takes what lies inside; crossing right to left what it touches (CAD).
      const { x0, y0, x1, y1 } = V.box;
      const bx0 = Math.min(x0, x1), bx1 = Math.max(x0, x1), by0 = Math.min(y0, y1), by1 = Math.max(y0, y1);
      const crossing = x1 < x0;
      const inB = (p) => p[0] >= bx0 && p[0] <= bx1 && p[1] >= by0 && p[1] <= by1;
      const ids = targets.filter((t) => t.kind === 'line').filter((t) =>
        crossing
          ? t.segs.some(([p, q]) => [0, 0.25, 0.5, 0.75, 1].some((u) => inB([p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])])))
          : t.segs.every(([p, q]) => inB(p) && inB(q)),
      ).map((t) => t.id);
      V.box = null;
      V.sel = d.ctrl ? uniq([...V.sel, ...ids]) : ids;
      ids.forEach(openGroupOf);
      return render();
    }
    if (d.moved || d.pan) return;
    if (V.tool === 'crop') {
      const { x, y, tol } = toView(ev);
      const w = [x, 40 - y], f = V.cropDraft[0];
      if (f && V.cropDraft.length >= 3 && Math.hypot(f[0] - w[0], f[1] - w[1]) < tol * 1.5) return finishCrop();
      V.cropDraft.push(w);
      renderSide();
      return renderView();
    }
    if (V.tool === 'pick') {
      // S10: a single point is left out of this surface (again: back in), never out of its source.
      const t = hit(ev, ['point']);
      if (!t) return;
      const pid = t.id;
      if (R.leftOut.includes(pid)) return change((r) => { r.leftOut = r.leftOut.filter((x) => x !== pid); });
      return change((r) => { r.leftOut.push(pid); });
    }
    const t = hit(ev, ['marker', 'line', 'ctx']);
    if (t && t.kind === 'marker') return selectPlace(t.id, d.ctrl);
    if (t && t.kind === 'ctx') {
      // Ctrl+click takes an element of the plan into the surface; a plain click does nothing.
      if (!d.ctrl) return;
      V.sel = [t.id];
      return change((r) => { r.added.push(t.id); });
    }
    if (t && t.kind === 'line') {
      openGroupOf(t.id);
      V.sel = d.ctrl ? (V.sel.includes(t.id) ? V.sel.filter((i) => i !== t.id) : [...V.sel, t.id]) : [t.id];
      LISTS.src.st.anchor = LISTS.src.st.focus = t.id;
      render();
      parts.side.querySelector('.row.is-selected')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    // A click on nothing lets go of the selection and of the chosen places.
    V.sel = [];
    V.psel = [];
    render();
  });
  svg.addEventListener('dblclick', () => { if (V.tool === 'crop' && V.cropDraft.length >= 3) finishCrop(); });
  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const b = vb(), { x, y } = toView(ev);
    const f = ev.deltaY > 0 ? 1.15 : 1 / 1.15;
    V.vb[V.mode] = { x: x - (x - b.x) * f, y: y - (y - b.y) * f, w: b.w * f, h: b.h * f };
    renderView();
  }, { passive: false });

  // ---- Product tooltip (never the browser's): 450 ms, then warm for 800 ms; a cut name shows whole ----
  const tipEl = $('#tip');
  let tipT, warmT, warm = false, tipFor = null;
  function showTip(el, text = el.dataset.tip) {
    if (!text) return;
    tipFor = el;
    tipEl.textContent = text;
    tipEl.hidden = false;
    const r = el.getBoundingClientRect(), tw = tipEl.offsetWidth;
    const x = Math.max(8, Math.min(innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
    let y = r.bottom + 8;
    if (y + 30 > innerHeight) y = r.top - 36;
    tipEl.style.left = x + 'px';
    tipEl.style.top = y + 'px';
  }
  function hideTip() {
    clearTimeout(tipT);
    if (!tipEl.hidden) { warm = true; clearTimeout(warmT); warmT = setTimeout(() => (warm = false), 800); }
    tipEl.hidden = true;
    tipFor = null;
  }
  document.addEventListener('mouseover', (ev) => {
    let el = ev.target.closest('[data-tip]');
    let text = el && el.dataset.tip;
    if (!el) {
      // A name the layout had to cut stands whole in its tooltip (Namen bleiben vollständig).
      const n = ev.target.closest('.name, .fl, .fv, .pt');
      if (n && n.scrollWidth > n.clientWidth + 1) { el = n; text = n.textContent; }
    }
    if (el === tipFor) return;
    hideTip();
    if (!el || el.closest('[aria-expanded="true"]') || dragSel) return;
    tipT = setTimeout(() => showTip(el, text), warm ? 0 : 450);
  });
  document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.slider')) hideTip(); }, true);

  // ---- Window frame: move, size, split lines --------------------------------------------------------
  let scale = 1;
  const desk = $('#desk'), scaler = $('#scaler');
  function layout() {
    const W = desk.clientWidth, H = desk.clientHeight;
    const MW = 1220, MH = 700, M = 20;
    scale = Math.min(1, W / (MW + 2 * M), H / (MH + 2 * M));
    const sw = W / scale, sh = H / scale;
    scaler.style.width = sw + 'px';
    scaler.style.height = sh + 'px';
    scaler.style.transform = `scale(${scale})`;
    if (!V.win || V.win.auto) V.win = { x: M, y: M, w: Math.min(sw - 2 * M, 1680), h: Math.min(sh - 2 * M, 980), auto: true };
    if (V.win.auto) V.win.x = Math.max(M, (sw - V.win.w) / 2);
    Object.assign(win.style, { left: V.win.x + 'px', top: V.win.y + 'px', width: V.win.w + 'px', height: V.win.h + 'px' });
    V.vb = { plan: null, '3d': null };
  }
  function placeSplits() {
    $('#split-l').style.left = V.sideW + 'px';
    $('#split-r').style.left = V.win.w - V.issuesW + 'px';
  }
  function dragger(el, onMove, onDbl) {
    el.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('button, input')) return;
      ev.preventDefault();
      const sx = ev.clientX, sy = ev.clientY;
      const start = { ...V.win, sideW: V.sideW, issuesW: V.issuesW };
      const mv = (e) => onMove((e.clientX - sx) / scale, (e.clientY - sy) / scale, start);
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); V.vb = { plan: null, '3d': null }; render(); };
      addEventListener('pointermove', mv);
      addEventListener('pointerup', up);
    });
    if (onDbl) el.addEventListener('dblclick', (ev) => { if (!ev.target.closest('button, input, .title')) onDbl(); });
  }
  const applyWin = () => { Object.assign(win.style, { left: V.win.x + 'px', top: V.win.y + 'px', width: V.win.w + 'px', height: V.win.h + 'px' }); placeSplits(); renderView(); };
  dragger(parts.head, (dx, dy, s) => { V.win = { ...V.win, x: s.x + dx, y: s.y + dy, auto: false }; applyWin(); }, () => { V.win = null; layout(); render(); });
  dragger($('#edge-r'), (dx, dy, s) => { V.win = { ...V.win, w: Math.max(1000, s.w + dx), auto: false }; applyWin(); });
  dragger($('#edge-b'), (dx, dy, s) => { V.win = { ...V.win, h: Math.max(560, s.h + dy), auto: false }; applyWin(); });
  dragger($('#edge-rb'), (dx, dy, s) => { V.win = { ...V.win, w: Math.max(1000, s.w + dx), h: Math.max(560, s.h + dy), auto: false }; applyWin(); });
  dragger($('#split-l'), (dx, dy, s) => { V.sideW = Math.max(320, Math.min(520, s.sideW + dx)); win.style.setProperty('--side-w', V.sideW + 'px'); placeSplits(); }, () => { V.sideW = 384; render(); });
  dragger($('#split-r'), (dx, dy, s) => { V.issuesW = Math.max(340, Math.min(560, s.issuesW - dx)); win.style.setProperty('--issues-w', V.issuesW + 'px'); placeSplits(); }, () => { V.issuesW = 400; render(); });
  addEventListener('resize', () => { layout(); render(); });

  // ---- Review strip (Mockup) -----------------------------------------------------------------------
  const ROLES_SET = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GH1: 'breakline', GH2: 'breakline', GR: 'boundary', GEB: 'hole' };
  function scenario(name) {
    R = base();
    U.undo = []; U.redo = [];
    Object.assign(V, { sel: [], psel: [], menu: null, closing: false, done: null, aside: false, tool: null, cropDraft: [], editing: false, scn: name, renaming: false, plan: true, hover: [], lit: [], preview: null, view: 'issues', resolved: false, pick: {}, listFocus: null });
    V.open = new Set(); V.kinds = {}; V.more = new Set();
    V.vb = { plan: null, '3d': null };
    V.mode = 'plan';
    for (const L of Object.values(LISTS)) { L.st.anchor = L.st.focus = null; L.kb = false; }
    if (name === 'half') R.roles = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GR: 'boundary' };
    else if (name !== 'start') { R.roles = { ...ROLES_SET }; R.removed = ['ZA']; }
    if (name === 'cloud') R.cloud = true;
    if (name === 'fixes') V.view = 'fixes';
    parts.issues.innerHTML = '';
    parts.side.scrollTop = 0;
    if (name === 'ready' || name === 'edit') {
      for (const s of plan().steps) if (!s.m) V.pick[s.key] = s.alts.find((m) => m.mk === 'from:g:Rinne')?.mk || s.alts[0].mk;
      for (const s of plan().steps) if (s.m) s.m.apply(R);
      V.pick = {};
    }
    if (name === 'edit') { V.editing = true; R.name = 'Hauptstraße Bestand'; }
    render();
    if (name === 'focus') {
      const st = check().stages.find((q) => q.id === 'cross');
      if (st && st.open[0]) requestAnimationFrame(() => selectPlace(st.open[0].id, false));
    }
  }
  document.querySelector('.review').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.scn) scenario(b.dataset.scn);
    if (b.id === 'tg-v') { V.showV = !V.showV; render(); }
    if (b.id === 'tg-light') { V.theme = V.theme === 'dark' ? 'light' : 'dark'; render(); }
    if (b.id === 'tg-notes') { V.notes = !V.notes; render(); }
  });
  $('#notes').addEventListener('click', (ev) => { if (ev.target.closest('.x')) { V.notes = false; render(); } });

  layout();
  scenario('start');
})();
