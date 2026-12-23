'use strict';
/* Summoner spells in style 2: flat shapes with no outline. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
     Blink     he is stretched into one long blade and comes out of a bright star
     Rush      a kick of wind behind him, then ribbons of wind along the way he ran
     Ignite    a brand of fire is thrown, closes round them and keeps burning at their feet
     Exhaust   heavy bands of dust fall over them and sink, as long as they are tired
     Heal      a sprout with two leaves shoots up behind you, and small leaves rise
     Barrier   a shell of six sided plates with a bright rim, which breaks when it is over
     Cleanse   a chain round you snaps, and its links fly off
     Teleport  a column of light that grows while the ring round you closes, the same where you will land */
(window.Restyle ||= {})['spells-cel'] = D => {
  const { play, use, out, mix, clamp, dice, pop, leave, held, TAU, CARD, STAND, GROUND, spot, flat, behind, shard, kite, arc, line, leaf, slivers, along, around, shell, hexed, link, GLOW, DISC } = D;
  D.palette('blink', { DEEP: '#c98534', LIT: '#ffd989', CORE: '#fffdf0' });
  D.palette('rush', { DEEP: '#3f86b5', LIT: '#a4dcf2', CORE: '#f6feff' });
  D.palette('ignite', { DEEP: '#dc2a14', LIT: '#ff8426', CORE: '#ffedb0' });
  D.palette('exhaust', { DEEP: '#6d4657', LIT: '#b98b88', CORE: '#efd9c8' });
  D.palette('heal', { DEEP: '#2c8a4a', LIT: '#8fce62', CORE: '#f6ffd0' });
  D.palette('barrier', { DEEP: '#d9831c', LIT: '#ffc64a', CORE: '#fff6d6' });
  D.palette('cleanse', { DEEP: '#1f8f97', LIT: '#74e3d6', CORE: '#f0fffb' });
  D.palette('teleport', { DEEP: '#7429d8', LIT: '#c07aff', CORE: '#fbeeff' });
  const at = u => { const p = D.env.POS ? D.env.POS(u) : [u.x, u.y]; return { x: p[0], y: p[1] }; };
  const size = u => u.sz || 1, spell = k => window.Moba.SPELLS[k];
  const tired = new Map(); // who is exhausted, and for how much longer
  /* a ring on the street: the whole of it thin, and k of it thick, from the top round to the right */
  const ring = (x, y, r, k, w, a = 1) => { const B = D.K.low, C = [x, y, 5], go = (n, W, c, al, L) => { const m = Math.max(3, Math.ceil(64 * n)); B.strip(L, C, GROUND, Array.from({ length: m + 1 }, (_, i) => { const t = Math.PI / 2 - TAU * n * i / m; return [Math.cos(t) * r, Math.sin(t) * r, W, W]; }), c, al); }; go(1, w * .8, D.C.DEEP, .55 * a, 1); if (k > .01) { go(k, w, D.C.LIT, a, 2); go(k, w * .4, D.C.CORE, a, 3); } };
  /* a blade of light standing on the street, with its foot at h */
  const blade = (x, y, h, len, w, B = D.K.top) => flat(B, [x, y, 4], STAND, [[0, h, .3, .3], [0, h + len * .22, w, w], [0, h + len * .5, w * .72, w * .72], [0, h + len, 0, 0]], { lead: .1 });
  /* a big leaf: fat below its middle, bent, with a paler half */
  function frond(C, a, len, w, bend) { const P = m => line(f => { const t = a + bend * f; return [Math.cos(t) * len * f, Math.sin(t) * len * f]; }, f => { const v = w * Math.sin(Math.PI * Math.min(1, f * 1.02)) ** .8 * (1 - f * .35); return bend > 0 ? [v * m, v * (m > .9 ? 1 : .08)] : [v * (m > .9 ? 1 : .08), v * m]; }, 16), B = D.K.top; B.strip(2, C, CARD, P(1), D.C.DEEP); B.strip(3, C, CARD, P(.8).slice(1, 15), D.C.LIT); B.strip(4, C, CARD, line(f => { const t = a + bend * f * .9; return [Math.cos(t) * len * f * .9, Math.sin(t) * len * f * .9]; }, f => w * .17 * leaf(f, .3) + .2), D.C.CORE); }

  return {
    show: {
      blink(e, u) {
        const F = e.from, d = Math.hypot(u.x - F.x, u.y - F.y);
        if (d > 5 && d < 900) play({ x: F.x, y: F.y, dx: u.x - F.x, dy: u.y - F.y, far: d, z: 62 }, .46, (q, t) => {
          const z = leave(t, .1, .44), x0 = mix(-30, d, z), len = d - x0, w = 46 * (1 - z) ** .7, B = D.K.top, g = dice(q.seed); // eaten from where he left
          D.K.flame.put(2, spot(q.C, q.b, x0 + len / 2 - 14, -6), q.b, len * .56, w * 1.5, q.seed + 3, held(t, 20) * .1 % 1, { ghost: 1, alpha: .5 * (1 - z) });
          flat(B, q.C, q.b, [[x0, 0, 0, 0], [x0 + len * .3, 3, w * .16, w * .14], [x0 + len * .72, 0, w * .5, w * .42], [x0 + len * .93, -2, w * .62, w * .55], [d + 14, 0, 0, 0]], { lead: .8 });
          for (let i = 0; i < 9; i++) { const f = i / 9, k = t / g(.2, .44), y = g(24, 48) * (i % 2 ? 1 : -1); if (k < 1) B.strip(3, q.C, q.b, kite(d * f + 160 * out(k) * .5, y, 0, g(40, 95) * (1 - k * .6), g(4, 7.5) * (1 - k * k), .7), i % 3 ? D.C.LIT : D.C.DEEP); }
          /* a dent of light where he was */
          if (t < .2) for (const a of [1.57, -1.57]) shard(B, 3, q.C, a, 78 * pop(t), 13, leave(t, .06, .2), D.C.LIT, g); }, { color: 'blink' });
        play({ x: u.x, y: u.y, dx: u.x - F.x, dy: u.y - F.y }, .55, (q, t) => { const p = pop(t), z = leave(t, .16, .5), g = dice(q.seed), C = [q.x, q.y, 66]; behind(C, 210, .8 * (1 - t / .55)); if (t < .3) ring(q.x, q.y, 70 + 60 * out(t / .3), 0, 9 * (1 - t / .3));
          /* the star: four long points, uneven, and two short ones between */
          for (const [a, l, w] of [[1.42, 185, 21], [-.12, 150, 18], [3.2, 205, 20], [-1.7, 105, 16], [.72, 84, 13], [2.35, 96, 13]]) flat(D.K.top, C, CARD, kite(0, 0, a, l * p * (1 - .6 * z), w * (1 - z) ** .8, .13), { lead: 0 });
          slivers(q, C, q.w, t, 8, .9, 1300, 6); }, { color: 'blink', under: true, follow: u });
      },
      rush(e, u) {
        play({ ...at(u), dx: u.fx, dy: u.fy }, .55, (q, t) => { const p = pop(t), z = leave(t, .14, .5), g = dice(q.seed), B = D.K.top, C = [q.x, q.y, 34]; behind([q.x, q.y, 40], 150, .6 * (1 - t / .55));
          /* wind torn back past him on both sides, one side bigger */
          for (const [a, l, w, m] of [[2.75, 215, 23, 1], [-2.6, 165, 19, -1], [2.2, 120, 14, 1], [-2.1, 100, 12, -1]]) flat(B, C, q.f, line(f => { const r = (24 + l * f) * p + 70 * z, v = a + .5 * m * f; return [Math.cos(v) * r, Math.sin(v) * r]; }, f => w * leaf(f, .3) * (1 - z)), { lead: .1 });
          if (t < .4) { const r = 60 + 75 * out(t / .3); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .4); }
          for (let i = 0; i < 8; i++) { const v = g(-1, 1), k = t / g(.25, .5), r = 50 + g(100, 260) * out(k); if (k < 1) B.strip(3, C, q.f, kite(-r, v * 60 * (1 + k), Math.PI, g(22, 46) * (1 - k * .5), 5 * (1 - k * k), .4), i % 2 ? D.C.LIT : D.C.CORE); } }, { color: 'rush', under: true });
      },
      ignite(e, u) {
        const t0 = e.t, A = at(u), B0 = at(t0), d = Math.hypot(B0.x - A.x, B0.y - A.y), fly = clamp(d / 3200, .08, .19);
        play({ ...A, dx: B0.x - A.x, dy: B0.y - A.y, far: d, z: 88 }, fly, (q, t, k) => { const C = spot(q.C, q.b, 40 + (d - 40) * k, 34 * Math.sin(Math.PI * k)), l = 40 + 95 * Math.sin(Math.PI * (.15 + .75 * k)), s = held(t, 24); behind(C, 110, .8); D.K.flame.put(2, spot(C, q.b, 18 - l * 1.25, 0), q.b, l * 1.25, 44, q.seed + 3, s * .17 % 1, { ghost: 1, alpha: .5 }); D.K.flame.put(2, spot(C, q.b, 26 - l, 0), q.b, l, 38, q.seed, s * .17 % 1, { heat: 1.2 }); D.K.top.strip(5, C, q.b, kite(26, 0, Math.PI, 66, 12, .2), D.C.CORE); }, { color: 'ignite' });
        /* it closes round them like a brand, and the fire shoots up behind them */
        play({ ...B0, dx: B0.x - A.x, dy: B0.y - A.y }, .7, (q, t) => { const p = pop(t), z = leave(t, .18, .66), age = .03 + .25 * out(t / .25) + .7 * z, C = [q.x, q.y, 5], r = mix(165, 74, out(t / .16)); D.under(() => behind([q.x, q.y, 70], 230, .9 * (1 - t / .7))); D.K.street.put(4, C, GROUND, r * 1.12, r * 1.12, q.seed + 3, z * .8, { ghost: 1, alpha: .5 * (1 - z) }); D.K.street.put(4, C, GROUND, r, r, q.seed, z * .8, { heat: 1.5 });
          D.under(() => { D.K.flame.put(1, C, STAND, 165, 265 * p, q.seed + 5, Math.max(0, age - .05), { ghost: 1, alpha: .5 * (1 - z), y0: 0 }); D.K.flame.put(1, C, STAND, 145, 250 * p, q.seed, age, { heat: 1.5, y0: 0 }); });
          slivers(q, [q.x, q.y, 80], CARD, t, 9, Math.PI, 900, 5.5); }, { color: 'ignite', wait: fly, follow: t0 });
      },
      exhaust(e, u) {
        const q0 = e.t, s = spell('exhaust').dur; tired.set(q0, s);
        play({ ...at(q0) }, .62, (q, t) => { const H = 120 * size(q0), k = out(t / .2, 2), z = leave(t, .24, .6), h = mix(H + 120, 34, k), g = dice(q.seed); D.under(() => behind([q.x, q.y, h], 170, .7 * (1 - z)));
          /* two heavy bands of dust swing down round them, one behind and one in front, the front one lower */
          const R = mix(70, 112, k) + 18 * z, f3 = 3 + mix(.08, .3, out(t / .16)), turn = -5.2 * k - .5 * out(t / .5), F = (a, dz, m, o) => D.K.flame.put(f3, [q.x, q.y, Math.max(8, h + dz)], D.turned(GROUND, a + turn), R * m, R * m, q.seed + a, z, o);
          D.under(() => { F(3.4, 34, 1.1, { ghost: 1, alpha: .5 * (1 - z) }); F(3.2, 30, 1, { heat: .8 }); }); F(.25, 0, 1.12, { ghost: 1, alpha: .5 * (1 - z) }); F(0, 0, 1.02, { heat: .85 });
          if (t > .16 && t < .6) { const f = (t - .16) / .44, r = 60 + 62 * out(f); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, f, { heat: .8 }); } }, { color: 'exhaust', follow: q0 });
      },
      heal(e, u) {
        for (const w of e.t ? [u, e.t] : [u]) play({ ...at(w) }, 1.05, (q, t) => { const p = pop(t, .07), z = leave(t, .42, 1), C = [q.x, q.y + 14, 4], g = dice(q.seed), m = 1 - .85 * z;
          D.under(() => { behind([q.x, q.y, 80], 230, .8 * (1 - t / 1.05)); frond(C, 1.57 - .36, 235 * p * m, 46 * (1 - z), -.5); frond(C, 1.57 + .42, 185 * p * m, 40 * (1 - z), .55); frond(C, 1.57 - 1.05, 118 * p * m, 24 * (1 - z), -.35); frond(C, 1.57 + 1.12, 100 * p * m, 21 * (1 - z), .35); });
          if (t < .55) { const r = 118 * (.35 + .65 * out(t / .3)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .55); }
          /* small leaves winding up round them */
          for (let i = 0; i < 9; i++) { const f = t / g(.65, 1) - i * .03, a = i * 2.4 + 3.2 * t, r = g(52, 82), h = 10 + 190 * out(f, 1.6); if (f <= 0 || f >= 1) continue; const s = Math.sin(Math.PI * f) ** .5; around(a, () => D.K.top.strip(5, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, h], CARD, kite(0, 0, 1.1 + .8 * Math.sin(a * 1.5), 30 * s, 7.5 * s, .4), i % 3 ? D.C.LIT : D.C.CORE)); } }, { color: 'heal', follow: w });
      },
      barrier(e, u) { u.shellT = 0; },
      cleanse(e, u) {
        tired.delete(u);
        play({ ...at(u) }, .75, (q, t) => { const u1 = t - .07, z = leave(t, .2, .55), C = [q.x, q.y, 62], g = dice(q.seed);
          if (u1 > 0) D.under(() => { behind(C, 220, .8 * (1 - t / .75)); const p = pop(u1), r = 165 * (.4 + .6 * p) + 26 * t, age = .2 + .14 * out(u1 / .2) + .66 * z; D.K.flame.put(0, C, CARD, r * 1.12, r * 1.12, q.seed + 4, Math.max(0, age - .06), { ghost: 1, alpha: .45 * (1 - z) }); D.K.flame.put(0, C, CARD, r, r, q.seed, age, { heat: 1.35 }); if (u1 < .1) D.K.top.round(6, C, CARD, 52 * (1 - u1 / .1) ** .6, D.C.CORE); });
          if (u1 > 0 && t < .45) { const r = 60 + 90 * out(u1 / .3); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .45); }
          /* the chain: tight round them for a moment, then every link flies its own way */
          for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .1, v = g(200, 420), up = g(120, 420), sp = g(-14, 14), T = Math.max(0, u1), k = T / g(.42, .66); if (k >= 1) continue; const go = v * (1 - Math.exp(-5 * T)) / 3.2, r = 60 - 10 * Math.min(1, t / .07) + go, P = [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, Math.max(8, 58 + up * T - 700 * T * T)], b = D.turned(u1 > 0 ? CARD : along(-Math.sin(a), Math.cos(a)), sp * T), s = 31 * (1 - k * k); around(u1 > 0 ? -1 : a, () => { D.K.top.strip(4, P, b, link(s, i % 2, u1 > 0), D.C.DEEP); D.K.top.strip(5, P, b, link(s * .97, i % 2, u1 > 0).map(p => [p[0], p[1] + s * .05, p[2] * .5, (p[3] ?? p[2]) * .5]), i % 3 ? D.C.LIT : D.C.CORE); }); } }, { color: 'cleanse', follow: u });
      },
      teleport(e, u) {
        play({ ...at(u) }, .5, (q, t) => { const r = 78 + 80 * (1 - out(t / .22)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .5, { heat: 1.2 }); D.under(() => behind([q.x, q.y, 60], 190, .8 * (1 - t / .5))); }, { color: 'teleport', follow: u });
      },
      portin(e, u) {
        const F = e.from;
        /* gone: the column is pulled up into the sky */
        play({ x: F.x, y: F.y }, .5, (q, t) => { const k = leave(t, .05, .42), g = dice(q.seed); behind([q.x, q.y, 80 + 300 * k], 170, .8 * (1 - k)); for (const [x, l, w] of [[0, 330, 30], [-34, 200, 17], [31, 240, 19], [-58, 110, 11], [56, 130, 11]]) blade(q.x + x * (1 - .5 * k), q.y, 760 * k * g(.8, 1.1), l * (1 - .4 * k), w * (1 - k)); if (t < .4) { const r = 95 * (1 - .4 * out(t / .4)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, t / .4); } }, { color: 'teleport', under: true });
        /* here: it comes down like a pillar, spreads over the street and lets go upward */
        play({ x: u.x, y: u.y }, .95, (q, t) => { const T = t - .05, z = leave(t, .22, .7), p = pop(T), g = dice(q.seed), C = [q.x, q.y, 4], w = t < .05 ? 34 : 60 * (1 - out(T / .4, 2)) ; behind([q.x, q.y, 90], 330, .95 * Math.max(0, 1 - t / .6));
          if (w > 1.5) { const lift = 430 * leave(t, .1, .45); flat(D.K.top, C, STAND, [[0, lift, w * .5, w * .5], [0, lift + 60, w, w], [0, 420, w * .8, w * .8], [0, 900, 0, 0]], { lead: 0, heat: .4 }); if (t < .2) D.K.top.strip(5, C, STAND, [[0, lift + 10, w * .2, w * .2], [0, lift + 90, w * .42, w * .42], [0, 420, w * .3, w * .3], [0, 760, 0, 0]], D.C.CORE); }
          if (T > 0) { for (const [a, l, W, c] of [[.5, 235, 27, 0], [-.4, 285, 31, 0], [-.86, 190, 21, 1], [1.02, 200, 20, 1], [-1.28, 150, 13, 0], [1.38, 160, 13, 0]]) shard(D.K.top, c ? 3 : 2, C, Math.PI / 2 - a, l * p, W, .22 * out(T / .25) + .78 * z, c ? D.C.LIT : D.C.DEEP, g); if (t < .6) { const r = 185 * (.35 + .65 * out(T / .26)); D.K.street.put(4, [q.x, q.y, 6], GROUND, r, r, q.seed, T / .55, { heat: 1.3 }); }
            slivers(q, [q.x, q.y, 40], CARD, T, 12, Math.PI, 1100, 6); } }, { color: 'teleport', under: true });
      },
      portstop(e, u) {
        play({ ...at(u) }, .5, (q, t) => { const g = dice(q.seed), k = t / .5; ring(q.x, q.y, 78 + 26 * out(k), 0, 8 * (1 - k)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = g(30, 78), h = g(60, 210) * (1 - leave(t, .04, .34)), l = g(40, 90) * (1 - k); around(a, () => flat(D.K.top, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 5 + h], CARD, kite(0, l, -1.57, l, 8 * (1 - k * k), .7), { heat: .5, lead: .8 })); } }, { color: 'teleport', follow: u });
      }
    },
    zone: {
      /* where somebody will land. It closes like the ring round them, and the light comes down when it is time */
      tp(q, z) { use('teleport'); const R = q.r, k = q.k, t = q.t, n = D.env.NOW; D.K.low.round(0, [q.ix, q.iy, 4], GROUND, R, D.C.DEEP, .2 + .12 * k); ring(q.ix, q.iy, R - 4, k, 8, Math.min(1, t / .15));
        D.under(() => { behind([q.ix, q.iy, 70], 150 + 70 * k, .3 + .4 * k); const near = leave(k, .86, 1); for (let i = 0; i < 9; i++) { const u = (n * (.55 + .5 * k) + i / 9) % 1, d = dice(q.seed + i), a = i * 2.4, r = R * .8 * Math.sqrt(d(.04, 1)) * (1 - .7 * near), h = 340 * (1 - u) ** 1.5, l = (60 + 90 * k) * Math.sin(Math.PI * Math.min(1, u * 1.15 + .05)); if (l > 4) flat(D.K.top, [q.ix + Math.cos(a) * r, q.iy + Math.sin(a) * r, 5 + h], CARD, kite(0, 0, Math.PI / 2, l, (5 + 5 * k) * Math.sin(Math.PI * u) ** .5, .2), { lead: 0, heat: i % 3 ? .4 : 1 }); } }); }
    },
    body(u, x, y, dt, m) {
      const n = D.env.NOW;
      /* Rush: ribbons of wind along the way he really ran */
      const H = m.way ||= []; if (dt > 0) { const l = H[0]; if (l && Math.hypot(l[0] - x, l[1] - y) > 220) H.length = 0; H.unshift([x, y, n]); while (H.length && n - H[H.length - 1][2] > .34) H.pop(); }
      if (u.buffs && u.buffs.rush > 0 && H.length > 4) { let far = 0; for (let i = 1; i < H.length; i++) far += Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]);
        if (far > 40) { use('rush'); const fade = Math.min(1, u.buffs.rush / .4) * Math.min(1, far / 120), N = H.length, P = (off, from, w) => H.slice(from).map(([a, b], i, L) => { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, f = i / (L.length - 1); return [a - x - (p[1] - q[1]) / l * off * (1 - .3 * f), b - y + (p[0] - q[0]) / l * off * (1 - .3 * f), w * fade * leaf(f, .22), w * fade * leaf(f, .22)]; }).reverse();
          D.under(() => { for (const [o, z, w, s] of [[30, 26, 10, 2], [-34, 34, 12, 1], [8, 78, 9, 2], [-12, 108, 6, 3]]) if (N - s > 3) flat(D.K.top, [x, y, z], GROUND, P(o + 5 * Math.sin(n * 9 + o), Math.min(s, N - 4), w), { lead: .8, heat: Math.abs(o) > 20 ? 1 : .4 }); }); } }
      /* Teleport: the ring closes, the column grows with it */
      if (u.port) { use('teleport'); m.chan = Math.max(m.chan || spell('teleport').chan, u.port.t); const k = clamp(1 - u.port.t / m.chan, 0, 1); ring(x, y, 78, k, 7); D.under(() => { behind([x, y, 80], 130 + 80 * k, .4 + .4 * k); blade(x + 4, y + 12, 0, 110 + 340 * k + 14 * Math.sin(held(n, 12) * 2.1), 10 + 22 * k); for (let i = 0; i < 11; i++) { const f = (n * (.7 + .8 * k) + i / 11 * 3.3) % 1, a = i * 2.4, r = 34 + 40 * (i % 4) / 3, s = Math.sin(Math.PI * f) ** .6, l = (70 + 190 * k) * (i % 3 ? .6 : 1) * s; if (l > 5) blade(x + Math.cos(a) * r, y + Math.sin(a) * r, 230 * f ** 1.4, l, (6 + 7 * k) * s); } }); for (let i = 0; i < 3; i++) { const f = (n * .9 + i / 3) % 1, a = -.5 - i * 1.05; blade(x + Math.cos(a) * 74, y + Math.sin(a) * 74, 60 * f, 46 * Math.sin(Math.PI * f), 5 * Math.sin(Math.PI * f)); } } else m.chan = 0;
      /* Barrier */
      if (u.shellT != null) { const s = u.shellT += dt, C = [x, y, 64], R = 98 * size(u); use('barrier');
        if (s > spell('barrier').dur + .2 || (s > .3 && !(u.shield > 0))) { u.shellT = null; play({ x, y }, .5, (q, t) => { const k = t / .5, g = dice(q.seed); shell([q.x, q.y, 64], R, R * .34, (P, b, r, X, Y) => { if (Math.hypot(X, Y) < .3) return; const go = 1.1 + .7 * out(k), f = 1 - k * k; flat(D.K.top, [q.x + (P[0] - q.x) * go, q.y + (P[1] - q.y) * go, Math.max(6, 64 + (P[2] - 64) * go - 190 * k * k)], D.turned(b, g(-3, 3) * k), hexed(r * .8 * f * g(.6, 1.1)), { heat: g() > .5 ? 1 : .3 }); }); }, { color: 'barrier' }); return; }
        const p = pop(s, .05), r = R * (1.35 - .35 * p); D.under(() => behind(C, R * 1.5, .5));
        /* one wave of light runs over the plates when it closes, then now and then */
        const wave = s < .45 ? -1.4 + s / .45 * 3 : -1.4 + ((s * .8) % 1) * 4; shell(C, r, r * .34, (P, b, c, X, Y) => { const on = Math.max(0, 1 - Math.abs(X * .8 - Y * .6 - wave) / .4); const rim = clamp((Math.hypot(X, Y) - .3) / .5, 0, 1); D.K.top.strip(1, P, b, hexed(c * .9), D.C.DEEP, .12 + .3 * rim); D.K.top.strip(1, P, b, hexed(c * .72), D.C.LIT, .07 + .22 * rim); if (on > .05) D.K.top.strip(2, P, b, hexed(c * .9 * (.5 + .5 * on)), D.C.LIT, (s < .45 ? .8 : .45) * on); });
        const B = D.K.top; for (const [a0, a1, w, o] of [[2.75, -.35, 15, 0], [2.3, .75, 5, 17]]) flat(B, C, CARD, arc(0, 0, r - o, a0, a1, w, .5), { lead: .5 }); }
    },
    on(t, x, y, dt, m) {
      const n = D.env.NOW, H = 120 * size(t), sd = t.id % 50 || 1;
      if (t.ign) { use('ignite'); m.b = Math.min(1, (m.b || 0) + dt * 5); const s = held(n, 14), beat = 1 - (n * 2 % 1); D.K.street.put(4, [x, y, 6], GROUND, 72 + 5 * beat, 72 + 5 * beat, sd + Math.floor(s / 5), .1 + (s % 5) * .07, { heat: 1.1 + .5 * beat, alpha: m.b });
        D.under(() => { behind([x, y, 60], 130, .45); for (const [i, X, w, h] of [[0, -20, 42, 150], [1, 24, 36, 120], [2, 2, 46, 105]]) { const f = (n * 1.7 + i / 3) % 1, g = Math.floor(n * 1.7 + i / 3); D.K.flame.put(1, [x + X, y + 6, 5], STAND, w * m.b, h * (.55 + .6 * out(f)) * m.b, sd + g * 3.7 + i, .08 + .85 * f * f, { heat: 1.2, y0: 0 }); } });
        for (let i = 0; i < 4; i++) { const f = (n * 1.1 + i / 4) % 1, a = i * 1.9 + Math.floor(n * 1.1 + i / 4) * 2.4; around(a, () => D.K.top.strip(4, [x + Math.cos(a) * 46, y + Math.sin(a) * 46, 10 + H * f], CARD, kite(0, 0, 1.4, 20 * (1 - f), 5 * (1 - f), .4), i % 2 ? D.C.LIT : D.C.CORE)); } } else m.b = 0;
      let left = tired.get(t); if (left != null) { if ((left -= dt) <= 0) tired.delete(t); else { tired.set(t, left); use('exhaust'); const w = Math.min(1, left / .3), gone = spell('exhaust').dur - left; if (gone > .3) {
        for (let j = 0; j < 3; j++) { const f = (n * .55 + j / 3) % 1, c = Math.floor(n * .55 + j / 3), h = mix(H + 20, 12, f), r = 52 + 26 * f, a = j * 2.1 + c * 1.7 - n * 2.2, go = () => D.K.flame.put(3 + .24 * Math.min(1, f * 5), [x, y, h], D.turned(GROUND, a), r, r, sd + c * 3.1 + j, clamp(f * 1.25 - .3, 0, 1), { heat: .8, alpha: w }); if (j === 1) go(); else D.under(go); }
        ring(x, y, 62, 0, 7 * w); } } }
    },
    clear() { tired.clear(); },
    off: ['lasting'] };
};
