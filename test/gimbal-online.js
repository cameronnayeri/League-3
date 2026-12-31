// Gimbal's W and E over a slow line: he sees both at once, the other player sees the same strip, the same swing and the
// same catch, and the two pages agree with the server
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Omie', 'gimbal');
  await until(() => A.code);
  const B = player('Friend', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'map', key: 'city' });
  await wait(300); /* made for the City map; a new room starts on the Train map */
  A.L.send({ k: 'start' });
  await started(A, B);
  await wait(300);
  const a = A.M;
  const b = B.M;

  const px = -600;
  const py = 2130;
  const foe = () => a.w.units.find(u => u.kind === 'champ' && u !== a.me);
  const him = () => b.w.units.find(u => u.kind === 'champ' && u !== b.me);
  const cnt = (P, w, k) => P.ev.filter(e => e[0] === w && e[1] === k).length;
  const tar = M => M.w.zones.find(z => z.k === 'gimbaltar');
  const go = async (x, y, x2, y2) => {
    A.L.send({k:'hack',x,y});
    B.L.send({k:'hack',x:x2,y:y2});
    await wait(600);
    a.cmd({ k: 'stop' });
    b.cmd({ k: 'stop' });
    await wait(250);
    A.ev.length = B.ev.length = 0;
    a.stats.big = b.stats.big = 0;
  };

  await go(px, py, px + 330, py + 20);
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
    ['q', 'w', 'e', 'r'].every(k => a.me.rank[k] > 0)
  );

  let hp = b.me.hp;
  let seenUp = 0;
  let seenLase = 0;
  const watch = setInterval(() => {
    const h = him();
    if (h && h.wUp) seenUp = 1;
    if (h && h.lase) seenLase = 1;
  }, 8);
  a.cmd({ k: 'move', x: a.me.x, y: py - 400 });
  await wait(120);
  a.cmd({ k: 'w', x: a.me.x + 400, y: a.me.y });
  await wait(40);
  ok('W winds up at once on his own page, while he drives', !!a.me.wUp && !a.me.cast);
  await wait(290);
  const za = tar(a);
  const y1 = a.me.y;
  ok('his page melts the street without waiting for the server', !!za);
  await wait(520);
  clearInterval(watch);
  const zb = tar(b);

  ok('the other player sees the wind up and the laser', seenUp && seenLase, seenUp, seenLase);
  ok(
    'one strip on each page, in the same place, just as long and as fast',
    zb &&
      a.w.zones.filter(z => z.k === 'gimbaltar').length === 1 &&
      b.w.zones.filter(z => z.k === 'gimbaltar').length === 1 &&
      Math.hypot(za.x - zb.x, za.y - zb.y) < 14 &&
      Math.hypot(za.fx - zb.fx, za.fy - zb.fy) < 14 &&
      za.half === zb.half &&
      Math.abs(za.v - zb.v) < 1,
    zb && [za.x - zb.x, za.y - zb.y].map(v => v.toFixed(1)).join(' ')
  );

  ok(
    'hit once, and slowed on both pages',
    hp - b.me.hp > 50 &&
      cnt(A, 'S', 'show:gimbalwhit') === 1 &&
      cnt(B, 'S', 'show:gimbalwhit') === 1 &&
      b.me.slow > 0 &&
      foe().slow > 0,
    (hp - b.me.hp).toFixed(0),
    cnt(A, 'S', 'show:gimbalwhit'),
    cnt(B, 'S', 'show:gimbalwhit'),
    b.me.slow.toFixed(3),
    foe().slow.toFixed(3)
  );
  ok(
    'he drove on and was never pulled back',
    Math.abs(a.me.y - (py - 0)) > 150 && a.stats.big < 60,
    (a.me.y - py).toFixed(0),
    'biggest fix',
    (a.stats.big || 0).toFixed(0)
  );
  ok(
    'each part shown once',
    cnt(A, 'L', 'show:gimbalw') === 1 && !cnt(A, 'S', 'show:gimbalw') && cnt(B, 'S', 'show:gimbalw') === 1
  );
  await wait(2300);
  ok('the tar is gone on both', !tar(a) && !tar(b) && !(b.me.slow > .05));

  for (const [s, name] of [[1,'left'],[-1,'right']]) {
    await go(px, py, px + 280, py);
    const t0 = Date.now();
    while (a.me.cd.e > 0 && Date.now() - t0 < 20000) await wait(100);
    await wait(400);
    hp = b.me.hp;
    const y0 = b.me.y;
    let up = 0,
      sw = 0,
      side = 0;
    const w2 = setInterval(() => {
      const h = him();
      if (h && h.eUp) {
        up = 1;
        side = h.eUp.dir;
      }
      if (h && h.sweep) sw = 1;
    }, 8);
    a.cmd({ k: 'e', x: b.me.x, y: b.me.y, a: Math.atan2(b.me.y - a.me.y, b.me.x - a.me.x), s });
    await wait(30);
    const now = !!a.me.eUp && a.me.eUp.dir === s;
    await wait(900);
    clearInterval(w2);

    ok(
      'E to the ' + name + ': at once for him, the same side for the other, one hit',
      now &&
        up &&
        sw &&
        side === s &&
        hp - b.me.hp > 50 &&
        cnt(A, 'S', 'show:gimbalehit') === 1 &&
        cnt(B, 'S', 'show:gimbalehit') === 1,
      [now, up, sw, side].join(' ')
    );
    ok(
      'and they fly that way on their own page',
      Math.sign(b.me.y - y0) === s &&
        Math.abs(b.me.y - y0) > 180 &&
        Math.hypot(b.me.x - foe().x, b.me.y - foe().y) < 25,
      (b.me.y - y0).toFixed(0)
    );
    await wait(300);
  }

  await go(px, py, px + 240, py - 85);
  {
    const t0 = Date.now();
    while ((a.me.cd.e > 0 || a.me.cd.w > 0) && Date.now() - t0 < 20000) await wait(100);
  }
  await wait(400);
  A.ev.length = B.ev.length = 0;
  a.cmd({ k: 'w', x: a.me.x + 400, y: a.me.y + 70 });
  await wait(700);
  a.cmd({ k: 'e', x: b.me.x, y: b.me.y, a: Math.atan2(b.me.y - a.me.y, b.me.x - a.me.x), s: 1 });
  let most = 0;
  for (let i = 0; i < 60; i++) {
    await wait(15);
    if (b.me.slow > 0) most = Math.max(most, b.me.slowBy);
  }
  for (let i = 0; i < 60 && (!cnt(A, 'S', 'show:gimbalcatch') || !cnt(B, 'S', 'show:gimbalcatch')); i++) await wait(15);
  const z = tar(b);
  const L = 2 * Math.hypot(z.x - z.fx, z.y - z.fy);
  const dx = (2 * (z.x - z.fx)) / L;
  const dy = (2 * (z.y - z.fy)) / L;
  const off = (b.me.y - z.fy) * dx - (b.me.x - z.fx) * dy;
  const on = (b.me.x - z.fx) * dx + (b.me.y - z.fy) * dy;

  ok(
    'W then E: stuck in the tar on both pages, with the heavy slow',
    cnt(A, 'S', 'show:gimbalcatch') === 1 &&
      cnt(B, 'S', 'show:gimbalcatch') === 1 &&
      Math.abs(off) < 112 &&
      on > -5 &&
      on < L + 5 &&
      Math.abs(most - .7) < .01,
    'off the middle',
    off.toFixed(0),
    'along',
    on.toFixed(0),
    'of',
    L.toFixed(0),
    'slow',
    most.toFixed(2),
    'seen',
    cnt(A, 'S', 'show:gimbalcatch'),
    cnt(B, 'S', 'show:gimbalcatch')
  );

  await go(px, py, px + 380, py);
  {
    const y0 = a.me.y;
    const e0 = b.me.hp;
    a.cmd({k:'r',x:b.me.x,y:b.me.y});
    let held = await until(() => a.me.sen > 5, 120);
    for (let i = 0; i < 10; i++) {
      await wait(16);
      held = held && a.me.sen > 5;
    }
    const now = held;
    await wait(200);
    const seen = him().sen > 5;
    a.cmd({ k: 'attack', id: foe().id });
    await wait(1500);
    const f = cnt(A, 'L', 'show:gimbalshot');
    const g = cnt(B, 'S', 'show:gimbalshot');
    ok(
      'R: open at once for him, seen by the other, lasers shown once each and they hurt',
      now &&
        seen &&
        f >= 2 &&
        !cnt(A, 'S', 'show:gimbalshot') &&
        Math.abs(f - g) <= 1 &&
        e0 - b.me.hp > 50 &&
        !a.w.shots.some(s => s.k === 'gimbalbolt'),
      [now, seen, f, g].join(' '),
      (e0 - b.me.hp).toFixed(0)
    );
    ok(
      'emitters the same on both pages',
      Math.abs((a.me.em || 0) - (him().em || 0)) <= 1 && a.me.em > 0,
      a.me.em,
      him().em
    );
    a.cmd({k:'q',x:b.me.x,y:b.me.y});
    await wait(60);
    const em = a.me.em;
    await wait(700);
    ok('Q in R keeps the emitters', a.me.em >= em && him().em >= em, em, a.me.em);
  }

  {
    const h = a.L;
    A.L.send({c:{k:'e',x:0,y:0,a:'x',s:9},s:1e6});
    await wait(200);
    ok('a broken E from a page does no harm', !A.nan && !B.nan && a.w.units.length > 2);
  }
  ok('no broken numbers', !A.nan && !B.nan);

  srv.kill();
  process.exit(0);
})();
