'use strict';
/* Crow's E, the roll. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-e.js.
   One roll toward the cursor, always the same length, that fills her gun. While the special bullet of R is in the gun and not next yet, E again
   during the roll (or just after it) rolls once more, toward the cursor as it was at that press, and her gun goes straight to the last shot.
   u.crE: seconds left to press again. u.crGo: the second press, kept until the first roll is over. Another key pressed after it comes after both rolls */
(root => {
const T = 1 / 60;
(root.CrowParts ||= {}).e = {
  card: ['Roll', 'A short roll that fills her gun. While her Last bullet is loaded, press E again during the roll to roll a second time. That brings her gun straight to the last bullet.'],
  cd: [20, 18.5, 17, 15.5, 14],
  dmg: {},
  kit: { eLen: ['E roll', 300, ' units'], eTime: ['E roll takes', .35, ' s', [.1, 1, .01]], eLen2: ['E second roll', 300, ' units'], eTime2: ['E second roll takes', .35, ' s', [.1, 1, .01]],
    eMore: ['E can be pressed again until after the roll', .25, ' s', [0, 2, .05]], eRest: ['E stands still after the roll', .05, ' s', [0, 1, .05]] },
  quiet: ['eTime', 'eTime2', 'eMore', 'eRest'],
  ai: ['away', 330, 0, 0, .4, 'hurt'],
  aim: (K, u, w) => [{ lane: w.again(u, 'e') > 0 ? K.eLen2 : K.eLen, wide: u.r, from: 0 }],
  /* R calls this after a kill: the next E is a first roll again, and ready */
  reset(u) { u.cd.e = 0; u.crE = 0; u.crGo = null; },
  make: ({ w, k, aim, march, move, show, rest }, gun) => {
    const more = u => u.crE > 0 && gun.armed(u) && !gun.special(u);
    /* full again. In the middle of a reload she could not shoot because of it, so what is left is only the normal time since her last shot */
    const fill = u => { const left = gun.loading(u); gun.reload(u); if (left > 0) u.atk = Math.max(0, 1 / w.rate(u) - (k(u).pLoad - left)); };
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
      lit: u => more(u),
      e(u, c) {
        const two = more(u), late = two ? u.crLate : null;
        u.crLate = null;
        if (two) gun.skip(u); else if (!gun.special(u)) fill(u);
        roll(u, c, two);
        if (late) u.sbuf = late;
      },
      tick(u) { if (u.crE > 0) u.crE = Math.max(0, u.crE - T); },
      down(u) { u.crGo = u.crLate = null; }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
