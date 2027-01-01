/* Shift and an ability shows it first (public/aims.js): every champion has all four, with both kits, and every number is there */
const { M, MAPS, ok } = require('./lib.js');
const Aims = require('../public/aims.js');

const world = (key, kind) => {
  const w = M.World(MAPS.arena);
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), foe = w.join('foe', 1, 'eon', { dummy: 1 });
  if (kind) u.def.kit.vKind = kind;
  Object.assign(u, { level: 18, x: -100, px: -100, y: 0, py: 0 });
  Object.assign(u.rank, { q: 5, w: 5, e: 5, r: 3 });
  Object.assign(foe, { x: 150, px: 150, y: 0, py: 0 });
  w.tick();
  return { w, u, foe };
};
/* a pen that only looks at the numbers */
const pen = () => {
  const p = { n: 0, bad: 0, alpha: 1 };
  const see = (...a) => { p.n++; if (a.flat(3).some(v => typeof v === 'number' && !Number.isFinite(v)) || a.some(v => v === undefined)) p.bad++; };
  for (const f of ['circ', 'wedge', 'poly', 'line', 'st', 'fill']) p[f] = see;
  return p;
};

for (const [key, o] of Object.entries(globalThis.Cast.LIST)) {
  if (o.dev) continue;
  for (const kind of o.kit.vKind ? [1, 2] : [0]) {
    const { w, u } = world(key, kind), said = [];
    let good = !!Aims.KEYS[key];
    for (const k of good ? 'qwer' : '') {
      const l = Aims.KEYS[key][k] && Aims.of(w, u, k, { x: 150, y: 20 }), p = pen();
      if (Array.isArray(l)) Aims.draw(p, l, u.x, u.y, { x: 150, y: 20 });
      good = good && !!l && !p.bad && (!Array.isArray(l) || p.n > 0 || l.some(s => typeof s.pick === 'string'));
      said.push(`${k} ${Array.isArray(l) ? l.map(s => Object.keys(s)[0]).join('+') : l}`);
    }
    ok(`${o.name}${kind ? ' kit ' + kind : ''}: ${said.join(', ')}`, good);
  }
}

const { w, u, foe } = world('ike', 2), pick = c => Aims.of(w, u, 'r', c).find(s => s.pick).pick;
ok('Ike R shows whoever the rules would take', pick({ x: 160, y: 10 }) === foe);
ok('and says so with nobody at the cursor', typeof pick({ x: -900, y: 900 }) === 'string');

const s = world('snorkel', 1), shows = () => Object.keys(Aims.of(s.w, s.u, 'r', { x: 150, y: 0 })[0])[0], first = shows();
s.u.st = 1;
ok('Snorkel R shows the spray first, then the sniper shot', first === 'cone' && shows() === 'lane');

const t = world('tarot'), tq = () => Aims.of(t.w, t.u, 'q', { x: 150, y: 0 }), key = k => { t.w.send('me', { k, x: 150, y: 0 }); for (let i = 0; i < 6; i++) t.w.tick(); };
ok('Tarot Q with Shift is the key alone: she holds it', tq() === 'now');
key('r');
ok('in her R it shows where the next card will land', t.u.taR > 0 && !!tq()[0].shape);
