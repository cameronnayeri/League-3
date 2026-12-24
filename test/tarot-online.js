// The tarot champion over a slow line: her cards land once and in the same place on both pages, and Foretold, the Lovers and the trail reach everybody
const { ok, wait, up, online, until } = require('./lib.js'), { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Clug', 'tarot'); await until(() => A.code);
  const B = player('Friend', 'clobber', A.code); await until(() => A.lobby && A.lobby.ps ? A.lobby.ps.length > 1 : B.lobby); await wait(300);
  A.L.send({ k: 'map', key: 'city' }); await wait(300); A.L.send({ k: 'start' }); await started(A, B); await wait(500);
  const a = A.M, b = B.M, n = (P, s) => P.ev.filter(e => e[1] === 'show:' + s).length;
  let was = 0; // jumps that are only the test putting her somewhere
  const Y = 2130, place = async (x, x2) => { A.L.send({ k: 'hack', x, y: Y }); B.L.send({ k: 'hack', x: x2, y: Y }); await wait(500); for (const m of [a, b]) m.cmd({ k: 'stop' }); await wait(250); A.ev.length = B.ev.length = 0; was = A.jump; };
  await place(-400, 50); // this gives her levels too
  await until(() => { for (const k of 'qwer') if (a.w.canRank(a.me, k)) a.cmd({ k: 'rank', a: k }); return a.me.rank.q && a.me.rank.w && a.me.rank.e; }, 4000);
  ok('she has abilities to test', a.me.rank.q > 0 && a.me.rank.e > 0, JSON.stringify(a.me.rank));

  await place(-400, 50); const hp = b.me.hp; let mine = 0, both = null, fore = 0;
  a.cmd({ k: 'q', x: 50, y: Y });
  for (let i = 0; i < 80; i++) { await wait(25); mine = Math.max(mine, a.w.zones.filter(z => z.k === 'tarotcard' && !z.done).length); const z = b.w.zones.find(z => z.k === 'tarotcard'); if (z && !both) both = { x: z.x, half: z.half, r: z.r, v: z.v }; fore = Math.max(fore, ...a.w.champs.filter(c => c.team !== a.me.team).map(c => c.fore ? 1 + c.fore.up : 0)); }
  ok('the enemy sees where the card lands, as wide as it is', both && Math.abs(both.x - 50) < 12 && both.half === 140 && both.r === 85 && both.v > 1e6, JSON.stringify(both));
  ok('each landing plays once on both pages', ['star', 'moon', 'sun'].every(s => n(A, 'tarot' + s) === 1 && n(B, 'tarot' + s) === 1), ['star', 'moon', 'sun'].map(s => n(A, 'tarot' + s) + ' ' + n(B, 'tarot' + s)).join(', '));
  ok('her page never shows a card twice', mine === 1, mine); ok('it hurts, and her page shows Foretold', b.me.hp < hp && fore === 2, hp - b.me.hp | 0, fore);

  await place(-400, 50); let stun = 0, line = 0; a.cmd({ k: 'e', x: -100, y: Y }); await wait(700); const waits = a.w.again(a.me, 'e'), one = b.w.zones.filter(z => z.k === 'tarotlover').length; a.cmd({ k: 'e', x: 250, y: Y });
  for (let i = 0; i < 60; i++) { await wait(25); stun = Math.max(stun, b.me.stun); line = Math.max(line, b.w.zones.filter(z => z.k === 'tarotline').length); }
  ok('E is ready for the second card on her page, and the enemy sees the first', waits > 2 && one === 1, waits.toFixed(2), one);
  ok('the line snaps once on both pages and stuns', line === 1 && n(A, 'tarotsnap') === 1 && n(B, 'tarotsnap') === 1 && stun > .9, line, n(A, 'tarotsnap'), n(B, 'tarotsnap'), stun.toFixed(2));
  ok('E is on cooldown after it', a.me.cd.e > 8, a.me.cd.e.toFixed(1));
  if (a.me.rank.r) {
    await place(-500, 100); a.cmd({ k: 'r', x: -200, y: Y }); let ring = 0, heal = 0, foe = 0; await wait(900); b.cmd({ k: 'attack', id: b.w.units.find(q => q.kind === 'champ' && q.team !== b.me.team).id });
    const of = (m, mine) => m.w.champs.find(q => (q === m.me) === mine && q.kind === 'champ');
    for (let i = 0; i < 120; i++) { await wait(30); ring = Math.max(ring, a.me.verd && a.me.verd.good ? a.me.verd.sum : 0); foe = foe || (of(a, false).verd && !of(a, false).verd.good && b.me.verd && !b.me.verd.good ? 1 : 0); }
    ok('both pages see the mark, on her and on the enemy', foe === 1 && ring > 0, foe, ring); ok('it lands once and ends once for each of them, on both pages', ['A', 'B'].every((_, i) => n([A, B][i], 'tarotjudge') === 1 && n([A, B][i], 'tarotpop') === 2) && !a.me.verd && !b.me.verd, n(A, 'tarotjudge'), n(B, 'tarotjudge'), n(A, 'tarotpop'), n(B, 'tarotpop'));
  }
  ok('no broken numbers and no jumps', !A.nan && !B.nan && A.jump === was, A.jump - was);
  srv.kill(); process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
