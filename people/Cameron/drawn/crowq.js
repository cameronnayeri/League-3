'use strict';
/* Crow's Q, the bounce shot, in the language of her basic attack (crow.js). From the two picked clips that were still free (numbers as on the page of gun clips):
     crowqbolt   what flies: a pack of broken plates, each with its own streak (27)
     crowqhit    where it lands: a crown of hard white spikes that stands up out of the street, then a flat gray cloud (27)
     crowqarc    the way it took: a ribbon, fat in its curls and a hair in between, that snaps there (23)
     crowqring   where it leaves for the next one: a ring, fat on one side and nearly gone on the other, and sparks fanned out ahead (23)
   Bolt, arc and ring point to the right and are turned by the game. The crown stands upright, its foot is at 0, 0 */
const CrowQ = (() => {
const { C, INK, GRAY, L1, at, DEG, none, both, less, mouths, eat, tones } = Crow;
/* a plate: [x, y, size, turn]. Five hard corners, never even */
const SHAPE = [[1, .08], [.38, .62], [-.62, .5], [-.95, -.18], [-.1, -.7]];
const plate = ([x, y, r, a], m = 1) => poly(SHAPE.map(([u, v]) => { const c = Math.cos(a), s = Math.sin(a); return [x + (u * c - v * s) * r * m, y + (u * s + v * c) * r * m]; }));
function crowqbolt(d) {
  const g = dice(d * 3 + 2), L = [], S = [[-10, 0, 19, .05], [-42, 13, 14, .5], [-46, -12, 16, -.35], [-80, 2, 13, .9], [-108, 15, 8, .2], [-112, -9, 9.5, -.8], [-142, 4, 6, .4]].map(([x, y, r, a], i) => [x + g(-4, 4), y + g(-3, 3), r, a + d * (i % 2 ? .55 : -.4)]);
  L.push({ col: INK, f: any(S.slice(1, 4).map(([x, y, r], i) => line(leaf(x, y - 4, x - [150, 110, 130][(i + d) % 3], y - 7, r * .55, { at: .2, foot: .5 })))) });
  const tails = S.map(([x, y, r], i) => line(leaf(x + r * .3, y, x - r * [6.5, 8.5, 5, 7.5][(i + d) % 4], y + g(-2, 2), r * .6, { at: .15, foot: .8 })));
  L.push({ col: C[0], f: any([...tails, ...S.map(q => plate(q, 1.22))]), glow: C[0] }, { col: C[1], f: any(S.map(q => plate(q, 1))), glow: C[1] }, { col: C[2], f: any(S.map(([x, y, r, a]) => plate([x + r * .06, y + r * .1, r, a], .74))) });
  return L; }

/* ---------- the crown ---------- */
/* three drawings of the same burst, each with other proportions. [x, height] of a point and the valley after it, left to right */
const CROWN = [
  [[-40, 46], [-26, 24], [-12, 88], [4, 46], [26, 104], [30, 40], [56, 44]],
  [[-66, 50], [-46, 30], [-44, 92], [-22, 62], [2, 178], [14, 78], [40, 128], [40, 52], [72, 74], [56, 26], [84, 30]],
  [[-74, 40], [-48, 32], [-56, 100], [-26, 56], [-18, 128], [0, 84], [26, 196], [30, 84], [62, 110], [54, 42], [92, 54]]];
function crowqhit(d) {
  const L = [], e = d - 2;
  /* the cloud behind: it comes while the light goes */
  if (e >= 0 && e < 11) { const G = [[30, 34, 33, 0], [-16, 26, 24, .5], [58, 20, 21, .9], [20, 74, 19, 1.3], [-40, 14, 13, 1.6]].map(([x, y, r, t], i) => { const a = e - t; if (a < 0) return null; const R = r * L1([.7, 1, 1.07, 1.1, 1.12], a), X = x + 9 * (1 - .75 ** a), Y = y + 1.3 * a, w = [-2.2, -.4, -2.7, -1.2, .3][i], v = clamp((a - 2 + i * .4) / (7 - i * .6)); return { f: round(X, Y, R, { seed: i + 3, nicks: 3, deep: .12 }), b: v > 0 ? round(...at(w, R * (1.95 - 1.65 * v), X, Y), R * (.8 + .64 * v), { seed: i + 11 }) : null }; }).filter(Boolean), B = G.filter(o => o.b).map(o => o.b);
    const f0 = eat(melt(G.map(o => eat(o.f, o.b)), 3), B.length ? less(any(B.slice(0, 3)), 2.5) : null), f = (x, y) => Math.max(f0(x, y), -y); L.push({ col: GRAY[0], f }, { col: GRAY[1], f: both(f, (x, y) => f0(x + 5, y - 7) + 3) }); }
  if (d < 6) { const P = CROWN[Math.min(d, 2)], k = [1, 1, 1, 1.05, 1.08, 1.1][d], crown = (m, b) => ink([[-30 * m, 0], ...P.map(([x, y], i) => [x * m, y * k * m, i % 2 ? b * .5 : b]), [34 * m, 0]]), f = crown(1, .03);
    const b = d > 2 ? mouths([[10, -30, 40, 2, 2, 11], [-92, 52, 30, 2, 13, -3], [106, 92, 34, 2, -12, -6], [-22, 118, 24, 2, 5, -13], [66, 150, 26, 2, -7, -4]], d - .5 + (d - 3) * .35) : null;
    if (d && d < 5) L.push({ col: INK, f: eat(both(shift(crown(1.06, .05), d === 1 ? 12 : -12, -3), (x, y) => -y), b) });
    L.push(...tones(f, b, { lx: 3, ly: -2, a: d > 3 ? 1.6 : 3, z: d > 3 ? 3.6 : 7 }));
    /* cuts of the pen up the inside of the spikes, as in the clip */
    if (d && d < 4) { const N = d === 1 ? [[-34, 22, -38, 66], [-4, 26, 1, 122], [26, 24, 33, 92], [48, 14, 62, 50]] : [[-40, 20, -48, 76], [-10, 30, -14, 96], [14, 34, 24, 146], [42, 22, 54, 82]]; L.push({ col: C[1], f: eat(any(N.map(([x, y, X, Y], i) => line(leaf(x, y, X, Y, 2.6 - i % 2, { at: .4, curl: .03 })))), b) }); } }
  /* chips thrown up, falling again */
  const D = [[-52, 88, 7, 1], [44, 118, 9, 1], [78, 70, 6, 2], [4, 168, 7, 2], [-74, 48, 5, 2], [30, 150, 5, 3]].map(([x, y, r, t], i) => { const g = d - t; if (g < 0 || g > 7) return none; const s = 1 + .5 * (1 - .74 ** g); return plate([x * s, y * (1 + .22 * (1 - .7 ** g)) - .8 * g ** 1.7, r * (1 - g / 9), i + g * .7]); });
  L.push({ col: C[1], f: any(D), glow: C[0] }); return L; }

/* ---------- the way it took, 500 long like crowtrail ---------- */
const CURL = [[-250, 0, 1.5], [-204, 7, 1.5], [-166, 22, 5], [-138, 21, 8], [-132, 2, 6.5], [-150, -19, 5], [-136, -32, 4.5], [-100, -20, 1.8], [-40, 6, 1.3], [-4, 20, 4], [30, 30, 7], [46, 12, 9], [22, -10, 7], [26, -33, 5.5], [60, -30, 3], [104, -6, 1.3], [150, 8, 2], [178, 20, 5.5], [190, 4, 6], [180, -14, 4], [206, -12, 1.5], [250, 0, 1]];
function crowqarc(d) {
  if (!d) return tones(line(leaf(-250, 0, 250, 0, 8, { at: .7, foot: .3 })), null, { a: 1.4, z: 3 });
  const k = (d - 1) / 8, open = [0, .7, 1, 1.1, 1.17, 1.22, 1.26, 1.29, 1.31, 1.33][d], P = soft(CURL.map(([x, y, r], i) => [x + k * 7 * Math.sin(i * 2.1), y * open + k * 10 * Math.sin(i * 1.3 + .5), r]), 6);
  const of = (m, by, dy = 0) => line(P.map(([x, y, r]) => [x, y + dy, r * m * (1 - k ** 1.6 * .75) - by - k * 4.2])), L = [];
  if (d < 6) L.push({ col: INK, f: of(1, .6, -6) });
  L.push({ col: C[0], f: of(1.1, -1.1), glow: C[0] }, { col: C[1], f: of(1, .2), glow: C[1] }); if (d < 7) L.push({ col: C[2], f: of(.86, .9) });
  return L; }

/* ---------- leaving for the next one ---------- */
function crowqring(d) {
  const L = [], R = [24, 60, 84, 96, 103, 107, 110][d], k = d / 7;
  /* the ring: the inner circle sits off centre, and bites from the inside take the thin side first */
  const w = [13, 17, 13, 10, 7.5, 5, 3][d], off = w * .72, a = -.7, ring = both(round(0, 0, R, { seed: 3, nicks: 0, uneven: .015 }), (() => { const q = round(Math.cos(a) * -off, Math.sin(a) * -off, R - w, { seed: 5, nicks: 3, deep: .05, uneven: .02 }); return (x, y) => -q(x, y); })());
  const b = d > 1 ? any([[150, 30], [88, 18], [215, 16], [20, 12]].slice(0, d).map(([h, r], i) => round(...at(h * DEG, R), r * (.7 + .22 * (d - i)), { seed: i + 2 }))) : null;
  if (d < 5) L.push({ col: INK, f: eat(shift(ring, -5, -4), b) }); L.push(...tones(ring, b, { lx: -1.2, ly: 1.2, a: 1, z: 2.4 }));
  /* the sparks: long at once, then torn to dashes from behind */
  const S = [[3, 176, 6], [-17, 148, 4], [21, 138, 4.6], [-34, 96, 3], [41, 104, 3.2]].map(([h, l, r], i) => { const g = d - .4 * i; if (g < 0) return none; const e = L1([.5, 1, 1.1, 1.17, 1.22, 1.26, 1.28], g), r0 = Math.max(Math.min(R + 7, l * e * .8), mix(14, l * e * .93, clamp((g - 1) / 5) ** .7)), A = h * DEG; return line(leaf(...at(A, r0), ...at(A + .05 * (i % 2 ? -1 : 1), l * e), r * (1 - g * .11), { at: .6 })); });
  L.push({ col: C[0], f: any(S), glow: C[0] }, { col: C[2], f: less(any(S), 1.5), glow: C[1] });
  return L; }
return { crowqbolt, crowqhit, crowqarc, crowqring }; })();
const { crowqbolt, crowqhit, crowqarc, crowqring } = CrowQ;
