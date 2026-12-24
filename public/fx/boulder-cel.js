'use strict';
/* Boulder in style 2. The stone is stone.js: hard corners, four flat tones, darker than the dust, and it breaks into its own pieces. The dust is drawn (people/Cameron/drawn/boulder.js).
   Stone never dissolves: it flies, lands, lies there and sinks. Only the dust gets eaten away. After Cameron's picks of December 24 (numbers of the rock references page): 3 and 4 the rolling rock and its heaps,
   16 how it bursts, 7, 11 and 14 the wall coming up, 15 its cracks and the explosion, 18 dark blocks over light dust, 20 E, 21 R, 23 the red boulder. How a style file works: restyle.js */
(window.Restyle ||= {})['boulder-cel'] = D => {
const { env } = D, stone = env.stone, { rock, slab, pieces, spin, dice, apply, ONE } = stone, between = (a, b) => a + Math.random() * (b - a), any = L => L[Math.floor(Math.random() * L.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FLAT = { u: [1, 0, 0], v: [0, 1 / .829, 0] };
const NAMES = ['bolheap', 'bolburst', 'bolball'], RED = '#ff7a22';
/* everything is made once, when it is needed first */
const once = f => { let v; return () => v ??= f(); };
const ROCKS = once(() => [3, 8, 14].map(rock)), BROKEN = once(() => ROCKS().map((B, i) => pieces(B, 15, i))), CRUST = once(() => pieces(ROCKS()[1], 17, 5)), BITS = once(() => [1, 2, 3].flatMap(i => pieces(slab(1.5, 1, 1.5, i), 6, i)).map(p => ({ ...p, sides: p.sides.map(s => ({ ...s, P: s.P.map(q => q.map(v => v / p.size)), chip: null })) })));

/* ---------- dust and stones ---------- */
const heap = (x, y, big, size = 1) => env.drawn({ name: 'bolheap', big, stand: 1, quick: 1, x, y, dx: 1, dy: 0, size });
const burst = (x, y, dx, dy, size = 1, z = 0) => env.drawn({ name: 'bolburst', stand: 1, quick: 1, x, y, z, dx, dy, size });
/* dust all round, flat on the street, so nobody is under it. r: how far it reaches */
const ball = (x, y, r, big = 0) => env.drawn({ name: 'bolball', big, x, y, z: 5, dx: 1, dy: 0, size: r / 100, at: () => ({ x, y, z: 5, b: FLAT }) });
/* n stones knocked loose: one big, a few middle ones, the rest small */
function stones(x, y, n, { dx = 0, dy = 0, wide = 1, speed = 330, up = 420, size = 17, z = 30, r = 0, paint = 'rubble', lies = .45 } = {}) { for (let i = 0; i < n; i++) { const p = any(BITS()), k = i ? i < n * .4 ? between(.5, .7) : between(.22, .4) : 1, a = dx || dy ? Math.atan2(dy, dx) + between(-wide, wide) : (i + Math.random()) / n * 6.2832, v = speed * between(.45, 1.1) * (1.25 - .5 * k); stone.throwOut({ sides: p.sides, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * between(.5, 1.1), size: size * k, r: .8, paint, cool: paint === 'rubble' ? 0 : .2, lies: lies * between(.6, 1.3) }); } }
/* a body comes apart into its own pieces. out: how fast they go, at x, y, z with the turn and size it had */
function shatter(P, { x, y, z, turn, size, out, up, paint = 'rubble', dx = 0, dy = 0, lies = .6, less = 1 }) { // less: how much smaller the small ones are than what they came from
  P.forEach((p, i) => { const q = apply(turn || ONE, p.at).map(v => v * size), l = Math.hypot(q[0], q[1]) || 1, v = out * between(.6, 1.2) * (1.15 - .5 * p.size); stone.throwOut({ sides: p.sides, x: x + q[0], y: y + q[1], z: z + q[2], turn, vx: q[0] / l * v + dx, vy: q[1] / l * v + dy, vz: up * between(.5, 1.2), roll: out / 45 * between(.5, 1.3), size: size * (i % 4 ? less * between(.6, 1) : Math.min(1, less * 1.5)), r: p.size, paint, cool: paint === 'rubble' ? 0 : .2, lies: lies * between(.6, 1.3) }); }); }

/* ---------- Q: the rock ---------- */
const LOSE = [6, 10, 3, 12, 8, 5], left = (P, n) => P.filter((p, i) => { const k = LOSE.indexOf(i); return k < 0 || k >= n; }); // which pieces a boulder loses in its last second, one after the other
let rocks = new Map(), walls = new Map(), picture = 0;
const FXG = id => window.FX.get(id), ending = (left, most = 9) => { const d = Math.min(FXG('bo.end'), most); return d > 0 ? clamp(1 - left / d, 0, 1) : 0; };
function rolling(q, s) {
  const [x, y] = q.C, r = s.w, m = q.m ||= { n: (s.id || s.sid || 0) % 3, turn: spin([1, .4, .2], between(0, 6)), gone: 0, due: 0, roll: 0, side: 1, x, y, dx: q.dx, dy: q.dy, lost: 0, heaps: 0 };
  rocks.set(s, m); m.seen = picture; const d = Math.hypot(x - m.x, y - m.y); m.x = x; m.y = y; m.r = r; m.red = s.red;
  if (d < 500) { m.gone += d; m.roll += d / (r * .95); }
  /* a new way: dust and stones off the spot where it turned */
  if (m.dx * q.dx + m.dy * q.dy < .92) { const bx = q.dx - m.dx, by = q.dy - m.dy, l = Math.hypot(bx, by) || 1; burst(x - bx / l * r * .5, y - by / l * r * .5, q.dx, q.dy, r / 75); stones(x - bx / l * r * .6, y - by / l * r * .6, 5, { dx: bx, dy: by, size: 19, z: r * .6 }); m.dx = q.dx; m.dy = q.dy; m.gone = 40; }
  if (m.gone > 120) { m.gone -= 120; m.side = -m.side; m.heaps++; heap(x - q.dx * r * .9 - q.dy * 24 * m.side, y - q.dy * r * .9 + q.dx * 24 * m.side, m.heaps % 3 === 1 ? 1 : 0, r / 75); if (m.heaps % 2) stones(x - q.dx * r * .6, y - q.dy * r * .6, 1, { dx: -q.dx, dy: -q.dy, speed: 130, up: 330, size: 12, z: 20 }); }
  /* turned 25 times a second, by what it has rolled since */
  m.due += env.FDT || 0; if (m.due > .04) { m.due %= .04; m.turn = spin([-q.dy, q.dx, 0], m.roll, m.turn); m.roll = 0; m.shake = [between(-1, 1), between(-1, 1)]; }
  /* its last second: it trembles and loses pieces, one after the other */
  m.end = ending(s.left ?? (s.v > 0 ? s.len / s.v : 9), s.red ? .6 : 9); const P = s.red ? CRUST() : BROKEN()[m.n], lost = m.end > .06 ? Math.min(6, 1 + Math.floor(m.end * 6.5)) : 0, t = 3.5 * FXG('bo.endShake') * Math.min(1, m.end * 3), X = x + t * (m.shake || [0])[0], Y = y + t * ((m.shake || [0, 0])[1]), z = r * .9, paint = s.red ? 'hot' : 'earth';
  while (m.lost < lost) { const p = P[LOSE[m.lost++]], c = apply(m.turn, p.at).map(v => v * r); stone.throwOut({ sides: p.sides, x: x + c[0], y: y + c[1], z: z + c[2], turn: m.turn, vx: c[0] * 2.4 + q.dx * s.v * .3, vy: c[1] * 2.4 + q.dy * s.v * .3, vz: 160, size: r, r: p.size, paint: s.red ? 'hot' : 'rubble', cool: s.red ? .2 : 0, lies: .35 }); }
  if (m.end <= 0) m.lost = 0;
  if (s.red || lost) left(P, m.lost).forEach(p => { stone.put(p.sides, { x: X, y: Y, z, turn: m.turn, size: r * (s.red ? .97 : 1), mid: p.at, gap: s.red ? 1.05 : 1.02, small: s.red ? .9 : .97, paint }); });
  else stone.put(ROCKS()[m.n], { x: X, y: Y, z, turn: m.turn, size: r, paint });
  if (s.red) { if (!m.lit) { m.lit = 1; stones(x, y, 7, { size: 20, z: r, up: 380, paint }); ball(x, y, r * 1.25); } env.light({ x, y, z: 70, r: 260, color: RED, power: .5 }); } }
const apart = m => { const P = m.red ? CRUST() : BROKEN()[m.n]; shatter(left(P, m.lost), { x: m.x, y: m.y, z: m.r * .9, turn: m.turn, size: m.r, out: 110, up: 170, paint: m.red ? 'hot' : 'rubble' }); ball(m.x, m.y, m.r * 1.2); };

/* ---------- W: the wall ---------- */
/* one of them, along the exact curve: slabs of very unlike width and height, all leaning a little outward, the biggest off the middle */
const WIDE = [58, 98, 46, 118, 72, 40, 84], TALL = [92, 128, 78, 150, 112, 70, 104];
const slabs = new Map(), slabOf = (w, t, h, k) => { const id = [w, t, h, k].map(Math.round).join(); let s = slabs.get(id); if (!s) { if (slabs.size > 60) slabs.clear(); const B = slab(w, t, h, k); slabs.set(id, s = { B, P: pieces(B, Math.round(5 + w / 14), k, 1) }); } return s; };
function build(z) { const g = dice(Math.abs(z.x * 1.37 + z.y * .71) % 97), long = 2 * z.r * z.fy, n = clamp(Math.round(long / 74), 1, 14), flip = g() < .5, from = flip ? 1 : 0, W = [], H = []; for (let i = 0; i < n; i++) { const j = (flip ? n - 1 - i : i) + from; W.push(WIDE[j % 7]); H.push(TALL[j % 7]); }
  const sum = W.reduce((a, b) => a + b), S = []; let at = 0; const cx = z.x - Math.cos(z.fx) * z.r, cy = z.y - Math.sin(z.fx) * z.r;
  W.forEach((w, i) => { w *= long / sum; const s = at + w / 2 - long / 2, a = z.fx + s / z.r, c = Math.cos(a), d = Math.sin(a), side = (i % 2 ? 1 : -1) * z.half * .1, tilt = g(-.1, .1); at += w; const lie = z.half / 40;
    S.push({ x: cx + c * (z.r + side), y: cy + d * (z.r + side), c, d, s, w, h: H[i] * lie, wait: Math.abs(s) / long * .2, turn: [-d, c, 0, c, d, 0, 0, 0, 1], lean: [c * .16 - d * tilt, d * .16 + c * tilt], lost: 0, ...slabOf(w * 1.1 + 6, z.half * 1.5, H[i] * lie, i % 7 + (flip ? 9 : 1)) }); });
  /* loose rocks at its feet, on both sides */
  const F = Array.from({ length: Math.round(long / 62) }, (_, i) => { const s = (g(0, 1) - .5) * long, a = z.fx + s / z.r, o = (i % 2 ? 1 : -1) * z.half * g(.72, .95), b = g(9, 20); return { x: cx + Math.cos(a) * (z.r + o), y: cy + Math.sin(a) * (z.r + o), b, k: i % 3, turn: spin([g(-1, 1), g(-1, 1), g(-1, 1)], g(0, 6)), wait: Math.abs(s) / long * .2 + .06 }; });
  return { S, F, z, long, cx, cy }; }
const keyOf = z => [z.x, z.y].map(v => Math.round(v)).join();
function wall(z) {
  const id = keyOf(z); let W = walls.get(id); if (!W) { walls.set(id, W = build(z)); W.young = z.t < .3; } W.seen = picture; W.z = z; if (W.broken) return;
  const stage = z.last ? 2 : z.worn > 0 ? 1 : 0, end = ending(z.d - z.t), t = Math.floor(z.t * 25 + .5) / 25; if (Math.floor(env.NOW * 25) !== W.beat) { W.beat = Math.floor(env.NOW * 25); W.shake = W.S.map(() => between(-1, 1)); }
  if (stage && W.stage !== stage) { W.stage = stage; W.S.forEach((q, i) => { if (stage > 1 || i % 2) stones(q.x, q.y, 2, { z: q.h * .8, speed: 170, up: 230, size: 15, paint: stage > 1 ? 'glow' : 'rubble' }); }); }
  if (stage > 1) env.light({ x: z.x, y: z.y, z: 60, r: z.r * 1.3, color: RED, power: .45 });
  W.S.forEach((q, i) => {
    const up = clamp(Math.floor((t - q.wait) * 25) + 1, 0, 3); if (!up) return; const rise = [0, .42, .84, 1][up];
    if (W.young && !q.dust) { q.dust = 1; const o = z.half * .75; heap(q.x + q.c * o * (i % 2 ? 1 : -1), q.y + q.d * o * (i % 2 ? 1 : -1), i % 3 === 1 ? 1 : 0, .9 + q.w / 160); stones(q.x, q.y, 3, { z: q.h * .7, speed: 190, up: 400, size: 14 }); }
    /* time nearly up: tops drop off, a slab at a time */
    const order = q.order ||= q.P.map((p, j) => j).sort((a, b) => q.P[b].at[2] - q.P[a].at[2]), n = W.S.length, mine = .06 + .6 * ((i * 5 + 2) % n) / n, lost = end > mine ? 1 + Math.floor((end - mine) * 5) : 0; if (end <= 0) q.lost = 0;
    const tr = 3 * FXG('bo.endShake') * Math.min(1, end * 3) * (W.shake[i] || 0), o = { x: q.x + tr * q.c, y: q.y + tr * q.d, z: -(1 - rise) * q.h, turn: q.turn, lean: q.lean };
    while (q.lost < Math.min(lost, order.length - 3)) { const p = q.P[order[q.lost++]], s = Math.random() < .5 ? 1 : -1, c = apply(q.turn, p.at); stone.throwOut({ sides: p.sides, x: q.x + c[0], y: q.y + c[1], z: c[2], turn: q.turn, vx: q.c * s * 130, vy: q.d * s * 130, vz: 90, roll: 5, r: p.size, lies: .35 }); }
    if (!stage && !q.lost) return stone.put(q.B, o);
    const gone = new Set(order.slice(0, q.lost));
    q.P.forEach((p, j) => { if (!gone.has(j)) stone.put(p.sides, { ...o, mid: p.at, gap: [1, 1.02, 1.05][stage], small: [.98, .92, .85][stage], paint: stage > 1 ? 'glow' : 'earth' }); });
  });
  for (const f of W.F) if (t > f.wait) stone.put(BITS()[f.k * 5].sides, { x: f.x, y: f.y, z: f.b * .4, turn: f.turn, size: f.b }); }
/* it falls down where it stood */
const crumble = W => { W.S.forEach((q, i) => { const gone = new Set((q.order || []).slice(0, q.lost)); q.P.forEach((p, j) => { if (gone.has(j)) return; const c = apply(q.turn, p.at), s = Math.random() < .5 ? 1 : -1; stone.throwOut({ sides: p.sides, x: q.x + c[0], y: q.y + c[1], z: Math.max(6, c[2]), turn: q.turn, vx: q.c * s * between(20, 120), vy: q.d * s * between(20, 120), vz: between(-60, 60), roll: between(1, 5), r: p.size, lies: .35 }); }); heap(q.x, q.y, i % 2, 1.1); }); };
function explode(e) { const W = [...walls.values()].find(W => Math.hypot(W.z.x - e.x, W.z.y - e.y) < 3) || build({ x: e.x, y: e.y, r: e.r, fx: e.a, fy: e.h, half: e.wide }); W.broken = 1;
  W.S.forEach((q, i) => q.P.forEach((p, j) => { const c = apply(q.turn, p.at), s = (i + j) % 2 ? 1 : -1, big = j % 5 === 1 ? .95 : between(.3, .65), v = between(200, 460) * (1.35 - big * .6), a = between(-.6, .6), ux = q.c * s, uy = q.d * s; stone.throwOut({ sides: p.sides, x: q.x + c[0], y: q.y + c[1], z: Math.max(8, c[2]), turn: q.turn, vx: (ux * Math.cos(a) - uy * Math.sin(a)) * v, vy: (uy * Math.cos(a) + ux * Math.sin(a)) * v, vz: between(200, 560), roll: between(4, 11), size: big, r: p.size, lies: between(.4, 1) }); }));
  const g = dice(e.x + e.y), flip = g() < .5 ? 1 : -1; [[.12, 1, 1], [-.62, .84, 1], [.8, .7, 0]].forEach(([s, k, big]) => { const a = e.a + s * flip * e.h; ball(W.cx + Math.cos(a) * e.r, W.cy + Math.sin(a) * e.r, e.half * k, big); }); env.light({ x: e.x, y: e.y, z: 80, r: 420, color: '#ffb060', power: 1 }); }

/* ---------- what he does ---------- */
const nearest = e => { let b = null; for (const m of rocks.values()) { const d = Math.hypot(m.x - e.x, m.y - e.y); if (!b || d < b.d) b = { m, d }; } return b && b.d < 260 ? b.m : null; };
return {
  show: {
    /* the street comes loose and packs itself into a rock in front of him */
    pull(e, u) { const n = Math.floor(Math.random() * 3), P = BROKEN()[n], turn = spin([1, .4, .2], between(0, 6)), d = e.d || .3, G = P.map(() => [between(0, .5), between(-.8, .8)]); D.play({ x: u.x, y: u.y, dx: e.dx, dy: e.dy }, d + .02, (q, t) => { if (u.dead || (t > .06 && !u.cast)) return false; const k = Math.floor(t * 25) / 25 / d; P.forEach((p, i) => { const [w, s] = G[i], a = clamp((k - w) / .5, 0, 1); if (a <= 0) return; const b = (1 - a) ** 1.5, c = apply(turn, p.at).map(v => v * 75), back = 240 * b, off = s * 120 * b; stone.put(p.sides, { x: q.x + e.dx * (70 - back) - e.dy * off + c[0], y: q.y + e.dy * (70 - back) + e.dx * off + c[1], z: Math.max(p.size * 30, (75 * .9 + c[2]) * (1 - b)), turn, size: 75, small: .4 + .6 * a ** 2 }); }); }, { follow: u }); },
    boulderq(e, u) { const x = u.x + u.fx * 60, y = u.y + u.fy * 60; burst(x, y, u.fx, u.fy, 1.25); stones(x, y, 7, { dx: -u.fx, dy: -u.fy, wide: 1.3, speed: 230, size: 18 }); },
    bounces() {}, bouncew() {}, wallcrack() {},
    redden() {},
    rockhit(e) { const m = nearest(e), dx = m ? m.dx : 1, dy = m ? m.dy : 0; burst(e.x - dx * 20, e.y - dy * 20, dx, dy, 1.1); stones(e.x, e.y, 6, { dx, dy, wide: .9, size: 18, z: 60 }); },
    rockblast(e) { const m = nearest(e); shatter(m ? left(CRUST(), m.lost) : CRUST(), { x: m ? m.x : e.x, y: m ? m.y : e.y, z: 80, turn: m ? m.turn : null, size: m ? m.r : 100, out: 420, up: 480, paint: 'hot', lies: .7, less: .5 }); if (m) m.end = 0; stones(e.x, e.y, 9, { size: 16, speed: 480, up: 520, paint: 'hot' }); ball(e.x, e.y, e.r || 200, 1); env.light({ x: e.x, y: e.y, z: 80, r: 420, color: RED, power: 1.1 }); },
    stamp(e, u) { const x = u.x + u.fx * 100, y = u.y + u.fy * 100; burst(x, y, u.fx, u.fy, .8); stones(x, y, 4, { dx: u.fx, dy: u.fy, wide: 1.6, speed: 170, size: 13 }); },
    wallbreak: explode,
    /* E: the block he slides on is in boulder.js. The swing knocks a ring of rocks up out of the street, one after another the way it goes round */
    charge(e, u) { burst(u.x, u.y, -u.fx, -u.fy, 1.2); stones(u.x, u.y, 5, { dx: -u.fx, dy: -u.fy, speed: 200, size: 15 }); },
    swing(e, u) { const x = u.x, y = u.y, full = e.deg >= 180, half = Math.min(180, e.deg) * Math.PI / 180, from = Math.atan2(e.dy, e.dx) - half, g = dice(Math.random() * 90), n = full ? 9 : Math.max(2, Math.round(half * 2.8)), L = Array.from({ length: n }, (_, i) => { const a = from + (i + g(.2, .8)) / n * 2 * half, w = [88, 44, 66, 104, 38, 74, 50, 92, 58][i % 9], h = [84, 46, 66, 96, 40, 58, 72, 50, 88][i % 9], r = e.r - w * .5 - g(4, 34); return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, c: Math.cos(a), d: Math.sin(a), h, wait: .11 * i / n, tip: g(-.2, .2), side: g(-.5, .5), B: slabOf(w, w * .62, h, i + 20).B, i }; });
      D.play({ x, y, dx: e.dx, dy: e.dy }, .52, (q, t) => { for (const o of L) { const s = Math.floor((t - o.wait) * 25) + 1; if (s < 1) continue; const down = Math.floor((t - .34 - o.wait * .6) * 25) + 1, k = Math.min([0, .5, .9, 1][Math.min(3, s)], down > 0 ? [1, .66, .3, 0][Math.min(3, down)] : 1); if (k <= 0) continue;
        if (!o.on) { o.on = 1; if (o.i % 2) heap(o.x - o.c * 24, o.y - o.d * 24, o.i % 4 === 1 ? 1 : 0, 1); else stones(o.x, o.y, 2, { dx: o.c, dy: o.d, speed: 130, up: 330, size: 13 }); }
        const c = Math.cos(o.side), d = Math.sin(o.side), ux = o.c * c - o.d * d, uy = o.d * c + o.c * d; stone.put(o.B, { x: o.x, y: o.y, z: -(1 - k) * o.h * 1.1, turn: [-uy, ux, 0, ux, uy, 0, 0, 0, 1], lean: [o.c * .38 - o.d * o.tip, o.d * .38 + o.c * o.tip] }); } }); },
    /* R: the street round him breaks up, circles in and packs itself into the rock over his head */
    heave(e, u) { const P = BROKEN()[1], size = Math.min(160, (e.r || 180) * .75), d = e.d || .5, G = P.map((p, i) => [between(0, .5), i * 2.4 + between(-.4, .4), between(150, 260)]); D.play({ x: u.x, y: u.y, dx: 1, dy: 0 }, d * 1.2, (q, t) => { if (u.dead || (t > .06 && !u.cast)) return false; const k = Math.min(1, Math.floor(t * 25) / 25 / d); P.forEach((p, i) => { const [w, a0, r] = G[i], a = clamp((k - w) / .5, 0, 1); if (a <= 0) return; const b = (1 - a) ** 1.6, way = a0 + a * 1.6; stone.put(p.sides, { x: q.x + p.at[0] * size * (1 - b) + Math.cos(way) * r * b, y: q.y + p.at[1] * size * (1 - b) + Math.sin(way) * r * b, z: Math.max(14, (190 + size + p.at[2] * size) * (1 - b ** .8)), turn: b ? spin([Math.cos(a0), Math.sin(a0), .5], b * 5) : ONE, size, small: .35 + .65 * a ** 2 }); }); }, { follow: u }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + between(-.4, .4); heap(u.x + Math.cos(a) * 125, u.y + Math.sin(a) * 125, i % 2, 1.1); } },
    lob(e, u) { ball(u.x, u.y, 150); stones(u.x, u.y, 8, { r: 70, speed: 250, up: 460, size: 20 }); },
    rockland(e) { const x = e.x, y = e.y, r = e.r; shatter(BROKEN()[1], { x, y, z: r * .5, size: Math.min(160, r * .75), out: 430, up: 620, lies: .75, less: .5 }); stones(x, y, 16, { r: r * .4, speed: 640, up: 680, size: 26 }); ball(x, y, r * 1.12, 1);
      const a0 = between(0, 6.28); for (let i = 0; i < 7; i++) { const a = a0 + (i + between(-.25, .25)) / 7 * 6.2832, k = [1.9, 1.2, 1.6, 1, 2, 1.3, 1.5][i], o = Math.max(0, 1.94 * r - 150 * k); burst(x + Math.cos(a) * o, y + Math.sin(a) * o, Math.cos(a), Math.sin(a), k); } }
  },
  shot: { boulder(q, s) { if (!s.w) return false; rolling(q, s); } },
  zone: { bouldercurve(q, z) { wall(z); } },
  basic: { hit(u, t) { const dx = t.x - u.x, dy = t.y - u.y, l = Math.hypot(dx, dy) || 1; burst(t.x - dx / l * 30, t.y - dy / l * 30, dx / l, dy / l, .7, 60); stones(t.x, t.y, 4, { dx, dy, wide: .8, speed: 240, up: 300, size: 12, z: 70 }); } },
  /* the dust behind his slide */
  body(u, x, y, dt, m) { if (!u.dash) { m.x = null; return; } if (m.x == null) { m.x = x; m.y = y; m.n = 0; } if (Math.hypot(x - m.x, y - m.y) < 95) return; m.x = x; m.y = y; const { dx, dy } = u.dash, s = m.n++ % 2 ? 1 : -1; heap(x - dx * 95 - dy * 34 * s, y - dy * 95 + dx * 34 * s, s > 0 ? 1 : 0, 1.15); stones(x - dx * 80, y - dy * 80, 2, { dx: -dx, dy: -dy, speed: 160, up: 260, size: 12, z: 10 }); },
  step(dt, items) { if (!ROCKS.soon) { ROCKS.soon = 1; NAMES.forEach(env.drawnSoon); }
    for (const [s, m] of rocks) if (m.seen !== picture) { rocks.delete(s); if (m.end > .85) apart(m); }
    for (const [id, W] of walls) if (W.seen !== picture) { walls.delete(id); if (!W.broken && W.z.d - W.z.t < .15) crumble(W); }
    stone.draw(dt, items); picture++; },
  clear() { rocks.clear(); walls.clear(); },
  off: ['pull', 'boulderq', 'bounces', 'bouncew', 'redden', 'rockblast', 'wallcrack', 'wallbreak', 'stamp', 'charge', 'swing', 'heave', 'lob', 'rockland', 'block', 'giantrock']
}; };
