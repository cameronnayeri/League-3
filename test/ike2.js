/* Ike's second kit (vKind 2): the mark is his passive, Q draws the katana, W is the sneak and stab, E kicks off an enemy. The first kit is in ike.js */
const { M, MAPS, ok } = require('./lib.js');
const ID = 'CHAMPS.ike.kit.vKind', Y = 2130;
const mk = (x = -500, kind = 2) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'ike');
  w.rules.firstWave = 1e9; w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  if (kind === 1) w.set(ID, 1);
  for (let i = 1; i < 18; i++) w.hack.level(u);
  for (let i = 0; i < 40; i++) for (const k of ['r', 'q', 'w', 'e']) if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  u.x = u.px = x; u.y = u.py = Y;
  const d = w.hack.dummy(0, Y, 'clobber'); d.post = { x: 0, y: Y }; d.max = d.hp = 90000;
  const ev = [], go = s => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); ev.push(...w.events.map(e => e.k + (e.s ? ':' + e.s : ''))); } };
  go(.1);
  return { w, u, d, ev, go, K: u.def.kit, s: c => w.send('me', c), hit: () => d.max - d.hp, n: () => (d.ike ? d.ike.n : 0), n3: () => { d.ike = { by: u, n: 3, left: 6 }; }, saw: s => ev.filter(e => e === 'show:' + s).length };
};

{ const a = mk(-500), b = mk(-500, 1); ok('he starts with this kit, the first one is a switch away', a.K.vKind === 2 && a.w.need(a.u, 'w') === '' && b.K.vKind === 1 && b.w.need(b.u, 'w') === 'Sized up is always on'); }

/* the passive */
{ const t = mk(-180); t.u.rank.w = 0; t.s({ k: 'attack', id: t.d.id }); t.go(6);
  ok('three basic attacks mark them without a point in W', t.saw('ikemark') > 0 && t.saw('ikepop') > 0);
  const pop = lv => { const f = full => { const t = mk(-180); t.u.level = lv; if (full) t.n3(); t.s({ k: 'attack', id: t.d.id }); for (let i = 0; i < 90 && !t.hit(); i++) t.go(1 / 60); return t.hit(); }; return f(1) - f(0); };
  const a = pop(1), b = pop(18); ok('the pop hurts more with his level', a > 20 && b > a + 80, a | 0, b | 0); }

/* Q: the katana */
{ const t = mk(-180); t.s({ k: 'attack', id: t.d.id }); while (!t.hit()) t.go(1 / 60); const wait = t.u.atk, x = t.u.x; t.s({ k: 'q', x: 0, y: Y }); t.go(1 / 60);
  ok('Q gives three katana attacks and starts its cooldown', t.u.ikK === 3 && t.u.cd.q > 6, t.u.ikK, t.u.cd.q);
  ok('no dash, and his next basic attack comes at once', !t.u.dash && Math.abs(t.u.x - x) < 5 && wait > .3 && (t.u.atk <= 0 || !!t.u.wind), wait, t.u.atk);
  ok('the katana reaches further', t.w.reach(t.u) > t.u.def.range + 100);
  t.go(3); ok('three attacks use it up', t.saw('ikeslash') === 3 && !t.u.ikK, t.saw('ikeslash')); }

/* W: the sneak and stab */
{ const go = (s, n, x = -400) => { const t = mk(x); if (n) t.d.ike = { by: t.u, n, left: 9 }; t.s({ k: 'w', x: 600, y: Y }); t.go(s); t.s({ k: 'w', x: 600, y: Y }); t.go(.5); return t; };
  let t = go(1.05, 3); ok('W stabs in front of where he lands', t.saw('ikeqstab') === 1 && t.hit() > 200, t.hit() | 0);
  ok('it does not pop a full mark', t.n() === 3 && !t.saw('ikepop')); ok('its cooldown starts as he lets go', t.u.cd.w > 5 && !t.u.cd.q);
  t = go(1.05, 1); ok('and adds no hits', t.hit() > 0 && t.n() === 1, t.n());
  t = mk(); const v = t.w.speed(t.u); t.s({ k: 'w', x: 600, y: Y }); t.go(.8); ok('16% slower while charging', Math.abs(t.w.speed(t.u) / v - .84) < .01, t.w.speed(t.u) / v); ok('seen before 0.9 s', t.w.sees(1, t.u)); t.go(.2); ok('invisible after it', !t.w.sees(1, t.u));
  ok('nothing else while he charges', t.w.need(t.u, 'e') !== '' && t.w.need(t.u, 'w') === ''); }

/* E: the kick */
{ let t = mk(-450); t.n3(); t.s({ k: 'e', x: 0, y: Y }); t.go(1); ok('the pop makes him ghosted for as long as the burst of speed', t.u.ghT > 0 && Math.abs(t.u.ghT - t.u.buffs.zip) < .05, t.u.ghT, t.u.buffs.zip); ok('E kicks them, slows and pops the mark', t.saw('ikekick') === 1 && t.saw('ikepop') === 1 && t.hit() > 100 && t.d.slow > 0, t.hit() | 0);
  ok('and he springs back to the side he came from', Math.abs(t.u.x + t.K.eBack) < 30 && Math.abs(t.u.y - Y) < 30 && !t.u.z, t.u.x | 0);
  t = mk(-150); t.d.ike = { by: t.u, n: 1, left: 9 }; t.s({ k: 'e', x: 0, y: Y }); t.go(.8); ok('from close up it is a way out, and adds no hits', t.u.x < -400 && t.n() === 1, t.u.x | 0, t.n());
  t = mk(-900); t.s({ k: 'e', x: 0, y: Y }); t.go(.2); ok('out of range it does nothing', t.ev.includes('no:Out of range') && !(t.u.cd.e > 0));
  t = mk(-500); t.d.x = t.d.px = t.d.post.x = 2500; t.go(.05); t.s({ k: 'e', x: 0, y: Y }); t.go(.1); ok('nor without an enemy', t.ev.includes('no:Point at an enemy') && !(t.u.cd.e > 0));
  t = mk(-450); t.s({ k: 'e', x: 0, y: Y }); t.go(.05); t.u.stun = 1; t.go(.6); ok('a stun on the way takes the kick away', !t.saw('ikekick') && t.hit() === 0); }

/* E off a body */
{ const body = (t, x, team = 1, key = 'clobber') => { const b = t.w.addBot(team, key, { mode: 'dead', x, y: Y }); return b; };
  let t = mk(-500); t.d.x = t.d.px = t.d.post.x = 2500; let b = body(t, 0); t.go(.1); ok('a body placed by hand lies there and stays', b.dead && t.w.units.includes(b) && b.x === 0); t.s({ k: 'e', x: 20, y: Y }); t.go(1);
  ok('E pushes off a dead enemy, without hurting anybody', t.saw('ikekick') === 1 && !t.ev.includes('num') && Math.abs(t.u.x + t.K.eBack) < 30 && b.dead, t.u.x | 0); t.go(20); ok('it still lies there', b.dead && b.x === 0);
  t = mk(-500); t.d.x = t.d.px = t.d.post.x = 2500; body(t, 0, 0); t.go(.05); t.s({ k: 'e', x: 0, y: Y }); t.go(1); ok('and off a dead ally', t.saw('ikekick') === 1);
  t = mk(-450); t.d.hp = 1; t.n3(); t.s({ k: 'e', x: 0, y: Y }); t.go(1); ok('a kick that kills still springs him back', t.d.dead && Math.abs(t.u.x + t.K.eBack) < 30, t.u.x | 0);
  t.d.respawn = .1; t.u.cd.e = 0; t.u.x = t.u.px = -450; t.s({ k: 'e', x: 0, y: Y }); t.go(.6); ok('a body that gets up on the way ends the dash', t.saw('ikekick') === 1, t.saw('ikekick'));
  t = mk(-450); t.s({ k: 'e', x: 0, y: Y }); t.go(.05); t.d.hp = 0; t.d.dead = true; t.d.respawn = 9; t.go(.9); ok('somebody who dies while he is on his way is pushed off all the same', t.saw('ikekick') === 1 && t.hit() === 90000);
  t = mk(-450); t.d.x = t.d.px = t.d.post.x = 2500; const m = t.w.join('q', 1, 'clobber'); m.prop = 1; m.x = m.px = 0; m.y = m.py = Y; m.dead = true; m.respawn = 9; t.go(.05); t.s({ k: 'e', x: 0, y: Y }); t.go(.3); ok('a broken training dummy is no body', !t.saw('ikekick')); }

/* bodies in general */
{ const t = mk(-500), d = t.d; d.post = null; d.dummy = false; d.level = 6; d.max = 100; d.hp = 1; d.leap = { x: 0, y: Y, t: .1, d: 1, h: 200, where: () => ({ x: 900, y: Y }), end() {} }; d.z = 120; t.u.x = t.u.px = -180; t.s({ k: 'attack', id: d.id }); for (let i = 0; i < 120 && !d.dead; i++) t.go(1 / 60);
  const x = d.x, y = d.y, s = d.respawn; ok('somebody killed in the air lies on the ground', d.dead && !d.z && !d.leap && s > 3, s); t.go(s - .2); ok('where they fell, until they respawn', d.dead && d.x === x && d.y === y); t.go(.4); ok('then they are back at the fountain', !d.dead && Math.abs(d.x) > 1500 || Math.abs(d.y - Y) > 1500, d.x | 0, d.y | 0); }

/* R still pops it */
{ const t = mk(-300); t.n3(); t.s({ k: 'r', x: 0, y: Y }); t.go(.6); ok('R pops the mark', t.saw('ikepop') === 1); }

/* the blink of R */
{ let t = mk(-400); t.s({ k: 'r', x: 0, y: Y }); t.go(1 / 60); ok('R puts him behind them at once, facing them', t.u.x > 100 && Math.abs(t.u.y - Y) < 5 && t.u.fx < -.9 && !t.u.dash && !t.hit(), t.u.x | 0, t.u.fx);
  t.go(.3); ok('and the hit follows once', t.saw('ikerhit') === 1 && t.hit() > 100);
  t = mk(-400); t.s({ k: 'r', x: 0, y: Y }); t.go(1 / 60); t.u.stun = 1; t.go(.5); ok('a stun right after the blink takes the hit away', !t.saw('ikerhit') && t.hit() === 0);
  t = mk(-400); t.s({ k: 'r', x: -130, y: Y }); t.go(.3); ok('the cursor clearly on the near side keeps him there', t.u.x < -100 && t.saw('ikerhit') === 1, t.u.x | 0); }

/* R and E land on somebody who walks, whichever way, with both kits */
{ const walks = (key, dx, dy, off, kind) => { const t = mk(-350, kind); t.d.post = null; t.d.dummy = false; t.go(.05); t.w.send(t.d.pid, { k: 'move', x: dx * 1500, y: Y + dy * 900 }); t.go(.1); t.s({ k: key, x: t.d.x + off, y: t.d.y }); t.go(.5); return t.d.moving !== undefined && (Math.abs(t.d.x) > 20 || Math.abs(t.d.y - Y) > 20) && t.saw(key === 'r' ? 'ikerhit' : 'ikekick') === 1; };
  const ways = [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [1, 0, 100], [-1, 0, 100], [0, -1, 100], [1, 0, -100]];
  ok('R lands on somebody who walks', ways.every(a => walks('r', ...a, 2)), ways.map(a => walks('r', ...a, 2)).join()); ok('with his first kit too', ways.every(a => walks('r', ...a, 1)));
  ok('and so does E', ways.every(a => walks('e', ...a, 2)), ways.map(a => walks('e', ...a, 2)).join()); }

/* the cards follow the keys */
{ const Tips = require('../public/tips.js'), t = mk(); Tips.num = M; const c = k => Tips.get(t.u, k, () => 1);
  ok('every key has its own card and picture', ['passive', 'q', 'w', 'e'].map(k => c(k).id).join(' ') === 'ike.w ike.e ike.q ike.e2' && c('q').name === 'Katana' && c('w').name === 'Switchblade', ['passive', 'q', 'w', 'e'].map(k => c(k).id + ' ' + c(k).name).join(', '));
  ok('no row of the first kit is left', !c('q').rows.some(r => /charge|dash/i.test(r.n)) && !c('w').rows.some(r => /mark/i.test(r.n)) && !c('e').rows.some(r => /katana/i.test(r.n)), c('e').rows.map(r => r.n).join(', ')); }

/* a bot uses all of it */
{ const w = M.World(MAPS.city); w.rules.firstWave = 1e9; w.nextWave = 1e9; w.opt.towers = false; w.set(ID, 2); for (const c of w.camps) c.next = 1e9; const n = {};
  for (let r = 0; r < 6; r++) { for (const c of w.champs.slice()) w.leave(c); const b = w.addBot(0, 'ike', { x: -300, y: Y, level: 12 }), e = w.join('p' + r, 1, 'eon'); e.max = e.hp = 90000; b.max = b.hp = 90000; for (let i = 0; i < 60 * 20; i++) { e.x = e.px = 0; e.y = e.py = Y; w.tick(); for (const v of w.events) if (v.k === 'show') n[v.s] = (n[v.s] || 0) + 1; } }
  ok('a bot uses Q, W and E, and its kicks pop marks', n.ikekatana > 3 && n.ikeqstab > 3 && n.ikekick > 2 && n.ikepop > 3, JSON.stringify(n)); }
