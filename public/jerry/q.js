'use strict';
/* Jerry's Q in his second kit, Slow burner. What belongs in here is explained at the top of public/jerry.js, how it looks is in public/fx/jerry-q.js.
   A blob of oil floats out slowly, catches fire and gets very fast. It comes in three ways to try (qMode), a switch in the testing tools under Practice while you play him:
     1 straight   it lights partway and flies straight on
     2 turns      it lights partway and turns to wherever the cursor is at that moment. He starts with this one
     3 waits      it stops where he aimed and waits there. Q again lights it, also while it still moves, and it flies to the cursor from there. Like Zoe's Q in League of Legends.
                  After qSit seconds it lights by itself. The further the fire flew, the more the explosion hurts, up to qMore. The cooldown runs from the throw, in all three
   Two shots: jerryqoil, the slow one, starts jerryqfire, the fast one, where it lights. Fire that touches the oil lights it right there.
   The cursor: the page sends 'aim' while u.swing is set, on his own page and to the server alike. It is set while a blob is in the air, also while he walks.
   Both shots are sure: when the server ends one (it hit somebody), it goes away on his own page too.
   u.qT is how long Q can still be pressed again, with SPARE on top: the engine starts the cooldown anew when qT runs out, so it never gets there.
   Show events: jerryqthrow he throws it. jerryqhit { t, x, y } the oil hits somebody. jerryqlit { x, y, dx, dy } it catches fire and goes that way. jerryqboom { x, y, r, far } it explodes, far: 0 to 1, how much of its way the fire flew */
(root => {
const SPARE = 2;
const HAND = 40; // a shot starts this far in front of him, see beam() in the engine
const fireRun = K => Math.max(1, K.qRun), oilWay = K => Math.max(1, K.qFar * K.qHalf / 100), fireWay = K => Math.max(1, K.qFar * (1 - K.qHalf / 100));
const ROWS3 = ['qOut', 'qRun', 'qSit', 'qMore'], ROWS12 = ['qFar', 'qHalf'];
const waits = K => K.qMode === 3;
(root.JerryParts ||= {}).q = {
  /* the card of each way: its words, its rows, its range */
  ways: K => waits(K) ? { hide: ROWS12, far: K.qOut, text: ['Slow burner', 'Throw a slow blob of oil that stops where you aimed and waits there. It slows the first enemy who touches it. Use Q again to light it: it shoots off very fast from there toward your cursor, and explodes on the first enemy or at the end. The further the fire flies, the more the explosion hurts. It lights by itself when its time is up, or when fire touches it.'] }
    : K.qMode === 1 ? { hide: ROWS3, text: ['Slow burner', 'Throw a slow blob of oil. It slows the first enemy it hits. If it hits nobody, it catches fire partway and shoots straight on very fast, then explodes on the first enemy or at the end. Fire that touches the oil lights it early. Ignites oil it passes over.'] } : { hide: ROWS3 },
  card: ['Slow burner', 'Throw a slow blob of oil. It slows the first enemy it hits. If it hits nobody, it catches fire partway and shoots off very fast toward your cursor, then explodes on the first enemy or at the end. Fire that touches the oil lights it early. Ignites oil it passes over.'],
  cd: [6.5, 6, 5.5, 5, 4.5],
  dmg: { q3: ['Oil', [25, 40, 55, 70, 85], { ap: .25 }], q4: ['Explosion', [90, 140, 190, 240, 290], { ap: .7 }] },
  kit: {
    qFar: ['Q range', 1000, ' units'], qHalf: ['Q catches fire after', 45, '% of the way', [5, 95, 1]], qSlow: ['Q oil slow', 35, '%'], qSlowed: ['Q oil slow lasts', 1.5, ' s'], qBang: ['Q explosion size', 160, ' units'],
    qOilFast: ['Q oil speed', 600, '', [100, 3000, 10]], qFireFast: ['Q fire speed', 2200, '', [300, 6000, 50]], qMode: ['Q way (1 straight, 2 turns, 3 waits)', 2, ' of 3'],
    qOut: ['Q throw range', 750, ' units'], qRun: ['Q fire flies', 1000, ' units'], qSit: ['Q waits up to', 5, ' s', [.5, 20, .5]], qMore: ['Q explosion at the end of its way', 140, '%', [100, 400, 5]],
    qOilWide: ['Q oil width', 55, ' units'], qFireWide: ['Q fire width', 60, ' units'], qWind: ['Q throw takes', .2, ' s', [0, 1, .05]], qStill: ['Q stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['qOilFast', 'qFireFast', 'qMode', 'qOilWide', 'qFireWide', 'qWind', 'qStill'],
  ai: ['lead', 800, 900, .2],
  leads: 'q',
  /* the oil, and the spot where it lights. Turning, it goes to the cursor from there, so only the straight one can show the rest */
  aim: (K, u) => waits(K) ? u.qT > SPARE ? 'now' : [{ ring: K.qOut }, { spot: K.qOut, r: K.qOilWide + 25, to: 1 }]
    : [{ lane: oilWay(K), wide: K.qOilWide, from: 0 }, ...(K.qMode === 2 ? [{ spot: oilWay(K), min: oilWay(K), r: K.qOilWide + 25 }] : [{ lane: fireWay(K), wide: K.qFireWide, from: oilWay(K) }, { spot: K.qFar, min: K.qFar, r: K.qBang }])],
  make: ({ w, k, dm, aim, cast, rest, beam, hits, damage, slow, show, move, CL }, oil) => {
    const blob = u => w.shots.find(s => s.k === 'jerryqoil' && s.by === u && !s.done);
    const light = s => { s.v = s.len = 0; }; // no way left: it catches fire in its next step, where it is
    /* how far its last step went past the end */
    const end = s => { const over = Math.min(0, s.len); return [s.x + s.dx * over, s.y + s.dy * over]; };
    const boom = (u, x, y, f) => {
      const K = k(u), r = K.qBang, far = f.out ? Math.min(1, f.gone / fireRun(K)) : 0, n = dm(u, 'q4') * (1 + (K.qMore / 100 - 1) * far);
      show(u, 'jerryqboom', { v: 'none', x, y, r, far });
      if (CL) return;
      hits(u, x, y, r, t => oil.hurts(u, t, n, 'q'));
      for (const z of oil.oils(u)) if (Math.hypot(z.x - x, z.y - y) < z.r + r * .5) oil.light(u, z);
    };
    /* a bot has no cursor: whoever is closest to the blob */
    const nearest = (u, s) => w.champs.filter(t => t.team !== u.team && !t.dead && w.sees(u.team, t)).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    const catches = (u, s) => {
      const K = k(u), [x, y] = end(s), to = K.qMode === 1 ? null : u.bot ? nearest(u, s) : u.swing, d = to ? Math.hypot(to.x - x, to.y - y) : 0;
      const a = d > 30 ? [(to.x - x) / d, (to.y - y) / d] : [s.dx, s.dy];
      show(u, 'jerryqlit', { v: 'none', x, y, dx: a[0], dy: a[1] });
      beam(u, 'jerryqfire', a, { x, y, ox: x, oy: y, v: K.qFireFast, w: K.qFireWide, len: s.out ? fireRun(K) : fireWay(K), out: s.out, sure: 1, lit: 1,
        /* it is too fast for the oil on the street to notice it every time, so it looks for oil itself */
        step(f) { if (!CL) for (const z of oil.oils(u)) if (Math.hypot(z.x - f.x, z.y - f.y) < z.r + f.w * .5) oil.light(u, z); },
        finish: f => boom(u, ...end(f), f), hit: (t, f) => boom(u, f.x, f.y, f) });
    };
    return {
      again: u => waits(k(u)) ? Math.max(0, (u.qT || 0) - SPARE) : 0,
      /* bots: once it lies there, or right away when somebody else is closer to it than where it goes */
      wait: (u, t) => { const s = blob(u); return !s || (s.v > 0 && Math.hypot(t.x - s.x, t.y - s.y) < 260); },
      q(u, c) {
        let a = aim(u, c);
        const K = k(u);
        if (u.qT > SPARE) { // again: light it
          const s = blob(u);
          u.qT = 0; u.swing = { x: c.x, y: c.y };
          if (s) { light(s); move(u, 'flick', .1); rest(u, K.qStill); }
          return;
        }
        const out = waits(K) ? 1 : 0;
        /* a bot mostly throws past them, or the oil always stops on them and never burns */
        if (u.bot && K.qMode > 1 && Math.random() < .7) { const far = a[2], by = (K.qOilWide + 90) * (Math.random() < .5 ? -1 : 1); a = aim(u, { x: u.x + a[0] * far - a[1] * by, y: u.y + a[1] * far + a[0] * by }); }
        u.swing = { x: c.x, y: c.y };
        move(u, 'lob', K.qWind);
        cast(u, a, K.qWind, () => {
          rest(u, K.qStill);
          show(u, 'jerryqthrow', { v: 'none' });
          if (out) u.qT = Math.max(.1, K.qSit) + Math.max(0, Math.min(a[2], K.qOut) - HAND) / Math.max(1, K.qOilFast) + SPARE + .1;
          let left = Math.min(a[2], K.qOut) - HAND, stay = Math.max(.1, K.qSit); // until it is there, and how long it waits then
          beam(u, 'jerryqoil', a, { v: K.qOilFast, w: K.qOilWide, out, len: out ? 1e4 : Math.max(1, oilWay(K) - HAND), sure: 1,
            step(s) {
              if (oil.hot(u, { x: s.x, y: s.y, r: s.w })) return light(s);
              if (!out || !(s.len > 0)) return;
              const way = s.v / 60;
              if (s.v > 0 && left <= way) { s.x += s.dx * (left - way); s.y += s.dy * (left - way); s.v = 0; } else left -= way; // the engine still takes this step
              if (!s.v && (stay -= 1 / 60) <= 0) light(s);
            },
            finish(s) { if (out) u.qT = 0; catches(u, s); },
            hit(t, s) { if (out) u.qT = 0; show(u, 'jerryqhit', { v: 'none', t, x: s.x, y: s.y }); damage(u, t, dm(u, 'q3'), { spell: 1 }); if (!t.dead) slow(t, K.qSlow / 100, K.qSlowed); } });
        });
      },
      /* his basic attack on somebody right beside the blob lights it */
      spark(u, t) { const s = blob(u); if (s && s.out && Math.hypot(s.x - t.x, s.y - t.y) < s.w + t.r + 40) light(s); },
      tick(u) { if (!u.cast && !blob(u)) { u.swing = null; if (u.qT > 0) u.qT = 0; } }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
