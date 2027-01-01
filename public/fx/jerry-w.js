'use strict';
/* How Jerry's W, the geyser, looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/w.js.
   A plain stand in for now: his own oil and fire, a ring that closes in until it goes off, bubbles, and a column of flames. The real look comes after Cameron has picked references */
(window.JerryFx ||= {}).w = env => {
  const TAU = Math.PI * 2, { pen, clamp } = env, UP = .6; // seconds the pillar stands
  let pillars = [];
  env.wipe.push(() => { pillars = []; });
  return {
    react(e, mine, play) {
      if (e.s === 'jerryboil') play('pour', e);
      if (e.s !== 'jerrygeyser') return;
      pillars.push({ x: e.x, y: e.y, r: e.r, from: env.NOW });
      play('breath', e);
    },
    ground(z, col) {
      if (z.k !== 'jerrygeyser') return false;
      const k = clamp(z.t / z.d, 0, 1);
      /* the outer ring is where it hits, in the color of the team. The orange one reaches it the moment it goes off */
      pen.circ(z.x, z.y, z.r * k, 52);
      pen.fill('#ff7a1c', .16 + .22 * k);
      pen.st('#ffb648', 4);
      pen.circ(z.x, z.y, z.r, 60);
      pen.st(col, 5);
      for (let i = 0; i < 9; i++) {
        const q = (z.t * (1.5 + k * 1.5) + i * .37) % 1, a = i * 2.4 + Math.floor(z.t * 1.5 + i * .37), far = z.r * (.15 + .7 * ((i * .618) % 1));
        pen.alpha = 1 - q;
        pen.circ(z.x + Math.cos(a) * far, z.y + Math.sin(a) * far, 6 + q * (12 + 14 * k), 16);
        pen.st('#8fa6d8', 3);
      }
      pen.alpha = 1;
      return true;
    },
    tick() {
      pillars = pillars.filter(p => env.NOW - p.from < UP);
      for (const p of pillars) {
        const t = env.NOW - p.from, k = t / UP, grow = Math.min(1, t / .09), thin = 1 - k * k;
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, far = p.r * .62 * Math.sqrt(i / 9), tall = (430 - far * 2.1) * grow * (1 - .35 * k);
          env.flame(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far * .7, 4, tall, (64 - far * .2) * thin, { seed: i * 5 + 2, gone: k * k, power: 1.15 });
        }
        env.fireBurst(p.x, p.y, 40, p.r * 1.5, t / .4);
        env.light({ x: p.x, y: p.y, z: 160, r: p.r * 3, color: '#ff8a2a', power: 2.4 * thin });
      }
    }
  };
};
