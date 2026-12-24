'use strict';
/* Drunk's effects, liquor. W is thick liquid (liquid.js), the rest are the water and healing drawings of the particle studio in the colors of liquor. bake.js puts them on sheets, public/fx/drunk.js plays them.
   Everything is drawn one way, to the right. The game turns it, lays it on the street or stretches it between two people.
   What goes round a body comes in two sheets: small is the half in front of them, big the half behind.
     drunkorb      Q while it flies, and how it ends
     drunkheal     a heal of Q on somebody: wisps that come loose round them
     drunktoss     W on its way, an arch from 0 to 400. drunkgulp: where it lands. drunkbuff: round them while it lasts
     drunkkick     E, as long and as wide as it hits
     drunkring     R goes out, a circle of 225 (played twice as big). drunkpool: under her while the ropes hold. drunkrope: a rope from 0 to 400. drunkbind: round whoever is tied, drunksplash: when they are hauled in
     drunkflick    her basic attack while it flies, drunkdrop: where it hits
     drunksick     round whoever has the poison of her other R
     drunktip      Tipsy, round her feet */
/* honey, not fire: a brown shadow and only a faint glow. What is clear does not glow at all, or it is not clear any more */
const BOOZE = { light: '#fff0b8', mid: '#f2a21c', dark: '#8f3f10', sparkCol: '#fff6d8', glowCol: '#6b380a', glowCol2: '#3a1a06', deep: '#7c3a10', wave: '#d98a1e' }, BAR = {}, pour = (id, f) => BAR[id] ||= f();
/* the thick liquor of W, E and the poison, more yellow than the rest */
const HONEY = { light: '#fff8d2', mid: '#ffc02a', dark: '#b45f0c', sparkCol: '#fff6d8', glowCol: '#7a4a08', glowCol2: '#3a2204', deep: '#9c5410', wave: '#e79a1c' };
/* what helps an ally is green: Q, and W once it is on them. The colors of the studio's healing orb */
const MINT = { light: '#f1ffd8', mid: '#2fe386', dark: '#0b7a72', sparkCol: '#fffbd0', glowCol: '#0a6a42', glowCol2: '#04261f', deep: '#07877c', wave: '#17cfae' };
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
const RINGS = [[1, 1, .5, .3, -2.9, 4.1, 0], [.74, .78, .74, -.7, .5, 3, 0], [.52, 1.12, .36, .95, 1.9, 2.5, .6], [.46, .6, .3, -.15, -.6, 2.8, .3], [.3, 1.2, .62, -.35, 3.4, 1.5, 1]]; // [how big, half width, half height, tilt, start, how far round, how late]
const bands = (id, seed, w, m = 26) => pour(id, () => { const g = dice(seed); return { A: RINGS.map(([v, x, y, psi, a, turn, at], i) => ({ v, x, y, c: Math.cos(psi), s: Math.sin(psi), a: a + g(-.2, .2), turn, at, w: w * v, q: gulp(g, i < 2 ? 4 : 2), off: mix(.6, 1, v) })), D: Array.from({ length: m }, (_, i) => { const o = RINGS[i % 5]; return { o: i % 5, r: g(.72, 1.35), a: o[4] + o[5] * g(0, 1.25), w: w * [.3, .19, .13, .22][i % 4], at: g(1.2, 4), life: g(6, 13) }; }) }; });
function bursting(d, o, R, last, C, fall = 26) { const [L, put] = board(), T = wet();
  const on = (s, t, r) => [(Math.cos(t) * s.x * s.c - Math.sin(t) * s.y * s.s) * r, (Math.cos(t) * s.x * s.s + Math.sin(t) * s.y * s.c) * r], open = t => [.42, .74, .93, 1][Math.min(3, Math.max(0, Math.floor(t)))] + Math.max(0, t - 3) * .008;
  for (const s of o.A) { const t = d - s.at, e = clamp((d - 2) / (last * s.off)); if (t < 0 || e >= 1) continue; const r = R * open(t);
    gush(u => { const [x, y] = on(s, s.a + s.turn * u + d * .05, r * mix(.86, 1.04, u)); return [x, y - fall * e * e, 1]; }, s.w, s.q, T, { from: e ** 1.3 * .55, to: [.5, .78, .94, 1][Math.min(3, Math.floor(t))], wear: e ** 1.25 * .93, age: d, plain: s.v < .4, spread: .8 + e * .7 }); }
  if (d < 2) { const r = R * [.44, .42][d], A = []; ribbon([[-r * .35, r * .15, r * .75], [r * .3, -r * .1, r * .95]], A); T.body.push(A); if (d) { const B = []; ribbon([[-r * .5, r * .3, 1], [-r * .1, r * .42, 5], [r * .5, r * .3, 1]], B); T.shine.push(B); } }
  for (const z of o.D) { const t = (d - z.at) / z.life; if (t <= 0 || t >= 1) continue; const s = o.A[z.o], a = z.a + t * .5, r = R * z.r * (.8 + .25 * (1 - (1 - t) ** 2)), [x, y] = on(s, a, r), [x2, y2] = on(s, a + .05, r), w = z.w * Math.sqrt(1 - t) * 1.15; bead(x, y - fall * t * t, Math.atan2(y2 - y, x2 - x), w * 4.2, w, T); }
  pourOut(put, T, C, { k: d < 2 ? 14 : 7 }); return L; }
function drunkgulp(d) { return bursting(d, bands('gulp', 4, 21), 100, 16, blend(HONEY, MINT, (d - 1) / 5)); }

/* W while it lasts: heavy gulps wind up round the ally one after another, a few big ones, and beads they lost on the way. The same way round and the same speed as the studio's healing over time */
const BUFF = { birth: 6, round: 36, last: 14, wide: 64, tall: 150 };
const gulps = (id, set, seed) => pour(id, () => { const g = dice(seed), { n, wide: R, tall: H, round: N, thick = 1 } = set; return Array.from({ length: n }, (_, i) => { const v = i % 3 === 0 ? 1 : i % 3 === 1 ? .62 : .4; return { v, at: Math.round((i + g(-.2, .2)) / n * N), a: i * 2.39996 + g(0, .4), turn: mix(2, 4.3, v) * g(.9, 1.1), r: R * g(.82, 1.12), y: H * (v === 1 ? .02 : g(.04, .34)), h: H * mix(.4, .78, v) * g(.9, 1.05), w: 15 * thick * mix(.4, 1, v), life: Math.round(mix(17, 27, v)), q: gulp(g, v === 1 ? 4 : 2), D: Array.from({ length: v === 1 ? 4 : 2 }, () => [g(.1, .9), g(-1.5, 1.5), g(.5, 1)]) }; }); });
function rising(d, big, O, B, C) { const [L, put] = board(), T = wet(), K = wet(), N = B.round, e = d - B.birth - N, t0 = ((d - B.birth) % N + N) % N;
  const go = (o, age, hurry = 1) => { const j = (age + 1) / o.life; if (j <= 0 || j >= 1) return; const path = u => { const t = o.a + o.turn * u, r = o.r * (1 + .1 * Math.sin(u * 4) - .3 * u * u); return [Math.cos(t) * r, Math.sin(t) * r * .38 + o.y + o.h * u ** 1.15, .95 + .2 * -Math.sin(t), -Math.sin(t)]; };
    const to = 1 - (1 - Math.min(1, j * 1.2)) ** 1.8, from = Math.max(clamp((j - .4) / .6) ** 1.2 * .7, to - .92); if (to - from < .03) return; gush(path, o.w * Math.min(1, .5 + j * 4) * hurry, o.q, T, { from, to, wear: clamp((j - .45) / .55) ** 1.4 * .9, age, back: K, spread: .7 + j * .7, stands: 1 });
    /* what it lost stays behind on its way and falls a little */
    for (const [u, side, s] of o.D) { const t = (j - u * .55 - .16) / .34; if (t <= 0 || t >= 1) continue; const [x, y, , z] = path(u * .7), [x2, y2] = path(u * .7 + .03), w = o.w * .24 * s * Math.sqrt(1 - t); bead(x + side * o.w * .5, y + side * o.w * .6 - 16 * t * t, Math.atan2(y2 - y, x2 - x), w * 4.4, w, z < 0 ? K : T); } };
  if (d < B.birth) go({ ...O[0], life: 25 }, d); else if (e < 0) for (const o of O) go(o, (t0 - o.at + N) % N); else for (const o of O.slice(0, 3)) go({ ...o, life: B.last }, e - (1 - o.v) * 3);
  pourOut(put, big ? K : T, C, { behind: big }); return L; }
function drunkbuff(d, { big }) { return rising(d, big, gulps('buff', { ...BUFF, n: 10 }, 4), BUFF, MINT); }
function drunkring(d) { const e = mixed('ring', 'hring', { seed: 6, wide: 225, tilt: 100, beams: 0, glitter: 0, wisps: 10, last: 14, clear: 100, width: 65 }); return d < e.n ? e.draw(d).filter(l => d > 2 || !(l.col === BOOZE.light && l.see)) : []; }
function drunkpool(d) { return mixed('pool', 'hpool', { seed: 4, wide: 130, tilt: 100, rises: 0, glitter: 0, round: 32, last: 10, clear: 90 }).draw(d).map(l => l.see === .6 ? { ...l, see: .28 } : l); }
function drunkbind(d, { big }) { return half(mixed('bind', 'regen', { seed: 5, round: 30, wisps: 6, tall: 50, wide: 60, width: 120, glitter: 0, aura: 0, ring: 0 }).draw(d), big); }
/* the poison gone bad: the same liquor, sour and murky */
function drunksick(d, { big }) { return half(mixed('sick', 'regen', { light: '#e6ec86', mid: '#8d9c1c', dark: '#363d0e', wave: '#6f7a1c', deep: '#363d0e', glowCol: '#3c440c', glowCol2: '#20260a', seed: 6, round: 40, wisps: 11, width: 135, tall: 135, wide: 58, glitter: 0, aura: 130, ring: 60 }).draw(d), big); }
function drunktip(d, { big }) { return half(mixed('tip', 'regen', { seed: 3, round: 32, wisps: 9, tall: 50, wide: 52, width: 120, glitter: 3, flares: 70, aura: 0, ring: 0 }).draw(d), big); }
function drunkdrop(d) { const e = mixed('drop', 'hsplash', { seed: 5, angle: 0, push: 70, size2: 66, wisps: 5, strands: 3, drops: 7, glitter: 2, flares: 60, last: 8, ball: 90 }); return d < e.n ? e.draw(d) : []; }

/* W on its way: one big gulp that is thrown in an arch. Its head is there after four drawings, then the tail follows it and breaks into beads */
function drunktoss(d) { const q = pour('toss', () => { const g = dice(12); return [gulp(g, 2), gulp(g, 1)]; }), [L, put] = board(), T = wet(), to = [.36, .7, .94, 1][Math.min(3, d)], from = [0, 0, .12, .28, .46, .62, .76, .87, .95][d] ?? 1;
  const arch = (y, k) => u => [400 * u, 250 * u * (1 - u) + y * Math.sin(Math.PI * u) + 5 * Math.sin(u * 8 + k), 1];
  if (to - from > .03) { gush(arch(2, 0), 21, q[0], T, { from, to, wear: clamp((d - 3) / 6) ** 1.5 * .7, age: d, spread: .7 }); if (d > 0 && d < 7) gush(arch(-23, 2), 9, q[1], T, { from: Math.min(.9, from + .05), to: to - .12, wear: clamp((d - 2) / 5) * .8, age: d }); }
  for (const [u, at, y, w] of [[.22, 2, -20, 5], [.4, 3, 26, 4], [.55, 4, -30, 6], [.72, 4, -18, 3.6], [.84, 5, -30, 4.6]]) { const t = (d - at) / 6; if (t > 0 && t < 1) bead(400 * u + 40 * t, 250 * u * (1 - u) + y * (.6 + t), Math.atan(250 * (1 - 2 * u) / 400) - .2, w * 3.8, w * Math.sqrt(1 - t), T); }
  pourOut(put, T, HONEY); return L; }

/* E: her foot hits the liquor and it shoots out ahead: one big jet, two middle ones and small ones that open to the width of the kick, with a round front that shoves. The front goes last, all is torn off from her side */
const KICK = 325, KICKW = 50;
function drunkkick(d) { const o = pour('kick', () => { const g = dice(21); return { S: [[0, 1, 27, 4], [1, .8, 15, 37], [-1, .68, 13, 40], [1, .5, 8, 50], [-1, .92, 8, 24], [-1, .4, 7, 54]].map(([s, l, w, y], i) => ({ s, l, w, y, S: strandsOf(g, i ? 3 : 6), k: g(0, TAU), at: i > 2 ? .6 : 0, off: [1.06, .74, .86, .5, .95, .42][i] })), D: Array.from({ length: 11 }, (_, i) => { const v = i % 4 === 0 ? 1 : i % 4 === 2 ? .55 : .32; return { x: KICK * g(.55, .98), y: KICKW * g(-.8, .8), a: g(-.45, .45), v, far: g(30, 95), at: g(2, 5), life: mix(5, 9, v) }; }) }; });
  const [L, put] = board(), T = [[], [], []], full = 3, k = Math.max(0, d + 1 - full) / 11, to = [.5, .84, 1][Math.min(2, d)], X = KICK * to;
  if (k < .75) { /* the sheet it pushes ahead: a clear tongue, opened from behind by one big round bite, so a moon is left at the front */
    const tongue = (w, x1) => (x, y) => { const cap = w * 1.5, h = x - (x1 - cap), u = clamp((x - 30) / Math.max(1, x1 - cap - 30)); return h > 0 ? (Math.hypot(h / 1.5, y) - w) * .7 : Math.max(Math.abs(y) - w * mix(.12, 1, u ** .8), 30 - x) * .9; }, bite = mix(20, X - 78, clamp(k * 1.8) ** .7), eaten = f => k ? less(less((x, y) => Math.max(f(x, y), bite - 30 - x), disc(bite, 9, mix(20, 84, clamp(k * 2.4)), 1)), disc(bite - 74, -30, mix(24, 74, clamp(k * 2.4)), 1)) : f, F = tongue(KICKW, X);
    put(BOOZE.wave, [eaten(F)], { see: .45, soft: 1 }); const q = mix(17, 2.5, clamp(k * 1.7)); put(BOOZE.light, [less(F, (x, y) => F(x + q, y + 3))].map(f => (x, y) => Math.max(f(x, y), X - 92 - x)), { glow: BOOZE.glowCol }); }
  if (d < 2) { put(BOOZE.mid, [disc(44, 0, [30, 38][d], 1)], { see: [1, .6][d] }); put(BOOZE.light, [disc(46, 0, [22, 17][d], 1)], { glow: BOOZE.glowCol }); }
  for (const s of o.S) { const off = clamp((k - .04) / (s.off - .04)), far = to - s.at * .2 * (d < 2 ? 1 : 0); if (off >= 1) continue; tones3(u => { const x = 34 + (KICK * s.l - 40) * u; return [x, s.s * s.y * Math.sin(clamp(u * 1.1) * Math.PI / 2) ** .8 + 5 * Math.sin(u * 5 + s.k) * (s.s ? 1 : 1.5), 1]; }, s.S, s.w * (1 - off ** 2 * .7), T, s.s < 0 ? -1 : 1, { from: off ** .9 * .95, to: far, heavy: .5, spread: .9 + off }); }
  const D = []; for (const z of o.D) { const t = (d - z.at) / z.life; if (t <= 0 || t >= 1) continue; const v = 1 - (1 - t) ** 2; D.push(drip(z.x + Math.cos(z.a) * z.far * v, z.y + Math.sin(z.a) * z.far * v, z.a, mix(12, 36, z.v) * (1 - t * .7), mix(2, 6, z.v) * (1 - t) ** .5, .2)); }
  showTones(put, T, D); return L; }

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
