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
{ const l = lands(500); ok('Q lands three times: star, moon, sun', l.map(e => e.s.slice(5)).join() === 'star,moon,sun'); ok('the bounce is half the throw', at(l) === '500,750,1000', at(l)); ok('each card is 280 across and 170 deep', l.every(e => e.wide === 140 && e.r === 85)); }
ok('a short throw bounces a card further, so they never overlap', at(lands(250)) === '250,420,590', at(lands(250)));
ok('it has a longest and a shortest throw', at(lands(3000)) === '700,1050,1400' && at(lands(20)) === '200,370,540', at(lands(3000)), at(lands(20)));
ok('the share is a slider', at(lands(600, { qShare: 100 })) === '600,1200,1800', at(lands(600, { qShare: 100 })));
ok('a fixed bounce is the same for every throw', at(lands(300, { qFix: 240 })) === '300,540,780' && at(lands(700, { qFix: 240 })) === '700,940,1180');
{ const l = lands(500, {}, 1); ok('thrown down the screen the wide side is across that way', l.every((e, i) => near(e.x, X) && near(e.y - Y, 500 + 250 * i) && near(e.dy, 1, .001))); }

/* ---------- Q: what it does ---------- */
{ const t = mk({ qFix: 300 }), at = [400, 700, 1000].map(x => t.foe(X + x, Y + 130)), out = t.foe(X + 400, Y + 230), behind = t.foe(X + 550, Y), when = []; for (const d of [...at, out, behind]) d.hp = HP;
  t.s({ k: 'q', x: X + 400, y: Y }); let slow = 0, burn = 0, first = 0; t.go(1.6, s => { at.forEach((d, i) => { if (!when[i] && d.hp < HP) { when[i] = s; if (i === 2) first = HP - d.hp; } }); slow = Math.max(slow, at[1].slowBy || 0); burn = burn || (at[2].burn ? 1 : 0); });
  const lost = at.map(d => HP - d.hp);
  ok('each landing hits when it lands: 0.54, 1.04 and 1.54 s', [.536, 1.036, 1.536].every((v, i) => near(when[i], v, .06)) , when.map(v => v && v.toFixed(2)).join());
  ok('damage of the star and the moon', near(lost[0], hit(t, at[0], raw(t, 'qStar'))) && near(lost[1], hit(t, at[1], raw(t, 'qMoon'))), lost.map(Math.round).join());
  ok('the sun hurts most', near(first, hit(t, at[2], raw(t, 'qSun_'))), first | 0); ok('only the moon slows, only the sun burns', near(slow, .35, .001) && burn && !at[0].burn && !at[1].burn && !(at[0].slow > 0));
  ok('beside a card and between two cards nobody is hit', out.hp === HP && behind.hp === HP, out.hp, behind.hp);
  t.go(3.5); ok('the burn does its damage over 3 s', near(HP - first - at[2].hp, hit(t, at[2], raw(t, 'qBurn')), 8), (HP - first - at[2].hp).toFixed(0), hit(t, at[2], raw(t, 'qBurn')).toFixed(0)); }
{ const t = mk({ qFix: 300 }); t.put(t.pal, X + 400, Y); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.7); ok('the star shields an ally', near(t.pal.shield, raw(t, 'qShield'), 3), t.pal.shield | 0);
  t.put(t.pal, X + 700, Y); t.pal.hp = 300; t.go(.45); ok('the moon heals', near(t.pal.hp, 300 + raw(t, 'qHeal'), 6), t.pal.hp | 0); t.put(t.pal, X + 1000, Y); t.go(.5); ok('the sun gives an ally 15% more damage for 4 s', t.pal.buffs.sun > 3.8 && t.pal.sunBy === 15);
  const d = t.foe(X + 1100, Y, 'ike'), blow = () => { d.hp = HP; d.fore = null; t.pal.force = 0; t.w.send('pal', { k: 'attack', id: d.id }); let h = 0; t.go(1.5, () => { h = h || HP - d.hp; }); return h; }, more = blow(); t.go(4.2); const less = blow(); ok('it is really 15% more', near(more / less, 1.15, .005), more.toFixed(1), less.toFixed(1), d.x - t.pal.x, d.dead); ok('and then it is over', !(t.pal.buffs.sun > 0)); }
{ const t = mk({ qFix: 250 }); t.s({ k: 'q', x: X + 200, y: Y }); t.go(.3); t.put(t.u, X + 200, Y); t.go(.45); ok('she gets her own shield when she stands there', t.u.shield > 0, t.u.shield | 0); }
{ const first = far => { const t = mk(); let s = 0; t.s({ k: 'q', x: X + far, y: Y }); t.go(1, q => { if (!s && t.n('tarotstar')) s = q; }); return s; }, a = first(700), b = first(200); ok('the first landing comes sooner the closer it is', near(a, .75, .04) && near(b, .25 + 200 / 1400, .04), a.toFixed(2), b.toFixed(2)); }
{ const t = mk(); t.s({ k: 'q', x: X + 500, y: Y }); let most = 0; t.go(1.7, () => { most = Math.max(most, t.z('tarotcard').length); }); ok('one card is marked on the street at a time', most === 1, most); }

/* ---------- Foretold ---------- */
{ const t = mk({ qFix: 300 }), d = t.foe(X + 400, Y); d.hp = HP; t.s({ k: 'q', x: X + 400, y: Y }); t.go(.75); ok('an ability makes an enemy champion Foretold for 4 s', d.fore && d.fore.up === 1 && near(d.fore.left, 4, .2) && d.shownT > 3);
  const h = d.hp; t.s({ k: 'attack', id: d.id }); let first = 0; t.go(1, () => { if (!first && d.hp < h) first = h - d.hp; }); const want = t.u.ad + raw({ K: { xDmg: t.K.pDmg, xUp: t.K.pUp, xAd: t.K.pAd }, u: t.u }, 'x', t.u.level);
  ok('her next basic attack does bonus damage', t.n('fated') === 1 && near(first, hit(t, d, want), 3), first | 0, hit(t, d, want) | 0); ok('once', d.fore && !d.fore.up); t.go(4); ok('and then it runs out', !d.fore); }
{ const t = mk({ qFix: 300 }), d = t.foe(X + 400, Y); t.s({ k: 'q', x: X + 400, y: Y }); t.go(.75); const s = t.u.score.kills; t.put(t.pal, X + 330, Y); t.w.send('pal', { k: 'attack', id: d.id }); t.go(1); ok('an ally uses it up too', t.n('fated') === 1 && d.fore && !d.fore.up); }

/* ---------- W ---------- */
{ const t = mk(), K = t.K; t.put(t.pal, X + 400, Y); t.s({ k: 'w', x: X + 350, y: Y, id: t.pal.id }); t.go(.05); ok('the Fool goes to the ally under the mouse', t.pal.inv > .2 && !(t.u.inv > 0)); t.go(.3); ok('for 0.3 s', !(t.pal.inv > 0));
  t.u.cd.w = 0; t.s({ k: 'w', x: X + 400, y: Y }); t.go(.05); ok('with nobody under the mouse she gets it, also with an ally close to it', t.u.inv > .2 && !(t.pal.inv > 0)); t.go(1); t.u.cd.w = 0; t.put(t.pal, X + K.wLen + 200, Y); t.s({ k: 'w', x: t.pal.x, y: Y, id: t.pal.id }); t.go(.05); ok('an ally too far away: nothing happens and it stays ready', !(t.u.inv > 0) && !(t.pal.inv > 0) && !t.u.cd.w);
  const d = t.foe(X + 200, Y); t.s({ k: 'w', x: d.x, y: Y, id: d.id }); t.go(.05); ok('never an enemy', !(d.inv > 0) && t.u.inv > .2); }

/* ---------- E ---------- */
const lovers = (n, wait = .5) => { const t = mk(), d = Array.from({ length: n }, (_, i) => t.foe(X + 370 + i * 330, Y + 20)); for (const q of d) q.hp = HP; t.s({ k: 'e', x: X + 300, y: Y }); t.go(wait); const cd = t.u.cd.e, up = t.w.again(t.u, 'e'); t.s({ k: 'e', x: X + 760, y: Y }); let stun = 0, charm = 0; t.go(2.4, () => { stun = Math.max(stun, ...d.map(q => q.stun || 0)); charm = Math.max(charm, ...d.map(q => q.charm ? q.charm.left : 0)); }); return { t, d, cd, up, stun, charm }; };
{ const r = lovers(1); ok('E waits for a second card, not on cooldown yet', r.up > 3 && !(r.cd > 0), r.up); ok('one champion on the line is hurt and stunned', near(HP - r.d[0].hp, hit(r.t, r.d[0], raw(r.t, 'e'))) && near(r.stun, 1.25, .05) && !r.charm, (HP - r.d[0].hp) | 0, r.stun); ok('then it goes on cooldown', r.t.u.cd.e > 9 && !r.t.z('tarotlover').length && r.t.n('tarotsnap') === 1); }
{ const r = lovers(2); const gap = Math.abs(r.d[0].x - r.d[1].x); ok('two champions are charmed, not stunned, and walk to each other', near(r.charm, 1.25, .05) && !r.stun && gap < 200, gap | 0); }
{ const t = mk(); t.s({ k: 'e', x: X + 300, y: Y }); t.go(4.6); ok('without a second card half the cooldown is given back', t.u.cd.e > 5 && t.u.cd.e <= 6.1 && !t.z('tarotlover').length, t.u.cd.e.toFixed(1)); }
{ const t = mk(); t.s({ k: 'e', x: X + 3000, y: Y }); t.go(.3); const z = t.z('tarotlover')[0]; ok('no further than its range', near(z.x - X, 800)); }
{ const t = mk(); t.s({ k: 'e', x: X + 300, y: Y }); t.go(4.05); t.s({ k: 'e', x: X + 600, y: Y }); t.go(1.4); ok('a second card at the last moment still counts', t.n('tarotsnap') === 1); }

/* the cards of E fly, the nearer one is there sooner */
{ const fly = far => { const t = mk(); t.s({ k: 'e', x: X + far, y: Y }); t.go(.3); return t.z('tarotlover')[0].half; }; ok('a card takes longer the further it goes', near(fly(800), .5, .02) && near(fly(200), .125, .02), fly(800).toFixed(2), fly(200).toFixed(2)); }
{ const when = (a, b) => { const t = mk({ eSpeed: 800 }); let s = 0; t.s({ k: 'e', x: X + a, y: Y }); t.go(.2); t.s({ k: 'e', x: X + b, y: Y }); t.go(3, q => { if (!s && t.n('tarotsnap')) s = q; }); return s; };
  ok('it snaps half a second after both have landed', near(when(100, 800), .15 + 1 + .5, .06) && near(when(800, 100), 1.15 - .2 + .5, .06), when(100, 800).toFixed(2), when(800, 100).toFixed(2)); }

/* ---------- R ---------- */
{ const t = mk(), d = t.foe(X + 300, Y), side = t.foe(X + 300, Y + 400); d.hp = side.hp = HP; t.s({ k: 'r', x: X + 900, y: Y }); t.go(1.5);
  ok('the chariot hurts and pushes an enemy along to its end', near(HP - d.hp, hit(t, d, raw(t, 'r', 3))) && d.x > X + 700, (HP - d.hp) | 0, (d.x - X) | 0); ok('nobody beside it', side.hp === HP); ok('she stays where she is', near(t.u.x, X) );
  t.put(t.pal, X + 500, Y); t.go(.2); ok('its trail makes an ally move faster', t.pal.buffs.zip > 0); t.put(t.pal, X + 500, Y + 400); t.go(.5); ok('beside the trail it stops', !(t.pal.buffs.zip > 0));
  t.go(4); ok('and it is gone after 4 s', !t.z('tarotwake').length); }
ok('she can be picked', M.ROSTER.includes('tarot'));
