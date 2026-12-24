'use strict';
/* The comet, after Space Dandy 7 and clips 40, 90 and 97. No outline is drawn by hand here, every shape comes from the settings and the seed.
   1. The head flies, the paint stays. The head throws off fins at uneven moments. A fin's tip stays where it was thrown off, only its root is pulled along until the fin is full. So the tail is new in every drawing and yet nothing slides.
   2. The front is round and calm. Everything behind it is torn, and every tooth points back.
   3. From then on a fin only loses: bites come in from the middle line and from behind, its outer edge is left as curled flakes. It cools from its rim inward.
   4. At the target the ball goes flat, its paint runs out sideways and back, and bites from the middle leave hooks. The tail burns out where it is.
   Inside, x runs along the flight, 0 is where it starts. Everything is turned at the end */
{
/* a fin or an arm: u runs from its root to its tip, h goes outward. put(u, h) says where that is. Steps along the front edge, a hollow torn back edge */
function fin(L, H, o, put, s) { const P = [[0, 0, -.03]], n = o.T.length, b = s;
  o.T.forEach(([u, h, d], i) => { P.push([L * u, H * h, 0], [L * (u - d), H * (h - .13 - d * .5), -.03]); });
  P.push([L, H * o.tip, .07]); o.B.forEach(([u, h, d]) => P.push([L * (u - d), H * (h + .1), .05], [L * u, H * h, .08])); P.push([L * o.foot, -H * .12, 0]);
  return P.map(([u, h, c]) => { const [x, y] = put(u, h); return [x, y, c * b]; }); }
/* the teeth of a fin, once and for all */
const teeth = (g, n, u) => { const T = [], B = []; for (let i = 0; i < n; i++) { const k = (i + g(.35, .85)) / (n + .3); T.push([k, k ** .55 * g(.8, .98), g(.03, .1) * (.5 + u)]); } const m = n > 1 ? 2 : 1; for (let i = 0; i < m; i++) B.push([mix(.93, .74, i / m) + u * g(-.06, .08), mix(.52, .12, i / m) + g(-.05, .05), g(.1, .24)]); return { T, B, tip: g(.86, 1.12), foot: g(.5, .7) }; };
const splinter = (x0, y0, x1, y1, w, at = .6) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; return ink([[x0, y0, -.02], [x0 + dx * at - nx, y0 + dy * at - ny, .01], [x1, y1, .01], [x0 + dx * (at - .08) + nx * .8, y0 + dy * (at - .08) + ny * .8, -.02]]); };
const gnaw = (f, R, less, sd) => R.length || less ? (x, y) => { let d = f(x, y); if (d > 14) return d; for (const q of R) { const v = -q(x, y); if (v > d) d = v; } return less ? d + less * (1 + .5 * Math.sin(x / 11 + y / 17 + sd) * Math.sin(y / 9 - x / 23)) : d; } : f;

function build(p) { const g = dice(p.seed), R = p.head, T = {}, u = p.uneven, life = p.life;
  T.fly = p.stays ? life + 2 : Math.max(2, Math.round(p.far / p.speed)); const v = p.stays ? p.speed : p.far / T.fly; T.loop = p.stays ? p.round : 0; T.hit = T.fly + T.loop; const P = p.stays ? p.round : 1e6, span = p.stays ? P : T.hit;
  /* when it throws off a fin, on which side, how big. The biggest never come right after each other */
  const S = []; { let t = p.stays ? g(0, .4) : .25, side = g() < .5 ? 1 : -1, last = 1, i = 0; const step = 1 / p.fins; while (t < span - (p.stays ? .3 * step : .1) && i < 400) { const r = g(), big = last < .7 && r < .45 ? g(.9, 1.1) : r < .75 ? g(.5, .7) : g(.26, .42), z = mix(big, .72, p.even); S.push({ t, s: side, z, H: p.finH * z, L: p.finL * mix(1, z, .6) * (1 + u * g(-.2, .25)), o: teeth(g, Math.max(1, Math.round(p.teeth * mix(z, 1, .3))), u), sd: g(0, 90), b: [g(.3, .5), g(.75, 1), g(.08, .3), g(.8, 1.15)], life: life * (.8 + .3 * z) * (1 + u * g(-.12, .1)) }); last = z; side = g() < .68 ? -side : side; t += step * (1 + u * g(-.6, .7)); i++; } }
  /* the first two are the push of the hand */
  if (!p.stays && p.kick && S.length > 1) { S[0].H = p.finH * p.kick; S[0].L = p.finL * 1.15; S[0].z = 1.1; S[1].H = p.finH * p.kick * .62; S[1].s = -S[0].s; }
  /* dashes: they lie along the flight, the long ones close to its line */
  const D = []; if (p.dashes) { let t = g(0, .5); while (t < span) { const near = g(); D.push({ t, y: (g() < .5 ? -1 : 1) * R * mix(1.05, 2.5, near) * p.dashOut, l: p.dashL * (g() < .28 ? g(.9, 1.3) : g(.25, .55)) * (1.15 - .5 * near), w: p.dashW * g(.6, 1.1), life: g(1.6, 4), hot: g() < .4 }); t += 1 / p.dashes * (1 + u * g(-.6, .6)); } }
  const W = [g(0, TAU), g(0, TAU), g(0, TAU)];
  /* the splash, one torn bowl: its paint runs outward along the target and then back. The ends are of different length. C: teeth on its inner side, they point back to where it came from */
  const o1 = g() < .5 ? 1 : 0, A = { tilt: (o1 ? 1 : -1) * p.tilt * g(.8, 1.2), long: [o1 ? 1.08 : .74, o1 ? .74 : 1.08], turn: [g(.92, 1.08), g(.92, 1.08)], C: Array.from({ length: p.arms }, (_, i) => ({ k: clamp((i + .5 + u * g(-.3, .3)) / p.arms, .1, .9), l: i % 3 === (o1 ? 1 : 0) ? g(.62, .85) : g(.18, .4), up: g(-.12, .12) })), N: Array.from({ length: Math.max(2, p.teeth) }, (_, i) => [clamp((i + g(.2, .8)) / Math.max(2, p.teeth), .2, .8), g(.05, .1)]), b: [g(-.25, .25), g(.5, .75), g(.5, .75), g(0, 90)] };
  const E = Array.from({ length: p.hit ? p.sparks : 0 }, (_, i) => ({ a: g(-.5, .5) + (g() < .5 ? -1 : 1) * g(.6, 2.6), r: p.hit * g(.75, 1.25), l: p.hit * (i % 4 === 0 ? g(.6, .85) : g(.16, .34)), w: p.dashW * g(.6, 1.1), life: g(2.2, p.hitLast) }));
  T.end = Math.ceil(T.hit + Math.max(life * .7, p.hit ? p.hitLast : 0)); return { p, T, S, D, W, A, E, v, P, life }; }

function draw(q, d) { const { p, T, v, P, life } = q, L = [], c = Math.cos(p.a), s = Math.sin(p.a), m = c < -.01 ? -1 : 1, R = p.head;
  /* time as it is for the paint. In the loop the same fins come round again */
  const h = d - T.hit, tH = Math.min(d, T.hit), X = v * tH + (p.stays ? 0 : R * .4), base = p.stays ? X : p.far / 2 + R * .4, sd = p.stays && d >= T.fly && h < 0 ? T.fly + (d - T.fly) % P : d;
  const put = (col, glow, f, slack = 4) => { if (f) L.push({ col, glow, slack, f: (x, y) => { return f(x * c + y * s + base, (y * c - x * s) * m); } }); };
  const list = (A, max) => { const O = []; for (const e of A) for (let t = p.stays ? e.t + Math.floor((d - e.t) / P) * P : e.t; t >= 0 && d - t < max; t -= P) { if (t > d || t >= T.hit) continue; O.push([e, d - t, v * t]); } return O; };
  /* the line it flew along. It waves a little where it is old */
  const wave = x => p.wave * R * clamp((X - x) / v / life) * (Math.sin((x - (p.stays ? X : 0)) / 61 + q.W[0]) + .5 * Math.sin((x - (p.stays ? X : 0)) / 27 + q.W[1]));
  const cold = [], hot = [], G = dice(p.seed * 7 + sd * 31);
  if (d === 0) { const f = ink([[-R * .9, -R * .1, .05], [R * .1, -R * .55, -.05], [R * 1.5, R * .1, -.03], [R * .2, R * .5, .06]]); put(p.mid, p.glowCol, f); if (p.tones > 1) put(p.light, 0, ink([[-R * .2, -R * .1], [R * .2, -R * .28], [R * 1.1, R * .06], [R * .2, R * .22]])); return L; }
  for (const [e, age, px] of list(q.S, life * 1.5)) { const k = clamp((age - p.full) / (e.life - p.full)); if (k >= 1) continue;
    const tip = px - e.L * .12, room = X - R * (age < 1 ? .3 : .85) - tip, len = Math.min(e.L, Math.max(R * .7, room)), grown = Math.min(1, .4 + .34 * age), H = e.H * grown + R * .35 * (1 - k), rx = tip + len, ax = wave(tip + len * .4) - e.s * R * .1;
    const f = ink(fin(len, H, e.o, (u, h) => [rx - u, ax + e.s * h], e.s)), B = [];
    if (k > 0) { const [a, b, z, w] = e.b, r = Math.sqrt(k); for (const [u, hh, rr, st, at] of [[a, -.05, .62 * w, 1.9, 0], [b, .22, .5, 1.5, .15], [z, .3, .5, 1.7, .3], [.62, .95, .26, 1.4, .45]]) { const n = clamp((r - at) / (1 - at)); if (n > 0) B.push(round(rx - u * len, ax + e.s * hh * H, H * rr * (.4 + .75 * n) * p.bite, { s: st, rot: -e.s * .25, seed: e.sd + u * 9, nicks: 2, deep: .12, uneven: .07 })); } }
    const g0 = gnaw(f, B, Math.max(0, k - .3) * e.H * .24, e.sd); cold.push(g0);
    /* it cools from the rim inward, from behind first */
    const by = R * .07 + e.H * .5 * clamp((age - p.cool) / 2.4), sx = R * .1 + by * .5; if (by < e.H * .42) hot.push((x, y) => { const a = g0(x, y); return a > 6 ? a : Math.max(a, g0(x - sx, y) + by * .55); }); }
  /* the body: a neck behind the head, then uneven, then a thread that breaks */
  { const n = 34, far = life * v * p.tail, P1 = [], P2 = [], x0 = h < 0 ? X - R * .3 : X, a1 = q.W[2], start = 0; for (let i = 0; i <= n; i++) { const b = i / n * far, x = x0 - b; if (x < start - R * .5) break; const age = b / v + Math.max(0, h), z = age / life / p.tail, w = x - (p.stays ? v * Math.floor(d / P) * P : 0), nz = .5 * Math.sin(w / 19 + a1) + .35 * Math.sin(w / 8.3 + a1 * 3); if (z > 1) continue; const r = R * (mix(p.neck, p.body, clamp((b - R * 1.5 * p.long) / R / 1.6)) * (z < .12 ? 1 : 1 + .4 * nz) * (1 - z) ** .9) * (h > 0 ? clamp((b - (h - 1) * v * .7) / v) : 1) * clamp((x - start + R * .5) / v / 1.3) ** .7 - R * .7 * Math.max(0, z - .35) * (.75 + .9 * nz) - .3, y = wave(x); P1.push([x, y, r]); P2.push([x, y, r - R * .07 - R * 1.1 * Math.max(0, z - p.cool / life)]); } if (P1.length > 1) { cold.push(line(P1)); hot.push(line(P2)); } }
  /* the head: clean and round in front, open behind */
  if (h < 0) { const st = p.long, big = G(.55, 1.1) * p.roll, small = G(-.1, .3) * p.roll, up = G() < .5, bl = r => { const N = [], n = 14, a0 = Math.PI * .5; for (let i = 0; i <= n; i++) { const a = -a0 + 2 * a0 * i / n; N.push([X + (a < -1.57 || a > 1.57 ? 1.4 : 1) * Math.cos(a) * r * st, Math.sin(a) * r]); }
      /* paint rolls off its shoulders: a big hook on one side, a small one on the other */
      const hook = (k, s) => [[X - R * .3 * st, s * r * (1 + .1 * k)], [X - R * (.75 + 1.15 * k) * st, s * r * (.93 + .5 * k)], [X - R * (.62 + .5 * k) * st, s * r * (.92 + .1 * k)], [X - R * (.75 + .72 * k) * st, s * r * (.78 + .12 * k)], [X - R * (.5 + .12 * k) * st, s * r * .74]], A = hook(up ? big : small, 1), B = hook(up ? small : big, -1), at = (v, b) => [...v, b];
      N.push(at(A[0], -.04), at(A[1], .06), at(A[2], 0), at(A[3], .08), at(A[4], 0), [X - R * .85 * st, r * .4, .05], [X - R * 1.8 * st, 0, .05], [X - R * .85 * st, -r * .4, 0], at(B[4], .08), at(B[3], 0), at(B[2], .06), at(B[1], -.04), at(B[0], 0)); return ink(N); }; const f = bl(R); (p.tones > 2 ? hot : cold).push(f); }
  /* dashes left in the air */
  { const O = [], I = []; for (const [e, age, px] of list(q.D, 5)) { const k = age / e.life; if (k >= 1 || age < .3) continue; const l = e.l * Math.min(1, .5 + age * .5) * (1 - k * .75), x = px - e.l * .3, f = splinter(x - l * .5, e.y, x + l * .5, e.y, e.w * (1 - k * .6) * Math.min(1, l / 48), .68); O.push(f); if (e.hot && k < .5) I.push(f); } if (O.length) put(p.dark, p.glowCol2, any(O)); if (I.length) put(p.mid, 0, any(I)); }
  if (cold.length) put(p.tones > 2 ? p.dark : p.mid, p.tones > 2 ? p.glowCol2 : p.glowCol, any(cold)); if (p.tones > 2 && hot.length) put(p.mid, p.glowCol, any(hot));
  /* the light: a drop in the head that runs into one straight line */
  if (p.tones > 1 && h < 3) { const N = [], O = [], far = v * p.core, n = 30, hh = Math.max(0, h), k = 1 - hh / 3, a = G(0, 9), st = p.long; for (let i = 0; i <= n; i++) { const z = i / n, b = R * .7 + z * far, x = X - b; if (x < -R * .4) break; N.push([x, wave(x) * .8, k * (R * mix(.2, .1, z) * (1 + .55 * Math.sin(b / 23 + a) + .3 * Math.sin(b / 7.3 + a * 2)) - R * .13 * z * z - .2) * (h < 0 ? 1 : clamp((b - hh * v * .6) / v + .1))]); } O.push(line(N));
    if (h < 0) { const e = G(-1, 1) > 0 ? 1 : -1, t = G(1.5, 2.1), w = G(1.1, 1.5); const Q = []; for (let i = 0; i <= 10; i++) { const u = -1.75 + 3.5 * i / 10; Q.push([X + R * st * (.2 + .69 * Math.cos(u)), R * (.6 * Math.sin(u) + .13 * e)]); } Q.push([X - R * st * w, R * .5, .05], [X - R * st * .7, R * .22, 0], [X - R * st * t, e * R * .06, 0], [X - R * st * .62, -R * .25, .05], [X - R * st * G(1, 1.4), -R * .46, 0]); O.push(ink(Q));
      for (let i = 0; i < 2; i++) { const x = X - R * 1.6 - G(0, .8) * far, l = R * G(.8, 1.9), y = (i ? -1 : 1) * R * G(.16, .34); if (x - l > 0) O.push(splinter(x - l, y + wave(x - l), x, y * .7 + wave(x), R * G(.05, .1), .7)); } }
    const F = any(O), C = any([...cold, ...hot]); put(p.light, 0, (x, y) => { const a = F(x, y); return a > 8 ? a : Math.max(a, C(x, y) + 1.2); }); }
  if (h >= 0 && p.hit) { const a = q.A.tilt, ca = Math.cos(a), sa = Math.sin(a); splash(q, h, X, (col, glow, f, sl) => put(col, glow, (x, y) => f(X + (x - X) * ca + y * sa, y * ca - (x - X) * sa), sl)); } return L; }
/* outside: round, with small steps that run toward its ends. Inside: torn */
function bowl(A, H, X, curl, h) { const G = dice(h * 7 + 3), P = [], Q = [], n = 16, a1 = 1.95 * A.turn[0] * curl, a0 = -1.95 * A.turn[1] * curl, cx = X - H * .46, at = (a, r) => { const m = a > 0 ? A.long[0] : A.long[1]; return [cx + Math.cos(a) * H * .6 * r, Math.sin(a) * H * r * m]; }, thick = t => (h === 1 ? .95 : .78) * Math.sin(Math.PI * clamp(t)) ** 1.25;
  for (let i = 0; i <= n; i++) { const t = i / n, a = mix(a0, a1, t); P.push([t, ...at(a, 1 + .12 * Math.abs(t - .5) ** 2 * 4)]); } for (const [t, d] of A.N) { const a = mix(a0, a1, t), s = t > .5 ? 1 : -1; P.push([t + s * .012, ...at(a, 1 + d * .9)], [t + s * .03, ...at(a + s * .05, 1 - d * .35)]); } P.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < n; i++) { const t = i / n; Q.push([t, ...at(mix(a0, a1, t), 1 - thick(t))]); } for (const o of A.C) { const a = mix(a0, a1, o.k), [x, y] = at(a, 1 - thick(o.k)), l = H * o.l * (h === 1 ? .7 : 1) * (.6 + .4 * Math.sin(Math.PI * o.k)); Q.push([o.k - .045, x + H * .06, y - H * .1], [o.k, x - l, y * 1.12 + o.up * H], [o.k + .045, x + H * .06, y + H * .1]); } Q.sort((a, b) => b[0] - a[0]);
  const L = [...P, ...Q].map(q => [q[1], q[2]]); return boxed(poly(L), L); }
const bell = (t, m, w) => Math.exp(-(((t - m) / w) ** 2));

function splash(q, h, X, put) { const { p } = q, H = p.hit, g = dice(p.seed * 3 + h * 17), R = p.head, sg = q.A.tilt > 0 ? 1 : -1;
  if (h === 0) { /* flat against the target: tall, narrow, both ends already bent back */ const a = 1 + p.uneven * g(-.1, .25), b = 1 + p.uneven * g(-.25, .05), r = Math.max(R * 1.5, H * .5), f = ink([[X + r * .42, 0, -.08], [X + r * .1, r * .85 * a, .03], [X - r * .55, r * 1.45 * a, .1], [X - r * .22, r * .8, 0], [X - r * .42, r * .72, .06], [X - r * .5, r * .1, 0], [X - r * .95, -r * .06, .05], [X - r * .45, -r * .3, 0], [X - r * .5, -r * .8 * b, .02], [X - r * .22, -r * .82 * b, .05], [X - r * .45, -r * 1.3 * b, .06], [X + r * .12, -r * .8 * b, -.08]].map(([x, y, c]) => [x, y * sg, c * sg])); put(p.tones > 2 ? p.dark : p.mid, p.glowCol, f); if (p.tones > 2) put(p.mid, 0, (x, y) => Math.max(f(x, y) + 2, f(x - 5, y) + 2)); if (p.tones > 1) put(p.light, 0, (x, y) => Math.max(f(x, y) + r * .13, f(x - r * .1, y))); return; }
  const e = (h - 2) / p.hitLast; if (e < 1) { const grow = h === 1 ? .74 : 1, all0 = bowl(q.A, H * grow, X, p.curl * (h === 1 ? .8 : 1), h), k = clamp(e * 1.05 + .2), B = [], o = q.A.b, Y = [H * q.A.long[1], H * q.A.long[0]];
    /* the first bite comes from behind and goes through the middle, where the ball was. Then one into each half, from its inner side */
    if (h >= 2) { B.push(round(X - H * .3, H * o[0], H * (.24 + .3 * clamp((h - 2) * .62) + .12 * k) * p.bite, { s: 1.35, rot: o[0], seed: o[3], nicks: 3, deep: .14, uneven: .09 })); for (const m of [1, -1]) { const y = Y[m > 0 ? 1 : 0], n = clamp((k - .28) / .5), z = clamp((k - .5) / .5); if (n > 0) B.push(round(X - H * .42, m * y * o[m > 0 ? 1 : 2], H * (.12 + .24 * n) * p.bite, { s: 1.5, rot: -m * .5, seed: o[3] + m * 5, nicks: 2, deep: .13, uneven: .08 })); if (z > 0) B.push(round(X + H * .02, m * y * .82, H * .22 * z * p.bite, { s: 1.4, rot: m * 1.9, seed: o[3] + m * 9, nicks: 2, deep: .12 })); } }
    const all = gnaw(all0, B, Math.max(0, e - .2) * H * .24, p.seed); put(p.tones > 2 ? p.dark : p.mid, p.tones > 2 ? p.glowCol2 : p.glowCol, all, 6); const by = H * (.012 + .2 * Math.max(0, e)); if (p.tones > 2 && e < .7) put(p.mid, p.glowCol, (x, y) => { const a = all(x, y); return a > 6 ? a : Math.max(a, all(x - H * .035, y) + by); }, 6);
    /* the light lies where the ball went in, and runs out along the bowl */
    if (p.tones > 1 && h < 5) { const z = h - 1, lit = all0; put(p.light, 0, (x, y) => { const a = all(x, y); return a > 6 ? a : Math.max(a + H * (.05 + .035 * z), Math.min(a + 40, all(x - H * .1 - H * .06 * Math.sin(y / H * 11 + z), y) + 2), Math.min(a + 40, all(x + H * (.05 + .05 * z), y) + 2)); }, 6); } }
  const N = []; for (const o of q.E) { const k = (h - .5) / o.life; if (k >= 1) continue; const l = o.l * (1 - .7 * k), r = o.r * (h === 1 ? .75 : 1), c = Math.cos(o.a), s = Math.sin(o.a); N.push(splinter(X + c * (r - l * .5), s * (r - l * .5), X + c * (r + l * .5), s * (r + l * .5), o.w * (1 - .6 * k) * Math.min(1.2, l / 40), .4)); } if (N.length) put(h < 3 ? p.mid : p.dark, p.glowCol2, any(N)); }

Studio.add({ key: 'comet', name: 'Comet', holds: 1, view: [-330, -330, 330, 330], common: { angle: 0, glow: 90 },
  params: [
    { id: 'far', group: 'Force', name: 'Distance to the target', min: 160, max: 520, step: 10, def: 440, unit: ' units', main: 1, rnd: [340, 460] },
    { id: 'speed', group: 'Force', name: 'Speed of the flight', min: 20, max: 110, step: 2, def: 50, unit: ' units', main: 1, rnd: [36, 64], help: 'How far it gets in one drawing. The tail gets longer with it' },
    { id: 'uneven', group: 'Force', name: 'How uneven', min: 0, max: 100, step: 5, def: 65, unit: '%', rnd: [40, 100] },
    { id: 'kick', group: 'Force', name: 'Push of the hand', min: 0, max: 200, step: 5, def: 115, unit: '%', rnd: [60, 160], help: 'How big the first fins are' },
    { id: 'head', group: 'Shape', name: 'Radius of the head', min: 6, max: 60, step: 1, def: 21, unit: ' units', main: 1, rnd: [14, 34] },
    { id: 'long', group: 'Shape', name: 'Length of the head', min: 80, max: 220, step: 5, def: 120, unit: '%', rnd: [100, 180] },
    { id: 'roll', group: 'Shape', name: 'Paint rolls off the head', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [40, 140] },
    { id: 'neck', group: 'Shape', name: 'Width of the neck', min: 10, max: 90, step: 2, def: 42, unit: '%', rnd: [28, 60] },
    { id: 'body', group: 'Shape', name: 'Width of the tail', min: 10, max: 160, step: 5, def: 75, unit: '%', rnd: [50, 110] },
    { id: 'fins', group: 'Shape', name: 'Fins it throws off', min: 30, max: 300, step: 10, def: 130, unit: '%', main: 1, rnd: [80, 200], help: '100 is one in every drawing' },
    { id: 'finH', group: 'Shape', name: 'Height of the fins', min: 6, max: 110, step: 1, def: 46, unit: ' units', main: 1, rnd: [26, 60] },
    { id: 'finL', group: 'Shape', name: 'Length of the fins', min: 20, max: 260, step: 5, def: 105, unit: ' units', rnd: [75, 160] },
    { id: 'mix', group: 'Shape', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 40] },
    { id: 'teeth', group: 'Shape', name: 'Teeth on a fin', min: 1, max: 7, step: 1, def: 3, rnd: [2, 5] },
    { id: 'wave', group: 'Shape', name: 'Tail waves', min: 0, max: 100, step: 5, def: 25, unit: '%', rnd: [0, 60] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 30, max: 160, step: 5, def: 100, unit: '%', main: 1, rnd: [75, 125] },
    { id: 'dashes', group: 'Hooks and scraps', name: 'Dashes along the flight', min: 0, max: 50, step: 1, def: 12, main: 1, rnd: [0, 30], help: '10 is one in every drawing' },
    { id: 'dashL', group: 'Hooks and scraps', name: 'Length of the dashes', min: 10, max: 180, step: 5, def: 60, unit: ' units', rnd: [35, 100] },
    { id: 'dashW', group: 'Hooks and scraps', name: 'Thickness of the dashes', min: 1, max: 14, step: 1, def: 4, unit: ' units', rnd: [2, 6] },
    { id: 'dashOut', group: 'Hooks and scraps', name: 'How far out they are', min: 30, max: 250, step: 5, def: 100, unit: '%', rnd: [70, 150] },
    { id: 'hitOn', group: 'Parts', name: 'Hit', on: 1, def: 1 },
    { id: 'hit', group: 'Parts', name: 'Size of the hit', min: 20, max: 180, step: 2, def: 74, unit: ' units', main: 1, rnd: [50, 110] },
    { id: 'arms', group: 'Parts', name: 'Points inside the hit', min: 1, max: 9, step: 1, def: 4, rnd: [2, 7] },
    { id: 'curl', group: 'Parts', name: 'It bends back', min: 40, max: 135, step: 5, def: 100, unit: '%', rnd: [70, 125] },
    { id: 'tilt', group: 'Parts', name: 'It tips to one side', min: 0, max: 60, step: 1, def: 17, unit: '°', rnd: [8, 30] },
    { id: 'sparks', group: 'Parts', name: 'Dashes from the hit', min: 0, max: 20, step: 1, def: 6, rnd: [0, 12] },
    { id: 'stays', group: 'Timing', name: 'Flies as long as the ability', on: 1, def: 0, help: 'The head stays in the middle and the game moves it' },
    { id: 'round', group: 'Timing', name: 'Drawings before it repeats', min: 6, max: 30, step: 1, def: 12, rnd: [8, 16], help: 'While it lasts, the same fins come back after this many' },
    { id: 'life', group: 'Timing', name: 'Drawings a fin lives', min: 2, max: 14, step: 1, def: 7, main: 1, rnd: [4, 7], help: 'Makes the tail longer' },
    { id: 'full', group: 'Timing', name: 'Drawings before the first bite', min: 1, max: 6, step: 1, def: 3, rnd: [1, 3] },
    { id: 'hitLast', group: 'Timing', name: 'Drawings the hit breaks', min: 2, max: 16, step: 1, def: 6, rnd: [4, 9] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'core', group: 'Tones and color', name: 'Length of the light line', min: 0, max: 80, step: 1, def: 26, rnd: [12, 40], help: '10 is as far as it flies in one drawing' },
    { id: 'cool', group: 'Tones and color', name: 'Drawings until it cools', min: 0, max: 10, step: 1, def: 3, rnd: [2, 5] },
    { id: 'light', group: 'Tones and color', name: 'Head and line', color: 1, def: '#fffbe0' },
    { id: 'mid', group: 'Tones and color', name: 'Hot part', color: 1, def: '#ffb524' },
    { id: 'dark', group: 'Tones and color', name: 'Cooled part', color: 1, def: '#f0441f' },
    { id: 'glowCol', group: 'Glow', name: 'Glow of the hot part', color: 1, def: '#d94c0e' },
    { id: 'glowCol2', group: 'Glow', name: 'Glow of the cooled part', color: 1, def: '#c4201a' }
  ],
  presets: [{ name: 'Small', set: {} }, { name: 'Big', set: { head: 34, finH: 70, finL: 150, fins: 150, teeth: 4, life: 8, dashes: 24, dashL: 85, dashW: 5, hit: 120, arms: 5, sparks: 11, hitLast: 8, kick: 135 } }, { name: 'Keeps flying', set: { stays: 1 } }, { name: 'Bolt', set: { head: 13, long: 210, speed: 62, finH: 26, finL: 130, fins: 90, teeth: 2, body: 60, roll: 60, wave: 0, hit: 58, arms: 3, dashes: 20, dashL: 85, light: '#ffffff', mid: '#7fe9ff', dark: '#2f6bff', glowCol: '#2aa8ff', glowCol2: '#2340e0' } }],
  make(p) { const q = { ...p, uneven: p.uneven / 100, kick: p.kick / 100, long: p.long / 100, neck: p.neck / 100, body: p.body / 100, roll: p.roll / 100, fins: p.fins / 100, even: p.mix / 100, wave: p.wave / 100, bite: p.biteSize / 100, dashes: p.dashes / 10, dashOut: p.dashOut / 100, hit: p.hitOn ? p.hit : 0, curl: p.curl / 100, tilt: p.tilt * Math.PI / 180, core: p.core / 10, tail: 1 }, e = build(q); return { n: e.T.end, ...(p.stays ? { loop: [e.T.fly, e.T.hit - 1] } : {}), draw: d => draw(e, d) }; }
});
}
