/* Keys a player picked: public/keys.js */
const { ok } = require('./lib.js');
const K = require('../public/keys.js');
const fs = require('fs');
const hit = (key, code = /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key) => K.of({ key, code });
const all = K.LIST.flatMap(g => g[1].map(r => r[0]));

ok('no start key is there twice', new Set(all).size === all.length);
ok('every job starts on a key, and no key is there twice', all.every(k => K.at(k)) && new Set(all.flatMap(K.both).filter(Boolean)).size === all.flatMap(K.both).filter(Boolean).length);
ok('Tab is for the scores, Z for the shop, A and X for attack move', hit('Tab') === 'o' && hit('z') === 'p' && hit('a') === 'a' && hit('x') === 'a' && hit('o') === 'tab');
ok('Q, a number with Shift, Space', hit('Q') === 'q' && hit('$', 'Digit4') === '4' && hit(' ', 'Space') === ' ');
ok('Alt on a Mac writes another letter, the place counts', hit('œ', 'KeyQ') === 'q');
ok('a key without a job does nothing', hit('u') === '' && hit('Enter') === '' && hit('Shift', 'ShiftLeft') === '');

K.set('q', 'u');
ok('Q moved to U', hit('u') === 'q' && hit('q') === '' && K.name('q') === 'U' && K.changed('q'));
ok('texts say the new key', K.words('Press Q again. Q range') === 'Press U again. Q range');
ok('a taken key swaps', K.set('q', 'z') === 'p' && hit('z') === 'q' && hit('u') === 'p');
K.set('e', 'mouse4');
ok('a mouse button', hit('Mouse4', 'Mouse4') === 'e' && K.short('e') === 'M4' && K.name('e') === 'Mouse 4');
ok('Esc, Enter and Shift are refused', ['escape', 'enter', 'shift'].every(k => !K.set('w', k)) && hit('w') === 'w');

const kept = JSON.parse(JSON.stringify(K.mine));
K.reset();
ok('reset', all.every(k => !K.changed(k)) && !Object.keys(K.mine).length);
K.load(kept);
ok('remembered', hit('z') === 'q' && hit('u') === 'p' && K.at('e') === 'mouse4');
ok('one job goes back, and whoever had its key gets the other one', K.back('p').join() === 'q' && hit('z') === 'p' && hit('u') === 'q');
K.back('q');
K.back('e');
ok('back on the start keys nothing is kept', !Object.keys(K.mine).length);

K.set('q', 'u', 1);
ok('a second key', hit('q') === 'q' && hit('u') === 'q' && K.name('q') === 'Q');
K.set('q', 'u', 0);
ok('its own two keys change places', K.both('q').join() === 'u,q');
K.clear('q', 0);
ok('without its first key the second one counts', hit('u') === '' && K.name('q') === 'Q');
ok('taking a second key of somebody else leaves them the first', K.set('w', 'x', 1) === 'a' && hit('x') === 'w' && K.both('a').join() === 'a,');
K.clear('a', 0);
ok('a job can be without any key', K.at('a') === '' && K.name('a') === 'no key' && hit('a') === '');
ok('and comes back', K.back('a').join() === 'w' && !K.changed('a') && hit('x') === 'a');

K.load({ q: 'u', a: 'h', o: 'tab', tab: 'o' });
ok('keys from before a job could have two', hit('u') === 'q' && K.both('a').join() === 'h,x' && hit('Tab') === 'o' && !K.changed('o') && !K.changed('tab'));
K.load({ q: 'm', w: 'escape', e: 7, r: ['shift', ''], d: ['1'], zz: 'x' });
ok('odd or old notes do no harm', hit('m') === 'q' && K.at('m') === '' && K.name('m') === 'no key' && ['w', 'e', 'r', 'd'].every(k => hit(k) === k));
K.set('m', 'u');
ok('a job without a key can get one', hit('u') === 'm');
K.reset();

/* a key asked for in the game without a row in the list would never be heard */
const game = fs.readFileSync(require.resolve('../public/game.js'), 'utf8');
const asked = [...game.matchAll(/\bk === '([^']+)'/g)].map(m => m[1]).filter(k => k.length === 1 || k === 'tab');
ok('every key the game asks for is in the list', asked.length > 9 && asked.every(k => all.includes(k)), asked.filter(k => !all.includes(k)).join(' '));
