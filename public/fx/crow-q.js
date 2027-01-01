'use strict';
/* How Crow's Q looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/q.js
   In style 2 it is drawn by crow-cel.js. What is drawn in here is only for the Current look: a star at the muzzle, a streak that stays for a moment after the
   bullet is gone, or the bounces would be too quick to follow, and sparks. Sounds are borrowed: a gunshot, then a hit that gets higher with every bounce */
(window.CrowFx ||= {}).q = env => {
  const { glow, sheet, softGlow, hex, faceOf, FACE, clamp, fly, rnd } = env;
  const BLUE = '#2f8cff', PALE = '#9fdcff', WHITE = '#ffffff';
  const HIGH = 82, GUN = 78; // how high the bullet flies, and how far in front of her the muzzle is
  const LEN = 300, STAY = .22; // the bright part of the streak, and how long the rest stays
  let shots = [], stars = [], sparks = [];
  env.wipe.push(() => { shots = []; stars = []; sparks = []; });

  /* long and short points, never even. A star each for the muzzle and the hit */
  const star = (col, reach, d) => {
    const pts = [FACE(0, 0, d)], f = [];
    reach.forEach((r, i) => { const a = i / reach.length * Math.PI * 2; pts.push(FACE(Math.cos(a) * r, Math.sin(a) * r, d)); });
    for (let i = 1; i <= reach.length; i++) f.push([0, i, i % reach.length + 1, col]);
    return glow(pts, f);
  };
  const POINTS = [1, .36, .62, .3, .84, .34, .55, .3, .95, .36, .6, .28, .78, .34, .5, .32];
  let M = null;
  const made = () => M ||= {
    line: sheet([[0, .5, 1], [-.12, 1, 1], [-1, .25, .5]], [[-1, .5], [-.5, 1], [.5, 1], [1, .5]], hex(WHITE)),
    halo: sheet([[.02, .3, 0], [-.05, 1, 1], [-1, .6, .25]], [[-1, 0], [0, 1], [1, 0]], hex(BLUE)),
    spark: sheet([[0, .4, 1], [-.3, 1, 1], [-1, 0, .4]], [[-1, .6], [0, 1], [1, .6]], hex(PALE)),
    back: star(BLUE, POINTS, 0), mid: star(WHITE, POINTS.map(r => r * .58 + .06), 4),
    shine: softGlow(hex(BLUE), .9)
  };

  const burst = (x, y, size, life = .1) => stars.push({ x, y, size, life, t: 0 });
  const spray = (x, y, dx, dy, n, fast) => {
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dy, dx) + rnd(-.9, .9), v = rnd(.45, 1) * fast;
      sparks.push({ x, y, z: HIGH, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(40, 320), t: 0, life: rnd(.14, .3) });
    }
  };
  /* from: units in front of x, y where it starts */
  const shoot = (e, from, wide) => {
    const l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, dx = (e.x2 - e.x) / l, dy = (e.y2 - e.y) / l, off = Math.min(from, l * .6);
    shots.push({ x: e.x + dx * off, y: e.y + dy * off, dx, dy, len: l - off, d: Math.max(.02, e.d), t: 0, wide });
    return [dx, dy, off];
  };
  const strip = (items, model, q, a, b, wide) => { if (b - a > 1 && wide > .2) items.push({ model, x: q.x + q.dx * b, y: q.y + q.dy * b, z: HIGH, face: faceOf(q.dx, q.dy), size: [wide, b - a, 1] }); };

  env.lib({ name: 'Bounce shot', who: 'crow', part: 'Q', say: 'One gunshot that jumps from enemy to enemy.', far: 380, lasts: 1.2,
    play: p => { for (const [x, y] of [[520, 160], [300, 260], [140, -230]]) p.minion('melee', x, y, 1); p.at(.05, () => p.cast('q')); } });

  const drawnElse = () => env.styleSwitch && env.styleSwitch.mode() !== 'now';

  return {
    react(e, mine, play) {
      const plain = !drawnElse();
      if (e.s === 'crowq') {
        if (plain) { const [dx, dy, off] = shoot(e, GUN, 1), x = e.x + dx * off, y = e.y + dy * off; burst(x, y, 78, .11); spray(x, y, dx, dy, 5, 700); }
        play('crowshot', { x: e.x, y: e.y }, 1.1, mine ? 1 : .6); // her own gun, a bit higher, until Q has its own
      } else if (e.s === 'crowqhop') {
        if (plain) shoot(e, 0, .85);
      } else if (e.s === 'crowqhit') {
        const dx = e.dx || 0, dy = e.dy || 0, power = 1 + .3 * (e.hard || 0);
        if (plain) { burst(e.x, e.y, 62 * power, .12); spray(e.x, e.y, -dx, -dy, Math.round(8 * power), 620); }
        play('crowhit', { x: e.x, y: e.y }, 1 + .12 * e.n, mine ? 1.3 : .8);
        if (e.u && e.t && e.t.x != null) window.W3.hit({ key: e.u.key, team: e.u.team, x: e.t.x - dx * 90, y: e.t.y - dy * 90 }, e.t, 1.4, mine);
      }
    },
    tick(items, dt) {
      if (!shots.length && !stars.length && !sparks.length) return;
      const K = made();
      for (const q of shots) {
        q.t += dt;
        const at = clamp(q.t / q.d, 0, 1) * q.len, k = 1 - clamp((q.t - q.d) / STAY, 0, 1), fade = k * k;
        strip(items, K.halo, q, 0, at, 15 * q.wide * fade);
        strip(items, K.line, q, 0, at, 2.6 * q.wide * fade);
        /* the bullet itself, until it is there */
        if (q.t < q.d) { const back = Math.max(0, at - LEN); strip(items, K.halo, q, back, at, 30 * q.wide); strip(items, K.line, q, back, at, 7 * q.wide); }
      }
      shots = shots.filter(q => q.t < q.d + STAY);
      for (const q of stars) {
        q.t += dt;
        const k = q.t / q.life;
        if (k >= 1) continue;
        /* there at once, then it only gets smaller */
        const s = q.size * (1 - k * k), item = { x: q.x, y: q.y, z: HIGH };
        items.push({ ...item, model: K.shine, scale: s * 1.9 }, { ...item, model: K.back, scale: s }, { ...item, model: K.mid, scale: s });
        env.light({ x: q.x, y: q.y, z: HIGH, r: 260, color: BLUE, power: .8 * (1 - k) });
      }
      stars = stars.filter(q => q.t < q.life);
      for (const q of fly(sparks, dt, { g: 900, drag: 3, floor: 4 })) {
        const v = Math.hypot(q.vx, q.vy) || 1, k = 1 - q.t / q.life;
        items.push({ model: K.spark, x: q.x, y: q.y, z: q.z, face: faceOf(q.vx / v, q.vy / v), size: [3.4 * k + .6, 14 + 34 * k, 1] });
      }
      sparks = sparks.filter(q => q.t < q.life);
    }
  };
};
