'use strict';
/* A blood spurt, after Cameron's two blood GIFs, with Sarkisov's pacing.
   One pointed sliver, then a fan of torn streaks out of one point, full by the third drawing. Streaks are melted together, so round webs hang between pointed tips.
   Then paint is only taken away: long bites open between the streaks and one big one eats the wound. What stays was hidden inside from the start:
   strings with beads on them. They pull together, sag to the street (always down, whichever way it was thrown), snap at the necks and go out as drops */
{
const at = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return mix(x, y, ramp(a, b, v)); };
const pos = v => Math.max(0, v);
/* the same as stroke in the kit, with everything that does not change worked out before */
const brush = P => { const n = P.length - 1, A = new Float64Array(n * 7); for (let i = 0; i < n; i++) { const [x, y, r] = P[i], [X, Y, R] = P[i + 1]; A.set([x, y, r, X - x, Y - y, R - r, 1 / ((X - x) ** 2 + (Y - y) ** 2 || 1)], i * 7); }
  return (X, Y) => { let m = FAR; for (let i = 0; i < A.length; i += 7) { const dx = X - A[i], dy = Y - A[i + 1], vx = A[i + 3], vy = A[i + 4]; let t = (dx * vx + dy * vy) * A[i + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = A[i + 2] + A[i + 5] * t; if (r <= .3) continue; const a = dx - vx * t, b = dy - vy * t, d = Math.sqrt(a * a + b * b) - r; if (d < m) m = d; } return m; }; };
/* only the shapes near a square of 24 units are looked at there. L = lists of points [x, y, r], pad = how far a shape can matter */
const crowd = (L, pad) => { const F = L.map(P => { let a = FAR, b = -FAR, c = FAR, e = -FAR; for (const [x, y, r] of P) { const q = pos(r) + pad; a = Math.min(a, x - q); b = Math.max(b, x + q); c = Math.min(c, y - q); e = Math.max(e, y + q); } return { f: brush(P), a, b, c, e }; }), M = new Map(), C = 24;
  return (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C), k = i * 4096 + j; let l = M.get(k); if (!l) { l = F.filter(q => q.b > i * C && q.a < i * C + C && q.e > j * C && q.c < j * C + C).map(q => q.f); M.set(k, l); } return l; }; };
const some = L => { if (!L.length) return null; const at = crowd(L, 26); return (x, y) => { let m = 26; for (const f of at(x, y)) { const v = f(x, y); if (v < m) m = v; } return m; }; };
/* time s: 0 the sliver, 3 full, 14 gone */
const REACH = [[0, .42], [1, .8], [2, .97], [3, 1], [14, 1.05]];
const FAT = [[0, .4], [1, 1], [2, 1.05], [3, 1], [5, .92], [7, .82], [9, .7], [11, .5], [12.5, 0], [14, 0]];
const EAT = [[0, 0], [3, 0], [5, 1], [7, 2.4], [9, 4.4], [11, 7.5], [12.5, 14], [14, 40]];
const HOLE = [[0, 0], [1.6, 0], [2.4, .3], [3.4, .62], [5, .9], [8, 1.2], [14, 1.5]];

/* the layers ask for the same spots, so remember them */
const memo = f => { const N = 65536, X = new Float64Array(N).fill(NaN), Y = new Float64Array(N), V = new Float64Array(N); return (x, y) => { const h = (Math.imul(Math.round(x * 64), 73856093) ^ Math.imul(Math.round(y * 64), 19349663)) >>> 0 & N - 1; if (X[h] === x && Y[h] === y) return V[h]; X[h] = x; Y[h] = y; return V[h] = f(x, y); }; };

/* one spurt: everything that depends on chance is decided here, once */
function spurt(p, g, { a, L, W, n, bites, beads, fan }) {
  const S = sizes(n, p.mix / 100, g), half = p.spread * fan * Math.PI / 360, side = g() < .5 ? -1 : 1;
  /* the longest streak lies a bit off the middle, the others to both sides, at uneven distances */
  const Q = S.map((z, i) => { const k = i === 0 ? side * g(.05, .3) : (i % 2 ? -side : side) * (Math.ceil(i / 2) / Math.ceil((n - 1) / 2 || 1)) * g(.72, 1.08), th = a + k * half, l = L * mix(.36, 1.05, z) * g(.92, 1.1);
    return { z, th, l, k, w: W * mix(.4, 1, z ** .8), curl: g(-.12, .12) + k * .1, fat: g(.24, .42), late: i ? g(0, .8) : 0, steps: g(2.6, 4.4), phase: g(), side: g() < .5 ? -1 : 1, seed: g(1, 900) }; }).sort((x, y) => x.th - y.th);
  const top = Q.reduce((x, y) => x.l > y.l ? x : y);
  /* a place on a streak: t along it, v across, in units */
  const spot = (q, t, v = 0, r = 1) => { const c = Math.cos(q.th), e = Math.sin(q.th), x = q.l * t * r, y = q.l * q.curl * 4 * t * (1 - t) * .5 + q.l * q.curl * t * t + v; return [c * x - e * y, e * x + c * y]; };
  /* torn bits along the sides, pointing forward */
  const B = []; for (const q of Q) { const m = Math.round(p.torn / 100 * mix(1, 4, q.z)); for (let i = 0; i < m; i++) { const t = g(.34, .72), d = (i % 2 ? 1 : -1) * q.side, big = i === 0; B.push({ q, t, d, len: q.l * (big ? g(.3, .44) : g(.1, .2)), out: q.w * (big ? g(1.3, 2) : g(.8, 1.4)), w: q.w * (big ? g(.36, .5) : g(.18, .3)) }); } }
  /* bites lie between two streaks, long with the flow. They start at the open side and walk in towards the wound */
  const Z = sizes(bites, p.biteMix / 100, g), H = Z.map((z, i) => { const j = n > 1 ? Math.floor(g(0, n - 1)) : 0, A = Q[j], C = Q[Math.min(n - 1, j + 1)], th = n > 1 ? mix(A.th, C.th, g(.35, .65)) : A.th + g(-.2, .2), l = Math.min(A.l, C.l);
    /* every third one comes in over an outer side, the rest from the open gap between two streaks */
    const edge = i % 3 === 2 || n < 2, O = g() < .5 ? Q[0] : Q[n - 1], out = O === Q[0] && n > 1 ? -1 : n > 1 ? 1 : g() < .5 ? -1 : 1;
    const k = g(.35, .65), tt = g(.35, .75), way = edge ? o => spot(O, tt, out * mix(W * 1.6 + L * .1, W * .35, o)) : o => { const t = mix(1.05, i === 0 ? .5 : mix(.45, .8, tt), o), u = spot(A, t * l / A.l), v = spot(C, t * l / C.l); return [mix(u[0], v[0], k), mix(u[1], v[1], k)]; };
    return { th, way, r: L * .17 * mix(.3, 1, z) * p.biteSize / 100, late: i ? g(-.6, 2.4) : 0, s: g(1.25, 1.9), seed: g(1, 900), nicks: 2 }; });
  const wound = { r: L * .34, off: g(-.35, .35), seed: g(1, 900) };
  /* the strings: along a streak or across to the next one, with beads of very different sizes */
  const zb = sizes(beads, .1, g), K = zb.map((z, i) => { const j = i === 0 ? Q.indexOf(top) : i % n, q = Q[Math.max(0, j)], o = Q[clamp(j + (g() < .5 ? -1 : 1), 0, n - 1)], over = i % 3 === 1 && o !== q;
    const t1 = i === 0 ? .9 : g(.55, .95), t0 = t1 - g(.3, .42), A = spot(q, over ? t1 : t0), C = over ? spot(o, g(.4, .62)) : spot(q, t1), M = spot(q, over ? t0 + .1 : (t0 + t1) / 2, q.w * g(-.5, .5));
    const r = W * mix(.2, .5, z) * p.beadSize / 100, m = 2 + Math.floor(g(0, 2)), dots = Array.from({ length: m }, (_, e) => ({ t: clamp(e / (m - 1) + (e && e < m - 1 ? g(-.14, .14) : 0)), r: r * (e === i % m ? 1 : g(.3, .62)), drop: g(.7, 1.35) }));
    return { A, M, C, r, dots, z, snap: over ? .2 : .5, last: mix(10.2, 13.6, z), sway: g(-1, 1) }; });
  const F = Array.from({ length: Math.round(p.scraps / Math.max(1, p.pulses)) }, (_, i) => ({ th: a + g(-1.15, 1.15) * half, t: g(.62, 1.12), len: L * g(.04, .13), w: W * g(.07, .17), on: g(.6, 2), off: g(5, 9.5), drop: g(.5, 1.3) }));

  return s => {
    if (s < 0) return null;
    const less = at(EAT, s) * W / 34, fat = at(FAT, s), sag = p.drip / 100 * L * .4 * pos((s - 4) / 10) ** 1.7, fall = (P, k = 1) => [P[0], P[1] - sag * k];
    const parts = [], lights = [];
    if (fat > 0) {
      for (const q of Q) { const sq = s - q.late; if (s < .5 && q.z < .9) continue; const r = at(REACH, sq), base = ramp(4, 7, s) * .3;
        const w = t => { const e = t < q.fat ? mix(q === top ? .3 : .05, 1, Math.sin(pos(t) / q.fat * Math.PI / 2) ** 1.3) : pos((1 - t) / (1 - q.fat)) ** 1.15; const st = ((t * q.steps + q.phase) % 1 + 1) % 1; return q.w * e * fat * (1.12 - .42 * p.torn / 100 * (t > .16 && t < .93 ? st : .3)) - less - pos(base - t) * q.w * 2; };
        parts.push((along(20, u => { const t = q === top ? mix(-.13, 1, u) : u; return [...spot(q, t, 0, r), t < 0 ? pos(1 + t / .13) * W * .2 * fat - less : w(t)]; })));
        if (s >= 1 && s < 7 && (q === top || q.z > .62 && q.phase < .5)) lights.push((along(8, t => [...spot(q, q === top ? mix(q.fat, q.fat + .34, t) : mix(q.fat + .1, q.fat + .3, t), q.w * .5 * (Math.cos(q.th) >= 0 ? 1 : -1), r), q.w * .13 * Math.sin(Math.PI * t ** .6) ** 1.6 * fat - less * .3]))); }
      if (s >= .8) for (const b of B) { const r = at(REACH, s - b.q.late), k = ramp(.5, 2, s), A = spot(b.q, b.t, 0, r), C = spot(b.q, b.t + b.len / b.q.l * k, b.d * b.out, r); parts.push((leaf(A[0], A[1], C[0], C[1], b.w * fat - less * .8, { at: .15, foot: 1, curl: -b.d * .1 }))); }
    }
    const wide = p.web * W / 34, near = crowd(parts, 26 + wide); let body = (x, y) => { let m = 26 + wide; const k = wide * clamp((Math.hypot(x, y) / L - .12) * 3); for (const f of near(x, y)) m = smin(m, f(x, y), k); return m; };
    if (parts.length) { const O = [], h = v => at(HOLE, v);
      for (const b of H) { const o = h(s - b.late); if (o <= .05) continue; const c = b.way(ramp(1.6, 6, s - b.late)); O.push(round(c[0], c[1], b.r * o, { s: b.s, rot: b.th, seed: b.seed, nicks: 2, deep: .12 })); }
      const o = ramp(3, 8.5, s); if (o) O.push(round(Math.cos(a + wound.off) * L * mix(-.36, .06, o), Math.sin(a + wound.off) * L * mix(-.36, .06, o), wound.r * mix(.7, 1.1, o), { s: 1.1, rot: a, seed: wound.seed, nicks: 3, deep: .1 }));
      if (O.length) { const f = body; body = (x, y) => { let v = f(x, y); if (v < 6) { let c = FAR; for (const q of O) c = smin(c, q(x, y), 6); v = Math.max(v, -c); } return v; }; } }
    else body = null;
    /* strings and beads */
    const late = [];
    if (s >= 4) for (const k of K) { const e = ramp(k.last - 6, k.last, s), P = [], on = ramp(3, 6, s), bead = q => q.r * mix(.55, 1.08, on) * mix(1, .3, pos((e - .55) / .45)) * (e >= 1 ? 0 : 1), neck = k.r * mix(.5, -.75, ramp(0, k.snap, e));
      const way = (t, drop) => { const q = 1 - t; return fall([q * q * k.A[0] + 2 * q * t * k.M[0] + t * t * k.C[0], q * q * k.A[1] + 2 * q * t * k.M[1] + t * t * k.C[1]], drop); }, D = k.dots;
      for (let i = 0; i < D.length - 1; i++) { const u = D[i], v = D[i + 1]; for (let j = 0; j < 7; j++) { const t = j / 7, c = Math.abs(t * 2 - 1) ** 1.5; P.push([...way(mix(u.t, v.t, t), mix(u.drop, v.drop, t) + (1 - c) * .25), mix(neck, bead(t < .5 ? u : v), c)]); } }
      const z = D[D.length - 1]; P.push([...way(z.t, z.drop), bead(z)]); if (e < 1) late.push(P);
      for (const q of D) { const r = bead(q); if (r < 1) continue; const c = way(q.t, q.drop); if (r > 2.6 && s > 4) lights.push(([[c[0] - r * .38, c[1] + r * .1, r * .16], [c[0] - r * .12, c[1] + r * .46, r * .2]])); } }
    /* loose slivers, thrown further than the rest. They get shorter where they are */
    const fl = []; for (const q of F) { if (s < q.on || s > q.off) continue; const o = ramp(q.on + 1, q.off, s), t = q.t * at(REACH, s - q.on * .5), x = Math.cos(q.th) * L * t, y = Math.sin(q.th) * L * t - sag * q.drop, l = q.len * mix(1, .3, o), w = q.w * mix(1, .45, o); fl.push((leaf(x, y, x + Math.cos(q.th) * l, y + Math.sin(q.th) * l, w, { at: .6 }))); }
    return { f: [body, some(late), some(fl)].filter(Boolean), lights };
  };
}

Studio.add({
  key: 'spurt', name: 'Blood spurt', view: [-230, -230, 230, 230], noGlow: 1, common: { angle: 45 },
  params: [
    { id: 'length', group: 'Force', name: 'How far it goes', min: 40, max: 260, step: 5, def: 175, unit: ' units', main: 1, rnd: [110, 190] },
    { id: 'spread', group: 'Force', name: 'Width of the fan', min: 10, max: 200, step: 5, def: 85, unit: '°', main: 1, rnd: [50, 130] },
    { id: 'drip', group: 'Force', name: 'Drips down', min: 0, max: 200, step: 5, def: 100, unit: '%', main: 1, help: 'How far the last drops fall. Always to the street' },
    { id: 'lumps', group: 'Shape', name: 'Streaks', min: 1, max: 9, step: 1, def: 4, main: 1, rnd: [3, 6] },
    { id: 'mix', group: 'Shape', name: 'Streaks all the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 30], help: '0 is one long one and short ones' },
    { id: 'thick', group: 'Shape', name: 'Thickness', min: 6, max: 50, step: 1, def: 18, unit: ' units', main: 1, rnd: [13, 25] },
    { id: 'web', group: 'Shape', name: 'Webs between the streaks', min: 0, max: 60, step: 2, def: 16, unit: ' units', rnd: [8, 28] },
    { id: 'torn', group: 'Shape', name: 'Torn edges', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [30, 90] },
    { id: 'bites', group: 'Bites', name: 'Bites', min: 0, max: 10, step: 1, def: 5, main: 1, rnd: [3, 7] },
    { id: 'biteSize', group: 'Bites', name: 'Size of the bites', min: 20, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'biteMix', group: 'Bites', name: 'Bites all the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 30] },
    { id: 'beads', group: 'Hooks and scraps', name: 'Strings with beads', min: 0, max: 10, step: 1, def: 4, main: 1, rnd: [3, 7] },
    { id: 'beadSize', group: 'Hooks and scraps', name: 'Size of the beads', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Loose slivers', min: 0, max: 24, step: 1, def: 6, rnd: [3, 12] },
    { id: 'pulses', group: 'Parts', name: 'Spurts after each other', min: 1, max: 4, step: 1, def: 1, main: 1, rnd: [1, 2] },
    { id: 'gap', group: 'Parts', name: 'Time between spurts', min: 1, max: 10, step: 1, def: 5, unit: ' drawings', rnd: [3, 6] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 8, step: 1, def: 3, rnd: [2, 4] },
    { id: 'n', group: 'Timing', name: 'Drawings of one spurt', min: 8, max: 30, step: 1, def: 15, rnd: [12, 18] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: 0 },
    { id: 'dark', group: 'Tones and color', name: 'Shade', color: 1, def: '#6d0a14' },
    { id: 'mid', group: 'Tones and color', name: 'Blood', color: 1, def: '#c3121f' },
    { id: 'light', group: 'Tones and color', name: 'Wet light', color: 1, def: '#ff8a90' }
  ],
  presets: [
    { name: 'Small', set: {} },
    { name: 'Big', set: { length: 200, lumps: 5, thick: 20, web: 12, bites: 7, beads: 6, scraps: 14, pulses: 2, gap: 5, spread: 100 } },
    { name: 'Thin jet', set: { spread: 30, lumps: 3, thick: 13, length: 200, beads: 4, bites: 4 } },
    { name: 'All around', set: { spread: 195, lumps: 8, length: 150, thick: 13, web: 24, bites: 7, beads: 6, scraps: 12 } }
  ],
  make(p, g) {
    const m = p.pulses, side = g() < .5 ? -1 : 1, U = Array.from({ length: m }, (_, i) => { const k = i ? g(.72, .9) : 1; return spurt(p, g, { fan: i ? .55 : 1, a: p.a + (i ? side * (i % 2 ? 1 : -1) * p.spread * Math.PI / 180 * g(.3, .46) : 0), L: p.length * k, W: p.thick * (i ? .8 : 1), n: i ? Math.max(1, Math.round(p.lumps * .5)) : p.lumps, bites: i ? Math.ceil(p.bites * .6) : p.bites, beads: i ? Math.ceil(p.beads * .5) : p.beads }); });
    const last = p.n - 1, full = Math.min(p.grow, last - 3), time = d => d < 0 ? -1 : d <= full ? d / full * 3 : 3 + (d - full) / (last + 1 - full) * 10.8;
    return { n: p.n + (m - 1) * p.gap, draw: d => {
      const A = U.map((u, i) => u(time(d - i * p.gap))).filter(Boolean), one = memo(any(A.flatMap(q => q.f))), o = p.thick * .3, out = [{ col: p.tones > 1 ? p.dark : p.mid, f: one }];
      /* the shade is a rim below and to the right, wherever the blood was thrown to: light comes from the upper left */
      if (p.tones > 1) out.push({ col: p.mid, f: (x, y) => { const v = one(x, y); return v > 0 ? v + .8 : Math.max(v + .8, one(x + o * .45, y - o) + .4); } });
      if (p.tones > 2) { const li = some(A.flatMap(q => q.lights)); if (li) out.push({ col: p.light, f: (x, y) => { const v = li(x, y); return v > 2 ? v : Math.max(v, one(x, y) + 1.6); } }); }
      return out; } };
  }
});
}
