/* 3D drawing on three.js. Two kinds of model:
   recipes (models.js): shapes on bones, built here into one skinned mesh, posed by keyframe clips (anims.js);
   assets (public/assets/*.glb): finished models from the Blender pipeline, with their own skeleton and clips.
   The world is z up, a model faces +y and its right hand is +x, one unit is one game unit.
   Colours are flat by default (the look comes from colours and painted textures), lit is an option.
   The ink line is drawn last, around each character as the player sees it. No game rules here. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { Fro } from './fro.js'; // springy hair
import { Dangle } from './dangle.js'; // a loose snorkel
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const RAD = Math.PI / 180, hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const TEAM = [['#3f6fe0', '#284a9e'], ['#d9483c', '#932e26']]; // blue side, red side: "team" and "team2" in a recipe
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wob = (p, a) => { if (!a) return p; const h = k => { const s = Math.sin(Math.round(p[0] * 10) * 12.9898 + Math.round(p[1] * 10) * 78.233 + Math.round(p[2] * 10) * 37.719 + k * 19.19) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return [p[0] + h(1) * a, p[1] + h(2) * a, p[2] + h(3) * a]; };
const lin = c => { const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); return [k.r, k.g, k.b]; };

/* ---------- plain triangles for ground and such. Each vertex: place 3, picture spot 2, colour 3, part 1 ---------- */
const NOTEX = [-999, -999], STRIDE = 9;
function Geo() { const v = []; return { v,
  tri(a, b, c, ta, tb, tc, col, id) { for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) v.push(p[0], p[1], p[2], t[0], t[1], col[0], col[1], col[2], id); },
  quad(a, b, c, d, col, id, uv) { const [t0, t1, t2, t3] = uv || [NOTEX, NOTEX, NOTEX, NOTEX]; this.tri(a, b, c, t0, t1, t2, col, id); this.tri(a, c, d, t0, t2, t3, col, id); } }; }

/* ---------- recipe shapes, in their own space. Each calls out(corners, side) for every face ---------- */
const SHAPES = {
  box(p, out) { const [w, d, h] = p.size || [20, 20, 20], tp = Array.isArray(p.taper) ? p.taper : [p.taper ?? 1, p.taper ?? 1], W = w / 2, D = d / 2, H = h / 2, X = W * tp[0], Y = D * tp[1], sh = p.shift || [0, 0];
    const b = [[-W, -D, -H], [W, -D, -H], [W, D, -H], [-W, D, -H]], t = [[-X + sh[0], -Y + sh[1], H], [X + sh[0], -Y + sh[1], H], [X + sh[0], Y + sh[1], H], [-X + sh[0], Y + sh[1], H]];
    out([t[2], t[3], b[3], b[2]], 'front'); out([t[0], t[1], b[1], b[0]], 'back'); out([t[1], t[2], b[2], b[1]], 'right'); out([t[3], t[0], b[0], b[3]], 'left'); out([t[3], t[2], t[1], t[0]], 'top'); out([b[0], b[1], b[2], b[3]], 'bottom'); },
  cyl(p, out) { const r = p.r ?? 10, r2 = p.r2 ?? r, h = p.h ?? 20; SHAPES.loft({ n: p.n || 8, turn: p.turn, loft: [[-h / 2, r, r], [h / 2, r2, r2]] }, out); },
  ball(p, out) { const n = Math.max(3, p.n || 8), m = Math.max(2, p.rings || 5), r = Array.isArray(p.r) ? p.r : [p.r ?? 10, p.r ?? 10, p.r ?? 10], at = (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI; return [Math.cos(a) * Math.sin(b) * r[0], Math.sin(a) * Math.sin(b) * r[1], Math.cos(b) * r[2]]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (j === 0) out([a, d, c], 'side'); else if (j === m - 1) out([a, d, b], 'side'); else out([a, d, c, b], 'side'); } },
  /* prism: a flat outline (poly, [x, y] points going round, convex) pushed along z through rings [z, scale x, scale y, move x, move y]. Chamfered plates and housings */
  prism(p, out) { const P = p.poly || [[-10, -10], [10, -10], [10, 10], [-10, 10]], R = p.rings || [[-10, 1, 1], [10, 1, 1]], n = P.length, rs = R.map(r => P.map(([x, y]) => [x * (r[1] ?? 1) + (r[3] || 0), y * (r[2] ?? r[1] ?? 1) + (r[4] || 0), r[0]]));
    for (let k = 0; k + 1 < rs.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; out([rs[k][i], rs[k][j], rs[k + 1][j], rs[k + 1][i]], 'side'); }
    if (p.cap !== false) { const lo = rs[0], hi = rs[rs.length - 1]; for (let i = 1; i < n - 1; i++) { out([lo[0], lo[i + 1], lo[i]], 'bottom'); out([hi[0], hi[i], hi[i + 1]], 'top'); } } },
  loft(p, out) { const n = Math.max(3, p.n || 10), R = (p.loft && p.loft.length > 1) ? p.loft : [[-10, 10, 10], [10, 10, 10]], a0 = (p.turn || 0) * RAD;
    const ring = r => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * (r[1] ?? 0) + (r[4] || 0), Math.sin(a) * (r[2] ?? r[1] ?? 0) + (r[3] || 0), r[0]]; }), rs = R.map(ring);
    for (let k = 0; k + 1 < rs.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rs[k][i], b = rs[k][j], c = rs[k + 1][j], d = rs[k + 1][i], tiny = r => (r[1] ?? 0) < .01;
      if (tiny(R[k + 1])) out([a, b, d], 'side'); else if (tiny(R[k])) out([a, c, d], 'side'); else out([a, b, c, d], 'side'); }
    if (p.cap !== false) { const lo = rs[0], hi = rs[rs.length - 1]; if ((R[0][1] ?? 0) > .01) for (let i = 1; i < n - 1; i++) out([lo[0], lo[i + 1], lo[i]], 'bottom'); if ((R[R.length - 1][1] ?? 0) > .01) for (let i = 1; i < n - 1; i++) out([hi[0], hi[i], hi[i + 1]], 'top'); } },
};
const SIDE = { front: [0, 1, 0], back: [0, -1, 0], right: [1, 0, 0], left: [-1, 0, 0], top: [0, 0, 1] }, ACROSS = { front: [-1, 0, 0], back: [1, 0, 0], right: [0, 1, 0], left: [0, -1, 0], top: [1, 0, 0] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const swapSide = b => /R$/.test(b) ? b.slice(0, -1) + 'L' : /L$/.test(b) ? b.slice(0, -1) + 'R' : b;
function partsOf(rec) { const out = []; (rec.parts || []).forEach((p, id) => { if (p.hide) return; out.push({ ...p, id }); if (p.mirror) { const at = p.at || [0, 0, 0], r = p.rot || [0, 0, 0];
  out.push({ ...p, id, at: [-at[0], at[1], at[2]], rot: [r[0], -r[1], -r[2]], bone: swapSide(p.bone || 'root'), flip: true, shift: p.shift ? [-p.shift[0], p.shift[1]] : undefined, loft: p.loft ? p.loft.map(q => [q[0], q[1], q[2], q[3] || 0, -(q[4] || 0)]) : undefined }); } }); return out; }
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), d = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y), i = (y * w + x) * 4; if (!v) continue; const [r, g, b] = hex(v); d.data[i] = r * 255; d.data[i + 1] = g * 255; d.data[i + 2] = b * 255; d.data[i + 3] = 255; } k.putImageData(d, 0, 0); return c; }

/* ---------- keyframe clips: keys are [time, turn x, turn y, turn z, move x, move y, move z], turns in degrees ---------- */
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
const clipOf = (rec, move, lib) => { const name = (rec.clips || {})[move] || move; return (rec.anims || {})[name] || ((lib || {})[rec.rig || 'biped'] || {})[name] || null; };

/* ---------- the yellow flash on a picked part or bone ---------- */
/* a recipe with shade gets shading by the way each face points, lit from the camera's upper left. Only that recipe: the rest of the game stays flat.
   shade: [light, dark] is a plain light to dark ramp.
   shade: { paint: 1 } is the illustrated look: painted yellow goes warm in the light and deep amber in shadow, ivory stays soft,
   graphite goes cool, and faces turned right at the light catch a small highlight. Which is which comes from the colour itself */
const SHADE_PAINT = `{ vec3 n = normalize(vShadeN); n *= gl_FrontFacing ? 1. : -1.; vec3 L = normalize(vec3(-.5, .6, .62)), c = diffuseColor.rgb;
  float t = smoothstep(-.35, .9, dot(n, L)), hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = hi > .001 ? (hi - lo) / hi : 0., lum = dot(c, vec3(.2126, .7152, .0722));
  float wy = smoothstep(.45, .7, sat), wi = (1. - wy) * smoothstep(.12, .3, lum), wg = 1. - wy - wi;
  vec3 dark = wy * vec3(.5, .33, .2) + wi * vec3(.66, .62, .62) + wg * vec3(.6, .64, .76), light = wy * vec3(1.1, 1.03, .88) + wi * vec3(1.05, 1.03, 1.) + wg * vec3(1.3, 1.32, 1.4);
  float spec = smoothstep(.9, .975, dot(n, normalize(L + vec3(0., 0., 1.)))) * (wy * .16 + wi * .2 + wg * .04);
  diffuseColor.rgb = c * mix(dark, light, t) + spec * mix(vec3(1., .93, .78), vec3(1.), wi); }`;
function shaded(m, how) { const before = m.onBeforeCompile, paint = !Array.isArray(how), [hi, lo] = paint ? [1, 1] : how;
  m.onBeforeCompile = (sh, r) => { if (before) before.call(m, sh, r);
    sh.vertexShader = 'varying vec3 vShadeN;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvShadeN = normalize(transformedNormal);');
    sh.fragmentShader = 'varying vec3 vShadeN;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (paint ? SHADE_PAINT : `{ vec3 n = normalize(vShadeN); n *= gl_FrontFacing ? 1. : -1.; float l = dot(n, normalize(vec3(-.45, .55, .7))); diffuseColor.rgb *= mix(${lo.toFixed(3)}, ${hi.toFixed(3)}, smoothstep(-.35, .85, l)); }`)); };
  const key = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => key() + (paint ? 'paint' : 'shaded' + hi + lo); m.needsUpdate = true; return m; }
function flashable(m) { const u = { sel: { value: -9 }, selBone: { value: -9 }, pulse: { value: 0 } }; m.userData.hi = u;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute float part;\nattribute float bonei;\nuniform float sel;\nuniform float selBone;\nvarying float vHi;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHi = (abs(floor(part * .5 + .01) - sel) < .5 || abs(bonei - selBone) < .5) ? 1. : 0.;');
    sh.fragmentShader = 'uniform float pulse;\nvarying float vHi;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .75, .02), vHi * pulse);'); };
  m.customProgramCacheKey = () => 'flash'; return m; }

/* ---------- the retro look, all off unless asked for. Every material reads the same numbers, so sliders work without rebuilding anything.
   Snap: corners land on a grid of whole pixels, so models wobble as they move. Warp: pictures stretch flat across each triangle, without depth correction.
   Warp multiplies the picture spot by depth in the vertex step and divides it back per pixel, which cancels the correction the card does on its own. ---------- */
const RU = { rSnap: { value: 0 }, rScreen: { value: new THREE.Vector2(1, 1) }, rWarp: { value: 0 } }, RETRO = new WeakSet();
/* the mood: one colour laid over the whole world, fog with distance, and how strong lamps are. Each material has a weight, rMood: the world 1, characters less so
   they stay readable, lights 0, and -1 for passes that must not change. rCut: buildings between the player and the camera turn see through */
const MU = { mOn: { value: 0 }, mMul: { value: new THREE.Vector3(1, 1, 1) }, mSat: { value: 1 }, mFog: { value: new THREE.Vector3() }, mFogA: { value: 0 }, mDist: { value: 2000 }, mLamp: { value: 1 }, mCut: { value: new THREE.Vector4(0, 0, 0, 0) } };
const MOOD_HEAD = 'varying float vDeep;\nvarying vec3 vWorld;\nuniform vec2 rScreen;\nuniform vec3 rHitC;\nuniform float rMood, rCut, rAdd, rHit, mOn, mSat, mFogA, mDist, mLamp;\nuniform vec3 mMul, mFog;\nuniform vec4 mCut;\n';
const MOOD_FS = `#include <opaque_fragment>
  if (rCut > .5 && mCut.w > 0. && vWorld.z > 24. && vDeep < mCut.z - 30.) { vec2 d = gl_FragCoord.xy / rScreen - mCut.xy; d.x *= rScreen.x / rScreen.y; float q = mod(floor(gl_FragCoord.x * .5) + floor(gl_FragCoord.y * .5), 2.), l = length(d * vec2(1., .8)) / mCut.w; if (l < .72 || (l < 1. && q < .5)) discard; }
  if (mOn > .5 && rMood > -.5) { vec3 c = gl_FragColor.rgb; float fog = smoothstep(1.02, 2.3, vDeep / mDist) * mFogA;
    if (rMood > 0.) { c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, mix(1., mSat, rMood)); c *= mix(vec3(1.), mMul, rMood); c = mix(c, mFog, fog * (rMood > .9 ? 1. : .6)); }
    else { c *= mLamp; c = rAdd > .5 ? c * (1. - fog) : mix(c, mFog, fog * .45); }
    gl_FragColor.rgb = c; }
  if (rHit > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, rHitC, rHit);`;
const RETRO_VS = `#include <project_vertex>
  if (rSnap > 0. && gl_Position.w > 0.) { vec2 g = rScreen / (2. * rSnap); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * g + .5) / g * gl_Position.w; }
  vDeep = gl_Position.w; vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
  vRetroW = mix(1., gl_Position.w, rWarp);
  #ifdef USE_MAP
  vMapUv *= vRetroW;
  #endif`;
const HIT = new WeakMap(), HITC = new WeakMap(), WHITE = new THREE.Color(1, 1, 1); // how white each material is right now, for the flash on a hit, and its colour (white unless an item says flashColor)
function retro(m, mood = 1, cut = 0, add = 0) { if (RETRO.has(m)) return m; RETRO.add(m); const hit = { value: 0 }, hitC = { value: new THREE.Color(1, 1, 1) }; HIT.set(m, hit); HITC.set(m, hitC); const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); Object.assign(sh.uniforms, RU, MU, { rMood: { value: mood }, rCut: { value: cut }, rAdd: { value: add }, rHit: hit, rHitC: hitC });
    sh.vertexShader = 'varying float vDeep;\nvarying vec3 vWorld;\nuniform float rSnap;\nuniform vec2 rScreen;\nuniform float rWarp;\nvarying float vRetroW;\n' + sh.vertexShader.replace('#include <project_vertex>', RETRO_VS);
    sh.fragmentShader = 'varying float vRetroW;\n' + MOOD_HEAD + sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace(/vMapUv/g, '(vMapUv / vRetroW)')).replace('#include <opaque_fragment>', MOOD_FS); };
  m.customProgramCacheKey = () => key + '|retro'; return m; }
/* fewer colours, with a 4 by 4 dither, drawn from the small picture to the screen with square pixels */
const POST_FS = `uniform sampler2D src; uniform vec2 size; uniform float levels; uniform float dith; varying vec2 vUv;
void main() { vec4 c = linearToOutputTexel(texture2D(src, vUv));
  if (levels > 1.) { float n = levels - 1., d = 0.;
    if (dith > .5) { ivec2 q = ivec2(mod(floor(vUv * size), 4.)); float b[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.); d = (b[q.x + q.y * 4] + .5) / 16. - .5; }
    c.rgb = clamp(floor(c.rgb * n + .5 + d) / n, 0., 1.); }
  gl_FragColor = vec4(c.rgb, 1.); }`;

/* ---------- the ink line: every inked thing gets a number, then a last pass draws where numbers meet ---------- */
const INK_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const INK_FS = `uniform sampler2D ids; uniform vec2 px; uniform float wid; uniform vec3 ink; uniform float soft;
void main() { vec2 at = gl_FragCoord.xy * px; float c = texture2D(ids, at).r, best = 99.; bool near = false;
  for (int i = 0; i < 14; i++) { float a = float(i) * .4488, q = texture2D(ids, at + vec2(cos(a), sin(a)) * (i % 2 == 0 ? wid : wid * .55) * px).r; if (abs(q - c) > .002) { near = true; break; } }
  if (!near) discard; // most of the picture ends here, after a few looks instead of 144
  for (int i = 0; i < 16; i++) { float a = float(i) * .3927; vec2 d = vec2(cos(a), sin(a));
    for (int j = 1; j <= 5; j++) { float r = wid * float(j) / 5.; float q = texture2D(ids, at + d * r * px).r; if (q > .002 && abs(q - c) > .002) { best = min(best, r); break; } } }
  float a = soft > 0. ? soft * pow(clamp(1. - best / wid, 0., 1.), 1.6) : clamp(wid + .75 - best, 0., 1.); if (a <= 0.) discard; gl_FragColor = vec4(ink, a); }`; // soft: a glow fading out over wid instead of a hard line

function create(cv) {
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: (devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 10, 60000); camera.up.set(0, 0, 1);
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x5a4a40, 1.6), sun = new THREE.DirectionalLight(0xfff1dc, 2.4); hemi.up.set(0, 0, 1); hemi.position.set(0, 0, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; scene.add(hemi, sun, sun.target); let sunDir = new THREE.Vector3(-.5, .42, .78).normalize();
  const live = new Set(), MATS = new WeakMap(), SRC = new WeakMap(), LAYERS = []; // every model made; materials kept by shape, since cloning copies userData as plain data; LAYERS: plain mesh parts marked over, like a road lying on grass, pushed forward while snapping so they still win
  const ids = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }), idMats = new Map(), black = retro(new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), -1), blackCut = retro(new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), -1, 1);
  const idMat = n => { if (!idMats.has(n)) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(n / 255, 0, 0, THREE.LinearSRGBColorSpace); idMats.set(n, retro(m, -1)); } return idMats.get(n); };
  const inkMat = new THREE.ShaderMaterial({ uniforms: { ids: { value: ids.texture }, px: { value: new THREE.Vector2() }, wid: { value: 2 }, ink: { value: new THREE.Vector3() }, soft: { value: 0 } }, vertexShader: INK_VS, fragmentShader: INK_FS, transparent: true, depthTest: false, depthWrite: false });
  const inkScene = new THREE.Scene(), inkCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const INKN = 200, inkGeo = new THREE.BufferGeometry(), inkPos = new THREE.BufferAttribute(new Float32Array(INKN * 18), 3).setUsage(THREE.DynamicDrawUsage); inkGeo.setAttribute('position', inkPos); inkGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(INKN * 12), 2)); { const q = new THREE.Mesh(inkGeo, inkMat); q.frustumCulled = false; inkScene.add(q); }
  /* the ink pass only looks at the boxes of the screen that hold an inked thing */
  let boxes = []; const BV = new THREE.Vector3(); function boxOf(m, it, pad, W, H) { const s = it.scale || 1, rad = (m.rad || m.top || 100) * s, t = Math.tan(camera.fov * RAD / 2); BV.set(it.x || 0, it.y || 0, (it.z || 0) + m.top * s / 2).applyMatrix4(camera.matrixWorldInverse); const d = -BV.z; if (d - rad < camera.near) { if (d + rad > camera.near) boxes.push([-1, -1, 1, 1]); return; }
    const x = BV.x / (d * t * camera.aspect), y = BV.y / (d * t), rx = rad / ((d - rad) * t * camera.aspect) + pad / W * 2, ry = rad / ((d - rad) * t) + pad / H * 2, b = [Math.max(-1, x - rx), Math.max(-1, y - ry), Math.min(1, x + rx), Math.min(1, y + ry)]; if (b[0] < b[2] && b[1] < b[3]) boxes.push(b); }
  const lo = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType, depthBuffer: true });
  const postMat = new THREE.ShaderMaterial({ uniforms: { src: { value: lo.texture }, size: { value: new THREE.Vector2() }, levels: { value: 0 }, dith: { value: 0 } }, vertexShader: INK_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false });
  const postScene = new THREE.Scene(); postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

  function texture(canvas, repeat) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
  /* mul: a picture laid over what is behind it by multiplying, white leaves it as it is. The picture comes in decoded to linear, so it is put back to its own grays first, or a mid gray multiplies like near black. How strong is the red of the vertex color, so a mesh made weaker fades it */
  const mulMat = map => { const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: 'varying vec2 vU; varying float vK; void main() { vU = uv; vK = pow(color.r, .4545); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying float vK; void main() { vec3 t = pow(texture2D(map, vU).rgb, vec3(.4545)); gl_FragColor = vec4(mix(vec3(1.), t, vK), 1.); }' }); return { flat: m, lit: m }; };
  const mats = (map, flash, mood = 1, cut = 0, add = 0, fade = null) => { const mk = (C, o) => { const m = new C({ vertexColors: true, map, side: THREE.DoubleSide, ...(add ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } : fade != null ? { transparent: true, depthWrite: false, opacity: fade } : {}), ...o }); return retro(flash ? flashable(m) : m, mood, cut, add); }; return { flat: mk(THREE.MeshBasicMaterial), lit: mk(THREE.MeshLambertMaterial, { flatShading: true }) }; };

  /* a recipe becomes one skinned mesh: every corner follows exactly one bone */
  function model(rec, team = 0) {
    const colRaw = k => { let v = (rec.colors || {})[k] ?? k; if (v === 'team') v = TEAM[team][0]; if (v === 'team2') v = TEAM[team][1]; return v; };
    /* pictures: each (picture, part colour) gets its own spot, the see through pixels filled with that colour. Spot 0 is plain white */
    const tx = rec.tex || {}, spots = new Map(); for (const p of partsOf(rec)) if (p.tex && tx[p.tex]) spots.set(p.tex + '|' + p.c, [p.tex, p.c]);
    let W = 4, H = 4; for (const [, [n]] of spots) { const r = tx[n].rows || []; W += (r[0] || '').length + 2; H = Math.max(H, r.length); }
    const where = {}, fill = {}; let x0 = 4; for (const [key, [n, c]] of spots) { const r = tx[n].rows || [], w = (r[0] || '').length; where[key] = [x0 / W, 0, (x0 + w) / W, r.length / H]; for (let y = 0; y < r.length; y++) for (let x = 0; x < w; x++) { const ch = r[y][x], k = (tx[n].ink || {})[ch]; fill[(x0 + x) + ',' + y] = ch !== '.' && k ? colRaw(k) : colRaw(c); } x0 += w + 2; }
    const atlas = texture(paint(W, H, (x, y) => x < 4 && y < 4 ? '#ffffff' : fill[x + ',' + y] || null)); atlas.minFilter = THREE.NearestMipmapLinearFilter; const WHITE = [2 / W, 2 / H];
    /* bones, with their sizes worked into where everything sits */
    const bones = [], at = {}; for (const [n, b] of Object.entries(rec.bones || {})) { at[n] = bones.length; const s = b[4] == null ? [1, 1, 1] : Array.isArray(b[4]) ? b[4] : [b[4], b[4], b[4]]; bones.push({ n, parent: b[0] == null ? -1 : at[b[0]] ?? -1, off: [b[1] || 0, b[2] || 0, b[3] || 0], scale: s }); }
    if (!bones.length) { at.root = 0; bones.push({ n: 'root', parent: -1, off: [0, 0, 0], scale: [1, 1, 1] }); }
    const rest = []; bones.forEach((b, i) => { const ps = b.parent < 0 ? [1, 1, 1] : bones[b.parent].scale, po = b.parent < 0 ? [0, 0, 0] : rest[b.parent]; b.local = [b.off[0] * ps[0], b.off[1] * ps[1], b.off[2] * ps[2]]; rest[i] = [po[0] + b.local[0], po[1] + b.local[1], po[2] + b.local[2]]; });
    const P = [], C = [], U = [], SI = [], SW = [], PI = [], BI = []; let top = 0; const mtx = new THREE.Matrix4(), e = new THREE.Euler(), v3 = new THREE.Vector3();
    for (const p of partsOf(rec)) { const S = SHAPES[p.s || 'box']; if (!S) continue; const bi = at[p.bone || 'root'] ?? 0, b = bones[bi], col = lin(hex(colRaw(p.c || '#ff00ff'))), spot = p.tex && where[p.tex + '|' + p.c], face = p.face || 'front', id = p.id * 2 + (p.flip ? 1 : 0);
      const r0 = p.rot || [0, 0, 0]; e.set(r0[0] * RAD, r0[1] * RAD, r0[2] * RAD, 'ZYX'); mtx.makeRotationFromEuler(e).setPosition(...(p.at || [0, 0, 0]));
      const tr = p.texRect || [0, 0, 20, 20], dir = SIDE[face] || SIDE.front, across = ACROSS[face] || ACROSS.front, pad = .01 / W, U0 = u => { u = Math.max(0, Math.min(1, p.flip ? 1 - u : u)); return spot[0] + pad + (spot[2] - spot[0] - 2 * pad) * u; }, V0 = v => spot[1] + pad + (spot[3] - spot[1] - 2 * pad) * Math.max(0, Math.min(1, v));
      S(p, (q, side) => { let uv = null;
        if (spot && (p.s || 'box') === 'box') { if (side === face && q.length === 4) uv = [[U0(0), V0(0)], [U0(1), V0(0)], [U0(1), V0(1)], [U0(0), V0(1)]]; }
        else if (spot) { const cen = [0, 1, 2].map(k => q.reduce((s, v) => s + v[k], 0) / q.length); let nn = cross(sub(q[1], q[0]), sub(q[q.length - 1], q[0])); if (dot(nn, [cen[0], cen[1], face === 'top' ? cen[2] : 0]) < 0) nn = nn.map(x => -x); const l = Math.hypot(...nn) || 1;
          const pr = v => [(dot(v, across) - tr[0]) / tr[2] + .5, face === 'top' ? .5 - (v[1] - tr[1]) / tr[3] : .5 - (v[2] - tr[1]) / tr[3]], pc = pr(cen);
          if (dot(nn, dir) / l > .2 && pc[0] >= 0 && pc[0] <= 1 && pc[1] >= 0 && pc[1] <= 1) uv = q.map(v => { const k = pr(v); return [U0(k[0]), V0(k[1])]; }); }
        const w = q.map(v => { v3.set(...wob(v, p.jit || 0)).applyMatrix4(mtx); return [v3.x * b.scale[0] + rest[bi][0], v3.y * b.scale[1] + rest[bi][1], v3.z * b.scale[2] + rest[bi][2]]; });
        const tris = q.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];
        for (const t of tris) for (const k of t) { P.push(...w[k]); top = Math.max(top, w[k][2]); if (uv) { C.push(1, 1, 1); U.push(uv[k][0], 1 - uv[k][1]); } else { C.push(...(rec.tint ? rec.tint(w[k], p, col) : col)); U.push(WHITE[0], 1 - WHITE[1]); } SI.push(bi, 0, 0, 0); SW.push(1, 0, 0, 0); PI.push(id); BI.push(bi); } }); }
    atlas.flipY = true; // pictures are written top row first
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setAttribute('part', new THREE.Float32BufferAttribute(PI, 1)); g.setAttribute('bonei', new THREE.Float32BufferAttribute(BI, 1)); g.computeVertexNormals();
    const B = bones.map(b => { const o = new THREE.Bone(); o.name = b.n; o.rotation.order = 'ZYX'; o.position.set(...b.local); return o; }), mesh = new THREE.SkinnedMesh(g, mats(atlas, true).flat), root = new THREE.Group();
    bones.forEach((b, i) => (b.parent < 0 ? mesh : B[b.parent]).add(B[i])); root.add(mesh); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(B)); mesh.frustumCulled = false;
    g.computeBoundingSphere(); const m = { kind: 'recipe', rad: g.boundingSphere.radius * 1.5 + Math.abs(g.boundingSphere.center.z - top / 2), rec, template: root, atlas, geo: g, bones: bones.map(b => ({ n: b.n, local: b.local })), tris: P.length / 9, top, pool: [] }; live.add(m); return m;
  }
  /* finished assets from the pipeline: a .glb with its own skeleton and clips */
  const loader = new GLTFLoader();
  async function load(url) { const gl = await loader.loadAsync(url), root = new THREE.Group(), turn = new THREE.Group(); turn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))); turn.add(gl.scene); root.add(turn);
    let tris = 0, maps = 0; gl.scene.traverse(o => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; o.frustumCulled = false; const mm = Array.isArray(o.material) ? o.material : [o.material]; for (const q of mm) { if (q.map) { maps = Math.max(maps, q.map.image ? q.map.image.width : 0); q.map.magFilter = THREE.NearestFilter; } retro(q, .45); } SRC.set(o.geometry, o.material); } });
    root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(root), bones = new Set(); gl.scene.traverse(o => { if (o.isBone) bones.add(o.name); });
    const rad = box.getSize(new THREE.Vector3()).length() * .62, m = { kind: 'asset', rad, url, template: root, clips: gl.animations, tris: Math.round(tris), top: box.max.z, tex: maps, boneCount: bones.size, pool: [] }; live.add(m); return m; }
  /* plain triangles with their own texture: subs = [{ v: Geo().v, tex, over, glow, add, cut, mul, fade }], fade: see through, how much shows (0 to 1), for a picture with its own see through parts like smoke. over for a part lying just on top of another, like a road.
     glow: a light, the mood does not darken it. add: a pool of light on the ground. mul: a picture multiplied onto what is behind it, like a crack in the street. cut: gets see through in front of the player */
  /* cut = how big the pieces are, for something as large as the city: pieces outside the picture are not drawn at all */
  const pieces = (v, size) => { if (!size) return [v]; const by = new Map(), T = STRIDE * 3; for (let i = 0; i < v.length; i += T) { const k = Math.floor((v[i] + v[i + STRIDE] + v[i + 2 * STRIDE]) / 3 / size) + ',' + Math.floor((v[i + 1] + v[i + 1 + STRIDE] + v[i + 1 + 2 * STRIDE]) / 3 / size); let a = by.get(k); if (!a) by.set(k, a = []); for (let j = 0; j < T; j++) a.push(v[i + j]); } return [...by.values()]; };
  function mesh(subs, size = 0) { const root = new THREE.Group(); let tris = 0; for (const s0 of subs) { if (!s0.v.length) continue; const mm = s0.mul ? mulMat(s0.tex) : mats(s0.tex || null, false, s0.glow || s0.add ? 0 : 1, s0.cut ? 1 : 0, s0.add ? 1 : 0, s0.fade ?? null); if (s0.over) LAYERS.push(mm.flat, mm.lit); for (const v of pieces(s0.v, size)) { const s = { v }; const n = s.v.length / STRIDE, P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const o = i * STRIDE; P.set([s.v[o], s.v[o + 1], s.v[o + 2]], i * 3); U.set([s.v[o + 3], s.v[o + 4]], i * 2); C.set(lin([s.v[o + 5], s.v[o + 6], s.v[o + 7]]), i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
      tris += n / 3; const o = new THREE.Mesh(g, mm.flat); MATS.set(g, mm); o.receiveShadow = true; if (s0.add || s0.fade != null) o.renderOrder = 6; /* light and see through pictures after the marks on the street (5), so oil does not cover the flames standing in it */ root.add(o); } }
    const m = { kind: 'mesh', template: root, tris, top: 0, pool: [], soft: subs.every(s => s.add || s.mul || s.fade != null), cut: subs.some(s => s.cut) }; live.add(m); return m; }
  /* smog: flat sheets of drifting noise stacked over an area, thin at its edge. list = outlines, high = how tall */
  const SMOG = { time: { value: 0 }, dens: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) } };
  function smog(list, high = 130, sheets = 6) {
    const P = [], A = [], S = 46, near = (p, x, y) => { let d = 1e9, c = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c ? d : -d; };
    for (const p of list) { const xs = p.map(v => v[0]), ys = p.map(v => v[1]), x0 = Math.min(...xs) - S, y0 = Math.min(...ys) - S, nx = Math.ceil((Math.max(...xs) - x0) / S) + 1, ny = Math.ceil((Math.max(...ys) - y0) / S) + 1, g = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) g.push(Math.max(0, Math.min(1, (near(p, x0 + i * S, y0 + j * S) + 26) / 95)));
      for (let k = 0; k < sheets; k++) { const f = k / (sheets - 1), z = 12 + f * high; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], a = q.map(([u, v]) => g[v * (nx + 1) + u]); if (Math.max(...a) <= 0) continue; for (const t of [0, 1, 2, 0, 2, 3]) { P.push(x0 + q[t][0] * S, y0 + q[t][1] * S, z); A.push(a[t], f); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(A, 2));
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: SMOG,
      vertexShader: 'attribute vec2 edge; varying vec2 vE; varying vec3 vP; void main() { vE = edge; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time, dens; uniform vec3 tint; varying vec2 vE; varying vec3 vP;
        float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { vec2 q = floor(vP.xy / 9.) * 9. + vE.y * 170.; float v = n(q / 150. + time * vec2(.11, .05)) * .65 + n(q / 58. - time * vec2(.07, .12)) * .35;
          float a = smoothstep(.16 + vE.y * .34, .78, v + (vE.x - .5) * .55) * vE.x * mix(.46, .3, vE.y) * dens; a = floor(a * 14. + .5) / 14.; if (a <= .01) discard;
          gl_FragColor = vec4(tint * mix(.86, 1.12, vE.y), min(a, .85));
          #include <colorspace_fragment>
        }` });
    const o = new THREE.Mesh(g, mt); o.frustumCulled = false; MATS.set(g, { flat: mt, lit: mt }); const root = new THREE.Group(); root.add(o); const m = { kind: 'mesh', template: root, tris: P.length / 9, top: 0, pool: [], soft: true }; live.add(m); return m; }
  const single = (g, mt, order, z = 0) => { const o = new THREE.Mesh(g, mt); o.frustumCulled = false; o.position.z = z; o.renderOrder = order; MATS.set(g, { flat: mt, lit: mt }); const root = new THREE.Group(); root.add(o); const m = { kind: 'mesh', template: root, tris: 0, top: 0, pool: [], soft: true }; live.add(m); return m; };
  /* a pen for marks on the ground: rings, areas and lines, lying on the street so people and houses stand in front of them.
     begin(unit) once a picture, unit = how big one pixel is in the world. Then a path, circ, wedge, poly or line, and st (a line, width in pixels, dash [on, off]) or fill */
  function pen(z = 11) { let cap = 6000, n = 0, unit = 1, path = [], loop = false; const g = new THREE.BufferGeometry(), A = {}, DEF = { position: [3, Float32Array], tint: [4, Float32Array], dash: [3, Float32Array] }, hues = new Map();
    const room = () => { for (const k in DEF) { const [w, T] = DEF[k], a = new T(cap * w); if (A[k]) a.set(A[k].array.subarray(0, n * w)); A[k] = new THREE.BufferAttribute(a, w).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } }; room();
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 tint; attribute vec3 dash; varying vec4 vT; varying vec3 vD; void main() { vT = tint; vD = dash; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec4 vT; varying vec3 vD; void main() { if (vD.y > 0. && mod(vD.x, vD.y + vD.z) > vD.y) discard; gl_FragColor = vT; }' });
    const hue = c => { let h = hues.get(c); if (!h) hues.set(c, h = [...hex(c.length === 4 ? '#' + [...c.slice(1)].map(q => q + q).join('') : c.slice(0, 7)), c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1]); return h; };
    const put = (x, y, h, a, d, on, off) => { const p = A.position.array, t = A.tint.array, s = A.dash.array, i = n * 3, j = n * 4; p[i] = x; p[i + 1] = y; p[i + 2] = 0; t[j] = h[0]; t[j + 1] = h[1]; t[j + 2] = h[2]; t[j + 3] = h[3] * a; s[i] = d; s[i + 1] = on; s[i + 2] = off; n++; }, need = k => { if (n + k > cap) { while (n + k > cap) cap *= 2; g.dispose(); room(); } };
    const stroke = (h, a, lw, dash) => { const P = path, m = P.length, w = lw * unit / 2, on = dash ? dash[0] * unit : 0, off = dash ? dash[1] * unit : 0; if (m < 2) return; need(m * 6); let d = 0, ox = 0, oy = 0; const side = i => { let x = 0, y = 0; for (const q of [i - 1, i]) { const a = loop ? (q + m - 1) % (m - 1) : q; if (a < 0 || a > m - 2) continue; const u = P[a], v = P[a + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; x += (v[1] - u[1]) / l; y -= (v[0] - u[0]) / l; } const l = Math.hypot(x, y) || 1; ox = x / l * w; oy = y / l * w; };
      side(0); for (let i = 0; i + 1 < m; i++) { const a0 = P[i], b = P[i + 1], x = ox, y = oy, l = Math.hypot(b[0] - a0[0], b[1] - a0[1]), e = d + l; side(i + 1); put(a0[0] + x, a0[1] + y, h, a, d, on, off); put(a0[0] - x, a0[1] - y, h, a, d, on, off); put(b[0] + ox, b[1] + oy, h, a, e, on, off); put(b[0] + ox, b[1] + oy, h, a, e, on, off); put(a0[0] - x, a0[1] - y, h, a, d, on, off); put(b[0] - ox, b[1] - oy, h, a, e, on, off); d = e; } };
    const DARK = [0, 0, 0, .55], T = { model: single(g, mt, 5, z), alpha: 1, halo: false, begin(u) { n = 0; unit = u; T.alpha = 1; }, end() { g.setDrawRange(0, n); for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * DEF[k][0]); A[k].needsUpdate = true; } },
      circ(x, y, r, k = 48, _, a0 = 0, a1 = 6.2832) { path = []; loop = a1 - a0 > 6.28; for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; path.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } }, wedge(x, y, r, a0, a1, k = 18) { T.circ(x, y, r, k, 0, a0, a1); path.unshift([x, y]); path.push([x, y]); loop = true; }, poly(p) { path = [...p, p[0]]; loop = true; },
      st(c, lw = 1.5, dash) { if (T.halo) stroke(DARK, T.alpha, lw + 2.5, dash); stroke(hue(c), T.alpha, lw, dash); }, fill(c, a = 1) { const h = hue(c), m = path.length; need(m * 3); for (let i = 1; i + 1 < m; i++) for (const q of [path[0], path[i], path[i + 1]]) put(q[0], q[1], h, a * T.alpha, 0, 0, 0); }, line(x, y, x2, y2, c, lw) { path = [[x, y], [x2, y2]]; loop = false; T.st(c, lw); } }; return T; }
  /* loose triangles in their own colours, new ones every picture, all drawn in one go: sparks, trails, pieces. begin, tri(a, b, c, rgb), end */
  function shards(cap = 9000) { const g = new THREE.BufferGeometry(); let n = 0; const pos = new THREE.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage), tint = new THREE.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('tint', tint); g.setDrawRange(0, 0);
    const mt = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, vertexShader: 'attribute vec3 tint; varying vec3 vT; void main() { vT = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vT; void main() { gl_FragColor = vec4(vT, 1.); }' });
    return { model: single(g, mt, 6), begin() { n = 0; }, tri(a, b, c, h) { if (n + 3 > cap) return; const P = pos.array, T = tint.array; for (const q of [a, b, c]) { const i = n * 3; P[i] = q[0]; P[i + 1] = q[1]; P[i + 2] = q[2]; T[i] = h[0]; T[i + 1] = h[1]; T[i + 2] = h[2]; n++; } }, end() { g.setDrawRange(0, n); for (const a of [pos, tint]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 3); a.needsUpdate = true; } } }; }
  /* fog of war: one small picture of the whole map, W by H squares of size D from (ox, oy), 0 clear to 255 dark, laid over everything */
  function veil(W, H, ox, oy, D) { const data = new Uint8Array(W * H), t = new THREE.DataTexture(data, W, H, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; const u = { fog: { value: t }, box: { value: new THREE.Vector4(ox, oy, W * D, H * D) }, much: { value: .65 } };
    const mt = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vW; void main() { vW = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D fog; uniform vec4 box; uniform float much; varying vec2 vW; void main() { float a = texture2D(fog, (vW - box.xy) / box.zw).r * much; if (a < .004) discard; gl_FragColor = vec4(0., 0., 0., a); }' });
    return Object.assign(single(new THREE.PlaneGeometry(60000, 60000), mt, 90), { data, show(much) { t.needsUpdate = true; u.much.value = much; } }); }
  function drop(m) { for (const i of m.pool) { scene.remove(i.obj); if (m.kind === 'mesh') for (const me of i.meshes) me.geometry.dispose(); } if (m.geo) m.geo.dispose(); if (m.atlas) m.atlas.dispose(); live.delete(m); }

  /* one copy of a model for each time a frame draws it */
  function instance(m) { const obj = m.kind === 'mesh' ? m.template.clone() : cloneRig(m.template), inst = { obj, meshes: [], bones: [], mixer: null, actions: {}, mode: '', wire: false, mats: new Map() };
    obj.traverse(o => { if (o.isBone) inst.bones.push(o); if (o.isMesh) { inst.meshes.push(o); o.castShadow = m.kind !== 'mesh'; o.receiveShadow = true;
      if (m.kind === 'recipe') { const mm = mats(o.material.map, true, .45); if (m.rec.shade) shaded(mm.flat, m.rec.shade); inst.mats.set(o, mm); } else if (m.kind === 'asset') { const src = SRC.get(o.geometry) || o.material; inst.mats.set(o, { lit: src, flat: Array.isArray(src) ? src.map(flatOf) : flatOf(src) }); } else inst.mats.set(o, MATS.get(o.geometry)); } });
    if (m.kind === 'recipe') { const sk = inst.meshes[0].skeleton; inst.bones = sk.bones; }
    if (m.kind === 'asset' && m.clips.length) { inst.mixer = new THREE.AnimationMixer(obj); for (const c of m.clips) { const a = inst.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); inst.actions[c.name] = a; } }
    const by = {}; for (const b of inst.bones) by[b.name] = b; inst.by = by; if (by.froTop) inst.fro = new Fro(THREE, obj); if (by.snorkel0) inst.fro = new Dangle(THREE, obj, 'snorkel'); inst.cloth = ['scarfA', 'scarfB', 'scarfC', 'scarfD'].map(t => { const c = []; while (by[t + c.length]) c.push(by[t + c.length]); return c; }).filter(c => c.length > 2).map(bones => ({ bones, rest: bones.map(b => ({ q: b.quaternion.clone(), p: b.position.clone() })), p: null }));
    scene.add(obj); m.pool.push(inst); return inst; }
  /* cloth strips (bones called scarfA0, scarfA1 and so on): a line of points that falls, drags behind and swings. Runs after the clip, so it works with every clip */
  const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), PQ = new THREE.Quaternion(), WQ = new THREE.Quaternion(), DQ = new THREE.Quaternion(), S3 = new THREE.Vector3(), TO = new THREE.Vector3(), down = b => { b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); };
  function cloth(inst, it) { const now = performance.now() / 1000, dt = Math.min(.04, Math.max(.001, now - (inst.clothT || now - .016))); inst.clothT = now; inst.obj.updateMatrixWorld(true);
    const bx = Math.sin(it.face || 0), by = -Math.cos(it.face || 0); // straight behind him
    for (const [k, c] of inst.cloth.entries()) { const n = c.bones.length; for (let i = 0; i < n; i++) { c.bones[i].quaternion.copy(c.rest[i].q); c.bones[i].position.copy(c.rest[i].p); down(c.bones[i]); }
      const hang = c.hang || (c.hang = c.bones.map(() => new THREE.Vector3())); c.bones.forEach((b, i) => hang[i].setFromMatrixPosition(b.matrixWorld)); if (!c.p) { c.p = hang.map(v => v.clone()); c.o = hang.map(v => v.clone()); c.len = hang.map((v, i) => i ? v.distanceTo(hang[i - 1]) : 0); c.size = S3.setFromMatrixScale(c.bones[0].matrixWorld).x; }
      const size = Math.max(.02, S3.setFromMatrixScale(c.bones[0].matrixWorld).x / c.size), jump = A3.copy(hang[0]).sub(c.p[0]); if (jump.length() > 120) for (let i = 0; i < n; i++) { c.p[i].addScaledVector(jump, .8); c.o[i].addScaledVector(jump, .8); } // a blink pulls it along
      else if (Math.abs(jump.z) > 4) for (let i = 1; i < n; i++) { c.p[i].z += jump.z * .75; c.o[i].z += jump.z * .75; } // a jump too, or it would stand straight up when he lands
      const steps = Math.max(1, Math.round(dt / .008)), h = dt / steps, p0 = c.p[0].clone();
      for (let s = 1; s <= steps; s++) { c.p[0].lerpVectors(p0, hang[0], s / steps); const keep = Math.exp(-3.2 * h);
        for (let i = 1; i < n; i++) { const p = c.p[i], o = c.o[i], w = i / n, gust = Math.sin(now * 2.1 + i * .9 + k * 2) * .6 + Math.sin(now * 5.3 + i * 1.6 + k) * .4; A3.copy(p).sub(o).multiplyScalar(keep); o.copy(p); p.add(A3); p.z -= 620 * h * h; const push = (150 + 170 * gust) * w * h * h; p.x += bx * push + by * push * gust * .5; p.y += by * push - bx * push * gust * .5; }
        for (let r = 0; r < 4; r++) for (let i = 1; i < n; i++) { const p = c.p[i], q = c.p[i - 1], d = A3.copy(p).sub(q), l = d.length() || 1, f = (l - c.len[i] * size) / l; if (i === 1) p.addScaledVector(d, -f); else { p.addScaledVector(d, -f * .5); q.addScaledVector(d, f * .5); }
          const back = (p.x - c.p[0].x) * bx + (p.y - c.p[0].y) * by, min = 1.5 * i; if (back < min) { p.x += bx * (min - back); p.y += by * (min - back); } if (p.z < 4) p.z = 4; } }
      for (let i = 0; i + 1 < n; i++) { const b = c.bones[i], k = c.bones[i + 1]; down(b); down(k); A3.setFromMatrixPosition(b.matrixWorld); B3.setFromMatrixPosition(k.matrixWorld).sub(A3).normalize(); TO.copy(c.p[i + 1]).sub(c.p[i]).normalize(); DQ.setFromUnitVectors(B3, TO); b.parent.matrixWorld.decompose(A3, PQ, S3); b.matrixWorld.decompose(A3, WQ, S3); WQ.premultiply(DQ); b.quaternion.copy(PQ.invert().multiply(WQ)); } } }
  const flatOf = s => { const f = new THREE.MeshBasicMaterial({ map: s.map || null, color: s.color ? s.color.clone() : 0xffffff, vertexColors: !!s.vertexColors, transparent: s.transparent, alphaTest: s.alphaTest, side: s.side }); return retro(f, .45); };
  const ZERO = [0, 0, 0, 0, 0, 0];
  function pose(inst, m, P) { inst.bones.forEach((b, i) => { const k = P[b.name] || ZERO, l = m.bones[i].local; b.position.set(l[0] + k[3], l[1] + k[4], l[2] + k[5]); b.rotation.set(k[0] * RAD, k[1] * RAD, k[2] * RAD, 'ZYX'); }); }
  function play(inst, a) { for (const k in inst.actions) inst.actions[k].setEffectiveWeight(0); const use = (name, t, w) => { const x = inst.actions[name]; if (!x || w <= 0) return; x.setEffectiveWeight(w); x.time = ((t % x.getClip().duration) + x.getClip().duration) % x.getClip().duration; };
    const k = a.from ? Math.min(1, Math.max(0, a.k ?? 1)) : 1; if (a.from) use(a.from.clip, a.from.t, 1 - k); use(a.clip, a.t, k); inst.mixer.update(0); }

  const LEAN = new THREE.Quaternion(), LAX = new THREE.Vector3(); let last = null; const BLACK = new THREE.Color(0, 0, 0);
  function frame(o) { const W = cv.clientWidth, H = cv.clientHeight; if (renderer.domElement.width !== Math.round(W * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(H * renderer.getPixelRatio())) renderer.setSize(W, H, false);
    const c = o.cam, tg = c.target, cp = Math.cos(c.pitch); camera.fov = c.fov || 40; camera.aspect = W / H; camera.near = Math.max(2, c.dist / 80); camera.position.set(tg[0] - Math.sin(c.yaw) * cp * c.dist, tg[1] - Math.cos(c.yaw) * cp * c.dist, tg[2] + Math.sin(c.pitch) * c.dist); camera.lookAt(tg[0], tg[1], tg[2]); camera.updateProjectionMatrix();
    /* mood = { time: 0 dusk to 1 night, tint: 0 to 1 toward color, color, fog, sat, lamps, smog }. cutAt = [x, y, z] of whoever must stay in sight */
    const md = o.mood; MU.mOn.value = md ? 1 : 0; MU.mCut.value.w = 0; camera.updateMatrixWorld();
    if (md) { const peri = lin(hex(md.color || '#8e95e0')), mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dark = 1 - .72 * md.time, full = Math.max(...peri, .01);
      MU.mMul.value.set(...mixv(mixv([.96, .86, .84], [.80, .84, 1], md.time), peri.map(v => v / full), md.tint).map(v => v * dark * 1.06)); MU.mSat.value = md.sat; MU.mFogA.value = md.fog; MU.mLamp.value = md.lamps; MU.mDist.value = c.dist;
      const fg = mixv(mixv(lin(hex('#b7a9b8')), lin(hex('#5c6284')), md.time), peri.map(v => v * (.85 - .6 * md.time)), md.tint * .7); if (md.haze) { const z = lin(hex(md.haze)); for (let i = 0; i < 3; i++) fg[i] = z[i]; MU.mMul.value.set(...lin(hex(md.light || '#ffffff'))); } /* a place with a light of its own */ MU.mFog.value.set(...fg); o.sky = new THREE.Color().setRGB(...fg, THREE.LinearSRGBColorSpace);
      SMOG.tint.value.set(...mixv(fg, [1, 1, 1], .16 + .1 * (1 - md.time))); SMOG.dens.value = md.smog; } else { SMOG.tint.value.set(.6, .62, .7); SMOG.dens.value = 1; } SMOG.time.value = performance.now() / 1000;
    if (o.cutAt) { const v = new THREE.Vector3(...o.cutAt), w = -v.clone().applyMatrix4(camera.matrixWorldInverse).z; v.project(camera); MU.mCut.value.set((v.x + 1) / 2, (v.y + 1) / 2, w, 190 / c.dist * 1.35); }
    const lit = o.light === 'lit', sa = o.shadowAt || tg, sr = o.shadowSize || 1500; sun.visible = hemi.visible = lit; sun.position.set(sa[0] + sunDir.x * 3000, sa[1] + sunDir.y * 3000, sa[2] + sunDir.z * 3000); sun.target.position.set(sa[0], sa[1], sa[2]); Object.assign(sun.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: 100, far: 7000 }); sun.shadow.camera.updateProjectionMatrix();
    scene.background = new THREE.Color(o.sky || '#1b2433'); boxes = []; let hiBoxes = []; const inkPad = 8 * renderer.getPixelRatio(), used = new Map(), mode = lit ? 'lit' : 'flat', pulse = .3 + .25 * Math.sin(performance.now() / 120); let inked = 0;
    o.items.forEach((it, idx) => { const m = it.model; if (!m) return; const n = used.get(m) || 0; used.set(m, n + 1); const inst = m.pool[n] || instance(m), obj = inst.obj, s = it.scale || 1;
      obj.visible = true; obj.position.set(it.x || 0, it.y || 0, it.z || 0); obj.rotation.set(it.roll || 0, 0, it.face || 0, 'ZYX'); const sz = it.size; obj.scale.set(s * (sz ? sz[0] : 1), s * (sz ? sz[1] : 1), s * (sz ? sz[2] : 1)); if (it.flip) { obj.position.z *= -1; obj.rotation.x *= -1; obj.scale.z *= -1; } inst.item = idx; inst.pick = it.pick !== false; inst.ink = it.ink && it.ink.width > 0 ? ++inked : 0; inst.hi = it.hi || null; if (inst.hi) { const n0 = boxes.length; boxOf(m, it, inkPad + ((inst.hi.glow || 0) + (inst.hi.width || 3)) * renderer.getPixelRatio(), W * renderer.getPixelRatio(), H * renderer.getPixelRatio()); hiBoxes.push(...boxes.splice(n0)); } if (inst.ink) { inst.inkStyle = it.ink; boxOf(m, it, inkPad, W * renderer.getPixelRatio(), H * renderer.getPixelRatio()); }
      if (it.squash) obj.scale.set(s * (1 + it.squash), s * (1 + it.squash), s * (1 - it.squash)); if (it.lean && it.lean[2]) obj.quaternion.premultiply(LEAN.setFromAxisAngle(LAX.set(-it.lean[1], it.lean[0], 0), it.lean[2])); // lean: [x, y, how far] tips it over that way
      if (it.flip) { if (inst.bones.length) inst.bones.forEach((b, i) => { const a = m.pool[n - 1].bones[i]; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); }); } // a reflection: the same thing upside down, copied from the one just before it
      else if (m.kind === 'recipe') pose(inst, m, it.pose || {}); else if (m.kind === 'asset' && inst.mixer && it.anim) play(inst, it.anim); if (inst.cloth.length && !it.flip) cloth(inst, it); if (inst.fro && !it.flip) { const now = performance.now() / 1000; inst.obj.updateMatrixWorld(true); inst.fro.update(Math.min(.05, now - (inst.froT || now - .016))); inst.froT = now; }
      if (it.tips) for (const k in it.tips) { const b = inst.by[k + 'tip']; if (!b) continue; if (!inst.fro) inst.obj.updateMatrixWorld(true); it.tips[k] = S3.setFromMatrixScale(b.matrixWorld).x > .5 * s ? A3.setFromMatrixPosition(b.matrixWorld).toArray() : null; } // where the end of something he holds is, for smoke
      for (const me of inst.meshes) { const mm = inst.mats.get(me); if (mm && (inst.mode !== mode || inst.wire !== !!o.wire)) { me.material = mm[mode]; for (const q of [].concat(mm.flat, mm.lit)) q.wireframe = !!o.wire; }
        const hit = it.flash || 0; if (inst.hit !== hit || hit) for (const q of [].concat(me.material)) { const u = HIT.get(q); if (u) u.value = hit; const c = HITC.get(q); if (c) c.value.copy(it.flashColor || WHITE); }
        if (m.kind === 'recipe') { const u = me.material.userData.hi; if (u) { u.sel.value = it.sel ?? -9; u.selBone.value = it.hiBone != null ? m.bones.findIndex(b => b.n === it.hiBone) : -9; u.pulse.value = it.sel != null || it.hiBone != null ? pulse : 0; } } }
      inst.hit = it.flash || 0; inst.mode = mode; inst.wire = !!o.wire; });
    for (const m of live) m.pool.forEach((inst, i) => { if (i >= (used.get(m) || 0)) inst.obj.visible = false; });
    /* retro: a smaller picture first (res), then fewer colours on the way to the screen */
    const rt = o.retro || {}, res = Math.max(.05, Math.min(1, rt.res || 1)), levels = rt.colors > 1 && rt.colors < 32 ? rt.colors : rt.dither ? 32 : 0, post = res < 1 || levels > 0, into = null; // into: a picture to draw into instead of the screen, set by the effects sandbox
    const fw = renderer.domElement.width, fh = renderer.domElement.height, bw = post ? Math.max(1, Math.round(fw * res)) : fw, bh = post ? Math.max(1, Math.round(fh * res)) : fh, out = post ? lo : into;
    RU.rSnap.value = rt.snap > 0 ? rt.snap : 0; RU.rScreen.value.set(bw, bh); RU.rWarp.value = rt.warp ? 1 : 0;
    for (const q of LAYERS) { q.polygonOffset = RU.rSnap.value > 0; q.polygonOffsetFactor = -2 * RU.rSnap.value; q.polygonOffsetUnits = -4; } if (post && (lo.width !== bw || lo.height !== bh)) lo.setSize(bw, bh);
    renderer.setRenderTarget(out); renderer.render(scene, camera);
    /* ink: number each inked thing, everything else black, then draw where the numbers meet */
    if (boxes.length && o.ink !== false) { if (ids.width !== bw || ids.height !== bh) ids.setSize(bw, bh);
      const saved = [], hid = []; for (const m of live) for (const inst of m.pool) if (inst.obj.visible) { if (m.soft) { inst.obj.visible = false; hid.push(inst.obj); continue; } for (const me of inst.meshes) { saved.push([me, me.material]); me.material = inst.ink ? idMat(inst.ink) : m.cut ? blackCut : black; } }
      if (boxes.length > INKN) boxes = [[-1, -1, 1, 1]]; const P = inkPos.array; let x0 = 1, y0 = 1, x1 = -1, y1 = -1; boxes.forEach((b, i) => { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); P.set([b[0], b[1], 0, b[2], b[1], 0, b[2], b[3], 0, b[0], b[1], 0, b[2], b[3], 0, b[0], b[3], 0], i * 18); }); inkPos.needsUpdate = true; inkGeo.setDrawRange(0, boxes.length * 6);
      { const a = Math.max(0, Math.floor((x0 + 1) / 2 * bw) - 8), b = Math.max(0, Math.floor((y0 + 1) / 2 * bh) - 8); ids.scissorTest = true; ids.scissor.set(a, b, Math.min(bw, Math.ceil((x1 + 1) / 2 * bw) + 8) - a, Math.min(bh, Math.ceil((y1 + 1) / 2 * bh) + 8) - b); }
      const bg = scene.background; scene.background = BLACK; renderer.setRenderTarget(ids); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(out); scene.background = bg; for (const [me, mt] of saved) me.material = mt; for (const q of hid) q.visible = true;
      const style = o.inkStyle || [...live].flatMap(m => m.pool).find(i => i.obj.visible && i.ink)?.inkStyle || { width: 2, color: '#1c1424' };
      inkMat.uniforms.px.value.set(1 / bw, 1 / bh); inkMat.uniforms.wid.value = post ? Math.max(1, (style.width || 2) * renderer.getPixelRatio() * res) : (style.width || 2) * renderer.getPixelRatio();
      const ic = hex(style.color || '#1c1424'); inkMat.uniforms.ink.value.set(...(post || into ? lin(ic) : ic)); // the small picture holds linear colour
      renderer.autoClear = false; renderer.render(inkScene, inkCam); renderer.autoClear = true; }
    /* a highlight: an item with hi { color, width, glow, glowA } gets its own colored line round its outline, with a soft glow outside it. Only its outline that shows: things in front of it hide it */
    const his = []; for (const m of live) for (const inst of m.pool) if (inst.obj.visible && inst.hi) his.push(inst);
    if (his.length && hiBoxes.length && o.ink !== false) { if (ids.width !== bw || ids.height !== bh) ids.setSize(bw, bh); const pr = renderer.getPixelRatio() * (post ? res : 1);
      const saved = [], hid = []; for (const m of live) for (const inst of m.pool) if (inst.obj.visible) { if (m.soft) { inst.obj.visible = false; hid.push(inst.obj); continue; } for (const me of inst.meshes) { saved.push([me, me.material]); me.material = inst.hi ? idMat(his.indexOf(inst) + 1) : m.cut ? blackCut : black; } }
      const P = inkPos.array; hiBoxes = hiBoxes.slice(0, INKN); let x0 = 1, y0 = 1, x1 = -1, y1 = -1; hiBoxes.forEach((b, i) => { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); P.set([b[0], b[1], 0, b[2], b[1], 0, b[2], b[3], 0, b[0], b[1], 0, b[2], b[3], 0, b[0], b[3], 0], i * 18); }); inkPos.needsUpdate = true; inkGeo.setDrawRange(0, hiBoxes.length * 6);
      { const a = Math.max(0, Math.floor((x0 + 1) / 2 * bw) - 8), b = Math.max(0, Math.floor((y0 + 1) / 2 * bh) - 8); ids.scissorTest = true; ids.scissor.set(a, b, Math.min(bw, Math.ceil((x1 + 1) / 2 * bw) + 8) - a, Math.min(bh, Math.ceil((y1 + 1) / 2 * bh) + 8) - b); }
      const bg = scene.background; scene.background = BLACK; renderer.setRenderTarget(ids); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(out); scene.background = bg; for (const [me, mt] of saved) me.material = mt; for (const q of hid) q.visible = true;
      const h = his[0].hi, ic = hex(h.color || '#ffffff'), c = post ? lin(ic) : ic; inkMat.uniforms.px.value.set(1 / bw, 1 / bh); inkMat.uniforms.ink.value.set(...c); renderer.autoClear = false;
      if (h.glow > 0) { inkMat.uniforms.wid.value = Math.max(1, ((h.width || 3) + h.glow) * pr); inkMat.uniforms.soft.value = h.glowA ?? .6; renderer.render(inkScene, inkCam); }
      inkMat.uniforms.wid.value = Math.max(1, (h.width || 3) * pr); inkMat.uniforms.soft.value = 0; renderer.render(inkScene, inkCam); renderer.autoClear = true; }
    if (o.after) { if (!post) renderer.setRenderTarget(into); o.after(camera); } // the effects layer from vfx.js, over the ink
    if (post) { postMat.uniforms.size.value.set(bw, bh); postMat.uniforms.levels.value = levels; postMat.uniforms.dith.value = rt.dither ? 1 : 0; renderer.setRenderTarget(null); renderer.render(postScene, inkCam); }
    last = { W, H }; return last; }
  /* what part of what is under a point of the screen: { item, part, flip } or null */
  const ray = new THREE.Raycaster(), ndc = (x, y) => new THREE.Vector2(x / cv.clientWidth * 2 - 1, 1 - y / cv.clientHeight * 2);
  function pick(o, x, y) { ray.setFromCamera(ndc(x, y), camera); const objs = []; for (const m of live) for (const inst of m.pool) if (inst.obj.visible && inst.pick) for (const me of inst.meshes) { me.userData.inst = inst; objs.push(me); }
    for (const me of objs) if (me.isSkinnedMesh) me.computeBoundingSphere();
    const h = ray.intersectObjects(objs, false)[0]; if (!h) return null; const inst = h.object.userData.inst, pa = h.object.geometry.attributes.part, id = pa && h.face ? pa.getX(h.face.a) : 0; return { item: inst.item, part: id >> 1, flip: !!(id & 1) }; }
  /* where a point of the screen meets the ground (z = 0) */
  function ground(f, x, y) { ray.setFromCamera(ndc(x, y), camera); const d = ray.ray.direction, p = ray.ray.origin; if (Math.abs(d.z) < 1e-6) return null; const t = -p.z / d.z; return t > 0 ? [p.x + d.x * t, p.y + d.y * t] : null; }
  /* where a point of the world lands on the screen, in page pixels */
  function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * cv.clientWidth, (1 - v.y) / 2 * cv.clientHeight]; }

  return { three: THREE, renderer, scene, model, load, mesh, single, retro, smog, pen, shards, veil, ratio(v) { if (Math.abs(v - renderer.getPixelRatio()) > .01) renderer.setPixelRatio(v); }, triangles: p => THREE.ShapeUtils.triangulateShape(p.map(v => new THREE.Vector2(v[0], v[1])), []), texture, drop, frame, pick, ground, project, set sun(v) { sunDir = new THREE.Vector3(...v).normalize(); } };
}

const count = rec => partsOf(rec).length;
const Gfx = { create, Geo, paint, rng, hex, TEAM, partsOf, swapSide, sample, blend, clipOf, count };
window.Gfx = Gfx; export default Gfx;
