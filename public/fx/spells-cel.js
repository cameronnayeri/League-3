'use strict';
/* Summoner spells in style 2: flat shapes with no outline. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Each has one leading shape, drawn point by point below, and each thing in it is one flat color:
     Blink     a rip in the air with a folded flap, where you leave and where you step out
     Rush      a gust is thrown back from the heels: a two pronged wave on a thin neck that tears off. Small swept wings keep beating while you run
     Ignite    a bird of fire flies over, then crooked towers of flame that share one foot, eaten by holes
     Exhaust   a wet shroud drops over them from above and hangs there, dripping
     Heal      a sprout with two leaves shoots up behind you, and small leaves rise
     Barrier   heavy six sided plates lock together round you, and break apart when it is over
     Cleanse   a spring of water shoots up out of a cup of thick petals and throws the links of a chain off you
     Teleport  slabs of light are stacked up, one after the other. Where you land the whole stack comes down and falls apart */
(window.Restyle ||= {})['spells-cel'] = D => {
  const { play, use, out, mix, clamp, dice, pop, leave, held, TAU, CARD, STAND, GROUND, spot, flat, behind, kite, line, leaf, slivers, along, around, shell, hexed, link, shape, through } = D;
  D.palette('blink', { DEEP: '#c98534', LIT: '#ffd989', CORE: '#fffdf0' });
  D.palette('rush', { DEEP: '#3f86b5', LIT: '#a4dcf2', CORE: '#f6feff' });
  D.palette('ignite', { DEEP: '#dc2a14', LIT: '#ff8426', CORE: '#ffedb0' });
  D.palette('exhaust', { DEEP: '#6d4657', LIT: '#b98b88', CORE: '#efd9c8' });
  D.palette('heal', { DEEP: '#2c8a4a', LIT: '#8fce62', CORE: '#f6ffd0' });
  D.palette('barrier', { DEEP: '#d9831c', LIT: '#ffc64a', CORE: '#fff6d6' });
  D.palette('cleanse', { DEEP: '#1f8f97', LIT: '#74e3d6', CORE: '#f0fffb' });
  D.palette('teleport', { DEEP: '#7429d8', LIT: '#c07aff', CORE: '#fbeeff' });
  const at = u => { const p = D.env.POS ? D.env.POS(u) : [u.x, u.y]; return { x: p[0], y: p[1] }; };
  const size = u => u.sz || 1, spell = k => window.Moba.SPELLS[k];
  const tired = new Map(); // who is exhausted, and for how much longer
  /* a ring on the street: the whole of it thin, and k of it thick, from the top round to the right */
  const ring = (x, y, r, k, w, a = 1) => { const B = D.K.low, C = [x, y, 5], go = (n, W, c, al, L) => { const m = Math.max(3, Math.ceil(64 * n)); B.strip(L, C, GROUND, Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI / 2 - TAU * n * i / m; return [Math.cos(t) * r, Math.sin(t) * r, W, W]; }), c, al); }; go(1, w * .8, D.C.DEEP, .55 * a, 1); if (k > .01) { go(k, w, D.C.LIT, a, 2); go(k, w * .4, D.C.CORE, a, 3); } };
  /* ---------- the leading shapes. x to the right, y up from the street, about as big as a champion (150 high) ---------- */
  const RIP = shape([[4, 268], [15, 212], [30, 186], [88, 196], [70, 158], [40, 150], [52, 116], [43, 88], [60, 58], [34, 26], [12, -8], [-10, 22], [-34, 30], [-28, 66], [-56, 92], [-38, 126], [-48, 160], [-20, 196]], [[[4, 226], [17, 172], [15, 146], [25, 108], [20, 72], [8, 26], [-14, 62], [-12, 92], [-24, 120], [-14, 162]]]),
    VOID = shape([[4, 232], [20, 172], [18, 146], [29, 108], [24, 72], [8, 18], [-18, 62], [-16, 92], [-28, 120], [-18, 162]]), FLAP = shape([[27, 183], [92, 200], [70, 158], [38, 150], [52, 168]]);
  const WING = shape([[16, 8], [2, 34, 1], [-48, 74, 1], [-158, 112], [-108, 78], [-196, 88], [-128, 57], [-214, 50], [-138, 34], [-168, 14], [-86, 14, 1], [-36, 4, 1]]), VANE = shape([[4, 16], [-20, 38, 1], [-74, 62], [-136, 74], [-92, 50], [-142, 44], [-84, 32], [-40, 18, 1]]);
  /* a gust thrown back from the heels: a fat tongue, a thin neck with a heavy head, a hook, scraps. x is the way it blows */
  const GUST = [
    [[0, 9], [14, 14], [28, 18], [42, 24], [58, 26], [72, 18], [80, 5], [72, 6], [66, 4], [70, -4], [78, -12], [58, -16], [38, -14], [18, -11], [0, -7]],
    [[0, 13], [40, 24], [88, 28], [122, 52], [170, 64], [214, 46], [270, 6], [226, 16], [210, 8], [202, -8], [214, -30], [170, -32], [110, -24], [50, -20], [0, -11]],
    [[10, 5], [60, 10], [110, 14], [150, 48], [206, 82], [262, 64], [338, 8], [282, 30], [254, 18], [240, -6], [256, -40], [200, -28], [130, -10], [60, -8], [10, -6]],
    [[110, 3], [130, 7], [152, 14], [178, 50], [224, 88], [284, 72], [356, 4], [298, 42], [266, 34], [252, 8], [268, -34], [222, -14], [170, -2], [140, 0], [114, -1]],
    [[216, 50], [222, 60], [230, 72], [240, 84], [256, 92], [296, 78], [336, 8], [292, 58], [268, 70], [256, 64], [246, 58], [238, 54], [230, 50], [224, 49], [218, 48]]].map(P => P.map((p, i) => i === 6 || i === 10 ? p : [...p, 1])), GUSTS = [0, .07, .17, .3, .5];
  const BIRD = shape([[58, -6], [22, 15], [8, 34, 1], [-34, 46], [-24, 27], [-84, 56], [-60, 23], [-142, 31], [-84, 4], [-126, -24], [-64, -16], [-74, -42], [-20, -25], [10, -22, 1], [30, -15]], [[[14, 4], [2, 14], [-14, 9], [-4, -1]]]);
  const PYRE = shape([[-80, 8, 1], [-94, 40, 1], [-72, 92, 1], [-92, 156], [-48, 114, 1], [-32, 70, 1], [-24, 122, 1], [-40, 192, 1], [10, 268], [0, 196, 1], [28, 150, 1], [30, 94, 1], [50, 130, 1], [104, 176], [74, 112, 1], [88, 56, 1], [76, 8, 1], [48, -22, 1], [2, -36, 1], [-50, -20, 1]]);
  const LICK = shape([[-15, -5, 1], [-24, 22, 1], [-15, 60, 1], [-19, 100], [-2, 72, 1], [6, 104, 1], [2, 150], [21, 96, 1], [25, 40, 1], [17, 0, 1], [2, -15, 1]]);
  const SHROUD = shape([[-22, 206, 1], [30, 214, 1], [68, 182, 1], [86, 122, 1], [108, 72, 1], [102, 10], [88, 52, 1], [73, 68, 1], [62, -4], [50, 60, 1], [34, 74, 1], [20, 30], [6, 72, 1], [-14, 62, 1], [-28, -12], [-42, 58, 1], [-60, 76, 1], [-80, 22], [-84, 82, 1], [-78, 132, 1], [-60, 180, 1]]), FOLD = shape([[-14, 196, 1], [16, 198, 1], [6, 150, 1], [20, 104, 1], [6, 84], [-10, 112, 1], [-22, 146, 1], [-52, 96, 1], [-66, 60], [-68, 120, 1], [-46, 172, 1]]);
  const JET = shape([[-18, 0], [-27, 62], [-19, 70], [-22, 128], [-11, 136], [-5, 200], [3, 272], [9, 188], [18, 156], [16, 116], [27, 106], [22, 48], [18, 0]]), CUP = shape([[-46, 0, 1], [-88, 36, 1], [-82, 96], [-56, 62, 1], [-38, 72], [-22, 42, 1], [4, 66], [24, 40, 1], [50, 92], [64, 56, 1], [98, 80], [84, 28, 1], [44, 0, 1]]), LIP = shape([[-50, 2, 1], [-66, 26, 1], [-44, 48], [-20, 30, 1], [6, 34, 1], [30, 14, 1], [36, 2]]);
  const SLABS = [[[-46, 0], [-54, 30], [-20, 39], [-15, 32], [49, 36], [43, 0]], [[-40, 0], [-44, 35], [12, 33], [17, 40], [47, 34], [50, 6], [38, 0]], [[-50, 2], [-43, 34], [43, 38], [46, 14], [35, 11], [38, 0]]].map(p => shape(p)), FACES = [[[-46, 0], [-54, 30], [-20, 39], [-15, 32], [-8, 33], [-14, 0]], [[-40, 0], [-44, 35], [-10, 34], [-2, 0]], [[-50, 2], [-43, 34], [-6, 35], [-16, 1]]].map(p => shape(p)), CUT = shape([[16, 8], [13, 24], [31, 26], [30, 20], [20, 19], [22, 8]]);
  const HEX = shape([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.0472), Math.sin(i * 1.0472)])), CHIP = shape([[-.5, .87], [.5, .87], [1, 0], [.62, .1], [.3, .5], [-.25, .52], [-.62, .1], [-1, 0]]);
  const put = (C, b, S, color, where, L = 3) => D.K.top.fill(L, C, b, S, color, 1, where);
  /* one slab: its body, its lit side, and a mark cut into it */
  const slab = (C, i, x, y, w, a = 0, s = 1) => { const o = { x, y: y * 1.25, a, s: s * 1.62, sx: w * (i % 2 ? -1 : 1) }; put(C, STAND, SLABS[i % 3], D.C.DEEP, o, 2); put(C, STAND, FACES[i % 3], D.C.LIT, o, 3); put(C, STAND, CUT, D.C.CORE, o, 4); };
  /* the rip, open from 0 to 1 */
  const rip = (C, open, s, flip) => { const o = { sx: open * flip, s, a: .07 * flip }; put(C, STAND, VOID, D.C.GHOST, o, 1); put(C, STAND, RIP, D.C.LIT, o, 2); if (open > .25) put(C, STAND, FLAP, D.C.DEEP, o, 3); };
  /* the pair at the heels, one a bit smaller. open: how far they are spread */
  const wings = (C, b, s, open, x = 0) => { for (const [m, k] of [[1, 1], [-1, .84]]) { const o = { x, s: s * k, sy: m * open }; put(C, b, WING, D.C.DEEP, o, 2); put(C, b, VANE, D.C.LIT, o, 3); } };
  /* the wet cloth of Exhaust: it hangs behind them, h above the street, wide and long */
  const shroud = (x, y, h, wide, long, s, al, big) => { const o = { y: h, sx: wide * s * big, sy: long * s * big, bend: p => [p[0] + 4 * Math.sin(D.env.NOW * 2.1 + p[1] * .03), p[1] - 7 * Math.max(0, Math.sin(D.env.NOW * 1.7 + p[0] * .06)) * (p[1] < 90 ? 1 : 0)] }, C = [x, y + 14, 4]; D.K.top.fill(1, C, STAND, SHROUD, D.C.DEEP, al, o); D.K.top.fill(2, C, STAND, FOLD, D.C.LIT, al, o); };
  /* a big leaf: fat below its middle, bent, with a paler half */
  function frond(C, a, len, w, bend) { const P = m => line(f => { const t = a + bend * f; return [Math.cos(t) * len * f, Math.sin(t) * len * f]; }, f => { const v = w * Math.sin(Math.PI * Math.min(1, f * 1.02)) ** .8 * (1 - f * .35); return bend > 0 ? [v * m, v * (m > .9 ? 1 : .08)] : [v * (m > .9 ? 1 : .08), v * m]; }, 16), B = D.K.top; B.strip(2, C, CARD, P(1), D.C.DEEP); B.strip(3, C, CARD, P(.8).slice(1, 15), D.C.LIT); B.strip(4, C, CARD, line(f => { const t = a + bend * f * .9; return [Math.cos(t) * len * f * .9, Math.sin(t) * len * f * .9]; }, f => w * .17 * leaf(f, .3) + .2), D.C.CORE); }

  return {
    show: {
      blink(e, u) {
        const F = e.from, d = Math.hypot(u.x - F.x, u.y - F.y), dx = u.x - F.x, flip = dx < 0 ? -1 : 1;
        /* it tears open at once, he is gone, and it closes like a seam */
        play({ x: F.x, y: F.y }, .42, (q, t) => rip([q.x, q.y, 2], Math.min(1.15, pop(t, .03)) * (1 - leave(t, .1, .38)) + .02, .82, -flip), { color: 'blink', under: true });
        play({ x: u.x, y: u.y, dx, dy: u.y - F.y }, .62, (q, t) => { const z = leave(t, .2, .56), C = [q.x, q.y + 10, 2]; behind([q.x, q.y, 90], 170, .5 * (1 - t / .62)); rip(C, 1.25 * Math.min(1.12, pop(t, .035)) * (1 - z) + .02, 1, flip); }, { color: 'blink', under: true });
        /* scraps of it are dragged along from one to the other */
        if (d > 5 && d < 900) play({ x: F.x, y: F.y, dx, dy: u.y - F.y, far: d, z: 70 }, .4, (q, t) => { const g = dice(q.seed); for (let i = 0; i < 8; i++) { const at = d * Math.min(1, out(t / g(.12, .3), 2)), y = g(-46, 46), k = t / .4, l = g(16, 44) * (1 - k); if (at < d - 20) D.K.top.fill(3, spot(q.C, q.b, at, y), q.b, FLAP, i % 3 ? D.C.LIT : D.C.DEEP, 1, { x: -l * 1.4, y: -l * 2.6, s: l / 60, a: .1 }); } }, { color: 'blink' });
      },
      rush(e, u) {
        play({ ...at(u), dx: -u.fx, dy: -u.fy, z: 40 }, .56, (q, t) => { const S = shape(through(GUST, GUSTS, t)), m = q.dx < 0 ? -1 : 1, age = leave(t, .26, .56), W = 1.08; D.K.flame.fill(spot(q.C, q.b, 0, -6), q.b, S, q.seed + 2, age * .9, { ghost: 1, alpha: .3 * (1 - age), where: { x: -8, sx: W * 1.05, sy: m * 1.25 } });
          D.K.flame.fill(q.C, q.b, S, q.seed, age * .8, { heat: .56, hot: [150, 40], size: 300, where: { sx: W, sy: m } }); }, { color: 'rush', under: true });
      },
      ignite(e, u) {
        const t0 = e.t, A = at(u), B0 = at(t0), d = Math.hypot(B0.x - A.x, B0.y - A.y), fly = clamp(d / 3200, .08, .19);
        play({ ...A, dx: B0.x - A.x, dy: B0.y - A.y, far: d, z: 88 }, fly, (q, t, k) => { const C = spot(q.C, q.b, 40 + (d - 40) * k, 34 * Math.sin(Math.PI * k)), l = 40 + 95 * Math.sin(Math.PI * (.15 + .75 * k)), s = held(t, 24); behind(C, 110, .8); const flap = s % 2 ? 1 : .72, o = { sx: l / 92 * (q.dx < 0 ? 1 : 1), sy: flap * (q.dx < 0 ? -1 : 1) }; D.K.flame.fill(spot(C, q.b, -16, 0), q.b, BIRD, q.seed + 3, 0, { ghost: 1, alpha: .5, where: { ...o, s: 1.15 } }); D.K.flame.fill(C, q.b, BIRD, q.seed + s, 0, { heat: 1.05, hot: [30, -4], size: 120, where: o }); }, { color: 'ignite' });
        /* it closes round them like a brand, and the fire shoots up behind them */
        play({ ...B0, dx: B0.x - A.x, dy: B0.y - A.y }, .7, (q, t) => { const p = pop(t), z = leave(t, .18, .66), age = .03 + .25 * out(t / .25) + .7 * z, C = [q.x, q.y, 5], r = mix(165, 74, out(t / .16)); D.under(() => behind([q.x, q.y, 70], 230, .9 * (1 - t / .7))); D.K.street.put(4, C, GROUND, r * 1.12, r * 1.12, q.seed + 3, z * .8, { ghost: 1, alpha: .5 * (1 - z) }); D.K.street.put(4, C, GROUND, r, r, q.seed, z * .8, { heat: 1.5 });
          const sway = p => [p[0] * (1 + .1 * Math.sin(held(t, 14) * 2.3)) + p[1] * .1 * Math.sin(held(t, 14) * 1.7 + p[1] * .02), p[1]], m = Math.sign(q.dx) || 1;
          D.under(() => { D.K.flame.fill([q.x, q.y + 16, 4], STAND, PYRE, q.seed + 5, z * .7, { ghost: 1, alpha: .5 * (1 - z), where: { sx: 1.16 * m, sy: 1.08 * p, bend: sway } }); D.K.flame.fill([q.x, q.y + 12, 4], STAND, PYRE, q.seed, age, { heat: 1.15, hot: [0, 10], size: 210, where: { sx: m, sy: p, bend: sway } }); });
          slivers(q, [q.x, q.y, 80], CARD, t, 9, Math.PI, 900, 5.5); }, { color: 'ignite', wait: fly, follow: t0 });
      },
      exhaust(e, u) {
        const q0 = e.t, s = spell('exhaust').dur; tired.set(q0, s);
        play({ ...at(q0) }, .6, (q, t) => { const k = out(t / .15, 2), land = t > .13 ? Math.exp(-(t - .13) * 9) * Math.cos((t - .13) * 26) : 0, z = leave(t, .34, .6);
          D.under(() => shroud(q.x, q.y, 230 * (1 - k), 1.12 + .22 * land, (1.3 - .28 * k) * (1 - .16 * land), 1.05 + .1 * z, 1, size(q0)));
          if (t > .12) { const f = (t - .12) / .48, r = 64 + 60 * out(f); if (f < 1) D.K.street.put(4, [q.x, q.y, 5], GROUND, r, r * .9, q.seed, f, { heat: .5 }); } }, { color: 'exhaust', follow: q0 });
      },
      heal(e, u) {
        for (const w of e.t ? [u, e.t] : [u]) play({ ...at(w) }, 1.05, (q, t) => { const p = pop(t, .07), z = leave(t, .42, 1), C = [q.x, q.y + 14, 4], g = dice(q.seed), m = 1 - .85 * z;
          D.under(() => { behind([q.x, q.y, 80], 230, .8 * (1 - t / 1.05)); frond(C, 1.57 - .36, 235 * p * m, 46 * (1 - z), -.5); frond(C, 1.57 + .42, 185 * p * m, 40 * (1 - z), .55); frond(C, 1.57 - 1.05, 118 * p * m, 24 * (1 - z), -.35); frond(C, 1.57 + 1.12, 100 * p * m, 21 * (1 - z), .35); });
          if (t < .55) { const r = 118 * (.35 + .65 * out(t / .3)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .55); }
          /* small leaves winding up round them */
          for (let i = 0; i < 9; i++) { const f = t / g(.65, 1) - i * .03, a = i * 2.4 + 3.2 * t, r = g(52, 82), h = 10 + 190 * out(f, 1.6); if (f <= 0 || f >= 1) continue; const s = Math.sin(Math.PI * f) ** .5; around(a, () => D.K.top.strip(5, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, h], CARD, kite(0, 0, 1.1 + .8 * Math.sin(a * 1.5), 30 * s, 7.5 * s, .4), i % 3 ? D.C.LIT : D.C.CORE)); } }, { color: 'heal', follow: w });
      },
      barrier(e, u) { u.shellT = 0; },
      cleanse(e, u) {
        tired.delete(u);
        play({ ...at(u) }, .75, (q, t) => { const u1 = t - .07, z = leave(t, .2, .55), C = [q.x, q.y, 62], g = dice(q.seed);
          if (u1 > 0) D.under(() => { behind(C, 200, .5 * (1 - t / .75)); const p = pop(u1, .05), die = leave(t, .3, .66), F = [q.x, q.y + 12, 4], sink = 1 - .75 * leave(t, .24, .5);
            /* like a splash: a pale spear, a cup of petals round its foot, and a darker petal in front. It stands, holes open in it, and one strand is left */
            D.K.flame.fill(F, STAND, JET, q.seed, die * .95, { heat: 1.1, hot: [4, 150], size: 210, where: { sx: 1.25 + .3 * die, sy: 1.02 * p * (1 - .3 * die) } }); put(F, STAND, CUP, D.C.DEEP, { sx: 1.08 * Math.min(1.1, .5 + .6 * p), sy: 1.05 * p * sink }, 3); });
          if (u1 > 0 && t < .5) put([q.x, q.y - 26, 4], STAND, LIP, D.C.LIT, { sx: 1.35, sy: .8 * pop(u1, .05) * (1 - leave(t, .16, .5)) }, 2);
          if (u1 > 0 && t < .45) { const r = 60 + 90 * out(u1 / .3); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .45); }
          /* the chain: tight round them for a moment, then every link flies its own way */
          for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .1, v = g(200, 420), up = g(120, 420), sp = g(-14, 14), T = Math.max(0, u1), k = T / g(.42, .66); if (k >= 1) continue; const go = v * (1 - Math.exp(-5 * T)) / 3.2, r = 60 - 10 * Math.min(1, t / .07) + go, P = [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, Math.max(8, 58 + up * T - 700 * T * T)], b = D.turned(u1 > 0 ? CARD : along(-Math.sin(a), Math.cos(a)), sp * T), s = 31 * (1 - k * k); around(u1 > 0 ? -1 : a, () => { D.K.top.strip(4, P, b, link(s, i % 2, u1 > 0), D.C.DEEP); D.K.top.strip(5, P, b, link(s * .97, i % 2, u1 > 0).map(p => [p[0], p[1] + s * .05, p[2] * .5, (p[3] ?? p[2]) * .5]), i % 3 ? D.C.LIT : D.C.CORE); }); } }, { color: 'cleanse', follow: u });
      },
      teleport(e, u) {
        play({ ...at(u) }, .5, (q, t) => { const r = 78 + 80 * (1 - out(t / .22)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .5, { heat: 1.2 }); D.under(() => behind([q.x, q.y, 60], 190, .8 * (1 - t / .5))); }, { color: 'teleport', follow: u });
      },
      portin(e, u) {
        const F = e.from;
        /* gone: the stack is pulled up into the sky, the top one first */
        play({ x: F.x, y: F.y }, .5, (q, t) => { behind([q.x, q.y, 90], 150, .6 * (1 - t / .5)); for (let i = 0; i < 5; i++) { const k = leave(t, .02 + (4 - i) * .035, .3 + (4 - i) * .035); if (k < 1) slab([q.x, q.y + 12, 4], i, 0, i * 44 + 620 * k, (1.25 - i * .13) * (1 - .5 * k), 0, 1); } if (t < .4) { const r = 95 * (1 - .4 * out(t / .4)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .4); } }, { color: 'teleport', under: true });
        /* here: the stack comes down all at once, stands for a moment, and tips over to both sides */
        play({ x: u.x, y: u.y }, 1.1, (q, t) => { const T = t - .06, g = dice(q.seed), C = [q.x, q.y + 12, 4]; behind([q.x, q.y, 90], 260, .8 * Math.max(0, 1 - t / .6));
          for (let i = 0; i < 5; i++) { const fall = 1 - Math.min(1, t / (.06 + i * .018)), hit = Math.max(0, t - .06 - i * .018), jolt = Math.exp(-hit * 16) * Math.sin(hit * 50) * 5, go = Math.max(0, t - .42 + i * .022), side = i % 2 ? 1 : -1, w = 1.3 - i * .13, v = g(150, 260) * (.55 + i * .16), y = i * 46 + 700 * fall ** 1.5 + jolt + (i ? 90 * go - 1100 * go * go : 0), down = y < 0, k = clamp((go - .12) / .42, 0, 1); if (k < 1) slab(C, i, side * v * Math.min(go, .34) * (i ? 1 : .5), Math.max(-6 * i, y), w, -side * go * (i ? g(2, 3.6) : .3), 1 - k ** 2); }
          if (T > 0) { if (t < .6) { const r = 185 * (.35 + .65 * out(T / .26)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, T / .55, { heat: 1.1 }); } D.rocks({ ix: q.x, iy: q.y, seed: q.seed }, T * 1.2, 7, (P, b, s) => D.K.top.fill(4, P, b, SLABS[Math.floor(s) % 3], s > 15 ? D.C.LIT : D.C.DEEP, 1, { s: s / 42 })); } }, { color: 'teleport', under: true });
      },
      portstop(e, u) {
        play({ ...at(u) }, .5, (q, t) => { const k = t / .5; ring(q.x, q.y, 78 + 26 * out(k), 0, 8 * (1 - k)); D.under(() => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; slab([q.x, q.y + 12, 4], i, s * 190 * t * (1 + i * .4), Math.max(0, i * 44 + 60 * t - 1300 * t * t), 1.2 - i * .13, -s * t * 5, 1 - k * k); } }); }, { color: 'teleport', follow: u });
      }
    },
    zone: {
      /* where somebody will land. It closes like the ring round them, and the light comes down when it is time */
      tp(q, z) { use('teleport'); const R = q.r, k = q.k, t = q.t, n = D.env.NOW; D.K.low.round(0, [q.ix, q.iy, 4], GROUND, R, D.C.DEEP, .2 + .12 * k); ring(q.ix, q.iy, R - 4, k, 8, Math.min(1, t / .15));
        
        /* the stack hangs in the air and comes lower and lower */
        D.under(() => { behind([q.ix, q.iy, 70], 140 + 60 * k, .3 + .3 * k); for (let i = 0; i < 5; i++) { const on = clamp(k * 5 - i + .6, 0, 1); if (on > .05) slab([q.ix, q.iy + 12, 4], i, 0, 150 * (1 - k) + 40 + i * 52 + 5 * Math.sin(n * 2.4 + i), 1.25 - i * .13, .04 * Math.sin(n * 1.7 + i * 2), Math.min(1, on * 1.4)); } }); }
    },
    body(u, x, y, dt, m) {
      const n = D.env.NOW;
      /* Rush: ribbons of wind along the way he really ran */
      const H = m.way ||= []; if (dt > 0) { const l = H[0]; if (l && Math.hypot(l[0] - x, l[1] - y) > 220) H.length = 0; if (!l || H.length === 0 || Math.hypot(l[0] - x, l[1] - y) > 1.5) H.unshift([x, y, n]); while (H.length && n - H[H.length - 1][2] > .34) H.pop(); }
      if (u.buffs && u.buffs.rush > 0 && H.length > 4) { let far = 0; for (let i = 1; i < H.length; i++) far += Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]);
        if (far > 40) { use('rush'); const fade = Math.min(1, u.buffs.rush / .4) * Math.min(1, far / 120), N = H.length, P = (off, from, w) => H.slice(from).map(([a, b], i, L) => { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, f = i / (L.length - 1); return [a - x - (p[1] - q[1]) / l * off * (1 - .3 * f), b - y + (p[0] - q[0]) / l * off * (1 - .3 * f), w * fade * leaf(f, .22), w * fade * leaf(f, .22)]; }).reverse();
          D.under(() => { for (const [o, z, w, s] of [[40, 24, 7, 3], [-34, 24, 6, 4]]) if (N - s > 3) flat(D.K.top, [x, y, z], GROUND, P(o, Math.min(s, N - 4), w), { lead: .8, heat: .3 }); const A = H[Math.min(3, N - 1)], l = Math.hypot(x - A[0], y - A[1]) || 1, fx = (x - A[0]) / l, fy = (y - A[1]) / l; if (l > 3) wings([x, y, 24], { u: [fx, fy, 0], v: [-fy, fx, 0] }, .56 * fade, .75 + .3 * Math.sin(held(n, 20) * 1.9), -6); }); } }
      /* Teleport: the ring closes, the column grows with it */
      if (u.port) { use('teleport'); m.chan = Math.max(m.chan || spell('teleport').chan, u.port.t); const k = clamp(1 - u.port.t / m.chan, 0, 1); ring(x, y, 78, k, 7); D.under(() => { behind([x, y, 80], 130 + 60 * k, .3 + .4 * k); /* a slab drops onto the stack each time another fifth is done */
          for (let i = 0; i < 5; i++) { const on = k * 5.4 - i; if (on > 0) { const a = Math.min(1, on * 4.5), h = 210 * (1 - a) ** 2; slab([x, y + 12, 4], i, 0, i * 46 + h + (a < 1 ? 0 : 2 * Math.sin(n * 3 + i)), 1.3 - i * .13, .5 * (1 - a) * (i % 2 ? 1 : -1), Math.min(1, a * 2)); } } }); } else m.chan = 0;
      /* Barrier */
      if (u.shellT != null) { const s = u.shellT += dt, C = [x, y, 64], R = 98 * size(u); use('barrier');
        if (s > spell('barrier').dur + .2 || (s > .3 && !(u.shield > 0))) { u.shellT = null; play({ x, y }, .5, (q, t) => { const k = t / .5, g = dice(q.seed); shell([q.x, q.y, 64], R, R * .34, (P, b, r, X, Y) => { if (Math.hypot(X, Y) < .3) return; const go = 1.1 + .7 * out(k), f = 1 - k * k; flat(D.K.top, [q.x + (P[0] - q.x) * go, q.y + (P[1] - q.y) * go, Math.max(6, 64 + (P[2] - 64) * go - 190 * k * k)], D.turned(b, g(-3, 3) * k), hexed(r * .85 * f * g(.6, 1.1)), { heat: g() > .5 ? .3 : 0 }); }); }, { color: 'barrier' }); return; }
        /* six heavy plates fly in and lock, one after the other. The ones on the lit side are pale. What is in front of him is only a thin pane that flashes when it closes, and now and then */
        const wave = s < .45 ? -1.4 + s / .45 * 3 : -1.4 + ((s * .8) % 1) * 4; D.under(() => behind(C, R * 1.5, .5));
        shell(C, R * 1.14, R * .42, (P, b, c, X, Y, i) => { const mid = Math.hypot(X, Y) < .3, p = Math.min(1.05, pop(s - (i % 4) * .025, .045)), go = 1 + 1.2 * (1 - p), O = [x + (P[0] - x) * go, y + (P[1] - y) * go, Math.max(8, 64 + (P[2] - 64) * go)], lit = X * .7 + Y > .15, on = Math.max(0, 1 - Math.abs(X * .8 - Y * .6 - wave) / .4); if (p < .1) return;
          if (mid) { if (on > .1) D.K.top.fill(2, P, b, HEX, D.C.LIT, .3 * on, { s: c * .92 }); return; }
          const all = () => { D.K.top.fill(2, O, b, HEX, D.C.DEEP, 1, { s: c * .95 * p }); D.K.top.fill(3, O, b, CHIP, lit ? D.C.LIT : D.C.MID, 1, { s: c * .95 * p }); if (on > .35) D.K.top.fill(4, O, b, HEX, D.C.CORE, 1, { s: c * .55 * on }); }; D.under(all); }); }
    },
    on(t, x, y, dt, m) {
      const n = D.env.NOW, H = 120 * size(t), sd = t.id % 50 || 1;
      if (t.ign) { use('ignite'); m.b = Math.min(1, (m.b || 0) + dt * 5); const s = held(n, 14), beat = 1 - (n * 2 % 1); D.K.street.put(4, [x, y, 6], GROUND, 72 + 5 * beat, 72 + 5 * beat, sd + Math.floor(s / 5), .1 + (s % 5) * .07, { heat: 1.1 + .5 * beat, alpha: m.b });
        D.under(() => { behind([x, y, 60], 130, .45); for (const [i, X, w, h] of [[0, -20, 42, 150], [1, 24, 36, 120], [2, 2, 46, 105]]) { const f = (n * 1.7 + i / 3) % 1, g = Math.floor(n * 1.7 + i / 3); D.K.flame.fill([x + X, y + 6, 5], STAND, LICK, sd + g * 3.7 + i, .05 + .85 * f * f, { heat: 1.1, hot: [2, 10], size: 130, where: { sx: w / 28 * m.b * (g + i & 1 ? -1 : 1), sy: h / 135 * (.55 + .6 * out(f)) * m.b } }); } });
        for (let i = 0; i < 4; i++) { const f = (n * 1.1 + i / 4) % 1, a = i * 1.9 + Math.floor(n * 1.1 + i / 4) * 2.4; around(a, () => D.K.top.strip(4, [x + Math.cos(a) * 46, y + Math.sin(a) * 46, 10 + H * f], CARD, kite(0, 0, 1.4, 20 * (1 - f), 5 * (1 - f), .4), i % 2 ? D.C.LIT : D.C.CORE)); } } else m.b = 0;
      let left = tired.get(t); if (left != null) { if ((left -= dt) <= 0) tired.delete(t); else { tired.set(t, left); use('exhaust'); const w = Math.min(1, left / .3), gone = spell('exhaust').dur - left; if (gone > .3) {
        D.under(() => shroud(x, y, 0, 1.12 * (.4 + .6 * w), 1.02 * (.4 + .6 * w), 1.05, 1, size(t)));
        /* drops fall off it, long while they are fast */
        for (let j = 0; j < 4; j++) { const f = (n * 1.3 + j * .29) % 1, X = [-70, 58, -24, 92][j], h = 70 * (1 - f * f); D.K.top.strip(3, [x + X * size(t), y + (j % 2 ? 6 : -14), 6 + h], CARD, kite(0, 0, 1.57, (10 + 18 * f) * w, 5 * w, .3), j % 2 ? D.C.DEEP : D.C.LIT); }
        ring(x, y, 62, 0, 7 * w); } } }
    },
    clear() { tired.clear(); },
    off: ['lasting'] };
};
