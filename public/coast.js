/* The coast: a second look for any drawn map. city.js makes a city out of a map, this makes a painted seaside road and an old dam out of one. Drawing only, no rules.

   The map (maps.js, /editor) says where you can walk. The art comes from here and is worked out from that, so moving a wall or a lane needs no work on the art:
     art: 'coast'                 in a drawn map turns this on
     { k: 'zone', type: 'dam' }   a shape in a drawn map that says what the place is made of. Nobody notices it in the rules. Kinds: see ZONES

   A wall gets its look from the zone it stands in and from its own width (kindOf):
     thin        a concrete barrier like beside a highway, solid from the foot to the top
     in the dam  a concrete block with a curved foot
     by the road a low sea wall with earth, bushes and rocks on it
     anywhere else  a ridge of boulders
   Walls that touch the edge of the map are no walls in here but what lies outside: sea on the right of the way from the first base to the second, the dam and a town on the left.

   Two rules keep the champions in sight, so nothing ever has to fade:
     1. no wall is taller than LOW
     2. anything else may only be as tall as the empty space behind it allows (roof): tall things only stand where no street is behind them

   The street is one big picture, painted here with the 2D canvas. gfx.js lays it on the ground through a picture of brush strokes (Coast.brush), which also covers every wall. */
(root => {
const LOW = 92; // the tallest wall between two streets. A champion is about 130 tall
const SEA = -95; // how deep the water lies
const MORE = 1500; // how far the picture goes on around the map
const SUN = [-.56, -.4, .73];
const ZONES = { // what each kind of place is painted with: floor, darker, lighter, the drift at its walls
  dam: { floor: '#b9bba8', dark: '#98a79d', light: '#d0cfba', dirt: '#a8713f' },
  road: { floor: '#85817a', dark: '#716f6c', light: '#97928a', dirt: '#8d6b48' },
  rocks: { floor: '#bda67c', dark: '#a48c65', light: '#cdb98f', dirt: '#87904c' },
  base: { floor: '#b3a891', dark: '#9c927f', light: '#c6bca4', dirt: '#8d6b48' }
};
const T = { conc: '#cfc9b6', concDark: '#9aa39c', rock: '#ab9370', rock2: '#958a7b', earth: '#8f7c55', green: '#7f8f45', green2: '#a0a04c', orange: '#dd7f35', rust: '#b25f35', teal: '#4f9d8c', cream: '#e6ddc6', ink: '#3a4048' };

const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const css = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255)).join()},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (c, k) => c.map(v => v * k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const on = (M, k) => (M[k] || []).map(q => q.map(v => [v.x, v.y]));

/* light on a side that looks along n: warm in the sun, cool and blue away from it */
const lit = (c, n) => {
  const k = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
  const s = soft((k + .25) / .95);
  return [c[0] * (.5 + .58 * s), c[1] * (.56 + .47 * s), c[2] * (.72 + .22 * s)];
};

/* an outline with a corner at least every step units, and for each corner the way into the shape (anticlockwise outlines) */
function ring(p, step) {
  const q = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const n = Math.max(1, Math.round(len(a, b) / step));
    for (let k = 0; k < n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  const way = (a, b) => { const l = len(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return q.map((v, i) => {
    const a = way(q[(i - 1 + q.length) % q.length], v), b = way(v, q[(i + 1) % q.length]);
    const n = norm([a[0] + b[0], a[1] + b[1]]);
    return { p: v, n, k: Math.min(1.35, 1 / Math.max(.4, n[0] * b[0] + n[1] * b[1])) };
  });
}

/* ---------- everything both the shapes and the picture need to know about a map ---------- */
function read(M, opts, tools) {
  const { clip, grow, blocksOf, anyOf, clean, area } = root.City.tools;
  const ground = on(M, 'ground').map(p => clean(p, 3));
  const blocks = blocksOf(on(M, 'walls'));
  const edgeD = (ps, x, y) => {
    let d = 1e9;
    for (const p of ps) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[j], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1];
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    return d;
  };
  const rim = blocks.filter(b => b.outer.some(v => edgeD(ground, ...v) < 30));
  const islands = blocks.filter(b => !rim.includes(b));
  /* what is left of the ground without the walls at its edge. Cut a little smaller and back, so no slivers stay */
  const cut = rim.length ? clip('not', ground, rim.flatMap(b => b.paths)) : ground;
  const open = grow(grow(cut, -20), 20).sort((a, b) => area(b) - area(a)).filter(p => area(p) > 9e4).map(p => clean(p, 4));
  const nx = [0, 1].map(t => M.towers.find(q => q.kind === 'nexus' && q.team === t) || { x: t * 2 - 1, y: t * 2 - 1 });
  const along = norm([nx[1].x - nx[0].x, nx[1].y - nx[0].y]);
  const mid = [(nx[0].x + nx[1].x) / 2, (nx[0].y + nx[1].y) / 2];
  const left = (x, y) => (x - mid[0]) * -along[1] + (y - mid[1]) * along[0]; // over 0 on the land side
  const zones = (M.zones || []).map(z => ({ type: ZONES[z.type] ? z.type : 'rocks', p: z.pts.map(v => [v.x, v.y]) })).map(z => ({ ...z, on: anyOf([z.p]) }));
  const bases = on(M, 'bases');
  const inBase = anyOf(bases);
  const zoneAt = (x, y) => {
    if (inBase(x, y)) return 'base';
    for (let i = zones.length - 1; i >= 0; i--) if (zones[i].on(x, y)) return zones[i].type;
    return 'rocks';
  };
  const onOpen = anyOf(open);
  const inWall = anyOf(islands.map(b => b.outer));
  const walk = (x, y) => onOpen(x, y) && !inWall(x, y);
  /* how tall something at this place may be: the camera looks from -y, so it covers about two thirds of its height of whatever lies behind it */
  const roof = (x, y, most = 1400) => {
    for (let d = 30; d < most; d += 45) if (walk(x, y + d)) return 48 + d * 1.15;
    return 3000;
  };
  const lanes = M.paths.map(l => {
    const pts = l.pts.map(v => [v.x, v.y]), out = [];
    let run = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], d = len(a, b), n = Math.max(1, Math.round(d / 70));
      for (let k = 0; k < n; k++) out.push({ p: [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], s: run + (d * k) / n, h: (l.wide ? l.wide[i] + ((l.wide[i + 1] - l.wide[i]) * k) / n : l.w) / 2 });
      run += d;
    }
    return out.map((c, i) => { const a = out[Math.max(0, i - 1)].p, b = out[Math.min(out.length - 1, i + 1)].p; return { ...c, u: norm([b[0] - a[0], b[1] - a[1]]), z: zoneAt(...c.p) }; });
  });
  const wide = b => { let A = 0, L = 0; for (const p of b.paths) { A += area(p); p.forEach((v, i) => (L += len(v, p[(i + 1) % p.length]))); } return (2 * A) / (L || 1); };
  const kindOf = b => {
    if (wide(b) < 126) return 'thin';
    const votes = {};
    for (const v of ring(b.outer, 120)) { const z = zoneAt(v.p[0] - v.n[0] * 60, v.p[1] - v.n[1] * 60); votes[z] = (votes[z] || 0) + 1; }
    const z = Object.keys(votes).sort((a, c) => votes[c] - votes[a])[0];
    return z === 'dam' ? 'dam' : z === 'road' || z === 'base' ? 'road' : 'rocks';
  };
  return { M, ground, open, islands: islands.map(b => ({ ...b, kind: kindOf(b) })), along, left, zones, bases, zoneAt, onOpen, inWall, walk, roof, lanes, edgeD, seed: (opts && opts.seed) || 7 };
}

const boxOf = M => {
  const w = Math.max(M.box.x1 - M.box.x0, M.box.y1 - M.box.y0) + MORE * 2, x = (M.box.x0 + M.box.x1) / 2, y = (M.box.y0 + M.box.y1) / 2;
  return { x0: x - w / 2, y1: y + w / 2, w };
};

/* ---------- the shapes ---------- */
function shapes(W, { rng, tri }) {
  const { sheet, clip, grow, area } = root.City.tools;
  const r = rng(W.seed * 977 + 5), rand = (a, b) => a + (b - a) * r(), pick = l => l[Math.floor(r() * l.length) % l.length];
  const MG = () => sheet(c => c), G = { ground: MG(), solid: MG(), glow: MG(), pool: MG(), stone: MG(), sign: MG() };
  const B = boxOf(W.M), spot = v => [(v[0] - B.x0) / B.w, (B.y1 - v[1]) / B.w], WHITE = [1, 1, 1];
  /* a flat side: lit by where it looks, its picture spot is the place in the brush strokes */
  const face = (g, a, b, c, col, raw) => {
    let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    n = norm(n);
    if (n[2] < -.01) n = mul(n, -1);
    if (n[1] * .5 > n[2] * .83 + Math.abs(n[0]) * .5 + .02) return; // looks away from the camera, which never turns
    const t = Math.abs(n[2]) > .6 ? v => [v[0] / 620, v[1] / 620] : Math.abs(n[0]) > Math.abs(n[1]) ? v => [v[1] / 620, v[2] / 620] : v => [v[0] / 620, v[2] / 620];
    g.tri(a, b, c, t(a), t(b), t(c), raw ? col : lit(col, n), -2);
  };
  const quad = (g, a, b, c, d, col, raw) => { face(g, a, b, c, col, raw); face(g, a, c, d, col, raw); };
  const flat = (g, p, z, col) => { for (const t of tri(p)) face(g, [...p[t[0]], z], [...p[t[1]], z], [...p[t[2]], z], col); };
  const solid = (g, p, z0, z1, col, top = col, taper = 1) => {
    const m = p.reduce((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length], [0, 0]), q = p.map(v => [m[0] + (v[0] - m[0]) * taper, m[1] + (v[1] - m[1]) * taper]);
    p.forEach((a, i) => { const j = (i + 1) % p.length, n = norm([p[j][1] - a[1], a[0] - p[j][0], 0]), c = lit(col, n); quad(g, [...a, z0], [...p[j], z0], [...q[j], z1], [...q[i], z1], c, 1); });
    flat(g, q, z1, top);
  };
  const rect = (x, y, w, d, f = 0) => { const c = Math.cos(f), s = Math.sin(f); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); };
  const ngon = (x, y, R, n, t = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(t + (i / n) * 6.2832) * R, y + Math.sin(t + (i / n) * 6.2832) * R]);
  const box = (x, y, z, w, d, h, f, col, top) => solid(G.solid, rect(x, y, w, d, f), z, z + h, hx(col), hx(top || col));

  /* a boulder: a ball cut by a few flat planes, so it has real faces. rx, ry half its size, h its height */
  const ball = (() => {
    const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const seen = {}, half = (a, b) => (seen[[Math.min(a, b), Math.max(a, b)]] ??= V.push(norm(V[a].map((v, i) => v + V[b][i]))) - 1), out = [F.slice()];
    for (let i = 0; i < 2; i++) { F = F.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), f = half(c, a); return [[a, d, f], [b, e, d], [c, f, e], [d, e, f]]; }); out.push(F); }
    return { V, F: out };
  })();
  function boulder(x, y, rx, ry, h, col, z = 0) {
    const f = r() * 6.28, c = Math.cos(f), s = Math.sin(f), cuts = Array.from({ length: 11 }, () => [norm([rand(-1, 1), rand(-1, 1), rand(-.5, 1)]), rand(.66, .95)]);
    cuts.push([[0, 0, 1], rand(.7, .9)]);
    const at = ball.V.map(d => { let k = 1; for (const [n, q] of cuts) { const g = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (g > .01) k = Math.min(k, q / g); } const a = d[0] * k * rx, b = d[1] * k * ry; return [x + a * c - b * s, y + a * s + b * c, z + d[2] * k * h]; });
    for (const t of ball.F[Math.max(rx, ry) > 92 ? 2 : Math.max(rx, ry) > 26 ? 1 : 0]) { const [a, b, e] = t.map(i => at[i]); if (Math.max(a[2], b[2], e[2]) < z - 4) continue; const low = clamp(((a[2] + b[2] + e[2]) / 3 - z) / h, 0, 1); face(G.solid, a, b, e, mul(col, .72 + .34 * low)); }
  }
  const stone = () => mul(mix(mix(hx(T.rock), hx(T.rock2), r()), hx('#c7ae86'), r() < .3 ? .6 : 0), rand(.95, 1.25));
  /* rows of corners from the foot of a wall inwards and up. rows: [in, height] for each corner of the outline */
  function skirt(R, rowsOf, colOf) {
    const L = R.map((v, i) => rowsOf(v, i).map(([d, z, m]) => { const t = m ? soft(d / 110) : 0, n = m ? mix(v.n, m, t) : v.n, k = m ? v.k + (1 - v.k) * t : v.k; return [v.p[0] + n[0] * d * k, v.p[1] + n[1] * d * k, z]; }));
    for (let i = 0; i < R.length; i++) { const a = L[i], b = L[(i + 1) % R.length]; for (let k = 0; k + 1 < a.length; k++) quad(G.solid, a[k], b[k], b[k + 1], a[k + 1], colOf(k, i, R[i])); }
  }
  const scatter = (b, gap, most, fn) => { // places inside a wall, no two closer than gap
    const [x0, y0, x1, y1] = b.bb, got = [];
    for (let i = 0; i < most; i++) { const x = rand(x0, x1), y = rand(y0, y1); if (!b.on(x, y) || b.off.some(f => f(x, y)) || got.some(v => Math.hypot(v[0] - x, v[1] - y) < gap)) continue; const d = W.edgeD(b.paths, x, y); if (fn(x, y, d) !== false) got.push([x, y]); }
  };
  function bush(x, y, R, z, h = R) { const c = hx(pick([T.green, T.green2, '#6c8244'])); for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = i ? R * .55 : 0; boulder(x + Math.cos(a) * d, y + Math.sin(a) * d, R * rand(.5, .75), R * rand(.5, .75), h * rand(.6, .95), mul(c, rand(.9, 1.15)), z); } }

  /* ---------- the ground: where you walk at 0, the water deeper ---------- */
  const lay = (p, z) => { for (const t of tri(p)) G.ground.tri([...p[t[0]], z], [...p[t[1]], z], [...p[t[2]], z], spot(p[t[0]]), spot(p[t[1]]), spot(p[t[2]]), WHITE, -2); };
  const all = [[B.x0, B.y1 - B.w], [B.x0 + B.w, B.y1 - B.w], [B.x0 + B.w, B.y1], [B.x0, B.y1]];
  for (const p of W.open) lay(p, 0);
  for (const p of clip('not', [all], grow(W.open, 20))) lay(p, SEA);

  /* ---------- walls between streets ---------- */
  const conc = hx(T.conc);
  for (const b of W.islands) {
    const rings = b.paths.map(p => ring(p, 46));
    if (b.kind === 'thin') {
      const w = Math.min(30, 10 + b.bb.length * 4);
      for (const R of rings) skirt(R, () => [[0, 0], [1, 12], [w * .5, 30], [w * .7, 72]], (k, i) => (k === 2 && Math.floor(i / 3) % 2 ? hx(T.orange) : mul(conc, k ? 1 : .8)));
      for (const p of grow(b.paths, -w * .7)) flat(G.solid, p, 72, mul(conc, 1.1));
      continue;
    }
    if (b.kind === 'dam') {
      const top = LOW - 6;
      for (const R of rings) skirt(R, () => [[0, 0], [5, 8], [17, 30], [26, 58], [30, top], [46, top + 6]], (k, i) => mul(mix(conc, hx(T.concDark), k < 2 ? .55 : .1), 1 + .05 * Math.sin(i * 1.7) - (i % 9 === 0 && k > 0 ? .1 : 0)));
      for (const p of grow(b.paths, -46)) flat(G.solid, p, top - 4, mul(mix(conc, hx(T.concDark), .25), 1));
      for (const p of grow(b.paths, -74)) flat(G.solid, p, top - 3, mul(mix(conc, hx(T.teal), .3), .9));
      for (const p of grow(b.paths, -82)) flat(G.solid, p, top - 2, mul(conc, 1.02));
      scatter(b, 190, 60, (x, y, d) => { if (d < 90) return false; const f = Math.atan2(W.along[1], W.along[0]); if (r() < .5) bush(x, y, rand(28, 46), top - 8, 34); else { box(x, y, top - 4, 80, 54, 26, f, pick([T.teal, T.cream, T.rust])); } });
      continue;
    }
    if (b.kind === 'road') {
      for (const R of rings) skirt(R, () => [[0, 0], [3, 48], [22, 48], [24, 36]], (k, i) => (k === 1 ? mul(conc, 1.08) : mul(conc, .94 - (i % 7 === 0 ? .1 : 0))));
      for (const p of grow(b.paths, -23)) flat(G.solid, p, 37, hx(T.earth));
      scatter(b, 62, 260, (x, y, d) => { if (d < 44) return false; const cap = Math.min(LOW - 30, W.roof(x, y) * .5); if (r() < .6) bush(x, y, Math.min(d - 14, rand(34, 60)), 32, cap * rand(.6, 1)); else { const q = Math.min(d - 16, rand(30, 74)); boulder(x, y, q, q * rand(.7, 1), cap * rand(.6, 1), stone(), 30); } });
      continue;
    }
    /* boulders: a low foot exactly along the edge of the wall, big ones leaning on it, bigger ones behind */
    for (const R of rings) skirt(R, (v, i) => [[0, 0], [5, 17 + 7 * Math.sin(i * 2.1)], [20, 26]], (k, i) => mul(hx(T.rock2), .86 + .12 * Math.sin(i * 2.7)));
    for (const p of grow(b.paths, -19)) flat(G.solid, p, 25, hx(T.earth));
    for (const R of b.paths.map(p => ring(p, 66))) for (const v of R) { const q = r() < .25 ? rand(58, 80) : rand(30, 54), x = v.p[0] + v.n[0] * q * .84, y = v.p[1] + v.n[1] * q * .84; if (W.edgeD(b.paths, x, y) < q * .68) continue; boulder(x, y, q, q * rand(.8, 1.05), q * rand(.95, 1.35), stone(), 2); }
    scatter(b, 96, 420, (x, y, d) => { if (d < 66) return false; const cap = Math.min(LOW + 12, W.roof(x, y)), q = Math.min(d - 2, rand(70, 150)); if (r() < .27) bush(x, y, Math.min(56, q), 24, cap * .7); else boulder(x, y, q, q * rand(.75, 1), cap * rand(.72, 1), stone(), 4); });
  }

  /* ---------- the edge of the map: a low sea wall on one side, the curved dam on the other ---------- */
  const bank = [[0, 0], [22, 7], [60, 34], [102, 92], [134, 178], [152, 290], [176, 330], [262, 330]], quay = [[0, 0], [2, 26], [4, 50], [34, 50], [36, 30], [38, -20], [40, -60], [44, SEA - 5]];
  const out = R => R.map(v => ({ ...v, n: [-v.n[0], -v.n[1]], k: 2 - v.k < .7 ? .7 : 2 - v.k }));
  for (const p of W.open) {
    const R = out(ring(p, 80)), land = R.map(v => soft(W.left(...v.p) / 700 + .5)), cap = R.map(v => W.roof(v.p[0] + v.n[0] * 110, v.p[1] + v.n[1] * 110));
    /* higher up the bank follows a calmer line than its foot, or it would fold over itself in the corners */
    const calm = R.map((_, i) => { let a = 0, b = 0; for (let k = -6; k <= 6; k++) { const q = R[(i + k + R.length) % R.length].n, w = 7 - Math.abs(k); a += q[0] * w; b += q[1] * w; } return norm([a, b]); });
    const ease = cap.map((_, i) => { let m = 3000; for (let k = -2; k <= 2; k++) m = Math.min(m, cap[(i + k + cap.length) % cap.length]); return Math.min(m, 130 + 250 * soft((calm[i][1] - .42) / .45)); });
    skirt(R, (v, i) => bank.map(([d, z], k) => { const t = land[i] > .5 ? 1 : 0, zz = t ? Math.min(z, Math.max(46, ease[i])) : quay[k][1]; return [t ? d : quay[k][0], zz, t ? calm[i] : 0]; }),
      (k, i) => (land[i] > .5 ? mul(mix(conc, hx(T.concDark), k < 2 ? .5 : .18), (i % 5 === 0 ? .9 : 1) + .05 * Math.sin(i * 2.3)) : k === 2 ? mul(conc, 1.1) : mul(conc, i % 4 ? .95 : .86)));
    /* beyond it */
    let run = 0;
    R.forEach((v, i) => {
      const at = d => [v.p[0] + v.n[0] * d, v.p[1] + v.n[1] * d];
      if (land[i] < .5) { // the sea: heaps of tetrapods, then rocks
        const heap = Math.sin(i * .31 + 1) > -.1;
        for (let k = 0; k < (heap ? 4 : 2); k++) { const q = at(rand(70, heap ? 260 : 420)); if (W.onOpen(...q) || W.edgeD(W.open, ...q) < 62) continue; if (heap) tetra(...q, rand(44, 62)); else boulder(...q, rand(40, 110), rand(40, 90), rand(60, 110), mul(stone(), .9), SEA); }
        if (r() < .1) { const q = at(rand(420, 1100)); if (W.edgeD(W.open, ...q) > 260) { const s = rand(90, 210); boulder(...q, s, s * .8, s * 1.1, mul(stone(), .85), SEA); } }
        return;
      }
      run += 80;
      if (ease[i] > 329 && i % 4 === 0) { const a = at(190), b = R[(i + 4) % R.length], e = [b.p[0] + b.n[0] * 190, b.p[1] + b.n[1] * 190]; if (land[(i + 4) % R.length] > .5 && ease[(i + 4) % R.length] > 329 && len(a, e) < 520) rail(a, e, 330); } // orange rails, only up on the dam where nobody can walk
    });
    /* a town behind the dam. Far bigger than the champions, and only where nothing is hidden by it */
    const done = [];
    R.forEach((v, i) => { if (land[i] < .5) return; for (const d of [430, 830, 1230]) { const x = v.p[0] + v.n[0] * d, y = v.p[1] + v.n[1] * d, e = W.edgeD(W.open, x, y), up = soft((calm[i][1] - .42) / .45), cap = Math.min(W.roof(x, y - 150) - 40, 250 + up * 900); if (e < 390 || W.onOpen(x, y) || done.some(q => Math.hypot(q[0] - x, q[1] - y) < 430)) continue; done.push([x, y]); const f = Math.atan2(v.n[1], v.n[0]) + Math.PI / 2; if (cap < 230) { if (cap > 150) tree(x, y, 0, cap * .9); continue; } if (r() < .24) { for (let k = 0; k < 3; k++) tree(x + rand(-150, 150), y + rand(-150, 150), 0, Math.min(cap, 420 + rand(0, 160))); continue; } house(x, y, f, Math.min(cap - rand(0, 70), 480 + d * .2 + rand(0, 240))); } });
  }
  function rail(a, b, z) {
    const n = Math.max(1, Math.round(len(a, b) / 46)), c = hx(T.orange);
    const bar = (u, v, w, z0, z1) => { const l = len(u, v) || 1, q = [-(v[1] - u[1]) / l * w, (v[0] - u[0]) / l * w]; quad(G.solid, [...u, z0], [...v, z0], [...v, z1], [...u, z1], c); quad(G.solid, [...u, z1], [...v, z1], [v[0] + q[0], v[1] + q[1], z1], [u[0] + q[0], u[1] + q[1], z1], c); };
    bar(a, b, 8, z + 50, z + 62); bar(a, b, 6, z + 22, z + 30);
    for (let k = 0; k <= n; k++) { const q = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; solid(G.solid, rect(...q, 9, 9), z, z + 56, c); }
  }
  function tetra(x, y, s) {
    const c = mul(mix(hx('#ddd3ba'), hx('#b3ab97'), r()), 1), q = [rand(-1, 1), rand(-1, 1), rand(-1, 1)], a = norm(q), t = r() * 6.28, z = SEA + s * rand(.75, 1.5);
    const turn = v => { const d = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], C = Math.cos(t), S = Math.sin(t), X = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]]; return v.map((e, i) => e * C + X[i] * S + a[i] * d * (1 - C)); };
    for (const d of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => turn(norm(v)))) {
      const u = norm(Math.abs(d[2]) < .9 ? [-d[1], d[0], 0] : [1, 0, 0]), w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], P = (k, R, g) => { const A = (g / 6) * 6.2832, e = Math.cos(A) * R, h = Math.sin(A) * R; return [x + d[0] * k + u[0] * e + w[0] * h, y + d[1] * k + u[1] * e + w[1] * h, z + d[2] * k + u[2] * e + w[2] * h]; };
      for (let g = 0; g < 6; g++) {
        const A = ((g + .5) / 6) * 6.2832, n = [0, 1, 2].map(i => u[i] * Math.cos(A) + w[i] * Math.sin(A));
        quad(G.solid, P(0, s * .42, g), P(0, s * .42, g + 1), P(s * 1.3, s * .27, g + 1), P(s * 1.3, s * .27, g), lit(c, n), 1);
        face(G.solid, P(s * 1.3, s * .27, g), P(s * 1.3, s * .27, g + 1), [x + d[0] * s * 1.34, y + d[1] * s * 1.34, z + d[2] * s * 1.34], lit(mul(c, 1.08), d), 1);
      }
    }
  }
  function tree(x, y, z, top) { solid(G.solid, ngon(x, y, 16, 6), z - 60, top - 90, hx('#6a5040')); const c = mul(hx(pick(['#7c8f3e', '#8f9a45', '#667f42'])), 1.05); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = i ? rand(40, 105) : 0; boulder(x + Math.cos(a) * d, y + Math.sin(a) * d, rand(52, 88), rand(52, 88), rand(44, 74), mul(c, rand(.85, 1.15)), top - 90 + rand(-50, 30)); } }
  function house(x, y, f, top) {
    const w = rand(280, 390), d = rand(240, 310), wall = hx(pick(['#d9d0ba', '#cdbf9f', T.teal, '#8fb0a2', '#c9b9a5'])), p = rect(x, y, w, d, f);
    solid(G.solid, p, 0, top, wall, hx(pick(['#c9c3b2', '#a9aca3', '#6fa093', '#b9745a', '#8c97a0', '#c9c3b2'])));
    for (const e of [[0, -d / 2 + 8, w, 16], [0, d / 2 - 8, w, 16], [-w / 2 + 8, 0, 16, d], [w / 2 - 8, 0, 16, d]]) solid(G.solid, rect(x + e[0] * Math.cos(f) - e[1] * Math.sin(f), y + e[0] * Math.sin(f) + e[1] * Math.cos(f), e[2], e[3], f), top, top + 16, mul(wall, 1.05)); // a low rim round the roof
    for (const [q, k] of [[p[0], p[1]], [p[1], p[2]], [p[2], p[3]], [p[3], p[0]]].map((e, i) => [e, i])) {
      const n = norm([q[1][1] - q[0][1], q[0][0] - q[1][0], 0]);
      if (n[1] > .2) continue; // nobody ever sees the back
      const L = len(...q), on2 = (t, o) => [q[0][0] + (q[1][0] - q[0][0]) * t + n[0] * o, q[0][1] + (q[1][1] - q[0][1]) * t + n[1] * o];
      const plate = (a, b, z0, z1, c, o = 2) => quad(G.solid, [...on2(a, o), z0], [...on2(b, o), z0], [...on2(b, o), z1], [...on2(a, o), z1], lit(c, n), 1);
      for (let z = top - 105; z > 50; z -= 145) { const m = L > 300 ? 3 : 2; for (let j = 0; j < m; j++) { const a = (j + .2) / m, b = (j + .78) / m; plate(a, b, z, z + 74, hx('#55656b')); plate(a, b, z + 34, z + 40, hx(T.cream), 4); if (r() < .22) { const c = hx(pick([T.rust, T.teal, '#c9c3b2', T.orange])); quad(G.solid, [...on2(a - .03, 2), z + 92], [...on2(b + .03, 2), z + 92], [...on2(b + .03, 30), z + 74], [...on2(a - .03, 30), z + 74], c); } } }
      plate(0, 1, top - 16, top, mul(wall, .8), 3);
      if (r() < .6) plate(.05, rand(.2, .4), top - 260, top - 30, mul(mix(wall, hx(T.rust), .45), .95), 1.5); // rust running down
    }
    box(x + rand(-70, 70), y + rand(-50, 50), top, 90, 70, 40, f, '#c4c2b6'); if (r() < .6) box(x + rand(-90, 90), y + rand(-60, 60), top, 60, 60, 64, f, T.teal);
  }

  /* ---------- towers: harbor lights. Handed back one by one, standing at 0, 0, so the game can take one away when it falls ---------- */
  const towers = W.M.towers.map(t => {
    const g = { solid: MG(), glow: MG() }, k = t.kind === 'nexus' ? 1.75 : t.kind === 'inhib' ? .85 : 1.15, band = hx(t.team ? '#c4493a' : '#3f74b8'), lamp = hx(t.team ? '#ff9a7e' : '#a4ccff');
    solid(g.solid, ngon(0, 0, 66 * k, 8, .39), 0, 24, hx('#a9a594'), hx('#c4bea9')); let z = 24, R = 40 * k;
    for (let i = 0; i < 4; i++) { const h = 44 * k; solid(g.solid, ngon(0, 0, R, 10), z, z + h, i % 2 ? band : hx('#efe7d3'), undefined, .9); z += h; R *= .9; }
    solid(g.solid, ngon(0, 0, R * 1.5, 10), z, z + 9 * k, hx('#8c8a80')); z += 9 * k; solid(g.glow, ngon(0, 0, R * .9, 8), z, z + 30 * k, lamp); z += 30 * k; solid(g.solid, ngon(0, 0, R * 1.25, 10), z, z + 26 * k, band, undefined, .2);
    return { x: t.x, y: t.y, layers: g };
  });
  return { layers: G, towers, auto: [], houses: [] };
}

/* ---------- the picture of the ground ---------- */
function picture(W, { rng }, size = 4096) {
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: size, height: size }) : null;
  const c = canvas && canvas.getContext('2d');
  if (!c) return null;
  const { clip, grow } = root.City.tools;
  const B = boxOf(W.M), k = size / B.w, r = rng(W.seed * 31 + 11), rand = (a, b) => a + (b - a) * r(), pick = l => l[Math.floor(r() * l.length) % l.length];
  c.setTransform(k, 0, 0, -k, -B.x0 * k, B.y1 * k); // from here on everything is in the units of the map
  c.lineCap = c.lineJoin = 'round';
  const path = ps => { c.beginPath(); for (const p of ps) { p.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); } };
  const fill = (ps, col) => { path(ps); c.fillStyle = col; c.fill(); };
  const dab = (x, y, l, w, a, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); c.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); c.stroke(); };
  /* an uneven round shape */
  const blob = (x, y, R, sq = 1, f = 0, n = 18, rough = .28) => { const ph = [r() * 6, r() * 6, r() * 6]; return Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * 3.1416, q = R * (1 + rough * (Math.sin(a * 2 + ph[0]) * .5 + Math.sin(a * 3 + ph[1]) * .35 + Math.sin(a * 7 + ph[2]) * .22)), u = Math.cos(a) * q, v = Math.sin(a) * q * sq; return [x + u * Math.cos(f) - v * Math.sin(f), y + u * Math.sin(f) + v * Math.cos(f)]; }); };
  const Z = Object.fromEntries(Object.entries(ZONES).map(([n, v]) => [n, Object.fromEntries(Object.entries(v).map(([m, h]) => [m, hx(h)]))]));
  const far = Math.atan2(W.along[1], W.along[0]), full = [[B.x0, B.y1 - B.w], [B.x0 + B.w, B.y1 - B.w], [B.x0 + B.w, B.y1], [B.x0, B.y1]];

  /* water: deep and dark far out, bright and green at the wall */
  const deep = hx('#1d6376'), near = hx('#58b79d');
  fill([full], css(deep));
  for (let i = 0; i <= 11; i++) { const t = i / 11; fill(grow(W.open, 1000 * (1 - t) ** 1.5 + 34, true), css(mix(deep, near, soft(t)), .55)); }
  for (let i = 0; i < 5200; i++) { const x = B.x0 + r() * B.w, y = B.y1 - r() * B.w; dab(x, y, rand(40, 210), rand(5, 17), rand(-.16, .16), css(pick([[.1, .36, .44], [.3, .66, .64], [.2, .5, .55]]), rand(.1, .34))); }
  for (let i = 0; i < 1500; i++) dab(B.x0 + r() * B.w, B.y1 - r() * B.w, rand(8, 46), rand(3, 6), rand(-.1, .1), css([.93, .98, .92], rand(.3, .85))); // the sun on it
  for (const d of [62, 120, 205]) for (const p of grow(W.open, d, true)) { const R = ring(p, 34); let onn = 1; c.strokeStyle = css([.93, .97, .91], d < 100 ? .85 : .5); R.forEach((v, i) => { if (r() < .2) onn = r() < .6; if (!onn) return; const b = R[(i + 1) % R.length].p; c.lineWidth = rand(7, d < 100 ? 30 : 15); c.beginPath(); c.moveTo(v.p[0] + rand(-9, 9), v.p[1] + rand(-9, 9)); c.lineTo(b[0] + rand(-9, 9), b[1] + rand(-9, 9)); c.stroke(); }); }
  /* land behind the dam */
  const s = W.along, n = [-s[1], s[0]], q0 = [(B.x0 + B.w / 2), B.y1 - B.w / 2], off = -W.left(...q0), o = [q0[0] + n[0] * off, q0[1] + n[1] * off], far2 = 3e4;
  fill([[[o[0] - s[0] * far2, o[1] - s[1] * far2], [o[0] + s[0] * far2, o[1] + s[1] * far2], [o[0] + s[0] * far2 + n[0] * far2, o[1] + s[1] * far2 + n[1] * far2], [o[0] - s[0] * far2 + n[0] * far2, o[1] - s[1] * far2 + n[1] * far2]]], css([.5, .54, .47]));
  for (let i = 0; i < 2600; i++) { const x = B.x0 + r() * B.w, y = B.y1 - r() * B.w; if (W.left(x, y) > 60) dab(x, y, rand(60, 200), rand(20, 60), r() * 3, css(pick([[.55, .58, .4], [.45, .5, .46], [.62, .6, .48]]), .4)); }

  /* ---------- where you walk ---------- */
  c.save(); path(W.open); c.clip();
  fill(W.open, css(Z.rocks.floor));
  const edge = (p, col) => { fill([p], css(col)); for (const v of ring(p, 60)) { fill([blob(v.p[0], v.p[1], rand(26, 74))], css(col)); } }; // one zone runs into the next in lumps, not along a line
  const at = (t, side) => [t.p[0] - t.u[1] * side, t.p[1] + t.u[0] * side];
  const band = (L, a, b, col, test = () => true) => { for (let i = 0; i + 1 < L.length; i++) if (test(L[i], i)) fill([[at(L[i], a(L[i])), at(L[i + 1], a(L[i + 1])), at(L[i + 1], b(L[i + 1])), at(L[i], b(L[i]))]], col); };
  for (const z of W.zones) edge(z.p, Z[z.type].floor);
  for (const p of W.bases) edge(p, Z.base.floor);
  /* large soft patches, then thousands of strokes: each place keeps its own colors */
  const [bx0, by0, bx1, by1] = [W.M.box.x0, W.M.box.y0, W.M.box.x1, W.M.box.y1], inside = () => { for (;;) { const x = rand(bx0, bx1), y = rand(by0, by1); if (W.onOpen(x, y)) return [x, y, W.zoneAt(x, y)]; } };
  for (let i = 0; i < 900; i++) { const [x, y, z] = inside(); fill([blob(x, y, rand(70, 250), rand(.4, .9), far + rand(-.5, .5))], css(pick([Z[z].dark, Z[z].light]), z === 'road' ? .2 : .26)); }
  for (let i = 0; i < 15000; i++) { const [x, y, z] = inside(); dab(x, y, rand(24, 130), rand(8, 30), far + (z === 'rocks' ? r() * 3.14 : rand(-.25, .25) + (r() < .3 ? 1.57 : 0)), css(pick([Z[z].dark, Z[z].light, Z[z].floor]), rand(.12, .36))); }
  /* open ground between rocks: grass at the feet of the boulders, flat stones, trodden paths */
  const walls = W.islands.flatMap(b => b.paths);
  for (const b of W.islands) for (const p of b.paths) for (const v of ring(p, 34)) { const x = v.p[0] - v.n[0] * 24, y = v.p[1] - v.n[1] * 24, z = W.zoneAt(x, y); if (z === 'rocks') { if (r() < .8) fill([blob(x, y, rand(30, 76))], css(mix(hx('#7d8a42'), hx('#a3a052'), r()), .62)); } else if (r() < .5) fill([blob(x, y, rand(14, 40), .6, r() * 3)], css(Z[z].dirt, .42)); }
  for (let i = 0; i < 90; i++) { const [x, y, z] = inside(); if (z !== 'rocks') continue; const R = rand(70, 190), f = r() * 3, p = blob(x, y, R, .6, f, 7, .3); fill([p.map(v => [v[0] + 7, v[1] - 9])], css([.43, .36, .27], .55)); fill([p], css(mix([.8, .72, .56], [.7, .64, .54], r()), .9)); for (let j = 0; j < 3; j++) dab(x + rand(-R, R) * .4, y + rand(-R, R) * .3, R * rand(.4, .9), 5, f + rand(-.5, .5), css([.45, .38, .3], .5)); } // flat rock showing through the sand
  for (let i = 0; i < 520; i++) { const [x, y, z] = inside(); if (z !== 'rocks') continue; const R = rand(16, 44), p = blob(x, y, R, .75, r() * 3, 5, .2); fill([p.map(v => [v[0] + 5, v[1] - 6])], css([.45, .38, .27], .5)); fill([p], css(mix([.79, .73, .58], [.68, .63, .53], r()), .8)); }
  for (let i = 0; i < 1500; i++) { const [x, y, z] = inside(); if (z !== 'rocks' || W.edgeD(walls, x, y) > 260) continue; const g = mix(hx('#6f7f38'), hx('#aaa757'), r()); for (let j = 0; j < 4; j++) dab(x + rand(-20, 20), y + rand(-12, 12), rand(12, 26), 5, 1.57 + rand(-.6, .6), css(g, .8)); }

  for (const L of W.lanes) {
    const dam = t => t.z === 'dam', road = t => t.z === 'road', mid = L.length / 2;
    /* the dam: big slabs, and a thin sheet of teal water lying in it. All of it can be walked on */
    L.forEach((t, i) => { if (!dam(t)) return; if (i % 6 === 0) { const a = at(t, -t.h * 1.1), b = at(t, t.h * 1.1); c.strokeStyle = css([.42, .48, .45], .5); c.lineWidth = 7; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } });
    for (const e of [-.5, 0, .5]) band(L, t => t.h * e - 3, t => t.h * e + 3, css([.42, .48, .45], .42), dam);
    const wave = (t, k) => Math.sin(t.s * .0021 * k + 1.3) * .5 + Math.sin(t.s * .0057 * k) * .32 + Math.sin(t.s * .013) * .12, wet = (t, g) => { const w = wave(t, 1) + .1; return w > 0 ? t.h * (.25 + w * .95) + g : 0; };
    band(L, t => -wet(t, 26), t => wet(t, 26) * .7, css([.9, .93, .83], .75), t => dam(t) && wet(t, 0) > 0);
    band(L, t => -wet(t, 8), t => wet(t, 8) * .7, css(hx('#6fae9c')), t => dam(t) && wet(t, 0) > 0);
    band(L, t => -wet(t, -50), t => wet(t, -60) * .62, css(hx('#4b9488'), .8), t => dam(t) && wet(t, 0) > 90);
    for (const t of L) if (dam(t) && wet(t, 0) > 0) for (let j = 0; j < 5; j++) { const q = at(t, rand(-wet(t, 0), wet(t, 0) * .68)); dab(...q, rand(30, 130), rand(6, 20), far + rand(-.14, .14), css(pick([[.82, .9, .8], [.24, .5, .5], [.5, .74, .66]]), rand(.25, .6))); }
    for (const t of L) if (dam(t)) for (const e of [-1, 1]) { const q = at(t, e * (t.h + rand(-50, 20))); for (let j = 0; j < 4; j++) dab(q[0] + rand(-50, 50), q[1] + rand(-50, 50), rand(8, 22), rand(6, 11), r() * 3, css(pick([hx('#a8622f'), hx('#c98a45'), hx('#6f6a3c')]), .8)); } // leaves blown to the side
    /* the road: asphalt, mended in squares, an orange line in the middle, white ones at the side, a brick walk beyond them */
    const K = t => t.h - 92;
    band(L, t => -t.h - 200, t => t.h + 200, css(hx('#b98560')), road);
    for (const t of L) if (road(t)) for (const e of [-1, 1]) for (let j = 0; j < 9; j++) { const q = at(t, e * (K(t) + 16 + (j % 3) * 30 + Math.floor(j / 3) * 90)), g = Math.floor(j / 3) * 23; dab(q[0] + t.u[0] * g, q[1] + t.u[1] * g, 24, 17, Math.atan2(t.u[1], t.u[0]), css(pick([hx('#a56c4b'), hx('#c9976f'), hx('#9a6a4f')]), .5)); }
    band(L, t => -K(t), K, css(Z.road.floor), road);
    L.forEach((t, i) => { if (!road(t)) return; for (let j = 0; j < 12; j++) { const q = at(t, rand(-K(t) + 20, K(t) - 20)); dab(...q, rand(40, 150), rand(10, 30), Math.atan2(t.u[1], t.u[0]) + rand(-.1, .1), css(pick([Z.road.dark, Z.road.light]), rand(.12, .3))); } if (r() < .22) { const q = at(t, rand(-K(t) + 130, K(t) - 130)), w = rand(70, 150), d = rand(50, 110), a = Math.atan2(t.u[1], t.u[0]), C = Math.cos(a), S = Math.sin(a), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => [q[0] + x * C - y * S, q[1] + x * S + y * C]); fill([P], css(pick([[.42, .42, .42], [.49, .48, .46], [.56, .54, .51]]), .6)); } });
    const dash = (e, w, col, a, b) => band(L, t => e(t) - w / 2, t => e(t) + w / 2, col, (t, i) => road(t) && i % (a + b) < a);
    dash(() => 0, 17, css(hx('#e08f34'), .95), 5, 1); for (const e of [-1, 1]) { dash(t => e * (K(t) - 30), 10, css(hx('#e3dcc8'), .8), 9, 1); dash(t => e * (K(t) + 4), 13, css(hx('#cdc5b2')), 1, 0); }
    let last = -1e9; L.forEach(t => { if (!road(t) || t.s - last < 1500) return; last = t.s; for (let e = -K(t) + 60; e < K(t) - 40; e += 78) { const q = at(t, e); dab(...q, 130, 36, Math.atan2(t.u[1], t.u[0]), css(hx('#e6dfcc'), .82)); } });
    L.forEach(t => { if (road(t) && r() < .07) { const q = at(t, rand(-.5, .5) * K(t)); fill([blob(...q, 34, 1, 0, 16, .02)], css([.36, .36, .36])); fill([blob(...q, 27, 1, 0, 16, .02)], css(r() < .4 ? hx('#d8953f') : [.47, .46, .44])); } });
  }
  /* the yard at each base */
  c.save(); path(W.bases); c.clip();
  { const nn = [-W.along[1], W.along[0]], [x0, y0] = [(W.M.box.x0 + W.M.box.x1) / 2, (W.M.box.y0 + W.M.box.y1) / 2], row = (q, d, g) => { c.strokeStyle = css([.4, .37, .32], .5); c.lineWidth = 7; for (let i = -60; i <= 60; i++) { c.beginPath(); c.moveTo(x0 + q[0] * i * g - d[0] * 2e4, y0 + q[1] * i * g - d[1] * 2e4); c.lineTo(x0 + q[0] * i * g + d[0] * 2e4, y0 + q[1] * i * g + d[1] * 2e4); c.stroke(); } };
    for (let i = -44; i < 44; i++) for (let j = -12; j < 12; j++) { if (r() < .45) continue; const P = (a, b) => [x0 + W.along[0] * a * 260 + nn[0] * b * 260, y0 + W.along[1] * a * 260 + nn[1] * b * 260]; fill([[P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]], css(pick([Z.base.dark, Z.base.light, hx('#b9a98a'), hx('#a3a093')]), rand(.15, .5))); }
    row(W.along, nn, 260); row(nn, W.along, 260); }
  c.restore();
  W.bases.forEach(p => { const m = p.reduce((a, v) => [a[0] + v[0] / p.length, a[1] + v[1] / p.length], [0, 0]); for (const d of [-60, -84]) for (const q of grow([p], d, true)) { path([q]); c.strokeStyle = css(d === -60 ? hx('#e3dcc8') : hx('#e08f34'), .75); c.lineWidth = 9; c.stroke(); } for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1100; const q = [m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d]; if (W.zoneAt(...q) === 'base') dab(...q, rand(80, 220), rand(20, 46), far, css(pick([Z.base.dark, Z.base.light]), .35)); } });
  for (const t of W.M.towers) { const R = t.kind === 'nexus' ? 230 : 120; if (t.kind === 'nexus') for (const e of [420, 400]) { path([blob(t.x, t.y, e, 1, 0, 30, .02)]); c.strokeStyle = css(t.team ? [.77, .29, .22] : [.25, .46, .74], e === 420 ? .7 : .3); c.lineWidth = e === 420 ? 26 : 90; c.stroke(); } fill([blob(t.x, t.y, R + 14, 1, 0, 24, .05)], css([.42, .4, .36], .5)); fill([blob(t.x, t.y, R, 1, 0, 24, .05)], css([.78, .75, .66], .85)); path([blob(t.x, t.y, R - 22, 1, 0, 24, .03)]); c.strokeStyle = css(t.team ? [.77, .29, .22] : [.25, .46, .74], .75); c.lineWidth = 12; c.stroke(); }
  for (const q of W.M.camps) { fill([blob(q.x, q.y, q.r, .92, far, 26, .12)], css([.52, .44, .32], .3)); fill([blob(q.x, q.y, q.r * .82, .9, far, 26, .16)], css([.84, .77, .6], .32)); }

  /* ---------- shadows: one clear shape each, cool and blue, like cut out of paper ---------- */
  const drop = (p, h) => { const d = [-SUN[0] / SUN[2] * h * .95, -SUN[1] / SUN[2] * h * .95], P = [p, p.map(v => [v[0] + d[0], v[1] + d[1]])]; p.forEach((a, i) => { const b = p[(i + 1) % p.length], q = [a, b, [b[0] + d[0], b[1] + d[1]], [a[0] + d[0], a[1] + d[1]]]; P.push(root.City.tools.area(q) < 0 ? q.reverse() : q); }); return clip('or', P); };
  const shade = css([.2, .25, .42], .42);
  const cast = clip('or', W.islands.flatMap(b => drop(b.outer, { thin: 62, dam: 86, road: 52, rocks: 78 }[b.kind]))); fill(cast, shade);
  for (const t of W.M.towers) { const h = t.kind === 'nexus' ? 360 : 240; fill(drop(blob(t.x, t.y, t.kind === 'nexus' ? 62 : 38, 1, 0, 8, 0), h), shade); }
  for (const b of W.islands) { path(b.paths); c.strokeStyle = css([.18, .17, .2], .32); c.lineWidth = 26; c.stroke(); }
  /* leaves of trees nobody sees, moving no one: light and dark spots on some corners of the road */
  W.lanes.forEach(L => L.forEach((t, i) => { if (t.z !== 'road' || Math.sin(i * .19 + 2) < .55) return; for (let j = 0; j < 7; j++) { const q = at(t, -t.h + rand(-20, t.h * .8)); fill([blob(...q, rand(18, 52), .7, .5, 8, .5)], css([.2, .25, .4], .24)); } }));
  c.restore();
  path(W.open); c.strokeStyle = css([.22, .2, .22], .3); c.lineWidth = 34; c.stroke();
  return canvas;
}

/* the brush: red and green move the picture under it a little, each stroke its own way, blue makes it lighter or darker. It repeats */
function brush(rng) {
  const n = 1024, v = Object.assign(document.createElement('canvas'), { width: n, height: n }), c = v.getContext('2d'), r = rng(4);
  c.fillStyle = 'rgb(128,128,128)'; c.fillRect(0, 0, n, n); c.lineCap = 'butt';
  for (let i = 0; i < 5200; i++) {
    const big = 1 - i / 5200, x = r() * n, y = r() * n, a = .6 * Math.sin((x / n) * 6.2832) + .5 * Math.cos((y / n) * 6.2832) + (r() - .5) * .7, l = 24 + 74 * big * r() + 20, w = 7 + 24 * big * r();
    c.strokeStyle = `rgb(${[r(), r(), .5 + (r() - .5) * .8].map(q => Math.round(q * 255)).join()})`; c.lineWidth = w;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const X = x + ox, Y = y + oy; if (X < -90 || Y < -90 || X > n + 90 || Y > n + 90) continue; c.beginPath(); c.moveTo(X - (Math.cos(a) * l) / 2, Y - (Math.sin(a) * l) / 2); c.lineTo(X + (Math.cos(a) * l) / 2, Y + (Math.sin(a) * l) / 2); c.stroke(); }
  }
  return v;
}

/* what build() reads of a map, so it can be sent to the worker in works.js. Here y is the game's own, nothing is turned around */
const plain = M => ({ art: 1, zones: M.zones || [], box: M.box, ...Object.fromEntries(['ground', 'bases', 'walls'].map(k => [k, M[k]])), paths: M.paths.map(({ pts, w, wide }) => ({ pts, w, wide })), camps: M.camps.map(({ type, x, y, r }) => ({ type, x, y, r })), towers: M.towers.map(({ kind, team, x, y }) => ({ kind, team, x, y })) });
const build = (M, opts, tools) => { const W = read(M, opts, tools); return { ...shapes(W, tools), box: boxOf(M), picture: opts && opts.picture === false ? null : picture(W, tools) }; };
root.Coast = { build, plain, brush, read, LOW, ZONES };
})(typeof window !== 'undefined' ? window : globalThis);
