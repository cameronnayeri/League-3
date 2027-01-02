/* Jerry's new Q over a slow line: his own page shows it at once, it turns to the cursor on both pages the same way, and nothing flies twice */
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
const ID = 'CHAMPS.smokey.kit.vKind', Y = -2130, X = -400;
(async () => {
  await up(server);
  const A = player('Cam', 'smokey');
  await until(() => A.code);
  const B = player('Foe', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' });
  A.L.send({ k: 'team', v: 0 });
  B.L.send({ k: 'team', v: 1 });
  await until(() => new Set(A.lobby.all.map(p => p.team)).size === 2, 5000);
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M, b = B.M;
  A.L.send({ k: 'tune', set: { [ID]: 2 } });
  for (const M of [a, b]) M.tune({ set: { [ID]: 2 } }); // game.js does this when the server says so
  A.L.send({ k: 'pt', a: 'level', n: 18 });
  /* throws it straight on, walks back, and points at [ax, ay] from 0.35 s on, like game.js does: every 30 ms while u.swing is set */
  const go = async (bx, by, ax, ay) => {
    A.L.send({ k: 'hack', x: X, y: Y }); B.L.send({ k: 'hack', x: X + bx, y: Y + by });
    await wait(700); await until(() => a.me.rank.q > 0 && !(a.me.cd.q > 0), 15000);
    A.ev.length = B.ev.length = 0;
    const most = { A: [0, 0], B: [0, 0] }, way = { A: null, B: null }, hp = b.me.hp, t0 = performance.now();
    a.cmd({ k: 'q', x: X + 900, y: Y });
    let walked = 0, aimed = 0, first = 0; const both = { A: 0, B: 0 }; let lit = 0;
    while (performance.now() - t0 < 1700) {
      const t = performance.now() - t0;
      if (t > 350 && !walked) { walked = 1; a.cmd({ k: 'move', x: X - 250, y: Y }); }
      if (a.me.swing && t - aimed > 30) { aimed = t; a.cmd({ k: 'aim', x: X + (t > 350 ? ax : 900), y: Y + (t > 350 ? ay : 0) }); }
      for (const [n, M] of [['A', a], ['B', b]]) {
        const l = [...M.w.shots, ...M.w.rshots];
        if (l.some(s => s.k === 'jerryqoil') && l.some(s => s.k === 'jerryqfire')) both[n]++;
        ['jerryqoil', 'jerryqfire'].forEach((k, i) => { const q = l.filter(s => s.k === k); most[n][i] = Math.max(most[n][i], q.length); if (i && q[0]) way[n] = [q[0].dx, q[0].dy]; });
        const oil = n === 'B' && l.find(s => s.k === 'jerryqoil'); if (oil) lit = oil.x; // the last spot the other page saw it as oil
      }
      if (!first && a.w.shots.some(s => s.k === 'jerryqoil')) first = t;
      await wait(8);
    }
    const n = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length;
    return { both, lit, most, way, first, lost: hp - b.me.hp, n: s => [n(A, s), n(B, s)].join() };
  };
  let r = await go(450, 380, 450, 380);
  ok('it leaves his hand on his own page without waiting for the server', r.first > 0 && r.first < 300, r.first | 0);
  ok('one oil and one fire on each page, never two', r.most.A.join() === '1,1' && r.most.B.join() === '1,1', JSON.stringify(r.most));
  ok('each event once on each page', ['jerryqthrow', 'jerryqlit', 'jerryqboom'].every(s => r.n(s) === '1,1'), r.n('jerryqthrow'), r.n('jerryqlit'), r.n('jerryqboom'));
  const turn = Math.abs(Math.atan2(r.way.A[1], r.way.A[0]) - Math.atan2(r.way.B[1], r.way.B[0])) * 57.3;
  ok('it turned up to the cursor, the same way on both', r.way.A[1] > .9 && turn < 4, turn.toFixed(1) + ' degrees apart');
  ok('and hurt whoever stood there', r.lost > 50, r.lost | 0);
  ok('nothing is left over', !a.me.swing && !a.w.shots.length && !a.w.rshots.length);
  r = await go(300, 0, 900, 0);
  ok('the oil hits somebody: no fire on either page', r.most.A[1] === 0 && r.most.B[1] === 0 && r.n('jerryqhit') === '1,1' && r.n('jerryqboom') === '0,0', JSON.stringify(r.most), r.n('jerryqhit'), r.n('jerryqboom'));
  /* burning ground on the way, from his own W: the server lights the oil early, his page only hears of it */
  A.L.send({ k: 'tune', set: { 'CHAMPS.smokey.kit.wStay': 5 } });
  A.L.send({ k: 'hack', x: X, y: Y }); B.L.send({ k: 'hack', x: X + 900, y: Y + 500 });
  await wait(500);
  a.cmd({ k: 'w', x: X + 420, y: Y });
  await wait(1500);
  r = await go(900, 500, 900, 0);
  ok('fire on the way lights it early: still one oil and one fire on each page', r.most.A.join() === '1,1' && r.most.B.join() === '1,1' && r.both.A === 0, JSON.stringify(r.most), 'pictures with both', r.both.A, r.both.B);
  ok('it lit before its usual spot', r.lit < X + 350, Math.round(r.lit - X), 'events', r.n('jerryqlit'), r.n('jerryqboom'));
  ok('and each event comes once', r.n('jerryqlit') === '1,1' && r.n('jerryqboom') === '1,1');
  /* the way that waits: thrown, left there, and lit by a second press that goes over the slow line */
  A.L.send({ k: 'tune', set: { 'CHAMPS.smokey.kit.qMode': 3, 'CHAMPS.smokey.kit.wStay': 1 } }); for (const M of [a, b]) M.tune({ set: { 'CHAMPS.smokey.kit.qMode': 3 } });
  for (const [when, name] of [[450, 'while it still moves'], [1600, 'once it lies there']]) {
    B.L.send({ k: 'pt', a: 'refill' }); A.L.send({ k: 'hack', x: X, y: Y }); B.L.send({ k: 'hack', x: X + 500, y: Y + 500 });
    await wait(900); await until(() => !(a.me.cd.q > 0), 15000); A.ev.length = B.ev.length = 0;
    const look = (M, k) => [...M.w.shots, ...M.w.rshots].filter(s => s.k === k), hp = b.me.hp, most = { A: [0, 0], B: [0, 0] }, way = {}; let pressed = 0, spot = null, quick = 0;
    a.cmd({ k: 'q', x: X + 500, y: Y }); const t0 = performance.now();
    while (performance.now() - t0 < when + 1000) { const t = performance.now() - t0;
      if (t > when && !pressed) { pressed = t; spot = [look(a, 'jerryqoil')[0], look(b, 'jerryqoil')[0]].map(s => s && Math.round(s.x - X)); a.cmd({ k: 'q', x: X + 500, y: when > 1000 ? Y + 500 : Y - 500 }); } // the first time away from B, or there is nobody left to hit
      for (const [n, M] of [['A', a], ['B', b]]) ['jerryqoil', 'jerryqfire'].forEach((k, i) => { const l = look(M, k); most[n][i] = Math.max(most[n][i], l.length); if (i && l[0]) { way[n] = Math.atan2(l[0].dy, l[0].dx) * 57.3; if (n === 'A' && !quick) quick = t - pressed; } });
      await wait(8); }
    const n = s => [A, B].map(P => P.ev.filter(e => e[1] === 'show:' + s).length).join();
    ok('waits, lit ' + name + ': one oil and one fire on each page', most.A.join() === '1,1' && most.B.join() === '1,1', JSON.stringify(most), 'oil at', spot.join());
    ok('his own page lights it at once', quick < 70, quick | 0);
    ok('each event once, the same way on both pages', ['jerryqthrow', 'jerryqlit', 'jerryqboom'].every(s => n(s) === '1,1') && Math.abs(way.A - way.B) < 12, n('jerryqlit'), n('jerryqboom'), (way.A - way.B).toFixed(1) + ' degrees apart');
    if (when > 1000) ok('and it hurts', hp - b.me.hp > 50, hp - b.me.hp | 0);
    ok('Q is not open any more', !(a.w.again(a.me, 'q') > 0) && a.me.cd.q > 0, a.me.cd.q.toFixed(1));
  }
  ok('no broken numbers', !A.nan && !B.nan);
  srv.kill();
  process.exit(process.exitCode || 0);
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
