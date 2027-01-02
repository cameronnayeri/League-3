'use strict';
/* Crow's W: the flashbang. Cameron's picks from the page of flash clips (2027-01-01), numbers as on that page:
     crowwball    the thing she throws: a black ball with a light in it that rolls round (4, Akudama Drive). Its thin line is drawn in public/fx/crow-w.js
     crowwbang    the bang. A crack with a few rays, none as long as the next (3, Darker than Black), a round burst with a white middle for one drawing (21, Edgerunners), a fat uneven star of petals (11, Edgerunners)
                  with ink behind it (12, Canaan), glints with hollow sides (15, Concrete Revolutio), then it breaks into lumps that are eaten to crescents, with long bent sparks (10, Cowboy Bebop)
     crowwring    air that runs out to the edge of what it stuns, two thin lines over a pale disc (27, Black Lagoon, and 28, Full Metal Panic). Lies on the street, 150 wide like the ability
     crowwburn    the burnt spot (32, Fullmetal Alchemist), on the street. 0 is whole, then it only gets fainter
     crowwdust    a low ring of dust round it (32). small: in front of people, big: behind them
     crowwrise    threads that stand up out of the spot, lit at first and then smoke (32)
   Yellow since 2027-01-01, as Cameron asked. The yellows are from his own picks: the golden petals of 3, the pale middle of 11, the yellow rays of 28
   The spot where it goes off is at 0, 0 */
const Flash = (() => {
const INK = '#2b1503', C = ['#ff9a00', '#ffc81a', '#ffea45'], PALE = '#fffbd8' /* only the very middle, or it reads as white */, GRAY = ['#948b78', '#cbc3ae', '#efeadb'], DEG = Math.PI / 180, SQ = .829;
const L1 = (L, t) => { t = clamp(t, 0, L.length - 1); const i = Math.min(L.length - 2, Math.floor(t)); return mix(L[i], L[i + 1], t - i); };
const at = (a, r, x = 0, y = 0) => [x + Math.cos(a) * r, y + Math.sin(a) * r], both = (a, b) => (x, y) => Math.max(a(x, y), b(x, y)), less = (f, by) => (x, y) => f(x, y) + by;
const eat = (f, b) => b ? (x, y) => { const v = f(x, y); return v > 24 ? v : Math.max(v, -b(x, y)); } : f;

/* ---------- the ball ---------- */
function crowwball(d) { const a = (d * 97 + 35) * DEG, [x, y] = at(a, 5.5), b = round(0, 0, 15, { seed: 3, nicks: 0, uneven: .02 });
  return [{ col: '#171004', f: b }, { col: '#705820', f: both(less(b, 2), (X, Y) => -(Math.hypot(X - 4, Y + 4) - 14.5)) }, { col: C[0], f: round(x, y, 6.2, { seed: d + 2, nicks: 0 }), glow: C[0] }, { col: C[2], f: round(x, y, 3.2, { seed: d + 5, nicks: 0 }), glow: C[1] }]; }

/* ---------- the bang ---------- */
/* petals: [degrees, how long, half as wide, bend]. The last one lies on top */
const PETALS = [[214, 96, 25, .08], [263, 70, 24, -.1], [158, 168, 25, -.06], [318, 104, 27, .12], [97, 92, 26, .1], [184, 74, 24, .05], [241, 132, 17, -.06], [344, 176, 24, .05], [122, 84, 22, -.12], [62, 148, 33, -.08], [292, 76, 18, .1], [22, 102, 31, -.06]];
/* an outline of its own, so the edge is smooth: fat near the middle of the star, then a long drawn out point */
const petal = ([a, l, w, b], k = 1, wide = 1, by = 0) => { const g = (a + by) * DEG, c = Math.cos(g), q = Math.sin(g), side = s => Array.from({ length: 15 }, (_, i) => { const u = i / 14, r = l * k * (.1 + .9 * u), v = s * w * wide * (u < .36 ? .72 + .28 * Math.sin(u / .36 * 1.57) : Math.max(0, 1 - ((u - .36) / .64) ** 1.25)) + b * l * k * Math.sin(u * 3.1) * .8 * u; return [c * r - q * v, q * r + c * v]; }), P = [...side(-1), ...side(1).reverse()]; return boxed(poly(P), P); };
/* a glint: four points, the sides hollow */
const glint = (x, y, r, a, [p = 1, q = .6, s = .8, t = .45] = []) => ink([p, q, s, t].flatMap((l, i) => [[...at(a * DEG + i * TAU / 4, r * l, x, y), -.0], ...[.3, .55, .8].map((u, j) => { const m = l * (1 - u) ** 2.2, n = [q, s, t, p][i] * u ** 2.2, c = .05; const A = a * DEG + i * TAU / 4; return [x + Math.cos(A) * r * (m + c) + Math.cos(A + TAU / 4) * r * (n + c), y + Math.sin(A) * r * (m + c) + Math.sin(A + TAU / 4) * r * (n + c)]; })]));
const RAYS = [[38, 168, 6], [201, 96, 5], [262, 62, 4], [118, 48, 4], [331, 112, 4.5]];
const ray = ([a, l, w], k = 1, f = 0) => line(leaf(...at(a * DEG, f), ...at(a * DEG, l * k), w, { at: .18, foot: .7 }));
/* what it breaks into: [x, y, size, bitten from, gone at] */
const LUMPS = [[-8, 14, 46, 250, 9], [58, 34, 33, 200, 12], [-62, 30, 27, 320, 11], [34, -38, 30, 120, 10], [92, -14, 20, 170, 9], [-44, -34, 24, 60, 12], [20, 82, 23, 290, 13], [-98, 6, 13, 10, 9], [70, -66, 14, 130, 12], [-30, 78, 12, 240, 8], [112, 58, 11, 210, 11], [-72, -62, 9, 40, 10]];
const SPARKS = [[28, 190, 4.2, -26], [64, 150, 3, -18], [107, 128, 3.4, -22], [158, 186, 4, -30], [196, 138, 3, -24], [233, 118, 2.6, -14], [305, 142, 3.4, -20], [342, 168, 3, -26], [84, 176, 2.4, -34]];
function crowwbang(d) { const L = [], put = (f, a = 1.8, z = 4) => L.push({ col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, a), glow: C[1] }, { col: C[2], f: less(f, z), glow: C[1] });
  if (d === 0) { const f = any([...RAYS.map(r => ray(r, .72)), ink([[24, 5], [9, 11], [4, 27], [-6, 9], [-22, 12], [-10, -4], [-15, -21], [3, -9], [17, -17], [11, -2]])]); put(f, 1, 2.4); return L; }
  if (d === 1) { L.push({ col: INK, f: any(PETALS.map((p, i) => petal(p, [.9, 1.15, .74, 1][i % 4], .62, 20))) }); put(any([melt([round(2, 2, 76, { seed: 4, nicks: 4, deep: .1 }), round(-46, 26, 36, { seed: 8 }), round(44, -36, 34, { seed: 6 })], 8), ...RAYS.map(r => ray(r, 1, 50))]), 5, 15); L.push({ col: PALE, f: round(4, 2, 50, { seed: 4, nicks: 4, deep: .12 }), glow: C[1] }); return L; }
  /* the long sparks are behind everything that is thick */
  const S = d >= 2 && d < 10 ? SPARKS.map(([a, l, w, drop], i) => { const e = d - 1.2 - (i % 3) * .5, t = clamp(e / 7.5), R = l * L1([.55, .86, .98, 1.05, 1.1, 1.14, 1.17, 1.19, 1.2], e), r0 = mix(l * .2, R * .94, clamp(t * 1.5) ** .7), g = a * DEG, D = u => drop * u * u * (.5 + e * .16); return e < 0 || t >= 1 ? null : line(bend(...at(g, r0).map((v, j) => j ? v + D(r0 / l) : v), ...at(g, (r0 + R) / 2 * 1.02).map((v, j) => j ? v + D((r0 + R) / 2 / l) * .9 : v), ...at(g, R).map((v, j) => j ? v + D(R / l) : v), u => w * (1 - t) ** .6 * (u < .7 ? .25 + .75 * u / .7 : ((1 - u) / .3) ** .7), 10)); }).filter(Boolean) : [];
  if (S.length) L.push({ col: C[1], f: any(S), glow: C[0] }, { col: C[2], f: less(any(S), 1), glow: C[1] });
  if (d === 2 || d === 3) { const B = d === 3 ? any([round(-150, 74, 54, { seed: 3 }), round(74, 128, 44, { seed: 5 }), round(150, -62, 50, { seed: 6 }), round(-46, -118, 42, { seed: 7 }), round(30, -58, 17, { seed: 9 })]) : null;
    L.push({ col: INK, f: eat(any(PETALS.map((p, i) => petal(p, [.98, 1.3, .8, 1.06, .9][i % 5], .86, 15))), d === 3 ? any([round(-110, 100, 50, { seed: 2 }), round(126, -84, 52, { seed: 4 }), round(-70, -112, 36, { seed: 8 })]) : null) });
    /* one petal after the other, so a thin golden seam stays between them. The middle is off to one side and swallows most of them */
    for (const [i, p] of PETALS.entries()) { const f = eat(petal(p, d === 2 ? 1 : i % 3 ? 1.04 : .94, 1, d === 3 ? 3 : 0), B); L.push({ col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, 1.6), glow: C[1] }, { col: C[2], f: less(f, 3.6), glow: C[1] }); }
    L.push({ col: C[2], f: eat(round(12, 8, d === 2 ? 64 : 58, { seed: 5, nicks: 4, deep: .16, uneven: .09 }), B) }); L.push({ col: PALE, f: eat(round(12, 8, d === 2 ? 46 : 34, { seed: 9, nicks: 4, deep: .2, uneven: .09 }), B) }); }
  if (d > 3) { const e = d - 4, G = LUMPS.map(([x, y, r, w, end], i) => { const v = clamp(.3 + .7 * (d - 4) / (end - 4)); if (v >= 1) return null; const o = 1 + .1 * (1 - .6 ** e), X = x * o, Y = y * o + e * .8, R = r * L1([1, 1.05, 1.05, 1.03, 1], e), b = round(...at((w + e * 2) * DEG, R * (1.75 - 1.5 * v), X, Y), R * (.78 + .34 * v), { seed: i + 12, nicks: 1 }); return eat(round(X, Y, R, { s: 1.22, rot: Math.atan2(y, x), seed: i + 1, nicks: 3, deep: .17, uneven: .08 }), b); }).filter(Boolean);
    if (!G.length) return L; if (d < 7) L.push({ col: INK, f: eat(any(G.slice(0, 7).map(f => shift(f, -7 + e, -8 + e))), null) }); for (const f of G) L.push({ col: C[0], f, glow: C[0] }, { col: C[1], f: both(f, shift(less(f, 1.6), -1, 1)), glow: C[1] }, { col: C[2], f: both(less(f, 1.6), shift(less(f, 2.6 + e * .15), -1.5, 1.8)), glow: C[1] }); }
  /* glints: another place and size in every drawing */
  for (const [x, y, r, a] of { 2: [[-104, 92, 46, 52]], 3: [[116, 84, 62, 38], [-86, -74, 30, 60]], 4: [[-122, 48, 40, 45], [66, -92, 26, 30]], 5: [[40, 116, 34, 55]], 7: [[-70, 84, 20, 40]] }[d] || []) { const f = glint(x, y, r, a, d % 2 ? [1, .5, .7, .4] : [.6, 1, .45, .8]); L.push({ col: C[1], f, glow: C[0] }, { col: C[2], f: less(f, .8), glow: C[1] }); }
  return L; }

/* ---------- the ring of air ---------- */
function crowwring(d) { const R = 150 * L1([.42, .76, .9, .96, .99, 1, 1, 1, 1, 1], d), v = d / 9, L = [];
  const hoop = (r, w, s) => line(along(90, u => { const a = u * TAU, n = Math.sin(a * 2 + s) * .5 + Math.sin(a * 5 + s * 2.3) * .3 + Math.sin(a * 11 + s) * .2; return [Math.cos(a) * r, Math.sin(a) * r, w * (1 - .45 * Math.sin(a) + .5 * n) - Math.max(0, v - .25) * w * (1.35 + 1.5 * n)]; }));
  if (d < 4) L.push({ col: C[1], f: (x, y) => Math.hypot(x, y) - R + 3, see: [.34, .26, .17, .08][d] });
  L.push({ col: C[0], f: hoop(R - 3.5, 4.6, 1), glow: C[0] }, { col: C[2], f: hoop(R - 2.6, 2.6, 1), glow: C[1] }); if (d < 8) L.push({ col: C[1], f: hoop(R * .88, 2.2, 3.4), see: .8 }); return L; }

/* ---------- the burnt spot ---------- */
/* streaks [degrees, from, to, half as wide]: no two alike, most of them short */
const SCORCH = [[12, 20, 84, 9], [31, 20, 58, 7], [58, 20, 70, 11], [83, 20, 104, 7], [104, 20, 56, 9], [139, 20, 74, 12], [166, 20, 62, 7], [188, 20, 112, 8], [214, 20, 60, 10], [236, 20, 78, 7], [262, 20, 54, 10], [287, 20, 92, 9], [305, 20, 60, 6], [333, 20, 72, 12], [350, 20, 50, 7], [19, 92, 108, 2.6], [70, 82, 92, 3.4], [146, 84, 98, 2.8], [224, 74, 92, 3], [318, 82, 104, 2.4], [275, 78, 84, 2.6]];
function crowwburn(d) { const see = .88 * (1 - d / 8) ** .9, S = (w, by) => any([round(-3, 2, 41 + by, { seed: 6, nicks: 4, deep: .18, uneven: .09 }), ...SCORCH.map(([a, r0, r1, h], i) => line(leaf(...at(a * DEG, r0), ...at((a + (i % 3 - 1) * 3) * DEG, r1 + by), h * w, { at: .3, foot: .8 })))]);
  return [{ col: '#5a3608', f: S(1.35, 5), see: see * .45 }, { col: '#170d03', f: S(1, 0), see }]; }

/* ---------- the dust ---------- */
const HEAP = (() => { const g = dice(31), L = [], put = (a, r, h, o, late, end) => L.push({ a: a * DEG, r, h, o, late, end, w: g(0, TAU), seed: L.length + 2 });
  /* heaps of very different size, small lumps before, behind and on top of each, and low ones in between */
  for (const [a, r] of [[14, 15], [47, 22], [83, 13], [112, 19], [150, 24], [188, 17], [211, 27], [231, 15], [247, 18], [268, 24], [301, 31], [335, 20]]) { put(a, r, r * .6, g(-5, 5), g(0, 1), 12 + r * .16 + g(0, 2)); put(a + g(7, 12), r * g(.5, .66), r * .25, g(6, 14), g(.2, 1.3), 10 + g(0, 4)); put(a - g(8, 13), r * g(.38, .6), r * .2, g(-15, -5), g(.2, 1.3), 10 + g(0, 4)); if (r > 20) put(a + g(-5, 5), r * .6, r * 1.45, g(-3, 3), .7, 11 + g(0, 3)); }
  return L; })();
function crowwdust(d, { big }) { const back = !!big, G = HEAP.filter(l => Math.sin(l.a) > 0 === back).map(l => { const e = d - l.late; if (e < 0) return null; const v = clamp((d - 6) / (l.end - 6)); if (v >= 1) return null; const R = 104 * L1([.56, .82, .93, .97, .99, 1, 1.01, 1.02], e) + l.o, k = l.r * (back ? .92 : 1) * L1([.7, 1.02, 1.08, 1.08, 1.05], e), x = Math.cos(l.a) * R, y = Math.sin(l.a) * R * SQ + l.h * .56, f = round(x, y, k, { seed: l.seed, nicks: 2, deep: .1 }); return { x, y, k, f, b: v > 0 ? round(...at(l.w, k * (1.9 - 1.6 * v), x, y), k * (.85 + .6 * v), { seed: l.seed + 40 }) : null }; }).filter(Boolean).sort((a, b) => b.y - a.y);
  /* lit as one wall: the light lies on all of it, only the biggest heaps have some more on top */
  if (!G.length) return []; const f = melt(G.map(o => eat(o.f, o.b)), 5), lit = melt(G.map(o => round(o.x - o.k * .2, o.y + o.k * .36, o.k * .84, { seed: o.r || 3, nicks: 2, deep: .12 })), 6), top = any(G.filter(o => o.k > 22).map(o => round(o.x - o.k * .28, o.y + o.k * .74, o.k * .5, { seed: 7, s: 1.5, rot: .3, nicks: 2, deep: .16 })));
  return [{ col: GRAY[0], f }, { col: GRAY[1], f: both(f, lit) }, { col: GRAY[2], f: both(less(f, 1.5), top) }]; }

/* ---------- the threads ---------- */
const THREADS = [[-34, 96, 3.4, 0, .3], [-9, 148, 4.6, .6, 1.9], [14, 112, 3, 1.4, 3.1], [37, 78, 3.6, .9, 4.4], [25, 54, 2.2, 2.4, 5.2]];
function crowwrise(d) { const L = [], k = d / 21, g = dice(3);
  THREADS.forEach(([x, h, w, late, s], i) => { const e = d - late; if (e < 0) return; const H = h * L1([.3, .62, .82, .92, .97, 1, 1.03, 1.06, 1.09, 1.12, 1.15], e);
    const f = line(soft(Array.from({ length: 7 }, (_, j) => { const u = j / 6; return [x * (1 - u * .25) + Math.sin(u * 6.5 + s - d * .13) * 9 * u + Math.sin(u * 13 + s * 2 - d * .1) * 3 * u, u * H, w * (.35 + .65 * Math.sin(Math.min(1, u * 1.25 + .12) * 3.1)) * (1 + .5 * Math.sin(u * 9 + s)) * (1 - clamp((e - 5) / (13 - i))) - Math.max(0, k - .25 - u * .2) * 2.4]; }), 5));
    /* lit, one after the other they go out */
    const hot = 4 + i * 1.3 - e; L.push({ col: hot > 0 ? C[0] : GRAY[1], f, see: hot > 0 ? 1 : .85, ...(hot > 0 ? { glow: C[0] } : {}) }); if (hot > 0) L.push({ col: hot > 2 ? C[2] : C[1], f: less(f, .9), glow: C[1] }); });
  const B = Array.from({ length: 11 }, (_, i) => { const x = g(-52, 52), h = g(40, 165), t = g(0, 5), r = g(1.6, 3.8), e = d - t, q = Math.floor(e / 2) * 2; if (e < 0 || e > 13) return null; const y = h * (1 - .8 ** (q + 2)); return line(leaf(x * (1 + q * .03), y, x * (1 + q * .035) + Math.sin(i + q) * 3, y + r * 4.5, r * .6 * (1 - e / 14), { at: .5, foot: .3 })); }).filter(Boolean); if (B.length) L.push({ col: C[1], f: any(B), glow: C[0] });
  return L; }
return { crowwball, crowwbang, crowwring, crowwburn, crowwdust, crowwrise }; })();
const { crowwball, crowwbang, crowwring, crowwburn, crowwdust, crowwrise } = Flash;
