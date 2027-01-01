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
  const t = mk([[450, 400]], { qTurn: turn }); t.send('q', 900, 0); t.go(.4);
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
