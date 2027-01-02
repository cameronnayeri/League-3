'use strict';
/* The crow on Crow's hat (public/fx/crow-bird.js): it follows u.crC and nothing else, is back on the hat when that is over, and never jumps */
const lib = require('./lib.js'), ok = (good, name) => lib.ok(name, good), fs = require('fs'), path = require('path');
const { step, sitting, FEEL } = require('../public/fx/crow-bird.js');
const T = 1 / 60;
/* plays s seconds. C: { crC, dead, her }. Gives the biggest jump in one step while it is in the air */
const play = (b, C, s, move) => {
  let far = 0;
  for (let i = 0; i < Math.round(s * 60); i++) {
    if (move) move(C, i);
    C.crC = Math.max(0, C.crC - T);
    const was = b.mode !== 'gone' && (b.air || b.mode === 'back') && b.x ? [b.x, b.y, b.z] : null, m = b.mode;
    step(b, T, C.her, C.crC, C.dead);
    if (was && m === b.mode && (m === 'back' || b.air)) far = Math.max(far, Math.hypot(b.x - was[0], b.y - was[1], b.z - was[2]));
  }
  return far;
};
const fresh = () => ({ crC: 0, dead: false, her: { x: 100, y: 200, z: 190, face: 1, sit: 1.5 } });
const off = (b, C) => Math.hypot(b.x - C.her.x, b.y - C.her.y, b.z - C.her.z);

{ const b = sitting(false), C = fresh(); play(b, C, 2); ok(b.mode === 'sit' && b.clip === 'sit', 'it sits while nothing happens');
  C.crC = 5; play(b, C, .2); ok(b.clip === 'off' && !b.air, 'a fight: it ducks on the hat first');
  const jump = play(b, C, 1); ok(b.mode === 'off' && b.clip === 'fly' && off(b, C) > 200, 'then it flies away'); ok(jump < 20, 'without a jump, ' + jump.toFixed(1));
  play(b, C, 1.4); ok(b.mode === 'gone', 'and is gone');
  const back = play(b, C, 2.35); ok(b.mode === 'back' && b.clip === 'land', 'it comes in to land just before its time is over, ' + b.mode + ' ' + b.clip); ok(off(b, C) < 20, 'close to the hat then'); ok(back < 30, 'on a smooth way, ' + back.toFixed(1));
  play(b, C, .15); ok(b.mode === 'down', 'on the hat when crC is over'); play(b, C, 1); ok(b.mode === 'sit', 'and it sits again'); }
{ const b = sitting(true), C = fresh(); C.crC = 1.5; play(b, C, .9); ok(b.mode === 'back', 'on its way back'); const at = [b.x, b.y]; C.crC = 5; step(b, T, C.her, 5, false); ok(b.mode === 'off' && Math.hypot(b.x - at[0], b.y - at[1]) < 20, 'hit again: it turns away from where it is'); play(b, C, 2.2); ok(b.mode === 'gone', 'and leaves'); play(b, C, 4); ok(b.mode === 'sit', 'and still comes back later'); }
{ const b = sitting(true), C = fresh(); C.crC = 1.8; const j = play(b, C, 1.8, (c, i) => { c.her = { ...c.her, x: c.her.x + 5.5 + (i === 50 ? 400 : 0) }; }); ok(j < 45, 'she runs and blinks while it lands: it does not jump, ' + j.toFixed(1)); ok(b.mode === 'down', 'and it still lands in time'); }
{ const b = sitting(false), C = fresh(); play(b, C, .5); C.dead = true; play(b, C, 3); ok(b.mode === 'gone', 'she dies: it is gone'); C.dead = false; play(b, C, FEEL.come + .1); ok(b.mode === 'down', 'she is back: it comes back to her'); }
/* it must never fly twice for one fight. The match is a little behind or ahead of the picture, so a bit of crC is left when it lands */
for (const late of [0, .02, .06, .15]) { const b = sitting(false), C = fresh(), log = []; let c = 5;
  for (let i = 0; i < 60 * 9; i++) { c = Math.max(0, c - T); const was = b.mode; step(b, T, C.her, c > 0 && c < 3 ? c + late : c, false); if (b.mode !== was) log.push(b.mode); }
  ok(log.join() === 'off,gone,back,down,sit', 'one fight, one flight, ' + late + ' s late: ' + log.join()); }
{ const b = sitting(true), C = fresh(); C.crC = 1; play(b, C, .5); C.her = null; play(b, C, .1); ok(b.mode === 'gone', 'she goes out of sight: it does not hang in the air'); }
{ const f = fs.readFileSync(path.join(__dirname, '../public/assets/held/crowbird.glb')), j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)));
  ok(['sit', 'off', 'fly', 'glide', 'land'].every(n => j.animations.some(a => a.name === n)), 'the model has every move'); ok(f.length < 400000, 'and is small, ' + (f.length / 1024 | 0) + ' KB'); }
