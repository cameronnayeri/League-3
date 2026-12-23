'use strict';
/* A fire burst, after Sarkisov's GIF 6 (the fire), with the tones of GIF 1 and the smoke of GIF 3.
   One solid crown of claws, almost full in the second drawing. Every tongue has inside it what will last: its tip, and a thread with fat knots down to the foot.
   Big round bites take the rest, from the sides of each tongue. Then everything gets thinner: threads snap, tips and knots hang where they are, the foot burns longest.
   Fire knows up: it rises whichever way the push goes, and only leans. (0, 0) is the middle of the foot on the street */
{
const at = (L, d) => { const i = clamp(Math.floor(d), 0, L.length - 1), j = Math.min(L.length - 1, i + 1); return mix(L[i], L[j], clamp(d - i)); };
/* one after another, in the time of a normal burst: 0 the seed, 3 full, 12 the last scrap */
const LONG = [.4, .84, .97, 1.02, 1.05, 1.07, 1.08], WIDE = [.8, 1.12, 1, .94, .9, .88, .86], WEB = [16, 20, 9, 5, 4, 3], SPOT = [.36, .6, .95, 1.02, 1.1, 1.17, 1.22, 1.25];
const EAT = [0, 0, .74, .88, .94, 1.04, 1.12, 1.2, 1.28, 1.36], LESS = [0, 0, 0, 0, .3, .9, 1.7, 2.7, 3.9, 5.2, 6.8, 8.6, 11];

/* ---------- quick shapes ----------
   A drawing is worked out in small squares. For each square a shape says once which of its pieces matter there: near(x, y) is asked at the middle of a square and answers a function that is right inside it */
const SQ = 8, HALF = SQ * .71, NEAR = HALF + 9, far = () => FAR, deep = () => -NEAR;
const tiled = near => { const M = new Map(); let ci = NaN, cj = NaN, f; return (x, y) => { const i = Math.floor(x / SQ), j = Math.floor(y / SQ); if (i !== ci || j !== cj) { ci = i; cj = j; const k = i * 8209 + j; f = M.get(k); if (!f) M.set(k, f = near((i + .5) * SQ, (j + .5) * SQ)); } return f(x, y); }; };
/* an outline like ink(), as points */
const outline = P => { const L = []; P.forEach(([x, y, b = 0], i) => { const [X, Y] = P[(i + 1) % P.length]; if (!b) return L.push([x, y]); const cx = (x + X) / 2 - (Y - y) * b * 2, cy = (y + Y) / 2 + (X - x) * b * 2; for (let j = 0; j < 6; j++) { const t = j / 6, q = 1 - t; L.push([q * q * x + 2 * q * t * cx + t * t * X, q * q * y + 2 * q * t * cy + t * t * Y]); } }); return L; };
const gap = (e, X, Y) => { const wx = X - e[0], wy = Y - e[1], t = clamp((wx * e[2] + wy * e[3]) / e[4]); const a = wx - e[2] * t, b = wy - e[3] * t; return Math.sqrt(a * a + b * b); };
function filled(P) { const E = P.map((p, i) => { const q = P[(i + P.length - 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1]; return [p[0], p[1], ex, ey, ex * ex + ey * ey || 1]; }), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const inside = (L, X, Y) => { let s = false; for (const e of L) { const a = Y >= e[1], b = Y < e[1] + e[3], wy = Y - e[1], wx = X - e[0], c = e[2] * wy > e[3] * wx; if ((a && b && c) || (!a && !b && !c)) s = !s; } return s; };
  /* the edges that can be nearest anywhere in a square of 40 */
  const W = 40, some = new Map(), edges = (x, y) => { const i = Math.floor(x / W), j = Math.floor(y / W), k = i * 8209 + j; let L = some.get(k); if (!L) { const X = (i + .5) * W, Y = (j + .5) * W, D = E.map(e => gap(e, X, Y)), m = Math.min(...D) + W * 1.42 + 4 * HALF; some.set(k, L = E.filter((_, n) => D[n] <= m)); } return L; };
  return { near(cx, cy) { if (Math.max(x0 - cx, cx - x1, y0 - cy, cy - y1) > NEAR + 16) return far; let m = FAR; const C = edges(cx, cy), D = C.map(e => { const d = gap(e, cx, cy); if (d < m) m = d; return d; }), is = inside(E, cx, cy); if (m > NEAR + 16) return is ? deep : far; if (is && m > NEAR) return deep;
    const L = C.filter((_, i) => D[i] < m + 2 * HALF), S = m > HALF ? null : E.filter(e => { const a = Math.min(e[1], e[1] + e[3]), b = Math.max(e[1], e[1] + e[3]); return b >= cy - SQ / 2 - .01 && a <= cy + SQ / 2 + .01; }); return (x, y) => { let d = FAR; for (const e of L) { const v = gap(e, x, y); if (v < d) d = v; } return (S ? inside(S, x, y) : is) ? -d : d; }; } }; }
function wired(P) { const E = []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (a[2] < .3 && b[2] < .3) continue; const ex = b[0] - a[0], ey = b[1] - a[1]; E.push([a[0], a[1], ex, ey, ex * ex + ey * ey || 1, a[2], b[2] - a[2]]); }
  const at = (L, x, y) => { let m = FAR; for (const e of L) { const wx = x - e[0], wy = y - e[1], t = clamp((wx * e[2] + wy * e[3]) / e[4]), r = e[5] + e[6] * t; if (r <= .3) continue; const a = wx - e[2] * t, b = wy - e[3] * t, d = Math.sqrt(a * a + b * b) - r; if (d < m) m = d; } return m; };
  return { near(cx, cy) { const L = E.filter(e => gap(e, cx, cy) - Math.max(e[5], e[5] + e[6]) < NEAR); return L.length ? (x, y) => at(L, x, y) : far; } }; }
/* the kit's round(), with its edge worked out once for all angles */
function lump(x, y, r, { s = 1, rot = 0, seed = 1, nicks = 2, deep = .08, uneven = .045 } = {}) { const g = dice(seed), a = g(0, TAU), b = g(0, TAU), A = 240, K = new Float32Array(A + 1), N = Array.from({ length: nicks }, () => [g(0, TAU), g(.3, .75), deep * g(.5, 1.3), g() < .5 ? -1 : 1]);
  for (let i = 0; i <= A; i++) { const t = i / A * TAU - Math.PI; K[i] = 1 + uneven * Math.sin(2 * t + a) + uneven * .6 * Math.sin(3 * t + b); for (const [p, w, h, d] of N) { const m = ((d * (t - p)) % TAU + TAU) % TAU; if (m < w) K[i] += h * (m / w) ** 1.6; } }
  const c = Math.cos(rot), q = Math.sin(rot); return (X, Y) => { const dx = X - x, dy = Y - y, u = (dx * c + dy * q) / s, v = dy * c - dx * q, l = Math.sqrt(u * u + v * v); if (l > r * 1.5 || l < r * .5) return l - r; const i = (Math.atan2(v, u) + Math.PI) / TAU * A, j = Math.min(A - 1, i | 0); return l - r * (K[j] + (K[j + 1] - K[j]) * (i - j)); }; }
/* the pieces of a list that matter near a spot */
const nearby = (L, x, y) => { const N = []; for (const s of L) { const f = s.near(x, y); if (f === deep) return [deep]; if (f !== far) N.push(f); } return N; };

/* a tongue: its axis bends outward on the way up. u goes from the foot (0) to the tip (1), v across, left is plus */
function tongue(p, g, { x, lean, long, wide, at: born, back, side, main, few }) {
  const a0 = lean * .45, tip = [x + Math.sin(lean) * long, Math.cos(lean) * long], c = [x + Math.sin(a0) * long * .55, Math.cos(a0) * long * .55];
  const spot = (u, v, L = 1) => { const t = u * L, q = 1 - t, dx = 2 * q * (c[0] - x) + 2 * t * (tip[0] - c[0]), dy = 2 * q * c[1] + 2 * t * (tip[1] - c[1]), l = Math.hypot(dx, dy) || 1; return [q * q * x + 2 * q * t * c[0] + t * t * tip[0] - dy / l * v, 2 * q * t * c[1] + t * t * tip[1] + dx / l * v]; };
  const s = side, k = p.barb / 100, S = [g(.68, .76), g(.5, .62), g(.34, .46), g(.84, .9)], H = [g(.75, 1.1), g(.35, .6), g(.2, .4)], nick = g(.3, .5), sway = g(-.25, .25);
  /* the outline. m: how far it has grown, w: how wide, r: what is left of its barbs */
  const shape = (m, w, r = 1, tipAt = 1) => { const W = wide * w, B = wide * k * r, o = (u, v) => { const [X, Y] = spot(u, v, m); return [X, Y]; }, z = v => v * s;
    /* the points lean forward, along the way it is thrown, each at its own height. The foot is narrow, so the whole opens like a hand */
    const out = [[0, -.5 * W], [.24, -.86 * W], [S[0] - .14, -.76 * W], [S[0] + .12, -(.66 * W + H[0] * B * .3)], [S[0] + .1, -.42 * W], [tipAt, (sway - .35) * W * .8]], inn = [[S[3] - .1, .02 * W], [S[1] + .2, .3 * W + H[1] * B * .25], [S[1] + .08, .36 * W], [S[2] + .2, .62 * W + H[2] * B], [S[2], .66 * W], [0, .5 * W]];
    const P = [...out, ...inn].map(([u, v]) => o(u, z(v))), b = p.pull / 100, Q = P.map((q, i) => [q[0], q[1], [0, 0, b, b, b * .8, b * .7, b, b, b, b, 0, 0][i]]); if (s > 0) return filled(outline(Q));
    const R = Q.map(q => [q[0], q[1]]).reverse(); return filled(outline(R.map((q, i) => [...q, Q[(Q.length - 2 - i + Q.length) % Q.length][2]]))); };
  /* two edges of the tongue stay as strands, one strong and one weak, with a knot each at its own height, and a strand across */
  const n1 = g(.36, .5), n2 = g(.26, .56), gap = () => g(.12, .34), k1 = g() < .55 ? g(1.5, 2.3) : g(.6, .95), k2 = k1 > 1 ? g(.45, .8) : g(1, 1.6), c1 = g(-.35, .35), c2 = g(-.4, .4), strong = [[0, s * -.2, 1.8], [.12, s * -.6, .7], [n1 - .14, s * -.74, gap()], [n1 - .05, s * -.6 - c1, k1 * .55], [n1, s * -.56, k1], [n1 + .05, s * -.52 + c1 * 1.4, k1 * .4], [n1 + .13, s * -.44, gap()], [.68, s * -.3, .6], [.84, s * -.2, .2]], weak = [[.02, s * .3, 1.4], [.1, s * .56, .5], [n2 - .06, s * .66, gap()], [n2 + .02, s * .6 - c2, k2 * .5], [n2 + .06, s * .6, k2], [n2 + .11, s * .56 + c2 * 1.4, k2 * .4], [n2 + .19, s * .44, gap()], [.7, s * .1, .3]], over = [[n1, s * -.56, .6], [mix(n1, n2, .5) + g(-.08, .12), g(-.2, .2), g(.2, .9)], [n2 + .06, s * .6, .3]];
  const thread = few ? [strong] : [strong, weak, ...(g() < .7 ? [over] : [])];
  const bites = [[.4, s * .3, .7, 1.75], [.66, s * -.95, .5, 1.5], [.16, s * .05, .44, 1.3], [.64, s * .9, .5, 1.3]].slice(0, few ? Math.min(2, p.bites) : p.bites).map(([u, v, r, f], i) => ({ u: u + g(-.05, .05), v, r: r * g(.9, 1.1) * (i === 2 ? clamp(long / wide / 6.8, 1, 2) : 1), f, late: [0, .4, .8, 1.2][i], seed: g(1, 900) }));
  return { hold: main ? .42 : .8, born, back, long, wide, spot, shape, thread, bites, x, s, sink: g(.85, 1.2) };
}

Studio.add({
  key: 'fire', name: 'Fire burst', view: [-150, -40, 190, 300], feet: 0, common: { angle: 40, glowNear: 7, glowFar: 26 },
  params: [
    { id: 'lean', group: 'Force', name: 'Lean with the push', min: 0, max: 60, step: 2, def: 22, unit: '°', main: 1, help: 'Fire always rises. This is how far it leans the way it is thrown' },
    { id: 'tall', group: 'Shape', name: 'Height', min: 50, max: 320, step: 5, def: 200, unit: ' units', main: 1, rnd: [120, 240] },
    { id: 'lumps', group: 'Shape', name: 'Tongues', min: 1, max: 8, step: 1, def: 3, main: 1, rnd: [2, 6] },
    { id: 'mix', group: 'Shape', name: 'Tongues alike', min: 0, max: 100, step: 5, def: 15, rnd: [0, 50], unit: '%', help: '0 is one big and small ones, 100 all alike' },
    { id: 'thick', group: 'Shape', name: 'Tongue width', min: 8, max: 70, step: 1, def: 30, rnd: [20, 42], unit: ' units', main: 1 },
    { id: 'spread', group: 'Shape', name: 'Opened out', min: 0, max: 80, step: 2, def: 38, rnd: [24, 58], unit: '°' },
    { id: 'barb', group: 'Shape', name: 'Side points', min: 0, max: 150, step: 5, def: 70, rnd: [30, 110], unit: '%' },
    { id: 'pull', group: 'Shape', name: 'Edges bent inward', min: 0, max: 20, step: 1, def: 8, rnd: [4, 12], unit: '%' },
    { id: 'bites', group: 'Bites', name: 'Bites in each tongue', min: 0, max: 4, step: 1, def: 4, rnd: [2, 4] },
    { id: 'biteSize', group: 'Bites', name: 'Bite size', min: 20, max: 180, step: 5, def: 100, rnd: [75, 130], unit: '%', main: 1 },
    { id: 'biteStart', group: 'Bites', name: 'Bites start at', min: 1, max: 8, step: 1, def: 2, rnd: [1, 3], unit: '. drawing' },
    { id: 'hookWidth', group: 'Hooks and scraps', name: 'Threads', min: 0, max: 200, step: 5, def: 100, rnd: [60, 140], unit: '%' },
    { id: 'tips', group: 'Hooks and scraps', name: 'Tips last', min: 20, max: 200, step: 5, def: 100, rnd: [70, 140], unit: '%' },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Embers', min: 0, max: 30, step: 1, def: 7, rnd: [3, 14] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Ember size', min: 2, max: 30, step: 1, def: 11, rnd: [7, 16], unit: ' units' },
    { id: 'foot', group: 'Foot', name: 'Foot width', min: 0, max: 200, step: 2, def: 96, rnd: [60, 130], unit: ' units' },
    { id: 'footTall', group: 'Foot', name: 'Foot thickness', min: 2, max: 40, step: 1, def: 11, rnd: [8, 18], unit: ' units' },
    { id: 'crest', group: 'Foot', name: 'Little flames on it', min: 0, max: 12, step: 1, def: 5, rnd: [3, 8] },
    { id: 'wave', group: 'Parts', name: 'Second wave of tongues', min: 0, max: 6, step: 1, def: 0, main: 1, rnd: [0, 4] },
    { id: 'waveAt', group: 'Parts', name: 'Second wave after', min: 1, max: 8, step: 1, def: 3, rnd: [2, 4], unit: ' drawings' },
    { id: 'smoke', group: 'Parts', name: 'Smoke', min: 0, max: 100, step: 5, def: 0, main: 1, rnd: [0, 70], unit: '%', help: 'Size of the dark smoke the fire leaves. 0 is none' },
    { id: 'smokeAt', group: 'Parts', name: 'Smoke starts at', min: 1, max: 12, step: 1, def: 5, rnd: [3, 7] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 36, step: 1, def: 13, main: 1, rnd: [10, 24] },
    { id: 'grow', group: 'Timing', name: 'Full after', min: 1, max: 8, step: 1, def: 3, rnd: [2, 4], unit: ' drawings' },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: 0, help: '1 is flat, to judge the shape' },
    { id: 'heat', group: 'Tones and color', name: 'Light tone lasts', min: 0, max: 200, step: 5, def: 100, rnd: [60, 140], unit: '%' },
    { id: 'light', group: 'Tones and color', name: 'Light', color: 1, def: '#ffeb9c' }, { id: 'mid', group: 'Tones and color', name: 'Middle', color: 1, def: '#ffa030' }, { id: 'dark', group: 'Tones and color', name: 'Tips and back', color: 1, def: '#f0641e' },
    { id: 'smokeDark', group: 'Tones and color', name: 'Smoke', color: 1, def: '#3a2a2c' }, { id: 'smokeMid', group: 'Tones and color', name: 'Smoke, light side', color: 1, def: '#59403c' }, { id: 'glowCol', group: 'Glow', name: 'Glow color', color: 1, def: '#ff5a12' }
  ],
  presets: [{ name: 'Small', set: { seed: 3 } }, { name: 'Big', set: { seed: 5, tall: 260, lumps: 4, thick: 38, foot: 128, footTall: 13, crest: 7, wave: 2, smoke: 60, scraps: 14, n: 22 } }, { name: 'Tall', set: { seed: 4, tall: 290, lumps: 3, spread: 30, thick: 30, foot: 84, scraps: 10, n: 18 } }, { name: 'Low and wide', set: { seed: 6, tall: 125, lumps: 6, mix: 45, spread: 60, lean: 14, foot: 170, crest: 9, scraps: 9, n: 15 } }],
  make(p, g) {
    const way = Math.abs(p.f[0]) > .05 ? Math.sign(p.f[0]) : g() < .5 ? -1 : 1, lean = p.lean * Math.PI / 180 * (Math.abs(p.f[0]) > .05 ? p.f[0] : way * .35), open = p.spread * Math.PI / 180, up = 1 + .12 * p.f[1], T = [];
    /* the biggest leans with the push, the next one the other way, the rest between and behind, never at even distances */
    const crown = (n, k, born, seed) => { const q = dice(seed), S = sizes(n, p.mix / 100, q).map(s => mix(s, 1, .22)), slots = [.62, -1, -.22, .16, -.6, 1.15, -.42, .4]; for (let i = 0; i < n; i++) { const o = (slots[i % 8] + q(-.24, .24)) * way * open, s = i === 1 ? Math.max(S[i], .62) : S[i]; T.push(tongue(p, q, { x: o * p.foot * .17 + q(-3, 3), lean: lean + o * (i ? 1 : .55), long: p.tall * k * up * s * q(.86, 1.12), wide: p.thick * mix(.62, 1, s) * (k < 1 ? .85 : 1), at: born + (i > 1 ? 1 : 0), back: i > 1 || k < 1, main: !i && k === 1, few: k < 1, side: (o < 0 ? -1 : 1) * (q() < .8 ? 1 : -1) })); } };
    crown(p.lumps, 1, 0, p.seed + 11); if (p.wave) crown(p.wave, .72, p.waveAt, p.seed + 41);
    /* the foot: a low arc, bent down in front like the edge of a round spot on the street, fat and thin in turn */
    const q = dice(p.seed + 71), W = p.foot / 2, N = 11, fat = Array.from({ length: N }, (_, i) => { const t = i / (N - 1) * 2 - 1; return (1 - Math.abs(t) ** 5) * [1, .66, .86, .4, .62, .2][Math.abs(i - (N >> 1))] * q(.72, 1.2) * (1.3 - .5 * t * t) + .06; }), shiftX = lean * W * .3;
    const crest = Array.from({ length: p.crest }, (_, i) => { const t = p.crest > 1 ? mix(-.82, .82, (i + q(.15, .85)) / p.crest) : 0; return { t, h: [1, .45, .7, .32][(i * 3 + 1) % 4] * q(.85, 1.2), w: q(.45, .7), l: t * .7 + lean * .5 + q(-.25, .25) }; });
    const embers = sizes(p.scraps, .1, q).map((s, i) => { const t = T[Math.floor(q(0, T.length))], [x, y] = t.spot(q(.45, 1.05), t.wide * q(1, 2) * (q() < .5 ? -1 : 1)); return { x, y: Math.max(14, y), l: p.scrapSize * mix(s, 1, .3), a: Math.atan2(y, x - t.x) + q(-.5, .5), born: 2 + Math.floor(q(0, 3)), life: q(.55, 1) }; });
    /* smoke lies where the fire was, a little higher */
    const c = dice(p.seed + 97), from = Math.atan2(-1, -lean * 1.6 - way * .5), R = p.tall * .24 * p.smoke / 60, puffs = p.smoke ? sizes(5, .2, c).map((s, i) => { const t = T[i % Math.min(T.length, p.lumps)], [x, y] = t.spot([.66, .58, .42, .3, .32][i], 0); return { x: x + c(-6, 6), y: y + 8, r: R * mix(s, 1, .15), a: from + Math.PI + c(-.55, .55), s: c(1, 1.25), seed: c(1, 900), b: c(-.5, .5) }; }) : [];
    const n = p.n, last = n - 1, full = Math.min(p.grow, Math.max(1, last - 2));
    const clock = (d, born) => { const e = d - born, end = Math.max(full + 1, last - born * .5); return e < 0 ? -1 : e <= full ? e * 3 / full : 3 + (e - full) * 9 / Math.max(1, end - full); };
    return { n, draw(d) {
      const D = clock(d, 0), F = [], L = [], M = []; let whole = false;
      const through = [];
      for (const t of T) { const E = clock(d, t.born); if (E < 0) continue; const web = at(WEB, E), bs = 1 + (E < 3 ? 0 : 0), k = E < p.biteStart ? 0 : at(EAT, E - p.biteStart + 2) * p.biteSize / 100;
        const m = at(LONG, E), w = at(WIDE, E), body = t.shape(m, w), size = t.wide / 30, less = at(LESS, E) * size * t.sink * 100 / p.tips;
        const H = k > 0 ? t.bites.map((b, i) => { const z = k * (E - p.biteStart >= b.late ? 1 : 0), [x, y] = t.spot(b.u, b.v * t.wide, m), [X, Y] = t.spot(b.u + .05, b.v * t.wide, m); const R = b.r * t.wide * (i % 2 ? Math.min(z, 1) : z) * (1 + .05 * E), far = (R * b.f * 1.3 + 8) ** 2; return z ? { x, y, far, f: lump(x, y, R, { s: b.f, rot: Math.atan2(Y - y, X - x), seed: b.seed, nicks: 3, deep: .12 }) } : null; }).filter(Boolean) : [];
        if (H[0] && !t.few) through.push({ h: H[0], t });
        const hw = 5.2 * size * p.hookWidth / 100, wires = t.thread.map((T, i) => wired(soft(T.map(([u, v, r]) => { const [x, y] = t.spot(u, v * t.wide * w, m); return [x, y, r * hw - less * [.62, .8, .9][i]]; }), 3)));
        const f = { near(cx, cy) { const b = body.near(cx, cy); if (b === far || !H.length) return b;
          const N = []; for (const h of H) if ((cx - h.x) ** 2 + (cy - h.y) ** 2 < h.far) N.push([h.f, 0]); if (E > 1.4) for (const { h, t: o } of through) if (o !== t && (cx - h.x) ** 2 + (cy - h.y) ** 2 < h.far) N.push([h.f, 3]);
          const Q = []; let gone = false; for (const q of N) { const v = q[0](cx, cy) + q[1]; if (v < -NEAR - 6) gone = true; else if (v < NEAR + 6) Q.push(q); }
          const W = nearby(wires, cx, cy), thin = less * t.hold; if (gone && !W.length) return far; if (!Q.length && !gone && b === deep) return deep;
          return (x, y) => { let v = gone ? FAR : b(x, y); if (!gone) for (const [h, k] of Q) { const z = -h(x, y) - k; if (z > v) v = z; } v += thin; if (v < -8) return v; let q = FAR; for (const g of W) { const z = g(x, y); if (z < q) q = z; } return smin(v, q, 5); }; } }; F.push([f, web]);
        const off = side => { const o = way * t.wide * .13 * Math.min(E, 3) / 2; return { near(cx, cy) { const f = side.near(cx + o, cy); return f === far || f === deep ? f : (x, y) => f(x + o, y); } }; }, heat = p.heat / 100, lt = [.96, .93, .7, .5, .34, .2, 0][Math.min(6, Math.floor(E))] * heat * (t.back ? .6 : 1), mt = [2, 2, 1.3, .98, .86, .76, .68, .6, .52][Math.min(8, Math.floor(E))] * (t.back ? .66 : 1);
        if (lt > .08) L.push(off(t.shape(m, w * mix(1.02, .7, ramp(0, 3, E)), .8, Math.min(1.02, lt)))); if (mt >= 1.2) whole = true; else if (mt > .08) M.push(t.shape(m, w * 1.05, 1.1, Math.min(1.02, mt)));
      }
      if (p.foot) { const sp = at(SPOT, D), h = p.footTall * at([.9, 1.1, 1.15, 1.2, 1.25, 1.2, 1.12, 1, .86, .7, .54, .38, .24], D), less = at([0, 0, 0, 0, 0, 0, .3, .8, 1.6, 2.4, 3, 3.2, 2.6], D) * p.footTall / 15, y0 = t => p.footTall * .75 - W * .34 * Math.sqrt(Math.max(0, 1 - t * t)) * .9;
        const P = fat.map((r, i) => { const t = i / (N - 1) * 2 - 1; return [t * W * sp + shiftX, y0(t) + (h - p.footTall) * (h > p.footTall ? r * .9 : .35), r * h - less]; }), G = [wired(soft(P, 4))];
        for (const c of crest) { const hh = p.footTall * 2.9 * c.h * at([.5, .9, 1.4, 1.9, 2.1, 2, 1.7, 1.35, 1, .72, .5, .33, .15], D) - less, w = p.footTall * c.w * at([1, 1, 1.2, 1.5, 1.5, 1.4, 1.2, 1], D) * clamp(h / p.footTall + .15) - less * .6; if (hh < 2 || w < 1) continue; const x = c.t * W * sp + shiftX, y = y0(c.t) - 2; G.push(filled(outline([[x - w, y, .02], [x + w, y, .1], [x + Math.sin(c.l) * hh, y + Math.cos(c.l) * hh, .1]]))); }
        const f = { near(cx, cy) { const N = nearby(G, cx, cy); return N[0] === deep ? deep : N.length === 0 ? far : N.length === 1 ? N[0] : melt(N, 4); } }; F.push([f, 6]); M.push(f); const top = h * at([.05, .05, .08, .15, .28, .45, .56, .55, .5, .45], D); L.push({ near(cx, cy) { const a = f.near(cx, cy), b = f.near(cx + way * top * .5, cy + top); return a === far || b === far ? far : a === deep && b === deep ? deep : (x, y) => Math.max(a(x, y), b(x + way * top * .5, y + top)); } }); }
      if (F.length === 0) return [];
      const web = at(WEB, D), fire = tiled((cx, cy) => { const N = []; for (const [q, k] of F) { const f = q.near(cx, cy); if (f === deep) return deep; if (f !== far) N.push([f, k]); } if (!N.length) return far; const all = (x, y) => { let v = FAR; for (const [f] of N) v = smin(v, f(x, y), web); return v; }, v = all(cx, cy); return v > NEAR + 4 ? far : v < -NEAR - 4 ? deep : all; }),
        /* the paler shapes. early they melt together like the fire itself */
        paler = (L, k) => tiled((cx, cy) => { const N = nearby(L, cx, cy); return N[0] === deep ? deep : !N.length ? far : N.length === 1 ? N[0] : k ? melt(N, k) : any(N); }), out = [];
      const E = embers.filter(e => d >= e.born).map(e => { const k = clamp((d - e.born) / Math.max(1, (last - e.born) * e.life)); if (k >= 1) return null; const l = e.l * (1 - k * .55), w = e.l * .3 * (1 - k) + .7, c = Math.cos(e.a), s = Math.sin(e.a), P = [[l, 0], [-l * .2, w], [-l, -w * .3], [0, -w * .7]]; return ink(P.map(([u, v]) => [e.x + u * c - v * s, e.y + u * s + v * c, .05])); }).filter(Boolean);
      /* smoke */
      const a = d - p.smokeAt; if (puffs.length && a >= 0) { const k = clamp(a / Math.max(3, last - p.smokeAt)), gr = [.7, .95][a] ?? 1.02, bite = clamp((a - 1) / 5), less = R * .2 * clamp((k - .4) / .6);
        const puff = puffs.map(b => lump(b.x, b.y + a * 1.1, b.r * gr, { s: b.s, rot: b.a, seed: b.seed, nicks: 4, deep: .13 })), hole = a > 1 ? puffs.map(b => lump(b.x - Math.cos(b.a) * b.r * (1.05 - .62 * bite), b.y + a * 1.1 - Math.sin(b.a) * b.r * (1.05 - .62 * bite), b.r * (.5 + .42 * bite), { s: 1.25, rot: b.a + b.b, seed: b.seed + 9, nicks: 3, deep: .14 })) : [];
        const f = (x, y) => { let v = FAR, h = FAR; for (const l of puff) v = smin(v, l(x, y), 6); if (v > 10) return v; for (const l of hole) h = smin(h, l(x, y), 6); return Math.max(v, -h) + less; };
        if (less < R * .2) { out.push({ col: p.tones < 2 ? '#8a7a78' : p.smokeDark, f, slack: 4 }); if (p.tones > 2 && k < .75) out.push({ col: p.smokeMid, f: (x, y) => Math.max(f(x, y), f(x + R * .16, y + R * .2) * -1 + 0, -1e3) , slack: 4 }); } }
      if (p.tones < 2) { out.push({ col: p.light, f: fire, slack: 4 }); if (E.length) out.push({ col: p.light, f: any(E) }); return out; }
      out.push({ col: p.dark, f: fire, glow: p.glowCol, slack: 4 }); const mids = paler(M, web), lights = paler(L, D < 2 ? web : 0);
      if (p.tones > 2 && (M.length || whole)) out.push({ col: p.mid, f: (x, y) => { const v = fire(x, y); return v > 2 ? v : whole ? v : Math.max(v, mids(x, y)); }, slack: 4 });
      if (L.length) out.push({ col: p.light, f: (x, y) => { const v = fire(x, y); return v > 2 ? v : Math.max(v, lights(x, y)); }, slack: 4 });
      if (E.length) out.push({ col: p.mid, f: any(E), glow: p.glowCol }); return out; } };
  }
});
}

/* the two that bake.js puts on sheets for the game: preset Small and preset Big */
const FIRES = {};
function fire(d, { f = 0, big } = {}) { const e = FIRES[[big, f]] ||= Studio.make('fire', { ...GENS.fire.presets[big ? 1 : 0].set, angle: (f * 180 / Math.PI + 360) % 360 }); return e.draw(d); }
