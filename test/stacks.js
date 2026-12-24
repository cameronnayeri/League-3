/* What happens when a second effect lands on somebody. Slows are in slows.js, shields in shields.js */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, near = (a, b, d = .04) => Math.abs(a - b) <= d;
const mk = (key = 'eon') => {
  let A; // what kits get
  const L = globalThis.Cast.LIST.eon, was = L.make;
  L.make = a => ((A = a), was(a));
  const w = M.World(MAPS.city), u = w.join('me', 0, key);
  L.make = was;
  w.nextWave = 1e9; w.rules.regen = 0; w.tick();
  u.x = u.px = -500; u.y = u.py = Y; u.max = u.hp = 5000; w.tick(); w.tick(); // away from home, which makes them faster
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) w.tick(); };
  return { w, u, A, go, by: { kind: 'champ', x: 2500, y: Y, r: 0, eff: {}, dead: false } };
};

/* attack slows */
{ const t = mk(), full = t.w.rate(t.u), is = f => near(t.w.rate(t.u) / full, f, .01);
  t.A.dull(t.u, .2, 3); t.A.dull(t.u, .5, .5); ok('attack slows: only the strong one counts', is(.5));
  t.go(.6); ok('then the weaker one takes over', is(.8) && near(t.u.dull, 2.4), t.u.dull); t.go(2.5); ok('and ends on its own time', is(1) && !t.u.dulls); }

/* burns */
{ const t = mk(), src = t.w.join('foe', 1, 'eon'); src.x = src.px = 3000; const lost = () => 5000 - t.u.hp;
  t.A.ablaze(t.u, 'one', { by: src, left: 3, dps: 10 }); t.A.ablaze(t.u, 'two', { by: src, left: 1.1, dps: 100, hot: 1 });
  ok('two different burns, the hot one shows', t.u.burns.length === 2 && t.u.burn.hot === 1); t.go(1.05); ok('both hurt', near(lost(), 220, 3), lost());
  t.go(.2); ok('each ends on its own time', t.u.burns.length === 1 && !t.u.burn.hot); t.go(2); ok('then the last one is out', !t.u.burn && !t.u.burns && near(lost(), 260, 13), lost()); }
{ const t = mk(), src = t.w.join('foe', 1, 'eon'); src.x = src.px = 3000; t.A.ablaze(t.u, 'one', { by: src, left: 3, dps: 100 }); t.A.ablaze(t.u, 'one', { by: src, left: 1, dps: 10 });
  ok('the same burn again: the newest wins', t.u.burns.length === 1 && t.u.burn.dps === 10 && near(t.u.burn.left, 1)); }
{ const t = mk(), src = t.w.join('foe', 1, 'eon'); t.A.ablaze(t.u, 'one', { by: src, left: 3, dps: 1 }); t.w.leave(src); ok('a burn leaves with whoever made it', !t.u.burn); }

/* bursts of speed */
{ const t = mk(); t.u.ms = 200; const v = t.w.speed(t.u); t.A.zip(t.u, 20, 1, 'a'); t.A.zip(t.u, 30, 2, 'b'); ok('bursts of speed add up', near(t.w.speed(t.u) / v, 1.5, .01), t.w.speed(t.u) / v);
  t.go(1.1); ok('each ends on its own time', near(t.w.speed(t.u) / v, 1.3, .01), t.w.speed(t.u) / v); t.A.zip(t.u, 10, 3, 'b'); ok('the same one again: the newest wins', near(t.w.speed(t.u) / v, 1.1, .01));
  t.go(3.1); ok('then it is over', near(t.w.speed(t.u), v, .01) && !t.u.zips && !(t.u.buffs.zip > 0)); }
{ const t = mk(), H = t.w.hook(t.u); t.u.ms = 400; t.A.zip(t.u, 100, 2, 'a'); const held = t.w.speed(t.u); H.uncapped = () => true; const free = t.w.speed(t.u); delete H.uncapped; ok('very fast is held back, unless an ability says otherwise', held < 650 && near(free, 800, 1), held, free); }

/* thrown into the air */
{ const t = mk(); t.A.lift(t.u, 1); t.go(.2); t.A.lift(t.u, .4); ok('knock ups: the longest wins', near(t.u.up, .8) && near(t.u.stun, .8), t.u.up, t.u.stun); t.A.lift(t.u, 1.5); ok('also when it is the new one', near(t.u.up, 1.5)); }
{ const t = mk(); t.A.stun(t.u, 2); t.A.lift(t.u, .4); t.go(.5); ok('a stun from something else stays', !(t.u.up > 0) && near(t.u.stun, 1.5), t.u.stun); }
for (const ten of [0, 60]) { const t = mk(), x = t.u.x; t.u.ten = ten; t.A.lift(t.u, .8); t.go(.5); t.w.send('me', { k: 'move', x: x + 500, y: Y }); t.go(.25); const early = t.u.x - x; t.go(.4);
  ok('a click in the air counts after landing, tenacity ' + ten, early === 0 && t.u.x > x + 50, early, t.u.x - x); }
{ const t = mk(), x = t.u.x; t.u.ten = 60; t.w.send('me', { k: 'move', x: x + 900, y: Y }); t.go(.2); t.A.lift(t.u, .8); const at = t.u.x; t.go(.7); ok('nobody walks in the air, also with tenacity', t.u.x === at, t.u.x - at); }
{ const t = mk(), x = t.u.x; t.u.dash = { dx: 1, dy: 0, left: 600, v: 1000, step() {} }; t.go(.1); t.A.lift(t.u, .4); const at = t.u.x; t.go(1); ok('a knock up ends a dash', at > x && t.u.x === at && !t.u.dash, t.u.x - at); }

/* a stun in the middle of a dash or a leap */
const dash = t => { t.u.dash = { dx: 1, dy: 0, left: 500, v: 1000, step() {} }; };
{ const t = mk(), x = t.u.x; dash(t); t.go(.1); t.A.stun(t.u, 1); t.w.send('me', { k: 'move', x: x - 500, y: Y }); t.go(.2); ok('a stun does not stop a dash', near(t.u.x - x, 300, 20), t.u.x - x);
  t.go(.3); ok('it is finished, and the stun has run from the start', near(t.u.x - x, 500, 1) && !t.u.dash && near(t.u.stun, .5), t.u.x - x, t.u.stun);
  t.go(.45); ok('stunned until its time is over', near(t.u.x - x, 500, 1), t.u.x - x); t.go(.4); ok('then what was clicked', t.u.x - x < 470, t.u.x - x); }
{ const t = mk(), x = t.u.x; dash(t); t.go(.1); t.A.stun(t.u, .1); t.go(.6); ok('a stun shorter than the dash changes nothing about it', near(t.u.x - x, 500, 1) && !(t.u.stun > 0), t.u.x - x); }
{ const t = mk(), x = t.u.x; let end = 0; t.A.jump(t.u, () => ({ x: x + 300, y: Y }), .5, 200, () => end++); t.go(.2); t.A.stun(t.u, 1); t.go(.35); ok('a leap is finished too', end === 1 && !t.u.leap && !t.u.z && near(t.u.x - x, 300, 5) && near(t.u.stun, .65), t.u.x - x, t.u.stun); }
{ const E = stun => { const t = mk('clobber'); for (let i = 0; i < 5; i++) t.w.hack.level(t.u); t.w.send('me', { k: 'rank', a: 'e' }); t.w.tick(); const x = t.u.x; t.w.send('me', { k: 'e', x: x + 900, y: Y }); t.go(.05); if (stun) t.A.stun(t.u, 1); t.go(.84); return { far: t.u.x - x, cast: !!t.u.cast, stun: t.u.stun }; };
  const a = E(0), b = E(1); ok("Clobber's E goes as far when he is stunned on the way, without the punch", a.far > 150 && near(b.far, a.far, 2) && !b.cast && b.stun > 0, a.far, b.far); }

/* pushed */
for (const more of ['', 'stun']) { const t = mk(), x = t.u.x; if (more) t.A.stun(t.u, .5); t.A.shove(t.u, 1, 0, 300); t.w.send('me', { k: 'move', x: x - 500, y: Y }); t.go(.15); const mid = t.u.x; t.go(.2); const end = t.u.x; t.go(.6);
  ok('a click while pushed counts afterwards' + (more && ', after the stun'), mid > x + 100 && t.u.x < x + 250 && (!more || near(end, x + 300, 1)), mid - x, end - x, t.u.x - x); }
{ const t = mk(); t.A.stun(t.u, 1); t.A.lift(t.u, .5); t.A.shove(t.u, 1, 0, 300); t.go(.2); ok('a stun and a knock up run on while pushed', near(t.u.stun, .8) && near(t.u.up, .3), t.u.stun, t.u.up); }
{ const t = mk(); t.A.stun(t.u, 3); t.A.shove(t.u, 0, 1, 3000, { stun: 1 }); t.go(1); ok('a wall never makes a stun shorter', !t.u.knock && near(t.u.stun, 2), t.u.stun); }
{ const t = mk(); t.A.shove(t.u, 0, 1, 3000, { stun: 1 }); let most = 0; for (let i = 0; i < 60; i++) { t.w.tick(); most = Math.max(most, t.u.stun); } ok('and still stuns on its own', near(most, 1), most); }

/* a charm and a stronger slow */
{ const t = mk(), x = t.u.x; t.A.charm(t.u, t.by, 1); t.A.slow(t.u, .9, 3); t.go(.05); t.w.send('me', { k: 'move', x: x - 2000, y: Y }); t.go(.5);
  ok('a stronger slow only slows a charm: still charmed, still walking to them', !!t.u.charm && t.u.x > x + 5 && t.u.x < x + 40, t.u.x - x);
  t.go(.6); ok('the charm ends on time, the slow goes on', !t.u.charm && t.u.slow > 1.5 && t.u.slowBy === .9, t.u.slow); }
