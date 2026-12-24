/* Shields: each one has its own size and time, they add up, and damage goes into the one that ends soonest */
const { M, MAPS, ok } = require('./lib.js');
const near = (a, b, d = 1) => Math.abs(a - b) <= d;
const mk = (key = 'eon') => {
  const w = M.World(MAPS.city), u = w.join('me', 0, key);
  w.nextWave = 1e9;
  w.tick();
  const H = w.hack, go = s => { for (let i = 0; i < Math.round(s * 60); i++) w.tick(); };
  return { w, u, go, give: (n, s) => H.shield(u, n, s), hurt: n => H.hurt(u, n) };
};

{ const t = mk(); t.give(200, 8); t.go(1); t.give(100, 4);
  ok('200 for 8 s and then 100 for 4 s are 300', near(t.u.shield, 300), t.u.shield);
  t.go(3.9); ok('still 300 just before the short one ends', near(t.u.shield, 300), t.u.shield);
  t.go(.2); ok('then 200', near(t.u.shield, 200), t.u.shield);
  t.go(2.8); ok('the long one keeps its own time', near(t.u.shield, 200), t.u.shield);
  t.go(.2); ok('and ends after its 8 s', t.u.shield === 0, t.u.shield); }
{ const t = mk(); t.give(100, 4); t.give(200, 8);
  t.go(4.1); ok('the same the other way round', near(t.u.shield, 200), t.u.shield); }
{ const t = mk(); t.give(200, 8); t.give(100, 4); const hp = t.u.hp;
  t.hurt(60); ok('damage goes into the shield that ends soonest', t.u.shields.map(q => Math.round(q.n)).join() === '200,40', JSON.stringify(t.u.shields));
  t.hurt(90); ok('what is too much for it goes into the next', t.u.shields.map(q => Math.round(q.n)).join() === '150' && t.u.hp === hp, JSON.stringify(t.u.shields));
  t.hurt(180); ok('and the rest hits the health', t.u.shield === 0 && near(t.u.hp, hp - 30), t.u.shield, hp - t.u.hp); }
{ const t = mk(); t.give(200, 8); t.go(5); t.give(100, 4); t.hurt(50);
  ok('soonest means the time left now, not how long it was given for', t.u.shields.map(q => Math.round(q.n)).join() === '150,100', JSON.stringify(t.u.shields)); }
{ const t = mk(); t.u.spells = { d: 'barrier', f: 'blink' }; t.give(500, 8); t.w.send('me', { k: 'd', x: t.u.x, y: t.u.y }); t.w.tick();
  ok('Barrier adds to a bigger shield', t.u.shield > 550, t.u.shield); t.go(3); ok('and leaves it alone when it ends', near(t.u.shield, 500), t.u.shield); }
