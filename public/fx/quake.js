'use strict';
/* A stomp that makes the street buzz, for any champion: a crown of short bright spikes and a few dark chunks at the foot, then ripples one after the other, drawn by hand, that race out to the edge of a lopsided oval and tremble there like the skin of a struck drum. Violet smoke curls over where they stop, and cracks in the same oval stay for a while.
     quake({ x, y, dx, dy, reach = 420, look })   once, as the foot lands. x, y: the foot, dx, dy: the way they face, reach: how far it goes at its farthest
     quakeEdge(a)                                 how far it goes at angle a from the way they face (radians, to the left is plus), as a share of reach. Always the same shape. Also there without a page: require('./public/fx/quake.js').quakeEdge
     quakeStep(dt, items), quakeClear()           world.js
   look: whatever should differ from the sliders under Quake in Effects, by the same names: { buzz: 20, body: '#3ddc6a' }. Keep one look and hand over the same one every time.
   The ripples are one shader on the street (ground.js), the spikes, chunks and curls one mesh, the mark is made by cracks.js. Drawing only, on the game's clock */
{
/* the oval: a middle size and waves round it, [how many round, how much, turned by]. It goes far ahead, a bit to the left, has a flat right side and a dent behind */
const OVAL = [[1, .225, .3], [2, .07, .62], [3, .038, -.6], [5, .024, 1.1]], MID = .7;
const raw = a => { let r = MID; for (const [n, k, t] of OVAL) r += k * Math.cos(n * (a - t)); return r; };
let most = 0; for (let i = 0; i < 720; i++) most = Math.max(most, raw(i / 720 * Math.PI * 2));
const quakeEdge = a => raw(a) / most;
if (typeof module !== 'undefined' && module.exports) module.exports = { quakeEdge };
if (typeof window !== 'undefined') (window.Effects ||= {}).quake = env => {
const { R, PITCH, clamp, fx, mixc, toHex, hex, crackle } = env, THREE = R.three, TAU = Math.PI * 2, UP = Math.sin(PITCH), HIGH = Math.cos(PITCH), F = window.FX.get;
fx('Quake', [['quake.line', 'Ripples: thickness', 21, 2, 50, .5, ' units'], ['quake.ripples', 'Ripples: how many', 4, 1, 4, 1, ''], ['quake.buzz', 'Ripples: how hard they tremble', 15, 0, 50, .5, ' units'], ['quake.waves', 'Ripples: waves in the trembling, all round', 34, 6, 80, 1, ''], ['quake.speed', 'Speed of all of it', 1, .2, 3, .05, ' x'],
  ['quake.spikes', 'Spikes at the foot', 1, 0, 2.5, .05, ' x'], ['quake.chunks', 'Chunks thrown up', 7, 0, 16, 1, ''], ['quake.curls', 'Smoke curls at the edge', 19, 0, 32, 1, ''], ['quake.curl', 'Smoke curls: size', 88, 10, 180, 1, ' units'], ['quake.light', 'Light on the street', .8, 0, 3, .05, ' x'],
  ['quake.body', 'Color', '#c25cff', 0, 0, 0, 'color'], ['quake.dark', 'Dark line color', '#2c0a5c', 0, 0, 0, 'color'], ['quake.bright', 'Shine color', '#e9a4ff', 0, 0, 0, 'color'], ['quake.glow', 'Glow color', '#2f0e96', 0, 0, 0, 'color'], ['quake.smoke', 'Smoke color', '#7a35c4', 0, 0, 0, 'color']]);
fx('Quake: cracks', [['quake.stay', 'How long they stay', 3.6, 0, 20, .1, ' s'], ['quake.fadeTime', 'Time to fade out', 1.3, .05, 5, .05, ' s'], ['quake.rays', 'Cracks running out', 15, 4, 40, 1, ''], ['quake.middle', 'Thickness of the biggest crack', 22, 1, 60, .5, ' units'], ['quake.wide', 'Crack thickness', 1.25, .2, 4, .05, ' x'], ['quake.gaps', 'Missing pieces', .55, 0, 2.5, .05, ' x'], ['quake.cCold', 'Crack color, cold', '#1f1036', 0, 0, 0, 'color']]);
const S = (look, k) => look && look[k] != null ? look[k] : F('quake.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rand = (a, b) => a + Math.random() * (b - a), num = h => parseInt(h.slice(1), 16);
/* the colors of a look. With only body given the others are made from it */
const colors = look => { const own = look && look.body, b = own && hex(own), c = (k, to, much) => look && look[k] || (own ? toHex(mixc(b, to, much)) : F('quake.' + k)); return { body: S(look, 'body'), dark: c('dark', [.02, 0, .08], .82), bright: c('bright', [1, 1, 1], .6), glow: c('glow', [.05, 0, .35], .5), smoke: c('smoke', [.05, 0, .2], .4) }; };

/* ---------- the ripples, on the street. T: how long the first one runs. Each next one starts later, stops sooner and is weaker ---------- */
const T = .27, LATE = .08, STOP = [1, .79, .58, .38], POWER = [1, .74, .54, .4], REST = .46, WAVES = T + LATE * 3 + REST;
const HEAD = `
const float STOP[4] = float[4](${STOP.map(v => v.toFixed(2)).join(', ')}), POWER[4] = float[4](${POWER.map(v => v.toFixed(2)).join(', ')});
float oval(float a) { return (${MID.toFixed(3)}${OVAL.map(([n, k, t]) => ` + ${k.toFixed(4)} * cos(${n.toFixed(1)} * (a - ${t < 0 ? '(' + t.toFixed(3) + ')' : t.toFixed(3)}))`).join('')}) / ${most.toFixed(5)}; }
vec3 rgb(float c) { return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
vec3 lin(vec3 s) { return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }
/* a value that goes in straight lines between n knots round the circle: that is what makes an edge look cut or drawn, not wavy */
float knots(float turn, float n, int row) { float x = turn * n, i = floor(x); return mix(hash(ivec2(int(mod(i, n)), row), strip.seed), hash(ivec2(int(mod(i + 1.0, n)), row), strip.seed), x - i); }
void over(inout vec4 c, vec3 col, float a) { c = vec4(col * a + c.rgb * (1.0 - a), a + c.a * (1.0 - a)); }`;
const LOOK = `vec2 p = vec2(uv.x - strip.len * 0.5, uv.y); float l = length(p), a = atan(p.y, p.x), e = oval(a), edge = e * p_reach, r = l / edge;
if (r > 1.25) { s.alpha = 0.0; return; }
float turn = fract(a / 6.28318), t = strip.age, px = max(fwidth(p.x), fwidth(p.y)), slope = (oval(a + 0.02) - e) / 0.02 / e, straight = 1.0 / sqrt(1.0 + slope * slope); vec4 c = vec4(0.0);
float waves = floor(p_waves), many = floor(fract(p_waves) * 10.0 + 0.5); // two numbers in one: a surface has room for eight
vec3 body = rgb(p_body), dark = rgb(p_dark), bright = rgb(p_bright), deep = rgb(p_glow);
{ float run = clamp(t / ${T.toFixed(3)}, 0.0, 1.0), front = 1.0 - pow(1.0 - run, 2.3), in1 = step(r, front); over(c, deep, in1 * (0.12 + 0.36 * pow(clamp(r / max(front, 0.01), 0.0, 1.0), 3.0)) * (1.0 - smoothstep(${(T * .8).toFixed(3)}, ${(T + .3).toFixed(3)}, t))); } // the street goes dark behind the first one
for (int i = 3; i >= 0; i--) { if (float(i) >= many) continue; float fi = float(i), age = t - fi * ${LATE.toFixed(3)}; if (age <= 0.0) continue;
  float T1 = ${T.toFixed(3)} * (0.45 + 0.55 * STOP[i]), run = clamp(age / T1, 0.0, 1.0), after = max(0.0, age - T1), gone = after / ${REST.toFixed(3)}; if (gone >= 1.0) continue;
  float at1 = STOP[i] * (1.0 - pow(1.0 - run, 2.3)), d = (r - at1) * edge * straight; if (abs(d) > p_line * 2.2 + p_buzz * 2.0 + 40.0) continue;
  /* the trembling: waves that stand still along the line and swing in and out, many times a second. It is hardest as the ripple stops, then dies out */
  float n = floor(waves * (0.3 + 0.7 * STOP[i]) + 0.5), swing = (0.7 + 0.5 * smoothstep(0.75, 1.0, run)) * exp(-after / 0.17) * mix(1.0, POWER[i], 0.6) * smoothstep(0.1, 0.5, at1), beat = 6.28318 * age * 14.0 + fi * 1.9;
  float big = 0.55 + 0.9 * knots(turn, 9.0, 70 + i), stand = sin(a * n + fi * 2.1) * cos(beat) * big + 0.38 * sin(a * floor(n * 1.7) + 1.3 + fi) * cos(beat * 1.43 + 0.8); d -= stand * swing * p_buzz * (0.4 + 0.6 * e);
  /* drawn again a few times on the way, never quite the same: both edges are cut by themselves, it breaks, and some places are two strokes next to each other */
  int page = i * 40 + int(floor(age * 13.0)) * 7; float thin = POWER[i] * (1.0 - gone) * (0.55 + 0.45 * run), w = p_line * thin * (0.5 + 0.5 * smoothstep(0.0, 0.35, at1));
  float fat = knots(turn, 13.0, page) * 0.75 + knots(turn, 31.0, page + 1) * 0.45, hole = knots(turn, 17.0, page + 2), cut = mix(0.2, 0.8, gone * gone + 0.15 * fi * gone);
  float outer = w * (0.28 + 0.5 * fat + 0.22 * knots(turn, 67.0, page + 3)), inner = w * (0.05 + 1.5 * fat * fat + 0.3 * knots(turn, 53.0, page + 4)), shut = smoothstep(cut - 0.1, cut + 0.12, hole);
  outer = outer * shut - (1.0 - shut) * 2.0; inner = inner * shut - (1.0 - shut) * 2.0; float q = max(d - outer, -d - inner);
  float gap = step(0.6, knots(turn, 11.0, page + 5)) * w; if (gap > 0.0) q = max(q, gap * 0.13 - abs(d + inner * 0.45 + (knots(turn, 23.0, page + 6) - 0.5) * w * 0.3));
  float rim = 1.6 + 1.6 * POWER[i], halo = clamp(1.0 - max(q, 0.0) / 34.0, 0.0, 1.0); over(c, deep, halo * halo * halo * 0.55 * POWER[i] * (1.0 - gone));
  over(c, dark, clamp((rim - q) / px + 0.5, 0.0, 1.0)); vec3 ink = mix(body, bright, i == 0 ? 0.75 : 0.35 - 0.1 * fi); ink = mix(ink, vec3(1.0), i == 0 ? 0.55 * (1.0 - smoothstep(0.0, 0.5, gone)) : 0.0); over(c, ink, clamp(-q / px + 0.5, 0.0, 1.0));
  if (i < 2) over(c, body, clamp((-d - inner * 0.35) / px + 0.5, 0.0, 1.0) * clamp((-q - 1.0) / px, 0.0, 1.0)); } // the inner side in the full color
/* the flash under the foot: a flat star with uneven points */
{ float k = t / 0.17; if (k < 1.0) { float point = abs(fract(turn * 13.0 + 0.4 * knots(turn, 7.0, 90)) * 2.0 - 1.0), R0 = p_reach * (0.1 + 0.24 * point * point * (0.45 + 0.8 * knots(turn, 13.0, 91))) * (0.55 + 0.45 * smoothstep(0.0, 0.2, k)) , q = l - R0 * (1.0 - smoothstep(0.35, 1.0, k)); over(c, dark, clamp((3.0 - q) / px, 0.0, 1.0)); over(c, body, clamp(-q / px + 0.5, 0.0, 1.0)); over(c, bright, clamp((-q - R0 * 0.12) / px, 0.0, 1.0)); over(c, vec3(1.0), clamp((-q - R0 * 0.3) / px, 0.0, 1.0)); } }
s.base = vec3(0.0); s.glow = lin(c.rgb); s.alpha = c.a;`;
let ground = null; const street = () => ground || (ground = window.Ground ? Ground.of(R).surface({ name: 'quake', order: 5.5, z: 10.5, params: { reach: 420, line: 21, buzz: 15, waves: 34.4, body: 0, dark: 0, bright: 0, glow: 0 }, head: HEAD, surface: LOOK }) : null);

/* ---------- what stands up: spikes, chunks and curls. Ribbons with a dark line round them, turned to the camera, and flat colored triangles ---------- */
const CAP = 30000, SIZE = 9, buf = new THREE.InterleavedBuffer(new Float32Array(CAP * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage), A = buf.array, geo = new THREE.BufferGeometry(); let n = 0;
[['position', 3, 0], ['edge', 3, 3], ['tint', 3, 6]].forEach(([k, w, at]) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at))); geo.setDrawRange(0, 0);
const model = R.single(geo, new THREE.ShaderMaterial({ name: 'quake', transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec3 edge, tint; varying vec3 vE; flat varying vec3 vBody, vDark, vBright; vec3 rgb(float c) { return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
void main() { vE = edge; vBody = rgb(tint.x); vDark = rgb(tint.y); vBright = rgb(tint.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  /* vE: how far across, half the width there, and how deep the shine goes (0 for none, below 0 for the shaded side only) */
  fragmentShader: `varying vec3 vE; flat varying vec3 vBody, vDark, vBright; void main() { if (vE.y > 900.0) { gl_FragColor = vec4(vBody, 1.0); return; }
  float px = max(fwidth(vE.x), 1e-3), d = abs(vE.x) - vE.y, a = clamp((1.0 - (abs(vE.x) - vE.y) / RIM) * RIM / px, 0.0, 1.0); vec3 c = mix(vDark, vBody, clamp(-d / px + 0.5, 0.0, 1.0));
  if (vE.z > 0.0) { c = mix(c, vBright, clamp((-d - vE.y * (1.0 - vE.z)) / px + 0.5, 0.0, 1.0)); c = mix(c, vec3(1.0), clamp((-d - vE.y * (1.35 - vE.z)) / px, 0.0, 1.0)); }
  else if (vE.z < 0.0) { float in1 = clamp((-d - 0.5) / px, 0.0, 1.0); c = mix(c, mix(vBody, vDark, 0.45), in1 * clamp((-vE.x - vE.y * 0.15) / px, 0.0, 1.0)); c = mix(c, vBright, in1 * clamp((vE.x - vE.y * 0.38) / px, 0.0, 1.0) * clamp((vE.y * 0.74 - vE.x) / px, 0.0, 1.0) * clamp((vE.y - 5.0) / px, 0.0, 1.0)); }
  gl_FragColor = vec4(c * a, a); }`.replace(/RIM/g, '2.6') }), 7);
const RIM = 2.6, corner = (x, y, z, e, w, s, c) => { if (n >= CAP) return; const i = n++ * SIZE; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = e; A[i + 4] = w; A[i + 5] = s; A[i + 6] = c[0]; A[i + 7] = c[1]; A[i + 8] = c[2]; };
/* a ribbon through U, V (right and up on a card at x, y, z that faces the camera), W half its width. m spots */
const U = new Float32Array(40), V = new Float32Array(40), W = new Float32Array(40);
function ribbon(x, y, z, m, shine, c) { let ox = 0, oy = 0, pw = 0; for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), dx = U[b] - U[a], dy = V[b] - V[a], l = Math.hypot(dx, dy) || 1, k = Math.max(0, W[i]) + RIM + .6, nx = -dy / l * k, ny = dx / l * k;
  if (i) { const j = i - 1, g = Math.max(0, W[i]) + RIM + .6, h = Math.max(0, pw) + RIM + .6, P = (u, v, e, w) => corner(x + u, y + v * UP, z + v * HIGH, e, w, shine, c); if (Math.max(W[i], W[j]) > 2.4) { P(U[j] + ox, V[j] + oy, h, pw); P(U[j] - ox, V[j] - oy, -h, pw); P(U[i] + nx, V[i] + ny, g, W[i]); P(U[j] - ox, V[j] - oy, -h, pw); P(U[i] - nx, V[i] - ny, -g, W[i]); P(U[i] + nx, V[i] + ny, g, W[i]); } }
  ox = nx; oy = ny; pw = Math.max(0, W[i]); } }

/* spikes: a crown round the foot. Where each stands (turns, 0 to the right of the picture), how tall and how much it leans out. The tall ones stand behind, so they frame whoever stomps, the short ones in front */
const SPIKES = [[.29, 250, .16], [.17, 185, .5], [.4, 170, .55], [.06, 105, 1.05], [.52, 120, 1.0], [.62, 62, 1.2], [.92, 70, 1.15], [.76, 40, .3]];
function spike(q, i, c) { const [turn, tall, lean] = SPIKES[i], t = q.t - i % 3 * .012, m = S(q.look, 'spikes'), k = (t - .1) / (.13 + i % 3 * .03); if (t <= 0 || k >= 1 || m <= 0) return; const up = 1 - (1 - clamp(t / .05, 0, 1)) ** 2.5, a = turn * TAU, H = tall * m * (.35 + .65 * up), from = smooth(0, 1, k) * .85, thick = (21 + tall * .075) * m * (1 - .75 * clamp(k, 0, 1)), s = Math.cos(a), M = 12;
  for (let j = 0; j < M; j++) { const f = from + (1 - from) * j / (M - 1), g = j / (M - 1); U[j] = s * lean * H * (f * .55 + f * f * .45); V[j] = H * f * (1 - .1 * lean) - 4; W[j] = thick * (k > 0 ? Math.min(1, g / .25) ** .7 : 1) * (1 - g) ** 1.45; } ribbon(q.x + s * 40 * m, q.y + Math.sin(a) * 34 * m, 0, M, .82, c); }
/* chunks of street: lumps with flat sides, dark, one side catching the light */
const ROCK = [[0, 0, 1], [1, .1, .2], [.2, .95, .1], [-.9, .3, .25], [-.45, -.9, .15], [.6, -.75, .1], [.1, 0, -.9]], FACES = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 1], [6, 2, 1], [6, 3, 2], [6, 4, 3], [6, 5, 4], [6, 1, 5]];
function chunk(g, q) { const t = q.t - .02; if (t < 0 || t >= g.life) return; const z = g.vz * t - 1500 * t * t; if (z < -g.r) return; const k = g.r * (1 - smooth(.7, 1, t / g.life)), c1 = Math.cos(g.turn + t * g.spin), s1 = Math.sin(g.turn + t * g.spin), c2 = Math.cos(t * g.spin * .8), s2 = Math.sin(t * g.spin * .8), x = q.x + g.x + g.vx * t, y = q.y + g.y + g.vy * t;
  const P = ROCK.map(([a, b, c], i) => { const w = k * g.odd[i]; a *= w; b *= w * .8; c *= w * .9; const u = a * c1 - b * s1, v = a * s1 + b * c1; return [u * c2 + c * s2, v, c * c2 - u * s2]; });
  for (const [a, b, c] of FACES) { const p = P[a], o = P[b], r = P[c], ux = o[0] - p[0], uy = o[1] - p[1], uz = o[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (-ny * HIGH + nz * UP <= 0) continue; // sees away from the camera
    const lit = -nx * .55 + nz * .6 + .1, col = q.rock[lit > .55 ? 2 : lit > .12 ? 1 : 0]; for (const w of [p, o, r]) corner(x + w[0], y + w[1], z + w[2], 0, 999, 0, col); } }
/* a curl of smoke: a tail along the street that swells, rears up and falls over outward like a wave */
function curl(g, q, c) { const t = q.t - g.wait; if (t <= 0 || t >= g.life) return; const grow = 1 - (1 - clamp(t / .15, 0, 1)) ** 2.4, k = clamp((t - g.life * .42) / (g.life * .58), 0, 1), M = 30, z = g.size * (.45 + .55 * grow), len = .35 + .65 * grow; let u = -z * .62, v = -z * .1, h = .12;
  for (let j = 0; j < M; j++) { const f = j / (M - 1), s = f * len, up = smooth(0, .4, s) * 1.25, down = Math.max(0, s - .34) / .66, step = z * .108 * (1 - .66 * s) * (1 + .15 * k); h = .12 + up - down ** .9 * (5.1 + k * .8);
    U[j] = u * g.way; V[j] = v; u += Math.cos(h) * step; v += Math.sin(h) * step; const end = Math.min(1, (1 - f) / .09) ** .5; W[j] = z * .3 * Math.sin(Math.PI * Math.min(1, .1 + f) ** .8) ** .7 * (1 - .5 * f) * end * (1 - smooth(f, f + .28, k * 1.28)); }
  const m = 34 * smooth(0, 1, t / g.life); ribbon(g.x + g.c * m, g.y + g.s * m, 3 + 10 * k, M, -.5, c); }

/* ---------- the mark: the same oval, cracks tied together by broken rings, no hollow in the middle ---------- */
const MARK = { front: 0, crater: 0, rim: 1, spurs: .5, splinters: 16, darts: 0, dartWide: 0, speed: 1900, swell: .07, glow: 1.15, cool: .16, pool: .8, poolS: .3, light: 0, arcTime: .1, whirl: 0, lip: 2, lipS: .4 }, marks = new Map();
function markOf(look) { let m = marks.get(look); if (m) return m; if (marks.size > 30) marks.clear(); const DYE = { cHot: 'bright', cMid: 'body', cFar: 'glow', cPool: 'body', cArc: 'body', cArcGlow: 'glow', cSlab: 'dark' };
  m = new Proxy({}, { get: (_, k) => k === 'cLip' ? '#b9a6d8' : k === 'cCold' && look && look.body && !look.cCold ? colors(look).dark : DYE[k] ? colors(look)[DYE[k]] : MARK[k] ?? S(look, k) }); marks.set(look, m); return m; }

/* ---------- one stomp ---------- */
let stomps = []; const count = v => Math.max(0, Math.round(v));
function quake({ x, y, dx = 1, dy = 0, reach = 420, look }) { if (!street()) return; const l = Math.hypot(dx, dy) || 1, face = Math.atan2(dy, dx), C = colors(look), dim = (a, b, k) => num(toHex(mixc(hex(a), hex(b), k))), many = count(S(look, 'curls')), size = S(look, 'curl') * (reach / 420) ** .5;
  const q = { t: 0, x, y, dx: dx / l, dy: dy / l, reach, look, seed: rand(1, 90), rock: [C.dark, C.dark, C.dark].map((h, i) => [i ? dim(h, C.smoke, i * .33) : num(h), 0, 0]), rocks: [], curls: [] };
  for (let i = 0, m = count(S(look, 'chunks')); i < m; i++) { const a = (i + rand(-.3, .3)) / m * TAU, v = rand(170, 420), s = i % 3 ? rand(11, 17) : rand(22, 30); q.rocks.push({ x: Math.cos(a) * 34, y: Math.sin(a) * 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(330, 640), r: s, life: rand(.34, .5), turn: rand(0, 6), spin: rand(-14, 14), odd: ROCK.map(() => rand(.75, 1.2)) }); }
  /* the curls stand unevenly along the edge, in big and small. Those farther back in the picture are drawn first */
  for (let i = 0; i < many; i++) { const a = (i + rand(-.32, .32)) / many * TAU, b = face + a, c = Math.cos(b), s = Math.sin(b), d = quakeEdge(a) * reach - size * .15; q.curls.push({ x: x + c * d, y: y + s * d, c, s, way: Math.abs(c) < .25 ? (i % 2 ? 1 : -1) : Math.sign(c), size: size * [1.15, .7, .95, .55][i % 4] * rand(.9, 1.15), wait: T * .72 + rand(0, .05), life: rand(.4, .55) }); }
  q.curls.sort((a, b) => b.y - a.y); stomps.push(q); if (stomps.length > 12) stomps.shift();
  if (S(look, 'stay') > 0) crackle({ x, y, dx, dy, reach, spread: 0, size: reach * .97, look: markOf(look), shape: quakeEdge }); }
const ORDER = SPIKES.map((_, i) => i).sort((a, b) => Math.sin(SPIKES[b][0] * TAU) - Math.sin(SPIKES[a][0] * TAU)), END = Math.max(WAVES, T + .75);
let cold = 3; // the first pictures draw one triangle of nothing, so the shader is ready before the first stomp
function quakeStep(dt, items) { street(); n = 0; if (cold) { cold--; for (let i = 0; i < 3; i++) corner(0, 0, -900, 0, 0, 0, [0, 0, 0]); }
  for (const q of stomps) { const { x, y, look, reach } = q, C = colors(look), body = num(C.body), dark = num(C.dark), bright = num(C.bright), light = S(look, 'light'), many = S(look, 'ripples');
    if (q.t < WAVES) { const len = reach * 2.5; ground.strip({ x: x - q.dx * len / 2, y: y - q.dy * len / 2, dx: q.dx, dy: q.dy, len, wide: len, age: q.t, seed: q.seed, reach, line: S(look, 'line'), buzz: S(look, 'buzz'), waves: Math.round(S(look, 'waves')) + many / 10, body, dark, bright, glow: num(C.glow) }); }
    const tall = [body, dark, bright], smoke = [num(C.smoke), dark, body]; let i = 0; for (; i < q.curls.length && q.curls[i].y > y; i++) curl(q.curls[i], q, smoke); for (const s of ORDER) spike(q, s, tall); for (const g of q.rocks) chunk(g, q); for (; i < q.curls.length; i++) curl(q.curls[i], q, smoke);
    const f = 1 - smooth(.04, .3, q.t); if (light > 0 && f > 0) env.light({ x, y, z: 60, r: reach * 1.1, color: C.body, power: 1.6 * light * f });
    q.t += dt * S(look, 'speed'); } if (stomps.length && stomps[0].t > END) stomps = stomps.filter(q => q.t <= END);
  geo.setDrawRange(0, n); if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * SIZE); buf.needsUpdate = true; items.push({ model }); } }
const quakeClear = () => { stomps = []; };

/* in the library (library.js) */
env.lib({ name: 'Quake, a stomp that buzzes', kind: 'Ground', use: "quake({ x, y, dx, dy, reach: 420, look }) as the foot lands. look: { buzz: 15, line: 17, body: '#c25cff' }. quakeEdge(angle) is the shape it covers, as a share of reach", play: p => { const [x, y] = p.u && env.POS ? env.POS(p.u) : [p.x, p.y]; quake({ x, y, dx: p.dx, dy: p.dy }); } });
return { quake, quakeEdge, quakeStep, quakeClear }; };
}
