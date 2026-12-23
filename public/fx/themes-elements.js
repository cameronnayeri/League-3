'use strict';
/* The library of themes, group "Elements". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   Planned, by key: fire, ice, water, electricity, wind, earth, sand, lava, crystal, plants, poison, petals. More of your own are welcome */
Themes.add('elements', D => {
  const { mix, out, clamp, dice, pop, leave, STAND, CARD, GROUND, shape, behind, through, morph, turned, under, spot, GLOW, DISC, TAU } = D;

  /* ---------- helpers of this group ---------- */
  /* one flat shape that dies from the inside: the same round holes eat it as it gets older (age 0 to 1). One color for the whole shape, so it stays a drawn piece. Later ones lie on top */
  const inks = {}, eat = (color, C, b, S0, seed, age, where) => { if (age >= 1) return; D.use(inks[color] ||= D.palette('t el ' + color, { DEEP: color, LIT: color, CORE: color })); D.K.flame.fill(C, b, S0, seed, Math.max(0, age), { where }); };
  const glow = (color, C, r, a) => { if (a > .01) D.K.air.round(0, C, CARD, r, color, a, GLOW, .2); };
  /* the same drawing with an unsteady hand: another seed for every new drawing. What stands on the street stays there */
  const boil = (P, seed, n) => { const g = dice(seed); return P.map(p => [p[0] + g(-n, n), Math.abs(p[1]) > 2 ? p[1] + g(-n, n) : p[1], p[2]]); };
  /* a flat strip along straight pieces: [x, y, half its width] */
  const run = (B, L, C, b, P, color, k = 1, more = 0) => B.strip(L, C, b, P.map(([x, y, w]) => [x, y, w * k + more, w * k + more]), color);
  const flip = q => q.dx < -.05 ? -1 : 1;
  /* where something thrown is after t seconds: [out along the street, height]. It ends on the street */
  const thrown = (t, v, up, fall = 900, z0 = 10) => [v * t, z0 + up * t - fall * t * t];

  /* ---------- fire: it runs down the street in licks and rears up into one tall tongue that curls over, beside a small one on the same foot ---------- */
  const FIRE = { BACK: '#a81f16', DEEP: '#e8401a', LIT: '#ff9430', CORE: '#ffe9a0' };
  D.palette('t fire', FIRE);
  /* the tall tongue in five poses: crouched, shooting up, curling over, thin in the neck, only its head left */
  const TONGUE = [
    [[-96, 0], [-116, 22, 1], [-96, 52, 1], [-104, 78], [-74, 66, 1], [-56, 84, 1], [-34, 96, 1], [-6, 112, 1], [22, 104, 1], [44, 118], [36, 88, 1], [30, 74, 1], [34, 62, 1], [50, 58, 1], [70, 66], [66, 46, 1], [70, 34, 1], [88, 42, 1], [118, 58], [112, 24, 1], [98, 0]],
    [[-92, 0], [-100, 40, 1], [-72, 92, 1], [-92, 156], [-60, 138, 1], [-46, 200, 1], [-52, 262, 1], [-66, 318], [-26, 312, 1], [-4, 396], [22, 330, 1], [30, 270, 1], [14, 214, 1], [28, 170, 1], [58, 178], [44, 132, 1], [44, 96, 1], [66, 88, 1], [92, 134], [104, 58, 1], [92, 0]],
    [[-92, 0], [-108, 46, 1], [-78, 100, 1], [-102, 172], [-64, 150, 1], [-66, 214, 1], [-46, 268, 1], [-40, 338], [4, 316, 1], [92, 398], [84, 318, 1], [122, 262], [48, 250, 1], [30, 176, 1], [74, 184], [48, 136, 1], [44, 96, 1], [70, 92, 1], [106, 150], [110, 60, 1], [92, 0]],
    [[-74, 0], [-84, 34, 1], [-56, 78, 1], [-70, 126], [-44, 124, 1], [-42, 196, 1], [-48, 270, 1], [-34, 356], [14, 338, 1], [120, 430], [104, 340, 1], [152, 280], [58, 262, 1], [-4, 160, 1], [22, 150], [6, 112, 1], [10, 64, 1], [36, 56, 1], [66, 92], [80, 34, 1], [70, 0]],
    [[-40, 0], [-46, 14, 1], [-32, 34, 1], [-38, 58], [-26, 74, 1], [-26, 196, 1], [-50, 292, 1], [-22, 384], [24, 356, 1], [142, 462], [112, 366, 1], [170, 318], [62, 290, 1], [-14, 150, 1], [-8, 92], [-12, 70, 1], [-4, 40, 1], [10, 30, 1], [30, 44], [38, 14, 1], [34, 0]]];
  /* the pale fire inside, at its foot and up the hollow side only */
  const HEART = [
    [[-60, 0], [-56, 26, 1], [-30, 40, 1], [-14, 66], [0, 44, 1], [18, 56], [26, 32, 1], [52, 28, 1], [74, 34], [70, 0]],
    [[-58, 0], [-50, 44, 1], [-24, 96, 1], [-10, 236], [2, 120, 1], [24, 126], [22, 74, 1], [48, 50, 1], [80, 92], [66, 0]],
    [[-60, 0], [-52, 40, 1], [-28, 104, 1], [-24, 226], [0, 128, 1], [30, 138], [24, 78, 1], [54, 56, 1], [88, 104], [68, 0]],
    [[-40, 0], [-34, 26, 1], [-20, 66, 1], [-22, 160], [-8, 82, 1], [6, 84], [2, 48, 1], [24, 34, 1], [46, 56], [42, 0]],
    [[-16, 0], [-14, 10, 1], [-10, 24, 1], [-12, 60], [-6, 30, 1], [0, 32], [0, 18, 1], [8, 12, 1], [16, 20], [14, 0]]];
  /* the foot is round, never cut off straight */
  for (const P of [...TONGUE, ...HEART]) { const w = P[P.length - 1][0]; P[P.length - 1] = [w * .9, 6, 1]; P[0] = [-w * .92, 8, 1]; P.push([w * .56, -w * .27, 1], [w * .08, -w * .38, 1], [-w * .5, -w * .25, 1]); }
  /* what glows in the folds of the big one: two calm islands */
  const FOLD = shape([[-56, 146], [-44, 172, 1], [-42, 220, 1], [-22, 262, 1], [-14, 306], [14, 262, 1], [-16, 196, 1], [-28, 160, 1]]), LICKS = [[[-20, 0], [-28, 26, 1], [-8, 58, 1], [34, 92], [14, 52, 1], [30, 34, 1], [52, 40], [34, 0]], [[-26, 0], [-34, 18, 1], [-24, 48], [-10, 34, 1], [6, 70, 1], [52, 78], [26, 48, 1], [30, 0]], [[-16, 0], [-22, 34, 1], [2, 74], [2, 40, 1], [22, 48], [20, 26, 1], [40, 24], [26, 0]]].map(p => shape(p));
  const SCRAP = [[[-20, -4], [-6, 12, 1], [16, 14], [34, 30], [24, 2, 1], [2, -10, 1]], [[-10, -16], [-14, 4, 1], [-2, 26], [2, 6, 1], [14, -4]], [[-8, -6], [0, 10], [10, 4], [4, -8]]].map(p => shape(p));

  /* ---------- ice: a row of icicles on one shelf comes down like a gate ---------- */
  const ICE = { DEEP: '#4a86d8', LIT: '#a4dafa', CORE: '#f4fdff' };
  D.palette('t ice', ICE);
  /* [where its top is, half its width, how long, its point more to the side]: each tooth has its own length and hangs on the shelf */
  const TEETH = [[-150, 22, 150, 4], [-104, 30, 236, -6], [-52, 20, 128, 6], [-6, 34, 296, 4], [46, 24, 176, -4], [92, 30, 252, 6], [140, 18, 118, -6]], GATE = 300;
  const TOOTH = TEETH.map(([, w, l, to], i) => ({ body: shape([[-w, 4], [-w * .82, -l * .22], [-w * .5, -l * .3, 1], [-w * .56, -l * .5], [-w * .24, -l * .72, 1], [to, -l], [w * .36, -l * .62, 1], [w * .5, -l * .44], [w * .74, -l * .34, 1], [w, 4]]), side: shape([[w * .1, 4], [w * .02, -l * .4], [to, -l], [w * .36, -l * .62, 1], [w * .5, -l * .44], [w * .74, -l * .34, 1], [w, 4]]), edge: shape([[-w * .7, 0], [-w * .6, -l * .2], [-w * .34, -l * (i % 2 ? .52 : .3)], [-w * .34, 0]]) }));
  const SHELF = shape([[-186, -6], [-172, 18], [-120, 30], [-92, 22], [-40, 44], [22, 36], [58, 46], [118, 24], [152, 28], [178, 4], [160, -14], [110, -8], [60, -20], [10, -10], [-60, -18], [-120, -8]]), SNOW = shape([[-172, 18], [-120, 30], [-92, 22], [-40, 44], [22, 36], [58, 46], [118, 24], [152, 28], [120, 14], [60, 26], [10, 18], [-50, 24], [-96, 10], [-130, 16]]);
  const SPLIT = shape([[-14, -10], [-6, 16], [12, 10], [8, -14]]), LONGCHIP = shape([[-6, -30], [-8, 8], [2, 26], [9, 2]]);
  /* frost on the street: a calm cracked sheet with a few long corners */
  const FROST = shape([[196, 36], [132, 58], [120, 104], [44, 96], [6, 128], [-70, 104], [-92, 72], [-172, 70], [-160, 22], [-214, -14], [-140, -36], [-128, -88], [-46, -84], [-14, -118], [66, -98], [92, -62], [164, -58], [148, -8]]), RIFT = [[[-150, -6, 1], [-86, 16, 4], [-50, -6, 2], [20, 14, 5], [70, -20, 2], [140, 4, .5]], [[-40, -4, 1], [-58, 44, 4], [-20, 92, .5]], [[24, 12, 1], [52, -48, 4], [40, -92, .5]], [[70, -18, 1], [92, 40, 3], [120, 60, .5]]];

  /* ---------- water: a tall spear out of a cup of thick petals. Three drawn things, each in one flat color (references/moving/water-splash) ---------- */
  const WATER = { DEEP: '#2c62b8', LIT: '#4f97e0', CORE: '#9adcf6', PALE: '#e2f7ff' };
  D.palette('t water', WATER);
  const SPEAR = [
    [[-26, 0], [-30, 40, 1], [-34, 62], [-22, 70], [-18, 130, 1], [-8, 190, 1], [0, 232], [8, 180, 1], [18, 124, 1], [20, 84], [30, 78], [30, 36, 1], [26, 0]],
    [[-44, 0], [-50, 70, 1], [-54, 132], [-40, 140], [-32, 230, 1], [-14, 320, 1], [2, 386], [18, 300, 1], [32, 214, 1], [34, 168], [48, 160], [52, 80, 1], [44, 0]],
    [[-54, 0], [-62, 66, 1], [-70, 138], [-50, 132], [-38, 222, 1], [-16, 300, 1], [0, 362], [22, 290, 1], [40, 206, 1], [44, 170], [64, 190], [68, 84, 1], [56, 0]],
    [[-66, 0], [-74, 50, 1], [-84, 124], [-56, 96], [-40, 170, 1], [-18, 226, 1], [-4, 286], [18, 214, 1], [40, 150, 1], [48, 118], [74, 152], [80, 60, 1], [66, 0]]];
  const CUPB = [
    [[-40, 0], [-74, 40, 1], [-88, 92], [-56, 74, 1], [-30, 46, 1], [0, 60, 1], [34, 50, 1], [62, 84, 1], [92, 86], [78, 36, 1], [44, 0]],
    [[-70, 0], [-112, 50, 1], [-136, 122], [-92, 110, 1], [-52, 62, 1], [-6, 74, 1], [40, 64, 1], [84, 120, 1], [130, 112], [120, 50, 1], [74, 0]],
    [[-94, 0], [-142, 34, 1], [-164, 84], [-118, 90, 1], [-66, 48, 1], [-10, 54, 1], [48, 48, 1], [100, 96, 1], [146, 74], [146, 26, 1], [98, 0]],
    [[-100, 0], [-150, 10, 1], [-176, 26], [-124, 30, 1], [-70, 18, 1], [-10, 20, 1], [50, 16, 1], [110, 34, 1], [158, 24], [154, 8, 1], [104, 0]]];
  const CUPF = [
    [[-42, 0], [-70, 28, 1], [-76, 62], [-24, 38, 1], [6, 14, 1], [28, -12], [-4, -18, 1]],
    [[-76, 0], [-112, 40, 1], [-116, 92], [-44, 56, 1], [12, 26, 1], [58, -14], [-8, -28, 1]],
    [[-98, 0], [-142, 26, 1], [-146, 66], [-48, 40, 1], [18, 14, 1], [54, -20], [-14, -26, 1]],
    [[-104, 0], [-146, 8, 1], [-150, 24], [-50, 14, 1], [20, 4, 1], [56, -10], [-14, -14, 1]]];
  /* it opens from the inside: one big hole, a middle one and two small ones, k from 0 to 1 */
  const pierce = k => [[-8, 168, 17, 46, 0], [22, 104, 9, 22, .15], [-36, 92, 5, 13, .3], [-20, 74, 4, 8, .45]].map(([x, y, w, h, late]) => { const v = clamp((k - late) / (1 - late), 0, 1); return v > .05 ? [[x - w * v, y - h * .2 * v, 1], [x - w * .3 * v, y + h * v], [x + w * .8 * v, y + h * .3 * v, 1], [x + w * .5 * v, y - h * v, 1]] : null; }).filter(Boolean);
  const DROP = shape([[2, 30], [-7, 4], [-9, -9, 1], [-2, -20], [8, -6, 1], [6, 8]]);

  /* ---------- electricity: one line that changes its mind on the way over. Fat at the knees, a thread between. [how far along, how high, half its width] ---------- */
  const VOLT = { DEEP: '#3c3cf0', LIT: '#6fd6ff', CORE: '#f6fdff' };
  D.palette('t electricity', VOLT);
  const BOLTS = [
    [[0, 0, 2], [.12, 46, 5], [.27, 150, 19], [.36, 138, 9], [.52, 96, 3], [.43, 58, 3], [.33, 12, 8], [.36, -14, 21], [.5, -2, 11], [.72, 34, 4], [.84, 92, 15], [.9, 84, 9], [.95, 30, 5], [1, -44, 1.5]],
    [[0, 0, 2], [.1, -20, 7], [.2, -34, 17], [.3, 20, 6], [.36, 104, 3], [.3, 142, 9], [.38, 176, 22], [.5, 158, 9], [.7, 88, 3], [.62, 30, 4], [.7, 6, 18], [.82, 20, 8], [.94, 44, 7], [1, -44, 1.5]]];
  const THREADS = [[[0, 0, 1.5], [.1, 90, 3], [.2, 96, 2], [.24, 60, 4.5], [.4, 176, 2], [.6, 150, 5], [.66, 100, 2], [.8, 120, 3], [1, -20, 1]], [[0, 0, 1.5], [.14, 60, 4], [.22, 40, 2], [.46, 60, 3], [.5, 104, 5], [.6, 120, 2], [.86, 100, 4], [.84, 60, 2], [1, -20, 1]]];
  /* where it lands: a low splash with a flat foot, one spike three times as long as the rest */
  const EARTHED = [
    [[-56, 0], [-34, 14], [-50, 40], [-20, 30], [-14, 128], [4, 40], [26, 62], [24, 18], [70, 0]],
    [[-120, 0], [-54, 16], [-92, 74], [-34, 36], [-26, 176], [6, 42], [58, 98], [40, 20], [148, 0]],
    [[-140, 0], [-70, 6], [-104, 30], [-44, 12], [-30, 70], [2, 14], [66, 38], [52, 8], [168, 0]]];

  /* ---------- crystal: a cluster of cut stones breaks out of the street, one far bigger than the rest. Each stone has a dark side, a lit side and a cut top ---------- */
  D.palette('t crystal', { DEEP: '#9c2f8f', LIT: '#f07fc0', CORE: '#fff0f4' });
  const STONE = shape([[-30, 0], [-44, 150], [-22, 214], [16, 232], [40, 168], [28, 0]]), SIDE = shape([[-4, 0], [-10, 158], [16, 232], [40, 168], [28, 0]]), TOP = shape([[-44, 150], [-22, 214], [16, 232], [-10, 158]]), CHIP = shape([[-12, -9], [-3, 15], [13, 8], [9, -12]]);
  /* [to the side, forward or back, lean, size, wider, when it comes] */
  const CLUSTER = [[-6, 22, .06, 1.2, 1.15, 0], [-74, 14, .46, .72, 1, .05], [66, 18, -.4, .86, .9, .03], [30, -14, -.16, .46, 1.2, .08], [-40, -22, .26, .36, 1.2, .11], [104, -8, -.82, .5, .8, .1]];

  /* ---------- wind: one gust. A fat tongue, then a thin neck with a heavy head, the neck tears and a hook is left (references/moving/wind-puff). Drawn 330 long, x is the way it goes ---------- */
  const WIND = { DEEP: '#7fa6a6', LIT: '#c3dedb', CORE: '#f4fffc' };
  D.palette('t wind', WIND);
  const GUST = [
    [[0, -6], [0, 6], [14, 9, 1], [26, 13, 1], [40, 16, 1], [52, 18, 1], [62, 18, 1], [72, 14], [84, 12, 1], [98, 3, 1], [86, -8, 1], [68, -14, 1], [46, -14, 1], [30, -10, 1], [14, -8, 1]],
    [[0, -10], [0, 12], [50, 15, 1], [100, 28, 1], [160, 46, 1], [210, 55, 1], [255, 58, 1], [285, 43], [335, 38, 1], [402, 8, 1], [350, -26, 1], [280, -44, 1], [190, -42, 1], [120, -24, 1], [60, -13, 1]],
    [[14, -18], [6, 16], [60, 44, 1], [120, 38, 1], [185, 16, 1], [235, 24, 1], [262, 54, 1], [240, 98], [330, 104, 1], [412, 46, 1], [392, -28, 1], [320, -54, 1], [235, -18, 1], [140, -4, 1], [80, -6, 1]],
    [[90, -28], [66, 0], [110, 36, 1], [160, 30, 1], [220, 6, 1], [300, 4, 1], [350, 44, 1], [312, 122], [410, 112, 1], [464, 34, 1], [432, -44, 1], [350, -64, 1], [255, -22, 1], [180, 10, 1], [130, 12, 1]]];
  const HOOK = [
    [[262, -18], [310, 2, 1], [352, 46, 1], [312, 122], [410, 112, 1], [464, 34, 1], [432, -44, 1], [350, -64, 1]],
    [[300, -40], [356, -20, 1], [404, 36, 1], [366, 132], [440, 110, 1], [486, 30, 1], [456, -48, 1], [390, -72, 1]]];
  const CURL = [
    [[70, -24], [58, 2], [104, 38, 1], [150, 34, 1], [214, 0], [172, 10, 1], [128, 8, 1], [104, -8, 1]],
    [[120, -14], [104, 18], [144, 52, 1], [186, 42, 1], [222, 4], [186, 22, 1], [152, 22, 1], [138, 6, 1]]];

  /* ---------- earth and stone: the street is pushed up in cut columns with flat tops, like basalt, each another height. Real blocks standing straight up, so they are right from every side ---------- */
  const EARTH = { CORE: '#ecdcb9', LIT: '#c29d6e', DEEP: '#8f6847', DARK: '#573b2d' };
  D.palette('t earth', EARTH);
  /* a column from above, no two are cut the same. Going round against the clock */
  const CUTS = [[[-34, -12], [-10, -36], [28, -26], [38, 8], [12, 34], [-28, 24]], [[-36, 2], [-22, -30], [20, -34], [36, -6], [22, 30], [-14, 34]], [[-32, -22], [8, -36], [36, -14], [30, 24], [-6, 36], [-36, 14]]].map(P => ({ P, top: shape(P), pale: shape(P.map(([x, y]) => [x * .74 - 4, y * .7 + 5])) }));
  const SQUARE = shape([[0, 0], [0, 1], [1, 1], [1, 0]]);
  /* one column: x, y on the street, s how wide, h how high it stands now, all how high it is when it is all the way out */
  function column(L, x, y, cut, s, h, all) {
    const T = D.K.top, { P, top, pale } = CUTS[cut % 3];
    for (let i = 0; i < P.length; i++) { const p = P[i], o = P[(i + 1) % P.length], u = [(o[0] - p[0]) * s, (o[1] - p[1]) * s, 0], C = [x + p[0] * s, y + p[1] * s, 4]; if (u[0] <= 0) continue;
      const long = Math.hypot(u[0], u[1]), wall = { u: u.map(q => q / long), v: [0, 0, 1] }, turn = u[1] / u[0], c = turn < -.35 ? EARTH.LIT : turn < .5 ? EARTH.DEEP : EARTH.DARK;
      T.fill(L, C, wall, SQUARE, c, 1, { sx: long, sy: h });
      /* a step broken out of it, a little lower on every side. It rides up with the stone */
      const at = h - all * (.24 + .13 * ((i * 2 + cut) % 4)); if (at > 6) T.fill(L, [C[0], C[1], C[2] + at], wall, SQUARE, c === EARTH.DARK ? EARTH.DEEP : c === EARTH.DEEP ? EARTH.DARK : EARTH.CORE, 1, { sx: long, sy: Math.min(9, all * .07) }); }
    T.fill(L, [x, y, 4 + h], GROUND, top, EARTH.LIT, 1, { s }); T.fill(L, [x, y, 4 + h], GROUND, pale, EARTH.CORE, 1, { s }); }
  /* round somebody: [x, y, how high, how wide, when]. The near ones stay low, so people are seen */
  const RING = [[-6, 82, 262, 1.14, 0], [-78, 52, 150, 1, .03], [70, 58, 196, 1.02, .015], [-122, -6, 84, .84, .07], [120, 2, 108, .9, .06], [-62, -66, 40, .78, .1], [16, -92, 26, .9, .12], [84, -62, 54, .72, .09]];
  const ROCK = [shape([[-14, -10], [-16, 6], [-2, 15], [13, 8], [15, -8], [2, -13]]), shape([[-12, -12], [-15, 4], [4, 13], [16, 2], [8, -12]])], ROCKLIT = [shape([[-16, 6], [-2, 15], [13, 8], [0, 2]]), shape([[-15, 4], [4, 13], [16, 2], [2, 1]])];

  /* ---------- sand: a dune with a sharp crest rolls over and the wind takes it off grain by grain ---------- */
  const SAND = { CORE: '#fbe7b4', LIT: '#e8bf78', DEEP: '#bf8544', DARK: '#8f5a2c' };
  D.palette('t sand', SAND);
  const DUNE = [
    [[-150, 0], [-110, 12, 1], [-60, 30, 1], [-10, 48, 1], [26, 56], [54, 40, 1], [96, 16, 1], [140, 0], [70, -20, 1], [-30, -26, 1], [-110, -16, 1]],
    [[-250, 0], [-180, 20, 1], [-104, 62, 1], [-30, 124, 1], [34, 158], [66, 112, 1], [130, 44, 1], [218, 0], [104, -36, 1], [-40, -44, 1], [-180, -26, 1]],
    [[-262, 0], [-190, 14, 1], [-110, 44, 1], [-20, 92, 1], [70, 134], [96, 92, 1], [150, 36, 1], [226, 0], [104, -34, 1], [-40, -42, 1], [-186, -24, 1]],
    [[-270, 0], [-200, 4, 1], [-120, 14, 1], [-20, 26, 1], [90, 36], [120, 24, 1], [170, 8, 1], [226, 0], [104, -24, 1], [-40, -30, 1], [-190, -16, 1]]];
  /* its shadow side, with the crest running down in a slow S */
  const LEE = [
    [[26, 56], [54, 40, 1], [96, 16, 1], [140, 0], [70, -20, 1], [20, -25, 1], [34, 2, 1], [8, 22, 1], [30, 40, 1]],
    [[34, 158], [66, 112, 1], [130, 44, 1], [218, 0], [104, -36, 1], [24, -43, 1], [62, 6, 1], [8, 62, 1], [44, 112, 1]],
    [[70, 134], [96, 92, 1], [150, 36, 1], [226, 0], [104, -34, 1], [34, -41, 1], [80, 4, 1], [34, 50, 1], [78, 92, 1]],
    [[90, 36], [120, 24, 1], [170, 8, 1], [226, 0], [104, -24, 1], [50, -28, 1], [96, 0, 1], [70, 14, 1], [100, 24, 1]]];

  /* the flag of sand the wind pulls off the crest */
  const FLAG = shape([[0, 0], [40, 26, 1], [92, 30, 1], [130, 20, 1], [172, 38, 1], [226, 40, 1], [290, 62], [246, 26, 1], [204, 14], [236, 6], [170, 4, 1], [120, -8, 1], [76, -2, 1], [36, -10, 1]]);

  /* ---------- lava: a blister swells out of the crust, bursts into three torn arms, and sags back down ---------- */
  const LAVA = { DARK: '#4a1c1a', DEEP: '#ea4a12', LIT: '#ff9c22', CORE: '#ffe88c' };
  D.palette('t lava', LAVA);
  const ROPES = [[-78, 0], [-74, 50, 1], [-98, 104, 1], [-156, 128, 1], [-248, 84], [-206, 142, 1], [-238, 196], [-158, 188, 1], [-92, 146, 1], [-48, 120, 1], [-40, 190, 1], [-98, 252], [-46, 256, 1], [-34, 356], [8, 274, 1], [62, 290], [30, 204, 1], [26, 112, 1], [68, 92, 1], [118, 128, 1], [152, 196], [158, 136, 1], [222, 104], [150, 84, 1], [90, 48, 1], [80, 0]], ROUNDS = ROPES.length - 1;
  const round = (w, h, lop) => ROPES.map((p, i) => { const a = Math.PI * (1 - i / ROUNDS); return [Math.cos(a) * w, i % ROUNDS ? Math.sin(a) * h * (1 + lop * Math.cos(a)) : 0, 1]; });
  const LAVAS = [round(64, 10, 0), round(100, 62, .1), round(122, 152, -.16), ROPES, ROPES.map(([x, y, c]) => [x * 1.16, y * (y > 200 ? 1.06 : .8), c]), ROPES.map(([x, y, c]) => [x * 1.24, y * .3, c])];
  const GLOB = shape([[2, 38], [-10, 8], [-19, -9, 1], [-8, -25], [12, -21, 1], [16, -3]]), POOL = shape([[166, 14], [112, 60, 1], [96, 104], [30, 92, 1], [-40, 136], [-92, 84, 1], [-182, 44], [-134, -30, 1], [-128, -84], [-56, -84, 1], [-14, -132], [58, -96, 1], [128, -82], [118, -30, 1]]);
  const PLATES = Array.from({ length: 8 }, (_, i) => { const g = dice(i + 3), a0 = i / 8 * TAU + .07, a1 = a0 + TAU / 8 - g(.12, .26), m = (a0 + a1) / 2, r0 = g(48, 66), r1 = g(104, 138), P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]; return { m, S: shape([P(a0, r0), P(a0 + .04, r1 * .9), P(m, r1), P(a1, r1 * g(.8, .95)), P(a1 - .06, r0 * 1.1)]) }; });
  const CRUST = [shape([[-40, -8], [-34, 26], [4, 34], [22, 10], [0, -16]]), shape([[-22, -14], [-28, 8], [2, 22], [30, 8], [22, -16]]), shape([[-26, -20], [-22, 14], [16, 18], [30, -8], [6, -24]])];

  /* a smooth line through these spots [x, y, half its width], cut into small steps, for run() and tube() */
  const flow = (P, m = 6) => { const L = [], at = (i, j) => P[clamp(i, 0, P.length - 1)][j]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < m + (i === P.length - 2); k++) { const u = k / m; L.push([0, 1, 2].map(j => { const a = at(i - 1, j), b = at(i, j), c = at(i + 1, j), d = at(i + 2, j); return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3); })); } return L; };
  /* the same line as one shape, so it can be eaten. side: from -1 to 1, which part of its width */
  const tube = (L, from = -1, to = 1) => { const A = [], B = []; L.forEach(([x, y, w], i) => { const p = L[Math.max(0, i - 1)], n = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, nx = -(n[1] - p[1]) / l, ny = (n[0] - p[0]) / l; A.push([x + nx * w * to, y + ny * w * to]); B.unshift([x + nx * w * from, y + ny * w * from]); }); return shape([...A, ...B]); };

  /* ---------- plants and vines: a vine creeps over the street, winds round somebody and opens its leaves ---------- */
  const PLANT = { DARK: '#1f4d2c', DEEP: '#33803a', LIT: '#84bf3f', CORE: '#e3f0a0', DEAD: '#7b6a35' };
  D.palette('t plants', PLANT);
  const LEAF = shape([[0, 0], [18, 20, 1], [30, 54, 1], [22, 82, 1], [6, 118], [-8, 84, 1], [-24, 60, 1], [-14, 22, 1]]), LEAFLIT = shape([[0, 0], [18, 20, 1], [30, 54, 1], [22, 82, 1], [6, 118], [8, 60, 1]]), RIB = shape([[-1, 6], [4, 40], [6, 96], [10, 44], [3, 8]]), THORN = shape([[-7, 0], [2, 24], [8, 0]]);
  /* on the coil: [how far up from 0 to 1, how big, to which side it leans] */
  const LEAVES = [[.16, .7, 1], [.3, .95, -1], [.45, 1.25, 1], [.58, .8, -1], [.72, 1.15, -1], [.84, .85, 1], [.97, .75, -1]];

  /* ---------- poison and toxic: the fumes over a puddle get up as a cobra, spread its hood and strike ---------- */
  const POISON = { DARK: '#164a2b', DEEP: '#2f8a35', LIT: '#9bd52f', CORE: '#f0ffb0' };
  D.palette('t poison', POISON);
  /* its middle line in four poses: coiled, reared up with its hood wide, pulled back, striking */
  const COBRA = [
    [[74, -6, 5], [20, -24, 16], [-60, -18, 24], [-92, 8, 24], [-50, 22, 24], [10, 16, 24], [36, 30, 24], [8, 46, 24], [-26, 52, 20], [-6, 62, 14]],
    [[96, -10, 5], [20, -28, 18], [-76, -20, 28], [-128, 16, 30], [-112, 66, 28], [-72, 108, 26], [-72, 160, 36], [-96, 218, 72], [-92, 280, 58], [-60, 312, 20]],
    [[100, -10, 5], [20, -28, 18], [-76, -20, 28], [-134, 14, 30], [-144, 68, 28], [-118, 120, 26], [-126, 176, 40], [-154, 230, 82], [-142, 294, 64], [-104, 326, 20]],
    [[96, -10, 5], [16, -28, 18], [-80, -20, 28], [-140, 14, 30], [-168, 74, 29], [-168, 140, 28], [-138, 196, 36], [-88, 214, 62], [-42, 184, 44], [-20, 150, 18]]];
  const JAW = shape([[-22, -8], [-26, 16, 1], [4, 32, 1], [38, 24, 1], [74, 2], [64, -4], [57, -34], [47, -4], [20, -2, 1]]), CHIN = shape([[-22, 6], [14, 0, 1], [52, -4], [38, -16, 1], [4, -20, 1], [-24, -10, 1]]), BROW = shape([[8, 18], [30, 15], [24, 7]]), MARK = shape([[0, 34], [-20, 10], [-9, -30], [0, -8], [10, -30], [22, 8]]);

  /* ---------- petals: loose petals stream over, close round somebody as a bud, and open into a blossom that the wind takes ---------- */
  const PETAL = { DEEP: '#c4486e', LIT: '#ee9fb4', CORE: '#fdeeea', GOLD: '#e9b44c' };
  D.palette('t petals', PETAL);
  /* a cherry petal with a notch in its end, its folded half, and the dark vein at its foot */
  const BLADE = shape([[0, 0], [-30, 34, 1], [-46, 86, 1], [-34, 122, 1], [-12, 138], [2, 112], [20, 134], [40, 112, 1], [44, 78, 1], [26, 30, 1]]), FOLDED = shape([[0, 0], [-30, 34, 1], [-46, 86, 1], [-34, 122, 1], [-12, 138], [-6, 92, 1], [-10, 44, 1]]), VEIN = shape([[0, 0], [-8, 30], [0, 66], [3, 34], [12, 50], [8, 18]]);

  return [{
    key: 'fire',
    name: 'Fire',
    say: 'Fire runs down the street, rears up into one tall tongue that curls over, and tears off into scraps.',
    style: 2,
    lasts: 1.5,
    pic: .48,
    play(S) {
      /* the run up: licks one after the other, all leaning the way it goes */
      S.play({ ...S.me }, .75, (q, t) => {
        const f = flip(q), n = 6;
        for (let i = 0; i < n; i++) {
          const g = dice(q.seed + i), at = t - i * .03, k = at / g(.2, .34), d = 60 + (q.far - 90) * i / (n - 1), C = [q.x + q.dx * d + g(-12, 12), q.y + q.dy * d + g(-12, 12), 4], s = g(.7, 1.15) * pop(at, .03), L = LICKS[(i + Math.floor(at * 14)) % 3];
          if (at <= 0 || k >= 1) continue;
          eat(FIRE.DEEP, C, STAND, L, q.seed + i, leave(k, .3, 1), { sx: f * s, sy: s });
          eat(FIRE.LIT, C, STAND, L, q.seed + i, leave(k, .2, .9), { x: 3 * f, sx: f * s * .62, sy: s * .55 });
        }
      }, { color: 't fire', under: true });
      S.play({ ...S.foe, area: 130 }, 1.3, (q, t) => {
        const f = flip(q), TM = [0, .1, .24, .62, .95], n = D.held(t, 14), hold = n / 14 + .04, die = leave(t, .56, 1.02), C = [q.x, q.y, 4], w = { sx: f, sy: 1 }, g = dice(q.seed);
        glow(FIRE.DEEP, [q.x, q.y, 120], 300, .62 * (1 - clamp(t / 1, 0, 1)));
        /* a dark red one behind, leaning the other way, always a little late */
        eat(FIRE.BACK, C, STAND, shape(boil(through(TONGUE, TM, hold - .07), q.seed + n + 40, 5)), q.seed + 7, leave(t, .4, .86), { x: -34 * f, sx: -f * .74, sy: .74 });
        eat(FIRE.DEEP, C, STAND, shape(boil(through(TONGUE, TM, hold), q.seed + n, 5)), q.seed, die, w);
        if (t > .12 && t < .7) eat(FIRE.LIT, C, STAND, FOLD, q.seed + n, leave(t, .4, .7), { ...w, y: 6 * Math.sin(n) });
        eat(FIRE.LIT, C, STAND, shape(boil(through(TONGUE, TM, hold - .04), q.seed + n + 20, 4)), q.seed + 3, leave(t, .46, .9), { x: 4 * f, sx: f * .74, sy: .56 });
        eat(FIRE.CORE, C, STAND, shape(boil(through(HEART, TM, hold), q.seed + n + 60, 4)), q.seed + 5, leave(t, .42, .86), { sx: f * .92, sy: .8 });
        /* what tears off keeps climbing, each piece at its own pace */
        for (let i = 0; i < 9; i++) { const at = t - g(.12, .75), k = at / g(.3, .55), x = g(-90, 110), z = g(70, 300); if (at > 0 && k < 1) D.K.top.fill(3, [q.x + f * (x + 60 * at), q.y, 0], CARD, SCRAP[i % 3], i % 3 ? FIRE.LIT : FIRE.DEEP, 1, { y: z + 190 * at, a: f * g(-.4, .9), sx: f * (1 - k * k) * g(.7, 1.3), sy: (1 - k * k) * g(.7, 1.2) }); }
        D.light(q.x, q.y, 90, 330, .8 * (1 - t));
      }, { color: 't fire', under: true, wait: .17 });
    }
  }, {
    key: 'ice',
    name: 'Ice',
    say: 'A row of icicles drops like a gate, stands frozen in the street, and breaks apart.',
    style: 2,
    lasts: 1.7,
    pic: .5,
    play(S) {
      S.play({ ...S.foe, area: 200 }, 1.7, (q, t) => {
        const T = D.K.top, g = dice(q.seed), fall = clamp((t - .1) / .13, 0, 1), hit = t - .23, lift = 260 * (1 - fall ** 2.2), shake = hit > 0 && hit < .16 ? 5 * Math.sin(hit * 120) * (1 - hit / .16) : 0, grow = pop(t, .04);
        const crack = t > .78;
        /* the frost runs out from where it hit, and melts at its ends */
        if (hit > 0) { const w = out(hit / .16), m = leave(t, 1.15, 1.65); D.K.low.fill(1, [q.x, q.y, 4], GROUND, FROST, ICE.DEEP, .5 * (1 - m), { s: w }); D.K.low.fill(2, [q.x, q.y, 4], GROUND, FROST, ICE.LIT, .7 * (1 - m), { x: -8, y: 9, s: w * .84 }); if (m < .1) for (const P of RIFT) D.K.low.strip(3, [q.x, q.y, 4], GROUND, P.map(([x, y, v]) => [x * w, y * w, v, v * .6]), ICE.CORE); }
        glow(ICE.DEEP, [q.x, q.y, 130], 280, .45 * (1 - clamp((t - .7) / .6, 0, 1)));
        for (const [i, [x, w, l]] of TEETH.entries()) {
          /* the gate stands on its longest tooth. After the crack every tooth is alone, leans its own way and goes */
          const alone = crack ? t - .78 - g(0, .16) : 0, gone = alone > .24 + g(0, .14), H = GATE - 6 + lift, lean = alone > 0 ? g(-.26, .26) * out(alone / .12) : 0, sink = alone > 0 ? Math.min(H - l, 1500 * alone * alone) : 0, C = [q.x + x * 1.05 + shake, q.y + 30, 0];
          const at = { y: (H - sink) * .92, a: lean, s: 1, sx: grow, sy: grow };
          if (!gone) { T.fill(1, C, CARD, TOOTH[i].body, ICE.LIT, 1, at); T.fill(2, C, CARD, TOOTH[i].side, ICE.DEEP, 1, at); T.fill(3, C, CARD, TOOTH[i].edge, ICE.CORE, 1, at); }
          else for (let j = 0; j < 5; j++) { const f = alone - .24, k = f / g(.3, .5), [d, z] = thrown(f, g(-130, 130), g(40, 220), 900, l * (j + .4) / 5); if (k < 1 && k > 0) T.fill(5, [C[0] + d, C[1], Math.max(5, z)], CARD, j % 2 ? SPLIT : LONGCHIP, [ICE.LIT, ICE.CORE, ICE.DEEP][j % 3], 1, { a: g(-7, 7) * f, s: g(.6, 1.3) * (1 - k * k) }); }
        }
        /* the shelf snaps in the middle and both halves drop */
        if (t < 1.08) { const k = clamp((t - .78) / .3, 0, 1), y = (GATE - 6 + lift) * .92; if (k <= 0) { const at = { y, sx: grow, sy: grow }; T.fill(4, [q.x + shake, q.y + 30, 0], CARD, SHELF, ICE.LIT, 1, at); T.fill(5, [q.x + shake, q.y + 30, 0], CARD, SNOW, ICE.CORE, 1, at); }
          else for (const s of [-1, 1]) for (const [L, S0, c] of [[4, SHELF, ICE.LIT], [5, SNOW, ICE.CORE]]) T.fill(L, [q.x + s * 86, q.y + 30, 0], CARD, S0, c, 1, { y: y - 250 * k * k, a: -s * .5 * k, sx: .46 * s * (1 - k ** 5), sy: 1 - k ** 5 }); }
        /* chips where the points went in */
        if (hit > 0 && hit < .5) for (let i = 0; i < 12; i++) { const v = g(-280, 280), [d, z] = thrown(hit, v, g(120, 380), 1000), k = hit / .5; if (z > 0) T.fill(6, [q.x + g(-120, 120) + d, q.y + g(-20, 40), z], CARD, SPLIT, i % 3 ? ICE.CORE : ICE.LIT, 1, { a: g(-9, 9) * hit, s: g(.4, 1) * (1 - k * k) }); }
      }, { color: 't ice', under: true });
    }
  }, {
    key: 'water',
    name: 'Water',
    say: 'A tall spear of water shoots out of a cup of petals, opens into holes, and falls back as drops.',
    style: 2,
    lasts: 1.35,
    pic: .3,
    play(S) {
      S.play({ ...S.foe, area: 170 }, 1.35, (q, t) => {
        const f = flip(q), n = D.held(t, 20), T1 = n / 20, TM = [0, .12, .44, .8], C = [q.x, q.y, 4], w = { sx: f * mix(.3, 1, clamp(t / .06, 0, 1)), sy: mix(.12, 1, clamp(t / .08, 0, 1)) }, g = dice(q.seed);
        /* rings on the street: broken, thick on the near side, further out they are thinner */
        for (let i = 0; i < 3; i++) { const k = (t - .04 - i * .13) / .7, r = 60 + 130 * out(k, 2) - i * 12; if (k <= 0 || k >= 1) continue; const g2 = dice(q.seed + i); for (let j = 0; j < 3; j++) { const a0 = j / 3 * TAU + g2(-.3, .5), a1 = a0 + g2(1.1, 1.8) * (1 - .6 * k); D.K.low.strip(2, C, GROUND, Array.from({ length: 19 }, (_, m) => { const a = mix(a0, a1, m / 18), v = 9 * (1 - k) * Math.sin(Math.PI * m / 18) * (1.2 - Math.sin(a)) * .8; return [Math.cos(a) * r, Math.sin(a) * r, v, v]; }), i % 2 ? WATER.LIT : WATER.PALE); } }
        under(() => {
          eat(WATER.LIT, C, STAND, shape(boil(through(CUPB, TM, T1), q.seed + (n >> 1), 3)), q.seed + 2, leave(t, .5, .98), { ...w, s: 1.12 });
          eat(WATER.CORE, C, STAND, shape(boil(through(SPEAR, TM, T1), q.seed + (n >> 1) + 9, 3), pierce(clamp((T1 - .24) / .22, 0, 1))), q.seed + 4, leave(t, .5, .92), w);
        });
        /* the near petal, dark, in front of the feet */
        eat(WATER.DEEP, C, STAND, shape(boil(through(CUPF, TM, T1), q.seed + (n >> 1), 2)), q.seed + 6, leave(t, .46, .9), { ...w, s: 1.12 });
        /* drops, thrown up with the spear and falling back beside it */
        for (let i = 0; i < 11; i++) { const at = t - g(.05, .16) - (i > 6 ? .45 : 0), v = g(90, 330) * (i % 2 ? 1 : -1), up = g(320, 700) * (i > 6 ? .3 : 1), z0 = i > 6 ? g(90, 260) : 30, [d, z] = thrown(at, v, up, 900, z0); if (at < 0 || z < 4) continue; const a = Math.atan2(up - 1800 * at, v) - Math.PI / 2; D.K.top.fill(3, [q.x + g(-24, 24) + d, q.y - 6, z], CARD, DROP, i % 3 ? WATER.CORE : WATER.LIT, 1, { a, s: g(.55, 1.15), sy: 1.25 }); }
      }, { color: 't water' });
    }
  }, {
    key: 'electricity',
    name: 'Electricity',
    say: 'A bolt that changes its mind on the way: fat at its knees, a thread in between, and it lands with a flat splash.',
    style: 2,
    lasts: 1,
    pic: .16,
    play(S) {
      S.move('q', .1);
      S.play({ ...S.me, z: 95 }, .62, (q, t) => {
        /* two drawings, held. Then it is eaten from the hand on, and only its knees hang in the air for a moment */
        const n = t < .07 ? 0 : 1, B = BOLTS[n], H = THREADS[n], k = leave(t, .2, .5), C = q.C, K = D.K.top, far = q.far, up = 1 + .1 * Math.sin(t * 50), at = P => P.map(([f, y, w]) => [f * far, y * up, w]);
        const seen = P => { const L = at(P), len = clamp(t / .045, 0, 1); return L.slice(0, Math.max(2, Math.ceil(L.length * len))); };
        const main = seen(B), thin = seen(H);
        for (const [x, y, w] of main) if (w > 14) glow(VOLT.DEEP, spot(C, q.b, x, y), 150, .75 * (1 - k));
        const cut = (P, less) => { const L = []; let p = []; for (const [x, y, w] of P) { const v = w - less * 24; if (v > .4) p.push([x, y, v]); else { if (p.length > 1) L.push(p); p = []; } } if (p.length > 1) L.push(p); return L; };
        for (const P of cut(thin, k * .3)) { run(K, 1, C, q.b, P, VOLT.DEEP, 1, 1.6); run(K, 2, C, q.b, P, VOLT.LIT); }
        for (const P of cut(main, k)) { run(K, 3, C, q.b, P.map(([x, y, w]) => [x + 3, y - 4, w]), VOLT.DEEP, 1.12, 1.5); run(K, 4, C, q.b, P, VOLT.LIT, 1.04, .6); run(K, 5, C, q.b, P, VOLT.CORE, .78); }
        if (t < .14) D.light(q.x + q.dx * far * .5, q.y + q.dy * far * .5, 90, 420, 1);
      }, { color: 't electricity', wait: .08 });
      S.play({ ...S.foe, area: 150 }, .85, (q, t) => {
        const n = D.held(t, 16), g = dice(q.seed + n), P = shape(boil(through(EARTHED, [0, .06, .3], n / 16), q.seed + n, 5)), die = leave(t, .16, .4), C = [q.x, q.y, 4], f = flip(q);
        glow(VOLT.DEEP, [q.x, q.y, 50], 210, .7 * (1 - clamp(t / .45, 0, 1)));
        eat(VOLT.DEEP, C, STAND, P, q.seed, die, { x: 10 * f, sx: f * 1.08, sy: 1.1 });
        eat(VOLT.CORE, C, STAND, P, q.seed + 1, die, { sx: f * .86, sy: .82 });
        /* it earths itself: short crooked ends run off along the street, another drawing every time */
        if (t < .62) for (let i = 0; i < 4; i++) { const a = g(0, TAU), L = [[0, 0, 1]]; let r = g(24, 50), b = a; for (let j = 0; j < 4; j++) { b += g(-.7, .7); r += g(16, 34); L.push([Math.cos(b) * r, Math.sin(b) * r, [5, 2, 6, .5][j] * (1 - t / .7)]); } L.shift(); run(D.K.low, 3, C, GROUND, L, VOLT.LIT); }
        /* and once more over the body, small */
        if (t > .1 && t < .7 && n % 3 !== 2) { const y = g(30, 150), s = g(-1, 1) > 0 ? 1 : -1; run(D.K.top, 5, [q.x, q.y - 4, 0], CARD, [[-34 * s, y, 1], [-10 * s, y + 22, 4], [-16 * s, y + 4, 1.4], [14 * s, y - 14, 5], [36 * s, y + 6, .8]], VOLT.CORE); }
      }, { color: 't electricity', wait: .13 });
    }
  }, {
    key: 'wind',
    name: 'Wind',
    say: 'One gust: a fat tongue of air grows a thin neck and a heavy head, tears, and leaves a hook behind.',
    style: 2,
    lasts: 1,
    pic: .24,
    play(S) {
      S.move('q', .08);
      S.at(.18, () => S.shove(110, .3));
      S.play({ ...S.me, z: 80 }, .95, (q, t) => {
        const n = D.held(t, 24), T1 = n / 24, TM = [0, .08, .2, .34], w = q.far / 330, C = spot(q.C, q.b, 34, 0), at = { sx: w }, thin = p => [p[0] - 6, p[1] * .8 + 9];
        if (T1 < .34) {
          const P = shape(boil(through(GUST, TM, T1), q.seed + n, 2));
          eat(WIND.DEEP, C, q.b, P, q.seed, 0, at);
          eat(WIND.LIT, C, q.b, P, q.seed, 0, { ...at, bend: thin });
          if (T1 > .1) eat(WIND.CORE, C, q.b, P, q.seed, 0, { ...at, bend: p => [p[0] * .5 + 214, p[1] * .4 + 26], s: 1 });
        } else {
          /* torn in two: the hook flies on, the rest curls up where it is */
          const f = T1 - .34, H = shape(boil(morph(HOOK[0], HOOK[1], out(f / .3)), q.seed + n, 2)), R = shape(boil(morph(CURL[0], CURL[1], out(f / .3)), q.seed + n, 2));
          eat(WIND.DEEP, C, q.b, R, q.seed + 1, leave(f, 0, .3), at);
          eat(WIND.LIT, C, q.b, R, q.seed + 1, .1 + leave(f, 0, .24), { ...at, y: 5 });
          eat(WIND.DEEP, C, q.b, H, q.seed + 2, leave(f, .08, .5), at);
          eat(WIND.CORE, C, q.b, H, q.seed + 2, .1 + leave(f, .06, .42), { ...at, bend: p => [p[0] * .86 + 56, p[1] * .8 + 6] });
        }
        /* scraps torn off its back, and the air that was pulled along beside it */
        const g = dice(q.seed + 3);
        for (let i = 0; i < 8; i++) { const from = g(.03, .34), a = t - from, k = a / g(.22, .4), x = g(20, 260) + 260 * out(a / .5), y = g(-1, 1) > 0 ? g(50, 90) : g(-70, -46); if (a > 0 && k < 1) D.K.top.fill(2, C, q.b, SCRAP[i % 3], i % 2 ? WIND.LIT : WIND.CORE, 1, { x: x * w, y: y + 14 * Math.sin(a * 9 + i), a: -.5 + g(-.3, .3), sx: (1 - k) * g(1, 1.9), sy: (1 - k) * .8 }); }
      }, { color: 't wind', wait: .06, under: true });
    }
  }, {
    key: 'earth',
    name: 'Earth and stone',
    say: 'Cut columns of stone run down the street as a wave, stand up high round somebody, and sink back.',
    style: 2,
    lasts: 1.6,
    pic: .6,
    play(S) {
      S.move('e', .1);
      S.play({ ...S.me, area: 150 }, 1.6, (q, t) => {
        const g = dice(q.seed), list = [], add = (x, y, h, s, at, down, i) => { const k = pop(at, .035) * (1 - leave(down, 0, .2)); if (at > 0) list.push({ x, y, h: h * k, all: h, s, at, down, i }); };
        /* the wave on the way there: each comes up as the one before goes down */
        for (let i = 0; i < 4; i++) { const d = 74 + i * (q.far - 190) / 3, side = (i % 2 ? 1 : -1) * 20, at = t - i * .05; add(q.x + q.dx * d - q.dy * side, q.y + q.dy * d + q.dx * side, 44 + i * 26, .56 + i * .1, at, at - .24, i); }
        RING.forEach(([x, y, h, s, late], i) => add(q.x + q.dx * q.far + x * (q.dx < -.05 ? -1 : 1), q.y + q.dy * q.far + y, h, s, t - .22 - late, t - .98 - i * .035, i + 4));
        list.sort((A, B) => B.y - A.y);
        for (const { x, y, s, down } of list) D.K.low.fill(1, [x, y, 4], GROUND, CUTS[1].top, EARTH.DARK, .8 * (1 - clamp((down - .2) / .3, 0, 1)), { s: s * 1.24 });
        for (const { x, y, h, all, s, i } of list) if (h > 1) column(2, x, y, i, s, h, all);
        /* what breaks off as they come up, and once more as they go */
        for (let i = 0; i < 30; i++) { const S0 = list.find(e => e.i === i % 12), a = !S0 ? -1 : i < 22 ? S0.at : S0.down, v = g(-170, 170), up = g(180, 460), sz = g(.35, .95), y0 = g(-60, 30), spin = g(-6, 6), z = 14 + up * a - 900 * a * a; if (a <= 0 || z < 3) continue; const at = [S0.x + v * (.15 + a), S0.y + y0, z], w = { a: spin * a, s: sz }; D.K.top.fill(4, at, CARD, ROCK[i % 2], i % 3 ? EARTH.DEEP : EARTH.DARK, 1, w); D.K.top.fill(5, at, CARD, ROCKLIT[i % 2], EARTH.CORE, 1, w); }
      }, { color: 't earth', under: true, wait: .08 });
    }
  }, {
    key: 'sand',
    name: 'Sand',
    say: 'A dune with a sharp crest rolls over somebody, stands, and the wind carries it off.',
    style: 2,
    lasts: 1.9,
    pic: .62,
    play(S) {
      S.play({ ...S.me, area: 200 }, 1.9, (q, t) => {
        const f = flip(q), n = D.held(t, 24), T1 = n / 24, TM = [0, .42, .95, 1.55], k = out(T1 / .5, 2.4), d = mix(70, q.far, k), C = [q.x + q.dx * d, q.y + q.dy * d - 26, 4], die = leave(t, 1.2, 1.85), g = dice(q.seed), w = { sx: f, sy: 1 };
        /* the wake it leaves on the street */
        for (let i = 0; i < 5; i++) { const r = mix(60, d - 90, (i + .5) / 5), v = 1 - clamp((t - .5 - i * .06) / .5, 0, 1); if (r < d - 60 && v > 0) D.K.low.strip(1, [q.x + q.dx * r, q.y + q.dy * r, 4], q.f, [-2, -1, 0, 1, 2].map(j => [-j * j * 7, j * g(22, 30), (2.2 - Math.abs(j)) * 4.4 * v, (2.2 - Math.abs(j)) * 3 * v]), i % 2 ? SAND.LIT : SAND.DEEP); }
        const dune = (at, seed, W, back) => { eat(back ? SAND.DEEP : SAND.LIT, at, STAND, shape(through(DUNE, TM, T1)), seed, die, W); eat(back ? SAND.DARK : SAND.DEEP, at, STAND, shape(through(LEE, TM, T1)), seed, die, W); };
        under(() => dune([C[0] - f * 70, C[1] + 64, 4], q.seed + 1, { sx: f * .8, sy: .86 * pop(t - .06, .08) }, true));
        dune(C, q.seed, { ...w, sy: pop(t, .07) }, false);
        /* a few ripples on the lit side */
        const rise = pop(t, .07) * mix(1, .3, clamp((t - .5) / 1, 0, 1)) * (1 - die);
        if (rise > .1) for (const [i, [x, y, l]] of [[-160, 0, 70], [-96, 30, 60], [-100, -20, 96], [-30, 62, 44], [-26, 10, 62]].entries()) D.K.top.strip(3, C, STAND, Array.from({ length: 11 }, (_, j) => { const u = j / 10, v = 4 * Math.sin(Math.PI * u) ** .8 * rise; return [f * (x + (u - .5) * l), (y + (u - .5) * l * .34 + 5 * Math.sin(u * 6 + i)) * rise, v, v * .5]; }), i % 2 ? SAND.CORE : SAND.DEEP);
        /* what the wind takes off the crest: broad flags of sand, longer the more of the dune is gone */
        const crest = through([[[26, 56]], [[34, 158]], [[70, 134]], [[90, 36]]], TM, T1)[0], blow = clamp(t / .3, 0, 1) * (1 - clamp((t - 1.45) / .4, 0, 1));
        for (const [i, c] of [SAND.LIT, SAND.CORE].entries()) { const L = blow * (i ? .62 : 1) * mix(.75, 1.35, clamp((t - .7) / .7, 0, 1)), wave = x => 13 * Math.sin(x * .024 - t * 12 + i) * clamp(x / 110, 0, 1); if (blow > .02) eat(c, C, CARD, FLAG, q.seed + 5 + i, .2 + .5 * (1 - blow), { x: f * (crest[0] - 22), y: crest[1] - 6 - i * 8, sx: f * L, sy: .5 + .5 * blow, bend: p => [p[0], p[1] + wave(p[0])] }); }
        for (let i = 0; i < 16; i++) { const a = (t * g(1, 1.7) + g(0, 1)) % 1, s = 5.5 * (1 - a) * blow * g(.6, 1.2); if (s > .5) D.K.top.fill(3, C, CARD, SPLIT, i % 3 ? SAND.CORE : SAND.DEEP, 1, { x: f * (crest[0] + a * 260 * g(.7, 1.1)), y: crest[1] + g(-40, 24) + 50 * a - 60 * a * a, a: g(0, 6), s: s / 12 }); }
      }, { color: 't sand' });
    }
  }, {
    key: 'lava',
    name: 'Lava',
    say: 'A blister swells out of the glowing crust, bursts into three torn arms of lava, and sags back down.',
    style: 2,
    lasts: 1.8,
    pic: .56,
    play(S) {
      S.play({ ...S.foe, area: 170 }, 1.8, (q, t) => {
        const f = flip(q), g = dice(q.seed), n = D.held(t, 18), T1 = n / 18, TM = [0, .2, .4, .5, .78, 1.05], C = [q.x, q.y, 4], burst = t - .42, cool = leave(t, 1.1, 1.75), w = { sx: f }, B = D.K.low;
        glow(LAVA.DEEP, [q.x, q.y, 70], 300, .55 * clamp(t / .3, 0, 1) * (1 - clamp((t - .9) / .7, 0, 1)));
        /* the crust: plates of it drift apart on what glows below, and close again as it cools */
        const open = out(t / .3) * (1 - cool);
        B.fill(1, C, GROUND, POOL, LAVA.DEEP, 1 - clamp((t - 1.5) / .3, 0, 1), { s: 1.12 * out(t / .16) });
        B.fill(2, C, GROUND, POOL, LAVA.LIT, open * .99, { s: .74 * out(t / .2), a: .5 });
        for (const { m, S: P } of PLATES) B.fill(3, C, GROUND, P, LAVA.DARK, 1 - clamp((t - 1.5) / .3, 0, 1), { x: Math.cos(m) * (16 * open - 6), y: Math.sin(m) * (16 * open - 6), a: .1 * open * Math.sin(m * 5), s: out(t / .16) * (1.04 - .1 * open) });
        const P = boil(through(LAVAS, TM, T1), q.seed + n, burst > 0 ? 4 : 2), sag = leave(t, .82, 1.25), S0 = shape(P);
        if (t > .05) {
          eat(LAVA.DEEP, C, STAND, S0, q.seed, sag, w);
          eat(LAVA.LIT, C, STAND, S0, q.seed, .14 + sag, { sx: f, bend: p => [p[0] * .8 + 15, p[1] * .84 - 2] });
          eat(LAVA.CORE, C, STAND, shape(boil(LAVAS[1], q.seed + n, 3)), q.seed + 1, leave(t, .6, 1.1), { x: 6 * f, sx: f * .6, sy: 1.3 * pop(t - .1, .08) });
        }
        /* plates that were lying on the blister ride up with it and are thrown off */
        for (const [i, [x, h]] of [[-46, .72], [30, .86], [62, .4]].entries()) { const y = h * (burst < 0 ? through([[[0, 6]], [[0, 60]], [[0, 150]]], TM, t)[0][1] : 150), v = [-190, 60, 210][i]; const [d, z] = burst > 0 ? thrown(burst, v, 330 + 80 * i, 900, y) : [0, y]; if (z > 0 && t > .06) D.K.top.fill(3, [q.x + f * (x * clamp(t / .4, .5, 1) + d), q.y, 0], CARD, CRUST[i], LAVA.DARK, 1, { y: z, a: burst > 0 ? burst * [6, -4, -7][i] : [.5, -.1, -.6][i], s: 1.05 }); }
        /* what lets go of the heads: heavy globs, each lands as a flat glowing patch */
        if (burst > .06) for (let i = 0; i < 9; i++) { const a = burst - g(.04, .2), v = g(120, 320) * (i % 2 ? 1 : -1), up = g(120, 380), y0 = g(-50, 60), sz = g(.5, 1.15), T0 = (up + Math.sqrt(up * up + 4 * 900 * 170)) / 1800, [d, z] = thrown(a, v, up, 900, 170); if (a <= 0) continue;
          if (a < T0) { const lean = Math.atan2(up - 1800 * a, v) - Math.PI / 2; D.K.top.fill(4, [q.x + d, q.y + y0 * a, Math.max(6, z)], CARD, GLOB, i % 3 ? LAVA.DEEP : LAVA.LIT, 1, { a: lean, s: sz }); }
          else { const k = clamp((a - T0) / .5, 0, 1); if (k < 1) { const at = [q.x + v * T0, q.y + y0 * T0, 4]; B.fill(4, at, GROUND, POOL, i % 2 ? LAVA.DEEP : LAVA.LIT, 1, { s: .24 * sz * (1 - k), a: i }); B.fill(5, at, GROUND, CRUST[i % 3], LAVA.DARK, 1, { x: 12, y: 6, s: .7 * sz * out(k * 3) * (1 - k ** 3), a: i }); } } }
        D.light(q.x, q.y, 80, 330, .7 * clamp(t / .3, 0, 1) * (1 - cool));
      }, { color: 't lava', under: true });
    }
  }, {
    key: 'plants',
    name: 'Plants and vines',
    say: 'A thorny vine creeps over the street, winds round somebody, opens its leaves and withers.',
    style: 2,
    lasts: 2,
    pic: .85,
    play(S) {
      /* over the street: a crooked runner that grows from its foot to its tip */
      S.play({ ...S.me }, 1.9, (q, t) => {
        const g = dice(q.seed), len = q.far - 80, grow = clamp(t / .24, 0, 1), dead = leave(t, 1.3, 1.85), B = D.K.low, color = dead > 0 ? PLANT.DEAD : PLANT.DEEP;
        for (const [j, side] of [1, -1].entries()) { const P = Array.from({ length: 21 }, (_, i) => { const f = i / 20; return [50 + len * f, side * (12 + 30 * Math.sin(f * 7 + j * 2 + q.seed)) * (1 - f * .4), 0]; }).filter((_, i) => i / 20 <= grow + .01); if (P.length < 2) continue;
          P.forEach((p, i) => { p[2] = (j ? 6 : 10) * (.45 + .55 * i / 20) * Math.min(1, (P.length - i) / 5) * (1 - dead); });
          run(B, 2, [q.x, q.y, 4], q.f, P, color); run(B, 3, [q.x, q.y, 4], q.f, P.map(([x, y, w]) => [x, y + w * .35, w * .4]), dead > 0 ? PLANT.DEAD : PLANT.LIT);
          for (let i = 0; i < 4; i++) { const at = 3 + i * 4 + j, s = pop(t - at / 20 * .24 - .03, .05) * (1 - dead) * g(.3, .52), p = P[at]; if (!p || s <= 0) continue; const w = { x: p[0], y: p[1], a: (i % 2 ? .5 : -2.6) + g(-.4, .4), s }; B.fill(4, [q.x, q.y, 4], q.f, LEAF, PLANT.DEEP, 1, w); B.fill(5, [q.x, q.y, 4], q.f, LEAFLIT, PLANT.LIT, 1, w); } }
      }, { color: 't plants' });
      /* round somebody: it winds up from the feet, then pulls tight */
      S.play({ ...S.foe, area: 110 }, 1.75, (q, t) => {
        const grow = out(t / .4, 1.8), tight = pop(t - .5, .05), dead = clamp((t - 1.05) / .25, 0, 1), end = leave(t, 1.12, 1.6), g = dice(q.seed), C = [q.x, q.y, 4], H = 280, UPY = D.UP[1], UPZ = D.UP[2];
        const at = (f, k = 0) => { const a = q.seed + (f * 1.7 + k) * TAU, R = (mix(104, 58, f) + (f > .9 ? (f - .9) * 260 : 0)) * (1 - .2 * tight), z = f * H; return { a, x: Math.cos(a) * R, y: Math.sin(a) * R * UPY + z * UPZ, back: Math.sin(a) > .1 }; };
        const top = grow * (1 - end);
        const vine = (k, W, to) => { const n = 48, pts = Array.from({ length: n + 1 }, (_, i) => i / n * to).map(f => ({ ...at(f, k), w: W * mix(1, .4, f) * Math.min(1, (to - f) * 9 + .02) }));
          for (let i = 0; i < n;) { let j = i; while (j < n && pts[j + 1].back === pts[i].back) j++; const P = pts.slice(Math.max(0, i - 1), j + 2).map(p => [p.x, p.y, p.w]), body = dead > .5 ? PLANT.DEAD : PLANT.DEEP, draw = () => { run(D.K.top, 2, C, STAND, P, pts[i].back && dead < .5 ? PLANT.DARK : body); if (!pts[i].back && dead < .5) run(D.K.top, 3, C, STAND, P.map(([x, y, w]) => [x - 1, y + w * .45, w * .5]), PLANT.LIT); }; if (pts[i].back) under(draw); else draw(); i = j + 1; } };
        vine(0, 19, top);
        for (let i = 0; i < 9; i++) { const f = .06 + i * .1; if (f > top - .05) continue; const p = at(f), draw = () => D.K.top.fill(1, C, STAND, THORN, PLANT.CORE, 1, { x: p.x, y: p.y + 8, a: (i % 2 ? .7 : -.7), s: .8 * (1 - f * .4) * (1 - end) }); if (p.back) under(draw); else draw(); }
        for (const [i, [f, size, side]] of LEAVES.entries()) {
          const p = at(f), open = pop(t - f * .4 - .1, .06), off = dead > 0 ? Math.max(0, t - 1.08 - i * .035) : 0, k = off / .5; if (f > grow || open <= 0 || k >= 1) continue;
          /* the leaves point away from the body, and let go one by one as it withers */
          const out1 = Math.cos(p.a), a = -out1 * 1.15 - side * .35 + .07 * Math.sin(t * 9 + i), w = { x: p.x + out1 * 6 + 46 * off * side + 20 * Math.sin(off * 9), y: p.y - 150 * off * off - 60 * off, a: a + off * 3 * side, sx: size * open * (out1 < 0 ? -1 : 1) * (off ? Math.cos(off * 8) : 1), sy: size * open * (1 - k * k) }, draw = () => { D.K.top.fill(4, C, STAND, LEAF, off ? PLANT.DEAD : PLANT.DEEP, 1, w); D.K.top.fill(5, C, STAND, LEAFLIT, off ? '#a8923f' : PLANT.LIT, 1, w); D.K.top.fill(6, C, STAND, RIB, off ? PLANT.DEAD : PLANT.CORE, 1, w); };
          if (p.back) under(draw); else draw(); }
      }, { color: 't plants', wait: .22 });
    }
  }, {
    key: 'poison',
    name: 'Poison and toxic',
    say: 'The fumes over a toxic puddle get up as a cobra, spread its hood, and strike.',
    style: 2,
    lasts: 1.8,
    pic: .5,
    play(S) {
      S.play({ ...S.foe, area: 150 }, 1.8, (q, t) => {
        const f = flip(q), g = dice(q.seed), n = D.held(t, 24), T1 = n / 24, C = [q.x, q.y + 8, 4], TM = [0, .3, .6, .68], die = leave(t, .92, 1.5), up = 70 * leave(t, .92, 1.6), sway = T1 < .55 ? 9 * Math.sin(T1 * 13) : 0;
        /* the puddle: calm, dark on one side */
        const wet = out(t / .16) * (1 - leave(t, 1.25, 1.8));
        D.K.low.fill(1, [q.x, q.y, 4], GROUND, POOL, POISON.DARK, .92, { s: wet, sy: .92 }); D.K.low.fill(2, [q.x, q.y, 4], GROUND, POOL, POISON.DEEP, .95, { x: 10 * f, y: 10, s: .82 * wet, sy: .9 }); D.K.low.fill(3, [q.x, q.y, 4], GROUND, POOL, POISON.LIT, 1, { x: 36 * f, y: 30, s: .34 * wet, a: 2, sy: .8 });
        glow(POISON.DEEP, [q.x, q.y, 120], 270, .4 * clamp(t / .3, 0, 1) * (1 - die));
        /* the snake, drawn from its middle line: the dark back, the body, the pale belly */
        const P = flow(through(COBRA, TM, T1).map(([x, y, w], i) => [x + sway * i / 9 + g(-2, 2), y + up * i / 9, w * (T1 < .06 ? T1 / .06 : 1)])), w = { sx: f };
        const e = P[P.length - 1], p = P[P.length - 5], open = T1 < .3 ? .15 : T1 < .6 ? .45 : T1 < .78 ? .95 : .3, dir = Math.atan2(e[1] - p[1], e[0] - p[0]), look = T1 < .3 ? .2 : T1 < .6 ? mix(.2, -.12, (T1 - .3) / .3) : mix(-.12, -.8, clamp((T1 - .6) / .08, 0, 1));
        eat(POISON.DARK, C, STAND, tube(P), q.seed, die, { sx: f, x: -7 * f, y: -4 });
        eat(POISON.DEEP, C, STAND, tube(P), q.seed, die, w);
        eat(POISON.LIT, C, STAND, tube(P, -.86, -.1), q.seed + 1, die, w);
        /* bars over the belly, wider on the hood */
        if (die < .25) for (let i = 8; i < 50; i += 5) { const [x, y, v] = P[i], [x2, y2] = P[i + 1], l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l, ny = (x2 - x) / l; D.K.flame && run(D.K.top, 1, C, STAND, [[x - nx * v * .8, y - ny * v * .8, 1], [x - nx * v * .4, y - ny * v * .4 + 2, 3.4], [x - nx * v * .12, y - ny * v * .12, .6]].map(([a, b, c]) => [a * f, b, c]), POISON.DEEP); }
        /* the mark on its hood */
        const hood = P[Math.round(P.length * .78)]; if (T1 > .2 && die < .6) eat(POISON.CORE, C, STAND, MARK, q.seed + 2, die * 1.3, { x: (hood[0] + 14) * f, y: hood[1], a: (dir - 1.2) * .5 * f, sx: f * hood[2] / 66, sy: 1 });
        const H = { x: e[0] * f, y: e[1], sx: f * 1.35, sy: 1.35 };
        if (t > .1) { eat(POISON.DEEP, C, STAND, CHIN, q.seed + 3, die, { ...H, a: (look - open) * f }); eat(POISON.LIT, C, STAND, JAW, q.seed + 4, die, { ...H, a: (look + open * .3) * f }); if (die < .3) D.K.top.fill(2, C, STAND, BROW, POISON.DARK, 1, { ...H, a: (look + open * .3) * f }); }
        /* the bite: venom goes on the way the head went, and torn fumes rise from all of it at the end */
        const bite = t - .68; if (bite > 0) for (let i = 0; i < 10; i++) { const v = g(60, 330), k = bite / g(.25, .5), [d, z] = thrown(bite, v, g(-60, 200), 800, 120); if (k < 1 && z > 0) D.K.top.fill(3, [q.x + f * (30 + d), q.y, z], CARD, DROP, i % 3 ? POISON.LIT : POISON.CORE, 1, { a: -f * (1.2 + bite * 2), s: g(.6, 1.2) * (1 - k * k) }); }
        for (let i = 0; i < 12; i++) { const from = i < 5 ? g(0, .7) : g(.95, 1.25), a = t - from, k = a / g(.4, .6), x = g(-110, 70), y = i < 5 ? 0 : g(60, 270); if (a > 0 && k < 1) D.K.top.fill(2, C, STAND, SCRAP[i % 3], i % 2 ? POISON.DEEP : POISON.LIT, 1, { x: f * (x + 24 * Math.sin(a * 6 + i)), y: y + 120 * a, a: 1.2 + a, s: g(.7, 1.3) * Math.sin(Math.PI * Math.min(1, k + .15)) }); }
      }, { color: 't poison', under: true });
    }
  }, {
    key: 'petals',
    name: 'Petals',
    say: 'Loose petals stream over, close round somebody as a bud, open into a blossom, and blow away.',
    style: 2,
    lasts: 2,
    pic: .72,
    play(S) {
      S.move('w', .1);
      const loose = (C, b, c, x, y, a, s, turn) => { const w = { x, y, a, sx: s * Math.cos(turn), sy: s }; D.K.top.fill(5, C, b, BLADE, Math.cos(turn) < 0 ? PETAL.DEEP : c ? PETAL.LIT : PETAL.CORE, 1, w); D.K.top.fill(6, C, b, FOLDED, c ? PETAL.DEEP : PETAL.LIT, 1, w); };
      S.play({ ...S.me, z: 90 }, .7, (q, t) => {
        const g = dice(q.seed);
        for (let i = 0; i < 16; i++) { const a = t - g(0, .2), k = a / g(.3, .42), lane = g(-1, 1); if (a <= 0 || k >= 1) continue; const x = 40 + (q.far - 60) * k ** 1.3, y = lane * 62 * Math.sin(Math.PI * Math.min(1, k + .1)) + 26 * Math.sin(k * 6 + 1); loose(q.C, q.b, i % 3, x, y, -1.4 + g(-.5, .5) + a * g(-5, 5), g(.2, .34), a * g(5, 11) + i); }
      }, { color: 't petals' });
      S.play({ ...S.foe, area: 160 }, 1.7, (q, t) => {
        const f = flip(q), g = dice(q.seed), C0 = [q.x, q.y, 5];
        /* how far each petal stands up: closed as a bud, then it falls open and lies flat */
        const bloom = t - .3, list = [];
        for (let i = 0; i < 10; i++) { const inner = i > 4, a = q.seed + (i + (inner ? .5 : 0)) / 5 * TAU + g(-.09, .09), late = (inner ? .05 : 0) + g(0, .05), come = pop(t - (i % 5) * .025, .05), o = clamp(pop(bloom - late, .07), 0, 1.15), go = t - 1 - g(0, .22), size = (inner ? .82 : 1.22) * g(.92, 1.08);
          if (come <= 0) continue; list.push({ a, inner, lift: mix(1.28, inner ? .62 : .12, o), size: size * come * mix(.95, 1, o), go, narrow: mix(.72, 1.02, o), i }); }
        list.sort((A, B) => (A.inner - B.inner) || Math.sin(B.a) - Math.sin(A.a));
        for (const { a, inner, lift, size, go, narrow, i } of list) {
          if (go > 0) continue;
          const c = Math.cos(a), s = Math.sin(a), b = { u: [-s, c, 0], v: [c * Math.cos(lift), s * Math.cos(lift), Math.sin(lift)] }, w = { sx: size * narrow, sy: size, y: 8 };
          const draw = () => { const T = D.K.top, L = inner ? 3 : 0; T.fill(L, C0, b, BLADE, inner ? PETAL.CORE : PETAL.LIT, 1, w); T.fill(L + 1, C0, b, FOLDED, inner ? PETAL.LIT : '#df7f9b', 1, w); T.fill(L + 2, C0, b, VEIN, PETAL.DEEP, 1, w); };
          /* the near petals of the bud stand in front of the legs only */
          if (s > -.2 || lift < .9) under(draw); else draw(); }
        /* the threads in the middle */
        if (bloom > .05 && t < 1.15) under(() => { for (let i = 0; i < 9; i++) { const a = g(0, TAU), l = g(34, 62) * pop(bloom - .05, .06), x = Math.cos(a) * l, y = Math.sin(a) * l * .6 + 34 * pop(bloom - .05, .06); run(D.K.top, 6, C0, STAND, [[x * .2, y * .2, 1.6], [x, y, 1.6]], PETAL.DEEP); D.K.top.fill(7, C0, STAND, SPLIT, PETAL.GOLD, 1, { x, y, a: i, s: .5 }); } });
        /* the wind takes them: every petal of the blossom lifts off where it lay, tumbling the way of the cast */
        for (const { a, size, go, i } of list) { const k = go / g(.42, .56); if (go <= 0 || k >= 1) continue; const r = 90 * size, x = Math.cos(a) * r, y = Math.sin(a) * r * D.UP[1] + 10; loose(C0, STAND, i % 2, x + f * (120 * go + 520 * go * go), y + 190 * go + 26 * Math.sin(go * 9 + i), a - Math.PI / 2 + go * g(-4, 4), size * mix(.95, .3, k) * (1 - k ** 4), go * g(5, 9)); }
        for (let i = 0; i < 10; i++) { const at = t - (i < 5 ? .3 + g(0, .1) : g(1, 1.2)), k = at / g(.45, .65), v = g(-1, 1); if (at > 0 && k < 1) loose(C0, STAND, i % 3, v * 150 * out(at / .4) + f * 260 * at * at, g(40, 90) + 130 * out(at / .5) - 60 * at, g(0, 6) + at * 4, g(.14, .26) * (1 - k ** 3), at * g(5, 10)); }
      }, { color: 't petals', wait: .28 });
    }
  }, {
    key: 'crystal',
    name: 'Crystal',
    say: 'A cluster of cut stones breaks out of the street, stands, and cracks into chips.',
    style: 2,
    lasts: 1.5,
    pic: .3,
    play(S) {
      S.play({ ...S.foe, area: 150 }, 1.5, (q, t) => {
        const g = dice(q.seed), T = D.K.top;
        behind([q.x, q.y, 70], 220, .6 * (1 - clamp(t / .9, 0, 1)));
        for (const [i, [x, y, lean, s, w, late]] of CLUSTER.entries()) {
          const up = pop(t - late, .05), gone = leave(t, .8 + i * .05, 1.02 + i * .05), C = [q.x + x, q.y + y, 4];
          if (up <= 0) continue;
          /* it does not fade: it sinks a little and falls apart into chips */
          if (gone < 1) for (const [S0, c, L] of [[STONE, D.C.LIT, 1], [SIDE, D.C.DEEP, 2], [TOP, D.C.CORE, 3]]) T.fill(L + (y < 0 ? 3 : 0), C, STAND, S0, c, 1, { a: lean, sx: s * w * (1 - gone) ** .5, sy: s * up * (1 - .35 * gone) });
          for (let j = 0; j < 4 && gone > 0; j++) {
            const f = t - .85 - i * .05, k = f / g(.35, .55), h = 200 * s * (j + .6) / 4;
            if (k < 1) T.fill(6, [q.x + x + g(-150, 150) * f - Math.sin(lean) * h, q.y + y, Math.max(6, h + 160 * f - 900 * f * f)], CARD, CHIP, j % 3 ? D.C.LIT : D.C.CORE, 1, { a: g(-9, 9) * f, s: g(.7, 1.5) * (1 - k * k) });
          }
        }
        if (t < .45) D.K.street.put(4, [q.x, q.y, 5], GROUND, mix(60, 150, out(t / .2)), mix(60, 150, out(t / .2)), q.seed, t / .45);
      }, { color: 't crystal', under: true });
    }
  }];
});
