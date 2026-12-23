'use strict';
/* The library of themes, group "Dark and creatures". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   What many of them use (limbs, torn scraps, dark blots, going in front of somebody) is at the top. Every drawing below belongs to one theme only */
Themes.add('dark', D => {
  const { mix, out, clamp, dice, pop, TAU, STAND, CARD, GROUND, shape, through, behind, turned } = D;

  /* ---------- what several of them use ---------- */
  /* the camera looks down along this line, so a card moved along it stays where it is on the screen: near(C) brings it in front of whoever stands at C */
  const EYE = [0, -D.UP[2], D.UP[1]], near = (C, n = 110) => C.map((v, i) => v + EYE[i] * n);
  /* how far it has been swallowed, at an even speed: the circles speed up by themselves */
  const leave = (t, from, to) => clamp((t - from) / (to - from), 0, 1);
  /* a drawing in several flat colors, one on the other: [[shape, color], ...] */
  const parts = (T, L, C, b, list, where, alpha = 1) => { for (const [S, c] of list) T.fill(L, C, b, S, c, alpha, where); };
  /* how everything here ends, Cameron's core rule: it comes in with energy, stands, and then circles, big, medium and small, grow and melt together until they have swallowed it (the same ones as D.engulf). It does not shrink meanwhile.
     swallow(D.K.top, age, seed) draws like D.K.top while age is 0, and with growing holes from there to 1. Everything drawn with one of them has the same holes, through all its colors. The first piece drawn says where the middle is and how far they reach, at least half of size. from: the side they start at, [x, y], or true for all round the rim.
     box: { hot: [x, y], size } instead, when the first piece is only a small part of it */
  const flatName = c => { const n = 't flat ' + c; return D.PALETTE[n] ? n : D.palette(n, { DEEP: c, LIT: c, CORE: c }); };
  const swallow = (T, age, seed, size = 190, from = true, box = null) => {
    if (age <= 0) return T;
    const F = D.K.flame, room = S => { if (box) return box; const X = S.pts.map(p => p[0]), Y = S.pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); return box = { hot: [(x0 + x1) / 2, (y0 + y1) / 2], size: Math.max(size * .5, Math.hypot(x1 - x0, y1 - y0) / 2) }; };
    const on = (color, f) => { if (age >= 1) return; const was = Object.keys(D.PALETTE)[D.NTH]; D.use(flatName(color)); f(); D.use(was); };
    return {
      fill: (L, C, b, S, color, alpha = 1, where) => on(color, () => F.fill(C, b, S, seed, age, { alpha, heat: -3, ...room(S), where, from })),
      strip: (L, C, b, line, color, alpha = 1) => {
        const pts = [], tris = [], n = line.length;
        for (const [i, [x, y, l, r]] of line.entries()) { const a = line[Math.max(0, i - 1)], c = line[Math.min(n - 1, i + 1)], m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / m, ny = (c[0] - a[0]) / m; pts.push([x + nx * l, y + ny * l], [x - nx * r, y - ny * r]); if (i + 1 < n) tris.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
        on(color, () => F.fill(C, b, { pts, tris }, seed, age, { alpha, heat: -3, ...room({ pts }), from }));
      },
      round: () => {}
    };
  };
  /* a shape a bit bigger all round, with corners as sharp as before. For a rim that is an edge and not a shadow */
  const edged = (S, w) => {
    const P = S.pts.slice(0, S.rings[0]).filter((p, i, l) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .5; }), n = P.length, turn = Math.sign(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0));
    return shape(P.map((p, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), x = [u[1] / lu + v[1] / lv, -u[0] / lu - v[0] / lv], l = Math.hypot(...x) || 1, m = Math.min(3, 2 / l); return [p[0] + x[0] / l * m * w * turn, p[1] + x[1] / l * m * w * turn]; }));
  };
  /* a soft line through a few points [x, y, how thick], for fingers, tails and necks. cut: how much of it is there, from its root */
  const limb = (P, cut = 1, n = 6) => {
    const L = [], at = i => P[clamp(i, 0, P.length - 1)];
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n + (i === P.length - 2); j++) {
      const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      L.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)).concat(mix(b[2], c[2], t)));
    }
    return cut >= 1 ? L : L.slice(0, Math.max(2, Math.round(L.length * cut)));
  };
  /* a limb in its own color, with light along one side of it */
  const drawLimb = (T, L, C, b, line, dark, lit, side = 1, share = .8) => {
    T.strip(L, C, b, line.map(([x, y, w]) => [x, y, w, w]), dark);
    if (lit) T.strip(L, C, b, line.map(([x, y, w], i) => { const e = w * Math.min(1, i / 3, (line.length - 1 - i) / 3); return side > 0 ? [x, y, e * share, -e * .22] : [x, y, -e * .22, e * share]; }), lit);
  };
  /* small torn pieces, each another one, that fly the way they are thrown and fall. n of them, v: how fast */
  const SCRAPS = [[[-14, -4], [-2, 9], [15, 3], [3, -8]], [[-9, -11], [-5, 6], [4, 15], [8, -3]], [[-16, 2], [0, 6], [12, 13], [6, -4], [-4, -6]]].map(p => shape(p));
  const scraps = (q, C, t, n, v, { up = 260, fall = 700, size = 1, a0 = 0, wide = Math.PI, life = .5, b = CARD } = {}) => {
    const g = dice(q.seed + 77);
    for (let i = 0; i < n; i++) {
      const a = a0 + g(-wide, wide), s = v * g(.4, 1.1), k = t / (life * g(.6, 1.2)), c = [D.C.DEEP, D.C.LIT, D.C.DEEP, D.C.CORE][i % 4], spin = g(-8, 8), h = g(.4, 1) * up, m = [1.9, .55, 1, .5][i % 4] * g(.85, 1.15) * size; // big, medium, small, never all alike
      if (k > 0 && k < 1) D.K.top.fill(6, [C[0] + Math.cos(a) * s * t, C[1] + Math.sin(a) * s * t, Math.max(6, C[2] + h * t - fall * t * t)], b, SCRAPS[i % 3], c, 1, { a: g(0, 6) + spin * t, s: m * (1 - k * k) });
    }
  };
  /* a torn hole or a blot on the street. s: its size */
  const BLOT = shape([[-128, 6], [-84, 30], [-96, 62], [-34, 48], [6, 78, 1], [40, 46], [104, 58], [76, 22], [134, -8], [70, -20], [58, -62], [16, -40], [-30, -74, 1], [-48, -34], [-108, -40], [-80, -10]]), BLOTEDGE = edged(BLOT, 8);

  /* ---------- dark magic: a hand with claws reaches out of the street and closes round them ---------- */
  D.palette('t dark', { DEEP: '#4d2399', LIT: '#9b6bf2', CORE: '#eadcff', GHOST: '#1c0f3d' });
  const PALM = shape([[-44, -14], [-30, 44, 1], [-52, 92, 1], [-88, 136], [-84, 186, 1], [-46, 204, 1], [2, 210, 1], [48, 200, 1], [74, 172], [66, 118, 1], [36, 70, 1], [34, 30], [50, -14]]);
  const PALMLIT = shape([[-24, 60, 1], [-40, 104, 1], [-74, 146], [-66, 184, 1], [-30, 192], [-44, 150, 1], [-14, 110, 1], [-8, 70]]);
  /* where a finger starts, how it leans when it is open, its length and how thick */
  const FINGERS = [[-68, 182, .46, 132, 17], [-24, 200, .13, 168, 19], [22, 202, -.16, 158, 19], [60, 184, -.52, 118, 16]];
  const finger = ([x, y, a, len, w], k, i) => {
    const open = [0, .34, .68, 1].map(f => [x - Math.sin(a + (f > .8 ? a * .5 : 0)) * len * f, y + Math.cos(a) * len * f * (f > .9 ? .97 : 1)]);
    const shut = [[x * 1.05, y + 22], [x * 1.22, y - 14], [x * 1.12, y - 62], [x * .78, y - 112 - (i % 2) * 18]]; // seen from the front: from the knuckles down
    return open.map((p, j) => [mix(p[0], shut[j][0], k), mix(p[1], shut[j][1], k), [w * .86, w, w * .74, 1][j]]);
  };

  /* ---------- shadow: the champion's shadow runs over the street, gets up behind them as a hooded figure with a knife, stabs and falls apart into smoke ---------- */
  D.palette('t shadow', { DEEP: '#2c3453', LIT: '#7384b4', CORE: '#e3ebff', GHOST: '#161a2e' });
  /* lying on the street, its head to the right */
  const RUNNER = [
    [[122, 0, 1], [104, 24, 1], [78, 20], [52, 46], [8, 40], [-30, 78], [-46, 60], [-14, 22], [-70, 20], [-150, 44], [-96, 4], [-168, -30], [-60, -16], [-20, -30], [-2, -74], [20, -62], [34, -30], [80, -20], [106, -22, 1]],
    [[128, 4, 1], [108, 26, 1], [82, 18], [56, 34], [22, 66], [4, 92], [-14, 76], [-6, 26], [-62, 34], [-128, 14], [-90, -4], [-138, -58], [-54, -26], [-32, -44], [-44, -82], [-18, -84], [24, -30], [82, -18], [112, -18, 1]]];
  /* standing: hood, cloak and the arm with the knife, up and struck down */
  const HOOD = [
    [[-6, 286], [-34, 264, 1], [-42, 226, 1], [-76, 196, 1], [-92, 130, 1], [-104, 40], [-74, 62], [-62, 10], [-34, 48], [-10, -4], [14, 44], [44, 6], [52, 58], [84, 34], [70, 120, 1], [76, 176], [118, 226], [150, 292], [132, 226], [100, 176], [58, 206, 1], [36, 230, 1], [24, 266, 1]],
    [[-26, 262], [-52, 238, 1], [-56, 200, 1], [-88, 176, 1], [-108, 120, 1], [-128, 46], [-92, 58], [-84, 4], [-50, 42], [-30, -4], [0, 40], [28, 2], [40, 50], [72, 26], [62, 74, 1], [50, 122], [100, 112], [138, 78], [132, 112], [112, 146], [40, 178, 1], [18, 204, 1], [6, 242, 1]]];
  const KNIFE = shape([[0, 6], [26, 11], [104, 2], [30, -7], [0, -6]]), FACE = shape([[-22, 0], [-4, 7], [-6, -5]]), FACE2 = shape([[6, 6], [24, 1], [9, -6]]);
  /* the smoke it falls into: a heavy lobe, a neck and a small one, then a hook, then scraps */
  const PUFF = [
    [[-70, -20], [-52, 26, 1], [-34, 58], [-6, 48], [22, 82], [34, 56, 1], [72, 60], [56, 22, 1], [88, -10], [44, -28, 1], [10, -52], [-18, -34, 1]],
    [[-124, -32], [-92, 30, 1], [-70, 96], [-14, 70], [34, 142], [52, 88, 1], [122, 112], [84, 42, 1], [148, 2], [70, -34, 1], [28, -76], [-32, -38, 1]],
    [[-150, 4], [-96, 56, 1], [-92, 124], [-30, 84], [30, 178], [44, 118, 1], [132, 160], [78, 74, 1], [142, 44], [60, 22, 1], [22, -14], [-40, 26, 1]],
    [[-140, 66], [-84, 88, 1], [-94, 132], [-34, 104], [22, 186], [28, 132, 1], [104, 180], [54, 112, 1], [104, 92], [40, 90, 1], [14, 74], [-40, 84, 1]]];

  /* ---------- void: the air tears open. What is loose falls into it, and it snaps shut ---------- */
  D.palette('t void', { DEEP: '#5a2fd6', LIT: '#c05cf0', CORE: '#f3e2ff', GHOST: '#0d0a26' });
  /* the same tear three times: a crack, wide open, closing. It goes round clockwise from the top */
  const TEAR = [
    [[26, 330], [16, 262], [24, 226], [6, 196], [14, 150], [-4, 120], [2, 70], [-22, 14], [-14, 74], [-20, 122], [-6, 156], [-14, 200], [6, 230], [2, 266]],
    [[70, 366], [62, 282], [92, 246], [82, 196], [104, 138], [60, 104], [40, 62], [-42, 0], [-40, 66], [-82, 108], [-66, 170], [-88, 226], [-34, 252], [-4, 308]],
    [[30, 300], [24, 246], [40, 224], [18, 196], [30, 156], [4, 128], [10, 86], [-20, 40], [-16, 88], [-34, 118], [-14, 152], [-30, 194], [-2, 222], [2, 262]]];
  /* the skin of the air peels outward: [from this corner of the tear, to this one, how far its tip sticks out to the side and up] */
  const PEELS = [[1, 2, 74, 42], [3, 5, 118, -34], [8, 9, -46, -58], [9, 11, -104, 16], [12, 13, -52, 70]];
  /* what is far away behind it: a slanted strip of light */
  const FAR = [shape([[52, 306], [44, 236], [62, 190], [34, 140], [18, 92], [-20, 52], [-14, 104], [-48, 150], [-18, 190], [-32, 226], [12, 258]]), shape([[34, 270], [26, 206], [34, 176], [10, 138], [-6, 104], [-4, 146], [-18, 168], [4, 196], [2, 224]]), shape([[24, 236], [18, 184], [6, 142], [4, 172], [12, 200]])];

  /* ---------- ghosts: three wailing spirits fly through them ---------- */
  D.palette('t ghost', { DEEP: '#1f8f8c', LIT: '#86ecd0', CORE: '#f2fff6', GHOST: '#0f3a45' });
  const SPIRIT = shape([[66, 8], [58, 34], [34, 56], [14, 58], [6, 76], [-14, 56], [-44, 82], [-46, 48], [-112, 84], [-90, 42], [-156, 52, 1], [-236, 88], [-184, 30, 1], [-306, 6], [-190, -4, 1], [-240, -52], [-136, -22, 1], [-156, -76], [-84, -34], [-40, -38], [-10, -54], [44, -88], [104, -84], [72, -70], [98, -58], [44, -56], [10, -34], [20, -46], [44, -44], [34, -20], [32, -2], [56, -2]]);
  const SPIRITLIT = shape([[63, 10], [56, 32], [33, 53], [12, 55], [5, 70], [-14, 52], [-42, 74], [-46, 42], [-102, 74], [-86, 36], [-150, 44, 1], [-212, 68], [-160, 22, 1], [-238, 8], [-120, 4, 1], [-60, 12], [-20, 0], [6, 20], [34, 8]]), SPIRITPALE = shape([[58, 20], [50, 36], [31, 50], [2, 50], [30, 38], [44, 26]]);
  const SOCKET = shape([[16, 38], [50, 26], [42, 12], [24, 14]]), WAIL = shape([[26, 2], [54, 0], [40, -14], [40, -38], [20, -40], [10, -20]]), ARMLIT = shape([[-8, -54, 1], [46, -80], [84, -74], [62, -68], [40, -62, 1], [4, -42]]);

  /* ---------- blood: it leaves by their back in long fingers, hangs, and is drawn back to the champion in heavy strings ---------- */
  D.palette('t blood', { DEEP: '#8f0d1c', LIT: '#e3222f', CORE: '#ffb3a6', GHOST: '#3f0710' });
  const GUSH = [[-34, -4], [-12, 26], [36, 40, 1], [94, 104], [74, 48, 1], [142, 66, 1], [244, 138], [160, 40, 1], [208, 34], [352, 46], [214, 8, 1], [262, -12], [318, -44], [196, -26, 1], [134, -18, 1], [168, -74], [238, -150], [122, -62, 1], [72, -36, 1], [58, -104], [28, -36, 1]];
  /* seed, full, and torn: the fingers run on while the middle gets thin */
  const GUSHES = [GUSH.map(([x, y, s]) => [x * .2, y * .34, s]), GUSH, GUSH.map(([x, y, s]) => s ? [x * 1.12 + 44, y * .62 - 16, s] : [x * 1.16 + 22, y * 1.1 - 26, s])];
  const GLINTS = [[[36, 22], [84, 34], [140, 54], [92, 22]], [[150, 22], [214, 26], [286, 40], [210, 14]], [[10, -8], [50, 2], [104, -2], [52, -14]]].map(p => shape(p));
  const POOL = shape([[-60, 4, 1], [-22, 46, 1], [40, 40, 1], [98, 78], [86, 34, 1], [190, 44], [128, 12, 1], [236, -14], [122, -20, 1], [150, -66], [70, -40, 1], [24, -84], [8, -42, 1], [-44, -40, 1]]), BEAD = shape([[-22, 1], [-4, 6], [14, 2], [6, -6]]);

  /* ---------- demonic: a horned head gets up behind the champion and roars, and hooked thorns break out of the street all the way to them ---------- */
  D.palette('t demon', { DEEP: '#a51616', LIT: '#ff6a1f', CORE: '#ffe9a3', GHOST: '#2c0a12' });
  const DEVIL = shape([[0, 232], [22, 252], [42, 234], [76, 240, 1], [118, 262, 1], [146, 318], [150, 404], [190, 318, 1], [178, 246, 1], [126, 204, 1], [94, 198], [98, 172], [132, 156], [92, 144], [86, 104], [66, 72], [56, 18], [36, 46], [18, -8], [0, 32], [-20, -2], [-32, 42], [-58, 8], [-64, 72], [-88, 104], [-92, 146], [-126, 148], [-100, 172], [-92, 198], [-126, 210, 1], [-166, 246, 1], [-172, 290], [-150, 284], [-142, 312], [-128, 284], [-110, 280, 1], [-72, 246, 1], [-44, 234], [-22, 250]]);
  const DEVILEDGE = edged(DEVIL, 8);
  const DEVILLIT = [shape([[112, 212, 1], [160, 244, 1], [176, 312, 1], [156, 372], [164, 306, 1], [144, 254, 1]]), shape([[-120, 218, 1], [-154, 250, 1], [-160, 278], [-148, 272], [-140, 246, 1], [-104, 224]]), shape([[8, 176], [30, 214], [86, 194], [90, 176], [46, 188]]), shape([[-8, 176], [-28, 216], [-88, 194], [-92, 174], [-44, 188]]), shape([[72, 138], [88, 142], [80, 108], [62, 78], [66, 112]]), shape([[-6, 148], [8, 172], [12, 132], [2, 122], [-12, 130]])];
  const GLARE = [shape([[16, 146], [38, 172], [80, 178], [66, 152]]), shape([[-16, 146], [-36, 170], [-80, 176], [-64, 150]])];
  const MAW = [[[-56, 100], [-40, 90], [-26, 98], [-12, 88], [0, 96], [14, 86], [26, 96], [40, 90], [56, 102], [44, 82], [34, 88], [22, 78], [8, 86], [-8, 76], [-22, 86], [-36, 78], [-46, 84]], [[-64, 122], [-42, 92], [-28, 112], [-14, 84], [0, 108], [16, 80], [28, 110], [44, 88], [62, 124], [56, 52], [38, 72], [26, 34], [8, 58], [-8, 24], [-24, 56], [-40, 34], [-54, 58]]];
  const THORN = shape([[-26, 0], [-30, 56, 1], [-6, 118, 1], [56, 160], [24, 104, 1], [22, 50, 1], [34, 0]]), THORNLIT = shape([[-24, 10], [-26, 56, 1], [-4, 114, 1], [44, 150], [4, 100, 1], [-8, 50, 1]]);

  /* ---------- curses: a straw doll on a string. Every nail that goes into it goes into them ---------- */
  D.palette('t curse', { DEEP: '#5f4630', LIT: '#a98a56', CORE: '#e8d6a0', GHOST: '#2f2036' });
  const DOLL = shape([[-14, 204], [2, 178], [22, 202], [16, 174], [36, 156], [40, 128], [22, 104], [64, 114], [98, 132], [92, 116], [112, 112], [94, 104], [100, 90], [58, 84], [34, 72], [30, 46], [48, 8], [35, 14], [30, -30], [20, 12], [10, 2], [2, 38], [-10, 6], [-20, 16], [-34, -40], [-35, 14], [-50, 10], [-28, 48], [-32, 72], [-62, 76], [-96, 68], [-90, 84], [-110, 90], [-92, 98], [-100, 114], [-58, 104], [-26, 104], [-42, 122], [-38, 152], [-12, 174]]);
  const DOLLDARK = shape([[2, 178], [22, 202], [16, 174], [36, 156], [40, 128], [22, 104], [64, 114], [98, 132], [92, 116], [112, 112], [94, 104], [100, 90], [58, 84], [34, 72], [30, 46], [48, 8], [35, 14], [30, -30], [20, 12], [10, 2], [10, 40, 1], [16, 80], [6, 100], [20, 124], [14, 156]]);
  const NAIL = shape([[0, 0], [16, 5], [88, 8], [88, 19], [101, 17], [101, -17], [88, -19], [88, -8], [16, -5]]), NAILLIT = shape([[14, 1], [88, 3], [88, 19], [95, 18], [95, 2], [88, 7], [16, 5]]), HOLE = shape([[4, 144], [18, 154], [30, 146], [24, 128], [10, 132]]), CUT = shape([[-24, 124], [-4, 121], [14, 112], [27, 118], [12, 106], [-6, 115]]), STRAW = shape([[-22, -2], [-6, 4], [24, 2], [8, -3]]);
  /* [where it goes in, from which side it comes, when, how big] */
  const NAILS = [[-8, 74, 2.5, .3, .8], [14, 132, .5, .46, .62], [22, 54, -.25, .6, 1.3]];

  /* ---------- insects and webs: a web is flung over the street round them, and the spider comes down on its thread ---------- */
  D.palette('t web', { DEEP: '#5b3f6b', LIT: '#c3b2de', CORE: '#fbf6ff', GHOST: '#21152b' });
  /* the spokes of the web: which way, how long */
  const SPOKES = [[.1, 168], [.86, 132], [1.42, 186], [2.2, 138], [2.75, 178], [3.5, 142], [4.05, 188], [4.85, 128], [5.55, 176]];
  /* a leg of the spider: hip, knee, foot when it hangs, and round them when it bites */
  const LEGS = [[[16, 34], [66, 98], [104, 52], [126, -26]], [[20, 22], [88, 58], [118, 0], [106, -84]], [[18, 8], [72, 14], [92, -56], [62, -132]], [[12, -2], [44, -20], [58, -76], [30, -128]]];
  const BELLY = shape([[-6, 116], [22, 102], [42, 78], [46, 48], [20, 20], [-20, 20], [-48, 50], [-42, 84], [-22, 106]]), SKULL = shape([[-20, 26, 1], [20, 26, 1], [26, 2, 1], [14, -16], [12, -38], [3, -18], [-3, -18], [-12, -38], [-14, -16], [-26, 2, 1]]), MARK = shape([[-15, 90], [0, 80], [15, 90], [4, 66], [16, 42], [0, 50], [-16, 42], [-4, 66]]), GLOSS = shape([[-32, 80, 1], [-14, 98, 1], [-24, 76, 1], [-32, 52]]);

  /* ---------- beast and claws: a paw as big as a car rakes across them. Its slashes are the sweeping slash of the style test three times: big, medium, small ---------- */
  D.palette('t beast', { DEEP: '#8a2512', LIT: '#e8822a', CORE: '#ffeec6', GHOST: '#2a120d' });
  const PAW = shape([[-50, 306], [-18, 268], [2, 322], [28, 262], [64, 300], [58, 224, 1], [66, 176, 1], [106, 138, 1], [120, 88, 1], [100, 52, 1], [74, 58], [64, 74], [56, 42, 1], [28, 26, 1], [4, 44, 1], [-2, 68], [-8, 42, 1], [-32, 26, 1], [-58, 40, 1], [-65, 74], [-76, 56, 1], [-104, 54, 1], [-120, 92, 1], [-100, 140, 1], [-62, 178, 1], [-52, 230, 1]]);
  const FUR = [[[-42, 240], [-46, 298], [-26, 256], [-22, 200], [-34, 150]], [[-108, 112], [-76, 164], [-58, 212], [-56, 166], [-88, 116], [-102, 72]], [[-48, 100], [-30, 166], [-22, 104], [-32, 44]], [[14, 96], [32, 160], [36, 96], [28, 44]], [[74, 112], [84, 154], [100, 124], [98, 84], [90, 72]]].map(p => shape(p));
  const TALON = shape([[-13, 18], [-17, -8, 1], [-4, -58], [9, -14, 1], [14, 18]]), TALONS = [[-100, 58, .15], [-33, 32, .04], [28, 32, -.05], [98, 58, -.16]];

  /* ---------- dragon: a long one without wings swims through the air, stops in front of them and breathes fire ---------- */
  D.palette('t dragon', { DEEP: '#0f6455', LIT: '#45cf9c', CORE: '#fff3bd', GHOST: '#072a2c' }); D.palette('t dragon fire', { DEEP: '#dd4a17', LIT: '#ffb02b', CORE: '#fff6cc' });
  const CROWN = shape([[98, 2], [108, 20, 1], [92, 36, 1], [64, 33], [44, 54], [20, 58], [4, 88, 1], [-62, 122], [-26, 80, 1], [-14, 58], [-52, 78], [-98, 74], [-52, 48], [-112, 34], [-52, 22], [-96, -8], [-40, -6], [-10, -12, 1], [20, 1], [42, -3], [50, -20], [60, -1], [78, -2], [86, -20], [93, -1]]);
  const CHIN = shape([[-22, 2], [10, -5], [40, -11], [47, 5], [55, -11], [72, -9], [82, 8], [88, -12, 1], [74, -27, 1], [36, -29, 1], [18, -38], [-2, -78], [-6, -36], [-34, -52], [-26, -18]]);
  const CROWNLIT = [shape([[94, 24, 1], [84, 34, 1], [62, 29], [42, 48], [22, 50], [34, 34], [60, 20], [80, 22]]), shape([[2, 82, 1], [-52, 116], [-18, 76, 1], [-6, 60], [10, 62]]), shape([[-20, 40], [-88, 34], [-40, 26]]), shape([[-14, 52], [-44, 72], [-80, 70], [-40, 50]])], BROW = shape([[28, 22], [50, 32], [56, 24], [40, 18]]), SPINE = shape([[-16, 0], [-20, 30], [12, 4]]), TUFT = shape([[10, -10], [10, 10], [-30, 34], [-22, 12], [-84, 22], [-40, 0], [-70, -26], [-22, -10]]);
  const BREATH = [[[0, 6], [20, 12, 1], [36, 14, 1], [52, 20], [56, 14, 1], [74, 16, 1], [92, 20], [90, 12, 1], [116, 6], [92, 2, 1], [100, -4], [80, -6, 1], [70, -14], [60, -8, 1], [40, -12], [32, -6, 1], [16, -6, 1], [0, -6]],
    [[0, 8], [50, 30, 1], [108, 46, 1], [140, 104], [166, 60, 1], [222, 76, 1], [280, 128], [282, 72, 1], [372, 62], [300, 26, 1], [356, -26], [262, -22, 1], [236, -84], [192, -32, 1], [118, -56], [92, -20, 1], [42, -14, 1], [0, -8]],
    [[0, 5], [70, 12, 1], [124, 40, 1], [150, 128], [190, 72, 1], [240, 70, 1], [286, 158], [318, 88, 1], [430, 84], [330, 46, 1], [398, -10], [276, 6, 1], [262, -70], [204, -8, 1], [140, -40], [116, 2, 1], [60, -4, 1], [0, -5]]];

  /* ---------- feathers: black wings open behind the champion and beat once, and the feathers nail the street round them ---------- */
  D.palette('t raven', { DEEP: '#27386e', LIT: '#6484d2', CORE: '#dceaff', GHOST: '#10142b' });
  const QUILL = shape([[0, 0], [16, 8, 1], [58, 15, 1], [78, 14], [74, 8], [112, 12, 1], [146, 1], [116, -9, 1], [94, -10], [90, -5], [48, -12, 1], [14, -6, 1]]), VANE = shape([[12, 1], [18, 7, 1], [58, 14, 1], [72, 13], [60, 3], [110, 2], [146, 1], [90, -2]]);
  /* [how far along the arm of the wing, its angle when open (0 to the side, 1.57 up), how long, folded angle] from the back to the tip */
  const WING = [[.12, -1.25, .72], [.28, -1, .9], [.44, -.72, 1.05], [.6, -.42, 1.22], [.74, -.1, 1.42], [.86, .22, 1.6], [.95, .56, 1.68], [1, .92, 1.5]];

  /* ---------- bones: a rib cage gets up out of the street and shuts round them ---------- */
  D.palette('t bone', { DEEP: '#a08a66', LIT: '#eadfbf', CORE: '#fffaea', GHOST: '#33271f' });
  /* half of the ribs, from the back to the front: [deeper into the picture, how wide, how high, when it comes] */
  const RIBS = [[74, .82, 1.14, 0], [12, 1.1, 1.02, .06], [-56, .98, .74, .13]];
  const CRANE = shape([[-58, 96], [-50, 134], [-22, 158], [18, 160], [50, 138], [60, 98], [50, 70], [54, 46], [34, 40], [30, 24], [18, 34], [10, 22], [0, 34], [-10, 22], [-18, 34], [-30, 24], [-34, 40], [-54, 46], [-50, 70]]), CRANEDARK = shape([[18, 160], [50, 138], [60, 98], [50, 70], [54, 46], [34, 40], [30, 24], [24, 60], [40, 96], [34, 130]]), HOLLOW = [shape([[-46, 104], [-14, 88], [-16, 62], [-40, 66]]), shape([[44, 108], [12, 88], [16, 60], [40, 68]]), shape([[0, 66], [8, 46], [-9, 46]]), shape([[-14, 160], [-6, 140], [-16, 126], [-2, 112], [-10, 128], [2, 142], [-4, 159]])], JAWBONE = shape([[-44, 26], [-34, 4], [-22, 14], [-12, 4], [0, 14], [12, 4], [22, 14], [34, 4], [44, 26], [30, -22], [-30, -22]]);

  /* ---------- evil eye: it opens over them, its slit gets thin, and small eyes open all round to look too ---------- */
  D.palette('t eye', { DEEP: '#7c1f33', LIT: '#e9c33b', CORE: '#fffbe0', GHOST: '#1d0e1c' });
  /* the dark flesh round it, shut and open, and the slit between the lids */
  const FLESH = [[[-150, 6], [-96, 26], [-112, 52], [-52, 36], [-34, 66], [-8, 38], [40, 62], [48, 32], [104, 40], [98, 18], [158, -4], [92, -14], [78, -44], [44, -24], [18, -64], [-4, -28], [-46, -50], [-56, -22], [-104, -18]], [[-178, 8], [-116, 58], [-130, 104], [-62, 88], [-40, 142], [-6, 96], [50, 128], [58, 82], [124, 88], [114, 48], [186, -10], [108, -50], [92, -108], [50, -78], [24, -152], [-6, -84], [-56, -116], [-66, -66], [-128, -46]]];
  const LIDS = [[[-122, 4], [-60, 6], [0, 4], [62, 4], [126, -2], [60, -4], [0, -5], [-62, -2]], [[-128, 2], [-68, 50], [4, 66], [72, 40], [134, -8], [66, -42], [-4, -54], [-74, -32]]];
  const IRIS = shape([[-50, 0], [-38, 30], [-12, 50], [22, 46], [46, 18], [48, -14], [26, -40], [-8, -48], [-38, -30]]), IRISLIT = shape([[-40, 8], [-26, 32], [-6, 42], [-12, 16], [-30, -8]]), SLIT = shape([[0, 52], [13, 12], [11, -14], [0, -50], [-12, -10], [-10, 14]]), VEIN = shape([[0, -3], [22, -7], [44, 2], [30, 1], [40, 12], [20, 1], [0, 3]]);
  const EYES = [[-168, 44, .3, .2], [150, 74, .24, .28], [-92, 128, .2, .34], [196, 6, .27, .24], [96, 150, .17, .38], [-206, -30, .2, .3]];

  /* ---------- tentacles: four arms out of the deep, each one curls its own way, and they close ---------- */
  D.palette('t deep', { DEEP: '#1a5570', LIT: '#4fb3b5', CORE: '#ffd9c4', GHOST: '#0c2338' });
  /* [where, deeper, how long, how thick, which way it leans, how it curls, when] */
  const ARMS = [[-112, 34, 330, 30, .3, -4.6, .06], [104, 48, 380, 33, -.22, 4.9, 0], [-78, -52, 210, 22, .55, -3.9, .13], [120, -40, 240, 24, -.62, 4.2, .1]];

  const SUCKER = shape([[-9, -5], [-6, 5], [5, 6], [10, -3], [1, -7]]);

  /* ---------- bats: the champion falls apart into bats, and they tear through them ---------- */
  D.palette('t bat', { DEEP: '#5c1b45', LIT: '#c4486c', CORE: '#ffd7a8', GHOST: '#1c0b1e' });
  /* wings up, level, down: the same points */
  const BAT = [
    [[0, 6], [7, 18], [12, 6], [30, 22], [58, 62], [52, 34], [84, 44], [58, 12], [62, 0], [40, 2], [24, -8], [10, -16], [0, -28], [-10, -16], [-24, -8], [-40, 2], [-62, 0], [-58, 12], [-84, 44], [-52, 34], [-58, 62], [-30, 22], [-12, 6], [-7, 18]],
    [[0, 6], [7, 19], [12, 6], [34, 18], [68, 30], [64, 16], [102, 4], [68, -6], [62, -24], [44, -10], [28, -22], [10, -14], [0, -28], [-10, -14], [-28, -22], [-44, -10], [-62, -24], [-68, -6], [-102, 4], [-64, 16], [-68, 30], [-34, 18], [-12, 6], [-7, 19]],
    [[0, 8], [7, 21], [12, 8], [32, 10], [60, -4], [60, -16], [80, -52], [54, -36], [44, -58], [34, -30], [22, -36], [9, -12], [0, -26], [-9, -12], [-22, -36], [-34, -30], [-44, -58], [-54, -36], [-80, -52], [-60, -16], [-60, -4], [-32, 10], [-12, 8], [-7, 21]]];

  /* ---------- snake: a cobra winds round them, rears up with its hood open, and strikes ---------- */
  D.palette('t snake', { DEEP: '#4c5714', LIT: '#c0b235', CORE: '#fdf4b4', GHOST: '#1b1f0c' });
  const COBRA = shape([[0, 78], [24, 70], [34, 44], [28, 26], [54, 8], [82, -32], [84, -76], [58, -124], [30, -164], [-30, -164], [-58, -124], [-84, -76], [-82, -32], [-54, 8], [-28, 26], [-34, 44], [-24, 70]]);
  const COBRAEDGE = edged(COBRA, 4);
  const COBRALIT = [shape([[-28, 8], [-54, -10], [-74, -44], [-72, -76], [-48, -114], [-50, -70], [-34, -30]]), shape([[28, 8], [54, -10], [66, -36], [44, -30], [30, -14]]), shape([[-22, 66], [0, 74], [22, 66], [12, 52], [-12, 52]])], COBRABELLY = shape([[-20, 10], [20, 10], [28, -60], [20, -164], [-20, -164], [-28, -60]]), COBRAEYE = [shape([[-27, 48], [-10, 40], [-12, 50]]), shape([[27, 48], [10, 40], [12, 50]])], FANGS = [shape([[-20, 34], [-8, 33], [-10, 18], [-14, 2]]), shape([[20, 34], [8, 33], [10, 18], [14, 2]])], TONGUE = shape([[-3, 20], [3, 20], [4, -22], [16, -44], [2, -30], [-10, -46], [-4, -22]]);

  /* ---------- shark: a fin cuts through the street as if it was water, and the shark comes up under them ---------- */
  D.palette('t shark', { DEEP: '#33536f', LIT: '#8db4c9', CORE: '#f4fbff', GHOST: '#13202f' });
  const FIN = shape([[-62, 0], [-40, 34, 1], [-22, 96, 1], [-46, 148], [18, 104, 1], [52, 44, 1], [66, 0]]), FINLIT = shape([[20, 0], [36, 40, 1], [8, 98, 1], [-40, 142], [18, 104, 1], [52, 44, 1], [66, 0]]);
  /* its two jaws, standing on end, the mouth between them. Both turn round their lower end */
  const SNOUT = shape([[-24, 0], [-112, -10], [-128, 90, 1], [-120, 190, 1], [-84, 282, 1], [-44, 316], [-30, 276], [-44, 238], [-26, 226], [-46, 202], [-24, 184], [-46, 164], [-24, 142], [-46, 124], [-22, 98], [-42, 84], [-18, 56]]), SNOUTLIT = shape([[-34, 0], [-66, 2], [-78, 100, 1], [-72, 196, 1], [-50, 290], [-44, 240], [-58, 180], [-56, 100]]);
  const UNDERJAW = shape([[24, 0], [96, -8], [116, 80, 1], [106, 166, 1], [70, 236, 1], [40, 256], [30, 226], [44, 206], [24, 190], [44, 168], [22, 148], [42, 126], [20, 104], [40, 86], [16, 56]]), GUMS = [shape([[-18, 56], [-42, 84], [-46, 124], [-46, 164], [-46, 202], [-44, 238], [-30, 276], [-58, 226], [-62, 140], [-50, 70]]), shape([[16, 56], [40, 86], [42, 126], [44, 168], [44, 206], [30, 226], [60, 196], [62, 120], [46, 60]])], SEYE = shape([[-100, 196], [-84, 212], [-80, 196], [-90, 186]]), GILLS = [[-104, 30], [-108, 52], [-108, 76]].map(([x, y]) => shape([[x, y], [x + 34, y + 10], [x + 36, y + 4], [x + 6, y - 6]]));
  const SPLASH = shape([[-150, 0], [-176, 52], [-128, 34], [-132, 108], [-88, 48], [-60, 78], [-40, 26], [40, 24], [66, 88], [92, 40], [142, 122], [130, 40], [186, 58], [158, 2], [104, -26], [62, -8], [10, -34], [-38, -10], [-98, -28]]);

  return [{
    key: 'darkmagic',
    name: 'Dark magic',
    say: 'A clawed hand reaches out of the street and closes round them.',
    style: 2,
    lasts: 1.5,
    pic: .3,
    play(S) {
      S.play({ ...S.foe }, 1.5, (q, t) => {
        const C = [q.x, q.y, 4], up = pop(t - .05, .05), shut = clamp(out((t - .4) / .1, 2) + (t > .4 ? .06 * Math.sin((t - .4) * 40) * Math.exp(-(t - .4) * 9) : 0), 0, 1.1), gone = leave(t, .85, 1.42), s = .92, w = { s, sx: 1 - .1 * shut, sy: up };
        const { DEEP, LIT, CORE, GHOST } = D.C;
        D.K.low.fill(0, C, GROUND, BLOTEDGE, DEEP, 1 - gone, { s: out(t / .1), a: .2 });
        D.K.low.fill(1, C, GROUND, BLOT, GHOST, 1 - gone, { s: out(t / .1), a: .2 });
        if (up <= 0) return;
        const F = FINGERS.map((f, i) => limb(finger(f, shut, i).map(([x, y, r]) => [x * s * w.sx, y * up * s, r * s]))), T = [[-58, 128, 15], [mix(-112, -96, shut), mix(150, 142, shut), 17], [mix(-160, -54, shut), mix(196, 160, shut), 11], [mix(-172, 6, shut), mix(262, 128, shut), 1]], thumb = limb(T.map(([x, y, r]) => [x * s, y * up * s, r * s]));
        const hand = (L, P, B, i) => { const T = swallow(D.K.top, gone, q.seed); if (shut >= .5 && i < 4) T.round(L, D.spot(P, STAND, B[0][0], B[0][1]), CARD, B[0][2], i % 2 ? '#3b1b7a' : DEEP); drawLimb(T, L, P, STAND, B, i % 2 ? '#3b1b7a' : DEEP, LIT); const n = B.length; T.strip(L, P, STAND, B.slice(Math.max(0, n - 5)).map(([x, y, r], j) => [x, y, r * (j ? .9 : .2), r * (j ? .9 : .2)]), CORE); };
        D.under(() => {
          behind([q.x, q.y, 110], 260, .55 * up * (1 - gone));
          parts(swallow(D.K.top, gone, q.seed), 3, C, STAND, [[PALM, DEEP], [PALMLIT, LIT]], w);
          if (shut < .5) [...F, thumb].forEach((B, i) => hand(4, C, B, i));
        });
        if (shut >= .5) [...F, thumb].forEach((B, i) => hand(4, near(C, 130), B, i));
        if (t > .42) scraps(q, [q.x, q.y, 90], t - .42, 9, 330, { size: 1.1 });
      }, { color: 't dark' });
    }
  }, {
    key: 'shadow',
    name: 'Shadow and smoke',
    say: 'Their own shadow gets up behind them with a knife, stabs and falls apart into smoke.',
    style: 2,
    lasts: 1.9,
    pic: .46,
    play(S) {
      const RUN = .3, HIT = .56, END = .85;
      S.play({ ...S.me }, 1.9, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, go = t / RUN, d = mix(40, q.far, clamp(go, 0, 1) ** 1.4);
        if (go < 1) {
          const n = Math.floor(t * 14), A = RUNNER[n % 2], long = 1 + .5 * Math.sin(clamp(go, 0, 1) * Math.PI), C = [q.x + q.dx * d, q.y + q.dy * d, 5];
          D.K.low.fill(2, [C[0] - q.dx * 34, C[1] - q.dy * 34, 5], q.f, shape(RUNNER[(n + 1) % 2]), LIT, .5, { sx: long * 1.05, sy: .95 });
          D.K.low.fill(3, C, q.f, shape(A), GHOST, 1, { sx: long });
        }
        const T1 = t - RUN * .9; if (T1 < 0) return;
        const P = [q.ex + 6, q.ey + 40, 4], up = pop(T1, .05), k = out((t - HIT) / .07, 2), gone = clamp((t - END) / .12, 0, 1), flip = q.dx < -.02 ? -1 : 1, w = { sx: flip * (.92 + .5 * (1 - up)), sy: up * (1 - .3 * gone) };
        D.under(() => {
          if (gone < 1) {
            behind([P[0], P[1], 150], 230, .5 * up);
            const H = shape(D.morph(HOOD[0], HOOD[1], k)), T = D.K.top;
            T.fill(2, P, STAND, edged(H, 5), LIT, 1, w);
            T.fill(3, P, STAND, H, GHOST, 1, w);
            const ex = mix(-6, -24, k), ey = mix(246, 222, k);
            for (const E of [FACE, FACE2]) T.fill(4, P, STAND, E, CORE, 1, { ...w, x: ex * w.sx, y: ey * w.sy, sy: 1, sx: flip });
          }
        });
        if (gone < 1) { const K0 = [mix(140, 130, k) * w.sx, mix(272, 94, k) * w.sy], a = flip > 0 ? mix(1.05, -2.3, k) : Math.PI - mix(1.05, -2.3, k), N = k > .1 ? near(P, 130) : P; for (const [c, m] of [[CORE, 1], [LIT, .5]]) D.K.top.fill(5, N, STAND, KNIFE, c, 1, { x: K0[0], y: K0[1], a, s: 1.15, sy: m }); }
        /* it falls apart: big lobes that change their outline, a pale one in front of a dark one */
        const T2 = t - END; if (T2 < 0) return;
        for (const [i, [x, y, s, late, a, c]] of [[-30, 140, 1.15, 0, .1, 0], [34, 76, .8, .05, 2.6, 1], [-46, 58, .7, .1, -.8, 0], [30, 205, .5, .03, 1.2, 1]].entries()) {
          const f = T2 - late; if (f <= 0) continue;
          const S1 = shape(through(PUFF, [0, .12, .5, .95], f)), wh = { x: x * (1 + f * .5), y: y + 34 * out(f / .8), a: a + f * .5 * (i % 2 ? 1 : -1), s: s * (.75 + .35 * out(f / .3)) };
          const small = { ...wh, bend: ([X, Y]) => [X * .66 - 8, Y * .6 + 24] };
          const T = swallow(D.K.top, clamp(f / .62 - .35, 0, 1), q.seed + i, 150); T.fill(4, near(P, 60), STAND, S1, c ? LIT : DEEP, 1, wh); T.fill(4, near(P, 60), STAND, S1, c ? CORE : '#45527e', 1, small);
        }
        scraps(q, [q.ex, q.ey, 120], t - HIT, 6, 260, { a0: Math.atan2(q.dy, q.dx), wide: 1 });
      }, { color: 't shadow' });
    }
  }, {
    key: 'void',
    name: 'Void',
    say: 'The air tears open, stones fall up into it, and it snaps shut.',
    style: 2,
    lasts: 1.5,
    pic: .42,
    play(S) {
      S.play({ ...S.foe }, 1.5, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, C = [q.x, q.y + 30, 6], g = dice(q.seed), end = clamp((t - 1.02) / .1, 0, 1), k = t < .1 ? 0 : 1, S0 = through([TEAR[0], TEAR[0], TEAR[1], TEAR[1], TEAR[2]], [0, .1, .2, 1, 1.08], t);
        if (t > 1.2) return;
        const breathe = 1 + .025 * Math.sin(t * 17), wide = { sx: (t < .1 ? .7 : breathe) * (1 - end * .9), sy: out(t / .06) * (1 + .12 * end), y: 6 }, A = shape(S0), mid = 170;
        const small = (m, dx, dy) => shape(S0.map(([x, y]) => [x * m + dx, mid + (y - mid) * m + dy]));
        D.under(() => {
          const T = D.K.top; behind([q.x, q.y + 30, 170], 330, .75 * (1 - end));
          T.fill(1, C, STAND, edged(A, 12), DEEP, 1, wide);
          const peel = k ? pop(t - .1, .05) * (1 - end) : 0;
          for (const [i, j, x, y] of PEELS) { const [a, b] = [S0[i], S0[j]], o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (peel > 0) for (const [c, m] of [[LIT, 1], [DEEP, .62]]) T.fill(2, C, STAND, shape([a, [o[0] + x * peel * m, o[1] + y * peel * m], [mix(o[0], b[0], .3) + x * .24 * peel, mix(o[1], b[1], .3) + y * .1 * peel], b]), c, 1, wide); }
          T.fill(3, C, STAND, A, LIT, 1, wide); T.fill(4, C, STAND, small(.92, 7, -3), GHOST, 1, wide);
          if (k) FAR.forEach((f, i) => T.fill(5, C, STAND, f, ['#2a1670', DEEP, CORE][i], 1, { ...wide, sx: wide.sx * out((t - .1) / .12), x: 4 * Math.sin(t * 9 + i) }));
          else T.fill(6, C, STAND, small(.5, 0, 0), CORE, 1, wide);
        });
        /* stones and dust off the street, faster and faster into it, longer the faster they go */
        for (let i = 0; i < 15 && t > .15; i++) {
          const a = g(0, TAU), r = g(130, 260), late = g(.12, .7), f = clamp((t - late) / g(.28, .42), 0, 1) ** 2, s = g(.7, 1.9); if (f <= 0 || f >= 1) continue;
          const x = Math.cos(a) * r, y = Math.sin(a) * r, T = a + 1.1 * f, m = 1 - f, P = [q.x + Math.cos(T) * r * m + 6, q.y + 20 + Math.sin(T) * r * m, 8 + 165 * f ** .8];
          (y > 0 ? D.under : h => h())(() => D.K.top.fill(6, P, CARD, SCRAPS[i % 3], [GHOST, '#5d5570', LIT][i % 3], 1, { a: Math.atan2(165 - y * .6, -x), sx: s * (1 + 1.6 * f), sy: s * (1 - .5 * f) }));
        }
        /* the blink when it shuts */
        if (end > 0) { const f = clamp((t - 1.06) / .14, 0, 1); D.K.top.fill(6, near(C, 60), STAND, shape([[0, 330], [9, 200], [30, 176], [120, 168], [30, 160], [8, 140], [-6, 10], [-10, 146], [-34, 164], [-90, 172], [-30, 180], [-9, 206]]), f < .4 ? CORE : LIT, 1, { sx: 1 - f, sy: 1 - f * .6, y: f * 100 }); }
      }, { color: 't void' });
    }
  }, {
    key: 'ghosts',
    name: 'Ghosts',
    say: 'Three wailing spirits fly out and pass right through them.',
    style: 2,
    lasts: 1.5,
    pic: .34,
    play(S) {
      S.move('q', .1);
      S.play({ ...S.me }, 1.5, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C;
        for (const [i, [late, side, z, s, slow]] of [[.0, 0, 120, 1.12, 1], [.12, 62, 170, .72, 1.12], [.2, -58, 66, .62, 1.2]].entries()) {
          const f = (t - late) / slow; if (f <= 0) continue;
          /* out at once, slower while it wails in front of them, then through */
          const d = f < .3 ? mix(-10, q.far - 110, out(f / .3, 2)) : mix(q.far - 110, q.far + 260, clamp((f - .3) / .5, 0, 1) ** 1.7), age = clamp((f - .55) / .4, 0, 1), sway = Math.sin(f * 9 + i * 2);
          const C = [q.x + q.dx * d - q.dy * side * (1 - .6 * clamp(f / .5, 0, 1)), q.y + q.dy * d + q.dx * side * (1 - .6 * clamp(f / .5, 0, 1)), z + sway * 8], fast = f < .2 ? 1.35 - f * 1.7 : 1;
          const bend = ([x, y]) => { const m = clamp((20 - x) / 300, 0, 1); return [x, y + Math.sin(x * .022 + f * 15 + i) * 46 * m]; }, w = { s: s * (.4 + .6 * out(f / .12)), sx: fast, bend, a: .06 * sway }, T = D.K.top;
          if (age >= 1) continue;
          K0(C, i, s);
          parts(swallow(T, age, q.seed + i), 4, C, q.b, [[SPIRIT, DEEP], [SPIRITLIT, LIT], [ARMLIT, LIT], [SPIRITPALE, CORE], [SOCKET, GHOST], [WAIL, GHOST]], w);
        }
        function K0(C, i, s) { if (!i) behind(C, 230 * s, .5); }
        if (t > .42) scraps(q, [q.ex, q.ey, 110], t - .42, 7, 380, { a0: Math.atan2(q.dy, q.dx), wide: .7, up: 160, fall: 250 });
      }, { color: 't ghost' });
    }
  }, {
    key: 'blood',
    name: 'Blood',
    say: 'It bursts out of their back, hangs in the air, and is drawn back to the champion in heavy strings.',
    style: 2,
    lasts: 1.6,
    pic: .24,
    play(S) {
      const OUT = .08, BACK = .42;
      S.move('q', OUT); S.at(OUT, () => S.shove(30, .12));
      S.play({ ...S.me }, 1.6, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, T0 = t - OUT, T = D.K.top, C = [q.ex + q.dx * 10, q.ey + q.dy * 10, 105]; if (T0 < 0) return;
        const wet = clamp((1.55 - t) / .4, 0, 1), sp = out(T0 / .12) * wet ** .3;
        D.K.low.fill(1, [q.ex + q.dx * 60, q.ey + q.dy * 60, 5], q.f, POOL, DEEP, wet, { s: sp }); D.K.low.fill(2, [q.ex + q.dx * 60, q.ey + q.dy * 60, 5], q.f, POOL, GHOST, wet, { s: sp * .8, x: 6, y: -4 });
        const age = clamp((T0 - .22) / .3, 0, 1);
        if (age < 1) {
          const G = shape(through(GUSHES, [0, .07, .42], T0)), slow = { x: 30 * out(T0 / .4) };
          if (!T0) return;
          if (age < .5) T.fill(1, C, q.w, G, GHOST, .55 * (1 - age * 2), { x: slow.x - 26, y: -4 });
          const inner = shape(through(GUSHES, [0, .07, .42], T0).map(([x, y, s]) => [x * (s ? .97 : .86) - 6, y * (s ? .8 : .84) + 6, s]));
          const E = swallow(T, age, q.seed, 210); E.fill(2, C, q.w, G, DEEP, 1, slow); E.fill(3, C, q.w, inner, LIT, 1, slow); for (const g of GLINTS) E.fill(6, C, q.w, g, CORE, 1, { ...slow, s: out(T0 / .08) });
        }
        const g = dice(q.seed);
        for (let i = 0; i < 12; i++) { const a = g(-.7, .7), v = g(300, 720), h = g(-40, 190), s = g(.6, 1.7), z = 105 + h * T0 - 620 * T0 * T0, d = v * (1 - Math.exp(-4 * T0)) / 4 + 60; if (z > 6) T.fill(5, D.spot([C[0], C[1], z], q.f, Math.cos(a) * d, Math.sin(a) * d), q.b, BEAD, i % 3 ? LIT : DEEP, 1, { s, sx: 1 + 1.4 * Math.exp(-T0 * 6) }); }
        /* back to the champion: a heavy head, a thread, a bead, a thread */
        for (const [i, [side, late, fat, h]] of [[78, 0, 32, 70], [-96, .09, 25, -20], [14, .18, 20, 120]].entries()) {
          const f = (t - BACK - late) / .5; if (f <= 0 || f >= 1.4) continue;
          const L = [], n = 44, head = f ** 1.4, tail = clamp(f - .4, 0, 1) ** 1.2; if (tail >= 1) continue;
          for (let j = 0; j <= n; j++) { const m = j / n, s = mix(tail, Math.min(1, head), m), bow = Math.sin(s * Math.PI), x = mix(q.far + 90 * (1 - s) ** 2, 10, s), p = [x, side * bow, 100 + h * bow + 12 * Math.sin(s * 9 + i * 2 + t * 8)], w = fat * (.16 + .5 * m ** 2 + .4 * Math.max(0, 1 - Math.abs(m - .82) / .12)) * Math.min(1, m * 9, (1 - m) * 7); L.push([p, w]); }
          /* laid out on the screen, seen from the camera */
          const P = L.map(([[x, y, z], w]) => { const r = [q.dx * x - q.dy * y, q.dy * x + q.dx * y, z - 100], u = D.UP; return [r[0], r[1] * u[1] + r[2] * u[2], w]; });
          drawLimb(T, 5, near([q.x, q.y, 100], 40), CARD, P, DEEP, LIT, q.dx < 0 ? -1 : 1, .82);
          T.strip(6, near([q.x, q.y, 100], 40), CARD, P.slice(35, 40).map(([x, y, w], j) => [x, y + w * .35, [0, 2.4, 3, 2.4, 0][j], [0, 2.4, 3, 2.4, 0][j]]), CORE);
        }
        const got = clamp((t - .92) / .5, 0, 1); if (got > 0 && got < 1) behind([q.x, q.y, 90], 170, .8 * Math.sin(got * Math.PI));
      }, { color: 't blood' });
    }
  }, {
    key: 'demonic',
    name: 'Demonic',
    say: 'A horned head gets up behind the champion and roars, and hooked thorns break out of the street up to them.',
    style: 2,
    lasts: 1.7,
    pic: .52,
    play(S) {
      const ROAR = .32;
      S.move('r', ROAR);
      S.play({ ...S.me }, 1.7, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, up = pop(t, .06), gone = leave(t, 1.05, 1.65), k = out((t - ROAR) / .07), shake = k * Math.sin(t * 70) * 5 * (1 - clamp((t - ROAR) / .5, 0, 1)), C = [q.x - q.dx * 30, q.y - q.dy * 20 + 60, 4];
        D.under(() => {
          const T = swallow(D.K.top, gone, q.seed, 240);
          behind([C[0], C[1], 200], 330, (.4 + .5 * k) * (1 - gone));
          const w = { sy: up * (1 + .06 * k), sx: 1.02 * (1.25 - .25 * up), x: shake, y: 26 * out(t / .3) - 10 * gone, a: -.05 * (q.dx < 0 ? -1 : 1) * k };
          T.fill(1, C, STAND, DEVILEDGE, DEEP, 1, w); T.fill(2, C, STAND, DEVIL, GHOST, 1, w);
          {
            for (const S1 of DEVILLIT) T.fill(3, C, STAND, S1, DEEP, 1, w);
            const M = shape(through(MAW, [0, 1], k)); for (const [S1, c] of [[M, LIT], ...GLARE.map(e => [e, LIT])]) T.fill(4, C, STAND, S1, c, 1, w);
            const inner = (P, m, cx, cy) => shape(P.map(([x, y]) => [cx + (x - cx) * m, cy + (y - cy) * m])); if (k > .2) T.fill(5, C, STAND, inner(through(MAW, [0, 1], k), .66, 0, 80), CORE, 1, w);
            for (const [i, e] of GLARE.entries()) T.fill(5, C, STAND, inner(e.pts, .5, i ? -52 : 52, 163), CORE, 1, w);
          }
        });
        /* the thorns: one after the other, small, big, small, each leaning the way they go */
        const lean = q.dx < -.2 ? -1 : 1;
        for (const [i, [f, side, s]] of [[.32, 14, .5], [.46, -26, .8], [.6, 22, .66], [.78, -18, 1.05], [.98, 34, 1.3], [1.04, -44, .95], [1.24, 6, .55]].entries()) {
          const T1 = t - ROAR - .03 - i * .032, u1 = pop(T1, .04), g1 = leave(T1, .45 + i * .03, .72 + i * .03); if (T1 <= 0 || g1 >= 1) continue;
          const P = [q.x + q.dx * q.far * f - q.dy * side, q.y + q.dy * q.far * f + q.dx * side + (f > .9 && f < 1.1 && side > 0 ? 18 : 0), 4], w = { sx: s * lean, sy: s * u1, a: -.12 * lean }, F = f > .9 && f < 1.1 && side < 0 ? h => h() : D.under;
          D.K.low.fill(1, [P[0], P[1], 5], GROUND, BLOT, GHOST, 1 - g1, { s: s * .5, a: i });
          F(() => { const T = swallow(D.K.top, g1, q.seed + i, 130); T.fill(5, P, STAND, THORN, GHOST, 1, w); T.fill(5, P, STAND, THORNLIT, DEEP, 1, w); if (T1 < .3) D.K.top.fill(5, P, STAND, THORNLIT, LIT, 1, { ...w, sx: w.sx * .8, sy: w.sy * (1 - T1 * 2.4) }); });
        }
        if (t > ROAR + .16) scraps(q, [q.ex, q.ey, 60], t - ROAR - .16, 8, 300, { up: 380 });
      }, { color: 't demon' });
    }
  }, {
    key: 'curses',
    name: 'Curses',
    say: 'A straw doll hangs over them. Every nail that goes into it goes into them too.',
    style: 2,
    lasts: 1.7,
    pic: .72,
    play(S) {
      S.play({ ...S.foe }, 1.7, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, T = D.K.top, C = [q.x, q.y + 20, 4], down = pop(t, .06), end = t - 1.12;
        /* each nail knocks it the other way, and it swings on */
        let a = .1 * Math.sin(t * 5), hit = 0; for (const [, , from, at] of NAILS) if (t > at) { a += (Math.cos(from) > 0 ? .3 : -.3) * Math.exp(-(t - at) * 7) * Math.cos((t - at) * 26); hit = Math.max(hit, Math.exp(-(t - at) * 12)); }
        const X = 0, Y = mix(520, 338, down), hang = p => { const y = p[1] - 176, c = Math.cos(a), n = Math.sin(a); return [X + (p[0] * c - y * n) * .95, Y + (p[0] * n + y * c) * .95]; }, w = { bend: hang };
        if (end < 0) {
          behind([q.x, q.y + 20, 235], 210, .35 + .5 * hit);
          T.strip(2, C, STAND, [[...[X + 6 * Math.sin(t * 3), Y + 190], 3], [...hang([0, 210]), 3], [...hang([2, 168]), 4]].map(([x, y, r]) => [x, y, r, r]), GHOST);
          parts(T, 3, C, STAND, [[DOLL, LIT], [DOLLDARK, DEEP]], w);
          const cord = (p0, p1, r, c) => T.strip(4, C, STAND, [p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 4], p1].map(p => [...hang(p), r, r]), c);
          cord([-29, 105], [29, 105], 4.5, GHOST); cord([-33, 64], [35, 62], 4, GHOST); cord([-32, 54], [33, 54], 4, GHOST);
          /* one eye is sewn shut, the other one is a hole, and the mouth is a crooked cut */
          cord([-27, 150], [-9, 133], 3.4, GHOST); cord([-27, 135], [-8, 151], 3.4, GHOST); parts(T, 4, C, STAND, [[HOLE, GHOST], [CUT, GHOST]], w);
        }
        for (const [i, [x, y, from, at, big]] of NAILS.entries()) {
          const f = clamp((t - at + .12) / .12, 0, 1); if (f <= 0) continue;
          /* into the doll */
          const fly = 260 * (1 - f * f), [px, py] = hang([x, y]), dir = from + (f >= 1 ? a : 0), out1 = f < 1 ? 1 : 1;
          if (end < 0) for (const [S1, c] of [[NAIL, '#3b3a52'], [NAILLIT, '#a9b3d6']]) T.fill(6, C, STAND, S1, c, out1, { x: px + Math.cos(dir) * (fly - (f >= 1 ? 14 : 0)), y: py + Math.sin(dir) * (fly - (f >= 1 ? 14 : 0)), a: dir, s: big, sx: 1 + .5 * (1 - f) });
          /* and out of them: the same nail, as a shadow, bigger */
          const T1 = t - at, s = pop(T1, .035); if (T1 <= 0 || s <= 0) continue;
          for (const [S1, c] of [[NAIL, GHOST], [NAILLIT, '#8b3fc4']]) swallow(T, clamp((t - 1.25) / .35, 0, 1), q.seed + i, 90).fill(5, near([q.x, q.y, 4], 90), STAND, S1, c, 1, { x: x * 1.1 + Math.cos(from) * 6, y: 48 + y * .55 + Math.sin(from) * 6, a: from, sx: 1.25 * s * big, sy: 1.25 * big });
        }
        if (end > 0) { const g = dice(q.seed + 3); for (let i = 0; i < 26; i++) { const x = g(-60, 60), y = g(200, 385), k = end / g(.3, .55), z = y - 60 * end - 900 * end * end, r = g(0, 6) + g(-10, 10) * end, s = g(.8, 1.9); if (k < 1) T.fill(4, [q.x + x * (1 + 2 * end), q.y + 20, Math.max(6, z)], CARD, STRAW, [LIT, DEEP, LIT, CORE][i % 4], 1, { a: r, s: s * (1 - k * k), sy: 1.3 }); } }
      }, { color: 't curse' });
    }
  }, {
    key: 'insects',
    name: 'Insects and webs',
    say: 'A web is flung over the street, and the spider comes down on its thread and bites.',
    style: 2,
    lasts: 1.7,
    pic: .6,
    play(S) {
      S.play({ ...S.foe }, 1.7, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, C = [q.x, q.y, 5], open = pop(t, .06), gone = leave(t, 1.25, 1.65), B = gone ? swallow({}, gone, q.seed) : D.K.low, T = D.K.top;
        /* the web: between two spokes the threads hang inward */
        const tip = ([a, r], f) => [Math.cos(a) * r * f * open, Math.sin(a) * r * f * open], reach = 1;
        if (gone < 1) {
          D.K.low.fill(0, C, GROUND, shape(SPOKES.flatMap((s, i) => [tip(s, .97), tip([(s[0] + (i < 8 ? SPOKES[i + 1][0] : TAU + .1)) / 2, 108], 1)])), GHOST, .3 * (1 - gone));
          for (const s of SPOKES) B.strip(3, C, GROUND, [0, .3, .7, 1].map((f, i) => [...tip(s, f * reach), [6, 4.5, 3.6, 7][i], [6, 4.5, 3.6, 7][i]]), CORE);
          for (const [n, ring] of [.26, .5, .74, .96].entries()) { if (ring > reach) continue; for (let i = 0; i < SPOKES.length; i++) { if ((i * 7 + n * 5) % 11 === 3) continue; const a = tip(SPOKES[i], ring), b = tip(SPOKES[(i + 1) % SPOKES.length], ring), sag = .74 + .05 * Math.sin(t * 8 + i), w = 2.6 + n * .5; B.strip(2, C, GROUND, Array.from({ length: 9 }, (_, j) => { const f = j / 8, m = 1 - (1 - sag) * Math.sin(f * Math.PI), e = w * (1 + 1.1 * Math.abs(f * 2 - 1) ** 3); return [mix(a[0], b[0], f) * m, mix(a[1], b[1], f) * m, e, e]; }), n % 2 ? LIT : CORE); } }
        }
        /* the spider: down in one fall, a bounce on the thread, a bite, and up again */
        const T1 = t - .24; if (T1 < 0) return;
        const fall = pop(T1, .06), away = leave(t, 1.05, 1.35), bite = clamp(out((t - .56) / .06), 0, 1) * (1 - clamp((t - .95) / .1, 0, 1)), h = mix(640, 232, fall) - 34 * bite + 520 * away, wide = 1 + .1 * (1 - fall);
        if (away >= 1) return;
        const leg = (L, i, side) => L.map(([x, y], j) => { const grip = bite * j / 3, tw = Math.sin(t * 13 + i * 1.7 + (side > 0 ? 0 : 2)) * 5 * j / 3; return [side * (mix(x, x * .74 + 6, grip) * wide + tw * .4), h + mix(y, y - 6, grip) + tw + (1 - fall) * 60 * j / 3, [9, 8, 6.5, 1.2][j]]; });
        const P = [q.x, q.y, 4], draw = (N, from, to) => { for (const side of [-1, 1]) for (let i = from; i < to; i++) { const l = limb(leg(LEGS[i], i, side)); drawLimb(D.K.top, 3, N, STAND, l, GHOST, DEEP, side, .75); } };
        D.under(() => { behind([q.x, q.y, 230], 200, .3 * fall); draw(P, 0, 2); });
        const N = near(P, 120), w = { y: h, s: 1.05 };
        T.strip(2, N, STAND, [[0, h + 100, 2.6, 2.6], [0, h + 700, 2.6, 2.6]], CORE);
        draw(N, 2, 4);
        parts(T, 4, N, STAND, [[BELLY, GHOST], [GLOSS, DEEP], [MARK, '#ffb52e']], { ...w, sx: 1.05 }); parts(T, 4, N, STAND, [[SKULL, '#33213f']], w);
        for (const [x, y, r] of [[-10, 10, 4.5], [10, 10, 4.5], [-4, 0, 3], [4, 0, 3], [-17, 5, 2.4], [17, 5, 2.4]]) T.round(5, D.spot(N, STAND, x, h + y), CARD, r, '#ffb52e');
        if (t > .6) scraps(q, [q.x, q.y, 130], t - .6, 6, 220, { size: .8 });
      }, { color: 't web' });
    }
  }, {
    key: 'claws',
    name: 'Beast and claws',
    say: 'A huge paw rakes across them, and its claws leave three slashes behind, one far bigger than the others.',
    style: 2,
    lasts: 1.8,
    pic: .33,
    play(S) {
      const HIT = .16, RAKE = .14;
      S.move('q', HIT + .04); S.at(HIT + .06, () => S.shove(50, .18));
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, T1 = t - HIT, run = clamp(T1 / RAKE, 0, 1), e = 1 - (1 - run) ** 2, left = clamp((1.75 - t) / .5, 0, 1), g = dice(q.seed + 3);
        /* all of it turns round a spot between the two. a: where the paw is on its way, as an angle */
        const B = [q.x - q.dx * 165, q.y - q.dy * 165], a = T1 < 0 ? 1.55 + .3 * out(t / HIT, 2) : mix(1.55, -1.35, e) - .16 * out((T1 - RAKE) / .4, 2), M = [B[0], B[1], 52];
        /* [how far out, how wide its furrow, how far behind the paw]: big, medium, small */
        const CUTS = [[258, 15, 0], [186, 9, .16], [136, 5, .34]];
        if (T1 > 0) for (const [n, [R, w, lag]] of CUTS.entries()) {
          const to = Math.max(a + lag, -1.2 + n * .14), from = 1.05 - n * .2; if (to >= from) continue;
          const line = Array.from({ length: 19 }, (_, i) => { const f = i / 18, A = mix(from, to, f), r = R + (i % 4 === 1 ? 5 : i % 4 === 3 ? -4 : 0), m = w * Math.sin(Math.min(1, f * 1.1 + .04) * Math.PI) ** .6 * (i % 5 === 2 ? 1.45 : 1); return [Math.cos(A) * r, Math.sin(A) * r, m * .7, m]; });
          D.K.low.strip(2, [B[0], B[1], 5], q.f, line, GHOST, left); D.K.low.strip(3, [B[0], B[1], 5], q.f, line.map(([x, y, l, r]) => [x, y, l, -l * .25]), T1 < .4 ? LIT : DEEP, left);
        }
        /* the slashes in the air, the way of the sweeping slash of the style test: a dark ghost, the slash, and it is eaten from its tail */
        const z = leave(T1, .24, .62);
        if (T1 > 0 && T1 < .64) {
          const F = D.K.flame, form = 3 + mix(.05, .27, e); behind(D.spot(M, q.f, Math.cos(a) * 210, Math.sin(a) * 210), 180, .8 * (1 - z));
          F.put(form, M, turned(q.f, a + .24 + .1 * z), 282, 282, q.seed + 2, Math.max(0, z - .05), { ghost: 1, alpha: .55 * (1 - z) });
          for (const [n, [R, , lag]] of CUTS.entries()) F.put(3 + (form - 3) * [1, .8, .55][n], M, turned(q.f, a + lag), R * 1.04, R * 1.04, q.seed + n * 7, Math.min(1, z + n * .08), { heat: [1.2, .95, .75][n] });
          for (let i = 0; i < 14; i++) { const f = i / 13, A = mix(1.2, -1.25, f) + g(-.06, .06), u = T1 - RAKE * f, k = u / g(.28, .5), go = g(150, 330) * (1 - Math.exp(-u * 8)) * .55, r = 258 * g(.84, 1.02), l = i % 5 === 0 ? 70 : g(16, 40), w = i % 5 === 0 ? 12 : g(4, 7); if (u < 0 || k >= 1) continue; const x = Math.cos(A), y = Math.sin(A); D.K.top.strip(3, M, q.f, D.kite(x * (r + go * .45) + y * go, y * (r + go * .45) - x * go, A - Math.PI / 2 + .42, l * (1 - k * .5), w * (1 - k * k), .6), [DEEP, LIT, CORE][i % 3]); }
        }
        /* the paw itself, ahead of its slashes. It is swallowed as soon as it has gone through */
        const gone = clamp((T1 - RAKE - .02) / .26, 0, 1);
        if (gone < 1) {
          const [x, y] = [Math.cos(a), Math.sin(a)], P = D.spot([B[0], B[1], 4], q.f, x * 200, y * 200), go = [q.dx * y + q.dy * x, 0], side = go[0] < 0 ? -1 : 1, s = .82 * (.6 + .4 * out(t / .09)), w = { s, sx: side, y: 44 + (T1 < 0 ? 46 * out(t / .1) : 46 * (1 - Math.min(1, run * 3))), a: -side * (T1 < 0 ? -.2 : .3), sy: 1 };
          const paw = () => {
            const T = swallow(D.K.top, gone, q.seed, 170);
            if (T1 > 0 && !gone) T.fill(1, P, STAND, PAW, GHOST, .5, { ...w, x: -side * 44, y: w.y + 5 });
            for (const [n, [x0, y0, A]] of TALONS.entries()) for (const [c, m] of [[LIT, 1], [CORE, .62]]) T.fill(3, P, STAND, TALON, c, 1, { bend: ([X, Y]) => { const c0 = Math.cos(A), v = Math.sin(A), k = [.85, 1.05, 1.35, 1][n]; X = X * m * k - (m < 1 ? 3 : 0); Y *= k; return [x0 + X * c0 - Y * v, y0 + X * v + Y * c0]; }, ...w });
            T.fill(2, P, STAND, PAW, DEEP, 1, w); for (const f of FUR) T.fill(4, P, STAND, f, LIT, 1, w);
          };
          D.under(paw);
        }
        if (T1 > .05) scraps(q, [q.x, q.y, 60], T1 - .05, 9, 360, { a0: Math.atan2(q.dy, q.dx) - 1.2, wide: .7, up: 300, fall: 900, size: 1.1, life: .5 });
      }, { color: 't beast' });
    }
  }, {
    key: 'dragon',
    name: 'Dragon',
    say: 'A long dragon swims through the air, stops in front of them and breathes fire.',
    style: 2,
    lasts: 1.9,
    pic: .62,
    play(S) {
      const STOP = .34, FIRE = .44;
      S.move('r', .2);
      S.play({ ...S.me }, 1.9, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, b = q.b, C = [q.x, q.y, 150], gone = leave(t, 1.15, 1.86), H = mix(-60, q.far - 185, pop(t, .1)) - 16 * out((t - FIRE) / .1) * (1 - clamp((t - FIRE) / .5, 0, 1)), far = q.far - H;
        /* the circles run from its tail to its neck, and take the head last */
        const T = swallow(D.K.top, gone, q.seed, 230, [-1, 0], { hot: [H - 265, 14], size: 260 }), face = swallow(D.K.top, clamp((gone - .2) / .8, 0, 1), q.seed + 1, 230, [-1, 0], { hot: [30, 20], size: 120 });
        /* its body follows the way of its head: a wave that runs from the neck to the tail */
        const N = 30, LONG = 470, P = []; for (let i = 0; i <= N; i++) { const f = i / N, x = H - 30 - f * LONG * mix(.55, 1, out(t / .4)), amp = 78 * Math.min(1, f * 2.2) * (1 - .25 * f); P.push([x, Math.sin(f * 7.4 - t * 7.5) * amp + 14, (25 + 7 * Math.sin(f * 3.1)) * (1 - f) ** .55 + 3]); }
        const B = P;
        behind(D.spot(C, b, H, 20), 230, .4 * (1 - gone));
        {
          for (let i = 1; i < B.length - 2 && gone < .2; i += 2) { const [x, y, w] = B[i], [x1, y1] = B[i + 1], a = Math.atan2(y - y1, x - x1); T.fill(2, C, b, SPINE, i % 4 === 1 ? CORE : LIT, 1, { x: x - Math.sin(a) * w * .8, y: y + Math.cos(a) * w * .8, a, s: .5 + w / 34 }); }
          { const [e, d] = [B[N], B[N - 2]]; if (gone < .2) T.fill(2, C, b, TUFT, CORE, 1, { x: e[0], y: e[1], a: Math.atan2(d[1] - e[1], d[0] - e[0]) }); }
          T.strip(3, C, b, B.map(([x, y, w]) => [x, y, w, w]), DEEP); T.strip(4, C, b, B.map(([x, y, w]) => [x, y, w * .86, -w * .12]), LIT); T.strip(4, C, b, B.map(([x, y, w]) => [x, y, -w * .52, w * .92]), CORE);
          /* the joints of its belly */
          for (let i = 1; i < B.length - 5; i++) { const [x, y, w] = B[i], [x1, y1] = B[i + 1], l = Math.hypot(x - x1, y - y1) || 1, nx = -(y - y1) / l, ny = (x - x1) / l; T.strip(5, C, b, [[x - nx * w * .5, y - ny * w * .5, 1.8, 1.8], [x - nx * w * .95, y - ny * w * .95, 1.8, 1.8]], DEEP); }
          for (const [i, side] of [[6, 1], [17, -1]]) { if (i >= B.length - 4) continue; const [x, y, w] = B[i], sw = Math.sin(t * 9 + i) * 8, y0 = y - w * .6; for (const l of [[[x, y0, 9], [x - 26 + sw, y0 - 34, 7], [x + 8 + sw, y0 - 52, 5]], ...[-.9, -.2, .5].map(a => [[x + 8 + sw, y0 - 52, 5], [x + 8 + sw + Math.cos(a) * 14, y0 - 52 + Math.sin(a) * 14, 4], [x + 8 + sw + Math.cos(a - .5) * 30, y0 - 52 + Math.sin(a - .5) * 30, .6]])]) T.strip(side > 0 ? 4 : 2, C, b, limb(l).map(([X, Y, r]) => [X, Y, r, r]), side > 0 ? LIT : DEEP); }
        }
        /* the head turns up while it takes a breath, and comes down with the fire */
        const open = clamp((t - .22) / .1, 0, 1) * (1 - clamp((t - 1) / .14, 0, 1)), nod = .32 * clamp((t - .2) / .14, 0, 1) * (1 - out((t - FIRE) / .07)) - .06 + .03 * Math.sin(t * 40) * (t > FIRE && t < 1 ? 1 : 0), hp = [H, 16 + Math.sin(-t * 7.5) * 8], s = 1.05, w = { x: hp[0], y: hp[1], a: nod, s };
        if (s > .02) {
          face.fill(5, C, b, CHIN, DEEP, 1, { ...w, a: nod - .62 * open }); face.fill(5, C, b, CROWN, DEEP, 1, w); for (const S1 of CROWNLIT) face.fill(6, C, b, S1, LIT, 1, w); face.fill(6, C, b, BROW, CORE, 1, w);
          /* two long whiskers trail behind */
          for (const [y0, k] of [[14, 1], [2, -1]]) swallow(D.K.top, clamp(gone * 1.5, 0, 1), q.seed + 2, 150).strip(6, C, b, limb([0, .3, .65, 1].map((f, i) => { const a = nod, X = 96 - f * 150, Y = y0 + k * (16 + 40 * Math.sin(f * 2.6)) + Math.sin(t * 11 - f * 4) * 12 * f; return [hp[0] + (X * Math.cos(a) - Y * Math.sin(a)) * s, hp[1] + (X * Math.sin(a) + Y * Math.cos(a)) * s, [4, 4.5, 3, .5][i] * s]; })).map(([x, y, r]) => [x, y, r, r]), CORE);
        }
        const T1 = t - FIRE; if (T1 <= 0) return;
        const age = leave(T1, .34, .78); if (age >= 1) return;
        D.use('t dragon fire'); const fire = D.PALETTE['t dragon fire'], fw = { x: hp[0] + 88 * s, y: hp[1] - 14, sx: 1.04 + .05 * Math.sin(t * 31), sy: 1 + .12 * Math.sin(t * 23), a: -.05 };
        /* three flat flames inside each other, each a little later than the one round it */
        D.under(() => { behind(D.spot(C, b, q.far, 0), 260, .7 * (1 - age)); const E = swallow(D.K.top, age, q.seed, 200); for (const [i, [c, sx, sy]] of [[fire.DEEP, 1, 1], [fire.LIT, .86, .74], [fire.CORE, .62, .4]].entries()) E.fill(5, C, b, shape(through(BREATH, [0, .09, .75], Math.max(0, T1 - i * .025))), c, 1, { ...fw, sx: fw.sx * sx, sy: fw.sy * sy }); });
        if (T1 < .5) scraps(q, [q.ex, q.ey, 120], T1 - .06, 10, 460, { a0: Math.atan2(q.dy, q.dx), wide: .7, up: 240, fall: 300, size: .8 });
      }, { color: 't dragon' });
    }
  }, {
    key: 'feathers',
    name: 'Feathers',
    say: 'Black wings open behind the champion and beat once, and their feathers nail the street.',
    style: 2,
    lasts: 1.8,
    pic: .2,
    play(S) {
      const BEAT = .34;
      S.move('e', BEAT);
      S.play({ ...S.me }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, open = pop(t, .06), beat = out((t - BEAT) / .1, 2), gone = leave(t, BEAT + .22, BEAT + .72), C = [q.x, q.y + 26, 4];
        if (gone < 1) D.under(() => {
          const T = D.K.top; behind([q.x, q.y + 26, 150], 290, .4 * open * (1 - gone));
          for (const side of [-1, 1]) {
            /* the arm of the wing: folded, up, and swept down */
            const A = [[side * 10, 118], [side * mix(26, 82, open), mix(150, 214, open) - 74 * beat], [side * mix(34, 186, open) * (1 - .12 * beat), mix(128, 208, open) - 92 * beat]], arm = f => f < .5 ? [mix(A[0][0], A[1][0], f * 2), mix(A[0][1], A[1][1], f * 2)] : [mix(A[1][0], A[2][0], f * 2 - 1), mix(A[1][1], A[2][1], f * 2 - 1)];
            for (const [i, [f, a0, len]] of WING.entries()) {
              const late = clamp(open - (1 - f) * .1, 0, 1.2), a = mix(-1.5, a0, late) - beat * (.5 + .5 * f), [x, y] = arm(f), lost = clamp((gone - (1 - f) * .3) / .6, 0, 1), s = len * 1.08; if (lost >= 1) continue;
              const w = { x, y: y - 50 * lost, a: side > 0 ? a : Math.PI - a, s, sy: (side > 0 ? 1 : -1) * 1.5 };
              const E = swallow(T, lost, q.seed + i, 80); E.fill(2, C, STAND, QUILL, i % 2 ? GHOST : '#1a2247', 1, w); E.fill(2, C, STAND, VANE, i % 3 === 1 ? LIT : DEEP, 1, w);
            }
            { const T = swallow(D.K.top, clamp(gone * 1.6, 0, 1), q.seed); const L = limb([[...A[0], 15], [...A[1], 19], [...A[2], 9]]); drawLimb(T, 4, C, STAND, L, GHOST, DEEP, side, .7); for (const [i, f] of [.16, .36, .56, .78].entries()) { const [x, y] = arm(f); T.fill(4, C, STAND, QUILL, i % 2 ? DEEP : LIT, 1, { x, y: y + 8, a: side > 0 ? -1.15 + .3 * f - beat * .5 : Math.PI + 1.15 - .3 * f + beat * .5, s: .46, sy: side * 1.7 }); } }
          }
        });
        /* seven feathers, flat and fast, one after the other. They stay in the street at a slant, shake, and let go */
        const g = dice(q.seed);
        for (let i = 0; i < 9; i++) {
          const side = [0, -62, 58, -30, 96, -104, 34, 74, -76][i], over = [6, -46, 26, 74, -34, 38, -84, 92, 104][i], f = (t - BEAT - .02 - i * .022) / .15, X = q.far + over, s = [1.3, .55, .85, .6, .95, .5, .7, 1.05, .5][i], lean = g(.1, .4), end = leave(t, 1.3 + i * .02, 1.6 + i * .02); if (f <= 0 || end >= 1) continue;
          const to = [q.x + q.dx * X - q.dy * side, q.y + q.dy * X + q.dx * side];
          if (f < 1) { const m = f ** 1.2, P = [mix(q.x - q.dy * side * .7, to[0], m), mix(q.y + q.dx * side * .7, to[1], m), mix(170, 20, m * m)]; for (const [c, S1] of [[GHOST, QUILL], [LIT, QUILL], [CORE, VANE]]) D.K.top.fill(4, P, q.b, S1, c, c === GHOST ? .45 : 1, { x: c === GHOST ? -90 : -60, s: 1.15 * s, sx: c === GHOST ? 1.7 : 1.15, sy: c === LIT ? 1.1 : .9 }); continue; }
          /* standing in the street, its quill down */
          const T1 = (f - 1) * .15, wob = .2 * Math.exp(-T1 * 9) * Math.cos(T1 * 55), P = [to[0], to[1], 4], w = { a: 1.57 + (q.dx < -.2 ? -lean : lean) + wob, s: s * 1.05, sy: 1.7 };
          D.K.low.fill(2, [P[0], P[1], 5], GROUND, BLOT, GHOST, 1 - end, { s: .2, a: i });
          (to[1] > q.ey - 12 ? D.under : h => h())(() => { const T = swallow(D.K.top, end, q.seed + i, 70); T.fill(4, P, STAND, QUILL, i % 3 ? DEEP : GHOST, 1, w); T.fill(4, P, STAND, VANE, i % 3 ? LIT : DEEP, 1, w); });
        }
        /* a few come down slowly, rocking */
        for (let i = 0; i < 5; i++) { const T1 = t - BEAT - i * .05, life = g(.8, 1.2), k = T1 / life; if (k <= 0 || k >= 1) { g(); g(); continue; } const x = g(-190, 190), y = g(-30, 60), sw = Math.sin(T1 * 6 + i * 2); D.K.top.fill(3, [q.x + x + sw * 26, q.y + y, 210 - 185 * k], CARD, QUILL, i % 2 ? DEEP : LIT, 1, { a: sw * .7 + i, s: .42 * (1 - k ** 4), sy: 1.7 }); }
      }, { color: 't raven' });
    }
  }, {
    key: 'bones',
    name: 'Bones',
    say: 'A rib cage gets up out of the street and shuts round them, under a laughing skull.',
    style: 2,
    lasts: 1.8,
    pic: .62,
    play(S) {
      const SHUT = .42;
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, shut = out((t - SHUT) / .08, 2), fall = t - 1.2;
        D.K.low.fill(0, [q.x, q.y, 5], GROUND, BLOT, GHOST, 1 - clamp((t - 1.4) / .3, 0, 1), { s: 1.05 * out(t / .1), sy: 1.2, a: -.3 });
        const chew = t > SHUT && t < 1.2 ? Math.abs(Math.sin((t - SHUT) * 17)) : 0, rise = pop(t - .1, .06);
        D.under(() => {
          behind([q.x, q.y, 130], 240, .35 * (1 - clamp(fall / .3, 0, 1)));
          if (rise > 0 && fall < .45) {
            const f = Math.max(0, fall), T = swallow(D.K.top, clamp((f - .1) / .32, 0, 1), q.seed, 110), P = [q.x, q.y + 96, 4], y = mix(-60, 178, rise) - 1100 * f * f + 60 * f, w = { y: Math.max(-30, y), a: -.06 + .1 * Math.sin(t * 7) + f * 2, s: 1.02 }, j = { ...w, y: w.y + 12 - 26 * chew };
            T.fill(2, P, STAND, JAWBONE, '#c9ba95', 1, j); parts(T, 3, P, STAND, [[CRANE, LIT], [CRANEDARK, DEEP], ...HOLLOW.map(h => [h, GHOST])], w);
          }
        });
        for (const [i, [deep, wide, tall, late]] of RIBS.entries()) {
          const up = pop(t - late, .05); if (up <= 0) continue;
          for (const side of [-1, 1]) {
            /* it opens a little wider before it snaps shut. In the end it falls outward, one side after the other */
            const o = 1.15 + .22 * out((t - .25) / .15) * (1 - shut) - .3 * shut, down = clamp((fall - i * .04 - (side > 0 ? .06 : 0)) / .26, 0, 1) ** 2, a = side * down * 1.5, X = side * 62 * wide, y = tall * up * 205;
            const L = limb([[X, -8, 12], [side * 128 * wide * o, y * .34, 15], [side * 116 * wide * o, y * .78, 14], [side * mix(74, 38, shut) * wide, y * 1.12, 9.5], [side * mix(40, 5, shut) * wide, y * 1.02, 2]]).map(([x, h, r], n) => { const c = Math.cos(-a), s = Math.sin(-a), dx = x - X; return [X + dx * c - h * s, Math.max(-8, dx * s + h * c), r * (1 + .18 * Math.sin(n * 1.9 + i))]; });
            const draw = () => drawLimb(swallow(D.K.top, clamp((fall - .1) / .4, 0, 1), q.seed + i, 130), 4, [q.x, q.y + deep, 4], STAND, L, DEEP, i ? LIT : '#c9ba95', side, .72); if (deep > 0) D.under(draw); else draw();
          }
        }
        if (t > SHUT + .04) scraps(q, [q.x, q.y, 150], t - SHUT - .04, 7, 260, { size: .8 }); if (t < .5) scraps(q, [q.x, q.y, 10], t, 8, 340, { up: 420, fall: 900 });
      }, { color: 't bone' });
    }
  }, {
    key: 'fear',
    name: 'Fear',
    say: 'A great eye opens over them, and smaller ones open all round to look too.',
    style: 2,
    lasts: 1.7,
    pic: .62,
    play(S) {
      S.play({ ...S.foe }, 1.7, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, shut = out((t - 1.25) / .09, 2), open = clamp(pop(t - .1, .055), 0, 1.2) * (1 - shut), up = out(t / .1), gone = leave(t, 1.34, 1.69), C = [q.x, q.y + 40, 4], look = t < .42 ? -26 * out((t - .2) / .06) : mix(-26, 0, out((t - .42) / .05)), thin = out((t - .46) / .08);
        D.under(() => {
          const eye = (x, y, s, k, dx, dy, a, L, d) => {
            const T = swallow(D.K.top, d, q.seed), flesh = shape(D.morph(FLESH[0], FLESH[1], clamp(k, 0, 1.15)));
            const lids = shape(D.morph(LIDS[0], LIDS[1], clamp(k, 0, 1.15))), w = { x, y, s, a }, off = { ...w, x: x + dx * s, y: y + dy * s };
            T.fill(L, C, STAND, edged(flesh, 9), DEEP, 1, w); T.fill(L, C, STAND, flesh, GHOST, 1, w);
            if (d > 0) return; T.fill(L, C, STAND, lids, CORE, 1, w);
            if (k > .4) { const m = clamp((k - .4) / .5, 0, 1); if (s > .5) for (const [vx, vy, va] of [[-112, 2, 0], [-88, 22, -.3], [112, -4, 3.2], [92, 16, 3.4]]) T.fill(L, C, STAND, VEIN, DEEP, 1, { x: x + vx * s, y: y + vy * s, a: va, s: s * 1.1 }); T.fill(L, C, STAND, IRIS, LIT, 1, { ...off, s: s * m }); T.fill(L, C, STAND, IRISLIT, '#fff0a0', 1, { ...off, s: s * m }); T.fill(L, C, STAND, SLIT, GHOST, 1, { ...off, s, sx: m * mix(2, .7, thin), sy: m }); }
          };
          behind([q.x, q.y + 40, 270], 280 * up, .7 * (1 - gone));
          for (const [i, [x, y, s, late]] of EYES.entries()) { const k = pop(t - late - .12, .04) * (1 - out((t - 1.12 - i * .025) / .07)); if (k > .02 && t < 1.32) eye(x, y + 235, s, k, -x * .16, -34, i % 2 ? .2 : -.24, 2, 0); }
          eye(0, 268 + 8 * Math.sin(t * 3), .98 * up, open, look, -6, .05, 4, gone);
        });
      }, { color: 't eye' });
    }
  }, {
    key: 'tentacles',
    name: 'Tentacles',
    say: 'Four arms out of the deep curl up through the street and close round them.',
    style: 2,
    lasts: 1.8,
    pic: .36,
    play(S) {
      const SLAP = .5;
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C;
        for (const [i, [x, deep, long, fat, lean, curl, late]] of ARMS.entries()) {
          const T1 = t - late, up = pop(T1, .07), hit = out((t - SLAP - late * .4) / .09, 2), back = leave(t, 1.05 + late, 1.6 + late); if (T1 <= 0 || back >= 1) continue;
          /* its line is worked out joint by joint: curled at the tip while it stands, flat over them when it slaps */
          const n = 26, len = long * up / n, L = []; let a = lean * .6, X = x, Y = -10; const side = Math.sign(-x);
          for (let j = 0; j <= n; j++) { const f = j / n, stand = Math.abs(curl) * f ** 2.6 * 2.6 - .5 * (1 - f), slap = 2.5 * Math.exp(-(((f - .42) / .17) ** 2)) + .5 * f; const bend = mix(stand, slap, hit) / n * side; a -= bend * mix(1.25, 1.05, hit) - Math.sin(t * 9 - f * 6 + i) * .014; L.push([X, Math.max(-10, Y), fat * (1 - f) ** .7 + 1.5]); X += -Math.sin(a) * len; Y += Math.cos(a) * len; }
          const P = [q.x, q.y + deep, 4], draw = () => {
            const T = swallow(D.K.top, back, q.seed + i); drawLimb(T, 3, P, STAND, L, DEEP, LIT, side, .86);
            /* the suckers sit on the inside of the curl */
            for (let j = 2; j < n - 2 && back < .2; j += 2) { const [x0, y0, r] = L[j], [x1, y1] = L[j + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / l * side, ny = -(x1 - x0) / l * side, at = Math.atan2(y1 - y0, x1 - x0); T.fill(4, P, STAND, SUCKER, CORE, 1, { x: x0 + nx * r * .62, y: y0 + ny * r * .62, a: at, s: r / 30 }); }
          };
          D.K.low.fill(1, [q.x + x, q.y + deep, 5], GROUND, BLOT, GHOST, 1 - back, { s: .42 * fat / 26 * out(T1 / .08), a: i * 1.3 });
          if (deep > 0) D.under(draw); else draw();
        }
        const T2 = t - SLAP - .06; if (T2 > 0) { scraps(q, [q.x, q.y, 30], T2, 12, 420, { up: 420, fall: 1000, size: 1.2 }); if (T2 < .4) behind([q.x, q.y, 60], 190, .6 * (1 - T2 / .4)); }
      }, { color: 't deep' });
    }
  }, {
    key: 'bats',
    name: 'Bats',
    say: 'The champion falls apart into bats that tear through them.',
    style: 2,
    lasts: 1.5,
    pic: .3,
    play(S) {
      S.move('e', .1);
      S.play({ ...S.me }, 1.5, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, g = dice(q.seed), all = [];
        for (let i = 0; i < 14; i++) {
          const late = i * .022 + g(0, .04), side = g(-1, 1), z = g(-75, 130), s = i === 2 ? 1.25 : g(.42, .95), rate = g(.85, 1.15), ph = g(0, 6), f = (t - late) * rate, over = g(150, 330); if (f <= 0 || f > 1.25) continue;
          /* a cloud round the champion, one tight stream, round them for a moment, and then every way */
          const k = clamp(f / .5, 0, 1), d = f < .5 ? mix(0, q.far, k ** 1.7) : q.far + over * ((f - .5) / .7) ** 1.3, spread = f < .5 ? 120 * Math.sin(k * Math.PI) ** .6 * (1 - .4 * k) + 34 : 40 + 210 * ((f - .5) / .7), sw = Math.sin(f * 11 + ph) * 18, small = clamp((1.25 - f) / .3, 0, 1);
          const P = [q.x + q.dx * d - q.dy * (side * spread + sw), q.y + q.dy * d + q.dx * (side * spread + sw), Math.max(16, 95 + z * (.5 + spread / 90) + sw * .6 + 90 * Math.max(0, f - .5))], flap = (f * 13 + ph) % 1, m = flap < .3 ? flap / .3 : 1 - (flap - .3) / .7;
          all.push([P, s * small * out(f / .08), shape(m < .5 ? D.morph(BAT[0], BAT[1], m * 2) : D.morph(BAT[1], BAT[2], m * 2 - 1)), i, Math.sin(f * 7 + ph) * .28 - (q.dx || 0) * .3, d > q.far * .7 && (s > .8 || i % 4 > 0)]);
        }
        /* the ones further away first. Once they are there only a few small ones pass in front of them, so they stay in sight */
        all.sort((a, b) => b[0][1] - a[0][1]);
        for (const [P, s, S1, i, a, back] of all) (back ? D.under : h => h())(() => {
          const w = { s: s * 1.05, a }, T = D.K.top; T.fill(3, P, CARD, edged(S1, 3.5), i % 3 ? DEEP : LIT, 1, w); T.fill(3, P, CARD, S1, GHOST, 1, w);
          if (s > .6) for (const e of [-1, 1]) T.fill(3, P, CARD, SCRAPS[2], CORE, 1, { ...w, s: .16 * s, bend: ([x, y]) => [x + e * 28, y + 14] });
        });
        if (t < .5) behind([q.x, q.y, 100], 200, .7 * (1 - t / .5));
        if (t > .46) scraps(q, [q.ex, q.ey, 110], t - .46, 9, 360, { a0: Math.atan2(q.dy, q.dx), wide: 1 });
      }, { color: 't bat' });
    }
  }, {
    key: 'snake',
    name: 'Snake',
    say: 'A cobra winds round them, rears up with its hood open, and strikes.',
    style: 2,
    lasts: 1.8,
    pic: .5,
    play(S) {
      const BITE = .72;
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, wind = out(t / .36, 2), back = leave(t, 1.2, 1.76), P = [q.x, q.y, 4], flip = q.dx < -.02 ? -1 : 1;
        /* two and a half times round, tighter when it bites. Every piece lies in front of them or behind */
        const n = 90, turns = 15.2, tight = 1 - .14 * out((t - BITE) / .08), L = [];
        for (let i = 0; i <= n; i++) { const f = i / n, a = 1.57 + (1 - f) * turns * flip, r = (74 + 62 * (1 - f) ** 1.4) * tight, z = 10 + 74 * f ** 1.5; L.push({ f, a, x: Math.cos(a) * r, y: Math.sin(a) * r * D.UP[1] + z * D.UP[2], far: Math.sin(a), w: 23 * Math.min(1, f * 5 + .06) }); }
        const to = wind, seg = L.filter(p => p.f <= to), run = (list, far) => {
          const T = swallow(D.K.top, back, q.seed), R0 = list.map(p => [p.x, p.y, p.w]); if (R0.length < 2) return;
          T.strip(3, P, STAND, R0.map(([x, y, w]) => [x, y, w, w]), DEEP); T.strip(3, P, STAND, R0.map(([x, y, w], i) => { const up = i + 1 < R0.length ? R0[i + 1][0] - x : x - R0[i - 1][0]; return up > 0 ? [x, y, w * .9, -w * .3] : [x, y, -w * .3, w * .9]; }), far ? '#8c8a26' : LIT);
          for (const [i, p] of list.entries()) if (back < .4 && Math.round(p.f * n) % 4 === 0 && i && i < list.length - 1) T.fill(4, P, STAND, SCRAPS[1], GHOST, 1, { x: p.x, y: p.y + 2, s: p.w / 19, a: p.a });
        };
        let part = []; const flush = () => { if (part.length > 1) { const far = part[Math.floor(part.length / 2)].far > 0, l = part; far ? D.under(() => run(l, true)) : run(l, false); } part = part.slice(-1); };
        for (const p of seg) { if (part.length && (p.far > 0) !== (part[part.length - 1].far > 0)) { part.push(p); flush(); } part.push(p); } flush();
        /* the neck and the hood behind them */
        const rear = pop(t - .3, .06), bite = out((t - BITE) / .06, 2) * (1 - out((t - BITE - .14) / .16)); if (rear <= 0) return;
        const sway = Math.sin(t * 6) * 9 * (1 - bite), pull = -.1 * clamp((t - .55) / .15, 0, 1) * (1 - bite), hood = clamp(rear, 0, 1.1), hiss = clamp((t - .45) / .1, 0, 1) * (1 - clamp((t - 1.1) / .1, 0, 1)), w = { x: sway, y: 60 + rear * 214 + pull * 170 - 92 * bite, sx: (.5 + .62 * hood) * (1 + .1 * bite), sy: 1.05 * Math.min(1, rear) * (1 - .24 * bite), a: -.04 * sway / 9 };
        const head = () => {
          const T = swallow(D.K.top, back, q.seed), C = [q.x, q.y + 66, 4]; behind([q.x, q.y + 66, 230], 210, .4 * rear * (1 - back));
          drawLimb(swallow(D.K.top, back, q.seed + 3), 1, C, STAND, limb([[q.dx * 10, 50, 26], [sway * .3 - 14, 86, 30], [w.x, w.y - 120 * w.sy, 30]]), DEEP, LIT, -1, .6);
          T.fill(2, C, STAND, COBRAEDGE, GHOST, 1, w); parts(T, 3, C, STAND, [[COBRA, DEEP], ...COBRALIT.map(s => [s, LIT]), [COBRABELLY, '#8c8a26']], w);
          for (let i = 0; i < 5; i++) T.strip(4, C, STAND, [[-26, -14 - i * 28], [0, -22 - i * 28], [26, -14 - i * 28]].map(([x, y]) => [w.x + x * w.sx * (1 - i * .06), w.y + y * w.sy, 4 - i * .4, 4 - i * .4]), CORE);
          if (hiss > .1) { T.fill(4, C, STAND, shape([[-24, 40], [0, 34], [24, 40], [20, -4], [0, -20], [-20, -4]]), GHOST, 1, { ...w, sy: w.sy * hiss }); T.fill(5, C, STAND, TONGUE, '#d8412f', 1, { ...w, sy: w.sy * (.7 + .3 * Math.sin(t * 34)) }); for (const f of FANGS) T.fill(5, C, STAND, f, CORE, 1, { ...w, sy: w.sy * hiss }); }
          for (const e of COBRAEYE) T.fill(5, C, STAND, e, '#ffcf3d', 1, w);
        };
        if (bite > .5) head(); else D.under(head);
        if (t > BITE + .04) scraps(q, [q.x, q.y, 130], t - BITE - .04, 8, 300, { size: .9 });
      }, { color: 't snake' });
    }
  }, {
    key: 'shark',
    name: 'Shark',
    say: 'A fin cuts through the street as if it was water, and the shark comes up under them.',
    style: 2,
    lasts: 1.8,
    pic: .62,
    play(S) {
      const UP = .42, SNAP = .6;
      S.play({ ...S.me }, 1.8, (q, t) => {
        const { DEEP, LIT, CORE, GHOST } = D.C, k = clamp(t / UP, 0, 1) ** 1.35, d = mix(40, q.far, k), flip = q.dx < -.2 ? -1 : 1, wet = clamp((1.7 - t) / .5, 0, 1);
        /* the wake: two torn waves that open behind the fin */
        const long = Math.min(d, 260); if (wet > 0) for (const side of [-1, 1]) for (const [L0, c, m] of [[1, DEEP, 1], [2, LIT, .55], [3, CORE, .2]]) D.K.low.strip(L0, [q.x + q.dx * (d + 34), q.y + q.dy * (d + 34), 5], q.f, Array.from({ length: 12 }, (_, i) => { const f = i / 11, step = i % 3 === 2 ? 1.5 : 1, w = 15 * Math.sin(Math.min(1, f * 1.25) * Math.PI) ** .8 * step * wet * m; return [-long * f, side * (8 + (54 + 30 * clamp(t - UP, 0, 1)) * f ** .8), w, w]; }), c, 1);
        if (t < UP + .06) {
          const P = [q.x + q.dx * d, q.y + q.dy * d, 4], sink = clamp((t - UP + .05) / .1, 0, 1), up = pop(t, .05) * (1 - sink), w = { sx: flip * (Math.abs(q.dx) < .4 ? .72 : 1.05), sy: up * 1.05, a: flip * -.1 + .05 * Math.sin(t * 30) };
          D.under(() => { D.K.top.fill(1, P, STAND, FIN, GHOST, .5, { ...w, x: -18 * flip, sy: w.sy * .9 }); parts(D.K.top, 2, P, STAND, [[FIN, DEEP], [FINLIT, LIT]], w); });
        }
        const T1 = t - UP; if (T1 <= 0) return;
        const up = pop(T1, .055), sink = leave(t, .95, 1.55), shut = out((t - SNAP) / .06, 2), open = mix(.52 * out(T1 / .08), -.14, shut), P = [q.ex, q.ey + 34, 4], tall = up; if (sink >= 1) return;
        D.K.low.fill(3, [q.ex, q.ey, 5], GROUND, BLOT, GHOST, 1 - sink, { s: 1.45 * out(T1 / .08), a: 1 });
        D.under(() => { behind([q.ex, q.ey, 140], 280, .45 * (1 - sink)); const T = swallow(D.K.top, sink, q.seed, 200, true, { hot: [0, 140], size: 190 }), s = 1.06, w = { s, sx: flip, sy: tall * (1 + .1 * (1 - shut)) }, jaw = a => ({ ...w, bend: ([x, y]) => { const c = Math.cos(a), n = Math.sin(a); return [x * c - y * n, x * n + y * c]; } }), A = jaw(open * .72), B = jaw(-open);
          T.fill(1, P, STAND, shape([[-60, 0], [-70, 120], [-20, 170], [30, 160], [70, 110], [60, 0]]), GHOST, 1, w);
          parts(T, 2, P, STAND, [[UNDERJAW, LIT], [GUMS[1], '#b5394a']], B); parts(T, 3, P, STAND, [[SNOUT, DEEP], [SNOUTLIT, LIT], [GUMS[0], '#b5394a'], [SEYE, GHOST], ...GILLS.map(g => [g, GHOST])], A);
          for (const [side, at, wh] of [[-1, [226, 184, 142, 98], A], [1, [190, 148, 104], B]]) for (const y of at) T.fill(4, P, STAND, shape([[side * 52, y + 20], [side * (side < 0 ? 12 : 10), y - 2], [side * 50, y - 18]]), CORE, 1, wh);
        });
        /* torn water, in front of them at the bottom only */
        const sp = pop(T1, .06), dry = leave(T1, .2, .6), W = swallow(D.K.top, dry, q.seed + 1, 120); if (dry < 1) for (const [c, m, L0] of [[DEEP, 1, 1], [LIT, .8, 2], [CORE, .42, 3]]) W.fill(L0, near([q.ex, q.ey - 10, 4], 60), STAND, SPLASH, c, 1, { sx: m * .95 + .05, sy: sp * m });
        scraps(q, [q.ex, q.ey, 20], T1, 14, 380, { up: 640, fall: 1200, size: 1.1, life: .7 });
      }, { color: 't shark' });
    }
  }];
});
