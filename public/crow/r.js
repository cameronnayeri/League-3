'use strict';
/* Crow's R, Last bullet. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-r.js.
   R loads a special bullet as the last one in her gun (gun.arm), however many it holds (pMag). She fires the others first, as normal attacks, and everybody sees the count over her head.
   The special one is a normal attack that also deals the damage below, more the less health the target has left once it lands. Killing a champion with it
   makes R and E ready again. Before she can fire it she waits pCock seconds while the gun glows and clacks (crowcock), however she got there: here when she
   shot down to it, or pressed R with one shot left, and in gun.skip() for the second roll of E. Not fired within rTime seconds (u.crR) it is gone.
   Pressing R makes E ready, and works in the middle of a roll too.
   From pressing R until the bullet is fired or gone (gun.armed) all her attacks are faster, rAs % of her attack speed at level 1. The wait before the special shot stays pCock.
   The cooldown starts when it is fired or gone. Show events: crowload6 loaded, crowcock, crowlast { x, y } fired at that spot, crowlasthit, crowagain the reset, crowlost */
(root => {
const T = 1 / 60;
const part = (root.CrowParts ||= {}).r = {
  card: ['Last bullet', 'Loads a special bullet as the last shot in her gun. This makes her roll ready again, and she attacks faster until the bullet is fired. Everyone sees how many shots are left before it. It is a basic attack that deals bonus damage, more the less health the target has left. Her gun glows and clacks loudly shortly before she can fire it. While it is loaded, she can use her roll a second time to skip straight to it. Killing a champion with it makes R and E ready again.'],
  cd: [90, 75, 60],
  dmg: { r: ['Last bullet', [100, 150, 200], { plus: .5 }] },
  kit: { rAs: ['R attack speed while it is loaded', 50, '%', [0, 200, 5]], rMore: ['R more damage at no health left', 200, '%', [0, 500, 10]], rTime: ['R bullet stays loaded', 15, ' s', [3, 60, 1]] },
  ai: ['at', 620],
  make: ({ CL, k, dm, damage, show, cd }, gun) => {
    /* her next shot is the special one: everybody is warned, and she cannot fire right away */
    const cock = u => { const d = k(u).pCock; u.wind = null; u.atk = Math.max(u.atk, d); show(u, 'crowcock', { v: 'none', d }); };
    /* it left the gun, or never will. u.crHad is for the server, because dying empties the gun before down() is called here */
    const over = u => { u.crR = u.crHad = 0; cd(u, 'r'); };
    return {
      own: true,
      mid: true, // also in the middle of a roll
      rate: (u, v) => gun.armed(u) ? v + u.def.as * k(u).rAs / 100 : v,
      need: u => gun.armed(u) ? 'The last bullet is already loaded' : '',
      lit: u => gun.armed(u),
      tags: u => [gun.armed(u) && { a: 'r', n: gun.left(u), t: u.crR, of: k(u).rTime }],
      note: u => gun.special(u) ? 'last bullet ready' : gun.armed(u) ? 'last bullet loaded' : '',
      r(u) { gun.arm(u); u.crR = k(u).rTime; u.crHad = 1; show(u, 'crowload6', { v: 'none' });
        u.cd.e = 0; /* not E.reset(): a roll that is going on, or only just over, can still be followed by the second one, and after that E is ready */
        if (gun.special(u)) cock(u); },
      loosed(u, t, s) {
        if (s.special) { s.big = 1; /* sent, so every page knows which one it is */ over(u); show(u, 'crowlast', { v: 'none', x: t.x, y: t.y }); }
        else if (gun.special(u)) cock(u);
      },
      landed(u, t, d, s) {
        if (CL || !s || !s.special) return;
        /* towers only take the normal attack */
        if (!t.dead && t.kind !== 'building') damage(u, t, dm(u, 'r') * (1 + k(u).rMore / 100 * (1 - Math.max(0, t.hp) / t.max)), { spell: 1 });
        show(u, 'crowlasthit', { v: 'none', x: t.x, y: t.y });
        if (!t.dead || t.kind !== 'champ') return;
        u.cd.r = 0;
        const E = root.CrowParts.e; if (E.reset) E.reset(u); else u.cd.e = 0;
        show(u, 'crowagain', { v: 'none' });
      },
      tick(u) { if (!gun.armed(u) || !(u.crR > 0) || (u.crR -= T) > 0) return; gun.disarm(u); over(u); show(u, 'crowlost', { v: 'none' }); },
      down(u) { if (u.crHad) over(u); }
    };
  }
};
if (typeof module !== 'undefined') module.exports = part;
})(typeof window !== 'undefined' ? window : globalThis);
