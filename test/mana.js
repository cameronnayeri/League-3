/* Mana: the pool, what comes back, what abilities cost, and bots that run out */
require('./stock/items.js');
const { M, MAPS, ok } = require('./lib.js'), T = require('../public/tips.js'), near = (a, b, e = .6) => Math.abs(a - b) <= e;
const mk = (key = 'eon', foe = 'clobber') => {
  const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.towers = false; for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), t = w.join('foe', 1, foe); u.x = u.px = -500; u.y = u.py = t.y = t.py = 2130; t.x = t.px = -370; t.max = t.hp = 1e6; for (const k of 'qwer') u.rank[k] = 1;
  const go = s => { const ev = []; for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events); } return ev; };
  const press = (k, s = 1 / 60) => { w.send('me', { k, x: t.x, y: t.y, id: t.id }); return go(s); };
  return { w, u, t, go, press };
};
const all = Object.entries(M.CHAMPS).filter(([, c]) => !c.dev), sum = (c, n) => 'qwe'.split('').reduce((a, k) => a + c.cost[k][0] + c.cost[k][1] * n, 0);

/* everybody has it, and the three levels Peter asked for */
ok('every champion has mana that grows and comes back', all.every(([, c]) => c.mana > 0 && c.manaG > 0 && c.mreg > 0 && c.mregG > 0));
ok('every ability costs mana', all.every(([, c]) => 'qwer'.split('').every(k => c.cost[k][0] > 0)));
{ const of = s => s.split(' ').map(k => M.CHAMPS[k]), low = of('clobber nue ike'), mid = of('snorkel gimbal boulder eon crow'), high = of('drunk roamer tarot smokey');
  const over = (a, b) => [0, 4].every(n => Math.min(...a.map(c => sum(c, n))) > Math.max(...b.map(c => sum(c, n)))) && Math.min(...a.map(c => c.cost.r[0])) > Math.max(...b.map(c => c.cost.r[0]));
  ok('low, medium and high costs never mix', low.length + mid.length + high.length === all.length && over(mid, low) && over(high, mid)); }
ok('everyone can pay for R at level 6 and for each ability at level 1', all.every(([, c]) => c.mana + 5 * c.manaG > c.cost.r[0] * 2 && 'qwe'.split('').every(k => c.mana > c.cost[k][0] * 3)));

/* every ability of every champion takes its cost, once */
for (const [key] of all) { const bad = [];
  for (const k of 'qwer') {
    const { w, u, t, press } = mk(key); w.rules.mregen = 0; w.opt.fog = false; if (key === 'clobber' && k === 'r') { t.up = 1; t.rT = 1; t.rBy = u; }
    const want = w.cost(u, k); press(k); if (!near(u.manaMax - u.mana, want, .01)) bad.push(`${k} took ${u.manaMax - u.mana} not ${want}`); }
  ok(`${key}: abilities take their cost`, !bad.length, bad.join()); }

/* pressing again, ranks, and not enough */
{ const { w, u, press } = mk('snorkel'); w.rules.mregen = 0; press('r', 1.5); const one = u.manaMax - u.mana; press('r', .5); ok('the second shot of the same ability is free', one === w.cost(u, 'r') && u.manaMax - u.mana === one, one, u.manaMax - u.mana); }
{ const { w, u } = mk('tarot'); u.rank.q = 5; ok('a higher rank costs more where it says so', w.cost(u, 'q') === u.def.cost.q[0] + 4 * u.def.cost.q[1]); const row = T.get(u, 'q', w.cool).rows.find(r => r.n === 'Mana cost'); ok('the card says what each rank costs', row && row.v.length === 5 && row.v[4] === w.cost(u, 'q'), row && row.v.join()); w.set('rules.cost', 0); ok('the slider for everyone turns costs off', w.cost(u, 'q') === 0); }
{ const { u, press } = mk(); u.mana = 10; const ev = press('q', .5); ok('without enough mana nothing happens, and it says why', ev.some(e => e.k === 'no' && /mana/.test(e.s)) && !(u.cd.q > 0) && !ev.some(e => e.k === 'spell') && u.mana >= 10); }
{ const { u, press } = mk('drunk'); u.cd.q = 3; const was = u.mana; press('q'); ok('an ability that is not ready costs nothing', u.mana === was); }
{ const { w, u, press } = mk(); w.rules.mregen = 0; w.tool(u, { a: 'free', v: true }); press('q', .5); ok('No cooldowns turns costs off', u.mana === u.manaMax); }

/* it comes back */
{ const { w, u, go } = mk(); u.mana = 0; go(5); ok('over time', near(u.mana, 5 * u.def.mreg, .1), u.mana); u.mana = 0; w.hack.level(u); ok('a new level adds its mana', near(u.mana, u.def.manaG, .01) && u.manaMax === u.def.mana + u.def.manaG, u.mana); const a = w.manaBack(u); ok('and more a second', near(a, u.def.mreg + u.def.mregG, 1e-6)); }
{ const { w, u, go } = mk(); const p = w.map.pad0; u.x = u.px = p.x; u.y = u.py = p.y; u.mana = 0; go(9); ok('fast in the fountain', u.mana === u.manaMax, u.mana); }
{ const { w, u, go } = mk(); u.mana = 5; w.hack.hurt(u, 1e6); go(.1); u.respawn = .05; go(.2); ok('full after respawning', !u.dead && u.mana === u.manaMax); }
{ const { w, u } = mk(); u.mana = 5; w.tool(u, { a: 'refill' }); ok('Refill fills it', u.mana === u.manaMax); const was = u.manaMax, back = w.manaBack(u); u.items = ['tRing']; w.refresh(u); ok('items can give mana and mana a second', u.manaMax === was + 200 && near(w.manaBack(u), back + 3, 1e-6)); }

/* bots */
{ const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.towers = false; for (const c of w.camps) c.next = 1e9; w.rules.trickle = 0; w.rules.startGold = 0;
  const b = w.addBot(0, 'smokey', { level: 6 }), t = w.addBot(1, 'clobber', { mode: 'still', level: 6, x: -370, y: 2130 }); b.x = b.px = -600; b.y = b.py = 2130; b.max = b.hp = t.max = t.hp = 1e6; /* as strong as each other, or the bot runs */ b.gold = 0; b.mana = 0; w.rules.mregen = 0; let no = 0, hit = 0, cast = 0;
  for (let i = 0; i < 600; i++) { t.hp = 1e6; b.hp = b.max; w.tick(); for (const e of w.events) { if (e.k === 'no' && e.u === b) no++; if (e.k === 'spell' && e.u === b) cast++; if (e.k === 'swing' || e.k === 'loose') hit++; } }
  ok('a bot without mana keeps attacking and never presses a key it cannot pay for', !no && !cast && hit > 2, no, cast, hit);
  w.leave(t); let home = false; for (let i = 0; i < 60 * 30 && !home; i++) { w.tick(); home = b.atPad; } ok('with nobody around it goes home for more', home); for (let i = 0; i < 60 * 9; i++) w.tick(); ok('and leaves full', b.mana > b.manaMax * .94, b.mana); }
{ const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; const b = w.addBot(0, 'smokey', { level: 6 }), t = w.addBot(1, 'clobber', { mode: 'still', level: 6, x: -370, y: 2130 }); w.opt.towers = false; b.x = b.px = -600; b.y = b.py = 2130; w.rules.mregen = 0; for (let i = 0; i < 30; i++) w.tick(); /* learned */ b.mana = 150; b.max = b.hp = t.max = 2e6; t.hp = 1.9e6; b.cd = { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0 }; let first = ''; for (let i = 0; i < 400 && !first; i++) { b.hp = b.max; w.tick(); const e = w.events.find(e => e.k === 'spell' && e.u === b); if (e) first = e.s; } ok('a bot keeps enough mana for R while R is ready', first === 'r', first); }
