'use strict';
/* The home screen: an old Japanese bathhouse at night. Everyone waits here between matches. Drawing only, world.js puts the people in.
   x runs along the pool, y goes away from the camera, z is up. The people stand around y 0, the pool starts behind them at y 150, the painted wall is at y 700.
   The floor is wet: it is a little see through, and everything is drawn a second time upside down under it (flip in gfx.js).
   Light is painted into the corners of every shape by lit(), from the list LAMPS. Nothing here is lit by the computer while it runs. */
(root => {
const WALL = 700, RIM = [150, 190], WATER = 24, MX = [-640, 920], MZ = [112, 486]; // the painting
const LAMPS = [-620, -206, 0, 206, 620].map((x, i) => ({ x, y: 205, z: i === 2 ? 392 : 372 }));
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* ---------- pictures, small on purpose so the pixels show ---------- */
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
const dots = (k, w, h, f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) { k.fillStyle = c; k.fillRect(x, y, 1, 1); } } };
const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join()},${a})`;
/* the painted wall: evening over a lake, a mountain, a gate in the water and the last train home */
const mural = hex => canvas(520, 125, (k, W, H) => {
  const SKY = ['#3a4a92', '#4d5aa4', '#6b6cb4', '#9382bd', '#c193b4', '#e5a99f', '#f5c795', '#fbdfa6'].map(hex), HZ = 84, h = (x, s = 1) => { const q = Math.sin(x * 12.9898 + s * 78.233) * 43758.5453; return q - Math.floor(q); };
  const soft = (x, s) => { const i = Math.floor(x), f = x - i, g = f * f * (3 - 2 * f); return h(i, s) + (h(i + 1, s) - h(i, s)) * g; };
  dots(k, W, HZ, (x, y) => { const v = y / HZ * 7 + ((x + y) % 2 ? .22 : -.22); return rgb(SKY[Math.max(0, Math.min(7, Math.round(v)))]); });
  k.fillStyle = '#fff1c9'; for (let y = -17; y <= 17; y++) { const q = Math.floor(Math.sqrt(17.4 * 17.4 - y * y)); k.fillRect(398 - q, 26 + y, q * 2 + 1, 1); } k.fillStyle = '#f7dca4'; for (let y = -3; y <= 3; y++) k.fillRect(391 + Math.abs(y), 30 + y, 9 - Math.abs(y) * 2, 1); k.fillRect(402, 17, 6, 4);
  const bar = (x, y, w, c) => { k.fillStyle = c; k.fillRect(x + 2, y, w - 4, 5); k.fillRect(x, y + 1, w, 3); }; // long flat clouds with round ends
  for (const [x, y, w, c] of [[20, 18, 74, '#8f8ac6'], [48, 23, 88, '#a79acb'], [330, 33, 70, '#f0c7b4'], [352, 38, 96, '#f8dcc0'], [452, 14, 58, '#8580c0'], [434, 19, 50, '#9c92c9'], [150, 47, 70, '#eab9ac'], [124, 52, 62, '#f6d0b4']]) bar(x, y, w, c);
  const far = x => HZ - 8 - soft(x / 26, 4) * 12 - soft(x / 9, 5) * 3; dots(k, W, HZ, (x, y) => y > far(x) ? '#7f7fb8' : null);
  const top = x => { const d = Math.abs(x - 244); return 13 + (d < 9 ? soft(x / 2.4, 8) * 2.4 : 0) + 71 * (1 - Math.exp(-Math.max(0, d - 7) / 62)) * 1.12; }, snow = x => 33 + soft(x / 5, 2) * 13 - Math.abs(x - 244) * .05; // the mountain
  dots(k, W, HZ, (x, y) => { const t = top(x); if (y < t) return null; const lit = x + soft(y / 5, 6) * 10 < 247, s = y < snow(x) + (lit ? 4 : 0); return s ? (lit ? '#fff6ea' : '#c9c6e4') : y - t < 1.4 ? '#8f9bd2' : lit ? (soft(x / 6 + y / 11, 7) > .62 ? '#6a7cc0' : '#5c6db2') : (soft(x / 7 - y / 9, 9) > .6 ? '#44539a' : '#3b4989'); });
  const near = x => HZ - 3 - soft(x / 15, 12) * 8; dots(k, W, HZ, (x, y) => y > near(x) && (x < 190 || x > 330) ? (y - near(x) < 2 ? '#4f7a78' : '#3c625f') : null);
  dots(k, W, H, (x, y) => { if (y < HZ) return null; const d = y - HZ, my = HZ - d * 1.9, m = my > 0 && my > top(x + Math.sin(y * 1.7) * (1 + d / 14)), g = Math.min(7, Math.max(0, 7 - d / 41 * 6.2 + ((x + y) % 2 ? .3 : -.3))); let c = mixc(SKY[Math.round(g)], hex('#2f6f86'), .42 + d / 90); if (m) c = mixc(c, hex(my < 34 ? '#e9e6f2' : '#43549a'), .55);
    const w = Math.sin(x * .21 + Math.sin(y * 2.3) * 3 + y * y * .9); if (w > .93 - d / 160) c = mixc(c, [1, .93, .85], .42); return rgb(c); });
  for (let i = 0; i < 17; i++) { k.fillStyle = '#ffedc2'; const q = 3 + h(i, 3) * 13 * (1 - i / 22); k.fillRect(398 - q + (h(i, 8) - .5) * 5, HZ + 2 + i * 2, q * 2, 1); }
  /* the gate */ const G = (x, y, w, hh, c) => { k.fillStyle = c; k.fillRect(x, y, w, hh); }; G(104, 74, 4, 27, '#b93a32'); G(133, 74, 4, 27, '#b93a32'); G(107, 74, 1, 27, '#7d2430'); G(136, 74, 1, 27, '#7d2430'); G(99, 70, 43, 4, '#cf4a3a'); G(96, 68, 49, 3, '#3a2c48'); G(94, 67, 4, 2, '#3a2c48'); G(143, 67, 4, 2, '#3a2c48'); G(101, 80, 39, 3, '#b93a32'); G(119, 74, 3, 6, '#7d2430'); for (let i = 0; i < 8; i++) { G(104 + (i % 2), 102 + i * 2, 4, 1, '#8d3c50'); G(133 - (i % 2), 102 + i * 2, 4, 1, '#8d3c50'); }
  /* the bridge and the train */ G(300, 78, 220, 3, '#4a4468'); G(300, 81, 220, 1, '#2d2a48'); for (let x = 308; x < 520; x += 24) { G(x, 81, 4, 18, '#4a4468'); G(x + 3, 81, 1, 18, '#2d2a48'); } for (const x of [334, 378, 422]) { G(x, 66, 42, 11, '#e4e2ee'); G(x, 65, 42, 1, '#a7a6c4'); G(x, 73, 42, 2, '#6f7cd0'); for (let i = 0; i < 5; i++) G(x + 3 + i * 8, 68, 5, 4, '#ffd88a'); G(x + 4, 77, 8, 1, '#2d2a48'); G(x + 30, 77, 8, 1, '#2d2a48'); } G(331, 70, 3, 3, '#fff3c4');
  /* pines, close by */ const pine = (x0, y0, s, side) => { k.fillStyle = '#3a2a35'; for (let i = 0; i < 62 * s; i++) k.fillRect(Math.round(x0 + side * Math.sin(i / 17) * 7 + side * i * .16), y0 - i, Math.max(2, Math.round((6 - i / 14) * s)), 1);
    for (const [dx, dy, w] of [[-14, 20, 40], [14, 30, 44], [-8, 42, 46], [18, 52, 36], [4, 62, 34]]) { const cx = x0 + (dx + dy * .16) * side * s, cy = y0 - dy * s; for (let yy = -8; yy <= 3; yy++) for (let xx = -w / 2; xx <= w / 2; xx++) { const e = (xx / (w / 2)) ** 2 + (yy / (yy < 0 ? 8.5 : 4)) ** 2 + h(Math.round(xx / 3) + dx, Math.round(yy / 3)) * .34; if (e < 1.06) { k.fillStyle = yy < -3 - h(xx, 5) * 2 ? '#5f9a72' : yy < 0 ? '#3d7a62' : '#2a5750'; k.fillRect(Math.floor(cx + xx * s), Math.floor(cy + yy * s), 2, 2); } } } };
  pine(34, 124, 1.25, 1); pine(492, 124, 1.15, -1); k.fillStyle = '#2f5650'; for (let x = 0; x < W; x++) { const v = 4 + soft(x / 13, 31) * 5 - (x > 90 && x < 430 ? 9 : 0); if (v > 0) k.fillRect(x, H - v, 1, v); }
  k.fillStyle = 'rgba(38,30,64,.2)'; for (let x = 0; x < W; x += 13) k.fillRect(x, 0, 1, H); for (let y = 6; y < H; y += 13) k.fillRect(0, y, W, 1); // it is painted on tiles
  k.fillStyle = 'rgba(255,255,255,.1)'; for (let x = 1; x < W; x += 13) for (let y = 7; y < H; y += 13) if (h(x, y) > .6) k.fillRect(x, y, 11, 1); });

function build(R, { Geo, hex, rng, pool }) {
  const T = R.three, rnd = rng(23), out = { parts: [], flip: [], move: [] }, JP = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP",serif';
  const tx = (c, rep = true) => R.texture(c, rep), g = v => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; };
  const PIC = { paint: tx(mural(hex), false),
    /* boards running along u, 4 to a picture */ wood: tx(canvas(64, 32, (k, w, h) => { const row = [0, 1, 2, 3].map(() => .84 + rnd() * .16), off = [0, 1, 2, 3].map(() => Math.floor(rnd() * 64)); dots(k, w, h, (x, y) => { const b = y >> 3; if (y % 8 === 0) return g(.5); if ((x + off[b]) % 64 === 0) return g(.56); const s = Math.sin((x + off[b]) * .17 + Math.sin(y * 2.1 + b) * 2.4 + y * 1.9); return g(row[b] * (s > .72 ? .86 : s < -.8 ? 1.06 : 1) - (y % 8 === 7 ? .07 : 0)); }); })),
    beam: tx(canvas(32, 32, (k, w, h) => dots(k, w, h, (x, y) => { const s = Math.sin(y * 1.15 + Math.sin(x * .196) * 1.3) + Math.sin(y * .52 + 1) * .5; return g(.9 + (s > .95 ? -.14 : s < -1 ? .1 : 0) + rnd() * .03); }))),
    tile: tx(canvas(32, 32, (k, w, h) => { const t = Array.from({ length: 16 }, () => .9 + rnd() * .1); dots(k, w, h, (x, y) => x % 8 === 0 || y % 8 === 0 ? g(.66) : g(t[(x >> 3) + (y >> 3) * 4] + (x % 8 === 1 || y % 8 === 1 ? .06 : 0))); })),
    win: tx(canvas(96, 32, (k, w, h) => { dots(k, w, h, (x, y) => { const sk = 12 + Math.floor(Math.abs(Math.sin((x >> 3) * 4.7)) * 13); if (y > h - sk) return (x % 8 > 1 && x % 4 > 1 && y % 4 > 1 && Math.sin((x >> 2) * 9.1 + (y >> 2) * 5.3) > .45) ? '#ffcf86' : '#333a66'; return y < 9 ? '#56609f' : y < 17 ? '#6d74b4' : '#8d88c2'; }); k.fillStyle = '#34242c'; for (let x = 0; x < w; x += 12) k.fillRect(x, 0, 2, h); k.fillRect(0, 0, w, 2); k.fillRect(0, 15, w, 2); k.fillRect(0, h - 2, w, 2); })),
    sign: tx(canvas(256, 64, (k) => { k.textAlign = 'center'; k.textBaseline = 'middle'; const ink = (t, x, y, s, c) => { k.font = `bold ${s}px ${JP}`; k.fillStyle = c; k.fillText(t, x, y); };
      k.fillStyle = '#ffdf9c'; k.fillRect(0, 0, 64, 64); k.fillStyle = '#f2b965'; for (let y = 5; y < 64; y += 7) k.fillRect(0, y, 64, 1); ink('湯', 32, 33, 40, '#6b1f22');
      k.fillStyle = '#31449c'; k.fillRect(64, 0, 64, 64); k.fillStyle = '#26367f'; for (let y = 0; y < 64; y += 2) k.fillRect(64, y, 64, 1); ink('ゆ', 96, 32, 50, '#f3ecdc');
      k.fillStyle = '#a8332f'; k.fillRect(128, 0, 64, 64); k.fillStyle = '#922a2a'; for (let y = 0; y < 64; y += 2) k.fillRect(128, y, 64, 1); ink('ゆ', 160, 32, 50, '#f3ecdc');
      k.fillStyle = '#f4f7ff'; k.fillRect(192, 0, 64, 64); ink('牛乳', 224, 33, 27, '#2c55b0'); }), false) };
  const SG = i => [i / 4 + .004, (i + 1) / 4 - .004];

  /* ---------- light and shapes ---------- */
  const warm = [1, .70, .40], lit = (p, n, ao = 1) => { const c = [.60, .57, .68]; for (const l of LAMPS) { const d = [l.x - p[0], l.y - p[1], l.z - p[2]], r = Math.hypot(...d) || 1, f = .3 + .7 * Math.max(0, n ? (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / r : 1), k = .74 * f / (1 + (r / 250) ** 2); for (let i = 0; i < 3; i++) c[i] += warm[i] * k; } return c.map(v => Math.min(1.22, v) * ao); };
  const L = () => ({ wood: [], beam: [], tile: [], win: [], paint: [], sign: [], plain: [], glow: [] }), room = L();
  const put = (v, p, uv, c) => v.push(p[0], p[1], p[2], uv[0], uv[1], c[0], c[1], c[2], 0), NO = [-999, -999];
  /* a flat piece from corner o along a and b, cut into nu by nv so the light can change across it. uv: [u0, v0, u1, v1] */
  function face(v, o, a, b, uv, tint = [1, 1, 1], nu = 1, nv = 1, ao) { const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; n.forEach((q, i) => { n[i] = q / l; });
    const at = (i, j) => { const s = i / nu, t = j / nv, p = [0, 1, 2].map(q => o[q] + a[q] * s + b[q] * t), k = lit(p, n, ao ? ao(p, s, t) : 1); return [p, uv ? [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t] : NO, tint.map((q, i) => q * k[i])]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const m of [0, 1, 2, 0, 2, 3]) put(v, ...q[m]); } }
  /* a box seen from the front. s: units for one picture. along: which way the grain runs */
  function box(v, x0, y0, z0, x1, y1, z1, tint, s = 96, seg = 90, ao) { const w = x1 - x0, d = y1 - y0, h = z1 - z0, up = h > Math.max(w, d), N = q => Math.max(1, Math.round(q / seg)), U = (a, b) => s ? (up ? [0, 0, b / s, a / s] : [0, 0, a / s, b / s]) : null, tall = (o, a, b, la, lb) => up && s ? face(v, o, b, a, [0, 0, lb / s, la / s], tint, N(lb), N(la), ao && ((p, q, t) => ao(p, t, q))) : face(v, o, a, b, U(la, lb), tint, N(la), N(lb), ao);
    if (up && s) { face(v, [x1, y0, z0], [0, 0, h], [-w, 0, 0], [0, 0, h / s, w / s], tint, N(h), 1, ao); face(v, [x0, y0, z0], [0, 0, h], [0, d, 0], [0, 0, h / s, d / s], tint, N(h), 1, ao); face(v, [x1, y1, z0], [0, 0, h], [0, -d, 0], [0, 0, h / s, d / s], tint, N(h), 1, ao); }
    else { face(v, [x0, y0, z0], [w, 0, 0], [0, 0, h], U(w, h), tint, N(w), N(h), ao); face(v, [x0, y1, z0], [0, -d, 0], [0, 0, h], U(d, h), tint, N(d), N(h), ao); face(v, [x1, y0, z0], [0, d, 0], [0, 0, h], U(d, h), tint, N(d), N(h), ao); }
    face(v, [x0, y0, z1], [w, 0, 0], [0, d, 0], s && [0, 0, w / s, d / s], tint, N(w), N(d), ao); }
  /* something round: rings = [[z, radius], ...] from the bottom up, seen from outside */
  function round(v, x, y, rings, tint, o = {}) { const n = o.n || 10, at = (i, [z, r]) => { const a = (i + (o.off || 0)) / n * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r * (o.sq || 1), z]; };
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const A = rings[j], B = rings[j + 1], q = [at(i, A), at(i + 1, A), at(i + 1, B), at(i, B)], m = (i + .5 + (o.off || 0)) / n * 6.2832, N = [Math.cos(m), Math.sin(m), (A[1] - B[1]) / (Math.abs(B[0] - A[0]) + .1)], c = (o.tint ? o.tint(i, j) : tint), uv = o.uv ? o.uv(i, j) : [NO, NO, NO, NO], lc = q.map(p => { const k = o.glow ? [1, 1, 1] : lit([p[0] + (o.at || [0])[0], p[1] + (o.at || [0, 0])[1], p[2] + (o.at || [0, 0, 0])[2]], N); return c.map((h, e) => h * k[e]); }); for (const e of [0, 1, 2, 0, 2, 3]) put(v, q[e], uv[e], lc[e]); }
    if (o.lid) { const r = rings[rings.length - 1]; for (let i = 0; i < n; i++) { const z = o.lidZ ?? r[0], k = o.glow ? [1, 1, 1] : lit([x + (o.at || [0])[0], y + (o.at || [0, 0])[1], z], [0, 0, 1]); for (const p of [[x, y, z], at(i, [z, r[1]]), at(i + 1, [z, r[1]])]) put(v, p, NO, o.lid.map((h, e) => h * k[e])); } } }
  const C = k => hex(k), WOOD = C('#c98f5c'), DARK = C('#7d5140'), OLD = C('#5f4038'), PALE = C('#e2b27a');

  /* ---------- the room ---------- */
  const X = 1500, low = p => Math.min(1, .62 + p[2] / 190);
  face(room.tile, [-X, WALL, 0], [2 * X, 0, 0], [0, 0, MZ[0] - 10], [0, 0, 2 * X / 84, 1.22], C('#9fc4cf'), 24, 2);
  face(room.paint, [MX[0], WALL - 4, MZ[0]], [MX[1] - MX[0], 0, 0], [0, 0, MZ[1] - MZ[0]], [0, 0, 1, 1], [1.16, 1.12, 1.08], 16, 5, (p, s, t) => 1 - .2 * t * t);
  box(room.beam, -X, WALL - 16, MZ[0] - 12, X, WALL, MZ[0], DARK, 120); box(room.beam, -X, WALL - 26, MZ[1], X, WALL, MZ[1] + 20, DARK, 120);
  for (const s of [-1, 1]) { const a = s < 0 ? -X : MX[1], b = s < 0 ? MX[0] : X; face(room.wood, [a, WALL - 2, MZ[0]], [0, 0, MZ[1] - MZ[0]], [b - a, 0, 0], [0, 0, 3, (b - a) / 110], C('#a87452'), 4, 6); }
  for (const x of [MX[0], MX[1], -1060, 1340]) box(room.beam, x - 20, WALL - 30, 0, x + 20, WALL, 640, DARK, 120);
  for (let x = -X + 20; x < X; x += 300) face(room.win, [x, WALL - 8, MZ[1] + 24], [280, 0, 0], [0, 0, 92], [0, 0, 1, 1], [1.5, 1.5, 1.4]); // the town outside
  box(room.beam, -X, WALL - 34, MZ[1] + 116, X, WALL, MZ[1] + 150, OLD, 120);
  face(room.wood, [-X, WALL, 640], [2 * X, 0, 0], [0, -WALL - 500, 260], [0, 0, 24, 9], C('#6b4a40'), 12, 8); for (let x = -X; x <= X; x += 230) box(room.beam, x - 13, 120, 640, x + 13, WALL, 676, OLD, 120);
  for (const s of [-1, 1]) face(room.wood, [s * X, -900, 0], [0, 0, 700], [0, WALL + 900, 0], [0, 0, 6, 14], C('#8a5c46'), 5, 10);
  /* the pool */
  box(room.wood, -X, RIM[0], 0, X, RIM[1], 36, WOOD, 128, 60, p => p[2] < 30 ? .62 + p[2] / 90 : 1.06); face(room.wood, [-X, RIM[1], 36], [2 * X, 0, 0], [0, 0, -20], [0, 0, 24, .3], DARK, 20); box(room.beam, -X, RIM[0] - 6, 36, X, RIM[1] + 4, 42, PALE, 128, 60);
  for (let x = -1400; x < X; x += 200) box(room.beam, x - 6, RIM[0] - 5, 0, x + 6, RIM[0] + 2, 36, OLD, 96);
  /* pillars, the beam the lanterns hang from */
  for (const x of [-985, -372, 372, 985]) { box(room.beam, x - 23, 152, 0, x + 23, 198, 760, C('#b07a52'), 120, 60, low); box(room.beam, x - 32, 143, 0, x + 32, 207, 18, OLD, 96); box(room.beam, x - 27, 148, 250, x + 27, 202, 258, OLD, 96); }
  box(room.beam, -X, 158, 486, X, 192, 530, DARK, 120);
  /* where the hot water comes in: a stack of stones with a wooden trough */
  const SP = 250; for (const [x, y, z, r, s] of [[-58, 640, 30, 50, 1], [52, 648, 34, 56, 2], [0, 660, 70, 62, 3], [-30, 664, 112, 40, 4], [38, 668, 108, 34, 5], [-104, 654, 16, 34, 6], [104, 650, 18, 36, 7], [-560, 640, 20, 60, 8], [-640, 610, 14, 44, 9], [-500, 664, 22, 40, 10], [640, 650, 22, 58, 11], [720, 620, 12, 42, 12]]) { const q = k => .78 + .22 * Math.abs(Math.sin(s * 3.7 + k * 2.3)); round(room.plain, x + (Math.abs(x) < 110 ? SP : 0), y, [[z - r * .8, r * .8 * q(1)], [z - r * .1, r * q(2)], [z + r * .4, r * .78 * q(3)], [z + r * .62, r * .34]], C('#7d8199'), { n: 7, off: s * .37, lid: C('#9498ae'), tint: i => mixc(C('#6f738e'), C('#9a9cb0'), Math.abs(Math.sin(i * 2.1 + s))) }); }
  box(room.beam, SP - 22, 560, 118, SP + 22, 670, 124, PALE, 96); box(room.beam, SP - 26, 558, 118, SP - 20, 670, 140, WOOD, 96); box(room.beam, SP + 20, 558, 118, SP + 26, 670, 140, WOOD, 96);

  /* ---------- things people left around ---------- */
  const staves = i => i % 2 ? PALE : mixc(PALE, WOOD, .45), hoop = C('#6f452f');
  const bucket = (v, x, y, z, s = 1, o = {}) => { round(v, x, y, [[z, 20 * s], [z + 8 * s, 21 * s]], PALE, { n: 12, tint: staves, ...o }); round(v, x, y, [[z + 8 * s, 21.8 * s], [z + 12 * s, 22.2 * s]], hoop, { n: 12, ...o }); round(v, x, y, [[z + 12 * s, 21.6 * s], [z + 24 * s, 23 * s]], PALE, { n: 12, tint: staves, ...o }); round(v, x, y, [[z + 24 * s, 23.8 * s], [z + 28 * s, 24 * s]], hoop, { n: 12, ...o }); round(v, x, y, [[z + 28 * s, 23.4 * s], [z + 33 * s, 24 * s]], PALE, { n: 12, tint: staves, lid: o.full || C('#8a5f42'), lidZ: z + (o.full ? 26 : 20) * s, ...o }); };
  for (const [x, z] of [[-322, 0], [-272, 0], [-222, 0], [-297, 33], [-247, 33], [-272, 66]]) bucket(room.plain, x - 22, 112, z, 1, { off: x });
  bucket(room.plain, -520, 40, 0, 1.1);
  const stool = (x, y) => { box(room.beam, x - 24, y - 14, 18, x + 24, y + 14, 24, PALE, 64); box(room.beam, x - 20, y - 12, 0, x - 14, y + 12, 18, WOOD, 64); box(room.beam, x + 14, y - 12, 0, x + 20, y + 12, 18, WOOD, 64); }; for (const [x, z] of [[452, 0], [502, 0], [552, 0], [477, 33], [527, 33], [502, 66]]) bucket(room.plain, x, 112, z, 1, { off: x }); stool(640, 90); stool(-560, 108);
  for (const [x, c] of [[-120, '#f4efe6'], [92, '#f4efe6'], [520, '#dfe6f5']]) { box(room.plain, x - 24, 160, 42, x + 24, 184, 49, C(c), 0); box(room.plain, x - 22, 161, 49, x + 22, 183, 56, C(c), 0); box(room.plain, x + 6, 159, 42.5, x + 11, 160, 55, C('#4a62c0'), 0); }
  /* the milk fridge, and the lucky cat on top of it */
  const FX = 292, FY = 98; box(room.plain, FX - 38, FY - 26, 0, FX + 38, FY + 30, 8, C('#3a3f63'), 0); box(room.plain, FX - 40, FY - 28, 8, FX + 40, FY + 30, 138, C('#d7dcec'), 0); face(room.sign, [FX - 38, FY - 29, 112], [76, 0, 0], [0, 0, 24], [SG(3)[0], .28, SG(3)[1], .72], [1.2, 1.2, 1.2]); const bright = (o, a, b, c) => { const p = [o, o.map((v, i) => v + a[i]), o.map((v, i) => v + a[i] + b[i]), o.map((v, i) => v + b[i])]; for (const m of [0, 1, 2, 0, 2, 3]) put(room.glow, p[m], NO, c); };
  bright([FX - 33, FY - 28.6, 16], [66, 0, 0], [0, 0, 90], C('#bfe4ff')); for (let r = 0; r < 3; r++) { const z = 19 + r * 30; bright([FX - 33, FY - 29, z - 3], [66, 0, 0], [0, 0, 3], C('#7f8fb8')); for (let i = 0; i < 6; i++) { const x = FX - 30 + i * 10.4, c = [['#ffffff', '#3f6fe0'], ['#c99063', '#7a4a2e'], ['#ffd3de', '#d9486a']][(i + r) % 3].map(C); bright([x, FY - 29.4, z], [7.4, 0, 0], [0, 0, 15], c[0]); bright([x + 1.6, FY - 29.4, z + 15], [4.2, 0, 0], [0, 0, 5], c[0]); bright([x + 1.2, FY - 29.6, z + 19], [5, 0, 0], [0, 0, 3.4], c[1]); } }
  bright([FX - 33, FY - 29.8, 16], [5, 0, 0], [0, 0, 90], [.95, 1, 1]); box(room.plain, FX + 33, FY - 32, 50, FX + 36, FY - 28, 84, C('#8088a8'), 0);
  const cat = room.plain, W1 = C('#f6f1ea'); round(cat, FX - 8, FY, [[138, 15], [150, 18], [162, 13]], W1, { n: 8 }); round(cat, FX - 8, FY - 2, [[160, 10], [168, 16], [178, 16], [185, 10]], W1, { n: 8, lid: W1 }); for (const s of [-1, 1]) round(cat, FX - 8 + s * 9, FY - 1, [[182, 5], [193, .4]], W1, { n: 4 });
  box(cat, FX - 20, FY - 15, 160, FX + 4, FY - 8, 163.5, C('#c8352e'), 0); box(cat, FX - 11, FY - 19, 155, FX - 5, FY - 14, 161, C('#ffc23a'), 0); for (const s of [-1, 1]) box(cat, FX - 8 + s * 6 - 1.6, FY - 18.6, 174, FX - 8 + s * 6 + 1.6, FY - 17, 177, C('#2a2030'), 0); box(cat, FX - 9.2, FY - 19, 170.5, FX - 6.8, FY - 17, 172.5, C('#e77b7b'), 0);

  const layers = (l, size) => [{ v: l.wood, tex: PIC.wood }, { v: l.beam, tex: PIC.beam }, { v: l.tile, tex: PIC.tile }, { v: l.win, tex: PIC.win }, { v: l.paint, tex: PIC.paint }, { v: l.sign, tex: PIC.sign }, { v: l.plain }, { v: l.glow, glow: true }];
  const mainRoom = R.mesh(layers(room)); out.flip.push({ model: mainRoom }); out.parts.push({ model: mainRoom });

  /* ---------- things that move ---------- */
  const mk = f => { const l = L(); f(l); return R.mesh(layers(l)); }, M = out.move;
  const paw = mk(l => { round(l.plain, 0, 0, [[0, 4.6], [17, 5], [23, 3]], W1, { n: 6, lid: W1, at: [FX, FY, 160] }); }); M.push((T, items) => items.push({ model: paw, x: FX + 9, y: FY - 8, z: 160, roll: .25 + .42 * Math.max(0, Math.sin(T * 2.2)), both: 1 }));
  const lamp = mk(l => { const prof = [[-84, 15], [-78, 27], [-62, 36], [-42, 38], [-22, 36], [-6, 27], [0, 15]], n = 12; round(l.sign, 0, 0, prof, [1, 1, 1], { n, glow: 1, uv: (i, j) => { const u = [SG(0)[0], SG(0)[1]], a = (i % (n / 2)) / (n / 2), b = a + 1 / (n / 2), U = q => u[0] + (u[1] - u[0]) * (1 - (1 - q)), z = q => 1 - (prof[q][0] + 84) / 84, Y = q => 1 - z(q); return [[U(a), Y(j)], [U(b), Y(j)], [U(b), Y(j + 1)], [U(a), Y(j + 1)]]; } });
    round(l.plain, 0, 0, [[-92, 15.5], [-83, 15.5]], C('#2a1d28'), { n: 10, at: [0, 205, 300] }); round(l.plain, 0, 0, [[-1, 15.5], [7, 15.5]], C('#2a1d28'), { n: 10, lid: C('#3a2a34'), at: [0, 205, 380] }); box(l.plain, -1.2, -1.2, 6, 1.2, 1.2, 120, C('#2a1d28'), 0); box(l.plain, -2, -2, -112, 2, 2, -92, C('#c8352e'), 0); });
  LAMPS.forEach((p, i) => M.push((T, items, calm) => items.push({ model: lamp, x: p.x, y: p.y, z: p.z + 42, roll: calm ? 0 : Math.sin(T * .9 + i * 1.7) * .035, face: calm ? 0 : Math.sin(T * .6 + i) * .05, both: 1 })));
  /* curtains on both sides */
  const cloth = k => mk(l => { const w = 74, h = 138; for (let j = 0; j < 6; j++) { const a = j / 6, b = (j + 1) / 6; face(l.sign, [-w / 2, Math.sin(j) * 1.5, -h * a], [w, 0, 0], [0, Math.sin(j + 1) * 1.5 - Math.sin(j) * 1.5, -h * (b - a)], [SG(k)[0], 1 - a, SG(k)[1], 1 - b], [1.15, 1.1, 1.1], 1, 1, () => 1 - a * .12); } }), NO_ = [cloth(1), cloth(2)];
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * (442 + i * 79); M.push((T, items, calm) => items.push({ model: NO_[s > 0 ? 1 : 0], x, y: 150, z: 474, roll: calm ? 0 : Math.sin(T * 1.1 + i * .9) * .05 + Math.sin(T * .47 + i) * .03, both: 1 })); }
  /* floating in the water */
  const yuzu = mk(l => { round(l.plain, 0, 0, [[-8, 5], [-3, 10], [3, 10], [8, 5]], C('#ffcf3f'), { n: 8, lid: C('#ffe27a'), at: [0, 260, 24] }); box(l.plain, -1, -1, 8, 1, 1, 12, C('#4c7a3c'), 0); }), duck = mk(l => { const Y = C('#ffd43a'), a = { n: 8, at: [0, 260, 24] }; round(l.plain, 0, 0, [[-6, 10], [0, 17], [8, 16], [13, 8]], Y, { ...a, lid: Y, sq: .78 }); round(l.plain, 9, 0, [[10, 6], [17, 10.5], [25, 10], [30, 5]], Y, { ...a, lid: Y }); box(l.plain, 17, -4, 16, 25, 4, 20, C('#ff8a24'), 0); box(l.plain, 12, -10, 20, 15, -9, 24, C('#2a2030'), 0); }), tub = mk(l => bucket(l.plain, 0, 0, -12, 1.15, { full: C('#f4efe6'), at: [0, 280, 24] }));
  const float = (m, x, y, s, k) => M.push((T, items, calm) => { const t = calm ? 0 : T; items.push({ model: m, x: x + Math.sin(t * .13 + k) * 26, y: y + Math.cos(t * .11 + k * 2) * 14, z: WATER + Math.sin(t * 1.5 + k) * 2.2, roll: Math.sin(t * 1.2 + k) * .07, face: k + Math.sin(t * .1 + k) * .6, scale: s }); });
  [[-250, 250], [-160, 330], [-70, 236], [40, 300], [96, 238], [170, 350], [330, 260], [420, 320], [-420, 280], [-330, 400], [540, 250], [-560, 250], [10, 420]].forEach(([x, y], i) => float(yuzu, x, y, .95 + (i % 3) * .12, i * 1.9)); float(duck, 118, 280, 1.25, 2.6); float(duck, -310, 250, 1, 5); float(tub, -120, 258, 1, 1.1); float(tub, 460, 280, 1, 4);

  /* ---------- water, the wet floor and the steam ---------- */
  const N = 64, nd = new Uint8Array(N * N), base = Array.from({ length: 4 }, (_, o) => { const s = 8 << o > 64 ? 64 : 8 << o; return { s, v: Array.from({ length: s * s }, () => rnd()) }; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let q = 0, a = .55, t = 0; for (const b of base) { const u = x / N * b.s, w = y / N * b.s, i = Math.floor(u), j = Math.floor(w), f = u - i, e = w - j, F = f * f * (3 - 2 * f), E = e * e * (3 - 2 * e), V = (m, n) => b.v[(n % b.s) * b.s + m % b.s]; q += a * ((V(i, j) * (1 - F) + V(i + 1, j) * F) * (1 - E) + (V(i, j + 1) * (1 - F) + V(i + 1, j + 1) * F) * E); t += a; a *= .5; } nd[y * N + x] = q / t * 255; }
  const noise = new T.DataTexture(nd, N, N, T.RedFormat); noise.wrapS = noise.wrapT = T.RepeatWrapping; noise.minFilter = noise.magFilter = T.LinearFilter; noise.needsUpdate = true;
  const U = { time: { value: 0 }, noise: { value: noise }, paint: { value: PIC.paint }, box: { value: new T.Vector4(MX[0], MZ[0], MX[1] - MX[0], MZ[1] - MZ[0]) }, dim: { value: 1 }, haze: { value: new T.Vector3(.5, .45, .5) } }, VS = 'varying vec3 vP; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const flatGeo = (x0, x1, y0, y1, z) => { const q = new T.PlaneGeometry(x1 - x0, y1 - y0); q.translate((x0 + x1) / 2, (y0 + y1) / 2, z); return q; }, up = (x0, x1, z0, z1, y) => { const q = new T.PlaneGeometry(x1 - x0, z1 - z0); q.rotateX(Math.PI / 2); q.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return q; };
  const water = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: VS, fragmentShader: `uniform float time, dim; uniform sampler2D noise, paint; uniform vec4 box; uniform vec3 haze; varying vec3 vP;
    float n(vec2 p) { return texture2D(noise, p).r; }
    void main() { vec2 q = floor(vP.xy / vec2(5., 4.)) * vec2(5., 4.); float a = n(q / vec2(420., 190.) + time * vec2(.012, .02)), b = n(q / vec2(230., 120.) - time * vec2(.02, .013)), w = a - b;
      vec3 d = normalize(vP - cameraPosition), r = normalize(vec3(d.x + w * .22, d.y, -d.z + w * .16)); vec3 h = vP + r * ((${WALL}. - vP.y) / max(.05, r.y)); vec2 u = (h.xz - box.xy) / box.zw;
      vec3 c = vec3(.16, .10, .09); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) c = texture2D(paint, u).rgb * .8; else if (u.y <= 0.) c = vec3(.20, .34, .40);
      vec3 deep = mix(vec3(.10, .33, .36), vec3(.22, .50, .50), smoothstep(.35, .7, a)); float f = .30 + .42 * pow(1. - abs(d.z), 4.); c = mix(deep, c, f);
      float line = smoothstep(.035, .0, abs(w - .03)) * smoothstep(.42, .6, b); c += vec3(.95, .80, .62) * line * .34;
      for (int i = -1; i < 2; i++) { float x = (vP.x - float(i) * 206. - d.x / d.y * (vP.y - 205.) * .12) / (20. + abs(w) * 220.); c += vec3(1., .55, .22) * exp(-x * x) * smoothstep(520., 190., vP.y) * (.16 + .3 * smoothstep(.02, .0, abs(w))); }
      c = mix(c, haze, smoothstep(300., 760., vP.y) * .42); gl_FragColor = vec4(c * dim, 1.);
      #include <colorspace_fragment>
    }` });
  const pour = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: VS, fragmentShader: `uniform float time, dim; uniform sampler2D noise; varying vec3 vP; varying vec2 vU; void main() { float s = texture2D(noise, vec2(floor(vU.x * 9.) / 9. * .7, floor(vU.y * 24.) / 24. * .35 + time * 1.15)).r, e = abs(vU.x - .5) * 2.; if (e > .82 + (s - .5) * .5) discard; gl_FragColor = vec4(mix(vec3(.45, .68, .74), vec3(1.), smoothstep(.45, .62, s)) * dim, .8);
      #include <colorspace_fragment>
    }` });
  /* sheets of steam standing one behind the other: thick where it leaves the water, thin and torn higher up */
  const steam = (y, z0, z1, o) => { const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, k: { value: new T.Vector4(o.a, o.s, o.rise, o.drift) }, at: { value: new T.Vector4(z0, z1, o.seed, o.low || 0) } }, vertexShader: VS, fragmentShader: `uniform float time, dim; uniform sampler2D noise; uniform vec4 k, at; uniform vec3 haze; varying vec3 vP;
      void main() { vec2 q = floor(vP.xz / 4.) * 4.; float h = clamp((q.y - at.x) / (at.y - at.x), 0., 1.); vec2 p = vec2(q.x * .62, q.y * .8) / (430. * k.y) + at.z;
        float b = texture2D(noise, p * .55 + time * vec2(k.w * .6, -k.z * .5)).r, a = texture2D(noise, p + (b - .5) * .34 + time * vec2(k.w, -k.z)).r, v = a * .62 + b * .38;
        float m = smoothstep(.30 + h * .30, .74 + h * .12, v + (1. - h) * .20) * (1. - smoothstep(.45, 1., h)) * smoothstep(0., .05 + at.w, h);
        float e = floor(m * k.x * 18. + .5) / 18.; if (e <= .01) discard; float l = exp(-pow((q.y - 350.) / 190., 2.)); gl_FragColor = vec4(mix(vec3(.80, .80, .93), vec3(1., .86, .70), .25 + l * .65) * mix(.82, 1.04, v) * dim, min(e, .8));
        #include <colorspace_fragment>
      }` }); return R.single(up(-X, X, z0, z1, y), mt, o.order); };
  const floorPic = canvas(96, 96, (k, w, h) => { const t = Array.from({ length: 16 }, () => [.80 + rnd() * .2, .70 + rnd() * .2]); dots(k, w, h, (x, y) => { const row = y >> 4, sx = x + (row % 2) * 24, i = ((sx / 48 | 0) % 2) + row * 2, j = y % 16 === 0 || sx % 48 === 0, q = t[i % 16], sp = rnd(); return j ? 'rgba(84,82,118,.9)' : `rgba(${[126, 130, 166].map(c => Math.round(c * (q[0] + (sp > .93 ? .08 : sp < .06 ? -.07 : 0) + (y % 16 === 1 ? .07 : 0)))).join()},${(q[1]).toFixed(2)})`; }); });
  const ft = tx(floorPic), fv = []; face(fv, [-X, -900, 0], [2 * X, 0, 0], [0, 900 + RIM[0], 0], [0, 0, 2 * X / 260, 1050 / 210], [1, 1, 1], 60, 24, p => 1 - .34 * Math.max(0, (p[1] - 95) / 55)); const fg = new T.BufferGeometry(), n = fv.length / 9, P = new Float32Array(n * 3), UV = new Float32Array(n * 2), CO = new Float32Array(n * 3), tc = new T.Color(); for (let i = 0; i < n; i++) { const o = i * 9; P.set([fv[o], fv[o + 1], fv[o + 2]], i * 3); UV.set([fv[o + 3], fv[o + 4]], i * 2); tc.setRGB(fv[o + 5], fv[o + 6], fv[o + 7], T.SRGBColorSpace); CO.set([tc.r, tc.g, tc.b], i * 3); } fg.setAttribute('position', new T.BufferAttribute(P, 3)); fg.setAttribute('uv', new T.BufferAttribute(UV, 2)); fg.setAttribute('color', new T.BufferAttribute(CO, 3));
  out.parts.push({ model: R.single(fg, R.retro(new T.MeshBasicMaterial({ map: ft, vertexColors: true, transparent: true, side: T.DoubleSide }), 1), -3) }, { model: R.single(flatGeo(-X, X, RIM[1], WALL, WATER), water, -2) }, { model: R.single(up(SP - 18, SP + 18, WATER, 122, 559), pour, -1) });
  /* soft light around the lanterns, the fridge, and light falling in from the windows */
  const glow = (x, y, z, w, h, c) => { const G = Geo(); G.quad([x - w, y, z - h], [x + w, y, z - h], [x + w, y, z + h], [x - w, y, z + h], hex(c), 0, [[0, 0], [1, 0], [1, 1], [0, 1]]); return G.v; };
  out.parts.push({ model: R.mesh([{ v: [...LAMPS.flatMap(p => [...glow(p.x, 203, p.z, 190, 170, '#6a3f1c'), ...glow(p.x, 160, p.z, 74, 80, '#6b4420')]), ...glow(FX, FY - 34, 62, 110, 110, '#1f3550')], tex: pool, add: true }]) });
  for (const [y, a, b, o] of [[640, WATER, 500, { a: .46, s: 1.5, rise: .030, drift: .010, seed: .1, order: 6 }], [500, WATER, 380, { a: .56, s: 1.15, rise: .040, drift: -.012, seed: .37, order: 7 }], [360, WATER, 300, { a: .60, s: .95, rise: .052, drift: .014, seed: .62, order: 8 }], [236, WATER, 235, { a: .60, s: .8, rise: .062, drift: -.010, seed: .83, order: 9 }], [118, 0, 130, { a: .66, s: .9, rise: .022, drift: .030, seed: .21, order: 10, low: .4 }], [-110, 0, 96, { a: .72, s: .85, rise: .016, drift: -.034, seed: .55, order: 12, low: .5 }], [-300, -10, 120, { a: .62, s: 1.2, rise: .012, drift: .030, seed: .9, order: 13, low: .5 }]]) out.parts.push({ model: steam(y, a, b, o), extra: o.order === 6 || o.order === 8 || o.order === 13 });
  out.frame = (t, night, haze, calm) => { U.time.value = calm ? 12 : t; U.dim.value = 1 - .22 * night; U.haze.value.set(...haze); };
  /* everything to draw this time. people: the characters, they get a reflection too */
  out.thin = false; // fewer sheets of steam, for a slow computer
  out.items = (t, people, calm) => { const it = out.parts.filter(p => !(out.thin && p.extra)).map(p => ({ model: p.model, pick: false })), mv = []; for (const f of M) f(t, mv, calm); it.push({ model: mainRoom, flip: true, pick: false }); for (const q of [...mv, ...people]) { it.push(q); if (q.both || people.includes(q)) it.push({ ...q, flip: true, ink: null, tips: null }); } return it; };
  return out; }
root.Bath = { build };
})(window);
