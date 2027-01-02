/* Experience: minions and champions teach everybody close by (100%, 75% or 50% each), a jungle monster only its killer, a tower nobody */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < .01);
const play = (kind, at, { by = 0, dead = -1, pal = -1, help = -1, ago = 1 } = {}) => {
  const w = M.World(MAPS.city); w.rules.firstWave = w.nextWave = 1e9; w.rules.trickle = 0; w.opt.towers = false; for (const c of w.camps) c.next = 1e9;
  const us = at.map((_, i) => w.join('p' + i, i === pal ? 1 : 0, 'clobber')), foe = w.join('foe', 1, 'clobber'); w.tick(); let t, full = 0;
  if (kind === 'minion') { full = M.MINION.melee.xp; t = w.unit({ kind, type: 'melee', k: M.MINION.melee, team: 1, x: -500, y: Y, r: 40, max: 1, ad: 0, range: 60, as: 1, ms: 0, lane: 0, pts: [{ x: 0, y: Y }, { x: 1, y: Y }], i: 1, side: 0, think: 9e9, aggro: 0, skip: 0, miss: 0 }); }
  if (kind === 'champ') { t = foe; full = 120; Object.assign(t, { x: -500, px: -500, y: Y, py: Y }); }
  if (kind === 'monster') { const c = w.camps.find(c => c.def.of[0] === 'wolf') || w.camps[0]; c.next = 0; for (let i = 0; i < 120 && !t; i++) { w.tick(); t = w.units.find(u => u.kind === 'monster' && !u.dead); } full = t.k.xp; }
  if (kind === 'building') t = w.units.find(u => u.kind === kind && u.team === 1 && u.type === 'tower' && w.open(u)); if (kind === 'building') w.opt.towers = true;
  for (const u of w.champs) if (kind !== 'champ' && u === foe) Object.assign(u, { x: t.x + 5000, px: t.x + 5000 });
  us.forEach((u, i) => Object.assign(u, { x: t.x + at[i], px: t.x + at[i], y: t.y, py: t.y, xp: 0, level: 17 })); if (dead >= 0) Object.assign(us[dead], { dead: true, hp: 0, respawn: 99 });
  if (help >= 0) { if (ago === 1) { t.hp = t.max = 9e5; w.shots.push({ k: 't', by: us[help], team: 0, x: t.x, y: t.y, f: t, v: 9999, n: 50, pure: true }); for (let i = 0; i < 20; i++) w.tick(); } else t.hurtBy = new Map([[us[help], w.t - ago]]); }
  for (const u of us) u.xp = 0; t.hp = 1; w.shots.push({ k: 't', by: by == null ? null : us[by], team: 0, x: t.x, y: t.y, f: t, v: 9999, n: 1e5, pure: true }); for (let i = 0; i < 20 && !t.dead && !t.gone; i++) w.tick();
  return { full, got: us.map(u => u.xp), fell: t.dead || t.gone };
};
const is = (name, r, want) => ok(name, r.fell && near(r.got, want.map(v => v * r.full)), r.got.join(), 'of', r.full);
for (const kind of ['minion', 'champ']) { is(kind + ', alone: all of it', play(kind, [-150]), [1]); is(kind + ', two: 75% each', play(kind, [-150, 1400]), [.75, .75]); is(kind + ', three: 50% each', play(kind, [-150, 900, -1400]), [.5, .5, .5]);
  is(kind + ', too far away: nothing, and not counted', play(kind, [-150, -1600]), [1, 0]); is(kind + ', a dead ally is not counted', play(kind, [-150, 200], { dead: 1 }), [1, 0]); }
is('a minion teaches whoever is there, not a last hit from far away', play('minion', [-3000, 200]), [0, 1]);
is('a champion always teaches the killer too', play('champ', [-3000, 200]), [.75, .75]);
is('an assist from far away gets a share', play('champ', [-150, -3000], { help: 1 }), [.75, .75]);
is('an assist counts once, also close by', play('champ', [-150, 200, -3000], { help: 1 }), [.75, .75, 0]);
is('with two others close by: three shares', play('champ', [-150, 200, -3000], { help: 2 }), [.5, .5, .5]);
is('an assist by somebody who died since counts', play('champ', [-150, 200], { help: 1, dead: 1, ago: 5 }), [.75, .75]);
is('not after 10 s', play('champ', [-150, -3000], { help: 1, ago: 11 }), [1, 0]);
is('a monster: only the killer', play('monster', [-150, 200, 300]), [1, 0, 0]);
is('no enemy learns from it', play('monster', [-150, 200], { pal: 1 }), [1, 0]);
{ const r = play('building', [-150, 200]); ok('a tower teaches nobody', r.fell && r.got.every(v => !v), r.got.join()); }
