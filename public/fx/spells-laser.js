'use strict';
/* Summoner spells in style 5: hard light. The same ideas and colors as in style 2 (spells-cel.js), out of straight pieces with a white hot middle. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   The glowing layer lies over everybody. So what stands behind somebody is drawn with solid(), which goes under them, and only what is in front of them or far enough out glows.
   The leading shapes: Blink a zigzag split, Rush wings of three straight feathers, Ignite an arrow head and then towers with a window burnt through them, Exhaust a yoke on the shoulders with hanging weights,
   Heal two leaves, Barrier plates, Cleanse a fountain that bends over with the chain flying off, Teleport a stack of open frames */
(window.Restyle ||= {})['spells-laser'] = D => {
  const { play, use, out, mix, clamp, dice, pop, leave, TAU, CARD, STAND, GROUND, spot, hot, dart, shards, kite, arc, line, leaf, inside, shell, hexed, link, shape, glowing, held, GLOW } = D;
  D.palette('blink', { DEEP: '#c98534', LIT: '#ffd989', CORE: '#fffdf0' });
  D.palette('rush', { DEEP: '#3f86b5', LIT: '#a4dcf2', CORE: '#f6feff' });
  D.palette('ignite', { DEEP: '#dc2a14', LIT: '#ff8426', CORE: '#ffedb0' });
  D.palette('exhaust', { DEEP: '#6d4657', LIT: '#b98b88', CORE: '#efd9c8' });
  D.palette('heal', { DEEP: '#2c8a4a', LIT: '#8fce62', CORE: '#f6ffd0' });
  D.palette('barrier', { DEEP: '#d9831c', LIT: '#ffc64a', CORE: '#fff6d6' });
  D.palette('cleanse', { DEEP: '#1f8f97', LIT: '#74e3d6', CORE: '#f0fffb' });
  D.palette('teleport', { DEEP: '#7429d8', LIT: '#c07aff', CORE: '#fbeeff' });
  const at = u => { const p = D.env.POS ? D.env.POS(u) : [u.x, u.y]; return { x: p[0], y: p[1] }; };
  const size = u => u.sz || 1, spell = k => window.Moba.SPELLS[k], glow = (C, r, a) => D.K.hot.round(0, C, CARD, r, D.C.H3, a, GLOW);
  const tired = new Map(); // who is exhausted, and for how much longer
  /* the same piece without the glow, under everybody */
  const solid = (C, b, pts, { white = .5, lead = .3 } = {}) => D.under(() => { const B = D.K.top; B.strip(2, C, b, pts, D.C.DEEP); B.strip(3, C, b, inside(pts, .76, .06, lead), D.C.LIT); if (white > .05) B.strip(4, C, b, inside(pts, white, .16, lead), D.C.CORE); });
  const piece = (behind, ...a) => (behind ? solid : hot)(...a);
  const ring = (x, y, r, k, w, a = 1) => { const B = D.K.low, C = [x, y, 5], go = (n, W, c, al, L) => { const m = Math.max(3, Math.ceil(64 * n)); B.strip(L, C, GROUND, Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI / 2 - TAU * n * i / m; return [Math.cos(t) * r, Math.sin(t) * r, W, W]; }), c, al); }; go(1, w * .8, D.C.DEEP, .55 * a, 1); if (k > .01) { go(k, w, D.C.LIT, a, 2); go(k, w * .45, D.C.CORE, a, 3); } };
  /* a level ring round somebody in n separate pieces of uneven length */
  const cuffs = (C, r, w, n, open, seed, turn = 0) => { if (w < .4) return; const g = dice(seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + turn, l = TAU / n * open * g(.55, 1), m = Math.sin(a + l / 2); piece(m > .1, C, GROUND, arc(0, 0, r, a, a + l, w * g(.7, 1.15), .7, 10), { white: .5, lead: .8 }); } };
  /* ---------- the leading shapes. x to the right, y up from the street, about as big as a champion (150 high) ---------- */
  const ZIG = [[8, 276, 0], [-16, 204, 15], [30, 176, 21], [-20, 112, 25], [28, 88, 20], [-10, 34, 13], [8, -14, 0]];
  const FEATHER = shape([[6, 4], [-34, 30], [-196, 42], [-150, 20], [-164, 12], [-40, 4]]), QUILL = shape([[-10, 10], [-38, 24], [-140, 33], [-52, 14]]);
  const ARROW = shape([[78, 0], [-6, 26], [-104, 62], [-58, 18], [-28, 0], [-58, -18], [-104, -62], [-6, -26]]), TIP = shape([[62, 0], [0, 15], [-52, 32], [-6, 0], [-52, -32], [0, -15]]);
  const TOWER = shape([[-36, 0], [-46, 78], [-20, 112], [-30, 178], [10, 262], [16, 184], [44, 132], [32, 74], [38, 6], [14, -20], [-22, -14]], [[[-12, 52], [-4, 118], [18, 74]]]), HEAT = shape([[-24, 6], [-34, 72], [-20, 92], [-18, 44]]), PEAK = shape([[-20, 176], [6, 236], [8, 180], [30, 132], [4, 140]]);
  const YOKE = shape([[-104, -14], [-92, 22], [-34, 18], [-20, 34], [20, 34], [34, 18], [92, 22], [104, -14], [72, -4], [30, -8], [0, 6], [-30, -8], [-72, -4]]), GRAIN = shape([[-84, 6], [-80, 14], [-30, 10], [-14, 25], [14, 25], [30, 10], [80, 14], [84, 6], [28, 1], [0, 14], [-28, 1]]), PLUMB = shape([[0, 0], [-15, -20], [0, -66], [15, -20]]), GLINT = shape([[0, -9], [-8, -21], [0, -50], [4, -21]]);
  const ARM = [[-4, 92], [28, 198], [64, 236], [114, 198], [138, 60], [96, 160], [64, 186], [42, 158], [16, 92]], VEIN = [[10, 120], [36, 190], [64, 220], [104, 188], [122, 124], [92, 172], [63, 200], [44, 172]], JET = shape([[-16, 0], [-23, 128], [-9, 140], [1, 304], [10, 196], [22, 182], [17, 0]]);
  const thin = (P, w) => shape(P.map((p, i) => { const q = P[P.length - 1 - i]; return [mix((p[0] + q[0]) / 2, p[0], w), mix((p[1] + q[1]) / 2, p[1], w)]; })); // the same bent piece, thinner
  const FRAMES = [[[[-60, 0], [-70, 38], [66, 42], [58, 4]], [[-47, 9], [-54, 29], [51, 32], [45, 12]]], [[[-54, 4], [-60, 40], [60, 36], [66, 0]], [[-42, 12], [-46, 30], [46, 28], [51, 9]]], [[[-64, 2], [-56, 40], [52, 42], [64, 2]], [[-49, 10], [-44, 31], [41, 32], [49, 10]]]].map(([a, b]) => [shape(a, [b]), shape([[b[0][0], b[0][1] + 4], [b[1][0] + 3, b[1][1] - 4], [b[1][0] + 40, b[1][1] - 4], [b[0][0] + 30, b[0][1] + 4]])]);
  const put = (C, b, S, color, where, L = 3) => D.K.top.fill(L, C, b, S, color, 1, where);
  /* the split, open from 0 to 1 */
  const split = (C, open, s, flip) => { if (open > .03) solid(C, STAND, ZIG.map(([x, y, w]) => [x * s * flip * Math.min(1, .3 + open), y * s, w * s * open, w * s * open]), { white: .55, lead: 0 }); };
  /* a wing of three feathers. m: which side, open: how far they are spread, gone: 0 to 1, they slide off one after the other */
  const wing = (C, b, s, m, open, gone, lit) => { for (let i = 0; i < 3; i++) { const z = clamp(gone * 1.7 - (2 - i) * .3, 0, 1); if (z >= 1) continue; const o = { x: -150 * z * s, y: m * (6 + 5 * i) * s, a: m * (.02 - open * (.5 - i * .27)), s: s * (1 - i * .2), sx: 1 + .25 * z, sy: m * (1 - z) }; if (lit) glowing(C, b, FEATHER, [[QUILL, 'CORE']], o); else D.under(() => { put(C, b, FEATHER, D.C.LIT, o); put(C, b, QUILL, D.C.CORE, o, 4); }); } };
  /* a tower of fire: its window opens as it burns */
  const tower = (x, y, w, h, m, a = 0) => { if (h < .03 || w < .03) return; const o = { sx: w * m, sy: h, a }, C = [x, y, 4]; D.under(() => { put(C, STAND, TOWER, D.C.LIT, o, 2); put(C, STAND, HEAT, D.C.DEEP, o, 3); put(C, STAND, PEAK, D.C.CORE, o, 3); }); };
  /* the yoke lies on their shoulders, h above the street. The weights hang off it and swing: sw is how far */
  const yoke = (x, y, h, s, sw, al = 1) => { const n = D.env.NOW, C = [x, y + 10, 4], o = { y: h, s, a: .05 * Math.sin(n * 2.3) * (1 + sw) }; D.under(() => { put(C, STAND, YOKE, D.C.DEEP, { ...o, sx: 1.06, sy: 1.25, y: h - 3 * s }, 1); put(C, STAND, YOKE, D.C.LIT, o, 2); put(C, STAND, GRAIN, D.C.CORE, o, 3);
    for (const [i, X, l] of [[0, -92, 26], [1, -58, 44], [2, 60, 36], [3, 93, 18]]) { const a = (.1 + .5 * sw) * Math.sin(n * (3.1 + i * .4) + i * 2), t = { x: X * s + Math.sin(a) * l * s, y: h - 6 * s - Math.cos(a) * l * s, a, s: s * al }; D.K.top.strip(2, C, STAND, [[X * s, h, 2.2 * al, 2.2 * al], [t.x, t.y, 2.2 * al, 2.2 * al]], D.C.LIT); put(C, STAND, PLUMB, D.C.DEEP, { ...t, sx: 1.15, sy: 1.08 }, 3); put(C, STAND, PLUMB, D.C.LIT, { ...t, s: t.s * .86, y: t.y - 4 * s }, 4); put(C, STAND, GLINT, D.C.CORE, t, 5); } }); };
  /* one frame of the stack, with a bright bar in its corner */
  const frame = (x, y, i, h, a = 0, s = 1, X = 0) => { const o = { x: X, y: h, a, s: s * (1.42 - .13 * i), sx: i % 2 ? -1 : 1 }, C = [x, y + 12, 4], [F, bar] = FRAMES[i % 3]; if (s > .03) D.under(() => { put(C, STAND, F, D.C.DEEP, { ...o, y: h - 5 }, 2); put(C, STAND, F, D.C.LIT, o, 3); put(C, STAND, bar, D.C.CORE, o, 4); }); }, STEP = 56;
  /* a straight blade standing on the street at x, y, its foot at h */
  const blade = (back, x, y, h, len, w, a = Math.PI / 2, p = .25) => len > 2 && w > .3 && piece(back, [x, y, 4], STAND, kite(0, h, a, len, w, p), { lead: .1 });

  return {
    show: {
      blink(e, u) {
        const F = e.from, d = Math.hypot(u.x - F.x, u.y - F.y), dx = u.x - F.x, flip = dx < 0 ? -1 : 1;
        play({ x: F.x, y: F.y }, .36, (q, t) => split([q.x, q.y, 2], Math.min(1.1, pop(t, .025)) * (1 - leave(t, .08, .34)), .85, -flip), { color: 'blink' });
        /* the way there: a zigzag in pieces, that goes out from the first to the last */
        if (d > 5 && d < 900) play({ x: F.x, y: F.y, dx, dy: u.y - F.y, far: d, z: 62 }, .34, (q, t) => { const n = Math.max(3, Math.round(d / 85)), l = (d - 50) / n; for (let i = 0; i < n; i++) { const z = leave(t, .05 + i / n * .12, .17 + i / n * .16), s = i % 2 ? 1 : -1, w = 11 * (1 - z), x = i * l + 6; if (z < 1) hot(q.C, q.b, [[x, s * 17, 0, 0], [x + l * .2, s * 11, w, w], [x + l * .85, -s * 13, w * .8, w * .8], [x + l * 1.05, -s * 19, 0, 0]], { white: .5, lead: 0 }); } }, { color: 'blink' });
        play({ x: u.x, y: u.y, dx, dy: u.y - F.y }, .55, (q, t) => { const z = leave(t, .18, .5); glow([q.x, q.y, 80], 180, .3 * Math.max(0, 1 - t / .3)); split([q.x, q.y + 10, 2], 1.45 * Math.min(1.12, pop(t, .03)) * (1 - z), 1.06, flip); shards(q, [q.x, q.y, 66], q.w, t, 6, 1100, .8, 0, .8); }, { color: 'blink' });
      },
      rush(e, u) {
        play({ ...at(u), dx: u.fx, dy: u.fy }, .5, (q, t) => { const p = pop(t, .04), z = leave(t, .14, .48), C = [q.x, q.y, 34]; glow([q.x, q.y, 50], 150, .5 * Math.max(0, 1 - t / .3)); for (const m of [1, -1]) wing(spot(C, q.f, -14, 0), q.f, 1.12 * (.4 + .6 * p), m, .2 + 1.15 * p, z, true); }, { color: 'rush' });
      },
      ignite(e, u) {
        const t0 = e.t, A = at(u), B0 = at(t0), d = Math.hypot(B0.x - A.x, B0.y - A.y), fly = clamp(d / 3400, .08, .18);
        play({ ...A, dx: B0.x - A.x, dy: B0.y - A.y, far: d, z: 88 }, fly, (q, t, k) => { const C = spot(q.C, q.b, 40 + (d - 40) * k, 0), s = .55 + .6 * Math.sin(Math.PI * (.15 + .7 * k)); glow(C, 110, .7); glowing(C, q.b, ARROW, [[TIP, 'CORE']], { sx: s * 1.15, sy: s * (held(t, 24) % 2 ? .8 : 1) }); for (const y of [-26, 26]) hot(C, q.b, kite(-60 * s, y * s, Math.PI, 90 * s, 5, .2), { white: .4, lead: 0 }); }, { color: 'ignite' });
        play({ ...B0, dx: B0.x - A.x, dy: B0.y - A.y }, .62, (q, t) => { const p = pop(t, .035), g = dice(q.seed + held(t, 14)), r = mix(160, 72, out(t / .13)), m = Math.sign(q.dx) || 1; glow([q.x, q.y, 60], 200, .5 * Math.max(0, 1 - t / .25)); cuffs([q.x, q.y, 6], r, 14 * (1 - leave(t, .2, .5)), 5, .85, q.seed, -9 * t);
          /* three towers of different heights shoot up behind them, and go out one after the other */
          for (const [i, X, w, h, a] of [[0, 14, 1.25, 1.02, 0], [1, -62, .9, .72, .16], [2, 78, .72, .52, -.2]]) { const z = leave(t, .2 + (2 - i) * .05, .46 + (2 - i) * .05); tower(q.x + X * m, q.y + 14 + i, w * (1 - z), h * p * g(.93, 1.05) * (1 - .35 * z), i % 2 ? -m : m, a * m); }
          shards(q, [q.x, q.y, 90], CARD, t, 7, 900, Math.PI, 0, .7); }, { color: 'ignite', wait: fly, follow: t0 });
      },
      exhaust(e, u) {
        const q0 = e.t, s = spell('exhaust').dur; tired.set(q0, s);
        /* it falls on them, they sink a bit under it, and the weights swing */
        play({ ...at(q0) }, .4, (q, t) => { const Z = size(q0), k = clamp(t / .11, 0, 1), after = Math.max(0, t - .11), dip = 26 * Math.exp(-after * 10) * Math.sin(after * 24); glow([q.x, q.y, 60], 150, .4 * Math.max(0, 1 - t / .4)); yoke(q.x, q.y, 118 * Z + 240 * (1 - k * k) - dip, 1.12 * Z, 1.6 * Math.exp(-after * 5));
          if (t > .11) { const f = (t - .11) / .29; if (f < 1) cuffs([q.x, q.y, 6], 70 + 55 * out(f), 11 * (1 - f), 5, .6, q.seed); } }, { color: 'exhaust', follow: q0 });
      },
      heal(e, u) {
        for (const w of e.t ? [u, e.t] : [u]) play({ ...at(w) }, .95, (q, t) => { const p = pop(t, .05), z = leave(t, .34, .8), C = [q.x, q.y + 14, 6]; D.under(() => D.K.air.round(0, [q.x, q.y, 80], CARD, 210, D.C.DEEP, .8 * (1 - t / .95), GLOW, .2));
          /* the two leaves, cut out of light */
          for (const [a, l, W, s] of [[1.21, 230, 34, -1], [2.0, 180, 29, 1], [.5, 120, 18, -1], [2.7, 105, 16, 1]]) { const f = l * p * (1 - .85 * z); solid(C, CARD, [[0, 0, .4, .4], [.3, .06, .8, .75], [.52, .07, 1, .9], [.8, .02, .5, .5], [1, -.06, 0, 0]].map(([x, y, i, j]) => { const c = Math.cos(a), n = Math.sin(a), Y = y * s * -1; return [(x * c - Y * n) * f, (x * n + Y * c) * f, i * W * (1 - z), j * W * (1 - z)]; }), { white: .34, lead: .2 }); }
          if (t < .4) ring(q.x, q.y, 50 + 68 * out(t / .3), 0, 10 * (1 - t / .4)); const g = dice(q.seed);
          for (let i = 0; i < 9; i++) { const f = t / g(.55, .9) - i * .03, a = i * 2.4 + 1.5 * t, r = g(56, 84); if (f <= 0 || f >= 1) continue; const s = Math.sin(Math.PI * f) ** .5; blade(Math.sin(a) > .1, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 190 * out(f, 1.6), (26 + 50 * (1 - f)) * s, 6 * s); } }, { color: 'heal', follow: w });
      },
      barrier(e, u) { u.shellT = 0; },
      cleanse(e, u) {
        tired.delete(u);
        play({ ...at(u) }, .65, (q, t) => { const T = Math.max(0, t - .06), C = [q.x, q.y, 62], g = dice(q.seed); if (T > 0) { glow(C, 180, .45 * Math.max(0, 1 - T / .2)); const p = pop(T, .045), z = leave(t, .2, .52), F = [q.x, q.y + 12, 4], w = 1 - z, h = p * (1 - .25 * z);
            /* a fountain: one straight jet, and four arms that bend over */
            D.under(() => { for (const [m, X, Y] of [[-1, .98, .84], [1, 1.1, 1], [1, .66, .52], [-1, .72, .46]]) { const o = { sx: m * X * (.4 + .6 * p) * (1 + .15 * z), sy: Y * h, bend: q => [q[0], q[1] - 40 * z * q[0] / 136] }; if (w > .04) { put(F, STAND, thin(ARM, w), Y > .6 ? D.C.LIT : D.C.DEEP, o, 2); if (Y > .6) put(F, STAND, thin(VEIN, w), D.C.CORE, o, 3); } }
              put(F, STAND, JET, D.C.LIT, { sx: 1.1 * w, sy: h }, 4); put(F, STAND, JET, D.C.CORE, { sx: .56 * w, sy: h * .86, y: 14 }, 5); });
            if (T < .3) ring(q.x, q.y, 60 + 85 * out(T / .3), 0, 10 * (1 - T / .3)); shards(q, C, CARD, T, 6, 1200, Math.PI, 0, .8); }
          for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .1, v = g(240, 460), up = g(120, 420), sp = g(-14, 14), k = T / g(.36, .58); if (k >= 1) continue; const r = 60 - 10 * Math.min(1, t / .06) + v * (1 - Math.exp(-5 * T)) / 3.2, P = [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, Math.max(8, 58 + up * T - 700 * T * T)], b = D.turned(T > 0 ? CARD : D.along(-Math.sin(a), Math.cos(a)), sp * T), s = 29 * (1 - k * k); piece(T <= 0 && Math.sin(a) > .12, P, b, link(s, i % 2, T > 0), { white: .45 }); } }, { color: 'cleanse', follow: u });
      },
      teleport(e, u) { play({ ...at(u) }, .35, (q, t) => { cuffs([q.x, q.y, 6], 78 + 90 * (1 - out(t / .2)), 13 * (1 - leave(t, .16, .35)), 6, .7, q.seed, 7 * t); }, { color: 'teleport', follow: u }); },
      portin(e, u) {
        const F = e.from;
        /* gone: the frames shoot up into the sky, the top one first */
        play({ x: F.x, y: F.y }, .45, (q, t) => { glow([q.x, q.y, 100], 150, .5 * Math.max(0, 1 - t / .3)); for (let i = 0; i < 5; i++) { const k = leave(t, .01 + (4 - i) * .03, .24 + (4 - i) * .03); if (k < 1) frame(q.x, q.y, i, i * STEP + 760 * k, 0, 1 - .5 * k); } if (t < .3) ring(q.x, q.y, 95 * (1 - .4 * out(t / .3)), 0, 9 * (1 - t / .3)); }, { color: 'teleport' });
        /* here: they come down one on the other, stand, and are flung out flat, the lowest one first */
        play({ x: u.x, y: u.y }, .85, (q, t) => { const T = t - .05, g = dice(q.seed), C = [q.x, q.y, 6]; glow([q.x, q.y, 80], 280, .5 * Math.max(0, 1 - t / .25));
          for (let i = 0; i < 5; i++) { const at = .05 + i * .022, fall = 1 - Math.min(1, t / at), z = leave(t, .34 + i * .03, .6 + i * .03), jolt = Math.max(0, t - at); if (z < 1) frame(q.x, q.y, i, i * STEP * (1 - .25 * z) + 800 * fall + 6 * Math.exp(-jolt * 16) * Math.sin(jolt * 50), (i % 2 ? .5 : -.5) * z, 1 - z ** 2, (i % 2 ? 1 : -1) * 170 * z); }
          if (T > 0) { if (t < .5) cuffs(C, 60 + 125 * out(T / .28), 17 * (1 - T / .46), 7, .75, q.seed); shards(q, [q.x, q.y, 40], CARD, T, 9, 1400, Math.PI); } }, { color: 'teleport' });
      },
      portstop(e, u) {
        play({ ...at(u) }, .45, (q, t) => { const k = t / .45; cuffs([q.x, q.y, 6], 78 + 34 * out(k), 10 * (1 - k), 6, .5, q.seed, k); for (let i = 0; i < 4; i++) { const m = i % 2 ? 1 : -1; frame(q.x, q.y, i, Math.max(0, i * STEP + 80 * t - 1200 * t * t), -m * t * 4, 1 - k * k, m * 240 * t * (1 + i * .3)); } }, { color: 'teleport', follow: u });
      }
    },
    zone: {
      tp(q, z) { use('teleport'); const R = q.r, k = q.k, n = D.env.NOW, near = leave(k, .86, 1); D.K.low.round(0, [q.ix, q.iy, 4], GROUND, R, D.C.DEEP, .2 + .12 * k); ring(q.ix, q.iy, R - 4, k, 8, Math.min(1, q.t / .15));
        /* the frames hang in the air and come lower and lower */
        D.under(() => D.K.air.round(0, [q.ix, q.iy, 80], CARD, 140 + 60 * k, D.C.DEEP, .4 + .3 * k, GLOW, .2)); for (let i = 0; i < 5; i++) { const on = clamp(k * 5 - i + .6, 0, 1); if (on > .05) frame(q.ix, q.iy, i, 150 * (1 - k) + 40 + i * (STEP + 8) + 5 * Math.sin(n * 2.4 + i), .04 * Math.sin(n * 1.7 + i * 2), Math.min(1, on * 1.4)); } }
    },
    body(u, x, y, dt, m) {
      const n = D.env.NOW;
      /* Rush: straight pieces of light hang where he ran, so you see how fast he is */
      const H = m.way ||= []; if (dt > 0) { m.gone = (m.gone || 0); const l = m.last; if (l) { const s = Math.hypot(l[0] - x, l[1] - y); if (s > 220) H.length = 0; else if ((m.gone += s) > 34 && u.buffs && u.buffs.rush > 0) { m.gone = 0; m.i = (m.i || 0) + 1; H.push({ x, y, a: Math.atan2(y - l[1], x - l[0]), t: n, i: m.i }); } } m.last = [x, y]; while (H.length && n - H[0].t > .3) H.shift(); }
      if (H.length) { use('rush'); for (const h of H) { const k = (n - h.t) / .3; if (k < .1) continue; const g = dice(h.i), o = [30, -34, 10, -20][h.i % 4], c = Math.cos(h.a), s = Math.sin(h.a), z = [26, 36, 84, 104][h.i % 4]; wing([h.x - s * o * .3, h.y + c * o * .3, 26], { u: [c, s, 0], v: [-s, c, 0] }, .62 * g(.9, 1.1), o > 0 ? 1 : -1, .7, .25 + .75 * k); } }
      if (u.port) { use('teleport'); m.chan = Math.max(m.chan || spell('teleport').chan, u.port.t); const k = clamp(1 - u.port.t / m.chan, 0, 1); ring(x, y, 78, k, 7); D.under(() => D.K.air.round(0, [x, y, 80], CARD, 130 + 80 * k, D.C.DEEP, .4 + .4 * k, GLOW, .2));
        /* a frame drops onto the stack each time another fifth is done */
        for (let i = 0; i < 5; i++) { const on = k * 5.4 - i; if (on > 0) { const a = Math.min(1, on * 4.5); frame(x, y, i, i * STEP + 260 * (1 - a) ** 2 + (a < 1 ? 0 : 2 * Math.sin(n * 3 + i)), .4 * (1 - a) * (i % 2 ? 1 : -1), Math.min(1, a * 2)); } } } else m.chan = 0;
      if (u.shellT != null) { const s = u.shellT += dt, C = [x, y, 64], R = 98 * size(u); use('barrier');
        if (s > spell('barrier').dur + .2 || (s > .3 && !(u.shield > 0))) { u.shellT = null; play({ x, y }, .42, (q, t) => { const k = t / .42, g = dice(q.seed), G = [q.x, q.y, 64]; glow(G, 190, .35 * Math.max(0, 1 - t / .15)); shell(G, R, R * .34, (P, b, r, X, Y) => { const go = 1 + .85 * out(k), w = g(.45, 1); if (Math.hypot(X, Y) < .3) return; solid([q.x + (P[0] - q.x) * go, q.y + (P[1] - q.y) * go, Math.max(6, 64 + (P[2] - 64) * go - 160 * k * k)], D.turned(b, g(-3, 3) * k), hexed(r * 1.05 * w * (1 - k * k)), { white: w > .6 ? .5 : 0, lead: 0 }); }); }, { color: 'barrier' }); return; }
        const p = pop(s, .035), r = R * (1.3 - .3 * p); D.under(() => D.K.air.round(0, C, CARD, R * 1.6, D.C.DEEP, .55, GLOW, .2));
        const wave = s < .4 ? -1.4 + s / .4 * 3 : -1.4 + ((s * .8) % 1) * 4; shell(C, r, r * .34, (P, b, c, X, Y) => { const on = Math.max(0, 1 - Math.abs(X * .8 - Y * .6 - wave) / .4), rim = clamp((Math.hypot(X, Y) - .3) / .5, 0, 1), a = .05 + .45 * rim + (s < .4 ? .8 : .4) * on; /* the plates at the rim are solid behind him, from the others only the edges are light */
          if (rim > .5) D.under(() => { D.K.top.strip(2, P, b, hexed(c * .92), D.C.DEEP, .8); if (X * .7 + Y > .15) D.K.top.strip(3, P, b, hexed(c * .6), D.C.LIT, 1); });
          for (let j = 0; j < 6; j++) { const v = j / 6 * TAU, w = (j + 1) / 6 * TAU, k = c * .92; D.K.hot.strip(3, P, b, [[Math.cos(v) * k, Math.sin(v) * k, 2, 2], [Math.cos(w) * k, Math.sin(w) * k, 2, 2]], D.C.H2, Math.min(1, a)); } if (on > .1) D.K.hot.strip(2, P, b, hexed(c * .85), D.C.H1, .3 * on); }); }
    },
    on(t, x, y, dt, m) {
      const n = D.env.NOW, H = 120 * size(t), sd = t.id % 50 || 1;
      if (t.ign) { use('ignite'); m.b = Math.min(1, (m.b || 0) + dt * 5); const beat = 1 - (n * 2 % 1); cuffs([x, y, 6], 70 + 5 * beat, (6 + 5 * beat) * m.b, 4, .75, sd, -2.6 * n); D.under(() => D.K.air.round(0, [x, y, 60], CARD, 130, D.C.DEEP, .45, GLOW, .2));
        /* small towers that jump from one height to the next */
        for (const [i, X, w, h] of [[0, -44, .62, .62], [1, 46, .56, .5], [2, 4, .7, .74]]) { const c = Math.floor(n * 9 + i * .33), f = (n * 1.8 + i / 3) % 1, g = dice(sd + i * 3 + c * 7); tower(x + X, y + 14, w * (1 - f ** 4) * m.b, h * (.55 + .5 * out(f * 1.6)) * g(.9, 1.1) * m.b, i % 2 ? -1 : 1, -X * .003); } } else m.b = 0;
      let left = tired.get(t); if (left != null) { if ((left -= dt) <= 0) tired.delete(t); else { tired.set(t, left); use('exhaust'); const w = Math.min(1, left / .3), gone = spell('exhaust').dur - left; if (gone > .3) { yoke(x, y, H - 2 + 3 * Math.sin(n * 2.1), 1.12 * size(t), .25, w); ring(x, y, 62, 0, 7 * w); } } }
    },
    clear() { tired.clear(); },
    off: ['lasting'] };
};
