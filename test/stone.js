/* Boulder's stone in style 2 (public/fx/stone.js, boulder-cel.js, restyle.js): one mistake never takes his rocks away for the rest of a match */
const { ok } = require('./lib.js');
const path = require('path'), fx = f => require(path.join(__dirname, '..', 'public', 'fx', f));
globalThis.window = {};
const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : any(), apply: () => any(), construct: () => any() });
class Buffer { constructor(array) { this.array = array; } }
class Geometry { setAttribute() {} setDrawRange(_, n) { this.n = n; } }
const said = [], real = console.error; console.error = t => said.push(String(t));
const env = { wipe: [], NOW: 1, FDT: .02, off: () => false, paints: any(), styleTest: { like: {} }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fx() {}, unitOf: () => null, drawn() {}, drawnFor() {}, light() {},
  R: { three: { BufferGeometry: Geometry, BufferAttribute: Buffer, ShaderMaterial: class {} }, single: geo => ({ geo }), ask() {} } };
env.paints = { ...Object.fromEntries(['use', 'finish', 'along', 'longer'].map(k => [k, () => 1])), kit: () => true, cast: o => ({ ...o, C: [o.x, o.y, 0] }), clamp: env.clamp };
window.FX = { get: id => id === 'style.look' ? 1 : 1 };
fx('stone.js'); fx('boulder-cel.js'); fx('restyle.js');
Object.assign(env, window.Effects.stone(env)); Object.assign(env, window.Effects.restyle(env));
const boulder = { id: 7, key: 'boulder', kind: 'champ', x: 0, y: 0, fx: 1, fy: 0 }, rock = { id: 4, k: 'boulder', key: 'boulder', x: 0, y: 0, dx: 1, dy: 0, w: 75, v: 600, len: 900 };
/* one picture: how many corners of stone it draws */
const picture = f => { const items = []; if (f) f(); env.restyleStep(.02, items); const it = items.find(q => q.model && q.model.geo); return it ? it.model.geo.n : 0; };
const rolls = () => env.restyled('shot', rock, { dx: 1, dy: 0 });
const whole = picture(rolls); ok('his rock is drawn', whole > 0, whole);
/* a red rock explodes that this page has not seen, or that is already gone from it */
for (let i = 0; i < 5; i++) picture();
const blast = picture(() => env.restyled('show', { s: 'rockblast', u: boulder, x: 400, y: 0, r: 200 })); ok('a red rock nobody saw coming still bursts into pieces', blast > 0 && !said.length, blast, said[0]);
for (let i = 0; i < 200; i++) picture();
ok('and the next rock is drawn as before', picture(rolls) === whole, picture(rolls), whole);
/* a broken piece goes away alone */
env.stone.throwOut({ sides: null, x: 0, y: 0, z: 50, vx: 0, vy: 0, vz: 0 }); const beside = picture(rolls);
ok('a broken piece never takes the rest along', beside === whole && picture(rolls) === whole && said.length === 1, beside, whole, said.length);
/* neither does a mistake in his step */
const draw = env.stone.draw; env.stone.draw = () => { throw new Error('on purpose'); }; picture(rolls); picture(rolls); env.stone.draw = draw; picture(rolls);
ok('a mistake in one picture is told once and gone in the next', picture(rolls) === whole && said.length === 2, said.length);
/* thrown by somebody this page cannot see: it only knows a number for him */
const far = { ...rock, id: 9, key: undefined, by: 7, y: 600 }; ok('a rock from somebody out of sight is drawn in the same style', picture(() => { ok('and so is his wall', env.restyled('zone', { k: 'bouldercurve', own: 7, x: 900, y: 0, r: 400, fx: 0, fy: .5, half: 40, t: 1, d: 5 })); return env.restyled('shot', far, { dx: 1, dy: 0 }) || ok('it is not', false); }) > whole);
console.error = real;
