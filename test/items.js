/* Items: the table, and everything an item needs, tried with made up ones (stock/items.js) */
const I = require('../public/items.js'), fs = require('fs'), sold = Object.keys(I.ITEMS).length, extras = Object.keys(I.EXTRAS).length;
const real = { all: Object.entries(I.ITEMS), shelves: I.SHELVES.flatMap(s => s[1].flat()).filter(Boolean) };
/* looked at before the made up ones are in */
real.bad = real.all.filter(([k, i]) => !Object.keys(i).every(q => ['name', 'tier', 'cost', 'from', 'boots', 'stack'].includes(q) || I.STATS[q] || I.EXTRAS[q]) || /undefined|NaN/.test(I.noteOf(i) + I.extrasOf(i).map(q => q.text).join()) || !fs.existsSync(`${__dirname}/../public/assets/item/${k}.svg`) || !real.shelves.includes(k)).map(q => q[0]);
require('./stock/items.js');
const { M, MAPS, ok, wait, up, online } = require('./lib.js'), near = (a, b, e = .5) => Math.abs(a - b) <= e;
const mk = (key = 'clobber') => { const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; const u = w.join('me', 0, key); w.tick(); const buy = k => { w.send('me', { k: 'buy', item: k }); w.tick(); return w.events.find(e => e.k === 'no'); }; return { w, u, buy }; };

/* the real table */
ok('every item has a place in the shop, a picture and words', !real.bad.length && real.shelves.every(k => real.all.some(q => q[0] === k)), real.bad.join());
ok('bots only want items that exist', Object.values(Cast.LIST).every(c => (c.plan || []).flat().every(k => real.all.some(q => q[0] === k))), sold, 'items,', extras, 'passives and actives');

/* stats */
{ const { w, u } = mk(), F = { hp: 'max', mana: 'manaMax', ad: 'ad', ap: 'ap', crit: 'crit', pen: 'pen', mpen: 'mpen', fpen: 'fpen', fmpen: 'fmpen', steal: 'steal', regen: 'regen', hreg: 'hreg', msp: 'msp', mreg: 'mreg', breg: 'breg', armor: 'armor', mr: 'mr', hsp: 'hsp', ten: 'ten', haste: 'haste', ms: 'ms', as: 'asUp' }, bad = [], tried = new Set();
  for (const k of Object.keys(I.ITEMS)) { u.items = []; w.refresh(u); const was = { ...u }; u.items = [k]; w.refresh(u); for (const s in I.STATS) if (I.ITEMS[k][s]) { tried.add(s); if (!(s === 'ad' && (I.ITEMS[k].hone || I.ITEMS[k].might)) && !(s === 'ap' && I.ITEMS[k].amplify) && !(s === 'hsp' && I.ITEMS[k].bloom) && !near(u[F[s]] - was[F[s]], I.ITEMS[k][s] / (s === 'as' ? 100 : 1), .01)) bad.push(k + '.' + s); } }
  ok('every stat an item can give reaches the champion', !bad.length && Object.keys(I.STATS).every(s => tried.has(s)), bad.join(), Object.keys(I.STATS).filter(s => !tried.has(s)).join());
  u.items = ['tHorn', 'tCoat']; w.refresh(u); ok('tenacity stops at 60%', u.ten === 60); w.set('ITEMS.tSword.ad', 50); ok('stats and actives have sliders', w.num.ITEMS.tSword.ad === 50 && M.TUNE.has('ITEMS.tHorn.tStill.cd')); }

/* the shop's rules */
{ const { w, u, buy } = mk(); u.gold = 800; buy('tSword'); ok('buying takes the gold', u.items.join() === 'tSword' && near(u.gold, 400, 1), u.gold); buy('tPick'); ok('an upgrade costs less and takes its slot', u.items.join() === 'tPick' && near(u.gold, 0, 1), u.gold);
  ok('not without the gold', !!buy('tCoat') && u.items.length === 1); u.gold = 9999; ok('no second one of what nothing is built from', !!buy('tPick') && u.items.length === 1);
  for (const k of ['tCoat', 'tRing', 'tHorn', 'tCap', 'tBag']) buy(k); ok('a full bag refuses', u.items.length === 6 && !!buy('tPin')); const g = u.gold; w.send('me', { k: 'sell', slot: 0 }); w.tick(); ok('selling gives 70%', near(u.gold - g, 560, 1) && !u.items.includes('tPick')); }

/* an active and its cooldown */
{ const { w, u } = mk(); u.items = ['tHorn']; w.refresh(u); const use = () => { w.send('me', { k: 'use', slot: 0 }); w.tick(); return w.events; }; ok('an active goes off', use().some(e => e.k === 'use') && u.icd.tHorn > 59); ok('not twice', !use().some(e => e.k === 'use')); }

/* nothing to buy: bots play on, and an item that is gone does nothing */
{ const { w, u, buy } = mk(); u.gold = 9999; buy('blade'); ok('an old item cannot be bought', !u.items.length && u.gold >= 9999);
  w.rules.firstWave = 5; /* they stay in the fountain until shortly before it */ const bots = M.ROSTER.map((key, i) => { const b = w.addBot(i % 2, key); b.gold = 60000; return b; }); for (let i = 0; i < 60 * 20; i++) w.tick(); ok('bots who bought everything leave home and play', bots.every(b => b.items.length === (Cast.LIST[b.key].plan || []).length) && bots.filter(b => !b.home).length > bots.length / 2, bots.filter(b => !b.home).length); }

/* over a slow line */
(async () => { process.env.NODE_OPTIONS = `--require "${__dirname}/stock/items.js"`; const { srv, player, server } = online(); await up(server); const A = player('Cam', 'clobber', 'ARENA'); for (let i = 0; i < 100 && !(A.M && A.M.ready); i++) await wait(100); const me = () => A.M.me; A.L.send({ k: 'pt', a: 'free', v: false }); A.L.send({ k: 'pt', a: 'gold', n: 9000 }); await wait(400);
  A.M.cmd({ k: 'buy', item: 'tSword' }); A.M.cmd({ k: 'buy', item: 'tHorn' }); await wait(500); ok('bought online', me().items.join() === 'tSword,tHorn', me().items.join()); A.M.cmd({ k: 'use', slot: 1 }); await wait(60); ok('the page starts an active at once', me().icd.tHorn > 0); await wait(900);
  ok('and the server agrees', me().icd.tHorn > 55 && me().icd.tHorn < 59.9 && A.ev.filter(e => /^use/.test(e[1])).length === 1, me().icd.tHorn); srv.kill(); process.exit(process.exitCode); })();
