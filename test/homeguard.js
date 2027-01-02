/* Homeguard: a burst of speed out of the fountain at the start and after a respawn. It waits in the fountain, fades by itself and ends with any fight */
const { M, MAPS, ok } = require('./lib.js');
const mk = (map = 'train') => {
  const w = M.World(M.cleanMap(MAPS[map]));
  w.rules.firstWave = w.nextWave = 1e9;
  w.opt.towers = false;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, 'clobber'), t = w.join('foe', 1, 'clobber'), pad = w.map.pad0;
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) w.tick(); };
  const out = (x = (w.map.padR0 || 620) + 30) => { const d = Math.hypot(pad.x, pad.y); u.x = u.px = pad.x - pad.x / d * x; u.y = u.py = pad.y - pad.y / d * x; };
  return { w, u, t, pad, go, out };
};
{
  const { w, u, t, go, out } = mk();
  const full = w.rules.hgT;
  go(3);
  ok('it waits while you stand in the fountain', u.hg === full);
  ok('the fountain adds nothing to homeguard', Math.abs((w.speed(u) - Math.min(w.speed(u), u.ms * (1 + w.rules.hgUp / 100)))) < .01);
  out(); go(.1);
  const fast = w.speed(u), slow = (u.hg = 0, w.speed(u));
  ok('faster right after leaving', fast > slow * 1.3 && fast < slow * 1.5, fast + ' ' + slow);
  u.hg = full - .1; go(full / 2);
  const half = w.speed(u);
  ok('half of it is left halfway', half > slow * 1.15 && half < fast, half);
  go(full / 2);
  ok('gone at the end', u.hg === 0 && w.speed(u) === slow);
  u.x = u.px = w.map.pad0.x; u.y = u.py = w.map.pad0.y; go(1);
  ok('walking home does not give it again', u.hg === 0);
  u.dead = true; u.hp = 0; u.respawn = .05; go(.5);
  ok('a respawn does', !u.dead && u.hg === full);
  out(); go(.5);
  t.x = t.px = u.x + 120; t.y = t.py = u.y; t.hg = full - 1;
  w.send('me', { k: 'attack', id: t.id });
  for (let i = 0; i < 180 && t.hp >= t.max; i++) w.tick();
  ok('a hit ends it for both', t.hp < t.max && u.hg === 0 && t.hg === 0);
}
{
  const { u, w, go, out } = mk();
  out(2500); go(.1);
  ok('leaving by a teleport does not take it along', u.hg === 0);
  w.addBot(1, 'clobber');
  ok('bots get it, dummies do not', w.champs.at(-1).hg > 0 && (w.addBot(1, 'clobber', { mode: 'still' }), w.champs.at(-1).hg === 0));
}
for (const map of ['duel', 'arena']) ok('not in ' + map, mk(map).u.hg === 0);
