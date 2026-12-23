// the chat: everyone on the site hears everyone, with or without a room, and nobody can flood it or sneak things in
const { ok, up, until, ports } = require('./lib.js');
const WebSocket = require('ws');

const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], {
  env: { ...process.env, PORT },
  stdio: ['ignore', 'ignore', 'inherit']
});
process.on('exit', () => srv.kill());

const person = () => {
  const P = { got: [], old: null, slow: 0 };
  P.ws = new WebSocket(`ws://127.0.0.1:${PORT}/chat`);
  P.ws.on('message', d => {
    const m = JSON.parse(d);
    if (m.k === 'old') P.old = m.all;
    if (m.k === 'say') P.got.push(m);
    if (m.k === 'slow') P.slow++;
  });
  P.say = (s, name = 'Ann') => P.ws.send(JSON.stringify({ k: 'say', name, s }));
  return P;
};

(async () => {
  await up(PORT);
  const a = person();
  const b = person();
  await until(() => a.old && b.old);
  a.say('  hello\n there  ');
  await until(() => a.got.length && b.got.length);
  ok('both hear it, on one line', b.got[0].s === 'hello there' && b.got[0].name === 'Ann', JSON.stringify(b.got[0]));
  ok('only the writer is told it is theirs', a.got[0].me === 1 && !b.got[0].me);

  b.ws.send('{"k":"say","s":{"a":1},"name":["x"]}');
  b.ws.send('null');
  b.ws.send('not json');
  b.say('   ');
  b.say('x'.repeat(900), '<b>Bob</b>');
  await until(() => a.got.length > 1);
  ok('empty and broken messages are dropped, long ones cut', a.got.length === 2 && a.got[1].s.length === 200, a.got.length);
  ok('names are cleaned like everywhere else', a.got[1].name === 'bBobb', a.got[1].name);

  for (let i = 0; i < 20; i++) a.say('spam ' + i);
  await until(() => a.slow + a.got.length >= 22);
  ok('a flood is stopped', a.slow >= 13 && a.got.length <= 9, a.slow, 'stopped');

  const c = person();
  await until(() => c.old);
  ok('who comes later gets the last lines', c.old.length === a.got.length && c.old[0].s === 'hello there');
  process.exit();
})();
