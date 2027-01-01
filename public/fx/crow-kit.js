'use strict';
/* How Crow's abilities look: this only hands everything on to the file of each ability, fx/crow-q.js and so on, and fx/crow-bird.js and fx/crow-long.js for her passive.
   Her basic attack is not in here. world.js makes it once and gives it env, the drawing tools every effect shares (kit.js, library.js, paints.js ...).

   A file is  (window.CrowFx ||= {}).q = env => ({ ... })  and returns any of these. All of them are drawing only:
     react(e, mine, play)          a show event of hers: e.s its name, e.u she, and whatever A.show was given (x, y, t, d, dx, dy ...).
                                   mine: it is your own champion. play('name', { x, y }) plays a sound, leave the spot out to hear it everywhere
     tick(items, dt, o)            once a picture. Put models on items. o.units, o.pos(u) gives [x, y] as drawn, o.sees(x, y) is false in the fog
     under(units, pos)             once a picture, for marks on the street with env.pen
     ground(z, col)                a zone of hers on the street (A.zone), col the color of its team. Return true when it is drawn here
     air(z, items)                 a zone of hers in the air. Return true too
     shot(s, items, x, y, dx, dy)  a shot of hers (A.beam or A.send) with a name that starts with crow. Return true
   Use the clock of the match, env.NOW, and empty your lists in env.wipe.push(() => ...). A file can also set its button's picture: ICONS['crow.q'] = 'data:...' */
(window.Effects ||= {}).crowKit = env => {
  const all = ['bird', 'long', 'q', 'w', 'e', 'r'].map(k => window.CrowFx[k](env));
  const first = (n, ...a) => all.some(p => p[n] && p[n](...a)), each = (n, ...a) => { for (const p of all) if (p[n]) p[n](...a); };
  /* she works the lever a moment after every shot, sooner when she shoots faster. Only its sound, on the clock of the match */
  const LEVER = .21;
  let levers = [];
  env.wipe.push(() => { levers = []; });
  const hers = s => String(s).startsWith('crow');
  return { crowKit: {
    react(e, mine, play) { if (hers(e.s)) each('react', e, mine, play); },
    lever(u, loud, play) { levers.push({ u, loud, play, t: LEVER * Math.min(1, u.def.as / ((env.RATE && env.RATE(u)) || u.as || u.def.as)) }); },
    tick(items, dt, o) {
      levers = levers.filter(l => l.u.dead ? false : (l.t -= dt) > 0 || (l.play('crowlever', l.u, 1, l.loud), false));
      each('tick', items, dt, o);
    },
    wait: (her, items, t) => each('wait', her, items, t), // on the home screen
    birds: () => all[0].birds, // for the tests and the tools
    under: (units, pos) => each('under', units, pos),
    ground: (z, col) => hers(z.k) && first('ground', z, col),
    air: (z, items) => hers(z.k) && first('air', z, items),
    shot: (s, ...a) => hers(s.k) && first('shot', s, ...a)
  } };
};
