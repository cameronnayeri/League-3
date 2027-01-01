/* The cowgirl: only a ranged basic attack so far, nothing that has to do with abilities gets in the way, and her model has what the page looks for */
const { M, MAPS, ok } = require('./lib.js'), fs = require('fs'), path = require('path'), Y = 2130;
const mk = () => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow'), ev = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y });
  const d = w.hack.dummy(0, Y, 'eon');
  d.max = d.hp = 9e4;
  return { w, u, d, ev, go(s) { for (let i = 0; i < s * 60; i++) { w.tick(); for (const e of w.events) ev.push(e.k + (e.s ? ':' + e.s : '')); } } };
};
{
  const t = mk();
  t.w.send('me', { k: 'attack', id: t.d.id });
  t.go(3);
  const n = t.ev.filter(e => e === 'loose').length;
  ok('her shots fly and hurt', n >= 2 && t.ev.includes('struck') && t.d.hp < t.d.max, n);
  t.w.send('me', { k: 'q', x: 0, y: Y });
  t.go(.1);
  ok('Q says that she has none', t.ev.includes('no:Crow has no abilities yet'));
  t.w.tool(t.u, { k: 'pt', a: 'level', n: 18 });
  ok('level 18 has nothing to learn', t.u.level === 18 && t.u.pts === 0 && [...'qwer'].every(k => !t.u.rank[k]));
}
{
  const t = mk(), b = t.w.addBot(1, 'crow', { mode: 'fight', level: 6, x: -200, y: Y });
  t.u.hp = t.u.max = 9e4;
  t.go(8);
  ok('a bot fights with her', t.u.hp < t.u.max && b.pts === 0);
}
{
  const at = f => path.join(__dirname, '../public/assets', f), b = fs.readFileSync(at('crow.glb')), J = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), names = new Set(J.nodes.map(n => n.name));
  ok('her model has bones for the braid and the wheat', names.has('hair0_7') && names.has('wheat0_3') && names.has('handR'));
  ok('her jacket has bones for the long cape and the one over her shoulders', ['tail0_0', 'tail8_3', 'cape0_0', 'cape7_1'].every(n => names.has(n)));
  ok('and the moves the game plays', ['idle', 'walk', 'attack'].every(n => J.animations.some(a => a.name === n)));
  /* one key is only how they rest, the export writes that for every bone */
  const loose = J.animations.flatMap(a => a.channels.filter(c => J.accessors[a.samplers[c.sampler].output].count > 1).map(c => J.nodes[c.target.node].name)).filter(n => /^(hair|wheat|tail|cape)\d/.test(n));
  ok('no move holds what swings by itself', !loose.length, loose[0]);
  const H = require('../public/holds.js'), gun = (H.LIST.crow || {}).repeater;
  const D = fs.readFileSync(path.join(__dirname, '../public/fx/drawn-sheets.js'), 'utf8'), cel = fs.readFileSync(path.join(__dirname, '../public/fx/crow-cel.js'), 'utf8');
  const want = [...new Set(cel.match(/'crow(fl[abc]|hit[ab]|bolt|trail|smoke|wisp)'/g).map(q => q.slice(1, -1)))];
  ok('every drawing of her shot is there', want.length === 9 && want.every(n => D.includes(`"${n}-small-2"`) && fs.existsSync(at(`fx/drawn-${n}-small-2.png`))), want.length);
  ok('her repeater is there to hold', gun && gun.on === 'handR' && fs.existsSync(at(gun.file)));
}
