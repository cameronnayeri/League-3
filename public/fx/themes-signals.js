'use strict';
/* The library of themes, group "Game signals". How a theme is written: public/fx/themes.js. How it should look: people/Cameron/PARTICLES.md
   These tell a player what is going on, so each is one thing everybody knows: a shield, a cross, arrows on the road, a dizzy spiral.
   In the drawings x goes to the right and y up from the street, about as big as a champion (150 high) */
Themes.add('signals', D => {
  const { mix, out, clamp, dice, pop, leave, held, TAU, STAND, CARD, GROUND, shape, through, behind, spot, around, under } = D;
  /* one flat drawing over people (or behind them, inside under()) */
  const put = (L, C, b, S, color, where, alpha = 1) => D.K.top.fill(L, C, b, S, color, alpha, where);
  /* the same spot on the screen, but k nearer to the camera, for what lies over somebody */
  const near = (C, k = 110) => [C[0], C[1] - D.UP[2] * k, C[2] + D.UP[1] * k];
  /* pieces that fly off, each another size: they start fast, fall, and get smaller */
  const bits = (S, C, seed, t, n, { v = 220, up = 260, life = .5, s = 1, wide = Math.PI, a0 = Math.PI / 2, L = 7, fall = 900 } = {}) => {
    const g = dice(seed);
    for (let i = 0; i < n; i++) {
      const a = a0 + g(-wide, wide), go = g(.35, 1) * v, T = g(.6, 1) * life, k = t / T, h = g(.5, 1) * up, turn = g(-8, 8), m = [1.7, .55, 1, .4, .8][i % 5] * s, c = [D.C.LIT, D.C.DEEP, D.C.LIT, D.C.CORE][i % 4];
      if (t > 0 && k < 1) put(L, spot(C, CARD, Math.cos(a) * go * t, Math.sin(a) * go * t + h * t - fall * t * t), CARD, S, c, { a: turn * t + i, s: m * (1 - k * k) });
    }
  };
  const SCRAP = shape([[-13, -4], [-3, 9], [15, 3], [4, -8]]);

  /* ---------- shield: one tall shield drops in front of you, takes a hit, and falls apart along the crack ---------- */
  D.palette('t shield', { DEEP: '#3358ad', LIT: '#8fbdf0', CORE: '#f4faff' });
  /* [the whole piece, its lighter part, the way it falls] */
  const GUARD = [
    [shape([[-78, 168], [-50, 176], [-14, 170], [6, 176], [14, 140], [-4, 104], [-34, 112], [-74, 92]]), shape([[-66, 160], [-46, 165], [-14, 159], [-4, 162], [2, 140], [-12, 116], [-36, 124], [-63, 109]]), [-1, .5]],
    [shape([[6, 176], [40, 168], [58, 184], [82, 170], [78, 84], [28, 78], [-4, 104], [14, 140]]), shape([[56, 170], [70, 162], [68, 110], [58, 96]]), [1, .8]],
    [shape([[-74, 92], [-34, 112], [-4, 104], [28, 78], [78, 84], [62, 40], [6, -10], [-50, 34]]), shape([[-62, 87], [-34, 101], [-8, 94], [2, 8], [-42, 40]]), [.25, -.3]]];
  const BOSS = shape([[-70, 118], [-2, 62], [76, 124], [78, 92], [0, 20], [-73, 88]]), BACK = shape([[-92, 160], [-60, 182], [-20, 166], [10, 40], [-40, 26], [-84, 84]]);

  /* ---------- heal: four broad strokes make a cross, small crosses rise ---------- */
  D.palette('t heal', { DEEP: '#259447', LIT: '#9be35f', CORE: '#f8ffd6' });
  const ARM = shape([[-6, -16], [30, -24, 1], [76, -34, 1], [122, -30], [112, -12], [140, 4], [118, 12], [126, 30], [72, 30, 1], [28, 20, 1], [-6, 16]]), SPINE = shape([[4, -4], [40, -8, 1], [84, -14], [78, 2], [100, 8], [40, 10, 1], [4, 6]]), SHADY = shape([[-6, -16], [30, -24, 1], [76, -34, 1], [122, -30], [112, -12], [74, -16, 1], [30, -10, 1], [-6, -6]]);
  const PLUS = shape([[-5, 17], [6, 14], [5, 5], [18, 6], [15, -5], [5, -5], [7, -22], [-5, -19], [-5, -5], [-14, -4], [-15, 5], [-5, 5]]);
  /* [angle, length, wide, when] */
  const CROSS = [[-Math.PI / 2, 1, 1.05, .1], [Math.PI, .98, .95, .05], [0, 1.12, 1, 0], [Math.PI / 2, 1.28, 1.1, .15]];

  /* ---------- speed: three arrows on the road, and a torn tail behind whoever runs over them ---------- */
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
  /* the spiral from its middle (0) to its loose end (1), n turns, pressed flat because it lies over the head */
  const coil = (turn, r, n, w, open, from = 0) => Array.from({ length: 61 }, (_, i) => {
    const f = mix(from, 1, i / 60), a = turn + f * n * TAU, R = r * (.05 + .95 * f ** (.85 + open)), W = w * (.3 + .7 * f) * Math.min(1, i / 9) * (f > .86 ? ((1 - f) / .14) ** .6 : 1);
    return [Math.cos(a) * R, Math.sin(a) * R * .52, W * (.75 + .25 * Math.abs(Math.cos(a))), W * .7];
  });

  /* ---------- slow: feet stuck in a thick puddle, every step pulls long strands ---------- */
  D.palette('t slow', { DEEP: '#4a55a8', LIT: '#8f9fe6', CORE: '#e6ebff' });
  const MIRE = shape([[-168, 8], [-120, 34, 1], [-138, 66], [-74, 58, 1], [-40, 98], [-6, 70, 1], [52, 84], [60, 58, 1], [132, 62], [112, 30, 1], [172, -2], [116, -20, 1], [140, -64], [62, -56, 1], [28, -70, 1], [-26, -116], [-44, -70, 1], [-112, -78], [-94, -40, 1], [-150, -34], [-118, -8, 1]]), SKIN = shape([[-128, 14], [-92, 34, 1], [-64, 44, 1], [-38, 76], [-14, 56, 1], [-46, 38], [-56, 12, 1], [-96, 14, 1]]), SKIN2 = shape([[64, 40], [104, 48], [96, 20, 1], [128, 2], [90, 2, 1]]);
  const CLUMP = shape([[-56, -6], [-38, 12, 1], [-36, 44], [-22, 26, 1], [-10, 68], [2, 30, 1], [18, 24, 1], [30, 50], [34, 18, 1], [60, -4], [8, -14, 1]]), CLUMPIN = shape([[-42, 0], [-30, 14, 1], [-29, 30], [-16, 12, 1], [-9, 46], [-4, 12, 1], [10, 6], [-8, -2, 1]]);
  /* where a spot in the world is on a drawing that stands at C */
  const onto = (C, x, y, z) => [x - C[0], (y - C[1]) * D.UP[1] + (z - C[2]) * D.UP[2]];

  /* ---------- root: four iron pegs and tight straps nail somebody to the spot ---------- */
  D.palette('t root', { DEEP: '#a8501c', LIT: '#f0994a', CORE: '#ffe9c4', INK: '#38221f' });
  const PEG = shape([[-5, -8], [-15, 62], [-13, 92], [-30, 97], [-27, 113], [2, 118], [30, 109], [28, 94], [13, 91], [14, 60], [6, 20]]), PEGLIT = shape([[-5, -8], [-15, 62], [-13, 92], [-30, 97], [-27, 113], [-9, 115], [-6, 60]]), HOLE = shape([[-34, 2], [-12, 10], [-4, 22], [10, 9], [40, 12], [20, 0], [26, -14], [2, -8], [-18, -16], [-14, -4]]);
  const PEGS = [[-112, 42, .3, 0, 1.12], [104, 34, -.34, .06, .74], [-80, -58, .22, .12, .56], [98, -64, -.26, .17, .92]];

  /* ---------- stealth: a cloak wraps round you and falls to the street empty. Only footprints go on ---------- */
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
  const HOOD = shape([[4, 166, 1], [22, 154, 1], [24, 130, 1], [12, 114], [-4, 128, 1], [-8, 152, 1]]), FOOT = shape([[-17, -5, 1], [-14, 6, 1], [2, 7, 1], [18, 10, 1], [25, 2, 1], [18, -8, 1], [0, -6, 1]]);
  /* somebody's size, for as long as f is running: 0 is gone. The rules set it again and again, so for that long they are kept from it */
  const sized = u => { const o = { v: 1 }; Object.defineProperty(u, 'sz', { configurable: true, enumerable: true, get: () => o.v, set() {} }); o.back = () => { delete u.sz; u.sz = 1; }; return o; };

  /* ---------- marks: three cuts are counted over the head, the fourth goes across, and all of them come down ---------- */
  D.palette('t marks', { DEEP: '#a80f3c', LIT: '#ff4f64', CORE: '#fff1ea' });
  const CUTS = [[[-12, 62], [8, 74], [16, 22], [10, -34], [-4, -72], [-13, -30], [-18, 16]], [[-8, 70], [12, 60], [14, 10], [4, -50], [-2, -64], [-16, -22], [-15, 30]], [[-14, 56], [4, 72], [17, 40], [12, -20], [2, -78], [-10, -40], [-19, 10]]].map(p => shape(p)), CUTIN = shape([[-2, 58], [4, 60], [7, 20], [1, -48], [-5, 10]]);
  const ACROSS = shape([[-104, -52], [-60, -14], [-8, 16], [58, 40], [118, 44], [84, 22], [94, 14], [30, 0], [-30, -24], [-52, -46]]), ACROSSIN = shape([[-70, -30], [-8, 6], [52, 28], [82, 30], [30, 10], [-30, -14]]);

  /* ---------- zone: a shutter on the street closes from the rim. When the last gap is shut, it strikes ---------- */
  D.palette('t zone', { DEEP: '#d62f12', LIT: '#ff8a3c', CORE: '#fff0cc' });
  /* the blades are not alike: where each one starts, as a share of the whole round */
  const BLADES = [0, .21, .3, .47, .72, .79, .91, 1];
  const FIN = shape([[-34, 0], [-52, 54, 1], [-40, 118, 1], [20, 208], [2, 140, 1], [6, 84, 1], [36, 0]]), FININ = shape([[-22, 4], [-36, 58, 1], [-26, 112, 1], [4, 168], [-10, 112, 1], [-8, 60, 1], [6, 4]]);

  /* ---------- transform: a husk closes round you, splits, and something bigger stands there ---------- */
  D.palette('t transform', { DEEP: '#b0461b', LIT: '#ffb13d', CORE: '#fffbe4', INK: '#3b2348' });
  const HUSK = [shape([[8, 210], [-26, 192, 1], [-60, 142, 1], [-72, 84, 1], [-52, 28, 1], [-14, -8], [2, -2], [-8, 34], [8, 62], [-10, 100], [6, 132], [-6, 166]]), shape([[8, 210], [40, 182, 1], [66, 130, 1], [68, 74, 1], [48, 22, 1], [16, -8], [2, -2], [-8, 34], [8, 62], [-10, 100], [6, 132], [-6, 166]])];
  const RIBS = [[shape([[-22, 176, 1], [-52, 128, 1], [-60, 84, 1], [-40, 110, 1]]), shape([[-24, 116, 1], [-50, 70, 1], [-42, 32, 1], [-28, 66, 1]])], [shape([[36, 168, 1], [56, 124, 1], [56, 84, 1], [40, 126, 1]]), shape([[26, 96, 1], [48, 62, 1], [38, 24, 1], [22, 52, 1]])]], SEAM = shape([[8, 206], [14, 166], [22, 132], [6, 100], [24, 62], [8, 34], [10, -4], [-2, -2], [-14, 34], [0, 62], [-18, 100], [-2, 132], [-12, 166]]);
  const MANE = shape([[-50, 2], [-126, 14], [-92, 46, 1], [-186, 92], [-104, 104, 1], [-88, 124, 1], [-158, 206], [-72, 176, 1], [-52, 196, 1], [-84, 318], [-6, 226, 1], [8, 206, 1], [22, 268], [48, 178, 1], [56, 160, 1], [98, 196], [84, 114, 1], [80, 90, 1], [122, 78], [84, 38, 1], [58, 2]]);

  /* ---------- execute: a slanted blade hangs between two posts, and drops ---------- */
  D.palette('t execute', { DEEP: '#8f0f24', LIT: '#e23a3f', CORE: '#fff2ec', INK: '#2b1a26' });
  const POST = shape([[-11, 0], [-8, 250], [-20, 262], [-17, 286], [14, 292], [18, 264], [8, 252], [13, 0]]), POSTLIT = shape([[-11, 0], [-8, 250], [-20, 262], [-17, 286], [-7, 288], [-3, 250], [-5, 0]]);
  const AXE = shape([[-96, 62], [-92, 118], [-44, 122], [-40, 148], [38, 150], [44, 124], [92, 118], [98, -14]]), BEVEL = shape([[-96, 62], [-95, 78], [97, 14], [98, -14]]), WEIGHT = shape([[-44, 122], [-40, 148], [38, 150], [44, 124]]);
  const SHEET = shape([[-250, 6], [-150, 20], [-96, 14], [-60, 30], [0, 18], [70, 26], [110, 12], [210, 10], [128, -4], [150, -16], [60, -12], [10, -26], [-40, -12], [-120, -18], [-90, -4]]), SHEETIN = shape([[-150, 6], [-60, 14], [70, 12], [120, 4], [50, -4], [-40, -4]]);

  /* ---------- silence: a heavy padlock drops over the head and snaps shut. The voice falls down in pieces ---------- */
  D.palette('t silence', { DEEP: '#4b5468', LIT: '#aab6cb', CORE: '#fff2c4', INK: '#23202e' });
  const SHACKLE = shape([[-40, -6], [-43, 40, 1], [-27, 82, 1], [3, 92, 1], [32, 78, 1], [42, 38, 1], [39, -6], [21, -6], [23, 40, 1], [12, 62, 1], [0, 67, 1], [-15, 61, 1], [-24, 38, 1], [-22, -6]]), SHACKLIT = shape([[-40, -6], [-43, 40, 1], [-27, 82, 1], [3, 92, 1], [0, 82, 1], [-20, 72, 1], [-35, 38, 1], [-33, -6]]);
  const CASE = shape([[-60, 6], [-66, -54], [-46, -88], [-2, -98], [44, -90], [64, -58], [57, 2], [12, 9]]), CASELIT = shape([[-60, 6], [-66, -54], [-46, -88], [-30, -92], [-44, -54], [-38, -6], [12, 0], [12, 9]]), KEYHOLE = shape([[-12, -28, 1], [0, -15, 1], [13, -29, 1], [7, -44], [15, -72], [-14, -70], [-6, -44]]);
  const VOICE = [shape([[0, 4], [38, 30], [64, 32], [44, 14], [2, -4]]), shape([[4, 7], [56, 16], [92, 4], [60, -8], [4, -6]]), shape([[2, 4], [40, -12], [58, -34], [32, -26], [0, -5]])];

  /* ---------- launch: a flagstone flips up on its hinge and throws whoever stands on it ---------- */
  D.palette('t launch', { DEEP: '#6f5a4e', LIT: '#c4a98c', CORE: '#f6e8cf', INK: '#2c2226' });
  const FLAG = shape([[-86, 0], [-92, 66], [-78, 74], [-84, 148], [-22, 160], [-14, 148], [70, 154], [92, 128], [82, 40], [90, 0]]), FLAGLIT = shape([[-86, 0], [-92, 66], [-78, 74], [-84, 148], [-22, 160], [-48, 120], [-40, 60], [-56, 0]]), RIFT = shape([[10, 160], [-2, 118], [22, 92], [8, 50], [2, 88], [-14, 122]]), PIT = shape([[-82, 0], [-86, -66], [-80, -140], [-20, -152], [66, -146], [86, -122], [84, 0]]);
  /* what it looks like from below: torn earth still hanging on it */
  const EARTH = shape([[-70, 12], [-78, 60], [-62, 78], [-70, 134], [-20, 140], [-8, 112], [12, 138], [60, 130], [74, 96], [56, 76], [68, 20], [22, 30], [4, 10], [-22, 34]]), CLOD = shape([[-20, 0], [-26, 16], [-8, 30], [4, 20], [22, 24], [26, 2], [8, -14]]);

  /* ---------- sight: a paper lantern swings, and its light sweeps the street until it finds somebody ---------- */
  D.palette('t sight', { DEEP: '#d88a1f', LIT: '#ffdc7a', CORE: '#fffbe6', INK: '#3a2320' });
  const LAMP = shape([[-26, -8], [-50, -26, 1], [-58, -58, 1], [-46, -92, 1], [-24, -104], [26, -106], [46, -90, 1], [57, -56, 1], [50, -24, 1], [28, -8]]), LAMPIN = shape([[-14, -20], [-32, -40, 1], [-34, -66, 1], [-16, -90], [14, -92], [32, -62, 1], [28, -36, 1], [14, -20]]), LID = shape([[-34, -12], [-22, 4], [-8, 6], [-6, 20], [8, 20], [9, 6], [24, 4], [36, -10]]), FOOTING = shape([[-28, -100], [-20, -116], [-5, -118], [-9, -146], [2, -160], [9, -144], [6, -118], [22, -114], [28, -100]]);
  const FOUND = [[[-1, .55], [-1, 1], [-.5, 1], [-.62, .86], [-.86, .86], [-.86, .62]], [[1, .4], [1.04, 1.06], [.4, 1], [.52, .86], [.88, .88], [.86, .5]], [[-1.04, -.5], [-1, -1.06], [-.36, -1], [-.5, -.86], [-.86, -.88], [-.88, -.6]], [[1, -.62], [1, -1], [.56, -1], [.66, -.86], [.86, -.86], [.86, -.7]]].map(p => shape(p.map(([x, y]) => [x * 100, y * 100])));

  /* ---------- break: three blows knock somebody's armor off, plate by plate ---------- */
  D.palette('t break', { DEEP: '#8a4a2c', LIT: '#e09a5e', CORE: '#fff3dc', INK: '#3a2028' });
  /* [the plate, its lit part, where it goes, which blow] */
  const PLATES = [
    [shape([[-34, 144], [-44, 170], [-78, 180], [-106, 156], [-138, 152], [-117, 128], [-114, 98], [-72, 106], [-44, 114]]), shape([[-46, 162], [-76, 171], [-101, 149], [-112, 146], [-72, 150], [-52, 144]]), [-1, .9], 0],
    [shape([[34, 144], [48, 176], [82, 182], [110, 152], [132, 142], [114, 124], [106, 94], [70, 108], [46, 112]]), shape([[50, 168], [79, 173], [103, 149], [78, 154], [54, 148]]), [1, .7], 1],
    [shape([[-40, 140], [-20, 128], [0, 136], [-8, 104], [10, 76], [-4, 44], [2, 12], [-34, 24], [-46, 60], [-54, 104]]), shape([[-36, 130], [-22, 118], [-16, 96], [-28, 70], [-26, 36], [-40, 62], [-46, 102]]), [-.7, .3], 2],
    [shape([[0, 136], [24, 126], [42, 142], [55, 102], [47, 58], [34, 22], [2, 12], [-4, 44], [10, 76], [-8, 104]]), shape([[14, 118], [26, 114], [20, 84], [28, 52], [16, 60], [18, 82]]), [.8, .5], 2]];
  const DENT = shape([[-70, 34], [-20, 10], [-28, -8], [6, -4], [66, -44], [30, 0], [44, 12], [10, 14], [-6, 30], [-14, 18]]);

  /* ---------- rally: a war banner is rammed into the street and catches the wind ---------- */
  D.palette('t rally', { DEEP: '#b06a12', LIT: '#f3b53a', CORE: '#fff4cf', INK: '#3a2a2c' });
  const STAFF = shape([[-5, -6], [-8, 262], [-20, 270], [-2, 306], [15, 272], [7, 262], [6, -6]]);
  /* the cloth, cut in enough points that it can wave: its upper edge, the torn tails, its lower edge */
  const CLOTH = shape([...Array.from({ length: 10 }, (_, i) => [i * 21, 252 - i * 1.2]), [214, 236], [176, 222], [196, 208], [150, 196], [206, 178], [182, 170], [170, 150], ...Array.from({ length: 8 }, (_, i) => [148 - i * 21, 146 + (i % 3 === 1 ? -7 : i % 2 * 4)])]), FOLD2 = shape([...Array.from({ length: 6 }, (_, i) => [60 + i * 20, 249 - i]), [148, 216], [120, 204], ...Array.from({ length: 4 }, (_, i) => [108 - i * 14, 172 - i * 8])]), CREST = shape([[24, 232], [46, 226], [84, 196], [50, 162], [22, 166], [54, 197]]);

  return [{
    key: 'shield',
    name: 'Shields and barriers',
    say: 'A tall shield drops in front of you, takes a hit, and falls apart along the crack.',
    style: 2,
    lasts: 1.7,
    pic: .32,
    play(S) {
      const HIT = .5, BREAK = 1.05, side = Math.abs(S.dx), low = Math.max(0, -S.dy), away = 112 + 26 * low;
      const cast = { ...S.me, x: S.me.x + S.dx * away, y: S.me.y + S.dy * away };
      /* something comes flying at it from the other side */
      S.play({ ...S.foe, dx: -S.dx, dy: -S.dy }, HIT, (q, t) => {
        const k = clamp((t - .34) / (HIT - .34), 0, 1), w = Math.hypot(S.foe.x - cast.x, S.foe.y - cast.y);
        if (k > 0) D.flat(D.K.top, spot(q.C, q.b, (w - 20) * k, 0), q.b, [[-120 * k, 0, 0], [-60, 2, 5], [-8, 0, 13], [10, 0, 8], [24, 0, 0]].map(([x, y, h]) => [x, y, h, h]), { lead: .9 });
      }, { color: 'ember' });
      const draw = (q, t) => {
        const drop = pop(t - .02, .05), hit = t - HIT, push = hit > 0 ? Math.exp(-hit * 11) * Math.cos(hit * 34) : 0, crack = hit > 0 ? 3.5 : 0, fall = Math.max(0, t - BREAK), k = clamp(fall / .42, 0, 1), big = 1.08 - .28 * low, m = S.dx < 0 ? -1 : 1, C = [q.x - S.dx * 16 * push, q.y - S.dy * 16 * push, 4], sx = mix(1.05, .74, side) * m;
        if (t < .02) return;
        const o = { y: 190 * (1 - Math.min(1, drop)), s: big, sx: sx * (2 - Math.min(1.1, drop)) ** -.6, sy: 1 + .5 * (1 - Math.min(1, drop)), a: -.13 * push * m };
        behind([q.x, q.y, 100], 200, .55 * (1 - clamp((t - .9) / .5, 0, 1)));
        if (!k) put(1, C, STAND, BACK, D.C.GHOST, { ...o, x: -9 * m }, .5);
        for (const [i, [P, IN, [x, y]]] of GUARD.entries()) {
          const w = { ...o, x: (x * (crack + 170 * fall) + (o.x || 0)) * m, y: o.y + y * crack + 90 * y * fall - 620 * fall * fall * (1 + i * .2), a: o.a - x * 2.6 * fall * m, s: big * (1 - k ** 2.4) };
          if (k < 1) { const flash = hit > 0 && hit < .07; put(3, C, STAND, P, flash ? D.C.LIT : D.C.DEEP, w); put(4, C, STAND, IN, flash ? D.C.CORE : D.C.LIT, w); }
        }
        if (hit < .0) put(5, C, STAND, BOSS, D.C.CORE, o);
        if (hit > 0) bits(SCRAP, [q.x, q.y, 110], q.seed, hit, 9, { v: 330, up: 160, life: .42, wide: 1.2, a0: m > 0 ? .3 : Math.PI - .3 });
        if (fall > 0) bits(SCRAP, [q.x, q.y, 80], q.seed + 4, fall, 10, { v: 200, up: 120, life: .5, s: .9 });
      };
      S.play(cast, 1.7, draw, { color: 't shield', under: S.dy > .3 });
    }
  }, {
    key: 'heal',
    name: 'Heals',
    say: 'Four broad strokes make a cross behind you, and small crosses rise.',
    style: 2,
    lasts: 1.5,
    pic: .34,
    play(S) {
      S.play({ ...S.me }, 1.5, (q, t) => {
        const C = [q.x, q.y + 22, 104], turn = -.55 * (1 - pop(t, .08));
        under(() => {
          behind(C, 260, .75 * (1 - clamp(t / 1.2, 0, 1)));
          for (const [i, [a, len, w, late]] of CROSS.entries()) {
            const p = pop(t - late, .05), z = leave(t, .62 + .05 * i, 1.15 + .05 * i), o = { a: a + turn, sx: len * p * (1 + .12 * z), sy: w * Math.min(1, p) * (1 - .5 * z), x: Math.cos(a) * 26 * z, y: Math.sin(a) * 10 * z + 34 * z };
            if (p <= 0 || z >= 1) continue;
            if (z > 0) { D.K.flame.fill(C, CARD, ARM, q.seed + i * 3, .1 + .9 * z, { heat: .1, hot: [20, 0], size: 170, where: o }); continue; }
            put(2, C, CARD, ARM, D.C.LIT, o);
            put(3, C, CARD, SHADY, D.C.DEEP, o);
            put(4, C, CARD, SPINE, D.C.CORE, o);
          }
        });
        const g = dice(q.seed);
        for (let i = 0; i < 9; i++) {
          const f = (t - .12 - i * .05) / g(.6, .95), a = i * 2.4 + 1.1, r = g(56, 104), s = [1.9, .65, 1.1, .5][i % 4] * Math.sin(Math.PI * clamp(f, 0, 1)) ** .5;
          if (f > 0 && f < 1) around(a, () => put(6, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 14 + 170 * out(f, 1.7)], CARD, PLUS, i % 3 ? D.C.LIT : D.C.CORE, { s, a: .16 * Math.sin(i + t * 4) }));
        }
      }, { color: 't heal', follow: S.u });
    }
  }, {
    key: 'speed',
    name: 'Speed boosts and dash trails',
    say: 'Three arrows light up on the road, and whoever runs over them pulls a torn tail.',
    style: 2,
    far: 620,
    lasts: 1.4,
    pic: .3,
    play(S) {
      const GO = .16;
      S.at(GO, () => S.run(400, .4));
      S.play({ ...S.me }, 1.4, (q, t) => {
        for (const [i, [at, s]] of [[66, .5], [176, .84], [345, 1.34]].entries()) {
          const T1 = t - i * .05, p = pop(T1, .05), lit = t - GO - .05 - i * .075, z = leave(t, .62 + i * .06, 1.1 + i * .06), on = lit > 0 && lit < .3;
          if (p <= 0 || z >= 1) continue;
          const go = at + (lit > 0 ? 34 * out(lit / .25) : -24 * (1 - Math.min(1, p))) + 80 * z, o = { x: go, s, sx: p * (lit > 0 ? 1 + .3 * Math.exp(-lit * 9) : 1), sy: (1 - z) * Math.min(1, p) };
          put(1, [q.x, q.y, 5], q.f, ARROW, D.C.GHOST, { ...o, x: o.x - 13 }, .55);
          put(2, [q.x, q.y, 5], q.f, ARROW, on ? D.C.LIT : D.C.DEEP, o);
          put(3, [q.x, q.y, 5], q.f, ARROWIN, on ? D.C.CORE : D.C.LIT, o);
        }
      }, { color: 't speed', under: true });
      S.play({ ...S.me, z: 62 }, .8, (q, t) => {
        const P = through(TAIL, [0, .1, .28, .48, .78], t), m = q.dx < 0 ? -1 : 1, z = leave(t, .34, .8);
        behind(q.C, 150, .5 * (1 - t / .8));
        D.K.flame.fill(spot(q.C, q.w, -10, -6), q.w, shape(P), q.seed + 2, z, { ghost: 1, alpha: .35 * (1 - z), where: { sy: 1.25 * m } });
        D.K.flame.fill(q.C, q.w, shape(P), q.seed, z * .75, { heat: .8, hot: [10, 0], size: 330, where: { sy: m } });
        bits(SCRAP, spot(q.C, q.w, -90, 0), q.seed, t, 7, { v: 260, up: 60, life: .5, wide: .5, a0: Math.atan2(-q.dy, -q.dx), fall: 100, L: 5 });
      }, { color: 't speed', under: true, wait: GO, follow: S.u });
    }
  }, {
    key: 'stun',
    name: 'Stuns',
    say: 'A knock on the head, and a fat spiral turns over it until it comes undone.',
    style: 2,
    lasts: 2,
    pic: .5,
    play(S) {
      S.at(.02, () => S.shove(26, .16));
      S.play({ ...S.foe, z: 120 }, .3, (q, t) => {
        const p = pop(t, .03), z = leave(t, .09, .3), m = q.dx < 0 ? -1 : 1, o = { sx: p * (1 - .55 * z), sy: m * p * (1 - z) };
        behind(q.C, 190, .9 * (1 - t / .3));
        put(3, q.C, q.w, KNOCK, D.C.LIT, { ...o, s: 1.15 });
        put(4, q.C, q.w, KNOCKIN, D.C.CORE, o);
      }, { color: 't stun' });
      S.play({ ...S.foe }, 1.9, (q, t) => {
        const p = pop(t, .09), z = leave(t, 1.3, 1.85), C = [q.x, q.y, 218 + 5 * Math.sin(t * 5)], turn = -t * 5.2 + 1.2 * z, r = 82 * p * (1 + .55 * z), n = 2 - 1.1 * z, w = 16 * Math.min(1, p) * (1 - z) ** .7, b = D.turned(CARD, .13 * Math.sin(t * 3.1)), B = D.K.top;
        if (z < 1) {
          B.strip(2, spot(C, b, 0, -9), b, coil(turn, r, n, w, z, .6 * z), D.C.DEEP);
          B.strip(3, C, b, coil(turn, r, n, w, z, .6 * z), D.C.LIT);
          if (z < .5) B.strip(4, spot(C, b, 0, 1.5), b, coil(turn, r, n, w * .42, z, .52), D.C.CORE);
        }
      }, { color: 't stun', wait: .1, follow: S.t });
    }
  }, {
    key: 'slow',
    name: 'Slows',
    say: 'Feet stuck in a thick puddle: every step pulls long strands until they snap.',
    style: 2,
    lasts: 2,
    pic: .72,
    play(S) {
      const F = S.foe, m = S.dx < 0 ? -1 : 1;
      S.at(.15, () => S.shove(190, 1.6));
      S.play({ ...F }, 2, (q, t) => {
        const p = pop(t, .07), z = leave(t, 1.35, 1.95), C = [q.x, q.y, 5], [px, py] = D.env.POS ? D.env.POS(S.t) : [S.t.x, S.t.y], wob = p => [p[0] + 5 * Math.sin(p[1] * .05 + t * 4), p[1] + 4 * Math.sin(p[0] * .04 + t * 3.4)];
        if (z >= 1) return;
        const o = { s: .84, sx: m * (.35 + .65 * p) * (1 - .7 * z), sy: (.35 + .65 * p) * (1 - .8 * z), bend: wob };
        put(0, C, GROUND, MIRE, D.C.GHOST, { ...o, y: -9 }, .5);
        put(1, C, GROUND, MIRE, D.C.DEEP, o);
        put(2, C, GROUND, SKIN, D.C.LIT, o);
        put(2, C, GROUND, SKIN2, D.C.LIT, o);
        /* the strands: fat where they hold on, thinner the further they are pulled, and they let go one by one */
        const g = dice(q.seed), S0 = [q.x, q.y, 4], B = D.K.top;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU + g(-.3, .3), r = g(44, 92), from = onto(S0, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .8, 6), to = onto(S0, px + g(-20, 20), py, g(34, 104)), L = Math.hypot(to[0] - from[0], to[1] - from[1]), snap = .8 + i * .13, back = clamp((t - snap) / .2, 0, 1), w = [27, 10, 17][i % 3] * clamp(120 / (60 + L), .3, 1), up = Math.min(1, p) * (1 - back), row = (dy, k) => Array.from({ length: 13 }, (_, j) => { const f = j / 12 * up, fat = w * k * (.3 + .9 * (2 * j / 12 - 1) ** 4 + (back ? .4 * j / 12 : 0)); return [mix(from[0], to[0], f), mix(from[1], to[1], f) + dy - 20 * Math.sin(Math.PI * j / 12) * (1 - L / 420), fat, fat]; });
          if (t < .1 || up <= .02) continue;
B.strip(3, near(S0, 40), STAND, row(-4, 1), '#38428f');
          B.strip(4, near(S0, 40), STAND, row(0, .72), D.C.LIT);
        }
        const hold = Math.min(1, p) * (1 - leave(t, 1.5, 1.9));
        if (hold > .02) { put(5, [px, py - 8, 4], STAND, CLUMP, D.C.DEEP, { s: 1.1, sx: m, sy: hold }); put(6, [px, py - 8, 4], STAND, CLUMPIN, D.C.LIT, { s: 1.1, sx: m, sy: hold }); }
      }, { color: 't slow', under: true });
    }
  }, {
    key: 'root',
    name: 'Roots',
    say: 'Four iron pegs are driven into the street, and tight straps hold the feet between them.',
    style: 2,
    lasts: 1.9,
    pic: .5,
    play(S) {
      const OUT = 1.25;
      S.play({ ...S.foe }, 1.9, (q, t) => {
        for (const [i, [x, y, lean, late, big]] of PEGS.entries()) {
          const T1 = t - late, C = [q.x + x, q.y + y, 3], down = clamp(T1 / .07, 0, 1), hit = T1 - .07, free = Math.max(0, t - OUT - i * .06), k = free / .45, shake = hit > 0 && !free ? .1 * Math.exp(-hit * 10) * Math.sin(hit * 50) + (t > .75 ? .035 * Math.sin(t * 31 + i * 2) : 0) : 0, lay = y > 0 ? 1 : 6;
          if (T1 <= 0 || k >= 1) continue;
          const o = { s: big * (1 - k ** 3), sy: 1 + .7 * (1 - down), y: 260 * (1 - down) + 420 * free - 1100 * free * free, x: Math.sign(x) * 190 * free, a: lean + shake + 9 * free * -Math.sign(x) };
          if (down >= 1 && !free) put(0, [C[0], C[1], 5], GROUND, HOLE, D.C.INK, { s: 1.15 * big, a: i * 1.7 });
          /* the strap: thrown over slack, and tight a moment later */
          const pull = clamp((t - .26 - i * .03) / .07, 0, 1), slack = 34 * (1 - pull) * Math.sin(t * 30 + i) + 22 * (1 - pull);
          if (hit > .02 && !(free > .14)) {
            const S0 = [q.x, q.y, 4], a = onto(S0, C[0] + Math.sin(-lean) * 88 * big, C[1], 88 * big), b = onto(S0, q.x + Math.sign(x) * 24, q.y, 34 + (i > 1 ? 10 : 0)), n = clamp(hit / .1, 0, 1) * (1 - free / .14);
            const P = v => Array.from({ length: 11 }, (_, j) => { const f = j / 10 * n; return [mix(a[0], b[0], f), mix(a[1], b[1], f) - slack * Math.sin(Math.PI * f), v * big ** .7 * (1 + .35 * Math.abs(2 * f - 1)), v * big ** .7 * (1 + .35 * Math.abs(2 * f - 1))]; });
            D.K.top.strip(lay, S0, STAND, P(8), D.C.DEEP);
            D.K.top.strip(lay + 1, S0, STAND, P(8).map(p => [p[0], p[1] + 3.6, 2.8, 2.8]), D.C.LIT);
          }
          put(lay, C, STAND, PEG, '#574850', o);
          put(lay + 1, C, STAND, PEGLIT, i % 2 ? '#a3949b' : '#baabb0', o);
          if (hit > 0) bits(SCRAP, [C[0], C[1], 10], q.seed + i, hit, 4, { v: 130, up: 150, life: .4, s: .7, wide: 1 });
        }
        /* the straps cross in front of the shins */
        const on = clamp((t - .28) / .06, 0, 1), off = clamp((t - OUT) / .12, 0, 1);
        if (on > 0 && off < 1) for (const [z, a, c] of [[36, .16, 'DEEP'], [46, -.14, 'DEEP'], [39.5, .16, 'LIT']]) D.K.top.strip(c === 'LIT' ? 7 : 6, [q.x, q.y - 14, z], STAND, [[-30, 0], [-12, -5], [10, -5], [30, 1]].map(([x, y]) => [x * on, y + x * a, (c === 'LIT' ? 2.6 : 7) * (1 - off), (c === 'LIT' ? 2.6 : 7) * (1 - off)]), D.C[c]);
      }, { color: 't root' });
    }
  }, {
    key: 'stealth',
    name: 'Stealth and camouflage',
    say: 'A cloak wraps round you and falls to the street empty. Only footprints go on.',
    style: 2,
    lasts: 2.1,
    pic: .2,
    play(S) {
      const size = sized(S.u), m = S.dx < 0 ? -1 : 1;
      S.at(.2, () => { size.v = .01; });
      S.at(.34, () => S.run(270, 1));
      S.at(1.52, () => { size.v = 1; });
      S.at(2.05, size.back);
      const cloth = (C, t, age, seed) => {
        const P = shape(through(CLOAK, CLOAKS, t)), o = { sx: 1.16 * m, s: 1.16 };
        if (age > 0) return D.K.flame.fill(C, STAND, P, seed, age, { heat: .3, hot: [-40, 10], size: 160, where: o });
        put(3, C, STAND, P, D.C.DEEP, o);
        put(4, C, STAND, shape(through(FOLDS, CLOAKS, t)), D.C.LIT, o);
        if (t > .1 && t < .27) put(5, C, STAND, HOOD, D.C.GHOST, o);
      };
      S.play({ ...S.me }, .95, (q, t) => cloth(near([q.x, q.y - 34, 4], 210), Math.min(t, .46), t < .5 ? 0 : .06 + .94 * leave(t, .5, .95), q.seed), { color: 't stealth' });
      S.play({ ...S.me }, 2, (q, t) => {
        for (let i = 0; i < 6; i++) {
          const T1 = t - .4 - i * .13, z = leave(T1, .4, .85), at = 44 + i * 40;
          if (T1 > 0 && z < 1) { put(2, [q.x, q.y, 5], q.f, FOOT, D.C.GHOST, { x: at - 3, y: (i % 2 ? -17 : 17) - 3, sx: 1 - .4 * z, sy: 1 - z, s: 1.1 }, .6); put(3, [q.x, q.y, 5], q.f, FOOT, T1 < .1 ? D.C.CORE : D.C.LIT, { x: at, y: i % 2 ? -17 : 17, sx: 1 - .4 * z, sy: 1 - z, s: 1.1 }); }
        }
      }, { color: 't stealth', under: true });
      /* the cloak is thrown off again: the same drawing, backwards */
      S.play({ ...S.me, x: S.me.x + S.dx * 270, y: S.me.y + S.dy * 270 }, .4, (q, t) => { const k = clamp(1 - t / .24, 0, 1); cloth([q.x, q.y + 8, 4], .13 * k, t < .2 ? 0 : (t - .2) / .2, q.seed); }, { color: 't stealth', wait: 1.45, under: true });
    }
  }, {
    key: 'marks',
    name: 'Marks and stacks',
    say: 'Three cuts are counted over the head. The fourth goes across, and all of them come down.',
    style: 2,
    lasts: 1.8,
    pic: .98,
    play(S) {
      const AT = [.06, .32, .58, .84], DOWN = 1.14;
      for (const at of AT) S.at(at, () => S.shove(6, .08));
      S.play({ ...S.foe }, 1.8, (q, t) => {
        const fall = clamp((t - DOWN) / .07, 0, 1), after = t - DOWN - .07, z = leave(after, .06, .42), s = after > 0 ? 1.75 : .86, C = [q.x, q.y, after > 0 ? 100 : mix(250, 100, fall)], pull = t > DOWN - .14 && t < DOWN ? 12 : 0;
        if (z >= 1) return;
        if (after > 0) behind(C, 260, .9 * (1 - clamp(after / .3, 0, 1)));
        else behind(C, 110, .35);
        for (let i = 0; i < 4; i++) {
          const T1 = t - AT[i], p = pop(T1, .035), hot = T1 < .09 || t > DOWN - .14, L = after > 0 ? 6 : 3;
          if (T1 <= 0) continue;
          const o = i < 3 ? { x: (i - 1) * 44 * s, y: pull + (i === 1 ? 5 : 0) + 60 * (1 - Math.min(1, p)), s: s * [1.12, .7, .9][i], sx: (2 - Math.min(1.2, p)) * (1 - z), sy: Math.min(1.1, p) * (1 + .5 * z), a: -.16 + i * .05 } : { y: pull, s, sx: p * (1 + .4 * z), sy: 1 - z };
          put(L, C, CARD, i < 3 ? CUTS[i] : ACROSS, hot ? D.C.LIT : D.C.DEEP, o);
          if (z < .7) put(L + 1, C, CARD, i < 3 ? CUTIN : ACROSSIN, hot ? D.C.CORE : D.C.LIT, o);
          if (T1 < .3 && t < DOWN) bits(SCRAP, [C[0] + (i < 3 ? (i - 1) * 38 : 60), C[1], C[2] - 20], q.seed + i, T1, 4, { v: 110, up: 40, life: .3, s: .5 });
        }
        if (after > 0) bits(SCRAP, C, q.seed + 9, after, 14, { v: 420, up: 120, life: .5, s: 1.1 });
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
        for (const [i, [w, r, s, late]] of [[2.6, .6, .8, .02], [1.5, .5, 1.35, 0], [.6, .66, .52, .04], [3.75, .7, .44, .05], [5.5, .7, .66, .03]].entries()) {
          const T1 = after - late, p = pop(T1, .045), g = leave(T1, .24, .62), x = Math.cos(w) * A * r;
          if (T1 > 0 && g < 1) for (const [F, c, L] of [[FIN, 'DEEP', 1], [FININ, i % 2 ? 'LIT' : 'CORE', 2]]) put(L + (w > 3.14 ? 3 : 0), [q.x + x, q.y + Math.sin(w) * A * r, 4], STAND, F, D.C[c], { s, sx: (x < 0 ? -1 : 1) * (1 - g), sy: p * (1 + .25 * g), a: x < 0 ? .34 : -.34 });
        }
        bits(SCRAP, [q.x, q.y, 20], q.seed, after, 14, { v: 330, up: 380, life: .7, s: 1.1 });
      }, { color: 't zone', under: true });
    }
  }, {
    key: 'transform',
    name: 'Transformations and empowered states',
    say: 'A husk closes round you, splits open, and something bigger with a burning mane stands there.',
    style: 2,
    lasts: 2.3,
    pic: .82,
    play(S) {
      const OPEN = .5, END = 1.8, size = sized(S.u);
      S.at(.12, () => { size.v = .9; });
      S.at(OPEN, () => { size.v = 1.4; });
      S.at(OPEN + .08, () => { size.v = 1.28; });
      S.at(END + .06, () => { size.v = 1.1; });
      S.at(END + .14, size.back);
      S.play({ ...S.me }, 1.1, (q, t) => {
        const T1 = t - OPEN, shut = pop(t, .06), beat = T1 < 0 ? .06 * Math.max(0, Math.sin((t - .12) * 24)) * clamp((t - .12) * 5, 0, 1) : 0, go = T1 > 0 ? out(T1 / .3) : 0, z = leave(T1, .2, .58), C = near([q.x, q.y - 34, 4], T1 > 0 ? 40 : 210), big = 1.02;
        if (T1 < 0) { behind([q.x, q.y, 100], 230, t * 1.4); put(5, C, STAND, SEAM, D.C.CORE, { s: big, sx: .5 + 1.5 * clamp((t - .15) / .3, 0, 1), sy: shut }); }
        if (z < 1) for (const [i, H] of HUSK.entries()) {
          const w = i ? 1 : -1, o = { x: w * (90 * (1 - Math.min(1, shut)) + 5 * beat * 20 + 96 * go), y: 70 * go - 120 * go * go, s: big, a: -w * (.2 * (1 - Math.min(1, shut)) + 1.25 * go), sx: (1 + beat) * (1 - z), sy: Math.min(1.05, shut) * (1 - z) }, L = T1 > 0 ? 2 : 6;
          put(L, C, STAND, H, D.C.INK, o);
          for (const R of RIBS[i]) put(L + 1, C, STAND, R, i ? '#6d4a78' : '#8a6596', o);
        }
        if (T1 > 0) bits(SCRAP, [q.x, q.y, 110], q.seed, T1, 12, { v: 420, up: 260, life: .55, s: 1.3 });
      }, { color: 't transform', follow: S.u });
      S.play({ ...S.me }, END + .4 - OPEN, (q, t) => {
        const m = S.dx < 0 ? -1 : 1, p = pop(t, .06), z = leave(t, END - OPEN - .15, END - OPEN + .35), n = held(t, 12), sway = v => [v[0] * (1 + .05 * Math.sin(n * 2.1 + v[1] * .02)) + v[1] * .09 * Math.sin(n * 1.3 + v[1] * .013), v[1] * (1 + .05 * Math.sin(n * 1.9 + v[0] * .04))];
        behind([q.x, q.y, 110], 290, .7 * (1 - z));
        D.K.flame.fill([q.x - 16 * m, q.y + 20, 4], STAND, MANE, q.seed + 7, z, { ghost: 1, alpha: .5 * (1 - z), where: { sx: .84 * m, sy: .86 * p, bend: sway } });
        D.K.flame.fill([q.x, q.y + 14, 4], STAND, MANE, q.seed, z, { heat: .7, hot: [0, 60], size: 270, where: { sx: .84 * m, sy: .9 * p, bend: sway } });
      }, { color: 't transform', under: true, wait: OPEN, follow: S.u });
    }
  }, {
    key: 'execute',
    name: 'Executes',
    say: 'A slanted blade hangs between two posts, waits a moment, and drops.',
    style: 2,
    lasts: 1.7,
    pic: .34,
    play(S) {
      const DROP = .58;
      S.play({ ...S.foe }, 1.7, (q, t) => {
        const up = pop(t, .06), fall = clamp((t - DROP) / .075, 0, 1) ** 2, after = t - DROP - .075, z = leave(after, .42, .9), jolt = after > 0 ? 9 * Math.exp(-after * 12) * Math.sin(after * 60) : 0, C = [q.x + jolt, q.y + 24, 4];
        if (z >= 1) return;
        /* the posts: they break apart to both sides at the end */
        for (const w of [-1, 1]) { const o = { x: w * (90 + 40 * z), y: -30 * z, s: .9, sx: w * (1 - z * .6), sy: up * (1 - z), a: -w * .5 * z }; put(1, C, STAND, POST, D.C.INK, o); put(2, C, STAND, POSTLIT, '#6b4a5a', o); }
        const rise = clamp((t - .06) / .2, 0, 1), y = mix(mix(16, 132, out(rise)) + (t > .3 ? 7 * clamp((t - .3) / .2, 0, 1) : 0), -4, fall), o = { y, sx: 1 - .5 * z, sy: (1 + .5 * Math.sin(Math.PI * fall)) * (1 - z), s: .88 };
        if (t > .06) {
          put(3, C, STAND, AXE, '#8b8596', o);
          put(4, C, STAND, WEIGHT, D.C.INK, o);
          put(5, C, STAND, BEVEL, D.C.CORE, o);
          if (fall > 0 && after < .12) put(2, C, STAND, AXE, D.C.DEEP, { ...o, y: y + 70, sy: 2.2 * (1 - clamp(after / .12, 0, 1)) }, .85);
        }
        if (after > 0) { behind([q.x, q.y, 70], 280, .9 * (1 - clamp(after / .4, 0, 1))); const r = 150 * out(after / .16); D.K.low.strip(3, [q.x, q.y + 10, 5], GROUND, [[-r, 0, 0], [-r * .45, 6, 6], [r * .1, -3, 9], [r * .5, 5, 5], [r, -2, 0]].map(([x, y, w]) => [x, y, w * (1 - z), w * (1 - z)]), D.C.INK); }
      }, { color: 't execute', under: true });
      /* the cut goes out to both sides, flat and torn */
      S.play({ ...S.foe, z: 104 }, .55, (q, t) => {
        const p = pop(t, .035), z = leave(t, .1, .5), o = { sx: p * (1 + .35 * z), sy: (1 - z), s: .86, a: -.2 };
        put(6, q.C, CARD, SHEET, D.C.LIT, o);
        put(7, q.C, CARD, SHEETIN, D.C.CORE, o);
        bits(SCRAP, q.C, q.seed, t, 14, { v: 460, up: 260, life: .55, s: 1.2 });
      }, { color: 't execute', wait: DROP + .07 });
    }
  }, {
    key: 'silence',
    name: 'Silences',
    say: 'A heavy padlock drops over the head and snaps shut, and the voice falls down in pieces.',
    style: 2,
    lasts: 1.9,
    pic: .56,
    play(S) {
      const SNAP = .3, FREE = 1.35, m = S.dx < 0 ? 1 : -1;
      S.play({ ...S.foe }, 1.9, (q, t) => {
        const drop = clamp((t - .06) / .16, 0, 1) ** 1.6, shut = pop(t - SNAP, .03), free = Math.max(0, t - FREE), k = clamp(free / .48, 0, 1), jolt = t > SNAP && !free ? Math.exp(-(t - SNAP) * 9) * Math.sin((t - SNAP) * 44) : 0, C = [q.x, q.y, 268], hang = .05 * Math.sin(t * 3.4), g = dice(q.seed);
        /* the voice: three strokes out of the mouth, cut off */
        for (const [i, V] of VOICE.entries()) { const cut = Math.max(0, t - SNAP), z = clamp(cut / g(.4, .55), 0, 1), p = pop(t - i * .03, .05) * (.85 + .15 * Math.sin(t * 40 + i)); if (z < 1) put(2, [q.x, q.y, 118], CARD, V, i === 1 ? D.C.CORE : D.C.LIT, { x: m * (44 + 60 * cut), y: 30 * cut - 700 * cut * cut, s: 1.1 * (1 - z ** 3), sx: m * p, a: m * cut * (i - 1.4) * 4 }); }
        if (t < .06 || k >= 1) return;
        if (t > SNAP) behind([q.x, q.y, 200], 150, .5 * Math.exp(-(t - SNAP) * 4));
        const o = { y: 210 * (1 - drop) - 760 * free * free, s: .72 * (1 - k ** 3), sy: 1 + .35 * (1 - drop) - .12 * jolt, a: hang + .1 * jolt + 1.4 * free }, up = { ...o, y: o.y + (30 * (1 - Math.min(1.1, shut)) + (free ? 34 : 0)) * o.s, a: o.a + (free ? .5 : 0) };
        put(3, C, CARD, SHACKLE, D.C.DEEP, up);
        put(4, C, CARD, SHACKLIT, D.C.LIT, up);
        put(5, C, CARD, CASE, D.C.DEEP, o);
        put(6, C, CARD, CASELIT, D.C.LIT, o);
        put(7, C, CARD, KEYHOLE, t > SNAP && t < SNAP + .12 ? D.C.CORE : D.C.INK, o);
        if (t > SNAP) bits(SCRAP, [q.x, q.y, 262], q.seed, t - SNAP, 8, { v: 300, up: 110, life: .35, s: .7 });
      }, { color: 't silence', follow: S.t });
    }
  }, {
    key: 'launch',
    name: 'Knock ups',
    say: 'A flagstone flips up on its hinge and throws whoever stands on it into the air.',
    style: 2,
    lasts: 1.6,
    pic: .34,
    play(S) {
      const GO = .1;
      S.at(GO + .03, () => { S.t.up = .95; }); // the knock up of the rules: it lifts them and puts them down again
      S.play({ ...S.foe }, 1.6, (q, t) => {
        const T1 = t - GO, back = clamp((t - 1) / .16, 0, 1) ** 2, turn = T1 < 0 ? .06 * Math.sin(t * 90) * t * 10 : 1.95 * pop(T1, .055) * (1 - back), below = turn > 1, z = leave(t, 1.25, 1.6), C = [q.x, q.y + 78, 5], c = Math.cos(turn), n = Math.sin(turn), b = { u: [1, 0, 0], v: [0, -c, n] }, th = [0, n * 13, c * 13], low = [C[0] - th[0], C[1] + th[1], C[2] + 1], o = { sx: 1 - .1 * z, sy: 1 };
        const al = 1 - z;
        put(0, C, GROUND, PIT, D.C.INK, null, al);
        if (T1 > 0) {
          bits(CLOD, [q.x, q.y, 20], q.seed, T1, 11, { v: 230, up: 640, life: .8, s: .8, fall: 1100, L: 3 });
        }
        /* the stone: its edge, then its face. We see it from below while it stands */
        put(3, low, b, FLAG, '#54433d', o, al);
        put(4, C, b, FLAG, below ? D.C.DEEP : '#9b8b80', o, al);
        put(5, C, b, below ? EARTH : FLAGLIT, below ? '#4a3832' : D.C.LIT, o, al);
        if (!below) put(6, C, b, RIFT, '#54433d', o, al);
        if (t > 1.14) bits(SCRAP, [q.x, q.y - 60, 8], q.seed + 3, t - 1.14, 10, { v: 260, up: 120, life: .4 });
      }, { color: 't launch', under: true });
    }
  }, {
    key: 'sight',
    name: 'Sight and reveals',
    say: 'A paper lantern swings over you, and its light sweeps the street until it finds somebody.',
    style: 2,
    far: 380,
    lasts: 2.1,
    pic: .95,
    play(S) {
      const FIND = .72;
      S.play({ ...S.me }, 2.1, (q, t) => {
        const p = pop(t, .07), z = leave(t, 1.6, 2.05), swing = t < FIND ? .62 * Math.cos(clamp(t / FIND, 0, 1) ** 1.2 * Math.PI * 1.5) : 0, settle = t > FIND ? .12 * Math.exp(-(t - FIND) * 5) * Math.sin((t - FIND) * 18) : 0, a = swing + settle, L = 470 * out(t / .2) * (1 - .15 * z), wide = (t > FIND ? .2 : .27) * (1 - z), G = [q.x, q.y, 5], B = D.K.low;
        /* the light on the street: a long wedge with an uneven far end */
        const wedge = (w, l, c, al, Ly) => B.fill(Ly, G, q.f, shape([[26, -9], [26, 9], ...[[1, .93], [.62, 1], [.3, .965], [0, 1.03], [-.4, .97], [-.7, 1.01], [-1, .9]].map(([f, r]) => [Math.cos(a + w * f) * l * r, Math.sin(a + w * f) * l * r])]), c, al);
        if (z < 1) { wedge(wide * 1.5, L * 1.04, D.C.DEEP, .3 * (1 - z), 1); wedge(wide, L, D.C.LIT, .42 * (1 - z), 2); wedge(wide * .42, L * .93, D.C.CORE, .4 * (1 - z), 3); }
        if (z >= 1) return;
        const C = [q.x + q.dx * 26, q.y + q.dy * 26, 300], o = { y: 60 * (1 - Math.min(1, p)) + 40 * z, s: .92 * Math.min(1.1, p) * (1 - z), a: a * .5 };
        behind([C[0], C[1], C[2] - 56], 190, .8 * (1 - z));
        put(3, C, CARD, LAMP, D.C.DEEP, o);
        put(4, C, CARD, LAMPIN, D.C.CORE, o);
        /* its paper ribs */
        for (const [y, w] of [[-34, 47], [-57, 54], [-80, 47]]) { const c = Math.cos(o.a), n = Math.sin(o.a); D.K.top.strip(5, C, CARD, [-1, -.5, 0, .5, 1].map(x => { const X = x * w * o.s, Y = (y - 7 * (1 - x * x)) * o.s; return [X * c - Y * n, o.y + X * n + Y * c, 1.8, 1.8]; }), D.C.LIT); }
        put(5, C, CARD, LID, D.C.INK, o);
        put(5, C, CARD, FOOTING, '#b8322b', o);
      }, { color: 't sight', follow: S.u });
      /* found: four corners close round them */
      S.play({ ...S.foe }, 1.2, (q, t) => { const p = pop(t, .06), z = leave(t, .85, 1.18), s = (1.55 - .6 * Math.min(1.1, p)) * (1 + .3 * z); for (const [i, F] of FOUND.entries()) put(6, near([q.x, q.y, 84], 60), CARD, F, t < .12 ? D.C.CORE : i % 2 ? D.C.LIT : D.C.CORE, { s: s * (1 - .25 * z) }, 1 - z); }, { color: 't sight', wait: FIND, follow: S.t });
    }
  }, {
    key: 'break',
    name: 'Armor breaks',
    say: 'Three blows knock the armor off somebody, plate by plate.',
    style: 2,
    lasts: 1.7,
    pic: .5,
    play(S) {
      const HITS = [.28, .52, .8];
      for (const at of HITS) S.at(at, () => S.shove(at > .7 ? 60 : 14, .14));
      S.play({ ...S.foe }, 1.7, (q, t) => {
        const on = pop(t, .06), C = near([q.x - 6, q.y - 26, 4], 130);
        for (const [i, [P, IN, [x, y], hit]] of PLATES.entries()) {
          const T1 = t - HITS[hit], k = clamp(T1 / (.55 + i * .05), 0, 1), last = t - HITS[hit > 1 ? 1 : 0], jolt = T1 < 0 && last > 0 ? 5 * Math.exp(-last * 14) * Math.sin(last * 60) : 0;
          if (k >= 1) continue;
          const f = Math.max(0, T1), o = { x: (x * 260 + S.dx * 160) * f + jolt, y: 230 * y * f - 760 * f * f + 24 * (1 - Math.min(1, on)), a: -x * 7 * f, s: (1.14 - .3 * Math.min(1.15, on)) * (1 - k ** 3) }, L = T1 > 0 ? 6 : 3;
          put(L, C, STAND, P, D.C.DEEP, o);
          put(L + 1, C, STAND, IN, f > 0 && f < .06 ? D.C.CORE : D.C.LIT, o);
        }
        for (const [i, at] of HITS.entries()) {
          const T1 = t - at, z = leave(T1, .05, .24), x = [-66, 70, 0][i], y = [138, 134, 84][i], m = i % 2 ? -1 : 1;
          if (T1 > 0 && z < 1) put(7, C, STAND, DENT, D.C.CORE, { x, y, s: (i > 1 ? 1.15 : .8) * pop(T1, .03) * (1 - z), sx: m * (1 + .5 * z), a: i * .5 });
          if (T1 > 0) bits(SCRAP, [q.x + x, q.y - 20, y], q.seed + i, T1, i > 1 ? 12 : 6, { v: 320, up: 170, life: .45, s: i > 1 ? 1.1 : .8 });
        }
      }, { color: 't break', follow: S.t });
    }
  }, {
    key: 'rally',
    name: 'Rallies and team buffs',
    say: 'A war banner is rammed into the street, catches the wind, and its call runs over the ground.',
    style: 2,
    lasts: 2.2,
    pic: .62,
    play(S) {
      const LAND = .13, m = S.dx < -.02 ? 1 : -1, cast = { ...S.me, x: S.me.x - S.dx * 62 + (Math.abs(S.dx) < .3 ? 60 : 0), y: S.me.y - S.dy * 62 + 14 };
      S.play(cast, 2.2, (q, t) => {
        const drop = clamp(t / LAND, 0, 1) ** 2, T1 = t - LAND, z = leave(t, 1.7, 2.15), shake = T1 > 0 ? .09 * Math.exp(-T1 * 7) * Math.sin(T1 * 40) : 0, C = [q.x, q.y, 4], o = { y: 330 * (1 - drop) - 60 * z, a: shake - m * .06, sy: (1 + .3 * (1 - drop)) * (1 - z), sx: 1 - z * .5 };
        if (z >= 1) return;
        const open = clamp(pop(T1 - .04, .09), 0, 1.15), wave = v => { const f = v[0] / 200, on = Math.min(1, f * 2.2); return [v[0] * open * (1 - .07 * Math.sin(t * 9 - f * 5)), v[1] + on * (17 * Math.sin(t * 10 - f * 5.4) + 9 * Math.sin(t * 6.3 - f * 9)) - 46 * (1 - Math.min(1, open)) * f]; };
        behind([q.x + m * 80, q.y, 190], 220, .5 * (1 - z));
        put(3, C, STAND, STAFF, D.C.INK, o);
        if (T1 > .02) {
          const w = { ...o, sx: m * (1 - z), sy: o.sy, bend: wave };
          put(2, C, STAND, CLOTH, D.C.DEEP, { ...w, x: -m * 2, y: o.y - 9 });
          put(4, C, STAND, CLOTH, D.C.LIT, w);
          put(5, C, STAND, FOLD2, D.C.DEEP, w);
          put(6, C, STAND, CREST, D.C.INK, w);
          /* the call: a torn wave over the street */
          for (const [i, d] of [0].entries()) { const f = (T1 - d) / .75, r = mix(50, i ? 210 : 270, out(f)); if (f > 0 && f < 1) D.K.street.put(4, [q.x, q.y, 5], GROUND, r, r, q.seed + i * 5, f, { heat: .9 }); }
          bits(SCRAP, [q.x, q.y, 8], q.seed, T1, 9, { v: 220, up: 230, life: .5 });
        }
      }, { color: 't rally', under: true });
    }
  }];
});
