'use strict';
/* Servo: his model in the match, lenses, muzzle, every shot and impact, and W.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).servo = env => {
const { R, faceOf, RAD, state, unitOf, VX, pen, chest, PITCH } = env;

const SV = window.ServoRig, SA = window.ServoAnim, svLens = {}, svHead = () => ServoLook.get('head') === 'old' ? 'old' : 'new', svBody = () => ServoMetal.body(R, SV, svHead()), /* in the material, palette and head that are picked: servo-metal.js */ svLensOf = (n, eye, sel = -1, st = null, spec = null) => { const k = (spec ? spec.join(',') : n + '|' + sel + '|' + st) + '|' + (eye ? 1 : 0) + ServoMetal.key(); return svLens[k] || (svLens[k] = R.model(ServoMetal.glass(SV.lenses(n, eye, sel, st, spec)))); };
const SVDOT = ['#ffffff', '#ff4fd8', '#4fff8a', '#ffe14f', '#4fc3ff', '#ff6a3d'].map(c => R.model({ bones: { root: [null, 0, 0, 0] }, colors: { a: c }, parts: [{ s: 'ball', r: 7, n: 8, rings: 4, c: 'a' }] }));
const aimAt = t => { const [x, y] = env.POS ? env.POS(t) : [t.x, t.y]; return [x, y, (t.z || 0) + (t.kind === 'champ' ? 95 : t.kind === 'building' ? 160 : 60)]; };
/* who he is fighting: your own Servo knows his order; anyone's Servo is fighting whatever his last shots went at, for a short while.
   Kept for effects: sa.tgt (now), sa.prev (the one before), sa.lockT (when he took this one), sa.lostT (when he last let one go) */
function svTake(sa, t) { if (t !== sa.tgt) { if (sa.tgt) sa.prev = sa.tgt; sa.tgt = t; sa.lockT = env.NOW; } sa.tgtT = env.NOW; }
function svTarget(u, sa) { const o = u.order, ot = o && (o.k === 'attack' || o.k === 'amove') && o.t, live = t => t && !t.dead && !t.gone && env.UNITS.has(t.id);
  if (live(ot)) { svTake(sa, ot); return ot; }
  if (live(sa.tgt) && env.NOW - sa.tgtT < SA.ANIM.hold && Math.hypot(sa.tgt.x - u.x, sa.tgt.y - u.y) < u.range + 500) return sa.tgt;
  if (sa.tgt) { sa.prev = sa.tgt; sa.lostT = env.NOW; } sa.tgt = null; return null; }
function stub(u, x, y, z, s, look, scale, items) { svTarOf();  let act = null;
  const lit = u.servoLit != null ? u.servoLit : u.em || 0, dt = s.svT == null ? 0 : env.NOW - s.svT; s.svT = env.NOW;
  let face = s.face, pose, r, dbg = null;
  if (u.servoPose || !SA.ANIM.on) { const p = { ...SV.POSES[u.servoPose || (u.sen > 0 ? 'r' : 'idle')] }; pose = SV.bones(p); r = SV.rig(p, x, y, z, s.face); if (s.sa) s.sa.reset = 1; }
  else { const sa = s.sa || (s.sa = SA.make(u.id)), t = svTarget(u, sa);
    const every = env.RATE && env.RATE(u) > 0 ? 1 / env.RATE(u) : null;
    act = svDraws(u, s, x, y) || svSwings(u, s);
    const st = ServoRay.STUDY.on && u.key === 'servo' && u.id === ServoRay.STUDY.id ? studyOf(u, x, y) : null; s.study = st;
    const o = SA.step(sa, { act, x, y, z, face: s.face, tgt: st ? st.aim : t ? aimAt(t) : null, lit, every, sen: st ? 1 : u.sen || 0, t: env.NOW }, dt);
    face = o.hd; pose = o.bones; r = o.rig; dbg = o.dbg; }
  r = SA.leant(r, x, y, z, scale, look.squash, look.lean); const body = { ...look, model: svBody(), x, y, z, face, scale, ink: SV.INK, pose }; items.push(body); s.own = { body, ring: r.ring, dir: r.dir }; VX.by(s.own); // everything he makes from here to the end of stub is his: only his own metal hides it (Strips.SOLID)
  s.rig = r; r.hull = [x, y, face]; r.lit = lit; r.next = (u.emA || 0) % Math.max(1, lit); r.fired = s.sa && s.sa.fired || null; // for effects: where each lens is and where it points, and the last shot's lens before the kick
  const eye = !!(s.sa && s.sa.tgt && s.sa.tgt.team !== u.team && SA.ANIM.on && !u.servoPose); // the red optic: lit while his head tracks an enemy
  const L = svLensFx(u, s, r, lit);
  if (s.sa && !u.servoPose && SA.ANIM.on) svSpot(s, r, lit);
  svSmear(s, r, act); svLive(s, r, act, L);
  if (s.sa && SA.ANIM.on && !u.servoPose) svRBody(u, s, r, act, L, items, dt);
  if (s.study) svStudy(u, s, r, x, y);
  if (act && act.k === 'w') { svWLens(L, act); svLaser(u, s, r, act, dt); }
  VX.by(null);
  items.push({ model: svLensOf(Math.max(0, Math.min(6, lit)), eye, L.sel, L.st, L.spec), x: r.ring[0], y: r.ring[1], z: r.ring[2], face: r.yaw, roll: r.pitch, scale: scale * (r.grow || 1), squash: look.squash, lean: look.lean, pose: {} });
  if (SA.ANIM.debug) { const pts = [r.shoulder, r.elbow, r.wrist, r.muzzle, dbg && dbg.want, dbg && dbg.held]; pts.forEach((p, i) => p && items.push({ model: SVDOT[i], x: p[0], y: p[1], z: p[2], pose: {} })); } }
/* Servo fired (the event servoshot): kick his arm, and remember the lens it left from so the bolt starts there. Lasers are moved to it at once */
function svFire(u, e) { svLog('fire', e.ap, e.mode, e.emp ? 1 : 0); const s = state(u); s.spotT = env.NOW; const normal = e.mode === 'bolt' && !e.emp, tid = e.t && e.t.id != null ? e.t.id : e.t;
  const qShot = e.mode === 'bolt' && e.emp, n = Math.max(0, Math.min(6, e.used || 0)), R0 = s.rig && s.rig.ap && s.rig.ring ? s.rig : null; // Q's strong shot: every lens it used, where it is before the kick
  const qPend = f => { const L = n && R0 ? R0.ap.slice(0, n).map(a => [a.x, a.y, a.z]) : f ? [[f.x, f.y, f.z]] : [], C = R0 ? R0.ring.slice() : f ? [f.x, f.y, f.z] : [e.x, e.y, 112];
    svPendQ.push({ by: u.id, t: env.NOW, L, C, n, spawn: { x: e.x, y: e.y } }); if (s.pv) s.pv.qf = { t: env.NOW, n }; s.qMuz = { t: env.NOW, n }; svLog('qfire', n); };
  if (!s.sa || !SA.ANIM.on || u.servoPose) { if (qShot) qPend(null); if (normal) { s.fire = { i: e.ap || 0, t: env.NOW }; svPend.push({ by: u.id, tid, t: env.NOW, f: null, spawn: { x: e.x, y: e.y } }); } return; }
  const t = unitOf(e.t); if (t) svTake(s.sa, t); const f = SA.fire(s.sa, { ...e, laser: e.mode === 'laser', gain: Vfx.SV.R.recoil * (e.emp ? 1.25 : Vfx.SV.R.variant === 'B' && !svMoving(u) ? .75 : 1.35) }, env.NOW); if (!f) return;
  if (qShot) qPend(f);
  if (normal) { s.fire = { i: f.i, t: env.NOW }; svPend.push({ by: u.id, tid, t: env.NOW, f: { x: f.x, y: f.y, z: f.z }, spawn: { x: e.x, y: e.y } }); } // this shot's own lens, before the kick
  if (e.mode === 'laser') svRShot(u, s, e, t); }
/* ---------- W, Meltdown: the laser he draws over the street, and the tar it leaves. The rules own the strip (the zone servotar): where it starts, which way, how wide, how fast it runs and how old it is.
   Everything here is worked out from that, so the head, the laser, the melting and the damage are always at the same spot. Numbers in Vfx.SV.W, the tar's look in tar.js ---------- */
const svH = n => { n = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
let svTarFace = null; const svStrips = new WeakMap(), svBits = [], svGlows = [];
/* asked for as soon as a Servo is seen: its shader and the photos of the street are got ready in the background */
const svTarOf = () => svTarFace || (svTarFace = window.Tar && window.Ground ? Tar.shared(Ground.of(R)) : null);
const svAge = z => z.t + (env.AL || 0) * TICK, svOwn = (z, u) => (z.own && z.own.id != null ? z.own.id : z.own) === u.id;
/* a strip's shape on the street, worked out once. seed: from where it lies, so it keeps its outline for as long as it is there. stop: how far it got, if he was stopped */
function svStrip(z) { let g = svStrips.get(z); if (!g) { const dx = z.x - z.fx, dy = z.y - z.fy, h = Math.hypot(dx, dy) || 1; svStrips.set(z, g = { dx: dx / h, dy: dy / h, len: 2 * h, stop: 1e5, seed: 1 + Math.floor(svH(Math.round(z.fx) * 7919 + Math.round(z.fy) * 104729) * 96), fall: null }); } return g; }
const svFront = z => { const g = svStrip(z); return Math.min(g.len, g.stop, svAge(z) * z.v); };
/* the strip his laser is drawing right now, or nothing */
function svLasing(u) { if (env.ZONES) for (const z of env.ZONES) if (z.k === 'servotar' && !z.done && svOwn(z, u)) { const g = svStrip(z); if (svAge(z) * z.v < Math.min(g.len, g.stop)) return z; } return null; }
function svTar(z) { const f = svTarOf(); if (!f) return; const g = svStrip(z), a = svAge(z), c = g.fall;
  f.strip({ x: z.fx, y: z.fy, dx: g.dx, dy: g.dy, len: g.len, wide: z.half * 2, age: a, seed: g.seed, speed: z.v, left: Math.max(0, z.d - a), stop: g.stop, cut: svCut() ? 1 : 0, ...(c ? { cx: c.x, cy: c.y, ca: a - c.t } : null) }); }
/* what he is doing with the arm, for ServoAnim.step: c, where the laser meets the street. While it winds up that is where it will touch down */
function svDraws(u, s, x, y) { const up = u.wUp, z = up ? null : svLasing(u), on = !!(up || z); if (on && !s.wOn) s.wId = (s.wId || 0) + 1;
  if (s.wOn && !on && s.wZ) { if (s.sa) SA.release(s.sa, env.NOW); svGlows.push({ t: env.NOW, life: Vfx.SV.W.after + .12, x: s.wC[0], y: s.wC[1], z: 40, r: svCut() ? 220 : 300, c: '#ff6a1c', p: svCut() ? 1 : 1.6 }); svLog('wend'); } // it shuts off at once: a kick, and the last of its light
  s.wOn = on; s.wZ = z; if (!on) return null; const id = 'w' + s.wId;
  if (up) { const dx = up.x - x, dy = up.y - y, h = Math.hypot(dx, dy) || 1, near = Cast.LIST.servo.look.near; const f = 1 / Math.max(.1, up.d), A = SA.ANIM; return { k: 'w', id, hz: { yaw: 1.15 * f, sh: A.wSh * f, el: A.wEl * f, wr: 1.5 * f, up: f, fo: f }, out: { yaw: 3.4, sh: 3, el: 3.6, wr: 4.2, up: 4, fo: 4 }, c: s.wC = [x + dx / h * near, y + dy / h * near, 0], fire: 0, t: 0, up: Math.min(1, (up.t + (env.AL || 0) * TICK) / up.d) }; }
  const g = svStrip(z), f = svFront(z); return { k: 'w', id, hz: 1.15 / .15, c: s.wC = [z.fx + g.dx * f, z.fy + g.dy * f, 0], fire: 1, t: svAge(z), up: 1, z }; }
/* the lenses charge one after the other, then all burn */
const svCut = () => ServoLook.get('laser') !== 'old'; // the cutting laser, or the beam before it
const svWLens = (L, act) => { const k = act.up; L.sel = -1; L.spec = [0, 1, 2, 3, 4, 5].map(i => act.fire || k > .85 ? 'w3' : k > .3 + i * .08 ? 'w2' : 'w1'); };
/* under a house, or outside the map */
const svBuried = (x, y) => { const n = env.NAV; if (!n) return false; const i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H || !(n.clr[j * n.W + i] > 0); };
/* the laser itself, from the lenses to the street */
function svLaser(u, s, r, act, dt) { const M = r.ring, d = r.dir, C = act.c, see = svSee(d);
  if (!act.fire) { const k = act.up * act.up, n = svCut(); VX.servo('halo', { x: M[0] + d[0] * 5, y: M[1] + d[1] * 5, z: M[2] + d[2] * 5, dx: d[0], dy: d[1], dz: d[2], bright: k * (.4 + .6 * see) * (n ? .3 : 1), k: k * k * (n ? .07 : .35), pal: 'w' });
    if (n) svMouth(M, d, .35 * k); else env.light({ x: M[0], y: M[1], z: M[2], r: 210, color: '#ff9a3c', power: 1.7 * k }); return; }
  /* it goes through houses: seen up to the wall it burns into, and again on the street behind it */
  let E = [C[0], C[1], C[2] + 4], wall = false; const inside = svBuried(C[0], C[1]); for (let i = 1; i < 40; i++) { const k = i / 40, x = M[0] + (C[0] - M[0]) * k, y = M[1] + (C[1] - M[1]) * k; if (svBuried(x, y)) { E = [x, y, M[2] + (4 - M[2]) * k]; wall = true; break; } }
  (svCut() ? svCutLaser : svHotLaser)(u, s, r, act, dt, E, wall, inside); }
/* its light on his own metal: in front of the lenses and short, so only what is near them turns warm and the housing keeps its colours */
const svMouth = (M, d, p) => env.light({ x: M[0] + d[0] * 30, y: M[1] + d[1] * 30, z: M[2] + d[2] * 30, r: 115, color: '#ff8f38', power: .8 * p * Vfx.SV.W.power });
/* the cutting laser (fx/servo-heat.js): a filament, its glow in the mouth, the point where it bites, and the light of that on the street. What it throws up is svSparks, the hot seam is the tar's */
function svCutLaser(u, s, r, act, dt, E, wall, inside) { const X = Vfx.SV.W, H = window.ServoHeat, M = r.ring, d = r.dir, C = act.c, g = svStrip(act.z), t = act.t, D = [E[0] - M[0], E[1] - M[1], E[2] - M[2]], L = Math.hypot(...D) || 1, ig = Math.max(0, 1 - t / X.igniteT), P = X.power, fl = .94 + .06 * Math.sin(t * 131), nums = { uT: t, uSeed: 1 + g.seed % 40, uStart: ig, uPower: P };
  VX.drawing(H.cut, M, M.map((v, i) => v + D[i] / L * H.LONG), 'n', H.cutSheet, { ...nums, uL: L }, .22);
  const spot = (x, y, z) => { svBy(s); /* it lies on the street: only what of him really stands in front of it hides it */ VX.drawing(H.spot, [x - g.dx * H.HALF, y - g.dy * H.HALF, z], [x + g.dx * H.HALF, y + g.dy * H.HALF, z], 's', H.spotSheet, nums, .22); VX.by(s.own); };
  svMouth(M, d, fl); if (wall || inside) { spot(E[0], E[1], E[2]); env.light({ x: E[0], y: E[1], z: E[2], r: 180, color: '#ff7a20', power: .5 * P }); } if (inside) return; spot(C[0], C[1], 7);
  s.wVa = (s.wVa || 0) + dt * X.vapour; while (s.wVa >= 1) { s.wVa--; const h = k => svH(g.seed * 53 + Math.floor(t * 60) * 7 + k) - .5; env.puff(env.SMOKE, C[0] - g.dx * 40 + h(1) * 50, C[1] - g.dy * 40 + h(2) * 50, 14, { vx: h(3) * 40, vy: h(4) * 40, vz: 90 + h(5) * 40, a: .3, b: 1, life: .5 }); }
  const [lr, lp] = X.cutLight; env.light({ x: C[0], y: C[1], z: 40, r: lr * (1 + .25 * ig), color: '#ff9c34', power: lp * fl * (1 + .5 * ig) * P }); }
/* molten sparks and hot fragments. Every one is worked out from the cast alone: when the laser passed, its own dice, and how long ago. So nothing is kept, everybody sees the same ones, and pause, slow motion and going back in time just work.
   One loose fan, up and the way it cuts, nearly as fast as the laser runs: thrown back they would be left behind in a single picture and belong to nothing. They fall, some bounce once, and cool from white to orange to dull red to dark. Real triangles in the scene: people stand in front of them */
function svSparks(z) { const X = Vfx.SV.W, g = svStrip(z), age = svAge(z), far = Math.min(g.len, g.stop), end = far / z.v; if (age > end + .8) return; const N = Math.floor(end * X.sparkN), V = [0, -Math.cos(PITCH), Math.sin(PITCH)];
  for (let i = -7; i < N + 5; i++) { const t0 = i < 0 ? 0 : i < N ? i / X.sparkN : end, a = age - t0; if (a <= 0 || i >= N && age < end) continue; const h = k => svH(g.seed * 7907 + (i + 9) * 131 + k), gob = h(0) < .24, life = gob ? .26 + .22 * h(1) : .13 + .22 * h(1); if (a >= life) continue;
    const x0 = z.fx + g.dx * t0 * z.v, y0 = z.fy + g.dy * t0 * z.v; if (svBuried(x0, y0)) continue;
    const side = h(2) < .5 ? -1 : 1, w = h(3), turn = side * (w < .85 ? .6 * w / .85 : .6 + (w - .85) * 3), v = (gob ? 260 + 420 * h(4) : 750 + 1050 * h(4)) * (i >= N ? .6 : 1), up = gob ? 240 + 280 * h(5) : 330 + 720 * h(5), c = Math.cos(turn), n = Math.sin(turn), dx = (g.dx * c - g.dy * n) * v, dy = (g.dy * c + g.dx * n) * v, G = 1650, slow = gob ? 1.5 : 4.5; // the air holds the small ones back: they leap out and hang
    const go = q => (1 - Math.exp(-slow * q)) / slow, high = q => 7 + up * go(q) - G * q * q / 2; let land = life; if (high(life) < 3) { let lo = 0, hi = life; for (let j = 0; j < 9; j++) { const m = (lo + hi) / 2; if (high(m) > 3) lo = m; else hi = m; } land = lo; } const hop = h(6) < .5 ? .36 * Math.max(0, G * land - up * Math.exp(-slow * land)) : 0;
    const at = q => { if (q <= land) return [x0 + dx * go(q), y0 + dy * go(q), high(q)]; const b = Math.min(q - land, 2 * hop / G), f = go(land) + b * .5 * Math.exp(-slow * land); return [x0 + dx * f, y0 + dy * f, 3 + hop * b - G * b * b / 2]; };
    const k = a / life, A = at(Math.max(0, a - (gob ? .014 : .028))), B = at(a), size = (gob ? 4.5 + 5 * h(7) : 2.6 + 2.2 * h(7)) * Math.min(1, (1 - k) * 3), D = v3n(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || [g.dx, g.dy, 0], S = v3n(D[1] * V[2] - D[2] * V[1], D[2] * V[0] - D[0] * V[2], D[0] * V[1] - D[1] * V[0]) || [1, 0, 0]; if (size < .4) continue;
    if (gob) for (let j = 0; j < 3; j++) { A[j] -= D[j] * size * .8; B[j] += D[j] * size * .5; }
    const M = [0, 1, 2].map(j => A[j] + (B[j] - A[j]) * (gob ? .55 : .75)), P = M.map((q, j) => q + S[j] * size * .5), Q = M.map((q, j) => q - S[j] * size * .5), T = (k ** 1.5 + (gob ? .12 : 0)) / Math.max(.3, X.power); svTriOn = true;
    svTris.tri(A, P, Q, svHeat(T + (gob ? .3 : .14))); svTris.tri(B, P, Q, svHeat(T));
    if (!gob && k < .5) VX.servo('shard', { pal: 'w', x: M[0], y: M[1], z: M[2], dx: D[0], dy: D[1], dz: D[2], k: 0, len: Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) * 1.15, wide: size * 1.5, bright: 1.5 * (1 - 2 * k) * X.power }); } } // the hottest ones also shine
/* the look before (ServoLook 'laser' old): the beam, the spot where it bites, what flies out of it, and its light on him and on the street */
function svHotLaser(u, s, r, act, dt, E, wall, inside) { const X = Vfx.SV.W, H = window.ServoHeat, M = r.ring, d = r.dir, C = act.c, g = svStrip(act.z), t = act.t, D = [E[0] - M[0], E[1] - M[1], E[2] - M[2]], L = Math.hypot(...D) || 1, ig = Math.max(0, 1 - t / X.igniteT), P = X.power, fl = .9 + .1 * Math.sin(t * 147), seed = 1 + s.wId % 40;
  VX.drawing(H.beam, M, M.map((v, i) => v + D[i] / L * H.LONG), 'b', H.beamSheet, { uT: t, uL: L, uSeed: seed, uStart: ig, uPower: P }, .8);
  const bite = (x, y, z) => { svBy(s); VX.drawing(H.bite, [x - g.dx * H.HALF, y - g.dy * H.HALF, z], [x + g.dx * H.HALF, y + g.dy * H.HALF, z], 'c', H.biteSheet, { uT: t, uSeed: seed, uStart: ig, uPower: P }, .8); VX.by(s.own); };
  if (wall || inside) { bite(E[0], E[1], E[2]); env.light({ x: E[0], y: E[1], z: E[2], r: 260, color: '#ff8a2c', power: 1.8 * P }); } if (!inside) bite(C[0], C[1], 12);
  env.light({ x: M[0] + d[0] * 20, y: M[1] + d[1] * 20, z: M[2] + 30, r: 230, color: '#ffa24a', power: 1.5 * fl * P }); if (inside) return;
  s.wSp = (s.wSp || 0) + dt * X.sparks * 1.5 * (1 + 3 * ig); while (s.wSp >= 1) { s.wSp--; const a = (Math.random() - .5) * 2.4, c = Math.cos(a), n = Math.sin(a), v = X.sparkV[0] + Math.random() * (X.sparkV[1] - X.sparkV[0]) * 1.15; svBits.push({ s0: s, x: C[0], y: C[1], z: 10, vx: (g.dx * c - g.dy * n) * v, vy: (g.dy * c + g.dx * n) * v, vz: 60 + Math.random() * Math.random() * 620, t: 0, life: X.sparkLife[0] + Math.random() * (X.sparkLife[1] - X.sparkLife[0]) * 1.3, s: .6 + Math.random() * .8, pal: 'w' }); }
  /* gobs of melted street, pushed out to both sides of the cut. Some still glow */
  s.wGob = (s.wGob || 0) + dt * 60; while (s.wGob >= 1) { s.wGob--; const side = Math.random() < .5 ? 1 : -1, v = 130 + Math.random() * 260, f = 60 + Math.random() * 220; svChunks.push({ x: C[0] - g.dy * side * 14, y: C[1] + g.dx * side * 14, z: 12, vx: -g.dy * side * v + g.dx * f, vy: g.dx * side * v + g.dy * f, vz: 160 + Math.random() * 300, g: 1500, t: 0, life: .3 + Math.random() * .22, s: 4 + Math.random() * 7, a: Math.random() * 6, w: (Math.random() - .5) * 16, c: EMBER[Math.floor(Math.random() * 5)], long: 1 }); }
  s.wVa = (s.wVa || 0) + dt * X.vapour; while (s.wVa >= 1) { s.wVa--; env.puff(env.SMOKE, C[0] - g.dx * 30 + (Math.random() - .5) * 60, C[1] - g.dy * 30 + (Math.random() - .5) * 60, 14, { vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, vz: 70 + Math.random() * 40, a: .35, b: 1.1, life: .5 }); }
  const [lr, lp] = X.light; env.light({ x: C[0], y: C[1], z: 55, r: lr * (1 + .3 * ig), color: '#ff7a24', power: lp * fl * (1 + .35 * ig) * P }); }
/* an enemy the laser went through: the white hot point and fragments of his other hits, a little bigger, thrown the way it ran */
function svWHurt(u, e) { const t = unitOf(e.t); if (!t) return; const [x, y] = env.POS ? env.POS(t) : [t.x, t.y], z = svLasing(u), g = z && svStrip(z), d = g ? [g.dx, g.dy, 0] : [u.fx, u.fy, 0]; svHits.push({ s0: state(u), P: [x, y, chest(t) * .6], d, t: env.NOW, sc: 1.25, T: Vfx.SV.hitTime, sh: svFrags(4, 1.2), pal: 'w' }); }
function svW(u, name, e) { const s = state(u); svLog(name); if (name === 'servoehit') return svPaddleHit(u, e); if (name === 'servocatch') return svCatch(u, e); if (name === 'servopierce') return svRPierce(u, e); if (name === 'servowhit') return svWHurt(u, e);
  if (name === 'servowstop' && env.ZONES) for (const z of env.ZONES) if (z.k === 'servotar' && svOwn(z, u) && Math.hypot(z.fx - e.x, z.fy - e.y) < 40) { svStrip(z).stop = e.n; z.d = Math.min(z.d, e.d); } }
/* what has left him still goes behind his own metal, see VX.by: s is his state. Impacts too: one behind his head would look like a flash on it. Only E's belongs to nobody, his head is what hits there */
const svBy = s => VX.by(s && s.own, { reach: 30 }), svStateOf = id => { const u = unitOf(id); return u && u.key ? state(u) : null; };
/* sparks in the air and lights going out, every picture */
function svWAfter() { const dt = env.FDT || 0; if (env.ZONES && svCut()) for (const z of env.ZONES) if (z.k === 'servotar' && !z.done) { svBy(svStateOf(z.own)); svSparks(z); } for (let i = svBits.length - 1; i >= 0; i--) { const q = svBits[i]; q.t += dt; if (q.t >= q.life) { svBits[i] = svBits[svBits.length - 1]; svBits.pop(); continue; } q.vz -= 1500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < 6) { q.z = 6; q.vz *= -.35; } const k = q.t / q.life;
    svBy(q.s0); VX.servo('shard', { pal: q.pal, x: q.x, y: q.y, z: q.z, dx: q.vx, dy: q.vy, dz: q.vz, k: k * .8, len: Vfx.SV.W.sparkLen * q.s * (1 - .5 * k), wide: 5 * q.s * (1 - k), bright: 1.3 }); }
  for (let i = svGlows.length - 1; i >= 0; i--) { const q = svGlows[i], k = (env.NOW - q.t) / q.life; if (k >= 1) { svGlows.splice(i, 1); continue; } env.light({ x: q.x, y: q.y, z: q.z, r: q.r, color: q.c, power: q.p * (1 - k) * (1 - k) }); } }
/* ---------- E, the paddle. The swing runs on one clock from the moment the key counts: wind up, then the swing, both as long as the rules say. The turn is the rules' own (Cast.swing) ---------- */
function svSwings(u, s) { const U = u.eUp, S = u.sweep, on = U || S, K = u.def.kit; if (!on) { s.eT = null; return null; }
  const at = (U ? U.t : K.eWind + S.t) + (env.AL || 0) * TICK; if (s.eT == null || at < s.eT - .1) { s.eT = at; s.eId = (s.eId || 0) + 1; } else { const n = s.eT + (env.FDT || 0), d = at - n; s.eT = Math.abs(d) > .03 ? at : n + d * .5; } // somebody else's comes in steps over the line: its own clock, pulled toward theirs
  const W = K.eWind, A = K.eTime, R = K.eRec || .15, hz = 1.15 / W, o = 1 / R; return { k: 'e', id: 'e' + s.eId, g: faceOf(Math.cos(on.a0), Math.sin(on.a0)), s: on.dir, half: K.eArc * RAD / 2, reach: K.eReach, W, A, t: Math.min(W + A, s.eT), hz: { yaw: hz, sh: hz * 1.5, el: hz * 1.5, wr: hz * 1.5, up: hz, fo: hz }, out: { yaw: .42 * o, sh: .55 * o, el: .5 * o, wr: .6 * o, up: .6 * o, fo: .6 * o } }; }
/* what is drawn as loose flat triangles, all in one go: the smear behind the head and the pieces that fly off */
const svTris = R.shards(900), svChunks = []; let svTriOn = false;
const svCol = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), SMEAR = ['#fff6dc', '#ffc65c', '#c9822a'].map(svCol), IRON = ['#e9a83c', '#efe2c6', '#47484f', '#2a2b31', '#fff6dc'].map(svCol);
const HEATS = ['#fff8e4', '#ffd98a', '#ff9a26', '#e24a08', '#7a1c06', '#1c0c09'].map(svCol), svHeat = k => { const x = Math.max(0, Math.min(.999, k)) * (HEATS.length - 1), i = Math.floor(x), f = x - i; return HEATS[i].map((v, j) => v + (HEATS[i + 1][j] - v) * f); };
/* you must see when the head can hurt. While he winds up the lenses go dark and the head is drawn in. The moment it goes live it glows warm, only as much as leaves the metal its colours, for exactly as long as the rules can hit with it. Then it is dead: dark, slack, and coming back */
function svLive(s, r, act, L) { const e = act && act.k === 'e' ? act : null, all = v => { L.sel = -1; L.spec = [v, v, v, v, v, v]; }; if (e && e.t < e.W) { s.eOn = 0; return all(e.t < .04 ? 'dim' : 'off'); }
  if (!e || e.t >= e.W + e.A) { if (s.eOn) { s.eOn = 0; s.eOff = env.NOW; } if (s.eOff != null && env.NOW - s.eOff < .16) all(env.NOW - s.eOff < .05 ? 'mid' : 'off'); return; }
  const q = r.wrist, m = r.muzzle, k = .55, H = [q[0] + (m[0] - q[0]) * k, q[1] + (m[1] - q[1]) * k, q[2] + (m[2] - q[2]) * k], a = e.t - e.W, pop = Math.max(0, 1 - a / .05); if (!s.eOn) { s.eOn = 1; svLog('elive'); } s.eOff = null; all('hot');
  VX.by(s.own, { soft: 1, over: 1e6 }); // here the metal itself glows, so all of the wide glow lies on it
  VX.servo('halo', { pal: 'e', x: H[0], y: H[1], z: H[2], dx: r.dir[0], dy: r.dir[1], dz: r.dir[2], ring: 40, len: 440, wide: 440, bright: .13, k: .01 + .05 * pop }); VX.by(s.own);
  env.light({ x: m[0] + r.dir[0] * 30, y: m[1] + r.dir[1] * 30, z: m[2] - 10, r: 190, color: '#ffb050', power: .45 + .4 * pop }); }
/* a short tapered smear along the way the head really went in the last moments, thick at the head and thin behind it. Its outer edge is 6 past the front of the head, which is where the rules' reach ends. Only while it is fast */
function svSmear(s, r, act) { const H = s.eH || (s.eH = []), sw = act && act.k === 'e' && act.t >= act.W && act.t < act.W + act.A; if (sw || H.length) { const q = r.wrist, m = r.muzzle, k = .5; H.push({ t: env.NOW, on: sw, p: [q[0] + (m[0] - q[0]) * k, q[1] + (m[1] - q[1]) * k, q[2] + (m[2] - q[2]) * k], d: r.dir, o: r.shoulder }); while (H.length && env.NOW - H[0].t > .1) H.shift(); if (!H.some(h => h.on)) H.length = 0; }
  if (H.length < 2) return; svTriOn = true; const last0 = H[H.length - 1], full = [H[0]]; // between two pictures the head turns up to 20 degrees: filled in round his shoulder, so the smear is a curve
  for (let i = 1; i < H.length; i++) { const a = H[i - 1], b = H[i], ax = a.p[0] - a.o[0], ay = a.p[1] - a.o[1], bx = b.p[0] - b.o[0], by = b.p[1] - b.o[1], ra = Math.hypot(ax, ay), rb = Math.hypot(bx, by), g0 = Math.atan2(ay, ax), dg = SA.wrapA(Math.atan2(by, bx) - g0), n = Math.max(1, Math.ceil(Math.abs(dg) / .07)); for (let j = 1; j <= n; j++) { const f = j / n, g = g0 + dg * f, rr = ra + (rb - ra) * f; full.push({ t: a.t + (b.t - a.t) * f, p: [a.o[0] + (b.o[0] - a.o[0]) * f + Math.cos(g) * rr, a.o[1] + (b.o[1] - a.o[1]) * f + Math.sin(g) * rr, a.p[2] + (b.p[2] - a.p[2]) * f], d: [Math.cos(g), Math.sin(g), 0] }); } }
  /* it ends behind the head, not in it: the newest bit would lie over his own metal */
  const at = last0.p, clear = 44 * (r.grow || 1); while (full.length > 1 && Math.hypot(full[full.length - 1].p[0] - at[0], full[full.length - 1].p[1] - at[1]) < clear) full.pop(); if (full.length > 1) svArc(full, last0); }
function svArc(H, last0) { const last = H[H.length - 1], n = H.length - 1, life = .1, edge = (h, w, side) => [h.p[0] + h.d[0] * w * side, h.p[1] + h.d[1] * w * side, h.p[2] + h.d[2] * w * side - 6];
  for (const [w, c, up, part] of [[50, SMEAR[1], 0, 1], [36, SMEAR[0], 3, .8]]) for (let i = 0; i < n; i++) { const a = H[i], b = H[i + 1], ka = Math.max(0, 1 - (last.t - a.t) / (life * part)), kb = Math.max(0, 1 - (last.t - b.t) / (life * part)); if (kb <= 0 || Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) < 1) continue;
    const A = edge(a, w * ka ** 1.4, 1), B = edge(a, w * ka ** 1.4, -1), C = edge(b, w * kb ** 1.4, 1), D = edge(b, w * kb ** 1.4, -1); for (const q of [A, B, C, D]) q[2] += up; svTris.tri(A, B, C, c); svTris.tri(B, D, C, c); } }
/* the head hit somebody (servoehit). dx, dy: the way they fly */
function svPaddleHit(u, e) { const s = state(u), t = unitOf(e.t), [x, y] = t && env.POS ? env.POS(t) : [e.x, e.y], ux = u.x - x, uy = u.y - y, l = Math.hypot(ux, uy) || 1, rr = ((t && t.r) || 30) * .45, z = Math.min(95, (t && t.kind ? chest(t) : 90) * .85), P = [x + ux / l * rr * .4 - e.dx * rr, y + uy / l * rr * .4 - e.dy * rr, z]; svLog('ehit');
  if (s.sa) SA.bump(s.sa, e.dx, e.dy); svHits.push({ P, d: [e.dx, e.dy, .12], t: env.NOW, sc: 1.75, T: .17, sh: [], pal: 'e' }); svGlows.push({ t: env.NOW, life: .13, x: P[0], y: P[1], z: 45, r: 210, c: '#ffb050', p: 1.5 });
  const n = 9, a0 = Math.atan2(e.dy, e.dx); for (let i = 0; i < n; i++) { const a = a0 + (Math.random() - .5) * 1.7, v = 260 + Math.random() * 520; svChunks.push({ x: P[0], y: P[1], z: z + Math.random() * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 120 + Math.random() * 330, g: 1500, t: 0, life: .34 + Math.random() * .22, s: 4 + Math.random() * 8, a: Math.random() * 6, w: (Math.random() - .5) * 34, c: IRON[i % IRON.length] }); } }
/* somebody got stuck in the tar (servocatch): it splashes up the way they came flying, low and to the sides, a wave runs through the surface (tar.js) and it sparks once. Under and around them, never over them */
const GOO = ['#0b0d14', '#1a2030', '#6f8cb4'].map(svCol), EMBER = ['#ffb030', '#ff7a10', '#d63204', '#1a0d0a', '#0d0b0d'].map(svCol);
function svCatch(u, e) { svLog('catch'); let z = null, g = null; if (env.ZONES) for (const q of env.ZONES) if (q.k === 'servotar' && !q.done && svOwn(q, u)) { const s = svStrip(q), a = (e.x - q.fx) * s.dx + (e.y - q.fy) * s.dy, b = (e.y - q.fy) * s.dx - (e.x - q.fx) * s.dy; if (a > -60 && a < s.len + 60 && Math.abs(b) < q.half + 60) { z = q; g = s; g.fall = { x: a, y: b, t: svAge(q) }; } }
  const a0 = Math.atan2(e.dy, e.dx); for (let i = 0; i < 26; i++) { const side = i % 3 === 2 ? (Math.random() - .5) * 6.2 : (Math.random() - .5) * 1.5, a = a0 + side, v = (i % 3 === 2 ? 90 : 190) + Math.random() * 330; svChunks.push({ x: e.x + Math.cos(a) * 34, y: e.y + Math.sin(a) * 34, z: 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 190 + Math.random() * 330, g: 1450, t: 0, life: .36 + Math.random() * .2, s: 6 + Math.random() * 11, a: Math.random() * 6, w: (Math.random() - .5) * 12, c: i % 5 === 0 ? EMBER[1 + i % 2] : GOO[i % 4 === 0 ? 2 : i % 2], long: 1 }); }
  svGlows.push({ t: env.NOW, life: .2, x: e.x, y: e.y, z: 45, r: 260, c: '#ff7a24', p: 2.6 }); }
/* chunky pieces, tumbling: a flat top and a darker side. They shrink away at the end */
function svPieces() { const dt = env.FDT || 0; for (const q of env.fly(svChunks, dt, { drag: 1.6, floor: 4 })) { svTriOn = true; const k = q.t / q.life, s = q.s * Math.min(1, (1 - k) * 3), a = q.a + q.w * q.t, c = Math.cos(a) * s, n = Math.sin(a) * s, h = s * .9, P = [[q.x + c, q.y + n, q.z], [q.x - n, q.y + c, q.z + h * .5], [q.x - c, q.y - n, q.z + h], [q.x + n, q.y - c, q.z + h * .5]], D = [q.x, q.y, q.z - h * .8], dk = q.dk || (q.dk = q.c.map(v => v * .55)), T = q.long ? [q.vx * .022, q.vy * .022, q.vz * .022] : null; if (T) for (let i = 0; i < 3; i++) P[2][i] -= T[i] * .9; svTris.tri(P[0], P[1], P[2], q.c); svTris.tri(P[0], P[2], P[3], q.c); svTris.tri(P[0], P[3], D, dk); svTris.tri(P[0], D, P[1], dk); }
  for (let i = svChunks.length - 1; i >= 0; i--) if (svChunks[i].t >= svChunks[i].life) { svChunks[i] = svChunks[svChunks.length - 1]; svChunks.pop(); } }
/* one draw for all of them, and none when there is nothing */
function svTrisTo(items) { svPieces(); svTris.end(); if (svTriOn) items.push({ model: svTris.model }); svTriOn = false; svTris.begin(); }
/* ---------- R, Convergence. The rules say when a laser leaves, along which line, how far and how wide it hits. Three looks for the same shot (Vfx.SV.R.variant), two palettes. Nothing here decides anything ----------
   A shot's line is fixed when it leaves. It starts at the muzzle, which is above and in front of the rules' line, and goes straight to that line's end, lower and lower, through the target's body.
   Close up he looks down steeply: then it goes into the target first and on from there, low over the street, so it still covers everyone the rules hit */
const svRs = [], svInner = {}, RV = () => Vfx.SV.R, RP = () => RV()[RV().pal] || RV().cyan;
const svInnerOf = lv => { const X = RV(), k = X.pal + lv + svHead(); return svInner[k] || (svInner[k] = R.model(SV.inner(RP().inner[lv], RP().inner[Math.min(2, lv + 1)], svHead()))); };
function svRShot(u, s, e, t) { const X = RV(), r = s.rig; if (!r || !r.ring) return; const M = r.ring.map((v, i) => v + r.dir[i] * 4), [tx, ty] = t && env.POS ? env.POS(t) : [u.x + e.dx * e.r, u.y + e.dy * e.r], z = (t && t.kind ? chest(t) : 90) * .7;
  const E = [e.x + e.dx * e.n, e.y + e.dy * e.n], hd = Math.hypot(tx - M[0], ty - M[1]), ahead = (tx - M[0]) * e.dx + (ty - M[1]) * e.dy, rest = Math.hypot(E[0] - M[0], E[1] - M[1]), f = Math.max(.02, ahead / rest), steep = ahead < 70 || (M[2] - z) / Math.max(1, hd) > (svMoving(u) ? .85 : .42);
  const T = steep ? [tx, ty, z] : null, end = steep ? [E[0], E[1], 34] : [E[0], E[1], Math.max(24, M[2] + (z - M[2]) / f)]; // straight: aimed so that it passes through the target's body on its way
  const q = { t: env.NOW, id: u.id, s, M, d: r.dir.slice(), T, E: end, P: [tx, ty, z], emp: !!e.emp, n: Math.min(6, e.used || 0), v: svMoving(u) ? 'S' : e.emp ? 'A' : X.variant === 'B' ? 'B' : 'A', k: 0, O: [], seed: (svH(u.id * 31 + Math.round(env.NOW * 997)) * 40) }; svRs.push(q); s.rShot = q; s.rIg = 0; svLog('rshot', q.v, q.emp ? q.n : -1);
  if (q.v === 'S') { if (!q.T && Math.abs((tx - M[0]) * (E[1] - M[1]) - (ty - M[1]) * (E[0] - M[0])) / rest > e.wide + 20) q.T = [tx, ty, z]; /* the head is still turning: into the target first, then along the rules' line */ q.seed = 1 + (s.rNth = (s.rNth || 0) + 1) % 60; q.half = e.wide; q.hits = []; svLast = q; /* half the width that hurts, as the rules sent it */ if (u.id === ServoRay.STUDY.id) ServoRay.STUDY.shot = { t: q.t, x: e.x, y: e.y, dx: e.dx, dy: e.dy, n: e.n, half: e.wide }; }
  if (q.v === 'S') { if (q.emp && s.sa) SA.bump(s.sa, -e.dx, -e.dy, 2.4); return svStruck(q, e.t, t, tx, ty, e.dx, e.dy, 1); }
  const rr = ((t && t.r) || 30) * .5, d = v3n(e.dx, e.dy, (z - M[2]) / Math.max(60, hd) * .5) || [e.dx, e.dy, 0]; svHits.push({ s0: state(u), P: [tx - e.dx * rr, ty - e.dy * rr, z], d, t: env.NOW, sc: q.emp ? 1.9 : q.v === 'B' ? 1.3 : 1.7, T: q.emp ? .24 : .17, sh: svFrags(q.emp ? 8 : 5, q.emp ? 1.7 : 1.15), pal: 'r' }); }
/* somebody else on the line (servopierce): the rules hit them, a smaller impact where they stand */
function svRPierce(u, e) { const t = unitOf(e.t), [x, y] = t && env.POS ? env.POS(t) : [e.x, e.y], q0 = state(u).rShot; if (q0 && q0.v === 'S') return svStruck(q0, e.t, t, x, y, e.dx, e.dy, .8); const rr = ((t && t.r) || 30) * .5; svHits.push({ s0: state(u), P: [x - e.dx * rr, y - e.dy * rr, (t && t.kind ? chest(t) : 80) * .6], d: [e.dx, e.dy, 0], t: env.NOW, sc: e.emp ? 1.5 : 1.05, T: .15, sh: svFrags(e.emp ? 4 : 2, 1), pal: 'r' }); }
/* one straight piece of light. half: half its width */
function svLance(A, B, half, fade, o) { const X = RV(), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz); if (L < 4 || half < .3) return; VX.servo('lance', { pal: 'r', x: A[0] + dx / 2, y: A[1] + dy / 2, z: A[2] + dz / 2, dx, dy, dz, len: L, wide: half * 5.2, k: fade, glow: X.glow, half, stray: half, ...o }); }
/* the width of the whole face firing: all of it for a moment, then very quickly a thread, then only glow */
function svWidth(a, X, slow) { const l = X.last * slow, f = X.full * l, t = X.thin * l, g = X.gone * l; if (a < f) return [1, 0]; if (a < t) { const k = 1 - (a - f) / (t - f); return [.1 + .9 * k * k * k, .15 * (1 - k)]; } if (a < g) { const k = (a - t) / (g - t); return [.1 * (1 - .6 * k), .15 + .85 * k]; } return null; }
function svRAfter() { const X = RV(), C = RP(); if (Timeline.hold != null && svLast && !svRs.includes(svLast)) svRs.push(svLast); for (let i = svRs.length - 1; i >= 0; i--) { const q = svRs[i], a = env.NOW - q.t, last = q.s.rShot === q; let live = false, lit = 0; VX.by(q.s.own);
    if (q.v === 'A') { const w = svWidth(a, X, q.emp ? 1.7 : 1), now = last && q.s.rig; if (now && now.ring) for (let j = 0; j < 3; j++) { q.M[j] = now.ring[j] + now.dir[j] * 4; q.d[j] = now.dir[j]; } /* the muzzle jumps back from its own shot: the light stays in it. Where it goes does not change */ if (w) { live = true; lit = (1 - w[1]) * (.35 + .65 * w[0]); const h = X.beam / 2 * w[0] * (q.emp ? 1.4 : 1), o = { time: a, seed: q.n, bright: 1 };
        if (q.T) { svLance(q.M, q.T, h, w[1], o); svLance(q.T, q.E, h * .8, w[1], o); } else svLance(q.M, q.E, h, w[1], o);
        const m = Math.max(0, 1 - a / (.075 * X.last * (q.emp ? 1.6 : 1))), size = X.beam * (q.emp ? 1.5 : 1.15); if (m > 0) VX.servo('contact', { pal: 'r', x: q.M[0] + q.d[0] * 8, y: q.M[1] + q.d[1] * 8, z: q.M[2] + q.d[2] * 8, len: size * 2, wide: size * 2, size, seed: q.seed, time: a, bright: m * (q.emp ? .45 : .6) * X.glow }); } }
    else if (q.v === 'S') live = svShot(q, a, last || q === svLast && Timeline.hold != null);
    else { const one = Math.max(.004, X.barrage / 6), stay = .034 * X.last, A = q.s.rig; while (q.k < 6 && a >= q.k * one) { const L = A && A.ap && A.ap[q.k]; q.O.push(L ? [L.x, L.y, L.z, L.dir[0], L.dir[1], L.dir[2], [(L.x - A.ring[0]) * .75, (L.y - A.ring[1]) * .75, (L.z - A.ring[2]) * .75]] : [...q.M, ...q.d, [0, 0, 0]]); if (q.k && q.s.sa) SA.jolt(q.s.sa, env.NOW, X.recoil); svLog('pulse', q.k); q.k++; }
      /* each its own line: from its lens to its own spot on the target, a little nearer to the others, and on beside them. So you see them go round */
      for (let j = 0; j < q.k; j++) { const b = a - j * one, k = b / stay; if (k >= 1) continue; live = true; const O = q.O[j], off = O[6], h = X.beam * .17 * (1 - k * k), F = P => [P[0] + off[0], P[1] + off[1], P[2] + off[2]], o = { time: b, bright: 1.1 }, w = k * k * .8; lit = Math.max(lit, .6 * (1 - k));
        if (q.T) { svLance(O, F(q.T), h, w, o); svLance(F(q.T), F(q.E), h * .8, w, o); } else svLance(O, F(q.E), h, w, o);
        VX.servo('muzzle', { pal: 'r', x: O[0], y: O[1], z: O[2], dx: O[3], dy: O[4], dz: O[5], k, dot: 1, len: 96, wide: 46, bright: 1.3 }); }
      if (q.k < 6) live = true; }
    if (!live) { if (last) q.s.rShot = null; if (q !== svLast) q.s = null; svRs[i] = svRs[svRs.length - 1]; svRs.pop(); continue; }
    if (lit > .02 && last) { const p = lit * X.light * (q.emp ? 1.6 : 1), H = q.P, far = [(H[0] + q.E[0]) / 2, (H[1] + q.E[1]) / 2]; q.s.rLit = p; env.light({ x: H[0], y: H[1], z: 70, r: q.emp ? 340 : 270, color: C.light, power: 1.25 * p }); env.light({ x: far[0], y: far[1], z: 60, r: 330, color: C.light, power: 1 * p }); } } }
/* R's shots (fx/servo-shot.js). The beam stays where it was fired, the muzzle's light stays in the muzzle as it kicks back.
   The first picture of a shot is always its strongest moment, however slowly the game runs */
const svMoving = u => ServoRay.STUDY.on && u.id === ServoRay.STUDY.id ? '' : u.id === ServoRay.STUDY.id && ServoRay.STUDY.motion || 'hybrid';
let svLast = null; // the last shot, so the Workshop can hold any moment of it
/* somebody it went through, once each: the rules name everyone they hit, the target first */
function svStruck(q, ref, t, x, y, dx, dy, big) { const id = ref && ref.id != null ? ref.id : ref; if (q.hits.some(h => h.id === id)) return; const r = (t && t.r) || 30; svLog('struck', id); q.hits.push({ id, P: [x, y, Math.min(70, (t && t.kind ? chest(t) : 80) * .62)], dx, dy, r: r * .8, size: (q.emp ? 1.55 : 1) * big, seed: q.seed + q.hits.length * 7.3 }); }
/* every hit at its own age: the same clock as the shot, so the kick, the flash and the hit are one moment */
function svHitDraw(q, a) { const H = ServoShot, C = RP(), slow = q.emp ? .8 : 1, T = a * slow; if (T >= H.HITLIFE) return false; const on = H.HITTIME.read(T);
  for (const h of q.hits) { const f = (n) => [h.P[0] + h.dx * n * h.size, h.P[1] + h.dy * n * h.size, h.P[2]]; VX.drawing(H.hit, f(-H.HB), f(H.HF), 'h', H.buildHit, { uAge: T, uSeed: h.seed, uR: h.r, uSize: h.size, ...on }, .5);
    const k = Math.max(0, 1 - T / .075) ** 1.5; if (k > .02) env.light({ x: h.P[0] + h.dx * 34, y: h.P[1] + h.dy * 34, z: 62, r: 175 * h.size, color: C.light, power: 2.1 * k * RV().light }); }
  return true; }
function svShot(q, a, last) { const S = ServoRay.STUDY, H = ServoShot, now = q.s && q.s.rig, C = RP(), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), pace = q.emp ? H.PACE : 1; if (!q.drawn) { q.drawn = 1; a = Math.min(a, .008); q.M0 = q.M.slice(); } if (Timeline.hold != null && q === svLast) a = Timeline.hold;
  svBy(q.s); const hits = svHitDraw(q, a); VX.by(q.s && q.s.own); a *= pace; if (!last || a >= H.LIFE) return hits;
  const M = now && now.ring ? now.ring.map((v, i) => v + now.dir[i] * 4) : q.M, legs = q.T ? [[q.M0, q.T], [q.T, q.E]] : [[q.M0, q.E]], all = legs.reduce((n, l) => n + len(...l), 0), k = ServoShot.light(a); let off = 0;
  legs.forEach(([A, B], i) => { const L = Math.round(len(A, B)), P = i ? A : M, big = Math.sqrt(Math.max(1, q.half / 15)), l = len(P, B), D = [0, 1, 2].map(j => (B[j] - P[j]) / l), O = B.map((v, j) => v - D[j] * L), toward = Math.abs(-D[1] * Math.cos(PITCH) + D[2] * Math.sin(PITCH)); // from the muzzle as it is now to the same end, the picture itself stays put
    VX.drawing(H.art, O, B, [q.half, i].join(), (T, n) => H.build(T, n, q.half, !i, big), { ...H.TIME.read(a), uBig: big, uPower: q.emp ? 1 : 0, uStrands: q.emp ? Math.max(2, q.n) : 0, uAge: a, uMove: H.MOVES[q.id === S.id && S.motion || 'hybrid'], uSeed: q.seed, uLen: L, uOff: off, uAll: all, uFrom: i ? -99 : L - l, uHalf: q.half, uLight: k, uTilt: Math.max(.3, Math.min(1, toward * 1.2)) }, .5); off += L; });
  if (k > .02) { const H = q.P, X = RV(), big = q.emp ? 1.7 : 1; q.s.rLit = k * X.light * big; env.light({ x: (H[0] + q.E[0]) / 2, y: (H[1] + q.E[1]) / 2, z: 60, r: q.emp ? 430 : 330, color: C.light, power: k * X.light * big }); }
  return true; }
/* Q armed in R: light drawn into the open muzzle, slowly while it waits, all at once as the attack winds up */
function svGather(u, r, ig) { const A = r.ring.map((v, i) => v - r.dir[i] * 95), B = r.ring.map((v, i) => v + r.dir[i] * 105), toward = Math.abs(-r.dir[1] * Math.cos(PITCH) + r.dir[2] * Math.sin(PITCH)); VX.drawing(ServoShot.gather, A, B, 'g', ServoShot.buildGather, { uTime: env.NOW, uK: ig, uN: Math.max(2, u.ovN || 0), uTilt: Math.max(.35, Math.min(1, toward * 1.2)), uMid: 106 }, .6); env.light({ x: r.ring[0] + r.dir[0] * 30, y: r.ring[1] + r.dir[1] * 30, z: r.ring[2], r: 220, color: RP().light, power: .25 + 1.3 * ig }); }
/* R's study (fx/servo-ray.js): he holds his R pose and one shot stands still in front of him. The strip comes from the same numbers the rules use: from him, kit.rLen long and kit.rLine wide */
const studyOf = (u, x, y) => { const a = ServoRay.STUDY.deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), n = u.def.kit.rLen; return { dx, dy, n, half: u.def.kit.rLine / 2, end: [x + dx * n, y + dy * n, 52], aim: [x + dx * 520, y + dy * 520, 84] }; };
function svStudy(u, s, r, x, y) { const q = s.study, S = ServoRay.STUDY, M = r.ring.map((v, i) => v + r.dir[i] * 5), C = RP(); VX.drawing(ServoRay.art, M, q.end, [q.half, S.real, ...Object.values(S.look)].join(), (T, L) => ServoRay.build(T, L, q.half, S.look, S.real), { uDark: S.look.dark, uGlow: S.bloom ? S.look.bloom : 0, uLen: Math.hypot(q.end[0] - M[0], q.end[1] - M[1], q.end[2] - M[2]), uHalf: q.half * S.look.body }, S.bloom ? .55 * S.look.bloom : 0);
  if (S.light) { env.light({ x: M[0] + q.dx * 60, y: M[1] + q.dy * 60, z: 60, r: 230, color: C.light, power: .8 }); env.light({ x: M[0] + q.dx * 330, y: M[1] + q.dy * 330, z: 60, r: 300, color: C.light, power: .6 }); } }
/* the open barrel: the light inside, brighter as he winds up and as he fires, C's lenses lighting up one after the other, and the flash of the lenses. Only drawn while it is open. The six lenses keep saying what the passive says, except for a moment */
function svRBody(u, s, r, act, L, items, dt) { const o = s.sa.open || 0; if (o <= .02) { s.rIg = 0; s.rLit = 0; s.rNth = 0; return; } const X = RV(), C = RP(), q = s.rShot, a = q ? env.NOW - q.t : 9, W = u.wind, mine = svMoving(u), busy = act && !!act.k;
  /* the wind up is followed, never made longer. Stopped, the lights go back out in a moment, last one first */
  let want = 0; if (W && W.d > 0 && !busy && u.sen > 0) { const left = W.d - W.t - (env.AL || 0) * TICK, over = Math.min(X.ignite, W.d * .9); want = Math.min(1, Math.max(0, 1 - left / over)); } const ig = s.rIg = want > (s.rIg || 0) ? want : Math.max(want, (s.rIg || 0) - dt / .06), see = svSee(r.dir);
  const hot = a < .06 ? 1 - a / .06 : 0; items.push({ model: svInnerOf(hot > .2 ? 2 : o > .7 ? 1 : 0), partOf: s.own.body, x: r.ring[0], y: r.ring[1], z: r.ring[2], face: r.yaw, roll: r.pitch, scale: s.own.body.scale * (r.grow || 1), squash: s.own.body.squash, lean: s.own.body.lean, pose: {} });
  const B = [0, 1, 2].map(i => r.ring[i] - r.dir[i] * 36); VX.by(s.own, { soft: .8, over: 1e6 }); /* it shines through the gaps of the open barrel */ VX.servo('halo', { pal: 'r', x: B[0], y: B[1], z: B[2], dx: r.dir[0], dy: r.dir[1], dz: r.dir[2], ring: 44, len: 330, wide: 330, bright: (.05 + .3 * ig) * o * X.glow, k: .1 * hot * X.glow }); VX.by(s.own);
  env.light({ x: r.ring[0] + r.dir[0] * 45, y: r.ring[1] + r.dir[1] * 45, z: Math.max(20, r.ring[2] - 45), r: 170 + 110 * hot, color: C.light, power: (.12 * o + .2 * ig + .9 * (s.rLit || 0)) * X.light }); s.rLit = 0;
  if (busy) return;
  if (q && (q.v === 'A' || q.v === 'S') && a < (q.emp && mine ? .16 : .1)) { L.sel = -1; const f = a < .05 ? C.hot : C.mid; L.spec = [f, f, f, f, f, f]; }
  if (mine && u.ovArm && u.sen > 0) svGather(u, r, ig);
  if (ig > 0 && (X.variant === 'C' || mine) && !u.ovArm || ig > 0 && u.ovArm) for (let i = 0; i < 6; i++) { const k = mine && !u.ovArm ? ig : Math.min(1, Math.max(0, ig * 6 - i)); if (k <= 0 || !r.ap[i]) continue; const A = r.ap[i]; VX.servo('glint', { pal: 'r', x: A.x + r.dir[0] * 3, y: A.y + r.dir[1] * 3, z: A.z + r.dir[2] * 3, len: 34, wide: 34, bright: k * (.25 + .9 * see) }); }
  else if (ig > 0 && X.variant === 'B' && r.ap[0]) VX.servo('glint', { pal: 'r', x: r.ap[0].x + r.dir[0] * 3, y: r.ap[0].y + r.dir[1] * 3, z: r.ap[0].z + r.dir[2] * 3, len: 30, wide: 30, bright: ig * (.25 + .7 * see) }); }
/* ---------- Servo's basic attack (stage 3B): the lens, the muzzle flash, the slug, the impact and their light. Drawn by vfx.js (Vfx.SV holds the looks), timed on the effects clock ---------- */
const svPend = [], svSlugs = new Map(), svHits = [];
let svLights = [];
/* captures only: when each step of a shot shows, on the effects clock. Off unless a capture sets window.SVLOG */
const svLog = (...a) => { if (window.SVLOG) SVLOG.push([...a, +env.NOW.toFixed(4)]); };
/* the firing lens: warm while the attack winds up, hot as it fires, then dim and back. Only a normal attack: never in R or for Q's shot */
function svLensFx(u, s, r, lit) { const F = s.fire, X = Vfx.SV; let sel = -1, st = null;
  if (F) { const a = env.NOW - F.t, A = r.ap && r.ap[F.i % 6]; if (a < .035) st = 'hot'; else if (a < .09) st = 'dim'; else if (a < .14) st = 'mid'; else s.fire = null; if (st) sel = F.i % 6;
    /* a lens turned away from the camera shows less of its glint. What his head covers is hidden by VX.by */
    if (A && a < X.muzzleTime) { const d = A.dir || r.dir, see = Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35));
      VX.servo('muzzle', { x: A.x, y: A.y, z: A.z, dx: d[0], dy: d[1], dz: d[2], k: a / X.muzzleTime, dot: see });
      if (see > 0) VX.servo('glint', { x: A.x + d[0] * 3, y: A.y + d[1] * 3, z: A.z + d[2] * 3, len: X.glint, wide: X.glint, bright: see * (1 - a / X.muzzleTime) });
      svLights.push({ x: A.x + d[0] * 30, y: A.y + d[1] * 30, r: 70, a: .13 * (1 - a / X.muzzleTime) }); } }
  const W = u.wind; if (W && W.d > 0 && !s.wl) { s.wl = 1; svLog('windup'); } if (!W) s.wl = 0; if (sel < 0 && W && W.d > 0 && !(u.sen > 0) && !u.ovArm) { const k = Math.min(1, Math.max(0, W.t / W.d)); sel = (u.emA || 0) % Math.max(1, lit); st = k < .5 ? 'warm' : 'hot'; }
  return { sel, st, spec: u.servoLit != null ? null : svPassive(u, s, r, lit, sel, st) }; }
/* ---------- stage 3C: the passive (each lens's state, the charge glow) and Q, Overload (armed lenses, the fan of rounds, one impact) ---------- */
const svSee = d => Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35)); // how much a direction faces the camera: light at the lenses is weaker as they turn away. What his head covers is hidden by VX.by
/* every lens's state this picture. Lenses come online with a flash, go a little brighter at 4 and 5, surge together once on reaching 6, power down one by one when the emitters run out,
   and stay armed (near white) while Q waits. Q's lenses flash together when the strong shot leaves, and stay lit: it uses nothing up */
/* close range (stage 2B.2): while the head looks steeply down at a target, a small cyan pool where the barrel meets the street, like a lamp over its subject.
   Faint while tracking, brighter with emitters and for a moment after each shot. No cone and no line, only light on the ground */
function svSpot(s, r, lit) { const X = Vfx.SV, c = s.sa.close || 0, dz = -r.dir[2]; if (c < .02 || dz < .45 || !s.sa.tgt) return;
  const steep = Math.min(1, (dz - .45) / .45), k = c * steep * steep, t = Math.min(320, Math.max(0, r.ring[2] / dz)), x = r.ring[0] + r.dir[0] * t, y = r.ring[1] + r.dir[1] * t;
  const f = s.spotT != null ? Math.max(0, 1 - (env.NOW - s.spotT) / X.spotFire) : 0, a = k * (X.spotTrack + X.spotLit * lit / 6 + X.spotShot * f * f);
  if (a > .003) svLights.push({ x, y, r: X.spotR * (1 + .15 * f), a }); }
function svPassive(u, s, r, lit, sel, st) { const X = Vfx.SV, e = Math.max(0, Math.min(6, lit | 0)), armed = !!u.ovArm && !(u.sen > 0);
  const P = s.pv || (s.pv = { em: e, arm: false, on: Array(6).fill(-9), off: Array(6).fill(-9), full: -9, armT: -9, armN: 0, qf: null });
  if (e > P.em) { for (let i = P.em; i < e; i++) P.on[i] = env.NOW; if (e === 6) { P.full = env.NOW; svLog('full'); } }
  else if (e < P.em) { for (let i = e; i < P.em; i++) P.off[i] = env.NOW; svLog('decay', e); }
  if (armed && !P.arm) { P.armT = env.NOW; P.armN = Math.min(6, u.ovN || 0); svLog('armed', P.armN); }
  if (armed) P.armN = Math.min(6, u.ovN || 0); // they stay lit, and it counts along when one more comes on
  P.em = e; P.arm = armed;
  const base = e >= 6 ? 'on3' : e >= 4 ? 'on2' : 'on', spec = [];
  for (let i = 0; i < 6; i++) { let f;
    if (armed && i < P.armN) f = env.NOW - P.armT < .05 ? 'hot' : 'warm';
    else if (P.qf && i < P.qf.n && env.NOW - P.qf.t < .1) { const a = env.NOW - P.qf.t; f = a < .035 ? 'hot' : 'mid'; } // one flash together, then right back to what the passive says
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
  const M = s.qMuz; if (M && env.NOW - M.t < X.muzzleTime) { const a = (env.NOW - M.t) / X.muzzleTime, d = r.dir, C = r.ring, see = svSee(d); // on the lenses as they are drawn now, so the flash kicks back with the head
    for (const L of r.ap.slice(0, M.n)) VX.servo('muzzle', { x: L.x, y: L.y, z: L.z, dx: d[0], dy: d[1], dz: d[2], k: a, dot: see * .6, len: X.muzzleLen * .7, wide: X.muzzleWide * .55 });
    const g = 1 + X.qMuzzlePer * M.n; VX.servo('muzzle', { x: C[0], y: C[1], z: C[2], dx: d[0], dy: d[1], dz: d[2], k: a, dot: see, len: X.muzzleLen * g, wide: X.muzzleWide * g, bright: M.n ? .55 : .8 });
    svLights.push({ x: C[0] + d[0] * 40, y: C[1] + d[1] * 40, r: 80 + 12 * M.n, a: (.12 + .02 * M.n) * (1 - a) }); }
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
  svBy(svStateOf(byId)); const heads = [], br = X.qBright / (1 + X.qDim * Math.max(0, n - 1)); let cx = 0, cy = 0;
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
  const sc = 1 + X.qHitPer * n; svLog('qimpact', n); svHits.push({ s0: state(u), P, d, t: env.NOW, sc, T: n ? X.qHitTime : X.hitTime, sh: svFrags(n ? Math.min(X.qFragMax, X.fragMin + 1 + Math.ceil(n * .6)) : 0, sc), q: n }); }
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
  svBy(svStateOf(byId)); VX.servo('slug', { x: H[0], y: H[1], z: H[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav }); svLights.push({ x: H[0], y: H[1], r: 46, a: .08 }); }
/* it landed (servoland) or was lost (servolost). The impact is where the shot really meets the target now: its near side at the chest, along the slug's line */
function svEnd(u, e, hit) { svLog(hit ? 'land' : 'lost'); let best = null, bd = 1e9; for (const [id, o] of svSlugs) if (o.by === u.id && o.q && !o.fade) { const d = Math.hypot(o.q.x - e.x, o.q.y - e.y); if (d < bd) { bd = d; best = [id, o]; } }
  if (!hit) { if (best) best[1].fade = env.NOW; return; }
  const t = unitOf(e.t), o = best && best[1]; if (best) svSlugs.delete(best[0]);
  const [tx, ty] = t ? (env.POS ? env.POS(t) : [t.x, t.y]) : [e.x, e.y], rr = ((t && t.r) || 30) * .5, from = o ? o.O : [u.x, u.y, 112];
  let d = o && o.d; const hz = d ? d.slice() : v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0], f = Math.hypot(hz[0], hz[1]) || 1, hx = hz[0] / f, hy = hz[1] / f;
  const P = [tx - hx * rr, ty - hy * rr, (t && t.kind ? chest(t) : 110) * Vfx.SV.aim]; if (!d) d = v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || [hx, hy, 0];
  svLog('impact'); svHits.push({ s0: state(u), P, d, t: env.NOW, sh: svFrags() }); }
/* the fragments of one impact: 3 to 5, thrown mostly sideways and back toward Servo, each its own size and speed */
function svFrags(want = 0, sc = 1) { const X = Vfx.SV, n = want || X.fragMin + Math.floor(Math.random() * (X.fragMax - X.fragMin + 1)), side = Math.random() < .5 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) { const s = (i % 2 ? -1 : 1) * side, a = s * (X.fragAngle[0] + Math.random() * (X.fragAngle[1] - X.fragAngle[0])) * RAD, big = i === 0 ? 1 : .65 + Math.random() * .35;
    out.push({ a, v: X.fragSpeed * (.7 + Math.random() * .6) * (1.15 - .3 * big) * Math.sqrt(sc), up: (Math.random() - .3) * 260, len: X.fragLen * big * sc, wide: X.fragWide * big * Math.sqrt(sc), at: X.fragStart + Math.random() * .012 }); } return out; }
/* every picture after the shots: impacts, fragments, slugs fading out, and nothing left behind */
function svAfter() { const X = Vfx.SV; svWAfter(); if (svRs.length) svRAfter();
  for (const [id, o] of svSlugs) { if (o.seen === env.NOW) continue; svBy(svStateOf(o.by)); if (o.fade != null && o.head) { const k = (env.NOW - o.fade) / .08; if (k < 1) { VX.servo('slug', { x: o.head[0], y: o.head[1], z: o.head[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav * (1 - k), k }); continue; } } if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svSlugs.delete(id); }
  for (let i = svPend.length - 1; i >= 0; i--) if (env.NOW - svPend[i].t > .4) svPend.splice(i, 1);
  for (const [id, o] of svQs) { if (o.seen === env.NOW) continue; svBy(svStateOf(o.by)); if (o.fade != null && o.heads) { const k = (env.NOW - o.fade) / .08; if (k < 1) { for (const h of o.heads) VX.servo('slug', { x: h.H[0], y: h.H[1], z: h.H[2], dx: h.d[0], dy: h.d[1], dz: h.d[2], trav: h.tr * (1 - k), k, half: X.qHalf, core: X.qCore, tail: X.qTail, glow: o.n >= 4 ? X.qGlow : 1 }); continue; } } if (o.seen == null || env.NOW - o.seen > .15 || o.fade != null) svQs.delete(id); }
  for (let i = svPendQ.length - 1; i >= 0; i--) if (env.NOW - svPendQ[i].t > .4) svPendQ.splice(i, 1);
  for (let i = svHits.length - 1; i >= 0; i--) { const h = svHits[i], HT = h.T || X.hitTime, a = env.NOW - h.t, d = h.d, at = a * X.hitTime / HT; if (a > HT) { svHits.splice(i, 1); continue; } svBy(h.s0);
    VX.servo('hit', { x: h.P[0], y: h.P[1], z: h.P[2], dx: d[0], dy: d[1], dz: d[2], k: a / HT, seed: h.sh.length, scale: h.sc || 1, pal: h.pal }); if (!h.pal) svLights.push({ x: h.P[0], y: h.P[1], r: 90 * (1 + .45 * ((h.sc || 1) - 1)), a: (.2 + .04 * (h.q || 0)) * Math.max(0, 1 - at / .09) });
    const hl = Math.hypot(d[0], d[1]) || 1, bx = -d[0] / hl, by = -d[1] / hl; /* back toward Servo, flat */
    for (const q of h.sh) { const t = at - q.at; if (t < 0) continue; const c = Math.cos(q.a), sn = Math.sin(q.a), vx = (bx * c - by * sn) * q.v, vy = (bx * sn + by * c) * q.v, go = (1 - Math.exp(-X.fragDrag * t)) / X.fragDrag, sh = 1 - Math.min(1, Math.max(0, (at - X.fragShrink) / (X.hitTime - X.fragShrink)));
      if (sh > 0) VX.servo('shard', { pal: h.pal, x: h.P[0] + vx * go, y: h.P[1] + vy * go, z: h.P[2] + q.up * go, dx: vx, dy: vy, dz: q.up * .3, k: 1 - sh, len: q.len * (.55 + .45 * sh), wide: q.wide * sh ** .5 }); } } }
/* the light they throw on the street, drawn with the ground marks (game.js) so people stand in front of it */
/* his shadow, on the street under everybody. The plain disc everyone gets hides under his hull, so his has his own shape: the hull, a darker patch under each tire, and the arm. Moved a little to the lower right, away from the light on him.
   From the rig of the picture before, moved to where he is now. k: 1 on the ground, less when he is thrown up. False: he has not been drawn yet, or wears the old paint */
function svShade(p, u, x, y, k) { const s = state(u), r = s && s.rig, h = r && r.hull; if (!h || ServoLook.get('material') === 'old') return false;
  const c = Math.cos(h[2]), n = Math.sin(h[2]), at = (a, b, dx, dy) => [x + (a * c - b * n) * k + dx, y + (a * n + b * c) * k + dy], cut = (a, b, w, l, q, dx, dy) => p.poly([[-w + q, -l], [w - q, -l], [w, -l + q], [w, l - q], [w - q, l], [-w + q, l], [-w, l - q], [-w, -l + q]].map(v => at(a + v[0], b + v[1], dx, dy))), ink = '#070817';
  cut(0, 0, 90, 90, 26, 13, -15); p.fill(ink, .2 * k); cut(0, 0, 76, 80, 18, 7, -9); p.fill(ink, .34 * k); // a soft edge, then the dark
  for (const a of [-62, 62]) for (const b of [-44, 44]) { cut(a, b, 19, 31, 8, 5, -8); p.fill(ink, .4 * k); }
  const J = [[x, y, 90], r.elbow, r.wrist, r.muzzle].map((q, i) => i ? [q[0] - h[0] + x + q[2] * .1, q[1] - h[1] + y - q[2] * .12] : [x + 9, y - 11]), W = [19, 17, 20]; // the arm: one strip for each link, and a round one for the head
  for (let i = 0; i < 3; i++) { const [a, b] = [J[i], J[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 4) continue; if (i === 2) { p.circ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 41, 14); p.fill(ink, .2 * k); continue; } const m = W[i], e = W[i + 1], px = -dy / l, py = dx / l; p.poly([[a[0] + px * m, a[1] + py * m], [b[0] + px * e, b[1] + py * e], [b[0] - px * e, b[1] - py * e], [a[0] - px * m, a[1] - py * m]]); p.fill(ink, .2 * k); }
  return true; }
function svPools(p) { for (const l of svLights) for (const [f, a] of [[1, .3], [.62, .35], [.32, .4]]) { p.circ(l.x, l.y, l.r * f, 20); p.fill(l.c || '#55f5ff', l.a * a); } }

return { svTar, svTrisTo, svLog, stub, svSlug, svQ, get svLights() { return svLights; }, set svLights(v) { svLights = v; }, svAfter, svPools, svShade, svFire, svEndQ, svEnd, svW }; };
