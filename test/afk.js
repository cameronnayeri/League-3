// whoever is away in the fountain of the testing arena has to leave, everyone else stays. 45 seconds are 1.5 here
const { ok, wait, up, until, ports } = require('./lib.js');
globalThis.Net = require('../public/net.js');
const Online = require('../public/online.js');

const PORT = +process.env.PORT || ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], {
  env: { ...process.env, PORT, AFK_MS: '1500' },
  stdio: ['ignore', 'ignore', 'inherit']
});
process.on('exit', () => srv.kill());

function player(name, code = 'ARENA', mode) {
  const P = {name,M:null,gone:null,joins:0};
  P.L = Online.connect(`ws://127.0.0.1:${PORT}/ws`, {name,champ:'eon',code,mode}, {
    line() {},
    bin(d) {
      if (P.M) {
        P.M.bin(d);
      }
    },
    msg(m) {
      if (m.k === 'in') {
        P.joins++;
      } else if (m.k === 'lobby') {
        P.lobby = m;
      } else if (m.k === 'go') {
        P.M = Online.Match(m, m.map, x => P.L.send(x));
      } else if (m.k === 't') {
        if (P.M) {
          P.M.text(m);
        }
      } else if (m.k === 'bad') {
        P.gone = m;
        P.t1 = performance.now();
      }
    }
  });
  setInterval(() => {
    if (P.M) for (let i = 0; i < 2; i++) P.M.tick();
  }, 1000 / 30);
  return P;
}

(async () => {
  await up(PORT);
  const A = player('Idle');
  const B = player('Mover');
  const C = player('Outside');
  const D = player('Tools');
  const E = player('Alone', '', 'practice');
  await until(() => [A, B, C, D].every(P => P.M && P.M.me) && E.joins);
  E.L.send({ k: 'start' });
  const pad = C.M.w.map['pad' + C.M.me.team];
  const t0 = performance.now();
  C.L.send({ k: 'pt', a: 'port', x: pad.x + 700 * (pad.x < 0 ? 1 : -1), y: pad.y });

  const busy = setInterval(() => {
    if (B.M.me) B.M.cmd({ k: 'move', x: pad.x + (Math.random() - .5) * 80, y: pad.y + (Math.random() - .5) * 80 });
    D.L.send({k:'pt',a:'refill'});
  }, 500);
  await wait(3300);

  ok(
    'idle in the fountain has to leave',
    A.gone && A.gone.gone === 1 && A.joins === 1 && !A.L.open,
    A.gone && A.gone.s
  );
  ok('the others see it', !B.lobby.all.some(p => p.name === 'Idle'));
  ok('moving now and then stays', !B.gone);
  ok('idle outside the fountain stays', !C.gone);
  ok('using a practice tool stays', !D.gone);

  C.M.cmd({ k: 'move', x: pad.x + (pad.x < 0 ? 250 : -250), y: pad.y });
  const t1 = performance.now();
  await wait(1400);
  ok('walking home starts a new count', !C.gone);
  await wait(2000);
  ok('and then it runs out', !!C.gone, C.gone && ((C.t1 - t1) / 1000).toFixed(1) + ' s');
  ok('a normal room never does this', !E.gone && !!E.M && !!E.M.me);

  srv.kill();
  process.exit();
})();
