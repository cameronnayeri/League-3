/* The start of a match: time to shop and walk before the first minions, and what bots do until then */
const { M, MAPS, ok } = require('./lib.js');
for (const key of ['train', 'lane']) {
  const w = M.World(M.cleanMap(MAPS[key])), bots = [0, 0, 1, 1].map((t, i) => w.addBot(t, ['clobber', 'snorkel', 'nue', 'gimbal'][i], { mode: 'fight', skill: 'medium' }));
  const first = w.rules.firstWave, out = new Map(), minion = () => w.units.some(u => u.kind === 'minion');
  let came = 0, hurt = 0;
  while (!came && w.t < first + 5) {
    w.tick();
    if (minion()) came = w.t;
    for (const u of bots) { if (u.hp < u.max - 1) hurt++; if (u.atPad === false && !out.has(u)) out.set(u, w.t); }
  }
  ok(key + ': minions come when the count is over', Math.abs(came - first) < .1, came.toFixed(1));
  ok(key + ': bots shop first, then all leave in time', out.size === 4 && [...out.values()].every(t => t > 2 && t < first - 4), [...out.values()].map(t => t.toFixed(1)).join(' '));
  ok(key + ': nobody is hurt before that', !hurt);
}
{
  const w = M.World(M.cleanMap(MAPS.train));
  w.set('rules.waveEvery', 10);
  while (w.t < 12) w.tick();
  ok('a shorter time between waves does not bring the first one early', w.wave === 0);
  w.set('rules.firstWave', 14);
  while (w.t < 13.9) w.tick();
  const before = w.wave;
  while (w.t < 14.1) w.tick();
  ok('the slider moves the first wave', before === 0 && w.wave === 1);
}
