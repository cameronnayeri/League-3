/* Healing in the fountain, in the testing arena and on dummies waits until nobody has hurt you for rules.calm seconds */
const { M, MAPS, ok } = require('./lib.js');
const mk = (map, o) => { const w = M.World(MAPS[map]); w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; w.opt.towers = false; const u = w.join('me', 0, 'clobber'), t = w.join('foe', 1, 'clobber', o);
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) w.tick(); }, put = (x, y) => { u.x = u.px = x; u.y = u.py = y; t.x = t.px = x + 130; t.y = t.py = y; };
  const hit = (by, on) => { const a = on.hp; w.send(by.pid, { k: 'attack', id: on.id }); for (let i = 0; i < 600 && on.hp >= a; i++) w.tick(); w.send(by.pid, { k: 'stop' }); by.wind = null; };
  return { w, u, t, go, put, hit, heals: (q, s) => { const a = q.hp; go(s); return q.hp - a; } }; };

{ const g = mk('city'), { w, u, t } = g, p = w.map.pad0; g.put(p.x, p.y); g.go(.1); u.hp = u.max * .3; ok('the fountain heals at once when nobody hit you', g.heals(u, 1) > u.max * .1);
  u.hp = u.max * .3; g.hit(t, u); ok('a hit stops it', g.heals(u, 2.5) === 0); g.hit(t, u); ok('another hit starts the wait again', g.heals(u, 2.5) === 0); ok('and then it heals', g.heals(u, 1.5) > u.max * .08);
  g.put(0, 0); u.hp = u.max * .3; g.hit(t, u); ok('out on the map the slow healing goes on', g.heals(u, 1) > 0); }
{ const g = mk('arena'), { u, t } = g; g.put(0, 0); g.go(.1); u.hp = u.max * .5; g.hit(t, u); ok('in the testing arena nothing heals after a hit', g.heals(u, 2.5) === 0); ok('and then it does', g.heals(u, 1.5) > 0); }
{ const g = mk('arena', { dummy: 1 }), { w, u, t } = g; g.put(0, 0); g.go(.1); g.hit(u, t); ok('a dummy keeps the damage', g.heals(t, 2.5) === 0 && t.hp < t.max); g.go(6); ok('and fills up after', t.hp === t.max);
  g.hit(u, t); w.set('rules.calm', 0); ok('the wait is a slider', g.heals(t, .2) > 0); }
