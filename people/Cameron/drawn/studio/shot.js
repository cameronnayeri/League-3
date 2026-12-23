'use strict';
/* The energy shot and its hit, after Sarkisov's GIFs 8, 11, 13, 14 and 16. No outline is drawn by hand here, every shape comes from the settings and the seed.
   1. A pointed seed, full in 2 or 3 drawings, a new outline in each. All points lean the way of the push.
   2. From then on paint is only taken away: round bites come in over the edge, the big ones first and from behind, so a head stays on a thin neck.
   3. Hooks stay: strips along the inside of the outline, at its points. They keep the bend of the shape they came from and get thinner where they are.
   4. The light tone is the paint that still has paint in front of it and behind it, so it ends in points along the push.
   5. Big has more parts after each other: something gathers, the flash at the hand, the spear, a sliver that flies, the hit, dust.
   The middle of the picture is halfway between the hand and the target. Inside, everything is drawn for a push to the right and turned at the end */
{
const UNIT = .48; // inner units are smaller than game units
const any = (...F) => (x, y) => { let m = FAR; for (const f of F) { const d = f(x, y); if (d < m) m = d; } return m; };
/* an outline: [x, y] is a sharp corner, [x, y, 1] lies in a curve */
function curve(P, m = 7) { const n = P.length, L = [], tan = i => { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return p[2] ? [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2] : null; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; L.push([a[0], a[1]]); let s = tan(i), e = tan((i + 1) % n); if (!s && !e) continue; const d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d);
    const fit = t => { const l = Math.hypot(...t) || 1, k = Math.min(1, len * 1.2 / l); return [t[0] * k, t[1] * k]; }; s = s ? fit(s) : null; e = e ? fit(e) : null; s ||= [1.5 * d[0] - e[0] / 2, 1.5 * d[1] - e[1] / 2]; e ||= [1.5 * d[0] - s[0] / 2, 1.5 * d[1] - s[1] / 2];
    for (let j = 1; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; L.push([h[0] * a[0] + h[1] * s[0] + h[2] * b[0] + h[3] * e[0], h[0] * a[1] + h[1] * s[1] + h[2] * b[1] + h[3] * e[1]]); } }
  return L; }
const body = P => { const L = curve(P); return boxed(poly(L), L); };
/* the light tone: the same silhouette again, smaller, with pointed nicks that run the way of the push. head: from this x on it stops, in points */
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const saw = (v, r) => { const q = v / r, i = Math.floor(q), u = q - i; return [u, i]; };
/* it is the paint that still has paint in front of it and behind it. How far one has to look changes in steps from row to row, so ends and slopes break into points and long sides stay calm */
const inner = (f, { by = 6, back = 34, front = 62, row = 23, seed = 1, head = 1e4 } = {}) => (x, y) => { const d = f(x, y); if (d > 0) return d + by; const v = y + 7 * Math.sin(x / 60 + seed), [u, i] = saw(v + seed * 5, row), [w, j] = saw(v * 1.0 + seed * 11 + 9, row * 1.35), k = back * (.15 + .85 * u) * (.35 + hash(i, seed)), l = front * (.12 + .88 * (1 - w)) * (.3 + hash(j, seed + 5));
  return Math.max(d + by, Math.min(d + 60, f(x - k, y) + 2), Math.min(d + 60, f(x + l, y) + 2), x - head + 80 * Math.abs(u - .4)); };
/* gets thinner, unevenly, so a piece splits before it is gone */
const thin = (f, less) => less ? (x, y) => { const d = f(x, y); return d > 9 ? d : d + less * (1 + .45 * Math.sin(x / 17 + y / 29) * Math.sin(y / 13 - x / 41)); } : f;
/* ---------- 1. the spear: k = how far it has grown, 0 to 1 ---------- */
function spear(p, g, k, stage, form) { const L = p.long / UNIT * form.l, W = p.wide / UNIT * form.w, u = p.uneven, full = stage === 'full', late = stage === 'late', j = a => 1 + u * g(-a, a);
  /* the points at the sides: the first two are the shoulders, the others are smaller and sit between them and the front */
  const G = dice(p.seed + 5), B = [[], []]; for (let i = 0; i < p.barbs; i++) { const top = (i + (p.seed % 2)) % 2, main = i < 2, /* never right across from each other, or the spear looks like a sword */ x = main ? clamp(p.where + (i ? -1 : 1) * (p.seed % 3 ? 1 : -1) * G(.075, .12) + u * G(-.04, .04), .1, .84) : G() < .4 ? p.where * G(.3, .62) : p.where + (.86 - p.where) * G(.3, .8), h = main ? (i ? .8 : 1.12) * (1 + u * G(-.12, .12)) : G(.62, .85); if (B[top].some(b => Math.abs(b[0] - x) < .09)) continue; B[top].push([x, h, main]); }
  const side = (s, top) => { const P = [[L * .015, s * W * .14], [L * .07, s * W * .24 * j(.3), 1]]; let last = .07; for (const [bx, h, main] of [...B[top]].sort((a, b) => a[0] - b[0])) { const x = bx * L, H = W * h * j(.14), lean = p.lean * L * (late ? -.05 : full ? .12 : 1) * j(.4), flat = main && (full || late) ? .055 * L * j(.4) : 0, root = Math.max(last + .02, bx - (main ? .17 : .08));
        if (main) P.push([x * .55, s * W * .34 * j(.2), 1]); P.push([x - (x - root * L) * .5, s * H * (main ? .6 : .68), 1]); if (late && main) P.push([x - .02 * L, s * H * .9, 1]); P.push([x + lean, s * H]); if (flat) P.push([x + lean + flat, s * H * .92]); const e = Math.min(.95, bx + (main ? .11 : .05)); P.push([Math.max(e * L, x + (lean > 0 ? .012 * L : 0)), s * W * Math.max(p.neck, .1) * (main ? 1.18 : 1.05) * j(.1), 1]); last = e; }
    if (last < .8) P.push([L * (last + .86) / 2, s * W * p.neck * j(.12), 1]); return P; };
  const T = side(1, 1), D = side(-1, 0), n = W * p.neck, w = p.blunt, tilt = n * .3 * u * G(-1, 1.4);
  const front = full && w > .02 ? [[L * .9, n * (.7 + .5 * w)], [L * (1.0 - .02), n * .3 * w + tilt], [L * .975, -n * .1], [L * .93, -n * .22], [L * .94, -n * (.3 + .4 * w)]]
    : late ? [[L * .93, n * .8], [L * 1.02, n * .42 + tilt], [L * .955, n * .2, 1], [L * .92, -n * .15, 1], [L * .935, -n * .62], [L * .89, -n * .74]]
    : [[L * .78, n * .62], [L, n * .12 + tilt], [L * .77, n * .14], [L * .7, -n * .12], [L * .8, -n * .3], [L * .68, -n * .52, 1]];
  return curve([[0, 0], ...T, ...front, ...D.reverse()]); }

/* ---------- 2. the flame: an arc that opens forward, thick at the back, with steps in its edge ---------- */
function flame(p, g, k) { if (!p.flame) return null; const R = p.flame / UNIT * k, a1 = Math.PI * p.open * 1.12, a0 = -Math.PI * p.open * .95, n = 13, G = dice(p.seed + 11), O = [], I = [], N = new Map(); for (let i = 0; i < p.nicks; i++) N.set(1 + Math.floor(G(0, 1) * (n - 3)), G() < .55 ? 1 : 0);
  const fat = t => p.flameW * 2 * R * Math.sin(Math.PI * t) ** .75 * (.62 + .55 * (1 - t)), cx = R * .62;
  for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI + mix(a0, a1, t) * -1, w = 1 + p.uneven * .1 * Math.sin(t * 9 + p.seed), r = R * w * (1 + .25 * (1 - t) ** 3), c = Math.cos(a), s = Math.sin(a), f = Math.max(0, fat(t)); const at = q => [cx + c * q * 1.0, s * q]; const nick = N.get(i);
    if (nick === 1) { O.push(at(r * 1.03)); O.push([...at(r * .9)]); } else O.push(i === 0 || i === n ? at(r) : [...at(r), 1]); if (i && i < n) { if (nick === 0) { I.push(at(r - f * 1.12)); I.push(at(r - f * .8)); } else I.push([...at(r - f), 1]); } }
  const Q = [...O, ...I.reverse()], arc = body(Q); if (!p.kick) return Object.assign(arc, { P: curve(Q) }); const l = R * p.kick, x = cx - R * .62, y = -R * .82, tail = stroke(bend(x + R * .55, y - R * .12, x - l * .35, y - R * .5, x - l, y + R * .28, t => R * .17 * Math.sin(Math.PI * Math.min(1, t * .85 + .15)) ** .8 * (1 - t) ** .35 - .5));
  return Object.assign((X, Y) => smin(arc(X, Y), tail(X, Y), 9), { P: curve(Q) }); }

/* ---------- 3. bites, packed into a shape. When they grow until they touch, what is left between them has hollow sides and sharp ends ---------- */
function pack(p, f, box, seed, { unit, from = -1, n = p.bites, stretch = p.stretch, big = p.bite, edge = .08 } = {}) { const g = dice(seed), [x0, x1, y0, y1] = box, B = []; let tries = 0;
  while (B.length < n && tries++ < 3000) { const q = B.length / n, r = unit * big * mix(1, .16, p.mixed * (q ** .6)) * g(.8, 1.15), x = g(x0, x1), y = g(y0, y1), d = f(x, y); /* it always comes in over the edge, never a hole in the middle */ if (d > r * .72 || d < -r * edge) continue; if (B.some(b => Math.hypot((b.x - x) / stretch, b.y - y) < (b.r + r) * .86)) continue; const u = (x - x0) / (x1 - x0), along = from < 0 ? u : 1 - u;
    B.push({ x, y, r, at: mix(g(0, .6), along * .75, p.behind) + .12 * q * p.mixed, rot: g(-.12, .12), s: g(0, 90) }); }
  return B; }
/* 4. hooks: what the last bites leave. A few spots on the outline are kept, as far from each other as they can be, its points first. Between two of them one round bite comes in over the edge and eats through most of the shape there. What is left at a spot stands between two round bites: a hook, sharp at its ends, hollow at its sides */
function gaps(p, P, f, seed, { unit, n = p.hooks, tips = 1 } = {}) { const g = dice(seed), N = P.length; if (N < 4) return []; n = Math.max(2, n); let area = 0; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; } const way = area > 0 ? 1 : -1, near = i => P[(i % N + N) % N], far2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const C = P.map((q, i) => { let a = q, b = q; for (let k = 1; k < N && far2(a, q) < unit * .22; k++) a = near(i - k); for (let k = 1; k < N && far2(b, q) < unit * .22; k++) b = near(i + k); const u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], turn = (u[0] * v[1] - u[1] * v[0]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1) * way; return { i, q, w: 1 + tips * 1.6 * Math.max(0, turn) + g(0, .5) * p.uneven }; });
  const pick = [C.reduce((a, b) => b.w > a.w ? b : a)]; while (pick.length < n) { let best = null, m = -1; for (const c of C) { const d = Math.min(...pick.map(o => Math.hypot(o.q[0] - c.q[0], (o.q[1] - c.q[1]) * 1.25))) * c.w; if (d > m) { m = d; best = c; } } if (!best || m < unit * .25) break; pick.push(best); }
  pick.sort((a, b) => a.i - b.i); const B = [], x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0]));
  pick.forEach((c, k) => { const e = pick[(k + 1) % pick.length], M = ((e.i - c.i + N) % N) || N; let len = 0; const S = [0]; for (let i = 1; i <= M; i++) S.push(len += far2(near(c.i + i), near(c.i + i - 1))); if (len < unit * .3) return;
    /* a long stretch gets two or three bites, one clearly bigger */
    const parts = clamp(Math.round(len / (unit * 2.6)), 1, 3), cut = [0]; for (let i = 1; i < parts; i++) cut.push(i / parts + g(-.16, .16) * p.uneven); cut.push(1);
    for (let i = 0; i < parts; i++) { const at = v => { let j = S.findIndex(z => z >= v * len); return near(c.i + Math.max(0, j)); }, m = at((cut[i] + cut[i + 1]) / 2), a = at(cut[i]), z = at(cut[i + 1]), chord = Math.max(far2(a, z), unit * .25), tx = (z[0] - a[0]) / (far2(a, z) || 1), ty = (z[1] - a[1]) / (far2(a, z) || 1), nx = -ty * way, ny = tx * way;
      let deep = 0; while (deep < unit * 3 && f(m[0] + nx * (deep + 3), m[1] + ny * (deep + 3)) < 0) deep += 3; const reach = Math.max(unit * .12, deep * (.92 - p.hookW * 1.2) * (1 + p.uneven * g(-.22, .22))), half = chord * .5 * clamp(1.24 - .22 * p.hookL, .5, 1.2) * (1 + p.uneven * g(-.12, .12)), u = (m[0] - x0) / (x1 - x0 || 1), out = reach * .25;
      B.push({ x: m[0] - nx * out, y: m[1] - ny * out, r: reach + out, k: clamp(half / (reach + out), .35, 5), rot: Math.atan2(ty, tx) + g(-.22, .22) * p.uneven, at: mix(g(0, .6), u * .75, p.behind), s: g(0, 90) }); } });
  return B; }
/* the last bites: wherever a lump is still left, one more comes in from above or below and a little from behind, so it ends as a crescent and never as a ring */
function lumps(p, f, box, B, seed, { unit, n = 5 }) { const g = dice(seed), [x0, x1, y0, y1] = box, h = Math.max(2.5, unit * .08), out = [...B], G = []; const F = B.map(b => round(b.x, b.y, b.r * 1.04, { s: b.k ?? p.stretch, rot: b.rot, seed: b.s, nicks: 0 }));
  for (let x = x0; x <= x1; x += h) for (let y = y0; y <= y1; y += h) { let d = f(x, y); if (d > -h) continue; for (const q of F) { d = Math.max(d, -q(x, y)); if (d > -h) break; } if (d < -h) G.push([x, y, -d]); }
  for (let i = 0; i < n; i++) { let m = null; for (const q of G) if (!m || q[2] > m[2]) m = q; if (!m || m[2] < unit * (.1 + .16 * p.hookW)) break; const [x, y, d] = m, up = g() < .5 ? 1 : -1, r = d * mix(1.6, 1.2, p.hookW), b = { x: x - d * .4, y: y + up * d * .9, r, k: 1.35, rot: up * -.35, side: up, at: g(.85, 1), s: g(0, 90) }; out.push(b); const q = round(b.x, b.y, r, { s: b.k, rot: b.rot, seed: b.s, nicks: 0 }); for (const v of G) v[2] = Math.min(v[2], q(v[0], v[1])); }
  return out; }
/* t: 0 before the first bite, 1 when they touch and only the hooks are left. thinner: how much the hooks have lost */
const eaten = (f, B, t, thinner, stretch) => { const R = B.map(b => { const k = clamp((t - b.at * .7) / .45, 0, 1); return k > .02 ? round(b.x, b.y + (b.side || 0) * b.r * (1 - k), b.r * (1.04 * k ** .55 + Math.max(0, t - 1.2) * .3), { s: b.k ?? stretch, rot: b.rot, seed: b.s, nicks: 2, deep: .1, uneven: .06 }) : null; }).filter(Boolean);
  const rest = (x, y) => { let d = f(x, y); if (d > 14) return d; for (const q of R) d = Math.max(d, -q(x, y)); return d; }; return thin(rest, thinner); };

/* ---------- 5. the hit ---------- */
function hitForm(p, i) { const g = dice(p.seed * 3 + i * 17), H = p.hit / UNIT * .92, u = p.uneven, j = a => 1 + u * g(-a, a), P = [];
  if (i < p.flat) { const k = (i + 1) / p.flat, spread = H * mix(.34, .95, k), waist = H * mix(.2, .46, k), b = p.flat < 2 ? 0 : k - .5; /* tall and narrow: four corners pulled out, hollow sides */
    P.push([-H * mix(.75, 1.15, k), H * 1.12 * j(.1)], [-H * .62, H * .72, 1], [-H * .42, H * .9 * j(.1)], [-H * .1, H * .7, 1], [spread * .9 * j(.2), H * .92 * j(.1)]);
    if (b > 0) { const n = Math.max(1, Math.round(p.blades * .6)); P.push([H * .1, H * .5, 1]); for (let q = 0; q < n; q++) { const y = H * mix(.38, -.38, n < 2 ? .5 : q / (n - 1)); P.push([H * .52 * j(.35), y * 1.1 + H * .05], [-H * .02, y - H * .12, 1]); } } else P.push([-H * .62 + waist * 1.6, 0, 1]);
    P.push([-H * .02, -H * .55, 1], [spread * .95 * j(.2), -H * .8 * j(.1)], [H * .04, -H * .84], [-H * .4, -H * .86 * j(.08)], [-H * mix(.8, 1.15, k), -H * 1.18 * j(.1)], [-H * .72, -H * .58, 1], [-H * .62, 0, 1]); }
  else { const n = p.blades, L = p.blade / UNIT, long = Math.floor(g(0, .6) * n), z = i - p.flat; P.push([-H * 1.2, H * .06 * g(-1, 1)], [-H * .95, H * .36, 1], [-H * .6, H * .58 * j(.1), 1], [-H * .6 + H * .1 * z, H * .92 * j(.1)], [-H * .2, H * .72, 1]);
    /* blades: one is the longest, all go the way of the push and open a little */
    for (let q = 0; q < n; q++) { const v = n < 2 ? 0 : 1 - 2 * q / (n - 1), l = L * (q === long ? 1 : g(.35, .72)) * (1 - .12 * Math.abs(v)), y = H * .62 * v, a = v * p.fan; if (q) P.push([H * .1 * j(.6), y + H * .62 / n, 1]); P.push([l * .45 * Math.cos(a), y + l * .45 * Math.sin(a) + H * .1, 1], [l * Math.cos(a), y + l * Math.sin(a) * .9]); if (g() < .35) P.push([l * .72, y + l * .72 * Math.sin(a) * .9 - H * .05]); }
    P.push([H * .05, -H * .78, 1], [-H * .3, -H * .84], [-H * .62, -H * 1.18 * j(.12)], [-H * .66, -H * .62, 1], [-H * .92, -H * .24, 1]); }
  return curve(P); }

/* ---------- put together ---------- */
function build(p) { const W = p.wide / UNIT, L = p.long / UNIT, K = [], box = P => [Math.min(...P.map(q => q[0])), Math.max(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[1]))], outline = P => { const f = poly(P), [a, b, c, d] = box(P); return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - d); return m > 12 ? m : f(x, y); }; };
  const T = { shot: p.gather ? p.gather + p.gatherGap : 0 }; T.full = T.shot + p.grow; T.bite = T.full + p.hold; T.left = T.bite + p.eat; T.gone = T.left + p.scraps; T.leave = T.full; T.hit = T.leave + p.flight; T.hitGone = T.hit + p.flat + p.hitEat; T.dust = T.shot + 2; T.dustGone = p.dust ? T.dust + 4 + p.dustEat : 0; T.end = Math.max(T.gone, p.hit ? T.hitGone : 0, T.dustGone);
  /* a new outline in every drawing while it grows, then one body to the end */
  const S = []; for (let i = 1; i <= p.grow; i++) { const k = i / p.grow, full = i === p.grow; S[i] = outline(spear(p, dice(p.seed + i * 3), k, full ? 'full' : 'young', { l: full ? .82 : .4 + .4 * (i - 1) / Math.max(1, p.grow - 1) * 1.1, w: full ? 1 : .5 + .42 * (i - 1) / Math.max(1, p.grow - 1) })); }
  const LP = spear(p, dice(p.seed + 40), 1, 'late', { l: 1, w: 1 }), LF = outline(LP), LB = [...gaps(p, LP, LF, p.seed + 60, { unit: W }), ...pack(p, LF, box(LP), p.seed + 50, { unit: W * .36, n: Math.round(p.bites * .5) })];
  /* the two biggest come from behind, above and below, and leave a head on a thin neck */
  const head = p.behind > .3 ? [[1, 1], [-1, .94]].map(([s, k]) => ({ x: L * (p.where - .2), y: s * W * .66, r: W * .42 * k, at: 0, rot: s * .04, s: p.seed + s })) : [];
  const F = []; for (let i = 1; i <= p.grow; i++) F[i] = flame(p, 0, .5 + .5 * ((i - 1) / Math.max(1, p.grow - 1)) ** .7); const FF = F[p.grow], r = p.flame / UNIT, FB = FF ? [...gaps(p, FF.P, FF, p.seed + 80, { unit: r * .62, n: Math.round(p.hooks * .7), tips: .3 }), ...pack(p, FF, [-r * 1.3, r * 1.8, -r * 1.5, r * 1.2], p.seed + 70, { unit: r * (.1 + p.flameW * .5), n: Math.round(p.bites * .3), stretch: 1.5 })] : [];
  const HF = []; if (p.hit) for (let i = 0; i <= p.flat + 1; i++) HF[i] = hitForm(p, i); const HL = HF[p.flat + 1], HO = HF.map(outline), HB = p.hit ? [...gaps(p, HL, HO[p.flat + 1], p.seed + 95, { unit: p.hit / UNIT * .62 }), ...pack(p, HO[p.flat + 1], box(HL), p.seed + 90, { unit: p.hit / UNIT * .3, n: Math.round(p.bites * .35), stretch: Math.max(1.3, p.stretch * .8) })] : [];
  const A = Array.from({ length: p.arms }, (_, i) => { const g = dice(p.seed + 200 + i), a = -2.1 + i * TAU / p.arms + p.uneven * g(-.6, .6), R = p.gatherR / UNIT * (i ? g(.6, .95) : 1), m = i % 2 ? .8 : 1; return { late: i ? g(.1, .35) : 0, w: i ? g(.45, .7) : 1, at: t => { const q = a - p.turns * TAU * t * m, l = R * (1 - t) ** .7; return [Math.cos(q) * l + 8, Math.sin(q) * l]; } }; });
  const g = dice(p.seed + 300), DR = p.dust / UNIT, LU = Array.from({ length: p.lumps }, (_, i) => { const u = i / Math.max(1, p.lumps - 1), z = DR * mix(.46, .15, u ** .8) * (1 + p.uneven * g(-.2, .2)); return [DR * mix(-.75, .85, u ** .9), z * mix(.95, .4, u), z]; }), DX = [-DR * 1.3, DR * 1.2, 0, DR * 1.05];
  const dustBody = k => { const f = LU.map(([x, y, z], i) => round(x * (.5 + .5 * k), y * k, z * k, { seed: p.seed + i * 7, nicks: 3, deep: .12 })); return (x, y) => { let m = FAR; for (const q of f) m = smin(m, q(x, y), 5); return Math.max(m, -y); }; }, DP = p.dust ? pack(p, dustBody(1), DX, p.seed + 310, { unit: DR * .28, stretch: 1.2, n: Math.round(p.bites * .3) }) : [];
  const top = Array.from({ length: 40 }, (_, i) => { const x = mix(-DR * 1.2, DR, i / 39); return [x, Math.max(0, ...LU.map(([a, b, z]) => Math.abs(x - a) < z ? b + Math.sqrt(z * z - (x - a) ** 2) : 0))]; }).filter(q => q[1] > 2), DB = p.dust ? [...gaps(p, [...top, [DR * .5, 0], [-DR * .5, 0]], dustBody(1), p.seed + 320, { unit: DR * .42, n: Math.round(p.hooks * .8), tips: .2 }), ...DP] : [];
  const drops = Array.from({ length: p.drops }, (_, i) => [Math.PI + (i - (p.drops - 1) / 2) / Math.max(1, p.drops) * 2.6 + g(-.15, .15), p.hit / UNIT * g(.95, 1.15), g(4, 11)]);
  const FL = FF ? lumps(p, FF, [-r * 1.3, r * 1.8, -r * 1.5, r * 1.2], FB, p.seed + 85, { unit: r * .62, n: 4 }) : [], HE = p.hit ? lumps(p, HO[p.flat + 1], box(HL), HB, p.seed + 97, { unit: p.hit / UNIT * .6, n: 5 }) : [];
  return { p, T, S, LF, LB: lumps(p, LF, box(LP), [...head, ...LB], p.seed + 65, { unit: W, n: 6 }), F, FB: FL, HO, HB: HE, A, LU, dustBody, DB, drops, L, W }; }
const heldAt = (n, twos) => Math.floor(n / twos) * twos;
const lightOf = (p, f, seed, o = {}) => inner(f, { by: p.margin, front: p.points, back: p.points * .55, row: p.rows, seed: p.seed % 17 + seed, ...o });

/* one drawing. d: which one, f: the way of the push on the screen, one: everything in one flat color */
function draw(q, d) { const { p, T } = q, f = p.a, L = [], c = Math.cos(f), s = Math.sin(f), m = c < -.01 ? -1 : 1, Z = UNIT, far = p.far, tx = c * far, ty = s * far, hx = -tx / 2, hy = -ty / 2;
  const put = (col, glow, F, x0 = 0, y0 = 0, stand = 0, z = Z) => { if (F) L.push({ col, glow, slack: z * 14, f: (x0 += hx, y0 += hy, stand) ? (x, y) => F((x - x0) / z * m, (y - y0) / z) * z : (x, y) => { const X = x - x0, Y = y - y0; return F((X * c + Y * s) / z, (Y * c - X * s) / z * m) * z; } }); }, two = (F, seed, x, y, more) => { if (!F) return; put(p.cEdge, p.cGlow, F, x, y); if (p.tones > 1) put(p.cLight, 0, lightOf(p, F, seed, more), x, y); };
  const n = d - T.shot; if (d < 0 || d >= T.end) return L;
  {
    if (p.dust && d >= T.dust && d < T.dustGone) { const e = d - T.dust, k = [.45, .72, .92][e] ?? 1, t = (e - 3) / p.dustEat, B = q.dustBody(k), F = e < 3 ? (e ? B : (x, y) => Math.max(B(x, y), (y + x * .5) - p.dust * .5)) : eaten(B, q.DB, t * 1.9, Math.max(0, t - .5) * 14, 1.2), X = -c * p.dust * .8, Y = -s * p.dust * .5 - 84, h = p.dust / UNIT * .15; put(p.cDust, 0, F, X, Y, 1); if (p.tones > 1) put(p.cShade, 0, (x, y) => Math.max(F(x, y), F(x - h * .5, y + h) + 1), X, Y, 1); }
    if (n < 0 && d < p.gather) { const u = (d + 1) / p.gather; put(p.cEdge, p.cGlow, any(...q.A.map(a => { const v = clamp((u - a.late) / (1 - a.late)); if (!v) return () => FAR; const head = Math.min(1, v * 1.7), tail = clamp(v * 1.5 - .5) * .92, w = p.armW / UNIT * a.w * (v < .55 ? 1 : 1 - .8 * (v - .55) / .45), P = Array.from({ length: 23 }, (_, i) => { const z = i / 22; return [...a.at(mix(tail, head, z)), w * (z < .7 ? (z / .7) ** 1.3 : ((1 - z) / .3) ** .6) * (v > .6 ? 1 + (v - .6) * 2 * Math.sin(z * 21 + p.seed) : 1) - .4]; }); return stroke(P); }))); }
    if (n >= 0 && d < T.gone) { const e = d - T.bite, held = d < T.left ? 0 : heldAt(d - T.left, p.twos), t = d < T.left ? .25 + .75 * (e + 1) / (p.eat + 1) : 1.2 + .7 * held / p.scraps, less = d < T.left ? 0 : 6 * (held / p.scraps) ** 1.6;
      if (!n) put(p.flame ? p.cFlame : p.cEdge, p.flame ? p.cGlow2 : p.cGlow, stroke([[-9, -2, 9], [16, 3, 7], [34, 7, 2.4], [58, 14, .4]].map(v => v.map(z => z * Math.min(1.4, W0(p))))));
      else { const F = n <= p.grow ? q.F[n] : q.F[p.grow] && eaten(q.F[p.grow], q.FB, d < T.left ? .15 + .8 * (d - T.full) / (T.left - T.full) : t, less, 1.5); put(p.cFlame, p.cGlow2, F);
        const S = n <= p.grow ? q.S[n] : d < T.bite ? eaten(q.LF, q.LB.slice(0, p.behind > .3 ? 2 : 0), .16, 0, p.stretch) : eaten(q.LF, q.LB, t, less, p.stretch); two(S, 2, 0, 0, n === p.grow && p.blunt > .4 ? { head: q.L * .7 } : {}); } }
    if (p.dart && d >= T.leave && d < T.hit) { const e = d - T.leave, x1 = mix(p.long * .82 + p.dart, far - 30, p.flight < 2 ? .5 : e / (p.flight - 1) * .96), x0 = x1 - p.dart * (1 + .35 * e), w = p.dartW * (1 - .25 * e / p.flight), y = 4; two(body([[x0, y - 1], [mix(x0, x1, .84), y + w], [x1, y + 1], [mix(x0, x1, .9), y - w]].map(v => [v[0] / Z, v[1] / Z])), 3, 0, 0, { by: 4 }); } }
  const h = d - T.hit; if (p.hit && h >= 0 && d < T.hitGone) { const e = h - p.flat, F = e < 1 ? q.HO[h] : eaten(q.HO[p.flat + 1], q.HB, .22 + 1.25 * e / p.hitEat, Math.max(0, e / p.hitEat - .5) * 16, Math.max(1.3, p.stretch * .8)); two(F, 6, tx, ty, { row: p.rows * 1.7, ...(h ? {} : { front: 4, back: 2 }) });
    const D = q.drops.map(([a, l, z], i) => { const w = z * (1 - h / (T.hitGone - T.hit)), v = l + 26 * (1 - .5 ** h), C = Math.cos(a), E = Math.sin(a), k = w * (h < 3 ? 2.1 : 1.4); return body([[C * (v + k), E * (v + k)], [C * v - E * w * .5, E * v + C * w * .5, 1], [C * (v - k), E * (v - k)], [C * v + E * w * .45, E * v - C * w * .45, 1]]); }); if (D.length) put(h < 3 ? p.cLight : p.cEdge, 0, any(...D), tx, ty); }
  return L; }
const W0 = p => .45 + p.wide / 100;

Studio.add({
  key: 'shot', name: 'Energy shot',
  view: [-330, -330, 330, 330],
  common: { angle: 0 },
  params: [
    { id: 'far', group: 'Force', name: 'Distance to the target', min: 200, max: 480, step: 10, def: 440, unit: ' units', main: 1, rnd: [300, 460] },
    { id: 'uneven', group: 'Force', name: 'How uneven', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [30, 90] },
    { id: 'long', group: 'Shape', name: 'Length of the spear', min: 80, max: 440, step: 5, def: 335, unit: ' units', main: 1, rnd: [180, 380] },
    { id: 'wide', group: 'Shape', name: 'Width of the spear', min: 12, max: 100, step: 1, def: 56, unit: ' units', main: 1, rnd: [30, 75] },
    { id: 'neck', group: 'Shape', name: 'Width of its front half', min: 10, max: 100, step: 2, def: 44, unit: '%', rnd: [28, 66] },
    { id: 'where', group: 'Shape', name: 'Widest place', min: 15, max: 80, step: 1, def: 47, unit: '%', help: '0 is the hand, 100 is the tip', rnd: [30, 62] },
    { id: 'barbs', group: 'Shape', name: 'Points at its sides', min: 2, max: 9, step: 1, def: 3, main: 1, rnd: [2, 7] },
    { id: 'lean', group: 'Shape', name: 'Points lean forward', min: -10, max: 40, step: 1, def: 14, unit: '%', rnd: [4, 26] },
    { id: 'blunt', group: 'Shape', name: 'Blunt front when full', min: 0, max: 100, step: 5, def: 80, unit: '%' },
    { id: 'bites', group: 'Bites', name: 'Bites', min: 3, max: 40, step: 1, def: 17, main: 1, rnd: [9, 26] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 20, max: 160, step: 5, def: 85, unit: '%', rnd: [60, 120] },
    { id: 'biteMix', group: 'Bites', name: 'All the same size', min: 0, max: 100, step: 5, def: 30, unit: '%', rnd: [0, 60] },
    { id: 'biteLong', group: 'Bites', name: 'Stretched along the push', min: 100, max: 500, step: 10, def: 260, unit: '%', rnd: [150, 360] },
    { id: 'behind', group: 'Bites', name: 'Come from behind', min: 0, max: 100, step: 5, def: 80, unit: '%', help: '0 is from everywhere at once', rnd: [40, 100] },
    { id: 'hooks', group: 'Hooks and scraps', name: 'Hooks that stay', min: 2, max: 14, step: 1, def: 8, main: 1, rnd: [3, 9] },
    { id: 'hookLong', group: 'Hooks and scraps', name: 'Length of the hooks', min: 30, max: 300, step: 5, def: 115, unit: '%', rnd: [80, 200] },
    { id: 'hookWidth', group: 'Hooks and scraps', name: 'Thickness of the hooks', min: 5, max: 60, step: 1, def: 32, unit: '%', rnd: [18, 38] },
    { id: 'gatherOn', group: 'Parts', name: 'Something gathers first', on: 1, def: 1 },
    { id: 'gather', group: 'Parts', name: 'Drawings it gathers', min: 3, max: 14, step: 1, def: 8, rnd: [5, 10] },
    { id: 'gap', group: 'Parts', name: 'Empty drawings after it', min: 0, max: 8, step: 1, def: 2, rnd: [1, 4] },
    { id: 'arms', group: 'Parts', name: 'Arms that gather', min: 1, max: 6, step: 1, def: 3 },
    { id: 'gatherR', group: 'Parts', name: 'Reach of the arms', min: 20, max: 120, step: 2, def: 58, unit: ' units', rnd: [36, 84] },
    { id: 'turns', group: 'Parts', name: 'Turns of the arms', min: 20, max: 160, step: 5, def: 80, unit: '%', rnd: [40, 130] },
    { id: 'armWidth', group: 'Parts', name: 'Thickness of the arms', min: 2, max: 16, step: 1, def: 7, unit: ' units', rnd: [4, 11] },
    { id: 'flashOn', group: 'Parts', name: 'Flash at the hand', on: 1, def: 1 },
    { id: 'flash', group: 'Parts', name: 'Size of the flash', min: 20, max: 110, step: 2, def: 58, unit: ' units', rnd: [40, 76] },
    { id: 'flashWidth', group: 'Parts', name: 'Thickness of the flash', min: 10, max: 70, step: 1, def: 30, unit: '%', rnd: [20, 44] },
    { id: 'closes', group: 'Parts', name: 'How far it closes', min: 30, max: 90, step: 1, def: 70, unit: '%', rnd: [50, 80] },
    { id: 'kick', group: 'Parts', name: 'Tail thrown back', min: 0, max: 160, step: 5, def: 90, unit: '%' },
    { id: 'nicks', group: 'Parts', name: 'Nicks in the flash', min: 0, max: 9, step: 1, def: 4 },
    { id: 'dartOn', group: 'Parts', name: 'Sliver that flies', on: 1, def: 1 },
    { id: 'dart', group: 'Parts', name: 'Length of the sliver', min: 20, max: 200, step: 2, def: 80, unit: ' units', rnd: [50, 130] },
    { id: 'dartWidth', group: 'Parts', name: 'Thickness of the sliver', min: 1, max: 14, step: 1, def: 5, unit: ' units', rnd: [3, 8] },
    { id: 'hitOn', group: 'Parts', name: 'Hit', on: 1, def: 1 },
    { id: 'hit', group: 'Parts', name: 'Height of the hit', min: 20, max: 120, step: 2, def: 60, unit: ' units', rnd: [40, 80] },
    { id: 'blades', group: 'Parts', name: 'Blades through the target', min: 2, max: 9, step: 1, def: 4, rnd: [3, 7] },
    { id: 'blade', group: 'Parts', name: 'Length of the blades', min: 20, max: 240, step: 5, def: 112, unit: ' units', rnd: [80, 160] },
    { id: 'fan', group: 'Parts', name: 'How far the blades spread', min: 0, max: 120, step: 5, def: 45, unit: '%', rnd: [10, 90] },
    { id: 'drops', group: 'Parts', name: 'Drops thrown back', min: 0, max: 14, step: 1, def: 5 },
    { id: 'dustOn', group: 'Parts', name: 'Dust at the feet', on: 1, def: 1 },
    { id: 'dust', group: 'Parts', name: 'Size of the dust', min: 20, max: 130, step: 2, def: 64, unit: ' units', rnd: [44, 84] },
    { id: 'lumps', group: 'Parts', name: 'Lumps of dust', min: 2, max: 7, step: 1, def: 4 },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4] },
    { id: 'keep', group: 'Timing', name: 'Drawings before the big bites', min: 0, max: 4, step: 1, def: 1, rnd: [0, 2] },
    { id: 'eat', group: 'Timing', name: 'Drawings until only hooks', min: 1, max: 8, step: 1, def: 4, rnd: [2, 5] },
    { id: 'last', group: 'Timing', name: 'Drawings the hooks stay', min: 1, max: 14, step: 1, def: 7, rnd: [4, 9] },
    { id: 'twos', group: 'Timing', name: 'Hold each hook drawing', min: 1, max: 4, step: 1, def: 2, unit: 'x', rnd: [1, 3] },
    { id: 'flight', group: 'Timing', name: 'Drawings to the target', min: 1, max: 6, step: 1, def: 2, rnd: [1, 3] },
    { id: 'flat', group: 'Timing', name: 'Drawings flat on the target', min: 1, max: 4, step: 1, def: 2, rnd: [1, 3] },
    { id: 'hitLast', group: 'Timing', name: 'Drawings until the hit is gone', min: 2, max: 12, step: 1, def: 6, rnd: [4, 9] },
    { id: 'dustLast', group: 'Timing', name: 'Drawings until the dust is gone', min: 4, max: 16, step: 1, def: 9, rnd: [7, 12] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 2, step: 1, def: 2, rnd: 0 },
    { id: 'rim', group: 'Tones and color', name: 'Edge round the light tone', min: 1, max: 20, step: 1, def: 6, unit: ' units', rnd: [3, 11] },
    { id: 'points', group: 'Tones and color', name: 'Length of its points', min: 0, max: 140, step: 2, def: 62, unit: ' units', rnd: [24, 100] },
    { id: 'rows', group: 'Tones and color', name: 'Height of its points', min: 6, max: 70, step: 1, def: 23, unit: ' units', rnd: [14, 40] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#e9fcff' },
    { id: 'mid', group: 'Tones and color', name: 'Edge', color: 1, def: '#17b4ff' },
    { id: 'flashCol', group: 'Tones and color', name: 'Flash', color: 1, def: '#5b3df0' },
    { id: 'dustLight', group: 'Tones and color', name: 'Dust', color: 1, def: '#8a7fc0' },
    { id: 'dustDark', group: 'Tones and color', name: 'Dust in shadow', color: 1, def: '#5d5296' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow', color: 1, def: '#1766ff' },
    { id: 'flashGlow', group: 'Tones and color', name: 'Glow of the flash', color: 1, def: '#3a1fd0' }
  ],
  presets: [
    { name: 'Big', set: {} },
    { name: 'Small', set: { gatherOn: 0, flashOn: 0, dustOn: 0, far: 330, long: 175, wide: 36, neck: 60, where: 36, barbs: 5, grow: 2, keep: 1, eat: 2, last: 4, twos: 1, bites: 5, hooks: 5, hookWidth: 38, blunt: 0, lean: 10, dart: 60, dartWidth: 4, hit: 44, blade: 82, hitLast: 3, drops: 4 } },
    { name: 'Thorn', set: { seed: 12, barbs: 8, lean: 30, wide: 48, neck: 40, blunt: 0, blades: 7, fan: 80, hooks: 9, flash: 44, light: '#fff3c9', mid: '#ff5a2a', flashCol: '#8f1d3f', glowCol: '#ff3a12', flashGlow: '#a01030', dustLight: '#94756f', dustDark: '#5f4648' } },
    { name: 'Lance', set: { seed: 5, long: 430, wide: 30, neck: 62, where: 32, barbs: 4, hooks: 7, biteLong: 420, flash: 40, closes: 50, dustOn: 0, hit: 76, blades: 3, blade: 200, fan: 10, light: '#f0ffe9', mid: '#2fd08a', flashCol: '#0f6f6a', glowCol: '#12b870', flashGlow: '#0a7d70' } }
  ],
  make(s) {
    const o = k => s[k] / 100, p = { seed: s.seed, a: s.a, far: s.far, uneven: o('uneven'), gather: s.gatherOn ? s.gather : 0, gatherGap: s.gap, arms: s.arms, gatherR: s.gatherR, turns: o('turns'), armW: s.armWidth, flame: s.flashOn ? s.flash : 0, flameW: o('flashWidth'), open: o('closes'), kick: o('kick'), nicks: s.nicks,
      long: s.long, wide: s.wide, neck: o('neck'), where: o('where'), barbs: s.barbs, lean: o('lean'), blunt: o('blunt'), grow: s.grow, hold: s.keep, eat: s.eat, scraps: s.last, twos: s.twos, bites: s.bites, bite: o('biteSize'), mixed: 1 - o('biteMix'), stretch: o('biteLong'), behind: o('behind'), hooks: s.hooks, hookL: o('hookLong'), hookW: o('hookWidth'),
      margin: s.rim, points: s.points, rows: s.rows, tones: s.tones, dart: s.dartOn ? s.dart : 0, dartW: s.dartWidth, flight: s.flight, hit: s.hitOn ? s.hit : 0, blades: s.blades, blade: s.blade, fan: o('fan'), flat: s.flat, hitEat: s.hitLast, drops: s.drops, dust: s.dustOn ? s.dust : 0, lumps: s.lumps, dustEat: s.dustLast,
      cFlame: s.flashCol, cEdge: s.mid, cLight: s.light, cDust: s.dustLight, cShade: s.dustDark, cGlow: s.glowCol, cGlow2: s.flashGlow };
    const q = build(p); return { n: q.T.end, draw: d => draw(q, d) };
  }
});
}
