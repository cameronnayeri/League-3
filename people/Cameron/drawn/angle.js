'use strict';
/* An angular slash, after the red one in Sarkisov's GIF 17: a ribbon with hard corners, like bent glass.
   The path is a list of corners. Each drawing the front arrives at a corner, so it always ends in a point. The outer edge never moves:
   paint goes from the inner edge, tail first. The straight stretches snap, the corners stay as bent splinters, flakes stay where paint was. */
{
const any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; }, cut = (f, b) => (x, y) => Math.max(f(x, y), -b(x, y)), shift = (f, X, Y) => (x, y) => f(x - X, y - Y), turn = (f, a) => { const c = Math.cos(a), q = Math.sin(a); return (x, y) => f(x * c + y * q, y * c - x * q); };
/* far away from a shape the distance to its box is enough, which is much quicker */
const boxed = (f, P) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), a = Math.min(...X) - 1, b = Math.max(...X) + 1, c = Math.min(...Y) - 1, e = Math.max(...Y) + 1; return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 14 ? m : f(x, y); }; };
const V = { dir: a => [Math.cos(a), Math.sin(a)], add: (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k] };
/* one ribbon. S: { segs: [[length, turn before it in degrees, width at its end]], start, way, born: [drawing each corner is reached], ... } */
function ribbon(S, g) {
  const P = [[0, 0]], A = [], U = [0]; let a = S.start;
  S.segs.forEach(([l, turn]) => { a += turn * Math.PI / 180 * S.way; A.push(a); P.push(V.add(P[P.length - 1], V.dir(a), l)); U.push(U[U.length - 1] + l); });
  const N = S.segs.length, W = [0, ...S.segs.map(s => s[2])], side = S.way * Math.PI / 2;
  /* the way from an outer corner to its inner one, and how much longer that is than the width */
  const inn = P.map((_, i) => { const p = A[Math.max(0, i - 1)], q = A[Math.min(N - 1, i)], m = p + (q - p) / 2; return [V.dir(m + side), Math.min(1.75, 1 / Math.max(.2, Math.cos((q - p) / 2)))]; });
  const born = i => S.born[i];
  /* where each straight stretch snaps, how early, and how the light falls on that face */
  const snap = S.segs.map((_, i) => ({ t: g() < .5 ? g(.24, .4) : g(.58, .74), early: g(-.2, .8), hard: g(.8, 1.3), tooth: g(.12, .3) })), keep = P.map(() => g(-.5, .7));
  /* what is left of the width, by how many drawings ago the front came by */
  const left = k => k <= 0 ? 1 : k < 1 ? mix(1, .8, k) : k < 2 ? mix(.8, .5, k - 1) : k < 3 ? mix(.5, .3, k - 2) : k < 4 ? mix(.3, .17, k - 3) : k < 5.5 ? mix(.17, .05, (k - 4) / 1.5) : .05 - (k - 5.5) * .05;
  const W0 = Math.max(...W);
  /* the nodes of drawing d: [place on the path, width, corner number or -1] */
  const nodes = d => { const L = [], age = i => (d - born(i)) / S.slow - keep[i] * .8, at = i => i === 0 ? 0 : mix(W[i], W0, .12) * left(age(i)) - Math.max(0, age(i) - 5) * 2;
    for (let i = 0; i <= N; i++) { if (i === 0 || i === N) L.push([U[i], i === 0 ? -Math.max(0, d - S.born[1]) * 3 / S.slow : Math.min(0, 1 - Math.max(0, age(i)) * 2), i]); else L.push([U[i], at(i), i]);
      if (i < N) { const s = snap[i], w0 = i === 0 ? 0 : Math.max(0, at(i)), w1 = i === N - 1 ? 0 : Math.max(0, at(i + 1)), k = (d - born(i + 1)) / S.slow + s.early, gone = k < .9 ? 0 : k < 2 ? mix(0, .55, (k - .9) / 1.1) : mix(.55, 2.6, (k - 2) / 3) * s.hard * S.brittle, m = i === 0 || i === N - 1 ? 1.5 : 1;
        /* a tooth in the inner edge: it rises slowly and drops at once */
        const u = mix(U[i], U[i + 1], s.t), w = mix(w0, w1, s.t) * m * (1 - gone), o = s.tooth * mix(.35, 1, ramp(.5, 2.5, k)); if (w > 0 && k > .2) L.push([u - 2, w * (1 + o), -1], [u + 3, w * (1 - o * .8), -1]); else L.push([u, w, -1]); } }
    return L; };
  const spot = u => { let i = 0; while (i < N - 1 && u > U[i + 1]) i++; return [V.add(P[i], V.dir(A[i]), u - U[i]), i]; };
  const inner = ([u, w, c]) => { const [p, i] = spot(u); if (c > 0 && c < N) return V.add(P[c], inn[c][0], w * inn[c][1]); return V.add(p, V.dir(A[i] + side), w); };
  /* cuts the ribbon where the width falls below 0: every piece is one outline with straight edges */
  const pieces = (L, head) => { const R = []; let c = null; const start = u => { c = { o: [spot(u)[0]], n: [] }; }, end = u => { if (c) { c.o.push(spot(u)[0]); R.push(c); } c = null; };
    for (let i = 0; i < L.length; i++) { const q = L[i], p = L[i - 1];
      if (q[1] > .35) { if (!c) { if (p) start(p[1] <= 0 ? mix(p[0], q[0], ramp(p[1], q[1], 0)) : p[0]); else start(q[0]); } c.o.push(q[2] > 0 ? P[q[2]] : spot(q[0])[0]); c.n.push(inner(q)); if (head === q[2]) { /* the front: it has arrived at a corner and already leans into the next stretch */ c.n[c.n.length - 1] = inner(q); c.o.push(V.add(P[head], V.dir(A[Math.min(N - 1, head)]), q[1] * .95)); R.push(c); c = null; return R; } }
      else if (c) end(mix(p[0], q[0], ramp(p[1], q[1], 0))); }
    if (c) end(L[L.length - 1][0]); return R; };
  /* how far the front is in drawing d */
  const headAt = d => { let h = 0; for (let i = 1; i <= N; i++) if (born(i) <= d) h = i; return h; };
  const outline = c => { const Q = [...c.o, ...c.n.slice().reverse()]; return Q.length > 2 ? boxed(poly(Q), Q) : null; };
  const body = (d, back = 0) => { const h = headAt(d); if (!h) { if (d < S.born[0]) return []; /* the seed: a pointed piece of the first stretch */ const l = U[1] * .5, w = W[1] * .55, e = V.add(P[0], V.dir(A[0]), l), Q = [P[0], e, V.add(V.add(P[0], V.dir(A[0]), l * 1.12), V.dir(A[0] + side), w)]; return [boxed(poly(Q), Q)]; }
    let L = nodes(d - back); if (h < N) L = L.filter(q => q[0] <= U[h] + .01); return pieces(L, h < N ? h : -9).map(outline).filter(Boolean); };
  /* the light on each face. It lies along the outer edge, steps at the folds, is torn at its back end and draws back to the front corner */
  const lit = S.segs.map((_, i) => ({ k: S.light[i] ?? g(.35, .8), tear: [g(14, 34), g(-6, 10), g(8, 24), g(-12, 2)], last: g(.5, .8) }));
  const light = d => { const h = headAt(d), out = []; if (!h) return S.born[0] <= d ? body(d) : out;
    for (let i = 0; i < h; i++) { const q = lit[i], age = (d - born(i + 1)) / S.slow, l = U[i + 1] - U[i], a = age < .5 ? 0 : age < 1.5 ? .12 : mix(.3, q.last, ramp(1.5, 4, age)), w = c => c === 0 || c === N ? 0 : Math.max(0, W[c] * left((d - born(c)) / S.slow - keep[c] * .8)), wa = w(i), wb = w(i + 1), k = q.k * mix(1, .7, ramp(1, 4, age)), wm = mix(wa, wb, a) + (i === 0 || i === N - 1 ? 3 : 0);
      const E = V.dir(A[i]), n = V.dir(A[i] + side), at = (u, v) => V.add(V.add(P[i], E, u * l), n, v), T = q.tear.map(v => v * Math.min(1, l / 110) / l), Q = [];
      if (a === 0 && i > 0) Q.push(V.add(P[i], inn[i][0], wa * inn[i][1] * k), P[i]); else Q.push(at(a + T[2], wm * k), at(a + T[3], wm * k * .72), at(a + T[0], wm * k * .5), at(a + T[1], wm * k * .3), at(a - T[2] * 1.6, 0));
      if (i + 1 === h && h < N) Q.push(P[h], V.add(P[h], V.dir(A[h]), wb * .95 * Math.min(1, k * 1.15))); else Q.push(P[i + 1]); if (i + 1 < N) Q.push(V.add(P[i + 1], inn[i + 1][0], wb * inn[i + 1][1] * k)); out.push(boxed(poly(Q), Q)); }
    return out; };
  /* chips out of the outer edge, long and shallow, open one drawing after the front has passed */
  const chip = Array.from({ length: S.chips }, (_, j) => { const i = 1 + (j * 2 + Math.floor(g(0, 2))) % Math.max(1, N - 1), t = g(.12, .85); return { i, t, l: g(12, 30) * (j ? .7 : 1), v: W[i] * g(.14, .3) }; });
  const chips = d => chip.filter(c => d >= mix(born(c.i), born(c.i + 1), c.t) + .4).map(c => { const [p] = spot(mix(U[c.i], U[c.i + 1], c.t)), E = V.dir(A[c.i]), n = V.dir(A[c.i] + side), Q = [V.add(V.add(p, E, -c.l * .3), n, -4), V.add(V.add(p, E, c.l), n, c.v), V.add(V.add(p, E, c.l * .45), n, -4)]; return boxed(poly(Q), Q); });
  /* flakes: left in the strip the inner edge has gone through. One or two big, some medium, the rest small */
  const F = []; for (let i = 0; i < N; i++) { const n = Math.round(S.flakes * (U[i + 1] - U[i]) / 100); for (let j = 0; j < n; j++) { const l = j === 0 && i % 2 ? g(18, 26) : j === 1 || j === 0 ? g(8, 13) : g(3.2, 6), t = (((j * 2 + 1) % (n | 1)) + g(.1, .9)) / (n | 1); F.push({ i, u: mix(U[i], U[i + 1], t), t, k: g(.3, .95), l, a: g(-.22, .22), fat: g(.13, .2), more: g(0, 3) }); } }
  const flakes = d => F.map(f => { const w = mix(W[f.i], W[f.i + 1], f.t), age = (d - mix(born(f.i), born(f.i + 1), f.t)) / S.slow, out = [0, 1, 2, 3, 4, 5, 6].find(k => left(k) < f.k) ?? 6; const m = Math.floor((age - out) / 2 + .01); if (age < out || w < 4) return null; const k = 1 - m * .3 - Math.max(0, m - 1) * .1 - (f.l < 8 ? 0 : 0); const l = f.l * (k + (f.l > 15 ? .1 : 0)), life = 4 + f.more + (f.l > 8 ? 1.5 : 0); if (k <= 0 || age - out > life || l < 1.6) return null; const [p] = spot(f.u), c = V.add(p, V.dir(A[f.i] + side), w * f.k), e = V.dir(A[f.i] + f.a), n = V.dir(A[f.i] + f.a + side), r = l * f.fat;
    return [V.add(c, e, -l * .5), V.add(V.add(c, e, -l * .1), n, -r * .7), V.add(V.add(c, e, l * .18), n, -r * .8), V.add(c, e, l * .5), V.add(V.add(c, e, l * .1), n, r * .3), V.add(V.add(c, e, -l * .2), n, r * .4)]; }).filter(Boolean).map(Q => boxed(poly(Q), Q));
  return { body, light, chips, flakes, P, U, W, A, N, nodes, spot, inner, headAt, inn, side };
}
const SPEC = {
  small: { n: 10, cuts: [{ at: [-84, 52], segs: [[62, 0, 24], [78, 34, 46], [112, 70, 27], [84, 116, 0]], start: .56, way: -1, born: [0, 1, 1, 2, 3], slow: .85, brittle: 1.1, flakes: 6, chips: 1, light: [.8, .5, .85, .6] }] },
  big: { n: 14, cuts: [{ at: [-128, 122], segs: [[92, 0, 26], [92, 30, 62], [146, 50, 66], [226, 84, 40], [158, 124, 0]], start: .62, way: -1, born: [0, 1, 1, 2, 3, 4], slow: 1, brittle: 1, flakes: 7, chips: 3, light: [.9, .72, .45, .82, .5, .8] },
    { at: [-92, 34], segs: [[84, 0, 34], [104, 30, 27], [128, 17, 0]], start: .34, way: -1, born: [6, 7, 8, 8], slow: .7, brittle: 1.2, flakes: 4, chips: 0, light: [.85, .5, .85] }] }
};
const COL = { dark: '#8f1f45', mid: '#ff4a68', light: '#ffd9e0', glow: '#ff1f4f' };
/* o: { f: the way of the push on the screen, big, seed, flat: one color } */
globalThis.angle = (d, o = {}) => { const S = o.big ? SPEC.big : SPEC.small, seed = o.seed || 3, C = (angle.made ||= {}), R = C[(o.big ? 'b' : 's') + seed] ||= (() => { const g = dice(seed); return S.cuts.map(c => ({ c, r: ribbon(c, g) })); })();
  const L = []; for (const { c, r } of R) { const b = r.body(d), k = r.flakes(d); if (!b.length && !k.length) continue; const ch = r.chips(d), no = f => ch.length ? cut(f, any(ch)) : f, put = (col, f, glow) => L.push({ col, f: turn(shift(f, ...c.at), o.f || 0), glow });
    const now = b.length ? no(any(b)) : null; if (o.flat) { put('#f4f4f4', any([...(now ? [now] : []), ...k])); continue; }
    const was = r.body(d, .95 * c.slow), lit = r.light(d); if (was.length && now) put(COL.dark, no(any(was)));
    put(COL.mid, any([...(now ? [now] : []), ...k]), COL.glow); if (now && lit.length) { const f = any(lit); put(COL.light, (x, y) => Math.max(f(x, y), now(x, y) + 1.3), COL.glow); } }
  return L; };
angle.SPEC = SPEC; angle.ribbon = ribbon; // ike.js cuts with the same rule
}
