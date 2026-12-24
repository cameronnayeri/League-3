'use strict';
/* Charmed: a heart that beats over somebody's head, under a champion's health bar and over that of minions and camps, like the chicks of a stun (dizzy.js).
   On everybody with u.charm, whoever charmed them. Not for fear, which is kept in u.charm too and has its own mark (scared() in game.js).
     charming(dt, items, units, pos, sees, o)   once a picture, called from world.js. o.above(), o.beside() and o.midOf() are in game.js
   Drawing only, on the game's clock. The sliders are Charmed: heart, in Effects */
(window.Effects ||= {}).charmed = env => {
  const { R, Geo, hex, clamp, mixc, fx, set, state, RAD } = env;
  const TAU = Math.PI * 2;
  fx('Charmed: heart', [
    ['ch.size', 'Size of the heart', 58, 20, 140, 1, ' units'],
    ['ch.up', 'Higher or lower', 0, -200, 120, 1, ' units'],
    ['ch.beat', 'Beats a second', 1.5, 0, 4, .1, ''],
    ['ch.much', 'How much it beats', .16, 0, .5, .01, ' x'],
    ['ch.sway', 'Turns from side to side', 24, 0, 80, 1, ' degrees'],
    ['ch.body', 'Color', '#ff4f96', 0, 0, 0, 'color'],
    ['ch.light', 'Color in the light', '#ffd3e6', 0, 0, 0, 'color'],
    ['ch.dark', 'Color in the shade', '#b3195f', 0, 0, 0, 'color']
  ]);
  const S = set('ch');
  const INK = { width: 3, color: '#1c1424' }; // like everybody's: one picture has one ink color, another one here would color every champion's line

  /* a puffy heart, one unit high and standing up: x to the side, z up, the thick way is y. Light and shade are in its colors */
  const shape = () => {
    const N = 26;
    const rim = Array.from({ length: N }, (_, i) => {
      const t = (i / N) * TAU;
      return [16 * Math.sin(t) ** 3 / 29, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 29];
    });
    const RINGS = [[1, 0], [.9, .12], [.62, .2], [.3, .24], [0, .25]]; // how far out, how thick there
    const [body, light, dark] = [S.body, S.light, S.dark].map(hex);
    const g = Geo();
    const no = [0, 0];
    const face = (a, b, c, side) => {
      const u = b.map((v, i) => v - a[i]);
      const v = c.map((q, i) => q - a[i]);
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const long = Math.hypot(...n);
      if (long < 1e-7) return;
      const turn = n[1] * side < 0 ? -1 : 1; // its outside
      n = n.map(q => (q * turn) / long);
      const lit = n[0] * -.45 + n[1] * side * .35 + n[2] * .75; // from the top left
      const col = lit > .3 ? mixc(body, light, clamp((lit - .3) * 1.15, 0, 1)) : mixc(body, dark, clamp((.3 - lit) * .85, 0, 1));
      if (turn > 0) g.tri(a, b, c, no, no, no, col, -2);
      else g.tri(a, c, b, no, no, no, col, -2);
    };
    for (const side of [1, -1]) {
      const at = (i, j) => [rim[i % N][0] * RINGS[j][0], side * RINGS[j][1], rim[i % N][1] * RINGS[j][0]];
      for (let j = 0; j < RINGS.length - 1; j++) {
        for (let i = 0; i < N; i++) {
          face(at(i, j), at(i + 1, j), at(i + 1, j + 1), side);
          face(at(i, j), at(i + 1, j + 1), at(i, j + 1), side);
        }
      }
    }
    return R.mesh([{ v: g.v, tex: env.TX.white, glow: true }]);
  };
  const made = { v: -1 };
  const heart = () => {
    if (made.v !== env.fxVer) {
      if (made.m) R.drop(made.m);
      made.v = env.fxVer;
      made.m = shape();
    }
    return made.m;
  };
  heart(); // now, not in the middle of a fight

  const SMALL = { melee: .62, caster: .6, cannon: .75, super: .95 };
  const sizeOf = u => (u.kind === 'champ' ? 1 : u.kind === 'monster' ? clamp(u.k.r / 75, .62, 1.5) : SMALL[u.type] || .6);
  const charmed = u => !!u.charm && !u.charm.fear && !u.dead;

  const IN = .16;
  const OUT = .12;
  const FLAT = 52 * RAD; // tipped back, so it faces the camera
  const on = new Map(); // id: how long it is there, and since when it is over

  function charming(dt, items, units, pos, sees, { above, beside, midOf }) {
    const here = new Set();
    for (const u of units) {
      let q = on.get(u.id);
      if (charmed(u)) {
        if (!q) on.set(u.id, (q = { t: 0, off: 0 }));
        q.off = 0;
      } else if (q && (q.off += dt) >= OUT) q = null;
      if (!q || u.dead) continue;
      here.add(u.id);
      q.t += dt;

      const [x, y] = pos(u);
      if (!sees(x, y) || state(u).gone > 0) continue;
      const k = clamp(q.t / IN, 0, 1);
      const pop = k < 1 ? 1 - (1 - k) ** 2 + Math.sin(k * Math.PI) * .25 : 1; // a bit too big for a moment
      const b = (q.t * S.beat) % 1;
      const beat = 1 + S.much * (Math.exp(-b * 9) + .55 * Math.exp(-(((b - .28) / .07) ** 2))); // two thumps, then a rest
      const tall = S.size * sizeOf(u);
      const champ = u.kind === 'champ';
      const z = above(u, x, y, champ ? -tall * .55 : tall * .55, champ ? -14 : 4) + S.up;
      items.push({
        model: heart(),
        x: beside(x, y, z, champ ? (u.z || 0) + 190 * (u.sz || 1) : midOf(u)),
        y,
        z,
        scale: Math.max(.01, tall * pop * beat * (1 - q.off / OUT)),
        face: Math.sin(q.t * 2.6) * S.sway * RAD,
        lean: [0, 1, FLAT],
        ink: INK
      });
    }
    for (const id of on.keys()) if (!here.has(id)) on.delete(id);
  }

  env.wipe.push(() => on.clear()); // a new match
  return { charming };
};
