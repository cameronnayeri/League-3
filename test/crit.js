/* The life steal and crit items (items.js): what each passive and active does. Their stats are checked in tank.js */
const { M, MAPS, ok } = require('./lib.js'), near = (a, b, e = .5) => Math.abs(a - b) <= e, T = M.TICK;
const mk = (items = [], { key = 'clobber', foe = 'clobber', theirs = [], big = 9000, luck = .99 } = {}) => {
  Math.random = () => luck; // .99 never crits, 0 always does
  const w = M.World(MAPS.arena || MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.waves = false; w.opt.jungle = false; for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), a = w.join('pal', 0, 'eon'), e = w.join('foe', 1, foe), e2 = w.join('foe2', 1, 'clobber'), all = [u, a, e, e2];
  const at = w.free(0, 0), put = (q, dx, dy = 0) => { const p = w.free(at.x + dx, at.y + dy); Object.assign(q, { x: p.x, y: p.y, px: p.x, py: p.y }); };
  put(u, 0); put(a, -500); put(e, 150); put(e2, 900);
  u.items = items; e.items = theirs; for (const q of all) { q.def = { ...q.def, regen: 0, mreg: 0, mregG: 0, ...(q === e || q === e2 ? { hp: big } : {}) }; q.hurtT = 0; q.rank = { q: 1, w: 1, e: 1, r: 1 }; w.refresh(q); q.hp = q.max; q.mana = q.manaMax; }
  const nums = [], ev = []; const tick = () => { w.tick(); for (const e of w.events) { ev.push(e); if (e.k === 'num') nums.push([e.t, e.n]); } };
  const run = s => { for (let i = 0; i < Math.round(s / T); i++) tick(); };
  const hitBy = (src, t, n = 1) => { for (let i = 0; i < n; i++) { const was = nums.length; src.atk = 0; src.order = null; w.send(src.pid, { k: 'attack', id: t.id }); for (let j = 0; j < 120 && !nums.slice(was).some(q => q[0] === t); j++) tick(); } w.send(src.pid, { k: 'stop' }); tick(); };
  const use = (slot = 0) => { w.send('me', { k: 'use', slot }); tick(); };
  return { w, u, a, e, e2, run, tick, put, hitBy, use, nums, ev };
};
const of = (m, t) => m.nums.filter(q => q[0] === t).map(q => q[1]);

/* Reap, and Cleave for ranged champions */
{ const share = (item, key) => { const m = mk([item], { key }); m.put(m.e2, 150, 120); m.u.hp = 100; m.hitBy(m.u, m.e); return [of(m, m.e2)[0] / of(m, m.e)[0], m.u.hp - 100, of(m, m.e)[0] + of(m, m.e2)[0]]; };
  ok('40% around them', near(share('adls1', 'clobber')[0], .4, .01), share('adls1', 'clobber')[0]); ok('20% for ranged champions', near(share('adls1', 'eon')[0], .2, .01) && near(share('hpadas1', 'eon')[0], .2, .01), share('adls1', 'eon')[0]); ok('the other cleave is still 40% up close', near(share('hpadas1', 'clobber')[0], .4, .01));
  const [, got, all] = share('adls1', 'clobber'); ok('life steal works on all of it', near(got, all * .1, .2), got, all * .1); }

/* Overflow */
{ const m = mk(['adls2']); m.hitBy(m.u, m.e); ok('healing too much is a shield', m.u.hp === m.u.max && near(m.u.shield, of(m, m.e)[0] * .2, .2), m.u.shield); m.hitBy(m.u, m.e, 5); ok('50 at most at level 1', near(m.u.shield, 50, .01), m.u.shield); m.u.level = 11; m.hitBy(m.u, m.e, 8); ok('200 at level 11', m.u.shield > 50 && m.u.shield <= 200, m.u.shield); m.run(15.2); ok('gone after 15 s', !m.u.shield); }

/* Unshackle */
{ const m = mk(['admr1']); Object.assign(m.u, { stun: 3, root: 3, slow: 3, slowBy: .5 }); m.use(); ok('works while stunned', !m.u.stun && !m.u.root && !m.u.slow && m.u.icd.admr1 > 89); const k = mk(['admr1']); Object.assign(k.u, { stun: 3, up: 1, root: 3 }); k.use(); ok('not on a knock up', k.u.up > .9 && k.u.stun > 0 && k.u.stun <= 1 && !k.u.root); k.run(1.1); ok('but the stun after it is gone', !(k.u.stun > 0)); }

/* Rebirth */
{ const m = mk(['adar2']); m.u.hp = 1; m.u.mana = 0; m.hitBy(m.e, m.u); ok('falls down instead of dying', !m.u.dead && m.u.rise > 3.8 && m.u.inv > 0 && m.e.score.kills === 0); const x = m.u.x; m.w.send('me', { k: 'move', x: x - 400, y: m.u.y }); m.w.send('foe', { k: 'attack', id: m.u.id }); m.run(3.5); ok('cannot act or be hit', m.u.x === x && !(m.e.order && m.e.order.k === 'attack') && m.u.rise > 0); m.run(.6); ok('up after 4 s with half health and all mana', !(m.u.rise > 0) && near(m.u.hp, m.u.max / 2, 5) && near(m.u.mana, m.u.manaMax, 1), m.u.hp, m.u.mana); ok('then does what they clicked', m.u.x < x); m.u.hp = 1; m.e.x = m.u.x + 150; m.e.y = m.u.y; m.hitBy(m.e, m.u); ok('once in 5 minutes', m.u.dead && m.e.score.kills === 1 && m.u.icd.adar2 > 290); }

/* Bulwark */
{ const m = mk(['adcrit1']), hp = m.u.max * .3 + 5; m.u.hp = hp; m.hitBy(m.e, m.u); ok('a shield before the damage, against physical too', m.u.hp === hp && m.u.shield > 50 && m.u.shield < 150, m.u.shield); m.run(4.1); ok('for 4 s', !m.u.shield); m.hitBy(m.e, m.u); ok('not again for 60 s', m.u.hp < hp && m.u.icd.adcrit1 > 50); }

/* Recharge */
{ const m = mk(['adcrithaste1']); m.u.mana = 200; m.hitBy(m.u, m.e); ok('no mana without an ability', m.u.mana === 200); m.w.send('me', { k: 'w', x: m.u.x - 200, y: m.u.y }); m.run(.6); m.e.x = m.u.x + 150; m.e.y = m.u.y; const was = m.u.mana; m.hitBy(m.u, m.e); ok('2% of max mana after one', near(m.u.mana - was, m.u.manaMax * .02, .01), m.u.mana - was); m.hitBy(m.u, m.e); ok('once', near(m.u.mana - was, m.u.manaMax * .02, .01)); }

/* Sharp, Toppler */
{ const hit = (items, o) => { const m = mk(items, o); m.hitBy(m.u, m.e); return of(m, m.e)[0]; }, a = hit(['adcrit2']), b = hit(['adcrit2'], { luck: 0 }), c = hit(['adcrit1'], { luck: 0 }), d = hit(['adcrit1']); ok('crits deal 225%, without it 200%', near(b / a, 2.25, .01) && near(c / d, 2, .01), b / a, c / d);
  const big = hit(['adcritpen1']), small = hit(['adcritpen1'], { big: 300 }); ok('5% more to somebody with more max health', near(big / small, 1.05, .001), big / small); }

/* Collect */
{ const m = mk(['adcritl1'], { big: 2000 }); m.hitBy(m.u, m.e); const d = of(m, m.e)[0]; m.e.hp = 2000 * .05 + d + 5; m.hitBy(m.u, m.e); ok('not above 5%', !m.e.dead); m.e.hp = 2000 * .05 + d - 5; const g = m.u.gold; m.hitBy(m.u, m.e); const base = mk([], { big: 2000 }); base.e.hp = 1; const g0 = base.u.gold; base.hitBy(base.u, base.e); ok('below 5% they die', m.e.dead && m.u.score.kills === 1); ok('and 25 more gold', near(m.u.gold - g - (base.u.gold - g0), 25, 2), m.u.gold - g, base.u.gold - g0); }

/* Chase with 20, and the stronger of two */
{ const m = mk(['critasms1', 'hpadms1']), ms = m.u.ms; m.hitBy(m.u, m.e); ok('20 move speed, and the weaker one does not replace it', near(m.u.ms - ms, 20 * 1.12, .01), m.u.ms - ms); }

/* Longshot */
{ const m = mk(['critasms2'], { key: 'eon' }); m.put(m.e, m.u.range + m.u.r + m.e.r + 80); m.e.revT = 60; m.run(.3); const x = m.u.x, go = () => { m.nums.length = 0; m.u.atk = 0; m.w.send('me', { k: 'attack', id: m.e.id }); for (let i = 0; i < 90 && !m.nums.length; i++) m.tick(); m.w.send('me', { k: 'stop' }); m.tick(); return m.u.x; }; m.use(); ok('hits from 80 further without a step', go() === x && m.nums.length > 0, m.u.x - x); m.run(6.1); ok('for 6 s', go() > x); }
