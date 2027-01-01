'use strict';
/* Crow's Q, Bounce shot. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-q.js
   One gunshot at the enemy she points at, a champion, a minion or a monster. It then jumps to the closest enemy it has not hit yet, up to qMore times.
   Like Jhin's Q in League: it keeps jumping when whoever it flies to dies on the way, and every enemy it has hit who is dead by the next hit makes that one
   harder, whoever killed them. If the target dies or hides while she aims, nothing is fired and Q is ready again. It uses none of her six shots.
   Show events: crowq { x2, y2, d } the gun goes off, d seconds until the bullet is at x2, y2. crowqhop { t, x2, y2, d, n } the same from enemy to enemy.
   crowqhit { t, dx, dy, n, hard } it hits t, coming that way, n counts from 0, hard is how many of those before are dead */
(root => {
(root.CrowParts ||= {}).q = {
  card: ['Bounce shot', 'Shoot an enemy. The bullet then bounces to the closest enemy it has not hit yet, up to 3 more times. Each enemy it hits that dies makes the next hit stronger.'],
  cd: [7, 6.5, 6, 5.5, 5],
  dmg: { q: ['Each hit', [45, 70, 95, 120, 145], { ad: .55 }] },
  kit: {
    qLen: ['Q range', 550, ' units'], qJump: ['Q bounces up to', 450, ' units'], qMore: ['Q bounces', 3, '', [0, 10, 1]], qKill: ['Q more damage for each kill', 35, '%'],
    qFast: ['Q bullet speed', 3200, '', [500, 8000, 100]], qGap: ['Q wait before each bounce', .05, ' s', [0, .5, .01]], qWait: ['Q aims for', .2, ' s', [.05, 1, .05]], qRest: ['Q stands still after', .1, ' s', [0, 1, .05]]
  },
  quiet: ['qFast', 'qGap', 'qWait', 'qRest'],
  ai: ['at', 'qLen', 0, 0, .8],
  aim: K => ({ ring: K.qLen }),
  make: ({ w, k, dm, cast, rest, move, show, after, damage, dist, CL }) => {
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
    return {
      target: (u, key, c) => prey(u, c),
      q(u, c) {
        const t = prey(u, c), K = k(u);
        if (typeof t === 'string') { show(u, 'no', { say: t }); return false; }
        const way = () => { const d = dist(u, t) || 1; return [(t.x - u.x) / d, (t.y - u.y) / d, d]; };
        move(u, 'attack', K.qWait);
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
