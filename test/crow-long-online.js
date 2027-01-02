// Crow's second passive over a slow line: both pages agree about the one long shot, and it heals her
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
const ID = 'CHAMPS.crow.kit.passiveKind', BACK = 'CHAMPS.crow.kit.pLongBack'; // 5 s instead of 10, so the test is short
(async () => {
  await up(server);
  const A = player('Cam', 'crow', undefined, undefined, 1 /* with her repeater */);
  await until(() => A.code);
  const B = player('Foe', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'team', v: 0 });
  B.L.send({ k: 'team', v: 1 });
  await until(() => new Set(A.lobby.all.map(p => p.team)).size === 2, 5000);
  A.L.send({ k: 'map', key: 'city' }); // these spots are open there
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, Y = 2130;
  A.L.send({ k: 'tune', set: { [ID]: 2, [BACK]: 5 } });
  for (const M of [a, b]) M.tune({ set: { [ID]: 2, [BACK]: 5 } }); // game.js does this when the server says so
  const foe = () => a.w.champs.find(u => u !== a.me && u.key === 'clobber'), crow = () => b.w.champs.find(u => u !== b.me && u.key === 'crow');
  const shot = () => A.ev.filter(e => e[1] === 'loose').length;
  const cnt = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length;
  A.L.send({ k: 'hack', x: -730, y: Y }); B.L.send({ k: 'hack', x: 0, y: Y });
  await wait(700);
  a.cmd({ k: 'stop' }); b.cmd({ k: 'stop' });
  await wait(300);
  A.ev.length = B.ev.length = 0;
  const x0 = a.me.x, far = a.w.rangeTo(a.me, foe());
  ok('her own page knows the longer reach', far === a.me.range + a.me.def.kit.pLong, far);
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => cnt(A, 'crowlong') > 0, 2000);
  ok('she fires from where she stands', Math.abs(a.me.x - x0) < 8, (a.me.x - x0).toFixed(1));
  await wait(200);
  a.cmd({ k: 'stop' });
  await wait(700);
  ok('one long shot on each page', cnt(A, 'crowlong') === 1 && cnt(B, 'crowlong') === 1, cnt(A, 'crowlong'), cnt(B, 'crowlong'));
  ok('and it lands once on each', cnt(A, 'crowmend') === 1 && cnt(B, 'crowmend') === 1, cnt(A, 'crowmend'), cnt(B, 'crowmend'));
  ok('the crow is away on both', a.me.crC > 0 && crow() && crow().crC > 0, a.me.crC, crow() && crow().crC);
  await wait(5500);
  ok('and back on both', !(a.me.crC > 0) && crow() && !(crow().crC > 0) && a.w.rangeTo(a.me, foe()) === far);
  A.ev.length = 0;
  const left = [];
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => { while (left.length < shot()) left.push(a.me.crH); return cnt(A, 'crowload') > 0; }, 12000);
  await wait(400);
  ok('over a slow line too, every shot knows how many are left', left.length > 2 && left.every((n, i) => n === left.length - 1 - i) && cnt(A, 'crowload') === 1, left.join());
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
