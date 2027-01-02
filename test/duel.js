/* Bot arena, on a real server: you against one bot in a tiny room, in rounds, and a friend who takes the bot's place */
const { M, MAPS, ok, wait, up, until, ports } = require('./lib.js');
const WebSocket = require('ws');

{
  const w = M.World(M.cleanMap(MAPS.duel));
  const u = w.join('me', 0, 'gimbal');
  w.tool(u, { a: 'level', n: 9 });
  const b = w.addBot(1, 'clobber', { mode: 'fight', level: 6 });
  w.tool(u, { a: 'round' });
  ok('the room is empty: no towers, minions or camps', !w.camps.length && w.units.length === 2);
  ok('the bot gets your level', b.level === 9, b.level);
  ok('they start on their own side, facing each other', u.x < -500 && b.x > 500 && u.fx === 1 && b.fx === -1);
  const n = w.map.nav;
  const even = n.clr.every((v, i) => v < 1 || w.nav.walkable(-(n.ox + ((i % n.W) + .5) * n.D), -(n.oy + (Math.floor(i / n.W) + .5) * n.D)) || v < 90);
  ok('walls and bushes, the same for both sides', w.map.walls.length === 4 && w.map.brush.length === 2 && even);
  b.mode = '';
  b.bot = false;
  const ms = M.World(M.cleanMap(MAPS.lane)).join('x', 0, 'gimbal').ms;
  w.send('me', { k: 'move', x: 0, y: 0 });
  for (let i = 0; i < 60; i++) w.tick();
  ok('nobody walks faster than in a match', Math.abs(u.x + 650) < ms * 1.02, u.x + 650);
  b.bot = true;
  w.shots.push({ x: 0, y: 0, dx: 1, dy: 0, v: 0, r: 1, by: u, team: 0, len: 9 });
  w.hack.hurt(u, 100);
  u.cd.q = 9;
  w.hack.hurt(b, 1e5);
  ok('the bot dies', b.dead);
  for (let i = 0; i < 60; i++) w.tick();
  ok('a moment later nothing has changed yet', b.dead && u.hp < u.max);
  for (let i = 0; i < 100; i++) w.tick();
  ok('then a new round: both full, on their sides, everything ready', !b.dead && u.hp === u.max && u.x < -500 && b.x > 500 && !u.cd.q && !w.shots.length);
}

/* somebody in a bush cannot be seen from outside, and the bots find them without cheating */
{
  const w = M.World(M.cleanMap(MAPS.duel));
  const u = w.join('me', 0, 'gimbal');
  const put = (q, x, y) => Object.assign(q, { x, y, px: x, py: y, order: null, path: null });
  const b = w.addBot(1, 'clobber', { mode: 'fight', level: 6 });
  const mid = p => [p.reduce((n, v) => n + v.x, 0) / p.length, p.reduce((n, v) => n + v.y, 0) / p.length];
  const bush = w.map.brush.map(mid).find(p => p[0] > 0);
  put(u, ...bush);
  put(b, 0, 0);
  for (let i = 0; i < 8; i++) w.tick();
  ok('a bush hides you', !w.sees(1, u) && w.sees(0, b));
  let s = 0;
  while (u.hp === u.max && s++ < 60 * 15) w.tick();
  ok('the bot comes looking and finds you', s < 60 * 15, (s / 60).toFixed(1) + ' s');
  /* one on each side of the long wall on the left */
  const [x, y] = w.map.walls.map(mid).find(p => p[0] < 0 && p[0] > -250);
  put(u, x - 110, y - Math.sign(y) * 165);
  put(b, x + 110, y + Math.sign(y) * 165);
  u.shownT = 0; // attacking gives away where they are for a moment
  w.shots = [];
  b.bot = false;
  for (let i = 0; i < 8; i++) w.tick();
  ok('a wall is in the way of sight', !w.sees(1, u));
  w.team[0].kills = 3;
  u.score.kills = 3;
  w.tool(u, { a: 'reset' });
  ok('reset: no kills, both full on their sides', !w.team[0].kills && !u.score.kills && u.hp === u.max && u.x < -500 && b.x > 500);
}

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
  const names = () => (got.filter(m => m.st).pop() || { st: { sc: [] } }).st.sc.map(q => q[1]).sort().join();
  return { send, last, names };
};

(async () => {
  await up(PORT);
  const a = await line({ name: 'A', champ: 'clobber', mode: 'duel' });
  const l = a.last('lobby');
  ok('the room is the bot arena with the tools on', l.duel && l.mode === 'practice' && l.mapName === 'Bot arena');
  a.send({ k: 'room', foe: 'gimbal' });
  a.send({ k: 'map', key: 'city' });
  await until(() => a.last('lobby').foe === 'gimbal');
  a.send({ k: 'start' });
  ok('you meet the bot you picked', await until(() => a.names() === 'A,Bot Gimbal', 3000), a.names());
  ok('the room keeps its map', a.last('go').map.duel === 1);
  a.send({ k: 'pt', a: 'foe', key: 'crow' });
  ok('the opponent changes in the middle of it', await until(() => a.names() === `A,Bot ${M.CHAMPS.crow.name}`, 3000), a.names());
  a.send({ k: 'pt', a: 'side' });
  await wait(600);
  ok('after switching sides there is still one bot', a.names().split(',').length === 2, a.names());
  const b = await line({ name: 'B', champ: 'ike', code: l.code });
  ok('a friend takes the place of the bot', await until(() => a.names() === 'A,B', 3000), a.names());
  b.send({ k: 'bye' });
  ok('and when they leave, the bot is back', await until(() => /^A,Bot/.test(a.names()), 3000), a.names());
  process.exit();
})();
