'use strict';
/* Jerry's E in his second kit: a quick slide that leaves oil behind him. Every spot lights itself a moment after it was poured, so the fire runs along the trail the way he slid, right under whoever chases him.
   One press, nothing to use again: u.eS, the second press of his first kit, is never set here. What belongs in here is explained at the top of public/jerry.js, how it looks is in public/fx/jerry-e.js */
(root => {
(root.JerryParts ||= {}).e = {
  card: ['Gas and go', 'Slide a short distance and leave a trail of oil that slows enemies. The oil lights itself a moment later, in the order he poured it, and damages everyone in it.'],
  cd: [16, 14.75, 13.5, 12.25, 11],
  dmg: { e2: ['Fire, each half second', [20, 30, 40, 50, 60], { ad: .15 }] },
  kit: { eFar: ['E slide', 320, ' units'], eDash: ['E slide takes', .25, ' s', [.1, 1, .05]], eSize: ['E oil size', 80, ' units'], eGap: ['E oil each', 50, ' units', [20, 150, 5]], eDrag: ['E slow', 30, '%'], eFuse: ['E oil lights itself after', 1, ' s'], eBurn: ['E fire lasts', 2.5, ' s'], ePause: ['E stands still after the slide', .1, ' s', [0, 1, .05]] },
  quiet: ['eDash', 'eGap', 'ePause'],
  ai: ['away', 300, 0, 0, .7],
  aim: K => ({ lane: K.eFar, wide: K.eSize, from: 0 }),
  make: ({ w, k, aim, march, rest, move, show, cd, CL }, oil) => ({
    e(u, c) {
      const K = k(u), a = aim(u, c), v = K.eFar / Math.max(.05, K.eDash);
      const gap = Math.max(20, K.eGap), x = u.x, y = u.y;
      let far = march(u, a[0], a[1], K.eFar);
      while (far > 0 && w.inWall(x + a[0] * far, y + a[1] * far)) far = Math.max(0, far - 6); // march only knows squares of the map, this is the real line of the wall
      let next = 0; // how far along the next spot goes. Worked out from where he started, so they lie evenly however fast he slides
      const drip = at => { if (!CL) oil.pour(u, 'slick', x + a[0] * at, y + a[1] * at, K.eSize, K.eFuse + 1 /* always long enough to light */, K.eDrag, { fuse: Math.max(.05, K.eFuse), hurt: 'e2', burns: K.eBurn, fx: x - a[0] * 100, fy: y - a[1] * 100 /* only for the drawing: which way he slid */ }); };
      cd(u, 'e'); u.fx = a[0]; u.fy = a[1]; u.path = null;
      move(u, 'dash', far / v + .03); show(u, 'jerryslide', { v: 'none', x, y, r: far }); drip(0); next = gap;
      /* against a wall far is 0: he stays where he is and only pours */
      u.dash = { dx: a[0], dy: a[1], left: far, v, step() {
        const at = far - u.dash.left, end = u.dash.left <= .01;
        for (; next <= at; next += gap) drip(next);
        if (end && far - (next - gap) > gap * .3) drip(far);
        if (end) rest(u, K.ePause);
      } };
    }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
