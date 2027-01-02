/* Fungo's rules (public/beebo.js): throw, call, how the bat sends the ball, the dive and the ult */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000;
/* these are the rules of the real ball, which is one switch away now (wLine 0). The kit he starts with is checked in beebo-kit.js */
const REAL = { wPush: 220, bomb: 0, hOn: 0, lNear: 300, lFar: 1400, kEarn: 0, rMove: 0, wCharge: .6, qSize: 24, wLine: 0, qShort: 0, eWay: 0, kEnd: 0, pOn: 0, hKeep: 3, sHigh: 270, rCreep: 0, cBack: 100, kNear: 1000, kFar: 1900 };
const mk = (set0 = {}) => { const set = { ...REAL, ...set0 };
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

const B = require('../public/beebo.js');
const lie = t => t.go(3, () => t.ball() && t.ball().how === 'rest');
/* he stands at a ball that is h high and still, and hits it. o: more about the ball or him */
const at = (h, o = {}) => { const t = mk(o.set); t.throwTo(300); lie(t); const z = t.ball(); t.s('w', o.cx ?? 900, o.cy ?? 0); t.go(o.hold ?? .7); t.s('w', o.cx ?? 900, o.cy ?? 0); t.go(.05); Object.assign(z, { how: 'toss', set: 1, on: 0, x: t.u.x + (o.dx ?? 80), y: t.u.y + (o.dy ?? 0), h, vx: o.vx || 0, vy: o.vy || 0, vz: 0 }); t.go(.1, () => { if (o.run) t.u.bbV = [o.run, 0]; return t.n('bbhit').length; }); return Object.assign(t, { hit: t.u.bbLast || {}, z }); };

/* ---------- the throw ---------- */
{ const t = mk(), d = t.foe(X + 420, Y), held = !t.ball(); t.s('q', 400); t.go(.03); const early = !!t.ball(); const when = lie(t), z = t.ball();
  ok('Q throws the ball to the cursor, it hits there and lies there', held && !early && z && Math.abs(z.x - X - 400) < 40 && lost(d) > 0 && when < .7 && t.n('bbland').length === 1, z && z.x - X | 0, when);
  ok('the throw pushes nobody', Math.abs(d.x - X - 420) < 2, d.x - X | 0); const was = d.low; t.go(5); ok('and does nothing more by itself', t.ball() === z && d.low === was); }
{ const t = mk(); t.s('q', 900); lie(t); ok('it goes no further than its range', Math.abs(t.ball().x - X - t.K.qRange) < 40, t.ball().x - X | 0); }
{ const tops = [0, 1].map(run => { const t = mk(); if (run) { t.s('move', 0, 900); t.go(.4); } const y0 = t.u.y; t.s('w', 900); t.go(.1); t.s('q', 900, 0); let top = 0, dx = 0; t.go(2, () => { const z = t.ball(); if (z && z.h > top) { top = z.h; dx = Math.hypot(z.x - t.u.x, z.y - t.u.y); } return z && z.on; }); return [top, dx]; });
  ok('winding up he tosses it up in front of him, always as high, and it stays with him when he runs', tops.every(q => Math.abs(q[0] - 270) < 15 && q[1] < 130), JSON.stringify(tops)); }

/* ---------- called to his mitt ---------- */
for (const [dx, thr] of [[200, 300], [280, 300], [400, 520], [200, 450]]) { const t = mk(), d = t.foe(X + dx, Y); t.throwTo(thr); lie(t); const h = d.hp; t.s('q', -200); t.go(1); ok('whoever stood by the throw is hit again by the call: ' + dx + ' ' + thr, d.hp < h, h - d.hp | 0); }
{ const t = mk(), a = t.foe(X + 200, Y), b = t.foe(X + 350, Y); t.throwTo(500); lie(t); const h = [a.hp, b.hp]; t.s('q', 900); t.go(.05); const shakes = t.ball().hold > 0; t.go(1);
  ok('called, it comes to him through everybody and tugs them along, wherever he points', shakes && !t.ball() && a.hp < h[0] && b.hp < h[1] && a.x < X + 185, a.x - X | 0);
  ok('the first champion gets all of it, the next a part', h[1] - b.hp > (h[0] - a.hp) * 1.6, h[1] - b.hp | 0, h[0] - a.hp | 0);
  ok('from near by it is a plain catch', t.n('bbcatch')[0].how === 'mitt' && !(t.u.bbHot > 0), t.n('bbcatch')[0].how); t.s('q', 300); t.go(1.2); ok('and he can throw it again soon', !!t.ball()); }
{ const t = mk(); t.throwTo(500); lie(t); t.put(t.u, X - 400, Y); t.go(.05); t.s('q', 0); t.go(1.2); const c = t.n('bbcatch')[0]; ok('from far off he only just gets it: a leap, and it stays hot', c && c.how === 'leap' && t.u.bbHot > 2 && !!t.u.zips, c && c.how, t.u.bbHot); }
{ const t = mk(); t.throwTo(400); lie(t); t.s('move', -900); t.go(.2); t.s('q', 0); t.go(1.2); const c = t.n('bbcatch')[0]; ok('and so when he runs away from it', c && c.how === 'leap', c && c.how); }

/* ---------- how the bat sends it ---------- */
{ const g = at(24), l = at(75), h = at(140), p = at(235); const F = [g, l, h, p].map(t => t.hit);
  ok('how high the ball is decides: grounder, line drive, home run, straight up', F.map(q => q.how).join() === 'ground,line,homer,pop', F.map(q => q.how + ' ' + (q.far | 0) + ' ' + (q.h | 0)).join(', ')); 
  ok('a home run carries, one hit too high comes down near him', F[2].far > 1000 && F[3].far < 800 && F[3].far > 200, F[2].far | 0, F[3].far | 0);
  ok('a grounder never leaves the street', g.go(.5, () => g.z.h > g.z.s + 1) == null); }
{ const t = at(75, { dx: 0, dy: 90, cx: 900 }), z = t.z; ok('it flies away from his body, not to the cursor', Math.abs(z.vx) < 100 && z.vy > 1000, z.vx | 0, z.vy | 0); }
{ const s = o => Math.hypot(at(75, o).z.vx); const still = s({}), in_ = s({ vx: -1500 }), run = s({ run: 900 }), tap = s({ hold: 0 }); ok('a ball that comes in leaves faster, a run goes into it, a tap is softer', in_ > still + 300 && run > still + 120 && tap < still * .7, still | 0, in_ | 0, run | 0, tap | 0); }
{ const n = at(155).hit, m = at(131).hit; ok('there is one perfect height, and it goes from lane to lane', !n.moon && m.moon && m.far > 2300, n.far | 0, m.far | 0, m.h); ok('only wound up all the way', !at(131, { hold: .3 }).hit.moon); }
{ const t = at(140), z = t.z, a = t.foe(X + 500, Y); const x = [z.tx, z.ty]; t.go(4, () => z.on); ok('it comes down where the ring said', Math.hypot(z.x - x[0], z.y - x[1]) < 30, z.x - x[0]); ok('and a home run flies over heads', lost(a) === 0); }
{ const t = at(75), a = t.foe(X + 330, Y), b = t.foe(X + 480, Y); const x = [a.x, b.x]; t.go(1.5); ok('low it goes through everybody, hurts them and pushes nobody', lost(a) > 0 && lost(b) > 0 && Math.abs(a.x - x[0]) < 2 && Math.abs(b.x - x[1]) < 2, a.x - x[0], b.x - x[1]); const h = [a.hp, b.hp]; lie(t); t.go(1); t.s('q', -300); t.go(1); ok('so the call goes back through them', a.hp < h[0] && b.hp < h[1], h[0] - a.hp | 0, h[1] - b.hp | 0); }
/* the rocket: called, and hit on its way in */
const rocket = (o = {}) => { const t = mk(o.set); (o.pre || (() => {}))(t); t.throwTo(500); lie(t); t.s('w', 900); t.go(o.hold ?? .65); t.s('q', 0); t.go(2, () => { const z = t.ball(); return z.how === 'back' && !(z.hold > 0) && Math.hypot(z.x - t.u.x, z.y - t.u.y) < 330; }); t.s('w', 900); t.go(.3, () => t.n('bbrocket').length); return t; };
{ let a, b; const t = rocket({ pre: t => { a = t.foe(X + 420, Y + 20); b = t.foe(X + 560, Y - 20); } }), z = t.ball(), x0 = z.x, h = [a.hp, b.hp], x = [a.x, b.x], hang = z.hold; t.go(.05); const still = Math.abs(z.x - x0) < 1; t.go(1.5);
  ok('a called ball that meets the bat is the rocket: it stands still for a blink, then goes very far', hang > .05 && still && z.x - x0 > 900 && t.n('bbboom').length === 1, hang, z.x - x0 | 0);
  ok('it goes through everybody, all of them get the whole of it and nobody is pushed', h[0] - a.hp > 0 && Math.abs((h[0] - a.hp) - (h[1] - b.hp)) < 2 && Math.abs(a.x - x[0]) < 2, h[0] - a.hp | 0, h[1] - b.hp | 0, a.x - x[0]);
  const c = mk(), d = c.foe(X + 420, Y); c.throwTo(420); ok('and it is by far his hardest hit', h[0] - a.hp > (d.max - d.hp) * 1.6, d.max - d.hp | 0); ok('after that the ball lies there', z.how === 'rest' && t.ball() === z, z.how); }
{ const t = rocket(), z = t.ball(), d = t.foe(z.tx, z.ty + 150), e = t.foe(z.tx, z.ty + 330); t.go(2); ok('where it ends it blows up, exactly as wide as the ring', lost(d) > 0 && lost(e) === 0, lost(d) | 0, lost(e) | 0); }
{ const g = [0, .65].map(hold => { const t = rocket({ hold }); return t.ball().go; }); ok('a tap makes one too, a shorter one', g[0] > 500 && g[1] >= g[0], g.map(v => v | 0).join()); }
{ const t = mk(); t.throwTo(500); lie(t); t.put(t.u, X - 400, Y); t.go(.05); t.s('q', 0); t.go(1.2); t.s('w', 900); t.go(.65); t.s('q', 900); t.go(.1); t.s('w', 900); t.go(.3); ok('a ball kept hot by a leap still makes a rocket off his own toss', t.n('bbrocket').length === 1, t.u.bbLast && t.u.bbLast.how); }
{ const seen = new Set(); for (let w = .1; w < 1.15; w += .05) { const t = mk(); t.s('w', 900); t.go(.65); t.s('q', 900); t.go(w); t.s('w', 900); t.go(.2); if (t.u.bbLast) seen.add(t.u.bbLast.how); } ok('one toss and one swing give all four, only by when he lets go', seen.size === 4, [...seen].join()); }
for (const early of [0, 1]) { const t = at(235), z = t.z, [tx, ty] = [z.tx - X, z.ty - Y]; t.K.bFar = 260; t.go(4, () => (z.vz < 0 && z.h < 700) || z.on); const l = Math.hypot(tx, ty), off = early ? 40 : 200; t.put(t.u, z.tx - off * tx / l, z.ty - off * ty / l); t.s('move', tx, ty); if (!early) t.go(4, () => { t.put(t.u, z.tx - off * tx / l, z.ty - off * ty / l); return (z.vz < 0 && z.h < 330); }); t.s('move', tx, ty); t.go(1); const c = t.n('bbcatch')[0];
  ok(early ? 'standing under his own fly ball he just catches it' : 'a step too late and running for it, he dives for it by himself', c && c.how === (early ? 'run' : 'dive') && (early || t.u.bbHot > 1.5), c && c.how, z.h | 0); }
{ const t = mk(); t.throwTo(400); lie(t); t.s('q', 20); t.go(1.2); t.bat(900, 0, .3); t.go(.3); ok('the bat alone makes no ball', !t.ball() && !t.n('bbhit').length); }
{ const t = mk(), d = t.foe(X + 130, Y); t.bat(900, 0, .02); t.go(.3); const slow = d.slow > 0, x = d.x; t.go(1); t.bat(900, 0, .65); t.go(.5); ok('without the ball a tap slows and a wound up swing pushes', slow && x < X + 150 && d.x > X + 260 && lost(d) > 0, slow, x - X | 0, d.x - X | 0); }
{ const t = mk(); t.s('w', 900); t.go(4); ok('he holds a wind up as long as he likes', !!t.u.bbC); t.u.stun = 1; t.go(.1); ok('a stun ends it', !t.u.bbC); }
{ let bad = 0, n = 0; for (let a = 0; a < 6.28; a += .5) { const t = mk(); t.throwTo(120); lie(t); const z = t.ball(); Object.assign(z, { how: 'shot', on: 0, f: 1, up: 30, br: 100, vx: Math.cos(a) * 1900, vy: Math.sin(a) * 1900, vz: 1000, h: 120, met: new Set(), age: 0 }); t.go(9); n++; const q = t.ball(), N = t.w.map.nav; if (q && (q.how !== 'rest' || t.w.inWall(q.x, q.y))) bad++; } ok('hit any way, it never gets stuck in a wall', !bad, bad, n); }

/* ---------- E: to the ball ---------- */
{ const t = mk(); t.s('e', 300); t.go(.2); ok('with the ball in his mitt E does nothing and costs nothing', Math.abs(t.u.x - X) < 1 && !(t.u.cd.e > 0)); }
{ const t = mk(); t.throwTo(500); lie(t); t.s('e', -900); t.go(.6); const c = t.n('bbcatch')[0]; ok('E pulls him to the ball, wherever he points, and he has it', !t.ball() && t.u.x - X > 420 && c && c.how === 'ride' && t.u.cd.e > 5 && !(t.u.bbHot > 0), t.u.x - X | 0, c && c.how); }
{ const t = at(140), z = t.z; t.go(.15); t.s('e', 0); t.go(2, () => !t.u.dash); const c = t.n('bbcatch')[0]; ok('also to a home run still in the air, and caught there it is hot', !t.ball() && c && c.how === 'ride' && t.u.bbHot > 2 && t.u.x - X > 500, t.u.x - X | 0, c && c.how); }
{ const t = mk(); t.throwTo(500); lie(t); t.s('w', 900); t.go(.6); t.s('e', 0); t.go(.8); const has = !!t.ball() && !!t.u.bbC && t.u.x - X > 400; t.s('w', 900); t.go(.3); ok('winding up he does not catch it, he hits it there', has && t.n('bbhit').length === 1, t.u.x - X | 0); }
{ const t = mk({ gFar: 300 }); t.throwTo(500); lie(t); t.s('e', 500); t.go(.3); ok('not from too far away', Math.abs(t.u.x - X) < 1 && !(t.u.cd.e > 0)); }
{ let bad = 0, n = 0; for (let a = 0; a < 6.28; a += .35) for (const cut of [0, .12, .25]) { const t = mk(); t.throwTo(120); lie(t); const z = t.ball(); Object.assign(z, { how: 'shot', on: 0, f: 1, up: 30, br: 100, vx: Math.cos(a) * 1900, vy: Math.sin(a) * 1900, vz: 1000, h: 120, met: new Set(), age: 0 }); t.go(.35); t.s('e', 0); if (cut) { t.go(cut); t.u.stun = .3; t.u.dash = null; } t.go(2); n++; if (t.w.inWall(t.u.x, t.u.y)) bad++; } ok('over walls, stopped or not, he never ends up inside one', !bad, bad, n); }

/* ---------- the other E, the dive ---------- */
{ const t = mk({ eWay: 1 }); t.s('e', 200); t.go(.05); const quick = t.u.x - X; t.go(.6); const a = t.u.x - X; ok('E dives to the cursor, at once and no further', quick > 60 && Math.abs(a - 200) < 15 && t.u.cd.e > 5, quick | 0, a | 0); t.u.cd.e = 0; t.put(t.u, X, Y); t.s('e', 900); t.go(.6); ok('and at most its length', Math.abs(t.u.x - X - t.K.eLen) < 15, t.u.x - X | 0); }
{ const t = mk({ eWay: 1 }); t.throwTo(300); lie(t); t.s('e', 300); t.go(.6); const c = t.n('bbcatch')[0]; ok('diving on a ball that lies there picks it up, no more than that', !t.ball() && c.how === 'pick' && !(t.u.bbHot > 0) && t.u.cd.e > 5, c && c.how); }
{ const t = mk({ eWay: 1 }); t.s('e', 400); t.go(.05); t.s('q', 400); t.go(.15); ok('he throws in the middle of a dive', !!t.ball()); }

/* ---------- the ult ---------- */
{ const t = mk(), a = t.foe(X + 250, Y + 150), b = t.foe(X + 600, Y - 120), c = t.foe(X + 400, Y - 500); t.throwTo(400); lie(t); const z = t.ball(), side = d => Math.sign(d.x - z.x), was = [side(a), side(b)], far = d => Math.hypot(d.x - z.x, d.y - z.y); t.s('r', 400); t.go(t.K.rDrop + t.K.rWait - .1); const early = lost(a) > 0; let air = 0; t.go(.8, () => { air = Math.max(air, a.up || 0); });
  ok('R holds, then throws everybody around the ball up and over it, together', !early && air > .3 && far(a) < 150 && far(b) < 150 && side(a) !== was[0] && side(b) !== was[1] && lost(a) > 0, far(a) | 0, far(b) | 0, air); ok('but nobody outside its ring', far(c) > 400); t.go(1); ok('the ball stays there', z.how === 'rest' && t.ball() === z, z.how); }
{ const t = mk(), a = t.foe(X + 200, Y); t.s('r', 900); t.go(1.4); ok('with the ball in his mitt it goes off at his feet', t.ball() && Math.abs(t.ball().x - X) < 80 && lost(a) > 0 && a.x < t.ball().x, a.x - X | 0); }
{ const t = at(140); t.go(.2); t.s('r', 0); t.go(t.K.rDrop + .05); ok('it stops a ball in the air too', t.ball().how === 'pull', t.ball().how); }

/* ---------- the same everywhere ---------- */
{ const run = (name, start, secs) => { const t = start(), z = t.ball(), far = { ...z, own: t.u }; let off = 0; t.go(secs, () => { if (!t.ball()) return 1; B.drift(far, t.K, 1 / 60); off = Math.max(off, Math.hypot(far.x - z.x, far.y - z.y, far.h - z.h)); }); ok('another player sees the same way of the ball: ' + name, off < 12, off); };
  run('called', () => { const t = mk(); t.throwTo(400); lie(t); t.s('q', 0, -350); t.go(.05); return t; }, 1.6); run('thrown', () => { const t = mk(); t.s('q', 400); t.go(.12); return t; }, 1); run('hit', () => at(75), .4); run('home run', () => at(140), .8); run('rocket', () => rocket(), 1); }
{ const t = mk({ leash: 700 }); t.throwTo(400); t.put(t.u, X - 500, Y); t.go(1.5); ok('too far from it, it comes home by itself', !t.ball()); }
{ const t = mk(); t.throwTo(400); t.u.dead = true; t.u.respawn = 5; t.go(.1); ok('when he dies the ball is gone', !t.ball()); }
