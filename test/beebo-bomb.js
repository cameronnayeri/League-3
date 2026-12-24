/* Beebo's bomb and bat: when he swings decides how it flies, where it is from his body decides which way */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000, say = process.argv.includes('say');
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  u.rank.q = u.rank.w = 1; for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  let d0 = null; const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); if (d0) d0.low = Math.min(d0.low, d0.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f) f(i / 60); } };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; d0 = d; return d; };
  return { w, u, go, foe, put, shows, K: u.def.kit, s: c => w.send('me', c), bomb: () => w.zones.find(z => z.k === 'bbbomb' && !z.done), n: s => shows.filter(e => e.s === s) };
};
/* swings so that the bat arrives `at` seconds after the toss */
const swing = (at, o = {}) => {
  const t = mk(o.set); if (o.foe) t.d = t.foe(...o.foe); t.s({ k: 'q', x: X + 300, y: Y }); t.go(Math.max(1 / 60, at - .1)); if (o.walk) t.put(t.u, ...o.walk); t.s({ k: 'w', x: X + 300, y: Y }); let high = 0; t.go(4, () => { const z = t.bomb(); if (z && t.u.bbLast) high = Math.max(high, z.h); });
  const b = t.n('bbboom')[0]; return { t, high, L: t.u.bbLast, far: b && Math.hypot(b.x - X, b.y - Y), b };
};
const all = []; for (let at = .12; at < 2.2; at += .04) { const r = swing(at); if (r.L) all.push([at, r]); }
if (say) for (const [at, { L, far, high }] of all) console.log(at.toFixed(2), 's', L.how.padEnd(6), 'bomb at', L.high.toFixed(0).padStart(4), '| leaves', L.up.toFixed(0).padStart(3), 'deg | gets', high.toFixed(0).padStart(4), 'high | lands', far ? far.toFixed(0) : '-', 'away');
const order = all.map(([, r]) => r.L.how).filter((h, i, l) => h !== l[i - 1]);
ok('later and later: straight up, home run, straight, slide', order.join() === 'up,home,level,slide', order.join());
const of = h => all.filter(([, r]) => r.L.how === h), long = h => Math.max(...of(h).map(([, r]) => r.far)), time = h => of(h).length * .04;
ok('straight up lands close, a home run furthest, a slide short', long('home') > 1300 && Math.min(...of('up').map(([, r]) => r.far)) < 500 && long('slide') < 950, long('home') | 0, long('level') | 0, long('slide') | 0);
ok('there is time to hit each on purpose', time('home') >= .08 && time('level') >= .06, 'home', time('home').toFixed(2), 'straight', time('level').toFixed(2));
const at = h => of(h)[of(h).length >> 1][0], level = at('level'), home = at('home');
{ const r = swing(level, { foe: [X + 700, Y] }); ok('straight: blows up on whoever is in the way', r.b && Math.abs(r.far - 700) < 130 && r.t.d.low < HP, r.far | 0); }
{ const r = swing(home, { foe: [X + 500, Y] }); ok('a home run goes over their head', r.t.d.low === HP && r.far > 900, r.far | 0); }
{ const r = swing(1.9, { foe: [X + 500, Y] }); ok('a slide hits legs', r.L.how === 'slide' && r.t.d.low < HP, r.far | 0); }
{ const r = swing(level, { walk: [X + 105, Y - 90] }), g = r.t.n('bbhit')[0]; ok('from beside it, it flies the way it is from his body', g && g.dy > .95, g && g.dx.toFixed(2), g && g.dy.toFixed(2)); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(5); ok('never hit, the fuse ends it where it lies', t.n('bbboom').length === 1 && Math.abs(t.n('bbboom')[0].x - X - 105) < 25 && !t.bomb(), t.n('bbboom')[0] && (t.n('bbboom')[0].x - X) | 0); }
{ const t = mk(), d = t.foe(X + 130, Y); t.s({ k: 'w', x: X + 300, y: Y }); t.go(.6); ok('no bomb: the bat hurts and pushes', d.hp < HP && d.x > X + 190, d.x - X | 0); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.3); t.s({ k: 'w', x: X + 300, y: Y }); t.go(1.4); const z = t.bomb(); if (z) { t.s({ k: 'w', x: X + 300, y: Y }); t.go(.2); } ok('straight up can be hit again on its way down', !!z, t.n('bbhit').length); }
{ const t = mk(); t.s({ k: 'q', x: X + 300, y: Y }); t.go(.5); t.u.stun = 1; t.s({ k: 'w', x: X + 300, y: Y }); t.go(.5); ok('stunned he does not swing', !t.n('bbhit').length); }
