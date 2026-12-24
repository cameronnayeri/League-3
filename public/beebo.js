'use strict';
/* Beebo's bomb and bat. Omie's. Not finished: only Q and W are real, and only the Workshop has him.
   The bomb is a ball with a height and a speed. Q always tosses it the same way. When the bat meets it, two things decide what happens:
     where it is from his body       that is the way it flies
     how high it is at that moment   too early: nearly straight up. A little early: a home run, over walls and heads. At bat height: straight and fast,
                                     into anything. Too late: it slides along the street
   There are no four moves in here. strike() is one curve, and every moment in between works too.
   champs.js adds him to the cast, its guide at the top says what each part of a block is. How the bomb looks is in fx/beebo.js

   The bomb is the zone `bbbomb`: x, y, h how high, vx, vy, vz its speed, top the highest it got, how: toss, up, home, level, slide or rest, fuse: seconds left */
(root => {
const T = 1 / 60, mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;

/* what a hit at this height does. up: how steep it leaves, in degrees. how: the name, for the sound, the damage and the line in the Workshop.
   early: 0 at bat height, 1 at the top or still on its way up, under 0 below the bat */
const strike = (z, K) => {
  const far = z.h - K.wHigh, early = z.vz > 0 && z.how !== 'rest' ? 1 : far > 0 ? cl(far / Math.max(1, z.top - K.wHigh), 0, 1) : far / Math.max(1, K.wHigh);
  if (z.how === 'rest' || far < -K.wBand || (z.down && far < K.wBand)) return { how: 'slide', up: 0, early };
  if (z.vz <= 0 && far <= K.wBand) return { how: 'level', up: 0, early };
  const edge = K.wBand / Math.max(1, z.top - K.wHigh), k = cl((early - edge) / Math.max(.01, K.wSteep / 100 - edge), 0, 1);
  const up = mix(K.wLow, K.wUp, k * k * (3 - 2 * k));
  return { how: up > 68 ? 'up' : 'home', up, early };
};

const rules = ({ w, k, dm, aim, cone, hits, damage, shove, zone, show, move, CL, dist }) => {
  const mine = u => w.zones.filter(z => z.k === 'bbbomb' && z.own === u && !z.done);
  const blocked = (x, y) => { const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? 2 : n.clr[j * n.W + i] < 1 ? 1 : 0; };
  const boom = (u, z) => {
    if (z.done) return; const K = k(u), much = { level: K.qLevel, drop: K.qLevel, home: K.qHome, slide: K.qSlide, up: K.qUp }[z.how] || K.qLeft, r = z.r * (z.how === 'home' ? K.qWider / 100 : 1);
    z.done = 1; show(u, 'bbboom', { v: 'blast', x: z.x, y: z.y, r, tint: '#ff8a2a', how: z.how, h: z.h });
    hits(u, z.x, z.y, r, t => { damage(u, t, dm(u, 'q') * much / 100, { spell: 1 }); if (!t.dead && t.kind !== 'building') { const d = dist(z, t) || 1; shove(t, (t.x - z.x) / d, (t.y - z.y) / d, K.qPush, { v: 700, ease: 1 }); } });
  };
  /* one step of a bomb in the air or on the street */
  const fly = (u, z) => {
    const K = k(u); z.age += T; if ((z.fuse -= T) <= 0) return boom(u, z);
    const low = z.h < K.qOver, x = z.x + z.vx * T, y = z.y + z.vy * T, wall = z.vx || z.vy ? blocked(x, y) : 0;
    if (wall === 2 || (wall && z.how === 'level')) return boom(u, z);
    if (wall && low) { if (blocked(x, z.y)) z.vx *= -.6; if (blocked(z.x, y)) z.vy *= -.6; } else { z.x = x; z.y = y; }
    if (z.how === 'level') { if ((z.left -= K.wFast * T) <= 0) { z.how = 'drop'; z.vx *= .3; z.vy *= .3; } } // ran out of speed: it drops from here
    else if (z.how === 'slide') { z.h += (K.qSize - z.h) * Math.min(1, T * 14); const v = Math.hypot(z.vx, z.vy), n = Math.max(0, v - z.drag * T); if (n <= 0) return boom(u, z); z.vx *= n / v; z.vy *= n / v; }
    else if (z.how !== 'rest') {
      z.vz -= (z.how === 'toss' ? K.qFall : K.wFall) * T; z.h += z.vz * T; z.top = Math.max(z.top, z.h);
      if (z.h <= K.qSize) { z.h = K.qSize; if (z.how !== 'toss') return boom(u, z); z.down = 1; if (-z.vz * K.qBounce / 100 > 60) z.vz *= -K.qBounce / 100; else { z.vz = 0; z.how = 'rest'; } z.vx = z.vy = 0; z.top = z.h + z.vz ** 2 / (2 * K.qFall); }
    }
    if ((z.how === 'level' || z.how === 'slide' || z.how === 'drop' || (z.how === 'home' && z.vz < 0)) && z.h < K.qOver && !CL) for (const t of w.units) if (t.team !== u.team && !t.dead && !t.gone && !(t.inv > 0) && t.kind !== 'building' && !(t.kind === 'monster' && !t.camp.foe && z.how === 'home') && dist(t, z) < t.r + K.qSize) return boom(u, z);
  };
  /* the bat meets it, or only the air in front of him */
  const meet = (u, c) => {
    const K = k(u), z = mine(u).filter(z => dist(u, z) < K.wReach + K.qSize && z.h < K.wTall).sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (!z) {
      const a = aim(u, c); show(u, 'bbswing', { v: 'none' });
      cone(u, u.x, u.y, a[0], a[1], K.wReach, K.wDeg, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); if (!t.dead && t.kind !== 'building') shove(t, a[0], a[1], K.wPush, { v: 900, ease: 1 }); }); return;
    }
    const d = dist(u, z), a = d > 12 ? [(z.x - u.x) / d, (z.y - u.y) / d] : aim(u, c), S = strike(z, K); u.fx = a[0]; u.fy = a[1];
    const was = z.h, cos = Math.cos(S.up * RAD), v = S.how === 'level' ? K.wFast : S.how === 'slide' ? K.wSlide : K.wHome;
    Object.assign(z, { how: S.how, vx: a[0] * v * cos, vy: a[1] * v * cos, vz: S.how === 'home' || S.how === 'up' ? v * Math.sin(S.up * RAD) : 0, top: z.h, left: K.wLen, drag: K.wSlide ** 2 / (2 * Math.max(1, K.wRoll)), hits: z.hits + 1, fuse: Math.max(z.fuse, 4), down: 0 });
    const fell = z.vz, h0 = z.h - K.qSize, far = S.how === 'level' ? K.wLen : S.how === 'slide' ? K.wRoll : v * cos * (fell + Math.sqrt(fell * fell + 2 * K.wFall * h0)) / K.wFall;
    u.bbLast = { how: S.how, high: was, up: S.up, far, early: S.early, t: w.t }; // for the line in the Workshop
    show(u, 'bbhit', { v: 'none', x: z.x, y: z.y, dx: a[0], dy: a[1], n: S.how === 'level' ? 1 : .6, how: S.how, h: was });
  };
  return {
    own: '', need: (u, q) => q === 'q' || q === 'w' ? '' : 'Not made yet', tied: (u, q) => q === 'w' && !!u.bbW,
    tick(u) {
      for (const z of mine(u)) fly(u, z);
      const W = u.bbW; if (!W) return; if (u.dead || u.stun > 0 || u.up > 0 || u.charm) { u.bbW = null; return; }
      if ((W.t += T) >= W.d - 1e-9) { u.bbW = null; meet(u, W.c); }
    },
    /* always the same toss, a little in front of him. He can walk on while it is in the air */
    q(u, c) {
      const K = k(u), a = aim(u, c); if (!u.path) { u.fx = a[0]; u.fy = a[1]; } const up = Math.sqrt(2 * K.qFall * Math.max(1, K.qHigh - K.qHand)), air = (up + Math.sqrt(up * up + 2 * K.qFall * K.qHand)) / K.qFall;
      zone(u, 'bbbomb', u.x + a[0] * 34, u.y + a[1] * 34, K.qBlast, 60, { h: K.qHand, vz: up, vx: a[0] * (K.qFar - 34) / air, vy: a[1] * (K.qFar - 34) / air, top: K.qHand, how: 'toss', fuse: K.qFuse, age: 0, hits: 0, left: 0, drag: 0 });
      show(u, 'bbtoss', { v: 'none' }); move(u, 'pop', .1);
    },
    /* where the cursor is only matters when there is no bomb to hit. He can walk while he swings */
    w(u, c) { const K = k(u); u.bbW = { t: 0, d: K.wWait, c: { x: c.x, y: c.y } }; move(u, 'swing', K.wWait); },
    e() { return false; }, r() { return false; }
  };
};

const add = put => put('beebo', {
  name: 'Beebo', dev: 1, role: 'Fighter. A small guy with a big bat', hp: 640, hpG: 108, ad: 64, adG: 3.4, armor: 32, arG: 4.5, as: .75, asG: 3, ms: 335, range: 74, body: 58, regen: 4.5, wind: .18,
  passive: ['Passive', 'Not made yet.'],
  q: ['Bomb', 'Tosses a lit bomb up in front of him, always the same way. It lands and lies there until the fuse runs out.'],
  w: ['Batter up', 'Swings the bat. A bomb flies the way it is from his body. Too early and it goes nearly straight up. A little early is a home run over walls and heads. At bat height it flies straight and fast into anything. Too late and it slides along the street. With no bomb near, he hits whoever is in front of him and pushes them back.'],
  e: ['E', 'Not made yet.'], r: ['R', 'Not made yet.'],
  cd: { q: [5, 4.7, 4.4, 4.1, 3.8], w: [.9, .85, .8, .75, .7], e: [0, 0, 0, 0, 0], r: [0, 0, 0] },
  dmg: { q: ['Bomb', [70, 110, 150, 190, 230], { ad: .6 }], w: ['Bat', [30, 50, 70, 90, 110], { ad: .5 }] },
  kit: {
    qHigh: ['Q toss, how high', 300, ' units', [120, 700, 10]], qFall: ['Q toss, how hard it falls', 1000, '', [300, 3000, 25]], qFar: ['Q toss, how far in front', 105, ' units', [40, 300, 5]], qHand: ['Q leaves his hand at', 70, ' units high', [30, 120, 5]],
    qBounce: ['Q bounce on the street', 25, '%', [0, 90, 5]], qFuse: ['Q fuse', 4, ' s'], qSize: ['Q size of the bomb', 24, ' units', [10, 60, 1]], qBlast: ['Q blast', 170, ' units'], qPush: ['Q push', 90, ' units'], qOver: ['Q flies over heads above', 150, ' units'],
    qLevel: ['Q damage, straight', 100, '%'], qHome: ['Q damage, home run', 130, '%'], qWider: ['Q blast of a home run', 130, '%'], qSlide: ['Q damage, slide', 75, '%'], qUp: ['Q damage, straight up', 110, '%'], qLeft: ['Q damage, never hit', 60, '%'],
    wWait: ['W time to the hit', .1, ' s', [.02, .4, .01]], wReach: ['W reach', 175, ' units', [80, 350, 5]], wTall: ['W reaches up to', 340, ' units', [100, 800, 10]], wHigh: ['W height of the bat', 75, ' units', [30, 160, 5]], wBand: ['W counts as bat height within', 38, ' units', [5, 120, 1]],
    wFast: ['W straight, speed', 2400, '', [600, 5000, 50]], wLen: ['W straight, how far', 1000, ' units'], wHome: ['W home run, speed', 1550, '', [500, 4000, 25]], wFall: ['W home run, how hard it falls', 1650, '', [300, 4000, 25]], wLow: ['W home run, least steep', 30, ' degrees', [5, 60, 1]],
    wUp: ['W too early, how steep', 84, ' degrees', [45, 90, 1]], wSteep: ['W steepest from', 70, '% of the toss', [20, 100, 5]], wSlide: ['W slide, speed', 1500, '', [300, 4000, 25]], wRoll: ['W slide, how far', 700, ' units'], wDeg: ['W bat to each side', 55, ' degrees'], wPush: ['W push with the bat', 110, ' units']
  },
  make: rules, snd: { swing: 'bbcrack' }, plan: ['boots', 'blade', 'vest', 'riot', 'cutter', 'runners', 'spiked', 'dumbbell', 'opener', 'porcupine'], ai: {}, look: { human: 'beebo' /* moved by human.js, from public/moves/beebo.json */ }
});
const Beebo = { add, strike };
root.Beebo = Beebo;
if (typeof module !== 'undefined') module.exports = Beebo;
})(typeof window !== 'undefined' ? window : globalThis);
