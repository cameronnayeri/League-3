/* What every test starts with: the game loaded without a page, and ok(), which counts. A test with one failed check
   ends with an error, so npm test stops being quiet about it */
globalThis.ClipperLib = require('../public/clipper.js');
const mm = require('../public/mapgen.js');
globalThis.makeMap = mm;
globalThis.editMap = mm.editMap;

const M = (globalThis.Moba = require('../public/engine.js'));
const MAPS = require('../public/maps.js');

let bad = 0;

const ok = (name, good, ...more) => {
  if (!good) bad++;
  console.log(good ? 'ok  ' : 'FAIL', name, ...more);
  return !!good;
};

process.on('exit', () => {
  if (bad) {
    console.log(bad + ' failed');
    process.exitCode = 1;
  }
});

const wait = ms => new Promise(r => setTimeout(r, ms));

/* a server that was just started: wait until it answers, a cold start can take seconds */
const up = async port => {
  for (let i = 0; i < 150; i++) {
    if (
      await fetch(`http://127.0.0.1:${port}/health`).then(
        () => 1,
        () => 0
      )
    )
      return;
    await wait(100);
  }
  throw new Error('The server did not start');
};

/* wait until something is true, not for a fixed time: a busy computer takes longer. After ms it goes on, and the check
   that follows says what is missing */
const until = async (f, ms = 20000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    try {
      if (f()) return true;
    } catch {}
    await wait(20);
  }
  return false;
};

/* two ports of its own for every run, so tests in two folders, or two at once, never talk to each other's server */
const ports = () => 20000 + (process.pid % 14000) * 2; // below 49152, from there on Windows gives them away itself

/* a real server, two players and a slow line between them. PORT is where the slow line listens, the server is one
   below. Delay and jitter in ms can be given when starting the test */
function online(D = +process.argv[2] || 30, J = +process.argv[3] || 8) {
  const PORT = ports() + 1;
  globalThis.Net = require('../public/net.js');
  const Online = require('../public/online.js');
  const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], {
    env: { ...process.env, PORT: PORT - 1, MOBA_TEST: '1' },
    stdio: 'inherit'
  });
  process.on('exit', () => srv.kill());
  require('./lag.js')(PORT, PORT - 1, D, J);
  function player(name, champ, code, port = PORT, chroma = 0) {
    const P = {name,msgs:[],ev:[],M:null,lobby:null,code:null};
    P.L = Online.connect(`ws://127.0.0.1:${port}/ws`, {name,champ,code,chroma}, {
      line() {},
      bin(d) {
        if (P.M) {
          P.M.bin(d);
        }
      },
      msg(m) {
        if (m.k === 'in') {
          P.code = m.code;
        } else if (m.k === 'lobby') {
          P.lobby = m;
        } else if (m.k === 'go') {
          P.M = Online.Match(m, m.map, x => P.L.send(x));
          P.ev = [];
        } else if (m.k === 't') {
          if (P.M) {
            P.M.text(m);
          }
        } else if (m.k === 'bad') {
          console.log('BAD', m.s);
        }
      }
    });

    let last = performance.now();
    let acc = 0;
    P.moves = [];
    P.jump = 0;
    P.t = setInterval(() => {
      const t = performance.now();
      const dt = Math.min(.1, (t - last) / 1000);
      last = t;
      if (!P.M) return;
      acc += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        for (const e of P.M.tick()) P.ev.push(['L', e.k + (e.s ? ':' + e.s : ''), t]);
      }
      for (const e of P.M.frame(dt)) P.ev.push(['S', e.k + (e.s ? ':' + e.s : ''), t, e.n]);
      const m = P.M.me;
      if (m && P.M.ready) {
        if (!P.nan) {
          for (const k of ['hp','x','y','atk','gold','z','max','shield']) {
            if (Number.isNaN(m[k])) {
              P.nan = 1;
              console.log(
                'NaN',
                name,
                k,
                JSON.stringify({
                  hp: m.hp,
                  max: m.max,
                  lvl: m.level,
                  sh: m.shield,
                  ss: m.stackShield,
                  buffs: m.buffs,
                  ev: P.ev.slice(-6)
                })
              );
            }
          }
        }
        const x = m.x + P.M.off.x;
        const y = m.y + P.M.off.y;
        if (P.px != null) {
          const v = Math.hypot(x - P.px, y - P.py) / Math.max(dt, .004);
          if (v > 2600 && !m.leap) {
            P.jump++;
            if (P.jlog) {
              console.log(
                'jump',
                name,
                Math.hypot(x - P.px, y - P.py).toFixed(0),
                'off',
                P.M.off.x.toFixed(0),
                P.M.off.y.toFixed(0),
                'dt',
                dt.toFixed(3),
                'dash',
                !!m.dash,
                'kn',
                !!m.knock,
                JSON.stringify(P.ev.slice(-2).map(e => e[0] + e[1]))
              );
            }
          }
        }
        P.px = x;
        P.py = y;
      }
    }, 8);
    return P;
  }
  /* both are in the same room and the match has really started for them. */
  // not whether they see each other: the fog hides them
  const started = (A, B) => until(() => A.M && B.M && A.M.ready && B.M.ready && A.M.me && B.M.me);
  return { srv, player, Online, server: PORT - 1, started };
}

module.exports = { M, MAPS, ok, wait, up, until, ports, online };
