'use strict';
/* Boulder's dust, for style 2 (public/fx/boulder-cel.js). The stone itself is no drawing: it is worked out in the room in public/fx/stone.js, so it blocks, rolls and breaks exactly where the rules say.
   After Cameron's yes clips of rocks: dust leaves in points, is a pile of round lumps two drawings later, stays longer than the stone that made it, and is always lighter than the stone.
   Every lump has a spot on the street (X right, Y away) and a height, and the camera looks down on it, so one set of rules is right in all eight directions.
   The pile is lit as one body: its low side is dark, and a lump only adds a crease where it covers another. It ends by a few round bites of very different sizes that walk in from outside.
     bolheap    a heap the rolling boulder leaves on the street. small and big are two different ones
     bolburst   dust thrown one way: he tears the boulder out, it bounces, it runs into somebody
     bolball    all round: a boulder falls apart (small), or explodes (big). It reaches 100 units */
const Bol = (() => {
const DEEP = '#a9835a', LIT = '#e8d0a2', TOP = '#fff4d8', FLAT = .829, UP = .56, LX = -.62, LY = .78;
const at = (X, Y, h) => [X, Y * FLAT + h * UP];
/* L: lumps { X, Y, h, r, seed }. S: streaks, pointed pieces that are there before the lumps [x0, y0, x1, y1, w]. B: bites [x, y, r, seed] */
function pile(L, S, B, { low = 0, top = 100, bright = 1 } = {}) {
  const P = L.map(l => { const [x, y] = at(l.X, l.Y, l.h); return { ...l, x, y, f: round(x, y, l.r, { s: l.s || 1.06, seed: l.seed, nicks: 2, deep: .07, uneven: .05 }) }; }).sort((a, b) => b.Y - a.Y || b.h - a.h); // far ones first
  const T = S.map(([x0, y0, x1, y1, w, c = 0]) => line(leaf(x0, y0, x1, y1, w, { at: .3, foot: .8, curl: c }))), H = B.map(([x, y, r, seed]) => round(x, y, r, { seed, nicks: 2, deep: .09, uneven: .07 }));
  const eat = (v, x, y) => { if (v < 26) for (const b of H) v = Math.max(v, -b(x, y)); return v; };
  const mass = (x, y) => { let v = FAR; for (const l of P) if (Math.abs(x - l.x) < l.r + 40 && Math.abs(y - l.y) < l.r + 40) v = smin(v, l.f(x, y), 5); else v = Math.min(v, Math.hypot(x - l.x, y - l.y) - l.r * 1.12); return v; };
  const spikes = (x, y) => { let v = FAR; for (const t of T) v = Math.min(v, t(x, y)); return v; };
  const solid = (x, y) => eat(Math.min(mass(x, y), spikes(x, y)), x, y);
  /* light and shadow: every lump has a round shadow on its low right side, wide on the low lumps and thin on the high ones, so the pile reads as one body. The one in front counts */
  P.forEach((l, i) => { const k = clamp((l.y - low) / Math.max(20, top - low)), o = l.r * mix(.62, .16, k), c = l.r * mix(.92, 1.0, k); l.lit = round(l.x + LX * o, l.y + LY * o, c, { s: 1.04, seed: l.seed + 7, nicks: 2, deep: .08, uneven: .06 }); l.hot = k > .4 && l.r > 24 && round(l.x + LX * l.r * .7, l.y + LY * l.r * .7, l.r * .5, { s: 1.7, rot: .67, seed: l.seed + 9, nicks: 1, deep: .1, uneven: .07 }); });
  const front = (x, y) => { for (let i = P.length - 1; i >= 0; i--) if (P[i].f(x, y) < 0) return P[i]; return null; };
  const tone = hot => (x, y) => { const v = solid(x, y); if (v > 6) return v; const l = front(x, y); return Math.max(v, l ? (hot ? (l.hot ? Math.min(9, l.hot(x, y)) : 9) : Math.min(9, l.lit(x, y))) : hot ? 9 : v); };
  return [{ col: DEEP, f: solid }, { col: LIT, f: tone(0) }, ...(bright ? [{ col: TOP, f: tone(1) }] : [])];
}
/* how large a lump is n drawings after it came: there at once, and it barely grows after that */
const grown = n => n < 0 ? 0 : [.55, .88, 1][n] ?? 1 + .1 * (1 - .8 ** (n - 2));
/* bites that swallow a pile round (x, y) of half size R in the drawings from a to b. One big one, one or two middle ones, small ones that open the edge. way: the side the big one comes from */
function bites(g, { x, y, R, H = R, a, b, way, small = 3 }) {
  const list = [[way, 1.02, 0, 1.25], [way + g(1.9, 2.5), .78, .18, 1.05], [way - g(1.7, 2.3), .62, .3, .95], ...Array.from({ length: small }, (_, i) => [way + g(0, TAU), g(.16, .3), g(.05, .4), .5])].map(([z, r, wait, deep]) => ({ z, r, wait, deep, seed: g(1, 900) }));
  return d => list.map(q => { const k = ramp(a + (b - a) * q.wait, b + (q.r < .5 ? 0 : .6), d); if (k <= 0) return null; const e = 1 - (1 - k) ** 1.5, far = mix(1.28 + q.r * .5, 1.05 - q.deep, e), r = R * q.r * mix(.45, q.r > .5 ? 1.22 : 1.6, e); return [x + Math.cos(q.z) * R * far, y + Math.sin(q.z) * H * far, r, q.seed]; }).filter(Boolean);
}

/* a heap left behind on the street: a big lump, a middle one leaning on it, small ones at the foot. Low, wide, and slow to go */
const heaps = [3, 11].map((seed, big) => { const g = dice(seed), k = big ? 1 : .74, m = big ? 1 : -1;
  const L = [[0, 0, 30, 40, 0], [m * 44, 6, 19, 27, .4], [-m * 38, -8, 15, 23, .6], [m * 17, -20, 11, 20, 1], [-m * 62, 2, 7, 12, 1.4], [m * 70, -8, 6, 10, 1.6], [-m * 14, 14, 52, 22, 1]].map(([X, Y, h, r, t]) => ({ X: X * k, Y: Y * k, h: h * k, r: r * k * g(.94, 1.06), t, seed: g(1, 900) }));
  return { k, m, L, eat: bites(g, { x: 0, y: 14 * k, R: 74 * k, H: 48 * k, a: 5, b: 15, way: big ? -.5 : Math.PI + .6 }) }; });
function heap(d, { big }) { const q = heaps[big ? 1 : 0], k = q.k, m = q.m;
  const S = d < 2 ? [[0, 0, -m * 74 * k, 30 * k, 15 * k], [0, 0, m * 46 * k, 54 * k, 17 * k], [0, 0, m * 88 * k, 14 * k, 10 * k]].map(s => [s[0], s[1], s[2] * [.7, 1][d], s[3] * [.7, 1][d], s[4]]) : [];
  const L = q.L.map(l => ({ ...l, n: grown(Math.floor(d - l.t)), h: l.h * (d < 2 ? .6 : 1 + .02 * d) })).filter(l => l.n).map(l => ({ ...l, r: l.r * l.n }));
  return pile(L, S, q.eat(d), { low: -22 * k, top: 62 * k }); }

/* thrown one way over the street: points race ahead first, then lumps roll out behind them, the biggest near the end, and are eaten from where they came */
const throws = (() => { const g = dice(23); return { S: [[0, 1, 15], [.42, .72, 12], [-.5, .6, 9], [.95, .4, 7], [-.16, .8, 7]].map(([a, l, w]) => ({ a: a + g(-.05, .05), l, w })),
  L: [[104, -8, 27, 36, 1], [66, 36, 21, 27, 1], [58, -34, 15, 23, 1.4], [128, 26, 12, 17, 2], [30, 6, 17, 20, 0], [92, -46, 6, 12, 2.2], [146, -14, 6, 10, 2.4], [84, 8, 52, 21, 2]].map(([a, b, h, r, t]) => ({ a, b, h, r: r * g(.95, 1.05), t, seed: g(1, 900) })), seed: g(1, 99) }; })();
function burst(d, { way }) { const z = (way - 2) * Math.PI / 4, c = Math.cos(z), s = Math.sin(z), out = [.62, .9, 1, 1.04, 1.07, 1.09][d] ?? 1.1, go = (a, b) => [a * c - b * s, a * s + b * c], S = [];
  if (d < 4) for (const q of throws.S) { const l = 168 * q.l * [.62, .95, 1, 1][d], a0 = [0, 0, .35, .68][d], v = z + q.a, X = Math.cos(v) * l, Y = Math.sin(v) * l, h = 26 * q.l; const [x0, y0] = at(X * a0, Y * a0, h * a0 + 4), [x1, y1] = at(X, Y, h); S.push([x0, y0, x1, y1, q.w * [1, 1, .7, .4][d], q.a * .1]); }
  const L = throws.L.map(l => { const n = grown(Math.floor(d - l.t)), [X, Y] = go(l.a * out, l.b * out); return { ...l, X, Y, n, h: l.h * (d < 2 ? .7 : 1 + .03 * d), r: l.r * n }; }).filter(l => l.n);
  const [mx, my] = at(...go(80, 0), 18), g = dice(throws.seed + way), Y = L.length ? L.map(l => at(l.X, l.Y, l.h)[1]) : [0];
  return pile(L, S, bites(g, { x: mx, y: my, R: 96, H: mix(96, 74, Math.abs(c)), a: 3.5, b: 13, way: Math.atan2(s * FLAT, c) + Math.PI, small: 4 })(d), { low: Math.min(...Y) - 24, top: Math.max(...Y) + 26 }); }

/* all round, 100 units far on the street. One lopsided ball of dust with points shot out of it, then big bites walk in from two sides and leave two unlike banks.
   lumps: [X, Y, h, r, comes at]. points: [angle, length, height, width]. bites: [from angle, size, starts, how deep] */
const balls = [
  { L: [[-20, 16, 40, 44, 0], [34, 4, 28, 36, .4], [68, -18, 16, 28, .8], [-64, -14, 18, 30, .6], [-28, -52, 13, 27, 1], [26, -60, 9, 18, 1.4], [70, 40, 18, 25, 1.2], [-74, 34, 14, 21, 1.5], [12, 66, 20, 26, 1], [4, 26, 76, 26, 1.3], [-88, 8, 6, 11, 2], [92, 10, 6, 9, 2.2], [52, -58, 5, 10, 2]],
    S: [[.35, 104, 34, 12], [2.5, 98, 52, 15], [4.3, 92, 8, 9], [5.6, 100, 10, 7], [1.3, 84, 62, 8], [3.4, 100, 10, 6]], from: 3, to: 14,
    B: [[-1.9, .78, 0, 1.05], [.5, .62, .22, 1], [2.6, .5, .38, .95], [4.0, .3, .5, .7], [-.4, .24, .1, .55], [1.5, .2, .3, .5], [3.3, .16, .16, .4]] },
  { L: [[-26, 12, 46, 50, 0], [36, 0, 34, 42, .3], [74, -10, 18, 27, 1], [-68, -20, 18, 32, .7], [-34, -58, 14, 30, .9], [18, -72, 11, 25, 1.2], [58, -52, 9, 17, 1.7], [72, 42, 20, 27, 1.2], [-78, 26, 18, 24, 1.3], [-36, 68, 22, 28, 1.1], [24, 74, 20, 22, 1.4], [0, 18, 96, 32, 1.4], [-50, 26, 74, 23, 1.9], [44, 26, 72, 20, 2.1], [-93, -2, 6, 9, 2.4], [90, 16, 7, 12, 2.2], [-70, -56, 5, 11, 2.2]],
    S: [[.2, 106, 40, 14], [.75, 92, 66, 8], [1.45, 88, 92, 12], [2.35, 104, 60, 17], [2.95, 100, 22, 7], [3.7, 104, 8, 10], [4.55, 104, 6, 15], [5.2, 98, 6, 6], [5.75, 106, 10, 11]], from: 5, to: 20,
    B: [[-1.2, .84, 0, 1.1], [2.9, .64, .24, 1.05], [.95, .56, .36, 1], [4.4, .34, .5, .8], [.1, .22, .08, .5], [2.1, .18, .2, .45], [5.6, .15, .3, .4], [3.6, .13, .1, .35]] }].map((q, big) => { const g = dice(9 + big); return { ...q, L: q.L.map(([X, Y, h, r, t]) => ({ X, Y, h, r, t, seed: g(1, 900) })), B: q.B.map(v => [...v, g(1, 900)]) }; });
function ball(d, { big }) { const q = balls[big ? 1 : 0], { from: a, to: b } = q, S = [];
  if (d < 5) for (const [z, l, h, w] of q.S) { const k = [.72, 1, 1, 1, 1][d], a0 = [0, .15, .45, .68, .84][d], X = Math.cos(z) * l * k, Y = Math.sin(z) * l * k, [x0, y0] = at(X * a0, Y * a0, h * a0), [x1, y1] = at(X, Y, h * k); S.push([x0, y0, x1, y1, w * [1.5, 1.2, .8, .5, .3][d]]); }
  const L = q.L.map(l => { const n = grown(Math.floor(d - l.t)), o = [.6, .86, .97, 1][d] ?? 1; return { ...l, X: l.X * o, Y: l.Y * o, n, h: l.h * (d < 2 ? .7 : 1 + .012 * d), r: l.r * n }; }).filter(l => l.n);
  const B = q.B.map(([z, r, wait, deep, seed]) => { const k = ramp(a + (b - a) * wait, b + 1, d); if (k <= 0) return null; const e = 1 - (1 - k) ** 1.5, far = mix(1.2 + r * .75, 1.15 - deep, e); return [Math.cos(z) * 104 * far, Math.sin(z) * 90 * far + 16, 104 * r * mix(.5, r > .45 ? 1.3 : 1.7, e), seed]; }).filter(Boolean);
  return pile(L, S, B, { low: -70, top: big ? 100 : 82 }); }
return { heap, burst, ball };
})();
const bolheap = Bol.heap, bolburst = Bol.burst, bolball = Bol.ball;
