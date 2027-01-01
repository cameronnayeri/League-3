/* Crow's flashbang over a slow line: thrown once and off once on both screens, and both agree who is stunned */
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
  const a = A.M, b = B.M, px = -400, py = 2130;
  A.L.send({ k: 'hack', x: px, y: py });
  B.L.send({ k: 'hack', x: px + 250, y: py });
  await until(() => a.w.canRank(a.me, 'w'), 5000);
  a.cmd({ k: 'rank', a: 'w' });
  await until(() => a.me.rank.w > 0, 5000);
  for (const M of [a, b]) M.cmd({ k: 'stop' });
  await wait(700);
  A.ev.length = B.ev.length = 0;
  const n = (P, s) => ['L', 'S'].map(w => P.ev.filter(e => e[0] === w && e[1] === 'show:' + s).length), hp = b.me.hp, foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me);
  a.cmd({ k: 'w', x: b.me.x, y: b.me.y });
  let can = [0, 0], stun = [0, 0];
  for (let i = 0; i < 150; i++) {
    [a, b].forEach((M, j) => { can[j] = Math.max(can[j], [...M.w.shots, ...M.w.rshots].filter(s => s.k === 'crowwcan').length); });
    stun = [Math.max(stun[0], foe() ? foe().stun : 0), Math.max(stun[1], b.me.stun)];
    await wait(8);
  }
  ok('one can on each screen', can.join() === '1,1', can.join());
  for (const s of ['crowwtoss', 'crowwbang']) ok(s + ' once for each', n(A, s)[0] + n(A, s)[1] === 1 && n(B, s).join() === '0,1', JSON.stringify([n(A, s), n(B, s)]));
  ok('stunned on both screens, and hurt', stun[0] > .2 && stun[1] > .2 && b.me.hp < hp, stun.map(s => s.toFixed(2)).join());
  ok('and it is over soon', !(b.me.stun > 0) && !(foe().stun > 0));
  ok('no broken numbers', !A.nan && !B.nan);
  srv.kill();
  process.exit(process.exitCode || 0);
})();
