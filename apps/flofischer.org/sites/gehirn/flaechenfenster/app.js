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
  // The recipe: sources, roles, outline and how each place was resolved (`fx`, keyed by place). A place
  // resolved by a measure remembers the measure (`mk`), so the measure can be shown as applied and undone.
  const base = () => ({
    name: 'Surface 1', roles: {}, removed: [], added: [], fx: {}, leftOut: [], closed: [], near: {},
    outline: 'hull', maxEdge: 25, crops: [], cloud: false, outside: false,
  });
  let R = base();
  const U = { undo: [], redo: [] };
  const V = {
    editing: false, focus: null, sel: [], open: new Set(), stage: {}, more: new Set(), plan: true, view: 'issues',
    mode: 'plan', tool: null, cropDraft: [], closing: false, done: null, aside: false, menu: null, renaming: false,
    busy: false, showV: true, theme: 'dark', notes: false, vb: { plan: null, '3d': null }, hover: [], scn: 'start',
    win: null, sideW: 384, issuesW: 400, adding: true, ctx: 35, box: null, pick: {}, preview: null, lit: [], nearD: 0.1,
  };
  const roleOf = (id) => R.roles[id] || 'none';
  const gone = (id) => R.removed.includes(id);
  const inSet = (l) => l.inSel || R.added.includes(l.id);
  const isSrc = (l) => inSet(l) && !gone(l.id);
  const live = () => D.lines.filter(isSrc);
  const leaveSet = () => new Set([...Object.values(R.fx).flatMap((f) => f.leave || []), ...R.leftOut]);
  const closeSet = () => new Set(R.closed);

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
    V.preview = null;
    // The focused place is resolved: the next open place of its kind takes the focus, then the next kind
    // (IDE quick fix, test explorer „next failure“).
    if (V.focus && !openPlace(V.focus)) {
      const st = before.find((s) => s.open.includes(V.focus));
      const now = st && check().stages.find((s) => s.id === st.id);
      let next = null;
      if (now) {
        const i = st.open.indexOf(V.focus);
        next = st.open.slice(i + 1).find((id) => now.open.some((p) => p.id === id)) || now.open[0]?.id || null;
      }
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
    // Shared points the user chose at crossings (and a pair's middle height).
    for (const f of Object.values(R.fx)) if (f.vz) {
      const k = Math.round(f.vz[0] * 50) + ',' + Math.round(f.vz[1] * 50);
      if (!seen.has(k)) { seen.add(k); verts.push(f.vz); }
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

  // ---- Check: kinds, places and their options; measures; the plan -----------------------------------
  // One model for all three views Florian asked for (2026-11-06): every option at a place belongs to a
  // measure (`mk`). „This place“ applies it to one place, „All n“ to every open place that offers the same
  // measure, the Measures view lists each measure once with what it resolves, and the plan is the fewest
  // measures that resolve every open place. A measure can reach across kinds (Remove Rinne 2 resolves
  // its crossings and its cloud points).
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
  const cm = (v) => num(Math.abs(v) * 100, 1);
  const m1 = (v) => num(v, 1);
  // Cloud samples beside a breakline whose height differs from the line: in a 2.5D mesh each one is a
  // step between the point and the line, a few centimetres wide (S10: „innerhalb x cm um Bruchkanten“).
  const NEAR = 0.1, NEAR_DZ = 0.02, SCALE = D.cloudCount / D.cloud.length;
  const nearCache = {};
  function nearOf(l) {
    if (nearCache[l.id]) return nearCache[l.id];
    const out = [];
    D.cloud.forEach(([x, y, z], i) => {
      let best = Infinity, zl = 0;
      for (let k = 0; k < l.pts.length - 1; k++) {
        const p = l.pts[k], q = l.pts[k + 1];
        const vx = q[0] - p[0], vy = q[1] - p[1], L = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / L));
        const d = Math.hypot(x - p[0] - u * vx, y - p[1] - u * vy);
        if (d < best) { best = d; zl = p[2] + u * (q[2] - p[2]); }
      }
      if (best < NEAR && Math.abs(z - zl) > NEAR_DZ) out.push({ i, d: best });
    });
    return (nearCache[l.id] = out);
  }
  const NOUN = { roles: ['line', 'lines'], open: ['boundary', 'boundaries'], cross: ['crossing', 'crossings'], dup: ['pair', 'pairs'], nh: ['point', 'points'], near: ['line', 'lines'] };
  const nounN = (st, n) => `${n} ${NOUN[st][n === 1 ? 0 : 1]}`;
  const rmOpt = (l) => ({
    mk: 'rm:' + l.id, grp: 'Take out', label: 'Remove ' + l.name, hint: 'Out of this surface with all its crossings and points', alabel: 'Remove ' + l.name, short: 'line out', mlabel: 'Remove ' + l.name, plan: false, rank: 9,
    meff: () => 'Takes the line out of the surface', apply: (r) => { if (!r.removed.includes(l.id)) r.removed.push(l.id); },
  });

  let ccache = { key: null };
  function check() {
    const key = JSON.stringify([R.roles, R.removed, R.added, R.fx, R.leftOut, R.closed, R.near, R.cloud, V.nearD]);
    if (ccache.key === key) return ccache.c;
    const leave = new Set(R.leftOut), closed = closeSet();
    const stages = [];
    const all = D.lines.filter(inSet);
    // Line without role: chosen at the line's row, never guessed — not part of any measure but removal.
    {
      const places = [], resolved = [];
      for (const l of all) {
        const r = roleOf(l.id);
        const p = { id: 'role:' + l.id, label: l.name, detail: l.heightless ? '2D' : '', line: l.id, at: mid(l), opts: [
          { mk: 'rm-norole', mlabel: 'Remove lines without role', plan: false, rank: 9, meff: (ps) => `Takes ${nounN('roles', ps.length)} out of the surface`,
            apply: (rr, ps) => { for (const q of ps) if (!rr.removed.includes(q.line)) rr.removed.push(q.line); } },
        ] };
        if (gone(l.id)) { if (r === 'none') resolved.push({ place: p, how: 'Removed' }); }
        else if (r === 'none') places.push(p);
        else resolved.push({ place: p, how: RL[r] });
      }
      stages.push({ id: 'roles', title: 'Line without role', open: places, resolved });
    }
    // Open boundary
    {
      const open = [], resolved = [];
      for (const l of live().filter((l) => ['boundary', 'hole'].includes(roleOf(l.id)) && !l.closed)) {
        const p = { id: 'open:' + l.id, label: l.name, detail: RL[roleOf(l.id)], line: l.id, at: mid(l), opts: [
          { mk: 'close', label: 'Close between its ends', mlabel: 'Close open boundaries', plan: false, rank: 1, meff: (ps) => `Closes ${nounN('open', ps.length)}`,
            apply: (r, ps) => { for (const q of ps) if (!r.closed.includes(q.line)) r.closed.push(q.line); } },
          { mk: 'asbl', label: 'Use as breakline', disabled: l.heightless ? 'No height' : '', mlabel: 'Use open boundaries as breaklines', plan: false, rank: 2,
            meff: () => 'Changes their role', apply: (r, ps) => { for (const q of ps) r.roles[q.line] = 'breakline'; } },
          rmOpt(l),
        ] };
        (closed.has(l.id) ? resolved.push({ place: p, how: 'Closed' }) : open.push(p));
      }
      if (open.length + resolved.length) stages.push({ id: 'open', title: 'Open boundary', open, resolved });
    }
    // Crossing breaklines: two constraint lines meet away from a shared point. A 2.5D surface has one
    // height there, so the two lines must share a point (or one gives way). Every way is offered; what it
    // does to the other line is said at the option and drawn in the profile.
    {
      const el = all.filter((l) => ['breakline', 'formline'].includes(roleOf(l.id)));
      const open = [], resolved = [];
      for (let i = 0; i < el.length; i++)
        for (let j = i + 1; j < el.length; j++) {
          const [a, b] = el[i].group === 'Rinne' ? [el[j], el[i]] : [el[i], el[j]];
          crossings(a, b).forEach((c, k) => {
            const dz = c.zb - c.za;
            if (Math.abs(dz) < 0.005) return;
            const id = `x:${a.id}:${b.id}:${k}`;
            const z = { [a.id]: c.za, [b.id]: c.zb };
            const seg = { [a.id]: c.sa, [b.id]: c.sb };
            const other = (lid) => (lid === a.id ? b : a);
            const scanZ = D.terrain(c.x, c.y);
            const from = (L) => {
              const O = other(L.id), d = z[L.id] - z[O.id], sd = seg[O.id].d;
              return {
                mk: 'from:' + L.id, grp: 'Shared point at the crossing', label: `Height from ${L.name} · ${num(z[L.id], 3)}`, alabel: `Height from ${L.name}`, short: `≤ ${cm(d)} cm`,
                hint: `${O.name} ${d < 0 ? 'drops' : 'rises'} ${cm(d)} cm, back on its points ${m1(sd[0])} m and ${m1(sd[1])} m away`, mlabel: `Shared points · height from ${L.name}`, plan: true,
                rank: R.cloud ? Math.abs(z[L.id] - scanZ) : 0, why: R.cloud ? 'Closer to the scan' : '',
                meff: (ps) => `Bends ${[...new Set(ps.map((q) => q.names[q.pair.find((x) => x !== L.id)]))].join(', ')} by up to ${cm(Math.max(...ps.map((q) => q.dz)))} cm`,
                apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'from:' + L.id, how: 'Height from ' + L.name, vz: [q.at[0], q.at[1], q.z[L.id]] }; },
              };
            };
            const brk = (L) => ({
              mk: 'brk:' + L.id, grp: 'One line gives way', label: `Break ${L.name} here`, alabel: `Break ${L.name}`, short: 'gap',
              hint: `No breakline for ${m1(seg[L.id].d[0] + seg[L.id].d[1])} m; the surface there follows ${other(L.id).name}`,
              mlabel: `Break ${L.name} at its crossings`, plan: false, rank: 5,
              meff: (ps) => `${L.name} is no breakline over ${nounN('cross', ps.length).replace('crossings', 'segments').replace('crossing', 'segment')}`,
              apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'brk:' + L.id, how: `${L.name} broken` }; },
            });
            const p = {
              id, label: `${a.name} × ${b.name}`, detail: 'Δz ' + num(Math.abs(dz), 3), at: [c.x, c.y, (c.za + c.zb) / 2], dz: Math.abs(dz),
              pair: [a.id, b.id], z, seg, names: { [a.id]: a.name, [b.id]: b.name },
              facts: [[a.name, num(c.za, 3)], [b.name, num(c.zb, 3)]],
              opts: [
                from(b), from(a),
                { mk: 'mid', grp: 'Shared point at the crossing', label: `Middle height · ${num((c.za + c.zb) / 2, 3)}`, alabel: 'Middle height', short: `both ≤ ${cm(dz / 2)} cm`, hint: `Both lines move ${cm(dz / 2)} cm; neither height was measured there`, mlabel: 'Shared points · middle height', plan: false, rank: 3,
                  meff: (ps) => `Bends both lines by up to ${cm(Math.max(...ps.map((q) => q.dz)) / 2)} cm`,
                  apply: (r, ps) => { for (const q of ps) r.fx[q.id] = { mk: 'mid', how: 'Middle height', vz: [q.at[0], q.at[1], q.at[2]] }; } },
                brk(a), brk(b), rmOpt(a), rmOpt(b),
              ],
            };
            if (gone(a.id) || gone(b.id)) resolved.push({ place: p, how: `${gone(a.id) ? a.name : b.name} removed` });
            else if (R.fx[id]) resolved.push({ place: p, how: R.fx[id].how, mk: R.fx[id].mk });
            else open.push(p);
          });
        }
      const seenL = {}, allP = [...open, ...resolved.map((r) => r.place)];
      for (const p of allP) if (allP.filter((q) => q.label.split(' · ')[0] === p.label).length > 1) p.label += ' · ' + (seenL[p.label] = (seenL[p.label] || 0) + 1);
      if (open.length + resolved.length) stages.push({ id: 'cross', title: 'Crossing breaklines', open, resolved });
    }
    // Same position, other height
    if (!gone('pts')) {
      const [d1, d2] = D.dup.map((id) => pointById[id]);
      const keep = (k, P, O, plan, rank, why) => ({
        mk: 'keep:' + k, label: `Keep ${P.no} · ${P.time}`, hint: num(P.z, 3), mlabel: k === 'later' ? 'Keep later measurements' : 'Keep first measurements',
        plan, rank, why, meff: (ps) => `Leaves out ${nounN('nh', ps.length)}`,
        apply: (r) => { r.fx.dup = { mk: 'keep:' + k, how: `Kept ${P.no}`, leave: [O.id] }; },
      });
      const p = { id: 'dup', label: `${d1.no} × ${d2.no}`, detail: 'Δz ' + num(Math.abs(d2.z - d1.z), 3), at: [d1.x, d1.y, d1.z],
        facts: [[`${d1.no} · ${d1.time}`, num(d1.z, 3)], [`${d2.no} · ${d2.time}`, num(d2.z, 3)]], opts: [
          keep('later', d2, d1, true, 0, 'Measured later'), keep('first', d1, d2, true, 1, ''),
          { mk: 'keep:mid', label: 'Middle height', hint: num((d1.z + d2.z) / 2, 3), mlabel: 'Middle height of each pair', plan: false, rank: 3,
            meff: () => 'One point at the middle height', apply: (r) => { r.fx.dup = { mk: 'keep:mid', how: 'Middle height', leave: [d1.id, d2.id], vz: [d1.x, d1.y, (d1.z + d2.z) / 2] }; } },
        ] };
      const st = { id: 'dup', title: 'Same position, other height', open: [], resolved: [] };
      if (R.fx.dup) st.resolved.push({ place: p, how: R.fx.dup.how, mk: R.fx.dup.mk });
      else if (leave.has(d1.id) || leave.has(d2.id)) st.resolved.push({ place: p, how: 'Left out by hand' });
      else st.open.push(p);
      stages.push(st);
    }
    // Point without height
    if (!gone('pts')) {
      const sh = pointById[D.shaft];
      const p = { id: 'nh', label: sh.no, detail: sh.code, at: [sh.x, sh.y, D.terrain(sh.x, sh.y)], opts: [
        { mk: 'nh:leave', label: 'Leave out point', hint: 'surface spans it', mlabel: 'Leave out points without height', plan: true, rank: 0, why: 'Only one',
          meff: (ps) => `Leaves out ${nounN('nh', ps.length)}`, apply: (r) => { r.fx.nh = { mk: 'nh:leave', how: 'Left out', leave: [sh.id] }; } },
        { mk: 'nh:assign', label: 'Assign heights…', hint: 'opens the tool', v: 8, tool: true, mlabel: 'Assign heights…', plan: false, rank: 9, meff: () => 'Opens Assign heights', apply: () => {} },
      ] };
      const st = { id: 'nh', title: 'Point without height', open: [], resolved: [] };
      if (R.fx.nh) st.resolved.push({ place: p, how: R.fx.nh.how, mk: R.fx.nh.mk });
      else if (leave.has(sh.id)) st.resolved.push({ place: p, how: 'Left out by hand' });
      else st.open.push(p);
      stages.push(st);
    }
    // Cloud points at breaklines (only with a cloud): one place per line; measure first — no one leaves
    // out ten thousand points one by one.
    if (R.cloud && !gone('cloud')) {
      const st = { id: 'near', title: 'Cloud points at breaklines', open: [], resolved: [], v: 12 };
      for (const l of all.filter((l) => ['breakline', 'formline'].includes(roleOf(l.id)))) {
        const nl = nearOf(l);
        if (!nl.length) continue;
        const lim = R.near[l.id] || 0;
        const left = nl.filter((q) => q.d > lim);
        const out = (d) => nl.filter((q) => q.d <= d).length;
        const p = { id: 'near:' + l.id, label: l.name, detail: compact(left.length * SCALE) + ' points', line: l.id, at: mid(l), nearN: left.length, opts: [
          { mk: 'near', label: `Leave out within ${num(V.nearD * 100)} cm`, hint: `${compact(out(V.nearD) * SCALE)} points`,
            mlabel: `Leave out cloud within ${num(V.nearD * 100)} cm of breaklines`, plan: true, rank: 0, why: 'Keeps every line', param: true,
            meff: (ps) => `Leaves out ${compact(ps.reduce((s, q) => s + q.nearN, 0) * SCALE)} of ${compact(D.cloudCount)} points`,
            apply: (r, ps) => { for (const q of ps) r.near[q.line] = V.nearD; } },
          rmOpt(l),
        ] };
        if (gone(l.id)) st.resolved.push({ place: p, how: 'Line removed' });
        else if (!left.length) st.resolved.push({ place: p, how: `Left out within ${num(lim * 100)} cm`, mk: 'near' });
        else st.open.push(p);
      }
      if (st.open.length + st.resolved.length) stages.push(st);
    }
    for (const s of stages) { s.total = s.open.length + s.resolved.length; s.done = s.resolved.length; }
    const open = stages.reduce((s, st) => s + st.open.length, 0);
    const c = { stages, open, measures: measuresOf(stages) };
    ccache = { key, c };
    return c;
  }
  const openPlace = (id) => check().stages.flatMap((s) => s.open).find((p) => p.id === id);
  const stageOfPlace = (id) => check().stages.find((s) => s.open.some((p) => p.id === id));

  // Every measure once, with the open places it resolves (across kinds).
  function measuresOf(stages) {
    const M = new Map();
    for (const st of stages)
      for (const p of st.open)
        for (const o of p.opts) {
          if (o.disabled) continue;
          let m = M.get(o.mk);
          if (!m) M.set(o.mk, (m = { mk: o.mk, label: o.mlabel, opt: o, covers: [], kinds: {}, plan: o.plan, rank: 0, why: o.why, tool: o.tool, param: o.param }));
          m.covers.push(p);
          m.kinds[st.id] = (m.kinds[st.id] || 0) + 1;
          m.rank += o.rank;
        }
    const out = [...M.values()];
    for (const m of out) {
      m.effect = m.opt.meff ? m.opt.meff(m.covers) : '';
      m.short = m.opt.short || m.effect;
      m.what = Object.entries(m.kinds).map(([k, n]) => nounN(k, n)).join(' · ');
      m.apply = (r) => { for (const p of m.covers) p.opts.find((q) => q.mk === m.mk).apply(r, [p]); };
    }
    // Measures that keep every source and role first (the ones the plan may suggest), then by reach.
    return out.sort((a, b) => b.plan - a.plan || b.covers.length - a.covers.length || a.rank - b.rank);
  }
  // Applied measures, from the recipe (what was resolved by which measure).
  function appliedMeasures() {
    const { stages } = check();
    const A = new Map();
    for (const st of stages) for (const r of st.resolved) if (r.mk) {
      const a = A.get(r.mk) || { mk: r.mk, how: r.how, n: 0, kinds: {} };
      a.n++; a.kinds[st.id] = (a.kinds[st.id] || 0) + 1;
      A.set(r.mk, a);
    }
    for (const id of R.removed) if (lineById[id]) A.set('rm:' + id, { mk: 'rm:' + id, how: 'Removed ' + lineById[id].name, n: 0, kinds: {} });
    return [...A.values()];
  }
  function unapply(r, mk) {
    for (const [k, f] of Object.entries(r.fx)) if (f.mk === mk) delete r.fx[k];
    if (mk === 'near') r.near = {};
    if (mk === 'close') r.closed = [];
    if (mk.startsWith('rm:')) r.removed = r.removed.filter((x) => x !== mk.slice(3));
  }

  // The plan: the fewest measures that resolve every open place they can (exact: every combination
  // up to the size of the first cover found, so the minimum is proven, not greedy), then the
  // smallest change (rank). Only measures that keep every source and every role may be suggested;
  // the others stay as alternatives in each step. Where the data gives no reason to prefer one
  // alternative (two lines, no scan), the step waits for the user instead of guessing.
  const ORDER = ['near', 'open', 'dup', 'nh', 'cross'];
  function plan() {
    const { stages, measures } = check();
    const target = stages.filter((s) => s.id !== 'roles').flatMap((s) => s.open);
    const cand = measures.filter((m) => m.plan);
    const reach = new Set(cand.flatMap((m) => m.covers.map((p) => p.id)));
    const goal = target.filter((p) => reach.has(p.id)).map((p) => p.id);
    const waits = target.filter((p) => !reach.has(p.id));
    const roles = stages.find((s) => s.id === 'roles').open.length;
    let best = [], bestCost = Infinity;
    if (goal.length) {
      for (let k = 1; k <= cand.length && !best.length; k++) {
        const pick = (start, chosen) => {
          if (chosen.length === k) {
            const cov = new Set(chosen.flatMap((m) => m.covers.map((p) => p.id)));
            if (goal.every((g) => cov.has(g))) {
              const cost = chosen.reduce((s, m) => s + m.rank, 0);
              if (cost < bestCost - 1e-9) { bestCost = cost; best = [chosen]; }
              else if (Math.abs(cost - bestCost) < 1e-9) best.push(chosen);
            }
            return;
          }
          for (let i = start; i < cand.length; i++) pick(i + 1, [...chosen, cand[i]]);
        };
        pick(0, []);
      }
    }
    const chosen = best[0] || [];
    const kindOf = (m) => ORDER.findIndex((k) => m.kinds[k]);
    const steps = chosen.slice().sort((a, b) => kindOf(a) - kindOf(b)).map((m) => {
      const key = m.covers.map((p) => p.id).sort().join('|');
      const ids = new Set(m.covers.map((p) => p.id));
      const alts = measures.filter((x) => !x.tool && m.covers.every((p) => x.covers.some((q) => q.id === p.id)));
      // Ties: another suggestable measure, equally good, covering the same places.
      const tie = alts.some((x) => x !== m && x.plan && Math.abs(x.rank - m.rank) < 1e-9 && x.covers.length === m.covers.length);
      const picked = V.pick[key] && alts.find((x) => x.mk === V.pick[key]);
      return { key, m: picked || (tie ? null : m), alts, ids, n: m.covers.length, why: picked ? 'Your choice' : tie ? 'the data favours none' : m.why };
    });
    return { steps, roles, waits, n: steps.reduce((s, x) => s + x.n, 0), total: target.length };
  }
  function applyMeasures(ms) {
    U.undo.push(JSON.stringify(R)); U.redo = [];
    R = JSON.parse(JSON.stringify(R));
    const before = openOrder();
    for (const m of ms) m.apply(R);
    afterChange(before);
  }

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
      // S10, the rule that resolves nothing (outside points never reach the surface): a setting of the
      // cloud. The other rule (near breaklines) resolves issues and is a measure on the right.
      if (g.key === 'cloud') h += `<div class="sub" data-v="5">${inlineCheck('Leave out outside outline', R.outside, 'outside')}</div>`;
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

  // ---- Check column -----------------------------------------------------------------------------------
  // Head: what is open, the way through it (F8), progress (one segment per place, JetBrains' error
  // stripe). Then the plan (fewest measures, each step with its alternatives). Then the same work two
  // ways: by issue (Problems panel) or by measure (ESLint rules, JetBrains „fix all of this kind“).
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
  const measureByMk = (mk) => check().measures.find((m) => m.mk === mk);
  function renderIssues() {
    const { stages, open, measures } = check();
    const first = stages.find((s) => s.open.length)?.id;
    const segs = [];
    for (const st of stages) {
      for (let i = 0; i < st.done; i++) segs.push({ cls: 'done' });
      for (const p of st.open) segs.push({ cls: V.focus === p.id ? 'focus' : V.lit.includes(p.id) ? 'lit' : '', id: p.id });
    }
    const total = segs.length, doneN = segs.filter((s) => s.cls === 'done').length;
    let h = `<div class="chk"><div class="chk-head"><h3 class="vout" data-v="1">Check</h3>${
      open ? `<span class="chk-n"><b>${open}</b> open · ${doneN} of ${total} resolved</span>` : `<span class="chk-ok">${I.check}All ${total} resolved</span>`
    }<span class="tools"><button class="tool" data-a="prev" data-tip="Previous · Shift+F8" ${open ? '' : 'disabled'}>${I.up}</button><button class="tool" data-a="next" data-tip="Next · F8" ${open ? '' : 'disabled'}>${I.down}</button></span></div>
      <div class="chk-bar${total > 48 ? ' cont' : ''}">${
      total > 48 ? `<i style="width:${(100 * doneN) / total}%"></i>` : segs.map((s) => `<i class="${s.cls}"${s.id ? ` data-a="place" data-id="${esc(s.id)}"` : ''}></i>`).join('')
    }</div></div>`;
    h += '<div class="chk-list">';
    // The plan
    const P = plan();
    if (P.steps.length || P.roles || P.waits.length) {
      const ready = P.steps.filter((s) => s.m);
      h += `<div class="pl-box${V.plan ? ' open' : ''}" data-v="4"><div class="pl-head"><button class="twisty${V.plan ? ' open' : ''}" data-a="plan" aria-label="Show steps">${I.chev}</button>
        <span class="pl-t" data-a="plan">${P.steps.length ? `<b>Plan</b> <span class="quiet">· ${P.steps.length} ${P.steps.length === 1 ? 'step resolves' : 'steps resolve'} ${P.n} of ${P.total}</span>` : '<b>Plan</b>'}</span>
        ${P.steps.length ? `<span class="btnwrap" ${ready.length < P.steps.length ? `data-tip="${P.steps.length - ready.length} waits for your choice"` : ''}><button class="btn small" data-a="applyplan" ${ready.length ? '' : 'disabled'}>${ready.length < P.steps.length ? `Apply ${ready.length} of ${P.steps.length}` : 'Apply'}</button></span>` : ''}</div>`;
      if (V.plan) {
        P.steps.forEach((s, i) => {
          h += `<div class="pl-step${s.m ? '' : ' wait'}" data-a="step-lit" data-i="${i}"><span class="no">${i + 1}</span>
            <button class="pl-pick${V.menu && V.menu.step === i ? ' exp' : ''}" data-a="step-menu" data-i="${i}" aria-haspopup="menu"><span class="sname">${s.m ? esc(s.m.label) : 'Choose · ' + esc(s.alts[0].what)}</span>${I.more}</button>
            <span class="sc">${s.n}</span></div>`;
          h += `<div class="pl-why">${esc(s.m ? s.m.effect : s.alts.length + ' ways')}${s.why ? ` · <span class="${s.m ? '' : 'warn'}">${esc(s.why)}</span>` : ''}</div>`;
        });
        if (P.roles) h += `<div class="pl-note">${nounN('roles', P.roles)} without role first — the plan follows your roles</div>`;
        if (P.waits.length) h += `<div class="pl-note">${P.waits.length} ${P.waits.length === 1 ? 'place needs' : 'places need'} your answer (${esc([...new Set(P.waits.map((p) => stageOfPlace(p.id).title))].join(', '))})</div>`;
      }
      h += '</div>';
    }
    // By issue | By measure
    const applied = appliedMeasures();
    h += `<div class="seg wide" data-v="13"><button class="${V.view === 'issues' ? 'on' : ''}" data-a="view" data-val="issues">Issues <span class="sn">${open}</span></button><button class="${V.view === 'measures' ? 'on' : ''}" data-a="view" data-val="measures">Measures <span class="sn">${measures.filter((m) => !m.tool).length}</span></button></div>`;
    if (V.view === 'issues') {
      for (const st of stages) {
        const op = stageOpen(st, first);
        const done = st.done >= st.total;
        h += `<div class="stg${done ? ' is-done' : ''}"${st.v ? ` data-v="${st.v}"` : ''}><button class="stg-row${op ? ' open' : ''}" data-a="stage" data-id="${st.id}">${I.chev}<span class="stg-t">${esc(st.title)}</span><span class="stg-n">${st.done}/${st.total}</span>${ring(st.done, st.total)}</button>`;
        if (op) {
          h += `<div class="stg-body"${st.id === 'roles' ? ' data-v="3"' : ''}>`;
          const list = V.more.has(st.id) ? st.open : st.open.slice(0, 7);
          for (const p of list) {
            const f = V.focus === p.id;
            h += `<button class="plc${f ? ' focus' : ''}${V.lit.includes(p.id) ? ' lit' : ''}" data-a="place" data-id="${esc(p.id)}"><span class="pl">${esc(p.label)}</span><span class="pd">${esc(p.detail || '')}</span></button>`;
            if (f && st.id !== 'roles') h += card(st, p);
          }
          if (st.open.length > 7 && !V.more.has(st.id)) h += `<button class="plc" data-a="more" data-id="${st.id}"><span class="pl quiet">${st.open.length - 7} more</span></button>`;
          for (const r of st.resolved)
            h += `<div class="res"><span class="pl">${esc(r.place.label)}</span><span class="pd">${esc(r.how)}</span><span class="ok">${I.check}</span>${r.mk ? `<button class="tool" data-a="unapply" data-mk="${esc(r.mk)}" data-tip="Undo ${esc(r.how)}">${I.undo}</button>` : ''}</div>`;
          h += '</div>';
        }
        h += '</div>';
      }
    } else {
      h += '<div class="ms-list">';
      for (const m of measures.filter((m) => !m.tool)) {
        h += `<div class="ms${V.lit.join() === m.covers.map((p) => p.id).join() ? ' lit' : ''}" data-a="ms-lit" data-mk="${esc(m.mk)}"><div class="ms-main"><span class="ms-l">${esc(m.label)}</span><span class="ms-e">${esc(m.what)} · ${esc(m.effect)}</span></div>
          ${m.param ? `<label class="num ms-num" data-stop="1"><input data-a="neard" value="${num(V.nearD * 100)}" inputmode="decimal"><span class="unit">cm</span></label>` : '<span></span>'}
          <button class="btn small" data-a="ms-apply" data-mk="${esc(m.mk)}">Apply</button></div>`;
      }
      if (applied.length) {
        h += `<div class="ms-sep">Applied</div>`;
        for (const a of applied)
          h += `<div class="res"><span class="pl">${esc(a.how)}</span><span class="pd">${a.n ? esc(Object.entries(a.kinds).map(([k, n]) => nounN(k, n)).join(' · ')) : ''}</span><span class="ok">${I.check}</span><button class="tool" data-a="unapply" data-mk="${esc(a.mk)}" data-tip="Undo">${I.undo}</button></div>`;
      }
      if (!measures.length && !applied.length) h += '<div class="empty">Nothing to resolve</div>';
      h += '</div>';
    }
    h += '</div>';
    keepScroll(parts.issues, h);
    return open;
  }
  // The place in focus: its numbers, for a crossing the profile of both lines, then every option. A
  // row resolves this place; „All n“ at its end resolves every open place the same measure reaches.
  function card(st, p) {
    let h = `<div class="card" data-v="2">`;
    if (p.facts) {
      h += '<div class="facts">' + p.facts.map(([n, v]) => `<span>${esc(n)}</span><span class="mono">${v}</span>`).join('');
      h += `<span class="quiet">Δz</span><span class="mono quiet">${p.detail.replace('Δz ', '')}</span></div>`;
    }
    if (st.id === 'cross') h += profile(p, V.preview);
    h += '<div class="opts">';
    const steps = plan().steps;
    let grp = null;
    for (const o of p.opts) {
      if (o.grp && o.grp !== grp) { grp = o.grp; h += `<div class="ogrp">${esc(grp)}</div>`; }
      const m = measureByMk(o.mk);
      const n = m ? m.covers.length : 1;
      const sug = steps.find((s) => s.m && s.m.mk === o.mk && s.ids.has(p.id));
      h += `<div class="orow"><button class="opt${sug ? ' insug' : ''}" data-a="opt" data-id="${esc(p.id)}" data-mk="${esc(o.mk)}" ${o.disabled ? 'disabled' : ''}${o.v ? ` data-v="${o.v}"` : ''}><span class="ol">${esc(o.label)}${sug ? '<i class="sug">Plan</i>' : ''}</span>${o.disabled || o.hint ? `<span class="hint">${o.disabled ? esc(o.disabled) : esc(o.hint)}</span>` : ''}</button>${
        n > 1 && !o.disabled && !o.tool ? `<button class="allbtn" data-a="opt-all" data-id="${esc(p.id)}" data-mk="${esc(o.mk)}" data-tip="${esc(m.what)}">All ${n}</button>` : '<span></span>'
      }</div>`;
    }
    h += '</div>';
    return h + '</div>';
  }
  // Profile of both lines through the crossing, distance from it along each line; an option under the
  // pointer is drawn into it.
  function profile(p, mk) {
    const W = 300, H = 92, [A, B] = p.pair;
    const L = Math.max(...p.seg[A].d, ...p.seg[B].d) * 1.08;
    const res = {};
    for (const id of [A, B]) {
      const s = p.seg[id];
      res[id] = { pts: [[-s.d[0], s.z[0]], [0, p.z[id]], [s.d[1], s.z[1]]], dash: false, hide: false };
    }
    if (mk && mk.startsWith('from:')) { const L2 = mk.slice(5), O = L2 === A ? B : A; res[O].pts[1] = [0, p.z[L2]]; res[O].moved = true; }
    if (mk === 'mid') for (const id of [A, B]) { res[id].pts[1] = [0, p.at[2]]; res[id].moved = true; }
    if (mk && mk.startsWith('brk:')) res[mk.slice(4)].dash = true;
    if (mk && mk.startsWith('rm:') && res[mk.slice(3)]) res[mk.slice(3)].hide = true;
    const zs = [A, B].flatMap((id) => [...p.seg[id].z, p.z[id]]);
    let z0 = Math.min(...zs), z1 = Math.max(...zs);
    const pad = Math.max(0.01, (z1 - z0) * 0.15); z0 -= pad; z1 += pad;
    const X = (d) => 8 + ((d + L) / (2 * L)) * (W - 16), Y = (z) => H - 8 - ((z - z0) / (z1 - z0)) * (H - 16);
    const path = (pts) => 'M' + pts.map(([d, z]) => `${X(d).toFixed(1)} ${Y(z).toFixed(1)}`).join('L');
    let s = `<svg class="prof" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="${X(0)}" y1="4" x2="${X(0)}" y2="${H - 4}" class="pf-x"/>`;
    [A, B].forEach((id, k) => {
      const r = res[id], orig = [[-p.seg[id].d[0], p.seg[id].z[0]], [0, p.z[id]], [p.seg[id].d[1], p.seg[id].z[1]]];
      const cls = k ? 'pf-b' : 'pf-a';
      if (r.moved || r.dash || r.hide) s += `<path d="${path(orig)}" class="${cls} ghost"/>`;
      if (!r.hide) s += `<path d="${path(r.pts)}" class="${cls}${r.moved ? ' moved' : ''}${r.dash ? ' gap' : ''}"/>`;
      s += `<circle cx="${X(0)}" cy="${Y(r.pts[1][1])}" r="2.5" class="${r.moved ? 'pf-dot moved' : 'pf-dot'}"/>`;
      s += `<text x="${X(-p.seg[id].d[0]) + 2}" y="${Y(p.seg[id].z[0]) + (k ? 12 : -5)}" class="pf-t">${esc(p.names[id])}</text>`;
    });
    // Heights at the crossing: each distinct one once (a shared point is one label), what moved in yellow.
    const lab = [];
    for (const id of [A, B]) if (!res[id].hide) {
      const zz = res[id].pts[1][1];
      const same = lab.find((q) => Math.abs(q.z - zz) < 1e-6);
      if (same) same.moved = same.moved || res[id].moved; else lab.push({ z: zz, moved: !!res[id].moved });
    }
    lab.sort((a, b) => b.z - a.z).forEach((q, i) => {
      s += `<text x="${X(0) + 6}" y="${Y(q.z) + (lab.length > 1 ? (i ? 11 : -4) : -4)}" class="pf-z${q.moved ? ' moved' : ''}">${num(q.z, 3)}</text>`;
    });
    return s + '</svg>';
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
      // Cloud points at breaklines: red while open, faint once left out (by the rule or the line removed).
      const bad = new Map(), outN = new Set();
      for (const l of D.lines.filter(inSet)) {
        if (!['breakline', 'formline'].includes(roleOf(l.id))) continue;
        const lim = gone(l.id) ? -1 : R.near[l.id] || 0;
        for (const q of nearOf(l)) { if (!gone(l.id) && q.d > lim) bad.set(q.i, l.id); else if (q.d <= lim) outN.add(q.i); }
      }
      let d = '', dOut = '', dBad = '', dLit = '';
      D.cloud.forEach(([x, y, z], i) => {
        const [sx, sy] = P(x, y, z);
        if (bad.has(i)) { if (V.lit.includes('near:' + bad.get(i)) || V.focus === 'near:' + bad.get(i)) dLit += dot(sx, sy); else dBad += dot(sx, sy); }
        else if (outN.has(i) || (R.outside && g.outline && !inside(g.outline, x, y))) dOut += dot(sx, sy);
        else d += dot(sx, sy);
      });
      out.push(`<path d="${d}" stroke="var(--ui-fg-tertiary)" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round" ${NS}/>`);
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
        if (st.id === 'roles' || st.id === 'near') continue;
        const [sx, sy] = P(p.at[0], p.at[1], p.at[2]);
        const f = V.focus === p.id, lit = V.lit.includes(p.id);
        if (lit && !f) out.push(`<path d="${dot(sx, sy)}" stroke="var(--preselect)" stroke-opacity=".55" stroke-width="24" stroke-linecap="round" ${NS}/>`);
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
    if (V.menu && V.menu.step !== undefined) {
      // A plan step's alternatives: every measure that resolves at least the same places; the ones that
      // keep all sources and roles first, the ones that cut or remove after the line.
      const s = plan().steps[V.menu.step];
      const anchor = parts.issues.querySelector(`.pl-pick[data-i="${V.menu.step}"]`);
      if (!s || !anchor) V.menu = null;
      else {
        const wr = win.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), sc = scale;
        const top = (ar.bottom - wr.top) / sc + 4, left = (ar.left - wr.left) / sc;
        const row = (m) => `<button class="mi" data-a="alt" data-mk="${esc(m.mk)}"><span class="ml">${esc(m.opt.alabel || m.label)}</span><span class="why">${esc(m.short)}</span></button>`;
        const keep = s.alts.filter((m) => m.plan), cut = s.alts.filter((m) => !m.plan);
        h += `<div class="menu noicon" role="menu" style="top:${top}px;left:${left}px;min-width:${ar.width / sc}px">${keep.map(row).join('')}${keep.length && cut.length ? '<hr>' : ''}${cut.map(row).join('')}</div>`;
      }
    } else if (V.menu) {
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
    const mn = parts.over.querySelector('.menu');
    if (mn) {
      const over = mn.offsetLeft + mn.offsetWidth - (win.clientWidth - 8);
      if (over > 0) mn.style.left = mn.offsetLeft - over + 'px';
    }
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
      case 'unapply': return change((r) => unapply(r, ds.mk));
      case 'outside': return change((r) => { r.outside = !r.outside; });
      case 'view': V.view = ds.val; V.lit = []; return render();
      case 'ms-lit': case 'step-lit': return;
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
      case 'opt':
      case 'opt-all': {
        const st = stageOfPlace(ds.id), p = st && st.open.find((q) => q.id === ds.id);
        const o = p && p.opts.find((q) => q.mk === ds.mk);
        if (!o || o.tool) return;
        const ps = a === 'opt-all' ? measureByMk(ds.mk).covers : [p];
        return change((r) => { for (const q of ps) q.opts.find((x) => x.mk === ds.mk).apply(r, [q]); });
      }
      case 'ms-apply': { const m = measureByMk(ds.mk); return m && applyMeasures([m]); }
      case 'applyplan': return applyMeasures(plan().steps.filter((s) => s.m).map((s) => s.m));
      case 'step-menu': {
        ev.stopPropagation();
        V.menu = V.menu && V.menu.step === +ds.i ? null : { step: +ds.i, key: null };
        renderIssues();
        return renderOver();
      }
      case 'alt': {
        const s = plan().steps[V.menu.step];
        V.pick[s.key] = ds.mk;
        V.menu = null;
        renderOver();
        return renderIssues();
      }
    }
  }
  win.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (V.menu && !ev.target.closest('.menu') && !(el && ['role', 'step-menu'].includes(el.dataset.a))) { V.menu = null; renderSide(); renderIssues(); renderOver(); if (!el) return; }
    if (!el || el.disabled) return;
    if (['rename-start', 'maxedge', 'neard', 'slider'].includes(el.dataset.a)) return;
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
    if (a === 'neard' && v > 0) { V.nearD = Math.min(0.5, v / 100); ccache.key = null; renderIssues(); }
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
  // Pointer over an option draws it into the profile; over a plan step or a measure lights the places
  // it resolves, in the list, the progress bar and the view (preselection).
  parts.issues.addEventListener('mouseover', (ev) => {
    const o = ev.target.closest('.opt, .allbtn');
    const mk = o ? o.dataset.mk : null;
    if (mk !== V.preview) {
      V.preview = mk;
      const pr = parts.issues.querySelector('svg.prof'), p = V.focus && openPlace(V.focus);
      if (pr && p && p.pair) pr.outerHTML = profile(p, mk);
    }
    const st = ev.target.closest('[data-a="step-lit"]'), ms = ev.target.closest('[data-a="ms-lit"]');
    let lit = [];
    if (st) { const s = plan().steps[+st.dataset.i]; lit = s ? [...s.ids] : []; }
    else if (ms) { const m = measureByMk(ms.dataset.mk); lit = m ? m.covers.map((p) => p.id) : []; }
    else if (o && ev.target.closest('.allbtn')) { const m = measureByMk(mk); lit = m ? m.covers.map((p) => p.id) : []; }
    if (lit.join() !== V.lit.join()) {
      V.lit = lit;
      renderView();
      parts.issues.querySelectorAll('.chk-bar i[data-id], .plc[data-id]').forEach((e) => e.classList.toggle('lit', lit.includes(e.dataset.id)));
    }
  });
  parts.issues.addEventListener('mouseleave', () => {
    if (V.lit.length) { V.lit = []; renderView(); parts.issues.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit')); }
    if (V.preview) { V.preview = null; const pr = parts.issues.querySelector('svg.prof'), p = V.focus && openPlace(V.focus); if (pr && p) pr.outerHTML = profile(p, null); }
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
    } else if (/^[1-5]$/.test(ev.key) && !ctrl && ((V.menu && V.menu.ids) || V.sel.length)) {
      const ids = V.menu && V.menu.ids ? V.menu.ids : V.sel;
      V.menu = null;
      setRoles(ids, ROLES[+ev.key - 1]);
    } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && ((V.menu && V.menu.ids) || V.sel.length)) {
      const ids = V.menu && V.menu.ids ? V.menu.ids : V.sel;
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
    Object.assign(V, { focus: null, sel: [], menu: null, closing: false, done: null, aside: false, tool: null, cropDraft: [], editing: false, scn: name, renaming: false, plan: true, hover: [], lit: [], preview: null, view: 'issues', pick: {}, nearD: 0.1 });
    V.open = new Set(); V.stage = {}; V.more = new Set();
    V.vb = { plan: null, '3d': null };
    V.mode = 'plan';
    if (name === 'half') { R.roles = { BO1: 'breakline', BO2: 'breakline', RI1: 'breakline', RI2: 'breakline', GR: 'boundary' }; }
    else if (name !== 'start') { R.roles = { ...ROLES_SET }; R.removed = ['ZA']; }
    if (name === 'cloud') R.cloud = true;
    if (name === 'measures') V.view = 'measures';
    if (name === 'ready' || name === 'edit') {
      for (const s of plan().steps) if (!s.m) V.pick[s.key] = 'from:RI2';
      for (const s of plan().steps) s.m && s.m.apply(R);
      ccache.key = null;
    }
    if (name === 'edit') { V.editing = true; R.name = 'Hauptstraße Bestand'; }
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
