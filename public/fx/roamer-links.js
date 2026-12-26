'use strict';
/* Roamer's R in style 2: chains made of light, in the violet of his Q and E, out of dark cracks in the street (Cameron after the first round: more glow, less cartoony, not so big, closer to the clips). After seven clips Cameron picked on December 24:
     Fate/stay night, Chains of Heaven (a thin line of light shows the way, then the heavy links are there, one chain after the other), Kushina's chains in Naruto (a blade in front),
     Nanoha A's (they burst out of one spot, a big bend that jerks straight, then the body hangs between them) , Magia Record (flat pointed arms spread along the street) and Saint Seiya (a link cracks before it breaks).
   Drawn while the game runs, new 25 times a second, from the time alone. Rules, damage and timing are in champs.js, sounds in roamer.js.
     RoamerChains(D).start(e)   e: the event roamchain. It ends by itself, when the time is over or when the target gets free
   BIG says how thick each chain is (the length of one link, in units). The first one comes out of his suitcase, the others out of the street */
window.RoamerChains = D => {
  const { env, STAND, GROUND, UP, TAU, mix, clamp, dice } = D, DARK = '#140626', LINE = '#b88aff', GLOW = '#8f5cff', PALE = '#f3e8ff', DEEP = '#07020f', HAZE = '#1d0a3d', TALL = 190;
  const BIG = [80, 68, 57, 63, 53], PITCH = .66 /* from one link to the next, as a share of its length */;
  /* the four out of the street: which way (0 is toward him, seen on the screen), how far, how high they hold the body, when they start, and how far they bend on the way */
  const STREET = [[2.72, 235, .56, .05, 70], [-2.3, 205, .34, .1, -60], [1.35, 190, .66, .14, 55], [-1.05, 185, .45, .19, -45]], FLY = .1 /* seconds a chain from the street needs */;
  /* the bands round the body: how high, how far they lean, how large a link is, and the chain that brings them */
  const LOOPS = [[.64, .1, 30, 0], [.5, -.16, 28, 1], [.37, .2, 28, 2]];
  const spot = (C, b, x, y) => C.map((v, i) => v + b.u[i] * x + b.v[i] * y);
  const place = u => env.POS ? env.POS(u) : [u.x, u.y], step = t => Math.floor(t * 25 + 1e-6) / 25, leafy = f => Math.max(0, Math.sin(Math.PI * f)) ** .7;

  /* ---------- one link, seen from the front (a ring) or from its edge (a bar), 1 long ---------- */
  const RING = (() => { const P = [], n = 7; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = s > 0 ? -Math.PI / 2 + i / n * Math.PI : Math.PI / 2 + i / n * Math.PI; P.push([s * .23 + Math.cos(a) * .19, Math.sin(a) * .19, Math.cos(a), Math.sin(a)]); } P.push(P[0], P[1]); return P; })(), THICK = .09;
  /* half of a broken one, with straight stumps */
  const HALF = [[-.08, -.19, 0, -1], ...RING.slice(0, 8), [.06, .19, 0, 1]];
  const LIGHT = [-.5, .866]; // where the light comes from, on the screen
  /* a: its direction. hot: 0 at rest to 1 just struck, nearly white. part: a broken one, half a ring or a splinter of a bar. fat: how much of it is left. A tube of light: violet, with a pale core that lies a little toward the light */
  function link(K, C, b, x, y, a, s, bar, hot = 0, part = null, fat = 1) { if (s < 6) return; const c = Math.cos(a) * s, n = Math.sin(a) * s, A = K.air, body = hot > .6 ? PALE : hot > .25 ? LINE : GLOW, core = hot > .25 ? '#ffffff' : PALE, at = (u, v) => [x + c * u - n * v, y + n * u + c * v], lit = (u, v) => (c * u - n * v) / s * LIGHT[0] + (n * u + c * v) / s * LIGHT[1], up = lit(0, 1) > 0 ? 1 : -1;
    if (bar) { const B = part ? [[-.48, 0], [-.2, .07], [.1, .05], [.5, 0]] : [[-.5, .02], [-.45, .062], [-.36, THICK], [.36, THICK], [.45, .062], [.5, .02]], z = s * (part ? fat : 1); A.strip(4, C, b, B.map(([u, w], i) => [...at(u, part && i % 2 ? .03 : 0), w * z, w * z]), body, 1); A.strip(5, C, b, [[-.42, 0], [-.2, .034], [.14, .038], [.42, 0]].map(([u, w]) => [...at(u, up * .015), w * z, w * z]), core, 1); return; }
    const R = part ? HALF : RING, L = R.length - 1, end = i => part ? fat * Math.sin(Math.PI * (i + .35) / (L + .7)) ** .6 : 1;
    A.strip(2, C, b, R.map(([u, v], i) => { const w = THICK * s * end(i); return [...at(u, v), w, w]; }), body, 1);
    A.strip(3, C, b, R.map(([u, v, nu, nv], i) => { const k = (.014 + .026 * Math.max(0, lit(nu, nv))) * s * end(i); return [...at(u + nu * .012, v + nv * .012), k, k]; }), core, 1); }
  /* cracks run over a link, k from 0 to 1 */
  function cracks(K, C, b, x, y, a, s, k, seed) { const g = dice(seed); for (let j = 0; j < 4; j++) { const from = g(-.42, .42), h = a + (j % 2 ? 1 : -1) * g(1, 2), P = []; let px = x + Math.cos(a) * from * s, py = y + Math.sin(a) * from * s, w = a + g(0, TAU); const n = 4, far = s * g(.2, .36) * clamp(k * 1.6 - j * .15, 0, 1); for (let i = 0; i <= n; i++) { const q = s * .045 * (1 - i / n) * k; P.push([px, py, q, q]); w = h + (i % 2 ? .8 : -.8); px += Math.cos(w) * far / n * 1.6; py += Math.sin(w) * far / n * 1.6; } if (far > 2) K.air.strip(6, C, b, P, HAZE, 1); } }

  /* ---------- a chain along a line on the screen. P: points [x, y] from the body back to where it comes from. s0, s1: the size of a link at both ends. o: { from: how far along the first link lies, blade, hot(f), warn } gives back where the links are ---------- */
  function chain(K, C, b, P, s0, s1, o) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const far = L[L.length - 1], out = []; if (far < 4) return out; let j = 0;
    const at = d => { d = clamp(d, 0, far); while (j > 0 && L[j] > d) j--; while (j < L.length - 2 && L[j + 1] < d) j++; const f = (d - L[j]) / (L[j + 1] - L[j] || 1); return [mix(P[j][0], P[j + 1][0], f), mix(P[j][1], P[j + 1][1], f)]; };
    const halo = (w, al) => P.filter((_, i) => i % 3 === 0 || i === P.length - 1).map((p, i, l) => [p[0], p[1], mix(s0, s1, i / (l.length - 1)) * w * (o.blade && i < 2 ? .55 : 1), al * clamp(Math.min(i + 1.5, l.length - 1 - i) + .15, 0, 1)]), fade = o.fade ?? 1;
    K.air.soft(0, C, b, halo(.72, 1), HAZE, .95 * fade, 1); K.air.soft(1, C, b, halo(1.15, 1), GLOW, .38 * fade * (1 + (o.flash || 0)), 0);
    let d = o.from || 0; for (let i = o.first || 0; i < 40; i++) { const s = mix(s0, s1, clamp(d / far, 0, 1)), half = s * .5; if (d + half > far + s * .45) break; const p = at(d - half * .5), q = at(d + s * 1), a = Math.atan2(q[1] - p[1], q[0] - p[0]), m = at(d + half * .55), size = s * clamp((far - d) / (s * .4) + .35, 0, 1); link(K, C, b, m[0], m[1], a, size, i % 2, o.hot ? o.hot(d / far, d) : 0); out.push([m[0], m[1], a, size, i]); d += s * PITCH; }
    if (o.blade) { const p = at(0), q = at(s0 * .7), a = Math.atan2(p[1] - q[1], p[0] - q[0]), c = Math.cos(a), n = Math.sin(a), s = s0 * 1.15, at2 = u => [p[0] + c * u * s, p[1] + n * u * s]; K.air.strip(6, C, b, [[-.25, .02], [.1, .14], [.3, .1], [1.1, 0]].map(([u, w]) => [...at2(u), w * s, w * s]), LINE, 1); K.air.strip(7, C, b, [[-.1, 0], [.12, .06], [.35, .05], [1.05, 0]].map(([u, w]) => [...at2(u), w * s, w * s]), '#ffffff', 1); }
    return out; }

  /* pieces of links that fly off. Each one: half a ring that turns, falls and ends as a sliver */
  const burst = (q, list, x, y, push, t) => { for (const [lx, ly, a, s, i] of list) { const g = dice(i * 3.7 + s + q.seed + lx * .1), out = Math.atan2(ly - y, lx - x); for (const h of i % 3 ? [i % 2] : [0, 1]) { const v = push * g(.5, 1.25), w = out + g(-.7, .7); q.bits.push({ t, x: lx, y: ly, a, s: s * g(.85, 1.6), vx: Math.cos(w) * v, vy: Math.sin(w) * v + g(40, 190), spin: g(-9, 9), life: g(.34, .7), bar: g() < .8 ? 1 : 0, turn: h * Math.PI }); } } };
  const bits = (q, K, C, t) => { for (const p of q.bits) { const u = t - p.t, k = u / p.life; if (k < 0 || k >= 1) continue; const slow = (1 - Math.exp(-4 * u)) / 4; link(K, C, STAND, p.x + p.vx * slow, p.y + p.vy * slow - 330 * u * u, p.a + p.turn + p.spin * slow * 2, p.s * (1 - .3 * k), p.bar, u < .06 ? 1 : u < .14 ? .3 : 0, 1, 1.35 * (1 - k ** 2)); if (k < .7) { const O = spot(C, STAND, p.x + p.vx * slow, p.y + p.vy * slow - 330 * u * u); K.air.round(0, O, STAND, p.s * .7, GLOW, .4 * (1 - k), 1); } } };

  /* ---------- the whole hold ---------- */
  function start(e) { const T = e.t, U = e.u, all = e.d, fly = U.def && U.def.kit.rFly || .18, seed = env.NOW * 13 % 90 + 1, g0 = dice(seed); let over = -1, held = false, snaps = 0;
    const [tx, ty] = place(T), A0 = env.roamSpot(U, 'case'), [ux, uy] = place(U), hand = [A0[0] - ux, A0[1] - uy, A0[2]], face = Math.atan2((A0[1] - ty) * UP[1] + (A0[2] - 90) * UP[2], A0[0] - tx), flip = g0() < .5 ? -1 : 1;
    const L = [{ mine: true, high: .5, from: 0, fly, bend: 95 * flip, big: BIG[0], s: g0(0, 9) }, ...STREET.map(([w, r, high, from, bend], i) => { const a = face + w * flip + g0(-.12, .12), d = r * g0(.94, 1.08) * (Math.sin(a) > .2 ? 1 - .3 * Math.sin(a) : 1); return { hole: [Math.cos(a) * d, Math.sin(a) * d / UP[1]], high, from, fly: FLY + (from + FLY < fly ? fly - from - FLY : 0) * .5, bend: bend * flip, big: BIG[i + 1], s: g0(0, 9), early: [1, .72, .45, .2][[2, 3, 1, 0].indexOf(i)] }; })];
    /* a hole too high up or down the screen would be too far away on the street */
    for (const c of L) if (c.hole) { const l = Math.hypot(...c.hole); if (l > 235) c.hole = c.hole.map(v => v * 235 / l); }
    env.burstCase && env.burstCase(U, .3);
    D.play({ x: tx, y: ty }, all + .7, (q, t0) => { const K = D.kit(); if (!K) return; const [x, y] = place(T), t = step(t0), left = all - t, warn = (all - fly) * .42; q.bits ||= []; q.seed = seed;
      if (over < 0) { q.at = [x, y]; if (T.stun > 0) held = true; if (T.dead || t >= all || (held || t > fly + .5) && !(T.stun > 0)) over = t; }
      const [cx, cy] = q.at, gone = over < 0 ? 0 : clamp((t - over) / .3, 0, 1), to = d => [cx, cy - UP[2] * d, UP[1] * d] /* the same spot on the screen, but d nearer to the player: in front of the body, or behind it */, C = to(0), Cf = to(110), Cb = to(-45), flat = p => [p[0] - cx, (p[1] - cy) * UP[1] + p[2] * UP[2]];
      web(K, cx, cy, L, t, gone);
      const mid = flat([cx, cy, TALL * .48]);
      for (const c of L) { const u = t - c.from, k = clamp(u / c.fly, 0, 1), since = u - c.fly; if (u < 0) continue; let A; if (c.mine) { const [hx, hy] = place(U); if (over < 0 && c.broke == null) c.last = [hx + hand[0], hy + hand[1], hand[2]]; A = c.last || A0; } else A = [cx + c.hole[0], cy + c.hole[1], 4];
        /* it breaks: at the end all at once, or before that one after the other */
        if (c.broke == null && (over >= 0 || since > .2 && c.early && left < c.early * warn)) { c.broke = t; if (c.now) burst(q, over >= 0 ? c.now : c.now.slice(0, 4), mid[0], mid[1], over >= 0 ? 520 : 300, t); if (over < 0 && env.roamSnap) env.roamSnap({ x: (A[0] + cx) / 2, y: (A[1] + cy) / 2 }, snaps++); }
        const S = flat(A), O = S[1] < mid[1] + 30 ? Cf : Cb, way = Math.atan2(S[1] - mid[1], S[0] - mid[0]), E = [Math.cos(way) * 44, flat([cx, cy, TALL * c.high])[1] + Math.sin(way) * 34], dx = E[0] - S[0], dy = E[1] - S[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        /* first only a thin line of light that shows the way */
        if (u < c.fly * .55) { const f = clamp(u / c.fly * 2.4 + .45, 0, 1), w = 3.4; K.air.strip(1, O, STAND, [[0, 0], [.3, w], [.8, w * .8], [1, 0]].map(([h, v]) => [S[0] + dx * h * f, S[1] + dy * h * f, v, v]), PALE, 1); }
        /* then the chain: a big bend that jerks straight when it catches, shakes and is tight. Now and then it tugs */
        const p0 = u / .5 + c.s, tug = since > .3 && c.broke == null && dice(c.s + Math.floor(p0))() < .5 ? Math.exp(-(p0 % 1) * 5) * Math.min(1, (p0 % 1) * 9) : 0, bend = since < 0 ? c.bend * (1 - k * .35) : c.bend * .5 * Math.exp(-since * 13) * Math.cos(since * 42) + tug * 9 * Math.sin(u * 60);
        let a0 = 0, a1 = since < 0 ? .12 + .88 * k ** .8 : 1; const back = c.broke == null ? 0 : clamp((t - c.broke) / .16, 0, 1); if (back >= 1) { c.now = null; continue; } if (c.broke != null) a1 = .55 * (1 - back);
        const P = []; for (let i = 0; i <= 24; i++) { const f = a1 + (a0 - a1) * i / 24, m = Math.sin(Math.PI * f), wave = since < 0 ? Math.sin(f * 7 - u * 30) * 10 * m : Math.sin(f * 11 - u * 50) * 14 * m * Math.exp(-since * 11); P.push([S[0] + dx * f + nx * (bend * m + wave), S[1] + dy * f + ny * (bend * m + wave)]); }
        const near = c.big * (c.mine ? 1.06 : 1.12), wave = since * 1500, warm = since >= 0 ? Math.exp(-since * 14) : 0;
        c.now = chain(K, O, STAND, P, since < 0 ? c.big * 1.05 : c.big * .8, near, { from: since < 0 ? 0 : tug * 12, blade: since < 0, fade: 1 - back, flash: warm * 1.2, hot: (f, d) => since < 0 ? (f < .25 ? .3 : 0) : Math.max(warm > .35 && f < .5 ? .7 : 0, since < .3 && Math.abs(d - wave) < 60 ? .3 : 0, tug > .1 || Math.abs(d - (1 - (u * .9 + c.s) % 1.6) * len) < 34 ? .3 : 0) });
        /* the link that will break: cracks run over it, chips fall */
        if (c.early && c.broke == null && since > .2) { const z = 1 - (left - c.early * warn) / .36; if (z > 0 && c.now.length > 2) { const m = c.now[Math.floor(c.now.length / 2)]; cracks(K, O, STAND, m[0], m[1], m[2], m[3], clamp(z, 0, 1), c.s); chips(K, O, m, (z * .36), c.s); } } }
      /* wrapped round the body: the far half behind it, the near half in front */
      LOOPS.forEach(([h, lean, s, by], j) => { const c = L[by], u = t - c.from - c.fly + .04; if (u < 0) return; if (over >= 0) { if (q.loops && q.loops[j]) { burst(q, q.loops[j].filter((_, i) => i % 3 === 0), mid[0], mid[1], 560, t); q.loops[j] = null; } return; }
        const grow = clamp(u / .1, 0, 1), r = 44 * (1 + .5 * (1 - grow) ** 2 - .07 * Math.sin(clamp((u - .1) / .16, 0, 1) * Math.PI)) + .8 * Math.sin(u * 47 + j), n = Math.max(8, 2 * Math.round(TAU * r * .92 / (s * PITCH) / 2)), a0 = face + j * 2 + (1 - grow) * 1.4, dir = j % 2 ? -1 : 1, list = [];
        const at = a => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .95, TALL * h + Math.cos(a) * r * lean]; for (let i = 0; i < n; i++) { if (i / n > grow) break; const a = a0 + dir * i / n * TAU, front = Math.sin(a) < .12, O = front ? Cf : Cb, m = flat(at(a)), m1 = flat(at(a + .12)), m0 = flat(at(a - .12)), l = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) / (r * .24); /* shorter where it turns away */ const z = s * mix(.62, 1, clamp(l, 0, 1)); link(K, O, STAND, m[0], m[1], Math.atan2(m1[1] - m0[1], m1[0] - m0[0]), z, i % 2, u < .12 ? .7 : u < .2 ? .3 : 0); if (front) list.push([m[0], m[1], Math.atan2(m1[1] - m0[1], m1[0] - m0[0]), z, i + j * 20]); }
        (q.loops ||= [])[j] = list; });
      bits(q, K, Cf, t);
      const since = t - fly; env.light({ x: cx, y: cy, z: 90, r: 330, color: '#7a2bf5', power: over >= 0 ? .8 * (1 - gone) : since < 0 ? .3 : .22 + .6 * Math.exp(-since * 9) });
      if (over >= 0 && t - over > .55) return false; }); }
  /* small sharp chips that fall off a cracking link */
  function chips(K, C, [x, y, , s], u, seed) { const g = dice(seed + 4); for (let i = 0; i < 5; i++) { const w = u - i * .06, vx = g(-90, 90), a = g(0, TAU), z = s * g(.07, .15); if (w <= 0 || w > .3) { g(); continue; } const px = x + vx * w + g(-8, 8), py = y + 60 * w - 520 * w * w, c = Math.cos(a + w * 9), n = Math.sin(a + w * 9); K.air.strip(6, C, STAND, [[-1, 0], [-.2, .5], [1, 0]].map(([f, k]) => [px + c * f * z, py + n * f * z, k * z, k * z]), i % 2 ? GLOW : PALE, 1); } }

  /* ---------- the street: a dark star of cracks opens under the body, and one long thin crack with light in it runs to every spot a chain comes out of ---------- */
  function web(K, x, y, L, t, gone) { const C = [x, y, 5], B = K.low, open = clamp(t / .12, 0, 1) ** .6, thin = (1 - gone) ** .8; if (thin <= .02) return; const turn = L[1].s, glow = (O, r, al) => B.round(0, O, GROUND, r, GLOW, al * thin, 1);
    glow(C, 190 * open, .5);
    const arm = (ax, ay, w, k, side) => { const l = Math.hypot(ax, ay) || 1, ex = ax / l, ey = ay / l, far = l * k, P = [], Q = []; if (far < 12) return; for (let i = 0; i <= 14; i++) { const f = i / 14, d = far * f, s = Math.sin(Math.PI * f) * side * l * .1, h = w * (1 - f) ** 1.5 * (.75 + .25 * Math.sin(i * 2.3 + w)) * thin; P.push([ex * d - ey * s, ey * d + ex * s, h, h]); const z = 2.2 * leafy(clamp((f - .1) / .85, 0, 1)) * thin; Q.push([ex * d - ey * s, ey * d + ex * s, z, z]); } B.strip(1, C, GROUND, P, DARK, .9); B.strip(4, C, GROUND, Q, LINE, 1); };
    for (const c of L) { if (!c.hole) continue; const k = clamp((t + .04) / (c.from + .05), 0, 1) ** .7, shut = c.broke == null ? 1 : 1 - clamp((t - c.broke - .08) / .16, 0, 1); if (shut <= 0 && gone >= 1) continue; arm(c.hole[0], c.hole[1], 17, k * mix(.4, 1, shut), c.bend > 0 ? 1 : -1);
      /* where a chain comes out: a slit torn open toward the body, light on its rim */
      const r = c.big * .7 * clamp((t - c.from + .05) / .08, 0, 1) * shut * thin; if (r > 2) { const O = [x + c.hole[0], y + c.hole[1], 5], l = Math.hypot(...c.hole), ex = c.hole[0] / l, ey = c.hole[1] / l, S = (w, r) => [[-1, 0], [-.45, .2], [.1, .3], [.4, .17], [.8, 0]].map(([u, v]) => [ex * u * r, ey * u * r, v * r * w, v * r * w * .8]); glow(O, r * 2, .5); B.strip(2, O, GROUND, S(1.25, r * 1.08), GLOW, 1); B.strip(3, O, GROUND, S(1, r), DEEP, 1); } }
    /* short cracks between them, so it is a star and not a wheel */
    const g = dice(turn + 2); for (let i = 0; i < 5; i++) { const a = turn + i * 1.35 + g(-.35, .35), l = g(55, 130); arm(Math.cos(a) * l, Math.sin(a) * l, g(10, 20), clamp(t / .14, 0, 1) ** .7, i % 2 ? 1 : -1); } }
  return { start }; };
