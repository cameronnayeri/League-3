/* The city is made behind the page (works.js), from a copy that was sent there. It has to be the same city as the one made from the map itself */
const { ok } = require('./lib.js');
require('../public/maps.js');
require('../public/pieces.js');
require('../public/city.js');
const { City, Pieces, MAPS, Moba } = globalThis;
const tri = p => p.slice(2).map((_, i) => [0, i + 1, i + 2]); // good enough here, the page asks three.js
const numbers = c => JSON.stringify([Object.values(c.layers).map(g => Array.from(g.v)), c.auto, c.smog, c.towers.map(t => [t.x, t.y, Array.from(t.layers.solid.v)])]);

for (const k of ['city', 'train', 'lane', 'arena']) {
  const M = Moba.loadMap(Moba.cleanMap(MAPS[k]));
  const make = m => City.build(m, { ...City.DEFAULT, towers: false }, { rng: Pieces.rng, tri });
  const a = make(M);
  ok(`${k}: the copy that is sent makes the same city`, numbers(a) === numbers(make(structuredClone(City.plain(M)))), a.buildings);
  const v = a.layers.solid.v;
  const cuts = Pieces.cut(v, 1300);
  ok(`${k}: no triangle is lost in the pieces`, cuts.reduce((s, q) => s + q.P.length / 9, 0) === v.length / 27, cuts.length);
  ok(`${k}: every corner is a number`, cuts.every(q => [q.P, q.U, q.C, q.N].every(l => l.every(Number.isFinite))));
}

/* a map made ahead is sent as a copy too, and has to give the same walls */
const doc = Moba.cleanMap(MAPS.city);
const raw = globalThis.makeMap(doc);
globalThis.editMap(raw, doc.edits);
const sent = structuredClone(raw);
const a = Moba.loadMap(doc);
const b = Moba.loadMap(doc, { k: JSON.stringify({ ...doc, edits: 0, bld: 0, off: 0 }), raw: sent });
ok('a map made ahead has the same walls', JSON.stringify([a.walls, a.brush, a.towers, [...a.nav.clr]]) === JSON.stringify([b.walls, b.brush, b.towers, [...b.nav.clr]]), a.walls.length);
