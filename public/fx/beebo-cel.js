'use strict';
/* Beebo in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   So far only the trail of his bat (W). It is drawn through the places where the end of his bat really was in the last pictures, so it follows the bat whatever
   move he makes and whichever way he slides: fat and pale at the bat, torn thin behind, in the violet light of his bat. A swing that was wound up longer leaves a wider and longer one.
   Small splinters of light fly off the way he swings */
(window.Restyle ||= {})['beebo-cel'] = D => {
  D.palette('beebo bat', { DEEP: '#6a4fd6', LIT: '#b9a2ff', CORE: '#f4f0ff' });
  const { clamp, GROUND } = D, env = D.env;
  return {
    show: {
      /* the bat sets off: e.dx, e.dy where to, e.n how far wound up from 0 to 1 */
      bbcut(e, u) {
        const f = clamp(e.n || 0, 0, 1), keep = .16 + .1 * f, P = [], g = D.dice(Math.random() * 99 | 0), teeth = Array.from({ length: 40 }, () => g(.55, 1.2));
        D.play({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, far: 1e4 }, .5 + keep, (q, t) => {
          const b = env.batOf && env.batOf(u), T = env.NOW; if (b && t < .42 && !u.dead) { const l = P[P.length - 1]; if (!l || Math.hypot(l[0] - b.p[0], l[1] - b.p[1]) > 4) P.push([b.p[0], b.p[1], b.p[2], T, P.length]); }
          while (P.length && T - P[0][3] > keep) P.shift(); if (P.length < 3) return;
          const z = P.reduce((a, p) => a + p[2], 0) / P.length, C = [0, 0, z], n = P.length, wide = 15 + 19 * f;
          /* how wide it is at each place: nothing at the old end, most just behind the bat, with torn steps (the same step stays at the same place as it ages) */
          const at = k => P.map((p, i) => { const age = (T - p[3]) / keep, w = wide * k * Math.max(0, 1 - age) ** .7 * (i > n - 3 ? .75 : teeth[p[4] % 40]); return [p[0], p[1], w * 1.35, w * .65]; });
          const c = D.C; D.K.top.strip(2, C, GROUND, at(1), c.DEEP, .9); D.K.top.strip(3, C, GROUND, at(.62), c.LIT, 1); D.K.top.strip(4, C, GROUND, at(.26), c.CORE, 1);
          if (t < .3) D.slivers(q, [P[n - 1][0], P[n - 1][1], z], q.b, t, 5 + Math.round(4 * f), .9, 520 + 300 * f);
        }, { color: 'beebo bat' });
      }
    }
  };
};
