'use strict';
/* Motion for people made by prep: poses, feet, transitions and things in their hands. Looks only, nothing here changes the rules. Beebo is the first who uses it.
   What makes it different from playing the clips inside a .glb: moves are mixed as POSES (where the hips, the bat, the hands are) and the body is solved last, in every picture.
   So hands stay on what they hold and feet stay where they stand, also halfway from one move into another.

     const H = new Human(m.nodes, moves);     nodes: the resting skeleton (gfx.js keeps it on every model), moves: public/moves/<name>.json, where every pose and timing lives
     H.step(dt, I);                           I: { x, y, z, face, move, attack: { id, wind, every } or null, stance, carry, charge, look: [x, y] or null }. Speed is read from x and y
     charge in I: how far he is wound up, 1 is all the way, null when he is not. See "wind" in the moves file. A swing right after a full one is the big one (wind.swing)
     H.toss(name, d);                         plays another move of the moves file. d: seconds from now to its contact, if it has one.
                                            In the file, part: which part of him it is about (arm: his legs go on running, legs: his arms may go on swinging, none: all of him), into: seconds to blend in, first: a swing ends it, round: how far the free hand swings out in front of him on its way into it
     ball: 1 in I     he has the ball, it lies in the mitt on his left hand (H.at('ball')). Then only the right hand swings the bat, and the mitt does what "mitt" in the moves file says
     H.landed();                              the rules say the hit landed: the strike is now, and the bat bites. With wait: 1 in I the strike never comes before that, it stops half a step of the rules short. attack.t is the rules' own clock, dist how far away the target stands
     H.apply(bones);                          turns the bones. H.eyes: for the item (gfx.js), H.at('barrel'): where something is in the world, see at()

   In one step:  1 what he does (idle, run, attack) gives a pose   2 the change from the last thing he did fades out with its speed kept (ease)   3 springs: body, helmet, bag
                 4 feet: planted ones stay put in the world, the others step   5 the body is solved: hips, back, shoulders, then the bat, then hands onto the bat, legs onto the feet
   Places in a pose are [to his left, forward, up] in game units, angles [lean forward, tip to his left, turn to his left] in degrees, like in tools/blender/moves.py.
     hips, turn, chest    as in moves.py        head      which way the helmet points, whatever the body does
     shrugL, shrugR       a shoulder: [forward, up] in degrees. Shoulders also follow the hand by themselves (rig.shoulder)
     grip, aim            the bat: where the hold is, seen from the chest (so it is always in reach), and where the barrel points, seen from the ground: [turn to his left, up]. Turns go on past 180, so a swing goes the way round it was written
     holdL, holdR         1: that hand is on the bat, 0: it is where handL or handR says, also seen from the chest. In between it travels
     ride                 1: the bat lies on his shoulder. aim is then seen from the chest too, so bat, hand and coat move as one thing and nothing has to push them apart
     slide                the top hand along the handle, in units              fistL, fistR   0 open, 1 closed
     elbowL, elbowR       which way the elbow points                           footL, footR   [left, forward, turned out, heel up], where the ball of the foot stands
     palmL                [turn to his left, up, how much]: where the free left hand turns its palm, for the mitt (H.mitt). ball: how far the ball he holds is above the mitt right now
     riseL, riseR         how far up that foot is held, for a lifted knee or a jump. The hips go up with their own number
     whole                all of him at once, feet and bat too, about the spot he stands on: [to his left, forward, up, lean forward, tip to his left, turn to his left]. This is what carries weight:
                          from the match camera the helmet hides his arms, but a lean of 25 degrees moves all of him. A clip may end a whole turn further (360)
     (puffs in a clip, not in a pose: dust, see puff())
     squash               0.1 is a tenth lower and wider, -0.1 taller and thinner. Drawn by world.js (H.squash)
     lids                 [narrow, wide, closed], gaze [left, up] in units on the face */
(root => {
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => {
  x = cl((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

const wrap = a => a - TAU * Math.round(a / TAU);
const hash = n => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

// the exact spring from gimbal.js: the same at any frame rate
const spr = (x, v, hz, z, dt) => root.GimbalAnim.spr(x, v, hz, z, dt);
/* ---------- vectors [x, y, z] and turns [x, y, z, w]. x is his right, y forward, z up ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

const across = (v, n) => {
  const p = sub(v, mul(n, dot(v, n)));
  return len(p) > 1e-4 ? unit(p) : unit(cross(n, Math.abs(n[2]) < .9 ? [0, 0, 1] : [0, 1, 0]));
};

const qm = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];

const qc = q => [-q[0], -q[1], -q[2], q[3]];
const I4 = [0, 0, 0, 1];

const qv = (q, v) => {
  const t = mul(cross(q, v), 2);
  const u = cross(q, t);
  return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]];
};

const qa = (ax, r) => {
  const s = Math.sin(r / 2);
  return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(r / 2)];
};
const qz = r => [0, 0, Math.sin(r / 2), Math.cos(r / 2)];

const qlog = q => {
  const s = q[3] < 0 ? -1 : 1;
  const l = Math.hypot(q[0], q[1], q[2]);
  if (l < 1e-9) return [0, 0, 0];
  const a = (2 * Math.atan2(l, q[3] * s) * s) / l;
  return [q[0] * a, q[1] * a, q[2] * a];
};

const qexp = v => {
  const a = len(v);
  return a < 1e-9 ? I4 : qa(mul(v, 1 / a), a);
};

const slerp = (a, b, k) => qm(a, qexp(mul(qlog(qm(qc(a), b)), k)));

// the shortest turn from a to b
const qt = (a, b) => {
  const d = dot(a, b);
  if (d < -.99999) return qa(across([0, 0, 1], a), Math.PI);
  const c = cross(a, b);
  const q = [c[0], c[1], c[2], 1 + d];
  const l = Math.hypot(...q);
  return q.map(v => v / l);
};

const turned = a => qm(qz((a[2] || 0) * RAD), qm(qa([0, 1, 0], -(a[1] || 0) * RAD), qa([1, 0, 0], -(a[0] || 0) * RAD)));

// from the three axes it turns x, y and z into
const basis = (x, y, z) => {
  const t = x[0] + y[1] + z[2];
  let q;
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  } else if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  } else if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  } else {
    const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
    q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  }
  return q;
};

const V = p => [-p[0], p[1], p[2]];

/* ---------- poses ---------- */
const BASE = { hips: [0, 0, 0], turn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], shrugL: [0, 0], shrugR: [0, 0], grip: [-14, 26, 78], aim: [-120, 45], holdL: [1], holdR: [1], slide: [0], handL: [40, 4, 52], handR: [-40, 4, 52], elbowL: [.8, -.8, -.6], elbowR: [-.8, -.8, -.6],
  fistL: [.35], fistR: [.35], footL: [17, 0, 6, 0], footR: [-17, 0, 6, 0], ride: [0], lids: [0, 0, 0], gaze: [0, 0],
  palmL: [0, 0, 0], ball: [0], riseL: [0], riseR: [0], whole: [0, 0, 0, 0, 0, 0], squash: [0] }; // how far up a foot is held off the street, for as long as the pose says so
const NAMES = Object.keys(BASE);
const UPPER = new Set(['chest', 'head', 'shrugL', 'shrugR', 'grip', 'aim', 'holdL', 'holdR', 'slide', 'handL', 'handR', 'elbowL', 'elbowR', 'fistL', 'fistR', 'ride', 'lids', 'gaze', 'palmL', 'ball']);

const arr = v => (Array.isArray(v) ? v : [v]);

const full = p => {
  const o = {};
  for (const n of NAMES) o[n] = arr(p[n] ?? BASE[n]).slice();
  return o;
};

const third = q => turned(q.chest.map(x => x / 3));
const chestOf = q => {
  const t = third(q);
  return qm(turned(q.turn), qm(t, qm(t, t)));
};
const batOf = a => qm(qz(a[0] * RAD), qa([1, 0, 0], a[1] * RAD));

/* one smooth curve through keys [time, value]. It never swings past a key by itself (an overshoot is written as a key),
   it stops at the highest and lowest ones, and its speed never jumps. loop: it goes round */
function curve(keys, loop = 0) {
  const n = keys.length;
  const T = keys.map(k => k[0]);
  const Y = keys.map(k => k[1]);
  const M = [];
  const dims = Y[0].length;
  const h = i => T[i + 1] - T[i];

  if (loop) {
    const t = [T[n - 1] - loop, ...T, T[0] + loop, (T[1] ?? T[0]) + loop];
    const y = [Y[n - 1], ...Y, Y[0], Y[1] || Y[0]];
    T.length = Y.length = 0;
    T.push(...t);
    Y.push(...y);
  }
  const m = T.length;

  for (let d = 0; d < dims; d++) {
    const s = [];
    const q = (M[d] = new Array(m).fill(0));
    for (let i = 0; i < m - 1; i++) s.push((Y[i + 1][d] - Y[i][d]) / Math.max(1e-6, h(i)));
    for (let i = 1; i < m - 1; i++) {
      if (s[i - 1] * s[i] > 0) {
        const a = 2 * h(i) + h(i - 1);
        const b = h(i) + 2 * h(i - 1);
        q[i] = (a + b) / (a / s[i - 1] + b / s[i]);
      }
    }
  }

  return t => {
    if (loop) t = t - loop * Math.floor(t / loop);
    let i = 0;
    while (i < m - 2 && t >= T[i + 1]) i++;
    const H = Math.max(1e-6, h(i));
    const u = cl((t - T[i]) / H, 0, 1);
    const u2 = u * u;
    const u3 = u2 * u;
    const out = new Array(dims);
    for (let d = 0; d < dims; d++) {
      out[d] =
        m < 2
          ? Y[0][d]
          : (2 * u3 - 3 * u2 + 1) * Y[i][d] +
            (u3 - 2 * u2 + u) * H * M[d][i] +
            (3 * u2 - 2 * u3) * Y[i + 1][d] +
            (u3 - u2) * H * M[d][i + 1];
    }
    return out;
  };
}

/* a move: a list of keys for each part of the pose, each with its own times, so hips can lead and the bat can follow.
   "$" is whatever the stance does there, "$+" the same one whole turn further. "=" is what he comes back to: the ready
   pose of the attack (guard) */
function track(tracks, base, loop = 0, after = base) {
  const C = {};
  const on = v => v.map((x, i) => (i ? x : x + 360));
  for (const n in tracks) {
    const L = tracks[n].map(([t, v]) => [
      t,
      v === '$' ? base[n] : v === '$+' ? on(base[n]) : v === '=' ? after[n] : v === '=+' ? on(after[n]) : arr(v)
    ]);
    C[n] = curve(L, loop);
  }
  return (t, out) => {
    for (const n in C) out[n] = C[n](t);
    return out;
  };
}

const flipped = {
  hips: v => [-v[0], v[1], v[2]],
  whole: v => [-v[0], v[1], v[2], v[3], -v[4], -v[5]],
  squash: v => v,
  turn: v => [v[0], -v[1], -v[2]],
  chest: v => [v[0], -v[1], -v[2]],
  head: v => [v[0], -v[1], -v[2]]
};

// half a stride written down, the other half with left and right swapped
const twice = tracks => {
  const o = {};
  for (const n in tracks) {
    o[n] = [...tracks[n], ...tracks[n].map(([t, v]) => [t + .5, flipped[n](v)])];
  }
  return o;
};

/* ---------- feet, see walk() ---------- */
// a foot turns only so fast: most radians a second
const turnBy = (angle, most, dt) => cl(angle, -most * dt, most * dt);

/* a foot leaves the street. kind: 'run' or 'step', d: seconds a step takes, high: how far up */
const lift = (f, kind, d, high) => {
  const from = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, heel: f.heel };
  Object.assign(f, { on: 0, q0: null, kind, u: 0, d, high, from, land: null });
};

/* ---------- one character ---------- */
class Human {
  constructor(nodes, moves, set = {}) {
    this.M = moves;
    this.set = set;
    this.bind(nodes);
    this.load();
    this.seed = set.seed || 1;
    this.reset();
  }

  /* the resting skeleton, in game units */
  bind(nodes) {
    const N = (this.N = nodes.map(n => ({ ...n })));
    const B = (this.B = {});
    for (const n of N) {
      const p = n.parent >= 0 ? N[n.parent] : null;
      n.up = p;
      n.Q = p ? qm(p.Q, n.q) : n.q;
      n.S = (p ? p.S : 1) * n.s[0];
      n.P = p ? add(p.P, qv(p.Q, mul(n.t, p.S))) : n.t;
      B[n.name] = n;
    }

    const H = (this.H = k => B[k].P);
    const d = (a, b) => len(sub(H(a), H(b)));
    this.arm = [d('armL', 'foreL'), d('foreL', 'handL')];
    this.leg = [d('legL', 'shinL'), d('shinL', 'footL')];
    this.fingers = N.flatMap(n => {
      const m = /^(Left|Right)Hand(\w+?)\d$/.exec(n.name);
      return m ? [{ name: n.name, above: n.up.name, k: m[1][0], kind: m[2] === 'Thumb' ? 'thumb' : 'finger' }] : [];
    });
    this.driven = N.filter(n => n.up && !/^eye/.test(n.name) && n.bone);

    this.own = {};
    for (const s of 'LR') {
      const w = s === 'L' ? 'Left' : 'Right';
      const f = unit(sub(H(w + 'HandMiddle1'), H('hand' + s)));
      const g = across(sub(H(w + 'HandIndex1'), H(w + 'HandPinky1')), f);
      const n = cross(f, g);
      this.own[s] = { f, g, n: s === 'L' ? mul(n, -1) : n };
      const o = this.own[s];
      o.Q = basis(o.f, o.g, cross(o.f, o.g));
    }
  }

  /* curves from the moves file. Call it again after changing a number in there */
  load() {
    const M = this.M;
    this.stances = {};
    for (const k in M.stances) {
      const q = (this.stances[k] = full(M.stances[k].pose));
      /* where a bat on the shoulder points, seen from the ground: a swing starts from there */
      q.from = q.aim.slice();
      if (q.ride[0]) {
        const d = qv(qm(chestOf(q), batOf(q.aim)), [0, 1, 0]);
        const z = Math.atan2(-d[0], d[1]) / RAD;
        q.from = [z + 360 * Math.round((q.aim[0] - z) / 360), Math.asin(cl(d[2], -1, 1)) / RAD];
      }
    }
    const any = full({});
    const R = M.run;
    this.runs = {};
    for (const k in R.carry) this.runs[k] = track({ ...twice(R.body), ...R.carry[k].tracks }, any, 1);
    this.hits = {};
    /* the same swing, all the way wound up: it leaves from the wind up and what comes after the hit is its own */
    const big = M.wind && M.wind.swing;
    this.big = {};
    this.homers = {}; // and the one that meets the ball on its way back to him
    for (const k in M.stances) {
      const from = { ...this.stances[k], aim: this.stances[k].from };
      this.hits[k] = track(M.attack.tracks, from, 0, this.stances[M.attack.guard]);
      if (big) this.big[k] = track({ ...M.attack.tracks, ...big.tracks }, from, 0, this.stances[M.attack.guard]);
      if (big && M.wind.homer) this.homers[k] = track({ ...M.attack.tracks, ...big.tracks, ...M.wind.homer.tracks }, from, 0, this.stances[M.attack.guard]);
    }
    this.reaches = {};
    for (const k in M) if (M[k] && Array.isArray(M[k].reach)) this.reaches[k] = track({ reach: M[k].reach.map(([t, v]) => [t, [v]]) }, {});
    if (M.mitt) this.mitts = track(M.mitt.tracks, full({}));
    /* standing still he winds up through these, from whatever stance he was in. While he walks see charged() */
    this.winds = {};
    if (M.wind) for (const k in M.stances) this.winds[k] = track(M.wind.tracks, { ...this.stances[k], aim: this.stances[k].from });
  }

  num(k) {
    return this.set[k] ?? this.M.numbers[k];
  }

  reset() {
    this.t = 0;
    this.last = null;
    this.was = null;
    this.off = null;
    this.act = null;
    this.mode = '';
    this.ph = 0;
    this.go = 0;
    this.v = [0, 0];
    this.sway = [0, 0, 0, 0];
    this.nod = [0, 0, 0, 0, 0, 0];
    this.nodT = null;
    this.trail = [0, 0, 0, 0];
    this.lap = 0;
    this.bends = {};
    this.low = null;
    this.hz0 = null;
    this.throwT = null;
    this.wound = 0;
    this.woundT = 0;
    this.have = 0;
    this.puffs = [];
    this.puffT = -1;
    this.puffOf = null;
    this.side = null;
    this.doneId = null;
    this.was2 = null;
    this.bag = null;
    this.feet = null;
    this.idleT = 0;
    this.stance = null;
  }

  /* ---------- 1. what he does ---------- */
  /* standing: patient. Weight goes from one leg to the other now and then, a breath, a look around, a new hold on the
     bat. Every habit has its own clock and they are the same every time for the same seed */
  idle(p, name, t) {
    const S = this.M.stances[name];
    const h = S.habits || {};
    this.flair = 0;
    const amt = this.num('idle');
    const every = (k, gap, long) => {
      const n = Math.floor((t + k * 3.7) / gap);
      const at = t + k * 3.7 - n * gap - hash(n * 7 + k * 31 + this.seed) * (gap - long);
      return at > 0 && at < long ? [at / long, n] : [-1, n];
    };
    const bump = u => (u < 0 ? 0 : Math.sin(Math.PI * u) ** 2);

    /* a song only he hears: knees on every beat, the head nods on it, the hips change sides on every second one. The bat
       hangs from his hand, so it comes a little later */
    if (h.groove) {
      const g = h.groove * amt;
      const b = t / .64;
      const hit = u => Math.max(0, Math.sin(TAU * u)) ** 1.4; // down and back up, then a rest
      const side = Math.sin(Math.PI * b);
      p.hips[2] -= hit(b % 1) * 5 * g;
      p.hips[0] += side * 2.6 * g;
      p.turn[1] -= side * 2.5 * g;
      p.chest[1] += side * 4 * g;
      p.chest[0] += hit((b + .94) % 1) * 3 * g;
      p.head[0] += (hit((b + .88) % 1) * 9 - 2) * g;
      p.head[1] += side * 3 * g;
      p.shrugL[1] += hit((b + .9) % 1) * 5 * g;
      p.aim[1] += hit((b + .8) % 1) * 5 * g;
      p.aim[0] += Math.sin(Math.PI * (b - .3)) * 4 * g;
    }

    // in quickly, out slowly, then nothing for a while
    const b = (t / 3.9) % 1;
    const breath = (b < .36 ? sm(0, .36, b) : 1 - sm(.4, .92, b)) * amt;
    p.chest[0] -= breath * 2.2;
    p.shrugL[1] += breath * 5;
    p.shrugR[1] += breath * 3.6;
    p.hips[2] += breath * .5;
    p.grip[2] += breath * .8;

    {
      const gap = 5.2;
      const n = Math.floor(t / gap);
      const side = k => (hash(k * 13 + this.seed) - .5) * 2;
      const u = sm(0, .24, (t / gap) % 1);
      const w = mix(side(n - 1), side(n), u) * (h.weight ?? 1) * amt;
      const dip = Math.sin(Math.PI * u) * amt;
      p.hips[0] += w * 8;
      p.hips[2] -= dip * 2.6;
      p.turn[1] -= w * 4;
      p.turn[2] += w * 5;
      p.chest[1] += w * 7;
      p.chest[2] -= w * 6;
      p.head[1] += w * 3;
    }

    if (h.waggle) {
      const [u] = every(1, 4.6, 1.5);
      const k = u < 0 ? 0 : sm(0, .2, u) * (1 - sm(.75, 1, u)) * amt;
      p.aim[0] += Math.sin(u * TAU * 2) * 13 * k * h.waggle;
      p.aim[1] += Math.cos(u * TAU * 2) * 9 * k * h.waggle - 9 * k;
      p.grip[2] += Math.sin(u * TAU * 2 + 1) * 2 * k;
      p.hips[2] -= k * 1.6;
      p.turn[2] += Math.sin(u * TAU * 2 - .8) * 3 * k;
    }

    if (h.tap) {
      const [u] = every(2, 5.4, .95);
      const k =
        u < 0
          ? 0
          : [0, .34, .62].reduce((s, a, i) => {
              const q = (u - a) / .3;
              return s + (q > 0 && q < 1 ? 4 * q * (1 - q) * (1 - i * .3) : 0);
            }, 0) * amt;
      p.aim[1] += k * 21 * h.tap;
      p.grip[2] += k * 3;
      p.shrugR[1] += k * 7;
      p.head[1] -= k * 3;
    }

    if (h.heft) {
      const [u] = every(3, 6.8, 1.35);
      const k = u < 0 ? 0 : (u < .45 ? sm(0, .45, u) : 1 - sm(.5, .68, u)) * amt;
      const drop = u < .66 ? 0 : Math.exp(-(u - .66) * 16) * amt;
      p.aim[1] += k * 24 * h.heft;
      p.grip[2] += k * 4;
      p.chest[1] += k * 8;
      p.chest[0] -= k * 5;
      p.hips[0] += k * 4;
      p.shrugR[1] += k * 12;
      p.hips[2] -= drop * 3.5;
      p.shrugR[1] -= drop * 9;
      p.chest[0] += drop * 5;
    }

    // sets his helmet straight. Very seriously
    if (h.nudge && p.holdL[0] < .01) {
      const [u] = every(5, 11.5, 1.5);
      const k = u < 0 ? 0 : sm(0, .3, u) * (1 - sm(.68, 1, u)) * amt;
      const pull = u < 0 ? 0 : (sm(.38, .5, u) - sm(.56, .7, u)) * amt;
      const to = [17, 37, 110];
      for (let i = 0; i < 3; i++) p.handL[i] = mix(p.handL[i], to[i], k);
      p.handL[2] -= pull * 5;
      p.head[0] += pull * 13 + k * 3;
      p.fistL[0] = mix(p.fistL[0], .55, k);
      p.elbowL[2] = mix(p.elbowL[2], -1, k);
      p.shrugL[1] += k * 6;
    }

    // opens the top hand and takes hold again
    {
      const [u] = every(4, 7.3, .8);
      const k = bump(u);
      p.fistR[0] -= k * .55 * amt;
      p.slide[0] += k * 1.8 * amt;
      p.fistL[0] -= bump(u < 0 ? -1 : cl(u * 1.6 - .6, 0, 1)) * .3 * amt;
    }

    // the eyes go first, the heavy helmet follows
    {
      const gap = 4.4;
      const n = Math.floor(t / gap);
      const r = hash(n * 5 + 3 + this.seed);
      const on = r > .42;
      const dir = r > .72 ? 1 : -1;
      const u = (t / gap) % 1;
      const e = on ? sm(.1, .13, u) * (1 - sm(.55, .59, u)) : 0;
      const hd = on ? sm(.13, .26, u) * (1 - sm(.6, .78, u)) : 0;
      p.gaze[0] += e * dir * 3.4 - hd * dir * 2;
      p.gaze[1] += e * (hash(n + 9) - .4) * .8;
      p.head[0] -= hd * 3 * amt;
      p.head[2] += hd * dir * 26 * amt;
      p.head[1] -= hd * dir * 5 * amt;
      p.chest[2] += hd * dir * 7 * amt;
    }

    // now and then he shows off, one after the other
    if (h.flair && amt) {
      const gap = 8.5;
      const n = Math.floor(t / gap);
      const F = this.M.flair[h.flair[n % h.flair.length]];
      const at = t - n * gap - 3.4;
      if (at > 0 && at < F.end && (!F.ball || (this.mitt && this.have >= 1))) {
        const q = track(F.tracks, full(S.pose))(at, {});
        const k = sm(0, .16, at) * (1 - sm(F.end - .3, F.end, at));
        if (q.aim) q.aim[1] -= 360 * Math.round((q.aim[1] - p.aim[1]) / 360) * (at > F.end - .5 ? 1 : 0);
        for (const c in q) p[c] = p[c].map((v, i) => mix(v, q[c][i], k));
        if (F.ball) this.flair = k;
      }
    }

    {
      const gap = 3.1;
      const n = Math.floor(t / gap);
      const at = hash(n * 3 + 1 + this.seed) * 2.5;
      const u = (t - n * gap - at) / .15;
      const two = hash(n * 11 + this.seed) > .8 ? (t - n * gap - at - .24) / .13 : -1;
      p.lids[2] = Math.max(p.lids[2], bump(u > 0 && u < 1 ? u : -1) ** .5, bump(two > 0 && two < 1 ? two : -1) ** .5);
    }
  }

  /* the second in the attack's own time, for a real wind up of any length. After the hit it runs at its own speed,
     faster only when the next attack would not wait */
  attackTime(a) {
    const M = this.M.attack;
    const C = M.contact;
    const w = Math.max(.02, a.wind);
    if (a.t < w) return C * (a.skip + ((1 - a.skip) * a.t) / w);

    let t = a.t - w;
    const h = a.hold || 0;
    if (h) t -= .85 * (t < h ? t : h * (1 - sm(h, h + .16, t)));
    /* the bat bites for a moment, then makes up for it */
    if (a.big) return C + t;
    return C + t * Math.max(1, (M.ready - C) / Math.max(.1, a.every - w));
  }

  /* the rules say it landed. Only then does the bat meet anything */
  landed(hold = this.num('bite'), home = 0) {
    const a = this.act;
    if (a && home && this.M.wind && this.M.wind.homer) a.home = a.big = 1;
    if (a && !a.ok) {
      a.hold = hold;
      a.ok = 1;
      if (a.t < a.wind) a.snap = 1;
    }
  }

  /* takes `whole` and `squash` from q. While he runs his legs have work to do, so he only gets a part, k. A full spin stays a full spin */
  whole(p, q, k, spin) {
    if (q.whole) p.whole = q.whole.map((v, i) => v * (i === 5 && spin ? 1 : k));
    if (q.squash) p.squash = q.squash.map(v => v * k);
  }

  /* dust, where a clip says his weight meets the street: puffs: [[time, how hard, which way (degrees to his left) or null for all round], ...]. They wait in H.puffs for whoever draws them */
  puff(list, id, t) {
    if (this.puffOf !== id) { this.puffOf = id; this.puffT = -1; }
    const I = this.last;
    const z = this.size || 1;
    if (list && I) for (const [at, k, way] of list) if (at > this.puffT && at <= t) this.puffs.push([I.x * z, I.y * z, k, way == null ? null : [-Math.sin(I.face + way * RAD), Math.cos(I.face + way * RAD)]]);
    this.puffT = t;
  }

  /* winding up. w: how far, 1 is all the way, and it goes on counting while he holds it */
  charged(p, w, st, run) {
    const M = this.M.wind;
    const u = Math.min(1, w);
    const over = Math.max(0, w - 1);
    if (run) {
      const k = sm(0, .7, u);
      const c = this.winds[st](u, full(this.stances[st]));
      const k0 = sm(0, .3, u);
      for (const n of UPPER) p[n] = p[n].map((v, i) => mix(v, c[n][i], k0));
      const [lean, , round] = M.walk.turn;
      p.turn[0] = mix(p.turn[0], lean, k);
      p.turn[2] = mix(p.turn[2], round + p.turn[2] * .4, k);
      p.hips[2] += M.walk.low * k;
    } else {
      this.winds[st](u, p);
    }
    if (run) this.whole(p, this.winds[st](u, {}), .5);
    /* all the way: he is a spring. The bat draws small circles behind him and he sinks into it, over and over */
    const h = sm(0, .25, over) * (run ? .5 : 1);
    const a = TAU * over * 1.15;
    p.aim[0] += Math.sin(a) * 11 * h;
    p.aim[1] += (1 - Math.cos(a)) * 6 * h;
    p.grip[2] += Math.sin(a + 1) * 1.6 * h;
    p.hips[2] -= (1 - Math.cos(a)) * 1.6 * h;
    p.chest[2] -= (1 - Math.cos(a)) * 3 * h;
    if (!run) p.riseL[0] += Math.sin(a - .6) * 4 * h;
    p.whole[3] += Math.sin(this.t * 62) * 1.1 * h; // he strains to hold it
  }

  pose(I) {
    const st = (I.fight && !this.act && !(this.go > 0) && this.throwT == null && this.M.attack.guard) || I.stance;
    const p = full(this.stances[st]);
    this.winding = I.charge != null;
    const a = this.act;
    const run = this.go > 0;
    let mode = 'idle:' + st;

    if (run) {
      const c = this.runs[I.carry] || Object.values(this.runs)[0];
      c(this.ph, p);
      mode = 'run:' + I.carry + ':' + this.lap;
      const k = cl(this.speed / this.M.run.speed, .45, 1.25);
      for (const n of ['turn', 'chest']) p[n][0] *= k;
    }

    if (a) {
      const T = this.attackTime(a);
      const hits = a.home ? this.homers : a.big ? this.big : this.hits;
      const from = a.big ? this.M.wind.stance : st;
      const q = hits[from](T, full(this.stances[from]));
      a.T = T;
      this.puff((a.home ? this.M.wind.homer : a.big ? this.M.wind.swing : this.M.attack).puffs, a.id, T);
      {
        const k = a.big ? 0 : .6 * cl((.2 - a.wind) / .13, 0, 1);
        /* swinging very fast: the body turns less, the bat goes as far as ever */
        if (k) {
          const c = hits[from](this.M.attack.contact, {});
          for (const n of ['turn', 'chest', 'hips']) q[n] = q[n].map((v, i) => mix(v, c[n][i], k));
        }
      }
      const nr = this.M.attack.near;
      if (nr && a.dist) {
        const w = cl((nr.from - a.dist) / (nr.from - nr.to), 0, 1) * sm(.1, .2, T) * (1 - sm(.3, .5, T));
        q.hips[1] += nr.hips * w;
        q.grip[1] += nr.grip * w;
      }
      if (run) {
        for (const n of UPPER) if (n !== 'chest') p[n] = q[n];
        p.chest = [mix(p.chest[0], q.chest[0], .5), q.chest[1] * .5, q.chest[2] * .75];
        this.whole(p, q, .5, a.home);
        mode = 'hit+run' + this.lap + '.';
      } else {
        for (const n of NAMES) p[n] = q[n];
        mode = 'hit';
      }
      mode += a.id + (a.home ? 'h' : '');
    } else if (I.charge != null && this.M.wind) {
      this.charged(p, I.charge, st, run);
      mode = 'wind:' + (run ? this.lap : '');
    } else if (!run) {
      this.idle(p, st, this.idleT);
    }
    if (this.throwT != null) mode = this.thrown(p, mode);
    if (this.mitt) this.gloved(p, a, I);
    if (this.mitt) this.watch(p, a, I);
    return [p, mode];
  }

  /* a ball is up in the air for him (I.sky: x, y, h of it, left: seconds until it is down): his head goes back, his eyes stay on it wherever he runs, and the open mitt goes up to meet it.
     Winding up or swinging he only looks */
  watch(p, a, I) {
    const S = I.sky;
    const t = S ? 1 : 0;
    this.sky = (this.sky || 0) + cl(t - (this.sky || 0), -.12, .08);
    const k = sm(0, 1, this.sky);
    if (S) {
      const z = this.size || 1;
      const to = wrap(Math.atan2(I.x - S.x / z, S.y / z - I.y) - I.face) / RAD;
      if (Math.hypot(S.x / z - I.x, S.y / z - I.y) > 20) this.skyAt = this.skyAt == null ? to : this.skyAt + (wrap((to - this.skyAt) * RAD) / RAD) * .15;
      this.skyUp = 1 - cl((S.left - .1) / .7, 0, 1);
    } else if (!this.sky) this.skyAt = null;
    if (!k || (this.throwT != null && /^(grab|dive|snag|leap|ride)$/.test(this.throwAs))) return;
    const side = cl(wrap((this.skyAt || 0) * RAD) / RAD, -70, 70);
    p.head[0] = mix(p.head[0], -32 + 18 * p.ride[0], k); // with the bat on his shoulder there is less room
    p.head[2] += side * .7 * k;
    p.gaze[1] += 2 * k;
    p.lids[0] *= 1 - k;
    if (a || this.winding || this.throwT != null) return;
    const h = k * (.35 + .65 * this.skyUp); // at first only half way up, the last bit as it comes down
    const b = (side + 10) * RAD;
    p.handL = p.handL.map((v, i) => mix(v, [34 + Math.sin(b) * 16, 10 + Math.cos(b) * 18, 150][i], h));
    p.palmL = [mix(p.palmL[0], side, h), mix(p.palmL[1], 76, h), 1];
    p.fistL[0] *= 1 - h;
    p.holdL[0] *= 1 - k;
    p.shrugL = [mix(p.shrugL[0], 10, h), mix(p.shrugL[1], 26, h)];
  }

  /* the ball lies in the mitt: the left hand stays off the bat. While he winds up it points at whoever is about to get
     it, in a swing it flies out to the other side */
  gloved(p, a, I) {
    const M = this.M.mitt;
    if (!p.palmL[2]) p.palmL = [...M.show, 1];
    const k = sm(0, 1, this.have);
    if (!k) return;
    /* standing and walking he holds it out to the side, where it can be seen from above */
    const out = this.throwT != null ? 0 : (this.go > 0 ? .8 : 1 - (this.flair || 0)) * k * (1 - p.holdL[0]);
    p.handL = p.handL.map((v, i) => mix(v, M.carry[i], out));
    p.ball[0] += (M.float + 3 * Math.sin(this.t * 3.4)) * out; // it hangs over the mitt by itself
    if (p.holdL[0] <= 0) return;
    const w = p.holdL[0] * k;
    const q = a ? this.mitts(a.T, {}) : this.mitts(0, {});
    for (const n of ['handL', 'elbowL', 'palmL', 'shrugL', 'fistL']) p[n] = p[n].map((v, i) => mix(v, q[n][i], w));
    p.holdL[0] -= w;
  }

  /* he pulls at the ball from afar: the mitt goes out to where it is. from: that place in the world. C: the move, its
     reach says when */
  reachFor(p, t, C) {
    const I = this.last;
    const k = cl(this.reaches[this.throwAs](t, {}).reach[0], 0, 1);
    if (!this.from || !I || !(k || C.turn)) return;
    const z = this.size || 1;
    const dx = this.from[0] / z - I.x;
    const dy = this.from[1] / z - I.y;
    if (Math.hypot(dx, dy) > 25 || this.side == null) {
      const to = wrap(Math.atan2(-dx, dy) - I.face) / RAD;
      this.side = this.side == null ? to : this.side + (wrap((to - this.side) * RAD) / RAD) * .1;
    }
    /* his left arm reaches from a little across his chest to far behind him on the left. The rest is his back turning */
    const side = wrap(this.side * RAD) / RAD;
    /* C.turn: a leap. All of him turns to the ball in the air, at most that far, the arm does the rest */
    const way = C.turn ? cl(side < -125 ? side + 360 : side, -C.turn, C.turn) : 0;
    this.twist = way * sm(0, .15, t) * (1 - sm(.26, .66, t));
    let at = cl((side < -125 ? side + 360 : side) - way, -40, 150);
    /* when he runs past the ball it is suddenly on his other side: the arm swings over to it, at most 260 degrees a second */
    if (this.reachAt != null) at = this.reachAt + cl(at - this.reachAt, -260 * (this.throwT - this.reachT), 260 * (this.throwT - this.reachT));
    this.reachAt = at;
    this.reachT = this.throwT;
    const a = at * RAD;
    const up = (C.up || 0) * RAD;
    const to = [14 + Math.sin(a) * 36 * Math.cos(up) + 42 * Math.sin(up) /* past his helmet, not in front of his eyes */, 8 + Math.cos(a) * 42 * Math.cos(up), 92 + 34 * Math.sin(up)];
    p.handL = p.handL.map((v, i) => mix(v, to[i], k));
    p.palmL = [mix(p.palmL[0], at, k), mix(p.palmL[1], (C.up || 0) + 8, k), 1];
    p.chest[2] += (at - 40) * .2 * k;
    p.head[2] += cl(at, -30, 60) * .6 * k;
  }

  /* only to show that a hand can leave the bat and take it again: lets go, reaches into the bag, throws, takes hold */
  thrown(p, mode) {
    const M = this.M[this.throwAs] || this.M.toss;
    const S0 = this.stances[this.stance || this.M.first || Object.keys(this.stances)[0]];
    const f = track(M.tracks, { ...S0, aim: S0.from });
    /* a move with a contact is stretched so that the contact comes when the rules say. On the run it ends sooner */
    const C = M.contact;
    const d = this.throwD || C;
    const t = !C ? this.throwT : this.throwT < d ? (this.throwT * C) / d : C + this.throwT - d;
    if (t > (this.go > 0 && M.leave ? M.leave : M.end)) {
      this.throwT = null;
      return mode;
    }
    const q = f(t, {});
    /* a slide belongs to the legs: the bat goes on winding up or swinging through it. A throw belongs to the arm: the legs
       go on running, and a wind up only gives it the hand */
    const as = this.throwAs;
    const busy = this.act || this.winding;
    if (!busy) this.puff(M.puffs, this.throwN + as, t);
    const legs = M.part === 'legs';
    const mine = n => (legs ? !busy || !UPPER.has(n) : M.part !== 'arm' || (UPPER.has(n) ? !busy || (n !== 'chest' && !/R$|^grip|^aim/.test(n)) : !busy && !(this.go > 0)));
    /* a swing takes the legs back little by little while he gets up */
    const own = legs && this.act ? (t > C ? cl((M.end - t) / (M.end - C), 0, 1) : 1) * cl(1 - this.act.t / .12, 0, 1) : 1;
    for (const n in q) if (n !== 'whole' && n !== 'squash' && mine(n)) p[n] = own < 1 && p[n] ? q[n].map((v, i) => mix(p[n][i], v, own)) : q[n];
    this.twist = 0;
    if (this.reaches[as] && this.mitt) this.reachFor(p, t, M);
    const w0 = [p.whole, p.squash];
    if (!busy || legs) this.whole(p, q, legs ? (busy ? .6 : 1) : this.go > 0 ? .6 : 1, M.spin);
    if (this.twist) p.whole = p.whole.map((v, i) => (i === 5 ? v + this.twist : v));
    if (own < 1) { p.whole = p.whole.map((v, i) => mix(w0[0][i], v, own)); p.squash = p.squash.map((v, i) => mix(w0[1][i], v, own)); }
    return 'toss:' + as + (this.go > 0 && !legs ? '>' : '') + (busy ? (this.act ? ':' + this.act.id : ':wind') + '+' : '');
  }

  /* ---------- 2. from one thing into the next: what is left of the old pose, and its speed, fades out ---------- */
  ease(p, mode, dt) {
    const L = {
      hit: this.num('intoHit'),
      'hit+run': .1,
      run: this.num('intoRun') * (/^hit/.test(this.mode) ? 1.7 : 1),
      idle: this.num('intoIdle'),
      toss: (this.M[this.throwAs] || {}).into || .16,
      wind: .14
    };
    const kind = mode.split(/[:\d]/)[0];
    const point = batOf(p.aim);
    const rides = p.ride[0];
    const to = () => {
      const c = chestOf(p);
      this.held = c;
      return rides ? qm(rides < 1 ? slerp(I4, c, rides) : c, point) : point;
    };
    if (this.act && this.act.wind < .2 && /^hit|\+$/.test(mode)) {
      L.hit = Math.min(L.hit, this.act.wind * .6);
      L.toss = Math.min(L.toss, this.act.wind * .6);
    }

    if (this.was && this.mode !== mode) {
      const o = (this.off = { t: 0, d: Math.max(.04, L[kind] || .15), x: {}, v: {} });
      const a = this.was;
      const b = this.was2 || a;
      const h = Math.max(1e-3, this.wasDt || 1 / 120);
      for (const n of NAMES) {
        if (n === 'aim') continue;
        o.x[n] = a[n].map((v, i) => v - p[n][i]);
        o.v[n] = a[n].map((v, i) => (v - b[n][i]) / h);
      }
      o.x.whole[5] = wrap(o.x.whole[5] * RAD) / RAD; // a spin that was done is not undone
      /* a throw or a dive out of a very different pose takes a moment more, so nothing on him turns in a jump */
      /* out of the toss the bat is back already: it stays there while the wind up catches up with it */
      if (/^toss:pitch>?$/.test(this.mode) && /wind/.test(mode)) o.d = .34;
      if (kind === 'toss') {
        const turned = Math.max(...[0, 1, 2].map(i => Math.abs(o.x.whole[3 + i] + o.x.hips[i] + o.x.turn[i] + o.x.chest[i])));
        o.d = Math.max(o.d, Math.min(.13, (turned * 1.9) / 1500), Math.min(.15, (len(o.x.handL) * 1.9) / 1100));
        o.wide = ((this.M[this.throwAs] || {}).round || 0) * Math.min(1, len(o.x.handL) / 80);
      }

      {
        const c = chestOf(a);
        p.bat = rides ? qm(c, point) : point;
      }
      const r = qlog(qm(a.bat, qc(p.bat)));
      const w = mul(qlog(qm(a.bat, qc(b.bat))), 1 / h);
      const l = len(r);
      o.ax = l > 1e-4 ? mul(r, 1 / l) : [0, 0, 1];
      o.x.bat = [l];
      o.v.bat = [dot(w, o.ax)];
    }

    this.mode = mode;
    const o = this.off;
    if (o) {
      o.t += dt;
      if (o.t >= o.d) {
        this.off = null;
      } else {
        const go = (x, v) => {
          if (x * v > 0) v = 0;
          let D = o.d;
          if (Math.abs(v) > 1e-5) D = Math.min(D, (-5 * x) / v || D);
          if (!(D > .02)) D = .02;
          if (o.t >= D) return 0;
          const a0 = Math.max(0, ((-8 * v * D - 20 * x) / (D * D)) * Math.sign(-x || 1)) * Math.sign(-x || 1);
          const t = o.t;
          const D2 = D * D;
          const A = -(a0 * D2 + 6 * v * D + 12 * x) / (2 * D2 * D2 * D);
          const B = (3 * a0 * D2 + 16 * v * D + 30 * x) / (2 * D2 * D2);
          const C = -(3 * a0 * D2 + 12 * v * D + 20 * x) / (2 * D2 * D);
          return ((((A * t + B) * t + C) * t + a0 / 2) * t + v) * t + x;
        };

        for (const n in o.x) if (n !== 'bat') p[n] = p[n].map((v, i) => v + go(o.x[n][i], o.v[n][i]));
        /* a hand that has far to go swings round in front of him, not through his own shoulder, where the elbow would snap over */
        if (o.wide) p.handL = add(p.handL, [0, o.wide * Math.sin((Math.PI * o.t) / o.d), 0]);
        p.bat = qm(qexp(mul(o.ax, go(o.x.bat[0], o.v.bat[0]))), to());
      }
    }
    if (!this.off) p.bat = to();

    this.was2 = this.was;
    this.was = { ...Object.fromEntries(NAMES.map(n => [n, p[n].slice()])), bat: p.bat };
    this.wasDt = dt;
    return p;
  }

  /* ---------- 4. feet ---------- */
  /* a foot is where its ball stands in the world. Planted: it does not move, whatever the body does (it may turn on the
     ball). Otherwise it is on its way somewhere, and lands with no speed left */
  walk(I, p, dt) {
    const c = Math.cos(I.face);
    const s = Math.sin(I.face);
    const R = this.M.run;
    const out = (l, f) => [I.x - l * c - f * s, I.y - l * s + f * c];
    const sp = this.speed;
    const vx = this.v[0];
    const vy = this.v[1];
    const run = this.go > 0;

    const goal = k => {
      const q = p['foot' + k];
      const sg = k === 'L' ? 1 : -1;
      const y = I.face + sg * q[2] * RAD;
      const [x, z] = out(q[0], q[1]);
      return { x, y: z, yaw: y, heel: q[3] };
    };

    if (!this.feet || Math.hypot(I.x - this.last.x, I.y - this.last.y) > 90) {
      this.feet = {};
      for (const k of 'LR') this.feet[k] = { ...goal(k), z: 0, on: 1, u: 0 };
    }
    const F = this.feet;
    const T = mix(R.beat[0], R.beat[1], cl(sp / R.speed, 0, 1.4));
    const duty = mix(.62, R.duty, sm(0, .14, this.go));
    if (run) {
      // the first step of a run, or of a new one after a sharp turn. Exactly once, however uneven the pictures come
      if (this.go === dt) {
        this.lap++;
        this.ph = this.start(F, vx / sp, vy / sp, duty);
      } else {
        this.ph = (this.ph + dt / T) % 1;
      }
    }
    /* what both ways of moving a foot need to know. dx, dy: the way he goes, T: seconds for two steps, duty: the share
       of that a foot stands */
    const W = { I, dt, sp, vx, vy, dx: vx / sp, dy: vy / sp, T, duty, out };
    for (const k of 'LR') {
      if (p['rise' + k][0] > .5) {
        this.heldFoot(k, goal(k), p['rise' + k][0], dt);
      } else if (run) {
        this.runFoot(k, W);
      } else {
        this.standFoot(k, goal(k), W);
      }
    }
  }

  /* one foot of a run. It stands for the first part of the beat and flies for the rest, to where he will be when it lands */
  runFoot(k, W) {
    const { I, dt, sp, vx, vy, dx, dy, T, duty } = W;
    const R = this.M.run;
    const f = this.feet[k];
    const o = this.feet[k === 'L' ? 'R' : 'L'];
    const sg = k === 'L' ? 1 : -1;
    const q = (this.ph + (k === 'L' ? 0 : .5)) % 1;
    const half = (sp * T * R.duty) / 2;
    const way = Math.atan2(-vx, vy);

    if (f.on) {
      const back = -((f.x - I.x) * dx + (f.y - I.y) * dy);
      const far =
        (back > R.far ||
          Math.hypot(f.x - I.x, f.y - I.y) > R.far + 3 ||
          this['miss' + k] > .5 ||
          Math.abs(wrap(f.yaw - I.face)) > 1.3) &&
        (o.on || this['miss' + k] > 3);
      if (far || (q >= duty && q < duty + .3)) {
        lift(f, 'run', 0, 0);
        f.early = far && q < duty;
      } else {
        f.heel = mix(
          f.heel,
          R.push * sm(.42, 1, q / duty) + R.land * (1 - sm(0, .35, q / duty)),
          1 - Math.exp(-dt * 70)
        );
        const tw = wrap(way + sg * R.out * RAD - f.yaw);
        if (Math.abs(tw) > .35) f.yaw += turnBy(tw, 14, dt);
      }
    }

    if (!f.on) {
      if (f.kind !== 'run') lift(f, 'run', 0, 0);
      let u = cl((q - duty) / (1 - duty), 0, 1);
      if (f.q0 == null) f.q0 = Math.min(.8, u);
      u = Math.max(0, (u - f.q0) / (1 - f.q0));
      /* lifted late: the whole arc still, only quicker */
      const late = f.early || q < duty;
      if (f.u >= 1) {
        f.on = 1;
        f.z = 0;
        if (f.land) {
          f.x = f.land.x;
          f.y = f.land.y;
        }
        f.early = 0;
        this.stepped = k;
      } else {
        f.u = Math.min(1, Math.max(f.u + (late ? dt / .11 : 0), u));
        const left = (1 - f.u) * (late ? .11 : (1 - duty) * T * (1 - f.q0));
        const ahead = half + R.reach;
        const L = {
          x: I.x + vx * left + dx * ahead - dy * sg * R.wide,
          y: I.y + vy * left + dy * ahead + dx * sg * R.wide
        };

        if (!f.land) {
          f.land = { ...L, vx: 0, vy: 0 };
        } else {
          const mv = f.land;
          [mv.x, mv.vx] = (r => [r[0] + L.x, r[1]])(spr(mv.x - L.x, mv.vx, 9, 1, dt));
          [mv.y, mv.vy] = (r => [r[0] + L.y, r[1]])(spr(mv.y - L.y, mv.vy, 9, 1, dt));
        }
        {
          const mv = f.land;
          const dx1 = mv.x - I.x;
          const dy1 = mv.y - I.y;
          const l = Math.hypot(dx1, dy1);
          if (l > R.far) {
            mv.x = I.x + (dx1 / l) * R.far;
            mv.y = I.y + (dy1 / l) * R.far;
          }
        }

        const e = sm(0, 1, f.u);
        const w = f.u;
        f.x = mix(f.from.x, f.land.x, e);
        f.y = mix(f.from.y, f.land.y, e);
        f.z = f.from.z * (1 - sm(0, .5, w)) + R.high * Math.sin(Math.PI * w ** .8) ** 1.2;
        f.heel = mix(f.from.heel, R.kick, sm(0, .3, w)) * (1 - sm(.32, .8, w)) + R.land * sm(.5, .85, w);
        f.yaw += turnBy((wrap(way + sg * R.out * RAD - f.yaw) * dt) / (left + dt), 24, dt);
      }
    }
  }

  /* a foot the pose holds up: a knee lifted in the wind up, or both in a jump. It goes where he goes */
  heldFoot(k, g, high, dt) {
    const f = this.feet[k];
    if (f.kind !== 'held' || f.on) {
      lift(f, 'held', 1, 0);
      f.go = 0;
    }
    f.go = Math.min(1, f.go + dt / .12);
    f.u = .3; // it carries nothing
    const w = 1 - Math.exp(-dt * mix(8, 45, f.go));
    const on = Math.min(1, f.go * 4);
    f.x += this.v[0] * dt * on;
    f.y += this.v[1] * dt * on;
    f.x += (g.x - f.x) * w;
    f.y += (g.y - f.y) * w;
    f.z += (high - f.z) * (1 - Math.exp(-dt * 60));
    f.yaw += turnBy(wrap(g.yaw - f.yaw), 14, dt);
    f.heel += (g.heel - f.heel) * (1 - Math.exp(-dt * 30));
  }

  /* one foot while he stands or attacks. It stays where it is until it is too far from where the pose wants it (g), then
     it takes one step there */
  standFoot(k, g, W) {
    const { dt, out } = W;
    const I = W.I;
    const f = this.feet[k];
    const o = this.feet[k === 'L' ? 'R' : 'L'];
    const a = this.act;
    const st = a && a.T != null && (this.M.attack.steps || []).filter(q => q.foot === k && a.T >= q.t).pop();

    /* '=' in a step: the foot stays. Only when it has to move (the leg is stretched too far, or it is in the air) it
       goes to its place in the guard, like '$' */
    const stay = st && st.to === '=';
    if (st) {
      const to = stay || st.to === '$' ? this.stances[this.M.attack.guard || I.stance]['foot' + k] : st.to;
      const [x, z] = out(to[0], to[1]);
      g.x = x;
      g.y = z;
    }

    if (!f.on && f.kind !== 'step') {
      const z0 = f.z;
      lift(f, 'step', f.kind === 'held' ? .06 : .13, f.kind === 'held' ? 0 : Math.max(2, z0 * .6));
    }

    if (f.on) {
      const far = stay ? 0 : Math.hypot(f.x - g.x, f.y - g.y);
      const tw = Math.abs(wrap(f.yaw - g.yaw));
      const n = st ? a.T - st.t < .09 : 0;
      if (n && f.step !== st && far > 1) {
        f.step = st;
        lift(f, 'step', st.d * Math.max(.4, Math.min(1.2, a.wind / this.M.attack.contact)), st.high);
      } else if ((far > (st ? 5 : 3.2) || (tw > .3 && !a) || this['miss' + k] > 1) && (o.on || o.u > .6)) {
        lift(f, 'step', cl(.12 + far * .002, .13, .22), cl(3 + far * .17, 3.5, 11));
      } else {
        f.heel = mix(f.heel, g.heel, 1 - Math.exp(-dt * 40));
        if (a) f.yaw += wrap(g.yaw - f.yaw) * (1 - Math.exp(-dt * 45));
      } /* in an attack he turns on the ball of the foot */
    }

    if (!f.on) {
      f.u = Math.min(1, f.u + dt / f.d);
      const e = sm(0, 1, f.u);
      const w = Math.sin(Math.PI * f.u);
      f.x = mix(f.from.x, g.x, e);
      f.y = mix(f.from.y, g.y, e);
      f.z = f.from.z * (1 - e) + f.high * w;
      f.yaw += turnBy((wrap(g.yaw - f.yaw) * dt) / ((1 - f.u) * f.d + dt), 24, dt);
      f.heel = mix(f.from.heel, g.heel, e) + 16 * Math.sin(Math.PI * Math.min(1, f.u * 1.5)) * (f.u < .67 ? 1 : 0);
      if (f.u >= 1) {
        f.on = 1;
        f.z = 0;
        this.stepped = k;
      }
    }
  }

  /* which foot goes first: the one further back */
  start(F, dx, dy, duty) {
    const at = f => f.x * dx + f.y * dy;
    const L = F.L.on ? at(F.L) : -1e9;
    const R = F.R.on ? at(F.R) : -1e9;
    return L <= R ? duty : (duty + .5) % 1;
  }

  step(dt, I) {
    if (!(dt > 0)) dt = 1e-5;
    /* everything below is in his own size */
    const z = (this.size = I.scale || 1);
    if (z !== 1) {
      I = { ...I, x: I.x / z, y: I.y / z, z: (I.z || 0) / z, look: I.look && [I.look[0] / z, I.look[1] / z] };
    }
    const n = Math.max(1, Math.ceil(dt * 120 - .01));
    const a = this.last || { ...I };
    const big = Math.hypot(I.x - a.x, I.y - a.y) > 90;
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      this.tick(dt / n, {
        ...I,
        end: i === n,
        attack: I.attack && I.attack.t != null ? { ...I.attack, t: I.attack.t - dt * (1 - k) } : I.attack,
        x: big ? I.x : mix(a.x, I.x, k),
        y: big ? I.y : mix(a.y, I.y, k),
        face: a.face + wrap(I.face - a.face) * k,
        v: big ? [0, 0] : [(I.x - a.x) / dt, (I.y - a.y) / dt]
      });
    }
    this.last = { ...I };
    if (this.act) this.act.snap = 0;
  }

  tick(dt, I) {
    I.stance = this.stances[I.stance] ? I.stance : this.M.first || Object.keys(this.stances)[0];
    this.stance = I.stance;
    I.z = I.z || 0;
    const prev = this.v;
    this.t += dt;
    this.stepped = null;
    if (!this.last) this.last = { ...I };

    this.v = I.v;
    this.speed = Math.hypot(...I.v);
    const run = I.move && this.speed > 25;
    const ps = Math.hypot(...prev);
    /* go: how long he has been running. A sharp turn is a new start: the feet sort themselves out again */
    this.go = run
      ? (this.go > 0 && ps > 25 && prev[0] * this.v[0] + prev[1] * this.v[1] < .3 * ps * this.speed ? 0 : this.go) + dt
      : 0;
    this.idleT = run || this.act || I.charge != null ? 0 : this.idleT + dt;
    if (this.throwT != null) this.throwT += dt;

    const A = I.attack;
    if (A && (!this.act || this.act.id !== A.id) && this.doneId !== A.id) {
      if ((this.M[this.throwAs] || {}).first) this.throwT = null; // the bat goes first
      const again = (this.act && this.act.t > this.act.wind) || this.mode === 'idle:' + this.M.attack.guard;
      this.act = {
        id: A.id,
        t: Math.max(0, (A.t || 0) - dt),
        wind: A.wind,
        every: A.every || 9,
        dist: A.dist,
        big: this.wound >= 1 && !!this.M.wind,
        // no time or no need to gather first
        skip: Math.max(again ? .2 : 0, cl((.17 - A.wind) / .17, 0, 1) * .75, this.wound >= 1 ? .6 : this.wound > .3 ? .45 : 0)
      };
      this.wound = 0;
    }
    /* the swing that comes right after a wind up knows how far that went */
    if (I.charge != null) {
      this.wound = I.charge;
      if (this.throwAs === 'pull' && this.throwT > (this.throwD || 0)) this.throwT = null; // the ult is down, the next wind up may start
      this.woundT = 0;
    } else if ((this.woundT += dt) > .12) {
      this.wound = 0;
    }
    const a = this.act;
    const big = a && a.home ? this.M.wind.homer : a && a.big ? this.M.wind.swing : this.M.attack;

    if (a) {
      const t0 = a.t;
      if (a.snap) {
        a.t = I.end ? a.wind : Math.min(a.wind - 1e-6, a.t + dt);
      } else {
        a.t = A && A.id === a.id && A.t != null && !a.ok ? Math.max(a.t, A.t) : a.t + dt;
        if (I.wait && !a.ok) a.t = Math.min(a.t, a.wind - 1 / 120); /* the rules have the last word on when it lands */
      }

      const hit = a.t >= a.wind;
      const rush = this.M.attack.rush;
      this.contact = hit && t0 < a.wind;
      if (rush && !a.rush && this.attackTime(a) >= rush) {
        a.rush = 1;
        this.rushes = (this.rushes || 0) + 1;
      }
      if (!hit && !A && !a.ok) {
        this.act = null;
      } else if (this.attackTime(a) >= (run ? big.leave : big.ready) && hit) {
        this.doneId = a.id;
        this.act = null;
      }
    } else {
      this.contact = false;
    }
    this.have = cl(this.have + (I.ball ? dt : -dt) / .12, 0, 1);
    let [p, mode] = this.pose(I);
    p = this.ease(p, mode, dt);
    /* 3. springs. The body carries on a little when he stops or turns, and the helmet is heavy: it arrives late and nods */
    const c = Math.cos(I.face);
    const s = Math.sin(I.face);
    const dv = [prev[0] - this.v[0], prev[1] - this.v[1]];
    const jerk = this.num('body');
    const W = this.sway;
    const fwd = -dv[0] * s + dv[1] * c;
    const left = -(dv[0] * c + dv[1] * s);
    W[1] += cl(fwd, -420, 420) * (fwd > 0 ? .52 : .26) * jerk;
    if (!a) this.trail[3] += cl(fwd, 0, 420) * .006 * this.num('batHeavy');
    /* stopping throws him forward more than starting holds him back */
    W[3] += cl(left, -420, 420) * .24 * jerk;
    [W[0], W[1]] = spr(W[0], W[1], 2.6, .5, dt);
    [W[2], W[3]] = spr(W[2], W[3], 2.6, .55, dt);

    p.hips[1] += cl(W[0], -8, 8);
    p.hips[0] += cl(W[2], -8, 8);
    p.chest[0] += cl(W[0], -9, 9) * 2.1;
    p.chest[1] += cl(W[2], -8, 8) * 1.8;
    p.hips[2] -= Math.min(8, Math.abs(W[0]) * .8 + Math.abs(W[2]) * .3);

    const N = this.nod;
    const hv = this.num('helmet');
    for (let i = 0; i < 3; i++) {
      const T = p.head[i];
      if (this.nodT == null) {
        this.nodT = p.head.slice();
      }
      N[i] -= T - this.nodT[i];
      [N[i], N[i + 3]] = spr(N[i], N[i + 3], 5.2, .5, dt);
    }
    this.nodT = p.head.slice();
    for (let i = 0; i < 3; i++) p.head[i] += cl(N[i], -22, 22) * hv;
    p.head[0] += cl(W[0], -9, 9) * 1.4 * hv;

    // the bat is heavy: it stays behind when he turns, and dips when he lands
    {
      const B = this.trail;
      const w = this.num('batHeavy');
      const df = wrap(I.face - this.last.face);
      if (!a) {
        B[0] -= df * w * .75;
        B[3] += cl(this.hz0 == null ? 0 : (this.hz0 - this.hipsZ) / dt, -200, 200) * dt * .5 * w;
      }
      this.hz0 = this.hipsZ;
      [B[0], B[1]] = spr(cl(B[0], -1.3, 1.3), B[1], 2.7, .5, dt);
      [B[2], B[3]] = spr(B[2], B[3], 3.4, .45, dt);
      const free = 1 - cl(p.ride[0], 0, 1);
      const ride = slerp(I4, qm(chestOf(p), qc(this.held)), 1 - free);
      p.bat = qm(qm(qz(B[0] * free), ride), p.bat);
      p.bat = qm(p.bat, qa([1, 0, 0], cl(B[2], -.35, .35) * free));
    }

    if (I.look) {
      const l = Math.atan2(I.look[1] - I.y, I.look[0] - I.x);
      const w = wrap(l - Math.PI / 2 - I.face) / RAD;
      p.head[2] += cl(w, -55, 55) * .8;
    }

    this.p = p;
    this.I = I;
    this.dt = dt;
    this.walk(I, p, dt);
    this.solve(p, I);
    this.carry(I, dt);

    this.last = { ...this.last, x: I.x, y: I.y, face: I.face };
  }

  /* ---------- 5. the body ---------- */
  /* which way a joint points round an axis: where it pointed last time, then towards where it should, no faster than a
     joint can turn. So nothing flips when a limb lines up with its own pole */
  steer(key, want, axis, fast = 1500) {
    const old = this.bends[key];
    let q = across(want, axis);
    if (old && this.dt) {
      const o = across(old, axis);
      const a = Math.atan2(dot(cross(o, q), axis), dot(o, q));
      const m = fast * RAD * this.dt;
      if (Math.abs(a) > m) q = qv(qa(axis, a > 0 ? m : -m), o);
    }
    this.bends2[key] = q;
    return q;
  }

  limb(P, up, mid, end, target, fold, pole, L, key) {
    const H = this.H;
    const r1 = sub(H(mid), H(up));
    const r2 = sub(H(end), H(mid));
    const to = sub(target, P);
    const n = cl(len(to), Math.abs(L[0] - L[1]) + .5, (L[0] + L[1]) * .9985);
    const d = unit(to);
    const q = key ? this.steer(key, pole, d) : across(pole, d);
    const c = cl((L[0] * L[0] + n * n - L[1] * L[1]) / (2 * L[0] * n), -1, 1);
    const m = add(P, add(mul(d, L[0] * c), mul(q, L[0] * Math.sqrt(1 - c * c))));
    const e = add(P, mul(d, n));

    const frame = (x, nn) => {
      x = unit(x);
      const z = across(nn, x);
      return basis(x, cross(z, x), z);
    };
    const rest = cross(r1, fold);
    const now = mul(cross(d, q), -1);
    return [qm(frame(sub(m, P), now), qc(frame(r1, rest))), qm(frame(sub(e, m), now), qc(frame(r2, rest))), m, e];
  }

  /* one part of the body: turned by d, it hangs from the part above it. D holds how every part is turned, P where its
     joint is. Both are in his own space: x to his left, y forward, z up, the street at 0 under his middle */
  put(name, above, d) {
    const H = this.H;
    this.D[name] = d;
    this.P[name] = add(this.P[above], qv(this.D[above], sub(H(name), H(above))));
  }

  /* the pose p becomes a whole body. The order matters: the feet say how low the hips are, the hips carry the trunk,
     the trunk carries the bat, and the hands go where the bat is */
  solve(p, I) {
    this.D = {};
    this.P = {};
    this.bends2 = { ...this.bends };
    const hip = turned(p.turn);
    this.P.hips = add(this.H('hips'), V(p.hips));

    const soles = this.solveHips(I, hip);
    this.solveTrunk(p, hip);
    this.solveLegs(soles, hip);
    const curl = this.solveArms(p, this.solveBat(p, I));
    if (I.end) this.solveFingers(curl); // nothing else looks at them, so only for the step that is drawn

    this.hipsZ = this.P.hips[2];
    this.bends = this.bends2;
    this.squash = p.squash[0];
    this.moveWhole(p.whole);
  }

  /* the solved body, leaned, turned and moved as one piece. Leaning, he comes up a little, so his toes stay out of the street */
  moveWhole(w) {
    if (!w.some(v => Math.abs(v) > 1e-4)) return;
    const q = turned([w[3], w[4], w[5]]);
    const at = add(V(w), [0, 0, Math.sin(Math.min(90, Math.hypot(w[3], w[4])) * RAD) * 14]);
    const go = v => add(qv(q, v), at);
    for (const n in this.P) this.P[n] = go(this.P[n]);
    for (const n in this.D) this.D[n] = qm(q, this.D[n]);
    for (const n of ['palmL', 'palmR']) if (this[n]) this[n] = go(this[n]);
    this.bat = { ...this.bat, p: go(this.bat.p), d: qv(q, this.bat.d) };
  }

  /* how low the hips have to be for both feet to reach the street. A heel comes up before the body goes down. Gives back
     where each sole is: { at: [turn, ankle], h: heel in degrees, r: turned out from his face, yaw } */
  solveHips(I, hip) {
    const H = this.H;
    const P = this.P;
    const G = this.M.rig;
    const c = Math.cos(I.face);
    const s = Math.sin(I.face);
    const local = (x, y, z) => {
      const a = x - I.x;
      const b = y - I.y;
      return [a * c + b * s, -a * s + b * c, z];
    };
    const ball0 = H('toeL')[2];
    const F = {};
    let low = 0;
    for (const k of 'LR') {
      const f = this.feet[k];
      const b = local(f.x, f.y, f.z + ball0);
      const yaw = qz(wrap(f.yaw - I.face));
      const ank = sub(H('foot' + k), H('toe' + k));
      const heelP = [ank[0], ank[1] - 10, 0];
      const at = h => {
        const q = qm(yaw, qa([1, 0, 0], -h * RAD));
        return h >= 0 ? [q, add(b, qv(q, ank))] : [q, add(add(b, qv(yaw, heelP)), qv(q, sub(ank, heelP)))];
      };
      const w = f.on ? 1 : Math.max(1 - f.u * 5, sm(.6, 1, f.u));
      const J = add(P.hips, qv(hip, sub(H('leg' + k), H('hips'))));
      const R = (this.leg[0] + this.leg[1]) * .97;
      const need = h => {
        const a = at(h)[1];
        const e = R * R - (a[0] - J[0]) ** 2 - (a[1] - J[1]) ** 2;
        return J[2] - (a[2] + Math.sqrt(Math.max(0, e)));
      };

      let h = f.heel;
      let best = 0;
      let n = need(h);
      if (n > 1.5 && w > 0) {
        const top = Math.max(0, G.heel - h);
        let lo = 0,
          m = n;
        for (let i = 1; i <= 8; i++) {
          const q = (top * i) / 8;
          const v = need(h + q);
          if (v < m - .05) {
            m = v;
            best = q;
            if (v < 1.5) {
              let a0 = lo,
                a1 = q;
              for (let j = 0; j < 6; j++) {
                const c0 = (a0 + a1) / 2;
                if (need(h + c0) > 1.5) {
                  a0 = c0;
                } else {
                  a1 = c0;
                }
              }
              best = a1;
              break;
            }
            lo = q;
          }
        }
      }

      f.up = mix(f.up || 0, best * w, this.dt ? 1 - Math.exp(-this.dt * 45) : 1);
      h += f.up;
      n = need(h);
      low = Math.max(low, Math.min(n, 30) * w);
      F[k] = { at: at(h), yaw, h, r: wrap(f.yaw - I.face) };
    }

    // smooth, whatever the feet ask for
    const goal = Math.min(low, 11);
    let L = this.low;
    if (!L || !this.dt) {
      L = [goal, 0];
    } else {
      const r = spr(L[0] - goal, L[1], 7, 1, this.dt);
      L = [goal + r[0], r[1]];
    }
    this.low = L;
    P.hips[2] -= L[0];
    return F;
  }

  solveTrunk(p, hip) {
    const D = this.D;
    D.hips = hip;
    const third = turned(p.chest.map(x => x / 3));
    this.put('spine', 'hips', qm(hip, third));
    this.put('spine1', 'spine', qm(D.spine, third));
    this.put('chest', 'spine1', qm(D.spine1, third));
    const hq = turned(p.head);
    this.put('neck', 'chest', slerp(D.chest, hq, .5));
    this.put('head', 'neck', hq);
    /* which way each elbow points, for everything the arms do in this step */
    this.poles = { L: qv(D.chest, V(p.elbowL)), R: qv(D.chest, V(p.elbowR)) };
  }

  solveLegs(soles, hip) {
    const D = this.D;
    const P = this.P;
    for (const k of 'LR') {
      this.put('leg' + k, 'hips', hip);
      const f = soles[k];
      const [a, b, m, e] = this.limb(
        P['leg' + k],
        'leg' + k,
        'shin' + k,
        'foot' + k,
        f.at[1],
        [0, -1, 0],
        qv(qz(.9 * Math.sin(f.r)), [k === 'L' ? -.18 : .18, 1, 0]),
        this.leg,
        'knee' + k
      );
      D['leg' + k] = a;
      D['shin' + k] = b;
      P['shin' + k] = m;
      D['foot' + k] = f.at[0];
      P['foot' + k] = e;
      this.put('toe' + k, 'foot' + k, f.h > 0 ? f.yaw : f.at[0]);
      this['miss' + k] = len(sub(e, f.at[1]));
    }
  }

  /* the bat: where the chest says the hold is, then out of the helmet, the body and the street, then close enough for
     the hands that hold it. The hold it gives back:
       g, d     a point on the bat and the way the bat points from there
       root0    how far g is up the handle
       spot     where each hand holds it, up the handle
       held     how much each hand holds it, 0 to 1
       solid    the balls the bat must stay out of
       arms     each shoulder: where it is, how it is turned, how far it sticks out */
  solveBat(p, I) {
    const H = this.H;
    const D = this.D;
    const P = this.P;
    const long = this.num('batLong');
    const low = this.num('gripLow');
    const gap = this.num('gripGap');
    const hold = {
      g: this.onChest(p.grip), // where the top (right) hand holds it, or the bottom one while the right one is off the bat
      d: qv(p.bat, [0, 1, 0]),
      long,
      held: { L: p.holdL[0], R: p.holdR[0] },
      spot: { L: low, R: low + gap + p.slide[0] },
      root0: mix(low, low + gap, sm(0, 1, p.holdR[0])),
      solid: (this.solid || this.M.rig.solid).map(b => ({ c: add(P[b.bone], qv(D[b.bone], sub(V(b.at), H(b.bone)))), r: b.r })),
      arms: this.shoulders(p)
    };
    this.nudged = 0;

    this.clearBat(hold, I);
    this.pullBat(hold);
    // his arms are short: the bat comes to him, the hands never leave it. They have the last word, after the helmet
    if (hold.solid.length) {
      this.clearBat(hold, I);
      this.pullBat(hold);
    }

    this.bat = { p: sub(hold.g, mul(hold.d, hold.root0)), d: hold.d, long };
    D.bat = qm(qt([0, 0, 1], hold.d), I4);
    P.bat = this.bat.p;
    return hold;
  }

  // a place given on the resting body, where his chest carries it now
  onChest(v) {
    return add(this.P.chest, qv(this.D.chest, sub(V(v), this.H('chest'))));
  }

  /* turns the bat out of him and out of the street. nudged: how far it had to be pushed in this step. On the shoulder:
     never, the pose keeps clear */
  clearBat(hold, I) {
    const { g, root0, long: Lb } = hold;
    const G = this.M.rig;
    const wide = this.num('batWide');
    const thick = u => G.bat.thick * wide * sm(.28, .7, u / Lb) + 4;
    let d = hold.d;
    for (let i = 0; i < 2; i++) {
      for (const b of hold.solid) {
        const w = sub(b.c, g);
        const u = cl(dot(w, d), 14, Lb - root0);
        const n = sub(add(g, mul(d, u)), b.c);
        const l = len(n) || 1;
        const deep = b.r + thick(u + root0) - l;
        if (deep > 0) this.nudged = Math.max(this.nudged, deep);
        if (deep > 0) d = unit(add(mul(d, u), mul(n, deep / l)));
      }
    }
    const end = Lb - root0;
    const z = -I.z + thick(Lb) * .96 + .4;
    const k = (z - g[2]) / end;
    if (d[2] < k) {
      const h = Math.hypot(d[0], d[1]) || 1;
      const q = Math.sqrt(Math.max(0, 1 - k * k)) / h;
      d = [d[0] * q, d[1] * q, k];
    }
    hold.d = d;
  }

  /* how both shoulders are turned by the pose. from: where the arm starts, way: which way it goes, both before the shoulder gives */
  shoulders(p) {
    const H = this.H;
    const D = this.D;
    const P = this.P;
    const arms = {};
    for (const k of 'LR') {
      const sd = k === 'L' ? -1 : 1;
      const sh = p['shrug' + k];
      const base = qm(D.chest, qm(qa([0, 0, 1], sd * -sh[0] * -1 * RAD), qa([0, 1, 0], sd * -sh[1] * RAD)));
      arms[k] = {
        base,
        P: add(P.chest, qv(D.chest, sub(H('shoulder' + k), H('chest')))),
        v: sub(H('arm' + k), H('shoulder' + k))
      };
      const A = arms[k];
      const reach = qv(A.base, A.v);
      A.from = add(A.P, reach);
      A.way = unit(reach);
    }
    return arms;
  }

  /* the shoulder gives a little toward where the hand has to go. Gives back where the arm starts then */
  joint(A, to) {
    const G = this.M.rig;
    const w = sub(to, A.P);
    const full0 = this.arm[0] + this.arm[1];
    const far = len(sub(to, A.from));
    const t = qlog(qt(A.way, unit(w)));
    const k1 = cl(G.shoulder + (1 - G.shoulder) * sm(.8, 1.08, far / full0), 0, 1);
    const a = len(t);
    const m = Math.min(a * k1, G.shoulderMax * RAD);
    A.D = a > 1e-4 ? qm(qexp(mul(t, m / a)), A.base) : A.base;
    A.J = add(A.P, qv(A.D, A.v));
    return A.J;
  }

  // where on the bat this hand's palm goes
  gripAt(hold, k) {
    return add(hold.g, mul(hold.d, hold.spot[k] - hold.root0));
  }

  /* a hand on the handle, for an arm that starts at sh: [where the wrist is, how the hand is turned]. The elbow is
     guessed from where the palm goes and the pose's own elbow direction, never from last time: hand and elbow used to
     chase each other and shook on every step */
  handOn(hold, k, sh) {
    const own = this.own[k];
    const G = this.M.rig;
    const d = hold.d;
    const c0 = this.gripAt(hold, k);
    const palm = add(mul(own.f, G.palm[0]), mul(own.n, G.palm[1]));
    const back = qc(own.Q);
    const away = across(sub(c0, this.P.chest), d);
    /* a forearm nearly in line with the bat says little about which way the hand lies: then away from the chest decides */
    let fore = unit(sub(c0, this.elbow(k, sh, c0)));
    let w = c0;
    let q = I4;
    for (let i = 0; i < 2; i++) {
      const tilt = cl(Math.asin(cl(dot(fore, d), -1, 1)), -G.tilt * RAD, G.tilt * RAD);
      const v0 = sub(fore, mul(d, dot(fore, d)));
      const f0 = across(add(v0, mul(away, Math.max(0, .6 - len(v0)))), d);
      const f = add(mul(f0, Math.cos(tilt)), mul(d, Math.sin(tilt)));
      const t = across(d, f);
      q = qm(basis(f, t, cross(f, t)), back);
      w = sub(c0, qv(q, palm));
      if (!i) fore = unit(lerp(fore, unit(sub(w, this.elbow(k, sh, w))), .5));
    }
    return [w, q];
  }

  /* moves the bat until both hands that hold it can reach it, not nearer than an arm folds */
  pullBat(hold) {
    const R = (this.arm[0] + this.arm[1]) * .985;
    const near = Math.abs(this.arm[0] - this.arm[1]) + 5;
    for (let i = 0; i < 16; i++) {
      let mv = [0, 0, 0];
      let n = 0;
      for (const k of 'LR') {
        if (hold.held[k] < .5) continue;
        const A = hold.arms[k];
        const J = this.joint(A, this.gripAt(hold, k));
        const [w] = this.handOn(hold, k, J);
        const e = sub(w, this.joint(A, w));
        const l = len(e);
        const to = cl(l, near, R);
        if (Math.abs(to - l) > .02) {
          mv = add(mv, mul(e, (to - l) / (l || 1)));
          n++;
        }
      }
      if (!n) break;
      hold.g = add(hold.g, mul(mv, 1 / n));
    }
  }

  /* arms and hands, from the hold solveBat() found. Gives back how far the fingers of each hand are closed */
  solveArms(p, hold) {
    const D = this.D;
    const P = this.P;
    const G = this.M.rig;
    const held = hold.held;
    const curl = {};

    for (const k of 'LR') {
      const h = sm(0, 1, held[k]);
      const A = hold.arms[k];
      const free = this.onChest(p['hand' + k]);
      const J0 = this.joint(A, h > 0 ? lerp(free, this.gripAt(hold, k), h) : free);
      let w = free,
        q = null;
      if (h > 0) {
        const [a, b] = this.handOn(hold, k, J0);
        w = lerp(free, a, h);
        q = b;
      }
      const J = this.joint(A, w);
      D['shoulder' + k] = A.D;
      P['shoulder' + k] = A.P;
      if (h > 0 && h >= 1) {
        const [a, b] = this.handOn(hold, k, J);
        w = a;
        q = b;
      }

      let pole = this.poles[k];
      let [a, b, m, e] = this.limb(J, 'arm' + k, 'fore' + k, 'hand' + k, w, [0, 1, 0], pole, this.arm);
      if (!q) {
        [a, b, m, e] = this.limb(J, 'arm' + k, 'fore' + k, 'hand' + k, w, [0, 1, 0], pole, this.arm, 'elbow' + k);
      }
      /* a hand turned on a stiff forearm looks broken. So the elbow swings round to help, then the forearm rolls with
         the hand, like a real one. bend() is 0 for no turn and for half a turn, so there is no place where it could
         jump */
      if (q) {
        const roll = () => {
          const x = unit(sub(e, m));
          const r = qm(q, qc(b));
          return 2 * Math.atan2(dot(r, x), r[3]);
        };
        const bend = t => ((Math.sin(t) - .35 * Math.sin(2 * t)) / 1.12) * h;
        pole = qv(qa(unit(sub(w, J)), bend(roll()) * G.elbow * RAD), pole);
        [a, b, m, e] = this.limb(J, 'arm' + k, 'fore' + k, 'hand' + k, w, [0, 1, 0], pole, this.arm, 'elbow' + k);
        b = qm(qa(unit(sub(e, m)), bend(roll()) * G.roll * RAD), b);
      }
      P['arm' + k] = J;
      D['arm' + k] = a;
      D['fore' + k] = b;
      P['fore' + k] = m;
      P['hand' + k] = e;
      if (this.mitt && k === 'L' && h < 1 && p.palmL[2]) b = slerp(b, this.palmTo(p.palmL, unit(sub(e, m))), cl(p.palmL[2], 0, 1));
      D['hand' + k] = q ? slerp(b, q, h) : b;
      curl[k] =
        h > .02
          ? mix(
              p['fist' + k][0],
              this.num('close') * (p['fist' + k][0] / Math.max(.01, this.stances[this.stance]['fist' + k][0])),
              h
            )
          : p['fist' + k][0];
      const o = this.own[k];
      const palm = add(e, qv(D['hand' + k], add(mul(o.f, G.palm[0]), mul(o.n, G.palm[1]))));
      this['palm' + k] = palm;
    }
    return curl;
  }

  /* a free left hand with its palm turned a given way, the fingers as much along the forearm as that allows */
  palmTo([turn, up], fore) {
    const own = this.own.L;
    let n = qv(batOf([turn, up]), [0, 1, 0]);
    const d = dot(n, fore);
    if (Math.abs(d) > .8) n = unit(sub(n, mul(fore, d - .8 * Math.sign(d))));
    const f = across(fore, n);
    const g = cross(f, n);
    return qm(basis(f, g, cross(f, g)), qc(own.Q));
  }

  solveFingers(curl) {
    const G = this.M.rig;
    const bend = {};
    for (const k of 'LR') {
      const axis = k === 'L' ? this.own[k].g : mul(this.own[k].g, -1);
      const by = deg => qa(axis, deg * curl[k] * RAD * G.way);
      bend[k] = { finger: by(G.curl), thumb: by(26) };
    }
    for (const { name, above, k, kind } of this.fingers) this.put(name, above, qm(this.D[above], bend[k][kind]));
  }

  // where the elbow is when an arm goes from J to w
  elbow(k, J, w) {
    const L = this.arm;
    const to = sub(w, J);
    const n = cl(len(to), Math.abs(L[0] - L[1]) + .5, (L[0] + L[1]) * .9985);
    const d = unit(to);
    const q = across(this.poles[k], d);
    const c = cl((L[0] * L[0] + n * n - L[1] * L[1]) / (2 * L[0] * n), -1, 1);
    return add(J, add(mul(d, L[0] * c), mul(q, L[0] * Math.sqrt(1 - c * c))));
  }

  /* the bag hangs from its strap: a weight on a spring that chases the place under it, so it swings out, bounces and settles */
  carry(I, dt) {
    const D = this.D;
    const P = this.P;
    const G = this.M.rig.bag;
    const o = [this.num('bagSide'), this.num('bagFront'), this.num('bagHigh')];
    const c = Math.cos(I.face);
    const s = Math.sin(I.face);
    const W = v => [I.x + v[0] * c - v[1] * s, I.y + v[0] * s + v[1] * c, I.z + v[2]];
    const L = v => {
      const a = v[0] - I.x;
      const b = v[1] - I.y;
      return [a * c + b * s, -a * s + b * c, v[2] - I.z];
    };

    const at = add(P.hips, qv(D.hips, sub(add(this.H('satchel'), V([-o[0], o[1], o[2]])), this.H('hips'))));
    const hang = W(add(at, [0, 0, -G.long]));
    let b = this.bag;
    if (!b || len(sub(b.p, hang)) > 60) {
      b = this.bag = { p: hang.slice(), v: [0, 0, 0], h: hang.slice() };
    }

    // it knocks against his hip
    for (let i = 0; i < 3; i++) {
      const e = b.p[i] - hang[i];
      const r = spr(e, b.v[i], this.num('bagHz') * (i > 1 ? 1.7 : 1), this.num('bagStop'), dt);
      b.p[i] = hang[i] + r[0];
      b.v[i] = r[1];
    }
    b.h = hang;
    let q = sub(L(b.p), at);
    const out = qv(D.hips, [1, 0, 0]);
    const k = dot(q, out);
    if (k < G.near) {
      q = add(q, mul(out, G.near - k));
      const vv = [out[0] * c - out[1] * s, out[0] * s + out[1] * c, out[2]];
      const n = dot(b.v, vv);
      if (n < 0) b.v = sub(b.v, mul(vv, n * 1.3));
      b.p = W(add(at, q));
    }

    const l = len(q);
    const down = qv(D.hips, [0, 0, -1]);
    const t = qlog(qt(down, unit(q)));
    const a = len(t);
    const m = Math.min(a, G.most * RAD);
    D.satchel = a > 1e-4 ? qm(qexp(mul(t, m / a)), D.hips) : D.hips;
    P.satchel = add(at, mul(down, cl(l - G.long, -5, 2) * .8));
  }

  /* ---------- what comes out ---------- */
  apply(bones) {
    const D = this.D;
    const P = this.P;
    if (!D) return;
    const Q = {};
    for (const n of this.driven) {
      const b = bones[n.name];
      if (!b) continue;
      const u = n.up;
      const d = D[n.name] || D[u.name] || I4;
      const w = (Q[n.name] = qm(d, n.Q));
      const pq = Q[u.name] || u.Q;
      const l = qm(qc(pq), w);
      D[n.name] = d;
      b.quaternion.set(l[0], l[1], l[2], l[3]);
      if (P[n.name] && (n.name === 'hips' || n.name === 'bat' || n.name === 'satchel')) {
        const from = P[u.name] || u.P;
        const t = mul(qv(qc(pq), sub(P[n.name], from)), 1 / u.S);
        b.position.set(t[0], t[1], t[2]);
      }
      if (n.name === 'bat') {
        b.scale.set(
          n.s[0] * this.num('batWide'),
          (n.s[1] * this.num('batLong')) / this.M.numbers.batLong,
          n.s[2] * this.num('batWide')
        );
      }
    }
  }

  get eyes() {
    const p = this.p;
    const f = this.face || {};
    if (!p) return f;
    const l = this.act && this.act.T != null ? 1 : 0;
    const e = {
      ...f,
      narrow: cl((f.narrow || 0) + p.lids[0], 0, 1),
      wide: cl((f.wide || 0) + p.lids[1], 0, 1),
      closed: cl((f.closed || 0) + p.lids[2], 0, 1),
      up: (f.up || 0) + p.gaze[1]
    };
    if (e.closed > 0) {
      e.narrow *= 1 - e.closed;
      e.wide *= 1 - e.closed;
    }
    for (const [k, sg] of [['L', 1], ['R', -1]]) {
      e[k] = { ...(f[k] || {}), apart: ((f[k] || {}).apart || 0) + sg * p.gaze[0] };
    }
    return e;
  }

  /* where something is in the world, for effects: tip, barrel (the red stripe), grip, handL, handR (the middle of the
     palm), satchel, ball (where a ball in his mitt is). { p: [x, y, z], d: which way it points } */
  at(name) {
    const I = this.I;
    const b = this.bat;
    if (!b) return null;
    const c = Math.cos(I.face);
    const s = Math.sin(I.face);
    const W = v => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
    const out = (p, d) => ({ p: mul(add(W(p), [I.x, I.y, I.z || 0]), this.size), d: W(d) });
    const on = u => out(add(b.p, mul(b.d, u)), b.d);

    return name === 'tip'
      ? on(b.long)
      : name === 'barrel'
        ? on(b.long * .82)
        : name === 'grip'
          ? on(this.num('gripLow'))
          : name === 'ball'
            ? out(
                add(add(this.P.handL, qv(this.D.handL, add(mul(this.own.L.f, 12), mul(this.own.L.n, 9)))), [0, 0, this.p.ball[0]]),
                qv(this.D.handL, this.own.L.n)
              )
          : name === 'satchel'
            ? out(this.P.satchel, qv(this.D.satchel, [1, 0, 0]))
            : out(this['palm' + name.slice(-1)], qv(this.D[name], this.own[name.slice(-1)].f));
  }

  /* as: which throw from the moves file. toss lets go of the bat to show that it can, pop is the free hand alone */
  toss(as = 'toss', d = 0, from = null) {
    if (this.reaches[as]) {
      this.side = this.reachAt = null;
      this.from = from;
    }
    this.throwT = 0;
    this.throwD = d; // seconds to its contact, if it has one
    this.throwAs = as;
    this.throwN = (this.throwN || 0) + 1;
  }
}

root.Human = Human;
Human.math = { add, sub, mul, dot, len, qm, qc, qv, qlog, wrap, curve };
if (typeof module !== 'undefined') module.exports = Human;
})(typeof window !== 'undefined' ? window : globalThis);
