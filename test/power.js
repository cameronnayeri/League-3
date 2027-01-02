/* The damage and ability power items (items.js): what each passive and active does. Their stats are checked in tank.js */
const { M, MAPS, ok } = require('./lib.js'), near = (a, b, e = .5) => Math.abs(a - b) <= e, T = M.TICK;
/* a quiet match: me (blue), a friend and two enemies in an open spot. fix(q) changes somebody before it starts */
const mk = (items = [], { key = 'clobber', foe = 'clobber', theirs = [] } = {}) => {
  const w = M.World(MAPS.arena || MAPS.city); w.set('CHAMPS.smokey.kit.vKind', 1); /* his first kit, the new one is in jerry.js */ w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.waves = false; w.opt.jungle = false; for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), a = w.join('pal', 0, 'eon'), e = w.join('foe', 1, foe), e2 = w.join('foe2', 1, 'clobber'), all = [u, a, e, e2];
  const at = w.free(0, 0), put = (q, dx, dy = 0) => { const p = w.free(at.x + dx, at.y + dy); Object.assign(q, { x: p.x, y: p.y, px: p.x, py: p.y }); };
  put(u, 0); put(a, -500); put(e, 200); put(e2, 900);
  u.items = items; e.items = theirs; for (const q of all) { q.def = { ...q.def, regen: 0, ...(q === e ? { hp: 9000 } : {}) }; q.hurtT = 0; q.rank = { q: 1, w: 1, e: 1, r: 1 }; w.refresh(q); q.hp = q.max; q.mana = q.manaMax; }
  const nums = []; /* every hit: [who, how much] */
  const tick = () => { w.tick(); for (const ev of w.events) if (ev.k === 'num') nums.push([ev.t, ev.n]); };
  const run = s => { for (let i = 0; i < Math.round(s / T); i++) tick(); };
  const hitBy = (src, t, n = 1) => { for (let i = 0; i < n; i++) { const was = nums.length; src.atk = 0; src.order = null; w.send(src.pid, { k: 'attack', id: t.id }); for (let j = 0; j < 120 && !nums.slice(was).some(q => q[0] === t); j++) tick(); } w.send(src.pid, { k: 'stop' }); tick(); };
  const use = (slot = 0) => { w.send('me', { k: 'use', slot }); tick(); return w.events; };
  const cast = (q, k, t, s = 1) => { q.cd[k] = 0; q.mana = q.manaMax; w.send(q.pid, { k, x: t.x, y: t.y }); run(s); };
  return { w, u, a, e, e2, run, tick, put, hitBy, use, cast, nums };
};

/* Whirl */
{ const m = mk(['hpad1']); m.put(m.e2, 0, 200); m.u.hp = 300; const miss = m.u.max - 300, hp = m.e.hp; m.use(); ok('hits everybody around for 50', near(hp - m.e.hp, 50 * 100 / (100 + m.e.armor), .5) && m.e2.hp < m.e2.max, hp - m.e.hp);
  ok('heals 10% missing health and 25% damage for each of two', near(m.u.hp - 300, 2 * (miss * .1 + m.u.ad * .25), 1), m.u.hp - 300); ok('15 s cooldown', near(m.u.icd.hpad1, 15, .1)); const far = mk(['hpad1']); far.put(far.e, 700); far.u.hp = 300; far.use(); ok('no heal when it hits nobody', far.u.hp === 300); }

/* Venom */
{ const m = mk(['hpadhaste1']), give = (t, n) => { t.shields.push({ n, left: 20, own: 0 }); t.shield = t.shields.reduce((a, q) => a + q.n, 0); }; give(m.e, 2000); m.hitBy(m.u, m.e); const d = m.nums.at(-1)[1]; ok('nothing before it is used', !m.e.poison && m.e.shield > 1800); m.use(); const was = m.e.shield; m.hitBy(m.u, m.e); ok('the first hit halves their shields', m.e.poison && m.e.shield < was / 2 && m.e.shield > was / 2 - 150, was, m.e.shield, d);
  const left = m.e.shield; m.hitBy(m.u, m.e); ok('the next does not halve them again', m.e.shield > left / 2, left, m.e.shield); m.e.items = ['hparmrhaste2']; m.w.refresh(m.e); const s = m.e.shield; m.w.send('foe', { k: 'use', slot: 0 }); m.tick(); ok('new shields are half as big', near(m.e.shield - s, 45, .1), m.e.shield - s); m.run(7); ok('over after a while', !m.e.poison && !(m.u.venT > 0)); }

/* Rend and Erode */
{ const m = mk(['hpad2']); const ar = m.e.armor; m.hitBy(m.u, m.e); ok('physical damage takes 5% armor', near(m.e.armor, ar * .95, .01)); m.hitBy(m.u, m.e); const quick = m.e.rend.n; m.run(1); for (let i = 0; i < 8; i++) { m.hitBy(m.u, m.e); m.run(1); } ok('at most one a second, six in all', quick <= 2 && m.e.rend.n === 6 && near(m.e.armor, ar * .7, .01), quick, m.e.rend.n); ok('not their magic resist', !m.e.erode); m.run(5.1); ok('gone after 5 s', m.e.armor === ar && !m.e.rend);
  const q = mk(['hpap2'], { key: 'smokey' }); q.hitBy(q.u, q.e); ok('a basic attack is not magic', !q.e.erode); const mr = q.e.mr; q.cast(q.u, 'q', q.e, .8); ok('magic damage takes magic resist', q.e.erode && near(q.e.mr, mr * (1 - .05 * q.e.erode.n), .01), q.e.mr, mr); }

/* Cleave */
{ const m = mk(['hpadas1']); m.put(m.e2, 200, 150); m.hitBy(m.u, m.e); const main = m.nums.find(q => q[0] === m.e)[1], side = m.nums.find(q => q[0] === m.e2); ok('the one beside them takes 40%', side && near(side[1], main * .4, .5), main, side && side[1]); ok('and only once each', m.nums.length === 2); m.put(m.e2, 900); m.nums.length = 0; m.hitBy(m.u, m.e); ok('not far away', m.nums.length === 1); }

/* Chase and Glide */
{ const m = mk(['hpadms1']), ms = m.u.ms; m.hitBy(m.u, m.e); ok('a basic attack gives 10 move speed', near(m.u.ms - ms, 10.4, .01)); m.hitBy(m.u, m.e); ok('more do not add up', near(m.u.ms - ms, 10.4, .01)); m.run(4.1); ok('for 4 s', near(m.u.ms, ms, .01));
  const q = mk(['hpaphastems1'], { key: 'smokey' }), v = q.u.ms; q.hitBy(q.u, q.e); ok('not for physical damage', near(q.u.ms, v, .01)); q.cast(q.u, 'q', q.e, .5); ok('magic damage gives 10 move speed', near(q.u.ms - v, 10.4, .01), q.u.ms - v); }

/* Surge */
{ const m = mk(['hpap1'], { key: 'smokey' }); m.cast(m.u, 'q', m.e, 1.5); const first = m.nums[0][1]; ok('one stack for one ability, however often it hits', m.nums.length > 2 && m.u.surN === 1, m.nums.length, m.u.surN); m.hitBy(m.u, m.e); ok('not for basic attacks', m.u.surN === 1); for (let i = 0; i < 3; i++) m.cast(m.u, 'q', m.e, 1.5); ok('four at most', m.u.surN === 4); m.run(1); m.u.hp = 100; m.nums.length = 0; m.cast(m.u, 'q', m.e, 1.5); ok('each makes abilities 3% stronger', near(Math.max(...m.nums.map(q => q[1])), first * 1.12, .5), first); ok('one more heals 2% of max health', near(m.u.hp - 100, m.u.max * .02, .5) && m.u.surN === 4, m.u.hp); m.run(9); ok('gone in time', !m.u.surN); }

/* Blight */
{ const m = mk(['hpaphaste1'], { key: 'smokey' }); m.cast(m.u, 'q', m.e, .6); ok('no less healing before it is used', !(m.e.cutT > 0)); m.run(6); m.use(); m.hitBy(m.u, m.e); ok('physical damage does not do it', !(m.e.cutT > 0)); m.cast(m.u, 'q', m.e, .6); ok('magic damage cuts healing by half', m.e.cutT > 3 && m.e.cutBy === 50); }

/* Trade */
{ const m = mk(['hpmanaap1'], { key: 'smokey' }), c = m.w.cost(m.u, 'q'); m.u.hp = 300; m.u.def = { ...m.u.def, mreg: 0, mregG: 0 }; m.cast(m.u, 'q', { x: m.u.x - 300, y: m.u.y }, .1); ok('heals 30% of the mana spent', c > 0 && near(m.u.hp - 300, c * .3, .1), m.u.hp - 300, c); m.run(1); m.u.mana = 100; m.nums.length = 0; m.hitBy(m.e, m.u); ok('10% of the damage taken is mana', near(m.u.mana - 100, m.nums[0][1] * .1, .1), m.u.mana - 100); }

/* Delay */
{ const m = mk(['adar1']), base = mk(['adar1']); base.hitBy(base.e, base.u); const full = base.nums[0][1]; m.use(); m.hitBy(m.e, m.u); ok('30% less physical damage', near(m.nums[0][1], full * .7, .1), m.nums[0][1], full); m.hitBy(m.e, m.u); m.put(m.e, 900); const owed = m.u.debt.n; m.nums.length = 0; m.run(6); ok('all of it at the end', !m.u.debt && m.nums.length === 1 && near(m.nums[0][1], owed, .1), owed, JSON.stringify(m.nums.map(q => q[1])));
  const k = mk(['adar1']); k.hitBy(k.u, k.e2.hp ? k.e : k.e); k.use(); k.hitBy(k.e, k.u); const o = k.u.debt.n; k.e.hp = 1; k.a.x = k.e.x - 300; k.a.y = k.e.y; k.w.refresh(k.a); k.nums.length = 0; k.hitBy(k.a, k.e); ok('an assist', k.e.dead && k.u.debt.half); k.nums.length = 0; k.run(6.2); const paid = k.nums.find(q => q[0] === k.u); ok('makes it half', paid && near(paid[1], o / 2, .1), o, paid && paid[1]);
  const no = mk(['adar1'], { foe: 'smokey' }); no.use(); no.cast(no.e, 'q', no.u, .5); ok('not for magic damage', no.nums.length && no.u.debt.n === 0); const die = mk(['adar1']); die.use(); die.hitBy(die.e, die.u); die.u.hp = 1; die.put(die.e, 900); die.run(6); ok('it can kill', die.u.dead && die.e.score.kills === 1); }

/* Lifeline */
{ const m = mk(['admrten1'], { foe: 'smokey' }), at = m.u.max * .3; m.hitBy(m.e, m.u); ok('not at high health', !m.u.shield); m.u.hp = at + 5; m.cast(m.e, 'q', m.u, .5); ok('comes before the damage', m.u.hp === at + 5 && m.u.shield > 0, m.u.hp, at); ok('about 150 and 150% bonus damage', m.u.shields[0].magic === 1 && m.u.shield < 150 + 47 * 1.5 && m.u.shield > 100, m.u.shield); const s = m.u.shield, hp = m.u.hp; m.run(.1); const s2 = m.u.shield; m.u.burns = null; m.hitBy(m.e, m.u); ok('physical damage goes through it', m.u.hp < hp && m.u.shield >= s2 - 30, s, m.u.shield); m.run(5); ok('once, then 60 s', !m.u.shield && m.u.icd.admrten1 > 50); }

/* Statue */
{ const m = mk(['apar1']); m.hitBy(m.e, m.u); const hp = m.u.hp; m.w.send('foe', { k: 'attack', id: m.u.id }); m.use(); m.w.send('me', { k: 'move', x: m.u.x - 300, y: m.u.y }); const x = m.u.x; m.run(1); m.w.send('foe', { k: 'attack', id: m.u.id }); m.run(1.2); ok('nothing hurts or moves them', m.u.hp === hp && m.u.x === x && m.u.statue > 0); ok('nobody can target them', !m.e.order); m.run(.5); ok('over after 2.5 s, then what they clicked happens', !(m.u.statue > 0) && !(m.u.inv > 0) && m.u.x < x); m.hitBy(m.e, m.u); ok('and they can be hurt again', m.u.hp < hp);
  const c = mk(['apar1'], { key: 'ike' }); c.w.send('me', { k: 'recall' }); c.run(.2); c.use(); ok('stops a recall', !(c.u.recall > 0)); }

/* Spell shield */
{ const m = mk(['apmrten1']); m.run(20); ok('not before 30 s', !m.u.ward); m.run(10.1); ok('there after 30 s without damage', !!m.u.ward && m.u.tally.apmrten1.on); m.hitBy(m.e, m.u); ok('a basic attack does not use it', !!m.u.ward && m.u.hp < m.u.max);
  const foes = { smokey: 'q', snorkel: 'e', boulder: 'q', nue: 'e', roamer: 'q', tarot: 'e', gimbal: 'w', drunk: 'e', eon: 'q' }; for (const k in foes) { const t = mk(['apmrten1'], { foe: k }); t.u.ward = 1; const hp = t.u.hp; let used = 0; const c = foes[k]; t.e.mana = 999; if (k === 'tarot') { t.w.send('foe', { k: c, x: t.u.x, y: t.u.y - 150 }); t.run(.9); } t.w.send('foe', { k: c, x: t.u.x, y: t.u.y + (k === 'tarot' ? 150 : 0) }); let bad = ''; for (let i = 0; i < 150; i++) { t.tick(); if (t.w.events.some(e => e.k === 'perk')) used++; if (used && (t.u.hp < hp || t.u.slow > 0 || t.u.stun > 0 || t.u.charm || t.u.knock || t.u.up > 0 || t.u.burns)) bad = JSON.stringify([t.u.hp - hp, t.u.slow, t.u.stun, !!t.u.charm, !!t.u.knock]); } ok(`blocks all of ${k} ${c.toUpperCase()}`, used === 1 && !bad && !t.u.ward, used, bad); }
  const s = mk(['apmrten1'], { foe: 'smokey' }); s.u.ward = 1; s.cast(s.e, 'q', s.u, 2); s.cast(s.e, 'q', s.u, 1); ok('the next use of it hits', s.u.hp < s.u.max); }

/* Sprint, and two items with the same Venom */
{ const m = mk(['adlms1']), v = m.w.speed(m.u); m.use(); ok('Sprint is faster', m.w.speed(m.u) > v * 1.15 && m.u.zipBy === 30, v, m.w.speed(m.u)); m.run(4.1); ok('for 4 s', !m.u.zipBy);
  const q = mk(['adl1', 'hpadhaste1']); q.use(0); ok('two Venoms share one cooldown', q.u.icd.adl1 > 29 && q.u.icd.hpadhaste1 > 29 && q.u.venT > 0); q.e.shields.push({ n: 2000, left: 20, own: 0 }); q.hitBy(q.u, q.e); ok('and cut shields once', q.e.shield > 700 && q.e.shield <= 1000, q.e.shield); }

/* Hone and Underdog */
{ const m = mk(['adl2']); ok('10% more bonus damage', m.u.ad === Math.round(m.u.def.ad + 80 * 1.1), m.u.ad); ok('17 flat armor pen', m.u.fpen === 17);
  const hit = (items, hp) => { const q = mk(items, { key: 'boulder' }); q.e.max = hp; q.e.hp = Math.min(hp, 9000); q.u.ap = 50; q.cast(q.u, 'q', q.e, 1); return q.nums[0][1]; }, a = hit([], 9000), b = hit(['adpen1'], 9000), c = hit(['adpen1'], 100); ok('5% more ability damage to somebody with more max health', near(b, a * 1.05, .1), a, b); ok('not to somebody with less', near(c, a, .1), c); }

/* Vanish and Siege: a kill, and an assist */
{ const m = mk(['adlhaste1', 'adlhaste2']); m.e.hp = 1; m.hitBy(m.u, m.e); ok('a kill makes invisible', m.e.dead && m.u.hidT > .9 && m.w.hid(m.u) && !m.w.sees(1, m.u)); m.run(1.05); ok('for 1 s', !m.w.hid(m.u));
  const city = M.World(MAPS.city); city.rules.firstWave = 1e9; city.nextWave = 1e9; const u = city.join('me', 0, 'clobber'), e = city.join('foe', 1, 'clobber'); u.items = ['adlhaste2']; city.refresh(u); const t = city.units.find(q => q.kind === 'building' && q.team === 1 && city.open(q)), s = city.free(t.x - 150, t.y); u.def = { ...u.def, hp: 90000 }; city.refresh(u);
  const go = () => { Object.assign(u, { x: s.x, y: s.y, atk: 0, hp: u.max }); const was = t.hp; city.send('me', { k: 'attack', id: t.id }); for (let i = 0; i < 300 && t.hp >= was; i++) city.tick(); city.send('me', { k: 'stop' }); city.tick(); return was - t.hp; };
  const plain = go(); ok('a tower takes a normal hit first', plain > 0 && plain < t.max * .1, plain); u.siege = 1; const big = go(); ok('then 15% of its max health more', near(big - plain, t.max * .15, 12), big, t.max); ok('once', go() < t.max * .1 && !u.siege); u.siege = 1; t.hp = t.max * .1; go(); ok('it can bring the tower down, once', t.gone && city.team[0].towers === 1, city.team[0].towers);
  const k = mk(['adlhaste1', 'adlhaste2'], { key: 'eon' }); k.hitBy(k.u, k.e); k.e.hp = 1; k.put(k.a, 0, 150); k.hitBy(k.a, k.e); ok('an assist counts too', k.e.dead && k.u.siege === 1 && k.u.hidT > 0); }

/* Finisher, Scout, Insight, Amplify */
{ const hit = (items, hp, shield = 0) => { const q = mk(items, { key: 'boulder' }); q.e.def = { ...q.e.def, hp: 1000 }; q.w.refresh(q.e); q.u.ap = 100; q.u.fmpen = 0; q.e.hp = hp; if (shield) q.e.shields.push({ n: shield, left: 9, own: 0 }); q.cast(q.u, 'q', q.e, 1); return [q.nums[0][1]]; }, max = 1000, n = hit([], max)[0], low = max * .3;
  ok('nothing above 30% health', near(hit(['apmp1'], max)[0], n, .01)); ok('10% more below it', near(hit(['apmp1'], low - 1)[0], n * 1.1, .1), n); ok('half the hit below it: 5% more', near(hit(['apmp1'], low + n / 2)[0], n * 1.05, .1), hit(['apmp1'], low + n / 2)[0]); ok('shields go first', near(hit(['apmp1'], low + 10, n / 2)[0], n / 2 + (n / 2 - 10) * .1, .1)); }
{ const m = mk(['apmp2'], { key: 'smokey' }); m.cast(m.u, 'q', m.e, .5); ok('no reveal close by', !(m.e.revT > 0) && m.nums.length > 0); m.put(m.e, 680); m.nums.length = 0; m.u.cd.q = 0; m.cast(m.u, 'q', m.e, .7); ok('revealed further than 600 away', m.nums.length > 0 && m.e.revT > 3, m.nums.length, m.e.revT); }
{ const go = (how, key = 'apmana1') => { const m = mk([key]); m.u.def = { ...m.u.def, mreg: 0, mregG: 0, manaG: 0 }; m.w.refresh(m.u); m.w.rules.xp = 0; m.u.mana = 100; if (how === 'level') m.w.tool(m.u, { a: 'level' }); if (how === 'assist') { m.hitBy(m.u, m.e); m.put(m.a, 0, 150); } m.e.hp = 1; if (how !== 'level') m.hitBy(how === 'assist' ? m.a : m.u, m.e); return [(m.u.mana - 100) / m.u.manaMax, m]; };
  for (const key of ['apmana1', 'aphastemana1']) for (const how of ['kill', 'assist']) { const [got, m] = go(how, key); ok(`${key}: ${how} gives 20% of max mana`, m.e.dead && near(got, .2, .001), got); }
  const [got, m] = go('level'); ok('a level too', m.u.level > 1 && near(got, .2, .001), m.u.level, got); m.u.mana = m.u.manaMax - 5; m.e.dead = false; m.e.hp = 1; m.hitBy(m.u, m.e); ok('never more than all of it', m.u.mana <= m.u.manaMax, m.u.mana); }
{ const m = mk(['ap1', 'hpap1']); ok('20% more of all ability power', m.u.ap === Math.round((m.u.def.ap + 250) * 1.2), m.u.ap); }

{ const m = mk(['ad1']), b = m.u.def.ad; ok('10% more of all damage stat', m.u.ad === Math.round((b + 95) * 1.1), m.u.ad); m.u.items = ['ad1', 'adl2']; m.w.refresh(m.u); ok('with Hone too', near(m.u.ad, (b + 175 * 1.1) * 1.1, 1), m.u.ad); }

/* dying takes it all away */
{ const m = mk(['hpap1', 'adar1', 'hpadms1']); m.hitBy(m.u, m.e); m.use(1); m.u.surN = 4; m.u.surT = 6; m.u.rend = { n: 3, by: 5, left: 5, next: 0 }; m.u.hp = 1; m.hitBy(m.e, m.u); ok('dying takes it all away', m.u.dead && !m.u.debt && !m.u.surN && !m.u.rend && !m.e.debt && m.u.armor > 45); m.run(.2); }
