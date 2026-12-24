// Chromas: every list fits its masks, nobody can wear one that does not exist, and the others see it, also after a change
const { ok, up, until, ports, M } = require('./lib.js');
const fs = require('fs'), path = require('path');
globalThis.Net = require('../public/net.js');
const Online = require('../public/online.js'), C = require('../public/chromas.js');

for (const [k, c] of Object.entries(C.LIST)) {
  ok(k + ' is a champion', M.ROSTER.includes(k));
  ok(k + ' has a mask for each picture', Array.from({ length: c.pics }, (_, i) => fs.existsSync(path.join(__dirname, `../public/assets/chroma/${k}.${i}.png`))).every(Boolean));
  ok(k + ' has at most 10 parts, a mask cannot name more', Object.keys(c.parts).length <= 10);
  ok(k + ': every chroma has a name of its own and only colors of real parts', new Set(c.list.map(q => q.name)).size === c.list.length && c.list.every(({ name, ...q }) => name && Object.entries(q).every(([p, v]) => c.parts[p] && /^#[0-9a-f]{6}$/.test(v))));
}
ok('a wrong number is the original', [-1, 99, 1.5, '1', null, undefined].every(v => C.clean('clobber', v) === 0) && C.clean('eon', 1) === 0 && C.clean('__proto__', 1) === 0);

const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT }, stdio: ['ignore', 'ignore', 'inherit'] });
function player(name, champ, chroma) {
  const P = { M: null };
  P.L = Online.connect(`ws://127.0.0.1:${PORT}/ws`, { name, champ, chroma, code: 'ARENA' }, {
    line() {},
    bin(d) { P.M && P.M.bin(d); },
    msg(m) {
      if (m.k === 'go') P.M = Online.Match(m, m.map, x => P.L.send(x));
      else if (m.k === 't' && P.M) P.M.text(m);
    }
  });
  setInterval(() => { if (P.M) { P.M.tick(); P.M.frame(1 / 60); } }, 1000 / 60);
  return P;
}
const sees = (P, key) => { const u = P.M && P.M.w.units.find(q => q.kind === 'champ' && q.key === key && !q.prop && !q.dummy2); return u ? u.chroma : -1; };
(async () => {
  await up(PORT);
  const A = player('Ann', 'clobber', 3), B = player('Bob', 'roamer', 77);
  ok('the other sees it', await until(() => sees(B, 'clobber') === 3, 6000), sees(B, 'clobber'));
  ok('so does the player', sees(A, 'clobber') === 3);
  ok('one that does not exist is the original', await until(() => sees(A, 'roamer') === 0, 6000), sees(A, 'roamer'));
  A.L.send({ k: 'pt', a: 'chroma', n: 5 });
  ok('a change shows', await until(() => sees(B, 'clobber') === 5, 4000));
  A.L.send({ k: 'pt', a: 'champ', key: 'roamer', c: 2 });
  B.L.send({ k: 'pt', a: 'champ', key: 'clobber' });
  ok('another champion brings their own', await until(() => sees(B, 'roamer') === 2 && sees(A, 'clobber') === 0, 4000));
  srv.kill();
  process.exit();
})();
