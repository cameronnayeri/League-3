'use strict';
/* A healing splash: liquid light that lands on somebody and breaks over them.
   1. one drawing of plain light, then thick wisps of liquid with round, heavy heads shoot out, most of them the way it was thrown, and curl over at their tips like a breaking wave
   2. a clear ball of liquid opens round the chest and tears into a moon at once, so whoever is healed stays in sight
   3. the wisps thin from their roots and part into strands, their heads let go as drops
   4. a few sparkles last. (0, 0) is the chest. It goes the way of the push */
{
/* ---------- soft shapes, the same in all five healing effects ---------- */
/* many small shapes: only the ones near a spot are asked. L = [[f, left, bottom, right, top]] */
const CELL = 24, PAD = 32;
const crowd = L => { if (!L.length) return null; const M = new Map(); for (const f of L) { const a = f[1], b = f[2], c = f[3], e = f[4]; for (let i = Math.floor((a - PAD) / CELL); i <= Math.floor((c + PAD) / CELL); i++) for (let j = Math.floor((b - PAD) / CELL); j <= Math.floor((e + PAD) / CELL); j++) { const k = i * 4096 + j, q = M.get(k); if (q) q.push(f); else M.set(k, [f]); } }
  return (x, y) => { const q = M.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)); if (!q) return PAD; let m = PAD; for (const o of q) { const a = o[1] - x, b = x - o[3], c = o[2] - y, e = y - o[4]; if (a > m || b > m || c > m || e > m) continue; const v = o[0](x, y); if (v < m) m = v; } return m; }; };
const box = (f, P, r = 0) => { let a = FAR, b = FAR, c = -FAR, e = -FAR; for (const [x, y] of P) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return [f, a - r, b - r, c + r, e + r]; };
/* a smooth ribbon through points [x, y, r], put into out in short pieces. Where r falls to 0 it ends in a point */
const pill = (A, B) => { const x = A[0], y = A[1], r = A[2], ex = B[0] - x, ey = B[1] - y, dr = B[2] - r, l = ex * ex + ey * ey || 1, m = Math.max(r, B[2]); return [(X, Y) => { const u = X - x, v = Y - y; let t = (u * ex + v * ey) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = u - ex * t, b = v - ey * t; return Math.sqrt(a * a + b * b) - r - dr * t; }, Math.min(x, B[0]) - m, Math.min(y, B[1]) - m, Math.max(x, B[0]) + m, Math.max(y, B[1]) + m]; };
const ribbon = (P, out) => { for (let i = 0; i < P.length - 1; i++) if (P[i][2] > .3 || P[i + 1][2] > .3) out.push(pill(P[i], P[i + 1])); };
/* a sparkle: arms [[angle, length]], every edge drawn in toward the middle, so it is soft and never a cut out star */
const star = (x, y, r, rot, arms, hub = .1) => { const P = [], T = arms.map(([a, l]) => [x + Math.cos(a + rot) * l * r, y + Math.sin(a + rot) * l * r]); arms.forEach(([a], i) => { const A = T[i], B = T[(i + 1) % T.length], n = arms[(i + 1) % arms.length][0], c = a + (((n - a) % TAU + TAU) % TAU) / 2 + rot, X = x + Math.cos(c) * hub * r, Y = y + Math.sin(c) * hub * r; const J = r > 30 ? 14 : 6; for (let j = 0; j < J; j++) { const t = j / J, q = 1 - t; P.push([q * q * A[0] + 2 * q * t * X + t * t * B[0], q * q * A[1] + 2 * q * t * Y + t * t * B[1]]); } }); return box(poly(P), P); };
/* a soft sliver from r0 to r1 along an angle */
const petalAt = (x, y, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), P = along(6, t => [x + c * mix(r0, r1, t), y + s * mix(r0, r1, t), w * Math.sin(Math.PI * t) ** .8]); return box(stroke(P), P, w); };
/* one sparkle with its own dice: arms of unlike length, the one that stands up is the longest */
const spark = (g, x, y, r, born, life = 6) => ({ x, y, r, born, life, rot: g(-.09, .09), arms: [[Math.PI / 2, 1], [Math.PI, g(.45, .66)], [-Math.PI / 2, g(.72, .95)], [0, g(.5, .74)]] });
/* it opens at once, stays for a moment, gets slim, and only an upright sliver is left. Big ones have more drawings than small ones */
const shine = (z, d, li, mi, hub = .17, fat = 1) => { const e = d - z.born, k = e / z.life; if (e < 0 || k >= 1) return; const { x, y, r, rot, arms } = z;
  if (r < 6) { const h = r * [.7, 1, .8, .55][Math.min(3, Math.floor(k * 4))]; li.push(star(x, y, h * 1.25, rot, arms, .42)); return; }
  if (e < 1) li.push(star(x, y, r * .55 * fat, rot, arms, Math.max(.3, hub))); else if (k < .42) li.push(star(x, y, r * fat, rot, arms, hub)); else if (k < .62) li.push(star(x, y, r * 1.04 * fat, rot, arms, hub * .5));
  else if (k < .82) li.push(petalAt(x, y, Math.PI / 2 + rot, -r * .82, r * 1.02, r * .06 + .5)); else mi.push(petalAt(x, y, Math.PI / 2 + rot, r * .1, r * .95, r * .035 + .5)); };
/* how thick a ribbon still is at u (0 to 1): e is how far it has worn off, H are the places that hold out longest [where, how wide, how strong] */
const worn = (u, e, H) => { if (e <= 0) return 1; let h = 0; for (const [at, wide, hard] of H) { const q = (u - at) / wide; h = Math.max(h, hard * Math.exp(-q * q)); } return Math.max(0, 1 - e * (1.12 - h)); };
const holds = (g, n) => Array.from({ length: n }, (_, i) => [(i + g(.25, .75)) / n, g(.3, .5) / n, i === (n >> 1) ? g(.8, .92) : g(.35, .75)]);
const ease = t => 1 - (1 - clamp(t)) ** 2.2;
const SPARKLES = (n, big) => [
  { id: 'glitter', group: 'Sparkles', name: 'Sparkles', min: 0, max: 40, step: 1, def: n, main: 1, rnd: [Math.round(n * .6), Math.round(n * 1.5)] },
  { id: 'flares', group: 'Sparkles', name: 'Size of the sparkles', min: 20, max: 250, step: 5, def: big, unit: '%', main: 1, rnd: [80, 130] },
  { id: 'mix', group: 'Sparkles', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 25], help: '0 is one big one and small ones' },
  { id: 'twinkle', group: 'Sparkles', name: 'Drawings a sparkle lasts', min: 3, max: 14, step: 1, def: 7, rnd: [5, 9] }];
const COLORS = [
  { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
  { id: 'light', group: 'Tones and color', name: 'Lightest', color: 1, def: '#f6ffe0' },
  { id: 'mid', group: 'Tones and color', name: 'Light', color: 1, def: '#2cf08c' },
  { id: 'dark', group: 'Tones and color', name: 'Second color', color: 1, def: '#0c86a8' },
  { id: 'sparkCol', group: 'Tones and color', name: 'Sparkles', color: 1, def: '#fffbd0' },
  { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#10e07c' },
  { id: 'glowCol2', group: 'Tones and color', name: 'Glow of the second color', color: 1, def: '#0a7fb8' }];
const AMBER = { light: '#fff3cf', mid: '#ffae1f', dark: '#c9451c', sparkCol: '#fff6d8', glowCol: '#ff8a1c', glowCol2: '#d0401a' }, ROSE = { light: '#fff0f4', mid: '#ff6fa8', dark: '#8c3cc0', sparkCol: '#fff6e0', glowCol: '#ff3f8c', glowCol2: '#7a30c0' }, SEA = { light: '#f0fffb', mid: '#38dff0', dark: '#3560d8', sparkCol: '#f6fff0', glowCol: '#18b8e8', glowCol2: '#2c50d0' }, GOLD = { light: '#fffbe0', mid: '#ffd23c', dark: '#e07020', sparkCol: '#fffdf0', glowCol: '#ffa726', glowCol2: '#d8601a' };
/* the paint, back to front: shade, body, light, sparkles */
const paints = (p, { back, body, core, li, mi }) => { const one = p.tones < 2, L = [], put = (col, l, shines = 1) => { const f = l && l.length ? crowd(l) : null; if (f) L.push({ col, f, glow: shines ? p.glowCol : undefined, slack: 3 }); };
  if (p.tones > 2) put(p.dark, back); else put(p.mid, back); put(p.mid, body); if (!one) put(p.light, core); put(p.mid, mi); put(one ? p.mid : p.sparkCol, li); return L; };
/* sizes and places for n sparkles: where(i, g, size) gives [x, y, born]. Of a few tries it takes the one with the most room around it */
const sprinkle = (p, g, top, where) => { const Z = sizes(Math.max(1, p.glitter), p.mix / 100, g), L = []; if (p.glitter) Z.forEach((v, i) => { const r = (i === 0 ? top : v > .45 ? top * v * .8 : top * v * v * 2.4) * p.flares / 100; let best, most = -FAR; for (let k = 0; k < (i ? 7 : 1); k++) { const q = where(i, g, v); let room = 40; for (const z of L) if (Math.abs(z.born - q[2]) < 8) room = Math.min(room, Math.hypot(z.x - q[0], z.y - q[1]) - (z.r + r) * .95); if (room > most) { most = room; best = q; } }
  L.push(spark(g, best[0], best[1], r, Math.round(best[2]), Math.max(3, Math.round(p.twinkle * (r < 6 ? .6 : mix(.75, 1.15, v)))))); }); return L; };

/* ---------- liquid light, for the orb and the liquid effects ---------- */
/* the strings of light on water: round cells C = [[x, y, size]] push against each other and the light is what is left between them. wide(x, y) is how thick a string is there: below 0 it is broken. Where three cells meet a hollow sided corner stays longest */
const strings = (C, wide) => { const n = C.length; return (x, y) => { let a = FAR, b = FAR; for (let i = 0; i < n; i++) { const c = C[i], d = Math.hypot(x - c[0], y - c[1]) - c[2]; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return (b - a) * .5 - wide(x, y); }; };
/* a drop that flies: round in front, its tail bends a little */
const drip = (x, y, a, l, w, curl = 0) => { const c = Math.cos(a), s = Math.sin(a), P = along(9, t => [x - c * l * t - s * curl * l * t * t, y - s * l * t + c * curl * l * t * t, w * (t < .12 ? 1 : (1 - (t - .12) / .88) ** 1.5)]); return box(line(P), P, w); };
/* the same without an end: one cell in every square of side 1, pushed about by the dice. drift(i, j) can move a cell. Answers how far (x, y) is from the middle of the nearest string */
const hash2 = (i, j, s) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mesh = (seed, t = 0) => { const M = new Map(), cell = (i, j) => { const k = i * 65536 + j; let c = M.get(k); if (!c) { const a = hash2(i, j, seed), b = hash2(i, j, seed + 7), z = hash2(i, j, seed + 13), w = TAU * z + t * (z > .5 ? 1 : -1); M.set(k, c = [i + .5 + (a - .5) * .62 + .17 * Math.cos(w), j + .5 + (b - .5) * .62 + .17 * Math.sin(w), (hash2(i, j, seed + 19) - .5) * .34]); } return c; };
  return (x, y) => { const I = Math.floor(x), J = Math.floor(y); let a = FAR, b = FAR; for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const c = cell(i, j), d = Math.hypot(x - c[0], y - c[1]) - c[2]; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return (b - a) * .5; }; };
/* ---------- wisps ---------- After the green light in Little Witch Academia (sakugabooru 32188, 4.4 to 8 s).
   A wisp is a bundle of strands on one long bend. They run as one body where it is thick, near the head, and part from each other toward the tail: the long pointed gaps and the thin ends that peel off come from that by themselves, and nothing has a corner.
   strandsOf gives a bundle its dice: the first strand is the body. n: how many, long gaps and short ends all unlike */
const strandsOf = (g, n) => Array.from({ length: n }, (_, i) => i ? { o: (i % 3 === 1 ? 1 : i % 3 === 2 ? -.8 : 1.9) * g(.7, 1.15), a: i === 1 ? g(0, .08) : g(.16, .5), b: g(.6, .97), w: i === 1 ? g(.42, .6) : g(.14, .32), k: g(1.4, 2.6) } : { o: 0, a: g(.06, .16), b: 1, w: 1, k: 2 });
/* thick a third behind the head, a hair at both ends. heavy: a round drop of a head, for liquid */
const belly = (t, heavy = 0) => { t = clamp(t); const a = 1.25, b = .62 - .34 * heavy, m = a / (a + b); return .63 * (t / m) ** a * ((1 - t) / (1 - m)) ** b; };
/* path(u): u 0 is the tail, 1 the head, answers [x, y, scale]. w: thickness. spread: how far it opens. side and part: a second tone lies to one side and is part as thick. from, to: which stretch is there */
const wisp = (path, S, w, out, { spread = 1, side = 0, part = 1, from = 0, to = 1, n = 30, only, back, heavy = 0 } = {}) => { const C = along(n + 2, t => path(mix(from, to, t))), N = C.map((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
  S.forEach((s, q) => { if (only && !only(s, q)) return; const P = []; for (let i = 0; i < C.length; i++) { const t = i / (C.length - 1), k = (t - s.a) / (s.b - s.a); if (k < 0 || k > 1) { continue; } const z = C[i][2] ?? 1, r = w * z * s.w * belly(k, heavy) * part, o = w * z * (s.o * spread * (1 - t) ** s.k * 1.6 + s.o * .16 + side * s.w * belly(k, heavy)); P.push([C[i][0] + N[i][0] * o, C[i][1] + N[i][1] * o, r < .25 ? 0 : back ? r * Math.min(1, Math.abs(C[i][3]) * 3.2) ** .7 : r, C[i][3] ?? 1]); }
    if (!back) return ribbon(P, out); /* in front of and behind a ball: every piece goes where it is */ for (let i = 0; i < P.length - 1; i += 2) { const c = P.slice(i, i + 3); if (c.length > 1) ribbon(c, c[c.length >> 1][3] >= 0 ? out : back); } }); };
/* the three tones of a wisp go into T = [[second], [light], [lightest]] */
const tones3 = (path, S, w, T, way = 1, o = {}) => { wisp(path, S, w, T[0], { ...o, side: -.42 * way, part: .92 }); wisp(path, S, w, T[1], o); wisp(path, S, w, T[2], { ...o, side: .2 * way, part: .56, only: s => s.w > .3 }); };
const disc = (x0, y0, r, q = 1) => q === 1 ? (x, y) => Math.hypot(x - x0, y - y0) - r : (x, y) => { const u = x - x0, v = (y - y0) / q, l = Math.hypot(u, v); return (l - r) * (l ? mix(q, 1, (u / l) ** 2) : q); }, less = (a, b) => (x, y) => Math.max(a(x, y), -b(x, y)), fb = l => l.length ? crowd(l) : null;
/* the list of layers and how things get on it */
const board = () => { const L = []; return [L, (col, F, o = {}) => { F = F.filter(Boolean); if (F.length) L.push({ col, f: F.length > 1 ? any(F) : F[0], slack: 4, ...o }); }]; };
const TONES = [{ id: 'wave', group: 'Tones and color', name: 'Liquid', color: 1, def: '#17cfae' }, { id: 'deep', group: 'Tones and color', name: 'Depth of the liquid', color: 1, def: '#07877c' }];
Object.assign(AMBER, { deep: '#a83410', wave: '#f08a1c' }); Object.assign(ROSE, { deep: '#b02a80', wave: '#f0489c' }); Object.assign(SEA, { deep: '#1c50b8', wave: '#2494e0' });
const WISP = (n, w = 100) => [
  { id: 'wisps', group: 'Wisps', name: 'Wisps', min: 1, max: 24, step: 1, def: n, main: 1, rnd: [Math.round(n * .75), Math.round(n * 1.3)] },
  { id: 'width', group: 'Wisps', name: 'Thickness', min: 30, max: 250, step: 5, def: w, unit: '%', main: 1, rnd: [75, 130] },
  { id: 'strands', group: 'Wisps', name: 'Strands in a wisp', min: 1, max: 7, step: 1, def: 4, rnd: [3, 5] },
  { id: 'spread', group: 'Wisps', name: 'How far they part', min: 0, max: 250, step: 5, def: 100, unit: '%', rnd: [60, 140] }];
/* a jagged line of electricity as one outline with sharp corners: P = [[x, y, half width]] */
const jag = P => { const A = [], B = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(n - 1, i + 1)]; let x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; if (!i) { x1 = x2; y1 = y2; } else { x1 *= 1 / l1; y1 *= 1 / l1; } if (i === n - 1) { x2 = x1; y2 = y1; } else { x2 /= l2; y2 /= l2; } if (!i) { x1 = x2; y1 = y2; }
    let mx = -(y1 + y2), my = x1 + x2; const m = Math.hypot(mx, my) || 1; mx /= m; my /= m; const k = b[2] / Math.max(.45, mx * -y1 + my * x1); A.push([b[0] + mx * k, b[1] + my * k]); B.push([b[0] - mx * k, b[1] - my * k]); } const Q = [...A, ...B.reverse()]; return box(poly(Q), Q); };
Studio.add({
  key: 'hsplash', name: 'Healing splash', view: [-170, -150, 170, 190], common: { angle: 70, fps: 25, glowNear: 7, glowFar: 30, glow: 80 },
  params: [
    { id: 'size2', group: 'Force', name: 'How far it reaches', min: 40, max: 260, step: 5, def: 125, unit: ' units', main: 1, rnd: [100, 140] },
    { id: 'push', group: 'Force', name: 'Goes one way', min: 0, max: 100, step: 5, def: 60, unit: '%', main: 1, rnd: [40, 80], help: '0 opens to all sides' },
    { id: 'curl', group: 'Wisps', name: 'How much they curl over', min: 0, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [60, 140] }, ...WISP(7),
    { id: 'ball', group: 'Parts', name: 'Clear ball', min: 0, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [80, 120] },
    { id: 'drops', group: 'Parts', name: 'Drops', min: 0, max: 40, step: 1, def: 13, rnd: [9, 18] },
    { id: 'last', group: 'Timing', name: 'Drawings until gone', min: 6, max: 30, step: 1, def: 15, rnd: [13, 18], help: 'Counted from when it is full' },
    ...SPARKLES(10, 100), ...TONES, ...COLORS
  ],
  presets: [{ name: 'Splash', set: { seed: 2 } }, { name: 'Amber liquor', set: { seed: 4, ...AMBER } }, { name: 'Small', set: { seed: 5, size2: 75, wisps: 5, strands: 3, drops: 7, glitter: 5, flares: 70, last: 11 } }, { name: 'All round', set: { seed: 6, push: 0, wisps: 10 } }, { name: 'Sea', set: { seed: 3, ...SEA } }, { name: 'Rose', set: { seed: 7, ...ROSE } }],
  make(p, g) {
    const R = p.size2, one = p.push / 100, full = 4, [fx, fy] = p.f, q = [g(0, TAU), g(0, TAU)], side = g() < .5 ? 1 : -1, Z = sizes(p.wisps, .05, g);
    /* the biggest nearly the way of the push, the next ones further and further round, left and right in turn. All curl away from the push */
    const S = Z.map((v, i) => { const t = p.wisps > 1 ? i / (p.wisps - 1) : 0, s = side * (i % 2 ? 1 : -1), a = p.a + s * (i ? mix(.5, 2.8, t) : .16) + g(-.14, .14), w1 = mix(1, .45 + .55 * Math.cos((a - p.a) * .8), one); return { v, a, s, l: R * mix(.62, 1.35, v) * w1 * g(.92, 1.08), w: R * mix(.04, .115, v) * p.width / 100, bow: g(.55, 1.25) * p.curl / 100, hook: g(.7, 1.9) * p.curl / 100, S: strandsOf(g, Math.max(1, Math.round(p.strands * mix(.6, 1.1, v)))), at: i < 2 ? 0 : g(0, 1.3), off: i ? g(.68, .97) : 1.08 }; });
    /* worked out from the tip on: straight at first, then the bend gets tighter and tighter */
    const way = S.map(o => { let x = Math.cos(o.a - o.s * .9) * R * .12, y = Math.sin(o.a - o.s * .9) * R * .12; const P = [[x, y]]; let a = o.a - o.s * o.bow * .75; for (let i = 0; i < 40; i++) { const u = i / 40; a += o.s * (o.bow * 1.7 + o.hook * 3.4 * u ** 5) / 40; x += Math.cos(a) * o.l * 1.08 / 40; y += Math.sin(a) * o.l * 1.08 / 40; P.push([x, y]); } return u => { const i = clamp(u) * 40, k = Math.min(39, Math.floor(i)), t = i - k; return [mix(P[k][0], P[k + 1][0], t), mix(P[k][1], P[k + 1][1], t)]; }; });
    const D = Array.from({ length: p.drops }, (_, i) => { const j = i % S.length, z = S[j], v = i % 5 === 0 ? 1 : i % 5 < 3 ? .55 : .3, [x, y] = way[j](g(.7, .95)), a = z.a + z.s * g(-.2, .7); return { a, x, y, far: R * g(.25, .7), l: R * mix(.1, .3, v), w: R * mix(.016, .05, v), at: g(1.8, 7), life: mix(6, 11, v), c: g(-.4, .4) }; });
    const sp = sprinkle(p, g, 21, (i, g) => { const [x, y] = way[i % S.length](g(.4, 1)), k = g(.95, 1.2); return [x * k, y * k, full + g(1, p.last * .55)]; }), n = Math.max(full + p.last, ...sp.map(z => z.born + z.life));
    const draw = d => { const [L, put] = board(), li = [], mi = [], T = [[], [], []], e = Math.max(0, d + 1 - full), k = e / p.last, b = R * .5 * p.ball / 100;
      if (b && d < 9) { const r = b * [.62, 1, 1.22, 1.34, 1.41, 1.45, 1.48, 1.5, 1.51][d], c = [0, 0, .6, .76, .84, .91, .95, .975, .99][d], cx = fx * R * .05, cy = fy * R * .05, F = c ? less(disc(cx, cy, r), disc(cx - fx * r * (1 - c) * .85, cy - fy * r * (1 - c) * .85, r * c)) : disc(cx, cy, r);
        put(p.wave, [F], { see: d < 1 ? .9 : .5, glow: p.glowCol, soft: 1 }); if (d < 3) put(p.mid, [disc(cx, cy, r * [.86, .66, .3][d])], { see: [1, .7, .5][d], glow: p.glowCol }); if (d < 2) put(p.light, [disc(cx, cy, r * [.72, .42][d])], { glow: p.glowCol }); if (d > 0 && d < 7) put(p.light, [less(disc(cx, cy, r), disc(cx - fx * r * .05, cy - fy * r * .05, r * .985))], { see: .9, glow: p.glowCol }); }
      S.forEach((o, i) => { const t = d + 1 - o.at; if (t <= 0) return; const off = clamp((k - .05) / (o.off - .05)); if (off >= 1) return; const to = [.42, .72, .9, 1][Math.min(3, Math.floor(t - .01))]; tones3(way[i], o.S, o.w * (1 - off ** 2 * .72) * (d < 2 ? 1.15 : 1), T, -o.s, { from: Math.max(off ** 1.1 * .95, d > 1 ? .1 : 0), to, spread: p.spread / 100 * (.85 + off), heavy: .45 }); });
      const now = [], old = []; for (const z of D) { const t = (d - z.at) / z.life; if (t <= 0 || t >= 1) continue; const v = 1 - (1 - t) ** 2.2; (t < .55 ? now : old).push(drip(z.x + Math.cos(z.a) * z.far * v, z.y + Math.sin(z.a) * z.far * v, z.a, z.l * Math.min(1, (1 - t) * 1.5), z.w * (1 - t) ** .5, z.c)); }
      if (p.tones > 2) put(p.dark, [fb(T[0]), fb(old)], { glow: p.glowCol2 }); put(p.mid, [fb(T[1]), fb(now)], { glow: p.glowCol }); if (p.tones > 1) put(p.light, [fb(T[2])], { glow: p.glowCol });
      for (const z of sp) shine(z, d, li, mi); put(p.mid, [fb(mi)], { glow: p.glowCol }); put(p.sparkCol, [fb(li)], { glow: p.glowCol }); return L; };
    return { n, draw };
  }
});
}
