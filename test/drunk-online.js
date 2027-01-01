// Drunk over a slow line: she, her friend and her enemy all see the same thing
const { ok, wait, up, until, online } = require('./lib.js'), { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'drunk');
  await until(() => A.code);
  const B = player('Foe', 'eon', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  const F = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 2);
  A.L.send({ k: 'room', mode: 'practice' }); // there numbers can change during the match
  A.L.send({ k: 'tune', all: { 'CHAMPS.drunk.cdx.r': 0, 'CHAMPS.drunk.kit.rLast': 1.5 } }); // R twice, and a short poison
  A.L.send({ k: 'start' });
  await started(A, B);
  await started(A, F);
  await wait(300);
  const a = A.M, b = B.M, f = F.M, px = -1100, py = 2130;
  const put = (P, x) => P.L.send({ k: 'hack', x: px + x, y: py });
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === 'show:' + k).length;
  put(A, 0); put(B, 250); put(F, -200);
  await wait(700);
  const on = (M, team, me) => M.w.champs.find(u => u.key === { a: 'drunk', b: 'eon', f: 'clobber' }[me]);
  for (let i = 0; i < 30; i++) for (const k of ['r', 'q', 'w', 'e']) if (a.w.canRank(a.me, k)) { a.cmd({ k: 'rank', a: k }); await wait(8); }
  for (const M of [a, b, f]) M.cmd({ k: 'stop' });
  await wait(300);

  const rate = f.w.rate(f.me);
  a.cmd({ k: 'w', x: px - 200, y: py });
  await until(() => f.me.pep > 0 && on(a, 0, 'f').pep > 0, 3000);
  ok('W: the friend has it on their own page too', f.me.pep > 0 && f.w.rate(f.me) > rate * 1.3 && f.me.buffs.zip > 0 && f.me.shield > 0);
  await wait(300);
  ok('and it shows once to everybody', cnt(A, 'L', 'drunkw') === 1 && !cnt(A, 'S', 'drunkw') && cnt(F, 'S', 'drunkw') === 1);
  await until(() => f.me.slow > 0, 6000);
  ok('then the hangover', f.me.slow > 0 && !(f.me.pep > 0));

  a.cmd({ k: 'q', x: px - 600, y: py });
  await until(() => a.me.force > 0 && cnt(A, 'S', 'drunkheal') > 0, 3000);
  ok('Q reaches the friend and she gets faster', a.me.force === 1 && cnt(A, 'S', 'drunkheal') === 1);
  await wait(2600);
  ok('one wave on every screen, and it goes away', ![a, b, f].some(M => [...M.w.shots, ...M.w.rshots].some(s => s.k === 'booze')));

  const n = a.w.map.nav, open = (x, y) => { const c = Math.floor((y - n.oy) / n.D) * n.W + Math.floor((x - n.ox) / n.D); return n.clr[c] >= 1 && !n.block[c]; };
  let way = 1, len = 0; // toward the closer wall, up or down
  for (let d = 40; d < 700 && !len; d += 5) for (const s of [-1, 1]) if (!len && !open(a.me.x, a.me.y + s * d)) { way = s; len = d; }
  await until(() => !(a.me.cd.q > 0), 9000);
  const turns = () => [cnt(A, 'L', 'drunkbounce'), cnt(A, 'S', 'drunkbounce'), cnt(F, 'S', 'drunkbounce')], had = turns(); // the Q before may have met a wall too
  a.cmd({ k: 'q', x: a.me.x, y: a.me.y + way * 300 });
  await wait(2900);
  const now = turns().map((v, i) => v - had[i]);
  ok('Q off a wall: it bounces once on her page and once on everybody else\'s', len > 0 && now.join() === '1,0,1', len, now.join());

  const fast = b.w.rate(b.me), was = cnt(B, 'S', 'drunkw');
  await until(() => !(a.me.cd.w > 0), 15000);
  a.cmd({ k: 'w', x: b.me.x, y: b.me.y });
  await until(() => b.me.dull > 0 && cnt(B, 'S', 'drunkw') > was, 3000);
  ok('W on the enemy: slower on their own page, shown once', b.me.dull > 0 && b.me.slow > 0 && b.w.rate(b.me) < fast * .85 && cnt(B, 'S', 'drunkw') === was + 1 && cnt(A, 'L', 'drunkw') === 2 && !cnt(A, 'S', 'drunkw'));
  await until(() => !(b.me.slow > 0), 6000);

  let hp = b.me.hp, x = b.me.x;
  b.stats.big = 0;
  a.cmd({ k: 'e', x: px + 250, y: py });
  await wait(550);
  ok('E pushes the enemy back, and their page agrees', b.me.hp < hp && b.me.x > x + 300 && b.stats.big < 60, (b.me.x - x) | 0, b.stats.big.toFixed(0));
  x = b.me.x;
  b.stats.big = 0;
  ok('her page knows she can press it again', a.w.again(a.me, 'e') > 0, a.w.again(a.me, 'e'));
  a.cmd({ k: 'e', x: px + 250, y: py });
  await wait(700);
  ok('and it pulls them back on both pages (a minion in the way comes too)', b.me.x < x - 300 && b.stats.big < 60 && Math.abs(on(a, 1, 'b').x - b.me.x) < 25 && cnt(B, 'S', 'drunkreel') > 0 && cnt(A, 'L', 'drunkhook') === 1 && !cnt(A, 'S', 'drunkhook') && !(a.w.again(a.me, 'e') > 0), (x - b.me.x) | 0, b.stats.big.toFixed(0), on(a, 1, 'b').x - b.me.x | 0, cnt(B, 'S', 'drunkreel'), a.w.again(a.me, 'e'), cnt(A, 'L', 'drunkhook'), cnt(A, 'S', 'drunkhook'));

  put(B, 250); // back to her, for R
  await wait(400);
  hp = b.me.hp;
  a.cmd({ k: 'r', x: px, y: py });
  await wait(2200);
  ok('R poisons them on both screens, without ropes', b.me.hp < hp && [A, B].every(P => cnt(P, 'S', 'drunkpoison') === 1) && !cnt(B, 'S', 'drunktie'), hp - b.me.hp);
  A.L.send({ k: 'tune', set: { 'CHAMPS.drunk.kit.rKind': 1 } });
  await until(() => a.me.def.kit.rKind === 1, 3000);
  hp = b.me.hp;
  a.cmd({ k: 'r', x: px, y: py });
  await until(() => b.me.slow > 0, 3000);
  ok('R ties them: slowed, and a rope for both', b.me.slow > 0 && cnt(B, 'S', 'drunktie') === 1);
  await wait(2700);
  const gap = Math.hypot(a.me.x - b.me.x, a.me.y - b.me.y);
  ok('and yanks them in on both screens', b.me.hp < hp && gap < 220 && Math.hypot(on(a, 1, 'b').x - b.me.x, on(a, 1, 'b').y - b.me.y) < 20 && cnt(A, 'S', 'drunkyank') === 1, gap | 0);
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
