// Gimbal's lock-on (public/lock.js): drawing only. Acquire, track, fire, subdued, release, switch, death and sight lost
require('../public/lock.js');
const SL = globalThis.GimbalLock;

let bad = 0;
const ok = (c, m) => {
  console.log((c ? 'ok   ' : 'FAIL ') + m);
  if (!c) bad++;
};

const pos = u => [u.x, u.y];
const dt = 1 / 60;
const me = { key: 'gimbal', team: 0, x: 0, y: 0, dead: false, order: null };
const A = { id: 1, team: 1, x: 500, y: 0, r: 40 };
const B = { id: 2, team: 1, x: 520, y: 110, r: 40 };
let units = [me, A, B];
let sv = { target: null, fired: null, rig: { muzzle: [40, 0, 120] } };
let now = 0;

const run = (s, f) => {
  for (let i = 0; i < Math.round(s / dt); i++) {
    now += dt;
    if (f) f(i);
    SL.update(dt, me, units, sv, pos);
  }
};

const st = () => SL.state();

const fresh = () => {
  SL.reset();
  me.order = null;
  sv.target = null;
  sv.fired = null;
  units = [me, A, B];
  A.dead = B.dead = false;
  A.x = 500;
};

fresh();
me.order = { k: 'attack', t: A };
sv.target = A;
run(dt);
const k1 = st().lock.k;
run(.1 - dt);

ok(k1 > 0 && k1 < .3 && st().lock.k === 1, `it converges in 0.1 s (after one picture ${k1.toFixed(2)})`);
ok(SL.hides(me) && !SL.hides({ key: 'eon' }), 'the reticle replaces the red ring, only for Gimbal');

{
  let most = 0;
  run(2, i => {
    if (i % 24 === 0) sv.fired = { t: now };
    most = Math.max(most, st().lock.p);
  });
  ok(most === 1 && st().lock.p <= 1, 'firing at 2.5 a second: each shot pulses to 1, never more');
}

{
  sv.fired = { t: now };
  run(dt);
  const p0 = st().lock.p;
  run(.1);
  ok(p0 > .7 && st().lock.p === 0, `a pulse is gone in under 0.1 s (${p0.toFixed(2)} then 0)`);
}

{
  me.order = { k: 'move', x: -300, y: 0 };
  run(.2);
  const l = st().lock;
  ok(
    l && l.u === A && l.k === 1 && l.sub > .9,
    'told to move while the head still aims: the same lock, subdued, not restarted'
  );

  me.order = { k: 'attack', t: A };
  run(.2);
  ok(st().lock.sub < .05 && st().lock.k === 1, 'attacking again: full again, no new acquisition');
}
{
  me.order = { k: 'move', x: -900, y: 0 };
  sv.target = null;
  run(dt);
  const g = st().ghost;
  ok(
    !st().lock && g && g.u === A && Math.abs(g.d - SL.K.disengage) < 1e-9,
    `the head lets go: it opens and fades over ${SL.K.disengage} s, as long as the head keeps its aim`
  );

  run(.4);
  ok(!st().ghost, 'and then nothing is left');
}

fresh();
me.order = { k: 'attack', t: A };
run(.3);

{
  me.order = { k: 'attack', t: B };
  run(dt);
  const s = st();
  ok(
    s.lock.u === B && s.lock.k < .3 && s.ghost.u === A,
    'switching: the old one lets go and the new one is acquired at once'
  );

  for (let i = 0; i < 5; i++) {
    me.order = { k: 'attack', t: B };
    run(dt);
  }
  ok(st().lock.k > .4, 'the same order again and again does not restart it');

  me.order = { k: 'attack', t: A };
  run(dt);
  const back = st().lock.k;
  ok(back > .5, `back to the one it was just letting go: it carries on from ${back.toFixed(2)}, no restart`);
}

fresh();
me.order = { k: 'attack', t: A };
run(.3);

{
  units = [me, B];
  A.x = 900;
  run(dt);
  const s = st();
  ok(!s.lock && s.ghost && s.ghost.u === A && s.ghost.d === SL.K.release, 'out of sight: let go at once, quickly');
}

{
  fresh();
  me.order = { k: 'attack', t: A };
  run(.3);
  units = [me, B];
  run(dt);
  const { x, y } = st().ghost;
  A.x = 2000;
  run(dt);
  const g = st().ghost;
  ok(!st().lock && g.x === x && g.y === y && x < 2000, 'and it never follows where a hidden enemy goes');
}

fresh();
me.order = { k: 'attack', t: A };
run(.3);
A.dead = true;
run(dt);
ok(!st().lock && st().ghost, 'the target dies: let go at once');

fresh();
me.order = { k: 'attack', t: A };
run(.3);
me.dead = true;
run(dt);
ok(!st().lock && !st().ghost, 'Gimbal dies: everything goes');
me.dead = false;

fresh();
sv.target = { id: 9, team: 0, x: 10, y: 0, r: 30 };
units.push(sv.target);
run(.2);
ok(!st().lock, 'never on his own team');

{
  /* somebody else with a longer reach for one target: the reticle on them, and the arc where that reach ends */
  fresh();
  const her = { key: 'snorkel', team: 0, x: 0, y: 0, r: 58, range: 525, dead: false, order: null };
  const go = (s, far) => {
    for (let i = 0; i < Math.round(s / dt); i++) SL.update(dt, her, [her, A, B], null, pos, false, far);
  };
  A.x = 1200;
  go(.5, { t: A, ext: 690 });
  const a = st().arc;
  ok(a && st().lock.u === A && st().lock.s === 'far' && SL.hides(her, A) && !SL.hides(her, B) && Math.abs(a.r0 + a.e - (525 + 58 + 690)) < 2 && a.k === 1 && a.b > .95, 'Snorkel gets the ring on the one she netted, and the arc at the end of her long reach');
  A.x = 1500;
  go(.5, { t: A, ext: 690 });
  ok(st().arc.b < .6 && st().lock.s === 'out', 'fainter, and the ring opens, when they are out of it');
  go(.3, null);
  ok(!st().arc && !st().lock && !st().ghost, 'gone when the big attack is used or runs out');
}
console.log(bad ? `${bad} failed` : 'all good');

process.exit(bad ? 1 : 0);
