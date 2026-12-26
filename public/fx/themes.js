'use strict';
/* The library of effect themes: one effect for each theme (fire, runes, chains, stealth ...), that belong to nobody. The Workshop shows them, /?effects=themes, each with a small picture on its button.
   Nothing here is loaded in a match. The Workshop asks for this file and the five group files when its Themes page is opened.

   Every group is one file, public/fx/themes-<group>.js, so several people can work at once:

     Themes.add('elements', D => {
       D.palette('t fire', { DEEP: '#dc2a14', LIT: '#ff8426', CORE: '#ffedb0' });        // the names of the colors start with 't '
       return [{
         key: 'fire',            small letters, also the name of its picture, public/assets/theme/fire.jpg. No other theme has it
         name: 'Fire',           on the button
         say: 'A ...',           one plain sentence about what you see
         style: 2,               2 flat shapes, 5 hard light. Only a label
         far: 330,               how far away the dummy stands. 330 when it is left out
         lasts: 1.6,             seconds until the last of it is gone
         pic: .3,                the second its picture is taken at
         play(S) { S.play({ ...S.foe }, 1.2, (q, t) => { ... }, { color: 't fire', under: true }); }
       }]; });

     D is everything in paints.js. S is where it happens:
       S.me, S.foe           { x, y, dx, dy, far, reach } for play(): from the champion toward the dummy, or lying on the dummy
       S.u, S.t              the champion and the dummy themselves, for { follow: S.u }
       S.play                play() of restyle.js: S.play(cast, seconds, (q, t, k) => { ... }, { color, under, wait, follow })
       S.move('q', .2)       the champion plays a move, and hits .2 s later
       S.run(300, .6)        the champion is carried 300 units forward (less than 0: back) in .6 s. S.shove(120, .2) the dummy, away from the champion
       S.at(.4, () => ...)   something later
   How it should look, and how to check it: people/Cameron/PARTICLES.md, "The library of themes" */
(() => {
  const GROUPS = [['elements', 'Elements'], ['magic', 'Magic and sky'], ['dark', 'Dark and creatures'], ['arms', 'Weapons and machines'], ['signals', 'Game signals']], made = {};
  let list = null;
  window.Themes = {
    GROUPS,
    add(group, make) { made[group] = make; list = null; },
    /* every theme, in the order of the groups. A file with a mistake is told once, and the others still work */
    list(D) {
      if (list) return list;
      const seen = new Set();
      list = GROUPS.flatMap(([group]) => {
        try { return (made[group] ? made[group](D) : []).map(e => ({ ...e, group })); } catch (e) { console.error('themes-' + group + '.js: ' + (e.stack || e)); return []; }
      }).filter(e => { if (!seen.has(e.key)) return seen.add(e.key); console.error('Two themes are called ' + e.key); return false; });
      return list;
    }
  };
})();
