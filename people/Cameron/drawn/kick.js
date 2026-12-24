'use strict';
/* E, half a kick and half liquor.
   The kick is fast and pale, after the wind shear by Dmitry Sarkisov (particle-style/research/sarkisov, 27) and the air rings in One Piece (sakugabooru 233815, 7 s): a torn ring stands across the way at her foot, and a hard front of air is shoved out as far as she hits. It is opened from her side, and a thin bent edge is left at the front. Never round it off or give it a neck: a pale round club is the wrong picture.
   The liquor is slow and heavy, the same as in W: fat bands wound round each other follow the kick, pile up against its front as a small wave with foam (the build of the studio's water sheet: fingers along the edge, foam on the crest), stand there for a moment and only then get thin and break. The reference for the weight is the thick blood in Kekkai Sensen, sakugabooru 205406, 23.9 to 24.7 s.
   All of it stays in what she hits: 480 long, 50 to each side */
const KICK = 480, KICKW = 50, SHOVE = { light: '#fffaf0', mid: '#ead9c4', dark: '#a98e78' }, FOAM = { light: '#fffbe8', dark: '#ffe08c' };
function drunkkick(d) {
  const o = pour('kick', () => { const g = dice(21); return {
    /* [half the thickness, how far to the side, phase, windings, arms, how late, how far] */
    B: [[24, 21, .5, 1.05, 3, 0, 1], [18, 24, 3.5, 1.2, 3, .7, .96], [9, 38, 2.3, .8, 1, 1.4, .8]].map(([w, y, a, n, arms, at, to]) => ({ w, y, a, n, at, to, q: gulp(g, arms) })),
    /* the fingers of the wave: [angle, length, half the thickness, how late] */
    F: [[1.3, 22, 8, .6], [.86, 24, 6.5, 0], [.3, 30, 8, .4], [-.34, 19, 6, .9], [-.95, 34, 8.5, .2], [-1.5, 26, 6, 1]].map(([a, l, w, at]) => ({ a, l, w, at, k: g(-.35, .35), off: g(.75, 1.1) })),
    S: Array.from({ length: 15 }, (_, i) => ({ a: mix(-1.35, 1.4, (i + g(.1, .9)) / 15), r: [13, 7, 10, 5, 8.5][i % 5] * g(.85, 1.15), o: g(-5, 6), at: g(0, 1.6), off: g(.6, 1) })),
    D: Array.from({ length: 13 }, (_, i) => ({ x: KICK * (i < 5 ? g(.8, .96) : g(.25, .85)), y: KICKW * g(-.85, .85), a: g(-.7, .7), far: g(14, 40), w: [7.5, 3.6, 5.4, 3][i % 4], at: i < 5 ? g(7, 10) : g(10, 16), life: g(9, 14) })) }; });
  const [L, put] = board(), X = KICK * ([.84, 1][d] ?? 1), k = clamp((d - 1) / 9);
  /* the shoved air: a hard, uneven front as wide as she hits, with straight blades of unlike length trailing back to her foot. The hollows between the blades eat their way to the front, so in the end only a thin bent edge is left there */
  if (k < 1) {
    const e = 1 - (1 - k) ** 1.7, s = [.75, 1][d] ?? 1, back = (l, y, h) => [X - l * (KICK / 325) * s * mix(1, .34, e), y, h], vale = (l, y, h) => [X - mix(l, 9 + l * .1, e), y, h];
    const P = (z, t) => ink([[X - 52, -48 + t, .06], [X - 11, -30, .05], [X, -4, .05], [X - 24, 35 - t, .04], [X - 84, 49 - t, .02], back(186, 49 - t, .03), vale(74, 35 - t, -.02), back(262 - z, 24, .03), vale(58, 12, -.02), back(128 - z, 3, .03), vale(52, -7, -.02), back(288 - z, -15, .03), vale(66, -27 + t, -.02), back(212 - z, -41 + t, .02)]);
    put(SHOVE.mid, [P(0, 0)]); const F = P(18, 3); put(SHOVE.light, [(x, y) => F(x + 4, y - 3)]);
    if (d && k < .7) put(SHOVE.dark, [line(leaf(X - 60, -11, X - 190 * mix(1, .5, e), -16, 4.5 * (1 - k), { at: .2 }))]); }
  /* where the foot hits: torn slivers of a ring across the way, unlike on both sides */
  if (d < 5) { const e = d / 5, W = []; for (const [a0, a1, h, w] of [[-.1, 2, 84, 7.5], [-2.1, -.55, 74, 6], [2.35, 3.5, 58, 4]]) ribbon(along(16, u => { const a = mix(a0, a1, mix(e * .3, 1 - e * .22, u)), H = h * [.7, 1, 1.07, 1.1, 1.12][d]; return [54 + d * 4 + Math.cos(a) * H * .3 + Math.sin(a) * H * .12, Math.sin(a) * H, w * Math.sin(Math.PI * u) ** .9 * (1 - e * .75)]; }), W); put(SHOVE.mid, [fb(W)]); put(SHOVE.light, [fb(W.map(q => [(x, y) => q[0](x - 1, y - 1) + 2, q[1], q[2], q[3], q[4]]))]); }
  d++; // the liquor is one drawing ahead, to keep up with a kick this fast
  /* the bands. They come out fast and get slower, as heavy things do */
  const T = wet(), out = [0, 0, .24, .46, .66, .82, .93, .99][d] ?? 1, wear = clamp((d - 10) / 14);
  for (const b of o.B) { const t = d - 1 - b.at, to = out * b.to - (d < 7 ? b.at * .05 : 0), from = clamp((d - 6 - b.at) / 17) ** 1.15 * .8; if (t < 0 || to - from < .06) continue;
    const own = wet(); gush(u => [46 + (KICK - 74) * u, b.y * Math.sin(b.a + TAU * b.n * u * .5 + d * .035) * Math.min(1, .35 + u * 2.2) * (1 - .12 * wear), 1], b.w * mix(.8, 1.12, clamp(d / 7)) * (1 - .75 * wear ** 1.6), b.q, own, { from, to, wear: wear ** 1.3 * .95, age: d * .6, plain: b.w < 10, spread: .4 + wear * .3 });
    /* one light and one shadow for all of them, or they cross */ T.body.push(...own.body); if (b.w > 20) T.shine.push(...own.shine); else T.fold.push(...own.fold); }
  /* the wave: it piles up at the front, curls over and hangs there */
  const h = d - 5, up = [.35, .66, .88, .98, 1][Math.max(0, h)] ?? 1, off = clamp((d - 11) / 13), cx = KICK - 88, foam = [];
  const edge = (a, r = 0) => [cx + Math.cos(a) * (58 * up + r), Math.sin(a) * (47 * mix(.6, 1, up) + r * .7) + 2];
  if (h >= 0) {
    if (off < 1) { const C = along(30, u => { const a = mix(-1.62, 1.55, u), w = 19 * up * (.35 + .65 * Math.sin(Math.PI * clamp(u * .92 + .06)) ** .8) * (1 + .2 * Math.sin(u * 15 + 1)); const r = w - off ** 1.15 * (25 + 9 * Math.sin(u * 11 + 2.4) + 6 * Math.sin(u * 23)); const [x, y] = edge(a, -w * .8); return [x, y, Math.max(0, r)]; }), A = []; ribbon(C, A); if (A.length) T.body.push(A);
      if (off < .55) { const B = []; ribbon(along(18, u => { const a = mix(-1.1, 1.25, u), [x, y] = edge(a, -22 * up); return [x, y, 5.5 * up * Math.sin(Math.PI * u) * (1 - off * 1.8)]; }), B); T.fold.push(B); } }
    for (const f of o.F) { const t = h - f.at, e = clamp((d - 11 * f.off) / 9); if (t < 0 || e >= 1) continue; const go = f.l * [.5, .85, 1][Math.min(2, Math.floor(t))] * .62, P = along(8, u => { const a = f.a + f.k * u * u, [x, y] = edge(f.a, -6 + go * u); return [Math.min(x + Math.sin(f.a) * -f.k * 14 * u * u, KICK + 8), y + (a - f.a) * 16 * u, f.w * (.95 - .62 * Math.sin(Math.PI * clamp(u * 1.15)) + .15 * u) * Math.sqrt(1 - e) - e * 3 * (1 - u)]; }).map(([x, y, r]) => [x, y, Math.max(0, r)]), A = []; ribbon(P, A); if (A.length) T.body.push(A); }
    for (const s of o.S) { const t = h - 1 - s.at, e = clamp((d - 9 - 7 * s.off) / 9); if (t < 0 || e >= 1) continue; const r = s.r * .9 * [.6, 1, 1.12][Math.min(2, Math.floor(t))] * (1 - e) ** .7, [x, y] = edge(s.a, s.o - 3); if (r > 1) { foam.push(box(disc(x, y, r), [[x, y]], r)); } }
  }
  for (const z of o.D) { const t = (d - z.at) / z.life; if (t <= 0 || t >= 1) continue; const v = z.far * (1 - (1 - t) ** 2); bead(z.x + Math.cos(z.a) * v, z.y + Math.sin(z.a) * v, z.a, z.w * mix(3.6, 2.2, t) * Math.sqrt(1 - t), z.w * Math.sqrt(1 - t), T); }
  pourOut(put, T, HONEY, { k: 8 }); if (foam.length) { const F = meld(foam.map(f => [f]), 7); put(FOAM.dark, [F]); put(FOAM.light, [(x, y) => { const v = F(x, y); return v > 3 ? v : Math.max(v + 1, F(x + 4, y - 4)); }]); }
  return L; }
