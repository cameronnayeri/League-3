/* Fungo's kit as picked on 2027-01-01 (public/beebo.js): toss, crack, call, home run, slide, ult, Two hits */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000;
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  Object.assign(u.rank, { q: 1, w: 1, e: 1, r: 1 }); u.level = 6; set = { bomb: 0, hOn: 0, eWay: 2, lNear: 300, lFar: 1400, ...set }; /* the kit of January 1, a switch away now: the ball he calls back, the home run, the free slide */ for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = [], foes = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const d of foes) d.low = Math.min(d.low, d.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f && f(i / 60)) return i / 60; } return null; };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; foes.push(d); return d; };
  const s = (k, dx = 300, dy = 0) => w.send('me', { k, x: u.x + dx, y: u.y + dy }), ball = () => w.zones.find(z => z.k === 'bbbomb' && !z.done);
  const t = { w, u, go, foe, put, s, ball, K: u.def.kit, n: s => shows.filter(e => e.s === s) };
  /* hold W, toss, let go: the crack. hold: how long wound up before the toss */
  t.crack = (dx, dy = 0, hold = .7) => { s('w', dx, dy); go(hold); s('q', dx, dy); go(.3); s('w', dx, dy); go(.12); return ball(); };
  /* the same, but he lets it come down first: off the street it is a flat line */
  t.drive = (dx, dy = 0, hold = .2) => { s('w', dx, dy); go(hold); s('q', dx, dy); go(3, () => ball() && ball().how === 'rest'); go(.5 - Math.min(.45, hold)); s('w', dx, dy); go(.12); return ball(); };
  t.lie = () => go(3, () => ball() && ball().how === 'rest');
  return t;
};
const lost = d => HP - d.low;

/* ---------- the toss ---------- */
{ const t = mk(); t.s('q', 900); t.go(.15); const z = t.ball(), near = z && Math.hypot(z.x - t.u.x, z.y - t.u.y); t.go(1.2); ok('Q is a short toss in front of him, and it drops back into his mitt', z && near < 150 && !t.ball() && t.n('bbcatch').length === 1, near); ok('then he can toss again after a moment', t.u.cd.q > .2 && t.u.cd.q <= 1, t.u.cd.q); }
/* ---------- the crack ---------- */
{ const t = mk(), a = t.foe(X + 350, Y), b = t.foe(X + 800, Y), z = t.crack(800); let top = 0; t.go(2, () => { top = Math.max(top, z.h); return z.on; }); const at = z.x - X;
  ok('a ball hit in the air flies in an arc and comes down at the cursor', top > 150 && Math.abs(at - 800) < 60 && Math.abs(z.y - Y) < 30, top | 0, at | 0);
  ok('it flies over who is in between and hits who is where it lands', lost(a) === 0 && lost(b) > 0, lost(a) | 0, lost(b) | 0); t.lie(); ok('then it lies near there', z.how === 'rest' && Math.abs(z.x - X - 800) < 260, z.x - X | 0); }
{ const far = [0, 1].map(full => { const t = mk(); let z; if (full) z = t.crack(2000); else { t.s('q', 2000); t.go(.25); t.s('w', 2000); t.s('w', 2000); t.go(.12); z = t.ball(); } t.go(2, () => z.on); return z.x - X; }); ok('it goes no further than the wind up reaches: a tap a short way, wound up far', far[0] > 250 && far[0] < 600 && far[1] > far[0] + 700, far.map(v => v | 0).join()); }
{ const t = mk(), z = t.crack(-700, 0); t.go(2, () => z.on); ok('the cursor aims it', Math.abs(z.y - Y) < 30 && Math.abs(X - z.x - 700) < 60, z.x - X | 0, z.y - Y | 0); }
{ const t = mk(), a = t.foe(X + 300, Y), b = t.foe(X + 700, Y), z = t.drive(900, 0, .45), x = [a.x, b.x]; let top = 0; t.go(2, () => { top = Math.max(top, z.h); return z.how === 'rest'; });
  ok('a ball on the street is a flat line', top < 60 && z.how === 'rest' && z.x - X > 500, top | 0, z.x - X | 0);
  ok('it hits everybody on the way and pushes nobody', lost(a) > 0 && lost(b) > 0 && Math.abs(a.x - x[0]) < 3 && Math.abs(b.x - x[1]) < 3, lost(a) | 0, lost(b) | 0); }
/* ---------- the call and the home run ---------- */
{ const t = mk(), a = t.foe(X + 500, Y); t.drive(900, 0, .45); t.lie(); const h1 = lost(a); t.s('q', 0); t.go(1.2); ok('Q again calls it back through them, and he has it', lost(a) > h1 && !t.ball() && t.n('bbcatch').length === 1, lost(a) - h1 | 0); ok('a called ball hits softer than the crack', lost(a) - h1 < h1, h1 | 0); }
const round = (pre, set) => { const t = mk(set); pre && pre(t); if (!set) t.foe(X + 450, Y + 20); t.crack(900); t.lie(); t.s('w', 900); t.go(.65); t.s('q', 0); t.go(2, () => { const z = t.ball(); return z.how === 'back' && !(z.hold > 0) && Math.hypot(z.x - t.u.x, z.y - t.u.y) < 330; }); t.s('w', 900); t.go(.3, () => t.n('bbrocket').length); return t; };
{ let a; const t = round(t => { a = t.foe(X + 600, Y); }), was = lost(a); t.go(1.5);
  ok('a called ball that meets the bat is the home run, and it blows up at the end', t.n('bbrocket').length === 1 && t.n('bbboom').length === 1 && lost(a) > was);
  ok('that ends the round: no ball, and Q waits for a new one', !t.ball() && t.u.cd.q > 3, t.u.cd.q); t.s('q', 300); t.go(.3); ok('no toss before that', !t.ball()); t.go(8.2); t.s('q', 300); t.go(.2); ok('and a toss after it', !!t.ball()); }
/* ---------- the slide ---------- */
{ const t = mk(); t.s('e', 500); t.go(.5); const one = t.u.x - X; t.s('e', 500); t.go(.5); const two = t.u.x - X; t.s('e', 500); t.go(.5);
  ok('E is a short slide, twice, and then it waits', one > 180 && one < 320 && two > one + 180 && t.u.x - X < two + 120 && t.u.cd.e > 0, one | 0, two | 0, t.u.x - X | 0); }
{ const t = mk(), a = t.foe(X + 700, Y); t.s('w', 900); t.go(.7); t.s('e', 900); t.go(.03); t.s('q', 2500); t.go(.1); t.s('w', 2500); t.go(.15); const z = t.ball(); t.go(2, () => z.on); const s = mk(), zs = s.crack(2500); s.go(2, () => zs.on);
  ok('he tosses and swings in the middle of a slide, and the ball goes further for it', z && z.x - X > zs.x - X + 100, z && z.x - X | 0, zs.x - X | 0); }
{ const t = mk(), a = t.foe(X + 500, Y + 260); t.crack(1000); t.lie(); t.put(t.u, X, Y + 520); t.s('q', 0); t.go(1.2); ok('the ball comes back to where he is now, so moving bends its way', lost(a) > 0, lost(a) | 0); }
/* ---------- the ult ---------- */
{ const t = mk(); t.crack(900); t.lie(); const z = t.ball(), a = t.foe(z.x - 100, Y), side = Math.sign(a.x - z.x); t.s('r'); t.go(1.6); ok('R throws whoever stands around the ball to its other side, stunned', Math.sign(a.x - z.x) === -side && lost(a) > 0, a.x - z.x | 0); ok('and the ball lies there after it', t.ball() && t.ball().how === 'rest'); }
{ const t = mk(); t.crack(1200); const z = t.ball(), x0 = z.x; t.s('r'); t.go(.3); const moved = z.x - x0, a = t.foe(z.x + 780, Y), b = t.foe(x0, Y + 60); let at = null; t.go(1, () => { if (t.n('bbpull').length && at == null) at = z.x; return at != null; });
  ok('R on a flying ball does not stop it: the ring goes with it and snaps where the ball is then', moved > 200 && at != null && at - x0 > 500 && t.ball() === z, moved | 0, at - x0 | 0); t.go(.8); ok('who is there then is thrown, who was where it started is not', lost(a) > 0 && lost(b) === 0, lost(a) | 0, lost(b) | 0); }
{ const t = mk(), a = t.foe(X + 100, Y + 80); t.crack(500, 0, 0); t.lie(); t.s('q', 0); t.go(.14); t.s('r'); t.go(1.2); ok('he catches it before the count is over: it snaps around him', t.n('bbpull').length === 1 && !t.ball() && lost(a) > 0, lost(a) | 0); }
{ const t = mk(), a = t.foe(X + 150, Y); t.s('r'); t.go(1.5); ok('with the ball in his mitt the ult is at his feet', t.n('bbpull').length === 1 && lost(a) > 0); }
/* ---------- Two hits ---------- */
{ const t = mk(), a = t.foe(X + 120, Y); t.crack(900, 0, .7); t.go(.3); ok('ball and bat on one champion at once: Two hits', t.n('bbtwo').length === 1, t.n('bbmark').length); t.go(.5); t.put(a, t.u.x + 100, Y); t.go(.05); const n = lost(a); t.s('w', 900); t.s('w', 900); t.go(.3); ok('not on them again right away', t.n('bbtwo').length === 1 && lost(a) > n); }
/* the arc goes over a wall: look for a wall between him and a free spot, wind up, and see where the ball lies */
{ const t0 = mk(), W = t0.w; let over = 0, n = 0;
  for (let a = 0; a < 6.28 && n < 6; a += .2) { const dx = Math.cos(a), dy = Math.sin(a); let wallAt = 0, free = 0;
    for (let d = 150; d <= 1200; d += 25) { const inw = W.inWall(X + dx * d, Y + dy * d); if (inw && !wallAt) wallAt = d; if (wallAt && !inw && d > wallAt + 120) { free = d; break; } }
    if (!free || free - wallAt > 500) continue; n++; const t = mk(); t.crack(dx * (free + 60), dy * (free + 60)); t.go(3); const z = t.ball(); if (z && Math.hypot(z.x - X, z.y - Y) > free - 40 && !t.w.inWall(z.x, z.y)) over++; }
  ok('wound up, a ball hit in the air goes over a wall and lies on the other side', n > 0 && over === n, over, n); }
{ const t = round(null, {}); const z = t.ball(); ok('a called ball that met nobody is still hit, but it is no home run and he keeps the ball', !t.n('bbrocket').length && z && z.how === 'shot', z && z.how); }
{ const t = mk(), a = t.foe(X + 600, Y); t.crack(600); t.lie(); ok('the ball alone only marks', t.n('bbmark').length === 1 && !t.n('bbtwo').length); t.put(t.u, a.x - 90, Y); t.go(.05); t.s('w', 900); t.s('w', 900); t.go(.3); ok('the bat on them after it pays', t.n('bbtwo').length === 1); }
