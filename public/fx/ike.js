'use strict';
/* Ike: his bike under him while he rides, a plain shape from world.js for now. His katana is part of his model (the sheath hides during E's attacks, see hide in his look).
   The flat marks (the stab line, the comb ring, katana cuts, the pop and the explosion) are show events drawn by game.js.
   Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).ike = env => {
const { shape, INK, faceOf } = env;
function ikeing(items, units, pos, sees) { for (const u of units) { if (u.key !== 'ike' || u.kind !== 'champ' || u.dead) continue; const [x, y] = pos(u); if (sees && !sees(x, y)) continue; const face = faceOf(u.fx, u.fy);
  if (u.ikB > 0) items.push({ model: shape('bike'), x, y, face, ink: INK }); } }
return { ikeing }; };
