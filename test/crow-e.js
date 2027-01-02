/* Crow's E: the roll fills her gun, and while the special bullet is in, E during the roll rolls again and goes straight to it */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, parts = globalThis.CrowParts;
const mk = () => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), ev = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 18; i++) for (const k of 'qwer') w.send('me', { k: 'lvl', s: k });
  u.rank.e = Math.max(1, u.rank.e);
  const t = { w, u, ev, K: u.def.kit, gun: w.hook(u).gun, e: (x, y = Y) => w.send('me', { k: 'e', x, y }), n: s => ev.filter(e => e === s).length,
    go(s) { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const e of w.events) ev.push(e.s || e.k); } } };
  t.go(.1);
  return t;
};
const near = (a, b, d = 3) => Math.abs(a - b) < d;
{
  const t = mk(), x = t.u.x;
  t.u.crN = 2;
  t.e(x + 1000);
  t.go(.02);
  ok('one roll fills her gun', t.gun.left(t.u) === t.K.pMag && t.u.cd.e > 10, t.gun.left(t.u));
  t.go(.1); t.e(x + 1000); t.go(.8);
  ok('it goes one length toward the cursor', near(t.u.x - x, t.K.eLen), t.u.x - x);
  ok('no second roll without the special bullet', t.n('croweroll') === 1);
}
{
  const t = mk(), x = t.u.x, y = t.u.y;
  t.gun.arm(t.u);
  t.e(x + 1000); t.go(.15);
  ok('the second press is offered', t.w.again(t.u, 'e') > 0 && t.gun.left(t.u) === t.K.pMag);
  const y2 = t.u.y - 1000;
  t.e(t.u.x + (t.K.eLen - (t.u.x - x)), y2); t.w.send('me', { k: 'move', x: x, y }); t.go(.1);
  ok('the first roll is finished first', t.n('croweroll') === 1 && t.gun.left(t.u) === t.K.pMag);
  const cd = t.u.cd.e;
  t.go(.3);
  ok('the second goes straight to the last shot', t.n('croweroll') === 2 && t.gun.special(t.u) && t.n('crowcock') === 1);
  ok('and starts no new cooldown', t.u.cd.e < cd);
  t.go(.1);
  ok('no third roll', !(t.w.again(t.u, 'e') > 0));
  parts.e.reset(t.u);
  t.go(.4); t.e(x, y); t.go(.1);
  ok('after a kill she can roll again, and a bullet that is next stays next', t.n('croweroll') === 3 && t.gun.special(t.u));
  t.go(.1); t.e(x, y); t.go(.6);
  ok('with nothing to skip there is no second roll', t.n('croweroll') === 3);
}
{
  const t = mk(), x = t.u.x;
  t.gun.arm(t.u);
  t.e(x + 1000); t.go(.15); t.e(x + 1000); t.go(.03); t.w.send('me', { k: 'f', x: x - 500, y: Y }); t.w.send('me', { k: 'w', x, y: Y }); t.go(.7);
  ok('a key pressed after it does not eat the second roll', t.n('croweroll') === 2, t.n('croweroll'));
}
{
  const t = mk(), x = t.u.x;
  t.gun.arm(t.u);
  t.e(x + 1000); t.go(t.K.eTime + .15); t.e(x + 1000); t.go(.6);
  ok('a moment after the roll is still in time', t.n('croweroll') === 2 && near(t.u.x - x, t.K.eLen + t.K.eLen2, 6), t.u.x - x);
  const s = mk(); s.gun.arm(s.u); s.e(0); s.go(1); s.e(0); s.go(.5);
  ok('later is too late', s.n('croweroll') === 1);
}
{
  const t = mk(); t.gun.start(t.u); t.go(1); t.e(0); t.go(.5);
  ok('a roll in the middle of a reload ends it, and she can shoot', t.gun.left(t.u) === t.K.pMag && !t.gun.loading(t.u) && t.u.atk < .6, t.u.atk);
}
{
  const t = mk(); t.gun.arm(t.u); t.e(0); t.go(.1); t.e(0); t.u.stun = 1; t.go(.5);
  ok('a stun takes the second roll away', t.n('croweroll') === 1);
}
{
  /* her next attack is ready at once, and she goes on with her order by herself */
  const t = mk(), foe = t.w.join('foe', 1, 'clobber'); Object.assign(foe, { x: t.u.x + 300, px: t.u.x + 300, y: Y, py: Y, hp: 1e5, max: 1e5 });
  const shot = () => { const n = t.n('loose'); let s = 0; while (t.n('loose') === n && s < 3) { t.w.tick(); for (const e of t.w.events) t.ev.push(e.s || e.k); s += 1 / 60; } return s; };
  const roll = y => { t.w.send('me', { k: 'e', x: t.u.x, y }); };
  const hit = () => t.w.send('me', { k: 'attack', id: foe.id });
  hit(); shot(); t.go(.05); const wait = t.u.atk;
  roll(Y + 500); t.go(.03);
  ok('the roll readies her next basic attack', wait > .5 && t.u.atk === 0, [wait, t.u.atk]);
  hit(); const s = shot(), low = t.K.eTime + t.K.eRest;
  ok('which comes right after the roll', s > low - .05 && s < low + 1.2 * t.u.def.wind / t.w.rate(t.u) + .1, s);
  /* the special bullet is next: the warning runs on */
  parts.e.reset(t.u); t.u.crN = 1; t.gun.arm(t.u); t.gun.cock(t.u); t.go(.1); roll(Y - 500); t.go(.03);
  ok('the roll does not shorten the warning', near(t.u.atk, t.K.pCock - .13, .04), t.u.atk);
  t.go(.6); ok('and after it she is ready', t.u.atk === 0 || t.n('crowlast') > 0, t.u.atk);
  const q = mk(); q.gun.arm(q.u); q.u.atk = 2; q.e(0); q.go(.1); q.e(0); q.go(q.K.eTime - .05);
  ok('the second roll takes the old wait away too, all but the warning', q.n('croweroll') === 2 && q.u.atk > q.K.pCock - .15 && q.u.atk <= q.K.pCock, q.u.atk);
}
{
  /* roll, one attack, roll: at the slowest and at the fastest she can shoot */
  for (const fast of [0, 1]) for (const late of [0, 1, 2]) {
    const t = mk(), foe = t.w.join('foe', 1, 'clobber'), K = t.K, lag = { 0: 'pressed while she aims', 1: 'pressed just after the shot', 2: 'never pressed' }[late];
    Object.assign(foe, { x: t.u.x + 300, px: t.u.x + 300, y: Y, py: Y, hp: 1e5, max: 1e5 });
    const step = () => { t.w.tick(); for (const e of t.w.events) t.ev.push(e.s || e.k); if (fast) { t.u.pep = 1; t.u.pepBy = 9; } else t.u.as = .7; };
    t.gun.arm(t.u); t.u.atk = 1; t.w.send('me', { k: 'attack', id: foe.id }); t.e(t.u.x, Y + 500);
    let i = 0, shot = 0, pressed = 0;
    for (; i < 90 && t.n('croweroll') < 2; i++) {
      step();
      if (!shot && t.n('loose')) shot = i;
      if (!pressed && (late === 0 ? t.u.wind && !t.u.dash : late === 1 && shot && i > shot + 5)) { pressed = 1; t.e(t.u.x, Y - 500); }
      if (late === 2 && !(t.w.again(t.u, 'e') > 0)) break;
    }
    const name = `${fast ? 'fastest' : 'slowest'} attacks, ${lag}: `;
    if (late === 2) ok(name + 'one attack fits before the time is up, not two', t.n('loose') === 1, t.n('loose'));
    else ok(name + 'one attack leaves, then the second roll to the last bullet', t.n('loose') === 1 && t.n('croweroll') === 2 && t.gun.special(t.u) && t.u.atk > K.pCock - .1, [t.n('loose'), t.n('croweroll'), t.u.atk]);
  }
}
