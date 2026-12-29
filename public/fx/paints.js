'use strict';
/* The drawing tools of the two styles the whole game may get: style 2 (cel: Arcane, made in code) and style 5 (laser: like Servo).
   The style test (styles.js) and every champion's files (clobber-cel.js, clobber-laser.js and so on) draw with these. How to use them: people/Cameron/PARTICLES.md
   Everything is drawn again in every picture, so nothing has to be cleaned up: call a tool and it is in this picture, do not call it and it is gone.
   Nothing is made and no shader is asked for before one of the two styles is used */
(window.Effects ||= {}).paints = env => {
const { R, PITCH, clamp, hex } = env, THREE = R.three, TAU = Math.PI * 2, RAD = Math.PI / 180;
/* the colors, dark to bright. An effect has one set, the same in every style. shade: the big calm shapes, H1 to H4: the rims, the light middle, the beam and the halo of style 5 */
const PALETTE = {
  blue: { INK: '#0b1230', DEEP: '#2f5bff', LIT: '#4fe3ff', CORE: '#fff8d2', MID: '#2a6fe8', DARK: '#2340ad', GHOST: '#12245c', H1: '#1b5cff', H2: '#22d3f0', H3: '#1450ff', H4: '#1a7cff' },
  ember: { INK: '#2b0a10', DEEP: '#ea3518', LIT: '#ff9d2b', CORE: '#fff4c2', MID: '#f2601c', DARK: '#a51d1c', GHOST: '#4b1119', H1: '#ff3710', H2: '#ffa826', H3: '#ff3206', H4: '#ff5c1c' },
  venom: { INK: '#0a2212', DEEP: '#1c9c3e', LIT: '#8fe83c', CORE: '#f4ffc4', MID: '#35b93c', DARK: '#12602f', GHOST: '#0f3a20', H1: '#12b03c', H2: '#8af23c', H3: '#0cae30', H4: '#38d648' } };
/* more colors: palette('smokey fire', { DEEP, LIT, CORE }) with any of the others too. What is left out is mixed from those three */
const blend = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(255 * (v + (q[i] - v) * k)).toString(16).padStart(2, '0')).join(''); };
const COLORS = Object.keys(PALETTE), MOST = 256, SHADES = ['DEEP', 'LIT', 'CORE', 'GHOST'], palData = new Uint8Array(MOST * 16).fill(255), palTex = new THREE.DataTexture(palData, 4, MOST), uPal = { value: palTex }; // a small picture: a row for each palette, a column for each shade
const load = k => { SHADES.forEach((c, i) => palData.set(hex(PALETTE[k][c]).map(v => Math.round(v * 255)), (COLORS.indexOf(k) * 4 + i) * 4)); palTex.needsUpdate = true; }; COLORS.forEach(load);
function palette(name, { DEEP, LIT, CORE, ...more }) {
  if (!COLORS.includes(name)) { if (COLORS.length >= MOST) { console.error('Too many palettes, ' + name + ' is left out'); return 'blue'; } COLORS.push(name); }
  PALETTE[name] = { DEEP, LIT, CORE, INK: blend(DEEP, '#08060c', .84), MID: blend(DEEP, LIT, .3), DARK: blend(DEEP, '#08060c', .36), GHOST: blend(DEEP, '#08060c', .68), H1: DEEP, H2: LIT, H3: DEEP, H4: blend(DEEP, LIT, .25), ...more }; load(name); return name; }
/* the colors in use. use('ember') sets them for everything drawn after it */
let INK, DEEP, LIT, CORE, MID, DARK, GHOST, H1, H2, H3, H4, NTH = 0;
const C0 = {}, use = k => { const i = COLORS.indexOf(k); if (i < 0) { console.error('No palette ' + k); return C0; } NTH = i; ({ INK, DEEP, LIT, CORE, MID, DARK, GHOST, H1, H2, H3, H4 } = PALETTE[k]); return Object.assign(C0, PALETTE[k]); }; use('blue');
/* the reach and the seconds of a ground hit when an effect says nothing else (q.area, q.stay) */
const AREA = 200, STAY = 2.4;

const rand = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k, out = (k, p = 3) => 1 - (1 - clamp(k, 0, 1)) ** p;
const dice = seed => { let s = (Math.imul((seed * 1000) | 0, 2654435761) ^ 0x5bd1e995) >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; r(); r(); return (a = 0, b = 1) => a + r() * (b - a); };

/* ---------- where a drawing lies: u to its right, v up. card faces the camera, ground lies on the street, along faces the camera with u the way something flies ---------- */
const CAM = [0, -Math.cos(PITCH), Math.sin(PITCH)], UP = [0, Math.sin(PITCH), Math.cos(PITCH)];
const CARD = { u: [1, 0, 0], v: UP }, GROUND = { u: [1, 0, 0], v: [0, 1, 0] };
const along = (dx, dy) => { const v = [CAM[1] * 0 - CAM[2] * dy, CAM[2] * dx, -CAM[1] * dx], l = (Math.hypot(...v) || 1) * (v[2] * UP[2] + v[1] * UP[1] < 0 ? -1 : 1); return { u: [dx, dy, 0], v: v.map(q => q / l) }; };
const turned = (b, a) => { const c = Math.cos(a), s = Math.sin(a); return { u: b.u.map((q, i) => q * c + b.v[i] * s), v: b.v.map((q, i) => q * c - b.u[i] * s) }; };
const spot = (C, b, x, y) => { const p = [C[0] + b.u[0] * x + b.v[0] * y, C[1] + b.u[1] * x + b.v[1] * y, C[2] + b.u[2] * x + b.v[2] * y]; if (b.dry && p[2] < 8) { p[1] += CAM[1] / CAM[2] * (8 - p[2]); p[2] = 8; } return p; };
/* like CARD, but what would be under the street comes toward the camera instead, so it is never cut off */
const STAND = { ...CARD, dry: true };

/* ---------- free drawing: any shape you like, point by point, for what is unique about an ability ----------
   shape([[x, y], [x, y, 1], ...], [hole, ...])   goes round it once. A point is a sharp corner, with a 1 behind it the line runs softly through it. x to the right, y up, any size. Holes are drawn the same way and must lie inside
   morph(A, B, k)      the points of a shape on its way from pose A to pose B. Both need the same number of points: draw a pull back, a full and a dying pose, and go from one to the next
   Make a shape that never changes once, outside of the drawing. A morph is made again in every picture, that is fine
   K.top.fill(layer, C, b, S, color, alpha, where)    flat       K.flame.fill(C, b, S, seed, age, { heat, hot, ghost, where })    in three tones, eaten by round holes       glowing(C, b, S, where)    style 5
   where: { x, y, a, s, sx, sy, bend }   moved, turned, bigger, stretched, and bend: p => [x, y] for anything else */
const smooth = P => { const n = P.length, L = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; L.push([a[0], a[1]]); if (!a[2] && !b[2]) continue; const z = P[(i + n - 1) % n], c = P[(i + 2) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), to = (p, q, o) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = d / l; return [(q[0] - p[0]) * m, (q[1] - p[1]) * m]; };
  const T0 = a[2] ? to(z, b) : [b[0] - a[0], b[1] - a[1]], T1 = b[2] ? to(a, c) : [b[0] - a[0], b[1] - a[1]], m = 7; for (let j = 1; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; L.push([0, 1].map(k => h0 * a[k] + h1 * T0[k] + h2 * b[k] + h3 * T1[k])); } } return L; };
function shape(points, holes = []) { const R0 = [points, ...holes].map(smooth), V = R0.map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), pts = R0.flat(); return { pts, rings: R0.map(l => l.length), tris: THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).flat(), size: Math.max(1, ...pts.map(p => Math.hypot(p[0], p[1]))) }; }
const morph = (A, B, k) => A.map((p, i) => [mix(p[0], B[i][0], k), mix(p[1], B[i][1], k), p[2]]);
/* through([A, B, C], [0, .08, .4], t): the points at time t on the way through several poses, for shape(). This is how an outline keeps changing: tongue, neck, hook, scraps */
const through = (poses, times, t) => { let i = 0; while (i < poses.length - 2 && t > times[i + 1]) i++; const k = clamp((t - times[i]) / (times[i + 1] - times[i]), 0, 1); return morph(poses[i], poses[i + 1], 1 - (1 - k) ** 2); };
/* the same shape, w bigger all the way round, with corners as sharp as before: draw it under the shape for an edge in another color. A stroke would make them round. Less than 0: smaller */
function edged(S, w) { let at = 0; const R0 = S.rings.map(n => S.pts.slice(at, at += n)), area = P => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  const grow = (P, w) => { const L = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01; }), n = L.length, s = area(L) > 0 ? 1 : -1; return L.map((p, i) => { const a = L[(i + n - 1) % n], b = L[(i + 1) % n], N = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l * s, -(q[0] - p[0]) / l * s]; }, u = N(a, p), v = N(p, b), m = [u[0] + v[0], u[1] + v[1]], k = w * Math.min(2 / Math.max(.02, m[0] * m[0] + m[1] * m[1]), 4 / Math.max(.02, Math.hypot(...m))); return [p[0] + m[0] * k, p[1] + m[1] * k]; }); };
  return shape(grow(R0[0], w), R0.slice(1).map(h => grow(h, -w))); }
const placed = (S, w) => { if (!w) return S.pts; const { x = 0, y = 0, a = 0, s = 1, sx = 1, sy = 1, bend } = w, c = Math.cos(a), n = Math.sin(a); return S.pts.map(p => { const q = bend ? bend(p) : p, X = q[0] * s * sx, Y = q[1] * s * sy; return [x + X * c - Y * n, y + X * n + Y * c]; }); };

/* ---------- one mesh for everything flat. Layers are painted in order, so shapes that cross melt into one, with one outline round all of them ---------- */
const SIZE = 12, STRIP = 0, GLOW = 1, DISC = 2, BEAM = 3;
const SHADER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec3 edge; attribute vec4 tint; attribute vec2 info; varying vec3 vE; varying vec4 vC; varying vec2 vI; void main() { vE = edge; vC = tint; vI = info; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uSolid; varying vec3 vE; varying vec4 vC; varying vec2 vI;
void main() { if (uSolid > 0.5 && (vC.a < 0.15 || (vI.x > 0.5 && vI.x < 1.5) || vI.x > 2.5)) discard; float px = max(1e-4, fwidth(vE.x)), r = length(vE.xy), pr = max(1e-4, fwidth(r)), a = vC.a;
  if (vI.x < 0.5) { a *= clamp(min(vE.y - vE.x, vE.x + vE.z) / px + 0.5, 0.0, 1.0) * clamp((vE.y + vE.z) / px, 0.0, 1.0); gl_FragColor = vec4(vC.rgb * a, a); }
  else if (vI.x < 1.5) { a *= pow(max(0.0, 1.0 - r), 2.0); gl_FragColor = vec4(vC.rgb * a, a * vI.y); }   // info.y: how much it covers, 0 is only light
  else if (vI.x < 2.5) { a *= clamp((1.0 - r) / pr + 0.5, 0.0, 1.0); gl_FragColor = vec4(vC.rgb * a, a); }
  else { float d = max(0.0, 1.0 - abs(vE.x)); a *= d * d; gl_FragColor = vec4(vC.rgb * a, a * vI.y); }
  if (uSolid > 0.5) gl_FragColor = vec4(1.0, 0.0, 1.0, 1.0) * step(0.5, a); }` };
/* 1: everything is drawn in one color with nothing behind it, for the sheets of silhouettes (tools/look.js <champion> shapes) */
const uSolid = { value: 0 };
function batch(linear) {
  const lists = Array.from({ length: 8 }, () => []); let room = 0, buf = null; const geo = new THREE.BufferGeometry(), hues = new Map(); geo.setDrawRange(0, 0);
  const hue = c => { let v = hues.get(c); if (!v) hues.set(c, v = hex(c).map(q => linear ? q ** 2.2 : q)); return v; };
  const mat = new THREE.ShaderMaterial({ name: 'Styles: shapes', ...SHADER, depthTest: !linear, uniforms: { uSolid } });
  const put = (L, p, a, b, c, h, al, kind, more) => lists[L].push(p[0], p[1], p[2], a, b, c, h[0], h[1], h[2], al, kind, more);
  const self = { geo, mat, more: 1,
    /* pts: [x, y, left, right] along its middle line, in the drawing b lying at C */
    strip(L, C, b, pts, color, alpha = 1, grow = 0, bright = 1) { const h = hue(color).map(q => q * bright), n = pts.length, row = []; if (n < 2 || alpha <= .004) return;
      for (let i = 0; i < n; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(n - 1, i + 1)]; let nx = -(q1[1] - q0[1]), ny = q1[0] - q0[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const g = w => grow ? w + grow * Math.min(1, .3 + w / 7) : w, le = g(p[2]), ri = g(p[3] ?? p[2]); row.push([spot(C, b, p[0] + nx * le, p[1] + ny * le), spot(C, b, p[0] - nx * ri, p[1] - ny * ri), le, ri]); }
      for (let i = 0; i + 1 < n; i++) { const A = row[i], B = row[i + 1], c = (q, s) => put(L, q[s ? 1 : 0], s ? -q[3] : q[2], q[2], q[3], h, alpha, STRIP, 0); c(A, 0); c(A, 1); c(B, 0); c(A, 1); c(B, 1); c(B, 0); } },
    /* any shape made with shape(), in one flat color. where: { x, y, a, s, sx, sy, bend }, see placed() */
    fill(L, C, b, S, color, alpha = 1, where = null, bright = 1) { if (alpha <= .004) return; const h = hue(color).map(q => q * bright), P = placed(S, where).map(p => spot(C, b, p[0], p[1])); for (const i of S.tris) put(L, P[i], 0, 9, 9, h, alpha, STRIP, 0);
      /* a hair in the same color along its edge, only to make it smooth */
      if (alpha > .9) { const Q = placed(S, where); let from = 0; for (const n of S.rings) { self.strip(L, C, b, [...Q.slice(from, from + n), Q[from], Q[from + 1]].map(p => [p[0], p[1], .7, .7]), color, alpha, 0, bright); from += n; } } },
    /* like strip, but soft: fullest in its middle and nothing at its edges. pts: [x, y, half as wide, how strong (0 to 1)]. cover: 0 is only light, 1 is paint */
    soft(L, C, b, pts, color, alpha = 1, cover = 1) { const h = hue(color), n = pts.length, row = []; if (n < 2 || alpha <= .004) return;
      for (let i = 0; i < n; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(n - 1, i + 1)], l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, nx = -(q1[1] - q0[1]) / l * p[2], ny = (q1[0] - q0[0]) / l * p[2]; row.push([spot(C, b, p[0] + nx, p[1] + ny), spot(C, b, p[0] - nx, p[1] - ny), p[3] ?? 1]); }
      for (let i = 0; i + 1 < n; i++) for (const [j, s] of [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0]]) { const q = row[i + j]; put(L, q[s], s ? -1 : 1, 0, 0, h, alpha * q[2], BEAM, cover); } },
    /* a soft line of light */
    beam(L, C, b, x0, x1, w, color, alpha, cover = 0) { const h = hue(color), P = [[x0, w, 1], [x0, -w, -1], [x1, w, 1], [x0, -w, -1], [x1, -w, -1], [x1, w, 1]]; for (const [x, y, e] of P) put(L, spot(C, b, x, y), e, 0, 0, h, x === x0 ? 0 : alpha, BEAM, cover); },
    round(L, C, b, r, color, alpha = 1, kind = DISC, cover = 0, flat = 1) { if (r <= .3 || alpha <= .004) return; const h = hue(color); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(L, spot(C, b, x * r, y * r * flat), x, y, 0, h, alpha, kind, cover); },
    done() { const n = lists.reduce((t, l) => t + l.length, 0); if (n > room) { geo.dispose(); room = Math.max(n, room * 2, 6000 * SIZE); buf = new THREE.InterleavedBuffer(new Float32Array(room), SIZE).setUsage(THREE.DynamicDrawUsage); for (const [k, w, at] of [['position', 3, 0], ['edge', 3, 3], ['tint', 4, 6], ['info', 2, 10]]) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at)); }
      let at = 0; for (const l of lists) { if (l.length) buf.array.set(l, at); at += l.length; l.length = 0; } if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n); buf.needsUpdate = true; } geo.setDrawRange(0, n / SIZE); return n > 0; } };
  return self; }

/* ---------- drawn flames: flat shapes with sharp edges and no outline. Round holes eat them up, so what is left is thick where it meets and thin between. In three tones, the palest where it is hottest.
   form: 0 a burst from the middle, 1 the same out of the ground, 2 a tail (its head at the right side), 3 a slash (its head at the right side, the rest behind it), 4 a ring ---------- */
const PAINT = { ...SHADER, name: 'Styles: flames',
  vertexShader: 'attribute vec4 at; attribute vec4 how; varying vec4 vA; varying vec4 vH; void main() { vA = at; vH = how; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uSolid; uniform sampler2D uPal; varying vec4 vA; varying vec4 vH;
float seed;   // the same number in every pixel, or the shapes fray
float h1(float n) { return fract(sin(mod(floor(n * 10.0 + 0.5) * 0.1, 61.0) * 12.9898 + seed * 7.31) * 437.585); }
float tongue(float x, float n, float sharp) { float i = floor(x), f = abs(fract(x) - 0.5) * 2.0; return (0.35 + 0.65 * h1(mod(i, n))) * pow(1.0 - f, sharp); }
/* how far from the nearest round hole. Cells repeat after n across, so a circle closes */
float holes(vec2 q, float n, float big) { vec2 c = floor(q), f = q - c; float d = 9.0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)); float k = mod(c.x + g.x, n) + (c.y + g.y) * 17.0; vec2 o = g + 0.5 + 0.55 * (vec2(h1(k), h1(k + 7.7)) - 0.5) - f; d = min(d, length(o) - big * (0.45 + 0.55 * h1(k + 3.3))); } return d; }
/* the circles that engulf a shape: big, medium and small ones, each born at its own moment, that grow and melt together. from: where it starts, eaten: 0 whole, 1 nothing left */
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float circles(vec2 p, float cells, float id, float share, float most, float soon, vec2 way, float eaten) { vec2 q = p * cells + 20.0, c = floor(q), f = q - c; float d = 9.0;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)), w = c + g; float k = w.x + w.y * 17.0 + id; if (h1(k + 21.4) > share) continue; vec2 o = 0.5 + 0.6 * (vec2(h1(k), h1(k + 7.7)) - 0.5), at = (w + o - 20.0) / cells;
    float late = dot(way, way) > 0.1 ? 0.5 - 0.5 * dot(at, way) : 1.0 - length(at), t = eaten * (0.62 + 0.38 * eaten * eaten * eaten) - (0.5 * clamp(late, 0.0, 1.0) + 0.1 * h1(k + 3.3) - soon); if (t <= 0.0) continue;
    d = min(d, length(g + o - f) - most * clamp(t / 0.4, 0.0, 1.0) * mix(0.85, 1.0, h1(k + 11.1))); } return d / cells; }
void main() { seed = floor(vA.z * 32.0 + 0.5) / 32.0; vec2 p = vA.xy; float age = floor(vA.w * 128.0 + 0.5) / 128.0, form = vH.x, px = max(length(dFdx(p)), length(dFdy(p))), rho = length(p), edge, big = 0.0, hot, n = 40.0, eatenBy = -99.0; vec2 q;
  if (form < 1.5) { float half_ = step(0.5, form), a = atan(p.y, p.x) / 6.28318; a = half_ > 0.5 ? a * 2.0 : a + 0.5; n = half_ > 0.5 ? 40.0 : 9.0; float x = a * (half_ > 0.5 ? 6.0 : 9.0) + (rho - 0.3) * 0.9 * (h1(5.0) - 0.5 + (half_ > 0.5 ? 1.6 * (a - 0.5) : 0.0)), grow = 1.0 - exp(-7.0 * age - 0.55);
    float R = grow * (0.4 + 0.62 * tongue(x, n, 1.7)) * (half_ > 0.5 ? 0.55 + 0.5 * pow(max(0.0, sin(a * 3.14159)), 1.5) : 1.0); R *= 1.0 - 0.25 * age; edge = R - rho; if (half_ > 0.5) edge = min(edge, p.y); else edge = min(edge, rho - 0.75 * smoothstep(0.15, 1.0, age));
    q = vec2(x + 0.5, rho * 3.6 - age * 1.6); big = mix(-0.1, 0.98, pow(age, 0.55)); hot = 1.25 - rho * 0.9 - age * 1.5; }
  else if (form < 2.5) { float x = (1.0 - p.x) * 0.5, y = p.y - 0.3 * x * sin(x * 7.0 - age * 6.28318 + seed), w = 0.62 * smoothstep(-0.03, 0.14, x) * pow(max(0.0, 1.0 - x), 0.55); edge = min(w - abs(y), (0.36 + 0.64 * tongue(y * 2.6 + 9.0, 40.0, 0.9) - x) * 0.5); q = vec2(x * 3.4 - age * 5.0, y * 2.1 + 4.0); n = 5.0; big = mix(-0.35, 0.9, smoothstep(0.0, 0.75, x)); hot = 1.2 - x * 2.4; }
  else if (form < 3.5) { float a = mod(atan(p.y, p.x) + 0.35, 6.28318), f = 1.0 - a / max(0.05, (form - 3.0) * 10.0), w = 0.44 * pow(max(0.0, f), 0.6) * (1.0 - 0.45 * age); a -= 0.12 * sin(rho * 21.0); edge = min(min(0.96 - rho, rho - 0.96 + w * (0.72 + 0.4 * tongue(a * 2.2 + rho * 2.0, 40.0, 1.0))), a * rho); q = vec2(a * 2.3, (0.96 - rho) * 4.5 + 3.0); big = mix(0.8, -0.35, smoothstep(0.0, 0.5, f)) + age * 1.15; hot = f * 1.35 - 0.35 - 1.4 * (0.96 - rho) - age * 0.7; }
  else if (form > 6.5) { edge = 9.0; q = p * 2.7 + 20.0; hot = 1.2 - rho * 0.95; vec2 way = vec2(0.0); if (form > 7.5) { float a = (form - 8.0) / 0.9 * 6.28318; way = vec2(cos(a), sin(a)); } eatenBy = age <= 0.0 ? 9.0 : melt(circles(p, 1.4, 0.0, 1.1, 1.4, 0.0, way, age), melt(circles(p, 2.9, 5.5, 0.6, 1.0, 0.05, way, age), circles(p, 6.0, 9.1, 0.3, 0.9, 0.08, way, age), 0.1), 0.2); }   // engulfed, see engulf()
  else if (form > 5.5) { edge = 9.0; q = p * 2.7 + 20.0 + vec2(0.0, -age * 0.9); big = mix(-0.35, 1.0, clamp(age * 1.25 + (rho - 0.7) * 0.55 * smoothstep(0.0, 0.25, age), 0.0, 1.0)); hot = 1.2 - rho * 0.95 - age * 1.1; }   // any drawn shape, see fill()
  else if (form > 4.5) { edge = 0.985 - rho; vec2 m = p + 0.05 * vec2(sin(p.y * 9.0 + age * 1.7), cos(p.x * 8.0 - age * 1.3)); q = m * 2.1 + 20.0 + vec2(age * 0.22, -age * 0.16); n = 40.0; big = 0.5; hot = 0.0; }
  else { float a = atan(p.y, p.x) / 6.28318 + 0.5; n = 11.0; float side = 0.5 + 0.5 * cos(a * 6.28318 + seed), w = (0.13 + 0.3 * side) * (1.0 - 0.75 * age); edge = min(0.97 - rho, rho - 0.97 + w * (0.4 + 0.8 * tongue(a * 11.0 + (0.97 - rho) * 3.0, 11.0, 1.2))); q = vec2(a * 11.0, (0.97 - rho) * 4.0 + 3.0); big = mix(-0.3, 0.95, pow(age, 0.6)); hot = 0.35 + 0.5 * side - age * 1.2 - (0.97 - rho); }
  float d = eatenBy > -90.0 ? eatenBy * 2.7 : holes(q, n, big), pool = step(4.5, form) * step(form, 5.5), a = smoothstep(0.0, px * 1.5, edge) * max(pool, smoothstep(0.0, px * 6.0, d)) * vH.y; if (a < 0.004) discard;
  /* the paler tones: slim leaves along the way it moves, more of them the hotter it is */
  float leaf = form > 2.5 && form < 3.5 ? 0.34 * sin(q.y * 5.5 + 0.9 * sin(q.x * 1.3 + seed)) : sin(q.x * 6.28318 + 1.6 * sin(q.y * 2.6 + seed)) * 0.24 + 0.2 * sin(q.y * 2.1 + q.x + seed), heat = hot * vH.w + leaf + 0.22 * min(d, 0.5), k = px * 5.0;
  int which = int(floor(vH.z * 0.5 + 0.1)); vec3 cDeep = texelFetch(uPal, ivec2(0, which), 0).rgb, cLit = texelFetch(uPal, ivec2(1, which), 0).rgb, cCore = texelFetch(uPal, ivec2(2, which), 0).rgb, cGhost = texelFetch(uPal, ivec2(3, which), 0).rgb;
  /* a pool: calm and dark, so people stand out on it, with pale skins round slow holes and a bright rim */
  if (pool > 0.5) { float skin = smoothstep(0.075, 0.045, abs(d - 0.03)) * step(0.1, edge), rim = smoothstep(0.075, 0.06, edge); vec3 c = mix(mix(cGhost, cDeep, 0.3 + 0.22 * step(d, 0.03)), cLit, max(rim, 0.42 * skin)); a *= mix(0.66, 1.0, rim); gl_FragColor = uSolid > 0.5 ? vec4(1.0, 0.0, 1.0, 1.0) : vec4(c * a, a); return; }
  if (vH.w < -5.0) heat = vH.w < -25.0 ? 9.0 : vH.w < -15.0 ? 0.6 : 0.0; vec3 c = mix(mix(cDeep, cLit, smoothstep(0.42, 0.42 + k, heat)), cCore, smoothstep(0.78, 0.78 + k, heat)); if (mod(vH.z + 0.1, 2.0) > 0.6) c = cGhost;
  gl_FragColor = vec4(c * a, a); if (uSolid > 0.5) gl_FragColor = mod(vH.z + 0.1, 2.0) > 0.6 ? vec4(0.0) : vec4(1.0, 0.0, 1.0, 1.0) * step(0.5, a); }`, uniforms: { uPal, uSolid } };
function paint(look = PAINT) { const MAX = 1400, W = 11, data = new Float32Array(MAX * 6 * W), buf = new THREE.InterleavedBuffer(data, W).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry(); let n = 0; geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); geo.setAttribute('at', new THREE.InterleavedBufferAttribute(buf, 4, 3)); geo.setAttribute('how', new THREE.InterleavedBufferAttribute(buf, 4, 7)); geo.setDrawRange(0, 0);
  return { geo, mat: new THREE.ShaderMaterial({ ...look, uniforms: { uPal, uSolid } }),
    /* w, h: from the middle to the side and to the top. y0: where its lower side lies, -1 is a whole card, 0 only the upper half */
    put(form, C, b, w, h, seed, age, { alpha = 1, ghost = 0, heat = 1, y0 = -1 } = {}) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, y0], [1, y0], [1, 1], [-1, y0], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), x, y, seed, age, form, alpha, ghost + NTH * 2, heat], (n * 6 + i) * W); n++; },
    /* a slash (form 3) along any drawn path, see swing() below. s0 to s1: from its tail to its head, wide: how thick it is */
    bend(C, path, s0, s1, wide, seed, age, { alpha = 1, ghost = 0, heat = 1, b = STAND } = {}) { const len = path.long * Math.max(.02, s1 - s0), span = clamp(len / wide * .5, .5, 3.6), form = 3 + span / 10, m = 34, side = (f, rho) => { const [x, y, w, nx, ny] = path.at(mix(s0, s1, f)), o = (rho - .8) * wide * w * Math.min(1, .06 + ((1 - f) * 4.5) ** .75) - .1 * wide * w; return [x + nx * o, y + ny * o]; };
      const tip = .985, V = (i, rho) => { const f = i / m * tip, a = (1 - f) * span - .35, [x, y] = side(f, rho); return [...spot(C, b, x, y), Math.cos(a) * rho, Math.sin(a) * rho, seed, age, form, alpha, ghost + NTH * 2, heat]; };
      for (let i = 0; i < m && n < MAX; i++, n++) { const A = V(i, .4), B = V(i, 1.02), A2 = V(i + 1, .4), B2 = V(i + 1, 1.02); [A, A2, B2, A, B2, B].forEach((v, j) => data.set(v, (n * 6 + j) * W)); } },
    /* any shape made with shape(), eaten by the same round holes as it gets older, palest round the spot hot: [x, y]. size: how far from there it is still warm */
    /* from: null the old way (even round holes). true, or [x, y] the side it starts at: engulfed by growing circles instead, age 1 is gone. See engulf() */
    fill(C, b, S, seed, age, { alpha = 1, ghost = 0, heat = 1, hot = [0, 0], size = S.size, where = null, from = null } = {}) { const form = !from ? 6 : from === true ? 7 : 8 + ((Math.atan2(from[1], from[0]) / TAU + 1) % 1) * .9; const P = placed(S, where), V = i => [...spot(C, b, P[i][0], P[i][1]), (S.pts[i][0] - hot[0]) / size, (S.pts[i][1] - hot[1]) / size, seed, age, form, alpha, ghost + NTH * 2, heat]; for (let i = 0; i + 5 < S.tris.length + 3 && n < MAX; i += 6, n++) for (let j = 0; j < 6; j++) data.set(V(S.tris[Math.min(S.tris.length - 1, i + j)]), (n * 6 + j) * W); },
    raw(C, b, w, h, more) { if (n >= MAX) return; for (const [i, [x, y]] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].entries()) data.set([...spot(C, b, x * w, y * h), ...more(x, y)], (n * 6 + i) * W); n++; },
    done() { if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * 6 * W); buf.needsUpdate = true; } geo.setDrawRange(0, n * 6); const any = n > 0; n = 0; return any; } }; }

/* a drawing that stands up, but counts as lying on the street when it is asked who is in front: it is never cut by the ground, and everybody standing there is in front of it */
const LYING = 'vec3 eye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec4 low = projectionMatrix * modelViewMatrix * vec4(eye + (position - eye) * (eye.z - 12.6) / max(1.0, eye.z - position.z), 1.0); gl_Position.z = low.z / low.w * gl_Position.w; }';

/* made when one of the styles is first used. What to draw on: low and street lie on the street under everybody (street: flames, low: shapes), air is over it, flame and top over that, and hot is the glowing layer of style 5 */
let K = null;
function kit() {
  if (K) return K; if (!env.VX) return null;
  const low = batch(false), air = batch(false), top = batch(false), street = paint(), flame = paint(), hot = batch(true), scene = new THREE.Scene(), mesh = new THREE.Mesh(R.pointed(hot.geo), hot.mat); mesh.frustumCulled = false; scene.add(mesh); const layer = { scene, on: false, glow: .3, from: .7 }; const lit = env.VX.layer(layer);
  K = { low, air, top, street, flame, hot, layer, models: [R.single(low.geo, low.mat, 4.4, 0), R.single(street.geo, street.mat, 4.5, 0), R.single(air.geo, air.mat, 7.2, 0), R.single(flame.geo, flame.mat, 7.3, 0), R.single(top.geo, top.mat, 7.4, 0)] };
  /* a second set under everybody and never cut off by the street: a charge, a burst or a slam is seen whole, and so is whoever stands in it */
  const under = { air: batch(false), flame: paint(), top: batch(false) }; K.under = Object.assign(Object.create(K), under); K.under.under = K.under; K.under.all = Object.values(under); K.under.all.forEach((m, i) => { m.mat.vertexShader = m.mat.vertexShader.replace(/}\s*$/, LYING); K.models.push(R.single(m.geo, m.mat, 4.6 + i / 20, 0)); });
  /* the shaders load behind the page, and nothing is shown before they are there */
  K.ready = false; Promise.all([lit, ...[K.models[0], K.models[1], ...K.models.slice(5)].map(m => R.ask(m))]).then(() => { K.ready = true; });
  return K; }
/* everything f draws lies under everybody who stands there and is never cut off by the street: charges, bursts, slams */
function under(f) { const over = kit(); if (!over || over === over.under) return f(); K = over.under; try { return f(); } finally { K = over; } }
/* once a picture, after everything has drawn */
let quiet = true;
function finish(items) { if (!K) return; let any = false; for (const k of ['low', 'street', 'air', 'flame', 'top']) any = K[k].done() || any; for (const m of K.under.all) any = m.done() || any; const lit = K.hot.done(); K.layer.on = lit && K.ready; quiet = !any && !lit; if (any && K.ready) for (const model of K.models) items.push({ model }); }

/* ---------- shapes, as middle lines with two widths. f runs from 0 (tail) to 1 (tip) ---------- */
const N = 14;
/* pointed at both ends, fullest at p */
const leaf = (f, p = .35) => f < p ? Math.sin(Math.PI / 2 * f / p) ** .85 : Math.cos(Math.PI / 2 * (f - p) / (1 - p)) ** 1.15;
const line = (at, w, n = N) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, [x, y] = at(f), q = w(f); return [x, y, ...(Array.isArray(q) ? q : [q, q])]; });
/* a crescent round x, y */
const arc = (x, y, r, a0, a1, w, p = .75, n = 22) => line(f => { const t = mix(a0, a1, f); return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }, f => { const q = w * leaf(f, p); return a1 > a0 ? [q * 1.4, q * .6] : [q * .6, q * 1.4]; }, n);
const jag = (g, a, r0, r1, w) => { const n = 5, P = []; for (let i = 0; i <= n; i++) { const f = i / n, r = mix(r0, r1, f), t = a + (i && i < n ? g(-.13, .13) : 0); P.push([Math.cos(t) * r, Math.sin(t) * r, w * (1 - f) * g(.6, 1.3), w * (1 - f) * g(.6, 1.3)]); } return P; };

/* ---------- a drawing for each view. Some things break when they are turned: a swing over the head is a big arc from the side, and a line from behind.
   So they are drawn five times, up (away from the camera), diagonal up, sideways, diagonal down and down, all going to the right. Left is the mirror of right, and a way in between is a mix of the two next to it.
   A drawing is a list of points [right, up, how thick (1 is normal)] on the screen, from the champion's chest. All five need the same number of points, and should turn the same way round (these go clockwise) ---------- */
const VIEWS = ['up', 'upside', 'side', 'downside', 'down'];
const OVERHEAD = {
  up: [[-58, -84, .6], [-138, 24, 1.05], [-140, 172, 1.35], [-52, 262, 1.35], [0, 150, 1.15]],
  upside: [[-78, -22, .5], [-84, 112, .8], [6, 226, 1.05], [124, 232, 1.15], [163, 96, 1]],
  side: [[-108, 34, .5], [-72, 158, .85], [58, 226, 1.1], [190, 142, 1.2], [230, -36, 1.05]],
  downside: [[-84, 88, .5], [-14, 190, .85], [112, 172, 1.1], [190, 6, 1.3], [163, -164, 1.25]],
  down: [[-58, 96, .5], [4, 186, .8], [104, 124, 1.1], [124, -64, 1.4], [0, -218, 1.45]] };
/* swing(q, OVERHEAD): the drawing for the way q goes, as a path: at(s) gives [x, y, thick, and the way to its outer side], s from 0 to 1. aim: it ends exactly on the ground at q.ix, q.iy. Draw it with K.flame.bend(), or trace() for a flat or hot shape */
function swing(q, views = OVERHEAD, { aim = true, from = [q.x, q.y, 70] } = {}) {
  const flip = q.dx < -.02 ? -1 : 1, i = clamp((Math.PI / 2 - Math.atan2(q.dy, Math.abs(q.dx))) / (Math.PI / 4), 0, 4), lo = Math.min(3, Math.floor(i)), k = i - lo, A = views[VIEWS[lo]], B = views[VIEWS[lo + 1]], P = A.map((p, j) => p.map((v, n) => mix(v, B[j][n], k)));
  if (aim) { const e = P[P.length - 1]; e[0] = (q.ix - from[0]) * flip; e[1] = (q.iy - from[1]) * UP[1] + (10 - from[2]) * UP[2]; }
  /* a smooth line through the points, cut into even steps */
  const at = (j, t, n) => { const g = m => P[clamp(m, 0, P.length - 1)][n], a = g(j - 1), b = g(j), c = g(j + 1), d = g(j + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }, L = []; let long = 0;
  for (let j = 0; j < P.length - 1; j++) for (let t = 0; t < 12 + (j === P.length - 2); t++) { const p = [0, 1, 2].map(n => at(j, t / 12, n)); if (L.length) { const o = L[L.length - 1]; long += Math.hypot(p[0] - o[0], p[1] - o[1]); } p.s = long; L.push(p); }
  return { long, flip, C: from, at(s) { const d = clamp(s, 0, 1) * long; let m = 1; while (m < L.length - 1 && L[m].s < d) m++; const a = L[m - 1], b = L[m], f = clamp((d - a.s) / Math.max(1e-6, b.s - a.s), 0, 1), c = L[Math.min(L.length - 1, m + 1)], z = L[Math.max(0, m - 2)], tx = c[0] - z[0], ty = c[1] - z[1], l = Math.hypot(tx, ty) || 1; return [mix(a[0], b[0], f) * flip, mix(a[1], b[1], f), mix(a[2], b[2], f), -ty / l * flip, tx / l]; } }; }
/* a crescent along a path from s0 to s1, w wide, fullest at p, pushed inward by off: a shape for strip(), flat() and hot() */
const trace = (path, s0, s1, w, { p = .78, off = 0, n = 26 } = {}) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, [x, y, k, nx, ny] = path.at(mix(s0, s1, f)), t = w * k * leaf(f, p), l = path.flip > 0 ? [t * .45, t * 1.55] : [t * 1.55, t * .45]; return [x - nx * off, y - ny * off, ...l]; });

/* the inner colors of a flat drawn shape: each lies inside the one before. lead: 1 they gather at the tip, 0 at the start */
function inside(pts, share, cut, lead) { const n = pts.length - 1, a = cut * lead + cut * .15, b = 1 - cut * (1 - lead) - cut * .15; return pts.map(([x, y, l, r], i) => { const g = (i / n - a) / (b - a); if (g <= 0 || g >= 1) return null; const k = share * Math.min(1, g * 3.5) * Math.min(1, (1 - g) * 3.5); return [x, y, l * k, r * k]; }).filter(Boolean); }
/* hot paint: a thin darker edge in its own color, a deep blue rim, a light one, and a big white middle that glows */
function hot(C, b, pts, { white = .55, alpha = 1, lead = .4, ink = 2.4 } = {}) { const H = K.hot; H.strip(2, C, b, pts, DARK, alpha * .7, ink); H.strip(3, C, b, pts, H1, alpha); H.strip(4, C, b, inside(pts, .78, .06, lead), H2, alpha); if (white > .05) H.strip(5, C, b, inside(pts, white, .16, lead), CORE, alpha, 0, NTH ? 1 : 1.3); }

/* a drawn shape in hard light: the whole of it in its deep color, and brighter shapes on top that you draw yourself, [[S, 'LIT'], [S2, 'CORE']]. No rim all round: leave the deep color showing on one side only */
const glowing = (C, b, S, parts = [], where = null, alpha = 1) => { K.hot.fill(3, C, b, S, H1, alpha, where); parts.forEach(([Q, c], i) => K.hot.fill(4 + Math.min(3, i), C, b, Q, c === 'CORE' ? CORE : c === 'LIT' ? H2 : c, alpha, where, c === 'CORE' && !NTH ? 1.3 : 1)); };

/* ---------- how things move. Everything starts at full speed, shoots a little too far, stands almost still for a moment, and then lets go ---------- */
/* 0 to 1 in a blink, a bit past it, then still */
const pop = (t, tau = .042) => t <= 0 ? 0 : 1 - Math.exp(-t / tau) * Math.cos(t * 24);
/* 0 while it stands, then faster and faster to 1 */
const leave = (t, from, to) => clamp((t - from) / (to - from), 0, 1) ** 1.6;

/* ---------- used by several styles ---------- */
const light = (x, y, z, r, power) => power > .02 && env.light({ x, y, z, r, color: LIT, power });
/* the area that will be hit (q.ix, q.iy, q.area), k from 0 to 1 until the blow. The same in every style, because it is information: a rim that is there at once and a fill that grows until the blow */
function danger(q, k, fade = 1) { const A = q.area || AREA; const C = [q.ix, q.iy, 4], B = K.low; if (fade <= 0) return; B.round(0, C, GROUND, A, DEEP, .2 * fade); B.round(1, C, GROUND, A * k, LIT, .26 * fade); const rim = (w, c, L) => B.strip(L, C, GROUND, Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * TAU) * A, Math.sin(i / 64 * TAU) * A, w, w]), c, fade); rim(6, DEEP, 1); rim(3, LIT, 2); }
/* cracks in the street. They are there at once and then only fade */
function cracks(q, t, { heat = 1, size = 1 } = {}) { const A = q.area || AREA, g = dice(q.seed + 5), C = [q.ix, q.iy, 5], left = clamp(((q.stay || STAY) - t) / .8, 0, 1), warm = heat * clamp(1 - t / .7, 0, 1), B = K.low; if (left <= 0) return;
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + g(-.2, .2), P = jag(g, a, 8, A * g(.5, .98) * size, g(9, 15)); B.strip(3, C, GROUND, P, INK, left); if (warm > 0) B.strip(4, C, GROUND, P.slice(0, 4).map(p => [p[0], p[1], p[2] * .5 * warm, p[3] * .5 * warm]), LIT, left); const f = P[3], j = jag(g, a + g(.4, .8) * (i % 2 ? 1 : -1), 0, g(35, 70), 6).map(p => [p[0] + f[0], p[1] + f[1], p[2], p[3]]); B.strip(3, C, GROUND, j, INK, left); }
  B.round(3, C, GROUND, 30 * size, INK, left); if (warm > 0) B.round(4, C, GROUND, 20 * size * warm, LIT, left); }
/* rocks: thrown up at the start and falling back. paint(C, turned drawing, size) */
function rocks(q, t, n, paint) { const g = dice(q.seed + 9); for (let i = 0; i < n; i++) { const a = g(0, TAU), v = g(60, 230), up = g(330, 620), s = g(9, 22), spin = g(-9, 9), z = 10 + up * t - 850 * t * t, a0 = g(0, TAU); if (z < 4) continue; paint([q.ix + Math.cos(a) * (20 + v * t), q.iy + Math.sin(a) * (20 + v * t), z], turned(CARD, a0 + spin * t), s); } }
const stone = s => [[-s, 0, s * .35, s * .5], [-s * .35, s * .1, s * .8, s * .75], [s * .45, 0, s * .7, s * .9], [s, -s * .1, s * .25, s * .4]];

/* ---------- style 5: hard light. Straight shards, a white hot middle, a real glow, gone at once ---------- */
const HOTINK = { cInk: PALETTE.blue.INK, cNavy: '#0a2570', cDeep: '#0a50c8', cBlue: '#1a7cff', cCyan: '#1fd6f4', cPale: '#c4f6ff', cWhite: '#ffffff' };
const arts = {}, art = k => arts[k + NTH] ||= { ...ServoShot[k], name: 'Styles: ' + k + NTH, inks: NTH ? { cInk: INK, cNavy: GHOST, cDeep: DARK, cBlue: H4, cCyan: H2, cPale: CORE, cWhite: '#ffffff' } : HOTINK };
/* his own impact: what goes through somebody leaves by their back */
const pierced = (q, t, size, a = 0, wait = 0) => { const T1 = t - wait, S = window.ServoShot; if (T1 < 0 || T1 >= S.HITLIFE) return; const c = Math.cos(a), s = Math.sin(a), dx = q.dx * c - q.dy * s, dy = q.dx * s + q.dy * c, f = n => [q.E[0] + dx * n * size, q.E[1] + dy * n * size, q.E[2]]; env.VX.drawing(art('hit'), f(-S.HB), f(S.HF), 'h', S.buildHit, { uAge: T1, uSeed: q.seed % 60 + a, uR: 22, uSize: size, ...S.HITTIME.read(T1) }, .8); };
const kite = (x, y, a, len, w, p = .3) => { const c = Math.cos(a), s = Math.sin(a); return [0, p, 1].map(f => [x + c * len * f, y + s * len * f, f === p ? w : 0, f === p ? w : 0]).flatMap((v, i, l) => i < 2 ? [v, ...[.33, .66].map(g => v.map((n, j) => mix(n, l[i + 1][j], g)))] : [v]); };
const shards = (q, C, b, t, n, v, wide = Math.PI, a0 = 0, size = 1) => { const g = dice(q.seed + 21); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), die = g(.16, .36), k = t / die, go = v * g(.45, 1.1) * (1 - Math.exp(-8 * t)) / 8, len = g(30, 62) * size, w = g(5, 9) * size; if (k >= 1) continue; hot(C, b, kite(Math.cos(a) * (16 + go), Math.sin(a) * (16 + go), a, len * (1.1 - .5 * k), w * (1 - k * k), .68)); } };
/* a ring of pressure, broken into pieces */
const broken = (q, C, b, r, w, n, open, seed = 0) => { const g = dice(q.seed + seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + g(-.15, .15); hot(C, b, arc(0, 0, r, a, a + TAU / n * open * g(.6, 1), w, .5, 9), { white: .5 }); } };
/* one piece of hard light thrown out: there at once, still for a moment, then it slides on and thins out */
const dart = (C, b, a, len, w, t, life, white = .52, from = 0) => { const p = pop(t, .034), z = leave(t, life * .42, life); if (t <= 0 || z >= 1) return; const o = from + len * (.75 * z + .1 * out(t / life)); hot(C, b, kite(Math.cos(a) * o, Math.sin(a) * o, a, len * p * (1 - .45 * z), w * (1 - z) ** .8, .2), { white: white * (1 - .5 * z), lead: .1 }); };

/* ---------- style 2: flat shapes with no outline, in a few pale steps, a new drawing 12 to 20 times a second ---------- */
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
/* dust: big calm domes with a flat bottom, a few paler on their upper side, rolling out to the sides. q.dust: [pale, shade], two calm colors. The near ones lie in front of the shards */
function domes(q, t) { const [PALE, SHADE] = q.dust || ['#a3aeea', '#7480cb'], g = dice(q.seed + 17), k = t / 1.15; if (k >= 1) return; const dome = (B, L, P, r, x0, y0, m, c) => B.strip(L, P, CARD, Array.from({ length: 17 }, (_, i) => { const v = i / 8 - 1; return [x0 * r + v * r * m, y0 * r, r * m * Math.sqrt(Math.max(0, 1 - v * v)) * .92 + .01, .01]; }), c);
  for (const [a, m] of [[2.75, .8], [.4, .85], [1.95, .55], [1.2, .5], [3.5, 1], [-.35, 1.05], [4.15, .72], [-1, .76]]) { const front = Math.sin(a) < 0, B = front ? K.top : K.air, L = front ? 5 : 1, d = mix(50, 212, out(k * 1.1 + .03, 5)) * g(.9, 1.1), r = 50 * m * (1 - leave(k, .4, 1)) * Math.min(1.08, .3 + .8 * pop(t, .06)), P = [q.ix + Math.cos(a) * d, q.iy + Math.sin(a) * d, 4], w = Math.cos(a) < 0 ? -1 : 1;
    dome(B, L, P, r, 0, 0, 1, PALE); dome(B, L, P, r, .95 * w, 0, .6, PALE); dome(B, L + 1, P, r, .07 * w, 0, .88, SHADE); dome(B, L + 1, P, r, 1 * w, 0, .5, SHADE); } }
/* small leaves thrown off */
const slivers = (q, C, b, t, n, wide, v, fat = 4.2) => { const g = dice(q.seed + 41); for (let i = 0; i < n; i++) { const a = g(-wide, wide), k = t / g(.22, .5), go = g(.5, 1) * v * (1 - Math.exp(-6 * t)) / 6, len = g(16, 36), c = [DEEP, LIT, CORE][Math.floor(g(0, 2.99))]; if (k < 1) K.top.strip(3, C, b, kite(Math.cos(a) * (36 + go), Math.sin(a) * (36 + go), a, len * (1 - k * .5), fat * (1 - k * k), .55), c); } };
/* what flies on after a hit looks short when it goes up or down the screen, so there it is drawn longer */
const longer = (b, dy) => ({ u: b.u.map(v => v * (1 + (dy > 0 ? .7 : .25) * Math.abs(dy))), v: b.v });

/* how an effect ends: a drawing in flat layers is engulfed by circles, big, medium and small, that grow and melt together until nothing is left. The shape itself must not shrink or fade meanwhile
     engulf(C, b, [[S, 'DEEP'], [S2, 'LIT'], [S3, 'CORE']], q.seed, k, { from: [-1, 0], where, alpha })
     k: 0 whole, 1 gone, for example leave(t, .16, .5). from: the side it starts at, mostly the tail. Without it, it starts at the rim. All layers are eaten by the same circles
     In three tones instead of layers: K.flame.fill(C, b, S, seed, k, { from, heat, hot }) */
function engulf(C, b, layers, seed, k, { from = true, where = null, alpha = 1, ghost = 0 } = {}) { if (k >= 1) return; const P = layers[0][0].pts, X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), hot = [(x0 + x1) / 2, (y0 + y1) / 2], size = Math.hypot(x1 - x0, y1 - y0) / 2;
  for (const [S, c] of layers) K.flame.fill(C, b, S, seed, k, { from, where, alpha, ghost, hot, size, heat: { DEEP: -10, LIT: -20, CORE: -30 }[c] ?? 1 }); }

/* somebody who is one line now, from where they stood (q) to where they turn up: it runs over sharp knees, thick at every knee, and the start of it is gone before the end is there. d: how long it runs. c: its colors, from the shade beside it to the middle. Clobber's R, and darker Ike's */
function knees(q, t, d, c = C0, shine = .8) { const far = q.far, g = dice(q.seed), n = 2 + 2 * clamp(Math.round(far / 260), 1, 4), run = out(t / Math.max(.08, d * .8), 2), gone = clamp((t - .06) / (d + .3), 0, 1) ** 1.5, B = [[0, 0]]; for (let i = 1; i < n; i++) B.push([(i + (i % 2 ? .22 : -.3) * g(.6, 1.2)) / n, (i % 2 ? 1 : -1) * g(.12, .2) * Math.min(260, far)]); B.push([1, 0]);
  const P = []; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const f = j / 6, a = B[i], b = B[i + 1], near1 = Math.max(0, 1 - Math.min(f + (i ? 0 : 1), 1 - f + (i === n - 1 ? 1 : 0)) * 2.6); P.push([mix(a[0], b[0], f), mix(a[1], b[1], f), 5 + 17 * near1 ** 1.3]); } P.push([1, 0, 12]); const V = P.filter(p => p[0] >= gone && p[0] <= run + .001).map(([f, o, w]) => [f, o, w * clamp((f - gone) * 5 + .15, 0, 1)]); if (V.length < 2) return; 
  const T = K.top, put = (L, c, k, ox, oy, al = 1) => T.strip(L, q.C, q.b, V.map(([f, o, w]) => [f * far + ox, o + oy, w * k, w * k * .8]), c, al), H = V[V.length - 1]; if (shine) behind(spot(q.C, q.b, H[0] * far, H[1]), 120, shine * (1 - gone)); put(1, c.GHOST, 1.2, -9, -9, .55); put(2, c.DEEP, 1, 0, 0); T.strip(3, q.C, q.b, V.map(([f, o, w]) => [f * far, o + w * .15, w * .62, w * .4]), c.LIT); 
  T.strip(4, q.C, q.b, V.map(([f, o, w]) => [f * far, o + w * .2, Math.max(0, w - 9) * .5, Math.max(0, w - 9) * .4]), c.CORE); }

/* ---------- round somebody: x, y where they stand ---------- */
/* a drawing goes all the way round somebody: what lies behind them is drawn under them, the rest over them. a: the middle of a piece, as an angle on the street */
const around = (a, f) => Math.sin(a) > .12 ? under(f) : f();
/* a shell of six sided plates round somebody, as it looks from the camera. each(C, b, r, x, y, i): the middle of a plate, how it lies, its size, and where it is on the shell from -1 to 1. hex(r) is its shape */
const hexed = r => [[-r, .4], [-r / 2, r * .866], [r / 2, r * .866], [r, .4]].map(([x, w]) => [x, 0, w, w]);
function shell(C, R, cell, each) { let i = 0; for (let row = -3; row <= 3; row++) for (let col = -3; col <= 3; col++) { const x = col * 1.5 * cell / R, y = (row + (col & 1) * .5) * 1.732 * cell / R, d = x * x + y * y; if (d > .9) continue; const z = Math.sqrt(1 - d), n = [0, 1, 2].map(j => CARD.u[j] * x + UP[j] * y - (j ? CAM[j] : 0) * -z), l = Math.hypot(z, x) || 1, u = [0, 1, 2].map(j => CARD.u[j] * z / l - CAM[j] * x / l), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], s = v[2] * UP[2] + v[1] * UP[1] < 0 ? -1 : 1; each([C[0] + n[0] * R, C[1] + n[1] * R, C[2] + n[2] * R], { u, v: v.map(q => q * s) }, cell, x, y, i++); } }
/* a link of a chain, r long: seen from the front, or from its edge. open: snapped, with a gap in one side */
const link = (r, edge, open) => edge ? [[-1, .16], [-.5, .24], [.5, .24], [1, .16]].map(([x, w]) => [x * r, 0, w * r, w * r]) : Array.from({ length: 19 }, (_, i) => { const f = i / 18, a = open ? 1.95 + f * (TAU - 1.1) : f * TAU, c = Math.cos(a), s = Math.sin(a), w = r * .2 * (open && (!i || i === 18) ? .5 : 1); return [Math.sign(c) * Math.abs(c) ** .7 * r * .86, Math.sign(s) * Math.abs(s) ** .7 * r * .5, w, w]; });

/* ---------- casts: q holds everything a drawing needs to know about where it is. x, y who does it, dx, dy the way, far how far away the target stands
     b     faces the camera with u the way it flies           f  lies level with u the way it goes (slashes)
     w     like b, but longer up and down the screen, for what flies on after a hit
     E     the spot it hits, at chest height (ex, ey)          M  who does it, at hip height        S  in front of them, for heavy swings
     ix, iy, area  the middle and the reach of a hit on the ground        once('name') true the first time only       seed  its own dice ---------- */
function cast({ x = 0, y = 0, dx = 1, dy = 0, far = 0, z = 95, reach = far, ...more }) { const l = Math.hypot(dx, dy) || 1; dx = dx / l || 0; dy = dy / l || 0; if (!dx && !dy) dx = 1; const b = along(dx, dy), done = new Set(), ex = x + dx * far, ey = y + dy * far;
  return { x, y, dx, dy, far, z, t: 0, seed: rand(0, 90), b, w: longer(b, dy), f: { u: [dx, dy, 0], v: [-dy, dx, 0] }, M: [x, y, 58], S: [x + dx * 78, y + dy * 78, 70], C: [x, y, z], E: [ex, ey, z], ex, ey, ix: x + dx * reach, iy: y + dy * reach, went: 0, fast: 0, once: k => !done.has(k) && !!done.add(k), ...more }; }

/* see uSolid */
function solid(on) { if (!kit()) return; uSolid.value = on ? 1 : 0; K.layer.glow = on ? 0 : .3; for (const m of K.models) for (const q of [].concat(m.mat || m.material || [])) q.depthTest = !on; for (const m of [K.low, K.air, K.top, K.street, K.flame, ...K.under.all]) m.mat.depthTest = !on; }

return { paints: { solid, get K() { return K; }, get C() { return C0; }, get quiet() { return quiet; }, get NTH() { return NTH; }, kit, under, finish, PALETTE, palette, use, blend, TAU, RAD, AREA, STAY,
  rand, mix, clamp, out, dice, pop, leave, held, CARD, STAND, GROUND, UP, VIEWS, OVERHEAD, swing, trace, along, turned, spot, longer, cast, STRIP, GLOW, DISC, BEAM, leaf, line, arc, jag, inside, kite, stone, torn,
  light, danger, cracks, rocks, flat, behind, strand, shard, domes, slivers, hot, dart, shards, broken, pierced, art, around, shell, hexed, link, shape, edged, engulf, morph, through, placed, glowing, knees } }; };
