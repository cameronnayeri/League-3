'use strict';
/* Stone for style 2: rocks, slabs and rubble with hard corners and four flat tones, no lines. Boulder uses it (boulder-cel.js), anybody can.
   It is not a drawing but a body in the room, worked out here in every picture. So it stands behind and in front of people as it should, is right from
   every side, and breaks along straight cuts into the very pieces it was made of. All of it together is one draw call.

     body: a list of flat sides { P: corners, cut } round a middle, always convex. cut: 1 a side that a break opened
     Stone.rock(seed)          a boulder, about 1 wide to every side
     Stone.slab(w, t, h, seed) a slab standing on 0, w wide (x), t thick (y), h high (z), with a slanted top and broken corners
     Stone.block(seed)         a low block with a flat top, from -1 to 1 high
     Stone.pieces(body, n, seed)  cuts it into n unlike pieces, each { sides, at: its middle, size }

     env.stone.put(body, { x, y, z, turn, size, paint, gap })   draws it in this picture. turn: nine numbers, see Stone.spin()
     env.stone.throwOut({ sides, x, y, z, vx, vy, vz, size, ... })  a piece that flies, lands, lies there for `lies` seconds and sinks into the street
     env.stone.draw(dt, items)  once a picture, called by restyle.js for everybody */
window.Stone = (() => {
const dice = seed => { let s = Math.floor(seed * 7919 + 13) >>> 0 || 1; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const box = (x0, x1, y0, y1, z0, z1) => [[[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]].map(P => ({ P }));
/* what is left of a body on the near side of a plane: n is the way out, d how far. The new side closes it */
function cutOff(B, n, d, cut = 0) {
  const out = [], rim = [];
  for (const s of B) { const P = [], L = s.P.length; for (let i = 0; i < L; i++) { const a = s.P[i], b = s.P[(i + 1) % L], u = dot(a, n) - d, v = dot(b, n) - d; if (u <= 0) P.push(a); if (u * v < 0) { const t = u / (u - v), m = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t); P.push(m); rim.push(m); } else if (u === 0) rim.push(a); } if (P.length > 2) out.push({ ...s, P }); }
  if (rim.length > 2) { const m = [0, 1, 2].map(j => rim.reduce((a, p) => a + p[j], 0) / rim.length), u = unit(cross(n, Math.abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(n, u), S = rim.map(p => { const q = p.map((c, j) => c - m[j]); return { p, a: Math.atan2(dot(q, v), dot(q, u)) }; }).sort((a, b) => a.a - b.a).filter((q, i, A) => !i || Math.hypot(...q.p.map((c, j) => c - A[i - 1].p[j])) > 1e-4); if (S.length > 2) out.push({ P: S.map(q => q.p), cut }); }
  return out; }
/* each side knows which way it looks, and some have a chipped corner: a smaller flat piece, one tone darker */
function finish(B, seed, chips = .4) { const g = dice(seed + 71), mid = middle(B); return B.map(s => { let P = s.P, n = unit(cross(P[1].map((v, j) => v - P[0][j]), P[2].map((v, j) => v - P[0][j]))); if (dot(n, P[0].map((v, j) => v - mid[j])) < 0) { P = P.slice().reverse(); n = n.map(v => -v); }
  let chip = null; if (!s.cut && P.length > 3 && g() < chips) { const i = Math.floor(g(0, P.length)), at = (a, b, k) => a.map((v, j) => v + (b[j] - v) * k), c = P[i], a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], k = g(.35, .8), l = g(.2, .55); chip = [at(c, a, k), c, at(c, b, l), at(at(c, b, l), at(c, a, k), g(.2, .4)).map((v, j) => v + (mid[j] - v) * -.0 + (at(P[(i + 2) % P.length], c, .7)[j] - v) * .22)].map(p => p.map((v, j) => v + n[j] * .004 * Math.hypot(...c.map((q, j) => q - mid[j])))); }
  return { ...s, P, n, chip }; }); }
const middle = B => { let n = 0; const m = [0, 0, 0]; for (const s of B) for (const p of s.P) { n++; for (let j = 0; j < 3; j++) m[j] += p[j]; } return m.map(v => v / n); };
const wide = B => { const m = middle(B); let r = 0; for (const s of B) for (const p of s.P) r = Math.max(r, Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2])); return r; };
function rock(seed) { const g = dice(seed), n = 23; let B = box(-1.2, 1.2, -1.2, 1.2, -1.2, 1.2); for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, a = i * 2.39996 + g(-.35, .35), q = Math.sqrt(1 - h * h); B = cutOff(B, [Math.cos(a) * q, Math.sin(a) * q, h], i % 6 ? g(.87, .95) : g(.74, .8)); } return finish(B, seed, .5); }
function slab(w, t, h, seed, tilt = null) { const g = dice(seed), f = tilt ?? (g() < .5 ? -1 : 1), W = w / 2, T = t / 2; let B = box(-W, W, -T, T, -30, h);
  B = cutOff(B, unit([f * g(.35, .6), g(-.15, .15), 1]), h * g(.8, .9)); // the slanted top
  B = cutOff(B, unit([-f * g(.8, 1.3), g(-.3, .3), g(.5, .8)]), W * .72 + h * g(.42, .5)); // a broken shoulder
  B = cutOff(B, unit([f, g(-.3, .3), g(.1, .2)]), W * .9 + h * .06); B = cutOff(B, unit([-f, g(-.3, .3), g(.12, .2)]), W * .9 + h * .06);
  B = cutOff(B, unit([f * g(1.2, 1.8), g(-.5, .5), 1]), W * .55 + h * g(.5, .56)); // and a chipped tip
  for (const s of [-1, 1]) { B = cutOff(B, unit([g(-.25, .25), s, g(.12, .3)]), T * .86 + h * .09); B = cutOff(B, unit([f * s * g(.7, 1), s, g(.05, .25)]), (W * .7 + T * .7) * .74 + h * .05); }
  return finish(B, seed, .45); }
/* a low block with a flat top, 1 wide to every side, from -1 to 1 high */
function block(seed) { const g = dice(seed); let B = box(-1.2, 1.2, -1.2, 1.2, -1, 1); for (let i = 0; i < 8; i++) { const a = (i + g(-.3, .3)) / 8 * 6.2832; B = cutOff(B, unit([Math.cos(a), Math.sin(a), g(.02, .14)]), i % 3 ? g(.86, .96) : g(.74, .82)); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + g(0, 1.2); B = cutOff(B, unit([Math.cos(a), Math.sin(a), g(.9, 1.4)]), g(1.12, 1.2)); } return finish(B, seed, .3); }
/* cut in two again and again, always the biggest piece, never in the middle: a few big ones, some middle ones, many small ones. hot: the cuts glow */
function pieces(B, n, seed, flat = 0) { const g = dice(seed + 5); let L = [B.map(({ P, cut }) => ({ P, cut }))];
  for (let i = 0, tries = 0; L.length < n && tries < n * 4; i++, tries++) { L.sort((a, b) => wide(b) - wide(a)); const q = L[0], m = middle(q), r = wide(q), v = unit([g(-1, 1), g(-1, 1) * (flat ? .35 : 1), g(-1, 1) * (flat && i % 2 ? 2.4 : 1)]), d = dot(m, v) + r * g(-.22, .22), a = cutOff(q, v, d, 1), b = cutOff(q, v.map(c => -c), -d, 1); if (a.length > 3 && b.length > 3) L.splice(0, 1, a, b); }
  return L.map((q, i) => { const at = middle(q), size = wide(q); return { at, size, sides: finish(q.map(s => ({ ...s, P: s.P.map(p => p.map((c, j) => c - at[j])) })), seed + i, .15) }; }).sort((a, b) => b.size - a.size); }
/* turned round an axis by a, on top of how it lay already */
const spin = (axis, a, M = ONE) => { const [x, y, z] = unit(axis), c = Math.cos(a), s = Math.sin(a), k = 1 - c, R = [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; return [0, 1, 2].flatMap(i => [0, 1, 2].map(j => R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j])); };
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], apply = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
return { rock, slab, block, pieces, spin, apply, dice, ONE };
})();

(window.Effects ||= {}).stone = env => {
const THREE = env.R.three, { apply, spin, ONE } = window.Stone, MOST = 30000, LIGHT = (l => l.map(v => v / Math.hypot(...l)))([-.62, -.5, .78]);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
/* four flat tones from light to dark, and what a cut looks like. Without that a cut is one tone darker than the rest */
const PAINT = { earth: ['#b48a5f', '#8a6446', '#5f4433', '#3f2d25', '#35251f'], rubble: ['#b48a5f', '#8a6446', '#5f4433', '#3f2d25'], ash: ['#6a4c3f', '#47312b', '#302120', '#1f1516'], hot: ['#6a4c3f', '#47312b', '#302120', '#1f1516', '#ff7a22', '#ffc46a'], brass: ['#ffe48a', '#e6ab3c', '#a8692a', '#63401f'], lead: ['#cfeaff', '#4f9dff', '#1746ff', '#0b1f8a'], glow: ['#b48a5f', '#8a6446', '#5f4433', '#3f2d25', '#ff7a22', '#ffc46a'] }, paints = {};
for (const k in PAINT) paints[k] = PAINT[k].map(rgb);
const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(MOST * 3), 3), col = new THREE.BufferAttribute(new Float32Array(MOST * 3), 3); pos.usage = col.usage = THREE.DynamicDrawUsage; geo.setAttribute('position', pos); geo.setAttribute('color', col);
const mat = new THREE.ShaderMaterial({ name: 'Stone', side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 vC; void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }' });
const model = env.R.single(geo, mat, 6); model.soft = false; // solid: whoever stands behind it is hidden, and so is the line round them
let n = 0, flying = [];
const fan = (Q, c) => { if (n + (Q.length - 2) * 3 > MOST) return; for (let i = 2; i < Q.length; i++) for (const p of [Q[0], Q[i - 1], Q[i]]) { pos.array.set(p, n * 3); col.array.set(c, n * 3); n++; } };
/* mid: the middle of the piece in the body it came from, gap: 1 where it was, more: pulled out from the middle of the body. lean: [x, y] how far it is shifted for each unit up */
function put(sides, { x, y, z, turn = ONE, size = 1, paint = 'earth', mid = null, gap = 1, small = 1, lean = null }) { const T = paints[paint], S = Array.isArray(size) ? size : [size, size, size], hot = T.length > 5;
  const at = p => { const q = apply(turn, p.map((v, j) => (v * small + (mid ? mid[j] * gap : 0)) * S[j])); if (lean) { const h = Math.max(0, q[2]); q[0] += lean[0] * h; q[1] += lean[1] * h; } return [q[0] + x, q[1] + y, q[2] + z]; };
  for (const s of sides) { const m = apply(turn, s.n), l = m[0] * LIGHT[0] + m[1] * LIGHT[1] + m[2] * LIGHT[2], tone = l > .8 ? 0 : l > .4 ? 1 : l > -.1 ? 2 : 3, Q = s.P.map(at); fan(Q, !s.cut ? T[tone] : T.length < 5 ? T[Math.min(3, tone + 1)] : T[hot && l > .35 ? 5 : 4]); if (s.chip && !s.cut) fan(s.chip.map(at), T[Math.min(3, tone + 1)]); } }
/* turns only 25 times a second, like the drawings round it. lies: seconds on the street before it sinks, cool: seconds until a hot piece is dark */
function throwOut(o) { const a = Math.random() * 6.2832; const q = { t: 0, wait: 0, lies: .5, size: 1, paint: 'rubble', cool: 0, turn: ONE, axis: [Math.sin(a), Math.cos(a), .4], roll: 9, r: .6, ...o }; q.turn ||= ONE; flying.push(q); if (flying.length > 160) flying.shift(); }
let told = 0;
/* one piece with a mistake in it goes away by itself and never takes the rest along */
function draw(dt, items) {
  flying = flying.filter(q => { try { return fly(q, dt); } catch (e) { if (!told++) console.error('Stone: ' + (e.stack || e)); return false; } });
  if (!n) return; pos.needsUpdate = col.needsUpdate = true; geo.setDrawRange(0, n); items.push({ model }); n = 0; }
function fly(q, dt) { if ((q.wait -= dt) > 0) return true; q.t += dt; const low = q.r * q.size * .62;
    if (!q.down) { q.vz -= 1900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < low && q.vz < 0) { q.z = low; if (q.vz < -260) { q.vz *= -.28; q.vx *= .5; q.vy *= .5; q.roll *= .5; } else { q.down = q.t; q.roll = 0; } } }
    q.due = (q.due || 0) + dt; while (q.due > .04) { q.due -= .04; if (q.roll) q.turn = spin(q.axis, q.roll * .04, q.turn); }
    const sink = q.down ? Math.max(0, q.t - q.down - q.lies) / .16 : 0; if (sink > 1) return false; put(q.sides, { ...q, paint: q.cool && q.t > q.cool ? 'ash' : q.paint, z: q.z - Math.ceil(sink * 4) / 4 * low * 2.2 }); return true; }
env.wipe.push(() => { flying = []; n = 0; });
return { stone: { ...window.Stone, put, throwOut, draw, ask: () => env.R.ask(model) } }; };
