/* The painted coast (public/coast.js) only draws: the same walls and ways as the map it was made from, the same shapes from the copy sent to the worker, and nothing tall where it would hide a street */
const { ok } = require('./lib.js');
require('../public/maps.js');
require('../public/pieces.js');
require('../public/city.js');
require('../public/coast.js');
const { Coast, Pieces, MAPS, Moba } = globalThis;
const tri = p => p.slice(2).map((_, i) => [0, i + 1, i + 2]); // good enough here, the page asks three.js
const tools = { rng: Pieces.rng, tri }, opts = { seed: 7, picture: false };
const load = d => Moba.loadMap(Moba.cleanMap(d));
const M = load(MAPS.coast), T = load(MAPS.train);

ok('the coast has the walls, towers and ways of the train map', JSON.stringify([M.walls, M.towers, M.brush, [...M.nav.clr]]) === JSON.stringify([T.walls, T.towers, T.brush, [...T.nav.clr]]));
ok('other maps know nothing of it', !T.art && !T.zones);
ok('zones come in pairs, one for each side', M.zones.length === 4 && ['dam', 'road'].every(k => M.zones.filter(z => z.type === k).length === 2));
ok('a zone of no known kind becomes rocks', Moba.cleanMap({ ...MAPS.coast, shapes: [...MAPS.coast.shapes, { k: 'zone', type: 'x', pts: [[0, 0], [9, 0], [9, 9]] }] }).shapes.pop().type === 'rocks');
ok('cleaning twice changes nothing', JSON.stringify(Moba.cleanMap(Moba.cleanMap(MAPS.coast))) === JSON.stringify(Moba.cleanMap(MAPS.coast)));

const numbers = c => JSON.stringify([Object.values(c.layers).map(g => Array.from(g.v)), c.towers.map(t => [t.x, t.y, Array.from(t.layers.solid.v)])]);
const a = Coast.build(Coast.plain(M), opts, tools);
ok('the copy that is sent makes the same coast', numbers(a) === numbers(Coast.build(structuredClone(Coast.plain(M)), opts, tools)));
ok('every corner is a number', Object.values(a.layers).every(g => g.v.every(Number.isFinite)), a.layers.solid.v.length / 27);

/* whatever stands over the height of a wall: follow the line from its top to the camera's other side, the street there must not be hidden */
const W = Coast.read(Coast.plain(M), opts), v = a.layers.solid.v;
let high = 0, hides = 0;
for (let i = 0; i < v.length; i += 9) {
  const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
  if (z < 140) continue;
  high++;
  if (W.walk(x, y + z * .6)) hides++; // the camera looks down at 56 degrees, so something z tall covers .67 z behind it
}
ok('tall things hide no street', hides < high * .004, `${hides} of ${high}`);

/* the same art on another layout */
for (const [name, d] of [['the drawn map', { ...MAPS.drawn, art: 'coast' }], ['one lane', { ...MAPS.lane, art: 'coast', shapes: [...MAPS.lane.shapes, { k: 'zone', type: 'road', pts: [[-5000, -1200], [0, -1200], [0, 1200], [-5000, 1200]] }] }]]) {
  const c = Coast.build(Coast.plain(load(d)), opts, tools);
  ok(`${name}: it can be painted too`, c.layers.solid.v.length > 1e4 && Object.values(c.layers).every(g => g.v.every(Number.isFinite)));
}
