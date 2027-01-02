// Crow's second Q over a slow line: her own page and the other one both see six quick shots from the pistol, and the repeater untouched
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'crow', undefined, undefined, 1 /* with her repeater */);
  await until(() => A.code);
  const B = player('Foe', 'eon', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'team', v: 0 });
  B.L.send({ k: 'team', v: 1 });
  await until(() => new Set(A.lobby.all.map(p => p.team)).size === 2, 5000);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, Y = 2130, cnt = (P, s) => P.ev.filter(e => e[1] === s).length, crow = () => b.w.champs.find(u => u.key === 'crow'), foe = () => a.w.champs.find(u => u.key === 'eon');
  A.L.send({ k: 'tune', set: { 'CHAMPS.crow.kit.qKind': 2 } });
  for (const M of [a, b]) M.tune({ set: { 'CHAMPS.crow.kit.qKind': 2 } }); // game.js does this when the server says so
  A.L.send({ k: 'pt', a: 'level', n: 6 });
  await wait(300);
  if (!a.me.rank.q) A.L.send({ k: 'rank', a: 'q' });
  A.L.send({ k: 'hack', x: -400, y: Y }); B.L.send({ k: 'hack', x: -150, y: Y });
  await wait(900);
  ok('the switch reaches her page', a.me.def.kit.qKind === 2 && a.me.rank.q > 0, a.me.def.kit.qKind, a.me.rank.q);
  A.ev.length = B.ev.length = 0; a.stats.big = 0;
  const n0 = a.me.crN;
  a.cmd({ k: 'q', x: -150, y: Y });
  await wait(50);
  ok('it is out at once on her page', a.me.crP === 6 && a.me.range === 310, a.me.crP, a.me.range);
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => crow() && crow().crP > 0 && crow().crPT > 0, 1500);
  ok('the other page sees it in her hand', crow().crP > 0, crow().crP);
  await until(() => !(a.me.crP > 0), 4000);
  const six = cnt(A, 'loose');
  await wait(150); // stopping in the same moment can reach the server before its own last shot, when the line is shaky
  a.cmd({ k: 'stop' });
  await wait(350);
  ok('six shots on her page, and six on the other', six === 6 && cnt(B, 'loose') === 6, six, cnt(B, 'loose'));
  ok('it came out once', cnt(A, 'show:crowpdraw') === 1 && cnt(B, 'show:crowpdraw') === 1, cnt(A, 'show:crowpdraw'), cnt(B, 'show:crowpdraw'));
  ok('the repeater still has its shots, Q is on cooldown', a.me.crN === n0 && a.me.cd.q > 5 && a.me.range === 500, a.me.crN, a.me.cd.q);
  ok('no jump back on her page', a.stats.big < 60, a.stats.big.toFixed(0));
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
