/* Jerry's R in his second kit: the twister. Oil slows, fire burns, when it lights, and that the way out is to the side */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, X = -900;
const mk = (x = 9000, y = 0) => {
  const w = M.World(MAPS.city); w.set('CHAMPS.smokey.kit.vKind', 2);
  const u = w.join('me', 0, 'smokey'), d = w.join('foe', 1, 'eon'), ev = [];
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  Object.assign(u.rank, { q: 5, w: 5, e: 5, r: 3 });
  Object.assign(u, { x: X, px: X, y: Y, py: Y });
  const at = (a, b) => Object.assign(d, { x: X + a, px: X + a, y: Y + b, py: Y + b });
  at(x, y); d.max = d.hp = 9e4; d.regen = 0; d.armor = 0; d.mr = 0;
  const shot = k => w.shots.find(s => s.k === k && !s.done);
  const t = { w, u, d, ev, K: u.def.kit, at, oil: () => shot('jerryroil'), fire: () => shot('jerryrfire'), tools: w.hook(u).oil, r() { w.send('me', { k: 'r', x: X + 900, y: Y }); },
    /* f runs before every step and stops it when it says true */
    go(s, f) { for (let i = 0; i < s * 60; i++) { if (f && f(i / 60)) return i / 60; const hp = d.hp; w.tick(); if (d.hp < hp - .5) ev.push({ t: w.t, n: hp - d.hp, fire: !!t.fire() }); d.hp = Math.max(d.hp, 5e4); } return -1; } };
  return t;
};
const near = (a, b, by) => Math.abs(a - b) <= by;
{
  const t = mk(); t.r();
  const cast = t.go(1, t.oil), s = t.oil(), x0 = s.x;
  ok('it leaves after the wind up', near(cast, t.K.rWind, .06), cast.toFixed(2));
  const oil = t.go(6, t.fire), lit = t.fire(), x1 = lit.x; ok('it lights itself halfway', near(x1 - x0, t.K.rFar / 2, 12) && near(oil, t.K.rFar / 2 / t.K.rFast, .06), Math.round(x1 - x0), oil.toFixed(2)); ok('the oil one is gone then', !t.oil());
  let last = 0; t.go(6, () => { const f = t.fire(); if (!f) return true; last = f.x; }); ok('and goes on to the end of its range', near(last - x0, t.K.rFar, 12), Math.round(last - x0));
}
{
  const t = mk(300); t.r(); t.go(1, t.oil); t.go(1.2);
  ok('oil slows whoever it touches', near(t.d.slow > 0 ? t.d.slowBy : 0, t.K.rDrag / 100, .001)); ok('and does not hurt', t.d.hp === t.d.max);
  t.go(2); ok('it goes through them, and the slow ends with it', t.d.slow === 0 && !!t.fire());
}
{
  /* inside the whole time, like somebody walking along with it */
  const t = mk(300); t.r(); t.go(1, t.oil); t.go(6, () => { const s = t.oil() || t.fire(); if (s) t.at(s.x - X, 20); return !s; });
  const want = t.u.ad * .25 + 115, gaps = t.ev.slice(1).map((e, i) => e.t - t.ev[i].t);
  ok('five burns for somebody who stays in the lit half', t.ev.length === 5, t.ev.length); ok('each half a second', gaps.every(g => near(g, .5, .03)), gaps.map(g => g.toFixed(2)).join(' '));
  ok('each for the damage on the card', t.ev.every(e => near(e.n, want, want * .25)), t.ev.map(e => Math.round(e.n)).join(' '), 'card', Math.round(want)); ok('fire does not slow', !(t.d.slow > 0));
}
/* somebody in its way who starts walking once it slows them */
for (const [name, gx, gy] of [['straight away', 1, 0], ['to the side', 0, 1]]) {
  const t = mk(420); let hit = false, inside = null, sum = 0;
  t.r(); t.go(8, () => { const s = t.oil() || t.fire(); if (!s) return hit; const into = Math.hypot(s.x - t.d.x, s.y - t.d.y) < s.w + t.d.r; if (t.d.slow > 0) hit = true;
    if (t.fire() && inside === null) inside = into;
    if (hit) t.w.send('foe', { k: 'move', x: t.d.x + gx * 300, y: t.d.y + gy * 300 }); });
  sum = t.ev.length;
  ok(`walking ${name}: ${gx ? 'still inside when it lights' : 'out before it lights'}`, inside === !!gx && (gx ? sum >= 4 : !sum), sum, 'burns');
}
{
  const t = mk(); t.r(); t.go(1, t.oil); t.go(.5); const s = t.oil(), x = s.x;
  t.tools.pour(t.u, 'slick', x + 330, Y, 60, 6, 20, { fuse: .01, burns: 3 }); t.go(3, t.fire); const f = t.fire();
  ok('fire on the ground lights it early', f && f.x - x < 330, f && Math.round(f.x - x)); ok('it then burns for all the way that is left', f && near(f.len + (f.x - s.ox - 40), t.K.rFar, 12), f && Math.round(f.len));
}
for (const inside of [true, false]) {
  const t = mk(300, inside ? 0 : 320); t.r(); t.go(1, t.oil); t.go(.3); const s = t.oil();
  t.w.hook(t.u).landed(t.u, t.d); t.w.tick(); ok(`a basic attack on somebody ${inside ? 'inside lights it' : 'beside it does not'}`, !!t.fire() === inside && !!s);
}
{
  const t = mk(); t.r(); t.go(1, t.oil); t.go(3, t.fire); const f = t.fire();
  t.tools.pour(t.u, 'slick', f.x + 300, Y, 60, 9, 20); const has = k => t.w.zones.some(z => z.k === k && !z.done); t.go(.1); ok('oil ahead of the fire waits', has('slick')); t.go(1); ok('and lights when it passes', has('flame') && !has('slick'));
}
{
  const t = mk(300); t.tools.pour(t.u, 'slick', X + 300, Y, 200, 9, 20, { fuse: .01, burns: 9 }); t.r();
  t.go(4, () => { const s = t.fire(); if (s) t.at(s.x - X, 0); return s && s.gone > 300; });
  const big = t.ev.filter(e => e.n > 100).length; ok('other fire under it takes none of its burns', big >= 2, t.ev.map(e => Math.round(e.n)).join(' '));
}
{
  const t = mk(); t.w.set('CHAMPS.smokey.kit.vKind', 1); t.w.send('me', { k: 'r', x: 0, y: Y }); t.go(.5); ok('the first kit keeps its spin', t.w.zones.some(z => z.k === 'spill') && !t.oil());
}
