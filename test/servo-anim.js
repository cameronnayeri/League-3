'use strict';
/* Servo's motion (ServoAnim in public/servo.js): IK, springs, recoil, idle and the held muzzle, run without a page.
   node test/servo-anim.js */
require('../public/servo.js');
const A = globalThis.ServoAnim, RIG = globalThis.ServoRig, D = RIG.D, RAD = Math.PI / 180;
const DEFAULT = A.ANIM.recoil; A.preset('a'); // the stage 2B checks below were written for A
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const fin = o => JSON.stringify(o, (k, v) => typeof v === 'number' && !Number.isFinite(v) ? (bad++, 'NaN') : v) && true;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hull = { hd: 0, pitch: 0, roll: 0, drop: 0, yaw: 0, up: D.upper, fo: D.fore };

/* 1. IK gives back the pose it came from, for poses in its folded branch */
let worst = 0, n = 0;
for (let i = 0; i < 4000; i++) { const r = k => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const q = { ...hull, yaw: (r(1) - .5) * 5, sh: (10 + 140 * r(2)) * RAD, el: -(25 + 130 * r(3)) * RAD, wr: (r(4) - .5) * 120 * RAD, hd: (r(5) - .5) * 6 };
  const g = A.rigOf(q, 100, -50, 0), pitch = q.sh + q.el + q.wr, yw = q.hd + q.yaw, h = (g.muzzle[0] - 100) * -Math.sin(yw) + (g.muzzle[1] + 50) * Math.cos(yw);
  if (h < 75) continue; n++; // the muzzle in front of the turret: the arm never folds over backward
  const J = A.solve({ ...q, yaw: q.yaw + .3 }, g.muzzle, pitch, 100, -50, 0), back = A.rigOf({ ...q, ...J }, 100, -50, 0); worst = Math.max(worst, dist(back.muzzle, g.muzzle)); }
ok(worst < .01, `IK puts the muzzle back where the pose had it, ${n} poses, worst ${worst.toExponential(1)} units`);
const idle = RIG.VERS.c.poses.idle, J0 = A.solve(hull, RIG.rig(idle, 0, 0, 0, 0).muzzle, (idle.sh + idle.el + idle.wr) * RAD, 0, 0, 0);
ok([J0.sh / RAD - 118, J0.el / RAD + 133, J0.wr / RAD - 19].every(v => Math.abs(v) < .01), `IK finds the approved idle angles 118, -133, 19 (got ${[J0.sh, J0.el, J0.wr].map(v => (v / RAD).toFixed(2))})`);

/* 2. targets it cannot reach: far, on the axis, under the street, behind. Always finite and inside the limits */
const L = A.LIM, inLim = J => J.sh >= L.sh[0] - 1e-9 && J.sh <= L.sh[1] + 1e-9 && J.el >= L.el[0] - 1e-9 && J.el <= L.el[1] + 1e-9 && J.wr >= L.wr[0] - 1e-9 && J.wr <= L.wr[1] + 1e-9;
let fine = true; for (const M of [[0, 5000, 90], [0, 0, 300], [0, 0, 92], [0, 0, -400], [0, -900, 0], [1e-9, 1e-9, 1e-9], [40, 20, 5000]]) for (const p of [-1.5, 0, 1.5]) { const J = A.solve(hull, M, p, 0, 0, 0); fine = fine && Object.values(J).every(Number.isFinite) && inLim(J); }
ok(fine, 'targets out of reach, on the turning axis or under the street give finite joints inside their limits');

/* 3. a target moving smoothly through hard places never makes a joint jump (no elbow flip, no spin round) */
let jump = 0, prev = null, q = { ...hull };
for (let i = 0; i <= 3000; i++) { const t = i / 3000, a = t * Math.PI * 4, rr = 30 + 380 * Math.abs(Math.sin(t * 7)), M = [Math.cos(a) * rr, Math.sin(a) * rr, 40 + 260 * t], J = A.solve(q, M, Math.sin(t * 9) * .6, 0, 0, 0);
  if (prev) jump = Math.max(jump, Math.abs(J.el - prev.el), Math.abs(J.sh - prev.sh)); Object.assign(q, J); prev = J; }
ok(jump < 6 * RAD, `a target dragged round and through the axis and past full reach: biggest jump between steps ${(jump / RAD).toFixed(2)} degrees`);

/* a scripted fight: he drives, stops, turns, and fires at set times, at a target that moves */
function play(dt, opt = {}) { const a = A.make('servo-test'), out = [], T = opt.T || 6, fires = opt.fires || [0.5, 0.9, 1.3, 1.7, 2.1, 2.5, 2.9, 3.3];
  let next = 0, F = 0, kicks = 0;
  for (let i = 0; i * dt <= T + 1e-9; i++) { const t = i * dt; const x = t < 2 ? 330 * t : t < 3 ? 660 - 200 * (t - 2) : 460 + 120 * Math.sin(t), y = t < 4 ? 0 : 100 * (t - 4), lit = Math.min(6, Math.floor(t * 2));
    while (next < fires.length && fires[next] <= t + 1e-9) { if (A.fire(a, { ap: next % Math.max(1, lit), t: { id: 7 }, mode: 'bolt', emp: 0 }, t)) kicks++; next++; }
    const o = A.step(a, { x, y, z: 0, face: Math.atan2(-1, 0) * 0, tgt: opt.noTarget ? null : [900, 300 * Math.sin(t * .4), 95], lit, sen: 0, t }, dt);
    if (Math.abs(t * 30 - Math.round(t * 30)) < 1e-6) out.push({ t, m: o.rig.muzzle.slice(), q: { ...a.q } }); }
  return { out, kicks, a }; }
/* 4. the same at 30, 60 and 120 pictures a second */
const r30 = play(1 / 30), r60 = play(1 / 60), r120 = play(1 / 120);
let dev = 0; for (let i = 0; i < r30.out.length; i++) dev = Math.max(dev, dist(r30.out[i].m, r60.out[i].m), dist(r120.out[i].m, r60.out[i].m));
ok(dev < 3, `the muzzle follows the same path at 30, 60 and 120 pictures a second, furthest apart ${dev.toFixed(2)} units`);
ok(fin(r30.out) && fin(r120.out), 'nothing became NaN');

/* 5. paused: pictures with no time change nothing */
{ const a = A.make('p'); let o; for (let i = 0; i < 60; i++) o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: i / 60 }, 1 / 60);
  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, 1); const o1 = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: 1 }, 1 / 60), m1 = o1.rig.muzzle.slice();
  let same = true; for (let i = 0; i < 30; i++) { const o2 = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: 1 }, 0); same = same && dist(o2.rig.muzzle, m1) < 1e-9; }
  ok(same, 'while paused the arm holds still, even in the middle of a kick'); }

/* 6. one kick per shot. The same shot seen twice in 30 ms is one; a Q 83 ms after a bolt is a second kick */
{ const a = A.make('k'); A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 6, sen: 0, t: 0 }, 1 / 60);
  const t = { id: 3 }; A.fire(a, { ap: 0, t, mode: 'bolt' }, 1); A.fire(a, { ap: 0, t, mode: 'bolt' }, 1.01); const k1 = a.kicks.length; A.fire(a, { ap: 1, t, mode: 'bolt', emp: 1, used: 6 }, 1.083);
  ok(k1 === 1 && a.kicks.length === 2, `a shot and its echo give one kick (${k1}), the Q right after gives a second (${a.kicks.length})`); }

/* 7. the kick at six emitters, 400 ms apart: a clear kick, mostly settled before the next shot */
function kickAt(every, lit) { const a = A.make('r'), I = t => ({ x: 0, y: 0, z: 0, face: 0, tgt: [450, 0, 95], lit, sen: 0, t }), dt = 1 / 120; let t = 0;
  for (; t < 3; t += dt) A.step(a, I(t), dt); A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, t); for (const e = t + every; t < e - 1e-9; t += dt) A.step(a, I(t), dt); A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, t); // the shot before sets the rhythm
  const rest = A.step(a, I(t), 0).rig.muzzle.slice(); let peak = 0, peakT = 0, settle = null; const path = [];
  for (let s = 0; s < every; s += dt) { const m = A.step(a, I(t + s), dt).rig.muzzle, d = dist(m, rest); path.push(d); if (d > peak) { peak = d; peakT = s; } }
  for (let i = path.length - 1; i >= 0; i--) if (path[i] > .1 * peak) { settle = (i + 1) * dt; break; }
  return { peak, peakT, settle, end: path[path.length - 1] }; }
const k6 = kickAt(.4, 6), k0 = kickAt(1 / .85, 0);
ok(k6.peak > 10 && k6.settle < .3, `at 6 emitters (400 ms): kicks ${k6.peak.toFixed(1)} units at ${(k6.peakT * 1000).toFixed(0)} ms, within 10% by ${(k6.settle * 1000).toFixed(0)} ms, ${k6.end.toFixed(2)} off when the next shot leaves`);
ok(k0.peak > 10 && Math.abs(k6.peak - k0.peak) < .4 * k0.peak, `at 0 emitters (1176 ms): kicks ${k0.peak.toFixed(1)} units, within 10% by ${(k0.settle * 1000).toFixed(0)} ms, so fast shooting keeps a full kick`);

/* 8. a jump (respawn, teleport) starts the motion over: nothing is carried across */
{ const a = A.make('t'); for (let i = 0; i < 60; i++) A.step(a, { x: i * 5, y: 0, z: 0, face: 0, tgt: [600, 0, 95], lit: 6, sen: 0, t: i / 60 }, 1 / 60);
  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, 1); const o = A.step(a, { x: 5000, y: 5000, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t: 1.1 }, 1 / 60);
  ok(Math.hypot(...a.r) < 1e-9 && Math.hypot(...a.vel) < 1e-9 && dist(o.rig.muzzle, A.rigOf({ ...a.q }, 5000, 5000, 0).muzzle) < 1e-6 && a.c === 0, 'after a jump of 5000 units there is no kick, speed or combat left over'); }

/* 9. E: the arm is straight out at 320 and turns with the sweep */
{ const a = A.make('e'); A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t: 0 }, 1 / 60); let r = 0;
  for (let i = 0; i < 24; i++) { const g = i / 24 * Math.PI * 2, o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: null, lit: 0, sen: 0, sweep: { g }, t: i / 60 }, 1 / 60); r = Math.max(r, Math.abs(Math.hypot(o.rig.muzzle[0], o.rig.muzzle[1]) - 320)); }
  ok(r < .01, `E: the muzzle stays 320 from the middle through the whole turn (off by at most ${r.toFixed(3)})`); }

/* 10. the held muzzle: driving toward the target in a fight, the muzzle moves much less than the chassis */
{ const a = A.make('s'), dt = 1 / 120; let t = 0, x = 0; for (; t < 2; t += dt) A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t }, dt);
  const m0 = A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t }, 0).rig.muzzle.slice();
  for (let s = 0; s < .15; s += dt) { x += 330 * dt; A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t: t + s }, dt); }
  const m1 = a.rig.muzzle; ok(dist(m0, m1) < .45 * x, `a short step of ${x.toFixed(0)} units toward the target moves the muzzle ${dist(m0, m1).toFixed(1)}`);
  A.ANIM.stab = 0; const b = A.make('s'); let xb = 0; for (t = 0; t < 2; t += dt) A.step(b, { x: xb, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t }, dt);
  const n0 = b.rig.muzzle.slice(); for (let s = 0; s < .15; s += dt) { xb += 330 * dt; A.step(b, { x: xb, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t: t + s }, dt); }
  ok(dist(n0, b.rig.muzzle) > .9 * xb, `with the held muzzle off it moves with the chassis (${dist(n0, b.rig.muzzle).toFixed(1)})`); A.ANIM.stab = 1; }

/* 11. idle: long stillness and glances that differ, never the same loop */
{ const a = A.make('idle-1'), dt = 1 / 60; let still = 0, moved = 0, last = null; const yaws = [];
  for (let t = 0; t < 40; t += dt) { const o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t }, dt), m = o.rig.muzzle; if (last) { if (dist(m, last) < .01) still += dt; else moved += dt; } last = m.slice(); yaws.push(a.q.yaw); }
  const looks = new Set(); for (let i = 1; i < yaws.length - 1; i++) if (Math.abs(yaws[i]) > .2 && Math.abs(yaws[i]) >= Math.abs(yaws[i - 1]) && Math.abs(yaws[i]) >= Math.abs(yaws[i + 1])) looks.add(Math.round(yaws[i] / RAD));
  ok(still > 15 && moved > 5 && looks.size >= 3, `40 s of idle: ${still.toFixed(1)} s completely still, ${moved.toFixed(1)} s moving, ${looks.size} different glances (${[...looks].join(', ')} degrees)`); }

/* 12. the lens a shot leaves from is the animated one, taken before the kick */
{ const a = A.make('f'); const o = A.step(a, { x: 10, y: 20, z: 0, face: 0, tgt: [400, 0, 95], lit: 6, sen: 0, t: 0 }, 1 / 60); const f = A.fire(a, { ap: 4, t: { id: 1 }, mode: 'bolt' }, .1);
  ok(Math.hypot(f.x - o.rig.ap[4].x, f.y - o.rig.ap[4].y, f.z - o.rig.ap[4].z) < 1e-9, 'a shot leaves from lens 4 exactly where the animated model has it'); }

/* 13. swerve drive: modules steer and roll from v + w x r, reverse by rolling backward, take about 80 ms for 90 degrees, keep their angle at rest */
function drive(plan, opt = {}) { const a = A.make('sw'), dt = opt.dt || 1 / 120, log = []; let x = 0, y = 0, face = 0;
  for (let i = 0; i * dt <= plan[plan.length - 1][0] + 1e-9; i++) { const t = i * dt; let s = plan[0]; for (const p of plan) if (p[0] <= t + 1e-9) s = p; x += s[1] * dt; y += s[2] * dt; if (Math.hypot(s[1], s[2]) > 1) face = Math.atan2(-s[1], s[2]);
    const o = A.step(a, { x, y, z: 0, face, tgt: opt.tgt || null, lit: 6, sen: 0, t }, dt); log.push({ t, s: a.mods.map(m => m.s), f: a.mods.map(m => m.f), roll: a.mods.map(m => m.roll), hd: a.hd, pitch: a.pitch, roll2: a.roll, bones: o.bones }); }
  return { a, log }; }
{ const V = 330, { log } = drive([[0, 0, V], [1, 0, -V], [1.3, 0, 0], [1.6, V, 0], [2.6, 0, 0]]), at = t => log.find(l => l.t >= t - 1e-9);
  const fwd = at(.9), back = at(1.25), side = at(2.5), rest = at(2.6);
  ok(fwd.s.every(v => Math.abs(v) < 1e-6), 'driving forward: all four modules straight');
  ok(back.s.every(v => Math.abs(v) < 1e-6) && back.f.every(v => v === 1) && back.roll[0] > fwd.roll[0], 'backing up: no module turns round, all roll the other way');
  ok(side.s.every(v => Math.abs(Math.abs(A.wrapA(v)) - Math.PI / 2) < .02), 'strafing sideways: every module steered 90 degrees, the chassis did not turn (' + (side.hd / RAD).toFixed(1) + ' degrees)');
  const t90 = log.find(l => l.t > 1.6 && l.s.every(v => Math.abs(Math.abs(A.wrapA(v)) - Math.PI / 2) < 5 * RAD)).t - 1.6;
  ok(t90 > .05 && t90 < .14, `90 degrees of steering takes ${(t90 * 1000).toFixed(0)} ms`);
  ok(log.filter(l => l.t > 2.6 - 1e-9).every(l => l.s.every((v, i) => Math.abs(v - rest.s[i]) < 1e-9)), 'stopped: the modules keep their angle'); }
{ const { a, log } = drive([[0, 0, 330], [3, 0, 0]], { dt: 1 / 60 }), m = a.mods[0], r = m.roll * 25; ok(Math.abs(Math.abs(r) - 984.5) < .01, `the wheels roll exactly the distance travelled after the first picture, 984.5 units (${Math.abs(r).toFixed(2)})`); }
{ const L = [[0, 330, 0]]; for (let i = 1; i < 10; i++) L.push([i * .25, i % 2 ? -330 : 330, 0]); L.push([2.5, 0, 0]); const { log } = drive(L);
  const hd = Math.max(...log.map(l => Math.abs(A.wrapA(l.hd - log[0].hd)))); ok(hd < 3 * RAD, `ten quick reversals: the chassis turns at most ${(hd / RAD).toFixed(1)} degrees, the modules never turn round (most ${(Math.max(...log.map(l => Math.max(...l.s.map(Math.abs)))) / RAD).toFixed(0)} degrees)`); }
{ const { log } = drive([[0, -233, 233], [4, 0, 0], [6, 0, 0]]), e = log[log.length - 1]; ok(Math.abs(e.hd / RAD - 45) < 3, `four seconds of steady diagonal travel turn the chassis to it (${(e.hd / RAD).toFixed(1)} of 45 degrees)`); }
/* suspension: 2 to 4 degrees, the wheels and their steering stay on the street, the IK still puts the muzzle where it was asked */
{ const { log } = drive([[0, 0, 330], [1, 0, 0], [1.6, 330, 0], [2.6, 0, 0], [3.4, 0, 0]]), P = Math.max(...log.map(l => Math.abs(l.pitch))) / RAD, Rr = Math.max(...log.map(l => Math.abs(l.roll2))) / RAD;
  ok(P > 2 && P < 4 && Rr > 2 && Rr < 4, `the hull leans ${P.toFixed(1)} degrees forward and back, ${Rr.toFixed(1)} sideways`);
  ok(log.every(l => !l.bones.base && ['FL', 'FR', 'BL', 'BR'].every(w => l.bones['steer' + w][5] === 0 && l.bones['wheel' + w][5] === 0)), 'the wheel modules hang from base, which never moves: always on the street'); }
{ const a = A.make('fight'), dt = 1 / 120; let x = 0, y = 0, hdMax = 0; const T = [0, 450, 95];
  for (let i = 0; i < 720; i++) { const t = i * dt, ang = -Math.PI / 2 + .6 * Math.sin(t * 2.4); x = T[0] + Math.cos(ang) * 420 + (i % 60 < 30 ? 40 : -40) * 0; y = T[1] + Math.sin(ang) * 420; A.step(a, { x, y, z: 0, face: 0, tgt: T, lit: 6, sen: 0, t }, dt); if (t > 1) hdMax = Math.max(hdMax, Math.abs(A.wrapA(a.hd))); }
  ok(hdMax < 30 * RAD, `orb walking round a target: the chassis heading stays within ${(hdMax / RAD).toFixed(1)} degrees`); }
{ const a = A.make('ik'), dt = 1 / 120; let worst = 0; for (let i = 0; i < 400; i++) { const t = i * dt, x = i < 200 ? 330 * t : 330 * 200 * dt; const o = A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [900, 0, 95], lit: 6, sen: 0, t }, dt), d = o.dbg; if (d) worst = Math.max(worst, dist(o.rig.muzzle, d.aim)); }
  ok(worst < .5, `with the hull leaning, the muzzle is still exactly where the IK was asked (off by at most ${worst.toFixed(3)})`); }

ok(DEFAULT === 'b' && A.PRESETS.a && A.PRESETS.c, `recoil B is the default, A and C are kept (default ${DEFAULT})`);
/* the cleanup pass: recoil presets, Q and R heavier, kicks that never change once fired, E in and out, losing and switching targets */
const ANIM0 = { ...A.ANIM };
function kick(pre, o = {}) { Object.assign(A.ANIM, ANIM0); A.preset(pre); const a = A.make('k'), dt = o.dt || 1 / 240, rows = [];
  for (let i = 0; i * dt < 1.4; i++) { const t = i * dt; for (const f of o.at || [.5]) if (Math.abs(t - f) < dt / 2) A.fire(a, { ap: 0, t: { id: 1 }, mode: o.laser ? 'laser' : 'bolt', laser: o.laser, emp: o.emp ? 1 : 0, used: o.emp ? 6 : 0 }, t);
    const ev = o.everyAt && t > o.everyAt[0] ? o.everyAt[1] : .4; A.step(a, { x: 0, y: 0, z: 0, face: -Math.PI / 2, tgt: [600, 0, 95], lit: 6, every: ev, sen: o.laser ? 5 : 0, t }, dt);
    if (t >= .5 - 1e-9) rows.push({ t: t - .5, r: Math.hypot(...a.r), el: a.q.el, m: a.rig ? a.rig.muzzle : null }); }
  const at = ms => rows.find(x => x.t >= ms / 1000 - 1e-6).r, peak = Math.max(...rows.map(x => x.r)); return { rows, at, peak }; }
{ const a = kick('a'), b = kick('b'), c = kick('c'), q = kick('a', { emp: 1 }), r = kick('a', { laser: 1 }), rq = kick('a', { laser: 1, emp: 1 }), cq = kick('c', { emp: 1, laser: 1 });
  ok(Math.abs(a.peak - 17.1) < 1, `preset A is stage 2B's recoil: it peaks at ${a.peak.toFixed(1)} units`);
  ok(b.peak > 2 * a.peak && b.at(400) < 1, `preset B is the old slider maximum: peaks at ${b.peak.toFixed(1)}, settled at 400 ms (${b.at(400).toFixed(2)})`);
  const pk = c.rows.reduce((m, x) => x.r > m.r ? x : m);
  ok(pk.t > .025 && pk.t < .055 && c.at(80) > .85 * c.peak && c.at(180) < .15 * c.peak && c.at(400) < .03 * c.peak,
    `preset C: sharp kick to ${Math.round(pk.t * 1000)} ms, held at 80 ms (${(c.at(80) / c.peak * 100).toFixed(0)}%), back by 180 ms (${(c.at(180) / c.peak * 100).toFixed(0)}%), settled at 400 ms (${(c.at(400) / c.peak * 100).toFixed(1)}%)`);
  const over = Math.max(...c.rows.filter(x => x.t > .17 && x.t < .26).map(x => x.r)); ok(over > .02 * c.peak && over < .2 * c.peak, `preset C overshoots a little between 180 and 240 ms (${(over / c.peak * 100).toFixed(0)}%)`);
  ok(q.peak > 1.8 * a.peak && rq.peak > q.peak && r.peak > a.peak, `heavier in order: plain ${a.peak.toFixed(0)}, R ${r.peak.toFixed(0)}, Q ${q.peak.toFixed(0)}, R and Q ${rq.peak.toFixed(0)}`);
  ok(Math.max(rq.peak, cq.peak) <= A.ANIM.kickMax + 1e-6, `the strongest kick stays under ${A.ANIM.kickMax} units (${cq.peak.toFixed(1)} in preset C with R and Q)`);
  const el = k => k.rows[0].el - Math.min(...k.rows.map(x => x.el)); ok(el(q) > 1.5 * el(a), `Q folds the elbow more: ${(el(q) / RAD).toFixed(0)} degrees against ${(el(a) / RAD).toFixed(0)}`);
  ok(q.at(400) < 3 && rq.at(400) < 3, `Q recovers before the next shot at full speed (400 ms): ${q.at(400).toFixed(2)} and ${rq.at(400).toFixed(2)} units left`); }
{ const b = kick('b'), sn = kick('s'), pk = sn.rows.reduce((m, x) => x.r > m.r ? x : m), bp = b.rows.reduce((m, x) => x.r > m.r ? x : m), over = Math.max(...sn.rows.filter(x => x.t > .16 && x.t < .3).map(x => x.r));
  ok(A.PRESETS.s && pk.t >= .02 && pk.t <= .036 && Math.abs(pk.r - bp.r) < .06 * bp.r && sn.at(150) < .15 * pk.r && over < .1 * pk.r && sn.at(390) < .03 * pk.r,
    `preset B snap: peaks at ${Math.round(pk.t * 1000)} ms (B at ${Math.round(bp.t * 1000)} ms), ${pk.r.toFixed(1)} units against B's ${bp.r.toFixed(1)}, ${(sn.at(150) / pk.r * 100).toFixed(0)}% left at 150 ms, settle at most ${(over / pk.r * 100).toFixed(0)}%, settled before the next shot`); }
{ const x = kick('b'), y = kick('b', { everyAt: [.52, .2] }); let d = 0; x.rows.forEach((p, i) => d = Math.max(d, Math.abs(p.r - y.rows[i].r)));
  ok(d < 1e-9, `a kick already moving never changes when his attack speed does (the old maximum's glitch): differs by ${d.toExponential(1)}`); }
for (const pre of ['a', 'b', 'c', 's']) { const s = [1 / 30, 1 / 60, 1 / 120].map(dt => kick(pre, { dt, at: [.5, .9] })); let d = 0;
  for (const ms of [1, 2, 3, 6, 9, 13, 15, 21].map(k => k * 1000 / 30)) d = Math.max(d, ...s.map(k => Math.abs(k.at(ms) - s[2].at(ms))));
  ok(d < 1.5, `preset ${pre.toUpperCase()}: the same kick at 30, 60 and 120 pictures a second, apart by at most ${d.toFixed(2)}`); }
Object.assign(A.ANIM, ANIM0);
/* E: the wind up unfolds into the exact start of the sweep, and leaving it carries on smoothly */
{ const a = A.make('e'), dt = 1 / 60, g0 = 1.1, d = .2, T = .4; let prev = null, jump = 0, atStart = null, first = null;
  for (let i = 0; i < 120; i++) { const t = i * dt, tw = t - .3, ts = tw - d; const windE = tw >= 0 && ts < 0 ? { g: g0, k: tw / d } : null, sweep = ts >= 0 && ts < T ? { g: g0 + Math.PI * 2 * ts / T } : null;
    const o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: t < .3 || ts >= T ? [500, 300, 95] : null, lit: 6, sen: 0, windE, sweep, t }, dt), m = o.rig.muzzle;
    if (windE && windE.k > 1 - dt / d - 1e-9) atStart = m.slice(); if (sweep && !first) first = m.slice();
    if (prev && !(sweep && prev.s)) { const st = dist(m, prev.m); if (!(sweep && !prev.s)) jump = Math.max(jump, st); } prev = { m: m.slice(), s: !!sweep }; }
  ok(atStart && first && dist(atStart, first) < 60, `the wind up ends where the sweep begins (the last frames ${atStart && dist(atStart, first).toFixed(1)} units apart, one frame of the sweep's turn)`);
  ok(jump < 85, `into and out of E the muzzle never moves faster than the sweep itself (83 units a frame): biggest step ${jump.toFixed(1)}`); }
/* losing a target: the head keeps its aim a moment, then comes back with no snap; a target behind him while he drives away stays tracked */
{ const a = A.make('lose'), dt = 1 / 60; let held = null, snap = 0, prev = null;
  for (let i = 0; i < 180; i++) { const t = i * dt, tgt = t < 1 ? [-200, -700, 95] : null; A.step(a, { x: 0, y: 330 * t, z: 0, face: 0, tgt, lit: 6, sen: 0, t }, dt);
    if (Math.abs(t - 1.2) < dt / 2) held = a.aimY; if (prev != null) snap = Math.max(snap, Math.abs(A.wrapA(a.aimY - prev))); prev = a.aimY; }
  const want = Math.atan2(200, -700 - 330 * 1); ok(held != null && Math.abs(A.wrapA(held - a.lastAim)) < .05, `after losing the target it keeps the last aim for ${A.ANIM.retain} s`);
  ok(snap < 12 * RAD, `driving away from a target behind him and then losing it, the head never snaps: at most ${(snap / RAD).toFixed(1)} degrees a frame`); }
{ const a = A.make('switch'), dt = 1 / 120; let set = null, over = 0;
  for (let i = 0; i < 160; i++) { const t = i * dt, tgt = t < .5 ? [600, 0, 95] : [0, 600, 95], want = t < .5 ? Math.atan2(-600, 0) : Math.atan2(0, 600);
    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt, lit: 6, sen: 0, t }, dt); if (t > .5) { const e = A.wrapA(a.aimY - want); if (set == null && Math.abs(e) < 2 * RAD) set = t - .5; if (set != null) over = Math.max(over, Math.abs(e)); } }
  ok(set != null && set < .3 && over < 6 * RAD, `switching targets 90 degrees: on it in ${set && Math.round(set * 1000)} ms, with a settle of at most ${(over / RAD).toFixed(1)} degrees`); }

/* W: the arm draws back while it charges, then kicks on release, with no jump, and settles */
{ const a = A.make('w'), dt = 1 / 60; let prev = null, jump = 0, back = 0, after = 0;
  for (let i = 0; i < 120; i++) { const t = i * dt; if (i === 30) A.charge(a, .35, t); if (i === 51) A.release(a, t);
    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [600, 0, 95], lit: 3, sen: 0, t }, dt); const r = Math.hypot(...a.r);
    if (i === 50) back = r; if (i === 119) after = r; if (prev) jump = Math.max(jump, Math.abs(r - prev)); prev = r; }
  ok(back > 10 && after < 1 && jump < 20, `W (a kick moves up to 20 a frame): drawn back ${back.toFixed(1)} units at release, ${after.toFixed(2)} left a second later, at most ${jump.toFixed(1)} a frame`); }

/* close range (stage 2B.2): a target walking straight through him. Near, the barrel looks steeply down at it and aims true; joints stay inside their limits,
   nothing jumps between frames when no shot fires, and far away the pose is the one it always was */
{ const a = A.make('close'), L = A.LIM; let steep = 0, err = 0, inside = true, jump = 0, prev = null, farPitch = null;
  for (let i = 0; i <= 720; i++) { const t = i / 60, y = 450 - 900 * t / 12, x = 25 * Math.sin(t * 1.3), D2 = Math.hypot(x, y);
    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [x, y, 95], lit: 6, sen: 0, t, every: .4 }, 1 / 60); const q = a.q, r = a.rig, d = r.dir, m = r.muzzle;
    if (!(q.sh >= L.sh[0] - 1e-9 && q.sh <= L.sh[1] + 1e-9 && q.el >= L.el[0] - 1e-9 && q.el <= L.el[1] + 1e-9 && q.wr >= L.wr[0] - 1e-9 && q.wr <= L.wr[1] + 1e-9)) inside = false;
    if (prev) for (const k of ['sh', 'el', 'wr']) jump = Math.max(jump, Math.abs(q[k] - prev[k])); prev = { ...q };
    if (D2 > 70 && D2 < 160 && y > 0) { steep = Math.max(steep, -Math.asin(d[2]) / RAD); const T = [x - m[0], y - m[1], 95 - 30 - m[2]], n = Math.hypot(...T); err = Math.max(err, Math.acos(Math.min(1, (d[0] * T[0] + d[1] * T[1] + d[2] * T[2]) / n)) / RAD); }
    if (i === 60) farPitch = -Math.asin(d[2]) / RAD; }
  ok(steep > 75, `close up the barrel looks down at the target: ${steep.toFixed(0)} degrees below level at most`);
  ok(err < 16, `between 70 and 160 away it aims at the target's torso within 16 degrees (worst ${err.toFixed(1)})`);
  ok(inside && jump < 6 * RAD, `walking through him every joint stays inside its limits and moves at most 6 degrees a frame (${(jump / RAD).toFixed(1)})`);
  ok(farPitch < 20, `375 away the barrel keeps its usual shallow angle (${farPitch.toFixed(0)} degrees down)`); }

console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
