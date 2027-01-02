// The recap after a match, over a slow line: everybody gets it once the match is over and not before, with themselves on team 0
const { ok, wait, up, until, online } = require('./lib.js'), { player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'clobber');
  await until(() => A.code);
  const B = player('Foe', 'snorkel', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(500);
  ok('nobody has it while the match runs', !A.M.recap && !B.M.recap);
  A.L.send({ k: 'hack', win: 1 });
  await wait(700);
  const nexus = A.M.w.units.find(u => u.type === 'nexus' && u.team === 1);
  A.M.cmd({ k: 'attack', id: nexus.id });
  await until(() => A.M.recap && B.M.recap, 12000);
  const a = A.M.recap, b = B.M.recap;
  ok('both get it when the match is over', !!a && !!b);
  ok('the winner sees a win, the loser a loss', a && a.win === 0 && b.win === 1);
  ok('each finds themselves on team 0', a && a.all.find(p => p.id === a.you).key === 'clobber' && a.all.find(p => p.id === a.you).team === 0 && b.all.find(p => p.id === b.you).key === 'snorkel' && b.all.find(p => p.id === b.you).team === 0);
  process.exit();
})();
