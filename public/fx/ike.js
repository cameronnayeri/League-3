'use strict';
/* Ike: his bike under him while he rides and the katana at his side for E's three attacks. Plain shapes from world.js for now.
   The flat marks (the stab line, the comb ring, katana cuts, the pop and the explosion) are show events drawn by game.js.
   Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).ike = env => {
const { shape, INK, faceOf } = env;
function ikeing(items, units, pos, sees) { for (const u of units) { if (u.key !== 'ike' || u.kind !== 'champ' || u.dead) continue; const [x, y] = pos(u); if (sees && !sees(x, y)) continue; const face = faceOf(u.fx, u.fy);
  if (u.ikB > 0) items.push({ model: shape('bike'), x, y, face, ink: INK });
  if (u.ikK > 0) items.push({ model: shape('katana'), x: x - u.fy * 40 + u.fx * 22, y: y + u.fx * 40 + u.fy * 22, z: 92, face, roll: .35, ink: INK }); } }
return { ikeing }; };
