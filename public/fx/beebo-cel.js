'use strict';
/* Beebo in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Here: the slab of air behind his bat (W, gold for a home run), the line of force he pulls the ball with (Q again, R), the ball smacking into his mitt, and the mark of his passive */
(window.Restyle ||= {})['beebo-cel'] = D => {
  D.palette('beebo bat', { DEEP: '#6a4fd6', LIT: '#b9a2ff', CORE: '#f4f0ff' });
  const { clamp, mix, GROUND } = D, env = D.env;
  D.palette('beebo home', { DEEP: '#e8871e', LIT: '#ffd35a', CORE: '#fffbe6' });
  const homes = new Set(), cameFrom = new Map();
  const SLAP = [[[-8, 0], [-2, 7], [4, 4], [10, 5], [12, 0], [8, -5], [2, -4], [-4, -7]], [[-26, 3], [-10, 30], [2, 13], [78, 26], [30, 2], [52, -30], [4, -13], [-16, -22]], [[-14, 2], [-2, 22], [14, 9], [104, 32], [44, 1], [72, -38], [16, -9], [-6, -15]]];
  /* the line of force between the mitt and the ball. It is a torn band, never even: a wide hand at the mitt, two thick knots, and a claw that closes round the ball.
     He throws it out (it gets there in .07 s), it snaps tight, and a bulge runs back along it as he yanks. When the ball is home it is over; if it is not, the circles eat it from the far end */
  function rope(u, life, ult = 0) {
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
  const tags = new Map(); // who is rung, and until when on the game's clock
  return {
    clear() { tags.clear(); homes.clear(); cameFrom.clear(); },
    off: ['pulling'], // the sparks between the mitt and the ball: here it is the line of force, see rope()
    /* Rung (his passive): a thin broken ring of gold light at their feet, with one fat piece that runs round it, until the bat uses it up or it runs out */
    on(t, x, y) {
      const until = tags.get(t.id); if (!until) return; const T = env.NOW, left = until - T; if (left <= 0 || t.dead) { tags.delete(t.id); return; }
      const A = (t.r || 40) + 20, C = [x, y, 5], fade = clamp(left / .4, 0, 1), piece = (a0, a1, w, c) => D.K.low.strip(3, C, GROUND, Array.from({ length: 13 }, (_, i) => { const a = a0 + (a1 - a0) * i / 12; return [Math.cos(a) * A, Math.sin(a) * A, w, w]; }), c, fade);
      const spin = T * 2.4; piece(spin, spin + 1.5, 4.5, '#ffd35a'); piece(spin + 2.3, spin + 3.2, 2.2, '#ffe9a6'); piece(spin + 4.1, spin + 4.5, 1.6, '#ffd35a'); piece(spin + 5.2, spin + 5.9, 2.8, '#fff6dc');
    },
    show: {
      bbtag(e) { if (e.t) tags.set(e.t.id, env.NOW + (e.d || 4)); },
      bbrung(e) { if (e.t) tags.delete(e.t.id); },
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
      bbcall(e, u) { rope(u, .7); return false; },
      bbslam(e, u) { rope(u, .7, 1); return false; },
      /* it smacks into the mitt: a lopsided splash. Two long points go on the way the ball was going, the rest are small teeth */
      bbcatch(e, u) {
        const m = env.ballOf && (env.ballOf(u) || env.pullOf(u)), from = cameFrom.get(u.id) || [-u.fx, -u.fy], p = m ? m.p : [u.x + u.fx * 40, u.y + u.fy * 40, 80]; cameFrom.delete(u.id);
        D.play({ x: p[0], y: p[1], dx: from[0], dy: from[1], far: 10, z: p[2] }, .3, (q, t) => { const S = D.shape(D.through([SLAP[0], SLAP[1], SLAP[2]], [0, .045, .3], t)); D.engulf(q.C, q.b, [[S, 'DEEP'], [D.shape(D.through([SLAP[0], SLAP[1], SLAP[2]], [0, .045, .3], t).map(a => [a[0] * .62 + 3, a[1] * .58, a[2]])), 'CORE']], q.seed, clamp((t - .09) / .2, 0, 1), { from: [-1, 0] }); }, { color: 'beebo bat' });
        return false;
      }
    }
  };
};
