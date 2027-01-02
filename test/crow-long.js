/* Crow's second passive (passiveKind 2 in public/crow.js): with the crow on her hat the next shot reaches further and heals her, and sends the crow off */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, ID = 'CHAMPS.crow.kit.passiveKind';
const mk = (kind, gap, as = 'eon') => {
  const w = M.World(MAPS.city); if (kind) w.set(ID, kind);
  const u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  const x = -500 + gap, d = w.hack.dummy(x, Y, as);
  d.max = d.hp = 9e4; d.post = { x, y: Y }; u.hp = 200; u.regen = 0;
  return { w, u, d, ev, K: u.def.kit, n: s => ev.filter(e => e.s === s || e.k === s).length, go(s, f) { for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events); if (f && f()) return i / 60; } return -1; } };
};
/* between her normal reach and the long one */
const edge = t => t.u.range + t.u.r + t.d.r + t.K.pLong - 20;
{
  ok('she starts with the long shot', mk(0, 300).K.passiveKind === 2);
  const t = mk(1, 300);
  ok('the first kind is the extra sight', t.K.passiveKind === 1 && t.w.hook(t.u).sight(t.u) === t.K.pSee && t.w.rangeTo(t.u, t.d) === t.u.range);
  t.w.send('me', { k: 'attack', id: t.d.id }); t.go(2);
  ok('and then no shot heals her', t.n('crowlong') === 0 && t.n('mend') === 0);
}
{
  const t = mk(2, edge(mk(2, 300)));
  ok('no extra sight with the long shot', t.w.hook(t.u).sight(t.u) === 0);
  ok('it reaches further', t.w.rangeTo(t.u, t.d) === t.u.range + t.K.pLong);
  t.w.send('me', { k: 'attack', id: t.d.id });
  t.go(3, () => t.n('crowlong') > 0);
  ok('she fires it from where she stands', t.n('crowlong') === 1 && Math.abs(t.u.x + 500) < 3, t.u.x.toFixed(0));
  t.go(1, () => t.n('struck') > 0);
  const m = t.ev.find(e => e.k === 'mend');
  ok('it heals her a tiny bit', m && m.u === t.u && Math.abs(m.n - t.K.pHeal) < 1.5, m && m.n);
  ok('the crow is off, and her reach is normal again', t.u.crC > 0 && t.n('crowoff') === 1 && t.w.rangeTo(t.u, t.d) === t.u.range);
  t.go(4, () => t.n('struck') > 2);
  ok('only the one shot', t.n('crowlong') === 1 && t.n('crowmend') === 1 && t.u.x > -499, t.n('struck'));
  t.w.send('me', { k: 'move', x: -900, y: Y }); t.go(t.K.pLongBack - 1.5);
  ok('the crow stays away for 10 seconds', t.K.pLongBack === 10 && t.u.crC > 0);
  t.go(2);
  ok('ready again with the crow', t.u.crC === 0 && t.n('crowback') === 1 && t.w.rangeTo(t.u, t.d) > t.u.range);
}
{
  const t = mk(2, 400), H = t.w.hook(t.u);
  t.w.send('me', { k: 'attack', id: t.d.id });
  t.go(2, () => !!t.u.wind);
  H.hurt(t.u, 10, t.d);
  t.go(1, () => t.n('struck') > 0);
  ok('hit while she aims: that shot still counts', t.n('crowlong') === 1 && t.n('crowmend') === 1);
  const s = mk(2, 400); s.w.hook(s.u).hurt(s.u, 10, s.d);
  s.w.send('me', { k: 'attack', id: s.d.id }); s.go(2, () => s.n('struck') > 0);
  ok('hit before: the crow is gone and so is the long shot', s.u.crC > 0 && s.n('struck') === 1 && s.n('crowlong') === 0 && s.n('mend') === 0);
  const b = t.w.units.find(q => q.kind === 'building' && q.team !== t.u.team); t.u.crC = 0;
  ok('not at buildings', H.more(t.u) === t.K.pLong && t.w.rangeTo(t.u, b) === t.u.range);
}
