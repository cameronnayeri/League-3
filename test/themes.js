/* The library of themes (public/fx/themes*.js): every group file loads, every theme has what the Workshop needs, no two share a name, and each has its picture */
const { ok } = require('./lib.js');
const fs = require('fs'), path = require('path'), pub = path.join(__dirname, '..', 'public');
globalThis.window = globalThis;
/* stands in for all the drawing tools */
const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : any(), apply: () => any(), construct: () => any() });
const wrong = [];
console.error = m => wrong.push(m);
require(path.join(pub, 'fx', 'themes.js'));
for (const [group] of Themes.GROUPS) {
  let why = '';
  try { require(path.join(pub, 'fx', `themes-${group}.js`)); } catch (e) { why = e.message; }
  ok(`themes-${group}.js loads`, !why, why);
}
const list = Themes.list(any());
ok('no mistakes and no key twice', !wrong.length, wrong.join('\n'));
ok('there are themes', list.length > 0, list.length);
const names = list.map(e => e.name);
ok('no name twice', new Set(names).size === names.length, names.filter((n, i) => names.indexOf(n) !== i).join(', '));
for (const e of list) {
  const bad = [!/^[a-z0-9]+$/.test(e.key) && 'key', !e.name && 'name', !(e.say && !e.say.includes('\u2014')) && 'say', ![2, 5].includes(e.style) && 'style', !(e.lasts > 0) && 'lasts', !(e.pic > 0 && e.pic < e.lasts) && 'pic', typeof e.play !== 'function' && 'play', !fs.existsSync(path.join(pub, 'assets', 'theme', e.key + '.jpg')) && 'its picture: node tools/themes.js ' + e.key + ' pic'].filter(Boolean);
  ok(e.group + ' ' + e.key, !bad.length, bad.length ? 'missing or wrong: ' + bad.join(', ') : '');
}
