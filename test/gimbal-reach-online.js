// Gimbal's longer reach over a slow line: his page has it at once, the server decides, the other player sees the arm's
// numbers too, and everyone agrees again when it is over
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Omie', 'gimbal');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M;
  const b = B.M;
  const px = -600;
  const py = 2130;

  const foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me);
  const him = () => b.w.units.find(u => u.kind === 'champ' && u !== b.me);
  const go = async (x, y, x2, y2) => {
    A.L.send({ k: 'hack', x, y });
    B.L.send({ k: 'hack', x: x2, y: y2 });
    await wait(600);
    a.cmd({ k: 'stop' });
    b.cmd({ k: 'stop' });
    await wait(900);
    a.stats.big = 0;
  };
  const shots = () => A.ev.filter(e => e[1] === 'show:gimbalshot').length;
  const shoot = async () => {
    const n = shots();
    a.cmd({ k: 'attack', id: foe().id });
    return until(() => shots() > n, 4000);
  };

  await go(px, py, px + 540, py);
  await until(() => foe() && him());
  ok('the first shot goes off', await shoot());
  await wait(70);
  /* a move in the very same moment can reach the server a step before its own shot leaves, and call it off, as for everybody */
  a.cmd({ k: 'move', x: a.me.x - 110, y: py });
  await wait(60);
  const now = a.me.ext;
  ok('his page starts to earn it at once', now > 2 && a.me.lk === foe(), (now || 0).toFixed(1));

  await wait(700);
  const e = a.me.ext;
  ok(
    'the same on his page and on the other one',
    e > 80 && Math.abs(e - him().ext) < 6,
    e.toFixed(1),
    him().ext.toFixed(1)
  );
  ok('the other page knows whom he is locked onto', him().lk === b.me && him().lkG > .5);

  const g = Math.hypot(foe().x - a.me.x, foe().y - a.me.y) - 56 - foe().r;
  const x = a.me.x;
  ok(
    'he shoots from out there without driving in',
    (await shoot()) && g > 500 && Math.abs(a.me.x - x) < 4,
    g.toFixed(0)
  );
  await wait(300);
  ok(
    'and it really hits',
    B.ev.some(q => q[1] === 'show:gimballand')
  );
  ok('never pulled about', a.stats.big < 40, (a.stats.big || 0).toFixed(0));
  /* six times shoot and drive, to and fro: it never drifts apart */
  let worst = 0;
  for (let i = 0; i < 6; i++) {
    a.cmd({ k: 'move', x: a.me.x + (i % 2 ? 80 : -80), y: py + (i % 3) * 30 });
    await wait(300);
    await shoot();
    await wait(200);
    worst = Math.max(worst, Math.abs((a.me.ext || 0) - (him().ext || 0)));
  }
  ok('shooting and driving to and fro they stay together', worst < 12, worst.toFixed(1));

  const range = a.w.rangeTo(a.me, foe());
  a.cmd({ k: 'move', x: a.me.x - 700, y: py });
  const gone = await until(() => !a.me.lk && !him().lk && !(a.me.ext > 0) && !(him().ext > 0), 5000);
  ok('driving off for good ends it on both pages', gone && range > 475, range.toFixed(0));
  ok('no broken numbers', !A.nan && !B.nan);
  srv.kill();
  process.exit();
})();
