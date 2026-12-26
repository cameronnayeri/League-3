'use strict';
/* A healing orb: a clear ball of light with wisps running round it, inside a larger, calmer ball that is only just there.
   1. two or three big wisps sweep in on a spiral and the ball opens where they meet
   2. it stays for as long as it is needed: wisps come up, run round it in front and behind, thin out from the tail and are gone, one after another. Smaller ones turn inside. The outer ball only breathes
   3. at the end the wisps unwind outward and wear off from the inside, the outer ball opens into a ring that gets thin
   You can see through both balls. (0, 0) is the middle */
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
const belly = (t, heavy = 0) => { t = clamp(t); return heavy ? t ** 1.35 * (1 - t) ** .3 * 1.73 : t ** 1.25 * (1 - t) ** .62 * 2.07; };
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
  key: 'horb', holds: 1, name: 'Healing orb', view: [-150, -150, 150, 150], feet: -95, common: { angle: 90, fps: 25, stay: 1.6, glowNear: 7, glowFar: 30, glow: 80 },
  params: [
    { id: 'radius', group: 'Shape', name: 'Size of the ball', min: 12, max: 110, step: 1, def: 44, unit: ' units', main: 1, rnd: [36, 52] },
    { id: 'clear', group: 'Shape', name: 'See through', min: 0, max: 100, step: 5, def: 62, unit: '%', main: 1, rnd: [50, 75], help: 'How much you see through the ball' },
    { id: 'aura', group: 'Aura', name: 'Size of the aura', min: 100, max: 300, step: 5, def: 178, unit: '%', main: 1, rnd: [160, 200], help: '100% is as large as the ball' },
    { id: 'auraSee', group: 'Aura', name: 'Strength of the aura', min: 0, max: 250, step: 5, def: 100, unit: '%', main: 1, rnd: [75, 130] },
    { id: 'auraSoft', group: 'Aura', name: 'Soft edge', min: 0, max: 100, step: 5, def: 25, unit: '%', rnd: [10, 45] },
    { id: 'wisps', group: 'Wisps', name: 'Wisps in one round', min: 0, max: 20, step: 1, def: 7, main: 1, rnd: [5, 9] },
    { id: 'width', group: 'Wisps', name: 'Thickness', min: 30, max: 250, step: 5, def: 100, unit: '%', main: 1, rnd: [75, 130] },
    { id: 'strands', group: 'Wisps', name: 'Strands in a wisp', min: 1, max: 7, step: 1, def: 4, rnd: [3, 5] },
    { id: 'spread', group: 'Wisps', name: 'How far they part', min: 0, max: 250, step: 5, def: 100, unit: '%', rnd: [60, 140] },
    { id: 'wispLong', group: 'Wisps', name: 'Length', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [80, 125] },
    { id: 'inside', group: 'Wisps', name: 'Wisps inside the ball', min: 0, max: 10, step: 1, def: 4, rnd: [3, 6] },
    { id: 'bolt', group: 'Electric circle', name: 'Electric circle', min: 0, max: 250, step: 5, def: 100, unit: '%', main: 1, rnd: [70, 140], help: '0 is a calm, smooth edge' },
    { id: 'jagged', group: 'Electric circle', name: 'Jagged', min: 10, max: 250, step: 5, def: 100, unit: '%', main: 1, rnd: [70, 140] },
    { id: 'crackle', group: 'Electric circle', name: 'Drawings before it jumps', min: 1, max: 6, step: 1, def: 2, rnd: [2, 3], help: 'Fewer is more nervous' },
    { id: 'sparks', group: 'Electric circle', name: 'Bolts that jump out', min: 0, max: 6, step: 1, def: 2, rnd: [1, 3] },
    { id: 'way', group: 'Wisps', name: 'Turns', pick: [['left', 'To the left'], ['right', 'To the right']], def: 'left' },
    { id: 'burst', group: 'End', name: 'Size of the end', min: 40, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [85, 120] },
    { id: 'arms', group: 'End', name: 'Wisps that unwind', min: 1, max: 12, step: 1, def: 6, rnd: [5, 8] },
    { id: 'drops', group: 'End', name: 'Drops', min: 0, max: 30, step: 1, def: 8, rnd: [5, 12] },
    { id: 'round', group: 'Timing', name: 'Drawings in one round', min: 24, max: 90, step: 1, def: 44, rnd: [38, 54], help: 'More is calmer' },
    { id: 'last', group: 'Timing', name: 'Drawings of the end', min: 8, max: 30, step: 1, def: 15, rnd: [13, 18] },
    ...SPARKLES(10, 100), { id: 'spark2', group: 'Tones and color', name: 'Every second sparkle', color: 1, def: '#8dffe0' }, { id: 'wave', group: 'Tones and color', name: 'Ball', color: 1, def: '#17cfae' }, { id: 'deep', group: 'Tones and color', name: 'Depth of the ball', color: 1, def: '#07877c' }, ...COLORS
  ],
  presets: [{ name: 'Healing orb', set: { seed: 3 } }, { name: 'Smooth edge', set: { seed: 3, bolt: 0 } }, { name: 'Small', set: { seed: 5, radius: 26, wisps: 5, strands: 3, inside: 3, arms: 4, drops: 5, glitter: 6, flares: 70 } }, { name: 'Big', set: { seed: 6, size: 160, wisps: 10, strands: 5, inside: 6, arms: 8, glitter: 16, last: 18 } }, { name: 'Amber liquor', set: { seed: 7, ...AMBER, spark2: '#ffffff' } }, { name: 'Rose', set: { seed: 4, ...ROSE, spark2: '#ffd0f0' } }, { name: 'Sea', set: { seed: 8, ...SEA, spark2: '#a8f4ff' } }],
  make(p, g) {
    const R = p.radius, way = p.way === 'left' ? 1 : -1, birth = 8, N = p.round, b1 = birth + N - 1, n = b1 + 1 + p.last, q = [g(0, TAU), g(0, TAU), g(0, TAU), g(0, TAU)], A = R * p.aura / 100, W = p.width / 100, solid = 1 - p.clear / 100, wide = R * .15 * W, long = p.wispLong / 100;
    /* a path round the ball: psi and tilt say how its ring lies, r how far out. [x, y, scale, in front or behind] */
    const ring = (o, t, r) => { const x = Math.cos(t) * r, y = Math.sin(t) * r * o.tilt, z = Math.sin(t) * o.near, c = Math.cos(o.psi), s = Math.sin(o.psi); return [x * c - y * s, x * s + y * c, 1 + .3 * z, z]; };
    const O = Array.from({ length: p.wisps }, (_, i) => { const v = i % 4 === 0 ? 1 : i % 4 === 2 ? .62 : .36; return { v, at: Math.round((i + g(-.2, .2)) / p.wisps * N), psi: i * 2.39996 + q[0], tilt: g(.58, .96), near: g() < .7 ? 1 : -1, t0: g(-.9, .3), turn: mix(2.6, 4.3, v) * long * g(.9, 1.1), len: mix(1.3, 2.5, v) * long, r0: g(1.06, 1.42), out: mix(.12, .5, v) * g(.8, 1.2), w: wide * mix(.42, 1.6, v), life: Math.min(N, Math.round(mix(15, 27, v))), S: strandsOf(g, Math.max(1, Math.round(p.strands * mix(.6, 1, v)))) }; });
    const I = Array.from({ length: p.inside }, (_, i) => ({ psi: i * 1.9 + q[1], tilt: g(.7, .95), near: 1, r: R * mix(.76, .4, p.inside > 1 ? i / (p.inside - 1) : 0), t0: g(0, TAU), len: g(1.7, 2.7), w: R * (i ? g(.05, .085) : .15) * W, S: strandsOf(g, i ? 1 : 3), m: g(0, TAU) }));
    /* the big ones that sweep in, and the ones that unwind: a spiral whose bend gets tighter toward its tip */
    const In = [1, .7, .45].map((v, i) => ({ v, a: q[2] + i * 2.2, w: wide * 1.5 * mix(.5, 1, v), S: strandsOf(g, p.strands), at: i * .9 }));
    const far = R * 2.75 * p.burst / 100, Z = sizes(p.arms, .1, g), E = Z.map((v, i) => ({ v, a: i * 2.39996 + q[3], far: far * (i % 2 ? mix(.5, .78, v) : mix(.8, 1.02, v)) * g(.95, 1.05), turn: mix(.75, 1.9, v) * g(.85, 1.15), hook: g(.35, 1.5), w: wide * mix(.65, 1.9, v), S: strandsOf(g, Math.max(2, Math.round(p.strands * mix(.6, 1.1, v)))), at: i < 2 ? 0 : g(0, 1.6) }));
    const arm = o => u => { const t = o.a + way * (o.turn * u + o.hook * u ** 5), d = mix(R * .55, o.far, 1 - (1 - u) ** 1.6) - o.far * .16 * u ** 6 * o.hook; return [Math.cos(t) * d, Math.sin(t) * d]; };
    const D = Array.from({ length: p.drops }, (_, i) => { const v = i % 4 === 0 ? 1 : i % 4 === 1 ? .6 : .32, a = i * 2.39996 + g(-.4, .4); return { a, far: far * g(.8, 1.3), l: R * mix(.3, .8, v), w: R * mix(.035, .1, v), at: g(.5, 3), life: mix(6, p.last * .8, v), c: way * g(.2, .5) }; });
    const sp = sprinkle(p, g, 22, (i, g) => { const a = i * 2.39996 + q[2], r = far * g(.55, 1.1); return [Math.cos(a) * r, Math.sin(a) * r, b1 + 3 + g(0, 1) * p.last * .45]; }); for (const z of sp) z.life = Math.min(z.life, n - z.born);
    const m0 = Math.round(p.glitter * .6), hold = Array.from({ length: m0 }, (_, i) => { const a = i * 2.39996 * 1.4 + q[0], r = A * g(.72, 1.08); return spark(g, Math.cos(a) * r, Math.sin(a) * r, (i % 4 === 0 ? 14 : i % 2 ? 4.6 : 7.5) * p.flares / 100, Math.floor((i + g(0, .8)) / m0 * N), i % 4 === 0 ? 9 : 7); });
    
    /* the electric circle. j: which of its drawings. Three or four stretches of unlike length run round the ball with gaps between them, each fat in one place and a hair at both ends, and thin ones jump out to the wisps */
    const circle = (j, r, A, B) => { const h = dice(p.seed * 131 + j * 17 + 5), n = 3 + (h() < .4 ? 1 : 0), W0 = R * .085 * p.bolt / 100, J = R * .1 * p.jagged / 100; let a = h(0, TAU);
      const run = (from, span, w, rad, up = 1) => { const P = [], m = Math.max(4, Math.round(Math.abs(span) / .21)), top = h(.25, .7); let s = h() < .5 ? 1 : -1, t = 0, wild = .4; for (let i = 0; i <= m; i++) { const u = clamp(t / m), v = u < top ? u / top : (1 - u) / (1 - top); s = h() < .78 ? -s : s; const z = rad(u) + s * J * wild * h(.35, 1) * up, b = from + span * u; P.push([Math.cos(b) * z, Math.sin(b) * z, i && i < m ? Math.max(.5, w * v ** 2 * h(.5, 1.25)) : .15]); { const q = h(); wild = q < .4 ? .32 : q < .8 ? .8 : 1.5; t += q < .4 ? h(.35, .6) : q < .8 ? h(.8, 1.3) : h(1.5, 2.1); } if (i === m - 1) t = m; } return P; };
      for (let i = 0; i < n; i++) { const span = TAU / n * h(.62, 1.12), big = i === 0 ? 1.35 : h(.5, .95), P = run(a, span, W0 * big, () => r); A.push(jag(P.map(q => [q[0], q[1], q[2] + W0 * .42]))); B.push(jag(P)); a += TAU / n; }
      for (let i = 0; i < p.sparks; i++) { const b = h(0, TAU), o = R * h(.22, .52), P = run(b, way * h(.45, .95), W0 * h(.4, .7), u => r + o * u ** 1.3, .7); A.push(jag(P.map(q => [q[0], q[1], q[2] + W0 * .25]))); B.push(jag(P)); } };
    const draw = d => { const L = [], put = (col, F, o = {}) => { F = F.filter(Boolean); if (F.length) L.push({ col, f: F.length > 1 ? any(F) : F[0], slack: 4, ...o }); }, li = [[], []], mi = [], e = d - b1 - 1, t0 = ((d - birth) % N + N) % N, ph = TAU * t0 / N;
      const back = [[], []], front = [[], [], []], own = (path, S, w, o) => { wisp(path, S, w, front[0], { ...o, side: -.42 * way, part: .92, back: o.back && back[0] }); wisp(path, S, w, front[1], { ...o, back: o.back && back[1] }); wisp(path, S, w, front[2], { ...o, side: .2 * way, part: .56, back: o.back && [], only: s => s.w > .3 }); };
      /* how large both balls are now */
      const b = d < birth ? [0, 0, .3, .62, .92, 1.08, 1.05, 1][d] : 1, a = d < birth ? [0, 0, .22, .5, .78, .95, 1.03, 1.02][d] : 1 + .022 * Math.sin(ph * 2 + q[1]), see = p.auraSee / 100, soft = A * .22 * p.auraSoft / 100;
      if (e < 0 && a) { const r = A * a, tone = p.wave; put(p.glowCol, [disc(0, 0, r)], { see: .17 * see, soft: soft + 1 }); put(tone, [disc(0, R * .05, mix(R, r, .55))], { see: .15 * see, soft: soft * .8 + 1 });
        /* its light side: one long crescent, thin at both ends */
        const l = 2.15 + .25 * Math.sin(ph + q[2]); put(p.mid, [less(disc(0, 0, r), disc(-Math.cos(l) * r * .075, -Math.sin(l) * r * .075, r * .985))], { see: .42 * see, soft: 1.2 }); put(p.light, [less(disc(0, 0, r * .975), disc(-Math.cos(l) * r * .05, -Math.sin(l) * r * .05, r * .968))], { see: .55 * see, soft: .8 }); }
      if (d < birth) for (const o of In) { const k = (d + 1 - o.at) / 7; if (k <= 0 || k >= 1.25) continue; own(u => { const x = u, r = mix(R * 2.5, R * .5, x ** .8), t = o.a + way * x * 3.6; return [Math.cos(t) * r, Math.sin(t) * r * .92]; }, o.S, o.w, { from: clamp(k * 1.35 - .5) * .98, to: clamp(k * 1.25 + .12), spread: p.spread / 100 }); }
      if (d >= birth && e < 0) for (const o of O) { const age = (t0 - o.at + N * 2) % N, k = (age + 1) / o.life; if (k > 1) continue; const head = o.turn * (1 - (1 - Math.min(1, k * 1.12)) ** 1.7), tail = Math.max(0, head - o.len) + (o.turn - Math.max(0, o.turn - o.len)) * clamp((k - .5) / .5) ** 1.5 * .97, th = 1 - clamp((k - .62) / .38) ** 1.6 * .75; if (head - tail < .12) continue;
        own(u => { const t = o.t0 + way * mix(tail, head, u); return ring(o, t, R * (o.r0 + o.out * (1 - u) ** 1.4 + .2 * k)); }, o.S, o.w * th * Math.min(1, .45 + k * 4), { spread: p.spread / 100 * (.6 + k), back: 1 }); }
      put(p.deep, [fb(back[0])], { see: .7 }); put(p.wave, [fb(back[1])], { see: .8, glow: p.glowCol2 });
      if (b && e < 0) { const r = R * b, B = (x, y) => { const h = Math.hypot(x, y); if (h > r * 1.3) return h - r; const t = Math.atan2(y, x); return h - r * (1 + .012 * Math.sin(2 * t + ph + q[0]) + .009 * Math.sin(3 * t - ph + q[1])); }, beat = 1 + .06 * Math.sin(ph * 2 + q[3]);
        put(p.wave, [B], { see: mix(.16, 1, solid), glow: p.glowCol, soft: .6 }); put(p.deep, [less(B, disc(way * r * .16, r * .2, r * .93))], { see: mix(.32, 1, solid * .8) });
        /* the light in the middle: flat rings of tone, like the ball in the clip */
        put(p.mid, [disc(-way * r * .05, r * .02, r * .6 * beat)], { see: mix(.2, .85, solid), soft: 2 }); put(p.light, [disc(-way * r * .07, r * .03, r * .33 * beat)], { see: mix(.3, .95, solid), soft: 2 });
        const inn = [[], []]; if (d > 3) for (const o of I) { const path = u => { const t = o.t0 + way * (ph + o.len * u), s = o.r * (1 + .1 * Math.sin(ph + o.m)) * b * (1 - .22 * (1 - u)); return ring(o, t, s); }; wisp(path, o.S, o.w * (1 + .3 * Math.sin(ph + o.m)), inn[0], { spread: p.spread / 100, n: 22 }); wisp(path, o.S, o.w, inn[1], { side: .15 * way, part: .5, n: 22, only: s => s.w > .3 }); } put(p.mid, [fb(inn[0])], { see: .75 }); put(p.light, [fb(inn[1])], { see: .9 });
        if (!p.bolt) put(p.light, [less(B, disc(way * r * .055, -r * .07, r * .985))], { see: .9, glow: p.glowCol });
        else if (d > 2) { const bA = [], bB = []; circle(d < birth ? 900 + d : Math.floor(t0 / p.crackle), r, bA, bB); put(p.mid, [fb(bA)], { glow: p.spark2 }); put(p.tones > 1 ? p.light : p.mid, [fb(bB)], { glow: p.glowCol }); } }
      if (e >= 0) { const k = (e + 1) / p.last; /* the outer ball opens and gets thin, never evenly: it holds longest on one side */
        const r = A * (1 + .5 * (1 - .72 ** (e + 1))), c = 2.2 + q[2] * .1, i = r * clamp(.55 + k * .72); if (k < .75) { const F = less(disc(0, 0, r), disc(-Math.cos(c) * (r - i) * .9, -Math.sin(c) * (r - i) * .9, i)); put(p.glowCol, [F], { see: .3 * see, soft: 1.5 }); if (k < .6) put(p.mid, [less(disc(0, 0, r), disc(-Math.cos(c) * r * .06, -Math.sin(c) * r * .06, r * .99))], { see: .55 * see, soft: 1 }); }
        if (e < 3) { const s = R * [1.16, 1.32, 1.42][e]; put(p.wave, [e ? less(disc(0, 0, s), disc(-way * s * .1, s * .06, s * [0, .72, .9][e])) : disc(0, 0, s)], { see: [.75, .6, .45][e], glow: p.glowCol }); if (!e) put(p.light, [disc(0, 0, R * .95)], { see: .9, glow: p.glowCol }); }
        for (const o of E) { const t = e + 1 - o.at; if (t <= 0) continue; const to = [.46, .74, .91, 1][Math.min(3, Math.floor(t - .01))], off = clamp((t - 2) / (p.last * (o === E[0] ? 1 : mix(.55, .86, o.v)) - 1)); if (off >= 1) continue; own(arm(o), o.S, o.w * (1 - off ** 2 * .72), { from: off ** 1.15 * .95, to, spread: p.spread / 100 * (.75 + off * 1.1) }); }
        const DR = [], DC = []; for (const o of D) { const t = (e - o.at) / o.life; if (t <= 0 || t >= 1) continue; const v = 1 - (1 - t) ** 2.4, r = mix(R * 1.1, o.far, v), z = 1 - t, a = o.a + way * v * .5; (t < .5 ? DR : DC).push(drip(Math.cos(a) * r, Math.sin(a) * r, a + way * .5, o.l * Math.min(1, z * 1.5), o.w * z ** .5, o.c)); } put(p.dark, [fb(DC)], { glow: p.glowCol2 }); put(p.mid, [fb(DR)], { glow: p.glowCol }); }
      if (p.tones > 2) put(p.dark, [fb(front[0])], { glow: p.glowCol2 }); put(p.mid, [fb(front[1])], { glow: p.glowCol }); if (p.tones > 1) put(p.light, [fb(front[2])], { glow: p.glowCol });
      if (e >= 0) sp.forEach((z, i) => shine(z, d, li[i % 2], mi)); else if (d >= birth) hold.forEach((z, i) => shine({ ...z, born: 0 }, (t0 - z.born + N) % N, li[i % 2], mi));
      put(p.mid, [fb(mi)], { glow: p.glowCol }); put(p.sparkCol, [fb(li[0])], { glow: p.glowCol }); put(p.spark2, [fb(li[1])], { glow: p.spark2 }); return L; };
    return { n, draw, loop: [birth, b1] };
  }
});
}
