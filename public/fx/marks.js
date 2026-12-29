'use strict';
/* Hit areas: a mark on the street that shows how far and how wide an ability hits, for the abilities whose own drawing does not show it.
   Only a look and only on this computer. The switch is Hit areas on the ground, under Ability effects in the testing tools and in the Workshop.
   Each mark is part of its ability: drawn in the same style and colors, torn and uneven, and it comes with the hit, never before it. The sizes come from the event, so they follow the numbers.
   The drawings are in people/Cameron/drawn/marks.js, with the references they follow.
     mark(name, e, long, wide, big)   e: the event (x, y, dx, dy, u). long, wide: how much larger than drawn. False when the switch is off
   To give another ability one: draw it in marks.js, add it to bake.js, put its name in SHEETS here and call mark() where the ability's own effect starts. */
(window.Effects ||= {}).marks = env => {
  env.fx('Styles', [['marks.on', 'Hit areas on the ground', 1, 0, 1, 1, ['Off', 'On']]]);
  const on = () => !!window.FX.get('marks.on');
  const SHEETS = { roamer: ['markcats'], drunk: ['drunkwash'], clobber: ['markupper', 'markhay'], ike: ['markstab'] };
  for (const key in SHEETS) env.drawnFor(key, SHEETS[key], { low: 1, style: key === 'drunk' || key === 'ike' ? '' : 'cel', when: on }); // loaded behind the game, see drawn.js
  function mark(name, e, long = 1, wide = long, big = false) {
    if (!on()) return false;
    const n = Math.hypot(e.dx, e.dy) || 1, dx = e.dx / n, dy = e.dy / n, side = dx < 0 ? -1 : 1; // the drawing never lies upside down
    const at = { x: e.x ?? e.u.x, y: e.y ?? e.u.y, z: 5, b: { u: [dx * long, dy * long, 0], v: [-dy * side * wide, dx * side * wide, 0] } };
    env.drawn({ name, big, turn: 1, lie: 1, quick: 1, ...at, dx, dy, at: () => at });
    return true;
  }
  /* Ike's Q, in every style: the one stab in front of where he lands, as far and as wide as it hits. It is there while he is on his way */
  const slit = (e, u) => { const K = Cast.stabOf(u), go = e.r || 140; mark('markstab', { ...e, x: e.x + e.dx * go, y: e.y + e.dy * go }, (u.r + K.qFront) / 210, K.qSide / 45); };
  return { mark, slit, marks: { get on() { return on(); }, set on(v) { window.FX.set('marks.on', v ? 1 : 0); } } };
};
