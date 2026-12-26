'use strict';
/* A crescent burst, after Sarkisov's GIF 19: arrowheads thrown out of one middle, rings of torn crescents that open round them, a dark web of smoke behind.
   Full in the second drawing. From then on the tips and the outer edges stay where they are and paint is only taken away:
   arrowheads are bitten from behind until a thin V is left, crescents thin from the inside, round holes open the smoke into strands.
   Everything is worked out as if the push went to the right, and the whole is turned once */
{
const PI = Math.PI, near = (a, b) => { let q = (a - b) % TAU; if (q > PI) q -= TAU; if (q < -PI) q += TAU; return q; };
/* the larger of two with a soft corner, for smoke */
const smax = (a, b, k) => -smin(-a, -b, k);
/* a shape that stays the same for many drawings, looked up on a grid of `step` units instead of worked out again */
const grid = (f, R, step) => { const n = Math.ceil(R / step), w = 2 * n + 2, M = new Float32Array(w * w).fill(NaN), v = (i, j) => { const k = j * w + i; if (M[k] !== M[k]) M[k] = f((i - n) * step, (j - n) * step); return M[k]; };
  return (x, y) => { const X = x / step + n, Y = y / step + n; if (X < 0 || Y < 0 || X >= w - 1 || Y >= w - 1) return Math.max(Math.hypot(x, y) - R * .8, 13); const i = X | 0, j = Y | 0, a = X - i, b = Y - j; return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; }; };
Studio.add({
  key: 'cres', name: 'Crescent burst',
  view: [-190, -190, 190, 190],
  feet: -70,
  common: { angle: 30 },
  params: [
    { id: 'spread', group: 'Force', name: 'Arrowheads spread', min: 40, max: 360, step: 10, def: 300, unit: '°', help: 'Small: all go forward. 360: all round', rnd: [160, 360] },
    { id: 'arrows', group: 'Arrowheads', name: 'Arrowheads', min: 1, max: 9, step: 1, def: 3, main: 1, rnd: [2, 6] },
    { id: 'reach', group: 'Arrowheads', name: 'Reach', min: 60, max: 180, step: 5, def: 146, unit: ' units', main: 1, rnd: [120, 170] },
    { id: 'mix', group: 'Arrowheads', name: 'All the same length', min: 0, max: 100, step: 5, def: 15, unit: '%', help: '0 is one long one and short ones', rnd: [0, 45] },
    { id: 'arrowWide', group: 'Arrowheads', name: 'Width', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'swept', group: 'Arrowheads', name: 'One arm longer', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [25, 90] },
    { id: 'hub', group: 'Arrowheads', name: 'Crescent in the middle', min: 0, max: 70, step: 2, def: 38, unit: ' units', rnd: [24, 50] },
    { id: 'rings', group: 'Rings', name: 'Rings', min: 0, max: 5, step: 1, def: 2, main: 1, rnd: [1, 4] },
    { id: 'ringSize', group: 'Rings', name: 'Size of the rings', min: 30, max: 160, step: 5, def: 112, unit: ' units', main: 1, rnd: [85, 130] },
    { id: 'ringWide', group: 'Rings', name: 'Thickness', min: 5, max: 90, step: 1, def: 58, unit: ' units', main: 1, rnd: [26, 60] },
    { id: 'pieces', group: 'Rings', name: 'Crescents in a ring', min: 2, max: 9, step: 1, def: 5, rnd: [3, 7] },
    { id: 'loose', group: 'Rings', name: 'Ends stick out', min: 0, max: 100, step: 5, def: 45, unit: '%', rnd: [15, 80] },
    { id: 'nicks', group: 'Rings', name: 'Torn edge', min: 0, max: 100, step: 5, def: 55, unit: '%', rnd: [25, 90] },
    { id: 'smoke', group: 'Smoke', name: 'Smoke', min: 0, max: 140, step: 5, def: 100, unit: '%', main: 1, help: '0 leaves it out', rnd: [60, 120] },
    { id: 'bites', group: 'Smoke', name: 'Holes', min: 2, max: 12, step: 1, def: 6, rnd: [4, 9] },
    { id: 'biteSize', group: 'Smoke', name: 'Size of the holes', min: 50, max: 160, step: 5, def: 100, unit: '%', rnd: [80, 125] },
    { id: 'biteMix', group: 'Smoke', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 35] },
    { id: 'needles', group: 'Smoke', name: 'Needles', min: 0, max: 4, step: 1, def: 2, help: 'Thin points that later curl over', rnd: [0, 3] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Scraps', min: 0, max: 24, step: 1, def: 9, rnd: [3, 16] },
    { id: 'waves', group: 'Parts', name: 'Bursts after each other', min: 1, max: 3, step: 1, def: 1, main: 1, rnd: [1, 2] },
    { id: 'gap', group: 'Parts', name: 'Drawings between bursts', min: 1, max: 6, step: 1, def: 2, rnd: [2, 4] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 4, step: 1, def: 2, rnd: [2, 3] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 26, step: 1, def: 14, main: 1, rnd: [11, 18] },
    { id: 'open', group: 'Timing', name: 'Arrowheads empty', min: 30, max: 250, step: 10, def: 100, unit: '%', help: 'How fast they are bitten from behind', rnd: [70, 150] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 2, step: 1, def: 2, rnd: 0 },
    { id: 'shade', group: 'Tones and color', name: 'Width of the second tone', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [60, 150] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#f6eaff' },
    { id: 'mid', group: 'Tones and color', name: 'Light, second tone', color: 1, def: '#cfa6ff' },
    { id: 'ringLight', group: 'Tones and color', name: 'Rings, light', color: 1, def: '#c9679f' },
    { id: 'ringDark', group: 'Tones and color', name: 'Rings, dark', color: 1, def: '#86426b' },
    { id: 'dark', group: 'Tones and color', name: 'Smoke', color: 1, def: '#47305c' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#e0308c' }
  ],
  presets: [
    { name: 'Small', set: { seed: 10 } },
    { name: 'Big', set: { arrows: 4, rings: 3, waves: 2, gap: 3, n: 18, bites: 8, scraps: 14, needles: 3, ringSize: 118, reach: 165, seed: 10 } },
    { name: 'Cold star', set: { arrows: 4, rings: 1, ringWide: 34, reach: 155, hub: 30, smoke: 70, seed: 4, light: '#f2fdff', mid: '#7fd6ff', ringLight: '#3f8fd0', ringDark: '#285a94', dark: '#26365c', glowCol: '#2a8cf0' } },
    { name: 'Moon rings', set: { arrows: 2, rings: 4, ringWide: 66, reach: 125, seed: 8, light: '#fff6d8', mid: '#ffcf62', ringLight: '#d9822f', ringDark: '#8f4a2c', dark: '#4a2b33', glowCol: '#f08a1c' } },
    { name: 'Thrown forward', set: { spread: 90, arrows: 4, rings: 2, reach: 170, ringSize: 95, seed: 6, light: '#f4ffe6', mid: '#a8ef7c', ringLight: '#4fae66', ringDark: '#2e6e55', dark: '#233f44', glowCol: '#3fd05c' } }
  ],
  make(p, g) {
    const F = Math.min(p.grow - 1, p.n - 4), last = p.n - 1, W = Math.min(p.waves, 3), R = p.ringSize, side = g() < .5 ? 1 : -1, wide = p.spread * PI / 180;
    const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    /* rough steps along an edge: rise slowly, drop at once. t is 0 to 1 */
    const teeth = (n, g) => { const T = []; let u = 0; while (u < 1) { const l = g(.4, 1.6) / n; T.push([u, l, g() < .35 ? 1 : g(.1, .5)]); u += l; } const rev = g() < .5; const M = new Float32Array(129); for (let i = 0; i < 129; i++) { const t = rev ? 1 - i / 128 : i / 128; for (const [a, l, h] of T) if (t >= a && t < a + l) { M[i] = h * ((t - a) / l) ** 1.4; break; } } return t => M[clamp(t) * 128 | 0]; };

    /* ---- one burst: its own arrowheads, middle and rings ---- */
    const burst = w => {
      const at = w * p.gap, k = w ? .66 : 1, [ox, oy] = w ? pt(R * g(.5, .68), (w % 2 ? -1 : 1) * side * g(.5, 1.1)) : [0, 0], turnBy = w ? g(.5, 1.1) * side : 0, N = w ? Math.max(1, Math.round(p.arrows * .6)) : p.arrows, S = sizes(N, p.mix / 100, g);
      /* the first goes with the push, the others take their places round it, never evenly */
      const half = Math.ceil((N - 1) / 2) || 1, order = Array.from({ length: N - 1 }, (_, i) => (i % 2 ? 1 : -1) * wide / 2 * (Math.floor(i / 2) + 1 - (N > 3 ? .15 : 0)) / half * (i % 2 ? g(.95, 1.12) : N > 3 ? g(.68, .84) : g(.55, .8))).sort(() => g() - .5);
      const A = S.map((s, i) => { const a = i ? turnBy + order[i - 1] * side : turnBy + g(-.08, .08), L = p.reach * k * (i ? mix([g(.5, .6), g(.74, .88), g(.56, .68), g(.38, .48)][i % 4], 1, p.mix / 100) : 1), long = L * (i ? g(.85, 1) : g(.86, .98)), sd = i ? (g() < .5 ? 1 : -1) : side;
        return { a, L, long, sd, w1: long * g(.26, .36) * p.arrowWide / 100 * (i ? 1.25 : 1), w2: long * g(.24, .32) * p.arrowWide / 100 * (i ? 1.25 : 1), short: 1 - p.swept / 100 * g(.6, .95), notch: g(-.25, .15), T: teeth(4, g), T2: teeth(3, g), hole: g(.42, .6), hole2: g(.5, .75), q: g(.85, 1.2), bow: g(.04, .12), curl: g(.1, .26) * (g() < .6 ? 1 : -1), eat: i ? .8 : .62 }; });
      const hubA = turnBy + g(.5, 1.1) * side, hub = { a: hubA, r: p.hub * k, seed: g(1, 900), seed2: g(1, 900) };
      /* rings: the first one big and nearly centered, the others smaller and off to a side. Each is crescents that overlap */
      const Q = sizes(w ? Math.max(p.rings - 1, p.rings ? 1 : 0) : p.rings, .1, g).map((s, i) => { const r = R * k * (i ? mix(.42, .72, s) : 1), oa = i ? (A[i % A.length].a + g(-.4, .4)) : turnBy + PI + g(-.5, .5), [cx, cy] = pt(i ? R * k * g(.5, .72) : R * .06, oa), fat = turnBy + PI + g(-.45, .45), M = i ? Math.max(2, p.pieces - 2) : p.pieces, sz = sizes(M, .35, g), sum = sz.reduce((a, b) => a + b, 0), way = g() < .5 ? 1 : -1; let u = fat - sz[0] / sum * PI;
        const C = sz.map(z => { const span = z / sum * TAU, m = u + span / 2; u += span; const thick = mix(.24, 1, (1 + Math.cos(near(m, fat))) / 2); return { m, half: span * g(.62, .8), ro: r * g(.97, 1.05), w: p.ringWide * k * (i ? .75 : 1) * thick * g(.8, 1.15), pk: g(.3, .7), out: p.loose / 100 * g(.04, .24) * way * r, T: teeth(5, g), O: teeth(4, g), lt: g(.45, .75), q: g(.8, 1.25) }; });
        return { cx, cy, r, C, sq: g(.9, 1), rot: g(0, PI) }; });
      return { at, k, A, hub, Q, ox, oy };
    };
    const B = Array.from({ length: W }, (_, w) => burst(w));

    /* ---- smoke: a lumpy body, holes of very different sizes, needles ---- */
    const sm = p.smoke / 100 * R, lumps = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + g(-.25, .25), r = sm * g(.42, .62); return { p: pt(sm * g(.42, .56), a), r, seed: g(1, 900) }; });
    const holes = []; { const sz = sizes(p.bites, p.biteMix / 100, g), a0 = g(.2, .9) * side;
      /* each looks for the place with the most room left, so the walls between them stay thin strands */
      sz.forEach((s, i) => { const r = sm * mix(.17, .47, s) * p.biteSize / 100; let best = null, score = -FAR; for (let j = 0; j < 40; j++) { const c = i ? pt(Math.max(0, sm * .93 - r) * g(.55, 1), g(0, TAU)) : pt(sm * .42, a0); let v = 0; for (const h of holes) { const gapTo = Math.hypot(c[0] - h.x, c[1] - h.y) - h.r - r; v -= gapTo < sm * .06 ? (sm * .06 - gapTo) * 3 : gapTo * .12; } if (v > score) { score = v; best = c; } if (!i) break; } holes.push({ x: best[0], y: best[1], r, seed: g(1, 900), s: g(1, 1.35), rot: g(0, PI), at: F + (i ? g(.2, 2.2) : 0) }); }); }
    const cloud = e => melt(lumps.map(l => round(l.p[0] * e, l.p[1] * e, l.r * mix(.8, 1, e), { seed: l.seed, nicks: 1, deep: .05, uneven: .09 })), sm * .12), full = grid(cloud(1), sm * 1.5, 2.5);
    const wv = [2.6 / sm * g(.8, 1.3), g(0, TAU), 2.6 / sm * g(.8, 1.3), g(0, TAU), 3.4 / sm * g(.8, 1.3), g(0, TAU)];
    const nd = Array.from({ length: p.needles }, (_, i) => { const a = side * PI * .45 + i * PI * (i > 1 ? .6 : 1) + g(-.12, .12); return { a, L: sm * (i ? g(1.05, 1.25) : 1.4), c: (g() < .5 ? 1 : -1), w: sm * g(.07, .1) }; });

    /* small pieces the light and the rings leave behind. They lie where paint was and only get thinner */
    const bits = Array.from({ length: p.scraps }, (_, i) => { const pink = i % 3 === 2, r = pink ? R * g(.85, 1.12) : g() < .5 ? p.hub * g(.8, 1.3) : p.reach * g(.45, .95), a = g(0, TAU), l = g() < .25 ? g(9, 14) : g(3, 7), b = pink || r < p.hub * 1.4 ? a + PI / 2 + g(-.3, .3) : a + g(-.3, .3); return { pink, c: pt(r, a), v: pt(l, b), w: l * g(.16, .3), at: F + 1 + g(0, 2.6), end: g(.5, .95) }; });

    /* an arrowhead at time q (0 = just full, 1 = the end). x runs back from the tip */
    const arrow = (A, q, grown) => {
      const L = A.L * grown, o = A.sd, c = Math.cos(A.a), s = Math.sin(A.a), fast = p.open / 100 * A.q, n = mix(.16, .1, ramp(.15, .6, q)) + A.eat * Math.exp(-q * 11 * fast), long = A.long * grown, l2 = long * mix(1, .45, 1 - A.short) , w1 = A.w1 * A.sd, w2 = -A.w2 * A.sd * .9;
      const put = (x, y) => { y += A.curl * o * long * (x / long) ** 2; return [(L - x) * c - y * s, (L - x) * s + y * c]; }, P = [], nx = long * n, ny = (w1 + w2) * .5 * n + A.w1 * A.notch * n;
      const edge = (x0, y0, x1, y1, bow, T, dp, m = 10) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; for (let i = 0; i < m; i++) { const t = i / m, h = Math.sin(t * PI) * bow * l + (T ? T(t) * dp * Math.sin(t * PI) : 0); P.push(put(x0 + dx * t - dy / l * h, y0 + dy * t + dx / l * h)); } };
      const th1 = A.w1 * n * .5, th2 = A.w2 * n * .5, len = (a, b, c, e) => Math.hypot(c - a, e - b) || 1;
      edge(0, 0, long, w1, A.bow * o * .3, null, 0);            // tip to the long arm, slightly hollow
      edge(long, w1, nx, ny, -.75 * o * th1 / len(long, w1, nx, ny), A.T, th1 * .8 * o, 16);  // the bite from behind
      edge(nx, ny, l2, w2, -.75 * o * th2 / len(nx, ny, l2, w2), A.T2, th2 * .8 * o, 12);
      edge(l2, w2, 0, 0, A.bow * o * .3, null, 0);
      let f = boxed(poly(P), P);
      /* the arms break: a hole in each, then nothing of them but the tip */
      const hk = ramp(.1, .34, q * fast);
      if (hk > 0) { const h1 = put(long * mix(A.hole, A.hole * .75, hk), w1 * A.hole), h2 = put(l2 * A.hole2, w2 * A.hole2), r1 = long * mix(.05, .27, hk), r2 = l2 * mix(.03, .24, hk); f = cut(f, any([(x, y) => Math.hypot(x - h1[0], y - h1[1]) - r1, (x, y) => Math.hypot(x - h2[0], y - h2[1]) - r2])); }
      const less = Math.min(4, A.long * .036) * ramp(.14, .8, q) ** .9; return less ? (x, y) => f(x, y) + less : f;
    };
    /* the ring: distance across is exact, along it is good enough */
    const crescent = (Q, C, q, grown, tone) => {
      const e = q * C.q, m = Math.exp(-e * 3.6), less = (q > 0 ? 2.2 : 0) + 7 * ramp(.05, .7, e), half = C.half * (1 - .5 * ramp(0, .5, e) - (q > 0 ? .12 : 0)), size = grown, dp = p.nicks / 100;
      return (r, th) => { const u = near(th, C.m) / half, t = (u + 1) / 2, ro = (C.ro + C.out * u * Math.abs(u) * (q > 0 ? 1 : .5)) * size * (q > 0 ? 1.07 : 1);
        if (t <= 0 || t >= 1) return Math.max(2, Math.hypot(r - ro, (Math.abs(u) - 1) * half * r) * .8);
        if (r > ro + 16) return r - ro; if (r < ro - C.w * size * m - 16) return ro - C.w * size * m - r; const w = C.w * size * m * (t < C.pk ? t / C.pk : (1 - t) / (1 - C.pk)) ** .62; const inner = ro - w * (1 - C.T(t) * .5 * dp) + less, outer = ro - C.O(t) * w * .3 * dp - less * .15;
        if (tone) return Math.max(r - (ro - w * mix(.36, .62, ramp(0, .5, e)) - C.O(t) * w * .3 * dp), inner + 1.2 - r);
        return Math.max(r - outer, inner - r); };
    };
    const turned = f => { const c = Math.cos(p.a), s = Math.sin(p.a); return (x, y) => f(x * c + y * s, y * c - x * s); };
    return { n: p.n, draw: d => {
      const white = [], pinkD = [], pinkL = [], dark = [];
      B.forEach((b, w) => {
        const D = d - b.at; if (D < 0) return; const nw = white.length, nd = pinkD.length, nl = pinkL.length; const grown = D >= F ? 1 : mix(.5, 1, F ? D / F : 1) * .98, q = Math.max(0, D - F) / Math.max(3, last - b.at - F);
        /* before it is full: one solid blade with a point for every arrowhead */
        if (D < F) { const As = [...b.A].sort((x, y) => x.a - y.a), P = []; const T = As.map(a => ({ a: ((a.a % TAU) + TAU) % TAU, L: a.L * grown * .98 })).sort((x, y) => x.a - y.a); if (T.length < 3) T.push({ a: (T[0].a + PI * .93) % TAU, L: b.A[0].L * grown * .6 }); if (T.length < 3) T.push({ a: (T[0].a + PI * 1.5) % TAU, L: b.A[0].L * grown * .35 }); T.sort((x, y) => x.a - y.a);
          T.forEach((t, i) => { const n = T[(i + 1) % T.length], da = ((n.a - t.a) % TAU + TAU) % TAU || TAU; P.push(pt(t.L, t.a)); if (da > 2.4) P.push(pt(b.k * p.reach * .13, t.a + da * .33), pt(b.k * p.reach * .16, t.a + da * .7)); else P.push(pt(Math.min(t.L, n.L) * .34, t.a + da * .5)); }); white.push(boxed(poly(P), P)); }
        else {
          b.A.forEach(A => { const life = q * 1.18; if (life < 1) white.push(arrow(A, q, 1)); });
          /* the middle: a disc eaten from one side, so a crescent stays and breaks */
          const h = b.hub; /* the bite is off to one side, so one horn is long and one short */ if (h.r > 3 && q < .62) { const e = 1 - Math.exp(-q * 9), [bx, by] = pt(h.r * mix(.6, .34, e), h.a), body = round(0, 0, h.r * mix(1, 1.08, Math.min(1, q * 9)), { seed: h.seed, nicks: 2, deep: .1, uneven: .1, s: 1.25, rot: h.a + 1 }), bite = round(bx, by, h.r * mix(.62, 1.0, e), { seed: h.seed2, nicks: 0, uneven: .08, s: 1.3, rot: h.a + .55 }), less = h.r * .3 * ramp(.1, .6, q); const gapB = pt(h.r * 1.1, h.a + PI - .75), gb = q > .3 ? h.r * mix(.25, .5, ramp(.3, .6, q)) : 0, gapA = pt(h.r * .95, h.a + PI + .55), gr = q > .2 ? h.r * mix(.42, .75, ramp(.2, .55, q)) : 0; white.push(cut(cut((x, y) => body(x, y) + less, bite), (x, y) => gr > 0 ? Math.min(Math.hypot(x - gapA[0], y - gapA[1]) - gr, gb ? Math.hypot(x - gapB[0], y - gapB[1]) - gb : FAR) : FAR)); } }
        b.Q.forEach(Q => { const G = D < F ? grown * .86 : 1; if (q >= 1) return; const c = Math.cos(Q.rot), s = Math.sin(Q.rot), K = Q.C.map(C => crescent(Q, C, q, G, 0)), KL = Q.C.map(C => crescent(Q, C, q, G, 1)), far = Q.r * 1.45, low = Math.min(...Q.C.map(C => (C.ro - Math.abs(C.out)) * G * .9 - C.w)), disc = D < F ? round(0, 0, Q.r * G * .95, { seed: 5, nicks: 4, deep: .12 }) : null;
          const at = L => (x, y) => { x -= Q.cx * G; y -= Q.cy * G; const r0 = Math.hypot(x, y); if (r0 > far + 14) return r0 - far; if (r0 < low - 14) return low - r0; const u = x * c + y * s, v = (y * c - x * s) / Q.sq, r = Math.hypot(u, v), th = Math.atan2(v, u) + Q.rot; let m = FAR; for (const f of L) { const z = f(r, th); if (z < m) m = z; } return m; };
          if (disc) { pinkD.push(shift(disc, Q.cx * G, Q.cy * G)); } else { pinkD.push(at(K)); pinkL.push(at(KL)); } });
        /* a later burst opens beside the first, not on top of it */
        if (w) for (const [L, from] of [[white, nw], [pinkD, nd], [pinkL, nl]]) for (let i = from; i < L.length; i++) L[i] = shift(L[i], b.ox, b.oy);
      });
      /* smoke: small behind the first drawings, full right after them, open from the start */
      if (sm > 4) { const e = ramp(F - 1, F + 1, d), q = ramp(F, last, d), less = .3 + 3.3 * ramp(.25, 1.02, q), wall = d <= F ? 200 : sm * mix(.3, .05, ramp(F + 1, F + 1 + (last - F) * .75, d) ** .8);
        if (d >= F) { const body = e < 1 ? cloud(e) : full, H = holes.map(h => { const k = ramp(h.at - 1, h.at + .8, d) * .84 + .16 * ramp(h.at, last + 2, d) ** .8; return k > 0 ? round(h.x * mix(.7, 1, e), h.y * mix(.7, 1, e), h.r * k * mix(.8, 1, e), { s: h.s, rot: h.rot, seed: h.seed, nicks: 0, uneven: .07 }) : 0; }).filter(Boolean);
          dark.push((x, y) => { let f = body(x, y); if (f > 12) return f; let a = -f, c = FAR; for (const b of H) { const v = b(x, y); f = smax(f, -v, sm * .13); if (v < a) { c = a; a = v; } else if (v < c) c = v; }
            /* what is left thins into strands: they run where two holes, or a hole and the outside, come close */
            const lump = .6 + .4 * Math.sin(x * wv[0] + wv[1]) * Math.sin(y * wv[2] + wv[3]) + .35 * Math.sin((x + y) * wv[4] + wv[5]); return Math.max(f, (c - a) * .5 - wall * Math.max(.12, lump)) + less; }); }
        const cu = ramp(F, F + 2.5, d), th = 1 - ramp(F + 1, last - 1, d) ** .7; nd.forEach(n => { const L = n.L * (d < F ? .62 : 1), P = along(16, t => { const r = L * mix(d <= F ? .1 : .5, 1, t) , b = cu * n.c * Math.max(0, t - .55) ** 2 * 5; return [...pt(r - cu * L * .12 * Math.max(0, t - .7) ** 2 * 10, n.a + b * .28), (d <= F ? n.w * (1 - t) ** 1.1 + .3 : n.w * (.25 + .75 * Math.abs(Math.cos(t * 5.2))) * th) - (d > F ? .9 * (1 - th) * 1.6 : 0)]; }); dark.push(line(P)); }); }
      const wb = [], pb = []; bits.forEach(b => { const k = ramp(b.at - 1, b.at, d) * (1 - ramp(b.at + 1, Math.max(b.at + 3, last * b.end + 2), d)); if (k > .05) (b.pink ? pb : wb).push(line([[b.c[0] - b.v[0] * .5, b.c[1] - b.v[1] * .5, .2], [b.c[0] - b.v[0] * .1 + b.v[1] * .12, b.c[1] - b.v[1] * .1 - b.v[0] * .12, b.w * 1.6 * k + .3], [b.c[0] + b.v[0] * .6, b.c[1] + b.v[1] * .6, .2]])); });
      const L = [], W0 = any([...white, ...wb]), tone = p.tones > 1; if (dark.length) L.push({ col: p.dark, f: turned(any(dark)), slack: 4 });
      if (pinkD.length || pb.length) L.push({ col: tone ? p.ringDark : p.ringLight, f: turned(any([...pinkD, ...pb])), slack: 9 }); if (tone && pinkL.length) L.push({ col: p.ringLight, f: turned(any(pinkL)), slack: 9 });
      if (white.length || wb.length) { L.push({ col: tone ? p.mid : p.light, f: turned(W0), glow: p.glowCol, slack: 2 }); if (tone) { /* the second tone lies on one side only, like a shadow, never as an even stroke */ const sh = p.shade / 100 * 9 * (d < F ? .6 : 1), sx = sh * .5, sy = -sh * .86 * side; L.push({ col: p.light, f: turned((x, y) => { const v = W0(x, y) + .5; return v > 3 ? v : Math.max(v, W0(x + sx, y + sy)); }), slack: 2 }); } }
      return L;
    } };
  }
});
}
