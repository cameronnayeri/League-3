'use strict';
/* The beam, after Sarkisov's GIFs 14 and 16. No outline is drawn by hand here, every shape comes from the settings and the seed.
   1. The hand sends out force, and force runs along the beam. How wide the beam is at a place is what the hand sent out a moment ago (`sent`). That one rule does the rest:
      the first drawing is full from end to end, a push of the hand travels as a step that points forward, and when the hand stops, the beam gets thin at the hand first and is fat at the far end longest.
   2. While it holds, pushes come at uneven gaps and sizes, above and below by themselves, so no two drawings are alike and it can last as long as it has to.
   3. Then paint is only taken away: a thread, wavy ribbons, dashes that stay where they are and get shorter.
   4. The flame at the hand and the hit at the target live from the same force. When it is gone, round bites leave hooks.
   The middle of the picture is halfway between the hand and the target. Inside, everything is drawn for a push to the right and turned at the end */
{
const STEP = 4;
const bell = (t, m, w) => Math.exp(-(((t - m) / w) ** 2));
/* a shape between two edges, both a height for every x. edges(x) = [top, bottom]. Quick, however long it is */
function band(x0, x1, edges, end) { const n = Math.max(2, Math.ceil((x1 - x0) / STEP)), h = (x1 - x0) / n, T = new Float32Array(n + 1), B = new Float32Array(n + 1), KT = new Float32Array(n + 1), KB = new Float32Array(n + 1); let hi = -FAR, lo = FAR;
  for (let i = 0; i <= n; i++) { const [a, b] = edges(x0 + i * h); T[i] = a; B[i] = b; if (a > b) { hi = Math.max(hi, a); lo = Math.min(lo, b); } } if (hi < lo) return null;
  const slope = (A, K) => { for (let i = 0; i <= n; i++) { const s = (A[Math.min(n, i + 1)] - A[Math.max(0, i - 1)]) / (h * (i && i < n ? 2 : 1)); K[i] = 1 / Math.sqrt(1 + s * s); } }; slope(T, KT); slope(B, KB);
  return (x, y) => { const m = Math.max(x0 - x, x - x1, y - hi, lo - y); if (m > 14) return m; const q = clamp((x - x0) / h, 0, n - 1e-3), i = q | 0, u = q - i, a = T[i] + (T[i + 1] - T[i]) * u, b = B[i] + (B[i + 1] - B[i]) * u; let d = Math.max((y - a) * (KT[i] + (KT[i + 1] - KT[i]) * u), (b - y) * (KB[i] + (KB[i + 1] - KB[i]) * u), x0 - x, x - x1); if (a <= b) d = Math.max(d, 1 + (b - a)); if (end && d < 14) d = Math.max(d, (x - end(y)) * .6); return d; }; }
/* the light tone: paint that still has paint in front of it and behind it, looked for in steps from row to row, so it ends in points along the push (from the energy shot) */
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const inner = (f, { by = 5, back = 22, front = 34, row = 13, seed = 1 } = {}) => (x, y) => { const d = f(x, y); if (d > 0) return d + by; const v = y + 4 * Math.sin(x / 34 + seed), a = v / row + seed * .37, i = Math.floor(a), u = a - i, b = v / (row * 1.35) + seed * .71, j = Math.floor(b), w = b - j; return Math.max(d + by, Math.min(d + 40, f(x - back * (.15 + .85 * u) * (.35 + hash(i, seed)), y) + 1.5), Math.min(d + 40, f(x + front * (1 - .88 * w) * (.3 + hash(j, seed + 5)), y) + 1.5)); };
/* bites [x, y, r, stretch, when]: they come in over the edge and grow. t: 0 before the first, 1 when they are full */
const eaten = (f, B, t, less, seed) => { const R = B.map(([x, y, r, s, at], i) => { const k = clamp((t - at * .6) / .4); return k > 0 ? round(x, y, r * (.35 + .65 * k ** .6) + Math.max(0, t - 1) * r * .12, { s, seed: seed + i * 3, nicks: 2, deep: .12, uneven: .07 }) : null; }).filter(Boolean);
  return (x, y) => { let d = f(x, y); if (d > 14) return d; for (const q of R) { const v = -q(x, y); if (v > d) d = v; } return less ? d + less * (1 + .5 * Math.sin(x / 11 + y / 17 + seed) * Math.sin(y / 9 - x / 23)) : d; }; };

/* a splinter: pointed at both ends, thickest at `at` */
const splinter = (x0, y0, x1, y1, w, at = .6) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; return ink([[x0, y0, -.02], [x0 + dx * at - nx, y0 + dy * at - ny, .01], [x1, y1, .01], [x0 + dx * (at - .08) + nx * .8, y0 + dy * (at - .08) + ny * .8, -.02]]); };
/* ---------- the flame at the hand: a point behind, steps in its sides that lean forward, a fork in front where the beam comes out ---------- */
function flame(p, g, k, u0 = 0) { const F = p.flame * k, H = p.flameWide * (.5 + .5 * k), u = p.uneven, j = a => 1 + u * g(-a, a), G = dice(p.seed + 9), one = p.seed % 2;
  /* the points stream forward: each is born small behind and ends as one side of the fork */
  const side = s => { const n = Math.max(1, Math.round((p.barbs - (s > 0 ? one : 1 - one) * .5) * k)), o = G(), L = []; for (let i = 0; i < n; i++) { const q = ((i + o * .8 + u0 * n) / n) % 1, x = F * (.1 + .6 * q) * (1 + .1 * u * (G() - .5)), h = H * (.6 + .5 * q) * j(.16) * (G() < .4 ? .78 : 1); L.push([x + F * .05 * j(.6), h, x - F * (.05 + .07 * q) * j(.3), h * mix(.62, .5, q)]); } L.sort((a, b) => a[0] - b[0]); return L; };
  const T = side(1), D = side(-1), up = one ? 1 : .8, dn = one ? .76 : 1, b = .045, P = [[-F * .15, -H * .3 * j(.4), .02]];
  for (const [x, h, X, z] of D) P.push([x, -h, .02], [Math.min(X, x - 4), -z, b]); P.push([F * dn * j(.08), -H * .98 * j(.16), .05], [F * .66 * j(.07), -H * .34, 0], [F * (.72 + .1 * g()), H * .1 * g(-1, 1), 0], [F * .64 * j(.07), H * .34, .05], [F * up * j(.08), H * .98 * j(.16), .03]);
  for (const [x, h, X, z] of T.slice().reverse()) P.push([Math.min(X, x - 4), z, .02], [x, h, b]); P.push([-F * .17 * j(.3), H * .34, 0], [-F * .1, H * .12, 0], [-F * .19 * j(.2), 0, 0], [-F * .11, -H * .1, 0]);
  /* where the bites come in: every hollow of the outline, the fork, and behind */
  const B = []; for (const [S, s] of [[T, 1], [D, -1]]) S.forEach(([x, h, X, z]) => { const r = H * .6 * j(.35); B.push([X + F * .02, s * (z + r * .5), r, 1.4, clamp(x / F * .8 + g(-.2, .2))]); });
  B.push([F * .96, H * .05, H * .7, 1.6, .15], [F * .1, H * .78, H * .58, 1.8, 0], [F * .2, -H * .86, H * .56, 1.5, .1], [F * .52, (one ? -1 : 1) * H * .9, H * .55, 1.5, .4]);
  return { f: ink(P), B }; }
/* long points thrown out of the flame in the first drawings */
const rays = (p, k) => { const g = dice(p.seed + 21), L = []; for (let i = 0; i < p.rays; i++) { const a = (i % 2 ? -1 : 1) * g(.7, 1) + (i > 1 ? Math.PI * .75 : 0), l = p.ray * (i ? g(.4, .65) : 1), c = Math.cos(a), s = Math.sin(a), at = k ? .58 : -.1, w = l * (k ? .035 : .1), x = p.flame * .22; L.push(splinter(x + c * l * at, s * l * at, x + c * l, s * l, w, k ? .6 : .2)); } return L; };
/* ---------- the hit: tall and flat against the target, blades through to the far side. l: the force that arrives ---------- */
function hit(p, d, l) { const G = dice(p.seed + 77), g = dice(p.seed * 5 + d * 13), H = p.hit * (.55 + .5 * l), u = p.uneven, j = a => 1 + u * g(-a, a), n = p.blades, P = [], B = [], long = Math.floor(G(.2, .8) * n), hi = H * j(.28) * (p.seed % 2 ? 1 : .78), lo = H * j(.28) * (p.seed % 2 ? .78 : 1), w = p.blade * (.45 + .55 * l), bow = H * .5;
  /* the side the beam comes from: a hollow bow, its two ends thrown forward by the force, with a step in each */
  P.push([-H * .1, 0, .05], [H * .02, -lo * .5, 0], [-H * .12 * j(.8), -lo * .66, .02], [bow * .5, -lo * .95, .02], [bow * 1.6 * j(.3), -lo * 1.12, .09], [bow * .95, -lo * .72, .02], [bow * 1.5 * j(.3), -lo * .74, .05]);
  /* the far side: blades that run on the way of the push, out of one fat body. One is by far the longest */
  for (let i = 0; i < n; i++) { const v = n < 2 ? 0 : -1 + 2 * (i + .5) / n, y = H * .56 * v, a = v * p.fan * .6 + .06 * g(-1, 1), L = w * (i === long ? 1 : G(.4, .7)) * j(.25) + H * .2; P.push([L, y + L * Math.sin(a) * .6, .03]); const q = [w * G(.22, .4) * j(.4) + H * .16, H * .56 * (v + 1 / n) * j(.15)]; if (i < n - 1) { P.push([...q, .03]); B.push([q[0] + H * .4, q[1], H * .34 * j(.3), 1.8, g(0, .6)]); } }
  P.push([bow * .8, hi * .66, .05], [bow * 1.5 * j(.4), hi * 1.1, .09], [bow * .3, hi * .92, .02], [-H * .1 * j(.8), hi * .55, 0], [H * .03, hi * .42, .02]);
  B.push([-H * .34, H * .1, H * .44, 1, .1], [-H * .2, -H * .8, H * .34, 1, .5], [H * .62, H * .74, H * .34, 1.3, .3], [H * .6, -H * .7, H * .3, 1.4, .2]); return { f: ink(P), B }; }

/* everything that depends on chance is worked out here once */
function build(p) { const g = dice(p.seed), T = {}; T.spark = p.gather ? p.gather + p.gap : 0; T.fire = T.spark + 1; T.cross = p.far / p.flow; T.a = T.fire + Math.max(3 + Math.ceil(T.cross), p.dust ? 3 + p.dustLast : 0); T.b = T.a + p.round - 1; const P = p.round, stop = p.stays ? T.b - T.fire : p.once; T.off = T.fire + stop + 1 + T.cross; /* the last force has arrived */ T.dash = Math.max(T.fire + stop + 3, Math.floor(T.off)); T.end = Math.ceil(T.dash + p.last);
  /* pushes of the hand: when, how strong above, how strong below, how fast it is over */
  const K = []; for (let t = g(.4, 1.4); t < P - .5; t += mix(1.9, g() < .35 ? g(.7, 1.2) : g(1.6, 4.2), p.uneven) / p.often) { const big = g() < .4, a = p.kick * (big ? g(.8, 1.1) : g(.3, .6)), v = p.uneven * g(-.75, .75); K.push([t, a * (1 + v), a * (1 - v), g(.5, 1.3), big]); }
  /* the pushes come round again after P drawings, so the middle can go on for ever */
  const sent = (t, s) => { if (t <= 0) return 1; if (t > stop) { const e = t - stop, v = sent(stop, s); return Math.max(0, v * clamp(1 - e / .45) ** 1.4 + .34 * bell(e, .95, .34) * p.gasp); } let q = p.level + (1 - p.level) * Math.exp(-t / .55); for (const k of K) { const e = ((t - k[0]) % P + P) % P; if (e <= t) q += k[s] * Math.min(1, e / .05) * Math.exp(-e / k[3]); } return Math.min(1.12, q); };
  /* slivers torn off by the strong pushes */
  const S = []; for (const k of K) { const n = p.torn * (k[4] ? 1.3 : .6); for (let i = 0; i < n && g() < n - i; i++) S.push({ t: Math.ceil(k[0] + g(.3, T.cross * .7)) % P, k: Math.ceil(k[0] + .3) - k[0] + g(0, 1.2), s: g() < .5 ? 1 : -1, l: g(45, 110), w: g(.5, 1), life: g() < .4 ? 3 : 2 }); }
  for (let i = 0; i < p.torn * 2; i++) S.push({ end: 1, t: stop + 1 + i % 2, k: g(.4, T.cross * .8), s: i % 2 ? 1 : -1, l: g(40, 90), w: g(.5, .9), life: 3 });
  /* ribbons: a wave that is not even, fat where it turns, thin where it crosses */
  const R = Array.from({ length: p.ribbons }, (_, i) => ({ ph: g(0, TAU), wave: g(62, 100), warp: g(10, 26), wp: g(0, TAU), a: g(.65, 1) * (i % 2 ? -1 : 1), tw: g(0, TAU), tl: g(24, 40), w: i ? g(.6, .9) : 1, late: i * .8, dark: i % 2 }));
  /* where the thread is left in the end: uneven dashes */
  const D = []; let x = p.far * .24, i = 0; while (x < p.far * .99 && i++ < 40) { const l = (g() < .4 ? g(1.1, 1.8) : g(.4, .8)) * p.dash; D.push([x, Math.min(p.far, x + l), g(.55, 1), g(0, .5)]); x += l + g(.25, 1) * p.dash * .75; }
  const last = flame(p, dice(p.seed + 400), 1), hl = hit(p, 99, .75);
  const A = Array.from({ length: p.arms }, (_, i) => { const a = 2.4 + i * TAU / p.arms + g(-.5, .5) * p.uneven, r = p.gatherR * (i ? g(.5, .9) : 1); return { a, r, late: i ? g(.05, .4) : 0, w: i ? g(.4, .7) : 1, turn: g(.6, 1) }; });
  /* dust: thrown back, the biggest lump first. Every lump is bitten from its own front, so what is left of it is a hook that stands on the street and leans back. e: 0 whole, 1 only hooks */
  const LU = sizes(p.lumps, .2, g).map((s, i) => { const r = p.dust * .54 * s; return { x: -p.dust * (.62 - i * 1.3 / Math.max(1, p.lumps - 1) * g(.7, 1.05)), y: r * g(.55, 1), r, turn: g(-.9, .55), late: g(0, .35), size: g(.62, 1), s: p.seed + i * 5 }; }), low = dice(p.seed + 31), LEG = Array.from({ length: 3 }, (_, i) => [p.dust * (-.75 + i * .5 + low(-.12, .12)), p.dust * (i === 1 ? .3 : low(.14, .24)), low(.1, .5)]);
  const dust = (k, e, lit) => { const f = LU.map(o => { const x = o.x * (.5 + .5 * k), y = o.y * k, r = o.r * k, v = clamp((e - o.late) / .6), w = Math.max(0, e - .55) * r * .6, a = o.turn, far = mix(1.5, .62, v ** .7), b = v > 0 ? round(x + Math.cos(a) * r * far, y + Math.sin(a) * r * far, r * o.size * mix(.5, 1, v ** .7), { s: 1.25, rot: a * .5, seed: o.s + 2, nicks: 2, deep: .15 }) : null, q = round(x, y, r, { s: 1.15, rot: -.25, seed: o.s, nicks: 3, deep: .17 }); return (X, Y) => { const d = q(X, Y) + w; return b && d < 12 ? Math.max(d, -b(X, Y) + w * .3) : d; }; }), web = 15 * (1 - .6 * clamp(e)), D = p.dust,
      skid = ink([[-D * 1.05 * k, 0], [D * .95 * k, 0, .03], [D * .1 * k, D * .15 * k * (1 - e * .8), .04], [-D * .9 * k, D * .2 * k * (1 - e * .7), .03]]), legs = LEG.map(([x, r, at]) => { const v = clamp((e - at) / .5); return v > 0 ? round(x, 0, r * v ** .6, { s: 1.5, seed: p.seed + r, nicks: 1 }) : null; }).filter(Boolean);
    const all = (X, Y) => { if (Y < -20) return -Y; let m = skid(X, Y); for (const q of f) m = smin(m, q(X, Y), web); for (const q of legs) m = Math.max(m, -q(X, Y)); return Math.max(m, -Y); }; if (!lit) return all;
    /* the light tone: where there is still paint above and behind, the light has not come. So it follows the top edge and every bite */
    const h = D * .3 * k; return (X, Y) => { const d = all(X, Y); return d > 0 ? d + 1.5 : Math.max(d + 1.5, -all(X - h * .75, Y + h) - 1 + 5 * Math.sin(X / 15 + p.seed)); }; };
  return { p, T, P, K, sent, stop, S, R, D, last, hl, A, dust }; }

function draw(q, d) { const { p, T, P, stop } = q, L = [], c = Math.cos(p.a), s = Math.sin(p.a), m = c < -.01 ? -1 : 1, hx = -c * p.far / 2, hy = -s * p.far / 2, F = p.far, W = p.wide;
  const put = (col, glow, f, slack = 0) => { if (f) L.push({ col, glow, slack, f: (x, y) => { const X = x - hx, Y = y - hy; return f(X * c + Y * s, (Y * c - X * s) * m); } }); };
  const stand = (col, f, x0, y0) => { if (f) L.push({ col, f: (x, y) => f((x - x0) * m, y - y0) }); };
  const t = d - T.fire, off = t - stop; /* drawings since the hand stopped */
  /* dust, behind everything. It has its own life */
  if (p.dust && t >= 0) { const k = [.5, .74, .9][t] ?? 1, e = clamp((t - 2) / p.dustLast, 0, 1.4), X = hx - c * p.dust * .25, Y = hy - s * p.dust * .4 - 84; if (t < 3 + p.dustLast) { const D = p.dust, e = clamp((t - 2) / p.dustLast, 0, 1.2), wedge = up => { const f = ink([[-D * .5, 0], [D * .75, up, .05], [D * .1, D * .22], [-D * .62, D * .62, .06], [-D * .5, D * (up ? .4 : .22)]]); return (x, y) => Math.max(f(x, y), -y); }; stand(p.dustCol, t ? q.dust(k, e) : wedge(0), X, Y); if (p.tones > 1) stand(p.dustLight, t ? q.dust(k, e, 1) : wedge(D * .12), X, Y); } }
  if (t < -1) { if (d >= p.gather) return L; const v0 = (d + 1) / p.gather; put(p.gatherCol, p.glowCol, any(q.A.map(a => { const v = clamp((v0 - a.late) / (1 - a.late)); if (!v) return () => FAR; const head = Math.min(1, v * 1.6), tail = clamp(v * 1.5 - .55), w = p.armWide * a.w * (v < .6 ? 1 : 1 - .75 * (v - .6) / .4); return line(along(20, z => { const k = mix(tail, head, z), an = a.a - k * TAU * .62 * a.turn * p.turns, r = a.r * (1 - k) ** .75 + 3; return [Math.cos(an) * r, Math.sin(an) * r, w * Math.sin(Math.PI * z) ** .7 * (v > .6 ? 1 + 1.6 * (v - .6) * Math.sin(z * 17 + a.a * 5) : 1) - .3]; })); }))); return L; }
  if (t === -1) { const f = p.flame ? flame({ ...p, barbs: 1 }, dice(p.seed + 3), .34).f : line(leaf(-6, 0, W * 2, 0, W * .35)); put(p.flameCol, p.glowCol, f); if (p.tones > 1) put(p.light, 0, inner(f, { by: 3, front: 14, back: 4, seed: p.seed % 13 })); return L; }
  /* the ribbons lie behind the beam */
  const gone = d - T.dash; /* drawings since only the thread is left */
  for (const r of q.R) { const b = off + 1 - r.late * .5, e = Math.max(0, gone + 1) / p.last; if (b < 0 || e >= 1) continue; const born = Math.min(1, .5 + b * .3), y = x => { const z = x + r.warp * Math.sin(x / 47 + r.wp); return r.a * p.ribbonOut * born * Math.sin(z / r.wave * TAU * .5 + r.ph) * (.7 + .4 * Math.sin(x / 71 + r.wp)); }, w = x => (p.ribbonWide * r.w * (.28 + .72 * Math.abs(Math.sin(x / r.tl + r.tw)) ** 1.3) * (1 - .4 * e) - p.ribbonWide * e * 1.05 * (.8 + .5 * Math.sin(x / 13 + r.ph) * Math.sin(x / 31 + r.tw)) - .2) * clamp((x - F * .16) / 30) * clamp((F * 1.0 - x) / 40);
    put(r.dark ? p.ribbonDark : p.ribbonCol, 0, band(F * .16, F, x => { const v = w(x), k = y(x); return [k + v, k - v]; }), 8); }
  /* the beam */
  if (t <= stop + 1 + T.cross + 1) { const g = dice(p.seed * 7 + d * 31), x0 = p.flame ? p.flame * (off > 1 ? .9 : .55) : 0, x1 = p.hit ? F + 4 : F, th = p.thread, a1 = g(0, 9), a2 = g(0, 9), pinch = x => clamp((x - x0) / (off > 0 ? 46 : 8)) ** .7, at = (x, n) => q.sent(t - Math.max(0, x - x0) / p.flow, n), wob = (x, a) => 1 + .05 * p.uneven * (Math.sin(x / 31 + a) + Math.sin(x / 12 + a * 3) * .5), edge = (k, less) => x => { const u = at(x, 1) * wob(x, a1), v = at(x, 2) * wob(x, a2), z = pinch(x), f = w => less ? w * W * k - less : Math.max(w * W, th * .5); return [f(u) * z, -f(v) * z]; };
    const fork = p.hit ? null : (() => { const a = g(8, 40), b = g(8, 40), k = g(-.3, .3); return y => { const v = y / W + k; return x1 - (Math.abs(v) < .4 ? Math.abs(v) * 60 : Math.abs(v) < .8 ? 24 + a - (Math.abs(v) - .4) * 60 : b + 30); }; })();
    /* the front of a strong push is a point that reaches ahead of it */
    const tips = []; if (off <= T.cross + 1) for (const k of q.K) for (const [s, n] of [[1, 1], [-1, 2]]) { if (k[n] < p.kick * .35) continue; let e = ((t - k[0]) % P + P) % P; if (off > 0 && e < off || e > t) continue; const x = x0 + e * p.flow; if (x < x0 + 20 || x > x1 - 30) continue; const w = W * Math.min(1.12, q.sent(k[0] + .06 + Math.floor((t - k[0]) / P) * P, n)), l = p.flow * .35 * (.6 + k[n]); tips.push(ink(s > 0 ? [[x - l * .8, w * .25], [x - l * .05, w * .45, .06], [x + l, w * 1.04], [x - l * .4, w * .97]] : [[x - l * .4, -w * .97], [x + l, -w * 1.04, .06], [x - l * .05, -w * .45], [x - l * .8, -w * .25]])); }
    const all = band(x0, x1, edge(1), fork); put(p.beamCol, p.glowCol, tips.length && all ? any([all, ...tips]) : all, 10);
    if (p.tones > 1) { let f = band(x0, x1 - 2, edge(p.core, W * .1), fork); if (f && p.streaks) { const H = []; for (let i = 0; i < p.streaks; i++) { const z = x0 + 40 + ((g(0, 1) + i) / p.streaks) * (F - x0 - 60), l = g(18, 60), h = W * p.core * g(-.62, .62); H.push(line(leaf(z, h, z + l, h + g(-2, 2), W * g(.05, .12), { at: .3 }))); } f = cut(f, any(H)); } put(p.light, 0, f, 10); } }
  /* what tore off beside it. It only goes a little further out */
  { const H = []; for (const z of q.S) { const e = z.end ? t - z.t : off > 0 ? -1 : (t - z.t) % P; if (e < 0 || e >= z.life) continue; const x = clamp(z.k * p.flow, 0, F * .8) + e * p.flow * .12 + p.flame * .6, y = z.s * (W * (.95 + .22 * e) + 3), w = p.tornWide * z.w * (1 - e / z.life * .8), l = z.l * (1 - .25 * e); if (x + l < F * 1.02) H.push(splinter(x, y, x + l, y + z.s * 2, w, .7)); } if (H.length) put(p.beamCol, p.glowCol, any(H)); }
  /* the thread and its dashes stay where they are */
  if (gone >= 0) { const e = Math.floor(gone / p.twos) * p.twos / Math.max(1, p.last), H = []; for (const [a, b, w, at] of q.D) { const k = gone < 1 ? 1 : 1 - clamp((e - at * .35) / (1 - at * .35)), l = (b - a) * k * (gone < 1 ? 1.25 : 1), x = a + (b - a) * .42; if (l > 4) H.push(splinter(x - l * .42, 0, x + l * .58, 0, p.thread * .55 * w * Math.min(1, l / 46), .6)); } if (H.length) put(p.beamCol, p.glowCol, any(H)); }
  /* the hit, on the beat of what arrives */
  if (p.hit) { const a = t - T.cross, l = (q.sent(a, 1) + q.sent(a, 2)) / 2, e = (a - stop - .4) / p.hitLast; if (e < 1.05) { const f = e <= 0 ? hit(p, d, t ? l : .8).f : eaten(q.hl.f, q.hl.B, .3 + e * .9, Math.max(0, e - .3) * p.hit * .24, p.seed + 7), G = x => (X, Y) => x(X - F, Y); put(p.beamCol, p.glowCol, G(f)); if (p.tones > 1) put(p.light, 0, G(inner(f, { by: 4 + Math.max(0, e) * 5, front: 34, back: 6, row: 17, seed: (p.seed + (e <= 0 ? d : 0)) % 17 }))); } }
  /* the flame at the hand, in front */
  if (p.flame) { const e = (off - .5) / p.flameLast; if (e < 1.05) { const A = e <= 0 ? flame(p, dice(p.seed + (d < T.a ? d : T.a + (d - T.a) % P) * 17), t ? .8 + .2 * Math.min(1, q.sent(t, 1)) : 1, t * Math.max(1, Math.round(.3 * P)) / P).f : eaten(q.last.f, q.last.B, .3 + e * .95, Math.max(0, e - .35) * p.flameWide * .42, p.seed + 3), R = t === 0 || t === 1 ? rays(p, t) : [], f = R.length ? any([A, ...R]) : A; put(p.flameCol, p.glowCol2, f);
      if (p.tones > 2) { const edge = p.flame * mix(.22, .95, clamp(e)), k = d * 2.3; put(p.dark, 0, (x, y) => Math.max(A(x, y) + .5, (x - edge - 9 * Math.sin(y / 9 + (e <= 0 ? k : 1)) - Math.abs(y) * .5) * .8)); }
      if (p.tones > 1) put(p.light, 0, inner(A, { by: p.flameWide * (.17 + .2 * Math.max(0, e)), front: p.flame * .24, back: p.flame * .1, row: p.flameWide * .42, seed: (p.seed + (e <= 0 ? d : 0)) % 17 })); } }
  return L; }

const BIG = {}, SMALL = { gatherOn: 0, stays: 0, once: 1, wide: 17, flame: 86, flameWide: 30, rays: 0, ribbons: 0, dustOn: 0, last: 5, flameLast: 4, hit: 30, blade: 60, blades: 3, hitLast: 3, torn: 1, twos: 1, thread: 5, dash: 60, barbs: 1 };
Studio.add({ key: 'beam', name: 'Beam', holds: 1, view: [-350, -340, 350, 340], common: { angle: 0 },
  params: [
    { id: 'far', group: 'Force', name: 'Distance to the target', min: 160, max: 600, step: 10, def: 440, unit: ' units', main: 1, rnd: [320, 460] },
    { id: 'flow', group: 'Force', name: 'Speed of the force', min: 50, max: 400, step: 10, def: 170, unit: ' units', main: 1, rnd: [110, 260], help: 'How far a push gets along the beam in one drawing' },
    { id: 'uneven', group: 'Force', name: 'How uneven', min: 0, max: 100, step: 5, def: 70, unit: '%', rnd: [40, 100] },
    { id: 'wide', group: 'Shape', name: 'Half its width', min: 4, max: 60, step: 1, def: 25, unit: ' units', main: 1, rnd: [12, 36] },
    { id: 'level', group: 'Shape', name: 'Width while it holds', min: 15, max: 100, step: 5, def: 45, unit: '%', main: 1, rnd: [30, 65], help: 'The first drawing is always the widest' },
    { id: 'pushes', group: 'Shape', name: 'Strength of the pushes', min: 0, max: 100, step: 5, def: 75, unit: '%', main: 1, rnd: [45, 100] },
    { id: 'often', group: 'Shape', name: 'How often it pushes', min: 30, max: 300, step: 10, def: 130, unit: '%', rnd: [80, 200] },
    { id: 'core', group: 'Shape', name: 'Width of the core', min: 20, max: 90, step: 2, def: 70, unit: '%', rnd: [50, 80] },
    { id: 'streaks', group: 'Shape', name: 'Cuts in the core', min: 0, max: 10, step: 1, def: 4, rnd: [1, 7] },
    { id: 'gasp', group: 'Shape', name: 'Last push', min: 0, max: 200, step: 10, def: 100, unit: '%', help: 'A small one after the hand has stopped', rnd: [0, 160] },
    { id: 'torn', group: 'Hooks and scraps', name: 'Slivers torn off', min: 0, max: 4, step: 1, def: 1, rnd: [0, 3] },
    { id: 'tornWide', group: 'Hooks and scraps', name: 'Thickness of the slivers', min: 1, max: 12, step: 1, def: 5, unit: ' units', rnd: [3, 7] },
    { id: 'thread', group: 'Hooks and scraps', name: 'Thickness of the last thread', min: 2, max: 16, step: 1, def: 6, unit: ' units', rnd: [4, 9] },
    { id: 'dash', group: 'Hooks and scraps', name: 'Length of the dashes', min: 20, max: 160, step: 5, def: 75, unit: ' units', rnd: [50, 110] },
    { id: 'flameOn', group: 'Parts', name: 'Flame at the hand', on: 1, def: 1 },
    { id: 'flame', group: 'Parts', name: 'Length of the flame', min: 30, max: 200, step: 2, def: 124, unit: ' units', rnd: [80, 150] },
    { id: 'flameWide', group: 'Parts', name: 'Half the width of the flame', min: 10, max: 70, step: 1, def: 44, unit: ' units', rnd: [30, 54] },
    { id: 'barbs', group: 'Parts', name: 'Points at its sides', min: 1, max: 5, step: 1, def: 2, rnd: [1, 4] },
    { id: 'rays', group: 'Parts', name: 'Long points when it fires', min: 0, max: 4, step: 1, def: 2 },
    { id: 'ray', group: 'Parts', name: 'Length of those points', min: 30, max: 200, step: 5, def: 125, unit: ' units', rnd: [80, 150] },
    { id: 'ribbons', group: 'Parts', name: 'Ribbons around it', min: 0, max: 5, step: 1, def: 2, main: 1, rnd: [0, 4] },
    { id: 'ribbonOut', group: 'Parts', name: 'How far the ribbons swing', min: 4, max: 60, step: 1, def: 22, unit: ' units', rnd: [14, 34] },
    { id: 'ribbonWide', group: 'Parts', name: 'Thickness of the ribbons', min: 2, max: 16, step: 1, def: 6, unit: ' units', rnd: [4, 9] },
    { id: 'hitOn', group: 'Parts', name: 'Hit', on: 1, def: 1 },
    { id: 'hit', group: 'Parts', name: 'Half the height of the hit', min: 10, max: 110, step: 2, def: 48, unit: ' units', rnd: [34, 70] },
    { id: 'blades', group: 'Parts', name: 'Blades through the target', min: 2, max: 9, step: 1, def: 4, rnd: [3, 7] },
    { id: 'blade', group: 'Parts', name: 'Length of the blades', min: 20, max: 200, step: 5, def: 96, unit: ' units', rnd: [60, 140] },
    { id: 'fan', group: 'Parts', name: 'How far the blades spread', min: 0, max: 140, step: 5, def: 60, unit: '%', rnd: [20, 100] },
    { id: 'gatherOn', group: 'Parts', name: 'Something gathers first', on: 1, def: 1 },
    { id: 'gather', group: 'Parts', name: 'Drawings it gathers', min: 3, max: 14, step: 1, def: 7, rnd: [5, 10] },
    { id: 'gap', group: 'Parts', name: 'Empty drawings after it', min: 0, max: 8, step: 1, def: 1, rnd: [0, 3] },
    { id: 'arms', group: 'Parts', name: 'Arms that gather', min: 1, max: 7, step: 1, def: 3 },
    { id: 'gatherR', group: 'Parts', name: 'Reach of the arms', min: 20, max: 120, step: 2, def: 62, unit: ' units', rnd: [40, 84] },
    { id: 'turns', group: 'Parts', name: 'Turns of the arms', min: 10, max: 200, step: 5, def: 100, unit: '%', rnd: [50, 150] },
    { id: 'armWide', group: 'Parts', name: 'Thickness of the arms', min: 1, max: 16, step: 1, def: 6, unit: ' units', rnd: [4, 9] },
    { id: 'dustOn', group: 'Parts', name: 'Dust at the feet', on: 1, def: 1 },
    { id: 'dust', group: 'Parts', name: 'Size of the dust', min: 20, max: 140, step: 2, def: 84, unit: ' units', rnd: [50, 100] },
    { id: 'lumps', group: 'Parts', name: 'Lumps of dust', min: 2, max: 7, step: 1, def: 4 },
    { id: 'stays', group: 'Timing', name: 'Lasts as long as the ability', on: 1, def: 1, help: 'Off: it fires once' },
    { id: 'once', group: 'Timing', name: 'Drawings it stays when it fires once', min: 1, max: 20, step: 1, def: 1, rnd: [1, 6] },
    { id: 'round', group: 'Timing', name: 'Drawings before it repeats', min: 6, max: 40, step: 1, def: 14, rnd: [8, 20], help: 'While it lasts, the same pushes come back after this many' },
    { id: 'last', group: 'Timing', name: 'Drawings the dashes stay', min: 2, max: 16, step: 1, def: 9, rnd: [5, 11] },
    { id: 'twos', group: 'Timing', name: 'Hold each dash drawing', min: 1, max: 4, step: 1, def: 2, unit: 'x' },
    { id: 'flameLast', group: 'Timing', name: 'Drawings the flame breaks', min: 1, max: 14, step: 1, def: 7, rnd: [4, 9] },
    { id: 'hitLast', group: 'Timing', name: 'Drawings the hit breaks', min: 1, max: 14, step: 1, def: 6, rnd: [3, 8] },
    { id: 'dustLast', group: 'Timing', name: 'Drawings the dust breaks', min: 3, max: 24, step: 1, def: 9, rnd: [6, 12] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'light', group: 'Tones and color', name: 'Core', color: 1, def: '#ffffff' },
    { id: 'beamCol', group: 'Tones and color', name: 'Beam', color: 1, def: '#d94cf7' },
    { id: 'flameCol', group: 'Tones and color', name: 'Flame', color: 1, def: '#c92df0' },
    { id: 'dark', group: 'Tones and color', name: 'Dark part of the flame', color: 1, def: '#7a35c4' },
    { id: 'ribbonCol', group: 'Tones and color', name: 'Ribbons in front', color: 1, def: '#a878dc' },
    { id: 'ribbonDark', group: 'Tones and color', name: 'Ribbons behind', color: 1, def: '#6d4596' },
    { id: 'gatherCol', group: 'Tones and color', name: 'What gathers', color: 1, def: '#e9c8ff' },
    { id: 'dustLight', group: 'Tones and color', name: 'Dust, light', color: 1, def: '#b896ff' },
    { id: 'dustCol', group: 'Tones and color', name: 'Dust, dark', color: 1, def: '#9670c0' },
    { id: 'glowCol', group: 'Glow', name: 'Glow of the beam', color: 1, def: '#8a22dc' },
    { id: 'glowCol2', group: 'Glow', name: 'Glow of the flame', color: 1, def: '#6a1cb0' }
  ],
  presets: [{ name: 'Big', set: BIG }, { name: 'Small', set: SMALL }],
  make(p) { const q = { ...p, uneven: p.uneven / 100, level: p.level / 100, kick: p.pushes / 100, often: p.often / 100, core: p.core / 100, gasp: p.gasp / 100, fan: p.fan / 100, turns: p.turns / 100, flame: p.flameOn ? p.flame : 0, hit: p.hitOn ? p.hit : 0, gather: p.gatherOn ? p.gather : 0, dust: p.dustOn ? p.dust : 0 }, e = build(q); return { n: e.T.end, ...(p.stays ? { loop: [e.T.a, e.T.b] } : {}), draw: d => draw(e, d) }; }
});
}

/* the two that bake.js puts on sheets for the game: preset Big and preset Small. A generator draws around the middle between the hand and the target, a sheet has the champion in the middle. HAND: how far in front of them it starts. beam.loop: the drawings that go round for as long as it lasts */
const HAND = 34, BEAMS = {};
function beam(d, { f = 0, big, far = 500 } = {}) { const e = BEAMS[[big, f, far]] ||= Studio.make('beam', { ...GENS.beam.presets[big ? 0 : 1].set, far: far - HAND, angle: (f * 180 / Math.PI + 360) % 360 }), m = (far + HAND) / 2, X = Math.cos(f) * m, Y = Math.sin(f) * m; return e.draw(d).map(l => ({ ...l, f: (x, y) => l.f(x - X, y - Y) })); }
