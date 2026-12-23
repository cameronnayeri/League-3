'use strict';
/* Fire into smoke, after Sarkisov's GIF 3, with 26 and 29 for how it empties. One rule, used twice:
   what is left = the round lumps, minus the same lumps grown again a bit lower. Smoke grows inside the fire and leaves it on the rims and in the cracks.
   Then air grows inside the smoke and leaves its top edges, which hang together where two lumps meet.
   Big = more lumps that go off one after another, more tongues, a ring, trails. Never the same drawing larger. Smoke knows gravity: y = 0 is the street */
/* It is written as a generator for the particle studio (key smoke), and this is the same text. smoke(d, { f, big, seed }): the drawing d, f the way of the push on the screen. Small is 17 drawings, big 30 */
const smoke = (() => {
  /* tools the generator needs that fld.js does not have */
  const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
  const boxed = (f, P) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), r = Math.max(0, ...P.map(p => p[2] || 0)) + 1, a = Math.min(...X) - r, b = Math.max(...X) + r, c = Math.min(...Y) - r, e = Math.max(...Y) + r; return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 14 ? m : f(x, y); }; };
  const line = P => boxed(stroke(P), P);
  const ink = P => { const L = []; P.forEach(([x, y, b = 0], i) => { const [X, Y] = P[(i + 1) % P.length]; if (!b) return L.push([x, y]); const cx = (x + X) / 2 - (Y - y) * b * 2, cy = (y + Y) / 2 + (X - x) * b * 2; for (let j = 0; j < 7; j++) { const t = j / 7, q = 1 - t; L.push([q * q * x + 2 * q * t * cx + t * t * X, q * q * y + 2 * q * t * cy + t * t * Y]); } }); return boxed(poly(L), L); };
  const any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };
  const melt = (L, k) => (x, y) => { let m = FAR; for (const f of L) m = smin(m, f(x, y), k); return m; };
  const cut = (f, b) => (x, y) => Math.max(f(x, y), -b(x, y));
  const sizes = (n, even, g) => Array.from({ length: n }, (_, i) => mix(i === 0 ? 1 : i <= Math.ceil(n * .35) ? g(.5, .7) : g(.2, .38), .72, even));
const at = (L, d) => { d = clamp(d, 0, L.length - 1); const i = Math.floor(d), j = Math.min(L.length - 1, i + 1); return mix(L[i], L[j], d - i); };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, k) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(mix(v, b[i], k)).toString(16).padStart(2, '0')).join(''); };
const never = () => FAR;
/* the same as round() in the kit, but the nicks are only worked out close to the edge. It also tells where it is, so far away shapes can be left out */
const ball = (x, y, r, { s = 1, rot = 0, seed = 1, nicks = 2, deep = .08, uneven = .045 } = {}) => {
  const g = dice(seed), a = g(0, TAU), b = g(0, TAU), N = []; let most = uneven * 1.6; for (let i = 0; i < nicks; i++) { const h = deep * g(.5, 1.3); N.push([g(0, TAU), g(.3, .75), h, g() < .5 ? -1 : 1]); most += h; }
  const c = Math.cos(rot), q = Math.sin(rot), hi = r * (1 + most) + 1, lo = r * (1 - uneven * 1.6) - 1, wide = hi * Math.max(1, s);
  /* how far the edge is out, worked out once for 240 directions, and only for a shape that somebody asks about up close */
  let K = null; const edge = () => { K = new Float32Array(242); for (let i = 0; i < 242; i++) { const t = (i / 240 - .5) * TAU; let k = 1 + uneven * Math.sin(2 * t + a) + uneven * .6 * Math.sin(3 * t + b); for (const [p, w, h, d] of N) { const m = ((d * (t - p)) % TAU + TAU) % TAU; if (m < w) k += h * (m / w) ** 1.6; } K[i] = k * r; } };
  const f = (X, Y) => { const dx = X - x, dy = Y - y, u = (dx * c + dy * q) / s, v = -dx * q + dy * c, l = Math.sqrt(u * u + v * v); if (l > hi + 16 || l < lo - 16) return l - r; if (!K) edge(); const t = (Math.atan2(v, u) / TAU + .5) * 240, i = t | 0; return l - K[i] - (K[i + 1] - K[i]) * (t - i); };
  f.x = x; f.y = y; f.r = r; f.wide = wide; return f; };
/* the same as line() in the kit, with the sums for each piece done beforehand */
const trail = P => { const S = []; for (let i = 1; i < P.length; i++) { const [x, y, r] = P[i - 1], [X, Y, R] = P[i], vx = X - x, vy = Y - y; if (r > .3 || R > .3) S.push(x, y, r, vx, vy, R - r, 1 / (vx * vx + vy * vy || 1)); }
  const A = Float64Array.from(S), n = A.length; return boxed((X, Y) => { let m = FAR; for (let i = 0; i < n; i += 7) { const dx = X - A[i], dy = Y - A[i + 1]; let t = (dx * A[i + 3] + dy * A[i + 4]) * A[i + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = A[i + 2] + A[i + 5] * t; if (r <= .3) continue; const a = dx - A[i + 3] * t, b = dy - A[i + 4] * t, d = Math.sqrt(a * a + b * b) - r; if (d < m) m = d; } return m; }, P); };
const meets = (a, b, more = 0) => Math.hypot(a.x - b.x, a.y - b.y) < a.wide + b.wide + more;
const G = {
  key: 'smoke', name: 'Fire into smoke',
  view: [-190, -60, 190, 320],
  feet: 0,
  common: { angle: 80, glowNear: 8, glowFar: 30 },
  params: [
    { id: 'lean', group: 'Force', name: 'Thrown to the side', min: 0, max: 120, step: 5, def: 40, unit: ' units', rnd: [10, 80], help: 'How far the push carries the cloud' },
    { id: 'lumps', group: 'Shape', name: 'Lumps', min: 1, max: 12, step: 1, def: 4, main: 1, rnd: [3, 9] },
    { id: 'lumpSize', group: 'Shape', name: 'Size of the biggest lump', min: 30, max: 110, step: 2, def: 64, unit: ' units', main: 1, rnd: [48, 80] },
    { id: 'mix', group: 'Shape', name: 'All the same size', min: 0, max: 100, step: 5, def: 10, unit: '%', help: '0 is one big one, some medium, the rest small', rnd: [0, 45] },
    { id: 'spread', group: 'Shape', name: 'Spread', min: 40, max: 140, step: 5, def: 90, unit: '%', rnd: [70, 110] },
    { id: 'tall', group: 'Shape', name: 'Stacked up', min: 0, max: 100, step: 5, def: 35, unit: '%', help: '0 lies along the street, 100 is a column', rnd: [10, 80] },
    { id: 'nicks', group: 'Shape', name: 'Torn edge', min: 0, max: 100, step: 5, def: 45, unit: '%', rnd: [20, 80] },
    { id: 'eat', group: 'Fire', name: 'Drawings until the fire is out', min: 2, max: 20, step: 1, def: 9, main: 1, rnd: [5, 14] },
    { id: 'eatFrom', group: 'Fire', name: 'Smoke opens from', pick: [['inside', 'Inside'], ['outside', 'Outside'], ['both', 'Both']], def: 'both' },
    { id: 'eatMix', group: 'Fire', name: 'Goes out unevenly', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [30, 90] },
    { id: 'tongues', group: 'Fire', name: 'Tongues thrown out', min: 0, max: 7, step: 1, def: 3, main: 1, rnd: [1, 5] },
    { id: 'tongueLong', group: 'Fire', name: 'Length of the tongues', min: 40, max: 280, step: 5, def: 190, unit: ' units', rnd: [130, 230] },
    { id: 'tongueWide', group: 'Fire', name: 'Width of the tongues', min: 4, max: 36, step: 1, def: 17, unit: ' units', rnd: [10, 24] },
    { id: 'curl', group: 'Fire', name: 'Bend of the tongues', min: -60, max: 60, step: 5, def: 30, unit: '%', rnd: [10, 45] },
    { id: 'swell', group: 'Smoke', name: 'Smoke grows past the fire', min: 0, max: 60, step: 2, def: 20, unit: '%', rnd: [10, 32] },
    { id: 'biteStart', group: 'Bites', name: 'First bite in drawing', min: 2, max: 14, step: 1, def: 4, rnd: [3, 8] },
    { id: 'from', group: 'Bites', name: 'Bites come from', pick: [['below', 'Below'], ['middle', 'The middle'], ['behind', 'Behind']], def: 'below' },
    { id: 'bites', group: 'Bites', name: 'Extra bites', min: 0, max: 12, step: 1, def: 5, main: 1, rnd: [2, 8] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'biteMix', group: 'Bites', name: 'Bites all the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 35] },
    { id: 'hookWidth', group: 'Hooks and scraps', name: 'Thickness of what is left', min: 40, max: 200, step: 5, def: 100, unit: '%', rnd: [75, 135] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Sparks', min: 0, max: 24, step: 1, def: 6, rnd: [2, 14] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Length of the sparks', min: 6, max: 60, step: 2, def: 24, unit: ' units', rnd: [14, 36] },
    { id: 'delay', group: 'Parts', name: 'Lumps go off one by one', min: 0, max: 14, step: 1, def: 1, unit: ' drawings', rnd: [0, 6], help: 'How many drawings until the last lump starts' },
    { id: 'ring', group: 'Parts', name: 'Ring on the street', on: 1, def: 0 },
    { id: 'ringSize', group: 'Parts', name: 'Size of the ring', min: 60, max: 300, step: 10, def: 190, unit: ' units', rnd: [120, 240] },
    { id: 'trails', group: 'Parts', name: 'Smoke trails', min: 0, max: 7, step: 1, def: 0, rnd: [0, 4], help: 'Dark wedges that shoot out of the cloud' },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 8, max: 45, step: 1, def: 17, main: 1, rnd: [14, 30] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 5, step: 1, def: 2, rnd: [1, 3] },
    { id: 'tones', group: 'Tones and color', name: 'Tones of the smoke', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'capSize', group: 'Tones and color', name: 'Size of the light side', min: 20, max: 160, step: 5, def: 85, unit: '%', rnd: [60, 115] },
    { id: 'heat', group: 'Tones and color', name: 'Red heat in the smoke', min: 0, max: 100, step: 5, def: 70, unit: '%', rnd: [40, 90] },
    { id: 'hot', group: 'Tones and color', name: 'Hottest fire', color: 1, def: '#ffee73' },
    { id: 'fire', group: 'Tones and color', name: 'Fire', color: 1, def: '#ff9a35' },
    { id: 'warm', group: 'Tones and color', name: 'Glowing smoke', color: 1, def: '#a03324' },
    { id: 'light', group: 'Tones and color', name: 'Light smoke', color: 1, def: '#96806f' },
    { id: 'mid', group: 'Tones and color', name: 'Smoke', color: 1, def: '#6b5650' },
    { id: 'dark', group: 'Tones and color', name: 'Dark smoke', color: 1, def: '#463a3d' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#ff4a1c' }
  ],
  presets: [
    { name: 'Small', set: { seed: 4 } },
    { name: 'Big', set: { lumps: 9, lumpSize: 78, tall: 45, delay: 7, tongues: 5, tongueLong: 220, tongueWide: 21, eat: 13, biteStart: 8, bites: 8, n: 30, ring: 1, ringSize: 220, trails: 4, scraps: 14, seed: 11 } }
  ],
  make(p, g) {
    const side = p.f[0] < 0 ? -1 : 1, last = p.n - 1, R0 = p.lumpSize, grow = Math.min(p.grow, last - 3), up = p.tall / 100, nick = p.nicks / 100;
    const push = [p.f[0] * p.lean, Math.max(-.2, p.f[1]) * p.lean * .5];
    /* the lumps: the big one in the middle, the others against it, left and right in turn, low ones first, then on top of each other */
    const J = sizes(p.lumps, p.mix / 100, g).map((s, i) => ({ i, r: R0 * Math.max(.36, s) * g(.94, 1.06), x: 0, y: 0 }));
    const base = [push[0] * .55, R0 * .95 + push[1] * .4];
    J.forEach((j, i) => { if (!i) { j.x = base[0]; j.y = base[1]; } else { let best = null; for (let q = 0; q < 14; q++) { const o = J[q % 3 && i > 2 ? Math.floor(g(0, i)) : 0], lr = (i % 2 ? side : -side), a = i < 3 ? mix(g(-.45, .05), g(.2, .9), up * up) : q < 11 ? mix(g(-.3, .5), g(.5, 1.5), up) : g(-.3, 1.5), l = (o.r + j.r) * mix(.5, .95, p.spread / 140) * g(.92, 1.05), x = o.x + Math.cos(a) * l * lr + push[0] * .12, y = Math.max(j.r * .7, o.y + Math.sin(a) * l);
        let score = 0; for (let k = 0; k < i; k++) { const m = J[k], d = Math.hypot(m.x - x, m.y - y); score = Math.max(score, (m.r + j.r) * .72 - d); } score += Math.abs(x - base[0]) * (.12 + .25 * up); score += Math.max(0, y + j.r - R0 * (2.1 + 2.6 * up)); if (!best || score < best[2]) best = [x, y, score]; } j.x = best[0]; j.y = best[1]; }
      j.t = i ? Math.round(p.delay * ((i - 1) / Math.max(1, J.length - 2 || 1)) ** .8 * (J.length > 2 ? 1 : 1)) : 0; j.seed = g(1, 900); j.s = g(1.02, 1.16); j.rot = g(-.35, .35); });
    const mid = J.reduce((m, j) => [m[0] + j.x * j.r, m[1] + j.y * j.r, m[2] + j.r], [0, 0, 0]), M = [mid[0] / mid[2], mid[1] / mid[2]];
    const wild = p.eatMix / 100, hk = p.hookWidth / 100;
    for (const j of J) { const a = Math.atan2(j.y - M[1] * .8, j.x - M[0]); j.out = J.length > 1 && j.i ? a : Math.PI / 2 + g(-.5, .5);
      /* smoke opens in the fire: off the middle, away from the rim that will keep burning */
      j.ea = j.out + Math.PI + g(-.9, .9) * wild * 1.4; j.eo = g(.16, .42); j.er = mix(1, g(.62, 1.35), wild); j.wait = j.i ? g(.4, 2.2) * wild : 0; j.es = g(1, 900); j.lit = Math.PI / 2 + g(-.35, .35);
      /* air opens in the smoke */
      const down = p.from === 'below' ? -Math.PI / 2 : p.from === 'behind' ? p.a + Math.PI : j.out + Math.PI, inn = j.out + Math.PI, vx = Math.cos(down) * 1.1 + Math.cos(inn) * .8, vy = Math.sin(down) * 1.1 + Math.sin(inn) * .8; j.aa = Math.atan2(vy, vx) + g(-.3, .3); j.ar = g(-.07, .1); const w = g() < .5 ? 1 : -1;
      j.air = [[0, .62, 0], [w * g(.8, 1.15), g(.38, .5), g(.04, .16)], [-w * g(.9, 1.4), g(.24, .36), g(.12, .3)]].slice(0, j.r > R0 * .45 ? 3 : 2).map(([a, r, t]) => ({ a, r, t, seed: g(1, 900) })); j.low = clamp(1 - j.y / (R0 * 2.4)); }
    const deep = (x, y, j) => { let v = -FAR; for (const o of J) if (o !== j) v = Math.max(v, o.r * 1.08 - Math.hypot(o.x - x, o.y - y)); return Math.max(0, v); };
    /* air always comes in over the edge: a bite that would start in the middle of the smoke waits until the ones around it have opened the way */
    for (const j of J) for (const b of j.air) b.t += Math.min(.42, deep(j.x + Math.cos(j.aa + b.a) * j.r, j.y + Math.sin(j.aa + b.a) * j.r, j) / R0 * .55);
    const order = J.slice().sort((a, b) => (b.y + b.r * .3) - (a.y + a.r * .3) || a.i - b.i);
    /* smoke that opens in the cracks and rolls over the fire from its edge */
    const roll = p.eatFrom === 'inside' ? [] : Array.from({ length: 2 + Math.round(J.length * .9) }, (_, i) => { const j = J[i % J.length], a = j.out + g(-1.5, 1.5); return { j, a, r: j.r * [.75, .5, .36][i % 3] * g(.85, 1.15), t: g(0, .35), seed: g(1, 900) }; });
    /* extra bites of air, from the edge in */
    const more = sizes(p.bites, p.biteMix / 100, g).map((s, i) => { const j = J[Math.floor(g(0, J.length))], a = p.from === 'below' ? (g() < .5 ? g(-.7, .5) : Math.PI - g(-.7, .5)) : p.from === 'behind' ? p.a + Math.PI + g(-1, 1) : g(0, TAU); return { x: j.x + Math.cos(a) * j.r * 1.12, y: j.y + Math.sin(a) * j.r * 1.12, a, r: R0 * .62 * s ** .7 * p.biteSize / 100, t: i / Math.max(1, p.bites) * .4 + g(0, .1), seed: g(1, 900) }; });
    /* late ones, small, that cut what is left into pieces */
    const breaks = Array.from({ length: 3 + J.length * 2 }, (_, i) => { const j = J[i % J.length], a = Math.PI / 2 + g(-1.5, 1.5); return { x: j.x + Math.cos(a) * j.r * 1.08, y: j.y + Math.sin(a) * j.r * 1.08, r: R0 * g(.1, .28), t: g(.5, .85), seed: g(1, 900), j }; }).filter(q => deep(q.x, q.y, q.j) < 4);
    /* tongues: flames thrown out of the ball. Big, medium, small */
    const T = sizes(p.tongues, .15, g).map((s, i) => { const lr = i % 2 ? -side : side, a = [.56, .95, 1.25, .18, .72, 1.45, .6][i] + g(-.14, .14), l = p.tongueLong * (i === 0 ? 1 : i === 1 ? g(.78, .92) : g(.45, .7)); return { lr, a, l, w: p.tongueWide * (i < 2 ? g(.9, 1.15) : g(.5, .7)), c: p.curl / 100 * g(.7, 1.2), t: i < 2 ? 0 : Math.round(g(0, 1 + p.delay * .5)), top: g(.5, .66), hole: g(.45, .6), gone: i ? g(.4, .75) : g(.75, 1.1), seed: g(1, 900) }; });
    const Z = sizes(p.scraps, .1, g).map((s, i) => { const a = g(.05, Math.PI - .05), l = R0 * g(1.5, 2.5); return { x: base[0] + Math.cos(a) * l * 1.1, y: Math.max(6, base[1] * .8 + Math.sin(a) * l), a: a + g(-.35, .35), l: p.scrapSize * (i ? Math.max(.4, s) : 1.3), t: Math.round(g(1, 3 + p.delay * .7)), long: Math.round(g(3, 6)) }; });
    const W = Array.from({ length: p.trails }, (_, i) => { const lr = i % 2 ? -side : side, a = [.75, .45, 1.2, .25, 1, .6, 1.4][i] + g(-.1, .1); return { lr, a, l: R0 * g(2.8, 3.5) * (i ? g(.7, .95) : 1.1), w: R0 * g(.24, .42), t: Math.round(g(1, 2 + p.delay * .3)), c: g(-.12, .2) }; });
    const gaps = [0, 1, 2].map((_, i, a, q = 0) => (i * TAU / 3 + g(0, 2)) % TAU - Math.PI);
    /* the points of the first flash: one long, one middle, the rest short, never two alike across from each other */
    const F = [[.75, 1], [2.55, .72], [1.62, .5], [.12, .46], [3.0, .36]].map(([a, l]) => ({ a: side > 0 ? a + g(-.16, .16) : Math.PI - a + g(-.16, .16), l: l * g(.88, 1.1) })).sort((a, b) => a.a - b.a);
    const bite = (q, k, pull = .5) => ball(q.x + Math.cos(q.a) * q.r * mix(pull, -.35, k), q.y + Math.sin(q.a) * q.r * mix(pull, -.35, k), q.r * mix(.35, 1.25, k), { seed: q.seed, nicks: 2, deep: .1 * nick });

    return { n: p.n, draw: d => {
      const L = [], fires = [], smokes = [], coolers = [], airs = [], E = clamp((d - p.biteStart) / Math.max(1, last - p.biteStart)), heat = p.heat / 100 * (1 - ramp(grow, grow + p.eat * .75, d)), paint = (c, k = 1) => blend(c, p.warm, heat * k);
      /* 1. every lump: how far it is, how much of it still burns, how much air is in it */
      for (const j of order) { const e = d - j.t; if (e < 0 || (e < 1 && !j.t && d < 1)) { j.f = null; continue; }
        const q = clamp((j.t ? e + 1 : e) / grow), fr = mix(.55, 1, q ** .7), late = 1 - Math.exp(-Math.max(0, e - 1) / 3.2), R = j.r * (fr * .99 + p.swell / 100 * late), rise = j.r * .1 * late, x = mix(base[0], j.x, mix(.7, 1, q)) + Math.cos(j.out) * j.r * .06 * late, y = Math.max(R * .55, j.y + rise);
        j.X = x; j.Y = y; j.R = R; j.f = ball(x, y, R, { s: j.s, rot: j.rot, seed: j.seed, nicks: 2, deep: .09 * nick }); smokes.push(j.f);
        const F = j.r * fr, ff = ball(x, y - rise * .5, F, { s: j.s, rot: j.rot, seed: j.seed + 1, nicks: 3, deep: .12 * nick }); 
        const k = (e - 1 - j.wait) / p.eat * j.er; if (k < 1.12) fires.push(ff);
        if (k > 0 && p.eatFrom !== 'outside') { const o = j.eo * (1 - .55 * k), rr = F * at([.3, .62, .8, .9, .97, 1.03, 1.1, 1.2, 1.35], k * 8); coolers.push(ball(x + Math.cos(j.ea) * F * o, y - rise * .5 + Math.sin(j.ea) * F * o, rr, { s: j.s, rot: j.rot, seed: j.es, nicks: 4, deep: .1 * nick })); }
        else if (k > .6) coolers.push(ball(x, y, F * mix(.2, 1.4, (k - .6) / .5), { seed: j.es }));
        if (E > 0) for (const b of j.air) { const k = clamp(E * (1.08 + .3 * j.low) + j.ar - b.t) , a = j.aa + b.a, big = b.r / .62; if (k <= 0) continue;
          const gr = at([.3, .62, .86, 1.04, 1.18, 1.3, 1.4, 1.5, 1.62], k * 8), of = at([1.12, .98, .82, .68, .56, .46, .37, .28, .2], k * 8) + (1 - big) * .3 * (1 - k); airs.push(ball(x + Math.cos(a) * R * of, y + Math.sin(a) * R * of, R * Math.max(.05, b.r * gr / hk ** .35), { s: j.s, rot: j.rot, seed: b.seed, nicks: 3, deep: .13 * nick })); } }
      for (const q of roll) { const e = d - q.j.t - 1, k = (e / p.eat - q.t * .5) / .75; if (k > 0 && q.j.f) coolers.push(ball(q.j.X + Math.cos(q.a) * (q.j.r * 1.02 + q.r * mix(.6, -.3, Math.min(1, k))), q.j.Y + Math.sin(q.a) * (q.j.r * 1.02 + q.r * mix(.6, -.3, Math.min(1, k))), q.r * mix(.5, 1.25, k), { seed: q.seed, nicks: 2, deep: .08 * nick })); }
      for (const q of more) { const k = (E - q.t) / .5; if (E > 0 && k > 0) airs.push(bite(q, Math.min(1, k) ** .6)); }
      for (const q of breaks) { const k = (E - q.t) / .3; if (k > 0) airs.push(ball(q.x, q.y, q.r * mix(.5, 1.5, Math.min(1, k)), { seed: q.seed })); }
      const less = E > .5 ? ((E - .5) * 2) ** 2 * R0 * .085 / hk : 0, body = smokes.length ? any(smokes) : never, ins = [];
      /* air always comes in over the edge: a bite that lies in the middle of the smoke waits until it touches the outside or another bite */
      for (let more = 1, wait = airs; more;) { more = 0; wait = wait.filter(b => { let n = 0; for (let i = 0; i < 14; i++) { const a = i * TAU / 14, x = b.x + Math.cos(a) * b.r, y = b.y + Math.sin(a) * b.r; if (body(x, y) > 0 || ins.some(o => o(x, y) < -1)) n++; } if (n < 3) return true; ins.push(b); more = 1; return false; }); }
      const open = f => { const near = f.r ? ins.filter(b => meets(b, f)) : ins; if (!near.length) return less ? (x, y) => f(x, y) + less : f; const a = any(near); return (x, y) => { const v = f(x, y); return v > 14 ? v : Math.max(v, -a(x, y)) + less; }; };
      /* 2. smoke, the furthest lump first. Every lump has its own light side, so the next one stands out against it */
      if (W.length) { const w = []; for (const t of W) { const e = d - t.t; if (e < 0 || e > 9) continue; const len = t.l * [.7, .95, 1, 1.03, 1.05, 1.06, 1.07, 1.07, 1.08, 1.08][e], from = [0, 0, .1, .3, .46, .58, .68, .76, .83, .9][e], c = Math.cos(t.a) * t.lr, s = Math.sin(t.a), P = bend(base[0], base[1] * .6, base[0] + c * len * .5 - s * len * t.c * t.lr, base[1] * .6 + s * len * .5 + Math.abs(c) * len * t.c, base[0] + c * len, base[1] * .6 + s * len, u => u < from ? -1 : t.w * [1, 1, .9, .75, .6, .48, .36, .26, .17, .1][e] * (1 - u) ** .7 * Math.min(1, (u - from) * 6 + .15)); w.push(trail(P)); } if (w.length) L.push({ col: paint(p.dark, .5), f: any(w) }); }
      if (d >= 1 || smokes.length) for (const j of order) { if (!j.f) continue; const f = open(j.f); L.push({ col: paint(p.tones > 1 ? p.dark : p.mid), f });
        const cap = (k, col, sd) => { const c = p.capSize / 100 * k, sh = ball(j.X - Math.cos(j.lit) * j.R * c * .9, j.Y - Math.sin(j.lit) * j.R * c * .9, j.R * .97, { s: j.s, rot: j.rot, seed: j.es + sd, nicks: 6, deep: .16 * nick }); const h = (x, y) => { const v = j.f(x, y) + .6; return v > 14 ? v : Math.max(v, -sh(x, y)); }; h.r = j.R; h.x = j.X; h.y = j.Y; h.wide = j.f.wide; L.push({ col, f: open(h) }); };
        if (p.tones > 1) cap(1.15 * (1 - .35 * E), paint(p.mid), 5); if (p.tones > 2) cap(.62 * (1 - .35 * E), paint(p.light, .7), 9); }
      /* 3. fire: the lumps without the smoke in them, and the tongues */
      const tongues = [], inner = [];
      for (const t of T) { const e = d - t.t; if (e < 0) continue; const k = clamp((e - grow) / (p.eat * t.gone)), len = t.l * at([t.lr === side ? .62 : .4, .92, 1, 1.03, 1.05, 1.06], e * 2 / grow); if (k >= 1) continue;
        const c = Math.cos(t.a) * t.lr, s = Math.sin(t.a), x0 = base[0] * .6, y0 = R0 * .3, mx = x0 + c * len * .5 + s * len * t.c * t.lr, my = y0 + s * len * .5 - Math.abs(c) * len * t.c, m = 1 - .6 * k, le = 5 * k * k, foot = e < 1 ? .9 : mix(.7, .05, clamp(e / 3));
        const P = bend(x0, y0, mx, my, x0 + c * len, y0 + s * len, u => { const from = clamp((e - grow) * .16, 0, .52); if (u < from) return -1; if (e < 1) return t.w * 1.15 * (1 - u) ** 1.1; const b = u < t.top ? mix(foot, 1, (u / t.top) ** 1.5) * Math.min(1, (u - from) * 7 + (from ? 0 : 1)) : ((1 - u) / (1 - t.top)) ** .85, dip = Math.max(0, 1 - Math.abs(u - t.hole) / .16) * k * 16 + 0; return t.w * b * m - le - dip; }, 18);
        const f = trail(P); let z = f; if (k > .04) { const [bx, by] = P[Math.round(18 * t.top)], r = t.w * mix(.8, 2.1, k), z0 = ball(bx - s * t.lr * r * mix(1.15, .72, k), by + Math.abs(c) * r * mix(1.15, .72, k) * 1 - r * .5, r, { seed: t.seed, nicks: 2, deep: .15 * nick }); z = cut(f, z0); } tongues.push(e > grow || t.t ? (x, y) => { const v = z(x, y); return v > 14 ? v : Math.max(v, -body(x, y) - mix(26, 5, clamp((d - grow) / 3))); } : z); }
      if (d < 1) { const l = R0 * 1.55, P = [[base[0] * .5 + side * 5, 2]]; F.forEach((t, i) => { P.push([base[0] * .5 + Math.cos(t.a) * l * t.l, R0 * .32 + Math.sin(t.a) * l * t.l, .025]); const n = F[i + 1]; if (n) { const a = (t.a + n.a) / 2, m = Math.min(t.l, n.l) * l * .46; P.push([base[0] * .5 + Math.cos(a) * m, R0 * .32 + Math.sin(a) * m, .025]); } }); tongues.length = 0; tongues.push(ink(P)); }
      else if (d <= grow) for (const t of F) { const l = R0 * (1.55 + 1.35 * t.l) * (d < grow ? 1 : 1.12), x = base[0], y = base[1] * .8, w = R0 * .15 * (d < grow ? 1 : .5); tongues.push(trail(leaf(x + Math.cos(t.a) * R0 * (d < grow ? .5 : .95), y + Math.sin(t.a) * R0 * (d < grow ? .4 : .8), x + Math.cos(t.a) * l, y + Math.max(-y, Math.sin(t.a) * l), w * (.6 + t.l * .5), { at: .3, foot: 1, curl: .06 * side }))); }
      const cool = coolers.length ? melt(coolers, 9) : null, whole = fires.length ? any(fires) : never, left = cool ? cut(whole, cool) : whole, holes = ins.length ? any(ins) : null, eaten = holes ? (x, y) => { const v = left(x, y); return v > 14 ? v : Math.max(v, -holes(x, y)); } : left, thrown = any(tongues), all = tongues.length ? (x, y) => smin(eaten(x, y), thrown(x, y), d < grow + 1 ? 10 : 0) : eaten;
      if (fires.length || tongues.length) { const soon = d > grow ? 1 : 0;
        if (body !== never && d >= 1) { const b = open(body); L.push({ col: blend(p.warm, p.dark, .25 + .5 * ramp(0, p.eat, d)), f: (x, y) => { const v = Math.min(all(x, y) - 3, all(x + side * 3, y + 9) - 4); return v > 14 ? v : Math.max(v, b(x, y)); } }); }
        L.push({ col: soon ? p.fire : p.hot, f: all, glow: p.glowCol });
        if (soon) { const w = clamp((d - grow) * 2.2, 2, 13), tip = tongues.length ? any(tongues) : never; L.push({ col: p.hot, f: (x, y) => { const v = all(x, y); if (v > 0) return v + 1; const c = cool ? Math.min(cool(x - side * w * .4, y + w * .9), cool(x, y)) - w * .55 : FAR; return Math.max(v + (d > grow + 1 ? 1 : 0), -c, tip(x, y) < 0 ? tip(x + side * 2, y - w * .7) : -FAR); } }); } }
      /* 4. sparks and the ring */
      const sp = []; for (const z of Z) { const e = d - z.t; if (e < 0 || e >= z.long) continue; const w = [1, .9, .7, .5, .32, .2][e], c = Math.cos(z.a), s = Math.sin(z.a), l = z.l * [1.3, 1, .8, .62, .45, .3][e]; sp.push(trail(leaf(z.x - c * l * .5, z.y - s * l * .5, z.x + c * l * .5, z.y + s * l * .5, z.l * .13 * w + .4, { curl: .12 }))); }
      if (sp.length) L.push({ col: p.fire, f: any(sp), glow: p.glowCol });
      const e = d - 1; if (p.ring && e >= 0 && e < 6) { const R = p.ringSize * [.62, .9, .98, 1.02, 1.04, 1.05][e], w = [15, 11, 8, 5.5, 3.5, 2][e], open = [-.4, .2, .5, .72, .88, 1][e]; L.unshift({ col: p.hot, glow: p.glowCol, f: (x, y) => { const Y = y / .4, l = Math.hypot(x, Y), a = Math.atan2(Y, x); let v = 1; for (const q of gaps) { const m = Math.abs(((a - q + Math.PI * 3) % TAU) - Math.PI); v = Math.min(v, (m - open) / .5); } return (Math.abs(l - R) - w * clamp(v, -1, 1)) * .6; }, slack: 6 }); }
      return L; } };
  }
};
  const made = new Map();
  return (d, { f = 1.4, big = 0, seed } = {}) => {
    const key = [f, big, seed].join(); let e = made.get(key);
    if (!e) { const p = { seed: 1 }; for (const q of G.params) p[q.id] = q.def; Object.assign(p, G.presets[big ? 1 : 0].set, seed === undefined ? {} : { seed }); e = G.make({ ...p, a: f, f: [Math.cos(f), Math.sin(f)] }, dice(p.seed)); made.set(key, e); }
    return d < e.n ? e.draw(d) : []; };
})();
