// Beebo over a slow line: his swing is seen once by each side, hits once, and calling it off costs nobody anything.
// Only a test server lets him in
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'beebo');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M;
  const b = B.M;

  ok('a test server lets him in', a.me.key === 'beebo');
  const px = -400;
  const py = 2130;
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === k).length;
  const put = async d => {
    b.cmd({ k: 'stop' });
    a.cmd({ k: 'stop' });
    A.L.send({k:'hack',x:px,y:py});
    B.L.send({ k: 'hack', x: px + d, y: py });
    await wait(700);
    A.ev.length = B.ev.length = 0;
    a.stats.big = 0;
  };
  const foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me);

  await put(150);
  let hp = b.me.hp;
  a.cmd({ k: 'attack', id: foe().id });
  await wait(450);
  a.cmd({ k: 'move', x: px - 300, y: py });
  await wait(800);
  const n = (P, k) => cnt(P, 'L', k) + cnt(P, 'S', k);
  ok(
    'one swing, seen once on each side',
    n(A, 'swing') === 1 && n(B, 'swing') === 1,
    'mine',
    cnt(A, 'L', 'swing'),
    cnt(A, 'S', 'swing'),
    'them',
    cnt(B, 'L', 'swing'),
    cnt(B, 'S', 'swing')
  );
  ok('it hurt', b.me.hp < hp - 20, hp.toFixed(0), '->', b.me.hp.toFixed(0));
  ok(
    'and he walked away without being pulled back',
    a.me.x < px - 100 && a.stats.big < 60,
    'biggest fix',
    a.stats.big.toFixed(0)
  );

  await put(150);
  hp = b.me.hp;
  a.cmd({ k: 'attack', id: foe().id });
  await wait(90);
  a.cmd({ k: 'move', x: px - 300, y: py });
  await wait(800);
  ok(
    'called off: no hit on either side',
    n(A, 'swing') === 0 && n(B, 'swing') === 0 && b.me.hp >= hp - 1,
    n(A, 'swing'),
    n(B, 'swing')
  );

  srv.kill();
  process.exit(0);
})();
