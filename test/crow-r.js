/* Crow's R (public/crow/r.js): the special bullet, the warning before it, more damage at low health, and the reset on a kill */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (bot = 0) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow'), ev = [], gun = w.hook(u).gun;
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  w.tool(u, { k: 'pt', a: 'level', n: 6 });
  for (const k of 'eqwr') w.send('me', { k: 'rank', a: k });
  u.rank.r = 1;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  const d = bot ? w.join('foe', 1, 'eon') : w.hack.dummy(-200, Y, 'eon');
  Object.assign(d, { x: -200, px: -200, y: Y, py: Y });
  if (!bot) { d.max = d.hp = 9e4; d.post = { x: -200, y: Y }; }
  const t = { w, u, d, ev, gun, K: u.def.kit, n: s => ev.filter(e => e.s === s || e.k === s).length, at: [],
    go(s, f) { for (let i = 0; i < s * 60; i++) { w.tick(); for (const e of w.events) ev.push(Object.assign(e, { at: w.t })); if (f && f()) return i / 60; } return -1; },
    last: s => ev.filter(e => e.s === s || e.k === s).pop() };
  t.hit = () => w.send('me', { k: 'attack', id: d.id });
  t.r = () => { w.send('me', { k: 'r', x: 0, y: Y }); t.go(.05); };
  t.sum = a => ev.filter(e => e.k === 'num' && e.t === d && e.at >= a).reduce((n, e) => n + e.n, 0);
  t.go(.1);
  return t;
};
{
  const t = mk();
  t.r();
  ok('R loads it, without a cooldown yet', t.gun.armed(t.u) && !(t.u.cd.r > 0) && t.n('crowload6') === 1);
  t.r();
  ok('R again does nothing', t.n('crowload6') === 1);
  t.hit();
  t.go(20, () => t.n('crowcock') > 0);
  ok('five normal shots, then the warning', t.n('loose') === 5 && t.gun.special(t.u), t.n('loose'));
  const c = t.last('crowcock').at;
  t.go(5, () => t.n('crowlast') > 0);
  ok('the sixth is the last bullet, not before the warning is over', t.n('loose') === 6 && t.last('crowlast').at - c >= t.K.pCock, (t.last('crowlast').at - c).toFixed(2));
  ok('now the cooldown runs and she reloads', t.u.cd.r > 50 && t.gun.loading(t.u) > 0 && !t.gun.armed(t.u));
  t.go(1);
  ok('no kill, no reset', t.n('crowlasthit') === 1 && t.n('crowagain') === 0 && t.u.cd.r > 50);
}
{
  /* the same shot at full, half and low health */
  const got = [1, .5, .1].map(k => {
    const t = mk(); t.u.crN = 1; t.r(); t.d.hp = t.d.max * k; t.hit();
    ok('R with one shot left warns at once', t.n('crowcock') === 1);
    t.go(3, () => t.n('crowlasthit') > 0);
    return t.sum(0);
  });
  ok('it hurts more the lower their health is', got[1] > got[0] * 1.3 && got[2] > got[1] * 1.2, got.map(Math.round).join(' '));
}
{
  const t = mk(); t.r(); t.u.cd.e = 5; t.w.events.length = 0; t.gun.skip(t.u); t.ev.push(...t.w.events); t.w.events.length = 0; t.hit();
  ok('the skip of E gives one warning, not two', t.n('crowcock') === 1);
  const s = t.go(3, () => t.n('crowlast') > 0);
  ok('and the same wait', s >= t.K.pCock - .05 && t.n('loose') === 1 && t.n('crowcock') === 1, s.toFixed(2));
}
{
  const t = mk(1); t.r(); t.gun.skip(t.u); t.u.cd.e = 5; t.d.hp = t.d.max * .3; t.hit();
  t.go(3, () => t.d.dead);
  ok('a champion at 30% dies to it, and R and E are ready', t.d.dead && t.n('crowagain') === 1 && !(t.u.cd.r > 0) && !(t.u.cd.e > 0), t.u.cd.r);
  t.r();
  ok('so she can load the next one while she reloads', t.gun.armed(t.u) && t.gun.loading(t.u) > 0);
}
{
  const t = mk(); t.r(); t.go(t.K.rTime + .2);
  ok('not fired in time it is gone, and the cooldown runs', !t.gun.armed(t.u) && t.n('crowlost') === 1 && t.u.cd.r > 50);
  const q = mk(1); q.r(); q.u.hp = 1;
  q.w.send('foe', { k: 'attack', id: q.u.id }); q.go(6, () => q.u.dead); q.go(.05);
  ok('dying with it loses it too', q.u.dead && !q.gun.armed(q.u) && q.u.cd.r > 50);
}
