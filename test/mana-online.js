// Mana over a slow line: spent at once on your own page, the same as on the server, and everybody sees yours
const { ok, wait, up, until, online } = require('./lib.js'), { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'eon');
  await until(() => A.code);
  const B = player('Foe', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, px = -800, py = 2130;
  const put = (P, x) => P.L.send({ k: 'hack', x: px + x, y: py });
  put(A, 0); put(B, 300);
  await wait(700);
  const seen = () => b.w.champs.find(u => u.key === 'eon');
  for (let i = 0; i < 20; i++) for (const k of ['q', 'w']) if (a.w.canRank(a.me, k)) { a.cmd({ k: 'rank', a: k }); await wait(60); }
  await until(() => a.me.rank.q > 0);
  await wait(300);
  const full = a.me.manaMax, price = a.w.cost(a.me, 'q');
  ok('full at first, on both pages', full > 300 && a.me.mana === full && seen().mana === full && seen().manaMax === full, a.me.mana, seen().mana);
  B.L.send({ k: 'look', id: seen().id });
  await until(() => b.tg && b.tg.mana, 3000);
  ok('the target frame has their mana online', b.tg && b.tg.mana && b.tg.mana[1] === full, b.tg && JSON.stringify(b.tg.mana));

  a.cmd({ k: 'q', x: px + 300, y: py });
  await wait(40);
  ok('it is spent at once on your own page', price > 0 && a.me.mana < full - price + 2, a.me.mana);
  const low = a.me.mana;
  await wait(600);
  ok('and stays spent once the server has answered', a.me.mana >= low && a.me.mana < low + 4, low, a.me.mana);
  ok('the enemy sees the same', Math.abs(seen().mana - a.me.mana) < 1.5, seen().mana, a.me.mana);
  await until(() => b.tg.mana[0] < full, 2000);
  ok('so does their target frame', Math.abs(b.tg.mana[0] - a.me.mana) < 3, b.tg.mana[0]);

  /* until there is not enough left */
  A.L.send({ k: 'tune', all: { 'CHAMPS.eon.cost.q.0': 200, 'CHAMPS.eon.cdx.q': 0, 'CHAMPS.eon.mreg': 0 } });
  await until(() => a.w.cost(a.me, 'q') === 200);
  const no = () => A.ev.filter(e => /^no:Not enough mana/.test(e[1])).length;
  for (let i = 0; i < 6 && !no(); i++) { a.cmd({ k: 'q', x: px + 300, y: py }); await wait(700); }
  ok('without enough it says so, once for each press', no() === 1, no());
  await wait(400);
  ok('and both pages still agree', a.me.mana < 200 && Math.abs(seen().mana - a.me.mana) < 1.5, seen().mana, a.me.mana);
  ok('nothing is broken', !A.nan && !B.nan && !Number.isNaN(a.me.mana));
  srv.kill();
  process.exit();
})();
