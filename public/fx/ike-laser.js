'use strict';
/* Ike in style 5: the same shapes as in style 2 (IkeShapes in ike-cel.js), cut out of hard light with straight edges. Blood is red splinters, smoke is violet glass.
   Red means his mark or a backstab, dark red is his heart rip. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md */
(window.Restyle ||= {})['ike-laser'] = D => {
const { play, cast, use, palette, pop, leave, out, mix, clamp, dice, CARD, STAND, GROUND, UP, GLOW, spot, turned, arc, kite, line, leaf, hot, dart, shards, broken, light } = D, { fill, inset, cutout } = window.IkeDraw(D), S = window.IkeShapes, M = window.IkeMoves(D), other = window.IkeBlood(D);
/* ike-cel.js has the same colors under the same names, there is only room for a few */
palette('ike steel', { EDGE: '#a8163a', DEEP: '#7b89ad', LIT: '#cad4e8', CORE: '#ffffff', GHOST: '#8a1433', DARK: '#8a1433', H1: '#ff2a4a', H2: '#dce4f6', H3: '#ff1c38', H4: '#ff4a60' });
palette('ike rose', { EDGE: '#7c1040', DEEP: '#d0264c', LIT: '#ffb0b6', CORE: '#ffffff', GHOST: '#54103a', DARK: '#7a1440', H1: '#ff2f5c', H2: '#ffb8c0', H3: '#ff2450', H4: '#ff5a78' });
palette('ike red', { EDGE: '#76091f', DEEP: '#c4122f', LIT: '#ff4d58', CORE: '#ffe9de', GHOST: '#4a0a1c', DARK: '#8a0d26', H1: '#ff1a38', H2: '#ff7a78', H3: '#ff1230', H4: '#ff3a4a' });
palette('ike blood', { EDGE: '#5e0818', DEEP: '#a30d24', LIT: '#e6283e', CORE: '#ffb3a6', GHOST: '#2e0712', DARK: '#6d0a1c', H1: '#e00f2c', H2: '#ff5a5a', H3: '#d80a26', H4: '#f0243a' });
palette('ike dust', { EDGE: '#a3978a', DEEP: '#c9bfb0', LIT: '#efe8db', CORE: '#fffaf0', GHOST: '#94897f' });
palette('ike smoke', { EDGE: '#231b33', DEEP: '#40374f', LIT: '#64587d', CORE: '#9588b3', GHOST: '#1e1829', DARK: '#2c2539', H1: '#5b46a0', H2: '#9c86d8', H3: '#4a3590', H4: '#7058b8' });
const TAU = Math.PI * 2, Z = 100, near = (C, d) => [C[0], C[1] - UP[2] * d, C[2] + UP[1] * d]; // the same spot of the picture, but d closer to the camera

/* who is hit stands at q.E, and q goes the way from him to them (or the way he looks, for what he does while he dashes past) */
function hit(e, u, face) { const X = e.x ?? u.x, Y = e.y ?? u.y; let dx = face ? e.dx ?? u.fx : X - u.x, dy = face ? e.dy ?? u.fy : Y - u.y; const far = Math.hypot(X - u.x, Y - u.y); if (Math.hypot(dx, dy) < 1e-3) { dx = u.fx || 1; dy = u.fy || 0; } const l = Math.hypot(dx, dy); return cast({ x: X - dx / l * far, y: Y - dy / l * far, dx, dy, far, z: Z }); }
const glow = (C, r, a, c = 'H3') => a > .01 && D.K.hot.round(0, C, CARD, r * .85, D.C[c], a * .5, GLOW);
/* blood as light: red splinters leave by the far side and fly on, and thin burns on the street that go out */
function blood(q, t, { n = 7, a = 0, spread = .8, size = 1, far = 1, mark = 1, big = 1 }) { if (other(q, t, { a, spread: spread * 1.3, size, far, stain: mark * .36 }, true)) return; use('ike blood'); const g = dice(q.seed + 71), base = Math.atan2(q.dy, q.dx) + a, dx = Math.cos(base), dy = Math.sin(base), w = a ? D.longer(D.along(dx, dy), dy) : q.w;
  if (big) cutout(q.E, w, S.spill, { ...M.spill(t, size * .9, .07, .28), white: 0 });
  for (let i = 0; i < n; i++) { const r = base + (g() + g() - 1) * spread * 1.3, v = g(300, 900) * far, up = g(20, 260), die = g(.2, .42), k = t / die, m = (1 - Math.exp(-7 * t)) / 7, x = Math.cos(r), y = Math.sin(r), l = g(20, 44) * size; if (k >= 1) continue; const P = [q.ex + x * (20 + v * m), q.ey + y * (20 + v * m), Math.max(8, Z + up * m * 1.4 - 300 * t * t)]; hot(P, CARD, kite(0, 0, Math.atan2(y * v * UP[1] + up * UP[2] * .5, x * v), l * (1 + 1.5 * Math.exp(-t * 16)) * (1 - .5 * k), g(3.4, 6) * size * (1 - k * k), .7), { white: .3 }); }
  if (mark && t < 1.1) { const f = { u: [dx, dy, 0], v: [-dy, dx, 0] }, L = clamp((1.1 - t) / .6, 0, 1), warm = clamp(1 - t / .5, 0, 1); for (const [y, l, k] of [[.06, 132, 8], [.5, 84, 6], [-.42, 100, 6.5]]) { const P = m => kite(12, 0, y, l * size * mark * m, k * size * m, .3); D.K.low.strip(2, [q.ex, q.ey, 5], f, P(1), D.C.DARK, L); if (warm) D.K.low.strip(3, [q.ex, q.ey, 5], f, P(.8).map(p => [p[0], p[1], p[2] * warm, p[3] * warm]), D.C.LIT, L); } } }
/* a glint on metal: one long line of light and a short one across */
function glint(C, a, size, t, life = .2) { const k = t / life; if (t < 0 || k >= 1) return; const p = pop(t, .02) * (1 - leave(t, life * .3, life)); glow(C, size, .45 * (1 - k)); for (const [d, l, w] of [[0, 1, .085], [1.75, .3, .07]]) hot(C, CARD, line(f => { const x = (f - .42) * 2 * size * l * p; return [Math.cos(a + d) * x, Math.sin(a + d) * x]; }, f => size * w * p * leaf(f, .42)), { white: .6 }); }
const ring = (q, t, r, life = .3) => { const k = t / life; if (k < 1) { broken(q, [q.ex, q.ey, 7], turned(GROUND, .3 * out(k)), r * (.3 + .72 * out(k, 4)), 11 * (1 - k * k), 5, .72 * (1 - .5 * k)); } };
const hand = (u, x, y, z = 88) => [x + u.fx * 34, y + u.fy * 34, z];
let side = 1;
const stab = (q, t, s = .74) => { glow(q.E, 120, .7 * Math.max(0, 1 - t / .13)); cutout(near(q.E, 30), q.b, S.knife, M.knife(t, s, .1, .28)); shards(q, q.E, q.w, t, 4, 1400, .6, 0, .7); };

/* the marks round somebody's feet. They turn with them */
const POINTS = [2.094, -2.094, 0];
function facing(m, t, dt) { const to = Math.atan2(t.fy, t.fx); return m.face = m.face == null ? to : m.face + Math.atan2(Math.sin(to - m.face), Math.cos(to - m.face)) * (1 - Math.exp(-22 * dt)); }

return {
  off: ['marks', 'dash dust', 'blade glint'],
  show: {
    ikestab(e, u) { const q = hit(e, u); play(q, .5, (q, t) => { blood(q, t, { n: 3, size: .62, mark: 0 }); use('ike steel'); stab(q, t); }, { color: 'ike steel' }); },
    /* it goes in thin and tears out in three prongs */
    ikeqhit(e, u) { const q = hit(e, u, 1); play(q, 1.1, (q, t) => { glow(q.E, 150, .8 * Math.max(0, 1 - t / .15)); blood(q, t, { n: 7, size: .95, big: 0 }); use('ike rose'); cutout(near(q.E, 30), q.w, S.tear, M.tear(t, .82, .11, .34)); }, { color: 'ike rose' }); },

    /* the katana: one crescent of light, first from the left, then from the right, that falls into three slivers */
    ikeslash(e, u) { const q = hit(e, u), way = side = -side, R = 200; q.O = [q.ex - q.dx * R * .72, q.ey - q.dy * R * .72, 92]; { const vx = -q.dy * way, vy = q.dx * way, up = .46 * clamp(vy * 2.2, -1, 1), l = Math.hypot(1, up); /* tilted so that it always opens to the camera */ q.k = { u: [q.dx, q.dy, 0], v: [vx / l, vy / l, up / l] }; }
      play(q, 1.1, (q, t) => { const e = clamp(t / .08, 0, 1), a = mix(1.7, -1.35, 1 - (1 - e) ** 2) - .16 * out((t - .07) / .25, 2), z = leave(t, .14, .38), g = dice(q.seed + 3), O = q.O, b = q.k;
        if (z < 1) { const P = spot(O, b, Math.cos(a) * R * .9, Math.sin(a) * R * .9); glow(spot(O, b, Math.cos(a + .35) * R * .92, Math.sin(a + .35) * R * .92), 95, .3 * (1 - leave(t, .05, .2))); light(P[0], P[1], 80, 300, 1.6 * (1 - z)); D.K.low.strip(2, [O[0], O[1], 5], { u: b.u, v: [b.v[0], b.v[1], 0] }, arc(0, 0, R, 1.4, mix(1.4, -1.4, e), 5 * (1 - z), .5, 26), D.C.H1, .5 * (1 - z));
          if (t < .14) for (const [r, w, d, l] of [[.98, 25, 0, 2.6], [.78, 8, .2, 1.7], [1.1, 5, .5, 1.3]]) hot(O, b, arc(0, 0, R * r, a + d + l * mix(.12, 1, e), a + d, w, .8, 32), { white: .5, lead: .85 });
          else for (const [from, to, r, w, far] of [[-.04, 1.2, 1, 22, 34], [.8, 1.8, .84, 11, 10], [1.4, 2.6, 1.02, 14, 26]]) { const o = out((t - .14) / .25, 2) * far, s = (to - from) * .32 * z; hot(O, b, arc(0, 0, R * r + o, a + to - s, a + from + s * .4, w * (1 - z), .72, 24), { white: .45 * (1 - z), lead: .7 }); } }
        for (let i = 0; i < 9; i++) { const f = i / 8, a0 = mix(1.25, -1.3, f) + g(-.07, .07), s = t - .08 * f, k = s / g(.18, .36), go = g(170, 400) * (1 - Math.exp(-s * 9)) * .6, r = R * g(.9, 1.04), l = g(26, 58), w = g(3.6, 6.5); if (s < 0 || k >= 1) continue; const x = Math.cos(a0), y = Math.sin(a0); hot(O, b, kite(x * (r + go * .45) + y * go, y * (r + go * .45) - x * go, a0 - Math.PI / 2 + .42, l * (1 + Math.exp(-s * 14)) * (1 - k * .4), w * (1 - k * k), .68)); }
        blood(q, t, { n: 7, a: -.75 * way, size: .9, mark: .8 }); }, { color: 'ike steel' }); },

    /* the third hit: a cross over their head */
    ikemark(e) { const C = [e.x, e.y, 226]; play({ x: e.x, y: e.y }, .6, (q, t) => { glow(C, 105, .75 * (1 - t / .6)); cutout(C, CARD, S.cross, { ...M.cross(t, .42, .32, .58), rim: 2.4 }); }, { color: 'ike red' }); },
    /* and when it goes off the same cross breaks open, right through them */
    ikepop(e, u) { const q = hit(e, u); play(q, 1.1, (q, t) => { light(q.ex, q.ey, 90, 400, 2.4 * Math.max(0, 1 - t / .3)); glow(q.E, 210, .9 * Math.max(0, 1 - t / .2)); ring(q, t, 150); blood(q, t, { n: 10, spread: 1.7, size: 1.05, far: 1.2, big: 0 }); use('ike red'); cutout(near(q.E, 30), CARD, S.cross, M.cross(t, .84, .13, .38)); for (const a of [.84, 2.6, 3.98, 5.7]) shards({ seed: q.seed + a }, q.E, CARD, t, 2, 1900, .25, a, .8); }, { color: 'ike red' }); },

    /* ---- Q ---- */
    ikeqon(e, u) { play({ x: u.x, y: u.y }, .24, (q, t) => glint(hand(u, q.x, q.y, 95), .5, 46, t, .24), { color: 'ike rose', follow: u }); },
    ikeqgo() {}, // his feet and the streak say it
    /* the tails of his coat in hard light, the whole way he goes */
    ikeq(e, u) { const L = e.r || 140, run = L / u.def.kit.qFast, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 92 }); play(q, run + .36, (q, t) => { const k = clamp(t / run, 0, 1), z = leave(t, run + .06, run + .34); glow(spot(q.C, q.b, k * L - 20, 0), 105, .5 * (1 - z)); D.K.low.strip(2, [q.x, q.y, 5], q.f, line(f => [f * L * k, 0], f => 7 * (1 - z) * leaf(f, .75)), D.C.H1, .6 * (1 - z));
        cutout(q.C, q.b, S.coat, { ...M.coat(k, z, L, .92), white: .7 }); }, { color: 'ike rose' }); },
    /* the line that shows how far he would go: a blade laid on the street. Its tip is where he lands. One, two or three notches: how many hits it adds */
    aim(e) { const { x, y, dx, dy, len, f } = e, b = { u: [dx, dy, 0], v: [-dy, dx, 0] }, L = D.K.low, C = [x, y, 5], w = 7 + 5 * f; for (const [c, m] of [['#e39a4c', 1], ['#ffe3b4', .5]]) L.strip(m < 1 ? 7 : 6, C, b, [[42, 0, 0, 0], [70, 0, w * .5 * m, w * .5 * m], [len - 44, 0, w * m, w * m], [len - 26, 0, w * 1.9 * m, w * 1.9 * m], [len, 0, 0, 0]], c, .95);
      const n = 1 + Math.floor(2 * f + .01); for (let i = 0; i < n; i++) for (const s of [1, -1]) L.strip(7, C, b, kite(len - 46 - i * 17, s * (w + 5), Math.PI - s * .5, 20, 4.5, .3), i === 2 ? '#fff6e2' : '#ffe3b4'); },
    /* he turns invisible: a flash, and three hooked pieces of violet glass that slide apart where he stood. They say nothing about where he goes */
    hid(e) { play({ x: e.x, y: e.y }, .7, (q, t) => { const g = dice(q.seed), C = [e.x, e.y, 10], p = pop(t - .03, .045); glow([e.x, e.y, 90], 170, .5 * Math.max(0, 1 - t / .3));
        for (const [k, way, d, c] of [['smokeBack', [40, 26], .1, ['DARK', 'H1']], ['smokeMid', [-46, 6], .05, ['H1', 'H4']], ['smokeFront', [22, -14], 0, ['H4', 'H2']]]) if (t > .03) { const z = leave(t, .22 - d, .66 - d), at = ([x, y]) => [x * (.3 + .7 * p) + way[0] * z, 80 + (y - 80) * (.3 + .7 * p) + way[1] * z], sh = S[k]; for (const [P, i, n] of [[sh.out, 0, 0], [sh.lit, 1, 0]]) fill(D.K.hot, 3 + i, C, CARD, P.map(l => inset(l.map(at), sh.fat * z * (i ? .8 : 1))), D.C[c[i]], .95); }
        use('ike rose'); if (t < .11) cutout(spot(C, CARD, 0, 92), CARD, S.flash, { at: (u, v) => [u * pop(t + .01, .02), v * pop(t + .01, .02)], eat: leave(t, .05, .11) }); use('ike smoke');
        for (let i = 0; i < 7; i++) { const a = g(0, TAU), k = t / g(.3, .55), r = mix(125, 34, out(k, 2)); if (k < 1) hot([e.x, e.y, 90], CARD, kite(Math.cos(a) * r, Math.sin(a) * r * .9, a, g(20, 40) * (1 - .5 * k), g(3, 5) * (1 - k * k), .3), { white: .2 }); } }, { color: 'ike smoke' }); },

    /* ---- W ---- */
    /* ready: his knife hangs over their back for a moment, point down */
    ikewmark(e) { play({ x: e.x, y: e.y }, .4, (q, t) => { const C = near([e.x, e.y, 176 - 40 * pop(t, .04)], 45); glow(C, 115, .75 * (1 - t / .4)); cutout(C, turned(CARD, -Math.PI / 2), S.knife, { ...M.knife(t, .62, .17, .38), rim: 2.6 }); }, { color: 'ike red' }); },
    /* from behind: blood shoots up out of their back like a crown of glass, whichever way he stabs */
    ikewstab(e, u) { const q = hit(e, u); play(q, 1.1, (q, t) => { light(q.ex, q.ey, 90, 360, 2.2 * Math.max(0, 1 - t / .28)); ring(q, t, 118, .28); glow(q.E, 170, .8 * Math.max(0, 1 - t / .2)); blood(q, t, { n: 9, size: 1.1, far: 1.15, big: 0 }); use('ike red'); cutout(near([q.ex, q.ey, 96], 40), CARD, S.geyser, M.geyser(t, q.dx < -.02 ? -1 : 1, .3 * Math.abs(q.dx), .74, .14, .42)); }, { color: 'ike red' }); },
    /* what he took comes to him: lines of red light wind up round him and into his chest */
    ikewheal(e, u) { play({ x: u.x, y: u.y }, .66, (q, t) => { glow([q.x, q.y, 85], 85, .22 * Math.sin(Math.PI * clamp(t / .66, 0, 1))); for (let i = 0; i < 5; i++) { const k = (t - i * .035) / .48; if (k <= 0 || k >= 1) continue; const way = i % 2 ? 1 : -1, a0 = i / 5 * TAU; hot(near([q.x, q.y, 0], 40), STAND, line(f => { const s = clamp(out(k, 1.7) * 1.25 - (1 - f) * .42, 0, 1), a = a0 + way * s * 3.2, r = 100 * (1 - s) ** .7; return [Math.cos(a) * r, (24 + 84 * s) * UP[2] + Math.sin(a) * r * UP[1]]; }, f => (i % 3 ? 4.5 : 6.5) * Math.sin(Math.PI * k) ** .6 * leaf(f, .76), 16), { white: .4, lead: .8 }); } }, { color: 'ike red', follow: u }); },

    /* ---- E ---- */
    /* he draws: every place the blade has been stays in the air for a moment, like a fan */
    ikekatana(e, u) { const w = u.fx < -.02 ? -1 : 1; play({ x: u.x, y: u.y }, .36, (q, t) => { const C = near([q.x + 10 * w, q.y, 72], 30), b = w > 0 ? CARD : { u: [-1, 0, 0], v: UP }; glow(spot(C, b, 60, 20), 90, .35 * Math.max(0, 1 - t / .3)); cutout(C, b, S.fan, { ...M.fan(t, .76, .1, .32), white: .8, rim: 2.8 }); if (t > .06) glint(spot(C, b, 64, 128), 1.1 * w, 44, t - .06, .24); }, { color: 'ike steel', follow: u }); },
    /* the dash: the wave off a bow, on the street, as wide as the lane he cuts. Over it only the edge of the blade */
    ikee(e, u) { const L = e.r || 300, run = L / 1500, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 62 }); play(q, run + .4, (q, t) => { const k = clamp(t / run, 0, 1), z = leave(t, run + .06, run + .36), W = u.r + 42, m = M.wake(k, z, L, W), low = D.K.low, G = [q.x, q.y, 6], cut = (P, c, L2, more = 0) => fill(low, L2, G, q.f, P.map(l => inset(l.map(([x, y]) => m.at(x, y)), z * 13 + more)), c, 1);
        glow(spot(q.C, q.b, k * L, 0), 90, .4 * (1 - z)); if (z < 1) { D.K.low.round(0, spot(G, q.f, k * L - 40, 0), GROUND, 150, D.C.H1, .4 * (1 - z), GLOW, .05); cut(S.wake.out, D.C.H1, 3); cut(S.wake.out, D.C.DEEP, 4, 3.5); cut(S.wake.lit, D.C.H2, 5); cut(S.wake.core, D.C.CORE, 6); }
        hot(q.C, q.b, line(f => [mix(k * L - 150 * (1 - z), k * L + 52, f), 5], f => 7 * (1 - z) * leaf(f, .7)), { white: .5, lead: .7 }); }, { color: 'ike steel' }); },
    /* everybody he passes: one stroke, and what it cut slides apart */
    ikeecut(e, u) { const q = hit(e, u, 1); play(q, 1.1, (q, t) => { glow(q.E, 130, .7 * Math.max(0, 1 - t / .15)); blood(q, t, { n: 6, size: .95, big: 0 }); use('ike steel'); cutout(near(q.E, 30), turned(q.w, .5), S.sever, M.sever(t, .84, .11, .33)); shards(q, q.E, q.w, t, 3, 1700, .7, .4, .8); }, { color: 'ike steel' }); },

    /* ---- R ---- */
    /* a hand of light reaches ahead of him, its arm stretched back to where he started */
    ikerdash(e, u) { const q = cast({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, z: 88 }); play(q, .4, (q, t) => { if (t < .02) q.real = !!u.dash; if (q.real && (u.dash || !q.P)) q.P = D.env.POS ? D.env.POS(u) : [u.x, u.y]; const f = out(t / .12), [x, y] = q.real ? q.P : [q.x + q.dx * 220 * f, q.y + q.dy * 220 * f], l = Math.hypot(x - q.x, y - q.y), b = l > 8 ? D.along((x - q.x) / l, (y - q.y) / l) : q.b, z = leave(t, .13, .38); glow(spot([x, y, 88], b, -46, 0), 95, .4 * (1 - z)); if (z < 1) cutout([x + q.dx * 8, y + q.dy * 8, 88], b, S.hand, { ...M.hand(t, l, z, .95), white: .7 }); }, { color: 'ike blood' }); },
    /* the hole that hand tears in them */
    ikerhit(e, u) { const q = hit(e, u); play(q, 1.1, (q, t) => { light(q.ex, q.ey, 90, 360, 2 * Math.max(0, 1 - t / .28)); glow(q.E, 160, .7 * Math.max(0, 1 - t / .18)); blood(q, t, { n: 9, size: 1.1, big: 0 }); const m = M.hole(t, .7, .11, .36); if (m.eat < 1) for (const [P, c, L, k] of [[S.hole.out, D.C.H1, 3, 0], [S.hole.out, D.C.DEEP, 4, 3.5], [S.hole.lit, D.C.H2, 5, 0], [S.hole.core, D.C.CORE, 6, 0]]) fill(D.K.hot, L, near(q.E, 30), q.w, [...P.map(l => inset(l.map(([x, y]) => m.at(x, y)), 20 * m.eat + k)), Array.from({ length: 7 }, (_, i) => { const a = -i / 7 * TAU, r = 50 * (1 + .5 * m.eat) + k; return m.at(-6 + Math.cos(a) * r, 2 + Math.sin(a) * r * .85); })], c); }, { color: 'ike blood' }); },
    /* the kill: light tears out of them toward him, and in it their heart, cut like a stone. It beats once in his hand and he breaks it */
    ikerip(e, u) { const q = hit(e, u); play(q, 1.45, (q, t) => { const back = { u: q.w.u.map(v => -v), v: q.w.v }, reach = clamp(q.far - 10, 90, 230), g = dice(q.seed), T = t - .95; glow(q.E, 200, .8 * Math.max(0, 1 - t / .2)); light(q.ex, q.ey, 90, 460, 3 * Math.max(0, 1 - t / .35)); ring(q, t, 200, .36);
        for (const [a, l, w, d] of [[.12, reach * .95, 25, 0]]) dart(q.E, back, a, l, w, t - d, .46, .45, 14); shards(q, q.E, back, t, 6, 1900, 1.1); blood(q, t, { n: 14, big: 0, a: Math.PI, spread: 1.6, size: 1.2, far: 1.15, mark: 1.25 });
        const m = clamp((t - .05) / .22, 0, 1), k = out(m, 3), [ux, uy] = D.env.POS && !u.dead ? D.env.POS(u) : [q.x, q.y], beside = 62 * (1 - Math.min(1, Math.abs(q.dx) * 1.3)), /* seen from behind or from the front he holds it out to his side */ H = [mix(q.ex, ux + q.dx * 58 - beside, k), mix(q.ey, uy + q.dy * 58 * (1 - beside / 70) - 14, k), Z + 44 * k + 66 * Math.sin(m * Math.PI)], beat = t > .42 && t < .8 ? Math.max(0, Math.sin((t - .42) * 16)) : 0, s = 50 * Math.min(1, t / .05) * (1 + .2 * beat); use('ike blood');
        if (T < 0) { glow(H, 100 + 60 * beat, .6 + .3 * beat); const w = leave(t, .24, .5), dx = q.E[0] - H[0], dy = (q.E[1] - H[1]) * UP[1] + (q.E[2] - H[2]) * UP[2]; if (w < 1) hot(H, CARD, line(f => [dx * f * (1 - w), dy * f * (1 - w) - 30 * Math.sin(Math.PI * f) * k], f => 9 * (1 - w) * (1 - .7 * Math.sin(Math.PI * f))), { white: .35 });
          /* five facets with a little dark between them: a heavy leaning body and its smaller shoulder */
          const b = turned(CARD, .1 + .07 * beat), F = (x, y, a, l, w2, p, white) => hot(H, b, kite(x * s, y * s, a, l * s, w2 * s, p), { white: white + .3 * beat, lead: .2 }), o = .06 * beat; F(.2 + o, -1.08, 1.42, 1.85, .42, .68, .12); F(.12 - o, -1.05, 1.98, 1.62, .34, .7, .3); F(.5 + o, -.5, 1.3, 1.1, .2, .6, 0); F(-.02, .52, 1.35, .72, .13, .25, .1); F(-.34 - o, .5, 1.95, .5, .11, .25, 0); }
        else { glow(H, 130, Math.max(0, 1 - T / .16)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + g(-.25, .25); dart(H, CARD, a, g(48, 104), g(6, 11), T, g(.2, .34), .4, 10); } } }, { color: 'ike blood' }); }
  },

  body(u, x, y, dt, m) {
    /* every dash: splinters of light kicked back along the street from where he pushes off, then behind his feet */
    const d = u.dash, kick = (dx, dy, s) => play(cast({ x: x + dx * 12, y: y + dy * 12, dx, dy }), .34, (q, t) => { const p = pop(t, .04), z = leave(t, .1, .33); cutout([q.x, q.y, 10], q.b, S.puff, { at: (x, y) => [s * (x * .72 * p + 60 * z), s * y * .6 * p], eat: z, rim: 2 }); }, { color: 'ike dust' });
    if (d) { if (!m.on) { m.on = true; m.at = [x, y]; kick(-d.dx, -d.dy, 1.25); } m.way = [d.dx, d.dy]; if (Math.hypot(x - m.at[0], y - m.at[1]) > 92) { m.at = [x, y]; kick(-d.dx, -d.dy, .62); } } else if (m.on) { m.on = false; kick(m.way[0], m.way[1], .6); }
    /* charging: light is drawn into the blade, and it flashes as the stab gets worth two hits, then three */
    if (!(u.ikQ > 0)) { m.step = 0; return; }
    const K = u.def.kit, f = clamp(u.ikQ / K.qMax, 0, 1), n = f >= 1 ? 2 : f >= .5 ? 1 : 0, C = hand(u, x, y), g = dice(3 + u.id), b = D.along(u.fx, u.fy), T = D.env.NOW * (1.6 + f); use('ike rose');
    if (n > m.step) play({ x, y }, .26, (q, t) => glint(hand(u, q.x, q.y), .5, n > 1 ? 90 : 60, t, .26), { color: 'ike rose', follow: u }); m.step = n;
    glow(C, 36 + 30 * f, .15 + .2 * f); hot(C, b, kite(-10, 0, 0, 36 + 54 * f, 3 + 3.6 * f, .2), { white: .3 + .35 * f, lead: .1 });
    for (let i = 0; i < 5; i++) { const s = T + i / 5, k = s % 1, a = g(0, TAU) + Math.floor(s) * 2.4, r = mix(96, 14, k ** 1.7); hot(C, CARD, kite(Math.cos(a) * r, Math.sin(a) * r, a, (12 + 40 * k) * (1 - k * k), 3.2 * Math.sin(Math.PI * k), .25), { white: .3 }); } },

  /* on whoever wears his marks. All of it lies on the street, so they stand in front of it */
  on(t, x, y, dt, m) { if (t.kind !== 'champ') return; const n = t.ike ? t.ike.n : 0, f = t.ikW ? t.ikW.f : 0; if (!n && !(f > 0) && !m.busy) return;
    m.cuts ||= [{}, {}, {}]; const ready = n >= 3, a0 = facing(m, t, dt), C = [x, y, 5], L = D.K.low, to = (v, w, r) => v + clamp(w - v, -dt * r, dt * r), beat = .5 + .5 * Math.sin(D.env.NOW * 7), lie = a => ({ u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0] }); m.busy = false;
    /* one tick for every hit. The third shuts the ring and all of them turn red */
    for (let i = 0; i < 3; i++) { const c = m.cuts[i]; if (i < n) { if (!c.on) { c.on = true; c.age = 0; } c.see = 1; c.age += dt; } else { c.on = false; c.see = to(c.see || 0, 0, 7); } if (!(c.see > 0)) continue; m.busy = true; const red = ready || (!n && m.red), b = lie(a0 + POINTS[i]), p = pop(c.age, .025); use(red ? 'ike red' : 'ike steel');
      L.round(1, spot(C, b, 104, 0), GROUND, red ? 88 : 60, D.C.H1, (red ? .5 + .25 * beat : .28 + .6 * Math.max(0, 1 - c.age / .25)) * c.see, GLOW, .05); for (const [s, col, k, lay] of [[S.tick.out, D.C.H1, 0, 3], [S.tick.out, D.C.DEEP, 2.4, 4], [S.tick.lit, D.C.H2, 0, 5], [S.tick.core, D.C.CORE, red ? .6 - 1.2 * beat : 0, 6]]) fill(L, lay, C, b, s.map(l => inset(l.map(([x, y]) => [mix(50, x, p), y * p]), k)), col, c.see); }
    if (n) m.red = ready;
    /* the curve behind their back: as wide as the side the backstab works from. It closes from both ends, and burns when it is ready */
    if (f > 0) m.f = f >= 1 ? 1 : f; m.back = to(m.back || 0, f > 0 ? 1 : 0, 7); if (m.back > 0) { m.busy = true; const full = m.f >= 1, by = t.ikW && t.ikW.by, half = ((by && by.def && by.def.kit.wCone) || 120) / 2 * D.RAD, b = lie(a0 + Math.PI), s = m.back, R = 106; if (full && !m.was) m.flash = 1; m.was = full && f > 0; m.flash = Math.max(0, (m.flash || 0) - dt * 5); use(full ? 'ike red' : 'ike steel');
      const bow1 = (l, r, h0, h1, w, c, a = 1, p = .5) => L.strip(l, C, b, arc(0, 0, r, h0, h1, w, p, 24), c, a * s); bow1(2, R + 15, -half, half, 2.2, D.C.H1, .8);
      if (full) { const w = 13 + 2 * beat + 13 * m.flash; L.round(1, spot(C, b, R * .8, 0), GROUND, 135, D.C.H1, (.5 + .25 * beat + .5 * m.flash) * s, GLOW, .05); bow1(3, R, -half, half, w, D.C.H1); bow1(4, R + 1, -half * .88, half * .88, w * .68, D.C.H2); bow1(5, R + 2, -half * .7, half * .7, w * .42, D.C.CORE); }
      else for (const v of [1, -1]) { const e = v * half * (1 - m.f), w = 5 + 4 * m.f; bow1(3, R, v * half, e, w, D.C.H1, 1, .6); bow1(4, R, v * half * .97, e, w * .55, D.C.CORE, 1, .6); } } }
}; };
