'use strict';
/* Beebo in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Here, each with a shape of its own: the slab of air behind his bat (W, gold for a home run), the line of force he moves the ball with (Q again, R), the splash of the ball in his mitt,
   the furrow of his dive (E), the clod the ball throws up where it lands, the barbed spear out of the back of somebody the ball goes through, and the streaks of the ult that drive into the ball */
(window.Restyle ||= {})['beebo-cel'] = D => {
  D.palette('beebo bat', { DEEP: '#6a4fd6', LIT: '#b9a2ff', CORE: '#f4f0ff' });
  const { clamp, mix, GROUND } = D, env = D.env;
  D.palette('beebo home', { DEEP: '#e8871e', LIT: '#ffd35a', CORE: '#fffbe6' });
  const homes = new Set(), cameFrom = new Map();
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
  return {
    clear() { homes.clear(); cameFrom.clear(); },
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
      bbhit(e, u) { if (e.how === 'home') homes.add(u.id); return false; }, // the hit itself stays as it is
      /* he calls the ball back, or rips it down in his ult: he throws a line of force out to it, and yanks */
      bbcall(e, u) {
        rope(u, .7, e.how === 'back' ? 0 : 1); if (e.how !== 'fly') return false;
        /* a fly ball leaves: a leaning tower of street and air, torn off at the foot, one side stepped. Full height in three pictures, eaten from the foot */
        const A = [[-9, 0], [-7, 18], [-3, 34], [0, 48], [4, 30], [6, 22], [9, 12], [10, 0]], B = [[-26, 0], [-13, 70], [-17, 128], [8, 262], [10, 150], [23, 104], [15, 48], [30, 0]], C = [[-30, 0], [-9, 96], [-12, 176], [22, 300], [16, 190], [30, 140], [14, 70], [26, 0]];
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, .62, (q, t) => { if (t < .1) return; const P = D.through([A, B, C], [.1, .155, .5], t), k = clamp((t - .24) / .36, 0, 1), inner = P.map(([x, y]) => [x * .45 + 3 + y * .012, y * .84 + 4]); D.engulf([e.x, e.y, 6], D.STAND, [[D.shape(P), 'DEEP'], [D.shape(inner), 'LIT']], q.seed, k, { from: [0, -1] }); }, { color: 'beebo home' });
        return false;
      },
      bbrip(e, u) { rope(u, .7, 1); return false; },
      /* the ball is down for the ult */
      bbslam(e) { clod(e.x, e.y, 105, .8, -.6, 'beebo bat'); return false; },
      /* the ult closes: five uneven streaks drive into the ball, one heavy, two middle, two small, all on the same turn. Their tails begin exactly at the ring, because that is how far it takes people */
      bbpull(e) {
        const R = e.r || 320, F = [[.3, 1.6, 1.02], [1.75, .8, .78], [2.6, 1.15, 1.06], [3.6, .55, .6], [4.7, .95, .92]], turn = Math.random() * 6.28;
        D.play({ x: e.x, y: e.y, dx: 1, dy: 0, far: 10 }, .72, (q, t) => {
          const go = 1 - (1 - clamp(t / .13, 0, 1)) ** 2, k = clamp((t - .24) / .46, 0, 1), g = D.dice(q.seed);
          for (const [a, w, long] of F) {
            /* a point r from the ball, swept round it the further out it is: all of them come in on the same turn. side: how far off its middle line */
            const tip = mix(R * .97, R * (.1 + .16 * (1 - long)), go), W = R * .17 * w * g(.92, 1.08) * go, at = (k, side) => { const r = mix(tip, R, k), t = a + turn + .62 * k * k * go; return [r * Math.cos(t) - side * Math.sin(t), r * Math.sin(t) + side * Math.cos(t)]; };
            /* heavy and barbed where it drives into the ball, a thin tail that begins at the ring */
            const P = [at(1, 0), at(.66, W * .34), at(.42, W * .62), at(.3, W * 1.25), at(.16, W * .8), at(0, W * .1), at(.1, -W * .55), at(.26, -W * .72), at(.5, -W * .4), at(.74, -W * .14)];
            const I = [at(.72, W * .06), at(.42, W * .3), at(.18, W * .46), at(.05, W * .06), at(.14, -W * .3), at(.36, -W * .32)];
            D.engulf([e.x, e.y, 6], GROUND, [[D.shape(P), 'DEEP'], [D.shape(I), 'LIT']], q.seed + a, k, { from: [Math.cos(a + turn + .5), Math.sin(a + turn + .5)] });
          }
        }, { color: 'beebo bat', under: true });
        D.play({ x: e.x, y: e.y, dx: 0, dy: 1, far: 10 }, .5, (q, t) => { if (t < .12) return; const P = D.through([SLAP[0], SLAP[1], SLAP[2]], [.12, .17, .5], t).map(p => [p[0] * 1.5, p[1] * 1.5]); D.engulf([e.x, e.y, 60], D.STAND, [[D.shape(turned(P, 1.2)), 'DEEP'], [D.shape(turned(P.map(p => [p[0] * .6 + 4, p[1] * .56]), 1.2)), 'CORE']], q.seed, clamp((t - .22) / .26, 0, 1), { from: [-1, 0] }); }, { color: 'beebo bat' });
        return false;
      },
      /* where it comes down. A fly ball tears up everything it hits, a throw only a little */
      bbland(e, u) { if (!e.r) return false; const d = Math.hypot(e.x - u.x, e.y - u.y) || 1; clod(e.x, e.y, e.r, (e.x - u.x) / d || 1, (e.y - u.y) / d, 'beebo dirt', e.how === 'fly' ? .7 : .5); return false; },
      /* the ball goes through somebody: a thin spear out of their back the way it flies on, with one barb where it went through */
      bbthru(e) {
        const n = e.n || .5, hot = e.how === 'back' || e.how === 'line' || n > 1, s = 26 + 20 * n;
        const A = [[-.6, .1], [0, .2], [.2, .5], [.5, .2], [1.1, 0], [.5, -.18], [.1, -.3], [-.5, -.16], [-.3, 0], [-.5, .05]], B = [[-1, .3], [.2, .24], [.36, .95], [.86, .28], [3.3, .06], [1.3, -.22], [.8, -.5], [.3, -.24], [-1.2, -.26], [-.5, .02]], C = [[-.3, .2], [.7, .22], [.7, .9], [1.3, .26], [3.9, .04], [1.8, -.2], [1.2, -.46], [.8, -.22], [-.4, -.2], [.1, .02]];
        D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: 10, z: 70 }, .34, (q, t) => { const P = D.through([A, B, C], [0, .04, .34], t).map(p => [p[0] * s, p[1] * s]); D.engulf(q.C, q.w, [[D.shape(P), 'DEEP'], [D.shape(P.map(p => [p[0] * .7 + s * .06, p[1] * .56])), 'LIT'], ...(t < .12 ? [[D.shape(P.map(p => [p[0] * .4, p[1] * .34])), 'CORE']] : [])], q.seed, clamp((t - .1) / .22, 0, 1), { from: [-1, 0] }); }, { color: hot ? 'beebo home' : 'beebo bat' });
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
        const dive = e.how === 'dive', big = dive ? 1.5 : 1, m = env.ballOf && (env.ballOf(u) || env.pullOf(u)), from = cameFrom.get(u.id) || (dive ? [u.fx, u.fy] : [-u.fx, -u.fy]), p = m && !dive ? m.p : dive ? [u.x + u.fx * 70, u.y + u.fy * 70, 40] : [u.x + u.fx * 40, u.y + u.fy * 40, 80]; cameFrom.delete(u.id);
        D.play({ x: p[0], y: p[1], dx: from[0], dy: from[1], far: 10, z: p[2] }, dive ? .42 : .3, (q, t) => { const P = D.through([SLAP[0], SLAP[1], SLAP[2]], [0, .045, .3], Math.min(t, .3)).map(a => [a[0] * big, a[1] * big, a[2]]), S = D.shape(P); D.engulf(q.C, q.b, [[S, 'DEEP'], [D.shape(P.map(a => [a[0] * .62 + 3, a[1] * .58, a[2]])), dive ? 'LIT' : 'CORE'], ...(dive ? [[D.shape(P.map(a => [a[0] * .3 + 2, a[1] * .3, a[2]])), 'CORE']] : [])], q.seed, clamp((t - .09 * big) / (dive ? .28 : .2), 0, 1), { from: [-1, 0] }); }, { color: dive ? 'beebo home' : 'beebo bat' });
        return false;
      }
    }
  };
};
