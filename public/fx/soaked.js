'use strict';
/* Snorkel's signs over a champion: the drop her first Q leaves (snQ), and the sight that says her long, big attack is ready for them (snE).
   Both teams see both. They hang in the air over the health bar and turn to the camera. Also here: her big attack itself and the pop of the mark.
   Drawing only. When a sign starts and ends is in champs.js and engine.js */
(window.Effects ||= {}).soaked = env => {
  const { jetFx, fx, set, glow, FACE, R, star, slivers } = env;

  /* the big attack: her basic attack, as fat as a Q and more */
  jetFx('ab', 'Snorkel big netted attack', {
    cCore: '#ffffff', cEdge: '#0080ff', cGlow: '#0080ff', cBulb: '#cae4ff', cBulbDeep: '#0055aa', cShine: '#ffffff', cWet: '#06122a', cWetShine: '#7fc8ff',
    wide: 10, core: .5, glowW: 2.2, glowS: .5, bright: 1.1, trail: 620, hold: .25, curve: 1.4, wob: .08, z: 100, fade: .2,
    bulb: 32, bLong: 2.8, bwob: .25, headLen: 760, headW: 52, headS: .95,
    flakes: 5, flakeSize: .7, flakeOut: 1, flakeLife: .4, drops: .9, dropSize: 1.7, dropFly: 1.8,
    mDrops: 44, mGlow: 120, hDrops: 64, hUp: .5, hGlow: 110, tight: .8,
    wet: 0, wetW: 22, wetDark: .45, wetShine: .4, wetRag: .4, puddle: 0, puddleLife: 2
  });
  fx('Snorkel: signs over the target', [
    ['sn.high', 'Height', 345, 100, 600, 5, ' units'],
    ['sn.drop', 'Q mark size', 30, 0, 100, 1, ' units'],
    ['sn.sight', 'Netted sight size', 46, 0, 120, 1, ' units'],
    ['sn.cDrop', 'Q mark color', '#2a9dff', 0, 0, 0, 'color'],
    ['sn.cSight', 'Netted sight color', '#ffd93b', 0, 0, 0, 'color'],
    ['sn.cLine', 'Outline color', '#0a1c38', 0, 0, 0, 'color'],
    ['sn.pop', 'Flash when the mark pops', 130, 0, 300, 5, ' units']
  ]);
  const S = set('sn');
  const TAU = Math.PI * 2;
  let K = { v: -1 };

  function build() {
    if (K.v === env.fxVer) return K;
    for (const m of [K.drop, K.sight]) if (m) R.drop(m);
    K = { v: env.fxVer };

    const make = f => {
      const P = [];
      const faces = [];
      const strip = (a, b, color, d) => {
        /* the band between two outlines with the same number of points */
        const at = P.length;
        for (let i = 0; i < a.length; i++) P.push(FACE(...a[i], d), FACE(...b[i], d));
        for (let i = 0; i < a.length; i++) {
          const p = at + i * 2;
          const q = at + ((i + 1) % a.length) * 2;
          faces.push([p, q, p + 1, color], [q, q + 1, p + 1, color]);
        }
      };
      const fill = (pts, color, d) => strip(pts, pts.map(() => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0])), color, d);
      f(strip, fill);
      return glow(P, faces);
    };

    // a drop: round below, coming to a point on top. k is how big, around the same middle
    const drop = k => {
      const L = [[0, 1.25 * k]];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI / 2 - .75 - (i / 16) * (TAU - 1.5);
        L.push([Math.cos(a) * .74 * k, (-.3 + Math.sin(a) * .74) * k]);
      }
      return L;
    };
    K.drop = make((strip, fill) => {
      fill(drop(1.24), S.cLine, 0);
      fill(drop(1), S.cDrop, 2);
      const shine = Array.from({ length: 10 }, (_, i) => [-.27 + Math.cos((i / 10) * TAU) * .15, -.22 + Math.sin((i / 10) * TAU) * .27]);
      fill(shine, '#ffffff', 4);
    });

    const circle = r => Array.from({ length: 32 }, (_, i) => [Math.cos((i / 32) * TAU) * r, Math.sin((i / 32) * TAU) * r]);
    const tick = (n, from, to, w) =>
      [[from, -w], [to, -w], [to, w], [from, w]].map(([x, y]) => (n === 0 ? [x, y] : n === 1 ? [-y, x] : n === 2 ? [-x, -y] : [y, -x]));
    K.sight = make((strip, fill) => {
      strip(circle(1.09), circle(.71), S.cLine, 0);
      for (let n = 0; n < 4; n++) fill(tick(n, .55, 1.48, .2), S.cLine, 0);
      strip(circle(1), circle(.8), S.cSight, 2);
      for (let n = 0; n < 4; n++) fill(tick(n, .64, 1.39, .11), S.cSight, 3);
    });
    return K;
  }

  /* one sign on one champion: jumps in, beats in its last second, and is gone in a blink. s is where it is remembered */
  function sign(s, key, left, dt) {
    const q = (s[key] ||= { k: 0, t: 0 });
    if (left > 0) {
      if (!q.on) q.t = 0;
      q.on = true;
      q.k = 1;
    } else {
      q.on = false;
      q.k = Math.max(0, q.k - dt / .1);
    }
    q.t += dt;
    if (!q.k) return 0;
    const come = q.t < .1 ? (q.t / .1) * 1.35 : q.t < .22 ? 1.35 - ((q.t - .1) / .12) * .35 : 1;
    const last = q.on && left < 1 ? 1 - .16 * (.5 + .5 * Math.sin(left * 22)) : 1;
    return come * last * q.k;
  }

  function soaking(dt, items, units, pos, sees) {
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      const s = env.state(u);
      if (!u.snQ && !u.snE && !s.snDrop && !s.snSight) continue;
      const a = sign(s, 'snDrop', !u.dead && u.snQ ? u.snQ.t : 0, dt);
      const b = sign(s, 'snSight', !u.dead && u.snE ? u.snE.t : 0, dt);
      const [x, y] = pos(u);
      if (sees && !sees(x, y)) continue;
      const M = build();
      const z = S.high + (u.z || 0) + 5 * Math.sin(env.NOW * 4);
      if (b * S.sight > .5) items.push({ model: M.sight, x, y, z, scale: S.sight * b });
      // with the sight round it the drop sits inside, so it gets smaller
      if (a * S.drop > .5) items.push({ model: M.drop, x, y: y + 1, z: z + 1, scale: S.drop * a * (b > .5 ? .72 : 1) });
    }
  }

  /* her show events. The splash itself comes from snorkel.js */
  function soaked(e) {
    if (e.s !== 'pqpop' || !(S.pop > 0)) return false;
    star(e.x, e.y, 120, S.pop, .3, 0, 0, '#5fb8ff');
    slivers(e.x, e.y, 120, 12, { speed: 900, color: '#5fb8ff' });
    return false;
  }

  return { soaking, soaked };
};
