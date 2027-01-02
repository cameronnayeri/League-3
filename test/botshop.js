/* What bots buy: plan in champs.js, and shop() and gear() in engine.js */
const I = require('../public/items.js'), { M, MAPS, ok } = require('./lib.js'), { ITEMS, EXTRAS } = I, LIST = Cast.LIST, each = k => LIST[k].plan.flat();
const quiet = (map = 'city') => { const w = M.World(MAPS[map]); w.rules.firstWave = w.nextWave = 1e9; w.opt.waves = w.opt.jungle = false; w.rules.trickle = 0; for (const c of w.camps) c.next = 1e9; return w; };
const run = (w, s) => { for (let i = 0; i < s * 60; i++) w.tick(); };

/* the lists */
{ const bad = f => M.ROSTER.filter(k => !f(LIST[k], k)).join();
  ok('every champion has six to buy, one of them boots', !bad(c => c.plan && c.plan.length === 6 && c.plan.every(i => [].concat(i).every(k => ITEMS[k])) && c.plan.filter(i => [].concat(i).every(k => ITEMS[k].boots)).length === 1), bad(c => c.plan));
  ok('the other five are tier 3, all different', !bad((c, k) => each(k).every(i => ITEMS[i].boots || ITEMS[i].tier === 3) && new Set(each(k)).size === each(k).length));
  ok('ability power for magic damage, attack damage for the rest', !bad((c, k) => each(k).every(i => c.magic ? !ITEMS[i].ad && !ITEMS[i].as && !ITEMS[i].crit : !ITEMS[i].ap && !ITEMS[i].hsp)));
  ok('never more than 100% crit', !bad((c, k) => each(k).reduce((a, i) => a + (ITEMS[i].crit || 0), 0) <= 100));
  ok('armor first, magic resist second', !bad(c => c.plan.filter(Array.isArray).every(([a, b]) => ITEMS[a].armor && !ITEMS[a].mr && ITEMS[b].mr && !ITEMS[b].armor)));
  const can = quiet().presses, dead = []; for (const k of M.ROSTER) for (const i of each(k)) for (const x in ITEMS[i]) if (EXTRAS[x] && EXTRAS[x].use && !can.includes(x)) dead.push(`${k}.${x}`); ok('bots know when to use every active they buy', !dead.length, dead.join()); }

/* a bot looks around every .28 to .5 s (SKILL in bots.js), and its very first look comes before it counts as home. So the first shopping takes up to 31 steps: give it a second */
const FIRST = 1;

/* a little gold at a time, like in a match */
{ const wrong = [], slow = []; for (const key of M.ROSTER) { const w = quiet(), u = w.addBot(0, key); w.addBot(1, 'clobber'); run(w, 1); if (!(u.items[0] === (LIST[key].magic ? 'aphpreg' : 'adhpls') && u.gold === 0)) wrong.push(key + ' start ' + u.items);
    let most = 0; for (let n = 0; n < 90 && u.items.length < 99; n++) { u.home = true; u.atPad = true; Object.assign(u, { x: w.champs[0].x, hp: u.max }); u.gold += 300; const pad = { x: u.x, y: u.y }; for (let i = 0; i < 20; i++) { u.x = pad.x; u.y = pad.y; u.home = true; w.tick(); } most = Math.max(most, u.gold); }
    const want = LIST[key].plan.map(i => [].concat(i)[0]).sort().join(); if (u.items.slice().sort().join() !== want) wrong.push(key + ' ' + u.items); if (u.items.length === 6 && most < 300) slow.push(key); }
  ok('they start with a tier 1 item and potions, and end with their six', !wrong.length, wrong.join(' | ')); }
{ const w = quiet(), u = w.addBot(0, 'clobber'); u.gold = 2400; run(w, FIRST); ok('the biggest parts they can pay for', u.items.includes('t2hpad') && u.items.includes('t2adpen') && u.gold < 400, u.items.join(), u.gold); }

/* who they are up against */
for (const [foes, boots, name] of [[['clobber', 'ike', 'smokey'], 'msar', 'armor against physical damage'], [['smokey', 'tarot', 'ike'], 'msmrten', 'magic resist against magic']]) { const w = quiet(); for (const f of foes) w.addBot(1, f); const u = w.addBot(0, 'boulder'); u.gold = 60000; run(w, FIRST); ok(name, u.items.includes(boots) && u.items.includes(boots === 'msar' ? 'apar1' : 'apmrten1') && u.items.length === 6, u.items.join()); }

/* every active somebody buys, in a spot made for it: low and just hit, an enemy close, a hurt friend. And not with nobody around */
{ const buys = {}, missed = [], wasted = []; for (const k of M.ROSTER) for (const i of each(k)) for (const x in ITEMS[i]) if (EXTRAS[x] && EXTRAS[x].use) buys[x] ??= [k, i];
  const uses = (x, [key, item], foe) => { const w = quiet('lane'), u = w.addBot(0, key, { x: 0, y: 0, level: 6 }); u.items = [item]; const pal = foe && w.addBot(0, 'clobber', { mode: 'still', x: -150, y: 0 }); if (foe) w.addBot(1, 'clobber', { mode: 'still', x: 200, y: 0 });
    for (let i = 0; i < 90; i++) { if (foe) { u.hp = u.max * .2; u.hurtT = 0; pal.hp = pal.max * .3; pal.hurtT = 0; if (x === 'unshackle') u.stun = 2; } w.tick(); if (w.events.some(e => e.k === 'use' && e.s === x)) return true; } return false; };
  for (const x in buys) { if (!uses(x, buys[x], true)) missed.push(x); if (uses(x, buys[x], false)) wasted.push(x); }
  ok('they use every active they buy when it helps', Object.keys(buys).length > 4 && !missed.length, missed.join()); ok('and none with nobody around', !wasted.length, wasted.join()); }

/* a match, with more gold so it does not take long */
{ const w = M.World(MAPS.city); w.rules.trickle = 20; const used = {}, bots = M.ROSTER.slice(0, 6).map((k, i) => w.addBot(i % 2, k)), trips = new Map(bots.map(b => [b, 0])), home = new Map(), idle = [];
  for (let i = 0; i < 60 * 60 * 7 && !w.over; i++) { w.tick(); for (const e of w.events) if (e.k === 'use') used[e.s] = (used[e.s] || 0) + 1;
    for (const b of bots) { if (b.home && !home.get(b)) { home.set(b, 1); trips.set(b, trips.get(b) + 1); } if (!b.home) home.set(b, 0); } }
  ok('in a match they all build on', bots.every(b => b.items.some(k => ITEMS[k].tier >= 2)), bots.map(b => `${b.key}: ${b.items.join(' ')} (${Math.round(b.gold)} left, home ${trips.get(b)})`).join(' | '));
  ok('and use potions', used.sip > 2, /* actives are checked above: only two bots get one in this time, and some matches give them no good moment */ JSON.stringify(used), Math.round(w.t)); }
