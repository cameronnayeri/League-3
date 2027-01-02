/* Minions in full matches on every map: nobody gets stuck, nobody walks past a tower that can be hit, towers fall from the outside in,
   and the rules for who they go for. One side is twice as strong, so there is a push to look at */
const { M, MAPS, ok } = require('./lib.js');
let seed = 5;
Math.random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const near = (a, b, gap) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r <= gap;

for (const [key, minutes] of [['train', 7], ['city', 7], ['lane', 8], ['drawn', 4]]) {
  const w = M.World(M.cleanMap(MAPS[key]));
  const seen = new Map();
  const fell = [];
  let count = 0;
  let stuck = 0;
  let skipped = 0;
  const spot = (u, b) => (b.x - w.map.spawn0.x) * u.ux + (b.y - w.map.spawn0.y) * u.uy;
  for (let i = 1; w.t < minutes * 60 && !w.over; i++) {
    w.tick();
    for (const e of w.events) if (e.k === 'fall') fell.push(e.t);
    if (i % 15) continue;
    for (const u of w.units) {
      if (u.kind !== 'minion' || u.dead) continue;
      let s = seen.get(u);
      if (!s) {
        seen.set(u, (s = { x: u.x, y: u.y, t: w.t, past: 0 }));
        count++;
        if (!u.team) for (const k of ['ad', 'max', 'hp']) u[k] *= 2;
      }
      if (Math.hypot(u.x - s.x, u.y - s.y) > 90 || u.wind || u.atk > 0) Object.assign(s, { x: u.x, y: u.y, t: w.t, told: false });
      else if (w.t - s.t > 3 && !s.told) {
        s.told = true;
        stuck++;
      }
      /* close to a tower of its lane that can be hit, nobody to fight, and still not going for it */
      const open = w.units.some(b => b.kind === 'building' && b.team !== u.team && b.lane === u.lane && !b.gone && w.open(b) && near(u, b, 350));
      s.past = open && !u.tgt && !u.home ? s.past + 1 : 0;
      if (s.past === 4) skipped++;
    }
  }
  ok(`${key}: at most 1 in 100 minions stands still for 3 seconds without a reason`, stuck <= count / 100, stuck, 'of', count);
  ok(`${key}: nobody walks past a tower that can be hit`, !skipped, skipped);
  ok(`${key}: the strong side breaks towers`, fell.length > 0 && fell.every(t => t.team === 1), fell.length);
  const order = [...new Set(fell.map(t => t.lane))].filter(l => l >= 0).every(l => {
    const outs = fell.filter(t => t.lane === l).map(t => t.out);
    return outs.every((v, i) => !i || v <= outs[i - 1]);
  });
  ok(`${key}: from the outside in`, order);
}

/* every tower in a lane can be hit before the one behind it, and the nexus never first */
for (const key of ['train', 'city', 'lane', 'drawn']) {
  const w = M.World(M.cleanMap(MAPS[key]));
  const bs = w.units.filter(u => u.kind === 'building' && u.team === 1);
  const lanes = [...new Set(bs.filter(b => b.lane >= 0 && b.type !== 'nexus').map(b => b.lane))];
  const first = lanes.every(l => w.open(bs.filter(b => b.lane === l && b.type !== 'nexus').sort((a, b) => b.out - a.out)[0]));
  ok(`${key}: at the start the outer towers can be hit, the nexus can not`, first && !w.open(bs.find(b => b.type === 'nexus')));
}

/* who they go for */
const scene = () => {
  const w = M.World(M.cleanMap(MAPS.lane));
  while (!w.units.some(u => u.kind === 'minion')) w.tick();
  w.opt.waves = false;
  const all = w.units.filter(u => u.kind === 'minion');
  const pick = (team, type) => all.find(u => u.team === team && u.type === type);
  const keep = (...l) => (w.units = w.units.filter(u => u.kind !== 'minion' || l.includes(u)));
  const put = (u, x, y) => Object.assign(u, { x, y, px: x, py: y, think: 0, i: 2 });
  const run = s => {
    for (let i = 0; i < s * 60; i++) w.tick();
  };
  return { w, pick, keep, put, run };
};
{
  const { w, pick, keep, put, run } = scene();
  const a = pick(0, 'caster');
  const b = pick(1, 'melee');
  keep(a, b);
  const foe = w.join('foe', 1, 'clobber');
  const pal = w.join('pal', 0, 'clobber');
  w.cheat.god = true;
  put(a, 0, 0);
  put(b, 250, 250);
  put(foe, 150, 0);
  put(pal, 0, 200);
  for (const u of [a, b]) u.hp = u.max = 1e6;
  run(0.5);
  ok('a minion before a champion, even when the champion is closer', a.tgt === b, a.tgt && a.tgt.kind);
  w.send('foe', { k: 'attack', id: pal.id });
  for (let i = 0; i < 180 && a.tgt !== foe; i++) w.tick();
  ok('a champion who hits a champion of theirs comes first', a.tgt === foe);
  w.send('foe', { k: 'move', x: 1600, y: 1600 });
  run(4);
  ok('and after that they go back to the minion', a.tgt === b, a.tgt && a.tgt.kind);
}
{
  const { w, pick, keep, put, run } = scene();
  const a = pick(0, 'melee');
  const b = pick(1, 'melee');
  keep(a, b);
  const tower = w.units.find(u => u.kind === 'building' && u.team === 1 && u.type === 'tower' && !u.guard);
  w.opt.towers = false;
  for (const u of [a, b]) u.hp = u.max = 1e6;
  put(b, -2400, -2400);
  put(a, tower.x - 500, tower.y - 500);
  run(4);
  ok('with nobody else there they hit the tower', a.tgt === tower && near(a, tower, a.range));
  put(b, tower.x - 100, tower.y - 420);
  b.hp = b.max = 1e6;
  run(3);
  ok('and turn to enemy minions who come to defend it', a.tgt === b, a.tgt && a.tgt.kind);
}
