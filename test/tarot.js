/* The tarot champion: where the three cards of Q land and what each does, the Fool, the Lovers, the Chariot and Foretold */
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
const raw = (t, n, r = 5) => t.K[n + 'Dmg'] + t.K[n + 'Up'] * (r - 1) + t.K[n + 'Ad'] / 100 * t.u.ad;
const hit = (t, d, v) => v * 100 / (100 + d.armor);

/* ---------- Q: where it lands ---------- */
const lands = (far, set, down = 0) => { const t = mk(set); t.s({ k: 'q', x: X + (down ? 0 : far), y: Y + (down ? far : 0) }); t.go(2.2); return t.shows.filter(e => /^tarot(star|moon|sun)$/.test(e.s)); };
const at = l => l.map(e => Math.round(e.x - X)).join();
{ const l = lands(600); ok('Q lands three times: star, moon, sun', l.map(e => e.s.slice(5)).join() === 'star,moon,sun'); ok('the bounces are 40 and 30% of the throw', at(l) === '600,840,1020', at(l)); ok('each card is 280 across and 170 deep', l.every(e => e.wide === 140 && e.r === 85)); }
ok('after a short throw the cards lie edge to edge', at(lands(250)) === '250,420,590', at(lands(250)));
ok('each bounce has its own share', at(lands(600, { qShare1: 100, qShare2: 50 })) === '600,1200,1500', at(lands(600, { qShare1: 100, qShare2: 50 })));
ok('a bounce never goes less than its shortest length, each has its own slider', at(lands(100)) === '100,270,440' && at(lands(100, { qLeast1: 300, qLeast2: 50 })) === '100,400,450' && at(lands(100, { qLeast1: 0, qLeast2: 0 })) === '100,140,170', at(lands(100)));
ok('a fixed length counts before the shortest', at(lands(100, { qFix1: 60, qLeast1: 300 })) === '100,160,330', at(lands(100, { qFix1: 60, qLeast1: 300 })));
ok('and its own fixed length, also just one of them', at(lands(600, { qFix1: 100, qFix2: 400 })) === '600,700,1100' && at(lands(600, { qFix2: 90 })) === '600,840,930', at(lands(600, { qFix2: 90 })));
{ const t = mk({ qLeast1: 0, qLeast2: 0 }), d = t.foe(X + 265, Y); d.hp = HP; t.s({ k: 'q', x: X + 200, y: Y }); t.go(1.8); ok('standing where all three overlap: hit by each, up to the sun', near(HP - d.hp, hit(t, d, raw(t, 'qSun'))), (HP - d.hp) | 0); }
ok('it has a longest throw, and a shortest with its slider', at(lands(3000)) === '750,1050,1275' && at(lands(20)) === '20,190,360' && at(lands(20, { qMin: 200 })) === '200,370,540', at(lands(3000)), at(lands(20)));
ok('the share is a slider', at(lands(600, { qShare1: 100, qShare2: 100 })) === '600,1200,1800', at(lands(600, { qShare1: 100, qShare2: 100 })));
ok('a fixed bounce is the same for every throw', at(lands(300, { qFix1: 240, qFix2: 240 })) === '300,540,780' && at(lands(700, { qFix1: 240, qFix2: 240 })) === '700,940,1180');
{ const l = lands(600, {}, 1); ok('thrown down the screen the wide side is across that way', l.every((e, i) => near(e.x, X) && near(e.y - Y, [600, 840, 1020][i]) && near(e.dy, 1, .001))); }

/* ---------- Q: what it does ---------- */
{ const t = mk({ qFix1: 400, qFix2: 400 }), at = [400, 800, 1200].map(x => t.foe(X + x, Y + 130)), out = t.foe(X + 400, Y + 230), behind = t.foe(X + 600, Y), when = []; for (const d of [...at, out, behind]) d.hp = HP;
  t.s({ k: 'q', x: X + 400, y: Y }); t.go(1.6, s => at.forEach((d, i) => { if (!when[i] && d.hp < HP) when[i] = s; }));
  const lost = at.map(d => HP - d.hp);
  ok('each landing hits when it lands: 0.54, 1.04 and 1.54 s', [.536, 1.036, 1.536].every((v, i) => near(when[i], v, .06)), when.map(v => v && v.toFixed(2)).join());
  ok('each does its own damage, the later the more', ['qStar', 'qMoon', 'qSun'].every((n, i) => near(lost[i], hit(t, at[i], raw(t, n)))) && lost[0] < lost[1] && lost[1] < lost[2], lost.map(Math.round).join());
  ok('no slow, no burn', at.every(d => !(d.slow > 0) && !d.burn)); ok('beside a card and between two cards nobody is hit', out.hp === HP && behind.hp === HP, out.hp, behind.hp); }
/* a card is 280 across and 170 deep, so its edges are 140 and 85 from its middle. It hits a body that touches it */
{ const at = (x, y, ally) => { const t = mk({ qFix1: 900, qFix2: 900 }), d = ally ? t.pal : t.foe(X, Y + 700), r = d.r; if (!ally) d.hp = HP; t.put(d, X + 400 + x(r), Y + y(r)); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.7); return ally ? d.shield > 0 : d.hp < HP; }, no = () => 0;
  ok('a card hits whoever it touches: at its side, its end and behind it', at(no, r => 140 + r - 4) && at(r => 85 + r - 4, no) && at(r => -85 - r + 4, no)); ok('and nobody just past it', !at(no, r => 140 + r + 4) && !at(r => 85 + r + 4, no) && !at(r => 85 + r * .8, r => 140 + r * .8)); ok('the same for allies', at(no, r => 140 + r - 4, 1) && !at(no, r => 140 + r + 4, 1)); }
/* hit by which landings, and what it adds up to */
const twice = (on, who = 'foe') => { const t = mk({ qFix1: 300, qFix2: 300 }), d = who === 'foe' ? t.foe(X + 400, Y + 600) : t.pal; if (who === 'foe') d.hp = HP; const got = []; t.s({ k: 'q', x: X + 400, y: Y }); let was = who === 'foe' ? HP : 0, i = -1;
  t.go(1.65, s => { const k = s < .7 ? 0 : s < 1.2 ? 1 : 2; if (k !== i) { i = k; t.put(d, X + 400 + 300 * k, on.includes(k) ? Y : Y + 600); } const now = who === 'foe' ? d.hp : d.shield; if (Math.abs(now - was) > 1) { got.push(Math.abs(now - was)); was = now; } }); return { t, d, got, all: got.reduce((a, b) => a + b, 0) }; };
{ const r = twice([0, 1]), h = n => hit(r.t, r.d, raw(r.t, n)); ok('hit by the star and then the moon: only the rest up to the moon', r.got.length === 2 && near(r.got[0], h('qStar')) && near(r.all, h('qMoon')), r.got.map(Math.round).join(' + '), h('qMoon') | 0); }
{ const r = twice([0, 1, 2]), s = twice([0, 2]), one = twice([2]), h = hit(r.t, r.d, raw(r.t, 'qSun')); ok('all three, two of them or only the sun: never more than the sun', near(r.all, h) && near(s.all, h) && near(one.all, h) && r.got.length === 3 && s.got.length === 2, r.got.map(Math.round).join(' + '), s.got.map(Math.round).join(' + '), one.all | 0); }
{ const r = twice([0], 'pal'), s = twice([0, 1, 2], 'pal'); ok('shields fill up the same way', near(r.all, raw(r.t, 'qStarS'), 3) && s.got.length === 3 && near(s.all, raw(s.t, 'qSunS'), 3), r.all | 0, s.got.map(Math.round).join(' + ')); }
{ const t = mk({ qFix1: 300, qFix2: 300 }); t.put(t.pal, X + 400, Y); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.7); t.pal.shields[0].n = 30; t.put(t.pal, X + 700, Y); t.go(.45); ok('the rest goes on top of what is left of a broken into shield', near(t.pal.shield, 30 + raw(t, 'qMoonS') - raw(t, 'qStarS'), 3), t.pal.shield | 0); }
{ const t = mk({ qFix1: 300, qFix2: 300 }), d = t.foe(X + 400, Y); d.hp = HP; for (let i = 0; i < 2; i++) { t.u.cd.q = 0; t.s({ k: 'q', x: X + 400, y: Y }); t.go(1.8); } ok('the next throw starts over', near(HP - d.hp, 2 * hit(t, d, raw(t, 'qStar'))), (HP - d.hp) | 0); }
{ const t = mk({ qFix1: 250, qFix2: 250 }); t.s({ k: 'q', x: X + 200, y: Y }); t.go(.3); t.put(t.u, X + 200, Y); t.go(.45); ok('she gets her own shield when she stands there', t.u.shield > 0, t.u.shield | 0); }
{ const first = far => { const t = mk(); let s = 0; t.s({ k: 'q', x: X + far, y: Y }); t.go(1, q => { if (!s && t.n('tarotstar')) s = q; }); return s; }, a = first(700), b = first(200); ok('the first landing comes sooner the closer it is', near(a, .75, .04) && near(b, .25 + 200 / 1400, .04), a.toFixed(2), b.toFixed(2)); }
{ const t = mk(); t.s({ k: 'q', x: X + 500, y: Y }); let most = 0; t.go(1.7, () => { most = Math.max(most, t.z('tarotcard').length); }); ok('one card is marked on the street at a time', most === 1, most); }

/* ---------- Foretold ---------- */
{ const t = mk({ qFix1: 300, qFix2: 300 }), d = t.foe(X + 400, Y); d.hp = HP; t.s({ k: 'q', x: X + 400, y: Y }); t.go(.75); ok('an ability makes an enemy champion Foretold and Revealed for 4 s', d.fore && near(d.fore.left, 4, .2) && near(d.revT, 4, .2) && !(d.shownT > 0));
  const h = d.hp; t.s({ k: 'attack', id: d.id }); let first = 0; t.go(1, () => { if (!first && d.hp < h) first = h - d.hp; }); const want = t.u.ad + raw({ K: { xDmg: t.K.pDmg, xUp: t.K.pUp, xAd: t.K.pAd }, u: t.u }, 'x', t.u.level);
  ok('her next basic attack does bonus damage', t.n('fated') === 1 && near(first, hit(t, d, want), 3), first | 0, hit(t, d, want) | 0); ok('once, then the mark is gone but they stay Revealed', !d.fore && d.revT > 2); t.go(4); ok('and then that runs out too', !(d.revT > 0)); }
{ const t = mk({ pTime: 1, pSee: 3 }), d = t.foe(X + 400, Y); t.s({ k: 'q', x: X + 400, y: Y }); t.go(2.6); ok('each has its own time', !d.fore && d.revT > 0, d.revT); t.w.bare[0] = false; t.put(d, 1500, -1500); t.w.tick(); const lit = t.w.lit(0, d.x, d.y), saw = t.w.sees(0, d); ok('her team sees them far away in the dark', !lit && saw); d.revT = 0; ok('and not without it', !t.w.sees(0, d)); }
{ const t = mk(), k = t.foe(X + 400, Y, 'ike'); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.75); k.ikQ = 0; const before = t.w.sees(0, k); k.ikQ = 9; const gone = t.w.sees(0, k); k.ikQ = 0; ok('Revealed does not show Ike while he is invisible, and does again after', k.revT > 0 && before && !gone && t.w.sees(0, k)); }
{ const t = mk({ qFix1: 300, qFix2: 300 }), d = t.foe(X + 400, Y); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.75); const s = t.u.score.kills; t.put(t.pal, X + 330, Y); t.w.send('pal', { k: 'attack', id: d.id }); t.go(1); ok('an ally uses it up too', t.n('fated') === 1 && !d.fore); }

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
  const t = mk(), d = t.foe(X + 400, Y); t.put(t.pal, X - 300, Y); const v = t.w.join('sis', 0, 'tarot'); t.put(v, X - 200, Y + 100); for (let i = 1; i < 18; i++) t.w.hack.level(v); t.w.send('sis', { k: 'rank', a: 'r' }); t.go(.1); t.w.send('sis', { k: 'r', x: X, y: Y }); t.go(.5); t.s({ k: 'w', x: v.x, y: v.y, id: v.id }); t.go(.4); const on = !!v.cast && v.halt > 0; t.go(1.3); ok('a long wind up goes on', on && t.n('tarotjudge') === 1);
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

/* ---------- R ---------- */
const BARE = { rHitDmg: 0, rHitUp: 0, rHitAd: 0, rMendDmg: 0, rMendUp: 0, rMendAd: 0 }; // only what it looks back at
{ const t = mk(BARE), hurt = t.w.hack.hurt, d = t.foe(X + 400, Y), far = t.foe(X + 6000, Y), idle = t.foe(X + 400, Y + 500); t.put(t.pal, X - 3000, Y); t.pal.max = t.pal.hp = 9000; d.armor = 100;
  hurt(d, 4000); hurt(t.pal, 4000); t.go(5.2); d.hp = HP; const h0 = d.hp; t.s({ k: 'attack', id: d.id }); t.go(.45); t.s({ k: 'stop' }); t.go(.2); const plain = h0 - d.hp; hurt(d, 700); hurt(far, 500); t.w.hack.shield(t.pal, 200, 9); hurt(t.pal, 1000); hurt(t.u, 300);
  const was = [d, far, idle, t.pal, t.u].map(q => q.hp); d.fore = null; t.s({ k: 'r', x: X, y: Y }); t.go(1.9); ok('nothing before the wind up is over', d.hp === was[0] && !t.n('tarotjudge')); const at = [d, far, idle, t.pal, t.u].map(q => q.hp); t.go(.15); const got = [d, far, idle, t.pal, t.u].map((q, i) => q.hp - at[i]);
  ok('enemies take 15% of the last 5 s again at once, after armor', plain > 40 && near(plain, t.u.ad * 100 / (100 + d.armor), 1) && near(-got[0], (700 + plain) * .15, 1), got[0].toFixed(1)); ok('on the whole map, but not who took nothing', near(-got[1], 75, 1) && Math.abs(got[2]) < 1, got[1].toFixed(1));
  ok('allies and she heal for 30%, with what a shield took', near(got[3], 300 + 3, 5) && near(got[4], 90 + 3, 5), got[3].toFixed(1), got[4].toFixed(1)); ok('it makes enemies Foretold and Revealed', d.fore && idle.fore && !t.pal.fore && d.revT > 0 && idle.revT > 0 && !(t.pal.revT > 0)); ok('a pop for everybody', t.n('tarotpop') === 5, t.n('tarotpop'));
  const a = d.hp; t.u.cd.r = 0; t.s({ k: 'r', x: X, y: Y }); t.go(2.05); ok('its own damage does not count the next time', near(a - d.hp, (700 + plain) * .15, 1), (a - d.hp).toFixed(1)); }
{ const t = mk(), d = t.foe(X + 6000, Y), safe = t.foe(X + 6300, Y); safe.inv = 1; t.s({ k: 'r', x: X, y: Y }); t.go(.1); ok('R makes enemies Foretold and Revealed as soon as she starts, but not who is untouchable or on her team', !!t.u.cast && d.fore && d.revT > 3.8 && !safe.fore && !(safe.revT > 0) && !t.pal.fore && !(t.pal.revT > 0));
  d.fore = null; t.go(1.7); ok('the mark can be used up while she winds up', !d.fore && d.revT < 2.4); t.go(.3); ok('and it all starts over when it goes off', d.fore && near(d.fore.left, 4, .2) && near(d.revT, 4, .2) && safe.fore); }
{ const t = mk({ rTell: 0, rSee: 0 }), d = t.foe(X + 6000, Y); t.s({ k: 'r', x: X, y: Y }); t.go(.1); ok('its two sliders turn that off at the start too', !!t.u.cast && !d.fore && !(d.revT > 0)); }
{ const t = mk({ ...BARE, rBack: 1, rPop: 50, rPopUp: 10, rTell: 0, rWait: .4 }), d = t.foe(X + 500, Y); t.w.hack.hurt(d, 900); t.go(1); t.w.hack.hurt(d, 100); const h = d.hp; t.s({ k: 'r', x: X, y: Y }); t.go(.6); ok('all of it is sliders, also more per rank', near(h - d.hp, 70, 1) && !d.fore, (h - d.hp).toFixed(1)); }
{ const t = mk(BARE), low = t.foe(X + 100, Y), safe = t.foe(X + 300, Y), gone = t.foe(X + 500, Y); for (const q of [low, safe, gone]) t.w.hack.hurt(q, 1000); low.hp = 20; safe.inv = 9; for (const q of [low, safe]) q.regen = 0; const h = safe.hp; gone.hp = 1; t.w.hack.hurt(gone, 5); ok('whoever dies starts over', gone.dead && !gone.took); t.s({ k: 'r', x: X, y: Y }); t.go(2.2); ok('not on somebody untouchable', safe.hp === h && !safe.fore); ok('it can finish somebody off, and she gets the kill', low.dead && t.u.score.kills === 1); }
{ const t = mk(BARE), d = t.foe(X + 100, Y); t.w.hack.hurt(d, 1000); t.go(.1); const h = d.hp; t.s({ k: 'r', x: X, y: Y }); t.go(1); t.w.hack.hurt(d, 1000); t.go(1.2); ok('damage during the wind up counts too', near(h - 1000 - d.hp, 300, 1), (h - 1000 - d.hp).toFixed(1)); }
{ const press = f => { const t = mk(), d = t.foe(X + 100, Y); t.w.hack.hurt(d, 1000); t.s({ k: 'r', x: X, y: Y }); t.go(1); f(t); t.go(1.5); return t; };
  const stunned = press(t => { t.u.stun = .5; }), walk = press(t => t.s({ k: 'move', x: X - 400, y: Y })), root = press(t => { t.u.root = .5; });
ok('a stun stops the wind up, a move order and a root do not', !stunned.n('tarotjudge') && walk.n('tarotjudge') === 1 && root.n('tarotjudge') === 1); }
{ const t = mk(), d = t.foe(X + 6000, Y); t.s({ k: 'r', x: X, y: Y }); t.go(.5); const on = [t.u, t.pal, d].map(q => q.judged && q.judged.good); t.go(2); const after = [t.u, t.pal, d].some(q => q.judged);
  ok('while she calls it a card is over everybody, the wrong way up for enemies, and gone after', on[0] === true && on[1] === true && on[2] === false && !after, on.join(' '));
  t.u.cd.r = 0; t.s({ k: 'r', x: X, y: Y }); t.go(.5); const again = !!d.judged; t.u.stun = .3; t.go(.2); ok('a stun takes the cards away', again && ![t.u, t.pal, d].some(q => q.judged)); }
{ const t = mk({ rWait: .1 }), d = t.foe(X + 6000, Y), full = t.w.join('pal2', 0, 'ike'); t.put(t.pal, X - 3000, Y); t.pal.max = 9000; t.pal.hp = 5000; t.go(.05); const h = d.hp, p = t.pal.hp; t.s({ k: 'r', x: X, y: Y }); t.go(.2);
  ok('it hurts everybody without any damage before it, less with armor', near(h - d.hp, hit(t, d, raw(t, 'rHit', 3)), 1), (h - d.hp).toFixed(1)); ok('and heals allies, never above their full health', near(t.pal.hp - p, raw(t, 'rMend', 3), 3) && full.hp <= full.max, (t.pal.hp - p).toFixed(1));
  t.go(1); const a = d.hp; t.w.hack.hurt(d, 1000); t.u.cd.r = 0; t.s({ k: 'r', x: X, y: Y }); t.go(.2); ok('both together: the base and 15% of what they took, without the last one', near(a - 1000 - d.hp, hit(t, d, raw(t, 'rHit', 3)) + 150, 1), (a - 1000 - d.hp).toFixed(1)); }
ok('she can be picked', M.ROSTER.includes('tarot'));
/* the eyes of Revealed: only while the other team would not see them without it */
{ const t = mk(), d = t.foe(X + 400, Y); t.w.bare[0] = t.w.bare[1] = false; const at = (x, y) => { for (let i = 0; i < 10; i++) { t.put(d, x, y); t.w.tick(); } return !!d.eyed; };
  d.revT = 9; ok('no eyes on somebody in plain sight', !at(X + 400, Y)); ok('eyes on somebody far away in the dark', at(X + 2500, Y) && t.w.sees(0, d)); t.put(t.pal, X + 2300, Y); ok('none when an ally sees them', !at(X + 2500, Y));
  t.put(t.pal, X, Y); d.shownT = 1; ok('none while something else shows them', !at(X + 2500, Y)); d.shownT = 0; ok('and again after', at(X + 2500, Y)); d.revT = 0; ok('none without Revealed', !at(X + 2500, Y) && !t.w.sees(0, d));
  t.u.revT = 9; t.put(d, X + 2500, Y); t.go(.2); ok('the same for her own team', !!t.u.eyed); }
{ const w = M.World(MAPS.train), u = w.join('me', 0, 'tarot'), v = w.map.vents[0], d = w.hack.dummy(v.x, v.y, 'clobber'); w.nextWave = 1e9; w.bare[0] = false; d.post = null; d.revT = 99; const run = on => { for (let i = 0; i < 900 && (i < 10 || v.on !== on); i++) step(); for (let i = 0; i < 10; i++) step(); return !!d.eyed; }, step = () => { u.x = u.px = v.x + v.r + 40; u.y = u.py = v.y; d.x = d.px = v.x; d.y = d.py = v.y; w.tick(); };
  const smoke = run(true), clear = run(false); ok('eyes on somebody in vent smoke, gone when the vent stops', smoke && !clear, smoke, clear); }
