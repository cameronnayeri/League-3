'use strict';
/* The cast of Drunk's poison R, drawn at the size it has in the game: 450 units to every side. It needs liquid.js.
   After the storm waves in Ponyo (sakugabooru 120476, 15 to 20 s and 72 to 76 s):
     1. big means many waves, not one large drawing. Small ones rise round her first, then middle ones, then the tall ones at the edge. Every one rises on its own spot, hangs, tips over and crashes. Nothing is made larger from one drawing to the next
     2. a wave has a dark hollow side with ribs that run up to the crest, a lighter back, thick foam along the crest and fingers of foam that fly off it
     3. where it crashes a second splash goes up, and the foam lies there as lace that tears
   drunkflood: small is the waves nearer to the camera, which stand in front of people, big is all the rest and the sheet of liquor on the street.
   The first 12 drawings are shown for one step of 25 a second, the others for two, as heavy things are animated (show in bake.js) */
const SURGE = { back: '#f4a81a', lit: '#ffcf3d', face: '#b9620d', rib: '#7c3a08', foam: '#fff4cd', shade: '#f7c35a', film: '#dd8f12', deep: '#b2660e', glow: '#5c3a06' };
const TILT = .829, RISE = .56, LOW = .7 /* how much of its height in WAVES a wave gets: they lean outward more than they go up */; // how long a step up the street and a step into the air look from the camera
const tickOf = i => (i < 12 ? i : 12 + (i - 12) * 2);
const at3 = (a, r, h) => [r * Math.cos(a), r * Math.sin(a) * TILT + h * RISE];
/* [angle in degrees, half of its width in radians, how far out, how high, when]. 270 is toward the camera */
const WAVES = [
  [205, .85, 108, 92, -1], [325, .75, 100, 78, 0], [82, .95, 112, 100, -1],
  [18, .5, 236, 104, 2], [128, .56, 244, 126, 3], [236, .6, 232, 108, 2], [297, .36, 262, 84, 4], [72, .3, 270, 82, 4],
  [346, .4, 372, 132, 4], [47, .42, 366, 156, 5], [98, .33, 384, 118, 7], [158, .42, 370, 148, 4], [211, .38, 376, 150, 3], [262, .45, 364, 136, 6], [309, .29, 388, 104, 8]];
let SURF = null;
const surf = () => (SURF ||= WAVES.map(([deg, half, r, H, s], i) => { const g = dice(70 + i), long = half * r * 2, nF = Math.round(long / 46) + 2, nB = Math.round(long / 17) + 3;
  return { a: deg * Math.PI / 180, half, r, H, s, big: H / 150, p: g(0, TAU), q: g(0, TAU), skew: g(-.3, .3),
    fingers: Array.from({ length: nF }, (_, j) => ({ u: mix(-.78, .78, (j + g(.1, .9)) / nF), l: [1, .5, .75, .38][j % 4] * g(.8, 1.2), w: [8.5, 5, 6.5, 4][j % 4], k: g(-.6, .6), at: g(0, 2) })),
    foam: Array.from({ length: nB }, (_, j) => ({ u: mix(-.9, .9, (j + g(0, 1)) / nB), r: [13, 7.5, 10, 6, 11.5, 8][j % 6] * g(.8, 1.2), o: g(-.5, 1), run: g(4, 44), at: g(0, 2.5), off: g(.55, 1) })),
    crash: Array.from({ length: Math.round(long / 40) + 2 }, (_, j) => ({ u: g(-.75, .75), l: [1, .45, .7][j % 3] * g(.8, 1.15), w: [9, 5, 7][j % 3], k: g(-.7, .7), at: g(0, 2) })),
    peak: g(-.42, .42), lean: g() < .5 ? -1 : 1,
    ribs: Array.from({ length: Math.round(long / 58) + 2 }, (_, j, n = Math.round(long / 58) + 2) => ({ u: mix(-.8, .8, (j + g(.05, .95)) / n), w: [6, 2.8, 4.2, 2.4, 3.4][j % 5] * g(.8, 1.2), a: [0, .3, .12, .5][j % 4] * g(.6, 1.2), b: [.96, .8, .6, .97][j % 4], k: g(.22, .6) })),
    drops: Array.from({ length: Math.round(long / 38) }, (_, j) => ({ u: g(-.8, .8), v: g(8, 24), up: g(9, 21), side: g(-6, 6), w: [6.5, 3.6, 4.8, 3][j % 4], at: j % 2 ? g(1, 3.5) : g(6.8, 8.6) })) }; }));
/* one wave, t steps after its start. put gets its layers in the order they lie over each other */
function wave(w, t, put) { if (t < 0 || t > 30) return;
  const near = Math.sin(w.a) < 0, up = [.42, .8, .96][Math.floor(t)] ?? 1, fall = clamp((t - 4.3) / 5.2) ** 1.9, tip = .22 * up + .78 * clamp((t - 1.5) / 7.5) ** 1.3, R = w.r + 26 * ease(t / 9), H = w.H * LOW * up * (1 - fall), gone = clamp((t - 7.4) / 6), N = 34;
  const hill = u => { const v = u < w.peak ? (u - w.peak) / (1 + w.peak) : (u - w.peak) / (1 - w.peak); return Math.max(0, 1 - Math.abs(v) ** 1.75) ** .95; }, bump = u => 1 + .15 * Math.sin(u * 5 + w.p + t * .12) + .11 * Math.sin(u * 11 + w.q - t * .1);
  const ang = u => w.a + w.half * u, crest = (u, k = 1) => { const e = hill(u); return at3(ang(u), R + 66 * w.big * tip * e * k, H * e * bump(u) * k); };
  const foot = u => at3(ang(u), R + (14 + 30 * tip) * w.big * hill(u), 0), heel = u => at3(ang(u), R - (62 - 20 * gone) * w.big * (.25 + .75 * hill(u)) * (1 - u ** 8) * (1 + .42 * Math.sin(u * 7 + w.q) + .24 * Math.sin(u * 15 + w.p)), 0);
  const band = (A, B) => { const P = [...along(N, k => A(k * 2 - 1)), ...along(N, k => B(1 - k * 2))]; return box(poly(P), P); };
  const lerp = (A, B, k) => [mix(A[0], B[0], k), mix(A[1], B[1], k)];
  /* what lies on the street wears away from its heel, in bites of unlike depth */
  const worn = gone ? u => lerp(heel(u), foot(u), clamp(gone * (1.25 + .5 * Math.sin(u * 6 + w.p) + .3 * Math.sin(u * 13 + w.q)))) : heel;
  const lines = (A, B, col, wide, o = {}) => { const G = []; for (const b of w.ribs) { if (o.only && !o.only(b)) continue; ribbon(along(8, k => { const s = mix(b.a, b.b, k), p = lerp(A(clamp(b.u - w.lean * b.k * (1 - s) ** 1.6, -.95, .95)), B(clamp(b.u - w.lean * b.k * (1 - s) ** 1.6, -.95, .95)), s); return [p[0], p[1], b.w * wide * w.big ** .5 * Math.sin(Math.PI * mix(.06, 1, k)) ** .8 * (1 - gone)]; }), G); } put(col, [fb(G)]); };
  const slope = () => { if (gone >= 1) return; put(SURGE.back, [fb([band(worn, crest)])], { glow: SURGE.glow }); put(SURGE.film, [fb([band(worn, u => lerp(worn(u), crest(u), clamp(.34 + .24 * Math.sin(u * 4.3 * w.lean + w.p) + .12 * Math.sin(u * 9 + w.q), .04, .8)))])]);
    lines(worn, crest, SURGE.film, 1.1, { only: b => b.w < 3.4 }); lines(worn, crest, SURGE.lit, 1.5, { only: b => b.w >= 3.4 }); };
  const face = () => { if (fall >= .97) return; put(SURGE.face, [fb([band(crest, foot)])]); lines(foot, crest, SURGE.rib, 1.5); lines(u => foot(u + .05), u => crest(u + .05), SURGE.back, .7, { only: b => b.w > 2.6 }); };
  if (near) { slope(); face(); } else { face(); slope(); }
  /* the lit lip under the foam */
  if (t < 9.5) { const G = []; ribbon(along(N, k => { const u = k * 1.8 - .9, p = crest(u); return [p[0], p[1] - 2, (7 + 3 * Math.sin(u * 9 + w.q)) * w.big * hill(u) * up * (1 - fall * .6)]; }), G); put(SURGE.lit, [fb(G)], { glow: SURGE.glow }); }
  /* foam and everything that flies: fingers off the crest, the second splash where it lands, lumps that run out over the street and get eaten */
  const F = [], G = [], lump = (x, y, r) => F.push(box(disc(x, y, r), [[x, y]], r));
  for (const f of w.fingers) { const q = t - f.at; if (q < 0 || q > 8) continue; const l = 58 * w.big * f.l * [.5, .85, 1][Math.min(2, Math.floor(q))], thin = clamp((q - 3) / 7), drop = q * q * .55, P = along(8, k => { const c = crest(f.u), out = at3(ang(f.u), 1, 0); return [c[0] + out[0] * (l * .62 * k + tip * 26 * k * k) + f.k * 26 * k * k, c[1] + out[1] * (l * .62 * k + tip * 26 * k * k) + l * .56 * k * (1 - .35 * k) - drop * k * k, f.w * w.big ** .6 * Math.max(0, mix(1.25, .5, k) + .42 * Math.exp(-(((k - .94) / .1) ** 2)) - thin * (.75 + .8 * Math.sin(Math.PI * k)))]; }); ribbon(P, G); }
  for (const c of w.crash) { const q = t - 7.2 - c.at; if (q < 0 || q > 6) continue; const l = 62 * w.big * c.l * [.55, .9, 1][Math.min(2, Math.floor(q))], thin = clamp((q - 2) / 6.5), b = at3(ang(c.u), R + (44 + 10 * q ** .5) * w.big, 0); ribbon(along(7, k => [b[0] + c.k * l * .5 * k + Math.cos(w.a) * l * .25 * k, b[1] + l * k - q * q * .7 * k * k, c.w * w.big ** .6 * Math.max(0, mix(1.3, .35, k) + .3 * Math.exp(-(((k - .92) / .1) ** 2)) - thin * (.7 + .7 * Math.sin(Math.PI * k)))]), G); }
  for (const f of w.foam) { const q = t - 1 - f.at; if (q < 0) continue; const eat = clamp((t - 9.4 * f.off - 2.4) / 10), r = f.r * w.big ** .6 * ([.6, .9][Math.floor(q)] ?? 1) * (1 + .25 * fall) * (1 - eat) ** .75; if (r < 1.2) continue; const c = crest(f.u), g = at3(ang(f.u), R + (44 + f.run * ease((t - 7.6) / 7)) * w.big, 0), p = fall < 1 ? lerp(c, g, fall ** 2) : g; lump(p[0], p[1] + f.o * 7 * (1 - fall) * w.big, r * (.35 + .65 * hill(f.u))); }
  const A = F.length ? crowd(F) : null, B = G.length ? crowd(G) : null; if (A || B) { let all = A && B ? (x, y) => smin(A(x, y), B(x, y), 7) : A || B; const late = clamp((t - 11) / 8); if (late > 0) { const m = mesh(5 + Math.round(w.r), 0), base = all; all = (x, y) => { const v = base(x, y); return v > 4 ? v : Math.max(v, (m(x / 17, y / 14) - mix(.5, .05, late)) * 15); }; }
    put(SURGE.shade, [all], { glow: SURGE.glow }); put(SURGE.foam, [(x, y) => { const v = all(x, y); return v > 5 ? v : Math.max(v + .8, all(x + 3, y - 3.6) + .2, -FAR); }], { glow: SURGE.glow }); }
  const D = wet(); for (const b of w.drops) { const q = t - b.at; if (q < 0) continue; const first = b.at < 5, base = first ? w.H * LOW * .85 * RISE : 4, y = base + b.up * q * .62 - .62 * q * q; if (y < 0 || q > 16) continue; const o = at3(ang(b.u), R + b.v * q * .28 + 20, 0); bead(o[0] + b.side * q * .5, o[1] + y, Math.atan2(b.up * .62 - 1.24 * q, b.side * .5 + b.v * .28 * Math.cos(w.a)), b.w * 3 * w.big ** .4, b.w * w.big ** .4, D); }
  put(SURGE.lit, [fb(D.body.flat())], { glow: SURGE.glow }); put(SURGE.foam, [fb(D.shine.flat())]); }
/* the liquor on the street: it is there after three drawings, each direction at its own time, and it opens from the middle into torn lace */
function film(t, put) { const m = mesh(11, t * .05), open = t < 2 ? -1 : 60 + 372 * clamp((t - 1.5) / 12.5) ** .85 + 130 * clamp((t - 14) / 10), thin = clamp((t - 7) / 13), T = Math.min(3, Math.floor(t));
  const wob = (a, k) => .5 * Math.sin(a * 3 + 1 + k) + .32 * Math.sin(a * 5 + 2.2 - k * 2) + .3 * Math.sin(a * 8 + .6) + .16 * Math.sin(a * 17 + 3);
  const spot = (x, y) => { const Y = y / TILT, r = Math.hypot(x, Y), a = Math.atan2(Y, x), edge = [168, 290, 376, 402][T] + [66, 80, 52, 34][T] * wob(a, [0, .9, 1.9, 2.1][T]); return [r, a, r - edge]; };
  const lace = (x, y, r, a) => { const s = a + .55 - r * .0021, u = r / 62, v = s * Math.max(2.4, Math.round(r / 105)) * 1.5; return m(u * 1.05 + 40, v + 40); };
  const F = (x, y) => { const [r, a, e] = spot(x, y); if (e > 12) return e; const hole = open - r + 46 * wob(a + 1.3, 1) + 14 * Math.sin(a * 13 + r * .03); if (hole < -4) return Math.max(e, hole); const w = .15 - .00125 * hole - .13 * thin; return Math.max(e, Math.min(hole, w > 0 ? (lace(x, y, r, a) - w) * 52 : 20)); };
  const on = (f, g) => (x, y) => { const v = F(x, y); return v > 6 ? v : Math.max(v + g, f(x, y)); };
  put(SURGE.film, [F], { slack: 14, glow: '#3a2204' });
  /* long streaks that run out and bend the way it turns, darker valleys and thin lights */
  const D = [], S = []; for (const z of streams()) { const q = t - z.at; if (q < 0) continue; const a = z.a, r0 = mix(z.r0, z.r1, .8 * clamp((q - 3) / z.life) ** 1.2), r1 = mix(z.r0, z.r1, [.5, .85, 1][Math.min(2, Math.floor(q))]); if (r1 - r0 < 14) continue;
    ribbon(along(9, k => { const r = mix(r0, r1, k), b = a + z.turn * (r / 420) ** .8 + .05 * Math.sin(r * .03 + z.a * 7); return [r * Math.cos(b), r * Math.sin(b) * TILT, z.w * Math.sin(Math.PI * k ** z.fat) ** 1.1 * (1 - clamp((q - 5) / z.life))]; }), z.dark ? D : S); }
  if (D.length) put(SURGE.deep, [on(fb(D), 3)], { slack: 14 }); if (S.length) put(SURGE.lit, [on(fb(S), 2)], { slack: 14 });
  /* the front of it carries foam, in heaps with gaps between, until the tall waves take over there */
  if (t < 15) { const B = []; for (const f of rim()) { const q = t - f.at; if (q < 0) continue; const e = [168, 290, 376, 402][T] + [66, 80, 52, 34][T] * wob(f.a, [0, .9, 1.9, 2.1][T]), r = f.r * (1 - clamp((q - f.life) / 6)) ** .7 * (T < 2 ? .8 : 1); if (r < 1.3) continue; const [x, y] = at3(f.a, e - f.o + 2 * Math.min(q, 8), 0); B.push(box(disc(x, y, r), [[x, y]], r)); }
    if (B.length) { const f = crowd(B); put(SURGE.shade, [f], { glow: SURGE.glow }); put(SURGE.foam, [(x, y) => { const v = f(x, y); return v > 5 ? v : Math.max(v + .8, f(x + 3, y - 3.4) + .2); }]); } } }
let RIM = null;
const rim = () => (RIM ||= (() => { const g = dice(57), P = []; for (let a = 0; a < TAU;) { const heap = Math.max(0, Math.sin(a * 3 + 1.2) * .6 + Math.sin(a * 7 + .4) * .5 + .25), n = heap > .05 ? 1 + Math.round(heap * 2) : 0; for (let k = 0; k < n; k++) P.push({ a: a + g(-.02, .02), r: [12, 6.5, 9, 6][P.length % 4] * g(.7, 1.2) * (.5 + .6 * heap), o: g(-6, 30) * (k ? 1.4 : .3), at: g(0, 1.6), life: g(2, 7) }); a += .046; } return P; })());
let STREAMS = null;
const streams = () => (STREAMS ||= (() => { const g = dice(31); return Array.from({ length: 42 }, (_, i) => { const dark = i % 2, r0 = g(40, 300), a = i * 2.4 + g(-.4, .4); return { a, dark, r0, r1: Math.min(425, r0 + [190, 70, 120, 45, 150][i % 5] * g(.8, 1.2)), turn: g(.75, 1.15), w: (dark ? [13, 6, 9] : [6, 2.6, 4])[i % 3] * g(.8, 1.25), fat: g(.6, 1.5), at: r0 < 150 ? 0 : r0 < 270 ? 1 : 2, life: g(9, 17) }; }); })());
let GLINTS = null;
function drunkflood(i, { big }) { const d = tickOf(i), [L, put] = board(), W = surf().filter(w => (Math.sin(w.a) < -.35 ? 0 : 1) === (big ? 1 : 0)).sort((p, q) => Math.sin(q.a) * q.r - Math.sin(p.a) * p.r);
  if (big) film(d, put);
  for (const w of W) wave(w, d - w.s, put);
  /* a few sparkles over it, as in her W */
  GLINTS ||= (() => { const g = dice(8); return Array.from({ length: 13 }, (_, k) => { const a = g(0, TAU), r = g(90, 430), [x, y] = at3(a, r, g(20, 120)); return { ...spark(g, x, y, [26, 13, 10, 17, 9][k % 5] * g(.8, 1.2), Math.round(g(3, 26)), Math.round(g(6, 11))), front: Math.sin(a) < -.35 }; }); })();
  const li = [], mi = []; for (const z of GLINTS) if (z.front === !big) shine(z, d, li, mi); put(SURGE.lit, [fb(mi)], { glow: '#c89018' }); put('#fffbe6', [fb(li)], { glow: '#c89018' });
  /* the far part lies on the street, where up is shorter */
  return big ? L.map(l => ({ ...l, f: (x, y) => l.f(x, y * TILT) })) : L; }
