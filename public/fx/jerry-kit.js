'use strict';
/* How the abilities of Jerry's second kit look: this only hands everything on to the file of each ability, fx/jerry-q.js and so on.
   His oil and fire on the street (the zones oil, slick, flame) are drawn already, in every style: fx/smokey.js and fx/smokey-cel.js.

   A file is  (window.JerryFx ||= {}).q = env => ({ ... })  and returns any of these. All of them are drawing only:
     react(e, mine, play)          a show event of his whose name starts with jerry: e.s its name, e.u he, and whatever A.show was given.
                                   mine: it is your own champion. play('name', { x, y }) plays a sound. Give A.show v: 'none', or a flat ring is drawn too
     tick(items, dt, o)            once a picture. Put models on items. o.units, o.pos(u) gives [x, y] as drawn, o.sees(x, y) is false in the fog
     under(units, pos)             once a picture, for marks on the street with env.pen
     ground(z, col)                a zone of his on the street (A.zone) whose name starts with jerry, col the color of its team. Return true when it is drawn here
     air(z, items)                 a zone of his in the air. Return true too
     shot(s, items, x, y, dx, dy)  a shot of his (A.beam) whose name starts with jerry. Return true
   Ready to use on env: fireCircle, fireSpot, fireTail, fireBurst (fx/flames.js). In style 2 a part 'jerry...' in fx/smokey-cel.js goes first (fx/restyle.js).
   Use the clock of the match, env.NOW, and empty your lists in env.wipe.push(() => ...) */
(window.Effects ||= {}).jerryKit = env => {
  const all = [...'qwer'].map(k => window.JerryFx[k](env)), his = s => String(s).startsWith('jerry');
  const first = (n, ...a) => all.some(p => p[n] && p[n](...a)), each = (n, ...a) => { for (const p of all) if (p[n]) p[n](...a); };
  return { jerryKit: {
    react: (e, mine, play) => { if (his(e.s)) each('react', e, mine, play); },
    tick: (items, dt, o) => each('tick', items, dt, o),
    under: (units, pos) => each('under', units, pos),
    ground: (z, col) => his(z.k) && first('ground', z, col),
    air: (z, items) => his(z.k) && first('air', z, items),
    shot: (s, ...a) => his(s.k) && first('shot', s, ...a)
  } };
};
