/* Jerry's Q in his second kit: slow oil that catches fire and shoots off fast toward the cursor */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, X = -500;
const mk = (at, set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'smokey'), seen = [], ev = [];
  w.set('CHAMPS.smokey.kit.vKind', 2);
  for (const k in set) w.set('CHAMPS.smokey.kit.' + k, set[k]);
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  u.rank.q = 3; w.tick();
  Object.assign(u, { x: X, px: X, y: Y, py: Y });
  const d = at.map(([x, y]) => { const t = w.hack.dummy(X + x, Y + y, 'eon'); t.post = { x: X + x, y: Y + y }; t.max = t.hp = 9e4; t.armor = t.mr = 0; return t; });
  const go = (s, f) => { for (let i = 0; i < s * 60; i++) { w.tick(); for (const e of w.events) if (e.k === 'show') ev.push({ ...e, at: w.t }); for (const q of w.shots) seen.push({ k: q.k, x: q.x - X, y: q.y - Y, v: q.v, at: w.t }); if (f && f()) return i / 60; } return -1; };
  return { w, u, d, K: u.def.kit, go, ev, seen, send: (k, x, y) => w.send('me', { k, x: X + x, y: Y + y }), e: s => ev.filter(e => e.s === s), lost: () => d.map(t => Math.round(9e4 - t.hp)) };
};
{
  const t = mk([[950, 0]]); t.send('q', 950, 0); t.go(1.6);
  const lit = t.e('jerryqlit')[0], boom = t.e('jerryqboom')[0], threw = t.e('jerryqthrow')[0];
  ok('it lights partway, then explodes, once each', t.e('jerryqlit').length === 1 && t.e('jerryqboom').length === 1);
  ok('it lights where the slider says', Math.abs(lit.x - X - 450) < 12, Math.round(lit.x - X));
  ok('slow first, then fast', lit.at - threw.at > .6 && boom.at - lit.at < .3, (lit.at - threw.at).toFixed(2), (boom.at - lit.at).toFixed(2));
  ok('the explosion hurts', t.lost()[0] > 100, t.lost()[0]);
  ok('the cursor is let go again, and Q is on cooldown', !t.u.swing && t.u.cd.q > 3);
}
{
  const t = mk([[300, 0], [450, 0]]); t.send('q', 900, 0); t.go(1.5);
  ok('the oil stops on the first enemy and never lights', t.e('jerryqhit').length === 1 && !t.e('jerryqlit').length);
  ok('a smaller hit, only on that one', t.lost()[0] > 30 && t.lost()[0] < 150 && !t.lost()[1], t.lost().join());
}
{
  const t = mk([[300, 0]]); t.send('q', 900, 0); t.go(1.5, () => t.e('jerryqhit').length);
  ok('and it slows', t.d[0].slow > 1 && Math.abs(t.d[0].slowBy - .35) < .01, t.d[0].slow, t.d[0].slowBy);
}
for (const turn of [1, 0]) {
  const t = mk([[450, 400]], { qMode: turn ? 2 : 1 }); t.send('q', 900, 0); t.go(.4);
  t.w.send('me', { k: 'move', x: X - 300, y: Y }); t.go(.1); t.send('aim', 450, 400); t.go(.7);
  ok(turn ? 'it turns to where the cursor went, while he walks' : 'with the switch off it flies straight on', turn ? t.lost()[0] > 100 : !t.lost()[0] && t.e('jerryqboom')[0].x - X > 980, t.lost()[0], Math.round(t.e('jerryqboom')[0].x - X));
  if (turn) ok('he walked meanwhile', t.u.x < X - 50, Math.round(t.u.x - X));
}
{
  const t = mk([]), { oil } = t.w.hook(t.u);
  oil.pour(t.u, 'slick', X + 250, Y, 80, 6, 20, { fuse: .05, burns: 3 }); t.go(.2);
  t.send('q', 900, 0); t.go(1.2);
  ok('fire on the way lights it early', t.e('jerryqlit')[0].x - X < 200, Math.round(t.e('jerryqlit')[0].x - X));
}
{
  const t = mk([]), { oil } = t.w.hook(t.u);
  oil.pour(t.u, 'slick', X + 700, Y, 40, 6, 20); t.send('q', 950, 0); t.go(1.3);
  ok('it lights oil it flies over', !t.w.zones.some(z => z.k === 'slick' && !z.done));
}
{
  const t = mk([[450, 500]]); t.u.bot = true; t.u.wait = 1e9; t.send('q', 900, 0); t.go(1.4);
  ok('a bot sends it at the closest enemy', t.lost()[0] > 100, t.lost()[0]);
}
/* the way that waits for a second press */
const oil = t => t.w.shots.find(s => s.k === 'jerryqoil' && !s.done), at = o => Math.round(o.x - X);
{
  const t = mk([[600, 500]], { qMode: 3 }); t.send('q', 600, 0); t.go(2.5);
  const o = oil(t);
  ok('waits: the oil stops where he aimed and stays', o && Math.abs(at(o) - 600) < 3 && !o.v && !t.e('jerryqlit').length, o && at(o));
  ok('Q can be pressed again, the cooldown has run since the throw', t.w.again(t.u, 'q') > 2 && t.u.cd.q > 2 && t.u.cd.q < 5, t.w.again(t.u, 'q').toFixed(1), t.u.cd.q.toFixed(1));
  const cd = t.u.cd.q; t.send('q', 600, 500); t.go(.05);
  ok('again: it lights at once, toward the cursor', t.e('jerryqlit').length === 1 && t.e('jerryqlit')[0].dy > .99 && !oil(t));
  ok('the cooldown does not start anew', t.u.cd.q < cd && !(t.w.again(t.u, 'q') > 0), t.u.cd.q.toFixed(1)); t.go(.6);
  ok('and it hurts whoever is there', t.lost()[0] > 100, t.lost()[0]);
}
{
  const t = mk([], { qMode: 3 }); t.send('q', 2000, 0); t.go(.6); const x = at(oil(t)); t.send('q', -400, 0); t.go(.05);
  ok('pressed again while it still moves: it lights where it is, also backward', t.e('jerryqlit').length === 1 && Math.abs(at(t.e('jerryqlit')[0]) - x) < 25 && t.e('jerryqlit')[0].dx < -.9, x);
  const r = mk([], { qMode: 3 }); r.send('q', 2000, 0); r.go(1.8);
  ok('never further than its range, and the time left is right', Math.abs(at(oil(r)) - 750) < 3 && r.w.again(r.u, 'q') < 5.1, at(oil(r)), r.w.again(r.u, 'q').toFixed(1));
  r.go(5); ok('left alone it lights by itself', r.e('jerryqlit').length === 1 && !(r.w.again(r.u, 'q') > 0), (r.e('jerryqlit')[0].at - r.e('jerryqthrow')[0].at).toFixed(1));
}
{
  const t = mk([[700, 0]], { qMode: 3 }); t.send('q', 400, 0); t.go(1.2); t.d[0].x = t.d[0].post.x = X + 400; t.go(.1);
  ok('whoever walks into it is slowed, and it is gone', t.e('jerryqhit').length === 1 && t.d[0].slow > 1 && !oil(t) && !t.e('jerryqlit').length); t.go(.1);
  ok('then nothing is left to press', !(t.w.again(t.u, 'q') > 0) && !t.u.swing);
}
{
  const far = [350, 1050].map(d => { const t = mk([[d, 0]], { qMode: 3 }); t.send('q', 60, 0); t.go(1); t.send('q', 900, 0); t.go(1); return t.lost()[0]; });
  ok('a longer way hurts more', far[1] > far[0] * 1.15 && far[1] < far[0] * 1.45, far.join());
  const t = mk([], { qMode: 3 }), { oil: o } = t.w.hook(t.u); t.send('q', 400, 0); t.go(1.2); o.pour(t.u, 'slick', X + 440, Y, 60, 6, 20, { fuse: .1, burns: 2 }); t.go(.5);
  ok('fire beside it lights it', t.e('jerryqlit').length === 1);
  const b = mk([[300, 0]], { qMode: 3 }); b.send('q', 300, 160); b.go(1); b.w.send('me', { k: 'attack', id: b.d[0].id }); b.go(1);
  ok('so does his basic attack on somebody right beside it', b.e('jerryqlit').length === 1 || !!oil(b) && Math.hypot(oil(b).x - b.d[0].x, oil(b).y - b.d[0].y) > oil(b).w + b.d[0].r + 40, b.e('jerryqlit').length);
  const T = require('../public/tips.js'), c = [1, 2, 3].map(m => { t.w.set('CHAMPS.smokey.kit.qMode', m); return T.get(t.u, 'q', () => 1); });
  ok('each way has its own words, rows and range', new Set(c.map(q => q.text)).size === 3 && c[2].reach === 750 && c[1].reach === 1000 && c[2].rows.some(q => /Waits/.test(q.n)) && !c[1].rows.some(q => /Waits/.test(q.n)), c.map(q => q.reach).join());
}
