/* Crow's base (public/crow.js): the shots, the reload, the special last shot, the crow on her hat, and how her abilities are put together */
const { M, MAPS, ok } = require('./lib.js'), Crow = require('../public/crow.js'), Y = 2130;
const mk = () => {
  const w = M.World(MAPS.city); w.set('CHAMPS.crow.kit.qKind', 1); w.set('CHAMPS.crow.kit.passiveKind', 1); // the first kinds: bounce shot and Lookout
  const u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [], gun = w.hook(u).gun;
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  const d = w.hack.dummy(-200, Y, 'eon');
  d.max = d.hp = 9e4; d.post = { x: -200, y: Y };
  return { w, u, d, ev, gun, K: u.def.kit, n: s => ev.filter(e => e.s === s || e.k === s).length, go(s, f) { for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events); if (f && f()) return i / 60; } return -1; } };
};
{
  const t = mk();
  t.go(.1);
  ok('she starts with a full gun', t.gun.left(t.u) === t.K.pMag && t.gun.size(t.u) === t.K.pMag);
  t.w.send('me', { k: 'attack', id: t.d.id });
  t.go(30, () => t.gun.loading(t.u) > 0);
  ok('the reload starts after the last shot', t.n('loose') === t.K.pMag && t.n('crowload') === 1, t.n('loose'));
  ok('the last two shots say that she runs low', t.ev.filter(e => e.s === 'crowlow').map(e => e.n).join() === '1,0');
  const long = t.go(5, () => !(t.gun.loading(t.u) > 0));
  ok('no shot while she reloads, and then a full gun again', t.n('loose') === t.K.pMag && t.gun.left(t.u) === t.K.pMag && Math.abs(long - t.K.pLoad) < .05, long.toFixed(2));
  t.go(1.2);
  ok('and she goes on shooting', t.n('loose') > t.K.pMag);
  const hurts = t.ev.filter(e => e.k === 'num' && e.t === t.d).slice(0, t.K.pMag).map(e => Math.round(e.n));
  ok('all shots hurt the same', new Set(hurts).size === 1, hurts.join(' '));
}
{
  const t = mk();
  t.go(.1);
  ok('no skip without the special bullet', t.gun.skip(t.u) === false && t.gun.left(t.u) === t.K.pMag);
  t.gun.arm(t.u); t.gun.reload(t.u);
  ok('it stays through a reload', t.gun.armed(t.u) && !t.gun.special(t.u));
  ok('skip goes to the last shot', t.gun.skip(t.u) && t.gun.left(t.u) === 1 && t.gun.special(t.u));
  t.w.send('me', { k: 'attack', id: t.d.id });
  const first = t.go(3, () => t.n('loose') > 0), s = t.w.shots.find(s => s.by === t.u);
  ok('she waits before she can fire it', first >= t.K.pCock && first < t.K.pCock + .4, first.toFixed(2));
  ok('the shot knows that it is the special one', s && s.special === 1 && s.nth === t.K.pMag);
  ok('it is used up and the reload starts', !t.gun.armed(t.u) && t.gun.loading(t.u) > 0);
  t.gun.reload(t.u);
  t.go(3, () => t.n('loose') > 1);
  ok('reload() ends a reload at once', t.gun.left(t.u) === t.K.pMag - 1);
}
{
  const t = mk(); t.w.bare[0] = false; t.d.x = t.d.px = 950; t.d.post = { x: 950, y: Y };
  t.go(.3);
  ok('the crow lets her see further', t.w.hook(t.u).sight(t.u) === t.K.pSee);
  t.d.x = t.d.px = -200; t.d.post.x = -200;
  t.w.send('me', { k: 'attack', id: t.d.id });
  t.go(3, () => t.n('struck') > 0);
  ok('it flies off when she hurts a champion', t.u.crC > 0 && t.w.hook(t.u).sight(t.u) === 0 && t.n('crowoff') === 1);
  t.w.send('me', { k: 'move', x: -900, y: Y }); t.go(t.K.pBack - .5);
  ok('and is not back too early', t.u.crC > 0);
  t.go(1);
  ok('then it is back', t.u.crC === 0 && t.n('crowback') === 1);
}
{
  const H = Crow.join([{ power: (u, t, d) => d + 1, landed: () => seen.push(1) }, { power: (u, t, d) => d * 2, landed: () => seen.push(2) }], { q: { q: () => 1, own: true, need: () => 'no' }, w: { w: () => 2 }, e: { e: () => 3 }, r: { r: () => 4 } }), seen = [];
  H.landed();
  ok('the same hook of two abilities: both run', H.power(0, 0, 3) === 8 && seen.join() === '1,2');
  ok('each key has its own', H.r({}) === 4 && H.own === 'q' && H.need(0, 'q') === 'no' && H.need(0, 'w') === '');
  ok('a hook nobody has is not there', !H.fire && !H.hid && !H.again);
}
{
  const t = mk(), { w, u, gun } = t;
  const spend = () => { w.send('me', { k: 'attack', id: t.d.id }); t.go(3, () => gun.left(u) < t.K.pMag); w.send('me', { k: 'stop' }); };
  t.go(.1); spend();
  const had = gun.left(u), wait = t.go(8, () => gun.loading(u) > 0);
  ok('she reloads by herself after a while', had < t.K.pMag && Math.abs(wait - t.K.pIdle) < .3, had, wait.toFixed(2));
  t.go(2); ok('and then the gun is full', gun.left(u) === t.K.pMag && t.n('crowload') === 1);
  t.go(6); ok('a full gun is left alone', t.n('crowload') === 1);
  gun.arm(u); u.crR = 15; u.crN = 2; t.go(6);
  ok('not while the special bullet is in', gun.left(u) === 2 && t.n('crowload') === 1);
}
/* everything together: R, E, E again, the special shot, a kill, and R and E are ready again. Q in between uses no shot */
{
  const t = mk(), { u, d, w, gun } = t;
  u.lvl = u.level = 18; u.pts = 18; for (const k of ['q', 'w', 'e', 'r']) u.rank[k] = k === 'r' ? 3 : 5;
  u.cd.q = u.cd.w = u.cd.e = u.cd.r = 0;
  t.go(.1);
  w.send('me', { k: 'r' }); t.go(.1);
  ok('combo: R loads the special bullet', gun.armed(u) && gun.left(u) === t.K.pMag && !(u.cd.r > 0));
  w.send('me', { k: 'q', x: d.x, y: d.y, id: d.id }); t.go(.6);
  ok('combo: Q hits and uses no shot', t.n('crowqhit') === 1 && gun.left(u) === t.K.pMag);
  w.send('me', { k: 'w', x: d.x, y: d.y }); t.go(.5);
  ok('combo: W stuns', d.stun > 0);
  d.max = 2000; d.hp = 330; d.regen = 0;
  w.send('me', { k: 'e', x: u.x - 300, y: Y }); t.go(.15);
  ok('combo: first roll', t.n('croweroll') === 1 && gun.left(u) === t.K.pMag);
  w.send('me', { k: 'e', x: u.x + 400, y: Y }); t.go(.35);
  ok('combo: second roll, straight to the last shot', t.n('croweroll') === 2 && gun.special(u), gun.left(u));
  const was = t.n('loose'); w.send('me', { k: 'attack', id: d.id });
  const first = t.go(3, () => t.n('loose') > was);
  ok('combo: the special shot comes soon after the clack, not at once', first > .1 && first < .9 && t.n('crowcock') === 1, first.toFixed(2));
  ok('combo: R and E are on cooldown until it hits', u.cd.r > 0 && u.cd.e > 0);
  t.go(1, () => d.dead);
  ok('combo: it kills', d.dead);
  t.go(.05);
  ok('combo: R and E are ready again', !(u.cd.r > 0) && !(u.cd.e > 0) && t.n('crowagain') === 1, u.cd.r, u.cd.e);
  ok('combo: she reloads', gun.loading(u) > 0 && !gun.armed(u));
  w.send('me', { k: 'e', x: u.x - 300, y: Y }); t.go(.05);
  ok('combo: and can roll right away, which fills the gun', gun.left(u) === t.K.pMag && t.n('croweroll') === 3);
}
