/* Turns a game map into a Japanese city. It only reads what loadMap() in engine.js returns (walls, lanes, camps, brush), so any layout
   from the map generator works and the rules of the game never change. Drawing only.

   walls -> city blocks, cut into lots with one building each      lanes -> streets        jungle -> alleys       camps -> small squares
   brush -> smog (drawn by gfx.js)                                  river -> the railway between the two districts

   Every place has a district number from 0 (new town) to 1 (old town), see district(). Everything asks it what to look like.
   The buildings and props here are stand-ins. KIT is where finished models take over: add a name from assets/ and it is used instead.

   Units are game units. The map's y points down, the 3D world's y points up, so y is flipped once, in flip(). */
(function (root) {
const DEFAULT = { seed: 7, angle: 0, blend: 900, height: 1, lot: 330, props: 1, ring: true };
const KIT = {}; // for example { vending: 'vending_machine' }
const KINDS = ['store', 'cafe', 'mech', 'house']; // the textured buildings, pictures in assets/bld, made by people/Cameron/bld/make.py
const SIGNS = ['ラーメン', '酒', '茶', '本', '花', '薬', '湯', 'うどん', '喫茶', '寿司', '電気', '時計'];
const INK = { // the plain colours, before the mood is laid over them: [new town, old town]
  street: ['#6c7184', '#8a8388'], walk: ['#969ab0', '#a49a9a'], alley: ['#585d72', '#77706f'], square: ['#7f849c', '#a39a90'], base: ['#8489a2', '#989095'], rail: ['#6f6a70', '#7b7370'],
  wall: [['#9aa0ba', '#b4b2c4', '#8791b0', '#c0b6c0', '#7c84a2', '#a8adc2'], ['#86705f', '#a08a78', '#c9beb0', '#6f5d55', '#b5a796', '#7c6a60']],
  roof: [['#737990', '#7d8298', '#686e86'], ['#545c78', '#5f6580', '#4b536e']] };

/* ---------- shapes on paper. A shape is a list of [x, y] ---------- */
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mul = (c, k) => c.map(v => Math.min(1, v * k));
const flip = p => p.map(v => [v.x, -v.y]), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }, ccw = p => area(p) < 0 ? p.slice().reverse() : p;
const inside = (p, x, y) => { let r = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const clean = p => p.filter((v, i) => { const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length], d = len(a, b) || 1; return Math.abs((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) / d > 1; }); // real corners only
const mid = p => p.reduce((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length], [0, 0]);
const rect = (x, y, w, d, f = 0) => { const c = Math.cos(f), s = Math.sin(f); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); };
const ngon = (x, y, rad, n, t = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(t + i / n * 6.2832) * rad, y + Math.sin(t + i / n * 6.2832) * rad]);
/* the part of a shape on one side of a line */
function half(poly, nx, ny, c) {
  const C = root.ClipperLib, K = 10, B = 30000, ax = nx * c, ay = ny * c, tx = -ny, ty = nx, up = p => p.map(v => ({ X: Math.round(v[0] * K), Y: Math.round(v[1] * K) }));
  const big = [[ax + tx * B, ay + ty * B], [ax - tx * B, ay - ty * B], [ax - tx * B - nx * B, ay - ty * B - ny * B], [ax + tx * B - nx * B, ay + ty * B - ny * B]];
  const k = new C.Clipper(), out = new C.Paths(), nz = C.PolyFillType.pftNonZero; k.AddPath(up(poly), C.PolyType.ptSubject, true); k.AddPath(up(big), C.PolyType.ptClip, true); k.Execute(C.ClipType.ctIntersection, out, nz, nz);
  return out.map(p => ccw(p.map(v => [v.X / K, v.Y / K]))).filter(p => p.length > 2 && area(p) > 400); }
/* cut a block into lots, always across its longest side, until they are small enough */
function lots(poly, size, r) {
  const out = [];
  const go = (p, n) => {
    let best = null;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b); if (l < 40) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const q of p) { const u = q[0] * ux + q[1] * uy, v = -q[0] * uy + q[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A - 1) best = { A, ux, uy, u0, u1, v0, v1 }; }
    const w = best ? best.u1 - best.u0 : 0, h = best ? best.v1 - best.v0 : 0; if (!best || n > 6 || Math.max(w, h) < size * 1.45) { out.push(p); return; }
    const t = .5 + (r() - .5) * .16, nx = w >= h ? best.ux : -best.uy, ny = w >= h ? best.uy : best.ux, c = w >= h ? best.u0 + w * t : best.v0 + h * t, A = half(p, nx, ny, c), B = half(p, -nx, -ny, -c);
    if (!A.length || !B.length) { out.push(p); return; } for (const q of [...A, ...B]) go(clean(q), n + 1); };
  go(clean(poly), 0); return out; }

/* ---------- the city. Returns triangles by layer, smog outlines and finished props to place ---------- */
function build(M, opts, { Geo, rng, tri }) {
  const o = { ...DEFAULT, ...opts }, r = rng(o.seed * 7919 + 13), pick = a => a[Math.floor(r() * a.length) % a.length];
  const G = { ground: Geo(), stone: Geo(), solid: Geo(), glow: Geo(), sign: Geo(), pool: Geo() }, NO = [0, 0], props = []; for (const k of KINDS) G['bld_' + k] = Geo(); // one layer a kind, each with its own picture
  const gy = o.flat ? 1 : -1; // o.flat: the map came in turned around once already (world.js), so y here is the game's own. M.bld, M.off and what comes back in auto are in the game's own coordinates
  const an = o.angle * Math.PI / 180, ax = Math.cos(an), ay = Math.sin(an), hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233 + o.seed) * 43758.5453; return s - Math.floor(s); };
  const district = (x, y) => { const t = Math.max(0, Math.min(1, (x * ax + y * ay) / Math.max(1, o.blend) + .5)); return t * t * (3 - 2 * t); }, old = (x, y) => hash(Math.round(x), Math.round(y)) < district(x, y);

  /* plain pieces */
  const T = (g, a, b, c, col) => g.tri(a, b, c, NO, NO, NO, col, -2), Qd = (g, a, b, c, d, col) => { T(g, a, b, c, col); T(g, a, c, d, col); };
  const shade = (nx, ny) => .80 + .20 * (nx * -.45 + ny * -.89); // the side facing the player is the lightest
  function prism(g, p, z0, z1, col, top = col, taper = 1) {
    const c = mid(p), q = p.map(v => [c[0] + (v[0] - c[0]) * taper, c[1] + (v[1] - c[1]) * taper]);
    for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, a = p[i], b = p[j], l = len(a, b) || 1; Qd(g, [...a, z0], [...b, z0], [...q[j], z1], [...q[i], z1], mul(col, shade((b[1] - a[1]) / l, -(b[0] - a[0]) / l))); }
    for (const t of tri(q)) T(g, ...t.map(i => [...q[i], z1]), top); }
  const box = (g, x, y, z, w, d, h, f, col, top) => prism(g, rect(x, y, w, d, f), z, z + h, col, top || mul(col, 1.12));
  const pool = (x, y, rad, col) => { const p = rect(x, y, rad * 2, rad * 2), z = 7, c = hx(col); G.pool.tri([...p[0], z], [...p[1], z], [...p[2], z], [0, 0], [1, 0], [1, 1], c, -2); G.pool.tri([...p[0], z], [...p[2], z], [...p[3], z], [0, 0], [1, 1], [0, 1], c, -2); };
  const line = (g, a, b, w, z, col) => { const l = len(a, b) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; Qd(g, [a[0] + nx, a[1] + ny, z], [a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], col); };

  /* the ground is cut small, so each bit can be asphalt or paving: that is how the districts melt together */
  function cover(p, z, kind, size = 170) {
    const tint = INK[kind].map(hx);
    const put = (a, b, c, n) => {
      const L = [len(a, b), len(b, c), len(c, a)], m = Math.max(...L);
      if (m > size && n < 14) { const i = L.indexOf(m), [u, v, w] = i === 0 ? [a, b, c] : i === 1 ? [b, c, a] : [c, a, b], h = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; put(u, h, w, n + 1); put(h, v, w, n + 1); return; }
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, uv = v => [v[0] / 320, v[1] / 320];
      (old(x, y) ? G.stone : G.ground).tri([...a, z], [...b, z], [...c, z], uv(a), uv(b), uv(c), mul(mixc(tint[0], tint[1], district(x, y)), .97 + hash(x, y) * .06), -2); };
    for (const t of tri(p)) put(p[t[0]], p[t[1]], p[t[2]], 0); }
  const ground = M.ground.map(flip).map(ccw), walls = M.walls.map(flip).map(ccw), paths = M.paths.map(l => ({ w: l.w, pts: l.pts.map(v => [v.x, -v.y]) })), towers = M.towers.map(t => ({ ...t, y: -t.y })), river = M.river.map(flip).map(ccw);
  const pits = M.camps.filter(c => /pit|baron|dragon/.test(c.type)).map(c => ({ x: c.x, y: -c.y, r: c.r })), onRail = (x, y) => river.some(p => inside(p, x, y)), solid = (x, y) => walls.some(p => inside(p, x, y)) || !ground.some(p => inside(p, x, y));
  const laneD = (x, y) => Math.min(...paths.map(l => { let m = 1e9; for (let i = 0; i + 1 < l.pts.length; i++) { const a = l.pts[i], b = l.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m - l.w / 2; }));
  for (const p of ground) cover(p, 0, 'alley');
  for (const p of M.clear.map(flip).map(ccw)) cover(p, 2, 'square');
  for (const p of M.bases.map(flip).map(ccw)) cover(p, 3, 'base', 240);

  /* ---------- streets. A lane is walked in short steps: p the place, u the direction, s how far along ---------- */
  const steps = l => { const out = []; let run = 0; for (let i = 0; i + 1 < l.pts.length; i++) { const a = l.pts[i], b = l.pts[i + 1], d = len(a, b); if (d < 1) continue; const n = Math.max(1, Math.round(d / 130)); for (let k = 0; k < n; k++) out.push([[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], run + d * k / n]); run += d; } out.push([l.pts[l.pts.length - 1], run]);
    return out.map((c, i) => { const a = out[Math.max(0, i - 1)][0], b = out[Math.min(out.length - 1, i + 1)][0], d = len(a, b) || 1; return { p: c[0], u: [(b[0] - a[0]) / d, (b[1] - a[1]) / d], s: c[1] }; }); };
  const at = (c, off) => [c.p[0] - c.u[1] * off, c.p[1] + c.u[0] * off], white = hx('#c9cbd8');
  for (const l of paths) {
    const C = steps(l), W = l.w / 2, K = W - 74;
    for (let i = 0; i + 1 < C.length; i++) { const a = C[i], b = C[i + 1];
      cover(ccw([at(a, -K), at(b, -K), at(b, K), at(a, K)]), 4, 'street', 150); for (const s of [-1, 1]) cover(ccw([at(a, s * K), at(b, s * K), at(b, s * W), at(a, s * W)]), 4, 'walk', 150);
      const x = (a.p[0] + b.p[0]) / 2, y = (a.p[1] + b.p[1]) / 2; if (onRail(x, y) || old(x, y)) continue;
      if (i % 2) line(G.solid, a.p, b.p, 9, 6, white); for (const s of [-1, 1]) line(G.solid, at(a, s * (K - 16)), at(b, s * (K - 16)), 6, 6, white); }
    for (const t of towers) { // zebra crossings
      if (t.kind !== 'tower' || district(t.x, t.y) > .6) continue; let best = null; for (const c of C) { const d = Math.hypot(c.p[0] - t.x, c.p[1] - t.y); if (d < W + 60 && (!best || d < best.d)) best = { d, c }; } if (!best) continue;
      const c = best.c, on = (m, k) => [m[0] + c.u[0] * k, m[1] + c.u[1] * k]; for (let k = -K + 30; k < K - 20; k += 46) { const m = at(c, k); line(G.solid, on(m, -210), on(m, -110), 24, 6.5, white); } }
    let last = null; // lamps on both sides in turn, power poles with wires along one side
    for (let s = 260, side = 1; s < C[C.length - 1].s - 200; s += 430, side = -side) {
      const c = C.find(q => q.s >= s); if (!c || onRail(...c.p) || towers.some(t => Math.hypot(t.x - c.p[0], t.y - c.p[1]) < 260)) { last = null; continue; }
      const v = at(c, side * (W - 34)), f = Math.atan2(c.u[1], c.u[0]), post = hx('#4f546c');
      if (old(...v)) { box(G.solid, ...v, 0, 34, 34, 26, f, hx('#8d8a90')); box(G.solid, ...v, 26, 16, 16, 60, f, hx('#9a979c')); box(G.glow, ...v, 86, 30, 30, 30, f, hx('#ffd9a0')); prism(G.solid, rect(...v, 54, 54, f), 116, 140, hx('#7f7d86'), undefined, .2); pool(...v, 210, '#6b4a26'); }
      else { const q = at(c, side * (W - 110)); box(G.solid, ...v, 0, 10, 10, 285, f, post); line(G.solid, v, q, 8, 285, post); box(G.glow, ...q, 274, 40, 22, 8, f, hx('#f3ecff')); pool(...q, 300, '#4c4a72'); }
      if (side > 0) continue;
      const w = at(c, W - 8), top = 330, here = [-42, 0, 42].map(k => at(c, W - 8 + k)); box(G.solid, ...w, 0, 15, 15, top + 40, f, hx('#6d6468')); box(G.solid, ...w, top, 8, 100, 8, f, hx('#5d565c')); if (r() < .5) prism(G.solid, ngon(w[0] + 18, w[1], 17, 6), top - 70, top - 20, hx('#7d8296'));
      if (last) here.forEach((b, i) => { const a = last[i]; let p = null; for (let k = 0; k <= 6; k++) { const t = k / 6, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, top + 10 - Math.sin(t * Math.PI) * 46]; if (p) Qd(G.solid, [p[0], p[1] - 1.6, p[2]], [q[0], q[1] - 1.6, q[2]], [q[0], q[1] + 1.6, q[2]], [p[0], p[1] + 1.6, p[2]], hx('#343848')); p = q; } });
      last = here; } }

  /* ---------- the railway, where the river was. Flat on the ground, so nobody trips over it ----------
     City maps say where their tracks are (rail, from mapgen.js): those run straight across both streets and out of the map, and trains use them */
  const raw = M.gen && M.gen.raw.rail, rail = raw && !raw.along ? raw : null, tracks = [], reach = M.box.y1 + 2600;
  if (rail) { for (const p of river) cover(p, 5, 'rail', 170); const iron = hx('#b9bccb'), wood = hx('#6a5a54'), deck = hx('#8a8a96'), stop = hx('#c9b27a');
    for (const t of rail.tracks) { const x = t.at, on = y => solid(x, y) ? 2 : laneD(x, y) < 0 ? 1 : 0; let lo = 1e9, hi = -1e9;
      for (let y = -reach; y < reach; y += 60) { const k = on(y); if (k < 2) { lo = Math.min(lo, y); hi = Math.max(hi, y); } if (k === 1) Qd(G.solid, [x - 78, y, 7], [x + 78, y, 7], [x + 78, y + 60, 7], [x - 78, y + 60, 7], deck); else box(G.solid, x, y + 14, k ? -2 : 5, 124, 18, k ? 8 : 4, 0, wood); for (const e of [-42, 42]) line(G.solid, [x + e, y], [x + e, y + 60], 8, 12, iron); }
      tracks.push({ x, dir: -t.dir, lo, hi }); }
    for (const l of paths) { const C = steps(l); for (const c of C) { if (Math.abs(c.p[0]) > 66) continue; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (rail.half + 60), y = c.p[1] + sy * (l.w / 2 - 30); // a crossing: posts with lamps, and a stop line
          box(G.solid, x, y, 0, 14, 14, 190, 0, hx('#d0cdd2')); for (const z of [60, 120]) box(G.solid, x, y, z, 15, 15, 24, 0, hx('#5a5664')); box(G.solid, x, y, 190, 70, 10, 26, 0, hx('#4a4a5c')); } for (const sx of [-1, 1]) line(G.solid, [sx * (rail.half + 40), c.p[1] - l.w / 2 + 80], [sx * (rail.half + 40), c.p[1] + l.w / 2 - 80], 16, 8, stop); break; } } }
  else for (const p of river) {
    cover(p, 5, 'rail', 170); const ys = p.map(v => v[1]), y1 = Math.max(...ys), pts = [];
    for (let y = Math.min(...ys) + 20; y < y1; y += 60) { const xs = []; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k]; if (a[1] > y !== b[1] > y) xs.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]); } if (xs.length > 1) pts.push([(Math.min(...xs) + Math.max(...xs)) / 2, y]); }
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; if (pits.some(c => Math.hypot(a[0] - c.x, a[1] - c.y) < c.r * .8) || solid(...a)) continue; const street = laneD(...a) < 0;
      for (const t of [-105, 105]) { if (street) Qd(G.solid, [a[0] + t - 60, a[1], 7], [a[0] + t + 60, a[1], 7], [b[0] + t + 60, b[1], 7], [b[0] + t - 60, b[1], 7], hx('#8a8a96')); else box(G.solid, a[0] + t, a[1] + 14, 4, 104, 17, 5, 0, hx('#6a5a54')); for (const e of [-34, 34]) line(G.solid, [a[0] + t + e, a[1]], [b[0] + t + e, b[1]], 7, 12, hx('#b9bccb')); } } }
  const torii = (x, y, f, k = 1) => { const red = hx('#b8584c'), c = Math.cos(f), s = Math.sin(f); for (const e of [-1, 1]) prism(G.solid, ngon(x + c * 130 * k * e, y + s * 130 * k * e, 15 * k, 8), 0, 270 * k, red, red, .85);
    box(G.solid, x, y, 205 * k, 300 * k, 14 * k, 18 * k, f, red); box(G.solid, x, y, 262 * k, 350 * k, 24 * k, 20 * k, f, red); box(G.solid, x, y, 282 * k, 390 * k, 32 * k, 14 * k, f, hx('#4a4152')); };
  for (const c of pits) { if (!rail) cover(ngon(c.x, c.y, c.r * .8, 12), 8, 'square'); for (const e of [-1, 1]) if (rail) torii(c.x, c.y + c.r * .88 * e, 0, .95); else torii(c.x + c.r * .78 * e, c.y, Math.PI / 2, 1.1); }

  /* ---------- buildings. ring is set for the ones around the map, and is how tall they may be ---------- */
  const open = (x, y) => { let d = 0; while (d < 900 && !solid(x, y + d)) d += 45; return d; };
  function house(p, ring) {
    const c = mid(p), isOld = hash(c[0], c[1]) < district(...c), rad = Math.min(...p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (len(a, b) || 1); }));
    /* never hide more than half of the alley behind it. The camera looks down, so a wall covers about two thirds of its own height */
    const cap = ring || Math.max(170, open(c[0], Math.max(...p.map(v => v[1])) + 30) * .72), h = Math.min(isOld ? 165 : ring > 300 ? ring : pick([190, 250, 330, 410]), cap) * o.height, base = hx(pick(INK.wall[isOld ? 1 : 0]));
    const sides = p.map((a, i) => { const b = p[(i + 1) % p.length], l = len(a, b), u = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)], n = [u[1], -u[0]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ok = l > 70 && (ring ? n[1] < -.3 : !solid(m[0] + n[0] * 45, m[1] + n[1] * 45)); return { a, l, u, n, ok, lane: ok && laneD(m[0] + n[0] * 60, m[1] + n[1] * 60) < 60 }; });
    const on = (s, t, out, z) => [s.a[0] + s.u[0] * t + s.n[0] * out, s.a[1] + s.u[1] * t + s.n[1] * out, z], flat = (s, t, out) => on(s, t, out, 0).slice(0, 2);
    const panel = (g, s, t0, t1, z0, z1, out, col) => Qd(g, on(s, t0, out, z0), on(s, t1, out, z0), on(s, t1, out, z1), on(s, t0, out, z1), col), slab = (g, s, t0, t1, z0, z1, deep, col) => prism(g, ccw([flat(s, t0, 0), flat(s, t1, 0), flat(s, t1, deep), flat(s, t0, deep)]), z0, z1, col);
    prism(G.solid, p, -2, h, base, hx(pick(INK.roof[isOld ? 1 : 0])));
    if (isOld) oldHouse(); else newHouse();
    if (!ring) clutter();

    /* tiled roof with deep eaves, dark posts, paper windows */
    function oldHouse() {
      const roof = hx(pick(INK.roof[1])), wood = hx('#4d4247'), to = (kx, ky = kx) => p.map(v => [c[0] + (v[0] - c[0]) * kx, c[1] + (v[1] - c[1]) * ky]), e = to(1 + 26 / Math.max(60, rad)), q = to(.42), rise = Math.min(110, rad * .75);
      const L = (v, w, t) => [v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t, h - 12 + (rise + 12) * t];
      for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, col = mul(roof, .7 + .45 * Math.max(0, shade(...sides[i].n) - .4)); for (let b = 0; b < 4; b++) Qd(G.solid, L(e[i], q[i], b / 4), L(e[j], q[j], b / 4), L(e[j], q[j], (b + 1) / 4), L(e[i], q[i], (b + 1) / 4), mul(col, b % 2 ? 1.08 : .96)); Qd(G.solid, [...e[i], h - 22], [...e[j], h - 22], [...e[j], h - 12], [...e[i], h - 12], mul(roof, .7)); }
      for (const t of tri(q)) T(G.solid, ...t.map(i => [...q[i], h + rise]), mul(roof, 1.12)); prism(G.solid, to(.1, .34), h + rise, h + rise + 12, mul(roof, 1.3));
      for (const s of sides) { if (!s.ok) continue; const n = Math.max(1, Math.round(s.l / 82)), w = s.l / n, door = Math.floor(r() * n);
        for (let i = 0; i <= n; i++) panel(G.solid, s, Math.max(0, i * w - 4), Math.min(s.l, i * w + 4), 0, h - 14, 1.5, wood); panel(G.solid, s, 0, s.l, 0, 26, 1.2, hx('#77727a'));
        for (let i = 0; i < n; i++) { const lit = r() < (s.lane ? .75 : .5), t0 = i * w + 10, t1 = (i + 1) * w - 10, z0 = i === door ? 8 : 52; panel(lit ? G.glow : G.solid, s, t0, t1, z0, 122, 1.8, hx(lit ? pick(['#f3cf98', '#f7dcae', '#e8bf8a']) : '#8d8580'));
          for (let k = 1; k < 3; k++) { const t = t0 + (t1 - t0) * k / 3; panel(G.solid, s, t - 1.5, t + 1.5, z0, 122, 2.6, wood); } panel(G.solid, s, t0, t1, 86, 89, 2.6, wood);
          if (i === door && lit) { panel(G.solid, s, t0, t1, 96, 128, 12, hx(pick(['#5f6ea0', '#9a5f5f', '#68808a', '#7a6a94']))); pool(...flat(s, (t0 + t1) / 2, 70), 130, '#5a3f22'); } }
        if (s.lane || r() < .4) prism(G.glow, ngon(...flat(s, (door + .5) * w + 46, 22), 13, 8), 92, 128, hx(pick(['#e8a08a', '#f0c9a0']))); } }

    /* flat roof with machines on it, rows of windows, shopfronts and signs toward the streets */
    function newHouse() {
      const lip = p.map(v => [c[0] + (v[0] - c[0]) * .94, c[1] + (v[1] - c[1]) * .94]); for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; Qd(G.solid, [...p[i], h], [...p[j], h], [...p[j], h + 16], [...p[i], h + 16], mul(base, shade(...sides[i].n) * 1.05)); Qd(G.solid, [...p[i], h + 16], [...p[j], h + 16], [...lip[j], h + 16], [...lip[i], h + 16], mul(base, 1.15)); }
      for (let i = 0; i < 3; i++) { const a = r() * 6.28; if (r() < .7) box(G.solid, c[0] + Math.cos(a) * rad * .5, c[1] + Math.sin(a) * rad * .5, h, 44, 32, 26, r() < .5 ? 0 : 1.57, hx('#a9adbf')); } if (r() < .22 && rad > 90) prism(G.solid, ngon(...c, 34, 8), h + 14, h + 80, hx('#9197ac'));
      for (const s of sides) { if (!s.ok) continue; const shop = s.lane || r() < .35, n = Math.max(1, Math.floor(s.l / 76)), w = s.l / n, lit0 = r() < .85; let z = 46;
        if (shop) { panel(lit0 ? G.glow : G.solid, s, 16, s.l - 16, 20, 128, 1.6, hx(lit0 ? pick(['#f2e3c4', '#dfe6f5', '#f0d3b0', '#d5e3ea']) : '#5e6480')); for (let i = 1; i < n; i++) panel(G.solid, s, i * w - 3, i * w + 3, 20, 128, 2.4, hx('#4c526a')); slab(G.solid, s, 8, s.l - 8, 134, 146, 34, hx(pick(['#8c6f8c', '#6f86a8', '#a0806f', '#6f9490', '#8a8fb4']))); if (lit0) for (let t = 90; t < s.l; t += 190) pool(...flat(s, Math.min(t, s.l - 40), 80), 170, '#35313c'); z = 168; }
        for (; z + 62 < h; z += 92) for (let i = 0; i < n; i++) { if (r() < .12) continue; const lit = r() < .42; panel(lit ? G.glow : G.solid, s, i * w + 13, (i + 1) * w - 13, z, z + 54, 1.6, hx(lit ? pick(['#f1dcae', '#e6e3ee', '#cfdcf2']) : pick(['#4d5574', '#566083']))); }
        if (s.lane && h > 230 && r() < .75) { // a tall sign standing out from the wall, readable from both sides
          const t = 30 + r() * (s.l - 60), k = Math.floor(r() * SIGNS.length), z0 = 160, z1 = Math.min(h - 6, 290), N = SIGNS.length, u0 = k / N + .002, u1 = (k + 1) / N - .002, wh = [1, 1, 1]; slab(G.solid, s, t - 6, t + 6, z0, z1, 48, hx('#5b6180'));
          for (const e of [-7, 7]) { const A = on(s, t + e, 2, z0), B = on(s, t + e, 48, z0), [l, g] = e < 0 ? [B, A] : [A, B], up = v => [v[0], v[1], z1]; G.sign.tri(l, g, up(g), [u0, 0], [u1, 0], [u1, 1], wh, -2); G.sign.tri(l, up(g), up(l), [u0, 0], [u1, 1], [u0, 1], wh, -2); } }
        else if (shop && s.l > 130) panel(G.glow, s, s.l * .25, s.l * .75, 150, Math.min(h - 4, 176), 35, hx(pick(['#cfd6f0', '#e9cfae', '#d8c6e6', '#bfdcdc']))); } }

    /* things standing against the walls in the alleys */
    function clutter() {
      for (const s of sides) { if (!s.ok || s.lane || s.l < 130 || r() > .62 * o.props) continue; const t = 45 + r() * (s.l - 90), m = flat(s, t, 22), f = Math.atan2(s.u[1], s.u[0]), what = isOld ? pick(['pots', 'crates', 'lantern']) : pick(['vending', 'vending', 'bins', 'ac']);
        if (KIT[what]) props.push({ asset: KIT[what], x: m[0], y: m[1], face: f + Math.PI });
        else if (what === 'vending') for (let i = 0; i < (s.l > 230 ? 2 : 1); i++) { const k = t + i * 64; box(G.solid, ...flat(s, k, 22), 0, 58, 40, 138, f, hx(pick(['#b9c2dc', '#a56d6d', '#6c86b4']))); panel(G.glow, s, k - 24, k + 24, 58, 126, 43, hx('#e9f0ff')); pool(...flat(s, k, 110), 170, '#2e3550'); }
        else if (what === 'bins') for (let i = 0; i < 3; i++) prism(G.solid, ngon(...flat(s, t + i * 34 - 30, 20), 15, 7), 0, 48, hx(['#7d8a9c', '#8a7d86', '#7f9488'][i]));
        else if (what === 'ac') for (let i = 0; i < 2; i++) box(G.solid, ...flat(s, t, 14), 60 + i * 60, 52, 26, 36, f, hx('#b6bacb'));
        else if (what === 'pots') for (let i = 0; i < 3; i++) { const v = flat(s, t + i * 36 - 36, 18); prism(G.solid, ngon(...v, 11, 6), 0, 22, hx('#8f6b5c')); prism(G.solid, ngon(...v, 18, 6), 22, 54 + r() * 20, hx(pick(['#6d8a70', '#7c957a', '#8a8fb0'])), undefined, .3); }
        else if (what === 'crates') { box(G.solid, ...m, 0, 46, 38, 32, f, hx('#9a8069')); box(G.solid, ...m, 32, 40, 34, 28, f + .2, hx('#8c735e')); }
        else { prism(G.glow, ngon(...m, 15, 8), 96, 138, hx('#eeb794')); pool(...m, 170, '#5a3a24'); } } } }
  /* ---------- kit buildings: store, cafe, mech and house, from their pictures. o.kit = { json, ready } comes from world.js (json is assets/bld/bld.json), without it they are plain boxes.
     x, y the middle, w along the front, l deep, h the wall, f where the front faces, mir flips the pictures left to right, z0 what it stands on.
     A wall picture is cut in three: the left edge, a middle that repeats as often as fits, the right edge. So a wider store gets more windows, not fatter ones ---------- */
  const KJ = (o.kit && o.kit.json) || {}, KR = !!(o.kit && o.kit.ready), PLAIN = { store: '#a8adc2', cafe: '#b5a796', mech: '#9a7468', house: '#6f5d55' };
  const natural = k => KJ[k] || { w: 300, l: 300, h: 220, roof: k === 'house' ? 'gable' : 'flat', rise: k === 'house' ? 110 : 0, eave: 20 };
  function kit(k, x, y, w, l, h, f, mir, z0 = 0) {
    const D = natural(k), tx = KR && KJ[k] && KJ[k].atlas ? KJ[k] : null, gt = tx ? G['bld_' + k] : G.solid, gs = G.solid, s = h / (D.h || 220), nf = [Math.cos(f), Math.sin(f)], R = [-nf[1], nf[0]], hl = l / 2, white = [1, 1, 1], tint = tx ? white : hx(PLAIN[k] || '#a0a0b0');
    const P = (a, b) => [x + nf[0] * a + R[0] * b, y + nf[1] * a + R[1] * b], uv = (px, py) => tx ? [px / tx.atlas[0], 1 - py / tx.atlas[1]] : NO, face = (g, A, B, C, E, ta, tb, tc, te, col) => { g.tri(A, B, C, ta, tb, tc, col, -2); g.tri(A, C, E, ta, tc, te, col, -2); };
    const out = [P(hl, -w / 2), P(hl, w / 2), P(-hl, w / 2), P(-hl, -w / 2)], lips = []; // front left, front right, back right, back left: each wall runs from its left to its right, seen from outside
    for (let i = 0; i < 4; i++) { const a = out[i], b = out[(i + 1) % 4], L = len(a, b) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], col = mul(tint, shade(d[1], -d[0])), S = tx && tx[i % 2 ? 'side' : 'front'];
      if (!S) { face(gs, [...a, z0], [...b, z0], [...b, z0 + h], [...a, z0 + h], NO, NO, NO, NO, col); lips.push(0); continue; }
      const [x0, y0, x1, y1] = S.rect, ky = h / Math.max(1, y1 - y0 - (S.top || 0)), zt = z0 + (y1 - y0) * ky, [c0, c1] = S.cut || [x0, x1], eL = (c0 - x0) * ky, eR = (x1 - c1) * ky, m = (c1 - c0) * ky, n = Math.max(1, Math.round((L - eL - eR) / Math.max(1, m))); lips.push(zt - z0 - h);
      let parts = !S.cut || m < 1 || L < eL + eR + m * .4 ? [[x0, x1, L]] : [[x0, c0, eL], ...Array(n).fill([c0, c1, (L - eL - eR) / n]), [c1, x1, eR]]; if (mir !== (i === 3)) parts = parts.reverse().map(([p, q, t]) => [q, p, t]); // the left end of a side picture is the front, so the left side wall (back to front) turns it round
      let t = 0; for (const [p, q, wd] of parts) { const A = [a[0] + d[0] * t, a[1] + d[1] * t], B = [a[0] + d[0] * (t + wd), a[1] + d[1] * (t + wd)]; face(gt, [...A, z0], [...B, z0], [...B, zt], [...A, zt], uv(p, y1), uv(q, y1), uv(q, y0), uv(p, y0), col); t += wd; } }
    const lip = Math.min(...lips), roofZ = z0 + h + (lip > 2 ? lip * .45 : 0);
    if (D.roof !== 'gable') { // flat roof, sunk a little behind the lip when the picture has one, with the lip given some thickness
      const top = tx && D.top ? D.top : hx('#737990'), e = Math.min(6, w / 8, l / 8), inn = [P(hl - e, -w / 2 + e), P(hl - e, w / 2 - e), P(-hl + e, w / 2 - e), P(-hl + e, -w / 2 + e)];
      face(gs, [...inn[0], roofZ], [...inn[1], roofZ], [...inn[2], roofZ], [...inn[3], roofZ], NO, NO, NO, NO, top);
      if (lip > 2) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, zt = z0 + h + lips[i]; face(gs, [...inn[i], roofZ], [...inn[j], roofZ], [...inn[j], zt], [...inn[i], zt], NO, NO, NO, NO, mul(top, .78)); face(gs, [...out[i], zt], [...out[j], zt], [...inn[j], zt], [...inn[i], zt], NO, NO, NO, NO, mul(top, 1.12)); } }
    else { // the house: a tiled roof with its ridge along the front, hanging out past the walls, and the triangle ends over the sides
      const rise = (D.rise || 0) * s, e = (D.eave || 0) * s, sl = rise / Math.max(1, hl), zE = z0 + h - e * sl, zR = z0 + h + rise, RT = tx && tx.roofTex, B0 = -w / 2 - e, B1 = w / 2 + e, SL = Math.hypot(hl + e, zR - zE);
      for (const sd of [1, -1]) { const col = mul(RT ? white : hx('#545c78'), shade(nf[0] * sd, nf[1] * sd) * .96), at = (k2, b) => [...P(sd * (hl + e) * (1 - k2), b), zE + (zR - zE) * k2];
        if (!RT) { face(gs, at(0, B0), at(0, B1), at(1, B1), at(1, B0), NO, NO, NO, NO, col); continue; }
        const [rx0, ry0, rx1, ry1] = RT.rect, [tw, th] = (RT.tile || [100, 100]).map(v => Math.max(10, v * s)), nu = Math.ceil((B1 - B0) / tw - .01), nv = Math.ceil(SL / th - .01); // the patch repeats, eave at its bottom
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const b0 = B0 + i * tw, b1 = Math.min(B1, b0 + tw), v0 = j * th, v1 = Math.min(SL, v0 + th), U = b => rx0 + (rx1 - rx0) * (b - b0) / tw, V = v => ry1 - (ry1 - ry0) * (v - v0) / th;
          face(gt, at(v0 / SL, b0), at(v0 / SL, b1), at(v1 / SL, b1), at(v1 / SL, b0), uv(U(b0), V(v0)), uv(U(b1), V(v0)), uv(U(b1), V(v1)), uv(U(b0), V(v1)), col); } }
      const GB = tx && tx.gable; for (const sd of [1, -1]) { const col = mul(GB ? white : tint, shade(R[0] * sd, R[1] * sd)), A = [...P(sd * hl, sd * w / 2), z0 + h], B = [...P(-sd * hl, sd * w / 2), z0 + h], C = [...P(0, sd * w / 2), zR];
        if (!GB) { gs.tri(A, B, C, NO, NO, NO, col, -2); continue; } const [gx0, gy0, gx1, gy1] = GB.rect, fl = mir !== (sd < 0), L0 = fl ? gx1 : gx0, L1 = fl ? gx0 : gx1; gt.tri(A, B, C, uv(L0, gy1), uv(L1, gy1), uv((gx0 + gx1) / 2, gy0), col, -2); } }
    const SG = tx && D.sign; if (SG && SG.rect) { // the mechanic's sign board on two posts. Never flipped, so it always reads
      const sw0 = SG.w * s, sw = Math.min(sw0, w * .96), sh = SG.h * s * sw / Math.max(1, sw0), z1 = roofZ + (SG.lift || 0) * s, a0 = hl - Math.min(l * .25, 30 * s), bs = Math.max(0, Math.min(w * .15, w / 2 - sw / 2)) * (mir ? -1 : 1) /* about two thirds across the front */, dark = hx('#3b3a44'), [sx0, sy0, sx1, sy1] = SG.rect;
      for (const b of [-.3, .3]) box(gs, ...P(a0, bs + sw * b), roofZ - 2, 9 * s, 9 * s, z1 - roofZ + 6, f, dark); box(gs, ...P(a0, bs), z1, 6, sw, sh, f, dark);
      for (const sd of [1, -1]) { const aa = a0 + sd * 3.4, A = P(aa, bs - sd * sw / 2), B = P(aa, bs + sd * sw / 2); face(gt, [...A, z1], [...B, z1], [...B, z1 + sh], [...A, z1 + sh], uv(sx0, sy1), uv(sx1, sy1), uv(sx1, sy0), uv(sx0, sy0), mul(white, shade(nf[0] * sd, nf[1] * sd))); } } }

  /* the biggest rectangle that fits in a lot, lined up with one of its sides, gap away from its edges. u, v its directions, A and B how long it is along them */
  function fit(p, gap = 12) { const c = mid(p); let best = null;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = len(a, b); if (L < 40) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [-u[1], u[0]]; let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9;
      for (const q of p) { const s = (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1], t = (q[0] - c[0]) * v[0] + (q[1] - c[1]) * v[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
      const sm = (s0 + s1) / 2, tm = (t0 + t1) / 2, at = (s, t) => [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t], ok = e => { const xa = sm - e[0] - gap, xb = sm + e[1] + gap, ya = tm - e[2] - gap, yb = tm + e[3] + gap; return [[xa, ya], [xb, ya], [xb, yb], [xa, yb], [(xa + xb) / 2, ya], [(xa + xb) / 2, yb], [xa, (ya + yb) / 2], [xb, (ya + yb) / 2]].every(q => inside(p, ...at(...q))); };
      const most = [(s1 - s0) / 2 - gap, (t1 - t0) / 2 - gap]; if (most[0] < 20 || most[1] < 20) continue; let lo = 0, hi = 1; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (ok([most[0] * m, most[0] * m, most[1] * m, most[1] * m])) lo = m; else hi = m; } if (lo <= 0) continue;
      const e = [most[0] * lo, most[0] * lo, most[1] * lo, most[1] * lo]; for (let round = 0; round < 2; round++) for (let j = 0; j < 4; j++) { let g0 = e[j], g1 = most[j >> 1] * 2; for (let k = 0; k < 9; k++) { const m = (g0 + g1) / 2, t = e.slice(); t[j] = m; if (ok(t)) g0 = m; else g1 = m; } e[j] = g0; } // then each side grows on its own, so a lot that is not quite square still gets filled
      const A = (e[0] + e[1]) / 2, B = (e[2] + e[3]) / 2, mc = at(sm + (e[1] - e[0]) / 2, tm + (e[3] - e[2]) / 2);
      if (!best || A * B > best.A * best.B / 4) best = { x: mc[0], y: mc[1], A: A * 2, B: B * 2, u, v }; }
    return best; }
  /* what is left of a lot once the hand buildings are taken out of it. A building inside it would leave a hole, so the lot is cut in two through it first */
  function rest(p, cuts, n = 0) { const C = root.ClipperLib, K = 10, up = q => q.map(v => ({ X: Math.round(v[0] * K), Y: Math.round(v[1] * K) })), k = new C.Clipper(), got = new C.Paths(), nz = C.PolyFillType.pftNonZero; k.AddPath(up(p), C.PolyType.ptSubject, true); k.AddPaths(cuts.map(up), C.PolyType.ptClip, true); k.Execute(C.ClipType.ctDifference, got, nz, nz);
    const holes = got.filter(q => !C.Clipper.Orientation(q)); if (holes.length && n < 4) { const cx = holes[0].reduce((s, v) => s + v.X / K, 0) / holes[0].length; return [...half(p, 1, 0, cx), ...half(p, -1, 0, -cx)].flatMap(q => rest(q, cuts, n + 1)); }
    return got.filter(q => C.Clipper.Orientation(q)).map(q => ccw(q.map(v => [v.X / K, v.Y / K]))).filter(q => q.length > 2 && area(q) > 1500); }
  const box2 = q => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); y0 = Math.min(y0, v[1]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); } return [x0, y0, x1, y1]; };
  const hands = (M.bld || []).map(b => ({ ...b, y: b.y * gy, f: b.f * gy })), feet = hands.map(b => { const q = rect(b.x, b.y, b.l, b.w, b.f); return { q, bb: box2(q) }; }), offs = new Set(M.off || []), auto = [];
  for (const b of hands) kit(b.k, b.x, b.y, b.w, b.l, b.h, b.f, !!b.mir);
  /* a lot: empty when it is in M.off (a low wall round plain ground), only what is around a hand building when one stands on it, else a kit building facing its nearest street on a low base filling the rest */
  /* cut a lot in two across its longest side, for an L shaped lot no single building fits well */
  const split = p => { let L = 0, u = [1, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b); if (l > L) { L = l; u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } } const ds = p.map(v => v[0] * u[0] + v[1] * u[1]), c = (Math.min(...ds) + Math.max(...ds)) / 2; return [...half(p, u[0], u[1], c), ...half(p, -u[0], -u[1], -c)]; };
  function lot(p, deep = 0) { const c = mid(p), key = Math.round(c[0] / 10) + ',' + Math.round(c[1] * gy / 10), isOld = hash(c[0], c[1]) < district(...c), base = hx(INK.wall[isOld ? 1 : 0][Math.floor(hash(c[1], c[0]) * 6) % 6]), pave = mul(mixc(hx(INK.walk[0]), hx(INK.walk[1]), district(...c)), .9);
    if (offs.has(key)) { cover(p, 1, 'square'); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = len(a, b) || 1, q = [-(b[1] - a[1]) / L * 12, (b[0] - a[0]) / L * 12]; prism(G.solid, ccw([a, b, [b[0] + q[0], b[1] + q[1]], [a[0] + q[0], a[1] + q[1]]]), 0, 40, base); } return; }
    const bb = box2(p), near = feet.filter(F => F.bb[0] < bb[2] && F.bb[2] > bb[0] && F.bb[1] < bb[3] && F.bb[3] > bb[1]).map(F => F.q), left = near.length ? rest(p, near) : null;
    if (left && Math.abs(left.reduce((s, q) => s + area(q), 0) - area(p)) > 300) { for (const q of left) prism(G.solid, q, -2, 30, base, mul(base, 1.1)); return; }
    const F = fit(p); if ((!F || F.A * F.B < area(p) * .45) && deep < 2 && area(p) > 40000) { const q = split(p); if (q.length > 1) { for (const k of q) lot(clean(k), deep + 1); return; } } if (!F || Math.min(F.A, F.B) < 90 || F.A * F.B < 14000) { prism(G.solid, p, -2, 30, base, mul(base, 1.1)); return; }
    let best = null; for (const [nx, ny, dep, wid] of [[F.u[0], F.u[1], F.A, F.B], [-F.u[0], -F.u[1], F.A, F.B], [F.v[0], F.v[1], F.B, F.A], [-F.v[0], -F.v[1], F.B, F.A]]) { const mx = F.x + nx * (dep / 2 + 60), my = F.y + ny * (dep / 2 + 60), sc = laneD(mx, my) + (solid(mx, my) ? 5000 : 0) + ny * 120; if (!best || sc < best.sc) best = { sc, nx, ny, dep, wid }; } // the camera looks from -y, so that side wins a tie
    const hk = hash(c[0] * 1.3 + 5, c[1] * .7 - 3), k = isOld ? (hk < .78 ? 'house' : hk < .9 ? 'cafe' : 'store') : hk < .36 ? 'store' : hk < .68 ? 'cafe' : hk < .94 ? 'mech' : 'house', D = natural(k);
    const cap = Math.max(170, open(c[0], Math.max(...p.map(v => v[1])) + 30) * .72), over = 1 + .4 * (D.roof === 'gable' ? D.rise || 0 : 0) / D.h /* a roof hides less than a wall */, fitK = Math.max(.85, Math.min(1, best.wid / (D.w || 300), best.dep / (D.l || 300))) /* a picture bigger than the lot comes down in size a little, the rest is done by repeating less of the middle */, h = Math.max(60, Math.min(D.h * fitK * (.92 + hash(c[1], c[0] + 1) * .16), cap / over) * o.height), f = Math.atan2(best.ny, best.nx);
    prism(G.solid, p, -2, 10, base, pave); kit(k, F.x, F.y, best.wid, best.dep, h, f, false, 10);
    auto.push({ key, k, x: Math.round(F.x * 10) / 10, y: Math.round(F.y * gy * 10) / 10, w: Math.round(best.wid), l: Math.round(best.dep), h: Math.round(h), a: Math.round(f * gy * 180 / Math.PI) }); }
  /* each block is cut with its own dice, so changing one block never moves the lots of another */
  const bare = M.gen && M.gen.walls && M.gen.T ? M.gen.walls.map(q => ccw(q.map(v => { const t = M.gen.T(v); return [t.x, t.y * gy]; }))) : walls; // the walls before any hand building joined them, so lots stay where they are when one is added or moved
  let count = 0; for (const w of bare) { const m = mid(w), seed = Math.round(Math.abs(area(w)) / 100) * 31 + Math.round(m[0]) * 7 + Math.round(m[1]) * 131; for (const p of lots(w, o.lot, rng(seed))) { lot(p); count++; } }

  /* the city goes on around the map: tall behind it, low in front, so nothing hides a lane */
  if (o.ring) for (const g of ground) { const p = clean(g), done = []; let carry = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b); if (l < 1) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]]; let s = carry;
      for (; s < l; s += 330) for (let row = 0; row < 3; row++) { const d = 190 + row * 350, x = a[0] + u[0] * s + n[0] * d, y = a[1] + u[1] * s + n[1] * d, q = ccw(rect(x, y, 300, 310, Math.atan2(u[1], u[0]))); if (done.some(v => Math.hypot(v[0] - x, v[1] - y) < 290) || q.some(v => ground.some(h => inside(h, ...v))) || (rail && Math.abs(x) < rail.half + 130)) continue; done.push([x, y]); house(q, n[1] < -.25 ? 120 + row * 10 : n[1] < .25 ? 200 + row * 60 : 330 + row * 170 + r() * 160); count++; }
      carry = s - l; } }

  /* ---------- towers: a signal mast in the new town, a small pagoda in the old one ---------- */
  /* with o.towers off they are left out of the city and handed back one by one, standing at 0, 0, so the game can take one away when it falls */
  const apart = []; for (const t of towers) { const k = t.kind === 'nexus' ? 1.9 : t.kind === 'inhib' ? .8 : 1.25, lamp = hx(t.team ? '#ff8a7a' : '#8fb4ff'), x = o.towers === false ? 0 : t.x, y = o.towers === false ? 0 : t.y, T0 = o.towers === false ? { solid: Geo(), glow: Geo() } : G; pool(t.x, t.y, 330 * k, t.team ? '#5a2a2a' : '#2a3a62'); if (T0 !== G) apart.push({ x: t.x, y: t.y, layers: T0 });
    if (district(t.x, t.y) < .5) { prism(T0.solid, ngon(x, y, 62 * k, 8, .39), 0, 26, hx('#7c819a')); prism(T0.solid, ngon(x, y, 34 * k, 6), 26, 190 * k, hx('#a3a8bf'), undefined, .55); prism(T0.glow, ngon(x, y, 33 * k, 8), 190 * k, 214 * k, lamp); prism(T0.solid, ngon(x, y, 40 * k, 8), 214 * k, 224 * k, hx('#6c728c')); prism(T0.solid, ngon(x, y, 5 * k, 5), 224 * k, 290 * k, hx('#6c728c')); continue; }
    prism(T0.solid, ngon(x, y, 62 * k, 8, .39), 0, 26, hx('#8d888c')); let z = 26; for (let i = 0; i < 3; i++) { const w = (70 - i * 14) * k; box(T0.solid, x, y, z, w, w, 46 * k, 0, hx('#9a7468')); box(T0.glow, x, y, z + 14 * k, w + 2, w + 2, 18 * k, 0, lamp, lamp); z += 46 * k; prism(T0.solid, rect(x, y, w * 1.75, w * 1.75), z, z + 24 * k, hx('#535b78'), undefined, .5); z += 20 * k; } prism(T0.solid, ngon(x, y, 4 * k, 5), z, z + 46 * k, hx('#b59a6a')); }
  const far = 24000; Qd(G.solid, [-far, -far, -14], [far, -far, -14], [far, far, -14], [-far, far, -14], hx('#4f5468'));
  /* ---------- the train: three cars with flat roofs you can stand on. Its middle is at 0, 0 and it drives toward +y ---------- */
  const TR = { solid: Geo(), glow: Geo(), pool: Geo(), lamp: Geo() }, car = { w: 150, l: 480, gap: 26, n: 3, top: 150 }, body = hx('#c3c6d6'), band = hx('#7d86c4'), dark = hx('#454a63'); car.len = car.n * car.l + (car.n - 1) * car.gap;
  for (let i = 0; i < car.n; i++) { const y = -car.len / 2 + car.l / 2 + i * (car.l + car.gap); box(TR.solid, 0, y, 14, car.w - 26, car.l - 40, 16, 0, dark); box(TR.solid, 0, y, 28, car.w, car.l, car.top - 28, 0, body, hx('#a3a8bd')); if (i) box(TR.solid, 0, y - car.l / 2 - car.gap / 2, 34, car.w - 50, car.gap + 4, 96, 0, dark);
    for (const e of [-1, 1]) { const x = e * (car.w / 2 + 1), side = (g, y0, y1, z0, z1, c, o = 0) => Qd(g, [x + e * o, y0, z0], [x + e * o, y1, z0], [x + e * o, y1, z1], [x + e * o, y0, z1], c); side(TR.solid, y - car.l / 2, y + car.l / 2, 44, 60, band); side(TR.solid, y - car.l / 2, y + car.l / 2, 136, 143, band); for (let k = 0; k < 5; k++) { const c = y - car.l / 2 + 48 + k * 96; side(TR.glow, c - 32, c + 32, 76, 122, hx('#f6e6c2'), 1); } for (const k of [-96, 96]) side(TR.solid, y + k - 24, y + k + 24, 32, 128, mul(body, .82), .5); box(TR.solid, e * (car.w / 2 - 5), y, car.top, 6, car.l - 10, 7, 0, band); }
    for (const k of [-130, 130]) box(TR.solid, 0, y + k, car.top, 62, 84, 12, 0, hx('#878da6')); }
  for (const e of [-1, 1]) { const y = e * (car.len / 2 + 1), f = (g, x0, x1, z0, z1, c, o = 0) => Qd(g, [x0, y + e * o, z0], [x1, y + e * o, z0], [x1, y + e * o, z1], [x0, y + e * o, z1], c); f(TR.solid, -62, 62, 78, 132, dark); f(TR.solid, -75, 75, 44, 60, band, .5); for (const x of [-48, 48]) f(TR.glow, x - 13, x + 13, 48, 66, hx(e > 0 ? '#fff6dc' : '#e0564a'), 1.5); }
  { const y0 = car.len / 2 - 40, y1 = y0 + 760, c = hx('#8a8270'); TR.pool.tri([-230, y0, 13], [230, y0, 13], [230, y1, 13], [0, .35], [1, .35], [1, 1], c, -2); TR.pool.tri([-230, y0, 13], [230, y1, 13], [-230, y1, 13], [0, .35], [1, 1], [0, 1], c, -2); }
  if (rail) for (const l of paths) { const c = steps(l).find(c => Math.abs(c.p[0]) < 66); if (c) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const k of [-22, 22]) prism(TR.lamp, ngon(sx * (rail.half + 60) + k, c.p[1] + sy * (l.w / 2 - 30), 12, 6), 194, 224, hx('#ff6a5c')); }
  return { layers: G, towers: apart, train: rail ? { ...car, layers: TR, tracks, reach } : null, props, smog: M.brush.map(flip).map(ccw).filter(p => area(p) > 20000), district, buildings: count, auto };
}
root.City = { build, DEFAULT, KIT, SIGNS, KINDS };
})(window);
