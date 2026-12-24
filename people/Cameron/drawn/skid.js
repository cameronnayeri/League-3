/* The street under whoever her E kicks: they are back on their feet and still slide. After clip 8 of the skid references (sakugabooru 198086, 23.6 to 25 s), with harder edges: one flat streak of dust starts at each foot, gets wide behind it with pointed hooks and round bays, and stays where it was made.
   With it chips out of the street (293584, 9 to 12.3 s) and clean lumps piled up where they brake (170553, 19.8 to 21.5 s). No trench: Cameron did not want one.
     drunkskid     lies on the street. (0, 0) is where they were hit and they fly to the right, 400 far as in FLY. The game makes it shorter when a wall stops them */
const FLY = d => 400 * (1 - Math.exp(-13 * Math.max(0, d * .04 - .05))); // where they are in drawing d, the same push as in champs.js: 400 far, 2600 fast, .05 held
const GRIT = { light: '#d6b98c', mid: '#94754f', dark: '#4f4034' }; // earthier than her liquor, which is nearly white
/* one foot. P: the outline of its dust as it lies there in the end, a third number marks a point, the rest is round. It gets wide away from the foot, and every point lies back along the way.
   foot: where it ends, late: how much later it goes. B: where it is eaten through [where, how far to the side, radius] */
const FEET = [
  { foot: [396, 23], late: 1, P: [[396, 23, 1], [346, 38], [292, 45], [218, 68, 1], [246, 50], [226, 45], [178, 58], [70, 104, 1], [116, 73], [104, 61], [62, 66], [8, 58, 1], [58, 47], [84, 34], [54, 22, 1], [128, 27], [188, 15], [250, 9], [330, 13]], B: [[30, 80, 26], [84, 24, 17], [122, 104, 34], [246, 66, 24], [196, -4, 22], [306, 66, 20]] },
  { foot: [374, -26], late: 0, P: [[374, -26, 1], [322, -14], [272, -10], [208, 2, 1], [228, -15], [204, -20], [150, -17], [94, -22, 1], [124, -32], [116, -43], [48, -66, 1], [128, -62], [188, -50], [238, -53], [222, -60], [184, -78, 1], [262, -66], [322, -46]], B: [[88, -42, 22], [140, -84, 26], [222, 4, 22], [168, -4, 16], [216, -78, 24], [292, -84, 26]] }];
const outline = P => P.flatMap(([x, y, tip], i) => { const n = P.length, at = k => P[(k + n) % n], A = at(i), B = at(i + 1), T = (p, q, r) => q[2] ? [(r === 1 ? 1 : -1) * (p[0] - q[0]) * .7, (r === 1 ? 1 : -1) * (p[1] - q[1]) * .7] : null;
  const a = T(B, A, 1) || [(B[0] - at(i - 1)[0]) * .5, (B[1] - at(i - 1)[1]) * .5], b = T(A, B, 0) || [(at(i + 2)[0] - A[0]) * .5, (at(i + 2)[1] - A[1]) * .5];
  return Array.from({ length: 9 }, (_, j) => { const t = j / 9, u = t * t, v = u * t; return [0, 1].map(c => (2 * v - 3 * u + 1) * A[c] + (v - 2 * u + t) * a[c] + (3 * u - 2 * v) * B[c] + (v - u) * b[c]); }); });
const PASSED = x => { let d = 1; while (d < 30 && FLY(d) < x) d += .1; return d; }; // the drawing in which their feet are there
const oval = (x, y, r, flat) => (X, Y) => (Math.hypot(X - x, (Y - y) / flat) - r) * flat;
function drunkskid(d) {
  d++; // it starts when they have just begun to move
  const [L, put] = board(), head = FLY(d);
  if (head < 40) return L;
  const chips = pour('skid', () => { const g = dice(23); return Array.from({ length: 13 }, (_, i) => { const s = i % 3 ? 1 : -1; return { x: 60 + i * 23 + g(-8, 8), y: s * g(24, 34), to: s * g(22, 74), fwd: g(20, 80), r: [6.5, 3.2, 4.6, 2.6, 5.4][i % 5], a: g(0, TAU), turn: g(-.8, .8), n: Math.floor(g(3, 5)), life: g(5, 9) }; }); });
  FEET.forEach((f, i) => {
    const start = Math.min(...f.P.map(p => p[0])), whole = pour('skid' + i, () => poly(outline(f.P))), to = Math.min(f.foot[0], head);
    if (to < start + 20) return;
    /* what is there so far: behind the foot, narrow at it and as wide as it will be a little further back */
    const mid = x => f.foot[1] * (1 + .9 * clamp((f.foot[0] - x) / 340) ** 1.4);
    /* it goes from where it began toward the feet: thin places first, so it breaks into hooks */
    const gone = x => clamp((d - 15 - f.late - 8 * clamp((x - start) / (f.foot[0] - start))) / 9);
    const eaten = f.B.map(([x, y, r]) => { const k = gone(x); return k > 0 && oval(x, y, r * 1.35 * k ** .8, .8); }).filter(Boolean), holes = eaten.length && any(eaten);
    const F = (x, y) => { let v = Math.max(whole(x, y) + 34 * gone(x) ** 1.5, (Math.abs(y - mid(x)) - 2 - (to - x) * .42) * .92, x - to); if (holes && v < 3) v = Math.max(v, -holes(x, y)); return v; };
    put(GRIT.mid, [F]);
    put(GRIT.light, [(x, y) => { const v = F(x, y); return v > 1 ? v : Math.max(v, F(x + 1, y - 4)); }]);
  });
  /* where they brake it piles up in lumps against their heels, and the lumps go down again without moving */
  const e = d - 7; if (e >= 0) { const up = [.6, .92, 1.04][Math.floor(e)] ?? 1, go = clamp((d - 18) / 11);
    const P = [[358, 43, 21, 0, .72], [329, 53, 13, .25, .76], [308, 59, 7, .45, .8], [340, -44, 16, .1, .72], [316, -52, 9, .35, .78]].map(([x, y, r, off, flat]) => { const k = clamp((go - off * .6) / (1 - off * .6)), R = r * up * (1 - k) ** .5; return R > 1 && oval(x, y, R, flat); }).filter(Boolean);
    if (P.length) { const F = melt(P, 3); put(GRIT.mid, [F]); put(GRIT.light, [(x, y) => { const v = F(x, y); return v > 1 ? v : Math.max(v + .5, F(x + 4, y - 6)); }]); } }
  /* chips: thrown out to the side and along with them, they land and lie there a moment */
  const C = []; for (const c of chips) { const t = (d - PASSED(c.x)) / c.life; if (t <= 0 || t >= 1.6) continue; const q = 1 - (1 - Math.min(1, t)) ** 2, x = c.x + c.fwd * q, y = c.y + c.to * q, a = c.a + c.turn * q * 3, r = c.r * (t > 1 ? 1 - (t - 1) / .6 : 1);
    if (r > .8) C.push(poly(Array.from({ length: c.n }, (_, i) => { const b = a + i * TAU / c.n, R = r * [1.3, .8, 1.05, .7][i % 4]; return [x + Math.cos(b) * R, y + Math.sin(b) * R]; }))); }
  if (C.length) put(GRIT.dark, C);
  return L; }
