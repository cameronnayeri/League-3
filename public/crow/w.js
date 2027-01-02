'use strict';
/* Crow's W, the flashbang: a fast, flat throw in a straight line toward the cursor. It always flies its whole short range, and goes off on the first enemy in the way or at the end. Like McCree's in the first Overwatch. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-w.js */
(root => {
(root.CrowParts ||= {}).w = {
  card: ['Flashbang', 'Throws a flashbang in a fast, straight line. It goes off on the first enemy it hits or at the end of its short range, damages every enemy near it and stuns them for a moment.'],
  cd: [15, 14, 13, 12, 11],
  dmg: { w: ['Damage', [40, 65, 90, 115, 140], { ad: .3 }] },
  kit: {
    wLen: ['W throw range', 430, ' units'],
    wSize: ['W flash size', 150, ' units'],
    wStun: ['W stun', .5, ' s', [0, 2, .05]],
    wWind: ['W throw takes', .1, ' s', [0, 1, .05]],
    wFast: ['W speed', 2200, '', [500, 6000, 100]],
    wWide: ['W width', 45, ' units'],
    wRest: ['W stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['wWind', 'wFast', 'wWide', 'wRest'],
  ai: ['lead', 430, 2200, .1, .7],
  aim: K => [{ lane: K.wLen, wide: K.wWide, from: 0 }, { spot: K.wLen, min: K.wLen, r: K.wSize }],
  make: ({ k, aim, cast, rest, beam, show, hits, damage, stun, dm }) => ({
    w(u, c) {
      const K = k(u), a = aim(u, c);
      const bang = (x, y) => {
        show(u, 'crowwbang', { v: 'none', x, y, r: K.wSize });
        hits(u, x, y, K.wSize, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); stun(t, K.wStun); });
      };
      show(u, 'crowwtoss', { v: 'none', d: K.wWind });
      cast(u, a, K.wWind, () => {
        rest(u, K.wRest);
        /* over: how far its last step went past the end. A shot starts 40 units in front of her, see beam() in the engine */
        beam(u, 'crowwcan', a, { v: K.wFast, w: K.wWide, len: Math.max(1, K.wLen - 40), finish(s) { const over = Math.min(0, s.len); bang(s.x + s.dx * over, s.y + s.dy * over); }, hit: (t, s) => bang(s.x, s.y) });
      });
    }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
