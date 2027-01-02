/* The support items (items.js): what each passive and active does. Their stats are checked in tank.js */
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

const HSP = 1.2, per = { use: (m, t, slot = 0) => { m.w.send('me', { k: 'use', slot, x: t.x, y: t.y }); m.tick(); } };
/* Base mana regen and Bloom */
{ const m = mk(['aphsp1']), n = mk(['aphsp5']), o = mk([]); for (const q of [m, o]) { q.u.def = { ...q.u.def, mreg: 2 }; q.w.refresh(q.u); } ok('75% more base mana regen', near(m.w.manaBack(m.u) / o.w.manaBack(o.u), 1.75, .01), m.w.manaBack(m.u), o.w.manaBack(o.u)); ok('20% becomes 24%', near(m.u.hsp, 10, .01) && near(n.u.hsp, 24, .01), n.u.hsp); }

/* Inspire, with an item, a spell and two champions */
{ const m = mk(['aphsp1', 'aphsp4']); m.put(m.a, -200); const r = m.w.rate(m.a), mine = m.w.rate(m.u); per.use(m, m.u, 1); ok('an ally attacks 30% faster, you do not', near(m.w.rate(m.a) / r, 1.3, .001) && m.w.rate(m.u) === mine); m.run(4.1); ok('for 4 s', near(m.w.rate(m.a), r, .001));
  const d = mk(['aphsp1'], { key: 'drunk' }); d.put(d.a, -200); d.w.send('me', { k: 'w', x: d.a.x, y: d.a.y, id: d.a.id }); let on = 0; for (let i = 0; i < 90; i++) { d.tick(); on = on || d.a.insT > 0; } ok("works with Drunk's drink", !!on);
  const t = mk(['aphsp1'], { key: 'tarot' }); t.put(t.a, -200); t.w.send('me', { k: 'w', x: t.a.x, y: t.a.y, id: t.a.id }); t.run(.5); ok("and with Tarot's W", t.a.insT > 0);
  const h = mk(['aphsp1']); h.put(h.a, -200); h.u.spells = { d: 'heal', f: 'rush' }; h.w.send('me', { k: 'f' }); h.run(.1); ok('not for something that only helps you', !(h.a.insT > 0)); h.w.send('me', { k: 'd' }); h.tick(); ok('and with Heal', h.a.insT > 0); }

/* Downpour */
{ const m = mk(['aphsp2']); m.put(m.a, -700); m.u.hp = m.a.hp = m.e.hp = 100; m.u.level = 11; const ap = m.u.ap; per.use(m, m.a); m.run(1.9); ok('nothing before 2 s', m.a.hp === 100); m.run(.2); const v = (100 + 100 + ap * .4) * HSP; ok('then it heals', near(m.a.hp, 100 + v, 1), m.a.hp, v); ok('only inside the circle, never an enemy', m.u.hp === 100 && m.e.hp === 100 && m.u.icd.aphsp2 > 80); }

/* Mercy */
{ const m = mk(['aphsp3']); m.put(m.a, -500); Object.assign(m.a, { stun: 3, root: 3, slow: 3, slowBy: .5 }); per.use(m, m.a); ok('on its way', m.a.stun > 2); m.run(.27); ok('free after a quarter second', !m.a.stun && !m.a.root && !m.a.slow && m.u.icd.aphsp3 > 88);
  const s = mk(['aphsp3']); s.u.root = 3; per.use(s, s.u); s.run(.27); ok('on yourself too', !s.u.root); const c = mk(['aphsp3', 'admr1']); c.u.stun = 3; per.use(c, c.u); c.run(.3); ok('not while stunned', c.u.stun > 2 && !(c.u.icd.aphsp3 > 0)); per.use(c, c.u, 1); ok('but Unshackle is', !c.u.stun); const f = mk(['aphsp3']); f.put(f.a, -1200); per.use(f, f.a); ok('not too far', !(f.u.icd.aphsp3 > 0)); f.put(f.e, 600); per.use(f, f.e); ok('no enemy', !(f.u.icd.aphsp3 > 0)); }

/* Tailwind */
{ const m = mk(['aphsp4']); m.put(m.a, -500); m.put(m.e2, -400); const was = m.w.speed(m.a); per.use(m, m.u); ok('allies near you move 30% faster, you too', m.a.zipBy === 30 && m.u.zipBy === 30 && m.w.speed(m.a) > was && !(m.e2.buffs.zip > 0)); m.run(4.1); ok('for 4 s', !(m.a.buffs.zip > 0));
  const f = mk(['aphsp4']); f.put(f.a, -900); per.use(f, f.u); ok('not far away', !(f.a.buffs.zip > 0)); }

/* Boots */
{ const I = require('../public/items.js'), all = Object.entries(I.ITEMS).filter(([, i]) => i.boots && i.tier === 2); ok('six pairs for 1200', all.length === 6 && all.every(([, i]) => i.cost === 1200 && i.tier === 2 && i.ms === (i.surefoot ? 65 : 45)));
  const off = all.filter(([, i]) => !i.surefoot && (I.worthOf(i) < 1130 || I.worthOf(i) > 1300)); ok('stats worth 95 to 108%', !off.length, off.map(([k, i]) => k + ' ' + I.worthOf(i)).join());
  const m = mk([]); m.w.cheat.shop = 1; m.u.home = true; m.u.gold = 9000; const buy = item => { m.u.home = true; m.w.send('me', { k: 'buy', item }); m.tick(); }; buy('msar'); buy('msas'); ok('one pair each', m.u.items.join() === 'msar' && m.w.deal(m.u, 'msas').why.includes('boots'), m.w.deal(m.u, 'msas').why); buy('ap1'); ok('other items still go', m.u.items.join() === 'msar,ap1', m.u.items.join()); m.u.home = true; m.w.send('me', { k: 'sell', slot: 0 }); m.tick(); buy('msas'); ok('another after selling the first', m.u.items.join() === 'ap1,msas', m.u.items.join());
  const b = mk(['ms1']), n = mk([]); ok('65 more speed', near(b.u.ms - n.u.ms, 65 * b.w.rules.move / 100, .01)); b.w.num.rules.move = 100; for (const q of [b.u]) Object.assign(q, { slow: 2, slowBy: .4, home: false }); const s = b.w.speed(b.u); b.u.slow = 0; b.u.home = false; const free = b.u.ms * .7; ok('a 40% slow is a 30% one', near(s, free, .01), s, free); }

/* To start with */
{ const I = require('../public/items.js'), all = Object.entries(I.ITEMS).filter(([k]) => ['adhpls', 'aphpreg', 'hpreg'].includes(k)); ok('three for 400, stats worth 150%', all.length === 3 && all.every(([, i]) => i.cost === 400 && near(I.worthOf(i), 600, 7)), all.map(([, i]) => I.worthOf(i).toFixed(1)).join()); const w = M.World(MAPS.city), u = w.join('me', 0, 'clobber'); ok('the gold at the start is enough for one', u.gold >= 400, u.gold); }
