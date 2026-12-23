'use strict';
/* The library of themes, group "Weapons and machines". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   Every theme is a thing you can name, drawn point by point: a hooked cut, an axe head, a windmill star, a barbed spear ... The shapes stand above the theme that uses them */
Themes.add('arms', D => {
  const { mix, out, clamp, dice, pop, leave, STAND, CARD, GROUND, TAU, shape, through, turned, spot, behind } = D;

  /* ---------- small helpers for this file ---------- */
  /* one flat piece. Pieces are painted in the order they are drawn, so the next one lies on top */
  const put = (C, b, S, color, where = null, alpha = 1) => D.K.top.fill(3, C, b, S, color, alpha, where);
  /* the same, lying on the street under everybody */
  const floor = (C, b, S, color, where = null, alpha = 1) => D.K.low.fill(3, C, b, S, color, alpha, where);
  /* a band along any line: at(s) gives [x, y], L and R how wide it is on each side of it, s0 to s1 the part that is drawn */
  const band = (at, L, R, s0 = 0, s1 = 1, n = 40) => {
    const left = [], right = [];
    for (let i = 0; i <= n; i++) {
      const s = mix(s0, s1, i / n), [x, y] = at(s), [x0, y0] = at(s - .004), [x1, y1] = at(s + .004), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, a = L(s, i / n), b = R(s, i / n);
      left.push([x + nx * a, y + ny * a]);
      right.push([x - nx * b, y - ny * b]);
    }
    return shape([...left, ...right.reverse()]);
  };
  /* torn steps along an edge: 0 to 1, each step another height, all leaning the same way */
  const steps = (s, n, seed) => { const x = s * n, i = Math.floor(x); return (.35 + .65 * Math.abs(Math.sin(i * 12.9898 + seed) * 43758.545 % 1)) * (x - i); };
  /* pieces thrown off. each(g, i) says { a, v, up, life, s, S, c }: the way, how fast, how fast upward, for how long, how big, its shape and its color */
  const thrown = (C, t, n, seed, each) => {
    const g = dice(seed);
    for (let i = 0; i < n; i++) {
      const { a, v, up = 0, life = .5, s = 1, S, c, spin = g(-9, 9), z = C[2], drop = 850 } = each(g, i), k = t / life;
      if (k <= 0 || k >= 1) continue;
      put([C[0] + Math.cos(a) * v * t, C[1] + Math.sin(a) * v * t, Math.max(6, z + up * t - drop * t * t)], CARD, S, c, { a: a + spin * t, s: s * (1 - k ** 3) });
    }
  };
  /* the end of a drawing: round holes open in it and grow until they have swallowed it, while it keeps its size. age: 0 whole, 1 gone. All layers of one thing get the same q, size and place, so they are eaten by the same holes */
  const NAMES = new Set(), eaten = (C, b, S, color, q, age, where = null, size = S.size) => {
    if (age <= 0) return put(C, b, S, color, where);
    if (age >= 1) return;
    const now = Object.keys(D.PALETTE)[D.NTH], name = 't flat ' + color;
    if (!NAMES.has(name)) { D.palette(name, { DEEP: color, LIT: color, CORE: color }); NAMES.add(name); }
    D.use(name);
    D.K.flame.fill(C, b, S, q.seed, .16 + .84 * age, { where, size });
    D.use(now);
  };
  const CHIP = shape([[-12, -8], [-4, 13], [11, 9], [14, -5], [2, -12]]), SPLINT = shape([[-26, -2], [-6, 6], [30, 1], [-2, -5]]), STONE = shape([[-15, -9], [-13, 7], [-2, 13], [12, 8], [16, -6], [4, -13]]);
  const way = q => Math.atan2(q.dy, q.dx);

  /* ---------- sword: the sweeping slash of the style test, in cold steel: a short cut, one back, and then the big one. Small, medium, big ---------- */
  D.palette('t sword', { DEEP: '#1f6fae', LIT: '#62cdf0', CORE: '#f3fdff', GHOST: '#1c3650' });
  const blade = t => mix(1.75, -1.4, 1 - (1 - clamp(t / .13, 0, 1)) ** 2) - .2 * out((t - .11) / .4, 2);
  /* when, how far it reaches, and which way it goes: 1 clockwise, -1 back */
  const CUTS = [[.06, 118, 1, .3], [.2, 168, -1, .4], [.4, 246, 1, .66]];

  /* ---------- axe: the head of a bearded axe drops onto its edge, and the street splits open before it ---------- */
  D.palette('t axe', { DEEP: '#7a3b2e', LIT: '#d9a441', CORE: '#fff0c9', GHOST: '#3a1f22' });
  /* the haft stands along y, the edge is to the left */
  const AXE = shape([[14, 40], [16, -38], [-22, -44], [-66, -66, 1], [-104, -118], [-134, -60, 1], [-142, 6, 1], [-120, 78], [-84, 42, 1], [-26, 36]]), BIT = shape([[-104, -118], [-134, -60, 1], [-142, 6, 1], [-120, 78], [-112, 8, 1], [-108, -54, 1]]), CHEEK = shape([[14, 40], [15, 4], [-60, 2, 1], [-112, 8], [-120, 78], [-84, 42, 1], [-26, 36]]), SPIKE = shape([[14, 22], [58, 8], [15, -20]]), HAFT = shape([[-9, -66], [-10, 120, 1], [-15, 246], [6, 254], [9, 120, 1], [9, -66]]);
  const SPLIT = shape([[-70, 0], [-24, 19], [10, 13], [38, 34], [92, 24], [120, 37], [176, 15], [214, 20], [300, -2], [232, -9], [190, -21], [140, -13], [104, -31], [60, -19], [22, -30], [-18, -12]]);
  /* slabs along the split: [forward, to the side, length, how high they tip] */
  const LIPS = [[-20, 40, 62, 26], [46, 58, 84, 46], [130, 50, 66, 30], [196, 36, 52, 20], [6, -42, 70, 34], [84, -54, 76, 40], [160, -38, 70, 24]];

  /* ---------- thrown: a windmill star with four hooked blades and a hole in the middle. It flies out level, grinds, and comes back ---------- */
  D.palette('t thrown', { DEEP: '#4d5b78', LIT: '#aebdd2', CORE: '#ffffff', GHOST: '#2b3148' });
  const four = P => [0, 1, 2, 3].flatMap(i => P.map(([x, y, s]) => { const a = -i * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); return [x * c - y * n, x * n + y * c, s]; }));
  const RING = r => Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * r, Math.sin(i / 12 * TAU) * r, 1]);
  const STAR = shape(four([[-24, 24], [-34, 74, 1], [-10, 136], [16, 92, 1], [30, 44]])), EDGES = [0, 1, 2, 3].map(i => shape(four([[-10, 136], [16, 92, 1], [30, 44], [12, 72, 1]]).slice(i * 4, i * 4 + 4))), FACES = [0, 1, 2, 3].map(i => shape(four([[0, 30], [-22, 74, 1], [-10, 136], [16, 92, 1], [30, 44]]).slice(i * 5, i * 5 + 5))), COLLAR = shape([[0, 25], [12, 9], [25, 0], [9, -12], [0, -25], [-12, -9], [-25, 0], [-9, 12]]);
  const NICK = shape([[-64, 0], [-8, 10], [70, 3], [4, -7]]);

  /* ---------- spear: a barbed spear, whole, with a red tassel torn back by the thrust ---------- */
  D.palette('t spear', { DEEP: '#a3262b', LIT: '#f0653a', CORE: '#fff1d2', GHOST: '#4a1a26' });
  const HEAD = shape([[190, 0], [104, 23], [54, 30, 1], [30, 14], [-4, 46], [6, 12], [-26, 9], [-26, -9], [6, -12], [-4, -46], [30, -14], [54, -30, 1], [104, -23]]), HEADLIT = shape([[190, 0], [104, 23], [54, 30, 1], [30, 14], [24, 0]]), FULLER = shape([[132, 0], [58, 6], [40, 0], [58, -5]]);
  const TASSEL = [[[0, 6], [-34, 40, 1], [-92, 52, 1], [-148, 88], [-100, 34, 1], [-40, 10, 1]], [[0, 4], [-60, 22, 1], [-122, 18, 1], [-206, 34], [-128, 2, 1], [-50, -2, 1]], [[0, -4], [-44, -26, 1], [-90, -32, 1], [-168, -70], [-84, -14, 1], [-40, 0, 1]]].map(P => shape(P));
  const TORN = shape([[0, 0], [-60, 34], [-52, 20], [-150, 44], [-128, 26], [-250, 22], [-190, 8], [-330, 0], [-200, -10], [-236, -22], [-120, -20], [-146, -40], [-50, -18], [-58, -30]]);

  /* ---------- arrows: a volley that stays standing in the street, every arrow with its feathers ---------- */
  D.palette('t arrows', { DEEP: '#2c7a68', LIT: '#8fe0b0', CORE: '#fbffe9', GHOST: '#1d3d3f' });
  /* the point is at 0, 0 and the arrow stands up along y */
  const VANE = shape([[4, 104], [26, 122], [25, 158], [17, 151], [16, 166], [3, 150]]), VANE2 = shape([[-4, 100], [-21, 116], [-22, 146], [-14, 141], [-13, 158], [-3, 146]]), ARROW = shape([[-3.5, 0], [-3.5, 162], [3.5, 162], [3.5, 0]]), POINT = shape([[0, -20], [-13, 14], [-3, 9], [3, 9], [13, 14]]);
  const FALL = shape([[0, 0], [-11, 60], [-5, 90], [-13, 190], [-3, 170], [0, 420], [6, 210], [12, 240], [7, 110], [11, 50]]), DIRT = shape([[-34, 0], [-46, 26], [-20, 14], [-12, 40], [4, 13], [24, 30], [22, 8], [44, 12], [34, 0]]);
  /* where they land: [to the side, forward or back, lean, size, when] */
  const VOLLEY = [[-34, 18, .1, 1.75, .02], [-104, 56, -.12, .8, 0], [74, 78, .16, 1.15, .05], [128, -6, .3, .72, .09], [-74, -58, -.05, 1.2, .07], [48, -88, .2, .78, .13], [-146, -14, -.2, .6, .15], [0, 112, 0, .66, .11], [150, 46, .26, .58, .19], [-20, -112, -.1, .62, .2], [104, -78, .12, 1.05, .23]];

  /* ---------- fists: a closed fist, seen from its thumb side, with the air squashed in front of the knuckles ---------- */
  D.palette('t fists', { DEEP: '#0f6f74', LIT: '#39cdb2', CORE: '#efffee', GHOST: '#123a46' });
  const FIST = shape([[-150, 22], [-96, 30], [-70, 44], [-30, 66], [34, 72], [70, 60], [88, 40], [82, 31], [100, 20], [98, 0], [84, -4], [96, -14], [90, -34], [74, -38], [76, -54], [40, -66], [-18, -58], [-58, -38], [-100, -26], [-142, -30], [-112, -8]]);
  /* on it: the dark folds between the fingers, the thumb across them, the shade below and the light on the knuckles */
  const FOLDS = [[[86, 31], [30, 26], [-6, 36], [26, 17]], [[88, -4], [36, -8], [4, 2], [32, -16]], [[78, -38], [48, -36], [26, -30], [44, -44]]].map(P => shape(P)), UNDER = shape([[-150, -4], [-60, -12], [-22, -38], [30, -46], [84, -44], [76, -54], [40, -66], [-18, -58], [-58, -38], [-100, -26], [-142, -30], [-112, -8]]), THUMB = shape([[-66, 4], [-22, 16], [26, 10], [52, -10], [46, -28], [12, -34], [-32, -26]]), THUMBLIT = shape([[-58, 4], [-20, 13], [26, 7], [48, -10], [18, -8], [-24, -5]]), BACK = shape([[-70, 44], [-30, 66], [34, 72], [70, 60], [88, 40], [56, 50], [22, 54], [-18, 46]]);
  const WAKE = shape([[-40, 36], [-120, 58], [-104, 40], [-190, 34], [-150, 16], [-270, -6], [-150, -12], [-176, -36], [-100, -28], [-40, -36]]);
  /* what comes out of the other side: a palm of hard air with three long fingers, one far longer than the rest */
  const SMASH = [[[0, 30], [22, 32], [30, 22], [44, 24], [50, 12], [66, 6], [50, -4], [54, -14], [34, -16], [24, -26], [0, -26], [10, 0]], [[0, 44], [34, 36], [70, 62], [80, 34], [104, 30], [98, 14], [236, -8], [100, -16], [122, -40], [62, -34], [4, -48], [20, -4]], [[56, 44], [78, 40], [128, 76], [108, 36], [164, 40], [128, 16], [288, -10], [138, -20], [172, -58], [92, -36], [52, -52], [84, -4]], [[126, 50], [134, 46], [178, 86], [146, 42], [210, 44], [196, 20], [320, -12], [196, -18], [214, -66], [150, -38], [128, -56], [146, -18]]];

  /* ---------- slam: the paving jumps. A wave runs outward through the tiles, each tips up, shows the light under it and drops back crooked ---------- */
  D.palette('t slam', { DEEP: '#c8791f', LIT: '#ffc94d', CORE: '#fff8d8', GHOST: '#3a3036' });
  const TILE = 66, PAVING = [];
  { const g = dice(3.7), full = new Set(), put1 = (x, y, w, h) => { const r = Math.hypot(x, y); if (r < 232 && !(r > 150 && g() < .18)) PAVING.push({ x, y, r, w: w / 2 - g(1, 4), h: h / 2 - g(1, 4), up: g(.6, 1.4), tone: g(), rest: g(-.5, 1) }); };
    /* big slabs of two by two, and some of the single ones broken into small halves */
    for (const [i, j] of [[-3, 1], [1, 0], [-1, -3], [0, 2], [-4, -2]]) { for (const k of [0, 1]) for (const l of [0, 1]) full.add(`${i + k},${j + l}`); put1((i + .5) * TILE, (j + .5) * TILE * .86, TILE * 2, TILE * 1.72); }
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { if (full.has(`${i},${j}`)) continue; const x = i * TILE, y = j * TILE * .86; if (g() < .4) { put1(x - TILE / 4, y, TILE / 2, TILE * .86); put1(x + TILE / 4, y + 4, TILE / 2, TILE * .7); } else put1(x, y, TILE, TILE * .86); }
    PAVING.sort((a, b) => b.y - a.y); }
  const PIT = shape([[-88, 8], [-52, 34], [-58, 66], [-8, 52], [30, 74], [44, 38], [96, 26], [66, -8], [78, -46], [26, -42], [-4, -70], [-30, -40], [-74, -44], [-60, -14]]);

  /* ---------- chains: a hot iron hook on a chain. It flies past, bites, and drags back whoever it caught ---------- */
  D.palette('t chains', { DEEP: '#8c2f22', LIT: '#ff8a3d', CORE: '#fff0c4', GHOST: '#2e2029' });
  const HOOK = shape([[-6, 11], [52, 13, 1], [112, 6, 1], [146, -30, 1], [138, -80, 1], [92, -108, 1], [40, -100, 1], [-2, -52], [2, -38], [26, -58], [30, -40], [46, -66, 1], [82, -78, 1], [106, -62, 1], [108, -34, 1], [84, -16, 1], [44, -12, 1], [-6, -11]]), HOOKLIT = shape([[-6, 11], [52, 13, 1], [112, 6, 1], [146, -30, 1], [138, -80, 1], [128, -38, 1], [100, -8, 1], [50, 1, 1], [-6, 1]]), BARB = shape([[-2, -52], [2, -38], [26, -58], [30, -40], [46, -66], [40, -84]]);
  const EYE = shape(RING(21), [RING(10)]);
  const LINK = shape([[-25, 0, 1], [-19, 12, 1], [0, 14, 1], [19, 12, 1], [25, 0, 1], [19, -12, 1], [0, -14, 1], [-19, -12, 1]], [[[-15, 0, 1], [-11, 5, 1], [0, 6, 1], [11, 5, 1], [15, 0, 1], [11, -5, 1], [0, -6, 1], [-11, -5, 1]]]), LINKTOP = shape([[-25, 1], [-19, 12, 1], [0, 14, 1], [19, 12, 1], [25, 1], [16, 7, 1], [0, 9, 1], [-16, 7, 1]]), EDGE = shape([[-22, 3], [-14, 6], [14, 6], [22, 3], [22, -3], [14, -6], [-14, -6], [-22, -3]]), EDGETOP = shape([[-22, 3], [-14, 6], [14, 6], [22, 3], [14, 1], [-14, 1]]);

  /* ---------- bullets: three shots, each with a flash of its own at the muzzle, and the empty cases that hop over the street ---------- */
  D.palette('t bullets', { DEEP: '#d8521c', LIT: '#ffb33c', CORE: '#fff7d4', GHOST: '#4a3436' });
  const FLASHES = [[[0, 6], [34, 14], [40, 46], [58, 22], [104, 32], [96, 14], [186, 4], [96, -8], [116, -26], [62, -16], [44, -34], [30, -12], [0, -6]], [[0, 5], [44, 11], [84, 58], [88, 14], [150, 18], [128, 2], [220, -10], [112, -12], [74, -14], [54, -26], [36, -9], [0, -5]], [[0, 8], [40, 18], [34, 74], [78, 28], [148, 62], [132, 24], [206, 30], [176, 10], [320, -4], [168, -14], [196, -40], [104, -22], [62, -60], [40, -18], [0, -8]]].map(P => shape(P));
  const TRACER = shape([[42, 0], [22, 9], [-16, 11], [-60, 7], [-50, 3], [-210, 0], [-54, -4], [-70, -8], [-16, -10], [22, -9]]), CASE = shape([[-12, 6], [10, 6], [10, 8], [14, 8], [14, -8], [10, -8], [10, -6], [-12, -6]]), WISP = [[[0, 4], [10, 20, 1], [6, 40, 1], [16, 58], [2, 40, 1], [2, 20, 1]], [[-8, 0], [14, 44, 1], [-6, 88, 1], [30, 138], [-24, 92, 1], [-2, 44, 1]], [[-6, 40], [22, 74, 1], [-14, 118, 1], [44, 176], [-26, 122, 1], [6, 76, 1]]];
  const PIERCE = [[[0, 9], [-24, 36], [16, 18], [44, 24], [38, 9], [120, 0], [38, -10], [30, -22], [12, -12], [-16, -20]], [[0, 7], [-34, 20], [18, 14], [30, 42], [44, 12], [104, 16], [60, -4], [76, -30], [26, -11], [-14, -16]], [[0, 12], [-46, 50], [28, 24], [80, 52], [76, 16], [220, 4], [84, -14], [104, -44], [28, -20], [-46, -34]]].map(P => shape(P));

  /* ---------- rockets: a stubby rocket that wobbles, and a lopsided cloud: one big calm lump, a small torn one, and light only in the folds ---------- */
  D.palette('t rockets', { DEEP: '#c43c1c', LIT: '#ff9a2e', CORE: '#fff2bd', GHOST: '#3b3038' });
  const ROCKET = shape([[74, 0], [52, 17, 1], [22, 21, 1], [-44, 19], [-44, -19], [22, -21, 1], [52, -17, 1]]), NOSE = shape([[74, 0], [52, 17, 1], [28, 21], [28, -21], [52, -17, 1]]), SHINE = shape([[28, 21], [-44, 19], [-44, 8], [28, 9]]), FINS = shape([[-18, 18], [-62, 46], [-54, 16], [-44, 0], [-54, -16], [-62, -46], [-18, -18]]), JET = shape([[-44, 13], [-70, 20], [-66, 9], [-116, 12], [-90, 0], [-150, -4], [-92, -9], [-100, -18], [-44, -13]]);
  const BOOM = [[[-60, 0], [-34, 8], [-40, 24], [-42, 40, 1], [-34, 62, 1], [-14, 76], [8, 70, 1], [22, 56], [24, 44, 1], [28, 38], [36, 46], [48, 48, 1], [58, 38], [58, 24, 1], [48, 12], [84, -4], [40, -6], [22, -12], [30, -34], [8, -14], [-14, -8], [-26, -12]],
    [[-215, -14], [-104, 16], [-140, 44], [-138, 112, 1], [-112, 190, 1], [-62, 256], [14, 226, 1], [66, 178], [50, 122, 1], [66, 92], [84, 138], [132, 136, 1], [184, 114], [170, 60, 1], [142, 24], [270, -16], [120, -14], [64, -34], [96, -112], [24, -40], [-46, -18], [-72, -40]],
    [[-190, -14], [-108, 14], [-152, 48], [-152, 124, 1], [-126, 206, 1], [-70, 278], [18, 248, 1], [78, 196], [54, 130, 1], [66, 104], [90, 154], [146, 154, 1], [200, 126], [184, 64, 1], [150, 24], [250, -14], [120, -12], [60, -26], [84, -90], [22, -32], [-46, -16], [-72, -34]]];
  /* the folds: where the two lumps meet the neck, thin and forked */
  const FOLD = shape([[-96, 18], [-60, 60, 1], [-84, 118], [-40, 82, 1], [10, 98, 1], [30, 170], [38, 100, 1], [58, 78], [98, 84, 1], [134, 116], [116, 66, 1], [150, 40], [84, 44, 1], [40, 10], [90, -70], [8, 0], [-40, 22, 1]]), FOLDHOT = shape([[-52, 32], [-34, 58, 1], [-46, 84], [-14, 66, 1], [16, 74, 1], [28, 116], [36, 70, 1], [62, 58], [94, 64], [68, 46, 1], [26, 20], [40, -20], [2, 16]]), CAP = shape([[-124, 130], [-106, 190, 1], [-56, 246], [-14, 226, 1], [-52, 208], [-62, 178], [-84, 170]]);

  /* ---------- hextech: three brass claws rise out of the street and hold a cut gem. It turns in jerks like a lock, and lets go down through the middle ---------- */
  D.palette('t hextech', { DEEP: '#1767cf', LIT: '#5fd0ff', CORE: '#f4feff', GHOST: '#14264f' });
  const BRASS = ['#6d4420', '#c99440', '#f7dc97'], CLAW = shape([[-20, 0], [-40, 52, 1], [-38, 118], [-28, 112], [-16, 168, 1], [36, 214], [16, 172, 1], [8, 128], [-2, 124], [-6, 62, 1], [16, 0]]), CLAWLIT = shape([[-20, 0], [-40, 52, 1], [-38, 118], [-28, 112], [-16, 168, 1], [36, 214], [-2, 166, 1], [-16, 110], [-24, 58, 1], [-6, 0]]), CLAWJOINT = shape([[-42, 100], [-38, 128], [12, 138], [8, 108]]);
  const six = (r, a = 0) => Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TAU + a) * r, Math.sin(i / 6 * TAU + a) * r]);
  const HEXRING = shape(six(152), [six(132)]), HEXIN = shape(six(96, .52), [six(88, .52)]), NOTCH = shape([[126, -26], [172, -17], [172, 17], [126, 26]]), GEM = shape([[0, 50], [27, 18], [22, -20], [0, -50], [-22, -20], [-27, 18]]), GEMSIDE = shape([[0, 50], [27, 18], [22, -20], [0, -50], [6, -14], [4, 16]]), GEMTOP = shape([[0, 50], [4, 16], [-27, 18]]);
  const DROP = shape([[-30, 0], [-34, 90], [-20, 96], [-22, 230], [0, 262], [18, 222], [22, 128], [36, 120], [30, 0], [0, -14]]);

  /* ---------- lasers: the front of the beam is an animal: a beak, a brow, and swept back fins. A loose ribbon winds round the straight core behind it ---------- */
  D.palette('t lasers', { DEEP: '#c4103e', LIT: '#ff5468', CORE: '#fff4ee' });
  const BEAK = shape([[150, -20], [118, 18, 1], [62, 48, 1], [4, 56], [-72, 112], [-46, 60], [-150, 82], [-96, 36], [-190, 14], [-190, -14], [-86, -28], [-132, -74], [-44, -44], [10, -34, 1], [58, -44, 1], [92, -52], [70, -20, 1], [98, -8, 1]]), BEAKLIT = shape([[140, -14], [110, 14, 1], [60, 40, 1], [0, 46], [-46, 76], [-34, 44], [-110, 56], [-70, 24], [-190, 9], [-190, -9], [-70, -16], [10, -24, 1], [66, -14, 1]]), BEAKHOT = shape([[112, 4], [84, 15], [58, 12], [44, 26], [16, 32], [-26, 52], [-22, 28], [-70, 32], [-40, 14], [-190, 6], [-190, -6], [-40, -10], [40, -10]]), BROW = shape([[26, 22], [52, 24], [82, 13], [54, 13]]);
  const SHUTTER = shape([[0, -7], [54, 30], [26, 58], [-8, 12]]);

  /* what stands in the street, seen from the camera: points [to the side, forward or back, up] round C, as points for shape() on a CARD at C */
  const seen = P => P.map(([x, y, z]) => [x, y * D.UP[1] + z * D.UP[2]]);

  /* ---------- chemtech: a glass tank with rusty caps lands in the street, its valve bursts, and the gas shoots out while the level in the glass sinks ---------- */
  D.palette('t chemtech', { DEEP: '#7f8a10', LIT: '#d3e52b', CORE: '#fdffcf', GHOST: '#3a4016' });
  const RUST = ['#45302a', '#8d5436', '#d08a55'], GLASS = shape([[-40, 26], [-40, 142], [40, 142], [40, 26]]), GLINT = shape([[-30, 38], [-30, 130], [-19, 122], [-19, 46]]), FOOT = shape([[-56, 0], [-50, 30], [50, 30], [56, 0]]), LID = shape([[-50, 138], [-50, 156], [-30, 166], [-26, 182], [26, 182], [30, 166], [50, 156], [50, 138]]), BAND = shape([[-50, 156], [-50, 148], [50, 148], [50, 156]]), VALVE = shape([[-8, 180], [-8, 198], [-34, 200], [-34, 210], [34, 210], [34, 200], [8, 198], [8, 180]]), SPOUT = shape([[22, 146], [58, 152], [66, 144], [66, 172], [58, 166], [22, 174]]);
  /* gas: lumps that fold over each other on a narrow neck, with a few hooked ends. It swells, lets go of the spout, and thins out to a curl */
  const lump = (x, y, r, a0, a1, n = 5) => Array.from({ length: n }, (_, i) => { const a = mix(a0, a1, i / (n - 1)) * D.RAD; return [x + Math.cos(a) * r, y + Math.sin(a) * r * .92, i % (n - 1) ? 1 : 0]; });
  const PUFF = [[0, 11], [44, 16], ...lump(98, 38, 36, 205, 60), ...lump(186, 74, 74, 165, 38, 6), [312, 142], ...lump(276, 62, 42, 62, -40), ...lump(236, -2, 36, 28, -95), ...lump(150, -8, 46, -52, -150), [44, -12], [0, -11]];
  const GAS = [PUFF.map(([x, y, c]) => [x * .3, y * .35, c]), PUFF, PUFF.map(([x, y, c]) => [x * 1.06 + 60 * (1 - x / 334) ** 2, y * 1.14 + (x > 90 ? 12 : 0), c])];

  /* ---------- gears: three cogwheels, big, medium and small, come up out of the street, bite into each other, and blow off steam ---------- */
  D.palette('t gears', { DEEP: '#6f4524', LIT: '#cf9444', CORE: '#ffe6b0', GHOST: '#34241f' });
  const cog = (n, r, deep, holes) => { const P = []; for (let i = 0; i < n; i++) for (const [f, k] of [[-.3, 0], [-.19, 1], [.17, 1], [.28, 0]]) { const a = (i + f) / n * TAU, q = r + deep * k; P.push([Math.cos(a) * q, Math.sin(a) * q]); } const H = []; for (let i = 0; i < holes; i++) { const a = i / holes * TAU, w = TAU / holes * .34; H.push([[a - w, r * .72], [a + w, r * .72], [a + w * .62, r * .34], [a - w * .62, r * .34]].map(([t, q]) => [Math.cos(t) * q, Math.sin(t) * q])); } return shape(P, H); };
  const COGS = [{ n: 14, r: 118, d: 24, S: cog(14, 118, 24, 5) }, { n: 9, r: 74, d: 23, S: cog(9, 74, 23, 3) }, { n: 6, r: 38, d: 18, S: cog(6, 38, 18, 0) }], HUB = shape(six(24)), HUBLIT = shape(six(14));
  const COLUMN = [[-9, 0], ...lump(-14, 46, 22, 245, 120), ...lump(-30, 108, 34, 235, 118), ...lump(-16, 186, 56, 215, 82, 6), [34, 288], ...lump(36, 206, 34, 72, -45), ...lump(26, 134, 30, 50, -58), ...lump(8, 62, 22, 40, -62), [9, 0]];
  const STEAM = [COLUMN.map(([x, y, c]) => [x * .7, y * .32, c]), COLUMN, COLUMN.map(([x, y, c]) => [x * 1.1, y * 1.02 + 70 * (1 - y / 288) ** 2 + 10, c])];

  /* ---------- music: a sound as you see it on a recorder, a row of bars that swells with every beat and runs into the target ---------- */
  D.palette('t music', { DEEP: '#5546c8', LIT: '#8fb6ff', CORE: '#fffbe4', GHOST: '#2a2560' });
  const NOTE = shape([[-22, -34], [-14, -22, 1], [2, -18, 1], [8, -20], [8, 46], [18, 32, 1], [36, 22], [40, 0], [30, 12, 1], [15, 14], [15, -30], [6, -44, 1], [-12, -46, 1]]), NOTES = shape([[-46, -32], [-36, -21, 1], [-22, -19], [-22, 44], [38, 58], [38, -20], [30, -34, 1], [14, -36, 1], [8, -24], [18, -12, 1], [31, -11], [31, 34], [-15, 23], [-15, -32], [-24, -45, 1], [-40, -45, 1]]);

  /* ---------- ink: one long stroke of a dry brush, a crown of ink where it goes through somebody, and the red stamp of whoever painted it ---------- */
  D.palette('t ink', { DEEP: '#27316b', LIT: '#5a6fbe', CORE: '#e9ecff', GHOST: '#171b3a' });
  const stroke = s => [-40 + 560 * s, 54 * Math.sin(s * 5.2 - .7) + 34];
  const INKED = [[[-30, 0], [-38, 18], [-22, 14], [-18, 44, 1], [-4, 16], [12, 64], [18, 14, 1], [38, 28], [34, 0]], [[-74, -4], [-132, 70], [-84, 42, 1], [-88, 150], [-32, 60, 1], [30, 214], [58, 66, 1], [128, 112], [72, -4]], [[-80, -4], [-156, 80], [-92, 36, 1], [-104, 172], [-34, 44, 1], [40, 236], [62, 46, 1], [154, 122], [78, -4]], [[-60, -4], [-150, 40], [-70, 14, 1], [-70, 84], [-24, 14, 1], [44, 110], [40, 12, 1], [136, 60], [58, -4]]], BLOT = shape([[-30, 6], [-20, 22, 1], [4, 20, 1], [34, 38], [22, 12, 1], [30, -10, 1], [6, -20, 1], [-14, -42], [-16, -16, 1]]);
  /* a stamp cut in stone: a square with a worn corner, and a tower with three roofs cut out of it */
  const STAMP = shape([[-44, 46], [30, 48], [36, 40], [46, 40], [47, -30], [43, -46], [-20, -47], [-28, -42], [-46, -44]], [[[0, 40], [-22, 22], [22, 22]], [[-12, 17], [-30, 0], [30, 0], [12, 17]], [[-16, -5], [-36, -22], [36, -22], [16, -5]], [[-20, -27], [-20, -38], [-6, -38], [-6, -27]], [[6, -27], [6, -38], [20, -38], [20, -27]]]);

  return [{
    key: 'sword',
    name: 'Sword slashes',
    say: 'A short cut, one back the other way, and then a big sweep that tears pieces off its own edge.',
    style: 2,
    far: 190,
    lasts: 1.2,
    pic: .54,
    play(S) {
      S.move('q', .4);
      for (const [n, [at, R, side, life]] of CUTS.entries()) S.play(S.me, life, (q, t) => {
        /* it lies level round whoever swings. The one that goes back is its mirror */
        const F = D.K.flame, f = side > 0 ? q.f : { u: q.f.u, v: q.f.v.map(v => -v) }, big = n === 2, a = blade(t * (big ? 1 : 1.25)), e = clamp(t / .13, 0, 1), z = leave(t, big ? .22 : .1, life * .94), form = 3 + mix(.05, [.17, .23, .31][n], e), M = [q.x, q.y, 62 + n * 4], g = dice(q.seed + 3);
        behind(spot(M, f, Math.cos(a) * R * .8, Math.sin(a) * R * .8), 60 + R * .4, .8 * (1 - e * .4) * (1 - z));
        F.put(form, M, turned(f, a + .26 + .1 * z), R * 1.05, R * 1.05, q.seed + 2, Math.max(0, z - .05), { ghost: 1, alpha: .5 * (1 - z) });
        F.put(form, M, turned(f, a), R, R, q.seed, z, { heat: big ? 1.2 : .95 });
        if (big) F.put(3 + (form - 3) * .7, M, turned(f, a + .12), R * .64, R * .64, q.seed + 9, Math.min(1, z + .12), { heat: .75 });
        /* torn off its edge, the way the blade went: a few long ones, then scraps */
        const count = [3, 5, 12][n]; for (let i = 0; i < count; i++) { const k0 = (i + .5) / count, a0 = mix(1.35, -1.4, k0) + g(-.08, .08), u = t - .13 * k0, k = u / g(.22, .48), go = g(120, 330) * (1 - Math.exp(-u * 8)) * .55, r = R * g(.86, 1.02), x = Math.cos(a0), y = Math.sin(a0); if (u > 0 && k < 1) put(M, f, SPLINT, [D.C.DEEP, D.C.LIT, D.C.CORE][i % 3], { x: x * (r + go * .45) + y * go, y: y * (r + go * .45) - x * go, a: a0 - Math.PI / 2 + .42, s: (i % 4 ? g(.4, .75) : 1.5) * (1 - k * k) }); }
      }, { color: 't sword', wait: at });
      S.at(.5, () => S.shove(50, .2));
    }
  }, {
    key: 'axe',
    name: 'Heavy axes and cleaves',
    say: 'A bearded axe comes down on its edge, sticks, and splits the street open in front of it.',
    style: 2,
    lasts: 2,
    pic: .42,
    play(S) {
      S.move('q', .24);
      S.play({ ...S.foe, area: 200 }, 2, (q, t) => {
        const m = q.dx < -.02 ? -1 : 1, hit = .24, f = t - hit, a1 = 1.36, a = f < 0 ? mix(3.3, 3.6, out(t / .14)) + (a1 - 3.6) * clamp((t - .13) / .11, 0, 1) ** 2 : a1 - .07 * Math.exp(-f * 9) * Math.sin(f * 46), gone = leave(f, .62, .95);
        /* it turns round the end of its haft, where the hands would be. Up and down the screen it is seen from behind, so it is narrower */
        const L = 250, px = 34 + 46 * q.dy * q.dy - Math.sin(a1) * L, py = 132 + Math.cos(a1) * L, x = px + Math.sin(a) * L, y = py - Math.cos(a) * L, w = { x: x * m, y, a: a * m, sx: m }, C = [q.x, q.y, 6], b = { ...STAND, u: [1 - .36 * q.dy * q.dy, 0, 0] }, left = clamp((2 - t) / .7, 0, 1);
        if (f > -.02) {
          const run = out((f + .02) / .16, 2);
          const F = [q.x, q.y, 5];
          floor(F, q.f, SPLIT, D.C.GHOST, { sx: Math.max(.05, run), sy: 1.25 * (.5 + .5 * run) }, left);
          floor(F, q.f, SPLIT, f < .5 ? D.C.LIT : D.C.DEEP, { sx: run * .86, sy: .55 * clamp(1.2 - f, .3, 1) }, left);
          for (const [i, [u, v, len, up]] of LIPS.entries()) {
            const k = pop(f - (u + 40) / 1500, .05), P = spot(F, q.f, u, v), down = 1 - .55 * leave(f, .8, 1.5), h = up * k * down;
            if (k <= 0) continue;
            /* a slab that tips up along the split: its top, and the cut side that faces the camera */
            const A = way(q) + (i % 2 ? .12 : -.1), c = Math.cos(A) * len / 2, s = Math.sin(A) * len / 2, wx = -Math.sin(A) * Math.sign(v) * 34, wy = Math.cos(A) * Math.sign(v) * 34;
            const flat = p => [p[0] - P[0], (p[1] - P[1]) * D.UP[1] + (p[2] - P[2]) * D.UP[2]], hi = [[P[0] - c * .8, P[1] - s * .8, 5 + h * .7], [P[0] + c, P[1] + s, 5 + h]], lo = [[P[0] + c * .8 + wx, P[1] + s * .8 + wy, 5], [P[0] - c + wx, P[1] - s + wy, 5]], base = [[P[0] + c, P[1] + s, 5], [P[0] - c * .8, P[1] - s * .8, 5]];
            D.K.air.fill(2, P, CARD, shape([...hi, ...base].map(flat)), D.C.GHOST, left);
            D.K.air.fill(3, P, CARD, shape([...hi, ...lo].map(flat)), i % 3 ? '#8c8078' : '#a89a8c', left);
          }
        }
        if (gone < 1) {
          /* the sheet of air it drags along, as deep as the edge is long */
          const back = f < 0 ? clamp((t - .13) / .11, 0, 1) : f < .34 ? 1 : 0;
          if (back > .02) {
            const g = f < 0 ? a : a1, reach = 1.5 * back, arcs = s => { const b = g + reach * (1 - s); return [(px + Math.sin(b) * L) * m, py - Math.cos(b) * L]; }, up = s => 112 * s ** .7 * (1 - .4 * steps(s, 5, 3)), lo = s => 70 * s ** 1.4;
            const eat = leave(f, .02, .34); eaten(C, b, m > 0 ? band(arcs, up, lo) : band(arcs, lo, up), D.C.DEEP, q, eat, null, 330);
            eaten(C, b, m > 0 ? band(arcs, s => up(s) * .96, s => lo(s) * .1, .3) : band(arcs, s => lo(s) * .1, s => up(s) * .96, .3), D.C.LIT, q, eat, null, 330);
          }
          for (const [P, c] of [[HAFT, '#5b3a30'], [SPIKE, D.C.GHOST], [AXE, '#53566b'], [CHEEK, '#868ca3'], [BIT, f > -.03 && f < .35 ? D.C.CORE : '#dfe3ea']]) eaten(C, b, P, c, q, gone, w, 230);
        }
        if (f > 0) thrown([q.x, q.y, 20], f, 12, q.seed, (g, i) => ({ a: way(q) + g(-1.1, 1.1), v: g(120, 420), up: g(260, 560), life: g(.5, .9), s: g(.7, 1.6), S: i % 3 ? STONE : SPLINT, c: ['#8c8078', D.C.GHOST, D.C.LIT][i % 3] }));
      }, { color: 't axe' });
    }
  }, {
    key: 'thrown',
    name: 'Thrown blades',
    say: 'A big windmill star flies out, grinds and comes back, with a medium and a small one curving past it.',
    style: 2,
    lasts: 1.5,
    pic: .5,
    play(S) {
      S.move('q', .08);
      const at = t => t < .22 ? out(t / .22, 1.7) : t < .72 ? 1 + .06 * Math.sin((t - .22) * 9) : 1 - ((t - .72) / .34) ** 2 * .96;
      S.play(S.me, 1.5, (q, t) => {
        const turn = -t * 24, b = turned(GROUND, 0), grow = clamp(t / .06, .3, 1);
        const C = s => [q.x + q.dx * q.far * at(s), q.y + q.dy * q.far * at(s), 78];
        if (t < 1.06) {
          if (t < .2 || t > .76) for (const [d, al] of [[.09, .3], [.045, .5]]) if (t > d) D.K.air.fill(3, C(t - d), b, STAR, D.C.GHOST, al, { a: turn + d * 16, s: grow });
          /* wind torn off the tips, going round with it */
          for (let i = 0; i < 2; i++) { const a = turn + i * Math.PI + .9, r = 152; put(C(t), b, band(s => [Math.cos(a + 1.25 * (1 - s)) * (r - 16 * s), Math.sin(a + 1.25 * (1 - s)) * (r - 16 * s)], s => 7 * s * (1 - .6 * steps(s, 3, i)), s => 13 * s, 0, 1, 18), D.C.LIT, null, .9); }
          put(C(t), b, STAR, D.C.DEEP, { a: turn, s: grow });
          for (const E of FACES) put(C(t), b, E, D.C.LIT, { a: turn, s: grow });
          for (const E of EDGES) put(C(t), b, E, D.C.CORE, { a: turn, s: grow });
          put(C(t), b, COLLAR, D.C.GHOST, { a: turn, s: grow });
        }
        /* a medium and a small one, that curve past on both sides and do not come back */
        for (const [size, side, late, fast] of [[.52, 1, .05, 1500], [.3, -1, .1, 1900]]) { const u = t - late, x = u * fast * (1 - u * .35), y = side * 120 * Math.sin(clamp(x / (q.far * 1.45), 0, 1) * Math.PI), z = leave(x / q.far, 1.15, 1.6); if (u <= 0 || z >= 1) continue; for (const [d, al] of [[.03, .4], [0, 1]]) { const x1 = x - d * fast, P = [q.x + q.dx * x1 - q.dy * y, q.y + q.dy * x1 + q.dx * y, 78], W = { a: side * (t - d) * 34, s: size * (1 - z) }; if (al < 1) { D.K.air.fill(3, P, b, STAR, D.C.GHOST, al, W); continue; } put(P, b, STAR, D.C.DEEP, W); for (const E of FACES) put(P, b, E, D.C.LIT, W); for (const E of EDGES) put(P, b, E, D.C.CORE, W); } }
        /* what it cuts while it grinds */
        const g = dice(q.seed);
        for (let i = 0; i < 6; i++) { const u = t - .2 - i * .085, k = u / .2, a = g(0, TAU), E = [q.ex, q.ey, g(50, 130)]; if (k > 0 && k < 1) put(E, turned(CARD, a), NICK, k < .4 ? D.C.CORE : D.C.LIT, { x: 70 * out(k), s: g(1, 1.6), sy: (1 - k) * 1.4 }); }
        for (let i = 0; i < 12; i++) { const u = t - .22 - i * .042, k = u / g(.25, .45), a = g(0, TAU), v = g(160, 340); if (k > 0 && k < 1) put([q.ex + Math.cos(a) * v * u, q.ey + Math.sin(a) * v * u, Math.max(5, 80 + 160 * u - 700 * u * u)], turned(CARD, a), SPLINT, i % 2 ? '#ffd27a' : D.C.CORE, { s: g(.5, .9) * (1 - k) }); }
      }, { color: 't thrown' });
    }
  }, {
    key: 'spear',
    name: 'Spears and thrusts',
    say: 'Two short jabs, then a barbed spear runs straight through, its tassel torn back by the speed.',
    style: 2,
    lasts: 1.3,
    pic: .46,
    play(S) {
      S.move('q', .3);
      const stab = (wait, far, size, side, main) => S.play(S.me, main ? 1 : .3, (q, t) => {
        const f = t - (main ? .1 : 0), k = f < 0 ? -.1 * out(t / .1) : pop(f, .035), z = leave(f, main ? .3 : .06, main ? .72 : .26), L = q.far * far, x = L * k + (main ? 26 * out(f / .7) : 24 * out(f / .2)), W = { x, y: side, s: size };
        const tail = clamp(f / .05, 0, 1);
        if (main && f > 0 && f < .5) behind(spot(q.C, q.w, x + 60, 0), 130, .5 * (1 - f / .5));
        const E = o => ({ ...W, ...o });
        if (f > 0) { eaten(q.C, q.w, TORN, D.C.GHOST, q, z * 1.5, E({ sx: tail * 1.1 }), 260); eaten(q.C, q.w, TORN, main ? '#e8d3bd' : D.C.LIT, q, z * 1.5, E({ sx: .85 * tail, sy: main ? .5 : .7 }), 260); }
        if (z >= 1) return;
        if (!main) { if (f > 0) { eaten(q.C, q.w, HEAD, D.C.LIT, q, z, W, 200); eaten(q.C, q.w, HEADLIT, D.C.CORE, q, z, W, 200); } return; }
        const S0 = shape([[-330, 5], [0, 6], [0, -6], [-330, -5]]), S1 = shape([[-330, 5], [0, 6], [0, 1], [-330, 1]]);
        eaten(q.C, q.w, S0, '#6b4a3a', q, z * 1.2, W, 260); eaten(q.C, q.w, S1, '#b88a5a', q, z * 1.2, W, 260);
        for (const [i, T] of TASSEL.entries()) eaten(q.C, q.w, T, i === 1 ? D.C.LIT : D.C.DEEP, q, z * 1.1, E({ x: x - 14, a: Math.sin(t * 16 + i * 2) * .1, sx: clamp(f / .06, .15, 1) }), 180);
        eaten(q.C, q.w, HEAD, '#7e8597', q, z, W, 200); eaten(q.C, q.w, HEADLIT, f > 0 && f < .22 ? D.C.CORE : '#eef0f2', q, z, W, 200); eaten(q.C, q.w, FULLER, '#525a70', q, z, W, 200);
      }, { color: 't spear', wait });
      stab(0, .72, .62, 34, false);
      stab(.12, .8, .66, -30, false);
      stab(.24, .98, 1, 0, true);
      S.at(.36, () => S.play(S.foe, .45, (q, t) => { const g = dice(q.seed); for (let i = 0; i < 9; i++) { const a = g(-.5, .5), k = t / g(.2, .45), go = g(300, 700) * t; if (k < 1) put(q.C, q.w, SPLINT, [D.C.CORE, D.C.LIT, D.C.DEEP][i % 3], { x: 40 + Math.cos(a) * go, y: Math.sin(a) * go, a, s: g(.8, 1.7) * (1 - k * k) }); } }, { color: 't spear' }));
    }
  }, {
    key: 'arrows',
    name: 'Arrows',
    say: 'A volley goes up, comes down leaning, and stays standing in the street like a small forest.',
    style: 2,
    lasts: 2,
    pic: .62,
    play(S) {
      S.move('q', .05);
      S.play(S.me, .3, (q, t) => { for (let i = 0; i < 4; i++) { const u = t - i * .035; if (u > 0 && u < .16) put([q.x + q.dx * 30, q.y + q.dy * 30, 120], CARD, FALL, i % 2 ? D.C.LIT : D.C.CORE, { a: Math.PI - q.dx * .5 + (i - 1.5) * .09, x: q.dx * 520 * u * 2.2 + (i - 1.5) * 12, y: 2300 * u, s: .8, sy: .6 }); } }, { color: 't arrows' });
      S.play({ ...S.foe, area: 175 }, 1.95, (q, t) => {
        if (t < .5) D.danger(q, clamp(t / .3, 0, 1), 1 - clamp((t - .3) / .2, 0, 1));
        for (const [i, [x, y, tilt, s, late]] of VOLLEY.map((v, i) => [i, v]).sort((a, b) => b[1][1] - a[1][1])) {
          const lean = q.dx * .42 + tilt * .7, u = t - .28 - late, C = [q.x + x, q.y + y, 4], end = 1.05 + i * .035;
          if (u < -.1) continue;
          if (u < 0) { const d = -u * 5200; put(C, STAND, FALL, D.C.LIT, { a: lean, x: -Math.sin(lean) * d, y: Math.cos(lean) * d, s }); put(C, STAND, FALL, D.C.CORE, { a: lean, x: -Math.sin(lean) * d, y: Math.cos(lean) * d, s, sx: .45, sy: .7 }); continue; }
          /* it shivers, stands, and at the end tips over and breaks up from the feathers down */
          const z = leave(t, end, end + .4), a = lean + .13 * Math.exp(-u * 9) * Math.sin(u * 62) + z * z * (lean > 0 ? .9 : -.9), W = { a, s, sy: 1 - z * .55, sx: 1 - z ** 2 };
          if (u < .3) put(C, STAND, DIRT, u < .07 ? D.C.CORE : '#9d9187', { s: s * (.7 + .5 * out(u / .15)), sy: 1 - u / .3 });
          if (z >= 1) continue;
          if (u < .12) put(C, STAND, FALL, D.C.LIT, { a, s, sx: 1 - u / .12, sy: 1 - u / .16 });
          put(C, STAND, ARROW, D.C.GHOST, W);
          put(C, STAND, VANE2, D.C.DEEP, W);
          put(C, STAND, VANE, i % 4 === 1 ? D.C.CORE : D.C.LIT, W);
        }
      }, { color: 't arrows', under: true });
    }
  }, {
    key: 'fists',
    name: 'Fists and impacts',
    say: 'Two quick jabs and a straight right, a closed fist as big as a person that knocks the air out of the other side.',
    style: 2,
    far: 260,
    lasts: 1.1,
    pic: .37,
    play(S) {
      const punch = (wait, side, size, big) => S.play({ ...S.me, z: 88 }, big ? .85 : .26, (q, t) => {
        const f = t - (big ? .1 : 0), z = leave(f, big ? .2 : .07, big ? .44 : .24), x = f < 0 ? 40 - 50 * out(t / .1) : mix(-10, q.far - 92, pop(f, .026)) + (big ? 22 * out(f / .4) : 0), squash = f > 0 ? .3 * Math.exp(-f * 26) : 0, W = { x, y: side * (1 - out(f / .1) * .6), s: size * 1.15 * (f < 0 ? .5 + .3 * t / .1 : 1), sx: 1 - squash, sy: 1 + squash * .7 };
        if (z >= 1) return;
        if (f > 0) { const T = { ...W, sx: clamp(f / .04, 0, 1) }; eaten(q.C, q.b, WAKE, D.C.DEEP, q, leave(f, .04, big ? .34 : .2), T, 200);  }
        for (const [P, c] of [[FIST, D.C.LIT], [UNDER, D.C.DEEP], ...FOLDS.map(F => [F, D.C.GHOST]), [THUMB, D.C.DEEP], [THUMBLIT, D.C.LIT], [BACK, D.C.CORE]]) eaten(q.C, q.b, P, c, q, z, W, 250);
      }, { color: 't fists', wait });
      S.move('q', .06);
      punch(0, 34, .52, false);
      punch(.1, -30, .56, false);
      punch(.2, 0, 1, true);
      S.at(.33, () => S.shove(90, .3));
      S.play({ ...S.foe, z: 88 }, .6, (q, t) => {
        const S0 = shape(through(SMASH, [0, .06, .3, .6], t)), z = leave(t, .1, .42), W = { x: 30 };
        behind(q.C, 170, .5 * (1 - clamp(t / .3, 0, 1)));
        eaten(q.C, q.w, S0, D.C.LIT, q, z, W, 260); eaten(q.C, q.w, S0, D.C.CORE, q, z * 1.35, { ...W, x: 32, sx: .8, sy: .6, a: -.03 }, 260);
        const g = dice(q.seed);
        for (let i = 0; i < 9; i++) { const a = g(-.8, .8), k = t / g(.25, .55), go = g(260, 620) * (1 - Math.exp(-5 * t)) / 2.4; if (k < 1) put(q.C, q.w, SPLINT, [D.C.CORE, D.C.LIT, D.C.DEEP][i % 3], { x: 70 + Math.cos(a) * go * 2, y: Math.sin(a) * go * 2, a, s: g(.7, 1.4) * (1 - k * k) }); }
      }, { color: 't fists', wait: .33 });
    }
  }, {
    key: 'slam',
    name: 'Ground slams and shockwaves',
    say: 'The paving jumps: a wave runs outward through the tiles, and light shows under each one it lifts.',
    style: 2,
    lasts: 2.2,
    pic: .34,
    play(S) {
      S.move('q', .16);
      S.play({ ...S.foe, area: 215 }, 2.2, (q, t) => {
        if (t < .16) { D.danger(q, t / .16, .8); return; }
        const f = t - .16, fade = clamp((2.2 - t) / .6, 0, 1), B = D.K.air;
        floor([q.x, q.y, 5], GROUND, PIT, D.C.GHOST, { s: pop(f, .03) * 1.05 }, fade);
        if (f < .7) floor([q.x, q.y, 5], GROUND, PIT, f < .12 ? D.C.CORE : f < .35 ? D.C.LIT : D.C.DEEP, { s: .8 * (1 - f * .7), a: .2 }, fade);
        behind([q.x, q.y, 30], 260, .5 * clamp(1 - f / .4, 0, 1));
        for (const T of PAVING) {
          if (T.r < 60) continue;
          const u = f - (T.r - 50) / 720; if (u <= 0) continue;
          const big = 1.25 - T.r / 330, k = Math.max(0, Math.sin(clamp(u / .36, 0, 1) * Math.PI) ** .8), again = u > .36 ? .16 * Math.max(0, Math.sin(clamp((u - .36) / .16, 0, 1) * Math.PI)) : 0, h = 118 * T.up * big * (k + again), rest = 9 * Math.max(0, T.rest);
          /* the side toward the middle is lifted more */
          const nx = T.x / T.r, ny = T.y / T.r, X = q.x + T.x, Y = q.y + T.y, z = (x, y) => 5 + rest + h * (.62 - .5 * (x * nx / T.w + y * ny / T.h)), V = [[-T.w, -T.h], [T.w, -T.h], [T.w, T.h], [-T.w, T.h]], C = [X, Y, 0], on = (x, y, z) => [x, y * D.UP[1] + z * D.UP[2]];
          const top = V.map(([x, y]) => on(x, y, z(x, y))), low = V.map(([x, y]) => on(x, y, 5)), side = Math.max(6, 15 - h * .02);
          if (h > 8) B.fill(1, C, CARD, shape(low), u < .16 ? D.C.CORE : D.C.LIT, fade);
          else B.fill(1, C, CARD, shape(low), D.C.GHOST, fade * .8);
          /* the cut side toward the camera, then its top */
          B.fill(3, C, CARD, shape([top[0], top[1], [top[1][0], top[1][1] - side], [top[0][0], top[0][1] - side]]), h > 30 ? D.C.DEEP : '#5d5452', fade);
          B.fill(3, C, CARD, shape(top), ['#aaa097', '#9b9189', '#b9afa4'][Math.floor(T.tone * 2.99)], fade);
          if (h > 24) B.fill(3, C, CARD, shape([top[0], top[1], [mix(top[1][0], top[2][0], .22), mix(top[1][1], top[2][1], .22)], [mix(top[0][0], top[3][0], .4), mix(top[0][1], top[3][1], .4)]]), '#d8cfc0', fade);
        }
        thrown([q.x, q.y, 20], f, 12, q.seed, (g, i) => ({ a: g(0, TAU), v: g(60, 260), up: g(380, 720), life: g(.6, .95), s: g(.7, 1.7), S: STONE, c: ['#8a7f79', D.C.GHOST, D.C.LIT][i % 3] }));
      }, { color: 't slam', under: true });
    }
  }, {
    key: 'chains',
    name: 'Chains and hooks',
    say: 'An iron hook flies out on its chain, bites, goes tight, and drags its catch back.',
    style: 2,
    far: 420,
    lasts: 1.6,
    pic: .3,
    play(S) {
      S.move('q', .06);
      const pull = 190, hit = .2, drag = .42;
      S.at(drag, () => S.shove(-pull, .24));
      S.play(S.me, 1.6, (q, t) => {
        const k = clamp((t - .04) / (hit - .04), 0, 1) ** .85, back = 1 - (1 - clamp((t - drag) / .24, 0, 1)) ** 2, end = q.far * k - pull * back, over = t < hit ? 0 : 10 * Math.exp(-(t - hit) * 14) * Math.sin((t - hit) * 60), gap = 36, n = Math.floor((q.far - 60) / gap), snap = t - .98;
        /* slack while it flies, a wave runs through it, tight as soon as it pulls */
        const loose = t < drag ? 26 * (1 - clamp((t - hit) / .2, 0, 1) * .55) : 8 * Math.exp(-(t - drag) * 12), wave = x => loose * Math.sin(x / 46 - t * 34) * Math.sin(Math.PI * clamp(x / Math.max(60, end), 0, 1));
        if (t < .05) return;
        const g = dice(q.seed), hx = end - 56 + over;
        for (let i = 0; i < n; i++) {
          const x = hx - 26 - i * gap; if (x < 34) break;
          const y = wave(x), a = Math.atan2(wave(x + 6) - wave(x - 6), 12), odd = i % 2;
          let W = { x, y, a, s: 1 }, C = q.C;
          if (snap > 0) { const u = Math.max(0, snap - i * .012), z = q.C[2] + g(60, 200) * u - 1000 * u * u, v = g(-110, 110), s = clamp(1 - (u - .22) / .25, 0, 1), P = spot(q.C, q.b, x, y); C = [P[0] + v * u, P[1] + v * .4 * u, Math.max(6, z)]; W = { x: 0, y: 0, a: a + g(-7, 7) * Math.min(u, .35), s }; if (s <= 0) continue; }
          put(C, q.b, odd ? EDGE : LINK, D.C.GHOST, { ...W, s: W.s * 1.02 });
          /* the pull runs through the links as light */
          const glow = t > hit && t < hit + .5 && Math.abs(x - (end - (t - hit) * 1900)) < 90;
          put(C, q.b, odd ? EDGETOP : LINKTOP, glow ? D.C.CORE : odd ? D.C.DEEP : D.C.LIT, W);
        }
        const z = clamp(snap / .3, 0, 1);
        if (z < 1) { const W = { x: hx, y: wave(hx) - z * z * 90, a: -z * .8 + (t < hit ? .18 * Math.sin(t * 30) : 0), s: 1.12 * (1 - z ** 3) }; if (t > hit && t < hit + .3) behind(spot(q.C, q.b, hx + 70, -40), 130, .7 * (1 - (t - hit) / .3)); put(q.C, q.b, EYE, D.C.GHOST, W); put(q.C, q.b, HOOK, D.C.GHOST, W); put(q.C, q.b, HOOKLIT, D.C.DEEP, W); put(q.C, q.b, HOOKLIT, D.C.LIT, { ...W, x: W.x + 9, y: W.y - 1, s: W.s * .93, sy: .99 }); put(q.C, q.b, BARB, t > hit && t < hit + .12 ? D.C.CORE : D.C.LIT, W); }
        const u = t - hit; if (u > 0 && u < .4) for (let i = 0; i < 9; i++) { const a = g(1.9, 4.4), c = u / g(.18, .4); if (c < 1) put(q.C, q.b, SPLINT, i % 2 ? D.C.CORE : D.C.LIT, { x: q.far - 30 + Math.cos(a) * 420 * u, y: -30 + Math.sin(a) * 420 * u, a, s: g(.6, 1.2) * (1 - c * c) }); }
      }, { color: 't chains' });
    }
  }, {
    key: 'bullets',
    name: 'Bullets and muzzle flash',
    say: 'Three shots, the last one heavy. Every flash has its own shape, and the empty cases hop over the street.',
    style: 2,
    far: 400,
    lasts: 1.3,
    pic: .35,
    play(S) {
      S.move('q', .04);
      const shots = [[.04, 8, .75], [.17, -8, .82], [.33, 0, .95]];
      S.play({ ...S.me, z: 88 }, 1.3, (q, t) => {
        const muzzle = 74, g = dice(q.seed);
        for (const [i, [at, side, size]] of shots.entries()) {
          const f = t - at; if (f < 0) continue;
          /* the bullet: a slug with torn air behind it */
          const x = muzzle + 60 + f * 3600, end = q.far;
          if (x < end + 40) put(q.C, q.b, TRACER, D.C.LIT, { x: Math.min(x, end), y: side, s: size * 1.15, sy: 1.1 }), put(q.C, q.b, TRACER, D.C.CORE, { x: Math.min(x, end) + 4, y: side, s: size, sx: .8, sy: .6 });
          /* the flash: there at once, one breath of stillness, then it thins out along the barrel */
          const z = leave(f, .035, i === 2 ? .17 : .11), F = FLASHES[i], W = { x: muzzle, y: side, s: size * (.8 + .3 * out(f / .05)), sx: 1 + z * .2 };
          if (z < 1) { behind(spot(q.C, q.b, muzzle + 50, side), 130 * size, .7 * (1 - z)); eaten(q.C, q.b, F, D.C.DEEP, q, z, W, 170); eaten(q.C, q.b, F, D.C.LIT, q, z, { ...W, x: muzzle + 2, sx: W.sx * .8, sy: .74 }, 170); eaten(q.C, q.b, F, D.C.CORE, q, z * 1.3, { ...W, x: muzzle + 3, sx: W.sx * .56, sy: .44 }, 170); }
          /* what it does on the other side */
          const h = f - (end - muzzle - 60) / 3600, y = leave(h, .05, .26);
          if (h > 0 && y < 1) { const V = { x: end - 6, y: side, s: size * 1.05, sx: .75 + .4 * out(h / .1) }; eaten(q.C, q.w, PIERCE[i], D.C.DEEP, q, y, V, 130); eaten(q.C, q.w, PIERCE[i], D.C.CORE, q, y * 1.2, { ...V, x: V.x + 4, sx: V.sx * .6, sy: .55 }, 130); }
          /* the case: out to the side, one hop, and it lies still */
          const u = f - .02, P = spot(q.M, q.f, 40, 10), out1 = [P[0] - q.dx * 60 * Math.min(u, .7) + g(60, 120) * (i - .8) * Math.min(u, .7), P[1] - 90 * Math.min(u, .7) - q.dy * 40 * Math.min(u, .7)], hop = u < .42 ? 78 + 330 * u - 1230 * u * u : u < .7 ? 140 * (u - .42) - 500 * (u - .42) ** 2 : 0;
          if (u > 0) { const C = [...out1, Math.max(6, hop)], W2 = { a: g(0, 6) + 17 * Math.min(u, .7), s: 1.15 }, al = clamp((1.25 - t) / .25, 0, 1); put(C, CARD, CASE, '#a8671f', W2, al); put(C, CARD, CASE, '#f3c25e', { ...W2, sy: .45 }, al); }
        }
        const s = t - .42; if (s > 0) { const k = clamp(s / .75, 0, 1); put(spot(q.C, q.b, muzzle - 8, 0), CARD, shape(through(WISP, [0, .3, .75], s)), '#c9c0bb', { s: 1.1, sx: 1 - k ** 2 }); }
      }, { color: 't bullets' });
      S.at(.45, () => S.shove(40, .14));
    }
  }, {
    key: 'rockets',
    name: 'Explosives and rockets',
    say: 'A stubby rocket wobbles over and blows up into one big lump of fire beside a small torn one, with legs along the street.',
    style: 2,
    far: 420,
    lasts: 1.9,
    pic: .62,
    play(S) {
      S.move('q', .06);
      const land = .46, way1 = t => clamp((t - .05) / (land - .05), 0, 1) ** 1.6, sway = k => 34 * Math.sin(k * 11) * (1 - k * .7);
      S.play({ ...S.me, z: 90 }, 1.5, (q, t) => {
        const k = way1(t), L = q.far - 50, at = s => [50 + (L - 50) * s, sway(s)];
        if (t > .05) {
          /* its smoke, thin at the rocket and lumpy behind. It is eaten from the back */
          const s0 = leave(t, .3, 1.35), s1 = Math.max(s0, k - .12), w = s => (8 + 17 * clamp((k - s) * 2.4, 0, 1)) * (.7 + .5 * Math.abs(Math.sin(s * 17 + 1))) * clamp((s - s0) * 9, 0, 1) * clamp((s1 - s) * 30 + .2, 0, 1) * (1 - .8 * leave(t, .7, 1.4));
          if (s1 - s0 > .02) { D.K.air.fill(3, q.C, q.b, band(at, w, w, s0, s1, 60), '#6f6467'); D.K.air.fill(4, q.C, q.b, band(at, s => w(s) * .8, s => w(s) * .05, s0, s1, 60), '#b7aaa4'); }
        }
        if (t < land) { const [x, y] = at(k), [x2, y2] = at(Math.min(1, k + .02)), W = { x, y, a: Math.atan2(y2 - y, x2 - x + .1), s: 1.05 }; put(q.C, q.b, JET, D.C.LIT, { ...W, sx: Math.floor(t * 30) % 2 ? 1 : .8 }); put(q.C, q.b, JET, D.C.CORE, { ...W, x: W.x - 12, sx: .7, sy: .55 }); put(q.C, q.b, FINS, D.C.GHOST, W); put(q.C, q.b, ROCKET, '#566155', W); put(q.C, q.b, SHINE, '#a5b096', W); put(q.C, q.b, NOSE, D.C.DEEP, W); }
      }, { color: 't rockets' });
      S.at(land, () => S.shove(70, .3));
      S.play({ ...S.foe, area: 190 }, 1.4, (q, t) => {
        const m = q.dx < -.02 ? -1 : 1, C = [q.x, q.y, 8], S0 = shape(through(BOOM, [0, .08, .7], t)), W = { sx: m, s: .86 };
        behind([q.x, q.y, 90], 300, .8 * clamp(1 - t / .4, 0, 1));
        D.light(q.x, q.y, 90, 420, 2.4 * clamp(1 - t / .4, 0, 1));
        /* dark smoke in the same drawing, eaten later than the fire in front of it */
        /* the fire is swallowed first, by the holes that open where it is hottest, and the dark smoke behind it after that */
        eaten(C, STAND, S0, D.C.GHOST, { seed: q.seed + 7 }, Math.max(.001, leave(t, .42, 1.15)), { ...W, x: -10 * m, y: 6 + 46 * t * t }, 300);
        const z = Math.max(.001, leave(t, .16, .62));
        eaten(C, STAND, S0, D.C.DEEP, q, z, W, 300); eaten(C, STAND, CAP, D.C.LIT, q, z * 1.2, { ...W, x: -9 * m, y: 7 }, 300); eaten(C, STAND, FOLD, D.C.LIT, q, z * .9, { ...W, s: W.s * out(t / .07) }, 300); eaten(C, STAND, FOLDHOT, D.C.CORE, q, z * 1.25, { ...W, s: W.s * out(t / .05) }, 300);
        thrown([q.x, q.y, 50], t, 14, q.seed, (g, i) => ({ a: g(0, TAU), v: g(160, 520), up: g(160, 620), life: g(.4, .85), s: g(.7, 1.6), S: i % 3 ? STONE : SPLINT, c: [D.C.LIT, D.C.GHOST, D.C.DEEP][i % 3] }));
      }, { color: 't rockets', under: true, wait: land });
    }
  }, {
    key: 'hextech',
    name: 'Hextech',
    say: 'Brass claws rise out of the street and hold a cut gem, it turns like a lock and lets go down through the middle.',
    style: 5,
    lasts: 2.1,
    pic: .72,
    play(S) {
      S.move('q', .1);
      S.play({ ...S.foe, area: 150 }, 2.1, (q, t) => {
        const H = D.K.hot, shut = leave(t, 1.45, 1.95), up = pop(t - .08, .06) * (1 - shut), G = [q.x, q.y, 5];
        /* it turns a sixth at a time, with a small rebound */
        const step = Math.floor(clamp((t - .2) / .16, 0, 4)), turn = (step + (step < 4 && t > .2 ? pop((t - .2) - step * .16, .03) : 0)) * TAU / 12, fire = t - .95, grow = out(t / .14) * (1 - shut);
        if (grow > .02) {
          floor(G, GROUND, HEXRING, BRASS[0], { s: grow * 1.05, a: turn });
          floor(G, GROUND, HEXRING, BRASS[1], { s: grow, a: turn });
          for (let i = 0; i < 6; i++) floor(G, GROUND, NOTCH, i % 2 ? BRASS[1] : BRASS[2], { s: grow, a: turn + i * TAU / 6 });
          H.fill(3, G, GROUND, HEXIN, D.C.LIT, 1, { s: grow, a: -turn * 2 });
          if (fire > 0 && fire < .4) H.fill(2, G, GROUND, shape(six(130)), fire < .07 ? D.C.CORE : D.C.DEEP, 1 - fire / .4, { a: turn });
        }
        const gem = [q.x, q.y, 222 + 8 * Math.sin(t * 5) - (fire > 0 ? 26 * Math.exp(-fire * 9) : 0)], power = clamp((t - .3) / .6, 0, 1) * (1 - clamp(fire / .35, 0, 1) * .7);
        for (const [x, y, m, s] of [[8, 104, 1, .98], [-118, -20, 1, 1.05], [118, -26, -1, 1.05]]) {
          if (up <= .02) continue;
          const C = [q.x + x, q.y + y, 3], f = () => { const W = { sx: m * s * (x === 8 ? .8 : 1), sy: up * s, a: -m * .12 * (1 - up) }; put(C, STAND, CLAW, BRASS[0], W); put(C, STAND, CLAWLIT, BRASS[1], W); put(C, STAND, CLAWJOINT, BRASS[2], W); };
          y > 0 ? D.under(f) : f();
          /* sparks from the tip of the claw to the gem */
          if (power > .1 && Math.floor(t * 18 + x) % 3) { const tip = spot(C, STAND, 36 * m * s, 212 * up * s), g = dice(Math.floor(t * 18) + x), dx = gem[0] - tip[0], dy = (gem[1] - tip[1]) * D.UP[1] + (gem[2] - tip[2]) * D.UP[2]; H.strip(4, tip, CARD, [0, .3, .62, 1].map((k, i) => [dx * k + (i % 3 ? g(-15, 15) : 0), dy * k + (i % 3 ? g(-15, 15) : 0), i === 1 ? 6 : 1.5]), D.C.LIT, 1); }
        }
        if (up > .3) { const W = { s: 1.02 * up * (1 + .12 * power), sx: .55 + .45 * Math.abs(Math.cos(turn * 3)) }; H.round(1, gem, CARD, 120, D.C.DEEP, .5 * power * up, D.GLOW); H.fill(5, gem, CARD, GEM, D.C.LIT, 1, W); H.fill(5, gem, CARD, GEMSIDE, D.C.DEEP, 1, W); H.fill(5, gem, CARD, GEMTOP, D.C.CORE, 1, W); }
        if (fire > 0 && fire < .3) { const z = leave(fire, .08, .3), W = { sx: 1 - z, sy: .86 }; D.light(q.x, q.y, 80, 380, 2.2 * (1 - z)); H.fill(3, G, STAND, DROP, D.C.DEEP, 1, { ...W, sx: 1.35 * W.sx }); H.fill(3, G, STAND, DROP, D.C.LIT, 1, W); H.fill(4, G, STAND, DROP, D.C.CORE, 1, { ...W, sx: .5 * W.sx }); }
      }, { color: 't hextech' });
    }
  }, {
    key: 'lasers',
    name: 'Lasers and beams',
    say: 'A shutter closes, then a beam shoots out with the head of a bird in front and a loose ribbon wound round it.',
    style: 5,
    far: 340,
    lasts: 1.6,
    pic: .46,
    play(S) {
      S.move('q', .34);
      S.play({ ...S.me, z: 92 }, 1.6, (q, t) => {
        const H = D.K.hot, f = t - .34, from = 64, end = q.far + 150;
        /* the shutter: three blades that turn shut in front of the hand */
        if (f < .06) { const k = out(t / .3), P = spot(q.C, q.b, from, 0); for (let i = 0; i < 3; i++) { const W = { a: i * TAU / 3 + k * 2.4, s: mix(2.1, .7, k) * clamp(t / .06, 0, 1) }; H.fill(3, P, CARD, SHUTTER, D.C.DEEP, 1, W); H.fill(4, P, CARD, SHUTTER, D.C.LIT, 1, { ...W, s: W.s * .74 }); } H.round(0, P, CARD, 110 * k, D.C.DEEP, .6 * k, D.GLOW); H.round(5, P, CARD, 13 * k ** 3, D.C.CORE); }
        if (f < 0) return;
        const x = from + (end - from) * out(f / .13, 2), z = leave(f, .32, .66), body = (1 - z) * (f < .1 ? 1.35 - 3.5 * f : 1 + .1 * Math.sin(t * 70));
        /* the street under it glows for a while */
        const S0 = spot([q.x, q.y, 5], q.f, 0, 0), hot = clamp(1 - (f - .3) / .9, 0, 1), scar = band(s => [mix(from + 20, x, s), 5 * Math.sin(s * 19)], s => 9 * Math.sin(Math.PI * s) ** .3 * (1 - .4 * steps(s, 11, 2)), s => 7 * Math.sin(Math.PI * s) ** .3 * (1 - .5 * steps(s, 7, 4)), 0, 1, 44);
        floor(S0, q.f, scar, '#3a2228', null, clamp((1.6 - t) / .3, 0, 1)); if (hot > 0) floor(S0, q.f, scar, D.C.LIT, { sy: .5 * hot });
        if (z >= 1) return;
        const mid = s => [mix(from, x - 110, s), 0], torn = (w, n, seed) => s => w * body * (.8 + .5 * steps(s, n, seed));
        H.beam(0, q.C, q.b, from, x, 70 * body, D.C.DEEP, .6); H.beam(0, q.C, q.b, x, from - 30, 88 * body, D.C.DEEP, .3);
        /* the ribbon, behind the core and in front of it by turns */
        const wind = s => [mix(from, x - 150, s), 46 * Math.sin(s * 12 - t * 16) * Math.sin(Math.PI * Math.min(1, s * 1.25)) ** .6 * (1 + z)], thick = s => 11 * (1 - z) * Math.abs(Math.cos(s * 12 - t * 16)) + 2;
        H.fill(1, q.C, q.b, band(wind, thick, thick, 0, 1, 70), D.C.DEEP, .8);
        H.fill(3, q.C, q.b, band(mid, torn(19, 9, 3), torn(16, 7, 6), 0, 1, 60), D.C.DEEP);
        H.fill(4, q.C, q.b, band(mid, torn(11, 13, 8), torn(11, 6, 2), 0, 1, 60), D.C.LIT);
        H.fill(5, q.C, q.b, band(mid, () => 5.5 * body, () => 5.5 * body, 0, 1, 2), D.C.CORE);
        const jaw = 1 + .07 * Math.sin(t * 44), W = { x: x - 40, s: .92 * (1 - z * .4), sy: jaw * (1 - z) * (f < .12 ? .8 : 1), sx: f < .12 ? 1.25 : 1 };
        H.fill(5, q.C, q.b, BEAK, D.C.DEEP, 1, W); H.fill(5, q.C, q.b, BEAKLIT, D.C.LIT, 1, W); H.fill(6, q.C, q.b, BEAKHOT, D.C.CORE, 1, W); H.fill(7, q.C, q.b, BROW, D.C.DEEP, 1, W);
        D.light(q.ex, q.ey, 80, 380, 2 * (1 - z));
        const g = dice(q.seed); for (let i = 0; i < 12; i++) { const u = f - .12 - i * .03, k = u / .22, a = g(-1, 1); if (k > 0 && k < 1 && z < .8) H.fill(4, q.C, q.w, SPLINT, i % 2 ? D.C.LIT : D.C.CORE, 1, { x: q.far + Math.cos(a) * 420 * u, y: Math.sin(a) * 420 * u, a, s: g(.5, 1.1) * (1 - k) }); }
      }, { color: 't lasers' });
      S.at(.42, () => S.shove(60, .35));
    }
  }, {
    key: 'chemtech',
    name: 'Chemtech',
    say: 'A glass tank lands, its valve bursts, and gas shoots out while the level in the glass sinks.',
    style: 2,
    lasts: 2.2,
    pic: .66,
    play(S) {
      S.move('q', .08);
      const land = .28;
      S.play({ ...S.me, area: 0 }, 2.2, (q, t) => {
        const m = q.dx < -.02 ? -1 : 1, k = clamp((t - .05) / (land - .05), 0, 1), far = q.far - 150, C = [q.x + q.dx * far * k, q.y + q.dy * far * k, 4 + (1 - k) * 60 + 220 * k * (1 - k) * 2], f = t - land;
        if (t < .05) return;
        const g = dice(q.seed), shake = f > .16 && f < 1.1 ? .035 * Math.sin(t * 90) * (1.1 - f) : 0, end = leave(t, 1.6, 2.05), squash = f > 0 ? .16 * Math.exp(-f * 16) * Math.cos(f * 40) : 0, W = { a: k < 1 ? -m * (1 - k) * 5 : shake + .06 * m, s: .86, sx: 1 + squash, sy: (1 - squash) * (1 - end) }, w = o => ({ ...W, ...o });
        /* the gas: out of the spout toward the target. Every breath is another drawing, and it tears off at the spout first */
        for (const [i, [at, size, tilt]] of [[.18, 1.05, .02], [.42, .8, -.13], [.66, .6, .1]].entries()) {
          const u = f - at; if (u < 0 || u > .95) continue;
          const P = [C[0] + q.dx * 40, C[1] + q.dy * 40, 128], z = leave(u, .22, .9), V = { a: tilt, s: size }, cloud = shape(through(GAS, [0, .09, .9], u));
          /* pushed up on one side: the light lies on top, the deep color shows below */
          eaten(P, q.b, cloud, D.C.DEEP, { seed: q.seed + i }, z, V, 270); eaten(P, q.b, cloud, D.C.LIT, { seed: q.seed + i }, z * 1.1, { ...V, x: 14, y: 17 * size, sx: .9, sy: .76 }, 270);
          if (u < .5) eaten(P, q.b, cloud, D.C.CORE, { seed: q.seed + i }, z * 2, { ...V, x: 6, y: 14 * size, sx: .56, sy: .36 }, 270);
        }
        if (end < 1) {
          const full = 1 - .82 * clamp((f - .18) / .9, 0, 1), top = 30 + 108 * full, slosh = 7 * Math.sin(t * 22) * (f > .1 ? 1 : 1.6), side = m > 0 ? 1 : -1;
          put(C, STAND, GLASS, '#4f5f5a', w(), 1); put(C, STAND, shape([[-37, 28], [-37, top + slosh], [-6, top - slosh * .6], [37, top - slosh], [37, 28]]), D.C.DEEP, w()); put(C, STAND, shape([[-37, 28], [-37, top + slosh], [-6, top - slosh * .6], [6, top - 6], [-8, 28]]), D.C.LIT, w());
          for (let i = 0; i < 5; i++) { const h = (g() + t * g(.7, 1.6)) % 1, x = g(-26, 26); if (h * 108 < 108 * full - 8) put(C, STAND, CHIP, D.C.CORE, w({ x: Math.cos(W.a) * x * W.s - Math.sin(W.a) * (32 + h * 104) * W.s, y: (32 + h * 104) * W.s * W.sy, s: .34 })); }
          put(C, STAND, GLINT, '#dfe9d8', w(), 1);
          put(C, STAND, SPOUT, RUST[0], w({ sx: W.sx * side })); put(C, STAND, FOOT, RUST[0], w()); put(C, STAND, FOOT, RUST[1], w({ sx: W.sx * .8, sy: W.sy * .8 })); put(C, STAND, LID, RUST[1], w()); put(C, STAND, BAND, RUST[2], w());
          const off = f - .18; if (off < 0) put(C, STAND, VALVE, RUST[2], w({ y: f > 0 ? 3 * Math.sin(t * 100) : 0 })); else if (off < .6) put([C[0] - q.dx * 120 * off, C[1], 4], STAND, VALVE, RUST[2], { y: 420 * off - 700 * off * off, x: -m * 150 * off, a: off * 9 * m, s: .86 * (1 - (off / .6) ** 4) });
        }
        if (f > 0 && f < .5) thrown([C[0], C[1], 8], f, 8, q.seed, (r, i) => ({ a: r(0, TAU), v: r(80, 240), up: r(160, 380), life: r(.3, .5), s: r(.5, 1), S: STONE, c: i % 2 ? '#8a7f79' : RUST[1] }));
      }, { color: 't chemtech', under: true });
    }
  }, {
    key: 'gears',
    name: 'Gears and steam',
    say: 'Three cogwheels push up out of the street, bite into each other, turn in jerks and blow off steam.',
    style: 2,
    lasts: 2.2,
    pic: .7,
    play(S) {
      S.move('q', .1);
      S.play({ ...S.foe, area: 170 }, 2.2, (q, t) => {
        const down = leave(t, 1.55, 2.1), up = Math.min(pop(t - .04, .06), 1.12) * (1 - down), jerk = clamp((t - .16) / .22, 0, 6), n = Math.floor(jerk), turn = (n + (t > .16 && n < 6 ? Math.min(1.05, pop((jerk - n) * .22, .03)) : 0)) * TAU / 14;
        const wheel = (i, x, y, lift, a, thick) => {
          const G = COGS[i], C = [q.x + x, q.y + y, lift * up - (G.r + 30) * (1 - up)], W = { a };
          /* the thickness first, then the face, a lighter upper half and the hub */
          put(C, CARD, G.S, D.C.GHOST, { ...W, x: thick, y: -thick * .5 }); put(C, CARD, G.S, D.C.DEEP, { ...W, x: thick * .45, y: -thick * .2 }); put(C, CARD, G.S, D.C.LIT, W);
          for (let j = 0; j < G.n; j++) { const b = a + j / G.n * TAU, l = Math.sin(b + .5); if (l > .35) put(C, CARD, shape([[G.r - 9, -G.r * .2], [G.r - 9, G.r * .2], [G.r - 1, G.r * .19], [G.r - 1, -G.r * .19]]), D.C.CORE, { a: b }); }
          const h = Math.min(1, G.r / 62); put(C, CARD, HUB, D.C.GHOST, { ...W, s: h }); put(C, CARD, HUBLIT, D.C.CORE, { ...W, s: h });
        };
        const puff = (x, y, at, size, tilt) => { const u = t - at; if (u < 0 || u > .95) return; const C = [q.x + x, q.y + y, 12], z = leave(u, .25, .95), W = { a: tilt, s: size }, S0 = shape(through(STEAM, [0, .1, .95], u)), Q = { seed: q.seed + at }; eaten(C, STAND, S0, '#a79e9c', Q, z, W, 230); eaten(C, STAND, S0, '#e6e2dc', Q, z * 1.1, { ...W, x: -8 * size, y: 9 * size, sx: .76, sy: .93 }, 230); };
        if (down < 1) { wheel(0, -46, 46, 60, turn, 14); }
        puff(72, 20, .4, .9, -.16); puff(-150, 10, .84, .72, .2); puff(132, -20, 1.06, .58, -.34);
        /* the small one turns the other way, with its teeth in the gaps of the big one */
        if (down < 1) { wheel(1, 122, 40, 14, -turn * 14 / 9 + .2, 11); wheel(2, -212, 34, 34, -turn * 14 / 6 + .5, 8); }
        for (let i = 0; i < 6; i++) { const u = t - .16 - i * .22; if (u > 0 && u < .22) { const g = dice(q.seed + i); for (let j = 0; j < 5; j++) { const a = g(.2, 2.4), k = u / g(.12, .22); if (k < 1) put([q.x + 66, q.y + 38, 62], CARD, SPLINT, j % 2 ? '#ffb84d' : D.C.CORE, { x: Math.cos(a) * 460 * u, y: Math.sin(a) * 460 * u, a, s: g(.4, .8) * (1 - k * k) }); } } }
        if (t < .5) thrown([q.x, q.y + 30, 8], t, 12, q.seed, (g, i) => ({ a: g(0, TAU), v: g(90, 260), up: g(200, 460), life: g(.35, .5), s: g(.6, 1.4), S: STONE, c: i % 2 ? '#8a7f79' : '#5d5452' }));
      }, { color: 't gears' });
    }
  }, {
    key: 'music',
    name: 'Music and sound waves',
    say: 'A sound as you see it on a recorder: a row of bars swells with every beat and runs into the target.',
    style: 2,
    lasts: 1.9,
    pic: .62,
    play(S) {
      S.move('q', .06);
      const BEATS = [[.04, .7], [.3, .95], [.56, 1.25]], speed = 760;
      S.play({ ...S.me, z: 84 }, 1.9, (q, t) => {
        const from = 52, gap = 15, n = Math.floor((q.far + 90 - from) / gap), shown = out(t / .3) * n, quiet = leave(t, 1.1, 1.6);
        for (let i = 0; i < n; i++) {
          if (i > shown) break;
          const x = from + i * gap; let h = 0, top = 0;
          /* each beat is a loud front and a tail that dies out, so the row is steep on one side */
          for (const [at, loud] of BEATS) { const d = (t - at) * speed - (x - from); if (d > -26 && t > at) { const v = loud * (d < 0 ? 1 + d / 26 : Math.exp(-d / 74)); h += v; top = Math.max(top, v); } }
          const voice = .45 + .55 * Math.abs(Math.sin(i * 2.4) * Math.cos(i * .7 + 1)), up = (5 + 142 * Math.min(1.25, h) * voice) * (1 - quiet), low = up * (.62 + .2 * Math.sin(i * 1.7)), cut = Math.min(4, up * .4), w = 4.6;
          if (quiet > i / n * .9 + .08) continue;
          put(q.C, q.b, shape([[x - w, -low + cut], [x - w, up - cut], [x + w, up], [x + w, -low]]), top > .1 ? D.C.DEEP : D.C.GHOST);
          if (top > .12) put(q.C, q.b, shape([[x - w, -low * .66 + cut], [x - w, up * .7 - cut], [x + w, up * .76], [x + w, -low * .6]]), D.C.LIT);
          if (top > .5) put(q.C, q.b, shape([[x - w, -low * .28], [x - w, up * .36 - cut], [x + w, up * .42], [x + w, -low * .24]]), D.C.CORE);
        }
        /* where a beat arrives, notes are knocked loose */
        for (const [j, [at, loud]] of BEATS.entries()) for (let i = 0; i < (j === 2 ? 2 : 1); i++) { const u = t - at - (q.far - from) / speed - i * .05, k = u / .85, g = dice(q.seed + j * 5 + i); if (k <= 0 || k >= 1) continue; const a = g(.5, 2.6), r = 40 + 130 * out(k, 2), W = { x: Math.cos(a) * r, y: 40 + Math.sin(a) * r * .9, a: .35 * Math.sin(u * 9 + i) - .1, s: loud * .72 * pop(u, .04) * (1 - leave(k, .6, 1)) }, N = (i + j) % 2 ? NOTES : NOTE; put([q.ex, q.ey, 90], CARD, N, j === 2 ? D.C.CORE : D.C.LIT, W); }
      }, { color: 't music' });
      for (const [at] of BEATS) S.at(at + 280 / speed, () => S.shove(16, .1));
    }
  }, {
    key: 'ink',
    name: 'Ink and paint',
    say: 'One long stroke of a dry brush, a crown of ink where it runs through the target, and the red stamp of the painter.',
    style: 2,
    lasts: 2.3,
    pic: .86,
    play(S) {
      S.move('q', .1);
      S.play({ ...S.me, area: 0 }, 2.3, (q, t) => {
        const f = t - .08, s1 = out(f / .34, 2.2), fade = clamp((2.3 - t) / .5, 0, 1), C = [q.x, q.y, 5]; if (f <= 0) return;
        const wide = s => 46 * (.72 + .5 * Math.sin(s * 3.6 + .5)) * clamp(s * 22, .3, 1);
        const body = Math.min(s1, .74);
        /* the wet part, then the hairs of the brush letting go one after another */
        floor(C, q.f, band(stroke, s => wide(s) * (1 - .18 * steps(s, 9, 2)), s => wide(s) * (1 - .3 * steps(s, 7, 6)), 0, body, 50), D.C.GHOST, null, fade);
        for (const [o, w, end] of [[-.86, .1, .86], [-.56, .16, .97], [-.2, .11, .82], [.08, .17, 1], [.44, .13, .9], [.74, .15, .95], [.95, .06, .8]]) if (s1 > .5) floor(C, q.f, band(s => { const p = stroke(s), p1 = stroke(s + .01), a = Math.atan2(p1[1] - p[1], p1[0] - p[0]); return [p[0] - Math.sin(a) * wide(.74) * o, p[1] + Math.cos(a) * wide(.74) * o]; }, s => wide(.74) * w * clamp((end - s) * 7, 0, 1), s => wide(.74) * w * clamp((end - s) * 9, 0, 1), .52, Math.max(.53, Math.min(s1, end)), 22), D.C.GHOST, null, fade);
        /* where the brush ran dry, and a wet shine near its start */
        for (const [o, w, a, b, c] of [[.42, .16, .05, .5, D.C.DEEP], [.62, .07, .12, .66, D.C.LIT], [-.3, .05, .3, .7, D.C.DEEP], [-.62, .06, .42, .72, D.C.LIT], [.1, .035, .44, .73, D.C.LIT]]) if (s1 > a + .04) floor(C, q.f, band(s => { const p = stroke(s), p1 = stroke(s + .01), n = Math.atan2(p1[1] - p[1], p1[0] - p[0]); return [p[0] - Math.sin(n) * wide(s) * o, p[1] + Math.cos(n) * wide(s) * o]; }, (s, k) => wide(s) * w * Math.sin(Math.PI * k) ** .6, (s, k) => wide(s) * w * Math.sin(Math.PI * k) ** .6, a, Math.min(s1, b), 26), c, null, fade);
        const g = dice(q.seed); for (let i = 0; i < 7; i++) { const s = g(.1, .95), p = stroke(s), k = pop(f - .3 * s, .03); if (k > 0) floor(C, q.f, BLOT, D.C.GHOST, { x: p[0] + g(-20, 30), y: p[1] + (i % 2 ? 1 : -1) * g(62, 96), a: g(0, TAU), s: g(.25, .62) * k }, fade); }
      }, { color: 't ink' });
      S.play(S.foe, .75, (q, t) => { const m = q.dx < -.02 ? -1 : 1, z = leave(t, .16, .7), S0 = shape(through(INKED.slice(0, 3), [0, .07, .6], t)), W = { sx: m }, C = [q.x, q.y, 4]; eaten(C, STAND, S0, D.C.GHOST, q, z, W, 240); eaten(C, STAND, S0, D.C.DEEP, q, z, { x: 7 * m, sx: .7 * m, sy: .84 }, 240); eaten(C, STAND, S0, D.C.LIT, q, z * 1.2, { x: 15 * m, sx: .3 * m, sy: .66 }, 240); thrown([q.x, q.y, 60], t, 9, q.seed, (g, i) => ({ a: g(0, TAU), v: g(90, 300), up: g(180, 460), life: g(.4, .7), s: g(.2, .5), S: BLOT, c: i % 3 ? D.C.GHOST : D.C.DEEP })); }, { color: 't ink', under: true, wait: .22 });
      /* the stamp comes down hard beside the end of the stroke */
      S.play({ ...S.me, area: 0 }, 1.65, (q, t) => { const P = spot([q.x, q.y, 5], q.f, q.far + 96, -84), k = clamp(t / .1, 0, 1), fade = clamp((1.65 - t) / .5, 0, 1); if (k < 1) put([P[0], P[1], 200 * (1 - k)], GROUND, STAMP, '#c22a24', { s: 1.9 - .7 * k }); else { floor(P, GROUND, STAMP, '#c22a24', { s: 1.2, a: .05 }, fade); if (t < .22) floor(P, GROUND, STAMP, '#ff8a6b', { s: 1.2, a: .05 }); } }, { color: 't ink', wait: .65 });
    }
  }];
});
