// Crow over a slow line: roll, one attack, roll. The attack between the two rolls leaves on both pages, and the last bullet is next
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
  if (!a.me.rank.e) A.L.send({ k: 'rank', a: 'e' });
  await wait(400);
  a.cmd({ k: 'r', x: 0, y: Y });
  await until(() => crow() && crow().crL === 1, 2000);
  await wait(300);
  const gun = a.w.hook(a.me).gun, n0 = a.me.crN, loose = P => P.ev.filter(e => e[1] === 'loose').length;
  A.ev.length = B.ev.length = 0;
  a.stats.big = 0;
  a.cmd({ k: 'e', x: a.me.x, y: Y + 500 });
  await wait(60);
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => a.me.wind && !a.me.dash, 1500);
  await wait(50); // not in the very first moment: with a slow line the server can still be in the roll then, and there E chains straight on
  a.cmd({ k: 'e', x: a.me.x, y: Y - 500 });
  await wait(450);
  ok('her page: one attack, then the second roll', n0 === a.me.def.kit.pMag && loose(A) === 1 && cnt(A, 'croweroll') === 2, loose(A), cnt(A, 'croweroll'));
  await wait(150);
  ok('the other page sees the same', loose(B) === 1 && cnt(B, 'croweroll') === 2, loose(B), cnt(B, 'croweroll'));
  ok('one warning each, and the last bullet is next', cnt(A, 'crowcock') === 1 && cnt(B, 'crowcock') === 1 && gun.special(a.me), cnt(A, 'crowcock'), cnt(B, 'crowcock'));
  ok('no jump back on her page', a.stats.big < 60, a.stats.big.toFixed(0));
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
