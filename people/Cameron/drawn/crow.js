'use strict';
/* Crow's basic attack: her repeater goes off. Cameron's picks from the page of gun clips (2027-01-01), numbers as on that page:
     crowfla, crowflb, crowflc   the flash. Another shape for every shot (2, The Saga of Tanya the Evil), a small one first and then the big one (5, Gunsmith Cats), flat white with hard corners and a thin rim (6, Lycoris Recoil)
     crowbolt                    the bullet: a heavy white front (16, Hellsing) on a long straight line that gets thinner toward the back (29, Noir)
     crowtrail                   what hangs in the air where it flew, and snaps (17, Hellsing)
     crowhita, crowhitb          the hit: a hard wedge of light (41, Canaan), claws that open and scatter (37, Noir), long sparks that fly back in an arc (39, Canaan), then a flat gray cloud (38, Noir)
     crowsmoke                   a thick cloud at the muzzle that thins out into one loop (47, Gunsmith Cats)
     crowwisp                    the thread of smoke from an empty shell (54, Grenadier, and 57, Gunsmith Cats). The shell itself is a body in the room, in public/fx/crow-cel.js
   Flash, bullet and hit point to the right, the game turns them. Smoke stands upright. The muzzle, the tip of the bullet and the spot that is hit are at 0, 0 */
const crowIn = (INK, C) => {
const GRAY = ['#77839f', '#b9c4da'];
const L1 = (L, t) => { t = clamp(t, 0, L.length - 1); const i = Math.min(L.length - 2, Math.floor(t)); return mix(L[i], L[i + 1], t - i); };
const at = (a, r, x = 0, y = 0) => [x + Math.cos(a) * r, y + Math.sin(a) * r], DEG = Math.PI / 180, none = () => FAR;
const both = (a, b) => (x, y) => Math.max(a(x, y), b(x, y)), less = (f, by) => (x, y) => f(x, y) + by;
/* round bites that walk in from outside: [x, y, size, from which drawing, how far it walks in each] */
const mouths = (H, d) => { const L = H.map(([x, y, r, t, vx = 0, vy = 0], i) => { const e = d - t; return e < 0 ? null : round(x + vx * e, y + vy * e, r * (1 + .17 * e), { seed: i * 3 + r, deep: .1, uneven: .07 }); }).filter(Boolean); return L.length ? any(L) : null; };
const eat = (f, b) => b ? (x, y) => { const v = f(x, y); return v > 24 ? v : Math.max(v, -b(x, y)); } : f;
/* white nearly everywhere, the blue only where the light does not reach: below and behind, so it is no even rim */
const tones = (f, b, { lx = -3, ly = 3, a = 2, z = 4.5 } = {}) => { const F = eat(f, b); return [{ col: C[0], f: F, glow: C[0] }, { col: C[1], f: both(F, (x, y) => f(x + lx * .5, y - ly * .5) + a), glow: C[1] }, { col: C[2], f: both(F, (x, y) => f(x + lx, y - ly) + z), glow: C[1] }]; };
/* a star by hand: [degrees, how far] of a point and the valley after it, in turn. Against the clock */
const star = (P, k = 1, b = .035, turnBy = 0) => ink(P.map(([a, r], i) => [...at((a + turnBy) * DEG, r * k), i % 2 ? b * .6 : b]));

/* ---------- the flash ---------- */
const FLASH = {
  /* four uneven blades, one far ahead */
  a: { P: [[-5, 128], [14, 30], [47, 78], [88, 20], [131, 42], [178, 15], [232, 36], [276, 19], [304, 70], [336, 29]], seed: .5, bites: [[-34, 6, 20, 2, 11, 0], [30, 52, 15, 2, 2, -9], [44, -44, 18, 2, 0, 9], [70, 22, 9, 3, 4, -5]] },
  /* a big lopsided mass with teeth in front */
  b: { P: [[3, 142], [13, 84], [30, 106], [43, 50], [66, 58], [104, 21], [152, 26], [200, 13], [252, 33], [282, 24], [306, 74], [326, 56], [343, 88], [355, 72]], seed: .62, bites: [[-26, -18, 20, 2, 14, 5], [38, 68, 20, 2, 3, -13], [66, -46, 13, 2, 0, 10], [84, 6, 8, 3, -4, 2]] },
  /* a crooked cross: two long arms, two short */
  c: { P: [[31, 112], [46, 27], [71, 40], [96, 17], [142, 52], [180, 14], [218, 36], [262, 17], [319, 92], [343, 31], [356, 76], [11, 34]], seed: .55, bites: [[-32, 24, 18, 2, 11, -6], [22, 50, 16, 2, 7, -5], [26, -52, 17, 2, 5, 8], [66, 2, 9, 3, -5, 1]] } };
const flash = k => d => { const q = FLASH[k], L = [];
  if (d > 4) return L;
  if (!d) return tones(any([star(q.P, .4, .03, 8), line(leaf(-6, 0, 92, 4, 11, { at: .22, foot: .6 }))]), null, { a: 1.5, z: 3.5 });
  const b = d > 1 ? mouths(q.bites, d - .2 + (d > 2 ? (d - 2) * .9 : 0)) : null;
  /* the ink behind it: the same flash a moment ago, so its points stick out between the bright ones */
  if (d < 4) L.push({ col: INK, f: eat(star(q.P, d === 1 ? 1.03 : .97, .05, k === 'b' ? -13 : 15), d > 1 ? mouths(q.bites, d + .8) : null) });
  L.push(...tones(star(q.P, 1, .035), b, d > 2 ? { a: 1.4, z: 3 } : {}));
  /* pieces torn off in front */
  for (const [a, r, l, w, t] of [[-12, 118, 30, 4.5, 1], [26, 100, 20, 3.4, 2], [-40, 84, 15, 2.8, 2]]) { const e = d - t; if (e < 0) continue; const r0 = r + e * 13, p = at(a * DEG, r0), z = at(a * DEG, r0 + l * (1 - e * .2)); L.push({ col: C[1], f: line(leaf(...p, ...z, w * (1 - e * .26), { at: .4, foot: .2 })), glow: C[0] }); }
  return L; };

/* ---------- the bullet ---------- */
function crowbolt(d) {
  const g = dice(d + 3), s = [0, 1.6, -1, .7][d % 4], L = [], tail = [205, 176, 220, 190][d % 4];
  /* one thread of ink runs beside it and ends somewhere else each time */
  L.push({ col: INK, f: line(leaf(-18, -5 + s * .4, -tail * .82, -9 - s, 4.6, { at: .3, curl: .01 })) });
  const body = ink([[17, .5, -.06], [3, 7.4, .004], [-46, 4.4 + s * .5, 0], [-tail, s, 0], [-64, -3.2, 0], [2, -7.2, -.06]]);
  const bits = [[-tail - 12, s * 2 + 2, 20, 2.2], [-tail * .62, 8 + s, 26, 1.9]].map(([x, y, l, w]) => line(leaf(x, y, x - l * g(.8, 1.2), y, w, { at: .3 })));
  L.push({ col: C[0], f: any([body, ...bits]), glow: C[0] }, { col: C[1], f: ink([[17, .5, -.06], [3, 6.6, .004], [-46, 3.2 + s * .5, 0], [-tail * .74, s, 0], [-60, -1.8, 0], [2, -5.2, -.06]]), glow: C[1] }, { col: C[2], f: ink([[17, .5, -.06], [3, 6, .004], [-40, 2.4 + s * .4, 0], [-tail * .46, s * .7, 0], [-36, -.6, 0], [2, -3.9, -.06]]), glow: C[1] });
  return L; }

/* ---------- the way it took ---------- */
const WAY = 500;
/* where it gets thin first: [0 to 1 along the way, how strong] */
const WEAK = [[.07, 1.5], [.19, 1], [.24, .8], [.38, 1.3], [.57, .9], [.63, 1.35], [.8, 1.1], [.93, .8]];
function crowtrail(d) {
  const k = d / 9, P = (w, side, slow) => along(70, u => { const x = (u - .5) * WAY, hurt = WEAK.reduce((m, [p, v]) => Math.max(m, v * Math.exp(-(((u - p) / (.018 + .05 * k * v)) ** 2))), 0);
    const swell = .55 + .45 * Math.sin(u * 9 + 1.3) * Math.sin(u * 23 + .4), lift = k * (13 * Math.sin(u * 7.5 + 1) + 6 * Math.sin(u * 17)) + k * 9; return [x, side + lift * slow, w * (.5 + .7 * swell) * (1 - k ** 1.4) * Math.min(1, u * 14, (1 - u) * 14) - hurt * (d > 0 ? 1.1 + 4.5 * k : 0)]; });
  const a = line(P(4.6, 0, 1)), L = d < 7 ? [{ col: INK, f: line(P(4.2, -4.5, .7)) }] : [];
  L.push({ col: C[0], f: a, glow: C[0] }, { col: C[1], f: line(P(3.4, .5, 1)), glow: C[1] }); if (d < 3) L.push({ col: C[2], f: line(P(2.5 - d * .5, .8, 1)), glow: C[1] });
  return L; }

/* ---------- the hit ---------- */
/* T: the claws [degrees, how long, half as wide, bend, comes at]. The wedge opens the way the bullet went, the long sparks come back toward her */
const HIT = {
  a: { wedge: [[-6, 5], [38, 25], [88, 62], [70, 26], [136, 12], [84, -4], [104, -33], [30, -14]], T: [[24, 128, 10, .15, 0, 9], [-37, 88, 7.5, -.2, .3, -7], [47, 66, 4.5, .2, .6, 14], [-12, 104, 4.5, -.06, .7, -3], [-64, 40, 4, -.2, .8, -10]],
    back: [[163, 150, 5, -.2, .2, 4], [188, 84, 3, .12, .7, 0]], puff: [[26, 4, 31, 0], [60, 19, 17, .7], [55, -17, 13, 1.2], [84, 4, 9, 1.8]] },
  b: { wedge: [[-6, -4], [32, 12], [82, 40], [74, 9], [140, -14], [80, -23], [72, -58], [26, -22]], T: [[-27, 124, 9.5, -.17, 0, -9], [34, 92, 7, .2, .3, 8], [6, 112, 4.5, .07, .6, 3], [-52, 58, 5, -.2, .6, -14], [68, 36, 4, .2, .9, 11]],
    back: [[200, 140, 4.8, .22, .2, -4], [174, 78, 3, -.12, .6, 0]], puff: [[28, -4, 30, 0], [58, -21, 18, .6], [60, 14, 12, 1.2], [6, 17, 10, 1.6]] } };
const hit = k => d => { const q = HIT[k], L = [];
  /* the cloud: every lump has its own bite, from another side, the small ones are gone first */
  const e = d - 2; if (e >= 0 && e < 11) { const G = q.puff.map(([x, y, r, t], i) => { const a = e - t; if (a < 0) return null; const X = x + 24 + 14 * (1 - .72 ** a) * (x / 50), Y = y * (1 + .25 * (1 - .7 ** a)), R = r * .88 * L1([.72, 1, 1.07, 1.1, 1.12], a), w = i ? Math.atan2(y - q.puff[0][1], x - q.puff[0][0]) + .5 : k === 'a' ? 1.5 : -1.1, v = clamp((a - 2 + i * .5) / (6.5 - i * .5)); return { f: round(X, Y, R, { seed: i + 2, nicks: 3, deep: .13 }), b: v > 0 ? round(...at(w, R * (1.95 - 1.6 * v), X, Y), R * (.8 + .62 * v), { seed: i + 9 }) : null }; }).filter(Boolean);
    if (G.length) { const B = G.filter(o => o.b).map(o => o.b), f = eat(melt(G.map(o => eat(o.f, o.b)), 3), B.length ? less(any(B.slice(0, 3)), 2.5) : null); L.push({ col: GRAY[0], f }, { col: GRAY[1], f: both(f, (x, y) => f(x - 5, y + 6) + 3) }); } }
  let W1 = null, M1 = null; if (d < 3) { const W = [[.8, 1], [1, 1], [1, 1]][d], w = ink(q.wedge.map(([x, y]) => [x * W[0] - 4, y * W[1], .03])), m = d > 1 ? mouths([[14, 0, 21, 1, 14, 0], [62, 34, 12, 1, -2, -8], [58, -28, 10, 1, 0, 8]], d) : null;
    if (d) L.push({ col: INK, f: eat(ink(q.wedge.map(([x, y]) => [x * 1.08 - 10, y * 1.2 - 4, .03])), m) }); W1 = w; M1 = m; }
  const claws = (S, slow, drop) => S.map(([a, l, w, b, t, o = 0]) => { const g = d - t; if (g < -.5 || g > 8 / slow) return none; const h = a * DEG, r1 = l * L1([.55, 1, 1.1, 1.17, 1.22, 1.26, 1.29], g * slow), v = clamp((g * slow - 1) / 5), r0 = mix(6, r1 * .97, v ** .6), y = -drop * Math.max(0, g - 1) ** 1.5, P = bend(...at(h, r0), ...at(h + b * .9, (r0 + r1) / 2 * 1.04), ...at(h + b * 2.1, r1), u => w * (1 - v * .62) * (u < .35 ? mix(v ? .2 : .6, 1, u / .35) : ((1 - u) / .65) ** .85), 12); return line(P.map(([x, z, p]) => [x, z + y + o, p])); });
  const A = any(claws(q.T, 1, .7)), B = any(claws(q.back, .85, 1.2));
  /* as long as the wedge is there, the claws are its points: one shape, not petals on top of each other */
  if (W1) L.push(...tones(any([M1 ? eat(W1, M1) : W1, A, B]), null, { lx: -2, ly: 2, a: 1.4, z: 3 }));
  else { L.push({ col: C[0], f: any([A, B]), glow: C[0] }, { col: C[1], f: less(any([A, B]), 1.1), glow: C[1] }); if (d < 6) L.push({ col: C[2], f: less(any([A, B]), 2.6), glow: C[1] }); }
  /* small bits, some ahead and some back */
  const D = [[12, 84, 9, 3.2, 2], [-44, 78, 7, 2.6, 2], [152, 88, 8, 2.4, 3], [50, 92, 6, 2.2, 3], [-14, 108, 6, 2.2, 4], [196, 104, 6, 2, 4]].map(([a, r, l, w, t], i) => { const g = d - t; if (g < 0 || g > 6) return none; const R = r + 30 * (1 - .75 ** g), p = at((a + (k === 'a' ? 0 : 9)) * DEG, R), y = -.9 * g ** 1.4, h = (a - g * 6) * DEG; return line(leaf(p[0], p[1] + y, p[0] + Math.cos(h) * l, p[1] + y + Math.sin(h) * l, w * (1 - g / 7), { at: .5, foot: .3 })); });
  L.push({ col: C[1], f: any(D), glow: C[0] }); return L; };

/* ---------- smoke at the muzzle ---------- */
function crowsmoke(d) {
  const L = [], k = d / 19;
  const LUMPS = [[34, 14, 27, 0], [66, 30, 20, .3], [40, 44, 19, .8], [96, 22, 10, 1.4], [58, 66, 12, 1.8], [12, 30, 9, 2.4]];
  const G = LUMPS.map(([x, y, r, t], i) => { const a = d - t; if (a < 0) return null; const X = x + 8 * (1 - .8 ** a), Y = y + 1.7 * a + 5 * (1 - .7 ** a), R = r * L1([.55, .95, 1.06, 1.1, 1.13, 1.15], a), v = clamp((a - 2) / (8.5 - i * .7)), w = [-1.2, -.6, -2.5, .3, -.2, 2.6][i]; if (v >= 1) return null; return { f: round(X, Y, R, { seed: i + 4, nicks: 3, deep: .12 }), b: v > 0 ? round(...at(w, R * (2 - 1.75 * v), X, Y), R * (.85 + .75 * v), { seed: i + 20 }) : null }; }).filter(Boolean);
  /* the thread stays: out of the barrel, down, round and up, drifting. It breaks where it is thinnest */
  const e = d - 2, P = soft([[2, 1], [13, -13], [31, -13], [38, 5], [26, 22], [19, 38], [31, 56], [46, 74], [42, 96]].map(([x, y], i) => [x + Math.sin(i * 1.3 + d * .16) * i * .8 + d * .25 * i * .3, y + d * i * .42, [2.2, 4.4, 5.6, 4.4, 3.3, 5, 6.2, 4.2, .5][i]]), 6), n = P.length;
  const thread = e < 0 ? none : line(P.map(([x, y, r], i) => { const u = i / (n - 1), born = clamp(e / 2 * 1.3 - u * .7); return [x, y, born <= 0 ? -1 : r * L1([1.25, 1.15, 1, .9, .82, .76, .7, .63, .55, .47, .4, .33, .26, .2, .14, .08, .04], e) - (1 + .8 * Math.sin(u * 15 + 2)) * 1.5 * Math.max(0, k - .35) * 1.6]; }));
  const cloud = G.length ? melt(G.map(o => eat(o.f, o.b)), 3.5) : none, f = any([cloud, thread]); L.push({ col: GRAY[0], f, see: .94 }, { col: GRAY[1], f: both(f, (x, y) => Math.min(cloud(x - 4, y + 6) + 2.5, thread(x - 1, y + 1.3) + .7)), see: .94 });
  return L; }
/* the thread from a shell, straight up with one lazy bend */
function crowwisp(d) { const k = d / 15, P = soft([[0, 0], [3, 14], [-3, 34], [5, 58], [1, 84]].map(([x, y], i) => [x * (1 + k) + Math.sin(d * .3 + i) * i * .7, y * L1([.25, .5, .7, .85, .95, 1, 1.04, 1.1, 1.14, 1.2], d), [1.4, 3.4, 2.6, 3.6, .4][i]]), 6), n = P.length, f = line(P.map(([x, y, r], i) => [x, y, r * (1 - k ** 1.3) - (i / n < (k - .3) * 1.3 ? 9 : 0)])); return [{ col: GRAY[1], f, see: .8 }]; }
return { C, INK, GRAY, L1, at, DEG, none, both, less, mouths, eat, tones, star, a: flash('a'), b: flash('b'), c: flash('c'), crowbolt, crowtrail, crowhita: hit('a'), crowhitb: hit('b'), crowsmoke, crowwisp }; };
const Crow = crowIn('#0b1138', ['#1746ff', '#58c3ff', '#f5fcff']);
/* the pistol of her second Q: the same drawings in reddish orange. The colors are from her picked clips too: the flash of 2, the red lines of 29, the claws of 37 and 38 */
const CrowHot = crowIn('#2b0a10', ['#ff2f0a', '#ff8a2e', '#fff3dc']);
/* her own gun, when it is not her Q: yellow, the colors of her flashbang (crowflash.js). The blue ones are for the gun made of light in her left hand and for her R */
const CrowGold = crowIn('#2b1503', ['#ff9e00', '#ffd41f', '#fffbd8']);
const crowfla = Crow.a, crowflb = Crow.b, crowflc = Crow.c, { crowbolt, crowtrail, crowhita, crowhitb, crowsmoke, crowwisp } = Crow;
const crowpfla = CrowHot.a, crowpflb = CrowHot.b, crowpflc = CrowHot.c, crowpbolt = CrowHot.crowbolt, crowptrail = CrowHot.crowtrail, crowphita = CrowHot.crowhita, crowphitb = CrowHot.crowhitb;
const crowyfla = CrowGold.a, crowyflb = CrowGold.b, crowyflc = CrowGold.c, crowybolt = CrowGold.crowbolt, crowytrail = CrowGold.crowtrail, crowyhita = CrowGold.crowhita, crowyhitb = CrowGold.crowhitb;
