/* Houses that hide you (public/houses.js): the numbers city.js gives them, who counts as hidden, and that they move softly and come back */
'use strict';
const { ok } = require('./lib.js');
require('../public/houses.js');
const H = globalThis.Houses, cam = [0, -900, 1330], me = [0, 60];
const near = { q: [[-80, -150], [80, -150], [80, 0], [-80, 0]], top: 250, low: 60 }, far = { q: [[900, -150], [1000, -150], [1000, 0], [900, 0]], top: 250, low: 60 };
H.place([near, far]);
H.set('today');
const at = i => { const { data } = H.step(null, cam, 0); return [data[(i + 2) * 4], data[(i + 2) * 4 + 1]]; };
const run = (who, s) => { let r; for (let t = 0; t < s; t += 1 / 60) r = H.step(who, cam, 1 / 60); return r; };
H.step(null, cam, 0);
ok('behind a house is hidden', H.covers(...me)); ok('in front of it is not', !H.covers(0, -300)); ok('far behind it is not', !H.covers(0, 600));
ok('today: the hole is always open', H.set('today') === 'today' && run(me, .1).hole === 1);
H.set('soft'); const half = run(me, .15).hole; ok('soft hole: opens bit by bit', half > 0 && half < 1); ok('soft hole: open', run(me, 1).hole === 1); ok('soft hole: closed again', run([0, -300], 2).hole === 0);
H.set('sink'); run(me, 1); ok('goes down: the house in front, not the other', at(0)[0] < .2 && at(1)[0] === 1, at(0)[0]); run([0, -300], 2); ok('goes down: up again', at(0)[0] === 1);
ok('it starts with houses that fade', H.set(undefined) === 'fade'); run(me, 1); ok('fades: the house in front, not the other', at(0)[1] === 1 && at(1)[1] === 0);
ok('fades: a solid low block stays, so nobody thinks it is a way through', Math.abs(at(0)[0] * near.top - H.START.stump) < .01 && H.step(me, cam, 0).data[2 * 4 + 2] === 1 && at(1)[0] === 1); run([0, -300], 2); ok('fades: as tall as before again', at(0)[0] === 1 && at(0)[1] === 0); run(me, 1); const n = H.step(me, cam, 0).news; ok('nothing is sent while nothing moves', run(me, .5).news === n);
H.set('low'); run(null, .1); ok('low houses: low without anybody there', Math.abs(at(1)[0] - .24) < .001); H.set('fade');
/* a row of six houses, 100 wide each, 4 apart, and one across the street */
H.place([...Array(6).keys()].map(i => ({ q: [[i * 104, -150], [i * 104 + 100, -150], [i * 104 + 100, 0], [i * 104, 0]], top: 250, low: 60 })).concat({ q: [[0, 300], [100, 300], [100, 400], [0, 400]], top: 250, low: 60 }));
run([50, 60], 1); const sizes = H.groups.map(g => g.all.length); ok('neighbors go in groups, nobody across the street', sizes.at(-1) === 1 && sizes[0] > 2 && sizes.reduce((a, b) => a + b) === 7, sizes);
ok('a group fades as one', H.groups.every(g => new Set(g.all.map(h => h.k)).size === 1)); ok('a house behind you stays', at(6)[1] === 0);
