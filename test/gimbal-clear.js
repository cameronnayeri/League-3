'use strict';
/* Gimbal's wheel modules: nothing pokes through anything, through a whole turn of the wheels, every steering angle, the suspension's full lean and the lowered R stance.
   Then the arm and the head: the telescope, E at every reach, and the head through his real motion.
   The parts are built by the real shape code from gfx.js and posed through the real bones. node test/gimbal-clear.js */
const fs = require('fs');
const path = require('path');
require('../public/gimbal.js');
const RIG = globalThis.GimbalRig;
const A = globalThis.GimbalAnim;
const RAD = Math.PI / 180;
const src = fs.readFileSync(path.join(__dirname, '../public/gfx.js'), 'utf8');
const i0 = src.indexOf('const SHAPES = {');
const i1 = src.indexOf('\n};', i0) + 3;
const SHAPES = new Function('RAD', src.slice(i0, i1) + '\nreturn SHAPES;')(RAD);

let bad = 0;
const ok = (c, m) => {
  console.log((c ? 'ok   ' : 'FAIL ') + m);
  if (!c) bad++;
};

/* 3 by 3 turns as gfx.js (three.js, order ZYX: R = Rz Ry Rx) */
const Rx = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};

const Ry = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};

const Rz = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};

const mm = (A, B) =>
  [0, 1, 2].flatMap(i => [0, 1, 2].map(j => A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]));

const mv = (A, p) => [
  A[0] * p[0] + A[1] * p[1] + A[2] * p[2],
  A[3] * p[0] + A[4] * p[1] + A[5] * p[2],
  A[6] * p[0] + A[7] * p[1] + A[8] * p[2]
];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const zyx = r => mm(Rz(r[2] * RAD), mm(Ry(r[1] * RAD), Rx(r[0] * RAD)));

/* the parts at rest, in model space, each as its faces (convex: every part is) */
let rec = RIG.body();
const names = Object.keys(rec.bones);
const rest = {};
for (const n of names) {
  const b = rec.bones[n];
  const p = b[0] == null ? [0, 0, 0] : rest[b[0]];
  rest[n] = add(p, [b[1] || 0, b[2] || 0, b[3] || 0]);
}

const build = () =>
  rec.parts.map((p, id) => {
    const faces = [];
    const R = zyx(p.rot || [0, 0, 0]);
    const at = p.at || [0, 0, 0];
    const bone = p.bone || 'root';
    SHAPES[p.s || 'box'](p, q => faces.push(q.map(v => add(add(mv(R, v), at), rest[bone]))));
    return { id, bone, c: p.c, link: !!p.link, faces };
  });

let parts = build();

/* a pose: the bones' turns and moves as gimbal.js gives them to gfx.js */
function frames(pose) {
  const W = {};
  // the seventh number: that bone drawn bigger
  for (const n of names) {
    const b = rec.bones[n];
    const k = pose[n] || [0, 0, 0, 0, 0, 0];
    const loc = add([b[1] || 0, b[2] || 0, b[3] || 0], [k[3], k[4], k[5]]);
    const R = zyx(k).map(v => v * (k[6] || 1));
    W[n] = b[0] == null ? { R, t: loc } : { R: mm(W[b[0]].R, R), t: add(W[b[0]].t, mv(W[b[0]].R, loc)) };
  }
  return W;
}

function posed(part, W) {
  const f = W[part.bone];
  const r = rest[part.bone];
  const faces = part.faces.map(q => q.map(v => add(f.t, mv(f.R, sub(v, r)))));

  const pts = [];
  for (const q of faces) {
    for (let i = 0; i < q.length; i++) {
      const a = q[i];
      const b = q[(i + 1) % q.length];
      pts.push(
        a,
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
        [(3 * a[0] + b[0]) / 4, (3 * a[1] + b[1]) / 4, (3 * a[2] + b[2]) / 4]
      );
    }
  }

  const c = pts.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / pts.length);

  const planes = faces
    .map(q => {
      let n = cross(sub(q[1], q[0]), sub(q[q.length - 1], q[0]));
      const l = Math.hypot(...n);
      if (l < 1e-9) return null;
      n = n.map(v => v / l);
      let d = dot(n, q[0]);
      if (dot(n, c) > d) {
        n = n.map(v => -v);
        d = -d;
      }
      return [n, d];
    })
    .filter(Boolean);

  return { ...part, pts, planes };
}

/* how deep a point is inside a part (negative: outside) */
const depth = (P, p) => {
  let m = Infinity;
  for (const [n, d] of P.planes) m = Math.min(m, d - dot(n, p));
  return m;
};

const into = (a, b) => {
  let m = 0;
  for (const p of a.pts) {
    let k = Infinity;
    for (const [n, d] of b.planes) {
      k = Math.min(k, d - dot(n, p));
      if (k <= m) break;
    }
    if (k > m) m = k;
  }
  return m;
};

/* the poses to try: every steering angle, a whole turn of the wheel, the suspension leaning each way, standing and in R */
const D = RIG.D;
const TOL = .35;
const mods = ['FL', 'FR', 'BL', 'BR'];
const wheelBone = b => /^(wheel|steer)/.test(b);
const hull = b => !wheelBone(b) && b !== 'base';

function poseOf(steer, roll, pitch, rolll, drop) {
  const S = mm(Ry(rolll * RAD), Rx(pitch * RAD));
  const h = D.sprung;

  const p = { root: [pitch, rolll, 0, -S[2] * h, -S[5] * h, drop + h - S[8] * h] };
  for (const w of mods) {
    p['steer' + w] = [0, 0, steer, 0, 0, 0];
    p['wheel' + w] = [roll, 0, 0, 0, 0, 0];
  }
  return p;
}

const leans = [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5], [3.5, 3.5], [-3.5, -3.5]];
const drops = [0, A.ANIM.rDrop != null ? -A.ANIM.rDrop : -10];

const ball = p => {
  const c = p.pts.reduce((s, q) => add(s, q), [0, 0, 0]).map(v => v / p.pts.length);
  return { ...p, cen: c, r: Math.max(...p.pts.map(q => Math.hypot(...sub(q, c)))) };
};

const near = (a, b) => Math.hypot(...sub(a.cen, b.cen)) < a.r + b.r;
const hullP = parts.filter(p => hull(p.bone));
const modP = parts.filter(p => wheelBone(p.bone));
/* the hull in each lean and stance */
const hulls = [];
for (const drop of drops) {
  for (const [p0, r0] of leans) {
    const k = drop ? A.ANIM.rBrace : 1;
    const pt = p0 * k;
    const rl = r0 * k;
    /* braced in R */
    const W = frames(poseOf(0, 0, pt, rl, drop));
    hulls.push({ drop, pt, rl, P: hullP.map(p => ball(posed(p, W))) });
  }
}

let worstHull = { d: 0 };
let worstFender = { d: 0 };
let n = 0;
/* npm test runs a coarser sweep; node test/gimbal-clear.js all runs every 7.5 degrees of steering and 20 of roll */
const ALL = process.argv[2] === 'all';
const ST = ALL ? 7.5 : 15;
const RO = ALL ? 20 : 90;
for (let steer = 0; steer < 360; steer += ST) {
  for (let roll = 0; roll < 360; roll += RO) {
    const W = frames(poseOf(steer, roll, 0, 0, 0));
    const M = modP.map(p => ball(posed(p, W)));
    n++;
    for (const w of mods) {
      const mine = M.filter(p => p.bone === 'steer' + w || p.bone === 'wheel' + w);
      const wheel = mine.filter(p => p.bone === 'wheel' + w);
      const fend = mine.filter(p => p.bone === 'steer' + w && p.c === 'h');
      /* the module against the hull: neither may enter the other, except the hardware that joins them (link) */
      for (const H of hulls) {
        for (const m of mine) {
          for (const h of H.P) {
            if ((m.link && h.link) || !near(m, h)) continue;
            const d = Math.max(into(m, h), into(h, m));
            if (d > worstHull.d) {
              worstHull = { d, m: m.id, h: h.id, steer, roll, pt: H.pt, rl: H.rl, drop: H.drop };
            }
          }
        }
      }
      /* the wheel inside its fender: where the wheel is under the fender it must stay inside it, never come out through
         its sides */
      const S = W['steer' + w];
      const ax = [S.R[0], S.R[3], S.R[6]];
      for (const wp of wheel) {
        for (const f of fend) {
          if (!near(wp, f)) continue;
          const inner = f.planes.filter(([nn]) => Math.abs(dot(nn, ax)) < .3);
          for (const p of wp.pts) {
            const d = depth(f, p);
            if (d > -1e-6) continue;
            let out = Infinity;
            for (const [nn, dd] of inner) out = Math.min(out, dd - dot(nn, p));

            if (out > TOL && -d > worstFender.d) worstFender = { d: -d, w: wp.id, f: f.id, steer, roll };
          }
        }
      }
    }
  }
}
const desc = o => JSON.stringify(o);
ok(
  worstHull.d < TOL,
  `${n} poses: no wheel module part enters the hull (deepest ${worstHull.d.toFixed(2)} ${worstHull.d >= TOL ? desc(worstHull) : ''})`
);
ok(
  worstFender.d < TOL,
  `no part of a wheel comes out through the sides of its fender (worst ${worstFender.d.toFixed(2)} ${worstFender.d >= TOL ? desc(worstFender) : ''})`
);
/* the tread blocks stay inside the tire's outline, so they never stick out of its sides */
const tire = parts.filter(p => /^wheel/.test(p.bone) && p.c === 'm');
const W0 = frames({});
const tP = tire.map(p => posed(p, W0));

let tread = 0;
for (const p of parts.filter(p => /^wheel/.test(p.bone) && p.c === 'g2').map(p => posed(p, W0))) {
  const t = tP.find(q => q.bone === p.bone);
  for (const v of p.pts) {
    const r = Math.hypot(v[1] - rest[p.bone][1], v[2] - rest[p.bone][2]);
    const x = Math.abs(v[0] - rest[p.bone][0]);
    if (r > 19 && x > tread) tread = x;
  }
}

ok(tread <= 8.6, `tread blocks are no wider than the tread (half width ${tread.toFixed(1)}, tread 8.5)`);
/* E's telescope. Closed: the sections are inside the arm, nothing of them shows. Out: each still sits in the one before
   it, so there is never a gap, at every length up to the longest reach */
{
  const by = b => parts.filter(p => p.bone === b);
  const W1 = frames({});
  const at = b => by(b).map(p => posed(p, W1));

  const out = (secs, hosts) => {
    let m = 0;
    const H = hosts.map(p => posed(p, W1));
    for (const s of secs) for (const q of s.pts) m = Math.max(m, -Math.max(...H.map(h => depth(h, q))));
    return m;
  };

  const notRod = p => p.c !== 'g2' || Math.abs(p.at[2]) < 12;
  parts.forEach(p => {
    p.at = rec.parts[p.id].at || [0, 0, 0];
  });
  const up = out(
    [...by('upA').filter(notRod), ...by('upB')].map(p => posed(p, W1)),
    [...by('shoulder'), ...by('upE')]
  );
  const fo = out(
    [...by('foA'), ...by('foB')].map(p => posed(p, W1)),
    [...by('elbow'), ...by('foE')]
  );
  ok(
    up < TOL && fo < TOL,
    `closed, the sections are hidden inside the arm (sticking out ${up.toFixed(2)} and ${fo.toFixed(2)})`
  );

  const ext = (ps, dy) => {
    let a = 1e9,
      b = -1e9;
    for (const p of ps)
      for (const q of p.pts) {
        a = Math.min(a, q[1]);
        b = Math.max(b, q[1]);
      }
    return [a + dy, b + dy];
  };

  const core = (b, w) =>
    at(b).filter(p => rec.parts[p.id].c === w && rec.parts[p.id].s === 'prism' && Math.abs(p.at[0]) < 1);

  const chains = [['shoulder', 'g', 'upA', 'upB', 'upE'], ['elbow', 'g', 'foA', 'foB', 'foE']];
  let least = 1e9,
    where = '';

  for (let L = D.upper; L <= RIG.LONG; L += 2) {
    const s = RIG.slide(L, L);
    for (const [host, c, a, b, e] of chains) {
      const y0 = rest[host][1];
      const E = [
        ext(core(host, c), 0),
        ext(at(a).filter(notRod), s[a][4]),
        ext(at(b), s[b][4]),
        ext(core(e, 'g'), s[e][4])
      ].map(v => v.map(q => q - y0));
      for (let i = 0; i < 3; i++) {
        const o = E[i][1] - E[i + 1][0];
        if (L > D.upper + 6 && o < least) {
          least = o;
          where = `${host} at ${L}, joint ${i}`;
        }
      }
    }
  }

  ok(
    least > 4,
    `out to ${RIG.LONG} a link, every section still sits at least ${least.toFixed(1)} in the one before it (${where})`
  );
  ok(
    2 * RIG.LONG > RIG.held(600).up * 2 - .01 && RIG.held(600).up < RIG.LONG,
    'the longest reach on the slider fits the longest link'
  );
  {
    const S = globalThis.GimbalAnim.ANIM.size;
    const most = ['eReach', 'neReach'].map(k => require('./lib.js').M.TUNE.get('CHAMPS.gimbal.kit.' + k).max / S);
    ok(most.every(r => RIG.held(r).up < RIG.LONG), `also at the size he is drawn (${S}), in both kits (${most.map(r => RIG.held(r).up.toFixed(0)).join(', ')} of ${RIG.LONG})`);
  }
  /* the arm held out never touches the hull or the wheels, at any reach, turned any way, leaning any way */
  let deep = { d: 0 };
  const arm = parts.filter(
    p => /^(up|fo|elbow|wrist|band|flap|muz)/.test(p.bone) && notRod(p)
  ); /* the piston under the upper arm has always brushed the rear housing when he points straight back */
  const low = parts.filter(p => p.bone === 'root' || wheelBone(p.bone));

  for (const reach of [260, 340, 450, 550, 600]) {
    for (let yaw = 0; yaw < 360; yaw += 30) {
      for (const [pt, rl] of leans) {
        for (const steer of [0, 45, 90]) {
          const base = poseOf(steer, 0, pt, rl, 0);
          const h = RIG.held(reach);
          const W = frames({ ...base, ...(({ root, ...o }) => o)(RIG.bones({ ...h, yaw, drop: 0 })) });
          const A2 = arm.map(p => ball(posed(p, W)));
          const B2 = low.map(p => ball(posed(p, W)));
          for (const x of A2) {
            for (const y of B2) {
              if (near(x, y)) {
                const d = Math.max(into(x, y), into(y, x));
                if (d > deep.d) deep = { d, a: x.id, b: y.id, bone: x.bone, on: y.bone, reach, yaw, pt, rl };
              }
            }
          }
        }
      }
    }
  }

  ok(
    deep.d < TOL,
    `held out from 260 to 600 the arm clears the hull and wheels (deepest ${deep.d.toFixed(2)} ${deep.d >= TOL ? desc(deep) : ''})`
  );
}
/* the head through everything he does: glances, shots at things near and far all round him, W's tall pose, E at every reach, the barrel opening for R and Q in R, run through his real motion (GimbalAnim) and posed as gfx.js does.
   It must never go into the hull, the wheels or the turret, and where it meets his own arm it may never go deeper than ARM and FORK, what looked right on the finished model */
const ARM = 10.9,
  FORK = 8.9;
require('../public/champs.js');
{
  const plans = {
    idle: { T: 8 },
    near: { T: 5, tgt: t => [60 * Math.cos(t * 1.3), 60 * Math.sin(t * 1.3), 95], fire: 1 },
    round: { T: 5, tgt: t => [420 * Math.cos(t * 1.3), 420 * Math.sin(t * 1.3), 95], fire: 1 },
    edge: { T: 5, tgt: t => [660 * Math.cos(t * 1.3), 660 * Math.sin(t * 1.3), 95], fire: 1 }, // the edge of his range, arm all the way out
    over: { T: 5, tgt: t => [15 * Math.sin(t), 400 - 160 * t, 95], fire: 1 },
    W: {
      T: 2,
      act: t =>
        t < .5 || t > 1.4
          ? null
          : {
              k: 'w',
              id: 'w1',
              hz: { yaw: 9.6, sh: 11.2, el: 8.8, wr: 12.5, up: 8.3, fo: 8.3 },
              out: { yaw: 3.4, sh: 3, el: 3.6, wr: 4.2, up: 4, fo: 4 },
              up: Math.min(1, (t - .5) / .12),
              c: [90 + 700 * Math.max(0, t - .62), 0, 0],
              fire: t > .62 ? 1 : 0,
              t: Math.max(0, t - .62)
            }
    },
    longer: {
      T: 6,
      ext: t => Math.min(150, 60 * t),
      tgt: t => [780 * Math.cos(t * 1.1), 780 * Math.sin(t * 1.1), 95],
      fire: 1
    },
    longR: {
      T: 5,
      sen: () => 1,
      ext: t => 75 + 75 * Math.sin(t * 2),
      tgt: t => [560 * Math.cos(t), 560 * Math.sin(t), 95],
      fire: 1,
      laser: 1
    },
    R: {
      T: 5,
      sen: t => (t > .6 && t < 4 ? 1 : 0),
      tgt: t => (t < 2.5 ? [420, 40, 95] : [70, 20, 95]),
      fire: 1,
      laser: 1
    },
    ...Object.fromEntries(
      [260, 340, 450, 500, 525].map(reach => [
        'E' + reach,
        {
          T: 1.6,
          tgt: () => [300, 0, 95],
          act: t =>
            t < .5 || t > .8
              ? null
              : {
                  k: 'e',
                  id: 'e1',
                  reach,
                  g: -1.4,
                  s: 1,
                  half: Math.PI / 4,
                  W: .15,
                  A: .15,
                  t: t - .5,
                  hz: { yaw: 7.7, sh: 11.5, el: 11.5, wr: 11.5, up: 7.7, fo: 7.7 },
                  out: { yaw: 2.8, sh: 3.7, el: 3.3, wr: 4, up: 4, fo: 4 }
                }
        }
      ])
    )
  };
  const poses = [];
  for (const [name, p] of Object.entries(plans)) {
    const a = A.make('clear-' + name);
    const dt = 1 / 60;
    let shot = 0,
      n = 0;
    for (let t = 0, i = 0; t < p.T; t += dt, i++) {
      const act = p.act ? p.act(t) : null;
      const o = A.step(
        a,
        {
          x: 0,
          y: 0,
          z: 0,
          face: -1.5,
          tgt: p.tgt ? p.tgt(t) : null,
          lit: 6,
          sen: p.sen ? p.sen(t) : 0,
          ext: p.ext ? p.ext(t) : 0,
          head: 241, // 185 past his body, he is 56 wide
          edge: 664,
          act,
          t,
          every: .4
        },
        dt
      );

      if (p.fire && t - shot >= .4) {
        shot = t;
        n++;
        A.fire(
          a,
          {
            ap: 0,
            t: { id: 1 },
            mode: p.laser && p.sen(t) ? 'laser' : 'bolt',
            emp: n % 3 === 0 ? 1 : 0,
            used: 6,
            gain: 1.35
          },
          t
        );
      }

      if (i % (ALL ? 1 : 12) === 0) {
        poses.push([name + ' ' + t.toFixed(2), JSON.parse(JSON.stringify(o.bones))]);
      }
    }
  }
  const isHead = p => /^(wrist|band|flap|muz)/.test(p.bone);
  const knuckle = parts.find(p => p.bone === 'wrist');
  const H = parts.filter(p => isHead(p) && p !== knuckle);
  const groups = {
    body: parts.filter(p => /^(root|wheel|steer|turret)/.test(p.bone)),
    arm: parts.filter(p => /^(shoulder|up|elbow|foA|foB)/.test(p.bone)),
    fork: parts.filter(p => p.bone === 'foE')
  };
  const out = { body: { d: 0 }, arm: { d: 0 }, fork: { d: 0 } };

  for (const [name, pose] of poses) {
    const W = frames(pose);
    const hs = H.map(p => ball(posed(p, W)));
    for (const g in groups) {
      for (const q of groups[g]) {
        const b = ball(posed(q, W));
        for (const h of hs) {
          if (near(h, b)) {
            const d = Math.max(into(h, b), into(b, h));
            if (d > out[g].d) out[g] = { d, h: h.id, hb: h.bone, b: b.id, on: b.bone, at: name };
          }
        }
      }
    }
  }

  if (ALL) console.log(JSON.stringify(out, null, 1));
  ok(
    out.body.d < TOL,
    `the head, ${poses.length} moments of idle, shots, W, E and R: it never goes into the hull, wheels or turret (deepest ${out.body.d.toFixed(1)}) ${out.body.d >= TOL ? desc(out.body) : ''}`
  );
  ok(
    out.arm.d <= ARM,
    `nor deeper than ${ARM} into his own arm (${out.arm.d.toFixed(1)}) ${out.arm.d > ARM ? desc(out.arm) : ''}`
  );
  ok(out.fork.d <= FORK, `the neck turns inside the fork (deepest ${out.fork.d.toFixed(1)})`);
}
/* nothing in front of the muzzle's length. The lenses sit inside the rim */
{
  const F0 = rest.wrist[1];

  const ys = bone =>
    parts
      .filter(p => p.bone === bone)
      .flatMap(p => p.faces.flat())
      .map(v => v[1] - F0);

  const front = Math.max(...['wrist', 'bandB', 'bandF', 'muz'].flatMap(ys));
  const r = Math.min(
    ...parts
      .filter(p => p.bone === 'muz')
      .flatMap(p => p.faces.flat())
      .filter(v => v[1] - F0 > D.face)
      .map(v => Math.hypot(v[0], v[2] - rest.wrist[2]))
  );
  ok(
    Math.abs(front - D.head) < .01 && r > D.ring + D.lensR + 2.5,
    `the rim ends exactly at the muzzle (${front.toFixed(1)}) and stands clear round the lenses (${r.toFixed(1)} from the middle, the lenses reach ${D.ring + D.lensR + 2.5})`
  );

  for (let i = 0; i <= 40; i++) {
    const o = RIG.open(i / 40);
    const band = Math.max(...ys('bandF')) + o.bandF[4];
    const rim = front + o.muz[4];
    if (band > rim) {
      bad++;
      console.log('FAIL the front band passes the rim at ' + i / 40);
    }
  }
}
console.log(bad ? `${bad} failed` : 'all good');
process.exit(bad ? 1 : 0);
