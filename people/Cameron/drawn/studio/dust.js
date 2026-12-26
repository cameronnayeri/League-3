'use strict';
/* A dust slam, after Sarkisov's GIFs 20 and 24. One pointed piece, then a few lumps of very different sizes, full in 3 drawings.
   Hidden inside the lumps lies what will last: the far edge of every lump as a hook, on necks that meet in one spine.
   Round bites eat all the rest, from behind or below. What is left gets thinner, so it breaks where it was thin.
   Big = more parts one after another (blades, side clouds, a ring), never the same drawing larger.
   Dust knows gravity: y = 0 is the street, and it rises whichever way the push goes.
   A push at the camera (200 to 340 degrees) is a drawing of its own: heap() */
{
const TABLE = (L, d) => { const i = clamp(Math.floor(d), 0, L.length - 1), j = Math.min(L.length - 1, i + 1); return mix(L[i], L[j], clamp(d - i)); };
/* one after another in the time of a normal cloud: 0 the first point, 3 full, 11 the last scrap */
const GROW = [0, .58, .84, .97, 1.04, 1.08, 1.11, 1.125, 1.135, 1.14, 1.145, 1.15];
const THICK = [0, 0, 0, 1.4, 1.12, .9, .72, .56, .42, .31, .21, .12], LESS = [0, 0, 0, 0, 0, .2, .9, 2, 3.1, 3.4, 2.6, 1.6];
const SHADE = [0, 0, 7, 11, 13, 12, 10, 7.5, 4.5, 2.6, 1.4, .8], SCRAP = [0, 0, 0, 0, 1, 1.1, 1, .85, .7, .52, .36, .22];
/* a stroke that others melt into: exact as far as a web can reach, quick beyond */
const limb = P => { const f = stroke(P); let a = FAR, b = -FAR, c = FAR, e = -FAR; for (const [x, y, r] of P) { const q = Math.max(0, r); a = Math.min(a, x - q); b = Math.max(b, x + q); c = Math.min(c, y - q); e = Math.max(e, y + q); } return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 40 ? m : f(x, y); }; };

/* one cloud. u: where it is thrown, k: its size, (ox, oy): where it starts, from: its first drawing, n: how many it has */
function cloud(p, g, { u, lumps, k = 1, ox = 0, oy = 0, from = 0, n, grow, scraps, spikes }) {
  const side = u[0] < 0 ? -1 : 1, rot = Math.atan2(u[1], u[0]), at = (a, b) => [u[0] * a - u[1] * b, u[1] * a + u[0] * b];
  /* the lumps. The biggest flies furthest, the others sit lower, left and right in turn, and always touch one that is there */
  const S = sizes(lumps, p.mix / 100, g), first = g() < .5 ? -1 : 1, J = [];
  const slots = S.slice(1).map((_, i) => mix(.36, .82, (i + .5) / Math.max(1, S.length - 1))).sort(() => g() - .5);
  S.forEach((s, i) => { const r = p.lumpSize * (i ? s : 1) * g(.95, 1.06), far = Math.ceil(i / 2), b = i ? first * (i % 2 ? 1 : -1) * p.spread * g(.8, 1.15) * (1 + (far - 1) * .55) : p.reach * g(-.12, .12); J.push({ i, r, a: i ? p.reach * slots[i - 1] * (1 - (far - 1) * .12) : p.reach * g(.93, 1.07), b: b + p.lean * (i ? .4 : 1) * side * -1 }); });
  for (let q = 0; q < 8; q++) for (let i = 1; i < J.length; i++) { let best = FAR, near = J[0]; for (let j = 0; j < J.length; j++) if (j !== i) { const A = J[i], B = J[j], l = Math.hypot(A.a - B.a, A.b - B.b) || 1, min = .72 * (A.r + B.r); if (l < min) { const m = (min - l) * .6 / l; A.a += (A.a - B.a) * m; A.b += (A.b - B.b) * m; } if (j < i && l - B.r < best) { best = l - B.r; near = B; } } const A = J[i], l = Math.hypot(A.a - near.a, A.b - near.b) || 1, max = .95 * (A.r + near.r); if (l > max) { A.a += (near.a - A.a) * (1 - max / l); A.b += (near.b - A.b) * (1 - max / l); } }
  const mid = J.reduce((m, j) => [m[0] + j.a * j.r, m[1] + j.b * j.r, m[2] + j.r], [0, 0, 0]);
  for (const j of J) { const [x, y] = at(j.a, j.b), [X, Y] = at(mid[0] / mid[2] * .62, mid[1] / mid[2]); j.w = j.i ? Math.atan2(y - Y, x - X) + g(-.25, .25) : rot + g(-.18, .18); j.s = p.stretch / 100 * g(.94, 1.07); const f = g() < .3 ? -1 : 1, l = p.hookLong / 100; j.arc = [f * side * g(1.45, 1.9) * l, -f * side * g(.95, 1.3) * l]; j.p = g(.28, .74); j.wide = g(.95, 1.25) * (j.i ? 1 : 1.05); j.seed = g(1, 900); j.nk = g(-.38, .38); j.nw = [g(12, 16), g(4, 7), g(12, 20)]; j.off = g(-.5, .7); j.top = clamp(j.a / p.reach - g(.12, .28), .18, .78); }
  J[0].off = .1;
  const bone = [[g(-14, 6), 4], [.3, g(-16, 16)], [.55, g(-16, 16)], [.76, g(-14, 14)]], bw = [g(14, 19), g(7, 10), g(16, 22), g(9, 13), g(20, 26)];
  const seedOf = Array.from({ length: 40 }, () => g(1, 900)), way = p.from === 'below' ? 1 : p.from === 'middle' ? 2 : 0;
  const more = sizes(p.bites, p.biteMix / 100, g).map((s, i) => { const j = J[Math.floor(g(0, J.length))], z = way === 1 ? -Math.PI / 2 + g(-.8, .8) : way === 2 ? g(0, TAU) : j.w + Math.PI + g(-1.1, 1.1), l = j.r * (way === 2 ? g(0, .4) : g(.75, 1.15)); return { a: z, l, j, r: p.lumpSize * .72 * s ** .7 * p.biteSize / 100, t: 2.2 + i * .28 + g(0, .4), seed: g(1, 900) }; });
  const late = sizes(p.breaks, 0, g).map(s => ({ j: Math.floor(g(0, J.length)), t: g(.15, .85), off: g(-8, 8), r: p.lumpSize * .34 * s, at: g(5, 8.5), seed: g(1, 900) }));
  const barbs = Array.from({ length: p.teeth }, () => ({ j: Math.floor(g(0, J.length)), t: g(.15, .8), a: rot + Math.PI + g(-1, 1), l: g(18, 36), w: g(5, 9) }));
  const Z = sizes(scraps, .1, g).map((s, i) => { const j = J[i === 0 ? 0 : Math.floor(g(0, J.length))], z = j.w + g(-1.5, 1.5); return { j, z, out: g(.95, 1.35), l: p.scrapSize * (i ? s * 1.1 : 1.5), w: i ? g(.12, .19) : .1, a: z + Math.PI / 2 * (g() < .5 ? 1 : -1) + g(-.5, .5), c: i ? .2 : .3, till: g(.8, 1.05) }; });
  const tips = Array.from({ length: spikes }, (_, i) => ({ a: rot + (i - (spikes - 1) / 2) * .34 + g(-.08, .08), s: i === Math.floor(spikes / 2) ? 1 : g(.45, .75) }));
  const last = n - 1, full = Math.min(grow, Math.max(1, last - 3)), late0 = clamp((p.biteStart - 3) * 8 / Math.max(1, last - full), -1, 5), nick = p.nicks / 100, long = p.nickSize, tw = seedOf[30];

  return d => {
    d -= from; if (d < 0 || d > last) return null;
    const D = d <= full ? d * 3 / full : 3 + (d - full) * 8 / Math.max(1, last - full), E = D < 3 + late0 ? Math.min(D, 3) : 3 + (D - 3 - late0) * 8 / (8 - late0);
    const place = (f, y0 = 0) => (x, y) => { const Y = (y - oy) / k; const v = f((x - ox) / k, Y); return (Y < y0 ? Math.max(v, y0 - Y) : v) * k; };
    /* 1. the first drawing: pointed, already leaning the way it will go */
    if (D < 1 && spikes) { const q = mix(.62, 1.05, D) * p.reach * .56, P = [[-side * q * .42, 0]], Q = tips.slice().sort((a, b) => side * (b.a - a.a)); Q.forEach((t, i) => { P.push([Math.cos(t.a) * q * t.s, Math.max(4, Math.sin(t.a) * q * t.s)]); if (i < Q.length - 1) { const a = (t.a + Q[i + 1].a) / 2; P.push([Math.cos(a) * q * .36, Math.max(3, Math.sin(a) * q * .36)]); } }); P.push([side * q * .24, 0]); const f = poly(P); return { solid: place(f), tone: o => place((x, y) => Math.max(f(x, y), f(x + side * q * .07 * o, y - q * .1 * o))) }; }
    const gr = TABLE(GROW, Math.max(spikes ? .8 : .4, D)), creep = 1 + (gr - 1) * p.creep / 100, G = gr > 1 ? creep : gr;
    const L = J.map(j => { const [x, y] = at(j.a * G, j.b * (.6 + .4 * G)), R = j.r * (.66 + .34 * G); return { ...j, x, y: Math.max(y, R * .6), R }; }), A = L[0];
    /* 2. the lumps and the skirt that ties them to the street */
    const body = [], big = []; for (const j of L) { const f = round(j.x, j.y, j.R, { s: j.s, rot, seed: j.seed, nicks: 3, deep: .085 * nick * 1.6 }); body.push(f); big.push(f); const w = p.foot * (.35 + .5 * j.r / J[0].r) * (.5 + .5 * G); body.push(limb([[j.x * .22 + side * -4, w * .3, w], [j.x, j.y, j.R * .62]])); }
    const m = TABLE(THICK, E), less = TABLE(LESS, E), hk = p.hookWidth / 100, nk = p.neck / 100, W = v => v * m - less;
    /* 3. what will last */
    const K = [], paths = []; if (E >= 3) {
      const ends = L.map(j => { const sh = 1 - .62 * ramp(6, 11, E), a = j.arc[0] * sh, b = j.arc[1] * sh, th = j.R * .34 * j.wide * hk, p0 = j.p; K.push(limb(along(18, t => { const v = mix(a, b, t), e = Math.abs(t - p0) / (t < p0 ? p0 : 1 - p0), R = j.R * (1.02 - .1 * e ** 3) - th * .8 * m * (1 - e * .6); return [j.x + Math.cos(j.w + v) * R * j.s, j.y + Math.sin(j.w + v) * R, W(th * (1 - e ** 1.25) ** 1.15)]; }))); const v = mix(a, b, p0); return [j.x + Math.cos(j.w + v) * j.R * .8 * j.s, j.y + Math.sin(j.w + v) * j.R * .8]; });
      const N = [[bone[0][0], 4], ...bone.slice(1).map(([t, b]) => { const [x, y] = at(mix(0, A.a * G, t), b + A.b * t * t); return [x, Math.max(10, y)]; }), ends[0]], spine = soft(N.map(([x, y], i) => [x, y, bw[i] * nk]), 6);
      K.push(limb(spine.map(([x, y, r]) => [x, y, W(r)]))); paths.push(spine);
      L.slice(1).forEach((j, i) => { const s = spine[Math.round(j.top * (spine.length - 1))], e = ends[i + 1], dx = e[0] - s[0], dy = e[1] - s[1], P = bend(s[0], s[1], (s[0] + e[0]) / 2 - dy * j.nk, (s[1] + e[1]) / 2 + dx * j.nk, e[0], e[1], t => nk * (t < .5 ? mix(j.nw[0], j.nw[1], 1 - (1 - 2 * t) ** 1.8) : mix(j.nw[1], j.nw[2], (2 * t - 1) ** 1.8)), 10); K.push(limb(P.map(([x, y, r]) => [x, y, W(r)]))); paths.push(P); });
      /* torn teeth on the sides, all pointing back to where the push came from */
      for (const b of barbs) { const P = paths[b.j], q = P[Math.round(b.t * (P.length - 1))]; K.push(limb(along(4, t => [q[0] + Math.cos(b.a) * b.l * t, q[1] + Math.sin(b.a) * b.l * t, W(b.w * (1 - t))]))); } }
    const web = p.web * Math.min(1, m * 1.1), brk = late.map(b => { const q = ramp(b.at - 1, b.at + 2.5, E); if (!q || !paths.length) return 0; const P = paths[b.j % paths.length], c = P[Math.round(b.t * (P.length - 1))]; return round(c[0] + b.off, c[1] + b.off * .6, b.r * mix(.35, 1.1, q), { seed: b.seed, nicks: 2, deep: .1 }); }).filter(Boolean);
    const keep = (x, y) => { let v = FAR; for (const f of K) v = smin(v, f(x, y), web); if (v < 12) for (const b of brk) v = Math.max(v, -b(x, y)); return v; };
    /* 4. bites: each lump is swallowed by its own, and a few more of very different sizes */
    const B = []; for (const j of L) { const s = j.i ? 2.6 + (j.i * .55) % 1.4 : 3.2, q = ramp(s - 1, s + 3.2, E); if (E > 2.2 && q > 0) { const e = 1 - (1 - q) ** 1.8, l = way === 2 ? 0 : mix(1.4, .1, e) * j.R, z = way === 1 ? Math.PI / 2 : j.w; B.push(round(j.x - Math.cos(z) * l, j.y - Math.sin(z) * l, j.R * mix(way === 2 ? .15 : .3, 1.15, e), { s: j.s, rot, seed: j.seed + 50, nicks: 3, deep: .1 })); } }
    if (E > 2.2) for (const b of more) { const q = ramp(b.t - .6, b.t + 3.2, E); if (q > 0) { const e = 1 - (1 - q) ** 1.7, j = L[b.j.i], l = b.l * mix(1.25, .75, e); B.push(round(j.x + Math.cos(b.a) * l, j.y + Math.sin(b.a) * l, b.r * mix(.3, 1.2, e), { seed: b.seed, nicks: 3, deep: .1 })); } }
    const whole = E < 6.6, tw0 = 6 * Math.min(1, m || .9) * nick * 1.6, some = E < 4 ? .78 : .86;
    const raw = (x, y) => { let v = FAR; if (whole) { v = any0(body, x, y); if (v < 20) { for (const b of B) v = Math.max(v, -b(x, y)); } } if (E >= 3) { const q = keep(x, y); v = Math.min(v, E < 5 && whole ? Math.max(q, any0(body, x, y) - (E - 3) * 4) : q); } return v; };
    /* torn edges: they rise slowly and drop at once, back along the push */
    const tear = (x, y) => { const a = x * u[0] + y * u[1], b = y * u[0] - x * u[1], q = a / long + .6 * Math.sin(b / 21 + tw), i = Math.floor(q), h = Math.sin(i * 12.9 + Math.round(b / 40) * 78.2 + tw) * 43758.5; return h - Math.floor(h) > some ? tw0 * (q - i) ** 2 : 0; };
    /* 5. scraps stay where they broke off and only get thinner */
    const bits = []; if (E >= 4) { const s = TABLE(SCRAP, E); for (const z of Z) { const h = s * ramp(11 * z.till + 1, 11 * z.till - 1, E); if (h <= .05) continue; const x = z.j.a, j = L[z.j.i], X = j.x + Math.cos(z.z) * j.R * z.out * j.s, Y = Math.max(7, j.y + Math.sin(z.z) * j.R * z.out), c = Math.cos(z.a) * z.l * s * .5, e = Math.sin(z.a) * z.l * s * .5; bits.push(line(leaf(X - c, Y - e, X + c, Y + e, z.l * z.w * h, { curl: z.c }))); } }
    const solid = (x, y) => { const v = raw(x, y); return v < 9 && v > -9 ? v + tear(x, y) : v; }, loose = (x, y) => any0(bits, x, y);
    const sh = TABLE(SHADE, Math.min(11, E)), la = p.lightFrom * Math.PI / 180, lx = Math.cos(la), ly = Math.sin(la);
    /* the second tone lies away from the light, and between two lumps. Small lumps are in front */
    const lit = o => { const F = L.map(j => { const q = j.R * (j.i ? .17 : .08) * o; return round(j.x + lx * q, j.y + ly * q, j.R * (j.i ? .91 : .97), { s: j.s, rot, seed: j.seed, nicks: 3, deep: .085 * nick * 1.6 }); }); return (x, y) => { let v = FAR, front = FAR; for (let i = L.length - 1; i >= 0; i--) { v = Math.min(v, Math.max(F[i](x, y), 2 - front)); front = Math.min(front, big[i](x, y)); } return v; }; };
    return { solid: place((x, y) => Math.min(solid(x, y), loose(x, y))), tone: o => { const F = lit(o), q = sh * o; return place((x, y) => { let v = solid(x, y); if (v < 1) { const s = Math.max(v, solid(x - lx * q, y - ly * q)); v = whole ? Math.max(s, Math.min(F(x, y), E >= 4 ? keep(x, y) + q * .4 : FAR)) : s; } return Math.min(v, loose(x, y) + 1.4 * Math.min(1, o)); }); } };
  };
}
const any0 = (L, x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };

/* the same slam thrown at the camera. Turning the side view does not work here: with gravity it looks like a slam aimed up, without it like something hanging down.
   So it is a drawing of its own: domes that stand on the street, seen from above and in front. The nearest covers the others and its foot runs down the picture.
   The bites come from under the domes, so crests are left that lean over toward the camera, each with one leg on the street and one tip in the air (GIF 25).
   e: the push on the picture, already flattened by the camera */
function heap(p, g, { e, from = 0, n, grow }) {
  const run = Math.hypot(...e), far = p.reach * run, ex = e[0] / run, ey = e[1] / run, lift = p.lift / 100, nick = p.nicks / 100, long = p.nickSize, way = Math.abs(ex) < .2 ? (g() < .5 ? -1 : 1) : Math.sign(ex);
  /* the domes: (x, y) is the spot on the street under each. The biggest is the nearest, the next lies behind it and higher, the rest left and right in turn */
  const S = sizes(p.lumps, p.mix / 100, g), J = S.map((s, i) => {
    const r = p.lumpSize * (i ? s * 1.08 : 1.1) * g(.95, 1.06), row = Math.ceil(i / 2), w = i ? (i % 2 ? -way : way) : 0, a = i ? far * [.18, .5, 0, .24, .3, .05][(i - 1) % 6] * g(.85, 1.15) : far * .84, b = i ? w * p.spread * (i % 2 ? 1 : 1.35) * [0, 1.04, .5, 1.6][row] * g(.9, 1.1) : g(-6, 6);
    return { i, r, s: mix(1, p.stretch / 100, .35) * g(.96, 1.06), x: ex * a - b * ey, y: ey * a - Math.abs(b) * .1 * Math.abs(ey) + b * ex * .62, up: (i ? (i % 2 ? .95 : .6) : .4) * r * mix(.45, 1, lift), way: i ? (b < 0 ? -1 : 1) : way, seed: g(1, 900), wide: g(.92, 1.2), tip: g(-.35, .3), leg: g(-.15, .25), top: g(.5, .64), at: i ? g(-.5, .9) : 0 }; });
  for (let q = 0; q < 8; q++) for (let i = 1; i < J.length; i++) { const A = J[i]; let near = J[0], best = FAR; for (let j = 0; j < i; j++) { const B = J[j], l = Math.hypot(A.x - B.x, A.y + A.up - B.y - B.up) || 1, min = .74 * (A.r + B.r); if (l < min) { const m = (min - l) * .7 / l; A.x += (A.x - B.x) * m; A.y += (A.y + A.up - B.y - B.up) * m * .5; } if (l - B.r < best) { best = l - B.r; near = B; } } const l = Math.hypot(A.x - near.x, A.y + A.up - near.y - near.up) || 1, max = .92 * (A.r + near.r); if (l > max) { A.x += (near.x - A.x) * (1 - max / l); A.y += (near.y + near.up - A.y - A.up) * (1 - max / l); } }
  const main0 = J[0]; J.sort((a, b) => b.y - a.y); const main = J.findIndex(j => !j.i);
  /* points of the first drawing, low and wide, and the toes: the low dark foot that is pushed ahead over the street. It is eaten first */
  const tips = Array.from({ length: p.spikes }, (_, i) => ({ a: Math.atan2(ey, ex) + (i - (p.spikes - 1) / 2) * .62 + g(-.12, .12), l: far * (i === Math.floor(p.spikes / 2) ? .56 : g(.3, .42)) }));
  const toes = [1, g(.56, .72), g(.3, .4)].map((s, i) => { const w = [-way * g(.42, .62), way * g(.1, .3), -way * g(1.1, 1.25)][i], B = main0; return { x: B.x + w * B.r, y: B.y - B.r * [.3, .38, .1][i] * g(.85, 1.15), r: p.foot * 1.2 * s * B.r / 78, s: g(1.05, 1.25), seed: g(1, 900), gone: 3.1 + i * .35 }; });
  const from2 = p.from === 'middle' ? 2 : p.from === 'below' ? 1 : 0;
  const more = sizes(p.bites, p.biteMix / 100, g).map((s, i) => { const j = Math.floor(g(0, J.length)), a = from2 === 2 ? g(0, TAU) : -Math.PI / 2 + g(-1.1, 1.1); return { j, a, l: from2 === 2 ? g(0, .4) : g(.75, 1.1), r: p.lumpSize * .62 * s ** .7 * p.biteSize / 100, t: 2.4 + i * .3 + g(0, .4), seed: g(1, 900) }; });
  const late = sizes(p.breaks, 0, g).map(s => ({ j: Math.floor(g(0, J.length)), t: g(.2, .8), off: g(-6, 6), r: p.lumpSize * .32 * s, at: g(5, 8), seed: g(1, 900) }));
  const barbs = Array.from({ length: p.teeth }, () => ({ j: Math.floor(g(0, J.length)), t: g(.12, .8), a: -Math.PI / 2 + g(-.7, .7), l: g(16, 34), w: g(5, 9) }));
  const Z = sizes(p.scraps, .1, g).map((s, i) => { const j = Math.floor(g(0, J.length)), z = g(-.5, Math.PI + .5); return { j: i ? j : main, z, out: g(1.02, 1.32), l: p.scrapSize * (i ? s * 1.1 : 1.4), w: i ? g(.13, .2) : .12, a: z + Math.PI / 2 + g(-.5, .5), c: i ? .2 : .3, till: g(.8, 1.05) }; });
  const last = n - 1, full = Math.min(grow, Math.max(1, last - 3)), late0 = clamp((p.biteStart - 3) * 8 / Math.max(1, last - full), -1, 5), tw = g(1, 900);

  return d => {
    d -= from; if (d < 0 || d > last) return null;
    const D = d <= full ? d * 3 / full : 3 + (d - full) * 8 / Math.max(1, last - full), E = D < 3 + late0 ? Math.min(D, 3) : 3 + (D - 3 - late0) * 8 / (8 - late0);
    /* 1. the first drawing: one low piece with its points toward the camera */
    if (D < 1 && p.spikes) { const q = mix(.75, 1.15, D), P = [], A = tips.slice().sort((a, b) => a.a - b.a), at = (a, l) => P.push([Math.cos(a) * l * q, Math.sin(a) * l * q]); at(A[0].a - .9, far * .25); A.forEach((t, i) => { at(t.a, t.l); if (i < A.length - 1) at((t.a + A[i + 1].a) / 2, far * .3); }); at(A[A.length - 1].a + .9, far * .25); at(Math.atan2(ey, ex) + Math.PI - .5, far * .3); const f = poly(P); return { solid: f, tone: o => (x, y) => Math.max(f(x, y), f(x - ex * 4 * o, y - 7 * o)) }; }
    const gr = TABLE(GROW, Math.max(p.spikes ? .8 : .4, D)), creep = 1 + (gr - 1) * p.creep / 100, G = gr > 1 ? creep : gr;
    const L = J.map(j => { const R = j.r * (.6 + .4 * G); return { ...j, R, x: j.x * G + p.lean * way * .5 * G, y: j.y * G + j.up * (.55 + .45 * G) }; });
    /* 2. the domes. Seen from above the lower half of a dome is flatter than its top */
    const FLAT = .74, dome = (j, x, y, R, q) => { const f = round(x, y, R, { s: j.s, rot: 0, seed: j.seed + q, nicks: 3, deep: .085 * nick * 1.6 }); return (X, Y) => f(X, Y < y ? y + (Y - y) / FLAT : Y); };
    const N = [...L, ...toes.map(j => ({ ...j, R: j.r * (.4 + .6 * G), x: j.x * G + p.lean * way * .3 * G, y: j.y * G + j.r * .2 }))], big = L.map(j => dome(j, j.x, j.y, j.R, 0)), foot = N.slice(L.length).map(j => dome(j, j.x, j.y, j.R, 0)), body = [...big, melt(foot, 26)];
    if (E < 3.6) for (const j of L) if (j.i) body.push(limb([[0, 0, p.foot * .5 * G], [j.x, j.y - j.R * .2, j.R * .6]]));
    const m = TABLE(THICK, E), less = TABLE(LESS, E), hk = p.hookWidth / 100, W = v => v * m - less, hl = p.hookLong / 100;
    /* 3. what will last: over every dome one crest, from its leg on the street over the top to a tip that hangs in the air */
    const K = [], paths = []; if (E >= 3) for (const j of L) {
      const sh = 1 - .5 * ramp(6, 11, E), a0 = Math.PI / 2 + j.way * (1.75 + j.leg) * hl * sh, a1 = Math.PI / 2 - j.way * (1.45 + j.tip) * hl * sh, th = j.R * .36 * j.wide * hk, P = along(20, t => { const v = mix(a0, a1, t), q = Math.abs(t - j.top) / (t < j.top ? j.top : 1 - j.top), w = th * (t < j.top ? mix(.3 * p.neck / 100, 1, (1 - q) ** .8) : (1 - q ** 1.35)), R = j.R * (1.02 - .12 * q ** 3) - Math.max(w, 0) * .8 * m, s = Math.sin(v); return [j.x + Math.cos(v) * R * j.s, j.y + s * R * (s < 0 ? FLAT : 1), W(w)]; });
      /* the leg runs on along the street, away from the middle and toward the camera */
      const q = P[0], out = j.R * (j.i ? .3 : .42) * sh; P.unshift([q[0] - j.way * out * .55 + ex * out * .5, q[1] + ey * out * .55, W(th * .16 * p.neck / 100)]); paths.push(P); K.push(limb(P)); }
    if (E >= 3) for (const b of barbs) { const P = paths[b.j], q = P[Math.round(b.t * (P.length - 1))]; K.push(limb(along(4, t => [q[0] + Math.cos(b.a) * b.l * t, q[1] + Math.sin(b.a) * b.l * t, W(b.w * (1 - t))]))); }
    const web = p.web * .8 * Math.min(1, m * 1.1), brk = late.map(b => { const q = ramp(b.at - 1, b.at + 2.5, E); if (!q || !paths.length) return 0; const P = paths[b.j], c = P[Math.round(b.t * (P.length - 1))]; return round(c[0] + b.off, c[1] - 5, b.r * mix(.35, 1.1, q), { seed: b.seed, nicks: 2, deep: .1 }); }).filter(Boolean);
    const keep = (x, y) => { let v = FAR; for (const f of K) v = smin(v, f(x, y), web); if (v < 12) for (const b of brk) v = Math.max(v, -b(x, y)); return v; };
    /* 4. the bites start at the foot and climb into the domes, the nearest dome first */
    const B = []; if (E > 2.2) { for (const j of L) { const s = j.i ? 2.9 + j.at : 2.7, q = ramp(s - 1, s + 3.1, E); if (q > 0) { const o = 1 - (1 - q) ** 1.7, l = from2 === 2 ? 0 : mix(1.3, .2, o) * j.R, x = from2 ? 0 : -j.way * -.45 * l; B.push(dome({ ...j, s: j.s }, j.x + x, j.y - l, j.R * mix(from2 === 2 ? .15 : .42, 1.2, o), 50)); } }
      /* the toes go from behind, the last bit of them at the leg */
      for (const j of N) if (j.gone) { const q = ramp(j.gone - .9, j.gone + 1.6, E); if (q > 0) B.push(round(j.x + main0.way * j.R * mix(-1.5, -.1, q), j.y + j.R * mix(1.1, .1, q), j.R * j.s * mix(.4, 1.3, q), { seed: j.seed + 9, nicks: 2, deep: .1 })); }
      for (const b of more) { const q = ramp(b.t - .6, b.t + 3.2, E); if (q > 0) { const o = 1 - (1 - q) ** 1.7, j = L[b.j], l = b.l * j.R * mix(1.2, .75, o); B.push(round(j.x + Math.cos(b.a) * l, j.y + Math.sin(b.a) * l, b.r * mix(.3, 1.2, o), { seed: b.seed, nicks: 3, deep: .1 })); } } }
    const whole = E < 6.6, tw0 = 6 * Math.min(1, m || .9) * nick * 1.6, some = E < 4 ? .78 : .86;
    const raw = (x, y) => { let v = FAR; if (whole) { v = any0(body, x, y); if (v < 20) for (const b of B) v = Math.max(v, -b(x, y)); } if (E >= 3) { const q = keep(x, y); v = Math.min(v, E < 5 && whole ? Math.max(q, any0(body, x, y) - (E - 3) * 4) : q); } return v; };
    const tear = (x, y) => { const a = x * way * .5 + y * .87, b = y * way * .5 - x * .87, q = a / long + .6 * Math.sin(b / 21 + tw), i = Math.floor(q), h = Math.sin(i * 12.9 + Math.round(b / 40) * 78.2 + tw) * 43758.5; return h - Math.floor(h) > some ? tw0 * (q - i) ** 2 : 0; };
    const bits = []; if (E >= 4) { const s = TABLE(SCRAP, E); for (const z of Z) { const h = s * ramp(11 * z.till + 1, 11 * z.till - 1, E); if (h <= .05) continue; const j = L[z.j], v = Math.sin(z.z), X = j.x + Math.cos(z.z) * j.R * z.out * j.s, Y = j.y + v * j.R * z.out * (v < 0 ? FLAT : 1), c = Math.cos(z.a) * z.l * s * .5, q = Math.sin(z.a) * z.l * s * .5; bits.push(line(leaf(X - c, Y - q, X + c, Y + q, z.l * z.w * h, { curl: z.c }))); } }
    const solid = (x, y) => { const v = raw(x, y); return v < 9 && v > -9 ? v + tear(x, y) : v; }, loose = (x, y) => any0(bits, x, y);
    const sh = TABLE(SHADE, Math.min(11, E)), la = p.lightFrom * Math.PI / 180, lx = Math.cos(la), ly = Math.sin(la);
    /* the second tone: the low side of every dome, and between two of them. The nearest is in front */
    const lit = o => { const F = L.map(j => { const q = j.R * .15 * o; return dome(j, j.x + lx * q, j.y + ly * q, j.R * .93, 0); }); return (x, y) => { let v = FAR, front = FAR; for (let i = L.length - 1; i >= 0; i--) { v = Math.min(v, Math.max(F[i](x, y), 2 - front)); front = Math.min(front, big[i](x, y)); } return v; }; };
    return { solid: (x, y) => Math.min(solid(x, y), loose(x, y)), tone: o => { const F = lit(o), q = sh * o; return (x, y) => { let v = solid(x, y); if (v < 1) { const s = Math.max(v, solid(x - lx * q, y - ly * q)); v = whole ? Math.max(s, Math.min(F(x, y), E >= 4 ? keep(x, y) + q * .4 : FAR)) : s; } return Math.min(v, loose(x, y) + 1.4 * Math.min(1, o)); }; } };
  };
}

/* blades: one sheaf along the push, thrown out ahead of the cloud. They are eaten from the root, so the tips go last */
function sheaf(p, g, u, near) {
  const side = u[0] < 0 ? -1 : 1, a0 = Math.atan2(u[1], u[0]), S = sizes(p.blades, 0, g), fan = p.fan * Math.PI / 180 * (near ? 1.9 : 1), L = S.map((s, i) => { const o = i === 0 ? g(-.12, .12) : (i % 2 ? 1 : -1) * Math.ceil(i / 2) / Math.ceil(p.blades / 2) * g(.75, 1.1) * .5; return { a: a0 + o * fan, l: p.bladeLong * (i ? mix(.5, .95, s) : 1), w: p.bladeWide * (i ? mix(.5, 1, s) : 1), at: i < 2 ? 0 : i % 2, c: g(.03, .11) * -side }; });
  const OUT = [.42, .86, 1, 1.04, 1.06, 1.07, 1.08], ROOT = [0, 0, .08, .3, .54, .74, .9], FAT = [.85, 1, .92, .72, .48, .28, .12];
  return d => { const P = []; for (const b of L) { const e = d - b.at; if (e < 0 || e > 6) continue; const k = OUT[e], r = ROOT[e], c = Math.cos(b.a) * b.l * k, s = (near ? Math.sin(b.a) * .83 : Math.max(.1, Math.sin(b.a))) * b.l * k; P.push(limb(leaf(c * r, s * r, c, s, b.w * (near ? 1 + .3 * Math.max(0, -Math.sin(b.a)) : 1) * FAT[e], { at: d < 3 ? .32 : .24, foot: d < 3 ? .75 : 0, curl: b.c }))); }
    if (!P.length) return null; const web = d < 3 ? 14 : 0, f = (x, y) => { let v = FAR; for (const q of P) v = smin(v, q(x, y), web); return y < 0 && !near ? Math.max(v, -y) : v; }; return { solid: f, tone: o => (x, y) => Math.max(f(x, y), f(x + side * 3 * o, y - 9 * o)) }; };
}
/* a ring lying on the street: a few long thin pieces of one circle, big, medium and small, that race out and run dry */
function ring(p, g) {
  const n = 4, S = sizes(n, 0, g), all = S.reduce((a, b) => a + b, 0), L = []; let a = g(0, TAU); for (const s of S) { const w = s / all * TAU; L.push({ a: a + w * .5, w: w * .82, p: g(.25, .75) }); a += w; }
  const R = [.5, .82, .95, 1.01, 1.04, 1.06], W = [1, .85, .6, .4, .24, .12], O = [1, .95, .8, .62, .44, .28];
  return d => { if (d < 0 || d > 5) return null; const f = any(L.map(q => { const F = limb(along(16, t => { const e = Math.abs(t - q.p) / (t < q.p ? q.p : 1 - q.p), z = q.a + (t - .5) * q.w * O[d]; return [Math.cos(z) * p.ringSize * R[d], Math.sin(z) * p.ringSize * R[d], p.ringWide * .5 * W[d] * (1 - e ** 1.4)]; })); return F; })); return { solid: (x, y) => f(x, (y + 4) / .5) * .6 }; };
}

Studio.add({
  key: 'dust', name: 'Dust slam', view: [-330, -250, 330, 340], feet: 0, noGlow: 1, common: { angle: 65 },
  params: [
    { id: 'lift', group: 'Force', name: 'Goes up by itself', min: 0, max: 100, step: 5, def: 100, unit: '%', help: '0 follows the direction, 100 always rises', rnd: [60, 100] },
    { id: 'reach', group: 'Force', name: 'How far it is thrown', min: 60, max: 260, step: 5, def: 190, unit: ' units', main: 1, rnd: [140, 220] },
    { id: 'lumps', group: 'Shape', name: 'Lumps', min: 1, max: 7, step: 1, def: 3, main: 1, rnd: [2, 5] },
    { id: 'lumpSize', group: 'Shape', name: 'Size of the biggest lump', min: 30, max: 120, step: 2, def: 78, unit: ' units', main: 1, rnd: [62, 92] },
    { id: 'mix', group: 'Shape', name: 'All the same size', min: 0, max: 100, step: 5, def: 10, unit: '%', help: '0 is one big one, some medium, the rest small', rnd: [0, 40] },
    { id: 'spread', group: 'Shape', name: 'Width', min: 20, max: 130, step: 2, def: 64, unit: ' units', rnd: [44, 90] },
    { id: 'lean', group: 'Shape', name: 'Lean', min: -60, max: 60, step: 5, def: 0, unit: ' units', help: 'Above 0 the top tips over forward', rnd: [-20, 40] },
    { id: 'stretch', group: 'Shape', name: 'Stretched along the push', min: 80, max: 170, step: 5, def: 120, unit: '%', rnd: [105, 140] },
    { id: 'foot', group: 'Shape', name: 'Width at the street', min: 10, max: 100, step: 5, def: 45, unit: ' units', rnd: [30, 65] },
    { id: 'spikes', group: 'Shape', name: 'Points in the first drawing', min: 0, max: 5, step: 1, def: 2, rnd: [1, 4] },
    { id: 'nicks', group: 'Shape', name: 'Torn edge', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [30, 80] },
    { id: 'nickSize', group: 'Shape', name: 'Length of the tears', min: 14, max: 80, step: 2, def: 34, unit: ' units', rnd: [26, 50] },
    { id: 'bites', group: 'Bites', name: 'Extra bites', min: 0, max: 12, step: 1, def: 6, main: 1, help: 'Every lump has one of its own already', rnd: [3, 9] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 30, max: 180, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'biteMix', group: 'Bites', name: 'Bites all the same size', min: 0, max: 100, step: 5, def: 10, unit: '%', rnd: [0, 40] },
    { id: 'from', group: 'Bites', name: 'Bites come from', pick: [['behind', 'Behind'], ['below', 'Below'], ['middle', 'The middle']], def: 'behind' },
    { id: 'biteStart', group: 'Bites', name: 'First bite in drawing', min: 2, max: 8, step: 1, def: 3, rnd: [2, 5] },
    { id: 'breaks', group: 'Bites', name: 'Bites into what lasts', min: 0, max: 8, step: 1, def: 2, rnd: [0, 5] },
    { id: 'hookWidth', group: 'Hooks and scraps', name: 'Thickness of the hooks', min: 20, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [70, 140] },
    { id: 'hookLong', group: 'Hooks and scraps', name: 'Length of the hooks', min: 30, max: 140, step: 5, def: 100, unit: '%', rnd: [70, 120] },
    { id: 'neck', group: 'Hooks and scraps', name: 'Thickness of the necks', min: 0, max: 250, step: 5, def: 100, unit: '%', rnd: [70, 160] },
    { id: 'web', group: 'Hooks and scraps', name: 'Melted together', min: 0, max: 70, step: 2, def: 36, unit: ' units', rnd: [20, 50] },
    { id: 'teeth', group: 'Hooks and scraps', name: 'Teeth', min: 0, max: 12, step: 1, def: 4, rnd: [2, 7] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Scraps', min: 0, max: 16, step: 1, def: 7, rnd: [3, 11] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Length of the scraps', min: 10, max: 90, step: 2, def: 46, unit: ' units', rnd: [30, 60] },
    { id: 'blades', group: 'Parts', name: 'Blades', min: 0, max: 7, step: 1, def: 0, main: 1, help: 'Sharp pieces thrown out before the cloud', rnd: [0, 5] },
    { id: 'bladeLong', group: 'Parts', name: 'Length of the blades', min: 100, max: 330, step: 10, def: 290, unit: ' units', rnd: [230, 320] },
    { id: 'bladeWide', group: 'Parts', name: 'Width of the blades', min: 10, max: 80, step: 2, def: 46, unit: ' units', rnd: [30, 60] },
    { id: 'fan', group: 'Parts', name: 'How far the blades open', min: 0, max: 180, step: 5, def: 75, unit: '°', rnd: [40, 120] },
    { id: 'sides', group: 'Parts', name: 'Side clouds', min: 0, max: 4, step: 1, def: 0, help: 'Small clouds the slam throws out along the street', rnd: [0, 3] },
    { id: 'sideSize', group: 'Parts', name: 'Size of the side clouds', min: 20, max: 80, step: 2, def: 44, unit: '%', rnd: [34, 56] },
    { id: 'sideWait', group: 'Parts', name: 'Side clouds wait', min: 0, max: 8, step: 1, def: 3, unit: ' drawings', rnd: [2, 5] },
    { id: 'ring', group: 'Parts', name: 'Ring on the street', on: 1, def: 0 },
    { id: 'ringSize', group: 'Parts', name: 'Size of the ring', min: 60, max: 300, step: 10, def: 200, unit: ' units', rnd: [160, 240] },
    { id: 'ringWide', group: 'Parts', name: 'Thickness of the ring', min: 6, max: 70, step: 2, def: 34, unit: ' units', rnd: [20, 46] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 32, step: 1, def: 12, main: 1, rnd: [10, 20] },
    { id: 'creep', group: 'Timing', name: 'Keeps drifting', min: 0, max: 200, step: 10, def: 100, unit: '%', help: 'How much it still spreads once it is full', rnd: [50, 140] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 2, rnd: [2, 3] },
    { id: 'shade', group: 'Tones and color', name: 'Width of the dark tone', min: 0, max: 250, step: 10, def: 100, unit: '%', rnd: [60, 160] },
    { id: 'lightFrom', group: 'Tones and color', name: 'Light comes from', min: 0, max: 355, step: 5, def: 75, unit: '°', help: '90 is above', rnd: [50, 130] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#e0d6c3' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#c4b69d' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#a2937f' }
  ],
  presets: [
    { name: 'Small', set: { seed: 1 } },
    { name: 'Big', set: { seed: 1, size: 125, lumps: 5, blades: 4, sides: 2, ring: 1, bites: 8, n: 22, scraps: 11, teeth: 6 } }
  ],
  make(p, g) {
    const c = p.f[0], s = p.f[1], k = p.lift / 100, v = [mix(c, Math.abs(c) < .05 ? .22 : c * .72, k), Math.max(.12, mix(s, .86 + .22 * s, k))], l = Math.hypot(...v), u = [v[0] / l, v[1] / l];
    /* more than 20 degrees down the picture it comes at the camera, and that is another drawing. Down the picture is .83 as long as across it: the game looks down at 56 degrees */
    const near = s < -.34, e = [c, s * .83];
    /* everything has dice of its own, so a slider for one part leaves the others as they are */
    const dies = Array.from({ length: 9 }, () => dice(Math.floor(g(1, 9e5)))), wait = p.blades ? 1 : 0, n = Math.max(p.n, p.grow + 4 + wait), S = p.sides ? sizes(p.sides, .5, dies[3]) : [];
    const main = near ? heap(p, dies[0], { e, from: wait, n: n - wait, grow: p.grow }) : cloud(p, dies[0], { u, lumps: p.lumps, from: wait, n: n - wait, grow: p.grow, scraps: p.scraps, spikes: p.spikes }), front = p.blades ? sheaf(p, dies[1], near ? p.f : u, near) : null, low = p.ring ? ring(p, dies[2]) : null;
    const small = S.map((q, i) => { const w = (i % 2 ? -1 : 1) * (u[0] < 0 ? -1 : 1), from = Math.min(n - 6, wait + p.sideWait + i), h = dies[4 + i]; return cloud({ ...p, bites: 2, breaks: 1, teeth: 2, lean: 0, spikes: 0 }, h, { u: [w * .84, .54], lumps: 2 + (i === 0 ? 1 : 0), k: p.sideSize / 100 * (.6 + .5 * q), ox: w * ((near ? 96 : 52) + 26 * Math.floor(i / 2)), from, n: Math.max(6, Math.min(n - from, Math.round(p.n * .72))), grow: 2, scraps: 3, spikes: 1 }); });
    return { n, draw: d => {
      const L = [], sl = 8, put = q => { if (!q) return; const o = p.shade / 100; if (p.tones === 1 || !q.tone) { L.push({ col: q.tone ? p.light : p.dark, f: q.solid, slack: sl }); return; } L.push({ col: p.dark, f: q.solid, slack: sl }); if (p.tones > 2) L.push({ col: p.mid, f: q.tone(o * .55), slack: sl }); L.push({ col: p.light, f: q.tone(p.tones > 2 ? o * 1.5 : o), slack: sl }); };
      if (low) put(low(d - 1)); if (front) put(front(d)); if (!near) put(main(d)); for (const f of small) put(f(d)); if (near) put(main(d));
      return L; } };
  }
});
}
