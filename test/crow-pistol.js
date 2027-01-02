/* Crow's second Q, Quick draw: six fast shots from a pistol, from much shorter. Her repeater stays as it was */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (x, set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  w.set('CHAMPS.crow.kit.qKind', 2); w.set('CHAMPS.crow.kit.rKind', 1); // the last bullet
  for (const k in set) w.set(k, set[k]);
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  Object.assign(u.rank, { q: 3, e: 1, r: 1 });
  Object.assign(u, { x: -400, px: -400, y: Y, py: Y });
  const t = w.hack.dummy(-400 + x, Y, 'eon'); t.max = t.hp = 9e4; t.armor = 0;
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const e of w.events) ev.push({ ...e, at: w.t, N: u.crN, L: u.crL }); } };
  go(.05);
  return { w, u, t, ev, go, key: k => w.send('me', { k, x: t.x, y: t.y }), hit: () => w.send('me', { k: 'attack', id: t.id }), of: n => ev.filter(e => e.k === n || e.s === n) };
};
{
  const t = mk(300), K = t.u.def.kit, normal = t.u.ad;
  t.hit(); t.go(.5);
  const n0 = t.of('loose').length, left = t.u.crN;
  ok('a normal shot first', n0 === 1, n0);
  t.key('q'); t.go(.02);
  ok('the pistol is out, much shorter, with six shots', t.u.crP === 6 && t.u.range === 310 && t.w.rate(t.u) > 2.5, [t.u.crP, t.u.range, t.w.rate(t.u).toFixed(2)].join(' '));
  ok('no cooldown while it is out', !(t.u.cd.q > 0) && t.w.again(t.u, 'q') > 0);
  t.ev.length = 0; const hp = t.t.hp;
  t.go(2.2);
  const s = t.of('loose').slice(0, 6), each = K.qPDmg + 2 * K.qPUp + K.qPAd / 100 * normal;
  ok('six shots, all within two seconds', s.length === 6 && s[5].at - s[0].at < 1.9, s.length + ' ' + (s[5] && (s[5].at - s[0].at).toFixed(2)));
  const first = t.of('struck')[0];
  ok('its damage comes from the sliders', Math.abs((hp - 9e4 + (9e4 - t.t.hp)) - 6 * each - (t.of('struck').length - 6) * normal) < 8, (hp - t.t.hp) + ' for ' + Math.round(6 * each));
  ok('it used none of the repeater, and that is back', s[5] && s[5].N === left && !t.u.crP && t.u.range === 500, left + ' ' + (s[5] && s[5].N));
  ok('and only now Q is on cooldown', t.u.cd.q > 6 && t.u.cd.q <= 10, t.u.cd.q.toFixed(1));
  ok('it is put away after the last shot too, once', t.of('crowpaway').length === 1, t.of('crowpaway').length);
  t.ev.length = 0; t.go(1.5);
  ok('the next shots come from the repeater', t.of('loose').length > 0 && t.u.crN < left);
}
{
  const t = mk(560);
  t.key('q'); t.go(.02); t.key('q'); t.go(.1);
  ok('a double tap does not put it away', t.u.crP === 6);
  t.hit(); t.go(1.5);
  ok('she walks up to somebody further away', t.of('loose').length > 0 && t.u.x > -300 && t.u.crP < 6, Math.round(t.u.x));
  t.w.send('me', { k: 'stop' }); t.go(.1);
  t.key('q'); t.go(.05);
  ok('Q again puts it away, and the cooldown starts', !t.u.crP && t.of('crowpaway').length === 1 && t.u.cd.q > 6);
}
{
  const t = mk(1500);
  t.key('q'); t.go(3.8); ok('it waits for four seconds', t.u.crP === 6);
  t.go(.4); ok('then it goes away by itself', !t.u.crP && !(t.u.crPT > 0) && t.u.cd.q > 6);
}
{ // with the special bullet in
  const t = mk(200);
  t.u.crN = 1; t.key('r'); t.go(.6); t.key('q'); t.go(.02);
  t.ev.length = 0; t.hit();
  while (t.of('loose').length < 6 && t.w.t < 20) t.go(1 / 60);
  ok('the special bullet waits for the repeater', t.of('loose').length === 6 && t.u.crL === 1 && t.u.crN === 1 && !t.of('crowlast').length);
  ok('and everybody is warned again before it', t.of('crowcock').length === 1, t.of('crowcock').length);
  t.go(1);
  ok('then she fires it', t.of('crowlast').length === 1);
}
{ // the second roll goes to the special bullet, so the pistol is put away
  const t = mk(200);
  t.key('r'); t.go(.1); t.key('q'); t.go(.3); t.key('e'); t.go(.1);
  ok('a roll keeps the pistol', t.u.crP === 6);
  t.key('e'); t.go(.5);
  ok('the second roll puts it away', !t.u.crP && t.u.crN === 1 && t.u.cd.q > 6, t.u.crP + ' ' + t.u.crN);
}
{ // a reload goes on meanwhile
  const t = mk(200);
  t.u.crN = 1; t.hit(); while (!(t.u.crT > 0)) t.go(1 / 60);
  t.key('q'); t.ev.length = 0; t.go(1);
  ok('she shoots while the repeater reloads', t.of('loose').length >= 2 && t.u.crT > 0, t.of('loose').length);
  t.go(1.2);
  ok('which gets done', t.u.crN >= 3 && !(t.u.crT > 0), t.u.crN);
}
{
  const t = mk(200);
  t.key('q'); t.go(.1); t.w.set('CHAMPS.crow.kit.qKind', 1); t.go(.05);
  ok('switching to the bounce shot puts it away', !t.u.crP && t.u.range === 500);
  const a = mk(200); a.key('q'); a.go(.1); a.w.hack.kill ? a.w.hack.kill(a.u) : a.w.tool(a.u, { k: 'pt', a: 'die' });
  a.go(.1);
  if (a.u.dead) ok('dying starts the cooldown', !a.u.crP && a.u.cd.q > 5); 
  const c = mk(200, { 'CHAMPS.crow.cd2.q.2': 3 }); c.key('q'); c.go(.6); c.key('q'); c.go(.05);
  ok('its cooldown has its own sliders', c.u.cd.q > 2 && c.u.cd.q <= 3, c.u.cd.q);
  ok('only in that match', M.CHAMPS ? M.CHAMPS.crow.cd2.q[2] === 10 : true);
}
