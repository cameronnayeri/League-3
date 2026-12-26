'use strict';
/* Drunk's effects, liquor. W is thick liquid (liquid.js), the rest are the water and healing drawings of the particle studio in the colors of liquor. bake.js puts them on sheets, public/fx/drunk.js plays them.
   Everything is drawn one way, to the right. The game turns it, lays it on the street or stretches it between two people.
   What goes round a body comes in two sheets: small is the half in front of them, big the half behind.
     drunkorb      Q while it flies, and how it ends
     drunkheal     a heal of Q on somebody: wisps that come loose round them
     drunktoss     W on its way, an arch from 0 to 400. drunkgulp: where it lands. drunkbuff: round them while it lasts
     drunkkick     E is in kick.js. On whoever it hits: drunkthump, the splash of her basic attack a bit bigger. The street under them: skid.js
     drunkring     R goes out, a circle of 225 (played twice as big). drunkpool: under her while the ropes hold. drunkrope: a rope from 0 to 400. drunkbind: round whoever is tied, drunksplash: when they are hauled in
     drunkflick    her basic attack while it flies, drunkdrop: where it hits
     the poison of her R is in venom.js
     drunktip      Tipsy, round her feet */
/* honey, not fire: a brown shadow and only a faint glow. What is clear does not glow at all, or it is not clear any more */
const BOOZE = { light: '#fff0b8', mid: '#f2a21c', dark: '#8f3f10', sparkCol: '#fff6d8', glowCol: '#6b380a', glowCol2: '#3a1a06', deep: '#7c3a10', wave: '#d98a1e' }, BAR = {}, pour = (id, f) => BAR[id] ||= f();
/* the thick liquor of W, E and the poison, more yellow than the rest */
const HONEY = { light: '#fff8d2', mid: '#ffc02a', dark: '#b45f0c', sparkCol: '#fff6d8', glowCol: '#7a4a08', glowCol2: '#3a2204', deep: '#9c5410', wave: '#e79a1c' };
/* what helps an ally is green: Q, and W once it is on them. The colors of the studio's healing orb */
const MINT = { light: '#f1ffd8', mid: '#2fe386', dark: '#0b7a72', sparkCol: '#fffbd0', glowCol: '#0a6a42', glowCol2: '#04261f', deep: '#07877c', wave: '#17cfae' };
/* W alone shines: the same colors with more light around them. The yellow one stays dim, or the drink burns */
const SIP = { ...HONEY, glowCol: '#96660e', glowCol2: '#4a2e06' }, DEW = { ...MINT, glowCol: '#1fc070', glowCol2: '#0c5c3c' };
/* sparkles for W, the ones of the studio's healing sparkles: one big, a few middle, many tiny, each opens at once, gets slim and leaves a sliver. Z: from glints(). Half of them gold, half green, so W keeps both its colors. round: they come again after so many drawings */
const glints = (id, seed, n, top, last, where) => pour(id, () => sprinkle({ glitter: n, mix: 15, flares: 100, twinkle: last }, dice(seed), top, where));
const twinkling = (put, Z, d, { round, keep = () => 1, k = 1 } = {}) => { const li = [[], []], mi = []; Z.forEach((z, i) => { if (!keep(z, i)) return; const e = round ? ((d - z.born) % round + round) % round : d - z.born; shine({ ...z, r: z.r * k }, z.born + e, li[i % 2], mi, .13); }); put('#7dffb4', [fb(mi)], { glow: '#1fc070' }); put('#fff7c0', [fb(li[0])], { glow: '#c89018' }); put('#f4ffe6', [fb(li[1])], { glow: '#22d07c' }); };
/* a soft light with no edge, behind the liquid */
const haze = (put, x, y, w, h, see, col) => { if (see > .01) put(col, [disc(x, y, w, h / w)], { see, soft: w * .9, glow: col, air: 1 }); };
const calm = L => L.map(l => (l.see ?? 1) < .8 ? { ...l, glow: undefined } : l);
const mixed = (id, key, set) => pour(id, () => { const e = Studio.make(key, { ...BOOZE, ...set }); return { ...e, draw: d => calm(e.draw(d)) }; });
/* the wisps in front are solid, all that lies behind the body is a bit see through */
const half = (L, back) => L.filter(l => ((l.see ?? 1) < 1) === !!back);
const showTones = (put, T, more = []) => { put(BOOZE.dark, [fb(T[0])], { glow: BOOZE.glowCol2 }); put(BOOZE.mid, [fb(T[1]), fb(more)], { glow: BOOZE.glowCol }); put(BOOZE.light, [fb(T[2])], { glow: BOOZE.glowCol }); };

/* Q: the healing orb of the studio in its own green. The soft aura is exactly as wide as she heals, 90 to each side */
const LEAF = { light: '#f6ffe0', mid: '#2cf08c', dark: '#0c86a8', sparkCol: '#fffbd0', spark2: '#8dffe0', wave: '#17cfae', deep: '#07877c', glowCol: '#0c8a54', glowCol2: '#065060' };
function drunkorb(d) { const e = mixed('orb', 'horb', { ...LEAF, seed: 3, radius: 50, aura: 180, auraSee: 170, clear: 45, round: 36, last: 13, burst: 90, glitter: 8 }); d += 3; /* it is there at once */ return d < e.n ? e.draw(d) : []; }
/* on everybody it heals: the same wisps come loose round them, the way the orb itself ends */
function drunkheal(d) { const e = mixed('heal', 'horb', { ...LEAF, seed: 5, radius: 33, aura: 190, auraSee: 130, wisps: 0, inside: 0, bolt: 0, round: 24, last: 16, burst: 100, arms: 7, width: 125, drops: 12, glitter: 12 }); d += 32; return d < e.n ? e.draw(d) : []; }
/* where a rope pulls somebody in */
function drunksplash(d) { const e = mixed('splash', 'hsplash', { seed: 4, angle: 90, size2: 105, ball: 110 }); return d < e.n ? e.draw(d) : []; }

/* where the drink lands: one fat lump that opens into a few broad bands. Every band runs on its own tilted ring, all the same way round, and they wear down to ovals that still lie on those rings. Yellow when it hits, green once it belongs to the ally */
const RINGS = [[1, 1, .5, .3, -2.9, 4.1, 0], [.74, .78, .74, -.7, .5, 3, 0], [.52, 1.1, .4, .5, 1.9, 2.5, .6], [.46, .6, .3, -.15, -.6, 2.8, .3], [.3, 1.2, .62, -.35, 3.4, 1.5, 1]]; // [how big, half width, half height, tilt, start, how far round, how late]
const bands = (id, seed, w, m = 26) => pour(id, () => { const g = dice(seed); return { A: RINGS.map(([v, x, y, psi, a, turn, at], i) => ({ v, x, y, c: Math.cos(psi), s: Math.sin(psi), a: a + g(-.2, .2), turn, at, w: w * v, q: gulp(g, i < 2 ? 4 : 2), off: mix(.6, 1, v) })), D: Array.from({ length: m }, (_, i) => { const o = RINGS[i % 5]; return { o: i % 5, r: g(.72, 1.35), a: o[4] + o[5] * g(0, 1.25), w: w * [.3, .19, .13, .22][i % 4], at: g(1.2, 4), life: g(6, 13) }; }) }; });
/* it weighs something: first the lump squashes and sinks on whoever it hits, then the bands swing out, slower and slower, hang there, sag in the middle and come down faster and faster */
function bursting(d, o, R, last, C, fall = 175) { const [L, put] = board(), T = wet(), on = (s, t, r) => [(Math.cos(t) * s.x * s.c - Math.sin(t) * s.y * s.s) * r, (Math.cos(t) * s.x * s.s + Math.sin(t) * s.y * s.c) * r], out = t => t <= 0 ? .3 : 1 - .7 * (1 - Math.min(1, t / 8)) ** 2.4;
  for (const s of o.A) { const t = d - 1 - s.at * 2, e = clamp((d - 4.5) / (last * mix(.72, 1, s.off))); if (t < 0 || e >= 1) continue; const r = R * out(t), go = 1 - (1 - Math.min(1, (t + 1.5) / 8)) ** 2, drop = fall * e ** 1.75 * mix(1.15, 1, s.v), sag = 22 * s.v * s.v * Math.sin(Math.PI * e) ;
    gush(u => { const [x, y] = on(s, s.a + s.turn * u + 1.1 * go + .7 * e, r * mix(.86, 1.04, u)); const h = y - drop - sag * Math.sin(Math.PI * u) ** 2, low = -84 + y * .3; /* it lands round the feet and stays a flat ring on the street */ return [x * (1 + .12 * e * e), h < low + 14 ? smin(-h, -low, 14) * -1 : h, 1]; }, s.w * mix(1.12, 1, go), s.q, T, { from: e ** 2 * .5, to: mix(.3, 1, go), wear: e ** 2.2 * .95, age: d * .6, plain: s.v < .4, spread: .7 + e * .6 }); }
  if (d < 5) { const [w, h, y] = [[.4, .42, .06], [.56, .36, -.08], [.62, .32, -.17], [.52, .26, -.26], [.36, .18, -.36]][d], A = [], B = []; ribbon([[-R * w * .55, R * (y - .02), R * h * .75], [-R * w * .1, R * (y + .05), R * h], [R * w * .55, R * (y - .03), R * h * .82]], A); T.body.push(A); if (d < 4) { ribbon([[-R * w * .6, R * (y + h * .45), 1], [-R * w * .1, R * (y + h * .7), 5.5], [R * w * .5, R * (y + h * .42), 1]], B); T.shine.push(B); } }
  for (const z of o.D) { const t = (d - z.at * 1.6) / (z.life * 1.7); if (t <= 0 || t >= 1) continue; const s = o.A[z.o], r = R * z.r * (.72 + .34 * (1 - (1 - Math.min(1, t * 2)) ** 2)), a = z.a + .8 * (1 - (1 - t) ** 2), [x, y] = on(s, a, r), [x2, y2] = on(s, a + .03, r), f = 95 * t ** 2.2, w = z.w * (1 - t ** 4) * 1.1; bead(x, y - f, Math.atan2(y2 - y - 9 * t, x2 - x), w * 4, w, T); }
  pourOut(put, T, C, { k: d < 4 ? 14 : 7 }); return L; }
/* slim bands, so the friend stays the main thing, and the sparkles come out of them as they open and hang in the air when the liquid has gone down */
function drunkgulp(d) { const C = blend(SIP, DEW, (d - 2) / 7), [L, put] = board(); haze(put, 0, -8, 74, 80, .3 * Math.min(1, (d + 1) / 3) * clamp(1 - (d - 5) / 13), C.glowCol); L.push(...bursting(d, bands('gulp', 4, 10, 18), 80, 21, C));
  twinkling(put, glints('gulpglint', 9, 16, 27, 11, (i, g) => { const a = g(0, TAU), q = i ? g(.45, 1.12) : .7; return i ? [Math.cos(a) * 84 * q, Math.sin(a) * 74 * q + 14, 2 + q * 5 + g(0, 9)] : [46, 44, 4]; }), d); return L; }

/* W while it lasts: heavy gulps wind up round the ally one after another, a few big ones, and beads they lost on the way. They are heavy: each one is flung up, gets slower and slower and fatter, hangs there with its middle sagging, and then drops faster and faster down to the street. Its end always follows late */
const BUFF = { birth: 8, round: 58, last: 18, wide: 65, tall: 150 };
const gulps = (id, set, seed) => pour(id, () => { const g = dice(seed), { n, wide: R, tall: H, round: N, thick = 1 } = set; return Array.from({ length: n }, (_, i) => { const v = i % 3 === 0 ? 1 : i % 3 === 1 ? .62 : .4; return { v, at: Math.round((i + g(-.2, .2)) / n * N), a: i * 2.39996 + g(0, .4), turn: mix(2, 4.3, v) * g(.9, 1.1), r: R * g(.82, 1.12), y: H * (v === 1 ? .02 : g(.04, .34)), h: H * mix(.4, .78, v) * g(.9, 1.05), w: 15 * thick * mix(.4, 1, v), life: Math.round(mix(30, 46, v)), q: gulp(g, v === 1 ? 4 : 2), D: Array.from({ length: v === 1 ? 4 : 2 }, () => [g(.1, .9), g(-1.5, 1.5), g(.5, 1)]) }; }); });
function rising(d, big, O, B, C) { const [L, put] = board(), T = wet(), K = wet(), N = B.round, e = d - B.birth - N, t0 = ((d - B.birth) % N + N) % N;
  for (const o of O) { let age = ((d < B.birth ? 0 : e < 0 ? t0 : N - 1) - o.at + N * 2) % N; if (age + 1 >= o.life) continue; if (d < B.birth) age *= (d + 1) / (B.birth + 1); if (e >= 0) age += (o.life - age) * ((e + 1) / B.last) ** 1.25; const j = (age + 1) / o.life; if (j >= 1) continue;
    /* how far the head is: quick, then nearly still. The end comes after it */
    const head = 1 - (1 - Math.min(1, j / .62)) ** 2.6, tail = .74 * clamp((j - .12) / .7) ** 1.35, from = Math.max(tail, head - .92); if (head - from < .03) continue;
    const drop = clamp((j - .5) / .5), hang = Math.sin(Math.PI * clamp((j - .25) / .75)), path = u => { const t = o.a + o.turn * u + .35 * j, r = o.r * (1 + .1 * Math.sin(u * 4) - .3 * u * u), s = Math.sin(t) * r * .38; return [Math.cos(t) * r, Math.max(s - 2, s + o.y + o.h * u ** 1.15 - 150 * drop ** 2.2 * (1.2 - .5 * u) - 16 * o.v * hang * Math.sin(Math.PI * clamp((u - from) / (head - from))) ** 2), .95 + .2 * -Math.sin(t), -Math.sin(t)]; };
    gush(path, o.w * Math.min(1, .5 + j * 6) * (.92 + .2 * hang), o.q, T, { from, to: head, wear: clamp((j - .6) / .4) ** 1.6 * .92, age: age * .5, back: K, spread: .7 + j * .6, stands: 1 });
    /* drops let go while it hangs and fall straight down, slow first and then fast */
    for (const [u, side, z] of o.D) { const t = (j - .3 - u * .25) / .4; if (t <= 0 || t >= 1) continue; const [x, y, , front] = path(u * .7), w = o.w * .25 * z * Math.min(1, t * 6), Y = y - o.w * .7 - 110 * t * t; if (Y > -14) bead(x + side * o.w * .4, Y, -Math.PI / 2, w * (2.2 + 3.6 * t), w * (1 - t * .3), front < 0 ? K : T); } }
  pourOut(put, big ? K : T, C, { behind: big }); return L; }
/* seven slim strands. Every third sparkle is behind the friend, and no new ones come once it ends */
function drunkbuff(d, { big }) { const B = BUFF, N = B.round, [L, put] = board(), e = d - B.birth - N, on = Math.min(1, (d + 1) / B.birth) * clamp(1 - e / B.last); if (big) haze(put, 0, 66, 58, 84, .2 * on, DEW.glowCol); L.push(...rising(d, big, gulps('buff', { ...B, n: 7, thick: .62 }, 4), B, DEW));
  const Z = glints('buffglint', 21, 34, 23, 14, (i, g) => { const y = 16 + 146 * g() ** .85, x = g(-1, 1); return [Math.sign(x) * mix(20, 72, Math.abs(x)), y, g(0, N)]; });
  twinkling(put, Z, d - B.birth, { round: N, k: d < B.birth ? on : 1, keep: (z, i) => { if ((i % 3 === 1) !== !!big) return 0; const at = ((d - B.birth - z.born) % N + N) % N; return e < 0 || at > e; } }); return L; }
function drunkring(d) { const e = mixed('ring', 'hring', { seed: 6, wide: 225, tilt: 100, beams: 0, glitter: 0, wisps: 10, last: 14, clear: 100, width: 65 }); return d < e.n ? e.draw(d).filter(l => d > 2 || !(l.col === BOOZE.light && l.see)) : []; }
function drunkpool(d) { return mixed('pool', 'hpool', { seed: 4, wide: 130, tilt: 100, rises: 0, glitter: 0, round: 32, last: 10, clear: 90 }).draw(d).map(l => l.see === .6 ? { ...l, see: .28 } : l); }
function drunkbind(d, { big }) { return half(mixed('bind', 'regen', { seed: 5, round: 30, wisps: 6, tall: 50, wide: 60, width: 120, glitter: 0, aura: 0, ring: 0 }).draw(d), big); }
function drunktip(d, { big }) { return half(mixed('tip', 'regen', { seed: 3, round: 32, wisps: 9, tall: 50, wide: 52, width: 120, glitter: 3, flares: 70, aura: 0, ring: 0 }).draw(d), big); }
function drunkdrop(d) { const e = mixed('drop', 'hsplash', { seed: 5, angle: 0, push: 70, size2: 66, wisps: 5, strands: 3, drops: 7, glitter: 2, flares: 60, last: 8, ball: 90 }); return d < e.n ? e.draw(d) : []; }
/* the same splash for whoever her E lands on, a bit bigger. Drawn at its own size, so it is as sharp */
function drunkthump(d) { const e = mixed('thump', 'hsplash', { seed: 5, angle: 0, push: 80, size2: 98, wisps: 6, strands: 4, drops: 9, glitter: 2, flares: 60, last: 8, ball: 100 }); return d < e.n ? e.draw(d) : []; }

/* W on its way: one heavy gulp that is thrown in a high arch. It is quick when it leaves her cup, slows down toward the top, where it gathers, and falls onto the ally. It is there after a quarter of a second, then the tail follows and breaks into beads. 60 drawings a second: d counts them, t is the same in drawings of 25 a second */
const way = (L, t) => { t = clamp(t / (L.length - 1)) * (L.length - 1); const i = Math.min(L.length - 2, Math.floor(t)); return mix(L[i], L[i + 1], t - i); };
function drunktoss(n) { const d = n * 25 / 60, q = pour('toss', () => { const g = dice(12); return [gulp(g, 2), gulp(g, 1)]; }), [L, put] = board(), T = wet(), to = way([.12, .3, .45, .58, .71, .84, .96, 1], d), from = way([0, 0, 0, .05, .16, .32, .48, .63, .76, .87, .95, 1], d);
  const arch = (y, k) => u => [400 * u, 400 * u * (1 - u) + y * Math.sin(Math.PI * u) + 5 * Math.sin(u * 8 + k), 1], fat = way([.8, .9, 1, 1.12, 1.18, 1.14, 1.05, 1], d);
  if (to - from > .03) { gush(arch(2, 0), 13.5 * fat, q[0], T, { from, to, wear: clamp((d - 6) / 5) ** 1.5 * .7, age: d, spread: .7 }); if (d > .8 && d < 9.6) gush(arch(-16, 2), 5.5 * clamp((d - .8) / 1.5) * clamp((9.6 - d) / 1.2), q[1], T, { from: Math.min(.9, from + .05), to: Math.max(from + .06, to - .1), wear: clamp((d - 4) / 6) * .8, age: d }); }
  for (const [u, at, w] of [[.2, 3, 5], [.36, 4, 4], [.5, 6, 6], [.68, 7, 3.6], [.82, 8, 4.6]]) { const t = (d - at) / 9; if (t > 0 && t < 1) bead(400 * u + 34 * t, 400 * u * (1 - u) - 24 - 120 * t * t, Math.atan2(400 * (1 - 2 * u) * .3 - 240 * t, 90), w * .75 * (3 + 2 * t), w * .75 * (1 - t ** 3), T); }
  pourOut(put, T, SIP); /* sparkles stay behind along its way */
  twinkling(put, glints('tossglint', 6, 10, 20, 8, (i, g) => { const u = i ? g(.12, .92) : .5; return [400 * u, 400 * u * (1 - u) + (i ? g(-24, 24) : 16), 1 + u * 6 + g(0, 2)]; }), d); return L; }

/* R: strands of liquor wound round each other. The winding and the thick places run toward her all the time, because she drinks them in. The end: it snaps off centre and both halves draw back */
const ROPE = { birth: 4, round: 20, last: 7 };
function drunkrope(d) { const [L, put] = board(), T = [[], [], []], e = d - ROPE.birth - ROPE.round, ph = TAU * (((d - ROPE.birth) % ROPE.round + ROPE.round) % ROPE.round) / ROPE.round, to = d < ROPE.birth ? [.36, .7, .93, 1][d] : 1, gap = e < 0 ? 0 : 1 - (1 - (e + 1) / ROPE.last) ** 1.6, mid = .56;
  /* [which way it winds, how far out, how thick, turns over the whole rope, start] */
  for (const [s, y, w, n, a] of [[1, 7, 9, 2, 0], [-1, 11, 4.4, 3, 1.3], [1, 15, 2.2, 1, 3.6]]) { const P = [[], [], []], N = 90; for (let i = 0; i <= N; i++) { const u = i / N, end = Math.sin(Math.PI * clamp(u * .94 + .03)) ** .55, t = TAU * n * u + s * a + ph; let r = w * (.62 + .38 * Math.sin(TAU * (n + 1) * u + ph * 2 + a)) + (w > 5 ? 6.5 * Math.exp(-((((u + ph / TAU + .1) % .5 - .25) / .035) ** 2)) : 0);
        if (u > to) r = 0; else if (u > to - .1 && to < 1) r *= (to - u) / .1; if (gap) { const off = (u < mid ? (mid - u) / mid : (u - mid) / (1 - mid)) - gap; r *= clamp(off * 7) * (1 - gap * .5); }
        const loose = gap ? gap * 34 * Math.sin(u * 9 + a) * end : 0, x = 400 * u, Y = s * y * end * Math.sin(t) + 5 * end * Math.sin(TAU * u + ph) + loose; P[0].push([x + 1, Y - r * .45, r]); P[1].push([x, Y, r]); P[2].push([x, Y + r * .28, w > 4 ? r * .5 : 0]); }
      P.forEach((q, i) => ribbon(q, T[i])); }
  showTones(put, T); return L; }

/* the basic attack: a flick out of her cup. Round and heavy in front, thin strands behind, and it swings a little while it flies */
function drunkflick(d) { const o = pour('flick', () => { const g = dice(3); return [strandsOf(g, 5), strandsOf(g, 3)]; }), [L, put] = board(), T = [[], [], []], ph = TAU * d / 8, k = Math.max(0, d - 7) / 3;
  tones3(u => [-112 + 122 * u, (1 - u) * 13 * Math.sin(u * 4 + ph), 1], o[0], 13 * (1 - k * .6), T, 1, { heavy: 1, from: k * .8, spread: .8 }); tones3(u => [-120 + 84 * u, 11 + (1 - u) * 11 * Math.sin(u * 5 + ph + 2), 1], o[1], 6 * (1 - k), T, -1, { heavy: .8, from: k * .9 });
  const q = d % 8, D = [drip(-52 - q * 9, -13 - q * 1.5, .15, 15 - q, 3.4 - q * .3), drip(-34 - ((q + 4) % 8) * 9, 12 + ((q + 4) % 8), -.2, 12, 2.6)]; showTones(put, T, k ? [] : D); return L; }
