/* Beebo's bomb and bat: a bomb in reach is always hit, how high it is then says how it leaves, and from there it is a ball that falls, bounces and rubs to a stop */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000, say = process.argv.includes('say');
/* the first half checks the ball itself with the two old switches on: how high it is says how it leaves, and a hit bomb blows up on the first enemy. The second half is how he plays now */
const LIES = { ball: 0, wWait: .1, wArc: 14, wArcTap: 6, wPower: 2000, wTap: 50, wBounce: 65, wHop: 1000, wAimed: 0, wLate: 0, qSet: 0, pBoth: 0, pLock: 0, pCd: 0, rFlip: 0, rDrop: 0, qHops: 0, qTouch: 0, qPop: 1, qGrow: 2.5, qStick: 85, qBounce: 40, qScrub: 40 }; // the bomb that lies there and is blown up with Q again: still in his numbers, behind these switches
const OLD = { ...LIES, qAim: 0, qPop: 0, wTime: 1, wTouch: 1, wStill: 1, wWall: 0, wKeep: 1.2, qSmall: 100, qLeft: 100, qStick: 40, wPower: 1500, qHigh: 240, qFall: 1800, qFuse: 4, eLen: 330, eFast: 1100, wQuick: 0, wPush: 110 };
const mk = (set = {}, neo) => {
  set = neo === 3 ? set : neo === 2 ? { ball: 0, wWait: .1, ...set } : neo ? { ...LIES, ...set } : { ...OLD, ...set };
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  u.rank.q = u.rank.w = u.rank.e = u.rank.r = 1; u.level = 6; for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  const foes = []; const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const d of foes) d.low = Math.min(d.low, d.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f) f(i / 60); } };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; foes.push(d); return d; };
  const s = c => w.send('me', c), bat = (c, hold = 0) => { s({ k: 'w', ...c }); go(hold); s({ k: 'w', ...c }); }; /* the key goes down, and comes up again after `hold` seconds */
  return { w, u, go, foe, put, shows, bat, K: u.def.kit, s, bomb: () => w.zones.find(z => z.k === 'bbbomb' && !z.done), n: s => shows.filter(e => e.s === s) };
};
/* tosses, and swings so that the bat arrives `at` seconds after the toss, wound up all the way unless o.tap */
const swing = (at, o = {}) => {
  const t = mk(o.set); for (const f of o.foes || []) (t.ds = t.ds || []).push(t.foe(...f)); const hold = o.tap ? 0 : .6; t.s({ k: 'q', x: X + 300, y: Y }); t.go(at - .1 - hold); t.bat({ x: X + (o.cx ?? 600), y: Y + (o.cy || 0) }, hold); let high = 0; t.go(.12); const L = t.u.bbLast; t.go(5, () => { const z = t.bomb(); if (z) high = Math.max(high, z.h - t.K.qSize); });
  const b = t.n('bbboom')[0]; return { t, L, high, b, far: b && Math.hypot(b.x - X, b.y - Y) };
};
const all = []; for (let at = .14; at < 3; at += .03) all.push([at, swing(at, { tap: 1 })]);
if (say) for (const [at, { L, far, high }] of all) console.log(at.toFixed(2), 's', L ? L.how.padEnd(8) + ' bomb at ' + L.high.toFixed(0).padStart(4) + ' | leaves ' + L.up.toFixed(0).padStart(3) + ' deg | gets ' + high.toFixed(0).padStart(4) + ' high | ends ' + (far ? far.toFixed(0) : '-') + ' away' : 'no hit');
ok('a bomb in reach is always hit, whenever he swings', all.every(([, r]) => r.L && r.t.n('bbhit').length === 1), all.filter(([, r]) => !r.L).map(r => r[0].toFixed(2)).join());
const falling = all.filter(([at]) => at > .5 && at < .9), ups = falling.map(([, r]) => r.L.up);
ok('as it falls, every moment later leaves a little flatter', ups.every((v, i) => !i || v <= ups[i - 1] + 1e-6) && new Set(ups.map(v => v.toFixed(1))).size >= ups.length - 2, ups.map(v => v | 0).join());
const order = all.filter(([at]) => at > .5).map(([, r]) => r.L.how).filter((h, i, l) => h !== l[i - 1]);
ok('later and later: pop up, fly ball, line drive, grounder', order.join() === 'pop,fly,drive,grounder', order.join());
const of = h => all.filter(([at, r]) => at > .5 && r.L.how === h), far = h => Math.max(...of(h).map(([, r]) => r.far));
ok('a fly ball goes furthest, a pop up comes down close', far('fly') > 400 && far('fly') < 1700 && Math.min(...of('pop').map(([, r]) => r.far)) < far('fly') * .5, far('fly') | 0, far('drive') | 0, far('grounder') | 0);
{ const g = swing(2.5), a = swing(2.5, { set: { qGrip: 4000 } }); ok('off the street it rubs to a stop, sooner with more grip', g.L.how === 'grounder' && g.high < 2 && Math.abs(g.far - 105 - 1400 * 1400 / 3600) < 60 && a.far < g.far - 200, g.far | 0, a.far | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); let n = 0, was = 0, z; t.go(3, () => { z = t.bomb(); if (z && was < 0 && z.vz > 0) n++; if (z) was = z.vz; }); ok('left alone it bounces, then lies there', n >= 1 && z && z.how === 'rest' && Math.abs(z.x - X - 105) < 30 && !t.n('bbboom').length, n, z && z.how); t.go(1.5); ok('and the fuse ends it', t.n('bbboom').length === 1 && !t.bomb()); }
{ const a = swing(2.5, { foes: [[X + 500, Y]] }), b = mk(); const d = b.foe(X + 150, Y); b.s({ k: 'q', x: X + 300, y: Y }); b.go(5); const hit = HP - a.t.ds[0].low, left = HP - d.low; ok('a bomb that was hit blows up on the first enemy, one never hit goes off with the fuse', a.far < 520 && hit > 0 && left > 0, a.far | 0, hit | 0, left | 0); }
{ const lv = of('drive')[0][0], r = swing(lv, { foes: [[X + 450, Y]] }); ok('a line drive hits who is in the way', r.far < 480 && r.t.ds[0].low < HP, r.far | 0); }
{ const fl = of('fly')[of('fly').length >> 1][0], r = swing(fl, { foes: [[X + 450, Y]] }); ok('a fly ball goes over their head', r.far > 700, r.far | 0); }
{ const r = swing(1, { cx: 0, cy: 600 }), g = r.t.n('bbhit')[0]; ok('it flies to the cursor', g && g.dy > .95, g && g.dy.toFixed(2)); }
{ const a = swing(1, { set: { qSize: 24 } }), b = swing(1, { set: { qSize: 140 } }); ok('its size is a number of its own, the flight stays', Math.abs(a.L.up - b.L.up) < 1e-6 && Math.abs(a.far - b.far) < 30, a.far | 0, b.far | 0); }
{ const tap = swing(.76, { tap: 1 }), half = (() => { const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.76 - .1 - .3); t.bat({ x: X + 600, y: Y }, .3); t.go(.12); return t.u.bbLast; })(), full = swing(.76);
  ok('a tap is a soft hit, a longer wind up hits harder, the angle stays', tap.L.hard === .5 && Math.abs(half.hard - .75) < .03 && full.L.hard === 1 && Math.abs(tap.L.up - full.L.up) < 1.5 && full.far > tap.far * 1.8, tap.far | 0, full.far | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.s({ k: 'w', x: X + 600, y: Y }); t.go(1.7); ok('he can hold a full wind up for a while', !!t.u.bbC && !t.n('bbhit').length); t.go(.3); ok('held too long, he swings by himself, wound up all the way', t.u.bbLast && t.u.bbLast.hard === 1 && t.u.cd.w > 0); }
/* the ult */
const slam = (at, o = {}) => { const t = mk(); const a = t.foe(X + 105 + 250, Y), b = t.foe(X + 105, Y - 500); t.s({ k: 'q', x: X + 300, y: Y }); t.go(at); t.s({ k: 'r', x: X, y: Y }); t.go(1.5); return { t, a, b, m: Math.hypot(a.x - X - 105, a.y - Y), hurt: HP - a.low }; };
{ const hi = slam(.45), lo = slam(2.5);
  ok('R brings it down where it is and pulls them onto it', hi.t.n('bbpull').length === 1 && hi.m < 60 && hi.hurt > 0 && hi.b.low === HP && hi.t.u.cd.r > 90, hi.m | 0);
  ok('from the street it works too, from high up it hurts more', lo.m < 60 && lo.hurt > 0 && hi.hurt > lo.hurt * 1.15, lo.hurt | 0, hi.hurt | 0); }
{ const t = mk(); t.s({ k: 'r', x: X, y: Y }); t.go(.2); ok('R without a bomb does nothing', !(t.u.cd.r > 0) && !t.n('bbslam').length); }
/* the rest */
{ const t = mk(); t.s({ k: 'e', x: X + 900, y: Y }); let v0 = 0, v1 = 0, was = t.u.x; t.go(.6, s => { const v = (t.u.x - was) * 60; was = t.u.x; if (s < .05) v0 = Math.max(v0, v); if (v > 1) v1 = v; }); ok('E slides, fast first and slower at the end', Math.abs(t.u.x - X - 330) < 40 && v0 > v1 * 1.5, t.u.x - X | 0, v0 | 0, v1 | 0); }
{ const t = mk(), d = t.foe(X + 130, Y); t.bat({ x: X + 300, y: Y }, .6); t.go(.6); ok('no bomb: the bat hurts and pushes', d.hp < HP && d.x > X + 190, d.x - X | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.5); t.u.stun = 1; t.bat({ x: X + 300, y: Y }); t.go(.5); ok('stunned he does not swing', !t.n('bbhit').length); }

/* how he plays now */
const C = { x: X + 400, y: Y }, out = { x: X + 2000, y: Y };
{ const t = mk({}, 1); t.s({ k: 'q', ...C }); let land = 0; t.go(1.2, s => { const z = t.bomb(); if (!land && z && z.on) land = s; }); const z = t.bomb();
  ok('Q throws it to the cursor, quickly, and it stays there', z && Math.abs(z.x - C.x) < 90 && z.how === 'rest' && land < 1, z && z.x - X | 0, land.toFixed(2));
  const s0 = z.s, r0 = z.r; t.go(2); ok('it grows, in size and in blast, and then stops growing', z.s > s0 * 1.15 && z.r > r0 * 1.15 && Math.abs(z.s - t.K.qSize) < .01 && Math.abs(z.r - t.K.qBlast) < .01 && Math.abs(z.h - z.s) < .01, s0 | 0, z.s | 0);
  t.s({ k: 'q', ...C }); t.go(.05); ok('Q again blows it up, on cooldown too', t.n('bbboom').length === 1 && !t.bomb() && t.u.cd.q > 1.5, t.u.cd.q.toFixed(1)); }
{ const dmg = wait => { const t = mk({}, 1), d = t.foe(C.x, Y); t.s({ k: 'q', ...C }); t.go(wait); t.s({ k: 'q', ...C }); t.go(.1); return HP - d.low; }, a = dmg(.75), b = dmg(3.2); ok('blown up early it does less, grown all the way everything', a > 0 && a / b > .6 && a / b < .78, a | 0, b | 0); }
{ const t = mk({}, 1); t.s({ k: 'q', ...out }); t.go(.05); t.s({ k: 'q', ...out }); t.go(.05); const kept = !!t.bomb(); t.go(.15); t.s({ k: 'q', ...out }); t.go(.05); ok('a second press right on the first does not blow it up in his hand', kept); ok('a little later it blows up in the air', t.n('bbboom').length === 1 && t.n('bbboom')[0].h > 80); }
{ const t = mk({}, 1); t.s({ k: 'q', ...C }); t.go(5.2); ok('left alone it goes off by itself', t.n('bbboom').length === 1); }
{ const run = (hold, set = {}, at = 900) => { const t = mk(set, 1), d = t.foe(X + at, Y); t.s({ k: 'q', x: X + 100, y: Y }); t.go(.8); t.bat(out, hold); t.go(.15); const L = t.u.bbLast; let m = 0; t.go(2.5, () => { const z = t.bomb(); if (z) m = z.x - X; }); return { L, m, t, d, b: t.n('bbboom')[0] }; }, tap = run(0, {}, 5000), full = run(.6, {}, 5000), hit = run(.6), by = run(.6, { wTouch: 0 });
  ok('the bat sends it to the cursor from wherever it lies, further and a little steeper the longer he wound up', tap.L && full.L && tap.L.up < full.L.up && full.L.up === 14 && full.m > tap.m * 1.6 && full.m > 700, tap.m | 0, full.m | 0);
  ok('left alone it lies there to be hit again', !full.b && !!full.t.bomb() && full.t.bomb().how === 'rest');
  ok('a hit bomb blows up on the first enemy it meets', hit.b && Math.abs(hit.b.x - X - 900) < 160 && hit.d.low < HP, hit.b && hit.b.x - X | 0);
  ok('with that switch off it goes past them', !by.b && by.d.low === HP && by.m > 950, by.m | 0); }
{ const run = set => { const t = mk(set, 1); let x = X; while (!t.w.inWall(x, Y) && x < X + 3000) x += 20; t.put(t.u, x - 420, Y); t.go(.05); t.s({ k: 'q', x: x - 320, y: Y }); t.go(.8); t.bat({ x: x + 500, y: Y }, .6); t.go(1.2); return { t, b: t.n('bbboom')[0], x }; }, a = run({}), b = run({ wWall: 0 });
  ok('and on the first wall', a.b && Math.abs(a.b.x - a.x) < 120, a.b && a.b.x - a.x | 0); ok('with that switch off it bounces off the wall', !b.b && !!b.t.bomb() && b.t.bomb().x < b.x); }
{ const t = mk({}, 1); t.s({ k: 'w', ...out }); t.go(6); const held = !!t.u.bbC && !t.u.bbW; t.s({ k: 'w', ...out }); t.go(.05); ok('he holds a wind up for as long as the key is down, and swings when it comes up', held && !t.u.bbC && t.u.cd.w > 0); }
/* the combo: wind up, throw, slide, let go. Nothing waits for anything else */
{ const t = mk({}, 1), u = t.u; t.s({ k: 'w', ...out }); t.go(.5); t.s({ k: 'q', x: X + 150, y: Y }); t.go(.02); const thrown = !!t.bomb() && !!u.bbC; t.s({ k: 'e', ...out }); t.go(.02); const sliding = !!u.dash && !!u.bbC && !!t.bomb();
  t.go(.06); t.s({ k: 'w', ...out }); t.go(.02); const swung = !!u.bbW && !!u.dash; t.go(.12); const L = u.bbLast, z = t.bomb();
  ok('wound up, he throws without letting go of the wind up', thrown); ok('and slides with it still wound up', sliding); ok('and swings in the middle of the slide', swung, !!u.bbW, !!u.dash);
  ok('the bomb leaves at full power the moment the bat gets there', L && L.hard === 1 && z && z.vx > 1200, L && L.hard, z && z.vx | 0);
  t.go(.15); t.s({ k: 'q', ...out }); t.go(.03); ok('and blows up when he says so, still in flight', t.n('bbboom').length === 1 && t.n('bbboom')[0].x > X + 300 && t.n('bbboom')[0].h > t.K.qSize, t.n('bbboom').length, t.n('bbboom')[0] && t.n('bbboom')[0].x - X | 0, t.u.cd.q); }
{ const t = mk({}, 1), u = t.u; t.s({ k: 'e', ...out }); t.go(.3); const one = u.x - X; t.s({ k: 'e', ...out }); t.go(.3); const two = u.x - X; t.s({ k: 'e', ...out }); t.go(.3);
  ok('E has two slides, then waits', Math.abs(one - 230) < 60 && two > one + 200 && u.x - X < two + 160 && u.eN === 0 && u.cd.e > 5, one | 0, two | 0, u.x - X | 0); t.go(8); ok('and they come back one at a time', u.eN >= 1); }
{ const t = mk({}, 1), d = t.foe(X + 130, Y); t.bat(out); t.go(.5); const s1 = d.slowBy; t.bat(out); t.go(.5); t.bat(out); t.go(.3); ok('no bomb: a tap hurts and slows, more each time', d.low < HP && s1 > 0 && d.slowBy > s1 * 2.5 && Math.abs(d.x - X - 130) < 5, s1, d.slowBy); }
{ const t = mk({}, 1), d = t.foe(X + 130, Y); t.bat(out, .65); t.go(.6); ok('no bomb: wound up it pushes', d.x > X + 300, d.x - X | 0); }
{ const t = mk({}, 1), u = t.u; t.s({ k: 'move', x: X + 900, y: Y }); t.go(.3); const a = u.x; t.go(.3); const v = u.x - a; t.s({ k: 'w', ...out }); const b = u.x; t.go(.3); ok('he walks while winding up, slower', u.x - b > v * .5 && u.x - b < v * .85, v | 0, u.x - b | 0); }
/* the passive: his bomb rings a champion, his bat uses it up */
{ const run = (set, how) => { const t = mk(set, 1), d = t.foe(X + 130, Y); t.s({ k: 'q', x: X + 130, y: Y }); t.go(.8); t.s({ k: 'q', x: X + 130, y: Y }); t.go(.1); const rung = d.bbM > 0, was = d.low; if (how === 'w') { t.bat({ x: X + 300, y: Y }); t.go(.3); } else { t.s({ k: 'attack', id: d.id }); t.go(1.2); } const first = was - d.low, z = t.u.zipBy; const mid = d.low; if (how === 'w') { t.go(.5); t.bat({ x: X + 300, y: Y }); t.go(.3); } return { rung, first, next: mid - d.low, left: d.bbM > 0, z, n: t.n('bbrung').length }; };
  const a = run({}, 'w'), off = run({ pOn: 0 }, 'w'), b = run({}, 'a');
  ok('his bomb rings a champion, and the next W on them hits harder, once', a.rung && !a.left && a.n === 1 && a.first > a.next + 40 && a.z > 0, a.first | 0, a.next | 0);
  ok('with the passive off nobody is rung', !off.rung && off.n === 0 && Math.abs(off.first - off.next) < 1, off.first | 0, off.next | 0);
  ok('a basic attack uses it up too', b.rung && !b.left && b.n === 1 && b.first > 0, b.first | 0); }
{ const t = mk({}, 1), d = t.foe(X + 450, Y); t.s({ k: 'w', x: X + 450, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 450, y: Y }); t.go(.05); t.s({ k: 'w', x: X + 450, y: Y }); t.go(.6); const b = t.n('bbboom')[0];
  ok('thrown far and hit at once out of the air, it still blows up on the enemy in its way', t.n('bbhit').length === 1 && b && Math.abs(b.x - X - 450) < 150 && d.low < HP && d.bbM > 0, t.n('bbhit').length, b && b.x - X | 0); }
/* the hit comes out of how the bomb was moving */
{ const hit = (set, cx, wait) => { const t = mk(set, 1); t.s({ k: 'w', x: X + 2000, y: Y }); t.go(.7); t.s({ k: 'q', x: X + cx, y: Y }); t.go(wait); t.s({ k: 'w', x: X + 2000, y: Y }); t.go(.15); const L = t.u.bbLast; return L && L.v; };
  const far = hit({}, 520, .03), near = hit({}, 150, .03), none = hit({ wCarry: 0, wLift: 0 }, 520, .03);
  const still = (() => { const t = mk({}, 1); t.s({ k: 'q', x: X + 100, y: Y }); t.go(1.5); t.bat({ x: X + 2000, y: Y }, .7); t.go(.15); return t.u.bbLast.v; })();
  const back = (() => { const t = mk({}, 1); t.s({ k: 'w', x: X - 2000, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.03); t.s({ k: 'w', x: X - 2000, y: Y }); t.go(.15); return t.u.bbLast.v; })();
  ok('a bomb thrown far and hit the way it flies leaves faster than one thrown near, and that faster than one lying still', far > near + 150 && near > still + 50, far | 0, near | 0, still | 0);
  ok('hit back against its way it leaves slower than one lying still', back < still - 50, back | 0);
  ok('with nothing kept of its own speed, every hit is the same', Math.abs(none - still) < 60, none | 0); }
{ const B = require('../public/beebo.js'), t = mk({}, 1); t.s({ k: 'q', x: X + 100, y: Y }); t.go(1.5); const z = t.bomb(), L = B.landing(z, t.K, 1, 0, 1), was = z.x; t.bat({ x: X + 2000, y: Y }, .7); let land = null; t.go(1.5, () => { const q = t.bomb(); if (q && q.on && land == null && q.x > was + 50) land = q.x; });
  ok('the line on the street ends where the bomb really comes down', land != null && Math.abs(land - L.x) < 80 && B.inReach(t.u, [z], t.K) !== 0, land | 0, L.x | 0); }
/* how the bomb goes now: two clear bounces, then it blows up by itself */
{ const t = mk({}, 2); t.s({ k: 'q', x: X + 300, y: Y }); const tops = []; let was = 0, up = 0, hops = 0, z; t.go(3, () => { z = t.bomb(); if (!z) return; if (was < 0 && z.vz > 0) { hops++; up = 0; } if (z.vz > 0) up = Math.max(up, z.h - z.s); if (was > 0 && z.vz <= 0 && hops) tops.push(up); was = z.vz; }); const b = t.n('bbboom')[0];
  ok('thrown, it bounces twice and blows up where it lands the third time', hops === 2 && t.n('bbboom').length === 1 && t.n('bbhop').length === 2 && b.x > X + 330, hops, b && b.x - X | 0);
  ok('each bounce is a clear hop', tops.length === 2 && tops.every(h => h > 80), tops.map(h => h | 0).join()); }
{ const t = mk({}, 2); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.3); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.1); ok('Q again does not blow it up any more', !t.n('bbboom').length && !!t.bomb()); }
{ const t = mk({}, 2), d = t.foe(X + 320, Y); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.7); const b = t.n('bbboom')[0]; ok('a thrown bomb blows up on the first enemy it reaches', b && Math.abs(b.x - X - 320) < 150 && d.low < HP && !t.n('bbhop').length, b && b.x - X | 0); }
{ const t = mk({}, 2); t.s({ k: 'q', x: X + 150, y: Y }); t.go(.6); const before = t.n('bbhop').length; t.bat({ x: X + 2000, y: Y }, .1); t.go(4); const after = t.n('bbhop').length - before, b = t.n('bbboom')[0];
  ok('hit with the bat it starts over: two more bounces, then it blows up', before >= 1 && after === 2 && t.n('bbhit').length === 1 && t.n('bbboom').length === 1 && b.x > X + 400, before, after, b && b.x - X | 0); }
/* the bat sends it where he points */
{ const at = (cx, cy, hold) => { const t = mk({}, 2); t.s({ k: 'w', x: cx, y: cy }); t.go(hold); t.s({ k: 'q', x: X + 100, y: Y }); t.go(.1); t.s({ k: 'w', x: cx, y: cy }); t.go(4); const b = t.n('bbboom')[0]; return b ? Math.hypot(b.x - cx, b.y - cy) : 999; };
  ok('a hit bomb blows up right where the cursor is, near or far, any way', at(X + 500, Y, .7) < 40 && at(X + 900, Y + 300, .7) < 40 && at(X + 300, Y - 200, .1) < 40, at(X + 500, Y, .7) | 0, at(X + 900, Y + 300, .7) | 0, at(X + 300, Y - 200, .1) | 0);
  const far = hold => { const t = mk({}, 2); t.s({ k: 'w', x: X + 3000, y: Y }); t.go(hold); t.s({ k: 'q', x: X + 100, y: Y }); t.go(.1); t.s({ k: 'w', x: X + 3000, y: Y }); t.go(4); return t.n('bbboom')[0].x - X; };
  ok('the wind up says how far it can go at most', far(.05) > 500 && far(.7) > far(.05) + 400 && far(.7) < 1500, far(.05) | 0, far(.7) | 0); }
{ const t = mk({}, 2); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 900, y: Y }); t.go(.05); const z = t.bomb(), out = Math.hypot(z.vx, z.vy); t.s({ k: 'w', x: X + 900, y: Y }); t.go(3); const b = t.n('bbboom')[0];
  ok('wound up first, Q only pops it up in front of him, and the hit still ends on the cursor', out < 400 && t.n('bbhit').length === 1 && b && Math.abs(b.x - X - 900) < 40, out | 0, b && b.x - X | 0); }
{ const t = mk({}, 2); t.s({ k: 'w', x: X + 900, y: Y }); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.14); t.s({ k: 'q', x: X + 900, y: Y }); t.go(.2); ok('a bomb that comes out just after the swing is still hit', t.n('bbhit').length === 1, t.n('bbhit').length); }
/* two hits, either one first */
{ const t = mk({}, 2), d = t.foe(X + 90, Y, 1); t.bat({ x: X + 90, y: Y }, .05); t.go(.1); const a = d.hp; t.s({ k: 'q', x: X + 90, y: Y }); t.go(.6); const one = t.n('bbrung').length;
  ok('bat first, then the bomb sets it off', t.n('bbtag').length >= 1 && one === 1 && d.hp < a, t.n('bbtag').length, one);
  t.go(.5); t.bat({ x: X + 90, y: Y }, .05); t.go(.3); t.s({ k: 'q', x: X + 90, y: Y }); t.go(.6); ok('the same champion cannot be marked again right away', t.n('bbrung').length === 1, t.n('bbrung').length); }
{ const t = mk({}, 2), d = t.foe(X + 90, Y, 1); t.s({ k: 'q', x: X + 90, y: Y }); t.go(.6); t.bat({ x: X + 90, y: Y }, .05); t.go(.3); ok('bomb first, then the bat sets it off', t.n('bbrung').length === 1, t.n('bbrung').length); }
/* the ult */
{ const t = mk({}, 2), a = t.foe(X + 500, Y + 150, 1), b = t.foe(X + 300, Y, 1), c = t.foe(X + 900, Y, 1); t.s({ k: 'r', x: X + 500, y: Y }); t.go(2.2); const f = t.n('bbflip')[0] || {}, bx = f.x - X;
  ok('R with no bomb out throws one, and those in the ring come down on its other side', t.n('bbflip').length === 1 && Math.abs(bx - 500) < 40 && Math.abs(a.x - X - bx) < 60 && Math.abs(a.y - (Y - 300)) < 40 && Math.abs(b.x - X - bx - 300) < 40 && c.x === X + 900 && a.hp < HP, a.x - X | 0, a.y - Y | 0, b.x - X | 0);
  ok('the bomb stays and blows up a moment later, where nobody is any more', t.n('bbboom').length === 1 && Math.abs(t.n('bbboom')[0].x - X - bx) < 5 && a.low === a.hp && a.stun <= 0); }
{ const down = up => { const t = mk({}, 2); t.s({ k: 'q', x: X + 400, y: Y }); t.go(up); const h = t.bomb().h; t.s({ k: 'r', x: X, y: Y }); let n = 0; t.go(1, () => { const z = t.bomb(); if (z && z.how === 'slam') n++; }); return [n / 60, h]; }, lo = down(.02), hi = down(.2);
  ok('it is down in the same time from any height', Math.abs(lo[0] - hi[0]) < .04 && Math.abs(hi[0] - .35) < .05 && hi[1] > lo[1] + 30, lo[0].toFixed(2), hi[0].toFixed(2), lo[1] | 0, hi[1] | 0); }
{ const t = mk({}, 2), a = t.foe(X + 150, Y + 250, 1); t.s({ k: 'r', x: X + 130, y: Y }); t.go(1.2); const was = a.hp; t.bat({ x: a.x, y: a.y }, .45); t.go(1.5); const b = t.n('bbboom')[0];
  ok('he can hit it after them before it goes off', t.n('bbhit').length === 1 && b && a.low < was && t.n('bbrung').length === 0, t.n('bbhit').length, b && [b.x - X | 0, b.y - Y | 0].join()); }
{ const B = require('../public/beebo.js'), t = mk({}, 2); t.s({ k: 'q', x: X + 100, y: Y }); t.go(.3); const z = t.bomb(), u = t.u, a = [1, 0]; t.s({ k: 'w', x: X + 2000, y: Y }); t.s({ k: 'w', x: X + 2000, y: Y }); t.go(.1 - 1 / 60); const L = B.landing(t.bomb(), t.K, 1, 0, 0); t.go(4); const b = t.n('bbboom')[0];
  ok('the line on the street shows both bounces and ends where it really blows up', L.hops.length === 2 && b && Math.abs(b.x - L.x) < 90, L.hops.length, b && b.x - X | 0, L.x - X | 0); }
/* one ball that stays out: thrown, it goes off where it lands and lies there. Q calls it back through whoever is in the way. E blows it up, and in his hand that is his dash */
{ const t = mk({}, 3), d = t.foe(X + 420, Y, 1); t.s({ k: 'q', x: X + 400, y: Y }); t.go(1); const z = t.bomb(), a = d.hp;
  ok('the ball goes off where it lands, hurts them and stays there', z && z.how === 'rest' && Math.abs(z.x - X - 400) < 40 && a < HP && t.n('bbboom').length === 1 && z.s < 30, z && z.how, z && z.x - X | 0);
  t.go(8); ok('it does not go off again by itself', t.bomb() === z && d.low === a && t.n('bbboom').length === 1); }
{ const t = mk({}, 3), d = t.foe(X + 300, Y, 1); t.s({ k: 'q', x: X + 520, y: Y }); t.go(1); const a = d.hp; t.s({ k: 'q', x: X, y: Y }); t.go(.05); const back = t.bomb() && t.bomb().how; t.go(.6);
  ok('Q again calls it back through them, into his hand', a === HP && back === 'back' && d.hp < a && !t.bomb() && t.n('bbcatch').length === 1 && t.n('bbthru').length === 1 && t.n('bbtag').length === 1, back, a | 0, d.hp | 0);
  t.go(1.1); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.2); ok('and he can throw it again soon after the catch', !!t.bomb()); }
{ const t = mk({ bStop: 1 }, 3), d = t.foe(X + 500, Y, 1), far = t.foe(X + 900, Y, 1); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 900, y: Y }); t.go(.1); t.s({ k: 'w', x: X + 900, y: Y }); t.go(2); const z = t.bomb();
  ok('hit with the bat it stops on the first champion, knocks them back and bonks off them', z && z.how === 'rest' && z.x > X + 300 && z.x < X + 500 && d.low < HP && far.low === HP && t.n('bbthru').length === 1, z && z.how, z && z.x - X | 0, d.hp | 0, far.hp | 0); }
{ const t = mk({ eBlast: 1 }, 3); t.s({ k: 'q', x: X + 400, y: Y }); t.go(1); t.s({ k: 'e', x: X - 600, y: Y }); t.go(.6); ok('E is his dash with the ball out too, and the ball stays', t.u.x < X - 300 && !!t.bomb() && t.bomb().how === 'rest', t.u.x - X | 0); }
{ const t = mk({ wHand: 1, bStop: 1 }, 3), d = t.foe(X + 400, Y, 1); t.bat({ x: X + 900, y: Y }, .05); t.go(.2); const z = t.bomb(), v = z && Math.hypot(z.vx, z.vy), on = t.n('bbhit').length; t.go(1);
  ok('W hits the ball straight out of his hand, fast, and the first champion stops it', on === 1 && d.low < HP && t.bomb() && t.bomb().how === 'rest' && t.bomb().x > X + 200 && t.bomb().x < X + 400, on, d.low | 0, t.bomb() && t.bomb().x - X | 0); }
{ const far = hold => { const t = mk({ wHand: 1 }, 3); t.bat({ x: X + 1500, y: Y }, hold); let n = 0; t.go(2, () => { const z = t.bomb(); if (z && z.how === 'shot') n++; }); return [t.bomb().x - X, n / 60]; }, a = far(.02), b = far(.7);
  ok('a tap goes short, wound up it goes far, and either is there in under half a second', a[0] > 450 && a[0] < 700 && b[0] > 1050 && b[0] < 1300 && b[1] < .56, a[0] | 0, b[0] | 0, b[1].toFixed(2)); }
{ const t = mk({ eBlast: 1 }, 3), d = t.foe(X - 80, Y, 1); t.s({ k: 'e', x: X + 600, y: Y }); t.go(.6);
  ok('E with the ball in his hand throws him toward the cursor and hurts those around where he was', t.u.x > X + 300 && d.hp < HP && !t.bomb(), t.u.x - X | 0, d.hp | 0); }
{ const t = mk({}, 3), a = t.foe(X + 400, Y + 150, 1); t.s({ k: 'q', x: X + 400, y: Y }); t.go(1); const h = a.hp; t.s({ k: 'r', x: X, y: Y }); t.go(2.5); const z = t.bomb();
  ok('R on the ball throws them to its other side, and the ball stays', t.n('bbflip').length === 1 && a.y < Y - 200 && a.hp < h && z && z.how === 'rest', a.y - Y | 0, z && z.how); }
{ const t = mk({ bLeash: 700 }, 3); t.s({ k: 'q', x: X + 400, y: Y }); t.go(1); t.put(t.u, X - 500, Y); t.go(1.5); ok('too far from it, it comes home by itself', !t.bomb() && t.n('bbcatch').length === 1); }
{ const t = mk({}, 3); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 900, y: Y }); t.go(.1); t.s({ k: 'w', x: X + 900, y: Y }); t.go(2); const z = t.bomb(); ok('with nobody in the way it ends on the cursor', z && z.how === 'rest' && Math.abs(z.x - X - 900) < 40, z && z.x - X | 0); }
{ const t = mk({}, 3), a = t.foe(X + 250, Y, 1), b = t.foe(X + 420, Y, 1); t.s({ k: 'q', x: X + 600, y: Y }); t.go(1); t.s({ k: 'q', x: X, y: Y }); t.go(.8); ok('called back, the first champion gets more than the next', HP - b.low > (HP - a.low) * 1.5 && a.low < HP && !t.bomb(), HP - b.low | 0, HP - a.low | 0); }
/* who he is: he winds up, tosses and slides all at once, and cracks the ball where he points. The ball is his: it stays out, and he pulls it back */
{ const t = mk({}, 3), d = t.foe(X + 700, Y + 200, 1); t.s({ k: 'w', x: d.x, y: d.y }); t.go(.5); t.s({ k: 'e', x: X + 200, y: Y + 200 }); t.go(.05); t.s({ k: 'q', x: d.x, y: d.y }); t.go(.08); t.s({ k: 'w', x: d.x, y: d.y }); t.go(.6); const z = t.bomb();
  ok('wound up, a slide, a toss and the swing in the middle of it: the ball is hit to the cursor and stops on them', t.n('bbhit').length === 1 && t.n('bbslide').length === 1 && d.low < HP && z && Math.hypot(z.x - X - 700, z.y - Y - 200) < 60 && t.u.x > X + 100, t.n('bbhit').length, d.low | 0, z && [z.x - X | 0, z.y - Y | 0].join());
  t.s({ k: 'q', x: X, y: Y }); t.go(.8); ok('and Q pulls it back to his mitt', !t.bomb() && t.n('bbcatch').length === 1); }
{ const t = mk({}, 3); t.bat({ x: X + 600, y: Y }, .3); t.go(.5); ok('the bat alone makes no ball: he has to toss it', !t.bomb() && !t.n('bbhit').length); }
/* a home run: the ball hit on its way back to him */
{ const run = home => { const t = mk({}, 3); t.s({ k: 'q', x: X - 500, y: Y }); t.go(1); t.s({ k: 'w', x: X + 3000, y: Y }); t.go(.7); if (home) { t.s({ k: 'q', x: X, y: Y }); let n = 0; while (n++ < 60 && !(t.bomb() && t.bomb().how === 'back' && Math.hypot(t.bomb().x - t.u.x, t.bomb().y - t.u.y) < 420)) t.go(1 / 60); } else { t.put(t.u, X - 420, Y); t.go(.02); }
    t.s({ k: 'w', x: X + 3000, y: Y }); let v = 0; t.go(.3, () => { const z = t.bomb(); if (z && z.how === 'shot') v = Math.max(v, Math.hypot(z.vx, z.vy)); }); t.go(2); return [t.bomb() ? t.bomb().x - t.u.x : 0, v, t.n('bbhome').length, t.n('bbhit').length]; }, a = run(0), b = run(1);
  ok('hit on its way back it is a home run: faster and further than the same swing on a ball that lies there', b[2] === 1 && a[2] === 0 && b[3] === 1 && b[1] > a[1] * 1.3 && b[0] > a[0] * 1.25, a.map(x => x | 0).join(), b.map(x => x | 0).join()); }
{ const t = mk({}, 3); t.s({ k: 'q', x: X + 300, y: Y }); t.go(1); t.s({ k: 'w', x: X + 3000, y: Y }); t.go(.7); t.s({ k: 'q', x: X, y: Y }); let n = 0; while (n++ < 90 && t.bomb()) t.go(1 / 60); t.go(.05); t.s({ k: 'w', x: X + 3000, y: Y }); t.go(.5);
  ok('let go a blink after the catch, it is still a home run', t.n('bbcatch').length === 1 && t.n('bbhome').length === 1 && !!t.bomb(), t.n('bbcatch').length, t.n('bbhome').length); }
/* the loop: hit it out through them, pull it back through them, hit it out again */
{ const t = mk({}, 3), a = t.foe(X + 400, Y, 1), b = t.foe(X + 650, Y, 1); t.s({ k: 'w', x: X + 900, y: Y }); t.go(.7); t.s({ k: 'q', x: X + 900, y: Y }); t.go(.1); t.s({ k: 'w', x: X + 900, y: Y }); let slow = 9999; t.go(1.2, () => { const z = t.bomb(); if (z && z.how === 'shot' && z.go > 150) slow = Math.min(slow, Math.hypot(z.vx, z.vy)); }); const z = t.bomb(), h1 = HP - a.low;
  ok('off the bat it goes through both, slower after each, to where he pointed', z && z.how === 'rest' && Math.abs(z.x - X - 900) < 40 && h1 > 0 && b.low < HP && t.n('bbthru').length === 2 && slow < t.K.bShot * .6, z && z.x - X | 0, t.n('bbthru').length, slow | 0);
  t.s({ k: 'w', x: X + 900, y: Y }); t.go(.3); t.s({ k: 'q', x: X, y: Y }); let n = 0; while (n++ < 90 && !(t.bomb() && t.bomb().how === 'back' && Math.hypot(t.bomb().x - t.u.x, t.bomb().y - t.u.y) < 380)) t.go(1 / 60); t.s({ k: 'w', x: X + 900, y: Y }); t.go(1.2);
  ok('pulled back through them and hit out again as a home run: they are hit three times', t.n('bbhome').length === 1 && t.n('bbthru').length >= 5 && t.bomb() && t.bomb().how === 'rest' && t.n('bbhit').some(e => e.how === 'home'), t.n('bbhome').length, t.n('bbthru').length);
  t.s({ k: 'q', x: X, y: Y }); t.go(.1); ok('the pull back has to wait a moment before the next one', t.bomb().how === 'rest'); t.go(1.6); t.s({ k: 'q', x: X, y: Y }); t.go(.2); ok('and then it works again', t.bomb() && t.bomb().how === 'back'); }
{ const t = mk({}, 3), a = t.foe(X + 440, Y, 1); t.s({ k: 'q', x: X + 500, y: Y }); t.go(1); const h = a.low; t.s({ k: 'r', x: X, y: Y }); t.go(.6); ok('the ult does not hit before its ring closes', a.low === h && t.n('bbthru').length === 0, h - a.low | 0); t.go(1.5); ok('and then hits once', a.low < h && t.n('bbflip').length === 1); }
