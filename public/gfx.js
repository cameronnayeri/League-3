/* 3D drawing with WebGL2. Models are recipes (models.js): shapes fixed to the bones of a skeleton. Animations are
   keyframes on bones (anims.js), shared by every model that has those bone names. Polygons stay sharp at full
   resolution, textures are small and pixelated, the sun casts shadows, and an adjustable ink line goes around
   characters. No game rules here. Used by lab.html now, by the game later. */
(() => {
'use strict';
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
/* 4x4 matrices, column by column like WebGL wants them. z is up, a model faces +y, +x is its right hand */
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  tr: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  sc: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  rot: r => M.mul(M.rz(r[2] || 0), M.mul(M.ry(r[1] || 0), M.rx(r[0] || 0))),
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  ortho(h, n, f) { return [1 / h, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; },
  look(e, t, up) { const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]; },
  xf: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  xf4: (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * p[3]),
  inv(m) { const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return M.id(); d = 1 / d;
    return [(a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d, (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
      (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d, (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d]; },
};
const RAD = Math.PI / 180, hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const TEAM = [['#3f6fe0', '#284a9e'], ['#d9483c', '#932e26']]; // blue side, red side: "team" and "team2" in a recipe
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wob = (p, a) => { if (!a) return p; const h = k => { const s = Math.sin(Math.round(p[0] * 10) * 12.9898 + Math.round(p[1] * 10) * 78.233 + Math.round(p[2] * 10) * 37.719 + k * 19.19) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return [p[0] + h(1) * a, p[1] + h(2) * a, p[2] + h(3) * a]; };

/* ---------- triangles. Each vertex: place 3, picture spot 2, colour 3, part 1, smooth normal 3 ---------- */
const NOTEX = [-999, -999], STRIDE = 12;
function Geo() { const v = []; let start = 0; return { v,
  tri(a, b, c, ta, tb, tc, col, id) { for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) v.push(p[0], p[1], p[2], t[0], t[1], col[0], col[1], col[2], id, 0, 0, 0); },
  quad(a, b, c, d, col, id, uv) { const [t0, t1, t2, t3] = uv || [NOTEX, NOTEX, NOTEX, NOTEX]; this.tri(a, b, c, t0, t1, t2, col, id); this.tri(a, c, d, t0, t2, t3, col, id); },
  begin() { start = v.length; },
  /* smooth normals for the part just made, pointing away from its middle. The ink line grows along them */
  end() { const S = STRIDE, key = i => Math.round(v[i] * 4) + ',' + Math.round(v[i + 1] * 4) + ',' + Math.round(v[i + 2] * 4), acc = new Map(); let cx = 0, cy = 0, cz = 0, n = 0;
    for (let i = start; i < v.length; i += S) { cx += v[i]; cy += v[i + 1]; cz += v[i + 2]; n++; } if (!n) return; cx /= n; cy /= n; cz /= n;
    for (let i = start; i < v.length; i += S * 3) { const a = [v[i], v[i + 1], v[i + 2]], b = [v[i + S], v[i + S + 1], v[i + S + 2]], c = [v[i + 2 * S], v[i + 2 * S + 1], v[i + 2 * S + 2]]; let f = V.cross(V.sub(b, a), V.sub(c, a)); const l = Math.hypot(f[0], f[1], f[2]); if (l < 1e-6) continue; f = [f[0] / l, f[1] / l, f[2] / l];
      if (V.dot(f, [(a[0] + b[0] + c[0]) / 3 - cx, (a[1] + b[1] + c[1]) / 3 - cy, (a[2] + b[2] + c[2]) / 3 - cz]) < 0) f = [-f[0], -f[1], -f[2]];
      for (let k = 0; k < 3; k++) { const kk = key(i + k * S), s = acc.get(kk) || [0, 0, 0]; s[0] += f[0]; s[1] += f[1]; s[2] += f[2]; acc.set(kk, s); } }
    for (let i = start; i < v.length; i += S) { const s = acc.get(key(i)); if (!s) continue; const l = Math.hypot(s[0], s[1], s[2]) || 1; v[i + 9] = s[0] / l; v[i + 10] = s[1] / l; v[i + 11] = s[2] / l; } } }; }

/* the shapes, in their own space. Each calls out(corners, side) for every face */
const SHAPES = {
  box(p, out) { const [w, d, h] = p.size || [20, 20, 20], tp = Array.isArray(p.taper) ? p.taper : [p.taper ?? 1, p.taper ?? 1], W = w / 2, D = d / 2, H = h / 2, X = W * tp[0], Y = D * tp[1], sh = p.shift || [0, 0];
    const b = [[-W, -D, -H], [W, -D, -H], [W, D, -H], [-W, D, -H]], t = [[-X + sh[0], -Y + sh[1], H], [X + sh[0], -Y + sh[1], H], [X + sh[0], Y + sh[1], H], [-X + sh[0], Y + sh[1], H]];
    out([t[2], t[3], b[3], b[2]], 'front'); out([t[0], t[1], b[1], b[0]], 'back'); out([t[1], t[2], b[2], b[1]], 'right'); out([t[3], t[0], b[0], b[3]], 'left'); out([t[3], t[2], t[1], t[0]], 'top'); out([b[0], b[1], b[2], b[3]], 'bottom'); },
  cyl(p, out) { const r = p.r ?? 10, r2 = p.r2 ?? r, h = p.h ?? 20; SHAPES.loft({ n: p.n || 8, turn: p.turn, loft: [[-h / 2, r, r], [h / 2, r2, r2]] }, out); },
  ball(p, out) { const n = Math.max(3, p.n || 8), m = Math.max(2, p.rings || 5), r = Array.isArray(p.r) ? p.r : [p.r ?? 10, p.r ?? 10, p.r ?? 10], at = (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI; return [Math.cos(a) * Math.sin(b) * r[0], Math.sin(a) * Math.sin(b) * r[1], Math.cos(b) * r[2]]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (j === 0) out([a, d, c], 'side'); else if (j === m - 1) out([a, d, b], 'side'); else out([a, d, c, b], 'side'); } },
  /* stacked oval rings, bottom to top: [height, half width, half depth, forward shift, sideways shift]. Heads, bodies, skirts, hats, limbs */
  loft(p, out) { const n = Math.max(3, p.n || 10), R = (p.loft && p.loft.length > 1) ? p.loft : [[-10, 10, 10], [10, 10, 10]], a0 = (p.turn || 0) * RAD;
    const ring = r => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * (r[1] ?? 0) + (r[4] || 0), Math.sin(a) * (r[2] ?? r[1] ?? 0) + (r[3] || 0), r[0]]; }), rs = R.map(ring);
    for (let k = 0; k + 1 < rs.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rs[k][i], b = rs[k][j], c = rs[k + 1][j], d = rs[k + 1][i], tiny = r => (r[1] ?? 0) < .01;
      if (tiny(R[k + 1])) out([a, b, d], 'side'); else if (tiny(R[k])) out([a, c, d], 'side'); else out([a, b, c, d], 'side'); }
    if (p.cap !== false) { const lo = rs[0], hi = rs[rs.length - 1]; if ((R[0][1] ?? 0) > .01) for (let i = 1; i < n - 1; i++) out([lo[0], lo[i + 1], lo[i]], 'bottom'); if ((R[R.length - 1][1] ?? 0) > .01) for (let i = 1; i < n - 1; i++) out([hi[0], hi[i], hi[i + 1]], 'top'); } },
};
const SIDE = { front: [0, 1, 0], back: [0, -1, 0], right: [1, 0, 0], left: [-1, 0, 0], top: [0, 0, 1] }, ACROSS = { front: [-1, 0, 0], back: [1, 0, 0], right: [0, 1, 0], left: [0, -1, 0], top: [1, 0, 0] };
const swapSide = b => /R$/.test(b) ? b.slice(0, -1) + 'L' : /L$/.test(b) ? b.slice(0, -1) + 'R' : b;
/* every part of a recipe, mirrored parts doubled. A right side part (x above 0) with mirror: true also appears on the left */
function partsOf(rec) { const out = []; (rec.parts || []).forEach((p, id) => { if (p.hide) return; out.push({ ...p, id }); if (p.mirror) { const at = p.at || [0, 0, 0], r = p.rot || [0, 0, 0];
  out.push({ ...p, id, at: [-at[0], at[1], at[2]], rot: [r[0], -r[1], -r[2]], bone: swapSide(p.bone || 'root'), flip: true, shift: p.shift ? [-p.shift[0], p.shift[1]] : undefined, loft: p.loft ? p.loft.map(q => [q[0], q[1], q[2], q[3] || 0, -(q[4] || 0)]) : undefined }); } }); return out; }

/* ---------- pictures: tiny pixel art, sharp up close, smoothed far away ---------- */
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), d = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y), i = (y * w + x) * 4; if (!v) continue; const [r, g, b] = hex(v); d.data[i] = r * 255; d.data[i + 1] = g * 255; d.data[i + 2] = b * 255; d.data[i + 3] = 255; } k.putImageData(d, 0, 0); return c; }

/* ---------- animation: keys are [time, turn x, turn y, turn z, move x, move y, move z], turns in degrees ---------- */
const val = k => [k[1] || 0, k[2] || 0, k[3] || 0, k[4] || 0, k[5] || 0, k[6] || 0];
function sample(clip, t) { const out = {}; if (!clip) return out; const L = Math.max(.01, clip.len || 1), loop = clip.loop !== false, ease = clip.ease || 'curve'; t = loop ? ((t % L) + L) % L : Math.max(0, Math.min(L, t));
  for (const b in clip.keys || {}) { const K = clip.keys[b], n = K ? K.length : 0; if (!n) continue; if (n === 1) { out[b] = val(K[0]); continue; }
    let i0, i1, ta, tc; const i = K.findIndex(k => k[0] > t);
    if (i === 0 || i < 0) { if (!loop) { out[b] = val(K[i === 0 ? 0 : n - 1]); continue; } i0 = n - 1; i1 = 0; ta = K[i0][0] - (i === 0 ? L : 0); tc = K[i1][0] + (i === 0 ? 0 : L); }
    else { i0 = i - 1; i1 = i; ta = K[i0][0]; tc = K[i1][0]; }
    const f = tc > ta ? (t - ta) / (tc - ta) : 0, a = val(K[i0]), c = val(K[i1]);
    if (ease === 'linear') out[b] = a.map((v, j) => v + (c[j] - v) * f);
    else if (ease === 'smooth') { const s = f * f * (3 - 2 * f); out[b] = a.map((v, j) => v + (c[j] - v) * s); }
    else { const p0 = val(K[loop ? (i0 - 1 + n) % n : Math.max(0, i0 - 1)]), p3 = val(K[loop ? (i1 + 1) % n : Math.min(n - 1, i1 + 1)]), f2 = f * f, f3 = f2 * f;
      out[b] = a.map((v, j) => .5 * (2 * v + (-p0[j] + c[j]) * f + (2 * p0[j] - 5 * v + 4 * c[j] - p3[j]) * f2 + (-p0[j] + 3 * v - 3 * c[j] + p3[j]) * f3)); } }
  return out; }
function blend(a, b, k) { if (k >= 1) return b; if (k <= 0) return a; const out = {}, Z = [0, 0, 0, 0, 0, 0]; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[n] || Z, y = b[n] || Z; out[n] = x.map((v, j) => v + (y[j] - v) * k); } return out; }
/* which clip a model plays for a move: its own list first, then the shared library */
const clipOf = (rec, move, lib) => { const name = (rec.clips || {})[move] || move; return (rec.anims || {})[name] || ((lib || {})[rec.rig || 'biped'] || {})[name] || null; };

/* ---------- the renderer ---------- */
const ATTR = `layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec3 c; layout(location=3) in float id; layout(location=4) in vec3 sn;`;
const VS = `#version 300 es
${ATTR} uniform mat4 VP, W, S; out vec3 wp; out vec2 uv; out vec3 col; out vec4 sp; flat out float pid;
void main() { vec4 w = W * vec4(p, 1.); wp = w.xyz; uv = t; col = c; pid = id; sp = S * w; gl_Position = VP * w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 wp; in vec2 uv; in vec3 col; in vec4 sp; flat in float pid;
uniform sampler2D tex; uniform sampler2DShadow sh; uniform vec3 sun, eye; uniform float sel, pulse, hi, toon; out vec4 o;
void main() {
  vec3 n = normalize(cross(dFdx(wp), dFdy(wp))), b = col;
  if (uv.x > -500.) { vec4 k = texture(tex, uv); b = b * (1. - k.a) + k.rgb; }
  vec3 s = sp.xyz / sp.w * .5 + .5; float l = 0.; vec2 px = 1. / vec2(textureSize(sh, 0));
  for (int i = 0; i < 4; i++) l += texture(sh, vec3(s.xy + (vec2(float(i & 1), float(i >> 1)) - .5) * 1.5 * px, s.z - .0004));
  l = (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) ? 1. : l * .25;
  float d = max(dot(n, sun), 0.); d = mix(d, smoothstep(.18, .26, d) * .85 + .15 * d, toon); d *= l;
  vec3 sky = mix(vec3(.30, .26, .30), vec3(.50, .58, .74), n.z * .5 + .5), v = normalize(eye - wp);
  vec3 c = b * (sky + vec3(1., .93, .80) * d * 1.05) + pow(1. - max(dot(n, v), 0.), 4.) * .3 * vec3(.75, .85, 1.) * (.3 + .7 * d);
  if (hi > .5 || abs(floor(pid * .5 + .01) - sel) < .5) c = mix(c, vec3(1., .84, .04), pulse);
  o = vec4(c, 1.);
}`;
const DVS = `#version 300 es
${ATTR} uniform mat4 S, W; void main() { gl_Position = S * W * vec4(p, 1.); }`;
const DFS = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.); }`;
/* ink: the model again, grown outward by a few pixels and pushed back, so only its outline and the edges of parts in front show */
const IVS = `#version 300 es
${ATTR} uniform mat4 VP, W; uniform vec3 eye; uniform vec2 res; uniform float wid, push;
void main() { vec4 w = W * vec4(p, 1.); vec3 n = length(sn) > .01 ? normalize(mat3(W) * sn) : vec3(0.); w.xyz += normalize(w.xyz - eye) * push; vec4 q = VP * w; vec2 m = (VP * vec4(n, 0.)).xy; float l = length(m); if (l > 1e-5) q.xy += m / l * wid * 2. / res * q.w; gl_Position = q; }`;
const IFS = `#version 300 es
precision mediump float; uniform vec3 ink; out vec4 o; void main() { o = vec4(ink, 1.); }`;
const PVS = `#version 300 es
${ATTR} uniform mat4 VP, W; flat out float pid; void main() { pid = id; gl_Position = VP * W * vec4(p, 1.); }`;
const PFS = `#version 300 es
precision highp float; flat in float pid; uniform float item; out vec4 o; void main() { o = vec4(item / 255., mod(pid, 256.) / 255., floor(pid / 256.) / 255., 1.); }`;

function create(cv) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const main = prog(VS, FS), depth = prog(DVS, DFS), inkP = prog(IVS, IFS), pickP = prog(PVS, PFS), SM = 2048;
  const shadow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  function texture(canvas, repeat) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); return t; }
  const blank = texture(paint(1, 1, () => '#ffffff'));
  function upload(v) { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 3, 20], [3, 1, 32], [4, 3, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); }); gl.bindVertexArray(null); return { vao, buf, count: v.length / STRIDE }; }
  const drop = m => { for (const b of m.bones) for (const s of b.subs) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); } if (m.atlas) gl.deleteTexture(m.atlas); };

  /* a recipe becomes a model: one set of triangles for each bone */
  function model(rec, team = 0) {
    const col = k => { let v = (rec.colors || {})[k] ?? k; if (v === 'team') v = TEAM[team][0]; if (v === 'team2') v = TEAM[team][1]; return hex(v); };
    const tx = rec.tex || {}, names = Object.keys(tx), rects = {}; let W = 1, H = 1; for (const n of names) { const r = tx[n].rows || []; W += (r[0] || '').length + 1; H = Math.max(H, r.length); }
    let atlas = null; if (names.length) { const pix = {}; let x0 = 0; for (const n of names) { const r = tx[n].rows || [], w = (r[0] || '').length; for (let y = 0; y < r.length; y++) for (let x = 0; x < w; x++) { const ch = r[y][x], k = (tx[n].ink || {})[ch]; if (ch !== '.' && k) pix[(x0 + x) + ',' + y] = k; } rects[n] = [x0 / W, 0, (x0 + w) / W, r.length / H]; x0 += w + 1; }
      atlas = texture(paint(W, H, (x, y) => { const k = pix[x + ',' + y]; if (!k) return null; return '#' + col(k).map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); })); }
    const bones = [], at = {}; for (const [n, b] of Object.entries(rec.bones || {})) { at[n] = bones.length; const s = b[4] == null ? [1, 1, 1] : Array.isArray(b[4]) ? b[4] : [b[4], b[4], b[4]]; bones.push({ n, parent: b[0] == null ? -1 : at[b[0]] ?? -1, off: [b[1] || 0, b[2] || 0, b[3] || 0], scale: s, g: Geo() }); }
    if (!bones.length) { at.root = 0; bones.push({ n: 'root', parent: -1, off: [0, 0, 0], scale: [1, 1, 1], g: Geo() }); }
    const rest = bones.map(() => [0, 0, 0]); bones.forEach((b, i) => { const ps = b.parent < 0 ? [1, 1, 1] : bones[b.parent].scale, po = b.parent < 0 ? [0, 0, 0] : rest[b.parent]; rest[i] = [po[0] + b.off[0] * ps[0], po[1] + b.off[1] * ps[1], po[2] + b.off[2] * ps[2]]; });
    let top = 0;
    for (const p of partsOf(rec)) { const S = SHAPES[p.s || 'box']; if (!S) continue; const bi = at[p.bone || 'root'] ?? 0, b = bones[bi], m = M.mul(M.tr(...(p.at || [0, 0, 0])), M.rot((p.rot || [0, 0, 0]).map(v => v * RAD))), c = col(p.c || '#ff00ff'), r = p.tex && rects[p.tex], face = p.face || 'front', id = p.id * 2 + (p.flip ? 1 : 0);
      const tr = p.texRect || [0, 0, 20, 20], dir = SIDE[face] || SIDE.front, across = ACROSS[face] || ACROSS.front, e = .001 / W, U = u => { u = Math.max(0, Math.min(1, p.flip ? 1 - u : u)); return r[0] + e + (r[2] - r[0] - 2 * e) * u; }, Vv = v => r[1] + e + (r[3] - r[1] - 2 * e) * Math.max(0, Math.min(1, v));
      b.g.begin();
      S(p, (q, side) => { let uv = null;
        if (r && (p.s || 'box') === 'box') { if (side === face && q.length === 4) uv = [[U(0), Vv(0)], [U(1), Vv(0)], [U(1), Vv(1)], [U(0), Vv(1)]]; }
        else if (r) { /* project the picture straight onto the faces that look its way */
          const cen = [0, 1, 2].map(k => q.reduce((s, v) => s + v[k], 0) / q.length); let nn = V.cross(V.sub(q[1], q[0]), V.sub(q[q.length - 1], q[0])); if (V.dot(nn, [cen[0], cen[1], face === 'top' ? cen[2] : 0]) < 0) nn = nn.map(x => -x);
          const pr = v => [(V.dot(v, across) - tr[0]) / tr[2] + .5, face === 'top' ? .5 - (v[1] - tr[1]) / tr[3] : .5 - (v[2] - tr[1]) / tr[3]], pc = pr(cen);
          if (V.dot(V.norm(nn), dir) > .2 && pc[0] >= 0 && pc[0] <= 1 && pc[1] >= 0 && pc[1] <= 1) uv = q.map(v => { const k = pr(v); return [U(k[0]), Vv(k[1])]; }); }
        const w = q.map(v => M.xf(m, wob(v, p.jit || 0))); for (const v of w) top = Math.max(top, rest[bi][2] + v[2] * b.scale[2]);
        if (q.length === 4) b.g.quad(w[0], w[1], w[2], w[3], c, id, uv); else b.g.tri(w[0], w[1], w[2], uv ? uv[0] : NOTEX, uv ? uv[1] : NOTEX, uv ? uv[2] : NOTEX, c, id); });
      b.g.end(); }
    let tris = 0; const out = { rec, atlas, top, rest, bones: bones.map(b => { tris += b.g.v.length / STRIDE / 3; return { n: b.n, parent: b.parent, off: b.off, scale: b.scale, subs: b.g.v.length ? [{ ...upload(b.g.v), tex: atlas || blank }] : [] }; }) }; out.tris = tris; return out;
  }
  /* plain triangles with their own texture, for ground and such: subs = [{ v: [...], tex }] */
  const mesh = subs => ({ top: 0, bones: [{ n: 'root', parent: -1, off: [0, 0, 0], scale: [1, 1, 1], subs: subs.filter(s => s.v.length).map(s => ({ ...upload(s.v), tex: s.tex || blank })) }] });

  /* where every bone of one thing is this frame. Pose: { bone: [turn x, y, z, move x, y, z] } */
  const ZERO = [0, 0, 0, 0, 0, 0];
  function place(it) { const m = it.model, s = it.scale || 1, base = M.mul(M.tr(it.x || 0, it.y || 0, it.z || 0), M.mul(M.rz(it.face || 0), M.sc(s, s, s))), P = it.pose || {}, world = [], out = [];
    m.bones.forEach((b, i) => { const ps = b.parent < 0 ? [1, 1, 1] : m.bones[b.parent].scale, k = P[b.n] || ZERO;
      const local = M.mul(M.tr(b.off[0] * ps[0] + k[3], b.off[1] * ps[1] + k[4], b.off[2] * ps[2] + k[5]), M.rot([k[0] * RAD, k[1] * RAD, k[2] * RAD]));
      world[i] = M.mul(b.parent < 0 ? base : world[b.parent], local); out[i] = M.mul(world[i], M.sc(b.scale[0], b.scale[1], b.scale[2])); });
    return out; }

  let sunDir = V.norm([-.5, .42, .78]);
  function prep(o) { const d = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = o.cam, tg = c.target, cp = Math.cos(c.pitch), eye = [tg[0] - Math.sin(c.yaw) * cp * c.dist, tg[1] - Math.cos(c.yaw) * cp * c.dist, tg[2] + Math.sin(c.pitch) * c.dist];
    const VP = M.mul(M.persp((c.fov || 40) * RAD, W / H, Math.max(5, c.dist / 60), 20000), M.look(eye, tg, [0, 0, 1])), sc = o.shadowAt || tg, SR = o.shadowSize || 1800;
    const S = M.mul(M.ortho(SR, 100, 9000), M.look([sc[0] + sunDir[0] * 4000, sc[1] + sunDir[1] * 4000, sc[2] + sunDir[2] * 4000], sc, [0, 1, 0]));
    return { W, H, d, eye, VP, S, placed: o.items.map(it => ({ it, mats: place(it) })) }; }
  const each = (it, mats, fn) => it.model.bones.forEach((b, i) => { if (!b.subs.length) return; fn(b, mats[i]); for (const s of b.subs) { gl.bindVertexArray(s.vao); fn.sub && fn.sub(s); gl.drawArrays(gl.TRIANGLES, 0, s.count); } });
  function frame(o) { const f = prep(o), { W, H, VP, S, eye, placed } = f;
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    /* shadows first */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.S, false, S); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
    for (const { it, mats } of placed) if (it.shadow !== false) each(it, mats, (b, m) => gl.uniformMatrix4fv(depth.u.W, false, m));
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* then the picture */
    gl.viewport(0, 0, W, H); const bg = hex(o.sky || '#1b2433'); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main.p); const u = main.u; gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.S, false, S); gl.uniform3fv(u.sun, sunDir); gl.uniform3fv(u.eye, eye); gl.uniform1i(u.tex, 0); gl.uniform1i(u.sh, 1); gl.uniform1f(u.toon, o.toon || 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.activeTexture(gl.TEXTURE0); const pulse = .25 + .2 * Math.sin(performance.now() / 120);
    for (const { it, mats } of placed) { gl.uniform1f(u.sel, it.sel ?? -9); const fn = (b, m) => { gl.uniformMatrix4fv(u.W, false, m); const h = it.hiBone != null && b.n === it.hiBone; gl.uniform1f(u.hi, h ? 1 : 0); gl.uniform1f(u.pulse, it.sel != null || h ? pulse : 0); }; fn.sub = s => gl.bindTexture(gl.TEXTURE_2D, s.tex); each(it, mats, fn); }
    /* ink lines */
    gl.useProgram(inkP.p); const iu = inkP.u; gl.uniformMatrix4fv(iu.VP, false, VP); gl.uniform3fv(iu.eye, eye); gl.uniform2f(iu.res, W, H);
    for (const { it, mats } of placed) { const k = it.ink; if (!k || !(k.width > 0)) continue; gl.uniform1f(iu.wid, k.width * f.d * (o.inkScale ?? 1)); gl.uniform1f(iu.push, k.push ?? 6); gl.uniform3fv(iu.ink, hex(k.color || '#1a1420')); each(it, mats, (b, m) => gl.uniformMatrix4fv(iu.W, false, m)); }
    gl.bindVertexArray(null); f.inv = M.inv(VP); return f; }
  /* what is under a point of the screen: { item, part, flip } or null */
  let pk = null; function pick(o, x, y) { const f = prep(o); if (!pk || pk.W !== f.W || pk.H !== f.H) { if (pk) { gl.deleteFramebuffer(pk.fb); gl.deleteRenderbuffer(pk.c); gl.deleteRenderbuffer(pk.z); }
      pk = { W: f.W, H: f.H, fb: gl.createFramebuffer(), c: gl.createRenderbuffer(), z: gl.createRenderbuffer() }; gl.bindRenderbuffer(gl.RENDERBUFFER, pk.c); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, f.W, f.H); gl.bindRenderbuffer(gl.RENDERBUFFER, pk.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, f.W, f.H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pk.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, pk.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pk.z); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, pk.fb); gl.viewport(0, 0, f.W, f.H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(pickP.p); gl.uniformMatrix4fv(pickP.u.VP, false, f.VP);
    f.placed.forEach(({ it, mats }, i) => { gl.uniform1f(pickP.u.item, it.pick === false ? 0 : i + 1); each(it, mats, (b, m) => gl.uniformMatrix4fv(pickP.u.W, false, m)); });
    const px = new Uint8Array(4); gl.readPixels(Math.round(x * f.d), f.H - 1 - Math.round(y * f.d), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
    if (!px[0]) return null; const id = px[1] + px[2] * 256; return { item: px[0] - 1, part: id >> 1, flip: !!(id & 1) }; }
  /* where a point of the screen meets the ground (z = 0), from the last frame */
  function ground(f, x, y) { const nx = x * f.d / f.W * 2 - 1, ny = 1 - y * f.d / f.H * 2, a = M.xf4(f.inv, [nx, ny, -1, 1]), b = M.xf4(f.inv, [nx, ny, 1, 1]), p = a.slice(0, 3).map(v => v / a[3]), q = b.slice(0, 3).map(v => v / b[3]); if (Math.abs(q[2] - p[2]) < 1e-6) return null; const t = p[2] / (p[2] - q[2]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }

  return { gl, model, mesh, texture, drop, frame, pick, ground, set sun(v) { sunDir = V.norm(v); } };
}

const Gfx = { create, Geo, paint, rng, hex, M, V, TEAM, partsOf, swapSide, sample, blend, clipOf, count: rec => partsOf(rec).length };
if (typeof module !== 'undefined') module.exports = Gfx; else window.Gfx = Gfx;
})();
