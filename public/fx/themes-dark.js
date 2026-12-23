'use strict';
/* The library of themes, group "Dark and creatures". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   What many of them use (limbs, torn scraps, dark blots, going in front of somebody) is at the top. Every drawing below belongs to one theme only */
Themes.add('dark', D => {
  const { mix, out, clamp, dice, pop, leave, TAU, STAND, CARD, GROUND, shape, through, behind, turned } = D;

  /* ---------- what several of them use ---------- */
  /* the camera looks down along this line, so a card moved along it stays where it is on the screen: near(C) brings it in front of whoever stands at C */
  const EYE = [0, -D.UP[2], D.UP[1]], near = (C, n = 110) => C.map((v, i) => v + EYE[i] * n);
  /* a drawing in several flat colors, one on the other: [[shape, color], ...] */
  const parts = (T, L, C, b, list, where, alpha = 1) => { for (const [S, c] of list) T.fill(L, C, b, S, c, alpha, where); };
  /* one flat color, eaten by round holes as it gets older (0: whole, 1: gone). name: whose deep color */
  const eaten = (name, C, b, S, seed, age, where) => { if (age >= 1) return; D.use(name); D.K.flame.fill(C, b, S, seed, age, { heat: -3, where }); };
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
      const a = a0 + g(-wide, wide), s = v * g(.4, 1.1), k = t / (life * g(.6, 1.2)), c = [D.C.DEEP, D.C.LIT, D.C.DEEP, D.C.CORE][i % 4], spin = g(-8, 8), h = g(.4, 1) * up, m = g(.6, 1.4) * size;
      if (k > 0 && k < 1) D.K.top.fill(6, [C[0] + Math.cos(a) * s * t, C[1] + Math.sin(a) * s * t, Math.max(6, C[2] + h * t - fall * t * t)], b, SCRAPS[i % 3], c, 1, { a: g(0, 6) + spin * t, s: m * (1 - k * k) });
    }
  };
  /* a torn hole or a blot on the street. s: its size */
  const BLOT = shape([[-128, 6], [-84, 30], [-96, 62], [-34, 48], [6, 78, 1], [40, 46], [104, 58], [76, 22], [134, -8], [70, -20], [58, -62], [16, -40], [-30, -74, 1], [-48, -34], [-108, -40], [-80, -10]]);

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
    [[-26, 262], [-52, 238, 1], [-56, 200, 1], [-88, 176, 1], [-108, 120, 1], [-128, 46], [-92, 58], [-84, 4], [-50, 42], [-30, -4], [0, 40], [28, 2], [40, 50], [72, 26], [62, 96, 1], [58, 136], [92, 104], [104, 48], [78, 88], [42, 120], [40, 174, 1], [18, 204, 1], [6, 242, 1]]];
  const KNIFE = shape([[0, 6], [26, 11], [104, 2], [30, -7], [0, -6]]), FACE = shape([[-22, 0], [-4, 7], [-6, -5]]), FACE2 = shape([[6, 6], [24, 1], [9, -6]]);
  /* the smoke it falls into: a heavy lobe, a neck and a small one, then a hook, then scraps */
  const PUFF = [
    [[-60, -20, 1], [-70, 30, 1], [-30, 62, 1], [6, 50], [30, 78, 1], [66, 60, 1], [62, 16, 1], [84, -14, 1], [50, -44, 1], [10, -30], [-24, -48, 1]],
    [[-96, -26, 1], [-112, 44, 1], [-54, 92, 1], [2, 56], [44, 126, 1], [98, 104, 1], [80, 34, 1], [132, 6, 1], [96, -54, 1], [22, -20], [-40, -66, 1]],
    [[-104, 10, 1], [-116, 76, 1], [-62, 116, 1], [-14, 70], [40, 152, 1], [92, 150, 1], [58, 84, 1], [112, 40, 1], [98, -4, 1], [30, 34], [-50, 22, 1]],
    [[-96, 62, 1], [-104, 96, 1], [-66, 120, 1], [-34, 106], [24, 160, 1], [62, 176, 1], [36, 132, 1], [66, 104, 1], [58, 84, 1], [10, 108], [-54, 84, 1]]];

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
  const SPIRIT = shape([[58, 14], [54, 34, 1], [30, 56, 1], [-8, 58, 1], [-40, 40, 1], [-66, 44], [-104, 70], [-90, 38], [-150, 44, 1], [-226, 74], [-184, 28, 1], [-296, 6], [-190, -4, 1], [-232, -46], [-136, -22, 1], [-150, -66], [-84, -34], [-40, -38], [-10, -58, 1], [46, -84], [92, -76], [68, -66], [88, -56], [40, -56, 1], [10, -36], [22, -38, 1], [42, -30], [30, -14, 1], [30, 0], [52, 2]]);
  const SPIRITLIT = shape([[56, 16], [52, 33, 1], [28, 53, 1], [-8, 55, 1], [-40, 37, 1], [-96, 60], [-86, 32], [-150, 40, 1], [-206, 60], [-160, 22, 1], [-232, 8], [-120, 4, 1], [-60, 10, 1], [-20, 2, 1], [8, 14], [30, 10]]), SPIRITPALE = shape([[52, 22], [46, 38, 1], [22, 50, 1], [-12, 50], [16, 38, 1], [36, 30]]);
  const SOCKET = shape([[20, 34], [42, 26], [36, 10], [18, 14, 1]]), WAIL = shape([[30, 0], [50, 2], [44, -14, 1], [40, -30], [22, -36, 1], [14, -18, 1]]), ARMLIT = shape([[-8, -54, 1], [46, -80], [84, -74], [62, -68], [40, -62, 1], [4, -42]]);

  /* ---------- blood: it leaves by their back in long fingers, hangs, and is drawn back to the champion in heavy strings ---------- */
  D.palette('t blood', { DEEP: '#8f0d1c', LIT: '#e3222f', CORE: '#ffb3a6', GHOST: '#3f0710' });
  const GUSH = [[-34, -4], [-12, 26], [36, 40, 1], [94, 104], [74, 48, 1], [142, 66, 1], [244, 138], [160, 40, 1], [208, 34], [352, 46], [214, 8, 1], [262, -12], [318, -44], [196, -26, 1], [134, -18, 1], [168, -74], [238, -150], [122, -62, 1], [72, -36, 1], [58, -104], [28, -36, 1]];
  /* seed, full, and torn: the fingers run on while the middle gets thin */
  const GUSHES = [GUSH.map(([x, y, s]) => [x * .2, y * .34, s]), GUSH, GUSH.map(([x, y, s]) => s ? [x * 1.12 + 44, y * .62 - 16, s] : [x * 1.16 + 22, y * 1.1 - 26, s])];
  const GLINTS = [[[36, 22], [84, 34], [140, 54], [92, 22]], [[150, 22], [214, 26], [286, 40], [210, 14]], [[10, -8], [50, 2], [104, -2], [52, -14]]].map(p => shape(p));
  const POOL = shape([[-60, 4, 1], [-22, 46, 1], [40, 40, 1], [98, 78], [86, 34, 1], [190, 44], [128, 12, 1], [236, -14], [122, -20, 1], [150, -66], [70, -40, 1], [24, -84], [8, -42, 1], [-44, -40, 1]]), BEAD = shape([[-12, 0], [0, 7, 1], [11, 0, 1], [0, -7, 1]]);

  /* ---------- demonic: a horned head gets up behind the champion and roars, and hooked thorns break out of the street all the way to them ---------- */
  D.palette('t demon', { DEEP: '#a51616', LIT: '#ff6a1f', CORE: '#ffe9a3', GHOST: '#2c0a12' });
  D.palette('t demon black', { DEEP: '#2c0a12', LIT: '#2c0a12', CORE: '#2c0a12' });
  const DEVIL = shape([[0, 232], [22, 252], [42, 234], [76, 240, 1], [118, 262, 1], [146, 318], [150, 404], [190, 318, 1], [178, 246, 1], [126, 204, 1], [94, 198], [98, 172], [132, 156], [92, 144], [86, 104], [66, 72], [56, 18], [36, 46], [18, -8], [0, 32], [-20, -2], [-32, 42], [-58, 8], [-64, 72], [-88, 104], [-92, 146], [-126, 148], [-100, 172], [-92, 198], [-126, 210, 1], [-166, 246, 1], [-172, 290], [-150, 284], [-142, 312], [-128, 284], [-110, 280, 1], [-72, 246, 1], [-44, 234], [-22, 250]]);
  const DEVILLIT = [shape([[112, 212, 1], [160, 244, 1], [176, 312, 1], [156, 372], [164, 306, 1], [144, 254, 1]]), shape([[-120, 218, 1], [-154, 250, 1], [-160, 278], [-148, 272], [-140, 246, 1], [-104, 224]]), shape([[8, 176], [30, 214], [86, 194], [90, 176], [46, 188]]), shape([[-8, 176], [-28, 216], [-88, 194], [-92, 174], [-44, 188]]), shape([[72, 138], [88, 142], [80, 108], [62, 78], [66, 112]]), shape([[-6, 148], [8, 172], [12, 132], [2, 122], [-12, 130]])];
  const GLARE = [shape([[16, 146], [38, 172], [80, 178], [66, 152]]), shape([[-16, 146], [-36, 170], [-80, 176], [-64, 150]])];
  const MAW = [[[-56, 100], [-40, 90], [-26, 98], [-12, 88], [0, 96], [14, 86], [26, 96], [40, 90], [56, 102], [44, 82], [34, 88], [22, 78], [8, 86], [-8, 76], [-22, 86], [-36, 78], [-46, 84]], [[-64, 122], [-42, 92], [-28, 112], [-14, 84], [0, 108], [16, 80], [28, 110], [44, 88], [62, 124], [56, 52], [38, 72], [26, 34], [8, 58], [-8, 24], [-24, 56], [-40, 34], [-54, 58]]];
  const THORN = shape([[-26, 0], [-30, 56, 1], [-6, 118, 1], [56, 160], [24, 104, 1], [22, 50, 1], [34, 0]]), THORNLIT = shape([[-24, 10], [-26, 56, 1], [-4, 114, 1], [44, 150], [4, 100, 1], [-8, 50, 1]]);

  /* ---------- curses: a straw doll on a string. Every nail that goes into it goes into them ---------- */
  D.palette('t curse', { DEEP: '#5f4630', LIT: '#a98a56', CORE: '#e8d6a0', GHOST: '#2f2036' });
  const DOLL = shape([[4, 174, 1], [38, 160, 1], [46, 128, 1], [26, 104], [64, 114], [98, 132], [92, 116], [112, 112], [94, 104], [100, 90], [58, 84], [34, 72], [30, 46], [48, 8], [35, 14], [31, -8], [20, 12], [10, 2], [2, 38], [-10, 6], [-20, 16], [-32, -6], [-35, 14], [-50, 10], [-28, 48], [-32, 72], [-62, 76], [-96, 68], [-90, 84], [-110, 90], [-92, 98], [-100, 114], [-58, 104], [-26, 104], [-44, 126, 1], [-36, 160, 1]]);
  const DOLLDARK = shape([[4, 174, 1], [38, 160, 1], [46, 128, 1], [26, 104], [64, 114], [98, 132], [92, 116], [112, 112], [94, 104], [100, 90], [58, 84], [34, 72], [30, 46], [48, 8], [35, 14], [31, -8], [20, 12], [10, 2], [10, 40, 1], [16, 80], [6, 100], [24, 128, 1], [18, 160, 1]]);
  const NAIL = shape([[0, 0], [16, 5], [88, 8], [88, 19], [101, 17], [101, -17], [88, -19], [88, -8], [16, -5]]), NAILLIT = shape([[14, 1], [88, 3], [88, 19], [95, 18], [95, 2], [88, 7], [16, 5]]), HOLE = shape([[6, 146], [17, 153, 1], [28, 143, 1], [22, 130, 1], [9, 134]]), CUT = shape([[-24, 124], [-4, 121], [14, 112], [27, 118], [12, 106], [-6, 115]]), STRAW = shape([[-22, -2], [-6, 4], [24, 2], [8, -3]]);
  /* [where it goes in, from which side it comes, when] */
  const NAILS = [[-8, 74, 2.5, .3], [14, 132, .5, .46], [22, 54, -.25, .6]];

  /* ---------- insects and webs: a web is flung over the street round them, and the spider comes down on its thread ---------- */
  D.palette('t web', { DEEP: '#5b3f6b', LIT: '#c3b2de', CORE: '#fbf6ff', GHOST: '#21152b' });
  /* the spokes of the web: which way, how long */
  const SPOKES = [[.1, 168], [.86, 132], [1.42, 186], [2.2, 138], [2.75, 178], [3.5, 142], [4.05, 188], [4.85, 128], [5.55, 176]];
  /* a leg of the spider: hip, knee, foot when it hangs, and round them when it bites */
  const LEGS = [[[16, 34], [66, 98], [104, 52], [126, -26]], [[20, 22], [88, 58], [118, 0], [106, -84]], [[18, 8], [72, 14], [92, -56], [62, -132]], [[12, -2], [44, -20], [58, -76], [30, -128]]];
  const BELLY = shape([[0, 104, 1], [38, 88, 1], [46, 52, 1], [20, 22], [-20, 22], [-46, 52, 1], [-38, 88, 1]]), SKULL = shape([[-20, 26, 1], [20, 26, 1], [26, 2, 1], [14, -16], [12, -38], [3, -18], [-3, -18], [-12, -38], [-14, -16], [-26, 2, 1]]), MARK = shape([[-15, 90], [0, 80], [15, 90], [4, 66], [16, 42], [0, 50], [-16, 42], [-4, 66]]), GLOSS = shape([[-32, 80, 1], [-14, 98, 1], [-24, 76, 1], [-32, 52]]);

  return [{
    key: 'darkmagic',
    name: 'Dark magic',
    say: 'A clawed hand reaches out of the street and closes round them.',
    style: 2,
    lasts: 1.5,
    pic: .3,
    play(S) {
      S.play({ ...S.foe }, 1.5, (q, t) => {
        const C = [q.x, q.y, 4], up = pop(t - .05, .05), shut = clamp(out((t - .4) / .1, 2) + (t > .4 ? .06 * Math.sin((t - .4) * 40) * Math.exp(-(t - .4) * 9) : 0), 0, 1.1), gone = leave(t, .85, 1.3), low = -230 * (1 - up) - 40 * gone, s = .92, w = { y: low * s, s, sx: 1 - .1 * shut };
        const { DEEP, LIT, CORE, GHOST } = D.C;
        D.K.low.fill(0, C, GROUND, BLOT, DEEP, 1 - gone, { s: 1.12 * out(t / .1), a: .2 });
        D.K.low.fill(1, C, GROUND, BLOT, GHOST, 1 - gone, { s: 1 * out(t / .1), a: .2, x: 5, y: -5 });
        if (up <= 0) return;
        const F = FINGERS.map((f, i) => limb(finger(f, shut, i).map(([x, y, r]) => [x * s * w.sx, (y + low) * s, r * s * (1 - gone)]), 1 - gone * .8)), T = [[-58, 128, 15], [mix(-112, -96, shut), mix(150, 142, shut), 17], [mix(-160, -54, shut), mix(196, 160, shut), 11], [mix(-172, 6, shut), mix(262, 128, shut), 1]], thumb = limb(T.map(([x, y, r]) => [x * s, (y + low) * s, r * s * (1 - gone)]), 1 - gone * .8);
        const hand = (L, P, B, i) => { if (shut >= .5 && i < 4) D.K.top.round(L, D.spot(P, STAND, B[0][0], B[0][1]), CARD, B[0][2], i % 2 ? '#3b1b7a' : DEEP); drawLimb(D.K.top, L, P, STAND, B, i % 2 ? '#3b1b7a' : DEEP, LIT); const n = B.length; D.K.top.strip(L, P, STAND, B.slice(Math.max(0, n - 5)).map(([x, y, r], j) => [x, y, r * (j ? .9 : .2), r * (j ? .9 : .2)]), CORE); };
        D.under(() => {
          behind([q.x, q.y, 110], 260, .55 * up * (1 - gone));
          eaten('t dark', C, STAND, PALM, q.seed, gone * .9, w);
          D.K.top.fill(3, C, STAND, PALMLIT, LIT, gone > .1 ? 0 : 1, w);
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
            const H = shape(through(HOOD, [0, 1], k)), T = D.K.top;
            T.fill(2, P, STAND, H, LIT, 1, { ...w, x: -9 * flip, y: 4 });
            T.fill(3, P, STAND, H, GHOST, 1, w);
            const ex = mix(-6, -24, k), ey = mix(246, 222, k);
            for (const E of [FACE, FACE2]) T.fill(4, P, STAND, E, CORE, 1, { ...w, x: ex * w.sx, y: ey * w.sy, sy: 1, sx: flip });
          }
        });
        if (gone < 1) { const K0 = [mix(140, 102, k) * w.sx, mix(272, 60, k) * w.sy], a = flip > 0 ? mix(1.05, -2.3, k) : Math.PI - mix(1.05, -1.95, k), N = k > .1 ? near(P, 130) : P; for (const [c, m] of [[CORE, 1], [LIT, .5]]) D.K.top.fill(5, N, STAND, KNIFE, c, 1, { x: K0[0], y: K0[1], a, s: 1.15, sy: m }); }
        /* it falls apart: big lobes that change their outline, a pale one in front of a dark one */
        const T2 = t - END; if (T2 < 0) return;
        for (const [i, [x, y, s, late, a, name, c]] of [[-30, 150, 1.25, 0, .1, 't shadow', 0], [34, 82, 1.05, .05, 2.6, 't shadow', 1], [-46, 58, .8, .1, -.8, 't shadow', 0], [26, 210, .62, .03, 1.2, 't shadow', 1]].entries()) {
          const f = T2 - late; if (f <= 0) continue;
          const S1 = shape(through(PUFF, [0, .12, .5, .95], f)), wh = { x: x * (1 + f * .5), y: y + 34 * out(f / .8), a: a + f * .5 * (i % 2 ? 1 : -1), s: s * (.75 + .35 * out(f / .3)) }, age = clamp((f - .1) / .8, 0, 1);
          if (age < 1) D.K.flame.fill(near(P, 60), STAND, S1, q.seed + i, age, { heat: c ? .5 - age : -3, hot: [-60, 60], size: 190, where: wh });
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
          T.fill(1, C, STAND, shape(S0.map(([x, y], i) => [x * 1.14 - 12, mid + (y - mid) * 1.05 + (i % 3) * 3])), DEEP, 1, wide);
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
          const d = f < .3 ? mix(-10, q.far - 110, out(f / .3, 2)) : mix(q.far - 110, q.far + 260, clamp((f - .3) / .5, 0, 1) ** 1.7), age = leave(f, .55, 1), sway = Math.sin(f * 9 + i * 2);
          const C = [q.x + q.dx * d - q.dy * side * (1 - .6 * clamp(f / .5, 0, 1)), q.y + q.dy * d + q.dx * side * (1 - .6 * clamp(f / .5, 0, 1)), z + sway * 8], fast = f < .2 ? 1.35 - f * 1.7 : 1;
          const bend = ([x, y]) => { const m = clamp((20 - x) / 300, 0, 1); return [x, y + Math.sin(x * .022 + f * 15 + i) * 46 * m]; }, w = { s: s * (.4 + .6 * out(f / .12)), sx: fast, bend, a: .06 * sway }, T = D.K.top;
          if (age >= 1) continue;
          K0(C, i, s);
          eaten('t ghost', C, q.b, SPIRIT, q.seed + i, age, w); const on = age < .22;
          if (on) parts(T, 4, C, q.b, [[SPIRITLIT, LIT], [ARMLIT, LIT], [SPIRITPALE, CORE], [SOCKET, GHOST], [WAIL, GHOST]], w);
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
          D.use('t blood'); D.K.flame.fill(C, q.w, G, q.seed, age, { heat: -3, where: { ...slow, y: -7 } });
          D.K.flame.fill(C, q.w, G, q.seed, age, { heat: .62 - age * .5, hot: [40, 10], size: 330, where: slow });
          if (age < .15) for (const g of GLINTS) T.fill(6, C, q.w, g, CORE, 1, { ...slow, s: out(T0 / .08) });
        }
        const g = dice(q.seed);
        for (let i = 0; i < 12; i++) { const a = g(-.7, .7), v = g(300, 720), h = g(-40, 190), s = g(.6, 1.7), z = 105 + h * T0 - 620 * T0 * T0, d = v * (1 - Math.exp(-4 * T0)) / 4 + 60; if (z > 6) T.fill(5, D.spot([C[0], C[1], z], q.f, Math.cos(a) * d, Math.sin(a) * d), q.b, BEAD, i % 3 ? LIT : DEEP, 1, { s, sx: 1 + 1.4 * Math.exp(-T0 * 6) }); }
        /* back to the champion: a heavy head, a thread, a bead, a thread */
        for (const [i, [side, late, fat, h]] of [[78, 0, 32, 70], [-96, .09, 25, -20], [14, .18, 20, 120]].entries()) {
          const f = (t - BACK - late) / .5; if (f <= 0 || f >= 1.4) continue;
          const L = [], n = 44, head = f ** 1.4, tail = clamp(f - .4, 0, 1) ** 1.2; if (tail >= 1) continue;
          for (let j = 0; j <= n; j++) { const m = j / n, s = mix(tail, Math.min(1, head), m), bow = Math.sin(s * Math.PI), x = mix(q.far + 90 * (1 - s) ** 2, 10, s), p = [x, side * bow, 100 + h * bow + 12 * Math.sin(s * 9 + i * 2 + t * 8)], w = fat * (.2 + .34 * Math.exp(-(((m - .3) / .06) ** 2)) + .16 * Math.exp(-(((m - .55) / .04) ** 2)) + .8 * Math.exp(-(((m - .88) / .1) ** 2))) * Math.min(1, m * 9, (1 - m) * 7); L.push([p, w]); }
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
        const { DEEP, LIT, CORE, GHOST } = D.C, up = pop(t, .06), gone = leave(t, 1.05, 1.5), k = out((t - ROAR) / .07), shake = k * Math.sin(t * 70) * 5 * (1 - clamp((t - ROAR) / .5, 0, 1)), C = [q.x - q.dx * 30, q.y - q.dy * 20 + 60, 4];
        D.under(() => {
          const T = D.K.top;
          behind([C[0], C[1], 200], 330, (.4 + .5 * k) * (1 - gone));
          const w = { sy: up * (1 + .06 * k), sx: 1.02 * (1.25 - .25 * up), x: shake, y: 26 * out(t / .3) - 40 * gone, a: -.05 * (q.dx < 0 ? -1 : 1) * k };
          if (gone < 1) { D.use('t demon black'); T.fill(1, C, STAND, DEVIL, DEEP, gone > .02 ? 0 : 1, { ...w, x: w.x - 7, y: w.y + 5 }); D.K.top.fill(2, C, STAND, DEVIL, GHOST, gone > .02 ? 0 : 1, w); if (gone > .02) D.K.flame.fill(C, STAND, DEVIL, q.seed, gone * .95, { heat: -3, where: w }); D.use('t demon'); }
          if (gone < .1) {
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
          const P = [q.x + q.dx * q.far * f - q.dy * side, q.y + q.dy * q.far * f + q.dx * side + (f > .9 && f < 1.1 && side > 0 ? 18 : 0), 4], w = { sx: s * lean * (1 - .5 * g1), sy: s * u1 * (1 - g1), a: -.12 * lean }, F = f > .9 && f < 1.1 && side < 0 ? h => h() : D.under;
          D.K.low.fill(1, [P[0], P[1], 5], GROUND, BLOT, GHOST, 1 - g1, { s: s * .5, a: i });
          F(() => { D.K.top.fill(5, P, STAND, THORN, GHOST, 1, w); D.K.top.fill(5, P, STAND, THORNLIT, DEEP, 1, w); if (T1 < .3) D.K.top.fill(5, P, STAND, THORNLIT, LIT, 1, { ...w, sx: w.sx * .8, sy: w.sy * (1 - T1 * 2.4) }); });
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
        for (const [i, [x, y, from, at]] of NAILS.entries()) {
          const f = clamp((t - at + .12) / .12, 0, 1); if (f <= 0) continue;
          /* into the doll */
          const fly = 260 * (1 - f * f), [px, py] = hang([x, y]), dir = from + (f >= 1 ? a : 0), out1 = f < 1 ? 1 : 1;
          if (end < 0) for (const [S1, c] of [[NAIL, '#3b3a52'], [NAILLIT, '#a9b3d6']]) T.fill(6, C, STAND, S1, c, out1, { x: px + Math.cos(dir) * (fly - (f >= 1 ? 14 : 0)), y: py + Math.sin(dir) * (fly - (f >= 1 ? 14 : 0)), a: dir, sx: 1 + .5 * (1 - f) });
          /* and out of them: the same nail, as a shadow, bigger */
          const T1 = t - at, s = pop(T1, .035) * (1 - leave(T1, 1.25 - at, 1.6 - at)); if (T1 <= 0 || s <= 0) continue;
          for (const [S1, c] of [[NAIL, GHOST], [NAILLIT, '#8b3fc4']]) T.fill(5, near([q.x, q.y, 4], 90), STAND, S1, c, 1, { x: x * 1.1 + Math.cos(from) * 6, y: 48 + y * .55 + Math.sin(from) * 6, a: from, sx: 1.25 * s, sy: 1.25 });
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
        const { DEEP, LIT, CORE, GHOST } = D.C, C = [q.x, q.y, 5], open = pop(t, .06), gone = leave(t, 1.25, 1.65), B = D.K.low, T = D.K.top;
        /* the web: between two spokes the threads hang inward. It lets go from its edge */
        const tip = ([a, r], f) => [Math.cos(a) * r * f * open, Math.sin(a) * r * f * open], reach = 1 - gone * .95;
        if (gone < 1) {
          D.K.low.round(0, C, GROUND, 150 * open, GHOST, .28 * (1 - gone));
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
  }];
});
