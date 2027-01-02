'use strict';
/* Jerry's W in his second kit, the geyser: oil bubbles up under a spot and slows, then it shoots up as a pillar of fire that knocks up whoever is still there.
   What belongs in here is explained at the top of public/jerry.js, how it looks is in public/fx/jerry-w.js.
   Two things lie on the street at once. The oil itself is ordinary oil from oil.pour, so fire, his passive and everything else that looks for oil finds it.
   On top is the zone jerrygeyser, the warning everybody sees: its time is the time until it goes off. Once that runs out it lights the oil, and when anything else lights the oil first it goes off right then */
(root => {
(root.JerryParts ||= {}).w = {
  card: ['Geyser', 'Oil bubbles up under a spot and slows enemies. After a moment it shoots up as a pillar of fire that damages and knocks up everyone still in it. Lighting the oil sets it off at once. The ground burns a little longer.'],
  cd: [13, 12, 11, 10, 9],
  dmg: { w2: ['Pillar of fire', [90, 140, 190, 240, 290], { ap: .6 }], w3: ['Burning ground, each half second', [8, 12, 16, 20, 24], { ap: .06 }] },
  kit: {
    wFar: ['W range', 750, ' units'],
    wRound: ['W size', 170, ' units'],
    wBoil: ['W goes off after', .9, ' s', [.1, 3, .05]],
    wDrag: ['W oil slow', 30, '%'],
    wLift: ['W knock up', .75, ' s', [0, 2, .05]],
    wStay: ['W ground burns for', 1, ' s', [.1, 5, .1]],
    wWind: ['W wind up', .2, ' s', [0, 1, .05]],
    wRest2: ['W stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['wWind', 'wRest2'],
  ai: ['lead', 'wFar', 99999, .7, .8],
  aim: K => [{ ring: K.wFar }, { spot: K.wFar, r: K.wRound }],
  make: ({ k, at, aim, cast, rest, zone, show, hits, lift, dm, move, cd, CL }, oil) => ({
    w(u, c) {
      const K = k(u), p = at(u, c, K.wFar);
      cd(u, 'w');
      move(u, 'flick', K.wWind);
      cast(u, aim(u, c), K.wWind, () => {
        rest(u, K.wRest2);
        if (CL) return;
        show(u, 'jerryboil', { v: 'none', x: p.x, y: p.y, r: K.wRound });
        const pool = oil.pour(u, 'slick', p.x, p.y, K.wRound, K.wBoil + 1, K.wDrag, { hurt: 'w3', burns: K.wStay });
        const up = z => {
          z.done = 1;
          oil.light(u, pool); // does nothing when something else has lit it already
          show(u, 'jerrygeyser', { v: 'none', x: p.x, y: p.y, r: K.wRound });
          hits(u, p.x, p.y, K.wRound, t => { oil.hurts(u, t, dm(u, 'w2'), 'w'); if (!t.dead) lift(t, K.wLift); });
        };
        zone(u, 'jerrygeyser', p.x, p.y, K.wRound, K.wBoil, { every: 0, run: z => { if (pool.done) up(z); }, end: up });
      });
    }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
