'use strict';
/* Jerry's W, the geyser. Cameron's picks from the page of fire and oil clips (2027-01-02), numbers as on that page. It needs kit.js and smokey.js before it: the same fire, soot and oil as the rest of him.
     jwcrack    the warning, flat on the street, 170 wide like the ability. Dark ground breaks into plates, and it opens in a few spots, each at its own time (W2, One Piece Film Z). The cracks reach the edge in the last drawing, which is the moment it goes off. The game picks the drawing
     jwspit     one of those spots spits glowing drops (W2)
     jwlump     just before: heavy dark lumps are pushed up, with fire in the gaps (W4, One Piece Film Z). The game picks the drawing
     jwpillar   the geyser. A small bump, fast to full height, it hangs, then sinks slowly (W6, From Up on Poppy Hill). Tall sheets of fire, brightest in the middle, black rocks ride up in it (W7, One Piece Film Z). White hot arcs out of its foot (W4).
                Its tongues tear off, curl and come apart into scraps (W9, Azur Lane). big: behind people, all of it. small: in front of them, all of it for a tenth of a second, then only what is low
     jwhole     the street is torn open and fire fills the hole, seen from above (W5, Little Witch Academia). Then the fire sinks back in and breaks up (W10, Golden Kamuy). What is left only gets fainter
   Everything that stands has its foot at 0, 0 */
const Geyser = (() => {
const R = 170, SQ = .829, DEG = Math.PI / 180, BLACK = '#0e0c14', less = (f, by) => (x, y) => f(x, y) + by, arc = (a, r) => [Math.cos(a * DEG) * r, Math.sin(a * DEG) * r];
/* a rock with corners. s: seed */
const corners = (x, y, r, a, s) => { const g = dice(s), n = 5 + s % 3; return Array.from({ length: n }, (_, i) => { const b = a + (i + g(-.28, .28)) / n * TAU, l = r * g(.72, 1.12); return [x + Math.cos(b) * l, y + Math.sin(b) * l]; }); }, rock = (...o) => ink(corners(...o));
const stone = (put, x, y, r, a, s, lit = 1) => { const f = rock(x, y, r, a, s); put(SOOT.dark, f); if (r > 6) { put(SOOT.lit, both(less(f, r * .12), (X, Y) => (Y - y) + r * .3 + (X - x) * .3)); if (lit) put(HEAT.red, both(less(f, r * .1), (X, Y) => (Y - y) + r * .62 + (X - x) * .3)); } };
/* a rope of glowing liquid that was thrown: where its head is after e drawings, the rest follows along the same way. Pointed at both ends, with thick and thin places, and it tears where it is thin */
const thrown = ([x, y, vx, vy, len, w, s], e, worn, G) => { const at = t => [x + vx * t, y + vy * t - G * t * t / 2]; return along(16, u => { const t = e - len * (1 - u), [X, Y] = at(Math.max(0, t)), v = (u < .55 ? (u / .55) ** .7 : ((1 - u) / .45) ** .8) * (.85 + .5 * Math.sin(u * 13 + s) * (1 - u * .5)); return [X, Y, t < 0 || Y < y - 22 ? -1 : w * v - worn * w * (1.25 - .75 * u + .5 * Math.sin(u * 17 + s * 2))]; }); };

/* ---------- the plates of the street ---------- */
const PLATES = keep('jw plates', () => { const g = dice(8), P = []; for (let i = 0; P.length < 46 && i < 4000; i++) { const a = g(0, TAU), r = Math.sqrt(g()) * (R + 26), x = Math.cos(a) * r, y = Math.sin(a) * r, near = 21 + 15 * g() + r * .05; if (P.every(p => Math.hypot(p.x - x, p.y - y) > near)) P.push({ x, y, r, v: g() }); } return P; });
/* how far it is to the next crack, and on which plate */
const gapAt = (x, y) => { let p = null, m = 1e9; for (const q of PLATES) { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < m) { m = d; p = q; } } let e = 1e9; for (const q of PLATES) { if (q === p) continue; const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy), d = ((p.x + q.x) / 2 - x) * dx / l + ((p.y + q.y) / 2 - y) * dy / l; if (d < e) e = d; } return [e, p]; };
/* where it opens: [x, y, size, when]. One big one, two medium, the rest small */
const VENTS = [[-14, 8, 58, .3], [78, 48, 40, .05], [-88, -34, 42, .16], [36, -94, 28, .44], [-52, 92, 26, .56], [124, -40, 20, .66], [-138, 34, 18, .76]];
const CRACK = 14;
function jwcrack(d) { const [L, put] = board(), k = (d + 1) / CRACK, reach = (R - 7) * mix(.34, 1, k ** .9) /* inside the line of the team, which shows where it hits */;
  const heat = (x, y) => VENTS.reduce((m, [a, b, r, t]) => { const o = clamp((k - t) / .4); return o ? Math.max(m, o * clamp(1.25 - Math.hypot(x - a, y - b) / (r * (1 + .5 * k)))) : m; }, 0);
  const near = (x, y) => Math.hypot(x, y) + 11 * (1 - k) * Math.sin(Math.atan2(y, x) * 5 + 1) - reach, rim = (x, y) => clamp(-near(x, y) / 34);
  /* plates: dark, no two quite as dark */
  for (const [col, a, b, see] of [['#10131f', -1, .45, .62], ['#1b2032', .45, 2, .62]]) L.push({ col, see, f: (x, y) => { const n = near(x, y); if (n > 12) return n; const [e, p] = gapAt(x, y); return Math.max(n, p.v > a && p.v <= b ? 1.5 - e : 2); } });
  const crack = (by, hotter) => (x, y) => { const n = near(x, y); if (n > 12) return n; const [e] = gapAt(x, y), h = heat(x, y); return Math.max(n, e - rim(x, y) * ((1.6 + 1.8 * k) * (hotter ? clamp(h * 4) : 1) + 12 * h * h) + by); };
  put('#07060b', crack(-1.6, 0)); put(HEAT.red, crack(0, 1), BLAZE); put(HEAT.orange, crack(1.6, 1), BLAZE); put(HEAT.yellow, crack(4.4, 1), BLAZE); if (k > .5) put(HEAT.white, crack(8.6, 1), '#ffb030');
  return L; }

/* ---------- a spot that spits ---------- */
/* [x, y, sideways, up, how long, half as thick, seed]: torn gobs, each another size. No red edge round them, red is only what is thrown last */
const SPIT = [[0, 0, -2.4, 15.5, 3.4, 10, 1], [3, 0, 3.6, 11.5, 2.8, 7, 2], [-4, 0, -5.8, 9.5, 2.6, 5.5, 3.4], [2, 0, 1.2, 19.5, 2.4, 4.2, 5], [5, 0, 7, 7.5, 2, 3.8, 6.1]], LATE = [[-5, 0, -4.2, 13, 2.6, 6, .8], [6, 0, 4.8, 15, 2.2, 4, 4]];
const gob = ([x, y, vx, vy, len, w, s], e, worn) => { const G = 2.3, X = x + vx * e, Y = y + vy * e - G * e * e / 2, a = Math.atan2(vy - G * e, vx), m = w * (1 - .6 * worn), l = Math.max(w * 2.7, Math.hypot(vx, vy - G * e) * len * .62) * (1 - .45 * worn), c = Math.cos(a), q = Math.sin(a), o = k => 1 + .28 * Math.sin(s * 3 + k * 2.1 + e * .9);
  return ink([[.42, -.1], [.16, .95 * o(1)], [-.14, .55 * o(2), .05], [-.3, .9 * o(3)], [-.62, .12, .06], [-1, -.35 * o(4)], [-.5, -.5 * o(5)], [-.12, -1.05 * o(6)]].map(([u, v, h]) => [X + c * u * l - q * v * m, Y + q * u * l + c * v * m, h])); };
function jwspit(d) { const [L, put] = board(), fly = (S, late) => S.map((s, i) => { const e = d + .7 - late - i % 3 * .6; const w = (e - 5 - i % 3 * 1.5) / 6; return e < .3 || w >= 1 ? null : gob(s, e, clamp(w)); }).filter(Boolean), red = fly(LATE, 1.6), P = fly(SPIT, 0), m = along1([.8, 1.1, 1, .8, .55, .3, 0], d);
  if (red.length) put(HEAT.red, any(red), BLAZE); if (m > 0) P.push(ink([[21 * m, -4], [14 * m, 5 * m], [12 * m, 19 * m], [5 * m, 12 * m], [-1, 34 * m], [-7 * m, 16 * m], [-14 * m, 23 * m], [-15 * m, 7 * m], [-25 * m, -3], [-4, -8 * m]]));
  const f = melt(P, 6); put(HEAT.orange, f, BLAZE); put(HEAT.yellow, both(less(f, 1.8), (x, y) => f(x - 1.5, y + 2.5) + 2), BLAZE); if (d < 6) put(HEAT.white, both(less(f, 3.5), (x, y) => f(x - 2, y + 4) + 4.5), '#ffb030'); return L; }

/* ---------- the ground is pushed up ---------- */
const LUMP = [[-4, 0, 50, .1, 11], [48, -8, 33, 1.1, 5], [-54, -4, 37, 2.2, 7], [18, -27, 28, .5, 9], [-27, -28, 24, 3, 4], [72, -24, 15, 2, 8], [-80, -20, 13, .9, 12], [24, 26, 28, 2.7, 3], [-30, 28, 22, 4, 6]];
function jwlump(d) { const [L, put] = board(), k = (d + 1) / 7, O = [...LUMP].sort((a, b) => b[1] - a[1]), up = (x, y) => y + 58 * k ** 1.5 * Math.max(0, 1 - Math.hypot(x, y) / 95), wide = .74 + .14 * k;
  const S = O.map(([x, y, r, a, s], i) => { const X = x * wide * (1 + .1 * k), Y = up(x, y) + (d % 2 ? 2 : -1) * (i % 3 - 1), m = r * (.9 - .1 * k); return { X, Y, m, f: rock(X, Y, m, a + k * .25 * (i % 2 ? 1 : -1), s), raw: poly(corners(X, Y, m, a + k * .25 * (i % 2 ? 1 : -1), s)) }; });
  /* fire only in the gaps between them: a web that the stones leave open */
  const web = melt(S.map(o => o.raw), 20 + 16 * k); put(HEAT.red, less(web, 1), BLAZE); put(HEAT.orange, less(web, 3.4 - k), BLAZE); if (k > .4) put(HEAT.yellow, less(web, 6.2 - 1.6 * k), BLAZE); if (k > .8) put(HEAT.white, less(web, 9), '#ffb030');
  for (const { X, Y, m, f } of S) { put(SOOT.dark, f); put(SOOT.face, both(less(f, m * .08), (p, q) => Y + m * .1 - q + (p - X) * .35)); if (k > .5) put(HEAT.deep, both(less(f, m * .06), (p, q) => q - Y + m * .52 - (p - X) * .2)); }
  return L; }

/* ---------- the geyser ---------- */
/* its height, drawing by drawing: a bump, up, a little too far, it hangs, and it sinks slower than it came */
const TALL = [.13, .42, .84, 1.02, 1.07, 1.08, 1.07, 1.06, 1.04, 1.02, .99, .95, .91, .86, .81, .76, .7, .65, .6, .55, .5, .46, .42, .38];
/* the column: [foot, where its top is, how tall, half as wide, which way the top curls, when it lets go of the street]. One leads, two are close */
const STEM = [[2, 20, 500, 47, 1, 12.5], [-34, -42, 388, 36, -1, 10], [40, 50, 318, 33, 1, 11.5]];
/* dark sheets behind it, wider and torn */
const SHEET = [[-52, -88, 300, 34, -1, 8.5], [58, 92, 420, 27, 1, 9.5], [-20, -58, 452, 26, -1, 10.5], [84, 128, 200, 24, 1, 8], [-86, -126, 168, 22, -1, 9]];
/* tongues that peel off its sides: [side, from what height, how long, how far out, half as wide, when it comes, when it tears off] */
const PEEL = [[-1, 236, 128, 66, 19, 2.6, 9], [1, 176, 150, 84, 23, 2.2, 10], [-1, 96, 112, 70, 21, 1.8, 11.5], [1, 322, 92, 46, 14, 3.2, 8], [1, 64, 78, 58, 15, 2.6, 12.5], [-1, 338, 76, 30, 12, 3.6, 10]];
/* a sheet of fire: as wide at the top as at the foot until near its end, waves run up in it. Once it lets go its foot follows the tip up, and the tip rolls over */
const sheet = ([x, tx, h, w, side, off], d, i) => { const tall = h * along1(TALL, d), e = d - off, from = e > 0 ? clamp(e / 10) ** .85 * .94 : 0, roll = e > 0 ? e * .1 : 0, worn = clamp(e / 11), calm = d < 2 ? .22 : .58;
  return along(30, u => { if (u < from - .02) return [x, 0, -1]; const v = clamp((u - from) / (1 - from)), c = clamp((u - .7) / .3), curl = c * (1.5 + roll * 2.2), turn = tall * (.1 + roll * .1);
    const fat = (v < .2 ? mix(from > 0 ? .1 : .8, 1, (v / .2) ** .7) : v < calm ? 1 : (1 - ((v - calm) / (1 - calm)) ** (d < 2 ? .8 : 1.25))) * (1 + (d > 2 ? .27 : .08) * Math.sin(u * 13 - d * 1.15 + i * 2.3) + (d > 2 ? .12 : 0) * Math.sin(u * 29 - d * 1.9 + i));
    return [mix(x, tx, u ** 1.3) + Math.sin(u * 8 - d * .85 + i * 1.9) * tall * .022 * Math.min(1, u * 2) + side * turn * (1 - Math.cos(curl)) * c, tall * Math.min(u, .7) + Math.sin(curl) * turn * 1.9 * (c > 0 ? 1 : 0), w * (d < 3 ? 1.2 - .1 * d : 1) * fat * (1 - worn * .5) - (e > 0 ? worn * 7 : 0)]; }); };
const peel = ([side, y0, len, out, w, on, off], d, i) => { const e = d - on, q = d - off; if (e < 0) return null; const g = along1([.45, .85, 1.05, 1.1, 1.12, 1.14, 1.15], e), from = q > 0 ? clamp(q / 7) * .95 : 0, k = clamp(d / 3) * (d > 12 ? .92 : 1), x0 = side * 30, Y = y0 * k + 5 * e, roll = .4 + .09 * e;
  return along(20, u => { if (u < from) return [0, 0, -1]; const v = (u - from) / (1 - from), fat = (v < .25 ? mix(from ? .1 : .9, 1, v / .25) : ((1 - v) / .75) ** .8) * (1 + .18 * Math.sin(u * 10 - d + i * 2)); return [x0 + side * out * g * (u ** 1.5 + roll * .45 * Math.sin(u * 3.1) * u), Y + len * g * (u - roll * .62 * u ** 3.2), w * fat - (q > 0 ? q * 1.1 : 0)]; }); };
/* what opens in it: [x, y, size, when, how fast it goes up]. Big, medium, small, drawn out upwards and never round */
const OPEN = [[-26, 84, 27, 10.5, 11], [44, 46, 19, 11, 8], [6, 214, 17, 12, 8], [-44, 176, 11, 9.5, 10], [56, 150, 13, 10, 9], [22, 20, 31, 14, 10], [-42, 14, 20, 13, 8], [26, 312, 10, 12.5, 5], [62, 6, 17, 15, 8], [-20, 286, 8, 11, 6]];
const tear = (x, y, r, i) => ink([[x + r * .9, y - r * .5], [x + r * .75, y + r * .7, .1], [x + r * .3 * (i % 2 ? 1 : -1), y + r * 2.5, .1], [x - r * .7, y + r * .5], [x - r, y - r * .6, -.1], [x + r * .1, y - r * 1.9, -.08]]);
/* streaks of a darker sheet that run up inside: [x, where it starts, how long, half as wide, how fast] */
const STREAK = [[-20, 0, 130, 7, 31], [14, 150, 170, 9, 36], [36, 60, 110, 6, 27], [-38, 210, 120, 6.5, 30], [-4, 290, 90, 5, 34], [24, 330, 120, 6, 29], [-28, 110, 60, 4, 38], [46, 230, 70, 5, 33]];
/* arcs: [x, y, sideways, up, how long, half as thick, seed]. Fat ones low and wide, thin ones high */
const ARCS = [[-22, 4, -15, 15, 5.5, 8.5, 1], [26, 2, 16.5, 12, 5, 7.5, 2.3], [-12, 6, -9.5, 23, 6, 5.6, 4], [16, 6, 10.5, 27, 6.5, 6.2, 5.2], [-28, 0, -19, 8.5, 4, 5.4, 3.1], [30, 0, 20.5, 17, 4.6, 4, .7], [-16, 8, -14, 30, 6, 2.8, 2], [12, 8, 15.5, 33, 6, 2.4, 1.4], [-6, 8, -5.5, 34, 5, 2.6, 5.9], [20, -6, 9, 9, 3.6, 7, 4.4], [-10, -8, -6, 8, 3.2, 5.5, 3.7]];
/* what burns low in front of people: heaps of flames, a big one on the left, a medium one on the right, hardly anything in the middle. [x, y, tall, half as wide, bend, when it lets go] */
const LOW = [[-104, -30, 128, 21, -.2, 12], [-126, -22, 84, 17, -.34, 9], [-84, -40, 92, 20, .16, 10.5], [-62, -47, 50, 14, -.2, 8], [96, -34, 96, 19, .24, 13], [118, -24, 62, 15, .36, 10], [74, -44, 58, 16, -.14, 9], [8, -58, 30, 12, .2, 7], [-146, -8, 46, 12, -.4, 11], [146, -8, 38, 11, .4, 8]];
/* rocks: [x, sideways, up, size, turns, when, seed, in front] */
const ROCKS = [[-10, -2.4, 46, 27, .13, 1, 5, 0], [26, 3, 37, 17, -.2, 1, 7, 0], [-34, -4.5, 32, 14, .24, 1.4, 9, 0], [14, 1.6, 53, 11, -.3, 1.2, 4, 0], [58, 8.5, 25, 9, .3, 1, 3, 1], [-66, -9, 24, 8, -.33, 1.6, 8, 1], [-24, -1.5, 40, 7, .4, 2, 6, 0], [2, 2.6, 29, 13, .2, 3, 10, 0], [34, 4.4, 47, 5.5, .5, 1.3, 12, 0], [-30, -5, 48, 5, .5, 1.1, 13, 0], [22, 2, 21, 6, .4, 3.5, 14, 0]];
/* scraps of the torn tongues: [x, y, size, when, turned, sideways, up] */
const SCRAPS = (() => { const g = dice(61); return Array.from({ length: 24 }, (_, i) => { const y = [350, 260, 190, 400, 130, 90, 300][i % 7] + g(-34, 34), s = i % 2 ? 1 : -1; return [s * g(8, 62 + (420 - y) * .2), y, [22, 7, 13, 5, 10, 4.5, 17, 6][i % 8], 11 + i % 7 * 1.1 + g(0, 2), g(-.7, .7) - s * .4, g(-4, 4), g(5, 11)]; }); })();
function jwpillar(d, { big }) { const [L, put] = board(), all = big || d < 3, air = OPEN.map(([x, y, r, t, v], i) => { const e = d - t; return e < 0 ? null : tear(x, y + v * e, r * along1([.35, .7, 1, 1.2, 1.38, 1.55, 1.7, 1.86, 2, 2.1], e), i); }).filter(Boolean), hole = air.length ? any(air) : null, eat = f => hole ? without(f, hole) : f, full = P => P.filter(p => p && p.some(c => c[2] > .6)).map(line), late = clamp((d - 9) / 9);
  if (!d) { const f = ink([[-122, -14], [-20, -24], [64, -20], [132, -10], [78, 14, .06], [47, 52, .05], [34, 46], [24, 92, .05], [6, 66], [-9, 76], [-16, 58], [-40, 40, .07], [-58, 18, .05]]); put('#f2581a', f, BLAZE); put(HEAT.orange, less(f, 4), BLAZE); put(HEAT.yellow, (x, y) => f(x, y) + 10 + Math.abs(x) * .05, BLAZE); put(HEAT.white, (x, y) => f(x, y) + 17 + Math.abs(x - 4) * .2, '#ffb030'); }
  if (big && d > 0) { const B = full(SHEET.map((t, i) => sheet(t, d, i + 4))); if (B.length) { const f = any(B); put(HEAT.red, f, BLAZE); put('#f2581a', both(f, (x, y) => f(x - Math.sign(x) * 9, y + 14) + 7), BLAZE); } }
  if (all && d) { const S = full(STEM.map((t, i) => sheet(t, d, i))), P = full(PEEL.map((t, i) => peel(t, d, i)));
    if (S.length || P.length) { const F = melt([...S, ...P], 12), E = eat(F), up = (x, y) => Math.max(0, y - 230) / 24, off = (x, y) => (Math.abs(x - y * .03) / 50) ** 2 * 5;
      const streaks = d > 2 ? any(STREAK.map(([x, y, l, w, v], i) => { const Y = ((y + v * d) % 460) - 50; return line(leaf(x + 5 * Math.sin(i + d * .6), Y, x * .8 + 9 * Math.sin(i * 2 - d * .5), Y + l, w, { at: .4, curl: .05 * (i % 2 ? 1 : -1) })); })) : null, dim = (f, by) => streaks ? without(f, streaks, by) : f;
      put(HEAT.orange, E, BLAZE); put(HEAT.yellow, both(E, dim((x, y) => F(x - 2, y + 7) + 6 + 5 * late + up(x, y) + off(x, y), 0)), BLAZE);
      if (d < 18) put(HEAT.white, both(E, dim((x, y) => F(x - 2, y + 10) + (d < 3 ? 15 : 17) + 14 * late + up(x, y) * 1.6 + off(x, y) * 2.2, 3)), '#ffb030'); } }
  if (big) { const S = SCRAPS.map(([x, y, r, t, a, vx, vy], i) => { const e = d - t, k = e / 8; if (e < 0 || k >= 1) return null; const m = r * (1 - k * k), b = a + e * .1 * (i % 2 ? 1 : -1), c = Math.cos(b), s = Math.sin(b), X = x + vx * e * .5, Y = y + vy * e * .7; return ink([[.5, -.7], [.62, .25], [.95, .9], [.15, .6], [-.1, 1.7], [-.45, .5], [-.75, .1], [-.3, -.9]].map(([p, q], j) => { const o = 1 + .25 * Math.sin(i * 3 + j * 2 + d); return [X + (p * c - q * s) * m * o, Y + (p * s + q * c) * m * o]; })); }).filter(Boolean); if (S.length) { const f = any(S); put(d < 16 ? HEAT.orange : HEAT.red, f, BLAZE); if (d < 19) put(d < 16 ? HEAT.yellow : HEAT.orange, (x, y) => f(x - 1, y + 2.5) + 2.4, BLAZE); } }
  for (const [x, vx, vy, r, v, t, s, front] of ROCKS) { const e = d - t; if (e < 0 || !front !== !!big) continue; const Y = 14 + vy * e - 1.75 * e * e, k = clamp((d - 13) / 6), m = r * (1 - k * k); if (Y < -10 || m < 1.5) continue; stone(put, x + vx * e, Y, m, v * e * 2, s, Y < 330); }
  if (!big) { const Q = full(LOW.map(([x, y, h, w, b, off], i) => { const e = d - off, k = e < 0 ? .22 + .16 * (.5 + .5 * Math.sin(d * 1.2 + i * 2.1)) : clamp(.42 + e / 11); return k >= 1 ? null : flameAt([x, y, h, w, b], k, along1([.4, .9, 1.25, 1.2, 1.05, 1], d)); }));
    if (Q.length) { const f = melt(Q, 9); put(HEAT.orange, f, BLAZE); put(HEAT.yellow, (x, y) => f(x, y + 5) + 5 + 3 * late, BLAZE); if (d < 12) put(HEAT.white, (x, y) => f(x, y + 8) + 11 + 4 * late, '#ffb030'); } }
  /* lumps that are thrown apart by it, only at once */
  if (!big && d < 4) for (const [i, [x, y, r, a, s]] of LUMP.entries()) stone(put, x * (1.05 + .42 * d), y + 30 + (26 - r * .2) * d - 5 * d * d, r * [.66, .52, .4, .26][d], a + d * .4 * (i % 2 ? 1 : -1), s);
  if (!big && d > 0) { const A = ARCS.map((s, i) => { const e = d - .4 - i % 3 * .4; return e < 0 ? null : line(thrown(s, e, clamp((e - 5 - i % 4) / 8), 3.4)); }).filter(Boolean); if (A.length) { const f = melt(A, 4), c = clamp((d - 8) / 6); put(HEAT.orange, f, BLAZE); put(HEAT.yellow, less(f, .9 + c * 2), BLAZE); if (c < 1) put(HEAT.white, less(f, 1.7 + c * 4), '#ffb030'); } }
  return L; }

/* ---------- the hole ---------- */
const GONE = PLATES.filter(p => p.r < 104), LEFT = PLATES.filter(p => p.r >= 104);
/* below 0 in the hole: how far to the plates that are still there */
const pit = (x, y) => { const n = Math.hypot(x, y) - 160; if (n > 10) return n; const near = S => { let p = null, m = 1e9; for (const q of S) { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < m) { m = d; p = q; } } return [p, m]; }, [a, da] = near(GONE), [b, db] = near(LEFT), S = da < db ? LEFT : GONE, p = da < db ? a : b; let e = 1e9; for (const q of S) { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy); e = Math.min(e, ((p.x + q.x) / 2 - x) * dx / l + ((p.y + q.y) / 2 - y) * dy / l); } return da < db ? -e : e; };
/* how the fire shoots out over the edge, seen from above: one torn outline, [way, how far out]. Two long ways out, one medium, the rest short, and it turns a little from drawing to drawing */
const BLAST = [[4, .62], [17, .92], [27, .7], [41, .78], [55, .5], [74, .6], [86, .88], [97, .58], [118, .5], [131, .68], [143, .55], [160, .7], [171, .93], [184, .74], [196, .82], [211, .52], [229, .6], [243, .74], [256, .56], [274, .63], [287, .94], [299, .6], [318, .48], [333, .66], [346, .52]];
const blast = (o, by, pull) => ink(BLAST.map(([a, l], i) => [...arc(a + by + 4 * Math.sin(i * 2.7 + by), R * o * (.5 + (l - .5) * pull) * (1 + .07 * Math.sin(i * 5 + by * .7))), .05]));
/* pieces of fire in the hole: [x, y, size, when it is gone] */
const PIECES = (() => { const g = dice(19); return Array.from({ length: 30 }, (_, i) => { const a = i * 2.39996 + .5, r = 96 * Math.sqrt((i + .4) / 30); return [Math.cos(a) * r + g(-5, 5), Math.sin(a) * r + g(-5, 5), [34, 23, 28, 19, 26][i % 5], 16 - r / 96 * 6 + g(-1.6, 1.8), g(0, TAU)]; }); })();
function jwhole(d) { const [L, put] = board(), old = clamp((d - 16) / 8), see = (1 - old) ** .9, lay = (col, f, a = 1) => L.push({ col, f, see: see * a });
  const near = (x, y) => Math.hypot(x, y) - R + 7 + 2 * Math.sin(Math.atan2(y, x) * 5 + 1);
  /* what is left of the plates, with cracks to the edge that go out */
  for (const [col, a, b] of [['#10131f', -1, .45], ['#1b2032', .45, 2]]) lay(col, (x, y) => { const n = near(x, y); if (n > 12) return n; const [e, p] = gapAt(x, y); return Math.max(n, p.v > a && p.v <= b && !GONE.includes(p) ? 1.5 - e : 2); }, .62);
  const w = along1([6.5, 6, 5.4, 4.8, 4.2, 3.7, 3.3, 2.9, 2.5, 2.1, 1.7, 1.3, .9, .5, 0], d), crack = (wide, by) => (x, y) => { const n = near(x, y); if (n > 12) return n; const [e, p] = gapAt(x, y); return Math.max(n, e - (GONE.includes(p) && Math.hypot(x, y) < 88 ? -3 : wide * clamp(-n / 46)) + by); };
  lay('#07060b', crack(3.6, 0)); if (w > .4) { put(HEAT.red, crack(w, 0), BLAZE); put(HEAT.orange, crack(w, 1.5), BLAZE); put(HEAT.yellow, crack(w, 3.4), BLAZE); }
  const H = pit;
  lay('#07060b', less(H, -5)); lay('#2a0d0f', less(H, 4)); if (d < 15) put('#5c1512', less(H, 9 + d * 1.5), d < 11 ? HEAT.deep : undefined);
  /* fire: at first it shoots out over the edge, then it only fills the hole and moves in it */
  if (d < 4) { const o = [.66, .98, 1.03, .88][d], pull = [1.1, 1, 1.05, .9][d]; put('#f2581a', blast(o, d * 5, pull), BLAZE); put(HEAT.orange, blast(o * .9, d * 5 + 2, pull * .9), BLAZE); put(HEAT.yellow, blast(o * .74, d * 5 + 9, pull * 1.15), BLAZE); put(HEAT.white, blast(o * [.52, .5, .36, .2][d], d * 5 + 20, pull * 1.3), '#ffb030'); return L; }
  const P = PIECES.map(([x, y, r, end, s], i) => { const k = (d - 3) / (end - 3); if (k >= 1) return null; const m = r * (1 - .7 * k ** 1.7) * (1 + .12 * Math.sin(s + d * 1.1)), j = Math.sin(d * .9 + s) * 4; return ink(Array.from({ length: 6 }, (_, q) => { const a = s + q / 6 * TAU, l = m * [1.15, .8, 1, .7, 1.2, .85][(q + i) % 6]; return [x + j + Math.cos(a) * l, y + Math.sin(a) * l, -.08]; })); }).filter(Boolean);
  if (P.length) { const f = both(melt(P, Math.max(0, 7 - d * .5)), less(H, 5)), c = (x, y) => Math.hypot(x + 6, y - 4) * .07; put(HEAT.orange, f, BLAZE); put(HEAT.yellow, (x, y) => f(x, y) + 1.5 + c(x, y) + 2.4 * Math.sin(x * .11 + d * 1.3) * Math.sin(y * .1 - d), BLAZE); if (d < 13) put(HEAT.white, (x, y) => f(x, y) + 5 + d * .4 + c(x, y) * 2 + 3 * Math.sin(x * .09 - d * 1.1) * Math.sin(y * .12 + d), '#ffb030'); }
  return L; }
return { jwcrack, jwspit, jwlump, jwpillar, jwhole }; })();
const { jwcrack, jwspit, jwlump, jwpillar, jwhole } = Geyser;
