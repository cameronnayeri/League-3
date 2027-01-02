/* Jerry's W in his second kit, the geyser (public/jerry/w.js) */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (kind = 2) => {
  const w = M.World(MAPS.city); w.set('CHAMPS.smokey.kit.vKind', kind);
  const u = w.join('me', 0, 'smokey'), d = w.hack.dummy(-100, Y, 'eon');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 40; i++) for (const k of 'rqwe') if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y }); d.post = { x: -100, y: Y }; d.max = d.hp = 9e4;
  const has = k => w.zones.some(z => z.k === k && !z.done);
  return { w, u, d, K: u.def.kit, has, lost: () => d.max - d.hp, go(s, f) { for (let i = 0; i < s * 60; i++) { w.tick(); if (f && f()) return i / 60; } return -1; } };
};
/* casts it and waits for the oil */
const cast = (t, x = -100) => { t.w.send('me', { k: 'w', x, y: Y }); return t.go(2, () => t.has('jerrygeyser')); };
{
  const t = mk(); cast(t);
  ok('one charge, and it cools down', t.u.cd.w > t.w.cool(t.u, 'w') - .5 && t.u.cd.w <= 13, t.u.cd.w.toFixed(1));
  t.go(.5); ok('while it bubbles it slows and hurts nobody', t.d.slow > 0 && !t.lost() && !(t.d.up > 0));
  const s = .5 + t.go(2, () => t.d.up > 0);
  ok('it goes off on time', Math.abs(s - t.K.wBoil) < .06, s.toFixed(2));
  ok('damage and a knock up', t.lost() > 50 && Math.abs(t.d.up - t.K.wLift) < .05, t.lost().toFixed(0), t.d.up.toFixed(2));
  const hit = t.lost(); ok('the ground burns', t.has('flame')); t.go(.9); ok('and hurts a little', t.lost() > hit && t.lost() < hit * 1.6, (t.lost() - hit).toFixed(0));
  t.go(.3); ok('then it is over', !t.has('flame') && !t.has('slick') && !t.has('jerrygeyser'));
  t.w.send('me', { k: 'w', x: -100, y: Y }); ok('no second charge', t.go(1.5, () => t.has('jerrygeyser')) < 0);
}
{
  const t = mk(); cast(t); t.go(.3); t.d.x = t.d.px = 200; t.d.post.x = 200; t.go(1.5);
  ok('whoever walked out is safe', !t.lost());
}
{
  const t = mk(); t.w.set('CHAMPS.smokey.kit.wBoil', 3); cast(t); t.w.send('me', { k: 'attack', id: t.d.id });
  const s = t.go(2, () => t.d.up > 0); ok('a basic attack on somebody in it sets it off', s > 0 && s < 1.5, s.toFixed(2));
}
{
  const t = mk(), { oil } = t.w.hook(t.u); t.w.set('CHAMPS.smokey.kit.wBoil', 3); cast(t);
  oil.light(t.u, oil.pour(t.u, 'slick', 100, Y, 60, 6, 20, { hurt: 'w3', burns: .5 }));
  const s = t.go(2, () => t.d.up > 0); ok('fire that touches it sets it off', s >= 0 && s < .4, s.toFixed(2));
}
{
  const t = mk(), { oil } = t.w.hook(t.u), far = oil.pour(t.u, 'slick', 120, Y, 80, 6, 20, { hurt: 'w3', burns: 1 }); cast(t); t.go(1.3);
  ok('and it lights other oil it touches', !!far.done);
}
{
  const t = mk(); t.w.send('me', { k: 'w', x: 900, y: Y }); t.go(2, () => t.has('jerrygeyser'));
  const z = t.w.zones.find(q => q.k === 'jerrygeyser'); ok('never further than its range', Math.abs(Math.hypot(z.x + 500, z.y - Y) - t.K.wFar) < 45);
}
{
  const t = mk(1); t.w.send('me', { k: 'w', x: -100, y: Y }); t.go(1); t.w.send('me', { k: 'w', x: -100, y: Y }); t.go(1);
  ok('the first kit keeps its two cans', t.w.zones.filter(z => z.k === 'oil').length === 2 && t.u.cd.w > 0 && t.u.wN === 0);
}
