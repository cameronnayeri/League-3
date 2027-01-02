/* Who attacks the dragon, baron or a camp stays hidden from a team without sight there. Attacking a champion still shows them */
const { M, MAPS, ok } = require('./lib.js');
const TICK = M.TICK;
for (const key of ['clobber', 'snorkel', 'smokey', 'crow']) {
  const w = M.World(MAPS.train);
  w.rules.firstWave = w.nextWave = 1e9;
  w.join('blue', 0, 'eon', { dummy: 1 }); // at home
  const u = w.join('red', 1, key);
  const hits = (t, s) => {
    let hit = 0, seen = 0, shown = 0, was = u.atk;
    for (let i = 0; i < 10; i++) w.tick(); // sight is worked out every few steps
    w.send('red', { k: 'attack', id: t.id });
    for (let i = 0; i < s / TICK; i++) {
      w.tick();
      u.hp = u.max; u.mp = u.mmax; if (!t.dead) t.hp = t.max;
      if (u.atk > was + .1) hit++; // the time to the next attack starts over: one has left
      was = u.atk;
      if (w.sees(0, u)) seen++;
      if (u.shownT > 0) shown++;
    }
    return { hit, seen, shown };
  };
  for (const who of ['dragon', 'baron', 'wolves']) {
    const c = w.camps.find(c => c.type === who);
    c.next = 0;
    for (let i = 0; i < 60 && !c.up; i++) w.tick();
    const m = w.units.find(q => q.kind === 'monster' && q.camp === c && !q.dead);
    if (!ok(`${key}: there is a monster (${who})`, !!m)) continue;
    const a = u.r + m.r + 60;
    Object.assign(u, { x: m.x + a, y: m.y, px: m.x + a, py: m.y, path: null, order: null, shownT: 0 });
    const r = hits(m, 4);
    ok(`${key} attacks ${who} and the other team does not see it`, r.hit > 0 && !r.seen, r.hit + ' attacks');
    c.next = 1e9;
    u.order = null;
  }
  const d = w.join('pal', 0, 'eon', { dummy: 1 });
  Object.assign(d, { x: u.x + 150, y: u.y, px: u.x + 150, py: u.y });
  const r = hits(d, 4);
  ok(`${key}: attacking a champion still shows them`, r.hit > 0 && r.shown > 0, r.hit + ' attacks');
}
