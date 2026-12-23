'use strict';
/* The style test: plain effects that belong to nobody, each drawn in five styles, to pick one look for every effect in the game. The Workshop shows it (/?effects=styles).
     effects   (each works in every direction: what flies faces the camera along its way, what covers ground lies level, what stands up is the same from all sides)
               bolt   a ball of energy: it charges in the hand, flies with a trail and bursts
               shot   a slim, clean, fast shot of magic
               slam   a heavy overhead swing: a danger area, the swing, a shockwave, cracks and dust
               sweep  a wide melee slash, in red and orange. Only styles 2 and 5 have it
               zone   a glob thrown at a spot, that leaves dangerous ground, in poison green. Only styles 2 and 5
     styles    1 drawn    out: frames drawn by an image AI. Cameron turned them down. The others keep their numbers
               2 cel      Arcane, made in code: flat shapes with no outline, eaten by round holes, a dark ghost and a glow behind (paint() below)
               3 water    thick shiny ropes and rings, like Snorkel's R (the real thing from nets.js in other colors)
               4 steel    shings, cuts, splinters and dust, like Ike (the real thing from blades.js)
               5 laser    white hot straight shards with a glow, like Servo without his W (his own hit and gathering light from servo-shot.js, and shards made here)
   An effect has the same colors in every style (PALETTE), and all have the same times, sizes and reach, so only the style is different. Every effect is made of layers: something before it, the thing itself, its trail, the hit, small pieces, light on the street, and what stays behind.
     styleCast({ kind, style, x, y, dx, dy, far })   once. x, y: who does it, far: how far away the target stands
     stylesStep(dt, items)                           world.js, once a picture. Costs nothing while nothing plays, and loads nothing before the first one
   Drawing only, on the game's clock */
(window.Effects ||= {}).styles = env => {
const { R, PITCH, clamp, hex } = env, THREE = R.three, TAU = Math.PI * 2, RAD = Math.PI / 180;
const STYLES = [['drawn', 'Arcane, drawn frames', 'out'], ['cel', 'Arcane, made in code'], ['water', "Like Snorkel's R"], ['steel', 'Like Ike'], ['laser', 'Like Servo']];
const KINDS = [['bolt', 'Energy bolt'], ['shot', 'Magic shot'], ['slam', 'Hammer slam'], ['sweep', 'Sweeping slash'], ['zone', 'Poison zone']];
/* the colors, dark to bright. An effect has one set, the same in every style. shade: the big calm shapes, H1 to H4: the rims, the light middle, the beam and the halo of style 5 */
const PALETTE = {
  blue: { INK: '#0b1230', DEEP: '#2f5bff', LIT: '#4fe3ff', CORE: '#fff8d2', MID: '#2a6fe8', DARK: '#2340ad', GHOST: '#12245c', H1: '#1b5cff', H2: '#22d3f0', H3: '#1450ff', H4: '#1a7cff' },
  ember: { INK: '#2b0a10', DEEP: '#ea3518', LIT: '#ff9d2b', CORE: '#fff4c2', MID: '#f2601c', DARK: '#a51d1c', GHOST: '#4b1119', H1: '#ff3710', H2: '#ffa826', H3: '#ff3206', H4: '#ff5c1c' },
  venom: { INK: '#0a2212', DEEP: '#1c9c3e', LIT: '#8fe83c', CORE: '#f4ffc4', MID: '#35b93c', DARK: '#12602f', GHOST: '#0f3a20', H1: '#12b03c', H2: '#8af23c', H3: '#0cae30', H4: '#38d648' } };
const COLORS = Object.keys(PALETTE), OF = { sweep: 'ember', zone: 'venom' }, DUST = '#a9a097';
let INK, DEEP, LIT, CORE, MID, DARK, GHOST, H1, H2, H3, H4, NTH = 0;
const colors = k => { NTH = COLORS.indexOf(k); ({ INK, DEEP, LIT, CORE, MID, DARK, GHOST, H1, H2, H3, H4 } = PALETTE[k]); }; colors('blue');
/* the same for every style, in seconds and units */
const T = { charge: .5, boltV: 1000, burst: .75, draw: .12, shotV: 2000, hit: .5, wind: .5, swing: .2, cut: .16, lob: .34, zone: 2.5, reach: 230, area: 200, slash: 240, stay: 2.4, z: 95 };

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
  else if (form < 3.5) { float a = mod(atan(p.y, p.x) + 0.35, 6.28318), f = 1.0 - a / max(0.05, (form - 3.0) * 10.0), w = 0.44 * pow(max(0.0, f), 0.6) * (1.0 - 0.45 * age); a -= 0.12 * sin(rho * 21.0); edge = min(min(0.96 - rho, rho - 0.96 + w * (0.72 + 0.4 * tongue(a * 2.2 + rho * 2.0, 40.0, 1.0))), a * rho); q = vec2(a * 2.3, (0.96 - rho) * 4.5 + 3.0); big = mix(0.8, -0.35, smoothstep(0.0, 0.5, f)) + age * 1.15; hot = f * 1.35 - 0.35 - 1.4 * (0.96 - rho) - age * 0.7; }
  else if (form > 4.5) { edge = 0.985 - rho; vec2 m = p + 0.05 * vec2(sin(p.y * 9.0 + age * 1.7), cos(p.x * 8.0 - age * 1.3)); q = m * 2.1 + 20.0 + vec2(age * 0.22, -age * 0.16); n = 40.0; big = 0.5; hot = 0.0; }
  else { float a = atan(p.y, p.x) / 6.28318 + 0.5; n = 11.0; float side = 0.5 + 0.5 * cos(a * 6.28318 + seed), w = (0.13 + 0.3 * side) * (1.0 - 0.75 * age); edge = min(0.97 - rho, rho - 0.97 + w * (0.4 + 0.8 * tongue(a * 11.0 + (0.97 - rho) * 3.0, 11.0, 1.2))); q = vec2(a * 11.0, (0.97 - rho) * 4.0 + 3.0); big = mix(-0.3, 0.95, pow(age, 0.6)); hot = 0.35 + 0.5 * side - age * 1.2 - (0.97 - rho); }
  float d = holes(q, n, big), pool = step(4.5, form), a = smoothstep(0.0, px * 1.5, edge) * max(pool, smoothstep(0.0, px * 6.0, d)) * vH.y; if (a < 0.004) discard;
  /* the paler tones: slim leaves along the way it moves, more of them the hotter it is */
  float leaf = form > 2.5 && form < 3.5 ? 0.34 * sin(q.y * 5.5 + 0.9 * sin(q.x * 1.3 + seed)) : sin(q.x * 6.28318 + 1.6 * sin(q.y * 2.6 + seed)) * 0.24 + 0.2 * sin(q.y * 2.1 + q.x + seed), heat = hot * vH.w + leaf + 0.22 * min(d, 0.5), k = px * 5.0;
  float which = floor(vH.z * 0.5 + 0.1); vec3 cDeep = which < 0.5 ? DEEP0 : which < 1.5 ? DEEP1 : DEEP2, cLit = which < 0.5 ? LIT0 : which < 1.5 ? LIT1 : LIT2, cCore = which < 0.5 ? CORE0 : which < 1.5 ? CORE1 : CORE2, cGhost = which < 0.5 ? GHOST0 : which < 1.5 ? GHOST1 : GHOST2;
  /* a pool: calm and dark, so people stand out on it, with pale skins round slow holes and a bright rim */
  if (pool > 0.5) { float skin = smoothstep(0.075, 0.045, abs(d - 0.03)) * step(0.1, edge), rim = smoothstep(0.075, 0.06, edge); vec3 c = mix(mix(cGhost, cDeep, 0.3 + 0.22 * step(d, 0.03)), cLit, max(rim, 0.42 * skin)); a *= mix(0.66, 1.0, rim); gl_FragColor = vec4(c * a, a); return; }
  vec3 c = mix(mix(cDeep, cLit, smoothstep(0.42, 0.42 + k, heat)), cCore, smoothstep(0.78, 0.78 + k, heat)); if (mod(vH.z + 0.1, 2.0) > 0.6) c = cGhost;
  gl_FragColor = vec4(c * a, a); }`.replace(/(DEEP|LIT|CORE|GHOST)(\d)/g, (_, c, i) => v3(PALETTE[COLORS[i]][c])) };
function paint(look = PAINT) { const MAX = 160, W = 11, data = new Float32Array(MAX * 6 * W), buf = new THREE.InterleavedBuffer(data, W).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry(); let n = 0; geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); geo.setAttribute('at', new THREE.InterleavedBufferAttribute(buf, 4, 3)); geo.setAttribute('how', new THREE.InterleavedBufferAttribute(buf, 4, 7)); geo.setDrawRange(0, 0);
  return { geo, mat: new THREE.ShaderMaterial(look),
    /* w, h: from the middle to the side and to the top. y0: where its lower side lies, -1 is a whole card, 0 only the upper half */
    put(form, C, b, w, h, seed, age, { alpha = 1, ghost = 0, heat = 1, y0 = -1 } = {}) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, y0], [1, y0], [1, 1], [-1, y0], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), x, y, seed, age, form, alpha, ghost + NTH * 2, heat], (n * 6 + i) * W); n++; },
    raw(C, b, w, h, more) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), ...more(x, y)], (n * 6 + i) * W); n++; },
    done() { if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * 6 * W); buf.needsUpdate = true; } geo.setDrawRange(0, n * 6); n = 0; } }; }

/* a drawing that stands up, but counts as lying on the street when it is asked who is in front: it is never cut by the ground, and everybody standing there is in front of it */
const LYING = 'vec3 eye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec4 low = projectionMatrix * modelViewMatrix * vec4(eye + (position - eye) * (eye.z - 5.0) / max(1.0, eye.z - position.z), 1.0); gl_Position.z = low.z / low.w * gl_Position.w; }';

/* made when the first effect plays: low lies on the street under everybody, air is over it, hot is on the glowing layer, water has its own colors */
let K = null;
function kit() {
  if (K) return K; if (!env.VX) return null;
  const low = batch(false), air = batch(false), top = batch(false), street = paint(), flame = paint(), hot = batch(true), scene = new THREE.Scene(), mesh = new THREE.Mesh(hot.geo, hot.mat); mesh.frustumCulled = false; scene.add(mesh); const layer = { scene, on: false, glow: .3, from: .7 }; env.VX.layer(layer);
  const own = Object.create(env, { waterInk: { value: { 'net.deep': '#04103c', 'net.body': '#0f4fd0', 'net.lit': LIT, 'net.foam': CORE } }, fx: { value() {} }, lib: { value() {} } }), wet = Effects.nets(own);
  const W = { ...wet.water, glow: (p, r, soft, h = 0, tall, behind) => wet.water.glow(p, r * .85, soft * .45, h * .6, tall, behind) };
  K = { low, air, top, street, flame, hot, layer, wet, W, models: [R.single(low.geo, low.mat, 4.4, 0), R.single(street.geo, street.mat, 4.5, 0), R.single(air.geo, air.mat, 7.2, 0), R.single(flame.geo, flame.mat, 7.3, 0), R.single(top.geo, top.mat, 7.4, 0)] };
  /* a second set under everybody and never cut off by the street: a charge, a burst or a slam is seen whole, and so is whoever stands in it */
  const under = { air: batch(false), flame: paint(), top: batch(false) }; K.under = Object.assign(Object.create(K), under); K.under.all = Object.values(under); K.under.all.forEach((m, i) => { m.mat.vertexShader = m.mat.vertexShader.replace(/}\s*$/, LYING); K.models.push(R.single(m.geo, m.mat, 4.6 + i / 20, 0)); });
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
function hot(C, b, pts, { white = .55, alpha = 1, lead = .4, ink = 2.4 } = {}) { const H = K.hot; H.strip(2, C, b, pts, INK, alpha * .8, ink); H.strip(3, C, b, pts, H1, alpha); H.strip(4, C, b, inside(pts, .78, .06, lead), H2, alpha); if (white > .05) H.strip(5, C, b, inside(pts, white, .16, lead), CORE, alpha, 0, NTH ? 1 : 1.3); }

/* ---------- how things move. Everything starts at full speed, shoots a little too far, stands almost still for a moment, and then lets go ---------- */
/* 0 to 1 in a blink, a bit past it, then still */
const pop = (t, tau = .042) => t <= 0 ? 0 : 1 - Math.exp(-t / tau) * Math.cos(t * 24);
/* 0 while it stands, then faster and faster to 1 */
const leave = (t, from, to) => clamp((t - from) / (to - from), 0, 1) ** 1.6;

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
    fly(q, t) { const W = K.W, len = Math.min(215, 40 + q.went); W.ball(q.C, 33, q.b.u, 1.12, .3); wound(q, 4, 33, len, 6, 10); W.glow(spot(q.C, q.b, -30, 0), 150, 1, .25, .8); if (env.FDT && Math.random() < .5) drops(q.C, 1, Math.atan2(-q.dy, -q.dx), 1, 200, 200); for (let i = 0; i < 6; i++) { const d = 90 + i * 105, at = t - d / T.boltV; if (at > 0) hoops(q, [q.x + q.dx * (60 + d - 50), q.y + q.dy * (60 + d - 50), T.z], across(q), 72, 11, at, .32); } },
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
    fly(q, t) { const step = 46; q.run = q.run || 0; while (q.run < q.went) { q.run += step; const n = q.i = (q.i || 0) + 1, C = [q.x + q.dx * (60 + q.run), q.y + q.dy * (60 + q.run), T.z]; env.cut(C[0] - q.dx * 28, C[1] - q.dy * 28, C[2], q.dx, q.dy, { r: 62, arc: 210, tilt: n % 2 ? 38 : -38, way: n % 2 ? 1 : -1, life: .15, thick: .46, ...HOT }); env.shing(C[0] + q.dx * 34, C[1] + q.dy * 34, C[2], q.dx, q.dy, { len: 175, wide: 15, life: .2, star: 0, ...(n % 2 ? HOT : LILAC) }); if (n % 2) env.slivers(...C, 1, { dx: -q.dx, dy: -q.dy, spread: 1.2, speed: 300, ...HOT }); env.star(...C, 40, .09, 0, 0, LIT); } },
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
const arts = {}, art = k => arts[k + NTH] ||= { ...ServoShot[k], name: 'Style test ' + k + NTH, inks: NTH ? { cInk: INK, cNavy: GHOST, cDeep: DARK, cBlue: H4, cCyan: H2, cPale: CORE, cWhite: '#ffffff' } : HOTINK };
/* his own impact: what goes through somebody leaves by their back */
const pierced = (q, t, size, a = 0, wait = 0) => { const T1 = t - wait, S = window.ServoShot; if (T1 < 0 || T1 >= S.HITLIFE) return; const c = Math.cos(a), s = Math.sin(a), dx = q.dx * c - q.dy * s, dy = q.dx * s + q.dy * c, f = n => [q.E[0] + dx * n * size, q.E[1] + dy * n * size, q.E[2]]; env.VX.drawing(art('hit'), f(-S.HB), f(S.HF), 'h', S.buildHit, { uAge: T1, uSeed: q.seed % 60 + a, uR: 22, uSize: size, ...S.HITTIME.read(T1) }, .8); };
const kite = (x, y, a, len, w, p = .3) => { const c = Math.cos(a), s = Math.sin(a); return [0, p, 1].map(f => [x + c * len * f, y + s * len * f, f === p ? w : 0, f === p ? w : 0]).flatMap((v, i, l) => i < 2 ? [v, ...[.33, .66].map(g => v.map((n, j) => mix(n, l[i + 1][j], g)))] : [v]); };
const shards = (q, C, b, t, n, v, wide = Math.PI, a0 = 0, size = 1) => { const g = dice(q.seed + 21); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), die = g(.16, .36), k = t / die, go = v * g(.45, 1.1) * (1 - Math.exp(-8 * t)) / 8, len = g(30, 62) * size, w = g(5, 9) * size; if (k >= 1) continue; hot(C, b, kite(Math.cos(a) * (16 + go), Math.sin(a) * (16 + go), a, len * (1.1 - .5 * k), w * (1 - k * k), .68)); } };
/* a ring of pressure, broken into pieces */
const broken = (q, C, b, r, w, n, open, seed = 0) => { const g = dice(q.seed + seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + g(-.15, .15); hot(C, b, arc(0, 0, r, a, a + TAU / n * open * g(.6, 1), w, .5, 9), { white: .5 }); } };
/* one piece of hard light thrown out: there at once, still for a moment, then it slides on and thins out */
const dart = (C, b, a, len, w, t, life, white = .52, from = 0) => { const p = pop(t, .034), z = leave(t, life * .42, life); if (t <= 0 || z >= 1) return; const o = from + len * (.75 * z + .1 * out(t / life)); hot(C, b, kite(Math.cos(a) * o, Math.sin(a) * o, a, len * p * (1 - .45 * z), w * (1 - z) ** .8, .2), { white: white * (1 - .5 * z), lead: .1 }); };
const laser = {
  bolt: {
    charge(q, k) { const f = n => [q.C[0] + n, q.C[1], q.C[2]], H = K.hot, tight = leave(k, .7, 1); env.VX.drawing(art('gather'), f(-106), f(94), 'g', ServoShot.buildGather, { uTime: env.NOW, uK: k, uN: 6, uTilt: 1, uMid: 106 }, .8); H.round(0, q.C, CARD, 40 + 80 * k, H4, .8 * k, GLOW); if (k > .5) broken(q, q.C, CARD, mix(84, 26, leave(k, .5, 1)), 7, 3, .55); hot(q.C, q.b, kite(20 - 60 * tight, 0, 0, 50 * k + 60 * tight, 15 * k, .5), { lead: .5 }); },
    fly(q, t) { const H = K.hot, st = q.fast, long = Math.min(1, q.went / 170 + .1) * (1 + 1.1 * st), thin = 1 - .3 * st, s = Math.floor(env.NOW * 30), g = dice(q.seed + s); H.beam(0, q.C, q.b, -270 * long, 34, 62, H3, .8); H.round(0, q.C, CARD, 105, H2, .5, GLOW);
      for (const [y, len, w] of [[15, 125, 11], [-15, 140, 11], [25, 70, 7], [-25, 78, 7]]) hot(q.C, q.b, kite(10, y * thin, Math.PI - y * .004, len * long * g(.8, 1.2), w, .16), { lead: 0 }); hot(q.C, q.b, kite(44 + 26 * st, 0, Math.PI, 235 * long, 29 * thin, .2), { white: .62, lead: 0 });
      /* what it leaves behind stands still, so you see how fast it went */
      for (let i = 1; i < 7; i++) { const n = Math.floor(q.went / 62) - i; if (n < 0) break; const d = dice(q.seed + n), k = i / 7; hot(spot([q.x + q.dx * (40 + n * 62), q.y + q.dy * (40 + n * 62), T.z], q.b, 0, d(-32, 32)), q.b, kite(0, 0, Math.PI, 62 * (1 - k * .5), 6.5 * (1 - k), .4), { white: .4 }); }
      for (let i = 0; i < 4; i++) { const d = 70 + i * 120, u = t - d / 1500; if (u < 0 || u > .2) continue; const e = u / .2; broken({ seed: q.seed + i }, [q.x + q.dx * d, q.y + q.dy * d, T.z], { u: q.b.u.map(v => v * .34), v: q.b.v }, 34 + 44 * out(e), 9 * (1 - e), 4, .7); }
      for (const [a, l] of [[2.5, 95], [-2.45, 105], [Math.PI, 70]]) dart([q.x + q.dx * 58, q.y + q.dy * 58, T.z], q.b, a, l, 11, t, .2); },
    burst(q, t) { const H = K.hot, h = Math.max(0, 1 - t / .14), C = spot(q.E, q.w, 30 * out(t / .25), 0); H.round(0, C, CARD, 260, H3, .9 * h, GLOW); for (const [a, l, w, d] of [[0, 300, 27, 0], [.42, 205, 19, .012], [-.46, 235, 20, .006], [1, 140, 14, .02], [-1.1, 125, 13, .024], [2.5, 105, 12, .01], [-2.6, 90, 11, .016]]) dart(C, q.w, a, l, w, t - d, .4, .5, 34); if (h) H.round(5, C, q.w, 46 * h ** .5, CORE, 1, DISC, 0, .8);
      pierced(q, t, 1.25); shards(q, C, q.w, t, 16, 1900, 1.25); const k = t / .36; if (k < 1) broken(q, C, { u: q.w.u.map(v => v * .5), v: q.w.v }, 50 + 130 * out(k, 4), 15 * (1 - k * k), 6, .75, 4); } },
  shot: {
    charge(q, k) { K.hot.round(0, q.C, CARD, 70, H4, .8 * k, GLOW); for (const [a, l] of [[0, 62], [2.4, 30], [-2.4, 30]]) hot(q.C, q.b, kite(0, 0, a, l * k, 9 * k, .2)); },
    fly(q, t) { const H = K.hot, long = Math.min(1, .25 + t * 7), g = dice(q.seed + Math.floor(env.NOW * 30)); H.beam(0, q.C, q.b, -330 * long, 30, 40, H3, .8); H.round(0, q.C, CARD, 62, H2, .5, GLOW); hot(q.C, q.b, kite(40, 0, Math.PI, 330 * long, 16, .13), { white: .66, lead: 0 }); for (const y of [-13, 13]) hot(q.C, q.b, kite(-22, y, Math.PI, 110 * long * g(.8, 1.2), 5, .2), { white: .4, lead: 0 }); if (t < .06) for (const a of [.7, -.7]) hot([q.x + q.dx * 60, q.y + q.dy * 60, T.z], q.b, kite(0, 0, a, 80, 11 * (1 - t / .06), .2)); },
    burst(q, t) { const h = Math.max(0, 1 - t / .1); K.hot.round(0, q.E, CARD, 150, H3, .9 * h, GLOW); pierced(q, t, 1.05); shards(q, q.E, q.w, t, 9, 1500, .55); const k = t / .2; if (k < 1) broken(q, spot(q.E, q.w, 20 + 60 * k, 0), { u: q.w.u.map(v => v * .36), v: q.w.v }, 34 + 50 * out(k), 8 * (1 - k), 5, .7); } },
  slam: {
    raise(q, k) { const a = mix(1.2, 2.75, out(k, 2)); hot(q.S, q.b, arc(0, 0, 150, a - 1 * Math.sin(Math.PI * Math.min(1, k * .9)), a, 11 * Math.sin(Math.PI * Math.min(1, .1 + k * .85)), .7), { white: .4, lead: .8 }); },
    swing(q, k, gone = 0) { const a1 = mix(2.75, -.35, k), H = K.hot, grow = mix(.15, 1.25, k), left = 1 - gone; for (const [r, w, d, l] of [[150, 32, 0, 1.9], [190, 11, .3, 1], [110, 11, .25, 1.2]]) hot(q.S, q.b, arc(0, 0, r, a1 + (d + l * left) * grow, a1 + d * grow, w * left, .85, 24), { white: .55, lead: .8 }); H.round(0, spot(q.S, q.b, Math.cos(a1) * 150, Math.sin(a1) * 150), CARD, 85, H4, .6 * left, GLOW); },
    /* a low flash for two pictures, then a fan of light that shoots up, stands and slides apart */
    hit(q, t) { const H = K.hot, C = [q.ix, q.iy - 6, 6], h = Math.max(0, 1 - t / .2), g = dice(q.seed + 2), lean = q.dx * .2, u = t - .034; cracks(q, t); const warm = clamp(1 - t / .5, 0, 1); K.low.round(5, [q.ix, q.iy, 6], GROUND, T.area * 1.2, LIT, .6 * warm, GLOW); H.round(0, [q.ix, q.iy, 50], CARD, 340, H3, .9 * h, GLOW);
      if (t < .08) { const w = 1 - t / .08; for (const a of [0, Math.PI]) hot(C, CARD, kite(-14 * Math.cos(a), 4, a, 230, 20 * w ** .5, .14), { white: .7, lead: 0 }); }
      for (const [y, l, w, d] of [[.16, 335, 29, 0], [-.3, 250, 24, .008], [.5, 215, 20, .014], [-.68, 235, 19, .02], [.02, 170, 16, .024], [.92, 150, 14, .02], [-1.1, 160, 14, .028], [1.28, 120, 11, .03]]) dart([C[0] + y * 26, C[1], C[2]], CARD, Math.PI / 2 - y - lean, l * g(.93, 1.07), w, u - d, .52);
      const k = t / .5; if (k < 1) { broken(q, [q.ix, q.iy, 8], GROUND, T.area * (.2 + .82 * out(k, 4.5)), 21 * (1 - k * k), 9, .8 * (1 - .4 * k)); broken(q, [q.ix, q.iy, 8], turned(GROUND, .5 * out(k)), T.area * .72 * out(k, 4), 10 * (1 - k), 6, .6, 7); }
      if (t < .5 && u > 0) { const n = 10, d = dice(q.seed + 31); for (let i = 0; i < n; i++) { const a = d(.25, Math.PI - .25) - lean, die = d(.25, .5), m = t / die, go = d(1500, 3300) * (1 - Math.exp(-11 * u)) / 11, len = d(34, 66) * (1 + 1.8 * Math.exp(-u * 14)), z = 8.5 * (1 - m * m); if (m < 1) hot(C, CARD, kite(Math.cos(a) * (30 + go), Math.sin(a) * (20 + go), a, len, z, .68)); } }
      rocks(q, t * 1.2, 6, (P, b, z) => { K.air.strip(2, P, b, stone(z), INK, 1, 3); K.air.strip(3, P, b, stone(z), '#26345e'); }); } },
  sweep: {
    wind(q, k) { const a = 1.3 + 1 * out(k, 2); hot(q.M, q.f, arc(0, 0, 170, a - .8 * Math.sin(Math.PI * k), a, 13 * Math.sin(Math.PI * (.1 + .85 * k)), .7), { white: .45, lead: .8 }); },
    cut(q, t) { const H = K.hot, a = sweepAt(t), e = clamp(t / .13, 0, 1), z = leave(t, .2, .5), R = T.slash, g = dice(q.seed + 3); K.low.strip(2, [q.x, q.y, 5], q.f, arc(0, 0, R, 1.45, mix(1.45, -1.45, e), 7, .5, 26), DEEP, .55 * (1 - t / .6)); H.round(0, spot(q.M, q.f, Math.cos(a) * R * .85, Math.sin(a) * R * .85), CARD, 95, H4, .5 * (1 - leave(t, .05, .25)), GLOW);
      /* whole while it moves, then it splits into three long slivers that slide out and get thin */
      if (t < .2) for (const [r, w, d, l] of [[.9, 38, 0, 2.5], [.68, 14, .16, 1.7], [.5, 9, .3, 1.1]]) hot(q.M, q.f, arc(0, 0, R * r, a + d + l * mix(.15, 1, e), a + d, w, .82, 30), { white: .4, lead: .85 });
      else for (const [from, to, r, w, far] of [[-.05, 1.15, .95, 30, 40], [.75, 1.75, .74, 19, 14], [1.35, 2.5, .97, 21, 30]]) { const o = out((t - .2) / .3, 2) * far, s = (to - from) * .3 * z; hot(q.M, q.f, arc(0, 0, R * r + o, a + to - s, a + from + s * .4, w * (1 - z), .72, 24), { white: .4 * (1 - z), lead: .7 }); }
      for (let i = 0; i < 14; i++) { const f = i / 13, a0 = mix(1.35, -1.4, f) + g(-.06, .06), u = t - .13 * f, k = u / g(.2, .42), go = g(170, 420) * (1 - Math.exp(-u * 9)) * .6, r = R * g(.85, 1.02), l = g(30, 62), w = g(5, 8.5); if (u < 0 || k >= 1) continue; const x = Math.cos(a0), y = Math.sin(a0); hot(q.M, q.f, kite(x * (r + go * .45) + y * go, y * (r + go * .45) - x * go, a0 - Math.PI / 2 + .42, l * (1 + Math.exp(-u * 14)) * (1 - k * .4), w * (1 - k * k), .68)); }
      struck(q, t, (C, b, u) => { H.round(0, C, CARD, 140, H3, .9 * Math.max(0, 1 - u / .12), GLOW); for (const [a, l, w] of [[0, 175, 18], [.5, 105, 12], [-.5, 120, 12], [2.9, 85, 10]]) dart(C, b, a, l, w, u, .3, .5, 26); }); } },
  zone: {
    lob(q, k) { const H = K.hot, b = q.way, g = dice(q.seed + Math.floor(env.NOW * 30)); H.beam(0, q.C, b, -190, 24, 46, H3, .75); H.round(0, q.C, CARD, 85, H2, .5, GLOW); hot(q.C, b, kite(34, 0, Math.PI, 175 * g(.92, 1.08), 21, .22), { white: .6, lead: 0 }); for (const y of [-15, 15]) hot(q.C, b, kite(-8, y, Math.PI, 85 * g(.8, 1.2), 7, .2), { white: .4, lead: 0 }); },
    stay(q, t, close) { const H = K.hot, C = [q.ix, q.iy, 7], open = pop(t, .05), R = T.area * open * (1 - close * close), left = 1 - close, turn = t * .4 + .8 * out(t / .5), L = K.low; if (R < 4) return;
      L.round(0, C, GROUND, R, GHOST, .5 * left); L.round(1, C, GROUND, R, DEEP, .3 * left); L.strip(3, C, GROUND, Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * TAU) * R, Math.sin(i / 64 * TAU) * R, 3, 3]), LIT, left); broken(q, C, turned(GROUND, turn), R * .97, 6.5 * left, 5, .8); broken(q, C, turned(GROUND, -turn * 1.4), R * .66, 4.5 * left, 3, .62, 5);
      const beat = t % BEAT / BEAT; if (beat < .75) { const k = beat / .75; broken(q, C, turned(GROUND, Math.floor(t / BEAT) * 1.1), R * (.1 + .85 * out(k, 2.6)), 13 * (1 - k * k) * left, 7, .7, 9); L.round(2, C, GROUND, R * (.1 + .85 * out(k, 2.6)), LIT, .16 * (1 - k)); }
      if (t < .5) { H.round(0, [q.ix, q.iy, 40], CARD, 300, H3, .9 * Math.max(0, 1 - t / .2), GLOW); for (const [y, l, w, d] of [[.3, 235, 22, 0], [-.4, 195, 20, .01], [.9, 170, 15, .016], [-1, 185, 15, .02], [0, 135, 14, .02]]) dart(C, CARD, Math.PI / 2 - y, l, w, t - d, .42); shards(q, C, CARD, t, 12, 1900, 1.3, Math.PI / 2); }
      /* shards of light come up out of the ground, stand, and sink back */
      for (let i = 0; i < 8; i++) { const per = .95 + i % 3 * .16, f = t / per + i * .29, u = f % 1, d = dice(q.seed + i * 3.1 + Math.floor(f) * 7.7), a = d(0, TAU), r = R * .84 * Math.sqrt(d(.03, 1)), P = [q.ix + Math.cos(a) * r, q.iy + Math.sin(a) * r, 6], up = Math.min(1.1, pop(u * per, .06)) * (1 - leave(u, .5, 1)), len = d(48, 92) * up * left, tip = d(-.16, .16); if (t < .22 || len < 4) continue; hot(P, CARD, kite(0, 0, Math.PI / 2 + tip, len, d(8, 12) * Math.min(1, up + .2), .28), { white: .36, lead: .1 }); if (i % 2) hot(spot(P, CARD, 11, 0), CARD, kite(0, 0, Math.PI / 2 - .3, len * .5, 5.5, .28), { white: .4, lead: .1 }); } } } };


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
function shard(B, L, C, a, len, w, k, color, g, b = CARD) { const go = Math.max(0, k - .25) / .75, thin = (1 - go) ** .8, x = Math.cos(a), y = Math.sin(a), m = g(-.05, .05), P = [[0, .3, .3], [.28, .72, .62], [.45 + m, 1, .8], [.462 + m, .6, .82], [.62, .46, .7], [.632, .46, .34], [.8, .24, .18], [1, 0, 0]]; B.strip(L, C, b, P.map(([f, l, r]) => { const d = len * (go * .75 + f * (1 - go * .45) + .02) * (1 + .12 * k); return [x * d, y * d, w * l * thin, w * r * thin]; }), color); }
/* one tongue of the white core: fat at the bottom, a bump and then a point */
const torn = (a, x, len, w) => [[0, .9, .9], [.2, 1, 1], [.38, .8, .72], [.5, .42, .5], [.75, .2, .22], [1, 0, 0]].map(([f, l, r]) => [x + Math.cos(a) * len * f, Math.sin(a) * len * f, w * l, w * r]);
/* dust: big calm domes with a flat bottom, a few paler on their upper side, rolling out to the sides. The near ones lie in front of the shards */
function domes(q, t) { const g = dice(q.seed + 17), k = t / 1.15; if (k >= 1) return; const dome = (B, L, P, r, x0, y0, m, c) => B.strip(L, P, CARD, Array.from({ length: 17 }, (_, i) => { const v = i / 8 - 1; return [x0 * r + v * r * m, y0 * r, r * m * Math.sqrt(Math.max(0, 1 - v * v)) * .92 + .01, .01]; }), c);
  for (const [a, m] of [[2.75, .8], [.4, .85], [1.95, .55], [1.2, .5], [3.5, 1], [-.35, 1.05], [4.15, .72], [-1, .76]]) { const front = Math.sin(a) < 0, B = front ? K.top : K.air, L = front ? 5 : 1, d = mix(50, 212, out(k * 1.1 + .03, 5)) * g(.9, 1.1), r = 50 * m * (1 - leave(k, .4, 1)) * Math.min(1.08, .3 + .8 * pop(t, .06)), P = [q.ix + Math.cos(a) * d, q.iy + Math.sin(a) * d, 4], w = Math.cos(a) < 0 ? -1 : 1;
    dome(B, L, P, r, 0, 0, 1, '#a3aeea'); dome(B, L, P, r, .95 * w, 0, .6, '#a3aeea'); dome(B, L + 1, P, r, .07 * w, 0, .88, '#7480cb'); dome(B, L + 1, P, r, 1 * w, 0, .5, '#7480cb'); } }
/* small leaves thrown off */
const slivers = (q, C, b, t, n, wide, v, fat = 4.2) => { const g = dice(q.seed + 41); for (let i = 0; i < n; i++) { const a = g(-wide, wide), k = t / g(.22, .5), go = g(.5, 1) * v * (1 - Math.exp(-6 * t)) / 6, len = g(16, 36), c = [DEEP, LIT, CORE][Math.floor(g(0, 2.99))]; if (k < 1) K.top.strip(3, C, b, kite(Math.cos(a) * (36 + go), Math.sin(a) * (36 + go), a, len * (1 - k * .5), fat * (1 - k * k), .55), c); } };
const cel = {
  bolt: {
    /* it breathes in: strands are sucked in faster and faster, and right before it goes the ball is pressed flat against the hand */
    charge(q, k) { const s = held(q.t, 16), g = dice(q.seed + s), e = k ** 1.5, tight = leave(k, .7, 1); behind(q.C, 60 + 100 * e, .8 * e); for (let i = 0; i < 2 + (k > .4); i++) { const a = i / 3 * TAU + g(-.6, .6), r = mix(150, 70, e); strand(q.C, CARD, [1, .72, .5, .2].map((f, j) => { const t = a + j * .55 * (i % 2 ? 1 : -1); return [Math.cos(t) * r * f, Math.sin(t) * r * f]; }), (5 + 8 * k) * (1 - tight), q.seed + s + i); }
      K.flame.put(0, q.C, q.b, 74 * e * (1 - .35 * tight), 74 * e * (1 + .25 * tight), q.seed + s * 1.7, .12, { heat: 1.4 }); K.top.round(6, q.C, q.b, 25 * e * (1 - .3 * tight), CORE, 1, DISC, 0, 1 + .8 * tight); },
    /* fast means long and thin. As it settles it gets rounder */
    fly(q, t) { const s = held(t, 20), F = K.flame, B = K.top, st = q.fast, long = Math.min(1, q.went / 150 + .12), w = (150 + 190 * st) * long, h = 68 * (1 - .32 * st), g = dice(q.seed + s), at = d => spot(q.C, q.b, d, 0); behind(q.C, 130, .8); K.air.beam(0, q.C, q.b, -(230 + 260 * st) * long, 10, 58, DEEP, .7, .25);
      F.put(2, at(12 - w * 1.15), q.b, w * 1.15, h * 1.25, q.seed + 5, (s - 2) * .15 % 1, { ghost: 1, alpha: .5 }); F.put(2, at(36 - w), q.b, w, h, q.seed, s * .15 % 1); const r = 23 * (1 + .6 * st); B.round(6, at(4), q.b, r, CORE, 1, DISC, 0, (1 - .3 * st) / (1 + .6 * st)); B.strip(6, at(4), q.b, kite(-6, 0, 0, 40 + 55 * st, 20 * (1 - .3 * st), .12), CORE);
      for (const m of [1, -1]) { if ((s + (m > 0)) % 3 === 0) continue; const l = (1 + .8 * st) * long; strand(q.C, q.b, [[8, 24 * m], [-45 * l, g(38, 56) * m], [-85 * l, g(8, 30) * m], [-140 * l, g(30, 56) * m], [-190 * l, g(5, 36) * m]], 9, q.seed + s + m); }
      /* pieces left hanging where it passed, and the kick back at the hand */
      for (let j = 1; j < 9; j++) { const n = Math.floor(q.went / 48) - j, a = j / 9; if (n < 0) break; const d = dice(q.seed + n); B.strip(3, spot([q.x + q.dx * (30 + n * 48), q.y + q.dy * (30 + n * 48), T.z], q.b, 0, d(-38, 38)), q.b, kite(0, 0, Math.PI + d(-.2, .2), d(26, 54) * (1 - a), 6.5 * (1 - a), .45), n % 3 ? DEEP : LIT); }
      if (t < .2) { const z = leave(t, .05, .2), p = pop(t); for (const [a, l, w2] of [[Math.PI, 95, 13], [2.3, 80, 13], [-2.35, 72, 12]]) shard(B, 3, [q.x + q.dx * 58, q.y + q.dy * 58, T.z], a, l * p, w2, z, a > 3 ? LIT : DEEP, g, q.b); } },
    /* all the push goes on forward. Open at once, almost still, then eaten up */
    burst(q, t) { const F = K.flame, p = pop(t), z = leave(t, .26, .56), g = dice(q.seed), C = spot(q.E, q.w, 34 * out(t / .3), 0), age = .02 + .26 * out(t / .2) + .74 * z; behind(C, 280, .95 * Math.max(0, 1 - t / .3)); if (t < .58) { const r = 178 * (.35 + .65 * p) + 22 * t; F.put(0, spot(C, q.w, -10, 0), CARD, r * 1.14, r * 1.14, q.seed + 4, Math.max(0, age - .06), { ghost: 1, alpha: .5 * (1 - z) }); F.put(0, C, CARD, r, r, q.seed, age, { heat: t < .06 ? 2.2 : 1.15 }); }
      if (t < .56) for (const [a, l, w, c] of [[.04, 285, 27, DEEP], [.52, 185, 20, LIT], [-.5, 215, 22, MID], [1.25, 130, 15, DEEP], [-1.35, 120, 14, LIT], [2.75, 95, 12, DEEP]]) shard(K.top, c === LIT ? 3 : 2, C, a + g(-.08, .08), l * p, w, .22 * out(t / .25) + .78 * z, c, g, q.w);
      if (t < .12) for (let i = 0; i < 6; i++) K.top.strip(6, C, q.w, kite(0, 0, i / 6 * TAU + g(-.3, .3), (i ? g(70, 105) : 190) * (.6 + .4 * p) * (1 - leave(t, .05, .12)), 30 * (1 - leave(t, .04, .12)), .16), CORE); slivers(q, C, q.w, t, 14, 1.5, 1900, 6.5); if (t < .5) { const r = 185 * (.3 + .75 * out(t / .25)); K.street.put(4, [q.ex, q.ey, 5], GROUND, r, r, q.seed, t / .5); } } },
  shot: {
    charge(q, k) { behind(q.C, 70, .8 * k); for (const [a, l] of [[.2, 58], [1.9, 34], [3.6, 46], [5, 26]]) flat(K.top, q.C, q.b, kite(0, 0, a, l * k, 11, .2), { lead: 0 }); },
    fly(q, t) { const B = K.top, s = held(t, 20), len = Math.min(290, 70 + t * T.shotV), g = dice(q.seed + s); behind(spot(q.C, q.b, -20, 0), 95, .8); K.air.beam(0, q.C, q.b, -len * 1.15, 26, 44, DEEP, .8, .25);
      /* the ribbon round it: see through, wide where it turns to us and a thread where it is on edge */
      const P = line(f => [-14 - f * len * .92, 17 * Math.sin(f * 8 - s * .9)], f => .8 + 8.5 * Math.abs(Math.cos(f * 8 - s * .9)) * (1 - f * .5), 26); K.air.strip(4, q.C, q.b, P, LIT, .55);
      for (const [x, y, a, l, w] of [[6, 5, .16, 118, 11], [10, -5, -.1, 92, 10], [-4, 9, .42, 58, 7], [0, -9, -.34, 70, 7]]) flat(B, q.C, q.b, kite(x, y, Math.PI - a, l * Math.min(1, len / 150) * g(.88, 1.12), w, .22), { lead: 0, heat: .4 });
      B.strip(5, q.C, q.b, kite(36, 0, Math.PI, len, 10.5, .09), CORE); },
    /* three fat blades, one clearly the largest. They get shorter as they get thinner, so they never turn into hairs */
    burst(q, t) { const s = held(t, 16), k = s / 6.5, h = Math.max(0, 1 - t / .2), B = K.top; behind(q.E, 170, .9 * h); if (k >= 1) return; const go = 70 * out(k, 2), fat = (1 - k * k) ** .8;
      if (s < 1) for (const [a, l, w] of [[0, 215, 26], [1.45, 100, 20], [-1.6, 82, 18]]) flat(B, q.E, q.w, kite(-12, 0, a, l, w, .16), { lead: 0 });
      for (const [a, l, w, bend] of [[.1, 205, 33, .4], [-.52, 150, 26, -.55], [.78, 112, 21, .8]]) { const len = l * (1 - .5 * k * k), pts = (x, m) => line(f => { const t = a + bend * f * .6, r = go + x + len * f; return [Math.cos(t) * r, Math.sin(t) * r]; }, f => m * w * fat * Math.min(1, 1.3 * leaf(f, .5))); if (s) B.strip(1, q.E, q.w, pts(-20, 1.12), GHOST, .45); flat(B, q.E, q.w, pts(0, 1), { lead: .55, heat: 1.25 - k * 1.1 }); }
      if (s < 4) flat(B, q.E, q.w, arc(40, 4, 66 + 26 * k, Math.PI + 1.05, Math.PI - .75, 15 * (1 - k), .45), { heat: .4 }); slivers(q, q.E, q.w, t, 7, .7, 1700, 7); } },
  slam: {
    /* the hammer goes back first, slower and slower */
    raise(q, k) { const a = mix(1.2, 2.75, out(k, 2)); flat(K.top, q.S, q.b, arc(0, 0, 150, a - 1.1 * Math.sin(Math.PI * Math.min(1, k * .9)), a, 13 * Math.sin(Math.PI * Math.min(1, .1 + k * .85)), .7), { heat: .4, lead: .8 }); },
    /* and comes down faster and faster, so the trail grows with it. gone: it is eaten from behind after the blow */
    swing(q, k, gone = 0) { const a = mix(2.75, -.35, k), form = 3 + mix(.04, .39, k), P = turned(q.b, a); behind(spot(q.S, q.b, Math.cos(a) * 130, Math.sin(a) * 130), 150, .8 * (1 - gone)); K.flame.put(form, q.S, turned(q.b, a + .3 * k), 208, 208, q.seed + 2, gone, { ghost: 1, alpha: .5 * (1 - gone) }); K.flame.put(form, q.S, P, 192, 192, q.seed, gone, { heat: 1.15 }); },
    /* after Cameron's two pictures: a few huge torn shards standing in a fan, one tall and one short next to each other, a white hot core low down, dark rocks against it, and calm round dust with a flat bottom at the sides.
       For two pictures it is only a low wide flash, then everything shoots up at once, stands, and lets go */
    hit(q, t) { const C = [q.ix, q.iy - 8, 4], B = K.top, g = dice(q.seed), flip = q.seed % 1 > .5 ? -1 : 1, u = t - .034, p = pop(u), z = leave(t, .36, .74), lean = q.dx * .2; cracks(q, t, { heat: .9 }); behind([q.ix, q.iy, 60], 360, .95 * Math.max(0, 1 - t / .32));
      if (t < .5) { const r = T.area * (.3 + .78 * out(t / .24)); K.street.put(4, [q.ix, q.iy, 6], GROUND, r, r, q.seed, t / .5, { heat: 1.3 }); }
      if (t < .07) for (const [y, w, c] of [[0, 34, LIT], [0, 20, '#fffdf2']]) B.strip(c === LIT ? 3 : 4, C, CARD, [[-190, y, 0, 0], [-60, y, w, 1], [0, y, w * 1.5, 1], [60, y, w, 1], [190, y, 0, 0]], c);
      /* the dark cloud behind, then the shards: [how far they lean, how long, how wide, layer, color] */
      if (t < .62 && u > 0) for (const [x, y, m] of [[-34, 70, 44], [26, 92, 50], [-6, 128, 40], [56, 50, 36], [-66, 42, 32]]) B.round(0, spot(C, CARD, x * (.7 + .5 * p) + lean * y, y * (.25 + .8 * p + .25 * t)), CARD, m * (.5 + .55 * p) * (1 - leave(t, .2, .62)), DARK);
      if (t < .74) [[.42, 335, 41, 1, DEEP], [-.34, 270, 35, 1, MID], [-.02, 210, 21, 1, DEEP], [-.62, 190, 22, 2, LIT], [.78, 230, 21, 2, LIT], [-1.08, 175, 13, 2, LIT], [1.16, 145, 12, 1, MID]].forEach(([a, len, w, L, c], i) => { const o = pop(u - i * .008); if (o > .02) shard(B, L, C, Math.PI / 2 - a * flip * (.75 + .25 * o) - lean + g(-.05, .05), len * o, w * (1.5 - .5 * Math.min(1, o)), .24 * out(t / .36) + .76 * z, c, g); });
      const m = (1.15 * p + .1) * (1 - leave(t, .12, .46)); if (m > .03 && u > 0) for (const [x, l, w] of [[0, 155, 17], [-20, 78, 16], [22, 66, 15], [-40, 40, 13], [42, 34, 12]]) { const a = Math.PI / 2 - x * .009 - lean; B.strip(3, C, CARD, torn(a, x * m, l * m * 1.25, w * m * 1.45), LIT); B.strip(4, C, CARD, torn(a, x * m, l * m, w * m), '#fffdf2'); }
      /* darts shot far out, white and light blue */
      if (u > 0 && t < .6) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 - lean + g(-1.15, 1.15), d = 40 + g(260, 400) * (1 - Math.exp(-u * 10)), k = t / .6; B.strip(5, C, CARD, kite(Math.cos(a) * d, Math.sin(a) * d, a, g(26, 46) * (1 + 2 * Math.exp(-u * 14)) * (1 - k * .6), g(4, 7) * (1 - k * k), .7), i % 3 ? LIT : '#fffdf2'); }
      rocks(q, t * 1.2, 7, (P, b, z) => { z *= 1.25; B.strip(5, P, b, stone(z), '#141b3f'); B.strip(6, P, b, stone(z * .58).map(p => [p[0] + z * .22, p[1] + z * .2, p[2], p[3]]), '#27477f'); });
      domes(q, t); } },
  sweep: {
    wind(q, k) { const a = 1.3 + 1 * out(k, 2); flat(K.top, q.M, q.f, arc(0, 0, 165, a - .9 * Math.sin(Math.PI * k), a, 17 * Math.sin(Math.PI * (.1 + .85 * k)), .7), { heat: .5, lead: .8 }); },
    /* it lies level round whoever swings, so it is the same shape in every direction and covers what it hits. a: where the blade is */
    cut(q, t) { const F = K.flame, a = sweepAt(t), e = clamp(t / .13, 0, 1), z = leave(t, .22, .6), form = 3 + mix(.05, .3, e), g = dice(q.seed + 3), R = T.slash;
      K.low.strip(2, [q.x, q.y, 5], q.f, arc(0, 0, R, 1.45, mix(1.45, -1.45, e), 7, .5, 26), DEEP, .55 * (1 - t / .6)); behind(spot(q.M, q.f, Math.cos(a) * R * .8, Math.sin(a) * R * .8), 170, .85 * (1 - e * .4) * (1 - z));
      if (t < .6) { F.put(form, q.M, turned(q.f, a + .26 + .1 * z), R * 1.09, R * 1.09, q.seed + 2, Math.max(0, z - .05), { ghost: 1, alpha: .55 * (1 - z) }); F.put(form, q.M, turned(q.f, a), R * 1.02, R * 1.02, q.seed, z, { heat: 1.2 }); F.put(3 + (form - 3) * .72, spot(q.M, q.f, 0, 0), turned(q.f, a + .12), R * .66, R * .66, q.seed + 9, Math.min(1, z + .12), { heat: .75 }); }
      /* pieces torn off the edge fly on the way the blade went */
      for (let i = 0; i < 13; i++) { const f = i / 12, a0 = mix(1.35, -1.4, f) + g(-.06, .06), u = t - .13 * f, k = u / g(.28, .5), go = g(150, 330) * (1 - Math.exp(-u * 8)) * .55, r = R * g(.86, 1.02), l = g(26, 54), w = g(5, 9); if (u < 0 || k >= 1) continue; const x = Math.cos(a0), y = Math.sin(a0); K.top.strip(i % 3 ? 3 : 4, q.M, q.f, kite(x * (r + go * .45) + y * go, y * (r + go * .45) - x * go, a0 - Math.PI / 2 + .42, l * (1 - k * .5), w * (1 - k * k), .6), [DEEP, LIT, CORE][i % 3]); }
      struck(q, t, (C, b, u, z, p) => { behind(C, 130, .9 * (1 - u / .3)); for (const [a, l, w, c] of [[.05, 165, 22, LIT], [.6, 100, 16, DEEP], [-.55, 118, 17, DEEP], [2.9, 80, 13, LIT]]) shard(K.top, c === LIT ? 6 : 5, C, a, l * p, w, z, c, g, b); if (u < .09) K.top.round(7, C, b, 36 * (1 - u / .09) ** .6, CORE); }); } },
  zone: {
    /* a glob thrown in a high arc: long while it is fast */
    lob(q, k) { const b = q.way, s = held(q.t, 20); behind(q.C, 110, .7); K.flame.put(2, spot(q.C, b, -92, 0), b, 118, 46, q.seed + 3, s * .16 % 1, { ghost: 1, alpha: .5 }); K.flame.put(2, spot(q.C, b, -66, 0), b, 98, 42, q.seed, s * .16 % 1, { heat: 1.1 }); K.top.round(5, q.C, b, 21, LIT, 1, DISC, 0, .85); K.top.round(6, spot(q.C, b, 4, 3), b, 12, CORE); },
    stay(q, t, close) { const C = [q.ix, q.iy, 6], g = dice(q.seed + 7), B = K.top, open = pop(t, .06), R = T.area * open * (1 - close * close), p = pop(t), z = leave(t, .2, .5); if (R < 4) return;
      K.street.put(5, C, GROUND, R, R, q.seed, t); /* every beat a wave runs from the middle to the rim: this is when it hurts */
      const beat = t % BEAT / BEAT; if (beat < .8) { const r = R * (.15 + .83 * out(beat / .8, 2.6)); K.street.put(4, C, GROUND, r, r, q.seed + Math.floor(t / BEAT), .15 + beat, { heat: .95 }); }
      if (t < .5) { behind([q.ix, q.iy, 40], 280, .9 * (1 - t / .5)); for (const [a, l, w, c] of [[.5, 215, 25, DEEP], [-.42, 180, 23, MID], [.05, 135, 18, LIT], [-1.02, 170, 17, DEEP], [1.1, 160, 17, LIT]]) shard(B, c === LIT ? 3 : 2, [q.ix, q.iy - 6, 4], Math.PI / 2 - a, l * p, w, .22 * out(t / .2) + .78 * z, c, g); }
      /* bubbles swell, stop, and burst into three pieces */
      for (let i = 0; i < 8; i++) { const per = 1.05 + i % 4 * .17, n = Math.floor(t / per + i * .37), u = (t / per + i * .37) % 1, d = dice(q.seed + i * 3.1 + n * 7.7), a = d(0, TAU), r = R * .82 * Math.sqrt(d(.03, 1)), m = d(13, 26) * (1 - close), P = [q.ix + Math.cos(a) * r, q.iy + Math.sin(a) * r, 6]; if (t < .25 || m < 3) continue;
        if (u < .72) { const s = m * Math.min(1.1, pop(u * per, .11)) * (1 + .12 * u), O = spot(P, CARD, 0, s * .7); B.round(4, O, CARD, s, INK, .5); B.round(4, O, CARD, s * .92, LIT); B.round(5, spot(O, CARD, s * .1, -s * .1), CARD, s * .78, DEEP); B.strip(6, O, CARD, arc(0, 0, s * .52, 2.7, 1.5, s * .13, .5, 8), CORE); }
        else { const k = (u - .72) / .28; for (let j = 0; j < 4; j++) { const v = Math.PI * (.14 + .24 * j), e = m * (.8 + 1.5 * out(k)); B.strip(6, P, CARD, kite(Math.cos(v) * e, m * .6 + Math.sin(v) * e, v, m * .95 * (1 - k * .5), m * .26 * (1 - k * k), .5), j % 2 ? LIT : CORE); } } }
      /* a few slow fumes */
      for (let i = 0; i < 5; i++) { const per = 1.5, u = (t / per + i / 5) % 1, d = dice(q.seed + i + Math.floor(t / per + i / 5) * 5), a = d(0, TAU), r = R * .7 * Math.sqrt(d(0, 1)), y = 14 + 120 * out(u, 1.5), l = 62 * Math.sin(Math.PI * u) ** .7, w = 9 * Math.sin(Math.PI * u) * (1 - close), side = i % 2 ? 1 : -1; if (t > .2) B.strip(3, [q.ix + Math.cos(a) * r, q.iy + Math.sin(a) * r, 6], CARD, line(f => [side * 13 * Math.sin(f * 3.6 + u * 4), y + l * f], f => w * leaf(f, .4)), i % 2 ? MID : LIT, .7); } } } };


const DRAW = { cel, water: wet, steel, laser };

/* ---------- when what happens ---------- */
let casts = [], idle = 9, asleep = true;
/* the bolt leaves the hand at more than twice its speed and settles within a tenth of a second */
const KICK = 130, SLOW = .075, flown = f => T.boltV * f + KICK * (1 - Math.exp(-f / SLOW));
/* what flies on after a hit looks short when it goes up or down the screen, so there it is drawn longer */
const longer = (b, dy) => ({ u: b.u.map(v => v * (1 + (dy > 0 ? .7 : .25) * Math.abs(dy))), v: b.v });
function styleCast(o) { if (!kit() || !(DRAW[o.style] || {})[o.kind]) return; const l = Math.hypot(o.dx, o.dy) || 1, dx = o.dx / l, dy = o.dy / l, x = o.x, y = o.y, far = o.far || 470, done = new Set(), reach = o.kind === 'zone' ? Math.min(far, 400) : T.reach, dist = Math.max(40, far - 80); let land = dist / T.shotV; if (o.kind === 'bolt') { land = dist / T.boltV; for (let i = 0; i < 6; i++) land -= (flown(land) - dist) / (T.boltV + KICK / SLOW * Math.exp(-land / SLOW)); }
  casts.push({ kind: o.kind, style: o.style, x, y, dx, dy, t: 0, far, land, went: 0, fast: 0, seed: rand(0, 90), dist, b: along(dx, dy), w: longer(along(dx, dy), dy), f: { u: [dx, dy, 0], v: [-dy, dx, 0] }, M: [x, y, 58], once: k => !done.has(k) && !!done.add(k), ex: x + dx * (far - 20), ey: y + dy * (far - 20), E: [x + dx * (far - 20), y + dy * (far - 20), T.z], ix: x + dx * reach, iy: y + dy * reach, S: [x + dx * 78, y + dy * 78, 70], C: null }); if (casts.length > 40) casts.shift(); }
function step(q, dt) {
  colors(OF[q.kind] || 'blue'); q.t += dt; const own = DRAW[q.style][q.kind], flat = q.style === 'cel', t = q.t, at = d => [q.x + q.dx * d, q.y + q.dy * d, T.z];
  /* in the two flat styles whatever does not fly lies under everybody */
  const low = (f, ...a) => { const over = K; if (flat) K = K.under; f(...a); K = over; };
  if (q.kind === 'slam') { const from = T.wind - T.swing, s = t - from, h = t - T.wind; if (h < 0) danger(q, clamp(t / T.wind, 0, 1)); else danger(q, 1, 1 - h / .12); if (s < 0 && own.raise && t > .04) own.raise(q, (t - .04) / (from - .04)); if (s >= 0 && s < T.swing + .15) { own.swing(q, clamp(s / T.swing, 0, .999) ** 2, clamp((s - T.swing) / .15, 0, 1)); if (h < 0) light(q.S[0], q.S[1], 120, 260, .8); } if (h >= 0) { low(own.hit, q, h); light(q.ix, q.iy, 60, 460, 3 * clamp(1 - h / .4, 0, 1) ** 1.5); } return h < T.stay; }
  if (q.kind === 'sweep') { const f = t - T.cut; if (f < 0) { own.wind(q, clamp(t / T.cut, 0, 1)); return true; } own.cut(q, f); const a = sweepAt(f), P = spot(q.M, q.f, Math.cos(a) * 170, Math.sin(a) * 170); light(P[0], P[1], 70, 360, 2 * clamp(1 - f / .35, 0, 1)); return f < .75; }
  if (q.kind === 'zone') { const f = t - T.lob - .1, close = leave(f, T.zone, T.zone + .3); if (f < 0) { danger(q, clamp(t / (T.lob + .1), 0, 1), Math.min(1, t / .1)); const k = clamp((t - .1) / T.lob, 0, 1), go = d => { const m = mix(55, Math.hypot(q.ix - q.x, q.iy - q.y), d); return [q.x + q.dx * m, q.y + q.dy * m, mix(95, 12, d) + 480 * d * (1 - d)]; }; if (t < .1) { q.C = go(0); q.way = CARD; behind(q.C, 90 * t / .1, .7); K.top.round(5, q.C, CARD, 20 * t / .1, LIT); return true; } const e = k ** 1.15; q.C = go(e); const n = go(e + .02), v = n.map((c, i) => c - q.C[i]); q.way = turned(CARD, Math.atan2(v[1] * UP[1] + v[2] * UP[2], v[0])); own.lob(q, k); light(q.C[0], q.C[1], q.C[2], 200, .9); return true; } low(own.stay, q, f, close); light(q.ix, q.iy, 40, 330, (f < .3 ? 2.2 - 5 * f : .7) * (1 - close)); return f < T.zone + .3; }
  const bolt = q.kind === 'bolt', before = bolt ? T.charge : T.draw, f = t - before, land = q.land, big = bolt ? 1 : .65;
  if (f < 0) { const k = clamp(t / before, 0, 1); q.C = at(60 - (bolt ? 30 * leave(k, .5, 1) : 0)); low(own.charge, q, k); light(...q.C, 220 * big, 1.1 * k); return true; }
  if (f < land) { q.went = bolt ? flown(f) : f * T.shotV; q.fast = bolt ? Math.exp(-f / .1) : 0; q.C = at(60 + q.went); own.fly(q, f); light(...q.C, 290 * big, 1.2); return true; }
  if (q.style === 'steel' && q.once('last')) { q.went = q.dist; own.fly(q, land); } low(own.burst, q, f - land); light(...q.E, 420 * big, 2.6 * clamp(1 - (f - land) / .3, 0, 1) ** 1.5); return f - land < T.burst + .1; }
/* the sweeping slash: where its blade is, as an angle to the way it is cast, and what it does to somebody it passes */
const sweepAt = t => mix(1.75, -1.4, 1 - (1 - clamp(t / .13, 0, 1)) ** 2) - .2 * out((t - .11) / .4, 2);
const struck = (q, t, f) => { const u = t - .045; if (q.far > T.slash || u < 0 || u > .34) return; f([q.x + q.dx * q.far, q.y + q.dy * q.far, T.z], along(q.dy, -q.dx), u, .22 * out(u / .15) + .78 * leave(u, .14, .34), pop(u)); };
/* how often the poison zone hurts, in seconds */
const BEAT = .7;
const done = () => { for (const k of ['low', 'street', 'air', 'flame', 'top']) K[k].done(); for (const m of K.under.all) m.done(); };
function stylesStep(dt, items) { if (!K) return; if (casts.length) idle = 0; else if ((idle += dt) > 1.5) { if (!asleep) { asleep = true; done(); K.layer.on = K.hot.done(); K.wet.netsStep(dt); } return; } asleep = false;
  casts = casts.filter(q => step(q, dt)); done(); K.layer.on = K.hot.done(); K.wet.netsStep(dt); for (const model of K.models) items.push({ model }); }
/* seconds from the start until the last of it is gone, for the Workshop */
const styleLasts = { bolt: 2.1, shot: 1.4, slam: 2.6, sweep: 1.15, zone: 3.6 };
const stylesClear = () => { casts = []; if (K) K.wet.netsClear(); };
env.wipe.push(stylesClear);
/* how far away the target stands, and which styles have an effect */
const FAR = { bolt: 500, shot: 500, slam: 420, sweep: 190, zone: 330 };
return { styleTest: { STYLES, KINDS, FAR, has: (style, kind) => !!(DRAW[style] || {})[kind], cast: styleCast, clear: stylesClear, lasts: styleLasts, get busy() { return casts.length; } }, stylesStep }; };
