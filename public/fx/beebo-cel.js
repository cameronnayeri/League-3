'use strict';
/* Beebo in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Here, each with a shape of its own: the slab of air behind his bat (W, gold for a home run), the line of force he moves the ball with (Q again, R), the splash of the ball in his mitt,
   the star where the bat meets it, the star and the lance of the rocket and where it blows up, the air he is ripped out of (E), the furrow of his dive, the clod the ball throws up where it lands, the barbed spear out of the back of somebody the ball goes through, the cracks while the ult holds its breath, and its snap: a crown of street that slams shut on the ball and goes up */
(window.Restyle ||= {})['beebo-cel'] = D => {
  D.palette('beebo bat', { DEEP: '#6a4fd6', LIT: '#b9a2ff', CORE: '#f4f0ff' });
  const { clamp, mix, GROUND } = D, env = D.env;
  D.palette('beebo home', { DEEP: '#e8871e', LIT: '#ffd35a', CORE: '#fffbe6' });
  const homes = new Set(), cameFrom = new Map(), paid = new Set();
  const SLAP = [[[-8, 0], [-2, 7], [4, 4], [10, 5], [12, 0], [8, -5], [2, -4], [-4, -7]], [[-26, 3], [-10, 30], [2, 13], [78, 26], [30, 2], [52, -30], [4, -13], [-16, -22]], [[-14, 2], [-2, 22], [14, 9], [104, 32], [44, 1], [72, -38], [16, -9], [-6, -15]]];
  D.palette('beebo dirt', { DEEP: '#8c8069', LIT: '#c9bea2', CORE: '#f1e9d2' });
  /* points [out, to the left] turned by a and moved, for a piece that belongs to a bigger shape */
  const turned = (P, a, x = 0, y = 0) => P.map(([px, py, k]) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a), k]);
  /* a clod torn out of the street, seen from above: one big tongue that goes on the way the ball came, two middle ones, the rest are stumps. The big one ends exactly where it hits (1 is the reach) */
  const CLOD = [[[.1, 0], [.12, .1], [0, .14], [-.12, .1], [-.13, -.02], [-.08, -.13], [.03, -.14], [.12, -.08], [.13, -.03], [.12, 0]],
    [[1, .02], [.62, .2], [.7, .44], [.2, .5], [-.22, .68], [-.44, .3], [-.5, -.1], [-.2, -.46], [.24, -.52], [.5, -.24]],
    [[1, .08], [.74, .3], [.78, .56], [.26, .6], [-.3, .86], [-.52, .38], [-.6, -.14], [-.26, -.56], [.34, -.66], [.62, -.3]]];
  function clod(x, y, r, dx, dy, color, life = .55) {
    D.play({ x, y, dx, dy, far: 10 }, life, (q, t) => {
      const P = D.through(CLOD, [0, .06, .3], Math.min(t, .3)), S = (k, m = 0) => D.shape(P.map(([a, b]) => [(a * k + m) * r, b * k * r]));
      const k = clamp((t - .13) / (life - .14), 0, 1); D.engulf([q.x, q.y, 5], q.f, [[S(1), 'DEEP'], [S(.68, .05), 'LIT'], ...(t < .16 ? [[S(.3, .04), 'CORE']] : [])], q.seed, k, { from: [-1, 0] });
    }, { color, under: true });
  }
  /* the line of force between the mitt and the ball. It is a torn band, never even: a wide hand at the mitt, two thick knots, and a claw that closes round the ball.
     He throws it out (it gets there in .07 s), it snaps tight, and a bulge runs back along it as he yanks. When the ball is home it is over; if it is not, the circles eat it from the far end */
  function rope(u, life, ult = 0) { // ult: when he lets go of it, it does not end at once but is eaten
    let gone = 0, B = null; const g = D.dice(Math.random() * 99 | 0), w = [.55, 1.25, .5, .95, .4, .62].map(v => v * g(.85, 1.15));
    D.play({ x: u.x, y: u.y, dx: u.fx || 1, dy: u.fy, far: 1e4 }, life, (q, t) => {
      const m = env.pullOf && env.pullOf(u), z = window.Beebo.out(u); if (!m || !z || z.h == null) { if (!gone) gone = t; } else B = [m.p.slice(), [z.x, z.y, z.h]]; if (!B || (gone && !ult)) return !gone;
      const [A, E] = B, d = [0, 1, 2].map(i => E[i] - A[i]), l = Math.hypot(...d) || 1; if (l < 30) return; cameFrom.set(u.id, [-d[0] / l, -d[1] / l]);
      const U = d.map(v => v / l), cam = [0, -D.UP[2], D.UP[1]]; let V = [cam[1] * U[2] - cam[2] * U[1], cam[2] * U[0] - cam[0] * U[2], cam[0] * U[1] - cam[1] * U[0]]; const vl = Math.hypot(...V) || 1; V = V.map(v => v / vl);
      const out = 1 - (1 - clamp(t / .07, 0, 1)) ** 2, L = l * out, yank = clamp((t - .1) / .09, 0, 1), fat = (ult ? 13 : 10) * (1 + .5 * Math.max(0, 1 - l / 260)), n = 22, slack = (1 - clamp(t / .1, 0, 1)) * 26, Q = [];
      for (let i = 0; i <= n; i++) { const k = i / n, j = k * 5, a = Math.floor(Math.min(4.999, j)), base = mix(w[a], w[a + 1], (j - a) ** 2 * (3 - 2 * (j - a))), bulge = yank > 0 && yank < 1 ? 1.5 * Math.exp(-(((k - (1 - yank)) / .13) ** 2)) : 0, hand = .9 * Math.max(0, 1 - k / .1), claw = .8 * Math.max(0, 1 - (1 - k) / .07);
        Q.push([k * L, Math.sin(k * 7 + 1) * slack * Math.sin(k * Math.PI), fat * (base * (.55 + .45 * (yank ? 1 - .35 * k : k)) + bulge + hand + claw) * (i === n ? .25 : 1)]); }
      const S = (o, i) => D.shape([...Q.map(p => [p[0], p[1] + p[2] * o]), ...Q.map(p => [p[0], p[1] - p[2] * i]).reverse()]);
      D.engulf(A, { u: U, v: V }, [[S(1, .7), 'DEEP'], [S(.42, .62), 'LIT'], ...(yank > 0 && t < .24 ? [[S(.02, .42), 'CORE']] : [])], q.seed, gone ? clamp((t - gone) / .22, 0, 1) : 0, { from: [1, 0] }); if (gone && t - gone > .22) return false;
    }, { color: 'beebo bat' });
  }
  /* the bat meets the ball: a crooked star that is mostly one long tooth the way the ball goes, a shorter one beside it and stumps on the other sides. It stands while the bat bites and is eaten from behind.
     Two chips fly off ahead of it. e.n: how far he was wound up, a tap is a small one of the same */
  const CRACK = [[[14, 0], [6, 8], [2, 18], [-6, 8], [-16, 8], [-9, 0], [-14, -11], [-2, -7], [3, -16], [7, -6]], [[150, 6], [40, 20], [52, 74], [6, 30], [-30, 62], [-26, 10], [-64, -12], [-18, -24], [8, -66], [30, -20]], [[186, 8], [52, 16], [66, 90], [14, 26], [-34, 76], [-18, 8], [-74, -16], [-8, -20], [14, -82], [42, -16]]];
  const CHIP = [[0, 0], [10, 7], [34, 2], [12, -6]];
  function crack(e) {
    const f = clamp(e.n || 0, 0, 1), s = .55 + .6 * f, hold = .05 + .05 * f, side = Math.random() < .5 ? -1 : 1, g = D.dice(Math.random() * 99 | 0), chips = [[g(.3, .55), g(.8, 1)], [-g(.15, .4), g(.5, .7)]];
    D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: 10, z: Math.max(30, e.h || 60) + 14 }, hold + .24, (q, t) => {
      const P = D.through(CRACK, [0, .035, hold + .24], t).map(p => [p[0] * s, p[1] * s * side]), k = clamp((t - hold) / .2, 0, 1);
      D.engulf(q.C, q.w, [[D.shape(P), 'DEEP'], [D.shape(P.map(p => [p[0] * .7, p[1] * .62])), 'LIT'], ...(t < hold + .03 ? [[D.shape(P.map(p => [p[0] * .42, p[1] * .36])), 'CORE']] : [])], q.seed, k, { from: [-1, 0] });
      for (const [a, v] of chips) { const d = (60 + 620 * v * t * (1 - t * 1.4)) * s; D.engulf(q.C, q.w, [[D.shape(turned(CHIP.map(p => [p[0] * s * 1.3 * v, p[1] * s * 1.3 * v]), a * side, Math.cos(a) * d, Math.sin(a * side) * d)), 'LIT']], q.seed + a, clamp((t - hold - .04) / .18, 0, 1), { from: [-1, 0] }); }
    }, { color: 'beebo bat' });
  }
  env.beeboCrack = crack; // his basic attack has no event, see world.js
  return {
    clear() { homes.clear(); cameFrom.clear(); paid.clear(); },
    off: ['pulling', 'splinters'], // the sparks between the mitt and the ball (here it is the line of force, see rope()), and the splinters where the ball lands or goes through somebody
    show: {
      /* the bat sets off: e.dx, e.dy where to, e.n how far wound up from 0 to 1. One slab of torn air, through the places where the bat really is: heavy and blunt right behind the bat, thin where the
         swing began. It stands for a moment and then the circles eat it from its thin end. A home run (see bbhit) makes the same slab in gold, wider, with a second strip that came loose outside it */
      bbcut(e, u) {
        const f = clamp(e.n || 0, 0, 1), P = [], g = D.dice(Math.random() * 99 | 0), step = Array.from({ length: 9 }, () => g(.72, 1.12)); let last = null, swept = 0, shut = 0;
        homes.delete(u.id);
        D.play({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, far: 1e4 }, .95, (q, t) => {
          const home = homes.has(u.id), b = env.batOf && env.batOf(u), wide = (17 + 20 * f) * (home ? 1.35 : 1);
          if (b && !shut && !u.dead) {
            const x = u.x, y = u.y, a = Math.atan2(b.p[1] - y, b.p[0] - x), r = Math.hypot(b.p[0] - x, b.p[1] - y);
            if (last) { let d = Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a)); if (d < -1.6) d += D.TAU; /* it goes to his left, also when it goes further than half way round between two pictures */
              if (d > .03) { const n = Math.ceil(d / .13); for (let i = 1; i <= n; i++) { const k = i / n, A = last.a + d * k, R0 = mix(last.r, r, k), X = mix(last.x, x, k), Y = mix(last.y, y, k); P.push([X + Math.cos(A) * R0, Y + Math.sin(A) * R0, mix(last.z, b.p[2], k), Math.cos(A), Math.sin(A)]); } swept += d; }
              if (swept > (home ? 5.4 : 4.6) || (swept > 1 && d < .06) || t > .5) shut = t; }
            last = { a: last ? last.a + Math.max(0, Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a)) < -1.6 ? Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a)) + D.TAU : Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a))) : a, r, x, y, z: b.p[2] };
          }
          const n = P.length; if (n < 4) return; if (home) D.use('beebo home');
          const eaten = shut ? clamp((t - shut - .05) / (home ? .4 : .28), 0, 1) : 0; if (eaten >= 1) return false;
          const z = P.reduce((a, p) => a + p[2], 0) / n, C = [0, 0, z];
          /* from one edge to the other: out and in are shares of the width. Stepped, not combed: a plank with a few pieces broken off its outer side */
          const slab = (out, inn, from, to) => { const A = Math.floor(n * from), B = Math.max(A + 3, Math.ceil(n * to)), L = P.slice(A, B), w = i => { const k = (A + i) / (n - 1); return wide * (.08 + .92 * k ** 1.25) * Math.min(1, (L.length - 1 - i) / 2 + .55); };
            return D.shape([...L.map((p, i) => { const W = w(i) * out * (out > .5 ? step[Math.floor((A + i) / n * 9) % 9] : 1); return [p[0] + p[3] * W, p[1] + p[4] * W]; }), ...L.map((p, i) => { const W = w(i) * inn; return [p[0] - p[3] * W, p[1] - p[4] * W]; }).reverse()]); };
          const tail = [P[0][0] - P[n >> 1][0], P[0][1] - P[n >> 1][1]], layers = [[slab(1.15, .75, 0, 1), 'DEEP'], [slab(.55, .7, .22, 1), 'LIT']]; if (t < .3 || home) layers.push([slab(.02, .55, .6, 1), 'CORE']);
          D.engulf(C, GROUND, layers, q.seed, eaten, { from: tail });
          if (home && n > 14) { const L = P.slice(n * .3 | 0, n * .82 | 0); D.engulf(C, GROUND, [[D.shape([...L.map((p, i) => [p[0] + p[3] * (wide * 1.15 + 14), p[1] + p[4] * (wide * 1.15 + 14)]), ...L.map((p, i) => { const W = wide * 1.15 + 14 - 9 * Math.sin(i / (L.length - 1) * Math.PI) ** .6; return [p[0] + p[3] * W, p[1] + p[4] * W]; }).reverse()]), 'LIT']], q.seed + 3, clamp(eaten * 1.5, 0, 1), { from: tail }); }
          if (t < .32 && f > .2) D.slivers(q, [P[n - 1][0], P[n - 1][1], z], q.b, t, 3 + Math.round(4 * f), .7, 520 + 300 * f);
        }, { color: 'beebo bat' });
      },
      bbbonk(e) { crack({ ...e, h: 62, n: .2 + .8 * (e.n || 0) }); return false; }, // the bat on somebody
      bbhit(e, u) { if (e.how === 'home' || e.how === 'homer') homes.add(u.id); else crack(e); return false; }, // a home run has its own star, see bbrocket
      /* he calls the ball back, or rips it down in his ult: he throws a line of force out to it, and yanks */
      bbcall(e, u) {
        rope(u, .7, e.how === 'back' ? 0 : 1); return false;
      },
      /* E: the same line of force, but he is the one it pulls. A torn slab of air stays standing where he was ripped off his feet, its tongue after him */
      bbgo(e, u) {
        rope(u, (e.t || .3) + .25, 1);
        const A = [[-14, 0], [-4, 16], [14, 10], [26, 0], [12, -10], [-6, -14]], B = [[-44, 6], [-22, 40], [16, 24], [40, 34], [150, 4], [58, -16], [30, -38], [-8, -20], [-36, -30]], C = [[-24, 4], [-6, 46], [34, 26], [60, 38], [205, 6], [80, -12], [46, -40], [14, -18], [-14, -32]];
        D.play({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, far: 10, z: 46 }, .42, (q, t) => { const P = D.through([A, B, C], [0, .05, .42], t); D.engulf(q.C, q.w, [[D.shape(P), 'DEEP'], [D.shape(P.map(p => [p[0] * .66 + 4, p[1] * .55])), 'LIT']], q.seed, clamp((t - .1) / .3, 0, 1), { from: [-1, 0] }); }, { color: 'beebo bat' });
        return false;
      },
      /* a hot ball meets the bat. While everything stands still a crooked gold star of force sits on the ball, one point much longer than the rest, the way it is about to go. Then it is gone and the lance is
         there: a torn plank of air from him to the front of the ball, heavy at the ball, with two steps broken out of it. It is eaten from his side */
      bbrocket(e) {
        const hang = e.t || .1, go = e.n || 1500, v = Moba.CHAMPS.beebo.kit.kSpeed, wide = Moba.CHAMPS.beebo.kit.cWide * 1.5, g = D.dice(Math.random() * 99 | 0), n = 14, up = Array.from({ length: n + 1 }, () => g(.6, 1.2)), low = Array.from({ length: n + 1 }, () => g(.55, 1.15)), a = Math.atan2(e.dy, e.dx);
        const S0 = [[20, 0], [8, 9], [6, 26], [-4, 10], [-20, 12], [-12, 0], [-18, -16], [-2, -9], [4, -20], [9, -8]], S1 = [[210, 0], [44, 24], [40, 104], [-8, 34], [-74, 58], [-36, 4], [-60, -40], [-6, -30], [22, -82], [42, -20]], S2 = [[270, 0], [50, 16], [52, 122], [2, 24], [-92, 70], [-26, 4], [-74, -48], [2, -22], [30, -96], [48, -14]];
        D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: 10, z: 60 }, hang + .22, (q, t) => { const P = D.through([S0, S1, S2], [0, .035, hang + .22], t); D.engulf(q.C, q.w, [[D.shape(P), 'DEEP'], [D.shape(P.map(p => [p[0] * .7, p[1] * .62])), 'LIT'], ...(t < hang + .03 ? [[D.shape(P.map(p => [p[0] * .42, p[1] * .36])), 'CORE']] : [])], q.seed, clamp((t - hang) / .2, 0, 1), { from: [-1, 0] }); }, { color: 'beebo home' });
        const run = go / v, long = 620;
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 1e4 }, hang + run + .3, (q, t) => {
          const s = t - hang; if (s <= .01) return; const head = Math.min(go, s * v), tail = Math.max(0, head - Math.min(long, head)), done = clamp((s - run) / .28, 0, 1), L = head - tail; if (L < 30) return;
          const at = i => [tail + L * i / n, .15 + .85 * (i / n) ** .8], S = (k, m) => D.shape(turned([...up.map((w, i) => { const [x, f] = at(i); return [x + (i === n ? 34 : 0), (i === n ? 4 : wide * f * (i % 5 === 3 ? .45 : 1) * w) * k]; }), ...low.map((w, i) => { const [x, f] = at(i); return [x, -(i === n ? 8 : wide * .85 * f * (i % 6 === 2 ? .4 : 1) * w) * k]; }).reverse()].map(p => [p[0] * m + head * (1 - m), p[1]]), a));
          D.engulf([e.x, e.y, 52], GROUND, [[S(1, 1), 'DEEP'], [S(.6, .8), 'LIT'], [S(.24, .5), 'CORE']], q.seed, done, { from: [-e.dx, -e.dy] });
        }, { color: 'beebo home' });
        return false;
      },
      /* it blows up where it ends. On the street a torn blot whose longest teeth end exactly where it hits, and over it one heavy crooked tower with a middle one and a stump beside it, leaning the way the ball came */
      bbboom(e) {
        const R = e.r || 220, l = Math.hypot(e.dx, e.dy) || 1, g = D.dice(Math.random() * 99 | 0), N = 22, tooth = Array.from({ length: N }, (_, i) => (i % 5 === 0 ? 1 : i % 2 ? g(.5, .62) : g(.7, .9))), side = e.dx < 0 ? -1 : 1, turn = g(0, 6);
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, .7, (q, t) => { const f = 1 - (1 - clamp(t / .06, 0, 1)) ** 2, S = k => D.shape(tooth.map((w, i) => { const a = i / N * 6.2832 + turn; return [Math.cos(a) * R * w * f * k, Math.sin(a) * R * w * f * k]; })); D.engulf([e.x, e.y, 5], GROUND, [[S(1), 'DEEP'], [S(.72), 'LIT'], ...(t < .14 ? [[S(.42), 'CORE']] : [])], q.seed, clamp((t - .16) / .5, 0, 1), { from: true }); }, { color: 'beebo home', under: true });
        const A = [[-24, 0], [-22, 26], [-6, 44], [8, 60], [18, 34], [30, 30], [34, 0]], B = [[-66, 0], [-38, 96], [-52, 150], [30, 330], [34, 206], [64, 220], [46, 84], [78, 0]], C = [[-44, 0], [-22, 124], [-32, 196], [52, 385], [42, 262], [78, 270], [44, 116], [50, 0]];
        for (const [x, k, w] of [[0, 1, 0], [-104, .56, .03], [92, .32, .05]]) D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, .62 + w, (q, t) => { if (t < w) return; const s = t - w, P = D.through([A, B, C], [0, .055, .5], s).map(p => [(p[0] * k + x) * side, p[1] * k]), P2 = P.map(p => [(p[0] - x * side) * .56 + x * side + 4 * side, p[1] * .8]); D.engulf([e.x, e.y, 6], D.STAND, [[D.shape(P), 'DEEP'], [D.shape(P2), 'LIT'], ...(s < .11 && k === 1 ? [[D.shape(P.map(p => [p[0] * .3, p[1] * .56])), 'CORE']] : [])], q.seed + x, clamp((s - .13) / .42, 0, 1), { from: [0, -1] }); }, { color: 'beebo home' });
        return false;
      },
      bbrip(e, u) { rope(u, (e.t || .6) + .25, 1); return false; },
      /* the ult holds its breath: five cracks run from the ball out into the street, one long, two middle, two short, each with a crooked knee. They are torn open wider the longer it holds, and end with the snap */
      bbslam(e) {
        const R = e.r || 360, hold = e.t || .45, F = [[.4, .8, 1.5], [1.5, .34, .8], [2.5, .56, 1.1], [3.9, .62, .9], [5.2, .28, .7]], turn = Math.random() * 6.28;
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, hold + .12, (q, t) => {
          const g = D.dice(q.seed), out = 1 - (1 - clamp(t / .1, 0, 1)) ** 2, open = .45 + .55 * clamp(t / hold, 0, 1) ** 2, k = clamp((t - hold) / .12, 0, 1);
          for (const [a, l, w] of F) { const L = R * l * out, W = 11 * w * open, b = g(-26, 26), c = g(-18, 18); D.engulf([e.x, e.y, 5], GROUND, [[D.shape(turned([[16, W * .9], [L * .3, W + b * .5], [L * .42, W * 1.5 + b], [L * .7, W * .5 + c], [L, c * 1.6], [L * .68, -W * .4 + c], [L * .4, -W * .7 + b], [L * .26, -W + b * .4], [16, -W * .8]], a + turn)), 'DEEP'], [D.shape(turned([[20, W * .3], [L * .32, W * .2 + b * .6], [L * .42, W * .6 + b], [L * .62, c], [L * .4, -W * .1 + b], [20, -W * .4]], a + turn)), 'LIT']], q.seed + a, k, { from: true }); }
        }, { color: 'beebo bat', under: true }); return false;
      },
      /* the snap. One violent breath: a wave bursts out to exactly the ring in two pictures, lifts nine uneven slabs of street up along it, and all of it slams shut on the ball together with the people.
         Where it meets it goes up: one heavy crooked spout with a small one torn off beside it, under those who are flying over */
      bbpull(e) {
        const R = e.r || 360, yank = Math.max(.16, (e.t || .4) * .42), OUT = .045, turn = Math.random() * 6.28, C = [e.x, e.y, 6];
        const rim = D.dice(Math.random() * 99 | 0), N = 30, bite = Array.from({ length: N }, () => rim(.93, 1)), gap = Array.from({ length: N }, () => rim(.8, 1.15)), DRAG = [[2, .95], [3, .6], [11, .5], [17, .8], [18, .35], [24, .28]]; // [which corner of the edge, how much of it stays hanging out there]
        /* how far out the front is: out in a blink, then in, faster and faster */
        const front = t => (t < OUT ? mix(.35, 1, t / OUT) : mix(1, .1, clamp((t - OUT) / yank, 0, 1) ** 1.7));
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, OUT + yank + .2, (q, t) => {
          const f = front(t), k = clamp((t - OUT - yank * .8) / .2, 0, 1), P = [], H = [], L = [], hang = front(Math.max(0, t - .055));
          /* on the street: a torn wave, open in the middle, heavy on one side and thin on the other. Its outer edge is the front. A few corners of it hang back and are dragged in after it, all on one turn */
          for (let i = 0; i < N; i++) { const a = i / N * 6.2832 + turn, d = DRAG.find(v => v[0] === i), r = R * bite[i] * (t < OUT || !d ? f : mix(f, Math.max(f, hang), d[1])), s = d ? .22 * (1 - f) : 0, w = (.2 + .13 * Math.cos(a - turn - 1)) * gap[i] * (.6 + .9 * (1 - f)), h = R * Math.max(.02, f * (1 - w)), l = R * f * (1 - w * .45);
            P.push([r * Math.cos(a - s), r * Math.sin(a - s)]); H.push([h * Math.cos(a), h * Math.sin(a)]); L.push([l * Math.cos(a), l * Math.sin(a)]); }
          const h = H.slice().reverse(); D.engulf(C, GROUND, [[D.shape(P, [h]), 'DEEP'], [D.shape(L, [h]), 'LIT']], q.seed, k, { from: true });
        }, { color: 'beebo bat', under: true });
        /* [where on the ring, width, height]: one giant, three middle ones, five stumps */
        const SLAB = [[.35, 96, 215], [1.05, 34, 70], [1.6, 58, 140], [2.35, 26, 52], [3.05, 70, 160], [3.6, 24, 78], [4.15, 36, 60], [4.8, 60, 125], [5.65, 30, 84]];
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, OUT + yank + .08, (q, t) => {
          if (t < OUT * .5) return; const f = front(t), up = clamp((t - OUT * .5) / .035, 0, 1), k = clamp((t - OUT - yank * .7) / (yank * .3 + .08), 0, 1), run = clamp((t - OUT) / yank, 0, 1);
          for (const [a0, w, h] of SLAB.slice().sort((p, r) => Math.sin(r[0] + turn) - Math.sin(p[0] + turn))) {
            const a = a0 + turn, x = Math.cos(a) * R * f, y = Math.sin(a) * R * f, lean = -Math.cos(a) * (.25 + .9 * run) * h, H = h * up * (1 + .25 * run), W = w * (1 - .35 * run);
            const S = [[-W * .55, 0], [-W * .42 + lean * .2, H * .34], [-W * .6 + lean * .36, H * .4], [-W * .2 + lean * .8, H * .84], [lean, H], [W * .16 + lean * .74, H * .7], [W * .46 + lean * .5, H * .52], [W * .34 + lean * .2, H * .24], [W * .6, 0]];
            D.engulf([e.x + x, e.y + y, 4], D.STAND, [[D.shape(S), 'DEEP'], [D.shape(S.map(([px, py]) => [px * .5 + lean * .14 + W * .08, py * .72])), 'LIT']], q.seed + a0, k, { from: [0, -1] });
          }
        }, { color: 'beebo bat' });
        /* the spout. a, b, c: a stump, full height, torn thin */
        const A = [[-30, 0], [-26, 20], [-12, 30], [0, 44], [14, 30], [24, 34], [28, 14], [34, 0]], B = [[-58, 0], [-30, 86], [-44, 128], [-6, 286], [18, 176], [40, 196], [30, 70], [66, 0]], X = [[-40, 0], [-16, 110], [-26, 170], [10, 336], [22, 230], [50, 250], [26, 96], [44, 0]];
        const at = OUT + yank * .82, small = [[[58, 0], [62, 10], [70, 16], [76, 8], [80, 0]], [[52, 10], [70, 74], [98, 122], [90, 58], [84, 6]], [[70, 60], [86, 116], [116, 158], [104, 104], [92, 58]]];
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, at + .5, (q, t) => {
          if (t < at) return; const s = t - at, k = clamp((s - .12) / .36, 0, 1), P = D.through([A, B, X], [0, .055, .45], s), Q = D.through(small, [0, .06, .45], s), side = turn > 3.14 ? 1 : -1, m = L => L.map(([x, y]) => [x * side, y]);
          D.engulf([e.x, e.y, 6], D.STAND, [[D.shape(m(P)), 'DEEP'], [D.shape(m(P.map(([x, y]) => [x * .56 + 3, y * .8]))), 'LIT'], ...(s < .1 ? [[D.shape(m(P.map(([x, y]) => [x * .3 + 2, y * .56]))), 'CORE']] : [])], q.seed, k, { from: [0, -1] });
          D.engulf([e.x, e.y, 6], D.STAND, [[D.shape(m(Q)), 'LIT']], q.seed + 5, clamp(k * 1.3, 0, 1), { from: [0, -1] });
        }, { color: 'beebo bat' });
        return false;
      },
      /* where it comes down. A fly ball tears up everything it hits, a throw only a little */
      bbland(e, u) { if (!e.r) return false; const d = Math.hypot(e.x - u.x, e.y - u.y) || 1; clod(e.x, e.y, e.r, (e.x - u.x) / d || 1, (e.y - u.y) / d, 'beebo dirt', e.how === 'fly' ? .7 : .5); return false; },
      /* the ball goes through somebody: a thin spear out of their back the way it flies on, with one barb where it went through */
      bbthru(e) {
        const n = e.n || .5, hot = e.how === 'back' || e.how === 'rocket' || n > 1, s = 26 + 20 * n;
        const A = [[-.6, .1], [0, .2], [.2, .5], [.5, .2], [1.1, 0], [.5, -.18], [.1, -.3], [-.5, -.16], [-.3, 0], [-.5, .05]], B = [[-1, .3], [.2, .24], [.36, .95], [.86, .28], [3.3, .06], [1.3, -.22], [.8, -.5], [.3, -.24], [-1.2, -.26], [-.5, .02]], C = [[-.3, .2], [.7, .22], [.7, .9], [1.3, .26], [3.9, .04], [1.8, -.2], [1.2, -.46], [.8, -.22], [-.4, -.2], [.1, .02]];
        D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: 10, z: 70 }, .34, (q, t) => { const P = D.through([A, B, C], [0, .04, .34], t).map(p => [p[0] * s, p[1] * s]); D.engulf(q.C, q.w, [[D.shape(P), 'DEEP'], [D.shape(P.map(p => [p[0] * .7 + s * .06, p[1] * .56])), 'LIT'], ...(t < .12 ? [[D.shape(P.map(p => [p[0] * .4, p[1] * .34])), 'CORE']] : [])], q.seed, clamp((t - .1) / .22, 0, 1), { from: [-1, 0] }); }, { color: hot ? 'beebo home' : 'beebo bat' });
        return false;
      },
      /* Two hits. The first one leaves a broken gold ring on the street under them that stays with them, with a gap that runs round. It is gone when the time is up, or at once when the second hit lands */
      bbmark(e) {
        const who = e.t && e.t.x != null ? e.t : null, id = who ? who.id : null, life = e.left || 4; if (!who) return false; paid.delete(id);
        D.play({ x: who.x, y: who.y, dx: 1, dy: 0, far: 1e4 }, life, (q, t) => {
          if (paid.has(id) || who.dead) return false; const r = 58 + 14 * (1 - clamp(t / .12, 0, 1)), turn = t * 2.2, N = 26, arc = (r0, r1, from, to) => { const P = []; for (let i = 0; i <= N; i++) { const a = turn + mix(from, to, i / N); P.push([r1 * Math.cos(a), r1 * Math.sin(a)]); } for (let i = N; i >= 0; i--) { const a = turn + mix(from, to, i / N); P.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return D.shape(P); };
          const thin = t > life - .5 ? (life - t) / .5 : 1; D.engulf([who.x, who.y, 5], GROUND, [[arc(r - 9 * thin, r, .25, 2.9), 'LIT'], [arc(r - 9 * thin, r, 3.4, 6.05), 'DEEP']], q.seed, 0, {});
        }, { color: 'beebo home', under: true });
        return false;
      },
      /* the second hit: the ring snaps shut into a gold star on them, two long points the way he looks and short teeth all round */
      bbtwo(e, u) {
        const who = e.t && e.t.x != null ? e.t : null; if (who) paid.add(who.id); const d = Math.hypot(e.x - u.x, e.y - u.y) || 1;
        D.play({ x: e.x, y: e.y, dx: (e.x - u.x) / d, dy: (e.y - u.y) / d, far: 10, z: 80 }, .4, (q, t) => { const P = D.through([SLAP[0], SLAP[1], SLAP[2]], [0, .045, .3], Math.min(t, .3)).map(a => [a[0] * 1.7, a[1] * 1.7, a[2]]); D.engulf(q.C, q.b, [[D.shape(P), 'DEEP'], [D.shape(P.map(a => [a[0] * .62 + 3, a[1] * .58, a[2]])), 'LIT'], [D.shape(P.map(a => [a[0] * .3 + 2, a[1] * .3, a[2]])), 'CORE']], q.seed, clamp((t - .12) / .26, 0, 1), { from: [-1, 0] }); }, { color: 'beebo home' });
        return false;
      },
      /* he dives: a furrow in the street behind his belly, ragged, deep where he came down and thin where he took off. It opens with him and is eaten from the far end */
      bbdive(e, u) {
        const L = (e.n || 200) + 62, x0 = u.x, y0 = u.y, g = D.dice(Math.random() * 99 | 0), n = 11, w = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [8 + 26 * k ** 1.6 * g(.7, 1.2), 7 + 21 * k ** 1.4 * g(.6, 1.25)]; });
        D.play({ x: x0, y: y0, dx: e.dx, dy: e.dy, far: 10 }, 1.15, (q, t) => {
          const now = Math.min(L, Math.max(0, (u.x - x0) * e.dx + (u.y - y0) * e.dy) + 52 * clamp((t - .1) / .2, 0, 1)), a = L * .34; if (now < a + 12) return;
          const at = i => a + (now - a) * i / n, S = (k, from) => D.shape([...w.map((v, i) => [at(Math.max(i, from)), v[0] * k * (i === n ? .5 : 1)]), ...w.map((v, i) => [at(Math.max(i, from)), -v[1] * k * (i === n ? .4 : 1)]).reverse()]);
          D.engulf([x0, y0, 4], q.f, [[S(1, 0), 'DEEP'], [S(.5, 3), 'LIT']], q.seed, clamp((t - .42) / .7, 0, 1), { from: [-1, 0] });
        }, { color: 'beebo dirt', under: true });
        return false;
      },
      /* it smacks into the mitt: a lopsided splash. Two long points go on the way the ball was going, the rest are small teeth */
      bbcatch(e, u) {
        if (e.how === 'pick') return false;
        const dive = e.how === 'dive' || e.how === 'leap' || (e.how === 'ride' && e.t > 0), low = dive && e.how !== 'leap', big = dive ? 1.5 : 1, m = env.ballOf && (env.ballOf(u) || env.pullOf(u)), from = cameFrom.get(u.id) || (dive ? [u.fx, u.fy] : [-u.fx, -u.fy]), p = m && !low ? m.p : low ? [u.x + u.fx * 70, u.y + u.fy * 70, 40] : [u.x + u.fx * 40, u.y + u.fy * 40, 80]; cameFrom.delete(u.id);
        D.play({ x: p[0], y: p[1], dx: from[0], dy: from[1], far: 10, z: p[2] }, dive ? .42 : .3, (q, t) => { const P = D.through([SLAP[0], SLAP[1], SLAP[2]], [0, .045, .3], Math.min(t, .3)).map(a => [a[0] * big, a[1] * big, a[2]]), S = D.shape(P); D.engulf(q.C, q.b, [[S, 'DEEP'], [D.shape(P.map(a => [a[0] * .62 + 3, a[1] * .58, a[2]])), dive ? 'LIT' : 'CORE'], ...(dive ? [[D.shape(P.map(a => [a[0] * .3 + 2, a[1] * .3, a[2]])), 'CORE']] : [])], q.seed, clamp((t - .09 * big) / (dive ? .28 : .2), 0, 1), { from: [-1, 0] }); }, { color: dive ? 'beebo home' : 'beebo bat' });
        return false;
      }
    }
  };
};
