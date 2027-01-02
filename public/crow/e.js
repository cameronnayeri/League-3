'use strict';
/* Crow's E, the roll. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-e.js.
   One roll toward the cursor, always the same length, that fills her gun. While the special bullet of R is in the gun and not next yet, E again
   during the roll (or for eMore seconds after it) rolls once more, toward the cursor as it was at that press, and her gun goes straight to the last shot.
   eMore fits one basic attack between the two rolls and is too short for two, also at the highest attack speed. Once she aims that attack, E waits for the shot (tied).
   u.crE: seconds left to press again. u.crGo: the second press, kept until the first roll is over. Another key pressed after it comes after both rolls */
(root => {
const T = 1 / 60;
(root.CrowParts ||= {}).e = {
  card: ['Roll', 'A short roll that fills her gun and makes her next basic attack ready at once. While her Last bullet is loaded, press E again during the roll or right after it to roll a second time. There is just enough time for one basic attack in between. The second roll brings her gun straight to the last bullet.'],
  cd: [20, 18.5, 17, 15.5, 14],
  dmg: {},
  kit: { eLen: ['E roll', 300, ' units'], eTime: ['E roll takes', .35, ' s', [.1, 1, .01]], eLen2: ['E second roll', 300, ' units'], eTime2: ['E second roll takes', .35, ' s', [.1, 1, .01]],
    eMore: ['E can be pressed again until after the roll', .4, ' s', [0, 2, .05]], eRest: ['E stands still after the roll', .05, ' s', [0, 1, .05]] },
  quiet: ['eTime', 'eTime2', 'eMore', 'eRest'],
  ai: ['away', 330, 0, 0, .4, 'hurt'],
  aim: (K, u, w) => [{ lane: w.again(u, 'e') > 0 ? K.eLen2 : K.eLen, wide: u.r, from: 0 }],
  /* R calls this after a kill: the next E is a first roll again, and ready */
  /* with the second kind of R there is no special bullet to roll to */
  ways: K => K.rKind === 2 ? { text: ['Roll', 'A short roll that fills her gun and makes her next basic attack ready at once. While she has both revolvers out it starts their time over, once for each use of Two of a kind, and as often as she likes when that is at its highest rank.'], hide: ['eLen2'] } : {},
  reset(u) { u.cd.e = 0; u.crE = 0; u.crGo = null; },
  make: ({ w, k, aim, march, move, show, rest }, gun) => {
    const more = u => u.crE > 0 && gun.armed(u) && !gun.special(u);
    const roll = (u, c, two) => {
      const K = k(u), a = aim(u, c), len = two ? K.eLen2 : K.eLen, left = Math.max(1, march(u, a[0], a[1], len)), d = Math.max(.05, (two ? K.eTime2 : K.eTime) * Math.max(.6, left / Math.max(1, len))); // a wall makes it shorter, but never a blink
      u.path = null; u.fx = a[0]; u.fy = a[1]; u.crGo = null; u.crE = two ? 0 : d + K.eMore;
      move(u, 'roll', d); show(u, 'croweroll', { v: 'none', dx: a[0], dy: a[1], r: left, d, n: two ? 2 : 1 });
      u.dash = { dx: a[0], dy: a[1], left, v: left / d, step() {
        if (!two && u.sbuf && u.sbuf.k === 'e') { u.crGo = u.sbuf; u.sbuf = null; }
        if (u.dash.left > .01) return;
        const go = u.crGo; u.crGo = null;
        if (go && more(u) && !(u.stun > 0)) { u.crLate = u.sbuf; u.sbuf = go; } /* the engine takes it up as soon as the roll is over */ else rest(u, K.eRest);
      } };
    };
    return {
      again: u => more(u) ? u.crE : 0,
      lit: u => more(u) || (gun.more(u) && !(u.cd.e > 0)), // it would start R's time over
      e(u, c) {
        const two = more(u), late = two ? u.crLate : null;
        u.crLate = null;
        u.atk = 0; // both rolls ready her next basic attack. Only the warning before the special bullet still runs (gun.cock)
        if (two) gun.skip(u); else if (!gun.special(u)) gun.reload(u);
        roll(u, c, two); gun.again(u);
        if (late) u.sbuf = late;
      },
      /* pressed while she aims the attack in between: the shot leaves first, and the time to press does not run out while it waits */
      tied: (u, k) => k === 'e' && !!u.wind && more(u),
      tick(u) { if (u.crE > 0 && !(u.wind && u.sbuf && u.sbuf.k === 'e')) u.crE = Math.max(0, u.crE - T); },
      down(u) { u.crGo = u.crLate = null; }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
