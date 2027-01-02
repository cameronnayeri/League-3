/* Jerry's twister over a slow line: one on each screen at any moment, oil first and then fire, also when a basic attack lights it early */
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'smokey'); await until(() => A.code);
  const B = player('Friend', 'clobber', A.code); await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' }); A.L.send({ k: 'start' });
  await started(A, B);
  const a = A.M, b = B.M, px = -900, py = 2130;
  A.L.send({ k: 'tune', set: { 'CHAMPS.smokey.kit.vKind': 2 } });
  A.L.send({ k: 'pt', a: 'level', n: 18 }); await until(() => a.me.level === 18, 5000);
  A.L.send({ k: 'hack', x: px, y: py }); B.L.send({ k: 'hack', x: px + 330, y: py });
  for (const M of [a, b]) M.tune({ set: { 'CHAMPS.smokey.kit.vKind': 2 } }); // game.js does this when the server says so await until(() => a.w.canRank(a.me, 'r'), 5000); a.cmd({ k: 'rank', a: 'r' }); await until(() => a.me.rank.r > 0, 5000);
  for (const M of [a, b]) M.cmd({ k: 'stop' });
  await wait(700); A.ev.length = B.ev.length = 0;
  ok('the new kit is on', a.me.def.kit.vKind === 2, a.me.def.kit.vKind);
  const n = (P, s) => ['L', 'S'].map(w => P.ev.filter(e => e[0] === w && e[1] === 'show:' + s).length), foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me), hp = b.me.hp;
  a.cmd({ k: 'r', x: px + 900, y: py });
  const most = [0, 0], saw = [new Set(), new Set()]; let slow = 0, hit = false, x = 0;
  for (let i = 0; i < 330; i++) {
    [a, b].forEach((M, j) => { const l = [...M.w.shots, ...M.w.rshots].filter(s => /^jerryr/.test(s.k)); most[j] = Math.max(most[j], l.length); for (const s of l) { saw[j].add(s.k); if (s.w !== 170) saw[j].add('size ' + s.w); if (s.k === 'jerryrfire' && !x) x = s.x; } });
    slow = Math.max(slow, b.me.slow); if (i === 70 && foe()) { a.cmd({ k: 'attack', id: foe().id }); hit = true; }
    await wait(10);
  }
  ok('never two on a screen', most.join() === '1,1', most.join());
  ok('oil, then fire, on both', saw.every(s => [...s].join() === 'jerryroil,jerryrfire'), saw.map(s => [...s].join()).join(' | '));
  ok('a basic attack lit it before halfway', hit && x < px + 600, Math.round(x - px));
  for (const s of ['jerryrgo', 'jerryrlit']) ok(s + ' once for each', n(A, s)[0] + n(A, s)[1] === 1 && n(B, s).join() === '0,1', JSON.stringify([n(A, s), n(B, s)]));
  ok('slowed and burned', slow > 0 && b.me.hp < hp - 100, slow.toFixed(2), Math.round(hp - b.me.hp));
  ok('no broken numbers', !A.nan && !B.nan);
  srv.kill(); process.exit(process.exitCode || 0);
})();
