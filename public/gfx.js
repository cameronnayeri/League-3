/* 3D drawing with WebGL2. Models are recipes (see models.js): boxes, cylinders and balls fixed to the bones of a
   simple skeleton, moved by animations made in code. Polygons stay sharp at full resolution, textures are small and
   pixelated, the sun casts real shadows. No game rules here. Used by lab.html now, by the game later. */
(() => {
'use strict';
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
/* 4x4 matrices, column by column like WebGL wants them. z is up, a model faces +y */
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
};
const RAD = Math.PI / 180, hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const TEAM = [['#3f6fe0', '#284a9e'], ['#d9483c', '#932e26']]; // blue side, red side: "team" and "team2" in a recipe
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wob = (p, a) => { if (!a) return p; const h = k => { let s = Math.sin(Math.round(p[0] * 10) * 12.9898 + Math.round(p[1] * 10) * 78.233 + Math.round(p[2] * 10) * 37.719 + k * 19.19) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return [p[0] + h(1) * a, p[1] + h(2) * a, p[2] + h(3) * a]; };

/* ---------- building triangles. Each vertex: place, texture spot, colour, part number ---------- */
const NOTEX = [-999, -999]; // no picture on this triangle
function Geo() { const v = []; return { v,
  tri(a, b, c, ta, tb, tc, col, id) { for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) v.push(p[0], p[1], p[2], t[0], t[1], col[0], col[1], col[2], id); },
  quad(a, b, c, d, col, id, uv) { const [t0, t1, t2, t3] = uv || [NOTEX, NOTEX, NOTEX, NOTEX]; this.tri(a, b, c, t0, t1, t2, col, id); this.tri(a, c, d, t0, t2, t3, col, id); } }; }
/* the shapes, in their own space, centred on 0. Each calls put(quad or triangle) with the corners */
const SHAPES = {
  box(p, out) { const [w, d, h] = p.size || [20, 20, 20], tp = Array.isArray(p.taper) ? p.taper : [p.taper ?? 1, p.taper ?? 1], W = w / 2, D = d / 2, H = h / 2, X = W * tp[0], Y = D * tp[1], sh = p.shift || [0, 0];
    const b = [[-W, -D, -H], [W, -D, -H], [W, D, -H], [-W, D, -H]], t = [[-X + sh[0], -Y + sh[1], H], [X + sh[0], -Y + sh[1], H], [X + sh[0], Y + sh[1], H], [-X + sh[0], Y + sh[1], H]];
    out([t[2], t[3], b[3], b[2]], 'front'); out([t[0], t[1], b[1], b[0]], 'back'); out([t[1], t[2], b[2], b[1]], 'right'); out([t[3], t[0], b[0], b[3]], 'left'); out([t[3], t[2], t[1], t[0]], 'top'); out([b[0], b[1], b[2], b[3]], 'bottom'); },
  cyl(p, out) { const n = Math.max(3, p.n || 8), r = p.r ?? 10, r2 = p.r2 ?? r, H = (p.h ?? 20) / 2, a0 = (p.turn || 0) * RAD, ring = (rr, z) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * rr, Math.sin(a) * rr, z]; });
    const lo = ring(r, -H), hi = ring(r2, H); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (r2 > 0.01) out([hi[i], hi[j], lo[j], lo[i]], 'side'); else out([[0, 0, H], lo[j], lo[i]], 'side'); }
    if (r2 > 0.01) for (let i = 1; i < n - 1; i++) out([hi[0], hi[i], hi[i + 1]], 'top'); if (r > 0.01) for (let i = 1; i < n - 1; i++) out([lo[0], lo[i + 1], lo[i]], 'bottom'); },
  ball(p, out) { const n = Math.max(3, p.n || 8), m = Math.max(2, p.rings || 5), r = Array.isArray(p.r) ? p.r : [p.r ?? 10, p.r ?? 10, p.r ?? 10], at = (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI; return [Math.cos(a) * Math.sin(b) * r[0], Math.sin(a) * Math.sin(b) * r[1], Math.cos(b) * r[2]]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (j === 0) out([a, d, c], 'side'); else if (j === m - 1) out([a, d, b], 'side'); else out([a, d, c, b], 'side'); } },
};
const swapSide = b => b.replace(/L$/, '\0').replace(/R$/, 'L').replace(/\0$/, 'R');
/* every part of a recipe, mirrored parts doubled. A part on the right side (x above 0) with mirror: true also appears on the left */
function partsOf(rec) { const out = []; (rec.parts || []).forEach((p, id) => { out.push({ ...p, id }); if (p.mirror) { const at = p.at || [0, 0, 0], r = p.rot || [0, 0, 0]; out.push({ ...p, id, at: [-at[0], at[1], at[2]], rot: [r[0], -r[1], -r[2]], bone: swapSide(p.bone || 'root'), flip: true, shift: p.shift ? [-p.shift[0], p.shift[1]] : undefined }); } }); return out; }

/* ---------- textures: tiny pixel pictures, sharp when close, smoothed far away ---------- */
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), d = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y), i = (y * w + x) * 4; if (!v) continue; const [r, g, b] = hex(v); d.data[i] = r * 255; d.data[i + 1] = g * 255; d.data[i + 2] = b * 255; d.data[i + 3] = 255; } k.putImageData(d, 0, 0); return c; }

/* ---------- moves: every model with the usual bones uses these ---------- */
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
function pose(rec, move, t) { const m = rec.motion || {}, st = m.stride ?? .75, arm = m.arms ?? .7, bob = m.bob ?? 7, P = {}, set = (b, x = 0, y = 0, z = 0) => { P[b] = [x, y, z]; }; let lift = 0;
  const br = Math.sin(t * 2.2);
  set('chest', br * .025); set('head', -br * .02); set('armR', 0, -.12 - br * .02); set('armL', 0, .12 + br * .02); set('legR'); set('legL');
  if (move === 'run') { const ph = t * (m.pace ?? 11), s = Math.sin(ph); lift = Math.abs(Math.cos(ph)) * bob;
    set('legR', s * st); set('legL', -s * st); set('armR', -s * arm, -.15); set('armL', s * arm, .15); set('chest', -.16, 0, -s * .12); set('head', .1, 0, s * .1); set('hips', 0, 0, s * .1); }
  if (move === 'attack') { const k = (t % (m.every ?? 1.1)) / (m.every ?? 1.1);
    if ((rec.attack || 'swing') === 'bow') { const draw = ease(k / .45), rel = k > .62 ? ease((k - .62) / .1) : 0, back = k > .62 ? 1 - ease((k - .72) / .28) : 1;
      set('armL', 1.5 * Math.min(1, draw * 1.4) * back, .1, -.25 * draw * back); set('armR', (1.35 - rel * .25) * draw * back, -.2, -.9 * draw * back); set('chest', -.05 * draw, 0, .45 * draw * back); set('head', 0, 0, -.35 * draw * back); }
    else { const up = ease(k / .5), hit = k > .5 ? ease((k - .5) / .12) : 0, rest = k > .75 ? ease((k - .75) / .25) : 0, a = (2.6 * up - 3.0 * hit) * (1 - rest);
      set('armR', a, -.25); set('chest', -.12 * hit * (1 - rest), 0, (.25 * up - .5 * hit) * (1 - rest)); set('armL', .5 * up * (1 - rest), .15); lift = 0; } }
  return { P, lift }; }

/* ---------- the renderer ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec3 c; layout(location=3) in float id;
uniform mat4 VP, W, S; out vec3 wp; out vec2 uv; out vec3 col; out vec4 sp; flat out float pid;
void main() { vec4 w = W * vec4(p, 1.); wp = w.xyz; uv = t; col = c; pid = id; sp = S * w; gl_Position = VP * w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 wp; in vec2 uv; in vec3 col; in vec4 sp; flat in float pid;
uniform sampler2D tex; uniform sampler2DShadow sh; uniform vec3 sun, eye; uniform float sel, pulse; out vec4 o;
void main() {
  vec3 n = normalize(cross(dFdx(wp), dFdy(wp))), b = col;
  if (uv.x > -500.) { vec4 k = texture(tex, uv); b = b * (1. - k.a) + k.rgb; }
  vec3 s = sp.xyz / sp.w * .5 + .5; float l = 0.; vec2 px = 1. / vec2(textureSize(sh, 0));
  for (int i = 0; i < 4; i++) l += texture(sh, vec3(s.xy + (vec2(float(i & 1), float(i >> 1)) - .5) * 1.5 * px, s.z - .0004));
  l = (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) ? 1. : l * .25;
  float d = max(dot(n, sun), 0.) * l;
  vec3 sky = mix(vec3(.30, .26, .30), vec3(.50, .58, .74), n.z * .5 + .5), v = normalize(eye - wp);
  vec3 c = b * (sky + vec3(1., .93, .80) * d * 1.05) + pow(1. - max(dot(n, v), 0.), 4.) * .3 * vec3(.75, .85, 1.) * (.3 + .7 * d);
  if (abs(pid - sel) < .5) c = mix(c, vec3(1., .84, .04), pulse);
  o = vec4(c, 1.);
}`;
const DVS = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 S, W; void main() { gl_Position = S * W * vec4(p, 1.); }`;
const DFS = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.); }`;

function create(cv) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const main = prog(VS, FS), depth = prog(DVS, DFS), SM = 2048;
  const shadow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  function texture(canvas, repeat) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); return t; }
  const blank = texture(paint(1, 1, () => '#ffffff'));
  function upload(v) { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 3, 20], [3, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); }); gl.bindVertexArray(null); return { vao, buf, count: v.length / 9 }; }
  const drop = m => { for (const b of m.bones) for (const s of b.subs) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); } if (m.atlas) gl.deleteTexture(m.atlas); };

  /* a recipe becomes a model: one set of triangles for each bone */
  function model(rec, team = 0) {
    const col = k => { let v = (rec.colors || {})[k] ?? k; if (v === 'team') v = TEAM[team][0]; if (v === 'team2') v = TEAM[team][1]; return hex(v); };
    const tx = rec.tex || {}, names = Object.keys(tx), rects = {}; let W = 1, H = 1; for (const n of names) { const r = tx[n].rows || []; W += (r[0] || '').length + 1; H = Math.max(H, r.length); }
    let atlas = null; if (names.length) { const pix = {}; let x0 = 0; for (const n of names) { const r = tx[n].rows || [], w = (r[0] || '').length; for (let y = 0; y < r.length; y++) for (let x = 0; x < w; x++) { const ch = r[y][x], k = (tx[n].ink || {})[ch]; if (ch !== '.' && k) pix[(x0 + x) + ',' + y] = k; } rects[n] = [x0 / W, 0, (x0 + w) / W, r.length / H]; x0 += w + 1; }
      atlas = texture(paint(W, H, (x, y) => { const k = pix[x + ',' + y]; if (!k) return null; const c = col(k); return '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); })); }
    const bones = [], at = {}; for (const [n, b] of Object.entries(rec.bones || { root: [null, 0, 0, 0] })) { at[n] = bones.length; bones.push({ n, parent: b[0] == null ? -1 : at[b[0]] ?? -1, pivot: [b[1] || 0, b[2] || 0, b[3] || 0], g: Geo() }); }
    if (!bones.length) { at.root = 0; bones.push({ n: 'root', parent: -1, pivot: [0, 0, 0], g: Geo() }); }
    for (const p of partsOf(rec)) { const S = SHAPES[p.s || 'box']; if (!S) continue; const b = bones[at[p.bone || 'root'] ?? 0], m = M.mul(M.tr(...(p.at || [0, 0, 0])), M.rot((p.rot || [0, 0, 0]).map(v => v * RAD))), c = col(p.c || '#ff00ff'), r = p.tex && rects[p.tex], face = p.face || 'front';
      S(p, (q, side) => { const w = q.map(v => M.xf(m, wob(v, p.jit || 0))); let uv = null;
        if (r && side === face && q.length === 4) { const [u0, v0, u1, v1] = r, e = .001 / W, L = p.flip ? u1 - e : u0 + e, R = p.flip ? u0 + e : u1 - e; uv = [[L, v0 + e], [R, v0 + e], [R, v1 - e], [L, v1 - e]]; }
        if (q.length === 4) b.g.quad(w[0], w[1], w[2], w[3], c, p.id, uv); else b.g.tri(w[0], w[1], w[2], NOTEX, NOTEX, NOTEX, c, p.id); }); }
    return { rec, atlas, bones: bones.map(b => ({ n: b.n, parent: b.parent, pivot: b.pivot, subs: b.g.v.length ? [{ ...upload(b.g.v), tex: atlas || blank }] : [] })) };
  }
  /* plain triangles with their own texture, for ground and such: subs = [{ v: [...], tex }] */
  const mesh = subs => ({ bones: [{ n: 'root', parent: -1, pivot: [0, 0, 0], subs: subs.filter(s => s.v.length).map(s => ({ ...upload(s.v), tex: s.tex || blank })) }] });

  /* where every bone of one thing is this frame */
  function place(it) { const m = it.model, base = M.mul(M.tr(it.x || 0, it.y || 0, it.z || 0), M.mul(M.rz(it.face || 0), M.sc(it.scale || 1, it.scale || 1, it.scale || 1)));
    const { P, lift } = m.rec ? pose(m.rec, it.move || 'idle', it.t || 0) : { P: {}, lift: 0 }, out = [];
    for (const b of m.bones) { const par = b.parent < 0 ? null : m.bones[b.parent], off = par ? V.sub(b.pivot, par.pivot) : [b.pivot[0], b.pivot[1], b.pivot[2] + (b.n === 'root' ? 0 : lift)];
      const local = M.mul(M.tr(off[0], off[1], off[2] + (b.n === 'root' ? lift : 0)), M.rot(P[b.n] || [0, 0, 0])); out.push(par ? M.mul(out[b.parent], local) : M.mul(base, local)); }
    return out; }

  let sunDir = V.norm([-.5, .42, .78]);
  function frame(o) { const d = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * d), H = Math.round(cv.clientHeight * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = o.cam, tg = c.target, cp = Math.cos(c.pitch), eye = [tg[0] - Math.sin(c.yaw) * cp * c.dist, tg[1] - Math.cos(c.yaw) * cp * c.dist, tg[2] + Math.sin(c.pitch) * c.dist];
    const VP = M.mul(M.persp((c.fov || 40) * RAD, W / H, 40, 20000), M.look(eye, tg, [0, 0, 1])), sc = o.shadowAt || tg, SR = o.shadowSize || 1800;
    const S = M.mul(M.ortho(SR, 100, 9000), M.look([sc[0] + sunDir[0] * 4000, sc[1] + sunDir[1] * 4000, sc[2] + sunDir[2] * 4000], sc, [0, 1, 0]));
    const placed = o.items.map(it => ({ it, mats: place(it) }));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    /* shadows first */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.S, false, S); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
    for (const { it, mats } of placed) if (it.shadow !== false) it.model.bones.forEach((b, i) => { gl.uniformMatrix4fv(depth.u.W, false, mats[i]); for (const s of b.subs) { gl.bindVertexArray(s.vao); gl.drawArrays(gl.TRIANGLES, 0, s.count); } });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* then the picture */
    gl.viewport(0, 0, W, H); const bg = hex(o.sky || '#1b2433'); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main.p); const u = main.u; gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.S, false, S); gl.uniform3fv(u.sun, sunDir); gl.uniform3fv(u.eye, eye); gl.uniform1i(u.tex, 0); gl.uniform1i(u.sh, 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadow); gl.activeTexture(gl.TEXTURE0);
    for (const { it, mats } of placed) { gl.uniform1f(u.sel, it.sel ?? -9); gl.uniform1f(u.pulse, it.sel != null ? .25 + .2 * Math.sin(performance.now() / 120) : 0);
      it.model.bones.forEach((b, i) => { gl.uniformMatrix4fv(u.W, false, mats[i]); for (const s of b.subs) { gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.bindVertexArray(s.vao); gl.drawArrays(gl.TRIANGLES, 0, s.count); } }); }
    gl.bindVertexArray(null); return { VP, eye, W, H }; }

  return { gl, model, mesh, texture, drop, frame, set sun(v) { sunDir = V.norm(v); } };
}

const Gfx = { create, Geo, paint, rng, hex, M, V, TEAM, partsOf, count: rec => partsOf(rec).length };
if (typeof module !== 'undefined') module.exports = Gfx; else window.Gfx = Gfx;
})();
