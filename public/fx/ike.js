'use strict';
/* Ike: steel glints on his stabs, katana crescents and blood, the red X of his mark and its pop, the sneak glint on his Q, the backstab marker on a champion's back and its crit,
   and his heart rip: a red burst and the heart flying back to his hand. A first pass made in code (no Midjourney pictures yet), every number and color in the Effects tab under Ike.
   His katana is part of his model (the sheath hides during E's attacks, see hide in his look). ike(e) takes his show events and returns true when it drew them, so the flat mark on the street is left out.
   Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).ike = env => {
const { shape, INK, faceOf, fx, set, sheet, addMesh, glow, softGlow, FACE, hex, fly, clamp, rnd, starOf, lumpOf, puff, pop, kick, dustAt, SMOKE, FLAME, npic, R } = env;

fx('Ike: stabs and slashes', [['ik.stabLen', 'Stab glint length', 150, 0, 500, 5, ' units'], ['ik.stabW', 'Stab glint width', 12, 1, 60, .5, ' units'], ['ik.stabLife', 'Stab glint stays', .2, .03, 1, .01, ' s'], ['ik.z', 'Height of the glints and cuts', 100, 0, 250, 1, ' units'],
  ['ik.slashR', 'Katana crescent size', 125, 0, 400, 1, ' units'], ['ik.slashArc', 'How far round the crescent goes', 150, 30, 300, 5, ' degrees'], ['ik.slashThick', 'Crescent thickness', .2, .02, .8, .01, ' x'], ['ik.slashTilt', 'Crescent tilt', 35, 0, 80, 1, ' degrees'], ['ik.slashLife', 'Crescent stays', .22, .03, 1, .01, ' s'],
  ['ik.glowW', 'Glow width', 2.6, 1, 6, .05, ' x'], ['ik.glowS', 'Glow strength', .7, 0, 2, .01, ' x'], ['ik.twinkle', 'Twinkle on the blade tip', 56, 0, 200, 1, ' units'], ['ik.sparks', 'Sparks on a hit', 4, 0, 30, 1, ''],
  ['ik.cSteel', 'Steel color', '#f2f8ff', 0, 0, 0, 'color'], ['ik.cSteelGlow', 'Steel glow color', '#6fb6ff', 0, 0, 0, 'color']]);
fx('Ike: blood', [['ik.blood', 'Drops on a stab', 7, 0, 60, 1, ''], ['ik.bloodSlash', 'Drops on a katana cut', 12, 0, 60, 1, ''], ['ik.bloodPop', 'Drops when the mark pops', 26, 0, 80, 1, ''], ['ik.bloodSize', 'Drop size', 1, 0, 4, .05, ' x'], ['ik.bloodFly', 'How far it flies', 1, 0, 4, .05, ' x'], ['ik.splat', 'Splat size', 42, 0, 200, 1, ' units'],
  ['ik.cBlood', 'Blood color', '#c3162e', 0, 0, 0, 'color'], ['ik.cBloodDark', 'Dark blood color', '#6a0a1a', 0, 0, 0, 'color']]);
fx('Ike: mark and pop', [['ik.markSize', 'Red X over a full mark', 46, 0, 200, 1, ' units'], ['ik.markZ', 'Its height', 215, 0, 400, 1, ' units'], ['ik.markLife', 'It pops up for', .55, .05, 2, .01, ' s'], ['ik.popLen', 'Pop: X cut length', 230, 0, 600, 5, ' units'], ['ik.popW', 'Pop: X cut width', 16, 1, 80, .5, ' units'],
  ['ik.popLife', 'Pop: X cut stays', .3, .05, 1.5, .01, ' s'], ['ik.popRing', 'Pop: red ring size', 140, 0, 400, 1, ' units'], ['ik.cMark', 'Mark color', '#ff2a4a', 0, 0, 0, 'color'], ['ik.cMarkDark', 'Mark outline color', '#2a0710', 0, 0, 0, 'color']]);
fx('Ike: switchblade Q', [['ik.qGlint', 'Glints on the blade while charging, a second', 3, 0, 20, .5, ''], ['ik.qLen', 'Dash streak width', 34, 0, 150, 1, ' units'], ['ik.qLife', 'Dash streak stays', .24, .05, 1.5, .01, ' s'], ['ik.qLines', 'Speed lines on the dash', 8, 0, 40, 1, '']]);
fx('Ike: backstab W', [['ik.bsSize', 'Marker on their back', 30, 0, 150, 1, ' units'], ['ik.bsZ', 'Its height', 120, 0, 300, 1, ' units'], ['ik.bsBack', 'How far behind them', 48, 0, 150, 1, ' units'], ['ik.bsBlood', 'Blood when it is used', 22, 0, 80, 1, ''], ['ik.bsFlash', 'Flash when it is used', 1.8, 0, 6, .05, ' x'],
  ['ik.healBits', 'Red wisps when he heals', 8, 0, 40, 1, ''], ['ik.cBack', 'Marker color', '#ff2a4a', 0, 0, 0, 'color'], ['ik.cBackLight', 'Marker shine color', '#ffe0a0', 0, 0, 0, 'color']]);
fx('Ike: katana E', [['ik.drawFlash', 'Flash when he draws the katana', 70, 0, 300, 1, ' units'], ['ik.eLines', 'Speed lines on the dash', 10, 0, 40, 1, ''], ['ik.eDust', 'Dust on the dash', 6, 0, 30, 1, '']]);
fx('Ike: heart rip R', [['ik.rLines', 'Speed lines on the dash', 10, 0, 40, 1, ''], ['ik.ripBlood', 'Blood on the kill', 40, 0, 120, 1, ''], ['ik.ripHeart', 'Heart size', 40, 0, 150, 1, ' units'], ['ik.ripFlash', 'Flash on the kill', 3, 0, 8, .05, ' x'], ['ik.ripRing', 'Red ring on the kill', 220, 0, 600, 5, ' units'], ['ik.cHeart', 'Heart color', '#d81e3a', 0, 0, 0, 'color']]);

const IS = set('ik'), IK = { v: -1 };
const card = draw => { const P = [], Fc = [], fan = (pts, col, d) => { const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]), b = P.length; P.push(FACE(c[0], c[1], d)); for (const q of pts) P.push(FACE(q[0], q[1], d)); for (let i = 0; i < pts.length; i++) Fc.push([b, b + 1 + i, b + 1 + (i + 1) % pts.length, col]); }; draw(fan); return glow(P, Fc); };
function ikBuild() { if (IK.v === env.fxVer) return IK; if (IK.streak) for (const m of [IK.streak, IK.streakGlow, IK.twinkle, IK.redStar, IK.flash, IK.redFlash, IK.drop, IK.splat, IK.x, IK.heart, IK.back, IK.redRing, ...IK.cres.flat()]) R.drop(m); IK.v = env.fxVer;
  const steel = hex(IS.cSteel), sg = hex(IS.cSteelGlow);
  /* a glint: lies along y, pointed at both ends, the sharp end at y = 0. A white core and a wider soft glow */
  IK.streak = sheet([[0, 0, 0], [-.1, 1, 1], [-.55, .55, .8], [-1, 0, 0]], [[-1, 0], [-.3, 1], [.3, 1], [1, 0]], steel);
  IK.streakGlow = sheet([[.05, 0, 0], [-.12, 1, IS.glowS], [-.6, .6, IS.glowS * .7], [-1.05, 0, 0]], [[-1, 0], [0, 1], [1, 0]], sg);
  /* the katana crescent: an arc of radius 1 round +y, fat in the middle, tilted to one side or the other about its forward line (t = 1 or -1) */
  IK.cres = [1, -1].map(t => { const tilt = IS.slashTilt * Math.PI / 180 * t, A = IS.slashArc * Math.PI / 180, mk = (wk, cols) => { const v = [], n = 18, at = (a, r) => { const x = Math.sin(a) * r, y = Math.cos(a) * r; return [x * Math.cos(tilt), y, x * Math.sin(tilt)]; }, put = (p, c, k) => v.push(p[0], p[1], p[2], 0, 0, c[0] * k, c[1] * k, c[2] * k, -2);
      for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, a0 = -A / 2 + A * u0, a1 = -A / 2 + A * u1, f = u => Math.sin(Math.PI * u) ** .7 * IS.slashThick * wk + .002;
        for (const [o0, k0, o1, k1] of cols) { put(at(a0, 1 + f(u0) * o0), ...k0); put(at(a0, 1 + f(u0) * o1), ...k1); put(at(a1, 1 + f(u1) * o1), ...k1); put(at(a0, 1 + f(u0) * o0), ...k0); put(at(a1, 1 + f(u1) * o1), ...k1); put(at(a1, 1 + f(u1) * o0), ...k0); } } return addMesh(v); };
    return [mk(1, [[-.5, [steel, 1], .5, [steel, 1]]]), mk(IS.glowW, [[-.5, [sg, 0], 0, [sg, IS.glowS]], [0, [sg, IS.glowS], .5, [sg, 0]]])]; });
  IK.twinkle = starOf(IS.cSteel, IS.cSteelGlow); IK.redStar = starOf(IS.cBackLight, IS.cBack); IK.flash = softGlow(sg, 1.2); IK.redFlash = softGlow(hex(IS.cMark), 1.2);
  /* blood: a teardrop and a spiky splat, dark under and bright over (like Goro's bite) */
  const tear = k => { const pts = [[0, 1.05 * k]]; for (let i = 0; i <= 10; i++) { const a = (.18 + i / 10 * .64) * 6.2832 + Math.PI / 2 - .3; pts.push([Math.cos(a) * .58 * k, -.35 + Math.sin(a) * .58 * k]); } return pts; };
  IK.drop = card(f => { f(tear(1.1), IS.cBloodDark, 0); f(tear(.9), IS.cBlood, 1); });
  IK.splat = card(f => { const pts = (k, s0) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832, r = (i % 2 ? .45 + rnd(i + s0, 311) * .15 : .8 + rnd(i + s0, 312) * .35) * k; return [Math.cos(a) * r, Math.sin(a) * r]; }); f(pts(1.1, 0), IS.cBloodDark, 0); f(pts(.9, 5), IS.cBlood, 1); });
  /* the red X over a full mark: two bars with a dark outline, facing the camera */
  const bar = (a, w, l) => { const c = Math.cos(a), s = Math.sin(a); return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, y]) => [x * c - y * s, x * s + y * c]); };
  IK.x = card(f => { f(bar(.785, .26, 1.08), IS.cMarkDark, 0); f(bar(-.785, .26, 1.08), IS.cMarkDark, 0); f(bar(.785, .16, .95), IS.cMark, 1); f(bar(-.785, .16, .95), IS.cMark, 1); });
  /* a heart, facing the camera, with a dark outline */
  const heart = k => Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 6.2832; return [16 * Math.sin(t) ** 3 / 17 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 * k]; });
  IK.heart = card(f => { f(heart(1.18), IS.cMarkDark, 0); f(heart(1), IS.cHeart, 1); f(heart(.38).map(([x, y]) => [x - .3, y + .25]), '#ff8a9a', 2); });
  /* the backstab marker: a diamond with a dark outline and a bright middle */
  const dia = k => [[0, 1.3 * k], [.7 * k, 0], [0, -1.3 * k], [-.7 * k, 0]]; IK.back = card(f => { f(dia(1.2), IS.cMarkDark, 0); f(dia(1), IS.cBack, 1); f(dia(.45), IS.cBackLight, 2); });
  /* a thin ring, radius 1 */
  IK.ring = (c, w) => { const v = [], n = 64, put = (x, y, k) => v.push(x, y, 0, 0, 0, c[0] * k, c[1] * k, c[2] * k, -2); for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832; for (const [ra, ka, rb, kb] of [[1 - w, 0, 1 - w * .3, 1], [1 - w * .3, 1, 1, 0]]) { put(Math.cos(a0) * ra, Math.sin(a0) * ra, ka); put(Math.cos(a0) * rb, Math.sin(a0) * rb, kb); put(Math.cos(a1) * rb, Math.sin(a1) * rb, kb); put(Math.cos(a0) * ra, Math.sin(a0) * ra, ka); put(Math.cos(a1) * rb, Math.sin(a1) * rb, kb); put(Math.cos(a1) * ra, Math.sin(a1) * ra, ka); } } return addMesh(v); };
  IK.redRing = IK.ring(hex(IS.cMark), .1);
  return IK; }

/* everything he leaves is a bit: { m, x, y, z, t, life, ... } and draw(q, k) gives what to push, k from 0 to 1. Bits with vx, vy, vz fly */
let bits = [], flying = [];
const add = (q, draw) => { bits.push({ t: 0, ...q, draw }); };
const grow = k => k < .25 ? k / .25 : 1;   // fast in
/* a steel glint along (dx, dy), its sharp end at (x, y) */
const glint = (x, y, z, dx, dy, len, w, life) => { const f = faceOf(dx, dy); add({ x, y, z, life }, (q, k) => { const K = ikBuild(), L = len * (.4 + .6 * grow(k)) + .01, W = w * (1 - k * .7) + .01; return [{ model: K.streakGlow, x: q.x, y: q.y, z: q.z, face: f, size: [W * IS.glowW, L, 1] }, { model: K.streak, x: q.x, y: q.y, z: q.z + 1, face: f, size: [W, L, 1] }]; }); };
const twinkle = (x, y, z, s, life = .22) => add({ x, y, z, life, spin: Math.random() * 6 }, (q, k) => [{ model: ikBuild().twinkle, x: q.x, y: q.y, z: q.z, face: q.spin + k * 2, scale: s / 20 * Math.sin(Math.PI * Math.min(1, k * 1.3)) + .01 }]);
const flash = (m, x, y, z, s, life = .2) => add({ x, y, z, life }, (q, k) => [{ model: m(), x: q.x, y: q.y, z: q.z, scale: s * (1 - k * .6) + .01 }]);
function blood(x, y, z, dx, dy, n, spread = 1.4) { const K = ikBuild(); if (IS.splat > 0) flying.push({ m: K.splat, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, s: IS.splat, t: 0, life: .2, pop: 1 });
  for (let i = 0; i < n; i++) { const a = Math.atan2(dy, dx) + (Math.random() - .5) * spread, v = (160 + Math.random() * 340) * IS.bloodFly; flying.push({ m: K.drop, x, y, z: z + (Math.random() - .5) * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 120 + Math.random() * 300, g: 1300, s: (4 + Math.random() * 5) * IS.bloodSize, t: 0, life: .4 + Math.random() * .3 }); } }
const lines = (x, y, z, dx, dy, n, speed = 900) => { for (let i = 0; i < n; i++) { const o = (Math.random() - .5) * 90, px = -dy * o, py = dx * o, L = 60 + Math.random() * 90; glint(x + px - dx * Math.random() * 120, y + py - dy * Math.random() * 120, z + (Math.random() - .5) * 70, -dx, -dy, L, 3 + Math.random() * 3, .14 + Math.random() * .1); } };
const ring = (m, x, y, r, time, z = 6) => add({ x, y, z, life: time }, (q, k) => [{ model: m(), x: q.x, y: q.y, z: q.z, scale: r * (1 - (1 - k) ** 2.2) + .01 }]);
let slashSide = 1;

/* his show events */
function ike(e) { const u = e.u || {}, dx0 = e.dx ?? u.fx ?? 1, dy0 = e.dy ?? u.fy ?? 0, l = Math.hypot(dx0, dy0) || 1, dx = dx0 / l, dy = dy0 / l, Z = IS.z;
  switch (e.s) {
    case 'ikestab': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d; glint(x + sx * 30, y + sy * 30, Z, sx, sy, IS.stabLen, IS.stabW, IS.stabLife); twinkle(x + sx * 30, y + sy * 30, Z + 4, IS.twinkle * .7); blood(x, y, Z, sx, sy, IS.blood); if (IS.sparks) pop(x, y, Z, Math.round(IS.sparks), .6, 240, 0); return true; }
    case 'ikeslash': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d, side = slashSide = -slashSide, f = faceOf(sx, sy), r = IS.slashR, cx = x - sx * r * .75, cy = y - sy * r * .75;
      add({ x: cx, y: cy, z: Z, life: IS.slashLife }, (q, k) => { const K = ikBuild(), C = K.cres[side > 0 ? 0 : 1], s = r * (.75 + .3 * grow(k)), fade = 1 - k; return [{ model: C[1], x: q.x, y: q.y, z: q.z, face: f + side * (1 - grow(k)) * .6, size: [s, s * (.6 + .4 * fade), s] }, { model: C[0], x: q.x, y: q.y, z: q.z + 1, face: f + side * (1 - grow(k)) * .6, size: [s, s, s * fade + .01] }]; });
      blood(x, y, Z, sx * .3 - sy * side, sy * .3 + sx * side, IS.bloodSlash, 1.2); if (IS.sparks) pop(x, y, Z, Math.round(IS.sparks), .7, 300, 0); return true; }
    case 'ikemark': { const x = e.x ?? u.x, y = e.y ?? u.y; add({ x, y, z: IS.markZ, life: IS.markLife }, (q, k) => [{ model: ikBuild().x, x: q.x, y: q.y, z: q.z + k * 25, scale: IS.markSize * (k < .2 ? 1.35 * k / .2 : k < .3 ? 1.35 - .35 * (k - .2) / .1 : 1) * (k > .8 ? (1 - k) / .2 : 1) + .01 }]); flash(() => ikBuild().redFlash, x, y, IS.markZ, 1.1, .25); return true; }
    case 'ikepop': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d;
      for (const a of [.785, -.785]) { const c = Math.cos(a), s = Math.sin(a), ax = sx * c - sy * s, ay = sx * s + sy * c; glint(x + ax * IS.popLen / 2, y + ay * IS.popLen / 2, Z, ax, ay, IS.popLen, IS.popW, IS.popLife); }
      add({ x, y, z: IS.markZ, life: .4 }, (q, k) => [{ model: ikBuild().x, x: q.x, y: q.y, z: q.z, scale: IS.markSize * (1.3 + k * 1.2) * (1 - k) + .01 }]); flash(() => ikBuild().redFlash, x, y, Z, 2.4, .3); ring(() => ikBuild().redRing, x, y, IS.popRing, .3); blood(x, y, Z, sx, sy, IS.bloodPop, 2.4); pop(x, y, Z, 10, 1, 420, 0); return true; }
    case 'ikeqon': twinkle(u.x + dx * 40, u.y + dy * 40, 95, IS.twinkle); return true;
    case 'ikeqgo': kick(u.x, u.y, 4, dx, dy, 1); return true;
    case 'ikeqhit': case 'ikeecut': { const x = e.x ?? u.x, y = e.y ?? u.y; glint(x + dx * 30, y + dy * 30, Z, dx, dy, IS.stabLen * .8, IS.stabW, IS.stabLife); blood(x, y, Z, dx, dy, e.s === 'ikeecut' ? IS.bloodSlash : IS.blood + 4); if (IS.sparks) pop(x, y, Z, Math.round(IS.sparks), .7, 280, 0); return true; }
    case 'ikeq': { const L = e.r || 140, x1 = (e.x ?? u.x) + dx * L, y1 = (e.y ?? u.y) + dy * L; add({ x: x1, y: y1, z: Z, life: IS.qLife }, (q, k) => { const K = ikBuild(), f = faceOf(dx, dy), W = IS.qLen * (1 - k) + .01, LL = (L + 60) * (1 - k * .3); return [{ model: K.streakGlow, x: q.x, y: q.y, z: q.z, face: f, size: [W * IS.glowW, LL, 1] }, { model: K.streak, x: q.x, y: q.y, z: q.z + 1, face: f, size: [W * .45, LL, 1] }]; });
      lines(x1, y1, Z, dx, dy, Math.round(IS.qLines)); twinkle(x1 + dx * 20, y1 + dy * 20, Z + 5, IS.twinkle * 1.3, .3); return true; }
    case 'ikekatana': twinkle(u.x + dx * 25, u.y + dy * 25, 120, IS.twinkle * 1.4, .3); flash(() => ikBuild().flash, u.x, u.y, 110, IS.drawFlash / 60, .2); return true;
    case 'ikee': { const L = e.r || 300; kick(u.x, u.y, Math.round(IS.eDust), dx, dy, 1.1); for (let i = 0; i < IS.eLines; i++) { const f = Math.random(), o = (Math.random() - .5) * 80; glint(u.x + dx * L * f - dy * o, u.y + dy * L * f + dx * o, 40 + Math.random() * 100, dx, dy, 80 + Math.random() * 120, 3 + Math.random() * 3, .18 + Math.random() * .12); } return true; }
    case 'ikewmark': { const x = e.x ?? u.x, y = e.y ?? u.y; twinkle(x, y, IS.bsZ, IS.twinkle, .3); flash(() => ikBuild().redFlash, x, y, IS.bsZ, 1, .25); return true; }
    case 'ikewstab': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d; glint(x + sx * 40, y + sy * 40, Z, sx, sy, IS.stabLen * 1.4, IS.stabW * 1.5, IS.stabLife * 1.4); add({ x, y, z: IS.bsZ, life: .35 }, (q, k) => [{ model: ikBuild().back, x: q.x, y: q.y, z: q.z + k * 30, scale: IS.bsSize * (1 + k * 1.4) * (1 - k) + .01 }]);
      flash(() => ikBuild().redFlash, x, y, Z, IS.bsFlash, .25); ring(() => ikBuild().redRing, x, y, IS.popRing * .7, .25); blood(x, y, Z, sx, sy, IS.bsBlood, 1.8); pop(x, y, Z, 8, .9, 380, 0); return true; }
    case 'ikewheal': for (let i = 0; i < IS.healBits; i++) { const a = Math.random() * 6.2832, r = 25 + Math.random() * 35; add({ x: u.x + Math.cos(a) * r, y: u.y + Math.sin(a) * r, z: 40 + Math.random() * 60, life: .45 + Math.random() * .3, spin: Math.random() * 6 }, (q, k) => [{ model: ikBuild().redStar, x: q.x, y: q.y, z: q.z + k * 120, face: q.spin + k * 3, scale: .8 * Math.sin(Math.PI * k) + .01 }]); } return true;
    case 'ikerdash': kick(u.x, u.y, 5, dx, dy, 1.2); lines(u.x + dx * 150, u.y + dy * 150, Z, dx, dy, Math.round(IS.rLines)); return true;
    case 'ikerhit': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d; glint(x + sx * 30, y + sy * 30, Z, sx, sy, IS.stabLen, IS.stabW * 1.3, IS.stabLife); blood(x, y, Z, sx, sy, IS.bloodSlash); flash(() => ikBuild().redFlash, x, y, Z, 1.2, .2); pop(x, y, Z, 6, .8, 300, 0); return true; }
    /* the kill: a huge red flash and ring, a burst of blood, and his heart torn out, flying back to Ike's hand and beating once */
    case 'ikerip': { const x = e.x ?? u.x, y = e.y ?? u.y, d = Math.hypot(x - u.x, y - u.y) || 1, sx = (x - u.x) / d, sy = (y - u.y) / d; flash(() => ikBuild().redFlash, x, y, Z, IS.ripFlash, .35); ring(() => ikBuild().redRing, x, y, IS.ripRing, .4); blood(x, y, Z, -sx, -sy, IS.ripBlood, 3); pop(x, y, Z, 14, 1.2, 520, 0);
      add({ x, y, z: Z, life: .9, hx: u.x + sx * 40, hy: u.y + sy * 40 }, (q, k) => { const m = Math.min(1, k / .3), e2 = 1 - (1 - m) ** 3, beat = 1 + .25 * Math.max(0, Math.sin((k - .3) * 22)) * (k > .3 && k < .75 ? 1 : 0); return [{ model: ikBuild().heart, x: q.x + (q.hx - q.x) * e2, y: q.y + (q.hy - q.y) * e2, z: q.z + 30 + Math.sin(m * Math.PI) * 60, scale: IS.ripHeart * (k < .1 ? k / .1 : 1) * beat * (k > .8 ? (1 - k) / .2 : 1) + .01 }]; }); return true; } }
  return false; }

/* every picture: the backstab marker on the back of each champion it is ready on, a glint on his blade while Q charges, then all the bits */
function ikeing(items, units, pos, sees) { const dt = env.FDT || 0, T = env.NOW;
  for (const u of units) { if (u.kind !== 'champ' || u.dead) continue; const [x, y] = pos(u); if (sees && !sees(x, y)) continue;
    if (u.ikW && u.ikW.f >= 1 && IS.bsSize > 0) items.push({ model: ikBuild().back, x: x - u.fx * IS.bsBack, y: y - u.fy * IS.bsBack, z: IS.bsZ + Math.sin(T * 5 + u.id) * 6, scale: IS.bsSize * (1 + .12 * Math.sin(T * 9)) });
    if (u.key !== 'ike') continue; const face = faceOf(u.fx, u.fy), st = env.state(u);
    if (u.ikQ > 0 && IS.qGlint > 0 && (st.glintT = (st.glintT || 0) - dt) <= 0) { st.glintT = 1 / IS.qGlint; twinkle(x + u.fx * 40, y + u.fy * 40, 95, IS.twinkle * .8); } }
  for (const q of bits) { q.t += dt; const k = q.t / q.life; if (k >= 1) continue; for (const it of q.draw(q, k)) items.push(it); } bits = bits.filter(q => q.t < q.life);
  for (const q of fly(flying, dt, { floor: 4 })) { const k = q.t / q.life; items.push({ model: q.m, x: q.x, y: q.y, z: q.z, scale: q.s * (q.pop ? (k < .3 ? 1.2 * k / .3 : 1.2 - (k - .3) / .7) : 1 - k * .5) + .01 }); } flying = flying.filter(q => q.t < q.life);
  if (bits.length > 400) bits.splice(0, bits.length - 400); if (flying.length > 300) flying.splice(0, flying.length - 300); }
const ikeRoll = () => {};   /* the old bike R is gone; world.js still calls this for an ikebike shot */
return { ikeing, ike, ikeRoll }; };
