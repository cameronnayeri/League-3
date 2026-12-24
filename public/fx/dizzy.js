'use strict';
/* Stunned: little chicks run round and round over somebody's head, under a champion's health bar and over that of minions and camps, each with a streak of light behind it, and a second ring spins the other way.
   On everybody with u.stun, champions, minions and camps, whoever stunned them. It pops in when the stun starts and is gone just after it ends. Smaller on small ones.
     dizzying(dt, items, units, pos, sees, o)   once a picture, called from world.js. o.above() is aboveBar in game.js, beside() and midOf() are next to it
   One stunned body costs three models: all its chicks are one model with bones, and the two rings.
   Drawing only, on the game's clock. The sliders are Stunned: chicks and rings, in Effects */
(window.Effects ||= {}).dizzy = env => {
  const { R, Geo, hex, clamp, mixc, fx, set, state, RAD } = env;
  const TAU = Math.PI * 2;
  fx('Stunned: chicks and rings', [
    ['dz.chicks', 'How many chicks', 3, 0, 6, 1, ''],
    ['dz.size', 'Size of a chick', .95, .4, 2.5, .05, ' x'],
    ['dz.wide', 'Size of the ring', 47, 20, 110, 1, ' units'],
    ['dz.up', 'Higher or lower', 0, -200, 120, 1, ' units'],
    ['dz.spin', 'Rounds a second', .8, 0, 3, .05, ''],
    ['dz.tilt', 'How flat it looks from above', 24, 0, 60, 1, ' degrees'],
    ['dz.wobble', 'Rocking', 6, 0, 30, 1, ' degrees'],
    ['dz.hop', 'How high they hop', 6, 0, 30, 1, ' units'],
    ['dz.thick', 'Thickness of the rings', 7, 0, 14, .5, ' units'],
    ['dz.ring2', 'Second ring (0 is off)', 1, 0, 1, 1, ''],
    ['dz.glow', 'Glow of the rings', .5, 0, 1.5, .05, ' x'],
    ['dz.body', 'Chick color', '#ffd21f', 0, 0, 0, 'color'],
    ['dz.hot', 'Ring color in front', '#fffbe0', 0, 0, 0, 'color'],
    ['dz.tail', 'Ring color at the back', '#ffa51f', 0, 0, 0, 'color']
  ]);
  const S = set('dz');

  /* ---------- the models. They are made again when a slider moves ---------- */
  const chicks = n => {
    const bones = { root: [null, 0, 0, 0] };
    const parts = [];
    const put = (bone, o) => parts.push({ bone, ...o });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const c = 'c' + i;
      /* it looks along +y. The pose turns it the way it runs */
      bones[c] = ['root', Math.cos(a) * S.wide, Math.sin(a) * S.wide, 0, S.size];
      bones[c + 'R'] = [c, 11, -1, 2, S.size];
      bones[c + 'L'] = [c, -11, -1, 2, S.size];
      put(c, { s: 'ball', at: [0, -2, 0], r: [12.5, 14, 11.5], n: 8, rings: 5, c: 'body' });
      put(c, { s: 'ball', at: [0, 7, 13], r: [10.5, 10.5, 10], n: 8, rings: 5, c: 'light' });
      put(c, { s: 'cyl', at: [0, 19, 12], rot: [-90, 0, 0], r: 5, r2: 0, h: 10, n: 4, c: 'beak' });
      put(c, { s: 'box', at: [7.6, 13, 16.5], size: [3.6, 4, 5.4], c: 'eye' });
      put(c, { s: 'box', at: [-7.6, 13, 16.5], size: [3.6, 4, 5.4], c: 'eye' });
      put(c, { s: 'cyl', at: [0, 3, 25], rot: [25, 0, 0], r: 3.5, r2: 0, h: 9, n: 4, c: 'body' });
      put(c, { s: 'cyl', at: [0, -17, 5], rot: [50, 0, 0], r: 6, r2: 0, h: 12, n: 4, c: 'dark' });
      put(c + 'R', { s: 'ball', at: [4, -1, 0], r: [7, 8, 2.6], n: 6, rings: 4, c: 'dark' });
      put(c + 'L', { s: 'ball', at: [-4, -1, 0], r: [7, 8, 2.6], n: 6, rings: 4, c: 'dark' });
    }
    const b = hex(S.body);
    const colors = { body: S.body, light: env.toHex(mixc(b, [1, 1, 1], .28)), dark: env.toHex(mixc(b, [.85, .35, 0], .4)), beak: '#ff6a1a', eye: '#1c1424' };
    const m = R.model({ bones, colors, parts }, 0);
    m.soft = true; // no ink line round them, Cameron's pick
    return m;
  };

  /* n streaks round a ring, thick and white in front, thin at the back. way: 1 when it runs the same way as the chicks */
  const ring = (n, r, thick, long, way) => {
    const g = Geo();
    const halo = Geo();
    const no = [0, 0];
    const hot = hex(S.hot);
    const tail = hex(S.tail);
    const STEP = 22;
    for (let i = 0; i < n; i++) {
      const at = k => {
        const a = (i / n) * TAU - way * k * long * (TAU / n);
        const w = thick * Math.min(1, k * 9 + .3) * (1 - k) ** .7;
        return [Math.cos(a), Math.sin(a), w];
      };
      for (let j = 0; j < STEP; j++) {
        const k = j / STEP;
        const A = at(k);
        const B = at((j + 1) / STEP);
        const col = mixc(hot, tail, clamp(k * 1.7 - .15, 0, 1));
        const spot = ([c, s, w], q) => [c * (r + [w, 0, -w, 0][q]), s * (r + [w, 0, -w, 0][q]), [0, w * .8, 0, -w * .8][q]];
        for (let q = 0; q < 4; q++) {
          const [a, b, c, d] = [spot(A, q), spot(B, q), spot(B, (q + 1) % 4), spot(A, (q + 1) % 4)];
          g.tri(a, b, c, no, no, no, col, -2);
          g.tri(a, c, d, no, no, no, col, -2);
        }
        /* the glow: from the streak out to nothing on both sides */
        const lit = f => tail.map(v => v * S.glow * f);
        const edge = ([c, s, w], out) => [c * (r + out * w * 4), s * (r + out * w * 4), 0];
        const vert = (p, col1) => halo.v.push(...p, 0, 0, ...col1, -2);
        for (const side of [1, -1]) {
          const f0 = 1 - k;
          const f1 = 1 - (j + 1) / STEP;
          vert(edge(A, 0), lit(f0));
          vert(edge(B, 0), lit(f1));
          vert(edge(B, side), lit(0));
          vert(edge(A, 0), lit(f0));
          vert(edge(B, side), lit(0));
          vert(edge(A, side), lit(0));
        }
      }
    }
    const m = R.mesh([{ v: g.v, tex: env.TX.white, glow: true }, { v: halo.v, tex: env.TX.white, add: true }]);
    m.soft = true; // no ink line round light
    return m;
  };

  const made = { v: -1 };
  const models = () => {
    if (made.v === env.fxVer) return made;
    for (const k of ['birds', 'one', 'two']) if (made[k]) R.drop(made[k]);
    made.v = env.fxVer;
    const n = Math.round(S.chicks);
    made.n = n;
    made.birds = n ? chicks(n) : null;
    made.one = S.thick ? ring(n || 3, S.wide, S.thick, .8, 1) : null;
    made.two = S.thick && S.ring2 ? ring(2, S.wide * 1.12, S.thick * .7, .85, -1) : null;
    return made;
  };
  models(); // now, or the first stun of a match would stop the game for a moment

  /* ---------- where it goes: over the health bar and the name, so it hides neither, and no big body hides it ---------- */
  const SMALL = { melee: .62, caster: .6, cannon: .75, super: .95 };
  const sizeOf = u => (u.kind === 'champ' ? 1 : u.kind === 'monster' ? clamp(u.k.r / 75, .62, 1.5) : SMALL[u.type] || .6);

  const IN = .14;
  const OUT = .12;
  let on = new Map();

  function dizzying(dt, items, units, pos, sees, { above, beside, midOf }) {
    for (const q of on.values()) q.here = false;
    for (const u of units) {
      const was = on.get(u.id);
      if (was) {
        was.u = u;
        was.here = true;
      }
      if (!(u.stun > 0) || u.dead || u.kind === 'building') continue;
      if (was) was.off = 0;
      else on.set(u.id, { u, t: 0, off: 0, here: true, turn: (u.id * 2.4) % TAU || 0 });
    }
    if (!on.size) return;
    const m = models();
    for (const [id, q] of on) {
      const u = q.u;
      q.t += dt;
      if (!(u.stun > 0)) q.off += dt;
      if (q.off >= OUT || u.dead || !q.here) {
        on.delete(id);
        continue;
      }
      const [x, y] = pos(u);
      const s = state(u);
      if (!sees(x, y) || s.gone > 0) continue;

      const k = clamp(q.t / IN, 0, 1);
      const pop = k < 1 ? 1 - (1 - k) ** 2 + Math.sin(k * Math.PI) * .22 : 1; // a bit too big for a moment
      const size = sizeOf(u);
      const scale = size * pop * (1 - q.off / OUT);
      if (scale < .02) continue;

      q.turn = (q.turn + dt * S.spin * TAU) % TAU;
      const T = q.t;
      /* a champion: right under the health bar, round the top of the head. Minions and camps: over the bar, theirs is too low for that */
      const half = S.wide * .72 * size;
      const z = (u.kind === 'champ' ? above(u, x, y, -half, -14) : above(u, x, y, half, 3)) + S.up;
      /* tipped away from the camera, so the ring is seen flatter and stays clear of the health bar. It rocks from side to side */
      const tip = (much, rock) => {
        const a = much * RAD;
        const b = rock * RAD;
        return [Math.sin(b) / Math.hypot(a, Math.sin(b)) || 0, a / Math.hypot(a, Math.sin(b)) || 0, Math.hypot(a, b)];
      };
      const rock = Math.sin(T * 4) * S.wobble;
      const one = tip(S.tilt, 6 + rock);
      /* straight over the head on the screen (a champion's is about 190 high), like the bar is over the body */
      const at = { x: beside(x, y, z, u.kind === 'champ' ? (u.z || 0) + 190 * (u.sz || 1) : midOf(u)), y, z, scale, pick: false };
      if (m.one) items.push({ ...at, model: m.one, face: q.turn, lean: one });
      if (m.two) items.push({ ...at, model: m.two, face: -q.turn, lean: tip(S.tilt - 8, -14 - rock) });
      if (m.birds) {
        const pose = {};
        for (let i = 0; i < m.n; i++) {
          const beat = T * 13 + i * 2.1;
          const flap = 20 + Math.sin(T * 34 + i) * 38;
          pose['c' + i] = [Math.sin(beat) * 7, Math.sin(beat * .5) * 9, (i / m.n) * 360, 0, 0, Math.abs(Math.sin(beat * .5)) * S.hop];
          pose['c' + i + 'R'] = [0, -flap, 0, 0, 0, 0];
          pose['c' + i + 'L'] = [0, flap, 0, 0, 0, 0];
        }
        items.push({ ...at, model: m.birds, face: q.turn, lean: one, pose });
      }
    }
  }

  env.wipe.push(() => on.clear()); // a new match
  return { dizzying };
};
