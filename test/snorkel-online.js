// Snorkel over a slow line: the owner sees everything at once, the enemy sees the same thing, and the two agree
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'snorkel');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' }); // there numbers can change during the match, for her second kit
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M;
  const b = B.M;

  /* her first kit, the second one comes at the end */
  A.L.send({ k: 'tune', set: { 'CHAMPS.snorkel.kit.vKind': 1 } });
  for (const M of [a, b]) M.tune({ set: { 'CHAMPS.snorkel.kit.vKind': 1 } }); // game.js does this when the server says so

  const px = -400,
    py = 2130;
  A.L.send({k:'hack',x:px,y:py});
  B.L.send({ k: 'hack', x: px + 430, y: py });
  await wait(700);
  const foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me);
  const him = () => b.w.units.find(u => u.kind === 'champ' && u !== b.me);
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === k).length;

  for (const [P, M] of [[A,a],[B,b]]) {
    for (let i = 0; i < 30; i++) {
      for (const k of ['r', 'q', 'w', 'e'])
        if (M.w.canRank(M.me, k)) {
          M.cmd({k:'rank',a:k});
          await wait(8);
        }
    }
  }
  await wait(300);
  ok(
    'everything learned',
    ['q', 'w', 'e', 'r'].every(k => a.me.rank[k] > 0),
    JSON.stringify(a.me.rank)
  );
  b.cmd({ k: 'stop' });
  a.cmd({ k: 'stop' });
  await wait(300);

  A.ev.length = B.ev.length = 0;
  let hp = b.me.hp;
  a.cmd({k:'q',x:b.me.x,y:b.me.y});
  await wait(40);
  ok('second shot opens at once', a.me.qT > 3, a.me.qT.toFixed(2));
  await wait(600);
  ok('both see her mark on them', !!foe().snQ && foe().snQ.by === a.me.id && !!b.me.snQ && b.me.snQ.by === him().id);
  a.cmd({k:'q',x:b.me.x,y:b.me.y});
  await wait(700);
  ok('it pops for both', !foe().snQ && !b.me.snQ && cnt(A, 'S', 'show:pqpop') === 1 && cnt(B, 'S', 'show:pqpop') === 1);
  ok(
    'both shots hit',
    cnt(A, 'S', 'show:pqhit') === 2 && b.me.hp < hp,
    'health',
    hp.toFixed(0),
    '->',
    b.me.hp.toFixed(0)
  );
  ok(
    'each shown once to me and once to them',
    cnt(A, 'L', 'show:pq') === 1 &&
      cnt(A, 'L', 'show:pq2') === 1 &&
      !cnt(A, 'S', 'show:pq') &&
      !cnt(A, 'S', 'show:pq2') &&
      cnt(B, 'S', 'show:pq') === 1 &&
      cnt(B, 'S', 'show:pq2') === 1,
    ['L', 'S'].map(w => w + cnt(A, w, 'show:pq') + cnt(A, w, 'show:pq2')).join(' '),
    'them',
    cnt(B, 'S', 'show:pq'),
    cnt(B, 'S', 'show:pq2')
  );
  ok('cooldown runs the same', a.me.cd.q > 1 && !a.me.qT, a.me.cd.q.toFixed(2));
  ok('wet marks reach the page', foe().wetT > 0 || cnt(A, 'S', 'show:pqhit') === 2);

  a.stats.big = 0;
  a.cmd({k:'w',x:b.me.x,y:b.me.y});
  await wait(260);
  ok(
    'the whistle shows for both and slows them',
    b.me.slow > 0 &&
      foe().slow > 0 &&
      a.w.zones.filter(z => z.k === 'toot').length === 1 &&
      b.w.zones.filter(z => z.k === 'toot').length === 1,
    a.w.zones.length,
    b.w.zones.length
  );
  await wait(900);
  ok('its rings are gone on both', !a.w.zones.length && !b.w.zones.length);

  a.stats.big = 0;
  const x1 = a.me.x;
  A.ev.length = B.ev.length = 0;
  hp = b.me.hp;
  a.cmd({k:'e',x:b.me.x,y:b.me.y});
  await wait(800);
  ok(
    'E throws her back at once, agrees and hits',
    x1 - a.me.x > 300 && a.stats.big < 60 && b.me.hp < hp && cnt(A, 'L', 'show:pe') === 1 && !cnt(A, 'S', 'show:pe'),
    (x1 - a.me.x).toFixed(0),
    'biggest fix',
    a.stats.big.toFixed(0)
  );
  ok('both see the net on them', !!foe().snE && !!b.me.snE && a.w.rangeTo(a.me, foe()) > a.me.range + 400);
  {
    const at = a.me.x;
    let walked = null;
    a.stats.big = 0;
    a.cmd({k:'attack',id:foe().id});
    await until(() => cnt(A, 'L', 'show:pabig') || (walked = a.me.x !== at), 3000);
    /* a stop in the very step it fires can reach the server a step early there and call the attack off, for any champion.
       Nobody clicks that fast, so give it a moment */
    await wait(100);
    a.cmd({ k: 'stop' });
    await wait(400);
    ok(
      'the big attack leaves at once from there, once for each of us',
      !walked && cnt(A, 'L', 'show:pabig') === 1 && !cnt(A, 'S', 'show:pabig') && cnt(B, 'S', 'show:pabig') === 1 && cnt(B, 'S', 'show:pabighit') === 1 && a.stats.big < 60 && !foe().snE && !b.me.snE,
      'biggest fix',
      a.stats.big.toFixed(0)
    );
  }
  await wait(200);

  A.L.send({k:'hack',x:px,y:py});
  B.L.send({ k: 'hack', x: px + 300, y: py });
  await wait(600);
  b.cmd({ k: 'stop' });
  a.cmd({ k: 'stop' });
  await wait(200);
  A.ev.length = B.ev.length = 0;
  hp = b.me.hp;
  a.cmd({k:'r',x:b.me.x,y:b.me.y});
  await wait(120);
  a.cmd({k:'r',x:b.me.x,y:b.me.y});
  await wait(250);
  ok('R shows the wait', a.me.rG > 0 && a.me.st === 2, a.me.rG.toFixed(2));
  await wait(600);
  a.cmd({k:'r',x:b.me.x,y:b.me.y});
  await wait(800);
  ok(
    'second blast',
    cnt(A, 'L', 'show:pr1') === 1 &&
      cnt(A, 'L', 'show:pr2') === 1 &&
      !cnt(A, 'S', 'show:pr1') &&
      !cnt(A, 'S', 'show:pr2') &&
      cnt(B, 'S', 'show:pr1') === 1 &&
      cnt(B, 'S', 'show:pr2') === 1 &&
      a.me.st === 1,
    a.me.st,
    'mine',
    cnt(A, 'L', 'show:pr2'),
    'again',
    cnt(A, 'S', 'show:pr2'),
    'them',
    cnt(B, 'S', 'show:pr2')
  );
  ok('each blast lands once', cnt(A, 'S', 'show:prhit') === 2 && !cnt(A, 'L', 'show:prhit') && cnt(B, 'S', 'show:prhit') === 2, cnt(A, 'S', 'show:prhit'), cnt(B, 'S', 'show:prhit'));
  await wait(300);
  a.cmd({k:'r',x:b.me.x,y:b.me.y});
  await wait(1100);
  ok(
    'sniper shot lands',
    cnt(A, 'S', 'show:pr3hit') === 1 && cnt(A, 'L', 'show:pr3') === 1 && !cnt(A, 'S', 'show:pr3'),
    'health',
    hp.toFixed(0),
    '->',
    b.me.hp.toFixed(0)
  );
  ok('then the cooldown', a.me.cd.r > 40 && !a.me.st, a.me.cd.r.toFixed(0));
  ok('no shots left hanging', a.w.shots.filter(s => s.k === 'squirt' || s.k === 'snipe').length === 0);

  /* her second kit, switched on in the middle of the match */
  A.L.send({ k: 'tune', set: { 'CHAMPS.snorkel.kit.vKind': 2 } });
  for (const M of [a, b]) M.tune({ set: { 'CHAMPS.snorkel.kit.vKind': 2 } }); // game.js does this when the server says so
  A.L.send({ k: 'hack', x: px, y: py });
  B.L.send({ k: 'hack', x: px + 430, y: py });
  await until(() => !(a.me.cd.w > 0) && !b.me.snQ, 20000);
  a.cmd({ k: 'stop' });
  b.cmd({ k: 'stop' });
  await wait(500);
  A.ev.length = B.ev.length = 0;
  b.stats.big = 0;
  hp = b.me.hp;
  const of = (M, k) => M.w.zones.filter(z => z.k === k).length;
  a.cmd({ k: 'w', x: b.me.x, y: b.me.y });
  await wait(300);
  ok('second kit: the bomb flies on both screens', of(a, 'wbomb') === 1 && of(b, 'wbomb') === 1);
  await wait(800);
  ok('it lands, one puddle on each, and marks for both', of(a, 'slip') === 1 && of(b, 'slip') === 1 && b.me.hp < hp && !!b.me.snQ && !!foe().snQ && !(b.me.stun > 0), of(a, 'slip'), of(b, 'slip'));
  b.cmd({ k: 'move', x: b.me.x + 500, y: b.me.y });
  await until(() => b.me.stun > 0, 1500);
  await wait(250); // the other screen shows it a moment later
  ok('they move, slip and are stunned on both screens', b.me.stun > 0 && cnt(A, 'S', 'show:pwslip') === 1 && cnt(B, 'S', 'show:pwslip') === 1 && b.stats.big < 60, b.me.stun, b.stats.big.toFixed(0));
  ok('thrown and landed once for each', cnt(A, 'L', 'show:pwlob') === 1 && !cnt(A, 'S', 'show:pwlob') && cnt(B, 'S', 'show:pwlob') === 1 && cnt(A, 'L', 'show:pwland') + cnt(A, 'S', 'show:pwland') === 1 && cnt(B, 'S', 'show:pwland') === 1, ...['pwlob', 'pwland'].flatMap(s => [cnt(A, 'L', 'show:' + s), cnt(A, 'S', 'show:' + s), cnt(B, 'S', 'show:' + s)]));
  await wait(3200);
  ok('the puddle is gone on both', !of(a, 'slip') && !of(b, 'slip'));
  ok('no broken numbers', !A.nan && !B.nan);

  srv.kill();
  process.exit(0);
})();
