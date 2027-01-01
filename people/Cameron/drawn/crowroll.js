'use strict';
/* Crow's E, the dust of her roll. From two clips of Trigun: the dust at a blade that hits the street, which runs round it low and ends in one heavy head, with torn shadows
   (sakugabooru 218967, 29.9 s), and Vash tumbling through sand, with thin arcs of it thrown up over him (188967, 1.3 s).
     crowpush    where she pushes off: thrown back, to the right here. The head is high and heavy
     crowskid    where she lands: lower and longer, it runs ahead of her
     crowwhirl   the arcs over her while she turns, the way of a wheel that rolls to the right. Its middle is at 0, 0
   All stand upright, the street is at y = 0. The game mirrors them */
const CrowRoll = (() => {
const [LIT, DIM] = DUST.pal, { L1, at, DEG, eat } = Crow;
/* the band: [x, y, half as thick], from the thin end that comes round behind her, along the front, up into the head. weak: how soon it is gone there */
const BAND = {
  push: { P: [[-4, 43, 1.5, 3], [-36, 48, 5, 2.4], [-76, 43, 8, 3], [-92, 30, 9, 1.6], [-66, 17, 13, 1.3], [-34, 20, 17, .7], [2, 17, 14, 1.4], [32, 22, 20, .7], [60, 34, 21, 1.1], [78, 58, 24, .5]], heads: [[82, 78, 38, 0], [44, 52, 21, .5], [116, 40, 25, .8], [-42, 30, 17, 1], [60, 112, 17, 1.5]], rise: 2 },
  skid: { P: [[-30, 34, 1.5, 3], [-60, 35, 5, 2.2], [-88, 24, 9, 1.7], [-58, 14, 13, 1.2], [-20, 18, 15, .9], [22, 15, 13, 1.5], [62, 20, 18, .8], [102, 22, 18, 1.1], [126, 36, 18, .6]], heads: [[134, 42, 28, 0], [86, 42, 21, .6], [168, 20, 15, .9], [16, 28, 17, 1], [110, 68, 12, 1.4]], rise: 1.1 } };
const dustOf = k => d => { const q = BAND[k], n = 15, t = d / n, grow = L1([.42, .82, 1, 1.05, 1.08, 1.1, 1.12], d), fat = L1([.75, 1.1, 1.06, 1, .96, .92, .87, .8, .73, .65, .56, .46, .36, .26, .16, .08], d), m = q.P.length - 1;
  const P = soft(q.P.map(([x, y, r, w], i) => [x * grow, y * (.5 + .5 * grow) + q.rise * d * (i / m) ** 2 * 1.2 + t * 7 * Math.sin(i * 1.9), d || (i > 2 && i < 9) ? r * fat - w * Math.max(0, d - 4) * .75 : -1]), 5);
  const H = q.heads.map(([x, y, r, s], i) => { const a = d - s; if (a < 0) return null; const R = r * L1([.5, .86, 1, 1.06, 1.1, 1.13, 1.15, 1.17], a), X = x * grow + 1.2 * d * (x / 90), Y = y * (.45 + .55 * grow) + q.rise * d * 1.25, v = clamp((a - 3.5 + i * .7) / (9 - i)), w = [-2.5, -.5, 2.7, -1.7, .4][i]; if (v >= 1) return null;
    return eat(round(X, Y, R, { seed: i * 2 + (k === 'push' ? 3 : 8), nicks: 3, deep: .11 }), v > 0 ? round(...at(w, R * (2 - 1.75 * v), X, Y), R * (.85 + .76 * v), { seed: i + 15 }) : null); }).filter(Boolean);
  const all = melt([line(P), ...H], d < 9 ? 7 : 3), f = (x, y) => Math.max(all(x, y), -y);
  /* the light comes from above. Its lower edge is torn in tongues of unlike length, all leaning the way the dust goes */
  const T = (k === 'push' ? [[-70, 13, 17], [-22, 26, 30], [18, 12, 15], [46, 34, 36], [88, 22, 20], [122, 15, 14]] : [[-62, 12, 16], [-14, 20, 26], [36, 26, 30], [72, 12, 14], [112, 24, 26], [150, 12, 12]]).map(([x, w, h]) => [x * grow, w, h]);
  const torn = (x, y) => { const s = x - y * .45; let v = 0; for (const [a, w, h] of T) { const u = (s - a) / w; if (u > -.35 && u < 1) v = Math.max(v, h * .5 * (u < 0 ? 1 + u / .35 : (1 - u) ** 1.5)); } return v; };
  const L = [{ col: DIM, f }, { col: LIT, f: (x, y) => { const v = f(x, y); return v > 4 ? v : Math.max(v, all(x + 2, y - 8 * (1 - t * .5)) + 2 + torn(x, y) * clamp(1.25 - t * 2.2)); } }];
  /* crumbs of the street, thrown ahead of the head */
  const B = [[118, 92, 5, 1], [140, 62, 4, 1], [92, 122, 3.6, 2], [-88, 62, 3.4, 1], [158, 84, 3, 2]].map(([x, y, r, s], i) => { const g = d - s; if (g < 0 || g > 7) return null; const e = 1 + .35 * (1 - .75 ** g), X = x * e, Y = (k === 'push' ? y : y * .7) + 3 * g - .9 * g * g; return Y < 1 ? null : poly([0, 1.9, 3.6, 5].map((h, j) => at(h + g * .8 + i, r * (j % 2 ? .7 : 1.2), X, Y))); }).filter(Boolean);
  if (B.length) L.unshift({ col: DIM, f: any(B) }); return L; };
/* arcs: [starts at, how long, radius, half as wide, comes at, tone]. Degrees, with the clock. Each new drawing they are further round, longer first and then eaten from behind */
const ARCS = [[205, 124, 92, 8.5, 0, 0], [176, 84, 73, 5, .4, 1], [238, 92, 108, 4.4, .8, 0], [30, 80, 88, 7, .9, 1], [-20, 62, 106, 4.4, 1.6, 0]];
function crowwhirl(d) { const A = [[], []]; for (const [s, l, r, w, t, tone] of ARCS) { const g = d - t; if (g < 0 || g > 6) continue; const head = s - 42 * g, len = l * L1([.55, 1, .9, .66, .42, .24, .1], g), R = r * (1 + .035 * g); A[tone].push(line(along(16, u => { const h = (head + len * u) * DEG; return [Math.cos(h) * R, Math.sin(h) * R * .94, w * (1 - g * .1) * Math.sin(Math.PI * Math.min(1, .12 + u) ** .6)]; }))); }
  return [[DIM, A[1]], [LIT, A[0]]].filter(q => q[1].length).map(([col, f]) => ({ col, f: any(f) })); }
return { crowpush: dustOf('push'), crowskid: dustOf('skid'), crowwhirl }; })();
const { crowpush, crowskid, crowwhirl } = CrowRoll;
