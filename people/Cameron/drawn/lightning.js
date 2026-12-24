'use strict';
/* Lightning burst, after GIFs 3, 10, 12 and 21. Drawn with the push going along +x, then turned to where it goes.
   Rules: blade (a new one each drawing), slivers of the last blade (same place, only thinner), smoke = lumps - bites with hooks hidden inside, lines that keep their path and break at their thin places */
const Lightning = (() => {
/* far away from a shape the distance to its box is enough, which is much quicker */
const boxed = (f, P) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), r = Math.max(0, ...P.map(p => p[2] || 0)) + 1, a = Math.min(...X) - r, b = Math.max(...X) + r, c = Math.min(...Y) - r, e = Math.max(...Y) + r; return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 14 ? m : f(x, y); }; };
const line = P => boxed(stroke(P), P);
/* an outline with sharp points. The third number bends the edge to the next point inward: that is what makes a point look pulled out. Go round against the clock */
const ink = P => { const L = []; P.forEach(([x, y, b = 0], i) => { const [X, Y] = P[(i + 1) % P.length]; if (!b) return L.push([x, y]); const cx = (x + X) / 2 - (Y - y) * b * 2, cy = (y + Y) / 2 + (X - x) * b * 2; for (let j = 0; j < 7; j++) { const t = j / 7, q = 1 - t; L.push([q * q * x + 2 * q * t * cx + t * t * X, q * q * y + 2 * q * t * cy + t * t * Y]); } }); return boxed(poly(L), L); };
const any = L => (x, y) => { let m = FAR; for (const f of L) m = Math.min(m, f(x, y)); return m; };
const turn = (f, a, s = 1) => { const c = Math.cos(a) / s, q = Math.sin(a) / s; return (x, y) => f(x * c + y * q, y * c - x * q) * s; };
const thin = (P, m, less = 0) => P.map(([x, y, r]) => [x, y, r * m - less]);
/* a soft line through a few points, radius too */
const soft = (P, n = 6) => { const L = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++) { const t = j / n, g = (m, k) => P[clamp(m, 0, P.length - 1)][k]; L.push([0, 1, 2].map(k => { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), e = g(i + 2, k); return k === 2 ? mix(b, c, t) : .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3); })); } return L; };

/* ---------- the blades ---------- */
const B0 = ink([[250, 8, .03], [112, 30], [128, 50], [92, 38, .03], [34, 40, .1], [6, 78, .08], [-6, 44], [-34, 58, .06], [-44, 27, .05], [-120, 12, .02], [-214, 8], [-140, -4], [-196, -26, .04], [-92, -24, .06], [-40, -34, .1], [-58, -66, .1], [-14, -42], [10, -56, .08], [22, -32, .05], [100, -14], [92, -28], [150, -8, .02]]);
/* the second one is open in the middle: four torn pieces round a hole */
const A1 = -1.05, R1 = ink([[268, -6, .07], [100, 20], [78, 22, .06], [84, 158, .05], [40, 62, .1], [30, 34], [50, 12, .13], [44, -32, .1], [58, -62], [70, -42], [96, -56, .07], [88, -20, .05]]),
  L1 = ink([[-208, 16, .06], [-106, -6], [-120, -22], [-98, -26], [-116, -50, .08], [-72, -54, .1], [-40, -78], [-58, -160, .06], [-14, -92, .1], [8, -74], [-8, -56, .13], [-48, -38, .14], [-58, 6, .1], [-36, 36], [-64, 31, .05], [-104, 27, .05]]),
  T1 = ink([[-12, 128, .1], [-26, 68, .08], [-40, 52], [-14, 56], [-4, 40], [4, 72, .12], [16, 58], [56, 146, .05], [14, 94, .16]]), D1 = ink([[6, -62], [0, -96, .08], [15, -80], [30, -122, .1], [35, -84], [54, -98, .08], [30, -56, .1]]);
/* the third: fat again, leaning the other way, with one long arm across */
const A2 = .5, M2 = ink([[214, -8, .05], [92, 26], [104, 54, .05], [70, 38, .02], [40, 38, .13], [26, 122, .1], [-8, 40, .1], [-60, 28, .03], [-168, 34, .05], [-104, 6, .05], [-186, -30, .06], [-62, -26, .1], [-34, -34, .13], [-50, -96, .12], [6, -34, .1], [66, -22, .03]]);

/* what is left of the third blade: fat torn heads at its ends, threads between them. They stay where they are and lose the same width all round, so the threads go first */
const S2 = [any([line(soft([[128, 16, 15], [96, 10, 8], [62, -4, 5], [36, -20, 4], [22, -38, 2.4]])), ink([[212, -8, .04], [138, 32], [122, 58, .06], [112, 26], [92, 24], [110, 2, .05], [150, -14, .03]])]),
  any([line(soft([[36, 12, 9], [30, 30, 6], [20, 56, 5], [16, 84, 4], [28, 124, 1]])), line(soft([[36, 12, 9], [8, 16, 7], [-28, 18, 5.4], [-62, 28, 4.6], [-88, 46, 6], [-98, 62, 1]])), ink([[58, -6, .05], [44, 24], [22, 24, .05], [10, 12]])]),
  any([line(soft([[-118, -18, 13], [-90, -20, 7], [-66, -32, 5], [-50, -56, 5], [-48, -78, 6], [-56, -106, 1]])), ink([[-196, -32, .04], [-120, -34], [-96, -26], [-100, -10], [-122, -4], [-176, 40, .05], [-138, -10]])])];

/* ---------- the smoke: lumps, minus bites. The claws and the web are hidden inside from the start, they are what the bites leave ---------- */
const LUMPS = [[-52, -10, 74], [44, 22, 61], [102, -14, 42], [-26, 64, 36], [6, -62, 34], [-110, 32, 32]], CURL = line(soft([[84, -40, 22], [128, -52, 17], [156, -30, 10], [156, -8, 1]]));
/* a claw round a lump: straight facets outside, a hollow inside with a step in it */
const claw = (x, y, r, a0, a1, w, step = .5) => { const P = [], at = (a, q) => [x + Math.cos(a) * q, y + Math.sin(a) * q]; for (let i = 0; i <= 6; i++) P.push(at(mix(a0, a1, i / 6), r)); const k = t => Math.sin(Math.PI * clamp(t)) ** .8; for (let q = 11; q > 0; q--) { const t = q / 12; if (Math.abs(t - step) < .05) { P.push(at(mix(a0, a1, step + .04), r - w * k(step))); P.push(at(mix(a0, a1, step), r - w * k(step) * .74)); } else P.push(at(mix(a0, a1, t), r - w * k(t) * (t < step ? mix(.74, 1, clamp((step - t) * 3)) : 1))); } return ink(P); };
const CLAWS = [[claw(-54, -8, 72, 1.95, 3.35, 26, .4), 1], [claw(-54, -8, 72, 3.0, 5.25, 40, .6), 1.1], [claw(44, 22, 60, .1, 2.35, 37, .62), 1], [claw(102, -14, 41, -1.9, 1, 25, .55), .95], [claw(4, -62, 34, 3.3, 6, 22, .35), 1], [claw(-110, 32, 32, 1.2, 4, 20), 1.1], [claw(-26, 64, 36, .8, 3, 18), 1.1], [line(soft([[156, -8, 1], [152, -32, 8], [128, -48, 11], [104, -48, 4]])), 1],
  [line(soft([[62, 56, 5], [36, 44, 9], [18, 22, 7], [14, 0, 10], [-2, -20, 14], [-24, -34, 8], [-52, -58, 6]])), 1.9], [line(soft([[14, 0, 8], [34, -8, 6], [54, -28, 1]])), 1.9], [line(soft([[-2, -20, 8], [-24, 2, 6], [-50, 6, 1]])), 1.9]];
/* bites: x, y, the drawing it starts in, its size then, how much it grows, stretch, turn. They come in from the edge */
const BITES = [[82, -72, 5, 50, 9, 1.5, .5], [-30, 112, 5, 38, 10, 1.3, .3], [-126, -36, 7, 40, 10, 1.2, 1], [42, -22, 6, 36, 11, 1.4, .7], [-34, 62, 6, 35, 12, 1.3, .9], [-64, -34, 7, 24, 12, 1.4, .9], [52, 18, 7, 20, 13, 1.2, 2], [100, 0, 7, 20, 9, 1, 0], [16, 98, 6, 28, 10, 1, 0], [-24, -96, 6, 24, 12, 1.2, 0], [-104, 28, 8, 20, 10, 1, 0]];

/* ---------- the lines: a long calm stretch, then a quick kink. Fat at the knees, thin between ---------- */
const LINES = [[6, [[140, 52, 1], [130, 34, 3.6], [126, 8, 5.4], [114, -22, 6], [94, -42, 3.4], [88, -58, 7], [64, -58, 3], [28, -66, 4.6], [8, -60, 6.4], [2, -84, 3], [-12, -98, 1]]], [7, [[88, -58, 6], [104, -74, 2.8], [99, -92, 5.2], [114, -118, .8]]], [7, [[130, 34, 4], [150, 28, 2.8], [162, 42, 5], [178, 34, .8]]],
  [7, [[16, 34, 1], [-14, 40, 3.4], [-46, 32, 5.8], [-76, 32, 3.4], [-88, 42, 6.6], [-96, 14, 3], [-126, 6, 4.8], [-150, 0, 6], [-150, -20, 2.8], [-174, -36, 1]]], [8, [[-88, 42, 5], [-84, 62, 2.6], [-98, 74, 4.8], [-96, 94, .8]]],
  [8, [[-32, 92, 1], [-14, 104, 5.6], [2, 90, 3], [32, 78, 6], [62, 68, 3.4], [74, 76, 5.4], [94, 60, .8]]], [9, [[32, 78, 5], [27, 58, 2.8], [38, 44, .8]]]];
const LIFE = [[.9, 0], [1.35, .4], [1.35, .4], [1.3, .9], [1.25, 1.7], [1.2, 2.6], [1.15, 3.4], [1.12, 4.3], [1.08, 5], [1.05, 5.7]];

/* ---------- the small one: one torn blade. It opens in the middle and only its points are left ---------- */
const S0 = ink([[176, 58, .08], [92, 44], [74, 74, .08], [40, 42, .06], [-50, 22, .05], [-104, -18], [-66, -36, .02], [30, -44, .06], [128, -46, .1], [84, -14, .1]]);
/* what will be left: three long arms, each a fat torn head and a thread back to the middle. Early they are so fat that they are one blade, then they lose width all round */
const ARMS = [any([line(soft([[150, 56, 13], [116, 46, 10], [70, 44, 6], [22, 30, 5], [-16, 4, 6], [-44, -24, 2]])), ink([[222, 104, .07], [146, 76], [126, 44], [150, 38], [198, 26, .08], [168, 60, .04]])]),
  any([line(soft([[-94, 34, 13], [-76, 12, 9], [-50, -10, 6], [-24, -28, 4], [8, -40, 1]])), ink([[-160, 122, .07], [-112, 30, .03], [-122, 14, .04], [-70, -2], [-72, 30, .09]])]), any([line(soft([[-30, -36, 1], [10, -44, 4], [48, -40, 6], [80, -38, 8]])), ink([[186, -74, .05], [104, -24], [66, -28, .1], [62, -44], [84, -72, .06], [92, -50, .08]])])];
/* the whole blade with the arms hidden in it, and the bites that lay them bare: x, y, size in drawing 1 and 2, stretch, turn */
const S1 = ink([[222, 104, .06], [128, 84], [60, 78, .03], [-14, 48, .1], [-66, 46, .06], [-160, 122, .05], [-112, 30, .04], [-124, 12, .06], [-70, -32, .04], [-6, -64, .05], [52, -58, .05], [84, -72, .06], [106, -56, .05], [186, -74, .06], [118, -14, .1], [146, 34], [198, 26, .05], [172, 60, .04]]), HOLES = [[58, 4, 20, 41, 1.8, .4], [-34, 40, 0, 40, 1.35, -.5], [120, 6, 25, 32, 1.5, .1], [30, 88, 0, 26, 2, .3], [-70, -62, 0, 34, 1.5, -.4]];
const LESS = [0, 0, 0, 0, 2.6, 5, 7.2, 9.2, 11];
function small(d) { if (!d) return [S0]; if (d > 8) return []; const H = HOLES.filter(h => h[d + 1] > 0).map((h, i) => round(h[0], h[1], h[d + 1], { seed: i + 3, s: h[4], rot: h[5], nicks: 2 })); return [(x, y) => { let m = FAR, e = FAR; for (const a of ARMS) m = Math.min(m, a(x, y)); m += LESS[d]; if (d < 3) { for (const h of H) e = smin(e, h(x, y), 6); m = smin(m, Math.max(S1(x, y), -e), 5); } return m; }]; }

/* chips torn off by the second blade: big, medium and small, they hang where they are and get thin */
const CHIPS = [[118, 96, 21, 8, .9], [-128, 66, 15, 6, 2.6], [-60, -118, 24, 8, 4.4], [66, -112, 12, 5, 5.1], [146, 40, 9, 4, .3], [-146, -60, 11, 4, 3.6], [20, 134, 9, 4, 1.5]].map(([x, y, l, w, a]) => { const c = Math.cos(a), q = Math.sin(a); return ink([[l, 0, .06], [-l * .3, w], [-l, w * .5, .1], [-l * .4, -w * .7, .04]].map(([u, v, b]) => [x + u * c - v * q, y + u * q + v * c, b])); });
/* the tips of the blade before: one drawing long they stay as a dark trace */
const far = (f, r, k) => (x, y) => Math.max(f(x, y) + k, r - Math.hypot(x, y));
function ghost(d) { return d === 1 ? [far(B0, 96, 2)] : d === 2 ? [far(turn(any([R1, L1]), A1), 122, 1)] : d === 3 ? [far(turn(M2, A2), 128, 3), ...CHIPS.map(c => (x, y) => c(x, y) + 1)] : []; }
function light(d) { // the hot part, without a turn
  if (d === 0) return [B0]; if (d === 1) return [turn(any([R1, L1, T1, D1]), A1)];
  if (d === 2) { const old = turn(any([R1, L1, T1, D1]), A1), hole = round(4, 4, 88, { seed: 3, s: 1.1 }); return [turn(M2, A2), ...CHIPS, (x, y) => Math.max(old(x, y) + 7, -hole(x, y))]; }
  const L = [], k = { 3: 0, 4: 3.4, 5: 7, 6: 10 }[d]; if (k !== undefined) L.push(...S2.map(q => turn((x, y) => q(x, y) + k, A2)), ...CHIPS.map(c => (x, y) => c(x, y) + [0, 0, 0, .4, 1.6, 2.6, 3.4][d]));
  for (const [from, P] of LINES) { const w = LIFE[d - from]; if (w) L.push(line(thin(d === from ? P.slice(0, Math.ceil(P.length * .6)).map((p, i, a) => i === a.length - 1 ? [p[0], p[1], .6] : p) : P, ...w))); }
  return L; }
function smoke(d) { if (d < 3 || d > 17) return null; const m = [.62, .92, 1][d - 3] ?? 1, lumps = (d === 3 ? LUMPS.slice(0, 3) : LUMPS).map(([x, y, r], i) => round(x * m, y * m, r * m, { seed: i + 2, nicks: 4, deep: .1 }));
  const bites = BITES.filter(b => d >= b[2]).map(([x, y, a, r, v, s, rot], i) => round(x, y, r + v * (d - a), { seed: i + 20, nicks: 3, deep: .13, s, rot })), less = [0, 0, 0, 0, 0, 0, 0, 0, 0, .6, 1.8, 3.2, 4.8, 6.4, 8, 9.4, 10.8, 12][d];
  const f = (x, y) => { let b = d > 3 ? CURL(x, y) : FAR, h = FAR, e = FAR; for (const l of lumps) b = smin(b, l(x, y), 5); if (d < 6) { for (const q of bites) e = smin(e, q(x, y), 8); return Math.max(b, -e); } if (b > 8) return b;
    for (const [q, v] of CLAWS) h = Math.min(h, q(x, y) + less * v); if (d < 10) { for (const q of bites) e = smin(e, q(x, y), 8); h = smin(h, Math.max(b, -e), 6); } return Math.max(h, b); };
  /* second tone: the lumps drawn again, smaller and thrown the way of the push, with the same bites. Third: the hollow side, where the smoke is cut open. It faces the middle */
  const inner = d < 8 ? (x, y) => { const a = f(x, y); if (a > 2) return a; let b = FAR; LUMPS.forEach(([X, Y, r], i) => { if (d > 3 || i < 3) b = smin(b, round2[i](x / m, y / m) * m, 4); }); return Math.max(a, b); } : null;
  const hollow = d > 4 ? (x, y) => { const a = f(x, y); if (a > 2) return a; const l = Math.hypot(x, y) || 1, w = 8 + 5 * Math.sin(3 * Math.atan2(y, x) + 1), k = Math.max(0, 1 - w / l); return Math.max(a, -f(x * k, y * k)); } : null;
  return { f, inner, hollow }; }
const round2 = LUMPS.map(([x, y, r], i) => round(x + r * .24, y + r * .1, r * [.7, .66, .6, .62, .55, .5][i], { seed: i + 40, nicks: 5, deep: .16, uneven: .07 }));
return { light, small, smoke, ghost, turn, any }; })();
const INK = { dark: '#0c1020', smoke: '#444b70', mid: '#5b638f', open: '#8790bf', edge: '#6cc6ff', core: '#f1fbff', glow: '#2a78ff' };
/* flat: 1 only the shapes. Layers back to front. glow: this layer also shines, in that color */
function lightning(d, { f = 1.05, big = 1, flat = 0 } = {}) { const L = [], T = q => Lightning.turn(q, f), S = big && Lightning.smoke(d), q = Lightning.any(big ? Lightning.light(d) : Lightning.small(d)), put = (g, col, glow) => { if (g) L.push({ col, f: T(g), glow }); };
  if (flat) { if (S) put(S.f, '#8f95b8'); put(q, INK.core); return L; }
  if (big) for (const g of Lightning.ghost(d)) put(g, INK.dark);
  if (S) { put(S.f, INK.smoke); put(S.inner, INK.mid); put(S.hollow, INK.open); }
  put(q, INK.edge, INK.glow); put((x, y) => q(x, y) + (d < 3 ? 1.6 : 1.3), INK.core); return L; }
