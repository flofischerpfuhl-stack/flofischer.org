// Flächenfenster – klickbares Mockup, Runde 2 (statisch, ohne Build). Englische UI wie im Lab; deutsche Texte
// nur im violetten Mockup-Rahmen (Leiste oben, Notizen, Vorschlag-Marken).
(() => {
  const D = window.DATA;
  // numbers.ts: no grouping, decimal point, real minus.
  const num = (v, d = 0) => (v < 0 && Math.abs(v).toFixed(d) !== (0).toFixed(d) ? '−' : '') + Math.abs(v).toFixed(d);
  const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(1) + ' k' : num(n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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
    pin: ic('<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
    spline: ic('<circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 17A12 12 0 0 1 17 5"/>'),
    pentagon: ic('<path d="m12 3 8.5 6.2-3.3 10.3H6.8L3.5 9.2Z"/>'),
    square: ic('<rect x="3" y="3" width="18" height="18" rx="2"/>'),
    chev: '<svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    more: '<svg class="i" viewBox="0 0 24 24" style="width:14px;height:14px" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    up: ic('<path d="m18 15-6-6-6 6"/>'),
    down: ic('<path d="m6 9 6 6 6-6"/>'),
    check: ic('<path d="M20 6 9 17l-5-5"/>'),
    cloud: ic('<g fill="currentColor" stroke="none"><circle cx="4" cy="14" r="1.3"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="13" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="20" cy="12" r="1.3"/><circle cx="7" cy="17" r="1.3"/><circle cx="15" cy="16" r="1.3"/><circle cx="11" cy="7" r="1.3"/><circle cx="19" cy="17" r="1.3"/></g>'),
    trash: ic('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
    layers: ic('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>'),
    out: ic('<circle cx="12" cy="12" r="9"/><path d="m8 8 8 8M16 8l-8 8"/>'),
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
  const ROLES = ['points', 'breakline', 'formline', 'boundary', 'hole'];
  const ELEV = ['points', 'breakline', 'formline'];
  const lineById = Object.fromEntries(D.lines.map((l) => [l.id, l]));
  const pointById = Object.fromEntries(D.points.map((p) => [p.id, p]));

  // ---- State ---------------------------------------------------------------------------------------
  const base = () => ({
    name: 'Surface 1', roles: {}, removed: [], added: [], corrections: [], leftOut: [],
    outline: 'hull', maxEdge: 25, crops: [], cloud: false, rules: { outside: false, near: false, dist: 0.05 },
  });
  let R = base();
  const U = { undo: [], redo: [] };
  const V = {
    editing: false, focus: null, sel: [], open: new Set(), stage: {}, more: new Set(), all: {}, plan: false,
    mode: 'plan', tool: null, cropDraft: [], closing: false, done: null, aside: false, menu: null, renaming: false,
    busy: false, showV: true, theme: 'dark', notes: false, vb: { plan: null, '3d': null }, hover: [], scn: 'start',
    win: null, sideW: 384, issuesW: 384, adding: true, ctx: 35, box: null,
  };
  const roleOf = (id) => R.roles[id] || 'none';
  const gone = (id) => R.removed.includes(id);
  const isSrc = (l) => (l.inSel || R.added.includes(l.id)) && !gone(l.id);
  const live = () => D.lines.filter(isSrc);
  const leaveSet = () => new Set([...R.corrections.flatMap((c) => c.leave || []), ...R.leftOut]);
  const closeSet = () => new Set(R.corrections.flatMap((c) => c.close || []));

  let busyTimer;
  function change(fn) {
    U.undo.push(JSON.stringify(R));
    U.redo = [];
    R = JSON.parse(JSON.stringify(R));
    const before = openOrder();
    fn(R);
    afterChange(before);
  }
  const openOrder = () => check().stages.map((s) => ({ id: s.id, open: s.open.map((p) => p.id) }));
  function afterChange(before) {
    // The focused place is fixed: the next open place of its stage takes the focus (Xcode, IDE quick fix).
    if (V.focus && !openPlace(V.focus)) {
      const st = before.find((s) => s.open.includes(V.focus));
      const now = st && check().stages.find((s) => s.id === st.id);
      let next = null;
      if (now) {
        const i = st.open.indexOf(V.focus);
        next = st.open.slice(i + 1).find((id) => now.open.some((p) => p.id === id)) || now.open[0]?.id || null;
      }
      // Its stage is done: on to the next stage with something open (test explorer: next failure).
      if (!next && st) {
        const all = check().stages;
        const k = all.findIndex((s) => s.id === st.id);
        next = [...all.slice(k + 1), ...all.slice(0, k)].find((s) => s.id !== 'roles' && s.open.length)?.open[0]?.id || null;
      }
      V.focus = null;
      if (next) setTimeout(() => focusPlace(next, false), 0);
    }
    V.busy = true;
    render();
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
  let gcache = { key: null };
  function geometry() {
    const key = JSON.stringify([R.roles, R.removed, R.added, R.corrections.map((c) => c.id), R.leftOut, R.outline, R.maxEdge, R.crops]);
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
    const tris0 = delaunay(verts);
    const bl = boundaryLine();
    let outline = null;
    if (bl && (bl.closed || closed.has(bl.id))) outline = bl.pts.map((q) => [q[0], q[1]]);
    else if (R.outline === 'hull' || bl) outline = hull(verts);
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
    let a2 = 0, a3 = 0, zmin = Infinity, zmax = -Infinity;
    for (const [a, b, c] of tris) {
      const A = verts[a], B = verts[b], C = verts[c];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      a2 += Math.abs(u[0] * v[1] - u[1] * v[0]) / 2;
      a3 += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
      for (const P of [A, B, C]) { zmin = Math.min(zmin, P[2]); zmax = Math.max(zmax, P[2]); }
    }
    const g = { verts, tris, outline, holes, a2, a3, zmin, zmax };
    gcache = { key, g };
    return g;
  }

  // ---- Check: stages, places, options ---------------------------------------------------------------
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
        out.push({ x: p1[0] + t * (p2[0] - p1[0]), y: p1[1] + t * (p2[1] - p1[1]), za: p1[2] + t * (p2[2] - p1[2]), zb: q1[2] + u * (q2[2] - q1[2]) });
      }
    return out;
  }
  const mid = (l) => {
    const q = l.pts[Math.floor((l.pts.length - 1) / 2)];
    return [q[0], q[1], q[2] ?? D.terrain(q[0], q[1])];
  };
  const corr = (id, label, places, extra = {}) => ({ id, label, covers: places.map((p) => p.id), ...extra });
  let ccache = { key: null };
  function check() {
    const key = JSON.stringify([R.roles, R.removed, R.added, R.corrections.map((c) => c.id), R.leftOut]);
    if (ccache.key === key) return ccache.c;
    const coverBy = new Map();
    for (const c of R.corrections) for (const pid of c.covers || []) coverBy.set(pid, c);
    const leave = new Set(R.leftOut), closed = closeSet();
    const L = live();
    const stages = [];
    // 1 Roles: every line needs its role in this surface (never guessed).
    stages.push({
      id: 'roles', title: 'Roles', total: L.length, done: L.filter((l) => roleOf(l.id) !== 'none').length,
      open: L.filter((l) => roleOf(l.id) === 'none').map((l) => ({ id: 'role:' + l.id, label: l.name, detail: l.heightless ? '2D' : '', line: l.id, at: mid(l) })),
      resolved: [],
    });
    const data = [];
    const ob = L.filter((l) => ['boundary', 'hole'].includes(roleOf(l.id)) && !l.closed);
    data.push({
      id: 'open', title: 'Open boundary', suggest: 'close', noun: 'boundaries',
      places: ob.map((l) => ({ id: 'open:' + l.id, label: l.name, detail: RL[roleOf(l.id)], line: l.id, at: mid(l) })),
      options: (p) => [
        { key: 'close', label: 'Close between its ends' },
        { key: 'breakline', label: 'Use as breakline', disabled: lineById[p.line].heightless ? 'No height' : '' },
        { key: 'remove', label: 'Remove from surface' },
      ],
      fix: (key, ps) =>
        key === 'close' ? { corr: corr('close:' + ps.map((p) => p.line).join(','), 'Closed', ps, { close: ps.map((p) => p.line) }) }
        : key === 'breakline' ? { role: ps.map((p) => p.line) } : { remove: ps.map((p) => p.line) },
    });
    const el = L.filter((l) => ['breakline', 'formline'].includes(roleOf(l.id)));
    const xp = [];
    for (let i = 0; i < el.length; i++)
      for (let j = i + 1; j < el.length; j++) {
        const [a, b] = el[i].group === 'Rinne' ? [el[j], el[i]] : [el[i], el[j]];
        crossings(a, b).forEach((c, k) => {
          if (Math.abs(c.za - c.zb) < 0.005) return;
          xp.push({ id: `x:${a.id}:${b.id}:${k}`, label: `${a.name} × ${b.name}`, detail: 'Δz ' + num(Math.abs(c.za - c.zb), 3), at: [c.x, c.y, (c.za + c.zb) / 2], facts: [[a.name, num(c.za, 3)], [b.name, num(c.zb, 3)]], pair: [a.id, b.id] });
        });
      }
    const byLine = {};
    for (const p of xp) for (const lid of p.pair) byLine[lid] = (byLine[lid] || 0) + 1;
    const best = Object.keys(byLine).sort((a, b) => byLine[b] - byLine[a] || (lineById[b].group === 'Rinne') - (lineById[a].group === 'Rinne'))[0];
    data.push({
      id: 'cross', title: 'Crossing breaklines', suggest: best, places: xp, noun: 'crossings',
      options: (p) => [p.pair[1], p.pair[0]].map((lid) => ({ key: lid, label: 'Height from ' + lineById[lid].name })),
      fix: (key, ps) => ({ corr: corr('h:' + key + ':' + ps.map((p) => p.id).join(','), 'Height from ' + lineById[key].name, ps) }),
      applies: (key, p) => p.pair.includes(key),
    });
    const [d1, d2] = D.dup.map((id) => pointById[id]);
    data.push({
      id: 'dup', title: 'Same position, other height', suggest: 'later', noun: 'points',
      places: gone('pts') || leave.has(d1.id) || leave.has(d2.id) ? [] : [{ id: 'dup', label: `${d1.no} × ${d2.no}`, detail: 'Δz ' + num(Math.abs(d2.z - d1.z), 3), at: [d1.x, d1.y, d1.z], facts: [[`${d1.no} · ${d1.time}`, num(d1.z, 3)], [`${d2.no} · ${d2.time}`, num(d2.z, 3)]] }],
      options: () => [{ key: 'later', label: 'Keep later measurement' }, { key: 'first', label: 'Keep first measurement' }],
      fix: (key, ps) => ({ corr: corr('keep:' + key, key === 'later' ? `Kept ${d2.no}` : `Kept ${d1.no}`, ps, { leave: [key === 'later' ? d1.id : d2.id] }) }),
    });
    const sh = pointById[D.shaft];
    data.push({
      id: 'nh', title: 'Point without height', suggest: 'leave', noun: 'points',
      places: gone('pts') || leave.has(sh.id) ? [] : [{ id: 'nh', label: sh.no, detail: sh.code, at: [sh.x, sh.y, D.terrain(sh.x, sh.y)] }],
      options: () => [{ key: 'leave', label: 'Leave out point' }, { key: 'assign', label: 'Assign heights…', v: 8 }],
      fix: (key, ps) => ({ corr: corr('lo:' + ps.map((p) => p.id).join(','), 'Left out', ps, { leave: [sh.id] }) }),
    });
    for (const c of data) {
      const resolved = [], open = [];
      for (const p of c.places) (coverBy.has(p.id) ? resolved.push({ place: p, corr: coverBy.get(p.id) }) : open.push(p));
      // A fix that took its place away (a point left out) keeps it listed through its snapshot.
      for (const cr of R.corrections)
        if (cr.cls === c.id && cr.snap)
          for (const s of cr.snap) if (!c.places.some((p) => p.id === s.id) && !resolved.some((r) => r.place.id === s.id)) resolved.push({ place: s, corr: cr });
      const total = open.length + resolved.length;
      if (total) stages.push({ ...c, open, resolved, total, done: resolved.length });
    }
    const open = stages.reduce((s, st) => s + st.open.length, 0);
    const c = { stages, open };
    ccache = { key, c };
    return c;
  }
  const openPlace = (id) => check().stages.flatMap((s) => s.open).find((p) => p.id === id);
  const stageOfPlace = (id) => check().stages.find((s) => s.open.some((p) => p.id === id));
  function doFix(st, key, places) {
    if (key === 'assign') return;
    const f = st.fix(key, places);
    change((r) => {
      if (f.corr) {
        f.corr.cls = st.id;
        f.corr.snap = places.map((p) => ({ id: p.id, label: p.label, detail: p.detail, at: p.at }));
        r.corrections = r.corrections.filter((c) => c.id !== f.corr.id);
        r.corrections.push(f.corr);
      }
      if (f.role) for (const id of f.role) r.roles[id] = 'breakline';
      if (f.remove) r.removed.push(...f.remove);
    });
  }
  // ESLint: „n problems, m fixable“ — the plan is the suggested option of every stage that has one.
  const planSteps = () =>
    check().stages.filter((s) => s.id !== 'roles' && s.open.length && s.suggest).map((s) => {
      const ps = s.open.filter((p) => !s.applies || s.applies(s.suggest, p));
      const opt = s.options(ps[0]).find((o) => o.key === s.suggest);
      return { st: s, ps, label: opt ? opt.label : s.title };
    });

  // ---- Sources ---------------------------------------------------------------------------------------
  function sourceGroups() {
    const out = [];
    if (!gone('pts')) out.push({ key: 'pts', name: 'Messpunkte', icon: I.pin, count: num(D.points.length), fixed: 'points', ids: ['pts'], lines: [] });
    if (R.cloud && !gone('cloud')) out.push({ key: 'cloud', name: 'Scan Hauptstraße', icon: I.cloud, count: compact(D.cloudCount), fixed: 'points', ids: ['cloud'], lines: [] });
    const groups = new Map();
    for (const l of live()) groups.set(l.group, [...(groups.get(l.group) || []), l]);
    for (const [name, ls] of groups)
      out.push({
        key: 'g:' + name, name: ls.length === 1 ? ls[0].name : name,
        icon: ls.every((l) => l.closed) ? I.pentagon : ls.every((l) => l.heightless) ? I.square : I.spline,
        count: ls.length > 1 ? String(ls.length) : '', ids: ls.map((l) => l.id), lines: ls, heightless: ls.every((l) => l.heightless),
      });
    return out;
  }
  const rowKeyOfLine = (id) => {
    const g = sourceGroups().find((s) => s.ids.includes(id));
    return g && g.lines.length > 1 ? id : g?.key;
  };

  // ---- Render: window parts -----------------------------------------------------------------------
  const $ = (s, r = document) => r.querySelector(s);
  const win = $('#win');
  const parts = { head: $('#head'), side: $('#side'), issues: $('#issues'), foot: $('#foot'), vtools: $('#vtools'), readout: $('#readout'), over: $('#over') };

  function roleField(key, ids, value, lacking, heightless, fixed) {
    if (fixed) return `<span class="role fixed"><span class="ricon">${RI[fixed]}</span><span class="rval">${RL[fixed]}</span></span>`;
    const exp = V.menu && V.menu.key === key;
    const icon = value && value !== 'none' ? RI[value] : '';
    return `<button class="role${value === 'none' || lacking ? ' missing' : ''}${exp ? ' exp' : ''}" data-a="role" data-key="${esc(key)}" data-ids="${ids.join(',')}" aria-haspopup="menu" aria-expanded="${exp}">
      <span class="ricon">${icon}</span><span class="rval">${value ? RL[value] : 'Multiple'}</span><span class="rmore">${I.more}</span></button>`;
  }
  function sourceRow(g, child) {
    const roles = g.ids.map(roleOf);
    const mixed = roles.some((r) => r !== roles[0]);
    const lacking = roles.includes('none');
    const expandable = g.lines.length > 1 || g.children;
    const expanded = expandable && V.open.has(g.key);
    const selected = g.lines.length ? g.ids.every((id) => V.sel.includes(id)) : false;
    const hov = g.lines.length && g.ids.some((id) => V.hover.includes(id));
    return `<div class="src${child ? ' child' : ''}${selected ? ' sel' : ''}${hov ? ' hov' : ''}" data-a="row" data-ids="${g.lines.length ? g.ids.join(',') : ''}" data-key="${esc(g.key)}">
      ${expandable ? `<button class="twisty${expanded ? ' open' : ''}" data-a="twisty" data-key="${esc(g.key)}" aria-label="Expand">${I.chev}</button>` : '<span></span>'}
      <span class="sicon">${g.icon}</span><span class="sname">${esc(g.name)}</span>
      ${g.heightless ? '<span class="smark" data-tip="No height">2D</span>' : '<span></span>'}
      <span class="scount">${g.count}</span>
      ${roleField(g.key, g.ids, g.fixed ? null : mixed ? null : roles[0], lacking, g.heightless, g.fixed)}</div>`;
  }
  const inlineCheck = (label, on, a, extra = '', field = '') =>
    `<div class="check${on ? ' on' : ''}" data-a="${a}" ${extra} role="checkbox" aria-checked="${on}"><span class="flabel">${label}</span>${field || '<span></span>'}<span class="box">${on ? I.check : ''}</span></div>`;
  function renderSide() {
    const groups = sourceGroups();
    let h = `<div class="phead"><h3>Sources</h3><button class="tool" data-a="add" data-tip="Add selection">${I.plus}</button></div><div class="rows">`;
    for (const g of groups) {
      if (g.key === 'pts' && R.leftOut.length) g.children = true;
      h += sourceRow(g, false);
      if (g.lines.length > 1 && V.open.has(g.key))
        for (const l of g.lines)
          h += sourceRow({ key: l.id, name: l.name, icon: l.closed ? I.pentagon : I.spline, count: '', ids: [l.id], lines: [l], heightless: l.heightless }, true);
      // Points left out by hand: at their source, each one back with ×.
      if (g.key === 'pts' && R.leftOut.length && V.open.has('pts'))
        for (const id of R.leftOut)
          h += `<div class="corr child"><span class="sicon">${I.out}</span><span class="cname">${pointById[id].no}</span><span class="cdetail">Left out</span><button class="tool" data-a="restore" data-id="${id}" data-tip="Use again">${I.x}</button></div>`;
      // The cloud's rules (S10): at the cloud, not as errors.
      if (g.key === 'cloud') {
        h += `<div class="sub" data-v="5">`;
        h += inlineCheck('Leave out outside outline', R.rules.outside, 'rule', 'data-r="outside"');
        h += inlineCheck('Leave out near breaklines', R.rules.near, 'rule', 'data-r="near"', `<label class="num" data-stop="1"><input data-a="dist" value="${R.rules.dist.toFixed(2)}" inputmode="decimal"><span class="unit">m</span></label>`);
        h += '</div>';
      }
    }
    h += '</div>';
    const bl = boundaryLine();
    h += `<div class="phead"><h3>Outline</h3></div><div class="rows">`;
    if (bl)
      h += `<div class="frow click" data-a="row" data-ids="${bl.id}"><span class="flabel"><span class="vout" data-v="7">Outline</span></span><span class="fval"><span class="info">${RI.boundary}<span class="sname">${esc(bl.name)}</span></span></span></div>`;
    else {
      h += `<div class="frow"><span class="flabel">Outline</span><span class="fval"><span class="seg">
        <button class="${R.outline === 'hull' ? 'on' : ''}" data-a="outline" data-val="hull">Hull</button>
        <button class="${R.outline === 'edge' ? 'on' : ''}" data-a="outline" data-val="edge">Max edge</button></span></span></div>`;
      if (R.outline === 'edge')
        h += `<div class="frow"><span class="flabel">Max edge</span><span class="fval"><label class="num"><input data-a="maxedge" value="${R.maxEdge.toFixed(2)}" inputmode="decimal"><span class="unit">m</span></label></span></div>`;
    }
    R.crops.forEach((cp, i) => {
      h += `<div class="corr"><span class="sicon">${I.pen}</span><span class="cname">Crop ${i + 1}</span><span class="cdetail">${cp.length} points</span><button class="tool" data-a="crop-rm" data-i="${i}" data-tip="Remove">${I.x}</button></div>`;
    });
    if (V.tool === 'crop')
      h += `<div class="corr drawing"><span class="sicon">${I.pen}</span><span class="cname">Crop ${R.crops.length + 1}</span><span class="prompt">${V.cropDraft.length < 3 ? `Click point ${V.cropDraft.length + 1}` : 'Enter ends'}</span><span></span></div>`;
    h += '</div>';
    keepScroll(parts.side, h);
  }
  function keepScroll(el, html) {
    const t = el.scrollTop;
    el.innerHTML = html;
    el.scrollTop = t;
  }

  // ---- Check column: progress (test explorer), problems by kind (Problems panel), quick fixes -------
  function ring(done, total) {
    if (total && done >= total)
      return `<svg class="ring done" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M4.8 8.2 7 10.3l4.2-4.6"/></svg>`;
    const f = total ? done / total : 0;
    let pie = '';
    if (f > 0) {
      const a = f * 2 * Math.PI, x = 8 + 4.5 * Math.sin(a), y = 8 - 4.5 * Math.cos(a);
      pie = `<path class="pie" d="M8 8V3.5A4.5 4.5 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z"/>`;
    }
    return `<svg class="ring" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/>${pie}</svg>`;
  }
  function stageOpen(st, first) {
    if (V.stage[st.id] !== undefined) return V.stage[st.id];
    if (V.focus && st.open.some((p) => p.id === V.focus)) return true;
    return st.id === first;
  }
  function renderIssues() {
    const { stages, open } = check();
    const first = stages.find((s) => s.open.length)?.id;
    // One segment per thing to do (JetBrains' error stripe): filled when done, yellow while worked on.
    const segs = [];
    for (const st of stages) {
      for (let i = 0; i < st.done; i++) segs.push({ cls: 'done' });
      for (const p of st.open) segs.push({ cls: V.focus === p.id ? 'focus' : '', id: p.id });
    }
    const total = segs.length, doneN = segs.filter((s) => s.cls === 'done').length;
    let h = `<div class="chk"><div class="chk-head"><h3 class="vout" data-v="1">Check</h3>${
      open ? `<span class="chk-n"><b>${open}</b> open</span>` : `<span class="chk-ok">${I.check}All resolved</span>`
    }<span class="tools"><button class="tool" data-a="prev" data-tip="Previous · Shift+F8" ${open ? '' : 'disabled'}>${I.up}</button><button class="tool" data-a="next" data-tip="Next · F8" ${open ? '' : 'disabled'}>${I.down}</button></span></div>
      <div class="chk-bar${total > 48 ? ' cont' : ''}">${
      total > 48 ? `<i style="width:${(100 * doneN) / total}%"></i>` : segs.map((s) => `<i class="${s.cls}"${s.id ? ` data-a="place" data-id="${esc(s.id)}"` : ''}></i>`).join('')
    }</div></div>`;
    h += '<div class="chk-list">';
    const steps = planSteps();
    if (steps.length) {
      const n = steps.reduce((s, x) => s + x.ps.length, 0);
      h += `<div class="sugg${V.plan ? ' open' : ''}"><div class="sugg-row"><button class="twisty${V.plan ? ' open' : ''}" data-a="plan" aria-label="Show fixes">${I.chev}</button><span class="sugg-t" data-a="plan"><b>${n}</b> fixable</span><button class="btn small" data-a="applyall">Fix all</button></div>`;
      if (V.plan) h += steps.map((s, i) => `<button class="step" data-a="step" data-i="${i}"><span class="no">${i + 1}</span><span class="sname">${esc(s.label)}</span><span class="sc">${s.ps.length}</span></button>`).join('');
      h += '</div>';
    }
    for (const st of stages) {
      const op = stageOpen(st, first);
      const done = st.done >= st.total;
      h += `<div class="stg${done ? ' is-done' : ''}"><button class="stg-row${op ? ' open' : ''}" data-a="stage" data-id="${st.id}">${I.chev}<span class="stg-t">${esc(st.title)}</span><span class="stg-n">${st.done}/${st.total}</span>${ring(st.done, st.total)}</button>`;
      if (op) {
        h += `<div class="stg-body"${st.id === 'roles' ? ' data-v="3"' : ''}>`;
        const list = V.more.has(st.id) ? st.open : st.open.slice(0, 7);
        for (const p of list) {
          const f = V.focus === p.id;
          h += `<button class="plc${f ? ' focus' : ''}" data-a="place" data-id="${esc(p.id)}"><span class="pl">${esc(p.label)}</span><span class="pd">${esc(p.detail || '')}</span></button>`;
          if (f && st.id !== 'roles') h += card(st, p);
        }
        if (st.open.length > 7 && !V.more.has(st.id)) h += `<button class="plc" data-a="more" data-id="${st.id}"><span class="pl quiet">${st.open.length - 7} more</span></button>`;
        for (const r of st.resolved)
          h += `<div class="res"><span class="pl">${esc(r.place.label)}</span><span class="pd">${esc(r.corr.label)}</span><span class="ok">${I.check}</span><button class="tool" data-a="unfix" data-id="${esc(r.corr.id)}" data-tip="Undo fix">${I.undo}</button></div>`;
        h += '</div>';
      }
      h += '</div>';
    }
    h += '</div>';
    keepScroll(parts.issues, h);
    return open;
  }
  // The place being worked on: its numbers, then the choices; one click fixes (IDE quick fix); „All n“
  // as one check under them, like Finder's „Apply to all“ (V2).
  function card(st, p) {
    const opts = st.options(p);
    const others = st.open.filter((q) => q.id !== p.id);
    let h = `<div class="card" data-v="2">`;
    if (p.facts) {
      h += '<div class="facts">' + p.facts.map(([n, v]) => `<span>${esc(n)}</span><span class="mono">${v}</span>`).join('');
      h += `<span class="quiet">Δz</span><span class="mono quiet">${p.detail.replace('Δz ', '')}</span></div>`;
    }
    h += '<div class="opts">';
    for (const o of opts) {
      const sug = o.key === st.suggest;
      h += `<button class="opt" data-a="opt" data-st="${st.id}" data-id="${esc(p.id)}" data-key="${esc(o.key)}" ${o.disabled ? 'disabled' : ''}${o.v ? ` data-v="${o.v}"` : ''}><span>${esc(o.label)}</span><span class="hint">${o.disabled ? esc(o.disabled) : sug ? 'Suggested' : ''}</span></button>`;
    }
    h += '</div>';
    const n = 1 + others.filter((q) => !st.applies || opts.every((o) => st.applies(o.key, q))).length;
    if (n > 1) h += inlineCheck(`All ${n} ${st.noun}`, !!V.all[st.id], 'all', `data-st="${st.id}"`);
    return h + '</div>';
  }

  function renderHead() {
    const title = V.renaming ? `<input class="rename" id="rename" value="${esc(R.name)}">` : `<span class="title" data-a="rename-start">${esc(R.name)}</span>`;
    parts.head.innerHTML = `<span class="hicon">${I.mountain}</span>${title}<span class="state">${V.editing ? '' : 'Draft'}</span>
      <span class="tools">
        <button class="tool" data-a="undo" data-tip="Undo · Ctrl+Z" ${U.undo.length ? '' : 'disabled'}>${I.undo}</button>
        <button class="tool" data-a="redo" data-tip="Redo · Ctrl+Y" ${U.redo.length ? '' : 'disabled'}>${I.redo}</button>
        <span class="tdiv"></span>
        <button class="tool" data-a="detach" data-tip="Detach">${I.detach}</button>
        <button class="tool${V.closing ? ' on' : ''}" data-a="close" data-tip="Close">${I.x}</button></span>`;
    if (V.renaming) { const inp = $('#rename'); inp.focus(); inp.select(); }
  }
  function renderFoot(open) {
    parts.foot.innerHTML = `${open ? '' : `<span class="ready">${I.check}Ready</span>`}<span class="grow"></span>
      <button class="btn" data-a="discard">Discard</button>
      <span class="btnwrap" ${open ? `data-tip="${open} open"` : ''}><button class="btn primary" data-a="create" ${open ? 'disabled' : ''}>${V.editing ? 'Apply' : 'Create'}</button></span>`;
  }
  function renderStageChrome() {
    const g = geometry();
    parts.vtools.innerHTML = `<span class="seg"><button class="${V.mode === 'plan' ? 'on' : ''}" data-a="mode" data-val="plan">Plan</button><button class="${V.mode === '3d' ? 'on' : ''}" data-a="mode" data-val="3d">3D</button></span>
      <button class="tool" data-a="zoom" data-tip="Zoom to surface">${I.focus}</button><span class="tdiv"></span>
      <span class="btnwrap" data-tip="${V.mode === '3d' ? 'Plan only' : 'Draw crop'}"><button class="tool${V.tool === 'crop' ? ' on' : ''}" data-a="tool" data-val="crop" ${V.mode === '3d' ? 'disabled' : ''}>${I.pen}</button></span>
      <button class="tool${V.tool === 'pick' ? ' on' : ''}" data-a="tool" data-val="pick" data-tip="Leave out points">${I.crosshair}</button>
      <span class="tdiv"></span>
      <span class="ctx" data-v="9"><span class="ctx-i" data-tip="Other elements">${I.layers}</span><span class="slider" data-a="slider" data-tip="Other elements · ${V.ctx} %"><span class="track"><span class="fill" style="width:${V.ctx}%"></span></span><span class="thumb" style="left:${V.ctx}%"></span></span></span>`;
    const tri = R.cloud ? compact(Math.round(D.cloudCount * 1.96)) : num(g.tris.length);
    parts.readout.innerHTML = `${V.busy ? '<span class="dots"><i></i><i></i><i></i></span>' : ''}<span>${tri} triangles · 2D ${num(g.a2, 1)} m² · ${Number.isFinite(g.zmin) ? `${num(g.zmin, 2)} – ${num(g.zmax, 2)} m` : '—'}</span>`;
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
  function renderView() {
    const g = geometry(), P = proj(V.mode), b = vb(), plan = V.mode === 'plan';
    const k = b.w / (stage.clientWidth || 800);
    const out = [];
    targets = [];
    const leave = leaveSet(), closedS = closeSet();
    const { stages } = check();
    const light = V.theme === 'light';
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
    // The rest of the plan, faint (Photoshop „Select and Mask“: the overlay's opacity) (V9).
    if (V.ctx > 0) {
      const ctxOut = [];
      for (const l of D.lines) {
        if (isSrc(l)) continue;
        const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
        const hov = V.hover.includes(l.id);
        ctxOut.push(`<path d="${pathOf(pts, l.closed)}" fill="none" stroke="${hov ? 'var(--ui-fg-primary)' : 'var(--ui-fg-secondary)'}" stroke-width="${hov ? 2 : 1}" ${l.group === 'Flurstücksgrenze' ? 'stroke-dasharray="8 3 2 3"' : ''} ${NS}/>`);
        targets.push({ kind: 'ctx', id: l.id, segs: segsOf(pts, l.closed) });
      }
      for (const m of D.marks) {
        const [sx, sy] = P(m.at[0], m.at[1], D.terrain(m.at[0], m.at[1]));
        if (m.kind === 'text') ctxOut.push(`<text x="${sx}" y="${sy}" font-size="${(m.name.length > 3 ? 12 : 10) * k}" fill="var(--ui-fg-secondary)" font-family="Inter, sans-serif" text-anchor="middle">${esc(m.name)}</text>`);
        else if (m.kind === 'tree') ctxOut.push(`<circle cx="${sx}" cy="${sy}" r="${m.r}" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1" ${NS}/>`);
        else ctxOut.push(`<circle cx="${sx}" cy="${sy}" r="0.45" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1.25" ${NS}/>`);
      }
      out.push(`<g opacity="${(V.ctx / 100).toFixed(2)}">${ctxOut.join('')}</g>`);
    }
    if (R.cloud) {
      let d = '', dOut = '';
      for (const [x, y, z] of D.cloud) {
        const [sx, sy] = P(x, y, z);
        if (R.rules.outside && g.outline && !inside(g.outline, x, y)) dOut += dot(sx, sy);
        else d += dot(sx, sy);
      }
      out.push(`<path d="${d}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
      if (dOut) out.push(`<path d="${dOut}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".15" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
    }
    if (!gone('pts')) {
      let d = '', x = '';
      for (const p of D.points) {
        const [sx, sy] = P(p.x, p.y, p.z ?? D.terrain(p.x, p.y));
        if (leave.has(p.id)) { const s = 3 * k; x += `M${sx - s} ${sy - s}L${sx + s} ${sy + s}M${sx - s} ${sy + s}L${sx + s} ${sy - s}`; }
        else if (p.z != null) d += dot(sx, sy);
        targets.push({ kind: 'point', id: p.id, x: sx, y: sy });
      }
      out.push(`<path d="${d}" stroke="var(--ui-fg-secondary)" stroke-width="3.5" stroke-linecap="round" ${NS}/>`);
      if (x) out.push(`<path d="${x}" stroke="var(--ui-fg-secondary)" stroke-width="1.25" ${NS}/>`);
    }
    // Sources by role: greyscale strokes; red dashed = no role yet (V6)
    const ST = {
      none: 'stroke="var(--ui-color-red)" stroke-width="1.5" stroke-dasharray="5 4"',
      breakline: 'stroke="var(--ui-fg-primary)" stroke-width="1.75"',
      formline: 'stroke="var(--ui-fg-secondary)" stroke-width="1.5" stroke-dasharray="7 4"',
      boundary: 'stroke="var(--ui-fg-primary)" stroke-width="2.75"',
      hole: 'stroke="var(--ui-fg-secondary)" stroke-width="2.25"',
      points: 'stroke="var(--ui-fg-tertiary)" stroke-width="1" stroke-dasharray="1 5"',
    };
    const focusLine = V.focus && openPlace(V.focus)?.line;
    const arrows = [];
    for (const l of live()) {
      const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
      const closed = l.closed || closedS.has(l.id);
      const d = pathOf(pts, closed);
      const sel = V.sel.includes(l.id), hov = V.hover.includes(l.id);
      const style = focusLine === l.id ? 'stroke="var(--ui-color-yellow)" stroke-width="2.75"' : sel ? 'stroke="var(--ui-color-blue-view)" stroke-width="2.5"' : ST[roleOf(l.id)];
      if (hov && !sel) out.push(`<path d="${d}" fill="none" stroke="var(--preselect)" stroke-width="5" stroke-linejoin="round" stroke-opacity=".55" ${NS}/>`);
      out.push(`<path d="${d}" fill="none" ${style} stroke-linejoin="round" ${NS}/>`);
      if (sel) {
        // Trimble Access: a selected line carries a filled arrowhead at its end.
        const [p1, p2] = [pts[pts.length - 2], pts[pts.length - 1]];
        const a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), s = 9 * k;
        arrows.push(`<path d="M${p2[0]} ${p2[1]}L${p2[0] - s * Math.cos(a - 0.4)} ${p2[1] - s * Math.sin(a - 0.4)}L${p2[0] - s * Math.cos(a + 0.4)} ${p2[1] - s * Math.sin(a + 0.4)}Z" fill="var(--ui-color-blue-view)"/>`);
      }
      targets.push({ kind: 'line', id: l.id, segs: segsOf(pts, closed) });
    }
    out.push(...arrows);
    for (const cp of R.crops) out.push(`<path d="M${cp.map((q) => P(q[0], q[1]).join(' ')).join('L')}Z" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1.25" stroke-dasharray="3 3" ${NS}/>`);
    if (V.tool === 'crop' && V.cropDraft.length) {
      out.push(`<path d="M${V.cropDraft.map((q) => P(q[0], q[1]).join(' ')).join('L')}" fill="none" stroke="var(--ui-color-yellow)" stroke-width="1.5" ${NS}/>`);
      out.push(`<path d="${V.cropDraft.map((q) => dot(...P(q[0], q[1]))).join('')}" stroke="var(--ui-color-yellow)" stroke-width="6" stroke-linecap="round" ${NS}/>`);
    }
    for (const st of stages)
      for (const p of st.open) {
        if (st.id === 'roles') continue;
        const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
        const f = V.focus === p.id;
        out.push(`<path d="${dot(sx, sy)}" stroke="var(--ui-bg-view)" stroke-width="${f ? 18 : 13}" stroke-linecap="round" ${NS}/>`);
        out.push(`<path d="${dot(sx, sy)}" stroke="${f ? 'var(--ui-color-yellow)' : 'var(--ui-color-red)'}" stroke-width="${f ? 14 : 9}" stroke-linecap="round" ${NS}/>`);
        targets.push({ kind: 'marker', id: p.id, x: sx, y: sy, label: p.label });
        if (f && p.facts && plan)
          p.facts.forEach(([n, z], i) => out.push(`<text x="${sx + 12 * k}" y="${sy + (i * 15 - 3) * k}" font-size="${11 * k}" fill="var(--ui-fg-primary)" font-family="JetBrains Mono, monospace" paint-order="stroke" stroke="var(--ui-bg-view)" stroke-width="${3 * k}">${esc(n)}  ${z}</text>`));
      }
    if (V.box) {
      const { x0, y0, x1, y1 } = V.box;
      out.push(`<rect x="${Math.min(x0, x1)}" y="${Math.min(y0, y1)}" width="${Math.abs(x1 - x0)}" height="${Math.abs(y1 - y0)}" fill="var(--ui-state-selected)" stroke="var(--ui-line-active)" stroke-width="1" ${x1 < x0 ? 'stroke-dasharray="4 3"' : ''} ${NS}/>`);
    }
    svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
    svg.innerHTML = out.join('');
  }

  // ---- Overlays: role menu (the library Menu), close question --------------------------------------
  function renderOver() {
    let h = '';
    if (V.menu) {
      const anchor = win.querySelector(`.role[data-key="${CSS.escape(V.menu.key)}"]`);
      if (!anchor) V.menu = null;
      else {
        const wr = win.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), s = scale;
        const top = (ar.bottom - wr.top) / s + 4, left = (ar.left - wr.left) / s;
        const heightless = V.menu.h;
        // Every row has its icon (the column is never empty); keys at the end (V10); no check: the
        // field shows the role. A row that cannot be taken says why where its key stands.
        const item = (r, i) => {
          const dis = heightless && ELEV.includes(r);
          return `<button class="mi" data-a="mi" data-val="${r}" ${dis ? 'disabled' : ''}>${RI[r]}<span class="ml">${RL[r]}</span>${dis ? '<span class="why">No height</span>' : `<kbd>${i + 1}</kbd>`}</button>`;
        };
        h += `<div class="menu" role="menu" style="top:${top}px;left:${left}px;min-width:${ar.width / s}px">${ELEV.map((r, i) => item(r, i)).join('')}<hr>${['boundary', 'hole'].map((r, i) => item(r, i + 3)).join('')}<hr>
          <button class="mi" data-a="mi" data-val="remove">${I.trash}<span class="ml">Remove</span><kbd>Del</kbd></button></div>`;
      }
    }
    if (V.closing)
      h += `<div class="confirm"><div class="ct">Close ${esc(R.name)}?</div><div class="cb"><button class="btn" data-a="c-discard">Discard draft</button><button class="btn primary" data-a="c-keep">Keep draft</button></div></div>`;
    parts.over.innerHTML = h;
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
    document.querySelectorAll('.review [data-scn]').forEach((b) => b.classList.toggle('on', b.dataset.scn === V.scn));
    $('#tg-v').classList.toggle('on', V.showV);
    $('#tg-light').classList.toggle('on', V.theme === 'light');
    $('#notes').hidden = !V.notes;
    $('#tg-notes').classList.toggle('on', V.notes);
  }
  function renderDesk() {
    const d = $('#deskextra');
    if (V.done)
      d.innerHTML = `<div class="backdrop-hint"><div class="toast">${I.check}<span>${esc(V.done)}</span><button class="btn small" data-a="reopen">Mockup: Fenster wieder öffnen</button></div></div>`;
    else if (V.aside)
      d.innerHTML = `<div class="mainview" style="left:${V.win.x}px;top:${V.win.y}px;width:${V.win.w}px;height:${V.win.h}px"></div>
        <div class="backdrop-hint" style="pointer-events:none"><span>Mockup: Hauptfenster, Elemente wählen (Fenster ist zur Seite getreten)</span></div>
        <div class="selmgr" style="left:${V.win.x + V.win.w - 364}px;top:${V.win.y + 24}px"><div class="t">Add sources to ${esc(R.name)}</div>
          ${inlineCheck('Scan Hauptstraße', V.adding, 'adding', '', `<span class="scount">${compact(D.cloudCount)}</span>`)}
          <div class="b"><button class="btn" data-a="add-cancel">Cancel</button><button class="btn primary" data-a="add-ok" ${V.adding ? '' : 'disabled'}>Add</button></div></div>`;
    else d.innerHTML = '';
  }

  // ---- Focus and zoom -----------------------------------------------------------------------------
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
  function focusPlace(id, openMenu = true) {
    const p = openPlace(id);
    if (!p) return;
    V.focus = id;
    const st = stageOfPlace(id);
    if (st && V.stage[st.id] === false) V.stage[st.id] = true;
    const P = proj(V.mode);
    let box;
    if (p.line) {
      const l = lineById[p.line];
      const grp = sourceGroups().find((g) => g.ids.includes(l.id));
      if (grp && grp.lines.length > 1) V.open.add(grp.key);
      V.sel = [l.id];
      const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const w = Math.max(x1 - x0, 12), h = Math.max(y1 - y0, 8);
      box = aspect({ x: (x0 + x1) / 2 - w * 0.65, y: (y0 + y1) / 2 - h * 0.65, w: w * 1.3, h: h * 1.3 });
      if (openMenu && id.startsWith('role:')) V.menu = { key: rowKeyOfLine(l.id), ids: [l.id], h: l.heightless };
    } else {
      const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
      const w = V.mode === 'plan' ? 18 : 30;
      box = aspect({ x: sx - w / 2, y: sy - w / 2, w, h: w });
    }
    render();
    animateTo(box);
    parts.side.querySelector('.src.sel')?.scrollIntoView({ block: 'nearest' });
    parts.issues.querySelector('.plc.focus')?.scrollIntoView({ block: 'nearest' });
    if (V.menu) renderOver();
  }
  function nav(dir) {
    const all = check().stages.flatMap((s) => s.open.map((p) => p.id));
    if (!all.length) return;
    const i = all.indexOf(V.focus);
    const n = i < 0 ? (dir > 0 ? 0 : all.length - 1) : (i + dir + all.length) % all.length;
    focusPlace(all[n], false);
  }
  function setRoles(ids, val) {
    if (val === 'remove') { V.sel = V.sel.filter((i) => !ids.includes(i)); return change((r) => { r.removed.push(...ids); }); }
    const ok = ids.filter((i) => lineById[i] && !(lineById[i].heightless && ELEV.includes(val)));
    if (!ok.length || ok.every((i) => roleOf(i) === val)) return render();
    change((r) => {
      for (const i of ok) r.roles[i] = val;
      // One boundary line is the outline.
      if (val === 'boundary') for (const l of D.lines) if (!ok.includes(l.id) && r.roles[l.id] === 'boundary') delete r.roles[l.id];
    });
  }

  // ---- Actions ------------------------------------------------------------------------------------
  function act(a, el, ev) {
    const ds = el.dataset || {};
    switch (a) {
      case 'undo': return undo();
      case 'redo': return redo();
      case 'detach': return;
      case 'close': V.closing = !V.closing; V.menu = null; return render();
      case 'c-discard': case 'discard': V.closing = false; V.done = V.editing ? 'Changes discarded' : 'Draft discarded'; return render();
      case 'c-keep': V.closing = false; V.done = `${R.name} kept as draft`; return render();
      case 'create': {
        const g = geometry();
        V.done = `${R.name} ${V.editing ? 'updated' : 'created'} · ${R.cloud ? compact(Math.round(D.cloudCount * 1.96)) : num(g.tris.length)} triangles`;
        return render();
      }
      case 'reopen': V.done = null; return render();
      case 'add': V.aside = true; V.menu = null; V.adding = true; return render();
      case 'adding': V.adding = !V.adding; return render();
      case 'add-cancel': V.aside = false; return render();
      case 'add-ok': V.aside = false; return change((r) => { r.cloud = true; });
      case 'twisty': ev.stopPropagation(); V.open.has(ds.key) ? V.open.delete(ds.key) : V.open.add(ds.key); return render();
      case 'row': {
        if (!ds.ids) return;
        const ids = ds.ids.split(',');
        if (ev.ctrlKey || ev.metaKey) V.sel = ids.every((i) => V.sel.includes(i)) ? V.sel.filter((i) => !ids.includes(i)) : [...new Set([...V.sel, ...ids])];
        else V.sel = V.sel.length === ids.length && ids.every((i) => V.sel.includes(i)) ? [] : ids;
        V.menu = null;
        return render();
      }
      case 'role': {
        ev.stopPropagation();
        let ids = ds.ids.split(',');
        // A row inside a larger selection sets the role of the whole selection (RIB: common properties of N).
        if (ids.every((i) => V.sel.includes(i)) && V.sel.length > ids.length) ids = V.sel.slice();
        V.menu = V.menu && V.menu.key === ds.key ? null : { key: ds.key, ids, h: ids.every((i) => lineById[i]?.heightless) };
        renderSide();
        return renderOver();
      }
      case 'mi': { const ids = V.menu.ids; V.menu = null; return setRoles(ids, ds.val); }
      case 'outline': return change((r) => { r.outline = ds.val; });
      case 'crop-rm': return change((r) => { r.crops.splice(+ds.i, 1); });
      case 'restore': return change((r) => { r.leftOut = r.leftOut.filter((x) => x !== ds.id); });
      case 'unfix': return change((r) => { r.corrections = r.corrections.filter((c) => c.id !== ds.id); });
      case 'rule': if (ev.target.closest('[data-stop]')) return; return change((r) => { r.rules[ds.r] = !r.rules[ds.r]; });
      case 'all': V.all[ds.st] = !V.all[ds.st]; return renderIssues();
      case 'mode': V.mode = ds.val; if (V.mode === '3d' && V.tool === 'crop') V.tool = null; V.hover = []; return render();
      case 'zoom': return animateTo(fitBox(V.mode));
      case 'tool': V.tool = V.tool === ds.val ? null : ds.val; V.cropDraft = []; return render();
      case 'stage': {
        const { stages } = check();
        const st = stages.find((s) => s.id === ds.id);
        V.stage[ds.id] = !stageOpen(st, stages.find((s) => s.open.length)?.id);
        return renderIssues();
      }
      case 'plan': V.plan = !V.plan; return renderIssues();
      case 'more': V.more.add(ds.id); return renderIssues();
      case 'prev': return nav(-1);
      case 'next': return nav(1);
      case 'place':
        if (V.focus === ds.id && !V.menu) { V.focus = null; return render(); }
        V.menu = null;
        return focusPlace(ds.id);
      case 'opt': {
        const st = check().stages.find((s) => s.id === ds.st);
        const p = st.open.find((q) => q.id === ds.id);
        const ps = V.all[st.id] ? st.open.filter((q) => !st.applies || st.applies(ds.key, q)) : [p];
        return doFix(st, ds.key, ps);
      }
      case 'applyall': {
        const steps = planSteps();
        U.undo.push(JSON.stringify(R)); U.redo = [];
        R = JSON.parse(JSON.stringify(R));
        const before = openOrder();
        for (const s of steps) {
          const f = s.st.fix(s.st.suggest, s.ps);
          if (f.corr) { f.corr.cls = s.st.id; f.corr.snap = s.ps.map((p) => ({ id: p.id, label: p.label, detail: p.detail, at: p.at })); R.corrections.push(f.corr); }
        }
        return afterChange(before);
      }
      case 'step': { const s = planSteps()[+ds.i]; return doFix(s.st, s.st.suggest, s.ps); }
    }
  }
  win.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (V.menu && !ev.target.closest('.menu') && !(el && el.dataset.a === 'role')) { V.menu = null; renderSide(); renderOver(); if (!el) return; }
    if (!el || el.disabled) return;
    if (['rename-start', 'maxedge', 'dist', 'slider'].includes(el.dataset.a)) return;
    act(el.dataset.a, el, ev);
  });
  $('#desk').addEventListener('click', (ev) => {
    const el = ev.target.closest('#deskextra [data-a]');
    if (el && !el.disabled) act(el.dataset.a, el, ev);
  });
  win.addEventListener('dblclick', (ev) => { if (ev.target.closest('[data-a="rename-start"]')) { V.renaming = true; renderHead(); } });
  win.addEventListener('change', (ev) => {
    const a = ev.target.dataset.a;
    const v = parseFloat(String(ev.target.value).replace(',', '.'));
    if (a === 'maxedge' && v > 0) change((r) => { r.maxEdge = v; });
    if (a === 'dist' && v > 0) change((r) => { r.rules.dist = v; });
  });
  const endRename = (v) => { V.renaming = false; if (v && v !== R.name) change((r) => { r.name = v; }); else renderHead(); };
  win.addEventListener('keydown', (ev) => {
    if (ev.target.id === 'rename') {
      if (ev.key === 'Enter') endRename(ev.target.value.trim());
      if (ev.key === 'Escape') { V.renaming = false; renderHead(); }
      ev.stopPropagation();
    }
  });
  win.addEventListener('focusout', (ev) => { if (ev.target.id === 'rename' && V.renaming) endRename(ev.target.value.trim()); });
  // Hover: a source row lights its lines in the view (preselection), a line lights its row.
  win.addEventListener('mouseover', (ev) => {
    if (!ev.target.closest('#side')) return;
    const row = ev.target.closest('.src[data-ids]');
    const ids = row && row.dataset.ids ? row.dataset.ids.split(',') : [];
    if (ids.join() !== V.hover.join()) { V.hover = ids; renderView(); }
  });
  parts.side.addEventListener('mouseleave', () => { if (V.hover.length) { V.hover = []; renderView(); } });

  // Keys: Esc never closes the window (menu, tool, focus, selection); Ctrl+Z/Y on the draft; Enter creates
  // when nothing is open; F8 / ↓ next problem, Shift+F8 / ↑ previous; 1–5 / Del set the role of the
  // selected lines (V10).
  document.addEventListener('keydown', (ev) => {
    if (V.done || V.aside) return;
    if (ev.target.closest && ev.target.closest('input')) return;
    const ctrl = ev.ctrlKey || ev.metaKey;
    let handled = true;
    if (ev.key === 'Escape') {
      if (V.closing) V.closing = false;
      else if (V.menu) V.menu = null;
      else if (V.tool) { V.tool = null; V.cropDraft = []; }
      else if (V.focus) V.focus = null;
      else V.sel = [];
      render();
    } else if (ctrl && ev.key.toLowerCase() === 'z' && !ev.shiftKey) undo();
    else if (ctrl && (ev.key.toLowerCase() === 'y' || ev.key.toLowerCase() === 'z')) redo();
    else if (ev.key === 'Enter') {
      if (V.closing) act('c-keep', document.body, ev);
      else if (V.tool === 'crop' && V.cropDraft.length >= 3) finishCrop();
      else if (!V.tool && !V.menu && check().open === 0) act('create', document.body, ev);
    } else if (/^[1-5]$/.test(ev.key) && !ctrl && (V.menu || V.sel.length)) {
      const ids = V.menu ? V.menu.ids : V.sel;
      V.menu = null;
      setRoles(ids, ROLES[+ev.key - 1]);
    } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && (V.menu || V.sel.length)) {
      const ids = V.menu ? V.menu.ids : V.sel;
      V.menu = null;
      setRoles(ids, 'remove');
    } else if (ev.key === 'F8') nav(ev.shiftKey ? -1 : 1);
    else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && !V.menu) nav(ev.key === 'ArrowDown' ? 1 : -1);
    else handled = false;
    if (handled) ev.preventDefault();
  });
  function finishCrop() {
    const pts = V.cropDraft.slice();
    V.cropDraft = [];
    V.tool = null;
    change((r) => { r.crops.push(pts); });
  }

  // ---- Slider (other elements' opacity): drag, double-click resets -----------------------------------
  win.addEventListener('pointerdown', (ev) => {
    const sl = ev.target.closest('.slider');
    if (!sl) return;
    ev.preventDefault();
    const set = (e) => {
      const rc = sl.getBoundingClientRect();
      V.ctx = Math.round(Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)) * 20) * 5;
      sl.querySelector('.fill').style.width = V.ctx + '%';
      sl.querySelector('.thumb').style.left = V.ctx + '%';
      sl.dataset.tip = `Other elements · ${V.ctx} %`;
      showTip(sl);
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
  let drag = null;
  svg.addEventListener('contextmenu', (ev) => ev.preventDefault());
  svg.addEventListener('pointerdown', (ev) => {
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
      parts.side.querySelectorAll('.src').forEach((r) => r.classList.toggle('hov', !!r.dataset.ids && r.dataset.ids.split(',').some((i) => id.includes(i))));
    }
    if (t) {
      const sr = stage.getBoundingClientRect();
      let text = '';
      if (t.kind === 'line') { const l = lineById[t.id], r = roleOf(l.id); text = `${esc(l.name)} <span class="t">· ${r === 'none' ? 'No role' : RL[r]}</span>`; }
      else if (t.kind === 'ctx') text = `${esc(lineById[t.id].name)} <span class="t">· Ctrl+click adds</span>`;
      else if (t.kind === 'marker') text = esc(t.label);
      else { const p = pointById[t.id]; text = `${p.no} <span class="t">· ${p.z == null ? 'No height' : num(p.z, 3)}${leaveSet().has(p.id) ? ' · Left out' : ''}</span>`; }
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
      V.sel = d.ctrl ? [...new Set([...V.sel, ...ids])] : ids;
      for (const id of ids) { const grp = sourceGroups().find((g) => g.ids.includes(id)); if (grp && grp.lines.length > 1) V.open.add(grp.key); }
      V.menu = null;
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
      const t = hit(ev, ['point']);
      if (!t) return;
      const pid = t.id;
      if (R.leftOut.includes(pid)) return change((r) => { r.leftOut = r.leftOut.filter((x) => x !== pid); });
      V.open.add('pts');
      return change((r) => { r.leftOut.push(pid); });
    }
    const t = hit(ev, ['marker', 'line', 'ctx']);
    if (t && t.kind === 'marker') return focusPlace(t.id);
    if (t && t.kind === 'ctx') {
      // Ctrl+click takes an element of the plan into the surface (V11); a plain click does nothing.
      if (!d.ctrl) return;
      V.sel = [t.id];
      return change((r) => { r.added.push(t.id); });
    }
    if (t && t.kind === 'line') {
      const grp = sourceGroups().find((g) => g.ids.includes(t.id));
      if (grp && grp.lines.length > 1) V.open.add(grp.key);
      V.sel = d.ctrl ? (V.sel.includes(t.id) ? V.sel.filter((i) => i !== t.id) : [...V.sel, t.id]) : [t.id];
      V.menu = null;
      render();
      parts.side.querySelector('.src.sel')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    V.sel = [];
    V.focus = null;
    V.menu = null;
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

  // ---- Product tooltip (never the browser's): 450 ms, then warm for 800 ms --------------------------
  const tipEl = $('#tip');
  let tipT, warmT, warm = false, tipFor = null;
  function showTip(el) {
    const text = el.dataset.tip;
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
    const el = ev.target.closest('[data-tip]');
    if (el === tipFor) return;
    hideTip();
    if (!el || el.closest('[aria-expanded="true"]')) return;
    tipT = setTimeout(() => showTip(el), warm ? 0 : 450);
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
  dragger($('#split-l'), (dx, dy, s) => { V.sideW = Math.max(300, Math.min(520, s.sideW + dx)); win.style.setProperty('--side-w', V.sideW + 'px'); placeSplits(); }, () => { V.sideW = 384; render(); });
  dragger($('#split-r'), (dx, dy, s) => { V.issuesW = Math.max(300, Math.min(560, s.issuesW - dx)); win.style.setProperty('--issues-w', V.issuesW + 'px'); placeSplits(); }, () => { V.issuesW = 384; render(); });
  addEventListener('resize', () => { layout(); render(); });

  // ---- Review strip (Mockup) -----------------------------------------------------------------------
  const ROLES_SET = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GH1: 'breakline', GH2: 'breakline', GR: 'boundary', GEB: 'hole' };
  function scenario(name) {
    R = base();
    U.undo = []; U.redo = [];
    Object.assign(V, { focus: null, sel: [], menu: null, closing: false, done: null, aside: false, tool: null, cropDraft: [], editing: false, scn: name, renaming: false, plan: false, hover: [] });
    V.open = new Set(); V.stage = {}; V.more = new Set(); V.all = {};
    V.vb = { plan: null, '3d': null };
    V.mode = 'plan';
    if (name === 'half') { R.roles = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GR: 'boundary' }; }
    else if (name !== 'start') { R.roles = { ...ROLES_SET }; R.removed = ['ZA']; }
    if (name === 'ready' || name === 'edit') {
      for (const s of planSteps()) { const f = s.st.fix(s.st.suggest, s.ps); f.corr.cls = s.st.id; f.corr.snap = s.ps.map((p) => ({ id: p.id, label: p.label, detail: p.detail, at: p.at })); R.corrections.push(f.corr); }
    }
    if (name === 'edit') { V.editing = true; R.name = 'Hauptstraße Bestand'; }
    if (name === 'cloud') R.cloud = true;
    render();
    if (name === 'focus') {
      const st = check().stages.find((q) => q.id === 'cross');
      if (st && st.open[0]) requestAnimationFrame(() => focusPlace(st.open[0].id));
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
