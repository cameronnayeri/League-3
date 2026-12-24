'use strict';
/* A piercing hit, after the hit in Sarkisov's GIF 11. No outline is drawn by hand, every shape comes from the settings and the seed.
   1. For the first drawings the force is stopped by the near side of the target: tall, pinched in the middle, its corners torn into horns. The far side is still empty.
   2. In one drawing it goes through. One torn body with a blunt nose where it came in, and blades of very different length out of the far side.
   3. From then on paint is only taken away. Long bites come in between the blades and run back to the nose, two round ones come in from the entry side. The longest blade is left, then it snaps into slivers that stay where they are.
   Big has more after it: a second set of blades through the same wound, thin threads, splinters thrown back.
   Inside, everything is drawn for a push to the right with (0, 0) in the middle of the target, and turned at the end */
{
/* an outline: [x, y] is a sharp corner, [x, y, 1] lies in a curve */
function curve(P, m = 5) { const n = P.length, L = [], tan = i => { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return p[2] ? [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2] : null; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; L.push([a[0], a[1]]); let s = tan(i), e = tan((i + 1) % n); if (!s && !e) continue; const d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d);
    const fit = t => { const k = Math.min(1, len * 1.15 / (Math.hypot(...t) || 1)); return [t[0] * k, t[1] * k]; }; s = s ? fit(s) : null; e = e ? fit(e) : null; s ||= [1.5 * d[0] - e[0] / 2, 1.5 * d[1] - e[1] / 2]; e ||= [1.5 * d[0] - s[0] / 2, 1.5 * d[1] - s[1] / 2];
    for (let j = 1; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; L.push([h[0] * a[0] + h[1] * s[0] + h[2] * b[0] + h[3] * e[0], h[0] * a[1] + h[1] * s[1] + h[2] * b[1] + h[3] * e[1]]); } }
  return L; }
/* the same distance as poly and boxed in the kit, with everything about an edge worked out before: much quicker for outlines with many points */
const quick = P => { const n = P.length, E = new Float64Array(n * 5); let x0 = FAR, x1 = -FAR, y0 = FAR, y1 = -FAR; for (let i = 0, j = n - 1; i < n; j = i++) { const [a, b] = P[i], ex = P[j][0] - a, ey = P[j][1] - b; E.set([a, b, ex, ey, 1 / (ex * ex + ey * ey || 1)], i * 5); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  return (X, Y) => { const m = Math.max(x0 - X, X - x1, y0 - Y, Y - y1); if (m > 14) return m; let d = 1e8, s = 1; for (let i = 0; i < E.length; i += 5) { const wx = X - E[i], wy = Y - E[i + 1], ex = E[i + 2], ey = E[i + 3]; let t = (wx * ex + wy * ey) * E[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const bx = wx - ex * t, by = wy - ey * t, q = bx * bx + by * by; if (q < d) d = q; if ((wy >= 0) !== (wy >= ey) && (ex * wy > ey * wx) === (wy >= 0)) s = -s; } return s * Math.sqrt(d); }; };
const body = P => quick(curve(P));
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- 1. stopped by the target. i: which drawing of the flat ones ---------- */
function press(p, i) {
  const g = dice(p.seed * 5 + i * 31 + 2), H = p.H, k = p.flat < 2 ? 1 : i / (p.flat - 1), u = p.uneven, j = a => 1 + u * g(-a, a), xs = -p.R - H * .1, w = H * p.pinch, h = p.horn, wrap = p.wrap * k, P = [], add = (x, y, s) => P.push([xs + x * H, y * H, s]);
  const b = mix(.55, .85, k) * h, tall = mix(.92, 1.05, k), nose = mix(0, .22, k), up = g(-.1, .25) * u, G = dice(p.seed * 3 + 1), high = p.off * (G() < .8 ? 1 : -1) >= 0, w1 = wrap * (high ? 1.25 : .3), w2 = wrap * (high ? .3 : 1.25); /* one arm reaches much further than the other, or it looks like a crown */
  add(-b * j(.2), tall * 1.02 * j(.08)); add(-b * .5, tall * .8, 1); add(mix(-.02, -.1, k), tall * .66 * j(.06));
  /* the front edge above: one large corner that reaches round the target, small ones on its back */
  const f1 = mix(.5, .7, k) * h * j(.2); if (g() < .8) { add(f1 * .45, tall * 1.02 * j(.08)); add(f1 * .5, tall * .84); }
  add(f1 + w1 * j(.2), tall * mix(1, .86, k) * j(.06)); add(f1 * .8 + w1 * .45, tall * .68, 1);
  add(mix(.24, .42, k) * j(.2) + w / H * .4, tall * .42, 1);
  /* teeth in the hollow side, once the target starts to give way */
  if (k > .5) { const n = clamp(Math.round(p.blades * .4), 1, 4), big = Math.floor(G(0, n)); let y = .34; for (let q = 0; q < n; q++) { const z = q === big ? 1 : g(.25, .5), st = .74 / n * mix(.5, 1.45, z) * (n < 2 ? .7 : 1); add(w / H + mix(.08, .72, z) * k * j(.2), y - st * .3); add(w / H + g(-.02, .08), y - st * .75, 1); y -= st; } } else add(w / H * j(.15), up, 1);
  const f2 = mix(.45, .62, k) * h * j(.2); add(mix(.2, .3, k), -tall * .52, 1); add(f2 + w2 * j(.25), -tall * mix(.98, .84, k) * j(.06)); add(f2 * .5, -tall * .86 * j(.05)); if (g() < .7) { add(f2 * .28, -tall * 1.12 * j(.06)); add(-.02, -tall * .88); }
  add(-b * j(.2), -tall * 1.16 * j(.06)); add(-b * .5 - .02, -tall * .66, 1); add(-w / H - nose * .4, -tall * .22, 1); add(-w / H - nose, up); add(-w / H - nose * .7, tall * .24, 1); add(-b * .38, tall * .5, 1);
  return P; }

/* ---------- 2. through ---------- */
function through(p, turn = 0) {
  const g = dice(p.seed * 7 + 9), H = p.H, R = p.R, u = p.uneven, j = a => 1 + u * g(-a, a), n = p.blades, P = [];
  /* one clearly longest, then half of it, then short ones. A long one also takes more of the height. The longest sits above or below the middle, never in it: there it looks like an arrow */
  const v0 = clamp(p.off + u * g(-.45, .45), -1, 1), Z = Array.from({ length: n }, (_, i) => mix(i ? .66 * .6 ** (i - 1) * (1 + .22 * u * g(-1, 1)) : 1, .75, p.mix)), long = Math.round((n - 1) * clamp((1 - v0) / 2)), rest = Z.slice(1).sort(() => g() - .5), z = Z.map((_, i) => i === long ? 1 : rest.pop()), W = z.map(q => .3 + q), all = W.reduce((a, b) => a + b, 0); let run = 0;
  const B = z.map((q, i) => { const v = n < 2 ? v0 * .5 : 1 - 2 * (run + W[i] / 2) / all; run += W[i]; return { v, z: q, y: H * mix(.78, .66, p.near) * v, a: p.tilt + turn + v * p.fan * j(.3) + u * g(-.05, .05), l: Math.max(p.blade * q, H * mix(.25, .5, p.near)), w: H * .74 * W[i] / all * p.bladeW * mix(1, 1.15, p.near) }; });
  const nose = [-R - H * p.back * mix(1, .62, p.near) * j(.12), H * (mix(.1, .34, p.near) + u * g(-.14, .14))], tip = b => [R + b.l * Math.cos(b.a), b.y + b.l * Math.sin(b.a)], V = [];
  P.push(nose, [-R - H * .5, H * .4, 1], [-R - H * .12, H * .62 * j(.06), 1], [-R + H * .02, H * mix(1.02, .72, p.near) * j(.16)], [-R + H * .16, H * mix(.78, .66, p.near)]);
  B.forEach((b, i) => { const t = tip(b), c = Math.cos(b.a), s = Math.sin(b.a), at = (x, y) => [R + x * c - y * s, b.y + x * s + y * c], e = B[i + 1];
    if (i === 0) P.push([...at(-H * .1, b.w * 1.35), 1]);
    P.push([...at(b.l * .4, b.w * .62), 1]); if (b.z > .6 && p.nicks) { const k = p.nicks; P.push(at(b.l * .74, b.w * .5), at(b.l * .76, b.w * (.5 - .45 * k))); }
    P.push(t); if (b.z > .45 && p.nicks) P.push(at(b.l * .95, -b.w * .16 * p.nicks - 1), at(b.l * .84, -b.w * .1));
    P.push([...at(b.l * .4, -b.w * .7), 1]);
    if (e) { /* how far the gap runs back: very different from gap to gap */ const y = (b.y - b.w + e.y + e.w) / 2, main = i === (B[long].v > 0 ? long : long - 1), x = mix(R * 1.1, -R - H * .2, clamp((main ? g(.75, 1) : g(0, .5)) * mix(.3, 1.4, p.open))), h = H * (main ? .17 : .06) * (n > 6 ? .6 : 1); P.push([Math.max(x + H * .5, R * .8), y + h * 1.25, 1], [x + H * .16, y + h * .8, 1], [x, y, 1], [x + H * .2, y - h * .8, 1], [Math.max(x + H * .5, R * .8), y - h * 1.1, 1]); V.push({ x, y, h: Math.max(H * .12, (b.y - e.y) / 2), a: (b.a + e.a) / 2 }); } else P.push([...at(-H * .15, -b.w * 1.5), 1]); });
  P.push([-R + H * .3, -H * .86, 1], [-R + H * (mix(-.3, .12, p.near) + u * g(-.22, .22)), -H * mix(1.22, 1.3, p.near) * j(.12)], [-R - H * mix(.32, .2, p.near), -H * mix(.7, .66, p.near), 1], [-R - H * mix(.7, .62, p.near), -H * .2, 1]);
  return { P, B, V, nose, H, long }; }

/* ---------- 3. bites ---------- */
/* a bite: round at its front, narrower behind, drawn by hand. Its outline is worked out, so its ends stay crisp */
const mouth = (x, y, l, r, a, seed, taper) => { const g = dice(seed), c = Math.cos(a), s = Math.sin(a), q = g(0, TAU), at = Math.floor(g(2, 18)), P = []; for (let i = 0; i < 22; i++) { const t = i / 22 * TAU, u = Math.cos(t), v = Math.sin(t) * (1 + taper * u) * (1 + .07 * Math.sin(3 * t + q)) * (i === at ? .86 : 1); P.push([x + c * u * l - s * v * r, y + s * u * l + c * v * r]); } return quick(P); };
function bitesOf(p, F) { const g = dice(p.seed * 11 + 4), { V, B, nose, H, long } = F, R = p.R, O = [], main = B[long];
  /* between the blades, back to the nose. The one beside the longest blade is the biggest and opens first */
  const S = sizes(Math.max(1, V.length), p.biteMix, g), big = clamp(main.v > 0 ? long : long - 1, 0, V.length - 1);
  V.forEach((v, i) => { const z = i === big ? S[0] : S[1 + (i < big ? i : i - 1)] ?? .5, l = Math.max(H * .2, (v.x - nose[0]) * .5 * mix(.55, .9, z)); O.push({ x: v.x + H * .55, y: v.y, l: l + H * .3, r: v.h * mix(.62, .85, z), a: Math.atan2(v.y - nose[1], (v.x - nose[0]) * 1.6), at: i === big ? 0 : g(.12, .4), s: g(0, 99), back: 1 }); });
  /* the short blades go before the longest: a long bite along each, from the side away from it, so a thin edge of it is left */
  B.forEach((b, i) => { if (i === long) return; const d = Math.sign(b.y - main.y) || 1, l = b.l * .42 + R * .7; O.push({ x: R * .1 + b.l * .25, y: b.y + d * b.w * .9, l, r: b.w * 1.7, a: b.a - d * .1, at: mix(.55, .18, Math.abs(b.v - main.v) / 2) + g(0, .16), s: g(0, 99) }); });
  /* from the entry side: under the nose and, smaller and later, above it */
  O.push({ x: -R - H * .72, y: -H * .74, r: H * .66, l: H * mix(.8, 1, p.near), a: .5, at: mix(.24, .12, p.near), s: g(0, 99) }, { x: -R - H * .3, y: H * 1.0, r: H * .36, l: H * .62, a: .2, at: .42, s: g(0, 99) });
  /* across the longest: it snaps, near its root first */
  { const b = main, c = Math.cos(b.a), s = Math.sin(b.a), up = b.v > 0 ? -1 : 1; [[.02, 1], [.42, -1], [.72, 1]].forEach(([k, e], i) => { const l = b.l * (k + g(-.06, .06)), d = e * up; O.push({ x: R + l * c - s * d * b.w * 1.7, y: b.y + l * s + c * d * b.w * 1.7, r: b.w * (2.2 - i * .25), l: b.l * g(.13, .2) + b.w, a: b.a - d * .15, at: .62 + i * .08, s: g(0, 99) }); }); }
  return O.filter((_, i) => i < 1 || g() < p.bites).map(b => ({ ...b, r: b.r * p.biteSize, l: b.l * p.biteSize })); }
/* t: 0 whole, 1 only slivers. A bite between the blades keeps its front end where it is and runs back, the others grow where they are */
const eat = (f, O, t, less) => { const L = []; for (const b of O) { const k = clamp((t - b.at) / .4) ** .6; if (k < .08) continue; const l = b.l * k, r = b.r * (b.back ? mix(.5, 1, k) : k) * (1 + Math.max(0, t - 1) * .25), o = b.back ? l * .95 : 0; L.push(mouth(b.x - o * Math.cos(b.a), b.y - o * Math.sin(b.a), l, r, b.a, b.s + Math.floor(t * 9), b.back ? .35 : .1)); }
  return (x, y) => { let d = f(x, y); if (d > 12) return d; for (const q of L) { const v = -q(x, y); if (v > d) { d = v; if (d > 12) return d; } } return less && d < 9 ? d + less * (1 + .5 * Math.sin(x / 13 + y / 23) * Math.sin(y / 9 - x / 31)) : d; }; };

/* ---------- 4. loose blades that follow through the same wound ----------
   They cross the way of the first ones a little, start at different places and lose their back end first */
function later(p) { const g = dice(p.seed * 13 + 5), H = p.H, n = p.after, Z = Array.from({ length: n }, (_, i) => mix(i ? .62 * .68 ** (i - 1) : 1, .75, p.mix)); return Z.map((z, i) => { const side = (i % 2 ? 1 : -1) * Math.sign(p.off || 1); return { z, at: Math.floor((i + 1) / 2), y: H * side * (i ? g(.25, .6) : g(.08, .22)), x: -p.R - H * (i ? g(-.9, .2) : .55) * (1 - p.near * .6), l: (p.blade * 1.02 + p.R * 2 + H * .5) * z, w: H * mix(.09, .2, z) * p.bladeW, a: -p.tilt * 1.2 + side * (i ? .05 : .03) - p.fan * .3 * side + p.near * side * (i ? .5 : .1) + g(-.05, .05), t: g(.5, .7), k: g(.32, .44), up: g() < .5 ? 1 : -1 }; }); }
/* e: how old it is. The front never moves, the paint goes from behind, then from one side, then it snaps */
function loose(b, e, life, nicks) { if (e < 0 || e >= life) return null; const c = Math.cos(b.a), s = Math.sin(b.a), u = e / Math.max(1, life - 1), back = e ? mix(.12, .5, u) : 0, fat = e ? mix(.95, .28, u) : 1, up = b.up, at = (k, v) => [b.x + b.l * k * c - v * up * b.w * s, b.y + b.l * k * s + v * up * b.w * c], out = [];
  const edge = k => Math.sin(Math.PI * Math.min(1, k / b.k * .5 + (k > b.k ? .5 * (k - b.k) / (1 - b.k) + .5 - k / b.k * .5 : 0))) ** .8, piece = (a, z) => { const m = (a + z) / 2; out.push(body([at(a, edge(m) * .15), [...at(mix(a, z, .4), edge(mix(a, z, .4)) * .62), 1], at(mix(a, z, .7), edge(mix(a, z, .7)) * .6), at(mix(a, z, .72), edge(mix(a, z, .7)) * (.6 - .3 * nicks)), at(z, 0), [...at(mix(a, z, .6), edge(m) * (.6 - 1.15 * fat)), 1], [...at(mix(a, z, .25), edge(m) * (.45 - .75 * fat)), 1]])); };
  if (u < .5) piece(back, 1); else { const gap = mix(.03, .12, u); piece(back, b.t - gap); piece(b.t + gap, 1); } return any(out); }

/* light: paint that has nothing behind it, so the side the force came from. How far it reaches jumps from row to row, which makes its ends torn */
const lit = (f, p, reach, seed) => (x, y) => { const v = (y + 5 * Math.sin(x / 40 + seed)) / p.rows + seed, i = Math.floor(v), u = v - i, k = reach * (.2 + .8 * hash(i, seed)) * (.35 + .65 * u), b = f(x - k, y - k * .25); /* most paint has paint behind it: then the second look is not needed */ if (b < -4) return 2 - b; return Math.max(f(x, y) + p.rim, 2 - Math.min(b, 40)); };

Studio.add({
  key: 'pierce', name: 'Piercing hit',
  view: [-270, -270, 270, 270],
  common: { angle: 0 },
  params: [
    { id: 'body', group: 'Force', name: 'Thickness of the target', min: 20, max: 200, step: 5, def: 80, unit: ' units', help: 'The blades come out this far behind the entry', rnd: [60, 110] },
    { id: 'tilt', group: 'Force', name: 'Blades turn off the push', min: -40, max: 40, step: 1, def: 5, unit: '°', rnd: [-12, 12] },
    { id: 'flatten', group: 'Force', name: 'Shorter toward the camera', min: 0, max: 60, step: 5, def: 8, unit: '%', rnd: 0, help: 'Blades that point up or down the picture' },
    { id: 'toward', group: 'Force', name: 'Opens toward the camera', min: 0, max: 80, step: 1, def: 58, unit: '°', rnd: 0, help: 'Blades that come at you fan out, or they look like dripping paint' },
    { id: 'hit', group: 'Shape', name: 'Height of the hit', min: 40, max: 260, step: 5, def: 145, unit: ' units', main: 1, rnd: [100, 170] },
    { id: 'pinch', group: 'Shape', name: 'Waist while it is stopped', min: 4, max: 60, step: 1, def: 17, unit: '%', rnd: [10, 28] },
    { id: 'horn', group: 'Shape', name: 'Horns at its corners', min: 20, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'wrap', group: 'Shape', name: 'Reaches round the target', min: 0, max: 200, step: 5, def: 85, unit: '%', rnd: [30, 130] },
    { id: 'back', group: 'Shape', name: 'Nose sticks out behind', min: 10, max: 200, step: 5, def: 85, unit: '%', rnd: [60, 120] },
    { id: 'uneven', group: 'Shape', name: 'Uneven', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [40, 100] },
    { id: 'nicks', group: 'Shape', name: 'Steps in the blades', min: 0, max: 100, step: 5, def: 70, unit: '%', rnd: [30, 100] },
    { id: 'blades', group: 'Blades', name: 'Blades', min: 1, max: 9, step: 1, def: 5, main: 1, rnd: [3, 7] },
    { id: 'blade', group: 'Blades', name: 'Longest blade', min: 40, max: 420, step: 5, def: 195, unit: ' units', main: 1, rnd: [140, 230] },
    { id: 'mix', group: 'Blades', name: 'Blades all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', main: 1, help: '0 is one long one and short ones', rnd: [0, 40] },
    { id: 'spread', group: 'Blades', name: 'Fan', min: -20, max: 70, step: 1, def: 9, unit: '°', main: 1, help: 'How far they open. Below 0 they run together', rnd: [0, 26] },
    { id: 'bladeWide', group: 'Blades', name: 'Thickness of the blades', min: 30, max: 220, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'off', group: 'Blades', name: 'Where the longest sits', min: -100, max: 100, step: 5, def: 50, unit: '%', help: '0 is the middle, 100 the upper edge', rnd: [-90, 90] },
    { id: 'open', group: 'Blades', name: 'Gaps run back', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [20, 90] },
    { id: 'bites', group: 'Bites', name: 'Bites', min: 20, max: 100, step: 5, def: 100, unit: '%', rnd: [70, 100] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 50, max: 160, step: 5, def: 100, unit: '%', rnd: [85, 125] },
    { id: 'biteMix', group: 'Bites', name: 'Bites all alike', min: 0, max: 100, step: 5, def: 10, unit: '%', rnd: [0, 50] },
    { id: 'drops', group: 'Parts', name: 'Splinters thrown back', min: 0, max: 24, step: 1, def: 9, main: 1, rnd: [3, 14] },
    { id: 'dropSize', group: 'Parts', name: 'Size of the splinters', min: 30, max: 300, step: 10, def: 100, unit: '%', rnd: [70, 160] },
    { id: 'threads', group: 'Parts', name: 'Thin threads', min: 0, max: 5, step: 1, def: 0, rnd: [0, 3] },
    { id: 'second', group: 'Parts', name: 'A second set of blades', on: 1, def: 1, main: 1 },
    { id: 'after', group: 'Parts', name: 'How many', min: 1, max: 6, step: 1, def: 3, rnd: [2, 4] },
    { id: 'secondAt', group: 'Parts', name: 'It comes later by', min: 1, max: 10, step: 1, def: 4, unit: ' drawings', rnd: [2, 5] },
    { id: 'flat', group: 'Timing', name: 'Drawings flat against the target', min: 1, max: 6, step: 1, def: 2, main: 1, rnd: [1, 3] },
    { id: 'eat', group: 'Timing', name: 'Drawings until only slivers are left', min: 2, max: 12, step: 1, def: 4, main: 1, rnd: [3, 6] },
    { id: 'last', group: 'Timing', name: 'Drawings with slivers', min: 1, max: 12, step: 1, def: 4, rnd: [3, 7] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'lightWide', group: 'Tones and color', name: 'Width of the light', min: 5, max: 100, step: 5, def: 40, unit: ' units', rnd: [20, 60] },
    { id: 'rows', group: 'Tones and color', name: 'Rows in the torn edge', min: 5, max: 50, step: 1, def: 17, unit: ' units', rnd: [10, 26] },
    { id: 'rim', group: 'Tones and color', name: 'Rim around the light', min: 0, max: 10, step: .5, def: 1.5, unit: ' units', rnd: [0, 3] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#ffffff' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#ffe07a' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#b0531c' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#ff8a1f' }
  ],
  presets: [
    { name: 'Big', set: {} },
    { name: 'Small', set: { seed: 4, hit: 105, blade: 140, blades: 4, second: 0, drops: 5, dropSize: 80, eat: 3, last: 3, lightWide: 28, rows: 13 } },
    { name: 'Needle', set: { seed: 3, hit: 90, body: 70, blades: 3, blade: 235, spread: 3, off: 25, bladeWide: 85, back: 130, after: 2, drops: 6, wrap: 50, light: '#ffffff', mid: '#9ff2ff', dark: '#1c5fa8', glowCol: '#1f8dff' } },
    { name: 'Shatter', set: { seed: 6, hit: 160, blades: 7, blade: 170, mix: 25, spread: 27, eat: 4, after: 3, drops: 15, light: '#fff0f4', mid: '#ff5f7e', dark: '#7d1838', glowCol: '#ff2452' } }
  ],
  make(s, g) {
    const D = Math.PI / 180, c = s.f[0], q = s.f[1], m = c < -.01 ? -1 : 1, near = Math.max(0, -q) ** 1.5, short = 1 - s.flatten / 100 * q * q;
    const p = { seed: s.seed, H: s.hit / 2, R: s.body / 2 * short * mix(1, .4, near), pinch: s.pinch / 100, horn: s.horn / 100, wrap: s.wrap / 100, back: s.back / 100, uneven: s.uneven / 60, nicks: s.nicks / 100, blades: s.blades, blade: s.blade * short, mix: s.mix / 100, near, fan: (s.spread + near * s.toward + Math.max(0, q) ** 2 * 12) * D, tilt: s.tilt * D, bladeW: s.bladeWide / 100, off: s.off / 100, open: s.open / 100, bites: s.bites / 100, biteSize: s.biteSize / 100, biteMix: s.biteMix / 100, flat: s.flat, after: s.after, rows: s.rows, rim: s.rim };
    const place = f => (x, y) => f(x * c + y * q, (y * c - x * q) * m), H = p.H, R = p.R;
    const PR = Array.from({ length: s.flat }, (_, i) => body(press(p, i))), off = p.uneven * g(-.07, .07) + near * (g() < .5 ? .26 : .16), F = through(p, off), f1 = body(F.P), O = bitesOf(p, F), LB = s.second ? later(p) : [];
    const life = 1 + s.eat + s.last, wait = Math.min(s.secondAt, s.eat + 1), /* it never waits until nothing is left of the first */ stay = s.eat + 2, n = s.flat + Math.max(life, s.second ? wait + stay + Math.max(...LB.map(b => b.at)) : 0);
    const first = d => { const k = d - s.flat; if (k < 0 || k >= life) return null; if (k <= s.eat) return eat(f1, O, .04 + k / s.eat * 1.02, 0); const z = Math.floor((k - s.eat - 1) / 2 + .01) * 2 / s.last; return eat(f1, O, 1.06 + z * .5, H * (.012 + z * (.05 + (1 - p.bites) * .5 + Math.max(0, 1 - p.biteSize) * .5))); };
    const drops = Array.from({ length: s.drops }, (_, i) => { const z = i === 0 ? 1 : i < s.drops * .35 ? g(.5, .7) : g(.22, .42), a = Math.PI + g(-1.25, 1.25); return { a, l: H * g(.85, 1.35), z: z * 26 * s.dropSize / 100, go: g(14, 34), at: s.flat - 1 + Math.floor(g(0, 2.6)), more: g(2, 5) + z * 2, bend: g(-.5, .5) }; });
    const spl = d => drops.map(o => { const k = d - o.at; if (k < 0 || k > o.more + s.eat * .5) return null; const l = o.l + o.go * (1 - .55 ** k), e = 1 - k / (o.more + s.eat * .5 + 1), z = o.z * mix(.45, 1, e), w = z * .26 * e, x = -R + Math.cos(o.a) * l, y = Math.sin(o.a) * l * .95, a = o.a + o.bend, C = Math.cos(a), S = Math.sin(a), at = (u, v) => [x + C * u - S * v, y + S * u + C * v]; return w > .5 ? ink([at(z * .7, 0), at(-z * .1, w * 1.1), at(-z * .8, w * .2), at(-z * .05, -w * .8)]) : null; }).filter(Boolean);
    /* threads: angular, thin, one path for as long as they live, broken from the root */
    const T = Array.from({ length: s.threads }, (_, i) => { const side = i % 2 ? 1 : -1, y0 = H * side * g(.1, .6), x0 = -R + H * g(-.7, .1), l = H * g(1.6, 2.3) * (i ? .7 : 1), X = [0, g(.1, .16), g(.38, .5), g(.6, .68), g(.9, 1), g(.8, .88)], Y = [.1, -.12, .16, .3, -.05, -.34].map(v => v * g(.75, 1.25) * H * side), w = g(2.2, 3) * (i ? .7 : 1); return { P: soft(X.map((v, j) => [x0 + l * v, y0 + Y[j], [.3, .7, 1, .8, .55, .1][j] * w]), 5).filter((_, j) => j % 5 < 1 || j % 5 === 3), at: s.flat + 4 + i, life: 5, s: g(0, 9) }; });
    const thr = d => T.map(t => { const k = d - t.at; if (k < 0 || k >= t.life) return null; const e = k / t.life, N = t.P.length; return line(t.P.map(([x, y, r], j) => [x, y, r * (1.1 - e * .7) - (e > .15 && Math.sin(j * .9 + t.s * 7) > 1.5 - e * 1.4 ? 6 : 0) - (j / N < e * .4 ? 6 : 0)])); }).filter(Boolean);
    const main = d => { if (d < s.flat) return [PR[d]]; return [first(d), ...LB.map(b => loose(b, d - s.flat - wait - b.at, stay - (b.z < .5 ? 1 : 0), p.nicks))].filter(Boolean); };
    return { n, draw: d => { const L = main(d), out = [], X = [...spl(d), ...thr(d)];
      if (s.tones > 2 && d > s.flat && d - s.flat <= s.eat + 1) { const G = main(d - 1), f = any(G); out.push({ col: s.dark, f: place((x, y) => f(x, y) + 1.5) }); }
      if (L.length) { const f = any(L); out.push({ col: s.mid, f: place(f), glow: s.glowCol, slack: 8 }); if (s.tones > 1) out.push({ col: s.light, f: place(lit(f, p, s.lightWide * (d < s.flat ? .8 : 1), s.seed % 13 + d * .37)), slack: 14 }); }
      if (X.length) out.push({ col: s.tones > 1 ? s.light : s.mid, f: place(any(X)), glow: s.glowCol }); return out; } };
  }
});
}
