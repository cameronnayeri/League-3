'use strict';
/* Ike's R, the kill: their heart in his hand, after the heart rip in Jujutsu Kaisen 5 (sakugabooru 170703): a fat wet lump, not the sign for a heart. Two stubby vessels on top like fingers, heavy ink where the chambers
   meet, strands of muscle that all run from there to the tip, and a few small wet lights. 25 drawings a second, most of them stand for two:
     0 to 5    torn out: long and thin first, then it springs back, too wide
     6 to 19   it beats twice in his hand: pulls together hard and dark, swells slowly
     20 to 23  he squeezes: his fingers leave dents on both sides, and it wells up over and under them
     24 to 39  it bursts out of his fist, two jets of blood that fall apart
   The heart is about 100 units high in here, the game makes it smaller (ikerip in public/fx/ike-cel.js) */
{
const INK = '#1c0409', DEEP = '#5c0915', MID = '#a8142a', LIT = '#dc2b3a', WET = '#ffc2b4';
const HOLD = [[.5, 1.3], [.5, 1.3], [1.24, .8], [1.24, .8], [.92, 1.06], [.92, 1.06], [1, 1], [.84, 1.05], [.84, 1.05], [1.12, 1.02], [1.12, 1.02], [1.05, 1], [1.05, 1], [.84, 1.05], [.84, 1.05], [1.14, 1.03], [1.14, 1.03], [1.06, 1], [1.02, 1], [1, 1], [.8, 1.06], [.8, 1.06], [.6, 1.18], [.56, 1.24]];
const tight = d => d >= 20 ? [.35, .5, .9, 1][d - 20] : 0, pulled = d => [7, 8, 13, 14].includes(d) ? 1 : d >= 20 ? 1 : 0;
const tube = P => stroke(P), at = (f, sx, sy, lean) => { const c = Math.cos(lean), s = Math.sin(lean), k = Math.min(sx, sy); return (X, Y) => f((X * c + Y * s) / sx, (Y * c - X * s) / sy) * k; };
/* the lump itself. Its tip hangs to the right, the chamber on the left sits higher */
const lobeL = round(-15, 6, 27, { seed: 4, nicks: 0 }), lobeR = round(10, 0, 31, { seed: 9, nicks: 0, s: 1.02 }), low = stroke([[4, -12, 25], [15, -33, 13], [21, -46, 4]]);
const body = (x, y) => smin(smin(lobeL(x, y), lobeR(x, y), 7), low(x, y), 12);
/* its vessels, torn off at different heights */
const V = [tube([[-24, 22, 7], [-31, 36, 7.5], [-32, 47, 7]]), tube([[-5, 24, 11], [-6, 42, 11], [3, 54, 10.5], [14, 55, 9.5]]), tube([[16, 22, 9], [25, 37, 9.5], [36, 43, 8.5]])];
const ends = [[-32, 50, 7, 3], [20, 54, 3, 8], [41, 45, 4, 7.5]], hole = (x, y) => Math.min(...ends.map(([a, b, w, h]) => (Math.hypot((x - a) / w, (y - b) / h) - 1) * Math.min(w, h)));
const vessels = (x, y) => Math.min(V[0](x, y), V[1](x, y), V[2](x, y));
/* ink: the seam between the chambers, and the strands that leave it */
const seam = tube(bend(-1, 27, -10, 0, 14, -34, t => 3.6 * (1 - t) ** .8 + .4)), strands = [leaf(-7, 10, -31, -9, 2.3, { curl: .16, at: .2 }), leaf(-5, 2, -17, -21, 2.1, { curl: .1, at: .2 }), leaf(1, 14, 33, 8, 2.4, { curl: -.2, at: .2 }), leaf(0, 4, 30, -14, 2.3, { curl: -.14, at: .2 }), leaf(3, -8, 25, -29, 2, { curl: -.1, at: .2 })].map(stroke);
const ink = (x, y) => Math.min(seam(x, y), ...strands.map(f => f(x, y)));
/* light from the upper right: planes of brighter red, and the wet lights on them */
const lit = [round(17, 7, 17, { seed: 3, s: 1.15, rot: .3, nicks: 2, deep: .2 }), round(-18, 11, 11.5, { seed: 6, nicks: 2, deep: .2 }), stroke(leaf(13, -14, 21, -35, 5.5, { curl: -.1 })), tube([[-3, 34, 4.4], [1, 46, 4.6], [9, 51, 3]]), tube([[21, 30, 3.6], [30, 40, 3.2]]), tube([[-28, 32, 2.4], [-30, 42, 2.2]])], wet = [round(22, 12, 5.4, { seed: 5, s: 1.5, rot: -.7 }), round(-20, 16, 3.8, { seed: 2, s: 1.4, rot: .6 }), round(29, 1, 2.3, { seed: 7 }), tube([[0, 45, 2.6], [5, 49.5, 2.2]]), tube([[27, 38, 2], [30, 40.5, 1.6]])];
const dark = (x, y) => Math.max(body(x, y), -(Math.hypot(x - 15, y - 9) - 37)); // the side turned away from the light
/* drops that hang from it, get long and fall */
const drip = d => (x, y) => { let m = FAR; for (const [a, b, s] of [[16, -46, 0], [-14, -18, 5], [6, -40, 10]]) { const e = (d - 5 - s + 60) % 15, live = d - 5 - s >= 0; if (!live || d > 23) continue; const n = Math.min(e, 6), y1 = b - n * 2.6, f = e > 6 ? (e - 6) ** 1.8 * 1.6 : 0; if (e <= 7) m = Math.min(m, stroke([[a, b + 5, 3.4], [a, y1, 1.2 + n * .3], [a, y1 - 3, 2.6]])(x, y)); else m = Math.min(m, stroke([[a, y1 - f + 7, .6], [a, y1 - f, 3]])(x, y)); } return m; };
/* his fingers: three dents on one side, his thumb on the other, deeper with every drawing */
const dents = k => (x, y) => Math.min(...[[-50, 16], [-49, -3], [-40, -21], [54, -2]].map(([a, b], i) => Math.hypot((x - a - (i < 3 ? 1 : -1) * 11 * k) / (i < 3 ? 1.6 : 1.3), y - b) - (i < 3 ? 6.4 : 10) * (.5 + .5 * k)));
const whole = d => { const [sx, sy] = HOLD[d], k = tight(d), p = pulled(d), T = f => at(f, sx, sy, -.1), D = dents(k), cut = f => k ? (x, y) => Math.max(f(x, y), -D(x, y)) : f, shape = cut((x, y) => Math.min(body(x, y), vessels(x, y))), inside = (f, m = 1.6) => (x, y) => Math.max(f(x, y), shape(x, y) + m);
  return [{ col: INK, f: T((x, y) => shape(x, y) - 3.4) }, { col: INK, f: (x, y) => drip(d)(x, y) - 1.6 }, { col: MID, f: drip(d) }, { col: DEEP, f: T(inside(vessels, .4)) }, { col: MID, f: T(inside((x, y) => vessels(x - 2, y - 1) + 2.4, .4)) }, { col: INK, f: T((x, y) => Math.max(body(x, y) - 2.4, -(y - 30) * -1 - 200)) }, { col: p ? DEEP : MID, f: T(inside(body, .2)) }, { col: DEEP, f: T(inside(dark, .2)) },
    ...lit.map(f => ({ col: p ? MID : LIT, f: T(inside(f, 3)) })), { col: INK, f: T(inside(ink, 0)) }, { col: INK, f: T(inside(hole, -1)) }, ...wet.map(f => ({ col: WET, f: T(inside(f, 3)), glow: 0 }))]; };
/* the burst: up out of his fist, and down out of it */
let J; const jets = () => J ||= [[1.15, 74, 5], [2.5, 52, 8], [-1.2, 46, 3]].map(([a, size, seed]) => Studio.make('spurt', { ...GENS.spurt.presets.find(p => p.name === 'Big').set, angle: Math.round((a / Math.PI * 180 + 360) % 360), size, seed, dark: DEEP, mid: MID, light: '#ff7a78' }));
globalThis.ikeheart = d => { if (d < 24) return whole(d); const e = d - 24, L = []; for (const [i, j] of jets().entries()) { const n = Math.floor(e * 1.5) + (i ? 1 : 2); if (n >= 0 && n < j.n) L.push(...j.draw(n)); } return L; };
}
