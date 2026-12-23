'use strict';
/* Summoner spells in style 5: hard light. The same ideas and colors as in style 2 (spells-cel.js), out of straight pieces with a white hot middle. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   The glowing layer lies over everybody. So what stands behind somebody is drawn with solid(), which goes under them, and only what is in front of them or far enough out glows */
(window.Restyle ||= {})['spells-laser'] = D => {
  const { play, use, out, mix, clamp, dice, pop, leave, TAU, CARD, STAND, GROUND, spot, hot, dart, shards, kite, arc, line, leaf, inside, shell, hexed, link, GLOW, DISC } = D;
  D.palette('blink', { DEEP: '#c98534', LIT: '#ffd989', CORE: '#fffdf0' });
  D.palette('rush', { DEEP: '#3f86b5', LIT: '#a4dcf2', CORE: '#f6feff' });
  D.palette('ignite', { DEEP: '#dc2a14', LIT: '#ff8426', CORE: '#ffedb0' });
  D.palette('exhaust', { DEEP: '#6d4657', LIT: '#b98b88', CORE: '#efd9c8' });
  D.palette('heal', { DEEP: '#2c8a4a', LIT: '#8fce62', CORE: '#f6ffd0' });
  D.palette('barrier', { DEEP: '#d9831c', LIT: '#ffc64a', CORE: '#fff6d6' });
  D.palette('cleanse', { DEEP: '#1f8f97', LIT: '#74e3d6', CORE: '#f0fffb' });
  D.palette('teleport', { DEEP: '#7429d8', LIT: '#c07aff', CORE: '#fbeeff' });
  const at = u => { const p = D.env.POS ? D.env.POS(u) : [u.x, u.y]; return { x: p[0], y: p[1] }; };
  const size = u => u.sz || 1, spell = k => window.Moba.SPELLS[k], glow = (C, r, a) => D.K.hot.round(0, C, CARD, r, D.C.H3, a, GLOW);
  const tired = new Map(); // who is exhausted, and for how much longer
  /* the same piece without the glow, under everybody */
  const solid = (C, b, pts, { white = .5, lead = .3 } = {}) => D.under(() => { const B = D.K.top; B.strip(2, C, b, pts, D.C.DEEP); B.strip(3, C, b, inside(pts, .76, .06, lead), D.C.LIT); if (white > .05) B.strip(4, C, b, inside(pts, white, .16, lead), D.C.CORE); });
  const piece = (behind, ...a) => (behind ? solid : hot)(...a);
  const ring = (x, y, r, k, w, a = 1) => { const B = D.K.low, C = [x, y, 5], go = (n, W, c, al, L) => { const m = Math.max(3, Math.ceil(64 * n)); B.strip(L, C, GROUND, Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI / 2 - TAU * n * i / m; return [Math.cos(t) * r, Math.sin(t) * r, W, W]; }), c, al); }; go(1, w * .8, D.C.DEEP, .55 * a, 1); if (k > .01) { go(k, w, D.C.LIT, a, 2); go(k, w * .45, D.C.CORE, a, 3); } };
  /* a level ring round somebody in n separate pieces of uneven length */
  const cuffs = (C, r, w, n, open, seed, turn = 0) => { if (w < .4) return; const g = dice(seed); for (let i = 0; i < n; i++) { const a = i / n * TAU + turn, l = TAU / n * open * g(.55, 1), m = Math.sin(a + l / 2); piece(m > .1, C, GROUND, arc(0, 0, r, a, a + l, w * g(.7, 1.15), .7, 10), { white: .5, lead: .8 }); } };
  /* a clamp: two long halves that nearly meet, one behind and one in front */
  const clampOn = (C, r, w, gap = .2, slip = 0) => { if (w > .4) for (const a of [0, Math.PI]) piece(!a, C, GROUND, arc(0, 0, r, a + gap + slip, a + Math.PI - gap + slip, w * (a ? 1 : .8), a ? .62 : .4, 20), { white: .4, lead: .5 }); };
  /* a straight blade standing on the street at x, y, its foot at h */
  const blade = (back, x, y, h, len, w, a = Math.PI / 2, p = .25) => len > 2 && w > .3 && piece(back, [x, y, 4], STAND, kite(0, h, a, len, w, p), { lead: .1 });

  return {
    show: {
      blink(e, u) {
        const F = e.from, d = Math.hypot(u.x - F.x, u.y - F.y);
        if (d > 5 && d < 900) play({ x: F.x, y: F.y, dx: u.x - F.x, dy: u.y - F.y, far: d, z: 62 }, .4, (q, t) => { const z = leave(t, .07, .36), x0 = mix(-20, d, z), g = dice(q.seed); const end = Math.max(x0 + 8, d - 34); D.K.hot.beam(0, q.C, q.b, x0, end, 60 * (1 - z), D.C.H3, .5); /* it stops at his back, so he is never washed out */
          hot(q.C, q.b, kite(end, 0, Math.PI, end - x0, 21 * (1 - z) ** .6, .16), { white: .6, lead: 0 });
          for (let i = 0; i < 8; i++) { const f = i / 8, k = t / g(.18, .36), y = g(20, 44) * (i % 2 ? 1 : -1); if (k < 1) hot(q.C, q.b, kite(d * f + 90 * out(k), y, 0, g(50, 120) * (1 - k * .6), g(4, 7) * (1 - k * k), .7), { white: .4 }); }
          for (const a of [1.57, -1.57]) dart(q.C, q.b, a, 74, 10, t, .22); }, { color: 'blink' });
        play({ x: u.x, y: u.y, dx: u.x - F.x, dy: u.y - F.y }, .5, (q, t) => { const C = [q.x, q.y, 66], h = Math.max(0, 1 - t / .3); glow(C, 170, .3 * h); if (t < .26) ring(q.x, q.y, 70 + 60 * out(t / .26), 0, 9 * (1 - t / .26));
          for (const [a, l, w] of [[1.42, 170, 17], [-.12, 140, 15], [3.2, 190, 16], [-1.7, 95, 13], [.72, 70, 10], [2.35, 80, 10]]) dart(C, CARD, a, l, w, t, .36, .5, 48);
          shards(q, C, q.w, t, 9, 1300, .8, 0, .8); }, { color: 'blink', follow: u });
      },
      rush(e, u) {
        play({ ...at(u), dx: u.fx, dy: u.fy }, .45, (q, t) => { const C = [q.x, q.y, 34]; glow([q.x, q.y, 50], 150, .6 * Math.max(0, 1 - t / .3)); for (const [a, l, w, d] of [[2.86, 215, 18, 0], [-2.78, 175, 15, .015], [2.45, 130, 12, .03], [-2.3, 110, 11, .02], [3.14, 120, 9, .01]]) dart(C, q.f, a, l, w, t - d, .3, .5, 44); if (t < .3) ring(q.x, q.y, 60 + 70 * out(t / .3), 0, 9 * (1 - t / .3)); shards(q, C, q.f, t, 7, 1000, .7, Math.PI, .8); }, { color: 'rush' });
      },
      ignite(e, u) {
        const t0 = e.t, A = at(u), B0 = at(t0), d = Math.hypot(B0.x - A.x, B0.y - A.y), fly = clamp(d / 3600, .07, .17);
        play({ ...A, dx: B0.x - A.x, dy: B0.y - A.y, far: d, z: 88 }, fly, (q, t, k) => { const C = spot(q.C, q.b, 40 + (d - 40) * k, 0), l = 60 + 170 * Math.sin(Math.PI * (.1 + .75 * k)), g = dice(q.seed + Math.floor(t * 30)); glow(C, 110, .8); hot(C, q.b, kite(26, 0, Math.PI, l, 17, .14), { white: .6, lead: 0 }); for (const y of [-15, 15]) hot(C, q.b, kite(-6, y, Math.PI, l * g(.35, .6), 7, .2), { white: .4, lead: 0 }); }, { color: 'ignite' });
        play({ ...B0, dx: B0.x - A.x, dy: B0.y - A.y }, .6, (q, t) => { const p = pop(t, .03), z = leave(t, .16, .54), g = dice(q.seed), r = mix(160, 72, out(t / .13)); glow([q.x, q.y, 60], 200, .55 * Math.max(0, 1 - t / .25)); cuffs([q.x, q.y, 6], r, 15 * (1 - z), 5, .85, q.seed, -9 * t);
          /* a crown of blades shuts round them, the tall ones behind */
          for (const [a, l, w] of [[1.57, 235, 25], [.85, 165, 20], [2.35, 185, 20], [.1, 105, 14], [3.0, 120, 15], [-.75, 62, 10], [-2.3, 54, 10]]) { const X = q.x + Math.cos(a) * r, Y = q.y + Math.sin(a) * r; blade(Math.sin(a) > -.2, X, Y, 60 * z, l * p * (1 - .5 * z) * g(.92, 1.08), w * (1 - z) ** .8, Math.PI / 2 + Math.cos(a) * .22); }
          shards(q, [q.x, q.y, 90], CARD, t, 8, 900, Math.PI, 0, .7); }, { color: 'ignite', wait: fly, follow: t0 });
      },
      exhaust(e, u) {
        const q0 = e.t, s = spell('exhaust').dur; tired.set(q0, s);
        play({ ...at(q0) }, .55, (q, t) => { const H = 120 * size(q0), z = leave(t, .24, .52); glow([q.x, q.y, 60], 170, .5 * Math.max(0, 1 - t / .4));
          /* three clamps drop over them one after the other, each wider than the one before */
          for (const [i, r, w] of [[0, 92, 13], [1, 74, 10], [2, 58, 8]]) { const T = t - i * .045; if (T <= 0) continue; clampOn([q.x, q.y, mix(H + 130, 10 + i * 36, out(T / .13, 2))], mix(r * .5, r, out(T / .15)) + 20 * z, w * (1 - z), .12 + .3 * z, (i - 1) * .25); }
          for (let i = 0; i < 5; i++) { const x = (i - 2) * 34; blade(true, q.x + x, q.y + 20, H + 120 - 210 * out(t / .2), [90, 150, 120, 165, 80][i] * (1 - z), 8 * (1 - z), Math.PI / 2, .12); }
          if (t > .13 && t < .42) { const f = (t - .13) / .29; ring(q.x, q.y, 70 + 55 * out(f), 0, 10 * (1 - f)); } }, { color: 'exhaust', follow: q0 });
      },
      heal(e, u) {
        for (const w of e.t ? [u, e.t] : [u]) play({ ...at(w) }, .95, (q, t) => { const p = pop(t, .05), z = leave(t, .34, .8), C = [q.x, q.y + 14, 6]; D.under(() => D.K.air.round(0, [q.x, q.y, 80], CARD, 210, D.C.DEEP, .8 * (1 - t / .95), GLOW, .2));
          /* the two leaves, cut out of light */
          for (const [a, l, W, s] of [[1.21, 230, 34, -1], [2.0, 180, 29, 1], [.5, 120, 18, -1], [2.7, 105, 16, 1]]) { const f = l * p * (1 - .85 * z); solid(C, CARD, [[0, 0, .4, .4], [.3, .06, .8, .75], [.52, .07, 1, .9], [.8, .02, .5, .5], [1, -.06, 0, 0]].map(([x, y, i, j]) => { const c = Math.cos(a), n = Math.sin(a), Y = y * s * -1; return [(x * c - Y * n) * f, (x * n + Y * c) * f, i * W * (1 - z), j * W * (1 - z)]; }), { white: .34, lead: .2 }); }
          if (t < .4) ring(q.x, q.y, 50 + 68 * out(t / .3), 0, 10 * (1 - t / .4)); const g = dice(q.seed);
          for (let i = 0; i < 9; i++) { const f = t / g(.55, .9) - i * .03, a = i * 2.4 + 1.5 * t, r = g(56, 84); if (f <= 0 || f >= 1) continue; const s = Math.sin(Math.PI * f) ** .5; blade(Math.sin(a) > .1, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 190 * out(f, 1.6), (26 + 50 * (1 - f)) * s, 6 * s); } }, { color: 'heal', follow: w });
      },
      barrier(e, u) { u.shellT = 0; },
      cleanse(e, u) {
        tired.delete(u);
        play({ ...at(u) }, .65, (q, t) => { const T = Math.max(0, t - .06), C = [q.x, q.y, 62], g = dice(q.seed); if (T > 0) { glow(C, 180, .45 * Math.max(0, 1 - T / .2)); for (const [a, l, w, d] of [[1.35, 175, 17, 0], [2.4, 120, 14, .01], [.45, 135, 15, .006], [3.4, 100, 12, .02], [-.4, 110, 12, .014], [4.2, 80, 11, .01], [5.1, 88, 11, .02]]) dart(C, CARD, a, l, w, T - d, .36, .5, 52); if (T < .3) ring(q.x, q.y, 60 + 85 * out(T / .3), 0, 10 * (1 - T / .3)); shards(q, C, CARD, T, 10, 1300, Math.PI, 0, .8); }
          for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .1, v = g(240, 460), up = g(120, 420), sp = g(-14, 14), k = T / g(.36, .58); if (k >= 1) continue; const r = 60 - 10 * Math.min(1, t / .06) + v * (1 - Math.exp(-5 * T)) / 3.2, P = [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, Math.max(8, 58 + up * T - 700 * T * T)], b = D.turned(T > 0 ? CARD : D.along(-Math.sin(a), Math.cos(a)), sp * T), s = 29 * (1 - k * k); piece(T <= 0 && Math.sin(a) > .12, P, b, link(s, i % 2, T > 0), { white: .45 }); } }, { color: 'cleanse', follow: u });
      },
      teleport(e, u) { play({ ...at(u) }, .35, (q, t) => { cuffs([q.x, q.y, 6], 78 + 90 * (1 - out(t / .2)), 13 * (1 - leave(t, .16, .35)), 6, .7, q.seed, 7 * t); }, { color: 'teleport', follow: u }); },
      portin(e, u) {
        const F = e.from;
        play({ x: F.x, y: F.y }, .42, (q, t) => { const k = leave(t, .03, .36); glow([q.x, q.y, 80 + 300 * k], 160, .8 * (1 - k)); for (const [x, l, w] of [[0, 330, 21], [-34, 200, 13], [31, 240, 14], [-58, 110, 9], [56, 130, 9]]) blade(false, q.x + x * (1 - .5 * k), q.y, 760 * k, l * (1 - .4 * k), w * (1 - k)); if (t < .3) ring(q.x, q.y, 95 * (1 - .4 * out(t / .3)), 0, 9 * (1 - t / .3)); }, { color: 'teleport' });
        play({ x: u.x, y: u.y }, .8, (q, t) => { const T = t - .04, z = leave(t, .14, .4), g = dice(q.seed), C = [q.x, q.y, 6]; glow([q.x, q.y, 80], 300, .6 * Math.max(0, 1 - t / .25));
          /* the pillar stands in front of them for a blink only, then it is a thin line that lifts off */
          if (z < 1) { const w = t < .1 ? 40 : 40 * (1 - z) ** 2 * .45, lift = t < .1 ? 0 : 60 + 420 * z; if (w > .5) piece(t >= .1, C, STAND, [[0, lift, w * .8, w * .8], [0, lift + 140, w, w], [0, 480, w * .7, w * .7], [0, 960, 0, 0]], { white: .6, lead: .1 }); }
          if (T > 0) { for (const [a, l, w, d] of [[.62, 215, 21, 0], [-.55, 255, 23, 0], [-.98, 185, 17, .01], [1.1, 195, 17, .012], [-1.35, 160, 13, .02], [1.42, 170, 13, .02]]) dart(C, STAND, Math.PI / 2 - a, l, w, T - d, .5, .52, 40); if (t < .5) cuffs([q.x, q.y, 6], 60 + 125 * out(T / .28), 17 * (1 - T / .46), 7, .75, q.seed); shards(q, [q.x, q.y, 40], CARD, T, 14, 1500, Math.PI); } }, { color: 'teleport' });
      },
      portstop(e, u) {
        play({ ...at(u) }, .42, (q, t) => { const g = dice(q.seed), k = t / .42; cuffs([q.x, q.y, 6], 78 + 34 * out(k), 10 * (1 - k), 6, .5, q.seed, k); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = g(40, 78); blade(Math.sin(a) > .1, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, g(60, 210) * (1 - leave(t, .03, .28)), g(40, 90) * (1 - k), 7 * (1 - k * k), Math.PI / 2, .15); } }, { color: 'teleport', follow: u });
      }
    },
    zone: {
      tp(q, z) { use('teleport'); const R = q.r, k = q.k, n = D.env.NOW, near = leave(k, .86, 1); D.K.low.round(0, [q.ix, q.iy, 4], GROUND, R, D.C.DEEP, .2 + .12 * k); ring(q.ix, q.iy, R - 4, k, 8, Math.min(1, q.t / .15));
        for (let i = 0; i < 9; i++) { const u = (n * (.6 + .5 * k) + i / 9) % 1, d = dice(q.seed + i), a = i * 2.4, r = R * .8 * Math.sqrt(d(.04, 1)) * (1 - .7 * near), s = Math.sin(Math.PI * u); blade(Math.sin(a) > -.3, q.ix + Math.cos(a) * r, q.iy + Math.sin(a) * r, 360 * (1 - u) ** 1.5, (70 + 100 * k) * s, (4 + 5 * k) * s ** .5, Math.PI / 2, .12); } }
    },
    body(u, x, y, dt, m) {
      const n = D.env.NOW;
      /* Rush: straight pieces of light hang where he ran, so you see how fast he is */
      const H = m.way ||= []; if (dt > 0) { m.gone = (m.gone || 0); const l = m.last; if (l) { const s = Math.hypot(l[0] - x, l[1] - y); if (s > 220) H.length = 0; else if ((m.gone += s) > 34 && u.buffs && u.buffs.rush > 0) { m.gone = 0; m.i = (m.i || 0) + 1; H.push({ x, y, a: Math.atan2(y - l[1], x - l[0]), t: n, i: m.i }); } } m.last = [x, y]; while (H.length && n - H[0].t > .3) H.shift(); }
      if (H.length) { use('rush'); for (const h of H) { const k = (n - h.t) / .3; if (k < .1) continue; const g = dice(h.i), o = [30, -34, 10, -20][h.i % 4], c = Math.cos(h.a), s = Math.sin(h.a), z = [26, 36, 84, 104][h.i % 4]; solid([h.x - s * o, h.y + c * o, z], GROUND, kite(-c * 10, -s * 10, h.a + Math.PI, g(100, 170) * (1 + .5 * Math.abs(s)) * (1 - .6 * k), 11 * (1 - k * k), .18), { white: .5, lead: 0 }); } }
      if (u.port) { use('teleport'); m.chan = Math.max(m.chan || spell('teleport').chan, u.port.t); const k = clamp(1 - u.port.t / m.chan, 0, 1); ring(x, y, 78, k, 7); D.under(() => D.K.air.round(0, [x, y, 80], CARD, 130 + 80 * k, D.C.DEEP, .4 + .4 * k, GLOW, .2));
        blade(true, x + 4, y + 12, 0, 110 + 340 * k + 10 * Math.sin(n * 31), 8 + 16 * k, Math.PI / 2, .1);
        for (let i = 0; i < 12; i++) { const f = (n * (.8 + .9 * k) + i / 12 * 3.3) % 1, a = i * 2.4 + .3, s = Math.sin(Math.PI * f) ** .6, back = Math.sin(a) > -.1, r = back ? 40 + 38 * (i % 4) / 3 : 78; blade(back, x + Math.cos(a) * r, y + Math.sin(a) * r, (back ? 250 : 80) * f ** 1.4, (back ? 70 + 210 * k : 40 + 30 * k) * (i % 3 ? .6 : 1) * s, (5 + 6 * k) * s); } } else m.chan = 0;
      if (u.shellT != null) { const s = u.shellT += dt, C = [x, y, 64], R = 98 * size(u); use('barrier');
        if (s > spell('barrier').dur + .2 || (s > .3 && !(u.shield > 0))) { u.shellT = null; play({ x, y }, .42, (q, t) => { const k = t / .42, g = dice(q.seed), G = [q.x, q.y, 64]; glow(G, 190, .35 * Math.max(0, 1 - t / .15)); shell(G, R, R * .34, (P, b, r, X, Y) => { const go = 1 + .85 * out(k), w = g(.35, .8); if (Math.hypot(X, Y) < .3) return; hot([q.x + (P[0] - q.x) * go, q.y + (P[1] - q.y) * go, Math.max(6, 64 + (P[2] - 64) * go - 120 * k * k)], CARD, kite(0, 0, Math.atan2(Y, X), 46 * w * (1 - k * .5) + 8, 13 * w * (1 - k * k), .5), { white: .5 }); }); }, { color: 'barrier' }); return; }
        const p = pop(s, .035), r = R * (1.3 - .3 * p); D.under(() => D.K.air.round(0, C, CARD, R * 1.6, D.C.DEEP, .55, GLOW, .2));
        const wave = s < .4 ? -1.4 + s / .4 * 3 : -1.4 + ((s * .8) % 1) * 4; shell(C, r, r * .34, (P, b, c, X, Y) => { const on = Math.max(0, 1 - Math.abs(X * .8 - Y * .6 - wave) / .4), rim = clamp((Math.hypot(X, Y) - .3) / .5, 0, 1), a = .05 + .4 * rim + (s < .4 ? .8 : .4) * on; /* only the edges of a plate are light */
          for (let j = 0; j < 6; j++) { const v = j / 6 * TAU, w = (j + 1) / 6 * TAU, k = c * .92; D.K.hot.strip(3, P, b, [[Math.cos(v) * k, Math.sin(v) * k, 2, 2], [Math.cos(w) * k, Math.sin(w) * k, 2, 2]], D.C.H2, Math.min(1, a)); } if (on > .1) D.K.hot.strip(2, P, b, hexed(c * .85), D.C.H1, .3 * on); });
        for (const [a0, a1, w] of [[2.75, 1.5, 9], [1.35, -.35, 12]]) hot(C, CARD, arc(0, 0, r, a0, a1, w, .5), { white: .5, lead: .5 }); }
    },
    on(t, x, y, dt, m) {
      const n = D.env.NOW, H = 120 * size(t), sd = t.id % 50 || 1;
      if (t.ign) { use('ignite'); m.b = Math.min(1, (m.b || 0) + dt * 5); const beat = 1 - (n * 2 % 1); cuffs([x, y, 6], 70 + 5 * beat, (6 + 5 * beat) * m.b, 4, .75, sd, -2.6 * n); D.under(() => D.K.air.round(0, [x, y, 60], CARD, 130, D.C.DEEP, .45, GLOW, .2));
        for (let i = 0; i < 8; i++) { const per = 1.9 + i % 3 * .3, c = Math.floor(n * per + i * .37), f = (n * per + i * .37) % 1, g = dice(sd + i * 3 + c * 7), a = i / 8 * TAU + g(-.3, .3), back = Math.sin(a) > -.1, l = (back ? g(80, 165) : g(30, 52)) * Math.sin(Math.PI * Math.min(1, f * 1.6 + .1)) ** .7 * m.b; if (f > .62) continue; blade(back, x + Math.cos(a) * 60, y + Math.sin(a) * 52, 50 * f * f, l, (back ? 15 : 8) * (1 - f) * m.b, Math.PI / 2 + Math.cos(a) * .2); } } else m.b = 0;
      let left = tired.get(t); if (left != null) { if ((left -= dt) <= 0) tired.delete(t); else { tired.set(t, left); use('exhaust'); const w = Math.min(1, left / .3), gone = spell('exhaust').dur - left; if (gone > .3) { for (let j = 0; j < 3; j++) { const f = (n * .6 + j / 3) % 1; clampOn([x, y, mix(H + 20, 10, f)], 48 + 24 * f, 6.5 * Math.sin(Math.PI * f) ** .6 * w, .3, (j - 1) * .3); } ring(x, y, 62, 0, 7 * w); } } }
    },
    clear() { tired.clear(); },
    off: ['lasting'] };
};
