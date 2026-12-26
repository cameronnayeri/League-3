/* Slows: only the strongest counts, a weaker one that lasts longer takes over after it. A charm and a fear are slows too */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, near = (a, b, d = .03) => Math.abs(a - b) <= d;
const mk = (key = 'smokey') => {
  let A; // what kits get
  const L = globalThis.Cast.LIST.eon, was = L.make;
  L.make = a => ((A = a), was(a));
  const v = M.World(MAPS.city), t = v.join('me', 0, key);
  L.make = was;
  v.nextWave = 1e9; v.tick();
  t.x = t.px = -500; t.y = t.py = Y;
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) v.tick(); };
  return { w: v, u: t, A, go, by: () => (t.slow > 0 ? t.slowBy : 0) };
};

{ const t = mk(); t.A.slow(t.u, .3, 3); t.A.slow(t.u, .5, .5); ok('the strong one counts, they do not add up', t.by() === .5);
  t.go(.6); ok('then the weaker one takes over with the time it has left', t.by() === .3 && near(t.u.slow, 2.4), t.by(), t.u.slow);
  t.go(2.35); ok('until its 3 s are over', t.by() === .3); t.go(.1); ok('and not longer', t.by() === 0 && !t.u.slows); }
{ const t = mk(); t.A.slow(t.u, .5, .5); t.A.slow(t.u, .3, 3); t.go(.6); ok('the same the other way round', t.by() === .3 && near(t.u.slow, 2.4), t.by(), t.u.slow); }
{ const t = mk(); t.A.slow(t.u, .3, 3); t.A.slow(t.u, .3, 1); ok('an equal shorter one does not cut it short', near(t.u.slow, 3)); t.go(1); t.A.slow(t.u, .3, 3); ok('an equal longer one starts it over', near(t.u.slow, 3)); }
{ const t = mk(); t.A.slow(t.u, .5, 3); t.A.slow(t.u, .3, 1); ok('a weaker one that ends sooner is forgotten', !t.u.slows); }
{ const t = mk(); t.A.slow(t.u, .2, 3); t.A.slow(t.u, .6, 1); t.A.slow(t.u, .4, 2); const got = [t.by()]; t.go(1.1); got.push(t.by()); t.go(1); got.push(t.by()); t.go(1); got.push(t.by()); ok('three of them come one after the other', got.join() === '0.6,0.4,0.2,0', got.join()); }
{ const t = mk(); t.A.slow(t.u, .6, 4); let most = 0; for (let i = 0; i < 180; i++) { t.A.slow(t.u, .28, 5); t.A.slow(t.u, .35, 4.5); t.w.tick(); most = Math.max(most, (t.u.slows || []).length); } ok('standing in oil does not pile them up', most === 2, most); }
{ const t = mk(); t.u.spells = { d: 'cleanse', f: 'blink' }; t.A.slow(t.u, .3, 3); t.A.slow(t.u, .5, 1); t.w.send('me', { k: 'd', x: t.u.x, y: Y }); t.go(1.2); ok('Cleanse takes all of them', t.by() === 0 && !t.u.slows); }
{ const t = mk('nue'); for (let i = 0; i < 3; i++) t.w.hack.level(t.u); t.w.send('me', { k: 'rank', a: 'w' }); t.w.tick(); t.A.slow(t.u, .3, 3); t.A.slow(t.u, .5, 1); t.w.send('me', { k: 'w', x: 0, y: Y }); t.go(1.2); ok("so does Goro's W", t.u.wT > 0 && t.by() === 0 && !t.u.slows); }

/* how far they walk in half a second */
const walk = (how, by) => { const t = mk(); t.go(.1); const x = t.u.x; if (by) t.A.slow(t.u, by, 3);
  if (how === 'charm') t.A.charm(t.u, { x: x + 3000, y: Y, r: 0 }, 2); else if (how) t.A.fear(t.u, { x: x - 100, y: Y }, 2, how); else t.w.send('me', { k: 'move', x: x + 2000, y: Y });
  t.go(.5); return t.u.x - x; };
{ const full = walk(), is = (d, f) => near(d / full, f, .04);
  ok('a charm is a 50% slow', is(walk('charm'), .5), walk('charm') / full);
  ok('with a weaker slow it stays 50%', is(walk('charm', .3), .5), walk('charm', .3) / full);
  ok('with a stronger one that one counts', is(walk('charm', .7), .3), walk('charm', .7) / full);
  ok('a fear at 60% the same', is(walk(.6), .6) && is(walk(.6, .3), .6) && is(walk(.6, .7), .3), walk(.6) / full, walk(.6, .3) / full, walk(.6, .7) / full);
  ok('a fear that makes them faster still does', is(walk(1.2), 1.2) && is(walk(1.2, .5), .6), walk(1.2) / full, walk(1.2, .5) / full); }
