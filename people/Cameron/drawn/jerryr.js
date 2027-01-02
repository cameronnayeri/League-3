'use strict';
/* Jerry's R in his second kit, the twister. Needs kit.js and smokey.js (its colors and flames) before it. bake.js puts it on sheets, public/fx/jerry-r.js plays them.
     jroil    the oil twister: a puddle is pulled up into a column, goes round, and falls apart when it never caught fire
     jrfire   it catches low and the fire climbs the oil, goes round, and at the end the spiral breaks into loose arcs
     jrfoot, jrburn   what goes round on the street at its foot, seen from above: oil, and fire
   Of the first two, big is the far half with the column and small the near half, so people stand between them. The clips Cameron picked on 2027-01-02: R1 the start, R2 the column, R3 the foot, R5 how it catches, R6 and R7 the fire, R8 the few hard ribbons, R10 the end.
   It is worked out as a real thing in space, x right, y away from us, z up, and then looked at from the camera of the game. Its foot reaches 170 on the street, which is who it touches */
const JR = { birth: 8, round: 16, last: 9, high: 430, half: 90 };
const JRC = { deep: '#10162b', dark: '#18213c', mid: '#2f4270', lit: '#4c669b', light: '#7f9dcc', core: '#dbe8fa' };
/* how wide it is at k of its height: a narrow foot, a belly low down, a wide mouth */
const jrWide = k => 62 + 24 * Math.sin(Math.min(1, k * 2.4) * Math.PI) * (k < .42 ? 1 : 0) + 112 * k ** 1.9;
const jrSway = (k, t) => 13 * k * Math.sin(t * TAU - k * 3.4);
/* a spot of it on the screen. Higher up we look less far into it than we really would, or the mouth hides the rest */
const jrSee = (a, r, k, t) => [Math.cos(a) * r + jrSway(k, t), Math.sin(a) * r * mix(.8, .4, k ** .7) + JR.high * .62 * k];
/* one ribbon: from angle a back over len, k0 to k1 up, m times as wide as the column there. near: only its near half, or only its far half */
const jrBand = (B, t, near, { fat = 1, from = 0, grow = 1, top = 1 } = {}) => { const out = [], n = 30; for (let i = 0; i <= n; i++) { const u = i / n, a = B.a - B.len * (1 - u), k = mix(B.k0, B.k1, u) + B.wave * Math.sin(u * 5 + B.a0), r = jrWide(k) * mix(B.m * B.out, B.m, u ** .8) * grow, s = Math.sin(a), here = near ? s < .08 : s > -.08, [x, y] = jrSee(a, r, k, t), w = B.w * fat * (.5 + .5 * Math.abs(s)) * (u < .78 ? Math.max(.02, u / .78) ** .8 : ((1 - u) / .22) ** .6) * (.82 + .24 * Math.sin(u * 9 + B.a0)); out.push([x, y, here && u >= from && k <= top && k >= 0 ? w : -1]); } return out.some(p => p[2] > .7) ? out : null; };
/* the ribbons. Each lives one round: it shoots out, goes round, gets thin from behind. Few and hard, one big, some medium, some small */
const jrBands = (key, L) => keep('jr' + key, () => { const g = dice(key === 'oil' ? 17 : 29); return L.map(([k, m, len, w, at, turns, rise]) => ({ k, m, len0: len, w, at, turns, rise, a0: g(0, TAU) })); });
const JROIL = [[.86, 1.12, 4.3, 30, 0, 1.15, .1], [.56, 1.22, 3.5, 23, 5, 1.2, .1], [.3, 1.36, 3.5, 17, 10, 1.3, .12], [.96, 1.2, 2.2, 10, 7, 1.3, .03], [.1, 1.55, 3, 12, 2, 1.4, .08], [.72, 1.34, 1.6, 8, 12, 1.35, .08]];
const JRFIRE = [[.84, 1.1, 4.4, 34, 0, 1.3, .1], [.55, 1.18, 3.6, 28, 5, 1.35, .12], [.29, 1.34, 3.6, 21, 10, 1.45, .14], [.97, 1.18, 2.6, 13, 8, 1.5, .02], [.09, 1.55, 3.2, 15, 3, 1.5, .08], [.7, 1.32, 2, 10, 12, 1.5, .1], [.43, 1.14, 2.4, 12, 13, 1.4, .12]];
const jrNow = (L, t) => L.map(B => { const v = ((t - B.at / 16) % 1 + 1) % 1, open = Math.min(1, .25 + v * 3.2); return { ...B, a: B.a0 + B.turns * TAU * v, len: B.len0 * open, k0: clamp(B.k - B.rise * 1.1 + B.rise * v, 0, 1), k1: clamp(B.k + B.rise * v, 0, 1), wave: .012, out: 1.14, fat: Math.min(1, .55 + v * 2.4) * (v > .72 ? ((1 - v) / .28) ** .8 : 1), from: clamp((v - .45) / .55) ** 1.5 * .9 }; });
/* the column itself. Its outline is a few fat waves that climb, the left ones halfway between the right ones, each with a soft back and a sharp underside. top: how far up it is there */
const jrWave = p => { const v = p - Math.floor(p); return v < .68 ? Math.sin(v / .68 * Math.PI / 2) ** 1.3 * 2 - 1 : Math.cos((v - .68) / .32 * Math.PI) ; };
const jrEdge = (k, s, t, m = 1) => jrWide(k) * m * (1 + (.13 + .05 * Math.sin(k * 9 + s)) * jrWave(k * 2.7 - t * 2 + (s > 0 ? .5 : 0)));
const jrRim = (a, t) => 1 + .05 * Math.sin(3 * a - t * TAU * 3 + 1) + .035 * Math.sin(5 * a - t * TAU * 5) + .03 * Math.sin(2 * a - t * TAU * 2 + 2);
const jrBody = (t, { top = 1, m = 1 } = {}) => { const R = [], N = 26, w = k => top < 1 ? Math.min(1, (top - k) / top * 1.5) ** .8 : 1, P = []; for (let i = 0; i <= N; i++) { const k = i / N * top, c = jrSway(k, t), y = JR.high * .62 * k; P.push([c + jrEdge(k, 1, t, m) * w(k), y]); R.unshift([c - jrEdge(k, -1, t, m) * w(k), y]); }
  /* over the back of the mouth, down the other side, and round the foot */
  if (top >= 1) for (let i = 1; i < 16; i++) { const a = Math.PI * i / 16; P.push(jrSee(a, jrWide(1) * m * jrRim(a, t), 1, t)); } P.push(...R); for (let i = 1; i < 10; i++) { const a = Math.PI + Math.PI * i / 10; P.push([Math.cos(a) * jrEdge(0, a < 4.7 ? -1 : 1, t, m), Math.sin(a) * jrWide(0) * .62]); } return boxed(poly(P), P); };
/* where on the column a spot of the picture is: k up, q from -1 at the left to 1 at the right, r how wide it is there */
const jrAt = (x, y, t) => { const k = clamp(y / (JR.high * .62)), r = jrWide(k); return [k, (x - jrSway(k, t)) / r, r]; };
/* the mouth: we look down into it */
const jrMouth = (t, m = 1, dy = 0) => along(40, u => { const a = u * TAU, [x, y] = jrSee(a, jrWide(1) * m * jrRim(a, t), 1, t); return [x, y + dy]; });
const jrInside = (t, W) => [[0, .84, 4.1, 17], [2.6, .58, 3.4, 13], [4.4, .33, 2.9, 10], [3.6, .93, 1.3, 7]].map(([a0, m, len, w]) => along(24, u => { const a = a0 + t * TAU + len * u, r = jrWide(1) * m * (1 - .32 * (1 - u) ** 1.4); return [...jrSee(a, r, 1, t), W * w * (.55 + .45 * Math.abs(Math.sin(a))) * (u < .75 ? (u / .75) ** .8 : ((1 - u) / .25) ** .6)]; }));

/* drops and embers that are thrown out and go up with it: [angle, height, how far, size, when] */
const jrBits = (key, n) => keep('bits' + key, () => { const g = dice(key.length * 7 + 5); return Array.from({ length: n }, (_, i) => ({ a: g(0, TAU), k: g(.02, .95), m: g(1.15, 1.6), w: [7, 3.4, 5, 2.6, 4][i % 5] * g(.85, 1.15), at: i / n, l: g(.14, .34) })); });
const jrThrown = (key, n, t, near, grow = 1) => { const L = []; for (const b of jrBits(key, n)) { const v = ((t - b.at) % 1 + 1) % 1, a = b.a + v * 3.4, k = b.k + v * .12; if ((Math.sin(a) < 0) !== near || k > 1.05) continue; const r = Math.min(232, jrWide(clamp(k)) * b.m * (.9 + .28 * v)) * Math.min(grow, 1.15), [x, y] = jrSee(a, r, k, t), [X, Y] = jrSee(a - b.l * (1 - v * .5), r * .97, k - .01, t); L.push(line(leaf(X, Y, x, y, b.w * Math.sin(Math.PI * clamp(v * .9 + .08)) ** .6, { at: .75, foot: .1 }))); } return L.length ? any(L) : null; };

/* bites that eat it at the end: [x, y, size, when] */
const jrAir = d => d < 1 ? null : airAt([[10, 60, 66, 0, 0, 5], [-34, 150, 60, 1, 0, 5], [52, 190, 74, 1, 2, 4], [-70, 235, 70, 2, -2, 3], [0, 20, 62, 1, 0, 3], [20, 250, 84, 3, 0, 3], [-96, 290, 60, 4], [104, 270, 66, 4], [0, 130, 60, 4]], d);
const jrCut = (f, by, over = 0) => f && by ? without(f, by, over) : f;

/* ---------- oil ---------- */
/* lit from the left: a torn light side, a calm middle, a dark side, and short glints that climb */
function jrOilBody(put, t, eat, { top = 1, m = 1 } = {}) {
  const B = jrBody(t, { top, m }), side = (at, wave, n, off, sign) => (x, y) => { const [k, q, r] = jrAt(x, y, t); return sign * (at + wave * jrWave(k * n - t * 2 + off + q * .35) - q) * r; };
  put(JRC.mid, eat(B)); put(JRC.dark, eat(both((x, y) => B(x, y) + 1, side(.02, .26, 2.7, .3, 1)))); put(JRC.deep, eat(both((x, y) => B(x, y) + 1, side(.5, .24, 2.7, .55, 1))));
  put(JRC.lit, eat(both((x, y) => B(x, y) + 1, side(-.6, .24, 2.7, .1, -1))));
  const G = [[-.72, .12, 15, 0], [-.38, .22, 10, 5], [-.62, .45, 17, 9], [-.2, .62, 11, 3], [-.66, .75, 15, 12], [.24, .4, 8, 7], [.1, .05, 9, 12]].map(([q, k0, w, at]) => { const v = (t + at / 16) % 1, k = k0 + v * .2, o = Math.sin(Math.PI * v) ** .7; if (k > top) return null; return line(along(9, u => { const p = q + .34 * (u - .5), kk = k + .07 * u, r = jrWide(kk); return [p * r + jrSway(kk, t), JR.high * .62 * kk, w * .5 * o * Math.sin(Math.PI * clamp(.06 + u * .88)) ** .8]; })); }).filter(Boolean);
  if (G.length) put(JRC.core, eat(both(any(G), (x, y) => B(x, y) + 6)));
  if (top < 1) return;
  const M0 = poly(jrMouth(t, .9, -4)), lip = poly(jrMouth(t, 1)); put(JRC.lit, eat((x, y) => Math.max(lip(x, y), -poly0(x, y)))); function poly0(x, y) { return M0(x, y); }
  put(JRC.deep, eat(M0)); const S = jrInside(t, 1).map(line), I = melt(S, 4); put(JRC.mid, eat(both(I, M0))); put(JRC.light, eat(both((x, y) => Math.max(I(x, y) + 2, -(I(x + 1, y - 6) + 1.5)), M0)));
}
function jrOilLayers(put, t, near, { top = 1, end = -1, over } = {}) {
  const worn = clamp(end / JR.last), grow = end < 0 ? 1 : 1 + .3 * worn ** .8, air = end < 0 ? null : jrAir(end), eat = f => jrCut(jrCut(f, air), over), L = jrNow(jrBands('oil', JROIL), t);
  const bands = half => L.map(B => jrBand(B, t, half, { fat: B.fat * (1 - worn * .75), from: Math.max(B.from, worn * .7), grow, top })).filter(Boolean);
  if (!near) {
    const far = bands(false); if (far.length) { const F = melt(far.map(line), 5); put(JRC.dark, eat(F)); put(JRC.lit, eat((x, y) => Math.max(F(x, y) + 2.5, -(F(x + 1, y - 5) + 1.5)))); }
    if (end < 6) jrOilBody(put, t, eat, { top, m: end < 0 ? 1 : 1 - worn * .2 });
  } else { const N = bands(true); if (N.length) { const F = melt(N.map(line), 5); put(JRC.mid, eat(F)); put(JRC.dark, eat((x, y) => Math.max(F(x, y) + 1.5, -(F(x - 2, y + 8) + 3)))); put(JRC.light, eat((x, y) => Math.max(F(x, y) + 1.5, -(F(x + 1, y - 6) + 1.5)))); put(JRC.core, eat((x, y) => Math.max(F(x, y) + 3, -(F(x + 1, y - 5) + 4)))); } }
  if (top >= 1) { const D = jrThrown('oil', 20, t, near, grow); if (D && worn < .8) { put(JRC.mid, D); put(JRC.light, (x, y) => D(x + 1, y - 1.4) + 1.6); } }
}
const jrMove = (L, near) => { const Y = (near ? 1 : -1) * JR.half * FLATLY; return L.map(l => ({ ...l, f: (x, y) => l.f(x, y - Y) })); };
function jroil(d, { big }) { const [L, put] = board(), near = !big, e = d - JR.birth - JR.round, t = ((d - JR.birth) % JR.round + JR.round) % JR.round / JR.round;
  if (d < JR.birth) { /* the puddle dents, is pulled up to a point, and the point opens */
    const top = [.04, .2, .44, .7, .9, 1, 1, 1][d];
    if (d < 5) { if (!near) { const h = JR.high * .62 * (top + .06), foot = [128, 138, 132, 112, 88][d], W = k => foot * (1 - k) ** [6, 4.2, 3.2, 2.3, 1.5][d] + [0, 7, 15, 30, 62][d] * (1 - k) ** .6 * (1 + .3 * jrWave(k * 2.4 - d * .35)), P = []; for (let i = 0; i <= 22; i++) P.push([jrSway(top * i / 22, t) + W(i / 22), h * i / 22]); for (let i = 22; i >= 0; i--) P.push([jrSway(top * i / 22, t) - W(i / 22) * (1 - .12 * jrWave(i / 9 - d * .35)), h * i / 22]); for (let i = 1; i < 12; i++) { const a = Math.PI * (1 + i / 12); P.push([Math.cos(a) * W(0), Math.sin(a) * W(0) * .76]); }
        const B0 = boxed(poly(P), P), w0 = W(0), wide = y => Math.max(W(clamp(y / h)), w0 * Math.sqrt(Math.max(0, 1 - (y / (w0 * .62)) ** 2))), B = (x, y) => smin(B0(x, y), (Math.hypot(x / w0, y / (w0 * .62)) - 1) * w0 * .62, 14), C = jrWave, half = (x, y) => x - jrSway(y / h * top, t); put(JRC.mid, B); put(JRC.dark, (x, y) => Math.max(B(x, y) + 1, -half(x, y) + 6 * C(y / 60 - d * .3))); put(JRC.deep, (x, y) => Math.max(B(x, y) + 1, -half(x, y) + Math.max(5, wide(y) * .5) + 5 * C(y / 40))); put(JRC.light, (x, y) => Math.max(B(x, y) + 2, half(x, y) + Math.max(3, wide(y) * .62) + 5 * C(y / 50 - d * .3), (-y - Math.abs(x) * .25 + 6 * C(x / 50)) * .7)); put(JRC.core, (x, y) => Math.max(B(x, y) + 4, half(x, y) + Math.max(3, wide(y) * .74) + 4 * C(y / 32), (10 - y - Math.abs(x) * .2 + 6 * C(x / 40)) * .7)); }
      const R = jrNow(jrBands('oil', JROIL), t).filter(B => B.k < top + .05).map(B => jrBand(B, t, near, { fat: 1, top: top })).filter(Boolean); if (R.length) { const F = melt(R.map(line), 5); put(JRC.mid, F); put(JRC.light, (x, y) => Math.max(F(x, y) + 1.5, -(F(x + 1, y - 6) + 1.5))); } }
    else jrOilLayers(put, t, near, { top: 1 });
  } else jrOilLayers(put, t, near, { end: e });
  return jrMove(L, near); }

/* ---------- fire ---------- */
/* rags of fire off both sides, short and wide at the root, and one row of flames that stands on the far lip of the mouth. They let go one after another: [height, side, tall, half as wide, when] */
const JRTONGUES = [[.03, -1, 58, 17, 0], [.07, 1, 74, 20, 6], [.2, -1, 84, 22, 10], [.24, 1, 52, 15, 2], [.36, -1, 60, 16, 5], [.42, 1, 92, 24, 12], [.53, -1, 98, 25, 1], [.6, 1, 66, 18, 8], [.72, -1, 70, 19, 12], [.78, 1, 104, 26, 4], [.9, -1, 92, 24, 7], [.95, 1, 74, 20, 14]];
const jrTongues = (t, top = 1, m = 1) => JRTONGUES.filter(([k]) => k <= top).map(([k, s, h, w, at]) => { const v = ((t - at / 16) % 1 + 1) % 1, r = jrWide(k) * (.78 + .22 * v), [x, y] = jrSee(s < 0 ? Math.PI : 0, r, k, t); return flameAt([x, y - 20, h * m, w * m, s < 0 ? -.55 : .55], v); });
const jrCrown = (t, top, m) => top < 1 ? [] : [[2.75, 70, 17, 3], [2.2, 104, 23, 11], [1.75, 62, 15, 7], [1.2, 120, 25, 0], [.7, 76, 18, 9], [.3, 60, 15, 14]].map(([a, h, w, at], i) => { const v = ((t - at / 16) % 1 + 1) % 1, [x, y] = jrSee(a, jrWide(1) * .96, 1, t); return flameAt([x, y - 8, h * m, w * m, i % 2 ? .3 : .16], v); });
function jrFireLayers(put, t, near, { top = 1, end = -1, over } = {}) {
  const worn = clamp(end / JR.last), grow = end < 0 ? 1 : 1 + .42 * worn ** .8, air = end < 0 ? null : jrAir(end), eat = f => jrCut(jrCut(f, air), over), L = jrNow(jrBands('fire', JRFIRE), t), ring = f => f && jrCut(f, over);
  const bands = (half, fat = 1, up = 0) => { const Q = L.map(B => jrBand(B, t, half, { fat: B.fat * fat * (1 - worn * .8), from: Math.max(B.from, worn * .72), grow, top })).filter(Boolean).map(P => P.map(([x, y, w]) => [x, y + up, w - (fat < 1 ? .8 : 0)])).filter(P => P.some(p => p[2] > .7)); return Q.length ? melt(Q.map(line), 4) : null; };
  const tongues = end < 3 && !near ? jrTongues(t, top, end < 0 ? 1 : 1 - worn) : [];
  if (!near) {
    put(HEAT.red, ring(bands(false)), BLAZE); put(HEAT.orange, ring(bands(false, .5, 2)), BLAZE);
    if (end < 6) { const B0 = jrBody(t, { top, m: end < 0 ? .97 : .97 - worn * .2 }), T = tongues.length ? any(tongues.map(line)) : null, B = T ? (x, y) => smin(B0(x, y), T(x, y), 12) : B0; put(HEAT.red, eat(B), BLAZE);
      /* dark gaps that climb between the bands, and the light in torn flat bands that wind up it */
      const climb = (w, off) => (x, y) => { const [k0, q0, r] = jrAt(x, y, t), k = y / (JR.high * .62) + (k0 ? 0 : .1 * (q0 * q0 - 1) * -1), q = clamp(q0, -1, 1), p = k * 4.2 - t * 2 - Math.asin(q) * .3 + off + .11 * Math.sin(k * 19 + q * 3) + .04 * Math.sin(x * .1 + k * 37), n = Math.round(p); return (Math.abs(p - n) * 62 - w * (.5 + .5 * Math.sin(q * 2.7 + off * 9 + n * 2.1))) * .8; };
      put(HEAT.deep, eat(both((x, y) => B0(x, y) + 8, climb(13, .5))), BLAZE); put(HEAT.orange, eat(both((x, y) => B(x, y) + 5, climb(27, .02))), BLAZE); put(HEAT.yellow, eat(both((x, y) => B(x, y) + 10, climb(16, .04))), BLAZE); put(HEAT.white, eat(both((x, y) => B(x, y) + 22, climb(7.5, .06))));
      const core = (m, up) => { const G = tongues.map(P => P.map(([x, y, r]) => [x, y - up, r * m - 1])).filter(P => P.some(p => p[2] > .8)); return G.length ? any(G.map(line)) : null; }; put(HEAT.orange, eat(core(.6, 5)), BLAZE); put(HEAT.yellow, eat(core(.28, 9)), BLAZE);
      if (top >= 1) { const M = poly(jrMouth(t, .9, -4)), I = jrInside(t, 1.25), lay = (m, l) => both(any(I.map(P => line(P.map(([x, y, w]) => [x, y, w * m - l])))), M); put(HEAT.deep, eat(M)); put(HEAT.red, eat(lay(1.25, 0)), BLAZE); put(HEAT.orange, eat(lay(.85, 0)), BLAZE); put(HEAT.yellow, eat(lay(.45, .6)), BLAZE); }
      const back = jrCrown(t, top, end < 0 ? 1 : 1 - worn); if (back.length) fire3((c, f, g) => put(c, eat(f), g), back, 9, { edge: HEAT.red, mid: HEAT.orange, hot: HEAT.yellow }); }
  } else { put(HEAT.red, ring(bands(true)), BLAZE); put(HEAT.orange, ring(bands(true, .78, 1.5)), BLAZE); put(HEAT.yellow, ring(bands(true, .5, 2.5)), BLAZE); put(HEAT.white, ring(bands(true, .24, 3)));
  }
  const D = jrThrown('fire!', 26, t, near, grow); if (D && top >= .5 && worn < .85) { put(HEAT.orange, D, BLAZE); put(HEAT.yellow, (x, y) => D(x, y) + 1.5); }
}
function jrfire(d, { big }) { const [L, put] = board(), near = !big, e = d - JR.birth - JR.round, t = ((d - JR.birth) % JR.round + JR.round) % JR.round / JR.round;
  if (d < JR.birth) { /* fire below a torn line that climbs, oil above it, bright where it eats in. Thin rings jump off it */
    const up = [.08, .24, .44, .66, .86, 1.06, 1.3, 1.6][d] * JR.high * .62, torn = (x, y) => y - up - 27 * Math.sin(x * .027 + d * 2.1) - 15 * Math.sin(x * .071 - d * 1.3) - 8 * Math.abs(Math.sin(x * .083 + d * 2)), above = (x, y) => -torn(x, y);
    if (d < 6) jrOilLayers(put, t, near, { top: 1, over: (x, y) => torn(x, y) });
    jrFireLayers(put, t, near, { top: 1, over: above });
    if (!near && d < 6) { const B = jrBody(t); for (const [c, w] of [[HEAT.yellow, 17], [HEAT.white, 9]]) put(c, both((x, y) => B(x, y) - 6, (x, y) => Math.abs(torn(x, y) + 4) - w * (.7 + .5 * Math.sin(x * .07 + d))), BLAZE); }
    for (const [k, at, m, w] of [[.06, 0, 1.6, 7], [.36, 2, 1.45, 5.5], [.72, 4, 1.15, 5]]) { const a = d - at; if (a < 0 || a > 4) continue; const r = jrWide(k) * m * [.75, 1, 1.15, 1.25, 1.32][a], P = along(40, u => { const b = (near ? Math.PI : 0) + Math.PI * u; return [...jrSee(b, r, k, t), w * [1.3, 1, .75, .5, .3][a] * (.55 + .6 * Math.sin(b * 2 + at))]; }); if (P.some(p => p[2] > .7)) { const F = line(P); put(HEAT.orange, F, BLAZE); put(HEAT.yellow, (x, y) => F(x, y) + 2, BLAZE); } }
  } else jrFireLayers(put, t, near, { end: e });
  return jrMove(L, near); }

/* ---------- on the street, from above: lines that race round the foot, and what they throw over the edge. 170 is the edge ---------- */
const JRARCS = [[.9, 3.1, 11, 0, .12], [.62, 3.7, 14, 1.9, .2], [.97, 1.5, 6, 3.6, .05], [.44, 2.9, 10, 4.1, .14], [.76, 1.9, 7, 5.2, .1], [.93, .9, 5, 2.4, .04]];
function jrWhirl(d, C, glow) { const [L, put] = board(), N = JR.round, e = d - 5 - N, t = ((d - 5) % N + N) % N / N, worn = clamp(e / 7), born = d < 5 ? [.4, .68, .86, .95, 1][d] : 1, P = [];
  JRARCS.forEach(([m, len, w, a0, inn], i) => { const turns = m > .8 ? 1 : 2, h = a0 + t * TAU * turns, n = worn * .85; P.push(along(26, u => { const a = h - len * (1 - u), r = 170 * m * born * (1 - inn * (1 - u)) + 3 * Math.sin(a * 5 + a0), z = w * (u < .8 ? (u / .8) ** .8 : ((1 - u) / .2) ** .6) * (.75 + .3 * Math.sin(u * 8 + i)) * (1 - worn * .6); return [Math.cos(a) * r, Math.sin(a) * r, u < n ? -1 : z]; })); });
  const g = keep('jrth', () => { const g = dice(3); return Array.from({ length: 13 }, (_, i) => [g(0, TAU), i / 13, g(.8, 1.3), [8, 4, 6, 3][i % 4]]); });
  for (const [a0, at, m, w] of g) { const v = ((t - at) % 1 + 1) % 1, a = a0 + v * 1.5, r = 170 * (.72 + .26 * v) * born, l = 34 * m; P.push(leaf(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + .1) * (r + l * .25) - Math.sin(a) * l, Math.sin(a + .1) * (r + l * .25) + Math.cos(a) * l, w * Math.sin(Math.PI * clamp(v + .05)) * (1 - worn), { at: .7, foot: .1 })); }
  const Q = P.filter(p => p.some(c => c[2] > .7)); if (!Q.length) return L; const F = melt(Q.map(line), 6); C.forEach(([c, m], i) => put(c, i ? (x, y) => F(x, y) + m : F, glow)); return L; }
const jrfoot = d => jrWhirl(d, [[JRC.lit, 0], [JRC.light, 3], [JRC.core, 6.5]]);
const jrburn = d => jrWhirl(d, [[HEAT.orange, 0], [HEAT.yellow, 3], [HEAT.white, 6.5]], BLAZE);
