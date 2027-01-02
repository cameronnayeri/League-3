/* A minion that was last hit pays everybody of that team within 1500 units: all of it for one or two, 75% each for three. No coins */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, FULL = M.MINION.melee.gold;
/* who stands how far from the minion. The first one gets the last hit, unless by says who */
const play = (at, { by = 0, dead = -1, key = 'clobber', type = 'melee' } = {}) => {
  const w = M.World(MAPS.city); w.rules.firstWave = w.nextWave = 1e9; w.rules.trickle = 0; w.opt.towers = false; for (const c of w.camps) c.next = 1e9;
  const us = at.map((_, i) => w.join('p' + i, 0, key)), foe = w.join('foe', 1, 'clobber'); w.tick();
  const m = w.unit({ kind: 'minion', type, k: M.MINION[type], team: 1, x: -500, y: Y, r: 40, max: 1, ad: 0, range: 60, as: 1, ms: 0, lane: 0, pts: [{ x: 0, y: Y }, { x: 1, y: Y }], i: 1, side: 0, think: 9e9, aggro: 0, skip: 0, miss: 0 });
  us.forEach((u, i) => Object.assign(u, { x: m.x + at[i], px: m.x + at[i], y: Y, py: Y })); Object.assign(foe, { x: m.x, px: m.x, y: Y + 90, py: Y + 90 }); if (dead >= 0) Object.assign(us[dead], { dead: true, hp: 0, respawn: 99 });
  const was = [...us, foe].map(u => u.gold), loot = [], other = []; m.hp = 1; m.armor = 0;
  if (by == null) w.shots.push({ k: 't', by: null, team: 0, x: m.x, y: m.y, f: m, v: 9999, n: 999, pure: true, land: null }); else w.shots.push({ k: 't', by: us[by], team: 0, x: m.x, y: m.y, f: m, v: 9999, n: 999, pure: true });
  for (let i = 0; i < 90; i++) { w.tick(); for (const e of w.events) if (e.k === 'loot') loot.push(e.u); else if (['toss', 'catch', 'miss'].includes(e.k)) other.push(e.k); }
  return { w, m, got: [...us, foe].map((u, i) => +(u.gold - was[i]).toFixed(2)), loot: loot.length, other: other.length + w.coins.length };
};
const is = (name, r, want) => ok(name, r.m.dead && r.got.join() === [...want, 0].join() && r.loot === want.filter(Boolean).length && !r.other, r.got.join());
is('alone: all of it', play([-150]), [FULL]);
is('two: all of it for both', play([-150, 1400]), [FULL, FULL]);
is('three: 75% each', play([-150, 800, -1400]), [FULL * .75, FULL * .75, FULL * .75]);
is('further than 1500 away: nothing, and not counted', play([-150, 800, -1600]), [FULL, FULL, 0]);
is('whoever got it is paid from anywhere', play([-1700, 100]), [FULL, FULL]);
is('also when two allies stand by and share', play([-3000, 100, 200]), Array(3).fill(FULL * .75));
is('and when dead by then', play([-150, 200], { dead: 0 }), [FULL, FULL]);
is('a dead ally gets nothing', play([-150, 200], { dead: 1 }), [FULL, 0]);
is('a cannon the same way', play([-150, 200, 300], { type: 'cannon' }), Array(3).fill(M.MINION.cannon.gold * .75));
{ const r = play([-150, 200], { key: 'ike' }); ok('the extra gold of Slick is only his', r.got[0] > FULL && r.got[1] === FULL, r.got.join()); }
/* real waves: nothing for what minions kill, and no coins */
{ const w = M.World(MAPS.city); w.rules.trickle = 0; for (const c of w.camps) c.next = 1e9; const u = w.join('me', 0, 'clobber'); let died = 0, coins = 0; w.cheat.god = 1; for (let i = 0; i < 60 * 70; i++) { Object.assign(u, { x: -400, px: -400, y: 2130, py: 2130 }); w.tick(); died += w.events.filter(e => e.k === 'die' && e.t.kind === 'minion' && e.t.team === 1).length; coins += w.coins.length; }
  ok('no last hit, no gold', died > 2 && u.gold === w.rules.startGold && !coins, died, u.gold); }
