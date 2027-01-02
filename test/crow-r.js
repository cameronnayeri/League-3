/* Crow's R (public/crow/r.js): the special bullet, the warning before it, more damage at low health, and the reset on a kill */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (bot = 0) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [], gun = w.hook(u).gun;
  w.set('CHAMPS.crow.kit.rKind', 1); // the last bullet, she starts with two revolvers (crow-two.js)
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
  ok('all normal shots first, then the warning', t.n('loose') === t.K.pMag - 1 && t.gun.special(t.u), t.n('loose'));
  const c = t.last('crowcock').at;
  t.go(5, () => t.n('crowlast') > 0);
  ok('the last in the gun is the last bullet, not before the warning is over', t.n('loose') === t.K.pMag && t.last('crowlast').at - c >= t.K.pCock, (t.last('crowlast').at - c).toFixed(2));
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
{
  /* the normal shots with and without it, then back to normal */
  const some = r => { const t = mk(), n = t.K.pMag - 1; if (r) t.r(); t.hit(); t.go(20, () => t.n('loose') >= n); const l = t.ev.filter(e => e.k === 'loose'); return [t, (l[n - 1].at - l[0].at) / (n - 1)]; };
  const [a, slow] = some(0), [t, fast] = some(1), want = t.u.as + t.u.def.as * t.K.rAs / 100;
  ok('her attacks are faster while it is loaded', Math.abs(1 / slow - a.u.as) < .03 && Math.abs(1 / fast - want) < .05, (1 / slow).toFixed(2), (1 / fast).toFixed(2));
  t.go(5, () => t.n('crowlast') > 0);
  ok('and normal again once it is fired', Math.abs(t.w.rate(t.u) - t.u.as) < 1e-6);
  const q = mk(); q.u.as = 2.2; q.r(); q.hit(); q.go(10, () => q.n('crowlast') > 0);
  ok('the warning is as long even when she shoots very fast', q.last('crowlast').at - q.last('crowcock').at >= q.K.pCock - .01, (q.last('crowlast').at - q.last('crowcock').at).toFixed(2), q.w.rate(q.u).toFixed(2));
  const z = mk(); z.r(); z.go(z.K.rTime + .2);
  ok('lost unfired, it is over too', Math.abs(z.w.rate(z.u) - z.u.as) < 1e-6);
}
{
  /* R makes E ready. rolls: how many she did by then */
  const e = t => t.w.send('me', { k: 'e', x: 900, y: Y }), rolls = t => t.n('croweroll');
  const t = mk(); t.u.rank.e = 1; t.u.cd.e = 9; t.r();
  ok('pressing R makes E ready', !(t.u.cd.e > 0) && t.gun.armed(t.u));
  e(t); t.go(.1); e(t); t.go(1);
  ok('so both rolls are there', rolls(t) === 2 && t.gun.special(t.u), rolls(t));
  const m = mk(), x = m.u.x; m.u.rank.e = 1; e(m); m.go(.1); m.r();
  ok('in the middle of a roll it works at once, and the roll goes on', m.gun.armed(m.u) && !!m.u.dash && !(m.u.cd.e > 0));
  e(m); m.go(m.K.eTime);
  ok('E in that same roll is the second roll', rolls(m) === 2 && m.gun.special(m.u) && m.n('crowcock') === 1, rolls(m));
  m.go(.6);
  ok('both rolls went their whole way', Math.abs(m.u.x - x - m.K.eLen - m.K.eLen2) < 8, Math.round(m.u.x - x));
  ok('and E is ready after it', !(m.u.cd.e > 0));
  e(m); m.go(.1);
  ok('the next roll starts the cooldown again and keeps the bullet next', rolls(m) === 3 && m.u.cd.e > 5 && m.gun.special(m.u));
}
