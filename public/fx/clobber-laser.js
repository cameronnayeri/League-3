'use strict';
/* Clobber in style 5. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   The drawings and the moments are the ones in clobber-cel.js (ClobberShapes, ClobberMoves). Here they are cut out of hard light: every round corner becomes a straight cut, with a dark edge, a colored rim and a white middle that glows */
(window.Restyle ||= {})['clobber-laser'] = D => {
  const { play, pop, leave, out, clamp, dice, hot, arc, spot, turned, CARD, STAND, GROUND, UP, TAU } = D, shapes = window.ClobberShapes(D), { SHAPES, strips, paint, CHIP } = shapes;
  const glow = (C, r, a) => { if (a > .02) D.K.hot.round(0, C, STAND, r, D.C.H3, a * .42, D.GLOW); };
  const draw = (name, C, b, { w, h, x = 0, y = 0, z = 0, heat = 1, alpha = 1, over = 0 }) => { z = Math.round(clamp(z, 0, 1) * 12) / 12; if (z >= 1) return; const s = SHAPES[name], H = D.K.hot, L = over ? 5 : 2, c = D.C, e = z * s.t * .92, ink = 3 / Math.max(20, Math.abs(h)), O = [x, y];
    /* see through inside, so whoever stands in it is seen: light along one side, and white only where it is hottest */
    s.parts.forEach((p, i) => { const o = { hard: true }, V = (d, more) => strips(name, i, e + d, z, { ...o, ...more }), solid = p.tone === 'CORE'; paint(H, L - 1, C, b, V(-ink), w, h, ...O, c.DARK, .5 * alpha); paint(H, L, C, b, V(0), w, h, ...O, c.H1, (solid ? 1 : .55) * alpha); paint(H, L + 1, C, b, V(0, { kind: 'rim', edge: s.t * .45 }), w, h, ...O, p.tone === 'DARK' ? c.H1 : c.H2, alpha); if (solid) return paint(H, L + 2, C, b, V(s.t * .2), w, h, ...O, c.CORE, alpha); if (p.plain || heat * (1 - z) < .3) return; paint(H, L + 1, C, b, V(s.t * .3, { kind: 'lit' }), w, h, ...O, c.H1, .8 * alpha); paint(H, L + 2, C, b, V(s.t * .3, { kind: 'core' }), w, h, ...O, c.CORE, alpha); }); };
  /* light thrown back by his feet when he pushes off: two flat skid marks and a few chips */
  const puff = (x, y, dx, dy, size, two, life, color) => play({ x, y, dx, dy }, .34, (q, t) => { const p = pop(t, .035), z = leave(t, .1, .33), n = size * .062 * (1 - z); if (z < 1) for (const o of two ? [1, -1] : [0]) { const a = size * (.1 + .7 * z), e = size * (.2 + 1.1 * p + .2 * z); hot([q.x, q.y, 6], q.f, [[a, o * size * .17, n * .8, n * .8], [a + 4, o * size * .17, n, n], [e - 8, o * size * .2, n * .9, n * .9], [e, o * size * .2, n * .3, n * .8]], { white: .4 }); } }, { color, under: true });
  return window.ClobberMoves(D, { shapes, draw, glow, puff,
    bar(C, b, P, i) { hot(C, b, P, { white: i ? .5 : .3, lead: .6 }); },
    chip(C, b, l, w) { hot(C, b, CHIP(l * 1.1, w * .9), { white: .5 }); },
    smoke() {},
    /* eight straight bars, like the ropes of a ring */
    ring(q, r, k) { const R = r * (.2 + .82 * out(k * 2, 4)), w = 13 * (1 - k * k); for (let i = 0; i < 8; i++) { const b = turned(GROUND, i / 8 * TAU + .39), l = R * .37 * (1 - .6 * k); hot([q.ix, q.iy, 6], b, [[R * .94, -l, w * .4, w * .4], [R * .94, -l + 8, w, w], [R * .94, l - 8, w, w], [R * .94, l, w * .4, w * .4]], { white: .5 }); } },
    lick(name, C, x, y, w, h, z, al) { paint(D.K.air, 2, C, CARD, strips(name, 0, Math.min(.9, z) * SHAPES[name].t + .03, 0, { hard: true }), w * .8, h, x, y, D.C.CORE, al * .9); } });
};
