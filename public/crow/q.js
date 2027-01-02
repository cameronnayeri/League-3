'use strict';
/* Crow's Q, Bounce shot. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-q.js
   One gunshot at the enemy she points at, a champion, a minion or a monster. It then jumps to the closest enemy it has not hit yet, up to qMore times.
   Like Jhin's Q in League: it keeps jumping when whoever it flies to dies on the way, and every enemy it has hit who is dead by the next hit makes that one
   harder, whoever killed them. If the target dies or hides while she aims, nothing is fired and Q is ready again. It uses none of her shots.
   Show events: crowq { x2, y2, d } the gun goes off, d seconds until the bullet is at x2, y2. crowqhop { t, x2, y2, d, n } the same from enemy to enemy.
   crowqhit { t, dx, dy, n, hard } it hits t, coming that way, n counts from 0, hard is how many of those before are dead */
/* The second kind, qKind 2, is what she starts with. The bounce shot is a switch in the testing tools under Practice while you play her. Quick draw: Q takes out her pistol and readies her attack.
   Her next qPMag basic attacks come from it: fast, hard, and only qFar units far. It goes away after the last one, after qPStay seconds without a shot, or
   with Q again, and only then the cooldown starts. Her repeater stays as it was: its shots, its reload and a loaded special bullet wait.
   With the revolver (six in crow.js) it is the same gun: Q fills it, and the quick shots are the ones in it.
   Show events: crowpdraw { d } it comes out, crowpaway it goes back */
(root => {
const T = 1 / 60;
(root.CrowParts ||= {}).q = {
  card: ['Bounce shot', 'Shoot an enemy. The bullet then bounces to the closest enemy it has not hit yet, up to 3 more times. Each enemy it hits that dies makes the next hit stronger.'],
  cd: [7, 6.5, 6, 5.5, 5],
  card2: ['Quick draw', 'Takes out her pistol. Her next 6 basic attacks are shot with it: very fast and hard, but from much closer. Her repeater keeps its shots meanwhile. Press Q again to put the pistol away early. The cooldown starts once it is away.'],
  cd2: [12, 11, 10, 9, 8],
  only: { q: 1, qLen: 1, qJump: 1, qMore: 1, qKill: 1, q2: 2, qFar: 2, qPMag: 2, qPAs: 2, qPStay: 2 },
  dmg: { q: ['Each hit', [45, 70, 95, 120, 145], { ad: .55 }], q2: ['Each shot', [15, 25, 35, 45, 55], { ad: .6, kit: 'qP' }] },
  kit: {
    qLen: ['Q range', 550, ' units'], qJump: ['Q bounces up to', 450, ' units'], qMore: ['Q bounces', 3, '', [0, 10, 1]], qKill: ['Q more damage for each kill', 35, '%'],
    qFast: ['Q bullet speed', 3200, '', [500, 8000, 100]], qGap: ['Q wait before each bounce', .05, ' s', [0, .5, .01]], qWait: ['Q aims for', .2, ' s', [.05, 1, .05]], qRest: ['Q stands still after', .1, ' s', [0, 1, .05]],
    qKind: ['Q (the pistol is 2)', 2, ' of 2'], qPMag: ['Q pistol shots', 6, '', [1, 20, 1]], qFar: ['Q pistol range', 310, ' units'], qPAs: ['Q pistol attack speed', 300, '%', [0, 800, 10]], qPCap: ['Q pistol shoots at most', 5, ' times a second', [1, 10, .5]],
    qPDmg: ['Q pistol damage at rank 1', 15, '', [0, 300, 5]], qPUp: ['Q pistol damage added per rank', 10, '', [0, 100, 1]], qPAd: ['Q pistol damage from attack damage', 60, '%', [0, 300, 5]],
    qPStay: ['Q pistol stays out without a shot', 4, ' s', [1, 20, .5]], qPOut: ['Q pistol takes to draw', .2, ' s', [0, 1, .05]], qPBack: ['Q wait for the repeater after the pistol', .25, ' s', [0, 1, .05]]
  },
  quiet: ['qFast', 'qGap', 'qWait', 'qRest', 'qKind', 'qPCap', 'qPDmg', 'qPUp', 'qPAd', 'qPOut', 'qPBack'],
  ai: ['at', 'qLen', 0, 0, .8],
  aim: K => K.qKind === 2 ? 'now' : { ring: K.qLen },
  make: ({ w, k, dm, cast, rest, move, show, after, damage, dist, cd, CL }, gun) => {
    const KINDS = ['champ', 'minion', 'monster'];
    const open = (u, t) => KINDS.includes(t.kind) && t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && !(t.camp && !t.camp.foe) && w.sees(u.team, t);
    /* whoever is under the cursor, or the closest to it. Of two she could mean, a champion */
    const prey = (u, c) => {
      let b = null, bd = 1e9, far = false;
      for (const t of w.units) {
        if (!open(u, t)) continue;
        const d = Math.max(0, Math.hypot(t.x - c.x, t.y - c.y) - t.r) + (t.kind === 'champ' ? 0 : 30);
        if (d > 300) continue;
        if (dist(u, t) > k(u).qLen + u.r + t.r) { far = true; continue; }
        if (d < bd) { bd = d; b = t; }
      }
      return b || (far ? 'Out of range' : 'Point at an enemy');
    };
    const time = (u, a, b) => dist(a, b) / Math.max(1, k(u).qFast);
    const next = (u, at, hit) => {
      let b = null, bd = 1e9;
      for (const t of w.units) {
        if (hit.includes(t) || !open(u, t)) continue;
        const d = dist(at, t);
        if (d <= k(u).qJump + t.r && d < bd) { bd = d; b = t; }
      }
      return b;
    };
    /* only the server: the bullet gets to t, then goes on from there */
    const land = (u, t, hit, each, dx, dy) => {
      const K = k(u), hard = hit.filter(q => q.dead).length;
      /* the spot is kept, so a body that is taken away or a champion who blinks cannot move the next bounce */
      const at = { x: t.x, y: t.y };
      if (!t.dead && !t.gone && !(t.inv > 0)) {
        show(u, 'crowqhit', { v: 'none', sly: 1, t, ...at, dx, dy, n: hit.length, hard });
        damage(u, t, each * (1 + K.qKill / 100 * hard), { spell: 1 });
      }
      hit.push(t);
      if (hit.length > K.qMore) return;
      after(K.qGap, () => {
        const q = next(u, at, hit);
        if (!q) return;
        const d = time(u, at, q), l = dist(at, q) || 1, dx = (q.x - at.x) / l, dy = (q.y - at.y) / l;
        show(u, 'crowqhop', { v: 'none', sly: 1, t: q, ...at, x2: q.x, y2: q.y, d, n: hit.length });
        after(d, () => land(u, q, hit, each, dx, dy));
      });
    };
    /* ---------- the pistol ---------- */
    const neu = u => k(u).qKind === 2, out = u => gun.pistol(u);
    /* linger: it stays in her hand that long after its last shot, only to look at */
    const reach = u => (out(u) ? k(u).qFar : u.def.range);
    const gone = (u, linger) => { u.crP = u.crQ = 0; u.crPT = linger; u.range = reach(u); cd(u, 'q'); };
    /* the pistol goes back to her hip. Her next shot cuts it short */
    const back = (u, d = .3) => { if (gun.six(u) && u.crT > 0) return; /* empty: she reloads instead */ move(u, gun.two(u) ? 'twohipup' : gun.six(u) ? 'hipup' : 'holster', d); show(u, 'crowpaway', { v: 'none' }); };
    gun.away = (u, quiet) => {
      gone(u, 0);
      u.wind = null; u.atk = Math.max(u.atk, k(u).qPBack);
      back(u);
      if (!quiet && gun.special(u)) gun.cock(u); // the special bullet is next: everybody is warned again
    };
    /* R with the revolver at her waist: its last shot is the special one now, and that is no quick shot */
    /* the special bullet comes right after the last quick shots: everybody hears it while she fires those, so it has nothing to wait for */
    const heads = u => { if (gun.six(u) && gun.armed(u) && !u.crQ && u.crP > 0 && u.crP <= root.Crow.soon(u)) gun.warn(u); };
    gun.fit = u => { if (!gun.six(u) || !out(u)) return; u.crP = Math.min(u.crP, gun.left(u) - 1); if (u.crP < 1) gun.away(u, true); else heads(u); };
    const draw = u => {
      const K = k(u), one = gun.six(u);
      if (one) gun.reload(u);
      u.crP = one ? Math.max(1, gun.left(u) - (gun.armed(u) ? 1 : 0)) : Math.round(K.qPMag); u.crPT = K.qPStay; u.crPG = .5; u.crK = u.crQ = 0;
      u.range = reach(u); u.atk = K.qPOut; // ready as soon as it is out
      move(u, gun.two(u) ? 'twohipdraw' : one ? 'hipdraw' : 'draw', Math.max(.05, K.qPOut)); show(u, 'crowpdraw', { v: 'none', d: K.qPOut }); heads(u);
    };
    return {
      own: true,
      again: u => (out(u) ? u.crPT : 0),
      need: u => (out(u) && u.crPG > 0 ? 'Not yet' : ''), // a double tap does not put it away at once
      lit: u => out(u),
      tags: u => [out(u) && { a: 'q', n: u.crP, t: u.crPT, of: k(u).qPStay }],
      note: u => (out(u) ? `${u.crP} ${gun.six(u) ? 'quick' : 'pistol'} shots` : ''),
      reach,
      cap: u => (out(u) ? k(u).qPCap : 0),
      rate: (u, v) => (out(u) ? v + u.def.as * k(u).qPAs / 100 : v),
      power: (u, t, d) => { const K = k(u); return out(u) ? K.qPDmg + K.qPUp * (Math.max(1, u.rank.q) - 1) + K.qPAd / 100 * u.ad : d; },
      loosed(u, t, s) {
        if (!out(u)) return;
        const quick = 1 / w.rate(u); // from one quick shot to the next
        s.pistol = 1; u.crP--; u.crPT = k(u).qPStay;
        heads(u);
        if (u.crP > 0) return;
        if (gun.six(u) && gun.special(u)) { // the same gun goes on: one turn round her finger, and the special bullet leaves when the next quick shot would have
          gone(u, .1); u.crPH = 0;
          u.atk = Math.max(0, quick - u.def.wind / w.rate(u), u.crK);
          back(u, u.atk > .3 ? .3 : Math.min(.2, quick * .8));
          return;
        }
        gone(u, .15); u.crPH = 1;
        u.atk = Math.max(u.atk, .25 + k(u).qPBack);
        if (gun.special(u)) gun.cock(u);
      },
      tick(u) {
        if (u.crPG > 0) u.crPG -= T;
        if (out(u) && !neu(u)) gun.away(u); // switched to the other kind meanwhile
        if (u.crPT > 0 && !(out(u) && u.wind) && (u.crPT -= T) <= 1e-6) { u.crPT = 0; if (out(u)) gun.away(u); else if (u.crPH) { u.crPH = 0; if (!u.cast && !u.dash) back(u); } }
        u.range = reach(u);
      },
      down(u) { if (out(u)) gone(u, 0); u.crPT = u.crPG = 0; },
      /* bots take it out when somebody is close enough for it, and never put it away */
      wait: (u, key, t) => neu(u) && (out(u) || dist(u, t) > k(u).qFar + u.r + t.r),
      target: (u, key, c) => neu(u) ? null : prey(u, c),
      q(u, c) {
        if (out(u)) return void gun.away(u);
        if (neu(u)) return void draw(u);
        const t = prey(u, c), K = k(u);
        if (typeof t === 'string') { show(u, 'no', { say: t }); return false; }
        const way = () => { const d = dist(u, t) || 1; return [(t.x - u.x) / d, (t.y - u.y) / d, d]; };
        cd(u, 'q');
        move(u, gun.two(u) ? 'twoshot' : gun.six(u) ? 'gunshot' : 'attack', K.qWait);
        cast(u, way(), K.qWait, () => {
          if (!open(u, t)) { u.cd.q = 0; return; }
          const a = way(), d = time(u, u, t);
          u.fx = a[0]; u.fy = a[1];
          rest(u, K.qRest);
          show(u, 'crowq', { v: 'none', dx: a[0], dy: a[1], x2: t.x, y2: t.y, d });
          if (!CL) { const each = dm(u, 'q'); after(d, () => land(u, t, [], each, a[0], a[1])); }
        });
        u.cast.step = () => { if (!t.dead) { const a = way(); u.fx = a[0]; u.fy = a[1]; } }; // she keeps the gun on them
      }
    };
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
