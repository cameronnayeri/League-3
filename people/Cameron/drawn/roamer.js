'use strict';
/* Roamer's effects in version 3 of style 2 (public/fx/roamer-cel.js says when each one plays). Drawn with kit.js, baked by bake.js, all of them toward the right: the game turns them.
   The colors are those of his old look: a violet body, nearly white where it is hot, and his near black.
     rflare   the shot leaves his hand       rbolt   one piece of its way, the front first, then what stays behind it       rhit   it lands
   The logic is the one of the energy shot: full at once, then round bites from behind take the paint away, and the claws on the far side are what they leave */
{
const BODY = '#7a2bf5', HOT = '#f3e8ff', GLOW = '#8a45ff';
/* bites: [x, y, r, stretch, turn]. They come in over an edge and grow, so they join. less: all of it also gets that much thinner, unevenly, so thin places break first */
const bitten = (f, B, less = 0, seed = 1) => { const H = B.map(([x, y, r, s = 1, rot = 0], i) => round(x, y, r, { s, rot, seed: seed + i * 1.7, nicks: 2, deep: .12 })); return (x, y) => { let d = f(x, y); if (d > 16) return d; for (const h of H) d = Math.max(d, -h(x, y)); return d + less * (1 + .5 * Math.sin(x / 11 + y / 19 + seed) * Math.sin(y / 9 - x / 23)); }; };
/* the light tone: only where there is still paint behind it and in front of it */
const lit = (f, by = 5, back = 12, front = 16) => (x, y) => { const d = f(x, y); if (d > -by) return d + by; return Math.max(d + by, f(x - back, y) + 1, f(x + front, y) + 1); };
const two = (f, o = {}) => [{ col: BODY, f, glow: GLOW, slack: 5 }, ...(o.cold ? [] : [{ col: HOT, f: lit(f, o.by, o.back, o.front), slack: 9 }])];

/* ---------- the flare at his hand: a claw that opens round it, a thorn leaves its middle ---------- */
const F = (...L) => any(L.map(([x0, y0, x1, y1, w, curl = 0, at = .3, foot = .35]) => line(leaf(x0, y0, x1, y1, w, { curl, at, foot }))));
const FL = [
  F([-6, 0, 38, 4, 7, .06]),
  F([-10, 0, 92, 7, 15, -.05, .24], [-6, 4, 26, 32, 8, -.34, .3], [-4, -6, 34, -20, 6, .3, .3]),
  F([-12, 0, 136, 8, 20, -.04, .34], [-14, 8, 58, 40, 10, -.36, .35], [30, -6, 96, -26, 9, .16, .2], [-10, -10, 22, -40, 9, .42, .4], [44, 8, 92, 25, 7, -.12, .2]),
];
function rflare(d) { if (d < 3) return two(FL[d], { by: d ? 5 : 3.5 });
  const g = [[[-14, 0, 17, 1.3], [40, -19, 10, 1.9, .1]], [[-8, -2, 23, 1.5], [48, -17, 14, 2.2, -.05], [46, 24, 9, 1.6, .3]], [[0, -2, 25, 1.7], [56, -14, 16, 2.4, -.05], [50, 22, 13, 1.7, .3]], [[2, -2, 27, 1.7], [60, -13, 17, 2.6, -.05], [52, 22, 15, 1.7, .3], [84, 20, 11, 1.6, -.2]]][Math.min(3, d - 3)];
  return two(bitten(FL[2], g, [0, 1, 2.4, 4.2][d - 3], 3), { cold: d > 5, by: 5 }); }

/* ---------- the bolt. Each drawing stays where it was made: first the front, a heavy thorn with two strands of ghost light wound behind it, then only the strands, then claws, then scraps ---------- */
const strand = (x0, x1, y, w, ph, s) => line(along(14, t => { const x = mix(x0, x1, t); return [x, y + s * 15 * Math.cos(ph + t * 4.4), w * Math.sin(Math.PI * Math.min(1, .12 + t * .95)) ** .6 * (.55 + .9 * Math.abs(Math.sin(t * 5 + ph * 2)))]; }));
const S = P => ink(P), HEAD = [S([[48, 2], [20, 17, -.06], [-2, 21], [-4, 14, .06], [-34, 29], [-22, 11, .06], [-66, 8], [-24, -3, .05], [-52, -20], [-14, -14, .05], [-6, -24], [18, -15, -.06]]), S([[48, -1], [22, 14, -.06], [0, 25], [-6, 13, .06], [-58, 21], [-24, 5, .06], [-42, -4], [-22, -9, .05], [-40, -28], [-6, -17, .05], [16, -18, -.06]])];
function rbolt(d, { big } = {}) { const v = big ? 1 : 0, a = strand(-112, 6, 0, 8.5, v ? .3 : 1.1, 1), b = strand(-104, -2, 0, 5.5, v ? .9 : .2, -1), tail = any([a, b]);
  if (d === 0) return two(any([HEAD[v], (x, y) => Math.max(tail(x, y), x + 14)]), { by: 5, back: 8, front: 14 });
  const w = strand(-112, 6, 0, 8.5, v ? .3 : 1.1, 1), n = d - 1, f = any([w, b]);
  return two(bitten(f, [[-96, v ? 12 : -12, [9, 15, 18, 19][n], 1.5], [-44, v ? -16 : 15, [11, 17, 20, 21][n], 1.7, .2], [2, 6, [8, 15, 19, 20][n], 1.3]], [0, 1.4, 3.2, 5][n], 5 + v * 3), { cold: d > 2, by: 3.6, back: 6, front: 8 }); }

/* ---------- the hit: flat against whoever is hit for two drawings, then it goes through and comes out as blades ---------- */
const HT = [
  F([-4, 48, -10, -40, 10, -.07, .45, .1]),
  F([-2, 62, -14, -56, 14, -.12, .5, .1], [-10, 14, 62, 27, 13, -.08, .3, 1], [-12, -16, 30, -28, 11, .1, .3, 1], [-6, 36, 22, 52, 8, -.1, .3, 1]),
  F([0, 64, -16, -60, 15, -.16, .5, .1], [-14, 10, 146, 25, 22, -.06, .28, 1], [-12, -18, 78, -44, 15, .12, .3, 1], [-8, 34, 50, 64, 11, -.16, .3, 1], [26, 2, 88, -8, 9, .1, .3, 1]),
];
function rhit(d) { if (d < 3) return two(HT[d], { by: d ? 5.5 : 3.5, back: d ? 5 : 1, front: d ? 14 : 1 });
  const n = Math.min(4, d - 3), B = [[[-26, 4, 22, 1, 0], [54, -14, 12, 2, -.2]], [[-14, 2, 29, 1.2, 1.4], [60, -14, 16, 2, -.2], [30, 48, 10, 1.7, .5]], [[-8, 0, 33, 1.3, 1.3], [66, -11, 18, 2.2, -.1], [34, 48, 14, 1.8, .5], [84, 40, 14, 1.5, -.2]], [[-6, 0, 35, 1.3, 1.3], [70, -10, 19, 2.3, -.1], [36, 47, 16, 1.9, .5], [80, 34, 17, 1.4, -.2]], [[-4, 0, 36, 1.3, 1.3], [72, -10, 20, 2.4, -.1], [36, 47, 17, 1.9, .5], [76, 28, 20, 1.35, -.2]]][n];
  return two(bitten(HT[2], B, [0, .8, 2.2, 3.8, 5.4][n], 7), { cold: d > 5, by: 5 }); }
/* ---------- W on the street, seen from above: a circle of 320. Its front is a new torn band in every drawing, as far as the rules are by then (the edge after five).
   A band is never moved: where it was, bites from the inside eat it, and thin arcs of it stay behind for a moment. That gives the rings of his old look ---------- */
const RIM = 320, OUT = [.24, .46, .67, .85, 1], TURNS = [.4, 2.9, 5.1, 1.7, 3.9];
const wave = (g, n) => { const V = Array.from({ length: n }, () => g()); return t => { const x = ((t % 1) + 1) % 1 * n, i = Math.floor(x), k = x - i; return mix(V[i], V[(i + 1) % n], k); }; };
/* one band. j: which one, a: how many drawings old. Claws on its inner side all lean the same way round, big, middle and small ones */
const bands = OUT.map((o, j) => { const g = dice(31 + j * 7), R = RIM * o, fat = wave(g, 5 + j), cut = wave(g, 9 + j * 2), last = j === 4, claws = [], n = 3 + j; let t = g();
  for (let i = 0; i < n; i++) { t += g(.45, 1.7) / n; const big = i % 3 === 0 ? 1 : i % 3 === 1 ? .55 : .3; claws.push([t % 1, (last ? .075 : .085) * (.5 + big), R * (last ? .17 : .24) * big]); }
  const holes = Array.from({ length: 4 + j }, (_, i) => { const a = (i + g(-.35, .35)) / (4 + j) * TAU + TURNS[j], big = [1, .45, .7, .3][i % 4]; return { a, r: R * mix(.08, .17, big) * (last ? .95 : 1.2), big, seed: g(1, 90) }; });
  return { R, fat, cut, last, claws, holes }; });
const EATEN = [0, .7, 1.05, 1.25, 1.38, 1.46, 1.52, 1.58], THIN = [0, 0, 2, 4.6, 7.4, 10], THINL = [0, 0, .8, 2, 3.8, 6, 8.6, 11.5];
/* the ring has 60 drawings a second: a can lie between two of the steps the lists are made for. Below 0 the band is still on its way out from the one before it */
const between = (L, a) => { const i = Math.min(L.length - 1, Math.floor(a)); return mix(L[i], L[Math.min(L.length - 1, i + 1)], a - Math.floor(a)); };
function band(j, a) { if (a < 0) { const s = mix(j ? OUT[j - 1] : OUT[0] * .4, OUT[j], a + 1) / OUT[j], f = band(j, 0); return (x, y) => f(x / s, y / s) * s; } const b = bands[j], T = b.last ? THINL : THIN; if (a >= T.length) return null; const less = between(T, a); const w0 = (b.last ? 17 : 15) * (.7 + j * .08), B = a ? b.holes.map(h => { const r = h.r * between(EATEN, a); return round(Math.cos(h.a) * (b.R - h.r * .72), Math.sin(h.a) * (b.R - h.r * .72), r, { s: 1.35, rot: h.a + Math.PI / 2, seed: h.seed, nicks: 2, deep: .1 }); }) : [];
  return (x, y) => { const r = Math.hypot(x, y), d0 = r - b.R; if (d0 > 14 || r < b.R * .55 - 14) return Math.max(d0, b.R * .55 - r); const t = (Math.atan2(y, x) / TAU + 1 + TURNS[j]) % 1; let inn = w0 * (.5 + 2.1 * b.fat(t) ** 2 + .35 * b.cut(t * 3)); if (a < 2 || b.last) for (const [c, w, h] of b.claws) { const u = ((t - c + Math.max(0, b.R - r) / b.R * .22) % 1 + 1) % 1; /* its point leans */ if (u < w) inn += h * mix(1, .7, Math.min(1, a)) * (1 - u / w) ** 2.2 * Math.min(1, u / w * 9); }
    const out = 3.5 * b.cut(t * 5 + .3); let d = Math.max(d0 + out, -d0 - inn) * .9; for (const h of B) d = Math.max(d, -h(x, y)); return d + less * (1 + .5 * Math.sin(t * 90) * Math.sin(t * 53 + j)); }; }
function rring(d) { d *= 25 / 60; const L = [], hot = [], cold = []; for (let j = 0; j < 5; j++) { const a = d - j; if (a <= -1) continue; const f = band(j, a); if (f) (a > (j === 4 ? 4 : 1) ? cold : hot).push(f); }
  if (cold.length) L.push({ col: BODY, f: any(cold), glow: GLOW, slack: 9 }); if (hot.length) { const f = any(hot); L.push({ col: BODY, f, glow: GLOW, slack: 9 }, { col: HOT, f: (x, y) => { const v = f(x, y); if (v > -4.5) return v + 4.5; const r = Math.hypot(x, y) || 1, k = 1 - 7 / r; return Math.max(v + 4.5, f(x * k, y * k) + 1); }, slack: 12 }); } return L; }

/* ---------- W at his foot: spikes of light that break out of the street, one tall, one middle, small ones, all leaning away from him. The street is at 0. Bitten from below, so the points stay last ---------- */
const SPIKES = [[-56, 24, -92, 206, 17, .06, 0], [74, 6, 142, 132, 15, -.12, 0], [-92, -4, -170, 82, 12, .14, 1], [34, 34, 48, 126, 10, -.05, 1], [98, -16, 172, 36, 9, -.16, 1], [-62, -28, -108, 20, 8, .1, 2]];
function rspikes(d) { d *= 25 / 60; const L = [], C = []; for (const [i, [x0, y0, x1, y1, w, curl, late]] of SPIKES.entries()) { const a = d - late; if (a < 0) continue; const k = Math.min(1, .55 + .45 * a), X = mix(x0, x1, k), Y = mix(y0, y1, k), f0 = line(leaf(x0, y0, X, Y, w * Math.min(1, .8 + .2 * a), { curl, at: .18, foot: .75 }));
    if (a <= 1) { L.push(f0); continue; } const m = Math.min(Math.max(0, a - 2), 5), first = Math.min(1, a - 1), one = Math.min(1, m), at = t => [mix(x0, x1, t), mix(y0, y1, t)], s = i % 2 ? 1 : -1, big = between([0, 1, 1.35, 1.6, 1.75, 1.85], m) * w, [ax, ay] = at(.08), [bx, by] = at(.42), [cx, cy] = at(.68), less = between([0, .5, 1.8, 3.4, 5, 6.6], m) * (w / 13);
    (m > 2 ? C : L).push(bitten(f0, [[ax, ay, mix(w * .7 * first, big * 1.25, one), 1.3], [bx + s * w * .9, by, big * .95 + w * .5 * first * (1 - one), 1.5, 1.4], ...(m > 1 ? [[cx - s * w * .8, cy, big * .55, 1.6, 1.4]] : [])], less, 4 + i * 3)); }
  return [...(C.length ? two(any(C), { cold: 1 }) : []), ...(L.length ? two(any(L), { by: 4, back: 0, front: 0 }) : [])]; }
/* ---------- E: ghost fire, by the fire generator. It takes him away (rgo: narrow and tall, one big tongue, full as he goes) and brings him back (rcome: wide, open in the middle) ---------- */
const GHOST = { angle: 90, lean: 0, light: HOT, mid: '#8a45ff', dark: '#4a16b8', glowCol: GLOW, smoke: 0, tones: 3 }, FIRE = {}, fired = (k, set, d) => (FIRE[k] ||= Studio.make('fire', { ...GHOST, ...set })).draw(d);
const rgo = d => fired('go', { seed: 5, tall: 250, lumps: 3, mix: 10, thick: 40, spread: 26, barb: 90, foot: 104, footTall: 10, crest: 4, scraps: 8, n: 13, grow: 3, biteStart: 3, heat: 55 }, d);
const rcome = d => fired('come', { seed: 12, tall: 235, lumps: 5, mix: 20, thick: 32, spread: 50, barb: 80, foot: 170, footTall: 11, crest: 7, scraps: 12, n: 13, grow: 2, biteStart: 2, heat: 55 }, d);
Object.assign(globalThis, { rflare, rbolt, rhit, rring, rspikes, rgo, rcome });
}
