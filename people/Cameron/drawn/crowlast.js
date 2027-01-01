'use strict';
/* Crow's R, the last bullet. Cameron's picks from the page of clips (2027-01-01), numbers as on that page:
     crowcurl     ribbons of smoke that pour off the special round while it tumbles over her gun (R2). The round is a body in the room, in public/fx/crow-r.js
     crowsnap     the breech snaps shut on it (R1): two jaws of light that bite together
     crowring     the warning: a ring with lightning on it comes up in front of the muzzle and slides back over the barrel (R10, R18). It is a circle round the barrel, so it is narrow along it
     crowclose, crowband   the ring of the revolver: no lightning, around the middle of the gun (Cameron, 2027-01-01)
     crowhold     the ring that stays at the muzzle and crackles as long as the shot is ready (R18)
     crowboom     the shot: one picture in ink only, then a wide torn fan with rings inside each other (R18, R22)
     crowslug     the bullet: wide and torn, with a bright core (R22)
     crowlane     the way it took: a line that swells in the middle, strands that curl off it, black spindles beside it (R28)
     crowhoop     a ring it pushes open on the way (R22)
     crowpierce   right through: an uneven cross of light (R32), a torn ring with teeth that opens round the hole, and what flies out at the back (R30)
     crowfell     a kill: long thin spikes in front of a pale round light, then everything breaks into black plates, a few huge and many small (R35)
     crowarc      her second roll, the one that goes straight to the last bullet: sparks that jump off her body in hard corners, fat in one bend and a thread in the next (23 on the page of gun clips, R18)
     crowlive     what the second roll leaves over the street: one long crooked strand that breaks into dashes, with a small loose curl beside it (R18)
   All but crowcurl and crowfell point to the right, the game turns them */
const Last = (() => {
const { INK, C, GRAY, L1, at, DEG, none, both, less, mouths, eat, tones, star } = Crow;
/* a ring as a line whose width w(a) changes all the way round. Below 0 it is open there */
const hoop = (rx, ry, w, { x = 0, y = 0, lean = 0, n = 56, from = 0, to = 360 } = {}) => line(along(n, u => { const a = mix(from, to, u) * DEG, X = Math.cos(a) * rx, Y = Math.sin(a) * ry, c = Math.cos(lean), q = Math.sin(lean); return [x + X * c - Y * q, y + X * q + Y * c, w(a / DEG)]; }));
/* how near two angles are, 1 at the same spot, 0 further off than `wide` */
const close = (a, b, wide) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return Math.max(0, 1 - d / wide); };
/* lightning: few corners, a long step and then a short one */
const bolt = (x0, y0, x1, y1, w, seed, wild = .2) => { const g = dice(seed), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, T = [0, .17, .42, .55, .83, 1]; let side = g() < .5 ? -1 : 1; return line(T.map((t, i) => { const o = i && i < 5 ? side * l * wild * g(.45, 1) : 0; side = -side; return [mix(x0, x1, t) + nx * o, mix(y0, y1, t) + ny * o, Math.max(.4, w * [.7, 1, .8, .9, .5, .05][i])]; })); };
const light = (f, { mid = 1.3, hot = 3, ink = null } = {}) => [...(ink ? [{ col: INK, f: ink }] : []), { col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, mid), glow: C[1] }, { col: C[2], f: less(f, hot), glow: C[1] }];
/* a flat plate with corners */
const plate = (x, y, r, turnBy, seed) => { const g = dice(seed), n = 4 + Math.floor(g() * 2), s = g(.45, .8); return ink(Array.from({ length: n }, (_, i) => { const a = (i + g(-.28, .28)) / n * TAU, k = r * g(.7, 1.12), X = Math.cos(a) * k, Y = Math.sin(a) * k * s; return [x + X * Math.cos(turnBy) - Y * Math.sin(turnBy), y + X * Math.sin(turnBy) + Y * Math.cos(turnBy)]; })); };

/* ---------- loading ---------- */
function crowcurl(d) {
  const RIB = [ /* points and the widest spot of each, when it starts, which way it drifts */
    { P: [[0, 0], [-16, 10], [-40, 2], [-58, 22], [-46, 44], [-68, 64], [-104, 60]], w: 13, t: 0, v: [-2.2, 1.2] },
    { P: [[2, 2], [14, 20], [4, 44], [22, 62], [50, 58], [60, 84]], w: 7.5, t: 1, v: [1.4, 2] },
    { P: [[0, -2], [20, -12], [46, -2], [66, -18], [60, -38], [86, -52]], w: 5, t: 1.4, v: [2, -.6] },
    { P: [[-2, 0], [-22, -14], [-28, -34], [-54, -42]], w: 3.6, t: 1.8, v: [-1.4, -1] }];
  const R = RIB.map((q, i) => { const e = d - q.t; if (e < 0) return none; const P = soft(q.P.map(([x, y, ], j) => [x + q.v[0] * e * j * .28 + Math.sin(j * 1.7 + d * .22 + i) * j * .7, y + q.v[1] * e * j * .28, 1]), 7), n = P.length - 1, k = e / (13 - q.t);
    return line(P.map(([x, y], j) => { const u = j / n, born = clamp(e / 2.6 * 1.25 - u * .8), body = Math.sin(Math.min(1, u * 1.25 + .1) * Math.PI) ** .7 * (.62 + .38 * Math.sin(u * 11 + i * 2)); return [x, y, born <= 0 ? -1 : q.w * body * (1 - k ** 2) - Math.max(0, k - .3) * 9 * (1 - u) - Math.max(0, k - .4) * 4.5 * (1 + Math.sin(u * 17 + i))]; })); });
  const f = any(R); return [{ col: GRAY[0], f }, { col: GRAY[1], f: both(f, (x, y) => f(x - 1.6, y + 2.2) + 1) }, ...(d < 9 ? [{ col: C[1], f: both(R[0], (x, y) => f(x + 1.5, y - 3.5) + 1.2), glow: C[0] }] : [])]; }
function crowsnap(d) {
  const gap = [26, 5, 0, 0, 0, 0, 0, 0][d], far = L1([.55, 1, 1.14, 1.2, 1.24, 1.27, 1.29], d), L = [];
  /* two jaws, the upper one longer. They meet and become one hard sliver */
  const jaw = (s, k, x) => ink([[x - 52 * k * far, s * (gap + 1)], [x - 14 * k, s * (gap + 17 * k)], [x + 8 * k, s * (gap + 34 * k * far)], [x + 20 * k, s * (gap + 12 * k)], [x + 66 * k * far, s * (gap - 1)], [x, s * (gap - 3)]].map(([x, y]) => s > 0 ? [x, y] : [x, y]));
  const m = d > 2 ? mouths([[-8, 12, 15, 3, 3, 4], [30, -12, 14, 3, -4, -2], [-40, -3, 8, 4, 6, 1], [52, 5, 8, 5, -5, 0]], d) : null, f = eat(any([jaw(1, 1, 0), jaw(-1, .68, 9)]), m);
  if (d < 7) L.push(...(d === 1 ? [{ col: INK, f: any([jaw(1, 1.16, -7), jaw(-1, .95, 1)]) }] : []), { col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, 1.5), glow: C[1] }, ...(d < 5 ? [{ col: C[2], f: less(f, 3.6), glow: C[1] }] : []));
  const S = [[118, 46, 24, 3.4, 1], [64, 54, 15, 2.6, 2], [236, 40, 18, 2.8, 1], [305, 50, 10, 2.2, 2]].map(([a, r, l, w, t]) => { const e = d - t; if (e < 0 || e > 5) return none; const R = r + 24 * (1 - .65 ** e); return line(leaf(...at(a * DEG, R), ...at((a + 7) * DEG, R + l * (1 - e * .1)), w * (1 - e / 6), { at: .3 })); });
  L.push({ col: C[1], f: any(S), glow: C[0] }); return L; }

/* ---------- ready ---------- */
function crowring(d) {
  const r = L1([20, 44, 64, 72, 74, 74, 72, 69, 66, 64, 63, 62, 62], d), k = clamp((d - 7) / 5.5), OPEN = [[205, 46, .9], [20, 34, 1.3], [118, 30, 1.1], [290, 26, .8]];
  const w = (fat, lag) => a => { let v = fat * (.2 + 1.35 * close(a, 70, 140) ** 1.4 + .5 * close(a, 236, 60)) * (d < 2 ? .7 : 1) - 1.6 * close(a, 12, 40) * 1.5; for (const [p, s, h] of OPEN) v -= close(a, p, s + 70 * k) * h * (k * 11 + (d > 3 ? .8 : 0)) * lag; return v * (1 - .35 * k); };
  const f = hoop(r * .4, r, w(6.4, 1), { lean: -.06 }), L = [];
  if (d > 1 && d < 10) L.push({ col: INK, f: hoop(r * .44 + 1, r * 1.03, a => w(6, 1.2)(a) * (.35 + .9 * close(a, 190, 130)), { x: -6, lean: -.02 }) });
  const Z = []; if (d > 1 && d < 10) for (const [i, [a, l]] of [[75, 42], [262, 34], [160, 24], [318, 28]].entries()) { if ((d + i * 2) % 5 > 2) continue; const A = (a + ((d * 37 + i * 50) % 40) - 20) * DEG, x = Math.cos(A) * r * .4, y = Math.sin(A) * r; Z.push(bolt(x, y, x + Math.cos(A + .5) * l * .9, y + Math.sin(A + .5) * l, 3.4 - i * .4, d * 3 + i, .28)); }
  L.push(...light(Z.length ? any([f, ...Z]) : f, { mid: 1.1, hot: d < 9 ? 2.5 : 9 })); return L; }
function crowhold(d) {
  const g = dice(d + 21), a0 = d * 47, r = 21 + [0, 1.5, -1, 1, 0, 2, -.5, .6][d], f = hoop(r * .46, r, a => 3.6 * (.55 + .6 * close(a, 95, 120)) - 5.4 * close(a, a0, 38) - 4.4 * close(a, a0 + 150, 26), { lean: -.06, n: 40 }), Z = [];
  const A = (a0 * 1.9 + 40) * DEG, B = (a0 * 2.7 + 190) * DEG;
  Z.push(bolt(Math.cos(A) * r * .46, Math.sin(A) * r, Math.cos(A + .6) * (r + 21), Math.sin(A + .6) * (r + 21), 2.9, d + 2, .3)); if (d % 3) Z.push(bolt(Math.cos(B) * r * .46, Math.sin(B) * r, Math.cos(B - .7) * (r + 11), Math.sin(B - .7) * (r + 11), 2.1, d + 31, .3));
  if (d % 4 === 1) Z.push(bolt(-4, 4, -58 - g(0, 16), 9, 2.5, d + 5, .12)); // now and then one runs back along the barrel
  return light(any([f, ...Z]), { mid: .9, hot: 2 }); }

/* the same two for the revolver, without lightning: a ring that closes around the middle of the gun, and then goes round it. The thick part runs once round in eight drawings */
const band = (r, a0, fat) => hoop(r * .46, r, a => fat * (.5 + .75 * close(a, a0, 130)) - fat * 1.5 * close(a, a0 + 180, 34), { lean: -.06, n: 56 });
function crowclose(d) { const r = L1([66, 62, 52, 40, 31, 26, 24, 23, 22, 22, 22], d), f = band(r, d * 45, [2, 4.6, 5.6, 5.4, 5, 4.6, 4.3, 4.1, 4, 4, 4][d]), L = d > 0 && d < 5 ? [{ col: INK, f: band(r * 1.1, d * 45 - 30, 3.6) }] : []; return [...L, ...light(f, { mid: .9, hot: 2 })]; }
function crowband(d) { return light(band(22, d * 45, 4), { mid: .9, hot: 2 }); }

/* ---------- the shot ---------- */
/* the fan: [degrees, how far], a point and the valley after it, in turn */
const FAN = [[-3, 300], [7, 172], [13, 196], [18, 118], [33, 214], [47, 84], [58, 96], [72, 40], [112, 54], [170, 26], [236, 44], [284, 36], [301, 74], [312, 62], [327, 236], [341, 128], [347, 152], [352, 140]];
/* black gouges torn round the muzzle: [degrees, from, to, half as wide] */
const GOUGE = [[24, 62, 250, 17], [-31, 54, 214, 13], [63, 48, 168, 15], [-72, 42, 138, 10], [104, 40, 118, 9], [151, 44, 150, 12], [-128, 40, 112, 8], [194, 46, 92, 6], [6, 120, 292, 8]];
function crowboom(d) {
  const L = [];
  if (!d) { /* one picture in ink. What is white is the crack in the middle and the cuts between */
    const G = GOUGE.map(([a, r0, r1, w]) => line(leaf(...at(a * DEG, r0 * .35), ...at((a + 4) * DEG, r1), w * 1.25, { at: .28, foot: .5 }))), m = star([[1, 236], [10, 40], [48, 84], [100, 20], [128, 66], [180, 18], [230, 58], [276, 22], [318, 110], [350, 42]], 1, .05);
    return [{ col: INK, f: melt([...G, round(8, 0, 50, { seed: 5, deep: .3, nicks: 4 })], 7) }, { col: C[0], f: less(m, -2.5), glow: C[0] }, { col: C[2], f: m, glow: C[1] }]; }
  const e = d - 1, b = e > 1 ? mouths([[-62, 14, 42, 1.1, 25, 1], [52, 112, 34, 1.4, 9, -15], [88, -92, 32, 1.7, 2, 15], [168, 34, 13, 2.2, -8, -4], [232, -52, 17, 2.6, -14, 5]], e) : null;
  if (e < 6) { const f = star(FAN, e ? 1 : .86, .03);
    if (e < 4) L.push({ col: INK, f: eat(star(FAN, e ? 1.02 : 1.12, .05, e ? -9 : 7), e > 1 ? mouths([[-62, 14, 48, 1, 30, 1], [52, 112, 40, 1, 11, -18], [88, -92, 38, 1, 3, 18]], e) : null) });
    L.push(...tones(f, b, e > 3 ? { a: 1.6, z: 5, lx: -2, ly: 2 } : { lx: -5, ly: 6, a: 2.4, z: 7 })); }
  /* rings inside each other, open toward her. They come off the muzzle one after the other, and every one is thick on another side */
  for (const [i, [x, r, w, t, p]] of [[22, 50, 6, 0, 70], [92, 104, 11, 1, 300], [188, 66, 5.4, 2, 50]].entries()) { const q = e - t; if (q < 0 || q > 6) continue; const R = r * L1([.62, .94, 1.05, 1.11, 1.15, 1.18, 1.2], q), k = clamp((q - 2) / 4), X = x + 20 * (1 - .7 ** q);
    const f = hoop(R * .36, R, a => w * (.34 + .8 * close(a, p, 110)) * (1 - .4 * k) - close(a, p + 160, 60 + 95 * k) * (5 + 9 * k) - close(a, p + 40, 26) * 12 * k, { x: X, lean: -.05 + i * .06 }); L.push(...(e < 6 ? [{ col: INK, f: less(f, -2.6) }] : []), { col: C[1], f, glow: C[0] }, { col: C[2], f: less(f, 2.6), glow: C[1] }); }
  const S = [[14, 236, 52, 7, 1], [-21, 206, 40, 6, 1], [38, 168, 30, 5, 2], [-44, 132, 24, 4.4, 2], [3, 268, 26, 4, 2], [70, 104, 20, 3.6, 2], [170, 62, 30, 4, 1]].map(([a, r, l, w, t], i) => { const q = e - t; if (q < 0 || q > 5) return none; const R = r + 62 * (1 - .72 ** q), h = (a + (i % 2 ? 7 : -5)) * DEG, p = at(a * DEG, R); return line(leaf(...p, p[0] + Math.cos(h) * l * (1 - q * .07), p[1] + Math.sin(h) * l * (1 - q * .07), w * (1 - q / 6.5), { at: .38, foot: .15 })); });
  const f = any(S); L.push({ col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, 1.2), glow: C[1] }); return L; }

function crowslug(d) {
  const s = [0, 1, -1, .5][d], g = dice(d + 11), T = [330, 292, 352, 310][d], v = (x, y) => [x + g(-9, 9), y + g(-2, 2)], L = [];
  const f = ink([[34, 0, -.05], [10, 15, .01], [-34, 17 + s], v(-74, 21), v(-60, 12), v(-132, 17), v(-112, 8), [-T, 5 * s, 0], v(-150, -6), v(-172, -13), v(-96, -11), v(-112, -20), [-40, -16 + s], [8, -15, -.05]]);
  L.push({ col: INK, f: any([ink([[20, 2], [-40, 23], v(-120, 29), v(-100, 18), v(-206, 21), [-90, 2], v(-226, -18), v(-118, -18), v(-142, -28), [-40, -22]])]) }, { col: C[0], f, glow: C[0] },
    { col: C[1], f: ink([[32, 0, -.05], [9, 12.5, .01], v(-50, 13), v(-118, 10), v(-96, 5), [-T * .72, 3 * s, 0], v(-120, -4), v(-76, -9), [6, -11, -.05]]), glow: C[1] }, { col: C[2], f: ink([[32, 0, -.05], [8, 10, .01], [-46, 7 + s], [-T * .5, 2 * s, 0], [-40, -4.5], [6, -7.5, -.05]]), glow: C[1] });
  const S = [[-T * .8, 15, 44, 3.4], [-T - 16, -3, 30, 3], [-190, -25, 36, 3]].map(([x, y, l, w]) => line(leaf(x + g(0, 20), y, x - l, y + g(-2, 2), w, { at: .3 }))); L.push({ col: C[1], f: any(S), glow: C[0] }); return L; }

const WAY = 500;
function crowlane(d) {
  const k = Math.min(1, d / 10.5), THIN = [[.05, 1.3], [.16, 1], [.29, 1.5], [.36, .8], [.52, 1], [.66, 1.5], [.74, .8], [.87, 1.1], [.96, 1.4]], X = u => (u - .5) * WAY;
  const core = (w, y, late) => line(along(80, u => { const hurt = THIN.reduce((m, [p, v]) => Math.max(m, v * Math.exp(-(((u - p) / (.014 + .06 * k * v)) ** 2))), 0), swell = .3 + .85 * Math.exp(-(((u - .54) / .25) ** 2)) + .12 * Math.sin(u * 31); return [X(u), y + k * (11 * Math.sin(u * 6 + .8) + 9), w * swell * (1 - k ** 1.5) * Math.min(1, u * 16, (1 - u) * 16) - (d > 1 ? hurt * (1 + 11 * k) : 0) - Math.max(0, k - .55) * 7 - late]; }));
  const a = core(12.5, 0, 0), L = [];
  /* black spindles beside the line, each alone */
  if (d < 9) L.push({ col: INK, f: any([[.13, 17, 62, 5.4, 0], [.33, -21, 92, 7, 0], [.58, 25, 74, 6.2, 1], [.74, -18, 50, 4.4, 1], [.88, 14, 36, 3.6, 0]].map(([u, y, l, w, t]) => { const q = d - t; if (q < 0) return none; const v = clamp(q / 7.5), S = y > 0 ? 1 : -1; return line(leaf(X(u) - l / 2 * (1 - v * .3) - q * 2, y + S * q * 1.7, X(u) + l / 2 * (1 - v * .5), y + S * q * 2.6, w * (1 - v * .9), { at: .55, foot: .1 })); })) });
  /* strands that come off the line and bend back toward her, like a fountain lying down. The longest at the far end */
  const S = [[.97, 1, 176, 92, 5.6, 0], [.93, -1, 128, 58, 4.4, .6], [.7, 1, 98, 42, 3.6, 1], [.62, -1, 140, 78, 4.8, .8], [.36, 1, 84, 50, 3.2, 1.6], [.27, -1, 62, 26, 2.8, 2]].map(([u, s, l, h, w, t], i) => { const q = d - t; if (q < 0) return none; const g = L1([.35, .74, .94, 1.03, 1.08, 1.12, 1.15, 1.17, 1.19], q), v = clamp((q - 1.5) / (7.5 - i * .5)); if (v > .86) return none;
    const P = bend(X(u), 0, X(u) - l * .2 * g, s * h * 1.25 * g, X(u) - l * g, s * h * (.8 + .25 * v) * g, () => 1, 20), n = P.length - 1; return line(P.map(([x, y], j) => { const z = j / n; return [x, y, z < v * .95 ? -1 : w * Math.sin(Math.min(1, (z - v * .95) / (1 - v * .95) * .9 + .1) * Math.PI) ** .6 * (1 - v * .5)]; })); });
  const f = any([a, ...S]); L.push({ col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, 1.3), glow: C[1] }); if (d < 6) L.push({ col: C[2], f: less(f, 3 + d * .5), glow: C[1] }); return L; }

function crowhoop(d) {
  const r = L1([26, 62, 82, 91, 96, 99, 101, 102, 103], d), k = clamp((d - 1) / 7), w = a => 11 * (.22 + .95 * close(a, 64, 120) ** 1.2 + .25 * close(a, 230, 60)) * (1 - .5 * k) - close(a, 318, 50 + 90 * k) * (4 + 11 * k) - close(a, 150, 30 + 60 * k) * (1 + 12 * k) - close(a, 75, 14 + 20 * k) * 14 * Math.max(0, k - .3);
  const f = hoop(r * .34, r, w, { lean: .09 }); return [...(d < 6 ? [{ col: INK, f: hoop(r * .36, r * 1.04, a => w(a) * .9 + .6, { x: -8, lean: .05 }) }] : []), { col: C[0], f, glow: C[0] }, { col: C[1], f: less(f, 1.3), glow: C[1] }, ...(d < 5 ? [{ col: C[2], f: less(f, 3.4), glow: C[1] }] : [])]; }

/* ---------- the hit ---------- */
function crowpierce(d) {
  const L = [];
  /* what flies out at the back: a narrow cone of spikes that empties from its foot */
  const OUT = [[2, 292, 17, 0], [-15, 216, 13, 0], [17, 186, 11, .4], [-31, 142, 8, .7], [33, 120, 7, .8], [8, 236, 7, 1], [-7, 248, 6, 1.2]].map(([a, l, w, t], i) => { const q = d - t; if (q < 0) return none; const v = clamp((q - 1.6) / (7.5 - i * .35)); if (v >= 1) return none; const r1 = l * L1([.62, 1, 1.09, 1.14, 1.18, 1.21], q), r0 = mix(12, r1 * .96, v ** .75); return line(leaf(...at(a * DEG, r0), ...at((a * 1.06) * DEG, r1), w * (1 - v * .6), { at: mix(.3, .55, v), foot: v ? .1 : .6 })); });
  if (d < 5) L.push({ col: INK, f: any([[10, 236, 20], [-23, 186, 15], [-4, 200, 16], [27, 140, 10]].map(([a, l, w]) => { const v = clamp((d - 1) / 4); return line(leaf(...at(a * DEG, mix(10, l, v ** .8)), ...at(a * DEG, l * L1([.7, 1.04, 1.1, 1.14], d)), w * (1 - v * .5), { at: .35, foot: .5 })); })) });
  const o = any(OUT); L.push({ col: C[0], f: o, glow: C[0] }, { col: C[1], f: less(o, 1.8), glow: C[1] }); if (d < 6) L.push({ col: C[2], f: less(o, 4.6), glow: C[1] });
  /* the hole: a torn ring with teeth, ink with a blue edge inside. It opens, gets thin and breaks into slivers */
  const e = d - 1; if (e >= 0 && e < 9) { const k = L1([.5, .84, 1, 1.06, 1.1, 1.13, 1.15, 1.16, 1.17], e), v = clamp((e - 2) / 6), X = 14 + e * 2.5;
    const shape = (Q, s, b) => ink(Q.map(([a, r], i) => { const p = at(a * DEG, r * k * s); return [X + p[0] * .5, p[1], i % 2 ? b : b * .5]; }));
    const out = shape([[8, 104], [24, 84], [41, 146], [56, 90], [79, 108], [95, 92], [112, 158], [127, 88], [158, 118], [176, 82], [204, 128], [219, 86], [243, 102], [258, 84], [283, 150], [297, 88], [322, 116], [344, 84]], 1, .05), hole = shape([[0, 72], [33, 54], [61, 78], [98, 62], [130, 74], [170, 56], [207, 76], [240, 58], [276, 74], [318, 58]], .82 + .42 * v, .02);
    const m = e > 2 ? mouths([[X + 52, 64, 22, 2.6, -3, -6], [X - 46, 84, 26, 3, 3, -4], [X - 58, -44, 22, 3.4, 5, 3], [X + 40, -88, 24, 2.8, -2, 7], [X + 66, -6, 14, 4, -5, 0]], e) : null, f = eat(cut(out, hole), m);
    L.push({ col: INK, f }, { col: C[0], f: both(f, (x, y) => -hole(x + 5, y - 5) + 1 > 0 ? 9 : hole(x, y) - 7), glow: C[0] }); }
  /* the cross of light: a long arm the way the bullet went, a short crooked one across. It stands for three drawings and is then eaten from the middle */
  if (d < 3) { const h = [.86, 1.12, 1.04][d], fat = [1, 1.3, 1][d], X = ink([[246 * h, 5], [40, 9 * fat], [19, 21 * fat], [22, 132 * h], [-5, 27 * fat], [-26, 11 * fat], [-168 * h, -9], [-28, -8 * fat], [-9, -27 * fat], [-27, -84 * h], [15, -19 * fat], [36, -8 * fat]].map(p => [...p, .03]));
    L.push({ col: C[0], f: less(X, -3.6), glow: C[0] }, { col: C[1], f: less(X, -1.8), glow: C[1] }, { col: C[2], f: X, glow: C[1] }); }
  else if (d < 8) { const e = d - 3, X = any([[2, 254, 9, 5], [80, 142, 7.5, 3.4], [183, 178, 8, 4.2], [252, 96, 6, 2.6]].map(([a, l, w, last]) => { const v = clamp((e + .7) / (last + .7)); return v >= 1 ? none : line(leaf(...at(a * DEG, l * (.16 + .8 * v)), ...at(a * DEG, l * (1.03 + .1 * v)), w * (1 - v * .7), { at: .3, foot: .2 })); })); L.push({ col: C[0], f: less(X, -1.5), glow: C[0] }, { col: C[2], f: X, glow: C[1] }); }
  /* long thin lines that rush away from it, each with a leaf at its head */
  const R = [[148, 118, 66, 3.6, 2], [213, 104, 50, 3, 2], [97, 126, 40, 3, 3], [268, 116, 54, 3.4, 2], [60, 138, 46, 3.2, 3], [304, 142, 36, 2.8, 3], [182, 150, 44, 3, 3]].map(([a, r, l, w, t]) => { const q = d - t; if (q < 0 || q > 5) return none; const q1 = r + 66 * (1 - .74 ** q); return line(leaf(...at(a * DEG, q1 - l * (1 - q * .05)), ...at(a * DEG, q1), w * (1.25 - q / 6), { at: .8 })); });
  L.push({ col: C[1], f: any(R), glow: C[0] }); return L; }

/* ---------- the kill ---------- */
/* plates: [x, y, size, which way they fly, when they come loose] */
const PLATES = [[-24, 52, 62, 138, 3, 16], [30, -14, 46, 334, 3, 23], [30, 84, 32, 62, 3.4, 18], [-38, -34, 34, 214, 3.6, 15], [30, -44, 26, 318, 3.8, 18], [52, 58, 22, 48, 3.2, 24], [-62, 76, 19, 130, 3.4, 23], [-4, -8, 20, 260, 4.4, 10], [14, 112, 16, 74, 3, 25], [-84, 8, 14, 178, 3.2, 27], [84, -14, 13, 352, 3.4, 26], [-20, 108, 12, 104, 3.8, 21], [66, 92, 10, 58, 3, 30], [-58, -62, 10, 228, 3.6, 22], [6, -70, 9, 282, 4, 19], [98, 40, 8, 24, 3.6, 30], [-96, 52, 7, 156, 3, 31]];
function crowfell(d) {
  const L = [];
  /* the light behind, a pale disc that is there at once and is bitten away from below */
  if (d < 8) { const r = [58, 116, 124, 126, 127, 127, 127, 127][d], m = d > 2 ? mouths([[-60, -128, 50, 2.4, 9, 20], [96, -96, 44, 3, -8, 20], [-142, 30, 30, 3.6, 22, 6], [20, 150, 20, 4.4, 2, -18], [146, 66, 22, 4.2, -22, -6]], d) : null, f = eat(round(0, 14, r, { seed: 8, nicks: 3, deep: .07 }), m);
    L.push({ col: C[1], f, glow: C[0] }, { col: C[2], f: both(f, (x, y) => f(x - 7, y + 10) + 6), glow: C[1] }); }
  /* spikes that stand up out of it like a fan, and stay as thin slivers */
  const S = [[93, 262, 9, 0], [74, 196, 7, .3], [113, 222, 7.6, .3], [57, 148, 5.4, .8], [134, 158, 6, .8], [86, 176, 4.4, 1], [36, 124, 4.4, 1.2], [156, 118, 4, 1.2], [-20, 96, 4, 1.6], [203, 104, 4, 1.6]].map(([a, l, w, t], i) => { const q = d - t; if (q < 0) return none; const v = clamp((q - 3) / (6.5 - i * .25)); if (v >= 1) return none; const r1 = l * L1([.6, 1, 1.07, 1.1, 1.13], q), r0 = mix(20, r1 * .97, v ** .7), P = at(0, 0, 0, -20); return line(leaf(P[0] + Math.cos(a * DEG) * r0, P[1] + Math.sin(a * DEG) * r0, P[0] + Math.cos(a * DEG) * r1, P[1] + Math.sin(a * DEG) * r1, w * (1 - v * .55), { at: .25, foot: v ? .1 : .8 })); });
  L.push({ col: INK, f: any(S) });
  /* the plates. Until they come loose they are one black shape with white cracks between them */
  const G = [], H = []; PLATES.forEach(([x, y, r, a, t, v], i) => { const q = Math.max(0, d - t); if (d < 1) return; const far = v * 7 * (1 - .84 ** q), X = x * .8 + Math.cos(a * DEG) * far, Y = y * .8 + Math.sin(a * DEG) * far - .32 * q * q * (i > 5 ? 1.15 : .8), k = i < 3 ? clamp((q - 5) / 8) : clamp((q - 2 - (i * 5 % 4)) / 5); if (k >= 1) return;
    const spin = i * 1.9 + q * (i % 2 ? .09 : -.12) * (i > 5 ? 2.2 : 1), R = r * (i < 3 ? 1.12 : i < 7 ? 1 : .85) * (d < 3 && i > 7 ? 0 : 1); if (!R) return; let f = plate(X, Y, R, spin, i + 3); if (k > 0) f = eat(f, round(...at(a * DEG + 2.5, R * (1.9 - 1.5 * k), X, Y), R * (.8 + .65 * k), { seed: i + 4 })); G.push(f); H.push(both(f, (x, y) => -(Math.cos(a * DEG + .9) * (x - X) + Math.sin(a * DEG + .9) * (y - Y)) + R * .34)); });
  if (G.length) { L.push({ col: INK, f: any(G) }, { col: C[0], f: any(H), glow: d < 12 ? C[0] : null }); if (d < 9) L.push({ col: C[1], f: less(any(H), 3.5), glow: C[1] }); }
  return L; }
/* ---------- the second roll ---------- */
/* a spark: it follows a wave through a few points [x, y, half as wide], but in hard corners, a long step and then two short ones, never even. At its widest bend a short one forks off.
   from, to: which part of it is there. less: thinner by that much, so the threads break first */
const wave = (Q, { from = 0, to = 1, less: l = 0, fat = 1, seed = 1 } = {}) => {
  const P = soft(Q, 10), g = dice(seed * 3.7 + Q[1][0]), K = [P[0]]; let run = 0, want = 20, side = 1;
  for (let i = 1; i < P.length - 1; i++) { run += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (run < want) continue; const dx = P[i + 1][0] - P[i - 1][0], dy = P[i + 1][1] - P[i - 1][1], m = Math.hypot(dx, dy) || 1, o = side * want * g(.22, .5); K.push([P[i][0] - dy / m * o, P[i][1] + dx / m * o, P[i][2]]); run = 0; want = g() < .4 ? g(24, 34) : g(8, 15); side = g() < .82 ? -side : side; }
  K.push(P[P.length - 1]); const n = K.length - 1, T = [];
  K.forEach(([x, y, w], i) => { const u = i / n, gone = u < from || u > to; T.push([x, y, gone || w * fat < l ? -1 : Math.max(.5, (w * .62 + .7) * fat - l) * (i && i < n ? 1 : .3)]); });
  let b = 1; for (let i = 2; i < n; i++) if (T[i][2] > T[b][2]) b = i;
  const L = [line(T)]; if (T[b][2] > 1.6 && n > 4) { const [x, y, w] = T[b], [X, Y] = T[b - 1], a = Math.atan2(y - Y, x - X) + (seed % 2 ? .55 : -.6), r = g(20, 34), m = [x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45], a2 = a + (seed % 2 ? -.9 : .9); L.push(line([[x, y, w * .7], [...m, w * .6], [m[0] + Math.cos(a2) * r * .6, m[1] + Math.sin(a2) * r * .6, .3]])); }
  return any(L); };
/* four pictures of sparks, two drawings each. She goes to the right and her middle is at 0, 0: the long ones trail behind her. In each one the big one sits somewhere else */
const ARCS = [
  [[[-18, 26, 2], [-46, 58, 8.5], [-78, 40, 2.4], [-96, 6, 6.5], [-128, 14, 2], [-150, 42, 3.6], [-172, 34, .4]], [[22, 30, 1.6], [44, 50, 4.6], [30, 74, 1.5], [52, 92, .4]], [[-8, -34, 1.5], [-34, -50, 4], [-58, -40, 1], [-70, -52, .3]]],
  [[[10, 40, 2], [-14, 84, 7.5], [-52, 92, 2], [-70, 62, 5.5], [-104, 66, 1.6], [-122, 90, .4]], [[-30, -12, 1.8], [-62, -32, 6.5], [-94, -14, 1.6], [-126, -34, 4], [-150, -28, .3]], [[38, -6, 1.3], [60, 8, 3.4], [76, -10, .4]]],
  [[[-34, 8, 2.2], [-66, 30, 7.5], [-92, 2, 2], [-122, -16, 7], [-156, 6, 1.8], [-190, -10, 3], [-206, 4, .3]], [[4, 42, 1.5], [26, 72, 5.4], [6, 96, 1.2], [18, 114, .3]], [[20, -38, 1.3], [46, -48, 3.6], [64, -38, .4]]],
  [[[-22, 30, 2], [-58, 40, 5.5], [-74, 72, 1.6], [-108, 70, 4], [-130, 90, .3]], [[-26, -26, 1.6], [-54, -44, 5], [-90, -36, 1.3], [-112, -50, .3]]]];
function crowarc(d) {
  const i = Math.min(3, d >> 1), second = d - i * 2, L = [];
  const f = any(ARCS[i].map((Q, j) => { const e = i < 3 ? second : second + j * .5; return i < 3 ? wave(Q, { fat: e ? .85 : 1.2, from: e ? .1 * (j + 1) : 0, seed: d * 2 + j }) : e > 4.5 ? none : wave(Q, { fat: 1.1 - e * .1, less: e * .75, from: Math.min(.9, e * .17), seed: 9 + j + (d >> 1) }); }));
  /* the ones from a moment ago, in ink: two drawings of the same hand, never the same place */
  if (i && i < 3 && !second) L.push({ col: INK, f: any(ARCS[i - 1].slice(0, 2).map(Q => wave(Q, { fat: .9, from: .2, seed: d }))) });
  L.push(...light(f, { mid: .8, hot: 1.9 }));
  /* drops of light that fly off, few */
  const S = [[142, 62, 20, 3, 0], [205, 78, 15, 2.6, 2], [98, 88, 12, 2.4, 3], [168, 118, 22, 3, 4]].map(([a, r, l, w, t]) => { const q = d - t; if (q < 0 || q > 4) return none; const R = r + 52 * (1 - .7 ** q), p = at(a * DEG, R), y = -1.2 * q ** 1.5; return line(leaf(p[0], p[1] + y, p[0] + Math.cos(a * DEG) * l, p[1] + y + Math.sin(a * DEG) * l, w * (1 - q / 5), { at: .4 })); });
  L.push({ col: C[1], f: any(S), glow: C[0] }); return L; }
function crowlive(d) {
  const Q = [[-150, 4, 1.4], [-124, 22, 5], [-98, -4, 1.3], [-66, -14, 6.8], [-40, 12, 1.8], [-8, 20, 3], [18, -8, 1.3], [52, -18, 7.5], [84, 8, 1.6], [112, 14, 4.2], [150, 0, .6]].map(([x, y, w], i) => [x, y * (1 + .05 * d) + [0, 5, -4, 3, -2, 0, 2, -3][d & 7] * (i % 2 ? 1 : -1), w]);
  /* it shoots forward with her, then is eaten from behind and at every thin place */
  const a = d > 9 ? none : wave(Q, { to: L1([.45, .85, 1], d), from: L1([0, 0, 0, .04, .12, .2, .3, .42, .56, .74, .9], d), less: Math.max(0, d - 2) * .55, fat: d ? 1.1 : 1.3, seed: 2 + (d >> 1) });
  const e = d - 3, b = e < 0 || e > 7 ? none : wave([[-20, 44, 1], [-34, 58, 3.6], [-14, 66, 1.6], [4, 52, 3.4], [-4, 40, 1], [22, 36, .4]].map(([x, y, w]) => [x - e * 1.5, y + e * 1.4, w]), { from: Math.max(0, e - 2) * .15, to: e ? 1 : .6, less: Math.max(0, e - 2) * .3, seed: 5 + (d >> 1) });
  return [...(d && d < 5 ? [{ col: INK, f: shift(wave(Q, { from: .15 * d, to: .92, fat: .8, seed: 2 + (Math.max(0, d - 1) >> 1) }), -5, -7) }] : []), ...light(any([a, b]), { mid: .8, hot: 1.9 })]; }
return { crowclose, crowband, crowarc, crowlive, crowcurl, crowsnap, crowring, crowhold, crowboom, crowslug, crowlane, crowhoop, crowpierce, crowfell }; })();
const { crowclose, crowband, crowarc, crowlive, crowcurl, crowsnap, crowring, crowhold, crowboom, crowslug, crowlane, crowhoop, crowpierce, crowfell } = Last;
