// Flächenfenster – klickbares Mockup (statisch, ohne Build). Englische UI wie im Lab; deutsche Texte nur
// im violetten Mockup-Rahmen (Leiste oben, Notizen, Vorschlag-Marken).
(() => {
  const D = window.DATA;
  const NN = ' ';
  const num = (v, d = 0) => {
    const [i, f] = Math.abs(v).toFixed(d).split('.');
    return (v < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, NN) + (f ? '.' + f : '');
  };
  const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(1) + ' k' : num(n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ic = (body, extra = '') => `<svg class="i" viewBox="0 0 24 24" ${extra}>${body}</svg>`;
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
    chev: ic('<path d="m9 18 6-6-6-6"/>'),
    down: ic('<path d="m6 9 6 6 6-6"/>'),
    check: ic('<path d="M20 6 9 17l-5-5"/>'),
    cloud: ic('<g fill="currentColor" stroke="none"><circle cx="4" cy="14" r="1.3"/><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="13" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="20" cy="12" r="1.3"/><circle cx="7" cy="17" r="1.3"/><circle cx="15" cy="16" r="1.3"/><circle cx="11" cy="7" r="1.3"/><circle cx="19" cy="17" r="1.3"/></g>'),
    wrench: ic('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
    minus: ic('<path d="M6 12h12"/>'),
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
  const ELEV = ['points', 'breakline', 'formline'];
  const lineById = Object.fromEntries(D.lines.map((l) => [l.id, l]));
  const pointById = Object.fromEntries(D.points.map((p) => [p.id, p]));

  // ---- State -------------------------------------------------------------------------------------
  const base = () => ({
    name: 'Surface 1',
    roles: {},
    removed: [],
    corrections: [],
    outline: 'hull',
    maxEdge: 25,
    crops: [],
    cloud: false,
    rules: { outside: false, near: false, dist: 0.05 },
  });
  let R = base();
  const U = { undo: [], redo: [] };
  const V = {
    editing: false, focus: null, sel: [], open: new Set(), shut: new Set(), more: new Set(), mode: 'plan',
    tool: null, cropDraft: [], closing: false, done: null, aside: false, menu: null, renaming: false, busy: false,
    showV: true, theme: 'dark', notes: false, vb: { plan: null, '3d': null }, hover: null, scn: 'start',
    win: null, sideW: 384, issuesW: 376, adding: true,
  };
  const roleOf = (id) => R.roles[id] || 'none';
  const gone = (id) => R.removed.includes(id);
  const leaveSet = () => new Set(R.corrections.flatMap((c) => c.leave || []));
  const closeSet = () => new Set(R.corrections.flatMap((c) => c.close || []));
  const coveredSet = () => new Set(R.corrections.flatMap((c) => c.covers || []));

  let busyTimer;
  function change(fn) {
    U.undo.push(JSON.stringify(R));
    U.redo = [];
    R = JSON.parse(JSON.stringify(R));
    const before = placeOrder();
    fn(R);
    afterChange(before);
  }
  function afterChange(before) {
    // The focused place is fixed: the next open place of its class takes the focus (Xcode: fix, next).
    if (V.focus && !findPlace(V.focus)) {
      const cls = before.find((c) => c.places.includes(V.focus));
      const now = issues();
      const nowCls = cls && now.find((c) => c.id === cls.id);
      let next = null;
      if (nowCls) {
        const i = cls.places.indexOf(V.focus);
        next = cls.places.slice(i + 1).find((id) => nowCls.places.some((p) => p.id === id)) || nowCls.places[0]?.id || null;
      }
      V.focus = null;
      if (next) setTimeout(() => focusPlace(next, false), 0);
    }
    V.busy = true;
    render();
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => {
      V.busy = false;
      renderStageChrome();
    }, 320);
  }
  const placeOrder = () => issues().map((c) => ({ id: c.id, places: c.places.map((p) => p.id) }));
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
    for (const [x, y] of P) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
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
  const boundaryLine = () => D.lines.find((l) => roleOf(l.id) === 'boundary' && !gone(l.id));
  let gcache = { key: null };
  function geometry() {
    const key = JSON.stringify([R.roles, R.removed, R.corrections.map((c) => c.id), R.outline, R.maxEdge, R.crops]);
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
    for (const l of D.lines) {
      const r = roleOf(l.id);
      if (gone(l.id) || l.heightless) continue;
      if (ELEV.includes(r) || r === 'boundary') for (const q of l.pts) add(q[0], q[1], q[2]);
    }
    const tris0 = delaunay(verts);
    const bl = boundaryLine();
    let outline = null;
    if (bl && (bl.closed || closed.has(bl.id))) outline = bl.pts.map((q) => [q[0], q[1]]);
    else if (R.outline === 'hull' || bl) outline = hull(verts);
    const holes = D.lines
      .filter((l) => roleOf(l.id) === 'hole' && !gone(l.id) && (l.closed || closed.has(l.id)))
      .map((l) => l.pts.map((q) => [q[0], q[1]]));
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

  // ---- Issues --------------------------------------------------------------------------------------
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
  function issues() {
    const covered = coveredSet(), leave = leaveSet(), closed = closeSet();
    const live = D.lines.filter((l) => !gone(l.id));
    const cls = [];
    const noRole = live.filter((l) => roleOf(l.id) === 'none');
    cls.push({
      id: 'role', title: 'Line without role',
      places: noRole.map((l) => ({ id: 'role:' + l.id, label: l.name, detail: l.heightless ? '2D' : '', at: mid(l), line: l.id })),
    });
    const open = live.filter((l) => ['boundary', 'hole'].includes(roleOf(l.id)) && !l.closed && !closed.has(l.id));
    cls.push({
      id: 'open', title: 'Open boundary',
      places: open.map((l) => ({
        id: 'open:' + l.id, label: l.name, detail: RL[roleOf(l.id)], at: mid(l), line: l.id,
        fixes: [
          { label: 'Close between its ends', corr: { id: 'close:' + l.id, label: 'Close ' + l.name, detail: 'ends', close: [l.id], covers: ['open:' + l.id] } },
          { label: 'Use as breakline', disabled: l.heightless ? 'No height' : '', role: [l.id, 'breakline'] },
          { label: 'Remove from surface', remove: l.id },
        ],
      })),
      plan: open.length && { label: 'Close open boundaries', corr: { id: 'closeall', label: 'Close open boundaries', detail: `${open.length}`, close: open.map((l) => l.id), covers: open.map((l) => 'open:' + l.id) } },
    });
    const el = live.filter((l) => ['breakline', 'formline'].includes(roleOf(l.id)));
    const xp = [];
    for (let i = 0; i < el.length; i++)
      for (let j = i + 1; j < el.length; j++) {
        const [a, b] = el[i].group === 'Rinne' ? [el[j], el[i]] : [el[i], el[j]];
        crossings(a, b).forEach((c, k) => {
          if (Math.abs(c.za - c.zb) < 0.005) return;
          xp.push({ id: `x:${a.id}:${b.id}:${k}`, label: `${a.name} × ${b.name}`, detail: 'Δz ' + num(Math.abs(c.za - c.zb), 3), at: [c.x, c.y, (c.za + c.zb) / 2], heights: [[a.name, c.za], [b.name, c.zb]], pair: [a.id, b.id] });
        });
      }
    for (const p of xp) {
      p.fixes = [p.pair[1], p.pair[0]].map((lid) => {
        const L = lineById[lid];
        const all = xp.filter((q) => q.pair.includes(lid)).map((q) => q.id);
        return {
          label: 'Height from ' + L.name,
          corr: { id: 'h:' + p.id, label: 'Height from ' + L.name, detail: '1 crossing', covers: [p.id] },
          all: all.length > 1 && { n: all.length, corr: { id: 'hall:' + lid, label: 'Height from ' + L.name, detail: `${all.length} crossings`, covers: all } },
        };
      });
    }
    const byLine = {};
    for (const p of xp) for (const lid of p.pair) byLine[lid] = (byLine[lid] || 0) + 1;
    const best = Object.keys(byLine).sort((a, b) => byLine[b] - byLine[a] || (lineById[b].group === 'Rinne') - (lineById[a].group === 'Rinne'))[0];
    cls.push({
      id: 'cross', title: 'Crossing breaklines', places: xp,
      plan: xp.length && { label: 'Height from ' + (best && lineById[best].name), corr: { id: 'hall:' + best, label: 'Height from ' + (best && lineById[best].name), detail: `${xp.length} crossings`, covers: xp.filter((q) => q.pair.includes(best)).map((q) => q.id) } },
    });
    const [d1, d2] = D.dup.map((id) => pointById[id]);
    const dupOpen = !gone('pts') && !leave.has(d1.id) && !leave.has(d2.id);
    cls.push({
      id: 'dup', title: 'Same position, other height',
      places: dupOpen
        ? [{
            id: 'dup', label: `${d1.no} × ${d2.no}`, detail: 'Δz ' + num(Math.abs(d2.z - d1.z), 3), at: [d1.x, d1.y, d1.z],
            heights: [[`${d1.no} · ${d1.time}`, d1.z], [`${d2.no} · ${d2.time}`, d2.z]],
            fixes: [
              { label: 'Keep later measurement', corr: { id: 'keep:dup', label: 'Keep later measurement', detail: d2.no, leave: [d1.id], covers: ['dup'] } },
              { label: 'Keep first measurement', corr: { id: 'keepf:dup', label: 'Keep first measurement', detail: d1.no, leave: [d2.id], covers: ['dup'] } },
            ],
          }]
        : [],
      plan: dupOpen && { label: 'Keep later measurement', corr: { id: 'keep:dup', label: 'Keep later measurement', detail: d2.no, leave: [d1.id], covers: ['dup'] } },
    });
    const sh = pointById[D.shaft];
    const nhOpen = !gone('pts') && !leave.has(sh.id);
    cls.push({
      id: 'nh', title: 'Point without height',
      places: nhOpen
        ? [{
            id: 'nh', label: sh.no, detail: sh.code, at: [sh.x, sh.y, D.terrain(sh.x, sh.y)],
            fixes: [
              { label: 'Leave out point', corr: { id: 'lo:' + sh.id, label: 'Leave out ' + sh.no, detail: sh.code, leave: [sh.id], covers: ['nh'] } },
              { label: 'Assign heights…', other: true, v: 8 },
            ],
          }]
        : [],
      plan: nhOpen && { label: 'Leave out points without height', corr: { id: 'lo:' + sh.id, label: 'Leave out ' + sh.no, detail: sh.code, leave: [sh.id], covers: ['nh'] } },
    });
    for (const c of cls) c.places = c.places.filter((p) => !covered.has(p.id));
    return cls.filter((c) => c.places.length);
  }
  const findPlace = (id) => issues().flatMap((c) => c.places).find((p) => p.id === id);

  // ---- Sources ------------------------------------------------------------------------------------
  function sourceGroups() {
    const out = [];
    if (!gone('pts')) out.push({ key: 'pts', name: 'Messpunkte', icon: I.pin, count: num(D.points.length), fixed: 'points', ids: ['pts'], lines: [] });
    if (R.cloud && !gone('cloud')) out.push({ key: 'cloud', name: 'Scan Hauptstraße', icon: I.cloud, count: (D.cloudCount / 1e6).toFixed(1) + ' M', fixed: 'points', ids: ['cloud'], lines: [] });
    const groups = new Map();
    for (const l of D.lines) if (!gone(l.id)) groups.set(l.group, [...(groups.get(l.group) || []), l]);
    for (const [name, ls] of groups)
      out.push({
        key: 'g:' + name, name: ls.length === 1 ? ls[0].name : name,
        icon: ls.every((l) => l.heightless) && !ls[0].closed ? I.square : ls.every((l) => l.closed) ? I.pentagon : I.spline,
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
    return `<button class="role${value === 'none' || lacking ? ' missing' : ''}${exp ? ' exp' : ''}" data-a="role" data-key="${esc(key)}" data-ids="${ids.join(',')}" data-h="${heightless ? 1 : 0}" title="Role in this surface" aria-expanded="${exp}">
      <span class="ricon">${icon}</span><span class="rval">${value ? RL[value] : 'Multiple'}</span><span class="rmore">${I.down}</span></button>`;
  }
  function sourceRow(g, child) {
    const roles = g.ids.map(roleOf);
    const mixed = roles.some((r) => r !== roles[0]);
    const lacking = roles.includes('none');
    const expandable = g.lines.length > 1;
    const expanded = expandable && V.open.has(g.key);
    const selected = g.ids.every((id) => V.sel.includes(id));
    return `<div class="src${child ? ' child' : ''}${selected ? ' sel' : ''}" data-a="row" data-ids="${g.ids.join(',')}" data-key="${esc(g.key)}">
      ${expandable ? `<button class="twisty${expanded ? ' open' : ''}" data-a="twisty" data-key="${esc(g.key)}" aria-label="Expand">${I.chev}</button>` : '<span></span>'}
      <span class="sicon">${g.icon}</span><span class="sname">${esc(g.name)}</span>
      ${g.heightless ? '<span class="smark" title="No height">2D</span>' : '<span></span>'}
      <span class="scount">${g.count}</span>
      ${roleField(g.key, g.ids, g.fixed ? null : mixed ? null : roles[0], lacking, g.heightless, g.fixed)}</div>`;
  }
  function renderSide() {
    const groups = sourceGroups();
    let h = `<div class="phead"><h3>Sources</h3><button class="tool" data-a="add" title="Add selection">${I.plus}</button></div><div class="rows">`;
    for (const g of groups) {
      h += sourceRow(g, false);
      if (g.lines.length > 1 && V.open.has(g.key))
        for (const l of g.lines)
          h += sourceRow({ key: l.id, name: l.name, icon: l.closed ? I.pentagon : I.spline, count: '', ids: [l.id], lines: [], heightless: l.heightless }, true);
    }
    h += '</div>';
    // Outline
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
      h += `<div class="corr"><span class="sicon">${I.pen}</span><span class="cname">Crop ${i + 1}</span><span class="cdetail">${cp.length} points</span><button class="tool" data-a="crop-rm" data-i="${i}" title="Remove">${I.x}</button></div>`;
    });
    if (V.tool === 'crop')
      h += `<div class="corr drawing"><span class="sicon">${I.pen}</span><span class="cname">Crop ${R.crops.length + 1}</span><span class="prompt">${V.cropDraft.length < 3 ? `Click point ${V.cropDraft.length + 1}` : 'Enter ends'}</span><span></span></div>`;
    h += '</div>';
    // Corrections: everything the draft changes, each removable (V4); cloud rules (V5)
    if (R.corrections.length || R.cloud) {
      h += `<div class="phead"><h3 class="vout" data-v="4">Corrections</h3></div><div class="rows">`;
      if (R.cloud) {
        h += `<div class="check${R.rules.outside ? ' on' : ''}" data-a="rule" data-r="outside"><span class="flabel"><span class="vout" data-v="5">Leave out outside outline</span></span><span></span><span class="box">${R.rules.outside ? I.check : ''}</span></div>`;
        h += `<div class="check${R.rules.near ? ' on' : ''}" data-a="rule" data-r="near"><span class="flabel">Leave out near breaklines</span>
          <label class="num" data-stop="1"><input data-a="dist" value="${R.rules.dist.toFixed(2)}" inputmode="decimal"><span class="unit">m</span></label><span class="box">${R.rules.near ? I.check : ''}</span></div>`;
      }
      for (const c of R.corrections)
        h += `<div class="corr"><span class="sicon">${I.wrench}</span><span class="cname">${esc(c.label)}</span><span class="cdetail">${esc(c.detail || '')}</span><button class="tool" data-a="corr-rm" data-id="${esc(c.id)}" title="Undo correction">${I.x}</button></div>`;
      h += '</div>';
    }
    keepScroll(parts.side, h);
  }
  function keepScroll(el, html) {
    const t = el.scrollTop;
    el.innerHTML = html;
    el.scrollTop = t;
  }

  function renderIssues() {
    const cls = issues();
    const open = cls.reduce((s, c) => s + c.places.length, 0);
    let h = `<div class="phead"><h3 class="vout" data-v="1">Issues</h3>${open ? `<span class="count open" title="Open issues">${open}</span>` : ''}</div>`;
    const steps = cls.filter((c) => c.plan).map((c) => ({ ...c.plan, n: c.places.length }));
    if (steps.length) {
      const all = !cls.some((c) => c.id === 'role');
      h += `<div class="plan"><div class="plan-head"><span class="pt">Suggested</span><span class="ps">${steps.length} ${steps.length === 1 ? 'fix' : 'fixes'}${all ? ' resolve all' : ''}</span><button class="btn small" data-a="applyall">Apply all</button></div>`;
      steps.forEach((s, i) => {
        h += `<button class="step" data-a="step" data-i="${i}"><span class="no">${i + 1}</span><span class="sname">${esc(s.label)}</span><span class="sc">${s.n}</span></button>`;
      });
      h += '</div>';
    }
    if (!cls.length) h += `<div class="empty">No open issues</div>`;
    for (const c of cls) {
      const shut = V.shut.has(c.id);
      h += `<div class="cls"><button class="cls-head${shut ? '' : ' open'}" data-a="cls" data-id="${c.id}">${I.chev}<span><span class="vout"${c.id === 'role' ? ' data-v="3"' : ''}>${esc(c.title)}</span></span><span class="cc">${c.places.length}</span></button>`;
      if (!shut) {
        h += '<div class="cls-body">';
        const list = V.more.has(c.id) ? c.places : c.places.slice(0, 6);
        for (const p of list) {
          const f = V.focus === p.id;
          h += `<button class="place${f ? ' focus' : ''}" data-a="place" data-id="${esc(p.id)}"><span class="pl">${esc(p.label)}</span><span class="pd">${esc(p.detail || '')}</span></button>`;
          if (f && p.fixes) {
            h += `<div class="fixes" data-v="2">`;
            if (p.heights) h += `<div class="fdetail">${p.heights.map(([n, z]) => `${esc(n)}  <span style="float:right">${num(z, 3)}</span>`).join('<br>')}</div>`;
            p.fixes.forEach((fx, i) => {
              h += `<div class="fix"${fx.v ? ` data-v="${fx.v}"` : ''}><span class="fl" data-a="${fx.disabled ? '' : 'fix'}" data-id="${esc(p.id)}" data-i="${i}" ${fx.disabled ? `style="color:var(--ui-fg-disabled)" title="${fx.disabled}"` : 'title="This place"'}>${esc(fx.label)}</span>${fx.all ? `<button class="btn small" data-a="fixall" data-id="${esc(p.id)}" data-i="${i}" title="${esc(fx.all.corr.label)} for all">All ${fx.all.n}</button>` : '<span></span>'}</div>`;
            });
            h += '</div>';
          }
        }
        if (c.places.length > 6 && !V.more.has(c.id)) h += `<button class="place" data-a="more" data-id="${c.id}"><span class="pl" style="color:var(--ui-fg-tertiary)">${c.places.length - 6} more</span></button>`;
        h += '</div>';
      }
      h += '</div>';
    }
    keepScroll(parts.issues, h);
    return open;
  }

  function renderHead() {
    const title = V.renaming
      ? `<input class="rename" id="rename" value="${esc(R.name)}">`
      : `<span class="title" data-a="rename-start" title="Double-click to rename">${esc(R.name)}</span>`;
    parts.head.innerHTML = `<span class="hicon">${I.mountain}</span>${title}<span class="state">${V.editing ? '' : 'Draft'}</span>
      <span class="tools">
        <button class="tool" data-a="undo" title="Undo · Ctrl+Z" ${U.undo.length ? '' : 'disabled'}>${I.undo}</button>
        <button class="tool" data-a="redo" title="Redo · Ctrl+Y" ${U.redo.length ? '' : 'disabled'}>${I.redo}</button>
        <span class="tdiv"></span>
        <button class="tool" data-a="detach" title="Detach">${I.detach}</button>
        <button class="tool${V.closing ? ' on' : ''}" data-a="close" title="Close">${I.x}</button></span>`;
    if (V.renaming) {
      const inp = $('#rename');
      inp.focus();
      inp.select();
    }
  }
  function renderFoot(open) {
    parts.foot.innerHTML = `${open ? '' : `<span class="ready">${I.check}Ready</span>`}<span class="grow"></span>
      <button class="btn" data-a="discard">Discard</button>
      <button class="btn primary" data-a="create" ${open ? `disabled title="${open} open"` : ''}>${V.editing ? 'Apply' : 'Create'}</button>`;
  }
  function renderStageChrome() {
    const g = geometry();
    parts.vtools.innerHTML = `<span class="seg"><button class="${V.mode === 'plan' ? 'on' : ''}" data-a="mode" data-val="plan">Plan</button><button class="${V.mode === '3d' ? 'on' : ''}" data-a="mode" data-val="3d">3D</button></span>
      <button class="tool" data-a="zoom" title="Zoom to surface">${I.focus}</button><span class="tdiv"></span>
      <button class="tool${V.tool === 'crop' ? ' on' : ''}" data-a="tool" data-val="crop" ${V.mode === '3d' ? 'disabled title="Plan only"' : 'title="Draw crop"'}>${I.pen}</button>
      <button class="tool${V.tool === 'pick' ? ' on' : ''}" data-a="tool" data-val="pick" title="Leave out points">${I.crosshair}</button>`;
    const tri = R.cloud ? compact(Math.round(D.cloudCount * 1.96)) : num(g.tris.length);
    parts.readout.innerHTML = `${V.busy ? '<span class="dots"><i></i><i></i><i></i></span>' : ''}<span>${tri} triangles · 2D ${num(g.a2, 1)} m² · ${
      Number.isFinite(g.zmin) ? `${num(g.zmin, 2)} – ${num(g.zmax, 2)} m` : '—'
    }</span>`;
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
    const take = (x, y, z) => {
      const [sx, sy] = P(x, y, z);
      x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
    };
    for (const p of D.points) take(p.x, p.y, p.z ?? D.terrain(p.x, p.y));
    for (const l of D.lines) if (!gone(l.id)) for (const q of l.pts) take(q[0], q[1], zOf(q));
    return aspect({ x: x0 - (x1 - x0) * pad, y: y0 - (y1 - y0) * pad, w: (x1 - x0) * (1 + 2 * pad), h: (y1 - y0) * (1 + 2 * pad) });
  }
  function aspect(b) {
    const W = stage.clientWidth || 800, H = stage.clientHeight || 600;
    const r = W / H;
    if (b.w / b.h > r) {
      const h = b.w / r;
      return { x: b.x, y: b.y - (h - b.h) / 2, w: b.w, h };
    }
    const w = b.h * r;
    return { x: b.x - (w - b.w) / 2, y: b.y, w, h: b.h };
  }
  const vb = () => (V.vb[V.mode] ||= fitBox(V.mode));
  const dot = (x, y) => `M${x.toFixed(3)} ${y.toFixed(3)}h0`;
  const NS = 'vector-effect="non-scaling-stroke"';
  function renderView() {
    const g = geometry(), P = proj(V.mode), b = vb(), plan = V.mode === 'plan';
    const k = b.w / (stage.clientWidth || 800);
    const out = [];
    targets = [];
    const leave = leaveSet();
    const cls = issues();
    const placeLines = new Set(cls.flatMap((c) => c.places.map((p) => p.line)).filter(Boolean));
    // Outside the outline: dimmed
    if (plan && g.outline) {
      const ring = (pts) => 'M' + pts.map((q) => P(q[0], q[1]).map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
      out.push(`<path d="M-200 -200H300V300H-200Z ${ring(g.outline)}" fill-rule="evenodd" fill="var(--ui-bg-chrome)" fill-opacity=".5"/>`);
      for (const hole of g.holes) out.push(`<path d="${ring(hole)}" fill="var(--ui-bg-chrome)" fill-opacity=".5"/>`);
    }
    // Triangles
    if (plan) {
      let d = '';
      for (const [a, bb, c] of g.tris) {
        const A = P(...g.verts[a]), B = P(...g.verts[bb]), C = P(...g.verts[c]);
        d += `M${A[0].toFixed(2)} ${A[1].toFixed(2)}L${B[0].toFixed(2)} ${B[1].toFixed(2)}L${C[0].toFixed(2)} ${C[1].toFixed(2)}Z`;
      }
      out.push(`<path d="${d}" fill="none" stroke="var(--tin)" stroke-width="1" ${NS}/>`);
    } else {
      const L = [-0.45, 0.55, 0.7], ln = Math.hypot(...L);
      const tri = g.tris.map(([a, bb, c]) => {
        const A = g.verts[a], B = g.verts[bb], C = g.verts[c];
        const u = [B[0] - A[0], B[1] - A[1], (B[2] - A[2]) * EX], v = [C[0] - A[0], C[1] - A[1], (C[2] - A[2]) * EX];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (n[2] < 0) n = n.map((q) => -q);
        const nl = Math.hypot(...n) || 1;
        const lit = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl / ln);
        const pa = P(...A), pb = P(...B), pc = P(...C);
        return { depth: (pa[2] + pb[2] + pc[2]) / 3, pa, pb, pc, lit };
      });
      tri.sort((p, q) => q.depth - p.depth);
      const light = V.theme === 'light';
      for (const t of tri) {
        const s = light ? 150 + Math.round(t.lit * 95) : 34 + Math.round(t.lit * 70);
        out.push(`<path d="M${t.pa[0].toFixed(2)} ${t.pa[1].toFixed(2)}L${t.pb[0].toFixed(2)} ${t.pb[1].toFixed(2)}L${t.pc[0].toFixed(2)} ${t.pc[1].toFixed(2)}Z" fill="rgb(${s},${s + 1},${s + 4})" stroke="var(--tin)" stroke-width=".6" ${NS}/>`);
      }
    }
    // Cloud
    if (R.cloud) {
      let d = '', dOut = '';
      for (const [x, y, z] of D.cloud) {
        const [sx, sy] = P(x, y, z);
        const outside = R.rules.outside && g.outline && !inside(g.outline, x, y);
        if (outside) dOut += dot(sx, sy);
        else d += dot(sx, sy);
      }
      out.push(`<path d="${d}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
      if (dOut) out.push(`<path d="${dOut}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".15" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
    }
    // Survey points
    if (!gone('pts')) {
      let d = '', x = '';
      for (const p of D.points) {
        const [sx, sy] = P(p.x, p.y, p.z ?? D.terrain(p.x, p.y));
        if (leave.has(p.id)) {
          const s = 3 * k;
          x += `M${sx - s} ${sy - s}L${sx + s} ${sy + s}M${sx - s} ${sy + s}L${sx + s} ${sy - s}`;
        } else if (p.z != null) d += dot(sx, sy);
        targets.push({ kind: 'point', id: p.id, x: sx, y: sy });
      }
      out.push(`<path d="${d}" stroke="var(--ui-fg-secondary)" stroke-width="3.5" stroke-linecap="round" ${NS}/>`);
      if (x) out.push(`<path d="${x}" stroke="var(--ui-fg-tertiary)" stroke-width="1.25" ${NS}/>`);
    }
    // Lines by role: greyscale styles, red dashed = no role (V6)
    const ST = {
      none: 'stroke="var(--ui-color-red)" stroke-width="1.5" stroke-dasharray="5 4"',
      breakline: 'stroke="var(--ui-fg-primary)" stroke-width="1.75"',
      formline: 'stroke="var(--ui-fg-secondary)" stroke-width="1.5" stroke-dasharray="7 4"',
      boundary: 'stroke="var(--ui-fg-primary)" stroke-width="2.75"',
      hole: 'stroke="var(--ui-fg-secondary)" stroke-width="2.25"',
      points: 'stroke="var(--ui-fg-tertiary)" stroke-width="1" stroke-dasharray="1 5"',
    };
    const focusLine = V.focus && findPlace(V.focus)?.line;
    for (const l of D.lines) {
      if (gone(l.id)) continue;
      const pts = l.pts.map((q) => P(q[0], q[1], zOf(q)));
      const closed = l.closed || closeSet().has(l.id);
      const d = 'M' + pts.map((p) => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('L') + (closed ? 'Z' : '');
      const r = roleOf(l.id);
      const sel = V.sel.includes(l.id);
      const hov = V.hover === l.id;
      const style = focusLine === l.id ? 'stroke="var(--ui-color-yellow)" stroke-width="2.75"' : sel ? 'stroke="var(--ui-color-blue-view)" stroke-width="2.75"' : ST[r];
      if (hov) out.push(`<path d="${d}" fill="none" stroke="var(--ui-line-active)" stroke-width="7" stroke-linejoin="round" ${NS}/>`);
      out.push(`<path d="${d}" fill="none" ${style} stroke-linejoin="round" ${NS}/>`);
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
      if (closed) segs.push([pts[pts.length - 1], pts[0]]);
      targets.push({ kind: 'line', id: l.id, segs });
      void placeLines;
    }
    // Crops
    for (const cp of R.crops)
      out.push(`<path d="M${cp.map((q) => P(q[0], q[1]).join(' ')).join('L')}Z" fill="none" stroke="var(--ui-fg-secondary)" stroke-width="1.25" stroke-dasharray="3 3" ${NS}/>`);
    if (V.tool === 'crop' && V.cropDraft.length) {
      out.push(`<path d="M${V.cropDraft.map((q) => P(q[0], q[1]).join(' ')).join('L')}" fill="none" stroke="var(--ui-line-active)" stroke-width="1.5" ${NS}/>`);
      out.push(`<path d="${V.cropDraft.map((q) => dot(...P(q[0], q[1]))).join('')}" stroke="var(--ui-fg-primary)" stroke-width="6" stroke-linecap="round" ${NS}/>`);
    }
    // Issue markers (not for lines without role: the red line is the marker)
    for (const c of cls)
      for (const p of c.places) {
        if (c.id === 'role') continue;
        const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
        const f = V.focus === p.id;
        out.push(`<path d="${dot(sx, sy)}" stroke="var(--ui-bg-view)" stroke-width="${f ? 18 : 13}" stroke-linecap="round" ${NS}/>`);
        out.push(`<path d="${dot(sx, sy)}" stroke="${f ? 'var(--ui-color-yellow)' : 'var(--ui-color-red)'}" stroke-width="${f ? 14 : 9}" stroke-linecap="round" ${NS}/>`);
        targets.push({ kind: 'marker', id: p.id, x: sx, y: sy, label: p.label });
        if (f && p.heights && plan) {
          const fs = 11 * k;
          p.heights.forEach(([n, z], i) => {
            out.push(`<text x="${sx + 12 * k}" y="${sy + (i * 15 - 3) * k}" font-size="${fs}" fill="var(--ui-fg-primary)" font-family="JetBrains Mono, monospace" paint-order="stroke" stroke="var(--ui-bg-view)" stroke-width="${3 * k}">${esc(n)}  ${num(z, 3)}</text>`);
          });
        }
      }
    svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
    svg.innerHTML = out.join('');
  }

  // ---- Overlays: role menu, close question ----------------------------------------------------------
  function renderOver() {
    let h = '';
    if (V.menu) {
      const anchor = win.querySelector(`.role[data-key="${CSS.escape(V.menu.key)}"]`);
      if (!anchor) V.menu = null;
      else {
        const wr = win.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), s = scale;
        const top = (ar.bottom - wr.top) / s + 4, left = (ar.left - wr.left) / s;
        const ids = V.menu.ids, heightless = V.menu.h;
        const cur = ids.map(roleOf);
        const same = cur.every((r) => r === cur[0]) ? cur[0] : null;
        const item = (r) => {
          const dis = heightless && ELEV.includes(r);
          return `<button class="mi" data-a="mi" data-val="${r}" ${dis ? 'disabled' : ''}><span class="ck">${same === r ? I.check : ''}</span><span>${RI[r]}</span><span>${RL[r]}</span><span class="why">${dis ? 'No height' : ''}</span></button>`;
        };
        h += `<div class="menu" style="top:${top}px;left:${left}px;min-width:${Math.max(200, ar.width / s)}px">${ELEV.map(item).join('')}<hr>${['boundary', 'hole'].map(item).join('')}<hr>
          <button class="mi" data-a="mi" data-val="remove"><span></span><span></span><span>Remove</span><span></span></button></div>`;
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
        <div class="backdrop-hint" style="pointer-events:none"><span>Hauptfenster: Elemente wählen (Fenster ist zur Seite getreten)</span></div>
        <div class="selmgr" style="left:${V.win.x + V.win.w - 364}px;top:${V.win.y + 24}px"><div class="t">Add sources to ${esc(R.name)}</div>
          <div class="check${V.adding ? ' on' : ''}" data-a="adding"><span class="flabel" style="color:var(--ui-fg-primary)">Scan Hauptstraße</span><span class="scount">${compact(D.cloudCount)}</span><span class="box">${V.adding ? I.check : ''}</span></div>
          <div class="b"><button class="btn" data-a="add-cancel">Cancel</button><button class="btn primary" data-a="add-ok" ${V.adding ? '' : 'disabled'}>Add</button></div></div>`;
    else d.innerHTML = '';
  }

  // ---- Focus and zoom -----------------------------------------------------------------------------
  let anim;
  function animateTo(target) {
    const from = { ...vb() };
    const t0 = performance.now();
    cancelAnimationFrame(anim);
    const step = (t) => {
      const u = Math.min(1, (t - t0) / 240), e = 1 - (1 - u) ** 3;
      V.vb[V.mode] = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
      renderView();
      if (u < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function focusPlace(id, openMenu = true) {
    const p = findPlace(id);
    if (!p) return;
    V.focus = id;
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
      const w = V.mode === 'plan' ? 9 : 22;
      box = aspect({ x: sx - w / 2, y: sy - w / 2, w, h: w });
    }
    render();
    animateTo(box);
    const row = parts.side.querySelector('.src.sel');
    if (row) row.scrollIntoView({ block: 'nearest' });
    const pr = parts.issues.querySelector('.place.focus');
    if (pr) pr.scrollIntoView({ block: 'nearest' });
    if (V.menu) renderOver();
  }
  function applyCorr(corr) {
    change((r) => {
      if (!r.corrections.some((c) => c.id === corr.id)) r.corrections.push(JSON.parse(JSON.stringify(corr)));
    });
  }

  // ---- Actions ------------------------------------------------------------------------------------
  function act(a, el, ev) {
    const ds = el.dataset;
    switch (a) {
      case 'undo': return undo();
      case 'redo': return redo();
      case 'detach': return;
      case 'close': V.closing = !V.closing; V.menu = null; return render();
      case 'c-discard': case 'discard':
        V.closing = false; V.done = V.editing ? 'Changes discarded' : 'Draft discarded'; return render();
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
      case 'twisty': {
        ev.stopPropagation();
        V.open.has(ds.key) ? V.open.delete(ds.key) : V.open.add(ds.key);
        return render();
      }
      case 'row': {
        const ids = ds.ids.split(',');
        V.sel = V.sel.length === ids.length && ids.every((i) => V.sel.includes(i)) ? [] : ids;
        V.menu = null;
        return render();
      }
      case 'role': {
        ev.stopPropagation();
        V.menu = V.menu && V.menu.key === ds.key ? null : { key: ds.key, ids: ds.ids.split(','), h: ds.h === '1' };
        renderSide();
        return renderOver();
      }
      case 'mi': {
        const ids = V.menu.ids, val = ds.val;
        V.menu = null;
        if (val === 'remove') {
          V.sel = V.sel.filter((i) => !ids.includes(i));
          return change((r) => { r.removed.push(...ids); });
        }
        if (ids.every((i) => roleOf(i) === val)) return render();
        return change((r) => {
          for (const i of ids) r.roles[i] = val;
          if (val === 'boundary') for (const l of D.lines) if (!ids.includes(l.id) && r.roles[l.id] === 'boundary') delete r.roles[l.id];
        });
      }
      case 'outline': return change((r) => { r.outline = ds.val; });
      case 'crop-rm': return change((r) => { r.crops.splice(+ds.i, 1); });
      case 'corr-rm': return change((r) => { r.corrections = r.corrections.filter((c) => c.id !== ds.id); });
      case 'rule': {
        if (ev.target.closest('[data-stop]')) return;
        return change((r) => { r.rules[ds.r] = !r.rules[ds.r]; });
      }
      case 'mode': V.mode = ds.val; if (V.mode === '3d' && V.tool === 'crop') V.tool = null; V.hover = null; return render();
      case 'zoom': return animateTo(fitBox(V.mode));
      case 'tool': V.tool = V.tool === ds.val ? null : ds.val; V.cropDraft = []; return render();
      case 'cls': V.shut.has(ds.id) ? V.shut.delete(ds.id) : V.shut.add(ds.id); return render();
      case 'more': V.more.add(ds.id); return render();
      case 'place':
        if (V.focus === ds.id && !V.menu) { V.focus = null; return render(); }
        V.menu = null;
        return focusPlace(ds.id);
      case 'fix': case 'fixall': {
        const p = findPlace(ds.id);
        const fx = p.fixes[+ds.i];
        if (a === 'fixall') return applyCorr(fx.all.corr);
        if (fx.other) return toast('Opens Assign heights');
        if (fx.role) return change((r) => { r.roles[fx.role[0]] = fx.role[1]; });
        if (fx.remove) return change((r) => { r.removed.push(fx.remove); });
        return applyCorr(fx.corr);
      }
      case 'applyall': {
        const steps = issues().filter((c) => c.plan).map((c) => c.plan.corr);
        return change((r) => { for (const c of steps) if (!r.corrections.some((x) => x.id === c.id)) r.corrections.push(c); });
      }
      case 'step': {
        const steps = issues().filter((c) => c.plan).map((c) => c.plan.corr);
        return applyCorr(steps[+ds.i]);
      }
    }
  }
  function toast(text) {
    const t = document.createElement('div');
    t.className = 'vtip';
    t.style.cssText = 'left:50%;top:12px;translate:-50% 0';
    t.textContent = text;
    stage.appendChild(t);
    setTimeout(() => t.remove(), 1400);
  }
  win.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (!el || el.disabled) {
      if (V.menu && !ev.target.closest('.menu')) { V.menu = null; renderSide(); renderOver(); }
      return;
    }
    if (el.dataset.a === 'rename-start' || el.dataset.a === 'maxedge' || el.dataset.a === 'dist') return;
    act(el.dataset.a, el, ev);
  });
  $('#desk').addEventListener('click', (ev) => {
    const el = ev.target.closest('#deskextra [data-a]');
    if (el && !el.disabled) act(el.dataset.a, el, ev);
  });
  win.addEventListener('dblclick', (ev) => {
    if (ev.target.closest('[data-a="rename-start"]')) { V.renaming = true; renderHead(); }
  });
  win.addEventListener('change', (ev) => {
    const a = ev.target.dataset.a;
    const v = parseFloat(String(ev.target.value).replace(',', '.'));
    if (a === 'maxedge' && v > 0) change((r) => { r.maxEdge = v; });
    if (a === 'dist' && v > 0) change((r) => { r.rules.dist = v; });
  });
  win.addEventListener('keydown', (ev) => {
    if (ev.target.id === 'rename') {
      if (ev.key === 'Enter') { const v = ev.target.value.trim(); V.renaming = false; if (v && v !== R.name) change((r) => { r.name = v; }); else renderHead(); }
      if (ev.key === 'Escape') { V.renaming = false; renderHead(); }
      ev.stopPropagation();
    }
  });
  win.addEventListener('focusout', (ev) => {
    if (ev.target.id === 'rename' && V.renaming) { V.renaming = false; const v = ev.target.value.trim(); if (v && v !== R.name) change((r) => { r.name = v; }); else renderHead(); }
  });

  // Keys: Esc never closes the window (it ends a menu, a tool, a focus); Ctrl+Z/Y on the draft; Enter
  // creates when nothing is open; ↑/↓ walk the open places.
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
      else if (!V.tool && !V.menu && issues().length === 0) act('create', document.body, ev);
    } else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && !V.menu) {
      const all = issues().flatMap((c) => c.places.map((p) => p.id));
      if (!all.length) return;
      const i = all.indexOf(V.focus);
      const n = ev.key === 'ArrowDown' ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
      focusPlace(all[i < 0 ? 0 : n], false);
    } else handled = false;
    if (handled) ev.preventDefault();
  });
  function finishCrop() {
    const pts = V.cropDraft.slice();
    V.cropDraft = [];
    V.tool = null;
    change((r) => { r.crops.push(pts); });
  }

  // ---- View input: pan, zoom, hover, pick -----------------------------------------------------------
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
      if (t.kind === 'line') {
        d = Infinity;
        for (const [p, q] of t.segs) {
          const vx = q[0] - p[0], vy = q[1] - p[1], L = vx * vx + vy * vy || 1;
          const u = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / L));
          d = Math.min(d, Math.hypot(x - p[0] - u * vx, y - p[1] - u * vy));
        }
      } else d = Math.hypot(t.x - x, t.y - y) * (t.kind === 'marker' ? 0.6 : 1);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  let drag = null;
  svg.addEventListener('pointerdown', (ev) => {
    drag = { x: ev.clientX, y: ev.clientY, vb: { ...vb() }, moved: false };
    svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', (ev) => {
    if (drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.hypot(dx, dy) > 3) drag.moved = true;
      if (drag.moved) {
        const rc = svg.getBoundingClientRect();
        V.vb[V.mode] = { ...drag.vb, x: drag.vb.x - (dx / rc.width) * drag.vb.w, y: drag.vb.y - (dy / rc.height) * drag.vb.h };
        renderView();
        tip.hidden = true;
        return;
      }
    }
    const t = hit(ev, V.tool === 'pick' ? ['marker', 'point'] : ['marker', 'line', 'point']);
    const id = t && t.kind === 'line' ? t.id : null;
    if (id !== V.hover) { V.hover = id; renderView(); }
    if (t) {
      const sr = stage.getBoundingClientRect();
      let text = '';
      if (t.kind === 'line') { const l = lineById[t.id]; text = `${esc(l.name)} <span class="t">· ${RL[roleOf(l.id)] === '—' ? 'No role' : RL[roleOf(l.id)]}</span>`; }
      else if (t.kind === 'marker') text = esc(t.label);
      else { const p = pointById[t.id]; text = `${p.no} <span class="t">· ${p.z == null ? 'no height' : num(p.z, 3)}${leaveSet().has(p.id) ? ' · left out' : ''}</span>`; }
      tip.innerHTML = text;
      tip.style.left = (ev.clientX - sr.left) / scale + 14 + 'px';
      tip.style.top = (ev.clientY - sr.top) / scale + 12 + 'px';
      tip.hidden = false;
    } else tip.hidden = true;
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; if (V.hover) { V.hover = null; renderView(); } });
  svg.addEventListener('pointerup', (ev) => {
    const d = drag;
    drag = null;
    if (!d || d.moved) return;
    if (V.tool === 'crop') {
      const { x, y } = toView(ev);
      const w = [x, 40 - y];
      const f = V.cropDraft[0];
      if (f && V.cropDraft.length >= 3 && Math.hypot(f[0] - w[0], f[1] - w[1]) < toView(ev).tol * 1.5) return finishCrop();
      V.cropDraft.push(w);
      renderSide();
      return renderView();
    }
    if (V.tool === 'pick') {
      const t = hit(ev, ['point']);
      if (!t) return;
      const p = pointById[t.id];
      const ex = R.corrections.find((c) => c.leave && c.leave.length === 1 && c.leave[0] === p.id);
      if (ex) return change((r) => { r.corrections = r.corrections.filter((c) => c.id !== ex.id); });
      const covers = p.id === D.shaft ? ['nh'] : D.dup.includes(p.id) ? ['dup'] : [];
      return applyCorr({ id: 'lo:' + p.id, label: 'Leave out ' + p.no, detail: p.code, leave: [p.id], covers });
    }
    const t = hit(ev, ['marker', 'line']);
    if (t && t.kind === 'marker') return focusPlace(t.id);
    if (t && t.kind === 'line') {
      const grp = sourceGroups().find((g) => g.ids.includes(t.id));
      if (grp && grp.lines.length > 1) V.open.add(grp.key);
      V.sel = [t.id];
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

  // ---- Window frame: move, size, split lines --------------------------------------------------------
  let scale = 1;
  const desk = $('#desk'), scaler = $('#scaler');
  function layout() {
    const W = desk.clientWidth, H = desk.clientHeight;
    const MW = 1180, MH = 700, M = 20;
    scale = Math.min(1, W / (MW + 2 * M), H / (MH + 2 * M));
    const sw = W / scale, sh = H / scale;
    scaler.style.width = sw + 'px';
    scaler.style.height = sh + 'px';
    scaler.style.transform = `scale(${scale})`;
    if (!V.win || V.win.auto) V.win = { x: M, y: M, w: Math.min(sw - 2 * M, 1640), h: Math.min(sh - 2 * M, 960), auto: true };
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
      const mv = (e) => { onMove((e.clientX - sx) / scale, (e.clientY - sy) / scale, start); };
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
  dragger($('#split-r'), (dx, dy, s) => { V.issuesW = Math.max(300, Math.min(560, s.issuesW - dx)); win.style.setProperty('--issues-w', V.issuesW + 'px'); placeSplits(); }, () => { V.issuesW = 376; render(); });
  addEventListener('resize', () => { layout(); render(); });

  // ---- Review strip (Mockup) -----------------------------------------------------------------------
  const ROLES_SET = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GH1: 'breakline', GH2: 'breakline', GR: 'boundary', GEB: 'hole' };
  function scenario(name) {
    R = base();
    U.undo = []; U.redo = [];
    Object.assign(V, { focus: null, sel: [], menu: null, closing: false, done: null, aside: false, tool: null, cropDraft: [], editing: false, scn: name, renaming: false });
    V.open = new Set(); V.shut = new Set(); V.more = new Set();
    V.vb = { plan: null, '3d': null };
    V.mode = 'plan';
    const roles = () => { R.roles = { ...ROLES_SET }; R.removed = ['ZA']; };
    const fixAll = () => { for (const c of issues()) if (c.plan) R.corrections.push(c.plan.corr); };
    if (name !== 'start') roles();
    if (name === 'ready' || name === 'edit') fixAll();
    if (name === 'edit') { V.editing = true; R.name = 'Hauptstraße Bestand'; }
    if (name === 'cloud') R.cloud = true;
    render();
    if (name === 'focus') {
      const c = issues().find((q) => q.id === 'cross');
      if (c) requestAnimationFrame(() => focusPlace(c.places[0].id));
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
