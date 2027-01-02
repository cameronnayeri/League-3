// Crow's double roll over a slow line: her own page plays it at once, both see the same, and the two agree on where she ends and what is in her gun
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'crow', undefined, undefined, 1 /* with her repeater */);
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, x = -400, y = -2130;
  A.L.send({ k: 'hack', x, y });
  B.L.send({ k: 'hack', x: x + 800, y });
  await wait(700);
  for (let i = 0; i < 20; i++) for (const k of ['e', 'r', 'q', 'w']) if (a.w.canRank(a.me, k)) { a.cmd({ k: 'rank', a: k }); await wait(8); }
  await wait(400);
  const her = () => b.w.units.find(u => u.kind === 'champ' && u !== b.me), gun = a.w.hook(a.me).gun;
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === 'show:' + k).length;
  const K = a.me.def.kit, x0 = a.me.x;
  ok('E is learned', a.me.rank.e > 0);
  A.ev.length = B.ev.length = 0;
  a.cmd({ k: 'e', x: x0 + 900, y });
  await wait(50);
  ok('she rolls at once on her own page', a.me.x > x0 + 15 && a.me.crE > 0, (a.me.x - x0).toFixed(0));
  await wait(900);
  ok('both agree on where she ends', Math.abs(a.me.x - x0 - K.eLen) < 8 && Math.abs(her().x - a.me.x) < 8, (a.me.x - x0).toFixed(0), (her().x - x0).toFixed(0));
  ok('one roll, seen once by each', cnt(A, 'L', 'croweroll') === 1 && cnt(B, 'S', 'croweroll') === 1, cnt(A, 'L', 'croweroll'), cnt(B, 'S', 'croweroll'));
  ok('her page has the long cooldown', a.me.cd.e > 10, a.me.cd.e.toFixed(1));

  /* with the last bullet of R in, as soon as R is there: both rolls, and straight to the last shot */
  if (a.w.need(a.me, 'r') !== 'Not made yet') {
    A.L.send({ k: 'tune', set: { 'CHAMPS.crow.kit.rKind': 1 } });
    for (const M of [a, b]) M.tune({ set: { 'CHAMPS.crow.kit.rKind': 1 } }); // the last bullet. game.js does this when the server says so
    A.L.send({ k: 'pt', a: 'level', n: 18 });
    A.L.send({ k: 'pt', a: 'refill' });
    await wait(400);
    for (let i = 0; i < 20; i++) for (const k of ['r', 'e']) if (a.w.canRank(a.me, k)) { a.cmd({ k: 'rank', a: k }); await wait(8); }
    await wait(300);
    a.cmd({ k: 'r', x: a.me.x + 300, y });
    await until(() => gun.armed(a.me), 1500);
    await wait(500);
    A.ev.length = B.ev.length = 0;
    a.stats.big = 0;
    const x1 = a.me.x;
    a.cmd({ k: 'e', x: x1 - 900, y });
    await wait(200);
    a.cmd({ k: 'e', x: x1 - 900, y });
    await wait(900);
    ok('two rolls, each seen once by both', cnt(A, 'L', 'croweroll') === 2 && !cnt(A, 'S', 'croweroll') && cnt(B, 'S', 'croweroll') === 2, cnt(A, 'L', 'croweroll'), cnt(B, 'S', 'croweroll'));
    ok('both agree on where she ends after two', Math.abs(x1 - a.me.x - K.eLen - K.eLen2) < 10 && Math.abs(her().x - a.me.x) < 10, (x1 - a.me.x).toFixed(0), (x1 - her().x).toFixed(0));
    ok('her last bullet is next on both pages', gun.special(a.me) && b.w.hook(her()).gun.special(her()), a.me.crN, her().crN);
    ok('no jump back on her page', a.stats.big < 60, a.stats.big.toFixed(0));
  }
})().catch(e => ok('no error', false, e.stack)).finally(() => { srv.kill(); setTimeout(() => process.exit(process.exitCode || 0), 50); });
