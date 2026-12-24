'use strict';
/* Thick liquid that holds together, for effects written by hand (drunk.js). It needs kit.js and studio/wisps.js before it.
   After the water that lets go in Magia Record (sakugabooru 119075, 10.4 to 11.2 s) and the green water in Little Witch Academia (70239, 10 to 16 s):
     1. one wide smooth body with lumps in it. Its front is round, never a hair
     2. it gets thin in a few places only, and it breaks there. What is left pulls itself round: ovals and beads that lie along the way they flew
     3. arms end in a heavy knob on a thin neck, and the room between two arms is a round bay
     4. a wide shadow on one side, a wide lit side, and one short wet light where it is thickest */
/* its dice. h: where along it the liquid is thickest. S: the arms that part from it toward the back, [how far out, start, end, thickness, how late they part] */
const gulp = (g, arms = 3) => { const way = g() < .5 ? 1 : -1; return { a: g(0, TAU), b: g(0, TAU), k: g(7, 10), m: g(14, 19), h: g(.66, .8), way, S: Array.from({ length: arms }, (_, i) => ({ o: way * (i % 2 ? -1 : 1) * [1.25, 1.3, 2.3, 2][i % 4] * g(.85, 1.15), a: [0, .3, .16, .42][i % 4] + g(0, .08), b: [.8, .96, .6, .9][i % 4], w: [.36, .27, .16, .2][i % 4] * g(.85, 1.2), k: g(1.2, 1.9), p: g(0, TAU) })) }; };
/* the shapes of one picture. Every arm is a group of its own, and groups that come close melt into each other with a web between them, as wet things do */
const wet = () => ({ body: [], fold: [], shine: [] });
const meld = (G, k) => { const F = G.filter(q => q.length).map(crowd), n = F.length; return n ? (x, y) => { let m = PAD; for (let i = 0; i < n; i++) { const v = F[i](x, y); if (v < PAD - 1) m = smin(m, v, k); } return m; } : null; };
/* path(u) answers [x, y, scale, in front (above 0) or behind], u 1 is the front. w: half the thickness. wear: 0 whole, 1 gone, thin places first. T: what lies in front, K: behind. side: the lit side, 1 is left of the way. stands: a band that goes round somebody, so its arms lie over and under it also where it turns. plain: too small for a shadow and a light */
const gush = (path, w, q, T, { from = 0, to = 1, wear = 0, age = 0, n = 46, back, side = 1, spread = 1, stands, plain } = {}) => {
  const C = along(n, t => path(mix(from, to, t))), N = C.map((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return stands ? [0, 1] : [-y / l, x / l]; });
  const strip = (key, at) => { const A = [], B = []; let last = null; for (let i = 0; i <= n; i++) { const t = i / n, z = C[i][2] ?? 1, h = at(t); let p = null; if (h) { const r = h[1] * w * z, off = w * z * wear * (h[2] ?? 1), o = h[0] * w * z; p = [C[i][0] + N[i][0] * o, C[i][1] + N[i][1] * o, r > off ? Math.sqrt(r * r - off * off) : 0]; } if (p && last) ribbon([last, p], back && (C[i][3] ?? 1) < 0 ? B : A); last = p; } if (A.length) T[key].push(A); if (B.length) back[key].push(B); };
  const thick = t => { const e = t > q.h ? Math.sqrt(Math.max(0, 1 - ((t - q.h) / (1 - q.h)) ** 2)) : mix(.12, 1, (t / q.h) ** 1.25); return e * (1 - mix(.5, .22, clamp(t / q.h)) * (.5 + .32 * Math.sin(q.k * t + q.a + age * .14) + .18 * Math.sin(q.m * t + q.b - age * .1))); };
  strip('body', t => [0, thick(t)]);
  for (const s of q.S) strip('body', t => { const u = (t - s.a) / (s.b - s.a); if (u < 0 || u > 1) return null; /* a knob at its end, then a neck, then it runs into the body */ const r = s.w * (.5 + .5 * u + .7 * Math.exp(-(((u - .1) / .08) ** 2))) * Math.min(1, u * 14 + .15) ** .5 * (1 - .28 * Math.sin(u * 9 + s.p)); return [s.o * spread * (1 - u) ** s.k + s.o * .32 * (1 - u), r, .8]; });
  if (plain) return;
  /* the shadow is a long fold inside the liquid on the side away from the light, pointed at both ends. It never follows the edge */
  strip('fold', t => { const u = (t - .1) / .62; return u < 0 || u > 1 ? null : [-side * .4 * thick(t) - side * .1 * Math.sin(u * 5 + q.a), .5 * Math.sin(Math.PI * u) ** .8 * thick(t), .4]; });
  /* one long wet light, thin, with a gap, along the lit side */
  strip('shine', t => { const u = (t - .3) / .63; if (u < 0 || u > 1) return null; const gap = Math.abs(u - .3) < .055 ? 0 : 1; return [side * .42 * thick(t), gap * .2 * Math.sin(Math.PI * clamp(u < .3 ? u / .3 : (u - .3) / .7)) ** .6 * thick(t), .5]; }); };
/* a bead along angle a, l long and w thick, round at both ends and heavier in front */
const bead = (x, y, a, l, w, T) => { const c = Math.cos(a), s = Math.sin(a), A = [], B = []; if (w < .8) return; ribbon(along(5, t => [x + c * l * (t - .5), y + s * l * (t - .5), w * mix(.55, 1, t)]), A); T.body.push(A); if (w > 3.4) { ribbon(along(3, t => [x + c * l * (t * .5 - .1) - s * w * .3, y + s * l * (t * .5 - .1) + c * w * .3, w * .26]), B); T.shine.push(B); } };
/* paints it: C the colors, behind: a darker set for what lies behind somebody. k: how wide the webs are. bite: what is eaten away */
const pourOut = (put, T, C, { behind, k = 6, bite } = {}) => { const eat = f => f && bite ? less(f, bite) : f; put(behind ? C.wave : C.mid, [eat(meld(T.body, k))], { glow: C.glowCol2 }); put(behind ? C.deep : C.dark, [eat(fb(T.fold.flat()))]); put(behind ? C.mid : C.light, [eat(fb(T.shine.flat()))], { glow: C.glowCol }); };
/* one set of colors turning into another */
const blend = (A, B, k) => { const h = (a, b) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(k))).toString(16).padStart(2, '0')).join(''); return Object.fromEntries(Object.keys(A).map(c => [c, h(A[c], B[c])])); };
