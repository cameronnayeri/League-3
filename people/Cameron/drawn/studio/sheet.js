'use strict';
/* A water sheet, after clip 67 (Naruto Shippuden), the flood in Naruto 167 and the foam of clip 70.
   Water that is thrown flat pulls together into thick light ribs with a thin dark film between them. The film tears, the ribs stay as strings,
   the strings snap where they are thinnest and the knots are left as lumps.
   So everything here is ONE net: a sheet cut into cells of very different sizes. Cells inside are film first and holes later. Cells outside are
   open from the start: the bays in the torn edge. The ribs between two outside cells are the fingers. Nothing is stuck on, nothing is a round bite */
{
/* results of the last looks, so three tones on one spot cost one look */
const SZ = 1 << 17;
const at = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return mix(x, y, ramp(a, b, v)); };
/* time s: 0 the first bit, 3 full, 12 the end */
const REACH = [[0, .22], [1, .58], [2, .87], [3, 1], [6, 1.06], [12, 1.1]];
const WIDE = [[0, .34], [1, .66], [2, .9], [3, 1], [6, 1.05], [12, 1.07]];
const RIB = [[0, .5], [2, .9], [3, 1], [5, .92], [7, .85], [9, .66], [10.5, .42], [12, .08]];
const FINGER = [[0, .3], [1, .8], [2, 1], [4, 1.05], [7, .8], [9, .5], [12, .2]];

function sheet(p, g, { L, S, from, a, k, up, ahead }) {
  const wide0 = p.foot / 100, r0 = L * (.2 + wide0 * 1.6), rho = r0 + L * .55, span = clamp(1.2 * S / rho, .1, 1.5), half = span * rho, st = p.stretch / 100, X0 = L / st;
  /* local space: x along the throw (squeezed by st), y across. The sheet fans out by itself because y is an angle */
  const fat = f => mix(mix(.62, .95, wide0), 1.12, clamp(f * 1.25));
  const env = th => { const c = Math.cos(th), q = Math.sin(th); const f = .5 + .5 * Math.sign(c) * Math.abs(c) ** .8; return [X0 * f, half * Math.sign(q) * Math.abs(q) ** .85 * fat(f)]; };
  /* narrow at the hand, wide in front */
  
  const inside = (x, y, r) => { const u = (x / X0 - .5) * 2, v = y / half / fat(x / X0), m = Math.min(X0 / 2, half); return (1 - Math.hypot(u, v)) * m - r * .55; };
  const N = p.cells, Z = sizes(N, p.cellMix / 100, g), area = Math.sqrt(X0 * half * 2 * .6 / Z.reduce((s, z) => s + z * z, 0) / Math.PI) * 1.05, C = [], big = g() < .5 ? -1 : 1;
  Z.sort((x, y) => y - x).forEach((z, i) => { const r = area * z; let best = null; for (let t = 0; t < 60; t++) { const x = i ? g(0, X0) : X0 * g(.42, .56), y = i ? g(-half, half) : big * half * g(.1, .3); let q = Math.min(inside(x, y, r), 0) * 1.4; for (const c of C) q = Math.min(q, Math.hypot(c.x - x, c.y - y) - c.r - r); q += g(0, r * .15); if (!best || q > best.q) best = { x, y, q }; } C.push({ x: best.x, y: best.y, r, in: 1 }); });
  /* the cells outside, unevenly round the edge. Many small ones in front, a few wide ones behind */
  const M = p.fingers, W = []; let sum = 0; for (let i = 0; i < M; i++) { const w = i % 3 === 0 ? g(1.5, 2.3) : g(.5, 1.1); W.push(w); sum += w; }
  let th = g(0, TAU); const O = []; for (let i = 0; i < M; i++) { const w = W[i] / sum * TAU; let t = th + w / 2; th += w; t = ((t % TAU) + TAU) % TAU; if (t > Math.PI) t -= TAU; t = t - .42 * Math.sin(t) * p.front / 100; const [x, y] = env(t), [x1, y1] = env(t + .05), [x2, y2] = env(t - .05), l = Math.hypot(x1 - x2, y1 - y2) || 1, nx = (y1 - y2) / l, ny = -(x1 - x2) / l, arc = l / .1 * w, r = arc * .5 * g(.85, 1.1), bay = arc * p.bay / 100 * g(.15, .5) * (Math.cos(t) < -.3 ? 1.6 : 1); O.push({ x: x + nx * (r - bay), y: y + ny * (r - bay), r, t, nx, ny, e: g(-.5, .5) }); }
  const A = [...C, ...O], n0 = C.length;
  A.forEach((c, i) => { c.i = i; c.f = c.x / X0; c.sd = g(0, TAU); c.late = g(-.3, .5); });
  C.forEach((c, i) => { const f = clamp(c.f), way = p.from === 'behind' ? f : p.from === 'front' ? 1 - f : Math.min(1, Math.hypot(f * 2 - 1, c.y / half)); c.film = .9 + i * .06 + g(0, .8); c.dir = (p.from === 'front' ? 0 : p.from === 'behind' ? Math.PI : g(0, TAU)) + g(-.9, .9); c.tear = p.biteStart + way * p.sweep / 100 * 4 - (i ? 0 : .5) + g(-.3, .7); });
  /* no two strings are alike: thick ones stay, weak ones snap early, and the holes beside them become one */
  A.forEach(c => c.str = []); for (let i = 0; i < A.length; i++) for (let j = i; j < A.length; j++) { const out = i >= n0 && j >= n0, v = out ? g(.8, 1.15) : g() < .4 ? g(.35, .65) : g() < .5 ? g(.8, 1) : g(1.15, 1.5); A[i].str[j] = v; A[j].str[i] = v; }
  /* fingers: how long the rib between two neighbors outside runs on. One long, some medium, the rest short. Longer the way it is thrown */
  const FL = sizes(M, .05, g); for (let i = M - 1; i > 0; i--) { const j = Math.floor(g(0, i + 1)); [FL[i], FL[j]] = [FL[j], FL[i]]; }
  let bi = 0, bv = -9; for (let i = 0; i < M; i++) { const v = Math.cos(O[i].t) - Math.abs(g(0, .5)); if (v > bv) { bv = v; bi = i; } } const mi = FL.indexOf(Math.max(...FL)); [FL[bi], FL[mi]] = [FL[mi], FL[bi]];
  O.forEach((c, i) => { const q = O[(i + 1) % M], t = c.t + (((q.t - c.t) % TAU) + TAU) % TAU / 2; c.len = p.fingerLong * FL[i] * mix(.12, 1.15, (.5 + .5 * Math.cos(t)) ** 1.3); });
  const n1 = g(0, TAU), n2 = g(0, TAU), n3 = g(0, TAU), ca = Math.cos(a), sa = Math.sin(a), sagK = p.sag / 100, curl = p.curve / 100 * (ca < -.05 ? -1 : 1) * .9, sq = p.flat / 100;
  /* foam: the heaviest lump near the middle, small ones towards the ends and tucked in behind, never a row of equal ones */
  const longest = Math.max(...O.map(c => c.len), 2);
  const lumps = []; if (p.foam) { const n = p.foamLumps, H = sizes(n, .1, g); let y = -.97; const step = H.map((z, i) => (i % 3 === 1 ? 1.7 : .7) * g(.7, 1.3)), all = step.reduce((q, w) => q + w, 0), mid = g(-.35, .1); step.forEach((w, i) => { y += w / all * .97; const near = 1 - Math.min(1, Math.abs(y - mid) / (1.05 + Math.abs(mid))); lumps.push({ y, r: mix(.22, 1, near ** .8) * (.55 + .2 * w) * g(.85, 1.1), x: (i % 2 ? .1 : -.32) + g(-.15, .15), sd: g(1, 900), late: g(4.4, 5.4) + near * 2.6 + g(0, 1.4), k: g(-.7, .7) }); y += w / all * .97; }); }
  const beads = O.map(() => ({ r: g(.55, 1.25), fly: g(.35, 1.1), end: g(8.5, 11.6), side: g(-.2, .2), two: g() < .35 }));

  return s0 => {
    const s = s0 - from; if (s < 0 || s > 12.4) return null;
    const reach = at(REACH, s), wide = at(WIDE, s), fade = Math.max(0, s - 5), rib = p.rib * k * at(RIB, s), fing = at(FINGER, s), tired = Math.max(0, s - 4.5) * p.rib * k * .2, lumpy = .42 * ramp(5.5, 9, s), knot = p.rib * k * mix(.9, 1.25, ramp(6, 10, s)), sag = Math.min(.3, sagK * (.1 + .018 * s * s)) * L;
    const Q = A.map(c => { const m = c.in ? 1 : 1 + (1 - Math.min(1, s / 3)) * c.e * .5, w = Math.min(1, s / 3) * .5; return { x: c.x * reach * m + Math.sin(c.sd + s * .8) * c.r * .07 * w, y: c.y * wide * (c.in ? 1 : m) + Math.cos(c.sd * 2 + s * .7) * c.r * .07 * w, r: c.r * mix(.75, 1, Math.min(1, s / 3)), c }; });
    const near = Q.map((q, i) => { const E = []; Q.forEach((o, j) => { if (j === i) return; const dx = o.x - q.x, dy = o.y - q.y, D = Math.hypot(dx, dy) || 1; E.push({ j, nx: dx / D, ny: dy / D, m: (D * D + q.r * q.r - o.r * o.r) / (2 * D), out: !q.c.in && !o.c.in }); }); E.sort((u, v) => u.m - v.m); return E.slice(0, 8); });
    /* how far a cell is open: deep is about its middle */
    const deep = near.map(E => Math.max(6, Math.min(...E.slice(0, 4).map(e => Math.abs(e.m)))));
    /* a film tears from one end: the arc of a big circle runs through the cell, so the last of the film is a crescent at the far side */
    const film = Q.map((q, i) => q.c.in ? deep[i] * 1.15 * (1 - ramp(q.c.film, q.c.film + 1.8, s) ** .7) : 0);
    const tears = Q.map((q, i) => { if (!q.c.in) return null; const o = ramp(q.c.tear, q.c.tear + 2.8, s), R = deep[i] * 4, c = Math.cos(q.c.dir), z = Math.sin(q.c.dir); return { x: q.x + c * R, y: q.y + z * R, R: o >= 1 ? 1e4 : o <= 0 ? -1e4 : R + deep[i] * mix(-1.5, 2.1, o ** .8), shade: R + deep[i] * .25, sd: q.c.sd }; });
    const F = [0, 0, 0, 0, 0, 0, 0];  /* what the last look found: 0 cell, 1 distance to its strings, 3 how far along, 4 shade, 5 tear, 6 how far across */
    const spot = (px, py) => { const r = px * st + r0, an = py / rho; let u = Math.cos(an) * r - r0, v = Math.sin(an) * r; const far = Math.max(0, u) / L; v += curl * L * .32 * far * far * up; const dy = sag * far * far; u -= dy * sa * .2; v -= dy * ca; return [u * ca - v * sa + ahead * p.f[0], (u * sa + v * ca + ahead * p.f[1]) * sq]; };
    /* a box round the sheet on the screen. Far outside of it nothing has to be worked out */
    let bx0 = FAR, bx1 = -FAR, by0 = FAR, by1 = -FAR; for (let i = 0; i < 24; i++) { const [x, y] = env(i / 24 * TAU), c = spot(x * reach, y * wide); bx0 = Math.min(bx0, c[0]); bx1 = Math.max(bx1, c[0]); by0 = Math.min(by0, c[1]); by1 = Math.max(by1, c[1]); } const pad = longest * fing * 1.15 + p.rib * 2 + 8 + L * .5;
    const KX = new Float64Array(SZ).fill(NaN), KY = new Float64Array(SZ), KF = new Float64Array(SZ * 7);
    const look = (x, y) => { const at = (Math.imul(Math.round(x * 64), 0x9E3779B1) + Math.imul(Math.round(y * 64), 0x85EBCA6B) >>> 15) & SZ - 1, z = at * 7; if (KX[at] === x && KY[at] === y) { for (let i = 0; i < 7; i++) F[i] = KF[z + i]; return F[0]; } seek(x, y); KX[at] = x; KY[at] = y; for (let i = 0; i < 7; i++) KF[z + i] = F[i]; return F[0]; };
    const seek = (x, y) => { const off = Math.max(bx0 - x, x - bx1, by0 - y, y - by1) - pad; if (off > 0) { F[0] = n0; F[1] = 14 + off; F[3] = 0; F[4] = 0; F[5] = 1e4; F[6] = 0; return n0; }
      /* back from the screen into the sheet */
      y /= sq; x -= ahead * p.f[0]; y -= ahead * p.f[1]; let u = x * ca + y * sa, v = -x * sa + y * ca; const far = Math.max(0, u) / L; const dy = sag * far * far; u += dy * sa * .2; v += dy * ca;
      v -= curl * L * .32 * far * far * up; const X = u + r0, r = Math.hypot(X, v), ang = Math.atan2(v, X); let px = (r - r0) / st, py = ang * rho;
      px += Math.sin(py * .045 + n1 + s * .25) * 3.2 * k + Math.sin(py * .11 + n2) * 1.5 * k; py += Math.sin(px * .06 + n3 - s * .3) * 3.4 * k + Math.sin(px * .13 + n1) * 1.4 * k;
      /* fingers lean the way the water flies */ { const e = Math.max(0, Math.abs(py) / (half * wide) - .5); px -= e * e * half * p.leanF / 100 / st; }
      let b = 0, bd = 1e9; for (let i = 0; i < Q.length; i++) { const q = Q[i], dx = px - q.x, dz = py - q.y, d = dx * dx + dz * dz - q.r * q.r; if (d < bd) { bd = d; b = i; } }
      const q = Q[b], E = near[b], kk = Math.max(.12, r / rho), vary = 1 + .3 * Math.sin(px * .05 + py * .07 + n2) + .2 * Math.sin(px * .11 - py * .09 + n3) + lumpy * (Math.sin(px * .19 + py * .1 + n1) + Math.sin(py * .23 - px * .08 + n3)), f = clamp(px / X0), W = rib * vary * mix(.72, 1.18, f), T = tired * mix(1.3, .22, f) + (r < r0 * .5 && wide0 < .5 ? (r0 * .5 - r) * .8 : 0) + (px < -.12 * X0 ? (-.12 * X0 - px) * .5 : 0) + (s > 6 && px < .16 * X0 ? (.16 * X0 - px) * (s - 6) * .3 : 0);
      const ex = (px / X0 - .5 * reach) * 2 / reach, ey = py / half / wide / fat(px / X0), h = Math.hypot(ex, ey), out = h > .3 ? (1 - 1 / h) * Math.hypot((px - .5 * X0 * reach) * st, py * Math.min(1, kk)) : -9;
      /* every string has its own width, and where they meet they melt together the way water does */
      let m = 1e4; for (const e of E) {
        const sh = Math.hypot(e.nx / st, e.ny / kk), d = (e.m - (px - q.x) * e.nx - (py - q.y) * e.ny) / sh; if (d - W * 2 > m + knot * 2) continue; const u = q.c.str[e.j]; let w = W * u - T * (2.25 - 1.45 * u), kn = knot;
        if (e.out) { const i = q.c.i - n0, j = e.j - n0, z = (j - i + M) % M, len = z === 1 ? O[i].len : z === M - 1 ? O[j].len : 2, t = out / (len * fing + 1); kn = knot * 1.7;
          /* a finger: wide where it leaves the sheet, thin in the middle, a knob at the end */
          if (t > 0) { const lit = 1 - Math.min(1, t), b = (t - .88) / .13; w = w * (.42 + .83 * lit * lit + .42 * Math.exp(-b * b)) - Math.min(60, Math.max(0, t - 1) * (len * fing + 1) * .8) - (w < 0 ? 2 : 0) - (t > 1.12 ? 30 : 0); } else w *= 1.25; }
        m = smin(m, d - w, kn); }
      F[0] = b; F[1] = m; F[3] = px / X0; F[6] = py / half;
      { const q = tears[b]; F[5] = q ? Math.hypot(px - q.x, py - q.y) - q.R + Math.sin(px * .16 + py * .13 + q.sd) * 1.6 * k : 1e4; F[4] = q ? Math.hypot(px - q.x, py - q.y) - q.shade + Math.sin((px - py) * .12 + q.sd) * 2.4 * k : 0; } return b; };
    /* the paint: ribs everywhere, and in cells that are not open yet everything else too */
    const body = (x, y) => { const b = look(x, y), rib = F[1]; return Q[b].c.in ? Math.min(rib, Math.max(-F[5], -4)) : rib; };
    const lip = Math.max(1.6, p.rib * k * .38);
    const panel = wet => (x, y) => { const b = look(x, y); if (!Q[b].c.in) return 12 + Math.max(0, F[1]); const v = Math.max(film[b] - F[1], lip - F[5]); return wet ? Math.max(v + 1.5, -F[4] + film[b]) : v; };
    /* drops: at the end of the fingers first, later a bit further on, then they thin out */
    const D = []; if (s >= 1) O.forEach((c, i) => { const b = beads[i], q = O[(i + 1) % M]; if (i >= p.drops) return; const j = (i * 5 + 2) % M, cc = O[j], cq = O[(j + 1) % M], bb = beads[j]; const mx = (cc.x + cq.x) / 2, my = (cc.y + cq.y) / 2, ex = (mx / X0 - .5) * 2, ey = my / half, h = Math.hypot(ex, ey) || 1, bx = X0 * (.5 + .5 * ex / h), by = half * ey / h; if (cc.f < .1) return;
      const o = ramp(1, 6, s), dist = cc.len * (.95 + bb.fly * (.3 + 1.1 * o ** .6)), nx = ex / h, ny = ey / h, w = 1 - ramp(bb.end - 3, bb.end, s), R = p.dropSize * k * bb.r * w; if (R < .6) return;
      const P0 = spot(bx * reach + nx * dist / st, by * wide + ny * dist), P1 = spot(bx * reach + nx * (dist - R * mix(3.4, 1.2, o)) / st, by * wide + ny * (dist - R * mix(3.4, 1.2, o)));
      D.push(line([[P1[0], P1[1], R * .12], [mix(P1[0], P0[0], .55), mix(P1[1], P0[1], .55), R * .62], [P0[0], P0[1], R]])); if (bb.two && s < 8) { const P2 = spot(bx * reach + nx * dist * 1.35 / st, by * wide + ny * dist * 1.3 + bb.side * 30); D.push(line([[P2[0], P2[1], R * .5], [mix(P2[0], P0[0], .06), mix(P2[1], P0[1], .06), R * .4]])); } });
    /* foam: a heavy lumpy band on the front edge. Its lumps are round in front, and it is eaten from behind, so what stays are crescents */
    const eat = ramp(5, 11, s), foamAt = (wideF, seed) => { const B = lumps.map(q => { const v = q.y * half * wide * fat(1), h = Math.min(.98, Math.abs(q.y)), px = X0 * reach * (.5 + .5 * Math.sqrt(1 - h * h) ** .8) - wideF * .3 / st + q.x * wideF / st, c = spot(px, v), R = wideF * q.r * mix(.5, 1, Math.min(1, s / 3)) * (1 + .07 * Math.sin(q.sd + s * 1.1 + seed)), o = ramp(q.late, q.late + 5.5, s), dx = ca * R, dy = sa * R * sq, f = round(c[0], c[1], R, { s: 1.12, rot: a + Math.PI / 2, seed: q.sd + (seed ? 3 : 0), nicks: 4, deep: .24, uneven: .08 }), b = o ? round(c[0] - dx * mix(2.4, .1, o) + dy * q.k, c[1] - dy * mix(2.4, .1, o) - dx * q.k, R * mix(1.2, 1.3, o), { seed: q.sd + 5, nicks: 2, deep: .1 }) : 0; return b ? cut(f, b) : f; }); return melt(B, 5 * k); };
    return { body, film: panel(0), deep: panel(1), drops: D, foam: foamAt };
  };
}

Studio.add({
  key: 'sheet', name: 'Water sheet', view: [-215, -215, 215, 215], noGlow: 1, common: { angle: 20 },
  params: [
    { id: 'long', group: 'Force', name: 'How far it is thrown', min: 50, max: 260, step: 5, def: 135, unit: ' units', main: 1, rnd: [100, 170] },
    { id: 'spread', group: 'Force', name: 'Width', min: 20, max: 180, step: 2, def: 40, unit: ' units', main: 1, rnd: [48, 100] },
    { id: 'foot', group: 'Force', name: 'Width at the start', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 comes out of one point, 100 starts as a wide wall', rnd: [0, 60] },
    { id: 'curve', group: 'Force', name: 'Curls up', min: -100, max: 100, step: 5, def: 60, unit: '%', rnd: [-20, 80] },
    { id: 'sag', group: 'Force', name: 'Falls down', min: 0, max: 100, step: 5, def: 20, unit: '%', help: 'How much the water sinks before it is gone', rnd: [0, 40] },
    { id: 'fingers', group: 'Shape', name: 'Fingers at the edge', min: 5, max: 30, step: 1, def: 11, main: 1, rnd: [10, 20] },
    { id: 'fingerLong', group: 'Shape', name: 'Length of the fingers', min: 0, max: 140, step: 2, def: 52, unit: ' units', main: 1, rnd: [30, 80] },
    { id: 'front', group: 'Shape', name: 'Fingers mostly in front', min: 0, max: 100, step: 5, def: 80, unit: '%', rnd: [50, 100] },
    { id: 'leanF', group: 'Shape', name: 'Fingers lean forward', min: 0, max: 100, step: 5, def: 80, unit: '%', rnd: [50, 100] },
    { id: 'bay', group: 'Shape', name: 'Depth of the bays', min: 0, max: 100, step: 5, def: 45, unit: '%', help: 'How deep the edge is torn between two fingers', rnd: [20, 70] },
    { id: 'rib', group: 'Shape', name: 'Thickness of the strings', min: 2, max: 24, step: .5, def: 7, unit: ' units', main: 1, rnd: [5, 10] },
    { id: 'cells', group: 'Bites', name: 'Holes', min: 2, max: 24, step: 1, def: 8, main: 1, rnd: [6, 14] },
    { id: 'cellMix', group: 'Bites', name: 'All the same size', min: 0, max: 100, step: 5, def: 15, unit: '%', help: '0 is one big hole, some medium, the rest small', rnd: [0, 35] },
    { id: 'stretch', group: 'Bites', name: 'How long the holes are', min: 80, max: 320, step: 10, def: 210, unit: '%', rnd: [130, 220] },
    { id: 'biteStart', group: 'Bites', name: 'First hole tears', min: 2, max: 9, step: .5, def: 3.5, help: '3 is when it is full, 12 is the very end', rnd: [3, 5] },
    { id: 'sweep', group: 'Bites', name: 'Holes tear one after another', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [30, 90] },
    { id: 'from', group: 'Bites', name: 'Holes start', pick: [['behind', 'Behind'], ['middle', 'In the middle'], ['front', 'In front']], def: 'behind' },
    { id: 'sheets', group: 'Parts', name: 'Sheets', min: 1, max: 3, step: 1, def: 1, main: 1, help: 'One after another, the later ones behind the first' },
    { id: 'apart', group: 'Parts', name: 'Sheets fly apart', min: 0, max: 90, step: 5, def: 30, unit: '°', rnd: [15, 50] },
    { id: 'gap', group: 'Parts', name: 'Later sheets wait', min: 0, max: 5, step: .5, def: 2, unit: ' drawings', rnd: [1, 3] },
    { id: 'drops', group: 'Parts', name: 'Drops', min: 0, max: 24, step: 1, def: 7, main: 1, rnd: [4, 12] },
    { id: 'dropSize', group: 'Parts', name: 'Size of the drops', min: 1, max: 14, step: .5, def: 4, unit: ' units', rnd: [3, 6] },
    { id: 'foam', group: 'Parts', name: 'Foam on the front', min: 0, max: 100, step: 2, def: 0, unit: ' units', rnd: [0, 0] },
    { id: 'foamLumps', group: 'Parts', name: 'Lumps of foam', min: 3, max: 24, step: 1, def: 13, rnd: [9, 18] },
    { id: 'flat', group: 'Shape', name: 'Seen from above', min: 30, max: 100, step: 2, def: 100, unit: '%', help: '100 stands up to the camera, lower lies on the street', rnd: [60, 100] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 40, step: 1, def: 14, main: 1, rnd: [12, 24] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'light', group: 'Tones and color', name: 'Strings', color: 1, def: '#9fdcf3' },
    { id: 'mid', group: 'Tones and color', name: 'Thin water', color: 1, def: '#4f97da' },
    { id: 'dark', group: 'Tones and color', name: 'Deep water', color: 1, def: '#2f689f' },
    { id: 'foamCol', group: 'Tones and color', name: 'Foam', color: 1, def: '#eefaff' }
  ],
  presets: [
    { name: 'Small', set: { seed: 5 } },
    { name: 'Big', set: { long: 165, spread: 60, cells: 9, cellMix: 0, seed: 6, fingers: 14, fingerLong: 66, rib: 8.5, sheets: 3, drops: 13, dropSize: 5, grow: 4, n: 25 } },
    { name: 'Wave with foam', set: { long: 100, spread: 92, foot: 70, cells: 9, fingers: 12, fingerLong: 6, bay: 15, seed: 2, stretch: 240, rib: 6, foam: 34, drops: 9, curve: 0, sag: 0, grow: 4, n: 20, biteStart: 5 } },
    { name: 'Flood on the street', set: { long: 170, spread: 92, foot: 40, flat: 58, cells: 11, cellMix: 0, fingers: 16, fingerLong: 34, stretch: 180, rib: 8, curve: 0, sag: 0, drops: 4, n: 22, light: '#e6f6fb', mid: '#a9d6e6', tones: 2, seed: 3 } }
  ],
  make(p, g) {
    const last = p.n - 1, grow = Math.min(p.grow, last - 2), K = p.sheets, wait = p.gap * 3 / grow * .8, tail = (K - 1) * wait;
    const stage = d => d <= grow ? d * 3 / grow + (d ? 0 : .15) : 3 + (d - grow) * (8.4 + tail) / (last - grow);
    const side = g() < .5 ? -1 : 1, T = Array.from({ length: K }, (_, i) => sheet(p, dice(p.seed * 31 + i * 977 + 5), { L: p.long * [1, .82, .62][i], S: p.spread * [1, .72, .55][i], from: i * wait, a: p.a + (i ? side * (i % 2 ? 1 : -1) * p.apart * Math.PI / 180 * [0, 1, .8][i] : 0), k: [1, .9, .75][i], up: i % 2 ? -1 : 1, ahead: p.long * [0, .22, .34][i] }));
    const back = c => { const n = parseInt(c.slice(1), 16), m = parseInt(p.dark.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.round(mix(n >> b & 255, m >> b & 255, .34)).toString(16).padStart(2, '0')).join(''); };
    return { n: p.n, draw: d => { const s = stage(d), L = []; for (let i = K - 1; i >= 0; i--) { const e = T[i](s); if (!e) continue; const c = x => i ? back(x) : x, sl = d < 4 ? 18 : 9;
      L.push({ col: c(p.light), f: e.body, slack: sl }); if (p.tones > 1) L.push({ col: c(p.mid), f: e.film, slack: sl }); if (p.tones > 2) L.push({ col: p.dark, f: e.deep, slack: sl });
      if (p.foam && i === 0) { const F = e.foam(p.foam, 0), dx = p.f[0] * p.foam, dy = p.f[1] * p.foam * p.flat / 100, up = p.foam * .2; L.push({ col: p.dark, f: (x, y) => Math.max(F(x + dx * .42, y + dy * .42 + up), e.body(x, y)), slack: sl }, { col: p.light, f: F }, { col: p.foamCol, f: (x, y) => { const v = F(x, y); return v > 2 ? v : Math.max(v, F(x - dx * .16, y - dy * .16 - up) + 1); } }); }
      if (e.drops.length) L.push({ col: c(p.light), f: any(e.drops) }); }
      return L; } };
  }
});
}
