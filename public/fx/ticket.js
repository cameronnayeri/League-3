'use strict';
/* A travel ticket somebody throws on the street and later jumps back to, for any champion. A big paper ticket on a puddle of violet goo, with a ring that runs down round it.
     ticketThrow({ id, from: [x, y, z], x, y, time: .3, life: 8, foe, look })   once: it spins through the air and slaps down, then lies there and counts down by itself. Gives back the id (makes one up without)
     ticketLies({ id, x, y, left, of, foe, look })   every picture, for a ticket the rules know about: how long it has left, of how long. The same id as the throw, or the same spot, is the same ticket. Never thrown here (someone joined later): it just lies there. Stop asking and it fades away
     ticketGo({ x, y, look, to: [x, y] })            once, where the traveller vanishes: a goo suitcase snaps shut over him. to: the ticket, a streak of goo runs there along the street
     ticketCome({ x, y, look })                      once, at the ticket: it gets punched, a crown of goo splashes up out of it, it tears in two
     ticketGone({ x, y, look })                      once, it was never used: it curls up and is gone
   foe: true gives the ring the enemy's color. look: whatever should differ from the sliders under Ticket in Effects, by the same names: { size: 1.2, body: '#3ddc6a', dark, bright, glow, own, foe }. Keep one look and hand over the same one every time.
   The paper is a real thing in the street, so people stand in front of it. The puddle and the ring lie on the street (ground.js), the goo in the air is hex.js. No pictures, the print is drawn here.
   Drawing only, on the game's clock */
(window.Effects ||= {}).ticket = env => {
const { R, PITCH, clamp, fly, fx, hex } = env, THREE = R.three, F = window.FX.get, TAU = Math.PI * 2, UP = Math.sin(PITCH), HIGH = Math.cos(PITCH);
fx('Ticket', [['tk.size', 'Size of all of it', 1, .4, 2.5, .05, ' x'], ['tk.card', 'Ticket', 1, .4, 2, .05, ' x'], ['tk.tilt', 'Ticket: how far it leans to the camera', 19, 0, 40, 1, ' degrees'], ['tk.lift', 'Ticket: how high it floats', 13, 0, 60, 1, ' units'], ['tk.breath', 'Ticket: breathing', 4, 0, 20, .5, ' units'],
  ['tk.arc', 'Throw: how high it flies', 75, 0, 300, 5, ' units'], ['tk.spins', 'Throw: turns', 2, 0, 6, .5, ''], ['tk.ring', 'Ring: thickness', 13, 4, 30, .5, ' units'], ['tk.goTime', 'Vanish: how long', .24, .1, .8, .01, ' s'], ['tk.case', 'Vanish: suitcase', 1, .4, 2, .05, ' x'], ['tk.burst', 'Arrive: goo burst', 1, 0, 2.5, .05, ' x'], ['tk.comeTime', 'Arrive: how long', .5, .2, 1.5, .01, ' s'], ['tk.scraps', 'Paper scraps', 6, 0, 16, 1, ''], ['tk.sparkle', 'Twinkles', 1, 0, 2, .1, ' x'], ['tk.light', 'Light on the street', .7, 0, 3, .05, ' x'],
  ['tk.own', 'Ring: own team', '#4fc4ff', 0, 0, 0, 'color'], ['tk.foe', 'Ring: enemy', '#ff4757', 0, 0, 0, 'color'], ['tk.body', 'Goo color', '#c25cff', 0, 0, 0, 'color'], ['tk.dark', 'Dark line color', '#2c0a5c', 0, 0, 0, 'color'], ['tk.bright', 'Shine color', '#e9a4ff', 0, 0, 0, 'color'], ['tk.glow', 'Glow color', '#2f0e96', 0, 0, 0, 'color']]);
const S = (look, k) => look && look[k] != null && typeof look[k] !== 'boolean' ? look[k] : F('tk.' + k), int = h => parseInt(h.slice(1), 16), rand = (a, b) => a + Math.random() * (b - a), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, out = k => 1 - (1 - clamp(k, 0, 1)) ** 2.6;
let G = null; const goo = () => G || (G = window.Hex ? Hex.make(env.VX) : null), OPEN = 'vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }\n';
const pals = new Map(); let palV = -1; const pal = look => { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (!p) { if (pals.size > 40) pals.clear(); pals.set(look, p = ['body', 'dark', 'bright', 'glow'].map(k => int(S(look, k)))); } return p; };
const HW = 35, HH = 58, TURN = -.17;                 // half the ticket's width and length, and how it lies: a little crooked

/* ---------- on the street: the puddle with the ticket's shadow, the ring that runs down, and the streak from one spot to the other ---------- */
const HALF = 150, mark = window.Ground ? Ground.of(R).surface({ name: 'ticket', order: 4.6,
  params: { body: 0, dark: 0, ring: 0, grow: 1, left: -1, fade: 1, lift: 0, fat: 13 },   // left below 0: no ring. fat is how thick the ring is, below 0 this strip is the streak and grow says how far it has come
  head: OPEN + `float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float limb(vec2 p, vec2 a, vec2 b, float r, float q) { vec2 v = b - a; float t = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0); return length(p - a - v * t) - mix(r, q, t); }
float puddle(vec2 p) { float d = length(p * vec2(1.0, 0.92)) - 61.0; for (int i = 0; i < 7; i++) { ivec2 h = ivec2(i, 3); float a = (float(i) + 0.75 * hash(h, strip.seed)) / 7.0 * 6.2832, l = mix(54.0, 82.0, hash(h + 7, strip.seed)), r = mix(9.0, 17.0, hash(h + 19, strip.seed)); vec2 e = vec2(cos(a), sin(a)); d = melt(d, limb(p, e * 48.0, e * l, r * 0.9, r), 13.0); } return d; }
void lay(inout Surface s, vec3 c, float a) { s.glow = mix(s.glow, c, a); s.alpha = max(s.alpha, a); }`,
  surface: `s.alpha = 0.0; vec3 body = open(p_body), dark = open(p_dark); float px = max(fwidth(uv.x), fwidth(uv.y)) + 1e-4;
  if (p_fat < 0.0) { float k = p_grow, head = strip.len * smoothstep(0.0, 0.6, k), tail = strip.len * smoothstep(0.35, 1.0, k), f = clamp((uv.x - tail) / max(1.0, head - tail), 0.0, 1.0), w = -p_fat * (0.25 + 0.75 * f) * smoothstep(0.0, 0.12, f), y = uv.y - 9.0 * sin(uv.x * 0.021 + strip.seed) * (1.0 - f * f);
    float d = uv.x > head ? length(vec2(uv.x - head, y)) + p_fat : abs(y) - w; if (uv.x < tail) d = 9.0; float glow = clamp(1.0 - d / 26.0, 0.0, 1.0) * step(tail, uv.x); lay(s, open(p_ring), glow * glow * glow * 0.5); lay(s, dark, clamp((4.0 - d) / px, 0.0, 1.0)); lay(s, body, clamp(-d / px, 0.0, 1.0)); }
  else { vec2 p = (uv - vec2(strip.len * 0.5, 0.0)) / (strip.len / ${2 * HALF}.0); px /= strip.len / ${2 * HALF}.0;
    float d = puddle(p / max(0.05, p_grow)) * p_grow, halo = clamp(1.0 - d / 24.0, 0.0, 1.0);
    lay(s, dark, halo * halo * halo * 0.6); lay(s, dark, clamp((3.2 - d) / px, 0.0, 1.0)); lay(s, body, clamp(-d / px, 0.0, 1.0));
    /* wet: two short lighter bows on the lit side, a deeper edge on the other */
    float a = atan(p.y, p.x); lay(s, mix(body, dark, 0.35), clamp(min(-d, puddle((p - vec2(-5.0, 7.0)) / max(0.05, p_grow)) * p_grow + 1.0) / px, 0.0, 1.0));
    float bow = max(abs(d + 9.5) - 2.4, 13.0 * (abs(a - 2.45) - 0.42) ); bow = min(bow, max(abs(d + 9.5) - 2.4, 13.0 * (abs(a - 1.62) - 0.12))); lay(s, mix(body, vec3(1.0), 0.5), clamp(-bow / px, 0.0, 1.0));
    if (p_lift > 0.0) { float c = ${Math.cos(TURN).toFixed(4)}, n = ${Math.sin(TURN).toFixed(4)}; vec2 q = p - vec2(4.0, -5.0) - vec2(0.3, -0.35) * p_lift; q = vec2(c * q.x + n * q.y, c * q.y - n * q.x); lay(s, mix(body, dark, 0.72), clamp(-max(boxShape(q, vec2(${HW}.0, ${HH - 3}.0), 5.0), d) / px, 0.0, 1.0)); }
    if (p_left >= 0.0) { float R0 = 109.0 * p_grow, r = length(p) - R0, w = p_fat * 0.5, g = 1.0 - p_left, t = fract(atan(p.x, p.y) / 6.2832 + 1.0); /* it runs down like a clock, from the top */
      float e = g * 6.2832, arc = t >= g ? abs(r) : min(length(p - vec2(sin(e), cos(e)) * R0), length(p - vec2(0.0, R0))); if (g < 0.004) arc = abs(r); arc -= w; if (p_left < 0.004) arc = 99.0;
      lay(s, dark, clamp((2.4 - abs(r)) / px, 0.0, 1.0) * 0.75); float h = clamp(1.0 - arc / 16.0, 0.0, 1.0); lay(s, dark, h * h * h * 0.55); lay(s, dark, clamp((3.4 - arc) / px, 0.0, 1.0)); lay(s, open(p_ring), clamp(-arc / px, 0.0, 1.0)); } }
  s.alpha *= p_fade; s.glow *= pow(s.alpha, 2.2);` }) : null;
const lay = (x, y, look, q, scale = 1) => { const p = pal(look), l = HALF * S(look, 'size') * scale; mark && mark.strip({ x: x - l, y, len: l * 2, wide: l * 2, body: p[0], dark: p[1], ...q }); };

/* ---------- the paper. Every corner is worked out here, so it can bend, curl and tear. All of it is one draw call ---------- */
/* the print: a frame, blocks that look like small writing but say nothing, and a night train with a sleepy face and two horns */
function print() { const c = document.createElement('canvas'), W = c.width = 280, H = c.height = 464, g = c.getContext('2d'), RED = '#c8322b', PAPER = '#f6e9c8'; let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647, box = (x, y, w, h) => g.fillRect(x, y, w, h);
  g.fillStyle = PAPER; box(0, 0, W, H); g.strokeStyle = g.fillStyle = RED; g.lineWidth = 9; g.strokeRect(24, 24, W - 48, H - 48); g.lineCap = 'butt';
  /* one made up sign: a few strokes on a grid of three */
  const sign = (x, y, s) => { const w = s * .17; g.lineWidth = w; const at = [0, .5, 1].map(v => w / 2 + v * (s - w)), line = (a, b, d, e) => { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + d, y + e); g.stroke(); }; const k = r() * 4 | 0; line(0, at[k & 1 ? 0 : 1], s, at[k & 1 ? 0 : 1]); line(at[1], 0, at[1], s); if (k > 1) { line(at[0], at[1], at[0], s); line(at[2], at[1], at[2], s); line(0, at[2], s, at[2]); } else { line(at[1], at[1], 0, s); line(at[1], at[1], s, s); } if (r() > .5) line(s * .15, at[0], s * .85, at[0]); };
  box(24, 24, W - 48, 66); g.strokeStyle = PAPER; for (let i = 0; i < 4; i++) sign(50 + i * 48, 39, 36);
  g.strokeStyle = RED; for (const x of [84]) { g.lineWidth = 6; g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 330); g.stroke(); } for (let i = 0; i < 6; i++) sign(41, 106 + i * 37, 27);
  /* the train */
  g.fillStyle = RED; g.beginPath(); g.moveTo(112, 150); g.quadraticCurveTo(96, 122, 108, 102); g.quadraticCurveTo(118, 124, 140, 128); g.lineTo(200, 128); g.quadraticCurveTo(222, 124, 232, 102); g.quadraticCurveTo(244, 122, 228, 150); g.lineTo(236, 270); g.quadraticCurveTo(236, 292, 214, 292); g.lineTo(126, 292); g.quadraticCurveTo(104, 292, 104, 270); g.closePath(); g.fill();
  g.fillStyle = PAPER; g.beginPath(); g.roundRect(120, 152, 100, 66, 14); g.fill(); g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = 'round'; for (const x of [146, 194]) { g.beginPath(); g.arc(x, 192, 14, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
  g.strokeStyle = PAPER; g.lineWidth = 9; g.beginPath(); g.arc(170, 232, 28, Math.PI * .14, Math.PI * .86); g.stroke(); g.fillStyle = PAPER; for (const x of [124, 216]) { g.beginPath(); g.arc(x, 252, 9, 0, 7); g.fill(); }
  g.strokeStyle = g.fillStyle = RED; g.lineCap = 'butt'; for (let i = 0; i < 4; i++) box(108 + i * 34, 302, 22, 9); box(24, 326, W - 48, 7);
  for (let i = 0; i < 3; i++) sign(46 + i * 50, 350, 38); box(204, 350, 30, 78); for (let i = 0; i < 7; i++) box(46 + i * 21, 404, i % 3 ? 8 : 14, 24);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const NX = 6, NY = 16, PER = 9, ROOM = 3200, data = new Float32Array(ROOM * PER), index = new Uint16Array(ROOM * 6), buf = new THREE.InterleavedBuffer(data, PER).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry(), idx = new THREE.BufferAttribute(index, 1).setUsage(THREE.DynamicDrawUsage);
geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); geo.setAttribute('aSpot', new THREE.InterleavedBufferAttribute(buf, 2, 3)); geo.setAttribute('aInfo', new THREE.InterleavedBufferAttribute(buf, 4, 5)); geo.setIndex(idx); geo.setDrawRange(0, 0);
/* aInfo: which part (0 whole, 1 and 2 the halves, 3 a scrap, 4 a red scrap), the hole and the dark line's color (a ticket) or half its size (a scrap) */
const uni = { print: { value: print() }, rim: { value: 0 } }, mat = new THREE.ShaderMaterial({ name: 'ticket paper', side: THREE.DoubleSide, transparent: true, depthWrite: true, uniforms: uni, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec2 aSpot; attribute vec4 aInfo; varying vec2 vQ; varying vec3 vAt; flat varying vec4 vI; void main() { vQ = aSpot; vI = aInfo; vec3 transformed = position; vAt = position;\n#include <project_vertex>\n}',
  fragmentShader: `uniform sampler2D print; uniform float rim; varying vec2 vQ; varying vec3 vAt; flat varying vec4 vI;\n${OPEN}
void main() { vec2 q = vQ, h = vec2(${HW}.0, ${HH}.0); float px = max(fwidth(q.x), fwidth(q.y)) + 1e-4, line = 3.0, torn = 99.0, d; vec3 c;
  vec3 n = normalize(cross(dFdx(vAt), dFdy(vAt))), eye = normalize(cameraPosition - vAt); bool front = vI.w > 0.5 == gl_FrontFacing; if (dot(n, eye) < 0.0) n = -n;
  if (vI.x > 2.5) { h = vec2(vI.y, vI.z); d = max(abs(q.x) - h.x, abs(q.y + q.x * 0.3) - h.y); line = 2.0; c = vI.x > 3.5 ? open(13120043.0) : open(16181704.0); }
  else { vec2 b = abs(q) - h + 4.0; d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 4.0; if (vI.y > 0.0) d = max(d, vI.y - length(q - vec2(0.0, -4.0)));
    if (vI.x > 0.5) { float l = q.y + 4.0 - q.x * 0.35 - (abs(fract(q.x / 13.0) - 0.5) * 13.0 - 3.2); torn = vI.x > 1.5 ? l : -l; d = max(d, -torn); }
    c = front ? texture2D(print, q / h * 0.5 + 0.5).rgb : open(14861471.0); if (torn < 4.5) c = vec3(1.0, 0.97, 0.9); }
  float a = clamp((line - d) / px + 0.5, 0.0, 1.0); if (a < 0.02) discard;
  c *= 0.62 + 0.38 * smoothstep(0.25, 0.8, dot(n, normalize(vec3(-0.35, -0.3, 0.9)))); c = mix(open(vI.x > 2.5 ? rim : vI.z), c, clamp(-d / px + 0.5, 0.0, 1.0));
  vec3 outgoingLight = c; vec4 diffuseColor = vec4(1.0);
  #include <opaque_fragment>
  gl_FragColor = vec4(linearToOutputTexel(vec4(gl_FragColor.rgb, 1.0)).rgb * a, a); }` });
R.mooded(mat, .4); const paper = { model: R.single(geo, mat, 6.4) }; let verts = 0, inds = 0, ink = 0;
const V = new Float32Array(3); let ca, sa, ct, st, bx, by, bz, bs;
const base = (x, y, z, turn, tilt, scale) => { ca = Math.cos(turn); sa = Math.sin(turn); ct = Math.cos(tilt); st = Math.sin(tilt); bx = x; by = y; bz = z; bs = scale; }, put = (a, b, up, qa, qb, i0, i1, i2, i3) => { const y = b * ct - up * st, z = b * st + up * ct, o = verts++ * PER; data[o] = bx + (a * ca - y * sa) * bs; data[o + 1] = by + (a * sa + y * ca) * bs; data[o + 2] = Math.max(11.5, bz + z * bs); data[o + 3] = qa; data[o + 4] = qb; data[o + 5] = i0; data[o + 6] = i1; data[o + 7] = i2; data[o + 8] = i3; };
/* one ticket or half of one. curl: 0 flat, 1 rolled up from its far end. bow: the ends stand up by so much. ear: the near right corner turns up */
function card(x, y, z, turn, tilt, scale, { part = 0, hole = 0, curl = 0, bow = 0, ear = 0, dark = ink } = {}) { if (verts + (NX + 1) * (NY + 1) > ROOM || scale < .02) return; base(x, y, z + HH * Math.sin(Math.abs(tilt)) * scale, turn, tilt, scale); const v0 = verts, w = HW + 4, h = HH + 4;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = (i / NX * 2 - 1) * w, b = (j / NY * 2 - 1) * h; let q = b, up = bow * (b / h) ** 2; if (curl > 0) { const from = h - curl * 2.05 * h, s = b - from; if (s > 0) { const r = 12.5 - s * .045, g = s / 12.5; q = from + Math.sin(g) * r; up += 12.5 - Math.cos(g) * r; } } const e = Math.max(0, (a - b) - (w + h) * .5); up += ear * e * e * .012; put(a, q, up, a, b, part, hole, dark, 1); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = v0 + j * (NX + 1) + i, q = p + NX + 1; index[inds++] = p; index[inds++] = p + 1; index[inds++] = q + 1; index[inds++] = p; index[inds++] = q + 1; index[inds++] = q; } }
function scrap(q, k) { if (verts + 4 > ROOM) return; const s = 1 - smooth(.65, 1, k), a = q.t * q.spin + q.seed; if (s < .05) return; base(q.x, q.y, q.z, a * .6, Math.sin(a) * 1.1, s); const v0 = verts, w = q.w + 3, h = q.h + 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(i * w, j * h - i * w * .3, 0, i * w, j * h - i * w * .3, q.red ? 4 : 3, q.w, q.h, 1); index.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], inds); inds += 6; }

/* ---------- what is going on. on: every ticket there is, by id. bits: vanishings. Everything has its own t on the game's clock ---------- */
let on = new Map(), bits = [], scraps = [], drops = [], stars = [], links = [], plays = [], made = 0;
const near = (x, y, far = 70) => { let best = null, d = far; for (const q of on.values()) { const l = Math.hypot(q.x - x, q.y - y); if (!q.end && l < d) { d = l; best = q; } } return best; };
const fresh = (id, o) => { const q = { id, x: o.x, y: o.y, foe: !!o.foe, look: o.look, t: 0, fly: 0, left: 1, life: 1e9, fed: false, seen: false, end: null, e: 0, seed: ++made % 90 + 1, z: 0, turn: TURN, tilt: 0 }; on.set(id, q); return q; };
const twinkle = (x, y, z, size, look, wait = 0) => { const m = S(look, 'sparkle'); if (m > 0) stars.push({ x, y, z, size: size * S(look, 'size') * Math.min(1.5, m), look, t: -wait, life: .26, turn: rand(-.3, .3) }); };
const drip = (x, y, z, vx, vy, vz, r, life, look, g = 900) => { drops.push({ x, y, z, vx, vy, vz, r, life, look, g, t: 0 }); if (drops.length > 40) drops.shift(); };
const tear = (x, y, z, n, v, m) => { for (let i = 0; i < n; i++) { const a = (i + rand(-.3, .3)) / n * TAU, s = v * rand(.6, 1.1); scraps.push({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(190, 330), t: 0, life: rand(.45, .65), g: 900, w: rand(5, 8) * m, h: rand(6, 10) * m, red: i % 3 === 1, spin: rand(9, 15) * (i % 2 ? 1 : -1), seed: a * 3 }); } if (scraps.length > 48) scraps.splice(0, scraps.length - 48); };
const lamp = (x, y, z, r, look, power) => { const l = S(look, 'light'); if (l > 0 && power > .02) env.light({ x, y, z, r, color: S(look, 'body'), power: power * l }); };

function ticketThrow(o) { const id = o.id ?? 'throw' + ++made, q = fresh(id, o); q.from = o.from || [o.x, o.y, 120]; q.fly = Math.max(.05, o.time ?? .3); q.life = o.life ?? 8; return id; }
function ticketLies(o) { let q = on.get(o.id); if (!q || q.end) { q = near(o.x, o.y, 40); if (q) { on.delete(q.id); q.id = o.id; on.set(o.id, q); } else { q = fresh(o.id, o); q.t = 9; } } q.fed = q.seen = true; q.x = o.x; q.y = o.y; q.foe = !!o.foe; q.look = o.look; q.left = clamp(o.left / (o.of || 8), 0, 1); q.secs = o.left; }
const finish = (o, how) => { let q = near(o.x, o.y); if (!q) { q = fresh('end' + ++made, o); q.t = 9; q.left = 0; } q.end = how; q.e = 0; q.fly = Math.min(q.fly, q.t); if (o.look) q.look = o.look; return q; };
function ticketCome(o) { const q = finish(o, 'come'), m = S(q.look, 'size'), n = 6; q.e = 0; q.split = false; for (let i = 0; i < n; i++) { const a = (i + rand(-.3, .3)) / n * TAU, v = rand(120, 230) * m; drip(q.x + Math.cos(a) * 46 * m, q.y + Math.sin(a) * 30 * m, 70 * m, Math.cos(a) * v * 1.5, Math.sin(a) * v, rand(260, 460) * m, rand(6, 11) * m, rand(.34, .5), q.look, 1300); drops[drops.length - 1].t = -.16; } twinkle(q.x + 62 * m, q.y, 190 * m, 30, q.look, .1); twinkle(q.x - 78 * m, q.y, 120 * m, 19, q.look, .17); tear(q.x, q.y, 40, Math.round(S(q.look, 'scraps') / 2), 170 * m, m); }
function ticketGone(o) { finish(o, 'gone'); }
function ticketGo(o) { bits.push({ x: o.x, y: o.y, look: o.look, t: 0, seed: ++made % 90 + 1, shut: false }); if (bits.length > 12) bits.shift(); if (o.to && Math.hypot(o.to[0] - o.x, o.to[1] - o.y) > 60) links.push({ x: o.x, y: o.y, to: o.to, look: o.look, t: -.07, seed: made % 6 }); }

/* ---------- one ticket: in the air, lying, and its three endings ---------- */
const pathAt = (q, t) => { const k = clamp(t / q.fly, 0, 1), f = q.from, arc = S(q.look, 'arc'); return [f[0] + (q.x - f[0]) * k, f[1] + (q.y - f[1]) * k, f[2] + (14 - f[2]) * k * k + arc * 4 * k * (1 - k) * .8]; };
function ticket(q, dt) { const { look } = q; ink = pal(look)[1]; const m = S(look, 'size'), c = m * S(look, 'card'), ring = int(S(look, q.foe ? 'foe' : 'own'));
  if (q.end) { q.e += dt; return ending(q, m, c, ring); }
  if (q.t < q.fly) { const [x, y, z] = pathAt(q, q.t), k = q.t / q.fly, turn = TURN - TAU * S(look, 'spins') * (1 - k); card(x, y, z, turn, .16 * Math.sin(k * 9), c * (.42 + .58 * smooth(0, .75, k)), { bow: 7 * (1 - k) }); lamp(x, y, z, 170 * m, look, .5);
    /* a short streak of goo behind it, along the way it really came */
    if (goo()) { G.open(x, y, z, pal(look)); const n = 9; for (let i = 0; i < n; i++) { const f = i / (n - 1), p = pathAt(q, q.t - .042 - f * .1), w = Math.sin(q.t * 40 - f * 6) * 7 * f; if (q.t - .042 - f * .1 < 0) break; G.dot(p[0] - x, (p[1] - y) * UP + (p[2] - z) * HIGH + w, (15 * (1 - f) ** .8 + .4) * m * smooth(0, .3, k + .12), !i); } G.close(24, .55); }
    return; }
  /* it slaps down, jumps once, and settles. The puddle opens a little too far and from then on lies still */
  const a = q.t - q.fly; if (!q.hit) { q.hit = true; if (q.fly && a < .1) for (let i = 0; i < 5; i++) { const b = i / 5 * TAU + .5, v = 190 * m; drip(q.x + Math.cos(b) * 50, q.y + Math.sin(b) * 40, 14, Math.cos(b) * v, Math.sin(b) * v, rand(120, 220), rand(5, 8) * m, .28, look); } }
  const settle = smooth(.12, .34, a), hop = a < .15 ? Math.sin(a / .15 * Math.PI) * 20 * m : 0, breath = Math.sin(a * 2.5) * S(look, 'breath') * settle, lift = (S(look, 'lift') + breath) * settle, k = clamp(a / .16, 0, 1), grow = q.fly ? (k < .7 ? out(k / .7) * 1.1 : 1.1 - .1 * smooth(.7, 1, k)) : 1, secs = q.fed ? q.secs : q.life - a;
  /* the last two seconds the ring blinks */
  const late = secs < 2 && secs > 0 && Math.sin(secs * 15) > .25; q.z = 12 + hop + lift * m; q.tilt = S(look, 'tilt') / 57.3 * settle + breath * .004;
  lay(q.x, q.y, look, { ring: late ? 0xffffff : ring, grow, left: q.left, lift: (q.fade ?? 1) < 1 ? 0 : Math.max(1, lift + hop), fat: S(look, 'ring'), seed: q.seed, age: q.t, fade: q.fade ?? 1 }); card(q.x, q.y, q.z, TURN, q.tilt, c * smooth(.1, 1, q.fade ?? 1), {  ear: .75 + .25 * Math.sin(a * 2.5 + 1), bow: a < .15 ? 9 * (1 - a / .15) : 0 }); }
function ending(q, m, c, ring) { const { look, e } = q;
  if (q.end === 'gone') { const T = .5, k = e / T; if (k >= 1) return true; const roll = smooth(0, .62, k), s = 1 - smooth(.72, 1, k); lay(q.x, q.y, look, { grow: 1, left: -1, lift: roll < .5 ? 10 : 0, seed: q.seed, age: q.t, fade: 1 - smooth(.45, 1, k) }); card(q.x, q.y - 20 * roll * c, q.z || 14, TURN - .5 * smooth(.5, 1, k), (q.tilt || .3) * (1 - roll), c * s, { curl: roll }); return; }
  /* come: the hole snaps through, goo and whoever travels come up out of it, the two halves flutter off */
  const T = S(look, 'comeTime'), k = e / T; if (k >= 1.3) return true;
  lay(q.x, q.y, look, { ring, grow: 1, left: e < .05 ? q.left : -1, lift: e < .07 ? 10 : 0, fat: S(look, 'ring'), seed: q.seed, age: q.t, fade: 1 - smooth(.5, 1.3, k) }); lamp(q.x, q.y, 70, 330 * m, look, 1.7 * (1 - smooth(.1, .9, k)));
  const P = .085, h = e / P; if (h < 1) card(q.x, q.y, 12 + 6 * (1 - h), TURN, .2 * (1 - h), c * (1 + .12 * Math.sin(h * Math.PI)), { hole: 20 * (1 + .3 * Math.sin(Math.min(1, h * 1.3) * Math.PI)), bow: 12 * h });
  else { const t = e - P, f = clamp(t / (T * 1.05), 0, 1), far = out(f), s = c * (1 - smooth(.72, 1, f)); for (const p of [1, 2]) { const d = p === 1 ? -1 : 1, z = 14 + (150 * f - 150 * f * f) * m * 1.5 + 14 * Math.abs(Math.sin(t * 13)); card(q.x + d * (18 + 105 * far) * m, q.y + d * (6 + 26 * far) * m, z, TURN - d * (.5 * far + .5 * Math.sin(t * 9)), .3 + .75 * Math.sin(t * 12 + p * 2) * smooth(0, .15, t), s, { part: p, hole: 20, bow: 16 * Math.sin(t * 15) }); } }
  /* the burst: fat fingers of goo that shoot up, lean out, and drop */
  const b = S(look, 'burst') * m; if (b > 0 && e > .07 && goo()) { const t = e - .07, f = clamp(t / (T * .8), 0, 1), wide = b * (20 + 66 * out(f / .55)), up = b * out(f / .3) * (1 - smooth(.4, .95, f)), fat = b * (1 - smooth(.5, .9, f)) * (1 - .35 * out(f / .5)); if (fat > .2 * b) { G.open(q.x, q.y, 14, pal(look));
    /* a crown, like a drop falling into milk: a wall of goo that runs outward, with short fat drops flung out all round. Never tall ones at the back only: that looked like a hand. The middle is open, so whoever comes up out of it is seen at once */
    for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; G.dot(Math.cos(a) * wide, Math.sin(a) * wide * UP + up * 16, 17 * fat, !i); }
    for (let i = 0; i < 9; i++) { const n = Math.sin(q.seed * 5.3 + i * 2.6), a = (i + .22 * n) / 9 * TAU + q.seed, c = Math.cos(a), d = Math.sin(a) * UP, h = up * 15, z = (13.5 + 2.5 * n) * fat, w = wide + b * (44 + 13 * n) * out(f / .42), y = up * 16; G.dot(c * wide, d * wide + y, z * 1.45, true); G.dot(c * (wide + w) * .5, d * (wide + w) * .5 + y + h * .6, z * .7); G.dot(c * w, d * w + y + h, z * (.8 + .3 * smooth(.05, .4, f))); }
    G.close(28 * m, .6 * Math.min(1, fat / b * 1.5)); } } }

/* ---------- the vanishing: two halves of a suitcase made of goo, open wide, snap shut over whoever stands there and fall flat. Its teeth are the seam ---------- */
function vanish(q) { const { look } = q, T = S(look, 'goTime'), k = q.t / T, m = S(look, 'size'), s = m * S(look, 'case'); lay(q.x, q.y, look, { grow: .9 * out(k / .3), left: -1, seed: q.seed, age: q.t, fade: 1 - smooth(1, 2.4, k) }, .85); if (k > 2.4) return true;
  if (!q.shut && k > .44) { q.shut = true; tear(q.x, q.y, 110 * s, Math.round(S(look, 'scraps')), 210 * m, m); twinkle(q.x + 74 * s, q.y, 165 * s, 30, look); for (let i = 0; i < 4; i++) { const a = [-.3, .3, Math.PI - .3, Math.PI + .3][i]; drip(q.x + Math.cos(a) * 70 * s, q.y, 80 * s, Math.cos(a) * 300 * m, Math.sin(a) * 160, rand(20, 160), rand(6, 9) * m, .26, look); } }
  if (k >= 1 || !goo()) return; lamp(q.x, q.y, 70, 260 * m, look, 1.3 * (1 - k)); const gape = 1 - clamp(k / .44, 0, 1) ** 2.2, slam = k > .44 ? Math.sin(clamp((k - .44) / .2, 0, 1) * Math.PI) : 0, flat = smooth(.66, 1, k), big = .55 + .45 * out(k / .2), wx = s * big * (1 + .13 * slam) * (1 - .45 * flat), wy = 1.1 * s * big * (1 - .13 * slam) * (1 - .93 * flat), drop = -44 * flat * s;
  for (const j of [-1, 1]) { const g = gape * (j > 0 ? 1.15 : -.42), c = Math.cos(g), n = Math.sin(g), dot = (x, y, r, start) => { x += 78; const a = c * x - n * y - 78, b = n * x + c * y; G.dot(a * wx, b * wy + drop, r * s * big * (1 - .75 * flat), start); }; G.open(q.x, q.y, 76 * s, pal(look));
    dot(-57, j * 42, 22, true); dot(57, j * 42, 22); dot(-60, j * 21, 18, true); dot(60, j * 21, 18); dot(-40, j * 30, 24, true); dot(40, j * 30, 24);
    if (j > 0) { dot(-21, 58, 8, true); dot(-19, 82, 7); dot(19, 82, 7); dot(21, 58, 8); for (const d of [-1, 1]) { dot(d * 62, 52, 14, true); dot(d * 74, 76, 6.5); dot(d * 70, 90, .6); }
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 27; dot(x, 10, 10.5, true); dot(x + 1, -13, 1); } }
    G.close(j > 0 ? 34 * m : 26 * m, .6 * (1 - flat)); } }

/* world.js, once a picture */
function ticketStep(dt, items) { verts = inds = 0; uni.rim.value = int(F('tk.dark')); for (const p of plays) p(dt); plays = plays.filter(p => !p.done);
  for (const [id, q] of on) { q.t += dt; if (!q.end) { if (q.fed) { q.fade = q.seen ? 1 : (q.fade ?? 1) - dt / .15; if (q.fade <= 0) { on.delete(id); continue; } } else { q.left = clamp(1 - (q.t - q.fly) / q.life, 0, 1); if (q.left <= 0 && q.t > q.fly) { q.end = 'gone'; q.e = 0; } } q.seen = false; } if (ticket(q, dt)) on.delete(id); }
  for (const q of links) { q.t += dt; const k = q.t / .2; if (k <= 0 || k >= 1) continue; const dx = q.to[0] - q.x, dy = q.to[1] - q.y, p = pal(q.look); mark && mark.strip({ x: q.x, y: q.y, dx, dy, len: Math.hypot(dx, dy), wide: 110 * S(q.look, 'size'), body: p[0], dark: p[1], ring: p[3], grow: k, fat: -17 * S(q.look, 'size'), seed: q.seed, age: q.t, fade: 1 }); } links = links.filter(q => q.t < .2);
  bits = bits.filter(q => { q.t += dt; return !vanish(q); });
  for (const q of scraps = fly(scraps, dt, { drag: 1.5, lift: .5, floor: 13 })) scrap(q, q.t / q.life);
  if (goo()) { for (const q of drops = fly(drops, dt)) { const k = q.t / q.life, r = q.r * (1 - k * k), u = q.vx, w = q.vy * UP + q.vz * HIGH, l = Math.hypot(u, w) || 1, s = r * (1.1 + Math.min(1.6, l / 260)); if (r < .6 || q.z < 0) continue; G.open(q.x, q.y, q.z, pal(q.look)); G.dot(0, 0, r, true); G.dot(-u / l * s, -w / l * s, r * .12); G.close(20, .4 * (1 - k)); }
    for (const q of stars) { q.t += dt; if (q.t > 0 && q.t < q.life) { const k = q.t / q.life; G.twinkle(q.x, q.y, q.z, q.size * (k < .3 ? .3 + k / .3 * .7 : 1 - smooth(.3, 1, k)), q.turn + k * .7, pal(q.look)); } } stars = stars.filter(q => q.t < q.life); G.frame(); }
  if (cold) { cold--; base(0, 0, -900, 0, 0, 1); for (let i = 0; i < 3; i++) put(i, i % 2, -900, 0, 0, 3, 1, 1, 1); index.set([verts - 3, verts - 2, verts - 1], inds); inds += 3; } // the first pictures draw one triangle nobody sees, so the shader is ready before the first throw
  geo.setDrawRange(0, inds); if (inds) { buf.clearUpdateRanges(); buf.addUpdateRange(0, verts * PER); buf.needsUpdate = true; idx.clearUpdateRanges(); idx.addUpdateRange(0, inds); idx.needsUpdate = true; items.push(paper); } }
let cold = 4;
const ticketClear = () => { on.clear(); bits = []; scraps = []; drops = []; stars = []; links = []; plays = []; };

/* in the library (library.js) */
const play = f => { let t = 0, n = 0; const p = dt => { while (n < f.length && t >= f[n][0]) f[n++][1](); if (n >= f.length) p.done = true; t += dt; }; plays.push(p); };
const spots = p => { const u = p.u || { x: p.x - p.dx * 170, y: p.y - p.dy * 170 }, x = u.x + p.dx * 430, y = u.y + p.dy * 430; return { u, x, y, from: [u.x + p.dx * 55 - p.dy * 20, u.y + p.dy * 55 + p.dx * 20, 105] }; };
const whole = foe => p => { const { u, x, y, from } = spots(p); let a, b; play([[0, () => ticketThrow({ from, x, y, life: 4, foe })], [1.6, () => { a = u.x; b = u.y; ticketGo({ x: a, y: b, to: [x, y] }); }], [1.85, () => ticketCome({ x, y })]]); };
env.lib({ name: 'Travel ticket, the whole move', kind: 'Magic', use: 'ticketThrow({ id, from: [x, y, z], x, y, time: .3, life: 8, foe, look }), then ticketLies({ id, x, y, left, of, foe, look }) every picture, ticketGo({ x, y, to: [x, y], look }) where he vanishes, ticketCome({ x, y, look }) at the ticket', play: whole(false) });
env.lib({ name: 'Travel ticket, an enemy\'s', kind: 'Magic', use: 'the same with foe: true', play: whole(true) });
env.lib({ name: 'Travel ticket, waiting, both teams', kind: 'Magic', use: 'ticketLies({ id, x, y, left, of: 8, foe, look }) every picture, on its own: how someone sees it who was not there for the throw', play: p => { const { u } = spots(p), key = 'both' + ++made; let t = 0; const f = dt => { if (t > 5) { f.done = true; ticketGone({ x: u.x - 190, y: u.y - 260 }); return; } for (const d of [0, 1]) ticketLies({ id: key + d, x: u.x - 190 + d * 380, y: u.y - 260, left: 7 - t - d * 2, of: 8, foe: !!d }); t += dt; }; plays.push(f); } });
env.lib({ name: 'Travel ticket, never used', kind: 'Magic', use: 'ticketGone({ x, y, look }), or let the life of ticketThrow run out', play: p => { const { x, y, from } = spots(p); ticketThrow({ from, x, y, life: 3 }); } });
env.lib({ name: 'Goo suitcase snaps shut', kind: 'Magic', use: 'ticketGo({ x, y, look })', play: p => ticketGo({ x: p.x, y: p.y }) });
return { ticketThrow, ticketLies, ticketGo, ticketCome, ticketGone, ticketStep, ticketClear }; };
