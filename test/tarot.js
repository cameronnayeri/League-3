/* The tarot champion: the five cards of Q, the Fool, the Lovers, the Wheel of Fortune and Foretold */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000;
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'tarot'), pal = w.join('pal', 0, 'clobber');
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (const b of w.units) if (b.kind === 'building') b.range = 0;
  for (let i = 1; i < 18; i++) w.hack.level(u);
  for (let i = 0; i < 20; i++) for (const k of 'rqwe') if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  for (const id in set) w.set('CHAMPS.tarot.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = [];
  put(u, X, Y); put(pal, X, Y + 900); w.tick();
  const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); shows.push(...w.events.filter(e => e.k === 'show')); if (f) f(i / 60); } };
  const foe = (x, y, key = 'clobber') => { const d = w.hack.dummy(x, y, key); d.post = null; go(.05); d.max = d.hp = HP; put(d, x, y); d.regen = 0; return d; };
  return { w, u, pal, go, foe, put, shows, K: u.def.kit, s: c => w.send('me', c), n: s => shows.filter(e => e.s === s).length, z: k => w.zones.filter(z => z.k === k && !z.done) };
};
const near = (a, b, d = 2) => Math.abs(a - b) <= d;
const raw = (t, n, r = 5) => t.K[n + 'Dmg'] + t.K[n + 'Up'] * (r - 1) + t.K[n + 'Ap'] / 100 * t.u.ap;
const hit = (t, d, v) => v * 100 / (100 + d.mr); // an ability, so magic resist

/* ---------- Q: which card ---------- */
const NAMES = ['chariot', 'tower', 'star', 'hanged', 'sun'], CARD = /^tarot(chariot|tower|star|hanged|sun)$/;
const landed = t => t.shows.filter(e => CARD.test(e.s)), named = t => landed(t).map(e => e.s.slice(5)).join();
/* hold Q for so long, then let go over a spot */
const hold = (t, s, x = X + 400, y = Y) => { t.s({ k: 'q', x, y }); if (s) t.go(s); t.s({ k: 'let', a: 'q', x, y }); };
const card = (t, i, x, y) => hold(t, i ? t.K.qStep * i + .1 : 0, x, y);
for (let i = 0; i < 5; i++) { const t = mk(); card(t, i); t.go(.6); ok(`held for ${i} steps: ${NAMES[i]}`, named(t) === NAMES[i], named(t)); }
{ const t = mk(); for (let i = 0; i < 3; i++) { t.u.cd.q = 0; card(t, 0); t.go(1); } ok('a tap is the shield every time', named(t) === 'chariot,chariot,chariot', named(t)); }
{ const t = mk(); hold(t, 6); t.go(.6); ok('held for long it stays on the fifth', named(t) === 'sun', named(t)); }
{ const t = mk(); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.9); const none = !landed(t).length && !(t.u.cd.q > 0); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.6); ok('nothing lands and no cooldown while it is held, a second press places it too', none && named(t) === 'star' && t.u.cd.q > 5, named(t)); }
{ const t = mk(); t.s({ k: 'move', x: X - 900, y: Y }); t.s({ k: 'q', x: X, y: Y }); t.go(1); ok('she walks while holding', t.u.x < X - 200 && t.u.taQ > .9, t.u.x - X); t.s({ k: 'e', x: X, y: Y }); t.go(.3); ok('but uses nothing else', !(t.u.stT > 0) && t.u.taQ > 0); t.u.stun = .3; t.go(.1); ok('a stun puts the card away, without a cooldown', !(t.u.taQ > 0) && !(t.u.cd.q > 0)); t.go(1); ok('and nothing comes after', !landed(t).length); }
{ const t = mk(); t.u.cd.q = .2; hold(t, 0); t.go(1); ok('a tap just before it is ready still places the first card', named(t) === 'chariot' && !(t.u.taQ > 0), named(t)); }
{ const n = (v, held) => { const t = mk(); t.s({ k: 'q', x: X + 400, y: Y }); t.go(held); t.s({ k: 'let', a: 'q', x: X + 400, y: Y, n: v }); t.go(.6); return named(t); }; ok('the card the player saw counts when it is one off, not more', n(0, .45) === 'chariot' && n(2, .75) === 'star' && n(4, .1) === 'chariot', n(0, .45), n(2, .75), n(4, .1)); }

/* ---------- Q: where, and how long ---------- */
{ const at = far => { const t = mk(); card(t, 0, X + far); t.go(.7); return Math.round(landed(t)[0].x - X); }; ok('it lands at the cursor, up to its range', at(300) === 300 && at(3000) === 750, at(300), at(3000)); }
{ const t = mk(); card(t, 0); t.go(.6); const e = landed(t)[0], z = t.z('tarotlay')[0]; ok('one landing, 280 across and 170 deep', landed(t).length === 1 && e.wide === 140 && e.r === 85); t.go(3.6); const still = t.z('tarotlay').length; t.go(.5); ok('it stays for 4 s', z.d === 4 && still === 1 && !t.z('tarotlay').length); }
/* it reaches a body that touches it: its edges are 140 and 85 from its middle */
{ const at = (x, y, ally) => { const t = mk(), d = ally ? t.pal : t.foe(X, Y + 700), r = d.r; d.regen = 0; if (!ally) d.hp = HP; t.put(d, X + 400 + x(r), Y + y(r)); card(t, ally ? 0 : 1); t.go(.45); return ally ? d.shield > 0 : d.hp < HP; }, no = () => 0;
  ok('a card reaches whoever it touches: at its side, its end and behind it', at(no, r => 140 + r - 4) && at(r => 85 + r - 4, no) && at(r => -85 - r + 4, no)); ok('and nobody just past it', !at(no, r => 140 + r + 4) && !at(r => 85 + r + 4, no) && !at(r => 85 + r * .8, r => 140 + r * .8)); ok('the same for allies', at(no, r => 140 + r - 4, 1) && !at(no, r => 140 + r + 4, 1)); }

/* ---------- Q: what each card does ---------- */
/* an ally, an enemy and she herself, all on the card from the start. seen: the most of everything */
const stand = (i, s, late) => { const t = mk(); t.w.set('rules.regen', 0); const d = t.foe(X + 400, Y); d.hp = HP; t.pal.max = 9000; t.pal.hp = 1000; t.u.hp = 300; card(t, i); const wait = () => { let n = 0; while (!landed(t).length && n++ < 90) t.go(1 / 60); }; if (!late) { t.put(t.pal, X + 400, Y); t.put(d, X + 400, Y); } else { t.put(d, X + 400, Y + 900); t.put(t.pal, X + 400, Y + 900); } wait(); t.put(t.u, X + 400, Y); if (late) { t.put(t.pal, X + 400, Y); t.put(d, X + 400, Y); } t.go(s); return { t, d, pal: t.pal, u: t.u }; };
{ const a = stand(0, .1), v = raw(a.t, 'qWard'); ok('the Chariot: allies get a shield at once', near(a.pal.shield, v, 2) && !(a.d.shield > 0) && a.d.hp === HP, a.pal.shield | 0, v | 0); a.t.go(.5); ok('and more while they stand on it, she too', near(a.pal.shield, v + raw(a.t, 'qWardS') / 2, 2) && near(a.u.shield, raw(a.t, 'qWardS') / 2, 2), a.pal.shield | 0, a.u.shield | 0); }
{ const a = stand(1, .1), v = hit(a.t, a.d, raw(a.t, 'qBlow')); ok('the Tower: enemies are hurt at once', near(HP - a.d.hp, v) && a.pal.hp === 1000, (HP - a.d.hp) | 0, v | 0); a.t.go(4.2); const all = v + 4 * hit(a.t, a.d, raw(a.t, 'qBlowS')); ok('and over the 4 s they stand on it', near(HP - a.d.hp, all, 3), (HP - a.d.hp) | 0, all | 0); }
{ const a = stand(2, .1), v = raw(a.t, 'qMend'); ok('the Star: allies are healed at once', near(a.pal.hp - 1000, v, 2) && a.d.hp === HP, a.pal.hp - 1000, v); a.t.go(4.2); const all = v + 4 * raw(a.t, 'qMendS'); ok('and over the 4 s they stand on it', near(a.pal.hp - 1000, all, 8), (a.pal.hp - 1000) | 0, all | 0); }
{ const a = stand(3, .1); ok('the Hanged Man: enemies are slowed by half at once', near(a.d.slowBy, .5, .001) && a.d.slow > .8 && a.d.hp === HP && !(a.pal.slow > 0), a.d.slowBy); a.t.go(1.2); ok('then by a quarter while they stand on it', a.d.slow > 0 && near(a.d.slowBy, .25, .001), a.d.slowBy); a.t.put(a.d, X, Y + 900); a.t.go(.4); ok('and not after they step off', !(a.d.slow > 0)); }
{ const a = stand(4, .2), t = a.t;
  ok('the Sun: allies deal more damage, enemies do not', t.pal.boldT > .9 && near(t.pal.boldBy, .2, .001) && t.u.boldT > 0 && !(a.d.boldT > 0), t.pal.boldT, t.pal.boldBy); t.put(t.pal, X, Y + 900); t.go(.8); const on = t.pal.boldT > 0; t.go(.4); ok('and for 1 s after they step off', on && !(t.pal.boldT > 0)); }
{ const one = by => { const t = mk(), d = t.foe(X + 200, Y); d.hp = HP; if (by) { t.u.boldT = 9; t.u.boldBy = by; } t.s({ k: 'attack', id: d.id }); let got = 0; t.go(1, () => { if (!got && d.hp < HP) got = HP - d.hp; }); return got; }, a = one(0), b = one(.2); ok('that is 20% more', a > 20 && near(b / a, 1.2, .01), a.toFixed(1), b.toFixed(1)); }
{ const a = stand(1, .1, 1), b = stand(0, .1, 1), e = stand(1, 1.1, 1); ok('who steps on later gets no burst', a.d.hp === HP && !(b.pal.shield > 0)); ok('only what comes over time', near(HP - e.d.hp, hit(e.t, e.d, raw(e.t, 'qBlowS')), 2) && !e.d.fore, (HP - e.d.hp) | 0); }

/* ---------- R, Wheel of Fortune ---------- */
{ const t = mk(); card(t, 0); t.go(.6); t.shows.length = 0; const cd = t.u.cd.q; t.s({ k: 'r', x: X, y: Y }); t.go(.05); ok('R makes Q ready again at once', cd > 5 && !(t.u.cd.q > 0) && t.u.taR > 7.9 && t.u.cd.r > 50, cd); t.s({ k: 'q', x: X + 300, y: Y }); t.w.tick(); const quick = t.z('tarotcard').length === 1 && !t.u.cast && !(t.u.taQ > 0); ok('and Q flies at once, not held and with no wind up', quick);
  t.s({ k: 'let', a: 'q', x: X + 300, y: Y, n: 0 }); t.go(.4); for (let i = 1; i < 5; i++) { t.s({ k: 'q', x: X + 300, y: Y }); t.go(.4); } t.go(.4); ok('all five in their order, one a press', named(t) === NAMES.join(), named(t)); ok('after the fifth R is over and Q has its cooldown', !(t.u.taR > 0) && t.u.cd.q > 5); }
{ const t = mk(); t.s({ k: 'r', x: X, y: Y }); t.go(.05); for (let i = 0; i < 20; i++) { t.s({ k: 'q', x: X + 300, y: Y }); t.go(.05); } const n = t.z('tarotcard').length + t.z('tarotlay').length; ok('a short time between two cards', n === 4, n); }
{ const t = mk(); t.s({ k: 'r', x: X, y: Y }); t.go(.1); t.s({ k: 'q', x: X + 300, y: Y }); t.go(7.7); const on = t.u.taR > 0; t.go(.4); ok('it ends after 8 s and Q starts its cooldown', on && !(t.u.taR > 0) && t.u.cd.q > 5); }
{ const t = mk(); t.s({ k: 'r', x: X, y: Y }); t.go(8.2); ok('no card placed: Q stays ready', !(t.u.taR > 0) && !(t.u.cd.q > 0)); t.u.cd.r = 0; t.s({ k: 'r', x: X, y: Y }); t.go(.1); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.4); t.s({ k: 'q', x: X + 300, y: Y }); t.go(8); t.u.cd.r = 0; t.shows.length = 0; t.s({ k: 'r', x: X, y: Y }); t.go(.1); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.6); ok('the next R starts at the shield again', named(t) === 'chariot', named(t)); }
{ const t = mk(), d = t.foe(X + 6000, Y); t.s({ k: 'r', x: X, y: Y }); t.go(2.5); ok('nothing of the old R: no damage, no Foretold, not Revealed', d.hp === HP && !d.fore && !(d.revT > 0) && !d.took); }
{ const t = mk({ rTime: 3 }); t.s({ k: 'r', x: X, y: Y }); t.go(.1); t.s({ k: 'q', x: X + 300, y: Y }); t.go(3.2); t.u.cd.q = 0; card(t, 1); t.go(.6); ok('after it Q is held again', named(t) === 'chariot,tower', named(t)); }

/* ---------- Foretold ---------- */
{ const t = mk({ qBlowSDmg: 0, qBlowSUp: 0, qBlowSAp: 0 }), d = t.foe(X + 400, Y); d.hp = HP; card(t, 1); t.go(.42); ok('an ability makes an enemy champion Foretold and Revealed for 4 s', d.fore && near(d.fore.left, 4, .2) && near(d.revT, 4, .2) && !(d.shownT > 0));
  const h = d.hp; t.s({ k: 'attack', id: d.id }); let first = 0; t.go(1, () => { if (!first && d.hp < h) first = h - d.hp; }); const want = t.u.ad * 100 / (100 + d.armor) + hit(t, d, raw({ K: { xDmg: t.K.pDmg, xUp: t.K.pUp, xAp: t.K.pAp }, u: t.u }, 'x', t.u.level));
  ok('her next basic attack does bonus damage', t.n('fated') === 1 && near(first, want, 3), first | 0, want | 0); ok('once, then the mark is gone but they stay Revealed', !d.fore && d.revT > 2); t.go(4); ok('and then that runs out too', !(d.revT > 0)); }
{ const t = mk({ pTime: 1, pSee: 3 }), d = t.foe(X + 400, Y); card(t, 1); t.go(1.9); ok('each has its own time', !d.fore && d.revT > 0, d.revT); t.w.bare[0] = false; t.put(d, 1500, -1500); t.w.tick(); const lit = t.w.lit(0, d.x, d.y), saw = t.w.sees(0, d); ok('her team sees them far away in the dark', !lit && saw); d.revT = 0; ok('and not without it', !t.w.sees(0, d)); }
{ const t = mk(), k = t.foe(X + 400, Y, 'ike'); card(t, 1); t.go(.42); k.ikQ = 0; const before = t.w.sees(0, k); k.ikQ = 9; const gone = t.w.sees(0, k); k.ikQ = 0; ok('Revealed does not show Ike while he is invisible, and does again after', k.revT > 0 && before && !gone && t.w.sees(0, k)); }
{ const t = mk({ qBlowSDmg: 0, qBlowSUp: 0, qBlowSAp: 0 }), d = t.foe(X + 400, Y); card(t, 1); t.go(.42); const s = t.u.score.kills; t.put(t.pal, X + 330, Y); t.w.send('pal', { k: 'attack', id: d.id }); t.go(1); ok('an ally uses it up too', t.n('fated') === 1 && !d.fore); }

{ const t = mk(), d = t.foe(X + 400, Y); card(t, 1); t.go(.45); const had = !!d.fore; d.fore = null; t.go(2); ok('standing on the Tower does not bring Foretold back', had && !d.fore); const s = mk(), e = s.foe(X + 400, Y); card(s, 3); s.go(.45); ok('the Hanged Man makes them Foretold too', !!e.fore && e.revT > 3); }

/* ---------- W ---------- */
{ const t = mk(), K = t.K; t.put(t.pal, X + 400, Y); t.s({ k: 'w', x: X + 350, y: Y, id: t.pal.id }); t.go(.2); ok('the Fool is a card on its way first', !(t.pal.inv > 0) && t.n('tarotfoolfly') === 1); t.go(.1); ok('then it reaches the ally under the mouse', t.pal.inv > .4 && t.pal.halt > .4 && !(t.u.inv > 0)); t.go(.4); ok('for 0.5 s', t.pal.inv > 0); t.go(.1); ok('and no longer', !(t.pal.inv > 0) && !(t.pal.halt > 0));
  t.u.cd.w = 0; t.s({ k: 'w', x: X + 400 + t.pal.r + 110, y: Y }); t.go(.2); ok('on herself it takes as long', !(t.u.inv > 0) && !(t.u.halt > 0)); t.go(.1); ok('with nobody near the mouse she gets it', t.u.inv > .4 && t.u.halt > .4); ok('and not the ally', !(t.pal.inv > 0)); t.go(1); t.u.cd.w = 0; t.put(t.pal, X + K.wLen + 200, Y); t.s({ k: 'w', x: t.pal.x, y: Y, id: t.pal.id }); t.go(.3); ok('an ally too far away: nothing happens and it stays ready', !(t.u.inv > 0) && !(t.pal.inv > 0) && !t.u.cd.w);
  const d = t.foe(X + 200, Y); t.s({ k: 'w', x: d.x, y: Y, id: d.id }); t.go(.3); ok('never an enemy', !(d.inv > 0) && t.u.inv > .1); }

{ const near1 = (x, two) => { const t = mk(); t.put(t.pal, X + 400, Y); const b = two && t.w.join('pal2', 0, 'ike'); if (b) t.put(b, X + 600, Y); t.s({ k: 'w', x: X + x, y: Y }); t.go(.3); return [t.u, t.pal, b].map(q => q && q.inv > 0 ? 1 : 0).join(''); };
  ok('a cursor near an ally finds them', near1(400 + 150) === '010', near1(400 + 150)); ok('the closest of two', near1(480, 1) === '010' && near1(520, 1) === '001', near1(480, 1), near1(520, 1));
  const t = mk(); t.put(t.pal, X + 150, Y); t.s({ k: 'w', x: X + 40, y: Y }); t.go(.3); ok('or herself, when she is closer to it than the ally', t.u.inv > 0 && !(t.pal.inv > 0)); }
/* held still: nothing new, but what is under way goes on */
{ const held = (before, during, set) => { const t = mk(set); t.put(t.pal, X + 400, Y); const p = c => t.w.send('pal', c); before(t, p); t.s({ k: 'w', x: t.pal.x, y: Y, id: t.pal.id }); t.go(.27); const x = t.pal.x; during(t, p); t.go(.4); return { t, x, p: t.pal, moved: Math.abs(t.pal.x - x) }; }, none = () => {};
  let r = held((t, p) => { p({ k: 'move', x: X + 2000, y: Y }); }, none); ok('somebody who walks stops', r.p.halt > 0 && r.moved < 1, r.moved); r.t.go(.4); ok('and walks on after', r.p.x > r.x + 30, r.p.x - r.x);
  r = held(none, (t, p) => p({ k: 'move', x: X + 2000, y: Y })); ok('a click meanwhile waits', r.moved < 1); r.t.go(.4); ok('and happens right after', r.p.x > r.x + 30);
  r = held(t => { for (let i = 1; i < 6; i++) t.w.hack.level(t.pal); t.w.send('pal', { k: 'rank', a: 'e' }); t.go(.05); }, (t, p) => p({ k: 'e', x: X + 2000, y: Y })); ok('no ability meanwhile', !(r.p.cd.e > 0) && !r.p.dash && r.moved < 1); r.t.go(.5); ok('it goes off after', r.p.cd.e > 0);
  r = held(none, (t, p) => p({ k: 'd', x: X + 2000, y: Y })); ok('no summoner spell either', r.moved < 1 && !(r.p.cd.d > 0));
  r = held((t, p) => { p({ k: 'recall' }); t.go(.1); }, none); const left = r.p.recall; r.t.go(.5); ok('a recall goes on', left > 0 && r.p.recall < left && r.p.recall > 0, left, r.p.recall);
  const t = mk(); const v = t.w.join('sis', 0, 'tarot'); t.put(v, X + 200, Y + 100); t.w.hack.level(v); t.w.send('sis', { k: 'rank', a: 'q' }); t.go(.1); t.w.send('sis', { k: 'q', x: X, y: Y }); t.go(.1); t.s({ k: 'w', x: v.x, y: v.y, id: v.id }); t.go(.3); t.w.send('sis', { k: 'let', a: 'q', x: X, y: Y, n: 0 }); t.go(.05); const on = v.halt > 0 && v.taQ > 0; t.go(1); ok('a card let go meanwhile is placed right after, the one she saw', on && named(t) === 'chariot', on, named(t));
  const c = mk(); c.put(c.pal, X + 400, Y); const e = c.foe(X + 800, Y); c.pal.charm = { by: e, left: 2 }; c.s({ k: 'w', x: c.pal.x, y: Y, id: c.pal.id }); c.go(.27); const cx = c.pal.x; c.go(.3); ok('a charmed ally does not walk meanwhile', c.pal.halt > 0 && Math.abs(c.pal.x - cx) < 1, c.pal.x - cx); }

/* ---------- E ---------- */
{ const t = mk(), d = t.foe(X + 400, Y), pull = set => { t.put(d, X + 400, Y); if (set != null) t.w.set('rules.charmSlow', set); d.charm = { by: { x: X + 3000, y: Y, r: 0 }, left: 1 }; const x = d.x; t.go(.5); d.charm = null; return d.x - x; }, half = pull(), full = pull(0); ok('a charm slows by half', half > 40 && near(half * 2, full, 3), half.toFixed(1), full.toFixed(1)); }
const lovers = (n, wait = .5) => { const t = mk(), d = Array.from({ length: n }, (_, i) => t.foe(X + 370 + i * 330, Y + 20)); for (const q of d) q.hp = HP; t.s({ k: 'e', x: X + 300, y: Y }); t.go(wait); const cd = t.u.cd.e, up = t.w.again(t.u, 'e'); t.s({ k: 'e', x: X + 760, y: Y }); let stun = 0, charm = 0; t.go(2.4, () => { stun = Math.max(stun, ...d.map(q => q.stun || 0)); charm = Math.max(charm, ...d.map(q => q.charm ? q.charm.left : 0)); }); return { t, d, cd, up, stun, charm }; };
{ const r = lovers(1); ok('E waits for a second card, not on cooldown yet', r.up > 3 && !(r.cd > 0), r.up); ok('one champion on the line is hurt and stunned', near(HP - r.d[0].hp, hit(r.t, r.d[0], raw(r.t, 'e'))) && near(r.stun, 1.6, .05) && !r.charm, (HP - r.d[0].hp) | 0, r.stun); ok('then it goes on cooldown', r.t.u.cd.e > 9 && !r.t.z('tarotlover').length && r.t.n('tarotsnap') === 1); }
{ const r = lovers(2); const gap = Math.abs(r.d[0].x - r.d[1].x); ok('two champions are charmed, not stunned, and walk to each other', near(r.charm, 1.6, .05) && !r.stun && gap < 200, gap | 0); }
{ const at = (rank, n) => { const t = mk(), d = Array.from({ length: n }, (_, i) => t.foe(X + 370 + i * 330, Y + 20)); t.u.rank.e = rank; t.s({ k: 'e', x: X + 300, y: Y }); t.go(.5); t.s({ k: 'e', x: X + 760, y: Y }); let m = 0; t.go(1.6, () => { m = Math.max(m, d[0].stun || 0, d[0].charm ? d[0].charm.left : 0); }); return m; }, all = [1, 2].map(n => [1, 2, 3, 4, 5].map(r => at(r, n))); ok('the stun and the charm last 1.2 to 1.6 s, by rank', all.every(l => l.every((v, i) => near(v, 1.2 + i * .1, .04))), all.map(l => l.map(v => v.toFixed(2)).join()).join(' ')); }
/* on both sides of a wall */
{ const t = mk({ eCharm: 3 }), y = -2100; t.put(t.u, -1500, -2400); const d = [-1650, -1350].map(x => t.foe(x, y)); for (const q of d) q.hp = HP; const p = d.map(q => ({ x: q.x, y: q.y })); t.s({ k: 'e', x: -1750, y }); t.go(.2); t.s({ k: 'e', x: -1250, y }); let both = 0; t.go(4, () => { if (d.every(q => q.charm)) both = 1; if (both && !d[0].charm) both = 2; if (both === 1) d.gap = Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y); });
  const went = d.map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y)); ok('charmed on both sides of a wall: both walk around it and meet', both && d.gap < 145 && went.every(l => l > 60), d.gap, went.map(Math.round).join()); }
{ const t = mk(); t.s({ k: 'e', x: X + 300, y: Y }); t.go(4.6); ok('without a second card half the cooldown is given back', t.u.cd.e > 5 && t.u.cd.e <= 6.1 && !t.z('tarotlover').length, t.u.cd.e.toFixed(1)); }
{ const t = mk(); t.s({ k: 'e', x: X + 3000, y: Y }); t.go(.3); const z = t.z('tarotlover')[0]; ok('no further than its range', near(z.x - X, 800)); }
{ const t = mk(); t.s({ k: 'e', x: X + 300, y: Y }); t.go(4.05); t.s({ k: 'e', x: X + 600, y: Y }); t.go(1.4); ok('a second card at the last moment still counts', t.n('tarotsnap') === 1); }

/* the cards of E fly, the nearer one is there sooner */
{ const fly = far => { const t = mk(); t.s({ k: 'e', x: X + far, y: Y }); t.go(.3); return t.z('tarotlover')[0].half; }; ok('a card takes longer the further it goes', near(fly(800), .5, .02) && near(fly(200), .125, .02), fly(800).toFixed(2), fly(200).toFixed(2)); }
{ const when = (a, b) => { const t = mk({ eSpeed: 800 }); let s = 0; t.s({ k: 'e', x: X + a, y: Y }); t.go(.2); t.s({ k: 'e', x: X + b, y: Y }); t.go(3, q => { if (!s && t.n('tarotsnap')) s = q; }); return s; };
  ok('it snaps half a second after both have landed', near(when(100, 800), .15 + 1 + .5, .06) && near(when(800, 100), 1.15 - .2 + .5, .06), when(100, 800).toFixed(2), when(800, 100).toFixed(2)); }

ok('she can be picked', M.ROSTER.includes('tarot'));
/* the eyes of Revealed: only while the other team would not see them without it */
{ const t = mk(), d = t.foe(X + 400, Y); t.w.bare[0] = t.w.bare[1] = false; const at = (x, y) => { for (let i = 0; i < 10; i++) { t.put(d, x, y); t.w.tick(); } return !!d.eyed; };
  d.revT = 9; ok('no eyes on somebody in plain sight', !at(X + 400, Y)); ok('eyes on somebody far away in the dark', at(X + 2500, Y) && t.w.sees(0, d)); t.put(t.pal, X + 2300, Y); ok('none when an ally sees them', !at(X + 2500, Y));
  t.put(t.pal, X, Y); d.shownT = 1; ok('none while something else shows them', !at(X + 2500, Y)); d.shownT = 0; ok('and again after', at(X + 2500, Y)); d.revT = 0; ok('none without Revealed', !at(X + 2500, Y) && !t.w.sees(0, d));
  t.u.revT = 9; t.put(d, X + 2500, Y); t.go(.2); ok('the same for her own team', !!t.u.eyed); }
{ const w = M.World(MAPS.train), u = w.join('me', 0, 'tarot'), v = w.map.vents[0], d = w.hack.dummy(v.x, v.y, 'clobber'); w.nextWave = 1e9; w.bare[0] = false; d.post = null; d.revT = 99; const run = on => { for (let i = 0; i < 900 && (i < 10 || v.on !== on); i++) step(); for (let i = 0; i < 10; i++) step(); return !!d.eyed; }, step = () => { u.x = u.px = v.x + v.r + 40; u.y = u.py = v.y; d.x = d.px = v.x; d.y = d.py = v.y; w.tick(); };
  const smoke = run(true), clear = run(false); ok('eyes on somebody in vent smoke, gone when the vent stops', smoke && !clear, smoke, clear); }
