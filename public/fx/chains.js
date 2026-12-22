'use strict';
/* Chains that hold somebody in place, for any champion: they shoot out of violet spots on the street and in the air (and one out of the caster's hand), meet on the target, wrap round the body, snap tight, hold, and burst.
     chainsOn({ id, u, target, x, y, z, from: [x, y, z], time, look })   once, when it starts
     chainsHold({ id, x, y, z, left, of, look })                         or this every picture, when only the state is known (online play). Stop asking and the chains burst. Works after chainsOn too, then it only corrects the place and the time
     chainsOff({ id, look })                                             once, if the target gets free or dies early. At the end of time it happens by itself
     chainsStep(dt, items), chainsClear()                                world.js
   id: who is held, any key. target: the unit, then the chains follow it, and let go when it is dead or gone. x, y, z: the feet (z: how high over the street, usually 0). u and from: who did it and where the hand is, both can be left out: then no chain comes from a caster.
   time: seconds from the call to the burst, the .18 s they need to get there included. Near the end the chains snap one after the other, so the last ones show how little time is left.
   look: whatever should differ from the sliders under Chains in Effects, by the same names: { count: 7, body: '#3ddc6a' }, and tall (190) for a bigger or smaller body. With only body given, the other colors are made from it. Keep one look and hand over the same one every time.
   Every link is a real ring of metal, so loops go behind the body and in front of it. All of it is drawn into a picture of its own with smooth edges, and that lies on the glow layer (VX.layer in vfx.js), over the ink lines. What the ink pass left behind, the depth of everybody with an ink line, says what is hidden.
   Drawing only, on the game's clock */
(window.Effects ||= {}).chains = env => {
const { R, PITCH, clamp, fly, fx, mixc, toHex, hex } = env, THREE = R.three, TAU = Math.PI * 2, F = window.FX.get;
fx('Chains', [['chains.count', 'How many chains', 7, 2, 10, 1, ''], ['chains.link', 'Length of one link', 54, 16, 90, 1, ' units'], ['chains.reach', 'How far away they start', 250, 80, 500, 5, ' units'], ['chains.shoot', 'Time to get there', .18, .05, .6, .01, ' s'],
  ['chains.r', 'Loops: how far from the middle', 40, 15, 120, 1, ' units'], ['chains.loops', 'Loops round the body', 2, 0, 4, 1, ''], ['chains.loopLink', 'Loops: size of a link', .46, .3, 1.2, .02, ' x'], ['chains.shake', 'Shake and tugs', 1, 0, 3, .05, ' x'], ['chains.warn', 'Snap one by one from', .45, 0, 1, .05, ' of the time left'],
  ['chains.spot', 'Spots they come from', 30, 0, 90, 1, ' units'], ['chains.flash', 'Flash when they snap tight', 92, 0, 250, 1, ' units'], ['chains.bits', 'Pieces at the end', 1, 0, 3, .1, ' x'],
  ['chains.rim', 'Dark line round it', 1.9, 0, 6, .1, ' units'], ['chains.halo', 'Glow: how far', 30, 0, 90, 1, ' units'], ['chains.shine', 'Glow: how strong', .6, 0, 1.5, .05, ' x'], ['chains.light', 'Light on the street', .8, 0, 3, .05, ' x'],
  ['chains.body', 'Color', '#c25cff', 0, 0, 0, 'color'], ['chains.dark', 'Dark line color', '#2c0a5c', 0, 0, 0, 'color'], ['chains.bright', 'Shine color', '#e9a4ff', 0, 0, 0, 'color'], ['chains.glow', 'Glow color', '#2f0e96', 0, 0, 0, 'color']]);
const S = (look, k) => look && look[k] != null ? look[k] : F('chains.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rand = (a, b) => a + Math.random() * (b - a), rnd = (i, s) => { const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5; return h - Math.floor(h); };
const EYE = [0, -Math.cos(PITCH), Math.sin(PITCH)]; // where the camera is, seen from the street
const X = [1, 0, 0], Y = [0, Math.sin(PITCH), Math.cos(PITCH)]; // right and up on a card that faces it
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* the four colors of a look, worked out once, the same way as in hex.js */
const pals = new Map(); let palV = -1;
function pal(look) { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (p) return p; const own = look && look.body, b = own && hex(own), c = (k, to, much) => look && look[k] || (own ? toHex(mixc(b, to, much)) : F('chains.' + k)); p = [S(look, 'body'), c('dark', [.02, 0, .08], .82), c('bright', [1, 1, 1], .6), c('glow', [.05, 0, .35], .5)].map(h => parseInt(h.slice(1), 16)); if (pals.size > 40) pals.clear(); pals.set(look, p); return p; }

/* ---------- the shaders ---------- */
const SEE = { uIds: { value: null }, uDeep: { value: null }, uSee: { value: new THREE.Vector4(1, 2, 1, 1) }, uBox: { value: new THREE.Vector4() }, uRim: { value: 1.9 } };
const OPEN = 'vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }\n';
/* is somebody with an ink line in front of this spot? Their ink line, just outside of them, counts as part of them. uSee: near, far, how many of its pixels are one of ours, how wide the ink is */
const HIDE = `precision highp float; precision highp int; uniform sampler2D uIds; uniform highp sampler2D uDeep; uniform highp vec4 uSee, uBox;
float nearer(highp vec2 p, highp float z, out bool who) { ivec2 q = ivec2(floor(p)); vec4 id = texelFetch(uIds, q, 0); who = id.r + id.b > 0.002; if (!who) return 0.0; highp float m = uSee.x * uSee.y / (uSee.y - texelFetch(uDeep, q, 0).r * (uSee.y - uSee.x)); return step(m + 1.0, z); }
float hidden() { highp vec2 p = gl_FragCoord.xy * uSee.z; if (p.x < uBox.x + 1.0 || p.y < uBox.y + 1.0 || p.x >= uBox.z - 1.0 || p.y >= uBox.w - 1.0) return 0.0; highp float z = 1.0 / gl_FragCoord.w; bool who; float h = nearer(p, z, who); if (who) return h;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; h = max(h, nearer(p + vec2(cos(a), sin(a)) * uSee.w, z, who)); } return h; }
`;
const LINK_VS = OPEN + `attribute vec4 iAt, iT, iN, iC; attribute float aRing; uniform float uRim; varying vec3 vN; varying float vRing, vHot; flat varying vec3 vBody, vDark, vBright;
void main() { vec3 t = iT.xyz, n = iN.xyz, b = cross(t, n); vec3 nn = t * normal.x + n * normal.y + b * normal.z; vN = nn; vRing = aRing; vHot = iT.w; vBody = open(iC.x); vDark = open(iC.y); vBright = open(iC.z);
  vec3 p = iAt.xyz + (t * position.x + n * position.y + b * position.z) * iAt.w;
#ifdef HULL
  p += nn * uRim * min(1.0, iAt.w / 20.0);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const LINK_FS = HIDE + `varying vec3 vN; varying float vRing, vHot; flat varying vec3 vBody, vDark, vBright;
void main() { if (hidden() > 0.5) discard; vec3 c = vDark;
#ifndef HULL
  /* flat tones: a pale face, a bright edge on the outside and toward the light, a dark line along the inside of the ring */
  float w = fwidth(vRing) + 1e-3, lit = dot(normalize(vN), normalize(vec3(-0.45, -0.35, 0.85))), lw = fwidth(lit) + 1e-3; vec3 face = mix(vBody, vBright, 0.42), edge = mix(vBright, vec3(1.0), 0.45);
  c = mix(mix(vBody, vDark, 0.35), face, smoothstep(-0.35 - lw, -0.35 + lw, lit)); c = mix(c, edge, max(smoothstep(0.52 - w, 0.52 + w, vRing) * smoothstep(-0.3 - lw, -0.3 + lw, lit), smoothstep(0.86 - lw, 0.86 + lw, lit))); c = mix(c, vDark, 1.0 - smoothstep(-0.52 - w, -0.52 + w, vRing));
  c = vHot > 0.0 ? mix(c, vec3(1.08, 0.96, 1.18) * (1.0 + 0.25 * vHot), min(0.78, vHot)) : mix(c, vDark, -vHot);
#endif
  gl_FragColor = vec4(c, 1.0); }`;
const CARD_VS = OPEN + `attribute vec4 iAt, iT, iN, iC; varying vec2 vP; flat varying vec2 vSize; flat varying vec3 vI; flat varying vec3 vBody, vDark, vBright, vGlow;
void main() { vP = position.xy * 2.0; vSize = vec2(length(iT.xyz), length(iN.xyz)); vI = vec3(iAt.w, iT.w, iN.w); vBody = open(iC.x); vDark = open(iC.y); vBright = open(iC.z); vGlow = open(iC.w); gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + iT.xyz * vP.x + iN.xyz * vP.y, 1.0); }`;
const CARD_FS = HIDE + `varying vec2 vP; flat varying vec2 vSize; flat varying vec3 vI; flat varying vec3 vBody, vDark, vBright, vGlow;
float star(vec2 p, float thin) { vec2 q = abs(p); return pow(pow(q.x + 1e-4, thin) + pow(q.y + 1e-4, thin), 1.0 / thin) - 1.0; }
void main() { float kind = vI.x, k = vI.y; vec2 p = vP * vSize; vec3 c = vec3(0.0); float a = 0.0, soft = 0.0;
  if (kind < 0.5) { /* the glow along a chain */ float d = length(vec2(max(0.0, abs(p.x) - (vSize.x - vSize.y)), p.y)) / vSize.y; soft = pow(clamp(1.0 - d, 0.0, 1.0), 2.2) * k; }
  else if (kind < 1.5) { /* a spot a chain comes out of: a dark hole with a thick bright rim, a little uneven */
    float g = atan(vP.y, vP.x), r = length(vP) / (0.66 + 0.035 * sin(g * 3.0 + vI.z * 7.0) + 0.03 * sin(g * 5.0 - vI.z * 3.0)), w = fwidth(r) + 1e-3; a = 1.0 - smoothstep(1.0 - w, 1.0 + w, r);
    c = mix(vDark, vBody, (1.0 - smoothstep(0.9 - w, 0.9 + w, r)) * smoothstep(0.58 - w, 0.58 + w, r)); c = mix(c, mix(vBright, vec3(1.0), 0.3), (1.0 - smoothstep(0.8 - w, 0.8 + w, r)) * smoothstep(0.7 - w, 0.7 + w, r)); c = mix(c, vDark * 0.35, 1.0 - smoothstep(0.58 - w, 0.58 + w, r)); soft = pow(clamp(1.0 - (length(vP) - 0.6) / 0.4, 0.0, 1.0), 2.0) * k; }
  else if (kind < 2.5) { /* the flash: four long points and four short ones, white in the middle */
    float s = 0.7071, d = min(star(vP * 1.06, 0.5), star(vec2(vP.x + vP.y, vP.y - vP.x) * s * 1.75, 0.55) * 0.7), w = fwidth(d) + 1e-3; a = 1.0 - smoothstep(0.0 - w, 0.0 + w, d); c = mix(vBody, vBright, 1.0 - smoothstep(-0.12 - w, -0.12 + w, d)); c = mix(c, vec3(1.5), 1.0 - smoothstep(-0.28 - w, -0.28 + w, d)); soft = pow(max(0.0, 1.0 - length(vP)), 2.0) * k; }
  else { /* a hot spot: a white dot in a bright ring */ float r = length(vP), w = fwidth(r) + 1e-3; a = 1.0 - smoothstep(0.42 - w, 0.42 + w, r); c = mix(vBright, vec3(1.5), 1.0 - smoothstep(0.3 - w, 0.3 + w, r)); soft = pow(max(0.0, 1.0 - r), 1.6) * k; }
  float h = kind > 1.5 && kind < 2.5 ? 0.0 : hidden(); if (h > 0.5 || a + soft < 0.004) discard; vec3 g = kind < 1.5 ? vGlow : vBody; gl_FragColor = vec4(c * a + g * soft * (1.0 - a), a + soft * 0.75 * (1.0 - a)); }`;

/* ---------- the shapes ----------
   a link: 1 long and .6 wide, lying along x, made of a round bar. half: one end of it, for the pieces. aRing: 1 on the outside of the ring, -1 on the inside */
const BAR = .115, WIDE = .6, PITCHED = 1 - BAR * 4; // PITCHED: from one link to the next when the chain is tight
function linkGeo(half) { const P = [], N = [], K = [], I = [], M = 8, line = [], q = WIDE / 2 - BAR, end = .5 - WIDE / 2, n = 6; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; line.push([end + Math.cos(a) * q, Math.sin(a) * q, Math.cos(a), Math.sin(a)]); } if (half) { line.unshift([-.06, -q, 0, -1]); line.push([.04, q, 0, 1]); } else for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI; line.push([-end + Math.cos(a) * q, Math.sin(a) * q, Math.cos(a), Math.sin(a)]); }
  for (const [x, y, nx, ny] of line) for (let j = 0; j < M; j++) { const a = j / M * TAU, c = Math.cos(a), s = Math.sin(a), flat = 1 / Math.max(Math.abs(c), Math.abs(s)) ** .45; P.push(x + nx * c * BAR * flat * .92, y + ny * c * BAR * flat * .92, s * BAR * flat * .92); N.push(nx * c, ny * c, s); K.push(c); }
  const L = line.length, ring = (a, b) => { for (let j = 0; j < M; j++) { const k = (j + 1) % M; I.push(a * M + j, b * M + j, b * M + k, a * M + j, b * M + k, a * M + k); } }; for (let i = 0; i + 1 < L; i++) ring(i, i + 1); if (!half) ring(L - 1, 0); else for (const [e, w] of [[0, 1], [L - 1, -1]]) for (let j = 1; j + 1 < M; j++) I.push(e * M, e * M + (w > 0 ? j : j + 1), e * M + (w > 0 ? j + 1 : j));
  const g = new THREE.InstancedBufferGeometry(), f = (k, a, w) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)); f('position', P, 3); f('normal', N, 3); f('aRing', K, 1); g.setIndex(I); return g; }
/* one draw call for everything of a kind: 16 numbers each */
function heap(geo, room) { const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(room * 16), 16).setUsage(THREE.DynamicDrawUsage), A = buf.array; let n = 0; ['iAt', 'iT', 'iN', 'iC'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); geo.instanceCount = 0;
  return { geo, put(p, s, t, a, m, b, c) { if (n >= room) return; const i = n++ * 16; A[i] = p[0]; A[i + 1] = p[1]; A[i + 2] = p[2]; A[i + 3] = s; A[i + 4] = t[0]; A[i + 5] = t[1]; A[i + 6] = t[2]; A[i + 7] = a; A[i + 8] = m[0]; A[i + 9] = m[1]; A[i + 10] = m[2]; A[i + 11] = b; A[i + 12] = c[0]; A[i + 13] = c[1]; A[i + 14] = c[2]; A[i + 15] = c[3]; },
    done() { const was = geo.instanceCount = n; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * 16); buf.needsUpdate = true; } n = 0; return was; } }; }
const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); return g; };
const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const inner = new THREE.Scene(), links = heap(linkGeo(false), 1400), bits = heap(linkGeo(true), 400), back = heap(card(), 300), front = heap(card(), 300), all = [links, bits, back, front];
{ const shade = (hull, o) => new THREE.ShaderMaterial({ name: 'chain' + (hull ? ' line' : ''), vertexShader: LINK_VS, fragmentShader: LINK_FS, uniforms: SEE, defines: hull ? { HULL: 1 } : {}, ...o }), line = shade(true, { side: THREE.BackSide }), metal = shade(false, {}), cards = new THREE.ShaderMaterial({ name: 'chain cards', vertexShader: CARD_VS, fragmentShader: CARD_FS, uniforms: SEE, ...over }), hot = cards.clone(); hot.uniforms = SEE; hot.depthTest = false;
  for (const [h, m, o] of [[links, metal, 1], [bits, metal, 1], [links, line, 2], [bits, line, 2], [back, cards, 0], [front, hot, 3]]) { const q = new THREE.Mesh(h.geo, m); q.frustumCulled = false; q.renderOrder = o; if (m === cards) q.material.transparent = true; inner.add(q); } }
/* the picture of its own, as big as the glow layer. It shrinks to nothing when no chain was seen for a while */
let pic = null, idle = 0; const laid = new THREE.Scene(), glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'chain picture', uniforms: { pic: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D pic; varying vec2 vUv; void main() { gl_FragColor = texture2D(pic, vUv); }', ...over, depthTest: false })), layer = { scene: laid, on: false, glow: .09, from: 1 };
glass.frustumCulled = false; laid.add(glass);
glass.onBeforeRender = (r, scene, camera) => { const out = r.getRenderTarget(), w = out ? out.width : 4, h = out ? out.height : 4, q = camera.userData.solid; if (!pic) { pic = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: r.getPixelRatio() < 1.5 ? 4 : 2 }); glass.material.uniforms.pic.value = pic.texture; } if (pic.width !== w || pic.height !== h) pic.setSize(w, h);
  if (q && q.on) { SEE.uIds.value = q.ids; SEE.uDeep.value = q.depth; SEE.uSee.value.set(camera.near, camera.far, q.w / w, 2 * q.pr); SEE.uBox.value.set(...q.box); } else SEE.uBox.value.set(0, 0, 0, 0);
  const auto = r.autoClear; r.setRenderTarget(pic); r.autoClear = false; r.clear(); r.render(inner, camera); r.setRenderTarget(out); r.autoClear = auto; };
let laidOn = false, cold = 4; // the first pictures draw one of each that nobody sees, or the first chain of a fight would stop the game for a moment

/* ---------- one hold ---------- */
let holds = new Map(), pieces = [], flashes = [], seeds = 0;
const LOOPS = [[.36, .42, .4], [.58, .42, 3.3], [.66, .28, 4.1], [.21, -.2, 5.2]]; // for each loop: how high on the body, how far it leans, and which way
const place = t => env.POS ? env.POS(t) : [t.x, t.y];
function begin(o, mid) { const look = o.look, n = Math.round(S(look, 'count')), seed = ++seeds % 90, q = { id: o.id, t: 0, look, seed, u: o.u || null, target: o.target || null, x: o.x, y: o.y, z: o.z || 0, time: Math.max(.05, o.time ?? 1.5), shoot: S(look, 'shoot'), chains: [], asked: false, seen: true, snapped: false }, reach = S(look, 'reach'), loops = Math.max(1, Math.round(S(look, 'loops'))), tall = (look && look.tall) || 190;
  const hand = !mid && (o.from || o.u); let a0 = seed * 1.7; if (hand) { const [ux, uy] = o.u ? place(o.u) : o.from, f = o.from || [ux, uy, 85]; q.hand = o.u ? [f[0] - ux, f[1] - uy, f[2]] : f; a0 = Math.atan2((f[1] - q.y) * Y[1] + (f[2] - q.z - tall * .47) * Y[2], f[0] - q.x); q.chains.push({ mine: true, loop: Math.min(1, loops - 1), turn: a0, wait: 0, a: f.slice(), s: seed }); }
  const m = n - q.chains.length; for (let i = 0; i < m; i++) { const s = seed + i * 3.1, a = a0 + (i + (hand ? 1 : .5)) / (m + (hand ? 1 : 0)) * TAU + (rnd(i, seed) - .5) * .3, up = Math.sin(a), air = up > .25 || up > -.2 && i % 2 === 1, z = air ? tall * (.8 + .4 * rnd(i, seed + 2)) : 7, d = reach * (.86 + .28 * rnd(i, seed + 1)) * (1 - .16 * Math.abs(up)); /* spread evenly as the player sees it: a is an angle on the screen, and the spot on the street follows from it and the height */
    q.chains.push({ a: [q.x + Math.cos(a) * d, q.y + (up * d - (z - tall * .47) * Y[2]) / Y[1], q.z + z], air, loop: air ? loops - 1 : 0, turn: a + (rnd(i, seed + 3) - .5) * .4, wait: .22 * rnd(i, seed + 4), s }); }
  /* who snaps when: the caster's own chain and two more stay to the end */
  const early = q.chains.filter(c => !c.mine).sort((a, b) => rnd(a.s, 5) - rnd(b.s, 5)).slice(hand ? 2 : 3); early.forEach((c, i) => c.gone = (1 - i / early.length)); q.tall = tall; q.loops = Math.round(S(look, 'loops')); holds.set(o.id, q); return q; }
/* a spot on loop j, at angle a. k: how much wider than tight */
function onLoop(q, j, a, k = 1, r = S(q.look, 'r')) { const [h, lean, way] = LOOPS[j % LOOPS.length]; r *= k * (j === 2 ? .94 : 1); return [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, q.z + q.tall * h + r * lean * Math.cos(a - way)]; }
/* shake: how far off its line a chain is, at f of its way, this moment. Right after the snap a big wave that dies away, then a small tremble, and tugs that come and go */
function tug(q, c) { const p = q.t / .62 + c.s * .37, i = Math.floor(p), on = rnd(i, c.s + 9) < .5; return on ? Math.exp(-(p - i) * 5) * Math.min(1, (p - i) * 14) : 0; }
/* the other way across a spot in the air: half facing along the chain, half facing the player, so it is never seen from its edge */
const side = (D, N) => { const b = cross(D, N), u = cross(EYE, N), k = b[0] * u[0] + b[1] * u[1] + b[2] * u[2]; return unit(add(b, u, k < 0 ? -.9 : .9)); };
function chain(q, c) { const { look, t } = q, col = pal(look), size = S(look, 'link'), pitch = size * PITCHED, A = c.a, since = t - q.shoot, shake = S(look, 'shake'); if (c.mine && q.u && q.hand) { const [ux, uy] = place(q.u); A[0] = ux + q.hand[0]; A[1] = uy + q.hand[1]; }
  const face = c.mine ? Math.atan2(A[1] - q.y, A[0] - q.x) : c.turn, pull = tug(q, c) * shake, E = onLoop(q, c.loop, face, 1 + .04 * pull), full = sub(E, A), L = len(full) || 1, D = [full[0] / L, full[1] / L, full[2] / L], N = unit(cross(EYE, D)), B = cross(D, N);
  let reach = L, broke = 0; if (c.broke != null) { broke = clamp((t - c.broke) / .14, 0, 1); reach = L * .62 * (1 - broke * broke); } else if (since < 0) reach = L * clamp(((t / q.shoot) - c.wait * .5) / (1 - c.wait * .5), 0, 1) ** 1.25;
  const open = Math.min(1, t / .05) * (1 + .35 * Math.exp(-t * 16)) * (c.broke != null ? 1 - smooth(.3, 1, (t - c.broke) / .2) : 1), spot = S(look, 'spot') * (c.mine ? .5 : 1) * open;
  if (spot > 1) { const flat = !c.air && !c.mine, x = flat ? [spot * 1.5, 0, 0] : N.map(v => v * spot * 1.25), y = flat ? [0, spot * 1.5, 0] : side(D, N).map(v => v * spot * 1.25); back.put(A, 1, x, S(look, 'shine'), y, c.s, col); }
  if (reach < 2) return broke < 1 || spot > 1; const out = since < 0 ? 15 * (1 - reach / L) + 3 : 13 * Math.exp(-since * 9), small = since < 0 ? 0 : 1.1, wag = since * 62;
  const at = d => { const f = d / L, env1 = Math.sin(Math.PI * clamp(f, 0, 1)); let a = 0, b = 0; if (since < 0) { a = Math.sin(d * .045 - t * 40 + c.s) * out * env1; b = Math.cos(d * .045 - t * 40 + c.s) * out * env1; } else { a = (Math.sin(wag + c.s) * out + (Math.sin(t * 47 + c.s * 3) + Math.sin(t * 71 + c.s * 5)) * small * .7 + Math.sin(f * 9 - t * 45) * 8 * pull) * env1 * shake; b = Math.sin(f * TAU + wag * 1.3) * out * .5 * env1 * shake; } if (broke) { a += Math.sin(f * 7 + t * 30) * 26 * broke * f; b -= 18 * broke * f; } return [A[0] + D[0] * d + N[0] * a + B[0] * b, A[1] + D[1] * d + N[1] * a + B[1] * b, A[2] + D[2] * d + N[2] * a + B[2] * b]; };
  const slide = since < 0 ? 0 : pitch * .4 * pull, wave = since * 1500, warm = since < 0 ? .35 : Math.exp(-since * 7), dim = c.gone != null && c.broke == null ? .28 * smooth(.12, 0, q.left - c.gone * S(look, 'warn') * q.time) : 0;
  c.spots ||= []; c.spots.length = 0; for (let i = 0; i < 40; i++) { const d = reach - slide - (i + .15) * pitch, s = clamp(d / pitch + .6, 0, 1); if (s <= .02) break; const p = at(d), T = unit(sub(at(d + pitch * .5), at(d - pitch * .5))), n0 = unit(cross(EYE, T)), b0 = cross(T, n0), roll = .32 + (i % 2) * Math.PI / 2, n = add([n0[0] * Math.cos(roll), n0[1] * Math.cos(roll), n0[2] * Math.cos(roll)], b0, Math.sin(roll)), back1 = i * pitch;
    const hot = since < 0 ? clamp(1.1 - i * .4, 0, 1) : Math.max(warm * clamp(1.1 - back1 / 130, 0, 1), clamp(1 - Math.abs(back1 - wave) / 70, 0, 1) * .85, .5 * pull * clamp(1 - i * .5, 0, 1)); links.put(p, size * s, T, hot > .02 ? hot : -dim, n, 0, col); if (s > .9) c.spots.push([p, T, n]); }
  const halo = S(look, 'halo'), sh = S(look, 'shine') * (since < 0 ? 1.1 : .75 + .5 * warm) * (1 - broke), h2 = reach / 2 + halo * .6; if (halo > 2 && sh > .02) back.put(add(A, D, reach / 2), 0, D.map(v => v * h2), sh, N.map(v => v * halo), 0, col);
  if (c.broke == null) { const tip = since < 0 ? at(reach) : E, r = since < 0 ? size * .5 : size * (.13 + .4 * Math.exp(-since * 10) + .12 * pull) * (1 - dim); front2(tip, 3, r, .9, col, q); }
  return true; }
/* a hot spot that a body in front of it hides */
function front2(p, kind, r, shine, col) { front.put(add(p, EYE, 4), kind, X.map(v => v * r), shine, Y.map(v => v * r), 0, col); }
function loop(q, j) { const { look, t } = q, col = pal(look), since = t - q.shoot + .035; if (since < 0) return; const r = S(look, 'r'), size0 = S(look, 'link') * S(look, 'loopLink'), n = Math.max(6, 2 * Math.round(TAU * r / (size0 * PITCHED) / 2)), size = TAU * r / n / PITCHED, g = clamp(since / .1, 0, 1), after = Math.max(0, since - .1), shake = S(look, 'shake'); let pull = 0; for (const c of q.chains) if (c.loop === j && c.broke == null) pull = Math.max(pull, tug(q, c)); pull *= shake;
  const k = 1 + .75 * (1 - g) ** 2 - .1 * Math.sin(Math.min(1, after / .16) * Math.PI) - .04 * pull + .012 * Math.sin(t * 53 + j * 2), a0 = j * 2.1 + q.seed, way = j % 2 ? -1 : 1, spin = way * (1 - g) * 1.2 + way * .05 * pull, hot = Math.exp(-after * 8), end = .3 * smooth(.25, 0, q.left / q.time); q.loopSpots ||= []; 
  for (let i = 0; i < n; i++) { if (i / n > g) break; const a = a0 + way * i / n * TAU + spin, p = onLoop(q, j, a, k), T = unit(sub(onLoop(q, j, a + .1 * way, k), onLoop(q, j, a - .1 * way, k))), o = [Math.cos(a), Math.sin(a), 0], up = unit(cross(T, o)), roll = .3 + (i % 2) * Math.PI / 2, m = add(up.map(v => v * Math.cos(roll)), unit(cross(up, T)), Math.sin(roll)); links.put(p, size * k ** .5, T, hot > .03 ? hot * .9 : -end, m, 0, col); if (q.gather) q.loopSpots.push([p, T, m, size, o]); } }
/* a few pieces: halves of links that are thrown out, fall and are gone */
function throwBit(p, T, n, size, v, col, wait = 0) { if (pieces.length < 260) pieces.push({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], T, n, size, col, w: rand(7, 15) * (Math.random() < .5 ? -1 : 1), axis: unit([rand(-1, 1), rand(-1, 1), rand(-1, 1)]), t: -wait, life: rand(.4, .58) }); }
function snapChain(q, c) { if (c.broke != null) return; c.broke = q.t; const col = pal(q.look), size = S(q.look, 'link'), m = S(q.look, 'bits'), n = Math.round(4 * m); if (c.spots) for (let i = 0; i < Math.min(n, c.spots.length); i++) { const [p, T, k] = c.spots[i], v = rand(60, 200), a = rand(0, TAU); throwBit(p, i % 2 ? T : T.map(w => -w), k, size * 1.15, [Math.cos(a) * v - T[0] * 130, Math.sin(a) * v - T[1] * 130, rand(120, 300)], col); } if (c.spots && c.spots[2]) flashes.push({ p: c.spots[2][0], size: S(q.look, 'flash') * .42, t: 0, life: .13, col, a: rand(-.4, .4) }); }
function burst(q) { const col = pal(q.look), m = S(q.look, 'bits'); if (q.t > q.shoot) { q.gather = true; q.loopSpots = []; for (let j = 0; j < q.loops; j++) loop(q, j); const step = Math.max(1, Math.round(3 / Math.max(.1, m))); q.loopSpots.forEach(([p, T, n, size, o], i) => { if (i % step) return; const v = rand(170, 380); throwBit(p, i % 2 ? T : T.map(w => -w), n, size * 1.75, [o[0] * v, o[1] * v, rand(60, 330)], col); }); flashes.push({ p: [q.x, q.y, q.z + q.tall * .5], size: S(q.look, 'flash') * .8, t: 0, life: .15, col, a: .4 }); }
  for (const c of q.chains) snapChain(q, c); q.over = q.t; }

/* ---------- for the champion's file ---------- */
function chainsOn(o) { const old = holds.get(o.id); if (old && old.over == null) { holds.set({}, old); burst(old); } if (o.target && o.x == null) { const [x, y] = place(o.target); o = { ...o, x, y }; } begin(o, false); }
function chainsHold(o) { let q = holds.get(o.id); if (q && q.over != null) return; /* just burst: the state may lag a moment behind */ const of = Math.max(.05, o.of ?? (q ? q.time : 1.5)), left = clamp(o.left ?? of, 0, of); if (!q) { if (left <= .02) return; q = begin({ ...o, time: of }, true); q.t = of - left; if (q.t > .3) q.snapped = true; /* seen for the first time in the middle of it: they are already tight */ for (const c of q.chains) if (c.gone != null && left < c.gone * S(q.look, 'warn') * of) c.broke = -9; }
  q.time = q.t + left; q.of = of; q.x = o.x; q.y = o.y; q.z = o.z || 0; q.asked = q.seen = true; }
function chainsOff(o) { const q = holds.get(o.id); if (q && q.over == null) burst(q); }
const chainsClear = () => { holds.clear(); pieces = []; flashes = []; plays = []; };

function step(q, dt) { const { look } = q; q.t += dt; q.left = q.over != null ? 0 : q.time - q.t; if (q.over != null && q.t - q.over > .25) return false;
  if (q.over == null && q.target && !q.asked) { const u = env.UNITS && env.UNITS.get(q.target.id) || (q.target.kind ? null : q.target); if (!u || u.dead || u.gone) { burst(q); } else { [q.x, q.y] = place(u); } }
  if (q.over == null && (q.left <= 0 || q.asked && !q.seen)) burst(q); q.seen = false;
  const warn = S(look, 'warn') * (q.of || q.time); if (q.over == null && q.t > q.shoot + .1) for (const c of q.chains) if (c.broke == null && (c.gone != null && q.left < c.gone * warn || c.mine && Math.hypot(c.a[0] - q.x, c.a[1] - q.y) > 1100)) snapChain(q, c);
  for (const c of q.chains) chain(q, c); if (q.over == null) for (let j = 0; j < q.loops; j++) loop(q, j);
  if (!q.snapped && q.t >= q.shoot) { q.snapped = true; flashes.push({ p: [q.x, q.y, q.z + q.tall * .5], size: S(look, 'flash'), t: 0, life: .17, col: pal(look), a: rand(-.25, .25) }); }
  const l = S(look, 'light'), since = q.t - q.shoot; if (l > 0) env.light({ x: q.x, y: q.y, z: q.z + 90, r: 330, color: look && look.body || F('chains.body'), power: l * (q.over != null ? Math.max(0, 1 - (q.t - q.over) / .2) : since < 0 ? .5 * q.t / q.shoot : .35 + .7 * Math.exp(-since * 9)) });
  return true; }
/* world.js, once a picture */
function chainsStep(dt) { if (!laidOn) { if (!env.VX) return; laidOn = true; env.VX.layer(layer); } SEE.uRim.value = F('chains.rim');
  for (const p of plays) p(dt); plays = plays.filter(p => !p.done);
  for (const [id, q] of holds) if (!step(q, dt)) holds.delete(id);
  pieces = fly(pieces, dt, { g: 1500, floor: 5 }).concat(pieces.filter(q => q.t < 0)); for (const q of pieces) { if (q.t < 0) continue; const k = q.t / q.life, s = q.size * (1 - smooth(.62, 1, k)); if (q.z <= 5.5) { q.vx *= .8; q.vy *= .8; q.w *= .85; } const turn = q.w * dt, c = Math.cos(turn), n = Math.sin(turn), rot = v => { const d = v[0] * q.axis[0] + v[1] * q.axis[1] + v[2] * q.axis[2], x = cross(q.axis, v); return [v[0] * c + x[0] * n + q.axis[0] * d * (1 - c), v[1] * c + x[1] * n + q.axis[1] * d * (1 - c), v[2] * c + x[2] * n + q.axis[2] * d * (1 - c)]; }; q.T = unit(rot(q.T)); q.n = rot(q.n); if (s > 5) bits.put([q.x, q.y, q.z], s, q.T, Math.max(0, 1 - q.t / .12), q.n, 0, q.col); }
  for (const f of flashes) { const k = f.t / f.life, s = f.size * (k < .25 ? .55 + 1.8 * k : 1 - smooth(.25, 1, k)), c = Math.cos(f.a), n = Math.sin(f.a), r = v => v.map(w => w * s); if (s > 1) front.put(add(f.p, EYE, 30), 2, r([c, n * Y[1], n * Y[2]]), .8, r([-n, c * Y[1], c * Y[2]]), 0, f.col); f.t += dt; } flashes = flashes.filter(f => f.t < f.life);
  if (cold && cold--) { const o = [0, 0, -900]; links.put(o, .1, X, 0, Y, 0, [0, 0, 0, 0]); bits.put(o, .1, X, 0, Y, 0, [0, 0, 0, 0]); back.put(o, 0, X, 0, Y, 0, [0, 0, 0, 0]); front.put(o, 3, X, 0, Y, 0, [0, 0, 0, 0]); }
  let n = 0; for (const h of all) n += h.done(); layer.on = n > 0; if (n) idle = 0; else if (pic && (idle += dt) > 20 && pic.width > 4) pic.setSize(4, 4); }

/* in the library (library.js) */
let plays = []; const show = (T, f) => { let t = 0; const p = dt => { t += dt; if (t > T) { p.done = true; f(); } }; plays.push(p); };
const demo = (p, o) => { const u = p.u, [ux, uy] = place(u); let t = null, best = 900; for (const v of env.UNITS ? env.UNITS.values() : []) if (v !== u && v.id !== u.id && v.kind === 'champ' && !v.dead && !v.gone) { const [x, y] = place(v), d = Math.hypot(x - ux, y - uy); if (d < best) { best = d; t = v; } } const [x, y] = t ? place(t) : [ux + p.dx * 350, uy + p.dy * 350], a = Math.atan2(y - uy, x - ux), id = t ? 'show' + t.id : 'show'; chainsOn({ id, u, target: t, x, y, z: 0, from: [ux + Math.cos(a) * 30 - Math.sin(a) * 18, uy + Math.sin(a) * 30 + Math.cos(a) * 18, 88], ...o }); return id; };
env.lib({ name: 'Chains, a whole hold', kind: 'Magic', use: "chainsOn({ id, u, target, x, y, z: 0, from: [x, y, z], time: 1.5, look: { count: 7, body: '#c25cff' } }). It ends by itself", play: p => demo(p, { time: 1.8 }) });
env.lib({ name: 'Chains, broken early', kind: 'Magic', use: 'chainsOff({ id }) while they hold', play: p => { const id = demo(p, { time: 3 }); show(.75, () => chainsOff({ id })); } });
return { chainsOn, chainsHold, chainsOff, chainsStep, chainsClear }; };
