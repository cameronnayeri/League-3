/* Crow's Q: one shot that bounces from enemy to enemy */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (...at) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [];
  w.set('CHAMPS.crow.kit.qKind', 1); // she starts with the pistol
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  u.rank.q = 3;
  Object.assign(u, { x: -400, px: -400, y: Y, py: Y });
  const d = at.map(([x, y]) => { const t = w.hack.dummy(x, Y + y, 'eon'); t.max = t.hp = 9e4; t.armor = 0; return t; });
  const go = s => { for (let i = 0; i < s * 60; i++) { w.tick(); for (const e of w.events) ev.push({ ...e, at: w.t }); } };
  return { w, u, d, ev, go, q(t = d[0]) { w.send('me', { k: 'q', x: t.x, y: t.y }); }, hits: () => ev.filter(e => e.s === 'crowqhit'), lost: () => d.map(t => Math.round(9e4 - t.hp)) };
};
{
  const t = mk([0, 0], [200, 60], [380, 0], [560, 60], [740, 0]);
  t.go(.05);
  const left = t.u.crN;
  t.q(); t.go(1.5);
  const h = t.hits(), l = t.lost();
  ok('it hits the target and three more, in order', h.length === 4 && h.every((e, i) => e.t === t.d[i] && e.n === i), h.length);
  ok('each once and for the same damage, the fifth not at all', l[0] > 90 && l.slice(0, 4).every(n => Math.abs(n - l[0]) <= 1) && l[4] === 0, l.join(' '));
  ok('all of it is quick', h[3].at - h[0].at < .5, (h[3].at - h[0].at).toFixed(2));
  ok('it uses none of her shots', t.u.crN === left);
  ok('and Q is on cooldown', t.u.cd.q > 3);
}
{
  const t = mk([0, 0], [700, 0]);
  t.q(); t.go(1);
  ok('it does not bounce to somebody too far away', t.hits().length === 1 && !t.lost()[1]);
}
{
  const t = mk([0, 0], [200, 0], [400, 0]);
  t.d[0].hp = t.d[1].hp = 5;
  t.q(); t.go(1);
  const h = t.hits();
  ok('dead ones on the way make the next hit harder', h.length === 3 && h[2].hard === 2, h.map(e => e.hard).join(' '));
  const a = mk([0, 0]); a.q(); a.go(1);
  ok('by 35% each', Math.abs(t.lost()[2] / a.lost()[0] - 1.7) < .02, (t.lost()[2] / a.lost()[0]).toFixed(2));
}
{
  const t = mk([0, 0], [200, 0]);
  t.q(); t.go(.1);
  t.d[0].inv = 1;
  t.go(.3);
  ok('the target cannot be hit any more while she aims: nothing is fired, Q is ready', !t.ev.some(e => e.s === 'crowq') && !(t.u.cd.q > 0));
}
{
  const t = mk([0, 0], [200, 0]);
  t.q();
  while (!t.ev.some(e => e.s === 'crowq')) t.go(1 / 60);
  t.d[0].inv = .5;
  t.go(1);
  ok('it bounces on from somebody who cannot be hit', t.lost()[0] === 0 && t.lost()[1] > 90, t.lost().join(' '));
}
{
  const t = mk([600, 0]);
  t.q(); t.go(.5);
  ok('out of range it says so and stays ready', t.ev.some(e => e.k === 'no' && e.s === 'Out of range') && !(t.u.cd.q > 0) && !t.lost()[0]);
  t.w.send('me', { k: 'q', x: -400, y: Y + 200 }); t.go(.2);
  ok('with nobody there too', t.ev.some(e => e.k === 'no' && e.s === 'Point at an enemy'));
}
{
  const t = mk([0, 0]), b = t.w.addBot(1, 'crow', { mode: 'fight', skill: 'hard', level: 11, x: 0, y: Y });
  t.w.units.splice(t.w.units.indexOf(t.d[0]), 1);
  /* they can be hurt like anybody, or she would rightly stay away, but never run out of health */
  t.u.max = 9e4;
  for (let i = 0; i < 250; i++) { t.u.hp = 900; t.go(.1); }
  ok('a bot uses it', t.ev.some(e => e.s === 'crowqhit' && e.u === b));
}
