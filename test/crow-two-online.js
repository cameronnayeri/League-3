// Rook's two revolvers over a slow line: the other page sees the second gun, and every attack is two shots on both pages
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'crow');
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
  const a = A.M, b = B.M, Y = 2130, her = () => b.w.champs.find(u => u.key === 'crow'), foe = () => a.w.champs.find(u => u.key === 'eon');
  const cnt = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length, shots = P => P.ev.filter(e => /loose/.test(e[1])).length;
  A.L.send({ k: 'pt', a: 'level', n: 6 });
  await wait(300);
  if (!a.me.rank.r) A.L.send({ k: 'rank', a: 'r' });
  A.L.send({ k: 'hack', x: -400, y: Y }); B.L.send({ k: 'hack', x: 0, y: Y });
  await wait(700);
  a.cmd({ k: 'r', x: 0, y: Y });
  await wait(40);
  ok('her own page takes the gun out at once', a.me.crD > 0 && cnt(A, 'crowtwo') === 1, a.me.crD);
  await wait(400);
  ok('the other page sees it', her() && her().crD > 0 && Math.abs(her().crD - a.me.crD) < .5 && cnt(B, 'crowtwo') === 1, her() && her().crD, a.me.crD);
  ok('the cooldown runs on her page', a.me.cd.r > 30, a.me.cd.r);
  let two = new Set(), one = new Set();
  const see = setInterval(() => { for (const s of b.w.rshots) if (s.key === 'crow') (s.two ? two : one).add(s.id); }, 5);
  a.cmd({ k: 'attack', id: foe().id });
  await wait(3000);
  clearInterval(see);
  ok('the other page sees two shots for each attack, and which is the second', one.size > 1 && Math.abs(one.size - two.size) <= 1, one.size, two.size);
  ok('her page and the server agree on the shots left', Math.abs(a.me.crN - her().crN) <= 1, a.me.crN, her().crN);
  if (!a.me.rank.e) { A.L.send({ k: 'rank', a: 'e' }); await wait(300); }
  const left = a.me.crD; a.cmd({ k: 'e', x: a.me.x, y: Y + 300 }); await wait(600);
  ok('E starts its time over on both pages, once', a.me.rank.e > 0 && a.me.crD > left + 1 && Math.abs(her().crD - a.me.crD) < .5 && cnt(A, 'crowtwomore') === 1 && cnt(B, 'crowtwomore') === 1, left, a.me.crD, her().crD, cnt(A, 'crowtwomore'), cnt(B, 'crowtwomore'));
  await until(() => cnt(A, 'crowtwoaway') && cnt(B, 'crowtwoaway'), 16000); // an attack she is in when the time is up still gets its second shot
  await wait(300);
  ok('it is put away once on both pages', !(a.me.crD > 0) && !(her().crD > 0) && cnt(A, 'crowtwoaway') === 1 && cnt(B, 'crowtwoaway') === 1, cnt(A, 'crowtwoaway'), cnt(B, 'crowtwoaway'));
})().catch(e => ok('no error', false, e.stack)).finally(() => { srv.kill(); setTimeout(() => process.exit(process.exitCode || 0), 50); });
