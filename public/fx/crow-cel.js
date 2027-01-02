'use strict';
/* Crow in style 2: her basic attack, her Q and the dust of her E. Everything flat is drawn (crowshots.js, crow.js, crowq.js and crowroll.js in people/Cameron/drawn, which say what each sheet is and which clips it follows), this file plays it at the right place.
   The show events of her Q and E that it draws are listed at the top of public/crow/q.js and e.js. Their sounds stay in fx/crow-q.js and crow-e.js.
   The empty shells are bodies in the room, made with the tools of stone.js: they tumble out of the gun, bounce, lie on the street for a moment and sink into it. How a style file works: restyle.js */
(window.Restyle ||= {})['crow-cel'] = D => {
const { env } = D, { spin, ONE } = env.stone, BLUE = '#3f8cff', HOT = '#ff5a1e', GOLD = '#ffb81f', WAY = 500 /* how long the drawing of the trail is */, FLASHES = ['crowfla', 'crowflb', 'crowflc'], HITS = ['crowhita', 'crowhitb', 'crowhitc' /* a small one, for minions */];
/* two strong sets of drawings for Q: reddish orange for the quick shots, blue for her first Q and for the gun made of light in her left hand. Without Q her basic attack is plain and small, yellow and pale blue (CALM) */
const TINT = { blue: ['crow', BLUE], hot: ['crowp', HOT], gold: ['crowy', GOLD], ghost: ['crowb', BLUE] }, CALM = { gold: 1, ghost: 1 }, as = (name, tint) => name.replace('crow', TINT[tint][0]), fired = new Map() /* champion: what her last bullet came out of, and when it was last seen */;
env.drawnFor('crow', [...[...FLASHES, ...HITS, 'crowbolt', 'crowtrail'].flatMap(n => ['blue', 'hot'].map(t => as(n, t))), ...['crowfl', 'crowbolt', 'crowtrail', 'crowhit'].flatMap(n => Object.keys(CALM).map(t => as(n, t))), 'crowsmoke', 'crowwisp', 'crowqbolt', 'crowqhit', 'crowqarc', 'crowqring', 'crowpush', 'crowskid', 'crowwhirl'], { style: 'cel' }); env.stone.ask();
const show = (name, o) => env.drawn({ name, quick: 1, dx: 1, dy: 0, ...o }), rnd = (a, b) => a + Math.random() * (b - a), pos = t => (env.POS && env.POS(t)) || [t.x, t.y];
/* a spot on her gun, as it was in the last picture. Without one (she is not on the screen yet) about where it would be */
const gun = (u, k, dx, dy, two) => { const [x, y] = pos(u), s = env.ST.get(u.id), p = s && s.tips && s.tips[Crow.six(u) ? { muzzle: 'six', barrel: 'six', breech: 'sixload' }[k] + (two ? '2' : '') : k]; return p && Math.hypot(p[0] - x, p[1] - y) < 220 ? p.slice() : k === 'muzzle' ? [x + dx * 105, y + dy * 105, 105] : [x + dx * 30 - dy * 8, y + dy * 30 + dx * 8, 105]; };

/* ---------- shells ---------- */
/* a tube along z: flat sides, a wider rim at its foot, a dark mouth */
const LONG = 11, TUBE = (() => { const S = [], side = (r, z0, z1, n = 8) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, c = [Math.cos(a) * r, Math.sin(a) * r], d = [Math.cos(b) * r, Math.sin(b) * r]; S.push({ P: [[...c, z0], [...d, z0], [...d, z1], [...c, z1]], n: [Math.cos(m), Math.sin(m), 0] }); } }, lid = (r, z, up, dark, n = 8) => S.push({ P: Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r, z]), n: [0, 0, up], cut: dark });
  side(4.9, -LONG, -LONG + 2.6); lid(4.9, -LONG, -1, 0); lid(4.9, -LONG + 2.6, 1, 0); side(3.9, -LONG + 2.6, LONG); lid(3.9, LONG, 1, 1); return S; })();
let shells = [], later = [], leg = 0, flights = [];
/* each color counts for itself, or with both guns out one of them would always show the same drawing */
const count = {}, next = (what, of) => (count[what] = ((count[what] ?? -1) + 1) % of);
const wait = (t, f) => later.push({ t, f });
function eject(u, dx, dy) {
  const [x, y, z] = gun(u, 'breech', dx, dy), side = 1, back = rnd(40, 90), out = rnd(120, 170);
  /* out over her right arm, a bit back */
  const q = { x, y, z, vx: dy * out * side - dx * back, vy: -dx * out * side - dy * back, vz: rnd(330, 400), roll: rnd(15, 21), axis: [-dx, -dy, rnd(-.5, .5)], turn: spin([dx, dy, 0], 1.57), t: 0, due: 0, down: 0 }; shells.push(q); if (shells.length > 40) shells.shift();
  show('crowwisp', { x, y, z, size: .9, at: () => ({ x: q.x, y: q.y, z: q.z + 4 }) }); }
/* lying: along the street, whichever way it came down */
const flat = a => spin([-Math.sin(a), Math.cos(a), 0], 1.57);
function roll(q, dt) {
  q.t += dt;
  if (!q.down) { q.vz -= 1700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (q.z < 6 && q.vz < 0) { q.z = 6; if (q.vz < -190) { q.vz *= -.36; q.vx *= .62; q.vy *= .62; q.roll *= -.7; } else { q.down = q.t; q.z = 5; q.turn = flat(Math.atan2(q.vy, q.vx) + 1.57 + rnd(-.5, .5)); } } }
  q.due += dt; while (q.due > .04) { q.due -= .04; if (!q.down) q.turn = spin(q.axis, q.roll * .04, q.turn); } // turns 25 times a second, like the drawings
  const sink = q.down ? (q.t - q.down - 1.3) / .2 : 0; if (sink >= 1) return false;
  env.stone.put(TUBE, { x: q.x, y: q.y, z: q.z - Math.max(0, Math.ceil(sink * 4) / 4) * 11, turn: q.turn, paint: 'brass', size: 1.15 }); return true; }

/* ---------- what both of her shots share ---------- */
/* the gun goes off: flash, light, smoke that leans away from her, and the empty shell */
function bang(u, [x, y, z], dx, dy, size, tint) {
  const calm = CALM[tint], name = calm ? 'crowfl' : FLASHES[next('flash' + tint, 3)]; show(as(name, tint), { x, y, z, dx, dy, turn: 1, near: 50, size }); env.light({ x: x + dx * 30, y: y + dy * 30, z: 90, r: calm ? 200 : 330, color: TINT[tint][1], power: calm ? .6 : 1.3 });
  /* the gun of light leaves wisps, and a plain shot has no smoke */
  if (tint === 'hot') wait(.06, () => show('crowsmoke', { x, y, z: z - 6, dx: dx < 0 ? -1 : 1, size: .6, near: 20 }));
  if (tint !== 'hot' /* a revolver keeps its shells */ && u && typeof u === 'object' && !Crow.six(u)) wait(.1, () => eject(u, dx, dy)); }
/* what flies, from q.gun to q.end, wherever that is by now. long: how long its drawing is. It is never longer than its way */
function flies(q, name, long, size = 1) { const [x, y, z] = q.gun; q.on = true; q.end = q.gun; show(name, { x, y, z, dx: q.dx, dy: q.dy, turn: 1, near: 30, stays: () => q.on, at: () => { if (env.NOW - q.last > .05) return false; const b = D.along(q.dx, q.dy), k = D.clamp(Math.hypot(q.end[0] - x, q.end[1] - y) / long, .25, 1); return { x: q.end[0], y: q.end[1], z: q.end[2], b: { u: b.u.map(v => v * k * size), v: b.v.map(v => v * size), dry: true } }; } }); }
/* the shot itself flies on the street: lift it to a line from the gun to the chest of whoever it is for */
function goOn(q, s) { q.last = env.NOW; const [tx, ty] = s.f ? pos(s.f) : q.C, left = s.f ? Math.hypot(tx - q.C[0], ty - q.C[1]) : 0, k = D.clamp(1 - left / q.long, 0, 1), [x, y, z] = q.gun; q.end = [x + (tx - x) * k, y + (ty - y) * k, z + (88 - z) * k]; }
const far = (q, s) => Math.max(60, s.f ? Math.hypot(pos(s.f)[0] - q.gun[0], pos(s.f)[1] - q.gun[1]) : q.far || 400);
/* what hangs where it flew: a drawing that is WAY long, laid from one end to the other */
function hangs(q, name, flip = 1) { q.on = false; if (!q.gun) return; const [x, y, z] = q.gun, [X, Y, Z] = q.end, l = Math.hypot(X - x, Y - y); if (l < 60) return; const b = D.along((X - x) / l, (Y - y) / l), o = { x: (x + X) / 2, y: (y + Y) / 2, z: (z + Z) / 2, b: { u: b.u.map(v => v * l / WAY), v: b.v.map(v => v * flip * D.clamp(l / WAY * 1.3, .45, 1)), dry: true } }; show(name, { ...o, at: () => o }); }

/* ---------- Q ---------- */
/* one stretch of its way. The first leaves the gun, every other one leaves the body it struck, through a ring that opens toward the next */
function stretch(e, u) {
  const t = e.s === 'crowqhop' ? e.t : null, l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, dx = (e.x2 - e.x) / l, dy = (e.y2 - e.y) / l, first = e.s === 'crowq', g = first ? gun(u, 'muzzle', dx, dy) : [e.x, e.y, 88];
  const q = { dx, dy, gun: g, t, to: [e.x2, e.y2], run: 0, d: Math.max(.03, e.d), flip: leg++ % 2 ? -1 : 1, last: env.NOW }, [x, y, z] = g;
  if (first) bang(u, g, dx, dy, 1.05, 'blue'); show('crowqring', { x, y, z, dx, dy, turn: 1, near: 90, size: first ? .5 : .68 }); flies(q, 'crowqbolt', 190, 1.1); flights.push(q); }
function fly(q, dt) { q.run += dt; q.last = env.NOW; if (q.t) q.to = pos(q.t); const k = Math.min(1, q.run / q.d), [x, y, z] = q.gun; q.end = [x + (q.to[0] - x) * k, y + (q.to[1] - y) * k, z + (88 - z) * k]; if (k < 1) return true; hangs(q, 'crowqarc', q.flip); return false; }

return {
  shot: {
    auto(q, s) {
      if (s.big && env.crowLast) return env.crowLast.fly(q, s, gun); // the special bullet of her R draws itself (fx/crow-r.js)
      const u = s.by;
      if (!q.gun) {
        const small = u && u.crPT > 0; // the pistol of her second Q: the same drawings, smaller
        q.gun = u && typeof u === 'object' ? gun(u, small ? 'barrel' : 'muzzle', q.dx, q.dy, s.two /* out of her left hand, the new R */) : [q.x, q.y, 100]; q.long = far(q, s); q.tint = s.two ? small ? 'blue' : 'ghost' : small ? 'hot' : 'gold';
        bang(u, q.gun, q.dx, q.dy, (small ? .74 : 1) * (s.two ? .9 : 1), q.tint); flies(q, as('crowbolt', q.tint), small ? 170 : 140, small ? .9 : 1); }
      goOn(q, s); if (u) fired.set(u.id + (s.two ? '2' : ''), { tint: q.tint, t: env.NOW }); }
  },
  gone: { auto(q) { if (q.last6) env.crowLast.gone(q); else hangs(q, as('crowtrail', q.tint || 'gold')); } },
  basic: {
    loose() {}, // all of it starts with the bullet, which knows where it is going
    hit(u, t, e) { if (env.crowLast && env.crowLast.takes(t)) return; const [x, y] = pos(t), [X, Y] = pos(u), l = Math.hypot(x - X, y - Y) || 1, dx = (x - X) / l, dy = (y - Y) / l, r = Math.min(t.r || 40, 60) * .4, two = e && e.two, f = fired.get(u.id + (two ? '2' : '')), q = u.crPT > 0, tint = f && env.NOW - f.t < .15 ? f.tint : two ? q ? 'blue' : 'ghost' : q ? 'hot' : 'gold', calm = CALM[tint], small = t.kind === 'minion', name = calm ? 'crowhit' : HITS[small ? 2 : e && e.crit ? 1 : next('hit' + tint, 2)]; show(as(name, tint), { x: x + dx * r, y: y + dy * r, z: small ? 55 : 88, dx, dy, turn: 1, near: 130, size: (e && e.crit ? calm ? 1.35 : 1.25 : calm ? 1 : .9) * (small ? calm ? .75 : .9 : 1) }); env.light({ x, y, z: 80, r: calm ? 170 : 260, color: TINT[tint][1], power: calm ? .4 : .8 }); }
  },
  show: {
    crowq: stretch, crowqhop: stretch,
    /* the crown stands at their feet and leans the way the bullet went. It is larger for each one the bullet has killed before, like the damage */
    crowqhit(e) { const t = e.t, [x, y] = t ? pos(t) : [e.x, e.y], big = (t && t.kind === 'minion' ? .68 : .9) * (1 + .14 * Math.min(3, e.hard || 0)); show('crowqhit', { x: x + (e.dx || 0) * 20, y: y + (e.dy || 0) * 20, stand: 1, dx: (e.dx || 0) < 0 ? -1 : 1, near: 60, size: big }); env.light({ x, y, z: 90, r: 320, color: BLUE, power: 1.2 }); },
    /* dust where she pushes off, thin arcs over her while she turns, and the long skid where she comes down */
    croweroll(e, u) { const [x, y] = pos(u), l = Math.hypot(e.dx, e.dy) || 1, dx = e.dx / l, dy = e.dy / l, side = dx < 0 ? -1 : 1, d = e.d || .4, small = e.r != null && e.r < 90;
      show('crowpush', { x: x - dx * 20, y: y - dy * 20, stand: 1, dx: -side, size: .92 });
      if (!small) wait(d * .22, () => show('crowwhirl', { x, y, z: 62, dx: side, size: .72, near: 50, at: () => { const [X, Y] = pos(u); return u.dead ? false : { x: X, y: Y, z: 62 }; } }));
      wait(d * .86, () => { if (u.dead) return; const [X, Y] = pos(u); show('crowskid', { x: X + dx * 40, y: Y + dy * 40, stand: 1, near: 50, dx: side, size: .82 }); }); }
  },
  step(dt) { later = later.filter(q => (q.t -= dt) > 0 || (q.f(), false)); flights = flights.filter(q => fly(q, dt)); shells = shells.filter(q => roll(q, dt)); },
  clear() { shells = []; flights = []; later = []; fired.clear(); }
}; };
