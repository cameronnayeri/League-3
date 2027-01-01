'use strict';
/* The trinket: a circle that shows a place (TRINKET and trinket() in engine.js). The same in every style, for now.
   References: smoke-sparkle (one pale glint, then the smoke opens round it) and wind-puff (thick torn crescents that rush out and shrink from their ends),
   both Cameron's, in particle-style/references/moving of the project files.
     first    a glint in the middle, and crescents that rush out to the edge as if they push the smoke away
     then     a thin line that is exactly the edge, with three crescents on it that go round slowly. They get shorter, so they tell how much time is left
   Nothing stands in the middle, so a fight in there stays clear. The sliders are Trinket: circle, in Effects */
(window.Effects ||= {}).scout = env => {
  const { clamp, fx, set } = env;
  fx('Trinket: circle', [
    ['sc.fill', 'How bright the place is', .09, 0, .5, .01, ' x'],
    ['sc.wide', 'Crescents on the edge: thickness', 15, 2, 60, 1, ' units'],
    ['sc.turn', 'How fast they go round', .22, 0, 2, .02, ' x'],
    ['sc.out', 'Time to rush out', .32, .05, 1.5, .01, ' s'],
    ['sc.mine', 'Color for your team', '#a9d8f2', 0, 0, 0, 'color'],
    ['sc.foe', 'Color of an enemy circle', '#ff6a5a', 0, 0, 0, 'color'],
    ['sc.glint', 'Color of the glint', '#fff3b0', 0, 0, 0, 'color']
  ]);
  const S = set('sc');
  /* a crescent on a circle: thick in the middle, pointed at both ends, its fat side toward the outside. In small pieces, since a bent shape cannot be filled at once */
  function crescent(pen, x, y, r, a, long, wide, c, al) {
    const N = 14, at = (i, o) => { const f = i / N, t = a + long * (f - .5), q = r + o * wide * Math.sin(Math.PI * f) ** .8; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; };
    for (let i = 0; i < N; i++) { pen.poly([at(i, -.35), at(i, .65), at(i + 1, .65), at(i + 1, -.35)]); pen.fill(c, al); }
  }
  const RUSH = [[.2, .95, 1], [1.5, .5, .62], [2.35, .8, .85], [3.6, 1.05, 1.1], [4.75, .45, .55], [5.5, .6, .8]]; // where, how long, how far along
  function scouting(pen, z) {
    const c = z.team === 0 ? S.mine : S.foe, left = z.d - z.t, rush = z.t / S.out, k = 1 - (1 - clamp(rush, 0, 1)) ** 3, end = clamp(left / .4, 0, 1), on = clamp(rush * 2 - 1, 0, 1) * end;
    pen.alpha = 1;
    pen.circ(z.x, z.y, z.r * k, 72);
    pen.fill(c, S.fill * end);
    pen.st(c, 3 * k * end + .01);
    if (rush < 1.35) for (const [a, l, f] of RUSH) { const g = clamp(rush * (.75 + .3 * f), 0, 1.35), out = 1 - (1 - Math.min(1, g)) ** 3, thin = Math.sin(Math.PI * clamp(g / 1.35, 0, 1)) ** .7; if (thin > .02) crescent(pen, z.x, z.y, z.r * (.12 + .86 * out), a, l * (1.5 - .6 * out) * (.4 + .6 * thin), z.r * .2 * f * thin, c, .9); }
    if (z.t < .2) { const q = Math.sin(Math.PI * clamp(z.t / .2, 0, 1)) * z.r * .34, t = (s, o) => [z.x + Math.cos(o) * s * q, z.y + Math.sin(o) * s * q]; for (const o of [.7, 2.27, 3.84, 5.41]) { pen.poly([[z.x, z.y], t(.16, o - .78), t(o === .7 || o === 3.84 ? 1 : .5, o), t(.16, o + .78)]); pen.fill(S.glint, 1); } }
    if (on > 0) for (let i = 0; i < 3; i++) crescent(pen, z.x, z.y, z.r, i * 2.094 + env.NOW * S.turn, (.3 + 1.45 * clamp(left / z.d, 0, 1)) * on, S.wide * on, c, .95);
    return true;
  }
  return { scouting };
};
