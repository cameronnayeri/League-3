'use strict';
/* Summoner spells in style 2: flat shapes with no outline. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Small things, so each is one simple idea (Cameron, December 23):
     Blink     nothing here, it keeps the current look
     Rush      a gust is thrown back from the heels: a two pronged wave on a thin neck that tears off. Small swept wings keep beating while you run
     Ignite    a tongue of fire flies over and whips up round them in two sweeps, eaten by circles. blaze() draws it
     Exhaust   the opposite of Clobber's full passive: dark wisps and streaks that sink down behind them
     Heal      a green glow, nothing else
     Barrier   two to choose from (Effects, Styles): bands of light turning round you, or blades of light standing round your feet
     Cleanse   clean water winds up round you from the feet to over the head, and the dirt flies off
     Teleport  one beam going up, thicker the longer the channel runs */
(window.Restyle ||= {})['spells-cel'] = D => {
  const { play, use, out, clamp, dice, pop, held, TAU, CARD, STAND, GROUND, spot, flat, behind, kite, leaf, slivers, along, around, shape, through } = D;
  D.palette('rush', { DEEP: '#3f86b5', LIT: '#a4dcf2', CORE: '#f6feff' });
  D.palette('ignite cel', { DEEP: '#e23a12', LIT: '#ff9a2a', CORE: '#fff07a' });
  D.palette('exhaust cel', { DEEP: '#2e1a2a', LIT: '#5d3a50', CORE: '#9a7488' });
  D.palette('heal cel', { DEEP: '#25b84e', LIT: '#7dff8a', CORE: '#e6ffd8' });
  D.palette('barrier', { DEEP: '#d9831c', LIT: '#ffc64a', CORE: '#fff6d6' });
  D.palette('cleanse', { DEEP: '#1f8f97', LIT: '#74e3d6', CORE: '#f0fffb' });
  D.palette('teleport', { DEEP: '#7429d8', LIT: '#c07aff', CORE: '#fbeeff' });
  const at = u => { const p = D.env.POS ? D.env.POS(u) : [u.x, u.y]; return { x: p[0], y: p[1] }; };
  const size = u => u.sz || 1, spell = k => window.Moba.SPELLS[k];
  const tired = new Map(); // who is exhausted, and for how much longer
  /* a ring on the street: the whole of it thin, and k of it thick, from the top round to the right */
  const ring = (x, y, r, k, w, a = 1) => { const B = D.K.low, C = [x, y, 5], go = (n, W, c, al, L) => { const m = Math.max(3, Math.ceil(64 * n)); B.strip(L, C, GROUND, Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI / 2 - TAU * n * i / m; return [Math.cos(t) * r, Math.sin(t) * r, W, W]; }), c, al); }; go(1, w * .8, D.C.DEEP, .55 * a, 1); if (k > .01) { go(k, w, D.C.LIT, a, 2); go(k, w * .4, D.C.CORE, a, 3); } };
  /* ---------- the leading shapes. x to the right, y up from the street, about as big as a champion (150 high) ---------- */
  const WING = shape([[16, 8], [2, 34, 1], [-48, 74, 1], [-158, 112], [-108, 78], [-196, 88], [-128, 57], [-214, 50], [-138, 34], [-168, 14], [-86, 14, 1], [-36, 4, 1]]), VANE = shape([[4, 16], [-20, 38, 1], [-74, 62], [-136, 74], [-92, 50], [-142, 44], [-84, 32], [-40, 18, 1]]);
  /* a gust thrown back from the heels: a fat tongue, a thin neck with a heavy head, a hook, scraps. x is the way it blows */
  const GUST = [
    [[0, 9], [14, 14], [28, 18], [42, 24], [58, 26], [72, 18], [80, 5], [72, 6], [66, 4], [70, -4], [78, -12], [58, -16], [38, -14], [18, -11], [0, -7]],
    [[0, 13], [40, 24], [88, 28], [122, 52], [170, 64], [214, 46], [270, 6], [226, 16], [210, 8], [202, -8], [214, -30], [170, -32], [110, -24], [50, -20], [0, -11]],
    [[10, 5], [60, 10], [110, 14], [150, 48], [206, 82], [262, 64], [338, 8], [282, 30], [254, 18], [240, -6], [256, -40], [200, -28], [130, -10], [60, -8], [10, -6]],
    [[110, 3], [130, 7], [152, 14], [178, 50], [224, 88], [284, 72], [356, 4], [298, 42], [266, 34], [252, 8], [268, -34], [222, -14], [170, -2], [140, 0], [114, -1]]].map(P => P.map((p, i) => i === 6 || i === 10 ? p : [...p, 1])), GUSTS = [0, .07, .17, .5];
  const LICK = shape([[-13, -8], [-27, 24, 1], [-13, 62], [-24, 108], [-4, 78, 1], [3, 112], [0, 160], [19, 98], [28, 46, 1], [16, 4], [4, -16]]);
  /* sinks down: its root at the top, split tips at the bottom, fat to hair thin */
  const SINK = [[[-3, 40], [-16, 2, 1], [-24, -34, 1], [-15, -72], [-21, -128], [-5, -88, 1], [2, -104], [9, -176], [13, -92], [23, -50, 1], [14, 4, 1]], [[2, 34], [-9, 2, 1], [-13, -46, 1], [-6, -84], [-3, -150], [5, -84], [12, -40, 1], [8, 2, 1]]].map(P => shape(P)), SINKS = [[[-13, -8], [-20, -36, 1], [-14, -70], [-19, -112], [-12, -60, 1], [-11, -30, 1]], [[-7, -8], [-10, -46, 1], [-4, -100], [-5, -46, 1]]].map(P => shape(P));
  /* a slim blade of light, fat to its middle */
  const BLADES = [1, .62, .26].map(w => shape([[0, -6 - 8 * (1 - w)], [-9 * w, 26, 1], [-6 * w, 60, 1], [2, 150 * (.55 + .45 * w)], [7 * w, 52, 1], [9 * w, 22, 1]]));
  /* the beam, squeezed to a third of its height, so the circles that eat it are long like the beam is */
  const RAY = [1, .64, .3].map(w => shape([[-34 * w, 0, 1], [-46 * w, 5, 1], [-33 * w, 26, 1], [-28 * w, 120], [-22 * w, 210], [0, 260], [19 * w, 190], [28 * w, 110], [33 * w, 26, 1], [46 * w, 5, 1], [34 * w, 0, 1]]));
  /* ---------- drawn fire along a path, the way the moving references do it: a thick body that ends in a point, round valleys, and sharp tongues that all lean the way it burns, big, medium and small.
     at(f): [x, y], f from 0 (its root) to 1 (its tip). s0 to s1: the part that is there. w: how thick. fat and high: less for the paler layers inside */
  const SPECK = shape([[-12, -3], [-2, 7], [9, 4], [13, -2], [1, -7]]), TONGUES = [1, .12, .6, .2, .85, .08, .34];
  function blazing(at, s0, s1, w, turn, fat = 1, high = 1) { const m = Math.max(.02, s1 - s0), P = (f, o) => { const g = clamp(s0 + m * f, 0, 1), a = at(g), b = at(Math.min(1, g + .02)), c = at(Math.max(0, g - .02)), x = b[0] - c[0], y = b[1] - c[1], l = Math.hypot(x, y) || 1; return [a[0] - y / l * o, a[1] + x / l * o]; }, W = f => w * fat * Math.sin(Math.PI * Math.min(1, (f * .92 + .1))) ** .7 * (1 - .45 * f), L = [], R = [], n = 5;
    for (let i = 0; i < n; i++) { const f = .06 + i / n * .86, thin = 1 - .5 * f, a = TONGUES[(i + turn) % 7] * thin, b = TONGUES[(i * 3 + turn + 2) % 7] * thin, v = W(f), to = Math.min(.985, f + .12 + .16 * a), tb = Math.min(.985, f + .1 + .1 * b); L.push([...P(f, v * .72), 1], [...P(f + .07, v * .95), 1], P(to, W(to) * .9 + w * 1.6 * a * (1 - to) ** .4 * high)); R.push([...P(f, -v * .6), 1], [...P(f + .06, -v * .8), 1], P(tb, -W(tb) * .75 - w * .8 * b * (1 - tb) ** .4 * high)); }
    return shape([P(0, 0), ...L, P(1, 0), ...R.reverse()]); }
  /* k: how much of it is eaten, from its root on */
  function blaze(C, b, at, s0, s1, w, seed, turn, k, from) { const go = [[1, 1, 'DEEP'], [.7, .62, 'LIT'], [.36, .3, 'CORE']]; D.engulf(C, b, go.map(([f, h, c]) => [blazing(at, s0 + (1 - f) * .05, s1 - (1 - f) * .16 * (s1 - s0), w, turn, f, h), c]), seed, k, { from }); }
  /* a path through spots, soft */
  const road = S => f => { const n = S.length - 1, i = Math.min(n - 1, Math.floor(f * n)), t = f * n - i, q = j => S[clamp(j, 0, n)]; return [0, 1].map(c => { const [a, b, d, e] = [q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c]]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }); };
  const WHIP = road([[-96, 34], [-50, -26], [34, -30], [92, 20], [82, 98], [22, 150], [-6, 208], [34, 292]]), WHIP2 = road([[74, 4], [10, -20], [-66, 6], [-86, 74], [-46, 128], [-58, 206]]);
  /* the beam of Teleport. w: 1 is full, k: how much is eaten, from the foot up */
  const ray = (x, y, w, seed, k = 0) => { const n = D.env.NOW, C = [x, y + 8, 4], beat = p => [p[0] * (1 + .16 * Math.sin(p[1] * .11 - n * 26)), p[1]]; D.K.air.round(0, [x, y + 8, 6], GROUND, 150 * (.4 + .6 * w), D.C.DEEP, .7 * (1 - k), D.GLOW, .2); D.under(() => { D.K.air.round(0, [x, y, 90], CARD, 190 * (.5 + .5 * w), D.C.DEEP, .55 * (1 - k), D.GLOW, .1); D.engulf(C, STAND, RAY.map((S, i) => [S, SHADE[i]]), seed, k, { from: [0, -1], where: { sx: w, sy: 3.1, bend: beat } }); });
    /* streaks that run up along it */
    if (k < .4) for (let i = 0; i < 5; i++) { const f = (n * (1.5 + i % 3 * .3) + i * .37) % 1, a = i * 2.4, X = Math.cos(a) * (30 + 34 * w), l = 90 + 70 * (i % 3), Y = 480 * f; around(a, () => D.K.top.strip(2, C, STAND, [[X, Y, 0, 0], [X, Y + l * .7, 3, 3], [X, Y + l, 0, 0]], i % 2 ? D.C.LIT : D.C.CORE, Math.sin(Math.PI * f))); } };
  const SHADE = ['DEEP', 'LIT', 'CORE'];
  /* a band round somebody: from a, long round him, tilted or climbing. What lies behind him is drawn under him */
  const band = (x, y, z, r, a, long, tilt, w, seed, k, climb = 0, from = true) => { const N = 22, runs = []; for (let i = 0; i <= N; i++) { const f = i / N, t = a + long * f, back = Math.sin(t) > 0, p = [Math.cos(t) * r, Math.sin(t) * r * .83 + tilt * Math.cos(t) * .56 + climb * f, w * leaf(f, .72)], l = runs[runs.length - 1]; if (l && l.back === back) l.P.push(p); else { if (l) l.P.push(p); runs.push({ back, P: [p] }); } }
    for (const { back, P } of runs) if (P.length > 2) (back ? D.under : f => f())(() => { const S = (m, o) => shape([...P.map(p => [p[0], p[1] + p[2] * (m + o)]), ...P.slice().reverse().map(p => [p[0], p[1] - p[2] * (m - o) - .3])]); D.engulf([x, y, z], CARD, [[S(1, 0), 'DEEP'], [S(.66, .2), 'LIT'], [S(.26, .5), 'CORE']], seed, k, { from }); }); };
  /* a cage of slim blades that walks round them. The ones in front stay low, so nobody is hidden */
  const TALL = [1, .5, .78, .4, .92, .6, .34, .84, .48];
  const blades = (x, y, R, s, k, seed) => TALL.forEach((h, i) => { const p = pop(s - i % 3 * .03, .035), a = D.env.NOW * 1.5 + i / 9 * TAU, c = Math.cos(a), b = Math.sin(a); if (p > .05) around(a, () => D.engulf([x + c * R, y + b * R, 4], STAND, BLADES.map((S, j) => [S, SHADE[j]]), seed + i, k, { from: [0, -1], where: { a: -c * .22, sx: .75 + .5 * h, sy: h * p * (.78 + .3 * b) } })); });
  const barrier = (x, y, big, s, k, seed) => { const n = D.env.NOW, C = [x, y, 64]; D.under(() => behind(C, 150 * big, .6 * (1 - k))); if (window.FX.get('style.barrier')) return blades(x, y, 82 * big, s, k, seed); const p = Math.min(1.08, pop(s, .05)), r = (150 - 70 * p + 60 * k) * big; band(x, y, 84, r, n * 5, 3.3, 26, 19 * p, seed, k); band(x, y, 44, r * 1.06, n * 5 + 3.3, 2.5, -30, 13 * p, seed + 4, k); };
  /* the pair at the heels, one a bit smaller. open: how far they are spread */
  const wings = (C, b, s, open, x = 0) => { for (const [m, k] of [[1, 1], [-1, .84]]) { const o = { x, s: s * k, sy: m * open }; put(C, b, WING, D.C.DEEP, o, 2); put(C, b, VANE, D.C.LIT, o, 3); } };
  return {
    show: {
      rush(e, u) {
        play({ ...at(u), dx: -u.fx, dy: -u.fy, z: 40 }, .6, (q, t) => { const S = shape(through(GUST, GUSTS, t)), m = q.dx < 0 ? -1 : 1, age = clamp((t - .16) / .44, 0, 1), W = 1.08; D.K.flame.fill(q.C, q.b, S, q.seed, age, { from: [-1, 0], heat: .62, hot: [170, 20], size: 180, where: { sx: W, sy: m } }); }, { color: 'rush', under: true });
      },
      ignite(e, u) {
        const t0 = e.t, A = at(u), B0 = at(t0), d = Math.hypot(B0.x - A.x, B0.y - A.y), fly = clamp(d / 3200, .08, .19), up = B0.x < A.x ? -1 : 1;
        const over = road([[30, 0], [d * .35, 30 * up], [d * .7, 26 * up], [Math.max(60, d - 10), -10 * up]]);
        play({ ...A, dx: B0.x - A.x, dy: B0.y - A.y, far: d, z: 88 }, fly + .16, (q, t) => { const k = Math.min(1, t / fly), s1 = .15 + .85 * k, C = spot(q.C, q.b, ...over(s1)); if (k < 1) behind(C, 110, .8); blaze(q.C, q.b, over, Math.max(0, s1 - .55), s1, 17, q.seed, held(t, 24), clamp((t - fly) / .16, 0, 1), [-1, 0]); }, { color: 'ignite cel' });
        /* it whips up round them in two sweeps, the big one first */
        play({ ...B0, dx: B0.x - A.x, dy: B0.y - A.y }, .74, (q, t) => { const C = [q.x, q.y + 6, 4], s = held(t, 15), m = up, go = (road_, t, w, seed, turn, from) => t > 0 && blaze(C, STAND, f => { const p = road_(f); return [p[0] * m, p[1]]; }, 0, Math.min(1, .25 + out(t / .13, 2) * .75), w, seed, turn, clamp((t - .16) / .42, 0, 1), from);
          D.light(q.x, q.y, 70, 260, 1.6 * (1 - t / .74)); D.under(() => { behind([q.x, q.y, 80], 240, .85 * (1 - t / .74)); go(WHIP, t, 40, q.seed, s, [-.5 * m, -1]); }); go(WHIP2, t - .06, 22, q.seed + 5, s + 3, [.5 * m, -1]);
          slivers(q, [q.x, q.y, 80], CARD, t, 7, Math.PI, 800, 5); }, { color: 'ignite cel', wait: fly, follow: t0 });
      },
      exhaust(e) { tired.set(e.t, spell('exhaust').dur); },
      heal(e, u) {
        /* a glow and nothing else */
        for (const w of e.t ? [u, e.t] : [u]) play({ ...at(w) }, .9, (q, t) => { const a = Math.min(1, t / .07) * (1 - out((t - .12) / .78, 1.6)), b = size(w); D.light(q.x, q.y, 80, 240, 1.7 * a); D.K.low.round(0, [q.x, q.y, 6], GROUND, 135 * b, D.C.DEEP, .85 * a, D.GLOW, .3); D.under(() => { behind([q.x, q.y, 76], 165 * b, a); D.K.air.round(0, [q.x, q.y, 76], CARD, 105 * b, D.C.LIT, .7 * a, D.GLOW, .1); }); D.K.air.round(0, [q.x, q.y, 70], CARD, 95 * b, D.C.LIT, .4 * a, D.GLOW, 0); }, { color: 'heal cel', follow: w });
      },
      barrier(e, u) { u.shellT = 0; },
      cleanse(e, u) {
        tired.delete(u);
        play({ ...at(u) }, .74, (q, t) => { const b = size(u), g = dice(q.seed), rise = f => 178 * out(f / .34, 2) * b, a = 1 - t / .74; D.under(() => behind([q.x, q.y, 80], 190 * b, .6 * a)); D.light(q.x, q.y, 90, 220, 1.1 * a);
          /* the head of the water runs up and round, the tail follows and is eaten */
          for (const [a0, w, late, far, tall] of [[3.6, 25, 0, 6.6, 200], [.9, 13, .07, 4.6, 150]]) { const T = t - late; if (T <= 0) continue; const s1 = out(T / .3, 2), s0 = .5 * out((T - .1) / .4, 2); band(q.x, q.y, 10 + tall * s0 * b, (76 - 10 * s1) * b, a0 + far * s0, far * (s1 - s0), 0, w * b, q.seed + a0, clamp((T - .2) / .42, 0, 1), tall * .83 * (s1 - s0) * b, [0, -1]); }
          /* the dirt comes off as the wave passes, and is thrown to the sides */
          for (let i = 0; i < 11; i++) { const h = g(20, 150), s = i % 2 ? 1 : -1, T = t - .02 - h / 178 * .16, k = T / g(.3, .5), big = [15, 7, 10, 5][i % 4]; if (T <= 0 || k >= 1) continue; const v = g(150, 330) * (1 - Math.exp(-6 * T)) / 3; D.K.top.fill(4, [q.x, q.y, 6], CARD, SPECK, i % 3 ? D.C.GHOST : D.C.DARK, 1, { x: s * (34 + v), y: h * b + 60 * T - 420 * T * T, a: g(-3, 3) + s * T * 9, s: big / 10 * (1 - k * k) }); } }, { color: 'cleanse', follow: u });
      },
      teleport() {},
      portin(e, u) {
        const F = e.from;
        play({ x: F.x, y: F.y }, .5, (q, t) => ray(q.x, q.y, 1.1 - .3 * out(t / .3), q.seed, clamp((t - .06) / .42, 0, 1)), { color: 'teleport' });
        play({ x: u.x, y: u.y }, .8, (q, t) => { D.light(q.x, q.y, 90, 300, 1.8 * (1 - t / .8)); ray(q.x, q.y, 1.75 - .55 * out(t / .16), q.seed, clamp((t - .16) / .58, 0, 1)); }, { color: 'teleport' });
      },
      portstop(e, u) { const w = u.beam || .6; play({ ...at(u) }, .34, (q, t) => ray(q.x, q.y, w, q.seed, Math.max(.01, t / .34)), { color: 'teleport', follow: u }); }
    },
    zone: {
      /* where somebody will land. It closes like the ring round them, and the light comes down when it is time */
      tp(q, z) { use('teleport'); const R = q.r, k = q.k; D.K.low.round(0, [q.ix, q.iy, 4], GROUND, R, D.C.DEEP, .16 + .12 * k); ring(q.ix, q.iy, R - 4, k, 8, Math.min(1, q.t / .15)); ray(q.ix, q.iy, Math.min(1, q.t / .1) * (.16 + .74 * k), q.seed); }
    },
    body(u, x, y, dt, m) {
      const n = D.env.NOW;
      /* Rush: ribbons of wind along the way he really ran */
      const H = m.way ||= []; if (dt > 0) { const l = H[0]; if (l && Math.hypot(l[0] - x, l[1] - y) > 220) H.length = 0; if (!l || H.length === 0 || Math.hypot(l[0] - x, l[1] - y) > 1.5) H.unshift([x, y, n]); while (H.length && n - H[H.length - 1][2] > .34) H.pop(); }
      if (u.buffs && u.buffs.rush > 0 && H.length > 4) { let far = 0; for (let i = 1; i < H.length; i++) far += Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]);
        if (far > 40) { use('rush'); const fade = Math.min(1, u.buffs.rush / .4) * Math.min(1, far / 120), N = H.length, P = (off, from, w) => H.slice(from).map(([a, b], i, L) => { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, f = i / (L.length - 1); return [a - x - (p[1] - q[1]) / l * off * (1 - .3 * f), b - y + (p[0] - q[0]) / l * off * (1 - .3 * f), w * fade * leaf(f, .22), w * fade * leaf(f, .22)]; }).reverse();
          D.under(() => { for (const [o, z, w, s] of [[40, 24, 7, 3], [-34, 24, 6, 4]]) if (N - s > 3) flat(D.K.top, [x, y, z], GROUND, P(o, Math.min(s, N - 4), w), { lead: .8, heat: .3 }); const A = H[Math.min(3, N - 1)], l = Math.hypot(x - A[0], y - A[1]) || 1, fx = (x - A[0]) / l, fy = (y - A[1]) / l; if (l > 3) wings([x, y, 24], { u: [fx, fy, 0], v: [-fy, fx, 0] }, .56 * fade, .75 + .3 * Math.sin(held(n, 20) * 1.9), -6); }); } }
      /* Teleport: the beam is thin at first and full when the channel is done */
      if (u.port) { use('teleport'); m.chan = Math.max(m.chan || spell('teleport').chan, u.port.t); const k = clamp(1 - u.port.t / m.chan, 0, 1); m.in = Math.min(1, (m.in || 0) + dt / .1); u.beam = m.in * (.22 + .78 * k); ray(x, y, u.beam, u.id % 50); } else m.chan = m.in = 0;
      /* Barrier */
      if (u.shellT != null) { const s = u.shellT += dt; use('barrier');
        if (s > spell('barrier').dur + .2 || (s > .3 && !(u.shield > 0))) { u.shellT = null; play({ ...at(u) }, .4, (q, t) => barrier(q.x, q.y, size(u), 9, Math.max(.01, t / .4), u.id % 50), { color: 'barrier', follow: u }); return; }
        barrier(x, y, size(u), s, 0, u.id % 50); }
    },
    on(t, x, y, dt, m) {
      const n = D.env.NOW, H = 120 * size(t), sd = t.id % 50 || 1;
      if (t.ign) { use('ignite cel'); m.b = Math.min(1, (m.b || 0) + dt * 5); const s = held(n, 14), beat = 1 - (n * 2 % 1); D.K.street.put(4, [x, y, 6], GROUND, 72 + 5 * beat, 72 + 5 * beat, sd + Math.floor(s / 5), .1 + (s % 5) * .07, { heat: 1.1 + .5 * beat, alpha: m.b });
        D.under(() => { behind([x, y, 60], 130, .45); for (const [i, X, w, h] of [[0, -20, 42, 150], [1, 24, 36, 120], [2, 2, 46, 105]]) { const f = (n * 1.7 + i / 3) % 1, g = Math.floor(n * 1.7 + i / 3); D.K.flame.fill([x + X, y + 6, 5], STAND, LICK, sd + g * 3.7 + i, .05 + .85 * f * f, { heat: .95, hot: [2, 4], size: 105, where: { sx: w / 28 * m.b * (g + i & 1 ? -1 : 1), sy: h / 135 * (.55 + .6 * out(f)) * m.b } }); } });
        for (let i = 0; i < 4; i++) { const f = (n * 1.1 + i / 4) % 1, a = i * 1.9 + Math.floor(n * 1.1 + i / 4) * 2.4; around(a, () => D.K.top.strip(4, [x + Math.cos(a) * 46, y + Math.sin(a) * 46, 10 + H * f], CARD, kite(0, 0, 1.4, 20 * (1 - f), 5 * (1 - f), .4), i % 2 ? D.C.LIT : D.C.CORE)); } } else m.b = 0;
      /* Exhaust: what Clobber's full passive does, but dark and going down. A bit more of it in the first moment */
      let left = tired.get(t); if (left != null) { if ((left -= dt) <= 0) tired.delete(t); else { tired.set(t, left); use('exhaust cel'); const b = size(t), gone = spell('exhaust').dur - left, w = Math.min(1, left / .3, gone / .08), more = Math.max(0, 1 - gone / .4), C = [x, y + 20, 4];
        D.under(() => { for (let i = 0; i < 10; i++) { const f = n * (1.25 + i % 3 * .16) + Math.floor(i / 3) * .27 + i % 3 * .11, life = Math.floor(f), k = f - life, g = dice(sd * 3.7 + i * 5.3 + life * 1.9), o = (i / 9 - .5) * 2, v = i % 3 ? 1 : 0, l = [1.15, .62, .85][i % 3] * g(.85, 1.15) * (1 + .3 * more) * Math.min(1, k * 7) * w, X = (o * 62 + g(-8, 8)) * b, m = g(-1, 1) > 0 ? 1 : -1; D.engulf(C, STAND, [[SINK[v], 'DEEP'], [SINKS[v], 'LIT']], sd + i + life, clamp((k - .35) / .6, 0, 1), { from: [0, 1], where: { x: X, y: (228 - 24 * Math.abs(o) - 88 * k) * b, sx: .78 * b * m, sy: l * b } }); }
          for (let i = 0; i < 6; i++) { const f = n * (2 + i % 3 * .3) + i * .41, life = Math.floor(f), k = f - life, g = dice(sd + i * 2.3 + life * 3.1), X = g(-78, 78) * b, l = g(60, 115) * b, Y = (190 - 190 * k) * b; D.K.air.strip(3, C, STAND, [[X, Y + l, 0, 0], [X, Y + l * .25, 3, 3], [X, Y, 0, 0]], i % 2 ? D.C.LIT : D.C.DEEP, .9 * Math.sin(Math.PI * k) * w); } }); } }
    },
    clear() { tired.clear(); },
    off: ['lasting'] };
};
