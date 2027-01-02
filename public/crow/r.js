'use strict';
/* Crow's R, Last bullet. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-r.js.
   R loads a special bullet as the last one in her gun (gun.arm), however many it holds (pMag). She fires the others first, as normal attacks, and everybody sees the count over her head.
   The special one is a normal attack that also deals the damage below, more the less health the target has left once it lands. Killing a champion with it
   makes R and E ready again. Before she can fire it she waits pCock seconds while the gun glows and clacks (crowcock), however she got there: here when she
   shot down to it, or pressed R with one shot left, and in gun.skip() for the second roll of E. Not fired within rTime seconds (u.crR) it is gone.
   Pressing R makes E ready, and works in the middle of a roll too.
   From pressing R until the bullet is fired or gone (gun.armed) all her attacks are faster, rAs % of her attack speed at level 1. The wait before the special shot stays pCock.
   The cooldown starts when it is fired or gone. Show events: crowload6 loaded, crowcock, crowlast { x, y } fired at that spot, crowlasthit, crowagain the reset, crowlost */
/* The second kind, rKind 2, is what she starts with. The last bullet is a switch in the testing tools under Practice while you play her. Two of a kind: R takes out
   a second revolver for rDur seconds and fills her gun. Every basic attack, Q's quick shots too, is followed by a shot from her left hand after rGap seconds, never later than
   halfway to her next attack. It deals rPart % of the first one, can crit by itself and triggers everything a basic attack does (second() in engine.js). It uses none of her shots.
   Like Lucian's in League, it goes to somebody else in range when the first one is dead by then. She can walk, roll and use abilities meanwhile.
   With the repeater it is on her back for that time and she fights with two revolvers. The cooldown starts at once.
   Meanwhile she attacks rFast % of her attack speed at level 1 faster. E starts its time over (gun.again(), called by e.js), rAgain times for each R, and without a limit at R's last rank.
   u.crD seconds left, u.crB the shot that is still to come, u.crDN how often E has started it over. Show events: crowtwo they are out, crowtwomore started over, crowtwoaway */
(root => {
const T = 1 / 60;
const part = (root.CrowParts ||= {}).r = {
  card: ['Last bullet', 'Loads a special bullet as the last shot in her gun. This makes her roll ready again, and she attacks faster until the bullet is fired. Everyone sees how many shots are left before it. It is a basic attack that deals bonus damage, more the less health the target has left. Her gun glows and clacks loudly shortly before she can fire it. While it is loaded, she can use her roll a second time to skip straight to it. Killing a champion with it makes R and E ready again.'],
  cd: [90, 75, 60],
  card2: ['Two of a kind', 'Takes out a second revolver for a while and fills her gun. She attacks faster meanwhile, and every basic attack is then followed at once by a second shot from her other hand. It deals part of the damage of the first, can crit by itself and triggers on-hit effects. This works with Quick draw too. Roll starts the time over, once for each use, and as often as she likes at the highest rank.'],
  cd2: [90, 75, 60],
  only: { r: 1, rAs: 1, rMore: 1, rTime: 1, rDur: 2, rPart: 2, rGap: 2, rAgain: 2, rFast: 2 },
  per: { rDur: 'rDurUp' }, quiet: ['rKind', 'rDurUp', 'rGap', 'rOut', 'rAgain'],
  dmg: { r: ['Last bullet', [100, 150, 200], { plus: .5 }] },
  kit: { rAs: ['R attack speed while it is loaded', 50, '%', [0, 200, 5]], rMore: ['R more damage at no health left', 200, '%', [0, 500, 10]], rTime: ['R bullet stays loaded', 15, ' s', [3, 60, 1]],
    rKind: ['R (two revolvers is 2)', 2, ' of 2'], rDur: ['R lasts', 8, ' s', [1, 60, .5]], rDurUp: ['R lasts longer per rank', 2, ' s', [0, 20, .5]], rFast: ['R attack speed with two revolvers', 20, '%', [0, 200, 5]], rPart: ['R second shot deals', 75, '% of the first', [0, 200, 5]],
    rAgain: ['R started over by E, before its last rank', 1, ' times', [0, 10, 1]], rGap: ['R second shot comes after', .12, ' s', [.02, .5, .01]], rOut: ['R takes to draw', .2, ' s', [0, 1, .05]] },
  ai: ['at', 620],
  aim: () => 'now',
  make: ({ w, CL, k, dm, damage, show, move, cd, dist, second }, gun) => {
    const neu = u => k(u).rKind === 2;
    /* ---------- two revolvers ---------- */
    const open = (u, t) => t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && !(t.statue > 0) && !(t.camp && !t.camp.foe) && w.sees(u.team, t);
    /* the first one is dead: a champion in range, or else whoever is closest. Never a building or a camp that is asleep */
    const other = u => {
      let b = null, bd = 1e9;
      for (const t of w.units) {
        if (t.kind === 'building' || (t.kind === 'monster' && !t.tgt) || !open(u, t)) continue;
        const d = dist(u, t) + (t.kind === 'champ' ? 0 : 1e4);
        if (dist(u, t) <= u.range + u.r + t.r && d < bd) { bd = d; b = t; }
      }
      return b;
    };
    const long = u => k(u).rDur + k(u).rDurUp * (Math.max(1, u.rank.r) - 1);
    const two = {
      out(u) {
        const K = k(u);
        cd(u, 'r');
        u.crD = long(u); u.crDN = 0;
        u.crN = gun.size(u); u.crT = 0; if (u.crP > 0) u.crP = Math.min(u.crP, u.crN);
        if (!u.wind) u.atk = Math.max(u.atk, K.rOut);
        move(u, 'twodraw', Math.max(.05, K.rOut)); show(u, 'crowtwo', { v: 'none', d: u.crD });
      },
      tick(u) {
        const B = u.crB;
        if (B && (B.t -= T) <= 1e-6) {
          u.crB = null;
          const t = open(u, B.to) ? B.to : B.to.dead || B.to.gone ? other(u) : null;
          if (t) second(u, t, B.d);
        }
        if (!(u.crD > 0)) return;
        u.crD -= T;
        if (neu(u) && (u.crD > 0 || u.crB || u.wind)) return void (u.crD = Math.max(u.crD, 1e-3)); // the attack she is in is still a double one
        u.crD = 0; u.crN = gun.left(u);
        if (!(u.crT > 0) && !u.dash) move(u, gun.six(u) ? 'twoaway' : 'holster', .3);
        show(u, 'crowtwoaway', { v: 'none' });
      }
    };
    /* it left the gun, or never will. u.crHad is for the server, because dying empties the gun before down() is called here */
    const over = u => { u.crR = u.crHad = 0; cd(u, 'r'); };
    /* for E: can it start the time over, and do it */
    gun.more = u => gun.two(u) && neu(u) && (u.rank.r >= part.cd2.length || (u.crDN || 0) < k(u).rAgain);
    gun.again = u => { if (!gun.more(u)) return; u.crDN = (u.crDN || 0) + 1; u.crD = long(u); show(u, 'crowtwomore', { v: 'none', d: u.crD }); };
    return {
      own: true,
      mid: true, // also in the middle of a roll
      power: (u, t, d) => { u.crF = d; return d; }, // what the shot that leaves now deals, with Q counted
      rate: (u, v) => gun.two(u) ? v + u.def.as * k(u).rFast / 100 : gun.armed(u) ? v + u.def.as * k(u).rAs / 100 : v,
      need: u => gun.two(u) ? 'Both revolvers are out' : gun.armed(u) ? 'The last bullet is already loaded' : '',
      lit: u => gun.armed(u) || gun.two(u),
      tags: u => [gun.armed(u) && { a: 'r', n: gun.left(u), t: u.crR, of: k(u).rTime }, gun.two(u) && { a: 'r', t: u.crD, of: long(u) }],
      note: u => gun.special(u) ? 'last bullet ready' : gun.armed(u) ? 'last bullet loaded' : '',
      r(u) { if (neu(u)) return two.out(u); gun.arm(u); u.crR = k(u).rTime; u.crHad = 1; show(u, 'crowload6', { v: 'none' });
        u.cd.e = 0; /* not E.reset(): a roll that is going on, or only just over, can still be followed by the second one, and after that E is ready */
        gun.fit(u);
        if (gun.special(u) && !gun.pistol(u)) gun.cock(u); /* her next shot is the special one: everybody is warned, and she cannot fire right away */ },
      loosed(u, t, s) {
        if (gun.two(u)) u.crB = { t: Math.min(k(u).rGap, .5 / w.rate(u)), to: t, d: u.crF * k(u).rPart / 100 };
        if (s.special) { s.big = 1; /* sent, so every page knows which one it is */ over(u); show(u, 'crowlast', { v: 'none', x: t.x, y: t.y }); }
        else if (gun.special(u) && !s.pistol) gun.cock(u);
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
      tick(u) { two.tick(u); if (!gun.armed(u) || !(u.crR > 0) || (u.crR -= T) > 0) return; gun.disarm(u); over(u); show(u, 'crowlost', { v: 'none' }); },
      down(u) { if (u.crHad) over(u); u.crD = u.crDN = 0; u.crB = null; }
    };
  }
};
if (typeof module !== 'undefined') module.exports = part;
})(typeof window !== 'undefined' ? window : globalThis);
