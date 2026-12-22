'use strict';
/* What Servo is made of and his palettes. The shading itself is public/metal.js, for any model built in code.
   Every part of his body lands in one slot, picked from its bone and its colour key (slotOf), so a new part gets a fitting one by itself. A palette says for each slot which colour and which stuff: satin, brushed, polished, gun, graphite, enamel, paint, rubber (STUFF in metal.js).
   ServoLook 'palette' picks one of PALETTES, 'material' new is this and old is the flat paint of before, in the palette's colours too. Cyan stays his energy and orange the heat of W: no palette uses them on the body. */
window.ServoMetal = (() => {
const SLOT = ['arm', 'head', 'groove', 'lid', 'hull', 'fender', 'yoke', 'cap', 'armour', 'bumper', 'frame', 'joint', 'base', 'vent', 'tire', 'hub', 'muz', 'deep', 'secA', 'secB', 'rail', 'rod', 'rim', 'tread'], N = Object.fromEntries(SLOT.map((k, i) => [k, i]));
/* bone and colour key to slot. Keys in servo.js: h and h2 the shell, i ivory, i2 and s the sections in the arm, g and g2 mechanics, m black, d the darkest */
function slotOf(p) { const b = p.bone || 'root', c = p.c, wheel = /^wheel/.test(b), low = /^(root|steer|base)/.test(b), head = /^(wrist|band|flap|muz)/.test(b), sec = /^(up|fo)[AB]$/.test(b);
  if (c === 'i2') return 'secA'; if (c === 's') return 'secB'; if (c === 'd') return 'deep';
  if (p.s === 'loft' && p.loft && !head && !wheel && (c === 'g' || c === 'g2') && p.loft.every(r => r[1] <= 6.5)) return 'rod'; // thin round bars: the pistons
  if (wheel) return c === 'm' ? 'tire' : c === 'h2' || c === 'h' ? 'hub' : c === 'g' ? 'joint' : 'tread';
  if (c === 'm') return head ? 'muz' : 'tire';
  if (c === 'h' || c === 'h2') return head ? (c === 'h2' ? 'groove' : /^flap/.test(b) ? 'lid' : 'head') : b === 'turret' ? 'yoke' : /^steer/.test(b) ? 'fender' : low ? 'hull' : 'arm';
  if (c === 'i') return head ? 'armour' : low ? 'bumper' : 'cap';
  if (sec) return 'rail'; if (b === 'muz') return 'rim'; /* round the lenses, lighter than their face and the groove behind it */ if (head) return 'vent';
  return b === 'turret' ? 'base' : c === 'g2' ? (low ? 'frame' : 'joint') : low ? 'frame' : 'joint'; }

/* the dark parts are nearly the same in all of them, so his mechanics always read */
const MECH = { frame: ['#3b3e47', 'gun'], joint: ['#40444e', 'gun'], base: ['#41454f', 'gun'], vent: ['#2f323a', 'graphite'], tire: ['#3e3935', 'rubber'], tread: ['#5c564f', 'rubber'], rim: ['#6b717c', 'gun'], hub: ['#aeb4bd', 'satin'], muz: ['#2c2e35', 'graphite'], deep: ['#1b1c21', 'graphite'], secA: ['#d3d8dc', 'polished'], secB: ['#edf0f2', 'polished'], rail: ['#444954', 'gun'], rod: ['#aab2bd', 'polished'] };
const PALETTES = {
  gold: { name: 'Gold', ...MECH, arm: ['#f1ae34', 'satin'], head: ['#f7b843', 'brushed'], groove: ['#cd8620', 'satin'], lid: ['#f1ae34', 'brushed'], hull: ['#bd8528', 'paint'], fender: ['#d2962e', 'paint'], yoke: ['#e6a639', 'satin'], cap: ['#f3e8cf', 'satin'], armour: ['#f6ebd2', 'paint'], bumper: ['#ded3bb', 'paint'], hub: ['#d29a38', 'satin'] },
  steel: { name: 'Steel', ...MECH, arm: ['#d2d3c9', 'satin'], head: ['#ebeadf', 'brushed'], groove: ['#7d848c', 'brushed'], lid: ['#dfdfd5', 'brushed'], hull: ['#5c626b', 'paint'], fender: ['#bdbfb7', 'paint'], yoke: ['#a2a6a6', 'satin'], cap: ['#5b626d', 'satin'], armour: ['#f6f4e8', 'paint'], bumper: ['#c4c5bc', 'paint'] },
  ceramic: { name: 'Ceramic', ...MECH, frame: ['#2f3239', 'gun'], joint: ['#2f3239', 'gun'], base: ['#353941', 'gun'], arm: ['#fff3da', 'enamel'], head: ['#fff8e2', 'enamel'], groove: ['#5b616b', 'brushed'], lid: ['#fff3da', 'enamel'], hull: ['#dccdaf', 'paint'], fender: ['#f0e6d0', 'paint'], yoke: ['#f6e9cc', 'enamel'], cap: ['#6d737d', 'satin'], armour: ['#535963', 'satin'], bumper: ['#666c76', 'paint'] },
  precision: { name: 'Precision', ...MECH, arm: ['#d3dbda', 'satin'], head: ['#f3f5ef', 'brushed'], groove: ['#767a80', 'brushed'], lid: ['#e6eae6', 'brushed'], hull: ['#4b4f58', 'paint'], fender: ['#a3abae', 'paint'], yoke: ['#5e636c', 'satin'], cap: ['#e4bf60', 'satin'], armour: ['#eac878', 'satin'], bumper: ['#b3babc', 'paint'], hub: ['#c7a853', 'satin'] },
  celadon: { name: 'Celadon', ...MECH, arm: ['#a6dcb6', 'enamel'], head: ['#b4e6c2', 'enamel'], groove: ['#bf9347', 'brushed'], lid: ['#a6dcb6', 'enamel'], hull: ['#6b9d80', 'paint'], fender: ['#86b996', 'paint'], yoke: ['#8fc9a4', 'enamel'], cap: ['#e4bc66', 'satin'], armour: ['#fbf0d4', 'paint'], bumper: ['#ddd3b9', 'paint'], hub: ['#d2a855', 'satin'] },
};
const palette = () => PALETTES[ServoLook.get('palette')] || PALETTES.gold, listOf = q => SLOT.map(k => q[k]), isNew = () => ServoLook.get('material') !== 'old';

/* dark where parts meet, worked out once from the model at rest (arm straight forward) and stored in its corners as a grey, the colour comes later from the palette */
const JOINTS = [[0, 92], [104, 92], [208, 92]], c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function contact([x, y, z], p) { const b = p.bone || 'root', k = slotOf(p); let f = 1;
  if (/^(root|steer)/.test(b)) f *= .62 + .38 * c01((z - 4) / 40); // the street takes the light from below
  if (b === 'root' && z > 54 && Math.hypot(x, y) < 60) f *= .78; // under the turret
  if (b === 'turret' && z < 80 && k !== 'base') f *= .72; // where the yoke stands on it
  if (Math.abs(x) < 17) for (const [jy, jz] of JOINTS) { const d = Math.hypot(y - jy, z - jz); if (d < 30) f *= .62 + .38 * d / 30; }
  if (k === 'secA' || k === 'secB') { const t = c01((y - (b[0] === 'u' ? 0 : 104) - 6) / 90); f *= .74 + .26 * t; } // deep in the sleeve at one end
  if (k === 'groove') f *= .66 + .34 * c01((8 - Math.abs(y - 208 - 47.5) + 6) / 10); // beside the bands, which stand out over it
  return f; }

let body = null, lens = null;
const bodyLook = () => body || (body = Gfx.metal.look(p => N[slotOf(p)], listOf(palette())));
const lensLook = () => lens || (lens = Gfx.metal.look(p => p.c === 'bez' ? 1 : /^(core|eyeC|hot|w3)$/.test(p.c) && p.r < 6 ? 2 : 0, [['#ffffff', 'glass'], ['#ffffff', 'graphite'], ['#ffffff', 'glow']]));
/* the recipe from servo.js in the look that is picked */
function dress(rec) { if (isNew()) return { ...rec, shade: { metal: bodyLook() }, tint: (v, p) => { const f = contact(v, p); return [f, f, f]; } };
  const k = ServoLook.get('palette'); if (k === 'gold' || !PALETTES[k]) return rec; // exactly as it was
  const q = palette(), old = rec.tint; return { ...rec, parts: rec.parts.map(p => ({ ...p, c: q[slotOf(p)][0], key: p.c })), tint: (v, p, col) => old(v, { ...p, c: p.key }, col) }; }
/* his body to draw now. The new look is built once for each head and changes its palette in place, the old paint once for each palette that is looked at */
const made = {}; function bodyOf(R, SV, head) { const k = head + (isNew() ? '' : '|' + ServoLook.get('palette')); return made[k] || (made[k] = R.model(dress(SV.body(head)))); }
const glass = rec => isNew() ? { ...rec, shade: { metal: lensLook() } } : rec;
ServoLook.changed(k => { if (k === 'palette' && body) body.set(listOf(palette())); });
return { PALETTES, SLOT, slotOf, body: bodyOf, glass, key: () => isNew() ? 'n' : 'o' }; })();
