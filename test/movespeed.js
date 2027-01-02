/* Move speed: 340 for melee champions, 330 for ranged ones, in the testing arena and in the fountain too */
const { M, MAPS, ok } = require('./lib.js');
for (const map of ['arena', 'city']) { const w = M.World(MAPS[map]), bad = []; w.rules.firstWave = w.nextWave = 1e9; w.rules.hgT = 0; // without Homeguard, which has its own test
  for (const k of M.ROSTER) { const u = w.join(k, 0, k), base = u.def.range > 300 ? 330 : 340; w.tick(); const pad = u.atPad, a = w.speed(u); u.x = u.px = u.y = u.py = 0; w.tick(); w.tick(); const b = w.speed(u); if (!pad || u.atPad || Math.abs(a - base) > .01 || Math.abs(b - base) > .01) bad.push(`${k} ${a} ${b}`); w.leave(u); }
  ok(`${map}: 340 melee, 330 ranged, and the fountain changes nothing`, !bad.length, bad.join()); }
