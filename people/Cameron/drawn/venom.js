'use strict';
/* The poison of Drunk's R: heavy yellow liquor that clings. It needs liquid.js, with the same paint as her W, and is played by public/fx/drunk.js.
   After the slime that wells up round the boy in Puniru (sakugabooru 267363, 2.2 to 5.4 s), the poison that runs over the stone in Tensura (275942, 16 to 18.4 s) and the water of liquid.js:
     1. what runs is thin at the top and widest at its front, and the front is blunt
     2. a drop swells and hangs for a long time, then it falls faster and faster. Its neck gets thin and snaps, and the rest draws back up
     3. nothing goes round evenly: it hurries downhill and drags itself uphill
     drunkflood    R goes out, a circle of 225 (played twice as big), flat on the street
     drunkcling    round whoever is poisoned, for as long as it lasts. small is the half in front of them, big the half behind
     drunkpuddle   under them, flat on the street. The drops of drunkcling land in it, so both have the same drawings
     drunkblot     what drips off them while they walk, flat on the street */
const KEPT = {}, kept = (id, f) => KEPT[id] ||= f();
const VENOM = { light: '#fff6c4', mid: '#ffc41f', dark: '#a8560c', glowCol: '#5c3a06', glowCol2: '#2c1b03', deep: '#8a4a10', wave: '#d98e14' };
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
  if (big) { return spill(put, L, K, VENOM, { behind: 1, k: 8 }); } return spill(put, L, F, VENOM, { k: 8 }); }

/* the puddle, darker than what hangs on them, so the drops show in front of it. A few blunt tongues, all unlike. A drop that lands pushes one out, and it slowly draws back */
const TONGUES = [[-.42, 40, 15], [-2.62, 47, 19], [-1.15, 34, 12], [-2.05, 25, 14], [.35, 24, 15], [2.9, 27, 13], [1.5, 31, 17]];
function drunkpuddle(d) { const [L, put] = board(), T = wet(), e = d - CLING.birth - CLING.round, end = e < 0 ? 0 : (e + 1) / CLING.last, grow = [.35, .6, .78, .9, .97, 1.04, 1.07, 1.08, 1.07, 1.05, 1.03, 1.01][d] ?? 1, ph = lapOf(d), z = Math.sqrt(1 - end * .97);
  const G = []; ribbon([[-14, 5, 22], [15, -3, 25]].map(([x, y, r]) => [x * grow, y * grow, r * grow * (1 - end * .7)]), G); if (end < .8) T.body.push(G);
  for (const [i, [a, far, w]] of TONGUES.entries()) { const s = DROPS.find(q => q[0] === a); let push = 0; if (s) { const t = ((((d - CLING.birth - s[1]) % CLING.round) + CLING.round) % CLING.round) - FALL * .76; if (t > 0 && d >= CLING.birth) push = (t < 4 ? t / 4 : Math.max(0, 1 - (t - 4) / 24)) * s[2]; }
    const l = far * grow * (1 + .05 * Math.sin(ph + i * 2.1)) + 10 * push + end * 8, r = w * grow * (1 + .2 * push) * z, b = a + .08 * Math.sin(ph + i), c = Math.cos(b), n = Math.sin(b), from = end ? mix(.2, .9, end ** .7) : .2, bow = [7, -9, 4, -5, 8, -6, 5][i];
    const B = []; ribbon(along(7, t => { const u = mix(from, 1, t), o = bow * Math.sin(u * 2.6); return [c * l * u - n * o, n * l * u + c * o, r * mix(.66, 1, u ** 2)]; }), B); T.body.push(B);
    if (r > 7 && i < 3) { const o = bow * Math.sin(2.6), H = []; ribbon(along(4, t => { const v = b + mix(-1.1, .5, t); return [c * l - n * o + Math.cos(v) * r * .55, n * l + c * o + Math.sin(v) * r * .55, r * .13 * Math.sin(Math.PI * mix(.1, .9, t))]; }), H); T.shine.push(H); } }
  if (end < .4) { const H = [], S = [], w = 1 + .06 * Math.sin(ph), k = 1 - end * 2; ribbon(bend(-27 * grow * w, 2, -17, 22 * grow, 9 * grow, 24 * grow * w, t => 2 * k * Math.sin(Math.PI * t)), H); ribbon(bend(-24 * grow, -18 * grow, 6, -34 * grow * w, 40 * grow, -8 * grow, t => 6 * k * Math.sin(Math.PI * t) ** .8), S); T.shine.push(H); T.fold.push(S); }
  return spill(put, L, T, { ...VENOM, mid: VENOM.wave, dark: VENOM.deep, light: '#ffdf7a' }, { k: 14 }); }

/* a splat where a drop came off: flat at once, round, then it dries up from one side */
function drunkblot(d) { const [L, put] = board(), T = wet(), k = [.6, .9, 1][d] ?? 1, e = clamp((d - 9) / 15), r = 17 * k; if (e >= 1) return L; const z = Math.sqrt(1 - e);
  for (const [a, l, w] of [[.3, 13, .62], [2.5, 15, .5], [-1.7, 10, .56]]) { const G = []; ribbon([[0, 0, r * .7 * z], [Math.cos(a) * l * k, Math.sin(a) * l * k, r * w * z]], G); T.body.push(G); }
  for (const [a, l, w] of [[.9, 33, 4], [-2.7, 30, 3.2], [-.5, 38, 2.6]]) bead(Math.cos(a) * l * k, Math.sin(a) * l * k, a, w * 2.6, w * z, T);
  const H = []; ribbon(bend(-9 * k, 3, -5, 10 * k, 5 * k, 9 * k, t => 2.2 * z * Math.sin(Math.PI * t)), H); T.shine.push(H); return spill(put, L, T, VENOM, { k: 6 }); }

/* ---------- R goes out ---------- a heavy flood. Broad bands of it are thrown round and outward, each on its own piece of the circle and with a round head. Quick at first, then it drags, wears thin in a few places and lies there as ovals */
const FLOOD = 225;
/* [where its head is, how far round, how far out, thickness, how late, when it is gone] */
const BANDS = [[.5, 2.5, .93, 25, 0, 1], [2.7, 2.1, .95, 21, 0, .86], [4.5, 1.7, .92, 27, 0, .95], [5.9, 1.6, .95, 17, 1, .8], [1.9, 1.5, .66, 15, 1, .66], [3.9, 1.1, .7, 12, 2, .6], [5.4, 1.4, .64, 16, 1, .7]];
function drunkflood(d) { const o = kept('flood', () => { const g = dice(29); return { Q: BANDS.map((b, i) => gulp(g, i < 4 ? 4 : 2)), D: Array.from({ length: 34 }, (_, i) => { const b = BANDS[i % BANDS.length]; return { a: b[0] - b[1] * g(-.12, 1), r: b[2] * g(.82, 1.06), w: b[3] * [.3, .2, .14][i % 3], at: g(5, 13), life: g(9, 16) }; }) }; });
  const [L, put] = board(), T = wet(), go = 1 - (1 - clamp((d + 1.4) / 13)) ** 2.4, R = FLOOD * go;
  BANDS.forEach(([a, turn, far, w, late, off], i) => { const e = clamp((d - 7) / (20 * off)); if (d < late || e >= 1) return; const spin = .28 * go;
    gush(u => { const t = a + spin - turn * (1 - u), l = R * far * mix(.7, 1, u ** .7) * (1 + .03 * Math.sin(t * 5 + i)) - w * .5; return [Math.cos(t) * l, Math.sin(t) * l, 1]; }, w * Math.min(1, .4 + go * .7), o.Q[i], T, { from: e ** 1.3 * .5, wear: e ** 1.2 * .95, age: d * .6, n: 60, side: -1, spread: .85 + e * .5 }); });
  if (d < 4) { const r = R * [.8, .72, .56, .36][d], B = []; ribbon([[-r * .2, r * .1, r * .8], [r * .2, -r * .12, r * .88]], B); T.body.push(B); }
  for (const z of o.D) { const t = (d - z.at) / z.life; if (t > 0 && t < 1) { const a = z.a + .28 * go; bead(Math.cos(a) * R * z.r, Math.sin(a) * R * z.r, a + Math.PI / 2, z.w * 3.8, z.w * Math.sqrt(1 - t), T); } }
  return spill(put, L, T, VENOM, { k: d < 4 ? 20 : 11 }); }
