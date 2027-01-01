'use strict';
/* Jerry's R in his second kit: a slow twister that goes straight, through everybody and over houses. First half oil, second half fire.
   What belongs in here is explained at the top of public/jerry.js, how it looks is in public/fx/jerry-r.js.
   It is two shots, both made by the server only: jerryroil slows whoever touches it. When it has come far enough, or fire or one of his basic attacks gets to it, it is over and jerryrfire goes on from the same spot for all the way that is left.
   Neither ever hits like a normal shot (ALL below), everything they do is in step. The fire keeps its own half seconds for each enemy, so other fire of his under it takes none of its damage away.
   At these speeds somebody the oil slows cannot outrun it: who walks straight away is still inside when it lights. The way out is to the side. test/jerry-r.js holds on to that, so run it after changing speed, size or slow */
(root => {
const ALL = { has: () => true, add() {} };
(root.JerryParts ||= {}).r = {
  card: ['Oil twister', 'Send a slow twister of oil in a line, through everyone and over walls. It slows enemies inside it. Halfway it catches fire: it no longer slows, but burns everyone inside it. Fire, or a basic attack on an enemy inside it, lights it early, and it then burns the rest of the way.'],
  cd: [110, 95, 80],
  dmg: { r3: ['Fire, each half second', [55, 85, 115], { ad: .25 }] },
  kit: {
    rFar: ['R range', 1400, ' units'], rFast: ['R speed', 300, '', [50, 1200, 10]], rWide: ['R twister size', 170, ' units'], rLit: ['R lights itself after', 50, '% of the way', [0, 100, 5]], rDrag: ['R oil slow', 40, '%'],
    rWind: ['R wind up', .25, ' s', [0, 1, .05]], rTick: ['R burns every', .5, ' s', [.1, 2, .05]], rRest2: ['R stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['rWind', 'rTick', 'rRest2'],
  ai: ['lead', 650, 900, .25],
  aim: K => [{ lane: K.rFar, wide: K.rWide, from: 0 }, { lane: K.rFar * (1 - K.rLit / 100), wide: K.rWide, from: K.rFar * K.rLit / 100 }], // the darker half is where it burns
  make({ w, k, dm, aim, cast, rest, beam, hits, slow, show, move, CL }, oil) {
    /* the oil catches: the same twister goes on as fire */
    const ignite = s => {
      if (s.lit || s.turned) return;
      s.turned = s.done = 1;
      const u = s.by, K = k(u), next = new Map(), left = K.rFar - (s.gone || 0);
      show(u, 'jerryrlit', { v: 'none', x: s.x, y: s.y, r: s.w });
      if (left <= 1) return;
      beam(u, 'jerryrfire', [s.dx, s.dy], { x: s.x, y: s.y, ox: s.ox, oy: s.oy, v: s.v, w: s.w, len: left, lit: 1, seen: ALL, step(f) {
        hits(u, f.x, f.y, f.w, t => { if ((next.get(t) || 0) > w.t) return; next.set(t, w.t + k(u).rTick - .001); oil.hurts(u, t, dm(u, 'r3'), 'r', { nocrit: 1 }); });
      } });
    };
    return {
      r(u, c) {
        const K = k(u), a = aim(u, c);
        move(u, 'ult', K.rWind);
        cast(u, a, K.rWind, () => {
          rest(u, K.rRest2);
          show(u, 'jerryrgo', { v: 'none' });
          if (CL) return;
          beam(u, 'jerryroil', a, { v: K.rFast, w: K.rWide, len: K.rFar * K.rLit / 100, seen: ALL,
            step(s) { if (oil.hot(u, { x: s.x, y: s.y, r: s.w })) return ignite(s); hits(u, s.x, s.y, s.w, t => slow(t, K.rDrag / 100, .2)); },
            finish(s) { if (s.len <= 0) ignite(s); } }); // not at the edge of the map: there it is simply gone
        });
      },
      spark(u, t) { for (const s of w.shots) if (s.k === 'jerryroil' && s.by === u && !s.done && Math.hypot(s.x - t.x, s.y - t.y) < s.w + t.r) ignite(s); }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
