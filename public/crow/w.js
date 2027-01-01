'use strict';
/* Crow's W, the flashbang: a very short throw to the cursor, like McCree's in the first Overwatch. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-w.js */
(root => {
(root.CrowParts ||= {}).w = {
  card: ['Flashbang', 'Throws a flashbang a very short way. It goes off where it lands, damages every enemy near it and stuns them for a moment.'],
  cd: [15, 14, 13, 12, 11],
  dmg: { w: ['Damage', [40, 65, 90, 115, 140], { ad: .3 }] },
  kit: {
    wLen: ['W throw range', 325, ' units'],
    wSize: ['W flash size', 150, ' units'],
    wStun: ['W stun', .5, ' s', [0, 2, .05]],
    wWind: ['W throw takes', .1, ' s', [0, 1, .05]],
    wFly: ['W flies for, at full range', .25, ' s', [.05, 1, .05]],
    wRest: ['W stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['wWind', 'wRest'],
  ai: ['lead', 325, 1300, .1, .7],
  aim: K => [{ ring: K.wLen }, { spot: K.wLen, r: K.wSize }],
  make: ({ k, at, aim, cast, rest, zone, show, hits, damage, stun, dm }) => ({
    w(u, c) {
      const K = k(u), p = at(u, c, K.wLen), far = Math.min(1, Math.hypot(p.x - u.x, p.y - u.y) / Math.max(1, K.wLen));
      show(u, 'crowwtoss', { v: 'none', d: K.wWind });
      cast(u, aim(u, c), K.wWind, () => {
        rest(u, K.wRest);
        /* close by it is there sooner, but never at once: that is their moment to dash out */
        zone(u, 'crowwcan', p.x, p.y, K.wSize, K.wFly * (.5 + .5 * far), { lob: 1, end() {
          show(u, 'crowwbang', { v: 'none', x: p.x, y: p.y, r: K.wSize });
          hits(u, p.x, p.y, K.wSize, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); stun(t, K.wStun); });
        } });
      });
    }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
