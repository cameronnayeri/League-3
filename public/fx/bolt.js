'use strict';
/* Lightning drawn in code, for any champion: angular strokes that swell from a hairline to a wedge, with a second thin strand that leaves the first and crosses back over it, so there are holes in between.
   A flat pale fill, a thin blue edge and a soft dark blue glow. Strokes that cross melt into one shape: all smoke is painted first, then all glows, all edges and all fills.
   Drawing only. world.js makes this once and gives it env. It all goes into one mesh, so any number of bolts of one color is one draw call. storm.js makes finished effects out of it.

   Ask every picture for what is there now:
     env.bolt({ a: [x, y, z], b: [x, y, z], w: 20, seed: 3 })     from one spot to another
     env.bolt({ at: t => [x, y, z], w: 20, seed: 3 })             along any line, t from 0 to 1
     env.spots(x, y, z, r, k)                                     a soft round glow
     env.snake({ a: sky, b: street, w: 60, w2: 5, seed: 3 })      one big winding bolt, thick at a and thin at b: white, with a light and a dark blue edge
     env.hoop(x, y, z, r, w, glow, seed, die)                     a glowing white line all the way round
     env.dye({ edge: '#ff5a5a' })                                 other colors for what comes next, env.dye() for the normal ones again
     env.smoke(x, y, z, size, seed, k)                            a soft rolling cloud of smoke, k from 0 (new) to 1 (worn away)
   The same seed is always the same shape. A new seed a few times a second is what makes it crackle: env.beat(rate) counts for that.
   w: half the width of the fattest wedge. sway: how far it zigzags, in units. knots: corners. twin: how many second strands. barbs: loose points sticking out.
   flat: lies on the street instead of facing the camera. loop: the end meets the start. grow: how much of it is there (0 to 1), from the start. die: 0 whole, 1 gone. It thins, and breaks into pieces on the way.
   heat: 1 white, 0 its normal pale blue, -1 cooled down to the dark glow color. alpha, glow: how strong. halo: how wide the glow is, in units */
(window.Effects ||= {}).bolt = env => {
const { R, PITCH, clamp, hex, fx, set } = env, THREE = R.three;
fx('Lightning made in code', [['v.cSmoke', 'Smoke color', '#5a86cf', 0, 0, 0, 'color'], ['v.cSmokeDark', 'Smoke shadow color', '#26386e', 0, 0, 0, 'color'], ['v.cSmokeEdge', 'Smoke light color', '#b9e4fb', 0, 0, 0, 'color'], ['v.cOuter', 'Big bolt outer edge color', '#1a6dff', 0, 0, 0, 'color'], ['v.cFill', 'Fill color', '#a9ecff', 0, 0, 0, 'color'], ['v.cEdge', 'Edge color', '#28b4f5', 0, 0, 0, 'color'], ['v.cGlow', 'Glow color', '#0b52b0', 0, 0, 0, 'color'], ['v.edge', 'Edge thickness', 3.2, 0, 12, .1, ' units'], ['v.glow', 'Glow strength', 1, 0, 3, .05, ' x'], ['v.halo', 'Glow width', 1, .2, 3, .05, ' x'], ['v.fat', 'Thickness of everything', 1, .2, 3, .05, ' x']]);
const V = set('v'), CAP = 60000, SIZE = 10; // numbers for each corner: where (3), across and the two edges (3), kind, heat, alpha, spare
const SHADER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec3 edge; attribute vec4 info; varying vec3 vE; varying vec4 vI; void main() { vE = edge; vI = info; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 fill, rim, deep, outer, puff, dark, lip; varying vec3 vE; varying vec4 vI;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 q = fract(sin(vec4(0., 1., 57., 58.) + dot(i, vec2(1., 57.))) * 43758.5453); return mix(mix(q.x, q.y, f.x), mix(q.z, q.w, f.x), f.y); }
/* billows: rolling smoke, softer the finer it gets */
float billow(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 7.3) * .28 + vn(p * 4.3 + 3.1) * .17; }
void main() { float k = vI.x, heat = vI.y, a = vI.z;
  if (k > 4.5) { float s = max(0., 1. - abs(vE.x) / vE.y), t = s * s * s * a; gl_FragColor = vec4(mix(rim, fill, s) * t * 1.15, t * .55); return; } // the tight glow along a hoop
  if (k > 3.5) { vec2 p = vE.xy, w = p * 1.25 + vec2(vI.w * 1.7, vI.w * .9 - heat * .8); w += .35 * vec2(vn(w * 1.1 + 11.), vn(w * 1.1 + 23.)); float n = billow(w), body = 1. - length((p + vec2(0., .1)) * vec2(1., 1.1));
    float thick = body * 1.35 + (n - .5) * 1.5 * min(1., body * 3.) - .1 - heat * 1.7, c = smoothstep(0., .85, thick) * .68 * a; if (c <= .004 || body <= 0.) discard;
    float up = clamp(.4 + (vn(w * 1.4) - vn(w * 1.4 + vec2(-.3, .42))) * .75 + (n - .5) * .5 + p.y * .55, 0., 1.); // lit from above, only the big rolls show. No outline
    vec3 q = mix(dark, puff, smoothstep(0., .8, up)); q = mix(q, lip, smoothstep(.55, 1.1, up) * .6); q += lip * vE.z * (1. - smoothstep(-.8, .35, p.y)) * .4; gl_FragColor = vec4(q * c, c); return; }
  if (k < .5) { float d = dot(vE.xy, vE.xy); if (d >= 1.) discard; float s = (1. - d) * (1. - d) * a; gl_FragColor = vec4(mix(deep, rim, max(0., heat) * .6) * s, s * .8); return; }
  float px = max(1e-3, fwidth(vE.x)), c = clamp(min(vE.y - vE.x, vE.x + vE.z) / px + .5, 0., 1.) * clamp((vE.y + vE.z) / px, 0., 1.) * a; // a stroke thinner than a pixel gets fainter, not ragged
  vec3 q = k > 2.5 ? outer : k < 1.5 ? mix(rim, fill, max(0., heat) * .5) : mix(fill, vec3(1.), max(0., heat)); q = mix(q, k < 1.5 ? deep * .35 : mix(rim, deep, .7), max(0., -heat));
  gl_FragColor = vec4(q * c, c); }`  };
/* one batch for every set of colors: its own corners, its own mesh. Most of the time there is only the first, with the colors of the sliders */
const DYES = { fill: 'cFill', edge: 'cEdge', glow: 'cGlow', outer: 'cOuter', smoke: 'cSmoke', smokeDark: 'cSmokeDark', smokeEdge: 'cSmokeEdge' }, UNIFORM = { fill: 'fill', edge: 'rim', glow: 'deep', outer: 'outer', smoke: 'puff', smokeDark: 'dark', smokeEdge: 'lip' };
const batches = new Map(); let lists;
function batch(colors) { const lists = [0, 1, 2, 3].map(() => ({ a: new Float32Array(CAP / 4 * SIZE), n: 0 })), all = new THREE.InterleavedBuffer(new Float32Array(CAP * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage), g = new THREE.BufferGeometry(), U = {};
  for (const [k, n, at] of [['position', 3, 0], ['edge', 3, 3], ['info', 4, 6]]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(all, n, at)); g.setDrawRange(0, 0); for (const k in UNIFORM) U[UNIFORM[k]] = { value: new THREE.Vector3() };
  return { colors, lists, all, g, U, model: R.single(g, new THREE.ShaderMaterial({ ...SHADER, uniforms: U }), 7) }; } // 7: over the marks on the street, but champions and houses stand in front of it
/* everything asked for after this has these colors, until dye() goes back to the normal ones: dye({ fill: '#fff0f0', edge: '#ff5a5a', glow: '#8a0f1c', outer: '#c01a2a', smoke: '#cf5a5a', smokeDark: '#6e2626', smokeEdge: '#fbb9b9' }). What is left out stays as it is */
function dye(colors) { const key = colors ? JSON.stringify(colors) : ''; let b = batches.get(key); if (!b) batches.set(key, b = batch(colors || {})); lists = b.lists; }
dye();
const put = (L, x, y, z, e, l, r, k, heat, alpha) => { if ((L.n + 1) * SIZE > L.a.length) return; const a = L.a, i = L.n++ * SIZE; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = e; a[i + 4] = l; a[i + 5] = r; a[i + 6] = k; a[i + 7] = heat; a[i + 8] = alpha; a[i + 9] = 0; };
/* which way a card looks: at the camera, or straight up */
const CAM = [0, -Math.cos(PITCH), Math.sin(PITCH)], CUP = [0, Math.sin(PITCH), Math.cos(PITCH)], SKY = [0, 0, 1];
const dice = seed => { let s = (Math.imul(seed * 1000 | 0, 2654435761) ^ 0x5bd1e995) >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; r(); r(); return r; };
const sideOf = (d, n) => { const x = d[1] * n[2] - d[2] * n[1], y = d[2] * n[0] - d[0] * n[2], z = d[0] * n[1] - d[1] * n[0], l = Math.hypot(x, y, z); return l > 1e-6 ? [x / l, y / l, z / l] : [1, 0, 0]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function spots(x, y, z, r, k = 1, heat = 0, flat = false) { const s = k * V.glow; if (s <= .004 || r <= 0) return; const u = flat ? [0, r, 0] : [0, CUP[1] * r, CUP[2] * r], L = lists[1]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(L, x + a * r, y + b * u[1], z + b * u[2], a, b, 0, 0, heat, Math.min(1, s)); }
/* one stroke: points [place, half width to the left, half width to the right]. Corners come to a point, as far as that looks good */
function stroke(P, n, heat, alpha, loop) { const m = P.length, S = [], N = []; for (let i = 0; i + 1 < m; i++) S.push(sideOf(sub(P[i + 1][0], P[i][0]), n));
  for (let i = 0; i < m; i++) { const a = S[i - 1] || (loop ? S[m - 2] : S[0]), b = S[i] || (loop ? S[0] : S[m - 2]), q = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...q) || 1, k = Math.min(1.5, 2 / Math.max(.2, l)) / l; N.push([q[0] * k, q[1] * k, q[2] * k]); }
  for (const kind of [1, 2]) { const L = lists[kind + 1], more = kind === 1 ? V.edge : 0, W = (i, s) => { const w = P[i][s]; return w <= .05 ? 0 : w + more * Math.min(1, .35 + w / 5); };
    const c = (i, s) => { const [p] = P[i], o = N[i], l = W(i, 1), r = W(i, 2), e = s > 0 ? l : -r; put(L, p[0] + o[0] * e, p[1] + o[1] * e, p[2] + o[2] * e, e, l, r, kind, heat, alpha); };
    for (let i = 0; i + 1 < m; i++) { if (W(i, 1) + W(i, 2) + W(i + 1, 1) + W(i + 1, 2) < .05) continue; c(i, 1); c(i, -1); c(i + 1, 1); c(i, -1); c(i + 1, -1); c(i + 1, 1); } } }
/* smooth line through points, n steps between each two */
const curve = (P, n) => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } out.push(P[P.length - 1]); return out; };
function snake(o) { const { a, b, w = 60, w2 = 5, seed = 1, bends = 5, alpha = 1, thin = 1, halo = 120 } = o, rnd = dice(seed), d = sub(b, a), len = Math.hypot(...d); if (len < 30 || thin <= .02) return; const s = sideOf(d, CAM), sway = o.sway ?? len * .17, at = (t, x) => [a[0] + d[0] * t + s[0] * x, a[1] + d[1] * t + s[1] * x, a[2] + d[2] * t + s[2] * x];
  /* wide bends: it crosses over nearly level and drops down on the outside. They get smaller toward the thin end */
  let way = o.way || (rnd() < .5 ? 1 : -1); const P = [[-.02, way * sway * .3], [.05, way * sway * .22]], tops = []; for (let i = 0; i < bends; i++) { const t = .1 + .78 * (i + .05 + .45 * rnd()) / bends, x = sway * (1.05 - .8 * t) * (.45 + .75 * rnd()); way = -way; P.push([t, way * x], [t + .4 / bends * (.8 + .3 * rnd()), way * x * (.65 + .4 * rnd())]); tops.push([t, way, x]); } P.push([.95, -way * sway * .07], [1, 0]);
  /* then kinks: the bends are made of short straight pieces, never a smooth ribbon */
  const C = curve(P, 4), m = C.length - 1, kink = Math.min(1, len / 900) * (6 + sway * .075); for (let i = 1; i < m; i++) { const q = (i % 2 ? 1 : -1) * (.35 + .65 * rnd()), big = rnd() < .2 ? 1.7 : 1; C[i][0] += q * big * kink / len * .8; C[i][1] += q * big * kink * (rnd() < .5 ? .7 : -.5); } const fat = t => (w2 + (w - w2) * (1 - t) ** 1.25) * thin * V.fat, pts = C.map(([t, x], i) => { const f = fat(clamp(t, 0, 1)), tip = i === m ? 0 : 1, nub = () => .78 + .3 * rnd() + (rnd() < .22 ? .45 : 0); return [at(t, x), f * nub() * .5 * tip, f * nub() * .5 * tip]; }), wide = k => pts.map(([p, l, r], i) => [p, l + k * Math.min(1, l / 6 + .25), r + k * Math.min(1, r / 6 + .25)]);
  for (let i = 0; i <= m; i += 3) { const f = fat(clamp(C[i][0], 0, 1)); spots(...pts[i][0], halo * V.halo * (.45 + .55 * f / w), .42 * alpha, .25); }
  strip(wide(13 * thin), lists[1], 3, 0, alpha); strip(wide(6 * thin), lists[2], 1, 0, alpha); strip(pts, lists[3], 2, 1, alpha);
  /* loose strands floating outside the bends, and thin ones that drop from a bend to a lower one */
  for (const [t, side, x] of tops) { if (rnd() < .25) continue; const f = fat(t), x2 = side * (x + f * .8 + 26 + 30 * rnd()), l = .5 / bends, q = [[t - l * .5, x2 * .72], [t - l * .3, x2], [t + l * .1, x2 * .93], [t + l * .35, x2 * 1.08], [t + l * .9, x2 * .8]].map(([u, v], i) => [at(u, v + (rnd() - .5) * 12), [0, 3.4, 1.6, 3, 0][i] * thin, [0, 3.4, 1.6, 3, 0][i] * thin]); stroke(q, CAM, .3, alpha); }
  for (let i = 0; i + 1 < tops.length; i += 2) { const [t, side, x] = tops[i], [t2, , x3] = tops[i + 1]; bolt({ a: at(t + .3 / bends, side * x * .7), b: at(Math.min(.97, t2 + .5 / bends), side * x3 * .3), w: 5 * thin, sway: 15, knots: 7, twin: 0, barbs: 2, seed: seed + i, heat: .3, alpha, glow: .5, halo: 34 }); } }
/* a strip with its own two edges, for wide shapes with many points */
function strip(P, L, kind, heat, alpha, face = CAM) { const m = P.length, S = []; for (let i = 0; i + 1 < m; i++) S.push(sideOf(sub(P[i + 1][0], P[i][0]), face)); const c = (i, s) => { const [p, l, r] = P[i], a = S[Math.max(0, i - 1)], b = S[Math.min(m - 2, i)], q = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], n = Math.hypot(...q) || 1, e = s > 0 ? l : -r; put(L, p[0] + q[0] / n * e, p[1] + q[1] / n * e, p[2] + q[2] / n * e, e, l, r, kind, heat, alpha); }; for (let i = 0; i + 1 < m; i++) { c(i, 1); c(i, -1); c(i + 1, 1); c(i, -1); c(i + 1, -1); c(i + 1, 1); } }
/* lit: 0 to 1, light from below, for clouds near the bolt */
function smoke(x, y, z, size, seed, k = 0, alpha = 1, lit = 0) { if (k >= 1 || alpha <= 0) return; const L = lists[0], f = seed % 2 < 1 ? 1 : -1; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const h = (b + .72) * size, n = L.n; put(L, x + a * size * f, y + CUP[1] * h, z + CUP[2] * h, a, b, lit, 4, k, alpha); if (L.n > n) L.a[n * SIZE + 9] = seed % 97; } }
/* a glowing line running all the way round, flat over the street: white in the middle, light blue beside it. w: half its width, glow: how far the light reaches, die: 0 whole, 1 gone (it breaks into pieces) */
function hoop(x, y, z, r, w, glow, seed = 1, die = 0, alpha = 1) { if (r < 8 || die >= 1) return; const N = 84, L = [], G = [], wave = (a, k) => Math.sin(a * 3 + seed + k) * .5 + Math.sin(a * 7 + seed * 2.3 - k) * .3 + Math.sin(a * 13 + seed * 1.7) * .2; for (let i = 0; i <= N; i++) { const a = (i % N) / N * 6.2832, c = clamp(1.2 - die * (1.35 + .9 * wave(a, 9)), 0, 1), q = r * (1 + .018 * wave(a, 2)), p = [x + Math.cos(a) * q, y + Math.sin(a) * q, z], k = w * V.fat * (1 + .55 * wave(a, 5)) * c; L.push([p, k, k]); G.push([p, glow * c + .01, glow * c + .01]); }
  strip(G, lists[1], 5, 1, alpha, SKY); stroke(L, SKY, 1, alpha, true); }
function bolt(o) { const { a, b, seed = 1, flat = false, loop = false, grow = 1, die = 0, heat = 0, alpha = 1, twin = 2, barbs = 2, glow = 1 } = o; if (die >= 1 || alpha <= 0 || grow <= 0) return;
  const at = o.at || (t => mix3(a, b, t)), rnd = dice(seed), n = flat ? SKY : CAM, w = (o.w ?? 14) * V.fat; let len = 0; { let p = at(0); for (let i = 1; i <= 8; i++) { const q = at(i / 8); len += Math.hypot(...sub(q, p)); p = q; } } if (len < 4) return;
  const N = o.knots || Math.round(clamp(len / 75, 3, 12)), sway = o.sway ?? len * .09, cut = t => { const g0 = grow >= 1 ? 1 : clamp((grow - t) / .14, 0, 1), k = die <= 0 ? 1 : clamp(1.25 - die * (1 + 1.3 * Math.abs(Math.sin(t * 23 + seed * 7)))  - die * .25, 0, 1); return g0 * k; };
  const side = t => sideOf(sub(at(Math.min(1, t + .02)), at(Math.max(0, t - .02))), n), off = (t, d) => { const p = at(t), s = side(t); return [p[0] + s[0] * d, p[1] + s[1] * d, p[2] + s[2] * d]; };
  /* the corners. Mostly left, right, left, but sometimes twice the same way. Every fat corner has a thin one next to it */
  const K = []; let way = rnd() < .5 ? 1 : -1, fat = rnd() < .5; for (let i = 0; i <= N; i++) { const end = !loop && (i === 0 || i === N), t = end ? i / N : clamp((i + (rnd() - .5) * .75) / N, 0, 1), d = end ? 0 : way * sway * (.3 + .7 * rnd()), big = fat ? .65 + .35 * rnd() : .1 + .2 * rnd(); K.push({ t, d, w: end ? 0 : w * big }); way = rnd() < .8 ? -way : way; fat = !fat; } if (loop) K[N] = { ...K[0], t: K[0].t + 1 };
  const lean = way * .22, pts = [], add = (list, t, d, l, r) => { const c = cut(loop ? ((t % 1) + 1) % 1 : t); list.push([off(t, d), l * c, r * c]); };
  for (let i = 0; i <= N; i++) { const k = K[i], q = K[i + 1]; add(pts, k.t, k.d, k.w * (1 + lean), k.w * (1 - lean)); if (q) { const m = .35 + .3 * rnd(), wm = (k.w * (1 - m) + q.w * m) * .72, u = m, bow = (rnd() - .5) * sway * .16; add(pts, k.t + (q.t - k.t) * u, k.d + (q.d - k.d) * u + bow, wm, wm); } } // between two corners the stroke is a little hollow, like a blade
  stroke(pts, n, heat, alpha, loop);
  /* the second strands: they leave at one corner, swing out to the other side and come back further on */
  for (let j = 0; j < twin; j++) { const far = 2 + (rnd() * 2 | 0), i = Math.min(N - 1, Math.floor((j + rnd() * .8) / twin * (N - 1))), e = Math.min(N, i + far); if (e - i < 2) continue; const A = K[i], B = K[e]; let mean = 0; for (let q = i + 1; q < e; q++) mean += K[q].d / (e - i - 1); const out = (mean > (A.d + B.d) / 2 ? -1 : 1) * sway * (.55 + .75 * rnd()), t2 = [], w2 = w * (.16 + .2 * rnd()), M = 5, sharp = rnd() < .5;
    for (let q = 0; q <= M; q++) { const k = q / M, arch = sharp ? 1 - Math.abs(k - .45) / .55 : Math.sin(k * Math.PI), jit = q && q < M ? (rnd() - .5) * sway * .25 : 0; add(t2, A.t + (B.t - A.t) * k, A.d + (B.d - A.d) * k + out * Math.max(0, arch) + jit, w2 * Math.sin(k * Math.PI) * (.6 + .8 * rnd()), w2 * Math.sin(k * Math.PI)); } stroke(t2, n, heat, alpha); }
  /* loose points off the outer corners */
  for (let j = 0; j < barbs; j++) { const i = 1 + Math.floor(rnd() * (N - 1)), k = K[i], s = Math.sign(k.d || 1), l = sway * (.6 + rnd()), fwd = (rnd() - .15) * 1.1 / N, b2 = []; for (const [q, ww] of [[0, .3], [.45, .22], [1, 0]]) add(b2, clamp(k.t + fwd * q, loop ? -1 : 0, loop ? 2 : 1), k.d + s * l * q + (q === .45 ? s * l * .12 : 0), w * ww, w * ww); stroke(b2, n, heat, alpha); }
  /* the glow follows the stroke as a row of soft spots */
  if (glow > 0) { const r = (o.halo ?? w * 3.2 + 14) * V.halo, m = clamp(Math.ceil(len / (r * .7)), 2, 26); for (let i = 0; i <= m; i++) { const t = i / m, c = cut(t); if (c <= 0) continue; let q = 0; while (q < N - 1 && K[q + 1].t < t) q++; const A = K[q], B = K[q + 1], p = off(t, A.d + (B.d - A.d) * clamp((t - A.t) / Math.max(.001, B.t - A.t), 0, 1)); spots(p[0], p[1], p[2], r * (.6 + .4 * c), .3 * glow * alpha * c, heat, flat); } } }
const beat = (rate, i = 0) => Math.floor(env.NOW * rate + i * .37) + i * 57;
/* once a picture, after everybody asked */
function bolting(items) { dye(); for (const { colors, lists, all, g, U, model } of batches.values()) { const a = all.array; let n = 0; for (const L of lists) { a.set(L.a.subarray(0, L.n * SIZE), n * SIZE); n += L.n; L.n = 0; } g.setDrawRange(0, n); if (!n) continue;
  for (const k in DYES) U[UNIFORM[k]].value.fromArray(hex(colors[k] || V[DYES[k]])); all.clearUpdateRanges(); all.addUpdateRange(0, n * SIZE); all.needsUpdate = true; items.push({ model, x: 0, y: 0, z: 0 }); } }
return { bolt, snake, smoke, hoop, spots, beat, dye, bolting }; };
