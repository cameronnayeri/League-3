// The tarot champion over a slow line: her cards land once and in the same place on both pages, and holding Q, the Lovers and the Wheel reach everybody, and only her team is told the ult cooldowns
const { ok, wait, up, online, until } = require('./lib.js'), { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Clug', 'tarot'); await until(() => A.code);
  const B = player('Friend', 'clobber', A.code); await until(() => A.lobby && A.lobby.ps ? A.lobby.ps.length > 1 : B.lobby); await wait(300);
  const C = player('Ally', 'eon', A.code); await until(() => C.lobby); await wait(300);
  A.L.send({ k: 'map', key: 'city' }); await wait(300); A.L.send({ k: 'start' }); await started(A, B); await wait(500);
  await until(() => C.M && C.M.ready && C.M.me);
  const a = A.M, b = B.M, c = C.M, leaks = []; const text = b.text; b.text = m => { if ('ul' in m) leaks.push(m.ul); return text(m); };
  const n = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length;
  let was = 0; // jumps that are only the test putting her somewhere
  const Y = 2130, place = async (x, x2) => { A.L.send({ k: 'hack', x, y: Y }); B.L.send({ k: 'hack', x: x2, y: Y }); await wait(500); for (const m of [a, b]) m.cmd({ k: 'stop' }); await wait(250); A.ev.length = B.ev.length = 0; was = A.jump; };
  await place(-400, 50); // this gives her levels too
  await until(() => { for (const k of 'qwer') if (a.w.canRank(a.me, k)) a.cmd({ k: 'rank', a: k }); return a.me.rank.q && a.me.rank.w && a.me.rank.e; }, 4000);
  ok('she has abilities to test', a.me.rank.q > 0 && a.me.rank.e > 0, JSON.stringify(a.me.rank));

  const NAMES = ['chariot', 'tower', 'star', 'hanged', 'sun'], cards = P => NAMES.map(s => n(P, 'tarot' + s)).join('');
  await place(-400, 50); const hp = b.me.hp; let mine = 0, both = null, up1 = 0, back = 0, last = 0;
  a.cmd({ k: 'q', x: 50, y: Y });
  for (let i = 0; i < 24; i++) { await wait(25); if (a.me.taQ < last - .05) back++; last = a.me.taQ || 0; const foe = b.w.champs.find(c => c.key === 'tarot'); up1 = Math.max(up1, foe.taQ || 0); }
  ok('Q is held on her page without jumping back, and the enemy sees it', last > .4 && !back && up1 > .3, last.toFixed(2), back, up1.toFixed(2));
  a.cmd({ k: 'let', a: 'q', x: 50, y: Y, n: a.w.hook(a.me).held(a.me) });
  for (let i = 0; i < 60; i++) { await wait(25); mine = Math.max(mine, a.w.zones.filter(z => /^tarot(card|lay)$/.test(z.k) && !z.done).length); const z = b.w.zones.find(z => z.k === 'tarotlay'); if (z && !both) both = { x: z.x, half: z.half, r: z.r, v: z.v };  }
  ok('the enemy sees where the card lies, as wide as it is', both && Math.abs(both.x - 50) < 12 && both.half === 140 && both.r === 85 && both.v > 2e6, JSON.stringify(both));
  ok('the Tower lands once on both pages', cards(A) === '01000' && cards(B) === '01000', cards(A), cards(B));
  ok('her page never shows a card twice', mine === 1, mine); ok('it hurts', b.me.hp < hp, hp - b.me.hp | 0);
  ok('and then Q is on cooldown', a.me.cd.q > 4 && !(a.me.taQ > 0), a.me.cd.q);

  await place(-400, 50); let stun = 0, line = 0; a.cmd({ k: 'e', x: -100, y: Y }); await wait(700); const waits = a.w.again(a.me, 'e'), one = b.w.zones.filter(z => z.k === 'tarotlover').length; a.cmd({ k: 'e', x: 250, y: Y });
  for (let i = 0; i < 60; i++) { await wait(25); stun = Math.max(stun, b.me.stun); line = Math.max(line, b.w.zones.filter(z => z.k === 'tarotline').length); }
  ok('E is ready for the second card on her page, and the enemy sees the first', waits > 2 && one === 1, waits.toFixed(2), one);
  ok('the line snaps once on both pages and stuns', line === 1 && n(A, 'tarotsnap') === 1 && n(B, 'tarotsnap') === 1 && stun > .9, line, n(A, 'tarotsnap'), n(B, 'tarotsnap'), stun.toFixed(2));
  ok('E is on cooldown after it', a.me.cd.e > 8, a.me.cd.e.toFixed(1));
  /* the Fool on herself while she walks: her page and the server hold her on the same spot */
  await place(-400, 50); a.cmd({ k: 'move', x: 300, y: Y }); await wait(300); a.cmd({ k: 'w', x: a.me.x, y: Y, id: a.me.id }); await wait(60); const at = a.me.x, was2 = A.jump; let held = 0, from = 0, times = 0, on = 0; const t0 = Date.now(); while (Date.now() - t0 < 1200) { await wait(10); const h = a.me.halt > 0; if (h && !on) { times++; from ||= Date.now(); } on = h; if (h) held = Date.now() - from; }
  ok('W on herself: held still once, about 0.5 s, then she walks on', times === 1 && held > 400 && held < 620 && a.me.x > at + 30, times, held, a.me.x - at | 0);
  ok('the card and the Fool show on both pages', n(A, 'tarotfool') === 1 && n(B, 'tarotfool') === 1 && A.jump === was2, n(A, 'tarotfool'), n(B, 'tarotfool'));
  /* the Wheel: five presses, five cards, the same on both pages */
  await until(() => { if (a.w.canRank(a.me, 'r')) a.cmd({ k: 'rank', a: 'r' }); return a.me.rank.r; }, 3000);
  if (a.me.rank.r) {
    await place(-400, 50); a.cmd({ k: 'r', x: 50, y: Y }); await wait(300); const on = a.me.taR; let seen = 0;
    for (let i = 0; i < 5; i++) { a.cmd({ k: 'q', x: 50, y: Y }); await wait(20); a.cmd({ k: 'let', a: 'q', x: 50, y: Y, n: 0 }); await wait(420); const foe = b.w.champs.find(c => c.key === 'tarot'); if (foe.taR > 0) seen = Math.max(seen, foe.taN); }
    await wait(700);
    ok('R: all five cards once on both pages', on > 7 && cards(A) === '11111' && cards(B) === '11111', on, cards(A), cards(B)); ok('the enemy sees how many she still has', seen === 4, seen); ok('and it is over on her page too', !(a.me.taR > 0) && a.me.cd.q > 4, a.me.taR, a.me.cd.q);
  } else ok('she has R', false);
  /* her passive: both of her team are told when the enemy can use their ult again, the enemy is told nothing */
  await until(() => { if (b.w.canRank(b.me, 'r')) b.cmd({ k: 'rank', a: 'r' }); return b.me.rank.r; }, 4000);
  const sees = m => m.ults && m.ults[b.me.id];
  ok('an ult that is ready shows as ready, for her and for her ally', a.me.team === c.me.team && await until(() => sees(a) === 0 && sees(c) === 0, 3000), sees(a), sees(c));
  ok('the enemy is never sent any of it', !leaks.length && !b.ults, JSON.stringify(leaks));
  ok('no broken numbers and no jumps', !A.nan && !B.nan && A.jump === was, A.jump - was);
  srv.kill(); process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
