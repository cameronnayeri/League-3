const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'eon');
  await until(() => A.code);
  const B = player('Friend', process.argv[4] || 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  console.log('room', A.code, '| lobby', A.lobby.all.map(p => p.name + ':' + p.team + ':' + p.champ).join(' '));
  A.L.send({ k: 'map', key: 'city' });
  await wait(300); /* the walks below are for the City map; a new room starts on the Train map */
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);

  const a = A.M;
  const b = B.M;
  console.log(
    'ready',
    a.ready,
    b.ready,
    '| A team side',
    a.me.team,
    'B sees self as',
    b.me.team,
    '| buildings mine left?',
    a.w.units.filter(u => u.kind === 'building' && u.team === 0)[0].x < 0,
    b.w.units.filter(u => u.kind === 'building' && u.team === 0)[0].x > 0
  );

  a.cmd({k:'rank',a:'q'});
  b.cmd({k:'rank',a:'q'});
  await wait(200);
  ok('levels Q through the server', a.me.rank.q === 1 && a.me.pts === 0);

  const x0 = a.me.x;
  const y0 = a.me.y;
  const t0 = performance.now();
  a.cmd({ k: 'move', x: x0 + 900, y: y0 + 100 });
  let f = 0;
  while (!f && performance.now() - t0 < 500) {
    await wait(2);
    if (Math.hypot(a.me.x - x0, a.me.y - y0) > 2) f = performance.now() - t0;
  }
  ok('my champion moves before the server answers', f && f < 40, f.toFixed(0) + ' ms, ping', A.L.rtt.toFixed(0));
  // wander and tumble for a while, the way a player spams clicks
  a.stats.fix = a.stats.fixes = 0;
  a.stats.big = 0;
  const s0 = a.stats.snaps;
  for (let i = 0; i < 40; i++) {
    a.cmd({ k: 'move', x: x0 + 500 + Math.cos(i * .9) * 450, y: y0 + Math.sin(i * 1.7) * 400 });
    if (i % 9 === 4) a.cmd({ k: 'q', x: x0 + Math.cos(i) * 600, y: y0 + Math.sin(i) * 600 });
    await wait(110);
  }

  ok(
    'corrections while spamming clicks',
    a.stats.fix / (a.stats.snaps - s0) < 4,
    'average',
    (a.stats.fix / (a.stats.snaps - s0)).toFixed(2),
    'units per picture, biggest',
    a.stats.big.toFixed(0),
    ', visible jumps',
    A.jump
  );
  console.log(
    '     pictures per second',
    ((a.stats.snaps - s0) / 4.4).toFixed(0),
    '| others drawn',
    a.stats.delay.toFixed(0),
    'ms behind | jitter',
    a.stats.jit.toFixed(1),
    '| KB/s',
    (a.stats.bytes / 1024 / ((performance.now() - t0) / 1000)).toFixed(1)
  );
  // walk both to the middle of the top lane and fight
  const path = async () => {
    a.cmd({k:'move',x:-400,y:2130});
    b.cmd({k:'move',x:500,y:2130});
    for (let i = 0; i < 260; i++) {
      await wait(100);
      if (Math.hypot(a.me.x + 400, a.me.y - 2130) < 60 && Math.hypot(b.me.x - 500, b.me.y - 2130) < 60) break;
    }
  };
  await path();

  ok(
    'both reached the lane',
    Math.hypot(a.me.x + 400, a.me.y - 2130) < 100 && Math.hypot(b.me.x - 500, b.me.y - 2130) < 100,
    Math.round(a.me.x),
    Math.round(a.me.y),
    '|',
    Math.round(b.me.x),
    Math.round(b.me.y)
  );
  const foe = a.w.units.find(u => u.kind === 'champ' && u !== a.me);
  ok('they see each other', !!foe && foe.team === 1, foe && foe.name);

  A.ev.length = 0;
  B.ev.length = 0;
  const hp0 = b.me.hp;
  a.stats.fix = a.stats.fixes = 0;
  const s1 = a.stats.snaps;
  for (let i = 0; i < 8; i++) {
    const e = a.w.units.find(u => u.kind === 'champ' && u !== a.me);
    if (!e) break;
    a.cmd({k:'attack',id:e.id});
    await wait(420);
    a.cmd({ k: 'move', x: a.me.x - (i % 2 ? 120 : -60), y: a.me.y + (i % 2 ? 60 : -60) });
    await wait(700);
  }

  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === k).length;
  ok(
    'my shots leave at once and only once',
    cnt(A, 'L', 'loose') >= 3 && cnt(A, 'S', 'loose') <= 1 && Math.abs(cnt(A, 'L', 'loose') - cnt(B, 'S', 'loose')) < 2,
    'shown here',
    cnt(A, 'L', 'loose'),
    'shown again by server',
    cnt(A, 'S', 'loose'),
    '| the other player saw',
    cnt(B, 'S', 'loose')
  );
  const theirs = a.w.units.find(u => u.name === 'Friend');
  ok(
    'damage arrives on both sides',
    b.me.hp < hp0 && !!theirs && Math.abs(theirs.hp - b.me.hp) < 10 && cnt(A, 'S', 'num') > 0,
    'hp',
    hp0.toFixed(0),
    '->',
    b.me.hp.toFixed(0)
  );
  ok(
    'corrections while kiting',
    a.stats.fix / (a.stats.snaps - s1) < 4,
    (a.stats.fix / (a.stats.snaps - s1)).toFixed(2)
  );
  const fa = b.w.units.find(u => u.name === 'Cam');
  ok(
    'positions agree',
    fa && Math.hypot(fa.x - a.me.x, fa.y - a.me.y) < 60,
    fa && Math.hypot(fa.x - a.me.x, fa.y - a.me.y).toFixed(0)
  );
  // fog: go home, the enemy must stop being told where you are
  A.L.send({ k: 'hack', x: a.w.map.pad0.x + 1300, y: a.w.map.pad0.y });
  await wait(400);
  a.cmd({ k: 'recall' });
  await wait(7000);
  ok('recall works over the line', Math.hypot(a.me.x - a.w.map.pad0.x, a.me.y - a.w.map.pad0.y) < 80);
  ok('and the enemy is no longer told where I am', !b.w.units.some(u => u.name === 'Cam'));

  a.cmd({k:'buy',item:'blade'}); // an item that is gone
  await wait(250);
  ok('what is not for sale cannot be bought', !a.me.items.length, a.me.items.join());
  // bad input must not hurt the server
  for (const c of [{k:'buy',item:'constructor'},{k:'move',x:'1',y:null},{k:'move',x:1e99,y:NaN},{k:'rank',a:'__proto__'},{k:'sell',slot:-1},{k:'attack',id:{}},null,5]) {
    A.L.send({s:999999,c});
  }
  A.L.send({k:'champ',v:'eon'});
  A.L.send('x');
  await wait(300);
  const t1 = a.w.t;
  await wait(500);
  ok('nonsense is ignored', a.me.gold > 0 && a.w.t > t1 && a.me.key === 'eon');
  // drop out and come back
  B.L.close();
  await wait(500);
  ok('others see a player drop', A.lobby.all.find(p => p.name === 'Friend').here === false);

  const left = a.w.t;
  await wait(300);
  ok('match keeps going without them', a.w.t > left);
  A.L.send({ k: 'stop' });
  await wait(300);
  ok('host can end it', A.lobby.on === false);
  srv.kill();
  process.exit();
})();
