'use strict';
/* Clobber's flurry (R): spectral copies of his own arm. The shape and the paint are cut out of his model, assets/clobber.glb, so a new model or picture changes these too.
   The glove is solid, with his ink line. Behind it the arm comes apart into see through, glowing shreds that stream back, and in the end the whole arm blows away like that. The same idea as Roamer's cats (cats.js).
     fistsFly({ x, y, dx, dy }, dt)     every picture while he punches, from the spot x, y on the street, the way dx, dy. Each arm then finishes by itself
     fistPut({ x, y, z, way: [x, y, z], wide, side, go, seed, body, skin })   every picture: one arm with its knuckles at that spot, its glove wide units wide, in any color. go: 0 solid, 1 blown away
     fistsStep(dt)                      world.js, once a picture
   All arms of one color together are three draw calls (a chroma has its own, `skin` on what fistsFly gets). Drawing only, on the game's clock */
(window.Effects ||= {}).fists = env => {
const { R, clamp, fx } = env, THREE = R.three, F = window.FX.get;
fx('Clobber: R spectral arms', [['cf.n', 'Arms at once', 9, 1, 24, 1, ''], ['cf.life', 'How long one arm lasts', .22, .05, .6, .01, ' s'], ['cf.size', 'Arm size', 1.35, .3, 3, .05, ' x'], ['cf.vary', 'Big and small ones', .2, 0, .8, .05, ' x'], ['cf.reach', 'How far they punch', 185, 60, 400, 5, ' units'], ['cf.wide', 'How far to each side', 88, 0, 250, 1, ' units'], ['cf.high', 'How far up and down', 80, 0, 200, 1, ' units'],
  ['cf.solid', 'How much of an arm is solid', .56, 0, 1, .01, ' x'], ['cf.rag', 'How torn the edge is', .5, 0, 1.5, .05, ' x'], ['cf.stream', 'How far the back streams out', .9, 0, 4, .05, ' x'], ['cf.ghost', 'How strong the ghost is', 1, 0, 2, .05, ' x'], ['cf.rim', 'Glow on the glove', .3, 0, 3, .05, ' x'], ['cf.ink', 'Ink line', 4, 0, 8, .1, ' units'],
  ['cf.body', 'Ghost color', '#1f6bff', 0, 0, 0, 'color'], ['cf.line', 'Bright ghost color', '#bfe4ff', 0, 0, 0, 'color']]);

const HEAD = 'uniform float uIds, uTime, uSolid, uRag, uStream, uGhost, uRim, uInk; uniform vec3 uLine;';
const VERT = `${HEAD} attribute vec3 aSmooth; attribute vec4 iAt; attribute vec4 iWay; attribute vec4 iMore; attribute vec3 iBody;
varying vec3 vN, vW, vRest; varying vec2 vUv; flat varying float vGo, vSeed; flat varying vec3 vBody;
/* x runs along the arm: 0 at the shoulder, 1 at the knuckles. iWay: the way it punches and its roll. iMore: seed, how far gone, which arm, how big */
void main() { vUv = uv; vRest = position; vSeed = iMore.x; vGo = iMore.y; vBody = iBody; float side = iMore.z; vec3 p = position, n = normal, sm = aSmooth;
#ifdef HULL
  p += sm * uInk / iAt.w;
#endif
#ifdef GHOST
  p += sm * (0.015 + 0.05 * vGo);
#endif
  float back = max(0.0, 0.62 - position.x), pull = back * back * uStream * (1.0 + vGo * 1.4); p.x -= pull; float wave = back * back * (0.12 + 0.2 * vGo) * uStream; p.y += sin(position.x * 5.0 + uTime * 14.0 + vSeed) * wave; p.z += cos(position.x * 4.0 + uTime * 11.0 + vSeed * 1.7) * wave;
  p.y *= side; n.y *= side; vec3 f = iWay.xyz, s = normalize(cross(vec3(0.0, 0.0, 1.0), f)), u = cross(f, s); float c = cos(iWay.w), q = sin(iWay.w); vec3 s2 = s * c + u * q, u2 = u * c - s * q; mat3 M = mat3(f, s2, u2);
  vN = M * n; vW = iAt.xyz + M * p * iAt.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
/* premultiplied. The border between solid and ghost is torn, and runs forward over the glove as the arm fades */
const FRAG = `${HEAD} uniform sampler2D uPaint; varying vec3 vN, vW, vRest; varying vec2 vUv; flat varying float vGo, vSeed; flat varying vec3 vBody;
float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float haze(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() { vec3 at = vec3(vRest.x * 6.0 + uTime * 9.0, vRest.y * 13.0, vRest.z * 13.0) + vSeed; float rag = haze(at) * 0.62 + haze(at * 2.1 + 7.0) * 0.38;
  float front = mix(1.0 - uSolid, 1.45, vGo), in1 = vRest.x + (uIds > 0.5 ? 0.0 : (rag - 0.5) * uRag) - front; /* above 0: still solid. Clean in the picture with a number for everyone, or ink is drawn round every shred */
#ifdef GHOST
  if (uIds > 0.5) discard; vec3 n = normalize(vN); float face = abs(dot(normalize(cameraPosition - vW), n)), edge = pow(1.0 - face, 2.0), s = clamp((1.0 - vRest.x) / 1.1, 0.0, 1.0), live = (1.0 - smoothstep(0.45, 1.0, vGo)) * smoothstep(-0.05, 0.3, vRest.x), wisp = smoothstep(0.08, -0.08, in1), burn = exp(-abs(in1) * 16.0);
  float tear = smoothstep(0.05 + s * 0.4 + vGo * 0.5, 0.45 + s * 0.4 + vGo * 0.5, rag + 0.16);
  vec3 c = vBody * edge * uRim * (1.0 - wisp) + (wisp * tear * (vBody * (0.34 + 0.3 * edge) + uLine * pow(rag, 6.0) * (1.0 - s) * 0.3) * (1.0 - s * 0.55) + mix(vBody, uLine, burn * 0.4) * burn * tear * 0.22) * uGhost;
  gl_FragColor = vec4(c * live, wisp * tear * mix(0.72, 0.25, s) * min(1.0, uGhost) * live);
#else
  if (in1 < 0.0) discard;
#ifdef HULL
  if (dot(cameraPosition - vW, vN) > 0.0) discard; /* only the far side of the bigger shape. Not left to three.js: one of the two arms is a mirror image */
  gl_FragColor = vec4(0.012, 0.007, 0.018, 1.0);
#else
  gl_FragColor = vec4(texture2D(uPaint, vUv).rgb * (0.72 + 0.28 * smoothstep(-0.25, 0.35, dot(normalize(vN), vec3(-0.3, 0.35, 0.88)))), 1.0);
#endif
#endif
  #include <colorspace_fragment>
  if (uIds > 0.5) gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }`;

const MOST = 96, PER = 16, uniforms = { uIds: { value: 0 }, uTime: { value: 0 }, uLine: { value: new THREE.Vector3() } }; for (const k of ['Solid', 'Rag', 'Stream', 'Ghost', 'Rim', 'Ink']) uniforms['u' + k] = { value: 0 };
let model = null, asked = false, arms = [], held = [], paint = null; const kits = new Map(); /* one for each chroma that punches, null is his own colors */ let seeds = 0, LONG = 100, WIDE = .3; // LONG: his arm in the file, WIDE: his glove, as a share of that
/* his right arm as he stands in the file, laid along x. Only triangles that hang on the arm, and nothing of the coat */
function cut(model) { let o; model.template.traverse(q => { if (q.isSkinnedMesh) o = q; }); const g = o.geometry, A = g.attributes, bones = o.skeleton.bones, no = n => bones.findIndex(b => b.name === n), own = ['armR', 'foreR', 'handR'].map(no), where = n => new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[no(n)].clone().invert());
  const from = where('armR'), X = where('handR').sub(from).normalize(), Y = new THREE.Vector3(0, 0, 1).cross(X).normalize(), Z = X.clone().cross(Y), much = i => { let m = 0; for (let j = 0; j < 4; j++) if (own.includes(A.skinIndex.getComponent(i, j))) m += A.skinWeight.getComponent(i, j); return m; };
  const P = [], N = [], U = [], v = new THREE.Vector3(), ix = g.index; let top = 1; for (let t = 0; t < ix.count; t += 3) { const tri = [0, 1, 2].map(j => ix.getX(t + j)); if (!tri.every(i => much(i) > .5)) continue; for (const i of tri) { v.fromBufferAttribute(A.position, i).sub(from); P.push(v.dot(X), v.dot(Y), v.dot(Z)); top = Math.max(top, v.dot(X)); v.fromBufferAttribute(A.normal, i); N.push(v.dot(X), v.dot(Y), v.dot(Z)); U.push(A.uv.getX(i), A.uv.getY(i)); } }
  LONG = top; for (let i = 0; i < P.length; i++) P[i] /= top;
  let lo = 9, hi = -9; for (let i = 0; i < P.length; i += 3) if (P[i] > .7) { lo = Math.min(lo, P[i + 1]); hi = Math.max(hi, P[i + 1]); } WIDE = hi - lo;
  /* the ink line needs one direction for each corner, or it opens at every edge */
  const sum = new Map(), key = i => P.slice(i, i + 3).map(q => Math.round(q * 500)).join(); for (let i = 0; i < P.length; i += 3) { const k = key(i), s = sum.get(k) || new THREE.Vector3(); s.add(v.set(N[i], N[i + 1], N[i + 2])); sum.set(k, s); } const S = []; for (let i = 0; i < P.length; i += 3) { v.copy(sum.get(key(i))).normalize(); S.push(v.x, v.y, v.z); }
  const geo = new THREE.InstancedBufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aSmooth', S, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); paint = o.material.map; return geo; }
function make(skin) { const kit = { ready: false, cold: 3 }, geo = cut(model), own = { ...uniforms, uPaint: { value: (skin && skin.list[0]) || paint } }, buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * PER), PER).setUsage(THREE.DynamicDrawUsage); ['iAt', 'iWay', 'iMore'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); geo.setAttribute('iBody', new THREE.InterleavedBufferAttribute(buf, 3, 12)); geo.instanceCount = 0;
  const of = (name, o) => new THREE.ShaderMaterial({ name, vertexShader: VERT, fragmentShader: FRAG, uniforms: own, side: THREE.DoubleSide, ...o }), mats = [of('spectral arm'), of('spectral arm ink', { defines: { HULL: 1 } }), of('spectral arm ghost', { defines: { GHOST: 1 }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })];
  /* like the cats: in the street itself, and black in the picture with a number for everyone, so the ink of somebody behind an arm does not lie over it */
  const meshes = mats.map((mt, i) => { const q = new THREE.Mesh(geo, mt); q.frustumCulled = false; q.renderOrder = i < 2 ? .6 + i * .05 : 5.2; /* the ghost comes after the glow of the hits, or that turns it white */ q.onBeforeRender = r => { uniforms.uIds.value = r.getRenderTarget() ? 1 : 0; mt.uniformsNeedUpdate = true; }; return q; });
  const warm = new THREE.Scene(); warm.add(...meshes); const ready = R.renderer.compileAsync(warm, new THREE.PerspectiveCamera(), R.scene).catch(() => 0); for (const q of meshes) q.visible = false; ready.then(() => { if (kit.gone) return; R.scene.add(...meshes); kit.ready = true; }); return Object.assign(kit, { geo, buf, B: buf.array, meshes }); }
/* a chroma that is gone takes its arms along */
const off = (k, kit) => { kits.delete(k); kit.gone = true; for (const q of kit.meshes) { R.scene.remove(q); q.material.dispose(); } kit.geo.dispose(); };

const frac = v => v - Math.floor(v), rnd = i => frac(Math.sin(i * 91.7) * 43758.5);
/* left, right, left, right, each to another spot in front of him, never two in a row at the same height */
function fistsFly(c, dt) { const gap = F('cf.life') / F('cf.n'); c.wait = Math.min(c.wait || 0, gap) - dt; for (let i = 0; c.wait <= 0 && i < 24; i++) { const n = ++seeds, side = n % 2 ? 1 : -1, l = Math.hypot(c.dx, c.dy) || 1, dx = c.dx / l, dy = c.dy / l, off = side * (.12 + .88 * frac(n * .618)) * F('cf.wide'), up = 118 + (frac(n * .382 + .2) * 2 - 1) * F('cf.high'), far = F('cf.reach') * (.84 + .16 * rnd(n));
    const put = (f, s, z) => new THREE.Vector3(c.x + dx * f - dy * s, c.y + dy * f + dx * s, z), a = put(25, off * .5, 112 + (up - 112) * .4), b = put(far, off, up), way = b.clone().sub(a), d = way.length(); arms.push({ skin: c.skin && c.skin.ready ? c.skin : null, b, way: way.divideScalar(d), d, size: F('cf.size') * LONG * (1 + F('cf.vary') * (rnd(n + 31) * 2 - 1)), side, roll: (rnd(n + 7) - .5) * 1.4, seed: n % 97, t: Math.min(-c.wait, dt), life: F('cf.life') * (.9 + .2 * rnd(n + 3)) }); c.wait += gap; } if (arms.length > MOST) arms.splice(0, arms.length - MOST); }

const fistPut = o => { held.push({ ...o, skin: o.skin && o.skin.ready ? o.skin : null }); };
function fistsStep(dt) { if (!model) { if (!asked) { asked = true; R.load((window.at || String)('assets/clobber.glb')).then(m => { model = m; kits.set(null, make(null)); }, e => console.error('Could not cut out his arm', e)); } arms = []; held = []; return; }
  for (const q of [...arms, ...held]) if (!kits.has(q.skin)) kits.set(q.skin, make(q.skin)); for (const [k, kit] of kits) if (k && !k.ready) off(k, kit); else if (kit.ready) stepOf(k, kit, dt); arms = arms.filter(q => q.t < q.life && kits.has(q.skin)); held = []; }
function stepOf(skin, kit, dt) { let n = 0; const B = kit.B, own = env.hex(F('cf.body')).map(v => v ** 2.2);
  for (const q of arms) { if (q.skin !== skin) continue; q.t += dt; const k = q.t / q.life; if (k >= 1 || n >= MOST) continue; /* out fast, then it hangs at the end and blows away */ const out = 1 - (1 - clamp(k / .5, 0, 1)) ** 3, back = q.size + (q.d - q.size) * (1 - out) + (k > .5 ? -8 * (k - .5) : 0), go = clamp((k - .66) / .34, 0, 1), s = q.size * (.55 + .45 * clamp(k / .2, 0, 1)), i = n++ * PER;
    B[i] = q.b.x - q.way.x * back; B[i + 1] = q.b.y - q.way.y * back; B[i + 2] = q.b.z - q.way.z * back; B[i + 3] = s; B[i + 4] = q.way.x; B[i + 5] = q.way.y; B[i + 6] = q.way.z; B[i + 7] = q.roll; B[i + 8] = q.seed * 1.7; B[i + 9] = go; B[i + 10] = q.side; B.set(own, i + 12); }
  for (const q of held) { if (q.skin !== skin) continue; if (n >= MOST) break; const s = q.wide / WIDE, i = n++ * PER; B[i] = q.x - q.way[0] * s; B[i + 1] = q.y - q.way[1] * s; B[i + 2] = q.z - q.way[2] * s; B[i + 3] = s; B[i + 4] = q.way[0]; B[i + 5] = q.way[1]; B[i + 6] = q.way[2]; B[i + 7] = 0; B[i + 8] = q.seed || 0; B[i + 9] = q.go || 0; B[i + 10] = q.side || 1; B.set(env.hex(q.body).map(v => v ** 2.2), i + 12); }
  /* the first pictures draw one far under the street, or the first flurry of a fight would stop the game for a moment */
  if (kit.cold && kit.cold--) { const i = n++ * PER; B.fill(0, i, i + PER); B[i + 2] = -900; B[i + 3] = 1; B[i + 4] = 1; B[i + 10] = 1; }
  for (const q of kit.meshes) q.visible = n > 0; kit.meshes[1].visible = n > 0 && F('cf.ink') > 0; kit.geo.instanceCount = n; if (!n) return; for (const k of ['Solid', 'Rag', 'Stream', 'Ghost', 'Rim', 'Ink']) uniforms['u' + k].value = F('cf.' + k.toLowerCase()); uniforms.uTime.value = env.NOW % 600; uniforms.uLine.value.set(...env.hex(F('cf.line')).map(v => v ** 2.2));
  kit.buf.clearUpdateRanges(); kit.buf.addUpdateRange(0, n * PER); kit.buf.needsUpdate = true; }
env.wipe.push(() => { arms = []; held = []; for (const kit of kits.values()) for (const q of kit.meshes) q.visible = false; }); // a new match
return { fistsFly, fistPut, fistsStep }; };
