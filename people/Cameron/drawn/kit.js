'use strict';
/* The drawing kit of the particle studio. Plain script, no page needed: it runs in the page, in a worker and later in the game.
   Shapes are distances: a function (x, y) that is below 0 inside. y goes up, 1 unit = 1 game unit. */
const TAU = Math.PI * 2, FAR = 1e4;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, t) => a === b ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a));
/* seeded dice: g() is 0 to 1, g(a, b) is a to b. The same seed always gives the same numbers */
const dice = seed => { let s = Math.floor(seed * 7919 + 13) >>> 0 || 1; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };
/* the smaller of two, melted together with a web of width k */
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };

/* ---------- shapes ---------- */
/* a round thing drawn by hand: a bit uneven, with nicks that rise slowly and drop at once. s stretches it along rot */
function round(x, y, r, { s = 1, rot = 0, seed = 1, nicks = 2, deep = .08, uneven = .045 } = {}) {
  const g = dice(seed), a = g(0, TAU), b = g(0, TAU), N = []; for (let i = 0; i < nicks; i++) N.push([g(0, TAU), g(.3, .75), deep * g(.5, 1.3), g() < .5 ? -1 : 1]);
  const c = Math.cos(rot), q = Math.sin(rot);
  return (X, Y) => { const dx = X - x, dy = Y - y, u = (dx * c + dy * q) / s, v = -dx * q + dy * c, l = Math.hypot(u, v); if (l > r * 1.7) return l - r; const t = Math.atan2(v, u); let k = 1 + uneven * Math.sin(2 * t + a) + uneven * .6 * Math.sin(3 * t + b); for (const [p, w, h, d] of N) { const m = ((d * (t - p)) % TAU + TAU) % TAU; if (m < w) k += h * (m / w) ** 1.6; } return l - r * k; };
}
/* a stroke along points [x, y, r]. Where the radius falls below 0 it is broken */
function stroke(P) { return (X, Y) => { let m = FAR; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy || 1, t = clamp(((X - a[0]) * vx + (Y - a[1]) * vy) / l), r = mix(a[2], b[2], t), d = Math.hypot(X - a[0] - vx * t, Y - a[1] - vy * t) - r; if (r > .3 && d < m) m = d; } return m; }; }
const along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/* points of a curve through a bend, w(t) is the radius */
const bend = (x0, y0, x1, y1, x2, y2, w, n = 14) => along(n, t => { const q = 1 - t; return [q * q * x0 + 2 * q * t * x1 + t * t * x2, q * q * y0 + 2 * q * t * y1 + t * t * y2, w(t)]; });
/* points of a leaf: pointed at both ends, fattest at `at` */
const leaf = (x0, y0, x1, y1, w, { at = .35, curl = 0, foot = 0 } = {}) => { const dx = x1 - x0, dy = y1 - y0; return bend(x0, y0, (x0 + x1) / 2 - dy * curl, (y0 + y1) / 2 + dx * curl, x1, y1, t => w * (t < at ? mix(foot, 1, (t / at) ** .7) : ((1 - t) / (1 - at)) ** .9), 12); };
function poly(P) { return (X, Y) => { let d = FAR ** 2, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = X - P[i][0], wy = Y - P[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const a = Y >= P[i][1], b = Y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * Math.sqrt(d); }; }
/* far away from a shape the distance to its box is enough, which is much quicker */
const boxed = (f, P) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), r = Math.max(0, ...P.map(p => p[2] || 0)) + 1, a = Math.min(...X) - r, b = Math.max(...X) + r, c = Math.min(...Y) - r, e = Math.max(...Y) + r; return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 14 ? m : f(x, y); }; };
const line = P => boxed(stroke(P), P);
/* an outline with sharp points [x, y, b]. b bends the edge to the next point inward, which makes the point look pulled out. Go round against the clock */
const ink = P => { const L = []; P.forEach(([x, y, b = 0], i) => { const [X, Y] = P[(i + 1) % P.length]; if (!b) return L.push([x, y]); const cx = (x + X) / 2 - (Y - y) * b * 2, cy = (y + Y) / 2 + (X - x) * b * 2; for (let j = 0; j < 7; j++) { const t = j / 7, q = 1 - t; L.push([q * q * x + 2 * q * t * cx + t * t * X, q * q * y + 2 * q * t * cy + t * t * Y]); } }); return boxed(poly(L), L); };
/* a soft line through a few points, radius too */
const soft = (P, n = 6) => { const L = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++) { const t = j / n, g = (m, k) => P[clamp(m, 0, P.length - 1)][k]; L.push([0, 1, 2].map(k => { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), e = g(i + 2, k); return k === 2 ? mix(b, c, t) : .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3); })); } return L; };

/* ---------- putting shapes together ---------- */
const any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };
const melt = (L, k) => (x, y) => { let m = FAR; for (const f of L) m = smin(m, f(x, y), k); return m; };
const cut = (f, b) => (x, y) => Math.max(f(x, y), -b(x, y));
/* turned by a (radians, against the clock) and s times as large */
const turn = (f, a, s = 1) => { const c = Math.cos(a) / s, q = Math.sin(a) / s; return (x, y) => f(x * c + y * q, y * c - x * q) * s; };
const shift = (f, X, Y) => (x, y) => f(x - X, y - Y);
/* a stroke thinner by a factor and by a fixed amount: thin places break first by themselves */
const thin = (P, m, less = 0) => P.map(([x, y, r]) => [x, y, r * m - less]);

/* n sizes, big, medium and small on purpose. even 0: one big and the rest small. even 1: all alike. The first is always the biggest */
const sizes = (n, even, g) => Array.from({ length: n }, (_, i) => mix(i === 0 ? 1 : i <= Math.ceil(n * .35) ? g(.5, .7) : g(.2, .38), .72, even));

/* ---------- paint ---------- */
/* L = [{ col, f, glow, slack }] over each other. View: s pixels a unit, (ox, oy) the pixel of the point (0, 0). Answers RGBA, w * h.
   It looks at the middle of every 8 by 8 square first and skips it when it is far outside. slack: how many units an edge may jump there */
function raster(L, w, h, s, ox, oy, glowOnly) {
  const D = new Uint8ClampedArray(w * h * 4), B = 8, px = 1 / s; let any = false;
  for (const l of L) { const c = glowOnly ? l.glow : l.col; if (!c) continue; const n = parseInt(c.slice(1), 16), z0 = n >> 16, z1 = n >> 8 & 255, z2 = n & 255, far = B * .78 * px + px + 1 + (l.slack || 0);
    for (let bj = 0; bj < h; bj += B) for (let bi = 0; bi < w; bi += B) { if (l.f((bi + B / 2 - ox) * px, (oy - bj - B / 2) * px) > far) continue;
      for (let j = bj, J = Math.min(h, bj + B); j < J; j++) for (let i = bi, E = Math.min(w, bi + B); i < E; i++) { const v = clamp(.5 - l.f((i + .5 - ox) * px, (oy - j - .5) * px) * s); if (!(v > 0)) continue; any = true; const k = (j * w + i) * 4, a = D[k + 3] / 255, o = v + a * (1 - v), m = v / o; D[k] += (z0 - D[k]) * m; D[k + 1] += (z1 - D[k + 1]) * m; D[k + 2] += (z2 - D[k + 2]) * m; D[k + 3] = o * 255; } } }
  return any ? D : null; }

/* ---------- generators ---------- */
/* What the studio gives every generator by itself, so do not list these. p holds them too */
const COMMON = [
  { id: 'fps', group: 'Timing', name: 'Speed', min: 6, max: 60, step: 1, def: 25, unit: ' a second', main: 1, rnd: 0, help: 'Drawings a second. This is the real speed, also in the game' },
  { id: 'stay', group: 'Timing', name: 'Stays for', min: 0, max: 6, step: .1, def: 1, unit: ' s', main: 1, rnd: 0, holds: 1, help: 'How long the middle goes on. In the game the ability decides' },
  { id: 'angle', group: 'Force', name: 'Direction', min: 0, max: 355, step: 5, def: 55, unit: '°', main: 1, help: '0 is right, 90 is up' },
  { id: 'size', group: 'Force', name: 'Size', min: 40, max: 250, step: 5, def: 100, unit: '%', main: 1 },
  { id: 'hold', group: 'Timing', name: 'Slower end', min: 1, max: 4, step: 1, def: 1, unit: 'x', main: 1, rnd: 0, help: 'The last third of the drawings stays this many times as long' },
  { id: 'glow', group: 'Glow', name: 'Glow strength', min: 0, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [60, 130] },
  { id: 'glowNear', group: 'Glow', name: 'Tight glow', min: 0, max: 30, step: 1, def: 7, unit: ' units', rnd: [4, 12] },
  { id: 'glowFar', group: 'Glow', name: 'Wide glow', min: 0, max: 90, step: 2, def: 24, unit: ' units', rnd: [14, 40] }
];
const GENS = {};
const Studio = {
  add(g) { const own = new Set(g.params.map(p => p.id)); g.all = [...COMMON.filter(c => !own.has(c.id) && (!c.holds || g.holds) && !(g.noGlow && c.group === 'Glow')).map(c => ({ ...c, def: g.common?.[c.id] ?? c.def })), ...g.params]; GENS[g.key] = g; return g; },
  /* every value there is: the defaults, with what is in set on top, kept in range */
  fill(key, set = {}) { const p = {}; for (const q of GENS[key].all) { let v = set[q.id]; if (q.pick) v = q.pick.some(o => o[0] === v) ? v : q.def; else if (q.color) v = /^#[0-9a-f]{6}$/i.test(v) ? v : q.def; else if (q.on) v = v === undefined ? q.def : v ? 1 : 0; else v = Number.isFinite(+v) && v !== undefined && v !== null && v !== '' ? clamp(+v, q.min, q.max) : q.def; p[q.id] = v; } p.seed = Number.isFinite(+set.seed) ? Math.floor(+set.seed) : 1; return p; },
  /* a ready effect: n drawings, draw(d) gives its layers, ticks says how long each stays (1 = one drawing) */
  make(key, set) { const p = Studio.fill(key, set), a = p.angle * Math.PI / 180, e = GENS[key].make({ ...p, a, f: [Math.cos(a), Math.sin(a)] }, dice(p.seed)), late = Math.max(Math.ceil(e.n * 2 / 3), e.loop ? e.loop[1] + 1 : 0), k = p.size / 100;
    const ticks = Array.from({ length: e.n }, (_, d) => (e.ticks?.[d] ?? 1) * (d >= late ? p.hold : 1)), order = [];
    /* the drawings in the order they are shown. loop [a, b]: a to b go round until the time is up, then b + 1 follows, from wherever it was */
    let t = 0; for (let d = 0; d < e.n; d++) { if (e.loop && d === e.loop[0]) { const [a, b] = e.loop, end = t + (p.stay ?? 1) * p.fps; for (let i = a; t < end - 1e-6; i = i < b ? i + 1 : a) { order.push(i); t += ticks[i]; } d = b; continue; } order.push(d); t += ticks[d]; }
    return { p, n: e.n, ticks, order, loop: e.loop, rest: e.rest, see: d => clamp(e.see ? e.see(d) : 1), draw: d => e.draw(d).filter(l => l && l.f).map(l => ({ ...l, slack: (l.slack || 0) * k, f: k === 1 ? l.f : (x, y) => l.f(x / k, y / k) * k })) }; }
};
/* one finished drawing as pixels: { paint, glow } in RGBA. glow is a third of the size, already blurred, and is added as light */
const blur = (A, w, h, r) => { const B = new Float32Array(A.length), pass = (S, T, n, m, one, row) => { const k = Math.floor(r), rest = r - k, all = 2 * r + 1; for (let y = 0; y < m; y++) for (let c = 0; c < 4; c++) { const at = i => i < 0 || i >= n ? 0 : S[(y * row + i * one) * 4 + c]; let sum = 0; for (let i = -k; i <= k; i++) sum += at(i); for (let i = 0; i < n; i++) { T[(y * row + i * one) * 4 + c] = (sum + rest * (at(i - k - 1) + at(i + k + 1))) / all; sum += at(i + k + 1) - at(i - k); } } }; for (let i = 0; i < 3; i++) { pass(A, B, w, h, 1, w); pass(B, A, h, w, w, 1); } return A; };
let made = null;
Studio.frame = ({ key, set, d, w, h, s, ox, oy, flat, bare }) => {
  const id = key + JSON.stringify(set); if (!made || made.id !== id) made = { id, e: Studio.make(key, set) };
  const p = made.e.p; let L = made.e.draw(d); if (flat) L = [{ col: '#ffffff', f: any(L.map(l => l.f)), slack: Math.max(...L.map(l => l.slack || 0), 0) }];
  const paint = L.length ? raster(L, w, h, s, ox, oy) : null, out = { paint, glow: null, gw: Math.ceil(w / 3), gh: Math.ceil(h / 3), n: made.e.n, ticks: made.e.ticks };
  const see = made.e.see(d); if (paint && see < 1) for (let i = 3; i < paint.length; i += 4) paint[i] *= see;
  if (!paint || flat || bare || !see || !(p.glow > 0) || !L.some(l => l.glow)) return out;
  const { gw, gh } = out, G = raster(L.filter(l => l.glow), gw, gh, s / 3, ox / 3, oy / 3, 1); if (!G) return out;
  const near = new Float32Array(G.length), k = p.glow / 100 / 255 * see; for (let i = 0; i < G.length; i += 4) { const a = G[i + 3] / 255; near[i] = G[i] * a; near[i + 1] = G[i + 1] * a; near[i + 2] = G[i + 2] * a; near[i + 3] = G[i + 3]; }
  /* three box blurs of half width r are like a soft blur of about r + a half */
  const far = near.slice(), R = u => Math.max(0, u * s / 3 * 1.02 - .4); blur(near, gw, gh, R(p.glowNear)); blur(far, gw, gh, R(p.glowFar));
  for (let i = 0; i < G.length; i += 4) { const a = (near[i + 3] * .75 + far[i + 3] * .8) / 255; if (a < .002) { G[i + 3] = 0; continue; } for (let c = 0; c < 3; c++) G[i + c] = (near[i + c] * .75 + far[i + c] * .8) / a; G[i + 3] = a * k * 255 * 255; }
  out.glow = G; return out; };
if (typeof module !== 'undefined') module.exports = { Studio, GENS, raster };
