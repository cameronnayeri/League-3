'use strict';
/* Ike's own drawings for style 2, by the same rules as angle.js (hard cornered cuts) and dust.js (lumps that are bitten away). See public/fx/ike-cel.js for when they play.
   Every cut is one family: a thin crimson edge all the way round, a steel face, white where the light lies. The edge is made by taking the steel in, so its corners stay sharp */
{
const RED = '#a8163a', STEEL = '#a3afcf', WHITE = '#f6f8ff', any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; }, cut = (f, b) => (x, y) => Math.max(f(x, y), -b(x, y));
/* C: like the cuts in angle.js. at: where it starts, a: how the whole is turned, from: the drawing it begins in, squash: how much shorter it is along its way */
const made = new Map(), blades = (key, d, seed, CUTS, { a = 0, edge = 3 } = {}) => {
  if (!made.has(key)) { const g = dice(seed); made.set(key, CUTS.map(c => ({ c, r: angle.ribbon(c, g) }))); }
  const L = [], c = Math.cos(a), q = Math.sin(a); for (const { c: S, r } of made.get(key)) { const b = r.body(d), k = r.flakes(d); if (!b.length && !k.length) continue; const ch = r.chips(d), no = f => ch.length ? cut(f, any(ch)) : f, put = (col, f) => L.push({ col, f: (x, y) => { const X = x * c + y * q, Y = y * c - x * q; return f(X - S.at[0], Y - S.at[1]); } });
    const now = b.length ? no(any(b)) : null, was = r.body(d, .95 * S.slow), lit = r.light(d); put(RED, any([...(now ? [now] : []), ...(was.length && now ? [no(any(was))] : []), ...k])); if (!now) continue;
    put(STEEL, (x, y) => now(x, y) + edge); if (lit.length) { const f = any(lit); put(WHITE, (x, y) => Math.max(f(x, y), now(x, y) + edge + .6)); } }
  return L; };

/* E: the draw and the dash are one cut. It comes up out of the sheath at his hip, turns a hard corner and runs along his lane as fast as he goes (5 drawings). Then a thin one under it. far: how long the way is on the screen
   small: the cut through somebody he passes, two corners */
globalThis.ikecut = (d, { f = 0, big, far = 300 } = {}) => { const m = far / 300;
  if (big) return blades('dash' + far, d, 5, [
    { at: [-40 * m, -46], segs: [[74, 0, 30], [104 * m, 46, 68], [118 * m, 12, 58], [122 * m, 14, 0]], start: 1.2, way: -1, born: [0, 1, 2, 3, 5], slow: 1.5, brittle: 1, flakes: 5, chips: 2, light: [.8, .55, .85, .7] },
    { at: [92 * m, -40], segs: [[70 * m, 0, 13], [84 * m, 12, 17], [58 * m, 16, 0]], start: -.1, way: 1, born: [4, 5, 6, 7], slow: 1, brittle: 1.2, flakes: 3, chips: 0, light: [.6, .9, .5] }], { a: f });
  return blades('hit', d, 9, [{ at: [-112, -42], segs: [[76, 0, 34], [92, 28, 50], [96, 36, 0]], start: .78, way: -1, born: [0, 1, 1, 2], slow: 1, brittle: 1.1, flakes: 6, chips: 1, light: [.85, .5, .8] }], { a: f }); };
/* Q, he turns invisible: three bursts out of the same spot, one after another: the biggest leans to one side, a middle one closes over him, a small one runs off low to the other. Never two alike. They hang low and are bitten from below. y = 0 is the street */
const TONES = { a: ['#6b5f86', '#443a56'], b: ['#544a6b', '#342c44'], c: ['#8478a3', '#544a6b'] };
globalThis.ikesmoke = d => { const L = []; for (const [from, f, k, x, seed, t] of [[2, [-1, .5], .4, -10, 12, 'b'], [0, [.5, .86], .62, -34, 3, 'a'], [1, [-.42, 1], .5, 22, 21, 'c']]) { const e = d - from; if (e < 0) continue; const i = e < 4 ? e : 4 + (e - 4) * .68; if (i >= 12) continue; for (const [n, l] of burst(i, { f, seed }).entries()) L.push({ col: TONES[t][n ? 0 : 1], f: (X, Y) => l.f((X - x) / k, Y / k) * k }); } return L; };
}
