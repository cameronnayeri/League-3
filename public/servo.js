'use strict';
/* Servo's model, built in code from the shapes in gfx.js, and the poses it can hold. Drawing only: nothing here changes the rules.
   The body is one recipe with bones: root (the chassis), four wheels, turret (turns around z), shoulder, elbow and wrist (bend around x).
   The six lenses are a second, small recipe in seven versions (0 to 6 lit), placed on the muzzle each frame, so every Servo can light his own.
   Lens i is the emitter the rules call i (ap in champs.js): 0 at the top, then round the ring, 60 degrees apart, centre empty.
   The model faces +y, z is up, +x is his right. One unit is one game unit. */
(root => {
const D = {
  wheelR: 24, shoulder: 92, upper: 104, fore: 104, head: 88, // the shoulder pivot is 92 above the street, over the turn axis
  ring: 19.5, lensR: 9, face: 84, // lenses: how far from the middle, how big, and how far in front of the wrist they sit (the muzzle rim ends at 88)
};
/* colours. Honey and ivory armour, a graphite spine, dark lenses that still read, cyan when lit */
const C = { h: '#e9a83c', h2: '#c98a2c', i: '#efe2c6', g: '#3d3f47', g2: '#2a2b31', m: '#1d1e23', off: '#24414c', bez: '#15161a', on: '#7ff4ff', core: '#e6ffff' };
const RAD = Math.PI / 180, INK = { width: 2.6, color: '#17130f' };
/* parts helpers: X, Y, Z are the axis a round part runs along */
const cylX = (bone, at, r, h, c, n = 10, o = {}) => ({ bone, s: 'cyl', at, r, h, n, rot: [0, 90, 0], c, turn: 180 / n, ...o });
const cylY = (bone, at, r, h, c, n = 10, o = {}) => ({ bone, s: 'cyl', at, r, h, n, rot: [-90, 0, 0], c, turn: 180 / n, ...o });
const box = (bone, at, size, c, o = {}) => ({ bone, s: 'box', at, size, c, ...o });
/* an eight sided tube along y with chamfered ends: rings [y, radius] */
const tubeY = (bone, rings, c, n = 8, o = {}) => ({ bone, s: 'loft', n, turn: 22.5, rot: [-90, 0, 0], at: [0, 0, 0], loft: rings.map(([y, r, r2]) => [y, r, r2 ?? r]), c, ...o });

/* A: the stage 2A model, kept to compare against */
function body1() {
  const L = D.upper, F = D.fore;
  return { name: 'Servo A', shade: [1.12, .62], ink: INK,
    bones: { root: [null, 0, 0, 0], wheelFL: ['root', -50, 46, D.wheelR], wheelFR: ['root', 50, 46, D.wheelR], wheelBL: ['root', -50, -46, D.wheelR], wheelBR: ['root', 50, -46, D.wheelR],
      turret: ['root', 0, 0, 66], shoulder: ['turret', 0, 0, D.shoulder - 66], elbow: ['shoulder', 0, L, 0], wrist: ['elbow', 0, F, 0] },
    colors: C,
    parts: [
      /* chassis: a dark frame, a chamfered honey hull 148 long, skirts over the wheels, an ivory panel at the front, a seam at the back */
      box('root', [0, 0, 20], [92, 136, 16], 'g2'),
      box('root', [0, 2, 43], [108, 148, 30], 'h', { taper: [.84, .86] }),
      box('root', [0, 2, 59.5], [88, 120, 3], 'h2', { taper: [.92, .92] }),
      box('root', [57, 0, 38], [12, 132, 24], 'h', { taper: [.55, .92] }), box('root', [-57, 0, 38], [12, 132, 24], 'h', { taper: [.55, .92] }),
      box('root', [0, 74, 36], [62, 8, 22], 'i', { taper: [.9, .7], shift: [0, -1.5] }),
      box('root', [0, -73, 38], [70, 6, 18], 'g', { taper: [.9, .7] }),
      box('root', [33, 76, 30], [18, 5, 10], 'g'), box('root', [-33, 76, 30], [18, 5, 10], 'g'),
      /* wheels, each on its own bone so they can roll later */
      ...['FL', 'FR', 'BL', 'BR'].flatMap(w => { const b = 'wheel' + w, s = w[1] === 'L' ? -1 : 1; return [cylX(b, [0, 0, 0], D.wheelR, 18, 'm', 10), cylX(b, [s * 9.5, 0, 0], 10, 3, 'g', 6)]; }),
      /* the turret ring */
      cylY('turret', [0, 0, -2], 0, 0, 'g', 12, { s: 'loft', rot: [0, 0, 0], at: [0, 0, 0], loft: [[-7, 48, 48], [-3, 50, 50], [0, 46, 46], [6, 42, 42]] }),
      /* the yoke: two honey cheeks, big ivory pivot caps, graphite between */
      box('turret', [0, -4, 16], [34, 44, 30], 'g'),
      box('turret', [26, 0, 18], [13, 60, 42], 'h', { taper: [1, .62] }), box('turret', [-26, 0, 18], [13, 60, 42], 'h', { taper: [1, .62] }),
      cylX('turret', [34, 0, 26], 21, 6, 'i', 10), cylX('turret', [-34, 0, 26], 21, 6, 'i', 10),
      cylX('turret', [38, 0, 26], 8, 4, 'g', 8), cylX('turret', [-38, 0, 26], 8, 4, 'g', 8),
      /* upper arm, shoulder to elbow along +y: a graphite spine between honey shells with ivory insets */
      cylX('shoulder', [0, 0, 0], 15, 40, 'g', 10),
      box('shoulder', [0, L / 2, -2], [22, L, 18], 'g'),
      box('shoulder', [15, L / 2 + 4, 0], [9, L - 14, 34], 'h', { taper: [1, .72] }), box('shoulder', [-15, L / 2 + 4, 0], [9, L - 14, 34], 'h', { taper: [1, .72] }),
      box('shoulder', [20, L / 2 + 6, 0], [2.5, L * .42, 16], 'i'), box('shoulder', [-20, L / 2 + 6, 0], [2.5, L * .42, 16], 'i'),
      cylX('shoulder', [20, L, 0], 17, 5, 'i', 10), cylX('shoulder', [-20, L, 0], 17, 5, 'i', 10),
      /* forearm, elbow to wrist: graphite with a honey cover on top and a rod underneath */
      cylX('elbow', [0, 0, 0], 13, 32, 'g', 10),
      box('elbow', [0, F / 2, 0], [18, F, 16], 'g2'),
      box('elbow', [0, F / 2 + 6, 11], [26, F * .66, 9], 'h', { taper: [.75, .9] }),
      box('elbow', [0, F / 2 + 6, 16], [14, F * .4, 2], 'i'),
      cylY('elbow', [0, F / 2, -13], 3.5, F * .7, 'g', 6),
      /* wrist and head: a knuckle, an oversized eight sided barrel, ivory panels on its sides, a dark faceted muzzle */
      cylX('wrist', [0, 0, 0], 17, 34, 'h', 10),
      box('wrist', [0, 9, 0], [30, 16, 30], 'g'),
      tubeY('wrist', [[14, 32], [21, 41], [72, 41], [78, 38]], 'h'),
      box('wrist', [38.5, 46, 0], [3, 36, 26], 'i'), box('wrist', [-38.5, 46, 0], [3, 36, 26], 'i'),
      box('wrist', [0, 44, 39], [24, 32, 6], 'h2', { taper: [.8, .8] }),
      tubeY('wrist', [[76, 40], [79, 43], [85, 42], [88, 37]], 'm', 10, { cap: false }),
      tubeY('wrist', [[82, 39], [83.5, 39]], 'g2', 10) ] };
}
/* ---------- B and C: the refined model (stage 2A.1). Same bones and link lengths, a new build ---------- */
const C2 = { h: '#e6a940', h2: '#c58a33', i: '#eee0c4', g: '#47484f', g2: '#303137', m: '#222327', d: '#17171b' };
/* a flat outline pushed along one axis. poly: points in the plane across that axis, as [a, b]:
   along x the plane is (y, z), along y it is (x, z), along z it is (x, y). rings: [where along the axis, scale a, scale b] */
const ROT = { x: [0, 90, 0], y: [-90, 0, 0], z: [0, 0, 0] };
const toLocal = (ax, a, b) => ax === 'x' ? [-b, a] : ax === 'y' ? [a, -b] : [a, b];
function prism(bone, ax, at, poly, rings, c, o = {}) {
  const P = poly.map(([a, b]) => toLocal(ax, a, b)), R = rings.map(([t, sa, sb]) => { sb = sb ?? sa; return ax === 'x' ? [t, sb, sa] : [t, sa, sb]; });
  return { bone, s: 'prism', at, rot: ROT[ax], poly: P, rings: R, c, ...o };
}
/* a rectangle w by h with its corners cut by k */
const crect = (w, h, k) => { const W = w / 2, H = h / 2; return [[-W + k, -H], [W - k, -H], [W, -H + k], [W, H - k], [W - k, H], [-W + k, H], [-W, H - k], [-W, -H + k]]; };
/* a block with chamfered corners and bevelled ends: w by h across the axis, len along it, bevel b */
const slab = (bone, ax, at, w, h, len, k, b, c, o = {}) => prism(bone, ax, at, crect(w, h, k), [[-len / 2, (w - 2 * b) / w, (h - 2 * b) / h], [-len / 2 + b, 1, 1], [len / 2 - b, 1, 1], [len / 2, (w - 2 * b) / w, (h - 2 * b) / h]], c, o);
/* a plate from an outline in its own plane, thick t, with bevelled faces */
const plate = (bone, ax, at, poly, t, b, c, o = {}) => { const sz = Math.min(...[0, 1].map(k => Math.max(...poly.map(q => q[k])) - Math.min(...poly.map(q => q[k])))), s = (sz - 2 * b) / sz; return prism(bone, ax, at, poly, [[-t / 2, s], [-t / 2 + b, 1], [t / 2 - b, 1], [t / 2, s]], c, o); };
/* a round thing along an axis, from rings [where, radius] */
const round = (bone, ax, at, rings, c, n = 12, o = {}) => ({ bone, s: 'loft', n, turn: 180 / n, at, rot: ax === 'x' ? [0, 90, 0] : ax === 'y' ? [-90, 0, 0] : [0, 0, 0], loft: rings.map(([t, r]) => [t, r, r]), c, ...o });
/* a joint cap along x: an ivory rim with a dark recessed centre. side: +1 faces +x */
const cap = (bone, x, y, z, r, side, c = 'i') => [round(bone, 'x', [x, y, z], [[0, r], [3 * side, r], [5.5 * side, r - 4], [5.5 * side, r * .42], [3.5 * side, r * .42]].map(([t, q]) => [t * 1, q]), c, 14), round(bone, 'x', [x + 3.7 * side, y, z], [[-.3, r * .4], [.3, r * .4]], 'd', 10)];

function body2(shade) {
  const L = D.upper, F = D.fore;
  /* fender outline in (y, z) around its wheel: low at the ends, a flat top, chamfered */
  const fender = (front) => front ? [[-30, -10], [26, -10], [33, -2], [30, 8], [20, 13], [-22, 13], [-31, 4]] : [[-26, -10], [30, -10], [31, 4], [22, 13], [-20, 13], [-30, 8], [-33, -2]];
  const parts = [
    /* undercarriage: a dark recessed frame, with graphite skirts between the wheels */
    slab('root', 'y', [0, 0, 27], 66, 24, 138, 7, 4, 'g2'),
    slab('root', 'y', [44, 0, 34], 10, 22, 34, 3, 2, 'g'), slab('root', 'y', [-44, 0, 34], 10, 22, 34, 3, 2, 'g'),
    /* the deck between the fenders, and the rear block */
    slab('root', 'y', [0, -4, 52], 74, 22, 120, 8, 4, 'h'),
    slab('root', 'y', [0, -60, 50], 70, 30, 26, 7, 4, 'h'),
    /* the rear housing: a graphite box on top, its back face darker */
    slab('root', 'y', [0, -55, 72], 54, 18, 30, 5, 3, 'g'),
    slab('root', 'y', [0, -71.5, 71], 44, 11, 3, 3, 1, 'g2'),
    /* the ivory front bumper, standing out from the deck, corners cut */
    slab('root', 'y', [0, 66, 36], 62, 30, 20, 8, 4, 'i'),
    /* the stepped turret platform */
    round('root', 'z', [0, 0, 62], [[0, 50], [3, 54], [8, 54], [10, 50]], 'g2', 16),
    round('turret', 'z', [0, 0, 0], [[-6, 47], [3, 47], [5, 44], [9, 44], [11, 41]], 'g', 16),
  ];
  /* four chunky wheels and their fenders */
  for (const w of ['FL', 'FR', 'BL', 'BR']) { const b = 'wheel' + w, sx = w[1] === 'L' ? -1 : 1, front = w[0] === 'F', yc = front ? 44 : -44;
    parts.push(round(b, 'x', [0, 0, 0], [[-11, 20], [-8.5, 25], [8.5, 25], [11, 20]], 'm', 14),
      round(b, 'x', [sx * 11, 0, 0], [[0, 13], [sx * 2, 11]], 'g', 10), round(b, 'x', [sx * 12.5, 0, 0], [[0, 5], [sx * 1.5, 4]], 'd', 8),
      plate('root', 'x', [sx * 51, yc, 47], fender(front), 28, 3.5, 'h')); }
  parts.push(
    /* the yoke: two shaped cheeks on the turret, ivory caps over the shoulder pivot */
    ...[1, -1].flatMap(sx => [plate('turret', 'x', [sx * 27, 0, 22], [[-22, -14], [22, -14], [27, -4], [27, 12], [17, 26], [-17, 26], [-27, 12], [-27, -4]], 12, 3, 'h'), ...cap('turret', sx * 33, 0, 26, 24, sx)]),
    round('turret', 'x', [0, 0, 26], [[-21, 21], [21, 21]], 'g', 12),
    /* upper arm, along +y. Inside of the fold is -z. Broad yellow plates near the shoulder, a graphite spine between them, a piston on the inside */
    round('shoulder', 'x', [0, 0, 0], [[-20, 19], [20, 19]], 'g2', 12),
    slab('shoulder', 'y', [0, L / 2, 2], 20, 22, L - 8, 5, 3, 'g'),
    slab('shoulder', 'y', [0, L / 2 + 2, 13], 30, 7, L - 34, 3, 2.5, 'h'),
    ...[1, -1].flatMap(sx => [plate('shoulder', 'x', [sx * 15.5, 0, 0], [[-16, -18], [24, -23], [76, -19], [L + 15, -13], [L + 20, 0], [L + 15, 13], [76, 17], [24, 22], [-16, 18], [-23, 0]], 8, 2.5, 'h'), ...cap('shoulder', sx * 19.5, L, 0, 18, sx)]),
    round('shoulder', 'y', [0, 0, -17], [[14, 6], [46, 6]], 'g', 8), round('shoulder', 'y', [0, 0, -17], [[44, 3.2], [92, 3.2]], 'g2', 6),
    /* forearm: a graphite core, a tapered yellow shell on top, a rod underneath, and a fork with caps at the wrist */
    round('elbow', 'x', [0, 0, 0], [[-11, 16], [11, 16]], 'g2', 12),
    slab('elbow', 'y', [0, F / 2 - 4, -2], 24, 22, F - 22, 6, 3, 'g'),
    prism('elbow', 'y', [0, 0, 0], [[-19, 2], [19, 2], [23, 12], [16, 25], [-16, 25], [-23, 12]], [[8, .84], [13, 1], [62, 1], [82, .74]], 'h'),
    round('elbow', 'y', [0, 0, -13], [[12, 3.5], [84, 3.5]], 'g2', 6),
    ...[1, -1].flatMap(sx => [plate('elbow', 'x', [sx * 16, 0, 0], [[F - 34, -13], [F - 2, -16], [F + 8, -9], [F + 8, 9], [F - 2, 16], [F - 34, 13]], 6, 2, 'h'), ...cap('elbow', sx * 19, F, 0, 13, sx, 'g')]),
    /* wrist: a knuckle, then a stepped collar into the head */
    round('wrist', 'x', [0, 0, 0], [[-13, 13], [13, 13]], 'g2', 10),
    round('wrist', 'y', [0, 0, 0], [[2, 15], [7, 18], [7, 24], [10, 26], [14, 26]], 'g', 12),
    /* the head: tapered back, two raised yellow bands, the middle set in with ivory armour flush on its sides, a stepped dark muzzle */
    round('wrist', 'y', [0, 0, 0], [[11, 26], [17, 40], [22, 45]], 'h', 8),
    round('wrist', 'y', [0, 0, 0], [[21, 46], [23, 50], [31, 50], [33, 46]], 'h', 8),
    round('wrist', 'y', [0, 0, 0], [[31, 44.5], [64, 44.5]], 'h2', 8),
    round('wrist', 'y', [0, 0, 0], [[62, 46], [64, 50], [72, 50], [76, 47]], 'h', 8),
    ...[1, -1].map(sx => prism('wrist', 'x', [sx * 43.6, 47.5, 0], crect(30, 34, 4), [[-2.6 * sx, .86, .9], [-.6 * sx, 1, 1], [1.8 * sx, 1, 1], [2.7 * sx, .88, .92]], 'i')),
    slab('wrist', 'y', [0, 47.5, 43.8], 28, 5.4, 30, 3, 1.8, 'h'),
    round('wrist', 'y', [0, 0, 0], [[74, 45], [76, 51.5], [84, 51.5], [88, 47.5], [88, 40], [85.6, 40], [85.6, 35], [83, 35]], 'm', 12),
  );
  const rec = { name: 'Servo', shade, ink: INK, colors: C2, parts,
    bones: { root: [null, 0, 0, 0], wheelFL: ['root', -51, 44, 25], wheelFR: ['root', 51, 44, 25], wheelBL: ['root', -51, -44, 25], wheelBR: ['root', 51, -44, 25],
      turret: ['root', 0, 0, 66], shoulder: ['turret', 0, 0, D.shoulder - 66], elbow: ['shoulder', 0, L, 0], wrist: ['elbow', 0, F, 0] } };
  if (!Array.isArray(shade)) rec.tint = shadeIn; // C: recesses darkened, baked into the colours
  return rec;
}
/* cheap ambient occlusion, worked out once from the model at rest (arm straight forward): darker near the street, inside joints and round the turret base */
const JOINTS = [[0, 92], [104, 92], [208, 92]], clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function shadeIn(v, p, col) { const [x, y, z] = v; let f = 1;
  if (/^(root|wheel)/.test(p.bone)) f *= .58 + .42 * clamp01((z - 4) / 42);
  if (p.bone === 'root' && z > 54 && Math.hypot(x, y) < 60) f *= .82;
  if (Math.abs(x) < 17) for (const [jy, jz] of JOINTS) { const d = Math.hypot(y - jy, z - jz); if (d < 30) f *= .6 + .4 * d / 30; }
  if (p.c === 'h2') f *= .9;
  return col.map(c => c * f); }
const POSES2 = {
  idle: { yaw: 0, sh: 118, el: -133, wr: 19, up: D.upper, fo: D.fore, drop: 0 },
  aim: { yaw: 0, sh: 45, el: -65, wr: 20, up: D.upper, fo: D.fore, drop: 0 },
  e: { yaw: 0, sh: 0, el: 0, wr: 0, up: 116, fo: 116, drop: 0 },
  r: { yaw: 0, sh: 34, el: -70, wr: 40, up: D.upper, fo: D.fore, drop: -10 },
};

/* the lenses, as one ring. lit: how many are on, lens 0 first */
function lenses(lit) {
  const parts = [];
  for (let i = 0; i < 6; i++) { const a = i * 60 * RAD, x = Math.sin(a) * D.ring, z = Math.cos(a) * D.ring, on = i < lit;
    parts.push(cylY('root', [x, -.5, z], D.lensR + 2.5, 2.4, 'bez', 10), cylY('root', [x, .9, z], D.lensR, 1.6, on ? 'on' : 'off', 10), ...(on ? [cylY('root', [x, 1.9, z], D.lensR * .42, .6, 'core', 8)] : [])); }
  return { name: 'Servo lenses', bones: { root: [null, 0, 0, 0] }, colors: C, parts };
}
/* where each lens sits on the ring, in the ring's own space (x right, z up) */
const LENS = Array.from({ length: 6 }, (_, i) => [Math.sin(i * 60 * RAD) * D.ring, Math.cos(i * 60 * RAD) * D.ring]);

/* poses: turn of the turret (degrees, + to his left), shoulder angle from flat (+ is up), elbow and wrist bends, and the two arm lengths.
   E is the arm straight out, with both links at 116, so the muzzle is 320 from the middle. R is low and braced: the hull sinks 10 on its wheels */
const POSES1 = {
  idle: { yaw: 0, sh: 95, el: -105, wr: 18, up: D.upper, fo: D.fore, drop: 0 },
  aim: { yaw: 0, sh: 45, el: -65, wr: 20, up: D.upper, fo: D.fore, drop: 0 },
  e: { yaw: 0, sh: 0, el: 0, wr: 0, up: 116, fo: 116, drop: 0 },
  r: { yaw: 0, sh: 34, el: -70, wr: 40, up: D.upper, fo: D.fore, drop: -10 },
};
/* a pose as bone turns for gfx.js. Lengths move the next pivot along the link, nothing is stretched */
const W = d => [0, 0, 0, 0, 0, -d], bones = p => ({ root: [0, 0, 0, 0, 0, p.drop], wheelFL: W(p.drop), wheelFR: W(p.drop), wheelBL: W(p.drop), wheelBR: W(p.drop), turret: [0, 0, p.yaw, 0, 0, 0], shoulder: [p.sh, 0, 0, 0, 0, 0], elbow: [p.el, 0, 0, 0, p.up - D.upper, 0], wrist: [p.wr, 0, 0, 0, p.fo - D.fore, 0] });
/* where the muzzle and each lens are in the world. x, y: where he stands. face: the model's turn as world.js gives it (faceOf) */
function rig(p, x, y, z, face, v = SR.use) { const FACE = VERS[v].face;
  const yaw = face + p.yaw * RAD, fx = -Math.sin(yaw), fy = Math.cos(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw); // forward and right on the street
  const a1 = p.sh * RAD, a2 = a1 + p.el * RAD, a3 = a2 + p.wr * RAD, sz = z + D.shoulder + p.drop;
  const ex = p.up * Math.cos(a1), ez = sz + p.up * Math.sin(a1), wx = ex + p.fo * Math.cos(a2), wz = ez + p.fo * Math.sin(a2);
  const along = (d, h) => [x + fx * d, y + fy * d, h], hc = Math.cos(a3), hs = Math.sin(a3);
  const ring = along(wx + FACE * hc, wz + FACE * hs), dir = [fx * hc, fy * hc, hs], up = [-fx * hs, -fy * hs, hc];
  const ap = LENS.map(([lx, lz]) => ({ x: ring[0] + rx * lx + up[0] * lz, y: ring[1] + ry * lx + up[1] * lz, z: ring[2] + up[2] * lz, dir }));
  return { yaw, pitch: a3, ring, dir, ap, muzzle: along(wx + D.head * hc, wz + D.head * hs), elbow: along(ex, ez), wrist: along(wx, wz), reach: p.up + p.fo + D.head };
}
/* the three to compare. A is stage 2A, B the new build with A's shading, C the new build with the painted shading. The game draws use */
const VERS = { a: { name: 'A: stage 2A', body: body1, poses: POSES1, face: 84 }, b: { name: 'B: new build', body: () => body2([1.12, .62]), poses: POSES2, face: 83.3 }, c: { name: 'C: new build and shading', body: () => body2({ paint: 1 }), poses: POSES2, face: 83.3 } };
const SR = root.ServoRig = { D, C, INK, VERS, use: 'c', lenses, bones, rig, poses: () => VERS[SR.use].poses, body: v => VERS[v || SR.use].body() };
})(typeof window !== 'undefined' ? window : globalThis);
