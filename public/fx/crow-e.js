'use strict';
/* How Crow's E looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/e.js.
   In style 2 her dust is drawn by crow-cel.js. The clouds in here, which every champion can use, are only for the Current look. The whoosh is borrowed. The roll itself is
   Cameron's Mixamo dive roll, the move "roll". build.py takes the turn head over heels out of it and writes it into crow.json (tumble), and world.js turns her while it plays */
(window.CrowFx ||= {}).e = env => {
  const rolls = [];
  env.wipe.push(() => { rolls.length = 0; });
  const plain = () => !env.styleSwitch || env.styleSwitch.mode() === 'now';
  return {
    react(e, mine, play) {
      if (e.s !== 'croweroll') return;
      const u = e.u;
      if (plain()) { env.kick(u.x, u.y, 4, e.dx, e.dy, .8); rolls.push({ u, at: env.NOW + e.d, dx: e.dx, dy: e.dy }); }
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
