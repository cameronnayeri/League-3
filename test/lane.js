/* One Lane, on a real server: one lane, a bot to fight, the testing tools, and a friend who takes the bot's place */
const { M, MAPS, ok, wait, up, until, ports } = require('./lib.js');
const WebSocket = require('ws');
const PORT = ports();
const srv = require('child_process').spawn('node', [__dirname + '/../server.js'], { env: { ...process.env, PORT, MOBA_TEST: '1' }, stdio: 'ignore' });
process.on('exit', () => srv.kill());

const line = async hello => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const got = [];
  ws.on('message', (d, bin) => bin || got.push(JSON.parse(d)));
  await new Promise(r => ws.on('open', r));
  const send = m => ws.send(JSON.stringify(m));
  send({ k: 'join', ...hello });
  const last = k => got.filter(m => m.k === k).pop();
  await until(() => last('lobby'));
  const score = () => (got.filter(m => m.st).pop() || { st: { sc: [] } }).st.sc;
  return { send, got, last, score };
};

(async () => {
  const map = M.loadMap(M.cleanMap(MAPS.lane));
  const kinds = t => map.towers.filter(q => q.team === t).map(q => (q.guard ? 'guard' : q.kind)).sort().join();
  ok('one lane, and nothing wrong with the drawing', map.lanes === 1 && !map.notes.length && !map.camps.length, map.notes);
  ok('both sides have the same buildings', kinds(0) === 'guard,guard,inhib,nexus,tower' && kinds(0) === kinds(1), kinds(0));
  /* the lane runs along the squares of the map, so a boulder bounces off its sides like off a flat wall */
  const n = map.nav;
  const edge = side => {
    const l = new Set();
    for (let x = -2900; x <= 2900; x += 20) {
      let y = 0;
      while (y < 900 && n.clr[Math.floor((side * y - n.oy) / n.D) * n.W + Math.floor((x - n.ox) / n.D)] >= 1) y += 5;
      l.add(y);
    }
    return [...l];
  };
  ok('both sides of the lane are one flat line', edge(1).length === 1 && edge(-1).length === 1, edge(1), edge(-1));

  await up(PORT);
  const a = await line({ name: 'A', champ: 'clobber', mode: 'lane' });
  const l = a.last('lobby');
  ok('the room is One Lane with the tools on and one bot a side', l.mapName === 'One lane' && l.lanes === 1 && l.mode === 'practice' && l.bots === 1);
  a.send({ k: 'start' });
  await until(() => a.score().length);
  ok('alone you meet one bot', a.score().length === 2, a.score().length);
  ok('you may use the tools', a.last('go').can);
  a.send({ k: 'pt', a: 'level' });
  ok('a tool works', await until(() => a.score().some(q => q[1] === 'A' && q.includes(2)), 3000), JSON.stringify(a.score()));

  const b = await line({ name: 'B', champ: 'ike', code: l.code });
  await until(() => b.score().length);
  await wait(500);
  ok('a friend takes the place of the bot', b.score().map(q => q[1]).sort().join() === 'A,B', JSON.stringify(b.score()));
  const c = await line({ name: 'C', champ: 'ike', code: l.code });
  await until(() => c.score().length === 3, 3000);
  ok('more friends can join a side', c.score().length === 3);

  a.send({ k: 'stop' });
  await until(() => !a.last('lobby').on);
  a.send({ k: 'room', bots: 0 });
  a.send({ k: 'room', bots: 1e9 });
  await until(() => a.last('lobby').bots === 3);
  ok('never more bots than seats', a.last('lobby').bots === 3);
  process.exit();
})();
