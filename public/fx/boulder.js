'use strict';
/* How Boulder looks: chunky warm brown rock, lumpy dust and broken street. The rules are in boulder.js.
   Drawing only. world.js makes this once and gives it env, what the files share. game.js reaches it as W3.boulder.
   Outlines on the street stay exactly where things hit, the rock and dust are decoration */
(window.Effects ||= {}).boulder = env => {
const { R, Geo, hex, TX, clamp, pen, faceOf, shape, INK, lumpOf, fly, crackle, slamLook, fx } = env;
const { curveLine } = Boulder, HOT = new R.three.Color(1, .35, .1), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Clug wants as few circles as possible: only where R lands. The wall and the boulders break apart when their time is nearly up. Each kind can come back by itself. No circle: the rock's shadow still shows where it is */
fx('Boulder: circles', [['bo.aim', 'Ranges round him, and where E swings', 0, 0, 1, 1, ''], ['bo.rock', 'Ring under each boulder', 0, 0, 1, 1, ''], ['bo.land', 'Where R lands', 1, 0, 1, 1, ''],
  ['bo.wall', 'Line round the W wall', 0, 0, 1, 1, ''], ['bo.boom', 'Flash as far as the W wall explodes', 0, 0, 1, 1, ''], ['bo.hit', 'Flash as far as other hits reach', 0, 0, 1, 1, '']]);
const circles = kind => window.FX.get('bo.' + kind) > .5;

/* ---------- the rock ---------- */
/* Every rock is made once, 100 units across the middle to the outside, and scaled when drawn. Shapes have no light of their
   own, so each face is shaded here by the way it faces */
const ROCK = ['#cf9f6c', '#b8875a', '#9c6e47'];
const rnd = (i, k = 0) => { const h = Math.sin(i * 91.7 + k * 47.3 + 11) * 43758.5; return h - Math.floor(h); };
function solid(P, F, tints, seed) {
  const g = Geo(), no = [0, 0], mid = [0, 1, 2].map(i => P.reduce((a, p) => a + p[i], 0) / P.length);
  F.forEach(([a, b, c], n) => {
    const A = P[a], B = P[b], C = P[c], u = [0, 1, 2].map(i => B[i] - A[i]), v = [0, 1, 2].map(i => C[i] - A[i]);
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (m.reduce((t, x, i) => t + x * ((A[i] + B[i] + C[i]) / 3 - mid[i]), 0) < 0) m = m.map(x => -x);
    const lit = (m[0] * -.45 + m[1] * -.55 + m[2] * .7) / (Math.hypot(...m) || 1), k = .82 + .26 * lit;
    g.tri(A, B, C, no, no, no, hex(tints[Math.floor(rnd(n, seed) * tints.length)]).map(x => Math.min(1, x * k)), -2);
  });
  return R.mesh([{ v: g.v, tex: TX.white }]);
}
/* a ball of 20 faces, or 80, knocked out of shape */
function lump(seed, fine, tints = ROCK, cuts = 0) { // cuts: how many pieces have broken off it, each leaves a flat side
  const t = (1 + Math.sqrt(5)) / 2;
  const P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  if (fine) {
    const made = new Map(), half = (a, b) => {
      const key = a < b ? a + ',' + b : b + ',' + a;
      if (!made.has(key)) made.set(key, P.push(P[a].map((x, i) => (x + P[b][i]) / 2)) - 1);
      return made.get(key);
    };
    F = F.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), h = half(c, a); return [[a, d, h], [b, e, d], [c, h, e], [d, e, h]]; });
  }
  const at = P.map((p, i) => { const l = Math.hypot(...p), r = 100 * (.8 + .32 * rnd(i, seed)); return p.map(x => x / l * r); });
  for (let c = 0; c < cuts; c++) {
    const h = .8 - 1.6 * rnd(c, seed + 61), a = c * 2.4 + rnd(c, seed + 62), q = Math.sqrt(1 - h * h), d = [Math.cos(a) * q, Math.sin(a) * q, h], deep = 62 + 12 * rnd(c, seed + 63);
    for (const p of at) { const over = p[0] * d[0] + p[1] * d[1] + p[2] * d[2] - deep; if (over > 0) for (let i = 0; i < 3; i++) p[i] -= d[i] * over; }
  }
  return solid(at, F, tints, seed);
}
/* one jagged standing rock of the wall: never wider than 100, so it never reaches past where the wall blocks. 130 high */
const toothShape = seed => {
  const n = 6, P = [], F = [];
  [[0, 100], [48, 98], [100, 66]].forEach(([h, r], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i + j * .5) / n * 6.2832, q = r * (.82 + .18 * rnd(i + j * n, seed));
      P.push([Math.cos(a) * q, Math.sin(a) * q, h * (j ? .8 + .4 * rnd(i, seed + j) : 1)]);
    }
  });
  P.push([30 * (rnd(1, seed) - .5), 30 * (rnd(2, seed) - .5), 130]);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n;
    F.push([a, b, a + n], [b, b + n, a + n]);
  }
  for (let i = 0; i < n; i++) F.push([2 * n + i, 2 * n + (i + 1) % n, 3 * n]);
  return [P, F];
};
/* the same rock when its top has broken off, and the top by itself, around its own middle (TOP high) */
const TOP = 78;
const stumpShape = seed => {
  const [P] = toothShape(seed), n = 6, Q = P.slice(0, 2 * n), F = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; Q[n + i] = [Q[n + i][0], Q[n + i][1], 44 + 26 * rnd(i, seed + 21)]; F.push([i, j, n + i], [j, n + j, n + i]); }
  Q.push([22 * (rnd(3, seed) - .5), 22 * (rnd(4, seed) - .5), 46]);
  for (let i = 0; i < n; i++) F.push([n + i, n + (i + 1) % n, 2 * n]);
  return [Q, F];
};
const topOf = seed => {
  const [P] = toothShape(seed), n = 6, Q = [...P.slice(n, 3 * n + 1), [0, 0, 44]].map(([x, y, z]) => [x * .95, y * .95, z - TOP]), F = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, j, n + i], [j, n + j, n + i], [n + i, n + j, 2 * n], [j, i, 2 * n + 1]); }
  return solid(Q, F, ROCK, seed + 30);
};
const tooth = seed => solid(...toothShape(seed), ROCK, seed);
/* The wall's cracks. Each wall gets its own when its first bounce comes: a few lines that run from its top or its foot, turn, fork and
   run out, drawn over the whole wall the way the camera sees it, so they go on from one rock into the next. A shader lays them on
   the rocks as a skin. The last bounce before it breaks makes them longer and wider, with a glow inside, and adds many more */
const MOST_CRACKS = 170, WALLS = 4, SLANT = 1 / Math.tan(env.PITCH);
const CRACK_VS = `varying vec2 vFlat; uniform vec2 slant;
void main() { vec3 transformed = position, one = modelMatrix[0].xyz;
  vec3 p = position * vec3(length(one), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vec2 f = normalize(one.xy); // where the rock was before it leaned, so its cracks lean with it
  vFlat = vec2(f.x * p.x - f.y * p.y, f.y * p.x + f.x * p.y) + modelMatrix[3].xy + slant * p.z; // the spot of the street behind it, seen from the camera
  #include <project_vertex>
}`;
const CRACK_FS = `varying vec2 vFlat; uniform float worse; uniform float hot; uniform vec3 cDark; uniform vec3 cHot; uniform vec3 cCore; uniform int many; uniform vec4 lines[${MOST_CRACKS}]; uniform vec2 wides[${MOST_CRACKS}];
void main() {
  vec2 p = vFlat + 5.0 * (vec2(noise(vFlat / 9.0, 1.0), noise(vFlat / 9.0, 2.0)) - 0.5); float d = 99.0, core = 99.0; // chipped edges
  for (int i = 0; i < many; i++) { vec2 a = lines[i].xy, b = lines[i].zw - a, q = p - a; float t = clamp(dot(q, b) / dot(b, b), 0.0, 1.0), l = length(q - b * t), w = mix(wides[i].x, wides[i].y, t); d = min(d, l - w); core = min(core, l - w * 0.72 + 0.6); }
  float px = max(1e-3, length(fwidth(vFlat)) * 0.7), a = clamp(0.5 - d / px, 0.0, 1.0); if (a < 0.01) discard;
  vec3 outgoingLight = cDark; vec4 diffuseColor = vec4(cDark, 1.0);
  #include <opaque_fragment>
  gl_FragColor = vec4(linearToOutputTexel(vec4(mix(gl_FragColor.rgb, mix(cHot, cCore, hot), worse * clamp(0.5 - core / px, 0.0, 1.0)), 1.0)).rgb, a);
}`;
const crackHot = { value: 0 }, slant = { value: null };
/* a skin for one wall at a time: its own lines, its own three rocks */
function skin() {
  const T = R.three, c = h => ({ value: new T.Color(h) }), U = { worse: { value: 0 }, hot: crackHot, slant, many: { value: 0 }, lines: { value: Array.from({ length: MOST_CRACKS }, () => new T.Vector4(0, 0, 1, 0)) }, wides: { value: Array.from({ length: MOST_CRACKS }, () => new T.Vector2()) }, cDark: c('#28140c'), cHot: c('#ff7a1e'), cCore: c('#ffd27a') };
  const mat = R.mooded(new T.ShaderMaterial({ name: 'wall cracks', vertexShader: CRACK_VS, fragmentShader: window.Ground.GLSL.NOISE + CRACK_FS, uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 1);
  return { U, of: null, models: [toothShape, stumpShape].flatMap(shape => [7, 8, 9].map(seed => {
    const [P, F] = shape(seed), g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(F.flatMap(f => f.flatMap(i => P[i])), 3));
    return R.single(g, mat, 3);
  })) };
}
let skins = null;
const skinsOf = () => {
  if (skins || !window.Ground) return skins || [];
  slant.value = new R.three.Vector2(0, SLANT);
  return skins = Array.from({ length: WALLS }, skin);
};
/* draws the lines of one wall. at(t, h): the spot at t, 0 to 1 along the wall, and h, 0 at its foot to 1 at its top. Gives [x0, y0, x1, y1, how wide it starts, how wide it ends, 1 when it only comes at the end] */
function crackLines(at, long, high) {
  const out = [], [l0, l1] = [long, high];
  /* one line: steps of uneven length that turn a little each time, thinner and thinner. fork: how many lines leave it */
  const run = (s, h, turn, far, w, late, fork) => {
    const n = Math.max(2, Math.round(far / 20)), forks = new Set(Array.from({ length: fork }, () => 1 + Math.floor(Math.random() * (n - 1))));
    let gone = 0, side = Math.random() < .5 ? 1 : -1;
    for (let i = 0; i < n && h > -.1 && h < 1.1; i++) {
      const a = turn + side * between(.1, .75), step = far / n * between(.6, 1.4), s1 = s + Math.sin(a) * step / l0, h1 = h + Math.cos(a) * step / l1, k0 = gone / far, k1 = Math.min(1, (gone + step) / far);
      out.push([...at(s, h), ...at(s1, h1), i ? w * (1 - k0 * .75) : w * .35, i === n - 1 ? 0 : w * (1 - k1 * .75), late]);
      if (forks.has(i)) run(s1, h1, a - side * between(.6, 1.1), far * between(.3, .5), w * .6, late, 0);
      s = s1; h = h1; gone += step; side = Math.random() < .75 ? -side : side;
    }
    return [s, h, turn];
  };
  const first = Math.max(2, Math.round(long / 135)), more = Math.round(long / 48);
  const spot = (i, n) => { const down = Math.random() < .7; return [(i + between(.25, .75)) / n, down ? 1.02 : -.02, (down ? Math.PI : 0) + between(-.5, .5)]; };
  for (let i = 0; i < first; i++) { const [s, h, turn] = spot(i, first), [s1, h1] = run(s, h, turn, high * between(.75, 1), 4.6, 0, 2); run(s1, h1, turn + between(-.4, .4), high * between(.4, .6), 3, 1, 1); }
  for (let i = 0; i < more; i++) { const [s, h, turn] = spot(i, more); run(s, h, turn, high * between(.5, 1.1), between(2.6, 4.8), 1, Math.random() < .6 ? 2 : 1); }
  return out.slice(0, MOST_CRACKS);
}
/* the skin of a wall, with its lines for this stage. null while there is none to give */
function skinFor(q, z, stage) {
  if (!q.lines) {
    const cx = z.x - Math.cos(z.fx) * z.r, cy = z.y - Math.sin(z.fx) * z.r, front = -z.half * .75, high = z.half * .75 * 2 + 125 * SLANT * z.half / 100;
    q.lines = crackLines((t, h) => { const a = z.fx + (t * 2 - 1) * z.fy; return [cx + Math.cos(a) * z.r, cy + Math.sin(a) * z.r + front + high * h]; }, 2 * z.r * z.fy, high);
  }
  const all = skinsOf(), s = all.find(k => k.of === q) || all.find(k => !k.of || Math.abs(env.NOW - k.of.seen) > .5);
  if (!s) return null;
  if (s.of !== q || s.stage !== stage) {
    s.of = q; s.stage = stage;
    const list = q.lines.filter(l => stage > 1 || !l[6]), grow = stage > 1 ? 1.6 : 1;
    list.forEach((l, i) => { s.U.lines.value[i].set(l[0], l[1], l[2], l[3]); s.U.wides.value[i].set(l[4] * (l[6] ? 1.15 : grow), l[5] * (l[6] ? 1.15 : grow)); });
    s.U.many.value = list.length; s.U.worse.value = stage > 1 ? 1 : 0;
  }
  return s;
}
/* E: a block of stone pushed up out of the street, which he stands on: a broken step, and a block with a pale flat top on it. About 85 wide to every side */
const BLOCK = 42;
function block() {
  const n = 8, ring = (r, z, k, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (i + turn + .55 * (rnd(i, k) - .5)) / n * 6.2832, q = r * (.8 + .2 * rnd(i, k + 1)); return [Math.cos(a) * q, Math.sin(a) * q, typeof z === 'number' ? z : z[0] + (z[1] - z[0]) * rnd(i, k + 2)]; });
  const wall = [], WF = [], top = [], TF = [];
  const side = (a, b) => { const at = wall.length; wall.push(...a, ...b); for (let i = 0; i < n; i++) { const j = (i + 1) % n; WF.push([at + i, at + j, at + n + i], [at + j, at + n + j, at + n + i]); } };
  const flat = (r, z) => { const at = top.length; top.push(...r, [0, 0, z]); for (let i = 0; i < n; i++) TF.push([at + i, at + (i + 1) % n, at + n]); };
  const s0 = ring(90, 0, 51), deep = s0.map(([x, y]) => [x, y, -75]) /* goes on under the street, or a tilted block would show a gap behind it */, s1 = s0.map(([x, y], i) => [x * .95, y * .95, 9 + 9 * rnd(i, 55)]); side(deep, s0); side(s0, s1); flat(s1, 14);
  const b0 = ring(70, 8, 61, .5), b1 = b0.map(([x, y]) => [x * .92, y * .92, BLOCK]); side(b0, b1); flat(b1, BLOCK);
  return [solid(wall, WF, ['#a87a4e', '#94683f', '#7f5836'], 5), solid(top, TF, ['#d9b084', '#d2a87b'], 6)];
}
/* the sand round it, flat on the street (ground.js), exactly as wide as the swing hits. Its ripples run back under him, against
   the way he slides (flow: how far they have come). gone: 0 to 1, how much of it has blown away */
let sandFace = null;
const sand = () => sandFace || (sandFace = window.Ground ? window.Ground.of(R).surface({ name: 'sand', params: { gone: 0, flow: 0 },
  uniforms: { cLit: { value: new R.three.Color('#d8b381') }, cSand: { value: new R.three.Color('#bf9562') }, cShade: { value: new R.three.Color('#966d43') }, cRim: { value: new R.three.Color('#5e3e25') } },
  head: 'uniform vec3 cLit; uniform vec3 cSand; uniform vec3 cShade; uniform vec3 cRim;',
  height: `at = uv - vec2(strip.len * 0.5, 0.0) + vec2(p_flow, strip.seed * 170.0); // +x is the way he slides: the ripples lie across it and run back under him
    vec2 w = vec2(noise(at / 120.0, 3.0), noise(at / 38.0, 5.0)) - 0.5; float t = (at.x + 62.0 * w.x + 9.0 * w.y) / 58.0, k = fract(t);
    return (1.0 - smoothstep(0.0, 0.085, abs(k - 0.5))) * 5.0 * (0.55 + 0.45 * noise(at / 70.0, 12.0));`, // thin ridges with flat dirt between them
  surface: `at = uv - vec2(strip.len * 0.5, 0.0) + strip.seed * 170.0; // measured from his feet, so it all slides along with him
    float r = strip.len * 0.5, d = length(uv - vec2(r, 0.0)), e = wornEdge(d - r, at, 7.0, 22.0, strip.seed);
    float left = noise(at / 34.0, 31.0) * 0.6 + noise(at / 9.0, 32.0) * 0.4 - p_gone * 1.15 - 0.25 * p_gone * d / r; if (p_gone > 0.0) e = max(e, -left * 40.0);
    if (e > 1.5) discard;
    vec3 n = surfaceNormal(vWorld.xy, uv, 1.5); float lit = dot(n, normalize(vec3(-0.5, 0.65, 0.6))) + 0.10 * (noise(at / 5.0, 9.0) - 0.5);
    vec3 c = mix(cShade, cSand, smoothstep(0.40, 0.50, lit)); c = mix(c, cLit, smoothstep(0.66, 0.74, lit));
    float g = hash(ivec2(floor(at / 2.6)), 4.0); c = mix(c, g > 0.5 ? cLit : cShade, step(0.93, abs(g * 2.0 - 1.0)) * 0.7);   // grains
    c = mix(c, cRim, 0.55 * (1.0 - smoothstep(70.0, 112.0, d)) * (1.0 - p_gone));                                               // the shadow at the foot of the block
    c = mix(c, cRim, 0.85 * crisp(e + 6.0) * (1.0 - p_gone));                                                                    // a clear line where the swing stops hitting
    s.base = c; s.alpha = crisp(-e);` }) : null);
/* the spikes of a red boulder: short thick ones of rock all round the ball, with a tip of steel. The longest reaches SPIKE */
const DARK = ['#a87c52', '#946843', '#7d5638'], TIP = ['#f2f6fa', '#c3ced9', '#93a1b0'], SPIKE = 145;
function spikes(seed, lost = 0) { // lost: how many of the 15 have fallen off
  const n = 15, base = [[], []], tips = [[], []];
  const cone = ([P, F], rings, end) => { // from one ring to the next, and to a point
    const at = P.length;
    rings.forEach(r => P.push(...r));
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < 5; i++) { const a = at + j * 5 + i, b = at + j * 5 + (i + 1) % 5; F.push([a, b, a + 5], [b, b + 5, a + 5]); }
    if (end) { P.push(end); const l = at + (rings.length - 1) * 5; for (let i = 0; i < 5; i++) F.push([l + i, l + (i + 1) % 5, P.length - 1]); }
  };
  for (let k = 0; k < n; k++) {
    if (k * 7 % n < lost) continue;
    const h = 1 - 2 * (k + .5) / n, q = Math.sqrt(1 - h * h), a = k * 2.39996 + rnd(k, seed) * .5, d = [Math.cos(a) * q, Math.sin(a) * q, h];
    const s = Math.abs(d[2]) < .9 ? [-d[1], d[0], 0] : [1, 0, 0], l = Math.hypot(...s), u = s.map(x => x / l), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const long = SPIKE - 16 * rnd(k, seed + 1), ring = (far, r) => Array.from({ length: 5 }, (_, i) => { const b = i / 5 * 6.2832; return d.map((x, j) => x * far + (u[j] * Math.cos(b) + v[j] * Math.sin(b)) * r); });
    cone(base, [ring(70, 34), ring(long * .7, 17)]);
    cone(tips, [ring(long * .7, 20)], d.map(x => x * long));
  }
  return [solid(...base, DARK, seed), solid(...tips, TIP, seed)];
}
/* one spike for the ring of his E swing, all steel: 100 long, its tip along +y, a short blunt point at the back */
function spike(seed) {
  const n = 5, ring = (y, r, k) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + .3, q = r * (.88 + .24 * rnd(i, seed + k)); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
  const P = [...ring(0, 22, 1), ...ring(44, 14, 2), [0, 100, 0], [0, -16, 0]], F = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, j, n + i], [j, n + j, n + i], [n + i, n + j, 2 * n], [j, i, 2 * n + 1]); }
  return solid(P, F, TIP, seed);
}
const BIG = [1, 2, 3].map(i => lump(i, true)), SMALL = [4, 5, 6].map(i => lump(i, false)), TEETH = [7, 8, 9].map(tooth), PLATFORM = block(),
  CORE = lump(2, true, DARK), SPIKES = spikes(4), RING = [11, 12, 13].map(spike),
  STUMPS = [7, 8, 9].map(s => solid(...stumpShape(s), ROCK, s)), TOPS = [7, 8, 9].map(topOf),
  /* a boulder and a red one, whole and after each piece it loses in its last second */
  WORN = [1, 2, 3].map(i => [BIG[i - 1], ...[2, 4, 7].map(c => lump(i, true, ROCK, c))]), WORN_RED = [[CORE, ...SPIKES], ...[[1, 4], [3, 8], [5, 11]].map(([c, l]) => [lump(2, true, DARK, c), ...spikes(4, l)])];
/* the same out of the stone of style 2 (stone.js), when that style draws the block and the giant rock with it */
let plain = null;
const plainOf = () => plain || (plain = { block: window.Stone.block(4), giant: window.Stone.rock(8) });
/* E: the block he slides on. z: how far it has sunk, face: how it lies */
function platform(items, x, y, z, face, lean) {
  if (off('block')) {
    const { spin } = window.Stone, [dx, dy, far] = lean || [1, 0, 0], h = high();
    env.stone.put(plainOf().block, { x, y, z, turn: spin([-dy, dx, 0], far, spin([0, 0, 1], face)), size: [92, 92, h] });
    return;
  }
  const it = { model: PLATFORM[0], x, y, z, size: [1, 1, high() / BLOCK], face, lean, scale: 1, ink: INK };
  items.push(it, { ...it, model: PLATFORM[1], inkAs: it });
}
/* ---------- what flies and what stays on the street ---------- */
let chunks = [], blown = [], pulled = [], whirl = [], fallen = [], picture = 0, last = 0, warm = 3;
const forming = new Map(), rides = new Map(), tips = new Map(), trails = new Map(), seenWalls = new Map();
env.wipe.push(() => { chunks = []; blown = []; pulled = []; whirl = []; fallen = []; forming.clear(); rides.clear(); tips.clear(); trails.clear(); seenWalls.clear(); });
/* a style of its own (fx/restyle.js) lists in `off` what it draws itself: the name of an event, or block and giant. Marks in the street, shakes and what the wall and rocks remember stay */
let mute = false;
const off = name => !!env.off && env.off('boulder', name);
const any = list => list[Math.floor(Math.random() * list.length)];
/* All dust is the shared one that Ike and Clobber use too (fx/blades.js), in the color of earth or of the dirt of his E */
const EARTHY = '#dcc3a0', DIRT = '#d2ab79';
/* n round puffs from a spot. speed: how fast they spread, r: how far from the spot they start, size: 1 is about 24 units */
function puff(x, y, n, { speed = 120, size = 2.4, r = 20, life = .55, color = EARTHY } = {}) {
  if (mute) return;
  for (let i = 0; i < n; i++) {
    const a = (i + Math.random()) / n * 6.2832, v = speed * (.5 + Math.random());
    env.dust(x + Math.cos(a) * r, y + Math.sin(a) * r, size * 24 * (.7 + Math.random() * .6), life * 1.1, Math.cos(a) * v, Math.sin(a) * v, 0, color);
  }
}
/* chips of rock thrown out. dx, dy: mostly that way */
fx('Boulder: how long rock chunks stay', [['bo.eStay', 'E explosion', .75, 0, 5, .05, ' s'], ['bo.rStay', 'R landing', .75, 0, 5, .05, ' s'], ['bo.wStay', 'W wall breaking', 1, 0, 5, .05, ' s']]);
const stay = key => window.FX.get('bo.' + key + 'Stay');
function chips(x, y, n, { speed = 320, up = 420, size = 13, z = 30, dx = 0, dy = 0, r = 0, last = 1 } = {}) { // last: the seconds until the last of them is gone
  if (mute) return;
  for (let i = 0; i < n; i++) {
    const a = dx || dy ? Math.atan2(dy, dx) + (Math.random() - .5) * 1.8 : (i + Math.random()) / n * 6.2832, v = speed * (.35 + Math.random());
    chunks.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (.4 + Math.random()), t: 0, life: (.5 + Math.random() * .5) * last, s: size * (.55 + Math.random() * .9), m: any(SMALL), face: Math.random() * 6, spin: (Math.random() - .5) * 16 });
  }
  if (chunks.length > 150) chunks.splice(0, chunks.length - 150);
}
/* ---------- the broken street ---------- */
/* Cameron's cracks (cracks.js) in the colors of earth. Every hit rolls its own numbers first, so no two marks are alike: how many
   cracks, how thick, how big the hollow is and how broken its edge. No round edge (rim), it looked like a drawn circle.
   What is not named here comes from Effects, Clobber: E slam and R slam */
const between = (a, b) => a + Math.random() * (b - a);
const EARTH = Object.assign(Object.create(slamLook), { cHot: '#ffe2a8', cMid: '#e08a3c', cFar: '#7a4a2a', cCold: '#22150d', cLip: '#d8bc94', cSlab: '#b8875a',
  cPool: '#c98a5a', glow: .9, cool: .35, light: .25, darts: 0, rim: 0, stay: 3.5 });
/* [from, to] for each number */
const ROLLS = {
  foot: { rays: [5, 9], middle: [7, 12], wide: [.8, 1.3], crater: [.1, .2], torn: [.5, .9], gaps: [1.4, 2.4], spurs: [.3, .8], splinters: [3, 8] },
  blast: { rays: [7, 13], middle: [14, 24], wide: [1.2, 2], crater: [.24, .4], torn: [.5, .95], gaps: [1.2, 2.4], spurs: [.4, .8], splinters: [8, 18] },
  rock: { rays: [10, 18], middle: [22, 34], wide: [1.4, 2.2], crater: [.28, .42], torn: [.5, .9], gaps: [1, 2.2], spurs: [.4, .9], splinters: [16, 30] },
  heave: { rays: [9, 15], middle: [13, 20], wide: [1, 1.7], crater: [.1, .18], torn: [.6, .95], gaps: [1.2, 2.2], spurs: [.4, .9], splinters: [10, 20] },
  rift: { wide: [1.3, 2] },
  pull: { front: [5, 9.4], middle: [15, 24], wide: [1, 1.7], gaps: [.8, 1.9], spurs: [.4, .9], splinters: [8, 18] } };
const looks = Object.fromEntries(Object.keys(ROLLS).map(k => [k, Object.assign(Object.create(EARTH), k === 'pull' ? { rays: 0, stay: 2.6 } : {})]));
const rolled = kind => { for (const k in ROLLS[kind]) looks[kind][k] = between(...ROLLS[kind][k]); return looks[kind]; };
const slam = (x, y, r, kind) => { const a = Math.random() * 6.2832, q = r * between(.88, 1.1); crackle({ x, y, dx: Math.cos(a), dy: Math.sin(a), reach: q, spread: 0, size: q, look: rolled(kind) }); };
/* the wall blew up: one long crack in the street all along where it stood, with others running out of it to both sides */
function rift(e) {
  const cx = e.x - Math.cos(e.a) * e.r, cy = e.y - Math.sin(e.a) * e.r, lines = [];
  const at = (s, off) => { const a = e.a + s / e.r, r = e.r + off; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.abs(s) + Math.abs(off)]; }; // s: how far along the curve from its middle
  const end = e.r * e.h;
  for (const side of [-1, 1]) {
    const N = Math.max(2, Math.round(end / 28)), main = Array.from({ length: N + 1 }, (_, i) => at(side * end * i / N, i ? between(-11, 11) : 0));
    lines.push([main, between(20, 28)]);
    for (let s = between(5, 25); s < end; s += between(24, 46)) {
      const out = Math.random() < .5 ? -1 : 1, long = between(45, 135) * (1 - .35 * s / end), lean = between(-35, 35);
      lines.push([[0, .4, .75, 1].map(k => at(side * s + lean * k + (k ? between(-9, 9) : 0), out * long * k)), between(7, 15)]);
    }
  }
  crackle({ x: e.x, y: e.y, dx: 1, dy: 0, size: end * 1.1, reach: end, spread: 0, look: rolled('rift'), lines });
}
/* his Q: the street behind him cracks open, away from him, and rocks slide out of it past his feet to where the boulder forms */
function pull(u, dx, dy, d) {
  const x = u.x - dx * 30, y = u.y - dy * 30, reach = between(210, 270);
  crackle({ x, y, dx: -dx, dy: -dy, reach, spread: between(.26, .42), size: 90, look: rolled('pull') });
  if (mute) return;
  for (let i = 0; i < 9; i++) {
    const far = reach * between(.25, .95), side = far * between(-.3, .3);
    pulled.push({ x: x - dx * far - dy * side, y: y - dy * far + dx * side, x1: u.x + dx * 70, y1: u.y + dy * 70, z1: 42, dx, dy, bow: (i % 2 ? 1 : -1) * between(35, 60), t0: env.NOW, life: d * between(.75, 1), m: any(SMALL), s: between(13, 26), spin: between(6, 14) });
  }
  for (let i = 1; i < 4; i++) puff(x - dx * reach * i / 4, y - dy * reach * i / 4, 2, { speed: 60, size: 2, r: 14, life: .4 });
}
/* his R: the same all round him. Dirt and rocks come loose, circle in and rise to the rock that grows over his head */
const HANDS = 190, rockSize = inner => Math.min(160, inner * .75); // how high the bottom of the rock is, and how big the rock
function heave(u, d, inner) {
  const size = rockSize(inner);
  slam(u.x, u.y, 190, 'heave');
  for (let i = 0; i < 18 && !mute; i++) {
    const a = (i + Math.random()) / 18 * 6.2832, far = between(110, 210), dx = Math.cos(a), dy = Math.sin(a);
    pulled.push({ x: u.x + dx * far, y: u.y + dy * far, x1: u.x, y1: u.y, z1: HANDS + size, dx, dy, bow: between(50, 90), t0: env.NOW, life: d * between(.6, 1), m: any(SMALL), s: between(15, 32), spin: between(6, 14) });
  }
  if (mute) return;
  puff(u.x, u.y, 12, { speed: 50, size: 2.4, r: 130, life: .5 });
  forming.set(u, { t0: env.NOW, d, size });
}
/* E: the block, and he on top of it, tilt the way he slides and come level again when he stops. Asked by whoever draws one of them (world.js for him), so
   both tilt the same. { dx, dy, far }: far in radians, or null */
fx('Boulder E: the block he rides', [['bo.high', 'How high it is', 20, 15, 120, 1, ' units'], ['bo.tilt', 'How far he and it tilt in the dash', 20, 0, 35, 1, '°']]);
const high = () => window.FX.get('bo.high'); // world.js lifts him just as high
function tip(u) {
  const dash = !u.dead && !(u.stun > 0) && u.dash;
  let q = tips.get(u);
  if (!q) { if (!dash) return null; tips.set(u, q = { k: 0, at: env.NOW }); }
  const dt = clamp(env.NOW - q.at, 0, .05);
  q.at = env.NOW;
  if (dash) { q.dx = dash.dx; q.dy = dash.dy; }
  q.k = dash ? Math.min(1, q.k + dt / .09) : Math.max(0, q.k - dt / .14);
  if (!dash && !q.k) { tips.delete(u); return null; }
  return { dx: q.dx, dy: q.dy, far: q.k * q.k * (3 - 2 * q.k) * window.FX.get('bo.tilt') * Math.PI / 180 };
}
const leanOf = u => { const t = tip(u); return t && [t.dx, t.dy, t.far]; };
/* the block under his dash sinks back into the street and the dirt blows away. No loose rocks */
function crumble(u, r, ride) {
  blown.push({ x: u.x, y: u.y, r, t0: env.NOW, seed: ride.seed, face: ride.t0 * 7 % 6.28, dx: ride.dx, dy: ride.dy, flow: ride.flow, u });
  if (!off('charge')) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + between(-.15, .15), q = r * between(.4, .95); puff(u.x + Math.cos(a) * q, u.y + Math.sin(a) * q, 1, { speed: 150, size: 2, r: 6, life: .45, color: DIRT }); }
}
/* dust over exactly what an explosion hits: clouds that roll out from inside and stop with their heads at its edge, sharp wedges between them, and
   round puffs over the middle. half: how far it reaches, from a spot or from a whole arc */
function cover(x, y, half, arc) {
  if (mute) return;
  const z = arc ? { x, y, r: arc.r, fx: arc.a, fy: arc.h, half: 0 } : null, SIZE = 105, deep = 104;
  const off = z ? (a, b) => window.Boulder.wallAt(z, a, b).d : (a, b) => Math.hypot(a - x, b - y);
  const line = far => z ? curveLine({ ...z, half: far }).out : Array.from({ length: 72 }, (_, i) => [x + Math.cos(i / 72 * 6.2832) * far, y + Math.sin(i / 72 * 6.2832) * far]);
  const edge = line(half), inner = line(half - deep);
  let gone = 60, n = 0;
  edge.forEach((p, i) => {
    const before = edge[(i || edge.length) - 1]; gone += Math.hypot(p[0] - before[0], p[1] - before[1]);
    if (gone < 46 || off(...p) < half - 4) return;
    gone = 0;
    const q = inner[i], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, dx = (p[0] - q[0]) / l, dy = (p[1] - q[1]) / l;
    if (n++ % 3 < 2) env.billow(q[0], q[1], SIZE * between(.85, 1.1), .75, dx, dy, between(0, .05), EARTHY);
    else env.tuft(p[0] - dx * 85, p[1] - dy * 85, 80, .5, dx, dy, .02, EARTHY);
  });
  const wide = (z ? z.r : 0) + half, cx = z ? x - Math.cos(z.fx) * z.r : x, cy = z ? y - Math.sin(z.fx) * z.r : y;
  for (let a = -wide; a <= wide; a += 92) for (let b = -wide; b <= wide; b += 92) {
    const px = cx + a + between(-28, 28), py = cy + b + between(-28, 28), d = off(px, py);
    if (d < half - 75) env.dust(px, py, between(80, 115), .8, between(-40, 40), between(-40, 40), d / half * .07, EARTHY);
  }
}
/* every picture: moves and draws what flies, and the ground that carries him in his dash */
function tick(items, units, pos) {
  const dt = clamp(env.NOW - last, 0, .05);
  last = env.NOW;
  /* the first pictures with a Boulder in them draw his shaders once out of sight, so nothing waits for them in a fight */
  if (warm && units.some(u => u.key === 'boulder')) { warm--; sand(); for (const m of skinsOf()) items.push({ model: m.models[0], x: 0, y: 0, z: -700, scale: .3 }); }
  /* E: the block he stands on and the sand round it, as wide as the swing hits. It stays until the swing breaks it */
  blown = blown.filter(q => env.NOW - q.t0 < .55 && env.NOW >= q.t0);
  for (const q of blown) if (!off('block') && sand()) sand().strip({ x: q.x - q.dx * q.r, y: q.y - q.dy * q.r, dx: q.dx, dy: q.dy, len: q.r * 2, wide: q.r * 2, age: 1, seed: q.seed, flow: q.flow, gone: Math.max(.001, (env.NOW - q.t0) / .55) });
  for (const q of blown) {
    const k = (env.NOW - q.t0) / .16; if (k >= 1) continue;
    platform(items, q.x, q.y, -high() * k, q.face, leanOf(q.u));
  }
  for (const [u, ride] of rides) {
    const age = env.NOW - ride.t0;
    if (u.dead || age < 0 || (!u.dash && !u.cast && age > .15)) { rides.delete(u); if (age >= 0) crumble(u, ride.r, ride); continue; }
    const [x, y] = pos(u), k = Math.min(1, age / .09), r = ride.r * (.3 + .7 * k), dx = u.dash ? u.dash.dx : 0, dy = u.dash ? u.dash.dy : 0, back = Math.atan2(-dy, -dx);
    if (u.dash) { ride.dx = dx; ride.dy = dy; }
    ride.flow += dt * (u.dash ? 450 : 105);
    if (!off('block') && sand()) sand().strip({ x: x - ride.dx * r, y: y - ride.dy * r, dx: ride.dx, dy: ride.dy, len: r * 2, wide: r * 2, age, seed: ride.seed, flow: ride.flow });
    platform(items, x, y, -high() * (1 - k), ride.t0 * 7 % 6.28, leanOf(u));
    if (off('charge') || !dt || !u.dash || env.NOW < ride.next) continue;
    ride.next = env.NOW + 1 / 60;
    if (env.NOW >= (ride.puff || 0)) { ride.puff = env.NOW + .035; const a = back + between(-1, 1), q = r - 40; env.billow(x + Math.cos(a) * q, y + Math.sin(a) * q, between(70, 100), .5, -dx, -dy, 0, DIRT); }
    { const a = back + between(-.9, .9); chips(x + Math.cos(a) * 85, y + Math.sin(a) * 85, 1, { speed: 160, up: 200, size: 9, z: 8, dx: -dx, dy: -dy }); }
  }
  /* a boulder whose time is up falls apart where it was */
  for (const [id, t] of trails) if (t.picture < picture) { // not drawn since the last picture: at once, so there is never a picture without boulder and pieces
    if (t.end > .85 || env.NOW - t.seen > 8) trails.delete(id); // else it may only be out of sight
    if (t.end > .85 && env.NOW - t.seen < .3) {
      puff(t.x, t.y, 5, { r: t.w * .4, speed: 90, size: 2.6 });
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + between(-.4, .4), dx = Math.cos(a), dy = Math.sin(a), b = t.w / 100 * between(.36, .5); drop({ model: SMALL[i % 3], x: t.x + dx * t.w * .35, y: t.y + dy * t.w * .35, z: t.w * .8, face: a, roll: 0, scale: b, ink: INK }, dx, dy, b * 80); }
    }
  }
  picture++;
  /* pieces that came loose. They drop, lie for a moment and are gone */
  fallen = fallen.filter(f => env.NOW - f.t0 < .55 && env.NOW >= f.t0);
  for (const f of fallen) {
    const a = env.NOW - f.t0, z = Math.max(f.floor, f.q.z + 50 * a - 850 * a * a), k = Math.min(a, .32), gone = 1 - clamp((a - .38) / .17, 0, 1) ** 2;
    items.push({ ...f.q, x: f.q.x + f.dx * 150 * k, y: f.q.y + f.dy * 150 * k, z: z - f.floor * .8 * (1 - gone), roll: f.q.roll + 3.2 * k, scale: (f.q.scale || 1) * Math.max(.02, gone) });
  }
  for (const q of chunks) if (q.z <= q.s * .6 && q.vz < 0) { q.vz *= -.3; q.vx *= .6; q.vy *= .6; q.spin *= .5; } // a small bounce
  chunks = fly(chunks, dt, { g: 1700, floor: 4 });
  for (const q of chunks) items.push({ model: q.m, x: q.x, y: q.y, z: q.z, face: q.face, roll: q.t * q.spin, scale: q.s / 100 * Math.min(1, (q.life - q.t) * 6), ink: q.s > 24 ? INK : null }); // small ones without a line, or a handful of them turns black
  /* rocks on their way to the boulder his Q pulls together, round both sides of him */
  pulled = pulled.filter(q => env.NOW - q.t0 < q.life && env.NOW >= q.t0);
  for (const q of pulled) {
    const k = (env.NOW - q.t0) / q.life, e = k * k, w = Math.sin(e * Math.PI) * q.bow;
    items.push({ model: q.m, x: q.x + (q.x1 - q.x) * e - q.dy * w, y: q.y + (q.y1 - q.y) * e + q.dx * w, z: 8 + (q.z1 - 8) * e, face: q.bow, roll: k * q.spin, scale: q.s / 100 * Math.min(1, k * 8) });
  }
  /* the giant rock growing over his head. Gone at once when he is stopped, and rock() goes on from the same spot */
  for (const [u, f] of forming) {
    const k = (env.NOW - f.t0) / f.d;
    if (k < 0 || k > 1.2 || u.dead || !u.cast) { forming.delete(u); continue; }
    const [x, y] = pos(u);
    const s = f.size * (.05 + .95 * clamp(k, 0, 1) ** 1.3);
    items.push({ model: BIG[0], x, y, z: HANDS + s, face: faceOf(u.fx, u.fy), roll: Math.max(0, 1 - k) * 2, scale: s / 100, ink: INK });
  }
  /* steel spikes whipped round by his swing, points out. They shoot up at once and draw back in at the end, never past where it hits */
  whirl = whirl.filter(w => env.NOW - w.t0 < .4 && env.NOW >= w.t0);
  for (const w of whirl) {
    const k = (env.NOW - w.t0) / .4, a = w.from + w.turn * (1 - (1 - k) * (1 - k));
    const out = Math.min(1, .3 + k * 6) * (1 - k ** 5), it = { model: w.m, x: w.x + Math.cos(a) * w.r, y: w.y + Math.sin(a) * w.r, z: 14, face: faceOf(Math.cos(a), Math.sin(a)), roll: .45, scale: w.s / 100 * out, ink: INK };
    items.push(it);
  }
}

/* The last second of the wall and of a boulder, for everyone to see: it trembles and breaks apart, a few big pieces that drop straight down. Only this
   trembles and drops pieces. What bounces do to the wall is cracks, crooked rocks and a glow, so nobody takes one for the other. Where it blocks and hits
   stays the same to the end. ending goes from 0 to 1 over that time. More time (a bounce, Q again) and it is whole again at once */
fx('Boulder: breaking apart at the end', [['bo.end', 'How long before the end it starts', 1, 0, 3, .05, ' s'], ['bo.endShake', 'How much it trembles', 1, 0, 4, .05, ' x']]);
const ending = (left, most = 9) => { const d = Math.min(window.FX.get('bo.end'), most); return d > 0 ? clamp(1 - left / d, 0, 1) : 0; };
/* a piece that comes loose and drops: q is the item it starts as, so it does not jump. dx, dy: how it tips over, floor: where it comes to lie */
const drop = (q, dx, dy, floor) => { fallen.push({ q, dx, dy, floor, t0: env.NOW }); if (fallen.length > 40) fallen.shift(); };
/* ---------- the wall ---------- */
/* a row of jagged rocks along the curve. They burst out of the street one after another from the middle and sink at the end.
   What it has taken shows (z.worn and z.last, from the event wallcrack): whole at first, then cracked and a little crooked, and when
   the next bounce breaks it wide glowing cracks, and rocks leaning every way. It stands still, trembling means its time is up (ending) */
function wall(z, items) {
  const key = [z.x, z.y, z.r, z.fx, z.fy, z.half].map(v => v.toFixed(2)).join();
  let q = seenWalls.get(key);
  if (!q) {
    const cx = z.x - Math.cos(z.fx) * z.r, cy = z.y - Math.sin(z.fx) * z.r, n = Math.max(1, Math.ceil(2 * z.r * z.fy / (z.half * .95)));
    q = { spots: Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, a = z.fx + t * z.fy; return { x: cx + Math.cos(a) * z.r, y: cy + Math.sin(a) * z.r, wait: Math.abs(t) * .12, i }; }) };
    for (const [k, o] of seenWalls) if (Math.abs(env.NOW - o.seen) > 1) seenWalls.delete(k);
    seenWalls.set(key, q);
    if (z.t < .3) for (const p of q.spots) { puff(p.x, p.y, 3, { r: z.half * .8, speed: 90 }); chips(p.x, p.y, 2, { speed: 200, size: 12, r: z.half * .6 }); }
  }
  q.seen = env.NOW;
  crackHot.value = .5 + .5 * Math.sin(env.NOW * 9);
  let first = null, skinned = null; // the whole wall has one ink line round its outside, none between its rocks
  const stage = z.last ? 2 : z.worn > 0 ? 1 : 0, hot = stage > 1 ? .22 + .12 * Math.sin(env.NOW * 9) : 0, end = ending(z.d - z.t), lean = [0, .16, .42][stage];
  if (stage) skinned = skinFor(q, z, stage);
  for (const p of q.spots) {
    const k = clamp((z.t - p.wait) * 9, 0, 1), out = k + Math.sin(k * Math.PI) * .25, sink = clamp((z.d - z.t) * 4, 0, 1);
    if (k <= 0) continue;
    const s = z.half / 100, high = (p.i % 2 ? .72 : 1) * (.86 + .3 * rnd(p.i, 5));
    const shiver = .022 * window.FX.get('bo.endShake') * Math.min(1, end * 3) * Math.sin(env.NOW * 47 + p.i * 2.3), broken = end > .06 + .68 * ((p.i * 5 + 2) % q.spots.length) / q.spots.length; // tops go one here, one there
    const it = { model: (broken ? STUMPS : TEETH)[p.i % 3], x: p.x, y: p.y, z: -90 * s * (1 - sink), size: [s, s, high * (.05 + .95 * out * sink)], face: rnd(p.i, 9) * 6.28, roll: lean * (rnd(p.i, 12) - .5) * 2 + shiver, flash: hot, flashColor: HOT, ink: INK, inkAs: first };
    first ||= it;
    items.push(it);
    if (broken && !p.broken) {
      const h = TOP * it.size[2], a = Math.sin(it.roll) * h, side = p.i % 2 ? 1 : -1; // out to one side of the wall or the other
      drop({ ...it, model: TOPS[p.i % 3], x: p.x + Math.sin(it.face) * a, y: p.y - Math.cos(it.face) * a, z: it.z + Math.cos(it.roll) * h, flash: 0, inkAs: null }, Math.cos(z.fx) * side, Math.sin(z.fx) * side, 26 * s);
      puff(p.x, p.y, 1, { r: z.half * .5, speed: 60, size: 2 });
    }
    p.broken = broken;
    if (skinned) items.push({ ...it, model: skinned.models[p.i % 3 + (broken ? 3 : 0)], flash: 0, ink: null, inkAs: null });
  }
}
/* its outline on the street */
function edge(z, fade) {
  if (!circles('wall')) return true;
  pen.poly(curveLine(z).out); pen.alpha = fade;
  pen.st(z.worn > .5 ? '#ff5a2f' : z.worn > 0 ? '#ff9d3c' : '#c8a86a', z.worn > 0 ? 5 : 2.5); pen.alpha = 1;
  return true;
}
/* the explosion spreading from it. k runs from 0 to 1 */
function blast(f, k) { pen.poly(curveLine({ x: f.x, y: f.y, r: f.r, fx: f.a, fy: f.h, half: f.wide + (f.half - f.wide) * k }).out); pen.st('#ff7a2f', 7); }

/* ---------- the giant rock, his R ---------- */
/* from his hands high into the air and down, small pebbles circling it. z.half is the inner circle */
function rock(z, items) {
  const k = clamp(z.t / z.d, 0, 1), size = rockSize(z.half);
  const x = z.fx + (z.x - z.fx) * k, y = z.fy + (z.y - z.fy) * k, h = (HANDS + size) * (1 - k) + size * .7 * k + Math.sin(k * Math.PI) * 520;
  if (off('giantrock')) {
    const l = Math.hypot(z.x - z.fx, z.y - z.fy) || 1, held = Math.floor(z.t * 25) / 25 / z.d; // turned 25 times a second, like all of style 2
    return void env.stone.put(plainOf().giant, { x, y, z: h, turn: window.Stone.spin([-(z.y - z.fy) / l, (z.x - z.fx) / l, 0], held * 5), size });
  }
  items.push({ model: BIG[0], x, y, z: h, face: faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 7, scale: size / 100, ink: INK });
  for (let i = 0; i < 5; i++) {
    const a = env.NOW * 7 + i * 1.257;
    items.push({ model: SMALL[i % 3], x: x + Math.cos(a) * size * 1.25, y: y + Math.sin(a) * size * 1.25, z: h + Math.sin(a * 1.7) * size * .4, face: a, roll: a * 2, scale: (11 + 7 * rnd(i, 3)) / 100, ink: INK });
  }
}
/* where it lands: both circles in the color of the team. The inner one fills up until it hits */
function rockSpot(z, col) {
  const k = clamp(z.t / z.d, 0, 1);
  pen.circ(z.x, z.y, z.half * .75 * (.35 + .65 * k), 32); pen.fill('#1a100a', .15 + .3 * k); // its shadow
  if (!circles('land')) return true;
  pen.circ(z.x, z.y, z.r, 64); pen.fill(col, .12); pen.circ(z.x, z.y, z.r, 64); pen.st(col, 3, [9, 6]);
  pen.circ(z.x, z.y, z.half * k, 48); pen.fill(col, .35); pen.circ(z.x, z.y, z.half, 48); pen.st(col, 6);
  return true;
}

/* ---------- the boulders ---------- */
/* each rolls the way it goes, as far round as it has travelled, and leaves only dust behind: pieces of rock on its way mean its time is up (ending) */
function shot(s, items) {
  if (!s.w) return;
  const id = s.id || s.sid || 0;
  let t = trails.get(s); // by the shot itself: alone in the Workshop they have no numbers
  if (!t || Math.hypot(s.x - t.x, s.y - t.y) > 500) trails.set(s, t = { x: s.x, y: s.y, roll: 0, gone: 0, face: 0 });
  const dx = s.x - t.x, dy = s.y - t.y, d = Math.hypot(dx, dy);
  if (d > .5) {
    t.face = faceOf(dx, dy); t.roll -= d / (s.w * .9); t.gone += d; t.x = s.x; t.y = s.y;
    if (t.gone > 75) {
      t.gone = 0;
      puff(s.x - dx / d * s.w * .7, s.y - dy / d * s.w * .7, 2, { speed: 50, size: 2.4, r: s.w * .4, life: .45 });
    }
  }
  /* your own rolls on your page (len), of everyone else's the server says how many seconds are left. A fast one gets a shorter warning, it is gone sooner */
  t.end = ending(s.left ?? (s.v > 0 ? s.len / s.v : 9), s.red ? .6 : 9); t.seen = env.NOW; t.picture = picture; t.w = s.w;
  const shake = 3 * window.FX.get('bo.endShake') * Math.min(1, t.end * 3), x = s.x + shake * Math.sin(env.NOW * 53), y = s.y + shake * Math.cos(env.NOW * 47), worn = t.end > .7 ? 3 : t.end > .38 ? 2 : t.end > .06 ? 1 : 0;
  if (worn > (t.worn || 0)) for (let i = 0; i < 2; i++) { // a piece from each side, a red one loses spikes too
    const a = t.face + 1.57 * (i ? 1 : -1) + between(-.5, .5), dx = Math.cos(a), dy = Math.sin(a), size = (i ? .3 : .42) * s.w / 100, steel = s.red && i;
    drop({ model: steel ? RING[worn % 3] : any(SMALL), x: s.x + dx * s.w * .75, y: s.y + dy * s.w * .75, z: s.w * 1.1, face: a, roll: 1, scale: steel ? .55 : size, size: [1, 1, 1], ink: INK }, dx, dy, steel ? 8 : size * 80);
  }
  t.worn = worn;
  if (!s.red) return void items.push({ model: WORN[id % 3][worn], x, y, z: s.w * .86, face: t.face, roll: t.roll, scale: s.w / 100, ink: INK });
  /* red: spikes burst out of it. The ball is as wide as its ring, like the one of Q, only the tips stick out a little. One ink line round all of it, and the steel tips glint */
  t.red ??= env.NOW;
  const k = clamp((env.NOW - t.red) / .16, 0, 1), full = s.w * .88 / 100, glint = Math.max(0, Math.sin(env.NOW * 11)) ** 6 * .5;
  const ball = { model: WORN_RED[worn][0], x, y, z: s.w * .8, face: t.face, roll: t.roll, scale: full, flash: .6 * (1 - k), ink: INK };
  items.push(ball, { ...ball, model: WORN_RED[worn][1], scale: full * (.6 + .4 * k), inkAs: ball }, { ...ball, model: WORN_RED[worn][2], scale: full * (.6 + .4 * k), flash: Math.max(ball.flash, glint), inkAs: ball });
}
/* a ring under each one, as wide as it hits: yellow, red when it will explode */
function under(shots) {
  if (off('block')) { // style 2: the loose dirt round his block in E, one flat torn patch as wide as the swing hits
    const patch = (x, y, r, seed, a) => { pen.poly(Array.from({ length: 54 }, (_, i) => { const b = i / 54 * 6.2832, k = r * (1 - .05 * rnd(i, seed) - .06 * rnd(Math.floor(i / 3), seed + 3)); return [x + Math.cos(b) * k, y + Math.sin(b) * k]; })); pen.fill('#c79f6b', a); };
    for (const [u, q] of rides) { const age = env.NOW - q.t0; if (age >= 0 && !u.dead) patch(...env.POS(u), q.r * Math.min(1, .4 + age * 8), Math.floor(q.seed), .5); }
    for (const q of blown) patch(q.x, q.y, q.r, Math.floor(q.seed), .5 * Math.max(0, 1 - (env.NOW - q.t0) / .4));
  }
  for (const s of shots) {
    if (s.k !== 'boulder' || !s.w) continue;
    pen.circ(s.x, s.y, s.w * .8, 24); pen.fill('#1a100a', .3); // its shadow
    if (!circles('rock')) continue;
    pen.circ(s.x, s.y, s.w, 36); pen.st(s.red ? '#ff2a2a' : '#ffd23f', s.red ? 7 : 2.5);
    if (s.red) { pen.circ(s.x, s.y, s.w, 36); pen.fill('#ff2a2a', .25); }
  }
}

/* ---------- himself ---------- */
/* o is where and how to draw him, model his own model once he has one. True when he was drawn here */
function body(u, o, items, model) {
  if (model) return false;
  // no model of his own yet: the training dummy, wobbling when hit
  items.push({ ...o, model: shape(Cast.LIST[u.key].look.shape), pose: { root: [Math.sin(u.hit * 26) * 14 * Math.exp(-u.hit * 4), 0, 0, 0, 0, 0] }, ink: INK });
  return true;
}

/* ---------- what his events change ---------- */
/* e is a show event, view what is on the screen. Gives back how hard the picture shakes for someone standing at `me` */
function react(e, view, me) {
  if (!e.u || e.u.key !== 'boulder') return 0;
  mute = off(e.s);
  try { return happened(e, view, me); } finally { mute = false; }
}
function happened(e, view, me) {
  const u = e.u;
  const closest = ok => { const q = view.shots.filter(q => q.k === 'boulder' && ok(q)).sort((a, b) => near(a, e) - near(b, e))[0]; return q && near(q, e) < 300 ? q : null; };
  const shake = v => near(e, me) < 1400 ? v : 0;
  let q;
  switch (e.s) {
    case 'heave': heave(u, e.d || .5, e.r || 180); return shake(.12);
    case 'pull': pull(u, e.dx, e.dy, e.d || .3); break;
    case 'boulderq': { // torn out of the street in front of him
      const x = u.x + u.fx * 70, y = u.y + u.fy * 70;
      puff(x, y, 9, { speed: 130, size: 2.8 }); chips(x, y, 7, { speed: 220, dx: u.fx, dy: u.fy });
      break;
    }
    case 'bounces': chips(e.x, e.y, 2, { speed: 220 }); puff(e.x, e.y, 4, { speed: 150, r: 40, size: 2 }); break;
    case 'bouncew': chips(e.x, e.y, 2, { speed: 200 }); puff(e.x, e.y, 2, { speed: 100, r: 45, size: 2 }); break;
    case 'redden':
      if ((q = closest(() => true)) && !q.red) Object.assign(q, { red: 1, w: e.r || q.w }); // on his own page it is red already
      puff(e.x, e.y, 4, { speed: 120, r: 50, size: 2 });
      return shake(.25);
    case 'rockblast': chips(e.x, e.y, 10, { speed: 250, up: 460, size: 20, last: stay('e') }); chips(e.x, e.y, 5, { speed: 170, up: 420, size: 34, last: stay('e') }); cover(e.x, e.y, e.r); slam(e.x, e.y, e.r * .9, 'blast'); return shake(.4);
    case 'wallcrack':
      if (q = view.zones.find(z => z.k === 'bouldercurve' && near(z, e) < 2)) {
        q.worn = e.n; q.last = e.last;
        const cx = q.x - Math.cos(q.fx) * q.r, cy = q.y - Math.sin(q.fx) * q.r;
        for (let i = -2; i <= 2; i += 2) { const a = q.fx + i / 3 * q.fy, x = cx + Math.cos(a) * q.r, y = cy + Math.sin(a) * q.r; chips(x, y, 1, { speed: 150, up: 260, z: 80, size: 12 }); if (e.last) puff(x, y, 1, { z: 60 }); }
      }
      return shake(e.last ? .2 : .1);
    case 'wallbreak': { // the whole curve flies apart
      const cx = e.x - Math.cos(e.a) * e.r, cy = e.y - Math.sin(e.a) * e.r, n = Math.max(1, Math.ceil(2 * e.r * e.h / 70));
      for (let i = 0; i <= n; i++) {
        const a = e.a + (i / n * 2 - 1) * e.h, x = cx + Math.cos(a) * e.r, y = cy + Math.sin(a) * e.r;
        chips(x, y, i % 2 ? 1 : 2, { speed: 210, up: 420, size: 21, z: 50, last: stay('w') });
      }
      rift(e); cover(e.x, e.y, e.half, e);
      return shake(.5);
    }
    case 'stamp': { // in front of him, where his foot lands
      const x = u.x + u.fx * 100, y = u.y + u.fy * 100;
      slam(x, y, 70, 'foot'); puff(x, y, 5, { speed: 130, size: 1.7, r: 14 }); chips(x, y, 6, { speed: 200, size: 10 });
      return shake(.2);
    }
    case 'charge': rides.set(u, { t0: env.NOW, seed: Math.random() * 9, flow: 0, dx: u.fx, dy: u.fy, r: ((u.def || {}).kit || {}).eLen || 260 }); puff(u.x, u.y, 8, { speed: 150 }); chips(u.x, u.y, 4, { speed: 200, dx: -u.fx, dy: -u.fy }); break;
    case 'swing': { // the block under him breaks, steel spikes whipped round him, the dirt blows away
      const full = e.deg >= 180, half = e.deg * Math.PI / 180, from = Math.atan2(e.dy, e.dx) - half, ride = rides.get(u);
      if (ride) { rides.delete(u); crumble(u, e.r, ride); }
      if (!mute) for (let i = 0; i < 8; i++) whirl.push({ x: u.x, y: u.y, r: e.r * .68, from: from + (full ? i / 8 * 6.2832 : i / 8 * half * .6), turn: full ? 1.8 : half * .65, s: i % 2 ? 62 : 80, m: RING[i % 3], t0: env.NOW });
      break;
    }
    case 'lob': puff(u.x, u.y, 14, { speed: 220, size: 3 }); chips(u.x, u.y, 10, { speed: 260 }); return shake(.15);
    case 'rockland': { // the big one: a crater, a ring of dust, and the rock breaks into pieces
      slam(e.x, e.y, e.r * 1.4, 'rock');
      chips(e.x, e.y, 14, { speed: 420, up: 800, size: 46, z: 80, last: stay('r') }); chips(e.x, e.y, 26, { speed: 650, up: 650, size: 18, last: stay('r') });
      puff(e.x, e.y, 26, { speed: 620, size: 4.4, r: e.r * .5, life: .8 }); puff(e.x, e.y, 10, { speed: 90, size: 5, r: 40, life: 1, z: 50 });
      return shake(.7);
    }
  }
  return 0;
}
/* his punch lands */
function punch(t) { chips(t.x, t.y, 5, { speed: 240, up: 300, size: 10, z: 80 }); puff(t.x, t.y, 3, { speed: 100, size: 1.7, z: 70, life: .3 }); }

return { boulder: { wall, edge, rock, rockSpot, blast, shot, under, tick, tip, high, body, react, punch, circles } }; };
