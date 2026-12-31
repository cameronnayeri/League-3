/* Fungo's rules (public/beebo.js): throw, the three ways to call the ball, the bat, the dive and the ult */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000;
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  Object.assign(u.rank, { q: 1, w: 1, e: 1, r: 1 }); u.level = 6; for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = [], foes = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const d of foes) d.low = Math.min(d.low, d.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f && f(i / 60)) return i / 60; } return null; };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; foes.push(d); return d; };
  const s = (k, dx = 300, dy = 0) => w.send('me', { k, x: X + dx, y: Y + dy }), ball = () => w.zones.find(z => z.k === 'bbbomb' && !z.done);
  const t = { w, u, go, foe, put, s, ball, K: u.def.kit, n: s => shows.filter(e => e.s === s) };
  t.throwTo = (dx, dy = 0) => { s('q', dx, dy); go(.7); };
  t.bat = (dx, dy = 0, hold = 0) => { s('w', dx, dy); go(hold); s('w', dx, dy); };
  return t;
};
const lost = d => HP - d.low;

/* ---------- the throw ---------- */
{ const t = mk(), d = t.foe(X + 420, Y), held = !t.ball(); t.s('q', 400); t.go(.03); const early = !!t.ball(); let at = t.go(1, () => t.ball() && t.ball().how === 'rest'); const z = t.ball();
  ok('Q throws the ball to the cursor, it hits there and lies there', held && !early && z && Math.abs(z.x - X - 400) < 30 && lost(d) > 0 && at < .5 && t.n('bbland').length === 1, z && z.x - X | 0, at);
  const was = d.low; t.go(5); ok('and does nothing more by itself', t.ball() === z && d.low === was); }
{ const t = mk(); t.s('q', 900); t.go(.7); ok('it goes no further than its range', Math.abs(t.ball().x - X - t.K.qRange) < 30, t.ball().x - X | 0); }

/* ---------- called to his mitt ---------- */
{ const t = mk({ call: 0 }), a = t.foe(X + 200, Y), b = t.foe(X + 350, Y); t.throwTo(500); const h = [a.hp, b.hp]; t.s('q', 0); t.go(.05); const shakes = t.ball().hold > 0; t.go(.8);
  ok('called to his mitt it goes through everybody and he has it', shakes && !t.ball() && t.n('bbcatch').length === 1 && a.hp < h[0] && b.hp < h[1], t.n('bbcatch').length);
  ok('the first champion gets all of it, the next a part', h[1] - b.hp > (h[0] - a.hp) * 1.6, h[1] - b.hp | 0, h[0] - a.hp | 0);
  ok('it tugs them his way', a.x < X + 185, a.x - X | 0);
  t.go(1.1); t.s('q', 300); t.go(.2); ok('and he can throw it again soon', !!t.ball()); }
{ const t = mk({ call: 0 }); t.throwTo(500); t.s('q', 0); t.s('move', -900); t.go(1); ok('it follows him when he walks away', !t.ball() && t.n('bbcatch').length === 1); }

/* ---------- a fly ball ---------- */
{ const t = mk({ call: 1 }), d = t.foe(X + 250, Y); t.throwTo(500); const h = d.hp; t.s('q', 0, -400); let high = 0; const at = t.go(2, () => { const z = t.ball(); high = Math.max(high, z.h); return z.how === 'rest'; }), z = t.ball();
  ok('a fly ball goes up and comes down where he pointed', high > 350 && Math.hypot(z.x - X, z.y - Y + 400) < 25 && Math.abs(at - t.K.fTime - t.K.cWait) < .06, high | 0, at);
  ok('it flies over heads', d.hp === h); ok('nobody under it: it lies there', z.how === 'rest' && !t.n('bbcatch').length); }
{ const t = mk({ call: 1 }), d = t.foe(X + 80, Y + 260); t.throwTo(500); t.s('q', 0, 260); t.s('move', 0, 260); t.go(1.4); ok('he runs under it and catches it, and it knocks back whoever is there', !t.ball() && t.n('bbcatch')[0].how === 'run' && lost(d) > 0 && Math.hypot(d.x - X, d.y - Y - 260) > 160, t.n('bbcatch').length); }
{ const t = mk({ call: 1 }); t.throwTo(500); t.s('q', 0, -500); t.s('move', 0, -500); t.go(.85); t.s('e', 0, -500); t.go(.6); const c = t.n('bbcatch')[0];
  ok('further out than he can run, a dive gets it', c && c.how === 'dive', c && c.how, t.u.y - Y | 0); ok('a diving catch keeps it hot and brings the dive back sooner', t.u.bbHot > 2 && t.u.cd.e < 3.2, t.u.bbHot, t.u.cd.e);
  t.go(.8); t.u.x = X; t.u.y = Y; t.s('w', 900); t.go(.65); t.s('q', 900); t.go(.15); t.s('w', 900); t.go(.2); ok('thrown up and hit, the hot ball is a home run', t.n('bbhome').length === 1 && t.ball().home === 1); }
{ const t = mk({ call: 1 }); t.throwTo(300); t.s('q', 60); t.s('w', 900); const at = t.go(1.4, () => t.ball() && t.ball().how === 'fly' && t.ball().left < .06); t.s('w', 900); t.go(.4); ok('hit as it comes down it is a home run', t.n('bbhome').length === 1, at); }

/* ---------- across ---------- */
{ const t = mk({ call: 2 }), d = t.foe(X + 250, Y - 250); t.throwTo(500); t.s('q', 0, -500); t.go(1); const z = t.ball(); ok('across it goes to the cursor through everybody and lies there', z && Math.hypot(z.x - X, z.y - Y + 500) < 25 && lost(d) > 0, z && z.x - X | 0); }
{ const t = mk({ call: 2 }); t.throwTo(400); t.s('q', -400); t.go(.8); ok('he catches it when he stands in the line', !t.ball() && t.n('bbcatch')[0].how === 'run'); }
{ const t = mk({ call: 2 }); t.throwTo(400); t.s('q', 10); t.go(.8); ok('pointed at himself it just comes home', !t.ball()); }
{ const t = mk({ call: 2 }); t.throwTo(500); t.s('q', -300, -480); t.go(.03); t.s('e', 40, -250); t.go(.7); const c = t.n('bbcatch')[0]; ok('and he can dive into the line', c && c.how === 'dive', c && c.how); }

/* ---------- the bat ---------- */
const hit = (call, o = {}) => { const t = mk({ call }); t.throwTo(120); if (o.late != null) { t.go(2); t.put(t.u, X - 600, Y); t.s('q', -600); t.s('w', 900); t.go(o.late); t.s('w', 900); } else t.bat(900, 0, o.hold ?? .65); t.go(1); return t; };
{ const a = hit(0), z = a.ball(); ok('W hits the ball in reach to the cursor', z && Math.abs(z.x - X - 900) < 40 && a.n('bbhit').length === 1 && !z.home, z && z.x - X | 0);
  const b = hit(0, { hold: 0 }); ok('a tap sends it less far', b.ball().x - X > 500 && b.ball().x - X < 760, b.ball().x - X | 0); }
{ const t = mk(), a = t.foe(X + 400, Y), b = t.foe(X + 600, Y); t.throwTo(120); const x = a.x, y = b.x, h = [a.hp, b.hp]; t.bat(1200, 0, .65); t.go(1); const z = t.ball();
  ok('off the bat it goes through everybody, hurts them and knocks them along', a.hp < h[0] && b.hp < h[1] && a.x > x + 60 && b.x > y + 40 && z.x > X + 700, a.x - x | 0, b.x - y | 0, z.x - X | 0); }
{ const t = mk({ call: 0 }); t.throwTo(500); t.s('w', 900); t.go(.65); t.s('q', 0); t.go(.2); t.s('w', 900); t.go(.1); const v = t.ball() && Math.hypot(t.ball().vx, t.ball().vy); ok('hit on its way back it is a home run, faster', t.n('bbhome').length === 1 && v > t.K.wShot * 1.3, v | 0); }
{ const t = mk({ call: 0 }); t.throwTo(500); t.s('w', 900); t.go(.65); t.s('q', 0); t.go(1, () => t.n('bbcatch').length); t.go(.06); t.s('w', 900); t.go(.1); ok('a blink after the catch still counts', t.n('bbhome').length === 1); }
{ const t = mk({ call: 0 }); t.throwTo(500); t.s('q', 0); t.go(1.2); t.bat(900, 0, .3); t.go(.3); ok('later it does not: the bat alone makes no ball', !t.ball() && !t.n('bbhit').length); }
{ const t = mk(); t.s('w', 900); t.go(.65); t.s('q', 900); t.go(.12); t.s('w', 900); t.go(.5); ok('winding up he pops it up in front of him and hits it, all in one go', t.n('bbhit').length === 1 && t.ball().x > X + 700 && !t.ball().home); }
{ const t = mk(), d = t.foe(X + 130, Y); t.bat(900, 0, .02); t.go(.3); const slow = d.slow > 0, x = d.x; t.go(1); t.bat(900, 0, .65); t.go(.5); ok('without the ball a tap slows and a wound up swing pushes', slow && x < X + 150 && d.x > X + 260 && lost(d) > 0, d.x - X | 0); }
{ const t = mk({ call: 0 }); t.s('w', 900); t.go(4); ok('he holds a wind up as long as he likes', !!t.u.bbC); t.u.stun = 1; t.go(.1); ok('a stun ends it', !t.u.bbC); }

/* ---------- the dive ---------- */
{ const t = mk(); t.s('e', 200); t.go(.6); const a = t.u.x - X; ok('E dives to the cursor, no further', Math.abs(a - 200) < 15 && t.u.cd.e > 5, a | 0); t.u.cd.e = 0; t.put(t.u, X, Y); t.s('e', 900); t.go(.6); ok('and at most its length', Math.abs(t.u.x - X - t.K.eLen) < 15, t.u.x - X | 0); }
{ const t = mk(); t.throwTo(300); t.s('e', 300); t.go(.6); const c = t.n('bbcatch')[0]; ok('diving on a ball that lies there picks it up, no more than that', !t.ball() && c.how === 'pick' && !(t.u.bbHot > 0) && t.u.cd.e > 5, c && c.how); }
{ const t = mk({ call: 0 }); t.throwTo(500); t.s('q', 0); t.go(.05); t.s('e', 300); t.go(.5); const c = t.n('bbcatch')[0]; ok('diving into the ball on its way back is a diving catch', c && c.how === 'dive' && t.u.bbHot > 0, c && c.how); }
{ const t = mk(); t.s('e', 400); t.go(.05); t.s('q', 400); t.go(.15); ok('he throws in the middle of a dive', !!t.ball()); }

/* ---------- the ult ---------- */
{ const t = mk(), a = t.foe(X + 250, Y + 150), b = t.foe(X + 600, Y - 120), c = t.foe(X + 400, Y - 500); t.throwTo(400); t.s('r', 400); t.go(t.K.rDrop + t.K.rWait - .1); const early = lost(a) > 0 && t.n('bbpull').length; t.go(.6); const z = t.ball(), far = d => Math.hypot(d.x - z.x, d.y - z.y);
  ok('R pulls everybody around the ball together on it', !early && far(a) < 90 && far(b) < 90 && lost(a) > 0 && a.stun > 0, far(a) | 0, far(b) | 0); ok('but nobody outside its ring', far(c) > 400); ok('the ball stays there', z.how === 'rest');
  t.put(t.u, z.x - 120, z.y); const h = [a.hp, b.hp]; t.w.send('me', { k: 'w', x: z.x + 700, y: z.y }); t.go(.3); t.w.send('me', { k: 'w', x: z.x + 700, y: z.y }); t.go(.4); ok('and one swing hits them all with bat and ball', a.hp < h[0] && b.hp < h[1]); }
{ const t = mk(), a = t.foe(X + 200, Y); t.s('r', 900); t.go(1); ok('with the ball in his mitt it goes off at his feet', t.ball() && Math.abs(t.ball().x - X) < 80 && lost(a) > 0 && Math.abs(a.x - t.ball().x) < 90, a.x - X | 0); }
{ const t = mk({ rOut: 300 }), a = t.foe(X + 200, Y); t.throwTo(400); t.s('r', 400); t.go(1.2); ok('one number throws them over to the other side instead', a.x > X + 600, a.x - X | 0); }
{ const t = mk({ call: 1 }); t.throwTo(400); t.s('q', 0, 300); t.go(.5); const h = t.ball().h; t.s('r', 0); t.go(t.K.rDrop + .05); ok('it brings a fly ball down too', h > 200 && t.ball().how === 'pull' && t.ball().h === t.ball().s, h | 0); }

/* ---------- the same everywhere ---------- */
for (const call of [0, 1, 2]) { const t = mk({ call }), B = require('../public/beebo.js'); t.throwTo(400); t.s('q', 0, -350); t.go(.05); const z = t.ball(), far = { ...z, own: t.u }; let off = 0; t.go(call ? .9 : .3, () => { if (!t.ball()) return 1; B.drift(far, t.K, 1 / 60); off = Math.max(off, Math.hypot(far.x - z.x, far.y - z.y, far.h - z.h)); }); ok('other players see the ball where it is, call ' + call, off < 60, off | 0); }
{ const t = mk({ leash: 700 }); t.throwTo(400); t.put(t.u, X - 500, Y); t.go(1.5); ok('too far from it, it comes home by itself', !t.ball()); }
{ const t = mk(); t.throwTo(400); t.u.dead = true; t.u.respawn = 5; t.go(.1); ok('when he dies the ball is gone', !t.ball()); }
