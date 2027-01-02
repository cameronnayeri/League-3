/* Fungo's bomb, from 2027-01-02: the top of the toss and the wind up decide how far, it blows up, E dashes to it */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130, X = -500, HP = 90000;
const mk = (set = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'beebo');
  w.rules.firstWave = w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9; for (const b of w.units) if (b.kind === 'building') b.range = 0;
  Object.assign(u.rank, { q: 1, w: 1, e: 1, r: 1 }); u.level = 6; for (const id in set) w.set('CHAMPS.beebo.kit.' + id, set[id]);
  const put = (c, x, y) => { c.x = c.px = x; c.y = c.py = y; }, shows = [], foes = []; put(u, X, Y); u.fx = 1; u.fy = 0; w.tick();
  const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const d of foes) d.low = Math.min(d.low, d.hp); shows.push(...w.events.filter(e => e.k === 'show')); if (f && f(i / 60)) return i / 60; } return null; };
  const foe = (x, y) => { const d = w.hack.dummy(x, y, 'clobber'); d.post = null; go(.05); d.max = d.hp = HP; d.regen = 0; put(d, x, y); d.low = HP; foes.push(d); return d; };
  const s = (k, dx = 300, dy = 0) => w.send('me', { k, x: u.x + dx, y: u.y + dy }), ball = () => w.zones.find(z => z.k === 'bbbomb' && !z.done);
  const t = { w, u, go, foe, put, s, ball, K: u.def.kit, n: s => shows.filter(e => e.s === s) };
  /* hold W, toss, let go: the crack. hold: how long wound up before the toss */
  t.crack = (dx, dy = 0, hold = .9, wait = .3) => { if (hold > 0) { s('w', dx, dy); go(hold); } s('q', dx, dy); go(wait); if (!(hold > 0)) s('w', dx, dy); s('w', dx, dy); go(.12); return ball(); };
  /* the same, but he lets it come down first: off the street it is a flat line */
  t.drive = (dx, dy = 0, hold = .2) => { s('w', dx, dy); go(hold); s('q', dx, dy); go(3, () => ball() && ball().how === 'rest'); go(.5 - Math.min(.45, hold)); s('w', dx, dy); go(.12); return ball(); };
  t.lie = () => go(3, () => ball() && ball().how === 'rest');
  return t;
};
const lost = d => HP - d.low;
/* when is the ball at the top of the toss? */
const TOP = (() => { const t = mk(); t.s('q', 300); let at = 0, top = 0; t.go(1, s => { const z = t.ball(); if (z && z.h > top) { top = z.h; at = s; } }); return at; })();
const reach = (hold, wait) => { const t = mk(), z = t.crack(900, 0, hold, wait); t.go(3, () => z.on || z.done); return z.x - X; };
{ const top = reach(.9, TOP - .08), early = reach(.9, TOP - .22), late = reach(.9, TOP + .1), tap = reach(0, TOP - .08);
  ok('met at the top of the toss it goes much further than met early or late', top > 1300 && early < top * .75 && late < top * .8, top | 0, early | 0, late | 0, TOP);
  ok('and the wind up counts as much: a tap at the top goes a third as far', tap < top * .4, tap | 0, top | 0); }
{ const t = mk(), z = t.crack(200, 0, .9, TOP - .08); t.go(3, () => z.on || z.done); ok('it does not land on the cursor', z.x - X > 900, z.x - X | 0); }
{ const t = mk(), z = t.crack(-900, 0, .9, TOP - .08); t.go(3, () => z.on || z.done); ok('the cursor still gives the way', Math.abs(z.y - Y) < 60 && X - z.x > 900, z.x - X | 0, z.y - Y | 0); }
/* ---------- a bomb ---------- */
{ const t = mk(), z = t.crack(900, 0, .9, TOP - .08); t.go(3, () => z.how === 'rest'); const a = t.foe(z.x + 100, z.y); t.go(.5); const still = !!t.ball() && !lost(a); t.go(1.4);
  ok('it lies a moment, then it blows up and hurts who is near', still && !t.ball() && lost(a) > 0 && t.n('bbboom').length === 1, still, lost(a) | 0); ok('and Q waits for a new one', t.u.cd.q > 2, t.u.cd.q); }
{ const t = mk(), probe = reach(.9, TOP - .08), a = t.foe(X + probe, Y), z = t.crack(900, 0, .9, TOP - .08); t.go(3, () => z.done); ok('coming down on a champion it blows up at once', z.done && lost(a) > 0 && !(z.fuse > 0), lost(a) | 0); }
{ const t = mk(), z = t.crack(900, 0, .9, TOP - .08); t.go(.25); const a = t.foe(z.x + 60, z.y); t.s('q', 0); t.go(.1); ok('Q again blows it up where it is, in the air too', z.done && t.n('bbboom').length === 1 && lost(a) > 0 && !t.n('bbcall').length, z.how, lost(a) | 0); }
{ const g = [0, 1].map(full => { const t = mk(); if (full) { t.s('w', 900); t.go(.9); } t.s('q', 900); t.go(.1); t.put(t.u, X - 600, Y); t.go(3, () => t.ball() && t.ball().how === 'rest'); const z = t.ball(); t.put(t.u, z.x - 120, z.y); t.go(.05); if (!full) t.s('w', 900); t.s('w', 900); t.go(.15); const x0 = z.x; t.go(3, () => z.how === 'rest' || z.done); return z.x - x0; });
  const top = reach(.9, TOP - .08); ok('off the street it is a flat line that always goes the same: most of the way', g[1] > 800 && g[1] < top * .75 && g[0] < g[1] * .5, g[0] | 0, g[1] | 0, top | 0); }
{ const a = reach(.9, TOP - .08), b = reach(.9, TOP - .12), c = reach(.9, TOP - .05), d = reach(.9, TOP - .18); ok('the perfect hit is a small window at the top, the same every time inside it', Math.abs(b - c) < 40 && b > d * 1.3 && b > 1600, a | 0, b | 0, c | 0, d | 0); }
{ const t = mk(); t.s('q', 300); t.go(.1); t.put(t.u, X - 600, Y); t.go(1.5); const z = t.ball(); t.go(3); const lies = t.ball() === z && z.how === 'rest'; t.s('q', 0); t.go(1.5); ok('a toss he let drop is no bomb: it lies there, and Q brings it back', lies && !t.ball() && !t.n('bbboom').length, lies); }
/* ---------- the dash ---------- */
{ const t = mk(); t.s('e', 900); t.go(.6); ok('E is a short dash', t.u.x - X > 180 && t.u.x - X < 330, t.u.x - X | 0); }
{ const t = mk({ bFuse: 4 }), z = t.crack(900, 0, 0, TOP - .2); t.go(3, () => z.how === 'rest'); const d = Math.hypot(z.x - X, z.y - Y); t.w.send('me', { k: 'e', x: z.x + 30, y: z.y }); t.go(1); const left = Math.hypot(z.x - t.u.x, z.y - t.u.y);
  ok('aimed at the bomb it goes further, to the bomb', d > 250 && left < 110, d | 0, left | 0);
  t.s('w', 600); t.go(.5); t.s('w', 600); t.go(.3); ok('and there he bats it on', Math.hypot(z.x - t.u.x, z.y - t.u.y) > 250 || z.done, z.how); }
{ const t = mk({ bFuse: 4 }), z = t.crack(900, 0, 0, TOP - .2); t.go(3, () => z.how === 'rest'); t.s('w', 900); t.go(.1); t.w.send('me', { k: 'e', x: z.x, y: z.y }); t.go(.3); ok('he winds up in the middle of the dash', !!t.u.bbC && t.u.bbC.t > .3, t.u.bbC && t.u.bbC.t); }
/* ---------- the ult ---------- */
{ const t = mk(), z = t.crack(900, 0, .9, TOP - .08); t.go(3, () => z.how === 'rest'); const a = t.foe(z.x - 100, Y), side = Math.sign(a.x - z.x); t.s('r'); t.go(1.2); ok('R on the lying bomb throws them over it, and it has not blown up yet', Math.sign(a.x - z.x) === -side && t.n('bbpull').length === 1, a.x - z.x | 0); t.go(3); ok('then it does', !t.ball() && t.n('bbboom').length === 1); }
