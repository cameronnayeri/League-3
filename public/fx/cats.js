'use strict';
/* Black cats, thrown as a swarm or one at a time, for any champion. Real 3D shapes made in code: one smooth cat is worked out while loading, and a shader bends its back, legs, head and tail into every pose, so all cats together are three draw calls.
   The front of a cat is solid black. Toward the back it comes apart into see through, glowing shreds that stream behind it, and in the end the whole cat blows away like that.
     catSwarm({ x, y, z, dx, dy, reach, deg, n, time, look })     once. From the mouth of a case (x, y, z), the way dx, dy, as far as reach, deg to each side. time: when the first ones are at the end
     catThrow({ path, time, size, spin, wait, look })             once. One cat along a path of two or more points [[x, y, z], ...]. spin: whole tumbles on the way
   look: whatever should differ from the sliders under Black cats in Effects, by the same names: { size: 80, body: '#3ddc6a', glow: '#0b5a2c' }. Keep one look and hand over the same one every time.
   They stand in the street like everybody else: houses and people in front hide them. No light falls on them. Drawing only, on the game's clock */
(window.Effects ||= {}).cats = env => {
const { R, clamp, fx } = env, THREE = R.three, F = window.FX.get, TAU = Math.PI * 2, UP = Math.sin(env.PITCH), HIGH = Math.cos(env.PITCH);
fx('Black cats', [['cats.size', 'Size of a cat', 74, 20, 140, 1, ' units'], ['cats.vary', 'Big and small ones', .24, 0, .7, .05, ' x'], ['cats.high', 'How high they jump', .8, 0, 3, .05, ' x'], ['cats.tumble', 'Tumbling', 0, 0, 3, .1, ' x'], ['cats.gap', 'First to last', .15, 0, .5, .01, ' s'], ['cats.melt', 'Fading out: how long', .26, .05, .6, .01, ' s'],
  ['cats.solid', 'How much of a cat is solid', 1, .3, 2, .05, ' x'], ['cats.stream', 'How far the back streams out', 1.25, 0, 3, .05, ' x'], ['cats.trail', 'Smoke behind them', 1, 0, 2, .05, ' x'], ['cats.rim', 'Glow on their edges', 1, 0, 3, .05, ' x'], ['cats.halo', 'Glow: how far', 1, 0, 2.5, .05, ' x'], ['cats.shine', 'Glow: how strong', .5, 0, 1.5, .05, ' x'], ['cats.light', 'Light on the street', .8, 0, 3, .05, ' x'], ['cats.sparkle', 'Sparks', 1, 0, 3, .1, ' x'],
  ['cats.fur', 'Cat color', '#030106', 0, 0, 0, 'color'], ['cats.body', 'Color of the shreds', '#7a2cf0', 0, 0, 0, 'color'], ['cats.line', 'Bright color', '#e2ccff', 0, 0, 0, 'color'], ['cats.glow', 'Glow color', '#8f5cff', 0, 0, 0, 'color']]);
const S = (look, k) => look && look[k] != null ? look[k] : F('cats.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, rnd = (i, s) => { const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5; return h - Math.floor(h); };

/* ---------- the cat. x is forward, z up, about 1.5 long without the tail, which starts straight and is curled by the shader ---------- */
const TAIL = -.46, TLEN = 1.18;
const PARTS = [ // from, to, how thick at both, which part: 0 body, 1 head, 2 ear, 3 front leg, 4 hind leg, 5 tail
  [-.27, 0, .02, .2, 0, 0, .29, .25, 0], [.5, 0, .2, .56, 0, .2, .32, .31, 1], [.7, 0, .13, .76, 0, .12, .16, .13, 1],
  ...[1, -1].flatMap(s => [[.52, .155 * s, .36, .46, .27 * s, .86, .185, .012, 2], [.27, .13 * s, -.08, .31, .15 * s, -.4, .125, .1, 3], [.31, .15 * s, -.4, .37, .15 * s, -.42, .1, .1, 3], [-.3, .15 * s, -.08, -.32, .17 * s, -.4, .165, .105, 4], [-.32, .17 * s, -.4, -.24, .17 * s, -.42, .105, .1, 4]]),
  [TAIL, 0, .1, TAIL - TLEN, 0, .1, .085, .07, 5]], MELT = [.12, .1, .05, .07, .09, .06];
const one = (q, x, y, z) => { const vx = q[3] - q[0], vy = q[4] - q[1], vz = q[5] - q[2], px = x - q[0], py = y - q[1], pz = z - q[2], t = clamp((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1); one.t = t; const ax = px - vx * t, ay = py - vy * t, az = pz - vz * t; return Math.sqrt(ax * ax + ay * ay + az * az) - mix(q[6], q[7], t); };
const cat = (x, y, z) => { let d = 9; for (const q of PARTS) { const e = one(q, x, y, z), k = MELT[q[8]], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
function build() { const s = .037, x0 = -1.8, y0 = -.46, z0 = -.6, nx = Math.ceil(2.8 / s), ny = Math.ceil(.92 / s), nz = Math.ceil(1.6 / s), V = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k), at = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], A = [], T = [];
  /* blocks of 4 by 4 by 4 that are far from the skin are filled in one go */
  for (let c = 0; c < nz; c += 4) for (let b = 0; b < ny; b += 4) for (let a = 0; a < nx; a += 4) { const d = cat(x0 + (a + 1.5) * s, y0 + (b + 1.5) * s, z0 + (c + 1.5) * s), far = Math.abs(d) > s * 4; for (let k = c; k < Math.min(nz, c + 4); k++) for (let j = b; j < Math.min(ny, b + 4); j++) for (let i = a; i < Math.min(nx, a + 4); i++) V[I(i, j, k)] = far ? d : cat(x0 + i * s, y0 + j * s, z0 + k * s); }
  /* one point in every box the skin goes through, pulled onto the skin, then a square wherever a line of the grid goes in or out */
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let n = 0, sx = 0, sy = 0, sz = 0; const v = (a, b, c) => V[I(i + a, j + b, k + c)], cut = (a, b, c, d, e, f) => { const p = v(a, b, c), q = v(d, e, f); if (p < 0 === q < 0) return; const t = p / (p - q); sx += a + (d - a) * t; sy += b + (e - b) * t; sz += c + (f - c) * t; n++; };
    for (const a of [0, 1]) for (const b of [0, 1]) { cut(0, a, b, 1, a, b); cut(a, 0, b, a, 1, b); cut(a, b, 0, a, b, 1); } if (!n) continue; let x = x0 + (i + sx / n) * s, y = y0 + (j + sy / n) * s, z = z0 + (k + sz / n) * s, gx, gy, gz; const h = .006;
    for (let r = 0; r < 3; r++) { gx = cat(x + h, y, z) - cat(x - h, y, z); gy = cat(x, y + h, z) - cat(x, y - h, z); gz = cat(x, y, z + h) - cat(x, y, z - h); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r < 2) { const d = clamp(cat(x, y, z), -s, s); x -= gx * d; y -= gy * d; z -= gz * d; } }
    at[I(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz);
    /* which part it belongs to, and how close to an end: 0 in the middle of the body, .5 where a leg, an ear or the tail begins, 1 at its tip */
    let best = 9, part = 0, t = 0; for (const q of PARTS) { const d = one(q, x, y, z); if (d < best) { best = d; part = q[8]; t = one.t; } } const leg = smooth(-.12, -.36, z), end = part === 2 ? .5 + .5 * smooth(.42, .9, z) : part > 2 && part < 5 ? .5 + .5 * smooth(-.22, -.52, z) : x < TAIL - .1 ? .5 + .5 * smooth(.1, 1, (TAIL - x) / TLEN) : .48 * clamp(Math.hypot(x * .9, y, z) / .75, 0, 1);
    A.push(part === 3 ? leg : 0, part === 4 ? leg : 0, smooth(.24, .5, x + z * .35), end); }
  const quad = (a, b, c, d, flip) => { if (flip) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = V[I(i, j, k)] < 0; if (v !== V[I(i + 1, j, k)] < 0) quad(at[I(i, j - 1, k - 1)], at[I(i, j, k - 1)], at[I(i, j, k)], at[I(i, j - 1, k)], !v); if (v !== V[I(i, j + 1, k)] < 0) quad(at[I(i - 1, j, k - 1)], at[I(i - 1, j, k)], at[I(i, j, k)], at[I(i, j, k - 1)], !v); if (v !== V[I(i, j, k + 1)] < 0) quad(at[I(i - 1, j - 1, k)], at[I(i, j - 1, k)], at[I(i, j, k)], at[I(i - 1, j, k)], !v); }
  return { P, N, A, T }; }

const OPEN = 'vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }';
const VERT = `attribute vec4 aPart; attribute vec4 iAt; attribute vec4 iTurn; attribute vec4 iPose; attribute vec4 iMore; attribute vec4 iTint; uniform float uStream, uTime;
varying float vEnd; varying vec3 vN; varying vec3 vW; flat varying float vSeed; varying vec3 vRest; flat varying float vGo; flat varying vec3 vFur; flat varying vec3 vBody; flat varying vec3 vLine; flat varying vec3 vHaze; ${OPEN}
void turn(inout vec2 p, float a) { float c = cos(a), s = sin(a); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
/* bend the whole length into an arc: x is along it, y across */
void arc(inout vec2 p, inout vec2 n, float b) { if (abs(b) < 0.01) b = 0.01; float x = clamp(p.x, -0.5, 0.5), a = b * x; vec2 t = vec2(cos(a), sin(a)), m = vec2(-t.y, t.x); p = vec2(t.y, 1.0 - t.x) / b + t * (p.x - x) + m * p.y; n = t * n.x + m * n.y; }
vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { vec3 p = position, n = normal; vEnd = aPart.w; vRest = position; vGo = iMore.w; vFur = open(iTint.x); vBody = open(iTint.y); vLine = open(iTint.z); vHaze = open(iTint.w);
  vSeed = iPose.w * 40.0 + iAt.w; float side = p.y > 0.0 ? 1.0 : -1.0;
  if (p.x < ${TAIL.toFixed(3)} - 0.1) { /* the tail: walk along it, turning a little each step */
    float s = (${TAIL.toFixed(3)} - 0.1 - p.x), up = p.z - 0.1, d = s / 10.0, a = 0.0; vec2 q = vec2(${TAIL.toFixed(3)} - 0.1, 0.1); for (int i = 0; i < 10; i++) { float f = (float(i) + 0.5) * d; a = iMore.x * smoothstep(0.0, 0.4, f) + iMore.y * f * f; q += vec2(-cos(a), sin(a)) * d; }
    a = iMore.x * smoothstep(0.0, 0.4, s) + iMore.y * s * s; q += vec2(sin(a), cos(a)) * up; p.x = q.x; p.z = q.y; n.xz = vec2(cos(a), -sin(a)) * n.x + vec2(sin(a), cos(a)) * n.z; p.y += iPose.w * 0.5 * s * s; }
  float swing = (iPose.x + side * 0.16) * aPart.x + (iPose.y - side * 0.16) * aPart.y; vec2 hip = vec2(aPart.x > aPart.y ? 0.27 : -0.3, -0.06); if (aPart.x + aPart.y > 0.0) { vec2 v = p.xz - hip; turn(v, swing); p.xz = hip + v; v = n.xz; turn(v, swing); n.xz = v; }
  { vec2 v = p.xz - vec2(0.34, 0.08); float a = iMore.z * aPart.z; turn(v, a); p.xz = vec2(0.34, 0.08) + v; v = n.xz; turn(v, a); n.xz = v; }
  { vec2 v = p.xz, m = n.xz; arc(v, m, iPose.z); p.xz = v; n.xz = m; v = p.xy; m = n.xy; arc(v, m, iPose.w); p.xy = v; n.xy = m; }
  /* the back half is pulled out behind it like smoke, and waves */
  float back = max(0.0, 0.05 - position.x), pull = back * back * (0.9 + vGo * 1.6) * uStream; p.x -= pull * 0.75; p.z = mix(p.z, 0.12, clamp(back * 0.55 * uStream, 0.0, 0.8)); float wave = back * uStream * (0.16 + 0.2 * vGo); p.y += sin(position.x * 5.0 + uTime * 15.0 + vSeed) * wave; p.z += cos(position.x * 4.0 + uTime * 12.0 + vSeed * 1.7) * wave;
  vec3 nw = normalize(spin(iTurn, n)), w = iAt.xyz + spin(iTurn, p) * iAt.w;
#ifdef GHOST
  w += nw * iAt.w * (0.02 + 0.05 * vGo + 0.035 * back);
#endif
  vN = nw; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const NOISE = `float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float haze(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
/* premultiplied. The solid front has holes that grow toward the back. The ghost over it is see through and adds up where parts lie over each other */
const FRAG = `uniform float uIds, uEdge, uSolid, uTime; varying float vEnd; varying vec3 vRest; varying vec3 vN; varying vec3 vW; flat varying float vGo, vSeed; flat varying vec3 vFur; flat varying vec3 vBody; flat varying vec3 vLine; flat varying vec3 vHaze; ${NOISE}
void main() { vec3 at = vec3(vRest.x * 3.2 + uTime * 5.0, vRest.y * 7.0, vRest.z * 7.0) + vSeed; float rag = haze(at) * 0.62 + haze(at * 2.1 + 7.0) * 0.38;
  float front = mix(-0.32 - 0.5 * (uSolid - 1.0), 1.25, smoothstep(0.0, 0.8, vGo)), in1 = vRest.x + (rag - 0.5) * 0.7 - front; /* above 0: still solid. The border runs forward as it fades */
  float face = abs(dot(normalize(cameraPosition - vW), normalize(vN))), edge = pow(1.0 - face, 2.4);
#ifdef GHOST
  if (uIds > 0.5) discard; float s = clamp((0.35 - vRest.x) / 1.7, 0.0, 1.0), live = 1.0 - smoothstep(0.35, 1.0, vGo), tear = smoothstep(0.1 + s * 0.45 + vGo * 0.65, 0.5 + s * 0.4 + vGo * 0.6, rag + 0.14), wisp = smoothstep(0.12, -0.12, in1);
  float burn = exp(-abs(in1) * 11.0); /* the border itself glows */
  vec3 c = vHaze * edge * 0.7 * uEdge * (1.0 - wisp) + wisp * tear * (mix(vBody, vBody * 0.2, s) * (0.2 + 0.55 * edge) + vLine * pow(rag, 5.0) * (1.0 - s) * 0.8) + (vHaze * 0.55 + vLine * 0.45 * burn) * burn * tear * 0.5;
  float a = wisp * tear * mix(0.62, 0.3, s); gl_FragColor = vec4(c * live, a * live);
#else
  if (in1 < 0.0) discard; gl_FragColor = vec4(vFur, 1.0);
#endif
  #include <colorspace_fragment>
  if (uIds > 0.5) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }`;
/* flat cards, drawn before the cats so they stay solid: 0 the glow behind one, 1 its shadow on the street, 2 a spark, 3 the smoke that streams behind one */
const CARDV = `attribute vec4 iAt; attribute vec4 iInfo; varying vec2 vP; flat varying vec4 vI; flat varying vec3 vC; ${OPEN}
/* a glow comes just far enough toward the camera that the street does not cut it, so whoever stands in front of a cat stays clear of it */
void main() { vP = position.xy * 2.0; vI = iInfo; vC = open(iInfo.w); vec4 c; if (iInfo.x > 0.5 && iInfo.x < 1.5) c = viewMatrix * vec4(iAt.xyz + vec3(vP * iAt.w, 0.0), 1.0); else { c = viewMatrix * vec4(iAt.xyz, 1.0); vec2 q = vP * iAt.w; if (iInfo.x > 2.5) { q.y *= 0.5; float cs = cos(iInfo.z), sn = sin(iInfo.z); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs); } c.xy += q; } gl_Position = projectionMatrix * c; vec4 e = projectionMatrix * (c - vec4(normalize(c.xyz) * (iInfo.x > 0.5 && iInfo.x < 1.5 ? 4.0 : max(0.0, iAt.w * 0.72 - iAt.z * 1.2) + 4.0), 0.0)); gl_Position.z = e.z / e.w * gl_Position.w; }`;
const CARDF = `uniform float uIds, uTime; ${NOISE} varying vec2 vP; flat varying vec4 vI; flat varying vec3 vC;
void main() { if (uIds > 0.5) discard; float r = length(vP), a; vec3 c = vC; if (vI.x < 1.5) { a = clamp(1.0 - r, 0.0, 1.0); a = vI.x < 0.5 ? a * a * (3.0 - 2.0 * a) * vI.y : smoothstep(0.0, 0.35, a) * vI.y; }
  else if (vI.x < 2.5) { float cs = cos(vI.z), sn = sin(vI.z); vec2 q = mat2(cs, sn, -sn, cs) * vP; a = (exp(-r * r * 60.0) + exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.5) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.5)) * (1.0 - smoothstep(0.7, 1.0, r)); c = mix(vC, vec3(1.0), clamp(a, 0.0, 1.0)); }
  else { /* smoke: the head end is at x = 1. Long streaks that come apart toward the other end */
    float s = 0.5 - vP.x * 0.5, y = vP.y + (haze(vec3(vP.x * 2.2 + uTime * 6.0, vI.z * 9.0, 1.0)) - 0.5) * 1.1 * s, rag = haze(vec3(vP.x * 2.6 + uTime * 9.0, y * 6.0, vI.z * 17.0)) * 0.6 + haze(vec3(vP.x * 5.0 + uTime * 14.0, y * 13.0, vI.z * 5.0)) * 0.4, wide = mix(0.62, 0.3, s) * smoothstep(0.0, 0.12, s);
    a = smoothstep(wide, wide * 0.2, abs(y)) * smoothstep(0.22 + s * 0.45, 0.62 + s * 0.35, rag + 0.12) * (1.0 - s) * vI.y; c = mix(vC * 0.12, vC * 1.25, smoothstep(0.45, 0.85, rag * (1.15 - s * 0.4))); }
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/* ---------- the meshes ---------- */
const MOST = 64, CARDS = 200, PER = 20, uIds = { value: 0 }, uEdge = { value: 1 }, uSolid = { value: 1 }, uStream = { value: 1 }, uTime = { value: 0 }; let kit = null, n = 0, m = 0;
function make() { const { P, N, A, T } = build(), geo = new THREE.InstancedBufferGeometry(); geo.setIndex(T); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 4)); geo.instanceCount = 0;
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * PER), PER).setUsage(THREE.DynamicDrawUsage); ['iAt', 'iTurn', 'iPose', 'iMore', 'iTint'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const flat = new THREE.InstancedBufferGeometry(); flat.setIndex([0, 1, 2, 0, 2, 3]); flat.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); flat.instanceCount = 0; const cards = new THREE.InstancedInterleavedBuffer(new Float32Array(CARDS * 8), 8).setUsage(THREE.DynamicDrawUsage); ['iAt', 'iInfo'].forEach((k, i) => flat.setAttribute(k, new THREE.InterleavedBufferAttribute(cards, 4, i * 4)));
  const uniforms = { uIds, uEdge, uSolid, uStream, uTime }, mats = [new THREE.ShaderMaterial({ name: 'cat glow', vertexShader: CARDV, fragmentShader: CARDF, uniforms, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor /* the picture stays solid, or the page behind it shines through */ }), new THREE.ShaderMaterial({ name: 'cat', vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide }), new THREE.ShaderMaterial({ name: 'cat ghost', vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { GHOST: 1 }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })];
  /* they are in the street itself, after the houses and people and before what is see through. In the picture with a number for everyone (the ink lines, gfx.js) they are black, so the line of somebody behind a cat does not lie over it */
  const meshes = mats.map((mt, i) => { const q = new THREE.Mesh(i ? geo : flat, mt); q.frustumCulled = false; q.renderOrder = .5 + i * .1; q.visible = false; q.onBeforeRender = r => { uIds.value = r.getRenderTarget() ? 1 : 0; mt.uniformsNeedUpdate = true; }; return q; });
  const warm = new THREE.Scene(); warm.add(...meshes); for (const q of meshes) q.visible = true; const ready = R.renderer.compileAsync(warm, new THREE.PerspectiveCamera(), R.scene).catch(() => 0); for (const q of meshes) q.visible = false; ready.then(() => { R.scene.add(...meshes); kit.ready = true; });
  return { geo, buf, B: buf.array, flat, cards, C: cards.array, meshes, cold: 3 }; }
const card = (kind, x, y, z, size, strong, turn, color) => { if (m >= CARDS || !(size > .5) || !(strong > 0)) return; const i = m++ * 8, C = kit.C; C[i] = x; C[i + 1] = y; C[i + 2] = z; C[i + 3] = size; C[i + 4] = kind; C[i + 5] = strong; C[i + 6] = turn; C[i + 7] = color; };
const pals = new Map(); let palV = -1;
function pal(look) { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (p) return p; const num = c => parseInt(c.slice(1), 16), own = look && look.body, b = own && env.hex(own), c = (k, to, much) => num(look && look[k] || (own ? env.toHex(env.mixc(b, to, much)) : F('cats.' + k))); p = { fur: num(S(look, 'fur')), body: num(S(look, 'body')), line: c('line', [1, 1, 1], .75), glow: c('glow', [1, 1, 1], .2) }; if (pals.size > 40) pals.clear(); pals.set(look, p); return p; }

/* ---------- poses: front legs, hind legs, back, tail up, tail curl, head. Legs forward and the head up are more, a round back is less ---------- */
const POSES = { leap: [1.45, -1.4, .3, .5, .9, .25], tuck: [.75, .95, -1.5, 1.5, 1.6, -.5], pounce: [1.5, .35, -.55, 1.7, -1.6, -.1], arch: [-.25, .3, -1.7, 1.9, -1.1, .25], sprawl: [.7, -.55, .7, 1.1, -2, .45] };
const WAYS = [['tuck', 'leap', 'pounce'], ['tuck', 'arch', 'leap'], ['leap', 'tuck', 'leap'], ['tuck', 'sprawl', 'pounce'], ['pounce', 'leap', 'arch']], NOW = new Float32Array(6);
function pose(way, k) { const f = k * (way.length - 1), i = Math.min(way.length - 2, Math.floor(f)), a = POSES[way[i]], b = POSES[way[i + 1]], g = smooth(.1, .9, f - i); for (let j = 0; j < 6; j++) NOW[j] = mix(a[j], b[j], g); return NOW; }
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

let cats = [], stars = [], seeds = 0; const SPOT = [0, 0, 0], NEXT = [0, 0, 0];
const start = c => { cats.push(Object.assign(c, { t: -(c.wait || 0), seed: ++seeds % 211, star: .3 + rnd(seeds, 9) * .4 })); if (cats.length > MOST) cats.shift(); return c; };
/* where cat c is at k (0 to 1) of its way */
function where(c, k, out) { if (c.path) { const p = c.path, f = clamp(k, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), t = f - i, a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 3; j++) out[j] = .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); return out; }
  const s = 1 - (1 - k) ** 1.45, far = c.far * s, off = c.off * smooth(0, .55, s); out[0] = c.x + c.dx * far - c.dy * far * off; out[1] = c.y + c.dy * far + c.dx * far * off;
  const L = c.land, low = c.low; if (k < L) { const t = k / L; out[2] = mix(c.z, low, t * t) + c.up * 4 * t * (1 - t); } else { const t = (k - L) / (1 - L); out[2] = low + c.up * .62 * 4 * t * (1 - t * .86); } return out; }
function catSwarm({ x, y, z, dx, dy, reach = 650, deg = 11, n: many = 9, time = .55, look }) { const l = Math.hypot(dx, dy) || 1, size = S(look, 'size'), high = S(look, 'high'), gap = S(look, 'gap'), vary = S(look, 'vary'), wide = Math.tan(deg * Math.PI / 180), s0 = ++seeds; dx /= l; dy /= l;
  /* one tight clump: they lie over each other from the first moment to the last, the big ones in the middle and in front */
  for (let i = 0; i < many; i++) { const r = j => rnd(i + s0 * 13, j), slot = many > 1 ? (i * 2 / (many - 1) - 1) : 0, order = (i * 5 + s0) % many / many, u = clamp(slot + (r(1) - .5) * .22, -1, 1), a = Math.sign(u) * Math.abs(u) ** 1.12, back = order * .2, big = size * (1 + vary * (r(2) * 2 - 1)) * (1.14 - .3 * Math.abs(a));
    start({ x, y, z, dx, dy, look, size: big, far: (reach - big * .7) * (1 - back) * Math.cos(Math.atan(a * wide) * .55), off: a * wide * .93, up: (30 + 74 * r(3)) * high, low: big * .62, land: .5 + .14 * r(4), time: time * (.94 + .12 * r(5)), wait: order * gap, way: WAYS[(i + s0) % WAYS.length], spin: (i % 3 === 1 ? 1 : i % 3 === 2 ? .12 : 0) * S(look, 'tumble') * (r(6) < .75 ? 1 : -1), yaw: (r(7) - .5) * .5 - a * .1, roll: (r(8) - .5) * .9, swarm: true }); }
}
function catThrow({ path, time = .5, size, spin = 1, wait = 0, look }) { if (!path || path.length < 2) return; start({ path, time, look, size: size || S(look, 'size'), spin, wait, way: WAYS[seeds % WAYS.length], yaw: 0, roll: 0, low: 0 }); }

function draw(c) { const k = clamp(c.t / c.time, 0, 1), melt = S(c.look, 'melt'), go = clamp((c.t - c.time + melt * .8) / melt, 0, 1), P = pal(c.look); where(c, k, SPOT); where(c, Math.min(1, k + .02), NEXT); let vx = NEXT[0] - SPOT[0], vy = NEXT[1] - SPOT[1], vz = NEXT[2] - SPOT[2]; const v = Math.hypot(vx, vy); if (v > .01) { c.a = Math.atan2(vy, vx); c.p = Math.atan2(vz, v) * .75; }
  /* squeezed at the mouth, then a pop a little past full size */
  const o = clamp(c.t / Math.min(.2, c.time * .4), 0, 1), grow = o < .7 ? mix(.34, 1.12, smooth(0, .7, o)) : mix(1.12, 1, smooth(.7, 1, o)), s = c.size * grow, q = pose(c.way, clamp(k * 1.04, 0, 1)), wob = Math.sin(c.t * 24 + c.seed) * .12;
  if (n < MOST) { const B = kit.B, i = n++ * PER; qa.setFromAxisAngle(Z, (c.a || 0) + c.yaw * smooth(0, .4, k)); qb.setFromAxisAngle(Y, -(c.p || 0) + c.spin * TAU * smooth(.04, .82, k)); qa.multiply(qb); qb.setFromAxisAngle(X, c.roll * Math.sin(Math.PI * Math.min(1, k * 1.2))); qa.multiply(qb);
    B[i] = SPOT[0]; B[i + 1] = SPOT[1]; B[i + 2] = SPOT[2]; B[i + 3] = s; B[i + 4] = qa.x; B[i + 5] = qa.y; B[i + 6] = qa.z; B[i + 7] = qa.w; B[i + 8] = q[0] + wob; B[i + 9] = q[1] - wob; B[i + 10] = q[2]; B[i + 11] = Math.sin(c.seed * 2.3 + k * 4) * .5; B[i + 12] = q[3] + wob * .8; B[i + 13] = q[4]; B[i + 14] = q[5]; B[i + 15] = go; B[i + 16] = P.fur; B[i + 17] = P.body; B[i + 18] = P.line; B[i + 19] = P.glow; }
  const left = (1 - go) * smooth(0, .3, o); card(0, SPOT[0], SPOT[1], SPOT[2], s * 1.75 * S(c.look, 'halo'), S(c.look, 'shine') * left, 0, P.glow); { const px = -vx, py = -(vy * UP + vz * HIGH), l = Math.hypot(px, py) || 1, far = s * 1.9, turn = Math.atan2(-py, -px); card(3, SPOT[0] - vx / (v || 1) * far * .62, SPOT[1] - vy / (v || 1) * far * .62, SPOT[2], far, S(c.look, 'trail') * (1 - go * .8) * smooth(.1, .5, o), turn, P.body); } const h = SPOT[2] - (c.low || 0); card(1, SPOT[0], SPOT[1], 2, s * .62 / (1 + Math.max(0, h) / 260), .42 * left / (1 + Math.max(0, h) / 130), 0, 0x0a0318);
  if (k > c.star && !c.starred && S(c.look, 'sparkle') > 0) { c.starred = true; if (c.seed % 2 === 0 || !c.swarm) stars.push({ x: SPOT[0] - vx * 2, y: SPOT[1] - vy * 2, z: SPOT[2] + s * .8, size: 22 * Math.min(1.8, S(c.look, 'sparkle')), t: 0, life: .3, turn: rnd(c.seed, 3) * .6 - .3, color: P.line }); } }

/* world.js, once a picture */
function catsStep(dt) { if (!kit) kit = make(); if (!kit.ready) return; n = m = 0;
  let lx = 0, ly = 0, on = 0, lk; for (const c of cats) { c.t += dt; if (c.t <= 0) continue; draw(c); lx += SPOT[0]; ly += SPOT[1]; on++; lk = c.look; } if (cats.length) cats = cats.filter(c => c.t < c.time + S(c.look, 'melt') * .2);
  if (on) { const l = S(lk, 'light'); if (l > 0) env.light({ x: lx / on, y: ly / on, z: 60, r: 330, color: S(lk, 'glow'), power: l * Math.min(1.4, .5 + on * .1) }); }
  for (const q of stars) { q.t += dt; const k = q.t / q.life; if (k < 1) card(2, q.x, q.y, q.z, q.size * (k < .3 ? .3 + k / .3 * .7 : 1 - smooth(.3, 1, k)), 1, q.turn + k * .7, q.color); } if (stars.length) stars = stars.filter(q => q.t < q.life);
  /* the first pictures draw one far under the street, or the first swarm of a fight would stop the game for a moment */
  if (kit.cold && kit.cold--) { if (n < MOST) kit.B.fill(0, n * PER, ++n * PER); card(0, 0, 0, -900, 1, .01, 0, 0); kit.B[(n - 1) * PER + 2] = -900; kit.B[(n - 1) * PER + 3] = 1; kit.B[(n - 1) * PER + 7] = 1; }
  const [a, b, c] = kit.meshes; a.visible = m > 0; b.visible = c.visible = n > 0; uEdge.value = F('cats.rim'); uSolid.value = F('cats.solid'); uStream.value = F('cats.stream'); uTime.value = env.NOW % 600; kit.geo.instanceCount = n; kit.flat.instanceCount = m;
  if (n) { kit.buf.clearUpdateRanges(); kit.buf.addUpdateRange(0, n * PER); kit.buf.needsUpdate = true; } if (m) { kit.cards.clearUpdateRanges(); kit.cards.addUpdateRange(0, m * 8); kit.cards.needsUpdate = true; } }
const catsClear = () => { cats = []; stars = []; if (kit) for (const q of kit.meshes) q.visible = false; };

env.lib({ name: 'Swarm of black cats', kind: 'Magic', use: "catSwarm({ x, y, z, dx, dy, reach: 650, deg: 11, n: 9, time: .55, look }) from the mouth of the case. deg: to each side. look: { size: 74, body: '#7a2cf0' }", play: p => catSwarm({ x: p.x - p.dx * 110, y: p.y - p.dy * 110, z: 80, dx: p.dx, dy: p.dy }) });
env.lib({ name: 'One black cat', kind: 'Magic', use: 'catThrow({ path: [[x, y, z], ...], time: .5, size: 70, spin: 1, look })', play: p => { const at = (d, z) => [p.x + p.dx * d, p.y + p.dy * d, z]; catThrow({ path: [at(-100, 80), at(110, 190), at(330, 42)], time: .6 }); } });
return { catSwarm, catThrow, catsStep, catsClear }; };
