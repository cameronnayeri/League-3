/* pings: who is told, what can be pinged, and that there is no limit */
const { M, MAPS, ok, wait, up, ports } = require('./lib.js');
{
  const w = M.World(MAPS.train);
  w.rules.firstWave = w.nextWave = 1e9;
  const u = w.join('me', 0, 'clobber'), foe = w.join('foe', 1, 'eon', { dummy: 1 });
  const put = (q, x, y) => Object.assign(q, { x, y, px: x, py: y, path: null, order: null });
  const say = c => { w.send('me', { k: 'ping', s: 'here', x: 10, y: 20, ...c }); w.tick(); return w.events.find(e => e.k === 'ping'); };
  let e = say();
  ok('a ping is where it was put', e && e.x === 10 && e.y === 20 && e.s === 'here' && !e.t);
  put(foe, u.x + 250, u.y);
  for (let i = 0; i < 60; i++) { w.tick(); put(foe, u.x + 250, u.y); }
  e = say({ id: foe.id });
  ok('a ping on an enemy you see is on them', w.sees(0, foe) && e && e.t === foe && e.x === foe.x);
  put(foe, 9000, 9000);
  for (let i = 0; i < 60; i++) w.tick();
  e = say({ id: foe.id });
  ok('not on one you cannot see', !w.sees(0, foe) && e && !e.t && e.x === 10);
  let n = 0;
  for (let i = 0; i < 40; i++) if (say()) n++;
  ok('as many as you like', n === 40, n);
  u.dead = true;
  ok('also while dead', !!say());
}
globalThis.Net = require('../public/net.js');
const Online = require('../public/online.js');
const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'ignore', 'inherit'] });
function player(name) {
  const P = { name, M: null, got: [] };
  P.L = Online.connect(`ws://127.0.0.1:${PORT}/ws`, { name, champ: 'clobber', code: 'ARENA' }, {
    line() {},
    bin(d) { P.M && P.M.bin(d); },
    msg(m) { if (m.k === 'go') P.M = Online.Match(m, m.map, x => P.L.send(x)); else if (m.k === 't' && P.M) P.M.text(m); }
  });
  setInterval(() => { if (!P.M) return; P.got.push(...P.M.tick().filter(e => e.k === 'ping')); const f = P.M.frame(1 / 60); if (Array.isArray(f)) P.got.push(...f.filter(e => e.k === 'ping')); }, 1000 / 60);
  return P;
}
(async () => {
  await up(PORT);
  const all = [player('A'), player('B'), player('C')];
  await wait(1800);
  /* everybody starts on the same side here, so the third one changes over */
  const [A, pal, foe] = all;
  foe.L.send({ k: 'pt', a: 'side' });
  await wait(900);
  A.M.cmd({ k: 'ping', s: 'miss', x: 300, y: -200 });
  await wait(100);
  ok('on your own page at once', A.got.length === 1, A.got.length);
  await wait(700);
  ok('and only once', A.got.length === 1, A.got.length);
  ok('a friend gets it, with who sent it', pal.got.length === 1 && pal.got[0].s === 'miss' && pal.got[0].x === 300 && pal.got[0].u.name === 'A', JSON.stringify(pal.got.map(e => [e.s, e.x, e.u && e.u.name])));
  ok('the enemy does not', foe.got.length === 0);
  const row = pal.M.score.find(q => q.id === pal.got[0].u.id);
  ok('the scores say who sent it, for the mute button', !!row && row.name === 'A' && !!row.pid && new Set(pal.M.score.filter(q => q.pid).map(q => q.pid)).size === 3, JSON.stringify(pal.M.score.map(q => [q.name, q.pid])));
  A.M.cmd({ k: 'ping', s: 'nonsense', x: 0, y: 0 });
  await wait(400);
  ok('made up kinds are refused', pal.got.length === 1);
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
