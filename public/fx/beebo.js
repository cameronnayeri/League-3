'use strict';

/* Beebo: where his bat lands. A few cream splinters of light thrown the way the bat went, one of them red like its stripe, gone in a tenth of a second. Nothing hangs in the air behind the bat.
   Drawing only. world.js makes this once and gives it env, what the files share. The return at the end is what the others may use */
(window.Effects ||= {}).beebo = env => {
  const { fx, set, glow, R } = env;
  fx('Beebo: where the bat lands', [['bb.size', 'Size', 104, 0, 200, 1, ' units'], ['bb.time', 'How long it stays', .12, .03, .5, .01, ' s'], ['bb.wide', 'How wide the splinters are', 1, .2, 3, .05, ' x'], ['bb.open', 'How far they fan out', 34, 0, 90, 1, ' degrees'], ['bb.cCream', 'Cream', '#fff1cf', 0, 0, 0, 'color'], ['bb.cRed', 'Red', '#e23b2b', 0, 0, 0, 'color']]);
  const BB = set('bb');
  const K = { v: -1 };
  let hits = [];
  env.wipe.push(() => (hits = []));
  /* one splinter, from the contact forward (y), a thin kite with a ridge, so it shows from every side */
  function build() {
    if (K.v === env.fxVer) return K;
    for (const m of [K.cream, K.red]) if (m) R.drop(m);
    K.v = env.fxVer;
    const P = [[0, -.12, 0], [-.13, .28, 0], [.13, .28, 0], [0, 1, 0], [0, .28, .12], [0, .28, -.12]];
    const one = c =>
      glow(
        P,
        [[0, 1, 4], [0, 4, 2], [1, 3, 4], [4, 3, 2], [0, 5, 1], [0, 2, 5], [1, 5, 3], [5, 2, 3]].map(f => [...f, c])
      );
    K.cream = one(BB.cCream);
    K.red = one(BB.cRed);
    return K;
  }

  function woodHit(x, y, z, dx, dy, k = 1) {
    if (hits.length > 24) hits.shift();
    hits.push({ x, y, z, a: Math.atan2(-dx, dy), k, t: 0 });
  }
  /* [turned, how long, how wide, up, red] */
  const SPLINTERS = [[0, 1, 1], [-1, .68, .8], [1.05, .74, .85], [.42, .56, .7, 1]];

  function woodHits(dt, items) {
    if (!hits.length) return;
    const m = build();
    for (const q of hits) {
      const p = q.t / BB.time;
      q.t += dt;
      if (p >= 1) continue;
      const grow = .55 + .45 * Math.min(1, p * 3.5);
      const thin = 1 - p ** 2;
      for (const [t, l, w, red] of SPLINTERS) {
        const a = q.a + (t * BB.open * Math.PI) / 180;
        const L = BB.size * q.k * l;
        const far = L * (.16 + .5 * p);
        /* starts clear of the body, which is flashing white */
        items.push({
          model: red ? m.red : m.cream,
          x: q.x - Math.sin(a) * far,
          y: q.y + Math.cos(a) * far,
          z: q.z + 14 + (red ? 8 : 0),
          face: a,
          size: [L * 1.5 * w * BB.wide * thin + .01, L * grow + .01, L * 1.5 * thin + .01]
        });
      }
    }
    hits = hits.filter(q => q.t < BB.time);
  }

  return { woodHit, woodHits };
};
