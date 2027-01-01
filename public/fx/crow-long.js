'use strict';
/* Crow's second passive, the long shot that heals (passiveKind 2 in public/crow.js). Simple stand ins until Cameron has picked one of the two:
   blue sparks along the way of the shot, then green ones fly from whoever it hit back to her */
(window.CrowFx ||= {}).long = env => {
  const SHOT = env.lumpOf('#eaf4ff', '#3f8cff', true), MEND = env.lumpOf('#e4ffcf', '#59cf56', true), rnd = (a, b) => a + Math.random() * (b - a);
  let bits = [], home = [];
  env.wipe.push(() => { bits = []; home = []; });
  const at = u => (env.POS && env.POS(u)) || [u.x, u.y];
  return {
    react(e) {
      if (!e.t || !e.u) return;
      const [x, y] = at(e.u), [X, Y] = at(e.t), far = Math.hypot(X - x, Y - y) || 1;
      if (e.s === 'crowlong') for (let i = 0; i < 14; i++) { const k = (i + 1) / 15; bits.push({ x: x + (X - x) * k + rnd(-9, 9), y: y + (Y - y) * k + rnd(-9, 9), z: 95 + rnd(-8, 8), due: k * far / (e.u.def.shot || 2400), t: 0, life: rnd(.2, .35), size: rnd(.7, 1.1) }); }
      if (e.s === 'crowmend') for (let i = 0; i < 7; i++) home.push({ u: e.u, x: X, y: Y, z: rnd(60, 110), side: rnd(-90, 90), t: -i * .03, life: .45, size: rnd(1, 1.5) });
    },
    tick(items, dt) {
      bits = bits.filter(q => (q.due > 0 ? (q.due -= dt) : (q.t += dt)) && q.t < q.life);
      for (const q of bits) if (!(q.due > 0)) items.push({ model: SHOT, x: q.x, y: q.y, z: q.z + q.t * 40, scale: q.size * (1 - q.t / q.life) });
      home = home.filter(q => (q.t += dt) < q.life && !q.u.dead);
      for (const q of home) {
        if (q.t < 0) continue;
        const k = (q.t / q.life) ** 1.5, [x, y] = at(q.u), dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy) || 1, out = Math.sin(k * Math.PI) * q.side;
        items.push({ model: MEND, x: q.x + dx * k - dy / d * out, y: q.y + dy * k + dx / d * out, z: q.z + (110 - q.z) * k, scale: q.size * (1 - k * .4) });
      }
    }
  };
};
