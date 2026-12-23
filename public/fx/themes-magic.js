'use strict';
/* The library of themes, group "Magic and sky". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   Each theme is one thing, drawn point by point: a ray, a carved letter, a church window, a small sun, the phases of the moon, a galaxy, a clock, a stag, mirrors, mushrooms, a ribbon */
Themes.add('magic', D => {
  const { mix, out, clamp, dice, pop, leave, STAND, CARD, GROUND, UP, TAU, shape, through, behind, around, spot } = D;

  /* ---------- for all of them ---------- */
  /* half of something with two equal sides, from its front to its back: the other half is its mirror */
  const both = half => [...half, ...half.filter(p => p[1]).reverse().map(([x, y, soft]) => [x, -y, soft])];
  /* a palette with only one color in it, so the round holes can eat a flat shape without changing its color */
  const plain = c => D.PALETTE['t ' + c] ? 't ' + c : D.palette('t ' + c, { DEEP: c, LIT: c, CORE: c });
  /* S.play() that remembers which colors are in use */
  let now = 'blue';
  const scene = (S, cast, seconds, color, draw, more) => S.play(cast, seconds, (q, t, k) => { now = color; return draw(q, t, k); }, { color, ...more });
  /* flat shapes on top of each other, [[shape, color], ...]. age: from 0 whole to 1 eaten up, by the same holes in all of them */
  function stack(C, b, parts, where, { age = 0, seed = 1, size = 0, alpha = 1, layer = 4 } = {}) {
    if (age >= 1) return;
    if (age <= 0) { for (const [S, c] of parts) D.K.top.fill(layer, C, b, S, c, alpha, where); return; }
    for (const [S, c] of parts) { D.use(plain(c)); D.K.flame.fill(C, b, S, seed, age, { heat: 0, size: size || parts[0][0].size, where, alpha }); }
    D.use(now);
  }
  const CHIP = shape([[-12, -9], [-3, 15], [13, 8], [9, -12]]);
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
  /* from the horizon up, thin at the bottom: [from, to, tilt, color] of the radius */
  const BANDS = [[.02, .07, 0, 'DEEP'], [.13, .21, .02, 'DEEP'], [.27, .4, -.03, 'LIT'], [.46, 1, .03, 'LIT']];
  /* planks of light on the street, each with a step in one side: where it points, how long, how wide */
  const PLANKS = [[-2.72, 250, 30, .1], [-2.2, 330, 54, .02], [-1.72, 210, 26, .14], [-1.28, 380, 62, .05], [-.62, 290, 38, .12]];
  const PLANK = shape([[0, -.12], [.55, -.42], [.57, -.6], [1.04, -1], [.9, .95], [.4, .42], [0, .12]]);
  /* ---------- lunar: five phases in a bow over the target. They slide into the full moon, and it falls flat on the street ---------- */
  const L = D.palette('t lunar', { DEEP: '#56709f', LIT: '#aec6e6', CORE: '#f8faf0' }), LC = D.PALETTE[L];
  /* a moon that is lit from the right by so much: -1 a thin sickle, 0 half, 1 full */
  const phase = f => { const r = 50, P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - i / 10 * Math.PI; P.push([Math.cos(a) * r, Math.sin(a) * r, i % 10 ? 1 : 0]); } for (let i = 1; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; P.push([-f * Math.cos(a) * r, Math.sin(a) * r, 1]); } return P; };
  const flip = P => P.map(([x, y, f]) => [-x, y, f]);
  const CRATERS = [[[-30, 8, 1], [-14, 24, 1], [6, 16, 1], [4, -4, 1], [-18, -8, 1]], [[16, -22, 1], [28, -14, 1], [36, -26, 1], [24, -34, 1]], [[14, 34, 1], [24, 38, 1], [28, 28, 1], [18, 26, 1]]];
  const FULL = [[shape(disc(58)), LC.LIT], [shape(disc(53, 4, 4)), LC.CORE], ...CRATERS.map(P => [shape(P), LC.LIT]), [shape([[-28, 10, 1], [-14, 22, 1], [0, 16, 1], [-12, 10, 1]]), LC.DEEP]];
  const MOONS = [[[[shape(phase(-.62)), LC.LIT]], 2.88, .82], [[[shape(phase(.1)), LC.LIT], [shape(phase(-.45)), LC.CORE]], 2.26, .95], [FULL, Math.PI / 2, 1], [[[shape(flip(phase(.1))), LC.LIT], [shape(flip(phase(-.45))), LC.CORE]], .88, .95], [[[shape(flip(phase(-.62))), LC.LIT]], .26, .82]];
  const SPLASH = shape([[-20, 0], [-14, 34, 1], [2, 52], [4, 66, 1], [30, 90], [20, 50, 1], [22, 30], [16, 16, 1], [20, 0]]);

  /* ---------- cosmic: a galaxy with two arms, one long and one short, both torn on their outer side ---------- */
  const CO = D.palette('t cosmic', { DEEP: '#5b3cc4', LIT: '#ff8f78', CORE: '#fff2d6', GHOST: '#1c1440' }), CC = D.PALETTE[CO];
  /* an arm: from the middle out along a spiral, fat near the middle. Steps in its outer edge */
  const arm = (a0, turns, r1, w, k = 1) => { const n = 16, O = [], I = []; for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + f * turns, r = 14 + (r1 - 14) * f ** .8, h = w * k * Math.sin(Math.PI * Math.min(1, f * .86 + .16)) ** .9 * (1 - f * .35), tear = k === 1 && (i === 6 || i === 11) ? 1.5 : 1; O.push([Math.cos(a) * (r + h * tear), Math.sin(a) * (r + h * tear), tear > 1 ? 0 : 1]); if (i < n) I.unshift([Math.cos(a) * (r - h * .55), Math.sin(a) * (r - h * .55), 1]); } return shape([...O, ...I]); };
  const ARMS = [[arm(.2, 3.1, 226, 50), 'DEEP'], [arm(3.5, 2.5, 172, 46), 'DEEP'], [arm(.36, 2.5, 176, 27, .99), 'LIT'], [arm(3.62, 1.8, 126, 26, .99), 'LIT'], [shape([[-58, -14, 1], [-32, 26, 1], [20, 36, 1], [60, 12, 1], [34, -28, 1], [-18, -36, 1]]), 'LIT'], [shape([[-40, -10, 1], [-16, 20, 1], [26, 20, 1], [42, 4, 1], [12, -20, 1]]), 'CORE']];
  const DUSK = ARMS.slice(0, 2).map(([S0]) => [S0, 'GHOST']);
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
        behind(C, 170, .75 * (1 - age));
        if (t > .14) stack([C[0] - q.dx * 52, C[1] - q.dy * 52, 70], q.f, [[S0, AC.GHOST]], { s: .96, bend: sway }, { age: Math.min(.99, age + .12), seed: q.seed + 1, alpha: .5 });
        const V = (H, k) => shape(both(H.map(([x, y, f]) => [x + (P[5][0] - 10) * (y / 150) * k, y * wide, f])));
        stack(C, q.f, [[S0, AC.DEEP], [V(RAYLIT, .8), AC.LIT], [V(RAYCORE, .5), AC.CORE]], { s, bend: sway }, { age, seed: q.seed });
        if (age <= 0) for (const m of [1, -1]) stack(C, q.f, [[GILL, AC.DEEP]], { s: s * .9, sy: m, x: 20 * s });
        /* scraps of its wings stay behind on both sides of the way */
        const g = dice(q.seed + 4);
        for (let i = 0; i < 9; i++) { const at = g(.06, 1) * q.far, side = (i % 2 ? 1 : -1) * g(40, 120), T0 = .16 + .3 * at / q.far, k = (t - T0) / g(.3, .5), len = g(26, 60), w = g(4, 9), a = side > 0 ? .25 : -.25; if (k > 0 && k < 1) D.K.top.strip(3, [q.x + q.dx * (at + 60 * k), q.y + q.dy * (at + 60 * k), 80], q.f, [[-len * (1 - k), side * .9, 0, 0], [0, side, w * (1 - k), w * .4 * (1 - k)], [len * .5, side + a * 30, 0, 0]], i % 3 ? AC.LIT : AC.DEEP); }
      });
      scene(S, S.foe, .55, A, (q, t) => { const k = pop(t, .045), age = leave(t, .1, .5); behind(q.C, 150, .8 * (1 - age)); stack(q.C, q.w, [[WAKE, AC.LIT], [WAKEIN, AC.CORE]], { sx: 1.25 * k, sy: 1.25 * (.5 + .5 * k) }, { age, seed: q.seed }); }, { wait: .3, under: true });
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
        behind([M[0], M[1], M[2]], 280, .5 * Math.min(1, up) * (1 - age));
        for (const h of [16, 8]) for (const s of STROKES) { const [S0, w] = cut(s, 1); stack([M[0] + h * .7, M[1] + h * .5, M[2] - h * .5], b, [[S0, RC.DEEP]], w, { age, seed: q.seed, size: 200 }); }
        for (const s of STROKES) { const [S0, w] = cut(s, 1), late = t - .7 - s[5]; stack(M, b, [[S0, late > 0 && late < .1 ? RC.CORE : RC.LIT]], w, { age, seed: q.seed, size: 200, layer: 5 }); if (late > .1) stack(M, b, [[cut(s, .62, 7)[0], RC.CORE]], { ...w, x: w.x + 3, y: w.y + 5 }, { age, seed: q.seed, size: 200, layer: 6 }); }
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
        behind([q.x, q.y + 46, 190], 270, .55 * open * (1 - age));
        if (!open) return stack(C, STAND, [[SLIT, HC.CORE]], { sy: up });
        /* the light on the street, one pane after the other */
        for (const [i, [, c, S1]] of GLASS.entries()) { const k = out((t - .24 - i * .045) / .16); if (k > 0) stack([q.x, q.y + 40, 5], GROUND, [[S1, c]], { sy: k, sx: .7 + .3 * k }, { age: Math.max(0, age - .15 + i * .02), seed, size: 330, alpha: .82, layer: 0 }); }
        stack(C, STAND, [[WINDOW, HC.DEEP]], at, { age, seed, size: 330 });
        for (const [i, [S0, c]] of GLASS.entries()) { const lit = t > .22 + i * .045; stack(C, STAND, [[S0, lit ? c : HC.DARK]], at, { age, seed, size: 330, layer: 5 }); }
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
        const cutoff = p => [p[0], Math.max(p[1] - sink * r, 0)], put = (S0, c, layer) => stack(C, STAND, [[S0, c]], { bend: cutoff }, { layer });
        /* the bands slide down through the sun, as in hot air */
        const slip = t * .1 % .06;
        for (const [y0, y1, tilt, c] of BANDS) put(band(r, y0 * r, Math.min(1, y1 + slip) * r, tilt * r), SC[c], 2);
        put(band(r * .985, (.6 + slip) * r, r * .985, .05 * r), SC.CORE, 3);
      }, { under: true });
    }
  }, {
    key: 'lunar',
    name: 'Lunar',
    say: 'The moon goes through its phases over the target. The full one drops and lies on the street like a pool.',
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
          if (p > 0) stack(C, { u: [1, 0, 0], v: [0, mix(UP[1], 1, f), mix(UP[2], 0, f)] }, FULL, { s: 1.12 * p * (1 + .3 * merge) }, { layer: 5 });
          return;
        }
        const T0 = t - 1.02, k = 1.45 + 1.15 * pop(T0, .06);
        D.K.low.round(0, [q.x, q.y, 4], GROUND, 250, LC.DEEP, .55 * (1 - age), D.GLOW, .2);
        stack([q.x, q.y, 6], GROUND, FULL, { s: k }, { age, seed: q.seed });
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
          const late = p => { const l = Math.hypot(p[0], p[1]), a = turn + .3 + wind * (1 - l / 230), c = Math.cos(a) * 1.05, n = Math.sin(a) * 1.05; return [p[0] * c - p[1] * n, p[0] * n + p[1] * c]; };
          stack(C, GROUND, DUSK.map(([S0, c]) => [S0, CC[c]]), { s: r, bend: late }, { alpha: .45, layer: 1 });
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
        D.K.low.round(0, C, GROUND, 220 * k, TC.DEEP, .4 * (1 - age), D.GLOW, .2);
        /* the time that is taken back: a flat slice behind the long hand */
        if (back > .02 && back < 1) { const w = Math.min(1.5, back * 6), P = [[0, 0], ...Array.from({ length: 12 }, (_, i) => { const a = long - w * i / 11, r = 190 - 26 * i / 11; return [Math.cos(a) * r, Math.sin(a) * r]; })]; stack(C, GROUND, [[shape(P), TC.DEEP]], null, { alpha: .6, layer: 1 }); }
        for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - i / 12 * TAU, big = i % 3 === 0, on = pop(t - i * .012, .04), lit = Math.abs(((long - a) % TAU + TAU * 1.5) % TAU - Math.PI) < .34; if (on > 0) stack(C, { ...GROUND }, [[big ? HOUR : MARK, lit ? TC.CORE : big ? TC.LIT : TC.DEEP]], { x: Math.cos(a) * 216, y: Math.sin(a) * 216, a: a - Math.PI / 2, s: 1.7 * on }, { age, seed: q.seed + i, layer: 2 }); }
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
        behind([C[0], C[1], C[2] + 130], 250, .55 * Math.min(1, up) * (1 - age));
        const tip = -.62 * low + .5 * between(t, .9, 1.1), breath = 1 + .015 * Math.sin(t * 9), trail = 1 + .9 * go * (1 - age);
        /* the neck streams out behind it while it runs */
        const bend = p => { const f = clamp(1 - p[1] / 120, 0, 1); return [p[0] - f * f * 130 * (trail - 1) - f * 16 * Math.sin(t * 8 + p[1] / 30) * .5, p[1]]; };
        const head = { sx: side * s, sy: s * up * breath, a: tip * side, bend };
        const horn = { ...head, bend: p => bend([p[0] * (.35 + .65 * grow), 156 + (p[1] - 156) * Math.max(.05, grow)]) };
        const o = { age, seed: q.seed, size: 330 };
        if (grow > 0) stack(C, STAND, [[FAR, PC.DEEP]], horn, o);
        stack(C, STAND, [[STAG, PC.DEEP]], head, o);
        if (grow > 0) stack(C, STAND, [[NEAR, PC.LIT]], horn, o);
        stack(C, STAND, [[STAGLIT, PC.LIT], [STAGEYE, PC.CORE]], head, o);
      }, { under: true });
      scene(S, S.foe, .5, SP, (q, t) => { const k = pop(t, .04), age = leave(t, .1, .46), side = q.dx < -.02 ? -1 : 1; stack(q.C, q.w, [[GORE, PC.LIT]], { s: 1.2 * k }, { age, seed: q.seed }); stack(q.C, q.w, [[GOREIN, PC.CORE]], { s: 1.2 * k }, { age, seed: q.seed }); }, { wait: .82, under: true });
    }
  }];
});
