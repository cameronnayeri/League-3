'use strict';
/* Servo: his model in the match, lenses, muzzle, every shot and impact, and W.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).servo = env => {
const { R, faceOf, RAD, state, unitOf, VX, pen, chest, PITCH } = env;

const SV = window.ServoRig, SA = window.ServoAnim, svLens = [], svBody = () => svBody.m || (svBody.m = R.model(SV.body())), svLensOf = (n, eye, sel = -1, st = null, spec = null) => { const k = (spec ? spec.join(',') : n + '|' + sel + '|' + st) + '|' + (eye ? 1 : 0); return svLens[k] || (svLens[k] = R.model(SV.lenses(n, eye, sel, st, spec))); };
const SVDOT = ['#ffffff', '#ff4fd8', '#4fff8a', '#ffe14f', '#4fc3ff', '#ff6a3d'].map(c => R.model({ bones: { root: [null, 0, 0, 0] }, colors: { a: c }, parts: [{ s: 'ball', r: 7, n: 8, rings: 4, c: 'a' }] }));
const aimAt = t => { const [x, y] = env.POS ? env.POS(t) : [t.x, t.y]; return [x, y, (t.z || 0) + (t.kind === 'champ' ? 95 : t.kind === 'building' ? 160 : 60)]; };
/* who he is fighting: your own Servo knows his order; anyone's Servo is fighting whatever his last shots went at, for a short while.
   Kept for effects: sa.tgt (now), sa.prev (the one before), sa.lockT (when he took this one), sa.lostT (when he last let one go) */
function svTake(sa, t) { if (t !== sa.tgt) { if (sa.tgt) sa.prev = sa.tgt; sa.tgt = t; sa.lockT = env.NOW; } sa.tgtT = env.NOW; }
function svTarget(u, sa) { const o = u.order, ot = o && (o.k === 'attack' || o.k === 'amove') && o.t, live = t => t && !t.dead && !t.gone && env.UNITS.has(t.id);
  if (live(ot)) { svTake(sa, ot); return ot; }
  if (live(sa.tgt) && env.NOW - sa.tgtT < SA.ANIM.hold && Math.hypot(sa.tgt.x - u.x, sa.tgt.y - u.y) < u.range + 500) return sa.tgt;
  if (sa.tgt) { sa.prev = sa.tgt; sa.lostT = env.NOW; } sa.tgt = null; return null; }
function stub(u, x, y, z, s, look, scale, items) {
  const w = u.sweep, lit = u.servoLit != null ? u.servoLit : u.em || 0, g = w && (w.at != null ? w.at : w.a0 + w.dir * Math.PI * 2 * Math.min(1, w.t / w.d)), dt = s.svT == null ? 0 : env.NOW - s.svT; s.svT = env.NOW;
  let face = s.face, pose, r, dbg = null;
  if (u.servoPose || !SA.ANIM.on) { const p = { ...SV.POSES[u.servoPose || (w ? 'e' : u.sen > 0 ? 'r' : 'idle')] }; if (w && !u.servoPose) p.yaw = (faceOf(Math.cos(g), Math.sin(g)) - s.face) / RAD; pose = SV.bones(p); r = SV.rig(p, x, y, z, s.face); if (s.sa) s.sa.reset = 1; }
  else { const sa = s.sa || (s.sa = SA.make(u.id)), t = svTarget(u, sa), E = u.eUp;
    /* E's wind up: its own clock from when it was first seen, so the unfold is smooth between the server's updates */
    if (E) { if (s.euT == null) s.euT = env.NOW - (E.t || 0); } else s.euT = null;
    const windE = E ? { g: faceOf(Math.cos(E.a0), Math.sin(E.a0)), k: Math.min(1, (env.NOW - s.euT) / (E.d || .2)) } : null, every = env.RATE && env.RATE(u) > 0 ? 1 / env.RATE(u) : null;
    const o = SA.step(sa, { x, y, z, face: s.face, tgt: t ? aimAt(t) : null, lit, sweep: w ? { g: faceOf(Math.cos(g), Math.sin(g)) } : null, windE, every, sen: u.sen || 0, t: env.NOW }, dt);
    face = o.hd; pose = o.bones; r = o.rig; dbg = o.dbg; }
  items.push({ ...look, model: svBody(), x, y, z, face, scale, ink: SV.INK, pose });
  s.rig = r; r.lit = lit; r.next = (u.emA || 0) % Math.max(1, lit); r.fired = s.sa && s.sa.fired || null; // for effects: where each lens is and where it points, and the last shot's lens before the kick
  const eye = !!(s.sa && s.sa.tgt && s.sa.tgt.team !== u.team && SA.ANIM.on && !u.servoPose); // the red optic: lit while his head tracks an enemy
  const L = svLensFx(u, s, r, lit);
  if (s.sa && !u.servoPose && SA.ANIM.on) svSpot(s, r, lit);
  svWCharge(u, s, r);
  items.push({ model: svLensOf(Math.max(0, Math.min(6, lit)), eye, L.sel, L.st, L.spec), x: r.ring[0], y: r.ring[1], z: r.ring[2], face: r.yaw, roll: r.pitch, scale: 1, pose: {} });
  if (SA.ANIM.debug) { const pts = [r.shoulder, r.elbow, r.wrist, r.muzzle, dbg && dbg.want, dbg && dbg.held]; pts.forEach((p, i) => p && items.push({ model: SVDOT[i], x: p[0], y: p[1], z: p[2], pose: {} })); } }
/* Servo fired (the event servoshot): kick his arm, and remember the lens it left from so the bolt starts there. Lasers are moved to it at once */
function svFire(u, e) { svLog('fire', e.ap, e.mode, e.emp ? 1 : 0); const s = state(u); s.spotT = env.NOW; const normal = e.mode === 'bolt' && !e.emp, tid = e.t && e.t.id != null ? e.t.id : e.t;
  const qShot = e.mode === 'bolt' && e.emp, n = Math.max(0, Math.min(6, e.used || 0)), R0 = s.rig && s.rig.ap && s.rig.ring ? s.rig : null; // Q's strong shot: every lens it used, where it is before the kick
  const qPend = f => { const L = n && R0 ? R0.ap.slice(0, n).map(a => [a.x, a.y, a.z]) : f ? [[f.x, f.y, f.z]] : [], C = R0 ? R0.ring.slice() : f ? [f.x, f.y, f.z] : [e.x, e.y, 112], d = R0 ? R0.dir.slice() : [e.dx || 1, e.dy || 0, 0];
    svPendQ.push({ by: u.id, t: env.NOW, L, C, n, spawn: { x: e.x, y: e.y } }); if (s.pv) s.pv.qf = { t: env.NOW, n }; s.qMuz = { t: env.NOW, n, L: n ? L : [], C, d }; svLog('qfire', n); };
  if (!s.sa || !SA.ANIM.on || u.servoPose) { if (qShot) qPend(null); if (normal) { s.fire = { i: e.ap || 0, t: env.NOW }; svPend.push({ by: u.id, tid, t: env.NOW, f: null, spawn: { x: e.x, y: e.y } }); } return; }
  const t = unitOf(e.t); if (t) svTake(s.sa, t); const f = SA.fire(s.sa, { ...e, laser: e.mode === 'laser' }, env.NOW); if (!f) return;
  if (qShot) qPend(f);
  if (normal) { s.fire = { i: f.i, t: env.NOW }; svPend.push({ by: u.id, tid, t: env.NOW, f: { x: f.x, y: f.y, z: f.z }, spawn: { x: e.x, y: e.y } }); } // this shot's own lens, before the kick
  if (e.mode === 'laser') { e.x = f.x; e.y = f.y; e.z = f.z; } }
/* W, Electric shot (stage 3D), drawing only: the charge (servowc), the release (servow), the shot in flight, the rupture, the victim's reaction and the ground field. Numbers in Vfx.SV.W */
const svWs = new Map(), svWPend = [], svWBursts = [], svWZaps = [], svWSeen = new Map();
const svH = n => { n = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
function svW(u, name) { const s = state(u), X = Vfx.SV.W; svLog(name);
  if (name === 'servowc') { s.wc = { t: env.NOW, d: Cast.LIST.servo.kit.wCharge[1], seed: (svH(Math.round(env.NOW * 9973) + u.id * 7) * 1e6) | 0 }; s.wcEnd = null; }
  else { if (s.wc) s.wcEnd = { t: env.NOW, k: 1, wc: s.wc }; s.wc = null; const r = s.rig;
    if (r && r.ring) { svWPend.push({ by: u.id, t: env.NOW, M: r.ring.slice() }); svWBursts.push({ t: env.NOW, P: r.ring.map((v, i) => v + r.dir[i] * 8), d: r.dir.slice(), size: X.relSize, life: X.relTime, seed: (svH(u.id * 31 + Math.round(env.NOW * 997)) * 97) % 97, arcs: X.relArcs, len: X.relArcLen, see: svSee(r.dir) }); } }
  if (!s.sa || !SA.ANIM.on || u.servoPose) return; if (name === 'servowc') SA.charge(s.sa, Cast.LIST.servo.kit.wCharge[1], env.NOW); else SA.release(s.sa, env.NOW); }
/* the charge: brief irregular arcs jump between the six lenses, more of them, faster and nearer the middle as it builds, highly charged in the last 70 ms.
   The lenses themselves are not touched, so the passive's look is exactly what it was when the charge ends. An interrupted charge lets the arm go and fades in 70 ms */
function svWCharge(u, s, r) { const X = Vfx.SV.W;
  if (s.wc && !u.cast && (env.NOW - s.wc.t < s.wc.d * .85 || env.NOW - s.wc.t > s.wc.d + .12)) { s.wcEnd = { t: env.NOW, k: Math.min(1, (env.NOW - s.wc.t) / s.wc.d), wc: s.wc }; s.wc = null; if (s.sa) SA.drop(s.sa, env.NOW); svLog('wcancel'); }
  const end = s.wcEnd && env.NOW - s.wcEnd.t < .07 ? s.wcEnd : null, C = s.wc || (end && end.wc); if (!C || !r || !r.ap) return;
  const fade = s.wc ? 1 : 1 - (env.NOW - end.t) / .07, el = env.NOW - C.t, k = s.wc ? Math.min(1, el / C.d) : end.k, see = svSee(r.dir), vis = (.15 + .85 * see) * fade, hot = k > 1 - X.hot / C.d;
  const n = Math.round(X.arcs[0] + (X.arcs[1] - X.arcs[0]) * k * k) + (hot ? 1 : 0), per = X.arcMin + (X.arcMax - X.arcMin) * k, br = (X.arcBright[0] + (X.arcBright[1] - X.arcBright[0]) * Math.pow(k, 2.2)) * vis;
  for (let i = 0; i < n; i++) { const P = per * (1 + .23 * i), q = (el + i * .37 * P) / P, cyc = Math.floor(q), ph = q - cyc; if (ph > X.arcOn) continue;
    const sd = C.seed + i * 131 + cyc * 7919, a = Math.floor(svH(sd) * 6), mid = svH(sd + 1) < .2 + .6 * k; let b = Math.floor(svH(sd + 2) * 5); if (b >= a) b++;
    const A = r.ap[a], B = mid ? { x: r.ring[0], y: r.ring[1], z: r.ring[2] } : r.ap[b]; if (!A || !B) continue; const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = Math.hypot(dx, dy, dz); if (L < 2) continue;
    VX.servo('arc', { pal: 'w', x: (A.x + B.x) / 2 + r.dir[0] * 2, y: (A.y + B.y) / 2 + r.dir[1] * 2, z: (A.z + B.z) / 2 + r.dir[2] * 2, dx, dy, dz, len: L + 3, wide: 16, stray: 2 + 1.6 * k, seed: (sd % 1000) / 10, time: el, bright: br * (1 - .4 * ph / X.arcOn) }); }
  const R = Math.hypot(r.ap[0].x - r.ring[0], r.ap[0].y - r.ring[1], r.ap[0].z - r.ring[2]) || 19, d = r.dir;
  VX.servo('halo', { pal: 'w', x: r.ring[0] + d[0] * 5, y: r.ring[1] + d[1] * 5, z: r.ring[2] + d[2] * 5, dx: d[0], dy: d[1], dz: d[2], ring: R, bright: (X.haloBright[0] + (X.haloBright[1] - X.haloBright[0]) * k * k) * vis, k: hot ? .3 * vis : 0 });
  svLights.push({ x: r.ring[0] + d[0] * 30, y: r.ring[1] + d[1] * 30, r: 55 + 35 * k, a: (.035 + .1 * k * k) * fade, c: '#9a6bff' }); }
/* in flight: on the real shot, its own clock. It leaves from the muzzle before the kick and eases onto the shot's line over the first stretch, never slower than half its speed, so it never stalls or runs back */
function svWBall(s, q, al) { const X = Vfx.SV.W, id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by, dx = s.dx ?? 1, dy = s.dy ?? 0; let o = svWs.get(id);
  if (!o) { const i = svWPend.findIndex(p => p.by === byId && env.NOW - p.t < .5), p = i >= 0 ? svWPend.splice(i, 1)[0] : null, P0 = [s.ox != null ? s.ox + dx * 40 : s.x, s.oy != null ? s.oy + dy * 40 : s.y];
    const M = p ? p.M : [P0[0], P0[1], X.z], off = [M[0] - P0[0], M[1] - P0[1], M[2] - X.z], lead = off[0] * dx + off[1] * dy;
    o = { P0, off, D: Math.max(X.blendMin, X.blend * Math.abs(lead)), t0: env.NOW, seed: (svH(typeof id === 'number' ? id : 7) * 997) % 50, prev: null, trav: 0, d: [dx, dy, 0] }; svWs.set(id, o); svLog('wball'); }
  const v = Cast.LIST.servo.kit.wFast[1], x = s.x + dx * v * TICK * al, y = s.y + dy * v * TICK * al, a = Math.max(0, (x - o.P0[0]) * dx + (y - o.P0[1]) * dy), f = a < o.D ? (1 - a / o.D) ** 2 : 0;
  const H = [x + o.off[0] * f, y + o.off[1] * f, X.z + o.off[2] * f];
  if (o.prev) { const m = [H[0] - o.prev[0], H[1] - o.prev[1], H[2] - o.prev[2]], l = Math.hypot(...m); if (l > .3) { o.d = m.map(w => w / l); o.trav += l; } } o.prev = H; o.seen = env.NOW;
  const t = env.NOW - o.t0, d = o.d, WL = X.wakeLen;
  VX.servo('wake', { pal: 'w', x: H[0] - d[0] * WL / 2, y: H[1] - d[1] * WL / 2, z: H[2] - d[2] * WL / 2, dx: d[0], dy: d[1], dz: d[2], len: WL, wide: X.wakeHalf * 3.2, stray: X.wakeHalf, trav: o.trav, seed: o.seed, time: t });
  VX.servo('ball', { pal: 'w', x: H[0], y: H[1], z: H[2], dx: d[0], dy: d[1], dz: d[2], len: X.size * 5.5, wide: X.size * 5.5, size: X.size, stray: X.coreR, seed: o.seed, time: t, bright: X.glow });
  svLights.push({ x: H[0], y: H[1], r: 62, a: .09, c: '#9a6bff' }); }
/* the champion W stopped on: the nearest enemy champion to the hit's spot. Short arcs crawl over its body while it flashes */
function svWHit(u, e) { let best = null, bd = 60; for (const v of env.UNITS.values()) if (v.kind === 'champ' && v.team !== u.team && !v.dead) { const d = Math.hypot(v.x - e.x, v.y - e.y); if (d < bd) { bd = d; best = v; } }
  if (best) svWZaps.push({ t: env.NOW, id: best.id, seed: (svH(best.id * 13 + Math.round(env.NOW * 977)) * 1e5) | 0 }); svLog('whit', best ? best.id : -1); return best; }
/* the field, on the street under everyone: exactly the rules' spot and size. A light violet fill, an edge whose brightness and thickness vary, short discharges along it
   and now and then partway across. A wave runs out to the edge when it appears; in its last 250 ms it flickers and dims, the edge still readable until it is gone */
function svField(z) { const X = Vfx.SV.W, t = z.t, left = z.d - z.t, r = z.r, key = Math.round(z.x) + ',' + Math.round(z.y), sd0 = (Math.round(z.x) * 73856093 ^ Math.round(z.y) * 19349663) | 0;
  if (!svWSeen.has(key)) { svWSeen.set(key, env.NOW); if (t < .15) svWBursts.push({ t: env.NOW - t, P: [z.x, z.y, 46], d: [1, 0, 0], size: X.rupSize, life: X.rupTime, seed: svH(sd0) * 97, rup: 1 }); svLog('wfield', Math.round(z.x), Math.round(z.y), r); }
  svWSeen.set(key, env.NOW);
  const e = left < X.endT ? Math.max(0, left / X.endT) : 1, flick = e < 1 ? (svH(Math.floor(t * 40) * 31 + sd0) < .2 + .7 * e ? 1 : .45) : 1, est = Math.min(1, t / X.wave), wave = 1 - (1 - est) ** 2;
  const A = (c, a) => c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0'), line = (P, c, w) => { for (let i = 0; i + 1 < P.length; i++) pen.line(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], c, w); };
  const halo0 = pen.halo; pen.halo = false; // light, not ink: no dark outline under these strokes
  pen.circ(z.x, z.y, r * 1.04, 56); pen.fill('#8f6bff', X.light * e * wave);
  pen.circ(z.x, z.y, r * wave, 64); pen.fill('#7a3cff', X.fill * (.55 + .45 * e) * flick);
  if (est >= 1) { pen.circ(z.x, z.y, r - 6, 72); pen.st(A('#9d63ff', X.band * e * flick), 12); }
  const rimA = (.45 + .55 * est) * flick * (.55 + .45 * e); pen.circ(z.x, z.y, r, 80); pen.st(A('#6f63ff', X.glowRim * rimA), 9);
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2 + .012, v = .5 + .5 * Math.sin(i * 2.3 + sd0 + t * 1.7) * Math.sin(i * .9 + t * 1.1 + sd0 * 2);
    pen.circ(z.x, z.y, r, 4, 0, a0, a1); pen.st(A('#d8b8ff', (X.rim[0] + (X.rim[1] - X.rim[0]) * v) * rimA), X.rimW[0] + (X.rimW[1] - X.rimW[0]) * v); }
  if (est < 1) { pen.circ(z.x, z.y, r * wave, 72); pen.st(A('#a066ff', .35 * (1 - est)), 14); pen.circ(z.x, z.y, r * wave, 72); pen.st(A('#f2e8ff', .9 * (1 - .6 * est)), 3.2); }
  if (est >= 1 && e > .3) {
    for (let i = 0; i < X.runs; i++) { const P = .5 + .17 * i, ph = svH(sd0 + i) * P, c = Math.floor((t + ph) / P), u = (t + ph - c * P) / X.runLife; if (u >= 1) continue;
      const sd = sd0 * 7 + i * 131 + c * 977, a = svH(sd) * Math.PI * 2, dir = svH(sd + 1) < .5 ? -1 : 1, a0 = a + dir * u * .5, pts = [];
      for (let k = 0; k <= 8; k++) { const ang = a0 + dir * .42 * k / 8, rr = r + (svH(sd + 3 + k + Math.floor(u * 4) * 17) - .5) * 9 * (k > 0 && k < 8 ? 1 : .3); pts.push([z.x + Math.cos(ang) * rr, z.y + Math.sin(ang) * rr]); }
      const g = (1 - u) * e; line(pts, A('#b06bff', .45 * g), 6); line(pts, A('#f6eeff', .95 * g), 1.8); }
    const P = X.crossEvery, c = Math.floor(t / P), u = (t - c * P - P * .4) / X.cross;
    if (u >= 0 && u < 1) { const sd = sd0 * 3 + c * 389, a = svH(sd) * Math.PI * 2, inn = .3 + .2 * svH(sd + 1), b = a + (svH(sd + 2) - .5) * .3, pts = [];
      for (let k = 0; k <= 6; k++) { const f = k / 6, rr = r * (1 - inn * f), ang = a + (b - a) * f, j = k && k < 6 ? (svH(sd + 5 + k) - .5) * 18 : 0; pts.push([z.x + Math.cos(ang) * rr - Math.sin(ang) * j, z.y + Math.sin(ang) * rr + Math.cos(ang) * j]); }
      const g = (1 - u) * e; line(pts, A('#b06bff', .4 * g), 5); line(pts, A('#f6eeff', .9 * g), 1.6); } }
  pen.halo = halo0; return true; }
/* the release, the rupture and the victim's arcs */
function svWAfter() { const X = Vfx.SV.W;
  for (let i = svWBursts.length - 1; i >= 0; i--) { const b = svWBursts[i], a = env.NOW - b.t; if (a > b.life) { svWBursts.splice(i, 1); continue; } const k = a / b.life, vis = b.see != null ? .3 + .7 * b.see : 1;
    VX.servo('burst', { pal: 'w', x: b.P[0], y: b.P[1], z: b.P[2], dx: b.d[0], dy: b.d[1], dz: b.d[2], len: b.size * 2.6, wide: b.size * 2.6, size: b.size, k, seed: b.seed, bright: vis });
    if (b.arcs) for (let j = 0; j < b.arcs; j++) { const h = svH(Math.round(b.seed * 100) + j * 17 + Math.floor(a / .04) * 3), ang = (h - .5) * 1.3, c = Math.cos(ang), sn = Math.sin(ang), d = [b.d[0] * c - b.d[1] * sn, b.d[0] * sn + b.d[1] * c, b.d[2] + (svH(j + 9) - .5) * .4], L = b.len * (.55 + .45 * svH(j * 5 + 1));
      VX.servo('arc', { pal: 'w', x: b.P[0] + d[0] * L / 2, y: b.P[1] + d[1] * L / 2, z: b.P[2] + d[2] * L / 2, dx: d[0], dy: d[1], dz: d[2], len: L, wide: 18, stray: 3.5, seed: h * 50, time: a, bright: 1.2 * (1 - k) * vis }); }
    svLights.push({ x: b.P[0], y: b.P[1], r: b.rup ? 125 : 80, a: (b.rup ? .17 : .12) * (1 - k), c: '#9a6bff' }); }
  for (let i = svWZaps.length - 1; i >= 0; i--) { const z = svWZaps[i], a = env.NOW - z.t; if (a > X.zapTime) { svWZaps.splice(i, 1); continue; } const v = env.UNITS.get(z.id); if (!v) continue;
    const [x, y] = env.POS ? env.POS(v) : [v.x, v.y], h = chest(v) + (v.z || 0), k = a / X.zapTime, cyc = Math.floor(a / .05), rr = (v.r || 30) * .8;
    for (let j = 0; j < X.zapArcs; j++) { const sd = z.seed + j * 37 + cyc * 101, a0 = svH(sd) * Math.PI * 2, a1 = a0 + (svH(sd + 3) - .5) * 2.2, A = [x + Math.cos(a0) * rr * .5, y + Math.sin(a0) * rr * .5, h * (.35 + .55 * svH(sd + 1))], B = [x + Math.cos(a1) * rr, y + Math.sin(a1) * rr, h * (.2 + .8 * svH(sd + 2))];
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz); if (L < 4) continue;
      VX.servo('arc', { pal: 'w', x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, z: (A[2] + B[2]) / 2, dx, dy, dz, len: L + 4, wide: 16, stray: 3, seed: (sd % 997) / 10, time: a, bright: 1.1 * (1 - k) }); } }
  for (const [id, o] of svWs) if (o.seen !== env.NOW) svWs.delete(id);
  for (let i = svWPend.length - 1; i >= 0; i--) if (env.NOW - svWPend[i].t > .5) svWPend.splice(i, 1);
  for (const [k, t] of svWSeen) if (env.NOW - t > 1) svWSeen.delete(k); }
/* ---------- Servo's basic attack (stage 3B): the lens, the muzzle flash, the slug, the impact and their light. Drawn by vfx.js (Vfx.SV holds the looks), timed on the effects clock ---------- */
const svPend = [], svSlugs = new Map(), svHits = [];
let svLights = [];
/* captures only: when each step of a shot shows, on the effects clock. Off unless a capture sets window.SVLOG */
const svLog = (...a) => { if (window.SVLOG) SVLOG.push([...a, +env.NOW.toFixed(4)]); };
/* the firing lens: warm while the attack winds up, hot as it fires, then dim and back. Only a normal attack: never in R or for Q's shot */
function svLensFx(u, s, r, lit) { const F = s.fire, X = Vfx.SV; let sel = -1, st = null;
  if (F) { const a = env.NOW - F.t, A = r.ap && r.ap[F.i % 6]; if (a < .035) st = 'hot'; else if (a < .09) st = 'dim'; else if (a < .14) st = 'mid'; else s.fire = null; if (st) sel = F.i % 6;
    /* the effects layer has no depth: a lens facing away from the camera would glow through the head, so its glint fades and the flash starts past the rim */
    if (A && a < X.muzzleTime) { const d = A.dir || r.dir, see = Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35)), push = 22 * (1 - see);
      VX.servo('muzzle', { x: A.x + d[0] * push, y: A.y + d[1] * push, z: A.z + d[2] * push, dx: d[0], dy: d[1], dz: d[2], k: a / X.muzzleTime, dot: see });
      if (see > 0) VX.servo('glint', { x: A.x + d[0] * 3, y: A.y + d[1] * 3, z: A.z + d[2] * 3, len: X.glint, wide: X.glint, bright: see * (1 - a / X.muzzleTime) });
      svLights.push({ x: A.x + d[0] * 30, y: A.y + d[1] * 30, r: 70, a: .13 * (1 - a / X.muzzleTime) }); } }
  const W = u.wind; if (W && W.d > 0 && !s.wl) { s.wl = 1; svLog('windup'); } if (!W) s.wl = 0; if (sel < 0 && W && W.d > 0 && !(u.sen > 0) && !u.ovArm) { const k = Math.min(1, Math.max(0, W.t / W.d)); sel = (u.emA || 0) % Math.max(1, lit); st = k < .5 ? 'warm' : 'hot'; }
  return { sel, st, spec: u.servoLit != null ? null : svPassive(u, s, r, lit, sel, st) }; }
/* ---------- stage 3C: the passive (each lens's state, the charge glow) and Q, Overload (armed lenses, the fan of rounds, one impact) ---------- */
const svSee = d => Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35)); // how much a direction faces the camera: the effects layer has no depth, so anything at the lenses fades as they turn away
/* every lens's state this picture. Lenses come online with a flash, go a little brighter at 4 and 5, surge together once on reaching 6, power down one by one when the emitters run out,
   and stay armed (near white) while Q waits. Q's lenses discharge together when the strong shot leaves; if Q runs out unused they power down together */
/* close range (stage 2B.2): while the head looks steeply down at a target, a small cyan pool where the barrel meets the street, like a lamp over its subject.
   Faint while tracking, brighter with emitters and for a moment after each shot. No cone and no line, only light on the ground */
function svSpot(s, r, lit) { const X = Vfx.SV, c = s.sa.close || 0, dz = -r.dir[2]; if (c < .02 || dz < .45 || !s.sa.tgt) return;
  const steep = Math.min(1, (dz - .45) / .45), k = c * steep * steep, t = Math.min(320, Math.max(0, r.ring[2] / dz)), x = r.ring[0] + r.dir[0] * t, y = r.ring[1] + r.dir[1] * t;
  const f = s.spotT != null ? Math.max(0, 1 - (env.NOW - s.spotT) / X.spotFire) : 0, a = k * (X.spotTrack + X.spotLit * lit / 6 + X.spotShot * f * f);
  if (a > .003) svLights.push({ x, y, r: X.spotR * (1 + .15 * f), a }); }
function svPassive(u, s, r, lit, sel, st) { const X = Vfx.SV, e = Math.max(0, Math.min(6, lit | 0)), armed = !!u.ovArm && !(u.sen > 0);
  const P = s.pv || (s.pv = { em: e, arm: false, on: Array(6).fill(-9), off: Array(6).fill(-9), full: -9, armT: -9, armN: 0, qf: null });
  if (e > P.em) { for (let i = P.em; i < e; i++) P.on[i] = env.NOW; if (e === 6) { P.full = env.NOW; svLog('full'); } }
  else if (e < P.em && !(armed && !P.arm)) { for (let i = e; i < P.em; i++) P.off[i] = env.NOW; svLog('decay', e); }
  if (armed && !P.arm) { P.armT = env.NOW; P.armN = Math.min(6, u.ovN || 0); svLog('armed', P.armN); }
  if (!armed && P.arm && !(P.qf && env.NOW - P.qf.t < .15)) { for (let i = 0; i < P.armN; i++) P.off[i] = env.NOW; svLog('disarmed'); }
  P.em = e; P.arm = armed;
  const base = e >= 6 ? 'on3' : e >= 4 ? 'on2' : 'on', spec = [];
  for (let i = 0; i < 6; i++) { let f;
    if (armed && i < P.armN) f = env.NOW - P.armT < .05 ? 'hot' : 'warm';
    else if (P.qf && i < P.qf.n && env.NOW - P.qf.t < .14) { const a = env.NOW - P.qf.t; f = a < .035 ? 'hot' : a < .08 ? 'mid' : 'dim'; }
    else if (i < e) { const a = env.NOW - P.on[i], b = env.NOW - P.full; f = a < .04 || b < .05 ? 'hot' : a < .11 || b < .14 ? 'warm' : base; }
    else { const a = env.NOW - P.off[i]; f = a < .05 ? 'mid' : a < .17 ? 'dim' : 'off'; }
    spec.push(i === sel && st ? st : f); }
  /* the glow: from 4 emitters, strongest at 6, with a very small electrical flutter at 6. One flare when 6 is reached. Q armed glows by how many it holds */
  let G = [0, 0, 0, 0, X.glow4, X.glow5, X.glow6][e]; if (e === 6) { const c = Math.floor(env.NOW * 1.3), h = Math.abs(Math.sin(c * 12.9898) * 43758.5) % 1; G *= 1 + X.flutter * (.6 * Math.sin(env.NOW * 31) + .4 * Math.sin(env.NOW * 73 + 1.3)) + (h < .5 && env.NOW * 1.3 - c < .06 ? X.tick : 0); }
  if (armed) G = Math.max(G, X.qArmGlow * (.35 + .11 * P.armN));
  const fl = env.NOW - P.full < X.flareTime ? 1 - (env.NOW - P.full) / X.flareTime : 0;
  if ((G > 0 || fl > 0) && r.ring && r.ap && r.ap[0]) { const d = r.dir, C = r.ring, see = svSee(d), R = Math.hypot(r.ap[0].x - C[0], r.ap[0].y - C[1], r.ap[0].z - C[2]) || 19;
    VX.servo('halo', { x: C[0] + d[0] * 5, y: C[1] + d[1] * 5, z: C[2] + d[2] * 5, dx: d[0], dy: d[1], dz: d[2], bright: G * (.42 + .58 * see), k: fl * fl * (.4 + .6 * see), ring: R });
    svLights.push({ x: C[0] + d[0] * 30, y: C[1] + d[1] * 30, r: 60 + 50 * Math.min(1, G + fl), a: .075 * G + .12 * fl }); } // light on the street around the muzzle: what shows the charge from behind
  /* Q's discharge: one small flash at every lens that took part, and one shared flash that grows with them */
  const M = s.qMuz; if (M && env.NOW - M.t < X.muzzleTime) { const a = (env.NOW - M.t) / X.muzzleTime, d = M.d, see = svSee(d), push = 22 * (1 - see);
    for (const L of M.L) VX.servo('muzzle', { x: L[0] + d[0] * push, y: L[1] + d[1] * push, z: L[2] + d[2] * push, dx: d[0], dy: d[1], dz: d[2], k: a, dot: see * .6, len: X.muzzleLen * .7, wide: X.muzzleWide * .55 });
    const g = 1 + X.qMuzzlePer * M.n; VX.servo('muzzle', { x: M.C[0] + d[0] * (push + 4), y: M.C[1] + d[1] * (push + 4), z: M.C[2] + d[2] * (push + 4), dx: d[0], dy: d[1], dz: d[2], k: a, dot: see, len: X.muzzleLen * g, wide: X.muzzleWide * g, bright: M.n ? .55 : .8 });
    svLights.push({ x: M.C[0] + d[0] * 40, y: M.C[1] + d[1] * 40, r: 80 + 12 * M.n, a: (.12 + .02 * M.n) * (1 - a) }); }
  return spec; }
/* Q's rounds. Each starts at its own lens (before the kick) and they fan out sideways, widest about 40 percent of the way, then close in on the point the shot lands.
   All of them are exactly as far along as the real shot, so they arrive together on its land event */
const svPendQ = [], svQs = new Map();
const svFan = k => k * Math.pow(1 - k, 1.5) / .18590; // 0 at both ends, 1 at 40 percent
function svQ(s, q, al) { const X = Vfx.SV, id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by; let o = svQs.get(id);
  if (!o) { const i = svPendQ.findIndex(p => p.by === byId && env.NOW - p.t < .4), p = i >= 0 ? svPendQ.splice(i, 1)[0] : null, sp = p ? p.spawn : { x: s.x, y: s.y };
    o = { L: p && p.L.length ? p.L : [[sp.x, sp.y, 112]], C: p ? p.C : [sp.x, sp.y, 112], n: p ? p.n : 0, sp, by: byId, k: 0 }; svQs.set(id, o); svLog('qslug', o.L.length); }
  const t = unitOf(s.f); if (!t) return; const [tx, ty] = env.POS ? env.POS(t) : [t.x, t.y], C = o.C, gx = tx - C[0], gy = ty - C[1], gd = Math.hypot(gx, gy) || 1, rr = (t.r || 30) * .5;
  let qx = q.x, qy = q.y; const rd = Math.hypot(tx - qx, ty - qy); if (!s.buf && al > 0 && s.v && rd > 1e-6) { const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr)); qx += (tx - qx) / rd * m; qy += (ty - qy) / rd * m; }
  const T = [tx - gx / gd * rr, ty - gy / gd * rr, chest(t) * X.aim], trav = Math.hypot(qx - o.sp.x, qy - o.sp.y), rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr), k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
  o.k = Math.max(o.k, k); const D = Math.hypot(T[0] - C[0], T[1] - C[1], T[2] - C[2]), n = o.L.length, W = Math.min(X.qFan * D, X.qFanMax) * (n > 1 ? 1 : X.qFanOne), side = [-gy / gd, gx / gd, 0];
  /* order the rounds by where their lens sits across the shot, so their paths never cross */
  if (!o.ord) o.ord = o.L.map((L, j) => [(L[0] - C[0]) * side[0] + (L[1] - C[1]) * side[1], j]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const at = (L, sj, kk) => { const f = svFan(kk) * W / 2, lift = f * X.qLift * (1 - sj * sj); return [L[0] + (T[0] - L[0]) * kk + side[0] * sj * f, L[1] + (T[1] - L[1]) * kk + side[1] * sj * f, L[2] + (T[2] - L[2]) * kk + lift]; };
  const heads = [], br = X.qBright / (1 + X.qDim * Math.max(0, n - 1)); let cx = 0, cy = 0;
  o.ord.forEach((j, rank) => { const L = o.L[j], sj = n > 1 ? -1 + 2 * rank / (n - 1) : (n === 1 && o.n ? .6 : 0), H = at(L, sj, o.k), B = at(L, sj, Math.max(0, o.k - .02)), Hn = at(L, sj, Math.min(1, o.k + .02));
    const d = v3n(Hn[0] - B[0], Hn[1] - B[1], Hn[2] - B[2]) || v3n(T[0] - L[0], T[1] - L[1], T[2] - L[2]) || [1, 0, 0], tr = o.k * Math.hypot(T[0] - L[0], T[1] - L[1], T[2] - L[2]);
    heads.push({ H, d, tr }); cx += H[0] / n; cy += H[1] / n;
    VX.servo('slug', { x: H[0], y: H[1], z: H[2], dx: d[0], dy: d[1], dz: d[2], trav: tr, half: o.n ? X.qHalf : X.qHalf * .85, core: X.qCore, tail: X.qTail, bright: o.n ? br : X.qZero, glow: o.n >= 4 ? X.qGlow : 1 }); });
  o.heads = heads; o.T = T; o.d = v3n(T[0] - C[0], T[1] - C[1], T[2] - C[2]) || [1, 0, 0]; o.q = { x: q.x, y: q.y }; o.seen = env.NOW; svLights.push({ x: cx, y: cy, r: 50 + 6 * n, a: .07 + .01 * n }); }
function svEndQ(u, e, hit) { svLog(hit ? 'qland' : 'qlost'); const X = Vfx.SV; let best = null, bd = 1e9; for (const [id, o] of svQs) if (o.by === u.id && o.q && !o.fade) { const d = Math.hypot(o.q.x - e.x, o.q.y - e.y); if (d < bd) { bd = d; best = [id, o]; } }
  if (!hit) { if (best) best[1].fade = env.NOW; return; }
  const t = unitOf(e.t), o = best && best[1], n = o ? o.n : (e.used || 0); if (best) svQs.delete(best[0]);
  const [tx, ty] = t ? (env.POS ? env.POS(t) : [t.x, t.y]) : [e.x, e.y], rr = ((t && t.r) || 30) * .5, from = o ? o.C : [u.x, u.y, 112];
  const hz = v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0], P = [tx - hz[0] * rr, ty - hz[1] * rr, (t && t.kind ? chest(t) : 110) * X.aim], d = (o && o.d) || v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || hz;
  const sc = 1 + X.qHitPer * n; svLog('qimpact', n); svHits.push({ P, d, t: env.NOW, sc, T: n ? X.qHitTime : X.hitTime, sh: svFrags(n ? Math.min(X.qFragMax, X.fragMin + 1 + Math.ceil(n * .6)) : 0, sc), q: n }); }
/* the slug: straight from its own lens to where the shot will land on the target, as far along as the real shot is. It never goes backwards and is never moved by the arm afterwards.
   Between the game's steps it is moved on by the share of a step already gone (al), so it glides at any frame rate. A shot from the server (s.buf) is already placed smoothly */
const TICK = 1 / 60; /* the game step, as in engine.js */
const v3n = (x, y, z) => { const l = Math.hypot(x, y, z); return l > 1e-6 ? [x / l, y / l, z / l] : null; };
function svSlug(s, q, al) { const id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by; let o = svSlugs.get(id);
  if (!o) { const i = svPend.findIndex(p => p.by === byId && env.NOW - p.t < .4), p = i >= 0 ? svPend.splice(i, 1)[0] : null, sp = p ? p.spawn : { x: s.x, y: s.y };
    o = { O: p && p.f ? [p.f.x, p.f.y, p.f.z] : [sp.x, sp.y, 112], sp, by: byId }; svSlugs.set(id, o); svLog('slug'); }
  const t = unitOf(s.f); if (!t) return; const [tx, ty] = env.POS ? env.POS(t) : [t.x, t.y], O = o.O, gx = tx - O[0], gy = ty - O[1], gd = Math.hypot(gx, gy) || 1, rr = (t.r || 30) * .5;
  let qx = q.x, qy = q.y; const rd = Math.hypot(tx - qx, ty - qy); if (!s.buf && al > 0 && s.v && rd > 1e-6) { const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr)); qx += (tx - qx) / rd * m; qy += (ty - qy) / rd * m; }
  const T = [tx - gx / gd * rr, ty - gy / gd * rr, chest(t) * Vfx.SV.aim], trav = Math.hypot(qx - o.sp.x, qy - o.sp.y), rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr), k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
  o.k = Math.max(o.k || 0, k); const H = [O[0] + (T[0] - O[0]) * o.k, O[1] + (T[1] - O[1]) * o.k, O[2] + (T[2] - O[2]) * o.k];
  /* the way it points: the straight line it is on right now, in 3D (down or up to the chest it aims at). If the target moved, that line turned with it */
  o.d = v3n(T[0] - O[0], T[1] - O[1], T[2] - O[2]) || o.d || [by ? by.fx : 1, by ? by.fy : 0, 0];
  o.head = H; o.T = T; o.q = { x: q.x, y: q.y }; o.seen = env.NOW; o.trav = Math.hypot(H[0] - O[0], H[1] - O[1], H[2] - O[2]);
  VX.servo('slug', { x: H[0], y: H[1], z: H[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav }); svLights.push({ x: H[0], y: H[1], r: 46, a: .08 }); }
/* it landed (servoland) or was lost (servolost). The impact is where the shot really meets the target now: its near side at the chest, along the slug's line */
function svEnd(u, e, hit) { svLog(hit ? 'land' : 'lost'); let best = null, bd = 1e9; for (const [id, o] of svSlugs) if (o.by === u.id && o.q && !o.fade) { const d = Math.hypot(o.q.x - e.x, o.q.y - e.y); if (d < bd) { bd = d; best = [id, o]; } }
  if (!hit) { if (best) best[1].fade = env.NOW; return; }
  const t = unitOf(e.t), o = best && best[1]; if (best) svSlugs.delete(best[0]);
  const [tx, ty] = t ? (env.POS ? env.POS(t) : [t.x, t.y]) : [e.x, e.y], rr = ((t && t.r) || 30) * .5, from = o ? o.O : [u.x, u.y, 112];
  let d = o && o.d; const hz = d ? d.slice() : v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0], f = Math.hypot(hz[0], hz[1]) || 1, hx = hz[0] / f, hy = hz[1] / f;
  const P = [tx - hx * rr, ty - hy * rr, (t && t.kind ? chest(t) : 110) * Vfx.SV.aim]; if (!d) d = v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || [hx, hy, 0];
  svLog('impact'); svHits.push({ P, d, t: env.NOW, sh: svFrags() }); }
/* the fragments of one impact: 3 to 5, thrown mostly sideways and back toward Servo, each its own size and speed */
function svFrags(want = 0, sc = 1) { const X = Vfx.SV, n = want || X.fragMin + Math.floor(Math.random() * (X.fragMax - X.fragMin + 1)), side = Math.random() < .5 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) { const s = (i % 2 ? -1 : 1) * side, a = s * (X.fragAngle[0] + Math.random() * (X.fragAngle[1] - X.fragAngle[0])) * RAD, big = i === 0 ? 1 : .65 + Math.random() * .35;
    out.push({ a, v: X.fragSpeed * (.7 + Math.random() * .6) * (1.15 - .3 * big) * Math.sqrt(sc), up: (Math.random() - .3) * 260, len: X.fragLen * big * sc, wide: X.fragWide * big * Math.sqrt(sc), at: X.fragStart + Math.random() * .012 }); } return out; }
/* every picture after the shots: impacts, fragments, slugs fading out, and nothing left behind */
function svAfter() { const X = Vfx.SV; svWAfter();
  for (const [id, o] of svSlugs) { if (o.seen === env.NOW) continue; if (o.fade != null && o.head) { const k = (env.NOW - o.fade) / .08; if (k < 1) { VX.servo('slug', { x: o.head[0], y: o.head[1], z: o.head[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav * (1 - k), k }); continue; } } if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svSlugs.delete(id); }
  for (let i = svPend.length - 1; i >= 0; i--) if (env.NOW - svPend[i].t > .4) svPend.splice(i, 1);
  for (const [id, o] of svQs) { if (o.seen === env.NOW) continue; if (o.fade != null && o.heads) { const k = (env.NOW - o.fade) / .08; if (k < 1) { for (const h of o.heads) VX.servo('slug', { x: h.H[0], y: h.H[1], z: h.H[2], dx: h.d[0], dy: h.d[1], dz: h.d[2], trav: h.tr * (1 - k), k, half: X.qHalf, core: X.qCore, tail: X.qTail, glow: o.n >= 4 ? X.qGlow : 1 }); continue; } } if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svQs.delete(id); }
  for (let i = svPendQ.length - 1; i >= 0; i--) if (env.NOW - svPendQ[i].t > .4) svPendQ.splice(i, 1);
  for (let i = svHits.length - 1; i >= 0; i--) { const h = svHits[i], HT = h.T || X.hitTime, a = env.NOW - h.t, d = h.d, at = a * X.hitTime / HT; if (a > HT) { svHits.splice(i, 1); continue; }
    VX.servo('hit', { x: h.P[0], y: h.P[1], z: h.P[2], dx: d[0], dy: d[1], dz: d[2], k: a / HT, seed: h.sh.length, scale: h.sc || 1 }); svLights.push({ x: h.P[0], y: h.P[1], r: 90 * (1 + .45 * ((h.sc || 1) - 1)), a: (.2 + .04 * (h.q || 0)) * Math.max(0, 1 - at / .09) });
    const hl = Math.hypot(d[0], d[1]) || 1, bx = -d[0] / hl, by = -d[1] / hl; /* back toward Servo, flat */
    for (const q of h.sh) { const t = at - q.at; if (t < 0) continue; const c = Math.cos(q.a), sn = Math.sin(q.a), vx = (bx * c - by * sn) * q.v, vy = (bx * sn + by * c) * q.v, go = (1 - Math.exp(-X.fragDrag * t)) / X.fragDrag, sh = 1 - Math.min(1, Math.max(0, (at - X.fragShrink) / (X.hitTime - X.fragShrink)));
      if (sh > 0) VX.servo('shard', { x: h.P[0] + vx * go, y: h.P[1] + vy * go, z: h.P[2] + q.up * go, dx: vx, dy: vy, dz: q.up * .3, k: 1 - sh, len: q.len * (.55 + .45 * sh), wide: q.wide * sh ** .5 }); } } }
/* the light they throw on the street, drawn with the ground marks (game.js) so people stand in front of it */
function svPools(p) { for (const l of svLights) for (const [f, a] of [[1, .3], [.62, .35], [.32, .4]]) { p.circ(l.x, l.y, l.r * f, 20); p.fill(l.c || '#55f5ff', l.a * a); } }

return { svField, svLog, stub, svWBall, svSlug, svQ, get svLights() { return svLights; }, set svLights(v) { svLights = v; }, svAfter, svPools, svWHit, svFire, svEndQ, svEnd, svW }; };
