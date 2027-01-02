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
  /* a boulder and Drunk's wave leave the wall the way a ball would, on the slanted sides and in the round ends.
     Spots are along the lane and across it, the mirror line of the wall is worked out here by hand */
  const C = Math.SQRT1_2;
  const spin = (a, b) => ({ x: (a - b) * C, y: (a + b) * C });
  const off = (key, k, from, way, normal) => {
    const w = M.World(M.cleanMap(MAPS.lane));
    const u = w.join('me', 0, key);
    w.nextWave = 1e9;
    for (const q of w.units) if (q.kind === 'building') q.range = 0;
    w.hack.level(u);
    w.send('me', { k: 'rank', a: 'q' });
    w.tick();
    Object.assign(u, spin(-1900, 0));
    w.send('me', { k: 'q', ...spin(-1500, 0) });
    let s;
    for (let i = 0; i < 60 && !(s = w.shots.find(q => q.k === k)); i++) w.tick();
    const d = spin(...way);
    Object.assign(s, spin(...from), { dx: d.x, dy: d.y, len: 3000 });
    for (let i = 0; i < 300 && s.dx === d.x && s.dy === d.y; i++) w.tick();
    const nn = normal(s.x * C + s.y * C, s.y * C - s.x * C);
    const m = spin(...nn);
    const into = d.x * m.x + d.y * m.y;
    const dot = s.dx * (d.x - 2 * into * m.x) + s.dy * (d.y - 2 * into * m.y);
    return (Math.acos(Math.min(1, dot)) * 180) / Math.PI;
  };
  const flat = (a, b) => [0, -Math.sign(b)];
  const round = (a, b) => {
    const x = -3750 - a;
    const l = Math.hypot(x, b);
    return [x / l, -b / l];
  };
  for (const [key, k] of [['boulder', 'boulder'], ['drunk', 'booze']]) {
    const side = [];
    const end = [];
    for (const deg of [20, 45, 70, 90, 115, 150]) {
      const t = (deg * Math.PI) / 180;
      for (const f of [1, -1]) side.push(off(key, k, [600, 0], [Math.cos(t), Math.sin(t) * f], flat));
      for (const f of [1, -1]) end.push(off(key, k, [-4150, 150 * f], [-Math.sin(t), Math.cos(t) * f], round));
    }
    ok(key + ' bounces cleanly off the sides', Math.max(...side) < 0.5, side.map(v => v.toFixed(1)).join());
    ok(key + ' bounces cleanly in the round ends', Math.max(...end) < 2, end.map(v => v.toFixed(1)).join());
  }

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

  /* the host picks champions for bots, the others are random and nobody doubles by chance */
  for (const m of [{ t: 1, i: 0, v: 'gimbal' }, { t: 1, i: 2, v: 'crow' }, { t: 0, i: 2, v: 'nue' }]) a.send({ k: 'room', pick: m });
  for (const m of [{ t: 2, i: 0, v: 'gimbal' }, { t: 0, i: 7, v: 'gimbal' }, { t: 1, i: 1, v: 'beebo' }, 5]) a.send({ k: 'room', pick: m });
  c.send({ k: 'room', pick: { t: 1, i: 0, v: 'ike' } });
  await wait(300);
  a.send({ k: 'start' });
  await until(() => a.last('lobby').on);
  await until(() => a.score().length === 6, 3000);
  const bots = a.score().map(q => q[1]).filter(n => /^Bot /.test(n));
  const people = a.last('lobby').all;
  const want = [[1, 0, 'Bot Gimbal'], [1, 2, 'Bot Rook'], [0, 2, 'Bot Goro']].filter(([t, i]) => i >= people.filter(p => p.team === t).length);
  ok('bots play what the host picked', want.length && want.every(q => bots.includes(q[2])), bots.join());
  ok('bad picks and picks of a guest do nothing', JSON.stringify(a.last('lobby').picks) === '[["","","nue"],["gimbal","","crow"]]', JSON.stringify(a.last('lobby').picks));
  ok('random bots never double', new Set(bots).size === bots.length, bots.join());
  process.exit();
})();
