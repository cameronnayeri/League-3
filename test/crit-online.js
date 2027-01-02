/* The life steal and crit items over a slow line: falling down and getting up again (Rebirth), and the longer reach of Longshot */
const { ok, wait, up, until, online } = require('./lib.js');
(async () => {
  const { srv, player, server } = online(); await up(server);
  const A = player('Cam', 'clobber', 'ARENA'); await until(() => A.M && A.M.ready, 9000); const B = player('Omi', 'clobber', 'ARENA'); await until(() => B.M && B.M.ready, 9000); await wait(300);
  const a = A.M; let b = B.M; const foe = () => (b = B.M).w.units.find(u => u.id === a.me.id);
  if (foe().team === 0) { B.L.send({ k: 'pt', a: 'side' }); await until(() => b.me && foe() && foe().team === 1, 4000); await wait(300); } ok('on two sides', foe().team === 1);
  const AD = { 'CHAMPS.clobber.ad': 3000 }; A.L.send({ k: 'tune', set: AD }); for (const M of [a, b]) M.tune({ set: AD });
  for (const q of [A, B]) q.L.send({ k: 'pt', a: 'free', v: false }); A.L.send({ k: 'pt', a: 'gold', n: 20000 }); await wait(400);
  for (const item of ['adar2', 'critasms2']) a.cmd({ k: 'buy', item }); await wait(500); ok('bought online', a.me.items.join() === 'adar2,critasms2', a.me.items.join());
  const r0 = a.w.rangeTo(a.me, a.me); a.cmd({ k: 'use', slot: 1, x: 0, y: 0 }); await wait(400); ok('the page knows the longer reach', a.w.rangeTo(a.me, a.me) === r0 + 100 && foe().longT > 0, a.w.rangeTo(a.me, a.me));
  A.L.send({ k: 'pt', a: 'port', x: 0, y: 0 }); B.L.send({ k: 'pt', a: 'port', x: -150, y: 0 }); await wait(600);
  b.cmd({ k: 'attack', id: a.me.id }); ok('down, and both see it', await until(() => a.me.rise > 0 && foe().rise > 0, 9000) !== false && a.me.rise > 0 && !a.me.dead && !foe().dead, a.me.rise, a.me.hp);
  const x = a.me.x; a.stats.big = 0; b.cmd({ k: 'stop' }); a.cmd({ k: 'move', x: x + 500, y: a.me.y }); await wait(1500); ok('the page does not walk off by itself', Math.abs(a.me.x - x) < 5 && a.stats.big < 5, a.me.x - x, a.stats.big);
  await wait(3200); ok('up again, with half the health', !(a.me.rise > 0) && !a.me.dead && a.me.hp >= a.me.max * .49 && a.me.hp < a.me.max * .6, a.me.hp, a.me.max); ok('no kill for it', b.me.score.kills === 0);
  srv.kill(); process.exit(process.exitCode);
})();
