// Beispieldaten: erfundenes Straßenaufmaß (keine Kundendaten). Lokale Koordinaten in m, Höhen in m.
// Straße in x-Richtung, Achse y = 20, Fahrbahn 6 m, Bordstein 0.30 m, Gehweg 2.50 m, Vorgärten.
// Südseite: Grundstückszufahrt mit abgesenktem Bord bei x 38–44 – dort kreuzt die Bordsteinlinie
// die Rinne zweimal ohne gemeinsamen Messpunkt (Problem „Crossing breaklines").
(function () {
  function rng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const R = rng(11);
  const zc = (x) => 102.8 - 0.012 * x;
  const gut = (x) => zc(x) - 0.075;
  function terrain(x, y) {
    const d = Math.abs(y - 20);
    const g = gut(x);
    if (d <= 3) return zc(x) - 0.025 * d;
    if (d <= 3.3) return g + (0.12 * (d - 3)) / 0.3;
    const kt = g + 0.12;
    if (d <= 5.8) return kt + 0.02 * (d - 3.3);
    return kt + 0.05 + 0.018 * (d - 5.8) + 0.08 * Math.sin(x / 9 + y / 5) + 0.05 * Math.cos(x / 4.3);
  }
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const noise = () => (R() - 0.5) * 0.008;

  const points = [];
  let no = 1001;
  const clock = (i) => {
    const m = 8 * 60 + 5 + i * 2;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  function addP(x, y, z, code) {
    const p = { id: 'p' + no, no: String(no), x: r3(x), y: r3(y), z: z == null ? null : r3(z + noise()), code, time: clock(points.length) };
    no++;
    points.push(p);
    return p;
  }

  const lines = [];
  function line(id, name, group, pts, opts = {}) {
    lines.push({ id, name, group, pts, closed: !!opts.closed, heightless: !!opts.heightless });
  }

  const xs = [];
  for (let x = 4; x <= 82; x += 6) xs.push(x);
  xs.push(86);
  for (const side of [
    { s: 1, n: '1' },
    { s: -1, n: '2' },
  ]) {
    const gy = 20 + side.s * 3;
    const ky = 20 + side.s * 3.3;
    const by = 20 + side.s * 5.8;
    const G = [];
    const K = [];
    const B = [];
    for (const x of xs) G.push(addP(x, gy, terrain(x, gy), 'Rinne'));
    let kx = xs;
    if (side.s === -1) kx = [4, 10, 16, 22, 28, 34, 38, 39.2, 42.8, 44, 50, 56, 62, 68, 74, 80, 86];
    for (const x of kx) {
      if (x === 39.2 || x === 42.8) K.push(addP(x, 17.25, gut(x) + 0.03, 'Bordstein oben'));
      else K.push(addP(x, ky, terrain(x, ky), 'Bordstein oben'));
    }
    for (const x of xs) B.push(addP(x, by, terrain(x, by), 'Gehweg hinten'));
    const xyz = (p) => [p.x, p.y, p.z];
    line('BO' + side.n, 'Bordstein oben ' + side.n, 'Bordstein oben', K.map(xyz));
    line('RI' + side.n, 'Rinne ' + side.n, 'Rinne', G.map(xyz));
    line('GH' + side.n, 'Gehweg hinten ' + side.n, 'Gehweg hinten', B.map(xyz));
  }
  for (let x = 7; x <= 85; x += 8) addP(x, 20 + (R() - 0.5) * 0.2, terrain(x, 20), 'Fahrbahn');

  const inBuilding = (x, y) => x > 8 && x < 22 && y > 3.3 && y < 11.7;
  const garden = [];
  while (garden.length < 64) {
    const x = 3 + R() * 84;
    const y = R() < 0.5 ? 3 + R() * 10.6 : 26.4 + R() * 11;
    if (inBuilding(x, y)) continue;
    garden.push(addP(x, y, terrain(x, y), 'Gelände'));
  }
  // Same position, other height: measured again from another station.
  const first = garden[9];
  const again = addP(first.x + 0.012, first.y - 0.008, first.z + 0.033 - noise(), 'Gelände');
  again.time = '11:40';
  first.time = '09:12';
  // A manhole cover measured without height.
  const shaft = { id: 'p2210', no: '2210', x: 61.3, y: 18.4, z: null, code: 'Schacht', time: '10:02' };
  points.push(shaft);

  const bnd = [
    [2, 2.5],
    [46, 2],
    [88, 2.6],
    [88.4, 20],
    [88, 37.6],
    [45, 38],
    [2.4, 37.5],
    [2, 20],
  ].map(([x, y]) => [x, y, r3(terrain(x, y))]);
  line('GR', 'Grenze Aufmaß', 'Grenze Aufmaß', bnd, { closed: true });
  line(
    'GEB',
    'Gebäude 12',
    'Gebäude',
    [
      [9, 4, null],
      [21, 4, null],
      [21, 11, null],
      [9, 11, null],
    ],
    { closed: true, heightless: true },
  );
  line(
    'ZA',
    'Zaun 1',
    'Zaun',
    [
      [26, 12.4, null],
      [55, 12.4, null],
      [84, 12.6, null],
    ],
    { heightless: true },
  );

  // A cloud, sampled for the view (the real one has 1.24 M points).
  const C = rng(5);
  const cloud = [];
  while (cloud.length < 3600) {
    const x = C() * 90;
    const y = C() * 40;
    if (inBuilding(x, y)) continue;
    cloud.push([x, y, terrain(x, y) + (C() - 0.5) * 0.02]);
  }

  for (const l of lines) l.inSel = true;

  // The rest of the plan: visible in the project, not in the selection (shown faint as context).
  const ctx = (id, name, group, pts, closed) => {
    const hl = pts[0].length < 3 || pts[0][2] == null;
    lines.push({ id, name, group, pts: pts.map((q) => [q[0], q[1], q[2] ?? null]), closed: !!closed, heightless: hl, inSel: false });
  };
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  ctx('FG1', 'Flurstücksgrenze 1', 'Flurstücksgrenze', [[24, 14.2], [24.4, 0]]);
  ctx('FG2', 'Flurstücksgrenze 2', 'Flurstücksgrenze', [[48, 14.2], [47.6, 0]]);
  ctx('FG3', 'Flurstücksgrenze 3', 'Flurstücksgrenze', [[70, 14.2], [70.5, 0]]);
  ctx('FG4', 'Flurstücksgrenze 4', 'Flurstücksgrenze', [[21, 25.8], [21, 40]]);
  ctx('FG5', 'Flurstücksgrenze 5', 'Flurstücksgrenze', [[42, 25.8], [42.3, 40]]);
  ctx('FG6', 'Flurstücksgrenze 6', 'Flurstücksgrenze', [[64, 25.8], [63.6, 40]]);
  ctx('GEB1', 'Gebäude 1', 'Gebäude', box(6, 30, 16, 37), true);
  ctx('GEB3', 'Gebäude 3', 'Gebäude', box(26, 29.5, 37, 36.5), true);
  ctx('GEB5', 'Gebäude 5', 'Gebäude', box(47, 30, 58, 37.5), true);
  ctx('GEB7', 'Gebäude 7', 'Gebäude', box(69, 29.5, 80, 36), true);
  ctx('GEB14', 'Gebäude 14', 'Gebäude', box(53, 4, 64, 9.5), true);
  ctx('KAN', 'Kanal 1', 'Kanal', [[0, 19.2], [20.5, 19.2], [61.3, 18.4], [90, 18.6]]);
  ctx('ZA2', 'Zaun 2', 'Zaun', [[4, 27.4], [86, 27.6]]);
  // A breakline the selection missed: the top of a garden embankment.
  ctx('BOE', 'Böschung oben 1', 'Böschung oben', [30, 34, 38, 46, 54, 62].map((x, i) => [x, 32.6 + (i % 2) * 0.4, r3(terrain(x, 32.8) + 0.35)]));
  const marks = [
    { kind: 'shaft', name: 'Schacht 2201', at: [20.5, 19.2] },
    { kind: 'shaft', name: 'Schacht 2210', at: [61.3, 18.4] },
    { kind: 'text', name: 'Hauptstraße', at: [30, 20.6] },
    { kind: 'text', name: '12', at: [15, 7.2] },
    { kind: 'text', name: '14', at: [58.5, 6.4] },
  ];
  const T = rng(3);
  for (let i = 0; i < 14; i++) {
    const x = 4 + T() * 82;
    const y = T() < 0.5 ? 10.5 + T() * 2.5 : 38 - T() * 1.5;
    marks.push({ kind: 'tree', name: 'Baum', at: [x, y], r: 1 + T() * 1.2 });
  }

  window.DATA = { points, lines, marks, cloud, terrain, dup: [first.id, again.id], shaft: shaft.id, cloudCount: 1243518 };
})();
