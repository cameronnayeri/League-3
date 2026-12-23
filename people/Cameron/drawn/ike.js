'use strict';
/* Ike's own drawings for style 2: the soft cuts of his E and the smoke of his Q, by the rules of dust.js (lumps that are bitten away). See public/fx/ike-cel.js for when they play */
{
const RED = '#a8163a', STEEL = '#a3afcf', WHITE = '#f6f8ff';
/* One flowing cut, the family of his E attacks: a slim bow, fat behind its front, thin at its tail. White along the outer edge, steel inside it, crimson where the inner edge is torn.
   Nothing moves: the front draws it, then paint goes, from the tail and from the inner side, until slivers of both edges are left.
   u: 0 to 1 along it, v: units out from its middle line. x0, x1: where it starts and ends on the way, h: how much it bows, wide: how thick, front: how far it is drawn in each drawing, n: all drawings */
const made = new Map();
function sweep(d, key, { x0, x1, y = 0, h, wide, front, n, seed, fat = .7, bites = 5, a = 0 }) {
  if (d < 0 || d >= n) return [];
  if (!made.has(key)) { const g = dice(seed), teeth = (l0, l1) => { const T = []; for (let u = -.05; u < 1.1;) { const l = g(l0, l1), k = g() < .3 ? 1 : g(.15, .5); T.push([u, l, k]); u += l; } return u => { for (const [p, l, k] of T) if (u >= p && u < p + l) return k * ((u - p) / l) ** 1.7; return 0; }; };
    /* bites, one big, some medium, the rest small, long along the cut. Those near the tail open first */
    const B = Array.from({ length: bites }, (_, i) => { const u = [.62, .3, .82, .46, .16, .72, .38][i % 7] + g(-.04, .04), k = [1, .66, .5, .4, .34, .3, .26][i % 7]; return { u, k, v: g(-1.1, -.55), at: front.length - 2 + u * 2.6 + g(-.3, .5), s: g(2.4, 4.2), seed: g(1, 900), rot: g(-.06, .06) }; });
    made.set(key, { torn: teeth(.12, .36), torn2: teeth(.1, .34), light: teeth(.14, .4), B }); }
  const { torn, torn2, light, B } = made.get(key), c = x1 - x0, R = (c * c / 4 + h * h) / (2 * h), mx = (x0 + x1) / 2, my = y + h - R, half0 = Math.asin(Math.min(1, c / 2 / R)), long = 2 * half0 * R, W = wide / 2, full = front.length - 1, head = front[Math.min(full, d)], after = ramp(full - .5, n - 1, d);
  const half = u => { const t = u / head; if (t <= 0 || t >= 1) return 0; return W * (d < full ? .8 + .2 * d / full : 1) * (t < fat ? (t / fat) ** 1.25 : (1 - ((t - fat) / (1 - fat)) ** 2) ** .8); };
  const less = u => W * (.8 * after ** 1.7 * (1 - .4 * u) + .6 * after * (1 - u) ** 1.6), O = B.map(b => { const k = ramp(b.at, b.at + 6, d); return k > 0 ? round(b.u * long, b.v * W * .7, W * 1.25 * b.k ** .7 * mix(.3, 1.1, 1 - (1 - k) ** 1.6), { s: b.s, rot: b.rot, seed: b.seed, nicks: 2, deep: .12, uneven: .07 }) : 0; }).filter(Boolean);
  const C = Math.cos(a), S = Math.sin(a), spot = q => (X, Y) => { const x = X * C + Y * S - mx, y = Y * C - X * S - my, r = Math.hypot(x, y); return q((Math.atan2(x, y) + half0) / (2 * half0), r - R); };
  /* inner: how deep the paint goes in, 1 is all of it. rim: that much smaller all round. The outer edge is smooth, the inner one torn */
  const paint = (inner, T, deep, rim, from = 0) => (u, v) => { const w = half(u); if (w <= 0 || u < from) return Math.max(2, Math.hypot(Math.max(0, u <= 0 ? -u : u - head) * long, v) * .8); let f = Math.max(v - w * .55, -v + w * .55 - 2 * w * inner * (1 - T(u) * deep)); f = Math.max(f, w * .02 - w + Math.abs(v + w * .45) * .98); for (const o of O) { if (f > 6) break; f = Math.max(f, -o(u * long, v)); } return f + less(u) + rim; };
  const L = [{ col: RED, f: spot(paint(1, torn, .45, 0)) }]; if (after < .75) L.push({ col: STEEL, f: spot(paint(mix(.76, .5, after), torn2, .5, 2.2)) }); if (after < .6) L.push({ col: WHITE, f: spot(paint(mix(.46, .3, after), light, .6, 2.8, mix(.12, .75, after / .6) * head)) });
  return L; }

/* E: the draw and the dash are one cut, along his lane and as fast as he goes (5 drawings), and a thin one under it that comes after. far: how long the way is on the screen
   small: the same cut through somebody he passes */
globalThis.ikecut = (d, { f = 0, big, far = 300, way = 2 } = {}) => { const m = far / 300, h = way < 2 ? 74 : 46; /* aimed toward the camera he is in front of it, so it swings out wider beside him */
  if (big) return [...sweep(d - 3, 'low' + far, { x0: 96 * m, x1: 262 * m, y: -26, h: 14, wide: 11, front: [.5, 1], n: 8, seed: 8, bites: 3, a: f }), ...sweep(d, 'dash' + far + h, { x0: -22 * m, x1: 280 * m, y: -10, h, wide: 56, fat: .5, front: [.16, .4, .64, .85, 1], n: 16, seed: 5, bites: 7, a: f })];
  return sweep(d, 'hit', { x0: -96, x1: 104, y: -20, h: 38, wide: 44, fat: .6, front: [.4, .85, 1], n: 10, seed: 9, bites: 5, a: f }); };

/* Q, he turns invisible: three bursts out of the same spot, one after another: the biggest leans to one side, a middle one closes over him, a small one runs off low to the other. Never two alike. They hang low and are bitten from below. y = 0 is the street */
const TONES = { a: ['#6b5f86', '#443a56'], b: ['#544a6b', '#342c44'], c: ['#8478a3', '#544a6b'] };
globalThis.ikesmoke = d => { const L = []; for (const [from, f, k, x, seed, t] of [[2, [-1, .5], .4, -10, 12, 'b'], [0, [.5, .86], .62, -34, 3, 'a'], [1, [-.42, 1], .5, 22, 21, 'c']]) { const e = d - from; if (e < 0) continue; const i = e < 4 ? e : 4 + (e - 4) * .68; if (i >= 12) continue; for (const [n, l] of burst(i, { f, seed }).entries()) L.push({ col: TONES[t][n ? 0 : 1], f: (X, Y) => l.f((X - x) / k, Y / k) * k }); } return L; };
}
