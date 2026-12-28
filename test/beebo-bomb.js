/* Beebo's bomb and bat: a bomb in reach is always hit, how high it is then says how it leaves, and from there it is a ball that falls, bounces and rubs to a stop */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000, say = process.argv.includes('say');
const mk = (set = {}) => {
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
{ const a = swing(2.5, { foes: [[X + 500, Y]] }), b = mk(); const d = b.foe(X + 150, Y); b.s({ k: 'q', x: X + 300, y: Y }); b.go(5); const hit = HP - a.t.ds[0].low, left = HP - d.low; ok('a bomb that was hit blows up on the first enemy, one never hit does less', a.far < 520 && hit > 0 && Math.abs(left / hit - .6) < .02, a.far | 0, hit | 0, left | 0); }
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
{ const t = mk(); t.s({ k: 'e', x: X + 900, y: Y }); let v0 = 0, v1 = 0, was = t.u.x; t.go(.6, s => { const v = (t.u.x - was) * 60; was = t.u.x; if (s < .05) v0 = Math.max(v0, v); if (v > 1) v1 = v; }); ok('E slides 330, fast first and slower at the end', Math.abs(t.u.x - X - 330) < 15 && v0 > v1 * 1.5, t.u.x - X | 0, v0 | 0, v1 | 0); }
{ const t = mk(), d = t.foe(X + 130, Y); t.bat({ x: X + 300, y: Y }, .6); t.go(.6); ok('no bomb: the bat hurts and pushes', d.hp < HP && d.x > X + 190, d.x - X | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.5); t.u.stun = 1; t.bat({ x: X + 300, y: Y }); t.go(.5); ok('stunned he does not swing', !t.n('bbhit').length); }
