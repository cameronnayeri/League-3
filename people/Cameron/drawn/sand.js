'use strict';
/* Sand spray, after Sarkisov's GIF 24 and clip 57: dust thrown so hard that it comes as blades. Eaten from the outside in: round bites come in between the points, the points are left as hooks, the middle goes last.
   Worked out for a throw to the right, in shares of the longest blade (R), and mirrored for the left. Dust always goes up as well, whichever way the push goes.
   Thrown toward the camera (200 to 340 degrees) it is seen from above and in front: near. The blades lie low over the street and run down the picture out of a mound, each with a dark underside, and nothing is cut off at the street */
{
const len = (x, y) => Math.hypot(x, y);
/* one spray. o: R reach, th angle of the longest blade, d0 the drawing it starts in. Everything that depends on chance is decided here, once */
function spray(p, g, { R, th, late = 0, n, kick, count, slim = 1, plain = 0, near = 0, dir = 0, up = 0 }) {
  const S = p.spread / 100, W = p.width / 100 * R * slim, grow = p.grow, seed = g(1, 900);
  /* the blades: the longest, the one in front of it, a tooth between, then behind and further out */
  /* thrown at the camera: where a blade points on the picture and how long it looks, for its way over the street and how steep it goes up. The camera looks down at 56 degrees, so the ones aimed at it look short and the ones to the side keep their length */
  const toward = (way, e) => { const x = Math.cos(way) * Math.cos(e), y = .83 * Math.sin(way) * Math.cos(e) + .56 * Math.sin(e); return [Math.atan2(y, x), len(x, y)]; }, round8 = [0, -.95, .9, -1.75, 1.5, -.45, 2.3, -2.4, 1.1, -1.35];
  const seat = [0, -1, -.52, .62, -1.5, 1.1, -.8, .33], total = near ? count + 2 : count, size = sizes(total, p.mix / 100, g), B = Array.from({ length: total }, (_, i) => {
    const k = (i === 2 && !near ? .75 : 1) * size[i] * (i ? g(.85, 1.2) : 1), P = near && toward(dir + (i ? round8[i] * S * g(.85, 1.15) : .2 + g(-.1, .1)), up + (i ? .05 + .09 * i : 0)), a = near ? P[0] : clamp(th + (i ? seat[i] * S * .75 * g(.7, 1.25) : g(-.13, .13)), .1, Math.PI * .72), L = R * k * (near ? P[1] * (i ? 1.3 : 1.05) : 1), w = near ? (i ? Math.min(W * .8, L * .5) * g(.85, 1.15) : W * g(.8, 1)) : i ? Math.min(W, L * .62) * g(.8, 1.2) : W * g(.85, 1.15), e = [Math.cos(a), Math.sin(a)], q = [-e[1], e[0]];
    const x = near ? e[0] * .05 * R : i ? clamp(-seat[i] * .2, -.1, .3) * R : 0, y = near ? (.05 + .05 * e[1]) * R : i ? .17 * R * (i === 2 ? 1.5 : 1) : .04 * R, T = [g(.6, .72), g(.32, .44)], h = [p.nicks / 100 * g(.8, 1.2), p.nicks / 100 * g(.15, .5)], lean = g(-.05, .02);
    const D = [g(.2, .32), g(-.12, .06), g(.5, .62), g(.02, .1)];
    return { a, L, w, e, q, x, y, T, h, lean, D, at: i === 0 ? 0 : i === 1 ? .15 : g(.3, 1.2) };
  });
  /* what the ground throws back: one short blade the other way, a drawing after the rest and the first to go */
  if (kick) { const a = near ? toward(dir + Math.PI - g(.2, .5), .8)[0] : Math.PI - g(.3, .62), L = R * kick / 100 * g(.42, .54) * (near ? .62 : 1), e = [Math.cos(a), Math.sin(a)]; B.push({ a, L, w: -L * g(.5, .66), e, q: [-e[1], e[0]], x: near ? 0 : .04 * R, y: near ? .1 * R : .07 * R, T: [g(.6, .7), g(.3, .4)], h: [p.nicks / 90, 0], lean: g(-.05, .05), D: [.3, -.05, .55, .06], at: 1.3, back: 1 }); }
  const top = B[0]; if (near) th = top.a; const C = [top.e[0] * R * (near ? .14 : .27) + (near ? 0 : .05 * R), top.e[1] * R * (near ? .14 : .27) + (near ? .05 : .02) * R];
  /* how far along each drawing is: a small wedge, then the biggest jump, then full. After that it only creeps */
  const reach = d => { const t = clamp((d + 1) / (grow + 1)); return d < 0 ? 0 : t < 1 ? (d === 0 ? .72 : 1) * (1 - (1 - t) ** 1.75) : 1 + .05 * (1 - Math.exp(-(d - grow) / 3)); };
  const blade = (b, d, i0) => { const k = reach(d - b.at), wk = Math.min(1, k * .55 + .42 * clamp(d / grow)), L = b.L * k, w = b.w * wk * (d < 1 ? .8 : 1); if (k <= 0) return null; const x = b.x * Math.min(1, k), y = b.y * Math.min(1, k), at = (u, v) => [x + b.e[0] * L * u + b.q[0] * w * v, y + b.e[1] * L * u + b.q[1] * w * v], [t, s] = b.T, h = b.h, out = u => .6 * (1 - u ** 1.35);
    const tip = at(1, b.lean), P = [[...at(-.12, -.46), 0], [...at(.4, -.45), .03], [...tip, -.012], [...at(t, out(t) - .02 * h[0]), 0], [...at(t + .03, out(t) + .055 * h[0]), -.05], [...at(s, out(s) - .02 * h[1]), 0], [...at(s + .04, out(s) + .07 * h[1]), -.07], [...at(-.1, .5), 0]];
    /* the dark side: a wedge that comes down from the tip along the front edge and ends as a point inside */
    const [a, va, c, vc] = b.D, dim = i0 === 2 || near && i0 > 1 ? [[0, -99], [1, -99], [0, -98]] : [[...at(1.02, b.lean - .1), 0], [...at(1, b.lean + .008), -.02], [...at(c + .06, vc), 0], [...at(c, vc + .05), .02], [...at(a, va), .02], [...at(Math.max(.3, a), -.3), .02], [...at(.6, -.62), 0]];
    return { f: ink(P), dim: ink(dim), tip, at }; };
  const lumps = d => { const k = Math.min(1.03, reach(d)), kk = d < 1 ? k * .75 : k; if (near) { const [x, y] = top.e, o = d < 1 ? .5 : 1; return [round(0, .05 * R * k, .14 * R * k * o, { s: 1.5, seed: seed + 2, nicks: 4, deep: .16, uneven: .08 }), round(x * .2 * R * kk, y * .16 * R * kk + .03 * R * k, .17 * R * k * o * p.belly / 100, { s: 1.2, rot: th, seed: seed + 1, nicks: 3, deep: .12 })]; }
    return [round(.4 * R * kk, .13 * R * k * p.belly / 100, .165 * R * k * p.belly / 100, { s: 1.25, seed: seed + 1, nicks: 1, deep: .06 }), ink([[-.33 * R * kk, 0, 0], [.2 * R * kk, 0, 0], [.16 * R * k, .27 * R * k, -.04], [-.06 * R * k, .19 * R * k, d < grow - 1 ? -.05 : .06]]), poly([[-.2 * R * kk, 0], [.5 * R * kk, 0], [.42 * R * kk, .2 * R * k], [.33 * R * k, .36 * R * k], [.02 * R * k, .3 * R * k], [-.12 * R * k, .2 * R * k]])]; };
  const whole = d => { const b = B.map((q, i) => blade(q, d, i)).filter(Boolean), l = lumps(d); return { b, l, f: any([...b.map(q => q.f), ...l]) }; };
  /* the bites. One in every gap between two points, seen from the middle, so that the points are what is left. From behind first, then on around */
  const full = whole(grow + 1), edge = a => { for (let r = R * 1.3; r > 0; r -= R * .02) if (full.f(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r) < 0) return r; return R * .1; };
  const points = [...full.b.filter((_, i) => i !== 2 || p.mix > 50).map(q => Math.atan2(q.tip[1] - C[1], q.tip[0] - C[0])), ...(near ? [th + Math.PI + .5, th + Math.PI - .6 - g(0, .2)] : [-Math.PI * .56, Math.PI + g(-.2, .1)])].map(a => (a + TAU + Math.PI * .56) % TAU - Math.PI * .56).sort((a, b) => a - b), gaps = points.map((a, i) => { const b = i + 1 < points.length ? points[i + 1] : points[0] + TAU; return { a, b, w: b - a }; });
  while (gaps.length < p.bites) { gaps.sort((a, b) => b.w - a.w); const q = gaps.shift(), m = mix(q.a, q.b, g(.38, .62)); gaps.push({ a: q.a, b: m, w: m - q.a }, { a: m, b: q.b, w: q.b - m }); }
  gaps.sort((a, b) => b.w - a.w); gaps.length = Math.min(gaps.length, p.bites);
  const from = Math.PI + th * (near ? 1 : .35), away = a => Math.abs(((a - from + Math.PI * 3) % TAU) - Math.PI) / Math.PI, order = gaps.map(q => ({ ...q, m: (q.a + q.b) / 2 })).sort((a, b) => away(a.m) - away(b.m)), bs = sizes(order.length, p.biteMix / 100, g).map(k => .55 + k * .55), last = n - 1;
  bs.sort((a, b) => b - a); const core = p.core / 100 * R;
  const O = order.map((q, i) => { const m = q.m + g(-.12, .12) * q.w, rho = edge(m), big = [1, .72, .95, .62, .85, .55, .75, .5][i % 8], r = clamp(rho * q.w * .5, .1 * R, .27 * R) * mix(big, .85, p.biteMix / 100) * p.biteSize / 100, c = [Math.cos(m), Math.sin(m)], at = p.biteStart + mix((i * 3 % order.length) / order.length * .4, i / Math.max(1, order.length - 1), p.backFirst / 100) * (n * .2) + g(-.3, .5), end = Math.min(last - .5, at + n * g(.5, .62));
    const way = m + g(-.35, .35), A = rho + r * .8, rr = Math.max(r * 1.1, core * g(2.1, 3)), Z = rr + core * [-.1, 1, .5, 1.4, .8][i % 5];
    return { r, c, m, at, end, sd: g(1, 900), pos: k => { const l = mix(A, Math.min(A, Z), k), z = mix(way, m, k); return [C[0] + Math.cos(z) * l, C[1] + Math.sin(z) * l, mix(r * .55, rr, k)]; } }; });
  /* two more with a place of their own: one under the blade that was thrown back, and the one that hollows out the longest blade from behind until its tip is a hook */
  const own = (x0, y0, r0, x1, y1, r1, at, end, m) => O.push({ m, at, end, sd: g(1, 900), pos: k => [mix(x0, x1, k), mix(y0, y1, k), mix(r0, r1, k)] });
  if (kick && !near) own(-.4 * R, -.03 * R, .07 * R, -.2 * R, 0, .17 * R, grow, grow + n * .4, Math.PI);
  { const r = .3 * R, at = (u, v) => [top.x + top.e[0] * u * R + top.q[0] * v * R, top.y + top.e[1] * u * R + top.q[1] * v * R], u = g(.8, .9), a = at(u - .08, .56 + Math.max(0, p.width / 170 - .27)), b = at(u, .335); own(...a, r, ...b, r, n * .32, n * .8, th + 1.5); }
  /* the last one goes through the middle from behind and below, so the middle ends as a hook and not as a stone */
  { const a = Math.PI + th * (near ? g(.85, 1.15) : g(.2, 1)), r = core * g(1.15, 1.45), x = Math.cos(a), y = Math.sin(a), q = Math.max(edge(a) + r * .7, r + core * 1.5), z = r * g(.55, .7); own(C[0] + x * q, C[1] + y * q, r * .6, C[0] + x * z, C[1] + y * z, r, n * .42, n * .86, a); }
  const done = (o, d) => { const t = ramp(o.at - 1, o.end, d); return t <= 0 ? 0 : 1 - (1 - t) ** 1.2; };
  const hole = (o, d, big = 1, dy = 0) => { const k = done(o, d); if (!k) return null; const [x, y, r] = o.pos(k), f = round(x, y + dy * r, r * big, { s: 1.1, rot: o.m + Math.PI / 2, seed: o.sd, nicks: 3, deep: .11, uneven: .06 }); if (big > 1) return f;
    /* the way it came in stays open, so a bite is never a hole with paint all round it */
    const [X, Y, q] = o.pos(0), way = line([[x, y, r * .72], [X, Y, Math.max(q, r * .72)]]); return (u, v) => smin(f(u, v), way(u, v), r * .3); };
  /* what a bite passes over leaves slivers. They stay where they were and get thinner */
  const Z = [], m = Math.round(p.slivers); for (let i = 0, tries = 0; i < m && tries < m * 12; tries++) { const o = O[Math.floor(g() * O.length)], t = mix(o.at + .6, Math.min(last - 1, o.end), g()), [x, y, r] = o.pos(done(o, t)), z = o.m + Math.PI + g(-1.25, 1.25), X = x + Math.cos(z) * r * .9, Y = y + Math.sin(z) * r * .9; if ((Y < 3 && !near) || full.f(X, Y) > -2 || O.some(q => { if (q === o) return false; const k = done(q, t); if (!k) return false; const [a, b, c] = q.pos(k); return len(X - a, Y - b) < c; })) continue;
    const l = R * p.sliverSize / 100 * mix(1.1, .42, ramp(grow, last, t)) * (i % 9 === 0 ? g(.9, 1.2) : i % 4 === 0 ? g(.4, .6) : g(.12, .26)); Z.push({ x: X, y: Y, z: z + Math.PI / 2 + g(-.25, .25), l, w: l * g(.07, .15) + R * .0045, t: Math.ceil(t), life: g(2.2, 4.6) * p.sliverLife / 100, c: g(-.25, .25), p: g(-.3, .5) }); i++; }
  const lay = d => {
    if (d < 0 || d >= n) return null; const w = whole(d), hs = O.map(o => hole(o, d)).filter(Boolean), after = ramp(grow + 1, last, d), tw = .045 * R * (1 - after);
    /* everything also gets thinner from outside, the far ends more than the middle */
    const thinner = p.crumble / 100 * R * (.02 * after + .12 * after ** 2.6), tear = p.torn / 100 * R * .035 * clamp((d - grow) / 2);
    /* thrown at the camera: every blade is off the street, so its underside shows below it */
    const thick = near ? .055 * R * Math.min(1, .5 + d * .25) * (1 - after * .55) : 0, shape = near ? (x, y) => { const v = w.f(x, y); return v > 40 ? v - thick : Math.min(v, w.f(x, y + thick)); } : w.f;
    const saw = (x, y) => { const a = x * top.e[0] + y * top.e[1], b = x * top.q[0] + y * top.q[1], s = .085 * R, k = a / s + .7 * Math.sin(b / (.05 * R) + seed), i = Math.floor(k), h = Math.sin(i * 12.9 + Math.round(b / (.11 * R)) * 78.2 + seed) * 43758.5; return h - Math.floor(h) > .72 ? tear * (k - i) ** 2 : 0; };
    const bodyF = (x, y) => { let v = shape(x, y); if (v > 30) return v; if (hs.length) { let h = FAR; for (const q of hs) h = smin(h, q(x, y), tw); v = Math.max(v, -h); } v += thinner * (.5 + len(x - C[0], y - C[1]) / R * .7); if (v > -9 && v < 9 && tear > .3) v += saw(x, y) * clamp(1.5 - 2 * len(x - C[0], y - C[1]) / R); return near ? v : Math.max(v, -y); };
    const sl = Z.map(z => { const e = d - z.t; if (e < 0 || e > z.life) return null; const k = 1 - e / (z.life + .6), a = z.l * .5 * (.6 + .4 * k), c = Math.cos(z.z), s = Math.sin(z.z); return ((X, Y) => ink([[...X(-a, 0), .03], [...X(a * z.p, -z.w * k * (1 + z.c)), 0], [...X(a, z.c * a), 0], [...X(-a * .2, z.w * k * .7), 0]]))((u, v) => [z.x + c * u - s * v, z.y + s * u + c * v]); }).filter(Boolean), slf = sl.length ? any(sl) : () => FAR;
    const solid = (x, y) => Math.min(bodyF(x, y), slf(x, y));
    /* the dark tone: a wedge on the front side of every blade, folds along the throw, a low band, and a crescent on the underside of every bite */
    const cres = plain || !p.under ? [] : O.filter(o => near || o.m > 2.2 || o.m < .6).map(o => hole(o, d, 1.04, .3 * p.under / 100)).filter(Boolean), dims = plain ? [] : [...w.b.map(q => q.dim), ...folds.map(q => q(d))].filter(Boolean), toe = shift(w.l[0], -.055 * R, .045 * R), heel = -.02 * R;
    const band = (x, y) => y - R * (.045 + .018 * Math.sin(x / (.09 * R) + seed)) * clamp(d), low = near ? (x, y) => -w.f(x, y) - after * 3 : d < 1 ? () => FAR : (x, y) => Math.min(band(x, y), plain ? FAR : Math.max(w.l[0](x, y), -toe(x, y)));
    const dark = (x, y) => { let v = low(x, y); for (const q of dims) v = Math.min(v, q(x, y) + .13 * R * after ** .7 + .09 * R * (1 - p.darkSide / 100)); for (const q of cres) v = Math.min(v, q(x, y)); return v; };
    const lit = (x, y) => { const b = bodyF(x, y); return Math.min(b > 3 ? b : Math.max(b, -dark(x, y)), slf(x, y) - .7); };
    return { solid, lit }; };
  const folds = Array.from({ length: p.folds }, (_, i) => { const u = (i + g(.2, .8)) / p.folds, h = g(.12, .24), x = near ? mix(-.16, .16, u) * R : mix(-.02, .3, u) * R, y = near ? (.2 - h) * R : h * R, l = R * (i ? g(.14, .2) : g(.26, .34)), a = near ? th + g(-.35, .35) : th * g(.45, .75), c = Math.cos(a), s = Math.sin(a), w = l * g(.1, .15); return d => d < 2 ? null : ink([[x, y, .03], [x + c * l * .7 + s * w, y + s * l * .7 - c * w, 0], [x + c * l, y + s * l, .03], [x + c * l * .45 - s * w, y + s * l * .45 + c * w, 0], [x + c * l * .42 - s * w * .3, y + s * l * .42 + c * w * .3, 0]]); });
  return d => lay(d - late);
}
/* the flat pointed sheet that runs out over the street before the big one (clip 57). It opens from the middle and only its points are left */
function sheet(p, g, R, dir = 0) {
  const m = p.ringPoints, z = sizes(m, 0, g), slot = z.map((_, i) => i).sort(() => g() - .5), T = []; let a = Math.PI + dir + g(-.3, .3); const lead = Math.floor(m / 2) + (g() < .5 ? 0 : 1);
  /* longest the way of the throw, nearly nothing behind, one long one off to the side */
  for (let i = 0; i < m; i++) { const w = TAU / m * g(.65, 1.35), b = a + w * g(.3, .7), f = .5 + .5 * Math.cos(b - dir); T.push({ a: b, a0: a, l: .34 + .34 * f + (i === lead ? .4 : slot[i] === 0 ? .38 : z[i] * .22) }); a += w; }
  return d => { if (d < 0 || d > 5) return null; const o = [.5, .9, 1.02, 1.07, 1.1, 1.12][d] * R, k = [0, .46, .66, .8, .92, 1.02][d], P = [], Q = [], at = (r, b) => [Math.cos(b) * r, Math.sin(b) * r * .42], base = (q, b) => o * (.3 + .24 * (.5 + .5 * Math.cos(b - dir)));
    for (const t of T) P.push([...at(base(t, t.a0), t.a0), .07 - t.l * .045], [...at(o * t.l, t.a), .07 - t.l * .045]);
    /* the middle is eaten by one uneven round bite from behind, so the sheet ends as an open half ring of points */
    const f = ink(P), h = k ? round(-.16 * R * (1.4 - k) * Math.cos(dir), -.16 * R * (1.4 - k) * Math.sin(dir), k * R * .62, { s: 1, seed: p.seed + 7, nicks: 4, deep: .14, uneven: .07 }) : null; return h ? (x, y) => Math.max(f(x, y), -h(x, y / .42) * .5) : f; };
}
Studio.add({
  key: 'spray', name: 'Sand spray',
  view: [-330, -330, 400, 390],
  feet: 0, noGlow: 1,
  common: { angle: 0 },
  params: [
    { id: 'reach', group: 'Force', name: 'Length of the longest blade', min: 60, max: 400, step: 5, def: 205, unit: ' units', main: 1, rnd: [140, 260] },
    { id: 'lift', group: 'Force', name: 'Thrown up', min: -30, max: 40, step: 2, def: 0, unit: '°', main: 1, rnd: [-14, 22], help: 'Below 0 stays low over the street, above 0 stands up' },
    { id: 'lumps', group: 'Shape', name: 'Blades', min: 1, max: 8, step: 1, def: 3, main: 1, rnd: [2, 6] },
    { id: 'mix', group: 'Shape', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 40], help: '0 is one big one, some medium, the rest small' },
    { id: 'width', group: 'Shape', name: 'Width of the blades', min: 15, max: 80, step: 1, def: 46, unit: '%', main: 1, rnd: [34, 60] },
    { id: 'spread', group: 'Shape', name: 'Fan', min: 20, max: 160, step: 5, def: 85, unit: '%', main: 1, rnd: [55, 125] },
    { id: 'nicks', group: 'Shape', name: 'Steps on the back', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [40, 150] },
    { id: 'torn', group: 'Shape', name: 'Torn edge', min: 0, max: 200, step: 5, def: 60, unit: '%', rnd: [20, 120] },
    { id: 'belly', group: 'Shape', name: 'Bulge at the foot', min: 40, max: 160, step: 5, def: 100, unit: '%', rnd: [75, 130] },
    { id: 'kick', group: 'Shape', name: 'Blade thrown back', min: 0, max: 160, step: 5, def: 100, unit: '%', rnd: [0, 130] },
    { id: 'bites', group: 'Bites', name: 'Bites', min: 2, max: 12, step: 1, def: 6, main: 1, rnd: [4, 9] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 40, max: 160, step: 5, def: 100, unit: '%', rnd: [80, 130] },
    { id: 'biteMix', group: 'Bites', name: 'Bites all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 40] },
    { id: 'biteStart', group: 'Bites', name: 'First bite in drawing', min: 1, max: 8, step: 1, def: 3, rnd: [2, 5] },
    { id: 'backFirst', group: 'Bites', name: 'Eaten from behind first', min: 0, max: 100, step: 5, def: 100, unit: '%', rnd: [40, 100], help: '0 is eaten on all sides at once' },
    { id: 'core', group: 'Bites', name: 'Middle that lasts', min: 0, max: 25, step: 1, def: 11, unit: '%', rnd: [7, 15] },
    { id: 'crumble', group: 'Bites', name: 'Crumbles away by itself', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [60, 140] },
    { id: 'slivers', group: 'Hooks and scraps', name: 'Slivers', min: 0, max: 80, step: 1, def: 34, rnd: [16, 60] },
    { id: 'sliverSize', group: 'Hooks and scraps', name: 'Length of the slivers', min: 4, max: 40, step: 1, def: 15, unit: '%', rnd: [9, 22] },
    { id: 'sliverLife', group: 'Hooks and scraps', name: 'Slivers stay', min: 40, max: 250, step: 10, def: 100, unit: '%', rnd: [70, 160] },
    { id: 'parts', group: 'Parts', name: 'Smaller sprays after it', min: 0, max: 3, step: 1, def: 0, main: 1 },
    { id: 'partSize', group: 'Parts', name: 'Size of the smaller ones', min: 25, max: 90, step: 5, def: 55, unit: '%', rnd: [35, 70] },
    { id: 'partGap', group: 'Parts', name: 'Drawings between them', min: 0, max: 6, step: 1, def: 2, rnd: [1, 3] },
    { id: 'ring', group: 'Parts', name: 'Flat sheet on the street first', on: 1, def: 0, main: 1 },
    { id: 'ringSize', group: 'Parts', name: 'Size of the sheet', min: 40, max: 180, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'ringPoints', group: 'Parts', name: 'Points of the sheet', min: 5, max: 16, step: 1, def: 9, rnd: [7, 12] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 26, step: 1, def: 14, main: 1, rnd: [11, 20] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 2, step: 1, def: 2, rnd: 0 },
    { id: 'darkSide', group: 'Tones and color', name: 'Dark side of the blades', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [60, 140] },
    { id: 'folds', group: 'Tones and color', name: 'Folds', min: 0, max: 5, step: 1, def: 1, rnd: [0, 3] },
    { id: 'under', group: 'Tones and color', name: 'Dark under the bites', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [50, 150] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#f3e6c4' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#b3a47c' }
  ],
  presets: [{ name: 'Small', set: {} }, { name: 'Big', set: { reach: 330, lumps: 5, width: 44, kick: 0, grow: 4, n: 20, bites: 7, slivers: 54, sliverSize: 11, parts: 2, ring: 1, biteStart: 5, core: 10, torn: 80, seed: 3 } }, { name: 'Low skid', set: { reach: 240, lift: -22, lumps: 4, spread: 55, width: 34, kick: 40, bites: 7, n: 13, seed: 6 } }, { name: 'Tall eruption', set: { reach: 300, angle: 90, lumps: 6, spread: 125, width: 32, kick: 120, grow: 3, n: 18, bites: 8, sliverSize: 11, slivers: 48, parts: 1, partSize: 45, seed: 5 } }],
  make(p, g) {
    const c = Math.cos(p.a), s = Math.sin(p.a), side = c < -.01 ? -1 : 1, near = s < -.34 ? 1 : 0, dir = Math.atan2(s, Math.abs(c)), up = clamp(.2 + p.lift * Math.PI / 180, 0, .9), th = near ? dir : clamp(Math.atan2(.95 + .22 * s, Math.max(.3, Math.abs(c) * .9)) + p.lift * Math.PI / 180, .3, 1.75);
    const R = p.reach, flat = p.ring ? sheet(p, g, R * .95 * p.ringSize / 100, near ? dir : 0) : null, wait = p.ring ? 1 : 0, main = spray(p, g, { R, th, late: wait, n: p.n - wait, kick: p.kick, count: p.lumps, near, dir, up });
    /* the small ones after it: back the other way first, then low in front. Each is a spray of its own, with fewer and shorter parts */
    const more = Array.from({ length: p.parts }, (_, i) => { const back = i % 2 === 0, k = p.partSize / 100 * [1, .72, .5][i], late = wait + p.grow - 1 + i * p.partGap, n = Math.max(6, Math.min(p.n - late, Math.round(p.n * .62))), q = { ...p, grow: Math.max(2, p.grow - 1), bites: Math.max(3, p.bites - 3), slivers: p.slivers * .35, folds: 0, biteStart: Math.max(2, p.biteStart - 1) }; if (near) return { m: back ? -1 : 1, x: back ? 0 : .3 * R, y: back ? .16 * R : -.02 * R, f: spray(q, g, back ? { R: R * k, th: g(1, 1.25), late, n, kick: 0, count: 3 } : { R: R * k, th, late, n, kick: 0, count: 2, plain: 1, near, dir: dir + g(.5, .7), up }) };
      return { m: back ? -1 : 1, x: (back ? -.2 : .42) * R, f: spray(q, g, { R: R * k, th: back ? g(.6, .85) : g(.35, .55), late, n, kick: i === 0 ? 0 : 0, count: 2 + (i === 0 ? 1 : 0), plain: back ? 0 : 1 }) }; });
    const way = (f, m, x, y = 0) => side * m < 0 || x || y ? (X, Y) => f((X * side - x) * m, Y - y) : f;
    return { n: p.n, draw: d => { const L = [], put = (o, m, x, y, rim) => { if (o && p.tones < 2) L.push({ col: p.light, f: way(o.solid, m, x, y), slack: 12 }); else if (o) L.push({ col: p.dark, f: way(o.solid, m, x, y), slack: 12 }, { col: p.light, f: way(rim ? (x, y) => o.lit(x, y) + rim : o.lit, m, x, y), slack: 12 }); }, s = flat && flat(d); if (s) L.push({ col: p.dark, f: way(s, 1, 0) }); if (more[0]) put(more[0].f(d), more[0].m, more[0].x, more[0].y); put(main(d), 1, 0, 0); for (const q of more.slice(1)) put(q.f(d), q.m, q.x, q.y, 4.5); return L; } };
  }
});
}
/* for bake.js: the first preset is the small one, the second the big one. f: the way of the throw on the screen */
{ const made = {}; window.sand = (d, { f, big }) => { const angle = ((f * 180 / Math.PI) % 360 + 360) % 360, k = angle + (big ? 'b' : 's'); return (made[k] ||= Studio.make('spray', { ...GENS.spray.presets[big ? 1 : 0].set, angle })).draw(d); }; }
