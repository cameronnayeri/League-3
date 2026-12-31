'use strict';
/* Gimbal's eyelids (public/gimbal-lids.js): they never cut into his head or his arm, never hide a lens in a fight, never stick out in front while E can hurt, and his faces are different.
   node test/gimbal-lids.js */
const fs = require('fs');
const path = require('path');
require('../public/gimbal-lids.js');
require('../public/gimbal.js');
const RIG = globalThis.GimbalRig;
const A = globalThis.GimbalAnim;
const G = globalThis.GimbalLids;
const RAD = Math.PI / 180;
const src = fs.readFileSync(path.join(__dirname, '../public/gfx.js'), 'utf8');
const i0 = src.indexOf('const SHAPES = {');
const SHAPES = new Function('RAD', src.slice(i0, src.indexOf('\n};', i0) + 3) + '\nreturn SHAPES;')(RAD);
let bad = 0;
const ok = (c, m) => {
  console.log((c ? 'ok   ' : 'FAIL ') + m);
  if (!c) bad++;
};
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mm = (P, Q) => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => P[i * 3] * Q[j] + P[i * 3 + 1] * Q[3 + j] + P[i * 3 + 2] * Q[6 + j]));
const mv = (P, p) => [0, 3, 6].map(i => P[i] * p[0] + P[i + 1] * p[1] + P[i + 2] * p[2]);
const tv = (P, p) => [0, 1, 2].map(i => P[i] * p[0] + P[i + 3] * p[1] + P[i + 6] * p[2]);
const zyx = ([x, y, z]) => {
  const [a, b, c, d, e, f] = [Math.cos(x * RAD), Math.sin(x * RAD), Math.cos(y * RAD), Math.sin(y * RAD), Math.cos(z * RAD), Math.sin(z * RAD)];
  return mm(mm([e, -f, 0, f, e, 0, 0, 0, 1], [c, 0, d, 0, 1, 0, -d, 0, c]), [1, 0, 0, 0, a, -b, 0, b, a]);
};

/* every part in the space of its own bone: the lids as points, everything else as planes it is behind */
const rec = RIG.body();
const lid = b => /^lid/.test(b);
const pts = [];
const solid = [];
for (const p of rec.parts) {
  const faces = [];
  const T = zyx(p.rot || [0, 0, 0]);
  SHAPES[p.s || 'box'](p, q => faces.push(q.map(v => add(mv(T, v), p.at || [0, 0, 0]))));
  const bone = p.bone || 'root';
  if (bone === 'lid') continue; // the axle's caps are meant to touch
  if (lid(bone)) {
    for (const q of faces) q.forEach((v, i) => pts.push([bone, v], [bone, add(v, q[(i + 1) % q.length]).map(n => n / 2)], [bone, q.reduce(add).map(n => n / q.length)]));
    continue;
  }
  const all = faces.flat();
  const mid = all.reduce(add).map(n => n / all.length);
  const planes = faces
    .map(q => {
      let n = cross(sub(q[1], q[0]), sub(q[q.length - 1], q[0]));
      const l = Math.hypot(...n);
      if (l < 1e-9) return null;
      n = n.map(v => v / l);
      const d = dot(n, q[0]);
      return dot(n, mid) > d ? [n.map(v => -v), -d] : [n, d];
    })
    .filter(Boolean);
  solid.push({ bone, planes, id: p, mid, r: Math.max(...all.map(v => Math.hypot(...sub(v, mid)))) });
}
const order = Object.keys(rec.bones);
function frames(pose) {
  const W = {};
  for (const n of order) {
    const [up, x, y, z] = rec.bones[n];
    const k = pose[n] || [0, 0, 0, 0, 0, 0];
    const t = [(x || 0) + k[3], (y || 0) + k[4], (z || 0) + k[5]];
    const T = zyx(k).map(v => v * (k[6] || 1));
    W[n] = up == null ? { T, t } : { T: mm(W[up].T, T), t: add(W[up].t, mv(W[up].T, t)) };
  }
  return W;
}
/* how deep the lids are inside anything else in this pose, and where */
function deepest(pose, which = () => true) {
  const W = frames(pose);
  const P = pts.map(([b, v]) => add(W[b].t, mv(W[b].T, v)));
  const mid = W.lid.t;
  let m = { d: 0 };
  for (const s of solid) {
    if (!which(s.bone)) continue;
    const g = W[s.bone];
    const c = add(g.t, mv(g.T, s.mid));
    if (Math.hypot(...sub(c, mid)) > s.r * 1.1 + 75) continue; // nowhere near
    for (const p of P) {
      const q = tv(g.T, sub(p, g.t));
      let d = Infinity;
      for (const [n, e] of s.planes) if ((d = Math.min(d, e - dot(n, q))) <= m.d) break;
      if (d > m.d) m = { d, bone: s.bone, at: q.map(v => +v.toFixed(1)), c: s.id.c };
    }
  }
  return m;
}
const head = b => /^(wrist|band|flap|muz)/.test(b);
const say = m => `${m.d.toFixed(2)}${m.d > .35 ? ' ' + JSON.stringify(m) : ''}`;

let worst = { d: 0 };
for (let up = -6; up <= 74; up += 8)
  for (const lo of [-6, -30, -53, -76])
    for (const roll of [-11, 0, 11]) {
      const m = deepest({ ...G.bonesOf(up, lo, roll) }, head);
      if (m.d > worst.d) worst = { ...m, up, lo, roll };
    }
ok(worst.d < .35, `closed to wide open, tipped either way: no lid cuts into his head (deepest ${say(worst)})`);

/* played for real, in pictures of a 60th of a second */
const kinds = {
  idle: () => ({}),
  close: t => ({ tgt: [Math.cos(t) * 60, Math.sin(t) * 60, 95], lit: 6 }),
  far: t => ({ tgt: [400, 100 * Math.sin(t * 2), 95], lit: 3 }),
  r: t => ({ tgt: [100 + 80 * t, 50, 95], lit: 6, sen: t % 3 < 2 ? 2 : 0 }),
  hurt: t => ({ hurt: Math.floor(t * 60) % 50 === 0, stun: t % 4 > 3, low: t > 4 })
};
let into = { d: 0 };
let hid = 1e9;
let wild = 0;
const looks = {};
for (const [name, how] of Object.entries(kinds)) {
  const a = A.make('lids ' + name);
  for (let f = 0; f < 60 * (name === 'idle' ? 60 : 8); f++) {
    const t = f / 60;
    const o = A.step(a, { act: null, x: 0, y: 0, z: 0, face: 0, tgt: null, ext: 0, lit: 0, every: .4, sen: 0, won: 99, t, ...how(t) }, 1 / 60);
    if (how(t).tgt && f % 24 === 0) A.fire(a, { ap: 0, t: 1, emp: f % 96 === 0, mode: 'bolt' }, t);
    const [up, lo] = a.lids.out;
    if (![up, lo, a.lids.out[2]].every(Number.isFinite)) wild++;
    if (name === 'far' && t > 1 && a.lids.b > 1 && t - a.lastFire > .25) hid = Math.min(hid, up, -lo);
    const L = (looks[name] ||= { lo: 99, hi: -99, slow: 0 });
    L.lo = Math.min(L.lo, up);
    L.hi = Math.max(L.hi, up);
    if (up < 12 && a.lids.b > 1) L.slow++;
    if (f % (name === 'idle' ? 60 : 20) === 0) {
      const m = deepest(o.bones);
      if (m.d > into.d) into = { ...m, name, t };
    }
  }
}
ok(!wild, 'the lids are always at a real angle');
ok(into.d < .6, `idle, close up, far, in R and stunned: no lid cuts into him (deepest ${say(into)})`);
// a lens reaches 28.5 from the middle of his face
ok(Math.sin(hid * RAD) * 49.2 > 21, `in a fight at least the middle of every lens stays in sight between shots (lids at ${hid.toFixed(0)} degrees)`);
ok(looks.idle.lo < 0 && looks.idle.hi > 66 && looks.idle.slow > 60, `a minute of idle: he blinks, looks surprised (${looks.idle.hi.toFixed(0)}) and nods off (${(looks.idle.slow / 60).toFixed(1)} s)`);

/* E: the front of his head is its reach, so nothing of the lids is in front of it while it swings */
{
  const a = A.make('e');
  let most = 0;
  let after = 99;
  for (let f = 0; f < 90; f++) {
    const t = f / 60;
    const act = t > .5 && t < 1 ? { k: 'e', id: 1, g: 0, s: 1, half: .8, W: .19, A: .25, t: t - .5, reach: 440, hz: 9, out: 6 } : null;
    const o = A.step(a, { act, x: 0, y: 0, z: 0, face: 0, tgt: null, ext: 0, lit: 0, every: .4, sen: 0, won: 99, t }, 1 / 60);
    if (act && act.t > .19) {
      const W = frames({ ...o.bones, root: [0, 0, 0, 0, 0, 0] });
      const w = W.wrist;
      const g = o.bones.wrist[6] || 1;
      for (const [b, v] of pts) most = Math.max(most, tv(w.T, sub(add(W[b].t, mv(W[b].T, v)), w.t))[1] / g / g);
    }
    if (t > 1) after = Math.min(after, a.lids.out[0]);
  }
  ok(most < RIG.D.head + 1.5, `while E can hurt the lids stay behind the front of his head (${most.toFixed(1)}, the head ends at ${RIG.D.head})`);
  ok(after < 0, 'after the swing he blinks');
}
process.exit(bad ? 1 : 0);
