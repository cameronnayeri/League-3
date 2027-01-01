/* Physical and magic damage, magic resist and pen, ability power, crits, life steal, and heal and shield power */
const { M, MAPS, ok } = require('./lib.js'), T = require('../public/tips.js'), near = (a, b, e = .6) => Math.abs(a - b) <= e;
/* two champions beside each other, far from everything that heals them */
const mk = (key = 'clobber', foe = 'clobber') => {
  const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; w.rules.regen = 0; w.opt.towers = false; for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key), t = w.join('foe', 1, foe); u.x = u.px = -500; u.y = u.py = t.y = t.py = 2130; t.x = t.px = -370;
  w.go = s => { const ev = []; for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events); } return ev; };
  const set = (k, v, who = key) => w.set(`CHAMPS.${who}.${k}`, v);
  const punch = () => { w.send('me', { k: 'attack', id: t.id }); let e; for (let i = 0; i < 200 && !e; i++) { w.tick(); e = w.events.find(q => q.k === 'num' && q.by === u); } w.send('me', { k: 'stop' }); w.go(.1); return e; };
  const use = (k, s = .8) => { for (const q of 'qwer') u.rank[q] = 1; w.send('me', { k, x: t.x, y: t.y }); return w.go(s).find(q => q.k === 'num' && q.by === u && q.spell); };
  return { w, u, t, set, punch, use };
};
const after = (n, r) => n * 100 / (100 + r);

/* base magic resist */
{ const bad = []; for (const [k, c] of Object.entries(M.CHAMPS)) if (!(c.mr > 0 && c.mr < c.armor && c.mrG > 0 && c.mrG < c.arG)) bad.push(k); ok('everyone has magic resist, lower than their armor at every level', !bad.length, bad.join());
  const { w, u } = mk(); for (let i = 0; i < 17; i++) w.hack.level(u); ok('it grows with every level', near(u.mr, u.def.mr + 17 * u.def.mrG, .01), u.mr);
  const b = w.units.find(q => q.kind === 'building'); ok('towers stop both alike', b.mr === b.armor && b.mr > 0);
  for (const c of w.camps) c.next = 0; w.tick(); const m = w.units.filter(q => q.kind === 'monster'); ok('camps too', m.length > 0 && m.every(q => q.mr === q.armor && q.mr > 0)); }

/* who checks what */
const same = (n, s, magic) => { const { u, t, set: put, punch, use } = mk('eon'), set = (k, v) => { put(k, v); t.armor = 50; t.mr = 200; /* a slider works everyone's stats out again */ }; u.def.magic = magic; set('ap', 0); s({ u, t, set, punch, use, n }); };
same('an ability is physical', ({ use, u, n }) => { const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 50)), e.n); });
same('a champion with magic: 1 deals magic damage with it', ({ use, u, n }) => { const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 200)), e.n); }, 1);
same('their basic attacks stay physical', ({ punch, u, n }) => { const e = punch(); ok(n, near(e.n, after(u.ad, 50)), e.n); }, 1);
same('magic pen cuts magic resist', ({ use, set, u, n }) => { set('mpen', 40); const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 120)), e.n); }, 1);
same('and leaves armor alone', ({ punch, set, u, n }) => { set('mpen', 40); const e = punch(); ok(n, near(e.n, after(u.ad, 50)), e.n); }, 1);
same('armor pen leaves magic resist alone', ({ use, u, n }) => { u.pen = 50; const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 200)), e.n); }, 1);

/* flat pen: taken off first, then pen in %, and never below 0 */
same('flat armor pen cuts armor', ({ punch, set, u, n }) => { set('fpen', 20); const e = punch(); ok(n, near(e.n, after(u.ad, 30)), e.n); });
same('it comes off before armor pen in %', ({ punch, set, u, n }) => { set('fpen', 20); u.pen = 50; const e = punch(); ok(n, near(e.n, after(u.ad, 15), .3), e.n, after(u.ad, 15)); });
same('armor never goes below 0', ({ punch, set, u, n }) => { set('fpen', 200); const e = punch(); ok(n, near(e.n, u.ad, .1), e.n); });
same('nor together with Crack', ({ punch, set, u, t, n }) => { set('fpen', 30); Object.assign(t, { crackT: 9, crackN: 5, crackBy: 8 }); const e = punch(); ok(n, near(e.n, u.ad, .1), e.n); });
same('flat armor pen leaves magic resist alone', ({ use, set, u, n }) => { set('fpen', 100); const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 200)), e.n); }, 1);
same('flat magic pen comes off before magic pen in %', ({ use, set, u, n }) => { set('mpen', 50); set('fmpen', 100); const e = use('q'); ok(n, near(e.n, after(T.value(u, T.ROWS.eon.q[0], 1), 50)), e.n); }, 1);
same('magic resist never goes below 0', ({ use, set, u, n }) => { set('fmpen', 200); const e = use('q'); ok(n, near(e.n, T.value(u, T.ROWS.eon.q[0], 1)), e.n); }, 1);
same('flat magic pen leaves armor alone', ({ punch, set, u, n }) => { set('fmpen', 200); const e = punch(); ok(n, near(e.n, after(u.ad, 50)), e.n); }, 1);
{ const I = M.ITEMS.tooth; I.fpen = 12; I.fmpen = 9; const { w, u } = mk(); u.items = ['tooth']; w.refresh(u); ok('an item can give both', u.fpen === 12 && u.fmpen === 9, u.fpen, u.fmpen); delete I.fpen; delete I.fmpen; }

/* ability power: on the card and in the game */
{ const o = Cast.LIST.eon.dmg.q[2], row = T.ROWS.eon.q[0]; o.ap = row.ap = .5; same('ability power', ({ use, set, u, n }) => { set('ap', 200); const e = use('q'), base = row.v[0] + (o.ad || 0) * u.ad + (o.plus || 0) * (u.ad - u.def.ad); ok(n + ' adds its share to an ability', u.ap === 200 && near(e.n, after(base + 100, 50)) && near(T.value(u, row, 1), base + 100, .01), e.n); }); delete o.ap; delete row.ap; }

/* crits */
{ const { u, t, punch } = mk(); t.armor = 0; u.crit = 100; const e = punch(); ok('a crit deals 200%', e.crit === 1 && near(e.n, u.ad * 2), e.n); }

/* life steal */
{ const { u, t, punch } = mk('eon'); u.steal = 20; u.hp = 100; const e = punch(); ok('life steal heals from a basic attack', near(u.hp, 100 + e.n * .2, .1), u.hp); }
{ const { u, use } = mk('eon'); u.steal = 20; u.hp = 100; const e = use('q'); ok('and not from an ability', e.n > 20 && u.hp === 100, u.hp); ok('its card does not promise any', !T.get(u, 'q', () => 1).rows.some(q => q.n === 'Life steal')); u.def.steals = { q: 100 }; ok('an ability made for it says so on its card', T.get(u, 'q', () => 1).rows.some(q => q.n === 'Life steal')); }
{ const was = Cast.LIST.eon.make, half = { steal: 'q' }; Cast.LIST.eon.make = A => was({ ...A, damage: (u, t, n, o) => A.damage(u, t, n, { ...o, ...half }) }); const a = mk('eon'), b = mk('eon'); Cast.LIST.eon.make = was;
  for (const q of [a, b]) { q.u.steal = 20; q.u.hp = 100; } a.u.def.steals = { q: 50 }; const e = a.use('q'); b.use('q'); ok('one that is listed heals at its share', near(a.u.hp, 100 + e.n * .1, .1), a.u.hp); ok('one that is not listed heals nothing', b.u.hp === 100, b.u.hp); }

/* heal and shield power. Each one without it and with 50% */
const more = (n, key, s) => { const [a, b] = [0, 50].map(v => { const q = mk(key); q.p = q.w.join('pal', 0, 'eon'); q.p.x = q.p.px = -560; q.p.y = q.p.py = 2130; q.t.x = q.t.px = 1500; for (const k of 'qwer') q.u.rank[k] = 1; q.set('hsp', v); q.u.hp = q.p.hp = 100; return s(q); }); ok(n, a > 5 && near(b, a * 1.5, a * .03 + .5), a, b); };
const at = (q, k, o, s) => { q.w.send('me', { k, x: o.x, y: o.y, id: o.id }); q.w.go(s); };
more('a shield on himself (Clobber W)', 'clobber', q => { at(q, 'w', { x: -900, y: 2130 }, .1); return q.u.shield; });
more('a shield on an ally (Drunk W)', 'drunk', q => { at(q, 'w', q.p, .6); return q.p.shield; });
more('a heal on an ally (Drunk Q)', 'drunk', q => { at(q, 'q', q.p, 1); return q.p.hp - 100; });
more('a card that shields an ally (Tarot Q)', 'tarot', q => { at(q, 'q', q.p, 0); q.w.send('me', { k: 'q', up: 1, x: q.p.x, y: q.p.y }); let n = 0; for (let i = 0; i < 90; i++) { q.w.tick(); n = Math.max(n, q.p.shield); } return n; });
for (const [s, n, f] of [['barrier', 'Barrier', q => q.u.shield], ['heal', 'Heal, on the ally too', q => q.p.hp - 100]]) more(n, 'clobber', q => { q.u.spells = { d: s, f: 'blink' }; at(q, 'd', q.u, .05); return f(q); });
{ const { w, u } = mk('drunk'), p = w.join('pal', 0, 'eon'); w.set('CHAMPS.eon.hsp', 50); p.x = p.px = -560; p.y = p.py = 2130; u.rank.w = 1; w.send('me', { k: 'w', x: p.x, y: p.y, id: p.id }); w.go(.6); ok('it counts whoever casts it, not who gets it', near(p.shield, T.value(u, T.ROWS.drunk.w.find(r => r.n === 'Shield'), 1)), p.shield); }

/* the five who scale with ability power: with every ability, and not with their damage any more */
const CASTERS = ['smokey', 'roamer', 'drunk', 'boulder', 'tarot'];
ok('only they deal magic damage with abilities', Object.keys(M.CHAMPS).filter(k => M.CHAMPS[k].magic).sort().join() === [...CASTERS].sort().join());
for (const key of CASTERS) {
  const rows = Object.values(T.ROWS[key]).flat().filter(r => r.dmg), { u } = mk(key); let bad = [];
  for (const r of rows) { u.ad = 100; u.ap = 0; const l = T.get(u, 'q', () => 1) && T.value(u, r, 1); u.ad = 300; const a = T.value(u, r, 1); u.ap = 100; if (a !== l || (r.dk ? !(M.CHAMPS[key].kit[r.dk + 'Ap'] > 0) : !(T.value(u, r, 1) > a))) bad.push(r.n); }
  ok(`${key}: every number on the cards grows with ability power only`, rows.length > 3 && !bad.length, bad.join());
  /* in a fight: all of it is stopped by magic resist and none of it by armor */
  const deal = (armor, mr, ap, ad) => { const q = mk(key), c = { armor: q.t.def.armor, mr: q.t.def.mr }; q.set('ap', ap); q.u.ad = ad; q.t.max = q.t.hp = 1e6; q.t.armor = armor; q.t.mr = mr; let n = 0; const spell = e => e.k === 'num' && e.by === q.u && e.spell; for (const k of 'qwer') q.u.rank[k] = 1; q.w.cheat.cd = 1;
    for (const k of 'qer') { q.w.send('me', { k, x: q.t.x, y: q.t.y, id: q.t.id }); if (key === 'tarot' && k === 'q') { q.w.go(.5); q.w.send('me', { k: 'let', a: 'q', x: q.t.x, y: q.t.y, n: 1 }); } for (let i = 0; i < 90; i++) { q.w.tick(); q.t.armor = armor; q.t.mr = mr; q.u.ad = ad; n += q.w.events.filter(spell).reduce((a, e) => a + e.n, 0); } } return n; };
  const base = deal(0, 0, 0, 60), close = (a, b) => near(a, b, b * .02 + .5);
  ok(`${key}: armor does nothing, magic resist halves it`, base > 50 && close(deal(100, 0, 0, 60), base) && close(deal(0, 100, 0, 60), base / 2), base, deal(100, 0, 0, 60), deal(0, 100, 0, 60));
  ok(`${key}: damage adds nothing, ability power does`, close(deal(0, 0, 0, 300), base) && deal(0, 0, 200, 60) > base * 1.15, base, deal(0, 0, 0, 300), deal(0, 0, 200, 60));
}
{ const grow = (n, key, s) => { const [a, b] = [0, 200].map(v => { const q = mk(key); q.p = q.w.join('pal', 0, 'eon'); q.p.x = q.p.px = -560; q.p.y = q.p.py = 2130; q.t.x = q.t.px = 1500; for (const k of 'qwer') q.u.rank[k] = 1; q.set('ap', v); q.u.hp = q.p.hp = 100; return s(q); }); ok(n, a > 5 && b > a + 40, a, b); };
  grow('ability power: Drunk W shields an ally for more', 'drunk', q => { at(q, 'w', q.p, .6); return q.p.shield; });
  grow('ability power: Drunk Q heals an ally for more', 'drunk', q => { at(q, 'q', q.p, 1); return q.p.hp - 100; });
  grow('ability power: Roamer E shields an ally for more', 'roamer', q => T.value(q.u, T.ROWS.roamer.e.find(r => r.n === 'Shield'), 1)); }
/* Smokey's burn is magic damage too. Another champion's burn is stopped by nothing */
{ const { w, u, t, set } = mk('smokey'); set('ap', 100); t.armor = 50; t.mr = 100; t.max = t.hp = 1e5; u.rank.q = 1; w.send('me', { k: 'q', x: t.x, y: t.y }); const e = w.go(3).filter(q => q.k === 'num' && q.by === u && q.spell), last = e[e.length - 1]; ok('magic resist stops Smokey\'s burn', near(last.n, 7, .1), last.n); }
