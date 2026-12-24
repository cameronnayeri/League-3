/* On whoever her E kicks. After the thick liquid that crashes on people in Kekkai Sensen (Yutaka Nakamura, sakugabooru 205406, 24.1 to 24.7 s): it hits, long points shoot out past them, and what is left pulls itself together, hangs on them and runs down.
     drunkstruck   goes along with them, the way they fly is to the right, (0, 0) is their middle. Small lies in front of them: a torn ring of air and a heavy splash where the foot landed. Big lies behind: hard blades of air that go through them, and the liquor they drag along
     drunkdrip     stands on the street with them, always upright: what is left hangs on their shoulders and runs down
   What they drag along is as long as the way they came in the last three drawings, so it is long while they are fast and catches up as they stop */
const FLY = d => 400 * (1 - Math.exp(-13 * Math.max(0, d * .04 - .05))); // the same push as in champs.js: 400 far, 2600 fast, .05 held
function drunkstruck(d, { big }) {
  const o = pour('struck', () => { const g = dice(17); return {
    /* the blades of air: [angle, length, half the thickness, where it starts, how late it is eaten] */
    A: [[-.5, 118, 8, 30, 0], [-.2, 196, 13, 6, 1], [.07, 252, 16, 0, 1.6], [.33, 158, 11, 14, .4], [.72, 104, 8, 26, .7]],
    /* what they drag along: [to the side, half the thickness, how much of the way, how late it wears] */
    T: [[-4, 23, 1, 1], [25, 13, .74, .4], [-29, 11, .6, 0]].map(([y, w, k, off]) => ({ y, w, k, off, q: gulp(g, w > 20 ? 4 : 2), a: g(0, TAU) })),
    /* the points of the splash, two long and the rest short, or it looks like a hand: [angle, length, half the thickness at its foot, how long it stays] */
    S: [[1.42, 104, 13, 1.1], [1.8, 58, 8, .5], [2.75, 66, 15, .8], [-1.75, 82, 12, .95], [-1.3, 44, 7, .4], [.95, 40, 7, .35], [-2.7, 34, 9, .5]].map(([a, l, w, off]) => ({ a, l, w, off })),
    D: Array.from({ length: 15 }, (_, i) => ({ at: 1 + (i % 5) * .9 + g(0, .5), y: [-8, 34, -30, 14, -44, 26, 2, -20, 42][i % 9] + g(-5, 5), w: [7, 3.4, 5.2, 2.8, 4][i % 5], life: g(7, 12), drift: g(-14, 14) })) }; });
  const [L, put] = board(), fresh = Math.max(0, d - 1);
  if (big) {
    if (d < 7) { const P = (dx, dy, thin) => o.A.map(([a, l, w, s, at]) => { const e = clamp((d - 1 - at * .7) / 4.6), to = l * ([.7, 1][d] ?? 1), from = mix(s, l * .92, e ** .8), c = Math.cos(a), v = Math.sin(a), h = w * (1 - e) ** .6 - thin; return to - from < 8 || h < .7 ? null : leaf(from * c + dx, from * v + dy, to * c + dx, to * v + dy, h, { at: .32 }); }).filter(Boolean).map(q => stroke(q));
      const M = P(0, 0, 0), H = P(3, 2.5, 2.6); if (M.length) put(SHOVE.mid, M); if (H.length) put(SHOVE.light, H); }
    const T = wet(), way = Math.max(d < 1 ? 26 : 46, FLY(d) - FLY(d - 3.2)), wear = clamp((d - 6) / 7);
    for (const s of o.T) { const l = way * s.k + 14, z = clamp((d - 5 - s.off * 2) / 7); if (z >= 1) continue; const own = wet();
      gush(u => { const back = (1 - u) * l; return [-8 - back, s.y * (.55 + .45 * Math.min(1, back / 60)) + 9 * (1 - u) * Math.sin(u * 5 + s.a + d * .5), 1]; }, s.w * Math.min(1, .7 + d * .2) * (1 - .55 * z), s.q, own, { wear: z ** 1.4 * .95, age: d * 1.1, spread: .8, plain: s.w < 12 });
      T.body.push(...own.body); if (s.w > 20) T.shine.push(...own.shine); if (s.w > 12) T.fold.push(...own.fold.slice(0, 1)); }
    /* beads they lose stay behind, so they fall back as fast as the body flies on */
    for (const z of o.D) { const t = (d - z.at) / z.life; if (t <= 0 || t >= 1) continue; const x = -24 - (FLY(d) - FLY(z.at)) * .93; bead(x, z.y + z.drift * t, 0, z.w * mix(4.2, 2, Math.min(1, t * 2)), z.w * (1 - t) ** .6, T); }
    if (T.body.length) pourOut(put, T, HONEY, { k: 7 });
    return L; }
  /* in front: the ring of air, torn and unlike on both sides */
  if (d < 5) { const e = d / 5, W = []; for (const [a0, a1, h, w] of [[.5, 2.25, 100, 5.5], [-1.9, -.75, 88, 4.5]]) ribbon(along(16, u => { const a = mix(a0, a1, mix(e * .34, 1 - e * .24, u)), H = h * ([.72, 1, 1.07, 1.1, 1.12][d]); return [-20 + Math.cos(a) * H * .42 - fresh * 5, Math.sin(a) * H, w * Math.sin(Math.PI * u) ** .7 * (1 - e) ** .7]; }), W);
    put(SHOVE.mid, [fb(W)]); put(SHOVE.light, [fb(W.map(([x, y, ...r]) => [x, y, ...r]))]); }
  /* the splash. It is whole in the second drawing, then the wind takes the points back and it pulls itself together into a lump on their side */
  const T = wet(), z = clamp((d - 2) / 7), grow = [.62, 1][d] ?? 1; if (z >= 1) return L;
  const lump = []; ribbon(along(10, u => [-20 - 7 * Math.sin(u * 3 + 1) - 4 * z, mix(-34, 36, u) * mix(1, .7, z), 19 * grow * Math.sin(Math.PI * mix(.14, .88, u)) ** .7 * (1 - z ** 1.6)]), lump); T.body.push(lump);
  for (const s of o.S) { const t = clamp((d - 1) / (6 * s.off)); if (t >= 1) continue; const l = s.l * grow * (1 - t ** 1.7 * .9), sweep = 74 * Math.min(1, fresh / 3), c = Math.cos(s.a), v = Math.sin(s.a), B = [];
    ribbon(along(12, u => [-20 + c * l * u - sweep * u ** 1.5, v * l * u, s.w * grow * (d < 2 ? (1 - u) ** .8 + .1 * (1 - u) : mix((1 - u) ** .8, .34 + .5 * Math.exp(-(((u - .86) / .13) ** 2)), Math.min(1, t * 1.6))) * (1 - t) ** .45]), B); T.body.push(B);
    if (s.w > 9 && d < 6) { const H = []; ribbon(along(6, u => [-20 + c * l * mix(.2, .62, u) - sweep * mix(.2, .62, u) ** 1.5 - 2, v * l * mix(.2, .62, u) + 1.5, 2.1 * Math.sin(Math.PI * u)]), H); T.shine.push(H); } }
  const F = []; ribbon(along(10, u => [-13 - 4 * Math.sin(u * 3), mix(-30, 14, u) * (1 - z * .4), 5 * Math.sin(Math.PI * u) * (1 - z)]), F); T.fold.push(F);
  pourOut(put, T, HONEY, { k: 9 });
  if (d < 7) { const foam = []; [[-30, 26, 9], [-37, 13, 6], [-33, -20, 8], [-39, -6, 5], [-26, 38, 5]].forEach(([x, y, r], i) => { const e = clamp((d - 2 - i % 3) / 4), R = r * grow * (1 - e) ** .7; if (R > 1) foam.push(box(disc(x - fresh * 1.5, y, R), [[x, y]], R)); }); if (foam.length) { const G = meld(foam.map(f => [f]), 6); put(FOAM.dark, [G]); put(FOAM.light, [(x, y) => { const v = G(x, y); return v > 3 ? v : Math.max(v + 1, G(x + 3, y - 3)); }]); } }
  return L; }
/* strands that hang from the shoulders, thin and of very unlike length. Each runs down slowly, then faster, with a slim drop at its end that lets go. The upper end gets thin and breaks last */
function drunkdrip(d) {
  const o = pour('drip', () => { const g = dice(8); return [[-29, 122, 62, 4.4, 1.5], [-20, 134, 104, 6.2, 0], [-7, 137, 38, 4, 3], [5, 136, 74, 5.2, 1], [19, 134, 48, 6.6, 0], [28, 124, 96, 4.6, 2.2]].map(([x, y, l, w, at]) => ({ x, y, l, w, at, a: g(0, TAU), n: g(.8, 1.1) })); });
  const [L, put] = board(), T = wet(), come = Math.min(1, .7 + d * .15);
  for (const s of o) { const t = clamp((d - s.at) / (18 * s.n)); if (t >= 1) continue; const low = s.y - s.l * (.3 + .7 * t ** 1.5), wear = clamp((t - .35) / .65), top = s.y - s.l * .6 * wear ** 1.6, B = [];
    ribbon(along(18, u => [s.x + 2 * Math.sin(u * 3.4 + s.a), mix(top, low, u), s.w * come * (.62 - .22 * Math.sin(Math.PI * u) + .1 * Math.sin(u * 9 + s.a) + .42 * Math.exp(-(((u - .93) / .1) ** 2))) * (1 - wear * (1 - .6 * u)) ** .8]), B); T.body.push(B);
    if (s.w > 5) { const H = []; ribbon(along(5, u => [s.x - s.w * .22 + 2 * Math.sin(.8 * 3.4 + s.a), low + 4 + 15 * u, 1.5 * come * Math.sin(Math.PI * u) * (1 - wear)]), H); T.shine.push(H); }
    const f = (d - s.at - 8 * s.n) / 8; if (f > 0 && f < 1) { const y = low - 7 - 80 * f * f; if (y > 3) bead(s.x + 2 * Math.sin(3.4 + s.a), y, -Math.PI / 2, s.w * (1.4 + 2.2 * f), s.w * .55 * (1 - f * .4), T); } }
  /* a wet sheet over the shoulders holds them together, gets thin from its middle and is gone first */
  const e = clamp((d - 1) / 9); if (e < 1) { const B = []; ribbon(along(20, u => [mix(-33, 32, u), 121 + 17 * Math.sin(Math.PI * u) ** .8, come * 7.5 * (.75 + .25 * Math.sin(u * 8 + 1)) * Math.max(0, 1 - e * (1 + .8 * Math.sin(Math.PI * u)))]), B); T.body.push(B); }
  if (T.body.length) pourOut(put, T, HONEY, { k: 5 });
  return L; }
