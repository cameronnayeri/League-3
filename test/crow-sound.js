'use strict';
/* Crow's sounds (public/fx/crow-sound.js): which event plays what, and what stops what */
const lib = require('./lib.js'), fs = require('fs'), path = require('path'), vm = require('vm');
const here = f => path.join(__dirname, '..', 'public', f);
const ok = (what, yes, more = '') => lib.ok(what, yes, more);
const env = { NOW: 0, wipe: [] }, log = [], stopped = [];
const play = (n, at, rate) => { log.push([n, +env.NOW.toFixed(2), rate]); return { stop: () => stopped.push(n), quiet: () => stopped.push(n) }; };
const box = { window: {}, Crow: { six: u => !(u.chroma & 1) } };
vm.createContext(box);
vm.runInContext('const Snd = {}', box); // as on the page: sound.js makes a const, and that is not in window
vm.runInContext('Snd', box).play = play;
vm.runInContext(fs.readFileSync(here('fx/crow-sound.js'), 'utf8'), box);
const S = box.window.CrowSound(env), u = { id: 1, chroma: 1 /* the repeater */, x: 0, y: 0, as: .65, def: { as: .65 } }, t = { x: 9, y: 9 };
const run = s => { for (let i = 0; i < s * 60; i++) { env.NOW += 1 / 60; S.tick(1 / 60); } };
const ev = (s, o) => S.heard({ s, u, x: 0, y: 0, ...o }, true, play), fresh = () => { run(3); log.length = stopped.length = 0; }, said = () => log.map(l => l[0]).join();

S.basic('loose', { u }, true, play); run(.1); ok('no lever yet', said() === 'crowshot'); run(.2); S.basic('struck', { u, t }, true, play); ok('shot, lever, hit', said() === 'crowshot,crowlever,crowhit', said());
fresh(); S.basic('loose', { u }, true, play); ev('crowload', { d: 1.8 }); run(1.8); ev('crowloaded'); ok('sixth shot: the slow reload brings its own lever', said() === 'crowshot,crowreload' && !stopped.length, said());
fresh(); ev('crowload', { d: 1.8 }); run(.5); ev('crowloaded'); ok('a roll cuts the slow reload short', said() === 'crowreload,crowquick' && stopped.join() === 'crowreload', said());
fresh(); ev('crowload', { d: 1.8 }); u.dead = true; run(.1); u.dead = false; ok('so does dying', stopped.join() === 'crowreload');
fresh(); S.basic('loose', { u }, true, play); ev('crowlast'); run(.5); S.basic('struck', { u, t }, true, play); ev('crowlasthit'); ok('the last bullet takes the place of shot and hit', stopped.join() === 'crowshot,crowhit' && !said().includes('lever'), said());
fresh(); ev('crowpdraw'); u.crPT = 4; for (u.crP = 5; u.crP >= 0; u.crP--) S.basic('loose', { u }, true, play); u.crP = u.crPT = 0; S.basic('struck', { u, t }, true, play); ev('crowpaway'); run(.5); ok('the pistol has its own sounds, no lever, and a bigger last shot', said() === 'crowpout,' + 'crowpshot,'.repeat(5) + 'crowplast,crowphit,crowpaway', said());
fresh(); S.basic('loose', { u }, true, play); S.basic('struck', { u, t }, true, play); ok('then the repeater sounds like itself again', said() === 'crowshot,crowhit', said());
fresh(); ev('crowlasthit'); S.basic('struck', { u, t }, true, play); ok('in the other order too', said() === 'crowlasthit', said());
fresh(); for (let n = 0; n < 4; n++) ev('crowqhit', { n }); ok('every bounce is higher', log.every((l, i) => !i || l[2] > log[i - 1][2]));
fresh(); for (const s of ['crowq', 'crowwtoss', 'crowwbang', 'croweroll', 'crowload6', 'crowcock', 'crowagain', 'crowoff', 'crowback']) ev(s); run(.3); ok('nothing else is silent', log.length === 10, said());

fresh(); { const S0 = vm.runInContext('Snd', box); S0.play = () => { throw new Error('on purpose'); }; S.basic('loose', { u }, true, play); let n = 0; for (let i = 0; i < 60; i++) { env.NOW += 1 / 60; try { S.tick(1 / 60); } catch { n++; } } S0.play = play; ok('a mistake in a late sound happens once, not in every picture', n === 1, n); }

/* the real rules: all six shots from the pistol, in order, as the page hears them */
fresh(); { const { M, MAPS } = lib, w = M.World(MAPS.city), me = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), got = [];
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  w.set('CHAMPS.crow.kit.qKind', 2); w.tool(me, { k: 'pt', a: 'level', n: 18 }); me.rank.q = 3; Object.assign(me, { x: -400, px: -400, y: 2130, py: 2130 });
  const d = w.hack.dummy(-200, 2130, 'eon'); d.max = d.hp = 9e4; w.tick(); w.send('me', { k: 'q', x: d.x, y: d.y }); w.tick(); w.send('me', { k: 'attack', id: d.id });
  const hear = (n, ...r) => { got.push(n); return play(n, ...r); };
  for (let i = 0; i < 150; i++) { w.tick(); env.NOW += 1 / 60; for (const e of w.events) { if (e.u !== me) continue; if (e.k === 'loose' || e.k === 'struck') S.basic(e.k, e, true, hear); else if (e.s) S.heard(e, true, hear); } }
  const shots = got.filter(n => /shot|last/.test(n)).slice(0, 6).join(); ok('in a real match: five shots and a bigger sixth', shots === 'crowpshot,'.repeat(5) + 'crowplast', shots); ok('and each has its hit', got.filter(n => n === 'crowphit').length === 6, got.join()); }
const gun = (n, mine, o = {}) => { fresh(); S.basic('loose', { u: { ...u, crH: n, ...o } }, mine, play); run(.5); return said(); };
ok('every shot tells how many are left', [4, 3, 2, 1, 0].every(n => gun(n, true, { chroma: 0 }) === 'crowpshot,crowleft' + n), gun(4, true, { chroma: 0 }));
ok('the repeater too', [3, 2, 1, 0].every(n => gun(n, true) === `crowshot,crowleft${n},crowlever`), gun(3, true));
ok('nobody else hears it', [3, 1].every(n => !gun(n, false).includes('left')));
{ const r = { ...u, chroma: 0 }, six = (s, o) => S.heard({ s, u: r, x: 0, y: 0, ...o }, true, play); fresh(); six('crowload', { d: 1.8 }); run(1.8); six('crowloaded'); ok('the revolver has its own reload', said() === 'crowsload' && !stopped.length, said());
  fresh(); six('crowload', { d: 1.8 }); run(.5); six('crowloaded'); ok('and its own quick one', said() === 'crowsload,crowsquick' && stopped.join() === 'crowsload', said()); }

/* every name has takes, and every take is in the pack */
const rec = {}, src = fs.readFileSync(here('sound.js'), 'utf8');
for (const m of src.matchAll(/^ {4}(crow\w+): \[\[([^\]]+)\]/gm)) rec[m[1]] = m[2].match(/crow\/(\w+)/g).map(x => x.slice(5));
const b = fs.readFileSync(here('assets/crow.sfx')), at = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).at;
const names = new Set(fs.readFileSync(here('fx/crow-sound.js'), 'utf8').match(/(play\(|\? |: )'(crow\w+)'/g).map(x => x.match(/crow\w+/)[0]).flatMap(n => n === 'crowleft' ? [0, 1, 2, 3, 4].map(i => n + i) : n));
ok('all names are in the list', [...names].every(n => rec[n]), names.size);
ok('and in the pack', Object.values(rec).flat().every(n => at[n]));
