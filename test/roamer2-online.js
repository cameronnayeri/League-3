// Roamer's second kit over a slow line: a friend takes his lantern, and both screens agree about the pull and the two slams
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
const ID = 'CHAMPS.roamer.kit.vKind';
(async () => {
  await up(server);
  const A = player('Cam', 'roamer');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' }); // there numbers can change during the match
  B.L.send({ k: 'team', v: 0 });
  await until(() => A.lobby.all.every(p => p.team === 0), 5000);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M;
  const b = B.M;
  ok('both are on one side', a.w.champs.filter(u => u.team === 0).length === 2, a.w.champs.map(u => u.key + u.team).join(' '));

  A.L.send({ k: 'tune', set: { [ID]: 2 } });
  for (const M of [a, b]) M.tune({ set: { [ID]: 2 } }); // game.js does this when the server says so
  const Y = 2130;
  const cnt = (P, w, s) => P.ev.filter(e => e[0] === w && e[1] === 'show:' + s).length;
  const of = (M, k) => M.w.zones.filter(z => z.k === k && !z.done).length;
  const roam = () => b.w.champs.find(u => u !== b.me && u.key === 'roamer');
  const pal = () => a.w.champs.find(u => u !== a.me && u.key === 'clobber');
  const put = async (x, y, x2, y2) => {
    A.L.send({ k: 'hack', x, y });
    B.L.send({ k: 'hack', x: x2, y: y2 });
    await wait(700);
    a.cmd({ k: 'stop' });
    b.cmd({ k: 'stop' });
    await wait(300);
    A.ev.length = B.ev.length = 0;
    a.stats.big = b.stats.big = 0;
  };
  /* watches how the friend moves on their own page until the time is up: the way to him must only get shorter */
  const watch = async ms => {
    const t0 = Date.now();
    let back = 0;
    let jump = 0;
    let air = 0;
    let best = 1e9;
    let last = null;
    while (Date.now() - t0 < ms) {
      const x = b.me.x + b.off.x;
      const y = b.me.y + b.off.y;
      const d = Math.hypot(x - a.me.x, y - a.me.y);
      best = Math.min(best, d);
      back = Math.max(back, d - best);
      const t = performance.now();
      if (last) jump = Math.max(jump, Math.hypot(x - last.x, y - last.y) - (t - last.t) * 1.7);
      last = { x, y, t };
      if (b.me.leap) air++;
      await wait(8);
    }
    return { back, jump, air };
  };

  /* ---------- E, from within reach ---------- */
  await put(-900, Y, 0, Y);
  ok('his E is learned', a.me.rank.e > 0);
  a.cmd({ k: 'e', x: -150, y: Y });
  await wait(600);
  ok('the lantern lies on both screens', of(a, 'lantern') === 1 && of(b, 'lantern') === 1, of(a, 'lantern'), of(b, 'lantern'));
  ok('thrown once for each', cnt(A, 'L', 'roamlamp') === 1 && !cnt(A, 'S', 'roamlamp') && cnt(B, 'S', 'roamlamp') === 1 && !cnt(B, 'L', 'roamlamp'));
  ok('the friend finds it with a click near it', !!b.w.lampAt(b.me, { x: -100, y: Y + 40 }, 130) && !a.w.lampAt(a.me, { x: -150, y: Y }, 130));
  b.cmd({ k: 'grab', x: -150, y: Y });
  await wait(40);
  ok('the pull starts at once on their own page', !!b.me.leap);
  let m = await watch(1100);
  ok('it is smooth there: no jump back', m.air > 3 && m.back < 60 && m.jump < 60 && b.stats.big < 60, 'back', m.back.toFixed(0), 'jump', m.jump.toFixed(0), 'biggest fix', b.stats.big.toFixed(0));
  const d = Math.hypot(b.me.x - a.me.x, b.me.y - a.me.y);
  ok('they end beside him', d < 170 && b.me.x > a.me.x, d.toFixed(0));
  ok('and both screens show the same spot', Math.hypot(pal().x - b.me.x, pal().y - b.me.y) < 12, Math.hypot(pal().x - b.me.x, pal().y - b.me.y).toFixed(1));
  ok('the shield is there', b.me.shield > 100 && pal().shield > 100, b.me.shield, pal().shield);
  ok('taken once for each', cnt(A, 'S', 'roamtake') + cnt(A, 'L', 'roamtake') === 1 && cnt(B, 'S', 'roamtake') + cnt(B, 'L', 'roamtake') === 1);
  ok('the lantern is gone on both, without going out', !of(a, 'lantern') && !of(b, 'lantern') && !cnt(A, 'L', 'roamlost') && !cnt(A, 'S', 'roamlost') && !cnt(B, 'S', 'roamlost'));

  /* ---------- from further off, while he walks ---------- */
  await until(() => !(a.me.cd.e > 0), 18000);
  await put(-900, Y, 500, Y);
  a.cmd({ k: 'e', x: -100, y: Y });
  await wait(550);
  b.cmd({ k: 'grab', x: -100, y: Y });
  a.cmd({ k: 'move', x: -1200, y: Y });
  await wait(100);
  ok('from further off they walk to it', !b.me.leap && b.me.x < 500);
  await until(() => b.me.leap, 3000);
  m = await watch(1200);
  ok('then the pull is smooth too, though he walks', m.air > 3 && m.back < 60 && m.jump < 60 && b.stats.big < 60, 'back', m.back.toFixed(0), 'jump', m.jump.toFixed(0), 'biggest fix', b.stats.big.toFixed(0));
  await wait(300);
  ok('same spot on both again', cnt(B, 'S', 'roamtake') === 1 && Math.hypot(pal().x - b.me.x, pal().y - b.me.y) < 12 && Math.hypot(roam().x - a.me.x, roam().y - a.me.y) < 12);

  /* ---------- W, seen by both ---------- */
  await put(-900, Y, 500, Y);
  await until(() => !(a.me.cd.w > 0), 14000);
  a.cmd({ k: 'w', x: -500, y: Y });
  await wait(500);
  ok('the spot of the second slam is marked once on both', of(a, 'roampit') === 1 && of(b, 'roampit') === 1, of(a, 'roampit'), of(b, 'roampit'));
  await wait(1300);
  ok('two slams for him and two for his friend, none twice', cnt(A, 'L', 'roamquake') + cnt(A, 'S', 'roamquake') === 2 && cnt(B, 'S', 'roamquake') === 2, cnt(A, 'L', 'roamquake'), cnt(A, 'S', 'roamquake'), cnt(B, 'S', 'roamquake'));
  ok('the mark is gone', !of(a, 'roampit') && !of(b, 'roampit'));
  ok('no broken numbers', !A.nan && !B.nan);

  srv.kill();
  process.exit(0);
})();
