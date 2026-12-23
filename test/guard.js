/* The server stays up whatever a player sends, and rooms are never left stuck. Everything in here once went wrong */
const { M, MAPS, ok, wait, up, until, ports } = require('./lib.js');
const PORT = ports();
const WebSocket = require('ws');
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], {
  env: { ...process.env, PORT },
  stdio: ['ignore', 'pipe', 'inherit']
});
process.on('exit', () => srv.kill());
let dead = false;
srv.on('exit', () => (dead = true));

const line = async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const got = [];
  ws.on('message', (d, bin) => {
    if (!bin) got.push(JSON.parse(d));
  });
  ws.on('error', () => {});
  await new Promise(r => ws.on('open', r));
  return { got, ws, send: m => ws.send(JSON.stringify(m)), last: k => got.filter(m => m.k === k).pop() };
};
const alive = () => fetch(`http://127.0.0.1:${PORT}/health`, { signal: AbortSignal.timeout(3000) }).then(r => r.ok, () => false);

/* ---------- the rules, without a server ---------- */
{
  const w = M.World(M.cleanMap(MAPS.arena));
  const u = w.join('me', 0, 'eon');
  w.set('rules.xp', 0);
  w.tool(u, { a: 'level', n: 9 });
  ok('levelling up works with Experience at 0%', u.level === 9, u.level);
  ok('and Experience is still at 0% after it', w.num.rules ? w.num.rules.xp === 0 : w.tuned['rules.xp'] === 0);
  ok('a bot gets the level it is given', w.addBot(1, 'eon', { level: 7 }).level === 7);
  u.lock = true;
  w.hack.level(u);
  ok('a locked level stays', u.level === 9);
}
for (const every of [1, 2, 3, 4]) {
  const w = M.World(M.cleanMap(MAPS.city));
  w.set('rules.cannonEvery', every);
  w.set('rules.waveEvery', 5);
  const seen = new Set();
  for (let i = 0; i < 60 * 45; i++) {
    w.tick();
    for (const q of w.units) if (q.type === 'cannon') seen.add(q.id);
  }
  ok(`a cannon every ${every} waves comes`, seen.size > 0, seen.size);
}

(async () => {
  await up(PORT);
  const odd = { toString: 1, valueOf: 1 };

  for (const m of [{ code: odd }, { name: odd }, { champ: odd }, { token: odd }, { spells: odd }]) {
    const p = await line();
    p.send({ k: 'join', name: 'Odd', mode: 'practice', ...m });
    await until(() => p.last('lobby') || p.last('bad'), 3000);
    ok(`a join with a broken ${Object.keys(m)[0]} is survived`, !dead && (await alive()));
    p.send({ k: 'bye' });
    p.ws.close();
  }

  const a = await line();
  a.send({ k: 'join', name: 'A', mode: 'practice' });
  await until(() => a.last('lobby'));
  a.send({ k: 'champ', v: odd });
  a.send({ k: 'map', doc: { pins: [{ type: 'boss', id: odd, u: 0, v: 0 }] } });
  a.send({ k: 'start' });
  await until(() => a.last('go'));
  for (const m of [{ k: 'pt', a: 'champ', key: odd }, { k: 'pt', a: odd }, { k: 'tune', set: odd }, { k: 'map', set: odd }, { k: 'map', add: odd }]) a.send(m);
  await wait(200);
  ok('broken lobby and tool messages are survived', !dead && (await alive()));
  a.send({ k: 'tune', set: { 'rules.xp': 0 } });
  a.send({ k: 'pt', a: 'level' });
  await wait(200);
  ok('levelling up at 0% experience does not hang the server', !dead && (await alive()));
  a.send({ k: 'bye' });

  /* a room whose last person left, joined again by its code */
  const b = await line();
  b.send({ k: 'join', name: 'B' });
  await until(() => b.last('lobby'));
  const code = b.last('lobby').code;
  b.send({ k: 'bots', bots: true });
  b.send({ k: 'bye' });
  await wait(100);
  const c = await line();
  c.send({ k: 'join', name: 'C', code });
  await until(() => c.last('lobby'));
  ok('whoever joins an empty room is its host', c.last('lobby').host === c.last('lobby').you);
  c.send({ k: 'room', bots: true });
  c.send({ k: 'start' });
  await until(() => c.last('go'));
  await until(() => c.got.some(m => m.st), 3000);
  const champs = c.got.filter(m => m.st).pop().st.sc.map(q => q[2]);
  ok('bots fill the seats, all of them finished champions', champs.length === 6 && champs.every(k => M.ROSTER.includes(k)), champs.join(' '));
  c.ws.close();
  process.exit();
})();
