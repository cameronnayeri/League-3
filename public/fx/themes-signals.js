'use strict';
/* The library of themes, group "Game signals". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   These tell a player what is going on, so each has to be plain at a glance. They are torn shapes full of energy, not pictures of things.
   Each bursts in at once, stands for a moment, and is then swallowed whole by growing circles: it never just gets smaller (layers() below).
   In the drawings x goes to the right and y up from the street, about as big as a champion (150 high) */
Themes.add('signals', D => {
  const { mix, out, clamp, dice, pop, leave, held, TAU, STAND, CARD, GROUND, shape, through, behind, spot, around, under } = D;
  /* a drawing in several flat colors, one inside the other. layers(q, z, 200, put => { put(C, b, S, color, where); ... }, [0, 100])
     z: 0 while it is whole, then up to 1 while growing circles engulf all of its colors together. hot and size: the middle of the drawing, and how far it is from there to its corners */
  const layers = (q, z, size, f, hot = [0, 0], from = true) => z < 1 && f((C, b, S, c, where) => z <= 0 ? D.K.top.fill(3, C, b, S, c, 1, where) : D.K.flame.fill(C, b, S, q.seed, z, { from, hot, size, where, heat: c === D.C.CORE ? -30 : c === D.C.LIT ? -20 : -10 }));
  /* a line with a width as a shape, so it can be eaten too */
  const ribbon = P => { const L = [], R = []; P.forEach(([x, y, w], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); return shape([...L, ...R]); };
  /* the same spot on the screen, but k nearer to the camera, for what lies over somebody */
  const near = (C, k = 110) => [C[0], C[1] - D.UP[2] * k, C[2] + D.UP[1] * k];
  /* where a spot in the world is on a drawing that stands at C */
  const onto = (C, x, y, z) => [x - C[0], (y - C[1]) * D.UP[1] + (z - C[2]) * D.UP[2]];
  /* pieces that fly off: one big, some medium, the rest small */
  const SCRAP = shape([[-13, -4], [-3, 9], [15, 3], [4, -8]]);
  const bits = (C, seed, t, n, { v = 220, up = 260, life = .5, s = 1, wide = Math.PI, a0 = Math.PI / 2, fall = 900 } = {}) => {
    const g = dice(seed);
    for (let i = 0; i < n; i++) {
      const a = a0 + g(-wide, wide), go = g(.35, 1) * v, k = t / (g(.6, 1) * life), h = g(.5, 1) * up, turn = g(-8, 8), m = (i ? [.45, 1, .55, .35, .8][i % 5] : 2) * s;
      if (t > 0 && k < 1) D.K.top.fill(6, spot(C, CARD, Math.cos(a) * go * t, Math.sin(a) * go * t + h * t - fall * t * t), CARD, SCRAP, [D.C.LIT, D.C.DEEP, D.C.CORE][i % 3], 1, { a: turn * t + i, s: m * (1 - k * k) });
    }
  };
  /* somebody's size, for as long as f is running: 0 is gone. The rules set it again and again, so for that long they are kept from it */
  const sized = u => { const o = { v: 1 }; Object.defineProperty(u, 'sz', { configurable: true, enumerable: true, get: () => o.v, set() {} }); o.back = () => { delete u.sz; u.sz = 1; }; return o; };

  /* ---------- shield: a torn wall shoots up in front of you ---------- */
  D.palette('t shield', { DEEP: '#3358ad', LIT: '#8fbdf0', CORE: '#f4faff' });
  /* lit from one side: a dark face, a light one, and a bright sliver where the two meet */
  const WALL = shape([[-52, 6], [-98, 38], [-86, 118], [-116, 176], [-62, 160], [-44, 206], [-6, 184], [40, 246], [50, 188], [108, 200], [88, 128], [104, 58], [60, 18], [8, -14]]), WALL2 = shape([[-50, 10], [-94, 40], [-82, 118], [-106, 168], [-60, 152], [-43, 192], [-14, 172], [-30, 112], [-4, 74], [-26, 34], [2, -8]]), WALL3 = shape([[-14, 172], [-6, 176], [34, 228], [30, 172], [2, 118], [22, 78], [-4, 40], [8, 0], [-26, 34], [-4, 74], [-30, 112]]);
  const RIFT = shape([[44, 192], [14, 132], [28, 124], [-14, 72], [2, 66], [-24, 8], [18, 60], [6, 68], [44, 118], [30, 126]]);

  /* ---------- heal: a green glow and three wisps ---------- */
  D.palette('t heal', { DEEP: '#259447', LIT: '#9be35f', CORE: '#f8ffd6' });
  const PLUS = shape([[-5, 17], [6, 14], [5, 5], [18, 6], [15, -5], [5, -5], [7, -22], [-5, -19], [-5, -5], [-14, -4], [-15, 5], [-5, 5]]);
  /* three wisps: how far to the side, size, when */
  const WISP = shape([[-14, 0], [-22, 46, 1], [-6, 88, 1], [-24, 128, 1], [-10, 214], [4, 148, 1], [18, 118, 1], [10, 84, 1], [16, 44, 1], [8, 0]]), WISP2 = shape([[-8, 12], [-13, 46, 1], [2, 88, 1], [-13, 130, 1], [-9, 172], [6, 122, 1], [9, 92, 1], [5, 48, 1], [2, 12]]), WISPS = [[-46, 1.12, 0], [54, .74, .07], [18, .46, .13]];

  /* ---------- speed: arrows on the road, and a torn tail ---------- */
  D.palette('t speed', { DEEP: '#0b7f98', LIT: '#37dccf', CORE: '#f1fffb' });
  const ARROW = shape([[-58, 104], [-8, 92], [74, 4], [4, -78], [-52, -98], [-34, -66], [-46, -58], [16, 2], [-20, 48], [-8, 56]]), ARROWIN = shape([[-20, 84], [-8, 80], [58, 5], [30, 2], [-2, 46], [8, 54]]);
  const TAIL = [
    [[20, 0], [6, 30], [-20, 34], [-44, 26], [-50, 14], [-40, 8], [-58, 0], [-44, -10], [-52, -22], [-24, -34], [6, -28]],
    [[26, 2], [4, 42], [-90, 40], [-250, 52], [-150, 22], [-120, 12], [-330, -4], [-130, -16], [-210, -44], [-70, -40], [4, -36]],
    [[22, 2], [0, 40], [-110, 30], [-320, 44], [-190, 16], [-90, 4], [-400, -14], [-150, -18], [-250, -48], [-80, -32], [2, -34]],
    [[14, 0], [-6, 20], [-60, 16], [-200, 32], [-110, 10], [-60, 2], [-230, -12], [-90, -10], [-130, -32], [-50, -18], [-4, -16]],
    [[4, 0], [-6, 4], [-30, 4], [-70, 10], [-44, 3], [-30, 0], [-90, -4], [-40, -4], [-50, -9], [-24, -5], [-4, -3]]].map(P => P.map((p, i) => [1, 2, 9, 10].includes(i) ? [...p, 1] : p));

  /* ---------- stun: a fat spiral turns over a dizzy head ---------- */
  D.palette('t stun', { DEEP: '#c9780a', LIT: '#ffd23c', CORE: '#fffbe0' });
  const KNOCK = shape([[-150, 24], [-64, 30], [-26, 58], [-8, 40], [22, 44], [74, 10], [36, 4], [52, -34], [4, -18], [-14, -36], [-26, -10], [-70, 2]]), KNOCKIN = shape([[-84, 19], [-40, 22], [-18, 38], [4, 26], [34, 14], [10, 2], [12, -10], [-20, -4], [-34, 8]]);
  /* the spiral from its middle to its loose end, n turns, pressed flat because it lies over the head. It is far thicker on one side */
  const coil = (turn, r, n, w, p) => Array.from({ length: 49 }, (_, i) => { const f = i / 48, a = turn + f * n * TAU, R = r * (.07 + .93 * f ** .9), W = w * (.35 + .8 * Math.sin(Math.PI * f) ** .8 * (.6 + .4 * Math.cos(a))) * Math.min(1, f * 9) * Math.min(1, (1 - f) * 5); return [Math.cos(a) * R * p, Math.sin(a) * R * .54 * p, Math.max(.4, W)]; });

  /* ---------- slow: feet stuck, every step pulls long strands ---------- */
  D.palette('t slow', { DEEP: '#4a55a8', LIT: '#8f9fe6', CORE: '#e6ebff' });
  const MIRE = shape([[-168, 8], [-120, 34, 1], [-138, 66], [-74, 58, 1], [-40, 98], [-6, 70, 1], [52, 84], [60, 58, 1], [132, 62], [112, 30, 1], [172, -2], [116, -20, 1], [140, -64], [62, -56, 1], [28, -70, 1], [-26, -116], [-44, -70, 1], [-112, -78], [-94, -40, 1], [-150, -34], [-118, -8, 1]]), SKIN = shape([[-128, 14], [-92, 34, 1], [-64, 44, 1], [-38, 76], [-14, 56, 1], [-46, 38], [-56, 12, 1], [-96, 14, 1]]), SKIN2 = shape([[64, 40], [104, 48], [96, 20, 1], [128, 2], [90, 2, 1]]);

  /* ---------- root: four torn spikes stab across the feet, one far bigger than the others ---------- */
  D.palette('t root', { DEEP: '#8f3f1a', LIT: '#ef8a34', CORE: '#ffe6b8' });
  const SPIKE = shape([[0, -10], [-20, 58], [-12, 62], [-26, 132], [-54, 158], [-24, 160], [-32, 236], [-2, 178], [14, 250], [18, 160], [40, 146], [18, 128], [16, 70], [24, 60]]), SPIKE2 = shape([[0, 0], [-11, 60], [-5, 66], [-15, 134], [-8, 190], [2, 138], [10, 186], [9, 120], [7, 60], [13, 52]]), SPIKE3 = shape([[0, 6], [-5, 64], [-3, 120], [4, 76], [6, 40]]);
  /* [where its point goes in, how it leans, size, when] */
  const STABS = [[26, -34, .62, 1, 0], [-34, -20, -.5, .7, .07], [62, 34, 1.2, .56, .12], [-78, 20, -1.25, .42, .16]];

  /* ---------- stealth: a cloak falls empty, only footprints go on ---------- */
  D.palette('t stealth', { DEEP: '#3d3a72', LIT: '#7d7cc0', CORE: '#e2e0ff' });
  const soft = (P, sharp) => P.map((p, i) => sharp.includes(i) ? p : [...p, 1]);
  const CLOAK = [
      [[-60, 214], [-10, 228], [40, 196], [84, 176], [120, 130], [96, 104], [138, 52], [80, 84], [50, 62], [10, 96], [-30, 58], [-98, 88], [-74, 120], [-138, 138], [-96, 170], [-90, 204]],
      [[-6, 196], [30, 176], [38, 144], [36, 122], [62, 84], [66, 40], [84, -4], [44, 10], [18, -10], [-6, 6], [-34, -10], [-78, 0], [-60, 48], [-52, 92], [-36, 124], [-36, 164]],
      [[-2, 188], [28, 170], [36, 142], [38, 120], [58, 84], [68, 40], [78, -4], [44, 6], [18, -12], [-6, 4], [-34, -12], [-72, 0], [-62, 48], [-50, 90], [-38, 122], [-36, 160]],
      [[-26, 112], [10, 104], [24, 78], [32, 58], [62, 46], [84, 22], [112, -4], [58, 6], [22, -12], [-10, 4], [-44, -10], [-104, 0], [-80, 26], [-56, 48], [-44, 64], [-48, 94]],
      [[-40, 30], [2, 34], [32, 18], [50, 26], [82, 12], [106, 8], [134, -4], [62, -4], [24, -16], [-14, -6], [-52, -16], [-122, -4], [-90, 10], [-72, 14], [-62, 18], [-56, 28]]].map(P => soft(P, [0, 6, 8, 10, 11])), CLOAKS = [0, .13, .24, .36, .46];
  const FOLDS = [
      [[-50, 204], [-6, 214], [20, 180], [-10, 150], [-60, 128], [-104, 144], [-80, 172]],
      [[-10, 184], [2, 172], [-14, 140], [-22, 90], [-38, 20], [-60, 8], [-40, 100]],
      [[-8, 178], [4, 168], [-12, 138], [-20, 90], [-34, 20], [-58, 8], [-40, 100]],
      [[-28, 102], [-8, 92], [-14, 62], [-30, 40], [-60, 12], [-84, 8], [-52, 58]],
      [[-38, 25], [-14, 24], [-20, 14], [-40, 4], [-70, 0], [-96, 0], [-58, 16]]].map(P => soft(P, [0, 4]));
  const FOOT = shape([[-17, -5, 1], [-14, 6, 1], [2, 7, 1], [18, 10, 1], [25, 2, 1], [18, -8, 1], [0, -6, 1]]);

  /* ---------- marks: three cuts are counted, the fourth goes across ---------- */
  D.palette('t marks', { DEEP: '#a80f3c', LIT: '#ff4f64', CORE: '#fff1ea' });
  const CUTS = [[[-12, 62], [8, 74], [16, 22], [10, -34], [-4, -72], [-13, -30], [-18, 16]], [[-8, 70], [12, 60], [14, 10], [4, -50], [-2, -64], [-16, -22], [-15, 30]], [[-14, 56], [4, 72], [17, 40], [12, -20], [2, -78], [-10, -40], [-19, 10]]].map(p => shape(p)), CUTIN = shape([[-2, 58], [4, 60], [7, 20], [1, -48], [-5, 10]]);
  const ACROSS = shape([[-104, -52], [-60, -14], [-8, 16], [58, 40], [118, 44], [84, 22], [94, 14], [30, 0], [-30, -24], [-52, -46]]), ACROSSIN = shape([[-70, -30], [-8, 6], [52, 28], [82, 30], [30, 10], [-30, -14]]);

  /* ---------- zone: a shutter on the street closes from the rim ---------- */
  D.palette('t zone', { DEEP: '#d62f12', LIT: '#ff8a3c', CORE: '#fff0cc' });
  /* the blades are not alike: where each one starts, as a share of the whole round */
  const BLADES = [0, .21, .3, .47, .72, .79, .91, 1];
  const FIN = shape([[-34, 0], [-52, 54, 1], [-40, 118, 1], [20, 208], [2, 140, 1], [6, 84, 1], [36, 0]]), FININ = shape([[-22, 4], [-36, 58, 1], [-26, 112, 1], [4, 168], [-10, 112, 1], [-8, 60, 1], [6, 4]]);

  /* ---------- transform: everything is pulled in, dark, and bursts out again as a burning mane ---------- */
  D.palette('t transform', { DEEP: '#b0461b', LIT: '#ffb13d', CORE: '#fffbe4', INK: '#46285c' });
  const MANE = shape([[-50, 2], [-126, 14], [-92, 46, 1], [-186, 92], [-104, 104, 1], [-88, 124, 1], [-158, 206], [-72, 176, 1], [-52, 196, 1], [-84, 318], [-6, 226, 1], [8, 206, 1], [22, 268], [48, 178, 1], [56, 160, 1], [98, 196], [84, 114, 1], [80, 90, 1], [122, 78], [84, 38, 1], [58, 2]]);
  const MANE2 = shape([[-36, 14], [-84, 40], [-58, 62, 1], [-120, 98], [-64, 108, 1], [-98, 172], [-42, 150, 1], [-52, 250], [-2, 186, 1], [18, 224], [32, 156, 1], [64, 162], [56, 104, 1], [80, 78], [54, 44, 1], [38, 12]]), MANE3 = shape([[-22, 30], [-48, 56], [-30, 74, 1], [-56, 118], [-22, 112, 1], [-20, 182], [6, 130, 1], [28, 134], [32, 84, 1], [24, 34]]);

  /* ---------- execute: one huge slanted edge comes down out of the sky ---------- */
  D.palette('t execute', { DEEP: '#8f0f24', LIT: '#e23a3f', CORE: '#fff2ec', INK: '#2b1a26' });
  const DROP = shape([[-8, 520], [20, 380], [14, 330], [44, 262], [34, 240], [82, 120], [70, 112], [122, -26], [48, 6], [-30, 34], [-108, 72], [-62, 128], [-72, 142], [-34, 226], [-42, 244], [-14, 340]]), DROP2 = shape([[-2, 420], [10, 300], [22, 236], [52, 120], [98, -8], [32, 22], [-34, 48], [-86, 72], [-40, 124], [-20, 216]]), DROP3 = shape([[2, 230], [18, 130], [84, 0], [20, 34], [-58, 64], [-16, 118]]);
  const SHEET = shape([[-250, 6], [-150, 20], [-96, 14], [-60, 30], [0, 18], [70, 26], [110, 12], [210, 10], [128, -4], [150, -16], [60, -12], [10, -26], [-40, -12], [-120, -18], [-90, -4]]), SHEETIN = shape([[-150, 6], [-60, 14], [70, 12], [120, 4], [50, -4], [-40, -4]]);

  /* ---------- silence: two torn jaws of dark snap shut on a loud voice ---------- */
  D.palette('t silence', { DEEP: '#33405c', LIT: '#7f95bd', CORE: '#fff0c0' });
  /* the voice: loud, and pressed flat */
  const SHOUT = [[[0, 5], [28, 16], [24, 27], [80, 50], [66, 32], [120, 34], [94, 17], [156, 2], [98, -10], [110, -28], [60, -21], [70, -42], [20, -17], [0, -6]], [[0, 3], [28, 5], [40, 6], [70, 7], [84, 5], [120, 6], [140, 3], [196, 0], [140, -4], [112, -6], [80, -5], [60, -7], [26, -5], [0, -3]]];
  const JAW = shape([[-92, 6], [-60, 4], [-46, -12], [-28, 5], [8, 2], [26, -20], [48, 4], [104, 8], [78, 34], [92, 44], [40, 60], [30, 96], [-2, 64], [-56, 74], [-50, 44], [-112, 40]]), JAW2 = shape([[-70, 14], [-24, 14], [10, 11], [50, 14], [74, 18], [40, 40], [2, 46], [-40, 48], [-34, 30]]);

  /* ---------- launch: the street bursts open under somebody and throws them up ---------- */
  D.palette('t launch', { DEEP: '#7a5a3c', LIT: '#d9b27c', CORE: '#fff4d6' });
  const HEAVE = shape([[-58, 0], [-128, 44], [-82, 48], [-104, 122], [-60, 98], [-46, 190], [-28, 178], [-4, 330], [16, 226], [30, 232], [42, 132], [82, 168], [70, 86], [124, 78], [76, 38], [100, 10], [54, 0]]), HEAVE2 = shape([[-40, 4], [-74, 42], [-48, 48], [-58, 86], [-34, 72], [-24, 146], [-14, 136], [0, 256], [12, 160], [20, 164], [28, 84], [48, 104], [44, 50], [66, 44], [38, 6]]), HEAVE3 = shape([[-20, 6], [-34, 40], [-18, 44], [-8, 98], [2, 172], [10, 96], [22, 48], [20, 6]]);

  /* ---------- sight: a blade of light sweeps the street until it finds somebody ---------- */
  D.palette('t sight', { DEEP: '#d88a1f', LIT: '#ffdc7a', CORE: '#fffbe6' });
  const GLARE = shape([[-30, 4], [-74, 60], [-46, 66], [-64, 150], [-30, 132], [-26, 210], [4, 158], [30, 296], [40, 160], [66, 182], [56, 96], [92, 84], [52, 44], [34, 2]]), GLARE2 = shape([[-18, 10], [-44, 58], [-26, 66], [-34, 116], [-12, 108], [4, 128], [26, 222], [30, 120], [44, 128], [36, 60], [22, 8]]);

  /* ---------- break: a hard shell is beaten off, a small piece, a medium one, and the big one ---------- */
  D.palette('t break', { DEEP: '#8a4a2c', LIT: '#e8a067', CORE: '#fff3dc' });
  /* [the piece, its light part, where it goes, which blow] */
  const SHELL = [
    [shape([[-6, 196], [22, 232], [30, 200], [62, 206], [50, 172], [18, 160]]), shape([[4, 194], [21, 214], [26, 190], [46, 192], [40, 176], [20, 170]]), [.5, 1.2], 0],
    [shape([[52, 166], [84, 176], [78, 146], [118, 132], [90, 104], [98, 58], [64, 24], [58, 72], [40, 88], [56, 118]]), shape([[64, 156], [70, 140], [98, 128], [80, 104], [84, 64], [70, 46], [68, 84], [56, 92], [68, 118]]), [1, .6], 1],
    [shape([[-10, 184], [-44, 208], [-50, 176], [-98, 174], [-80, 142], [-128, 104], [-90, 90], [-98, 40], [-56, 48], [-34, -4], [6, 14], [36, 8], [38, 74], [22, 94], [40, 132], [8, 148]]), shape([[-18, 166], [-40, 180], [-46, 160], [-74, 160], [-64, 134], [-98, 106], [-74, 98], [-76, 60], [-50, 66], [-42, 106], [-22, 128]]), [-.8, .3], 2]];

  /* ---------- rally: a torn streamer of fire shoots out of the street and catches the wind ---------- */
  D.palette('t rally', { DEEP: '#b06a12', LIT: '#f3b53a', CORE: '#fff4cf', INK: '#3a2a2c' });
  const STREAM = shape([[8, -4], [-10, 70, 1], [-14, 160, 1], [-34, 226], [-4, 262, 1], [40, 284, 1], [104, 272, 1], [204, 300], [148, 252, 1], [252, 238], [160, 222, 1], [196, 180], [112, 204, 1], [58, 196, 1], [26, 150, 1], [18, 70, 1]]), STREAM2 = shape([[6, 30], [-2, 110, 1], [-4, 190, 1], [10, 240, 1], [50, 262, 1], [110, 252, 1], [158, 264], [116, 238, 1], [180, 232], [104, 220, 1], [48, 216, 1], [18, 170, 1], [12, 90, 1]]), STREAM3 = shape([[4, 130], [4, 190, 1], [24, 232, 1], [58, 244, 1], [110, 238], [58, 230, 1], [22, 200, 1]]);

  return [{
    key: 'shield',
    name: 'Shields and barriers',
    say: 'A torn wall of light shoots up in front of you, stops a shot, cracks, and is eaten away.',
    style: 2,
    lasts: 1.6,
    pic: .3,
    play(S) {
      const HIT = .5, low = Math.max(0, -S.dy), away = 104 + 30 * low, m = S.dx < 0 ? -1 : 1, cast = { ...S.me, x: S.me.x + S.dx * away, y: S.me.y + S.dy * away }, gap = S.far - away;
      /* something comes flying at it from the other side */
      S.play({ ...S.foe, dx: -S.dx, dy: -S.dy }, HIT, (q, t) => { const k = clamp((t - .34) / (HIT - .34), 0, 1); if (k > 0) D.flat(D.K.top, spot(q.C, q.b, (gap - 10) * k, 0), q.b, [[-120 * k, 0, 0], [-60, 2, 5], [-8, 0, 13], [10, 0, 8], [24, 0, 0]].map(([x, y, h]) => [x, y, h, h]), { lead: .9 }); }, { color: 'ember' });
      S.play(cast, 1.6, (q, t) => {
        const p = pop(t, .05), hit = t - HIT, push = hit > 0 ? Math.exp(-hit * 10) * Math.cos(hit * 30) : 0, z = clamp((t - .92) / .6, 0, 1), flash = hit > 0 && hit < .06, C = [q.x - S.dx * 18 * push, q.y - S.dy * 18 * push, 4], o = { s: .8 - .18 * low, sx: m * (1.6 - .6 * Math.min(1.1, p)), sy: p * (1 - .1 * push), a: -m * (.05 + .16 * push) };
        behind([q.x, q.y, 100], 200, .6 * (1 - clamp((t - .9) / .5, 0, 1)));
        layers(q, z, 170, put => {
          put(C, STAND, WALL, flash ? D.C.LIT : D.C.DEEP, o);
          put(C, STAND, WALL2, flash ? D.C.CORE : D.C.LIT, o);
          if (hit < 0) put(C, STAND, WALL3, D.C.CORE, o);
          else if (!flash) put(C, STAND, RIFT, D.C.DEEP, o);
        }, [0, 125]);
        if (hit > 0) bits([q.x, q.y, 110], q.seed, hit, 11, { v: 380, up: 160, life: .5, wide: .9, a0: Math.atan2(S.dy, S.dx) });
      }, { color: 't shield', under: S.dy > .3 });
    }
  }, {
    key: 'heal',
    name: 'Heals',
    say: 'A green glow, three wisps that curl up behind you, and a few small crosses.',
    style: 2,
    lasts: 1.5,
    pic: .34,
    play(S) {
      S.play({ ...S.me }, 1.5, (q, t) => {
        /* first of all a green glow, and only a little drawn on top of it */
        under(() => {
          const k = 1 - clamp((t - .5) / .9, 0, 1);
          behind([q.x, q.y, 80], 210 * pop(t, .06), k);
          behind([q.x, q.y, 30], 130 * pop(t, .06), k);
          for (const [i, [x, s, late]] of WISPS.entries()) { const p = pop(t - late, .07); if (p > 0) layers(q, clamp((t - .5 - late) / .55, 0, 1), 110, put => { const o = { s, sy: p, sx: i % 2 ? -1 : 1, bend: v => [v[0] + 7 * Math.sin(v[1] * .03 - t * 6), v[1]] }, C = [q.x + x, q.y + 16, 6 + 26 * out(t / 1.2)]; put(C, STAND, WISP, D.C.LIT, o); put(C, STAND, WISP2, D.C.CORE, o); }, [0, 105], [0, -1]); }
        });
        for (let i = 0; i < 6; i++) {
          const f = (t - .12 - i * .05) / (.62 + .06 * (i % 5)), a = i * 2.4 + 1.1, r = 58 + (i * 23) % 46, s = [1.6, .6, 1, .5][i % 4] * Math.sin(Math.PI * clamp(f, 0, 1)) ** .5;
          if (f > 0 && f < 1) around(a, () => D.K.top.fill(6, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 14 + 170 * out(f, 1.7)], CARD, PLUS, i % 3 ? D.C.LIT : D.C.CORE, 1, { s, a: .16 * Math.sin(i + t * 4) }));
        }
      }, { color: 't heal', follow: S.u });
    }
  }, {
    key: 'speed',
    name: 'Speed boosts and dash trails',
    say: 'Three growing arrows light up on the road, and whoever runs over them pulls a torn tail.',
    style: 2,
    far: 620,
    lasts: 1.4,
    pic: .3,
    play(S) {
      const GO = .16;
      S.at(GO, () => S.run(400, .4));
      S.play({ ...S.me }, 1.4, (q, t) => {
        for (const [i, [at, s]] of [[66, .5], [176, .84], [345, 1.34]].entries()) {
          const p = pop(t - i * .05, .05), lit = t - GO - .05 - i * .075, z = clamp((t - .6 - i * .08) / .5, 0, 1), on = lit > 0 && lit < .3;
          if (p > 0) layers(q, z, 125, put => { const o = { x: at + (lit > 0 ? 34 * out(lit / .25) : -24 * (1 - Math.min(1, p))) + 26 * z, s, sx: p * (lit > 0 ? 1 + .3 * Math.exp(-lit * 9) : 1), sy: Math.min(1, p) }; put([q.x, q.y, 5], q.f, ARROW, on ? D.C.LIT : D.C.DEEP, o); put([q.x, q.y, 5], q.f, ARROWIN, on ? D.C.CORE : D.C.LIT, o); }, [0, 0]);
        }
      }, { color: 't speed', under: true });
      S.play({ ...S.me, z: 62 }, .85, (q, t) => {
        const P = through(TAIL.slice(0, 3), [0, .1, .34], t), m = q.dx < 0 ? -1 : 1, slim = P.map(([x, y, r]) => [x * .78 - 6, y * .46, r]);
        behind(q.C, 150, .5 * (1 - t / .85));
        layers(q, clamp((t - .3) / .5, 0, 1), 230, put => { put(q.C, q.w, shape(P), D.C.LIT, { sy: m }); put(q.C, q.w, shape(slim), D.C.CORE, { sy: m }); }, [-150, 0], [-1, 0]);
        bits(spot(q.C, q.w, -90, 0), q.seed, t, 7, { v: 260, up: 60, life: .5, wide: .5, a0: Math.atan2(-q.dy, -q.dx), fall: 100 });
      }, { color: 't speed', under: true, wait: GO, follow: S.u });
    }
  }, {
    key: 'stun',
    name: 'Stuns',
    say: 'A knock on the head, and a fat spiral turns over it until holes swallow it.',
    style: 2,
    lasts: 2,
    pic: .5,
    play(S) {
      S.at(.02, () => S.shove(26, .16));
      S.play({ ...S.foe, z: 120 }, .36, (q, t) => {
        const p = pop(t, .03), o = { sx: p, sy: (q.dx < 0 ? -1 : 1) * p };
        behind(q.C, 170, .8 * (1 - t / .36));
        layers(q, clamp((t - .08) / .28, 0, 1), 120, put => { put(q.C, q.w, KNOCK, D.C.LIT, o); put(q.C, q.w, KNOCKIN, D.C.CORE, o); }, [-30, 10], [-1, 0]);
      }, { color: 't stun' });
      S.play({ ...S.foe }, 1.9, (q, t) => {
        const p = pop(t, .08), b = D.turned(CARD, -.12 + .13 * Math.sin(t * 3.1)), C = [q.x, q.y, 226 + 5 * Math.sin(t * 5)], turn = -t * 5.6;
        layers(q, clamp((t - 1.2) / .6, 0, 1), 100, put => {
          put(C, b, ribbon(coil(turn, 86, 1.8, 21, p)), D.C.DEEP);
          put(C, b, ribbon(coil(turn, 86, 1.8, 14, p)), D.C.LIT);
          put(C, b, ribbon(coil(turn, 86, 1.8, 14, p).slice(24, 42).map(([x, y, w], i) => [x, y, w * .5 * Math.sin(Math.PI * (i + .4) / 18)])), D.C.CORE);
        }, [0, 0]);
      }, { color: 't stun', wait: .1, follow: S.t });
    }
  }, {
    key: 'slow',
    name: 'Slows',
    say: 'Feet stuck in torn mire: every step pulls long strands until they snap.',
    style: 2,
    lasts: 2,
    pic: .72,
    play(S) {
      const m = S.dx < 0 ? -1 : 1;
      S.at(.15, () => S.shove(190, 1.6));
      S.play({ ...S.foe }, 2, (q, t) => {
        const p = pop(t, .06), C = [q.x, q.y, 5], [px, py] = D.env.POS ? D.env.POS(S.t) : [S.t.x, S.t.y], bend = v => [v[0] + 5 * Math.sin(v[1] * .05 + t * 4), v[1] + 4 * Math.sin(v[0] * .04 + t * 3.4)], o = { s: .84, sx: m * p, sy: p, bend };
        layers(q, clamp((t - 1.3) / .65, 0, 1), 175, put => { put(C, GROUND, MIRE, D.C.DEEP, o); put(C, GROUND, SKIN, D.C.LIT, o); put(C, GROUND, SKIN2, D.C.LIT, o); }, [0, 0]);
        /* the strands: fat where they hold on, thinner the further they are pulled, and they let go one by one */
        const g = dice(q.seed), S0 = [q.x, q.y, 4], B = D.K.top;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU + g(-.5, .5), r = g(40, 92), from = onto(S0, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .8, 6), to = onto(S0, px + g(-20, 20), py, g(34, 104)), L = Math.hypot(to[0] - from[0], to[1] - from[1]), snap = .8 + i * .13, back = clamp((t - snap) / .2, 0, 1), w = [27, 10, 17][i % 3] * clamp(120 / (60 + L), .3, 1), full = Math.min(1, p) * (1 - back);
          if (t < .1 || full <= .3) continue;
          B.strip(5, near(S0, 40), STAND, Array.from({ length: 13 }, (_, j) => { const f = j / 12 * full, fat = w * (.24 + .8 * (2 * j / 12 - 1) ** 4); return [mix(from[0], to[0], f), mix(from[1], to[1], f) - 20 * Math.sin(Math.PI * j / 12) * (1 - L / 420), fat, fat]; }), i % 3 ? D.C.LIT : D.C.CORE);
        }
      }, { color: 't slow', under: true });
    }
  }, {
    key: 'root',
    name: 'Roots',
    say: 'Four torn spikes stab across the feet and nail somebody to the spot.',
    style: 2,
    lasts: 1.7,
    pic: .4,
    play(S) {
      S.play({ ...S.foe }, 1.7, (q, t) => {
        for (const [i, [x, y, lean, s, late]] of STABS.entries()) {
          const T1 = t - late, down = clamp(T1 / .06, 0, 1), hit = T1 - .06, shake = hit > 0 ? .1 * Math.exp(-hit * 10) * Math.sin(hit * 50) : 0, far = 260 * (1 - down), a = -lean + shake, C = [q.x + x, q.y + y, 3], draw = () => layers(q, clamp((t - 1 - .08 * (3 - i)) / .5, 0, 1), 140, put => { const o = { s, x: -Math.sin(a) * far, y: Math.cos(a) * far, a, sy: 1 + .5 * (1 - down) }; put(C, STAND, SPIKE, D.C.DEEP, o); put(C, STAND, SPIKE2, D.C.LIT, o); put(C, STAND, SPIKE3, D.C.CORE, o); }, [0, 120], [0, 1]);
          if (T1 <= 0) continue;
          if (y > 0) under(draw); else draw();
          if (hit > 0) bits([C[0], C[1], 10], q.seed + i, hit, 5, { v: 170, up: 190, life: .4, s, wide: 1 });
        }
      }, { color: 't root' });
    }
  }, {
    key: 'stealth',
    name: 'Stealth and camouflage',
    say: 'A cloak wraps round you, falls to the street empty and is eaten away. Only footprints go on.',
    style: 2,
    lasts: 2.1,
    pic: .3,
    play(S) {
      const size = sized(S.u), m = S.dx < 0 ? -1 : 1;
      S.at(.2, () => { size.v = .01; });
      S.at(.34, () => S.run(270, 1));
      S.at(1.52, () => { size.v = 1; });
      S.at(2.05, size.back);
      const cloth = (q, C, t, z) => layers(q, z, 140, put => { const o = { sx: 1.1 * m, s: 1.1 }; put(C, STAND, shape(through(CLOAK, CLOAKS, t)), D.C.DEEP, o); put(C, STAND, shape(through(FOLDS, CLOAKS, t)), D.C.LIT, o); }, [0, 20]);
      S.play({ ...S.me }, .95, (q, t) => cloth(q, near([q.x, q.y - 34, 4], 210), Math.min(t, .46), clamp((t - .46) / .45, 0, 1)), { color: 't stealth' });
      S.play({ ...S.me }, 2, (q, t) => { for (let i = 0; i < 6; i++) { const T1 = t - .4 - i * .13, k = clamp(T1 / .75, 0, 1); if (T1 > 0 && k < 1) D.K.low.fill(3, [q.x, q.y, 5], q.f, FOOT, T1 < .1 ? D.C.CORE : D.C.LIT, 1 - k ** 2, { x: 44 + i * 40, y: i % 2 ? -17 : 17, s: 1.1 }); } }, { color: 't stealth', under: true });
      /* the cloak is thrown off again: the same drawing, backwards */
      S.play({ ...S.me, x: S.me.x + S.dx * 270, y: S.me.y + S.dy * 270 }, .5, (q, t) => cloth(q, [q.x, q.y + 8, 4], .13 * clamp(1 - t / .2, 0, 1), clamp((t - .1) / .38, 0, 1)), { color: 't stealth', wait: 1.45, under: true });
    }
  }, {
    key: 'marks',
    name: 'Marks and stacks',
    say: 'Three cuts are counted over the head. The fourth goes across, and all of them come down.',
    style: 2,
    lasts: 1.8,
    pic: 1.05,
    play(S) {
      const AT = [.06, .32, .58, .84], DOWN = 1.14;
      for (const at of AT) S.at(at, () => S.shove(6, .08));
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const fall = clamp((t - DOWN) / .07, 0, 1), after = t - DOWN - .07, s = after > 0 ? 1.4 : .86, C = [q.x, q.y, after > 0 ? 104 : mix(250, 104, fall)], pull = t > DOWN - .14 && t < DOWN ? 14 : 0;
        if (after > 0) behind(C, 220, .9 * (1 - clamp(after / .3, 0, 1)));
        layers(q, clamp((after - .05) / .46, 0, 1), 125, put => {
          for (let i = 0; i < 4; i++) {
            const T1 = t - AT[i], p = pop(T1, .035), hot = T1 < .09 || t > DOWN - .14, k = s * [1.14, .68, .92, 1][i];
            if (T1 <= 0) continue;
            const o = i < 3 ? { x: [-48, -4, 42][i] * s, y: pull + 60 * (1 - Math.min(1, p)), s: k, sx: 2 - Math.min(1.1, p), sy: Math.min(1.1, p), a: [-.2, -.08, -.15][i] } : { y: pull, s: k, sx: p };
            put(C, CARD, i < 3 ? CUTS[i] : ACROSS, hot ? D.C.LIT : D.C.DEEP, o);
            put(C, CARD, i < 3 ? CUTIN : ACROSSIN, hot ? D.C.CORE : D.C.LIT, o);
          }
        }, [0, 0]);
        for (let i = 0; i < 4; i++) if (t < DOWN) bits([C[0] + [-40, 0, 38, 60][i], C[1], C[2] - 20], q.seed + i, t - AT[i], 4, { v: 110, up: 40, life: .3, s: .5 });
        bits(C, q.seed + 9, after, 14, { v: 420, up: 120, life: .5 });
      }, { color: 't marks', follow: S.t });
    }
  }, {
    key: 'zone',
    name: 'Ground zones and area telegraphs',
    say: 'A shutter on the street closes from the rim. When the last gap is shut, it strikes.',
    style: 2,
    lasts: 1.8,
    pic: .55,
    play(S) {
      const A = 190, SHUT = 1, N = 7;
      S.play({ ...S.foe, area: A }, 1.8, (q, t) => {
        const C = [q.x, q.y, 5], B = D.K.low, k = clamp(t / SHUT, 0, 1), after = t - SHUT, open = clamp(after / .3, 0, 1), z = leave(after, .02, .3), a = after > 0 ? A * out(open) : A * .9 * (1 - k ** 1.25), tw = .55 + 1.5 * (after > 0 ? 1 - open : k), from = k * 1.1 + (after > 0 ? -.5 * out(open) : 0), P = (r, w) => [Math.cos(w) * r, Math.sin(w) * r];
        if (z < 1) for (let i = 0; i < N; i++) {
          const w0 = BLADES[i] * TAU + from, w1 = BLADES[i + 1] * TAU + from, V = [P(a, w0), P(a, w1)];
          for (let j = 0; j <= 6; j++) V.push(P(A, w1 - tw + (w0 - w1) * j / 6));
          const blade = shape(V);
          B.fill(1, C, GROUND, blade, after > 0 ? D.C.CORE : i % 2 ? D.C.DEEP : D.C.MID, after > 0 ? .9 * (1 - z) : .26 + .56 * k ** 2);
          /* the edge of each blade catches the light, thick at the gap and thin at the rim */
          const e = P(A, w1 - tw), m = P(a, w1), n = P(a, w0);
          B.strip(2, C, GROUND, [[...e, 1.5, 1.5], [mix(e[0], m[0], .5), mix(e[1], m[1], .5), 4, 4], [...m, 7, 7]], D.C.LIT, (1 - z));
          B.strip(2, C, GROUND, [[...m, 6, 6], [...n, 2, 2]], D.C.LIT, (1 - z));
        }
        const rim = (w, c, L, al) => B.strip(L, C, GROUND, Array.from({ length: 65 }, (_, i) => [...P(A, i / 64 * TAU), w, w]), c, al);
        rim(6, D.C.DEEP, 3, 1 - clamp(after / .7, 0, 1));
        rim(2.6, D.C.LIT, 4, 1 - clamp(after / .7, 0, 1));
        if (after <= 0) return;
        behind([q.x, q.y, 60], 330, .9 * (1 - clamp(after / .4, 0, 1)));
        /* the blades themselves fly up out of the street, all turning the same way */
        for (const [w, r, s, late] of [[2.6, .6, .8, .02], [1.5, .5, 1.35, 0], [.6, .66, .52, .04], [3.75, .7, .44, .05], [5.5, .7, .66, .03]]) {
          const T1 = after - late, x = Math.cos(w) * A * r, C1 = [q.x + x, q.y + Math.sin(w) * A * r, 4], o = { s, sx: x < 0 ? -1 : 1, sy: pop(T1, .045), a: x < 0 ? .34 : -.34 };
          if (T1 > 0) layers(q, clamp((T1 - .16) / .5, 0, 1), 118, put => { put(C1, STAND, FIN, D.C.DEEP, o); put(C1, STAND, FININ, s > .7 ? D.C.LIT : D.C.CORE, o); }, [0, 100], [0, 1]);
        }
        bits([q.x, q.y, 20], q.seed, after, 14, { v: 330, up: 380, life: .7, s: 1.1 });
      }, { color: 't zone', under: true });
    }
  }, {
    key: 'transform',
    name: 'Transformations and empowered states',
    say: 'Dark tongues are sucked into you, and burst out again as a burning mane.',
    style: 2,
    lasts: 2.1,
    pic: .62,
    play(S) {
      const OPEN = .36, END = 1.45, size = sized(S.u), m = S.dx < 0 ? -1 : 1;
      S.at(.1, () => { size.v = .92; });
      S.at(OPEN, () => { size.v = 1.38; });
      S.at(OPEN + .08, () => { size.v = 1.26; });
      S.at(END + .2, () => { size.v = 1.12; });
      S.at(END + .3, size.back);
      const lick = (t, k) => { const n = held(t, 12); return v => [v[0] * (1 + .06 * Math.sin(n * 2.1 + v[1] * .03) * k) + v[1] * .1 * Math.sin(n * 1.3 + v[1] * .013) * k, v[1] * (1 + .07 * Math.sin(n * 1.9 + v[0] * .05) * k)]; };
      S.play({ ...S.me }, OPEN, (q, t, k) => { const s = 1.05 * Math.min(1, pop(t, .04)) * (1 - .85 * k ** 2.6), o = { s, sx: m, bend: lick(t, 1.5), a: -m * k }; behind([q.x, q.y, 90], 200, .8 * k); layers(q, 0, 1, put => { put([q.x, q.y + 14, 4], STAND, MANE, D.C.INK, o); put([q.x, q.y + 14, 4], STAND, MANE2, '#7d4a95', o); }); }, { color: 't transform', under: true, follow: S.u });
      S.play({ ...S.me }, 2.1 - OPEN, (q, t) => {
        const p = pop(t, .05), C = [q.x, q.y + 14, 4], o = { s: .92, sx: m * (.7 + .3 * Math.min(1, p)), sy: p, bend: lick(t, 1) };
        behind([q.x, q.y, 110], 260, .7 * (1 - clamp((t - .9) / .6, 0, 1)));
        layers(q, clamp((t - END + OPEN) / .6, 0, 1), 195, put => { put(C, STAND, MANE, D.C.DEEP, o); put(C, STAND, MANE2, D.C.LIT, o); put(C, STAND, MANE3, D.C.CORE, o); }, [-20, 150], [-1, 1]);
        bits([q.x, q.y, 110], q.seed, t, 13, { v: 420, up: 300, life: .6, s: 1.2 });
      }, { color: 't transform', under: true, wait: OPEN, follow: S.u });
    }
  }, {
    key: 'execute',
    name: 'Executes',
    say: 'One huge slanted edge comes down out of the sky and cuts straight through.',
    style: 2,
    lasts: 1.4,
    pic: .46,
    play(S) {
      const FALL = .34;
      S.play({ ...S.foe }, 1.4, (q, t) => {
        const wait = clamp(t / .1, 0, 1), k = clamp((t - FALL) / .06, 0, 1), after = t - FALL - .06, C = [q.x, q.y + 20, 4], jolt = after > 0 ? 8 * Math.exp(-after * 12) * Math.sin(after * 60) : 0;
        /* it hangs over them, small and trembling, and then it is there */
        const o = k > 0 ? { x: jolt, y: 420 * (1 - k), s: .78, sx: .5 + .5 * k, sy: 1.5 - .5 * k } : { y: 235 + 22 * t / FALL + 2 * Math.sin(t * 70), s: .3 * wait };
        behind(spot(C, STAND, 0, after > 0 ? 70 : 275), after > 0 ? 260 : 120, after > 0 ? .9 * (1 - clamp(after / .4, 0, 1)) : .6);
        layers(q, clamp((after - .16) / .55, 0, 1), 290, put => { put(C, STAND, DROP, D.C.DEEP, o); put(C, STAND, DROP2, D.C.LIT, o); put(C, STAND, DROP3, D.C.CORE, o); }, [0, 230], [0, 1]);
      }, { color: 't execute', under: true });
      /* the cut goes out to both sides, flat and torn */
      S.play({ ...S.foe, z: 72 }, .6, (q, t) => {
        const o = { sx: pop(t, .035), s: .74, a: -.26 };
        layers(q, clamp((t - .08) / .4, 0, 1), 240, put => { put(q.C, CARD, SHEET, D.C.LIT, o); put(q.C, CARD, SHEETIN, D.C.CORE, o); }, [0, 0]);
        bits(q.C, q.seed, t, 14, { v: 460, up: 260, life: .55, s: 1.1 });
      }, { color: 't execute', wait: FALL + .05 });
    }
  }, {
    key: 'silence',
    name: 'Silences',
    say: 'Two torn jaws of dark snap shut on a loud voice and press it flat.',
    style: 2,
    lasts: 1.6,
    pic: .2,
    play(S) {
      const SNAP = .28, m = S.dx < 0 ? 1 : -1;
      S.play({ ...S.foe }, 1.6, (q, t) => {
        const T1 = t - SNAP, k = clamp((t - SNAP + .06) / .06, 0, 1), p = pop(t, .05), C = near([q.x + m * 26, q.y, 134], 50), open = mix(62 * Math.min(1, pop(t - .05, .05)) + 8 * Math.sin(t * 40), 0, k), jolt = T1 > 0 ? 7 * Math.exp(-T1 * 12) * Math.sin(T1 * 60) : 0, n = held(t, 20);
        behind(C, 150, .6 * (1 - clamp(T1 / .25, 0, 1)));
        layers(q, clamp((T1 - .02) / .3, 0, 1), 115, put => put(C, CARD, shape(D.morph(SHOUT[0], SHOUT[1], k)), D.C.CORE, { sx: m * p * (1 + .12 * (n % 2)), sy: p * (n % 2 ? .82 : 1), s: .92 }), [60, 0]);
        if (t > .05) layers(q, clamp((T1 - .55) / .6, 0, 1), 118, put => { for (const w of [1, -1]) { const o = { x: m * (w > 0 ? 66 : 78), y: w * (open + jolt + 2), s: w > 0 ? .74 : .48, sx: m * w, sy: w }; put(C, CARD, JAW, D.C.DEEP, o); put(C, CARD, JAW2, D.C.LIT, o); } }, [0, 45]);
        bits(C, q.seed, T1, 11, { v: 420, up: 40, life: .4, s: .9, wide: .5, a0: m > 0 ? 0 : Math.PI });
      }, { color: 't silence', follow: S.t });
    }
  }, {
    key: 'launch',
    name: 'Knock ups',
    say: 'The street bursts open under somebody and throws them into the air.',
    style: 2,
    lasts: 1.4,
    pic: .3,
    play(S) {
      const GO = .12;
      S.at(GO, () => { S.t.up = .95; }); // the knock up of the rules: it lifts them and puts them down again
      S.play({ ...S.foe, area: 130, stay: 1.3 }, 1.4, (q, t) => {
        const T1 = t - GO, p = pop(T1, .05), C = [q.x, q.y + 12, 4], o = { sx: 1.25 - .25 * Math.min(1, p), sy: p, s: .95 };
        D.cracks(q, t, { heat: 1, size: .9 * Math.min(1, t / .08) });
        if (T1 <= 0) return;
        behind([q.x, q.y, 70], 230, .7 * (1 - clamp(T1 / .5, 0, 1)));
        layers(q, clamp((T1 - .2) / .55, 0, 1), 200, put => { put(C, STAND, HEAVE, D.C.DEEP, o); put(C, STAND, HEAVE2, D.C.LIT, o); put(C, STAND, HEAVE3, D.C.CORE, o); }, [0, 160], [0, 1]);
        bits([q.x, q.y, 30], q.seed, T1, 16, { v: 300, up: 640, life: .85, s: 1.4, fall: 1100 });
      }, { color: 't launch', under: true });
    }
  }, {
    key: 'sight',
    name: 'Sight and reveals',
    say: 'A blade of light sweeps the street until it finds somebody, and flares up behind them.',
    style: 2,
    far: 380,
    lasts: 1.8,
    pic: .8,
    play(S) {
      const FIND = .62;
      S.play({ ...S.me }, 1.8, (q, t) => {
        const a = t < FIND ? .7 * Math.cos((t / FIND) ** 1.3 * Math.PI * 1.5) : .1 * Math.exp(-(t - FIND) * 6) * Math.sin((t - FIND) * 20), L = 470 * pop(t, .06), wide = t > FIND ? .17 : .25, G = [q.x, q.y, 5];
        /* long and torn at its far end, narrow at the feet: [how far to the side, how far out] */
        const wedge = (w, l) => shape([[30, -8], [30, 8], ...[[1, .84], [.7, .8], [.52, .94], [.2, .9], [-.08, 1.08], [-.3, .88], [-.62, .98], [-.7, .76], [-1, .8]].map(([f, r]) => [Math.cos(w * f) * l * r, Math.sin(w * f) * l * r])]);
        layers(q, clamp((t - 1.15) / .6, 0, 1), 255, put => { put(G, q.f, wedge(wide * 1.35, L), D.C.DEEP, { a }); put(G, q.f, wedge(wide * .86, L * .95), D.C.LIT, { a: a + .03 }); put(G, q.f, wedge(wide * .3, L * .8), D.C.CORE, { a: a - .02 }); }, [240, 0], [-1, 0]);
      }, { color: 't sight', under: true });
      S.play({ ...S.foe }, 1.1, (q, t) => {
        const p = pop(t, .05), o = { sy: p, sx: 1.3 - .3 * Math.min(1, p), s: .86 }, C = [q.x, q.y + 14, 4];
        behind([q.x, q.y, 90], 240, .8 * (1 - clamp(t / .8, 0, 1)));
        layers(q, clamp((t - .4) / .6, 0, 1), 170, put => { put(C, STAND, GLARE, D.C.LIT, o); put(C, STAND, GLARE2, D.C.CORE, o); }, [0, 150], [0, 1]);
        bits([q.x, q.y, 100], q.seed, t, 9, { v: 200, up: 300, life: .6 });
      }, { color: 't sight', wait: FIND, under: true, follow: S.t });
    }
  }, {
    key: 'break',
    name: 'Armor breaks',
    say: 'Three blows beat a hard shell off somebody: a small piece, a bigger one, and then the biggest.',
    style: 2,
    lasts: 1.5,
    pic: .6,
    play(S) {
      const HITS = [.24, .44, .74];
      for (const [i, at] of HITS.entries()) S.at(at, () => S.shove([10, 18, 70][i], .14));
      S.play({ ...S.foe }, 1.5, (q, t) => {
        const on = pop(t, .05), C = near([q.x, q.y - 20, 4], 60);
        for (const [i, [P, IN, [x, y], hit]] of SHELL.entries()) {
          const T1 = t - HITS[hit], f = Math.max(0, T1), last = t - (HITS[hit - 1] ?? 9), jolt = T1 < 0 && last > 0 ? 6 * Math.exp(-last * 14) * Math.sin(last * 60) : 0, o = { x: (x * 330 + S.dx * 200) * (1 - Math.exp(-4 * f)) / 4 + jolt, y: 90 * y * f - 260 * f * f, a: -x * 1.6 * (1 - Math.exp(-4 * f)), s: .84 * (1.35 - .35 * Math.min(1.1, on)) }, flash = T1 > 0 && T1 < .06;
          const draw = () => layers(q, clamp((T1 - .08) / .5, 0, 1), [55, 85, 135][i], put => { put(C, STAND, P, flash ? D.C.LIT : D.C.DEEP, o); put(C, STAND, IN, flash ? D.C.CORE : D.C.LIT, o); }, [[25, 195], [85, 100], [-45, 100]][i]);
          if (T1 < .02) under(draw); else draw();
          bits([q.x + x * 60, q.y - 20, 110 + 30 * y], q.seed + i, T1, 4 + i * 5, { v: 340, up: 190, life: .5, s: .6 + .4 * i });
        }
      }, { color: 't break', follow: S.t });
    }
  }, {
    key: 'rally',
    name: 'Rallies and team buffs',
    say: 'A torn streamer shoots out of the street beside you, catches the wind, and its call runs over the ground.',
    style: 2,
    lasts: 1.9,
    pic: .5,
    play(S) {
      const m = S.dx < -.02 ? 1 : -1, cast = { ...S.me, x: S.me.x - S.dx * 46 + (Math.abs(S.dx) < .3 ? 46 : 0), y: S.me.y - S.dy * 46 + 14 };
      S.play(cast, 1.9, (q, t) => {
        const p = pop(t, .07), C = [q.x, q.y, 4], open = clamp((t - .05) / .16, 0, 1), o = { s: .96, sx: m, sy: p, bend: ([x, y]) => { const f = Math.max(0, x - 10) / 200; return [x * (x > 0 && y > 170 ? .25 + .75 * open : 1), y + Math.min(1, f * 2) * (20 * Math.sin(t * 11 - f * 5.4) + 9 * Math.sin(t * 6.3 - f * 9)) - 60 * (1 - open) * f]; } };
        behind([q.x + m * 60, q.y, 200], 220, .55 * (1 - clamp((t - 1) / .6, 0, 1)));
        layers(q, clamp((t - 1.15) / .65, 0, 1), 205, put => { put(C, STAND, STREAM, D.C.DEEP, o); put(C, STAND, STREAM2, D.C.LIT, o); put(C, STAND, STREAM3, D.C.CORE, o); }, [110, 150], [1, 0]);
        const f = (t - .06) / .7, r = mix(50, 260, out(f));
        if (f > 0 && f < 1) D.K.street.put(4, [q.x, q.y, 5], GROUND, r, r, q.seed, f, { heat: .9 });
        bits([q.x, q.y, 8], q.seed, t, 9, { v: 220, up: 330, life: .55 });
      }, { color: 't rally', under: true });
    }
  }];
});
