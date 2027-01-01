'use strict';
/* The smoke that hides people: the brush in the alleys and the steam vents. A few giant lumps in two flat colors, with dark gaps where they meet,
   after the smoke in Promare (sakugabooru post 111890, Cameron's pick "Giants").

   A cloud is a few big masses with smaller puffs all along its edge, and lumps well up on top of each one and roll down over it. They are real balls in space, so they hide each other and people stand
   in front of them or behind. Then the picture is made flat: the light knows the mass first and the lump second, and what lies deep between two lumps falls into the shade.

   The edge of the smoke is the edge of the hiding. The puffs along it touch it from the inside, and a flat floor of smoke lies under everything, so no slider can open a hole.

   Clouds nobody you can see is in are thick. As soon as one of them is somebody you can see, that whole cloud fades and is drawn a bit differently: its light side goes
   thin and its gaps stay as lines. Everyone inside gets a little darker. It only goes by the units this page draws, so it never tells that somebody hidden is in there.

     env.smogMap(M)              a new map: where the brush is
     env.within(u, x, y, dt)     somebody who is drawn this picture. Gives how far in they are, 0 to 1, as it fades in and out
     env.shadow(items, from, k)  makes what they are drawn with, from that place in the list on, darker and a bit see-through
     env.smogging(o, dt, items)  once a picture, after everybody. o is what frame() in world.js gets
     env.smogJobs()              its shaders, for the loading screen

   How it is drawn: 1 the balls on a picture of their own (light, height above the street, how open, there or not), and the bites that eat a cloud when a vent stops.
   2 that picture blurred at a quarter of the size, twice. 3 light or shade for each pixel. 4 the colors, into the game, as deep in the picture as the balls are.
   Only the part of the screen with smoke in it is drawn. With no cloud in sight it costs nothing.

   Drawing only. Who sees whom is decided by lit() in engine.js */
(window.Effects ||= {}).vents = env => {
const { R, PITCH, clamp, fx, set } = env, THREE = R.three;
fx('Smog', [
  ['smog.col', 'Light side', '#dcd3dc', 0, 0, 0, 'color'], ['smog.low', 'Light side, down by the street', '#cbbfd0', 0, 0, 0, 'color'], ['smog.dark', 'Shadow side', '#7d7790', 0, 0, 0, 'color'], ['smog.deep', 'Shadow side, down by the street', '#5d5775', 0, 0, 0, 'color'],
  ['smog.lit', 'How much of it is in the light', .5, 0, 1, .01, ''], ['smog.gap', 'Dark gaps between the lumps', 1, 0, 3, .05, ' x'], ['smog.bend', 'How uneven the outlines are', 1, 0, 3, .05, ' x'],
  ['smog.tall', 'How high it stands', 1, .3, 2, .01, ' x'], ['smog.flow', 'How long a lump lasts: longer is a slower flow', 14, 2, 40, .5, ' s'], ['smog.blob', 'Size of the big masses', 1, .5, 1.5, .01, ' x'], ['smog.bump', 'Size of the lumps on them', .8, .3, 1.2, .01, ' x'], ['smog.edge', 'Size of the puffs along the edge', 1, .5, 1.6, .01, ' x'], ['smog.draws', 'Drawings a second', 12.5, 4, 60, .5, ''],
  ['smog.open', 'With somebody you see inside: how solid the light side stays', .42, 0, 1, .01, ' x'], ['smog.lines', 'With somebody you see inside: how solid the shadow side stays', .74, 0, 1, .01, ' x'], ['smog.light', 'With somebody you see inside: how much lighter', .35, 0, 1, .01, ' x'],
  ['smog.dim', 'Whoever is inside: how much darker', .74, 0, .95, .01, ' x'], ['smog.clear', 'Whoever is inside: how see-through', .2, 0, .8, .01, ' x'], ['smog.fast', 'How long that change takes', .15, .02, 1, .01, ' s'],
  ['smog.muffle', 'You are inside: how muffled everything else sounds', .7, 0, 1, .01, ' x']]);
const S = set('smog');
const TAU = Math.PI * 2, SN = Math.sin(PITCH), CS = Math.cos(PITCH), CAP = 2400, BITES = 300, LUMPS = 6, FLOOR = 6000;
const mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, t) => clamp((t - a) / (b - a), 0, 1), out = t => 1 - (1 - clamp(t, 0, 1)) ** 2.6, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const dice = seed => { let s = Math.floor(seed * 7919 + 13) >>> 0 || 1; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }; };

/* soft noise that repeats, two kinds of it, 5 waves to a picture. Made once, so the shaders only have to look it up */
function soft() {
  const N = 128, data = new Uint8Array(N * N * 4), rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const at = (u, v, n, s) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), g = (p, q) => rnd((i + p) % n, (j + q) % n, s); return mix(mix(g(0, 0), g(1, 0), a), mix(g(0, 1), g(1, 1), a), b); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; data[k] = 255 * at(x / N, y / N, 5, 20); data[k + 1] = 255 * at(x / N, y / N, 5, 30); data[k + 2] = 255 * at(x / N, y / N, 5, 40); data[k + 3] = 255; }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/* ---------- the shaders ---------- */
const U = { map: { value: soft() }, clock: { value: 0 }, bend: { value: 1 }, rt: { value: new THREE.Vector3(1, 0, 0) }, up: { value: new THREE.Vector3(0, SN, CS) }, to: { value: new THREE.Vector3(0, -CS, SN) }, eye: { value: new THREE.Vector3() }, lens: { value: new THREE.Vector2() },
  box: { value: new THREE.Vector4(-1, -1, 1, 1) }, balls: { value: null }, blur: { value: null }, tone: { value: null }, texel: { value: new THREE.Vector2() }, px: { value: 1 }, lit: { value: .5 }, gap: { value: 1 },
  tint: R.smogLook.tint, dens: R.smogLook.dens, light: { value: new THREE.Vector3() }, low: { value: new THREE.Vector3() }, dark: { value: new THREE.Vector3() }, deep: { value: new THREE.Vector3() }, thin: { value: new THREE.Vector3() }, way: { value: new THREE.Vector2() }, src: { value: null } };
const quads = (n, per) => {
  const all = new THREE.InstancedInterleavedBuffer(new Float32Array(n * per), per).setUsage(THREE.DynamicDrawUsage), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('iAt', new THREE.InterleavedBufferAttribute(all, 4, 0));
  if (per > 4) g.setAttribute('iMass', new THREE.InterleavedBufferAttribute(all, 4, 4));
  g.instanceCount = 0;
  return { g, all, n: 0 };
};
const balls = quads(CAP, 8), bites = quads(BITES, 4);
/* the floor: the whole area as one flat shape right over the street, so that no gap between two lumps ever shows the street */
const floor = { g: new THREE.BufferGeometry(), at: new THREE.BufferAttribute(new Float32Array(FLOOR * 3), 3).setUsage(THREE.DynamicDrawUsage), n: 0 };
floor.g.setAttribute('position', floor.at);
floor.g.setDrawRange(0, 0);
/* a hand never draws a circle: the whole picture is bent a little, and a bit differently in each drawing. It lies on the street, so it stays put when the camera moves */
const BEND = `uniform sampler2D map; uniform float clock, bend; uniform vec3 rt, up, to;
vec2 bent(vec2 p) { return ((texture2D(map, p / 550. + vec2(.1, clock * .1)).rg - .5) * 20. + (texture2D(map, p / 110. + vec2(.4, clock * .26)).rg - .5) * 1.4) * bend; }`;
const CARD = `attribute vec4 iAt; uniform vec3 rt, up; varying vec2 vP; varying vec4 vAt;`;
const plain = { depthTest: false, depthWrite: false, blending: THREE.NoBlending };
const ballMat = new THREE.ShaderMaterial({ name: 'Smog: lumps', uniforms: U, blending: THREE.NoBlending,
  vertexShader: `attribute vec4 iMass; ${CARD} varying vec4 vMass;
void main() { vAt = iAt; vMass = iMass; vec2 q = position.xy * (iAt.w + 14.); vP = vec2(dot(iAt.xyz, rt), dot(iAt.xyz, up)) + q; gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + rt * q.x + up * q.y, 1.); }`,
  fragmentShader: `${BEND} uniform mat4 projectionMatrix; varying vec2 vP; varying vec4 vAt, vMass;
void main() { vec2 d = vP + bent(vP) - vec2(dot(vAt.xyz, rt), dot(vAt.xyz, up)); float e = vAt.w * vAt.w - dot(d, d); if (e <= 0.) discard;
  vec3 n = vec3(d, sqrt(e)), at = vAt.xyz + rt * n.x + up * n.y + to * n.z; if (at.z < 0.) discard;
  vec3 m = at - vMass.xyz; m = normalize(vec3(dot(m, rt), dot(m, up), dot(m, to)) + 1e-4); n /= vAt.w;
  const vec3 L = vec3(-.2564, .8206, .5129);
  float rough = texture2D(map, vP / 170. + vec2(.7, clock * .08)).b - .5 + .6 * (texture2D(map, vP / 65. + vec2(.2, clock * .14)).b - .5);
  vec4 c = projectionMatrix * viewMatrix * vec4(at, 1.); gl_FragDepth = c.z / c.w * .5 + .5;
  gl_FragColor = vec4(.5 * dot(m, L) + .4 * dot(n, L) + .18 * rough, at.z, vMass.w, 1.); }` });
const floorMat = new THREE.ShaderMaterial({ name: 'Smog: floor', uniforms: U, blending: THREE.NoBlending, side: THREE.DoubleSide,
  vertexShader: 'varying float vOpen; void main() { vOpen = position.z; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 3., 1.); }',
  fragmentShader: 'varying float vOpen; void main() { gl_FragColor = vec4(-.1, 3., vOpen, 1.); }' });
const biteMat = new THREE.ShaderMaterial({ name: 'Smog: bites', uniforms: U, ...plain,
  vertexShader: `${CARD} void main() { vAt = iAt; vec2 q = position.xy * (iAt.w + 18.); vP = vec2(dot(iAt.xyz, rt), dot(iAt.xyz, up)) + q; gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + rt * q.x + up * q.y, 1.); }`,
  fragmentShader: `${BEND} varying vec2 vP; varying vec4 vAt; void main() { if (length(vP + bent(vP) * 1.4 - vec2(dot(vAt.xyz, rt), dot(vAt.xyz, up))) > vAt.w) discard; gl_FragColor = vec4(0.); }` });
const FLAT = 'uniform vec4 box; varying vec2 vUv; void main() { vec2 p = mix(box.xy, box.zw, position.xy * .5 + .5); vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
/* height and there or not, softened. One picture sideways, then one up and down */
const blurMat = new THREE.ShaderMaterial({ name: 'Smog: blur', uniforms: U, ...plain, vertexShader: FLAT,
  fragmentShader: `uniform sampler2D src; uniform vec2 way; varying vec2 vUv;
void main() { vec2 s = vec2(0.); float w = 0.; for (int i = -8; i <= 8; i++) { float t = float(i) / 8., k = exp(-t * t * 2.6); vec4 c = texture2D(src, vUv + way * t); s += vec2(c.g * (way.x > 0. ? c.a : 1.), way.x > 0. ? c.a : c.r) * k; w += k; } s /= w; gl_FragColor = vec4(s.y, s.x, 0., 1.); }` });
/* r: 1 in the light, g: height, b: how open, a: there or not */
const toneMat = new THREE.ShaderMaterial({ name: 'Smog: light and shade', uniforms: U, ...plain, vertexShader: FLAT,
  fragmentShader: `uniform sampler2D balls, blur; uniform vec2 texel; uniform float px, lit, gap; varying vec2 vUv;
void main() { vec4 c = texture2D(balls, vUv); if (c.a < .5) { gl_FragColor = vec4(0.); return; } c /= c.a;
  vec2 far = texture2D(blur, vUv).rg, near = vec2(0.);
  for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .39; vec4 q = texture2D(balls, vUv + vec2(cos(a), sin(a)) * texel * max(1., px * 3.2)); near += vec2(q.a, q.g * q.a); } near /= 8.;
  float pocket = (far.g / max(.02, far.r) - c.g) * smoothstep(.5, .85, far.r) * 1.27, crease = (near.y / max(.02, near.x) - c.g) * smoothstep(.55, .9, near.x) * 1.27;
  float v = c.r + (lit - .5) - gap * (.034 * clamp(pocket, -8., 40.) + .1 * clamp(crease - 1., 0., 8.));
  gl_FragColor = vec4(smoothstep(.1, .14, v), c.g, c.b, 1.); }` });
const lookMat = new THREE.ShaderMaterial({ name: 'Smog', uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'uniform vec4 box; varying vec2 vUv, vN; void main() { vN = mix(box.xy, box.zw, position.xy * .5 + .5); vUv = vN * .5 + .5; gl_Position = vec4(vN, 0., 1.); }',
  fragmentShader: `uniform sampler2D tone; uniform vec2 texel, lens; uniform vec3 eye, rt, up, to, tint, light, low, dark, deep, thin; uniform float dens; uniform mat4 projectionMatrix; varying vec2 vUv, vN;
void main() { vec4 c = vec4(0.); /* four looks close by, for smooth edges */ for (int i = 0; i < 4; i++) { vec4 q = texture2D(tone, vUv + texel * (i == 0 ? vec2(.2, .6) : i == 1 ? vec2(-.6, .2) : i == 2 ? vec2(-.2, -.6) : vec2(.6, -.2))); c += vec4(q.rgb * q.a, q.a); }
  float there = c.a * .25; if (there < .004) discard; c.rgb /= c.a;
  /* where the smoke is in the world, so that whoever stands in front of it is. An open cloud goes behind everybody in it, so they stay clear */
  vec3 ray = rt * vN.x * lens.x + up * vN.y * lens.y - to, at = eye + ray * ((mix(c.g, min(c.g, 24.), c.b) - eye.z) / min(ray.z, -.001)); vec4 p = projectionMatrix * viewMatrix * vec4(at, 1.); gl_FragDepth = clamp(p.z / p.w * .5 + .5, 0., 1.);
  float h = clamp(c.g / 170., 0., 1.); vec3 k = mix(mix(deep, dark, h), mix(low, light, h), c.r); k = mix(k, light, c.b * thin.z);
  float a = there * mix(1., mix(thin.y, thin.x, c.r), c.b);
  gl_FragColor = vec4(k * tint * dens, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
const card = new THREE.PlaneGeometry(2, 2), model = R.single(card, lookMat, 5.3); // over the marks on the street, under anybody half invisible (5.4)
const one = (g, m) => { const s = new THREE.Scene(), q = new THREE.Mesh(g, m); s.matrixWorldAutoUpdate = false; q.frustumCulled = false; s.add(q); return s; };
const lumps = one(balls.g, ballMat), floors = one(floor.g, floorMat), holes = one(bites.g, biteMat), blurs = one(card, blurMat), tones = one(card, toneMat);
const smogJobs = () => [['lumps', ballMat, balls.g], ['floor', floorMat, floor.g], ['bites', biteMat, bites.g], ['blur', blurMat, card], ['light and shade', toneMat, card]].map(([n, m, geo]) => R.prep('Smog: ' + n, m, { layer: true, geo }));

/* the pictures of its own, made right before the smoke is drawn into the game */
const half = { type: THREE.HalfFloatType, generateMipmaps: false }, no = { ...half, depthBuffer: false }, size = new THREE.Vector2(), V = new THREE.Vector3(), clear = new THREE.Color();
let P = null;
lookMat.onBeforeRender = (r, scene, camera) => {
  r.getDrawingBufferSize(size);
  const less = Math.min(1, Math.sqrt(2.6e6 / (size.x * size.y))), w = Math.max(4, Math.round(size.x * less)), h = Math.max(4, Math.round(size.y * less));
  if (!P) P = { balls: new THREE.WebGLRenderTarget(w, h, half), a: new THREE.WebGLRenderTarget(4, 4, no), b: new THREE.WebGLRenderTarget(4, 4, no), tone: new THREE.WebGLRenderTarget(4, 4, no) };
  P.balls.setSize(w, h); P.tone.setSize(w, h); P.a.setSize(w >> 2, h >> 2); P.b.setSize(w >> 2, h >> 2);
  const E = camera.matrixWorld.elements, f = 1 / camera.projectionMatrix.elements[5];
  U.rt.value.set(E[0], E[1], E[2]); U.up.value.set(E[4], E[5], E[6]); U.to.value.set(E[8], E[9], E[10]); U.eye.value.set(E[12], E[13], E[14]); U.lens.value.set(1 / camera.projectionMatrix.elements[0], f);
  /* the part of the screen with smoke in it */
  const B = U.box.value.set(1, 1, -1, -1);
  let far = 0, n = 0;
  for (const [x, y, z, rr] of rims) { V.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const d = Math.max(camera.near, -V.z), q = (rr + 20) / d; far += d; n++; B.x = Math.min(B.x, (V.x / d - q) / U.lens.value.x); B.y = Math.min(B.y, (V.y / d - q) / f); B.z = Math.max(B.z, (V.x / d + q) / U.lens.value.x); B.w = Math.max(B.w, (V.y / d + q) / f); }
  B.set(Math.max(-1, B.x), Math.max(-1, B.y), Math.min(1, B.z), Math.min(1, B.w));
  if (B.z <= B.x || B.w <= B.y) return;
  U.px.value = h / (2 * f * (far / n)); U.texel.value.set(1 / w, 1 / h); U.balls.value = P.balls.texture; U.blur.value = P.a.texture; U.tone.value = P.tone.texture;
  const was = r.getRenderTarget(), auto = r.autoClear, a0 = r.getClearAlpha(), frame = r.info.render.frame, wide = 44 * U.px.value;
  r.getClearColor(clear); r.setClearColor(0, 0); r.autoClear = false;
  const draw = (t, s, wipe) => { const x = Math.max(0, Math.floor((B.x + 1) / 2 * t.width) - 2), y = Math.max(0, Math.floor((B.y + 1) / 2 * t.height) - 2); t.scissorTest = true; t.scissor.set(x, y, Math.min(t.width - x, Math.ceil((B.z - B.x) / 2 * t.width) + 5), Math.min(t.height - y, Math.ceil((B.w - B.y) / 2 * t.height) + 5)); r.setRenderTarget(t); if (wipe) r.clear(); r.render(s, camera); };
  draw(P.balls, lumps, true);
  if (floor.n) draw(P.balls, floors);
  if (bites.g.instanceCount) draw(P.balls, holes);
  U.src.value = P.balls.texture; U.way.value.set(wide / w, 0); draw(P.b, blurs, true);
  U.src.value = P.b.texture; U.way.value.set(0, wide / h); draw(P.a, blurs, true);
  U.src.value = null; draw(P.tone, tones, true);
  r.setRenderTarget(was); r.setClearColor(clear, a0); r.autoClear = auto; r.info.render.frame = frame;
};

/* ---------- where the clouds stand ---------- */
const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
/* how far inside an outline a spot is, below 0 outside */
function depth(p, x, y) {
  let d = 1e9, c = false;
  for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
    const a = p[i], b = p[k], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c ? d : -d;
}
/* one mass: a dome. wide: how far it reaches on the street, top: how high it stands. The ball behind it sinks into the street, so a low one is as wide as a high one and nothing opens up between them.
   room: how far it is to the edge of the area, in 16 directions. Its lumps stay within that */
function mass(x, y, wide, top, seed, n, room) {
  const g = dice(seed), off = g(0, TAU);
  return { x, y, wide, top, ph: g(), late: g(0, .25), room, lumps: Array.from({ length: n }, (_, k) => { const s = k < n * .25 ? g(.85, 1.05) : k < n * .6 ? g(.58, .78) : g(.34, .5); return { az: off + k * 2.39996 + g(-.3, .3), ph: (k * .6180339 + g(0, .06)) % 1, s, each: s < .55 && g() < .5 ? 2 : 1, k: Array.from({ length: 4 }, () => g(.88, 1.12)) }; }) };
}
/* how far it is from a spot inside an outline to its edge, that way */
function until(q, x, y, a) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let d = 1e9;
  for (let i = 0, k = q.length - 1; i < q.length; k = i++) {
    const ex = q[i].x - q[k].x, ey = q[i].y - q[k].y, c = dx * ey - dy * ex;
    if (Math.abs(c) < 1e-6) continue;
    const px = q[k].x - x, py = q[k].y - y, t = (px * ey - py * ex) / c, u = (px * dy - py * dx) / c;
    if (t > 0 && u >= 0 && u <= 1) d = Math.min(d, t);
  }
  return d;
}
/* an area of smoke: its outline q is exactly where the hiding starts and ends, in the rules too */
function area(id, q) {
  const xs = q.map(v => v.x), ys = q.map(v => v.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { id, q, x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0, x1, y0, y1, r: Math.hypot(x1 - x0, y1 - y0) / 2, M: [], tris: [], made: '', open: 0 };
}
/* what stands in it. Puffs all along the edge, each one touching it from the inside: they draw the line you can read. Big masses fill the middle, higher the further in */
function fill(p) {
  const key = S.blob + ' ' + S.edge, { q } = p;
  if (p.made === key) return;
  p.made = key;
  p.M = [];
  const deep = (x, y) => depth(q, x, y), turn = Math.sign(q.reduce((s, v, i) => { const b = q[(i + 1) % q.length]; return s + v.x * b.y - b.x * v.y; }, 0)) || 1;
  /* a wide area gets bigger ones: a few giants look like smoke, many small ones like scales */
  let core = 0, left = 0;
  for (let y = p.y0 + 20; y < p.y1; y += 30) for (let x = p.x0 + 20; x < p.x1; x += 30) core = Math.max(core, deep(x, y));
  const big = clamp(core / 120, .8, 1.5);
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L * turn, ny = (b.x - a.x) / L * turn;
    for (; left < L; ) {
      const ex = a.x + (b.x - a.x) * left / L, ey = a.y + (b.y - a.y) * left / L, k = rnd(ex, ey);
      let w = mix(34, 64, k) * big * S.edge, x = ex + nx * w, y = ey + ny * w;
      const d = deep(x, y);
      if (d < w * .9) { w = Math.max(14, mix(d, w, .25)); x = ex + nx * w; y = ey + ny * w; } // a corner or a narrow spot: a smaller one
      if (deep(x, y) > 6) p.M.push(mass(x, y, w, w * mix(.95, 1.2, rnd(ey, ex)), k * 900 + 2, 0));
      left += w * 1.2;
    }
    left -= L;
  });
  const step = 112 * big * S.blob;
  let row = 0;
  for (let y = p.y0 + step * .3; y < p.y1; y += step * .84, row++) for (let x = p.x0 + step * (row & 1 ? .8 : .3); x < p.x1; x += step) {
    const px = x + (rnd(x, y) - .5) * step * .5, py = y + (rnd(y, x) - .5) * step * .5, d = deep(px, py);
    if (d < 34) continue;
    const wide = Math.min(d, 104 * big * S.blob * (.78 + .4 * rnd(py, px)));
    p.M.push(mass(px, py, wide, mix(52, 100, ease(d / 130)) * (.75 + .5 * rnd(px + 1, py)), rnd(px, py + 3) * 500 + 1, LUMPS, Array.from({ length: 16 }, (_, i) => until(q, px, py, i / 16 * TAU))));
  }
  /* the floor ends a little before the puffs do, so its straight edges never show */
  const inner = q.map((v, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], la = Math.hypot(v.x - a.x, v.y - a.y) || 1, lb = Math.hypot(b.x - v.x, b.y - v.y) || 1;
    const x = v.x + (-(v.y - a.y) / la - (b.y - v.y) / lb) * turn * 7, y = v.y + ((v.x - a.x) / la + (b.x - v.x) / lb) * turn * 7;
    return deep(x, y) > 4 ? new THREE.Vector2(x, y) : new THREE.Vector2(v.x, v.y);
  });
  p.tris = THREE.ShapeUtils.triangulateShape(inner, []).flat().map(i => inner[i]);
}
let patches = [], vents = new Map(), nav = null, busy = new Set();
function smogMap(M) {
  nav = M.nav;
  vents = new Map();
  let id = 0;
  /* the same small ones are left out as in engine.js, so the numbers are the ones in nav.bush */
  patches = M.brush.filter(q => Math.abs(q.reduce((s, v, i) => { const b = q[(i + 1) % q.length]; return s + v.x * b.y - b.x * v.y; }, 0)) >= 20000).map(q => {
    return area(++id, q);
  });
}
const ventOf = v => {
  let p = vents.get(v);
  if (!p) {
    vents.set(v, (p = area(v.id, Array.from({ length: 36 }, (_, i) => ({ x: v.x + Math.cos(i / 36 * TAU) * v.r, y: v.y + Math.sin(i / 36 * TAU) * v.r })))));
    p.vent = v;
    p.k = v.on ? 1 : 0;
  }
  return p;
};

/* ---------- every picture ---------- */
const dims = new WeakMap(), toward = (a, b, dt) => a + clamp(b - a, -dt / S.fast, dt / S.fast);
function within(u, x, y, dt) {
  const i = nav ? Math.floor((y - nav.oy) / nav.D) * nav.W + Math.floor((x - nav.ox) / nav.D) : -1, b = (nav && nav.bush[i]) || 0;
  if (b) busy.add(b);
  const k = toward(dims.get(u) || 0, b ? 1 : 0, dt);
  dims.set(u, k);
  return k;
}
/* only bodies and what they hold (they have an ink line): light and shadows would turn into solid shapes. Simple meshes share one material between all copies */
function shadow(items, from, k) {
  for (let i = from; i < items.length; i++) { const it = items[i]; if (!it.ink || !it.model || it.model.kind === 'mesh') continue; it.dim = k * S.dim; it.see = (it.see ?? 1) * (1 - k * S.clear); }
}
let rims = [];
/* a ball of the mass m, whose middle is at mx, my, mz */
function ball(x, y, z, r, mx, my, mz, open) {
  if (r < 2 || balls.n >= CAP) return;
  balls.all.array.set([x, y, z, r, mx, my, mz, open], balls.n++ * 8);
}
/* T: the clock, in steps. A vent throws its masses out of the grate, and lifts a little while it is eaten */
function draw(p, T) {
  fill(p);
  const v = p.vent, grow = v && v.on ? p.k : 1, gone = v && !v.on ? 1 - p.k : 0, open = ease(p.open), now = [];
  if (gone >= 1) return;
  for (const m of p.M) {
    const k = v ? out(grow * 1.35 - m.late) : 1;
    if (k < .03) continue;
    const x = v ? v.x + (m.x - v.x) * k : m.x, y = v ? v.y + (m.y - v.y) * k : m.y, big = mix(.35, 1, k), beat = Math.sin((T / S.flow + m.ph) * TAU);
    const wide = m.wide * big * (m.room ? 1 + .03 * beat : 1), top = m.top * big * S.tall * (1 + .07 * beat), r = top < wide ? (wide * wide + top * top) / (2 * top) : wide, z = top - r + gone * 40 * (1 - m.late);
    now.push([x, y, z, r]);
    rims.push([x, y, z, r + wide * .6]);
    ball(x, y, z, r, x, y, z, open);
    const low = Math.acos(clamp(-z / r, -.17, 1)); // where the dome meets the street
    for (const l of m.lumps) {
      const at = T / S.flow + l.ph + m.ph, turn = Math.floor(at / l.each), t = at / l.each - turn, kk = l.k[turn % 4], az = l.az + (kk - 1) * 4 + (turn >> 2) * 1.3, th = mix(.1, 1, t) * low, end = 1 - ease((t - .72) / .28);
      const dir = -Math.sin(az) * Math.sin(th) * CS + Math.cos(th) * SN, small = 1 - .85 * ramp(.62, .92, dir) * (1 - ramp(.5, .85, l.s)); // a small one that looks straight at you would be a ring, like a button
      const full = l.s * kk * S.bump * wide, c = r - full * .35, room = m.room[Math.round(az / TAU * 16) & 15] * big - Math.sin(th) * c;
      const s = Math.min(full * Math.min(out(t / .3), mix(.35, 1, end)) * small, room), d = r - s * .35;
      if (s > 5) ball(x + Math.cos(az) * Math.sin(th) * d, y + Math.sin(az) * Math.sin(th) * d, z + Math.cos(th) * d, s, x, y, z, open);
    }
  }
  const wide = v ? out(grow * 1.35 - .25) * (1 - ramp(0, .5, gone)) : 1;
  if (wide > .05 && floor.n + p.tris.length <= FLOOR) for (const c of p.tris) floor.at.array.set([v ? v.x + (c.x - v.x) * wide : c.x, v ? v.y + (c.y - v.y) * wide : c.y, open], floor.n++ * 3);
  /* the first push is pointed: a spire out of the grate */
  if (v && v.on && grow < 1) for (const [a, q] of [[0, 1], [-.5, .6], [.55, .7]]) { const H = 210 * q * out(grow * 2.6) * (1 - ramp(.45, .95, grow)); if (H > 14) for (let i = 0; i < 22; i++) { const t = i / 21; ball(v.x + Math.sin(a) * H * t * .8, v.y + 30, 10 + H * t, (44 * q + 6) * (1 - t) ** .75 + 3, v.x, v.y, H * .4, open); } rims.push([v.x, v.y, H * .6, H * .7]); }
  if (gone > 0) eat(p, now, gone);
}
/* a vent that stops: round bites come from below and work their way up. A bite only counts once it reaches the open air, or it is a hole in a cheese */
function eat(p, now, gone) {
  const g = dice(p.x + p.y * 3 + 9), L = now.map(m => { const u = m[1] * SN + m[2] * CS; return [m, u, u + g(-85, 85), -m[1] * CS + m[2] * SN]; }).sort((a, b) => a[2] - b[2]), done = [];
  const air = (x, y, r) => { if (done.some(b => Math.hypot(b[0] - x, b[1] - y) < b[2] + r * .7)) return true; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (L.every(([m, u]) => Math.hypot(m[0] - X, u - Y) > m[3] * 1.12)) return true; } return false; };
  L.forEach(([m, u, , d], i) => {
    const from = i / L.length * .5, r = m[3], a = g(-.5, .5), side = g() < .5 ? -1 : 1;
    for (const [late, an, w] of [[0, a, 1.12], [.1, side * g(.9, 1.5), .72], [.17, -side * g(.7, 1.3), .5]]) {
      const q = out(ramp(from + late, from + late + .42, gone));
      if (q <= 0 || bites.n >= BITES) continue;
      const x = m[0] + Math.sin(an) * r * mix(.45, 1.35, 1 - q), y = u - Math.cos(an) * r * mix(.25, 1.35, 1 - q), R0 = r * w * (.25 + .75 * q) + 50 * ramp(.7, 1, gone);
      if (!air(x, y, R0)) continue;
      done.push([x, y, R0]);
      bites.all.array.set([x, y * SN - d * CS, y * CS + d * SN, R0], bites.n++ * 4);
    }
  });
}
/* a vent about to blow: a few small lumps out of the grate */
function wisps(v, much) {
  for (let i = 0; i < 4; i++) { const t = (env.NOW * 1.3 + i / 4) % 1, x = v.x + Math.sin(i * 2.6) * 26, y = v.y + Math.cos(i * 2.6) * 20; ball(x, y, 6 + 90 * t, (10 + 12 * much) * Math.sin(Math.min(1, t * 1.05) * Math.PI) ** .6, x, y, 6 + 90 * t, 0); }
  rims.push([v.x, v.y, 50, 90]);
}
const C = new THREE.Color();
function smogging(o, dt, items) {
  balls.n = bites.n = floor.n = 0;
  rims = [];
  const near = [], T = Math.floor(env.NOW * S.draws) / S.draws;
  for (const v of o.vents || []) {
    const p = ventOf(v);
    p.k = clamp(p.k + (v.on ? dt * 2.6 : -dt * 1.1), 0, 1);
    if (!v.on && p.k <= 0) { const left = o.ventEvery - ((o.clock + v.at * o.ventEvery) % o.ventEvery); if (left < 1.2 && Math.hypot(p.x - o.cam.x, p.y - o.cam.y) < o.dist * 1.15 + p.r) wisps(v, 1 - left / 1.2); }
    else near.push(p);
  }
  near.push(...patches);
  for (const p of near) { p.open = toward(p.open, busy.has(p.id) ? 1 : 0, dt); if (Math.hypot(p.x - o.cam.x, p.y - o.cam.y) < o.dist * 1.15 + p.r) draw(p, T); }
  busy.clear();
  if (!balls.n) return;
  for (const [k, u] of [['col', 'light'], ['low', 'low'], ['dark', 'dark'], ['deep', 'deep']]) { C.set(S[k]); U[u].value.set(C.r, C.g, C.b); }
  U.clock.value = T * 20 / S.flow % 1000; // the outlines change as slowly as the smoke flows
  U.bend.value = S.bend; U.lit.value = S.lit; U.gap.value = S.gap; U.thin.value.set(S.open, S.lines, S.light);
  for (const [q, per] of [[balls, 8], [bites, 4]]) { q.g.instanceCount = q.n; if (!q.n) continue; q.all.clearUpdateRanges(); q.all.addUpdateRange(0, q.n * per); q.all.needsUpdate = true; }
  floor.g.setDrawRange(0, floor.n); floor.at.clearUpdateRanges(); floor.at.addUpdateRange(0, floor.n * 3); floor.at.needsUpdate = true;
  items.push({ model });
}
return { smogMap, within, shadow, smogging, smogJobs };
};
