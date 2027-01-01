'use strict';
/* How Jerry's Q looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/q.js.
   A stand in until Cameron has picked references: a lump of dark oil that drips, then the fire he has already (fx/flames.js) behind something that flies.
   The explosion is the burst of his first Q, in the style that is on. Sounds are his own from the first kit. Drawing only */
(window.JerryFx ||= {}).q = env => {
  const { DROP, faceOf } = env, HIGH = 80 /* how high it flies */, LIT = .28, BOOM = .34;
  let drops = [], bursts = [];
  env.wipe.push(() => { drops = []; bursts = []; });
  const drip = (x, y, n, fast) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, v = Math.random() * fast; drops.push({ x, y, z: HIGH, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * fast, size: .35 + Math.random() * .5 }); } };
  const burst = (x, y, size, life) => bursts.push({ x, y, size, life, t: 0 });
  return {
    react(e, mine, play) {
      if (e.s === 'jerryqthrow') play('lob', e.u);
      if (e.s === 'jerryqhit') { drip(e.x, e.y, 16, 260); play('splash', e, 1.25, .7); }
      if (e.s === 'jerryqlit') { drip(e.x, e.y, 6, 200); burst(e.x, e.y, 130, LIT); play('ignite', e); }
      if (e.s === 'jerryqboom') { if (!env.restyled('show', { k: 'show', s: 'cigpop', u: e.u, x: e.x, y: e.y, r: e.r })) burst(e.x, e.y, e.r * 1.5, BOOM); play('cigpop', e); }
    },
    shot(s, items, x, y, dx, dy) {
      if (s.k === 'jerryqfire') { env.fireTail(x, y, HIGH, dx, dy, 240, 34); env.fireTail(x + dx * 22, y + dy * 22, HIGH + 2, dx, dy, 90, 26); return true; }
      if (s.k !== 'jerryqoil') return false;
      const T = env.NOW, face = faceOf(dx, dy), b = Math.sin(T * 13) * .12;
      items.push({ model: DROP, x, y, z: HIGH, face, size: [2.9 - b, 3.3 + b * 2, 2.8 - b] }); // it wobbles
      for (const [back, side, size] of [[34, 7, 1.6], [56, -6, .95]]) items.push({ model: DROP, x: x - dx * back - dy * side, y: y - dy * back + dx * side, z: HIGH - back * .15 + Math.sin(T * 11 + back) * 5, face, scale: size });
      if (env.FDT > 0 && Math.random() < .35) drip(x - dx * 30, y - dy * 30, 1, 30);
      return true;
    },
    tick(items, dt) {
      for (const d of drops) { d.vz -= 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.z > 4) items.push({ model: DROP, x: d.x, y: d.y, z: d.z, scale: d.size }); }
      drops = drops.filter(d => d.z > 4);
      for (const q of bursts) env.fireBurst(q.x, q.y, HIGH, q.size, (q.t += dt) / q.life);
      bursts = bursts.filter(q => q.t < q.life);
    }
  };
};
