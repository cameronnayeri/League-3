'use strict';
/* The library of themes, group "Magic and sky". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   Each theme is one thing, drawn point by point: a ray, a carved letter, a church window, a small sun, the phases of the moon, a galaxy, a clock, a stag, mirrors, mushrooms, a ribbon, a falling star, a whale of stars, plates of street, a curtain of light */
Themes.add('magic', D => {
  const { mix, out, clamp, dice, pop, leave, STAND, CARD, GROUND, UP, TAU, shape, through, behind, around, spot } = D;

  /* ---------- for all of them ---------- */
  /* half of something with two equal sides, from its front to its back: the other half is its mirror */
  const both = half => [...half, ...half.filter(p => p[1]).reverse().map(([x, y, soft]) => [x, -y, soft])];
  /* a palette with only one color in it, so the circles can eat a flat shape without changing its color */
  const plain = c => D.PALETTE['t ' + c] ? 't ' + c : D.palette('t ' + c, { DEEP: c, LIT: c, CORE: c });
  /* S.play() that remembers which colors are in use */
  let now = 'blue';
  const scene = (S, cast, seconds, color, draw, more) => S.play(cast, seconds, (q, t, k) => { now = color; return draw(q, t, k); }, { color, ...more });
  /* flat shapes on top of each other, [[shape, color], ...], in any color. age: from 0 whole to 1 gone, engulfed by growing circles like D.engulf().
     from: the side that starts at. box: [x, y, how big], the same for all pieces of one drawing, so the same circles go through all of them */
  function stack(C, b, parts, where, { age = 0, seed = 1, from = true, box = null, alpha = 1, layer = 4 } = {}) {
    if (age >= 1) return;
    if (age <= 0) { for (const [S, c] of parts) D.K.top.fill(layer, C, b, S, c, alpha, where); return; }
    if (!box) { const X = parts[0][0].pts.map(p => p[0]), Y = parts[0][0].pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); box = [(x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2]; }
    for (const [S, c] of parts) { D.use(plain(c)); D.K.flame.fill(C, b, S, seed, age ** .9, { from, hot: [box[0], box[1]], size: box[2], where, alpha }); }
    D.use(now);
  }
  const CHIP = shape([[-12, -9], [-3, 15], [13, 8], [9, -12]]);
  /* the glow behind a shape is gone before the shape is */
  const dim = age => Math.max(0, 1 - 1.7 * age);
  /* from 0 to 1 between two moments, soft at both ends */
  const ease = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const between = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  /* ---------- arcane: a ray (the fish) made of magic. Its wings beat once on the way, it goes through the target and tears ---------- */
  const A = D.palette('t arcane', { DEEP: '#7a22d4', LIT: '#cf74ff', CORE: '#fdf0ff' }), AC = D.PALETTE[A];
  /* poses of one half, from the horns to the tail: folded, wings forward, wings back, torn */
  const RAY = [
    [[58, 0], [66, 16, 1], [100, 26, 1], [62, 34, 1], [34, 44, 1], [-14, 58], [-46, 40, 1], [-62, 18, 1], [-88, 30], [-78, 6], [-170, 0]],
    [[70, 0], [80, 16, 1], [124, 20, 1], [82, 36, 1], [78, 88, 1], [66, 176], [22, 116, 1], [-34, 52, 1], [-84, 40], [-70, 8], [-215, 0]],
    [[84, 0], [92, 14, 1], [134, 10, 1], [92, 32, 1], [44, 84, 1], [-66, 168], [-34, 88, 1], [-46, 40, 1], [-104, 34], [-74, 7], [-240, 0]],
    [[88, 0], [96, 18, 1], [142, 34, 1], [90, 36, 1], [66, 102, 1], [4, 206], [4, 104, 1], [-40, 44, 1], [-112, 52], [-70, 5], [-260, 0]]];
  const RAYLIT = [[60, 0], [66, 16, 1], [40, 60, 1], [6, 122], [8, 62, 1], [-30, 26, 1], [-52, 6], [-130, 0]], RAYCORE = [[72, 0], [64, 12, 1], [26, 24, 1], [2, 62], [2, 20, 1], [-26, 5], [-80, 0]];
  const GILL = shape([[2, 14, 1], [16, 24], [4, 34], [-4, 22, 1]]);
  /* what it leaves at the target: a wake split in two, one side much longer, open toward where it came from */
  const WAKE = shape([[-30, 6], [-8, 34, 1], [40, 62, 1], [150, 96], [74, 52, 1], [96, 40], [40, 22, 1], [28, -2], [52, -20, 1], [88, -66], [22, -40, 1], [-6, -22, 1]]), WAKEIN = shape([[-18, 6], [6, 28, 1], [84, 58], [30, 18, 1], [14, -2], [28, -26], [0, -12, 1]]);

  /* ---------- runes: one big letter, cut into the street stroke by stroke. Then the letter comes out of the ground and rises ---------- */
  const R = D.palette('t runes', { DEEP: '#0d7f78', LIT: '#45dcbc', CORE: '#eefff4' }), RC = D.PALETTE[R];
  /* from here to there, how wide, when */
  const STROKES = [[-62, 212, -48, -214, 34, 0], [-76, 200, 84, 96, 27, .1], [92, 118, -56, 4, 23, .18], [-52, 24, 118, -196, 32, .26], [74, 26, 136, -34, 21, .35]];
  /* one stroke of a chisel: a wide head cut at a slant, thin in the middle, an uneven foot. k: how much of it is cut. in: smaller by this much on each side */
  const cut = ([x0, y0, x1, y1, w], k, less = 0) => {
    const l = Math.hypot(x1 - x0, y1 - y0), long = Math.max(4, l * k - less), W = w - less;
    return [shape([[less, W * .5], [-W * .45 + less, W * 1.25], [W * .9, W * .62], [long * .55, W * .4], [long - W * .7, W * .6], [long + W * .35, W * .1], [long - W * .5, -W * .75], [long * .5, -W * .46], [W * 1.1, -W * .7], [less, -W * .95]]), { x: x0, y: y0, a: Math.atan2(y1 - y0, x1 - x0) }];
  };

  /* ---------- holy: a church window opens behind the target, and its light falls through it onto the street ---------- */
  const H = D.palette('t holy', { DEEP: '#a8661c', LIT: '#ffcf5c', CORE: '#fffbe2' }), HC = D.PALETTE[H];
  const ARCH = [[-88, 0], [-88, 168], [-76, 226, 1], [-46, 276, 1], [0, 318], [46, 276, 1], [76, 226, 1], [88, 168], [88, 0]];
  const PANES = [
    [[[-72, 14], [-72, 92], [-9, 108], [-9, 14]], 'CORE'], [[[9, 14], [9, 122], [72, 104], [72, 14]], 'LIT'],
    [[[-72, 108], [-70, 172], [-40, 206], [-9, 176], [-9, 124]], 'LIT'], [[[9, 138], [9, 176], [40, 206], [70, 172], [72, 120]], 'CORE'],
    [[[0, 190], [-28, 222], [0, 254], [28, 222]], '#ffffff'], [[[-64, 190], [-62, 226, 1], [-40, 258, 1], [-38, 222]], '#7fc4e8'], [[[64, 190], [62, 226, 1], [40, 258, 1], [38, 222]], 'LIT'], [[[-30, 262], [0, 296], [30, 262], [0, 268]], 'CORE']];
  /* the same glass lying on the street, longer and leaning */
  const fall = ([x, y, soft]) => [x * (1 + y / 700) + y * .2, -y * 1.05 - 6, soft];
  const WINDOW = shape(ARCH), GLASS = PANES.map(([P, c]) => [shape(P), HC[c] || c, shape(P.map(fall))]), SLIT = shape([[-5, 0], [-9, 170], [0, 330], [8, 190], [6, 0]]);

  /* ---------- solar: half a sun comes up behind the target, cut into bands by the heat, and throws long planks of light over the street ---------- */
  const SO = D.palette('t solar', { DEEP: '#e23a12', LIT: '#ff9a24', CORE: '#ffefb0' }), SC = D.PALETTE[SO];
  const disc = (r, x = 0, y = 0, n = 14, wob = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (1 + wob * Math.sin(i * 2.4)); return [x + Math.cos(a) * q, y + Math.sin(a) * q, 1]; });
  /* the piece of a disc between two heights. tilt: its lower edge is not level, so no two bands are the same */
  const band = (r, y0, y1, tilt = 0) => { const n = 9, P = [], at = f => { const y = mix(y0, y1, f); return [Math.sqrt(Math.max(0, r * r - y * y)), y]; }; for (let i = 0; i <= n; i++) P.push(at(i / n)); for (let i = n; i >= 0; i--) { const [x, y] = at(i / n); P.push([-x, y + tilt * (1 - i / n)]); } return shape(P); };
  /* from the horizon up, thin at the bottom: [from, to, tilt, color, pushed to the side by the hot air] */
  const BANDS = [[.02, .07, 0, 'DEEP', -.16], [.13, .21, .02, 'DEEP', .13], [.27, .4, -.03, 'LIT', -.08], [.46, 1, .03, 'LIT', 0]];
  /* planks of light on the street, each with a step in one side: where it points, how long, how wide */
  const PLANKS = [[-2.72, 250, 30, .1], [-2.2, 330, 54, .02], [-1.72, 210, 26, .14], [-1.28, 380, 62, .05], [-.62, 290, 38, .12]];
  const PLANK = shape([[0, -.12], [.55, -.42], [.57, -.6], [1.04, -1], [.9, .95], [.4, .42], [0, .12]]);
  /* ---------- lunar: five phases in a bow over the target. They slide into the full moon, which is a broken one, and it falls flat on the street ---------- */
  const L = D.palette('t lunar', { DEEP: '#56709f', LIT: '#aec6e6', CORE: '#f8faf0' }), LC = D.PALETTE[L];
  /* a moon that is lit from the right by so much: -1 a thin sickle, 0 half, 1 full */
  const phase = f => { const r = 50, P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - i / 10 * Math.PI; P.push([Math.cos(a) * r, Math.sin(a) * r, i % 10 ? 1 : 0]); } for (let i = 1; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; P.push([-f * Math.cos(a) * r, Math.sin(a) * r, 1]); } return P; };
  const flip = P => P.map(([x, y, f]) => [-x, y, f]);
  /* the full moon is a broken one: a big piece with a bite out of its side, and what is missing drifts beside it. [the piece, its bright side, which way it drifts] */
  const SHELLS = [
    [[[-22, 56, 1], [8, 60, 1], [18, 38], [10, 22], [28, 8], [20, -14], [34, -34], [26, -52, 1], [-4, -60, 1], [-40, -42, 1], [-59, -4, 1], [-50, 32, 1]], [[-18, 50, 1], [4, 54, 1], [9, 38], [2, 20], [18, 6], [10, -16], [24, -36], [12, -46, 1], [-14, -34, 1], [-32, -4, 1], [-32, 30, 1]], 0, 0],
    [[[16, 58, 1], [44, 38, 1], [58, 10, 1], [36, 12], [18, 24], [26, 40]], [[24, 48], [44, 32, 1], [51, 16], [36, 18], [28, 26], [33, 38]], 13, 9],
    [[[59, 2, 1], [56, -22, 1], [44, -40, 1], [42, -30], [30, -12], [36, 4]], [[53, -2], [50, -20, 1], [44, -28], [37, -12], [41, 0]], 15, -7]].map(([P, Q, x, y]) => [shape(P), shape(Q), x, y]);
  const CRATER = [shape([[-38, 8], [-26, 26, 1], [-6, 22], [-2, 4, 1], [-20, -6, 1]]), shape([[-36, 9], [-26, 23, 1], [-12, 20], [-22, 12, 1]]), shape([[-18, -28], [-4, -22, 1], [6, -32], [-6, -40, 1]])];
  /* apart: how far its pieces are from each other */
  const moon = (C, b, s, apart, o) => { for (const [S0, S1, x, y] of SHELLS) { const w = { s, x: x * s * apart, y: y * s * apart, a: x * -.012 * apart }; stack(C, b, [[S0, LC.LIT], [S1, LC.CORE]], w, o); } stack(C, b, [[CRATER[0], LC.LIT], [CRATER[1], LC.DEEP], [CRATER[2], LC.LIT]], { s }, o); };
  const MOONS = [[[[shape(phase(-.62)), LC.LIT]], 2.88, .82], [[[shape(phase(.1)), LC.LIT], [shape(phase(-.45)), LC.CORE]], 2.26, .95], [null, Math.PI / 2, 1], [[[shape(flip(phase(.1))), LC.LIT], [shape(flip(phase(-.45))), LC.CORE]], .88, .95], [[[shape(flip(phase(-.62))), LC.LIT]], .26, .82]];
  const SPLASH = shape([[-20, 0], [-14, 34, 1], [2, 52], [4, 66, 1], [30, 90], [20, 50, 1], [22, 30], [16, 16, 1], [20, 0]]);

  /* ---------- cosmic: a galaxy with two arms, one long and one short, both torn on their outer side ---------- */
  const CO = D.palette('t cosmic', { DEEP: '#5b3cc4', LIT: '#ff8f78', CORE: '#fff2d6', GHOST: '#1c1440' }), CC = D.PALETTE[CO];
  /* an arm: from the middle out along a spiral, fat near the middle. Steps in its outer edge */
  const arm = (a0, turns, r1, w, k = 1) => { const n = 16, O = [], I = []; for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + f * turns, r = 14 + (r1 - 14) * f ** .8, h = w * k * Math.sin(Math.PI * Math.min(1, f * .86 + .16)) ** .9 * (1 - f * .35), tear = k === 1 && (i === 6 || i === 11) ? 1.5 : 1; O.push([Math.cos(a) * (r + h * tear), Math.sin(a) * (r + h * tear), tear > 1 ? 0 : 1]); if (i < n) I.unshift([Math.cos(a) * (r - h * .55), Math.sin(a) * (r - h * .55), 1]); } return shape([...O, ...I]); };
  const ARMS = [[arm(.2, 3.1, 226, 50), 'DEEP'], [arm(3.5, 2.5, 172, 46), 'DEEP'], [arm(.36, 2.5, 176, 27, .99), 'LIT'], [arm(3.62, 1.8, 126, 26, .99), 'LIT'], [shape([[-58, -14, 1], [-32, 26, 1], [20, 36, 1], [60, 12, 1], [34, -28, 1], [-18, -36, 1]]), 'LIT'], [shape([[-40, -10, 1], [-16, 20, 1], [26, 20, 1], [42, 4, 1], [12, -20, 1]]), 'CORE']];
  const GLINT = shape([[-9, 0], [-1, 3], [2, 13], [3, 2], [8, -1], [2, -3], [-1, -10], [-2, -2]]);
  const NOVA = shape([[-60, 4], [-14, 14], [-6, 60], [2, 150], [12, 40], [16, 14], [96, 0], [18, -12], [6, -50], [-4, -30], [-14, -12]]), NOVAIN = shape([[-30, 3], [-8, 8], [0, 84], [8, 10], [52, 0], [8, -8], [0, -28], [-8, -6]]);

  /* ---------- time: a clock without a face, only its marks and its two hands ---------- */
  const TI = D.palette('t time', { DEEP: '#b5482a', LIT: '#f0a06a', CORE: '#fff1dc' }), TC = D.PALETTE[TI];
  const HAND = shape([[-46, 0, 1], [-34, 13, 1], [-16, 6, 1], [0, 13, 1], [22, 6], [84, 5], [94, 17, 1], [112, 9, 1], [162, 0], [112, -9, 1], [94, -17, 1], [84, -5], [22, -6], [0, -13, 1], [-16, -6, 1], [-34, -13, 1]]);
  const HAND2 = shape([[-22, 0, 1], [-8, 12, 1], [12, 8], [38, 8], [46, 28, 1], [72, 24, 1], [104, 0], [72, -24, 1], [46, -28, 1], [38, -8], [12, -8], [-8, -12, 1]], [[[52, 9, 1], [70, 9, 1], [80, 0, 1], [70, -9, 1], [52, -9, 1]]]);
  const HOUR = shape([[-13, -20], [-9, 22], [9, 18], [13, -22]]), MARK = shape([[-5, -11], [-4, 12], [6, 9], [3, -13]]);
  const STEP = shape([[-16, -5, 1], [-14, 6, 1], [2, 5, 1], [20, 9, 1], [24, 0, 1], [16, -7, 1], [0, -4, 1]]);

  /* ---------- spirit: the head of a stag, seen from its side, with two different antlers ---------- */
  const SP = D.palette('t spirit', { DEEP: '#1f7fa8', LIT: '#86e0ea', CORE: '#f6fffb' }), PC = D.PALETTE[SP];
  const STAG = shape([[-74, 22], [-64, 62, 1], [-44, 112, 1], [-18, 140], [-50, 150, 1], [-66, 172], [-30, 170, 1], [-6, 158], [12, 160, 1], [40, 138, 1], [76, 110, 1], [94, 98, 1], [92, 82, 1], [70, 78, 1], [44, 86, 1], [26, 78, 1], [20, 48, 1], [36, 14], [14, 26], [2, -14], [-16, 18], [-38, -4], [-46, 24]]);
  const STAGLIT = shape([[-34, 104, 1], [-6, 146, 1], [12, 152, 1], [40, 131, 1], [72, 106, 1], [40, 112, 1], [16, 112, 1], [4, 88, 1], [-2, 50], [-16, 84, 1]]), STAGEYE = shape([[14, 128], [24, 134, 1], [36, 128], [24, 125, 1]]);
  const NEAR = shape([[-4, 154], [-24, 188, 1], [-34, 232, 1], [-20, 282, 1], [30, 330], [4, 280, 1], [-6, 246], [30, 258, 1], [70, 300], [54, 246, 1], [2, 222, 1], [-4, 206], [30, 206, 1], [74, 236], [50, 192, 1], [12, 182, 1], [12, 156]]);
  const FAR = shape([[-14, 154], [-52, 184, 1], [-86, 218, 1], [-104, 262, 1], [-96, 318], [-80, 268, 1], [-66, 244], [-52, 270, 1], [-50, 302], [-34, 262, 1], [-46, 224, 1], [-40, 206], [-18, 184, 1], [2, 158]]);
  /* where the antlers go in: two prongs, one twice as long, on a torn root */
  const GORE = shape([[-34, 2, 1], [-20, 26, 1], [10, 34, 1], [50, 74, 1], [128, 92], [84, 58, 1], [44, 22, 1], [62, 4], [96, 2, 1], [150, -34], [84, -24, 1], [30, -20, 1], [4, -48], [-14, -20, 1]]), GOREIN = shape([[-16, 4, 1], [4, 20, 1], [44, 48, 1], [26, 16, 1], [30, -6], [80, -14], [22, -12, 1], [-4, -10, 1]]);

  /* ---------- illusion: two standing mirrors with the target's likeness in them. The likenesses step out, cross in the middle, and everything breaks ---------- */
  const I = D.palette('t illusion', { DEEP: '#5c6fa6', LIT: '#b4c6e4', CORE: '#f7fbff' }), IC = D.PALETTE[I];
  /* seen at an angle: the side toward the target is taller */
  const MIRROR = shape([[-58, 14], [-62, 176], [-40, 206], [38, 236], [58, 214], [60, -8], [44, -20]]), PANE = shape([[-47, 24], [-50, 170], [-34, 192], [33, 218], [47, 202], [48, 6], [38, -4]]), GLARE = [shape([[-49, 104], [-50, 150], [40, 214], [47, 202], [47, 176]]), shape([[-48, 74], [-48, 90], [48, 160], [48, 150]])];
  /* somebody walking, only an outline: hair, a coat with a tail, two legs */
  const LIKE = shape([[-10, 0], [-22, 4, 1], [-20, 26, 1], [-14, 46, 1], [-34, 40], [-26, 66, 1], [-18, 92, 1], [-8, 102, 1], [-14, 118, 1], [-4, 134, 1], [12, 132, 1], [18, 118, 1], [10, 104, 1], [20, 92, 1], [36, 72], [18, 72, 1], [12, 50, 1], [24, 26, 1], [34, 4], [18, 2, 1], [8, 26, 1], [-2, 34, 1], [-8, 18, 1]]);
  const LIKELIT = shape([[-14, 60, 1], [-8, 92, 1], [4, 102, 1], [-4, 118, 1], [2, 128, 1], [12, 118, 1], [6, 100, 1], [12, 88, 1], [4, 64, 1]]);
  /* what a mirror breaks into, big and small, each its own piece of the pane */
  const PIECES = [[[-62, 176], [-40, 206], [38, 236], [6, 150], [-20, 132]], [[38, 236], [58, 214], [59, 120], [6, 150]], [[-58, 14], [-62, 176], [-20, 132], [-8, 70]], [[-8, 70], [-20, 132], [6, 150], [30, 84]], [[59, 120], [6, 150], [30, 84], [60, 56]], [[-58, 14], [-8, 70], [30, 84], [44, -20]], [[44, -20], [30, 84], [60, 56], [60, -8]]].map(P => { const x = P.reduce((n, p) => n + p[0], 0) / P.length, y = P.reduce((n, p) => n + p[1], 0) / P.length; return [x, y, shape(P.map(p => [p[0] - x, p[1] - y])), shape(P.map(p => [(p[0] - x) * .62 - 4, (p[1] - y) * .62 + 5]))]; });

  /* ---------- fae: crooked mushrooms shoot up round the target, one of them far taller, and breathe out glowing spores ---------- */
  const F = D.palette('t fae', { DEEP: '#24705c', LIT: '#7fd08a', CORE: '#f3ffc6' }), FC = D.PALETTE[F];
  const STEM = shape([[-14, 0], [-8, 20, 1], [-13, 60, 1], [-4, 110, 1], [-12, 150, 1], [6, 156], [8, 110, 1], [0, 62, 1], [8, 22, 1], [20, 0]]), STEMLIT = shape([[-4, 8], [-8, 60, 1], [1, 110, 1], [-6, 148], [0, 150], [5, 110, 1], [-3, 62, 1], [2, 20, 1]]);
  /* a hat like a torn bell, hanging down more on one side */
  const HAT = shape([[-96, 104, 1], [-74, 152, 1], [-34, 196, 1], [6, 226, 1], [22, 212, 1], [36, 176, 1], [66, 146, 1], [82, 116], [62, 126, 1], [50, 108], [30, 130, 1], [8, 122], [-10, 136, 1], [-30, 116], [-46, 128, 1], [-64, 96], [-76, 112, 1]]);
  const HATLIT = shape([[-78, 122, 1], [-60, 156, 1], [-24, 192, 1], [6, 218, 1], [8, 196, 1], [-14, 170, 1], [-34, 160, 1], [-44, 138, 1], [-60, 122, 1]]), GILLS = shape([[-62, 100, 1], [-40, 132, 1], [0, 142, 1], [44, 132, 1], [62, 118, 1], [30, 118, 1], [0, 116, 1], [-30, 106, 1]]);
  /* [to the side, forward or back, size, wider, lean, when, turned round] */
  const RING = [[34, 96, 1.42, 1, .1, 0, 1], [-116, 52, .8, 1.1, .16, .08, -1], [-152, -22, .5, 1.2, .3, .14, 1], [136, 26, .72, .9, -.2, .1, -1], [118, -66, .44, 1.3, -.34, .2, 1], [-78, -92, .58, 1, .18, .17, -1], [26, -118, .34, 1.3, -.12, .25, 1]];
  const SPORE = shape([[-8, 0, 1], [-2, 7, 1], [8, 4, 1], [6, -5, 1], [-2, -7, 1]]);

  /* ---------- magical girl: a long ribbon winds itself round the champion from the feet up, then lashes out in streamers, a very long one, a middle one and short ones ---------- */
  const MG = D.palette('t magicalgirl', { DEEP: '#b52a4e', LIT: '#ff8e92', CORE: '#fff1d6' }), MC = D.PALETTE[MG];
  /* the way it goes, how long, how wide, how often it turns over, how far it swings out, when */
  const STREAMERS = [[.5, 390, 47, 3, 74, 0], [2.72, 250, 31, 2, -58, .04], [-2.3, 150, 21, 2, 34, .07], [-.72, 118, 15, 1, -26, .05], [1.62, 96, 12, 1, 20, .1]];
  /* a sparkle: four thin arms, none of them as long as the next */
  const SPARK = shape([[-16, 1], [-3, 4], [0, 34], [4, 5], [22, 0], [4, -4], [1, -21], [-3, -4]]);

  /* ---------- comet: a falling star. A cut stone with three torn banners behind it, that skips over the street twice like a flat stone over water ---------- */
  const CM = D.palette('t comet', { DEEP: '#2f6fd0', LIT: '#9fd6ff', CORE: '#fffbe4' }), MM = D.PALETTE[CM];
  const ROCK = shape([[46, 4], [22, 30], [-10, 26], [-30, 34], [-24, 6], [-38, -12], [-12, -30], [20, -22]]), ROCKLIT = shape([[42, 5], [20, 26], [-8, 22], [2, 2], [18, -8]]);
  /* its tail: three banners of different length that share one root, stepped at their ends */
  const BANNER = [[[18, 26], [-40, 40, 1], [-130, 70, 1], [-190, 66], [-150, 52], [-210, 40], [-120, 26, 1], [-250, 18], [-236, 6], [-360, -4], [-220, -12, 1], [-150, -16], [-170, -34], [-90, -28, 1], [-30, -30, 1], [14, -22]], [[18, 26], [-46, 32, 1], [-120, 48, 1], [-240, 78], [-170, 44], [-190, 24], [-110, 18, 1], [-200, 2], [-190, -8], [-300, -34], [-200, -26, 1], [-130, -22], [-140, -46], [-84, -36, 1], [-30, -32, 1], [14, -22]]];
  const BANNERLIT = [[16, 14], [-50, 20, 1], [-130, 34], [-90, 12, 1], [-230, -2], [-90, -10, 1], [-100, -20], [-30, -18, 1], [12, -12]];
  /* where it touches the street: a wing of light thrown forward and a small one back */
  const SKIP = shape([[-46, 0], [-60, 26], [-28, 18, 1], [-8, 10, 1], [20, 34, 1], [62, 92], [58, 48, 1], [118, 66], [76, 20, 1], [92, 0]]);

  /* ---------- constellation: stars light up over the street, lines join them into a whale, and the whale dives through the target ---------- */
  const CN = D.palette('t constellation', { DEEP: '#2c4a9c', LIT: '#8db4f5', CORE: '#fff6d8' }), NC = D.PALETTE[CN];
  const DOTS = [[168, 14], [120, 58], [44, 76], [-46, 56], [-122, 22], [-196, 62], [-206, -4], [-150, 2], [-60, -14], [30, -40], [112, -34], [62, -6], [28, -92]], JOIN = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 8], [8, 9], [9, 10], [10, 0], [2, 11], [11, 10], [11, 12]];
  const WHALE = shape([[172, 16, 1], [150, 46, 1], [104, 70, 1], [40, 80, 1], [-44, 60, 1], [-118, 26, 1], [-150, 44, 1], [-204, 74], [-184, 34, 1], [-162, 14, 1], [-218, -10], [-160, -16, 1], [-116, -2, 1], [-58, -22, 1], [6, -42, 1], [14, -76, 1], [0, -108], [44, -82, 1], [58, -46, 1], [112, -42, 1], [158, -16, 1]]);
  const BELLY = shape([[166, 6, 1], [120, 4, 1], [60, -14, 1], [-20, -16, 1], [-70, -16], [0, -38, 1], [60, -42, 1], [112, -38, 1], [154, -14, 1]]), BACK = shape([[146, 44], [100, 62, 1], [40, 72, 1], [-20, 60], [40, 56, 1], [96, 50, 1]]);

  /* ---------- foresight: an eye opens over the target, looks to both sides, and finds them ---------- */
  const FO = D.palette('t foresight', { DEEP: '#8e2f5c', LIT: '#f0b45c', CORE: '#fff6de', GHOST: '#331026' }), FS = D.PALETTE[FO];
  /* lids: shut, wide open, narrowed. The corners are not level, and the upper lid is the heavier one */
  const LIDS = [[[-132, -8], [-80, -14, 1], [-10, -20, 1], [70, -10, 1], [140, 14], [70, -18, 1], [-10, -28, 1], [-80, -20, 1]], [[-132, -8], [-92, 40, 1], [-14, 66, 1], [72, 46, 1], [140, 14], [84, -24, 1], [0, -46, 1], [-84, -34, 1]], [[-132, -8], [-86, 18, 1], [-12, 30, 1], [70, 24, 1], [140, 14], [80, -20, 1], [0, -38, 1], [-84, -28, 1]]];
  /* the upper lid with its lashes, one mass of uneven wedges. Each lash: where on the lid, how long, how far it leans */
  const LASHES = [[-.5, 30, -.75], [-.12, 52, -.3], [.36, 104, .55], [.72, 62, 1]];
  const IRIS = shape([[0, 44, 1], [26, 30], [34, 2, 1], [24, -30], [0, -42, 1], [-28, -28], [-35, 0, 1], [-24, 32]]), SLITS = shape([[1, 36], [10, 8, 1], [2, -34], [-8, -4, 1]]), RAYS = shape([[-18, 28], [-6, 20, 1], [-10, -6, 1], [-24, -20], [-28, 2, 1]]);

  /* ---------- gravity: the street breaks into plates that hang in the air, and all of them come down at once ---------- */
  const GR = D.palette('t gravity', { DEEP: '#4d4668', LIT: '#8d86ad', CORE: '#d8d2ec', GHOST: '#1f1a30' }), GC = D.PALETTE[GR];
  /* plates as they lie in the street, with the same edges as their neighbors. [where, corners, how high, when] */
  const PLATES = [[[-52, 38], [[-118, 96], [-30, 128], [22, 74], [4, 12], [-84, -6], [-140, 34]], 96, 0], [[86, 70], [[22, 74], [44, 136], [130, 112], [158, 40], [90, 14], [4, 12]], 150, .07], [[92, -44], [[90, 14], [158, 40], [176, -48], [104, -96], [40, -50]], 74, .13], [[-8, -62], [[4, 12], [90, 14], [40, -50], [30, -128], [-52, -118], [-60, -46]], 116, .04], [[-116, -54], [[-84, -6], [-140, 34], [-186, -28], [-138, -98], [-52, -118], [-60, -46]], 58, .1], [[-150, 92], [[-140, 34], [-118, 96], [-168, 120], [-198, 70]], 176, .16], [[150, -122], [[104, -96], [176, -48], [204, -100], [140, -142]], 138, .2]].map(([[x, y], P, h, late]) => { const at = P.map(p => [p[0] - x, p[1] - y]); return { x, y, h, late, P: at, S: shape(at.map(p => [p[0] * .97, p[1] * .97])), T: shape(at.map((p, i) => [p[0] * (i % 2 ? .5 : .74) - 6, p[1] * (i % 2 ? .6 : .8) + 8])) }; });

  /* ---------- aurora: a curtain of light unrolls across the street behind the target, with real folds, and its hem brushes the ground ---------- */
  const AU = D.palette('t aurora', { DEEP: '#1e8f78', LIT: '#74f0a8', CORE: '#f2ffd6', MID: '#7a5ad0' }), AR = D.PALETTE[AU];

  /* ---------- spellbook: a heavy book opens in front of the champion, its pages turn by themselves, tear out and fly at the target ---------- */
  const SB = D.palette('t spellbook', { DEEP: '#7e2436', LIT: '#e6cfa0', CORE: '#fffaea', GHOST: '#3a1420' }), BK = D.PALETTE[SB];
  /* one half of the open book, seen from above and in front: cover, the block of pages, the top page with its lines */
  const COVER = shape([[0, -46], [100, -34], [112, 50], [104, 60], [0, 46]]), BLOCK = shape([[0, -38], [30, -26, 1], [92, -28], [98, 46], [40, 56, 1], [0, 40]]), LEAF = shape([[0, -28], [34, -14, 1], [90, -18], [96, 48], [42, 60, 1], [0, 44]]);
  const LINES = [[14, 32, 66, 7], [16, 16, 44, 6], [18, 0, 62, 7]].map(([x, y, l, w]) => shape([[x, y], [x + l * .5, y + 7, 1], [x + l, y + 4], [x + l, y + 4 - w], [x + l * .5, y + 7 - w, 1], [x, y - w]]));
  /* a page in the air: flat, bent, nearly from its edge */
  const SHEET = [[[-34, -22], [-6, -30, 1], [32, -20], [36, 24], [0, 14, 1], [-30, 26]], [[-36, -10], [-4, 6, 1], [34, -14], [30, 16], [0, 34, 1], [-32, 14]], [[-34, -4], [-4, -12, 1], [36, 4], [34, 12], [0, -2, 1], [-32, 8]]];
  const SHEETIN = P => shape([P[0], P[1], [mix(P[2][0], P[1][0], .3), mix(P[2][1], P[1][1], .3)], [mix(P[4][0], P[1][0], .55), mix(P[4][1], P[1][1], .55), 1], [mix(P[5][0], P[0][0], .4), mix(P[5][1], P[0][1], .4)]]);

  return [{
    key: 'arcane',
    name: 'Arcane magic',
    say: 'A ray made of pure magic beats its wings once, flies through the target and tears apart.',
    style: 2,
    lasts: 1.15,
    pic: .3,
    play(S) {
      S.move('q', .1);
      scene(S, S.me, 1.15, A, (q, t) => {
        /* pulled back and folded, then it goes, and glides on past the target */
        const go = t < .12 ? -16 * out(t / .12) : mix(-16, q.far + 215, out((t - .12) / .62, 2.2)), C = [q.x + q.dx * (go + 30), q.y + q.dy * (go + 30), 96], age = leave(t, .62, 1.1);
        const P = through(RAY, [0, .2, .4, .75], t), sway = p => [p[0], p[1] + (p[0] < 0 ? Math.sin(t * 17 + p[0] / 48) * p[0] * -.09 : 0)], S0 = shape(both(P)), wide = clamp(P[5][1] / 176, .3, 1.1), s = t < .12 ? .5 + .4 * out(t / .12) : 1.12;
        behind(C, 170, .75 * dim(age));
        const V = (H, k) => shape(both(H.map(([x, y, f]) => [x + (P[5][0] - 10) * (y / 150) * k, y * wide, f])));
        stack(C, q.f, [[S0, AC.DEEP], [V(RAYLIT, .8), AC.LIT], [V(RAYCORE, .5), AC.CORE]], { s, bend: sway }, { age, seed: q.seed, from: [-1, 0] });
        if (age <= 0) for (const m of [1, -1]) stack(C, q.f, [[GILL, AC.DEEP]], { s: s * .9, sy: m, x: 20 * s });
        /* scraps of its wings stay behind on both sides of the way */
        const g = dice(q.seed + 4);
        for (let i = 0; i < 9; i++) { const at = g(.06, 1) * q.far, side = (i % 2 ? 1 : -1) * g(40, 120), T0 = .16 + .3 * at / q.far, k = (t - T0) / g(.3, .5), len = g(26, 60), w = g(4, 9), a = side > 0 ? .25 : -.25; if (k > 0 && k < 1) D.K.top.strip(3, [q.x + q.dx * (at + 60 * k), q.y + q.dy * (at + 60 * k), 80], q.f, [[-len * (1 - k), side * .9, 0, 0], [0, side, w * (1 - k), w * .4 * (1 - k)], [len * .5, side + a * 30, 0, 0]], i % 3 ? AC.LIT : AC.DEEP); }
      });
      scene(S, S.foe, .55, A, (q, t) => { const k = pop(t, .045), age = leave(t, .1, .5); behind(q.C, 150, .8 * dim(age)); stack(q.C, q.w, [[WAKE, AC.LIT], [WAKEIN, AC.CORE]], { sx: 1.25 * k, sy: 1.25 * (.5 + .5 * k) }, { age, seed: q.seed, from: [-1, 0] }); }, { wait: .3, under: true });
    }
  }, {
    key: 'runes',
    name: 'Runes and glyphs',
    say: 'A big letter is cut into the street, stroke by stroke, and rises out of the ground.',
    style: 2,
    lasts: 1.9,
    pic: .95,
    play(S) {
      scene(S, S.foe, 1.9, R, (q, t) => {
        const C = [q.x, q.y, 5], up = t < .62 ? 0 : pop(t - .62, .09), age = leave(t, 1.35, 1.85), flash = t > .54 && t < .62, left = 1 - between(t, 1.3, 1.9), g = dice(q.seed);
        for (const s of STROKES) {
          if (t <= s[5]) continue;
          const k = out((t - s[5]) / .1, 2), [S0, w] = cut(s, k);
          /* the groove stays in the street */
          D.K.top.fill(1, C, GROUND, S0, up ? RC.GHOST : RC.DEEP, up ? .55 * left : 1, w);
          if (!up) D.K.top.fill(2, C, GROUND, cut(s, k, 5)[0], flash || k < .9 ? RC.CORE : RC.LIT, 1, { ...w, y: w.y + 7 });
          /* chips fly where the chisel is */
          for (let i = 0; i < 4; i++) { const a = g(0, TAU), f = t - s[5] - .06, z = 6 + g(200, 380) * f - 1000 * f * f, r = g(40, 150) * f; if (f > 0 && z > 5) D.K.top.fill(6, [q.x + s[2] + Math.cos(a) * r, q.y + s[3] + Math.sin(a) * r, z], CARD, CHIP, i ? RC.LIT : RC.CORE, 1, { a: a + f * 9, s: g(.7, 1.3) }); }
        }
        if (!up) return;
        /* the letter stands up behind the target, like a page that is turned toward the camera. Its thickness is the same letter again, a little behind */
        const lean = Math.min(1.08, up) * Math.PI / 2, rise = 214 * Math.min(1, up) + 20 * between(t, .8, 1.8), b = { u: [1, 0, 0], v: [0, Math.cos(lean * .72), Math.sin(lean * .72)] }, M = [q.x, q.y + 60 * Math.min(1, up), 8 + rise * .86];
        behind([M[0], M[1], M[2]], 280, .5 * Math.min(1, up) * dim(age));
        for (const h of [16, 8]) for (const s of STROKES) { const [S0, w] = cut(s, 1); stack([M[0] + h * .7, M[1] + h * .5, M[2] - h * .5], b, [[S0, RC.DEEP]], w, { age, seed: q.seed }); }
        for (const s of STROKES) { const [S0, w] = cut(s, 1), late = t - .7 - s[5]; stack(M, b, [[S0, late > 0 && late < .1 ? RC.CORE : RC.LIT]], w, { age, seed: q.seed, layer: 5 }); if (late > .1) stack(M, b, [[cut(s, .62, 7)[0], RC.CORE]], { ...w, x: w.x + 3, y: w.y + 5 }, { age, seed: q.seed, layer: 6 }); }
      }, { under: true });
    }
  }, {
    key: 'holy',
    name: 'Holy light',
    say: 'A church window opens behind the target, and its light falls onto the street.',
    style: 2,
    lasts: 2,
    pic: .7,
    play(S) {
      scene(S, S.foe, 2, H, (q, t) => {
        const C = [q.x, q.y + 46, 4], up = out(t / .1), open = t < .13 ? 0 : pop(t - .13, .05), age = leave(t, 1.4, 1.95), at = { sx: .05 + .95 * open, sy: up }, seed = q.seed;
        behind([q.x, q.y + 46, 190], 270, .55 * open * dim(age));
        if (!open) return stack(C, STAND, [[SLIT, HC.CORE]], { sy: up });
        /* the light on the street, one pane after the other */
        for (const [i, [, c, S1]] of GLASS.entries()) { const k = out((t - .24 - i * .045) / .16); if (k > 0) stack([q.x, q.y + 40, 5], GROUND, [[S1, c]], { sy: k, sx: .7 + .3 * k }, { age: Math.max(0, age - .15 + i * .02), seed, box: [30, -170, 190], alpha: .82, layer: 0 }); }
        stack(C, STAND, [[WINDOW, HC.DEEP]], at, { age, seed, box: [0, 160, 180] });
        for (const [i, [S0, c]] of GLASS.entries()) { const lit = t > .22 + i * .045; stack(C, STAND, [[S0, lit ? c : HC.DARK]], at, { age, seed, box: [0, 160, 180], layer: 5 }); }
      }, { under: true });
      /* dust in the light, slowly down */
      scene(S, S.foe, 1.4, H, (q, t) => { const g = dice(q.seed); for (let i = 0; i < 12; i++) { const x = g(-80, 110), y = g(-150, 20), z = g(40, 210) - 40 * t, s = g(3, 7), k = Math.sin(Math.PI * clamp((t - g(0, .4)) / g(.6, 1), 0, 1)); if (z > 6 && k > .02) D.K.top.fill(6, [q.x + x + 10 * Math.sin(t * 3 + i), q.y + y, z], CARD, CHIP, HC.CORE, 1, { a: t * 2 + i, s: s * k / 12 }); } }, { wait: .4 });
    }
  }, {
    key: 'solar',
    name: 'Solar',
    say: 'Half a sun comes up behind the target and throws long planks of light over the street.',
    style: 2,
    lasts: 2,
    pic: .75,
    play(S) {
      scene(S, S.foe, 2, SO, (q, t) => {
        const up = pop(t, .1), down = leave(t, 1.35, 1.9), r = 152, C = [q.x, q.y + 58, 5], sink = 1.06 * (1 - Math.min(1, up)) + down, g = dice(q.seed);
        D.light(q.x, q.y, 80, 420, 1.1 * (1 - down));
        behind([q.x, q.y + 58, 70], 330, .6 * Math.min(1, up) * (1 - down));
        /* the light sweeps round over the street while the sun climbs */
        for (const [a, l, w, late] of PLANKS) { const k = pop(t - .1 - late, .09), z = leave(t, 1.15 + late, 1.7 + late); if (k > 0 && z < 1) stack([q.x, q.y + 58, 5], GROUND, [[PLANK, SC.LIT]], { a: a - .3 * (1 - Math.min(1, k)) + .16 * t, sx: l * k * 1.15, sy: w * (1 - z) }, { alpha: .62, layer: 0 }); }
        /* it comes up from under the street: what is still below is cut off */
        const cutoff = p => [p[0], Math.max(p[1] - sink * r, 0)], put = (S0, c, layer, x = 0) => stack(C, STAND, [[S0, c]], { x, bend: cutoff }, { layer });
        /* the bands slide down through the sun, as in hot air */
        const slip = t * .1 % .06;
        for (const [i, [y0, y1, tilt, c, x]] of BANDS.entries()) put(band(r, y0 * r, Math.min(1, y1 + slip) * r, tilt * r), SC[c], 2, r * x * (1 + .35 * Math.sin(D.held(t, 12) * .9 + i * 2)));
        put(band(r * .985, (.6 + slip) * r, r * .985, .05 * r), SC.CORE, 3);
      }, { under: true });
    }
  }, {
    key: 'lunar',
    name: 'Lunar',
    say: 'The moon goes through its phases over the target. The full one is broken: it drops and bursts apart on the street.',
    style: 2,
    lasts: 2,
    pic: .5,
    play(S) {
      scene(S, S.foe, 2, L, (q, t) => {
        const merge = ease(t, .62, .86), drop = between(t, .9, 1.02) ** 2, age = leave(t, 1.45, 1.95), g = dice(q.seed);
        const place = a => [q.x + Math.cos(a) * 196, q.y, 106 + Math.sin(a) * 176];
        if (drop < 1) {
          const full = place(Math.PI / 2);
          behind([full[0], full[1], full[2] * (1 - drop) + 10], 170, .7 * between(t, .2, .4));
          for (const [i, [parts, a0, s]] of MOONS.entries()) {
            const p = pop(t - i * .06, .05), a = mix(a0, Math.PI / 2, merge ** 1.6);
            if (p <= 0 || (i !== 2 && merge >= 1)) continue;
            const C = place(a), k = i === 2 ? s * p * (1 + .3 * merge) * (1 - .15 * drop) : s * p * (1 - .5 * merge ** 3);
            C[2] = mix(C[2], 8, drop);
            if (i !== 2) stack(C, CARD, parts, { s: k, a: (Math.PI / 2 - a0) * -.35 }, { layer: 4 });
          }
          /* the full moon tips over while it falls, until it lies flat */
          const p = pop(t - .12, .05), C = place(Math.PI / 2), f = drop; C[2] = mix(C[2], 8, drop);
          if (p > 0) moon(C, { u: [1, 0, 0], v: [0, mix(UP[1], 1, f), mix(UP[2], 0, f)] }, 1.12 * p * (1 + .3 * merge), .2 + .12 * Math.sin(t * 4), { layer: 5 });
          return;
        }
        const T0 = t - 1.02, k = 1.45 + 1.15 * pop(T0, .06);
        D.K.low.round(0, [q.x, q.y, 4], GROUND, 250, LC.DEEP, .55 * dim(age), D.GLOW, .2);
        moon([q.x, q.y, 6], GROUND, k, .6 + 1.5 * pop(T0, .05) + 1.2 * age, { age, seed: q.seed, box: [0, 0, 78] });
        /* what splashes up at its rim: upright slabs, tall on one side */
        for (const [a, h, w] of [[.2, 62, 20], [.62, 30, 13], [2.5, 92, 26], [2.95, 46, 17], [3.7, 24, 14], [5.5, 38, 15]]) { const up = pop(T0, .05) * (1 - leave(T0, .16, .42)); if (up > 0) stack([q.x + Math.cos(a) * 152, q.y + Math.sin(a) * 152, 5], STAND, [[SPLASH, a > 3 ? LC.LIT : LC.DEEP]], { sx: w / 20 * (Math.cos(a) > 0 ? 1 : -1), sy: h / 90 * up }); }
      }, { under: true });
    }
  }, {
    key: 'cosmic',
    name: 'Cosmic and stars',
    say: 'A galaxy unwinds on the street, turns around the target, and winds itself up into one star.',
    style: 2,
    lasts: 2.2,
    pic: .75,
    play(S) {
      scene(S, S.foe, 2.2, CO, (q, t) => {
        const open = pop(t, .1), shut = leave(t, 1.35, 1.85), C = [q.x, q.y, 6], turn = -1.1 * t - 5 * shut, r = (.15 + .85 * open) * (1 - .93 * shut), wind = 1.7 * (1 - open) + 2.6 * shut, g = dice(q.seed);
        /* the further in, the more it has turned: this winds the arms up */
        const bend = p => { const l = Math.hypot(p[0], p[1]), a = turn + wind * (1 - l / 230), c = Math.cos(a), n = Math.sin(a); return [p[0] * c - p[1] * n, p[0] * n + p[1] * c]; };
        if (t < 1.85) {
          D.K.low.round(0, C, GROUND, 270 * r, CC.DEEP, .6, D.GLOW, .4);
          stack(C, GROUND, ARMS.map(([S0, c]) => [S0, CC[c]]), { s: r, bend });
          /* stars, each at its own place, turning along */
          for (let i = 0; i < 22; i++) { const l = g(50, 225), a = g(0, TAU) + turn + wind * (1 - l / 230), s = g(.35, 1) * (i % 7 ? 1 : 1.9) * (.75 + .25 * Math.sin(t * 9 + i * 2)); D.K.top.fill(6, [q.x + Math.cos(a) * l * r, q.y + Math.sin(a) * l * r, 10 + 30 * shut], CARD, GLINT, i % 3 ? CC.CORE : CC.LIT, 1, { s: s * Math.min(1, r * 1.4), a: i }); }
        }
        /* all of it in one star, for a moment */
        const T1 = t - 1.78, k = pop(T1, .04) * (1 - leave(T1, .1, .4));
        if (k > 0) { behind([q.x, q.y, 60], 220, k); stack([q.x, q.y, 70], CARD, [[NOVA, CC.LIT], [NOVAIN, CC.CORE]], { sx: 1.3 * k, sy: 1.3 * k ** .6 }); }
      }, { under: true });
    }
  }, {
    key: 'time',
    name: 'Time',
    say: 'The champion rushes ahead. A clock runs backwards under them and pulls them back to where they were.',
    style: 2,
    lasts: 1.9,
    pic: .95,
    play(S) {
      S.run(190, .3);
      S.at(.78, () => S.run(-190, .5));
      /* where they were: footprints of light, taken up again on the way back */
      scene(S, S.me, 1.35, TI, (q, t) => { for (let i = 0; i < 5; i++) { const d = 14 + i * 38, on = t > d / 190 * .22, off = t > .82 + (1 - Math.sqrt(d / 190)) * .34; if (on && !off) stack([q.x + q.dx * d, q.y + q.dy * d, 5], q.f, [[STEP, i % 2 ? TC.LIT : TC.DEEP]], { y: i % 2 ? 17 : -17, s: 1.5, sy: i % 2 ? 1 : -1 }); } }, { under: true });
      scene(S, S.me, 1.55, TI, (q, t) => {
        const C = [q.x, q.y, 5], k = pop(t, .06), age = leave(t, 1.15, 1.5);
        /* forward three ticks, each a jump, then all the way back, faster and faster */
        const back = between(t, .42, .98) ** 1.7, tick = Math.min(3, Math.floor(t / .11)) + Math.min(1, (t % .11) / .03) * (t < .33 ? 1 : 0), long = Math.PI / 2 - (Math.min(3, tick) * TAU / 12 + .4) * (1 - back) + TAU * 2 * back, short = 2.5 + (long - Math.PI / 2) / 6;
        D.K.low.round(0, C, GROUND, 220 * k, TC.DEEP, .4 * dim(age), D.GLOW, .2);
        /* the time that is taken back: a flat slice behind the long hand */
        if (back > .02 && back < 1) { const w = Math.min(1.5, back * 6), P = [[0, 0], ...Array.from({ length: 12 }, (_, i) => { const a = long - w * i / 11, r = 190 - 26 * i / 11; return [Math.cos(a) * r, Math.sin(a) * r]; })]; stack(C, GROUND, [[shape(P), TC.DEEP]], null, { alpha: .6, layer: 1 }); }
        for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - i / 12 * TAU, big = i % 3 === 0, on = pop(t - i * .012, .04), lit = Math.abs(((long - a) % TAU + TAU * 1.5) % TAU - Math.PI) < .34; if (on > 0) stack(C, { ...GROUND }, [[big ? HOUR : MARK, lit ? TC.CORE : big ? TC.LIT : TC.DEEP]], { x: Math.cos(a) * 216, y: Math.sin(a) * 216, a: a - Math.PI / 2, s: (i ? big ? 1.6 : i % 2 ? 1.3 : 1.7 : 2.5) * on, sy: 1 - clamp(age * 1.5 - i * .04, 0, 1) }, { layer: 2 }); }
        stack(C, GROUND, [[HAND2, TC.LIT]], { a: short, s: 1.35 * k, sy: 1.05 }, { age, seed: q.seed, layer: 3 });
        stack(C, GROUND, [[HAND, TC.CORE]], { a: long, s: 1.28 * k, sy: 1.3 }, { age, seed: q.seed, layer: 4 });
      }, { wait: .3, follow: S.u, under: true });
    }
  }, {
    key: 'spirit',
    name: 'Spirit energy',
    say: 'The spirit of a stag rises behind the champion, its antlers grow, and it charges through the target.',
    style: 2,
    lasts: 1.6,
    pic: .48,
    play(S) {
      S.at(.5, () => S.move('q', .1));
      scene(S, S.me, 1.6, SP, (q, t) => {
        const side = q.dx < -.02 ? -1 : 1, up = pop(t, .08), grow = pop(t - .1, .09), low = ease(t, .42, .62), go = between(t, .62, .92) ** 1.4, age = leave(t, .9, 1.45), x = -22 * low + (q.far + 150) * go - 24, C = [q.x + q.dx * x, q.y + q.dy * x + 16, 16 + 34 * go], s = .98;
        behind([C[0], C[1], C[2] + 130], 250, .55 * Math.min(1, up) * dim(age));
        const tip = -.62 * low + .5 * between(t, .9, 1.1), breath = 1 + .015 * Math.sin(t * 9), trail = 1 + .9 * go * (1 - age);
        /* the neck streams out behind it while it runs */
        const bend = p => { const f = clamp(1 - p[1] / 120, 0, 1); return [p[0] - f * f * 130 * (trail - 1) - f * 16 * Math.sin(t * 8 + p[1] / 30) * .5, p[1]]; };
        const head = { sx: side * s, sy: s * up * breath, a: tip * side, bend };
        const horn = { ...head, bend: p => bend([p[0] * (.35 + .65 * grow), 156 + (p[1] - 156) * Math.max(.05, grow)]) };
        const o = { age, seed: q.seed, from: [-1, -.5], box: [0, 150, 190] };
        if (grow > 0) stack(C, STAND, [[FAR, PC.DEEP]], horn, o);
        stack(C, STAND, [[STAG, PC.DEEP]], head, o);
        if (grow > 0) stack(C, STAND, [[NEAR, PC.LIT]], horn, o);
        stack(C, STAND, [[STAGLIT, PC.LIT], [STAGEYE, PC.CORE]], head, o);
      }, { under: true });
      scene(S, S.foe, .5, SP, (q, t) => { const k = pop(t, .04), age = leave(t, .1, .46), side = q.dx < -.02 ? -1 : 1; stack(q.C, q.w, [[GORE, PC.LIT]], { s: 1.2 * k }, { age, seed: q.seed, from: [-1, 0], box: [58, 20, 110] }); stack(q.C, q.w, [[GOREIN, PC.CORE]], { s: 1.2 * k }, { age, seed: q.seed, from: [-1, 0], box: [58, 20, 110] }); }, { wait: .82, under: true });
    }
  }, {
    key: 'illusion',
    name: 'Illusion and mirrors',
    say: 'Two mirrors swing open beside the target. Its likenesses step out of them and cross, and everything shatters.',
    style: 2,
    lasts: 1.8,
    pic: .62,
    play(S) {
      scene(S, S.foe, 1.8, I, (q, t) => {
        const T1 = t - 1.02, g = dice(q.seed);
        for (const m of [-1, 1]) {
          const late = m > 0 ? .07 : 0, open = pop(t - late, .07), C = [q.x + m * 158, q.y + 34, 14], w = { sx: -m * Math.max(.03, open), sy: Math.min(1, .4 + open) };
          if (t <= late) continue;
          behind([C[0], C[1], 110], 190, .4 * Math.min(1, open) * (1 - between(T1, 0, .4)));
          if (T1 < 0) {
            stack(C, STAND, [[MIRROR, IC.DEEP], [PANE, IC.LIT]], w);
            /* a light runs over the glass, and somebody is in there until they step out */
            const out1 = t > .52; if (!out1 && t > .2) stack([C[0] + m * 4, C[1], 34], STAND, [[LIKE, IC.DEEP]], { sx: -m * open * .86, sy: .92 }, { layer: 5 });
            for (const [i, S0] of GLARE.entries()) if (out1 || t < .24 || i) stack(C, STAND, [[S0, IC.CORE]], w, { layer: 5 });
          }
          else for (const [i, [x, y, S0, S1]] of PIECES.entries()) {
            /* for a moment the pieces only stand apart, then they fall, the lowest first */
            const apart = pop(T1, .05) * .2, f = Math.max(0, T1 - .16 - y / 1500), z = 14 + y * (1 + apart * .3) - 1100 * f * f, k = 1 - leave(T1, .45, .74); if (z < 4 || k <= 0) continue;
            stack([C[0] - m * x * (1 + apart) * 1.05 - m * g(20, 90) * f, C[1], z], STAND, [[S0, i % 3 === 1 ? IC.CORE : IC.LIT], [S1, i % 3 === 1 ? IC.LIT : i % 2 ? IC.CORE : IC.DEEP]], { sx: -m * k * Math.cos(f * (5 + i)), sy: k, a: m * g(-3, 3) * f });
          }
        }
      }, { under: true });
      /* the two likenesses: flat, like cut out of the glass. They go through the target to the other side */
      scene(S, S.foe, .85, I, (q, t) => { for (const m of [-1, 1]) { const go = between(t, .04, .42) ** 1.3, x = m * mix(150, -118, go), age = leave(t, .4, .8); for (const [d, c, a] of [[44, IC.DEEP, .35], [20, IC.LIT, .6]]) if (go > .05 && go < 1) stack([q.x + x + m * d, q.y + m * 14, 6], STAND, [[LIKE, c]], { sx: -m * 1.02, sy: 1.02, a: m * .16 }, { alpha: a, layer: 2 }); stack([q.x + x, q.y + m * 14, 6], STAND, [[LIKE, m > 0 ? IC.CORE : IC.LIT], [LIKELIT, m > 0 ? IC.LIT : IC.CORE]], { sx: -m * 1.02, sy: 1.02, a: go < 1 ? m * .16 : 0 }, { age, seed: q.seed, from: [-1, 0], box: [0, 67, 75] }); } }, { wait: .52 });
    }
  }, {
    key: 'fae',
    name: 'Fae and whimsical',
    say: 'Crooked mushrooms shoot up in a ring around the target and breathe out glowing spores.',
    style: 2,
    lasts: 2.2,
    pic: .8,
    play(S) {
      scene(S, S.foe, 2.2, F, (q, t) => {
        const fade = leave(t, 1.5, 2.1), g = dice(q.seed);
        D.K.low.round(0, [q.x, q.y, 4], GROUND, 240, FC.LIT, .4 * between(t, .1, .4) * dim(fade), D.GLOW, .1);
        for (const [i, [x, y, s, w, lean, late, m]] of RING.entries()) {
          const T0 = t - late, up = pop(T0, .075); if (up <= 0) continue;
          /* the stem comes first and drags its hat along, then the hat springs open and sways */
          const wide = .35 + .65 * pop(T0 - .09, .07), sway = .06 * Math.sin(t * 5 + i * 2) * between(T0, .15, .4), puff = pop(t - .62 - i * .05, .05) * (1 - ease(t, .7 + i * .05, 1)), age = leave(t, 1.42 + i * .05, 1.9 + i * .05), C = [q.x + x, q.y + y, 4], o = { age, seed: q.seed + i, from: [.2, -1], box: [0, 110, 130], layer: y < 0 ? 5 : 4 };
          const bend = p => { const f = clamp(p[1] / 160, 0, 1.4), k = lean * m + sway, b = p[0] * (p[1] > 90 ? wide * w * (1 + .12 * puff) : 1); return [b + 160 * k * f * f, p[1] - (p[1] > 90 ? 9 * puff + (1 - wide) * 20 : 0)]; }, at = { sx: m * s, sy: s * up, bend };
          if (s > 1) behind([C[0], C[1], 180], 210, .45 * up * dim(age));
          stack(C, STAND, [[STEM, FC.DEEP], [STEMLIT, FC.LIT], [GILLS, FC.CORE], [HAT, FC.DEEP], [HATLIT, FC.LIT]], at, o);
        }
        /* spores, out from under each hat, up in slow curls */
        for (let i = 0; i < 26; i++) { const [x, y, s, , , late] = RING[i % 7], T0 = t - .62 - late * .3 - g(0, .25), k = T0 / g(.7, 1.2), a = g(0, TAU), r = g(20, 80) * out(k, 2); if (k > 0 && k < 1) D.K.top.fill(6, [q.x + x + Math.cos(a) * r + 12 * Math.sin(t * 5 + i), q.y + y + Math.sin(a) * r * .5, 120 * s + g(-10, 90) * k], CARD, SPORE, i % 4 ? FC.CORE : FC.LIT, 1, { a: i, s: g(.45, 1.15) * Math.min(1, k * 8) * (1 - k ** 3) }); }
      }, { under: true });
    }
  }, {
    key: 'magicalgirl',
    name: 'Magical girl sparkles',
    say: 'A long ribbon winds around the champion from the feet up, then lashes out in streamers.',
    style: 2,
    lasts: 1.95,
    pic: .86,
    play(S) {
      S.at(.55, () => S.move('w', .1));
      scene(S, S.me, .86, MG, (q, t) => {
        const head = 3.1 * out(t / .5, 1.7), tail = 3.1 * between(t, .4, .78) ** 1.5, n = 84;
        /* small pieces of cloth one after the other: the outside pale, the inside deep. What is behind the champion is drawn under them */
        for (let i = 0; i < n; i++) {
          const f = i / n * 3.1; if (f > head || f < tail) continue;
          const a = f * TAU - 1.2, near = Math.min(1, (head - f) * 5, (f - tail) * 5 + .15), r = 62 + 22 * Math.sin(f * 1.1) + 26 * Math.max(0, 1 - (head - f) * 2.5), z = 14 + 46 * f, w = (21 + 6 * Math.sin(f * 7)) * near, C = [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, z], front = Math.sin(a) < .1, b = { u: [-Math.sin(a), Math.cos(a), .12], v: [Math.cos(a) * .25, Math.sin(a) * .25, 1] }, half = r * TAU / n * 1.75;
          const draw = () => { const T = D.K.top; T.strip(3, C, b, [[-half, 0, w, w], [half, 0, w, w]], front ? MC.LIT : MC.DEEP); if (front) T.strip(4, C, b, [[-half, w * .52, w * .3, w * .3], [half, w * .52, w * .3, w * .3]], MC.CORE); };
          around(a, draw);
        }
      }, { follow: S.u });
      scene(S, S.me, 1.5, MG, (q, t) => {
        const age = leave(t, .62, 1.2), C = [q.x, q.y + 10, 84];
        behind(C, 240, .6 * pop(t, .06) * dim(age));
        for (const [n, [a, long, wide, turns, swing, late]] of STREAMERS.entries()) {
          const T0 = t - late, k = pop(T0, .07); if (k <= 0) continue;
          /* it cracks like a whip: the bend runs along it to its end, and it drifts a little further out while it hangs */
          const at = f => { const x = 18 + long * k * f * (1 + .06 * t), y = swing * Math.sin(f * 4.2 - 5 * out(T0 / .5) + 1.2) * f ** .7 * (1 + .4 * f); return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
          const w = f => wide * (1 - .55 * f) * (.36 + .64 * Math.abs(Math.cos(f * turns * Math.PI + .5 - .8 * T0)) ** .8) * Math.min(1, .25 + f * 5) * (f > .93 ? (1 - f) / .07 : 1) + 1.2;
          const side = (f0, m, by = 1) => { const f = clamp(f0 + m * .035, 0, 1); const [x0, y0] = at(f - .01), [x1, y1] = at(f + .01), l = Math.hypot(x1 - x0, y1 - y0) || 1, [x, y] = at(f), o = m * w(f) * by; return [x - (y1 - y0) / l * o, y + (x1 - x0) / l * o]; };
          /* from one fold to the next it shows its pale outside or its dark inside */
          const folds = [0]; for (let m = 0; m <= turns + 1; m++) { const f = ((m + .5) * Math.PI - .5 + .8 * T0) / (turns * Math.PI); if (f > .03 && f < .97) folds.push(f); } folds.push(1);
          const o = { age: clamp(age * 1.1 - .1 * n * (1 - age), 0, 1), seed: q.seed + n, from: [-Math.cos(a), -Math.sin(a)], box: [Math.cos(a) * long / 2, Math.sin(a) * long / 2, long * .6] };
          for (let i = 0; i + 1 < folds.length; i++) {
            const f0 = folds[i], f1 = folds[i + 1], F = Array.from({ length: 13 }, (_, j) => mix(f0, f1, j / 12)), face = i % 2 === n % 2;
            stack(C, CARD, [[shape([...F.map(f => side(f, 1)), ...F.reverse().map(f => side(f, -1))]), face ? MC.LIT : MC.DEEP]], null, { ...o, layer: 3 });
            if (face && n < 3) { const G = F.slice(0, 9); stack(C, CARD, [[shape([...G.map(f => side(f, .8)), ...G.reverse().map(f => side(f, .5))]), MC.CORE]], null, { ...o, layer: 4 }); }
          }
        }
      }, { wait: .6, follow: S.u, under: true });
      scene(S, S.me, 1.3, MG, (q, t) => { const g = dice(q.seed); for (let i = 0; i < 11; i++) { const T0 = t - g(0, .6), k = pop(T0, .04) * (1 - leave(T0, .14, .42)), a = i * 2.4, r = g(80, 170), big = i % 4 ? g(.4, .8) : g(1.1, 1.5); if (k > 0) D.K.top.fill(6, [q.x + Math.cos(a) * r, q.y - 10, 110 + Math.sin(a) * r * .72 + 20 * T0], CARD, SPARK, i % 3 ? MC.CORE : MC.LIT, 1, { sx: big * k, sy: big * k ** .6 }); } }, { wait: .6, follow: S.u });
    }
  }, {
    key: 'comet',
    name: 'Falling star',
    say: 'A star falls out of the sky, skips over the street like a flat stone over water, and breaks on the target.',
    style: 2,
    lasts: 1.6,
    pic: .3,
    play(S) {
      /* where it touches: before the target, on the target, and a last small one behind them */
      const HOPS = [[-520, 620, -.52, 0], [-150, 0, -.34, .34], [0, 26, -.3, .56], [150, 0, 0, .82]], TOPS = [0, 96, 60];
      scene(S, S.foe, 1.6, CM, (q, t) => {
        const at = T => { let i = 0; while (i < 2 && T > HOPS[i + 1][3]) i++; const A = HOPS[i], B = HOPS[i + 1], k = clamp((T - A[3]) / (B[3] - A[3]), 0, 1); return [mix(A[0], B[0], k), i ? mix(A[1], B[1], k) + TOPS[i] * 4 * k * (1 - k) : A[1] * (1 - k ** 1.15)]; };
        const T1 = Math.min(t, .82), [d, h] = at(T1), [d0, h0] = at(Math.max(0, T1 - .02)), [d1, h1] = at(Math.min(.82, T1 + .02)), C = [q.x + q.dx * d, q.y + q.dy * d, 18 + h], end = between(t, .82, 1.2), s = t < .56 ? 1.15 : t < .82 ? .8 : .55;
        /* the way it goes on the screen, so the tail always lies behind it */
        const vx = q.dx * (d1 - d0), vy = q.dy * (d1 - d0) * UP[1] + (h1 - h0) * UP[2], a = Math.atan2(vy, vx), fast = clamp(1 - T1 / 1.1, .3, 1);
        behind(C, 150 * s, .7 * (1 - end));
        if (t < .82) {
          const P = D.morph(BANNER[0], BANNER[1], .5 + .5 * Math.sin(D.held(t, 16) * 1.9)), w = { a, sx: s * (.35 + .75 * fast), sy: s * (.75 + .3 * fast) };
          stack(C, CARD, [[shape(P), MM.DEEP]], w); stack(C, CARD, [[shape(BANNERLIT), MM.LIT]], w);
        }
        stack(C, CARD, [[ROCK, MM.LIT], [ROCKLIT, MM.CORE]], { a: t < .82 ? a + .15 * Math.sin(t * 30) : a - .5 * end, s: s * 1.1 }, { age: end, seed: q.seed, layer: 5 });
        for (const [i, [d2, , , T0]] of HOPS.entries()) { const f = t - T0; if (!i || f <= 0 || f > .5) continue; const k = pop(f, .035), age = leave(f, .1, .46), b = q.dx < -.02 ? -1 : 1, big = [0, .95, 1.8, .6][i]; stack([q.x + q.dx * d2, q.y + q.dy * d2, 5], STAND, [[SKIP, MM.LIT]], { sx: b * big * k, sy: big * k }, { age, seed: q.seed + i, from: [0, -1] }); stack([q.x + q.dx * d2, q.y + q.dy * d2, 5], STAND, [[SKIP, MM.CORE]], { sx: b * big * .62 * k, sy: big * .6 * k }, { age, seed: q.seed + i }); }
        const g = dice(q.seed); for (let i = 0; i < 10; i++) { const f = t - .57, v = g(80, 330), x = v * f, z = 20 + g(180, 420) * f - 900 * f * f, o = g(-90, 90) * f; if (f > 0 && z > 5) D.K.top.fill(6, [q.x + q.dx * x - q.dy * o, q.y + q.dy * x + q.dx * o, z], CARD, CHIP, i % 3 ? MM.LIT : MM.CORE, 1, { a: g(-9, 9) * f, s: g(.6, 1.3) }); }
      }, { under: true });
    }
  }, {
    key: 'constellation',
    name: 'Constellation',
    say: 'Stars light up, lines join them into a whale, and the whale dives through the target.',
    style: 2,
    lasts: 2,
    pic: .92,
    play(S) {
      scene(S, S.foe, 2, CN, (q, t) => {
        const m = q.dx < -.02 ? -1 : 1, go = between(t, .78, 1.34), fill = pop(t - .56, .06), age = leave(t, 1.2, 1.72);
        /* it hangs still while it is drawn, pulls back a little, then goes over in a bow, nose down */
        const x = -70 - 26 * ease(t, .6, .8) + 330 * go ** 1.25, z = 236 + 70 * Math.sin(Math.PI * Math.min(1, go * 1.25)) - 250 * go ** 2.2, a = .22 - 1.25 * ease(go, .1, 1), C = [q.x + m * x * Math.max(.4, Math.abs(q.dx)), q.y + 20 + q.dy * x * .8, Math.max(20, z)], w = { sx: m * .98, sy: .98, a: m * a, bend: p => { const f = p[0] / 200; return [p[0], p[1] - 34 * f * f * Math.sin(t * 6.5) - 20 * go * f * f]; } };
        behind([C[0], C[1], Math.max(130, C[2])], 200, .5 * Math.min(1, fill) * dim(age));
        if (fill > 0) stack(C, CARD, [[WHALE, NC.DEEP], [BELLY, NC.LIT], [BACK, NC.LIT]], w, { age, seed: q.seed, from: [-1, 0], layer: 2 });
        const put = p => { const b = w.bend(p), c = Math.cos(w.a), n = Math.sin(w.a), X = b[0] * w.sx, Y = b[1] * w.sy; return [X * c - Y * n, X * n + Y * c]; };
        const thin = 1 - leave(t, 1.05, 1.4);
        for (const [i, [j, k]] of JOIN.entries()) { const f = clamp((t - .1 - i * .032) / .07, 0, 1); if (f <= 0 || thin <= 0) continue; const A = put(DOTS[j]), B = put(DOTS[k]), E = [mix(A[0], B[0], f), mix(A[1], B[1], f)]; D.K.top.strip(4, C, CARD, [[...A, 3.4 * thin, 3.4 * thin], [...E, 2 * thin, 2 * thin]], NC.CORE); }
        for (const [i, p] of DOTS.entries()) { const T0 = t - i * .03, k = pop(T0, .04) * (1 - leave(t, 1.3 + i * .02, 1.75 + i * .02)), [X, Y] = put(p), s = [1.7, 1, 1.25, .8, 1.1, 1.5, 1, .7, .9, 1.2, .8, 1.35, 1.3][i], drop = Math.max(0, t - 1.32) ** 2 * 420; if (k > 0) D.K.top.fill(5, D.spot([C[0], C[1], Math.max(12, C[2] - drop)], STAND, X, Y), CARD, SPARK, NC.CORE, 1, { s: s * k * (.9 + .15 * Math.sin(t * 13 + i)), a: i * .5 }); }
      });
    }
  }, {
    key: 'foresight',
    name: 'Foresight',
    say: 'An eye opens above the target, looks to both sides, finds them, and shuts.',
    style: 2,
    lasts: 1.9,
    pic: .95,
    play(S) {
      scene(S, S.foe, 1.9, FO, (q, t) => {
        const C = [q.x, q.y + 20, 262 + 5 * Math.sin(t * 4)], wide = pop(t - .1, .06), thin = ease(t, .72, .82), shut = t > 1.4 ? between(t, 1.4, 1.5) : 0, gone = leave(t, 1.52, 1.85), s = (.4 + .6 * pop(t, .05)) * .98;
        const open = D.morph(LIDS[0], D.morph(LIDS[1], LIDS[2], thin), clamp(wide, 0, 1.15) * (1 - shut)), white = shape(open);
        /* it looks left, right, and then down at whoever stands there */
        const look = t < .3 ? 0 : t < .48 ? -34 : t < .7 ? 38 : 0, was = t < .48 ? 0 : t < .7 ? -34 : 38, from = t < .48 ? .3 : t < .7 ? .48 : .7, X = t < .3 ? 0 : mix(was, look, out((t - from) / .05)), Y = t > .7 ? -9 * out((t - .7) / .05) : 6;
        behind(C, 230, .5 * Math.min(1, wide) * dim(gone));
        /* its gaze: a narrow blade of light down to the street, on the target alone */
        const gaze = pop(t - .78, .05) * (1 - ease(t, 1.32, 1.44)); if (gaze > 0) { const y = -C[2] * UP[2]; stack([q.x, q.y + 20, C[2]], CARD, [[shape([[-12, -34], [14, -36], [74 * gaze, y * .97], [18 * gaze, y * 1.06], [-62 * gaze, y * .98]]), FS.LIT]], null, { alpha: .5, layer: 0 }); }
        const o = { age: gone, seed: q.seed, from: [-1, 0], box: [0, 10, 150] };
        stack(C, CARD, [[white, FS.CORE]], { s }, { ...o, layer: 2 });
        /* the iris is cut off by the lids */
        const edge = (x, up) => { const L = up ? [open[0], open[1], open[2], open[3], open[4]] : [open[0], open[7], open[6], open[5], open[4]]; let i = 0; while (i < 3 && x > L[i + 1][0]) i++; return mix(L[i][1], L[i + 1][1], clamp((x - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1)); };
        const inlid = p => { const x = p[0] + X, y = p[1] + Y; return [x, clamp(y, edge(x, 0) + 2, Math.max(edge(x, 0) + 2, edge(x, 1)))]; };
        if (shut < .9 && wide > .2) { const k = t > .74 ? .86 : 1; stack(C, CARD, [[IRIS, FS.DEEP], [RAYS, FS.LIT], [SLITS, FS.GHOST]], { s, bend: p => inlid([p[0] * 1.12, p[1] * 1.12 * k]) }, { ...o, layer: 3 }); }
        /* the upper lid and its lashes are one piece, thick toward the outer corner */
        const top = open.slice(0, 5), L = [], lid = u => { const x = mix(-132, 140, (u + 1) / 2); return [x, edge(x, 1)]; };
        for (const [u, l, lean] of LASHES) { const [x0, y0] = lid(u - .15), [x1, y1] = lid(u + .13), up = 1 - 1.45 * (1 - clamp(wide, 0, 1) * (1 - shut)), mx = (x0 + x1) / 2 + Math.sin(lean) * l; L.push([x0, y0 + 8, 1], [mx, Math.max(y0, y1) + 6 + Math.cos(lean) * l * up], [x1, y1 + 10, 1]); }
        stack(C, CARD, [[shape([top[0], ...L, [152, 24], ...top.slice(1, 4).reverse().map(p => [p[0], p[1] - 5, 1])]), FS.DEEP]], { s }, { ...o, layer: 4 });
      });
    }
  }, {
    key: 'gravity',
    name: 'Gravity',
    say: 'The street around the target breaks into plates that hang in the air, then all of them slam down.',
    style: 2,
    lasts: 1.9,
    pic: .7,
    play(S) {
      scene(S, S.foe, 1.9, GR, (q, t) => {
        const fade = 1 - between(t, 1.5, 1.88), fallAt = .98;
        D.K.low.round(0, [q.x, q.y, 4], GROUND, 300, '#7d5cff', .5 * between(t, 0, .2) * (1 - between(t, .95, 1.1)), D.GLOW, .1);
        /* the hole each one leaves, then its cracked edge */
        for (const p of PLATES) if (t > p.late * .6) D.K.top.fill(0, [q.x + p.x * 1.02, q.y + p.y * 1.02, 4], GROUND, p.S, GC.GHOST, .82 * fade, { s: 1.03 });
        for (const [i, p] of [...PLATES].sort((a, b) => b.y - a.y).entries()) {
          const up = pop(t - p.late, .13), f = between(t, fallAt + p.late * .25, fallAt + p.late * .25 + .1) ** 2, bob = 7 * Math.sin(t * 3.4 + i * 1.7) * between(t, .3, .5), hit = t - fallAt - p.late * .25 - .1, bump = hit > 0 ? 13 * Math.exp(-hit * 13) * Math.abs(Math.sin(hit * 26)) : 0, z = 5 + (p.h * up + bob) * (1 - f) + bump;
          if (up <= 0) continue;
          /* hanging, it leans a little: its far side is higher or lower than its near side */
          const tx = .16 * Math.sin(i * 2.1 + t) * up * (1 - f), ty = .2 * Math.cos(i * 1.3 + t * .8) * up * (1 - f), b = { u: [1, 0, tx], v: [0, 1, ty] }, C = [q.x + p.x * (1 + .1 * up * (1 - f)), q.y + p.y * (1 + .1 * up * (1 - f)), z], deep = 26, alpha = hit > .4 ? fade : 1;
          const down = P => [C[0] + P[0] * .97, C[1] + P[1] * .97, z + P[0] * .97 * tx + P[1] * .97 * ty];
          /* its broken sides, only the ones that look at the camera */
          if (z > 9) for (let j = 0; j < p.P.length; j++) { const A = down(p.P[j]), B = down(p.P[(j + 1) % p.P.length]), ny = (B[0] - A[0]); if (ny >= 0) continue; const l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = Math.min(deep, z - 4); D.K.top.fill(3, A, { u: [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l], v: [0, 0, 1] }, shape([[0, 0], [l, 0], [l, -h * .8], [l * .6, -h * 1.15], [l * .3, -h * .7], [0, -h]]), j % 2 ? GC.DEEP : '#5d4fa0', alpha); }
          D.K.top.fill(3, C, b, p.S, GC.LIT, alpha); D.K.top.fill(3, C, b, p.T, hit > 0 && hit < .06 ? GC.CORE : '#a39cc2', alpha);
        }
        /* crumbs hang between them and then drop too. Slabs of dust jump out at the edge when it lands */
        const g = dice(q.seed); for (let i = 0; i < 16; i++) { const a = g(0, TAU), r = g(40, 190), h = g(50, 210) * pop(t - g(0, .2), .16), f = Math.max(0, t - fallAt), z = 6 + h - 1500 * f * f; if (z > 6 && t > .05) D.K.top.fill(5, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, z], CARD, CHIP, i % 3 ? GC.LIT : GC.CORE, 1, { a: i + t * g(-2, 2), s: g(.5, 1.1) }); }
        const T1 = t - fallAt - .1; if (T1 > 0 && T1 < .5) for (const [a, l] of [[.15, 96], [.75, 60], [2.5, 74], [3.05, 118], [3.8, 66], [5.6, 84]]) { const k = pop(T1, .05), z = leave(T1, .08, .46); stack([q.x + Math.cos(a) * (170 + 60 * out(T1 / .4)), q.y + Math.sin(a) * (150 + 50 * out(T1 / .4)), 5], STAND, [[SPLASH, GC.CORE]], { sx: (Math.cos(a) > 0 ? 1 : -1) * l / 42 * k, sy: l / 120 * k * (1 - z) }, { age: z, seed: q.seed + a }); }
      }, { under: true });
    }
  }, {
    key: 'aurora',
    name: 'Aurora',
    say: 'A curtain of northern light unrolls behind the target, ripples in heavy folds, and lifts away.',
    style: 2,
    lasts: 2.4,
    pic: .85,
    play(S) {
      scene(S, S.foe, 2.4, AU, (q, t) => {
        const N = 60, wide = 560, open = out((t - .02) / .5, 2), lift = leave(t, 1.55, 2.3), T = D.K.top, P = [], g = dice(q.seed), tall = Array.from({ length: 12 }, () => g(.55, 1.15));
        /* the line it hangs along, seen from above: big slow folds that travel, tighter toward its loose end */
        for (let i = 0; i <= N; i++) { const f = i / N, x = -wide / 2 + wide * f; P.push([q.x + x + 30 * Math.sin(f * 15 - t * 3.6), q.y + 62 + 40 * Math.sin(f * 11 - t * 2.6 + 1) * (.5 + f * .7) + 26 * f]); }
        behind([q.x, q.y + 80, 150], 330, .5 * open * (1 - lift));
        /* how high it is here, and where one color ends and the next begins: sharp steps up and long slopes down, like rays, never a smooth wave */
        const saw = (f, n, o) => { const j = f * n + o + t * .5, m = Math.floor(j), k = j - m, h = tall[((m % 12) + 12) % 12]; return h * (k < .2 ? k / .2 : (1 - (k - .2) / .8) ** 1.5); };
        const at = f => { const up = pop(t - .04 - f * .42, .08), k = 1 - clamp(lift * 1.5 - .4 * tall[Math.floor(f * 11)], 0, 1), H = (150 + 200 * saw(f, 6, 0)) * up * k; return [14 + 12 * Math.sin(f * 17 - t * 4) + 190 * lift ** 1.4, H * (.05 + .1 * saw(f, 4, 3)), H * (.16 + .26 * saw(f, 6, .06)), H * (.4 + .32 * saw(f, 6, .03)), H]; };
        const Q = P.map((_, i) => at(i / N)), dark = [D.blend(AR.LIT, '#06221c', .45), D.blend(AR.DEEP, '#06221c', .4), D.blend(AR.MID, '#120c2a', .35)], order = Array.from({ length: N }, (_, i) => i).sort((a, b) => P[b][1] - P[a][1]);
        for (const i of order) {
          if (i / N > open || Q[i][4] < 4) continue;
          const A = P[i], B = P[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), slope = (B[1] - A[1]) / l, [z, ...h] = Q[i], [z1, ...h1] = Q[i + 1], b = { u: [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (z1 - z) / l], v: [0, 0, 1] };
          /* folds that turn away from the camera are in shade */
          const away = slope > .3, piece = (y0, y1, c) => T.fill(4, [A[0], A[1], z], b, shape([[-.7, y0[0]], [l + .7, y0[1]], [l + .7, y1[1]], [-.7, y1[0]]]), c, .95), e = j => j < 0 ? [0, 0] : [h[j], h1[j]];
          piece(e(-1), e(3), away ? dark[2] : AR.MID); piece(e(-1), e(2), away ? dark[1] : AR.DEEP); piece(e(-1), e(1), away ? dark[0] : AR.LIT); if (!away) piece(e(-1), e(0), AR.CORE);
        }
      }, { under: true });
    }
  }, {
    key: 'spellbook',
    name: 'Spellbook',
    say: 'A heavy book opens in front of the champion, its pages turn, tear out and fly at the target.',
    style: 2,
    lasts: 1.9,
    pic: .62,
    play(S) {
      S.move('w', .3);
      scene(S, S.me, 1.9, SB, (q, t) => {
        const C = [q.x + q.dx * 104, q.y + q.dy * 78 - 26, 116 + 5 * Math.sin(t * 5)], open = pop(t - .06, .07), shut = between(t, 1.42, 1.54) ** 2, up = pop(t, .05) * (1 - leave(t, 1.56, 1.85)), s = .92 * up;
        behind(C, 190, .5 * up);
        if (s <= .02) return;
        /* the halves swing open like wings, and shut with a clap */
        const wing = Math.max(.1, open * (1 - shut)), at = (m, k = 1) => ({ sx: m * s * wing * k, sy: s, bend: p => [p[0], p[1] + (1 - wing) * p[0] * .55] });
        for (const m of [1, -1]) stack(C, CARD, [[COVER, BK.DEEP]], at(m), { layer: 2 });
        if (shut < .8) for (const m of [1, -1]) { stack(C, CARD, [[BLOCK, BK.LIT], [LEAF, BK.CORE]], at(m), { layer: 3 }); for (const [i, S0] of LINES.entries()) if (open > .7) stack(C, CARD, [[S0, i === 1 && m > 0 ? BK.DEEP : BK.LIT]], at(m), { layer: 3 }); }
        /* pages turn over from right to left, one after the other */
        for (let i = 0; i < 7; i++) { const k = between(t, .26 + i * .13, .5 + i * .13); if (k <= 0 || k >= 1) continue; const a = Math.cos(k * Math.PI), lift = Math.sin(k * Math.PI); stack(C, CARD, [[LEAF, a > 0 ? BK.CORE : BK.LIT]], { sx: s * (Math.abs(a) < .06 ? .06 : a), sy: s, bend: p => [p[0], p[1] + lift * p[0] * .62] }, { layer: 4 }); }
      });
      /* the torn pages: a swarm in a long bow, each turning over at its own speed. They slap round the target and stay for a moment */
      scene(S, S.me, 1.5, SB, (q, t) => {
        const g = dice(q.seed);
        for (let i = 0; i < 13; i++) {
          const T0 = i * .055, side = g(-1, 1), f = clamp((t - T0) / .4, 0, 1), k = f ** 1.3, spin = g(5, 9), a = g(0, TAU), ring = i * 2.4, s = i % 5 === 0 ? g(1.2, 1.35) : i % 2 ? g(.8, 1.05) : g(.42, .58), rest = t - T0 - .4; if (t < T0) continue;
          const d = mix(70, q.far, k), o = side * 95 * Math.sin(Math.PI * k), stay = clamp(rest / .08, 0, 1), fall = Math.max(0, rest - .34 + i * .012), x = Math.cos(ring) * 52 * stay, z = mix(118, 95, k) + 50 * Math.sin(Math.PI * k) * (.4 + .6 * g(0, 1)) + Math.sin(ring) * 52 * stay - 520 * fall * fall, age = leave(fall, .14, .42);
          if (z < 6 || age >= 1) continue;
          const turn = D.held(t * spin + a, 2) % 3, P = D.morph(SHEET[Math.floor(turn)], SHEET[(Math.floor(turn) + 1) % 3], stay ? .15 : turn % 1), C = [q.x + q.dx * d - q.dy * o + x, q.y + q.dy * d + q.dx * o - 8 * stay, z];
          stack(C, CARD, [[shape(P), i % 4 ? BK.CORE : BK.LIT], [SHEETIN(P), i % 4 ? BK.LIT : BK.DEEP]], { s, a: a + (rest > 0 ? .4 : t * 5) + fall * 4 }, { age, seed: q.seed + i, layer: 5 });
        }
      }, { wait: .4 });
    }
  }];
});
