'use strict';
/* Jerry's new Q, the slow burner. It needs smokey.js before it: same oil, same fire. Everything lies along x, the way it flies, and the game turns it.
   After Cameron's picks on 2027-01-02 (Sakugabooru ids):
     jqoil    the oil in flight: one thick rope, fat and thin in turns, lobes curl off it (163919, One Piece "We Are One"). Its head is a dark ball with one hard highlight (204501, One Piece 1033)
     jqrest   the same ball waiting for the second press, its lobes go round it, a thread hangs to the street (204501)
     jqhit    it hits somebody: long flat drops that all fly the same way (240079, Jujutsu Kaisen season 2, episode 3)
     jqlit    it lights: a white drawing with torn rays, fire curls round where the ball was (204501), loose fire is pulled after it (190463, The Devil Is a Part-Timer 1), a few long sparks (235353, Fire Force 1)
     jqfire   the fire in flight: loose fire wound into one tight ball (190463), lumps and sparks stay behind (235353)
     jqboom   the end: uneven lumps burst out, each eaten from the middle, with one sheaf of long sparks the way it flew (235353). 160 to its edge
   Not used, because Cameron said no: swept back tongues on a dark core, smoke that keeps a bend, both explosion clips */
const swell = (x, y, r, L) => (X, Y) => { const dx = X - x, dy = Y - y, l = Math.hypot(dx, dy); if (l > r * 1.6) return l - r * 1.1; const a = Math.atan2(dy, dx); return l - r * L.reduce((m, [n, k, p]) => m + k * Math.sin(n * a + p), 1); };
/* near black, its upper side a little lit, a thin light rim under it, one hard highlight */
const oily = (put, F, x, y, r, a = .7) => { put(OILS.light, F); put('#0f1526', (X, Y) => Math.max(F(X, Y) + .4, F(X + .8, Y - 3.2) + .4)); put(OILS.mid, (X, Y) => Math.max(F(X, Y) + 3.6, F(X - 2, Y + 9) + 3.6, -F(X + 3, Y - 7) - 11));
  if (r) { const c = Math.cos(a), s = Math.sin(a); put(OILS.core, (X, Y) => { const dx = X - x + r * .3, dy = Y - y - r * .42, u = dx * c + dy * s, v = -dx * s + dy * c + u * u * .016; return Math.hypot(u / 2.1, v) * 1.3 - r * .14; }); } };
/* an arm of oil that curls: from x, y along angle a, rolling to one side and tighter and tighter, fat in the middle of its way and at its end */
const arm = (x, y, a, len, w, roll, bulb = .5) => { const N = 16, P = []; let h = a; for (let i = 0; i <= N; i++) { const u = i / N; P.push([x, y, w * ((1 - u) ** .6 * .9 + .1) * (1 - .25 * Math.sin(u * 5)) + w * bulb * Math.exp(-(((u - .93) / .1) ** 2))]); h += roll * (.35 + 1.5 * u) / N; x += Math.cos(h) * len / N; y += Math.sin(h) * len / N; } return P; };

const FLOW = 12;
function jqoil(d) { const [L, put] = board(), k = d / FLOW, p = k * TAU;
  /* the rope: three fat places travel back along it, and it is thin between them */
  const mid = u => 19 * Math.min(1, u * 2.4) * Math.sin(u * 7.2 - p), fat = u => { const q = Math.cos(u * 14.5 - p); return (1 - u * .6) * (13.5 + (q > 0 ? 11 : 5.5) * q) * Math.min(1, .72 + u * 2) - Math.max(0, u - .84) * 50; };
  const P = [along(34, u => [14 - 214 * u, mid(u), fat(u)])];
  /* lobes off its edge, a big one, a middle one and a small one. They rise, roll over and sink back in */
  for (const [o, len, w, side] of [[0, 62, 11, 1], [.36, 46, 8, -1], [.68, 30, 6, 1], [.84, 22, 4.5, -1]]) { const q = (k + o) % 1, g = Math.sin(Math.PI * q) ** .7, u = .06 + .62 * q; if (g > .2) P.push(arm(14 - 214 * u, mid(u) + side * fat(u) * .35, side * 1.25, len * g, w * (.4 + .6 * g), side * 3.9)); }
  /* its front is a crest that rolls forward, not a ball */
  P.push(arm(-8, 10 + 2 * Math.sin(p), .8, 78 + 5 * Math.sin(p), 17, -3.7, .35), arm(0, -12, -.25, 34 + 6 * Math.sin(p + 1), 11, 1.5, .1));
  const B = [.1, .6].map((o, i) => { const q = (k + o) % 1, x = -182 - 62 * q, y = (i ? 1 : -1) * (8 + 20 * q); return line(leaf(x - 24 * (1 - q), y, x, y, (i ? 5 : 7) * (1 - q), { at: .7, foot: .2 })); });
  oily(put, any([melt(P.map(line), 7), ...B]), 10, 2, 27); return L; }

const REST = 20;
function jqrest(d) { const [L, put] = board(), k = d / REST, p = k * TAU, R = 33, P = [];
  /* lobes crawl round it, each rolls over and sinks back in */
  for (const [o, a0, len, w, roll] of [[0, 2.2, 74, 12.5, -3.6], [.34, 4.4, 56, 9.5, -3.9], [.6, .3, 64, 10.5, -3.7], [.82, 1.2, 36, 7, -4.2]]) { const q = (k + o) % 1, g = Math.sin(Math.PI * q) ** .75, a = a0 - q * 1.5; if (g > .15) P.push(line(arm(Math.cos(a) * R * .7, Math.sin(a) * R * .7, a + .35, len * g, w * (.45 + .55 * g), roll))); }
  const F = melt([swell(0, 0, R, [[2, .07, p], [3, .05, -p]]), ...P], 7);
  /* torn off pieces go round with them */
  const B = [[0, 58, 7], [.45, 66, 5], [.75, 52, 3.6]].map(([o, r, w]) => { const q = (k + o) % 1, a = 2.6 - 2.4 * q + o * 7; return line(along(7, u => [Math.cos(a + .36 * u) * r, Math.sin(a + .36 * u) * r * .9, w * Math.sin(Math.PI * q) * Math.sin(Math.PI * clamp(.1 + .85 * u))])); });
  oily(put, any([F, ...B]), 0, 0, R); return L; }

function jqhit(d) { const S = keep('jqhit', () => { const g = dice(17); return [[.02, 150, 86, 10], [.2, 108, 58, 7.5], [-.17, 122, 64, 8], [.42, 80, 40, 6], [-.4, 88, 46, 5.5], [.09, 74, 34, 5], [-.06, 172, 30, 4.5], [.3, 140, 26, 4], [-.28, 150, 22, 3.6], [.62, 58, 26, 4.5], [-.66, 62, 22, 4]].map(([a, v, l, w], i) => ({ a: a + g(-.03, .03), v, l, w, y: g(-16, 16), t: i % 4 === 3 ? 1 : 0 })); }), [L, put] = board(), P = [];
  for (const s of S) { const e = d - s.t, k = e / (7 + s.v / 40); if (e < 0 || k >= 1) continue; const c = Math.cos(s.a), q = Math.sin(s.a), go = s.v * (1 - (1 - Math.min(1, (e + 1.4) / 8)) ** 2.4), l = s.l * along1([.9, 1.25, 1.1, .95, .8, .65, .5], e); P.push(line(leaf(go * c - l * c, s.y * .6 + go * q - l * q - e * e * .22, go * c, s.y + go * q - e * e * .3, s.w * (1 - k * k), { at: .72, foot: .12 }))); }
  /* where it broke: torn, open toward the back, gone after a few drawings */
  if (d < 6) { const w = along1([1, 1.1, .85, .6, .36, .16], d); for (const [a, l, r] of [[1.25, 52, 15], [-1.15, 60, 14], [2.3, 36, 10], [-2.5, 30, 9], [.6, 62, 13], [-.5, 54, 14]]) { const from = clamp((d - 1) / 5) * .85; P.push(line(along(8, u => [Math.cos(a) * l * (.25 + u * Math.min(1, .6 + d * .25)), Math.sin(a) * l * (.25 + u * Math.min(1, .6 + d * .25)), u < from ? -1 : r * w * (1 - u) ** .7]))); } if (d < 3) P.push(round(-4, 0, [27, 24, 15][d], { seed: 3 })); }
  if (P.length) oily(put, melt(P, 5)); return L; }

/* fire in flat steps: its edge, yellow inside, white in the heart. y, w: how far in the next color starts */
const blazing = (put, F, y, w, { edge = HEAT.orange, mid = HEAT.yellow, hot = HEAT.white } = {}) => { put(edge, F, BLAZE); if (y < 60) put(mid, (X, Y) => F(X, Y) + y, BLAZE); if (w < 60) put(hot, (X, Y) => F(X, Y) + w, '#ffb030'); };
/* lumps: [angle, way out, size, when]. Each is pulled outward and rolls over at its end, so no two edges are alike. out and size say how far along it is, bite how much is eaten */
const lumpsAt = (S, d, ox, out, size, bite, seed) => S.flatMap(([a, m, r, t = 0], i) => { const e = d - t; if (e < 0) return []; const k = along1(size, e) * r, M = m * along1(out, e), v = along1(bite, e), s = i % 2 ? 1 : -1, c = Math.cos(a), q = Math.sin(a), at = (u, w) => [ox + c * (M + u * k) - q * w * k, (q * (M + u * k) + c * w * k) * FLATLY]; if (k < 1.5 || v >= 1) return [];
  const B = (u, w, z, n) => { const [x, y] = at(u, w); return n ? round(x, y, z * k, { seed: seed + i, nicks: 2, deep: .16, s: 1.2, rot: a }) : disc0(x, y, z * k).f; }, f = melt([B(0, 0, .86, 1), B(.62, s * .5, .5), B(.35, -s * .66, .42), line(arm(...at(.5, -s * .1), a + s * .2, k * 1.15, k * .34, s * 2.6, .3)), B(-.75, 0, .42)], 3);
  return [v <= 0 ? f : without(f, any([B(mix(-2.1, -.05, v), -s * .25, .95 + .3 * v), B(mix(-1.5, .35, v), s * .8, .5 + .25 * v), B(mix(-1.3, .5, v), -s * 1.1, .34 + .2 * v)]))]; });

function jqlit(d) { const [L, put] = board();
  if (!d) { const P = any([round(0, 0, 38, { seed: 6, nicks: 3, deep: .2 }), ...[[.06, 158, 21], [.8, 62, 22], [1.9, 104, 17], [2.75, 66, 24], [3.5, 116, 13], [4.5, 74, 22], [5.35, 90, 12]].map(([a, l, w]) => line(leaf(0, 0, Math.cos(a) * l, Math.sin(a) * l, w, { at: .1, foot: 1 })))]); put(HEAT.yellow, P, BLAZE); put(HEAT.white, (x, y) => P(x, y) + 3.5, '#ffb030'); return L; }
  const e = d - 1, P = [];
  /* fire wound round the spot. Its front ends are pulled the way the ball went */
  for (const [a0, len, r, w, t] of [[2.5, 3.3, 54, 15, 0], [-2.7, 2.5, 66, 11, 0], [1.1, 1.9, 38, 9, 1]]) { const h = e - t; if (h < 0 || h > 7) continue; const from = clamp((h - 1.5) / 5.5) ** 1.2, way = a0 > 0 ? -1 : 1, W = w * along1([1.1, 1.2, 1, .8, .6, .42, .25, .1], h), R = r * along1([.8, 1, 1.06, 1.1, 1.13, 1.15], h); P.push(line(along(20, u => { const a = a0 + way * len * u * (.75 + .05 * h), pull = 34 * u ** 3 * Math.min(1, h * .5); return [Math.cos(a) * R + pull, Math.sin(a) * R * .9, u < from ? -1 : W * Math.sin(Math.PI * clamp(.1 + u * .86)) ** .7 * (.7 + .36 * Math.sin(u * 9 + a0))]; }))); }
  P.push(...lumpsAt([[3.3, 50, 27, 0], [2.2, 58, 19, 0], [4.3, 62, 22, 1], [.95, 52, 13, 1], [5.6, 48, 11, 0]], e, 0, [.7, 1, 1.12, 1.18, 1.22, 1.25], [.9, 1.1, 1, .92, .84, .74, .6, .4], [0, 0, .2, .42, .6, .76, .9, 1], 20));
  if (P.length) blazing(put, melt(P, 5), along1([3, 4, 5, 6.5, 9, 70], e), along1([7, 10, 14, 70], e), e > 5 ? { edge: HEAT.red } : {});
  const Z = sparksAt([[20, 10, 26, 9, 46, 3.6, 0, 9], [-20, 20, -17, 15, 30, 2.8, 0, 8], [-10, -20, -13, -12, 24, 2.6, 1, 8], [10, 24, 9, 21, 34, 3, 0, 10], [26, -12, 20, -9, 26, 2.4, 1, 8]], e); if (Z) { put(HEAT.orange, Z, BLAZE); put(HEAT.white, (x, y) => Z(x, y) + 1.5); }
  return L; }

const DASH = 8;
function jqfire(d) { const [L, put] = board(), k = d / DASH, p = k * TAU, P = [], T = [];
  /* what it leaves behind: torn lumps, big near it and eaten on the way */
  for (let i = 0; i < 6; i++) { const q = (k + i * .382) % 1, r = [23, 12, 18, 9, 21, 14][i] * (1 - q) ** .7, x = -22 - 168 * q, y = [10, -17, -7, 16, -14, 6][i] * (.6 + q), v = i % 2 ? 1 : -1; if (r < 2.5) continue; const f = melt([line([[x + r * 1.1, y - v * r * .3, r * .5], [x, y, r], [x - r * 1.5, y + v * r * .5, r * .5], [x - r * 2.3, y + v * r * .2, r * .1]])], 3); T.push(without(f, disc0(x - r * .1, y - v * r * mix(1.9, .5, q), r * 1.05).f)); }
  /* arms of fire wound tight round the heart, their ends stay loose behind */
  for (const [o, r, w, len] of [[0, 27, 13, 2.5], [2.1, 33, 10, 2.1], [4.2, 24, 11, 2.3]]) P.push(line(along(16, u => { const a = o - p / 3 * 1 - len * (1 - u) + .6, loose = 1 + .5 * (1 - u) ** 2; return [Math.cos(a) * r * loose - 16 * (1 - u) ** 2, Math.sin(a) * r * .92 * loose, w * Math.sin(Math.PI * clamp(.04 + .9 * u)) ** .8]; })));
  const Z = any([[0, 20, 92, 3.2], [.45, -25, 64, 2.6], [.7, 4, 120, 3.4]].map(([o, y, l, w]) => { const q = (k + o) % 1, x = -34 - 130 * q; return line(leaf(x - l * (1 - .4 * q), y * (1 + q * .5), x, y * (1 + .3 * q), w * (1 - q * .7), { at: .8, foot: .05 })); }));
  put(HEAT.orange, Z, BLAZE); const B = any(T); put(HEAT.red, B, BLAZE); put(HEAT.orange, (x, y) => Math.max(B(x, y) + 3, -x - 150)); put(HEAT.yellow, (x, y) => Math.max(B(x, y) + 7, -x - 95), BLAZE);
  const H = melt([swell(0, 0, 22, [[3, .08, p]]), ...P], 3); put(HEAT.red, H, BLAZE); put(HEAT.orange, (x, y) => Math.max(H(x, y) + 2, H(x + 2, y - 3) + 1)); put(HEAT.yellow, (x, y) => H(x - 1, y) + 6.5, BLAZE); put(HEAT.white, melt([(x, y) => H(x - 2, y) + 11, swell(3, 1, 12, [[2, .14, p], [3, .1, -p]])], 4), '#ffb030'); return L; }

function jqboom(d) { const [L, put] = board();
  if (!d) { const P = any([round(0, 0, 52, { seed: 9, nicks: 3, deep: .2 }), ...[[.05, 164, 26], [.9, 88, 30], [1.9, 124, 19], [2.9, 84, 32], [3.7, 118, 15], [4.5, 90, 28], [5.5, 112, 17]].map(([a, l, w]) => line(leaf(0, 0, Math.cos(a) * l, Math.sin(a) * l * FLATLY, w, { at: .1, foot: 1 })))]); put(HEAT.yellow, P, BLAZE); put(HEAT.white, (x, y) => P(x, y) + 4, '#ffb030'); return L; }
  const e = d - 1, grow = along1([.5, .86, 1, 1.05, 1.08, 1.11, 1.13, 1.15, 1.16], e), P = [];
  /* lumps burst out: two big ones, the rest middle and small, each with a torn end that rolls over. [angle, way out, size, roll] */
  for (const [a, m, r, w] of [[.2, 74, 56, 1], [2.75, 62, 47, -1], [1.35, 84, 32, -1], [4.05, 74, 36, 1], [5.2, 82, 27, 1], [2.05, 100, 19, 1], [3.5, 104, 17, -1], [5.75, 104, 20, -1]]) { const k = r * Math.min(1, .62 + e * .2), x = Math.cos(a) * m * grow, y = Math.sin(a) * m * grow * FLATLY; P.push(melt([round(x, y, k, { seed: 5 + P.length, nicks: 2, deep: .16 }), line(arm(x + Math.cos(a - w) * k * .3, y + Math.sin(a - w) * k * .3, a - w * .25, k * 1.75, k * .42, w * 2.9, .3))], 4)); }
  /* thrown tongues between the lumps, thin and quick */
  if (e < 5) for (const [a, l, w] of [[.78, 138, 15], [2.4, 120, 11], [3.15, 132, 13], [4.62, 128, 12], [6.1, 156, 14]]) { const from = l * clamp((e - .5) / 4.5); P.push(line(leaf(Math.cos(a) * from, Math.sin(a) * from * FLATLY, Math.cos(a) * l * Math.min(1.08, grow), Math.sin(a) * l * grow * FLATLY, w * along1([1, 1.1, .9, .65, .4], e), { at: .35, foot: .5 }))); }
  if (e < 2) P.push(round(0, 0, 56, { seed: 12, nicks: 2 }));
  /* round bites take it away, one huge, some middle, some small, each from its own spot and at its own time. Hooks of fire stay between them. [x, y, size, when] */
  const H = [[-14, -6, 104, 1.6], [66, 34, 74, 3.2], [-88, 30, 66, 4], [34, -66, 62, 2.6], [-30, 70, 58, 3.6], [118, -18, 52, 4.4], [-70, -62, 50, 4.8], [56, 92, 38, 5], [112, 46, 46, 5.6], [8, -104, 34, 5.2], [-126, -12, 40, 5.4], [-84, 84, 34, 6]].flatMap(([x, y, r, t], i) => e > t ? [round(x, y * FLATLY, r * (1 - (1 - clamp((e - t) / 6)) ** 1.8) * (e > 8 ? 1 + (e - 8) * .12 : 1), { seed: 60 + i, nicks: 1, deep: .07 })] : []);
  const A = melt(P, e < 2 ? 8 : 3), F = e > 11 ? null : H.length ? without(A, any(H)) : A;
  /* one sheaf of long sparks the way it flew, two or three strays */
  const Z = sparksAt([[60, 12, 33, 6, 70, 4.6, 0, 11], [58, -4, 29, -3, 52, 3.6, 1, 11], [52, 26, 25, 14, 44, 3.4, 0, 10], [50, -22, 24, -11, 58, 3.8, 1, 10], [64, 2, 37, 1, 34, 3, 2, 9], [44, 36, 18, 20, 30, 2.8, 2, 10], [-40, 40, -20, 19, 46, 3.4, 0, 11], [-50, -14, -24, -4, 30, 2.8, 1, 9], [-8, 56, -4, 26, 36, 3, 1, 11]], e); if (Z) { put(HEAT.orange, Z, BLAZE); put(HEAT.white, (x, y) => Z(x, y) + 1.7); }
  if (F) blazing(put, F, along1([5, 7, 8, 9, 10, 12, 15, 70], e), along1([13, 18, 21, 25, 32, 70], e), { edge: e > 6 ? HEAT.red : HEAT.orange, mid: e > 5 ? HEAT.orange : HEAT.yellow });
  return L; }
