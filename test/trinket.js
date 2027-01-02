/* the trinket on key 4: what it shows, for how long, and to whom */
const { M, MAPS, ok } = require('./lib.js');
const TICK = M.TICK, T = M.World(MAPS.train).num.TRINKET;
const mk = () => {
  const w = M.World(MAPS.train);
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, 'clobber'), foe = w.join('foe', 1, 'eon', { dummy: 1 });
  const put = (q, x, y) => Object.assign(q, { x, y, px: x, py: y, path: null, order: null });
  const go = s => { for (let i = 0; i < s / TICK; i++) w.tick(); };
  return { w, u, foe, put, go };
};
const t = mk(), { w, u, foe } = t;
/* a spot in smoke with open street 500 away */
const n = w.map.nav, mid = p => ({ x: p.reduce((a, v) => a + v.x, 0) / p.length, y: p.reduce((a, v) => a + v.y, 0) / p.length });
let at, from;
for (const p of w.map.brush.map(mid)) for (let a = 0; a < 6.28 && !from; a += .2) { const q = { x: p.x + Math.cos(a) * 500, y: p.y + Math.sin(a) * 500 }; if (w.bushAt(p.x, p.y) && !w.bushAt(q.x, q.y) && w.nav.walkable(q.x, q.y) && w.nav.walkable(p.x, p.y)) { at = p; from = q; } }
ok('there is smoke with a street next to it', !!from);
t.put(u, from.x, from.y); t.put(foe, at.x, at.y); t.go(.3);
ok('an enemy in smoke is hidden', !w.sees(0, foe));
w.send('me', { k: 't', x: at.x, y: at.y }); w.tick(); w.tick();
ok('the trinket shows them at once', w.sees(0, foe) && w.lit(0, at.x, at.y));
ok('they stay revealed', Math.abs(foe.revT - T.show) < .1);
ok('it is on cooldown', Math.abs(u.cd.t - T.cd) < .1);
ok('only the circle is seen, and only by that team', !w.lit(1, at.x, at.y) === !w.inBush[1].has(w.bushAt(at.x, at.y)) && w.zones.filter(z => z.k === 'scout').length === 1);
ok('the enemy in it is told about the circle', w.view(1).zones.some(z => z.k === 'scout'));
w.send('me', { k: 't', x: at.x, y: at.y }); w.tick();
ok('not twice', w.zones.filter(z => z.k === 'scout').length === 1);
t.go(T.dur - 1);
ok('still seen near the end', w.sees(0, foe));
t.go(1.3);
ok('hidden again after it', !w.sees(0, foe) && !w.zones.some(z => z.k === 'scout'));

const f = mk();
f.put(f.u, from.x, from.y); f.put(f.foe, at.x, at.y); f.go(.3);
f.w.send('me', { k: 't', x: from.x + 5000, y: from.y }); f.w.tick();
const z = f.w.zones.find(q => q.k === 'scout');
ok('too far away goes as far as it reaches', Math.abs(Math.hypot(z.x - from.x, z.y - from.y) - T.range) < 2);
f.w.tick();
const wall = []; for (let a = 0; a < 6.28; a += .1) for (const r of [100, 200, 300]) { const q = { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r }; if (!f.w.lit(0, q.x, q.y)) wall.push(q); }
ok('every spot in the circle is seen, walls or not', wall.length === 0, wall.length);
f.put(f.foe, f.u.x + 100, f.u.y); f.u.stun = 1; f.u.cd.t = 0; f.w.send('me', { k: 't', x: 0, y: 0 }); f.w.tick();
ok('not while stunned', f.u.cd.t === 0);

