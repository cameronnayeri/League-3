'use strict';
/* Gimbal's motion (GimbalAnim in public/gimbal.js): IK, springs, recoil, idle and the held muzzle, run without a page.
   node test/gimbal-anim.js */
require('../public/gimbal.js');
const A = globalThis.GimbalAnim;
const RIG = globalThis.GimbalRig;
const D = RIG.D;
const RAD = Math.PI / 180;

let bad = 0;
const ok = (c, m) => {
  console.log((c ? 'ok   ' : 'FAIL ') + m);
  if (!c) bad++;
};

const fin = o =>
  JSON.stringify(o, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? (bad++, 'NaN') : v)) && true;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const SIZE = A.ANIM.size; // how big he is drawn: what A.step gives back is where his parts are at that size, a.q and rigOf are as he was made
const drawn = (q, x, y, z) => A.shrunk(A.rigOf({ ...q }, x / SIZE, y / SIZE, z / SIZE), 0, 0, 0);
const hull = { hd: 0, pitch: 0, roll: 0, drop: 0, yaw: 0, up: D.upper, fo: D.fore };

/* 1. IK gives back the pose it came from, for poses in its folded branch */
let worst = 0,
  n = 0;
for (let i = 0; i < 4000; i++) {
  const r = k => {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  const q = {
    ...hull,
    yaw: (r(1) - .5) * 5,
    sh: (10 + 140 * r(2)) * RAD,
    el: -(25 + 130 * r(3)) * RAD,
    wr: (r(4) - .5) * 120 * RAD,
    hd: (r(5) - .5) * 6
  };
  const g = A.rigOf(q, 100, -50, 0);
  const pitch = q.sh + q.el + q.wr;
  const yw = q.hd + q.yaw;
  const h = (g.muzzle[0] - 100) * -Math.sin(yw) + (g.muzzle[1] + 50) * Math.cos(yw);
  // the muzzle in front of the turret: the arm never folds over backward
  if (h < 75) continue;
  n++;
  const J = A.solve({ ...q, yaw: q.yaw + .3 }, g.muzzle, pitch, 100, -50, 0);
  const back = A.rigOf({ ...q, ...J }, 100, -50, 0);
  worst = Math.max(worst, dist(back.muzzle, g.muzzle));
}
ok(worst < .01, `IK puts the muzzle back where the pose had it, ${n} poses, worst ${worst.toExponential(1)} units`);
const idle = RIG.POSES.idle;
const J0 = A.solve(hull, RIG.rig(idle, 0, 0, 0, 0).muzzle, (idle.sh + idle.el + idle.wr) * RAD, 0, 0, 0);
ok(
  [J0.sh / RAD - 118, J0.el / RAD + 133, J0.wr / RAD - 19].every(v => Math.abs(v) < .01),
  `IK finds the approved idle angles 118, -133, 19 (got ${[J0.sh, J0.el, J0.wr].map(v => (v / RAD).toFixed(2))})`
);

/* 2. targets it cannot reach: far, on the axis, under the street, behind. Always finite and inside the limits */
const L = A.LIM;

const inLim = J =>
  J.sh >= L.sh[0] - 1e-9 &&
  J.sh <= L.sh[1] + 1e-9 &&
  J.el >= L.el[0] - 1e-9 &&
  J.el <= L.el[1] + 1e-9 &&
  J.wr >= L.wr[0] - 1e-9 &&
  J.wr <= L.wr[1] + 1e-9;

let fine = true;
for (const M of [[0, 5000, 90], [0, 0, 300], [0, 0, 92], [0, 0, -400], [0, -900, 0], [1e-9, 1e-9, 1e-9], [40, 20, 5000]]) {
  for (const p of [-1.5, 0, 1.5]) {
    const J = A.solve(hull, M, p, 0, 0, 0);
    fine = fine && Object.values(J).every(Number.isFinite) && inLim(J);
  }
}
ok(fine, 'targets out of reach, on the turning axis or under the street give finite joints inside their limits');

/* 3. a target moving smoothly through hard places never makes a joint jump (no elbow flip, no spin round) */
let jump = 0;
let prev = null;
let q = { ...hull };
for (let i = 0; i <= 3000; i++) {
  const t = i / 3000;
  const a = t * Math.PI * 4;
  const rr = 30 + 380 * Math.abs(Math.sin(t * 7));
  const M = [Math.cos(a) * rr, Math.sin(a) * rr, 40 + 260 * t];
  const J = A.solve(q, M, Math.sin(t * 9) * .6, 0, 0, 0);

  if (prev) jump = Math.max(jump, Math.abs(J.el - prev.el), Math.abs(J.sh - prev.sh));
  Object.assign(q, J);
  prev = J;
}
ok(
  jump < 6 * RAD,
  `a target dragged round and through the axis and past full reach: biggest jump between steps ${(jump / RAD).toFixed(2)} degrees`
);

/* a scripted fight: he drives, stops, turns, and fires at set times, at a target that moves */
function play(dt, opt = {}) {
  const a = A.make('gimbal-test');
  const out = [];
  const T = opt.T || 6;
  const fires = opt.fires || [0.5, 0.9, 1.3, 1.7, 2.1, 2.5, 2.9, 3.3];
  let next = 0,
    F = 0,
    kicks = 0;
  for (let i = 0; i * dt <= T + 1e-9; i++) {
    const t = i * dt;
    const x = t < 2 ? 330 * t : t < 3 ? 660 - 200 * (t - 2) : 460 + 120 * Math.sin(t);
    const y = t < 4 ? 0 : 100 * (t - 4);
    const lit = Math.min(6, Math.floor(t * 2));
    while (next < fires.length && fires[next] <= t + 1e-9) {
      if (A.fire(a, { ap: next % Math.max(1, lit), t: { id: 7 }, mode: 'bolt', emp: 0 }, t)) kicks++;
      next++;
    }
    const o = A.step(
      a,
      {
        x,
        y,
        z: 0,
        face: Math.atan2(-1, 0) * 0,
        tgt: opt.noTarget ? null : [900, 300 * Math.sin(t * .4), 95],
        lit,
        sen: 0,
        t
      },
      dt
    );
    if (Math.abs(t * 30 - Math.round(t * 30)) < 1e-6) {
      out.push({ t, m: o.rig.muzzle.slice(), q: { ...a.q } });
    }
  }
  return { out, kicks, a };
}

/* 4. the same at 30, 60 and 120 pictures a second */
const r30 = play(1 / 30);
const r60 = play(1 / 60);
const r120 = play(1 / 120);

let dev = 0;
for (let i = 0; i < r30.out.length; i++) {
  dev = Math.max(dev, dist(r30.out[i].m, r60.out[i].m), dist(r120.out[i].m, r60.out[i].m));
}

ok(
  dev < 3,
  `the muzzle follows the same path at 30, 60 and 120 pictures a second, furthest apart ${dev.toFixed(2)} units`
);
ok(fin(r30.out) && fin(r120.out), 'nothing became NaN');

/* 5. paused: pictures with no time change nothing */
{
  const a = A.make('p');
  let o;
  for (let i = 0; i < 60; i++) {
    o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: i / 60 }, 1 / 60);
  }

  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, 1);
  const o1 = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: 1 }, 1 / 60);
  const m1 = o1.rig.muzzle.slice();

  let same = true;
  for (let i = 0; i < 30; i++) {
    const o2 = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 3, sen: 0, t: 1 }, 0);
    same = same && dist(o2.rig.muzzle, m1) < 1e-9;
  }

  ok(same, 'while paused the arm holds still, even in the middle of a kick');
}

/* 6. one kick per shot. The same shot seen twice in 30 ms is one; a Q 83 ms after a bolt is a second kick */
{
  const a = A.make('k');
  A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [400, 0, 95], lit: 6, sen: 0, t: 0 }, 1 / 60);

  const t = { id: 3 };
  A.fire(a, { ap: 0, t, mode: 'bolt' }, 1);
  A.fire(a, { ap: 0, t, mode: 'bolt' }, 1.01);
  const k1 = a.kicks.length;
  A.fire(a, { ap: 1, t, mode: 'bolt', emp: 1, used: 6 }, 1.083);

  ok(
    k1 === 1 && a.kicks.length === 2,
    `a shot and its echo give one kick (${k1}), the Q right after gives a second (${a.kicks.length})`
  );
}

/* 7. the kick at six emitters, 400 ms apart: a clear kick, mostly settled before the next shot */
function kickAt(every, lit) {
  const a = A.make('r');
  const I = t => ({ x: 0, y: 0, z: 0, face: 0, tgt: [450, 0, 95], lit, sen: 0, t });
  const dt = 1 / 120;
  let t = 0;

  // the shot before sets the rhythm
  for (; t < 3; t += dt) A.step(a, I(t), dt);
  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, t);
  for (const e = t + every; t < e - 1e-9; t += dt) A.step(a, I(t), dt);
  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, t);

  const rest = A.step(a, I(t), 0).rig.muzzle.slice();
  let peak = 0,
    peakT = 0,
    settle = null;
  const path = [];

  for (let s = 0; s < every; s += dt) {
    const m = A.step(a, I(t + s), dt).rig.muzzle;
    const d = dist(m, rest);
    path.push(d);
    if (d > peak) {
      peak = d;
      peakT = s;
    }
  }

  for (let i = path.length - 1; i >= 0; i--) {
    if (path[i] > .1 * peak) {
      settle = (i + 1) * dt;
      break;
    }
  }

  return { peak, peakT, settle, end: path[path.length - 1] };
}

const k6 = kickAt(.4, 6);
const k0 = kickAt(1 / .85, 0);
ok(
  k6.peak > 10 && k6.settle < .3,
  `at 6 emitters (400 ms): kicks ${k6.peak.toFixed(1)} units at ${(k6.peakT * 1000).toFixed(0)} ms, within 10% by ${(k6.settle * 1000).toFixed(0)} ms, ${k6.end.toFixed(2)} off when the next shot leaves`
);
ok(
  k0.peak > 10 && Math.abs(k6.peak - k0.peak) < .4 * k0.peak,
  `at 0 emitters (1176 ms): kicks ${k0.peak.toFixed(1)} units, within 10% by ${(k0.settle * 1000).toFixed(0)} ms, so fast shooting keeps a full kick`
);

/* 8. a jump (respawn, teleport) starts the motion over: nothing is carried across */
{
  const a = A.make('t');
  for (let i = 0; i < 60; i++) {
    A.step(a, { x: i * 5, y: 0, z: 0, face: 0, tgt: [600, 0, 95], lit: 6, sen: 0, t: i / 60 }, 1 / 60);
  }

  A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, 1);
  const o = A.step(a, { x: 5000, y: 5000, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t: 1.1 }, 1 / 60);
  ok(
    Math.hypot(...a.r) < 1e-9 &&
      Math.hypot(...a.vel) < 1e-9 &&
      dist(o.rig.muzzle, drawn(a.q, 5000, 5000, 0).muzzle) < 1e-6 &&
      a.c === 0,
    'after a jump of 5000 units there is no kick, speed or combat left over'
  );
}

/* 10. the held muzzle: driving toward the target in a fight, the muzzle moves much less than the chassis */
{
  const a = A.make('s');
  const dt = 1 / 120;
  let t = 0,
    x = 0;
  for (; t < 2; t += dt) {
    A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t }, dt);
  }

  const m0 = A.step(
    a,
    { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t },
    0
  ).rig.muzzle.slice();

  for (let s = 0; s < .15; s += dt) {
    x += 330 * dt;
    A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t: t + s }, dt);
  }

  const m1 = a.rig.muzzle;
  ok(
    dist(m0, m1) < .45 * x,
    `a short step of ${x.toFixed(0)} units toward the target moves the muzzle ${dist(m0, m1).toFixed(1)}`
  );

  A.ANIM.stab = 0;
  const b = A.make('s');
  let xb = 0;
  for (t = 0; t < 2; t += dt) {
    A.step(b, { x: xb, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t }, dt);
  }

  const n0 = b.rig.muzzle.slice();
  for (let s = 0; s < .15; s += dt) {
    xb += 330 * dt;
    A.step(b, { x: xb, y: 0, z: 0, face: -Math.PI / 2, tgt: [700, 0, 95], lit: 6, sen: 0, t: t + s }, dt);
  }

  ok(
    dist(n0, b.rig.muzzle) > .9 * xb,
    `with the held muzzle off it moves with the chassis (${dist(n0, b.rig.muzzle).toFixed(1)})`
  );
  A.ANIM.stab = 1;
}

/* 11. idle: long stillness and glances that differ, never the same loop */
{
  const a = A.make('idle-1');
  const dt = 1 / 60;
  let still = 0,
    moved = 0,
    last = null;
  const yaws = [];

  for (let t = 0; t < 40; t += dt) {
    const o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t }, dt);
    const m = o.rig.muzzle;
    if (last) {
      if (dist(m, last) < .01) {
        still += dt;
      } else {
        moved += dt;
      }
    }
    last = m.slice();
    yaws.push(a.q.yaw);
  }

  const looks = new Set();
  for (let i = 1; i < yaws.length - 1; i++) {
    if (
      Math.abs(yaws[i]) > .2 &&
      Math.abs(yaws[i]) >= Math.abs(yaws[i - 1]) &&
      Math.abs(yaws[i]) >= Math.abs(yaws[i + 1])
    ) {
      looks.add(Math.round(yaws[i] / RAD));
    }
  }

  ok(
    still > 15 && moved > 5 && looks.size >= 3,
    `40 s of idle: ${still.toFixed(1)} s completely still, ${moved.toFixed(1)} s moving, ${looks.size} different glances (${[...looks].join(', ')} degrees)`
  );
}

/* 12. the lens a shot leaves from is the animated one, taken before the kick */
{
  const a = A.make('f');
  const o = A.step(a, { x: 10, y: 20, z: 0, face: 0, tgt: [400, 0, 95], lit: 6, sen: 0, t: 0 }, 1 / 60);
  const f = A.fire(a, { ap: 4, t: { id: 1 }, mode: 'bolt' }, .1);

  ok(
    Math.hypot(f.x - o.rig.ap[4].x, f.y - o.rig.ap[4].y, f.z - o.rig.ap[4].z) < 1e-9,
    'a shot leaves from lens 4 exactly where the animated model has it'
  );
}

/* 13. swerve drive: modules steer and roll from v + w x r, reverse by rolling backward, take about 80 ms for 90
   degrees, keep their angle at rest */
function drive(plan, opt = {}) {
  const a = A.make('sw');
  const dt = opt.dt || 1 / 120;
  const log = [];
  let x = 0,
    y = 0,
    face = 0;
  for (let i = 0; i * dt <= plan[plan.length - 1][0] + 1e-9; i++) {
    const t = i * dt;
    let s = plan[0];
    for (const p of plan) if (p[0] <= t + 1e-9) s = p;
    x += s[1] * dt;
    y += s[2] * dt;
    if (Math.hypot(s[1], s[2]) > 1) face = Math.atan2(-s[1], s[2]);

    const o = A.step(a, { x, y, z: 0, face, tgt: opt.tgt || null, lit: 6, sen: 0, t }, dt);
    log.push({
      t,
      s: a.mods.map(m => m.s),
      f: a.mods.map(m => m.f),
      roll: a.mods.map(m => m.roll),
      hd: a.hd,
      pitch: a.pitch,
      roll2: a.roll,
      bones: o.bones
    });
  }
  return { a, log };
}

{
  const V = 330;
  const { log } = drive([[0, 0, V], [1, 0, -V], [1.3, 0, 0], [1.6, V, 0], [2.6, 0, 0]]);
  const at = t => log.find(l => l.t >= t - 1e-9);
  const fwd = at(.9);
  const back = at(1.25);
  const side = at(2.5);
  const rest = at(2.6);
  ok(
    fwd.s.every(v => Math.abs(v) < 1e-6),
    'driving forward: all four modules straight'
  );
  ok(
    back.s.every(v => Math.abs(v) < 1e-6) && back.f.every(v => v === 1) && back.roll[0] > fwd.roll[0],
    'backing up: no module turns round, all roll the other way'
  );
  ok(
    side.s.every(v => Math.abs(Math.abs(A.wrapA(v)) - Math.PI / 2) < .02),
    'strafing sideways: every module steered 90 degrees, the chassis did not turn (' +
      (side.hd / RAD).toFixed(1) +
      ' degrees)'
  );
  const t90 =
    log.find(l => l.t > 1.6 && l.s.every(v => Math.abs(Math.abs(A.wrapA(v)) - Math.PI / 2) < 5 * RAD)).t - 1.6;
  ok(t90 > .05 && t90 < .14, `90 degrees of steering takes ${(t90 * 1000).toFixed(0)} ms`);
  ok(
    log.filter(l => l.t > 2.6 - 1e-9).every(l => l.s.every((v, i) => Math.abs(v - rest.s[i]) < 1e-9)),
    'stopped: the modules keep their angle'
  );
}
{
  const { a, log } = drive([[0, 0, 330], [3, 0, 0]], { dt: 1 / 60 });
  const m = a.mods[0];
  const r = m.roll * 25 * SIZE; // the wheels are drawn smaller too, so they turn more often for the same way
  ok(
    Math.abs(Math.abs(r) - 984.5) < .01,
    `the wheels roll exactly the distance travelled after the first picture, 984.5 units (${Math.abs(r).toFixed(2)})`
  );
}
{
  const L = [[0, 330, 0]];
  for (let i = 1; i < 10; i++) L.push([i * .25, i % 2 ? -330 : 330, 0]);
  L.push([2.5, 0, 0]);
  const { log } = drive(L);

  const hd = Math.max(...log.map(l => Math.abs(A.wrapA(l.hd - log[0].hd))));
  ok(
    hd < 3 * RAD,
    `ten quick reversals: the chassis turns at most ${(hd / RAD).toFixed(1)} degrees, the modules never turn round (most ${(Math.max(...log.map(l => Math.max(...l.s.map(Math.abs)))) / RAD).toFixed(0)} degrees)`
  );
}
{
  const { log } = drive([[0, -233, 233], [4, 0, 0], [6, 0, 0]]);
  const e = log[log.length - 1];
  ok(
    Math.abs(e.hd / RAD - 45) < 3,
    `four seconds of steady diagonal travel turn the chassis to it (${(e.hd / RAD).toFixed(1)} of 45 degrees)`
  );
}
/* suspension: 2 to 4 degrees, the wheels and their steering stay on the street, the IK still puts the muzzle where it
   was asked */
{
  const { log } = drive([[0, 0, 330], [1, 0, 0], [1.6, 330, 0], [2.6, 0, 0], [3.4, 0, 0]]);
  const P = Math.max(...log.map(l => Math.abs(l.pitch))) / RAD;
  const Rr = Math.max(...log.map(l => Math.abs(l.roll2))) / RAD;
  ok(
    P > 2 && P < 4 && Rr > 2 && Rr < 4,
    `the hull leans ${P.toFixed(1)} degrees forward and back, ${Rr.toFixed(1)} sideways`
  );
  ok(
    log.every(
      l =>
        !l.bones.base &&
        ['FL', 'FR', 'BL', 'BR'].every(w => l.bones['steer' + w][5] === 0 && l.bones['wheel' + w][5] === 0)
    ),
    'the wheel modules hang from base, which never moves: always on the street'
  );
}
{
  const a = A.make('fight');
  const dt = 1 / 120;
  let x = 0,
    y = 0,
    hdMax = 0;
  const T = [0, 450, 95];

  for (let i = 0; i < 720; i++) {
    const t = i * dt;
    const ang = -Math.PI / 2 + .6 * Math.sin(t * 2.4);
    x = T[0] + Math.cos(ang) * 420 + (i % 60 < 30 ? 40 : -40) * 0;
    y = T[1] + Math.sin(ang) * 420;
    A.step(a, { x, y, z: 0, face: 0, tgt: T, lit: 6, sen: 0, t }, dt);
    if (t > 1) hdMax = Math.max(hdMax, Math.abs(A.wrapA(a.hd)));
  }

  ok(
    hdMax < 30 * RAD,
    `orb walking round a target: the chassis heading stays within ${(hdMax / RAD).toFixed(1)} degrees`
  );
}
{
  const a = A.make('ik');
  const dt = 1 / 120;
  let worst = 0;
  for (let i = 0; i < 400; i++) {
    const t = i * dt;
    const x = i < 200 ? 330 * t : 330 * 200 * dt;
    const o = A.step(a, { x, y: 0, z: 0, face: -Math.PI / 2, tgt: [900, 0, 95], lit: 6, sen: 0, t }, dt);
    const d = o.dbg;
    if (d) worst = Math.max(worst, dist(o.rig.muzzle, d.aim));
  }

  ok(
    worst < .5,
    `with the hull leaning, the muzzle is still exactly where the IK was asked (off by at most ${worst.toFixed(3)})`
  );
}

/* the cleanup pass: recoil presets, Q and R heavier, kicks that never change once fired, E in and out, losing and
   switching targets */
function kick(o = {}) {
  const a = A.make('k');
  const dt = o.dt || 1 / 240;
  const rows = [];
  for (let i = 0; i * dt < 1.4; i++) {
    const t = i * dt;
    for (const f of o.at || [.5]) {
      if (Math.abs(t - f) < dt / 2) {
        A.fire(
          a,
          {
            ap: 0,
            t: { id: 1 },
            mode: o.laser ? 'laser' : 'bolt',
            laser: o.laser,
            emp: o.emp ? 1 : 0,
            used: o.emp ? 6 : 0
          },
          t
        );
      }
    }
    const ev = o.everyAt && t > o.everyAt[0] ? o.everyAt[1] : .4;
    A.step(
      a,
      { x: 0, y: 0, z: 0, face: -Math.PI / 2, tgt: [600, 0, 95], lit: 6, every: ev, sen: o.laser ? 5 : 0, t },
      dt
    );
    if (t >= .5 - 1e-9) {
      rows.push({ t: t - .5, r: Math.hypot(...a.r), el: a.q.el, m: a.rig ? a.rig.muzzle : null });
    }
  }
  const at = ms => rows.find(x => x.t >= ms / 1000 - 1e-6).r;
  const peak = Math.max(...rows.map(x => x.r));
  return { rows, at, peak };
}

{
  const a = kick();
  const q = kick({ emp: 1 });
  const r = kick({ laser: 1 });
  const rq = kick({ laser: 1, emp: 1 });
  ok(
    a.peak > 34 && a.at(400) < 1,
    `a basic attack kicks ${a.peak.toFixed(1)} units and is settled before the next shot, 400 ms (${a.at(400).toFixed(2)})`
  );
  ok(
    q.peak > 1.25 * a.peak && rq.peak > q.peak && r.peak > a.peak,
    `heavier in order: plain ${a.peak.toFixed(0)}, R ${r.peak.toFixed(0)}, Q ${q.peak.toFixed(0)}, R and Q ${rq.peak.toFixed(0)}`
  );
  ok(
    rq.peak <= A.ANIM.kickMax + 1e-6,
    `the strongest kick stays under ${A.ANIM.kickMax} units (${rq.peak.toFixed(1)} with R and Q)`
  );
  const el = k => k.rows[0].el - Math.min(...k.rows.map(x => x.el));
  ok(
    el(q) > 1.3 * el(a),
    `Q folds the elbow more: ${(el(q) / RAD).toFixed(0)} degrees against ${(el(a) / RAD).toFixed(0)}`
  );
  ok(
    q.at(400) < 3 && rq.at(400) < 3,
    `Q recovers before the next shot at full speed (400 ms): ${q.at(400).toFixed(2)} and ${rq.at(400).toFixed(2)} units left`
  );
}
{
  const x = kick();
  const y = kick({ everyAt: [.52, .2] });
  let d = 0;
  x.rows.forEach((p, i) => (d = Math.max(d, Math.abs(p.r - y.rows[i].r))));

  ok(
    d < 1e-9,
    `a kick already moving never changes when his attack speed does (the old maximum's glitch): differs by ${d.toExponential(1)}`
  );
}
{
  const s = [1 / 30, 1 / 60, 1 / 120].map(dt => kick({ dt, at: [.5, .9] }));
  let d = 0;
  for (const ms of [1, 2, 3, 6, 9, 13, 15, 21].map(k => (k * 1000) / 30)) {
    d = Math.max(d, ...s.map(k => Math.abs(k.at(ms) - s[2].at(ms))));
  }
  ok(d < 1.5, `the same kick at 30, 60 and 120 pictures a second, apart by at most ${d.toFixed(2)}`);
}
/* E, the paddle: from any facing, at any picture rate, with or without a target, the head is on the rules' line all
   through the swing, at full reach, never in the street, and nothing jumps on the way in or out */
require('../public/champs.js');

const swingRun = ({
  face = 0,
  side = 1,
  dt = 1 / 60,
  W = .15,
  T = .15,
  arc = 90,
  tgt = null,
  before = null,
  after = null,
  cut = 9,
  reach = 340,
  quick = 0,
  v = [0, 0]
}) => {
  const a = A.make('e');
  const L = A.LIM;
  const g = .7;
  const half = (arc * RAD) / 2;
  const R = { line: 0, reach: 1e9, low: 1e9, jump: 0, inside: true, over: 0, end: null, back: 0, far: 0, stop: 0 };
  let prev = null,
    t = 0;
  for (; t < 2; t += dt) {
    const tw = t - .8;
    const x = v[0] * t;
    const y = v[1] * t;
    let act = null;
    if (before) act = before(tw);
    if (tw >= 0 && tw < Math.min(W + T, cut)) {
      act = {
        k: 'e',
        id: 'e1',
        reach,
        quick,
        g,
        s: side,
        half,
        W,
        A: T,
        t: tw,
        hz: { yaw: 1.15 / W, sh: 1.7 / W, el: 1.7 / W, wr: 1.7 / W, up: 1 / W, fo: 1 / W },
        out: { yaw: 2.8, sh: 3.7, el: 3.3, wr: 4, up: 4, fo: 4 }
      };
    } else if (after && tw >= W + T) {
      act = after(tw - W - T);
    }

    const o = A.step(a, { x, y, z: 0, face, tgt, lit: 3, sen: 0, act, t }, dt);
    const r = o.rig;
    const q = a.q;
    const m = [r.muzzle[0] - x, r.muzzle[1] - y, r.muzzle[2]];
    const Y = Math.atan2(-m[0], m[1]);
    for (const k of ['sh', 'el', 'wr']) {
      if (q[k] < L[k][0] - .25 || q[k] > L[k][1] + .25) R.inside = false;
    }

    if (tw >= W && tw < W + T) {
      const want = g + side * half * (2 * (quick ? Cast.whip : Cast.swing)((tw - W) / T) - 1);
      R.line = Math.max(R.line, Math.abs(A.wrapA(Y - want)) / RAD);
      const d = Math.hypot(m[0], m[1]);
      R.reach = Math.min(R.reach, d);
      R.far = Math.max(R.far, d);
    }

    if (tw >= 0 && tw < .6) R.low = Math.min(R.low, m[2]);
    if (tw >= W + T && tw < W + T + .25) {
      R.over = Math.max(R.over, (side * A.wrapA(Y - g - side * half)) / RAD);
    }

    if (prev && tw >= cut && cut < 9) R.stop = Math.max(R.stop, dist(m, prev) / dt);
    if (prev && tw > -.05) R.jump = Math.max(R.jump, dist(m, prev) / dt);
    prev = m.slice();
    if (Math.abs(tw - .75) < dt) R.end = dist(m, drawn(a.q, 0, 0, 0).muzzle);
  }
  return R;
};

{
  let worst = { line: 0, reach: 1e9, low: 1e9, jump: 0 };
  let inside = true;
  let over = [1e9, 0];
  let n = 0;
  for (const face of [0, .7, 2.2, .7 + Math.PI, -1.6]) {
    for (const side of [1, -1]) {
      for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
        for (const tgt of [null, [-500, -300, 95]]) {
          const r = swingRun({ face, side, dt, tgt });
          n++;
          worst.line = Math.max(worst.line, r.line);
          worst.reach = Math.min(worst.reach, r.reach);
          worst.low = Math.min(worst.low, r.low);
          worst.jump = Math.max(worst.jump, r.jump);
          inside = inside && r.inside;
          if (!tgt && dt < .02) over = [Math.min(over[0], r.over), Math.max(over[1], r.over)];
        }
      }
    }
  }

  ok(
    worst.line < 3 && worst.reach > 300,
    `E, ${n} swings from every facing, both sides, 30 to 144 pictures a second: the head is on the rules' line within ${worst.line.toFixed(1)} degrees, at least ${worst.reach.toFixed(0)} out`
  );

  ok(
    inside && worst.low > 45,
    `the joints stay inside their limits and the head never goes into the street (lowest ${worst.low.toFixed(0)})`
  );
  ok(worst.jump < 9500, `nothing jumps, even turned right round: at most ${worst.jump.toFixed(0)} units a second`);
  ok(over[0] > 5 && over[1] < 45, `it carries on past the end for ${over.map(v => v.toFixed(0)).join(' to ')} degrees`);
}
/* the new kit's E: nothing drawn in first, fastest at the start */
{
  const w = { line: 0, reach: 1e9, low: 1e9, jump: 0, inside: true };
  for (const face of [0, .7, 2.2, .7 + Math.PI, -1.6])
    for (const side of [1, -1])
      for (const dt of [1 / 30, 1 / 60, 1 / 144])
        for (const arc of [90, 150]) {
          const r = swingRun({ face, side, dt, arc, W: .15, T: .15, reach: 400, quick: 1 });
          w.line = Math.max(w.line, r.line); w.reach = Math.min(w.reach, r.reach); w.low = Math.min(w.low, r.low); w.jump = Math.max(w.jump, r.jump);
          w.inside = w.inside && r.inside;
        }
  ok(w.line < 6 && w.reach > 350, `New E: on the rules' line within ${w.line.toFixed(1)} degrees, at least ${w.reach.toFixed(0)} out`);
  ok(w.inside && w.low > 45, `New E: joints inside their limits, lowest ${w.low.toFixed(0)}`);
  console.log('     New E moves at most ' + w.jump.toFixed(0) + ' units a second');
}
for (const [W, T, arc] of [[.05, .05, 15], [.05, .25, 100], [.3, .05, 100], [.3, .25, 35]]) {
  const r = swingRun({ W, T, arc, face: 2.5 });
  ok(
    r.line < 6 && r.inside && r.low > 20,
    `E at the ends of its sliders (${W * 1000} ms, ${T * 1000} ms, ${arc} degrees): within ${r.line.toFixed(1)} degrees, lowest ${r.low.toFixed(0)}`
  );
}
{
  const draw = (c, id, fire, t) => ({ k: 'w', id, hz: 7.7, c, fire, t });
  const r = swingRun({
    before: tw => (tw > -.3 && tw < 0 ? draw([-300 - 900 * (tw + .3), 200, 0], 'w1', 1, tw + .3) : null)
  });
  const s = swingRun({
    after: t =>
      t < .32
        ? {
            ...draw([90 + 2400 * Math.max(0, t - .07) - 0, 90, 0], 'w2', t > .07 ? 1 : 0, Math.max(0, t - .07)),
            up: Math.min(1, t / .07),
            hz: { yaw: 11.5, sh: 13, el: 10, wr: 15, up: 9, fo: 9 }
          }
        : null
  });
  const c = swingRun({ cut: .18 });

  ok(r.jump < 9500 && r.line < 3, `straight from W into E: no jump (${r.jump.toFixed(0)} a second)`);
  // a smaller head starts W nearer to him, so from E's reach (450 whatever his size) it has a little further to go
  ok(s.jump < (12500 * (450 - 62 * SIZE)) / (450 - 62), `straight from E into W, turning 100 degrees: no jump (${s.jump.toFixed(0)})`);
  ok(c.jump < 9500, `stopped in the middle: no jump (${c.jump.toFixed(0)})`);
}
/* the slider for E's reach is one number for everything: at each reach the front of the head is that far from his
   middle all through the swing, standing and driving, at every angle and picture rate */
for (const reach of [260, 340, 450, 500, 525]) {
  let lo = 1e9,
    hi = 0,
    line = 0,
    low = 1e9,
    jump = 0,
    inside = true,
    over = 0;
  for (const face of [0, 2.2, -1.6]) {
    for (const side of [1, -1]) {
      for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
        for (const v of [[0, 0], [330, 0], [-230, 230]]) {
          const r = swingRun({ face, side, dt, reach, v });
          lo = Math.min(lo, r.reach);
          hi = Math.max(hi, r.far);
          line = Math.max(line, r.line);
          low = Math.min(low, r.low);
          jump = Math.max(jump, r.jump);
          over = Math.max(over, r.over);
          inside = inside && r.inside;
        }
      }
    }
  }

  ok(
    lo > reach - 10 && hi < reach + 10 && line < 3 && low > 45 && inside,
    `E reach ${reach}: the head is ${lo.toFixed(0)} to ${hi.toFixed(0)} out from the first moment it can hurt, within ${line.toFixed(1)} degrees, lowest ${low.toFixed(0)}`
  );
  ok(
    jump < 2000 + reach * 30 && over < 55,
    `E reach ${reach}: no jump (${jump.toFixed(0)} units a second), carries on ${over.toFixed(0)} degrees`
  );
}
/* the longer reach: the arm follows what the rules say he earned. Driving straight back the head stays where it is in
   the world, at the end it goes along, and when the lock ends it comes home smoothly. The same at any picture rate,
   shooting 2.5 times a second */
{
  const run = (dt, fire, ends = 9) => {
    const a = A.make('ext');
    let hs = [];
    let x = 0;
    let jump = 0;
    let prev = null;
    let line = 0;
    let wr = [];
    let still = 0;
    let at0 = null;
    for (let i = 0; i * dt <= 3.4; i++) {
      const t = i * dt;
      if (t > 1) x -= 330 * dt;
      const ext = t > ends ? 0 : Math.min(150, Math.max(0, -x));
      if (fire && t < ends && Math.floor(t / .4) > Math.floor((t - dt) / .4)) {
        A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt' }, t);
      }

      const o = A.step(a, { x, y: 0, z: 0, face: -1.57, tgt: [480, 0, 95], lit: 6, sen: 0, ext, every: .4, t }, dt);
      const m = o.rig.muzzle;
      const h = m[0] - x;
      if (t > .9 && at0 == null) at0 = m[0];
      if (t > 1 && ext > 0 && ext < 150) still = Math.max(still, Math.abs(m[0] - at0));
      if (prev != null) jump = Math.max(jump, Math.abs(h - prev) / dt);
      prev = h;
      hs.push([t, h, a.q.el / RAD, a.q.up]);
    }
    return { hs, jump, still, at: t => hs.reduce((p, q) => (Math.abs(q[0] - t) < Math.abs(p[0] - t) ? q : p)) };
  };

  const a = run(1 / 60);
  const b = run(1 / 144);
  const c = run(1 / 30);
  const end = run(1 / 60, 0, 2.2);
  const f = run(1 / 60, 1);
  ok(
    a.still < 26,
    `the longer reach: while he drives away and earns it the head stays in its place (moves ${a.still.toFixed(0)} while he drives 150)`
  );
  ok(
    Math.abs(a.at(2)[1] - a.at(.9)[1] - 150 - 37) < 20 && a.at(3.3)[2] < -20,
    `all of it: the head is ${(a.at(3)[1] - a.at(.9)[1]).toFixed(0)} further out, the elbow still bent (${a.at(3.3)[2].toFixed(0)} degrees)`
  );
  ok(
    [1.2, 1.4, 1.8, 2.5].every(t => Math.abs(a.at(t)[1] - b.at(t)[1]) < 12 && Math.abs(a.at(t)[1] - c.at(t)[1]) < 14),
    'the same at 30, 60 and 144 pictures a second'
  );

  ok(
    end.jump < 900 && Math.abs(end.at(3.3)[1] - a.at(.9)[1]) < 45,
    `when the lock ends it comes home with no snap (${end.jump.toFixed(0)} units a second at most)`
  );
  const low = Math.min(...f.hs.filter(q => q[0] > 2).map(q => q[3]));
  ok(
    low > D.upper + 60,
    `shooting 2.5 times a second it stays out between the shots (links never under ${low.toFixed(0)}, ${D.upper} is closed)`
  );
}
/* called off, stunned or knocked up at any moment of it: the arm goes back from where it is, no faster than the swing
   itself, and is closed again soon after */
{
  let worst = 0;
  for (const cut of [.03, .08, .11, .14, .16, .2, .25]) {
    for (const dt of [1 / 60, 1 / 144]) {
      const r = swingRun({ reach: 525, cut, dt });
      worst = Math.max(worst, r.stop);
    }
  }
  ok(worst < 11000, `E stopped at any moment: no snap (${worst.toFixed(0)} units a second)`);
}
/* E's bigger head: full size from the first to the last moment that hurts, its front still on the reach, never a jump
   in size, also when it is stopped, and the usual size again after */
{
  const S = A.ANIM.eSwell;
  const W = .15;
  const T = .15;
  let lo = 9,
    hi = 0,
    off = 0,
    jump = 0,
    end = 0,
    early = 0;
  for (const reach of [260, 340, 450, 500, 525]) {
    for (const cut of [9, .09, .14, .2]) {
      for (const dt of [1 / 60, 1 / 144]) {
        const a = A.make('grow');
        let prev = 1;
        for (let t = 0; t < 2.4; t += dt) {
          const tw = t - .8;
          const act =
            tw >= 0 && tw < Math.min(W + T, cut)
              ? {
                  k: 'e',
                  id: 'e1',
                  reach,
                  g: .7,
                  s: 1,
                  half: Math.PI / 4,
                  W,
                  A: T,
                  t: tw,
                  hz: { yaw: 7.7, sh: 11.5, el: 11.5, wr: 11.5, up: 7.7, fo: 7.7 },
                  out: { yaw: 2.8, sh: 3.7, el: 3.3, wr: 4, up: 4, fo: 4 }
                }
              : null;

          const o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: null, lit: 3, sen: 0, act, t }, dt);
          const g = o.rig.grow;
          if (tw < 0) early = Math.max(early, g - 1);
          if (act && tw >= W) {
            lo = Math.min(lo, g);
            hi = Math.max(hi, g);
            if (reach >= 340) {
              off = Math.max(off, Math.abs(Math.hypot(o.rig.muzzle[0], o.rig.muzzle[1]) - reach));
            }
          }
          jump = Math.max(jump, Math.abs(g - prev) / dt);
          prev = g;
        }
        end = Math.max(end, prev - 1);
      }
    }
  }

  ok(
    S > 0 && Math.abs(lo - 1 - S) < 1e-3 && Math.abs(hi - 1 - S) < 1e-3 && early === 0 && end < 1e-3,
    `the head is ${((lo - 1) * 100).toFixed(1)}% bigger from the first to the last moment E can hurt, and its usual size before and after`
  );
  ok(
    off < 6,
    `its front stays on the reach (off by at most ${off.toFixed(1)}, with the wrist's whip and the hull's lean)`
  );
  ok(jump < 2.5, `its size never jumps, also when E is stopped (${jump.toFixed(2)} a second)`);
}
/* R: the barrel opens and closes smoothly, also when it is turned round halfway, and every mix of R with shots, W and E
   goes from pose to pose without a jump */
{
  const o = RIG.open;
  const k = Object.keys(o(0));
  let step = 0;
  for (let i = 1; i <= 100; i++) {
    for (const b of k) {
      step = Math.max(step, Math.hypot(...[3, 4, 5].map(j => o(i / 100)[b][j] - o((i - 1) / 100)[b][j])));
    }
  }
  ok(
    k.every(b => o(0)[b].every(v => Math.abs(v) < 1e-9)) && step < 1.3 && o(1).bandF[4] - o(1).bandB[4] > 12,
    `the barrel opens ${(o(1).bandF[4] - o(1).bandB[4]).toFixed(0)} units and is quite closed before, never more than ${step.toFixed(2)} at once`
  );
}

for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
  const a = A.make('mix');
  const tg = [420, 40, 95];
  const near = [80, 20, 95];
  let jump = 0;
  let prev = null;
  let low = 1e9;
  let shots = 0;
  let mid = 0;
  let tall = 0;
  let crouch = 1e9;
  let shot = -9;
  const plan = [[1, 7, 'R'], [2, 2.4, 'W'], [3, 3.3, 'E'], [6.9, 7.3, 'W'], [7.6, 7.9, 'E']];
  const at = (t, k) => plan.find(p => p[2] === k && t >= p[0] && t < p[1]);
  for (let t = 0; t < 9; t += dt) {
    const w = at(t, 'W');
    const e = at(t, 'E');
    const tgt = t > 4 && t < 5 ? near : tg;
    let act = null;
    if (w) {
      const s = t - w[0];
      act = {
        k: 'w',
        id: 'w' + w[0],
        hz: { yaw: 7.7, sh: 9, el: 7, wr: 10, up: 6, fo: 6 },
        out: { yaw: 3.4, sh: 3, el: 3.6, wr: 4.2, up: 4, fo: 4 },
        up: Math.min(1, s / .15),
        c: [90 + 2400 * Math.max(0, s - .15), 0, 0],
        fire: s >= .15 ? 1 : 0,
        t: Math.max(0, s - .15)
      };
    }

    if (e) {
      const s = t - e[0];
      act = {
        k: 'e',
        id: 'e' + e[0],
        g: -1.4,
        s: 1,
        half: Math.PI / 4,
        W: .15,
        A: .15,
        t: s,
        hz: { yaw: 7.7, sh: 11.5, el: 11.5, wr: 11.5, up: 7.7, fo: 7.7 },
        out: { yaw: 2.8, sh: 3.7, el: 3.3, wr: 4, up: 4, fo: 4 }
      };
    }

    const o = A.step(a, { x: 0, y: 0, z: 0, face: -1.5, tgt, lit: 6, sen: at(t, 'R') ? 1 : 0, act, t, every: .4 }, dt);
    const m = o.rig.muzzle;
    if (!act && t - shot >= .4) {
      shot = t;
      shots++;
      A.fire(
        a,
        { ap: 0, t: { id: 1 }, mode: at(t, 'R') ? 'laser' : 'bolt', emp: shots % 5 === 0 ? 1 : 0, used: 6, gain: 1.35 },
        t
      );
    }

    if (prev && t - shot > .05) jump = Math.max(jump, dist(m, prev) / dt);
    prev = m.slice();
    low = Math.min(low, m[2]);
    if (t > 3.8 && t < 4) crouch = Math.min(crouch, o.rig.shoulder[2]);
    if (w && w[0] === 2 && t > 2.2) tall = Math.max(tall, o.rig.wrist[2]);
    if (t > 1.5 && t < 1.6) mid = a.open;
  }
  ok(
    jump < 9500 && low > 25 && mid === 1 && a.open === 0 && tall > 250 * SIZE && crouch < 89 * SIZE,
    `R with shots, Q, W, E, a target right in front and R ending during W, ${Math.round(1 / dt)} pictures a second: at most ${jump.toFixed(0)} units a second, wrist ${tall.toFixed(0)} up for W, shoulder ${crouch.toFixed(0)} in the crouch, barrel open then shut`
  );
}
/* losing a target: the head keeps its aim a moment, then comes back with no snap; a target behind him while he drives
   away stays tracked */
{
  const a = A.make('lose');
  const dt = 1 / 60;
  let held = null,
    snap = 0,
    prev = null;
  for (let i = 0; i < 180; i++) {
    const t = i * dt;
    const tgt = t < 1 ? [-200, -700, 95] : null;
    A.step(a, { x: 0, y: 330 * t, z: 0, face: 0, tgt, lit: 6, sen: 0, t }, dt);

    if (Math.abs(t - 1.2) < dt / 2) held = a.aimY;
    if (prev != null) snap = Math.max(snap, Math.abs(A.wrapA(a.aimY - prev)));
    prev = a.aimY;
  }
  const want = Math.atan2(200, -700 - 330 * 1);
  ok(
    held != null && Math.abs(A.wrapA(held - a.lastAim)) < .05,
    `after losing the target it keeps the last aim for ${A.ANIM.retain} s`
  );
  ok(
    snap < 12 * RAD,
    `driving away from a target behind him and then losing it, the head never snaps: at most ${(snap / RAD).toFixed(1)} degrees a frame`
  );
}
{
  const a = A.make('switch');
  const dt = 1 / 120;
  let set = null,
    over = 0;
  for (let i = 0; i < 160; i++) {
    const t = i * dt;
    const tgt = t < .5 ? [600, 0, 95] : [0, 600, 95];
    const want = t < .5 ? Math.atan2(-600, 0) : Math.atan2(0, 600);

    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt, lit: 6, sen: 0, t }, dt);
    if (t > .5) {
      const e = A.wrapA(a.aimY - want);
      if (set == null && Math.abs(e) < 2 * RAD) set = t - .5;
      if (set != null) over = Math.max(over, Math.abs(e));
    }
  }
  ok(
    set != null && set < .3 && over < 6 * RAD,
    `switching targets 90 degrees: on it in ${set && Math.round(set * 1000)} ms, with a settle of at most ${(over / RAD).toFixed(1)} degrees`
  );
}

/* W, Meltdown: the arm goes from any pose into the draw, the barrel's line stays on the moving spot, also while he
   drives, and leaving it is smooth */
for (const [name, face, vx, vy] of [['standing', 0, 0, 0], ['driving sideways, turned away', 2.8, 0, 330], ['driving at it', -1.2, 330, 0]]) {
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
    const a = A.make('d' + name);
    const L = A.LIM;
    let off = 0,
      jump = 0,
      prev = null,
      inside = true,
      near = 0,
      far = 0,
      tall = 0;
    for (let i = 0; i * dt < 1.6; i++) {
      const t = i * dt;
      const tw = t - .6;
      const ts = tw - .12;
      const x = Math.max(0, tw) * vx;
      const y = Math.max(0, tw) * vy;
      let act = null;
      const f = Math.min(600, Math.max(0, ts) * 2400);
      const o0 = [.12 * vx + 90, .12 * vy];

      if (tw >= 0 && ts < .25) {
        act = {
          k: 'w',
          id: 'w1',
          hz: { yaw: 9.6, sh: 11.2, el: 8.8, wr: 12.5, up: 8.3, fo: 8.3 },
          up: Math.min(1, tw / .12),
          c: ts < 0 ? [x + 90, y, 0] : [o0[0] + f, o0[1], 0],
          fire: ts >= 0 ? 1 : 0,
          t: Math.max(0, ts)
        };
      }
      const o = A.step(a, { x, y, z: 0, face, tgt: null, lit: 3, sen: 0, act, t }, dt);
      const r = o.rig;
      const q = a.q;
      for (const k of ['sh', 'el', 'wr']) {
        if (q[k] < L[k][0] - (k === 'wr' ? .56 : .2) || q[k] > L[k][1] + .2) inside = false;
      }
      if (act && act.fire) tall = Math.max(tall, r.wrist[2]);

      if (act && act.fire && ts > .02) {
        const v = act.c.map((c, j) => c - r.ring[j]);
        const n = Math.hypot(...v);
        off = Math.max(off, Math.acos(Math.min(1, v.reduce((s, c, j) => s + c * r.dir[j], 0) / n)) / RAD);
        if (ts < .06) near = -Math.asin(r.dir[2]) / RAD;
        far = -Math.asin(r.dir[2]) / RAD;
      }

      if (prev) jump = Math.max(jump, Math.hypot(...r.muzzle.map((m, j) => m - prev[j])) / dt);
      prev = r.muzzle.slice();
    }
    ok(
      off < 5 && near > 45 && far < 34 && tall > 215 * SIZE && inside && jump < 6500,
      `W ${name}, ${Math.round(1 / dt)} pictures a second: the barrel points at the spot within ${off.toFixed(1)} degrees, from ${near.toFixed(0)} down up to ${far.toFixed(0)}, the wrist ${tall.toFixed(0)} up, at most ${jump.toFixed(0)} units a second`
    );
  }
}
/* the kick of W when the laser shuts off (the charge is only used by tests of the kick now) */
{
  const a = A.make('w');
  const dt = 1 / 60;
  let prev = null,
    jump = 0,
    back = 0,
    after = 0;
  for (let i = 0; i < 120; i++) {
    const t = i * dt;
    if (i === 30) A.charge(a, .35, t);
    if (i === 51) A.release(a, t);

    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [600, 0, 95], lit: 3, sen: 0, t }, dt);
    const r = Math.hypot(...a.r);

    if (i === 50) back = r;
    if (i === 119) after = r;
    if (prev) jump = Math.max(jump, Math.abs(r - prev));
    prev = r;
  }
  ok(
    back > 10 && after < 1 && jump < 30,
    `W (a kick moves up to 30 a frame): drawn back ${back.toFixed(1)} units at release, ${after.toFixed(2)} left a second later, at most ${jump.toFixed(1)} a frame`
  );
}

/* close range (stage 2B.2): a target walking straight through him. Near, the barrel looks steeply down at it and aims true; joints stay inside their limits,
   nothing jumps between frames when no shot fires, and far away the pose is the one it always was */
{
  const a = A.make('close');
  const L = A.LIM;
  let steep = 0,
    err = 0,
    inside = true,
    jump = 0,
    prev = null,
    farPitch = null;
  for (let i = 0; i <= 720; i++) {
    const t = i / 60;
    const y = 450 - (900 * t) / 12;
    const x = 25 * Math.sin(t * 1.3);
    const D2 = Math.hypot(x, y);
    A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: [x, y, 95], lit: 6, sen: 0, t, every: .4 }, 1 / 60);
    const q = a.q;
    const r = a.rig;
    const d = r.dir;
    const m = r.muzzle;
    if (!(
      q.sh >= L.sh[0] - 1e-9 &&
      q.sh <= L.sh[1] + 1e-9 &&
      q.el >= L.el[0] - 1e-9 &&
      q.el <= L.el[1] + 1e-9 &&
      q.wr >= L.wr[0] - 1e-9 &&
      q.wr <= L.wr[1] + 1e-9
    )) {
      inside = false;
    }
    if (prev) for (const k of ['sh', 'el', 'wr']) jump = Math.max(jump, Math.abs(q[k] - prev[k]));
    prev = { ...q };

    if (D2 > 70 && D2 < 160 && y > 0) {
      steep = Math.max(steep, -Math.asin(d[2]) / RAD);
      const T = [x - m[0], y - m[1], 95 - 30 - m[2]];
      const n = Math.hypot(...T);
      err = Math.max(err, Math.acos(Math.min(1, (d[0] * T[0] + d[1] * T[1] + d[2] * T[2]) / n)) / RAD);
    }

    if (i === 60) farPitch = -Math.asin(d[2]) / RAD;
  }
  ok(steep > 75, `close up the barrel looks down at the target: ${steep.toFixed(0)} degrees below level at most`);
  ok(err < 16, `between 70 and 160 away it aims at the target's torso within 16 degrees (worst ${err.toFixed(1)})`);
  ok(
    inside && jump < 6 * RAD,
    `walking through him every joint stays inside its limits and moves at most 6 degrees a frame (${(jump / RAD).toFixed(1)})`
  );
  ok(farPitch < 20, `375 away the barrel keeps its usual shallow angle (${farPitch.toFixed(0)} degrees down)`);
}

/* the target right beside him dies: the arm rises back smoothly, it used to fail for a third of a second */
{
  const a = A.make('gone');
  let o,
    fine = true,
    jump = 0,
    was = null;
  try {
    for (let i = 0; i < 150; i++) {
      o = A.step(a, { x: 0, y: 0, z: 0, face: 0, tgt: i < 90 ? [70, 0, 95] : null, lit: 3, sen: 0, t: i / 60 }, 1 / 60);
      const m = o.rig.muzzle;
      if (was && i >= 90) jump = Math.max(jump, dist(m, was));
      was = m.slice();
      fine = fine && m.every(Number.isFinite);
    }
  } catch (e) {
    fine = false;
  }

  ok(
    fine && jump < 25,
    `a target that dies right beside him leaves the arm whole and calm (${jump.toFixed(1)} units a frame at most)`
  );
}

/* he dies in the middle of a swing and comes back at home: the end of that swing must not rock him there */
{
  const swing = t => ({ k: 'e', id: 'e1', g: 1, s: 1, half: .6, reach: 340, W: .4, A: .3, t, hz: 4, out: 3 });
  const rocks = act => {
    const a = A.make('back');
    let most = 0;
    for (let i = 0; i < 180; i++) {
      const home = i >= 60;
      const I = { x: home ? 5000 : 0, y: 0, z: 0, face: 0, tgt: null, lit: 0, sen: 0, t: i / 60 };
      if (!home && act) I.act = swing(Math.min(.69, i / 85));
      A.step(a, I, 1 / 60);
      if (home) most = Math.max(most, Math.abs(a.pitch) + Math.abs(a.roll));
    }
    return most;
  };
  ok(rocks(true) <= rocks(false) + 1e-9, 'a swing cut off by his death does not rock him when he is back', rocks(true));
}

console.log(bad ? `${bad} failed` : 'all good');
process.exit(bad ? 1 : 0);
