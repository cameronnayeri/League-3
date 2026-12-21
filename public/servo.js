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

function body() {
  const L = D.upper, F = D.fore;
  return { name: 'Servo', shade: [1.12, .62], ink: INK,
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
const POSES = {
  idle: { yaw: 0, sh: 95, el: -105, wr: 18, up: D.upper, fo: D.fore, drop: 0 },
  aim: { yaw: 0, sh: 45, el: -65, wr: 20, up: D.upper, fo: D.fore, drop: 0 },
  e: { yaw: 0, sh: 0, el: 0, wr: 0, up: 116, fo: 116, drop: 0 },
  r: { yaw: 0, sh: 34, el: -70, wr: 40, up: D.upper, fo: D.fore, drop: -10 },
};
/* a pose as bone turns for gfx.js. Lengths move the next pivot along the link, nothing is stretched */
const W = d => [0, 0, 0, 0, 0, -d], bones = p => ({ root: [0, 0, 0, 0, 0, p.drop], wheelFL: W(p.drop), wheelFR: W(p.drop), wheelBL: W(p.drop), wheelBR: W(p.drop), turret: [0, 0, p.yaw, 0, 0, 0], shoulder: [p.sh, 0, 0, 0, 0, 0], elbow: [p.el, 0, 0, 0, p.up - D.upper, 0], wrist: [p.wr, 0, 0, 0, p.fo - D.fore, 0] });
/* where the muzzle and each lens are in the world. x, y: where he stands. face: the model's turn as world.js gives it (faceOf) */
function rig(p, x, y, z, face) {
  const yaw = face + p.yaw * RAD, fx = -Math.sin(yaw), fy = Math.cos(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw); // forward and right on the street
  const a1 = p.sh * RAD, a2 = a1 + p.el * RAD, a3 = a2 + p.wr * RAD, sz = z + D.shoulder + p.drop;
  const ex = p.up * Math.cos(a1), ez = sz + p.up * Math.sin(a1), wx = ex + p.fo * Math.cos(a2), wz = ez + p.fo * Math.sin(a2);
  const along = (d, h) => [x + fx * d, y + fy * d, h], hc = Math.cos(a3), hs = Math.sin(a3);
  const ring = along(wx + D.face * hc, wz + D.face * hs), dir = [fx * hc, fy * hc, hs], up = [-fx * hs, -fy * hs, hc];
  const ap = LENS.map(([lx, lz]) => ({ x: ring[0] + rx * lx + up[0] * lz, y: ring[1] + ry * lx + up[1] * lz, z: ring[2] + up[2] * lz, dir }));
  return { yaw, pitch: a3, ring, dir, ap, muzzle: along(wx + D.head * hc, wz + D.head * hs), elbow: along(ex, ez), wrist: along(wx, wz), reach: p.up + p.fo + D.head };
}
root.ServoRig = { D, C, INK, POSES, body, lenses, bones, rig };
})(typeof window !== 'undefined' ? window : globalThis);
