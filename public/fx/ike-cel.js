'use strict';
/* Ike in style 2: a thin blade of pale steel with a crimson ghost behind it, flat blood, and smoke that is eaten by holes.
   Red means his mark or a backstab, dark red is his heart rip. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md */
(window.Restyle ||= {})['ike-cel'] = D => {
const { play, cast, use, palette, pop, leave, out, mix, clamp, dice, held, CARD, STAND, GROUND, UP, spot, turned, flat, behind, shard, trace, arc, kite, line, leaf, torn, light } = D;
/* ike-laser.js has the same colors under the same names, there is only room for a few */
palette('ike steel', { DEEP: '#7b89ad', LIT: '#cad4e8', CORE: '#ffffff', GHOST: '#8a1433', DARK: '#8a1433', H1: '#ff2a4a', H2: '#dce4f6', H3: '#ff1c38', H4: '#ff4a60' });
palette('ike rose', { DEEP: '#d0264c', LIT: '#ffb0b6', CORE: '#ffffff', GHOST: '#54103a', DARK: '#7a1440', H1: '#ff2f5c', H2: '#ffb8c0', H3: '#ff2450', H4: '#ff5a78' });
palette('ike red', { DEEP: '#c4122f', LIT: '#ff4d58', CORE: '#ffe9de', GHOST: '#4a0a1c', DARK: '#8a0d26', H1: '#ff1a38', H2: '#ff7a78', H3: '#ff1230', H4: '#ff3a4a' });
palette('ike blood', { DEEP: '#a30d24', LIT: '#e6283e', CORE: '#ffb3a6', GHOST: '#2e0712', DARK: '#6d0a1c', H1: '#e00f2c', H2: '#ff5a5a', H3: '#d80a26', H4: '#f0243a' });
palette('ike smoke', { DEEP: '#40374f', LIT: '#64587d', CORE: '#9588b3', GHOST: '#1e1829', DARK: '#2c2539', H1: '#5b46a0', H2: '#9c86d8', H3: '#4a3590', H4: '#7058b8' });
const TAU = Math.PI * 2, Z = 100, near = (C, d) => [C[0], C[1] - UP[2] * d, C[2] + UP[1] * d]; // the same spot of the picture, but d closer to the camera

/* who is hit stands at q.E, and q goes the way from him to them (or the way he looks, for what he does while he dashes past) */
function hit(e, u, face) { const X = e.x ?? u.x, Y = e.y ?? u.y; let dx = face ? e.dx ?? u.fx : X - u.x, dy = face ? e.dy ?? u.fy : Y - u.y; const far = Math.hypot(X - u.x, Y - u.y); if (Math.hypot(dx, dy) < 1e-3) { dx = u.fx || 1; dy = u.fy || 0; } const l = Math.hypot(dx, dy); return cast({ x: X - dx / l * far, y: Y - dy / l * far, dx, dy, far, z: Z }); }
/* a path from x0 to x1 that bows h to one side, for flame.bend() and trace() */
const bow = (x0, x1, h) => ({ long: (x1 - x0) * (1 + 2.6 * (h / (x1 - x0)) ** 2), flip: h < 0 ? -1 : 1, at(s) { const n = 4 * h * (1 - 2 * s) / (x1 - x0), l = Math.hypot(n, 1) * (h < 0 ? -1 : 1); return [mix(x0, x1, s), 4 * h * s * (1 - s), 1, -n / l, 1 / l]; } });

/* the blade: it is there at once, stands, and is eaten from behind. from, to: along its way from C, wide: how fat */
function blade(C, b, t, { from, to, h, wide, seed, life = .36, stay = .13, heat = 1.15, run = .03, ghost = 1 }) {
  const head = Math.min(1, run > .05 ? t / run : pop(t, run * .7)), z = leave(t, stay, life), path = bow(from, to, h), F = D.K.flame; if (z >= 1) return;
  const tail = .72 * z, s1 = Math.max(tail + .03, head * (1 - .02 * z));
  if (ghost) F.bend(spot(C, b, -14, -Math.sign(h) * 9), path, Math.max(0, tail - .06), Math.max(.03, s1 - .03), wide * 1.3, seed + 2, Math.max(0, z - .1), { ghost: 1, alpha: .6 * (1 - z), b });
  F.bend(C, path, tail, s1, wide, seed, .8 * z, { heat, b });
  flat(D.K.top, C, b, trace(path, mix(tail, s1, .3), s1, wide * .1 * (1 - z) ** .7, { p: .82, off: wide * .02 }), { lead: .7, heat: 1 }); }

/* blood: a few drawn tongues that leave by the far side, drops in a real arc, and a stain that only fades */
function blood(q, t, { n = 8, a = 0, spread = 1.1, size = 1, far = 1, stain = 1, big = 1 }) {
  use('ike blood'); const g = dice(q.seed + 71), B = D.K.top, p = pop(t, .035), z = leave(t, .12, .42), base = Math.atan2(q.dy, q.dx) + a, dx = Math.cos(base), dy = Math.sin(base), C = [q.E[0] + dx * 16, q.E[1] + dy * 16, q.E[2] - 6], w = a ? D.longer(D.along(dx, dy), dy) : q.w;
  if (stain && t < stain * 3.2) { const L = clamp((stain * 3.2 - t) / 1.1, 0, 1), s = 78 * size * big * Math.min(1, .55 + t * 6), S = [q.ex + dx * s * .55, q.ey + dy * s * .55, 4], f = { u: [dx, dy, 0], v: [-dy, dx, 0] }; const d = dice(q.seed + 6), pool = (m, c, k) => { for (const [x0, y0, r0, fl] of [[0, 0, .4, .62], [.34, .16, .27, .7], [-.3, -.12, .2, .7], [.72, -.1, .13, .75]]) D.K.low.round(k, [S[0] + dx * x0 * s - dy * y0 * s, S[1] + dy * x0 * s + dx * y0 * s, 4], f, s * r0 * m * d(.85, 1.15), c, L, D.DISC, 0, fl); for (const [v, l, w0] of [[.1, 1.25, .1], [.55, .8, .085], [-.5, .95, .075]]) D.K.low.strip(k, S, f, kite(0, 0, v + d(-.12, .12), s * l * d(.85, 1.1) * m, s * w0 * m, .55), c); }; pool(1, '#4a0b1a', 1); pool(.72, D.C.DARK, 2); }
  if (z < 1 && big) for (const [y, l, k, c, L] of [[.42, 82, 13, D.C.GHOST, 1], [-.12, 118, 17, D.C.DEEP, 2], [.3, 92, 12, D.C.LIT, 3], [-.62, 66, 11, D.C.DEEP, 2]]) shard(B, L, C, y * spread + g(-.1, .1), l * size * p * g(.9, 1.1), k * size, z, c, g, w);
  for (let i = 0; i < n; i++) { const r = base + (g() + g() - 1) * spread, v = g(110, 420) * far, up = g(40, 300), x = Math.cos(r), y = Math.sin(r), s = g(3.2, 7.2) * size, c = [D.C.DEEP, D.C.GHOST, D.C.DEEP, D.C.LIT][i % 4], m = (1 - Math.exp(-2.2 * t)) / 2.2, H = Z + up * t - 620 * t * t; if (H < 6) continue;
    const vx = x * v, vy = y * v * UP[1] + (up - 1240 * t) * UP[2], fast = Math.hypot(vx, vy); B.strip(4, [q.ex + x * v * m, q.ey + y * v * m, H], CARD, kite(0, 0, Math.atan2(vy, vx) + Math.PI, s * 2.4 + fast * .045, s, .18), c); } }

/* two or three splinters off the steel */
const chips = (q, C, b, t, n, wide = 1, v = 1500) => D.slivers(q, C, b, t, n, wide, v, 4.4);
/* a glint on metal: one long and one short leaf across it, never a star */
function glint(C, a, size, t, life = .24) { const k = t / life; if (k >= 1) return; const p = pop(t, .025) * (1 - leave(t, life * .35, life)), T = D.K.top; behind(C, size * 1.1, .6 * (1 - k)); for (const [d, l, w] of [[0, 1, .15], [1.75, .28, .1]]) { const P = line(f => { const x = (f - .4) * 2 * size * l * p; return [Math.cos(a + d) * x, Math.sin(a + d) * x]; }, f => size * w * p * leaf(f, .4)); flat(T, C, CARD, P, { lead: .3, heat: 1 }); } }
/* the ring on the street under a big hit */
const ring = (q, t, r, life = .4) => { if (t < life) { const R = r * (.35 + .67 * out(t / (life * .6))); D.K.street.put(4, [q.ex, q.ey, 6], GROUND, R, R, q.seed, t / life, { heat: 1.2 }); } };
/* where his blade is while he walks: in front of his chest */
const hand = (u, x, y, z = 88) => [x + u.fx * 34, y + u.fy * 34, z];
let side = 1, thrust = 1;

/* the stab of the switchblade in all its sizes */
function stab(q, t, { len = 225, past = 72, wide = 92, h = 20, chip = 4, ...more } = {}) { behind(q.E, 105, .75 * Math.max(0, 1 - t / .16)); blade(near(q.E, 42), q.b, t, { from: past - len, to: past, h: h * q.way, wide, seed: q.seed, ...more }); chips(q, q.E, q.w, t, chip, .75); }

/* dust off his feet: a few torn wedges thrown straight back along the street, one long, one short. q goes the way the dust goes */
const DUST = ['#94897f', '#c9bfb0', '#efe8db'];
function dust(q, t, m) { const p = pop(t, .05), z = leave(t, .16, .52), B = D.K.air, g = dice(q.seed), w = q.seed % 1 > .5 ? 1 : -1, end = clamp(1.5 - Math.abs(q.dx) * 2.2, 0, 1); if (z >= 1) return;
  /* a low wave with a flat bottom that starts thin at the foot, swells in uneven humps and ends in a point. Seen from its end (up or down the picture) it swells to both sides */
  for (const [len, k, y0, bumps, L] of [[150, 46, 0, 3.2, 1], [96, 27, -1, 2.3, 4]]) { const l = len * m * p * g(.9, 1.1), go = 14 * m * out(t / .4) + 44 * m * z, C = [q.x, q.y, 9], P = (c, x0, y1) => line(f => [go + x0 + l * (z * .5 + f * (1 - z * .5) * (.4 + .6 * c)), y1 + y0 * w * 10 * end], f => { const h = k * m * c * (1 - z) ** .8 * f ** .7 * (1 - f) ** .45 * 1.7 * (.62 + .38 * Math.abs(Math.sin(f * Math.PI * bumps + .4))); return [h * (1 - .4 * end), 1.5 + h * .6 * end]; }, 30);
    B.strip(L - 1, C, q.b, P(1, -9 * m, -3), DUST[0], .7); B.strip(L, C, q.b, P(1, 0, 0), DUST[1]); B.strip(L + 1, C, q.b, P(.72, 10 * m, 1 + 4 * m * (1 - end)), DUST[2]); } }

/* his heart, the real thing and not the sign for it: a heavy leaning body, a smaller chamber on its shoulder, and torn vessels. Flat layers, no line round it */
function heart(C, s, tilt, k = 0) { const T = D.K.top, b = turned(CARD, tilt), { DEEP, LIT, CORE, DARK } = D.C, S = (L, at, w, c, n = 16) => T.strip(L, C, b, line(f => at(f).map(v => v * s), f => w(f) * s, n), c), egg = f => f < .66 ? Math.sin(f / .66 * Math.PI / 2) ** .8 : Math.sqrt(Math.max(0, 1 - ((f - .66) / .34) ** 2)), sway = .1 * Math.sin(k * 9);
  S(5, f => [.02 + .62 * Math.sin(f * 2.5) + sway * f, .42 + .62 * Math.sin(f * 2.1)], f => .19 * (1 - .35 * f), DARK); S(5, f => [-.3 - .2 * f, .4 + .72 * f], f => .15 * (1 - .5 * f), DARK); S(5, f => [.45 + .5 * f, .25 + .16 * f - sway * f], f => .12 * (1 - .8 * f), DARK);
  S(6, f => [.34 - .62 * f + .5 * f * f, -1.08 + 1.72 * f], f => .66 * egg(f), DEEP, 20); S(6, f => [-.62 + .12 * f, -.1 + .78 * f], f => .33 * egg(f), DEEP);
  S(7, f => [-.3 + .55 * f - .5 * f * f, .5 - 1.05 * f], f => .055 * leaf(f, .3), DARK); S(7, f => [.36 - .34 * f * f, .42 - 1.15 * f], f => .2 * leaf(f, .28), LIT); S(7, f => [-.66 + .05 * f, .5 - .42 * f], f => .09 * leaf(f, .3), LIT); S(7, f => [.42 - .08 * f, .38 - .46 * f], f => .08 * leaf(f, .3), CORE); }

/* the marks round somebody's feet. They turn with them */
const POINTS = [2.094, -2.094, 0];
function facing(m, t, dt) { const to = Math.atan2(t.fy, t.fx); return m.face = m.face == null ? to : m.face + Math.atan2(Math.sin(to - m.face), Math.cos(to - m.face)) * (1 - Math.exp(-22 * dt)); }

return {
  off: ['marks', 'dash dust', 'blade glint'],
  show: {
    ikestab(e, u) { const q = hit(e, u); q.way = thrust = -thrust; play(q, .7, (q, t) => { stab(q, t); blood(q, t, { n: 4, size: .7, stain: 0 }); }, { color: 'ike steel' }); },
    ikeqhit(e, u) { const q = hit(e, u, 1); q.way = 1; play(q, 3.2, (q, t) => { stab(q, t, { len: 250, past: 95, wide: 92, chip: 6 }); blood(q, t, { n: 8, size: .95 }); }, { color: 'ike rose' }); },

    /* the katana: one big thin crescent through them, from the left, then from the right */
    ikeslash(e, u) { const q = hit(e, u), way = side = -side, R = 200; q.O = [q.ex - q.dx * R * .72, q.ey - q.dy * R * .72, 92]; { const vx = -q.dy * way, vy = q.dx * way, up = .46 * clamp(vy * 2.2, -1, 1), l = Math.hypot(1, up); /* tilted so that it always opens to the camera */ q.k = { u: [q.dx, q.dy, 0], v: [vx / l, vy / l, up / l] }; }
      play(q, 2.6, (q, t) => { const F = D.K.flame, T = D.K.top, e = clamp(t / .09, 0, 1), a = mix(1.8, -1.35, 1 - (1 - e) ** 2) - .2 * out((t - .08) / .3, 2), z = leave(t, .16, .46), form = 3 + mix(.06, .29, e), g = dice(q.seed + 3), O = q.O, b = q.k;
        if (t < .46) { const h = spot(O, b, Math.cos(a) * R * .85, Math.sin(a) * R * .85); behind(h, 150, .7 * (1 - z)); light(h[0], h[1], 80, 300, 1.4 * (1 - z));
          D.K.low.strip(2, [O[0], O[1], 5], { u: b.u, v: [b.v[0], b.v[1], 0] }, arc(0, 0, R, 1.4, mix(1.4, -1.4, e), 5 * (1 - z), .5, 26), D.C.DEEP, .5);
          F.put(form, O, turned(b, a + .3 + .1 * z), R * 1.1, R * 1.1, q.seed + 2, Math.max(0, z - .05), { ghost: 1, alpha: .75 * (1 - z) }); F.put(form, O, turned(b, a), R * 1.02, R * 1.02, q.seed, z, { heat: 1.25 });
          flat(T, O, b, arc(0, 0, R * .97, mix(a, a + 2.5 * e, .92 - .5 * z), a - .02, 11 * (1 - z), .8, 30), { lead: .75, heat: 1 }); flat(T, O, b, arc(0, 0, R * .7, a + 1.6 * e * (1 - .6 * z) + .3, a + .22, 7 * (1 - z), .75, 20), { lead: .75, heat: .4 }); }
        for (let i = 0; i < 9; i++) { const f = i / 8, a0 = mix(1.2, -1.35, f) + g(-.06, .06), s = t - .09 * f, k = s / g(.24, .44), go = g(150, 330) * (1 - Math.exp(-s * 8)) * .55, r = R * g(.88, 1.02), x = Math.cos(a0), y = Math.sin(a0), l = g(28, 58), w = g(4.5, 8); if (s < 0 || k >= 1) continue; T.strip(4, O, b, kite(x * (r + go * .4) + y * go, y * (r + go * .4) - x * go, a0 - Math.PI / 2 + .42, l * (1 - k * .5), w * (1 - k * k), .6), [D.C.LIT, D.C.GHOST, D.C.CORE][i % 3]); }
        blood(q, t, { n: 9, a: -.75 * way, size: .95, stain: .75 }); }, { color: 'ike steel' }); },

    /* the third hit: two cuts cross over their head, one after the other */
    ikemark(e) { const x = e.x, y = e.y; play({ x, y }, .72, (q, t) => { const C = [x, y, 222], z = leave(t, .4, .68); behind(C, 95, .8 * (1 - t / .7)); for (const [a, d, l, w] of [[-.72, 0, 80, 10.5], [.86, .07, 66, 9]]) { const p = pop(t - d, .03), b = turned(CARD, a), L = P => line(f => [(f * 2 - 1) * l * P * (1 + .25 * z) + 24 * z, 9 * Math.sin(Math.PI * f) - 4], f => w * (1 - z) * leaf(f, .6)); if (t < d || z >= 1) continue; D.K.top.strip(1, spot(C, b, -7, -6), b, L(p * 1.1), D.C.GHOST, .8 * (1 - z)); flat(D.K.top, C, b, L(p), { lead: .6, heat: t < .16 ? 1 : .6 }); } }, { color: 'ike red' }); },
    /* and when it goes off the same cross goes right through them */
    ikepop(e, u) { const q = hit(e, u); play(q, 3.2, (q, t) => { const n = .05; behind(q.E, 210, .9 * Math.max(0, 1 - t / .3)); light(q.ex, q.ey, 90, 380, 2 * Math.max(0, 1 - t / .35)); ring(q, t, 150); use('ike red');
        for (const [a, d, from, to, h, w] of [[-.7, 0, -215, 205, 34, 122], [Math.PI + .78, n, -180, 190, 30, 104]]) if (t > d) blade(q.E, turned(CARD, a), t - d, { from, to, h, wide: w, seed: q.seed + a, stay: .17, life: .48, heat: 1.05 });
        for (const a of [-.7, 2.44, .8, 3.9]) chips({ seed: q.seed + a }, q.E, turned(CARD, a), t, 3, .35, 2100); blood(q, t, { n: 16, spread: 2.2, size: 1.15, far: 1.2 }); }, { color: 'ike red' }); },

    /* ---- Q ---- */
    ikeqon(e, u) { play({ x: u.x, y: u.y, follow: u }, .3, (q, t) => glint(hand(u, q.x, q.y, 95), .5, 40, t), { color: 'ike rose', follow: u }); },
    ikeqgo() {}, // his feet and the streak say it
    /* one long blade runs ahead of him the whole way he goes */
    ikeq(e, u) { const L = e.r || 140, run = L / u.def.kit.qFast, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 92 }); play(q, run + .5, (q, t) => { const k = clamp(t / run, 0, 1), z = leave(t, run + .1, run + .46); behind(spot(q.C, q.b, k * L + 30, 0), 120, .75 * (1 - z)); D.K.low.strip(2, [q.x, q.y, 5], q.f, line(f => [f * L * k, 0], f => 9 * (1 - z) * leaf(f, .75)), D.C.DEEP, .55 * (1 - z));
        blade(q.C, q.b, t, { from: -30, to: L + 74, h: 16, wide: 132, seed: q.seed, run, stay: run + .1, life: run + .46 });
        const g = dice(q.seed + 5); for (let i = 0; i < 6; i++) { const f = g(.05, .85), s = t - run * f, d = s / g(.2, .34), y = (i % 2 ? 1 : -1) * g(26, 48), l = g(46, 104); if (s < 0 || d >= 1) continue; D.K.top.strip(3, spot(q.C, q.b, f * L + 60 * out(d), y), q.b, kite(0, 0, Math.PI, l * (1 - .5 * d), g(3.5, 6) * (1 - d * d), .25), i % 3 ? D.C.DEEP : D.C.LIT); } }, { color: 'ike rose' }); },
    /* the line that shows how far he would go: a blade laid on the street. Its tip is where he lands. One, two or three notches: how many hits it adds */
    aim(e) { const { x, y, dx, dy, len, f } = e, b = { u: [dx, dy, 0], v: [-dy, dx, 0] }, L = D.K.low, C = [x, y, 5], w = 7 + 5 * f; for (const [c, m] of [['#e39a4c', 1], ['#ffe3b4', .5]]) L.strip(m < 1 ? 7 : 6, C, b, [[42, 0, 0, 0], [70, 0, w * .5 * m, w * .5 * m], [len - 44, 0, w * m, w * m], [len - 26, 0, w * 1.9 * m, w * 1.9 * m], [len, 0, 0, 0]], c, .95);
      const n = 1 + Math.floor(2 * f + .01); for (let i = 0; i < n; i++) for (const s of [1, -1]) L.strip(7, C, b, kite(len - 46 - i * 17, s * (w + 5), Math.PI - s * .5, 20, 4.5, .3), i === 2 ? '#fff6e2' : '#ffe3b4'); },
    /* he turns invisible: smoke that is torn open, stays there, and says nothing about where he goes */
    hid(e) { play({ x: e.x, y: e.y }, 1.1, (q, t) => { const F = D.K.flame, p = pop(t, .07), z = leave(t, .3, 1.08), age = .02 + .12 * out(t / .3) + .8 * z, g = dice(q.seed);
        /* heavy lobes that melt into one, paler on their upper side. They go one after the other, not all at once */
        for (const [L, c, o, m] of [[1, D.C.GHOST, -9, 1.06], [2, D.C.DEEP, 0, 1], [3, D.C.LIT, 0, 1]]) for (const [i, [x, h, r]] of [[-74, 38, 44], [-34, 66, 58], [36, 58, 62], [80, 34, 38], [-10, 112, 46], [34, 122, 34], [-52, 112, 30], [4, 26, 50]].entries()) { const v = leave(t, .22 + (i * 5 % 8) * .055, .62 + (i * 5 % 8) * .06), R = r * m * (.35 + .65 * p) * (1 - v), C = spot([e.x, e.y, 14], CARD, x * (.35 + .65 * p) * (1 + .3 * v) + o, h + 40 * v + o * .6); if (R < 3) continue;
          if (L < 3) D.K.air.round(L, C, CARD, R, c, L < 2 ? .7 : 1, D.DISC, 0, .88); else D.K.air.strip(3, C, CARD, arc(0, 0, R * .66, 2.6, 1.1, R * .17, .4, 14), c); }
        if (z > 0) F.put(0, [e.x, e.y, 92 + 40 * z], CARD, 120, 112, q.seed, Math.min(1, .3 + .7 * z), { heat: .5, alpha: 1 - z });
        for (let i = 0; i < 4; i++) { const w = i % 2 ? 1 : -1, r = g(48, 104) * w, y = 26 + g(0, 60) + 110 * z, l = g(60, 105) * p * (1 - .4 * z); D.K.top.strip(2, [e.x, e.y, 16], CARD, line(f => [r + w * 20 * Math.sin(f * 3.6 + t * 4), y + l * f], f => 9 * (1 - z) * leaf(f, .35)), i % 2 ? D.C.LIT : D.C.DEEP); } }, { color: 'ike smoke' }); },

    /* ---- W ---- */
    /* ready: the curve behind them flares up, and a short cut flashes over their back */
    ikewmark(e) { play({ x: e.x, y: e.y }, .42, (q, t) => { const C = near([e.x, e.y, 118], 45), b = turned(CARD, -.5); behind(C, 110, .8 * (1 - t / .42)); const z = leave(t, .16, .4), p = pop(t, .03); flat(D.K.top, C, b, line(f => [(f - .45) * 128 * p + 22 * z, 15 * Math.sin(Math.PI * f) - 8], f => 13 * (1 - z) * leaf(f, .62)), { lead: .6, heat: 1 }); chips(q, C, b, t, 4, .5, 1100); }, { color: 'ike red' }); },
    /* from behind: the blade goes in deep, and a hooked cut opens where it comes out */
    ikewstab(e, u) { const q = hit(e, u); q.way = 1; play(q, 3.2, (q, t) => { light(q.ex, q.ey, 90, 340, 1.8 * Math.max(0, 1 - t / .3)); ring(q, t, 118, .36); use('ike red'); stab(q, t, { len: 330, past: 118, wide: 132, h: 26, chip: 8, stay: .16, life: .46 });
        const z = leave(t, .15, .42), p = pop(t - .02, .03), O = spot(q.E, q.b, -58, 0); if (t > .02 && z < 1) { const A = arc(0, 0, 112, -1.05 * p + .5 * z, 1.05 * p, 25 * (1 - z), .6, 22); D.K.top.strip(1, spot(O, q.b, -12, 0), q.b, arc(0, 0, 116, -1.15 * p + .5 * z, 1.12 * p, 28 * (1 - z), .6, 22), D.C.GHOST, .6); flat(D.K.top, O, q.b, A, { lead: .55, heat: .7 }); }
        blood(q, t, { n: 14, size: 1.15, spread: 1.4, far: 1.15 }); }, { color: 'ike red' }); },
    /* what he took comes to him: red strands wind up round him and into his chest */
    ikewheal(e, u) { play({ x: u.x, y: u.y }, .8, (q, t) => { const n = 5; behind([q.x, q.y, 85], 90, .5 * Math.sin(Math.PI * clamp(t / .8, 0, 1))); for (let i = 0; i < n; i++) { const k = (t - i * .045) / .58; if (k <= 0 || k >= 1) continue; const way = i % 2 ? 1 : -1, a0 = i / n * TAU, P = f => { const s = clamp(out(k, 1.7) * 1.25 - (1 - f) * .5, 0, 1), a = a0 + way * s * 3.4, r = 96 * (1 - s) ** .7; return [Math.cos(a) * r, (24 + 84 * s) * UP[2] + Math.sin(a) * r * UP[1]]; }; const S = line(P, f => (i % 3 ? 5.5 : 8) * Math.sin(Math.PI * k) ** .6 * leaf(f, .72), 16); flat(D.K.top, near([q.x, q.y, 0], 50), STAND, S, { lead: .7, heat: i % 2 ? .4 : 1 }); } }, { color: 'ike red', follow: u }); },

    /* ---- E ---- */
    /* he draws: a short cut flicks up from his hip */
    ikekatana(e, u) { const w = u.fx < -.02 ? -1 : 1; play({ x: u.x, y: u.y }, .42, (q, t) => { const C = [q.x, q.y, 84], b = w > 0 ? CARD : { u: [-1, 0, 0], v: UP }, z = leave(t, .12, .38), p = clamp(t / .06, 0, 1), a = mix(-1.7, .95, out(p, 2)); if (z < 1) { D.K.top.strip(1, C, b, arc(0, 0, 108, mix(-1.6, a, .55 * z), a - .3, 17 * (1 - z), .74, 22), D.C.GHOST, .8); flat(D.K.top, C, b, arc(0, 0, 94, mix(-1.7, a, .1 + .6 * z), a, 17 * (1 - z), .76, 24), { lead: .7, heat: 1 }); } if (t > .05) glint(spot(C, b, Math.cos(.95) * 94, Math.sin(.95) * 94), 1.1 * w, 46, t - .05, .3); }, { color: 'ike steel', follow: u }); },
    /* the dash: the long low blade he drags along. The lane on the street is where it cuts */
    ikee(e, u) { const L = e.r || 300, run = L / 1500, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 62 }); play(q, run + .5, (q, t) => { const d = u.dash, k = clamp(t / run, 0, 1), z = leave(t, run + .08, run + .46), W = 52; for (const s of [1, -1]) D.K.low.strip(2, [q.x, q.y, 5], q.f, line(f => [f * L * k, s * W * Math.min(1, .5 + f * 3)], f => 7 * (1 - z) * leaf(f, .8)), s > 0 ? D.C.GHOST : D.C.DEEP, .6 * (1 - z)); D.K.low.strip(1, [q.x, q.y, 5], q.f, line(f => [f * L * k, 0], f => W * leaf(f, .8)), D.C.GHOST, .22 * (1 - z));
        behind(spot(q.C, q.b, k * L, 0), 130, .6 * (1 - z)); blade(q.C, q.b, t, { from: -10, to: L + 40, h: 24, wide: 126, seed: q.seed, run, stay: run + .08, life: run + .46, heat: 1.05 }); blade(spot(q.C, q.b, 0, -28), q.b, Math.max(0, t - .03), { from: 30, to: L - 24, h: 12, wide: 52, seed: q.seed + 9, run, stay: run + .04, life: run + .36, heat: .7, ghost: 0 }); }, { color: 'ike steel' }); },
    /* everybody he passes: a slanted cut across them */
    ikeecut(e, u) { const q = hit(e, u, 1); play(q, 3.2, (q, t) => { behind(q.E, 120, .7 * Math.max(0, 1 - t / .2)); for (const [a, d, from, to, h, w] of [[.52, 0, -138, 142, 30, 104], [.1, .05, -92, 118, -14, 52]]) if (t > d) blade(near(q.E, 42), turned(q.w, a), t - d, { from, to, h, wide: w, seed: q.seed + a, stay: .13, life: .4 }); chips(q, q.E, q.w, t, 6, .8, 1800); blood(q, t, { n: 10, size: 1 }); }, { color: 'ike steel' }); },

    /* ---- R ---- */
    ikerdash(e, u) { const q = cast({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, z: 88 }); play(q, .5, (q, t) => { if (t < .02) q.real = !!u.dash; if (q.real && (u.dash || !q.P)) q.P = D.env.POS ? D.env.POS(u) : [u.x, u.y]; const f = out(t / .12), [x, y] = q.real ? q.P : [q.x + q.dx * 220 * f, q.y + q.dy * 220 * f], go = Math.max(12, Math.hypot(x - q.x, y - q.y)), z = leave(t, .16, .48), l = Math.hypot(x - q.x, y - q.y), b = l > 8 ? D.along((x - q.x) / l, (y - q.y) / l) : q.b; behind([x, y, 88], 110, .6 * (1 - z)); if (z >= 1) return false; for (const [o, m, h, w, s] of [[0, 1, 14, 88, 0], [34, .72, 10, 48, 4], [-32, .84, -10, 44, 8]]) { const path = bow(-6, go * m + 12, h); D.K.flame.bend(spot(q.C, b, 0, o - 7), path, .6 * z, 1, w * 1.25, q.seed + s, z, { ghost: 1, alpha: .6 * (1 - z), b }); D.K.flame.bend(spot(q.C, b, 0, o), path, .6 * z, 1, w, q.seed + s + 1, z, { heat: s ? .6 : 1, b }); } }, { color: 'ike blood' }); },
    ikerhit(e, u) { const q = hit(e, u); q.way = 1; play(q, 3.2, (q, t) => { light(q.ex, q.ey, 90, 340, 1.6 * Math.max(0, 1 - t / .3)); behind(q.E, 170, .8 * Math.max(0, 1 - t / .25)); const z = leave(t, .16, .46), p = pop(t, .03), g = dice(q.seed + 4); if (z < 1) for (const [a, l, w, L, c] of [[.62, 120, 17, 1, 'GHOST'], [-.3, 195, 20, 2, 'DEEP'], [.2, 150, 17, 3, 'LIT']]) shard(D.K.top, L, q.E, a, l * p, w, .15 * out(t / .2) + .85 * z, D.C[c], g, q.w); stab(q, t, { len: 270, past: 92, wide: 112, h: 20, chip: 7, stay: .15, life: .44 }); blood(q, t, { n: 12, size: 1.15, spread: 1.3 }); }, { color: 'ike blood' }); },
    /* the kill: they burst toward him, and the heart comes along, torn out on a string of blood, into his hand. It beats once and he crushes it */
    ikerip(e, u) { const q = hit(e, u); play(q, 3.6, (q, t) => { const p = pop(t, .04), z = leave(t, .22, .62), F = D.K.flame, g = dice(q.seed), T = D.K.top, age = .02 + .24 * out(t / .2) + .74 * z; behind(q.E, 330, Math.max(0, 1 - t / .35)); light(q.ex, q.ey, 90, 460, 2.6 * Math.max(0, 1 - t / .4)); ring(q, t, 200, .4);
        blood(q, t, { n: 26, a: Math.PI, spread: 2.6, size: 1.35, far: 1.25, big: 1.25 }); const back = { u: q.w.u.map(v => -v), v: q.w.v };
        if (z < 1) { const r = 112 * (.4 + .6 * p) + 14 * t; F.put(0, spot(q.E, CARD, -9, -8), CARD, r * 1.2, r * 1.14, q.seed + 4, Math.max(0, age - .06), { ghost: 1, alpha: .6 * (1 - z) }); F.put(0, q.E, CARD, r, r * .94, q.seed, age, { heat: t < .07 ? 1.7 : 1 });
          /* the gush: one long torn wave toward him, one short beside it */
          for (const [a, l, h, w, d, s] of [[.1, Math.max(90, Math.min(230, q.far - 6)), 34, 150, 0, 1], [-.5, Math.max(70, Math.min(150, q.far * .62)), -24, 84, .015, 5]]) if (t > d) { const path = bow(-20, l, h), b = turned(back, a), s1 = Math.min(1, pop(t - d, .035)); F.bend(spot(q.E, b, -10, -8), path, .6 * z, s1, w * 1.25, q.seed + s, z, { ghost: 1, alpha: .6 * (1 - z), b }); F.bend(q.E, path, .6 * z, s1, w, q.seed + s + 1, z, { heat: 1, b }); }
          for (const [a, l, w, c, L] of [[2.5, 150, 21, 'DEEP', 2], [-1.9, 105, 16, 'LIT', 3]]) shard(T, L, q.E, a, l * p, w, .2 * out(t / .25) + .8 * z, D.C[c], g, back); }
        /* the heart */
        const m = clamp((t - .05) / .24, 0, 1), k = out(m, 3), [ux, uy] = D.env.POS && !u.dead ? D.env.POS(u) : [q.x, q.y], beside = 62 * (1 - Math.min(1, Math.abs(q.dx) * 1.3)), /* seen from behind or from the front he holds it out to his side */ H = [mix(q.ex, ux + q.dx * 58 - beside, k), mix(q.ey, uy + q.dy * 58 * (1 - beside / 70) - 14, k), Z + 44 * k + 66 * Math.sin(m * Math.PI)], end = leave(t, .92, 1.06), beat = Math.max(0, Math.sin((t - .42) * 16)) * (t > .42 && t < .8 ? 1 : 0), s = 48 * Math.min(1, t / .05) * (1 + .22 * beat) * (1 - .55 * end);
        if (t < 1.06) { behind(H, 90 + 40 * beat, .55 * (1 - end)); const E = q.E, dx = E[0] - H[0], dy = (E[1] - H[1]) * UP[1] + (E[2] - H[2]) * UP[2], w = leave(t, .26, .6); if (w < 1) for (const [o, f1, c] of [[0, 15, 'DEEP'], [7, 7, 'LIT'], [-13, 6, 'GHOST']]) T.strip(o ? 4 : 3, H, CARD, line(f => [dx * f * (1 - w), dy * f * (1 - w) - 34 * Math.sin(Math.PI * f) * k + o], f => f1 * (1 - w) * (1 - .75 * Math.sin(Math.PI * f))), D.C[c]); heart(H, s, .12 + .08 * beat, t); }
        if (t > .94) { const c = t - .94; for (let i = 0; i < 9; i++) { const a = g(0, TAU), k2 = c / g(.22, .42), go = 20 + 120 * out(k2); if (k2 < 1) T.strip(6, H, CARD, kite(Math.cos(a) * go, Math.sin(a) * go * .8 - 60 * c, a, g(20, 38) * (1 - .5 * k2), g(5, 9) * (1 - k2 * k2), .7), D.C[['DEEP', 'LIT', 'GHOST'][i % 3]]); } } }, { color: 'ike blood' }); }
  },

  body(u, x, y, dt, m) {
    /* the dust of every dash: a big kick where he pushes off, small ones behind his feet, one where he stops */
    const d = u.dash, kick = (dx, dy, s) => play(cast({ x: x + dx * 12, y: y + dy * 12, dx, dy }), .5, (q, t) => dust(q, t, s));
    if (d) { if (!m.on) { m.on = true; m.at = [x, y]; kick(-d.dx, -d.dy, 1.6); } m.way = [d.dx, d.dy]; if (Math.hypot(x - m.at[0], y - m.at[1]) > 84) { m.at = [x, y]; kick(-d.dx, -d.dy, .85); } } else if (m.on) { m.on = false; kick(m.way[0], m.way[1], .75); }
    /* charging: slivers are drawn into the blade, and it flashes as the stab gets worth two hits, then three */
    if (!(u.ikQ > 0)) { m.step = 0; return; }
    const K = u.def.kit, f = clamp(u.ikQ / K.qMax, 0, 1), n = f >= 1 ? 2 : f >= .5 ? 1 : 0, C = hand(u, x, y), g = dice(3 + u.id), b = D.along(u.fx, u.fy); use('ike rose');
    if (n > m.step) play({ x, y }, .34, (q, t) => glint(hand(u, q.x, q.y), .5, n > 1 ? 74 : 50, t, .34), { color: 'ike rose', follow: u }); m.step = n;
    behind(C, 46 + 40 * f, .3 + .4 * f); flat(D.K.top, C, b, kite(-8, 0, 0, 34 + 46 * f, 4 + 4.5 * f, .25), { lead: .1, heat: .4 + .7 * f });
    for (let i = 0; i < 5; i++) { const k = (D.env.NOW * (1.5 + f) + i / 5) % 1, a = g(0, TAU) + Math.floor(D.env.NOW * (1.5 + f) + i / 5) * 2.4, r = mix(86, 14, k ** 1.6); D.K.top.strip(3, C, CARD, kite(Math.cos(a) * r, Math.sin(a) * r, a, (14 + 34 * k) * (1 - k * k), 4.6 * Math.sin(Math.PI * k), .3), i % 2 ? D.C.LIT : D.C.DEEP); } },

  /* on whoever wears his marks */
  on(t, x, y, dt, m) { if (t.kind !== 'champ') return; const n = t.ike ? t.ike.n : 0, f = t.ikW ? t.ikW.f : 0; if (!n && !(f > 0) && !m.busy) return;
    m.cuts ||= [{}, {}, {}]; const now = D.env.NOW, ready = n >= 3, a0 = facing(m, t, dt), C = [x, y, 5], L = D.K.low, to = (v, w, r) => v + clamp(w - v, -dt * r, dt * r); m.busy = false; const lie = a => ({ u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0] }), beat = .5 + .5 * Math.sin(now * 7);
    m.hot = to(m.hot || 0, ready ? 1 : 0, 9);
    /* one cut on the street for every hit. The third shuts the ring and all of them turn red */
    for (let i = 0; i < 3; i++) { const c = m.cuts[i]; if (i < n) { if (!c.on) { c.on = true; c.age = 0; } c.see = 1; c.age += dt; } else { c.on = false; c.see = to(c.see || 0, 0, 5); } if (!(c.see > 0)) continue; m.busy = true; const p = pop(c.age, .035), b = lie(a0 + POINTS[i]), P = (w, o, l = 1, y = 0) => line(q => [mix(50, 50 + 108 * l, q * p) + o, 17 * Math.sin(Math.PI * q) - 8 + y], q => w * leaf(q, .34)), hot = m.hot * (ready || !n ? 1 : 0);
      use(ready || (!n && m.red) ? 'ike red' : 'ike steel'); L.strip(3, C, b, P(10, 9, 1, -8), D.C.GHOST, .6 * c.see); L.strip(4, C, b, P(10.5, 0), D.C.DEEP, c.see); L.strip(5, C, b, P(7.4 + hot * beat, 6, .84, 2.5), D.C.LIT, c.see); L.strip(6, C, b, P(4 + hot * beat, 12, .6, 4), D.C.CORE, c.see); if (hot) L.round(1, spot(C, b, 92, 0), GROUND, 78, D.C.DEEP, (.4 + .25 * beat) * c.see, D.GLOW, .1); }
    if (n) m.red = ready;
    /* the curve behind their back: as wide as the side the backstab works from. It fills from its middle, and is hot when it is ready */
    if (f > 0) m.f = f >= 1 ? 1 : f; m.back = to(m.back || 0, f > 0 ? 1 : 0, 6); if (m.back > 0) { m.busy = true; const full = m.f >= 1, by = t.ikW && t.ikW.by, half = ((by && by.def && by.def.kit.wCone) || 120) / 2 * D.RAD, b = lie(a0 + Math.PI), s = m.back; if (full && !m.was) m.flash = 1; m.was = full && f > 0; m.flash = Math.max(0, (m.flash || 0) - dt * 4); use(full ? 'ike red' : 'ike steel'); const R = 104, w = full ? 15 + 2.5 * beat + 14 * m.flash : 6 + 7 * m.f, h = half * (full ? 1 : .25 + .75 * m.f);
      L.strip(1, C, b, arc(0, 0, R, -half, half, 5, .5, 26), D.C.GHOST, .5 * s); L.strip(3, C, b, arc(0, 0, R + 12, -h * .9, h * .96, w * .8, .5, 26), D.C.GHOST, .5 * s); L.strip(4, C, b, arc(0, 0, R, -h, h, w, .5, 26), D.C.DEEP, s); L.strip(5, C, b, arc(0, 0, R + 1, -h * .86, h * .86, w * .68, .5, 26), D.C.LIT, s); if (full || m.f > .6) L.strip(6, C, b, arc(0, 0, R + 2, -h * .62, h * .62, w * .4, .5, 26), D.C.CORE, s); if (full) L.round(0, spot(C, b, R * .8, 0), GROUND, 130, D.C.DEEP, (.45 + .2 * beat + .5 * m.flash) * s, D.GLOW, .1); } }
}; };
