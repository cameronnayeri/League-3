'use strict';
/* The style test: three plain effects that belong to nobody, each drawn in five styles, to pick one look for every effect in the game. The Workshop shows it (/?effects=styles).
     effects   bolt   a ball of energy: it charges in the hand, flies with a trail and bursts
               shot   a slim, clean, fast shot of magic
               slam   a heavy overhead swing: a danger area, the swing, a shockwave, cracks and dust
     styles    1 drawn    Arcane, Cameron's frames from GPT Image 2.6 (assets/fx/style-frames.png), shown like a flip book on cards that face the camera, with a glow, a dark ghost and slivers made here. The slam borrows style 2 until its frames are drawn
               2 cel      Arcane, made in code: flat shapes with no outline, eaten by round holes, a dark ghost and a glow behind (paint() below)
               3 water    thick shiny ropes and rings, like Snorkel's R (the real thing from nets.js in other colors)
               4 steel    shings, cuts, splinters and dust, like Ike (the real thing from blades.js)
               5 laser    white hot straight shards with a glow, like Servo without his W (his own hit and gathering light from servo-shot.js, and shards made here)
   All have the same colors, times, sizes and reach, so only the style is different. Every effect is made of layers: something before it, the thing itself, its trail, the hit, small pieces, light on the street, and what stays behind.
     styleCast({ kind, style, x, y, dx, dy, far })   once. x, y: who does it, far: how far away the target stands
     stylesStep(dt, items)                           world.js, once a picture. Costs nothing while nothing plays, and loads nothing before the first one
   Drawing only, on the game's clock */
(window.Effects ||= {}).styles = env => {
const { R, PITCH, clamp, hex } = env, THREE = R.three, TAU = Math.PI * 2, RAD = Math.PI / 180;
const STYLES = [['drawn', 'Arcane, drawn frames'], ['cel', 'Arcane, made in code'], ['water', "Like Snorkel's R"], ['steel', 'Like Ike'], ['laser', 'Like Servo']];
const KINDS = [['bolt', 'Energy bolt'], ['shot', 'Magic shot'], ['slam', 'Hammer slam']];
/* one set of colors for every style, dark to bright, and dust. Change the look of all of them here */
const INK = '#0b1230', DEEP = '#2f5bff', LIT = '#4fe3ff', CORE = '#fff8d2', DUST = '#a9a097';
/* the same for every style, in seconds and units */
const T = { charge: .55, boltV: 1050, burst: .75, draw: .12, shotV: 2000, hit: .5, wind: .5, swing: .16, reach: 230, area: 200, stay: 2.4, z: 95 };

const rand = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k, out = (k, p = 3) => 1 - (1 - clamp(k, 0, 1)) ** p;
const dice = seed => { let s = (Math.imul((seed * 1000) | 0, 2654435761) ^ 0x5bd1e995) >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; r(); r(); return (a = 0, b = 1) => a + r() * (b - a); };

/* ---------- where a drawing lies: u to its right, v up. card faces the camera, ground lies on the street, along faces the camera with u the way something flies ---------- */
const CAM = [0, -Math.cos(PITCH), Math.sin(PITCH)], UP = [0, Math.sin(PITCH), Math.cos(PITCH)];
const CARD = { u: [1, 0, 0], v: UP }, GROUND = { u: [1, 0, 0], v: [0, 1, 0] };
const along = (dx, dy) => { const v = [CAM[1] * 0 - CAM[2] * dy, CAM[2] * dx, -CAM[1] * dx], l = (Math.hypot(...v) || 1) * (v[2] * UP[2] + v[1] * UP[1] < 0 ? -1 : 1); return { u: [dx, dy, 0], v: v.map(q => q / l) }; };
const turned = (b, a) => { const c = Math.cos(a), s = Math.sin(a); return { u: b.u.map((q, i) => q * c + b.v[i] * s), v: b.v.map((q, i) => q * c - b.u[i] * s) }; };
const spot = (C, b, x, y) => [C[0] + b.u[0] * x + b.v[0] * y, C[1] + b.u[1] * x + b.v[1] * y, C[2] + b.u[2] * x + b.v[2] * y];

/* ---------- one mesh for everything flat. Layers are painted in order, so shapes that cross melt into one, with one outline round all of them ---------- */
const SIZE = 12, STRIP = 0, GLOW = 1, DISC = 2, BEAM = 3;
const SHADER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec3 edge; attribute vec4 tint; attribute vec2 info; varying vec3 vE; varying vec4 vC; varying vec2 vI; void main() { vE = edge; vC = tint; vI = info; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vE; varying vec4 vC; varying vec2 vI;
void main() { float px = max(1e-4, fwidth(vE.x)), r = length(vE.xy), pr = max(1e-4, fwidth(r)), a = vC.a;
  if (vI.x < 0.5) { a *= clamp(min(vE.y - vE.x, vE.x + vE.z) / px + 0.5, 0.0, 1.0) * clamp((vE.y + vE.z) / px, 0.0, 1.0); gl_FragColor = vec4(vC.rgb * a, a); }
  else if (vI.x < 1.5) { a *= pow(max(0.0, 1.0 - r), 2.0); gl_FragColor = vec4(vC.rgb * a, a * vI.y); }   // info.y: how much it covers, 0 is only light
  else if (vI.x < 2.5) { a *= clamp((1.0 - r) / pr + 0.5, 0.0, 1.0); gl_FragColor = vec4(vC.rgb * a, a); }
  else { float d = max(0.0, 1.0 - abs(vE.x)); a *= d * d; gl_FragColor = vec4(vC.rgb * a, a * vI.y); } }` };
function batch(linear) {
  const lists = Array.from({ length: 8 }, () => []); let room = 0, buf = null; const geo = new THREE.BufferGeometry(), hues = new Map(); geo.setDrawRange(0, 0);
  const hue = c => { let v = hues.get(c); if (!v) hues.set(c, v = hex(c).map(q => linear ? q ** 2.2 : q)); return v; };
  const mat = new THREE.ShaderMaterial({ name: 'style test', ...SHADER, depthTest: !linear });
  const put = (L, p, a, b, c, h, al, kind, more) => lists[L].push(p[0], p[1], p[2], a, b, c, h[0], h[1], h[2], al, kind, more);
  const self = { geo, mat, more: 1,
    /* pts: [x, y, left, right] along its middle line, in the drawing b lying at C */
    strip(L, C, b, pts, color, alpha = 1, grow = 0, bright = 1) { const h = hue(color).map(q => q * bright), n = pts.length, row = []; if (n < 2 || alpha <= .004) return;
      for (let i = 0; i < n; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(n - 1, i + 1)]; let nx = -(q1[1] - q0[1]), ny = q1[0] - q0[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const g = w => grow ? w + grow * Math.min(1, .3 + w / 7) : w, le = g(p[2]), ri = g(p[3] ?? p[2]); row.push([spot(C, b, p[0] + nx * le, p[1] + ny * le), spot(C, b, p[0] - nx * ri, p[1] - ny * ri), le, ri]); }
      for (let i = 0; i + 1 < n; i++) { const A = row[i], B = row[i + 1], c = (q, s) => put(L, q[s ? 1 : 0], s ? -q[3] : q[2], q[2], q[3], h, alpha, STRIP, 0); c(A, 0); c(A, 1); c(B, 0); c(A, 1); c(B, 1); c(B, 0); } },
    /* a soft line of light */
    beam(L, C, b, x0, x1, w, color, alpha, cover = 0) { const h = hue(color), P = [[x0, w, 1], [x0, -w, -1], [x1, w, 1], [x0, -w, -1], [x1, -w, -1], [x1, w, 1]]; for (const [x, y, e] of P) put(L, spot(C, b, x, y), e, 0, 0, h, x === x0 ? 0 : alpha, BEAM, cover); },
    round(L, C, b, r, color, alpha = 1, kind = DISC, cover = 0, flat = 1) { if (r <= .3 || alpha <= .004) return; const h = hue(color); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(L, spot(C, b, x * r, y * r * flat), x, y, 0, h, alpha, kind, cover); },
    done() { const n = lists.reduce((t, l) => t + l.length, 0); if (n > room) { geo.dispose(); room = Math.max(n, room * 2, 6000 * SIZE); buf = new THREE.InterleavedBuffer(new Float32Array(room), SIZE).setUsage(THREE.DynamicDrawUsage); for (const [k, w, at] of [['position', 3, 0], ['edge', 3, 3], ['tint', 4, 6], ['info', 2, 10]]) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at)); }
      let at = 0; for (const l of lists) { if (l.length) buf.array.set(l, at); at += l.length; l.length = 0; } if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n); buf.needsUpdate = true; } geo.setDrawRange(0, n / SIZE); return n > 0; } };
  return self; }

/* ---------- drawn flames: flat shapes with sharp edges and no outline. Round holes eat them up, so what is left is thick where it meets and thin between. In three tones, the palest where it is hottest.
   form: 0 a burst from the middle, 1 the same out of the ground, 2 a tail (its head at the right side), 3 a slash (its head at the right side, the rest behind it), 4 a ring ---------- */
const v3 = c => `vec3(${hex(c).map(q => q.toFixed(3)).join(', ')})`;
const PAINT = { ...SHADER, name: 'style test flames',
  vertexShader: 'attribute vec4 at; attribute vec4 how; varying vec4 vA; varying vec4 vH; void main() { vA = at; vH = how; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec4 vA; varying vec4 vH;
float seed;   // the same number in every pixel, or the shapes fray
float h1(float n) { return fract(sin(mod(floor(n * 10.0 + 0.5) * 0.1, 61.0) * 12.9898 + seed * 7.31) * 437.585); }
float tongue(float x, float n, float sharp) { float i = floor(x), f = abs(fract(x) - 0.5) * 2.0; return (0.35 + 0.65 * h1(mod(i, n))) * pow(1.0 - f, sharp); }
/* how far from the nearest round hole. Cells repeat after n across, so a circle closes */
float holes(vec2 q, float n, float big) { vec2 c = floor(q), f = q - c; float d = 9.0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)); float k = mod(c.x + g.x, n) + (c.y + g.y) * 17.0; vec2 o = g + 0.5 + 0.55 * (vec2(h1(k), h1(k + 7.7)) - 0.5) - f; d = min(d, length(o) - big * (0.45 + 0.55 * h1(k + 3.3))); } return d; }
void main() { seed = floor(vA.z * 32.0 + 0.5) / 32.0; vec2 p = vA.xy; float age = floor(vA.w * 128.0 + 0.5) / 128.0, form = vH.x, px = max(length(dFdx(p)), length(dFdy(p))), rho = length(p), edge, big, hot, n = 40.0; vec2 q;
  if (form < 1.5) { float half_ = step(0.5, form), a = atan(p.y, p.x) / 6.28318; a = half_ > 0.5 ? a * 2.0 : a + 0.5; n = half_ > 0.5 ? 40.0 : 9.0; float x = a * (half_ > 0.5 ? 6.0 : 9.0) + (rho - 0.3) * 0.9 * (h1(5.0) - 0.5 + (half_ > 0.5 ? 1.6 * (a - 0.5) : 0.0)), grow = 1.0 - exp(-7.0 * age - 0.55);
    float R = grow * (0.4 + 0.62 * tongue(x, n, 1.7)) * (half_ > 0.5 ? 0.55 + 0.5 * pow(max(0.0, sin(a * 3.14159)), 1.5) : 1.0); R *= 1.0 - 0.25 * age; edge = R - rho; if (half_ > 0.5) edge = min(edge, p.y); else edge = min(edge, rho - 0.75 * smoothstep(0.15, 1.0, age));
    q = vec2(x + 0.5, rho * 3.6 - age * 1.6); big = mix(-0.1, 0.98, pow(age, 0.55)); hot = 1.25 - rho * 0.9 - age * 1.5; }
  else if (form < 2.5) { float x = (1.0 - p.x) * 0.5, y = p.y - 0.3 * x * sin(x * 7.0 - age * 6.28318 + seed), w = 0.62 * smoothstep(-0.03, 0.14, x) * pow(max(0.0, 1.0 - x), 0.55); edge = min(w - abs(y), (0.36 + 0.64 * tongue(y * 2.6 + 9.0, 40.0, 0.9) - x) * 0.5); q = vec2(x * 3.4 - age * 5.0, y * 2.1 + 4.0); n = 5.0; big = mix(-0.35, 0.9, smoothstep(0.0, 0.75, x)); hot = 1.2 - x * 2.4; }
  else if (form < 3.5) { float a = mod(atan(p.y, p.x) + 0.35, 6.28318), f = 1.0 - a / 3.9, w = 0.44 * pow(max(0.0, f), 0.8); a -= 0.12 * sin(rho * 21.0); edge = min(min(0.96 - rho, rho - 0.96 + w * (0.72 + 0.4 * tongue(a * 2.2 + rho * 2.0, 40.0, 1.0))), a * rho); q = vec2(a * 2.3, (0.96 - rho) * 4.5 + 3.0); big = mix(0.95, -0.3, smoothstep(0.1, 0.75, f)); hot = f * 1.35 - 0.35 - 1.4 * (0.96 - rho); }
  else { float a = atan(p.y, p.x) / 6.28318 + 0.5; n = 11.0; float side = 0.5 + 0.5 * cos(a * 6.28318 + seed), w = (0.13 + 0.3 * side) * (1.0 - 0.75 * age); edge = min(0.97 - rho, rho - 0.97 + w * (0.4 + 0.8 * tongue(a * 11.0 + (0.97 - rho) * 3.0, 11.0, 1.2))); q = vec2(a * 11.0, (0.97 - rho) * 4.0 + 3.0); big = mix(-0.3, 0.95, pow(age, 0.6)); hot = 0.35 + 0.5 * side - age * 1.2 - (0.97 - rho); }
  float d = holes(q, n, big), a = smoothstep(0.0, px * 1.5, edge) * smoothstep(0.0, px * 6.0, d) * vH.y; if (a < 0.004) discard;
  /* the paler tones: slim leaves along the way it moves, more of them the hotter it is */
  float leaf = form > 2.5 && form < 3.5 ? 0.34 * sin(q.y * 5.5 + 0.9 * sin(q.x * 1.3 + seed)) : sin(q.x * 6.28318 + 1.6 * sin(q.y * 2.6 + seed)) * 0.24 + 0.2 * sin(q.y * 2.1 + q.x + seed), heat = hot * vH.w + leaf + 0.22 * min(d, 0.5), k = px * 5.0;
  vec3 c = mix(mix(DEEP, LIT, smoothstep(0.42, 0.42 + k, heat)), CORE, smoothstep(0.78, 0.78 + k, heat)); if (vH.z > 0.5) c = GHOST;
  gl_FragColor = vec4(c * a, a); }`.replace('DEEP', v3(DEEP)).replace('LIT', v3(LIT)).replace('CORE', v3(CORE)).replace('GHOST', v3('#12245c')) };
function paint(look = PAINT) { const MAX = 160, W = 11, data = new Float32Array(MAX * 6 * W), buf = new THREE.InterleavedBuffer(data, W).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry(); let n = 0; geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); geo.setAttribute('at', new THREE.InterleavedBufferAttribute(buf, 4, 3)); geo.setAttribute('how', new THREE.InterleavedBufferAttribute(buf, 4, 7)); geo.setDrawRange(0, 0);
  return { geo, mat: new THREE.ShaderMaterial(look),
    /* w, h: from the middle to the side and to the top. y0: where its lower side lies, -1 is a whole card, 0 only the upper half */
    put(form, C, b, w, h, seed, age, { alpha = 1, ghost = 0, heat = 1, y0 = -1 } = {}) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, y0], [1, y0], [1, 1], [-1, y0], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), x, y, seed, age, form, alpha, ghost, heat], (n * 6 + i) * W); n++; },
    raw(C, b, w, h, more) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), ...more(x, y)], (n * 6 + i) * W); n++; },
    done() { if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * 6 * W); buf.needsUpdate = true; } geo.setDrawRange(0, n * 6); n = 0; } }; }

/* ---------- drawn frames. Each is shown up to three times: as it is, as a flat dark ghost, and as a glow made of its own blurred shape, which never blurs the drawing ---------- */
/* where each sheet lies on the big picture, how many frames across and down, and how large one is there */
const SHEET = { bolt: [0, 0, 4, 4], burst: [.5, 0, 4, 4], shot: [0, .5, 2, 4], hit: [.5, .5, 4, 4] };
const FRAME = 0, GHOSTED = 1, SOFT = 2, framePic = { value: null };
const CARDS = { ...SHADER, name: 'style test frames', uniforms: { pic: framePic },
  vertexShader: PAINT.vertexShader,
  fragmentShader: `uniform sampler2D pic; varying vec4 vA; varying vec4 vH;
vec4 look(vec2 p, float lod) { vec2 q = clamp(p, 0.004, 0.996); return texture2D(pic, vec2(vA.z, 1.0 - vA.w) + vec2(q.x * vH.x, -q.y * vH.y), lod) * step(abs(p.x - 0.5), 0.5) * step(abs(p.y - 0.5), 0.5); }
void main() { vec4 c = look(vA.xy, -0.5);
  if (vH.z > 1.5) { float s = 0.0, n = 0.0; vec2 k = vec2(0.25 / vH.x * 0.5, 1.0) * 0.034; for (int j = -2; j < 3; j++) for (int i = -2; i < 3; i++) { vec2 o = vec2(float(i), float(j)); float w = exp(-dot(o, o) / 4.0); s += look(vA.xy + o * k, 2.5).a * w; n += w; } s = min(1.0, 1.5 * s / n); gl_FragColor = vec4(DEEP * 1.15 * s, s * 0.35) * vH.w; }
  else if (vH.z > 0.5) gl_FragColor = vec4(GHOST * c.a, c.a) * vH.w; else gl_FragColor = c * vH.w; }`.replace('DEEP', v3(DEEP)).replace('GHOST', v3('#12245c')) };
function cards() { const m = paint(CARDS);
  /* frame i of a sheet, w wide, with the spot ax, ay of it (0 to 1) at C */
  m.frame = (k, i, kind, C, b, w, ax = .5, ay = .5, alpha = 1) => { const [u, v, c, r] = SHEET[k], h = w * c / r, fw = .5 / c, fh = .5 / r, pad = kind === SOFT ? 1 + 32 / 160 : 1, X = (.5 - ax) * w, Y = (ay - .5) * h; m.raw(spot(C, b, X, Y), b, w / 2 * pad, h / 2 * pad, (x, y) => [.5 + x * pad / 2, .5 - y * pad / 2, u + (i % c) * fw, v + Math.floor(i / c) * fh, fw, fh, kind, alpha]); };
  return m; }

/* a drawing that stands up, but counts as lying on the street when it is asked who is in front: it is never cut by the ground, and everybody standing there is in front of it */
const LYING = 'vec3 eye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec4 low = projectionMatrix * modelViewMatrix * vec4(eye + (position - eye) * (eye.z - 5.0) / max(1.0, eye.z - position.z), 1.0); gl_Position.z = low.z / low.w * gl_Position.w; }';

/* made when the first effect plays: low lies on the street under everybody, air is over it, hot is on the glowing layer, water has its own colors */
let K = null;
function kit() {
  if (K) return K; if (!env.VX) return null;
  const low = batch(false), air = batch(false), top = batch(false), street = paint(), flame = paint(), film = cards(), hot = batch(true), scene = new THREE.Scene(), mesh = new THREE.Mesh(hot.geo, hot.mat); mesh.frustumCulled = false; scene.add(mesh); const layer = { scene, on: false, glow: .3, from: .7 }; env.VX.layer(layer);
  const own = Object.create(env, { waterInk: { value: { 'net.deep': '#04103c', 'net.body': '#0f4fd0', 'net.lit': LIT, 'net.foam': CORE } }, fx: { value() {} }, lib: { value() {} } }), wet = Effects.nets(own);
  const W = { ...wet.water, glow: (p, r, soft, h = 0, tall, behind) => wet.water.glow(p, r * .85, soft * .45, h * .6, tall, behind) };
  K = { low, air, top, street, flame, film, hot, layer, wet, W, models: [R.single(low.geo, low.mat, 4.4, 0), R.single(street.geo, street.mat, 4.5, 0), R.single(air.geo, air.mat, 7.2, 0), R.single(flame.geo, flame.mat, 7.3, 0), R.single(film.geo, film.mat, 7.35, 0), R.single(top.geo, top.mat, 7.4, 0)] };
  /* a second set under everybody and never cut off by the street: a charge, a burst or a slam is seen whole, and so is whoever stands in it */
  const under = { air: batch(false), flame: paint(), film: cards(), top: batch(false) }; K.under = Object.assign(Object.create(K), under); K.under.all = Object.values(under); K.under.all.forEach((m, i) => { m.mat.vertexShader = m.mat.vertexShader.replace(/}\s*$/, LYING); K.models.push(R.single(m.geo, m.mat, 4.6 + i / 20, 0)); });
  new THREE.TextureLoader().load((window.at || String)('assets/fx/style-frames.png'), t => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; framePic.value = t; });
  return K; }

/* ---------- shapes, as middle lines with two widths. f runs from 0 (tail) to 1 (tip) ---------- */
const N = 14;
/* pointed at both ends, fullest at p */
const leaf = (f, p = .35) => f < p ? Math.sin(Math.PI / 2 * f / p) ** .85 : Math.cos(Math.PI / 2 * (f - p) / (1 - p)) ** 1.15;
const line = (at, w, n = N) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, [x, y] = at(f), q = w(f); return [x, y, ...(Array.isArray(q) ? q : [q, q])]; });
/* a crescent round x, y */
const arc = (x, y, r, a0, a1, w, p = .75, n = 22) => line(f => { const t = mix(a0, a1, f); return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }, f => { const q = w * leaf(f, p); return a1 > a0 ? [q * 1.4, q * .6] : [q * .6, q * 1.4]; }, n);
const jag = (g, a, r0, r1, w) => { const n = 5, P = []; for (let i = 0; i <= n; i++) { const f = i / n, r = mix(r0, r1, f), t = a + (i && i < n ? g(-.13, .13) : 0); P.push([Math.cos(t) * r, Math.sin(t) * r, w * (1 - f) * g(.6, 1.3), w * (1 - f) * g(.6, 1.3)]); } return P; };

/* the inner colors of a flat drawn shape: each lies inside the one before. lead: 1 they gather at the tip, 0 at the start */
function inside(pts, share, cut, lead) { const n = pts.length - 1, a = cut * lead + cut * .15, b = 1 - cut * (1 - lead) - cut * .15; return pts.map(([x, y, l, r], i) => { const g = (i / n - a) / (b - a); if (g <= 0 || g >= 1) return null; const k = share * Math.min(1, g * 3.5) * Math.min(1, (1 - g) * 3.5); return [x, y, l * k, r * k]; }).filter(Boolean); }
/* hot paint: a thin dark line, a deep blue rim, a light one, and a big white middle that glows */
function hot(C, b, pts, { white = .55, alpha = 1, lead = .4, ink = 2.4 } = {}) { const H = K.hot; H.strip(2, C, b, pts, INK, alpha * .8, ink); H.strip(3, C, b, pts, '#1b5cff', alpha); H.strip(4, C, b, inside(pts, .78, .06, lead), '#22d3f0', alpha); if (white > .05) H.strip(5, C, b, inside(pts, white, .16, lead), CORE, alpha, 0, 1.5); }

/* ---------- used by several styles ---------- */
const light = (x, y, z, r, power) => power > .02 && env.light({ x, y, z, r, color: LIT, power });
/* the area that will be hit, the same in every style, because it is information: a rim that is there at once and a fill that grows until the blow */
function danger(q, k, fade = 1) { const C = [q.ix, q.iy, 4], B = K.low; if (fade <= 0) return; B.round(0, C, GROUND, T.area, DEEP, .2 * fade); B.round(1, C, GROUND, T.area * k, LIT, .26 * fade); const rim = (w, c, L) => B.strip(L, C, GROUND, Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * TAU) * T.area, Math.sin(i / 64 * TAU) * T.area, w, w]), c, fade); rim(6, INK, 1); rim(3, LIT, 2); }
/* cracks in the street. They are there at once and then only fade */
function cracks(q, t, { heat = 1, size = 1 } = {}) { const g = dice(q.seed + 5), C = [q.ix, q.iy, 5], left = clamp((T.stay - t) / .8, 0, 1), warm = heat * clamp(1 - t / .7, 0, 1), B = K.low; if (left <= 0) return;
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + g(-.2, .2), P = jag(g, a, 8, T.area * g(.5, .98) * size, g(9, 15)); B.strip(3, C, GROUND, P, INK, left); if (warm > 0) B.strip(4, C, GROUND, P.slice(0, 4).map(p => [p[0], p[1], p[2] * .5 * warm, p[3] * .5 * warm]), LIT, left); const f = P[3], j = jag(g, a + g(.4, .8) * (i % 2 ? 1 : -1), 0, g(35, 70), 6).map(p => [p[0] + f[0], p[1] + f[1], p[2], p[3]]); B.strip(3, C, GROUND, j, INK, left); }
  B.round(3, C, GROUND, 30 * size, INK, left); if (warm > 0) B.round(4, C, GROUND, 20 * size * warm, LIT, left); }
/* rocks: thrown up at the start and falling back. paint(C, turned drawing, size) */
function rocks(q, t, n, paint) { const g = dice(q.seed + 9); for (let i = 0; i < n; i++) { const a = g(0, TAU), v = g(60, 230), up = g(330, 620), s = g(9, 22), spin = g(-9, 9), z = 10 + up * t - 850 * t * t, a0 = g(0, TAU); if (z < 4) continue; paint([q.ix + Math.cos(a) * (20 + v * t), q.iy + Math.sin(a) * (20 + v * t), z], turned(CARD, a0 + spin * t), s); } }
const stone = s => [[-s, 0, s * .35, s * .5], [-s * .35, s * .1, s * .8, s * .75], [s * .45, 0, s * .7, s * .9], [s, -s * .1, s * .25, s * .4]];

/* ==================== 3. like Snorkel's R: solid, shiny, round ==================== */
const loop = (C, b, r, wob = 0, seed = 0, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, q = r * (1 + wob * Math.sin(a * 5 + seed)); return spot(C, b, Math.cos(a) * q, Math.sin(a) * q); });
/* water thrown out of one spot. ways: [x, y, z, how long, how thick] */
const jets = (C, ways, t, life) => { const k = t / life; if (k >= 1 || k < 0) return; const e = out(k); for (const [x, y, z, len, r] of ways) K.W.rope(Array.from({ length: 9 }, (_, i) => { const f = i / 8, l = len * (e * (.3 + .7 * f) + .12 * f); return [C[0] + x * l, C[1] + y * l, Math.max(3, C[2] + z * l - 91 * (k * f) ** 2)]; }), f => r * Math.min(1, .5 + f * 3) * (1 - f) ** .8 * (1 - .4 * k) + .2, { hot: f => clamp(.9 - k * 3.5 + Math.max(0, f - .6) * 1.6, 0, 1), gone: k ** 2.2, wind: .02 }); };
const drops = (C, n, way, wide, v, up) => { for (let i = 0; i < n; i++) { const a = way + rand(-wide, wide), s = rand(.4, 1) * v; K.W.drip({ x: C[0], y: C[1], z: C[2] + rand(-20, 20), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(.2, 1) * up, r: rand(4, 9), life: rand(.35, .6) }); } };
/* a ring that opens and gets thin, across the way it flies (or flat over the street) */
const hoops = (q, C, b, r, w, t, life) => { const k = t / life; if (k < 0 || k >= 1) return; K.W.rope(loop(C, b, r * (.3 + .7 * out(k, 2.4)), .05, q.seed).map(p => [p[0], p[1], Math.max(4, p[2])]), f => w * (1 - k * .75) * (.62 + .38 * Math.sin(f * TAU * 2 + q.seed)), { hot: f => .75 * Math.max(0, Math.sin(f * TAU * 2 + q.seed + 1)) ** 4, gone: k ** 2, wind: .012 }); };
const across = q => ({ u: [-q.dy, q.dx, 0], v: [0, 0, 1] });
/* strands winding round a flying body. at(a, f): a spot on it */
const wound = (q, n, r, len, turns, w) => { const S = across(q), spin = env.NOW * 15; for (let j = 0; j < n; j++) K.W.rope(Array.from({ length: 25 }, (_, i) => { const f = i / 24, a = j / n * TAU + spin - f * turns, o = r * (1 + .15 * f) * Math.sin(Math.PI * (.3 + .7 * f)) ** .8; return spot(spot(q.C, q.b, 14 - f * len, 0), S, Math.cos(a) * o, Math.sin(a) * o); }), f => w * Math.sin(Math.PI * (.12 + .88 * f)) + .3, { hot: f => clamp(.8 - f * 4, 0, 1), wind: .02, shadow: j === 0 }); };
const wet = {
  bolt: {
    charge(q, k) { const W = K.W; W.glow(q.C, 60 + 90 * k, .7 * k, .3 * k * k); for (let j = 0; j < 4; j++) { const go = (k * 1.6 + j / 4) % 1, a0 = j * 2.1 + k * 9; if (go > .97) continue; W.rope(Array.from({ length: 13 }, (_, i) => { const f = i / 12, r = mix(105, 22, clamp(go + f * .3, 0, 1)), a = a0 + go * 3 + f * 1.5; return spot(q.C, CARD, Math.cos(a) * r, Math.sin(a) * r); }), f => 8 * Math.sin(Math.PI * (.05 + .95 * f)) * Math.sin(Math.PI * go) + .3, { hot: f => f * .6, wind: .02 }); } W.ball(q.C, 30 * k ** 1.3 * (1 + .05 * Math.sin(q.t * 40)), [1, 0, 0], 1, .25); },
    fly(q, t) { const W = K.W, len = Math.min(215, 40 + t * T.boltV); W.ball(q.C, 33, q.b.u, 1.12, .3); wound(q, 4, 33, len, 6, 10); W.glow(spot(q.C, q.b, -30, 0), 150, 1, .25, .8); if (env.FDT && Math.random() < .5) drops(q.C, 1, Math.atan2(-q.dy, -q.dx), 1, 200, 200); for (let i = 0; i < 6; i++) { const d = 90 + i * 105, at = t - d / T.boltV; if (at > 0) hoops(q, [q.x + q.dx * (60 + d - 50), q.y + q.dy * (60 + d - 50), T.z], across(q), 72, 11, at, .32); } },
    burst(q, t) { const W = K.W; if (q.once('b')) { const g = dice(q.seed), ways = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + g(-.2, .2), up = i % 2 ? g(.5, .85) : g(-.1, .25), c = Math.sqrt(1 - up * up); ways.push([Math.cos(a) * c, Math.sin(a) * c, up, i % 3 ? g(100, 150) : g(185, 225), i % 3 ? g(9, 13) : g(16, 20)]); } q.ways = ways; W.crown({ x: q.ex, y: q.ey, scale: 1 }, 140, 90, .42); drops(q.E, 26, 0, Math.PI, 520, 480); } jets(q.E, q.ways, t, .42); hoops(q, q.E, CARD, 150, 17, t, .32); const h = Math.max(0, 1 - t / .13); if (h) W.glow(q.E, 210, .6 * h, .4 * h, 1, 0); } },
  shot: {
    charge(q, k) { K.W.ball(q.C, 13 * k, [1, 0, 0], 1, .5); K.W.glow(q.C, 80 * k, .8 * k, .5 * k); },
    fly(q, t) { const W = K.W, len = Math.min(250, 60 + t * T.shotV), S = across(q); W.sheet((u, v) => { const r = 17 * (v < .16 ? (v / .16) ** .7 : (1 - (v - .16) / .84) ** .8) + .2; return spot(spot(q.C, q.b, 26 - v * len, 0), S, Math.cos(u * TAU) * r, Math.sin(u * TAU) * r); }, 18, 20, W.WATER, { gone: (u, v) => Math.max(.0001, (v - .8) * 1.6), hot: (u, v) => .9 * Math.max(0, 1 - v * 7) }); wound(q, 2, 19, len * .95, 7, 4.5); W.glow(spot(q.C, q.b, -50, 0), 100, 1, .2, .8); hoops(q, [q.x + q.dx * 85, q.y + q.dy * 85, T.z], S, 50, 9, t, .26); },
    burst(q, t) { if (q.once('b')) { const g = dice(q.seed), way = Math.atan2(q.dy, q.dx); q.ways = Array.from({ length: 8 }, (_, i) => { const w = i / 7 * 2 - 1, a = way + w * 1, up = i % 2 ? .45 : .1, c = Math.sqrt(1 - up * up); return [Math.cos(a) * c, Math.sin(a) * c, up, (195 - 105 * Math.abs(w)) * g(.9, 1.1), 15 - 6 * Math.abs(w)]; }); drops(q.E, 14, way, .9, 700, 300); } jets(q.E, q.ways, t, .34); hoops(q, spot(q.E, q.b, 20, 0), across(q), 80, 11, t, .26); const h = Math.max(0, 1 - t / .11); if (h) K.W.glow(q.E, 130, .6 * h, .5 * h, 1, 0); } },
  slam: {
    swing(q, k) { const W = K.W, a1 = mix(2.5, -.35, k), long = 2.1 * Math.sin(Math.PI * clamp(.25 + k * .6, 0, 1)); for (const [r, w, d] of [[150, 27, 0], [184, 10, .25], [116, 11, .35]]) W.rope(Array.from({ length: 23 }, (_, i) => { const f = i / 22, a = a1 + d + long * f; return spot(q.S, q.b, Math.cos(a) * r, Math.sin(a) * r).map((v, j) => j === 2 ? Math.max(5, v) : v); }), f => w * Math.min(1, .35 + f * 6) * (1 - f) ** .9 + .3, { hot: f => clamp(.9 - f * 5, 0, 1), wind: .02 }); W.glow(spot(q.S, q.b, Math.cos(a1) * 150, Math.sin(a1) * 150), 130, .8, .3); },
    hit(q, t) { const W = K.W, C = [q.ix, q.iy, 12]; if (q.once('b')) { const g = dice(q.seed), ways = []; for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + g(-.15, .15), up = i % 3 === 0 ? g(.8, .95) : g(.25, .5), c = Math.sqrt(1 - up * up); ways.push([Math.cos(a) * c, Math.sin(a) * c, up, i % 3 === 0 ? g(210, 270) : g(150, 200), i % 3 === 0 ? g(20, 25) : g(12, 17)]); } q.ways = ways; W.crown({ x: q.ix, y: q.iy, scale: 1 }, 190, 120, .5); drops([q.ix, q.iy, 30], 34, 0, Math.PI, 560, 640); }
      cracks(q, t, { heat: .6 }); jets(C, q.ways, t, .5); hoops(q, [q.ix, q.iy, 14], GROUND, T.area * 1.03, 22, t, .42); hoops(q, [q.ix, q.iy, 12], GROUND, T.area * .72, 13, t - .07, .42); const h = Math.max(0, 1 - t / .14); if (h) W.glow([q.ix, q.iy, 60], 290, .6 * h, .4 * h, 1, 0); } } };

/* ==================== 4. like Ike: steel, thrown once and then it runs by itself ==================== */
const HOT = { color: LIT }, LILAC = { color: '#4a86ff' };
const look = new Proxy({ cCold: INK, cFar: DEEP, cMid: LIT, cHot: CORE, cPool: LIT, cArc: CORE, cArcGlow: LIT, cLip: '#141a3a' }, { get: (own, k) => own[k] ?? env.slamLook[k] });
const steel = {
  bolt: {
    charge(q, k) { const n = Math.floor(k * 9); while ((q.n = q.n || 0) <= n) { q.n++; const a = q.n * 2.4 + q.seed, r = 95 - 45 * k, P = spot(q.C, CARD, Math.cos(a) * r * .2, Math.sin(a) * r * .2), D = spot([0, 0, 0], CARD, -Math.cos(a), -Math.sin(a)); env.shing(...P, D[0], D[1], { len: r, wide: 9, life: .2, star: 0, dz: D[2], ...(q.n % 2 ? HOT : LILAC) }); if (q.n % 2) env.star(...q.C, 22 + 34 * k, .2, 0, 0, LIT); } },
    fly(q, t) { const step = 46; q.run = q.run || 0; while (q.run < t * T.boltV) { q.run += step; const n = q.i = (q.i || 0) + 1, C = [q.x + q.dx * (60 + q.run), q.y + q.dy * (60 + q.run), T.z]; env.cut(C[0] - q.dx * 28, C[1] - q.dy * 28, C[2], q.dx, q.dy, { r: 62, arc: 210, tilt: n % 2 ? 38 : -38, way: n % 2 ? 1 : -1, life: .15, thick: .46, ...HOT }); env.shing(C[0] + q.dx * 34, C[1] + q.dy * 34, C[2], q.dx, q.dy, { len: 175, wide: 15, life: .2, star: 0, ...(n % 2 ? HOT : LILAC) }); if (n % 2) env.slivers(...C, 1, { dx: -q.dx, dy: -q.dy, spread: 1.2, speed: 300, ...HOT }); env.star(...C, 40, .09, 0, 0, LIT); } },
    burst(q) { if (!q.once('b')) return; const [x, y, z] = q.E, g = dice(q.seed); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI + g(-.2, .2), D = spot([0, 0, 0], CARD, Math.cos(a), Math.sin(a)), len = i % 2 ? 230 : 390; env.shing(x + D[0] * len / 2, y + D[1] * len / 2, z + D[2] * len / 2, D[0], D[1], { len, dz: D[2], wide: i % 2 ? 15 : 24, life: .3, star: i % 2 ? 0 : 26, wait: i * .018, ...(i % 2 ? LILAC : HOT) }); } for (const w of [1, -1]) env.cut(x, y, z, q.dx * w, q.dy * w, { r: 150, arc: 190, tilt: 24 * w, way: w, life: .32, thick: .3, ...HOT }); env.star(x, y, z, 120, .24, 0, 0, LIT); env.slivers(x, y, z, 14, { speed: 700, ...HOT }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; env.tuft(x + Math.cos(a) * 30, y + Math.sin(a) * 30, 74, .45, Math.cos(a), Math.sin(a), 0, DUST); } } },
  shot: {
    charge(q) { if (q.once('c')) { env.star(...q.C, 46, .2, 0, 0, LIT); env.shing(q.C[0] + q.dx * 40, q.C[1] + q.dy * 40, q.C[2], q.dx, q.dy, { len: 110, wide: 9, life: .16, star: 0, ...HOT }); } },
    fly(q, t) { q.run = q.run || 0; while (q.run < t * T.shotV) { q.run += 62; const at = 60 + q.run, C = [q.x + q.dx * at, q.y + q.dy * at, T.z], n = q.i = (q.i || 0) + 1; env.shing(C[0] + q.dx * 40, C[1] + q.dy * 40, C[2], q.dx, q.dy, { len: Math.min(260, 90 + q.run), wide: 17, life: .17, star: 0, ...HOT }); if (n % 2) env.slivers(...C, 1, { dx: q.dx, dy: q.dy, spread: .4, speed: 260, ...LILAC }); env.star(C[0] + q.dx * 34, C[1] + q.dy * 34, C[2], 24, .07, 0, 0, LIT); } if (q.once('l')) env.speed(q.x + q.dx * 60, q.y + q.dy * 60, T.z, q.dx, q.dy, 4, q.dist, q.dist / T.shotV, LIT); },
    burst(q) { if (!q.once('b')) return; const [x, y, z] = q.E; for (const [a, len, w] of [[0, 330, 24], [.5, 210, 16], [-.5, 210, 16], [1.05, 130, 11], [-1.05, 130, 11]]) { const c = Math.cos(a), s = Math.sin(a), dx = q.dx * c - q.dy * s, dy = q.dx * s + q.dy * c; env.shing(x + dx * len * .7, y + dy * len * .7, z, dx, dy, { len, wide: w, life: .26, star: a ? 0 : 24, wait: Math.abs(a) * .03, ...(Math.abs(a) > .9 ? LILAC : HOT) }); } env.star(x, y, z, 80, .2, 0, 0, LIT); env.slivers(x, y, z, 7, { dx: q.dx, dy: q.dy, spread: 1.8, speed: 750, ...HOT }); } },
  slam: {
    swing(q) { if (!q.once('s')) return; const [x, y, z] = q.S; env.cut(x, y, z, q.dx, q.dy, { r: 200, arc: 235, tilt: 90, way: -1, life: .3, thick: .5, ...HOT }); env.cut(x - q.dx * 14, y - q.dy * 14, z, q.dx, q.dy, { r: 140, arc: 190, tilt: 84, way: -1, life: .26, thick: .3, ...LILAC }); },
    hit(q) { if (!q.once('b')) return; const x = q.ix, y = q.iy, g = dice(q.seed); env.crackle({ x, y, dx: q.dx, dy: q.dy, reach: T.area, spread: 0, size: T.area, look }); for (const w of [1, -1]) env.cut(x, y, 14, q.dx * w, q.dy * w, { r: T.area * 1.02, arc: 185, tilt: 0, way: 1, life: .34, thick: .2, ...HOT });
      for (let i = 0; i < 9; i++) { const v = i / 4 - 1, a = Math.PI / 2 - v * 1.15, D = spot([0, 0, 0], CARD, Math.cos(a), Math.sin(a)), len = (i % 2 ? 190 : 310) * (1 - .3 * Math.abs(v)); env.shing(x + D[0] * len * .9, y + D[1] * len * .9, 8 + D[2] * len * .9, D[0], D[1], { len, dz: D[2], wide: i % 2 ? 15 : 25, life: .32, star: 0, wait: Math.abs(v) * .03, ...(i % 2 ? LILAC : HOT) }); }
      env.star(x, y, 34, 150, .26, 0, 0, LIT); env.slivers(x, y, 30, 16, { speed: 760, ...HOT }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + g(-.2, .2), c = Math.cos(a), s = Math.sin(a); if (i % 2) env.billow(x + c * 70, y + s * 70, 150, .7, c, s, .02, DUST); else env.tuft(x + c * 60, y + s * 60, 130, .55, c, s, 0, DUST); } } } };

/* ==================== 5. like Servo: hard light. Straight shards, a white hot middle, a real glow, gone at once ==================== */
const HOTINK = { cInk: INK, cNavy: '#0a2570', cDeep: '#0a50c8', cBlue: '#1a7cff', cCyan: '#1fd6f4', cPale: '#c4f6ff', cWhite: '#ffffff' };
const arts = {}, art = k => arts[k] ||= { ...ServoShot[k], name: 'Style test ' + k, inks: HOTINK };
/* his own impact: what goes through somebody leaves by their back */
const pierced = (q, t, size, a = 0, wait = 0) => { const T1 = t - wait, S = window.ServoShot; if (T1 < 0 || T1 >= S.HITLIFE) return; const c = Math.cos(a), s = Math.sin(a), dx = q.dx * c - q.dy * s, dy = q.dx * s + q.dy * c, f = n => [q.E[0] + dx * n * size, q.E[1] + dy * n * size, q.E[2]]; env.VX.drawing(art('hit'), f(-S.HB), f(S.HF), 'h', S.buildHit, { uAge: T1, uSeed: q.seed % 60 + a, uR: 22, uSize: size, ...S.HITTIME.read(T1) }, .8); };
const kite = (x, y, a, len, w, p = .3) => { const c = Math.cos(a), s = Math.sin(a); return [0, p, 1].map(f => [x + c * len * f, y + s * len * f, f === p ? w : 0, f === p ? w : 0]).flatMap((v, i, l) => i < 2 ? [v, ...[.33, .66].map(g => v.map((n, j) => mix(n, l[i + 1][j], g)))] : [v]); };
const shards = (q, C, b, t, n, v, wide = Math.PI, a0 = 0, size = 1) => { const g = dice(q.seed + 21); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), die = g(.16, .36), k = t / die, go = v * g(.45, 1.1) * (1 - Math.exp(-8 * t)) / 8, len = g(30, 62) * size, w = g(5, 9) * size; if (k >= 1) continue; hot(C, b, kite(Math.cos(a) * (16 + go), Math.sin(a) * (16 + go), a, len * (1.1 - .5 * k), w * (1 - k * k), .68)); } };
/* a ring of pressure, broken into pieces */
const broken = (q, C, b, r, w, n, open, seed = 0) => { const g = dice(q.seed + seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + g(-.15, .15); hot(C, b, arc(0, 0, r, a, a + TAU / n * open * g(.6, 1), w, .5, 9), { white: .5 }); } };
const laser = {
  bolt: {
    charge(q, k) { const f = n => [q.C[0] + n, q.C[1], q.C[2]], H = K.hot; env.VX.drawing(art('gather'), f(-106), f(94), 'g', ServoShot.buildGather, { uTime: env.NOW, uK: k, uN: 6, uTilt: 1, uMid: 106 }, .8); H.round(0, q.C, CARD, 40 + 70 * k, '#1a7cff', .7 * k, GLOW); if (k > .6) broken(q, q.C, CARD, mix(64, 34, (k - .6) / .4), 5, 3, .5); },
    fly(q, t) { const H = K.hot, long = Math.min(1, .3 + t * 5), s = Math.floor(env.NOW * 30), g = dice(q.seed + s); H.beam(0, q.C, q.b, -270 * long, 34, 62, '#1450ff', .75); H.round(0, q.C, CARD, 105, '#22d3f0', .5, GLOW);
      for (const [y, len, w] of [[15, 125, 11], [-15, 140, 11], [25, 70, 7], [-25, 78, 7]]) hot(q.C, q.b, kite(10, y, Math.PI - y * .004, len * long * g(.8, 1.2), w, .16), { lead: 0 }); hot(q.C, q.b, kite(44, 0, Math.PI, 235 * long, 29, .2), { white: .62, lead: 0 });
      for (let i = 1; i < 5; i++) { const a = t - i * .055; if (a < 0) break; const d = dice(q.seed + i + Math.floor(t * 18)), k = i / 5; hot(spot(q.C, q.b, -i * 62 - 30, d(-30, 30)), q.b, kite(0, 0, Math.PI, 48 * (1 - k * .5), 5 * (1 - k)), { white: .4 }); }
      const S = turned(q.b, 0), e = (t * 7) % 1; broken({ seed: Math.floor(t * 7) }, spot(q.C, q.b, -30 - 60 * e, 0), { u: S.u.map(v => v * .36), v: S.v }, 38 + 34 * e, 5 * (1 - e), 5, .6); },
    burst(q, t) { const H = K.hot, h = Math.max(0, 1 - t / .12); H.round(0, q.E, CARD, 250, '#1450ff', .9 * h, GLOW); if (h) { for (let i = 0; i < 8; i++) { const g = dice(q.seed + i); hot(q.E, CARD, kite(0, 0, i / 8 * TAU + g(-.2, .2), (i % 2 ? 105 : 190) * g(.85, 1.15) * h ** .4, 20 * h ** .5, .14), { white: .7, lead: 0 }); } H.round(5, q.E, CARD, 36 * h, CORE, 1); } pierced(q, t, 1.25); shards(q, q.E, CARD, t, 18, 1500); const k = t / .28; if (k < 1) broken(q, q.E, CARD, 60 + 120 * out(k), 13 * (1 - k), 6, .75, 4); } },
  shot: {
    charge(q, k) { K.hot.round(0, q.C, CARD, 70, '#1a7cff', .8 * k, GLOW); for (const [a, l] of [[0, 62], [2.4, 30], [-2.4, 30]]) hot(q.C, q.b, kite(0, 0, a, l * k, 9 * k, .2)); },
    fly(q, t) { const H = K.hot, long = Math.min(1, .25 + t * 7), g = dice(q.seed + Math.floor(env.NOW * 30)); H.beam(0, q.C, q.b, -330 * long, 30, 40, '#1450ff', .8); H.round(0, q.C, CARD, 62, '#22d3f0', .5, GLOW); hot(q.C, q.b, kite(40, 0, Math.PI, 330 * long, 16, .13), { white: .66, lead: 0 }); for (const y of [-13, 13]) hot(q.C, q.b, kite(-22, y, Math.PI, 110 * long * g(.8, 1.2), 5, .2), { white: .4, lead: 0 }); if (t < .06) for (const a of [.7, -.7]) hot([q.x + q.dx * 60, q.y + q.dy * 60, T.z], q.b, kite(0, 0, a, 80, 11 * (1 - t / .06), .2)); },
    burst(q, t) { const h = Math.max(0, 1 - t / .1); K.hot.round(0, q.E, CARD, 150, '#1450ff', .9 * h, GLOW); pierced(q, t, 1.05); shards(q, q.E, q.b, t, 9, 1500, .55); const k = t / .2; if (k < 1) broken(q, spot(q.E, q.b, 20 + 60 * k, 0), { u: q.b.u.map(v => v * .36), v: q.b.v }, 34 + 50 * out(k), 8 * (1 - k), 5, .7); } },
  slam: {
    swing(q, k) { const a1 = mix(2.6, -.35, k), H = K.hot; for (const [r, w, d, l] of [[150, 30, 0, 1.7], [188, 9, .3, .9], [112, 9, .25, 1.1]]) hot(q.S, q.b, arc(0, 0, r, a1 + d + l, a1 + d, w, .85, 24), { white: .55, lead: .8 }); H.round(0, spot(q.S, q.b, Math.cos(a1) * 150, Math.sin(a1) * 150), CARD, 120, '#22d3f0', .7, GLOW); },
    hit(q, t) { const H = K.hot, C = [q.ix, q.iy - 6, 6], h = Math.max(0, 1 - t / .2), g = dice(q.seed + 2); cracks(q, t); const warm = clamp(1 - t / .5, 0, 1); K.low.round(5, [q.ix, q.iy, 6], GROUND, T.area * 1.2, LIT, .6 * warm, GLOW); H.round(0, [q.ix, q.iy, 50], CARD, 330, '#1450ff', .9 * h, GLOW);
      if (h) for (let i = 0; i < 9; i++) { const y = i / 4 - 1; hot(C, CARD, kite(y * 34, 0, Math.PI / 2 - y * 1.12, (i % 2 ? 140 : 270) * (1 - .3 * Math.abs(y)) * g(.9, 1.1) * Math.min(1, .55 + t * 9), 25 * h ** .7, .12), { white: .66, lead: 0 }); }
      const k = t / .36; if (k < 1) { broken(q, [q.ix, q.iy, 8], GROUND, T.area * (.3 + .72 * out(k, 2.5)), 20 * (1 - k), 9, .8); broken(q, [q.ix, q.iy, 8], GROUND, T.area * .8 * out(k, 2), 8 * (1 - k), 6, .6, 7); }
      if (t < .4) { const n = 16, d = dice(q.seed + 31); for (let i = 0; i < n; i++) { const a = d(.25, Math.PI - .25), die = d(.2, .4), m = t / die, go = d(700, 1700) * (1 - Math.exp(-7 * t)) / 7; if (m < 1) hot(C, CARD, kite(Math.cos(a) * (30 + go), Math.sin(a) * (20 + go), a, d(34, 66), 8 * (1 - m * m), .68)); } }
      rocks(q, t, 6, (P, b, z) => { K.air.strip(2, P, b, stone(z), INK, 1, 3); K.air.strip(3, P, b, stone(z), '#26345e'); }); } } };

/* ==================== 2. Arcane, made in code: a new drawing 12 times a second ==================== */
const held = (t, n = 12) => Math.floor(t * n + 1e-6);
/* one flat shape with paler leaves inside, no outline */
const flat = (B, C, b, pts, { lead = .3, heat = 1, alpha = 1 } = {}) => { B.strip(3, C, b, pts, DEEP, alpha); if (heat > .15) B.strip(4, C, b, inside(pts, .7, .14, lead), LIT, alpha); if (heat > .5) B.strip(5, C, b, inside(pts, .42, .34, lead), CORE, alpha); };
/* light behind a shape. It never blurs the shape itself */
const behind = (C, r, a) => K.air.round(0, C, CARD, r, DEEP, a, GLOW, .2);
/* a strand of lightning through these spots: thick at one or two bends, a hair between them */
function strand(C, b, spots, w, seed, alpha = 1) { const g = dice(seed), P = [], n = spots.length - 1, fat = 1 + Math.floor(g(0, n - 1.01)); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const f = j / 5, [x0, y0] = spots[i], [x1, y1] = spots[i + 1], at = i + f, near = Math.max(0, 1 - Math.abs(at - fat) / 1.1), k = j ? g(-3, 3) : 0; P.push([mix(x0, x1, f) + k, mix(y0, y1, f) + k, .9 + w * near ** 1.5, .9 + w * .5 * near ** 1.5]); } P.push([...spots[n], .2, .2]);
  K.air.round(0, spot(C, b, ...spots[fat]), CARD, 62, DEEP, .5 * alpha, GLOW, .2); K.top.strip(2, C, b, P.map(p => [p[0], p[1], p[2] + 2.2, p[3] + 2.2]), LIT, alpha); K.top.strip(5, C, b, P, CORE, alpha); }
/* a huge splinter thrown out of the ground: narrow at the bottom, widest halfway, with a torn step on each side, and one sharp tip. k: 0 it stands, later it lets go of the ground and thins out */
function shard(B, L, C, a, len, w, k, color, g) { const go = Math.max(0, k - .25) / .75, thin = (1 - go) ** .8, x = Math.cos(a), y = Math.sin(a), m = g(-.05, .05), P = [[0, .3, .3], [.28, .72, .62], [.45 + m, 1, .8], [.462 + m, .6, .82], [.62, .46, .7], [.632, .46, .34], [.8, .24, .18], [1, 0, 0]]; B.strip(L, C, CARD, P.map(([f, l, r]) => { const d = len * (go * .75 + f * (1 - go * .45) + .02) * (1 + .12 * k); return [x * d, y * d, w * l * thin, w * r * thin]; }), color); }
/* one tongue of the white core: fat at the bottom, a bump and then a point */
const torn = (a, x, len, w) => [[0, .9, .9], [.2, 1, 1], [.38, .8, .72], [.5, .42, .5], [.75, .2, .22], [1, 0, 0]].map(([f, l, r]) => [x + Math.cos(a) * len * f, Math.sin(a) * len * f, w * l, w * r]);
/* dust: big calm domes with a flat bottom, a few paler on their upper side, rolling out to the sides. The near ones lie in front of the shards */
function domes(q, t) { const g = dice(q.seed + 17), k = held(t) / 12 / 1.05; if (k >= 1) return; const dome = (B, L, P, r, x0, y0, m, c) => B.strip(L, P, CARD, Array.from({ length: 17 }, (_, i) => { const v = i / 8 - 1; return [x0 * r + v * r * m, y0 * r, r * m * Math.sqrt(Math.max(0, 1 - v * v)) * .92 + .01, .01]; }), c);
  for (const [a, m] of [[2.75, .8], [.4, .85], [1.95, .55], [1.2, .5], [3.5, 1], [-.35, 1.05], [4.15, .72], [-1, .76]]) { const front = Math.sin(a) < 0, B = front ? K.top : K.air, L = front ? 5 : 1, d = mix(82, 205, out(k + .1, 2.2)) * g(.9, 1.1), r = 50 * m * (1 - k) ** .6 * Math.min(1, .6 + k * 5), P = [q.ix + Math.cos(a) * d, q.iy + Math.sin(a) * d, 4], w = Math.cos(a) < 0 ? -1 : 1;
    dome(B, L, P, r, 0, 0, 1, '#a3aeea'); dome(B, L, P, r, .95 * w, 0, .6, '#a3aeea'); dome(B, L + 1, P, r, .07 * w, 0, .88, '#7480cb'); dome(B, L + 1, P, r, 1 * w, 0, .5, '#7480cb'); } }
const cel = {
  bolt: {
    charge(q, k) { const s = held(q.t), g = dice(q.seed + s), n = 2 + (k > .5); behind(q.C, 60 + 90 * k, .75 * k); for (let i = 0; i < n; i++) { const a = i / n * TAU + g(-.6, .6), r = mix(130, 85, k); strand(q.C, CARD, [1, .72, .5, .2].map((f, j) => { const t = a + j * .55 * (i % 2 ? 1 : -1); return [Math.cos(t) * r * f, Math.sin(t) * r * f]; }), 3 + 7 * k, q.seed + s + i); } K.flame.put(0, q.C, CARD, 62 * k, 62 * k, q.seed + s * 1.7, .12, { heat: 1.4 }); K.top.round(6, q.C, CARD, 20 * k, CORE); },
    fly(q, t) { const s = held(t), F = K.flame, long = Math.min(1, .35 + t * 3.5), w = 150 * long, g = dice(q.seed + s), at = d => spot(q.C, q.b, d, 0); behind(q.C, 130, .8); K.air.beam(0, q.C, q.b, -250 * long, 10, 62, DEEP, .6, .25);
      F.put(2, at(24 - w * 1.12), q.b, w * 1.12, 84, q.seed + 5, (s - 2) * .19 % 1, { ghost: 1, alpha: .5 }); F.put(2, at(36 - w), q.b, w, 66, q.seed, s * .19 % 1); K.top.round(6, at(4), CARD, 23, CORE);
      for (const m of [1, -1]) { if ((s + (m > 0)) % 3 === 0) continue; strand(q.C, q.b, [[8, 24 * m], [-45, g(38, 60) * m], [-85, g(8, 30) * m], [-140 * long, g(30, 62) * m], [-200 * long, g(5, 40) * m]], 7, q.seed + s + m); } },
    burst(q, t) { const s = held(t, 14), k = s / 8.5, h = Math.max(0, 1 - t / .3); behind(q.E, 270, .95 * h); if (k < 1) { K.flame.put(0, q.E, CARD, 215, 215, q.seed + 4, Math.max(0, k - .08), { ghost: 1, alpha: .5 * (1 - k * .5) }); K.flame.put(0, q.E, CARD, 185, 185, q.seed, k, { heat: s < 1 ? 2.2 : 1.1 }); }
      if (s < 2) for (const [a, l, w] of [[.5, 250, 10], [2.3, 190, 8], [3.6, 225, 9], [5.3, 160, 7]]) flat(K.top, q.E, CARD, kite(0, 0, a + q.seed, l * (s ? 1 : .7), w, .12), { lead: 0 }); else if (s < 5) for (let i = 0; i < 3; i++) { const g = dice(q.seed + s + i), a = i * 2.1 + q.seed; strand(q.E, CARD, [60, 105, 140, 190].map(r => { const t = a + g(-.3, .3); return [Math.cos(t) * r, Math.sin(t) * r]; }), 6, q.seed + s + i); }
      if (k < 1) K.street.put(4, [q.ex, q.ey, 5], GROUND, 60 + 120 * out(k + .15), 60 + 120 * out(k + .15), q.seed, k); } },
  shot: {
    charge(q, k) { behind(q.C, 70, .8 * k); for (const [a, l] of [[.2, 58], [1.9, 34], [3.6, 46], [5, 26]]) flat(K.top, q.C, q.b, kite(0, 0, a, l * k, 8, .15), { lead: 0 }); },
    fly(q, t) { const B = K.top, s = held(t, 20), len = Math.min(290, 70 + t * T.shotV), g = dice(q.seed + s); behind(spot(q.C, q.b, -20, 0), 95, .8); K.air.beam(0, q.C, q.b, -len * 1.15, 26, 44, DEEP, .8, .25);
      /* the ribbon round it: see through, wide where it turns to us and a thread where it is on edge */
      const P = line(f => [-14 - f * len * .92, 17 * Math.sin(f * 8 - s * .9)], f => .8 + 8.5 * Math.abs(Math.cos(f * 8 - s * .9)) * (1 - f * .5), 26); K.air.strip(4, q.C, q.b, P, LIT, .55);
      for (const [x, y, a, l, w] of [[6, 5, .16, 118, 11], [10, -5, -.1, 92, 10], [-4, 9, .42, 58, 7], [0, -9, -.34, 70, 7]]) flat(B, q.C, q.b, kite(x, y, Math.PI - a, l * Math.min(1, len / 150) * g(.88, 1.12), w, .22), { lead: 0, heat: .4 });
      B.strip(5, q.C, q.b, kite(36, 0, Math.PI, len, 10.5, .09), CORE); },
    burst(q, t) { const s = held(t, 16), k = s / 6.5, h = Math.max(0, 1 - t / .2), g = dice(q.seed); behind(q.E, 170, .9 * h); if (k >= 1) return; const back = { u: q.b.u.map(v => -v), v: q.b.v }, go = 70 * out(k, 2);
      if (s < 1) for (const [a, l] of [[0, 230], [1.5, 105], [-1.65, 75]]) flat(K.top, q.E, q.b, kite(-8, 0, a, l, 13, .1), { lead: 0 });
      K.flame.put(2, spot(q.E, q.b, 85 + go, 0), back, 125, 100, q.seed + 3, .3, { ghost: 1, alpha: .45 * (1 - k) }); 
      for (const [a, l, w, bend] of [[.12, 215, 19, .35], [-.42, 165, 15, -.6], [.66, 125, 11, .9], [-1, 95, 8, -1.1]]) flat(K.top, q.E, q.b, line(f => { const t = a + bend * f * .6; return [Math.cos(t) * (go + l * f), Math.sin(t) * (go + l * f)]; }, f => w * (1 - k) ** .7 * leaf(f, .55)), { lead: .6, heat: 1.25 - k * 1.2 });
      if (s < 4) K.top.strip(4, q.E, q.b, arc(34, 4, 62 + 26 * k, Math.PI - .7, Math.PI + 1.15, 8 * (1 - k), .4), LIT); } },
  slam: {
    swing(q, k) { const s = Math.min(3, Math.floor(k * 4)), a = [2.1, 1.35, .5, -.25][s], P = turned(q.b, a); behind(spot(q.S, q.b, Math.cos(a) * 130, Math.sin(a) * 130), 150, .8); K.flame.put(3, q.S, turned(q.b, a + .4), 205, 205, q.seed + 2, 0, { ghost: 1, alpha: .5 }); K.flame.put(3, q.S, P, 190, 190, q.seed, 0, { heat: 1.15 }); },
    /* after Cameron's two pictures: a few huge torn shards standing in a fan, one tall and one short next to each other, a white hot core low down, dark rocks against it, and calm round dust with a flat bottom at the sides */
    hit(q, t) { const s = held(t), k = s / 9, C = [q.ix, q.iy - 8, 4], h = Math.max(0, 1 - t / .32), B = K.top, g = dice(q.seed), flip = q.seed % 1 > .5 ? -1 : 1; cracks(q, t, { heat: .9 }); behind([q.ix, q.iy, 60], 340, .95 * h);
      const r = T.area * [.55, .8, .93, 1, 1.03, 1.05, 1.06][s]; if (r) K.street.put(4, [q.ix, q.iy, 6], GROUND, r, r, q.seed, s / 7, { heat: 1.3 });
      /* the dark cloud behind, then the shards: [how far they lean, how long, how wide, color] */
      if (s < 7) for (const [x, z, m] of [[-34, 70, 44], [26, 92, 50], [-6, 128, 40], [56, 50, 36], [-66, 42, 32]]) B.round(0, spot(C, CARD, x * (1 + k * .5), z * (.55 + .6 * out(k + .12, 2))), CARD, m * (s < 2 ? .75 + s * .2 : 1 - .11 * (s - 2)), '#2340ad');
      if (k < 1) for (const [a, len, w, L, c] of [[.42, 330, 40, 1, DEEP], [-.34, 265, 34, 1, '#2a6fe8'], [-.02, 205, 20, 1, DEEP], [-.62, 185, 21, 2, LIT], [.78, 225, 20, 2, LIT], [-1.08, 170, 11, 2, LIT], [1.16, 140, 10, 1, '#2a6fe8']]) shard(B, L, C, Math.PI / 2 - a * flip + g(-.05, .05), len * g(.92, 1.08) * (s ? 1 : .62), w, k, c, g);
      if (s < 6) { const m = [1.25, 1.15, 1, .8, .55, .3][s]; for (const [x, l, w] of [[0, 150, 17], [-20, 78, 16], [22, 66, 15], [-40, 40, 13], [42, 34, 12]]) { B.strip(3, C, CARD, torn(Math.PI / 2 - x * .009, x * m, l * m * 1.25, w * m * 1.45), LIT); B.strip(4, C, CARD, torn(Math.PI / 2 - x * .008, x * m, l * m, w * m), '#fffdf2'); } }
      /* darts shot far out, white and light blue */
      if (s > 0 && s < 7) for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + g(-1.15, 1.15), d = g(120, 190) + 190 * out(k, 2); B.strip(5, C, CARD, kite(Math.cos(a) * d, Math.sin(a) * d, a, g(22, 46) * (1 - k * .6), g(3, 5.5) * (1 - k), .7), i % 3 ? LIT : '#fffdf2'); }
      rocks(q, held(t, 16) / 16, 7, (P, b, z) => { z *= 1.25; B.strip(5, P, b, stone(z), '#141b3f'); B.strip(6, P, b, stone(z * .58).map(p => [p[0] + z * .22, p[1] + z * .2, p[2], p[3]]), '#27477f'); });
      domes(q, t); } } };

/* ==================== 1. Arcane, drawn frames ==================== */
/* how long each frame of a hit stays, in seconds: the flash is short, the big shapes stay, the rest runs out */
const HOLD = { burst: [.035, .06, .05, .055, .06, .06, .055, .05, .045, .045, .04, .04, .035, .035, .03, .03], hit: [.025, .05, .04, .045, .05, .045, .04, .04, .035, .035, .035, .035, .03, .03, .025, .025] };
/* the spot of each frame of the hit that lies on the target */
const HITX = [157, 75, 55, 52, ...Array(12).fill(50)].map(v => v / 320);
const frameAt = (t, holds) => { for (let i = 0; i < holds.length; i++) if ((t -= holds[i]) < 0) return i; return -1; };
/* a frame with its glow, and one before it as a dark ghost */
const shown = (k, i, C, b, w, ax, ay, before = -1, ghostAt = C, big = 1.1) => { const F = K.film; F.frame(k, i, SOFT, C, b, w, ax, ay, .9); if (before >= 0) F.frame(k, before, GHOSTED, ghostAt, b, w * big, ax, ay, .42); F.frame(k, i, FRAME, C, b, w, ax, ay); };
/* small leaves thrown off */
const slivers = (q, C, b, t, n, wide, v) => { const g = dice(q.seed + 41); for (let i = 0; i < n; i++) { const a = g(-wide, wide), k = t / g(.22, .5), go = g(.5, 1) * v * (1 - Math.exp(-6 * t)) / 6, len = g(16, 36), c = [DEEP, LIT, CORE][Math.floor(g(0, 2.99))]; if (k < 1) K.top.strip(3, C, b, kite(Math.cos(a) * (36 + go), Math.sin(a) * (36 + go), a, len * (1 - k * .5), 4.2 * (1 - k * k), .55), c); } };
const drawn = {
  bolt: {
    charge(q, k) { const i = Math.min(7, Math.floor(k * 8)); shown('bolt', i, q.C, CARD, 205, .5, .5, i - 1, q.C, 1.15); },
    fly(q, t) { const i = Math.floor(t * 14) % 8, F = K.film, AX = 220 / 320; for (let j = 3; j > 0; j--) if (t * T.boltV > j * 48) F.frame('bolt', 8 + (i + 8 - j) % 8, GHOSTED, spot(q.C, q.b, -j * 48, 0), q.b, 205 - j * 22, AX, .5, .5 - j * .1);
      for (let j = 1; j < 9; j++) { const n = Math.floor(t * T.boltV / 45) - j, a = j / 9; if (n < 0) break; const g = dice(q.seed + n), at = spot([q.x + q.dx * (30 + n * 45), q.y + q.dy * (30 + n * 45), T.z], q.b, 0, g(-40, 40)); K.top.strip(3, at, q.b, kite(0, 0, Math.PI + g(-.25, .25), g(18, 38) * (1 - a), 4.5 * (1 - a), .45), n % 3 ? DEEP : LIT); } shown('bolt', 8 + i, q.C, q.b, 205, AX, .5); },
    burst(q, t) { const i = frameAt(t, HOLD.burst), w = 340 + 45 * out(t / .5); if (i >= 0) shown('burst', i, q.E, CARD, w, .5, .5, i > 1 ? i - 1 : -1, q.E, 1.12); slivers(q, q.E, CARD, t, 18, Math.PI, 1400); } },
  shot: {
    charge(q, k) { const i = k < .5 ? 0 : 1; shown('burst', i, q.C, CARD, 85 + i * 25, .5, .5); },
    fly(q, t) { const i = Math.floor(t * 20) % 8, w = Math.min(310, 110 + t * T.shotV), AX = 585 / 640, AY = 178 / 320; shown('shot', i, q.C, q.b, w, AX, AY, t * T.shotV > 130 ? (i + 5) % 8 : -1, spot(q.C, q.b, -80, 0), .92); },
    burst(q, t) { const i = frameAt(t, HOLD.hit), C = spot(q.E, q.b, i > 1 ? 40 * out(t / .4) : 0, 0); if (i >= 0) shown('hit', i, C, q.b, 310, HITX[i], i > 3 ? 166 / 320 : .5, i > 2 ? i - 1 : -1, spot(C, q.b, -12, 0), 1.06); slivers(q, q.E, q.b, t, 9, .55, 1800); } },
  slam: cel.slam };

const DRAW = { drawn, cel, water: wet, steel, laser };

/* ---------- when what happens ---------- */
let casts = [], idle = 9, asleep = true;
function styleCast(o) { if (!kit() || !DRAW[o.style]) return; const l = Math.hypot(o.dx, o.dy) || 1, dx = o.dx / l, dy = o.dy / l, x = o.x, y = o.y, far = o.far || 470, done = new Set(); casts.push({ kind: o.kind, style: o.style, x, y, dx, dy, t: 0, seed: rand(0, 90), dist: Math.max(40, far - 80), b: along(dx, dy), once: k => !done.has(k) && !!done.add(k), ex: x + dx * (far - 20), ey: y + dy * (far - 20), E: [x + dx * (far - 20), y + dy * (far - 20), T.z], ix: x + dx * T.reach, iy: y + dy * T.reach, S: [x + dx * 78, y + dy * 78, 70], C: null }); if (casts.length > 40) casts.shift(); }
function step(q, dt) {
  q.t += dt; const own = DRAW[q.style][q.kind], flat = q.style === 'drawn' || q.style === 'cel', low = f => (...a) => { const over = K; if (flat) K = K.under; f(...a); K = over; }, D = { fly: own.fly, swing: own.swing, charge: low(own.charge), burst: low(own.burst), hit: low(own.hit) }, t = q.t, at = d => [q.x + q.dx * d, q.y + q.dy * d, T.z];
  if (q.kind === 'slam') { const s = t - (T.wind - T.swing), h = t - T.wind; if (h < 0) danger(q, clamp(t / T.wind, 0, 1)); else danger(q, 1, 1 - h / .12); if (s >= 0 && s < T.swing + .04) { D.swing(q, clamp(s / T.swing, 0, .999)); light(q.S[0], q.S[1], 120, 260, .8); } if (h >= 0) { D.hit(q, h); light(q.ix, q.iy, 60, 460, 3 * clamp(1 - h / .4, 0, 1) ** 1.5); } return h < T.stay; }
  const before = q.kind === 'bolt' ? T.charge : T.draw, v = q.kind === 'bolt' ? T.boltV : T.shotV, f = t - before, land = q.dist / v, big = q.kind === 'bolt' ? 1 : .65;
  if (f < 0) { q.C = at(60); D.charge(q, clamp(t / before, 0, 1)); light(...q.C, 220 * big, 1.1 * t / before); return true; }
  if (f < land) { q.C = at(60 + f * v); D.fly(q, f); light(...q.C, 290 * big, 1.2); return true; }
  if (q.style === 'steel' && q.once('last')) D.fly(q, land); D.burst(q, f - land); light(...q.E, 420 * big, 2.6 * clamp(1 - (f - land) / .3, 0, 1) ** 1.5); return f - land < T.burst + .1; }
const done = () => { for (const k of ['low', 'street', 'air', 'flame', 'film', 'top']) K[k].done(); for (const m of K.under.all) m.done(); };
function stylesStep(dt, items) { if (!K) return; if (casts.length) idle = 0; else if ((idle += dt) > 1.5) { if (!asleep) { asleep = true; done(); K.layer.on = K.hot.done(); K.wet.netsStep(dt); } return; } asleep = false;
  casts = casts.filter(q => step(q, dt)); done(); K.layer.on = K.hot.done(); K.wet.netsStep(dt); for (const model of K.models) items.push({ model }); }
/* seconds from the start until the last of it is gone, for the Workshop */
const styleLasts = { bolt: 2.1, shot: 1.3, slam: 2.6 };
const stylesClear = () => { casts = []; if (K) K.wet.netsClear(); };
env.wipe.push(stylesClear);
return { styleTest: { STYLES, KINDS, cast: styleCast, clear: stylesClear, lasts: styleLasts, get busy() { return casts.length; } }, stylesStep }; };
