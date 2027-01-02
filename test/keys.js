/* Keys a player picked: public/keys.js */
const { ok } = require('./lib.js');
const K = require('../public/keys.js');
const fs = require('fs');
const hit = (key, code = /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key) => K.of({ key, code });
const all = K.LIST.flatMap(g => g[1].map(r => r[0]));

ok('no start key is there twice', new Set(all).size === all.length);
ok('every job starts on its own key', all.every(k => K.at(k) === k));
ok('Q, a number with Shift, Space and Tab', hit('Q') === 'q' && hit('$', 'Digit4') === '4' && hit(' ', 'Space') === ' ' && hit('Tab') === 'tab');
ok('Alt on a Mac writes another letter, the place counts', hit('œ', 'KeyQ') === 'q');
ok('a key without a job does nothing', hit('x') === '' && hit('Enter') === '' && hit('Shift', 'ShiftLeft') === '');

K.set('q', 'x');
ok('Q moved to X', hit('x') === 'q' && hit('q') === '' && K.name('q') === 'X');
ok('texts say the new key', K.words('Press Q again. Q range') === 'Press X again. Q range');
ok('a taken key swaps', K.set('q', 'p') === 'p' && hit('p') === 'q' && hit('x') === 'p');
K.set('e', 'mouse4');
ok('a mouse button', hit('Mouse4', 'Mouse4') === 'e' && K.short('e') === 'M4' && K.name('e') === 'Mouse 4');
ok('Esc, Enter and Shift are refused', ['escape', 'enter', 'shift'].every(k => !K.set('w', k)) && hit('w') === 'w');

const kept = JSON.parse(JSON.stringify(K.mine));
K.reset();
ok('reset', all.every(k => K.at(k) === k));
K.load(kept);
ok('remembered', hit('p') === 'q' && hit('x') === 'p' && K.at('e') === 'mouse4');
K.set('q', 'q');
K.set('p', 'p');
K.set('e', 'e');
ok('back on the start keys nothing is kept', !Object.keys(K.mine).length);
K.load({ q: 'm', w: 'escape', e: 7, zz: 'x' });
ok('odd or old notes do no harm', hit('m') === 'q' && K.at('m') === '' && K.name('m') === 'no key' && hit('w') === 'w' && hit('e') === 'e');
K.set('m', 'u');
ok('a job without a key can get one', hit('u') === 'm');
K.reset();

/* a key asked for in the game without a row in the list would never be heard */
const game = fs.readFileSync(require.resolve('../public/game.js'), 'utf8');
const asked = [...game.matchAll(/\bk === '([^']+)'/g)].map(m => m[1]).filter(k => k.length === 1 || k === 'tab');
ok('every key the game asks for is in the list', asked.length > 9 && asked.every(k => all.includes(k)), asked.filter(k => !all.includes(k)).join(' '));
