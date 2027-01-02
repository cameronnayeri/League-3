/* Bounties and catching up over a slow line: both players see the bounty, and only whoever is behind sees more experience */
const { ok, wait, up, until, online } = require('./lib.js'), { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'clobber');
  await until(() => A.code);
  const B = player('Foe', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, px = -800, py = 2130;
  const heads = P => P.M.score.map(q => q.name + ' ' + q.bounty).sort().join();
  ok('nobody starts with a bounty', heads(A) === 'Cam 0,Foe 0', heads(A));
  /* one kill is enough here, and one hit for it */
  A.L.send({ k: 'tune', all: { 'rules.bountyFree': 0, 'rules.catchFrom': 0, 'CHAMPS.clobber.ad': 9999 } });
  await until(() => a.me.ad > 400);
  const put = (P, x) => P.L.send({ k: 'hack', x: px + x, y: py });
  put(A, 0); put(B, 120);
  await wait(700);
  const foe = () => a.w.champs.find(u => u !== a.me);
  const was = a.me.gold;
  await until(() => {
    if (foe() && !foe().dead) a.cmd({ k: 'attack', id: foe().id });
    return b.me.dead;
  }, 9000);
  await until(() => [A, B].every(P => heads(P) === 'Cam 150,Foe 0'), 3000);
  ok('the killer has a bounty on both pages', heads(A) === 'Cam 150,Foe 0' && heads(B) === heads(A), heads(A), heads(B));
  const heard = () => [A, B].every(P => P.ev.some(e => /^wanted/.test(e[1])));
  await until(heard, 3000);
  ok('both hear about it', heard());
  ok('the kill is paid', a.me.gold - was >= 300, Math.round(a.me.gold - was));
  for (const P of [A, B]) P.L.send({ k: 'pt', a: 'fresh' }); // a practice room starts at level 18
  await until(() => a.me.level === 1 && b.me.level === 1, 3000);
  for (let i = 0; i < 2; i++) A.L.send({ k: 'pt', a: 'level' });
  await until(() => b.me.cxp > 0, 3000);
  ok('whoever is behind is told how much more experience they get', b.me.cxp > 0 && a.me.cxp === 0, b.me.cxp, a.me.cxp, b.me.level, a.me.level);
  srv.kill();
  process.exit();
})();
