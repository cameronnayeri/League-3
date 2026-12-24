'use strict';
/* Drunk's effects: the water and healing drawings of the particle studio in the colors of liquor. bake.js puts them on sheets, public/fx/drunk.js plays them.
   Everything is drawn one way, to the right. The game turns it, lays it on the street or stretches it between two people.
   What goes round a body comes in two sheets: small is the half in front of them, big the half behind.
     drunkwave     Q while it flies. (0, 0) is the middle of its front, because the game moves it
     drunkheal     a heal of Q on somebody: wisps that wind up round them
     drunktoss     W on its way, an arch from 0 to 400. drunksplash: where it lands. drunkbuff: round them while it lasts
     drunkkick     E, as long and as wide as it hits
     drunkring     R goes out, a circle of 225 (played twice as big). drunkpool: under her while the ropes hold. drunkrope: a rope from 0 to 400. drunkbind: round whoever is tied
     drunkflick    her basic attack while it flies, drunkdrop: where it hits
     drunksick     round whoever has the poison of her other R
     drunktip      Tipsy, round her feet */
/* honey, not fire: a brown shadow and only a faint glow. What is clear does not glow at all, or it is not clear any more */
const BOOZE = { light: '#fff0b8', mid: '#f2a21c', dark: '#8f3f10', sparkCol: '#fff6d8', glowCol: '#6b380a', glowCol2: '#3a1a06', deep: '#7c3a10', wave: '#d98a1e' }, BAR = {}, pour = (id, f) => BAR[id] ||= f();
const calm = L => L.map(l => (l.see ?? 1) < .8 ? { ...l, glow: undefined } : l);
const mixed = (id, key, set) => pour(id, () => { const e = Studio.make(key, { ...BOOZE, ...set }); return { ...e, draw: d => calm(e.draw(d)) }; });
/* the wisps in front are solid, all that lies behind the body is a bit see through */
const half = (L, back) => L.filter(l => ((l.see ?? 1) < 1) === !!back);
const showTones = (put, T, more = []) => { put(BOOZE.dark, [fb(T[0])], { glow: BOOZE.glowCol2 }); put(BOOZE.mid, [fb(T[1]), fb(more)], { glow: BOOZE.glowCol }); put(BOOZE.light, [fb(T[2])], { glow: BOOZE.glowCol }); };

const PACE = 34 /* 850 a second, her qFast */, FLY = 28;
function drunkwave(d) { const e = mixed('wave', 'hwave', { seed: 4, angle: 0, long: PACE * FLY, pace: PACE, wide: 185, life: 11, glitter: 14, drops: 16 }); if (d >= e.n) return []; const x0 = PACE * Math.min(d + 1, FLY) - PACE * FLY / 2; return e.draw(d).map(l => ({ ...l, f: (x, y) => l.f(x + x0, y) })); }
function drunkheal(d, { big }) { const e = mixed('heal', 'mend', { seed: 4, tall: 185, wide: 66, column: 80 }); return d < e.n ? half(e.draw(d), big) : []; }
function drunksplash(d) { const e = mixed('splash', 'hsplash', { seed: 4, angle: 90, size2: 105, ball: 110 }); return d < e.n ? e.draw(d) : []; }
function drunkbuff(d, { big }) { return half(mixed('buff', 'regen', { seed: 4, round: 36, wisps: 12, width: 150, tall: 165, wide: 56, glitter: 6, aura: 70, ring: 90 }).draw(d), big); }
function drunkring(d) { const e = mixed('ring', 'hring', { seed: 6, wide: 225, tilt: 100, beams: 0, glitter: 0, wisps: 10, last: 14, clear: 100, width: 65 }); return d < e.n ? e.draw(d).filter(l => d > 2 || !(l.col === BOOZE.light && l.see)) : []; }
function drunkpool(d) { return mixed('pool', 'hpool', { seed: 4, wide: 130, tilt: 100, rises: 0, glitter: 0, round: 32, last: 10, clear: 90 }).draw(d).map(l => l.see === .6 ? { ...l, see: .28 } : l); }
function drunkbind(d, { big }) { return half(mixed('bind', 'regen', { seed: 5, round: 30, wisps: 6, tall: 50, wide: 60, width: 120, glitter: 0, aura: 0, ring: 0 }).draw(d), big); }
/* the poison gone bad: the same liquor, sour and murky */
function drunksick(d, { big }) { return half(mixed('sick', 'regen', { light: '#e6ec86', mid: '#8d9c1c', dark: '#363d0e', wave: '#6f7a1c', deep: '#363d0e', glowCol: '#3c440c', glowCol2: '#20260a', seed: 6, round: 40, wisps: 11, width: 135, tall: 135, wide: 58, glitter: 0, aura: 130, ring: 60 }).draw(d), big); }
function drunktip(d, { big }) { return half(mixed('tip', 'regen', { seed: 3, round: 32, wisps: 9, tall: 50, wide: 52, width: 120, glitter: 3, flares: 70, aura: 0, ring: 0 }).draw(d), big); }
function drunkdrop(d) { const e = mixed('drop', 'hsplash', { seed: 5, angle: 0, push: 70, size2: 66, wisps: 5, strands: 3, drops: 7, glitter: 2, flares: 60, last: 8, ball: 90 }); return d < e.n ? e.draw(d) : []; }

/* W on its way: a gulp that is thrown in an arch. Its head is there after four drawings, then the tail follows it */
function drunktoss(d) { const o = pour('toss', () => { const g = dice(9); return [[1, 17, 0], [.55, 8, 9], [.4, 6, -10]].map(([v, w, y], i) => ({ w, y, S: strandsOf(g, i ? 3 : 5), lag: i * .07, k: g(0, TAU) })); }), [L, put] = board(), T = [[], [], []];
  for (const s of o) { const to = [.34, .68, .92, 1][Math.min(3, d)] - s.lag, from = Math.max(0, [0, 0, .16, .34, .52, .68, .81, .91, .97][d] ?? 1); if (to - from > .03) tones3(u => [400 * u, 62 * 4 * u * (1 - u) + s.y * Math.sin(Math.PI * u) + 4 * Math.sin(u * 9 + s.k), 1], s.S, s.w, T, -1, { from, to, heavy: .7, spread: 1.1 }); }
  const D = []; for (const [u, at, y] of [[.3, 2, -26], [.52, 3, -34], [.72, 3, -22], [.86, 5, -30]]) { const t = (d - at) / 6; if (t > 0 && t < 1) D.push(drip(400 * u, 248 * u * (1 - u) + y * t * 2, -1.2, 17 * (1 - t * .6), 4 * (1 - t) ** .5, .2)); }
  showTones(put, T, D); return L; }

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
