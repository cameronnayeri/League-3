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
  const CHIP = shape([[-12, -8], [-4, 13], [11, 9], [14, -5], [2, -12]]), SPLINT = shape([[-26, -2], [-6, 6], [30, 1], [-2, -5]]), STONE = shape([[-15, -9], [-13, 7], [-2, 13], [12, 8], [16, -6], [4, -13]]);
  const way = q => Math.atan2(q.dy, q.dx);

  /* ---------- sword: a cut that goes nearly all the way round and hooks back in, like the slash Cameron chose: a hair at its tail, bites out of its inside, and a blunt pale head ---------- */
  D.palette('t sword', { DEEP: '#1f6fae', LIT: '#62cdf0', CORE: '#f3fdff', GHOST: '#1c3650' });
  const hook = s => { const a = mix(2.5, -2.75, s), r = 218 - 105 * clamp((s - .62) / .38, 0, 1) ** 1.5; return [Math.cos(a) * r + 26, Math.sin(a) * r * .94]; };
  const bites = s => 1 - .62 * Math.exp(-(((s - .43) / .035) ** 2)) - .5 * Math.exp(-(((s - .66) / .03) ** 2));
  const inner = s => (6 + 92 * clamp((s - .08) / .8, 0, 1) ** 1.2) * bites(s);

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
  const STAR = shape(four([[-24, 24], [-34, 74, 1], [-10, 136], [16, 92, 1], [30, 44]]), [RING(13)]), EDGES = [0, 1, 2, 3].map(i => shape(four([[-10, 136], [16, 92, 1], [30, 44], [12, 72, 1]]).slice(i * 4, i * 4 + 4))), FACES = [0, 1, 2, 3].map(i => shape(four([[0, 30], [-22, 74, 1], [-10, 136], [16, 92, 1], [30, 44]]).slice(i * 5, i * 5 + 5))), COLLAR = shape(RING(27), [RING(15)]);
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
  const VOLLEY = [[0, 10, .1, 1.05, .02], [-96, 46, -.12, .9, 0], [74, 78, .16, .86, .05], [116, -10, .3, 1, .09], [-60, -52, -.05, 1.1, .07], [44, -84, .2, .98, .13], [-138, -14, -.2, .84, .15], [-22, 108, 0, .8, .11], [150, 52, .26, .8, .19], [-104, -92, -.1, 1, .2], [104, -100, .12, .92, .23]];

  /* ---------- fists: a closed fist, seen from its thumb side, with the air squashed in front of the knuckles ---------- */
  D.palette('t fists', { DEEP: '#0f6f74', LIT: '#39cdb2', CORE: '#efffee', GHOST: '#123a46' });
  const FIST = shape([[-104, 30], [-60, 38, 1], [-34, 62, 1], [22, 72, 1], [58, 66], [84, 52, 1], [90, 34], [80, 30], [98, 18, 1], [97, 2], [82, -2], [95, -12, 1], [90, -30], [74, -32], [80, -44, 1], [66, -60, 1], [34, -66, 1], [-20, -60, 1], [-58, -38, 1], [-104, -32]]);
  /* on it: the dark folds between the fingers, the thumb across them, and the light on top of the hand */
  const FOLDS = [[[80, 30], [30, 26, 1], [-2, 32], [26, 19, 1]], [[82, -2], [36, -6, 1], [8, 0], [34, -13, 1]], [[74, -32], [48, -34, 1], [30, -30], [46, -40, 1]]].map(P => shape(P)), UNDER = shape([[-104, -10], [-54, -14, 1], [-18, -40, 1], [30, -46, 1], [80, -44], [66, -60, 1], [34, -66, 1], [-20, -60, 1], [-58, -38, 1], [-104, -32]]), THUMB = shape([[-64, 2], [-20, 14, 1], [26, 8, 1], [50, -10, 1], [44, -28, 1], [14, -32, 1], [-30, -26, 1]]), THUMBLIT = shape([[-58, 2], [-20, 11, 1], [26, 5, 1], [46, -9, 1], [16, -8, 1], [-22, -6, 1]]), BACK = shape([[-58, 38], [-34, 62, 1], [22, 72, 1], [58, 66], [30, 56, 1], [-14, 46, 1]]);
  const WAKE = shape([[-40, 36], [-120, 58], [-104, 40], [-190, 34], [-150, 16], [-270, -6], [-150, -12], [-176, -36], [-100, -28], [-40, -36]]);
  /* what comes out of the other side: a palm of hard air with three long fingers, one far longer than the rest */
  const SMASH = [[[0, 40], [22, 40], [30, 30], [44, 34], [50, 18], [66, 8], [50, -4], [54, -20], [34, -22], [24, -34], [0, -34], [10, 0]], [[0, 58], [38, 50], [84, 86], [96, 46], [126, 40], [118, 20], [300, -10], [120, -22], [150, -58], [74, -46], [4, -62], [24, -4]], [[70, 60], [92, 54], [160, 110], [130, 50], [206, 56], [158, 22], [372, -14], [170, -28], [218, -84], [112, -50], [64, -70], [104, -4]], [[160, 70], [166, 64], [226, 124], [182, 58], [270, 62], [250, 30], [420, -16], [250, -24], [276, -96], [190, -54], [160, -80], [184, -26]]];

  /* ---------- slam: the paving jumps. A wave runs outward through the tiles, each tips up, shows the light under it and drops back crooked ---------- */
  D.palette('t slam', { DEEP: '#c8791f', LIT: '#ffc94d', CORE: '#fff8d8', GHOST: '#3a3036' });
  const TILE = 66, PAVING = [];
  { const g = dice(3.7); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + (j % 2 ? .5 : 0)) * TILE, y = j * TILE * .86, r = Math.hypot(x, y); if (r < 228 && !(r > 150 && g() < .22)) PAVING.push({ x, y, r, w: TILE * g(.43, .485), h: TILE * .86 * g(.42, .485), up: g(.7, 1.35), tone: g(), rest: g(-.5, 1) }); } PAVING.sort((a, b) => b.y - a.y); }
  const PIT = shape([[-88, 8], [-52, 34], [-58, 66], [-8, 52], [30, 74], [44, 38], [96, 26], [66, -8], [78, -46], [26, -42], [-4, -70], [-30, -40], [-74, -44], [-60, -14]]);

  /* ---------- chains: a hot iron hook on a chain. It flies past, bites, and drags back whoever it caught ---------- */
  D.palette('t chains', { DEEP: '#8c2f22', LIT: '#ff8a3d', CORE: '#fff0c4', GHOST: '#2e2029' });
  const HOOK = shape([[-6, 11], [52, 13, 1], [112, 6, 1], [146, -30, 1], [138, -80, 1], [92, -108, 1], [40, -100, 1], [-2, -52], [2, -38], [26, -58], [30, -40], [46, -66, 1], [82, -78, 1], [106, -62, 1], [108, -34, 1], [84, -16, 1], [44, -12, 1], [-6, -11]]), HOOKLIT = shape([[-6, 11], [52, 13, 1], [112, 6, 1], [146, -30, 1], [138, -80, 1], [128, -38, 1], [100, -8, 1], [50, 1, 1], [-6, 1]]), BARB = shape([[-2, -52], [2, -38], [26, -58], [30, -40], [46, -66], [40, -84]]);
  const EYE = shape(RING(21), [RING(10)]);
  const LINK = shape([[-25, 0, 1], [-19, 12, 1], [0, 14, 1], [19, 12, 1], [25, 0, 1], [19, -12, 1], [0, -14, 1], [-19, -12, 1]], [[[-15, 0, 1], [-11, 5, 1], [0, 6, 1], [11, 5, 1], [15, 0, 1], [11, -5, 1], [0, -6, 1], [-11, -5, 1]]]), LINKTOP = shape([[-25, 1], [-19, 12, 1], [0, 14, 1], [19, 12, 1], [25, 1], [16, 7, 1], [0, 9, 1], [-16, 7, 1]]), EDGE = shape([[-22, 3], [-14, 6], [14, 6], [22, 3], [22, -3], [14, -6], [-14, -6], [-22, -3]]), EDGETOP = shape([[-22, 3], [-14, 6], [14, 6], [22, 3], [14, 1], [-14, 1]]);

  return [{
    key: 'sword',
    name: 'Sword slashes',
    say: 'One cut that sweeps all the way round and hooks back in, with bites torn out of its inside.',
    style: 2,
    far: 200,
    lasts: 1,
    pic: .3,
    play(S) {
      S.move('q', .12);
      S.play(S.me, .9, (q, t) => {
        const f = t - .1, C = [q.x, q.y, 62];
        if (f < 0) { put(C, q.f, SPLINT, D.C.LIT, { x: -150, y: 150 * (t / .1), a: 1.2, s: 1.6 * t / .1 }); return; }
        const s1 = out(f / .15, 2.4), s0 = leave(f, .16, .62) * .96, go = Math.max(.03, s1 - s0), thin = 1 - .75 * leave(f, .3, .66);
        if (s0 >= .94) return;
        const tail = s => clamp((s - s0) / .22, 0, 1), head = s => clamp((s1 - s) / .018, .5, 1);
        const lag = Math.max(0, s0 - .04), dark = band(hook, s => -14 * tail(s), s => (inner(s) * 1.25 + 16) * tail(s) * thin, lag, Math.max(lag + .02, s1 - .07 * (1 - out(f / .4))));
        D.K.air.fill(3, C, q.f, dark, D.C.GHOST, .55, { a: .06 });
        const p = hook(s1);
        behind(spot(C, q.f, p[0], p[1]), 150, .55 * (1 - clamp(f / .4, 0, 1)));
        put(C, q.f, band(hook, s => 9 * tail(s), s => inner(s) * tail(s) * head(s) * thin * (1 - .22 * steps(s, 13, 2)), s0, s1, 80), D.C.DEEP);
        if (go > .1) put(C, q.f, band(hook, s => 8 * tail(s), s => inner(s) * .66 * tail(s) * head(s) * thin * (1 - .55 * steps(s, 8, 5)), s0 + go * .12, s1, 80), D.C.LIT);
        if (go > .1) put(C, q.f, band(hook, s => 7 * tail(s), s => inner(s) * tail(s) * head(s) * thin * clamp((s - s1 + .34) / .3, 0, 1) ** 2 * (.96 - .4 * steps(s, 6, 1)), s1 - Math.min(.34, go * .7), s1, 60), D.C.CORE);
        const g = dice(q.seed);
        for (let i = 0; i < 11; i++) {
          const s = g(.2, .98), u = f - .15 * s, k = u / g(.25, .5), at = hook(s), a = mix(2.5, -2.75, s) - Math.PI / 2;
          if (u > 0 && k < 1) put(C, q.f, SPLINT, i % 3 ? D.C.LIT : D.C.CORE, { x: at[0] * (1.05 + .2 * k) + Math.cos(a) * 150 * out(k), y: at[1] * (1.05 + .2 * k) + Math.sin(a) * 150 * out(k), a, s: g(.5, 1.1) * (1 - k * k) });
        }
      }, { color: 't sword' });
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
          const back = clamp(f < 0 ? (t - .13) / .11 : 1 - leave(f, 0, .22), 0, 1);
          if (back > .02) {
            const g = f < 0 ? a : a1, reach = 1.5 * back, arcs = s => { const b = g + reach * (1 - s); return [(px + Math.sin(b) * L) * m, py - Math.cos(b) * L]; }, up = s => 112 * s ** .7 * (1 - .4 * steps(s, 5, 3)), lo = s => 70 * s ** 1.4;
            D.K.air.fill(3, C, b, m > 0 ? band(arcs, up, lo) : band(arcs, lo, up), D.C.DEEP, 1);
            D.K.air.fill(4, C, b, m > 0 ? band(arcs, s => up(s) * .96, s => lo(s) * .1, .3) : band(arcs, s => lo(s) * .1, s => up(s) * .96, .3), D.C.LIT, 1);
          }
          const T = { ...w, s: 1 - gone * .3, y: w.y - 90 * gone }, al = 1 - gone;
          put(C, b, HAFT, '#5b3a30', T, al);
          put(C, b, SPIKE, D.C.GHOST, T, al);
          put(C, b, AXE, '#53566b', T, al);
          put(C, b, CHEEK, '#868ca3', T, al);
          put(C, b, BIT, f > -.03 && f < .35 ? D.C.CORE : '#dfe3ea', T, al);
        }
        if (f > 0) thrown([q.x, q.y, 20], f, 12, q.seed, (g, i) => ({ a: way(q) + g(-1.1, 1.1), v: g(120, 420), up: g(260, 560), life: g(.5, .9), s: g(.7, 1.6), S: i % 3 ? STONE : SPLINT, c: ['#8c8078', D.C.GHOST, D.C.LIT][i % 3] }));
      }, { color: 't axe' });
    }
  }, {
    key: 'thrown',
    name: 'Thrown blades',
    say: 'A windmill star flies out, grinds on the spot, and comes back to the hand.',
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
        const f = t - (main ? .1 : 0), k = f < 0 ? -.1 * out(t / .1) : pop(f, .035), z = leave(f, main ? .3 : .06, main ? .72 : .26), L = q.far * far, x = L * k + (main ? 26 * out(f / .7) : 60 * z), W = { x, y: side, s: size };
        const tail = clamp(f / .05, 0, 1) * (1 - z);
        if (main && f > 0 && f < .5) behind(spot(q.C, q.w, x + 60, 0), 130, .5 * (1 - f / .5));
        if (f > 0) { put(q.C, q.w, TORN, D.C.GHOST, { ...W, sx: size * tail * 1.1, sy: size * (1 - z) }, .55); put(q.C, q.w, TORN, main ? '#e8d3bd' : D.C.LIT, { ...W, sx: .85 * tail, sy: (main ? .5 : .7) * (1 - z) }); }
        if (!main) { if (f > 0 && z < 1) { put(q.C, q.w, HEAD, D.C.LIT, { ...W, sy: 1 - z }); put(q.C, q.w, HEADLIT, D.C.CORE, { ...W, sy: 1 - z }); } return; }
        if (z >= 1) return;
        /* the shaft goes from the back to the front */
        const from = mix(x - 330 * size, x, z ** .7), S0 = shape([[from, 5], [x, 6], [x, -6], [from, -5]]);
        put(q.C, q.w, S0, '#6b4a3a'); put(q.C, q.w, shape([[from, 5], [x, 6], [x, 1], [from, 1]]), '#b88a5a');
        for (const [i, T] of TASSEL.entries()) { const sway = Math.sin(t * 16 + i * 2) * .1 * (1 - z); put(q.C, q.w, T, i === 1 ? D.C.LIT : D.C.DEEP, { ...W, x: x - 14, a: sway + (i - 1) * -.12 * z, sx: clamp(f / .06, .15, 1) * (1 - z * .5), sy: (1 - z) }); }
        const H = { ...W, sx: 1 - z * .3, sy: 1 - z ** 3 };
        put(q.C, q.w, HEAD, '#7e8597', H); put(q.C, q.w, HEADLIT, f > 0 && f < .22 ? D.C.CORE : '#eef0f2', H); put(q.C, q.w, FULLER, '#525a70', H);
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
        const f = t - (big ? .1 : 0), z = leave(f, big ? .2 : .07, big ? .44 : .24), x = f < 0 ? 40 - 50 * out(t / .1) : mix(-10, q.far - 92, pop(f, .026)) + (big ? 22 * out(f / .4) : 0) - 70 * z, squash = f > 0 ? .3 * Math.exp(-f * 26) : 0, W = { x, y: side * (1 - out(f / .1) * .6), s: size * 1.15 * (f < 0 ? .5 + .3 * t / .1 : 1), sx: 1 - squash, sy: (1 + squash * .7) * (1 - z) ** .6 };
        if (z >= 1) return;
        if (f > 0) { const T = { ...W, sx: clamp(f / .04, 0, 1) * (1 - z * .4), sy: W.sy * (1 - .7 * leave(f, 0, big ? .34 : .2)) }; put(q.C, q.b, WAKE, D.C.GHOST, { ...T, y: W.y - 8 }, .7); put(q.C, q.b, WAKE, D.C.DEEP, T);  }
        put(q.C, q.b, FIST, D.C.LIT, W);
        put(q.C, q.b, UNDER, D.C.DEEP, W);
        for (const F of FOLDS) put(q.C, q.b, F, D.C.GHOST, W);
        put(q.C, q.b, THUMB, D.C.DEEP, W);
        put(q.C, q.b, THUMBLIT, D.C.LIT, W);
        put(q.C, q.b, BACK, D.C.CORE, W);
      }, { color: 't fists', wait });
      S.move('q', .06);
      punch(0, 34, .52, false);
      punch(.1, -30, .56, false);
      punch(.2, 0, 1, true);
      S.at(.33, () => S.shove(90, .3));
      S.play({ ...S.foe, z: 88 }, .6, (q, t) => {
        const S0 = shape(through(SMASH, [0, .06, .2, .4], t)), z = leave(t, .16, .42), al = z < 1 ? 1 : 0, W = { x: 30, sy: 1 - z * .8 };
        behind(q.C, 170, .5 * (1 - clamp(t / .3, 0, 1)));
        if (al) { put(q.C, q.w, S0, D.C.LIT, W); if (t < .24) put(q.C, q.w, S0, D.C.CORE, { ...W, x: 32, sx: .8 - z * .3, sy: .6 * (1 - z), a: -.03 }); }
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
  }];
});
