// the ability the game suggests for the next point: every champion has an order, and following it spends every point
const { M, MAPS, ok } = require('./lib.js');

for (const key of Object.keys(M.CHAMPS)) {
  const def = M.CHAMPS[key];
  if (def.dev) continue;
  ok(key + ' has an order', [...(def.learn || '')].sort().join('') === 'eqw', def.learn);
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, key);
  const got = [];
  const spend = () => {
    for (let k; (k = w.advise(u)); ) {
      w.send('me', { k: 'rank', a: k });
      w.tick();
      got.push(k);
      if (got.length > 30) return;
    }
  };
  spend();
  while (u.level < 18) {
    w.hack.level(u);
    spend();
  }
  const all = got.join('');
  ok(key + ' learns all three first', all.slice(0, 3) === def.learn, all);
  ok(key + ' takes R at 6, 11 and 16', [5, 10, 15].every(i => all[i] === 'r'));
  ok(key + ' fills up the first one by level 9', all.slice(0, 9).split(def.learn[0]).length === 6);
  ok(key + ' spends everything', all.length === 18 && !u.pts && 'qwe'.split('').every(k => u.rank[k] === 5) && u.rank.r === 3);
  ok(key + ' has nothing left to suggest', !w.advise(u));
}
