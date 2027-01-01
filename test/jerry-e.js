/* Jerry's new E (public/jerry/e.js): the slide, the oil behind him that lights itself in order, walls, and the same over a slow line */
const { M, MAPS, ok, wait, up, until, online } = require('./lib.js'), Y = 2130, { hypot, abs } = Math;
const mk = () => {
  const w = M.World(MAPS.city); w.set('CHAMPS.smokey.kit.vKind', 2);
  const u = w.join('me', 0, 'smokey'), d = w.hack.dummy(900, Y, 'eon');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 40; i++) for (const k of 'rqwe') if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  const t = { w, u, d, K: u.def.kit, at: k => w.zones.filter(z => z.k === k && !z.done),
    put(x) { d.post = { x, y: Y }; d.x = d.px = x; d.y = d.py = Y; d.max = d.hp = 9e4; },
    go(s, f) { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); if (f && f()) return i / 60; } return f ? -1 : 0; } };
  t.put(900); t.go(.05); return t;
};
{
  const t = mk(), { u, K } = t; t.w.send('me', { k: 'e', x: 500, y: Y });
  const s = t.go(1, () => !u.dash && u.x > -400);
  ok('he slides the whole way', abs(u.x + 500 - K.eFar) < 1 && abs(u.y - Y) < 1, (u.x + 500).toFixed(1));
  ok('in its time', abs(s - K.eDash) < .05, s.toFixed(2));
  ok('the cooldown runs and there is no second press', u.cd.e > 9 && !u.eS && !(t.w.again(u, 'e') > 0), u.cd.e.toFixed(1));
  const l = t.at('slick'), g = l.slice(1).map((z, i) => hypot(z.x - l[i].x, z.y - l[i].y));
  ok('oil all along the way, both ends too', l.length >= 6 && abs(l[0].x + 500) < 2 && abs(l[l.length - 1].x - u.x) < 2 && Math.max(...g) < K.eGap * 1.5, l.length, g.map(n => n | 0).join(' '));
  const lit = new Map(); let first = -1;
  for (let i = 0; i < 120; i++) { t.w.tick(); for (const z of t.at('flame')) if (!lit.has(z)) { lit.set(z, i); if (first < 0) first = i / 60; } }
  const o = [...lit.keys()].map(z => z.x);
  ok('it lights by itself about a second after he starts', abs(first + s - K.eFuse) < .15, (first + s).toFixed(2));
  ok('every spot, in the order he slid', o.length === l.length && o.every((x, i) => !i || x > o[i - 1]) && [...lit.values()].pop() / 60 - first > .05, o.map(x => x | 0).join(' '));
  t.go(K.eBurn + .2); ok('then it goes out', !t.at('flame').length && !t.at('slick').length);
}
{
  const t = mk(), { u, d, K } = t; t.put(-400); t.w.send('me', { k: 'e', x: 500, y: Y }); t.go(.6);
  ok('the oil slows whoever stands in it', d.slow > 0 && abs(d.slowBy - K.eDrag / 100) < .01 && d.hp === d.max, d.slowBy);
  let n = 0, hp = d.hp; const each = []; t.go(4, () => { if (d.hp < hp) { n++; each.push(hp - d.hp); } hp = d.hp; return false; });
  ok('the fire hurts about twice a second, never double where spots overlap', n >= 4 && n <= 6, n, each.map(x => x.toFixed(0)).join(' '));
}
{ // in every direction from many places, walls and corners included
  const t = mk(), { w, u, K } = t; let bad = 0, n = 0, short = 0;
  for (let i = 0; i < 400; i++) {
    const a = i * 2.39996, q = i % 2 ? { x: u.x, y: u.y } : { x: (i * 977) % 7000 - 3500, y: (i * 613) % 5000 - 2500 };
    if (w.inWall(q.x, q.y)) continue;
    w.unstick && w.unstick(u); u.x = u.px = q.x; u.y = u.py = q.y; u.order = u.path = u.dash = null; u.rest = 0; u.cd.e = 0; u.hp = u.max; w.tick();
    if (w.inWall(u.x, u.y)) continue;
    const x = u.x, y = u.y; w.send('me', { k: 'e', x: x + Math.cos(a) * 500, y: y + Math.sin(a) * 500 }); for (let j = 0; j < 24; j++) w.tick();
    const far = hypot(u.x - x, u.y - y); n++; if (far < K.eFar - 5) short++; if (w.inWall(u.x, u.y) || far > K.eFar + 20) bad++;
  }
  ok('never ends in a wall', n > 100 && short > 10 && !bad, n + ' slides,', short + ' cut short by a wall,', bad + ' bad');
}
{
  const t = mk(), { u } = t; t.w.set('CHAMPS.smokey.kit.vKind', 1); t.w.send('me', { k: 'e', x: 500, y: Y }); t.go(.2);
  ok('the first kit still has its own E', !u.dash && u.eS === 1);
}
const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Cam', 'smokey'); await until(() => A.code);
  const B = player('Friend', 'clobber', A.code); await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'room', mode: 'practice' }); A.L.send({ k: 'start' }); await started(A, B); await wait(300);
  const a = A.M, b = B.M, x = -400, y = -2130;
  const set = { 'CHAMPS.smokey.kit.vKind': 2 }; A.L.send({ k: 'tune', set }); for (const m of [a, b]) m.tune({ set }); /* game.js does this when the server says so */
  A.L.send({ k: 'pt', a: 'level', n: 18 }); A.L.send({ k: 'hack', x, y }); B.L.send({ k: 'hack', x: x + 900, y });
  await wait(700);
  for (let i = 0; i < 10; i++) if (a.w.canRank(a.me, 'e')) { a.cmd({ k: 'rank', a: 'e' }); await wait(30); }
  await until(() => a.me.rank.e > 0, 2000); await wait(200);
  const his = () => b.w.units.find(u => u.kind === 'champ' && u !== b.me), x0 = a.me.x, K = a.me.def.kit; a.stats.big = 0;
  a.cmd({ k: 'e', x: x0 + 900, y }); await wait(60);
  ok('online: he slides at once on his own page', a.me.x > x0 + 15, (a.me.x - x0).toFixed(0));
  await wait(800);
  ok('online: both agree on where he ends', abs(a.me.x - x0 - K.eFar) < 8 && abs(his().x - a.me.x) < 8, (a.me.x - x0).toFixed(0), (his().x - x0).toFixed(0));
  ok('online: no jump back', a.stats.big < 60, a.stats.big.toFixed(0));
  ok('online: cooldown, and no second press', a.me.cd.e > 10 && !a.me.eS, a.me.cd.e.toFixed(1));
  ok('online: both see it burn', await until(() => [a, b].every(m => m.w.zones.filter(z => z.k === 'flame').length > 5), 3000));
})().catch(e => ok('no error', false, e.stack)).finally(() => { srv.kill(); setTimeout(() => process.exit(process.exitCode || 0), 50); });
