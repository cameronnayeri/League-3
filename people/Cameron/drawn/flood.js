'use strict';
/* The cast of Drunk's poison R, drawn at the size it has in the game: 450 units to every side. It needs liquid.js.
   After the storm waves in Ponyo (sakugabooru 120476, 15 to 20 s and 72 to 76 s):
     1. big means many waves, not one large drawing. Small ones rise round her first, then middle ones, then the tall ones at the edge. Every one rises on its own spot, hangs, tips over and crashes. Nothing is made larger from one drawing to the next
     2. a wave is three flat tones: a light back, one dark hollow side, and one slim band of foam along the crest with a few fat fingers. Cameron on the version with 15 waves, ribs, small foam and sparkles: "still much too detailed"
     3. where it crashes a second splash goes up, and the band of foam lies there and breaks in a few long pieces
   drunkflood: small is the waves nearer to the camera, which stand in front of people, big is all the rest and the sheet of liquor on the street.
   The first 12 drawings are shown for one step of 25 a second, the others for two, as heavy things are animated (show in bake.js) */
const SURGE = { back: '#f4a81a', lit: '#ffcf3d', face: '#b9620d', foam: '#fff4cd', shade: '#f7c35a', film: '#dd8f12', glow: '#5c3a06' };
const TILT = .829, RISE = .56, LOW = .7 /* how much of its height in WAVES a wave gets: they lean outward more than they go up */; // how long a step up the street and a step into the air look from the camera
const tickOf = i => (i < 12 ? i : 12 + (i - 12) * 2);
const at3 = (a, r, h) => [r * Math.cos(a), r * Math.sin(a) * TILT + h * RISE];
/* [angle in degrees, half of its width in radians, how far out, how high, when]. 270 is toward the camera */
const WAVES = [
  [222, .95, 128, 96, -1], [48, 1.2, 122, 100, 0],
  [146, .62, 258, 120, 2], [292, .74, 252, 108, 3],
  [350, .5, 366, 132, 4], [64, .62, 368, 150, 5], [196, .56, 372, 146, 3], [257, .58, 366, 134, 6]];
let SURF = null;
const surf = () => (SURF ||= WAVES.map(([deg, half, r, H, s], i) => { const g = dice(70 + i), n = r > 300 ? 3 : 2;
  return { a: deg * Math.PI / 180, half, r, H, s, big: H / 150, p: g(0, TAU), q: g(0, TAU), peak: g(-.4, .4), lean: g() < .5 ? -1 : 1,
    fingers: Array.from({ length: n }, (_, j) => ({ u: mix(-.62, .62, (j + g(.2, .8)) / n), l: [.85, .5, .65][j] * g(.95, 1.15), w: [17, 12, 14][j], k: g(.35, .7), at: g(0, 1.5) })),
    crash: Array.from({ length: 2 }, (_, j) => ({ u: mix(-.55, .55, (j + g(.2, .8)) / 2), l: [.9, .55][j] * g(.9, 1.1), w: [15, 11][j], k: g(-.5, .5), at: g(0, 1.5) })),
    ribs: Array.from({ length: 2 }, (_, j) => ({ u: mix(-.55, .55, (j + g(.2, .8)) / 2), w: [11, 7][j], a: [.05, .3][j], b: [.92, .8][j], k: g(.3, .6) })),
    drops: Array.from({ length: 2 + (r > 200) }, (_, j) => ({ u: g(-.7, .7), v: g(10, 24), up: g(11, 21), side: g(-6, 6), w: [9, 6, 7.5][j], at: g(6.8, 8.6) })) }; }));
/* one wave, t steps after its start. put gets its layers in the order they lie over each other */
function wave(w, t, put) { if (t < 0 || t > 30) return;
  const near = Math.sin(w.a) < 0, up = [.42, .8, .96][Math.floor(t)] ?? 1, fall = clamp((t - 4.3) / 5.2) ** 1.9, tip = .22 * up + .78 * clamp((t - 1.5) / 7.5) ** 1.3, R = w.r + 26 * ease(t / 9), H = w.H * LOW * up * (1 - fall), gone = clamp((t - 7.4) / 6), N = 34;
  const hill = u => { const v = u < w.peak ? (u - w.peak) / (1 + w.peak) : (u - w.peak) / (1 - w.peak); return Math.max(0, 1 - Math.abs(v) ** 1.75) ** .95; }, bump = u => 1 + .16 * Math.sin(u * 4 + w.p + t * .12);
  const ang = u => w.a + w.half * u, crest = (u, k = 1) => { const e = hill(u); return at3(ang(u), R + 66 * w.big * tip * e * k, H * e * bump(u) * k); };
  const foot = u => at3(ang(u), R + (26 + 34 * tip) * w.big * hill(u), 0), heel = u => at3(ang(u), R - (78 - 24 * gone) * w.big * (.25 + .75 * hill(u)) * (1 - u ** 8) * (1 + .4 * Math.sin(u * 4.5 + w.q)), 0);
  const band = (A, B) => { const P = [...along(N, k => A(k * 2 - 1)), ...along(N, k => B(1 - k * 2))]; return box(poly(P), P); };
  const lerp = (A, B, k) => [mix(A[0], B[0], k), mix(A[1], B[1], k)];
  /* what lies on the street wears away from its heel, in bites of unlike depth */
  const worn = gone ? u => lerp(heel(u), foot(u), clamp(gone * (1.25 + .6 * Math.sin(u * 4.5 + w.p)))) : heel;
  const lines = (A, B, col, wide) => { const G = []; for (const b of w.ribs) { ribbon(along(8, k => { const s = mix(b.a, b.b, k), p = lerp(A(clamp(b.u - w.lean * b.k * (1 - s) ** 1.6, -.95, .95)), B(clamp(b.u - w.lean * b.k * (1 - s) ** 1.6, -.95, .95)), s); return [p[0], p[1], b.w * wide * w.big ** .5 * Math.sin(Math.PI * mix(.06, 1, k)) ** .8 * (1 - gone)]; }), G); } put(col, [fb(G)]); };
  const slope = () => { if (gone >= 1) return; put(SURGE.back, [fb([band(worn, crest)])], { glow: SURGE.glow }); put(SURGE.film, [fb([band(worn, u => lerp(worn(u), crest(u), clamp(.4 + .28 * Math.sin(u * 3.2 * w.lean + w.p), .08, .75)))])]);
    lines(worn, crest, SURGE.lit, 1); };
  const face = () => { if (fall >= .97) return; put(SURGE.face, [fb([band(crest, foot)])]); };
  if (near) { slope(); face(); } else { face(); slope(); }
  /* foam and everything that flies: one slim band along the crest that falls with it and breaks in a few long pieces, some fat fingers, and the second splash where it lands */
  const F = [], G = [];
  const claw = (b, dx, dy, l, k, wide) => ribbon(along(12, u => [b[0] + dx * l * u - dy * k * l * u * u, b[1] + dy * l * u + dx * k * l * u * u, wide * (1 - u) ** .8 + 1.5]), G);
  for (const f of w.fingers) { const q = t - f.at; if (q < 0) continue; const s = [.5, .85, 1][Math.min(2, Math.floor(q))] * (1 - clamp((q - 5) / 4)); if (s < .15) continue; const out = at3(ang(f.u), 1, .5), n = Math.hypot(...out); claw(crest(f.u), out[0] / n, out[1] / n, 62 * w.big * f.l * s, -w.lean * f.k, f.w * w.big ** .6 * s); }
  for (const c of w.crash) { const q = t - 7.2 - c.at; if (q < 0) continue; const s = [.55, .9, 1][Math.min(2, Math.floor(q))] * (1 - clamp((q - 3) / 4)); if (s < .15) continue; claw(at3(ang(c.u), R + 52 * w.big, 0), .35 * Math.cos(w.a), .94, 60 * w.big * c.l * s, c.k, c.w * w.big ** .6 * s); }
  const eaten = u => clamp((t - 10.5 - 2.5 * Math.sin(u * 5.5 + w.q)) / 7), swell = [0, .55, .9][Math.floor(t)] ?? 1, run = 44 + 26 * ease((t - 7.6) / 7);
  ribbon(along(40, k => { const u = mix(-.93, .93, k), c = crest(u), g = at3(ang(u), R + run * w.big, 0), q = fall < 1 ? lerp(c, g, fall ** 2) : g; return [q[0], q[1], 12.5 * w.big ** .6 * swell * hill(u) ** .55 * (1 + .3 * Math.sin(u * 5 + w.p)) * (1 + .15 * fall) * (1 - eaten(u) * 1.15)]; }).map(q => [q[0], q[1], q[2] < 2 ? 0 : q[2]]), F);
  const D = wet(); for (const b of w.drops) { const q = t - b.at; if (q < 0) continue; const y = 4 + b.up * q * .62 - .62 * q * q; if (y < 0 || q > 16) continue; const o = at3(ang(b.u), R + b.v * q * .28 + 20, 0); bead(o[0] + b.side * q * .5, o[1] + y, Math.atan2(b.up * .62 - 1.24 * q, b.side * .5 + b.v * .28 * Math.cos(w.a)), b.w * 3 * w.big ** .4, b.w * w.big ** .4, D); }
  put(SURGE.lit, [fb(D.body.flat())], { glow: SURGE.glow });
  const A = F.length ? fb(F) : null, B = G.length ? fb(G) : null; if (A || B) { const all = A && B ? (x, y) => smin(A(x, y), B(x, y), 16) : A || B;
    put(SURGE.shade, [all], { glow: SURGE.glow }); put(SURGE.foam, [(x, y) => { const v = all(x, y); return v > 5 ? v : Math.max(v + .8, all(x + 3.2, y - 4) + .2); }], { glow: SURGE.glow }); } }
/* the liquor on the street: it is there after three drawings, each direction at its own time, and it opens from the middle in a few round holes that grow into each other */
const HOLES = [[.5, 205, 52, 3], [2.2, 230, 66, 4], [3.7, 215, 58, 4], [5.3, 225, 46, 5], [1.35, 325, 58, 7], [2.9, 335, 70, 7], [4.5, 330, 60, 8], [6, 330, 74, 6]]; // [where, how far out, how large, when]
function film(t, put) { const open = t < 2 ? -1 : 60 + 372 * clamp((t - 1.5) / 12.5) ** .85 + 130 * clamp((t - 14) / 10), T = Math.min(3, Math.floor(t));
  const wob = (a, k) => .5 * Math.sin(a * 3 + 1 + k) + .32 * Math.sin(a * 5 + 2.2 - k * 2) + .12 * Math.sin(a * 8 + .6);
  const spot = (x, y) => { const Y = y / TILT, r = Math.hypot(x, Y), a = Math.atan2(Y, x), edge = [168, 290, 376, 402][T] + [66, 80, 52, 34][T] * wob(a, [0, .9, 1.9, 2.1][T]); return [r, a, r - edge]; };
  const H = HOLES.map(([a, r, z, at]) => { const k = clamp((t - at) / 6); return k ? [r * Math.cos(a), r * Math.sin(a), z * k ** .7] : null; }).filter(Boolean);
  const F = (x, y) => { const [r, a, e] = spot(x, y); if (e > 12) return e; let h = r - open - 42 * wob(a + 1.3, 1); for (const [X, Y, z] of H) h = smin(h, Math.hypot(x - X, y / TILT - Y) - z, 12); return Math.max(e, -h); };
  const on = (f, g) => (x, y) => { const v = F(x, y); return v > 6 ? v : Math.max(v + g, f(x, y)); };
  put(SURGE.film, [F], { slack: 14, glow: '#3a2204' });
  /* long streaks that run out and bend the way it turns, only lights */
  const S = []; for (const z of streams()) { const q = t - z.at; if (q < 0) continue; const a = z.a, r0 = mix(z.r0, z.r1, .8 * clamp((q - 3) / z.life) ** 1.2), r1 = mix(z.r0, z.r1, [.5, .85, 1][Math.min(2, Math.floor(q))]); if (r1 - r0 < 14) continue;
    ribbon(along(9, k => { const r = mix(r0, r1, k), b = a + z.turn * (r / 420) ** .8 + .05 * Math.sin(r * .03 + z.a * 7); return [r * Math.cos(b), r * Math.sin(b) * TILT, z.w * Math.sin(Math.PI * k ** z.fat) ** 1.1 * (1 - clamp((q - 5) / z.life))]; }), S); }
  if (S.length) put(SURGE.lit, [on(fb(S), 2)], { slack: 14 });
}
let STREAMS = null;
const streams = () => (STREAMS ||= (() => { const g = dice(31); return Array.from({ length: 7 }, (_, i) => { const r0 = [60, 170, 110, 230][i % 4] * g(.85, 1.15), a = i * 2.4 + g(-.4, .4); return { a, r0, r1: Math.min(425, r0 + [230, 190, 210, 160, 200][i % 5] * g(.8, 1.2)), turn: g(.75, 1.15), w: [8, 6, 7][i % 3] * g(.8, 1.25), fat: g(.8, 1.2), at: r0 < 150 ? 0 : r0 < 270 ? 1 : 2, life: g(9, 17) }; }); })());
function drunkflood(i, { big }) { const d = tickOf(i), [L, put] = board(), W = surf().filter(w => (Math.sin(w.a) < -.35 ? 0 : 1) === (big ? 1 : 0)).sort((p, q) => Math.sin(q.a) * q.r - Math.sin(p.a) * p.r);
  if (big) film(d, put);
  for (const w of W) wave(w, d - w.s, put);
  /* the far part lies on the street, where up is shorter */
  return big ? L.map(l => ({ ...l, f: (x, y) => l.f(x, y * TILT) })) : L; }
