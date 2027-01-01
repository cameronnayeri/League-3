/* Items: stats, the shop's rules, every passive and active, and an active over a slow line */
const { M, MAPS, ok, wait, up, online } = require('./lib.js'), I = require('../public/items.js'), near = (a, b, e = .5) => Math.abs(a - b) <= e;
const mk = (mine = [], theirs = [], key = 'clobber') => { const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; const u = w.join('me', 0, key), t = w.join('foe', 1, 'clobber'), p = { x: u.x, y: u.y }; u.items = mine.slice(); t.items = theirs.slice(); w.refresh(u); w.refresh(t); u.hp = u.max; t.hp = t.max; t.x = t.px = p.x + 130; t.y = t.py = p.y; w.opt.towers = false; w.go = s => { const ev = []; for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events); } return ev; }; w.do = (pid, c) => w.send(pid, c); return { w, u, t }; };
const hit = (w, n = 1) => { let ev = []; w.do('me', { k: 'attack', id: w.champs[1].id }); for (let i = 0; i < 60 * 20 && ev.filter(e => e.k === 'swing' && e.u.pid === 'me').length < n; i++) { w.tick(); ev.push(...w.events); } w.do('me', { k: 'stop' }); w.tick(); ev.push(...w.events); return ev; };

/* the table */
const all = Object.entries(I.ITEMS), tiers = [1, 2, 3, 4].map(t => all.filter(([, i]) => i.tier === t).length); ok('ten items in each tier', tiers.join() === '10,10,10,10', tiers.join());
ok('twenty upgrades, each one tier up', all.filter(([, i]) => i.from).length === 20 && all.every(([, i]) => !i.from || I.ITEMS[i.from].tier === i.tier - 1));
ok('every item has a place in the shop and a picture', I.SHELVES.flatMap(s => s[1].flat()).sort().join() === all.filter(([, i]) => i.tier).map(([k]) => k).sort().join() && all.every(([k]) => require('fs').existsSync(__dirname + `/../public/assets/item/${k}.svg`)));
ok('no made up fields', all.every(([, i]) => Object.keys(i).every(k => ['name', 'tier', 'cost', 'from', 'purse'].includes(k) || I.STATS[k] || (I.EXTRAS[k] && Object.keys(I.EXTRAS[k].p).join() === Object.keys(i[k]).join()))));
ok('every item can be worded', all.every(([, i]) => !/undefined|NaN/.test(I.noteOf(i) + I.extrasOf(i).map(q => q.text).join())));
{ const { w, u } = mk(), F = { hp: 'max', haste: 'haste', steal: 'steal', pen: 'pen', crit: 'crit', ten: 'ten', regen: 'regen', ad: 'ad', armor: 'armor', ms: 'ms', ap: 'ap', mr: 'mr', mpen: 'mpen', hsp: 'hsp' }, bad = []; for (const [k, i] of all) { u.items = []; w.refresh(u); const a = { ...u }; u.items = [k]; w.refresh(u); for (const s in F) if (i[s] && !near(u[F[s]] - a[F[s]], i[s], .6)) bad.push(k + ' ' + s); if (i.as && !near((u.asUp - a.asUp) * 100, i.as, .1)) bad.push(k + ' as'); } ok('every stat lands on the champion', !bad.length, bad.join());
  u.items = ['daruma', 'boulder', 'guard']; w.refresh(u); ok('tenacity stops at 60%', u.ten === 60 && near(w.ten(u), .4, .001)); w.set('ITEMS.jaws.feast.up', 80); ok('passive numbers have sliders', w.num.ITEMS.jaws.feast.up === 80 && M.TUNE.get('ITEMS.jaws.feast.up').group === 'Items tier 3'); }

/* the shop */
{ const { w, u } = mk(), buy = k => { w.do('me', { k: 'buy', item: k }); w.tick(); return w.events.find(e => e.k === 'no'); }; u.gold = 1600; buy('tooth'); buy('jaws'); ok('Tooth and then Jaws costs 1,600 in all', u.items.join() === 'jaws' && near(u.gold, 0, 1), u.items.join(), u.gold);
  u.gold = 9999; ok('no second item of a chain', !!buy('fang') && !!buy('jaws') && u.items.length === 1); for (const k of ['blade', 'gloves', 'dice', 'vest', 'boots']) buy(k); ok('a full bag refuses', u.items.length === 6 && !!buy('heart')); buy('riot'); ok('a full bag can still upgrade, in the same slot', u.items[4] === 'riot' && u.items.length === 6);
  const g = u.gold; w.do('me', { k: 'sell', slot: 4 }); w.tick(); ok('selling gives 70%', near(u.gold - g, 560, 1) && !u.items.includes('riot')); }

/* damage: armor pen, crack, giant killer, crit */
{ const raw = (mine, theirs = []) => { const { w, u, t } = mk(mine, theirs); u.crit = 0; const e = hit(w).find(e => e.k === 'num' && e.by === u); return { n: e.n, u, t, w }; };
  { const q = raw(['cutter']), a = q.t.armor * .89; ok('armor pen', near(q.n, q.u.ad * 100 / (100 + a), .1), q.n.toFixed(1)); }
  { const { w, u, t } = mk(['opener']), ns = hit(w, 7).filter(e => e.k === 'num').map(e => e.n); ok('Crack stacks to 5', t.crackN === 5 && ns[6] > ns[0], ns.map(n => n.toFixed(0)).join()); w.go(5); ok('and wears off', t.crackN === 0); }
  { const q = raw(['jackhammer'], ['boulder']), a = q.t.armor * .7; ok('Giant killer', near(q.n, q.u.ad * 100 / (100 + a) * 1.12, .2)); }
  { const { w, u } = mk(['sixes']); u.crit = 100; const e = hit(w).find(e => e.k === 'num'); ok('crit, 225% with High roller', e.crit === 1 && near(e.n, u.ad * 2.25 * 100 / (100 + w.champs[1].armor), .2)); }
  { const { w, u, t } = mk(['jackpot'], ['boulder']); u.crit = 100; u.rank.w = 1; u.rank.e = 1; w.do('me', { k: 'e', x: t.x, y: t.y }); const e = w.go(1).find(e => e.k === 'num' && e.spell); ok('abilities crit with Jackpot', !e || e.crit === 1, e ? '' : 'missed'); } }

/* passives from basic attacks */
{ const { w, u } = mk(['speedbag']), r0 = w.rate(u); hit(w, 6); ok('Rhythm to 5', u.rhN === 5 && w.rate(u) > r0 * 1.15, r0.toFixed(2), w.rate(u).toFixed(2)); w.go(4); ok('and ends', u.rhN === 0); }
{ const { w, u } = mk(['belt'], ['boulder', 'heart']); w.champs[1].max = w.champs[1].hp = 9000; const ev = hit(w, 9), n = ev.filter(e => e.k === 'num' && e.by === u).length; ok('One two', n === 10, n); }
{ const { w, u, t } = mk([], ['porcupine']), ev = hit(w), back = ev.find(e => e.k === 'num' && e.by === t); ok('Spikes and Bristle', back && near(back.n, (25 + .15 * t.armor) * 100 / (100 + u.armor), .3) && u.dull > 0 && near(u.dullBy, .2, .001)); }
{ const { w, u } = mk(['jaws']), h = hp => { u.hp = hp; const a = u.hp, e = (w.rules.regen = 0, hit(w)).find(e => e.k === 'num' && e.by === u); return (u.hp - a) / e.n * 100; }; w.map.pad0 = { x: 1e6, y: 1e6 }; w.map.spawn0 = { x: 1e6, y: 1e6 }; const hi = h(u.max * .6), lo = h(u.max * .2); ok('Feast heals half more when low', near(hi, 13, .3) && near(lo, 19.5, .4), hi.toFixed(1), lo.toFixed(1)); }

/* passives from abilities */
{ const { w, u, t } = mk(['racers', 'hourglass', 'prism']); u.rank.q = u.rank.w = u.rank.e = 1; u.cd.w = 5; const v = w.speed(u); w.do('me', { k: 'e', x: u.x - 300, y: u.y }); w.tick(); ok('Slipstream', u.buffs.zip > 0 && u.zipBy === 15 && w.speed(u) > v); ok('Overtime', near(u.cd.w, 4.5, .1), u.cd.w.toFixed(2)); ok('Echo waits', u.echoT > 0); w.go(.8); t.x = t.px = u.x + 130; t.y = t.py = u.y; const n = hit(w).filter(e => e.k === 'num' && e.by === u); ok('Echo lands once', n.length === 2 && !(u.echoT > 0) && u.icd.prism > 0, n.length); }
/* passives that wait */
{ const { w, u, t } = mk([], ['daruma', 'boulder']); t.hp = t.max * .32; hit(w); ok('Unbreakable', t.shield > t.max * .2 && t.icd.boulder > 80, t.shield.toFixed(0)); }
{ const { w, u, t } = mk(['white'], []); t.hp = 5; u.hp = 300; hit(w); ok('Frenzy on a kill', t.dead && u.buffs.zip > 0 && u.zipBy === 25); }
{ const { w, u, t } = mk(['white']); const b = w.join('pal', 0, 'clobber'); hit(w); u.x = u.px = u.x - 400; b.x = b.px = t.x - 130; b.y = b.py = t.y; t.hp = 5; w.do('pal', { k: 'attack', id: t.id }); w.go(1.2); ok('and on an assist', t.dead && u.zipBy === 25); }
{ const { w, u } = mk(['skate']); hit(w); ok('Hit and run', u.buffs.zip > 0 && u.icd.skate > 0); }
{ const { w, u } = mk(['bottle']); w.map.pad0 = { x: 1e6, y: 1e6 }; w.map.spawn0 = { x: 1e6, y: 1e6 }; w.rules.regen = 0; u.hp = 100; w.go(5); const a = u.hp; w.go(3); ok('Soak after 6 s', near(a, 100, 1) && u.hp > 100 + u.max * .03, a.toFixed(0), u.hp.toFixed(0)); }

/* actives */
{ const { w, u } = mk(['drink']), v = w.speed(u), r = w.rate(u); w.do('me', { k: 'use', slot: 0 }); w.tick(); ok('Sugar rush', w.speed(u) > v * 1.05 && w.rate(u) > r && u.icd.drink > 59); w.do('me', { k: 'use', slot: 0 }); w.tick(); ok('not twice', w.events.some(e => e.k === 'no')); w.go(4.2); ok('it ends', near(w.rate(u), r, .001)); }
{ const { w, u, t } = mk([], ['booth']); w.do('foe', { k: 'use', slot: 0 }); w.tick(); const hp = t.hp; w.do('foe', { k: 'move', x: t.x + 500, y: t.y }); w.do('foe', { k: 'd', x: t.x + 500, y: t.y }); const x = t.x; hit(w); ok('Step inside: untouchable and stuck', t.hp >= hp && t.x === x); w.go(2); ok('then free again', !t.cast && !(t.inv > 0)); }
{ const { w, u } = mk(['megaphone']), b = w.join('pal', 0, 'eon'); w.do('me', { k: 'use', slot: 0 }); w.tick(); ok('Rally shields an ally', near(b.shield, 120 + u.max * .1, 1) && near(u.shield, b.shield, 1)); }
/* bots */
{ const { w } = mk(), bad = []; for (const key of M.ROSTER) { const b = w.addBot(0, key); b.gold = 60000; b.x = w.map.pad0.x; b.y = w.map.pad0.y; w.go(1); if (b.items.length < 4 || new Set(b.items).size !== b.items.length || b.planN < Cast.LIST[key].plan.length) bad.push(key + ':' + b.items.join('/')); w.leave(b); } ok('bots work through their list', !bad.length, bad.join(' ')); }

/* over a slow line */
(async () => { const { srv, player, server } = online(); await up(server); const A = player('Cam', 'clobber', 'ARENA'); for (let i = 0; i < 100 && !(A.M && A.M.ready); i++) await wait(100); const me = () => A.M.me; A.L.send({ k: 'pt', a: 'free', v: false }); A.L.send({ k: 'pt', a: 'gold', n: 9000 }); await wait(400);
  A.M.cmd({ k: 'buy', item: 'speedbag' }); A.M.cmd({ k: 'buy', item: 'drink' }); await wait(500); ok('bought online', me().items.join() === 'speedbag,drink' && me().eff.sugar, me().items.join()); const f = A.M.stats.fix, j = A.jump; A.M.cmd({ k: 'move', x: me().x + 900, y: me().y }); await wait(200); A.M.cmd({ k: 'use', slot: 1 }); await wait(60); ok('the page starts it at once', me().buffs.sugar > 0); await wait(900);
  ok('and the server agrees', me().icd.drink > 55 && me().buffs.sugar > 0 && A.ev.filter(e => /^use/.test(e[1])).length === 1, (me().icd.drink || 0).toFixed(1), A.ev.filter(e => /^use/.test(e[1])).length); ok('no rubber band', A.M.stats.fix - f < 60 && A.jump === j, (A.M.stats.fix - f).toFixed(1)); srv.kill(); process.exit(process.exitCode); })();
