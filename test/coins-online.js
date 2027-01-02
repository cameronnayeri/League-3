// Enemy coins over a slow line: you see one drop where you can see, and how it ends, but not what it was worth
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Ann', 'clobber');
  await until(() => A.code);
  const B = player('Bob', 'ike', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'map', key: 'city' }); // these spots are open there
  A.L.send({ k: 'start' });
  await started(A, B);
  /* everything about coins that reaches each player */
  for (const P of [A, B]) {
    P.end = [];
    P.new = [];
    const text = P.M.text;
    P.M.text = m => {
      P.new.push(...(m.c || []));
      P.end.push(...(m.e || []).filter(e => e.k === 'catch' || e.k === 'miss'));
      return text(m);
    };
  }
  const a = A.M;
  const b = B.M;
  const put = async d => {
    A.L.send({ k: 'hack', x: -400, y: 2130 });
    B.L.send({ k: 'hack', x: -400 + d, y: 2130 });
    await wait(700);
    A.new.length = B.new.length = A.end.length = B.end.length = 0;
  };

  await put(250);
  B.L.send({ k: 'hack', coin: 30 });
  ok('an enemy coin shows', await until(() => a.w.coins.some(c => c.foe && c.own.id === b.me.id), 3000));
  ok('you see them catch it', await until(() => A.end.some(e => e.k === 'catch'), 3000));
  ok('but not what it was worth', A.new.every(c => c.g == null) && A.end.every(e => e.g == null && e.streak == null));
  ok('they do see that', await until(() => B.end.some(e => e.k === 'catch' && e.g > 0), 1000));
  ok('it was a normal coin for them', B.new.length === 1 && !B.new[0].by);
  ok('and it is gone', await until(() => !a.w.coins.length, 1000));

  await put(250);
  B.L.send({ k: 'hack', coin: 300 });
  ok('you see them miss one', await until(() => A.end.some(e => e.k === 'miss'), 4000));

  await put(4500);
  B.L.send({ k: 'hack', coin: 30 });
  await until(() => B.end.length, 4000);
  ok('nothing shows where you cannot see', B.end.length === 1 && !A.new.length && !A.end.length, A.new.length, A.end.length);

  srv.kill();
  process.exit();
})();
