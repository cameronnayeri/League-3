'use strict';
/* How Beebo moves (public/human.js, public/moves/beebo.json), run without a page: hands stay on the bat, planted feet stay put, nothing jumps, nothing goes through the street or his helmet, and every frame rate gives the same motion.
   node test/beebo.js            node test/beebo.js say   shows the numbers of every scene */
const { ok } = require('./lib.js');
const say = process.argv[2] === 'say';
require('../public/gimbal.js');
const Human = require('../public/human.js');
const nodes = require('./glb.js')(__dirname + '/../public/assets/' + (process.env.BEEBO || 'beebo') + '.glb');
const M = JSON.parse(require('fs').readFileSync(__dirname + '/../public/moves/beebo.json'));

/* his own numbers: time between attacks, and the share of it before the hit */
const { len, sub, qm, qc, qlog, wrap } = Human.math;
const RAD = Math.PI / 180;
const P = 1.333;
const W = .18;
/* scenes: [seconds, { go: degrees, hit: degrees, toss }] */
const SCENES = { idle: [[14, {}]], run: [[1, {}], [2, { go: 90 }], [1, {}]], back: [[1, { go: 90 }], [1, { go: -90 }], [.5, { go: 0 }], [.5, { go: 180 }], [.4, { go: 45 }], [1, {}]], taps: [[.3, {}], [.1, { go: 90 }], [.4, {}], [.05, { go: 0 }], [.5, {}]], hits: [[.4, {}], [P, { hit: 0 }], [P, { hit: 0 }], [.6, {}]], fast: [[.4, {}], [.667, { hit: 0 }], [.667, { hit: 0 }], [.4, { hit: 0 }], [.4, { hit: 0 }], [.4, { hit: 60 }], [.4, { hit: 60 }], [1, {}]], cancel: [[.4, {}], [.15, { hit: 0, every: P }], [.5, { go: 180 }], [.2, { hit: 0, every: P }], [.6, {}]], chase: [[.6, { go: 90 }], [.27, { hit: 90, every: P }], [.5, { go: 90 }], [.27, { hit: -60, every: P }], [.6, { go: -90 }], [.6, {}]], toss: [[.3, {}], [1.5, { toss: 1 }], [.3, {}]],
  wind: [[.4, {}], [1.6, { charge: 1 }], [1.7, { hit: 0, wind: .1, every: 9 }], [.4, {}], [.25, { charge: 1 }], [.8, { hit: 0, wind: .1, every: 9 }], [.4, { charge: 1 }], [.6, {}]],
  prowl: [[.4, { go: 90 }], [1.2, { go: 90, charge: 1 }], [.6, { go: 90, hit: 90, wind: .1, every: 9 }], [.5, { go: 90 }], [.4, { go: 90, charge: 1 }], [.5, { charge: 1 }], [.4, { go: 0, charge: 1 }], [.5, {}]],
  throws: [[.4, {}], [.9, { toss: 'pitch', d: .1 }], [.4, { go: 0 }], [.8, { go: 0, toss: 'pitch', d: .1 }], [.5, { charge: 1 }], [.8, { charge: 1, toss: 'pitch', d: .1 }], [.5, {}]],
  dives: [[.4, {}], [.2, { go: 0, fast: 1200, toss: 'dive', d: .2 }], [.7, {}], [.4, { go: 90 }], [.2, { go: 90, fast: 1200, toss: 'dive', d: .2 }], [.6, { go: 90 }], [.4, { charge: 1 }], [.2, { go: 0, fast: 1200, charge: 1, toss: 'dive', d: .2 }], [.6, { hit: 0, wind: .1, every: 9 }]],
  slides: [[.4, {}], [.2, { go: 0, fast: 1200, toss: 'slide', d: .2 }], [.7, {}], [.4, { go: 90 }], [.2, { go: 90, fast: 1200, toss: 'slide', d: .2 }], [.75, { go: 90 }], [.4, { charge: 1 }], [.2, { go: 0, fast: 1200, charge: 1, toss: 'slide', d: .2 }], [.6, { hit: 0, wind: .1, every: 9 }]],
  mitt: [[13, { ball: 1 }], [.7, { go: 0, ball: 1 }], [P, { hit: 0, ball: 1 }], [1.2, { charge: 1, ball: 1 }], [1.5, { hit: 0, wind: .1, every: 9, ball: 1 }], [.2, { hit: 0, wind: .1, every: 9 }], [.6, { charge: 1 }]],
  catches: [[.5, {}], [.4, { toss: 'catch', d: .4, from: [0, 300] }], [1.2, { ball: 1 }], [.5, { go: 0 }], [.34, { go: 0, toss: 'catch', d: .34, from: [-300, 0] }], [.8, { go: 0, ball: 1 }], [.3, { go: 90 }], [.3, { go: 90, toss: 'catch', d: .3, from: [200, -200] }], [.4, { go: 90, ball: 1, charge: 1 }], [.6, { ball: 1, hit: 90, wind: .1, every: 9 }]],
  pulls: [[.4, {}], [1.3, { toss: 'pull', d: .6, from: [-100, 300] }], [.4, { go: 0 }], [1.3, { go: 0, toss: 'pull', d: .6, from: [200, -50] }], [.75, { toss: 'pull', d: .6, from: [0, 200] }], [.5, { charge: 1 }]],
  calls: [[.4, {}], [.12, { toss: 'lift', d: .12, from: [100, 300] }], [.7, {}], [.12, { toss: 'send', d: .12, from: [-200, 200] }], [.7, {}], [.3, { go: 0 }], [.12, { go: 0, toss: 'lift', d: .12, from: [100, 300] }], [.7, { go: 0 }], [.8, { go: 0, toss: 'send', d: .12, from: [100, -300] }]],
  flies: [[.3, {}], [.7, { go: 0, sky: 1 }], [.2, { go: 0, sky: 1, toss: 'grab', d: .2 }], [.9, { ball: 1 }], [.4, { sky: 1 }], [.2, { sky: 1, toss: 'grab', d: .2 }], [1, { ball: 1 }], [.4, { sky: 1, charge: 1 }], [.5, { hit: 0, wind: .1, every: 9 }]],
  leaps: [[.4, {}], [.2, { toss: 'leap', d: .2, from: [0, 300] }], [1.2, { ball: 1 }], [.4, { go: 90 }], [.25, { go: 90, toss: 'catch', d: .4, from: [300, 0] }], [.18, { go: 90, toss: 'leap', d: .18, from: [200, 0] }], [.7, { go: 90, ball: 1 }], [.2, { go: 90, toss: 'leap', d: .2, from: [-900, 0] }], [.7, { go: 90, ball: 1 }], [.5, { ball: 1 }]],
  rides: [[.4, {}], [.2, { go: 0, fast: 1900, toss: 'ride', d: .22 }], [1.3, { toss: 'snag', ball: 1 }], [.4, { charge: 1 }], [.3, { go: 0, fast: 1900, charge: 1, toss: 'ride', d: .3 }], [.6, { hit: 0, wind: .1, every: 9 }]],
  home: [[.5, {}], [5.6, { as: 'bench' }], [.35, { as: 'gone' }], [.6, {}], [1.2, { as: 'bench' }], [P, { hit: 0 }], [.9, { as: 'bench' }], [.6, { go: 90 }], [1, { as: 'bench', ball: 1 }], [.6, { charge: 1 }], [.4, {}]], // Recall: to the end, then broken off by a swing, a walk and a wind up
  snags: [[.4, { go: 0, sky: 1 }], [.16, { go: 0, fast: 1200, toss: 'dive', d: .2 }], [.04, { go: 0, fast: 1200, toss: 'snag', ball: 1 }], [1.4, { ball: 1 }], [.2, { go: 90, fast: 1200, toss: 'dive', d: .2 }], [.6, { go: 90, toss: 'snag', ball: 1 }], [.5, { go: 90, ball: 1 }]] };
const away = [M.channel.stance, M.channel.up];
const FULL = .6; // seconds to wind up all the way

function play(name, stance, carry, fps, look, set) {
  const H = new Human(nodes, M, set || {});
  if (process.env.BEEBO) H.solid = [{ bone: 'head', at: [0, -1, 132], r: 36 }], H.mitt = 1; // as in world.js
  const dt = 1 / fps;
  let x = 0,
    y = 0,
    face = 0,
    goal = 0,
    held = 0, // how far he is wound up, it goes on from one part of a scene into the next
    id = 0;
  for (const [long, q] of SCENES[name]) {
    if (q.hit != null) id++;
    if (q.toss) H.toss(q.toss === 1 ? 'toss' : q.toss, q.d, q.from && [x + q.from[0], y + q.from[1]]);
    const n = Math.round(long * fps);
    for (let i = 0; i < n; i++) {
      const a = q.go ?? q.hit;
      if (a != null) goal = a * RAD;
      face +=
        Math.atan2(Math.sin(goal - face), Math.cos(goal - face)) * (1 - Math.exp(-dt * (q.hit != null ? 30 : 16)));
      if (q.go != null) {
        x -= Math.sin(goal) * (q.fast || 330) * dt;
        y += Math.cos(goal) * (q.fast || 330) * dt;
      }
      H.step(dt, {
        x,
        y,
        z: 0,
        face,
        move: q.go != null,
        stance: q.as || stance,
        carry,
        charge: (held = q.charge ? held + dt / FULL : 0) || null,
        ball: !!q.ball,
        sky: q.sky ? { x: x - 200, y: y + 200, h: 300, left: Math.max(0, .9 - i * dt) } : null,
        fight: q.hit != null,
        attack: q.hit != null ? { id, wind: q.wind || W * (q.every || long), every: q.every || long, t: (i + 1) * dt } : null
      });
      look(H, q, i * dt);
    }
  }
  return H;
}

const worst = { hand: 0, foot: 0, reach: 0, street: 1e9, helmet: 1e9, bone: 0, nudge: 0, shake: 0, jerk: 0, quick: 0, wrist: 0, bat: 0 };
const where = {};

const note = (k, v, at, low) => {
  if (low ? v < worst[k] : v > worst[k]) {
    worst[k] = v;
    where[k] = at;
  }
};

for (const sc in SCENES) {
  for (const st in M.stances) {
    if (away.includes(st)) continue; // only while he channels: see the scene home
    if (st === M.wind.stance) continue; // only the end of a wind up, never a way to stand: see the scenes wind and prowl
    for (const ca in M.run.carry) {
      if ((sc === 'idle' || sc === 'hits' || sc === 'cancel' || sc === 'toss' || sc === 'wind') && ca !== Object.keys(M.run.carry)[0]) {
        continue;
      }
      const old = {};
      const at = sc + ' ' + st + ' ' + ca;
      let t = 0,
        contacts = 0,
        nan = 0;

      play(sc, st, ca, 120, (H, q) => {
        t += 1 / 120;
        const w = at + ' ' + t.toFixed(2);
        const b = H.bat;
        const I = H.I;
        if (H.contact) contacts++;

        for (const k of 'LR') {
          if (H.p['hold' + k][0] >= .999) {
            const s = H.num('gripLow') + (k === 'R' ? H.num('gripGap') + H.p.slide[0] : 0);
            const c = [0, 1, 2].map(i => b.p[i] + b.d[i] * s);
            note('hand', len(sub(H['palm' + k], c)), w);
          }

          const f = H.feet[k];
          if (f.on) {
            note('reach', H['miss' + k], w);
            const o = old['f' + k];
            if (o) note('foot', Math.hypot(f.x - o[0], f.y - o[1]), w);
            old['f' + k] = [f.x, f.y];
          } else {
            old['f' + k] = null;
          }

          {
            const a = sub(H.P['hand' + k], H.P['fore' + k]);
            const l = len(a);
            note(
              'wrist',
              Math.acos(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    [0, 1, 2].reduce((s, i) => s + (a[i] / l) * Human.math.qv(H.D['hand' + k], H.own[k].f)[i], 0)
                  )
                )
              ) / RAD,
              k + ' ' + w
            );
          }
        }
        if (H.p.ride[0] >= 1 && !H.off) note('nudge', H.nudged, w);

        if (q.hit == null && !H.off && !H.act && H.throwT == null && H.p.holdR[0] >= 1 && !(q.charge && H.I.charge < 1)) {
          for (const n of ['shoulderR', 'armR', 'foreR', 'handR']) {
            const c = H.D.chest;
            const r = qm(qc(c), H.D[n]);
            const o = old['r' + n];
            if (o) {
              const d = qlog(qm(r, qc(o)));
              const l = old['t' + n];
              if (l && d[0] * l[0] + d[1] * l[1] + d[2] * l[2] < 0) {
                note('shake', Math.min(len(d), len(l)) / RAD, n + ' ' + w);
              }
              old['t' + n] = d;
            }
            old['r' + n] = r;
          }
        } else {
          for (const n of ['shoulderR', 'armR', 'foreR', 'handR']) old['r' + n] = old['t' + n] = null;
        }

        for (let s = 20; s <= b.long; s += 6) note('street', b.p[2] + b.d[2] * s, w, 1);
        {
          const c = H.P.head;
          const up = H.D.head;
          const m = Human.math.add(c, Human.math.qv(up, [0, -3, 26]));
          for (let s = 50; s <= b.long; s += 4) {
            note(
              'helmet',
              len(
                sub(
                  [0, 1, 2].map(i => b.p[i] + b.d[i] * s),
                  m
                )
              ),
              w,
              1
            );
          }
        }

        for (const n in H.D) {
          const d = H.D[n];
          if (d.some(v => !Number.isFinite(v))) nan++;
          if (n === 'bat' || n === 'satchel') continue;
          if (/^(fore|hand|shin|foot|hips|chest|head)/.test(n)) {
            const a = H.P[n];
            const o = old['p' + n];
            if (o) {
              const v = sub(a, o);
              const l = old['v' + n];
              if (l) note(sc === 'fast' || sc === 'cancel' || sc === 'wind' || sc === 'prowl' || sc === 'throws' || sc === 'dives' || sc === 'mitt' || sc === 'calls' || sc === 'flies' || sc === 'snags' || sc === 'leaps' || sc === 'rides' || sc === 'pulls' || sc === 'catches' ? 'quick' : 'jerk', len(sub(v, l)), n + ' ' + w);
              old['v' + n] = v;
            }
            old['p' + n] = a;
          }
          if (/^(chest|head|hips|spine)/.test(n) && old[n]) {
            note('bone', len(qlog(qm(d, qc(old[n])))) / RAD, n + ' ' + w);
          }
          old[n] = d;
        }
        if (old.tip && q.hit == null) note('bat', len(sub(H.at('tip').p, old.tip)) * 120, w);
        old.tip = H.at('tip').p;
      });

      if (nan) ok('no broken numbers: ' + at, false);
      const n = sc === 'cancel' ? 0 : SCENES[sc].filter(s => s[1].hit != null).length;
      if (sc === 'cancel' && contacts) ok('a swing that is called off never hits: ' + at, false);
      if (n && contacts !== n) ok('one contact for each attack: ' + at, false, contacts, 'of', n);
    }
  }
}
if (say) for (const k in worst) console.log(k.padEnd(8), worst[k].toFixed(3), where[k]);

ok('hands that hold the bat are on it, always', worst.hand < .1, worst.hand.toFixed(4));
ok('a planted foot never slides', worst.foot < 1e-6);
ok('and his leg reaches it', worst.reach < 8, worst.reach.toFixed(2), where.reach);
ok('the bat stays out of the street', worst.street > 4, worst.street.toFixed(1), where.street);
ok('and out of his helmet', worst.helmet > 33, worst.helmet.toFixed(1), where.helmet);

ok('the carrying arm never shakes', worst.shake < 1.5, worst.shake.toFixed(2), where.shake);
ok(
  'on his shoulder the bat needs no pushing out of the helmet',
  worst.nudge < .01,
  worst.nudge.toFixed(2),
  where.nudge
);

ok('the body never turns in jumps', worst.bone < 18, worst.bone.toFixed(1), where.bone);
ok('wrists bend like wrists', worst.wrist < 112, worst.wrist.toFixed(0), where.wrist);
ok('no joint jumps', worst.jerk < 25, worst.jerk.toFixed(1), where.jerk);
ok(
  'nor at 1.5 and 2.5 attacks a second, or when a swing is called off at its fastest',
  worst.quick < 30,
  worst.quick.toFixed(1),
  where.quick
);
/* a stance whose bat angle is written a whole turn off sends the bat the long way round */
for (const [sc, most] of [['hits', 1700], ['toss', 520]]) {
  for (const st in M.stances) {
    if (away.includes(st)) continue;
    let old,
      sum = 0;
    play(sc, st, 'strut', 120, H => {
      const d = H.bat.d;
      if (old) sum += Math.acos(Math.min(1, d[0] * old[0] + d[1] * old[1] + d[2] * old[2])) / RAD;
      old = d;
    });
    ok('the bat takes the short way: ' + sc + ' ' + st, sum < most, sum.toFixed(0));
  }
}
/* the contact is when the rules say, for any wind up, and the bat points at whoever is hit */
for (const wind of [.12, .2, .3, .5]) {
  const H = new Human(nodes, M);
  let at = 0,
    d = null;
  for (let i = 0; i < 240; i++) {
    const t = (i + 1) / 240;
    H.step(1 / 240, { x: 0, y: 0, z: 0, face: 0, move: false, stance: 'batter', attack: { id: 1, wind, every: 1.2, t } });
    if (H.contact) {
      at = t;
      d = H.at('barrel').d;
    }
  }
  ok(
    'contact after ' + wind + ' s, bat towards the enemy',
    Math.abs(at - wind) < .006 && d && d[1] > .9,
    at.toFixed(3)
  );
}
/* the same motion at any frame rate */
for (const sc of ['run', 'back', 'hits', 'chase']) {
  const end = {};
  for (const fps of [30, 60, 144, 240]) {
    let far = [];
    play(sc, 'batter', 'strut', fps, (H, q, t) => {
      far.push(H.at('tip').p);
    });
    end[fps] = far[far.length - 1];
  }
  const d = Math.max(...[30, 60, 144].map(f => len(sub(end[f], end[240]))));
  ok('same at 30, 60, 144 and 240 pictures a second: ' + sc, d < 9, d.toFixed(2));
}

{
  const H = new Human(nodes, M);
  for (const n of ['tip', 'barrel', 'grip', 'handL', 'handR', 'satchel']) {
    H.step(1 / 60, { x: 100, y: 50, z: 0, face: 1, stance: 'batter' });
    const q = H.at(n);
    if (!q || q.p.some(v => !Number.isFinite(v)) || Math.hypot(q.p[0] - 100, q.p[1] - 50) > 200) {
      ok('place to attach things: ' + n, false);
    }
  }
  ok('places to attach things', true);
}

{
  const t0 = performance.now();
  const H = new Human(nodes, M);
  for (let i = 0; i < 6000; i++) {
    H.step(1 / 60, { x: i * 5, y: 0, z: 0, face: -Math.PI / 2, move: true, stance: 'batter', carry: 'strut' });
  }
  const ms = (performance.now() - t0) / 6000;
  ok('cheap enough for six of them', ms < 1.2, ms.toFixed(3) + ' ms a picture');
}

/* a foot step without a place once turned his whole body into nothing, for good, when he turned while attacking */
{
  const H = new Human(nodes, M);
  let face = 0;
  let whole = true;
  for (let i = 0; i < 360; i++) {
    const t = i / 60;
    const id = Math.floor(t / .9);
    face += 3 / 60;
    H.step(1 / 60, { x: 0, y: 0, z: 0, face, move: false, stance: 'batter', carry: 'strut', fight: true, attack: { id, wind: .25, every: .9, t: t - id * .9 } });
    whole = whole && H.P.hips.every(Number.isFinite);
  }
  ok('he can turn all the way round while attacking', whole);
}
