/* The base of Jerry's second kit (public/jerry.js): the switch, and oil that lights itself */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = kind => {
  const w = M.World(MAPS.city); w.set('CHAMPS.smokey.kit.vKind', kind);
  const u = w.join('me', 0, 'smokey'), d = w.hack.dummy(-100, Y, 'eon');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 40; i++) for (const k of 'rqwe') if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y }); d.post = { x: -100, y: Y }; d.max = d.hp = 9e4;
  const has = k => w.zones.some(z => z.k === k && !z.done);
  return { w, u, d, K: u.def.kit, has, go(s, f) { for (let i = 0; i < s * 60; i++) { w.tick(); if (f && f()) return i / 60; } return -1; } };
};
{
  const t = mk(1); t.w.send('me', { k: 'w', x: -100, y: Y }); t.go(2);
  ok('first kit: the can lies there and waits for fire', t.has('oil') && !t.has('flame') && t.d.hp === t.d.max);
}
{
  const t = mk(2); t.w.send('me', { k: 'w', x: -100, y: Y });
  t.go(2, () => t.has('oil')); const s = t.go(3, () => t.has('flame'));
  ok('second kit: the oil lights itself', Math.abs(s - t.K.wFuse) < .15, s.toFixed(2));
  t.go(1); ok('and burns whoever stands in it', t.d.hp < t.d.max);
}
{
  const t = mk(2), { oil } = t.w.hook(t.u), ring = { x: 300, y: Y, r: 60 };
  oil.pour(t.u, 'slick', 300, Y, 80, 6, 20, { fuse: 1, burns: .5 });
  ok('oil alone is not hot', !oil.hot(t.u, ring)); t.go(1.3); ok('once lit it is', oil.hot(t.u, ring)); t.go(.6); ok('and out after its own time', !oil.hot(t.u, ring));
}
for (const kind of [1, 2]) for (const near of [true, false]) {
  const t = mk(kind), { oil } = t.w.hook(t.u);
  oil.pour(t.u, 'slick', near ? -100 : 400, Y, 80, 6, 20);
  t.w.send('me', { k: 'attack', id: t.d.id }); t.go(1.2);
  const hit = t.d.hp < t.d.max, on = kind === 2 && near;
  ok(`kit ${kind}: a basic attack on somebody ${near ? 'in' : 'beside'} the oil ${on ? 'lights it' : 'does not'}`, hit && !t.has('slick') === on);
}
