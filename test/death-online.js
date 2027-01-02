// What killed you, over a slow line: the whole list arrives, and only whoever died gets it
const { ok, wait, up, until, online } = require('./lib.js'), { player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'clobber');
  await until(() => A.code);
  const B = player('Foe', 'snorkel', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' });
  await started(A, B);
  const got = { A: [], B: [] };
  for (const [n, P] of [['A', A], ['B', B]]) {
    const text = P.M.text;
    P.M.text = m => { got[n].push(...(m.e || []).filter(e => e.k === 'grave')); return text(m); };
  }
  A.L.send({ k: 'hack', die: 1 });
  await until(() => got.A.length + got.B.length > 0, 12000);
  await wait(300);
  const [e] = [...got.A, ...got.B];
  ok('one player gets it, once', got.A.length + got.B.length === 1);
  ok('it is whoever died', (got.A.length ? A : B).M.me.dead);
  ok('the whole list arrives', e && e.rc.who.length > 0 && e.rc.hits.length > 0 && e.rc.who[0].rows[0].d.length === 3 && e.rc.max > 0, e && JSON.stringify(e.rc).slice(0, 200));
  process.exit();
})();
