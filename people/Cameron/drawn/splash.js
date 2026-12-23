'use strict';
/* Water splash for the style test page. The drawing itself is the generator of the particle studio, whole and unchanged, from "A water splash" on.
   Above it only the tools it needs that fld.js does not have, below it the two settings the game shows */
const splash = (() => {
const boxed = (f, P) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), r = Math.max(0, ...P.map(p => p[2] || 0)) + 1, a = Math.min(...X) - r, b = Math.max(...X) + r, c = Math.min(...Y) - r, e = Math.max(...Y) + r; return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 14 ? m : f(x, y); }; };
const line = P => boxed(stroke(P), P);
const ink = P => { const L = []; P.forEach(([x, y, b = 0], i) => { const [X, Y] = P[(i + 1) % P.length]; if (!b) return L.push([x, y]); const cx = (x + X) / 2 - (Y - y) * b * 2, cy = (y + Y) / 2 + (X - x) * b * 2; for (let j = 0; j < 7; j++) { const t = j / 7, q = 1 - t; L.push([q * q * x + 2 * q * t * cx + t * t * X, q * q * y + 2 * q * t * cy + t * t * Y]); } }); return boxed(poly(L), L); };
const soft = (P, n = 6) => { const L = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++) { const t = j / n, g = (m, k) => P[clamp(m, 0, P.length - 1)][k]; L.push([0, 1, 2].map(k => { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), e = g(i + 2, k); return k === 2 ? mix(b, c, t) : .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3); })); } return L; };
const any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };
const melt = (L, k) => (x, y) => { let m = FAR; for (const f of L) m = smin(m, f(x, y), k); return m; };
const sizes = (n, even, g) => Array.from({ length: n }, (_, i) => mix(i === 0 ? 1 : i <= Math.ceil(n * .35) ? g(.5, .7) : g(.2, .38), .72, even));
let G; const Studio = { add: g => { G = g; } };
/* A water splash, after Cameron's water GIF and the splashes at the feet of Sarkisov's GIF 23.
   One pointed bit, then petals and a column shoot up together, full by the 4th drawing. After that paint is only taken away.
   Petals are a real cup seen from above: they start as points, fill up into round heads, lean out and sink flat.
   The column is a sheet of a few spikes side by side. They drift apart, tall holes open where it gets thin, and a bent strand that was
   hidden in it from the start is what stays. Water knows gravity: y = 0 is the street, the push only leans it.
   On the side it is thrown to it is round and heavy, behind it stays thin and pointed. Big = more parts, one after another */
{
const at = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return mix(x, y, ramp(a, b, v)); };
/* time s: 0 the first bit, 3 full, 3 to 12 the way down. How high, how wide, how round and so on, read off the reference */
const TALL = [[0, .05], [1, .36], [2, .8], [3, 1], [6.6, 1], [7.8, .93], [8.6, .8], [9.6, .62], [12, .5]];
const WIDE = [[0, .3], [1, .5], [2, .72], [3, .84], [6, 1.12], [9, 1.3], [12, 1.32]];
const CUP = [[0, .2], [1, .8], [2, .96], [3, 1], [4, 1], [5.5, .92], [7, .6], [8, .3], [9.2, .12], [12, .06]];
const OPEN = [[0, .2], [1, .62], [2, .84], [3, .95], [5, 1.05], [8, 1.2], [12, 1.25]];
const FULL = [[0, 0], [1, 0], [2, .25], [3, .6], [4.2, 1], [12, 1]];
const EDGE = [[0, 0], [6.4, 0], [8, 1.2], [9.4, 3.4], [10.5, 9], [12, 22]];
const RIP = [[.5, .3], [1, 1], [2, .72], [3, .42], [4, .25], [6, .12], [8, -.04]];

const g0 = v => (v % 1 - .5) * .5;
/* one crown of petals. wings: high left and right, low in front and behind */
function crown(p, g, { n, R0, R1, H, from, k, push, round: fat, wings }) {
  const S = sizes(n, p.petalMix / 100, g), turn0 = g(0, TAU), L = [];
  /* the biggest petal lies where the water is thrown to, the others go round, never evenly */
  const order = S.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(g(0, i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const way = push.l > .05 ? push.a : -Math.PI / 2 + g(-.9, .9); while (order[0] !== 0) order.push(order.shift());
  for (let i = 0; i < n; i++) { const s = S[order[i]], th = way + (i + (i ? g(-.18, .18) : 0)) * TAU / n, front = Math.cos(th - way) * push.l;
    L.push({ th, wd: Math.PI / n * mix(1.06, 1.26, s) * g(.96, 1.08), h: mix(.52, 1, s) * (1 + front * .45) * g(.92, 1.08), sk: g(-.38, .38), front, seed: g(1, 900), nk: [g(-.75, -.2), g(.15, .75), g(.05, .1), g(.03, .08)], late: (i === 0 || s > .8 ? g(-.7, 0) : g(.1, 1.5)) }); L[i].h *= mix(wings ? Math.sin(th) > 0 ? .4 : .24 : Math.sin(th) > 0 ? .62 : .85, 1.08, Math.abs(Math.cos(th)) ** 1.3); }
  const B = sizes(p.petalBites, p.biteMix / 100, g).map((s, i) => ({ i: i % n, u: g(-.8, .8), v: g(.95, 1.15), r: (R0 * .35 + H * .4) * s ** .8 * p.biteSize / 100, at: p.biteStart + 1.2 + g(0, 2.6), seed: g(1, 900) }));
  return s0 => {
    const s = s0 - from; if (s < 0 || s > 10.6) return null;
    const cupOf = q => at(CUP, s + q.late * ramp(3, 6, s)), open = at(OPEN, s), full = at(FULL, s);
    const spot = (q, th, v, h) => { const R = R0 * mix(.7, 1, Math.min(1, s / 3)) + (R1 - R0) * open * v; return [Math.cos(th) * R + push.x * h * .35, Math.sin(th) * R * p.flat / 100 + h]; };
    const shape = (q, low, inset) => { const f = clamp(full + q.front * .3 - (q.front < -.2 ? .35 : 0), 0, 1) * fat, P = [], N = 28, e = mix(1.05, 3.2, f), z = mix(1.15, .62, f), sink = cupOf(q);
      for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, k0 = q.sk * (1 - .6 * f), t = u < k0 ? (u - k0) / (1 + k0) : (u - k0) / (1 - k0); let v = Math.max(0, 1 - Math.abs(t) ** e) ** z; const [a, b, x, y] = q.nk; for (const [c, w] of [[a, x], [b, y]]) if (u > c && u < c + .3) v += w * p.nicks / 50 * ((u - c) / .3) ** 1.6 * Math.min(1, s / 2); v *= low; P.push(spot(q, q.th + u * q.wd * inset * (1 + .22 * f * v), v, H * q.h * sink * v)); }
      for (let i = N; i >= 0; i -= 4) P.push(spot(q, q.th + (i / N * 2 - 1) * q.wd * inset * .92, 0, 0));
      return boxed(poly(P), P); };
    const cuts = B.map(b => { const o = ramp(b.at - .6, b.at + 3.6, s); if (!o) return 0; const q = L[b.i], c = spot(q, q.th + b.u * q.wd, b.v, H * q.h * cupOf(q) * b.v); return slot(c[0], c[1], b.r * mix(.18, 1, 1 - (1 - o) ** 1.6), { s: mix(1.1, 2, ramp(4, 8, s)), rot: g0(b.seed), seed: b.seed, nicks: 2, deep: .12, uneven: .1 }); }).filter(Boolean);
    const bitten = f => (x, y) => { let v = f(x, y); if (v < 8) { let c = FAR; for (const b of cuts) c = smin(c, b(x, y), 7); v = Math.max(v, -c); } return v; }, thinned = low => q => { const e = at(EDGE, s + .5 + q.late) * k, f = low ? shape(q, .6, .86) : shape(q, 1, 1); return e ? (x, y) => f(x, y) + e : f; };
    const side = back => L.filter(q => (Math.sin(q.th) > .15) === back).sort((a, b) => Math.sin(b.th) - Math.sin(a.th));
    const part = back => { const Q = side(back); if (!Q.length) return null; return { body: bitten(any(Q.map(thinned(0)))), dark: back ? null : bitten(any(Q.map(thinned(1)))) }; };
    return { back: part(true), front: part(false) };
  };
}

const spike = P => { const f = stroke(P); let a = FAR, b = -FAR, e = -FAR; for (const [x, y, r] of P) { a = Math.min(a, x - r); b = Math.max(b, x + r); e = Math.max(e, y + r); } return Object.assign((x, y) => { const m = Math.max(a - x, x - b, y - e, -y - 60); return m > 14 ? m : f(x, y); }, { a, b }); };
/* a tall hole with a crisp edge all round, however far it is stretched */
const slot = (x, y, r, o) => { const f = round(x, y, r, o), c = Math.cos(o.rot), q = Math.sin(o.rot), s = o.s; return (X, Y) => { const v = f(X, Y); if (v > r * .7) return v; const u = ((X - x) * c + (Y - y) * q) / s, w = -(X - x) * q + (Y - y) * c, l = Math.hypot(u, w) || 1; return v / Math.max(.3, Math.hypot(u / s, w) / l); }; };
/* the column: spikes side by side, holes, and the strand that stays */
function column(p, g, { H, W, from, push }) {
  const n = p.spikes, S = sizes(n, 0, g), first = g() < .5 ? -1 : 1, L = S.map((q, i) => { const side = i ? first * (i % 2 ? 1 : -1) : 0, far = Math.ceil(i / 2) / Math.max(1, Math.ceil((n - 1) / 2)); return { x: side * W * mix(.46, .86, far) * g(.9, 1.1) + (i ? 0 : g(-.08, .08) * W), h: i ? H * mix(.74, .4, far) * g(.84, 1.12) : H, w: W * (i ? g(.42, .56) : .76), c: g(-.05, .05) - side * .03, late: g(-.6, .6), drop: i ? g(-.3, .7) : 0 }; });
  const z = g() < .5 ? -1 : 1, bend0 = g(.34, .52), top = g(.44, .56);
  const holes = sizes(p.bites, p.biteMix / 100, g).map((s, i) => ({ x: (i % 2 ? -z : z) * W * g(.34, .6) * (i > 2 ? g(.3, 1.2) : 1), y: H * (i === 0 ? g(.3, .38) : i === 1 ? g(.2, .28) : g(.07, .5)), r: W * .56 * s ** .75 * p.biteSize / 100, at: p.biteStart + (i === 0 ? 0 : g(.3, 2.8)), tall: g(1.5, 2.3) * p.holeTall / 200, rot: Math.PI / 2 + g(-.15, .15), seed: g(1, 900) }));
  return s0 => {
    const s = s0 - from; if (s < .4 || s > 12) return null;
    const tall = at(TALL, s), wide = at(WIDE, s), less = at(EDGE, s), hair = mix(.9, 1.3, ramp(3.5, 8, s)), lean = push.x * .55;
    const F = L.map(q => { const h = q.h * (q === L[0] ? tall : Math.min(1.02, at(TALL, s - .15 - q.drop * .6)) * mix(1, .92, ramp(5, 9, s))), P = along(11, t => { const y = h * t, foot = Math.min(1, y / (W * 1.5)) ** .8; return [q.x * wide * mix(.5, 1, foot) * (1 + .25 * ramp(4, 9, s) * t) + lean * y * (t * .4 + .6) + q.c * h * t * t, y, Math.max(.35, q.w * wide * mix(.74, 1, foot) * (1 - t ** mix(2.3, 1.5, ramp(3.5, 8.5, s))) ** hair)]; }); return spike(P); });
    const O = holes.map(b => { const o = ramp(b.at - .5, b.at + 5.2, s); if (!o) return 0; const y = b.y * mix(1, .84, ramp(6, 10, s)); return slot(b.x * wide + lean * y * .8, y, b.r * (.16 + 1.25 * o ** 1.5), { s: b.tall, rot: b.rot, seed: b.seed, nicks: 2, deep: .12, uneven: .07 }); }).filter(Boolean);
    /* the strand: an S, fat at its bent head. It thins until only the head is left */
    const th = ramp(8.6, 11.6, s), q = 1 - th, hh = H * top * mix(1, .8, ramp(8.5, 11.5, s)), m = v => v * q - th * W * .1, K = soft([[W * .12 * z, -4, m(W * .24)], [W * .2 * z + lean * hh * .3, hh * .26, m(W * .1)], [W * .04 * z + lean * hh * .6, hh * .55, m(W * .13)], [-W * .12 * z + lean * hh * .8, hh * .76, m(W * .27) + th * W * .1], [-W * .02 * z + lean * hh * .9, hh * .96, m(W * .13)], [W * .1 * z + lean * hh, hh * 1.2, m(0)]], 6), J = bend(-W * .12 * z + lean * hh * .8, hh * .74, -W * .42 * z + lean * hh * .8, hh * .72, -W * .56 * z + lean * hh * .85, hh * .88, t => m(W * .16 * (1 - t))), keep = melt([limb(K), limb(J)], W * .12);
    const X0 = Math.min(...F.map(f => f.a)), X1 = Math.max(...F.map(f => f.b)); return (x, y) => { const m = Math.max(X0 - x, x - X1); if (m > 12) return m; let v = FAR; for (const f of F) v = smin(v, f(x, y), W * .16); if (v < 10) { let c = FAR; for (const b of O) c = smin(c, b(x, y), W * .1); v = Math.max(v, -c); } v += less; if (s > 7) v = smin(v, keep(x, y), 5); return v; };
  };
}
const limb = P => { const f = stroke(P); let a = FAR, b = -FAR, c = FAR, e = -FAR; for (const [x, y, r] of P) { const q = Math.max(0, r); a = Math.min(a, x - q); b = Math.max(b, x + q); c = Math.min(c, y - q); e = Math.max(e, y + q); } return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 30 ? m : f(x, y); }; };

Studio.add({
  key: 'splash', name: 'Water splash', view: [-230, -100, 230, 330], feet: 0, noGlow: 1, common: { angle: 90 },
  params: [
    { id: 'lean', group: 'Force', name: 'Leans with the push', min: 0, max: 100, step: 5, def: 70, unit: '%', help: 'Straight up needs no lean. Turn the direction to see it', main: 1 },
    { id: 'height', group: 'Force', name: 'Height of the column', min: 0, max: 320, step: 5, def: 130, unit: ' units', main: 1, rnd: [80, 280] },
    { id: 'petals', group: 'Shape', name: 'Petals', min: 0, max: 9, step: 1, def: 4, main: 1, rnd: [3, 6] },
    { id: 'petalHigh', group: 'Shape', name: 'Height of the petals', min: 10, max: 140, step: 2, def: 56, unit: ' units', rnd: [40, 90] },
    { id: 'foot', group: 'Shape', name: 'Width at the street', min: 10, max: 100, step: 2, def: 34, unit: ' units', rnd: [28, 54] },
    { id: 'spread', group: 'Shape', name: 'Width at the top', min: 20, max: 200, step: 2, def: 74, unit: ' units', main: 1, rnd: [60, 120] },
    { id: 'petalMix', group: 'Shape', name: 'Petals all the same size', min: 0, max: 100, step: 5, def: 25, unit: '%', rnd: [0, 50] },
    { id: 'roundness', group: 'Shape', name: 'Round heads', min: 0, max: 100, step: 5, def: 100, unit: '%', main: 1, help: '0 keeps every petal pointed', rnd: [50, 100] },
    { id: 'nicks', group: 'Shape', name: 'Torn edges', min: 0, max: 100, step: 5, def: 50, unit: '%' },
    { id: 'spikes', group: 'Column', name: 'Spikes in the column', min: 1, max: 7, step: 1, def: 3, rnd: [3, 5] },
    { id: 'thick', group: 'Column', name: 'Thickness of the column', min: 8, max: 80, step: 1, def: 27, unit: ' units', rnd: [22, 50] },
    { id: 'bites', group: 'Bites', name: 'Holes in the column', min: 0, max: 12, step: 1, def: 4, main: 1, rnd: [3, 8] },
    { id: 'petalBites', group: 'Bites', name: 'Bites in the petals', min: 0, max: 14, step: 1, def: 4, rnd: [2, 8] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the holes', min: 20, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'biteMix', group: 'Bites', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 is one big one, some medium, the rest small', rnd: [0, 30] },
    { id: 'holeTall', group: 'Bites', name: 'How tall the holes are', min: 100, max: 400, step: 10, def: 200, unit: '%', rnd: [150, 280] },
    { id: 'biteStart', group: 'Bites', name: 'First hole opens', min: 2, max: 8, step: .5, def: 3.5, help: '3 is when it is full, 12 is the very end', rnd: [3, 5] },
    { id: 'wave', group: 'Parts', name: 'Second, wider crown', on: 1, def: 0 },
    { id: 'wavePetals', group: 'Parts', name: 'Petals of the second crown', min: 3, max: 14, step: 1, def: 7, rnd: [6, 10] },
    { id: 'waveWide', group: 'Parts', name: 'Width of the second crown', min: 60, max: 260, step: 5, def: 140, unit: ' units', rnd: [120, 180] },
    { id: 'waveHigh', group: 'Parts', name: 'Height of the second crown', min: 10, max: 140, step: 2, def: 88, unit: ' units', rnd: [56, 100] },
    { id: 'waveLate', group: 'Parts', name: 'Second crown comes later', min: 0, max: 5, step: .5, def: 2, unit: ' drawings', rnd: [1, 3] },
    { id: 'lumps', group: 'Parts', name: 'Thrown lumps', min: 0, max: 14, step: 1, def: 0, main: 1, rnd: [0, 8] },
    { id: 'lumpSize', group: 'Parts', name: 'Size of the lumps', min: 3, max: 30, step: 1, def: 13, unit: ' units', rnd: [9, 18] },
    { id: 'rings', group: 'Parts', name: 'Rings on the street', min: 0, max: 5, step: 1, def: 1, main: 1, rnd: [1, 3] },
    { id: 'ringSize', group: 'Parts', name: 'Size of the rings', min: 40, max: 300, step: 5, def: 90, unit: ' units', rnd: [80, 200] },
    { id: 'ringWide', group: 'Parts', name: 'Thickness of the rings', min: 2, max: 30, step: 1, def: 17, unit: ' units', rnd: [10, 24] },
    { id: 'scraps', group: 'Parts', name: 'Scraps at the end', min: 0, max: 14, step: 1, def: 3, rnd: [2, 8] },
    { id: 'flat', group: 'Shape', name: 'Seen from above', min: 10, max: 80, step: 2, def: 40, unit: '%', help: 'Low looks from the side, high from above', rnd: [32, 56] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 36, step: 1, def: 13, main: 1, rnd: [11, 26] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#8fd6f2' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#4f97da' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#2f689f' },
    { id: 'ringCol', group: 'Tones and color', name: 'Rings', color: 1, def: '#bfe0ff' }
  ],
  presets: [
    { name: 'Small', set: {} },
    { name: 'Big', set: { height: 270, thick: 46, spikes: 5, petals: 5, petalHigh: 92, foot: 54, spread: 112, bites: 7, petalBites: 6, wave: 1, lumps: 6, rings: 3, ringSize: 205, ringWide: 24, scraps: 7, grow: 4, n: 26 } }
  ],
  make(p, g) {
    const l = Math.abs(p.f[0]) * p.lean / 100, flatY = p.f[1] > .5 ? 0 : p.f[1], pl = Math.hypot(p.f[0], flatY) * p.lean / 100, push = { x: p.f[0] * p.lean / 100, l: pl, a: Math.atan2(flatY, p.f[0]) }, last = p.n - 1, grow = Math.min(p.grow, last - 2);
    const stage = d => d <= grow ? d * 3 / grow : 3 + (d - grow) * 8.7 / (last - grow), late = p.wave ? p.waveLate * 3 / grow * .7 : 0;
    const A = p.petals ? crown(p, g, { n: p.petals, R0: p.foot, R1: p.spread, H: p.petalHigh, from: 0, k: 1, push, round: p.roundness / 100 }) : () => null;
    const B = p.wave ? crown(p, g, { n: p.wavePetals, R0: p.waveWide * .7, R1: p.waveWide, H: p.waveHigh, from: late, k: 1, wings: 1, push, round: p.roundness / 100 }) : () => null;
    const C = p.height >= 20 ? column(p, g, { H: p.height, W: p.thick, from: 0, push }) : () => null;
    const rings = Array.from({ length: p.rings }, (_, i) => { const n = 3, S = sizes(n, .1, g); let a = g(0, TAU); const J = S.map(s => { const w = s / S.reduce((x, y) => x + y) * TAU, o = { a: a + w / 2, w: w * g(.86, 1.02), p: g(.25, .75) }; a += w; return o; }); return { R: p.ringSize * mix(1, .52, p.rings > 1 ? i / (p.rings - 1) : 0) * g(.96, 1.04), J, at: i * .45, w: p.ringWide * mix(1, .6, i / Math.max(1, p.rings)) }; });
    /* lumps: round in front, pointed behind, thrown from the rim. They go far in two drawings, then hang and thin from behind */
    const T = sizes(p.lumps, .1, g).map((s, i) => { const side = i % 2 ? 1 : -1, a = clamp(Math.PI / 2 - side * g(.28, .95) - push.x * .85, .42, Math.PI - .42), r0 = p.spread * .8, far = g(.75, 1.25) * (p.spread * .9 + p.petalHigh); return { a, x: Math.cos(a) * r0, y: 10 + Math.sin(a) * r0 * .5, far, r: p.lumpSize * mix(.45, 1.15, s), at: 1.2 + (i % 3) * .7, c: g(.04, .14) * side, end: g(6.8, 9.5), tail: g(2.6, 4) }; });
    const Z = sizes(p.scraps, .1, g).map((s, i) => ({ x: (g() < .5 ? -1 : 1) * g(.35, 1.1) * p.spread + push.x * 20, y: g(.02, .5) * p.petalHigh, l: p.thick * .42 * mix(.45, 1.1, s), a: g(-.7, .7), c: g(-.3, .3), at: g(8.7, 9.6), end: g(11, 12.6) }));
    return { n: p.n, draw: d => {
      const s = stage(d), F = p.flat / 100, L = [];
      if (d === 0) { const k = p.petalHigh * .34, f = ink([[0, -k * .35, .1], [k * .8 + push.x * k, k * .7, .16], [k * .1, k * .25, .14], [-k * .5 + push.x * k, k * .5, .12]]); return [{ col: p.tones > 1 ? p.mid : p.light, f }]; }
      const R = rings.map(q => { const e = s - q.at, w = at(RIP, e); if (e < .5 || w <= 0) return 0; const size = q.R * at([[0, .5], [1, .74], [2, .92], [3, 1], [7, 1.12]], e); const f = any(q.J.map(j => line(along(22, t => { const u = Math.abs(t - j.p) / (t < j.p ? j.p : 1 - j.p), z = j.a + (t - .5) * j.w * at([[1, 1.08], [3, 1], [5, .74], [8, .3]], e), c = Math.cos(z), b = Math.sin(z); return [c * size, b * size * F - 2, .5 * q.w * w * (1 - u ** 1.8) * mix(F * .8, 1, Math.abs(c) * .7 + (b < 0 ? .25 : 0))]; })))), wide = q.w * w * .7 + 6; return (x, y) => { const o = Math.abs(Math.hypot(x, (y + 2) / F) - size) * F - wide; return o > 6 ? o : f(x, y); }; }).filter(Boolean);
      if (R.length) L.push({ col: p.tones > 1 ? p.ringCol : p.light, f: any(R) });
      const a = A(s), b = B(s), c = C(s), put = (q, only) => { if (!q) return; L.push({ col: p.tones > 1 ? p.mid : p.light, f: q.body, slack: 6 }); if (p.tones > 2 && q.dark) L.push({ col: p.dark, f: (x, y) => { const v = q.dark(x, y); return v > 1 ? v : Math.max(v, q.body(x, y)); }, slack: 6 }); };
      put(b && b.back); put(a && a.back); 
      if (c) { const e = p.thick * 1.5, deep = Math.min(p.foot * .72, e) * F; L.push({ col: p.light, f: (x, y) => Math.max(c(x, y), (Math.abs(x) < e ? -deep * Math.sqrt(1 - (x / e) ** 2) : (Math.abs(x) - e) * 1.5) - y) }); }
      put(a && a.front); put(b && b.front);
      const M = []; for (const t of T) { const o = s - t.at; if (o < 0) continue; const w = 1 - ramp(t.end - 3.5, t.end, s), k = at([[0, .4], [1, .82], [2, 1], [9, 1.06]], o); if (w <= 0) continue; const h = t.far * k, z = t.a - .0022 * h * Math.cos(t.a) * (1 + o * .05), X = t.x + Math.cos(z) * h, Y = t.y + Math.sin(z) * h - .0009 * h * h, dir = Math.atan2(Math.sin(t.a) - .0018 * h * 1.6, Math.cos(t.a)), c = Math.cos(dir), q = Math.sin(dir), sp = (a, b, r) => [X + c * a * t.r - q * b * t.r, Y + q * a * t.r + c * b * t.r, r * t.r * w - (1 - w) * 1.4], long = o < 1 ? 1.5 : 1;
        M.push(line(soft([sp(-t.tail * long, t.c * 5, 0), sp(-1, t.c * 2.4 + .45, .3), sp(0, .1, .62), sp(.12, -.35, .5), sp(-.7, -.8, .22), sp(-1.7 * long, -.95 + t.c, 0)], 5))); }
      for (const z of Z) { const w = ramp(z.at - 1, z.at + .5, s) * (1 - ramp(z.end - 2.2, z.end, s)); if (w > .05) { const cx = Math.cos(z.a) * z.l, cy = Math.sin(z.a) * z.l, y = z.y * (1 - .35 * ramp(9, 12, s)); M.push(line(leaf(z.x - cx, y - cy, z.x + cx, y + cy, z.l * .36 * w, { at: .3, foot: .4, curl: z.c }))); } }
      if (M.length) L.push({ col: p.light, f: any(M) });
      return L;
    } };
  }
});
}

/* flat: the game looks down more steeply than the studio does */
const ready = new Map(), make = (f, big) => { const p = {}; for (const q of G.params) p[q.id] = q.def; Object.assign(p, G.presets[big ? 1 : 0].set, { flat: 62 }, { seed: 1, a: f, f: [Math.cos(f), Math.sin(f)] }); return G.make(p, dice(p.seed)); };
return (d, { f = Math.PI / 2, big = 0 } = {}) => { const k = f + '|' + big; if (!ready.has(k)) ready.set(k, make(f, big)); return ready.get(k).draw(d).filter(l => l.f); };
})();
