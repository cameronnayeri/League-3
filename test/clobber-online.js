// Clobber's R across the map online: what his own page and the enemy's page have of it
const { ok, wait, up, ports } = require('./lib.js');
globalThis.Net = require('../public/net.js');
const Online = require('../public/online.js');
const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'ignore', 'inherit'] });

function player(name, champ) {
  const P = { M: null, ev: [] };
  P.L = Online.connect(`ws://127.0.0.1:${PORT}/ws`, { name, champ, code: 'ARENA' }, {
    line() {},
    bin(d) { P.M && P.M.bin(d); },
    msg(m) {
      if (m.k === 'go') P.M = Online.Match(m, m.map, x => P.L.send(x));
      else if (m.k === 't' && P.M) {
        P.M.text(m);
        P.ev.push(...(m.e || []));
      }
    }
  });
  let last = performance.now();
  setInterval(() => {
    const t = performance.now();
    const dt = (t - last) / 1000;
    last = t;
    if (!P.M) return;
    for (let i = 0; i < Math.round(dt * 60); i++) P.M.tick();
    P.M.frame(dt);
  }, 1000 / 60);
  return P;
}

const till = async (f, s = 3) => {
  for (let i = 0; i < s * 100 && !f(); i++) await wait(10);
  return !!f();
};

(async () => {
  await up(PORT);
  const A = player('Clob', 'clobber');
  await wait(300);
  const B = player('Foe', 'eon');
  await wait(600);
  if (A.M.me.team === B.M.me.team) B.L.send({ k: 'pt', a: 'side' });
  await wait(700);
  const his = () => B.M.w.units.find(u => u.name === 'Clob');
  /* the enemy breaks the shield of his W: his own page knows that the next Q is the uppercut */
  A.L.send({ k: 'pt', a: 'level', n: 4 });
  B.L.send({ k: 'pt', a: 'level', n: 18 });
  await wait(300);
  for (const a of ['w', 'q']) A.M.cmd({ k: 'rank', a });
  B.L.send({ k: 'pt', a: 'port', x: 0, y: 0 });
  A.L.send({ k: 'pt', a: 'port', x: -120, y: 0 });
  await wait(500);
  const said = k => A.ev.some(e => e.s === k);
  const gifted = () => A.M.me.st === 2 && !(A.M.me.qT > 0);
  for (let i = 0; i < 80 && !gifted(); i++) {
    const me = B.M.w.units.find(u => u.name === 'Clob');
    if (me && i % 5 === 0) B.M.cmd({ k: 'attack', id: me.id });
    if (i % 8 === 0) A.M.cmd({ k: 'w', x: i % 16 ? -600 : 600, y: 0 });
    await wait(100);
  }
  ok('a broken shield readies the uppercut on his own page', gifted() && said('shieldbreak'));
  await wait(400);
  A.M.cmd({ k: 'q', x: 0, y: 0 });
  await wait(600);
  ok('and one Q throws it', (said('upper') || said('whiff')) && !said('qbuff'), A.M.me.st);
  A.ev.length = 0;
  A.L.send({ k: 'pt', a: 'level', n: 18 });
  await wait(300);
  for (const a of ['r', 'e', 'q']) A.M.cmd({ k: 'rank', a });
  B.L.send({ k: 'pt', a: 'port', x: 0, y: 0 });
  A.L.send({ k: 'pt', a: 'port', x: -330, y: 0 });
  await wait(500);
  /* jab, normal punch, hook, uppercut. Pressing Q all the time is enough, each one waits for its turn */
  const upper = () => A.ev.some(e => e.s === 'upper');
  for (let i = 0; i < 80 && !upper(); i++) {
    const foe = A.M.w.units.find(u => u.name === 'Foe');
    if (foe && i % 5 === 0) A.M.cmd({ k: 'attack', id: foe.id });
    if (foe) A.M.cmd({ k: 'q', x: foe.x, y: foe.y });
    await wait(100);
  }
  ok('the uppercut lands', upper());
  /* far away the moment it hits, while they are still in the air */
  A.L.send({ k: 'pt', a: 'port', x: -2600, y: 0 });
  A.M.cmd({ k: 'r', x: 0, y: 0 });
  ok('R goes off from far away', await till(() => A.ev.some(e => e.s === 'leap')));
  const e = A.ev.find(e => e.s === 'leap') || {};
  ok('and it was far', Math.hypot(e.x - e.x2, e.y - e.y2) > 1500, JSON.stringify(e).slice(0, 200));
  await wait(400);
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const foe = () => A.M.w.units.find(u => u.name === 'Foe');
  ok('on his own page he stands beside them', !!foe() && near(A.M.me, foe()) < 260, foe() && near(A.M.me, foe()) | 0);
  ok('and on theirs too', !!his() && near(his(), B.M.me) < 260, his() && near(his(), B.M.me) | 0);
  await wait(1700);
  ok('and still when it is over', near(A.M.me, foe()) < 400 && !(A.M.me.inv > 0), near(A.M.me, foe()) | 0);
  srv.kill();
  process.exit();
})().catch(e => {
  console.log(e);
  srv.kill();
  process.exit(1);
});
