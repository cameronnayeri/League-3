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
  for (const P of [...TONGUE, ...HEART]) { const w = P[P.length - 1][0]; P.push([w * .5, -w * .15, 1], [-w * .45, -w * .2, 1]); }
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
  const DROP = shape([[0, 26], [-7, 6, 1], [-9, -7, 1], [0, -15, 1], [9, -7, 1], [7, 6, 1]]);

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
          eat(WATER.CORE, C, STAND, shape(boil(through(SPEAR, TM, T1), q.seed + (n >> 1) + 9, 3)), q.seed + 4, .42 * leave(t, .22, .5) + .62 * leave(t, .5, .92), w);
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
