'use strict';
/* Where Gimbal's light comes from: the point every effect starts at (rig.ring and rig.ap) has to be the front of the emitter as gfx.js draws it, in every move, driving, with recoil and with the barrel open.
   The bones are put together here the way gfx.js does it (pose(): place, then turn in the order ZYX), from the same numbers the picture gets. No page needed */
require('../public/gimbal.js');
const T = require('three');
const A = globalThis.GimbalAnim;
const RIG = globalThis.GimbalRig;
const D = RIG.D;
const RAD = Math.PI / 180;
const SIZE = A.ANIM.size; // how big gfx.js draws him
const rec = RIG.body();
const ZERO = [0, 0, 0, 0, 0, 0];

let bad = 0;
const ok = (c, m) => {
  console.log((c ? 'ok   ' : 'FAIL ') + m);
  if (!c) bad++;
};

const bones = {};
const top = new T.Object3D();
for (const [k, [up, x, y, z]] of Object.entries(rec.bones)) {
  const b = (bones[k] = new T.Object3D());
  b.home = [x, y, z];
  (up ? bones[up] : top).add(b);
}

const drawn = (o, at, p) => {
  top.position.set(...at);
  top.rotation.set(0, 0, o.hd, 'ZYX');
  top.scale.setScalar(SIZE);
  for (const k in bones) {
    const q = o.bones[k] || ZERO;
    const b = bones[k];
    b.position.set(b.home[0] + q[3], b.home[1] + q[4], b.home[2] + q[5]);
    b.rotation.set(q[0] * RAD, q[1] * RAD, q[2] * RAD, 'ZYX');
    b.scale.setScalar(q[6] || 1);
  }
  top.updateMatrixWorld(true);
  return bones.wrist.localToWorld(new T.Vector3(...p));
};

const off = (v, p) => Math.hypot(v.x - p[0], v.y - p[1], v.z - p[2]);

/* one scene: what he does at time t, where he is, and when he fires */
function scene(
  name,
  { act = () => null, at = () => [0, 0, 0], fire = [], sen = 0, tgt = [500, 200, 95], T: long = 3 }
) {
  const a = A.make('muzzle');
  const dt = 1 / 60;
  let ring = 0,
    lens = 0,
    dir = 0,
    moved = 0,
    open = 0,
    next = 0,
    last = null,
    n = 0;
  for (let i = 0; i * dt <= long; i++) {
    const t = i * dt;
    const p = at(t);
    while (next < fire.length && fire[next] <= t) {
      A.fire(a, { ap: next++ % 6, t: { id: 1 }, mode: sen ? 'laser' : 'bolt', laser: !!sen, gain: 1.35, emp: 0 }, t);
    }

    const o = A.step(a, { act: act(t), x: p[0], y: p[1], z: p[2], face: 0, tgt, lit: 6, sen, t }, dt);
    const r = o.rig;
    n++;
    open = Math.max(open, a.open || 0);
    const w = drawn(o, p, [0, D.face, 0]);

    ring = Math.max(ring, off(w, r.ring));
    r.ap.forEach((l, j) => {
      const h = j * 60 * RAD;
      lens = Math.max(lens, off(drawn(o, p, [Math.sin(h) * D.ring, D.face, Math.cos(h) * D.ring]), [l.x, l.y, l.z]));
    });

    const f = drawn(o, p, [0, D.face + 10, 0])
      .sub(w)
      .multiplyScalar(.1);
    dir = Math.max(dir, off(f.divideScalar(SIZE * (r.grow || 1)), r.dir));
    if (last) moved = Math.max(moved, off(w, last));
    last = w.toArray();
  }
  ok(
    ring < 1e-6 && lens < 1e-6 && dir < 1e-6 && n > 60,
    `${name}: over ${n} pictures the light starts on the emitter (off by ${ring.toExponential(1)}), each lens too (${lens.toExponential(1)}), the head moved up to ${moved.toFixed(1)} units a picture`
  );
  return { open, moved };
}

const every = (from, to, step) => {
  const l = [];
  for (let t = from; t < to; t += step) l.push(t);
  return l;
};

const round = t => [330 * t, 160 * Math.sin(t * 3), 0];

const W = t =>
  t < .3
    ? null
    : t < .5
      ? {
          k: 'w',
          id: 'w1',
          hz: { yaw: 5, sh: 5, el: 5, wr: 7, up: 5, fo: 5 },
          out: { yaw: 3.4, sh: 3, el: 3.6, wr: 4.2, up: 4, fo: 4 },
          c: [150, 60, 0],
          fire: 0,
          t: 0,
          up: (t - .3) / .2
        }
      : t < 1.4
        ? { k: 'w', id: 'w1', hz: 7, c: [150 + 400 * (t - .5), 60, 0], fire: 1, t: t - .5, up: 1 }
        : null;

const E = t =>
  t < .3 || t > .75
    ? null
    : {
        k: 'e',
        id: 'e1',
        g: 0,
        s: 1,
        half: 60 * RAD,
        reach: 450,
        W: .25,
        A: .2,
        t: t - .3,
        hz: { yaw: 5, sh: 7, el: 7, wr: 7, up: 5, fo: 5 },
        out: { yaw: 3, sh: 4, el: 4, wr: 4, up: 4, fo: 4 }
      };

scene('standing, nobody near', { tgt: null });
const kick = scene('basic attacks with recoil', { fire: every(.5, 3, .4) });
ok(kick.moved > .5, 'the recoil really moved the head');
scene('driving in curves and firing', { at: round, fire: every(.5, 3, .4) });
scene('W, winding up and cutting', { act: W });
scene('W while he is pushed along', { act: W, at: round });
scene('E, the swing', { act: E }); // the head is bigger here (eSwell)
const r = scene('R, the barrel open, lasers and driving', { at: round, sen: 5, fire: every(.6, 3, .4) });
ok(r.open > .9, 'the barrel really opened');
/* hit by somebody, the whole model tips over, squashes and grows for a moment: gfx.js does that to the finished object,
   leant() has to give the same places */
{
  let worst = 0;
  const o = A.step(A.make('hit'), { act: null, x: 40, y: -20, z: 6, face: .7, tgt: [500, 200, 95], lit: 6, sen: 0, t: 0 }, 1 / 60);
  for (let i = 0; i < 300; i++) {
    const g = i * 2.4;
    const h = [Math.cos(g), Math.sin(g), .3 * Math.sin(i)];
    const q = .06 * Math.sin(i * 1.7);
    const k = i % 3 ? 1 : 1.05;
    drawn(o, [40, -20, 6], [0, 0, 0]);

    top.scale.set(SIZE * k * (1 + q), SIZE * k * (1 + q), SIZE * k * (1 - q));
    top.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(-h[1], h[0], 0), h[2]));
    top.updateMatrixWorld(true);
    const r = A.leant(o.rig, 40, -20, 6, k, q, h);
    worst = Math.max(worst, off(bones.wrist.localToWorld(new T.Vector3(0, D.face, 0)), r.ring));
    top.scale.set(1, 1, 1);
  }

  ok(worst < 1e-6, `tipped over by a hit: the light still starts on the emitter (off by ${worst.toExponential(1)})`);
}
/* the lens faces are drawn around that same point */
const L = RIG.lenses(6, true);
const glass = L.parts.filter(p => p.r === D.lensR);
ok(
  glass.length === 6 &&
    glass.every(
      (p, i) =>
        Math.abs(p.at[0] - Math.sin(i * 60 * RAD) * D.ring) < 1e-9 &&
        Math.abs(p.at[2] - Math.cos(i * 60 * RAD) * D.ring) < 1e-9 &&
        Math.abs(p.at[1]) < 2
    ),
  'the six lenses sit round the point the light starts at, on its plane'
);
console.log(bad ? `${bad} wrong` : 'all right');
process.exit(bad ? 1 : 0);
