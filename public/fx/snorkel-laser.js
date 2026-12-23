'use strict';
/* snorkel in style 5. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   The same water as in snorkel-cel.js, but as hard light: straight where it flies, bent where it splashes, a white hot middle, gone at once.
   Where things are and when they happen is shared by both, SnorkelWater at the top of snorkel-cel.js. The glowing layer lies over everybody, so what goes round a body is drawn in the air
   first and only its front half glows */
(window.Restyle ||= {})['snorkel-laser'] = D => {
  const { play, clamp, mix, out, dice, pop, leave, CARD, GROUND, TAU, spot, line, leaf, arc, kite, inside, turned, hot, dart, broken, along, GLOW } = D, env = D.env, S = window.SnorkelWater(D, { hard: true, fast: 1.2, ink: (...a) => ink(...a), ball: (...a) => ball(...a), bits: (...a) => sparks(...a) }), { at, tip, toward, across, size, behind } = S, K = () => D.K;
  /* one drawn shape as hard light: its color, a light middle nearer to one side, a white core. In the air it glows, under people and on the street it only shines */
  const WHERE = { top: ['top', 2], front: ['top', 6], line: ['top', 6], air: ['air', 2], street: ['low', 2], under: ['air', 0, 1], under2: ['air', 4, 1] };
  const ink = (where, C, b, F, { holes = [], k = [.6, .28], kx = [1, 1], fx = 0, raw = null, pale = 0, dark = 0 } = {}) => { const [name, L, low] = WHERE[where], go = () => { const c = D.C, lit = name === 'top' && D.K !== D.K.under, B = lit ? D.K.hot : D.K[name], tones = where === 'front' ? [dark ? c.DARK : c.H1] : where === 'line' ? [c.CORE] : [c.H1, c.H2, c.CORE];
    if (raw) return tones.forEach((color, i) => { const m = [1, .62, .26][i]; B.strip(L + i, C, b, raw.map(([x, y, l, r]) => { const h = (l + r) / 2, o = (l - r) / 2 + (1 - m) * h * .5; return [x, y, o + h * m, h * m - o]; }), color); });
    const K2 = k[1] || k[0] * .42; /* the white middle of hard light */
    tones.forEach((color, i) => { const m = i > 1 ? K2 : k[0]; if (L + i > 7 || (i && !k[0] && !pale)) return; const G = i ? S.inner(F, Math.min(.8, (m || [.62, .24][i - 1]) * 1.1), i > 1 ? Math.min(kx[1], .92) : kx[0], fx, i > 1 ? .06 : .13) : F; for (const part of S.eaten(G, holes, i * 2)) S.paint(B, L + i, C, b, part, color); }); }; return low ? D.under(go) : go(); };
  /* a bead of light: a slim diamond */
  const ball = (where, C, r) => { if (r > 1.5) ink(where, C, CARD, S.even([[-r, 0], [0, r * 1.35], [r, 0]], { sharp: true, n: 2 }), { k: [.6, .3], kx: [.6, .3] }); };
  const glow = (C, r, a, c = D.C.H3) => { if (a > .01) K().hot.round(0, C, CARD, r, c, a, GLOW); };
  /* the same hot shape without the glow, for what lies on the street or goes behind somebody */
  const cool = (B, C, b, pts, { alpha = 1, white = .4, lead = .5 } = {}) => { B.strip(2, C, b, pts, D.C.DARK, alpha * .7, 2.4); B.strip(3, C, b, pts, D.C.H1, alpha); B.strip(4, C, b, inside(pts, .74, .08, lead), D.C.H2, alpha); if (white > .05) B.strip(5, C, b, inside(pts, white, .2, lead), D.C.CORE, alpha); };
  /* sparks of water that fall */
  const sparks = (q, C, b, t, n, a0, wide, v, m = 1) => { const g = dice(q.seed + 21); for (let i = 0; i < n; i++) { const a = a0 + g(-wide, wide), k = t / g(.18, .4), go = v * g(.45, 1.1) * (1 - Math.exp(-8 * t)) / 8, len = g(30, 58) * m, w = g(5, 8.5) * m; if (k < 1) hot(C, b, kite(Math.cos(a) * (30 + go), Math.sin(a) * (30 + go) - 200 * t * t, a, len * (1.1 - .6 * k), w * (1 - k * k), .7), { white: .5 }); } };
  /* ---------- the lane rope, as bars of light ---------- */
  const INKS = [['#c40f30', '#ff4a5e', '#ffd9d9'], ['#7f9fe0', '#dce8ff', '#ffffff'], ['#0c49d6', '#38a4ff', '#dff4ff']];
  const bar = (B, thin) => (A, E, w, c) => { const b = toward(A, E), l = b.long, h = w * thin, P = [[0, 0, h * .5, h * .5], [l * .2, 0, h, h], [l * .8, 0, h, h], [l, 0, h * .5, h * .5]]; if (h < .8) return; if (c !== 1) K().hot.strip(5, A, b, [[l * .28, h * .2, 0, 0], [l * .4, h * .2, h * .16, h * .16], [l * .64, h * .2, h * .16, h * .16], [l * .76, h * .2, 0, 0]], '#ffffff', .8); INKS[c].forEach((ink, i) => { const k = [1, .68, .26][i]; B.strip(3 + i, A, b, P.map(([x, y, a]) => [mix(l / 2, x, [1, .86, .6][i]), y, a * k, a * k]), ink); }); };
  const cord = (B, thin) => P => { for (let i = 1; i < P.length; i++) { const b = toward(P[i - 1], P[i]); B.strip(1, P[i - 1], b, [[-1, 0, 3.6 * thin, 3.6 * thin], [b.long + 1, 0, 3.6 * thin, 3.6 * thin]], D.C.LIT); B.strip(2, P[i - 1], b, [[-1, 0, 1.6 * thin, 1.6 * thin], [b.long + 1, 0, 1.6 * thin, 1.6 * thin]], D.C.CORE); } };
  const netting = q => { D.use('snorkel'); const left = 1 - q.end, W = S.flown(q, q.wide), thin = left ** .6, H = K().hot, g = dice(q.seed + Math.floor(env.NOW * 30)); if (left <= .02) return; behind(spot(q.C, q.b, -40, 0), 175 * q.open, .5 * left);
    for (let i = 0; i < 12; i++) { const u0 = i / 6 - 1, u1 = u0 + 1 / 6, A = W((u0 + u1) / 2, 0), E = W((u0 + u1) / 2, 1), b = toward(A, E), w = Math.hypot(...W(u0, .5).map((c, j) => c - W(u1, .5)[j])) * .5; K().air.strip(0, A, b, [[0, 0, w, w], [b.long, 0, w, w]], i % 3 === 1 ? D.C.LIT : D.C.DEEP, .26 * left); }
    for (const [u, l, w] of [[-1, 175, 11], [-.5, 80, 7], [.08, 105, 8], [.55, 70, 7], [1, 190, 11]]) hot(W(u, Math.abs(u) === 1 ? .05 : 1), q.b, kite(0, 0, Math.PI, l * g(.85, 1.1) * q.open * left, w * thin, .16), { white: .4, lead: 0 });
    S.ropes(W, q.open ** .5 * (1 - .2 * q.end), bar(K().air, thin), cord(K().air, thin)); };

  const shout = u => play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .58, (q, t) => { const [x, y] = at(u), p = pop(t, .034), z = leave(t, .32, .56), H = [x, y, 316 + (u.z || 0)], M = [x, y, 172 + (u.z || 0)]; glow(H, 90, .3 * (1 - z)); hot(spot(H, CARD, 3, 52 * p + 24 * z), CARD, kite(0, 0, -Math.PI / 2 - .05, 68 * p * (1 - .6 * z), 15 * (1 - z), .24), { white: .5, lead: .2 }); hot(spot(H, CARD, 0, -20 - 16 * p), CARD, kite(0, 0, -Math.PI / 2, 22 * p, 9 * (1 - z), .5), { white: .5 });
    for (const s of [1, -1]) for (const [a, l, w] of [[.42, 50, 7], [.04, 82, 9], [-.36, 42, 6]]) { const T = t - .02, o = 44 + 34 * out(T / .2), d = (s > 0 ? 0 : Math.PI) + a * s, n = 1 - leave(T, .1, .34); if (T > 0 && n > 0) ink('top', spot(M, CARD, Math.cos(d) * o, Math.sin(d) * o), turned(CARD, d), S.form([[0, w * .4], [l * n, w]], [[0, -w * .4], [l * n, -w]]), { k: [.6, .3] }); } }, { color: 'snorkel whistle' });

  return {
    show: {
      ppump(e, u) { S.gather(u, u.st > 0 || (u.key && u.cast && u.act === 'soak') ? 'sniper' : 'pistol', .2, 1); return false; },
      pqhit(e) { S.crown(e); },
      pqpop(e) { const m = size(S.near(e.x, e.y)); play({ x: e.x, y: e.y }, .06, (q, t, k) => S.bubble(e.x, e.y, 0, m, 1 - .3 * k, 1, 1), { color: 'snorkel' }); S.spire(e, .85 + .15 * m); },
      pmope(e) { const t0 = e.t && typeof e.t === 'object' ? e.t : S.near(e.x, e.y); S.posts(e, size(t0), () => t0 ? at(t0) : [e.x, e.y]); },
      pehit(e, u) { S.wrap(e, u, (q, t, m, W, P) => { const thin = (1 - m.end) ** .7, big = m.big, C = [P[0], P[1], P[2] + 92 * big], H = K().hot; behind(C, 145 * big, .5 * (1 - m.end)); D.under(() => glow(C, 200 * big, .8 * Math.max(0, 1 - Math.abs(m.hit) / .14))); const T = m.hit + .05; if (T > 0) sparks(q, C, q.w, T, 14, 0, 2.6, 1700, big);
          S.ropes(W, .86 * big, bar(K().air, thin), cord(K().air, thin * big));
          if (m.end > 0) for (let i = 0; i < 6; i++) { const A = W(i / 3 - .85, i % 3 / 2); hot([A[0], A[1], A[2] + 40 * m.end], CARD, kite(0, 0, Math.PI / 2, 36 * Math.sin(Math.PI * m.end), 5 * (1 - m.end), .4), { white: .4 }); } }); },
      pr1(e, u) { S.sheet(e, u); S.puff(e, u, 1.7); },
      pr2(e, u) { S.sheet(e, u); S.puff(e, u, 1.4); },
      pr3c(e, u) { S.gather(u, 'sniper', .54, 1.75); },
      /* where it will go: two straight rails as far apart as the shot is wide, darts of light running down between them, and a bracket at the end */
      scope(e) { const { C, b, half, to, tight, waves } = S.lane(e), B = K().low; B.strip(0, C, b, [[60, 0, 0, 0], [170, 0, half, half], [to - 30, 0, half, half], [to, 0, half * .4, half * .4]], D.C.GHOST, .3 + .16 * tight);
        B.beam(0, C, b, 60, to, half * .9, D.C.H3, .25 + .45 * tight); for (const y of [1, -1]) cool(B, C, b, kite(70, y * (half - 5), 0, to - 100, 7 + 3 * tight, .85), { white: .45 }); cool(B, C, b, kite(70, 0, 0, to - 90, 5 + 10 * tight, .85), { white: .3 + .3 * tight });
        waves.forEach(([x, k], i) => cool(B, C, b, kite(x + 60 * k, (i % 3 - 1) * 17, Math.PI, 170 * k, 11 * k, .2), { white: .55, lead: .2 })); for (const y of [1, -1]) cool(B, C, b, kite(to, 0, Math.PI - y * .95, half * 1.2, 8 + 4 * tight, .3), { white: .5 }); },
      pr3(e, u) { S.puff({ dx: u.fx, dy: u.fy, x: u.x, y: u.y }, u, 2.7, .34); },
      pr3hit(e) { S.splinters(e); }
    },
    basic: { loose() {}, hit() {} },
    shot: {
      squirt(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'); S.comet(q, 390); if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .2, (p, t) => S.trumpet(gun, p.b, 1.15, t), { color: 'snorkel' }); },
      auto(q, s) { D.use('snorkel'); const gun = S.from(q, s, 'pistol'), big = s.big, m = big ? 1.8 : .55; if (q.once('kick')) play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .2, (p, t) => S.trumpet(gun, p.b, m, t), { color: 'snorkel' }); if (big) S.harpoon(q, 470); else S.beads(q, 150, 1.15); },
      blob(q, s) { S.net.fly(q, s); netting(q); if (q.once('kick')) { const gun = q.gun; play({ x: gun[0], y: gun[1], dx: q.dx, dy: q.dy }, .24, (p, t) => S.trumpet(gun, p.b, 1.5, t, .24), { color: 'snorkel' }); } },
      snipe(q, s) { D.use('snorkel'); S.from(q, s, 'sniper'); S.screw(q, 470); q.next ??= 90; while (q.next < q.went) { const n = Math.round(q.next / 260); S.donut(q, q.next, n % 2 ? 92 : 126, n % 2 ? 11 : 16); q.next += 260; } }
    },
    gone: {
      squirt(q) { if (q.gun) S.last(q, .16, k => S.comet(q, 390, k)); },
      auto(q, s) { if (!q.gun) return; const e = { x: q.C[0] + q.dx * 25, y: q.C[1] + q.dy * 25, dx: q.dx, dy: q.dy }; if (!s.big) return S.pat(e); S.last(q, .13, k => S.harpoon(q, 470, k)); S.wings(e); },
      blob(q) { S.net.gone(q, netting); },
      snipe(q) { if (!q.gun) return; S.last(q, .15, k => S.screw(q, 470, k)); const A = q.gun, b = toward(A, [q.C[0], q.C[1], 95]), L = b.long; play({ x: q.x, y: q.y, dx: q.dx, dy: q.dy }, .4, (p, t) => { const z = leave(t, .06, .4), g = dice(p.seed); for (let d = 40; d < L;) { const l = Math.min(g(150, 320), L - d), w = g(4, 8) * (1 - z), m = l * (1 - .8 * z); if (w > .6) hot(A, b, kite(d + (l - m) * .8, g(-6, 6) * z, 0, m, w, .7), { white: .5 }); d += l * .95 + 4; } }, { color: 'snorkel' }); }
    },
    zone: { toot(q, z0) { if (q.once('shout')) { const u = typeof z0.own === 'object' ? z0.own : env.unitOf(z0.own); if (u && u.fx != null) shout(u); } D.use('snorkel whistle'); const T = .36, t = q.t, R = q.r; for (const [i, high, w] of [[0, 50, 11], [1, 27, 8]]) { const u = t - i * .14, k = u / T; if (u <= 0 || k >= 1.5) continue; const z = clamp((k - .72) / .78, 0, 1), r = R * out(k, 2.2); S.trill([q.ix, q.iy, 6], r, high * (1 - z) ** 1.5 * Math.min(1, .3 + k * 3), w * (1 - .55 * z) * (z > .7 ? (1 - z) / .3 : 1), q.seed + i * 5, t * .5); }
      /* the ground it covers */
      const z = clamp(t / .12, 0, 1) * (1 - leave(q.k, .5, 1)); D.under(() => K().low.round(0, [q.ix, q.iy, 4], GROUND, R * out(t / T, 2.2), D.C.GHOST, .2 * z)); } },
    on(t, x, y, dt, m) { const up = t.z || 0, big = size(t);
      if (t.wetT > 0 || (m.drops && m.drops.length)) { D.use('snorkel'); S.wet(t, x, y, dt, m, (P, a, r) => cool(K().air, P, CARD, kite(0, -9 * r, Math.PI / 2, 30 * r * Math.min(1, .5 + a * 2), 5 * r, .25), { white: .4, lead: .1 }), (q, k) => { const a = 1 - k ** 2; cool(K().low, [q.x, q.y, 4], q.f, kite(-19, 0, 0, 38, 10, .62), { alpha: .8 * a, white: .3 }); }); }
      if (t.kind !== 'champ') return;
      if (t.snQ || m.mark) { const left = !t.dead && t.snQ ? t.snQ.t : 0, [k, a, beat] = S.sign(m, 'mark', left, dt); if (k > 0) { D.use('snorkel'); S.bubble(x, y, up, big, k, a, beat, t.snE ? 1.24 : 1); } }
      if (t.snE || m.sight) { const [k, a, beat] = S.sign(m, 'sight', !t.dead && t.snE ? t.snE.t : 0, dt); if (k > 0) { D.use('snorkel whistle'); const s = 46 * k * (1 - .14 * beat) * (a < .3 ? .55 + .45 * pop(a, .05) + .9 * Math.max(0, 1 - a / .1) : 1), C = [x, y, up + 345 + 5 * Math.sin(env.NOW * 4)], b = turned(CARD, .9 * Math.max(0, 1 - a / .16) ** 2); glow(C, s * 1.8, .2 * k); for (let i = 0; i < 4; i++) { const d = i * Math.PI / 2; hot(C, b, kite(Math.cos(d) * s * 1.6, Math.sin(d) * s * 1.6, d + Math.PI, s * 1.15, s * .15, .22), { white: .5, lead: .1 }); const e = d + Math.PI / 4; ink('top', spot(C, b, Math.cos(e) * s * .98, Math.sin(e) * s * .98), turned(b, e), S.form([[-s * .08, s * .3], [s * .1, s * .16]], [[-s * .08, -s * .3], [s * .1, -s * .16]]), { k: [.6, 0] }); } } } },
    step() { S.reach((c, r, a0, a1, w, k) => { if (k > .02) cool(K().low, [c.x, c.y, 7], GROUND, arc(0, 0, r, a0, a1, w * .8 * k, .8, Math.max(10, Math.min(60, Math.ceil(r * Math.abs(a1 - a0) / 16)))), { white: .4, lead: .3 }); }, S.barb); },
    off: ['wet', 'mark', 'sight', 'reach']
  };
};
