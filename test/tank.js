/* The tank items (items.js): what each passive and active does, and that the stats are worth about 110% of the price */
const { M, MAPS, ok } = require('./lib.js'), I = require('../public/items.js'), near = (a, b, e = .5) => Math.abs(a - b) <= e;
const T = M.TICK;
/* a quiet match: me (blue), a friend and an enemy next to each other in the middle of a lane */
const mk = (items = [], { key = 'clobber', foe = 'clobber', lv = 1 } = {}) => {
  const w = M.World(MAPS.arena || MAPS.city); w.set('CHAMPS.smokey.kit.vKind', 1); /* his first kit, the new one is in jerry.js */ w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.waves = false; w.opt.jungle = false; for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), a = w.join('pal', 0, 'eon'), e = w.join('foe', 1, foe);
  const at = w.free(0, 0), put = (q, dx, dy = 0) => { const p = w.free(at.x + dx, at.y + dy); Object.assign(q, { x: p.x, y: p.y, px: p.x, py: p.y }); };
  put(u, 0); put(a, 0, 250); put(e, 220);
  for (const q of [u, a, e]) q.hurtT = 0;
  if (lv > 1) { u.level = lv; }
  u.items = items; for (const q of [u, a, e]) { w.refresh(q); q.hp = q.max; }
  const run = s => { for (let i = 0; i < Math.round(s / T); i++) w.tick(); };
  const hitBy = (src, t, n = 1) => { for (let i = 0; i < n; i++) { const hp = t.hp; src.atk = 0; src.order = null; w.send(src.pid, { k: 'attack', id: t.id }); for (let j = 0; j < 90 && t.hp >= hp; j++) w.tick(); } w.send(src.pid, { k: 'stop' }); w.tick(); };
  const use = (slot = 0, c = {}) => { w.send('me', { k: 'use', slot, ...c }); w.tick(); return w.events; };
  return { w, u, a, e, run, put, hitBy, use };
};
{ const all = Object.entries(I.ITEMS).filter(([, i]) => i.tier === 3);
  ok('all 58 are for sale for 3000', all.length === 58 && all.every(([, i]) => i.cost === 3000));
  const off = all.filter(([, i]) => I.worthOf(i) < 3170 || I.worthOf(i) > 3510); ok('stats are worth 106 to 117% of the price', !off.length, off.map(([k, i]) => k + ' ' + I.worthOf(i)).join());
  ok('haste stops at 20 outside support and nothing gives too much of one stat', all.every(([, i]) => (i.haste || 0) <= (i.hsp ? 30 : 20) && (i.msp || 0) <= 8 && (i.fpen || 0) <= 20 && (i.fmpen || 0) <= 20 && (i.steal || 0) <= 20 && (i.mana || 0) <= 500 && (i.ten || 0) <= 30));
  ok('crit is always 25%', all.every(([, i]) => !i.crit || i.crit === 25)); ok('every one does something', all.every(([, i]) => I.extrasOf(i).length)); }

{ const { u, w } = mk(['hparms1']); ok('4% move speed', near(u.ms, 340 * 1.04 * w.rules.move / 100, .01), u.ms); const base = mk().w.heals(mk().u), q = mk(['hpreg1']); q.u.hurtT = 0; q.run(.1); ok('200% base regen is three times as much', near(q.w.heals(q.u), base * 3, .01), q.w.heals(q.u), base); }

/* Blaze */
{ const one = mk(['hpar1']), two = mk(['hpar1', 'hpmr1']), far = mk(['hpar1']); far.put(far.e, 700); const lose = m => { const h = m.e.hp; m.e.def = { ...m.e.def, regen: 0 }; m.run(2); return h - m.e.hp; }, a = lose(one), b = lose(two);
  ok('burns enemies close by', a > 10, a); ok('two do not stack', near(a, b, .01), a, b); ok('not far away', lose(far) <= 0);
  const top = mk(['hpar1'], { lv: 18 }); ok('more with level', lose(top) > a * 1.8); ok('the friend is fine', one.a.hp === one.a.max); }

/* Crowd */
{ const m = mk(['hparhastereg1']); m.u.hp = 200; const more = () => { let n = 0; for (let i = 0; i < Math.round(4 / T); i++) { m.w.tick(); for (const e of m.w.events) if (e.k === 'mend' && e.u === m.u) n += e.n; } return n; };
  ok('heals for an enemy close by', near(more(), 8 + 450 * .01, .1)); m.put(m.e, 900); ok('not for nobody', more() === 0); }

/* Stride */
{ const m = mk(['hparms1']); m.hitBy(m.u, m.e); ok('no slow without stacks', !(m.e.slow > 0)); m.put(m.e, 900, 0); for (let i = 0; i < 14; i++) { m.w.send('me', { k: 'move', x: m.u.x + (i % 2 ? -300 : 300), y: m.u.y }); m.run(.6); }
  const q = m.u.tally.hparms1; ok('ten stacks from walking', q.n === 10 && q.on, q.n); m.e.x = m.u.x + 150; m.e.y = m.u.y; m.hitBy(m.u, m.e); ok('the attack slows by 40%', m.e.slow > 0 && near(m.e.slowBy, .4, .001)); ok('and the stacks are gone', m.u.tally.hparms1.n === 0); }

/* Numb */
{ const m = mk(['arhastemana1']), was = m.w.rate(m.e), own = m.w.rate(m.a); m.run(.2); ok('enemies attack 20% slower', near(m.w.rate(m.e), was * .8, .001)); ok('allies do not', m.w.rate(m.a) === own); m.put(m.e, 900); m.run(1); ok('over once they leave', near(m.w.rate(m.e), was, .001)); }

/* Lush */
{ const m = mk(['hpmrreg1']), b = mk(); m.u.hurtT = b.u.hurtT = 9;
  ok('regen is 25% bigger', near(m.w.heals(m.u), b.w.heals(b.u) * 2 * 1.25, .01)); m.u.items = ['hpmrreg1', 'hparmrhaste2']; m.w.refresh(m.u); m.use(1); ok('shields too', near(m.u.shield, 90 * 1.25, .1) && near(m.a.shield, 90, .1), m.u.shield, m.a.shield); }

/* Brisk */
{ const m = mk(['mrmsten1'], { foe: 'smokey' }), ms = m.u.ms; m.hitBy(m.e, m.u); ok('a basic attack gives no speed', m.u.ms === ms); m.e.items = ['hpar1']; m.w.refresh(m.e); m.run(.6); ok('magic damage gives 20 move speed', near(m.u.ms - ms, 20 * 1.04, .1), m.u.ms - ms); m.e.items = []; m.w.refresh(m.e); m.run(3.2); ok('for 3 s', near(m.u.ms, ms, .01)); }

/* Aftermath */
{ const m = mk(['mrhastemana1']); m.u.rank.w = 1; m.u.mana = 999; m.hitBy(m.u, m.e); ok('no slow without an ability', !(m.e.slow > 0)); m.w.send('me', { k: 'w', x: m.e.x, y: m.e.y }); m.run(.6); m.put(m.e, 0, 0); m.e.x = m.u.x + 150; m.e.y = m.u.y; ok('ready after one', m.u.tally.mrhastemana1.on); m.hitBy(m.u, m.e); ok('then the attack slows by 30%', m.e.slow > 0 && near(m.e.slowBy, .3, .001), m.e.slowBy); ok('2 s cooldown', m.u.icd.mrhastemana1 > 1.5 && m.u.icd.mrhastemana1 <= 2); }

/* Thorns and Barbs */
{ const m = mk(['hparmr1']); m.e.def = { ...m.e.def, regen: 0 }; m.e.hurtT = 0; const was = m.e.hp; m.hitBy(m.e, m.u); const d = 22.5 * 100 / (100 + m.e.mr); ok('an attacker takes damage back', near(was - m.e.hp, d, .8), was - m.e.hp, d); ok('no less healing yet', !(m.e.cutT > 0));
  m.use(); ok('Barbs is going', m.u.tally.hparmr1.on && m.u.icd.hparmr1 > 29); m.hitBy(m.e, m.u); ok('and cuts their healing by half', m.e.cutT > 3 && m.e.cutBy === 50); m.run(4.2); m.e.cutT = 0; m.hitBy(m.e, m.u); ok('over after 4 s', !(m.e.cutT > 0)); }
/* an ability that hits many times sets it off once: Smokey pours oil and lights it */
{ const m = mk(['hparmr1', 'hparmr2'], { foe: 'smokey' }); Object.assign(m.e, { rank: { q: 1, w: 1, e: 1, r: 1 } }); m.u.hp = m.u.max = 9000; let hurt = 0, back = 0; const see = s => { hurt = back = 0; for (let i = 0; i < s / T; i++) { m.w.tick(); for (const e of m.w.events) if (e.k === 'num') { if (e.t === m.u) hurt++; else if (e.t === m.e) back++; } } };
  m.w.send('foe', { k: 'q', x: m.u.x, y: m.u.y }); see(3); ok('a burning ability hits often and counts once', hurt > 2 && back === 1, hurt, back); ok('and is one stack', m.u.hardN === 1 || m.u.hardN === 0, m.u.hardN);
  m.e.cd.q = 0; m.e.mana = 999; m.w.send('foe', { k: 'q', x: m.u.x, y: m.u.y }); see(3); ok('the next use counts again', back === 1, back); }

/* Harden */
{ const m = mk(['hparmr2']); m.u.hp = m.u.max = 9000; const ar = m.u.armor, mr = m.u.mr; m.hitBy(m.e, m.u, 7); ok('seven stacks do nothing yet', m.u.hardN === 7 && m.u.armor === ar, m.u.hardN); m.hitBy(m.e, m.u); ok('at eight, 25% more bonus armor and magic resist', near(m.u.armor - ar, 55 * .25, .01) && near(m.u.mr - mr, 70 * .25, .01), m.u.armor - ar); m.run(4.2); ok('gone 4 s after the last hit', m.u.armor === ar && !m.u.hardN); }

/* Well rested */
{ const m = mk(['hpreg1']), slow = m.w.heals(m.u); m.u.hurtT = 0; m.put(m.e, 900); m.run(7.5); ok('nothing before 8 s', near(m.w.heals(m.u), slow, .01)); m.run(.7); ok('then 2% of max health a second', near(m.w.heals(m.u) - slow, m.u.max * .02, .01)); m.e.x = m.u.x + 150; m.e.y = m.u.y; m.hitBy(m.e, m.u); m.run(.05); ok('until hurt', near(m.w.heals(m.u), slow, .01)); }

/* Bond */
{ const m = mk(['hparmrhaste1']); for (const q of [m.u, m.a]) q.def = { ...q.def, regen: 0 }; m.use(0, { x: m.a.x, y: m.a.y }); ok('bound to the ally', m.u.bond === m.a && m.w.bound(m.u)); m.e.x = m.a.x + 150; m.e.y = m.a.y; m.u.hurtT = m.a.hurtT = 0;
  let pal = 0, me = 0; m.w.send('foe', { k: 'attack', id: m.a.id }); for (let i = 0; i < 60 && !pal; i++) { m.w.tick(); for (const e of m.w.events) if (e.k === 'num') { if (e.t === m.a) pal += e.n; if (e.t === m.u) me += e.n; } } ok('takes 10% of it for them', me > 0 && near(me, (me + pal) * .1, .01), me, pal);
  m.u.x += 2000; ok('not from far away', !m.w.bound(m.u)); m.a.hp = 1; m.e.atk = 0; m.w.send('foe', { k: 'attack', id: m.a.id }); m.run(2); ok('over when they die', m.a.dead && !m.u.bond);
  const alone = mk(['hparmrhaste1']); alone.put(alone.a, 0, 0); alone.a.dead = true; alone.a.respawn = 99; const ev = alone.use(); ok('needs an ally', ev.some(e => e.k === 'no') && !alone.u.icd.hparmrhaste1);
  const both = mk(['hparmrhaste1']); both.a.items = ['hparmrhaste1']; both.w.refresh(both.a); both.u.bond = both.a; both.a.bond = both.u; both.hitBy(both.e, both.a); ok('two bound to each other do not pass it on forever', both.a.hp < both.a.max && both.u.hp < both.u.max); }

/* Rally */
{ const m = mk(['hparmrhaste2']); m.use(); ok('shields you and allies', near(m.u.shield, 90, .1) && near(m.a.shield, 90, .1) && !m.e.shield); const t = mk(['hparmrhaste2'], { lv: 11 }); t.use(); ok('more with level', near(t.u.shield, 210, .1)); m.run(3.1); ok('for 3 s', !m.u.shield); }

/* nothing of it is left after dying */
{ const m = mk(['hparmr2', 'mrmsten1', 'hparms1']); const was = [m.u.armor, m.u.ms]; m.u.hardN = 8; m.u.hardT = 4; m.u.buffs.brisk = 3; m.u.walked = 900; m.w.refresh(m.u); m.u.hp = 1; m.hitBy(m.e, m.u); ok('dying takes it all away', m.u.dead && m.u.armor === was[0] && m.u.ms === was[1] && !m.u.walked); }
