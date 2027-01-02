// Gimbal's new kit (kitNew 2) over a slow line: the other player sees the beam's line, the same sweep and the last shot,
// and his own page agrees with the server
const { ok, wait, up, until, online } = require('./lib.js');
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('One', 'gimbal');
  await until(() => A.code);
  const B = player('Two', 'clobber', A.code);
  await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'map', key: 'city' });
  A.L.send({ k: 'tune', all: { 'CHAMPS.gimbal.kit.kitNew': 2, 'CHAMPS.gimbal.cdx.r': 8, 'CHAMPS.gimbal.kit.rTime': 3 } });
  await wait(300);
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
  const go = async (x2, y2) => {
    A.L.send({ k: 'hack', x: px, y: py });
    B.L.send({ k: 'hack', x: x2, y: y2 });
    await wait(600);
    a.cmd({ k: 'stop' });
    b.cmd({ k: 'stop' });
    await until(() => !['q', 'e'].some(k => a.me.cd[k] > 0));
    await wait(250);
    A.ev.length = B.ev.length = 0;
  };
  await go(px + 380, py);
  ok('both pages have the new kit', a.me.def.kit.kitNew === 2 && b.w.num.CHAMPS.gimbal.kit.kitNew === 2);
  for (const M of [a, b]) {
    for (let i = 0; i < 30; i++) {
      for (const k of ['r', 'q', 'w', 'e']) {
        if (M.w.canRank(M.me, k)) {
          M.cmd({ k: 'rank', a: k });
          await wait(8);
        }
      }
    }
  }
  await until(() => ['q', 'w', 'e', 'r'].every(k => a.me.rank[k] > 0));
  ok('everything learned', a.me.rank.r > 0);

  const seen = {};
  const watch = setInterval(() => {
    const h = him();
    if (!h) return;
    if (h.wind && h.ovArm && h.beamA != null) seen.beam = h.beamA;
    if (h.eUp) seen.up = { ...h.eUp };
    if (h.sweep) seen.sweep = 1;
    if (h.fin) seen.fin = { ...h.fin };
    if (h.sen > 0 && h.rCh > 0) seen.charges = h.rCh;
  }, 8);

  let hp = b.me.hp;
  a.cmd({ k: 'q', x: b.me.x, y: b.me.y });
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => cnt(A, 'L', 'show:gimbalshot') > 0, 3000);
  await wait(200); // over there it may leave a step later
  a.cmd({ k: 'stop' });
  await wait(250);
  ok('Q: one beam on each page, and it hurts', cnt(A, 'L', 'show:gimbalshot') === 1 && !cnt(A, 'S', 'show:gimbalshot') && cnt(B, 'S', 'show:gimbalshot') === 1 && !a.w.shots.length && hp - b.me.hp > 40, (hp - b.me.hp).toFixed(0));
  ok('the other player saw which way it would go', seen.beam != null && Math.abs(seen.beam) < .15, seen.beam);
  ok('the emitter it lit is lit on both', a.me.em === 1 && him().em === 1);

  await go(px + 40, py + 290);
  hp = b.me.hp;
  const at = { x: a.me.x + 400, y: a.me.y };
  a.cmd({ k: 'e', ...at, ...a.w.hook(a.me).press(a.me, at) });
  await wait(30);
  ok('E winds up at once on his own page', !!a.me.eUp && a.me.eUp.dir === -1);
  await wait(900);
  ok('the other sees the same swing', seen.up && seen.sweep && seen.up.dir === -1 && Math.abs(seen.up.a0 - Math.PI / 4) < .02 && cnt(A, 'S', 'show:gimbalehit') === 1 && cnt(B, 'S', 'show:gimbalehit') === 1);
  ok(
    'they are carried onto the line and out, the same on both pages',
    hp - b.me.hp > 60 && Math.abs(b.me.y - a.me.y) < 12 && Math.abs(b.me.x - a.me.x - 493) < 25 && Math.hypot(b.me.x - foe().x, b.me.y - foe().y) < 25,
    (b.me.x - a.me.x).toFixed(0),
    (b.me.y - a.me.y).toFixed(0)
  );

  /* E, and W pressed while it still swings, at where E puts them. The mouse goes somewhere else right after: that turns nothing, on both pages */
  await go(px + 40, py + 290);
  a.cmd({ k: 'e', ...at, ...a.w.hook(a.me).press(a.me, at) });
  await wait(60);
  a.cmd({ k: 'w', x: a.me.x + 400, y: a.me.y + 20, a: .05 });
  const hold = setInterval(() => a.cmd({ k: 'aim', x: a.me.x, y: a.me.y - 400 }), 30);
  await until(() => a.w.zones.some(z => z.k === 'gimbaltar'), 2000);
  await until(() => cnt(B, 'S', 'show:gimbalw') > 0, 2000);
  await wait(500);
  clearInterval(hold);
  const strip = P => {
    const z = P.w.zones.find(z => z.k === 'gimbaltar');
    const l = z && Math.hypot(z.x - z.fx, z.y - z.fy);
    return z && { dx: (z.x - z.fx) / l, dy: (z.y - z.fy) / l, fx: z.fx, fy: z.fy };
  };
  const za = strip(a);
  const zb = strip(b);
  ok('a W pressed during E goes the way the mouse was as it was pressed, on both pages', za && zb && za.dx > .99 && Math.abs(za.dx - zb.dx) < .01 && Math.abs(za.dy - zb.dy) < .02 && Math.hypot(za.fx - zb.fx, za.fy - zb.fy) < 20, za && za.dx.toFixed(3), zb && zb.dx.toFixed(3));
  ok('and its tar caught them', cnt(B, 'S', 'show:gimbalcatch') === 1);

  /* the same while he drives, with W straight back. The page says which way it was pressed (a), and the server uses that */
  await until(() => !(a.me.cd.w > 0), 12000);
  await go(px + 40, py + 290);
  a.cmd({ k: 'move', x: a.me.x, y: a.me.y - 700 });
  await wait(100);
  a.cmd({ k: 'e', x: a.me.x + 400, y: a.me.y, ...a.w.hook(a.me).press(a.me, { x: a.me.x + 400, y: a.me.y }) });
  await wait(60);
  a.cmd({ k: 'w', x: a.me.x - 260, y: a.me.y, a: Math.PI });
  const y0 = a.me.y;
  await until(() => a.w.zones.some(z => z.k === 'gimbaltar') && b.w.zones.some(z => z.k === 'gimbaltar'), 3000);
  await wait(200);
  const qa = strip(a);
  const qb = strip(b);
  ok('pressed while he drives: the same way from where he is by then, on both pages', qa && qb && qa.dx < -.9995 && qb.dx < -.9995 && y0 - qa.fy > 20, qa && qa.dx.toFixed(4), qb && qb.dx.toFixed(4), qa && (y0 - qa.fy).toFixed(0));

  await go(px + 380, py);
  a.cmd({ k: 'r', x: b.me.x, y: b.me.y });
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => a.me.rCh >= 2, 5000);
  ok('charges on both pages', a.me.rCh >= 2 && seen.charges > 0 && Math.abs(a.me.rN - a.me.rCh) <= 1, a.me.rN, a.me.rCh, seen.charges);
  a.cmd({ k: 'r', x: b.me.x, y: b.me.y });
  await wait(30);
  ok('the last shot aims at once on his own page', !!a.me.fin && !a.me.sen);
  await wait(900);
  ok('the other saw the aim, and it leaves once on each page', seen.fin && !seen.fin.auto && Math.abs(seen.fin.a) < .1 && cnt(A, 'L', 'show:gimballast') === 1 && !cnt(A, 'S', 'show:gimballast') && cnt(B, 'S', 'show:gimballast') === 1 && !a.me.fin && !him().fin);

  /* the time runs out: only the server knows whom he hit */
  await go(px + 300, py + 200);
  await until(() => !(a.me.cd.r > 0), 9000);
  await wait(300);
  delete seen.fin;
  A.ev.length = B.ev.length = 0;
  a.cmd({ k: 'r', x: b.me.x, y: b.me.y });
  a.cmd({ k: 'attack', id: foe().id });
  await until(() => a.me.rCh >= 1, 3000);
  a.cmd({ k: 'stop' });
  let mine = null;
  await until(() => (mine = mine || (a.me.fin && { ...a.me.fin })) && cnt(A, 'S', 'show:gimballast') > 0, 6000);
  await wait(300);
  const want = Math.atan2(200, 300);
  ok('the time runs out: both see it aim at the last one he hit', mine && mine.auto && Math.abs(mine.a - want) < .05 && seen.fin && seen.fin.auto && Math.abs(seen.fin.a - want) < .05, mine && mine.a.toFixed(2), want.toFixed(2));
  ok('and it leaves once', cnt(A, 'L', 'show:gimballast') === 0 && cnt(A, 'S', 'show:gimballast') === 1 && cnt(B, 'S', 'show:gimballast') === 1 && !a.me.fin);

  /* R in the last moment, and then one the server gets too late */
  const late = async press => {
    await until(() => !(a.me.cd.r > 0), 9000);
    await wait(300);
    delete seen.fin;
    A.ev.length = B.ev.length = 0;
    a.cmd({ k: 'r', x: b.me.x, y: b.me.y });
    a.cmd({ k: 'attack', id: foe().id });
    await until(() => a.me.rCh >= 1, 3000);
    a.cmd({ k: 'stop' });
    await press();
    a.cmd({ k: 'r', x: a.me.x, y: a.me.y - 400 });
    let own = null; // the last way he saw himself aim
    await wait(30);
    await until(() => { if (a.me.fin) own = a.me.fin.a; return !a.me.fin; }, 1500);
    await until(() => cnt(B, 'S', 'show:gimballast') > 0, 3000);
    await wait(300);
    return { own, theirs: seen.fin && seen.fin.a, once: cnt(A, 'L', 'show:gimballast') + cnt(A, 'S', 'show:gimballast') === 1 && cnt(B, 'S', 'show:gimballast') === 1 && !a.me.fin };
  };
  const tick = f => new Promise(r => { const i = setInterval(() => { if (f()) { clearInterval(i); r(); } }, 2); });
  const up1 = await late(() => tick(() => a.me.sen <= .02));
  ok('R in its last moment aims at the mouse for everybody', Math.abs(up1.own + Math.PI / 2) < .05 && Math.abs(up1.theirs + Math.PI / 2) < .05 && up1.once, JSON.stringify(up1));
  const up2 = await late(async () => {
    await tick(() => a.me.fin && a.me.fin.auto && a.me.fin.t > .28);
    a.me.fin = null;
    a.me.sen = .3; // his page believes there is time left, and aims at once
    a.cmd({ k: 'r', x: a.me.x, y: a.me.y - 400 });
    a.tick(); // before the next message from the server
    ok('his page aims at the mouse first', a.me.fin && !a.me.fin.auto && Math.abs(a.me.fin.a + Math.PI / 2) < .05);
  });
  ok('too late: his page takes the aim of the server', Math.abs(up2.own - want) < .05 && Math.abs(up2.theirs - want) < .05 && up2.once, JSON.stringify(up2));
  ok('no broken numbers', !A.nan && !B.nan);
  clearInterval(watch);
  srv.kill();
  process.exit(0);
})();
