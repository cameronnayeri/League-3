'use strict';
/* Revealed: a pair of see-through eyes over somebody's head, under a champion's health bar, like the chicks of a stun (dizzy.js) and the heart of a charm (charmed.js).
   For whoever has u.revT: the other team sees them wherever they are, see w.sees in engine.js. Only shown while
   they would not be seen without it (u.eyed, worked out in engine.js), to both teams. Two thin almonds with nothing inside, they blink. While somebody is
   invisible the eyes are closed and gone, because then nobody sees them.
     revealing(dt, items, units, pos, sees, o)   once a picture, called from world.js
   Drawing only, on the game's clock. The sliders are Revealed: eyes, in Effects */
(window.Effects ||= {}).revealed = env => {
  const { R, Geo, hex, clamp, fx, set, state, RAD } = env;
  fx('Revealed: eyes', [
    ['rv.size', 'Width of the pair', 90, 30, 220, 1, ' units'],
    ['rv.see', 'How solid they are', .4, .1, 1, .05, ' x'],
    ['rv.up', 'Higher or lower', 0, -200, 150, 1, ' units'],
    ['rv.thin', 'How tall an eye is', .19, .05, .4, .01, ' x'],
    ['rv.blink', 'Seconds between two blinks', 2.5, .4, 6, .1, ' s'],
    ['rv.white', 'Color of the eyes', '#f6f1ff', 0, 0, 0, 'color'],
    ['rv.line', 'Color of the edge', '#1c1424', 0, 0, 0, 'color']
  ]);
  const S = set('rv');

  /* one eye. The pair is one unit wide, and an eye stands up: x to the side, z up. Two flat layers, the edge and in front of it the eye */
  const EDGE = .035;
  const N = 22;
  const almond = (w, h) =>
    Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      return [Math.cos(a) * w, Math.sin(a) * h * (1 - .55 * Math.abs(Math.cos(a)) ** 2.2)];
    });
  const shape = () => {
    const g = Geo();
    const no = [0, 0];
    const flat = (rim, y, col) => {
      for (let i = 0; i < N; i++) {
        const a = rim[i];
        const b = rim[(i + 1) % N];
        g.tri([0, y, 0], [a[0], y, a[1]], [b[0], y, b[1]], no, no, no, col, -2);
      }
    };
    flat(almond(.2 + EDGE, S.thin / 2 + EDGE), 0, hex(S.line));
    flat(almond(.2, S.thin / 2), -.012, hex(S.white));
    const m = R.mesh([{ v: g.v, tex: env.TX.white, glow: true }]);
    m.soft = true; // the edge is drawn in it, no ink line round something see-through
    return m;
  };
  const made = { v: -1 };
  const eye = () => {
    if (made.v !== env.fxVer) {
      if (made.m) R.drop(made.m);
      made.v = env.fxVer;
      made.m = shape();
    }
    return made.m;
  };
  eye(); // now, not in the middle of a fight

  const IN = .18;
  const OUT = .16;
  const NEAR = 90; // so much closer to the camera, on the same spot of the picture: no hat or horn covers them, and they show over the chicks of a stun and the heart of a charm
  const STAY = .3; // a bit longer, so they do not flicker for somebody walking along the edge of what the other team sees
  const FLAT = 52 * RAD; // tipped back, so it faces the camera
  const on = new Map(); // id: how long it is there, and since when it is over

  function revealing(dt, items, units, pos, sees, { mount, hid, eyed }) {
    const here = new Set();
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      let q = on.get(u.id);
      const has = u.revT > 0 && !u.dead && !(hid && hid(u));
      const shows = has && (!eyed || eyed(u));
      if (shows && q) q.stay = STAY;
      if (shows || (has && q && !q.off && (q.stay -= dt) > 0)) {
        if (!q) on.set(u.id, (q = { t: 0, off: 0, stay: STAY }));
        q.off = 0;
      } else if (q && (q.off += dt) >= OUT) q = null;
      if (!q || u.dead) continue;
      here.add(u.id);
      q.t += dt;

      const [x, y] = pos(u);
      if (!sees(x, y) || state(u).gone > 0) continue;
      const k = clamp(q.t / IN, 0, 1);
      const b = q.t % S.blink;
      const shut = b > S.blink - .16 ? Math.abs((b - S.blink + .08) / .08) : 1;
      /* they open when it starts and close when it ends */
      const open = Math.max(.06, Math.min(1 - (1 - k) ** 2 + Math.sin(k * Math.PI) * .2, shut, 1 - q.off / OUT));
      const tall = S.size * (S.thin / 2 + EDGE); // half of it
      const at = mount(u, x, y, -tall - S.size * .04 + S.up, -14, NEAR);
      for (const side of [-1, 1]) items.push({
        model: eye(),
        x: at.x + side * S.size * .265 * at.k,
        y: at.y,
        z: at.z,
        scale: S.size * at.k,
        size: [1, 1, open],
        lean: [0, 1, FLAT],
        see: S.see * (1 - q.off / OUT),
        pick: false
      });
    }
    for (const id of on.keys()) if (!here.has(id)) on.delete(id);
  }

  env.wipe.push(() => on.clear()); // a new match
  return { revealing };
};
