'use strict';
/* The poison of Drunk's R: heavy yellow liquor that clings. It needs liquid.js, with the same paint as her W, and is played by public/fx/drunk.js.
   After the slime that wells up round the boy in Puniru (sakugabooru 267363, 2.2 to 5.4 s), the poison that runs over the stone in Tensura (275942, 16 to 18.4 s) and the water of liquid.js:
     1. what runs is thin at the top and widest at its front, and the front is blunt
     2. a drop swells and hangs for a long time, then it falls faster and faster. Its neck gets thin and snaps, and the rest draws back up
     3. nothing goes round evenly: it hurries downhill and drags itself uphill
   The cast itself is flood.js.
     drunkcling    round whoever is poisoned, for as long as it lasts. small is the half in front of them, big the half behind
     drunkpuddle   under them, flat on the street. The drops of drunkcling land in it, so both have the same drawings
     drunkblot     what drips off them while they walk, flat on the street */
const KEPT = {}, kept = (id, f) => KEPT[id] ||= f();
const VENOM = { light: '#fff6c4', mid: '#ffc41f', dark: '#a8560c', glowCol: '#5c3a06', glowCol2: '#2c1b03', deep: '#8a4a10', wave: '#d98e14', foam: '#fff4cd', shade: '#f7c35a' };
/* heaps of foam, lit from the upper left, as on the waves of flood.js. F: circles [x, y, r] */
const froth = (put, F) => { F = F.filter(c => c[2] > 1); if (!F.length) return; const f = crowd(F.map(([x, y, r]) => box(disc(x, y, r), [[x, y]], r))); put(VENOM.shade, [f], { glow: VENOM.glowCol2 }); put(VENOM.foam, [(x, y) => { const v = f(x, y); return v > 5 ? v : Math.max(v + .7, f(x + 1.7, y - 2) + .1); }]); };
/* a few sparkles that come and go. The drawings between birth and last go round, so none of them is lit across the seam */
const glitter = (put, id, n, d, spot, only) => { const li = [], mi = []; for (const z of kept(id, () => { const g = dice(41); return Array.from({ length: n }, (_, k) => { const [x, y, front] = spot(g, k); return { ...spark(g, x, y, [15, 7, 10, 5][k % 4] * g(.85, 1.15), CLING.birth + 2 + Math.round((k + g(.1, .6)) / n * 50), Math.round(g(7, 11))), front }; }); })) if (only === undefined || z.front === only) shine(z, d, li, mi); put(VENOM.mid, [fb(mi)], { glow: '#c89018' }); put('#fffbe6', [fb(li)], { glow: '#c89018' }); };
/* paints it. No shadow and no light where the liquid has worn away */
const spill = (put, L, T, C, o) => { pourOut(put, T, C, o); const body = L[0] && L[0].f; if (body) for (const l of L.slice(1)) { const f = l.f; l.f = (x, y) => Math.max(f(x, y), body(x, y) + 1.2); } return L; };
/* a run of liquid through points [x, y, r], with the shadow on its right and one wet light on its left. lit: how much of its end is lit */
const run = (P, T, lit = .5) => { const G = [], n = P.length - 1, top = Math.max(...P.map(p => p[2])); ribbon(P, G); if (!G.length) return; T.body.push(G); if (top < 4) return;
  const S = [], H = []; if (top > 10) ribbon(P.map(([x, y, r], i) => [x + r * .42, y - r * .16, i / n > .3 ? r * .36 * Math.sin(Math.PI * clamp((i / n - .3) / .68)) : 0]), S); ribbon(P.map(([x, y, r], i) => [x - r * .42, y + r * .1, i / n > 1 - lit ? r * .24 * Math.sin(Math.PI * clamp((i / n - 1 + lit) / lit * .96)) ** .7 : 0]), H); T.fold.push(S); T.shine.push(H); };

/* ---------- on somebody ---------- */
const CLING = { birth: 14, round: 64, last: 16 }, BODY = 41, DEEP = 31 /* how round it looks from above */, HIGH = 62;
/* the drops: [where round the body, when, how heavy]. Below the middle of the circle is in front */
const DROPS = [[-.42, 2, 1], [-2.62, 23, 1.12], [-1.15, 42, .72], [-2.05, 57, .6], [.35, 33, .85], [2.9, 8, .8]], FALL = 42 /* drawings from swelling to landing */;
const lapOf = d => ((d - CLING.birth) / CLING.round) * TAU;
/* the sash: hurries downhill (its low side is right in front), drags uphill */
const sash = (a, high = HIGH, wide = 1) => [BODY * wide * Math.cos(a), high + DEEP * wide * Math.sin(a) - 9 * Math.cos(a - .5), 1, Math.sin(a) < 0 ? 1 : -1];
const heavy = a => a + .42 * Math.cos(a + .5);
function drunkcling(d, { big }) { const o = kept('cling', () => { const g = dice(17); return [gulp(g, 3), gulp(g, 2), g(0, TAU)]; }), [L, put] = board(), F = wet(), K = wet(), e = d - CLING.birth - CLING.round, end = e < 0 ? 0 : (e + 1) / CLING.last, up = clamp((d + 1) / 7), ph = -lapOf(d);
  /* it wells up out of the street, hangs over them for a moment, and sinks to where it stays */
  const lift = d < CLING.birth ? HIGH * (d < 7 ? .15 + 1.1 * (1 - (1 - up) ** 2) : mix(1.25, 1, (1 - Math.cos(Math.PI * (d - 6) / 8)) / 2)) : HIGH * (1 - end ** 2 * .95), born = d < CLING.birth ? 1 + .35 * Math.sin(Math.PI * clamp((d + 1) / 13)) : 1;
  /* one lap. The bulge travels, and in the drop at the end all of it wears thin */
  const lay = (q, w, a0, len, at, high, wide) => gush(u => { const p = sash(heavy(a0 + ph - len * (1 - u)), lift * high, wide * (d < 5 ? mix(1.25, 1, d / 5) : 1)); p[1] += 2.5 * Math.sin(u * 9 + ph * 2); return p; }, w * born, q, F, { back: K, stands: 1, wear: end ? clamp(end * 1.15) : 0, age: 6 * Math.sin(ph), n: 60, from: d < at ? .5 : 0, spread: .75 });
  if (d > 0) { lay(o[0], 11.5, 0, 4.3, 3, 1, 1); lay(o[1], 7, 2.6, 2.7, 5, .62, 1.12); }
  /* while it wells up, thick arms hold on to the street */
  if (d < 11) for (const [a, w] of [[-.5, 10], [-1.5, 6], [-2.5, 11], [.6, 7], [2.5, 8]]) { const p = sash(a, lift), k = clamp((d - 3) / 7), n = 8, y0 = DEEP * Math.sin(a) * 1.1, P = along(n, t => { const thin = 1 - k * 1.5 * Math.exp(-(((t - .6) / .3) ** 2)) - k * .4; return [mix(p[0], BODY * 1.15 * Math.cos(a), t), mix(p[1], y0, t), w * Math.max(0, thin) * mix(1, .75, Math.sin(Math.PI * t))]; }); run(P, p[3] > 0 ? F : K, .4); }
  for (const [a, at, v] of DROPS) { const T = Math.sin(a) < 0 ? F : K, late = d - CLING.birth - at, r = 9.5 * v, foot = [BODY * 1.05 * Math.cos(a), DEEP * 1.05 * Math.sin(a)]; if (late < 0 && d < CLING.birth) continue; let t = (((late % CLING.round) + CLING.round) % CLING.round) / FALL; const swell = e >= 0 && t < .45; if (swell) t += end * .4;
    if (d >= CLING.birth && late < 0 && d - CLING.birth < CLING.round && t < 1 && t * FALL - (d - CLING.birth) > 0 && t < .12) continue;
    const A = sash(a, lift), far = A[1] - foot[1];
    if (t < .78) { const q = clamp((t - .5) / .28), hang = r * mix(.4, 2.6, clamp(t / .5) ** 1.4), len = hang + (far - hang) * q ** 2, size = r * (.45 + .55 * clamp(t / .45)), snap = clamp((q - .35) / .5), P = [], n = 16;
      for (let i = 0; i <= n; i++) { const s = i / n, bulb = Math.exp(-(((s - 1) * len / (size * 1.5)) ** 2)), root = Math.exp(-((s * len / (r * .9)) ** 2)) * (1 - q * .5); let z = size * Math.max(bulb * (1 - .12 * q), root * .8, .34 * (1 - snap * 1.3)); if (snap > 0) { const cut = Math.abs(s - .42) - snap * (s < .42 ? .4 : .3); z *= clamp(cut * 9 + .25); } P.push([A[0] + (foot[0] - A[0]) * s + 1.5 * Math.sin(s * 4 + a), A[1] - len * s, z]); }
      run(P, T, .4); }
    else if (t < 1.25) { const q = (t - .78) / .47; for (const [s, h, w] of [[-1, 19, 3.6], [.9, 27, 4.4], [.25, 12, 2.6]]) bead(foot[0] + s * v * 21 * q, foot[1] + h * v * 4 * q * (1 - q) + 2, Math.atan2(h * 4 * (1 - 2 * q), s * 21), w * v * 2.6, w * v * Math.sqrt(1 - q * .75), T); } }
  spill(put, L, big ? K : F, VENOM, big ? { behind: 1, k: 8 } : { k: 8 });
  /* foam rides on its upper edge: heaps of unlike size that swell, burst and come again, and it goes round with the liquor */
  const B = [], fade = end ? Math.max(0, 1 - end * 1.6) : clamp((d - 3) / 4); for (const [i, z] of kept('froth', () => { const g = dice(23), P = []; for (const [at, n] of [[.95, 7], [.62, 5], [.36, 6], [.12, 3]]) for (let k = 0; k < n; k++) P.push({ u: at - k * .026 + g(-.012, .012), r: [5.6, 2.6, 4.2, 1.9, 3.4][k % 5] * g(.85, 1.2) * (at > .9 ? 1.15 : 1), o: g(-1, 5), q: g(0, TAU), n: k % 3 ? 2 : 1 }); return P; }).entries()) { const a = heavy(ph - 4.3 * (1 - z.u)), p = sash(a, lift); if ((p[3] > 0) === !!big) continue; const live = .72 + .5 * Math.sin(ph * z.n + z.q); B.push([p[0], p[1] + 2.5 * Math.sin(z.u * 9 + ph * 2) + 8 + z.o, z.r * fade * Math.min(1, live)]); }
  froth(put, B); glitter(put, 'cling-lit', 9, d, (g, k) => { const a = k * 2.4 + g(-.3, .3), p = sash(a, HIGH + g(-22, 30), 1.15); return [p[0], p[1], p[3] < 0]; }, !big); return L; }

/* the puddle, darker than what hangs on them, so the drops show in front of it. A few blunt tongues, all unlike. A drop that lands pushes one out, and it slowly draws back */
const TONGUES = [[-.42, 40, 15], [-2.62, 47, 19], [-1.15, 34, 12], [-2.05, 25, 14], [.35, 24, 15], [2.9, 27, 13], [1.5, 31, 17]];
function drunkpuddle(d) { const [L, put] = board(), T = wet(), e = d - CLING.birth - CLING.round, end = e < 0 ? 0 : (e + 1) / CLING.last, ph = lapOf(d), z = Math.sqrt(1 - end * .97);
  const G = []; ribbon([[-14, 5, 22], [15, -3, 25]].map(([x, y, r]) => [x, y, r * ([.72, .94][d] ?? 1) * (1 - end * .7)]), G); if (end < .8) T.body.push(G);
  for (const [i, [a, far, w]] of TONGUES.entries()) { /* one after the other, each at its full width at once */ const t0 = d - [1, 0, 2, 5, 3, 1, 4][i]; if (t0 < 0) continue; const out = [.62, .9, 1.06, 1.1, 1.08, 1.04][t0] ?? 1, s = DROPS.find(q => q[0] === a); let push = 0; if (s) { const t = ((((d - CLING.birth - s[1]) % CLING.round) + CLING.round) % CLING.round) - FALL * .76; if (t > 0 && d >= CLING.birth) push = (t < 4 ? t / 4 : Math.max(0, 1 - (t - 4) / 24)) * s[2]; }
    const l = far * out * (1 + .05 * Math.sin(ph + i * 2.1)) + 10 * push + end * 8, r = w * (1 + .2 * push) * z, b = a + .08 * Math.sin(ph + i), c = Math.cos(b), n = Math.sin(b), from = end ? mix(.2, .9, end ** .7) : .2, bow = [7, -9, 4, -5, 8, -6, 5][i];
    const B = []; ribbon(along(7, t => { const u = mix(from, 1, t), o = bow * Math.sin(u * 2.6); return [c * l * u - n * o, n * l * u + c * o, r * mix(.66, 1, u ** 2)]; }), B); T.body.push(B);
    if (r > 7 && i < 3) { const o = bow * Math.sin(2.6), H = []; ribbon(along(4, t => { const v = b + mix(-1.1, .5, t); return [c * l - n * o + Math.cos(v) * r * .55, n * l + c * o + Math.sin(v) * r * .55, r * .13 * Math.sin(Math.PI * mix(.1, .9, t))]; }), H); T.shine.push(H); } }
  if (end < .4) { const H = [], S = [], w = 1 + .06 * Math.sin(ph), k = 1 - end * 2; ribbon(bend(-27 * w, 2, -17, 22, 9, 24 * w, t => 2 * k * Math.sin(Math.PI * t)), H); ribbon(bend(-24, -18, 6, -34 * w, 40, -8, t => 6 * k * Math.sin(Math.PI * t) ** .8), S); ribbon(bend(18, 14, 34, 6, 30, -14, t => 1.5 * k * Math.sin(Math.PI * t)), H); T.shine.push(H); T.fold.push(S); }
  spill(put, L, T, { ...VENOM, mid: VENOM.wave, dark: VENOM.deep, light: '#ffdf7a' }, { k: 14 });
  /* foam gathers at its edge in a few heaps, and bubbles come up in it */
  froth(put, kept('scum', () => { const g = dice(37), P = []; for (const [a, r, n] of [[-.75, 38, 6], [-2.3, 41, 7], [.95, 33, 4], [2.35, 34, 5]]) for (let k = 0; k < n; k++) P.push([a + (k - n / 2) * .13 + g(-.03, .03), r + g(-4, 4), [5.4, 2.4, 3.8, 1.8][k % 4] * g(.85, 1.2), g(0, TAU), 1 + k % 2, g(1, 6)]); for (let k = 0; k < 7; k++) P.push([k * 2.4, g(8, 24), g(1.8, 3), g(0, TAU), 3, g(3, 7)]); return P; }).map(([a, r, w, q, n, at]) => [Math.cos(a) * r, Math.sin(a) * r, d < at ? 0 : w * clamp(.6 + .7 * Math.sin(ph * n + q)) * (1 - clamp(end * 1.4))])); return L; }

/* a splat where a drop came off: flat at once, round, then it dries up from one side */
function drunkblot(d) { const [L, put] = board(), T = wet(), k = [.6, .9, 1][d] ?? 1, e = clamp((d - 9) / 15), r = 17 * k; if (e >= 1) return L; const z = Math.sqrt(1 - e);
  for (const [a, l, w] of [[.3, 13, .62], [2.5, 15, .5], [-1.7, 10, .56]]) { const G = []; ribbon([[0, 0, r * .7 * z], [Math.cos(a) * l * k, Math.sin(a) * l * k, r * w * z]], G); T.body.push(G); }
  for (const [a, l, w] of [[.9, 33, 4], [-2.7, 30, 3.2], [-.5, 38, 2.6]]) bead(Math.cos(a) * l * k, Math.sin(a) * l * k, a, w * 2.6, w * z, T);
  const H = []; ribbon(bend(-9 * k, 3, -5, 10 * k, 5 * k, 9 * k, t => 2.2 * z * Math.sin(Math.PI * t)), H); T.shine.push(H); return spill(put, L, T, VENOM, { k: 6 }); }
