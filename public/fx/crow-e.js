'use strict';
/* How Crow's E looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/e.js.
   Stand ins: the clouds of dust every champion can use, where she pushes off and where she lands, and a borrowed whoosh. The roll itself is the
   move "roll" (people/Cameron/crow/moves.json), a tuck made in code, and world.js turns her head over heels in it (tumble in her look) */
(window.CrowFx ||= {}).e = env => {
  const rolls = [];
  env.wipe.push(() => { rolls.length = 0; });
  return {
    react(e, mine, play) {
      if (e.s !== 'croweroll') return;
      const u = e.u;
      env.kick(u.x, u.y, 4, e.dx, e.dy, .8);
      rolls.push({ u, at: env.NOW + e.d, dx: e.dx, dy: e.dy });
      play('cdash', { x: u.x, y: u.y });
    },
    tick(items, dt, o) {
      for (let i = rolls.length; i--;) {
        const r = rolls[i];
        if (env.NOW < r.at) continue;
        rolls.splice(i, 1);
        if (r.u.dead) continue;
        const [x, y] = o.pos(r.u);
        env.kick(x, y, 3, r.dx, r.dy, .6);
      }
    }
  };
};
