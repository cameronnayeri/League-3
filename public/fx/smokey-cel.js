'use strict';
/* smokey in style 2: flat fire eaten by round holes, glossy oil in three tones, smoke as one drawn ribbon. What is not in here is drawn the current way.
   How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md. Oil and fire on the street are smokeStreet() in fx/smokey.js, here is only their pattern */
(window.Restyle ||= {})['smokey-cel'] = D => {
const { env, play, use, TAU, clamp, mix, out, pop, leave, held, dice, spot, turned, behind, shard, slivers, flat, leaf, line, kite, arc, CARD, GROUND, STAND, UP, DISC } = D;
const FIRE = D.palette('smokey', { DEEP: '#e63a16', LIT: '#ff9f2c', CORE: '#fff0b6', GHOST: '#43131a' });
const SOOT = D.palette('smokey blast', { DEEP: '#4a2629', LIT: '#74302a', CORE: '#a83c22', GHOST: '#2c171d' });
const OIL = D.palette('smokey oil', { DEEP: '#1d2947', LIT: '#5f7bab', CORE: '#d3e2f6', GHOST: '#10162b', MID: '#2f4270', DARK: '#141c34' });
const SMOKE = D.palette('smokey smoke', { DEEP: '#76808c', LIT: '#b4bec8', CORE: '#eef2f5', GHOST: '#4a525c' });

/* a field of drawn flames, one row in front of the other, each fat low down with one tip and a bend like an S. They grow, let go and come back elsewhere, on dark burning ground. A new drawing 16 times a second */
const PATTERN = `
vec4 fireAt(vec2 w, float edge, float big, float heat) { float T = floor(uTime * 16.0) / 16.0, calm = soft(w / 150.0 + vec2(0.0, -T * 0.25)), rim = big * (1.0 - smoothstep(20.0, 90.0, edge));
  vec3 c = mix(uF[0], uF[1], 0.34 * step(0.52, soft(w / vec2(52.0, 30.0) - vec2(0.0, T * 0.8)))); float full = 0.0; if (heat > 0.25) c = uF[1]; if (heat > 0.6) c = uF[2]; if (heat > 0.86) c = uF[3];
  float r0 = floor(w.y / 36.0);
  for (int j = 0; j < 4; j++) { float row = r0 - float(j), off = h2(vec2(row, 3.0)), c0 = floor(w.x / 62.0 - off);
    for (int i = -1; i < 2; i++) { vec2 k = vec2(c0 + float(i), row); float a = h2(k), f = T * (1.5 + 0.6 * a) + a * 9.0, n = mod(floor(f), 53.0), u = fract(f), b = h2(k + vec2(n, n * 3.0)); if (b < 0.4 - 0.32 * rim - 0.3 * calm - heat * 0.4) continue;
      float tall = (52.0 + 78.0 * h2(k + vec2(n * 2.0, 7.0))) * pow(sin(3.14159 * (0.12 + 0.86 * u)), 0.7) * (1.0 + 0.3 * heat), y = (w.y - (row + 0.6 * h2(k + 5.0)) * 36.0 - 30.0 * u * u) / tall; if (y < 0.0 || y > 1.0) continue;
      float side = b > 0.7 ? 1.0 : -1.0, x = w.x - (k.x + off + 0.5 + 0.5 * (a - 0.5)) * 62.0 - side * tall * 0.15 * sin(y * 3.8 + 0.4), half1 = (15.0 + 13.0 * a) * (1.0 - 0.35 * u) * (1.0 + 0.5 * heat), v = half1 * (y < 0.22 ? sqrt(y / 0.22) : pow((1.0 - y) / 0.78, 1.2)) - abs(x); if (v <= 0.0) continue;
      full = 1.0; c = uF[1]; if (v > half1 * (0.26 + 0.3 * u - 0.2 * heat)) c = uF[2]; if (v > half1 * (0.56 + 0.5 * u - 0.3 * heat) && y > 0.07) c = uF[3]; } }
  return vec4(c, clamp(soft(w / 40.0) * 0.55 + 0.4 * full, 0.0, 1.0)); }
vec3 oilAt(vec2 w) { float T = uTime * 0.22; vec2 q = w / vec2(230.0, 92.0); q += 0.35 * vec2(soft(q * 1.3 + T), soft(q * 1.1 - T + 9.0)); float n = soft(q * 1.6 + vec2(T, 0.0)), m = soft(q * 1.6 + vec2(T, 0.13));
  vec3 c = uO[0]; if (n > 0.52) c = uO[1]; if (n > 0.8 && m > 0.6) c = uO[2]; if (n > 0.89) c = uO[3]; return c; }`;
const F0 = D.PALETTE[FIRE], O0 = D.PALETTE[OIL];
const S = env.smokeStreet('Smokey: street, style 2', PATTERN, [F0.GHOST, F0.DEEP, F0.LIT, F0.CORE], ['#17203a', '#273658', '#5f7bab', '#cfdff4']);
S.load(); // asked for as soon as he is seen, so it is there before his first oil
let things = []; // models to show in this picture, without an ink line
const model = (name, o) => { const m = window.W3 && window.W3.model(name); if (m) things.push({ model: m, ...o }); };

/* ---------- pieces ---------- */
/* one tongue of flame from x, y on: fat low down, bent like an S, one sharp tip */
const tongue = (x, y, h, w, bend, lean = 0) => line(f => [x + lean * h * f + bend * h * .3 * Math.sin(f * 3.6), y + h * f], f => w * leaf(f, .24) * (f < .02 ? .3 : 1), 8);
/* short flames that lick up inside a circle and lie under everybody. at(a, r): false where it does not burn yet */
const licks = (q, r, n, H, left, at) => D.under(() => { const t = held(env.NOW, 16) / 16; for (let i = 0; i < n; i++) { const per = .46 + (i % 5) * .06, f = t / per + i * .618, u = f % 1, g = dice(q.seed + i * 3.17 + Math.floor(f) % 97 * 7.7), a = g(0, TAU), m = r * Math.sqrt(g(.05, .86)), big = i % 3 ? g(.55, .85) : g(1, 1.35), h = H * big * Math.sin(Math.PI * (.12 + .86 * u)) ** .7 * left; if (h < 7 || (at && !at(a, m))) continue;
  flat(D.K.top, [q.ix + Math.cos(a) * m, q.iy + Math.sin(a) * m, 5], CARD, tongue(0, 9 * u * big, h, H * .2 * big * (1 - .45 * u), i % 2 ? 1 : -1, g(-.16, .16)), { lead: .1, heat: u < .55 ? 1 : .4 }); } });
/* ---------- the drawings. Every ability has a leading shape of its own, drawn by hand as brush strokes: [x, y, half as thick] in the middle of each, in units, y up. Strokes that touch melt into one shape, and what they go round is a real hole.
   hot: 0 only the deep color, 1 with a light middle, 2 with a white one ---------- */
const curve = (P, n = 5) => { const L = [], g = (i, j) => P[clamp(i, 0, P.length - 1)][j]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n + (i === P.length - 2); k++) { const t = k / n; L.push([0, 1, 2].map(j => { const a = g(i - 1, j), b = g(i, j), c = g(i + 1, j), d = g(i + 2, j), v = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); return j === 2 ? Math.max(0, v) : v; })); } return L; };
/* sx, sy: its size. up: how far it has grown, 0 to 1. thin: how much of it is eaten, each stroke at its own pace. lean: pushed over toward the top. jit: a slightly other drawing for every seed */
function drawn(B, C, b, strokes, { L = 2, sx = 1, sy = 1, up = 1, thin = 0, lean = 0, jit = 0, seed = 1, heat = 1, colors = null } = {}) { const g = dice(seed), c = colors || [D.C.DEEP, D.C.LIT, D.C.CORE];
  for (const { p, hot: h = 0 } of strokes) { const own = clamp(1 - thin * g(.9, 1.7), 0, 1) ** .8, wx = g(-jit, jit), wy = g(-jit, jit), tall = g(.92, 1.08); if (own <= .02) continue;
    const P = curve(p).map(([x, y, w]) => { const f = clamp(y / 120, 0, 1), Y = y * sy * up * (1 + f * (tall - 1)) + wy * f + thin * 34 * f; return [(x * (.45 + .55 * up) + wx * f) * sx + lean * Y, Y, w * own * Math.min(1, .4 + .6 * up)]; });
    /* the light lies on one side of a stroke, never in its middle, or it looks like a neon tube. The white part is only low down, where it is hottest */
    const n = P.length - 1, way = p[p.length - 1][0] < p[0][0] ? 1 : -1; for (const [k, near, far, end, col] of [[0, 1, 1, 1, c[0]], [1, .74, .12, .86, c[1]], [2, .5, -.12, .5, c[2]]]) { if (k > h * heat + .01) break; const Q = P.map((q, i) => { const f = i / n, w = k ? q[2] * Math.min(1, (end - f) / (end * .45)) * Math.min(1, .35 + f * 4) : q[2]; return w <= .05 && k ? null : [q[0], q[1], w * (way > 0 ? far : near), w * (way > 0 ? near : far)]; }).filter(Boolean); if (Q.length < 2) continue; B.strip(L + k, C, b, Q, col); if (!k) for (const e of [P[0], P[n]]) if (e[2] > 2.5) B.round(L, spot(C, b, e[0], e[1]), b, e[2], col); } } }
/* a flat torn flake: one long side, one with a step in it */
const flake = r => [[-r, 0, r * .08, r * .2], [-r * .45, 0, r * .55, r * .5], [r * .05, 0, r * .72, r * .34], [r * .1, 0, r * .4, r * .36], [r, r * .12, 0, 0]];
/* a heap of smoke: big and small lumps on one side, back to front. The light sits low in the middle (sun), so every lump has a bright flank toward it and the gaps glow. lumps: [x, y, size, 1 for a darker one behind]. t: seconds, each lump goes by itself */
function heap(B, C, b, lumps, { L = 1, s = 1, up = 1, t = 0, from = .16, to = .5, lean = 0, sun = [0, 10], colors, seed = 1 } = {}) { const [back, face, lit, core] = colors, g = dice(seed); lumps.forEach(([x0, y0, r, far], i) => { const z = leave(t, from + (i * 37 % 100) / 900, to + (i * 53 % 100) / 1000), R = r * s * (.4 + .6 * up) * (1 - z), x = (x0 + lean * y0) * s * (.35 + .65 * up), y = y0 * s * (.25 + .75 * up) + 24 * z; if (R < 1.5) { g(); g(); return; }
  const dx = x - sun[0] * s, dy = y - sun[1] * s, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, near = clamp(1.25 - d / (150 * s), 0, 1), a1 = g(0, TAU), a2 = a1 + g(1.6, 2.6), put = (ox, oy, m, c) => B.round(L, spot(C, b, x + ox * R, y + oy * R), b, R * m, c); const own = far ? back : face;
  put(Math.cos(a1) * .55, Math.sin(a1) * .55, .56, own); put(Math.cos(a2) * .62, Math.sin(a2) * .62, .46, own); put(0, 0, 1, own); if (near > .05) { put(-ux * .06, -uy * .06, .9, lit); if (near > .45) put(-ux * .14, -uy * .14, .8, core); const o = .2 + .2 * near; put(ux * o, uy * o, .82, own); } put(ux * .42 - .16, uy * .3 + .3, .3, far ? own : mixed(own, lit)); }); }
const mixed = (a, b) => D.blend(a, b, .28);
/* the pieces everybody can be recognised by */
const HORNS = [{ hot: 2, p: [[-10, 4, 27], [-46, 24, 30], [-66, 66, 19], [-46, 112, 12], [-72, 166, 0]] }, { hot: 2, p: [[10, 4, 27], [48, 26, 27], [62, 78, 21], [42, 128, 23], [58, 176, 12], [96, 218, 0]] }, { hot: 1, p: [[-60, 68, 17], [-20, 92, 8], [14, 84, 7], [58, 84, 19]] }, { hot: 1, p: [[-8, 8, 22], [4, 36, 10], [-12, 62, 7], [-24, 92, 12]] }, { p: [[44, 124, 17], [14, 142, 9], [2, 184, 0]] }];
const EYE = [{ hot: 2, p: [[0, 2, 15], [-19, 20, 15], [-13, 48, 10], [12, 88, 0]] }, { hot: 1, p: [[0, 2, 14], [18, 18, 13], [13, 42, 9], [-8, 56, 9]] }, { p: [[14, 34, 10], [27, 50, 5], [28, 70, 0]] }];
/* the cigarette's blast: one big calm bulge that leans the way it flew, a small torn one behind it on a thin neck, and crooked legs along the street */
const BLAST = [[-184, -10], [-112, 12], [-118, 34, 1], [-104, 62, 1], [-78, 66, 1], [-56, 54], [-34, 92], [-46, 132, 1], [-22, 184, 1], [34, 216, 1], [92, 194, 1], [118, 146, 1], [104, 104], [138, 104, 1], [158, 74, 1], [146, 42, 1], [120, 30], [150, 12], [214, -14], [122, -16], [78, -22], [96, -48], [66, -88], [44, -30], [-8, -36, 1], [-52, -20], [-96, -26]];
/* its light: a forked web in the gaps, never on the edge */
const WEB = [[-96, 2], [-48, 18], [-58, 40], [-34, 34], [-22, 74], [-30, 118], [-4, 80], [14, 62, 1], [46, 74, 1], [80, 118], [100, 164], [98, 92], [84, 58, 1], [112, 62], [138, 78], [122, 34], [84, 14], [130, 2], [60, -10, 1], [0, -18, 1], [-44, -8]];
const WEB2 = [[-42, 4], [-14, 28], [-14, 60], [8, 38, 1], [40, 42, 1], [70, 74], [68, 34], [54, 10, 1], [8, -8, 1]];
/* the calm sides that turn away from the light */
const SHADE = [[-34, 130, 1], [-16, 176, 1], [34, 206, 1], [84, 188, 1], [66, 190, 1], [22, 180, 1], [-8, 140, 1], [-14, 112]], SHADE2 = [[-108, 34, 1], [-96, 56, 1], [-76, 58, 1], [-90, 44, 1], [-96, 22]];
const LEAF = [[20, 118], [34, 150, 1], [70, 164, 1], [82, 146], [56, 138, 1]];
/* the can bursts: a tall spear of oil with steps in its sides, in a cup of thick petals */
const SPEAR = [[-34, 0], [-36, 60, 1], [-28, 98], [-20, 88], [-15, 146, 1], [6, 224], [16, 160, 1], [24, 112], [31, 120], [36, 64, 1], [32, 0]];
const STRAND = [[-22, 0], [-26, 22, 1], [-20, 40], [-10, 34], [-15, 70, 1], [-2, 124], [2, 76, 1], [-3, 46], [10, 56], [8, 26, 1], [22, 0]];
const CUP = [[-122, 74], [-86, 62], [-52, 74, 1], [-30, 46], [16, 62], [52, 104, 1], [82, 112, 1], [104, 84], [92, 28, 1], [56, -8, 1], [0, -18, 1], [-62, -10, 1], [-98, 24, 1]];
const CUP2 = [[-104, 18], [-72, 15], [-46, 20, 1], [-26, 8], [14, 14], [44, 22, 1], [72, 18, 1], [98, 24], [82, 2, 1], [48, -10, 1], [0, -16, 1], [-54, -10, 1], [-84, 2, 1]];
const CUPS = [[-104, 58], [-62, 44, 1], [-24, 38], [-6, 12, 1], [30, -12], [0, -16, 1], [-58, -9, 1], [-90, 20, 1]];
/* oil flung out of the can as he turns, seen from above: three limbs, none like the other, with webs of oil between them. x: the way round, 0 to 3 limbs, y: how far out */
const ARMS = [];
{ const limb = (a, far, w, fork) => [[a - .5, .2, 1], [a - w * 1.5, .3, 1], [a - w * .6, far * .62, 1], [a - w * .9, far * .84, 1], [a - w * .5, far], [a - w * .05, far * .86], [a + w * .5, far * (1 - fork), 1], [a + w * .75, far * (1.04 - fork)], [a + w * .5, far * .66, 1], [a + w * 1.2, .36, 1]]; for (const [r, f, w, k] of [[0, .98, .27, .06], [2.2, .72, .3, .14], [4.1, .87, .22, .3]]) for (const [a, d, h] of limb(r, f, w, k)) ARMS.push([Math.cos(a) * d, Math.sin(a) * d, h]); }
/* one hop of the fire: a hoop from here to there, thick where it lands, with two tips on its back */
const hoop = (d, h) => [{ hot: 2, p: [[0, 0, 8], [d * .14, h * .62, 14], [d * .48, h, 19], [d * .84, h * .66, 24], [d, 0, 25]] }, { p: [[d * .3, h * .88, 14], [d * .2, h * 1.26, 8], [d * .02, h * 1.46, 0]] }, { hot: 1, p: [[d * .66, h * .94, 17], [d * .58, h * 1.42, 11], [d * .34, h * 1.86, 0]] }];
/* yours or theirs, just outside the edge */
const team = (q, r, a = 1) => { for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + .2; D.K.low.strip(2, [q.ix, q.iy, 5], GROUND, Array.from({ length: 11 }, (_, j) => { const c = b + j / 10 * .82; return [Math.cos(c) * (r + 7), Math.sin(c) * (r + 7), 2.6, 2.6]; }), q.team ? '#ff4438' : '#4d7dff', a); } };
const under = f => (q, t, k) => D.under(() => f(q, t, k));

const CUPS_ = D.shape(CUPS), ARMS_ = D.shape(ARMS);
const [BLAST_, WEB_, WEB2_, SHADE_, SHADE2_, LEAF_] = [BLAST, WEB, WEB2, SHADE, SHADE2, LEAF].map(P => D.shape(P));

/* ---------- what happens once ---------- */
/* the cigarette lands: a lopsided heap of burning smoke rolls forward out of it, light in its gaps and spikes along the street */
const burst = under((q, t) => { const B = D.K.top, p = pop(t), A = q.area, k = A / 160, flip = q.dx < -.02 ? -1 : 1, b = { u: CARD.u.map(v => v * flip), v: CARD.v }, C = [q.x, q.y - 8, 5], z = leave(t, .2, .72), cool = clamp((t - .055) / .13, 0, 1), F = D.PALETTE[FIRE], lean = .04 + .2 * Math.abs(q.dx); behind([q.x, q.y, 40], A * 1.7, .9 * Math.max(0, 1 - t / .3));
  D.K.street.put(4, [q.x, q.y, 6], GROUND, A * (.35 + .65 * p), A * (.35 + .65 * p), q.seed, Math.min(1, t / .45), { heat: 1.3 });
  /* it swells a little while it stands, the smoke goes on the way it flew and tears into odd pieces */
  const at = (m, o = 0) => ({ bend: ([x, y]) => { const u = Math.max(0, y), f = Math.min(1, u / 60); return [(x * m + lean * u) * (.35 + .65 * p) + (o + 30 * z) * f, y * m * (.3 + .7 * p) + 34 * z * f]; }, s: k * (1.02 + .1 * out(t / .4)) });
  if (cool < 1 && t < .1) { B.fill(1, C, b, BLAST_, F.LIT, 1, at(1)); B.fill(2, C, b, BLAST_, F.CORE, 1, at(.74 - .3 * cool)); slivers(q, [q.x, q.y, 30], turned(b, .9), t, 7, .9, 1500, 5.5); return; }
  use(SOOT); D.K.flame.fill(C, b, BLAST_, q.seed, .02 + .78 * z, { heat: 1.15 - z, hot: [10, 10], size: 210, where: at(1) }); use(FIRE);
  /* what is left of the fire sits only in the cracks, and gets thinner */
  const w = clamp(1 - (t - .1) / .3, 0, 1); if (z < .08) for (const S0 of [SHADE_, SHADE2_]) B.fill(1, C, b, S0, '#35191f', 1, at(1)); if (w > .08) { B.fill(2, C, b, WEB_, F.DEEP, 1, at(1)); B.fill(3, C, b, WEB_, F.LIT, 1, at(.55 + .37 * w)); B.fill(4, C, b, WEB2_, F.CORE, w > .35 ? 1 : 0, at(w)); }
  slivers(q, [q.x, q.y, 30], turned(b, .9), t, 7, .9, 1500, 5.5); });
/* oil catches: the fire runs to the rim and stands up there as a crown with arched windows, uneven, open in the middle where people stand */
const catches = under((q, t) => { const A = q.area, g = dice(q.seed), p = pop(t - .05), z = leave(t, .2, .52), N = 9, r = A * .9 * (.35 + .65 * out(t / .1)), C = [q.x, q.y, 5]; behind([q.x, q.y, 30], A * 1.6, .8 * Math.max(0, 1 - t / .35)); D.K.street.put(4, [q.x, q.y, 6], GROUND, A * (.3 + .7 * out(t / .12)), A * (.3 + .7 * out(t / .12)), q.seed, Math.min(1, t / .42), { heat: 1.4 });
  const posts = Array.from({ length: N }, (_, i) => ({ a: i / N * TAU + g(-.16, .16), h: (i % 3 ? i % 3 > 1 ? g(38, 52) : g(74, 96) : g(130, 168)) * A / 190, w: g(17, 27) * A / 190, bend: g(-.3, .3) })), at = (a, h) => [Math.cos(a) * r, Math.sin(a) * r * UP[1] + h * UP[2]], out2 = [];
  posts.forEach((o, i) => { const n = posts[(i + 1) % N], da = n.a - o.a + (i === N - 1 ? TAU : 0), a = o.a, lo = Math.min(o.h, n.h) * .62, foot = at(a, 0), tip = at(a + o.bend * .3, o.h * 1.45 * p), mid = at(a, o.h * .55 * p); out2.push({ hot: 2, p: [[foot[0], foot[1] - 4, .1], [foot[0], foot[1] + 5, o.w * 1.2], [...mid, o.w * .95], [...tip, 0]] });
    out2.push({ hot: 1, p: [[...at(a, o.h * .42 * p), o.w * .9], [...at(a + da * .5, lo * p), 11 * A / 190], [...at(a + da, n.h * .42 * p), n.w * .9]] }); });
  drawn(D.K.top, C, CARD, out2, { L: 2, thin: z, seed: q.seed, colors: null }); });
/* the can bursts: the spear shoots up at once, stands, holes open in it and it is eaten down to one crooked strand while the cup sinks. Each in one flat color */
const splash = under((q, t) => { const A = q.area, p = pop(t, .05), k = A / 190, C = [q.x, q.y + 6, 5], F = D.PALETTE[OIL], z = leave(t, .2, .5), sink = leave(t, .16, .44), grow = .3 + .7 * p;
  for (const [r, w, a0, d] of [[.94, 11, .4, 0], [.66, 9, 2.6, .03]]) { const e = out((t - d) / .16), h = 1 - leave(t, .12, .42); if (t > d && h > 0) for (let i = 0; i < 3; i++) D.K.low.strip(3, [q.x, q.y, 6], GROUND, arc(0, 0, A * r * (.4 + .6 * e), a0 + i * 2.1, a0 + i * 2.1 + [1.5, .9, 1.2][i] * h, w * h * [1, .6, .8][i], .5), F.LIT); }
  if (z < 1) D.K.flame.fill(C, CARD, D.shape(D.morph(SPEAR, STRAND, z)), q.seed, .02 + .62 * z, { heat: 1.1, hot: [0, 60], size: 260, where: { x: -16 * k, sx: k * (1.25 - .25 * p) * 1.9, sy: k * p * 1.2 } }); if (sink >= 1) return;
  const cup = D.morph(CUP, CUP2, sink); D.K.top.fill(2, C, CARD, D.shape(cup), F.LIT, 1, { sx: k * grow * 1.4, sy: k * grow * 1.25 * (1 - .5 * sink) }); D.K.top.fill(3, C, CARD, CUPS_, F.MID, 1, { sx: k * grow * 1.4, sy: k * grow * 1.25 * (1 - .75 * sink) }); });
/* the lighter: one flame with an eye in it, and a kick of sparks off the wheel */
const lighter = (q, t) => { const p = pop(t), z = leave(t, .13, .34), g = dice(q.seed); behind(q.C, 95, .9 * (1 - t / .36)); drawn(D.K.top, q.C, CARD, EYE, { L: 3, up: p * 1.05, sx: 1.05, sy: 1.05, thin: z, seed: q.seed }); for (let i = 0; i < 7; i++) { const a = 2.7 + g(-.5, .5), d = 16 + g(120, 330) * t, k = t / g(.16, .32); if (k < 1) D.K.top.strip(4, q.C, CARD, kite(Math.cos(a) * d, Math.sin(a) * d - 190 * t * t, a, g(9, 18), 3 * (1 - k * k), .6), i % 2 ? D.C.LIT : D.C.CORE); } };
/* something leaves his fingers: three crumbs that tumble after it, a big one, a middle one and a small one */
const crumb = (B, L, C, b, s, a, c) => B.strip(L, C, turned(b, a), flake(s * 1.35), c);
const flicks = (size, ember) => (q, t) => { const g = dice(q.seed); for (let i = 0; i < 4; i++) { const k = t / (.14 + i * .035), d = 20 + (330 - i * 60) * (1 - Math.exp(-7 * t)) / 7 * size * 1.6, r = [9, 6.5, 4.5, 3.5][i] * size * (1 - k * k); if (k >= 1) continue; const P = spot([q.x + q.dx * 18, q.y + q.dy * 18, 92], q.b, d, g(-13, 13) * size * k); crumb(D.K.top, 3, P, q.b, r, g(0, 6) + t * 16, ember ? D.C.DEEP : D.C.MID); crumb(D.K.top, 4, P, q.b, r * .55, g(0, 6) + t * 16, D.C.LIT); } };
/* ash hits: the lump breaks into big flat flakes that turn as they fly on, over a small grey puff */
const ashHit = (q, t) => { const wide = 1 + .9 * Math.max(0, q.dy) /* away from the camera it opens up, or the body hides it */, p = pop(t), g = dice(q.seed), z = leave(t, .1, .34), C = spot(q.E, q.w, 8, 0), G = D.PALETTE[SMOKE]; behind(C, 95, .8 * Math.max(0, 1 - t / .2));
  heap(D.K.top, C, q.w, [[62, 16, 12, 1], [8, 18, 17, 1], [34, 16, 19], [54, -8, 14], [14, -10, 17]], { L: 1, s: .95, up: p, t, from: .08, to: .3, sun: [0, 0], seed: q.seed, colors: [G.DEEP, '#929daa', D.C.LIT, D.C.CORE] });
  for (const [a, v, r, c] of [[.05, 118, 17, 'LIT'], [-.62, 86, 13, 'DEEP'], [.7, 92, 12, 'DEEP'], [-.2, 74, 8, 'CORE'], [1.15, 62, 8, 'LIT'], [-1.2, 58, 7, 'DEEP']]) { const A = a * wide, d = 14 + v * out(t / .22, 2.2) + 40 * z, m = r * (1 - z) * Math.min(1, .4 + p); if (m > .5) crumb(D.K.top, 4, spot(C, q.w, Math.cos(A) * d, Math.sin(A) * d), CARD, m, a * 3 + 7 * out(t / .3), D.C[c]); } };
/* he takes off with the can: one long lash of oil whips out behind him, in an S, with a drop at its end */
const kick = under((q, t) => { const p = pop(t), z = leave(t, .12, .38), F = D.PALETTE[OIL], col = [F.MID, F.LIT, F.CORE], e = [-196 * p, 24 * p]; const b = q.b; drawn(D.K.top, [q.x, q.y, 34], b, [{ hot: 1, p: [[-8, 6, 5], [-54 * p, 30 * p, 15], [-104 * p, -4, 10], [-152 * p, -16 * p, 6], [...e, 3]] }], { L: 2, thin: z, colors: col }); const P = spot([q.x, q.y, 34], b, e[0] - 40 * z, e[1] - 22 * z); D.K.top.round(2, P, CARD, 13 * (1 - z), col[0]); D.K.top.round(3, spot(P, CARD, -3, 4), CARD, 6 * (1 - z), col[1]); });
/* R turns from oil to fire: he spits it at his feet, and torn pieces race out */
const breath = under((q, t) => { behind([q.x, q.y, 30], 150, .7 * Math.max(0, 1 - t / .25)); for (let i = 0; i < 9; i++) { const g = dice(q.seed + i), k = t / g(.24, .4), a = i / 9 * TAU + g(-.25, .25), d = 26 + g(90, 190) * out(k); if (k < 1) crumb(D.K.top, 3, spot([q.x, q.y, 8], GROUND, Math.cos(a) * d, Math.sin(a) * d), GROUND, g(9, 19) * (1 - k * k), a + t * 5, i % 3 ? D.C.DEEP : D.C.LIT); } });
/* fire runs along the trail: it hops from spot to spot in hoops. It leaves out two spots each time, and starts anew when the next one is far away */
let hop = null, turns = 1; const TRAIL = 45;
const hops = q => { const now = env.NOW; if (!hop || now - hop.t > .4 || now < hop.t || Math.hypot(q.x - hop.x, q.y - hop.y) > 330) { hop = { x: q.x, y: q.y, t: now }; return; } const d = Math.hypot(q.x - hop.x, q.y - hop.y); if (d < 105 + 45 * Math.abs(q.y - hop.y) / d) return; const from = hop, dx = q.x - from.x, X = dx, Y = (q.y - from.y) * UP[1]; hop = { x: q.x, y: q.y, t: now };
  /* its own drawing for each view: sideways a hoop from spot to spot, along the street. The steeper he runs, the more it turns to us, until it is an arch standing right across the trail with both feet on its edges */
  const wide = 2 * TRAIL, steep = clamp(1 - Math.abs(X) / wide, 0, 1), L = Math.max(wide, Math.abs(X)), flip = Math.abs(X) < 40 ? (turns = -turns) : X < 0 ? -1 : 1, x0 = X / 2 - flip * L / 2, tilt = Y * (1 - steep), y0 = Y * steep * .5;
  play({ x: from.x, y: from.y }, .5, under((c, t) => { const p = Math.max(.2, out(t / .1)), z = leave(t, .16, .48), h = (78 + 26 * (c.seed % 1)) * (1 + .2 * steep), b = { u: [flip, 0, 0], v: UP }, C = spot([c.x, c.y - 5, 5], CARD, x0, y0), S = hoop(L, h).map(o => ({ hot: o.hot, p: o.p.map(([x, y, w]) => [x, y + tilt * x / L, w * (1 + .3 * steep)]) })), o = { sx: p, sy: 1, up: p, thin: z, seed: c.seed }, G = D.PALETTE[FIRE].GHOST;
    if (steep > .1) drawn(D.K.top, spot(C, CARD, -9 * flip, 5), b, S, { ...o, L: 1, heat: -1, colors: [G, G, G] }); /* a dark ghost behind it, or it is lost in front of its own fire */
    drawn(D.K.top, C, b, S, { ...o, L: 2 }); }), { color: FIRE }); };

/* ---------- burning people ---------- */
function burns(t, x, y, hot, m) { const s = (t.sz || 1) * (t.kind === 'champ' ? 1 : .7), T = held(env.NOW, 14) / 14, seed = (t.id * 3.7) % 60; m.t = Math.min(1, (m.t || 0) + (env.FDT || 0) * 6);
  D.under(() => {
    /* hot: one flame with two horns holds them, eaten by round holes, so you still see who it is. Eight drawings a second, every few it turns over */
    const n = Math.floor(env.NOW * 8), g = dice(seed + n % 97), side = Math.floor(env.NOW * 1.6 + seed) % 2 ? 1 : -1; if (hot) behind([x, y, 70], 150, .75);
    if (hot) drawn(D.K.top, [x, y - 4, 4], { u: [side, 0, 0], v: UP }, HORNS, { L: 1, sx: 1.02 * s, sy: (1 + .1 * Math.sin(n * 2.1)) * s, up: m.t, jit: 9, seed: seed + n % 97, thin: .12 * (n % 3) });
    /* a small burn: two little flames with an eye, a big one and a small one */
    else for (const [o, k] of [[-1, 1], [1, .68]]) drawn(D.K.top, [x + o * side * 32 * s, y - 6, 4], { u: [o, 0, 0], v: UP }, EYE, { L: 2, sx: k * s, sy: k * s * (1 + .14 * Math.sin(n * 1.9 + o)), up: m.t, jit: 5, seed: seed + n % 97 + o + 2, thin: .1 * (n % 3) }); });
  /* in front only low ones at the feet, and pieces that rise */
  for (let i = 0; i < (hot ? 3 : 1); i++) { const per = .5, f = T / per + i * .37 + .2, u = f % 1, g = dice(seed + 31 + i * 4.3 + Math.floor(f) % 97 * 3.1), h = 36 * s * g(.8, 1.2) * Math.sin(Math.PI * (.14 + .84 * u)); flat(D.K.top, [x, y - 24 * s, 4], CARD, tongue(g(-32, 32) * s, 0, h, 8.5 * s, i % 2 ? 1 : -1), { lead: .1 }); }
  for (let i = 0; i < (hot ? 5 : 2); i++) { const per = .8, f = env.NOW / per + i / (hot ? 5 : 2), u = f % 1, g = dice(seed + 60 + i * 2 + Math.floor(f) % 97 * 3.3); D.K.top.strip(4, [x, y, 20], CARD, kite(g(-46, 46) * s + 14 * Math.sin(u * 5 + i), (20 + 175 * u) * s, 1.57 + g(-.5, .5), 17 * (1 - u * .5), 5 * (1 - u * u), .5), i % 2 ? D.C.LIT : D.C.DEEP); } }

/* ---------- smoke: one ribbon that remembers where the tip was. Wide where it faces us, narrow where it turns over ---------- */
function ribbon(m, p, { life = 1.5, rise = 78, wide = 7.5 } = {}) { const T = env.NOW; (m.way ||= []); if (T < (m.last || 0) - .01 || T - (m.last || 0) > .15) m.way = []; /* a gap: it starts anew, or a straight line runs from there to here */ const l = m.way[m.way.length - 1]; if (!l || T - l[3] > .045) m.way.push([...p, T]); m.last = T; while (m.way.length && T - m.way[0][3] > life) m.way.shift(); if (m.way.length < 3) return;
  /* when he runs, only the last bit of it stays with him and thins out, or it is pulled into a long hair behind him */
  const far = []; for (let i = m.way.length - 1, d = 0, b = p; i >= 0; b = m.way[i--]) { d += Math.hypot(m.way[i][0] - b[0], m.way[i][1] - b[1]); far[i] = clamp((1 - d / 95) * 2.2, 0, 1); }
  const P = m.way.map(([x, y, z, t0], i) => { const a = T - t0, k = a / life, s = 15 * k ** .7, X = x - p[0] + s * Math.sin(t0 * 3.4 + k * 2.4) + 9 * k * Math.sin(t0 * 7), Y = (y - p[1]) * UP[1] + (z - p[2] + rise * out(k, 1.6)) * UP[2], w = wide * Math.sin(Math.PI * Math.min(1, k * .97 + .03)) ** .7 * (.24 + .76 * Math.abs(Math.sin(t0 * 2.9 + 1))); return [X, Y, (w + .5) * far[i], (w * .7 + .5) * far[i]]; }).filter((q, i) => far[i] > 0);
  P.push([0, 0, .8, .8]); const B = D.K.air; B.strip(3, p, CARD, P, D.C.DEEP, .8); B.strip(4, p, CARD, P.map(([x, y, a, b]) => [x + a * .22, y, a * .55, b * .55]), D.C.LIT, .95); }

/* ---------- things that fly ---------- */
/* the ash: a glowing lump that tumbles, and the crumbs it loses, smaller and smaller, never a line */
function ash(q) { const T = held(q.t, 20) / 20; behind(q.C, 58, .75); for (let i = 5; i > 0; i--) { const d = i * 19 + (i > 2 ? 9 : 0); if (d > q.went) continue; const g = dice(q.seed + i), r = [0, 9, 7.5, 5, 4, 2.6][i]; crumb(D.K.top, 3, spot(q.C, q.b, -d, g(-7, 7) * (1 + i * .2)), q.b, r, T * g(8, 20) + i, i % 2 ? D.C.DEEP : D.C.LIT); } crumb(D.K.top, 4, q.C, q.b, 15, T * 15, D.C.DEEP); crumb(D.K.top, 5, q.C, q.b, 10.5, T * 15, D.C.LIT); crumb(D.K.top, 6, spot(q.C, q.b, 2, 1), q.b, 5, T * 15, D.C.CORE); }
/* the cigarette spins end over end, so it leaves a corkscrew: a ribbon of fire and one of smoke that cross and cross again, wide where they turn to us and open further back */
function corkscrew(q, wide) { const n = held(q.t, 24) / 24, len = Math.min(300, q.went + 26), turn = 8.6, sp = n * 30, amp = f => 9 + 36 * f ** .75, side = (f, o) => Math.sin(f * turn - sp + o), thick = (f, o, w) => (.18 + .82 * Math.abs(Math.cos(f * turn - sp + o))) * w * (1 - f) ** .55, way = (o, w, m = 1) => line(f => [12 - f * len, side(f, o) * amp(f)], f => thick(f, o, w) * m, 40); behind(q.C, 125, .8); D.K.low.strip(1, [q.C[0], q.C[1], 5], q.f, kite(20, 0, Math.PI, len * 1.1, wide, .12), D.C.DEEP, .26); const c = { ...D.C };
  use(SMOKE); D.K.top.strip(1, q.C, q.b, way(Math.PI, 14), D.C.DEEP); D.K.top.strip(2, q.C, q.b, way(Math.PI, 14).map(([x, y, w]) => [x, y, w * .1, w * .72]), D.C.LIT); use(FIRE);
  D.K.top.strip(3, q.C, q.b, way(0, 27), c.DEEP); D.K.top.strip(4, q.C, q.b, way(0, 27).slice(1, 33).map(([x, y, w]) => [x, y, w * .74, w * .1]), c.LIT); D.K.top.strip(5, q.C, q.b, way(0, 27).slice(1, 19).map(([x, y, w]) => [x, y, w * .46, -w * .08]), c.CORE); D.K.top.round(5, spot(q.C, q.b, 16, 0), q.b, 11, c.LIT); D.K.top.round(6, spot(q.C, q.b, 18, 0), q.b, 6.5, c.CORE);
  for (let j = 2; j < 7; j++) { const i = Math.floor(q.went / 58) - j, a = j / 7; if (i < 0) break; const d = dice(q.seed + i); crumb(D.K.top, 3, spot([q.x + q.dx * i * 58, q.y + q.dy * i * 58, q.C[2] - 46 * a * a], q.b, 0, d(-40, 40)), q.b, d(5, 9) * (1 - a), d(0, 6) + n * 9, i % 2 ? c.DEEP : c.LIT); } }

/* where the can will land: the whole circle at once, and a fill that is full when it does */
const lands = (q, k) => { const a = Math.min(1, q.t / .08), C = [q.ix, q.iy, 4]; D.K.low.round(0, C, GROUND, q.r, D.C.DEEP, .28 * a); D.K.low.round(1, C, GROUND, q.r * k, D.C.DEEP, .4 * a); team(q, q.r - 5, a); };
const canAt = (z, k) => [z.fx + (z.x - z.fx) * k, z.fy + (z.y - z.fy) * k, 130 * (1 - k) + Math.sin(k * Math.PI) * 190];
const fresh = q => Math.min(1, q.t / .07), gone = q => clamp(1 - q.left / .32, 0, 1);

return {
  basic: {
    loose(u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(.8, 1), { color: FIRE }); },
    hit(u, t) { const d = Math.hypot(t.x - u.x, t.y - u.y) || 1; play({ x: u.x, y: u.y, dx: t.x - u.x, dy: t.y - u.y, far: Math.max(0, d - (t.r || 30) * .3), z: t.kind === 'champ' ? 84 : t.kind === 'building' ? 90 : 60 }, .36, ashHit, { color: FIRE }); } },
  shot: {
    auto(q) { use(FIRE); q.C[2] = 88; ash(q); },
    cig(q, s) { use(FIRE); q.C[2] = 88; model('cigarette', { x: q.C[0], y: q.C[1], z: 88, face: env.faceOf(q.dx, q.dy), roll: env.NOW * 24, scale: 430 }); corkscrew(q, s.w || 0); } },
  show: {
    flick(e, u) { if (e.v === 'flare') play({ x: e.x, y: e.y, C: [e.x + u.fx * 26, e.y + u.fy * 26, 104] }, .36, lighter, { color: FIRE }); else play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(1.35, 1), { color: FIRE }); },
    cigpop(e, u) { play({ x: e.x, y: e.y, dx: e.x - u.x, dy: e.y - u.y, area: e.r }, .75, burst, { color: FIRE }); },
    lob(e, u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(1.6, 0), { color: OIL }); },
    splash(e, u) { play({ x: e.x, y: e.y, area: u.def.kit.wSize }, .5, splash, { color: OIL }); },
    ignite(e) { play({ x: e.x, y: e.y, area: e.r }, .5, catches, { color: FIRE }); },
    spread(e) { hops(e); },
    pour(e, u) { if (!(u.stT > 0)) play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .38, kick, { color: OIL }); },
    breath(e) { play({ x: e.x, y: e.y }, .42, breath, { color: FIRE }); } },
  zone: {
    /* the can in the air: a thick drawn trail along its arc, and where it will land */
    can(q, z) { use(OIL); const k = q.k; model('jerrycan', { x: canAt(z, k)[0], y: canAt(z, k)[1], z: canAt(z, k)[2], face: env.faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 9, scale: 135 }); lands(q, k);
      /* oil glugs out of it: one rope of it, that swells and narrows, and tears into long drops further back */
      const P = canAt(z, k), at = f => { const c = canAt(z, Math.max(0, f)), u = (k - f) * z.d; return [c[0] - P[0], (c[1] - P[1]) * UP[1] + (c[2] - P[2] - 230 * u * u) * UP[2]]; }, long = Math.min(k, .3), fat = f => (9 + 27 * Math.max(0, Math.sin(f * 15 - k * 9)) ** 1.6) * (1 - f) ** .5 * Math.min(1, .5 + f * 4); if (k < .04) return;
      const R0 = line(f => at(k - .02 - f * long), fat, 30), g = dice(q.seed); D.K.air.strip(3, P, CARD, R0, D.C.MID); D.K.air.strip(4, P, CARD, R0.slice(1, 28).map(([x, y, w]) => [x, y, w * .02, w * .68]), D.C.LIT); D.K.air.strip(5, P, CARD, R0.slice(3, 18).map(([x, y, w]) => [x, y, -w * .28, w * .52]).map(v => v[3] + v[2] > 1.2 ? v : [v[0], v[1], 0, 0]), D.C.CORE);
      for (let i = 0; i < 4; i++) { const f = k - .36 - i * .075; if (f < .02) break; const a = at(f), b = at(f + .035), r = [14, 9, 11, 7][i]; D.K.air.strip(3, P, CARD, kite(a[0], a[1] + g(-10, 10), Math.atan2(b[1] - a[1], b[0] - a[0]), r * 3.4, r, .7), i % 2 ? D.C.LIT : D.C.MID); } },
    oil(q, z) { use(OIL); S.puddle(z, z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), gone(q)); team(q, q.r, 1 - gone(q)); model('jerrycan', { x: z.x, y: z.y, z: 12, face: z.x * .01, roll: 1.5708, scale: 135 * clamp(q.left * 4, .01, 1) }); },
    slick(q, z) { S.oil(z.x, z.y, z.r * (1 - (1 - Math.min(1, z.t * 6)) ** 3), gone(q)); },
    /* oil on fire. half: a spot of the trail, which has no ring */
    flame(q, z) { use(FIRE); const g = gone(q), r = z.r * mix(.35, 1, out(q.t / .12)), trail = !!z.half; S.oil(z.x, z.y, z.r, Math.max(g, q.t > .2 ? 1 : 0)); S.fire(z.x, z.y, r, { gone: g, calm: trail ? clamp(1 - (q.t - .4) / .35, 0, 1) : 0, heat: trail ? 0 : 1 - q.t / .22, big: !trail }); licks(q, z.r * .92, trail ? 1 : 11, trail ? 62 : 76, fresh(q) * (1 - g)); if (!trail) team(q, q.r, 1 - g); env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: (trail ? .15 : .7) * (1 - g) }); },
    ember(q, z) { use(FIRE); const g = gone(q); S.fire(z.x, z.y, z.r * mix(.4, 1, out(q.t / .08)), { gone: g, heat: .5 - q.t / .14 }); licks(q, z.r * .92, 8, 66, fresh(q) * (1 - g)); team(q, q.r, 1 - g); env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: .7 * (1 - g) }); },
    /* his R. First a great blade of oil goes round with him while the pool shoots out, then a blade of fire sweeps over it. Its outer edge is the reach, its head is where it is lit in that moment */
    spill(q, z) { const g = gone(q), e = z.t - z.half, n = window.Cast.flood(z), R = z.r, C = [z.x, z.y, 9]; if (e < z.fy + .4) S.splash(z, g); team(q, R, 1 - g);
      const round = (a, m) => ({ u: [Math.cos(a), Math.sin(a), 0], v: [Math.sin(a) * m, -Math.cos(a) * m, 0] });
      if (e < 0) { use(OIL); const a = env.turnOf(z).a, x = leave(z.t, z.half * .55, z.half); /* three limbs of oil thrown out of the can as he turns, joined by webs */
        D.under(() => { const far = R * n, twist = (m, off = 0) => ({ bend: ([X, Y]) => { const r = Math.hypot(X, Y), b = Math.atan2(Y, X) + a - 1.5 * r ** 1.2 - off; return [Math.cos(b) * r * far * m, Math.sin(b) * r * far * m]; } }), m = 1 - x; if (m > .04) { const c = Math.sqrt(m); D.K.top.fill(2, C, GROUND, ARMS_, '#5a7bb4', 1, twist(c)); D.K.top.fill(3, C, GROUND, ARMS_, '#9ab8e0', 1, twist(.66 * c, -.1)); D.K.top.fill(4, C, GROUND, ARMS_, '#e4eefb', 1, twist(.3 * c, -.16)); } });
        for (let i = 0; i < env.DROPS; i++) { const o = env.dropOf(z, i), f = z.t / o.life; if (f >= 1) continue; const h = 60 * (1 - f) + Math.sin(f * Math.PI) * (o.high ? 150 : 45) + 6, d = o.d * R * f, s = 5 + o.size * 3.2, P = [z.x + Math.cos(o.a) * d, z.y + Math.sin(o.a) * d, h]; D.K.air.round(3, P, CARD, s, D.C.DEEP); D.K.air.round(4, spot(P, CARD, -s * .25, s * .3), CARD, s * .4, D.C.LIT); } return; }
      use(FIRE); const spin = [z.fx, e, z.fy]; S.fire(z.x, z.y, R, { gone: g, sweep: spin }); const at = (a, m) => window.Cast.spill(z, z.x + Math.cos(a) * m, z.y + Math.sin(a) * m).lit > .08; licks(q, R * .94, 30, 84, 1 - g, at);
      const s = e - window.Cast.FIRELAG, k = s / z.fy, x = leave(s, z.fy * .9, z.fy + .3); if (x < 1) { const a = z.fx + TAU * Math.min(1.02, k); D.under(() => { const B = D.K.top, grow = clamp(TAU * (e - window.Cast.FIRELAG) / z.fy / 2, .03, 1), lag = TAU * window.Cast.FIRELAG / z.fy, front = m => z.fx + TAU * Math.min(1.02, e / z.fy) - lag * m, at = (m, back) => { const b = front(m) - back; return [Math.cos(b) * R * m, Math.sin(b) * R * m]; }, left = (1 - x) ** .8;
          /* a wing of fire. Its front edge is the line that is lit in this moment, its longest feather runs along the reach, and the others get shorter toward him, one a bit longer than it should be */
          const quills = [[.89, 1.8, 47], [.72, 1.12, 50], [.56, 1.42, 42], [.4, .8, 40], [.26, .95, 26]], quill = (m, long, w, f0, f1, k2, off = 0) => line(f => { const g = mix(f0, f1, f); return at(m - .05 * Math.sin(g * 2.6) * (m < .9 ? 1 : 0), long * grow * g + off); }, f => { const g = mix(f0, f1, f); return w * k2 * left * (1 - ((g - f0) / (f1 - f0 || 1)) ** 2.4 * (f1 < .9 ? 1 : 0)) * (1 - g ** 1.7) * (g > .55 && g < .62 ? .72 : 1); }, 24);
          for (const [m, long, w] of quills) { const cutoff = 1 - .75 * x; B.strip(1, C, GROUND, quill(m, long * 1.12, w * 1.1, 0, cutoff, 1, .1), D.C.GHOST, .55 * left); B.strip(2, C, GROUND, quill(m, long, w, 0, cutoff, 1), D.C.DEEP); B.strip(3, C, GROUND, quill(m, long, w, 0, (.38 + 9 * m % 1 * .22) * cutoff, 1.06), D.C.LIT); B.strip(4, C, GROUND, quill(m, long, w, 0, (.12 + 7 * m % 1 * .12) * cutoff, 1.1), D.C.CORE); }
          const G = dice(q.seed + 8); for (let i = 0; i < 16; i++) { const a0 = z.fx + TAU * (i + .5) / 16, u = s - z.fy * (i + .5) / 16, die = u / G(.25, .45), r = R * G(.5, .98), go = 130 * out(die); if (u < 0 || die >= 1) continue; const c = Math.cos(a0), S1 = Math.sin(a0); D.K.top.strip(3, C, GROUND, kite(c * r - S1 * go, S1 * r + c * go, a0 + 1.57, G(30, 60) * (1 - die * .5), G(6, 10) * (1 - die * die), .6), i % 3 ? D.C.DEEP : D.C.LIT); } }); const P = [z.x + Math.cos(a) * R * .5, z.y + Math.sin(a) * R * .5]; env.light({ x: P[0], y: P[1], z: 60, r: 300, color: D.C.LIT, power: .7 * (1 - x) }); }
      env.light({ x: z.x, y: z.y, z: 60, r: R * 1.2, color: D.C.LIT, power: .6 * (1 - g) * Math.min(1, e / z.fy) }); } },
  body(u, x, y, dt, m) { const p = env.smokeTips.get(u.id); if (p) { use(SMOKE); m.smoke ||= {}; ribbon(m.smoke, p); use(FIRE); D.K.top.round(5, p, CARD, 3.4 + .7 * Math.sin(env.NOW * 5), D.C.LIT); env.smokeTips.delete(u.id); }
    /* pouring: a stream out of the can behind him, and low streaks that show how fast he is */
    if (dt > 0) { const vx = (x - (m.x ?? x)) / dt, vy = (y - (m.y ?? y)) / dt, v = Math.hypot(vx, vy); m.go = v > 60 ? [vx / v, vy / v] : null; m.x = x; m.y = y; }
    if (u.eS === 1 && m.go) { use(OIL); const [dx, dy] = m.go, s = held(env.NOW, 16), g = dice(s % 97 + 3), b = D.along(-dx, -dy), C = [x - dx * 26, y - dy * 26, 62]; D.K.air.strip(3, C, CARD, line(f => [-dx * 46 * f, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 4 + 7 * Math.sin(f * 7 - s) ** 2 * f + 5 * f, 8), D.C.DEEP); D.K.air.strip(4, C, CARD, line(f => [-dx * 46 * f - 2, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 1.6 + 2.4 * f, 8), D.C.LIT);
      D.under(() => { for (const o of [-1, 1]) D.K.top.strip(3, [x - dx * 34 - dy * o * 30, y - dy * 34 + dx * o * 30, 30 + g(-10, 10)], b, kite(0, 0, 0, g(60, 120), g(5, 8), .15), o > 0 ? D.C.LIT : D.C.MID); }); } },
  on(t, x, y, dt, m) { if (!t.burn || t.dead) { m.t = 0; return; } use(FIRE); burns(t, x, y, !!t.burn.hot, m); },
  step(dt, items) { S.flush(items); for (const o of things) items.push(o); things = []; },
  clear() { things = []; env.smokeTips.clear(); },
  off: ['burning', 'smoke'] }; };
