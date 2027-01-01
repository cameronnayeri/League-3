'use strict';
/* Jerry's Q in his second kit, Slow burner. What belongs in here is explained at the top of public/jerry.js, how it looks is in public/fx/jerry-q.js.
   A blob of oil floats out slowly. Partway it catches fire, turns to wherever the cursor is at that moment (qTurn) and gets very fast.
   Two shots: jerryqoil, the slow one, starts jerryqfire, the fast one, where it lights. Fire that touches the oil lights it right there, and it flies just as far from there.
   The cursor: the page sends 'aim' while u.swing is set, on his own page and to the server alike. It is set while a blob is in the air, also while he walks.
   Both shots are sure: when the server ends one (it hit somebody), it goes away on his own page too.
   Show events: jerryqthrow he throws it. jerryqhit { t, x, y } the oil hits somebody. jerryqlit { x, y, dx, dy } it catches fire and goes that way. jerryqboom { x, y, r } it explodes */
(root => {
const HAND = 40; // a shot starts this far in front of him, see beam() in the engine
const oilWay = K => Math.max(1, K.qFar * K.qHalf / 100), fireWay = K => Math.max(1, K.qFar * (1 - K.qHalf / 100));
(root.JerryParts ||= {}).q = {
  card: ['Slow burner', 'Throw a slow blob of oil. It slows the first enemy it hits. If it hits nobody, it catches fire partway and shoots off very fast toward your cursor, then explodes on the first enemy or at the end. Fire that touches the oil lights it early. Ignites oil it passes over.'],
  cd: [6.5, 6, 5.5, 5, 4.5],
  dmg: { q3: ['Oil', [25, 40, 55, 70, 85], { ad: .25 }], q4: ['Explosion', [65, 105, 145, 185, 225], { ad: .7 }] },
  kit: {
    qFar: ['Q range', 1000, ' units'], qHalf: ['Q catches fire after', 45, '% of the way', [5, 95, 1]], qSlow: ['Q oil slow', 35, '%'], qSlowed: ['Q oil slow lasts', 1.5, ' s'], qBang: ['Q explosion size', 160, ' units'],
    qOilFast: ['Q oil speed', 600, '', [100, 3000, 10]], qFireFast: ['Q fire speed', 2200, '', [300, 6000, 50]], qTurn: ['Q turns to the cursor when it lights (0 flies straight)', 1, '', [0, 1, 1]],
    qOilWide: ['Q oil width', 55, ' units'], qFireWide: ['Q fire width', 60, ' units'], qWind: ['Q throw takes', .2, ' s', [0, 1, .05]], qStill: ['Q stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['qOilFast', 'qFireFast', 'qTurn', 'qOilWide', 'qFireWide', 'qWind', 'qStill'],
  ai: ['lead', 800, 900, .2],
  /* the oil, and the spot where it lights. From there it goes to the cursor, so only the straight one can show the rest */
  aim: K => [{ lane: oilWay(K), wide: K.qOilWide, from: 0 }, ...(K.qTurn >= .5 ? [{ spot: oilWay(K), min: oilWay(K), r: K.qOilWide + 25 }] : [{ lane: fireWay(K), wide: K.qFireWide, from: oilWay(K) }, { spot: K.qFar, min: K.qFar, r: K.qBang }])],
  make: ({ w, k, dm, aim, cast, rest, beam, hits, damage, slow, show, move, CL }, oil) => {
    const flying = u => w.shots.some(s => s.k === 'jerryqoil' && s.by === u && !s.done);
    /* how far its last step went past the end */
    const end = s => { const over = Math.min(0, s.len); return [s.x + s.dx * over, s.y + s.dy * over]; };
    const boom = (u, x, y) => {
      const r = k(u).qBang;
      show(u, 'jerryqboom', { v: 'none', x, y, r });
      if (CL) return;
      hits(u, x, y, r, t => oil.hurts(u, t, dm(u, 'q4'), 'q'));
      for (const z of oil.oils(u)) if (Math.hypot(z.x - x, z.y - y) < z.r + r * .5) oil.light(u, z);
    };
    /* a bot has no cursor: whoever is closest to the blob */
    const nearest = (u, s) => w.champs.filter(t => t.team !== u.team && !t.dead && w.sees(u.team, t)).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    const catches = (u, s) => {
      const K = k(u), [x, y] = end(s), to = K.qTurn < .5 ? null : u.bot ? nearest(u, s) : u.swing, d = to ? Math.hypot(to.x - x, to.y - y) : 0;
      const a = d > 30 ? [(to.x - x) / d, (to.y - y) / d] : [s.dx, s.dy];
      show(u, 'jerryqlit', { v: 'none', x, y, dx: a[0], dy: a[1] });
      beam(u, 'jerryqfire', a, { x, y, ox: x, oy: y, v: K.qFireFast, w: K.qFireWide, len: fireWay(K), sure: 1, lit: 1,
        /* it is too fast for the oil on the street to notice it every time, so it looks for oil itself */
        step(f) { if (!CL) for (const z of oil.oils(u)) if (Math.hypot(z.x - f.x, z.y - f.y) < z.r + f.w * .5) oil.light(u, z); },
        finish: f => boom(u, ...end(f)), hit: (t, f) => boom(u, f.x, f.y) });
    };
    return {
      q(u, c) {
        const K = k(u), a = aim(u, c);
        u.swing = { x: c.x, y: c.y };
        move(u, 'lob', K.qWind);
        cast(u, a, K.qWind, () => {
          rest(u, K.qStill);
          show(u, 'jerryqthrow', { v: 'none' });
          beam(u, 'jerryqoil', a, { v: K.qOilFast, w: K.qOilWide, len: Math.max(1, oilWay(K) - HAND), sure: 1,
            step(s) { if (oil.hot(u, { x: s.x, y: s.y, r: s.w })) s.len = 0; }, // no way left: it lights in this step
            finish: s => catches(u, s),
            hit(t, s) { show(u, 'jerryqhit', { v: 'none', t, x: s.x, y: s.y }); damage(u, t, dm(u, 'q3'), { spell: 1 }); if (!t.dead) slow(t, K.qSlow / 100, K.qSlowed); } });
        });
      },
      tick(u) { if (u.swing && !u.cast && !flying(u)) u.swing = null; }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
