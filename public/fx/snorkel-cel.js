'use strict';
/* snorkel in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Everything of hers is water: a fat head, a long tail that gets paler the further back it is (Cameron likes that about her Q), and pieces that tear off and stay behind.
   Two things are not blue: the whistle is yellow, and the net is the red, white and blue lane rope */
/* what both of her styles share: where things are, not how they look */
window.SnorkelWater = (D, { ink, ball, bits, hard = false, fast = 1 } = {}) => {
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
  const reach = (stream, point) => { const lock = window.ServoLock; if (!lock || !lock.wet) return; const { rings, arc } = lock.wet(), run = env.NOW * .7; D.use('snorkel'); for (const q of rings) for (let i = 0; i < 4; i++) point(q, run + i * TAU / 4, q.r, 8 * q.w / 3.4, Math.min(q.k, 1 - q.out));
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
  /* ---------- drawn shapes. Every effect has a leading shape of its own, so you know it in black on white:
       pistol beads, squirt a comet with holes, its splash a crown, the mark a bubble, its pop a spire out of a cup, whistle a jagged line of sound, slowed posts that sink, big attack a harpoon,
       its hit two wings, first spray a hand, second a braid, sniper a screw, its hit a wedge of splinters. Before adding one, look that nothing here has its outline.
     A shape is a list of [x, upper edge, lower edge]. form(upper, lower) makes one from two drawn lines of [x, y]: round between the points in style 2, straight in style 5 (or with sharp) ---------- */
  const read = (P, x, sharp) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i], k = (x - a) / (b - a || 1); return mix(p, q, sharp ? k : k * k * (3 - 2 * k)); } return P[P.length - 1][1]; };
  const form = (top, low, { sharp = hard, n = sharp ? 2 : 5 } = {}) => { const xs = [...new Set([...top, ...low].map(p => p[0]))].sort((a, b) => a - b), X = xs.flatMap((x, i) => i ? Array.from({ length: n }, (_, j) => mix(xs[i - 1], x, (j + 1) / n)) : [x]); return X.map(x => { const t = read(top, x, sharp), b = read(low, x, sharp); return [x, Math.max(t, b), b]; }); };
  /* the same above and below */
  const even = (P, o) => form(P, P.map(([x, y]) => [x, -y]), o);
  const move = (F, { x = 0, y = 0, sx = 1, sy = 1 } = {}) => F.map(([a, t, b]) => [x + a * sx, y + t * sy, y + b * sy]);
  /* a paler shape inside one: k how high of it, kx how long, measured from fx, dy moved up by this much of its height */
  const height = (F, x, i) => { if (x <= F[0][0]) return F[0][i]; let j = 1; while (j < F.length - 1 && F[j][0] < x) j++; const a = F[j - 1], b = F[j]; return mix(a[i], b[i], clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1)); };
  const inner = (F, k, kx = 1, fx = 0, dy = 0) => F.map(([x, t, b]) => { const m = (t + b) / 2 + dy * (t - b), h = (t - b) / 2 * k, X = fx + (x - fx) * kx; if (kx === 1) return [X, m + h, m - h]; const T = Math.min(m + h, height(F, X, 1)); return [X, T, Math.min(T, Math.max(m - h, height(F, X, 2)))]; });
  /* round holes that eat a shape: [x, y, half as long, half as high]. Gives what is above them and what is below */
  const eaten = (F, holes, more = 0) => { const H = holes.filter(h => h[2] + more > 1).sort((a, b) => a[0] - b[0]); if (!H.length) return [F]; const at = (x, i) => { let j = 1; while (j < F.length - 1 && F[j][0] < x) j++; const a = F[j - 1], b = F[j]; return mix(a[i], b[i], clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1)); }, x0 = F[0][0], x1 = F[F.length - 1][0];
    const X = [...new Set([...F.map(f => f[0]), ...H.flatMap(([x, , rx]) => [-1, -.92, -.7, -.38, 0, .38, .7, .92, 1].map(v => x + v * (rx + more)))])].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b), line = H.map(h => [h[0], h[1]]);
    const rows = X.map(x => { const t = at(x, 1), b = at(x, 2), y = clamp(read(line, x, true), b, t); let h = -1.2; for (const [hx, , rx, ry] of H) { const v = (x - hx) / (rx + more); if (Math.abs(v) < 1) h = Math.max(h, (ry + more) * Math.sqrt(1 - v * v)); } return [x, t, b, y, h]; });
    return [rows.map(([x, t, , y, h]) => [x, t, Math.min(t, y + h)]), rows.map(([x, , b, y, h]) => [x, Math.max(b, y - h), b])]; };
  const paint = (B, L, C, b, F, color, alpha = 1, grow = 0) => B.strip(L, C, b, F.map(([x, t, l]) => t - l > .05 ? [x, 0, t + grow, grow - l] : [x, 0, t, -l]), color, alpha);
  /* a shape that lies across the way something flies and grows forward */
  const ahead = q => ({ u: q.w.v, v: q.w.u });

  /* the light behind something big: a flash in style 2, in style 5 it stays as long as the shape does */
  const aura = (C, r, a, z) => { const k = hard ? Math.max(a, .6 * (1 - z)) : a; if (k > .01) behind(C, r, k); };

  /* rings of water on the street, whole at first, then torn into pieces */
  const ripple = (x, y, r, t, life = .6) => { const B = D.K.low; for (const [i, late, m] of [[0, 0, 1], [1, .07, .62]]) { const k = (t * fast - late) / life; if (k <= 0 || k >= 1) continue; const R = r * m * (.35 + .65 * D.out(k, 2.6)), w = r * .1 * Math.max(.34, (1 - k) ** 1.3), n = 5, open = 1 - .96 * leave(k, .12, 1); for (let j = 0; j < n; j++) { const a = j * TAU / n + i * 2.1 + .3 * Math.sin(j * 2.3), l = TAU / n * open + (k < .15 ? .1 : 0); B.strip(2 + i, [x, y, 5], D.GROUND, D.line(f => { const q = a + l * f; return [Math.cos(q) * R, Math.sin(q) * R]; }, f => w * (.75 + .45 * Math.sin(a * 1.3 + f * l)) * Math.min(1, .5 + 9 * Math.min(f, 1 - f)), 14), i ? D.C.DEEP : D.C.LIT, .9); } } };

  /* pistol: water breaks into beads on its way, a big one and smaller ones behind it */
  const beads = (q, len, m, end = 0) => { const l = Math.min(1, run(q, len, 12) / len) * (1 - end), n = 1 - .7 * end, w = 1 + .07 * Math.sin(q.t * 40); if (l < .08) return; behind(spot(q.C, q.b, -20, 0), 62 * m, .6 * n);
    ink('top', q.C, q.b, move(even(hard ? [[-128, 0], [-112, 5], [-96, 0], [-84, 0], [-62, 9], [-42, 2.5], [-8, 16], [22, 0]] : [[-132, 0], [-126, 5], [-117, 5], [-109, 0], [-98, 0], [-86, 9.5], [-72, 9.5], [-56, 3], [-44, 3.5], [-24, 14], [-4, 17], [12, 14], [20, 7], [23, 0]]), { sx: m * l, sy: m * n * w }), { k: [.62, 0], kx: [.9, .6], fx: -132 * m * l }); };
  /* what it does to them: one flat pat, and three beads that go on */
  const pat = (e, m = 1) => D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, .34, (q, t0) => { const t = t0 * fast, p = pop(t, .03), z = leave(t, .08, .3), C = spot(q.E, q.w, -4, 0), n = (1 - z) ** .8; if (t > .3) return; behind(C, 80 * m, .7 * (1 - t / .3)); ink('top', C, ahead(q), move(form([[-44, 0], [-34, 10], [-12, 13], [8, 22], [28, 11], [44, 0]], [[-44, 0], [-26, -8], [10, -9], [32, -6], [44, 0]]), { sx: m * p, sy: m * n }), { k: [.6, .25] }); for (const [a, d, r] of [[-.5, 62, 7], [.12, 88, 10], [.7, 56, 6]]) { const o = d * m * (.3 + .9 * D.out(t / .26)); ball('top', spot(C, q.w, Math.cos(a) * o, Math.sin(a) * o), r * m * n); } }, { color: 'snorkel' });

  /* squirt: a comet. A blunt heavy head, holes torn in its body, and a tail that comes apart into fingers */
  const comet = (q, len, end = 0) => { const l = Math.min(1, run(q, len, 14) / len) * (1 - end) ** 1.2, n = 1 - .5 * end, g = dice(q.seed + Math.floor(q.t * 18)), L = len; if (l * L < 14) return; behind(spot(q.C, q.b, -30, 0), 150, .7 * (1 - end));
    const o = { k: [.72, .42], kx: [.84, .52], fx: -L * l }, H = [[-34, 4, 27, 17], [-96, -5, 30, 19], [-156, 5, 25, 15]].map(([x, y, a, c], i) => { const s = .92 + .16 * Math.sin(q.t * 34 + i * 2.2); return [x * l + g(-3, 3), y, a * l * s, c * s]; });
    for (const [y0, y1, far, w] of [[15, 27, .74, 9], [-1, 3, 1, 12], [-17, -25, .58, 8]]) ink('top', q.C, q.b, form([[-L * far, y1], [-L * far * .8, y1 + w * .5], [-L * .5, y0 + w], [-L * .34, y0 + w]].map(([x, y]) => [x * l, y * n]), [[-L * far, y1], [-L * far * .8, y1 - w * .4], [-L * .5, y0 - w], [-L * .34, y0 - w]].map(([x, y]) => [x * l, y * n])), o);
    ink('top', q.C, q.b, move(form(hard ? [[-L * .46, 22], [-120, 30], [-112, 24], [-60, 33], [-52, 27], [4, 34], [44, 4]] : [[-L * .46, 24], [-128, 30], [-104, 26], [-62, 32], [-44, 28], [0, 36], [20, 33], [34, 22], [41, 4]], hard ? [[-L * .46, -23], [-86, -31], [-78, -24], [-20, -32], [8, -31], [44, -4]] : [[-L * .46, -25], [-100, -29], [-80, -25], [-24, -34], [12, -34], [33, -20], [41, -4]]), { sx: l, sy: n }), { ...o, holes: H }); };
  /* its splash: a crown that opens the way the water flew. The points let go of beads */
  const crown = (e, m = 1) => D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, .8, (q, t0) => { const t = t0 * fast, p = pop(t, .036), z = leave(t, .2, .56), C = spot(q.E, q.w, 12 + 34 * D.out(t / .3), 0), b = ahead(q), g = dice(q.seed); if (z >= 1) return; aura(C, 190 * m, .85 * Math.max(0, 1 - t / .25), z);
    const T = [[-90, 118], [-41, 158], [22, 205], [76, 134], [108, 88]], wide = .5 + .55 * p, high = p * (1 - .55 * z), top = [[-112, 52], ...T.flatMap(([x, y], i) => [[x - 13, 62], [x - 3, y], [x + 3, y], [x + 13, 60 + 6 * (i % 2)]]), [124, 40]].filter((a, i, l) => !i || a[0] > l[i - 1][0]), low = [[-112, 48], [-84, 6], [-40, -20], [6, -28], [54, -18], [96, 8], [124, 38]].map(([x, y]) => [x, y + 74 * z]);
    const F = move(form(top, low), { sx: m * wide, sy: m * high }), H = [[-66, 40, 9, 12], [-10, 30, 8, 15], [48, 44, 10, 12], [88, 40, 6, 9]].map(([x, y, a, c], i) => { const s = .35 + 2.1 * leave(t, .1 + i * .02, .5); return [x * m * wide, (y + 22 * z) * m * high, a * s * m, c * s * m]; }); ink('top', C, b, F, { k: [.7, 0], holes: H });
    T.forEach(([x, y], i) => { const o = (y + 16) * m * p + (60 + 110 * g()) * m * D.out(Math.max(0, t - .07) / .5, 2), n = 1 - leave(t, .24 + .05 * i % .13, .62); ball('top', spot(C, b, x * m * wide * (1 + .25 * t), o), [9, 11, 14, 10, 7][i] * m * n); }); }, { color: 'snorkel', under: true });

  /* the mark: they are caught in a bubble. Two swells of water run round in its skin. k how much of it is there, beat its last second */
  const bubble = (x, y, z, big, k, a, beat, wide = 1) => { const run = env.NOW * 3, C = [x, y, z + 92 * big], R = 96 * big * wide * (1 + .55 * Math.max(0, 1 - a / .2) ** 2) * (.55 + .45 * k) * (1 + .045 * beat), n = hard ? 9 : 48, skin = (o, w, from = 0, to = 1) => D.line(f => { const v = (from + (to - from) * f) * TAU + (hard ? run * .16 : 0), r = R - o + (hard ? 0 : 3.4 * Math.sin(v * 3 + run * 1.1) + 2.6 * Math.sin(v * 5 - run)); return [Math.cos(v) * r, Math.sin(v) * r * 1.04]; }, f => { const v = (from + (to - from) * f) * TAU, s = Math.max(0, Math.cos(v - run)) ** 4 + .75 * Math.max(0, Math.cos(v - run - 2.7)) ** 6; return (w + w * 1.7 * s) * k * big; }, Math.ceil(n * (to - from)) * (hard ? 1 : 1)); const g = D.CARD;
    D.under(() => { D.K.air.round(0, C, g, R * 1.02, D.C.DEEP, .2 * k); D.K.air.round(0, C, g, R * 1.5, D.C.DEEP, .4 * k, D.GLOW, .2); });
    const B = D.K.air; B.strip(3, C, g, skin(0, 5.5), D.C.DEEP); B.strip(4, C, g, skin(1, 2.6), D.C.LIT); if (hard) D.K.hot.strip(4, C, g, skin(1, 1.7), D.C.H2, .9);
    /* two small ones that hang on to it */
    for (const [v, m, o] of [[.12, .27, 1.2], [.045, .13, 1.13]]) { const P = spot(C, g, Math.cos(v * TAU) * R * o, Math.sin(v * TAU) * R * o + 4 * Math.sin(run + v * 9) * big), r = R * m, ring = w => D.line(f => { const a = f * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; }, f => w * k * big * (1 + .5 * Math.sin(f * TAU + 1)), hard ? 6 : 20); B.round(2, P, g, r, D.C.DEEP, .22 * k); B.strip(3, P, g, ring(4.4), D.C.DEEP); B.strip(5, spot(P, g, -r * .35, r * .3), D.turned(g, .7), [[-r * .3, 0, r * .12, r * .12], [r * .3, 0, r * .12, r * .12]], D.C.CORE, .95 * k); }
    /* the window it mirrors: two blunt panes, high on the left */
    for (const [f0, f1, w] of [[.29, .4, 8], [.43, .465, 7]]) B.strip(5, C, g, D.line(f => { const v = mix(f0, f1, f) * TAU; return [Math.cos(v) * R * .78, Math.sin(v) * R * .8]; }, () => w * big * k * (1 + .5 * beat), 8), D.C.CORE, .95); };
  /* its pop: a tall spire of water out of a low, crooked cup, rings on the street, and holes that eat it until only drops are left */
  const spire = (e, m = 1) => D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 1.1, (q, t0) => { const t = t0 * fast, C = [e.x, e.y, 6], b = D.CARD, g = dice(q.seed), up = pop(t - .015, .05) * (1 + .05 * D.out(t / .4)), z = clamp((t - .3) / .46, 0, 1), cup = pop(t, .03), low = 1 - leave(t, .3, .62); ripple(e.x, e.y, 190 * m, t0, .75); aura([e.x, e.y, 150], 300 * m, .9 * Math.max(0, 1 - t / .3), z);
    /* the skin of the bubble, thrown off in crooked flakes */
    if (t < .34) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + g(-.25, .25), o = (92 + 150 * D.out(t / .3)) * m, s = g(.7, 1.3) * m * (1 - leave(t, .1, .34)), P = spot([e.x, e.y, 92], b, Math.cos(a) * o, Math.sin(a) * o); ink('top', P, D.turned(b, a + 1.57 + g(-.4, .4) + t * g(-5, 5)), move(form([[-22, 2], [-9, 9], [8, 5], [20, 7]], [[-22, -4], [-4, -6], [12, -9], [20, 3]], { sharp: true }), { sx: s, sy: s }), { k: [.5, 0] }); }
    if (z < 1) { const wide = (.55 + .5 * D.out(t / .4)) * m, high = up * m, S = form([[-47, 0], [-44, 122], [-39, 158], [-33, 146], [-19, 226], [-2, 372], [3, 372], [14, 262], [21, 214], [28, 232], [38, 164], [45, 118], [50, 0]], [[-47, 0], [50, 0]], { sharp: true });
      const H = [[-31, 118, 7, 18, 0], [-14, 66, 6, 13, .1], [2, 176, 7, 24, .16], [21, 104, 8, 21, .04], [37, 60, 6, 15, .12]].map(([x, y, a, c, d]) => { const s = 1.15 * clamp((t - .2 - d) / .24, 0, 1) + 5.5 * leave(t, .5 + d * .3, .76); return [x * wide, y * high, a * s * m, c * s * m]; }); ink('top', C, b, move(S, { sx: wide, sy: high }), { pale: 1, k: [0, 0], holes: H }); }
    if (low > .03) { const w = (.5 + .6 * D.out(t / .16)) * m, h = cup * low * m, F = form([[-104, 92], [-92, 104], [-64, 82], [-42, 88], [-14, 54], [10, 46], [34, 74], [58, 118], [78, 122], [98, 84], [106, 44]], [[-104, 88], [-96, 38], [-64, 4], [-10, -12], [50, -6], [92, 22], [106, 42]]); ink('front', C, b, move(F, { sx: w, sy: h }), { k: [0, 0] });
      ink('front', C, b, move(form([[-94, 42], [-70, 62], [-30, 48], [2, 26], [22, -6]], [[-94, 40], [-64, 6], [-10, -10], [22, -8]]), { sx: w, sy: h }), { dark: 1, k: [0, 0] }); }
    for (let i = 0; i < 9; i++) { const a = g(-1, 1), v = g(330, 760) * m, T = t - g(.02, .2), r = g(5, 11) * m, hy = v * T - 900 * T * T + 60; if (T > 0 && hy > 4) ball('top', spot(C, b, a * 210 * T * m + a * 40, hy), r * (1 - leave(T, .3, .85))); } }, { color: 'snorkel', under: true });

  /* the whistle: a line of sound bent into a circle. It jumps in bursts, like the trill of a whistle with a pea, and goes flat as it dies. r its outer edge, high how far it jumps */
  const trill = (C, r, high, w, seed, spin = 0) => { const g = dice(seed), n = 2 * Math.round(clamp(r / 11, 14, 36)), many = 4, off = g(0, 1), P = []; for (let i = 0; i <= n; i++) { const f = i / n, a = f * TAU + spin, c = (f * many + off) % 1, up = Math.max(0, Math.sin(c * Math.PI * 1.5)) ** .8 * [1, .62, .88, .5][Math.floor(f * many + off) % many] + .07, s = (i % 2 ? 1 : -1) * high * up, h = w * (.6 + .7 * up); P.push([Math.cos(a) * (r - high - h), Math.sin(a) * (r - high - h), h - s, h + s]); }
    ink('street', C, D.GROUND, null, { raw: P, w }); };
  /* it hits their legs: posts of sound slam down round them and sink, one step after the other, like a volume turned down */
  const posts = (e, m, where) => D.play({ x: e.x, y: e.y }, .85, (q, t0) => { const t = t0 * fast, [x, y] = where(), n = 8, tall = [1, .5, .82, .36, .95, .6, .42, .74]; if (t > .8) return; D.under(() => D.K.low.round(0, [x, y, 4], D.GROUND, 104 * m, D.C.GHOST, .3 * (1 - leave(t, .4, .8))));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, T = t - .012 * (i * 3 % n), front = Math.sin(a) < 0, H = 150 * tall[i] * (front ? .62 : 1) * m, drop = Math.max(0, 1 - T / .07), step = Math.floor(clamp((T - .2) / .5, 0, 1) * 5 + 1e-6) / 5, h = H * (1 - step) * (T < .2 ? 1 + .12 * Math.exp(-T * 18) * Math.cos(T * 50) : 1), w = 10.5 * m, P = [x + Math.cos(a) * 88 * m, y + Math.sin(a) * 88 * m, 6 + 230 * drop]; if (T <= 0 || h < 6) continue;
      const draw = () => ink('top', P, D.CARD, form([[-w, h * .86], [w, h]], [[-w, 0], [w, 0]], { sharp: true, n: 1 }), { k: [.62, 0], kx: [.55, .26] }); front ? draw() : D.under(draw); } }, { color: 'snorkel whistle' });

  /* the big attack on somebody netted: a harpoon. A three cornered head, two pairs of barbs, a long shaft with water torn off it */
  const harpoon = (q, len, end = 0) => { const l = run(q, len, 30) * (1 - end), n = 1 - .6 * end, C = q.C, b = q.b, o = { k: [.6, .22], kx: [.92, .6], fx: -l }; if (l < 20) return; behind(spot(C, b, -20, 0), 175, .8 * n);
    for (const [x, m] of [[6, 1], [-86, .62]]) if (l > 60 - x) for (const s of [1, -1]) ink('top', spot(C, b, x, 0), { u: D.turned(b, s * -.5).u, v: D.turned(b, s * -.5).v.map(v => v * s) }, move(form([[-104, -4], [-60, 13], [-16, 17], [18, 6]], [[-104, -8], [-58, -5], [-14, -8], [18, -6]], { sharp: hard }), { sx: m, sy: m * n }), { k: [.55, 0] });
    ink('top', C, b, move(form([[-l, 2], [-l * .7, 7], [-l * .68, 12], [-l * .4, 9], [-l * .38, 14], [-30, 11], [-14, 14], [2, 36], [30, 27], [104, 1]], [[-l, -2], [-l * .82, -7], [-l * .55, -13], [-l * .53, -8], [-l * .2, -14], [-l * .18, -10], [-14, -14], [2, -36], [30, -27], [104, -1]], { sharp: true }), { sy: n }), o); };
  /* it lands: the water is split and stands up as two torn wings */
  const wings = e => D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, .8, (q, t0) => { const t = t0 * fast, p = pop(t, .04), z = leave(t, .22, .64), C = [e.x, e.y, 58], g = dice(q.seed); D.K.low.round(0, [e.x, e.y, 4], D.GROUND, 96 * p, D.C.GHOST, .34 * (1 - z)); if (z >= 1) return; aura([e.x, e.y, 110], 270, .85 * Math.max(0, 1 - t / .28), z);
    for (const [s, m, a] of [[1, 1, .62], [-1, .8, .5]]) { const c = D.turned(D.CARD, s * (a * p - .12 * z)), b = { u: c.u.map(v => v * s), v: c.v }, F = move(form([[8, 12], [40, 58], [92, 92], [150, 100], [214, 78], [262, 34]], [[8, -14], [36, -8], [58, 22], [74, -30], [98, 14], [118, -40], [142, 22], [166, -24], [186, 30], [210, 0], [226, 36], [262, 30]], { sharp: hard }), { sx: m * p, sy: m * p * (1 - .3 * z) });
      ink('top', C, b, F, { k: [.62, 0], holes: [[84, 42, 12, 9], [134, 50, 14, 11], [186, 56, 10, 8]].map(([x, y, w, h], i) => { const v = (.5 + 3.6 * leave(t, .12 + i * .03, .66)) * m; return [x * m * p, y * m * p, w * v, h * v]; }) }); } bits(q, [e.x, e.y, 90], D.CARD, t, 8, 1.57, 1.3, 1300); }, { color: 'snorkel', under: true });

  /* the first spray: one sheet of water that opens like a hand. The second: two streams wound round each other. sheet(e, u) draws whichever it is, over exactly the ground it hits */
  const HAND = [[-.8, .84], [-.42, .97], [-.02, .9], [.38, 1], [.78, .86]];
  const sheet = (e, u) => { const n = e.n === 1 ? 1 : 2, gun = tip(u, 'sniper', e.dx, e.dy), h = e.deg * D.RAD, side = [-e.dy, e.dx, 0]; D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 2, (q, t0) => { const t = t0 * (hard ? 1.15 : 1), go = Math.min(1, D.out(t / .17, 1.7)), z = leave(t, .16, .5), a = clamp((2 - t0) / 1.1, 0, 1), W = wedge(e.r, e.deg, go), G = [e.x, e.y, 4]; D.K.low.strip(0, G, q.f, W, D.C.GHOST, .38 * a); if (z >= 1) return;
      const way = (o, far) => { const E = [e.x + (e.dx * Math.cos(o) - e.dy * Math.sin(o)) * e.r * far, e.y + (e.dy * Math.cos(o) + e.dx * Math.sin(o)) * e.r * far, 8], d = E.map((v, i) => v - gun[i]), L = Math.hypot(...d); return [{ u: d.map(v => v / L), v: side }, L]; };
      if (n === 1) HAND.forEach(([o, far], i) => { const [b, L] = way(o * h * .93, far), w = L * Math.tan(h * .26), X = L * go, x0 = 10 + (X - 60) * z, wob = 1 + .05 * Math.sin(t * 40 + i * 2), at = f => X * f, P = [[.03, 1], [.5, 17 / 17], [.62, .8], [.78, .46], [.87, .5], [.94, .62], [.98, .5], [1, 0]].map(([f, k]) => [at(f), Math.max(2, w * f * k * wob * (1 - .35 * z))]).filter(v => v[0] > x0), F = form([[x0, z ? 0 : 3], ...P], [[x0, z ? 0 : -3], ...P.map(([x, y]) => [x, -y])]);
          const eat = [[.4, .25, .05, .2], [.55, -.2, .045, .22], [.7, .05, .035, .16]].map(([x, y, rx, ry], j) => { const s = (i + j) % 2 ? .5 + 2 * z : 1 + 2.4 * z; return [at(x + .02 * (i % 3)), y * w * x, rx * L * s * go, ry * w * s * go]; }); ink('under', gun, b, F, { k: [.55, i % 2 ? .22 : 0], kx: [.86, .6], fx: x0, holes: eat }); });
      else { const [b, L] = way(0, 1), X = L * go, x0 = (X - 40) * z, amp = x => Math.tan(h) * x * .7, wave = x => Math.sin(x / L * Math.PI * 4.5 - .6 + z * 1.2), m = 44; for (const s of [1, -1]) { const F = Array.from({ length: m + 1 }, (_, i) => { const f = i / m, x = mix(Math.max(6, x0), X, f), y = s * amp(x) * wave(x), w = (9 + 25 * x / L) * (1 - .6 * z) * Math.sqrt(Math.min(1, (1 - f) * 14)) * Math.min(1, .3 + f * 9); return [x, y + w, y - w]; }); if (X - x0 > 20) ink(s > 0 ? 'under' : 'under2', gun, b, F, { k: [.56, 0], ghost: s < 0 }); } }
      if (t > .15) { const g = dice(q.seed); for (let i = 0; i < 11; i++) { const o = g(-.9, .9) * h, r = e.r * g(.55, .98), T = t - .15 - g(0, .06), hgt = 260 * T * g(.6, 1.2) - 900 * T * T; if (T > 0 && hgt > 0) ball('under', [e.x + (e.dx * Math.cos(o) - e.dy * Math.sin(o)) * (r + 90 * T), e.y + (e.dy * Math.cos(o) + e.dx * Math.sin(o)) * (r + 90 * T), 6 + hgt], g(6, 12)); } } }, { color: 'snorkel' }); };

  /* the sniper: a screw. Its thread runs back along it as it turns, and it leaves whole rings of pressed air */
  const screw = (q, len, end = 0) => { const l = run(q, len, 40) * (1 - end), n = (1 - .6 * end) * Math.min(1, .5 + l / 300), C = q.C, b = q.b, step = 74, turn = (q.t * 9) % 1; if (l < 30) return; behind(C, 240, .9 * (1 - end)); const env0 = x => x > 0 ? 74 * Math.max(0, 1 - x / 128) ** .72 : 74 * mix(1, .3, clamp(-x / l, 0, 1) ** .8), saw = (x, o) => { const f = ((x / step + turn + o) % 1 + 1) % 1; return 1 - .56 * f; }, xs = new Set([-l, 0, 128]); for (const o of [0, .5]) for (let i = -Math.ceil(l / step) - 2; i < 4; i++) { const x = (i - turn - o) * step; for (const v of [x - .6, x + .6, x + step * .5]) if (v > -l && v < 128) xs.add(v); }
    const X = [...xs].sort((a, c) => a - c), F = X.map(x => [x, env0(x) * saw(x, 0) * n, -env0(x) * saw(x, .5) * n]); ink('top', C, b, F, { k: [.74, .3], kx: [.97, .8], fx: -l });
    /* the thread, seen across it */
    for (let i = -Math.ceil(l / step) - 1; i < 2; i++) { const x = (i - turn) * step + step * .5, w = env0(x) * n * .84; if (x < -l * .8 || x > 84 || w < 12) continue; ink('line', C, b, null, { raw: [[x - 15, w, 1, 1], [x - 3, w * .35, 6.5 * n, 6.5 * n], [x + 7, -w * .35, 6.5 * n, 6.5 * n], [x + 19, -w, 1, 1]] }); } };
  const donut = (q, x, r, w, life = .5) => { const C = [q.x + q.dx * x, q.y + q.dy * x, 95], b = across(q); D.play({ x: C[0], y: C[1], dx: q.dx, dy: q.dy }, life, (p, t, k) => { const R = r * (.3 + .7 * D.out(k, 3.2)), h = w * (1 - .6 * k ** 1.4), n = hard ? 4 : 14, open = 1 - .97 * leave(k, .35, 1), from = p.seed; /* whole at first, then it opens in two places */ for (const o of [0, Math.PI]) ink('air', C, b, null, { raw: Array.from({ length: n + 1 }, (_, i) => { const a = from + o + i / n * Math.PI * open; return [Math.cos(a) * R, Math.sin(a) * R, h, h]; }) }); }, { color: 'snorkel' }); };
  /* it goes right through somebody: a wedge of huge, straight splinters on the far side, no two of one length */
  const splinters = e => { const cast = D.cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }); donut(cast, 34, 150, 20, .42); D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, 1.2, (q, t0) => { const t = t0 * fast, p = pop(t, .036), z = leave(t, .26, .68), C = spot(q.E, q.w, 10 + 24 * D.out(t / .3), 0); D.under(() => D.K.low.strip(0, [e.x, e.y, 4], q.f, [[-40, 0, 40, 50], [90, 0, 92, 78], [260, 0, 60, 84], [420, 0, 0, 0]].map(v => [v[0] * D.out(t / .12), 0, v[2], v[3]]), D.C.GHOST, .36 * clamp((1.2 - t0) / .6, 0, 1))); if (z >= 1) return; aura(C, 330, .95 * Math.max(0, 1 - t / .3), z);
      const S = [[[0, 13], [.2, 22], [.5, 27], [.52, 17], [.7, 14], [.72, 8], [1, 0]], [[0, -13], [.32, -25], [.34, -15], [.6, -17], [.62, -9], [1, 0]]]; for (const [a, l, w, tone] of [[-.7, 215, 1.05, 0], [.86, 150, .9, 0], [-.33, 330, 1.3, 1], [.42, 270, 1.2, 0], [.03, 500, 1.75, 1]]) { const L = l * p * (1 - .55 * z), o = l * .62 * z, b = D.turned(q.w, a); ink('top', spot(C, b, o, 0), b, form(...S.map(P => P.map(([x, y]) => [x * L, y * w * (1 - z) ** .7])), { sharp: true }), { pale: tone, k: [tone ? .4 : .55, 0], kx: [tone ? .5 : .85, .45], fx: 0 }); }
      bits(q, C, q.w, t, 12, 0, .7, 2500); }, { color: 'snorkel', under: true }); };

  /* the gun: water leaves it as a short trumpet with a torn rim */
  const trumpet = (C, b, m, t, life = .2) => { if (t >= life) return; const p = pop(t, .025), z = leave(t, .05, life); behind(C, 95 * m, .7 * (1 - t / life)); ink('top', spot(C, b, 34 * m * z, 0), b, move(form([[0, 6], [26, 11], [46, 25], [64, 46], [74, 50]], [[0, -6], [24, -10], [42, -20], [58, -35], [74, -41]], { sharp: hard }), { sx: m * p * (1 - .4 * z), sy: m * p * (1 - z) }), { k: [.56, .26], kx: [.8, .55], holes: [[80, 3, 34, 27]].map(h => h.map(v => v * m * p * (1 - .5 * z))) }); };
  /* water drawn into the gun before a shot: beads that race straight in */
  const gather = (u, gun, life, m) => D.play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, life, (q, t, k) => { if (u.dead) return false; const C = tip(u, gun), g = dice(q.seed), e = k ** 1.4; behind(C, (34 + 44 * e) * m, .75 * e); for (let i = 0; i < 8; i++) { const a = i * 2.4 + g(-.3, .3), f = (k * 1.9 + g()) % 1, r = mix(118, 10, f ** 1.7) * m, l = 40 * f * m; ink('top', spot(C, D.CARD, Math.cos(a) * r, Math.sin(a) * r), D.turned(D.CARD, a + Math.PI), move(even([[-1, 0], [-.4, .5], [0, 1], [.22, .8], [.34, 0]]), { sx: l, sy: 6.5 * m * Math.sin(Math.PI * Math.min(1, f * 1.15)) }), { k: [.5, 0] }); } ball('top', C, 12 * m * e); }, { color: 'snorkel', under: true });
  const puff = (e, u, m, life = .24) => { const gun = tip(u, 'sniper', e.dx, e.dy); D.play({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, life, (q, t) => trumpet(gun, q.b, m, t, life), { color: 'snorkel' }); };
  /* a shot that is gone runs on into its front: draw(k) with k from 0 to 1 */
  const last = (q, life, draw) => D.play({ x: q.x, y: q.y, dx: q.dx, dy: q.dy }, life, (p, t, k) => draw(k), { color: 'snorkel' });
  /* round somebody netted: four barbs of the harpoon that point at them */
  const barb = (q, a, r, w, k) => ink('street', [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 7], { u: [-Math.cos(a), -Math.sin(a), 0], v: [Math.sin(a), -Math.cos(a), 0] }, move(even([[-34, 20], [-22, 8], [-4, 11], [34, 0]], { sharp: true }), { sx: k * w / 8, sy: k * w / 8 }), { k: [.5, 0] });
  return { behind, kit, at, tip, toward, across, near, size, from, run, net, flown, wrap, ropes, sign, wet, reach, wedge, spray, lane, form, even, move, inner, eaten, paint, ripple, beads, pat, comet, crown, bubble, spire, trill, posts, harpoon, wings, sheet, screw, donut, splinters, trumpet, puff, last, gather, barb };
};

(window.Restyle ||= {})['snorkel-cel'] = D => {
  const { env, play, clamp, mix, out, dice, pop, leave, held, CARD, GROUND, TAU, spot, line, leaf, arc, kite, flat, turned } = D, S = window.SnorkelWater(D, { ink: (...a) => ink(...a), ball: (...a) => ball(...a), bits: (q, C, b, t, n, a0, wide, v, m = 1) => drops(q, C, b, t, n, a0, wide, v, 7 * m) }), { kit, at, tip, toward, across, size } = S;
  const PALE = '#ffffff', behind = S.behind;
  /* ---------- one drawn shape in flat colors: a deep one, and a paler one that lies against its upper edge, so the deep color shows on one side only and never goes round it. A white one only where it is hottest. Where it goes: top over people, front before that, air, under people, or on the street ---------- */
  const WHERE = { top: ['top', 3], front: ['top', 6], line: ['top', 6], air: ['air', 3], street: ['low', 3], under: ['air', 1, 1], under2: ['air', 4, 1] };
  const ink = (where, C, b, F, { holes = [], k = [.6, .28], kx = [1, 1], fx = 0, raw = null, pale = 0, dark = 0, ghost = 0 } = {}) => { const [name, L, low] = WHERE[where], go = () => { const B = D.K[name], c = D.C, tones = dark ? [c.DEEP] : where === 'front' ? [c.MID] : where === 'line' ? [c.CORE] : pale ? [c.LIT, c.CORE] : [c.DEEP, c.LIT, c.CORE];
    if (raw) return tones.forEach((color, i) => { const m = [1, .56, .2][i]; B.strip(L + i, C, b, raw.map(([x, y, l, r]) => { const h = (l + r) / 2, o = (l - r) / 2 + (1 - m) * h * .7; return [x, y, o + h * m, h * m - o]; }), color); });
    if (ghost) S.paint(B, L, C, b, F, c.GHOST, .9, 5);
    tones.forEach((color, i) => { const n = pale && i ? 2 : i; if (L + i + ghost > 7 || (n && !k[n - 1])) return; const G = n ? S.inner(F, k[n - 1], kx[n - 1], fx, (1 - k[n - 1]) / 2 * (n > 1 ? .7 : .96)) : F; for (const part of S.eaten(G, holes, n * 2.5)) S.paint(B, L + i + ghost, C, b, part, color); }); }; return low ? D.under(go) : go(); };
  /* a bead of water */
  const ball = (where, C, r) => { const [name, L, low] = WHERE[where], go = () => { const B = D.K[name]; if (r < 1) return; B.round(L, C, CARD, r, D.C.DEEP); B.round(L + 1, spot(C, CARD, -r * .12, r * .16), CARD, r * .66, D.C.LIT); if (r > 6) B.round(L + 2, spot(C, CARD, -r * .26, r * .32), CARD, r * .26, D.C.CORE); }; return low ? D.under(go) : go(); };
  /* ---------- water in flat colors ---------- */
  /* a stream from its tail (first point) to its head: deep blue in front, lighter and then white toward the tail. thin: how much of it is gone */
  const water = (B, C, b, pts, { alpha = 1, ghost = 0, L = 3, white = 1 } = {}) => { const n = pts.length - 1, part = (to, w) => pts.slice(0, Math.max(3, Math.round(n * to) + 1)).map(([x, y, l, r], i, a) => { const f = i / (a.length - 1), k = w * Math.min(1, (1 - f) * 2.6); return [x, y, l * k, r * k]; });
    if (ghost) B.strip(L - 1, C, b, pts.map(([x, y, l, r]) => [x - ghost, y, l * 1.18, r * 1.18]), D.C.GHOST, .42 * alpha); B.strip(L, C, b, pts, D.C.DEEP, alpha); B.strip(L + 1, C, b, part(.8, .74), D.C.LIT, alpha); if (white) B.strip(L + 2, C, b, part(.52 * white, .62), D.C.CORE, alpha); };
  /* the outline of one: blunt in front, its widest place a little behind, a torn step on one side, then long and thin. x0: its front */
  const near1 = f => 1 - (1 - f) ** 2; // more points near the head, so it is round
  const body = (x0, len, w, g, { wave = 0, nose = w * 1.15, sharp = 0, n = 26 } = {}) => { const a0 = g(0, 6), cap = Math.min(.45, nose / len); return line(i => { const f = near1(i); return [x0 - len * (1 - f), wave * Math.sin(f * 9 + a0) * (1 - f)]; }, i => { const f = near1(i), h = (f - 1 + cap) / cap, k = h > 0 ? (sharp ? 1 - h ** (1.5 + sharp) : Math.sqrt(Math.max(0, 1 - h * h))) : (f / (1 - cap)) ** .85; return [w * k * (f < .55 ? .68 : 1), w * k * (f < .72 ? .74 : 1)]; }, n); };
  /* a drop: a round head and a pointed tail. a: the way it flies */
  const drop = (B, L, C, b, x, y, a, len, w, color, alpha = 1) => B.strip(L, C, b, line(f => [x + Math.cos(a) * len * (f - .7), y + Math.sin(a) * len * (f - .7)], f => w * (f < .7 ? (f / .7) ** 1.6 : Math.sqrt(Math.max(0, 1 - ((f - .7) / .3) ** 2))), 9), color, alpha);
  /* water on the street: one ragged shape that only fades */
  const puddle = (x, y, r, a, seed) => { if (a <= .02) return; const g = dice(seed), n = 26, p = [g(0, 6), g(0, 6), g(0, 6)], rag = (v, j) => 1 + .13 * Math.sin(v * 5 + p[j]) + .09 * Math.sin(v * 11 + p[2]); K().low.strip(0, [x, y, 4], GROUND, Array.from({ length: n + 1 }, (_, i) => { const v = i / n * 2 - 1, h = Math.sqrt(Math.max(0, 1 - v * v)) * r * .82; return [v * r, 0, h * rag(v, 0), h * rag(v, 1)]; }), D.C.GHOST, .4 * a); K().low.strip(1, [x, y, 4], GROUND, arc(-r * .1, 0, r * .62, 2.7, 1.3, 7, .5, 12), D.C.LIT, .5 * a); };
  const K = () => D.K;
  /* thrown drops, falling back down */
  const drops = (q, C, b, t, n, a0, wide, v, w = 7) => { const g = dice(q.seed + 41); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), k = t / g(.28, .5), go = g(.45, 1) * v * (1 - Math.exp(-6 * t)) / 6, c = [D.C.DEEP, D.C.LIT, D.C.LIT, D.C.CORE][i % 4], m = g(.7, 1.3) * w * (1 - k * k); if (k < 1) drop(K().top, 3, C, b, Math.cos(a) * (30 + go), Math.sin(a) * (30 + go) - 260 * t * t, a, m * (3 + 4 * Math.exp(-t * 14)), m, c); } };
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

  /* ---------- the whistle ---------- */
    /* over her head: a call to stop, and the sound leaving her mouth to both sides */
    const shout = u => { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .62, (q, t) => { const [x, y] = at(u), p = pop(t, .04), z = leave(t, .34, .6), H = [x, y, 316 + (u.z || 0)], M = [x, y, 172 + (u.z || 0)], B = K().top, m = p * (1 - .55 * z), thin = (1 - z) ** .8, tilt = turned(CARD, -.1 + .05 * Math.sin(held(t, 16) * 2.1) * (1 - z)); behind(H, 95, .7 * (1 - t / .62));
        const mark = (s, w) => [[0, -16 * s, 4 * w, 5 * w], [0, 4 * s, 10 * w, 9 * w], [0, 34 * s, 16 * w, 13 * w], [0, 47 * s, 13 * w, 17 * w], [0, 50 * s, 0, 0]].map(([a, h, l, r]) => [h * m, a, l * thin, r * thin]), S1 = { u: tilt.v, v: tilt.u.map(c => -c) };
        B.strip(2, spot(H, tilt, -7, -5), S1, mark(1.08, 1.12), D.C.GHOST, .5 * thin); B.strip(3, H, S1, mark(1, 1), D.C.DEEP); B.strip(4, H, S1, mark(.92, .72), D.C.LIT); B.strip(5, H, S1, mark(.84, .36), D.C.CORE); for (const [r, c, L] of [[10, D.C.DEEP, 3], [7, D.C.LIT, 4], [3.5, D.C.CORE, 5]]) B.strip(L, spot(H, tilt, 0, -33 * m), tilt, [[-r * thin, 0, 0, 0], [0, 0, r * .95 * thin, r * .95 * thin], [r * thin, 0, 0, 0]], c);
        for (const s of [1, -1]) for (const [a, l, w] of [[.42, 46, 9], [.04, 74, 12], [-.36, 38, 8]]) { const T = t - .02, o = 44 + 34 * out(T / .2), d = (s > 0 ? 0 : Math.PI) + a * s, n = 1 - leave(T, .1, .36); if (T > 0 && n > 0) ink('top', spot(M, CARD, Math.cos(d) * o, Math.sin(d) * o), turned(CARD, d), S.form([[0, w * .45], [l * n, w]], [[0, -w * .45], [l * n, -w]], { sharp: true, n: 1 }), { k: [.5, 0] }); } }, { color: 'snorkel whistle' }); };

  return {
    show: {
      ppump(e, u) { S.gather(u, u.st > 0 || (u.key && u.cast && u.act === 'soak') ? 'sniper' : 'pistol', .2, 1); return false; },
      pqhit(e) { S.crown(e); },
      /* the bubble goes tight for a blink, and then the water shoots up out of the street */
      pqpop(e) { const m = size(S.near(e.x, e.y)); play({ x: e.x, y: e.y }, .06, (q, t, k) => S.bubble(e.x, e.y, 0, m, 1 - .3 * k, 1, 1), { color: 'snorkel' }); S.spire(e, .85 + .15 * m); },
      pmope(e) { const t0 = e.t && typeof e.t === 'object' ? e.t : S.near(e.x, e.y); S.posts(e, size(t0), () => t0 ? at(t0) : [e.x, e.y]); },
      pehit(e, u) { S.wrap(e, u, (q, t, m, W, P) => { const thin = (1 - m.end) ** .7, big = m.big, C = [P[0], P[1], P[2] + 92 * big]; behind(C, 150 * big, .55 * (1 - m.end)); if (t < 1.3) D.under(() => puddle(P[0], P[1], 84 * big * out(t / .2), clamp((1.3 - t) / .5, 0, 1), q.seed));
          /* the catch: water squeezed out between the ropes */
          const T = m.hit + .05; if (T > 0 && T < .5) D.under(() => drops(q, C, q.w, T, 12, 0, 2.6, 1500, 9 * big));
          S.ropes(W, .86 * big, float(thin), cord(thin * big));
          /* at the end nothing flies off: it turns to a little mist that rises */
          if (m.end > 0) for (let i = 0; i < 6; i++) { const A = W(i / 3 - .85, i % 3 / 2), l = 34 * Math.sin(Math.PI * m.end); K().air.strip(3, [A[0], A[1], A[2] + 40 * m.end], CARD, kite(0, 0, Math.PI / 2, l, 6 * (1 - m.end), .4), i % 2 ? D.C.LIT : D.C.CORE, .8); } }); },
      pr1(e, u) { S.sheet(e, u); S.puff(e, u, 1.7); },
      pr2(e, u) { S.sheet(e, u); S.puff(e, u, 1.4); },
      /* the rifle draws in as much as it can hold */
      pr3c(e, u) { S.gather(u, 'sniper', .54, 1.75); },
      /* where it will go: a dark wet lane with a bank of water on each side, and waves running down the middle to its end */
      scope(e) { const { C, b, half, to, tight, waves } = S.lane(e), B = K().low, s = held(e.t, 20), P = (w, x0 = 60) => line(f => [mix(x0, to, f), 0], f => w * Math.min(1, f * 9) * Math.sqrt(Math.max(0, 1 - Math.max(0, (f - .97) / .03) ** 2)), 40);
        B.strip(0, C, b, P(half), D.C.GHOST, .34 + .16 * tight); for (const y of [1, -1]) { const bank = (w, m) => line(f => [mix(70, to - 14, f), y * (half - 5 - w * .5 + 2.5 * Math.sin(f * 31 - s * 1.3 + y))], f => w * m * leaf(f, .8), 40); B.strip(1, C, b, bank(7 + 4 * tight, 1), D.C.DEEP); B.strip(2, C, b, bank(7 + 4 * tight, .45), D.C.LIT); }
        const w = 5 + 11 * tight; B.strip(3, C, b, line(f => [mix(70, to - 30, f), 3 * Math.sin(f * 24 - s)], f => w * leaf(f, .82), 40), D.C.DEEP); B.strip(4, C, b, line(f => [mix(80, to - 50, f), 3 * Math.sin(f * 24 - s)], f => w * .5 * leaf(f, .8), 40), D.C.LIT);
        waves.forEach(([x, k], i) => { const m = k * (i % 2 ? .78 : 1); for (const y of [1, -1]) flat(B, C, b, kite(x + 34 * m, y * 3, Math.PI - y * .3, 118 * m, 11 * m, .22), { heat: .4 + .5 * tight, lead: .3 }); });
        B.strip(4, C, b, [[to - 22 - 6 * tight, 0, half - 4, half - 4], [to - 10, 0, half - 8, half - 8]], D.C.LIT); },
      pr3(e, u) { S.puff({ dx: u.fx, dy: u.fy, x: u.x, y: u.y }, u, 2.7, .34); },
      pr3hit(e) { S.splinters(e); }
    },
    basic: { loose() {}, hit() {} },
    shot: {
      squirt(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'); S.comet(q, 390); if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .2, (p, t) => S.trumpet(gun, p.b, 1.15, t), { color: 'snorkel' }); },
      auto(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'), big = s.big, m = big ? 1.8 : .55; if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .2, (p, t) => S.trumpet(gun, p.b, m, t), { color: 'snorkel' }); if (big) S.harpoon(q, 470); else S.beads(q, 150, 1.15); },
      blob(q, s) { S.net.fly(q, s); netting(q); if (q.once('kick')) { const gun = q.gun; play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .24, (p, t) => S.trumpet(gun, p.b, 1.5, t, .24), { color: 'snorkel' }); } },
      snipe(q, s) { D.use('snorkel'); S.from(q, s, 'sniper'); S.screw(q, 470); q.next ??= 90; while (q.next < q.went) { const n = Math.round(q.next / 260); S.donut(q, q.next, n % 2 ? 92 : 126, n % 2 ? 11 : 16); q.next += 260; } }
    },
    gone: {
      squirt(q) { if (q.gun) S.last(q, .16, k => S.comet(q, 390, k)); },
      auto(q, s) { if (!q.gun) return; const e = { x: q.C[0] + q.dx * 25, y: q.C[1] + q.dy * 25, dx: q.dx, dy: q.dy }; if (!s.big) return S.pat(e); S.last(q, .13, k => S.harpoon(q, 470, k)); S.wings(e); },
      blob(q) { S.net.gone(q, netting); },
      snipe(q) { if (!q.gun) return; S.last(q, .18, k => S.screw(q, 470, k));
        /* its whole way stays in the air for a moment as one line, then tears into pieces that get shorter */
        const A = q.gun, b = toward(A, [q.C[0], q.C[1], 95]), L = b.long; play({ x: q.x, y: q.y, dx: q.dx, dy: q.dy }, .5, (p, t, k) => { const z = leave(t, .08, .5), g = dice(p.seed); for (let d = 40, i = 0; d < L; i++) { const l = g(130, 290), w = g(5, 12) * (1 - z), m = Math.min(l, L - d) * (1 - .8 * z); if (w > .5) K().air.strip(i % 3 ? 3 : 4, A, b, line(f => [d + (l - m) * .7 + m * f, (i % 2 ? 9 : -9) * z], f => w * leaf(f, .6), 8), i % 3 ? D.C.LIT : D.C.CORE); d += l * .93; } }, { color: 'snorkel' }); }
    },
    zone: { toot(q, z0) { if (q.once('shout')) { const u = typeof z0.own === 'object' ? z0.own : env.unitOf(z0.own); if (u && u.fx != null) shout(u); } D.use('snorkel whistle'); const T = .4, t = q.t, R = q.r; for (const [i, high, w] of [[0, 50, 11], [1, 27, 8]]) { const u = t - i * .14, k = u / T; if (u <= 0 || k >= 1.5) continue; const z = clamp((k - .72) / .78, 0, 1), r = R * out(k, 2.2); S.trill([q.ix, q.iy, 6], r, high * (1 - z) ** 1.5 * Math.min(1, .3 + k * 3), w * (1 - .55 * z) * (z > .7 ? (1 - z) / .3 : 1), q.seed + i * 5, held(t, 24) * .021); }
      /* the ground it covers */
      const z = clamp(t / .12, 0, 1) * (1 - leave(q.k, .5, 1)); D.under(() => K().low.round(0, [q.ix, q.iy, 4], GROUND, R * out(t / T, 2.2), D.C.GHOST, .2 * z)); } },
    on(t, x, y, dt, m) {
      const up = t.z || 0, big = size(t);
      if (t.wetT > 0 || (m.drops && m.drops.length)) { D.use('snorkel'); S.wet(t, x, y, dt, m, (P, a, r) => { drop(K().air, 3, P, CARD, 0, 0, -Math.PI / 2, 25 * r * Math.min(1, .5 + a * 2), 6.4 * r, D.C.DEEP); drop(K().air, 4, P, CARD, 0, -2, -Math.PI / 2, 14 * r, 3.4 * r, D.C.LIT); }, (q, k) => { const a = 1 - k ** 2, C = [q.x, q.y, 4]; K().low.strip(1, C, q.f, line(f => [f * 40 - 20, 0], f => (f < .45 ? 7.5 : 11) * Math.sqrt(Math.max(0, 1 - ((f < .45 ? f / .45 - .5 : (f - .45) / .55 - .5) * 1.9) ** 2)), 14), D.C.DEEP, .75 * a); K().low.strip(2, C, q.f, kite(2, 2, 0, 14, 4, .5), D.C.LIT, .9 * a); }); }
      if (t.kind !== 'champ') return;
      if (t.snQ || m.mark) { const left = !t.dead && t.snQ ? t.snQ.t : 0, [k, a, beat] = S.sign(m, 'mark', left, dt); if (k > 0) { D.use('snorkel'); S.bubble(x, y, up, big, k, a, beat, t.snE ? 1.24 : 1); } }
      if (t.snE || m.sight) { const [k, a, beat] = S.sign(m, 'sight', !t.dead && t.snE ? t.snE.t : 0, dt); if (k > 0) { D.use('snorkel whistle'); const s = 46 * k * (1 - .14 * beat) * (a < .3 ? .55 + .45 * pop(a, .06) + .9 * Math.max(0, 1 - a / .12) : 1), C = [x, y, up + 345 + 5 * Math.sin(env.NOW * 4)], turn = .9 * Math.max(0, 1 - a / .2) ** 2, b = turned(CARD, turn), B = K().top; behind(C, s * 1.7, .22 * k); for (let i = 0; i < 4; i++) { const d = i * Math.PI / 2; flat(B, C, b, kite(Math.cos(d) * s * 1.55, Math.sin(d) * s * 1.55, d + Math.PI, s * 1.12, s * .2, .22), { heat: .8, lead: .1 }); const e = d + Math.PI / 4; ink('top', spot(C, b, Math.cos(e) * s * .98, Math.sin(e) * s * .98), turned(b, e), S.form([[-s * .1, s * .3], [s * .12, s * .16]], [[-s * .1, -s * .3], [s * .12, -s * .16]], { sharp: true, n: 1 }), { k: [.5, 0] }); } } }
    },
    step() { S.reach((c, r, a0, a1, w, k) => { if (k > .02) water(K().low, [c.x, c.y, 7], GROUND, arc(0, 0, r, a0, a1, w * k, .8, Math.max(10, Math.min(60, Math.ceil(r * Math.abs(a1 - a0) / 16)))), { L: 3 }); }, S.barb); },
    off: ['wet', 'mark', 'sight', 'reach']
  };
};
