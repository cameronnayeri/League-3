'use strict';
/* How Jerry's R looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/r.js.
   A STAND-IN in simple shapes until Cameron has picked from the twister references: torn bands going round in a funnel, dark for oil and orange for fire, over his oil and his fire on the street.
   The circle on the street is exactly who it touches. The funnel has gaps, so whoever is inside stays in sight */
(window.JerryFx ||= {}).r = env => {
  const { Geo, hex, R, TX } = env, TAU = Math.PI * 2, BANDS = 12, HIGH = 330;
  let bands = null, now = [], lit = [];
  env.wipe.push(() => { now = []; lit = []; });
  /* one band: three torn pieces of a ring, thick in the middle, as wide as 1. The top edge leans out */
  const band = (light, dark) => {
    const g = Geo(), N = 9, c = [hex(light), hex(dark)];
    for (let p = 0; p < 3; p++) for (let i = 0; i < N; i++) {
      const at = j => { const a = p * TAU / 3 + j / N * 1.8, v = .2 * Math.sin(Math.PI * (j + .15) / (N + .3)), up = .1 * j / N; return [[Math.cos(a) * .94, Math.sin(a) * .94, up - v], [Math.cos(a) * 1.06, Math.sin(a) * 1.06, up + v]]; };
      const [a, b] = at(i), [d, e] = at(i + 1), k = c[p === 1 ? 1 : 0], o = [0, 0];
      for (const t of [[a, d, b], [b, d, e], [a, b, d], [b, e, d]]) g.tri(...t, o, o, o, k, -2); // both sides
    }
    const m = R.mesh([{ v: g.v, tex: TX.white, glow: true }]); m.soft = true; return m;
  };
  const models = () => bands || (bands = { oil: [band('#2f4270', '#141c34'), band('#5f7bab', '#1d2947')], fire: [band('#ff9f2c', '#e63a16'), band('#fff0b6', '#ff6a1f')] });
  return {
    react(e, mine, play) {
      if (e.s === 'jerryrgo') play('pour', e);
      if (e.s === 'jerryrlit') { lit.push({ x: e.x, y: e.y, r: e.r, at: env.NOW }); play('ignite', e); play('breath', e); }
    },
    shot(s, items, x, y) {
      const fire = s.k === 'jerryrfire', T = env.NOW, r = s.w || 170, m = models()[fire ? 'fire' : 'oil'];
      if (s.born == null) s.born = T;
      const age = Math.max(0, T - s.born), up = fire ? 1 : Math.min(1, .25 + age * 3);
      now.push({ x, y, r: r * up, team: s.team, at: T });
      if (fire) env.fireCircle({ x, y, r, t: age + .2, left: 9, seed: 7 });
      else if (env.oilOn()) env.oilPool({ x, y, r, t: age }, r * up, 1);
      for (let i = 0; i < BANDS; i++) {
        const k = (i + .5) / BANDS, w = (34 + (r * .86 - 34) * k ** 1.25) * up, sway = 20 * k;
        items.push({ model: m[i % 2], x: x + Math.sin(T * 5 - k * 3.5) * sway, y: y + Math.cos(T * 4.3 - k * 3.5) * sway, z: 14 + HIGH * k * up, face: -T * (11 - 5 * k) + i * 2.1, size: [w, w, 60 + 50 * k] });
      }
      if (fire && env.FDT > 0) {
        if (Math.random() < env.FDT * 22) { const a = Math.random() * TAU; env.ember(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, 60 + Math.random() * 220, { vz: 150, life: .6 }); }
        if (Math.random() < env.FDT * 7) env.puff(env.SMOKE, x, y, HIGH, { vz: 90, a: 1.5, b: 3, life: .9, pk: 1 });
      }
      return true;
    },
    tick() {
      lit = lit.filter(q => env.NOW >= q.at && env.NOW - q.at < .35);
      for (const q of lit) env.fireBurst(q.x, q.y, 60, q.r * 2, (env.NOW - q.at) / .35);
    },
    /* who it touches: a line in the color of its team */
    under() {
      for (const q of now) if (env.NOW - q.at < .1) { env.pen.circ(q.x, q.y, q.r, 56); env.pen.st(q.team ? '#ff4438' : '#4d7dff', 4); }
      now = [];
    }
  };
};
