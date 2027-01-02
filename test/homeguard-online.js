// Homeguard over a slow line: the page runs at the same speed as the server, and the others see who has it
const { ok, wait, up, until, online } = require('./lib.js');
const { player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'clobber');
  await until(() => A.code);
  const B = player('Foe', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'team', v: 0 });
  B.L.send({ k: 'team', v: 1 });
  await until(() => new Set(A.lobby.all.map(p => p.team)).size === 2, 5000);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(500);
  const a = A.M, full = a.w.rules.hgT;
  ok('it waits in the fountain on your own page', a.me.hg === full, a.me.hg);
  a.cmd({ k: 'move', x: 0, y: 0 });
  let worst = 0, top = 0, last = null;
  for (let i = 0; i < 60; i++) {
    await wait(50);
    worst = Math.max(worst, Math.hypot(a.off.x, a.off.y));
    top = Math.max(top, a.w.speed(a.me));
    last = a.me.hg;
  }
  ok('it runs down on the way out', last > 0 && last < full, last);
  ok('faster than walking', top > a.me.ms * 1.3, top);
  ok('the page and the server stay together', worst < 25, worst);
  process.exit();
})();
