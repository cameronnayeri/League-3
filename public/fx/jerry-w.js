'use strict';
/* How Jerry's W, the geyser, looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/w.js.
   Drawn after the clips Cameron picked: people/Cameron/drawn/jerryw.js, whose top says what each sheet is and which clip it follows. This file plays them at the right place and time.
     jerrygeyser (zone)   the warning: the ground breaks up from the middle and reaches the edge the moment it goes off. It opens in a few spots that spit, more and more, then the middle is pushed up
     jerrygeyser (event)  the pillar, and the hole it leaves
   The same in every style. Drawing only, on the game's clock. His oil and the fire on the ground after it are drawn in fx/smokey-cel.js and fx/smokey.js */
(window.JerryFx ||= {}).w = env => {
  const { pen, clamp, fx } = env, F = window.FX.get, WIDE = 170 /* the sheets are drawn for a geyser this wide */, CRACKS = 14, LUMPS = 7;
  fx("Jerry's geyser", [
    ['jw.tall', 'Size of the pillar', 1, .4, 1.6, .05, ' x'],
    ['jw.spit', 'Spots that spit before it goes off (0 is off)', 1, 0, 1, 1, ''],
    ['jw.light', 'Light on the street and houses', 1.1, 0, 6, .1, ' x']
  ]);
  env.drawnFor('smokey', ['jwcrack', 'jwhole'], { low: 1 });
  env.drawnFor('smokey', ['jwspit', 'jwlump', 'jwpillar']);
  /* where and when a spot spits: [x, y, size, when (0 to 1)]. The spots are those that open in jwcrack. Small and far apart first, then close together and large */
  const SPITS = [[78, 48, .62, .2], [-88, -34, .78, .36], [-14, 8, 1, .5], [84, 40, .9, .6], [36, -94, .66, .68], [-94, -26, 1.12, .75], [-52, 92, .7, .82], [70, 54, 1.2, .87], [124, -40, .6, .9]];
  const show = (name, o) => env.drawn({ name, quick: 1, dx: 1, dy: 0, z: 5, ...o });
  let on = [], warned = [];
  env.wipe.push(() => { on = []; warned = []; });

  function react(e, mine, play) {
    if (e.s === 'jerryboil') play('pour', e);
    if (e.s !== 'jerrygeyser') return;
    const { x, y } = e, size = (e.r || WIDE) / WIDE, tall = size * F('jw.tall');
    for (const q of warned) if (Math.hypot(q.x - x, q.y - y) < 20) q.over = 1; // lit early: the warning is over at once
    on.push({ x, y, r: e.r || WIDE, t: 0 });
    show('jwhole', { x, y, lie: 1, turn: 1, size });
    show('jwpillar', { x, y, big: 1, size: tall });
    show('jwpillar', { x, y, near: 110, size: tall });
    play('breath', e);
  }

  function ground(z, col) {
    if (z.k !== 'jerrygeyser') return false;
    let q = warned.find(w => w.z === z || (w.x === z.x && w.y === z.y && !w.over && z.t >= w.k * z.d));
    const k = clamp(z.t / z.d, 0, 1), size = z.r / WIDE;
    if (!q) {
      warned.push(q = { z, x: z.x, y: z.y, k, seen: env.NOW, over: 0, spat: SPITS.filter(s => s[3] < k - .1).length });
      const gone = () => q.over || env.NOW - q.seen > .06;
      show('jwcrack', { x: z.x, y: z.y, lie: 1, turn: 1, size, pick: 1, at: () => gone() ? false : { x: z.x, y: z.y, z: 5, d: Math.min(CRACKS - 1, Math.floor(q.k * CRACKS)) } });
      show('jwlump', { x: z.x, y: z.y, size, pick: 1, at: () => gone() ? false : q.k < .72 ? null : { x: z.x, y: z.y, z: 5, d: Math.min(LUMPS - 1, Math.floor((q.k - .72) / .28 * LUMPS)) } });
    }
    q.z = z; q.k = k; q.seen = env.NOW; q.r = z.r;
    if (F('jw.spit')) for (; q.spat < SPITS.length && SPITS[q.spat][3] <= k; q.spat++) { const [x, y, s] = SPITS[q.spat]; show('jwspit', { x: z.x + x * size, y: z.y + y * size, size: s * 1.5 * size, near: 20 }); }
    /* where it hits, from the first moment on, in the color of the team */
    pen.circ(z.x, z.y, z.r, 60);
    pen.fill('#ff6a1c', .06 + .12 * k);
    pen.st(col, 5);
    return true;
  }

  function tick(items, dt) {
    for (const q of warned) if (!q.over && env.NOW - q.seen < .06) env.light({ x: q.x, y: q.y, z: 40, r: q.r * 1.6, color: '#ff7a22', power: .9 * q.k * q.k });
    warned = warned.filter(q => env.NOW - q.seen < .5 && env.NOW >= q.seen);
    /* there at once, then it goes down with the pillar */
    for (const q of on) { const k = 1 - q.t / .85; env.light({ x: q.x, y: q.y, z: 170, r: q.r * 3.2, color: '#ff8a2a', power: F('jw.light') * k ** 1.4 }); q.t += dt; }
    on = on.filter(q => q.t < .85);
  }
  return { react, ground, tick };
};
