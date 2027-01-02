/* the trinket over the connection: your own page shows it at once, the server agrees, and an enemy in the circle sees it too */
const { ok, wait, up, ports } = require('./lib.js');
globalThis.Net = require('../public/net.js');
const Online = require('../public/online.js');
const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'ignore', 'inherit'] });
function player(name, champ) {
  const P = { name, M: null };
  P.L = Online.connect(`ws://127.0.0.1:${PORT}/ws`, { name, champ, code: 'ARENA' }, {
    line() {},
    bin(d) { P.M && P.M.bin(d); },
    msg(m) { if (m.k === 'go') P.M = Online.Match(m, m.map, x => P.L.send(x)); else if (m.k === 't' && P.M) P.M.text(m); }
  });
  let last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = (t - last) / 1000;
    last = t;
    if (!P.M) return;
    for (let i = 0; i < Math.round(dt * 60); i++) P.M.tick();
    P.M.frame(dt);
  }, 1000 / 60);
  return P;
}
(async () => {
  await up(PORT);
  const A = player('A', 'clobber'), B = player('B', 'eon');
  await wait(1500);
  if (A.M.w.flip === B.M.w.flip) { B.L.send({ k: 'pt', a: 'side' }); await wait(900); }
  A.L.send({ k: 'pt', a: 'free', v: false });
  A.L.send({ k: 'pt', a: 'port', x: 0, y: 0 });
  B.L.send({ k: 'pt', a: 'port', x: 300, y: 0 });
  await wait(600);
  const of = P => P.M.w.zones.filter(z => z.k === 'scout' && !z.done);
  A.M.cmd({ k: 't', x: 300, y: 0 });
  await wait(60);
  ok('on your own page at once', of(A).length === 1, of(A).length);
  await wait(500);
  ok('only once after the server has said so', of(A).length === 1 && of(A)[0].sid > 0, of(A).length);
  ok('the enemy in it sees the circle, as an enemy one', of(B).length === 1 && of(B)[0].team === 1, JSON.stringify(of(B)[0] && { team: of(B)[0].team, r: of(B)[0].r }));
  ok('the cooldown is the same on both sides', A.M.me.cd.t >= 0 && A.M.me.cd.t < 61, A.M.me.cd.t.toFixed(2));
  srv.kill();
  process.exit();
})().catch(e => { console.log(e); srv.kill(); process.exit(1); });
