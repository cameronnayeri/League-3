'use strict';
/* Black cats, thrown as a swarm or one at a time, for any champion. The shape is Cameron's model, assets/cat.glb, with a simple skeleton made for bending (people/Cameron/roamer/cat.py): a spine of five, a tail of two and four stubby legs. bend() turns those bones for each cat and a shader does the rest, so all cats together are three draw calls.
   The front of a cat is solid black. Toward the back it comes apart into see through, glowing shreds that stream behind it, and in the end the whole cat blows away like that.
     catSwarm({ x, y, z, dx, dy, reach, deg, n, time, look })     once. From the mouth of a case (x, y, z), the way dx, dy, as far as reach, deg to each side. time: when the first ones are at the end
     catThrow({ path, time, size, spin, wait, look })             once. One cat along a path of two or more points [[x, y, z], ...]. spin: whole tumbles on the way
     catPut({ x, y, z, a, size, pose, look, ... })                every picture, before catsStep. One cat exactly there, for whoever moves it themselves (the ticket's cat, ticket.js). Gives back where its mouth is, or null while the model is still loading. The rest is at catPut below
   look: whatever should differ from the sliders under Black cats in Effects, by the same names: { size: 80, body: '#3ddc6a', glow: '#0b5a2c' }. Keep one look and hand over the same one every time.
   They stand in the street like everybody else: houses and people in front hide them. No light falls on them. Drawing only, on the game's clock */
(window.Effects ||= {}).cats = env => {
const { R, clamp, fx } = env, THREE = R.three, F = window.FX.get, TAU = Math.PI * 2, UP = Math.sin(env.PITCH), HIGH = Math.cos(env.PITCH);
fx('Black cats', [['cats.size', 'Size of a cat', 74, 20, 140, 1, ' units'], ['cats.vary', 'Big and small ones', .15, 0, .7, .05, ' x'], ['cats.high', 'How high they jump', .65, 0, 3, .05, ' x'], ['cats.tumble', 'Tumbling', .3, 0, 3, .1, ' x'], ['cats.gap', 'First to last', .15, 0, .5, .01, ' s'], ['cats.melt', 'Fading out: how long', .26, .05, .6, .01, ' s'],
  ['cats.solid', 'How much of a cat is solid', .7, .3, 2, .05, ' x'], ['cats.stream', 'How far the back streams out', .6, 0, 3, .05, ' x'], ['cats.trail', 'Smoke behind them', .4, 0, 2, .05, ' x'], ['cats.rim', 'Glow on their edges', 1, 0, 3, .05, ' x'], ['cats.halo', 'Glow: how far', 1, 0, 2.5, .05, ' x'], ['cats.shine', 'Glow: how strong', .5, 0, 1.5, .05, ' x'], ['cats.light', 'Light on the street', .8, 0, 3, .05, ' x'], ['cats.sparkle', 'Sparks', 1.2, 0, 3, .1, ' x'],
  ['cats.bend', 'How far they bend', 1, 0, 2, .05, ' x'], ['cats.fur', 'Cat color', '#030106', 0, 0, 0, 'color'], ['cats.body', 'Color of the shreds', '#7a2cf0', 0, 0, 0, 'color'], ['cats.line', 'Bright color', '#e2ccff', 0, 0, 0, 'color'], ['cats.glow', 'Glow color', '#8f5cff', 0, 0, 0, 'color'], ['cats.eyes', 'Eye color', '#fff0c8', 0, 0, 0, 'color']]);
const S = (look, k) => look && look[k] != null ? look[k] : F('cats.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, rnd = (i, s) => { const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5; return h - Math.floor(h); };

/* ---------- the cat. x is forward, z up, 2 long from nose to tail with 0 in the middle of its body. It stands straight, the bones bend it ---------- */
const BONES = 11, order = [], WIDE = BONES * 3;
/* the shape out of the finished model, and where every bone turns, parents first */
function open(model) { let o; model.template.traverse(q => { if (q.isSkinnedMesh) o = q; }); const g = o.geometry, turn = new THREE.Matrix4().makeRotationZ(-Math.PI / 2), M = turn.clone().multiply(o.matrixWorld), geo = new THREE.InstancedBufferGeometry(); geo.setIndex(g.index); geo.setAttribute('position', g.attributes.position.clone().applyMatrix4(M)); geo.setAttribute('normal', g.attributes.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(M))); geo.setAttribute('aBone', g.attributes.skinIndex); geo.setAttribute('aMuch', g.attributes.skinWeight); geo.instanceCount = 0;
  const bones = o.skeleton.bones, add = b => { if (order.some(q => q.b === b)) return; const up = bones.indexOf(b.parent); if (up >= 0) add(b.parent); const p = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(turn); order.push({ b, name: b.name, i: bones.indexOf(b), up, x: p.x, y: p.y, z: p.z, m: new Float32Array(12) }); }; bones.forEach(add); for (const q of order) q.up = order.find(r => r.i === q.up); return geo; }
/* turn the bones of one cat. q: a pose (below), side: how far it bends sideways, wob: a little wobble. up and down is pitch, left and right is yaw, both around the spot where the bone sits */
const TURN = { head: q => [q[5] * .75 + q[2] * .22, .22], chest: q => [q[2] * .4, .3], belly: () => [0, 0], waist: q => [-q[2] * .4, -.3], hips: q => [-q[2] * .34, -.22], tail: q => [-q[3] * .3, -.2], tailtip: q => [-q[3] * .15 - q[4] * .08, -.2], legFL: q => [q[0] * .6 + .1 + q[6], 0], legFR: q => [q[0] * .6 - .1 + q[7], 0], legHL: q => [q[1] * .6 - .1 + q[8], 0], legHR: q => [q[1] * .6 + .1 + q[9], 0] };
function bend(q, side, much, B, at) { for (const o of order) { const [a, w] = TURN[o.name](q), ca = Math.cos(a * much), sa = Math.sin(a * much), cw = Math.cos(w * side * much), sw = Math.sin(w * side * much), m = o.m, p = o.up && o.up.m;
    const r0 = cw * ca, r1 = -sw, r2 = -cw * sa, r3 = sw * ca, r4 = cw, r5 = -sw * sa, r6 = sa, r7 = 0, r8 = ca, tx = o.x - (r0 * o.x + r1 * o.y + r2 * o.z), ty = o.y - (r3 * o.x + r4 * o.y + r5 * o.z), tz = o.z - (r6 * o.x + r7 * o.y + r8 * o.z);
    if (p) for (let j = 0; j < 12; j += 4) { const x = p[j], y = p[j + 1], z = p[j + 2]; m[j] = x * r0 + y * r3 + z * r6; m[j + 1] = x * r1 + y * r4 + z * r7; m[j + 2] = x * r2 + y * r5 + z * r8; m[j + 3] = x * tx + y * ty + z * tz + p[j + 3]; } else m.set([r0, r1, r2, tx, r3, r4, r5, ty, r6, r7, r8, tz]);
    B.set(m, at + o.i * 12); } }

const OPEN = 'vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }';
const VERT = `attribute vec4 aBone; attribute vec4 aMuch; attribute vec4 iAt; attribute vec4 iTurn; attribute vec4 iMore; attribute vec4 iTint; uniform float uStream, uTime; uniform highp sampler2D uBones;
varying vec3 vN; varying vec3 vW; flat varying float vSeed, vCalm, vTone; varying vec3 vRest; flat varying float vGo; flat varying vec3 vFur; flat varying vec3 vBody; flat varying vec3 vLine; flat varying vec3 vHaze; ${OPEN}
mat3x4 bone(float b) { int x = int(b + 0.5) * 3; return mat3x4(texelFetch(uBones, ivec2(x, gl_InstanceID), 0), texelFetch(uBones, ivec2(x + 1, gl_InstanceID), 0), texelFetch(uBones, ivec2(x + 2, gl_InstanceID), 0)); }
vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { mat3x4 B = bone(aBone.x) * aMuch.x + bone(aBone.y) * aMuch.y + bone(aBone.z) * aMuch.z + bone(aBone.w) * aMuch.w; vec3 p = vec4(position, 1.0) * B, n = vec4(normal, 0.0) * B; vRest = position; vGo = iMore.w; vFur = open(iTint.x); vBody = open(iTint.y); vLine = open(iTint.z); vHaze = open(iTint.w);
  vSeed = iMore.x; vTone = iMore.z;
  /* the back half is pulled out behind it like smoke, and sways slowly. Fast or wide waves here make the tail look nervous */
  float stream = uStream * (1.0 - iMore.y), back = max(0.0, -0.3 - position.x), pull = back * back * (1.6 + vGo * 2.6) * stream; vCalm = iMore.y; p.x -= pull * 0.75; p.z = mix(p.z, 0.12, clamp(back * 0.6 * stream, 0.0, 0.8)); float wave = back * back * stream * (0.05 + 0.2 * vGo); p.y += sin(position.x * 2.2 + uTime * 5.0 + vSeed) * wave; p.z += cos(position.x * 2.0 + uTime * 4.0 + vSeed * 1.7) * wave;
  vec3 nw = normalize(spin(iTurn, n)), w = iAt.xyz + spin(iTurn, p) * iAt.w;
#ifdef GHOST
  w += nw * iAt.w * (0.02 + 0.05 * vGo + 0.035 * back);
#endif
  vN = nw; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
#ifdef GHOST
  if (vTone > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // flat cats have no ghost over them
#endif
}`;
const NOISE = window.Flat.GLSL + `float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float haze(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
/* premultiplied. The solid front has holes that grow toward the back. The ghost over it is see through and adds up where parts lie over each other */
const FRAG = `uniform float uIds, uEdge, uSolid, uTime; uniform vec3 uEyes; varying vec3 vRest; varying vec3 vN; varying vec3 vW; flat varying float vGo, vSeed, vCalm, vTone; flat varying vec3 vFur; flat varying vec3 vBody; flat varying vec3 vLine; flat varying vec3 vHaze; ${NOISE}
void main() { vec3 at = vec3(vRest.x * 3.2 + uTime * 5.0, vRest.y * 7.0, vRest.z * 7.0) + vSeed; float rag = haze(at) * 0.62 + haze(at * 2.1 + 7.0) * 0.38; if (uFlat > 0.5) rag = haze(at * 0.6); // flat: big calm tongues
 
  float front = mix(-0.55 - 0.5 * (uSolid - 1.0) - 0.65 * vCalm - 0.7 * min(vTone, 1.0), 1.25, smoothstep(0.0, 0.8, vGo)), in1 = vRest.x + (rag - 0.5) * 0.7 - front; /* above 0: still solid. The border runs forward as it fades */
  float face = abs(dot(normalize(cameraPosition - vW), normalize(vN))), edge = pow(1.0 - face, 2.4);
#ifdef GHOST
  if (uIds > 0.5) discard; float s = clamp((0.35 - vRest.x) / 1.7, 0.0, 1.0), live = 1.0 - smoothstep(0.35, 1.0, vGo), tear = smoothstep(0.1 + s * 0.45 + vGo * 0.65, 0.5 + s * 0.4 + vGo * 0.6, rag + 0.14), wisp = smoothstep(0.12, -0.12, in1);
  float burn = exp(-abs(in1) * 11.0); /* the border itself glows */
  vec3 c = vHaze * edge * 0.7 * uEdge * (1.0 - wisp) + wisp * tear * (mix(vBody, vBody * 0.2, s) * (0.2 + 0.55 * edge) + vLine * pow(rag, 5.0) * (1.0 - s) * 0.8) + (vHaze * 0.55 + vLine * 0.45 * burn) * burn * tear * 0.5;
  float a = wisp * tear * mix(0.62, 0.3, s); if (uFlat > 0.5) { float hole = eaten(vRest.xz * 3.4 + vec2(uTime * 1.5, 0.0) + vSeed, clamp(s * 0.8 + vGo * 0.8 - 0.12, 0.0, 1.0), vSeed), on = step(in1, 0.0) * hole; if (on < 0.5) discard; float tone1 = edge + (1.0 - s) * 0.45; gl_FragColor = vec4(tone1 > 1.05 ? mix(vBody, vLine, 0.5) : tone1 > 0.62 ? vBody : vBody * 0.3, 1.0); }
  else gl_FragColor = vec4(c * live, a * live);
#else
  if (in1 < 0.0) discard; float eye = vRest.x > 0.5 ? smoothstep(0.105, 0.09, length(vec2(abs(vRest.y) - 0.22, vRest.z - 0.015))) : 0.0; vec3 fur = vFur; if (uFlat > 0.5 && vTone < 0.5) { float up = dot(normalize(vN), vec3(-0.3, 0.12, 0.945)); fur = mix(vFur, vBody * 0.5, step(0.9, up)); }
  if (vTone > 1.5) fur = mix(mix(vFur, vBody, step(0.42, face)), vLine, step(0.8, face)); else if (vTone > 0.5) { float up = dot(normalize(vN), vec3(-0.3, 0.12, 0.945)); fur = mix(mix(vFur, vBody, step(0.6, up)), vLine, step(0.93, up)); }
  gl_FragColor = vec4(mix(fur, uEyes, eye), 1.0);
#endif
  #include <colorspace_fragment>
  if (uIds > 0.5) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }`;
/* flat cards, drawn before the cats so they stay solid: 0 the glow behind one, 1 its shadow on the street, 2 a spark, 3 the smoke that streams behind one */
const CARDV = `attribute vec4 iAt; attribute vec4 iInfo; varying vec2 vP; flat varying vec4 vI; flat varying vec3 vC; ${OPEN}
/* a glow comes just far enough toward the camera that the street does not cut it, so whoever stands in front of a cat stays clear of it */
void main() { vP = position.xy * 2.0; vI = iInfo; vC = open(iInfo.w); vec4 c; if (iInfo.x > 0.5 && iInfo.x < 1.5) c = viewMatrix * vec4(iAt.xyz + vec3(vP * iAt.w, 0.0), 1.0); else { c = viewMatrix * vec4(iAt.xyz, 1.0); vec2 q = vP * iAt.w; if (iInfo.x > 2.5) { q.y *= 0.5; float cs = cos(iInfo.z), sn = sin(iInfo.z); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs); } c.xy += q; } gl_Position = projectionMatrix * c; vec4 e = projectionMatrix * (c - vec4(normalize(c.xyz) * (iInfo.x > 0.5 && iInfo.x < 1.5 ? 4.0 : max(0.0, iAt.w * 0.72 - iAt.z * 1.2) + 4.0), 0.0)); gl_Position.z = e.z / e.w * gl_Position.w; }`;
const CARDF = `uniform float uIds, uTime; ${NOISE} varying vec2 vP; flat varying vec4 vI; flat varying vec3 vC;
void main() { if (uIds > 0.5) discard; float r = length(vP), a, rag = 0.0; vec3 c = vC; if (vI.x < 1.5) { a = clamp(1.0 - r, 0.0, 1.0); a = vI.x < 0.5 ? a * a * (3.0 - 2.0 * a) * vI.y : smoothstep(0.0, 0.35, a) * vI.y; }
  else if (vI.x < 2.5) { float cs = cos(vI.z), sn = sin(vI.z); vec2 q = mat2(cs, sn, -sn, cs) * vP; a = (exp(-r * r * 60.0) + exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.5) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.5)) * (1.0 - smoothstep(0.7, 1.0, r)); c = mix(vC, vec3(1.0), clamp(a, 0.0, 1.0)); }
  else { /* smoke: the head end is at x = 1. Long streaks that come apart toward the other end */
    float s = 0.5 - vP.x * 0.5, y = vP.y + (haze(vec3(vP.x * 1.3 + uTime * 2.5, 9.0, 1.0)) - 0.5) * 0.45 * s, wide = mix(0.62, 0.3, s) * smoothstep(0.0, 0.12, s); rag = haze(vec3(vP.x * 1.8 + uTime * 5.0, y * 6.0, 17.0)) * 0.6 + haze(vec3(vP.x * 3.4 + uTime * 8.0, y * 13.0, 5.0)) * 0.4;
    a = smoothstep(wide, wide * 0.2, abs(y)) * smoothstep(0.22 + s * 0.45, 0.62 + s * 0.35, rag + 0.12) * (1.0 - s) * vI.y; c = mix(vC * 0.12, vC * 1.25, smoothstep(0.45, 0.85, rag * (1.15 - s * 0.4))); }
  if (uFlat > 0.5) { if (vI.x > 2.5) { a = step(0.16, a) * 0.95; c = rag > 0.62 ? vC : vC * 0.3; } else if (vI.x > 1.5) { a = step(0.5, a); c = vC; } else a *= 0.7; if (a < 0.01) discard; }
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/* ---------- the meshes ---------- */
const MOST = 64, CARDS = 200, PER = 16, uIds = { value: 0 }, uEdge = { value: 1 }, uSolid = { value: 1 }, uStream = { value: 1 }, uTime = { value: 0 }, uEyes = { value: new THREE.Vector3() }, uBones = { value: null }; let kit = null, asked = false, n = 0, m = 0;
function make(model) { const geo = open(model), bones = new Float32Array(MOST * WIDE * 4), sheet = new THREE.DataTexture(bones, WIDE, MOST, THREE.RGBAFormat, THREE.FloatType); uBones.value = sheet; sheet.needsUpdate = true;
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * PER), PER).setUsage(THREE.DynamicDrawUsage); ['iAt', 'iTurn', 'iMore', 'iTint'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const flat = new THREE.InstancedBufferGeometry(); flat.setIndex([0, 1, 2, 0, 2, 3]); flat.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); flat.instanceCount = 0; const cards = new THREE.InstancedInterleavedBuffer(new Float32Array(CARDS * 8), 8).setUsage(THREE.DynamicDrawUsage); ['iAt', 'iInfo'].forEach((k, i) => flat.setAttribute(k, new THREE.InterleavedBufferAttribute(cards, 4, i * 4)));
  const uniforms = { uFlat: window.Flat.on, uIds, uEdge, uSolid, uStream, uTime, uEyes, uBones }, mats = [new THREE.ShaderMaterial({ name: 'cat glow', vertexShader: CARDV, fragmentShader: CARDF, uniforms, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor /* the picture stays solid, or the page behind it shines through */ }), new THREE.ShaderMaterial({ name: 'cat', vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide }), new THREE.ShaderMaterial({ name: 'cat ghost', vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { GHOST: 1 }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })];
  /* they are in the street itself, after the houses and people and before what is see through. In the picture with a number for everyone (the ink lines, gfx.js) they are black, so the line of somebody behind a cat does not lie over it */
  const meshes = mats.map((mt, i) => { const q = new THREE.Mesh(i ? geo : flat, mt); q.frustumCulled = false; q.renderOrder = .5 + i * .1; q.visible = false; q.onBeforeRender = r => { uIds.value = r.getRenderTarget() ? 1 : 0; mt.uniformsNeedUpdate = true; }; return q; });
  const warm = new THREE.Scene(); warm.add(...meshes); for (const q of meshes) q.visible = true; const ready = R.renderer.compileAsync(warm, new THREE.PerspectiveCamera(), R.scene).catch(() => 0); for (const q of meshes) q.visible = false; ready.then(() => { R.scene.add(...meshes); kit.ready = true; });
  return { geo, buf, B: buf.array, bones, sheet, flat, cards, C: cards.array, meshes, cold: 3 }; }
const card = (kind, x, y, z, size, strong, turn, color) => { if (m >= CARDS || !(size > .5) || !(strong > 0)) return; const i = m++ * 8, C = kit.C; C[i] = x; C[i + 1] = y; C[i + 2] = z; C[i + 3] = size; C[i + 4] = kind; C[i + 5] = strong; C[i + 6] = turn; C[i + 7] = color; };
const pals = new Map(); let palV = -1;
function pal(look) { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (p) return p; const num = c => parseInt(c.slice(1), 16), own = look && look.body, b = own && env.hex(own), c = (k, to, much) => num(look && look[k] || (own ? env.toHex(env.mixc(b, to, much)) : F('cats.' + k))); p = { fur: num(S(look, 'fur')), body: num(S(look, 'body')), line: c('line', [1, 1, 1], .75), glow: c('glow', [1, 1, 1], .2) }; if (pals.size > 40) pals.clear(); pals.set(look, p); return p; }

/* ---------- poses: front legs, hind legs, back, tail up, tail curl, head. Legs forward and the head up are more, a round back is less ---------- */
const POSES = { leap: [1.45, -1.4, .3, .5, .9, .25], tuck: [.75, .95, -1.5, 1.5, 1.6, -.5], pounce: [1.5, .35, -.55, 1.7, -1.6, -.1], arch: [-.25, .3, -1.7, 1.9, -1.1, .25], sprawl: [.7, -.55, .7, 1.1, -2, .45] };
const WAYS = [['tuck', 'leap', 'pounce'], ['tuck', 'arch', 'leap'], ['leap', 'tuck', 'leap'], ['tuck', 'sprawl', 'pounce'], ['pounce', 'leap', 'arch']], NOW = new Float32Array(10); // the last four: every leg by itself, front left, front right, hind left, hind right
function pose(way, k) { const f = k * (way.length - 1), i = Math.min(way.length - 2, Math.floor(f)), a = POSES[way[i]], b = POSES[way[i + 1]], g = smooth(.1, .9, f - i); for (let j = 0; j < 6; j++) NOW[j] = mix(a[j], b[j], g); return NOW; }
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

let cats = [], stars = [], seeds = 0; const SPOT = [0, 0, 0], NEXT = [0, 0, 0];
const start = c => { cats.push(Object.assign(c, { t: -(c.wait || 0), seed: ++seeds % 211, star: .3 + rnd(seeds, 9) * .4 })); if (cats.length > MOST) cats.shift(); return c; };
/* where cat c is at k (0 to 1) of its way */
function where(c, k, out) { if (c.path) { const p = c.path, f = clamp(k, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), t = f - i, a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 3; j++) out[j] = .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); return out; }
  const s = 1 - (1 - k) ** 1.45, far = c.far * s, off = c.off * smooth(0, .55, s); out[0] = c.x + c.dx * far - c.dy * far * off; out[1] = c.y + c.dy * far + c.dx * far * off;
  const L = c.land, low = c.low; if (k < L) { const t = k / L; out[2] = mix(c.z, low, t * t) + c.up * 4 * t * (1 - t); } else { const t = (k - L) / (1 - L); out[2] = low + c.up * .62 * 4 * t * (1 - t * .86); } return out; }
/* the cats of a swarm, not started yet: for catSwarm, and for whoever draws them another way (catAt) */
function catPack({ x, y, z, dx, dy, reach = 650, deg = 11, n: many = 9, time = .55, look }) { const l = Math.hypot(dx, dy) || 1, size = S(look, 'size'), high = S(look, 'high'), gap = S(look, 'gap'), vary = S(look, 'vary'), wide = Math.tan(deg * Math.PI / 180), s0 = ++seeds; dx /= l; dy /= l; const pack = [];
  /* one tight clump: they lie over each other from the first moment to the last, the big ones in the middle and in front */
  for (let i = 0; i < many; i++) { const r = j => rnd(i + s0 * 13, j), slot = many > 1 ? (i * 2 / (many - 1) - 1) : 0, order = (i * 5 + s0) % many / many, u = clamp(slot + (r(1) - .5) * .22, -1, 1), a = Math.sign(u) * Math.abs(u) ** 1.12, back = order * .2, big = size * (1 + vary * (r(2) * 2 - 1)) * (1.14 - .3 * Math.abs(a));
    pack.push({ x, y, z, dx, dy, look, seed: (s0 * 7 + i) % 211, size: big, far: (reach - big * .7) * (1 - back) * Math.cos(Math.atan(a * wide) * .55), off: a * wide * .93, up: (30 + 74 * r(3)) * high, low: big * .5, land: .5 + .14 * r(4), time: time * (.94 + .12 * r(5)), wait: order * gap, way: WAYS[(i + s0) % WAYS.length], spin: (i % 3 === 1 ? 1 : i % 3 === 2 ? .12 : 0) * S(look, 'tumble') * (r(6) < .75 ? 1 : -1), yaw: (r(7) - .5) * .5 - a * .1, roll: (r(8) - .5) * .9, swarm: true }); }
  return pack; }
const catSwarm = o => { for (const c of catPack(o)) start(c); };
/* where cat c of a pack is t seconds after the throw, ready for catPut, or null before it is out. go: how far it has come apart */
function catAt(c, t) { t -= c.wait || 0; if (t <= 0) return null; const k = clamp(t / c.time, 0, 1), a = where(c, k, [0, 0, 0]), b = where(c, Math.min(1, k + .02), [0, 0, 0]), v = Math.hypot(b[0] - a[0], b[1] - a[1]), o = clamp(t / Math.min(.2, c.time * .4), 0, 1), melt = S(c.look, 'melt');
  if (v > .01) { c.a = Math.atan2(b[1] - a[1], b[0] - a[0]); c.p = Math.atan2(b[2] - a[2], v) * .75; }
  return { x: a[0], y: a[1], z: a[2], a: (c.a || 0) + c.yaw * smooth(0, .4, k), tip: (c.p || 0) - c.spin * TAU * smooth(.04, .82, k), roll: c.roll * Math.sin(Math.PI * Math.min(1, k * 1.2)), pose: pose(c.way, clamp(k * 1.04, 0, 1)).slice(), side: Math.sin(c.seed * 2.3 + k * 4), size: c.size * (o < .7 ? mix(.34, 1.12, smooth(0, .7, o)) : mix(1.12, 1, smooth(.7, 1, o))), go: clamp((t - c.time + melt * .8) / melt, 0, 1), seed: c.seed, ground: c.low, k }; }
function catThrow({ path, time = .5, size, spin = 1, wait = 0, look }) { if (!path || path.length < 2) return; start({ path, time, look, size: size || S(look, 'size'), spin, wait, way: WAYS[seeds % WAYS.length], yaw: 0, roll: 0, low: 0 }); }

/* one cat, placed by somebody else. tone: 1 or 2 draws it whole, in flat colors with sharp edges and nothing see through, for styles 2 and 5 (restyle.js): 1 lit from above, 2 hot in the middle. a: the way it faces, tip: nose up, roll, pose: like POSES plus the four legs (or the name of a way in WAYS by number and k), side: how far it bends to its left, go: 0 whole to 1 blown away, calm: 0 streams behind like the swarm, 1 walks and keeps its shape, move: [x, y, z] the way it flies, for the smoke behind it, ground: how high it stands when it is down */
let puts = []; const catPose = (way, k) => pose(WAYS[way], clamp(k, 0, 1));
function catPut(c) { if (!kit || !kit.ready || puts.length >= 24) return null; const b = new Float32Array(WIDE * 4); bend(c.pose, c.side || 0, S(c.look, 'bend'), b, 0); qa.setFromAxisAngle(Z, c.a); qb.setFromAxisAngle(Y, -(c.tip || 0)); qa.multiply(qb); qb.setFromAxisAngle(X, c.roll || 0); qa.multiply(qb); puts.push({ ...c, b, q: [qa.x, qa.y, qa.z, qa.w] });
  const at = order.find(o => o.name === 'head').i * 12, to = (x, y, z, w) => V3.set(b[at] * x + b[at + 1] * y + b[at + 2] * z + b[at + 3] * w, b[at + 4] * x + b[at + 5] * y + b[at + 6] * z + b[at + 7] * w, b[at + 8] * x + b[at + 9] * y + b[at + 10] * z + b[at + 11] * w).applyQuaternion(qa); to(1, 0, 0, 0); const a = Math.atan2(V3.y, V3.x); to(.84, 0, -.09, 1); return { x: c.x + V3.x * c.size, y: c.y + V3.y * c.size, z: c.z + V3.z * c.size, a }; }
const V3 = new THREE.Vector3();
function drawPut(c) { const P = pal(c.look), s = c.size, go = clamp(c.go || 0, 0, 1), calm = c.calm || 0, left = 1 - go; if (n < MOST) { const B = kit.B, i = n++ * PER; B.set([c.x, c.y, c.z, s, ...c.q, (c.seed || 0) * 1.7, calm, c.tone || 0, go, P.fur, P.body, P.line, P.glow], i); kit.bones.set(c.b, (n - 1) * WIDE * 4); }
  card(0, c.x, c.y, c.z, s * 1.75 * S(c.look, 'halo'), S(c.look, 'shine') * left, 0, P.glow); const h = Math.max(0, c.z - (c.ground || 0)); card(1, c.x, c.y, 2, s * .75 / (1 + h / 260), .5 * left / (1 + h / 130), 0, 0x0a0318);
  if (c.move && calm < 1) { const [vx, vy, vz] = c.move, v = Math.hypot(vx, vy) || 1, far = s * 1.9; card(3, c.x - vx / v * far * .62, c.y - vy / v * far * .62, c.z, far, S(c.look, 'trail') * left * (1 - calm), Math.atan2(vy * UP + vz * HIGH, vx), P.body); } }

function draw(c) { const k = clamp(c.t / c.time, 0, 1), melt = S(c.look, 'melt'), go = clamp((c.t - c.time + melt * .8) / melt, 0, 1), P = pal(c.look); where(c, k, SPOT); where(c, Math.min(1, k + .02), NEXT); let vx = NEXT[0] - SPOT[0], vy = NEXT[1] - SPOT[1], vz = NEXT[2] - SPOT[2]; const v = Math.hypot(vx, vy); if (v > .01) { c.a = Math.atan2(vy, vx); c.p = Math.atan2(vz, v) * .75; }
  /* squeezed at the mouth, then a pop a little past full size */
  const o = clamp(c.t / Math.min(.2, c.time * .4), 0, 1), grow = o < .7 ? mix(.34, 1.12, smooth(0, .7, o)) : mix(1.12, 1, smooth(.7, 1, o)), s = c.size * grow, q = pose(c.way, clamp(k * 1.04, 0, 1)), wob = Math.sin(c.t * 24 + c.seed) * .12;
  if (n < MOST) { const B = kit.B, i = n++ * PER; qa.setFromAxisAngle(Z, (c.a || 0) + c.yaw * smooth(0, .4, k)); qb.setFromAxisAngle(Y, -(c.p || 0) + c.spin * TAU * smooth(.04, .82, k)); qa.multiply(qb); qb.setFromAxisAngle(X, c.roll * Math.sin(Math.PI * Math.min(1, k * 1.2))); qa.multiply(qb);
    B[i] = SPOT[0]; B[i + 1] = SPOT[1]; B[i + 2] = SPOT[2]; B[i + 3] = s; B[i + 4] = qa.x; B[i + 5] = qa.y; B[i + 6] = qa.z; B[i + 7] = qa.w; B[i + 8] = c.seed * 1.7; B[i + 9] = B[i + 10] = 0; B[i + 11] = go; B[i + 12] = P.fur; B[i + 13] = P.body; B[i + 14] = P.line; B[i + 15] = P.glow; q[0] += wob; q[1] -= wob; bend(q, Math.sin(c.seed * 2.3 + k * 4), S(c.look, 'bend'), kit.bones, (n - 1) * WIDE * 4); }
  const left = (1 - go) * smooth(0, .3, o); card(0, SPOT[0], SPOT[1], SPOT[2], s * 1.75 * S(c.look, 'halo'), S(c.look, 'shine') * left, 0, P.glow); { const px = -vx, py = -(vy * UP + vz * HIGH), l = Math.hypot(px, py) || 1, far = s * 1.9, turn = Math.atan2(-py, -px); card(3, SPOT[0] - vx / (v || 1) * far * .62, SPOT[1] - vy / (v || 1) * far * .62, SPOT[2], far, S(c.look, 'trail') * (1 - go * .8) * smooth(.1, .5, o), turn, P.body); } const h = SPOT[2] - (c.low || 0); card(1, SPOT[0], SPOT[1], 2, s * .62 / (1 + Math.max(0, h) / 260), .42 * left / (1 + Math.max(0, h) / 130), 0, 0x0a0318);
  if (k > c.star && !c.starred && S(c.look, 'sparkle') > 0) { c.starred = true; if (c.seed % 2 === 0 || !c.swarm) stars.push({ x: SPOT[0] - vx * 2, y: SPOT[1] - vy * 2, z: SPOT[2] + s * .8, size: 22 * Math.min(1.8, S(c.look, 'sparkle')), t: 0, life: .3, turn: rnd(c.seed, 3) * .6 - .3, color: P.line }); } }

/* world.js, once a picture */
function catsStep(dt) { if (!kit) { if (!asked) { asked = true; R.load((window.at || String)('assets/cat.glb')).then(m => { kit = make(m); }, e => console.error('Could not open the cat', e)); } if (!kit) { cats = []; puts = []; return; } } if (!kit.ready) return; n = m = 0;
  let lx = 0, ly = 0, on = 0, lk; for (const c of cats) { c.t += dt; if (c.t <= 0) continue; draw(c); lx += SPOT[0]; ly += SPOT[1]; on++; lk = c.look; } if (cats.length) cats = cats.filter(c => c.t < c.time + S(c.look, 'melt') * .2);
  /* a cat that walks on glowing marks: its see through back has to come after them */
  kit.meshes[2].renderOrder = puts.length ? 5.2 : .7; for (const c of puts) drawPut(c); puts = [];
  if (on) { const l = S(lk, 'light'); if (l > 0) env.light({ x: lx / on, y: ly / on, z: 60, r: 330, color: S(lk, 'glow'), power: l * Math.min(1.4, .5 + on * .1) }); }
  for (const q of stars) { q.t += dt; const k = q.t / q.life; if (k < 1) card(2, q.x, q.y, q.z, q.size * (k < .3 ? .3 + k / .3 * .7 : 1 - smooth(.3, 1, k)), 1, q.turn + k * .7, q.color); } if (stars.length) stars = stars.filter(q => q.t < q.life);
  /* the first pictures draw one far under the street, or the first swarm of a fight would stop the game for a moment */
  if (kit.cold && kit.cold--) { if (n < MOST) kit.B.fill(0, n * PER, ++n * PER); card(0, 0, 0, -900, 1, .01, 0, 0); kit.B[(n - 1) * PER + 2] = -900; kit.B[(n - 1) * PER + 3] = 1; kit.B[(n - 1) * PER + 7] = 1; }
  const [a, b, c] = kit.meshes; a.visible = m > 0; b.visible = c.visible = n > 0; uEdge.value = F('cats.rim'); uSolid.value = F('cats.solid'); uStream.value = F('cats.stream'); uTime.value = env.NOW % 600; { const e = env.hex(F('cats.eyes')); uEyes.value.set(...e.map(v => v ** 2.2)); } kit.geo.instanceCount = n; kit.flat.instanceCount = m;
  if (n) { kit.buf.clearUpdateRanges(); kit.buf.addUpdateRange(0, n * PER); kit.buf.needsUpdate = true; kit.sheet.needsUpdate = true; } if (m) { kit.cards.clearUpdateRanges(); kit.cards.addUpdateRange(0, m * 8); kit.cards.needsUpdate = true; } }
const catsClear = () => { cats = []; puts = []; stars = []; if (kit) for (const q of kit.meshes) q.visible = false; };

env.lib({ name: 'Swarm of black cats', kind: 'Magic', use: "catSwarm({ x, y, z, dx, dy, reach: 650, deg: 11, n: 9, time: .55, look }) from the mouth of the case. deg: to each side. look: { size: 74, body: '#7a2cf0' }", play: p => catSwarm({ x: p.x - p.dx * 110, y: p.y - p.dy * 110, z: 80, dx: p.dx, dy: p.dy }) });
env.lib({ name: 'One black cat', kind: 'Magic', use: 'catThrow({ path: [[x, y, z], ...], time: .5, size: 70, spin: 1, look })', play: p => { const at = (d, z) => [p.x + p.dx * d, p.y + p.dy * d, z]; catThrow({ path: [at(-100, 80), at(110, 190), at(330, 42)], time: .6 }); } });
return { catPack, catAt, catSwarm, catThrow, catPut, catPose, catsStep, catsClear }; };
