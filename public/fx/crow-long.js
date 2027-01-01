'use strict';
/* Crow's passive, the long shot that heals (passiveKind 2 in public/crow.js). Blue sparks along the way of the shot are still simple stand ins.
   The heal looks like every heal in the game: the green of the summoner spell, and the drawings of Lush's healing orb (drunk.js in people/Cameron/drawn).
   A small one comes back from whoever she hit, and bursts into wisps round her */
(window.CrowFx ||= {}).long = env => {
  const SHOT = env.lumpOf('#eaf4ff', '#3f8cff', true), GREEN = '#7dff8a', rnd = (a, b) => a + Math.random() * (b - a);
  const HOME = .2 /* seconds the orb takes */, CHEST = 84;
  let bits = [], home = [], listed = false;
  env.wipe.push(() => { for (const q of home) q.on = false; bits = []; home = []; });
  const at = u => (env.POS && env.POS(u)) || [u.x, u.y];
  const arrive = u => {
    const along = () => { if (u.dead) return null; const [x, y] = at(u); return { x, y, z: CHEST }; }, p = along();
    if (p) env.drawn({ name: 'drunkheal', quick: 1, near: 130, ...p, dx: 1, dy: 0, size: .85, at: along });
  };
  return {
    react(e) {
      if (!e.t || !e.u) return;
      const [x, y] = at(e.u), [X, Y] = at(e.t), far = Math.hypot(X - x, Y - y) || 1;
      if (e.s === 'crowlong') for (let i = 0; i < 14; i++) { const k = (i + 1) / 15; bits.push({ x: x + (X - x) * k + rnd(-9, 9), y: y + (Y - y) * k + rnd(-9, 9), z: 95 + rnd(-8, 8), due: k * far / (e.u.def.shot || 2400), t: 0, life: rnd(.2, .35), size: rnd(.7, 1.1) }); }
      if (e.s === 'crowmend') {
        const q = { u: e.u, from: [X, Y], x: X, y: Y, t: 0, on: true, lit: false };
        home.push(q);
        env.drawn({ name: 'drunkorb', quick: 1, near: 60, x: X, y: Y, z: CHEST, dx: (x - X) / far, dy: (y - Y) / far, size: .42, stays: () => q.on, at: () => (q.on && !q.lit ? { x: q.x, y: q.y, z: CHEST } : null) });
      }
    },
    tick(items, dt) {
      if (!listed) { listed = true; env.drawnFor('crow', ['drunkorb', 'drunkheal']); } // drawn.js is made after this file
      bits = bits.filter(q => (q.due > 0 ? (q.due -= dt) : (q.t += dt)) && q.t < q.life);
      for (const q of bits) if (!(q.due > 0)) items.push({ model: SHOT, x: q.x, y: q.y, z: q.z + q.t * 40, scale: q.size * (1 - q.t / q.life) });
      home = home.filter(q => {
        q.t += dt;
        const k = Math.min(1, q.t / HOME), [x, y] = at(q.u), e = k * k * (3 - 2 * k);
        q.x = q.from[0] + (x - q.from[0]) * e; q.y = q.from[1] + (y - q.from[1]) * e;
        if (k >= 1 && !q.lit) { q.lit = true; q.on = false; arrive(q.u); }
        const glow = q.lit ? 1 - (q.t - HOME) / .5 : .5;
        if (glow <= 0 || q.u.dead) { q.on = false; return false; }
        env.light({ x: q.x, y: q.y, z: 80, r: 240, color: GREEN, power: 1.3 * glow });
        return true;
      });
    }
  };
};
