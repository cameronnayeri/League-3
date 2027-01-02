'use strict';
/* How Jerry's E, the slide, looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/e.js.
   Drawn after the clips Cameron picked: people/Cameron/drawn/jerrye.js, whose top says what each sheet is and which clip it follows. This file plays them at the right place and time.
   The trail is a row of spots, and each one is drawn for itself from the zone the server sends: oil while it is a slick, fire while it is a flame, as wide as it hurts. So a spot somebody lit early burns early on the screen too.
   A spot knows where the slide came from (fx, fy on the zone), and that is how world.js tells it from his other oil and hands it over: env.jerrySlide. The same in every style.
     jerrycatch (event)   a spot catches fire. Only the sound
     jerryslide (event)   he pushes off: torn sheets of oil at his feet, the wake behind him, and the sound. r is how far he gets */
(window.JerryFx ||= {}).e = env => {
  const { clamp, fx } = env, F = window.FX.get, WIDE = 80 /* the spots are drawn this wide to each side */, SLIDE = 320 /* the wake is drawn for a slide this long */, FILM = 6, BASE = 9, ROUND = 12;
  fx("Jerry's slide", [
    ['je.wave', 'Oil that stands up behind him (0 is off)', 1, 0, 1, 1, ''],
    ['je.smoke', 'Smoke when the fire goes out', 1, 0, 1.6, .05, ' x'],
    ['je.light', 'Light of the fire', .3, 0, 2, .05, ' x']
  ]);
  /* what lies over what: a larger number is further down. Without it the one further up the screen would win */
  const LOW = { jebase: 1.6, jefilm: 1.4, jefire: 1.2, jeflare: 1, jekick: 1 };
  for (const k in LOW) env.drawnFor('smokey', [k], { low: LOW[k] });
  env.drawnFor('smokey', ['jewave', 'jesmoke']);
  const show = (name, o) => env.drawn({ name, z: 5, ...o }), flat = (name, o) => show(name, { lie: LOW[name], turn: 1, ...o });
  let spots = [], caught = -9, pic = 0;
  env.wipe.push(() => { spots = []; caught = -9; });

  /* the spot of a zone. n: the how many-th it is, more or less, so neighbours never look the same. way: 1 the fire runs the way he slid, -1 the other way */
  const spotOf = z => {
    const now = env.NOW; spots = spots.filter(s => now >= s.born && now - s.seen < 1.5);
    /* fire is the spot of oil that was there, oil is always a new one */
    let s = spots.find(q => q.z === z) || z.k === 'flame' && spots.find(q => q.oil && !q.fire && Math.abs(q.x - z.x) < 3 && Math.abs(q.y - z.y) < 3 && Math.abs(q.fx - z.fx) < 3 && Math.abs(q.fy - z.fy) < 3);
    if (!s) { const dx = z.x - z.fx, dy = z.y - z.fy, l = Math.hypot(dx, dy) || 1, n = Math.round(l / 50);
      spots.push(s = { z, x: z.x, y: z.y, fx: z.fx, fy: z.fy, dx: dx / l, dy: dy / l, l, n, size: z.r / WIDE, side: n % 4 < 2 ? 1 : -1, born: now, oil: 0, fire: 0, end: 0, way: 1 }); }
    s.z = z; s.seen = now; s.pic = pic; return s; };
  /* every second pair lies mirrored */
  const lay = (s, way = 1) => ({ u: [s.dx * way, s.dy * way, 0], v: [-s.dy * s.side, s.dx * s.side, 0] });
  const at = (s, d, b) => ({ x: s.x, y: s.y, z: 5, d, b }), here = s => pic - s.pic < 3; // counted in pictures: on a slow machine one takes longer than any fixed time

  const smoke = (s, k) => F('je.smoke') && show('jesmoke', { x: s.x, y: s.y, dx: s.side, dy: 0, size: s.size * k * F('je.smoke') });

  function oil(z) {
    const s = spotOf(z); if (s.oil) return; s.oil = env.NOW - Math.min(z.t, 1); const b = lay(s), o = { x: s.x, y: s.y, dx: s.dx, dy: s.dy, size: s.size };
    flat('jefilm', { ...o, pick: 1, at: () => { const a = env.NOW - s.oil; if (!here(s) || (s.fire && env.NOW - s.fire > .1)) return false; return at(s, (s.n % 3 === 1 ? FILM : 0) + (a < .04 ? 0 : a < .1 ? 1 : 2 + Math.floor(a * 6 + s.n * 1.7) % 4), b); } });
  }

  function fire(z) {
    const s = spotOf(z), left = z.d - z.t; s.end = env.NOW + left;
    env.light({ x: s.x, y: s.y, z: 50, r: z.r * 2.4, color: '#ff8a2a', power: F('je.light') * (clamp(left / .2, 0, 1) + 1.6 * clamp(1 - z.t / .25, 0, 1)) });
    if (left < .16 && !s.out) { s.out = 1; if (s.n % 3 === 0) smoke(s, [1.25, .85, 1.1][s.n / 3 % 3]); }
    if (!s.puff && s.n % 4 === 1 && z.t > 1 + .2 * (s.n % 3) && left > .5) { s.puff = 1; smoke(s, .5); } // a little of it while it burns
    if (s.fire) return; s.fire = env.NOW - z.t;
    /* which neighbour burned first? */
    const from = spots.filter(q => q !== s && q.fire && q.fire < s.fire && q.fx === s.fx && q.fy === s.fy).sort((a, b) => b.fire - a.fire)[0]; if (from && from.l > s.l) s.way = -1;
    const b = lay(s), o = { x: s.x, y: s.y, dx: s.dx, dy: s.dy, size: s.size }, on = () => here(s) || env.NOW > s.end - .1;
    flat('jebase', { ...o, pick: 1, at: () => { const k = Math.floor((env.NOW - s.end) / .1); if (!on() || k >= BASE) return false; s.seen = Math.max(s.seen, Math.min(env.NOW, s.end + 1)); return at(s, (s.n % 3 === 1 ? BASE : 0) + Math.max(0, k), b); } });
    flat('jefire', { ...o, pick: 1, at: () => { const e = env.NOW - s.end + .04; if (!on() || e > .12) return false; if (env.NOW - s.fire < .05) return null; return at(s, e >= 0 ? ROUND + Math.min(2, Math.floor(e / .04)) : Math.floor((env.NOW - s.fire) * 15 + s.n * 5) % ROUND, b); } });
    if (z.t < .15) flat('jeflare', { ...o, dx: s.dx * s.way, dy: s.dy * s.way, quick: 1 });
  }

  /* world.js asks these two before it draws a zone: oil with what lies on the street, fire with what burns. True: it is drawn here */
  const mine = z => z.fx != null && (z.k === 'slick' || (z.k === 'flame' && !!z.half));
  env.jerrySlide = { oil(z) { if (!mine(z)) return false; if (z.k === 'slick') oil(z); return true; }, fire(z) { if (!mine(z)) return false; if (z.k === 'flame') fire(z); return true; } };

  function react(e, mine, play) {
    /* every spot says when it catches. One sound for the whole trail */
    if (e.s === 'jerrycatch') { if (env.NOW - caught > .6 || env.NOW < caught) play('ignite', e); caught = env.NOW; }
    if (e.s !== 'jerryslide') return;
    flat('jekick', { x: e.x, y: e.y, dx: e.u.fx, dy: e.u.fy, quick: 1 });
    if (e.r > 90 && F('je.wave')) show('jewave', { x: e.x, y: e.y, dx: e.u.fx, dy: e.u.fy, size: e.r / SLIDE, quick: 1 });
    play('pour', e);
  }
  return { react, tick() { pic++; } };
};
