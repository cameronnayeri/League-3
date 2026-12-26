/* Turns a game map into a Japanese city. It only reads what loadMap() in engine.js returns (walls, lanes, camps, brush), so any layout
   from the map generator or the editor works, whatever shape the blocks are, and the rules of the game never change. Drawing only.

   walls -> city blocks, cut into lots along their edges, one plain building each      lanes -> streets      jungle -> alleys with sidewalks
   camps -> small squares      brush -> smog (drawn by gfx.js)      river -> the railway      outside the map -> the harbor and the outer city

   Every place has a district number from 0 (the harbor, bottom left as the minimap shows it) to 1 (the dense city, top right), see district().
   style() turns it into what things look like: low wooden houses with tiled roofs by the sea, small shops in the middle, tall concrete in the city.
   Buildings are plain flat colored shapes for now: a prism on the lot, a roof slab or a hip roof. KIT is where finished props take over.

   Units are game units. The map's y points down, the 3D world's y points up, so y is flipped once, in flip(). */
(function (root) {
const DEFAULT = { seed: 7, angle: 0, blend: 4000, height: 1, lot: 330, props: 1, ring: true };
const KIT = {}; // for example { vending: 'vending_machine' }
const KINDS = ['store', 'cafe', 'mech', 'house']; // kinds of hand placed buildings (doc.bld). Drawn as plain shapes
const SIGNS = ['ラーメン', '酒', '茶', '本', '花', '薬', '湯', 'うどん', '喫茶', '寿司', '電気', '時計'];
const INK = { // ground colours: [harbor, city]. The middle is between them
  street: ['#6c6761', '#66625e'], alley: ['#726c66', '#6b6763'], walk: ['#7f7871', '#7a7570'], square: ['#847c74', '#7e7974'], base: ['#867d74', '#7f7a75'], rail: ['#6b655f', '#66625e'], quay: ['#867f77', '#807b76'] };
/* the houses' colours, like Cameron's overpass picture: each block takes one pair, its walls and its roofs. The numbers are how likely it is by the harbor, in the middle and in the city */
const PAIRS = [['#a3978c', '#a35d42', [3, 3, 1]], ['#998d83', '#6e8180', [3, 2, 1]], ['#a08672', '#6e8180', [3, 1, 0]], ['#9c8070', '#7a5244', [2, 2, 1]], ['#8e8984', '#b56c4a', [1, 2, 1]],
  ['#97908a', '#7b8788', [1, 2, 2]], ['#a19c96', '#8f8a85', [0, 2, 4]], ['#938e89', '#837f7b', [0, 1, 4]], ['#a89a8c', '#8a7f76', [2, 2, 2]]]; // taupes and warm greys, rust and orange roofs, dusty teal: all inside the teardrop
/* what each district looks like. Numbers are blended between the three, colours are picked from the nearest one */
const STYLE = [
  { h: [85, 150], pitch: .88, lw: [95, 165], dep: [115, 175], rise: .85, walls: ['#c8b08c', '#a98a6a', '#dccdb2', '#8c755e', '#b99f7c', '#d3bfa0'], roofs: ['#3f6c88', '#4b7e84', '#b3573f', '#8e4a3c', '#5d6a78', '#6f7f8a'], slab: '#8f8a80' },
  { h: [140, 235], pitch: .42, lw: [120, 205], dep: [140, 215], rise: .7, walls: ['#e2d2b6', '#d8957f', '#cdb9a0', '#e9ddc8', '#c88d6f', '#d9c7a6'], roofs: ['#4c8c87', '#c86a40', '#47709a', '#a24f3e', '#5f8f9a'], slab: '#b8ae9e' },
  { h: [230, 520], pitch: .05, lw: [170, 300], dep: [180, 300], rise: .5, walls: ['#bab7b0', '#9fa3a8', '#cbc4b6', '#8e9298', '#d2cec4', '#a8a198', '#b3a99c'], roofs: ['#6b7680', '#7d6c64'], slab: '#8d9096' }];

/* the houses' look, the start values of the City group in Effects (world.js) */
const LOOK = { cHarbor: '#a08c7c', cMiddle: '#a39a90', cCity: '#9b9792', roof: 1, vary: .15, blockVary: .31, line: 1, cLine: '#6f6760', lineW: 6, mask: 1, shape: 2, hue: 40, reach: .29, round: .055, flat: .49, value: 1.18 };
/* ---------- the gamut mask (Cameron's teardrop): every colour the city bakes is moved inside a teardrop on the colour wheel, in OKLab.
   Its point reaches out to one hue (orange, blood orange), its round end sits a little past grey toward the opposite hue. Lightness is kept, then pulled toward the middle so the map stays calm ---------- */
const toLab = c => { const l = c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), L = Math.cbrt(.4122214708 * l[0] + .5363325363 * l[1] + .0514459929 * l[2]), M = Math.cbrt(.2119034982 * l[0] + .6806995451 * l[1] + .1073969566 * l[2]), S = Math.cbrt(.0883024619 * l[0] + .2817188376 * l[1] + .6299787005 * l[2]);
  return [.2104542553 * L + .793617785 * M - .0040720468 * S, 1.9779984951 * L - 2.428592205 * M + .4505937099 * S, .0259040371 * L + .7827717662 * M - .808675766 * S]; };
const fromLab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => { v = Math.max(0, Math.min(1, v)); return v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055; }); };
/* hue in degrees (OKLCH), reach how far the point goes (chroma), round the round end's radius, back how far past grey its middle sits, value how much lightness is kept around the middle (1 all, 0 none) */
const SHAPES = ['Teardrop', 'Complementary', 'Split', 'Triad', 'One hue', 'Warm half']; // the gamut shapes, picked in Effects, City
function teardrop({ hue = 40, reach = .15, round = .055, back = .015, value = 1, on = 1, shape = 0 } = {}) {
  if (!on) return c => c;
  /* the whole palette turns with the gamut: the city's colours are made around hue 40, so every colour is turned by (hue - 40) before it is fitted in */
  const h = hue * Math.PI / 180, turn = (hue - 40) * Math.PI / 180, ct = Math.cos(turn), st = Math.sin(turn), at = (deg, c) => [Math.cos(h + deg * Math.PI / 180) * c, Math.sin(h + deg * Math.PI / 180) * c];
  const circ = (cx, cy, r) => Array.from({ length: 24 }, (_, i) => [cx + Math.cos(i / 24 * 6.2832) * r, cy + Math.sin(i / 24 * 6.2832) * r]), O = at(180, back);
  const pts = shape === 1 ? [at(0, reach), at(180, reach * .85), ...circ(0, 0, round * .7)] /* two opposite hues through grey */
    : shape === 2 ? [at(0, reach), at(150, reach * .75), at(210, reach * .75), ...circ(0, 0, round * .5)] /* one hue and the two beside its opposite */
    : shape === 3 ? [at(0, reach * .85), at(120, reach * .85), at(240, reach * .85)] /* three hues a third apart */
    : shape === 4 ? [at(0, reach), ...circ(0, 0, round * .45)] /* one hue and greys */
    : shape === 5 ? circ(...at(0, reach * .4), reach * .62) /* the half of the wheel round one hue */
    : [at(0, reach), ...circ(O[0], O[1], round)]; /* Cameron's teardrop */
  const S2 = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), lo = [], up = [];
  for (const p of S2) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of S2.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1)), C0 = H.reduce((s, p) => [s[0] + p[0] / H.length, s[1] + p[1] / H.length], [0, 0]); // the shape's outline (convex) and its middle
  const inside = x => H.every((p, i) => cr(p, H[(i + 1) % H.length], x) >= -1e-9), memo = new Map();
  return c => { const key = Math.round(c[0] * 255) * 65536 + Math.round(c[1] * 255) * 256 + Math.round(c[2] * 255); let o = memo.get(key); if (o) return o;
    const [L, a0, b0] = toLab(c), ch = Math.hypot(a0, b0); let a = a0 * ct - b0 * st, b = a0 * st + b0 * ct;
    if (shape && ch > .012) { /* bend each colour's hue toward the shape's own hues, so a triad or split really shows its hues (the palette is made of oranges and teals) */
      let f = Math.atan2(b, a) - h; f = Math.atan2(Math.sin(f), Math.cos(f)); const sg = Math.sign(f) || 1, far = Math.abs(f) > Math.PI / 2, side = L > .62 ? 1 : -1, R2 = Math.PI / 180;
      f = shape === 1 ? (far ? Math.PI : 0) : shape === 2 ? (far ? side * 150 * R2 : f * .3) : shape === 3 ? (far ? side * 120 * R2 : f * .3) : shape === 4 ? 0 : f * .5;
      a = Math.cos(h + f) * ch; b = Math.sin(h + f) * ch; }
    let q = [a, b];
    if (!inside(q)) { let lo2 = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo2 + hi) / 2; if (inside([C0[0] + (a - C0[0]) * m, C0[1] + (b - C0[1]) * m])) lo2 = m; else hi = m; } q = [C0[0] + (a - C0[0]) * lo2, C0[1] + (b - C0[1]) * lo2]; }
    o = fromLab([.6 + (L - .6) * value, q[0], q[1]]); memo.set(key, o); return o; }; }
/* turn a colour's hue by deg degrees and its saturation by sat times */
const hue = (c, deg, sat = 1) => { const [r, g, b] = c, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (d < 1e-6) return c; const s0 = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h / 6 + deg / 360 + 1) % 1; const s = clamp(s0 * sat, 0, 1), q2 = l < .5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q2, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q2 - p2) * 6 * t : t < .5 ? q2 : t < 2 / 3 ? p2 + (q2 - p2) * (2 / 3 - t) * 6 : p2; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; };
/* ---------- shapes on paper. A shape is a list of [x, y] ---------- */
const HX = new Map(), hx = h => { let c = HX.get(h); if (!c) HX.set(h, c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); return c; }; // read once and shared, so never write into a colour
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
const flip = p => p.map(v => [v.x, -v.y]), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }, ccw = p => area(p) < 0 ? p.slice().reverse() : p;
const inside = (p, x, y) => { let r = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
/* inside(p, x, y) for an outline that is asked many times: its edges are sorted into bands by height, so only the few at that height are looked at. The answer is always the same as inside() */
const quick = p => { const n = p.length; if (n < 9) return (x, y) => inside(p, x, y); let y0 = 1e9, y1 = -1e9; for (const v of p) { if (v[1] < y0) y0 = v[1]; if (v[1] > y1) y1 = v[1]; }
  const N = Math.min(64, n), k = N / (y1 - y0 || 1), at = y => Math.min(N - 1, Math.floor((y - y0) * k)), rows = Array.from({ length: N }, () => []);
  for (let i = 0, j = n - 1; i < n; j = i++) { const a = p[i], b = p[j], hi = at(Math.max(a[1], b[1])); if (a[1] !== b[1]) for (let q = at(Math.min(a[1], b[1])); q <= hi; q++) rows[q].push(a[0], a[1], b[0], b[1]); }
  return (x, y) => { if (!(y >= y0 && y <= y1)) return false; const e = rows[at(y)]; let r = false; for (let i = 0; i < e.length; i += 4) { const ay = e[i + 1], by = e[i + 3]; if (ay > y !== by > y && x < (e[i + 2] - e[i]) * (y - ay) / (by - ay) + e[i]) r = !r; } return r; }; };
/* is a place inside any of these outlines */
const anyOf = ps => { const l = ps.map(p => [bbox(p), quick(p)]); return (x, y) => { for (const [b, f] of l) if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && f(x, y)) return true; return false; }; };
/* the triangles of one layer, 9 numbers a corner like Geo() in gfx.js, but in one long array of numbers that grows by itself */
function sheet(mask) { let a = new Float64Array(27 * 64), n = 0, last = null, m = null; return { get v() { return a.subarray(0, n); },
  tri(A, B, C, ta, tb, tc, col, id) { if (n + 27 > a.length) { const b = new Float64Array(a.length * 2); b.set(a); a = b; } if (col !== last) { last = col; m = mask(col); } const r = m[0], g = m[1], b = m[2];
    a[n] = A[0]; a[n + 1] = A[1]; a[n + 2] = A[2]; a[n + 3] = ta[0]; a[n + 4] = ta[1]; a[n + 5] = r; a[n + 6] = g; a[n + 7] = b; a[n + 8] = id;
    a[n + 9] = B[0]; a[n + 10] = B[1]; a[n + 11] = B[2]; a[n + 12] = tb[0]; a[n + 13] = tb[1]; a[n + 14] = r; a[n + 15] = g; a[n + 16] = b; a[n + 17] = id;
    a[n + 18] = C[0]; a[n + 19] = C[1]; a[n + 20] = C[2]; a[n + 21] = tc[0]; a[n + 22] = tc[1]; a[n + 23] = r; a[n + 24] = g; a[n + 25] = b; a[n + 26] = id; n += 27; } }; }
/* fewer points, never moving the outline more than tol (Douglas Peucker, split at the two points furthest apart) */
const clean = (p, tol = 1) => { const n = p.length; if (n < 4) return p; let i1 = 0; for (let i = 1; i < n; i++) if (len(p[i], p[0]) > len(p[i1], p[0])) i1 = i; const keep = new Uint8Array(n); keep[0] = keep[i1] = 1;
  const dp = (a, b) => { const st = [[a, b]]; while (st.length) { const [s, e] = st.pop(), A = p[s % n], B = p[e % n], d = len(A, B) || 1; let best = -1, bd = tol; for (let k = s + 1; k < e; k++) { const v = p[k % n], q = Math.abs((B[0] - A[0]) * (v[1] - A[1]) - (B[1] - A[1]) * (v[0] - A[0])) / d; if (q > bd) { bd = q; best = k; } } if (best >= 0) { keep[best % n] = 1; st.push([s, best], [best, e]); } } };
  dp(0, i1); dp(i1, n); const q = p.filter((v, i) => keep[i]); return q.length > 2 ? q : p; }; // real corners only
const mid = p => p.reduce((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length], [0, 0]);
const rect = (x, y, w, d, f = 0) => { const c = Math.cos(f), s = Math.sin(f); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); };
const ngon = (x, y, rad, n, t = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(t + i / n * 6.2832) * rad, y + Math.sin(t + i / n * 6.2832) * rad]);
const bbox = q => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const v of q) { x0 = Math.min(x0, v[0]); y0 = Math.min(y0, v[1]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); } return [x0, y0, x1, y1]; };
const hull = p => { const s = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const v of s) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], v) <= 0) lo.pop(); lo.push(v); } for (const v of s.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], v) <= 0) up.pop(); up.push(v); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
/* Clipper: and, or, not, and growing or shrinking a shape. Holes are cut open, so every result is a plain list of outlines */
const CK = 10, up = q => q.map(v => ({ X: Math.round(v[0] * CK), Y: Math.round(v[1] * CK) }));
const clip = (op, A, B = []) => clipUp(op, A.map(up), B.map(up)); // clipUp: the same for shapes that went through up() already
function clipUp(op, A, B) { const C = root.ClipperLib, k = new C.Clipper(), out = new C.Paths(), nz = C.PolyFillType.pftNonZero; k.AddPaths(A, C.PolyType.ptSubject, true); if (B.length) k.AddPaths(B, C.PolyType.ptClip, true); k.Execute(op === 'and' ? C.ClipType.ctIntersection : op === 'or' ? C.ClipType.ctUnion : C.ClipType.ctDifference, out, nz, nz); return solids(out); }
function grow(A, d, round) { const C = root.ClipperLib, o = new C.ClipperOffset(2, 2.5 * CK), out = new C.Paths(); o.AddPaths(A.map(up), round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon); o.Execute(out, d * CK); return solids(out); }
function solids(out, n = 0) { const C = root.ClipperLib, outer = out.filter(q => C.Clipper.Orientation(q)), holes = out.filter(q => !C.Clipper.Orientation(q)), dn = q => ccw(q.map(v => [v.X / CK, v.Y / CK]));
  if (!holes.length || n > 3) return outer.map(dn).filter(q => q.length > 2 && area(q) > 300);
  const res = []; for (const q of outer) { const Q = dn(q), mine = holes.filter(h => inside(Q, h[0].X / CK, h[0].Y / CK)); if (!mine.length) { res.push(Q); continue; } const cx = mine[0].reduce((s, v) => s + v.X / CK, 0) / mine[0].length;
    for (const H of [half(Q, 1, 0, cx), half(Q, -1, 0, -cx)]) { const C2 = root.ClipperLib, k = new C2.Clipper(), o2 = new C2.Paths(), nz = C2.PolyFillType.pftNonZero; k.AddPaths(H.map(up), C2.PolyType.ptSubject, true); k.AddPaths(mine.map(h => h.map(v => ({ X: v.X, Y: v.Y }))), C2.PolyType.ptClip, true); k.Execute(C2.ClipType.ctDifference, o2, nz, nz); res.push(...solids(o2, n + 1)); } }
  return res.filter(q => q.length > 2 && area(q) > 300); }
/* walls come as outlines and holes, in any order and either way round. A block is one outline with the holes inside it:
   paths are the outline turned anticlockwise and the holes clockwise, so the solid side is always on the left */
function blocksOf(polys) { const P = polys.filter(p => p.length > 2).map(p => ({ p: ccw(p), a: Math.abs(area(p)), bb: bbox(p) })), inB2 = (b, v) => v[0] >= b[0] && v[0] <= b[2] && v[1] >= b[1] && v[1] <= b[3];
  const holder = P.map((q, i) => P.filter((h, j) => j !== i && h.a > q.a && inB2(h.bb, q.p[0]) && inside(h.p, ...q.p[0])));
  const out = P.map((q, i) => holder[i].length % 2 ? null : { outer: q.p, holes: [], bb: q.bb }); // even depth: an outline
  P.forEach((q, i) => { if (holder[i].length % 2 === 0) return; const parent = holder[i].reduce((b, h) => !b || h.a < b.a ? h : b, null), k = P.indexOf(parent); if (out[k]) out[k].holes.push(q.p.slice().reverse()); });
  return out.filter(Boolean).map(b => ({ ...b, paths: [b.outer, ...b.holes], on: quick(b.outer), off: b.holes.map(quick) })); }
const solids0 = b => b.holes.length ? clip('and', b.paths, [[[-1e6, -1e6], [1e6, -1e6], [1e6, 1e6], [-1e6, 1e6]]]) : [b.outer];
const inBlock = (b, x, y) => x >= b.bb[0] && x <= b.bb[2] && y >= b.bb[1] && y <= b.bb[3] && b.on(x, y) && !b.off.some(f => f(x, y));
/* the part of a shape on one side of a line: where nx * x + ny * y < c */
function half(poly, nx, ny, c) {
  const C = root.ClipperLib, B = 60000, ax = nx * c, ay = ny * c, tx = -ny, ty = nx;
  const big = [[ax + tx * B, ay + ty * B], [ax - tx * B, ay - ty * B], [ax - tx * B - nx * B, ay - ty * B - ny * B], [ax + tx * B - nx * B, ay + ty * B - ny * B]];
  const k = new C.Clipper(), out = new C.Paths(), nz = C.PolyFillType.pftNonZero; k.AddPath(up(poly), C.PolyType.ptSubject, true); k.AddPath(up(big), C.PolyType.ptClip, true); k.Execute(C.ClipType.ctIntersection, out, nz, nz);
  return out.map(p => ccw(p.map(v => [v.X / CK, v.Y / CK]))).filter(p => p.length > 2 && area(p) > 400); }

const bareOf = (M, gy) => M.bare || (M.gen && M.gen.walls && M.gen.T ? M.gen.walls.map(q => q.map(v => { const t = M.gen.T(v); return [t.x, t.y * gy]; })) : null);
/* only what build() reads of a map and nothing that runs, so it can be sent to the worker in works.js. The city made from it is the same */
const plain = (M, flat) => ({ ...Object.fromEntries(['ground', 'bases', 'walls', 'brush', 'river', 'clear', 'paths', 'box', 'bld', 'off', 'plain'].map(k => [k, M[k]])), camps: M.camps.map(({ type, x, y, r }) => ({ type, x, y, r })), towers: M.towers.map(({ kind, team, x, y }) => ({ kind, team, x, y })), gen: { raw: { rail: M.gen && M.gen.raw && M.gen.raw.rail } }, bare: bareOf(M, flat ? 1 : -1) });

/* ---------- the city. Returns triangles by layer, smog outlines and finished props to place ---------- */
function build(M, opts, { rng, tri }) {
  const o = { ...DEFAULT, ...opts }, r = rng(o.seed * 7919 + 13), pick = (a, q = r()) => a[Math.floor(q * a.length) % a.length], rand = (a, b, q = r()) => a + (b - a) * q;
  const LK = { ...LOOK, ...Object.fromEntries(Object.entries(o.look || {}).filter(([, v]) => v != null)) }, MASK = teardrop({ on: +LK.mask, shape: +LK.shape || 0, hue: +LK.hue, reach: +LK.reach, round: +LK.round, value: +LK.value });
  const MG = () => sheet(MASK); // every triangle the city makes goes through the mask
  const G = { ground: MG(), stone: MG(), solid: MG(), glow: MG(), sign: MG(), pool: MG() }, NO = [0, 0], props = []; for (const k of KINDS) G['bld_' + k] = MG(); // the bld_ layers stay empty now: buildings have no pictures
  const gy = o.flat ? 1 : -1; // o.flat: the map came in turned around once already (world.js), so y here is the game's own. M.bld, M.off and what comes back in auto are in the game's own coordinates
  const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233 + o.seed) * 43758.5453; return s - Math.floor(s); };
  const ground = M.ground.map(flip).map(ccw), walls = blocksOf(M.walls.map(flip)), paths = M.paths.map(l => ({ w: l.w, pts: l.pts.map(v => [v.x, -v.y]) })), towers = M.towers.map(t => ({ ...t, y: -t.y })), river = M.river.map(flip).map(ccw);

  /* the district: 0 by the sea (bottom left of the minimap), 1 in the city (top right). angle turns that line, blend says how quickly one becomes the other */
  const GB = bbox(ground.flat()), mx = (GB[0] + GB[2]) / 2, my = (GB[1] + GB[3]) / 2, hw = Math.max(1, (GB[2] - GB[0]) / 2), hh = Math.max(1, (GB[3] - GB[1]) / 2), an = (45 + (+o.angle || 0)) * Math.PI / 180, dca = Math.cos(an), dsa = Math.sin(an);
  const slope = (x, y) => (x - mx) / hw * dca + gy * (y - my) / hh * dsa; // -1.4 to 1.4 over the corners
  const district = (x, y) => { const t = clamp(.5 + slope(x, y) * 2000 / Math.max(1, o.blend), 0, 1); return t * t * (3 - 2 * t); };
  const style = (x, y, jit = .2) => { const d = clamp(district(x, y) + (hash(x * .0071, y * .0053) - .5) * jit, 0, 1), k = d < .5 ? d * 2 : (d - .5) * 2, A = STYLE[d < .5 ? 0 : 1], B = STYLE[d < .5 ? 1 : 2], L = (a, b) => a + (b - a) * k;
    return { d, i: d < .34 ? 0 : d < .67 ? 1 : 2, h: [L(A.h[0], B.h[0]), L(A.h[1], B.h[1])], lw: [L(A.lw[0], B.lw[0]), L(A.lw[1], B.lw[1])], dep: [L(A.dep[0], B.dep[0]), L(A.dep[1], B.dep[1])], pitch: L(A.pitch, B.pitch), rise: L(A.rise, B.rise), pal: STYLE[d < .34 ? 0 : d < .67 ? 1 : 2] }; };
  const TONE = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, mixc(hx(v[0]), hx(v[1]), .5)])), tone = kind => TONE[kind]; // the ground is one flat color for each kind: no drift from district to district, no speckle

  /* plain pieces */
  const up3 = (p, z) => [p[0], p[1], z], T = (g, a, b, c, col) => g.tri(a, b, c, NO, NO, NO, col, -2), Qd = (g, a, b, c, d, col) => { T(g, a, b, c, col); T(g, a, c, d, col); };
  /* light: a warm late afternoon sun from the left of the screen, a little toward the camera. Sides turned to it are warm and bright, sides turned away cool and darker. Tops get the full warm light */
  const SUN = [-.86, -.5], WARM = [1.03, 1, .95], COOL = [.88, .95, 1.08], warm = c => [Math.min(1, c[0] * WARM[0]), Math.min(1, c[1] * WARM[1]), Math.min(1, c[2] * WARM[2])];
  const lit = (col, nx, ny) => { const k = clamp(nx * SUN[0] + ny * SUN[1], -1, 1) * (1 - clamp(+LK.flat || 0, 0, 1)); /* flat: how little the lit and shadow sides differ */ if (k >= 0) { const f = .95 + .1 * k; return [Math.min(1, col[0] * f * (1 + (WARM[0] - 1) * k)), Math.min(1, col[1] * f * (1 + (WARM[1] - 1) * k)), Math.min(1, col[2] * f * (1 + (WARM[2] - 1) * k))]; } const f = .93 + .3 * k; return [col[0] * f * (1 + (COOL[0] - 1) * -k), col[1] * f * (1 + (COOL[1] - 1) * -k), col[2] * f * (1 + (COOL[2] - 1) * -k)]; };
  function prism(g, p, z0, z1, col, top = col, taper = 1) {
    const c = mid(p), q = taper === 1 ? p : p.map(v => [c[0] + (v[0] - c[0]) * taper, c[1] + (v[1] - c[1]) * taper]);
    for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, a = p[i], b = p[j], l = len(a, b) || 1; Qd(g, up3(a, z0), up3(b, z0), up3(q[j], z1), up3(q[i], z1), lit(col, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)); }
    if (top) { const tw = warm(top); for (const t of tri(q)) T(g, up3(q[t[0]], z1), up3(q[t[1]], z1), up3(q[t[2]], z1), tw); } }
  const box = (g, x, y, z, w, d, h, f, col, top) => prism(g, rect(x, y, w, d, f), z, z + h, col, top || mul(col, 1.12));
  const pool = (x, y, rad, col) => { const p = rect(x, y, rad * 2, rad * 2), z = 7, c = hx(col); G.pool.tri([...p[0], z], [...p[1], z], [...p[2], z], [0, 0], [1, 0], [1, 1], c, -2); G.pool.tri([...p[0], z], [...p[2], z], [...p[3], z], [0, 0], [1, 1], [0, 1], c, -2); };
  const line = (g, a, b, w, z, col) => { const l = len(a, b) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; Qd(g, [a[0] + nx, a[1] + ny, z], [a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], col); };
  const spot = v => [v[0] / 320, v[1] / 320], flatTri = (g, a, b, c, z, col) => g.tri(up3(a, z), up3(b, z), up3(c, z), spot(a), spot(b), spot(c), col, -2);
  const fill = (g, p, z, col) => { for (const t of tri(p)) flatTri(g, p[t[0]], p[t[1]], p[t[2]], z, col); };

  /* the ground is cut small, so the colour can drift from the harbor to the city across it */
  function cover(p, z, kind, size = 340, g) {
    const col = tone(kind);
    const put = (a, b, c, n) => {
      const ab = len(a, b), bc = len(b, c), ca = len(c, a), m = Math.max(ab, bc, ca);
      if (m > size && n < 14) { const [u, v, w] = ab === m ? [a, b, c] : bc === m ? [b, c, a] : [c, a, b], h = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; put(u, h, w, n + 1); put(h, v, w, n + 1); return; }
      flatTri(g || G.ground, a, b, c, z, col); };
    for (const t of tri(p)) put(p[t[0]], p[t[1]], p[t[2]], 0); }
  /* all ground uses the soft asphalt grain: the tiled picture (G.stone) is left empty now, it was too busy behind the champions */
  const pits = M.camps.filter(c => /pit|baron|dragon/.test(c.type)).map(c => ({ x: c.x, y: -c.y, r: c.r })), onRail = anyOf(river);
    const inWall = (x, y) => walls.some(b => inBlock(b, x, y)), onGround = anyOf(ground), solid = (x, y) => !onGround(x, y) || inWall(x, y);
  const laneD = (x, y) => { let best = 1e9; for (const l of paths) { let m = 1e9; for (let i = 0; i + 1 < l.pts.length; i++) { const a = l.pts[i], b = l.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } best = Math.min(best, m - l.w / 2); } return best; };
  for (const p of ground) cover(p, 0, 'alley');
  for (const p of M.clear.map(flip).map(ccw)) cover(p, 2, 'square');
  for (const p of M.bases.map(flip).map(ccw)) cover(p, 3, 'base', 400);

  /* ---------- streets. A lane is walked in short steps: p the place, u the direction, s how far along ---------- */
  const steps = l => { const out = []; let run = 0; for (let i = 0; i + 1 < l.pts.length; i++) { const a = l.pts[i], b = l.pts[i + 1], d = len(a, b); if (d < 1) continue; const n = Math.max(1, Math.round(d / 130)); for (let k = 0; k < n; k++) out.push([[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], run + d * k / n]); run += d; } out.push([l.pts[l.pts.length - 1], run]);
    return out.map((c, i) => { const a = out[Math.max(0, i - 1)][0], b = out[Math.min(out.length - 1, i + 1)][0], d = len(a, b) || 1; return { p: c[0], u: [(b[0] - a[0]) / d, (b[1] - a[1]) / d], s: c[1] }; }); };
  const at = (c, off) => [c.p[0] - c.u[1] * off, c.p[1] + c.u[0] * off], white = hx('#8b857e'), orange = hx('#977463'), tactile = hx('#9d8775'), curbC = hx('#938c85'), grate = hx('#5f5a55'); // marks a little lighter than the road, so the street stays in the background
  const zebra = (c, K, from, to) => { const on = (m, k) => [m[0] + c.u[0] * k, m[1] + c.u[1] * k]; for (let k = -K + 30; k < K - 20; k += 46) { const m = at(c, k); line(G.solid, on(m, from), on(m, to), 24, 5.6, white); }
    const sb = from < 0 ? from - 50 : to + 50; line(G.solid, on(at(c, 0), sb), on(at(c, from < 0 ? K - 30 : -K + 30), sb), 11, 5.6, orange); // an orange stop bar on the way in
    for (const sd of [-1, 1]) { const m = at(c, sd * (K + 34)); line(G.solid, on(m, from), on(m, to), 26, 4.9, tactile); } }; // yellow bumps on the walk where people cross
  for (const l of paths) {
    const C = steps(l), W = l.w / 2, K = W - 74;
    for (let i = 0; i + 1 < C.length; i++) { const a = C[i], b = C[i + 1];
      cover(ccw([at(a, -K), at(b, -K), at(b, K), at(a, K)]), 4, 'street', 300); for (const s of [-1, 1]) { cover(ccw([at(a, s * K), at(b, s * K), at(b, s * W), at(a, s * W)]), 4.4, 'walk', 300); line(G.solid, at(a, s * (K + 4)), at(b, s * (K + 4)), 9, 6.4, curbC); }
      const x = (a.p[0] + b.p[0]) / 2, y = (a.p[1] + b.p[1]) / 2; if (onRail(x, y)) continue;
      if (i % 2) line(G.solid, a.p, b.p, 9, 5, white); for (const s of [-1, 1]) line(G.solid, at(a, s * (K - 18)), at(b, s * (K - 18)), 7, 5, white);
      if (i % 3 === 1) for (const s of [-1, 1]) { const g = at(a, s * (K - 40)); prism(G.solid, rect(g[0], g[1], 44, 18, Math.atan2(a.u[1], a.u[0])), 4, 5.2, grate); } } // drains by the curb
    for (const t of towers) { // zebra crossings by the towers
      if (t.kind !== 'tower') continue; let best = null; for (const c of C) { const d = Math.hypot(c.p[0] - t.x, c.p[1] - t.y); if (d < W + 60 && (!best || d < best.d)) best = { d, c }; } if (best) zebra(best.c, K, -210, -110); }
    /* and where an alley meets the street, a crossing just beside it */
    for (const s of [-1, 1]) { let run = 0, last = -1e9; for (let i = 0; i < C.length; i++) { const q = at(C[i], s * (W + 70)), open = !solid(...q) && laneD(...q) > 20; if (open) { run++; continue; }
        if (run >= 2 && run <= 8 && C[i].s - last > 900 && !onRail(...C[i].p) && !towers.some(t => Math.hypot(t.x - C[i].p[0], t.y - C[i].p[1]) < W + 300)) { zebra(C[i], K, 30, 130); last = C[i].s; } run = 0; } }
    let lastPole = null; // lamps on both sides in turn, power poles with wires along one side
    for (let s = 260, side = 1; s < C[C.length - 1].s - 200; s += 430, side = -side) {
      const c = C.find(q => q.s >= s); if (!c || onRail(...c.p) || towers.some(t => Math.hypot(t.x - c.p[0], t.y - c.p[1]) < 260)) { lastPole = null; continue; }
      const v = at(c, side * (W - 34)), f = Math.atan2(c.u[1], c.u[0]), dd = district(...v);
      if (dd < .3) { box(G.solid, ...v, 0, 30, 30, 22, f, hx('#7d6c5c')); box(G.solid, ...v, 22, 10, 10, 130, f, hx('#6b5a4c')); box(G.glow, ...v, 152, 26, 26, 30, f, hx('#ffd9a0')); prism(G.solid, rect(...v, 40, 40, f), 182, 196, hx('#5a4c44'), undefined, .3); pool(...v, 220, '#6b4a26'); }
      else { const q = at(c, side * (W - 110)), post = hx('#59606a'); box(G.solid, ...v, 0, 10, 10, 285, f, post); line(G.solid, v, q, 8, 285, post); box(G.glow, ...q, 274, 40, 22, 8, f, hx('#f3ecff')); pool(...q, 300, '#4c4a72'); }
      if (side > 0) continue;
      const w = at(c, W - 8), top = 330, here = [-42, 0, 42].map(k => at(c, W - 8 + k)); box(G.solid, ...w, 0, 15, 15, top + 40, f, hx('#6d6468')); box(G.solid, ...w, top, 8, 100, 8, f, hx('#5d565c')); if (r() < .5) prism(G.solid, ngon(w[0] + 18, w[1], 17, 6), top - 70, top - 20, hx('#7d8296'));
      if (lastPole) wire(lastPole, here, top + 10);
      lastPole = here; } }
  function wire(A, B, top) { B.forEach((b, i) => { const a = A[i]; let p = null; for (let k = 0; k <= 6; k++) { const t = k / 6, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, top - Math.sin(t * Math.PI) * 46]; if (p) Qd(G.solid, [p[0], p[1] - 1.6, p[2]], [q[0], q[1] - 1.6, q[2]], [q[0], q[1] + 1.6, q[2]], [p[0], p[1] + 1.6, p[2]], hx('#343848')); p = q; } }); }

  /* ---------- the railway, where the river was. Flat on the ground, so nobody trips over it ----------
     City maps say where their tracks are (rail, from mapgen.js): those run straight across both streets and out of the map, and trains use them */
  const raw = M.gen && M.gen.raw && M.gen.raw.rail, rail = raw && !raw.along ? raw : null, tracks = [], reach = M.box.y1 + 2600;
  if (rail) { for (const p of river) cover(p, 5, 'rail', 340); const iron = hx('#8c8781'), wood = hx('#655b54'), deck = hx('#77726c'), stop = hx('#867a6a');
    for (const t of rail.tracks) { const x = t.at, on = y => solid(x, y) ? 2 : laneD(x, y) < 0 ? 1 : 0; let lo = 1e9, hi = -1e9;
      for (let y = -reach; y < reach; y += 60) { const k = on(y); if (k < 2) { lo = Math.min(lo, y); hi = Math.max(hi, y); } if (k === 1) Qd(G.solid, [x - 78, y, 7], [x + 78, y, 7], [x + 78, y + 60, 7], [x - 78, y + 60, 7], deck); else box(G.solid, x, y + 14, k ? -2 : 5, 124, 18, k ? 8 : 4, 0, wood); for (const e of [-42, 42]) line(G.solid, [x + e, y], [x + e, y + 60], 8, 12, iron); }
      tracks.push({ x, dir: -t.dir, lo, hi }); }
    for (const l of paths) { const C = steps(l); for (const c of C) { if (Math.abs(c.p[0]) > 66) continue; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (rail.half + 60), y = c.p[1] + sy * (l.w / 2 - 30); // a crossing: posts with lamps, and a stop line
          box(G.solid, x, y, 0, 14, 14, 190, 0, hx('#d0cdd2')); for (const z of [60, 120]) box(G.solid, x, y, z, 15, 15, 24, 0, hx('#5a5664')); box(G.solid, x, y, 190, 70, 10, 26, 0, hx('#4a4a5c')); } for (const sx of [-1, 1]) line(G.solid, [sx * (rail.half + 40), c.p[1] - l.w / 2 + 80], [sx * (rail.half + 40), c.p[1] + l.w / 2 - 80], 16, 8, stop); break; } } }
  else for (const p of river) {
    cover(p, 5, 'rail', 340); const ys = p.map(v => v[1]), y1 = Math.max(...ys), pts = [];
    for (let y = Math.min(...ys) + 20; y < y1; y += 60) { const xs = []; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k]; if (a[1] > y !== b[1] > y) xs.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]); } if (xs.length > 1) pts.push([(Math.min(...xs) + Math.max(...xs)) / 2, y]); }
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; if (pits.some(c => Math.hypot(a[0] - c.x, a[1] - c.y) < c.r * .8) || solid(...a)) continue; const street = laneD(...a) < 0;
      for (const t of [-105, 105]) { if (street) Qd(G.solid, [a[0] + t - 60, a[1], 7], [a[0] + t + 60, a[1], 7], [b[0] + t + 60, b[1], 7], [b[0] + t - 60, b[1], 7], hx('#8a8a96')); else box(G.solid, a[0] + t, a[1] + 14, 4, 104, 17, 5, 0, hx('#6a5a54')); for (const e of [-34, 34]) line(G.solid, [a[0] + t + e, a[1]], [b[0] + t + e, b[1]], 7, 12, hx('#b9bccb')); } } }
  const torii = (x, y, f, k = 1) => { const red = hx('#b8584c'), c = Math.cos(f), s = Math.sin(f); for (const e of [-1, 1]) prism(G.solid, ngon(x + c * 130 * k * e, y + s * 130 * k * e, 15 * k, 8), 0, 270 * k, red, red, .85);
    box(G.solid, x, y, 205 * k, 300 * k, 14 * k, 18 * k, f, red); box(G.solid, x, y, 262 * k, 350 * k, 24 * k, 20 * k, f, red); box(G.solid, x, y, 282 * k, 390 * k, 32 * k, 14 * k, f, hx('#4a4152')); };
  for (const c of pits) { if (!rail) cover(ngon(c.x, c.y, c.r * .8, 12), 8, 'square'); for (const e of [-1, 1]) if (rail) torii(c.x, c.y + c.r * .88 * e, 0, .95); else torii(c.x + c.r * .78 * e, c.y, Math.PI / 2, 1.1); }

  /* ---------- buildings: plain shapes. q the footprint, h the wall, S its style, u along its street (the ridge of a hip roof runs that way) ---------- */
  /* never hide more than half of the street behind it. The camera looks down from -y, so a wall covers about two thirds of its own height */
  /* so a building may be as tall as what stands behind it, plus half of the open ground after that */
  const capAt = p => { const x = mid(p)[0], y = Math.max(...p.map(v => v[1])) + 30; let d = 0; while (d < 1500 && solid(x, y + d)) d += 40; if (d >= 1500) return 900; const d0 = d; while (d < d0 + 900 && !solid(x, y + d)) d += 40; return Math.max(150, (d0 + (d - d0) * .5) / .67); };
  /* the look of the houses (o.look, the City group in Effects): a colour for each district, roofs a shade of the walls, how much houses differ, an ink outline round each block.
     Each block is one clump: one colour, its houses only a little lighter or darker, so it reads as one mass */
  const ink = hx(LK.cLine), lw = LK.line ? Math.max(0, +LK.lineW || 0) : 0, DC = [LK.cHarbor, LK.cMiddle, LK.cCity].map(hx);
  const districtColor = d => d < .5 ? mixc(DC[0], DC[1], d * 2) : mixc(DC[1], DC[2], (d - .5) * 2);
  /* a block's colours: a pair from PAIRS leaning toward its district, the walls drawn a little toward the district's house colour, every block a little different */
  const clumpColor = (x, y, d = district(x, y)) => { const k = hash(x * .0137 + 3, y * .0091 - 5), k2 = hash(y * .011, x * .017), k3 = hash(x * .0071 - 9, y * .0123 + 2), bv = +LK.blockVary || 0, i = d < .34 ? 0 : d < .67 ? 1 : 2;
    const tot = PAIRS.reduce((t, q) => t + q[2][i], 0); let at2 = k3 * tot, P = PAIRS[0]; for (const q of PAIRS) { at2 -= q[2][i]; if (at2 <= 0) { P = q; break; } }
    const wall = mul(hue(mixc(hx(P[0]), districtColor(d), .35), (k - .5) * bv * 40, 1 + (k2 - .5) * bv), 1 + (k2 - .5) * bv * .7), roof = mul(hue(hx(P[1]), (k2 - .5) * bv * 25), (+LK.roof || 1) * (1 + (k - .5) * bv * .5)); return { wall, roof }; };
  /* q the footprint, h the wall, S its style (S.clump its block's colour), u along its street (the ridge of a hip roof runs that way). out(i): side i faces out of the block, so it gets the block's outline */
  /* every house has a number, 2 and up, written where its triangles would say their spot in a picture (houses have none). houses.js moves them out of the way by it.
     low: how tall it may be without hiding the street behind it */
  const houses = [], lowOf = q => { const b = bbox(q); let d = 1e9; for (let i = 0; i <= 4; i++) { const x = b[0] + (b[2] - b[0]) * i / 4; let k = 0; while (k < d && k < 700 && solid(x, b[3] + 30 + k)) k += 40; d = Math.min(d, k); } return Math.max(46, d * 1.4); };
  function building(q, h, S, u, roofy = r() < S.pitch, out = null) {
    if (q.length < 3) return; const top = h + (roofy && h < 260 ? 45 : 10); houses.push({ q, top, low: Math.min(top, lowOf(q)) }); NO[0] = houses.length + 1; raise(q, h, S, u, roofy, out); NO[0] = 0; }
  function raise(q, h, S, u, roofy, out) {
    const n = q.length, lw = 0; if (n < 3) return; // lw 0: no ink on houses. The only outline left is the band round each block, where the street begins
    const wall = S.clump ? mul(S.clump.wall, 1 + (r() - .5) * 2 * (+LK.vary || 0)) : hx(pick(S.pal.walls)), ed = 0, edge = mul(wall, 1 - ed * .55), sk = .3; // sk: walls turned away are darker, so boxes stay apart
    const ext = out && lw ? q.map((v, i) => out(i)) : q.map(() => false), // which sides face the street only matters for the ink
       corner = i => { if (!ext[i] || !ext[(i - 1 + n) % n]) return false; const A = q[(i - 1 + n) % n], V = q[i], B = q[(i + 1) % n], u0 = [V[0] - A[0], V[1] - A[1]], u1 = [B[0] - V[0], B[1] - V[1]]; return Math.atan2(u0[0] * u1[1] - u0[1] * u1[0], u0[0] * u1[0] + u0[1] * u1[1]) > .6; }; // only where the outline really turns a corner
    const walls = (top) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = q[i], b = q[j], l = len(a, b) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; Qd(G.solid, up3(a, -2), up3(b, -2), up3(b, top), up3(a, top), lit(wall, nx, ny)); }
      if (lw || ed > 0) for (let i = 0; i < n; i++) { const a = q[i], pv = q[(i - 1 + n) % n], b = q[(i + 1) % n], l = len(a, b) || 1, u1 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], no = [u1[1], -u1[0]], l0 = len(pv, a) || 1, u0 = [(a[0] - pv[0]) / l0, (a[1] - pv[1]) / l0], no0 = [u0[1], -u0[0]];
        const wd = corner(i) && lw ? lw * .55 : ed > 0 ? 3 : 0, col = corner(i) && lw ? ink : edge; if (!wd) continue; // a line down each corner, in ink where the block's outline turns
        for (const [nn, dd] of col === ink ? [[no, u1], [no0, [-u0[0], -u0[1]]]] : [no[1] < no0[1] ? [no, u1] : [no0, [-u0[0], -u0[1]]]]) { /* a plain edge line only on the side turned to the camera */ const o1 = [a[0] + nn[0] * .7, a[1] + nn[1] * .7], o2 = [o1[0] + dd[0] * Math.min(wd, l * .3), o1[1] + dd[1] * Math.min(wd, l * .3)]; Qd(G.solid, [...o1, 0], [...o2, 0], [...o2, top], [...o1, top], col); } } };
    const rim = (A, B, z, inw, col) => { const l = len(A, B) || 1, ni = [-(B[1] - A[1]) / l * inw, (B[0] - A[0]) / l * inw]; Qd(G.solid, [...A, z], [...B, z], [B[0] + ni[0], B[1] + ni[1], z], [A[0] + ni[0], A[1] + ni[1], z], col); };
    if (roofy && h < 260 && n <= 9 && area(q) > area(hull(q)) * .92) { // a hip roof over deep eaves, the ridge along the street
      walls(h); const roof = S.clump ? mul(S.clump.roof, 1 + (r() - .5) * (+LK.vary || 0)) : hx(pick(S.pal.roofs)), c = mid(q), e = 13;
      const E = q.map((v, i) => { const a = q[(i - 1 + n) % n], b = q[(i + 1) % n], l1 = len(a, v) || 1, l2 = len(v, b) || 1, n1 = [(v[1] - a[1]) / l1, -(v[0] - a[0]) / l1], n2 = [(b[1] - v[1]) / l2, -(b[0] - v[0]) / l2], s = [n1[0] + n2[0], n1[1] + n2[1]], sl = Math.hypot(...s) || 1, k = e / Math.max(.5, (s[0] * n1[0] + s[1] * n1[1]) / sl); return [v[0] + s[0] / sl * k, v[1] + s[1] / sl * k]; });
      const w = [-u[1], u[0]], T0 = E.map(v => (v[0] - c[0]) * u[0] + (v[1] - c[1]) * u[1]), W0 = E.map(v => (v[0] - c[0]) * w[0] + (v[1] - c[1]) * w[1]), t0 = Math.min(...T0), t1 = Math.max(...T0), w0 = Math.min(...W0), w1 = Math.max(...W0), hd = (w1 - w0) / 2, wm = (w0 + w1) / 2;
      const ins = Math.min(hd * .8, (t1 - t0) / 2), ta = t0 + ins, tb = t1 - ins, rise = Math.min(120, hd * .8) * S.rise, z0 = h - 4, z1 = h - 4 + rise, R = E.map((v, i) => { const t = clamp(T0[i], ta, tb); return [c[0] + u[0] * t + w[0] * wm, c[1] + u[1] * t + w[1] * wm]; });
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = up3(E[i], z0), B = up3(E[j], z0), Cc = up3(R[j], z1), D = up3(R[i], z1), ux = B[0] - A[0], uy = B[1] - A[1], vx = (Cc[0] + D[0]) / 2 - A[0], vy = (Cc[1] + D[1]) / 2 - A[1], vz = rise, nx = uy * vz, ny = -ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
        const hl = Math.hypot(nx, ny) || 1, col = mul(lit(warm(roof), nx / hl * (1 - Math.abs(nz / nl)) * 1.6, ny / hl * (1 - Math.abs(nz / nl)) * 1.6), .9 + .12 * Math.abs(nz / nl)); if (len(R[i], R[j]) < .5) T(G.solid, A, B, Cc, col); else Qd(G.solid, A, B, Cc, D, col);
        const out1 = ext[i] && lw, fz = out1 ? Math.max(7, lw * .7) : 7; Qd(G.solid, up3(E[i], z0 - fz), up3(E[j], z0 - fz), B, A, out1 ? ink : mul(roof, .5)); // the eave board: ink on the block's outline
        if (out1) { const k = Math.min(.45, lw * .8 / (len(E[i], R[i]) || 1)), k2 = Math.min(.45, lw * .8 / (len(E[j], R[j]) || 1)), L = (v, r2, t) => [v[0] + (r2[0] - v[0]) * t, v[1] + (r2[1] - v[1]) * t, z0 + rise * t + .6]; Qd(G.solid, [...E[i], z0 + .6], [...E[j], z0 + .6], L(E[j], R[j], k2), L(E[i], R[i], k), ink); } }
      return; }
    walls(h); // a flat roof: a slab sticking out a little, sometimes a box on top
    const slabC = S.clump ? S.clump.roof : hx(S.pal.slab), lip = grow([q], 4)[0] || q; prism(G.solid, lip, h, h + 10, mul(slabC, .9), slabC);
    if (lw || ed > 0) for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = len(q[i], q[j]) || 1, no = [(q[j][1] - q[i][1]) / l * 4.6, -(q[j][0] - q[i][0]) / l * 4.6], A = [q[i][0] + no[0], q[i][1] + no[1]], B = [q[j][0] + no[0], q[j][1] + no[1]];
      if (ext[i] && lw) { Qd(G.solid, [...A, h - lw * .35], [...B, h - lw * .35], [...B, h + 10.4], [...A, h + 10.4], ink); rim(A, B, h + 10.5, lw * .75, ink); } else if (ed > 0) rim(A, B, h + 10.4, 3, mul(slabC, 1 - ed * .5)); }
    if (h > 200 && r() < .45 && area(q) > 9000) { const c = mid(q), f = Math.atan2(u[1], u[0]), s2 = Math.sqrt(area(q)) * .32; box(G.solid, c[0], c[1], h + 10, s2, s2 * .8, 34 + r() * 30, f, mul(wall, .95), mul(slabC, 1.05)); } }

  /* a block becomes lots: its outline is split into runs between real corners, each run into lots of a width from the district, each lot reaches a depth back from its street.
     A lot is the block cut by a strip that follows its edge, so lots follow curves. What is left in the middle is a courtyard, or more lots facing it */
  function lots(blk, rr, inner = 0, most = 1e9) {
    const out = [], taken = [], scale = o.lot / 330, blkUp = blk.paths.map(up);
    for (const ring of blk.paths) { const p = clean(ring, 3), n = p.length; if (n < 3) continue; // the outline, then each hole in the block: the solid side is always on the left
    const E = p.map((a, i) => { const b = p[(i + 1) % n], l = len(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, u, ni: [-u[1], u[0]] }; });
    const bend = i => { const A = E[(i - 1 + n) % n].u, B = E[i].u; return Math.abs(Math.atan2(A[0] * B[1] - A[1] * B[0], A[0] * B[0] + A[1] * B[1])); };
    let cs = []; for (let i = 0; i < n; i++) if (bend(i) > .55) cs.push(i); if (!cs.length) cs = [0];
    for (let k = 0; k < cs.length; k++) { const i0 = cs[k], i1 = cs[(k + 1) % cs.length], ids = []; for (let i = i0; ids.length < n; i = (i + 1) % n) { ids.push(i); if ((i + 1) % n === i1) break; }
      const runL = ids.reduce((s, i) => s + E[i].l, 0); if (runL < 50) continue;
      const pt = s => { let acc = 0; for (let j = 0; j < ids.length; j++) { const e = E[ids[j]]; if (s <= acc + e.l || j === ids.length - 1) { const t = clamp(s - acc, 0, e.l); let nn = e.ni; // the normal leans into the next or last edge near a joint, so cuts turn with a curve
            if (t < 25 && j > 0) { const q = E[ids[j - 1]].ni; nn = [nn[0] + q[0], nn[1] + q[1]]; } else if (e.l - t < 25 && j < ids.length - 1) { const q = E[ids[j + 1]].ni; nn = [nn[0] + q[0], nn[1] + q[1]]; } const nl = Math.hypot(...nn) || 1;
            return { v: [e.a[0] + e.u[0] * t, e.a[1] + e.u[1] * t], n: [nn[0] / nl, nn[1] / nl], j }; } acc += e.l; } };
      const m0 = pt(runL / 2), S = style(...m0.v), wAvg = (S.lw[0] + S.lw[1]) / 2 * scale * (inner ? 1.25 : 1), cnt = Math.max(1, Math.round(runL / wAvg)), ws = Array.from({ length: cnt }, () => .65 + rr() * .7), sw = ws.reduce((a, b) => a + b, 0);
      let s0 = 0; for (let c = 0; c < cnt; c++) { const s1 = c === cnt - 1 ? runL : s0 + ws[c] / sw * runL, A = pt(s0), B = pt(s1), dep = Math.min(most, rand(S.dep[0], S.dep[1], rr()) * scale * (inner ? 1.15 : 1)), front = [A.v];
        for (let j = A.j + 1; j <= B.j; j++) front.push(E[ids[j]].a); front.push(B.v);
        let nA = A.n, nB = B.n; const ch = [B.v[0] - A.v[0], B.v[1] - A.v[1]], cl = Math.hypot(...ch) || 1, nc = [-ch[1] / cl, ch[0] / cl];
        if (c === 0) nA = E[ids[0]].ni; if (c === cnt - 1) nB = E[ids[ids.length - 1]].ni;
        const backA = [A.v[0] + nA[0] * dep, A.v[1] + nA[1] * dep], backB = [B.v[0] + nB[0] * dep, B.v[1] + nB[1] * dep]; if ((backB[0] - backA[0]) * ch[0] + (backB[1] - backA[1]) * ch[1] < cl * .2) { nA = nB = nc; }
        const reg = [...front.map(v => [v[0] - nc[0] * 60, v[1] - nc[1] * 60]), [B.v[0] + nB[0] * dep, B.v[1] + nB[1] * dep], [A.v[0] + nA[0] * dep, A.v[1] + nA[1] * dep]];
        if (area(reg) <= 0) { s0 = s1; continue; }
        let got = clipUp('and', blkUp, [up(reg)]); const rb = bbox(reg), near = taken.filter(t => t.bb[0] < rb[2] && t.bb[2] > rb[0] && t.bb[1] < rb[3] && t.bb[3] > rb[1]).map(t => t.u);
        if (near.length && got.length) got = clipUp('not', got.map(up), near);
        for (const q of got) { if (area(q) < 2500) continue; taken.push({ q, u: up(q), bb: bbox(q) }); out.push({ q, u: [ch[0] / cl, ch[1] / cl], S, inner }); }
        s0 = s1; } } }
    const core = taken.length ? clipUp('not', blkUp, taken.map(t => t.u)).filter(q => area(q) > 2500) : solids0(blk);
    return { out, core }; }

  /* ---------- hand buildings (doc.bld): a plain box, a hip roof for a house. x, y the middle, w along the front, l deep, h the wall, f where the front faces, z0 what it stands on ---------- */
  const PLAIN = { store: '#c7c1b6', cafe: '#d6c2a4', mech: '#b98f7c', house: '#a88a6a' };
  function kit(k, x, y, w, l, h, f, mir, z0 = 0) {
    const S = style(x, y, 0), q = ccw(rect(x, y, l, w, f)); if (z0) prism(G.solid, q, -2, z0, mul(hx(PLAIN[k] || '#b0aaa0'), .8));
    building(q.map(v => v), h + z0, { ...S, pal: { ...S.pal, walls: [PLAIN[k] || '#b0aaa0'] } }, [-Math.sin(f), Math.cos(f)], k === 'house'); }

  /* the biggest rectangle that fits in a lot, lined up with one of its sides, gap away from its edges. u, v its directions, A and B how long it is along them. The testing tools pick and move a city building by it */
  function fit(p, gap = 6) { const c = mid(p); let best = null;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = len(a, b); if (L < 40) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [-u[1], u[0]]; let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9;
      for (const q of p) { const s = (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1], t = (q[0] - c[0]) * v[0] + (q[1] - c[1]) * v[1]; if (s < s0) s0 = s; if (s > s1) s1 = s; if (t < t0) t0 = t; if (t > t1) t1 = t; }
      const sm = (s0 + s1) / 2, tm = (t0 + t1) / 2, at2 = (s, t) => [c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t], on = (s, t) => inside(p, c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t), ok = e => { const xa = sm - e[0] - gap, xb = sm + e[1] + gap, ya = tm - e[2] - gap, yb = tm + e[3] + gap; return on(xa, ya) && on(xb, ya) && on(xb, yb) && on(xa, yb) && on((xa + xb) / 2, ya) && on((xa + xb) / 2, yb) && on(xa, (ya + yb) / 2) && on(xb, (ya + yb) / 2); };
      const most = [(s1 - s0) / 2 - gap, (t1 - t0) / 2 - gap]; if (most[0] < 20 || most[1] < 20) continue; let lo = 0, hi = 1; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (ok([most[0] * m, most[0] * m, most[1] * m, most[1] * m])) lo = m; else hi = m; } if (lo <= 0) continue;
      const e = [most[0] * lo, most[0] * lo, most[1] * lo, most[1] * lo]; for (let j = 0; j < 4; j++) { let g0 = e[j], g1 = most[j >> 1] * 2; for (let k = 0; k < 7; k++) { const m = (g0 + g1) / 2, t = e.slice(); t[j] = m; if (ok(t)) g0 = m; else g1 = m; } e[j] = g0; }
      const A = (e[0] + e[1]) / 2, B = (e[2] + e[3]) / 2, mc = at2(sm + (e[1] - e[0]) / 2, tm + (e[3] - e[2]) / 2);
      if (!best || A * B > best.A * best.B / 4) best = { x: mc[0], y: mc[1], A: A * 2, B: B * 2, u, v }; }
    return best; }
  /* what is left of a lot once the hand buildings are taken out of it */
  const rest = (p, cuts) => clip('not', [p], cuts).filter(q => area(q) > 1500);
  const hands = (M.bld || []).map(b => ({ ...b, y: b.y * gy, f: b.f * gy })), feet = hands.map(b => { const q = rect(b.x, b.y, b.l, b.w, b.f); return { q, bb: bbox(q) }; }), offs = new Set(M.off || []), auto = [];
  for (const b of hands) kit(b.k, b.x, b.y, b.w, b.l, b.h, b.f, !!b.mir);

  /* a lot: empty when it is in M.off (a low wall round plain ground), only what is around a hand building when one stands on it, a small yard now and then, else a building */
  const paveAt = (q, z = 1.5) => cover(q, z, 'square', 400);
  function tree(x, y, k = 1) { box(G.solid, x, y, 0, 12 * k, 12 * k, 60 * k, 0, hx('#6b5444')); const g = hx(pick(['#6f9a5c', '#5f8c58', '#7da463'])); prism(G.solid, ngon(x, y, 44 * k, 6, r()), 50 * k, 100 * k, g, mul(g, 1.12), .6); prism(G.solid, ngon(x, y, 30 * k, 6, r()), 96 * k, 136 * k, mul(g, 1.08), mul(g, 1.2), .4); }
  function lot(L, ringCap) {
    const p = L.q, c = mid(p), key = Math.round(c[0] / 10) + ',' + Math.round(c[1] * gy / 10), S = L.S || style(...c);
    if (offs.has(key)) { paveAt(p); const base = hx(S.pal.walls[0]); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], Ll = len(a, b) || 1, q = [-(b[1] - a[1]) / Ll * 12, (b[0] - a[0]) / Ll * 12]; prism(G.solid, ccw([a, b, [b[0] + q[0], b[1] + q[1]], [a[0] + q[0], a[1] + q[1]]]), 0, 40, base); } return 0; }
    const bb = bbox(p), near = feet.filter(F => F.bb[0] < bb[2] && F.bb[2] > bb[0] && F.bb[1] < bb[3] && F.bb[3] > bb[1]).map(F => F.q);
    if (near.length) { const left = rest(p, near); if (Math.abs(left.reduce((s, q) => s + area(q), 0) - area(p)) > 300) { for (const q of left) paveAt(q); return 0; } }
    const hk = hash(c[0] * 1.3 + 5, c[1] * .7 - 3); if (!L.inner && hk < .05) { paveAt(p); if (area(p) > 9000) tree(...c, .9); return 0; } // a small yard
    const gap = 1.2 + hash(c[1], c[0]) * 2.5, q = clean((grow([p], -gap)[0] || []), 2.5); if (q.length < 3 || area(q) < 2000) { paveAt(p); return 0; }
    const roofy = hash(c[0] + 2, c[1] - 7) < S.pitch, cap = ringCap || capAt(q), h = Math.max(60, Math.min(rand(S.h[0], S.h[1], hash(c[1] - 3, c[0] + 1)) * (L.inner ? 1.3 : 1) * (roofy ? .85 : 1), cap)) * o.height;
    paveAt(p, 1); const blk = L.blk; building(q, h, L.clump ? { ...S, clump: L.clump } : S, L.u, roofy, blk ? i => { const a = q[i], b = q[(i + 1) % q.length], l = len(a, b) || 1, m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) / l * (gap + 16), (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * (gap + 16)]; return !inBlock(blk, ...m); } : null);
    const F = fit(q); if (F) { const fr = [L.u[1], -L.u[0]], alongU = Math.abs(F.u[0] * fr[0] + F.u[1] * fr[1]) > .7, dep = alongU ? F.A : F.B, wid = alongU ? F.B : F.A; auto.push({ key, k: roofy ? 'house' : S.i === 2 ? 'store' : 'cafe', x: Math.round(F.x * 10) / 10, y: Math.round(F.y * gy * 10) / 10, w: Math.round(wid), l: Math.round(dep), h: Math.round(h), a: Math.round(Math.atan2(fr[1], fr[0]) * gy * 180 / Math.PI) }); }
    return 1; }
  /* each block is cut with its own dice, so changing one block never moves the lots of another */
  const from = bareOf(M, gy), bare = from ? blocksOf(from) : walls; // the walls before any hand building joined them, so lots stay where they are when one is added or moved
  /* M.plain: the edge of every block is one low flat wall, exactly where the rules stop you. The houses stand back behind it and are only to look at */
  const BAND = 70, back = new Map(M.plain ? bare.map(w => [w, blocksOf(grow(w.paths, -BAND))]) : []);
  if (M.plain) for (const w of bare) { const side = hx('#8f8a86'), top = hx('#aaa49e'), high = 34;
    for (const p of w.paths) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b) || 1; Qd(G.solid, up3(a, 0), up3(b, 0), up3(b, high), up3(a, high), lit(side, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)); line(G.solid, a, b, 12, high + 1, ink); }
    for (const p of clip('not', w.paths, back.get(w).flatMap(b => b.paths))) fill(G.solid, p, high, top); }
  const inner = M.plain ? bare.flatMap(w => back.get(w)) : bare;
  let count = 0; for (const w of inner) { const m = mid(w.outer), seed = Math.round(Math.abs(area(w.outer)) / 100) * 31 + Math.round(m[0]) * 7 + Math.round(m[1]) * 131, rr = rng(seed), { out, core } = lots(w, rr), clump = clumpColor(...m);
    if (lw) for (const q of clip('not', grow(w.paths, lw, true), w.paths)) fill(G.solid, q, 4.8, ink); // the outline round the block, on the street
    for (const L of out) count += lot({ ...L, clump, blk: w });
    const fillCore = (q, level) => { const c = mid(q), S = style(...c), big = area(q), F = fit(q); // what is left in the middle: more lots facing in, a tall one in the city, or a yard
      const thick = 2 * big / q.reduce((s2, v, i) => s2 + len(v, q[(i + 1) % q.length]), 0); // how wide it is, about
      if (level < 3 && big > 40000 && thick > 110) { const k2 = lots({ outer: q, holes: [], paths: [q] }, rr, 1, thick * .75); for (const L of k2.out) count += lot({ ...L, clump, blk: w }); for (const q2 of k2.core) fillCore(q2, level + 1); return; }
      if (S.i === 2 && big > 12000 && F && Math.min(F.A, F.B) > 90) { count += lot({ q, u: F.u, S, inner: 1, clump, blk: w }); return; }
      paveAt(q, 1.2); if (big > 9000 && hash(c[0], c[1]) < .6) tree(...c, .8 + hash(c[1], c[0]) * .4); else if (big > 5000) { const f = Math.atan2(F ? F.u[1] : 0, F ? F.u[0] : 1); box(G.solid, c[0], c[1], 0, 40, 34, 30, f, hx('#9a8069')); box(G.solid, c[0] + 30, c[1] + 10, 0, 34, 30, 26, f + .3, hx('#8c735e')); } };
    for (const q of core) fillCore(q, 0); }

  /* ---------- sidewalks along every block, with a curb, drains in the alley, and vending machines, planters and power poles on them ---------- */
  const SW = 46;
  for (const w of M.plain ? [] : walls.flatMap(b => b.paths)) { const p = clean(w, 1.5), n = p.length, E = p.map((a, i) => { const b = p[(i + 1) % n], l = len(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, u, no: [u[1], -u[0]] }; });
    const has = E.map(e => { const m = [(e.a[0] + e.b[0]) / 2 + e.no[0] * (SW + 8), (e.a[1] + e.b[1]) / 2 + e.no[1] * (SW + 8)]; return e.l > 4 && onGround(...m) && !inWall(...m) && laneD(...m) > -30 && !onRail(...m); });
    let since = r() * 200, poles = null;
    for (let i = 0; i < n; i++) { const e = E[i]; if (!has[i]) { poles = null; continue; } const o2 = [e.a[0] + e.no[0] * SW, e.a[1] + e.no[1] * SW], o3 = [e.b[0] + e.no[0] * SW, e.b[1] + e.no[1] * SW], col = tone('walk', ...e.a);
      flatTri(G.ground, e.a, e.b, o3, 3, col); flatTri(G.ground, e.a, o3, o2, 3, col); Qd(G.solid, [...o2, -1], [...o3, -1], [...o3, 3.4], [...o2, 3.4], mul(curbC, .86)); line(G.solid, o2, o3, 7, 3.6, curbC);
      const nx = E[(i + 1) % n]; if (has[(i + 1) % n]) { const cr = e.u[0] * nx.u[1] - e.u[1] * nx.u[0]; if (cr > .02) { const a0 = Math.atan2(e.no[1], e.no[0]); let a1 = Math.atan2(nx.no[1], nx.no[0]); while (a1 < a0) a1 += 6.2832; const k = Math.max(1, Math.ceil((a1 - a0) / .35)); let prev = [e.b[0] + Math.cos(a0) * SW, e.b[1] + Math.sin(a0) * SW]; // a rounded corner
          for (let j = 1; j <= k; j++) { const t = a0 + (a1 - a0) * j / k, q = [e.b[0] + Math.cos(t) * SW, e.b[1] + Math.sin(t) * SW]; flatTri(G.ground, e.b, prev, q, 3, col); Qd(G.solid, [...prev, -1], [...q, -1], [...q, 3.4], [...prev, 3.4], mul(curbC, .86)); line(G.solid, prev, q, 7, 3.6, curbC); prev = q; }
          if (cr > .7 && hash(e.b[0] * .3, e.b[1] * .3) < .45) { const s0 = [e.b[0] + e.no[0] * SW * .5, e.b[1] + e.no[1] * SW * .5], at2 = k2 => [s0[0] + e.u[0] * k2, s0[1] + e.u[1] * k2]; let L = SW + 20; while (L < 700 && !solid(...at2(L))) L += 20; // a crossing over the side street, on from this sidewalk
            if (L < 700 && L > SW + 120 && laneD(...at2((L + SW) / 2)) > 30) for (let k2 = SW + 26; k2 < L - 30; k2 += 44) { const m = at2(k2); line(G.solid, [m[0] - nx.u[0] * 40, m[1] - nx.u[1] * 40], [m[0] + nx.u[0] * 40, m[1] + nx.u[1] * 40], 22, .8, white); }
            if (L < 700 && L > SW + 120 && laneD(...at2((L + SW) / 2)) > 30) { const m = at2(SW * .45); line(G.solid, [m[0] - nx.u[0] * 34, m[1] - nx.u[1] * 34], [m[0] + nx.u[0] * 34, m[1] + nx.u[1] * 34], 20, 3.3, tactile); } } } }
      const S = style(...e.a), alley = laneD(...o2) > 40;
      for (since += e.l; since > 300 / Math.max(.2, o.props); since -= 300 / Math.max(.2, o.props)) { const t = clamp(e.l - (since - 300 / Math.max(.2, o.props)), 20, e.l - 20), v = [e.a[0] + e.u[0] * t + e.no[0] * SW * .5, e.a[1] + e.u[1] * t + e.no[1] * SW * .5], f = Math.atan2(e.u[1], e.u[0]), what = hash(v[0] * .1, v[1] * .1);
        if (alley && what < .22) { const g = [v[0] + e.no[0] * (SW * .5 + 16), v[1] + e.no[1] * (SW * .5 + 16)]; prism(G.solid, rect(g[0], g[1], 40, 16, f), 0, 1.2, grate); }
        else if (what < .42) { const k2 = KIT.vending; if (k2) props.push({ asset: k2, x: v[0], y: v[1], face: f + Math.PI }); else { box(G.solid, v[0] - e.no[0] * 6, v[1] - e.no[1] * 6, 3, 34, 26, 74, f, hx(pick(['#8fd0c0', '#e0dcd2', '#c8564c', '#6c90c4'])), hx('#d8d8d8')); const fv = [v[0] + e.no[0] * 8, v[1] + e.no[1] * 8]; Qd(G.glow, [fv[0] - e.u[0] * 12, fv[1] - e.u[1] * 12, 30], [fv[0] + e.u[0] * 12, fv[1] + e.u[1] * 12, 30], [fv[0] + e.u[0] * 12, fv[1] + e.u[1] * 12, 70], [fv[0] - e.u[0] * 12, fv[1] - e.u[1] * 12, 70], hx('#eef6ff')); pool(...fv, 120, '#2e3550'); } }
        else if (what < .62) { box(G.solid, v[0] - e.no[0] * 8, v[1] - e.no[1] * 8, 3, 40, 20, 16, f, hx('#9a7a62')); const g = hx(pick(['#6f9a5c', '#5f8c58', '#7da463'])); prism(G.solid, rect(v[0] - e.no[0] * 8, v[1] - e.no[1] * 8, 36, 18, f), 19, 40, g, mul(g, 1.15), .7); }
        else if (what < .8 && S.d > .25) { const top = 300, pv = [v[0] + e.no[0] * 12, v[1] + e.no[1] * 12]; box(G.solid, ...pv, 0, 13, 13, top + 30, f, hx('#7a7470')); box(G.solid, ...pv, top, 8, 80, 7, f + Math.PI / 2, hx('#5d565c')); const here = [-32, 0, 32].map(k => [pv[0] + e.no[0] * k, pv[1] + e.no[1] * k]); if (poles && len(poles[1], here[1]) < 700) wire(poles, here, top + 8); poles = here; } } } }

  /* ---------- outside the map: the harbor by the sea in the bottom left, the outer city and its highway in the top right ---------- */
  const far = 24000, BIG = [[-far, -far], [far, -far], [far, far], [-far, far]], shore = grow(ground, 250, true), near = grow(ground, 520, true), nearIt = anyOf(near);
  const railCut = rail ? [rect(0, 0, (rail.half + 170) * 2, far * 2)] : [];
  /* the sea: everything on the far side of a line across the bottom left corner, past a quay round the map */
  const ax = dca, ay = gy * dsa, coastOf = v => v[0] * ax + v[1] * ay, cs = ground.flat().map(coastOf), cMin = Math.min(...cs), cMax = Math.max(...cs); // the coast runs square to the district line, in plain units
  let water = [], landFar = [BIG];
  if (o.sea !== 0) { water = clip('not', half(BIG, ax, ay, cMin + (cMax - cMin) * .2 * (o.sea || 1)), [...shore, ...railCut]); landFar = water.length ? clip('not', [BIG], water) : [BIG]; }
  const wet = anyOf(water), SEA = -46;
  for (const p of landFar) fill(G.solid, p, -14, hx('#6f6a65'));
  for (const p of shore) cover(p, -1, 'quay', 900, G.ground); // the quay round the map
  const seawall = hx('#958d84'), sea = hx('#5d7272'), foam = hx('#6b7e7d'), sand = hx('#a08d79');
  for (const p of water) { fill(G.solid, p, SEA, sea);
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], top = nearIt(...m) ? -1 : -14, beach = top === -1 && hash(Math.round(m[0] / 900), Math.round(m[1] / 900)) < .3, l = len(a, b) || 1, nw = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; // nw points into the water
      if (beach) { const a2 = [a[0] + nw[0] * 170, a[1] + nw[1] * 170], b2 = [b[0] + nw[0] * 170, b[1] + nw[1] * 170]; Qd(G.solid, [...a, top], [...b, top], [...b2, SEA + 3], [...a2, SEA + 3], sand); line(G.solid, a2, b2, 18, SEA + 4, foam); }
      else { Qd(G.solid, [...a, SEA], [...b, SEA], [...b, top], [...a, top], lit(seawall, -nw[0], -nw[1])); line(G.solid, [a[0] - nw[0] * 6, a[1] - nw[1] * 6], [b[0] - nw[0] * 6, b[1] - nw[1] * 6], 12, top + .5, mul(seawall, 1.1)); line(G.solid, [a[0] + nw[0] * 10, a[1] + nw[1] * 10], [b[0] + nw[0] * 10, b[1] + nw[1] * 10], 10, SEA + 1, foam); } } }
  if (water.length) { const wr = rng(o.seed * 31 + 5); // waves, piers, boats, a breakwater with a lighthouse
    for (let i = 0; i < 260; i++) { const x = mx + (wr() - .5) * hw * 4, y = my + (wr() - .5) * hh * 5; if (!wet(x, y) || !wet(x + 80, y) || !nearIt(x * .9 + mx * .1, y * .9 + my * .1) && wr() < .6) continue; line(G.solid, [x, y], [x + 50 + wr() * 70, y + (wr() - .5) * 10], 7, SEA + 1, foam); }
    const coast = []; for (const p of water) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b); if (l < 1) continue; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (nearIt(...m)) coast.push({ a, b, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nw: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }); }
    const boat = (x, y, f, k = 1) => { const hull = hx(pick(['#e8e4da', '#c95a4a', '#4f78a8', '#e2c060'], wr())), c = Math.cos(f), s = Math.sin(f), P = (a, b) => [x + c * a - s * b, y + s * a + c * b], q = ccw([P(-85 * k, -30 * k), P(55 * k, -30 * k), P(95 * k, 0), P(55 * k, 30 * k), P(-85 * k, 30 * k)]);
      prism(G.solid, q, SEA - 2, SEA + 22 * k, hull, hx('#b89a76')); box(G.solid, ...P(-30 * k, 0), SEA + 22 * k, 50 * k, 40 * k, 30 * k, f, hx('#f0ece2'), hx('#5f7f9a')); };
    let run = 0; for (const e of coast) { for (run += e.l; run > 950; run -= 950) { const t = clamp(e.l - (run - 950), 0, e.l), a = [e.a[0] + e.u[0] * t, e.a[1] + e.u[1] * t], L = 320 + wr() * 320, f = Math.atan2(e.nw[1], e.nw[0]), b = [a[0] + e.nw[0] * L, a[1] + e.nw[1] * L];
        if (!wet(...b) || !wet(a[0] + e.nw[0] * 40, a[1] + e.nw[1] * 40)) continue; prism(G.solid, ccw(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 64, f)), -8, -1, hx('#8a6f58'), hx('#a48668'));
        for (let k = 60; k < L; k += 110) for (const sd of [-1, 1]) box(G.solid, a[0] + e.nw[0] * k + e.u[0] * 28 * sd, a[1] + e.nw[1] * k + e.u[1] * 28 * sd, SEA, 10, 10, SEA * -1 - 6, 0, hx('#5c4a3e'));
        for (const sd of [-1, 1]) if (wr() < .75) { const k = 120 + wr() * (L - 160); boat(a[0] + e.nw[0] * k + e.u[0] * 80 * sd, a[1] + e.nw[1] * k + e.u[1] * 80 * sd, f + (wr() - .5) * .2, .9 + wr() * .3); } } }
    for (let i = 0; i < 6; i++) { const x = mx + (wr() - .5) * hw * 3, y = my + (wr() - .5) * hh * 4; if (wet(x, y) && wet(x + 120, y) && wet(x - 120, y) && !nearIt(x, y)) boat(x, y, wr() * 6.28, 1.1); }
    const tip = ground.flat().reduce((b, v) => coastOf(v) < coastOf(b) ? v : b), dir = [-ax, -ay]; // the breakwater runs out to sea from the corner
    let a = [tip[0] + dir[0] * 280, tip[1] + dir[1] * 280]; for (let k = 0; k < 40 && !wet(...a); k++) a = [a[0] + dir[0] * 60, a[1] + dir[1] * 60];
    if (wet(...a)) { const L = 1500, f = Math.atan2(dir[1], dir[0]); for (let k = 0; k < L; k += 70) { const v = [a[0] + dir[0] * k, a[1] + dir[1] * k]; box(G.solid, v[0], v[1], SEA, 80, 100 + (k % 140 ? 0 : 14), 42 + (k % 140 ? 0 : 6), f + (k % 140 ? .1 : -.1), hx(k % 140 ? '#b7b0a2' : '#a59e90')); }
      const e = [a[0] + dir[0] * (L + 40), a[1] + dir[1] * (L + 40)]; prism(G.solid, ngon(...e, 70, 8), SEA, 0, hx('#b7b0a2')); prism(G.solid, ngon(...e, 36, 8), 0, 150, hx('#f2eee6'), undefined, .82); prism(G.solid, ngon(...e, 30, 8), 150, 182, hx('#c9483c')); prism(G.glow, ngon(...e, 22, 8), 182, 214, hx('#fff1b8')); prism(G.solid, ngon(...e, 30, 8), 214, 240, hx('#c9483c'), undefined, .3); pool(...e, 300, '#6b5a26'); } }

  /* the highway: on concrete pillars outside the map in the city corner, behind the map from the camera, running off past the edge */
  const road = []; if (o.highway !== 0) { const ring = grow(ground, 760, true).sort((a, b) => area(b) - area(a))[0];
    if (ring) { const p = clean(ring, 4), n = p.length, good = p.map((v, i) => { const b = p[(i + 1) % n], no = [(b[1] - v[1]), -(b[0] - v[0])]; return district(...v) > .6 && no[1] / (Math.hypot(...no) || 1) > .3 && !wet(...v); });
      let best = null; for (let i = 0; i < n; i++) { if (!good[i] || good[(i - 1 + n) % n]) continue; let j = i, L = 0; while (good[j % n] && j - i < n) { L += len(p[j % n], p[(j + 1) % n]); j++; } if (!best || L > best.L) best = { i, j, L }; }
      if (best && best.L > 1500) { let pts = []; for (let k = best.i; k <= best.j; k++) pts.push(p[k % n]); for (let it = 0; it < 2; it++) pts = [pts[0], ...pts.slice(0, -1).flatMap((a, i) => { const b = pts[i + 1]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }), pts[pts.length - 1]];
        /* on along the road past its ends, bending away from the map */
        const ext = (A, B) => { const l = len(A, B) || 1, ob = len(B, [mx, my]) || 1, u0 = [(B[0] - A[0]) / l + (B[0] - mx) / ob, (B[1] - A[1]) / l + (B[1] - my) / ob], ul = Math.hypot(...u0) || 1, u = [u0[0] / ul, u0[1] / ul], out = []; for (let k = 200; k <= 5000; k += 200) { const v = [B[0] + u[0] * k, B[1] + u[1] * k]; if (nearIt(...v) || wet(...v)) break; out.push(v); } return out; };
        road.push(...ext(pts[1], pts[0]).reverse(), ...pts, ...ext(pts[pts.length - 2], pts[pts.length - 1])); } } }
  const roadD = (x, y) => { let m = 1e9; for (let i = 0; i + 1 < road.length; i++) { const a = road[i], b = road[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; };
  if (road.length > 1) { const HZ = 360, HW = 130, conc = hx('#9e968c'), deckC = hx('#6a6560'); let run = 0;
    for (let i = 0; i + 1 < road.length; i++) { const a = road[i], b = road[i + 1], l = len(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nn = [-u[1], u[0]], an2 = i ? (() => { const q = road[i - 1], l2 = len(q, a) || 1; return [-(a[1] - q[1]) / l2, (a[0] - q[0]) / l2]; })() : nn, na = [(an2[0] + nn[0]) / 2, (an2[1] + nn[1]) / 2], P = (v, n2, k) => [v[0] + n2[0] * k, v[1] + n2[1] * k];
      Qd(G.solid, [...P(a, na, -HW), HZ], [...P(b, nn, -HW), HZ], [...P(b, nn, HW), HZ], [...P(a, na, HW), HZ], deckC); if (i % 2) line(G.solid, a, b, 8, HZ + .5, white);
      for (const sd of [-1, 1]) { Qd(G.solid, [...P(a, na, sd * HW), HZ - 46], [...P(b, nn, sd * HW), HZ - 46], [...P(b, nn, sd * HW), HZ + 34], [...P(a, na, sd * HW), HZ + 34], lit(conc, nn[0] * sd, nn[1] * sd)); Qd(G.solid, [...P(a, na, sd * (HW - 14)), HZ + 34], [...P(b, nn, sd * (HW - 14)), HZ + 34], [...P(b, nn, sd * HW), HZ + 34], [...P(a, na, sd * HW), HZ + 34], mul(conc, 1.1)); Qd(G.solid, [...P(a, na, sd * (HW - 14)), HZ], [...P(b, nn, sd * (HW - 14)), HZ], [...P(b, nn, sd * (HW - 14)), HZ + 34], [...P(a, na, sd * (HW - 14)), HZ + 34], mul(conc, .85)); }
      for (run += l; run > 560; run -= 560) { const t = clamp(l - (run - 560), 0, l), v = [a[0] + u[0] * t, a[1] + u[1] * t], f = Math.atan2(u[1], u[0]); if (rail && Math.abs(v[0]) < rail.half + 200) continue; box(G.solid, ...v, -14, 62, 62, HZ - 46 + 14, f, mul(conc, .95)); box(G.solid, ...v, HZ - 80, 44, HW * 2 - 20, 34, f, conc); } } }

  /* ---------- the city goes on around the map: tall behind it, low in front, so nothing hides a lane. Sheds and warehouses on the quay by the sea ---------- */
  if (o.ring) for (const g of ground) { const p = clean(g, 3), done = []; let carry = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = len(a, b); if (l < 1) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], f = Math.atan2(u[1], u[0]); let s = carry;
      for (; s < l; s += 300) for (let row = 0; row < 4; row++) { const d = 200 + row * 330 - (row ? 0 : 50), x = a[0] + u[0] * s + n[0] * d, y = a[1] + u[1] * s + n[1] * d, S = style(x, y), sea = S.d < .3 && (wet(x + n[0] * 400, y + n[1] * 400) || wet(x, y));
        if (sea && row) continue; const W = sea ? 150 + r() * 150 : S.lw[0] * 1.3 + r() * (S.lw[1] - S.lw[0]) * 1.3, D = sea ? 100 + r() * 50 : Math.min(290, S.dep[1] * 1.2), q = ccw(rect(x, y, Math.min(290, W), D, f));
        if (done.some(v => Math.hypot(v[0] - x, v[1] - y) < 270) || q.some(v => onGround(...v) || wet(...v)) || (rail && Math.abs(x) < rail.half + 170) || (road.length && roadD(x, y) < 280)) continue; done.push([x, y]);
        const cap = n[1] < -.25 ? 110 + row * 15 : n[1] < .25 ? 200 + row * 70 : 900, h = Math.min(cap, rand(S.h[0], S.h[1]) * (sea ? .8 : 1 + row * .25) * (n[1] > .25 ? 1.25 : 1)) * o.height;
        building(q, h, sea ? { ...S, rise: .5, clump: { wall: mul(hx(pick(['#9a8270', '#a08672', '#958d84'])), .95 + r() * .1), roof: hx(pick(['#6e8180', '#8f8a85', '#7b8788', '#b56c4a'])) } } : { ...S, clump: clumpColor(Math.round(x / 700) * 700, Math.round(y / 700) * 700, S.d) }, u, sea || undefined); count++;
        if (sea && r() < .6) { const v = [x - n[0] * (D / 2 + 40), y - n[1] * (D / 2 + 40)]; if (!onGround(...v)) for (let k = 0; k < 3; k++) box(G.solid, v[0] + u[0] * k * 42, v[1] + u[1] * k * 42, -1, 36, 30, 22 + (k % 2) * 20, f, hx(pick(['#9a8069', '#7a8ea0', '#b0705c']))); } }
      carry = s - l; } }

  /* ---------- towers: a small pagoda by the harbor, a signal mast in the city ---------- */
  /* with o.towers off they are left out of the city and handed back one by one, standing at 0, 0, so the game can take one away when it falls */
  const apart = []; for (const t of towers) { const k = t.kind === 'nexus' ? 1.9 : t.kind === 'inhib' ? .8 : 1.25, lamp = hx(t.team ? '#ff8a7a' : '#8fb4ff'), x = o.towers === false ? 0 : t.x, y = o.towers === false ? 0 : t.y, T0 = o.towers === false ? { solid: MG(), glow: MG() } : G; pool(t.x, t.y, 330 * k, t.team ? '#5a2a2a' : '#2a3a62'); if (T0 !== G) apart.push({ x: t.x, y: t.y, layers: T0 });
    if (district(t.x, t.y) >= .5) { prism(T0.solid, ngon(x, y, 62 * k, 8, .39), 0, 26, hx('#7c819a')); prism(T0.solid, ngon(x, y, 34 * k, 6), 26, 190 * k, hx('#a3a8bf'), undefined, .55); prism(T0.glow, ngon(x, y, 33 * k, 8), 190 * k, 214 * k, lamp); prism(T0.solid, ngon(x, y, 40 * k, 8), 214 * k, 224 * k, hx('#6c728c')); prism(T0.solid, ngon(x, y, 5 * k, 5), 224 * k, 290 * k, hx('#6c728c')); continue; }
    prism(T0.solid, ngon(x, y, 62 * k, 8, .39), 0, 26, hx('#8d888c')); let z = 26; for (let i = 0; i < 3; i++) { const w = (70 - i * 14) * k; box(T0.solid, x, y, z, w, w, 46 * k, 0, hx('#9a7468')); box(T0.glow, x, y, z + 14 * k, w + 2, w + 2, 18 * k, 0, lamp, lamp); z += 46 * k; prism(T0.solid, rect(x, y, w * 1.75, w * 1.75), z, z + 24 * k, hx('#535b78'), undefined, .5); z += 20 * k; } prism(T0.solid, ngon(x, y, 4 * k, 5), z, z + 46 * k, hx('#b59a6a')); }
  /* ---------- the train: three cars with flat roofs you can stand on. Its middle is at 0, 0 and it drives toward +y ---------- */
  const TR = { solid: MG(), glow: MG(), pool: MG(), lamp: MG() }, car = { w: 150, l: 480, gap: 26, n: 3, top: 150 }, body = hx('#c3c6d6'), band = hx('#7d86c4'), dark = hx('#454a63'); car.len = car.n * car.l + (car.n - 1) * car.gap;
  for (let i = 0; i < car.n; i++) { const y = -car.len / 2 + car.l / 2 + i * (car.l + car.gap); box(TR.solid, 0, y, 14, car.w - 26, car.l - 40, 16, 0, dark); box(TR.solid, 0, y, 28, car.w, car.l, car.top - 28, 0, body, hx('#a3a8bd')); if (i) box(TR.solid, 0, y - car.l / 2 - car.gap / 2, 34, car.w - 50, car.gap + 4, 96, 0, dark);
    for (const e of [-1, 1]) { const x = e * (car.w / 2 + 1), side = (g, y0, y1, z0, z1, c, o = 0) => Qd(g, [x + e * o, y0, z0], [x + e * o, y1, z0], [x + e * o, y1, z1], [x + e * o, y0, z1], c); side(TR.solid, y - car.l / 2, y + car.l / 2, 44, 60, band); side(TR.solid, y - car.l / 2, y + car.l / 2, 136, 143, band); for (let k = 0; k < 5; k++) { const c = y - car.l / 2 + 48 + k * 96; side(TR.glow, c - 32, c + 32, 76, 122, hx('#f6e6c2'), 1); } for (const k of [-96, 96]) side(TR.solid, y + k - 24, y + k + 24, 32, 128, mul(body, .82), .5); box(TR.solid, e * (car.w / 2 - 5), y, car.top, 6, car.l - 10, 7, 0, band); }
    for (const k of [-130, 130]) box(TR.solid, 0, y + k, car.top, 62, 84, 12, 0, hx('#878da6')); }
  for (const e of [-1, 1]) { const y = e * (car.len / 2 + 1), f = (g, x0, x1, z0, z1, c, o = 0) => Qd(g, [x0, y + e * o, z0], [x1, y + e * o, z0], [x1, y + e * o, z1], [x0, y + e * o, z1], c); f(TR.solid, -62, 62, 78, 132, dark); f(TR.solid, -75, 75, 44, 60, band, .5); for (const x of [-48, 48]) f(TR.glow, x - 13, x + 13, 48, 66, hx(e > 0 ? '#fff6dc' : '#e0564a'), 1.5); }
  { const y0 = car.len / 2 - 40, y1 = y0 + 760, c = hx('#8a8270'); TR.pool.tri([-230, y0, 13], [230, y0, 13], [230, y1, 13], [0, .35], [1, .35], [1, 1], c, -2); TR.pool.tri([-230, y0, 13], [230, y1, 13], [-230, y1, 13], [0, .35], [1, 1], [0, 1], c, -2); }
  if (rail) for (const l of paths) { const c = steps(l).find(c => Math.abs(c.p[0]) < 66); if (c) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const k of [-22, 22]) prism(TR.lamp, ngon(sx * (rail.half + 60) + k, c.p[1] + sy * (l.w / 2 - 30), 12, 6), 194, 224, hx('#ff6a5c')); }
  return { layers: G, towers: apart, train: rail ? { ...car, layers: TR, tracks, reach } : null, props, smog: M.brush.map(flip).map(ccw).filter(p => area(p) > 20000), district, style, buildings: count, auto, houses };
}
root.City = { build, plain, DEFAULT, LOOK, KIT, SIGNS, KINDS, STYLE, SHAPES };
})(typeof window !== 'undefined' ? window : globalThis);
