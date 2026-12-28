/* What an ability leaves on the street where it hits, for abilities whose own drawing does not show how far they reach (public/fx/marks.js plays them, the switch is Hit areas in the testing tools).
   All of them lie flat, start at (0, 0) and go to the right, at their real size. They are part of the ability and not a sign: torn and uneven, never a box, a border or a tile (Cameron turned those down for Clobber).
   The longest points end where the ability ends and the outer ones run along its sides. The dark part is down at once and then only gets fainter, the bright part is eaten away.
     markcats    Roamer Q, a cone 650 long, 11 degrees to each side: the shadow of the pack runs over the street, with the scratches of their claws. After the lights of Wolfwalkers, Cameron's clip for his Q, and the dark cracks of his own W
     markkick    Drunk E, 480 long, 50 to each side: straight streaks of liquor shot along the street, after Kekkai Sensen (sakugabooru 205406, 23.9 to 24.6 s). Yellow, the game puts her color on it (its name in the game is drunkwash)
     markupper   Clobber Q3, 380 long, 100 to each side: fire torn flat along the street, after Ace's fire fist (sakugabooru 283893) and Sarkisov's flame burst (26). big: blue, after his shield broke
     markhay     Clobber E, a cone 300 long, 7 degrees to each side: the same fire as one narrow blade
     markstab    Ike Q, 460 long, 60 to each side: the street slit open in red, hard straight splinters. After the red angular slash in Sarkisov's GIF 17, the same one his dash follows */
const RAD = Math.PI / 180;
/* bites that open and join: [x, y, how large, in which drawing] */
const bites = (B, d, over) => { const L = B.map(([x, y, r, at, s = 2.4], i) => { const k = clamp((d - at) / over); return k > 0 && round(x, y, r * k ** .7, { s, seed: 3 + i }); }).filter(Boolean); return L.length ? any(L) : null; };
const bitten = (f, b) => b ? cut(f, b) : f;
/* a blade along the way: from x0 to x1, y0 to y1 to the side, w half as thick, its fattest place at `at` */
const blade = ([x0, y0, x1, y1, w, at = .55, curl = 0], long = 1) => line(leaf(x0, y0, mix(x0, x1, long), mix(y0, y1, long), w, { at, curl, foot: .12 }));

/* ---------- Roamer Q ---------- */
const PACK = [[-8.7, .955, 25, .015], [-5, 1, 27, -.02], [-1.2, .9, 30, .02], [2.7, .985, 27, -.015], [6, .87, 25, .02], [8.8, .965, 24, -.012]];
const CLAWS = [[-7.6, .3, .62], [-6.4, .36, .7], [-1.8, .22, .46], [-.6, .26, .55], [.6, .3, .5], [4.6, .44, .8], [5.7, .5, .9], [-3, .66, .93], [-4.1, .7, .88], [8, .62, .84]];
function markcats(d) {
  const R = 650, way = Math.min(1, (d + 1.5) * .04 / .55), head = R * (1 - (1 - way) ** 1.45), fade = clamp((d - 14) / 13), L = [];
  const p = (a, r) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
  /* the shadow: one long tongue for each cat, grown together behind */
  const T = PACK.map(([a, r, w, c]) => { const e = Math.min(r * R, head * (.86 + .14 * r)), [x, y] = p(a, e), [x0, y0] = p(a * .8, 46); return line(leaf(x0, y0, x, y, w * (.35 + .65 * e / R), { at: .68, curl: c, foot: .16 })); });
  L.push({ col: '#24123f', f: melt(T, 15), see: .5 * (1 - fade) });
  /* the scratches */
  const S = CLAWS.filter(c => c[2] * R < head).map(([a, r0, r1]) => { const [x0, y0] = p(a, r0 * R), [x1, y1] = p(a * 1.04, r1 * R); return line(leaf(x0, y0, x1, y1, 4.6, { at: .3, curl: .01 })); });
  if (S.length) L.push({ col: '#120823', f: any(S), see: .85 * (1 - fade) });
  /* light along both sides and on the longest tips. It breaks from behind */
  const off = clamp((d - 9) / 11), E = [];
  for (const [s, r0, r1, w, late] of [[-1, .2, .985, 6.5, 0], [1, .3, .965, 6, .12], [-1, .12, .34, 4, .05], [1, .1, .42, 4.4, 0]]) { const k = clamp(off * 1.25 - late), to = Math.min(r1 * R, head); if (k >= 1 || to < r0 * R + 30) continue; const from = mix(r0 * R, to, k * .8), [x0, y0] = p(s * 10.9, from), [x1, y1] = p(s * 10.7, to); E.push(line(leaf(x0, y0, x1, y1, w * (1 - k * .6), { at: .72, curl: s * .012 }))); }
  if (E.length) { L.push({ col: '#8a4dff', f: any(E), glow: '#6d2bff' }); L.push({ col: '#e6d4ff', f: (x, y) => any(E)(x, y) + 2.6 }); }
  return L; }

/* ---------- Drunk E ---------- */
const JETS = [[40, 6, 482, 9, 21, .62], [52, -14, 474, -24, 19, .7], [50, 20, 452, 34, 17, .6], [90, -30, 412, -42, 11, .55], [70, 34, 330, 45, 9, .5], [60, -26, 262, -46, 9, .5], [250, 40, 470, 46, 6.5, .6], [270, -44, 480, -45, 6, .55]];
const FLECKS = [[120, 52, 5], [205, -53, 4], [300, 53, 6], [372, -51, 4], [486, 24, 6], [488, -14, 4.5], [430, 52, 3.6], [150, -50, 3.4]];
/* the liquor runs on along the way: every streak lets go behind, gets thin and ends at its tip, each in its own time */
const running = (J, d, long) => J.map(([x0, y0, x1, y1, w, at], i) => { const k = clamp((d - 3 - [2, 0, 3, 1, 4, 0, 2.5, 1.5][i % 8]) / 13), e = mix(x0, x1, long); return k < 1 && line(leaf(mix(x0, e, k ** 1.3 * .92), mix(y0, y1, k), e, mix(y0, y1, long), w * (1 - k ** 1.6), { at: mix(at, .75, k), foot: .1 })); }).filter(Boolean);
function markkick(d) {
  const long = [.62, 1][d] ?? 1, fade = clamp((d - 14) / 12), L = [], all = melt(JETS.map(j => blade(j, long)), 5), now = running(JETS, d, long);
  /* damp street: a bit wider than the liquor on it, and there until the end */
  L.push({ col: '#3b3033', f: (x, y) => all(x, y) - 4, see: .42 * (1 - fade) });
  if (now.length) { const w = melt(now, 5);
    L.push({ col: '#b45f0c', f: w }); // her colors: shadow, liquor, light
    L.push({ col: '#ffc02a', f: (x, y) => Math.max(w(x, y) + 1.5, w(x - 3, y - 7) + 1) }); }
  const S = running([[120, 12, 400, 19, 4.2, .7], [150, -19, 330, -26, 3, .6], [330, -44.5, 470, -45, 2.4, .6]], d * 1.5, long); if (S.length) L.push({ col: '#fff8d2', f: any(S) });
  if (d > 0) { const D = FLECKS.map(([x, y, r], i) => { const k = 1 - clamp((d - 6 - i % 4 * 2) / 8); return k > 0 && round(x, y, r * k ** .5, { s: 1.9, seed: i + 5 }); }).filter(Boolean); if (D.length) L.push({ col: '#ffc02a', f: any(D) }); }
  return L; }

/* ---------- Clobber ---------- */
const HOT = { burnt: '#40191a', deep: '#c93a16', mid: '#ff8a1f', lit: '#ffe27a', glow: '#ff6a18' }, COLD = { burnt: '#14264d', deep: '#1f4fd6', mid: '#3fa2ff', lit: '#dff6ff', glow: '#2a7cff' }, GOLD = { burnt: '#40281a', deep: '#c9771a', mid: '#ffb52a', lit: '#fff3b0', glow: '#ff9d2c' };
/* fire torn flat: tongues grown together, burnt street under them, and a paler middle that goes first */
function torched(d, C, T, B, { web = 14, gone = 13, dark = .5, rim = 7 } = {}) {
  const long = [.6, 1][d] ?? 1, fade = clamp((d - 13) / 14), L = [], all = melt(T.map(t => blade(t, long)), web), eat = bites(B, d + 1, 8), soon = bites(B, d + 4.5, 8);
  L.push({ col: C.burnt, f: all, see: dark * (1 - fade) });
  if (d >= gone + 5) return L;
  L.push({ col: C.deep, f: bitten((x, y) => all(x, y) + 2, eat), see: .92, glow: C.glow });
  if (d < gone + 1) L.push({ col: C.mid, f: bitten((x, y) => Math.max(all(x, y) + rim, all(x - 6, y - 5) + rim * .6), soon) });
  if (d < 5) L.push({ col: C.lit, f: bitten((x, y) => all(x - 10, y) + rim * [2, 2.3, 2.7, 3.2, 3.8][d], soon) });
  return L; }
const SCOOP = [[14, 0, 384, 14, 34, .5, .03], [20, 14, 352, 62, 30, .5, -.05], [18, -12, 372, -46, 32, .55, .05], [26, 26, 292, 98, 21, .5, -.1], [22, -24, 318, -97, 23, .5, .1], [60, 40, 190, 99, 13, .45, -.1], [70, -44, 205, -99, 12, .45, .1]];
const SCOOPED = [[95, 8, 44, 3], [170, -38, 42, 4], [175, 48, 40, 5], [250, 6, 50, 5.5], [120, -70, 30, 6], [130, 78, 30, 5], [270, 70, 36, 7.5], [262, -76, 40, 8], [330, -30, 44, 8.5], [325, 34, 40, 9], [215, -4, 60, 9], [60, 0, 60, 4], [350, 6, 50, 11.5]];
function markupper(d, { big } = {}) { return torched(d, big ? COLD : HOT, SCOOP, SCOOPED); }
const THRUST = [[20, 0, 303, 2, 17, .62, .01], [40, 5, 288, 28, 10, .66, -.02], [40, -4, 296, -27, 10, .68, .02], [90, 12, 200, 24, 6, .5, -.04], [80, -11, 176, -21, 5.5, .5, .04]];
const THRUSTED = [[80, 3, 18, 4], [130, -8, 20, 5], [180, 10, 22, 6, 2], [215, -10, 22, 7.5, 2], [255, 14, 20, 8.5], [262, -14, 22, 9.5], [160, 0, 26, 8.5, 2], [235, 2, 26, 10, 2], [290, 0, 24, 11.5]];
function markhay(d) { return torched(d, GOLD, THRUST, THRUSTED, { web: 5, rim: 3, dark: .6 }); }

/* ---------- Ike Q ---------- */
/* splinters: from x0, y0 to the point x1, y1, how far they stick out to either side and where. Straight edges only. The long ones on the outside run along both sides of what he hits, the middle one ends where the blade ends */
const SLITS = [[8, 2, 460, 0, 30, .6, 22, .44], [30, 22, 418, 58, 17, .7, 20, .5], [44, -20, 404, -59, 19, .52, 18, .72], [86, 46, 300, 60, 5, .5, 15, .36], [66, -44, 262, -60, 14, .4, 5, .6], [250, 34, 446, 30, 12, .6, 10, .4], [226, -34, 438, -33, 9, .4, 12, .66]];
const SCRAPS = [[128, 34, 15, .1], [205, -40, 18, -.12], [292, 45, 14, .06], [352, -46, 16, -.08], [398, 22, 13, .05], [168, 6, 14, 0], [310, -14, 15, -.04]];
const slit = ([x0, y0, x1, y1, a, at, b, bt], k = 1) => { const p = (t, w) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1; return [x0 + (x1 - x0) * t - (y1 - y0) / l * w, y0 + (y1 - y0) * t + (x1 - x0) / l * w]; }; return poly([p(0, 0), p(at, a * k), p(1, 0), p(bt, -b * k)]); };
function markstab(d) {
  /* it runs out with him: the front of every drawing is a point */
  const head = [170, 330, 460][d] ?? 500, fade = clamp((d - 9) / 12), L = [], reach = s => [s[0], s[1], Math.min(s[2], head), s[2] > head ? mix(s[1], s[3], (head - s[0]) / (s[2] - s[0])) : s[3], ...s.slice(4)], S = SLITS.filter(s => s[0] + 60 < head).map(reach);
  const all = any(S.map(s => slit(s)));
  L.push({ col: '#3a0812', f: all, see: .62 * (1 - fade) });
  /* the red: gets thinner from the edges in and lets go behind first, until only the points are left */
  const red = (late, k0) => S.map((s, i) => { const k = clamp((d - late - i % 3) / 9), from = k ** 1.4 * .85; return k < 1 && slit([mix(s[0], s[2], from), mix(s[1], s[3], from), s[2], s[3], s[4], s[5], s[6], s[7]], (1 - k * .75) * k0); }).filter(Boolean);
  const R = red(3, .84), H = red(1, .42); if (R.length) L.push({ col: '#d3142c', f: any(R), glow: '#c01028' });
  if (H.length) L.push({ col: '#ff5a62', f: any(H) });
  if (d < 4) L.push({ col: '#ffe1dc', f: any(S.slice(0, 3).map(s => slit([mix(s[0], s[2], .3 + d * .12), mix(s[1], s[3], .3 + d * .12), s[2], s[3], s[4], s[5], s[6], s[7]], .2))) });
  /* flakes where the paint was */
  if (d > 3) { const F = SCRAPS.map(([x, y, l, t], i) => { const k = 1 - clamp((d - 5 - i % 4 * 1.5) / 6); return k > 0 && slit([x, y, x + l * (.5 + k), y + l * t, 3.6 * k, .4, 2.4 * k, .6]); }).filter(Boolean); if (F.length) L.push({ col: '#ff5a62', f: any(F) }); }
  return L; }
/* the names in the game: hers starts with drunk, so it gets the color of her liquor */
const drunkwash = markkick;
