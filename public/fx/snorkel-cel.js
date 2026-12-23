'use strict';
/* snorkel in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Everything of hers is water: a fat head, a long tail that gets paler the further back it is (Cameron likes that about her Q), and pieces that tear off and stay behind.
   Two things are not blue: the whistle is yellow, and the net is the red, white and blue lane rope */
/* what both of her styles share: where things are, not how they look */
window.SnorkelWater = D => {
  const { env, clamp, mix, spot, pop, leave, dice, TAU } = D, UP = D.UP, CAM = [0, -UP[2], UP[1]];
  D.palette('snorkel', { DEEP: '#0a63e8', LIT: '#3cc2ff', CORE: '#eefaff', GHOST: '#0c2f78', DARK: '#0b46ad', H1: '#0a55ea', H2: '#2aa8ff', H3: '#0a55ea', H4: '#1f86ff' });
  D.palette('snorkel whistle', { DEEP: '#f09a14', LIT: '#ffdc3e', CORE: '#fffbdc', GHOST: '#8a5210', DARK: '#b86c0c' });
  const kit = u => (u && u.def && u.def.kit) || {}, at = u => env.POS && u ? env.POS(u) : [u.x, u.y];
  /* where the water leaves the gun: the tip of her pistol or her rifle */
  const tip = (u, gun = 'pistol', dx = u.fx, dy = u.fy) => { const [x, y] = at(u), s = env.ST.get(u.id), p = s && s.tips && s.tips[gun]; return p && Math.hypot(p[0] - x, p[1] - y) < 200 ? [p[0], p[1], p[2]] : [x + dx * 60, y + dy * 60, 96]; };
  /* a drawing that faces the camera with u going from A to B, wherever those two are */
  const toward = (A, B) => { const d = A.map((v, i) => B[i] - v), long = Math.hypot(...d) || 1, u = d.map(v => v / long), v = [CAM[1] * u[2] - CAM[2] * u[1], CAM[2] * u[0], -CAM[1] * u[0]], l = (Math.hypot(...v) || 1) * (v[1] * UP[1] + v[2] * UP[2] < 0 ? -1 : 1); return { u, v: v.map(q => q / l), long }; };
  /* a drawing that stands across the way something flies, for the rings her rifle leaves in the air */
  const across = q => ({ u: [-q.dy, q.dx, 0], v: [0, 0, 1] });
  /* who stands there */
  const near = (x, y) => { let best = 90, t = null; for (const u of env.UNITS ? env.UNITS.values() : []) { if (u.dead || u.gone || u.kind === 'building') continue; const d = Math.hypot(u.x - x, u.y - y); if (d < best) { best = d; t = u; } } return t; };
  const size = t => clamp(((t && t.r) || 58) / 58, .5, 1.8);
  /* every shot remembers where it left the gun, so the water is never longer than its way */
  const from = (q, s, gun) => q.gun ||= s.by && typeof s.by === 'object' ? tip(s.by, gun, q.dx, q.dy) : [q.x + q.dx * 20, q.y + q.dy * 20, 96];
  const run = (q, most, more = 0) => clamp(Math.hypot(q.C[0] - q.gun[0], q.C[1] - q.gun[1]) + more, 8, most);

  /* ---------- the net: three ropes with floats. at(u, v): u from -1 to 1 along the rope, v from 0 (front) to 1 (back) ---------- */
  const FADE = 240;
  const flown = (q, wide) => (u, v) => { const s = q.open, o = u * wide * s, a = 14 - v * 104 * s - u * u * 46 * s, z = 104 - 26 * v + 11 * Math.sin(q.t * 15 - v * 3 + u * 2.2) * (.35 + v); return [q.C[0] + q.dx * a - q.dy * o, q.C[1] + q.dy * a + q.dx * o, z]; };
  const wrapped = (P, m, way) => (u, v) => { const a = way + u * Math.PI * 1.02, r = (66 - 15 * (1 - v)) * m.big * m.pull; return [P[0] + Math.cos(a) * r, P[1] + Math.sin(a) * r * .94, (142 - v * 88 + 7 * Math.sin(a * 2 + v * 3)) * m.big + (P[2] || 0)]; };
  const COLORS = [[0, 1], [2, 1], [0, 1]]; // red and white, blue and white, red and white
  /* float(A, B, how fat, which color, row) once for each float, the front rope last */
  const ropes = (where, fat, float, cord) => { for (let i = 0; i < 5; i++) { const u = i / 2 - 1, P = []; for (let j = 0; j <= 6; j++) P.push(where(u * .92, j / 6)); cord(P, i); }
    for (let v = 2; v >= 0; v--) { const w = [17, 13, 10][v] * fat, step = w * 1.95, P = Array.from({ length: 41 }, (_, i) => where(i / 20 - 1, v / 2)); let long = 0; const L = P.map((p, i) => i ? long += Math.hypot(...p.map((c, j) => c - P[i - 1][j])) : 0), n = Math.max(2, Math.round(long / step)), on = d => { let m = 1; while (m < 40 && L[m] < d) m++; const f = clamp((d - L[m - 1]) / Math.max(.01, L[m] - L[m - 1]), 0, 1); return P[m].map((c, j) => mix(P[m - 1][j], c, f)); };
      for (let i = 0; i < n; i++) float(on(long * (i + .05) / n), on(long * (i + .95) / n), w, COLORS[v][Math.floor(i / 2) % 2], v); } };
  let flying = [];
  const net = {
    /* how far it still goes, and how much of it is gone. It fades while it flies, so a miss never stands still */
    fly(q, s) { const K = kit(s.by), past = 140, own = s.len != null; from(q, s); q.v = K.eFast || 1240; q.wide = K.eWide || 95; q.left = own ? s.len + past : (K.eLen || 610) + 40 + past - Math.hypot(s.x - (s.ox ?? q.x), s.y - (s.oy ?? q.y)); this.grow(q); },
    grow(q) { const k = clamp(q.went / 300, 0, 1); q.open = .22 + .78 * Math.min(1.06, 1.06 * Math.sin(k * 1.72) / Math.sin(1.35)); q.end = clamp(1 - (q.left - 20) / FADE, 0, 1); },
    /* the shot is gone: past its range the picture flies on, unless it caught somebody */
    gone(q, draw) { if (net.caught && env.NOW - net.caught.t < .2 && Math.hypot(net.caught.x - q.C[0], net.caught.y - q.C[1]) < 260) return; if (!(q.left > 20)) return; q.once = () => false; q.hit = false; flying.push(q); const left = q.left, C = q.C, went = q.went, t0 = q.t;
      D.play(q, left / q.v, (p, t) => { if (q.hit) return false; const g = t * q.v; Object.assign(q, { t: t0 + t, left: left - g, went: went + g, C: [C[0] + q.dx * g, C[1] + q.dy * g, C[2]] }); net.grow(q); draw(q); }, { color: 'snorkel' }); q.t = t0; },
    land(e) { net.caught = { t: env.NOW, x: e.x, y: e.y }; flying = flying.filter(q => env.NOW - q.t < 9); for (const q of flying) if (Math.hypot(q.C[0] - e.x, q.C[1] - e.y) < 260) q.hit = true; flying = []; } };
  /* it closes round them, pulls tight, holds as long as the slow, and is gone in a blink */
  const wrap = (e, u, draw) => { net.land(e); const t0 = near(e.x, e.y), hold = kit(u).eTime || 1, big = size(t0), IN = .16, OUT = .26, way = Math.atan2(e.dy || 0, e.dx || 1), f = D.cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }); f.open = 1; f.t = .3; f.wide = kit(u).eWide || 95;
    D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, IN + hold + OUT, (q, t) => { if (t0 && t0.dead) return false; const [x, y] = t0 ? at(t0) : [e.x, e.y], k = clamp(t / IN, 0, 1), s = t - IN, m = { big, k, hit: s, end: clamp((s - hold) / OUT, 0, 1) }; m.pull = 1 + .9 * (1 - k) + (s > 0 ? .24 * Math.exp(-s * 14) * Math.cos(s * 34) : 0) + (s > 0 ? .03 * Math.sin(s * 9) : 0);
      const P = [x, y, (t0 && t0.z) || 0], W = wrapped(P, m, way); f.C = [x, y, 95]; const F = flown(f, f.wide), e1 = k * k * (3 - 2 * k); draw(q, t, m, (a, v) => { const A = F(a, v), B = W(a, v); return A.map((c, i) => mix(c, B[i], e1)); }, P); }, { color: 'snorkel' }); };

  /* ---------- what she leaves on people ---------- */
  /* one sign: jumps in, stays, is gone in a blink. Gives [how much of it is there, seconds since it came, how much it beats in its last second] */
  const sign = (m, key, left, dt) => { const s = m[key] ||= { k: 0, t: 0 }; if (left > 0) { if (!s.on) s.t = 0; s.on = true; s.k = 1; } else { s.on = false; s.k = Math.max(0, s.k - dt / .12); } s.t += dt; return [s.k, s.t, s.on && left < 1 ? .5 + .5 * Math.sin(left * 22) : 0]; };
  /* drops running off somebody wet and the wet steps they leave: drop(p, k) and step(q, k) draw one */
  const wet = (t, x, y, dt, m, drop, step) => { m.drops ||= []; if (t.wetT > 0 && !t.dead) { const g = D.rand, z = t.z || 0, s = size(t); if ((m.next = (m.next || 0) - dt) <= 0) { m.next = .13; const a = g(0, TAU); m.drops.push({ x: Math.cos(a) * 30 * s, y: Math.sin(a) * 30 * s, z: z + g(70, 150) * s, t: 0, r: g(.75, 1.25) }); }
      if (!m.at || Math.hypot(m.at[0] - x, m.at[1] - y) > 58) { m.foot = -(m.foot || 1); m.at = [x, y]; if (z < 5) D.play({ x: x - t.fy * 16 * m.foot, y: y + t.fx * 16 * m.foot, dx: t.fx, dy: t.fy }, 1.8, (q, a, k) => step(q, k, a), { color: 'snorkel', under: true }); } }
    for (const p of m.drops) { p.t += dt; const h = p.z - 30 * p.t - 420 * p.t * p.t; if (h < 6) p.done = 1; else drop([x + p.x, y + p.y, h], p.t, p.r); } m.drops = m.drops.filter(p => !p.done); };
  /* her longer reach on somebody netted, only on her own page (lock.js says where). stream(center, radius, tail, head, thick, how much of it is there) */
  const reach = stream => { const lock = window.ServoLock; if (!lock || !lock.wet) return; const { rings, arc } = lock.wet(), run = env.NOW * .7; D.use('snorkel'); for (const q of rings) for (let i = 0; i < 4; i++) { const a = run + i * TAU / 4; stream(q, q.r, a - q.h, a + q.h, 8 * q.w / 3.4, Math.min(q.k, 1 - q.out)); }
    if (arc) { const mid = (arc.a0 + arc.a1) / 2, cut = arc.g0 < arc.a1 && arc.g1 > arc.a0, l = cut ? arc.g0 : mid, r = cut ? arc.g1 : mid, w = 8 * (.35 + .65 * arc.b); if (l - arc.a0 > .01) stream(arc, arc.r, l, arc.a0, w, arc.k); if (arc.a1 - r > .01) stream(arc, arc.r, r, arc.a1, w, arc.k); } };

  /* ---------- the three shots of her R ---------- */
  /* the ground a spray covers, as one shape: [along, half as wide], out to r and deg to each side. to: how much of it is there */
  const wedge = (r, deg, to = 1, n = 22) => { const h = deg * D.RAD, R = r * to; return Array.from({ length: n + 1 }, (_, i) => { const x = mix(50, R, i / n), w = Math.min(x * Math.tan(h), Math.sqrt(Math.max(0, R * R - x * x))); return [x, 0, w, w]; }); };
  /* the streams of a spray: some thick, some thin, never evenly spaced. Each is [where in the fan, how far, how thick, how late] */
  const FANS = { 1: [[-.9, .8, 15, .01], [-.62, 1, 33, 0], [-.3, .68, 17, .02], [-.02, .96, 28, .008], [.27, .78, 15, .022], [.56, 1, 31, .004], [.9, .84, 17, .014]], 2: [[-.8, .84, 17, .014], [-.28, 1, 36, 0], [.3, .8, 20, .018], [.78, .97, 27, .006]] };
  const spray = (e, u, one, ground) => { const n = e.n === 1 ? 1 : 2, gun = tip(u, 'sniper', e.dx, e.dy), a0 = Math.atan2(e.dy, e.dx), FLY = .17;
    D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 2, (q, t) => ground(q, t, clamp(t / FLY, 0, 1) ** .8), { color: 'snorkel', under: true });
    FANS[n].forEach(([w, far, fat, late], i) => { const a = a0 + w * e.deg * D.RAD * .93, E = [e.x + Math.cos(a) * e.r * far, e.y + Math.sin(a) * e.r * far, 8], b = toward(gun, E); D.play({ x: e.x, y: e.y, dx: Math.cos(a), dy: Math.sin(a) }, .75, (q, t) => { q.E = E; q.gun = gun; one(q, b, { t, i, fat, head: Math.min(1, D.out(t / FLY, 1.7)), tail: leave(t, .08, .32), land: t - FLY }); }, { color: 'snorkel', wait: late }); }); };
  /* where the last shot will go, only on her own page, once a picture while she aims. The lane is as wide as the shot and as long as it reaches. to: how far it has run out, tight: 0 to 1, how close to
     the shot, waves: water running down it, each [where, how big]. It runs faster and faster */
  const lane = (e, half = 50) => { const to = 60 + (e.len - 60) * D.out(e.t / .13, 2.4), run = e.t * 1.1 + e.t * e.t * 2.6, waves = Array.from({ length: 7 }, (_, i) => { const f = (i / 7 + run) % 1; return [mix(90, e.len - 70, f), Math.min(1, f * 7, (1 - f) * 7)]; }).filter(([x, k]) => x < to - 40 && k > .02); D.use('snorkel'); return { C: [e.x, e.y, 5], b: { u: [e.dx, e.dy, 0], v: [-e.dy, e.dx, 0] }, half, to, tight: leave(e.k, .55, 1), waves }; };
  /* a big glow lies under everybody, or the street would cut it off */
  const behind = (C, r, a) => r > 110 ? D.under(() => D.behind(C, r, a)) : D.behind(C, r, a);
  return { behind, kit, at, tip, toward, across, near, size, from, run, net, flown, wrap, ropes, sign, wet, reach, wedge, spray, lane };
};

(window.Restyle ||= {})['snorkel-cel'] = D => {
  const { env, play, clamp, mix, out, dice, pop, leave, held, CARD, GROUND, TAU, spot, line, leaf, arc, kite, flat, turned } = D, S = window.SnorkelWater(D), { kit, at, tip, toward, across, size } = S;
  const PALE = '#ffffff', behind = S.behind;
  /* ---------- water in flat colors ---------- */
  /* a stream from its tail (first point) to its head: deep blue in front, lighter and then white toward the tail. thin: how much of it is gone */
  const water = (B, C, b, pts, { alpha = 1, ghost = 0, L = 3, white = 1 } = {}) => { const n = pts.length - 1, part = (to, w) => pts.slice(0, Math.max(3, Math.round(n * to) + 1)).map(([x, y, l, r], i, a) => { const f = i / (a.length - 1), k = w * Math.min(1, (1 - f) * 2.6); return [x, y, l * k, r * k]; });
    if (ghost) B.strip(L - 1, C, b, pts.map(([x, y, l, r]) => [x - ghost, y, l * 1.18, r * 1.18]), D.C.GHOST, .42 * alpha); B.strip(L, C, b, pts, D.C.DEEP, alpha); B.strip(L + 1, C, b, part(.8, .74), D.C.LIT, alpha); if (white) B.strip(L + 2, C, b, part(.52 * white, .62), D.C.CORE, alpha); };
  /* the outline of one: blunt in front, its widest place a little behind, a torn step on one side, then long and thin. x0: its front */
  const near1 = f => 1 - (1 - f) ** 2; // more points near the head, so it is round
  const body = (x0, len, w, g, { wave = 0, nose = w * 1.15, sharp = 0, n = 26 } = {}) => { const a0 = g(0, 6), cap = Math.min(.45, nose / len); return line(i => { const f = near1(i); return [x0 - len * (1 - f), wave * Math.sin(f * 9 + a0) * (1 - f)]; }, i => { const f = near1(i), h = (f - 1 + cap) / cap, k = h > 0 ? (sharp ? 1 - h ** (1.5 + sharp) : Math.sqrt(Math.max(0, 1 - h * h))) : (f / (1 - cap)) ** .85; return [w * k * (f < .55 ? .68 : 1), w * k * (f < .72 ? .74 : 1)]; }, n); };
  /* a drop: a round head and a pointed tail. a: the way it flies */
  const drop = (B, L, C, b, x, y, a, len, w, color, alpha = 1) => B.strip(L, C, b, line(f => [x + Math.cos(a) * len * (f - .7), y + Math.sin(a) * len * (f - .7)], f => w * (f < .7 ? (f / .7) ** 1.6 : Math.sqrt(Math.max(0, 1 - ((f - .7) / .3) ** 2))), 9), color, alpha);
  /* a tongue of thrown water: heavy where it starts, a slim neck, and a swelling near the end that lets go of a drop. It bends. k: 0 whole, 1 gone. It gets shorter as it gets thinner, so it never turns into a hair */
  const NECK = [[0, .9], [.14, 1], [.34, .74], [.54, .45], [.7, .33], [.83, .42], [.92, .33], [1, 0]], neck = f => { let i = 1; while (i < NECK.length - 1 && NECK[i][0] < f) i++; const [a, p] = NECK[i - 1], [b, q] = NECK[i], k = (f - a) / (b - a); return mix(p, q, k * k * (3 - 2 * k)); };
  const tongue = (B, L, C, b, a, len, w, { bend = 0, k = 0, from = 0, heat = 1 } = {}) => { const thin = (1 - k) ** .6, l = len * (1 - .8 * k), o = from + len * .7 * k; if (thin < .12 || l < 4) return; const side = bend < 0 ? -1 : 1;
    const P = (to, m, off, end) => line(f => { const g = f * to, t = a + bend * g ** 1.7, r = o + l * g, h = off * w * neck(g) * side; return [Math.cos(t) * r - Math.sin(t) * h, Math.sin(t) * r + Math.cos(t) * h]; }, f => w * thin * m * neck(f * to) * (k > .02 ? Math.min(1, f / Math.min(.4, .05 + k)) ** .8 : 1) * (end ? Math.min(1, (1 - f) * 3) : 1), 18);
    B.strip(L, C, b, P(1, 1, 0, 0), D.C.DEEP); if (heat > .2) B.strip(L + 1, C, b, P(.88, .62, .22, 1), D.C.LIT); if (heat > .7) B.strip(L + 2, C, b, P(.5, .34, .3, 1), D.C.CORE);
    const t = a + bend * 1.12, r = o + l * 1.14 + len * .1 * k; drop(B, L + 1, C, b, Math.cos(t) * r, Math.sin(t) * r, t, w * 1.3 * thin, w * .27 * thin, D.C.LIT); };
  /* water on the street: one ragged shape that only fades */
  const puddle = (x, y, r, a, seed) => { if (a <= .02) return; const g = dice(seed), n = 26, p = [g(0, 6), g(0, 6), g(0, 6)], rag = (v, j) => 1 + .13 * Math.sin(v * 5 + p[j]) + .09 * Math.sin(v * 11 + p[2]); K().low.strip(0, [x, y, 4], GROUND, Array.from({ length: n + 1 }, (_, i) => { const v = i / n * 2 - 1, h = Math.sqrt(Math.max(0, 1 - v * v)) * r * .82; return [v * r, 0, h * rag(v, 0), h * rag(v, 1)]; }), D.C.GHOST, .4 * a); K().low.strip(1, [x, y, 4], GROUND, arc(-r * .1, 0, r * .62, 2.7, 1.3, 7, .5, 12), D.C.LIT, .5 * a); };
  const K = () => D.K;
  /* thrown drops, falling back down */
  const drops = (q, C, b, t, n, a0, wide, v, w = 7) => { const g = dice(q.seed + 41); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), k = t / g(.28, .5), go = g(.45, 1) * v * (1 - Math.exp(-6 * t)) / 6, c = [D.C.DEEP, D.C.LIT, D.C.LIT, D.C.CORE][i % 4], m = g(.7, 1.3) * w * (1 - k * k); if (k < 1) drop(K().top, 3, C, b, Math.cos(a) * (30 + go), Math.sin(a) * (30 + go) - 260 * t * t, a, m * (3 + 4 * Math.exp(-t * 14)), m, c); } };
  /* the kick at the gun: a short fork of water, more to one side */
  const kick = (C, b, m, t, life = .2) => { const p = pop(t), k = leave(t, .05, life); if (t >= life) return; behind(C, 105 * m, .75 * (1 - t / life)); for (const [a, l, w] of [[.62, 62, 12], [-.5, 82, 14], [2.5, 44, 9]]) tongue(K().top, 3, C, b, a, l * m * p, w * m, { k, heat: .5, bend: a > 0 ? .3 : -.3 }); };
  /* water drawn into the gun before a shot, then pressed flat */
  const charge = (u, gun, life, m) => play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, life, (q, t, k) => { if (u.dead) return false; const C = tip(u, gun), s = held(t, 18), g = dice(q.seed + s), e = k ** 1.4, tight = leave(k, .72, 1); behind(C, (40 + 60 * e) * m, .8 * e); for (let i = 0; i < 4; i++) { const f = (k * 1.7 + i / 4) % 1, a = q.seed + i * 2.2 + f * 1.7, r = mix(100, 14, f ** .7) * m; water(K().top, C, CARD, arc(0, 0, r, a - .9, a, 7 * m * Math.sin(Math.PI * f), .8, 12), { white: 0 }); }
    K().flame.put(0, C, CARD, 40 * m * e * (1 - .3 * tight), 40 * m * e, q.seed + s * 1.7, .1, { heat: .9 }); K().top.round(6, C, CARD, 13 * m * e * (1 - .3 * tight), D.C.CORE); }, { color: 'snorkel', under: true });
  /* somebody is hit by a shot: everything goes on the way it flew. big: 1 is her Q */
  const splash = (e, big, life = .52) => play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, life, (q, t) => { const T = t / big ** .3, p = pop(T, .036), z = leave(T, .2, .5), C = spot(q.E, q.w, 26 * big * out(T / .3), 0), B = K().top, g = dice(q.seed); behind(C, 210 * big, .9 * Math.max(0, 1 - T / .25));
    if (T < .46) { const r = 104 * big * (.4 + .6 * p); K().flame.put(0, spot(C, q.w, -16 * big, 0), CARD, r, r, q.seed, .04 + .24 * out(T / .2) + .72 * z, { heat: T < .06 ? 1.6 : .8 }); }
    for (const [a, l, w, bend, h] of [[.12, 190, 31, -.25, 1], [-.62, 138, 24, .5, .6], [.86, 112, 21, -.6, .6], [-1.5, 74, 14, .6, .4]]) tongue(B, 3, C, q.w, a + g(-.08, .08), l * big * p, w * big, { bend, k: .16 * out(T / .25) + .84 * z, heat: h, from: 10 * big });
    if (T < .09) B.round(7, C, q.w, 34 * big * (1 - T / .09) ** .6, PALE); drops(q, C, q.w, t, Math.round(9 * big), 0, 1.1, 1300 * big, 6.5 * big); }, { color: 'snorkel', under: true });

  /* ---------- her shots ---------- */
  /* one shot in the air. len: how long its stream may get, w: how thick, end: how much of it is gone */
  const stream = (q, len, w, { end = 0, wake = 1, fins = 3 } = {}) => { const s = held(q.t, 20), g = dice(q.seed + s), g0 = dice(q.seed), l = S.run(q, len, w * .5) * (1 - end) ** 1.3, thin = 1 - .55 * end, B = K().air, F = K().flame; if (l < 10) return; const C = q.C, b = q.b, full = Math.min(1, l / (w * 6)); behind(spot(C, b, -w, 0), w * 4.4, .75 * (1 - end)); B.beam(0, C, b, -l * 1.05, w, w * 2.1, D.C.DEEP, .55 * (1 - end), .2);
    if (wake && !end) F.put(2, spot(C, b, w * .5 - w * 4.3 * full, 0), b, w * 4.3 * full, w * 1.75, q.seed, s * .15 % 1, { heat: .62 });
    water(K().top, C, b, body(w * .75, l, w * thin, g0, { wave: w * .1 }), { ghost: w * 1.2 });
    /* the lip of water it pushes in front, and torn pieces along its sides that point back */
    if (!end) { K().top.strip(6, C, b, arc(-w * .3, 0, w * .66, 2, .35, w * .13, .45, 10), D.C.CORE); for (let i = 0; i < fins; i++) { const side = (i + s) % 2 ? 1 : -1, x = -w * (.4 + i * 1.7 + g(0, .8)); if (-x < l * .8) flat(K().top, C, b, kite(x, side * w * .62, Math.PI - side * g(.16, .34), w * g(2, 3.3) * full, w * g(.24, .4), .3), { heat: .3, lead: 0 }); } } };
  /* drops left hanging where it passed */
  const hanging = (q, step, w) => { for (let j = 1; j < 9; j++) { const n = Math.floor(q.went / step) - j, k = j / 9; if (n < 1) break; const g = dice(q.seed + n); drop(K().top, 3, spot([q.x + q.dx * n * step, q.y + q.dy * n * step, 95 - 60 * k * k], q.b, 0, g(-1.4, 1.4) * w), q.b, 0, 0, 0, w * g(1, 2) * (1 - k), w * .3 * (1 - k), n % 3 ? D.C.DEEP : D.C.LIT); } };
  /* the stream runs on into its front and is gone */
  const drain = (q, len, w, life) => play({ x: q.x, y: q.y, dx: q.dx, dy: q.dy }, life, (p, t, k) => { Object.assign(p, { C: q.C, gun: q.gun, seed: q.seed }); stream(p, len, w, { end: k, wake: 0 }); }, { color: 'snorkel' });
  const LONG = { q: 430, a: 170, big: 560, r: 640 };

  /* a ring of pushed water across the way: two uneven crescents that open and get thin */
  const ring = (q, x, r, w, life = .46) => { const C = [q.x + q.dx * x, q.y + q.dy * x, 95], b = across(q); play({ x: C[0], y: C[1], dx: q.dx, dy: q.dy }, life, (p, t, k) => { const e = r * (.3 + .7 * out(k, 3.2)), th = w * (1 - k ** 1.4), a = p.seed; for (const [o, long, m] of [[0, 2.7, 1], [3.2, 1.9, .62]]) flat(K().air, C, b, arc(0, 0, e * (m < 1 ? .94 : 1), a + o, a + o + long * (1 - .4 * k), th * m, .55, 20), { heat: 1.1 - k }); }, { color: 'snorkel' }); };

  /* ---------- the lane rope ---------- */
  const INKS = [['#d9203c', '#ff6d6d'], ['#a9c3ee', '#ffffff'], ['#1550d8', '#58b4ff']];
  const float = (thin, B = 'air') => (A, E, w, c, v) => { const b = toward(A, E), l = b.long, [low, high] = INKS[c], L = 6 - v * 2, h = w * thin; if (h < .8) return; K()[B].strip(L, A, b, [[0, 0, h * .55, h * .55], [l * .2, 0, h, h], [l * .8, 0, h, h], [l, 0, h * .55, h * .55]], low); K()[B].strip(L + 1, A, b, [[l * .06, h * .26, h * .3, h * .3], [l * .24, h * .26, h * .58, h * .58], [l * .76, h * .26, h * .58, h * .58], [l * .94, h * .26, h * .3, h * .3]], high); };
  const cord = (thin, B = 'air') => P => { for (let i = 1; i < P.length; i++) { const b = toward(P[i - 1], P[i]); K()[B].strip(1, P[i - 1], b, [[-1, 0, 4.5 * thin, 4.5 * thin], [b.long + 1, 0, 4.5 * thin, 4.5 * thin]], D.C.LIT); } };
  const netting = q => { D.use('snorkel'); const left = 1 - q.end, W = S.flown(q, q.wide), thin = left ** .6; if (left <= .02) return; behind(spot(q.C, q.b, -40, 0), 190 * q.open, .7 * left);
    /* a sheet of water hangs between the ropes, so the net is one big shape */
    for (let i = 0; i < 12; i++) { const u0 = i / 6 - 1, u1 = u0 + 1 / 6, A = W((u0 + u1) / 2, 0), E = W((u0 + u1) / 2, 1), b = toward(A, E), w = Math.hypot(...W(u0, .5).map((c, j) => c - W(u1, .5)[j])) * .5; K().air.strip(0, A, b, [[0, 0, w, w], [b.long, 0, w, w]], i % 3 === 1 ? D.C.LIT : D.C.DEEP, .34 * left); }
    /* water torn off its back edge, longest at the two ends */
    const s = held(q.t, 20), g = dice(q.seed + s); for (const [u, l, w] of [[-1, 130, 13], [-.52, 74, 9], [.1, 92, 10], [.55, 62, 8], [1, 145, 14]]) { const A = W(u, Math.abs(u) === 1 ? .1 : 1); flat(K().air, A, q.b, kite(0, 0, Math.PI + g(-.08, .08), l * g(.8, 1.15) * q.open * left, w * thin, .16), { heat: .4, lead: 0 }); }
    S.ropes(W, q.open ** .5 * (1 - .2 * q.end), float(thin), cord(thin)); };

  /* the first two shots of her R: a fan of thick streams that fall on the street, over exactly the ground they hit */
  const fan = (e, u) => { const gun = tip(u, 'sniper', e.dx, e.dy), m = e.n === 1 ? 1.5 : 1.3; play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, .28, (q, t) => { kick(gun, q.b, m, t, .28); }, { color: 'snorkel' });
        S.spray(e, u, (q, b, o) => { const L = b.long, x0 = o.tail * L, x1 = o.head * L, s = held(o.t, 20), g = dice(q.seed + s), w = o.fat * (1 - .6 * o.tail), B = K().air, C = q.gun; if (x1 - x0 > 30) { water(B, C, b, line(i => { const f = near1(i); return [mix(x0, x1, f), Math.sin(f * 7 + q.seed + s * .8) * w * .22 * (1 - f)]; }, i => { const f = near1(i), k = w * (f > .94 ? Math.sqrt(Math.max(0, 1 - ((f - .94) / .06) ** 2)) : .24 + .76 * (f / .94) ** 1.1); return [k * (f < .7 ? .75 : 1), k * (f < .45 ? .7 : 1)]; }, 26), { ghost: 34, white: .8 }); if (o.fat > 22 && o.head < 1) { flat(B, C, b, kite(x1 - w, w * .5, Math.PI - .2, w * 4 * g(.8, 1.2), w * .3, .25), { heat: .3 }); flat(B, C, b, kite(x1 - w * 1.8, -w * .5, Math.PI + .24, w * 3.2 * g(.8, 1.2), w * .3, .25), { heat: .3 }); K().flame.put(2, spot(C, b, x1 - w * 3.2, 0), b, w * 3.2, w * 1.5, q.seed, s * .15 % 1, { heat: .6 }); } }
          /* it lands: a low splash that goes on the way it flew */
          if (o.land > 0 && o.land < .5) D.under(() => { const T = o.land, p = pop(T), z = leave(T, .12, .46), m = o.fat / 30, E = [q.E[0], q.E[1], 6], side = q.dx < 0 ? -1 : 1, lean = q.dx * .55; for (const [a, l, w2, bend] of o.fat > 22 ? [[.1, 112, 21, .2], [.75, 78, 16, .4], [-.7, 84, 16, -.4]] : [[.3, 84, 17, .3], [-.45, 62, 13, -.3]]) tongue(K().top, 3, E, CARD, Math.PI / 2 - lean - a * side, l * m ** .4 * p, w2, { bend: -bend * side, k: z, heat: .8 }); }); },
          (q, t, k) => { const a = clamp((2 - t) / 1.1, 0, 1), P = S.wedge(e.r, e.deg, k), h = e.deg * D.RAD, C = [e.x, e.y, 4], edge = 1 - leave(t, .2, .55); K().low.strip(0, C, q.f, P, D.C.GHOST, .36 * a); if (edge > 0) { K().low.strip(1, C, q.f, P, D.C.DEEP, .22 * edge); for (const s of [1, -1]) K().low.strip(2, C, turned(q.f, h * s), kite(60, 0, 0, (e.r - 60) * k, 7 * edge, .75), D.C.LIT); const r = e.r * k; K().low.strip(2, C, q.f, arc(0, 0, r - 5, -h, h, 9 * edge, .5, 14), D.C.LIT); } }); };

  /* ---------- the whistle ---------- */
  /* a ring of sound: three uneven crescents racing out, with pieces torn off that fly on ahead of it */
  const sound = (q, r, w, k, seed) => { const g = dice(seed), B = K().low, C = [q.ix, q.iy, 6], go = 1 - k ** 3, a0 = g(0, TAU); for (const [a, long, m] of [[0, 2.35, 1], [2.55, 1.35, .62], [4.15, 1.75, .85]]) { const s = a0 + a, e = s + long * (.75 + .25 * go), th = w * m * go ** .8, P = arc(0, 0, r - th * .4, s, e, th, .6, 26); B.strip(2, C, GROUND, arc(0, 0, r - th * 1.5, s - .12, e - .1, th * 1.05, .6, 26), D.C.GHOST, .4 * go); flat(B, C, GROUND, P, { heat: 1.2 * go, lead: .5 });
      for (const f of [.3, .62, .95]) { const t = mix(s, e, f), x = Math.cos(t), y = Math.sin(t), o = r - th * .4; flat(B, C, GROUND, kite(x * o, y * o, t + .75, th * (f > .9 ? 2.6 : 1.7), th * .3, .25), { heat: .5, lead: 0 }); } } };

    /* over her head: a call to stop, and the sound leaving her mouth to both sides */
    const shout = u => { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .62, (q, t) => { const [x, y] = at(u), p = pop(t, .04), z = leave(t, .34, .6), H = [x, y, 316 + (u.z || 0)], M = [x, y, 172 + (u.z || 0)], B = K().top, m = p * (1 - .55 * z), thin = (1 - z) ** .8, tilt = turned(CARD, -.1 + .05 * Math.sin(held(t, 16) * 2.1) * (1 - z)); behind(H, 95, .7 * (1 - t / .62));
        const mark = (s, w) => [[0, -16 * s, 4 * w, 5 * w], [0, 4 * s, 10 * w, 9 * w], [0, 34 * s, 16 * w, 13 * w], [0, 47 * s, 13 * w, 17 * w], [0, 50 * s, 0, 0]].map(([a, h, l, r]) => [h * m, a, l * thin, r * thin]), S1 = { u: tilt.v, v: tilt.u.map(c => -c) };
        B.strip(2, spot(H, tilt, -7, -5), S1, mark(1.08, 1.12), D.C.GHOST, .5 * thin); B.strip(3, H, S1, mark(1, 1), D.C.DEEP); B.strip(4, H, S1, mark(.92, .72), D.C.LIT); B.strip(5, H, S1, mark(.84, .36), D.C.CORE); for (const [r, c, L] of [[10, D.C.DEEP, 3], [7, D.C.LIT, 4], [3.5, D.C.CORE, 5]]) B.strip(L, spot(H, tilt, 0, -33 * m), tilt, [[-r * thin, 0, 0, 0], [0, 0, r * .95 * thin, r * .95 * thin], [r * thin, 0, 0, 0]], c);
        for (const s of [1, -1]) for (const [d, w, late] of [[62, 15, 0], [96, 10, .05]]) { const T = t - late, o = d * (.35 + .75 * pop(T, .05)); if (T > 0) flat(B, M, CARD, arc(0, 0, o, (s > 0 ? 0 : Math.PI) - .62 * s, (s > 0 ? 0 : Math.PI) + .5 * s, w * (1 - leave(T, .12, .36)), .55, 14), { heat: .8 }); } }, { color: 'snorkel whistle' }); };

  return {
    show: {
      ppump(e, u) { charge(u, u.st > 0 || (u.key && u.cast && u.act === 'soak') ? 'sniper' : 'pistol', .2, 1); return false; },
      pqhit(e) { splash(e, 1); },
      pqpop(e) { const t0 = S.near(e.x, e.y), m = size(t0); play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 1.5, (q, t) => { const C = [e.x, e.y, 92], SNAP = .07, B = K().top;
        /* the streams snap shut, and then it all goes out at once */
        if (t < SNAP) { const k = t / SNAP; behind(C, 200, .8); for (let i = 0; i < 3; i++) { const a = env.NOW * 3 + i * TAU / 3 + k * 2.4; water(K().air, C, GROUND, arc(0, 0, 80 * m * (1 - .7 * k), a - 1.9, a, 17 * m, .8, 20)); } return; }
        const T = t - SNAP, p = pop(T, .04), z = leave(T, .26, .62), g = dice(q.seed); puddle(e.x, e.y, 118 * m * out(T / .12), clamp((1.4 - T) / .7, 0, 1), q.seed); behind(C, 330, Math.max(0, 1 - T / .32));
        if (T < .5) { const r = 215 * (.3 + .75 * out(T / .26)); K().street.put(4, [e.x, e.y, 6], GROUND, r, r, q.seed, T / .5, { heat: 1.1 }); } if (T < .6) { const r = 168 * (.35 + .65 * p); K().flame.put(0, C, CARD, r * 1.12, r * 1.12, q.seed + 4, .03 + .9 * z, { ghost: 1, alpha: .45 * (1 - z) }); K().flame.put(0, C, CARD, r, r, q.seed, .02 + .24 * out(T / .2) + .74 * z, { heat: T < .06 ? 2 : 1 }); }
        for (const [a, l, w, bend, h] of [[1.2, 275, 38, -.35, 1], [2.25, 205, 31, .45, .9], [.32, 215, 33, .4, .9], [3.3, 165, 24, -.5, .5], [-.62, 150, 23, .35, .5], [4.35, 122, 18, .4, .4]]) tongue(B, 3, C, CARD, a + g(-.08, .08), l * p, w, { bend, k: .16 * out(T / .3) + .84 * z, heat: h, from: 14 });
        if (T < .1) B.round(7, C, CARD, 58 * (1 - T / .1) ** .6, PALE); drops(q, C, CARD, T, 15, 1.4, 2, 1900, 9); }, { color: 'snorkel', under: true }); },
      /* whoever is slowed: the sound closes round their legs and sinks into the street */
      pmope(e) { const t0 = e.t && typeof e.t === 'object' ? e.t : S.near(e.x, e.y), m = size(t0); play({ x: e.x, y: e.y }, .75, (q, t) => { const [x, y] = t0 ? at(t0) : [e.x, e.y], z = leave(t, .3, .75); for (const [h, r, w, a, late] of [[82, 78, 15, 0, 0], [46, 92, 19, 2.2, .05], [16, 104, 14, 4.1, .1]]) { const T = t - late, k = pop(T, .05); if (T <= 0) continue; for (const o of [0, Math.PI]) flat(K().air, [x, y, Math.max(6, h * (1 - z))], GROUND, arc(0, 0, r * m * (2 - Math.min(1.05, k)) * (1 - .1 * z), a + o - T * 1.6, a + o + 1.9 - T * 1.6, w * (1 - z) ** .8 * Math.min(1, k), .6, 18), { heat: 1 - z }); } }, { color: 'snorkel whistle' }); },
      pehit(e, u) { S.wrap(e, u, (q, t, m, W, P) => { const thin = (1 - m.end) ** .7, big = m.big, C = [P[0], P[1], P[2] + 92 * big]; behind(C, 150 * big, .55 * (1 - m.end)); if (t < 1.3) D.under(() => puddle(P[0], P[1], 84 * big * out(t / .2), clamp((1.3 - t) / .5, 0, 1), q.seed));
          /* the catch: water squeezed out to both sides and on */
          const T = m.hit + .05; if (T > 0 && T < .5) D.under(() => { const p = pop(T), z = leave(T, .14, .45); for (const [a, l, w, bend] of [[.2, 165, 26, .2], [1.25, 120, 20, -.5], [-1.2, 128, 21, .5], [2.6, 84, 14, .3]]) tongue(K().top, 3, C, q.w, a, l * big * p, w * big, { bend, k: z, heat: .7, from: 34 * big }); });
          S.ropes(W, .86 * big, float(thin), cord(thin * big));
          /* at the end nothing flies off: it turns to a little mist that rises */
          if (m.end > 0) for (let i = 0; i < 6; i++) { const A = W(i / 3 - .85, i % 3 / 2), l = 34 * Math.sin(Math.PI * m.end); K().air.strip(3, [A[0], A[1], A[2] + 40 * m.end], CARD, kite(0, 0, Math.PI / 2, l, 6 * (1 - m.end), .4), i % 2 ? D.C.LIT : D.C.CORE, .8); } }); },
      pr1: fan,
      pr2: fan,
      /* the rifle draws in as much as it can hold */
      pr3c(e, u) { charge(u, 'sniper', .54, 1.75); },
      /* where it will go: a dark wet lane with a bank of water on each side, and waves running down the middle to its end */
      scope(e) { const { C, b, half, to, tight, waves } = S.lane(e), B = K().low, s = held(e.t, 20), P = (w, x0 = 60) => line(f => [mix(x0, to, f), 0], f => w * Math.min(1, f * 9) * Math.sqrt(Math.max(0, 1 - Math.max(0, (f - .97) / .03) ** 2)), 40);
        B.strip(0, C, b, P(half), D.C.GHOST, .34 + .16 * tight); for (const y of [1, -1]) { const bank = (w, m) => line(f => [mix(70, to - 14, f), y * (half - 5 - w * .5 + 2.5 * Math.sin(f * 31 - s * 1.3 + y))], f => w * m * leaf(f, .8), 40); B.strip(1, C, b, bank(7 + 4 * tight, 1), D.C.DEEP); B.strip(2, C, b, bank(7 + 4 * tight, .45), D.C.LIT); }
        const w = 5 + 11 * tight; B.strip(3, C, b, line(f => [mix(70, to - 30, f), 3 * Math.sin(f * 24 - s)], f => w * leaf(f, .82), 40), D.C.DEEP); B.strip(4, C, b, line(f => [mix(80, to - 50, f), 3 * Math.sin(f * 24 - s)], f => w * .5 * leaf(f, .8), 40), D.C.LIT);
        waves.forEach(([x, k], i) => { const m = k * (i % 2 ? .78 : 1); for (const y of [1, -1]) flat(B, C, b, kite(x + 34 * m, y * 3, Math.PI - y * .3, 118 * m, 11 * m, .22), { heat: .4 + .5 * tight, lead: .3 }); });
        flat(B, C, b, arc(to - half, 0, half - 5, -1.35, 1.2, 10 + 5 * tight, .55, 18), { heat: 1 }); },
      pr3(e, u) { const gun = tip(u, 'sniper'); play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .5, (q, t) => { const p = pop(t), k = leave(t, .12, .46), B = K().top; behind(gun, 260, .95 * Math.max(0, 1 - t / .26)); for (const [a, l, w, bend] of [[.46, 215, 32, .3], [-.8, 128, 22, -.4], [2.15, 84, 15, .4], [-2.5, 140, 18, -.3]]) tongue(B, 3, gun, q.w, a, l * p, w, { bend, k, heat: .8, from: 6 }); if (t < .08) B.round(7, gun, q.b, 42 * (1 - t / .08) ** .5, PALE); }, { color: 'snorkel', under: true }); },
      pr3hit(e) { play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 1.7, (q, t) => { const p = pop(t, .038), z = leave(t, .3, .7), C = spot(q.E, q.w, 40 * out(t / .3), 0), B = K().top, g = dice(q.seed); puddle(e.x + q.dx * 90, e.y + q.dy * 90, 130 * out(t / .15), clamp((1.6 - t) / .7, 0, 1), q.seed); behind(C, 380, Math.max(0, 1 - t / .35));
        if (t < .68) { const r = 178 * (.35 + .65 * p); K().flame.put(0, spot(C, q.w, -36, 0), CARD, r * 1.13, r * 1.13, q.seed + 4, .03 + .9 * z, { ghost: 1, alpha: .45 * (1 - z) }); K().flame.put(0, spot(C, q.w, -24, 0), CARD, r, r, q.seed, .02 + .24 * out(t / .2) + .74 * z, { heat: t < .07 ? 2 : 1 }); }
        /* it went right through: one huge tongue on the far side, the others beside it, a little comes back */
        for (const [a, l, w, bend, h] of [[.03, 400, 54, -.08, 1], [.46, 275, 38, -.3, .9], [-.5, 300, 40, .32, .9], [1.05, 175, 26, -.45, .5], [-1.15, 160, 25, .5, .5], [2.7, 112, 17, .3, .4]]) tongue(B, 3, C, q.w, a + g(-.04, .04), l * p, w, { bend, k: .14 * out(t / .3) + .86 * z, heat: h, from: 8 });
        if (t < .1) B.round(7, C, q.w, 62 * (1 - t / .1) ** .6, PALE); drops(q, C, q.w, t, 16, 0, .8, 2500, 10); }, { color: 'snorkel', under: true }); const c = D.cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }); ring(c, 30, 150, 24, .42); ring(c, 130, 105, 17, .36); }
    },
    basic: { loose() {}, hit() {} },
    shot: {
      squirt(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'); stream(q, LONG.q, 31, { fins: 4 }); hanging(q, 62, 27); if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .22, (p, t) => kick(gun, p.b, 1.1, t, .22), { color: 'snorkel' }); },
      auto(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'), big = s.big; if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, big ? .3 : .16, (p, t) => kick(gun, p.b, big ? 1.8 : .6, t, big ? .3 : .16), { color: 'snorkel' }); if (!big) return stream(q, LONG.a, 15, { fins: 2, wake: 0 });
        /* the big one is a lance: long, straight and pointed, with blades of water peeling off its sides */
        const l = S.run(q, LONG.big, 40), st = held(q.t, 20), g = dice(q.seed + st), B = K().top, C = q.C, b = q.b; behind(spot(C, b, -40, 0), 165, .8); K().air.beam(0, C, b, -l * 1.05, 40, 66, D.C.DEEP, .7, .25); water(B, C, b, body(74, l + 60, 33, dice(q.seed), { nose: 120, sharp: .1 }), { ghost: 46, white: 1.2 }); B.strip(6, C, b, kite(70, 0, Math.PI, 150, 9, .3), D.C.CORE);
        for (let i = 0; i < 5; i++) { const n = Math.floor(q.went / 84) - i, side = n % 2 ? 1 : -1, d = dice(q.seed + n), k = (q.went / 84 - Math.floor(q.went / 84) + i) / 5; if (n < 1 || k > 1) continue; const A = [q.x + q.dx * (n * 84 + 10), q.y + q.dy * (n * 84 + 10), 95]; tongue(B, 2, A, b, side * d(.35, .6), d(95, 135) * pop(k * .3 + .03), 19, { bend: side * .4, k: k ** 1.6, heat: .5, from: 16 }); } },
      blob(q, s) { S.net.fly(q, s); netting(q); if (q.once('kick')) { const gun = q.gun; play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .26, (p, t) => kick(gun, p.b, 1.5, t, .26), { color: 'snorkel' }); } },
      /* the last shot of her R: the biggest thing she has. A heavy head, a ribbon winding round it, and rings that stay in the air */
      snipe(q, s) { D.use('snorkel'); S.from(q, s, 'sniper'); const st = held(q.t, 24), l = S.run(q, LONG.r, 40), C = q.C, b = q.b, B = K().top, F = K().flame, full = Math.min(1, l / 300), w = 50; behind(C, 250, .95); K().air.beam(0, C, b, -l * 1.1, 60, 110, D.C.DEEP, .8, .25);
        F.put(2, spot(C, b, 10 - 250 * full, 0), b, 250 * full, 98, q.seed + 5, (st - 2) * .17 % 1, { ghost: 1, alpha: .5 }); F.put(2, spot(C, b, 46 - 215 * full, 0), b, 215 * full, 84, q.seed, st * .17 % 1, { heat: .85 }); water(B, C, b, body(86, l + 40, w, dice(q.seed), { wave: 3, nose: 130, sharp: .7, n: 30 }), { ghost: 0, white: 1.1 }); B.strip(6, C, b, line(f => [74 - 120 * f, 20 * Math.sin(f * 2.6)], f => 7 * leaf(f, .4), 12), D.C.CORE);
        for (const [o, m] of [[0, 1], [Math.PI, .7]]) K().top.strip(m === 1 ? 6 : 2, C, b, line(f => [20 - f * l * .82, (22 + 46 * f) * Math.sin(f * 11 - st * 1.1 + o)], f => 1 + 13 * m * Math.abs(Math.cos(f * 11 - st * 1.1 + o)) * (1 - f) ** .6, 34), m === 1 ? D.C.LIT : D.C.DARK, .85);
        q.next ??= 60; while (q.next < q.went) { const n = Math.round(q.next / 230); ring(q, q.next, n % 2 ? 98 : 132, n % 2 ? 15 : 22, .55); q.next += 230; } }
    },
    gone: {
      squirt(q) { if (q.gun) drain(q, LONG.q, 31, .16); },
      auto(q, s) { if (!q.gun) return; const e = { x: q.C[0] + q.dx * 25, y: q.C[1] + q.dy * 25, dx: q.dx, dy: q.dy }; if (!s.big) { drain(q, LONG.a, 15, .1); return splash(e, .5, .36); } drain(q, LONG.big, 33, .15);
        /* the lance breaks on them: the water goes up and to the sides */
        play(e, .8, (p, t) => { const C = p.E, k = leave(t, .22, .6), o = pop(t, .038), g = dice(p.seed); behind(C, 280, Math.max(0, 1 - t / .3)); if (t < .5) { const r = 132 * (.4 + .6 * o); K().flame.put(0, C, CARD, r, r, p.seed, .03 + .24 * out(t / .2) + .7 * k, { heat: t < .06 ? 1.8 : .9 }); }
          for (const [a, l, w, bend, h] of [[1.75, 235, 32, .25, 1], [1.05, 195, 30, -.3, .9], [2.75, 150, 23, .45, .6], [.2, 170, 25, .4, .6]]) tongue(K().top, 3, C, CARD, a + g(-.06, .06), l * o, w, { bend, k: .15 * out(t / .3) + .85 * k, heat: h, from: 10 }); tongue(K().top, 2, C, p.w, 0, 215 * o, 30, { k: .15 * out(t / .3) + .85 * k, heat: .6 }); if (t < .09) K().top.round(7, C, CARD, 46 * (1 - t / .09) ** .6, PALE); drops(p, C, CARD, t, 10, 1.4, 1.4, 1500, 8); }, { color: 'snorkel', under: true }); },
      blob(q) { S.net.gone(q, netting); },
      snipe(q) { if (!q.gun) return; drain(q, LONG.r, 50, .2);
        /* its whole way stays in the air for a moment as one line, then tears into pieces that get shorter */
        const A = q.gun, b = toward(A, [q.C[0], q.C[1], 95]), L = b.long; play({ x: q.x, y: q.y, dx: q.dx, dy: q.dy }, .5, (p, t, k) => { const z = leave(t, .08, .5), g = dice(p.seed); for (let d = 40, i = 0; d < L; i++) { const l = g(130, 290), w = g(5, 12) * (1 - z), m = Math.min(l, L - d) * (1 - .8 * z); if (w > .5) K().air.strip(i % 3 ? 3 : 4, A, b, line(f => [d + (l - m) * .7 + m * f, (i % 2 ? 9 : -9) * z], f => w * leaf(f, .6), 8), i % 3 ? D.C.LIT : D.C.CORE); d += l * .93; } }, { color: 'snorkel' }); }
    },
    zone: { toot(q, z0) { if (q.once('shout')) { const u = typeof z0.own === 'object' ? z0.own : env.unitOf(z0.own); if (u && u.fx != null) shout(u); } D.use('snorkel whistle'); const T = .4, t = q.t, R = q.r; for (const [i, w] of [[0, 40], [1, 23]]) { const u = t - i * .15, k = u / T; if (u <= 0 || k >= 1.35) continue; const r = R * out(k, 2.2); sound(q, r, w * (.5 + .5 * Math.min(1, k * 4)), clamp((k - .72) / .63, 0, 1), q.seed + i * 5); }
      /* how far it reaches, drawn the moment it gets there */
      const z = clamp((t - .16) / .1, 0, 1) * (1 - leave(q.k, .6, 1)); if (z > 0) for (let i = 0; i < 4; i++) K().low.strip(3, [q.ix, q.iy, 5], GROUND, arc(0, 0, R - 2, q.seed + i * TAU / 4, q.seed + i * TAU / 4 + 1.35, 5.5 * z, .5, 18), D.C.LIT); } },
    on(t, x, y, dt, m) {
      const up = t.z || 0, big = size(t);
      if (t.wetT > 0 || (m.drops && m.drops.length)) { D.use('snorkel'); S.wet(t, x, y, dt, m, (P, a, r) => { drop(K().air, 3, P, CARD, 0, 0, -Math.PI / 2, 25 * r * Math.min(1, .5 + a * 2), 6.4 * r, D.C.DEEP); drop(K().air, 4, P, CARD, 0, -2, -Math.PI / 2, 14 * r, 3.4 * r, D.C.LIT); }, (q, k) => { const a = 1 - k ** 2, C = [q.x, q.y, 4]; K().low.strip(1, C, q.f, line(f => [f * 40 - 20, 0], f => (f < .45 ? 7.5 : 11) * Math.sqrt(Math.max(0, 1 - ((f < .45 ? f / .45 - .5 : (f - .45) / .55 - .5) * 1.9) ** 2)), 14), D.C.DEEP, .75 * a); K().low.strip(2, C, q.f, kite(2, 2, 0, 14, 4, .5), D.C.LIT, .9 * a); }); }
      if (t.kind !== 'champ') return;
      if (t.snQ || m.mark) { const left = !t.dead && t.snQ ? t.snQ.t : 0, [k, a, beat] = S.sign(m, 'mark', left, dt); if (k > 0) { D.use('snorkel'); const run = env.NOW * 3, wide = 1 + .9 * Math.max(0, 1 - a / .22) ** 2 + .5 * (1 - k) + (t.snE ? .28 : 0), C = [x, y, up + 88 * big]; behind([x, y - 8, up + 80 * big], 125 * big, .5 * k);
        /* three streams chase each other round them, one clearly the biggest */
        for (const [o, long, w, r, h] of [[0, 1.9, 19, 80, 0], [2.25, 1.45, 14, 74, 13], [4.25, 1.3, 12, 86, -14]]) { const e = run + o, tilt = { u: [1, 0, 0], v: [0, .97, .1 * Math.sin(run * .3 + o)] }, P = arc(0, 0, r * big * wide, e - long, e, w * big * k * (1 + .35 * beat), .82, 22); water(K().air, [C[0], C[1], C[2] + h * big], tilt, P, { white: 1 + .7 * beat }); } } }
      if (t.snE || m.sight) { const [k, a, beat] = S.sign(m, 'sight', !t.dead && t.snE ? t.snE.t : 0, dt); if (k > 0) { D.use('snorkel whistle'); const s = 46 * k * (1 - .14 * beat) * (a < .3 ? .55 + .45 * pop(a, .06) + .9 * Math.max(0, 1 - a / .12) : 1), C = [x, y, up + 345 + 5 * Math.sin(env.NOW * 4)], turn = .9 * Math.max(0, 1 - a / .2) ** 2, b = turned(CARD, turn), B = K().top; behind(C, s * 1.7, .22 * k); for (let i = 0; i < 4; i++) { const d = i * Math.PI / 2; flat(B, C, b, kite(Math.cos(d) * s * 1.55, Math.sin(d) * s * 1.55, d + Math.PI, s * 1.12, s * .2, .22), { heat: .8, lead: .1 }); flat(B, C, b, arc(0, 0, s, d + .3, d + 1.27, s * .13, .5, 10), { heat: .4 }); } } }
    },
    step() { S.reach((c, r, a0, a1, w, k) => { if (k > .02) water(K().low, [c.x, c.y, 7], GROUND, arc(0, 0, r, a0, a1, w * k, .8, Math.max(10, Math.min(60, Math.ceil(r * Math.abs(a1 - a0) / 16)))), { L: 3 }); }); },
    off: ['wet', 'mark', 'sight', 'reach']
  };
};
