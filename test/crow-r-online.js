/* Crow's R over a slow line: both pages count the same, each warning comes once, the big shot is known on the other page and the reset arrives */
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'crow', undefined, undefined, 1 /* with her repeater */);
  await until(() => A.code);
  const B = player('Foe', 'eon', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'team', v: 0 });
  B.L.send({ k: 'team', v: 1 });
  await until(() => new Set(A.lobby.all.map(p => p.team)).size === 2, 5000);
  A.L.send({ k: 'map', key: 'city' }); // these spots are open there
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, Y = 2130, cnt = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length, crow = () => b.w.champs.find(u => u.key === 'crow'), foe = () => a.w.champs.find(u => u.key === 'eon');
  A.L.send({ k: 'tune', set: { 'CHAMPS.crow.kit.rKind': 1 } });
  for (const M of [a, b]) M.tune({ set: { 'CHAMPS.crow.kit.rKind': 1 } }); // the last bullet. game.js does this when the server says so
  A.L.send({ k: 'pt', a: 'level', n: 6 });
  await wait(300);
  if (!a.me.rank.r) A.L.send({ k: 'rank', a: 'r' });
  A.L.send({ k: 'hack', x: -400, y: Y }); B.L.send({ k: 'hack', x: 0, y: Y });
  await wait(700);
  ok('she has R', a.me.rank.r >= 1);
  a.cmd({ k: 'r', x: 0, y: Y });
  await wait(40);
  ok('her own page loads it at once', a.me.crL === 1 && cnt(A, 'crowload6') === 1);
  await wait(500);
  ok('the other page sees it', crow() && crow().crL === 1 && crow().crN === a.me.def.kit.pMag && cnt(B, 'crowload6') === 1);
  let off = 0, big = 0;
  const see = setInterval(() => { if (b.w.rshots.some(s => s.key === 'crow' && s.big)) big = 1; if (a.me.crL && crow() && Math.abs(a.me.crN - crow().crN) > 1) off++; }, 10);
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => cnt(B, 'crowlasthit') > 0 || b.me.dead, 20000);
  await wait(600);
  clearInterval(see);
  ok('the two pages never count further apart than one shot', !off, off);
  ok('one warning, one shot and one hit on each page', [A, B].every(P => ['crowcock', 'crowlast', 'crowlasthit'].every(s => cnt(P, s) === 1)), ...[A, B].map(P => ['crowcock', 'crowlast', 'crowlasthit'].map(s => cnt(P, s)).join('')));
  ok('the other page knows which shot is the big one', big === 1);
  const dead = b.me.dead;
  ok(dead ? 'it killed them, so R is ready' : 'no kill, so the cooldown runs', dead ? cnt(A, 'crowagain') === 1 && !(a.me.cd.r > 0) : cnt(A, 'crowagain') === 0 && a.me.cd.r > 30, a.me.cd.r);
  /* R in the middle of a roll, then E: both pages see two rolls, and E is ready */
  await until(() => !(a.me.crT > 0), 5000);
  if (!a.me.rank.e) A.L.send({ k: 'rank', a: 'e' });
  A.L.send({ k: 'pt', a: 'fresh' });
  A.L.send({ k: 'hack', x: -900, y: Y });
  await wait(900);
  const n0 = [A, B].map(P => cnt(P, 'croweroll')), x0 = a.me.x, at = { x: 900, y: Y };
  a.cmd({ k: 'e', ...at }); await wait(80); a.cmd({ k: 'r', ...at }); await wait(80); a.cmd({ k: 'e', ...at });
  await wait(1200);
  ok('R and E in the middle of a roll: two rolls on both pages', [A, B].every((P, i) => cnt(P, 'croweroll') - n0[i] === 2), ...[A, B].map((P, i) => cnt(P, 'croweroll') - n0[i]));
  ok('the bullet is next, E is ready and she is in the same place on both', a.me.crL === 1 && a.me.crN === 1 && !(a.me.cd.e > 0) && a.me.x - x0 > 500 && crow() && Math.abs(Math.abs(crow().x - b.me.x) - Math.abs(a.me.x - foe().x)) < 30, a.me.crL, a.me.crN, a.me.cd.e, Math.round(a.me.x - x0));
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
