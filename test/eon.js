/* Eon's passive: landing an ability loads a star, and his next basic attack fires it */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, mk = (x = -500, key = 'clobber') => { const w = M.World(MAPS.city), u = w.join('me', 0, 'eon'), ev = []; w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (let i = 1; i < 11; i++) w.hack.level(u); for (let i = 0; i < 40; i++) for (const k of 'rqwe') if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  u.x = u.px = x; u.y = u.py = Y; const d = w.hack.dummy(0, Y, key); d.post = { x: 0, y: Y }; d.max = d.hp = 90000; w.send('me', { k: 'stop' });
  const go = s => { for (let i = 0; i < s * 60; i++) { w.tick(); ev.push(...w.events.map(e => e.k + (e.s ? ':' + e.s : ''))); } }; go(.1); return { w, u, d, go, ev, s: c => w.send('me', c), K: u.def.kit, armor: 100 / (100 + d.armor) }; };
/* one basic attack, and what it did */
const shoot = t => { const hp = t.d.hp; t.s({ k: 'attack', id: t.d.id }); for (let i = 0; i < 240 && t.d.hp === hp; i++) t.go(1 / 60); const n = hp - t.d.hp; t.s({ k: 'stop' }); t.go(.05); return n; };
{ const t = mk(), plain = shoot(t), star = t.K.pDmg + t.K.pUp * 10 + t.K.pAd / 100 * t.u.ad;
  ok('a plain attack does his damage', Math.abs(plain - t.u.ad * t.armor) < 1 && !t.ev.includes('show:eonbig'), plain | 0); t.go(1.2);
  t.s({ k: 'q', x: 0, y: Y }); t.go(.7); ok('Q that lands loads the star', t.u.force === 1 && t.u.forceT > 4, t.u.forceT); ok('it shows over the ability bar', t.w.tags(t.u).some(q => q.a === 'passive' && q.t > 4));
  const big = shoot(t); ok('the next attack does more, in one hit', Math.abs(big - (t.u.ad + star) * t.armor) < 1.5, big | 0, plain | 0); ok('and uses it up', t.u.force === 0 && t.ev.filter(e => e === 'show:eonbig').length === 1 && t.ev.includes('show:eonbighit'));
  t.go(1.2); ok('the one after is plain again', Math.abs(shoot(t) - plain) < 1); }
{ const t = mk(); t.s({ k: 'q', x: -500, y: Y - 900 }); t.go(1); ok('Q that misses loads nothing', !t.u.force && t.ev.includes('show:eonq')); }
{ const t = mk(); t.s({ k: 'w', x: 0, y: Y }); t.go(.8); ok('W that lands loads it too', t.u.force === 1 && !!t.d.marks); const c = t.u.cd.w; t.ev.length = 0; shoot(t); ok('the star also sets off the mark of W', !t.d.marks && t.ev.includes('show:eonpop') && c > 0); }
{ const t = mk(); t.s({ k: 'r', x: 0, y: Y }); t.go(1.5); ok('so does R', t.u.force === 1 && t.ev.includes('show:eonrhit')); t.go(t.K.pTime); ok('the star goes out after a while', !t.u.force); }
{ const t = mk(); t.u.crit = 100; t.s({ k: 'q', x: 0, y: Y }); t.go(.7); t.u.crit = 100; const n = shoot(t), want = (t.u.ad * t.w.rules.crit / 100 + t.K.pDmg + t.K.pUp * 10 + t.K.pAd / 100 * t.u.ad) * t.armor; ok('the attack can crit, the star on top never does', Math.abs(n - want) < 2, n | 0, want | 0); }
{ const t = mk(-1100); t.s({ k: 'q', x: 0, y: Y }); t.go(1); ok('he can poke with Q alone from far away', t.d.hp < 90000 && t.u.force === 1 && !t.ev.includes('loose')); }
