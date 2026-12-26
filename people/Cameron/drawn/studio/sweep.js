'use strict';
/* A fire wave, after Sarkisov's GIF 1 (the full screen fire).
   1. One curl of fire is laid along an opening swirl. The front runs ahead as a sharp point, the fire is fattest a little behind it. A stretch that is laid stays where it is.
   2. The inside is eaten outward in a few very unequal round scoops. The points between the scoops keep standing where the inner edge was: those are the flames. Nobody draws a flame.
   3. The oldest end goes first and the thinnest places snap first. The pieces are then eaten from the outer side too, so they end as claws that rise a little.
   Orange patches follow the curl inside the pale fire, and take over as it cools.
   Big: a small swirl first, then a much larger swing through what is left of it.
   Everything is worked out along the swirl: t is how far along it (0 to 1), deep is how far in from its outer edge */
{
/* a closed outline that answers fast: only the edges near a spot are measured (from bsplat.js) */
const quick = P => { const n = P.length, X = P.map(p => p[0]), Y = P.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), e = Math.max(...Y), Z = 14, M = 14, cells = new Map(), bands = new Map();
  const dist = (i, x, y) => { const j = i + 1 === n ? 0 : i + 1, vx = X[j] - X[i], vy = Y[j] - Y[i], t = clamp(((x - X[i]) * vx + (y - Y[i]) * vy) / (vx * vx + vy * vy || 1)); const p = x - X[i] - vx * t, q = y - Y[i] - vy * t; return Math.sqrt(p * p + q * q); };
  const near = (I, J) => { const k = I * 4096 + J; let L = cells.get(k); if (!L) { L = []; for (let i = 0; i < n; i++) if (dist(i, (I + .5) * Z, (J + .5) * Z) < M + Z * .71) L.push(i); cells.set(k, L); } return L; };
  const band = J => { let L = bands.get(J); if (!L) { L = []; for (let i = 0; i < n; i++) { const u = Y[i], v = Y[(i + 1) % n]; if (Math.min(u, v) <= (J + 1) * Z && Math.max(u, v) >= J * Z) L.push(i); } bands.set(J, L); } return L; };
  return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); if (m > M) return m; const J = Math.floor(y / Z); let d = M, w = 0;
    for (const i of near(Math.floor(x / Z), J)) { const q = dist(i, x, y); if (q < d) d = q; }
    for (const i of band(J)) { const j = (i + 1) % n, up = Y[i] <= y; if (up !== (Y[j] <= y)) { const s = (X[j] - X[i]) * (y - Y[i]) - (x - X[i]) * (Y[j] - Y[i]); if (up ? s > 0 : s < 0) w += up ? 1 : -1; } }
    return w ? -d : d; }; };
const N = 220;

/* one swing, decided once. R: half its size, W: its greatest thickness, turn: how far round, t0: first drawing, run: drawings the front needs, life: drawings a stretch lasts */
function swing(q, p, g) {
  const { R, W, turn, run, life } = q, even = p.mix / 100;
  /* the swirl. It opens fast, runs round an oval and bends in at the end like the crest of a wave */
  const C = []; for (let i = 0; i <= N; i++) { const t = i / N, th = q.mid + (t - .52) * turn, r = R * mix(q.open, 1, clamp(t / .62) ** .75) * (1 - q.hook * clamp((t - .74) / .26) ** 1.6), x = r * Math.cos(th), y = r * Math.sin(th) * q.flat; C.push([x, y]); }
  const put = ([x, y]) => { y *= q.m; const c = Math.cos(q.a), s = Math.sin(q.a); return [q.x + x * c - y * s, q.y + x * s + y * c]; };
  const P = C.map(put), D = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const S = [0]; for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = S[N];
  const at = t => { const k = clamp(t) * N, i = Math.min(N - 1, k | 0), f = k - i, v = (A, c) => A[i][c] + (A[i + 1][c] - A[i][c]) * f; return [v(P, 0), v(P, 1), v(D, 0), v(D, 1)]; };
  /* leaning ahead follows the curl, or a long point flies off it in a straight line */
  const spot = (t0, deep, on, up) => { const t = t0 + on / L, [x, y, dx, dy] = at(t), e = t > 1 ? (t - 1) * L : 0; return [x - dy * q.m * deep + dx * e, y + dx * q.m * deep + dy * e + up]; };
  const wob = [g(0, TAU), g(0, TAU)];
  /* thickness: thin where it began, fattest past the middle, still heavy in the crest */
  const thick = t => W * clamp(t / .09) ** .6 * (mix(.2, 1, clamp(t / q.fat) ** 1.25) - .35 * clamp((t - q.fat) / (1 - q.fat))) * (1 + .1 * Math.sin(t * 9 + wob[0]) + .07 * Math.sin(t * 17 + wob[1]));
  /* never deeper than the bend allows, or the points of a tight curl meet in one spot */
  const room = P.map((_, i) => { const a = Math.max(0, i - 9), b = Math.min(N, i + 9), z = Math.abs(Math.atan2(D[a][0] * D[b][1] - D[a][1] * D[b][0], D[a][0] * D[b][0] + D[a][1] * D[b][1])); return (S[b] - S[a]) / Math.max(z, .05); });
  const full = t => { const w = thick(t), l = room[Math.round(clamp(t) * N)] * .72; return w * l / (w ** 4 + l ** 4) ** .25; };
  /* the flames: where the scoops leave a point. Steps along the curl are very unequal */
  const n = q.flames, step = sizes(n, even, g).map(z => z + .12); for (let i = n - 1; i > 0; i--) { const j = Math.floor(g(0, i + 1)); [step[i], step[j]] = [step[j], step[i]]; }
  const all = step.reduce((a, b) => a + b, 0); let pos = 0;
  const F = step.map(z => { const w = z / all, a = pos; pos += w; return { a, b: a + w, top: g(.6, .8), tall: clamp(g(.45, .7) + z * .4, 0, 1.05), scoop: clamp(.42 + z * .4 + g(-.1, .1), 0, .85), lean: g(.5, 1.15) * p.lean / 100, late: g(-.2, .3), z, high: g() < .45 ? g(.3, .6) : g(.9, 1.35), neck: g(.7, 1.25) }; });
  /* small teeth on the outer edge, they show when it is older */
  const o = Math.round(n * .6), T = Array.from({ length: o }, (_, i) => { const a = (i + g(.1, .8)) / o, w = g(.5, 1.1) / o; return { a, b: Math.min(1, a + w), h: g(.04, .13) * W, top: g(.72, .92), born: g(2, 6) }; });
  /* a flame is never much taller than its foot is wide, so narrow steps give small teeth and wide ones the big flames */
  for (const f of F) { const w = (f.b - f.a) * L, W0 = full(mix(f.a, f.b, f.top)) || 1; f.tall = Math.min(f.tall, 1 - f.scoop * .9 + w * p.tall / 100 * f.high / W0); }
  /* neighbors meet halfway in the valley between them, or a piece that is left has a square end */
  const meet = (key, i, u) => { const f = F[i], a = F[i - 1] || f, b = F[i + 1] || f; return u < f.top ? mix((a[key] + f[key]) / 2, f[key], u / f.top) : mix(f[key], (f[key] + b[key]) / 2, (u - f.top) / (1 - f.top)); };
  /* flames that come loose above the points and stay where they are, thinner in every drawing */
  const Y = F.filter(f => f.z > .25).sort((a, b) => b.z - a.z), Z = Array.from({ length: q.loose }, (_, i) => { const f = Y[i % Y.length], t = mix(f.a, f.b, f.top + g(-.25, .3)); return { t, born: g(3, 5) + i * life * .55 / q.loose, stay: g(3, 7), deep: g(.75, 1.1) * f.tall, l: W * g(.13, .3) * (i % 3 ? .6 : 1), a: g(-.4, .5), c: g(.12, .3) * (g() < .5 ? -1 : 1) }; });
  const loose = d => { const H = []; for (const z of Z) { if (z.t > 1) continue; const e = age(z.t, d) - z.born; if (e < 0 || e > z.stay || d < q.t0) continue; const v = Math.floor(e / 2) * 2 / z.stay, l = z.l * (1 - .5 * v), [x, y] = spot(z.t, full(z.t) * z.deep, 0, p.rise * .004 * W * (1 + e)), [, , dx, dy] = at(z.t), c = dx * .75 - dy * q.m * .4, s = dy * .75 + dx * q.m * .4 + .35 * p.rise / 35, A = Math.atan2(s, c) + z.a, X = Math.cos(A), Yy = Math.sin(A); H.push(line(leaf(x - X * l * .5, y - Yy * l * .5, x + X * l * .5, y + Yy * l * .5, l * .2 * (1 - v) + .8, { at: .35, curl: z.c }))); } return H; };
  const front = d => clamp((d - q.t0 + 1) / run) ** .85, age = (t, d) => d - q.t0 + 1 - run * t ** (1 / .85);
  /* the edges at one spot: how deep the inner edge lies, how deep the outer one, and how far the tips run ahead */
  const edge = (t, d, fr) => { let i = F.findIndex(f => t < f.b); if (i < 0) i = n - 1; const f = F[i], u = clamp((t - f.a) / (f.b - f.a)), v = u < f.top ? u / f.top : (1 - u) / (1 - f.top), sc = 1 - Math.sqrt(1 - Math.min(1, v * .999) ** 2), h = u < f.top ? mix(v ** 1.9, sc, .45) : mix(v ** 1.5, sc, .25), e = age(t, d), W0 = full(t);
    const tip = fr < 1 ? clamp((fr - t) / q.point) ** .8 : clamp((1 - t) / .2) ** .65, k = clamp((e - q.wait) / life - meet('late', i, u) * clamp(e / 4)), quickly = clamp((e - q.wait) / (life * .4)) ** .85;
    /* the scoop goes in fast at first, then slowly. The point stays where the inner edge was, only a little of it burns off */
    const base = W0 * (1 - meet('scoop', i, u) * quickly - .5 * meet('neck', i, u) * k), point = Math.max(base, W0 * mix(1.02, f.tall, clamp(k * 1.7)) * (1 - .25 * k));
    const gone = clamp((k - .62) / .38), deep = mix(base, point, h) * tip - W0 * .8 * gone ** 1.4 * (1 - .4 * h);
    let out = 0, ahead = 0; for (const z of T) if (t > z.a && t < z.b) { const v = (t - z.a) / (z.b - z.a), s = v < z.top ? (v / z.top) ** 2.2 : ((1 - v) / (1 - z.top)) ** 1.8; const o = z.h * s * clamp((e - z.born) / 4) * (1 - gone) * tip; out -= o; ahead += o * 1.7; }
    /* the outer side is scooped as well at the end, so a piece is a claw and never a shark fin */
    out += W0 * f.tall * .7 * clamp((k - .3) / .6) * Math.sin(Math.PI * clamp(u * 1.05)) ** .8 * tip + W0 * .1 * gone;
    /* where the two edges meet nothing may lean, or the end of a piece is cut off square */
    const sharp = clamp((deep - out) / (W * .16)); ahead *= sharp;
    return { deep, out, ahead, on: sharp * Math.min((f.b - f.a) * L * 1.1, (point - base) * 2.3) * f.lean * h ** 2 * tip, up: p.rise * .012 * W * h * clamp((e - 1) / 8), e, k, W0, h }; };
  const TT = Array.from({ length: N + 1 }, (_, i) => i / N).concat(F.map(f => mix(f.a, f.b, f.top)), T.map(z => mix(z.a, z.b, z.top)), F.map(f => f.a + 1e-4)).filter(t => t >= 0 && t <= 1).sort((a, b) => a - b);
  /* orange patches: long, unequal, never touching */
  const m = q.patches, PZ = sizes(m, even, g).map(z => z + .1); for (let i = m - 1; i > 0; i--) { const j = Math.floor(g(0, i + 1)); [PZ[i], PZ[j]] = [PZ[j], PZ[i]]; } const ps = PZ.reduce((a, b) => a + b, 0); pos = .02;
  const O = PZ.map(z => { const w = z / ps * .96, a = pos; pos += w; return { a: a + w * g(.02, .12), b: a + w * g(.9, 1.06), o: g(.2, .4), i: g(.18, .4), torn: g(.12, .3), cutAt: g(.3, .6), s: g(1, 900), lead: g(.25, .75) }; });

  const draw = d => { const fr = front(d); if (d < q.t0) return null; const E = TT.filter(t => t < fr).concat(fr).map(t => ({ t, ...edge(t, d, fr) }));
    /* pieces: stretches where something is left between the two edges */
    const B = []; let now = null; for (const e of E) { if (e.deep - e.out > W * .02) { if (!now) B.push(now = []); now.push(e); } else now = null; }
    const light = [], cool = [];
    for (const b of B) { if (b.length < 3) continue; const th = Math.max(...b.map(e => e.deep - e.out)), len = (b[b.length - 1].t - b[0].t) * L; if (th < .7 + W * .025 || len < 4) continue;
      const f = quick([...b.map(e => spot(e.t, e.out, e.ahead, e.up * .3)), ...b.slice().reverse().map(e => spot(e.t, e.deep, e.on, e.up))]); (th < W * p.scrapHot / 100 || b.reduce((s, e) => s + e.k, 0) / b.length > .66 ? cool : light).push(f); }
    const patch = [], rim = [];
    if (p.tones > 1) for (const o of O) { const G = dice(o.s), Q = E.filter(e => e.t > o.a && e.t < o.b && e.deep - e.out > W * .1); if (Q.length < 6) continue; const a = Q[0].t, b = Q[Q.length - 1].t, sp = b - a; if (sp * L < W * .3) continue;
      const line = (grow, dn) => { const U = [], I = []; for (const e of Q) { const u = (e.t - a) / sp, th = Math.min(e.deep, e.W0 * 1.02) - e.out, warm = clamp(e.e / (life * .8)), k = Math.min(1, u / .3) ** .6 * Math.min(1, (1 - u) / .45) ** .75; const oo = e.out + th * (o.o * (1 - .6 * warm)), ii = e.out + th * (1 - o.i * (1 - .5 * warm)), c = mix(oo, ii, o.lead), notch = Math.abs(u - o.cutAt) < o.torn / 2 ? (1 - Math.abs(u - o.cutAt) / o.torn * 2) * .5 : 0; U.push(spot(e.t, mix(c, oo, k * (1 - notch)) - grow + dn, 0, 0)); I.push(spot(e.t, mix(c, ii, k) + grow * .35 + dn, W * .1 * (u > .5 ? 1 : 0) + e.on * .55, e.up * .5)); } return [...U, ...I.reverse()]; };
      patch.push(quick(line(0, 0))); if (p.tones > 2) rim.push(quick(line(W * p.rim / 100, 0))); }
    return { light, cool: [...cool, ...loose(d)], patch, rim }; };
  draw.at = at; return draw;
}

Studio.add({ key: 'sweep', name: 'Fire wave', view: [-230, -230, 230, 230], common: { angle: 0, glowNear: 7, glowFar: 30 },
  params: [
    { id: 'reach', group: 'Force', name: 'Reach', min: 70, max: 220, step: 5, def: 150, unit: ' units', main: 1, rnd: [120, 200], help: 'From the middle to the outer edge' },
    { id: 'round', group: 'Force', name: 'How far round it goes', min: 120, max: 400, step: 10, def: 270, unit: '°', main: 1, rnd: [220, 340] },
    { id: 'side', group: 'Force', name: 'Turns the other way', on: 1, def: 0 },
    { id: 'wide', group: 'Shape', name: 'Thickness', min: 15, max: 140, step: 1, def: 88, unit: ' units', main: 1, rnd: [65, 115] },
    { id: 'fat', group: 'Shape', name: 'Fattest at', min: 20, max: 85, step: 5, def: 55, unit: '%', rnd: [45, 70], help: 'Along the curl' },
    { id: 'open', group: 'Shape', name: 'Size where it starts', min: 5, max: 100, step: 5, def: 20, unit: '%', rnd: [25, 70] },
    { id: 'hook', group: 'Shape', name: 'Crest bends in', min: 0, max: 80, step: 5, def: 35, unit: '%', rnd: [15, 50] },
    { id: 'flat', group: 'Shape', name: 'Oval', min: 40, max: 100, step: 5, def: 80, unit: '%', rnd: [65, 100], help: '100 is a circle' },
    { id: 'vary', group: 'Shape', name: 'Every seed runs differently', min: 0, max: 100, step: 5, def: 100, unit: '%', rnd: [60, 100] },
    { id: 'flames', group: 'Bites', name: 'Flames along the inside', min: 3, max: 24, step: 1, def: 8, main: 1, rnd: [6, 14] },
    { id: 'mix', group: 'Bites', name: 'All the same size', min: 0, max: 100, step: 5, def: 10, unit: '%', rnd: [0, 35] },
    { id: 'tall', group: 'Bites', name: 'Height of the flames', min: 20, max: 200, step: 5, def: 65, unit: '%', main: 1, rnd: [45, 100], help: 'Against the width of their foot' },
    { id: 'lean', group: 'Bites', name: 'Flames lean ahead', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [50, 140] },
    { id: 'rise', group: 'Bites', name: 'Flames rise', min: 0, max: 100, step: 5, def: 35, unit: '%', rnd: [15, 60] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Loose flames', min: 0, max: 20, step: 1, def: 6, rnd: [3, 12] },
    { id: 'scrapHot', group: 'Hooks and scraps', name: 'Thin pieces are orange below', min: 0, max: 60, step: 5, def: 20, unit: '%', rnd: [10, 35], help: 'Of the thickness' },
    { id: 'swirl', group: 'Parts', name: 'Small swirl first', on: 1, def: 0, main: 1 },
    { id: 'swirlSize', group: 'Parts', name: 'Size of the swirl', min: 20, max: 80, step: 5, def: 50, unit: '%' },
    { id: 'gap', group: 'Parts', name: 'Drawings before the big swing', min: 2, max: 14, step: 1, def: 6, rnd: [4, 9] },
    { id: 'grow', group: 'Timing', name: 'Drawings the front needs', min: 1, max: 10, step: 1, def: 5, main: 1, rnd: [3, 7] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 10, max: 50, step: 1, def: 21, main: 1, rnd: [18, 34] },
    { id: 'patches', group: 'Tones and color', name: 'Orange patches', min: 1, max: 9, step: 1, def: 4, rnd: [3, 6] },
    { id: 'rim', group: 'Tones and color', name: 'Dark edge of the patches', min: 0, max: 20, step: 1, def: 6, unit: '%', rnd: [4, 9] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'light', group: 'Tones and color', name: 'Hottest fire', color: 1, def: '#fff07a' },
    { id: 'mid', group: 'Tones and color', name: 'Fire', color: 1, def: '#ff9f3a' },
    { id: 'dark', group: 'Tones and color', name: 'Dark edge', color: 1, def: '#e2562a' },
    { id: 'glowCol', group: 'Glow', name: 'Glow color', color: 1, def: '#ff4a1c' }
  ],
  presets: [
    { name: 'Small', set: { seed: 5 } },
    { name: 'Big', set: { seed: 5, reach: 205, wide: 125, round: 330, flames: 10, patches: 5, swirl: 1, n: 32, grow: 6 } }
  ],
  make(p, g) {
    const left = p.f[0] < -.01, m = (left ? -1 : 1) * (p.side ? -1 : 1), t1 = p.swirl ? p.gap : 0, last = p.n - t1, run = Math.min(p.grow, last - 5);
    /* no two swings run quite the same way */
    const v = p.vary / 100, j = (a, b) => 1 + (g(a, b) - 1) * v;
    const one = { x: 0, y: 0, a: p.a + g(-.3, .3) * v, m, mid: 0, R: p.reach, W: p.wide, turn: p.round * Math.PI / 180 * j(.85, 1.15), open: p.open / 100 * j(.5, 1.6), hook: p.hook / 100 * j(.4, 1.5), flat: Math.min(1, p.flat / 100 * j(.85, 1.15)), fat: clamp(p.fat / 100 * j(.8, 1.25), .15, .9), flames: p.flames, patches: p.patches, loose: p.scraps, t0: t1, run, point: .5, wait: .6, life: Math.max(4, (last - run) * 1.1) };
    /* the swirl ends where the big swing begins, and heads the same way, so one opens out of the other */
    const big = swing(one, p, g), L = [big]; if (p.swirl) { const z = p.swirlSize / 100, make = (x, y) => swing({ ...one, x, y, R: p.reach * z, W: p.wide * z * .8, mid: -.52 * one.turn - .2 - .48 * 4.4, turn: 4.4, open: .35, hook: .1, flames: Math.max(4, Math.round(p.flames * .55)), patches: Math.max(2, p.patches - 2), loose: Math.round(p.scraps / 2), t0: 0, run: Math.max(2, p.gap - 1), life: Math.max(4, p.gap * 1.3) }, p, dice(p.seed + 77)), e = make(0, 0).at(1), b = big.at(.06); L.unshift(make(b[0] - e[0], b[1] - e[1])); }
    return { n: p.n, draw: d => { const A = { light: [], cool: [], patch: [], rim: [] }; for (const f of L) { const r = f(d); if (r) for (const k in A) A[k].push(...r[k]); }
      const body = any([...A.light, ...A.cool]), on = L => { const f = any(L); return (x, y) => { const v = f(x, y); return v > 6 ? v : Math.max(v, body(x, y)); }; }, D = [];
      if (A.light.length) D.push({ col: p.light, glow: p.glowCol, f: any(A.light), slack: 2 }); if (A.cool.length) D.push({ col: p.tones > 1 ? p.mid : p.light, glow: p.glowCol, f: any(A.cool), slack: 2 });
      if (A.rim.length) D.push({ col: p.dark, f: on(A.rim), slack: 2 }); if (A.patch.length) D.push({ col: p.mid, f: on(A.patch), slack: 2 });
      return D; } }; }
});
}
