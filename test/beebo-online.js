// Fungo (key beebo) over a slow line: his own page shows the hit at once, the server agrees, and the enemy is hurt once
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Omie', 'beebo');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M, px = -400, py = 2130;
  A.L.send({ k: 'hack', x: px, y: py });
  B.L.send({ k: 'hack', x: px + 450, y: py });
  await wait(700);
  for (let i = 0; i < 8; i++) for (const k of ['q', 'w', 'e']) if (a.w.canRank(a.me, k)) { a.cmd({ k: 'rank', a: k }); await wait(8); }
  await wait(300);
  ok('he is in the match and has learned Q and W', a.me.key === 'beebo' && a.me.rank.q > 0 && a.me.rank.w > 0, a.me.key);
  a.cmd({ k: 'stop' }); b.cmd({ k: 'stop' }); await wait(300);
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === k).length, bombs = () => a.w.zones.filter(z => z.k === 'bbbomb').length;
  A.ev.length = B.ev.length = 0;
  let hp = b.me.hp;
  a.cmd({ k: 'q', x: a.me.x + 120, y: a.me.y }); await wait(250);
  { const o = b.w.zones.filter(z => z.k === 'bbbomb'); ok('the enemy has the ball too, with its height and speed', o.length === 1 && o[0].far === 1 && o[0].h > 0 && Number.isFinite(o[0].vz) && Number.isFinite(o[0].age), o.length, JSON.stringify(o.map(z => [z.h, z.how, z.vz]))); }
  await wait(1600);
  const theirs = () => b.w.zones.filter(z => z.k === 'bbbomb').length, booms = P => cnt(P, 'L', 'show:bbboom') + cnt(P, 'S', 'show:bbboom');
  ok('the ball goes off where it lands and lies there, once on each page', bombs() === 1 && theirs() === 1 && booms(A) === 1 && cnt(B, 'S', 'show:bbboom') === 1, bombs(), theirs(), A.ev.filter(e => /bb/.test(e[1])).map(e => e[0] + e[1]).join(' '));
  a.cmd({ k: 'q', x: a.me.x, y: a.me.y }); await wait(900);
  ok('Q again calls it back into his hand, on both pages', bombs() === 0 && theirs() === 0 && cnt(A, 'L', 'show:bbcatch') + cnt(A, 'S', 'show:bbcatch') === 1, bombs(), theirs());
  await wait(1500); A.ev.length = B.ev.length = 0; hp = b.me.hp;
  /* wound up, a throw at the enemy, and let go: the bat catches it as it leaves */
  a.cmd({ k: 'w', x: b.me.x, y: b.me.y }); await wait(650); a.cmd({ k: 'q', x: b.me.x, y: b.me.y }); await wait(50); a.cmd({ k: 'w', x: b.me.x, y: b.me.y }); await wait(150);
  ok('the hit is on his own page at once', a.me.bbLast && a.me.bbLast.hard === 1 && cnt(A, 'L', 'show:bbhit') === 1 && !cnt(A, 'S', 'show:bbhit'), a.me.bbLast && a.me.bbLast.hard, A.ev.filter(e => /bb/.test(e[1])).join(' '));
  await wait(1200);
  ok('it hurts the enemy and lies there for both', b.me.hp < hp && bombs() === 1 && theirs() === 1, hp | 0, b.me.hp | 0, bombs(), theirs());
  a.cmd({ k: 'q', x: a.me.x, y: a.me.y }); await wait(1200);
  ok('no bomb left hanging', bombs() === 0, bombs());
  ok('no broken numbers', !A.nan && !B.nan);
  srv.kill();
  process.exit(0);
})();
