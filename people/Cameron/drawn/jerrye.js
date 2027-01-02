'use strict';
/* Jerry's E, the slide that leaves oil. Cameron's picks from the page of fire and oil clips (2027-01-02), numbers as on that page: yes E1, E2, E6, E7, E9. Nothing from E3 (a smooth track with a clean line), E4 (rounded lobes), E5 (strings) and E8 (a low line with a flare running along it). It needs kit.js and smokey.js before it: the same fire, soot and oil as the rest of him.
   Each drawing but jekick and jewave is one spot of the trail. The next spot is 50 units on and 80 wide to each side, so together they are the trail, and every spot shows for itself if it is oil or burns. He slides to the right (x) in all of them. The order of the names is the order they lie in: burnt ground, oil, fire.
     jebase    the street under the fire, burnt. It keeps its shape and only gets fainter. The game picks the drawing
     jefilm    the oil: flat torn sheets that point back to where he came from. It shoots out in the first two, then only its light moves. Two kinds, the game picks
     jefire    it burns: flames dragged out flat behind, they tear into scraps (E7, Fire Force). 12 that go round, then it snaps off in 3 (E9, Fullmetal Alchemist Brotherhood). The game picks
     jeflare   it catches: a bright head with a wedge of fire that opens behind it and is pulled into one stripe (E6, Fire Force, and 16 and 17 of his first page). One spot after the other makes it run
     jekick    he pushes off: flat torn sheets shoot out at the street to both sides, then they are gone (E1, SK8)
     jewave    the wake of the whole slide: low at his feet, highest at the back, then it falls into the trail (E2, Avatar). Stands on the street, drawn for a slide of 320
     jesmoke   what is left: low grey smoke with hard light edges, and a few orange sparks (E9). Stands on the street */
const Slide = (() => {
const SQ = .829, less = (f, by) => (x, y) => f(x, y) + by;
/* one torn outline of a spot. Points to the back on both sides, no two alike */
const EDGE = [
  [[86, 6], [66, 44, .05], [30, 70, .03], [-28, 82, .04], [-16, 62], [-88, 66, .05], [-58, 40], [-112, 18, .05], [-70, 2], [-96, -40, .05], [-52, -50], [-70, -80, .04], [-4, -72, .03], [58, -50, .04]],
  [[84, -8], [72, 34, .05], [22, 72, .03], [-62, 82, .05], [-42, 54], [-100, 40, .06], [-60, 14], [-114, -14, .05], [-66, -34], [-90, -66, .05], [-34, -64], [-16, -82, .04], [40, -66, .04]]];
const edge = (v, k = 1, a = 1) => ink(EDGE[v].map(([x, y, b = 0]) => [x < 0 ? x * k : x * a, y * Math.min(1, k + .12), -b]));
/* ground that burnt: full, then eight that fade */
const BASE = 9;
function jebase(d) { const v = d / BASE | 0, k = d % BASE, see = .8 * (1 - k / BASE), f = edge(v), L = [{ col: SOOT.dark, f, see }]; L.push({ col: k ? SOOT.face : HEAT.deep, f: less(both(f, (x, y) => 9 * Math.sin(x * .07 + v) + 7 * Math.sin(y * .12 + x * .03)), 7), see: see * .8 }); return L; }

/* light on the oil: long thin lines along the slide, [x0, x1, y, half as thick]. They lie in the part the next spot leaves open */
const SHINE = [[[-96, 40, 26, 6.5], [-50, 46, 58, 3], [-84, 44, -20, 4.5], [-60, 50, -56, 3.4], [-20, 70, 4, 3]], [[-92, 44, -4, 6], [-56, 52, -44, 4.6], [-70, 30, 48, 4], [-30, 66, 22, 3], [-8, 64, -24, 2.8]]];
const FILM = 6;
function jefilm(d) { const v = d / FILM | 0, k = d % FILM, [L, put] = board(), f = edge(v, [.55, .9, 1, 1, 1, 1][k], [.8, 1, 1, 1, 1, 1][k]);
  put(OILS.dark, f);
  /* flat planes of a lighter blue, cut off hard */
  put(OILS.mid, any(SHINE[v].map(([a, b, y, w], i) => { const s = 7 * Math.sin(k * 1.57 + i * 2); return both(ink([[a + s - 8, y + 2], [(a + b) / 2, y - w * 3.2, .03], [b + s, y - 1], [(a + b) / 2 + 12, y + w * 2.4, .03]]), less(f, 5)); })));
  const S = SHINE[v].filter((_, i) => (i + k) % 4).map(([a, b, y, w], i) => { const s = 9 * Math.sin(k * 1.57 + i * 2.4); return line(leaf(b + s, y + w * .6, a + s, y + w * 1.2, w * .62 * (k < 2 ? 1.5 : 1), { at: .3 })); });
  put(OILS.light, both(any(S), less(f, 5)));
  /* only the points at the sides catch the light, or every spot would have a line round it */
  put(k < 2 ? OILS.core : OILS.light, (x, y) => { const e = f(x, y) + 1; return e > 0 ? e : Math.max(e, -(f(x + 1, y + (y > 0 ? 5 : -5)) + 1), 50 + 7 * Math.sin(x * .09 + k) - Math.abs(y)); });
  if (k > 1) put(OILS.core, both(line(leaf([30, -60, -6, -38][k - 2], [5, 31, -47, 21][k - 2], [-24, -92, -58, -80][k - 2], [7, 33, -45, 23][k - 2], 2.4, { at: .3 })), less(f, 6)));
  return L; }

/* ---------- fire ---------- */
/* everything is drawn standing up and laid down backwards: what rises there, is dragged behind him here */
const laid = put => (col, f, glow) => put(col, (x, y) => f(y, -x), glow);
/* [across, along, how long, half as wide, bend, when it starts]. One big, a few medium, the rest small, and the outer ones show how wide it hurts */
const DRAG = [[-6, -66, 142, 23, .1, 0], [38, -58, 112, 18, -.14, 5], [-44, -62, 118, 17, .16, 8], [14, -28, 104, 16, -.1, 9], [-22, -20, 92, 14, .12, 3.4], [66, -44, 86, 12, -.06, 10.4], [-68, -50, 92, 12, .08, 1.6], [56, -4, 62, 11, .06, 2], [-58, 2, 58, 10, -.08, 6.6], [2, 20, 54, 10, .1, 6]];
const ROUND = 12;
function jefire(d) { const [L, p0] = board(), put = laid(p0), e = d - ROUND, t0 = e < 0 ? d : 10, P = [], red = [];
  DRAG.forEach((q, i) => { let t = ((t0 - q[5]) % ROUND + ROUND) % ROUND; if (e >= 0 && (i + e) % 3 === 0) return; const k = t / ROUND, m = e < 0 ? 1 : [.8, .55, .32][e]; P.push(flameAt(q, e < 0 ? k : Math.min(.95, .5 + k * .3 + e * .1), 1).map(([x, y, r]) => [x, y, r * m])); if (i < 7 && e < 1) red.push(flameAt([q[0] * 1.06, q[1] - 8, q[2] * 1.1, q[3] * 1.35, q[4], 0], Math.min(.9, k), 1)); });
  if (red.length) put(HEAT.red, melt(red.map(line), 10), BLAZE);
  fire3(put, P, 9, { low: e > 0 ? 1 : 0 });
  /* scraps that came off, one sharp piece each */
  const S = []; for (let i = 0; i < 6; i++) { const t = ((t0 + i * 2) % ROUND) / ROUND, x = [-52, 30, 4, 62, -24, -70][i] + 6 * Math.sin(i + t * 5), y = -14 + i * 7 + t * 62, r = [7, 9, 6, 5, 8, 5][i] * (1 - t * t); if (r > 1.5) S.push(ink([[x + r, y - r * .6], [x + r * .5, y + r * .7, .06], [x + r * .2, y + r * 2.4, .06], [x - r * .5, y + r * .4], [x - r, y - r * .3], [x, y - r * 1.2]])); }
  if (S.length && e < 2) { const f = any(S); put(HEAT.orange, f, BLAZE); put(HEAT.yellow, less(f, 2.6), BLAZE); }
  return L; }

/* it catches. Arms: [side, how far back, how far out, half as thick, which way it hooks] */
const ARMS = [[1, 150, 88, 26, 1], [-1, 138, 84, 23, -1], [1, 104, 58, 19, -1], [-1, 96, 54, 20, 1], [1, 120, 24, 17, 1], [-1, 170, 12, 21, -1]];
function jeflare(d) { const [L, put] = board(), o = [.42, .78, 1, 1.06, 1.1, 1.12, 1.13][d], pull = [1, 1, 1, .86, .62, .44, .32][d], w = [1.1, 1.15, 1, .78, .55, .34, .18][d], from = [0, 0, .04, .22, .42, .6, .76][d], P = [];
  ARMS.forEach(([s, l, out, r, h], i) => { if (d > 4 && i % 3 === 0) return; P.push(along(16, u => { if (u < from) return [0, 0, -1]; const v = (u - from) / (1 - from), hook = Math.max(0, u - .62) / .38; return [58 - l * o * u + 16 * hook * hook * (h > 0 ? 1 : -.4) * o, s * out * pull * o * (u ** .75 - .22 * hook * hook * (h > 0 ? 1 : 0)) , r * w * (v < .25 ? mix(from ? .2 : .75, 1, v / .25) : ((1 - v) / .75) ** .75) * (1 + .22 * Math.sin(u * 15 + i * 2 - d))]; })); });
  const F = melt(P.map(line), d < 3 ? 9 : 5); put(HEAT.red, less(F, -3), BLAZE); put(HEAT.orange, F, BLAZE); put(HEAT.yellow, (x, y) => F(x - 3, y) + 4.5 + d * .9, BLAZE);
  if (d < 4) put(HEAT.white, (x, y) => F(x - 5, y) + 9 + d * 1.8 + Math.max(0, 30 - x) * .05, '#ffb030');
  if (d < 2) { const h = ink([[96, 2], [72, 24, .05], [52, 30], [22, 40, .04], [34, 14], [6, 2], [30, -16], [16, -38, .04], [50, -30], [74, -22, .05]].map(([x, y, b = 0]) => [x, y * (d ? .85 : 1), -b])); put(HEAT.yellow, h, BLAZE); put(HEAT.white, less(h, 5), '#ffb030'); }
  return L; }

/* ---------- oil in the air ---------- */
/* [way out from ahead in degrees, how far, half as wide at its end, seed] */
const PUSH = [[100, 116, 46, 1], [140, 146, 48, 2], [60, 78, 28, 4], [-90, 104, 40, 5], [-132, 138, 50, 6], [176, 108, 30, 7], [-54, 70, 26, 8]];
function jekick(d) { const [L, put] = board(), B = [], o = [.5, .92, 1.08, 1.16, 1.2][d], from = [0, .1, .36, .62, .82][d];
  for (const [deg, l, w, s] of PUSH) { if (d > 2 && s % 3 === 1) continue; const g = dice(s), a = deg * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), at = (u, v, b = 0) => [c * u * l * o - q * v * w, q * u * l * o + c * v * w, b], k = [1, 1, .85, .6, .35][d];
    B.push(ink([at(from, -.16 * k), at(mix(from, .8, .5), -.5 * k, -.02), at(.74, -.72 * k), at(1.02, -.95 * k, .03), at(.84, -.3 * k), at(1.16, g(-.2, .1) * k, .03), at(.86, .25 * k), at(1, .8 * k, .03), at(.7, .6 * k), at(mix(from, .7, .45), .4 * k, -.02), at(from, .16 * k)])); }
  const f = any(B); put(OILS.mid, f); put(OILS.dark, both(less(f, 3), (x, y) => 5 * Math.sin(Math.atan2(y, x) * 17) + Math.hypot(x, y) * .06 - 6)); put(OILS.core, (x, y) => { const e = f(x, y) + .8; if (e > 0) return e; const r = Math.hypot(x, y) || 1; return Math.max(e, -(f(x + x / r * 5, y + y / r * 5) + 1)); }); return L; }

/* the wake of the whole slide, FAR long, drawn round the spot where he started. Two walls of oil that lean outward and back, one on each side of him. Their upper edge: [how far along, how high, 0 to 1], points and gaps by turns, no two alike */
const FAR = 320, TOPS = [[[1, 0], [.95, .3], [.9, .34], [.8, .8], [.77, .52], [.6, 1.02], [.56, .66], [.5, .78], [.3, 1.16], [.27, .74], [.16, .9], [.12, .6], [-.04, 1.0], [0, 0]], [[1, 0], [.9, .36], [.86, .3], [.68, .96], [.64, .58], [.55, .7], [.4, 1.1], [.35, .68], [.2, 1.04], [.16, .62], [.02, .8], [0, 0]]],
  FOLDS = [[.9, 5], [.8, 9], [.7, 6], [.58, 12], [.46, 7], [.37, 11], [.25, 8], [.14, 13], [.04, 7]];
function jewave(d, { way }) { const [L, put] = board(), g = (way - 2) * Math.PI / 4, c = Math.cos(g), s = Math.sin(g), head = Math.min(FAR, 56 * (d + 1)), flat = (a, b, h) => [a * c - b * s, (a * s + b * c) * SQ + h], worn = Math.max(0, d - 5);
  for (const side of c > .01 || way === 0 || way === 4 ? [1, -1] : [-1, 1]) { const tall = side > 0 ? 88 : 66, G = dice(side + 5);
    /* low at his feet, highest at the back. When he stops it falls, the back first */
    const out = Math.abs(c) < .01 ? .85 : side > 0 ? .5 : .1, high = u => tall * clamp((1 - u) * head / 190) ** .75 * clamp(1 - worn * .2 - Math.max(0, worn - u * 2.5) * .12) ** 1.2;
    const at = (u, v, e = 0) => { const H = high(Math.max(0, u)) * v, [x, y] = flat(u * head - H * (.75 + 1.05 * Math.max(0, s)) * v, side * (18 - 10 * Math.abs(s) + H * out * v), H * .82); return [x, y, e]; };
    const top = TOPS[side > 0 ? 0 : 1].map(([u, v], i) => at(u + .012 * Math.sin(d * 2 + i * 2), v ? Math.max(.1, v + .05 * Math.sin(d * 1.7 + i * 3) - (i % 2 ? 0 : worn * .05)) : 0, i % 2 ? .035 : -.02)), foot = [at(.25, -.0), at(.5, 0), at(.75, 0)].map(([x, y], i) => [x, y - 5 - i % 2 * 4, 0]), pts = [...top, ...foot];
    let cw = 0; pts.forEach(([x, y], i) => { const n = pts[(i + 1) % pts.length]; cw += (n[0] - x) * (n[1] + y); }); const f = ink(cw > 0 ? pts.map((p, i) => [p[0], p[1], -pts[(i + pts.length - 1) % pts.length][2]]).reverse() : pts);
    put(OILS.dark, f);
    /* long flat folds, pulled back by the slide: they start low in front and end high further back */
    const fold = (u, m, v0, v1, back) => line(along(9, t => { const q = at(u - back * t, mix(v0, v1, t ** 1.2)); return [q[0], q[1], m * Math.sin(Math.PI * clamp(.1 + t * .9)) ** .7 * clamp(high(Math.max(0, u)) / 40)]; }));
    put(OILS.mid, both(any(FOLDS.map(([u, m], i) => fold(u + .02 * Math.sin(i + d), m, .04, i % 2 ? .62 : .86, .07 + i % 3 * .04))), less(f, 3)));
    if (d < 9) put(OILS.light, both(any(FOLDS.filter((_, i) => i % 3 !== 1).map(([u, m], i) => fold(u - .035, 2.6 + i % 2, .18, i % 2 ? .95 : .7, .1 + i % 2 * .05))), less(f, 2)));
    /* only the torn points are bright */
    const tips = top.filter((_, i) => i % 2 && i < top.length - 1); if (d < 8) put(OILS.core, (x, y) => { const e = f(x, y) + .6; if (e > 0) return e; let m = 1e9; for (const t of tips) m = Math.min(m, Math.hypot(x - t[0], y - t[1])); return Math.max(e, -(f(x + 1.5, y + 4.4) + 1), m - 24); }); }
  /* drops torn off the points */
  if (d > 1 && d < 10) put(OILS.mid, any([[30, 1, 7, 2], [110, -1, 5, 3], [180, 1, 6, 4], [90, 1, 4, 4], [240, -1, 5, 5]].map(([a, b, r, t]) => { const e = d - t; if (e < 0 || e > 6) return null; const [x, y] = flat(a - e * 11, b * (58 + 5 * e), 62 + 12 * e - 4 * e * e); return line(leaf(x - c * 9, y - 5, x + c * 9, y + 5, r * (1 - e / 8), { at: .6, foot: .2 })); }).filter(Boolean).concat(() => 99)));
  return L; }

/* ---------- it is out ---------- */
/* the smoke rolls outward, low: [x, y, how far, how high, half as thick, side, when]. Each is a claw: thin at its foot, fat in its bend, and its tip hooks back under */
const CLAWS = [[-2, 0, 66, 40, 15, -1, 0], [4, 2, 58, 62, 17, 1, .4], [-6, 4, 34, 74, 16, -1, 1], [10, -8, 80, 26, 12, 1, .2], [-14, -10, 84, 18, 10, -1, 1.2], [6, 6, 22, 52, 13, 1, 2]], GREY = { deep: '#3a333a', mid: '#5f575e', lit: '#857c82', rim: '#bdb5b6' };
const SPARKS = (() => { const g = dice(44); return Array.from({ length: 7 }, (_, i) => [g(-60, 60), g(-4, 16), g(-5, 5), g(8, 17), i % 3 ? 9 : 15, i % 3 ? 2 : 3, g(0, 4) | 0, g(9, 15)]); })();
function jesmoke(d) { const [L, put] = board(), A = [], spine = [];
  CLAWS.forEach(([x, y, far, high, w, s, t], i) => { const e = d - t; if (e < 0) return; const go = along1([.3, .62, .84, .96, 1.02, 1.07, 1.11, 1.15, 1.18, 1.21, 1.24, 1.26], e), from = clamp((e - 4.5) / 9.5) ** .9 * .88, m = along1([.8, 1.05, 1, .98, .94, .9, .84, .76, .66, .56, .46, .36, .26, .16, .08], e), roll = 3.3 + .07 * e;
    const at = u => { const q = Math.max(0, u - .52) / .48, a = q * roll, R = (w * 1.35) * (1 - .35 * q), v = Math.min(1, u / .52); return [x + s * (far * go * v ** 1.15 * .8 + R * Math.sin(a)), y + high * go * (1 - (1 - v) ** 1.7) - R * (1 - Math.cos(a)) * .9 + e * .7]; };
    const P = along(20, u => { const [X, Y] = at(u); return [X, Y, u < from ? -1 : w * m * (u < .52 ? mix(.22, 1, (u / .52) ** .8) : mix(1, .12, ((u - .52) / .48) ** .8)) * (1 + .13 * Math.sin(u * 17 + i * 2)) * clamp((u - from) * 9 + .15)]; });
    /* torn points on the outside of the bend */
    const Q = [.3, .5, .66].map((u, n) => { if (u < from + .08) return null; const p = P[Math.round(u * 20)], o = at(u + .03), b = Math.atan2(o[1] - p[1], o[0] - p[0]) + s * (1.05 - n * .15), l = p[2] + [13, 19, 10][(n + i) % 3] * m; return leaf(p[0], p[1], p[0] + Math.cos(b) * l, p[1] + Math.sin(b) * l, p[2] * .75, { at: .05, foot: 1, curl: -.12 * s }); }).filter(Boolean);
    if (P.some(p => p[2] > .8)) { A.push(...[P, ...Q].map(line)); spine.push(P); } });
  if (A.length) { const f = melt(A, 2.5), k = d / 15, inner = spine.map(P => line(P.map(([x, y, r]) => [x + 1, y - r * .28, r * .66 - 1.5]))), I = any(inner);
    put(GREY.mid, f); put(GREY.deep, both(less(f, 2), I));
    /* hard light on what faces up, thicker on some than on others */
    put(GREY.lit, (x, y) => { const e = f(x, y) + .5; return e > 0 ? e : Math.max(e, -(f(x - 3, y + 7) + 1)); }); put(GREY.rim, (x, y) => { const e = f(x, y) + .5; return e > 0 ? e : Math.max(e, -(f(x - 1, y + 2.6 + 1.4 * Math.sin(x * .09)) + .8)); }); }
  const Z = sparksAt(SPARKS, d); if (Z) { put(HEAT.orange, Z, BLAZE); put(HEAT.yellow, less(Z, 1.3)); }
  return L; }
return { jebase, jefilm, jefire, jeflare, jekick, jewave, jesmoke }; })();
const { jebase, jefilm, jefire, jeflare, jekick, jewave, jesmoke } = Slide;
