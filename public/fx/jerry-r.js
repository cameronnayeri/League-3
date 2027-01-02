'use strict';
/* How Jerry's R looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/r.js.
   The drawings are made by people/Cameron/drawn/jerryr.js, after the clips Cameron picked on 2027-01-02, and played by fx/drawn.js. This file only says when and where:
     jroil, jrfire    the twister. big: the far half with the column, small: the near half. They stand in front of and behind the middle, so whoever is inside stays in sight
     jrfoot, jrburn   what goes round on the street, over the same oil and fire as his other abilities
   The circle on the street is exactly who it touches */
(window.JerryFx ||= {}).r = env => {
  const SHEETS = ['jroil', 'jrfire', 'jrfoot', 'jrburn'], DRAWN = 170 /* they are drawn for a foot this wide */, HALF = 90 /* as in jerryr.js */;
  let now = [], oils = [], second = true;
  env.wipe.push(() => { now = []; oils = []; });
  env.drawnFor('smokey', SHEETS, { when: () => second }); // loaded behind the game as soon as he is there, so its first time is not late
  /* three drawings that go along with one shot. When the shot is gone they end where it was, or stop at once when fire takes over */
  const start = (m, tall, flat) => {
    const stays = () => env.NOW - m.at < .12, size = () => m.r / DRAWN;
    const put = (name, more, dy, z) => env.drawn({ name, x: m.x, y: m.y, dx: 1, dy: 0, stays, ...more, at: () => !m.out && { x: m.x, y: m.y + dy * size(), z, size: size() } });
    put(flat, { lie: 1, turn: 1 }, 0, 7);
    put(tall, { big: 1 }, HALF, 0);
    put(tall, {}, -HALF, 0);
  };
  return {
    react(e, mine, play) {
      if (e.s === 'jerryrgo') play('pour', e);
      if (e.s === 'jerryrlit') { play('ignite', e); play('breath', e); }
    },
    shot(s, items, x, y) {
      const fire = s.k === 'jerryrfire', r = s.w || DRAWN, T = env.NOW, first = !s.look, m = s.look ||= { born: T, team: s.team };
      Object.assign(m, { x, y, r, at: T });
      if (first) {
        if (fire) for (const o of oils) if (o.team === m.team && Math.hypot(o.x - x, o.y - y) < r) o.out = true;
        if (!fire) oils = oils.filter(o => T - o.at < 1 && T >= o.at).concat(m);
        start(m, fire ? 'jrfire' : 'jroil', fire ? 'jrburn' : 'jrfoot');
      }
      const age = Math.max(0, T - m.born), up = fire ? 1 : Math.min(1, .4 + age * 2.5);
      now.push({ x, y, r, team: s.team, at: T });
      if (fire) { env.fireCircle({ x, y, r, t: age + .2, left: 9, seed: 7 }); env.light({ x, y, z: 120, r: r * 3, color: '#ff931e', power: .9 * Math.min(1, .3 + age * 2) }); }
      else if (env.oilOn()) env.oilPool({ x, y, r, t: age }, r * up, 1, true);
      return true;
    },
    tick(items, dt, o) { const his = o && o.units && o.units.find(u => u.key === 'smokey'); if (his) second = his.def.kit.vKind === 2; },
    /* who it touches: a line in the color of its team */
    under() {
      for (const q of now) if (env.NOW - q.at < .1) { env.pen.circ(q.x, q.y, q.r, 56); env.pen.st(q.team ? '#ff4438' : '#4d7dff', 4); }
      now = [];
    }
  };
};
