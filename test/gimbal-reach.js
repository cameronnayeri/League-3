// Gimbal's longer reach: what earns it, what never does, whom it holds for, and when it ends. Played on the server's
// clock, for all three ways it can work (pReach)
const { M, MAPS, ok } = require('./lib.js');
const T = 1 / 60;
const RAD = Math.PI / 180;
/* an open place in the testing arena: nothing in the way 640 units round it */
const probe = M.World(MAPS.arena);
const free = (x, y) => probe.nav.walkable(x, y);
let O = null;
for (let x = -2600; x < 2600 && !O; x += 40) {
  for (let y = -2200; y < 2400 && !O; y += 40) {
    let good = true;
    for (let a = 0; a < 16 && good; a++) {
      for (let r = 0; r <= 640 && good; r += 40) {
        good = free(x + Math.cos((a * Math.PI) / 8) * r, y + Math.sin((a * Math.PI) / 8) * r);
      }
    }
    if (good) O = { x, y };
  }
}

ok('there is an open place to test in', !!O, O && [O.x, O.y].join(' '));

function mk(mode = 2, at = [[400, 0]], set = {}) {
  const w = M.World(MAPS.arena);
  const u = w.join('me', 0, 'gimbal');
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  w.set('CHAMPS.gimbal.kit.pReach', mode);
  for (const k in set) w.set('CHAMPS.gimbal.kit.' + k, set[k]);

  for (let i = 1; i < 18; i++) w.hack.level(u);
  for (let i = 0; i < 40; i++) {
    for (const k of ['r', 'q', 'w', 'e']) {
      if (w.canRank(u, k)) {
        w.send('me', { k: 'rank', a: k });
        w.tick();
      }
    }
  }

  u.x = u.px = O.x;
  u.y = u.py = O.y;
  const ds = at.map(([dx, dy]) => {
    const d = w.hack.dummy(O.x + dx, O.y + dy, 'clobber');
    d.x = d.px = O.x + dx;
    d.y = d.py = O.y + dy;
    d.post = null;
    d.max = d.hp = 9e5;
    d.armor = 0;
    return d;
  });

  const t = {
    w,
    u,
    ds,
    d: ds[0],
    ev: [],
    n: 0,
    go(s, each) {
      for (let i = 0; i < Math.round(s * 60); i++) {
        if (each) each(i);
        w.tick();
        t.n++;
        for (const e of w.events) t.ev.push({ ...e });
      }
    },
    s: c => w.send('me', c),
    hit: (d = t.d) => w.send('me', { k: 'attack', id: d.id }),
    to: (x, y) => w.send('me', { k: 'move', x: O.x + x, y: O.y + y }),
    shots: () => t.ev.filter(e => e.k === 'show' && e.s === 'gimbalshot'),
    gap: (d = t.d) => Math.hypot(d.x - u.x, d.y - u.y) - d.r - u.r,
    shoot(d = t.d) {
      const c = t.shots().length;
      t.hit(d);
      for (let i = 0; i < 90 && t.shots().length === c; i++) t.go(T);
      return t.shots().length > c;
    }
  };
  t.go(.05);
  w.bare[0] = true;
  return t;
}

const near = (a, b, e = 3) => Math.abs(a - b) <= e;
const B = 112; // B: both bodies

/* his range starts at his head: how far it reaches past his body, and how far it shoots from there */
{
  const t = mk(2);
  const K = M.CHAMPS.gimbal.kit;
  ok('his range is his head and its shot: 185 + 365', K.pHead === 185 && K.pShot === 365 && t.u.range === 550 && M.CHAMPS.gimbal.range === K.pHead + K.pShot, t.u.range);
  t.w.set('CHAMPS.gimbal.kit.pHead', 200);
  t.go(T);
  ok('the slider for his head moves it', t.u.range === 565);
  t.w.set('CHAMPS.gimbal.kit.pHead', null);
  t.w.set('CHAMPS.gimbal.kit.pShot', 300);
  t.go(T);
  ok('and so does the one for the shot', t.u.range === 485 && t.w.rangeTo(t.u, t.d) === 485);
  ok('no third slider for the same thing, and everybody else has theirs', !M.TUNE.has('CHAMPS.gimbal.range') && Object.keys(M.CHAMPS).every(k => k === 'gimbal' || M.TUNE.has(`CHAMPS.${k}.range`)));
}

/* the first shot */
{
  const t = mk(2, [[550 + B - 5, 0]]);
  const x = t.u.x;
  t.hit();
  t.go(.4);
  ok(
    'the first shot inside 550 goes off where he stands',
    t.shots().length === 1 && t.u.x === x && t.u.lk === t.d && t.u.ext === 0
  );
}

{
  const t = mk(2, [[550 + B + 60, 0]]);
  t.hit();
  t.go(.15);
  ok('the first shot from further out: he has to drive in', t.shots().length === 0 && t.u.x > O.x && !t.u.lk);
  t.go(.6);
  ok(
    'and shoots once he is in his usual range',
    t.shots().length >= 1 && t.gap() > 540 && t.gap() <= 550.1,
    t.gap().toFixed(1)
  );
}
/* only his own driving */
{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.s({ k: 'stop' });
  t.go(.3, () => {
    t.d.x += 3;
  });
  ok('he stands, they walk away: nothing earned', t.u.ext === 0 && t.w.rangeTo(t.u, t.d) <= 552, t.u.ext);
  t.go(1);
  ok('and the lock runs out', !t.u.lk && t.u.lkG === 0);
}

{
  const t = mk(2, [[400 + B, 0]]);
  t.shoot();
  t.s({ k: 'stop' });
  t.go(1, i => {
    t.d.x += Math.sin(i / 4) * 9;
    t.d.y += Math.cos(i / 5) * 9;
  });
  ok('they dance about while he stands: nothing earned', t.u.ext === 0);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  const x = t.u.x;
  t.to(-60, 0);
  t.go(1);
  ok('straight back: every unit counts', near(t.u.ext, x - t.u.x, .6) && near(t.u.ext, 60, 1), t.u.ext.toFixed(1));
  t.to(-150, 0);
  t.go(1);
  ok('never more than 150', t.u.ext === 150, t.u.ext);
}

{
  const go = deg => {
    const t = mk(2, [[430 + B, 0]]);
    t.shoot();
    const a = Math.PI - deg * RAD;
    t.to(Math.cos(a) * 400, Math.sin(a) * 400);
    t.go(.15);
    t.s({ k: 'stop' });
    t.go(T * 2);
    return t.u.ext / Math.hypot(t.u.x - O.x, t.u.y - O.y);
  };

  const [a, b, c, d] = [0, 45, 60, 90].map(go);
  const all = [];
  for (let q = 40; q <= 80; q += 2) all.push(go(q));
  ok(
    'slantwise it earns its share',
    near(a, 1, .03) && near(b, .707, .05) && c > .3 && c < .5,
    [a, b, c].map(v => v.toFixed(2)).join(' ')
  );
  ok(
    'and it fades with the angle, with no step anywhere',
    all.every((v, i) => !i || (v <= all[i - 1] + .01 && all[i - 1] - v < .09)),
    all.map(v => v.toFixed(2)).join(' ')
  );
  ok('straight to the side it earns next to nothing', d < .1, d.toFixed(3));
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.8);
  const e = t.u.ext;
  t.to(-40, 0);
  t.go(.8);
  ok(
    'driving toward them takes it back again, just as much',
    near(e, 100, 1) && near(t.u.ext, 40, 1),
    e.toFixed(1),
    t.u.ext.toFixed(1)
  );
  t.to(60, 0);
  t.go(1);
  ok('never below nothing', t.u.ext === 0);
}
/* tricks */
{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  let top = 0;
  for (let i = 0; i < 40; i++) {
    t.to(i % 2 ? 0 : -14, 0);
    t.go(.05);
    top = Math.max(top, t.u.ext);
  }
  t.to(0, 0);
  t.go(.3);
  ok(
    'quick wiggling back and forth earns nothing over all',
    top < 20 && t.u.ext < 1,
    top.toFixed(1),
    t.u.ext.toFixed(2)
  );
}

{
  const t = mk(2, [[300, 0]]);
  t.shoot();
  let top = 0;
  const r = 300;
  for (let i = 0; i < 120; i++) {
    const a = Math.PI + i * .06;
    t.to(300 + Math.cos(a) * r, Math.sin(a) * r);
    t.go(T * 3);
    top = Math.max(top, t.u.ext);
  }
  ok('driving round them in a circle earns nothing', top < 6, top.toFixed(1));
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-90, 0);
  t.go(.7);
  const e = t.u.ext;
  for (let i = 0; i < 4; i++) t.shoot();
  ok(
    'shooting the same one again and again keeps it, and adds nothing',
    near(e, 90, 1) && t.u.ext === e && t.u.lk === t.d
  );
}

{
  const t = mk(2, [[475 + B, 0]]);
  t.shoot();
  t.s({ k: 'stop' });
  t.go(T);
  t.u.knock = { dx: -1, dy: 0, left: 120 };
  t.go(.5);
  ok('being thrown back earns nothing', t.u.ext === 0 && t.gap() > 585, t.u.ext, t.gap().toFixed(0));
  const v = mk(2, [[300 + B, 0]]);
  v.shoot();
  v.to(-100, 0);
  v.go(.8);
  const e = v.u.ext;
  v.s({ k: 'stop' });
  v.go(T);
  v.u.knock = { dx: 1, dy: 0, left: 60 };
  v.go(.4);
  ok('being thrown toward them costs it', near(e, 100, 1) && near(v.u.ext, 40, 2), v.u.ext.toFixed(1));

  const b = mk(2, [[400 + B, 0]]);
  b.shoot();
  b.s({ k: 'stop' });
  b.s({ k: 'd', x: O.x - 400, y: O.y });
  b.go(.05);
  ok('blinking away earns nothing', b.u.x < O.x - 200 && b.u.ext === 0, b.u.ext);
  b.go(1);
  ok('and the lock is gone', !b.u.lk);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  let top = 0;
  for (let i = 0; i < 30; i++) {
    const s = i % 2 ? -1 : 1;
    t.to(0, 120 * s);
    t.go(.3, () => {
      t.d.y = O.y - (t.u.y - O.y);
    });
    top = Math.max(top, t.u.ext);
  }
  ok('both dancing from side to side earns next to nothing', top < 12, top.toFixed(1));
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.to(-60, 0);
  t.go(.5);
  const e = t.u.ext;
  t.d.x += 55;
  const c = t.shots().length;
  t.hit();
  t.go(1);
  const cost = e - t.u.ext;
  ok(
    'they are 20 out of reach: closing that costs about 20, not everything',
    t.shots().length > c && cost > 5 && cost < 26, // the faster he drives, the more (12.6 with the speed the fountain used to give)
    cost.toFixed(1)
  );
  t.s({ k: 'stop' });
  const x = t.u.x;
  t.to(-60, 0);
  t.go(.6);
  ok(
    'and driving the same way back gives no more than they moved away',
    t.u.ext <= e + 20 && t.u.ext > e - 20,
    e.toFixed(1),
    t.u.ext.toFixed(1)
  );
}

{
  const t = mk(3, [[60, 0], [760, 0]]);
  t.shoot();
  t.to(160, 0);
  t.go(.8);
  ok(
    'cone: driving through somebody toward the next one earns nothing there',
    t.w.rangeTo(t.u, t.ds[1]) < 555,
    t.w.rangeTo(t.u, t.ds[1]).toFixed(0)
  );
}

for (const [name, s] of [['a moment', .5], ['a long while', 2]]) {
  const t = mk(2, [[550 + B - 20, 0]]);
  t.shoot();
  t.hit();
  t.go(s, () => {
    t.d.x += 6.5;
  });
  t.s({ k: 'stop' });
  t.d.x = t.u.x + 400 + B;
  t.go(.05);
  t.shoot();
  const e = t.u.ext;
  const x = t.u.x;
  t.to(t.u.x - O.x - 60, 0);
  t.go(.4);
  ok(
    `after chasing somebody for ${name} the way back counts, at most 25 of it is owed`,
    t.u.ext - e >= x - t.u.x - 26 && t.u.ext - e <= x - t.u.x + 1 && x - t.u.x > 55,
    (t.u.ext - e).toFixed(1)
  );
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.s({ k: 'stop' });
  t.go(T);
  t.d.x += 40;
  const x = t.u.x;
  t.to(-60, 0);
  t.go(.3);
  ok(
    'they are 5 out of reach as he turns: the way back counts all the same',
    near(t.u.ext, x - t.u.x, 1) && t.u.ext > 50,
    t.u.ext.toFixed(1)
  );
}

{
  const t = mk(2, [[515 + B, 0]], {});
  t.shoot();
  t.to(-60, 0);
  t.go(.4);
  t.shoot();
  t.d.x = t.u.x + 550 + t.u.ext + t.u.r + t.d.r + 12;
  t.go(T);
  const x = t.u.x;
  const r = 1 / t.w.rate(t.u);
  t.hit();
  t.go(.25);
  const still = t.u.x === x;
  const c = t.shots().length;
  t.go(.3);
  const kept = t.u.lkG > .7;
  t.go(r - .4);
  ok(
    'a little out of reach while the next shot loads: he waits, then steps in and shoots',
    still && t.u.x > x && t.u.x - x < 40 && t.shots().length > c,
    (t.u.x - x).toFixed(1)
  );
  ok('and he does not wait so long that the lock runs out', kept);
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.d.x = t.u.x + 550 + t.u.ext + t.u.r + t.d.r + 12;
  t.hit();
  const x = t.u.x;
  t.go(.1, () => {
    t.d.x += 5;
  });
  ok(
    'the same with somebody who runs: he goes after them at once',
    t.u.atk > 0 && t.u.x - x > 15,
    (t.u.x - x).toFixed(1)
  );
}
/* shooting from further out */
{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.to(-140, 0);
  t.go(.55);
  const g = t.gap();
  const x = t.u.x;
  const was = t.shots().length;
  t.hit();
  t.go(1);
  ok(
    'he keeps shooting them from out there without driving in',
    g > 635 && g <= 700.1 && t.shots().length > was && t.u.x === x,
    g.toFixed(1)
  );
}

{
  const t = mk(2, [[535 + B, 0]]);
  t.shoot();
  let far = 0,
    stood = true;
  for (let i = 0; i < 6; i++) {
    t.to(-600, 0);
    t.go(.07);
    const x = t.u.x;
    if (t.gap() > 699) break;
    if (!t.shoot()) break;
    stood = stood && x - t.u.x > -.01;
    far = Math.max(far, t.gap());
  }
  ok('kiting: shoot, drive, shoot, never pulled back in', stood && far > 615, far.toFixed(0));
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.to(-600, 0);
  while (t.gap() < 712) t.go(T);
  t.s({ k: 'stop' });
  t.go(T);
  const e = t.u.ext;
  const g = t.gap();
  t.hit();
  const c = t.shots().length;
  t.go(1);
  ok(
    'a few units too far: driving that bit back does not use the reach up',
    e === 150 && t.shots().length > c && t.gap() > 694 && t.u.ext > 143,
    g.toFixed(0),
    t.gap().toFixed(0),
    t.u.ext.toFixed(1)
  );
}

{
  const t = mk(2, [[535 + B, 0]]);
  t.shoot();
  t.to(-160, 0);
  t.go(.6);
  t.s({ k: 'stop' });
  const x = t.u.x;
  t.go(.1, () => {
    t.d.x += 8;
  });
  const e = t.u.ext;
  t.hit();
  t.go(.5);
  ok(
    'they walked out of it by themselves: following costs reach',
    e === 150 && t.u.x > x && t.u.ext < e - 20,
    t.u.ext.toFixed(0)
  );
}
/* the lock */
{
  const t = mk(2, [
    [515 + B, 0],
    [0, 515 + B]
  ]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  const e = t.u.ext;
  const [a, b] = t.ds;
  ok(
    'two just as far away: the reach is only for the one he shot',
    e > 90 && t.w.rangeTo(t.u, a) > 640 && t.w.rangeTo(t.u, b) === 550
  );
  t.d = b;
  t.shoot(b);
  ok('another target starts from nothing', t.u.lk === b && t.u.ext === 0);
  ok('and the first is back to the usual', t.w.rangeTo(t.u, a) === 550);
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.to(-160, 0);
  t.go(.6);
  t.s({ k: 'stop' });
  t.d.x += 200;
  t.go(.6);
  const on = t.u.lk === t.d;
  const r = t.w.rangeTo(t.u, t.d);
  t.go(.3);
  ok(
    'out of reach: the lock holds 0.75 s more, and that gives no reach',
    on && r <= 702.02 && !t.u.lk && t.u.ext === 0,
    r
  );
  t.d.x -= 330;
  t.shoot();
  ok('shot again: a new lock from nothing', t.u.lk === t.d && t.u.ext === 0);
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  t.to(-160, 0);
  t.go(.6);
  t.s({ k: 'stop' });
  t.d.x += 200;
  t.go(.5);
  t.d.x -= 200;
  t.go(.5);
  ok('back within the 0.75 s: the lock goes on with what he had', t.u.lk === t.d && t.u.ext === 150);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  t.go(.1);
  t.d.hp = 1;
  t.shoot();
  t.go(.4);
  ok('their death ends it at once', t.d.dead && !t.u.lk && t.u.ext === 0);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  const real = t.w.sees;
  let see = true;
  t.w.sees = (a, u) => (u === t.d ? see : real(a, u));
  see = false;
  const S = { ...t.u.lkS };
  t.d.x += 90;
  t.d.y += 90;
  t.to(-200, 0);
  t.go(.4);
  const e = t.u.ext;
  const same = t.u.lkS.x === S.x && t.u.lkS.y === S.y;
  ok(
    'out of sight: nothing more is earned, and nothing is known of where they went',
    near(e, 100, 1) && same && t.u.lk === t.d,
    e.toFixed(1)
  );
  t.go(.5);
  ok('and it runs out', !t.u.lk && t.u.ext === 0);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  t.d.inv = 5;
  t.go(.9);
  ok('untouchable for longer than that: the lock runs out', !t.u.lk);
}

{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  const e = t.u.ext;
  t.u.stun = 1.2;
  t.go(1);
  ok('stunned: it stays as it is while they are in reach', t.u.ext === e && t.u.lk === t.d);
  t.u.hp = 1;
  if (t.w.hack.hurt) {
    0;
  } else {
    0;
  }
}
/* structures never, minions yes */
{
  const t = mk(2);
  const b = t.w.units.find(q => q.kind === 'building' && q.team === 1);
  t.shoot();
  t.to(-100, 0);
  t.go(.5);
  ok('buildings are never hit from further out', t.w.rangeTo(t.u, b) === 550 && t.u.ext > 50);
  const K = M.MINION.melee;
  const m = t.w.unit({
    kind: 'minion',
    type: 'melee',
    k: K,
    team: 1,
    x: t.u.x + 400,
    y: t.u.y,
    r: K.r,
    max: 9e5,
    ad: 0,
    range: K.range,
    lane: 0,
    pts: [{ x: 0, y: 0 }, { x: 0, y: 0 }],
    i: 1,
    side: 0
  });
  m.hp = 9e5;
  m.dead = false;
  m.stun = 9;
  t.go(T);
  t.shoot(m);
  ok('minions can be locked onto too', t.u.lk === m && t.u.ext === 0);
}
/* with the rest of his kit */
{
  const t = mk(2, [[300 + B, 0]]);
  t.shoot();
  t.to(-100, 0);
  t.go(.6);
  const e = t.u.ext;
  const k = { ...t.u.def.kit };
  t.s({ k: 'q' });
  t.shoot();
  ok(
    'Q right after a shot: it goes off, and the reach stays',
    t.shots().at(-1).emp === 1 && t.u.ext === e && t.u.lk === t.d
  );
  t.s({ k: 'w', x: t.d.x, y: t.d.y });
  t.go(.8);
  const w = t.w.zones.find(z => z.k === 'gimbaltar');
  ok(
    'W is no longer than usual, and the lock lives through it',
    w && w.len === k.wLen && t.u.lk === t.d && t.u.ext === e,
    w && w.len
  );

  t.s({ k: 'r', x: t.d.x, y: t.d.y });
  t.go(.1);
  ok('R changes nothing about it', t.u.ext === e && t.u.sen > 0);
  const c = t.shots().length;
  t.to(-160, 0);
  t.go(.3);
  t.shoot();
  const L = t.shots().at(-1);
  ok(
    'lasers hold the lock too, and reach as far as ever',
    L.mode === 'laser' && L.n === 850 && t.u.lk === t.d && t.u.ext === 150 && t.shots().length > c,
    L.n
  );
  t.u.sen = .02;
  t.go(.1);
  ok('nor does its end', t.u.ext === 150 && t.u.lk === t.d);

  const v = mk(2, [[495 + B, 0]]);
  v.shoot();
  v.to(-120, 0);
  v.go(.5);
  v.s({ k: 'e', x: v.d.x, y: v.d.y, a: 0, s: 1 });
  v.go(.6);
  ok('E does not reach further', !v.ev.some(e => e.s === 'gimbalehit') && v.u.lk === v.d);
}

{
  const t = mk(2, [[300, 0], [430, 0]]);
  t.s({ k: 'r', x: 0, y: 0 });
  t.go(.1);
  t.shoot();
  ok('a laser that goes through others only locks onto the one he aimed at', t.u.lk === t.ds[0]);
}

{
  const t = mk(2, [
    [515 + B, 0],
    [-680, 470]
  ]);
  t.shoot();
  t.to(-140, 0);
  t.go(.55);
  const x = t.u.x;
  t.s({ k: 'amove', x: O.x - 680, y: O.y + 470 });
  const c = t.shots().length;
  t.go(1);
  ok(
    'attack and move: rather the one he can still hit than one he has to drive to',
    t.shots().length > c && t.u.x === x && t.u.lk === t.d
  );
}

{
  const t = mk(2, [
    [515 + B, 0],
    [550 + B + 150, 120]
  ]);
  t.s({ k: 'amove', x: t.ds[1].x, y: t.ds[1].y });
  const x = t.u.x;
  t.go(.5);
  ok(
    'attack and move past somebody in reach: shoots them, does not drive to the one further out',
    t.shots().length > 0 && t.u.x === x && t.u.lk === t.d
  );
}

{
  const t = mk(2, [[515 + B, 0]]);
  t.shoot();
  const x0 = t.u.x;
  let top = 0,
    i = 0,
    was = -1;
  t.go(2.5, () => {
    const a = Math.floor(i++ / 6) % 2;
    if (a !== was) t.to(t.u.x - O.x + (a ? 600 : -600), 0);
    was = a;
    t.d.x += 1;
    top = Math.max(top, t.u.ext - Math.max(0, x0 - t.u.x));
  });
  ok('clicking back and in ten times a second while they walk off gains next to nothing', top < 45, top.toFixed(0));
}

{
  const t = mk(2, [
    [515 + B, 0],
    [300, 200]
  ]);
  t.shoot();
  t.to(-200, 0);
  t.go(.4);
  const e = t.u.ext;
  t.d.x = t.u.x + 550 + e + t.u.r + t.d.r + 20;
  t.s({ k: 'amove', x: t.d.x, y: t.d.y });
  t.go(.3);
  ok(
    'attack and move right at the one he holds, a little too far: he keeps them',
    e > 100 && t.u.lk === t.d && t.u.ext > 80,
    t.u.ext.toFixed(0)
  );
}
/* off */
{
  const run = mode => {
    const t = mk(mode, [[515 + B, 0]]);
    t.shoot();
    t.to(-140, 0);
    t.go(.55);
    t.hit();
    t.go(.4);
    return t;
  };

  const t = run(1);
  ok(
    'switched off: 550 for everyone, no lock, and he drives in as before',
    t.w.rangeTo(t.u, t.d) === 550 && !t.u.lk && !t.u.ext && t.gap() < 555,
    t.gap().toFixed(0)
  );
  const v = mk(2, [[300 + B, 0]]);
  v.shoot();
  v.to(-100, 0);
  v.go(.6);
  v.w.set('CHAMPS.gimbal.kit.pReach', 1);
  v.go(T);
  ok('switching it off in the middle ends it', !v.u.lk && v.u.ext === 0 && v.w.rangeTo(v.u, v.d) === 550);
}

{
  let worst = 0;
  for (const key of Object.keys(M.CHAMPS)) {
    if (key === 'gimbal' || key === 'crow') continue; // her Parting shot reaches further too, test/crow-long.js checks it
    const w = M.World(MAPS.arena);
    const u = w.join('a', 0, key);
    const d = w.join('b', 1, 'clobber');
    worst = Math.max(worst, Math.abs(w.rangeTo(u, d) - u.range));
  }
  ok('nobody else changes', worst === 0);
}
/* the cone */
{
  const deg = (a, r) => [Math.cos(a * RAD) * r, Math.sin(a * RAD) * r];
  const t = mk(3, [[515 + B, 0], deg(18, 500), deg(80, 515 + B)]);
  t.shoot();
  t.to(-90, 0);
  t.go(.5);
  const R = t.ds.map(d => t.w.rangeTo(t.u, d));
  ok(
    'cone: also for the one beside the target, not for the one at the side',
    R[0] > 630 && R[1] > 630 && R[2] === 550,
    R.map(v => v.toFixed(0)).join(' ')
  );
  const e = t.u.ext;
  const a0 = t.u.lkA;
  t.shoot(t.ds[1]);
  ok(
    'cone: on to the next one inside it, the reach stays and the arm does not jump over',
    t.u.lk === t.ds[1] && t.u.ext === e && Math.abs(t.u.lkA - a0) < .06,
    (t.u.lkA - a0).toFixed(3)
  );
  t.go(.1);
  const w1 = Math.abs(t.u.lkA - a0);
  ok('cone: it turns there at its own pace', w1 > .05 && w1 < 90 * RAD * .16, w1.toFixed(3));

  t.d = t.ds[2];
  t.shoot(t.ds[2]);
  ok('cone: somebody outside it starts from nothing', t.u.lk === t.ds[2] && t.u.ext === 0);
}

{
  const t = mk(3, [[350, 0], [470, 60]]);
  t.shoot();
  t.to(-90, 0);
  t.go(.5);
  t.d.hp = 1;
  t.shoot();
  while (!t.d.dead) t.go(T);
  const e = t.u.ext;
  t.go(.2);
  ok(
    'cone: after a kill the reach waits for the next one',
    t.u.ext === e && e > 80 && t.w.rangeTo(t.u, t.ds[1]) > 630,
    e.toFixed(0)
  );
  t.go(.8);
  ok('cone: but not for long', t.u.ext === 0 && !(t.u.lkG > 0));
}

{
  const t = mk(3, [[300, 0]]);
  t.shoot();
  t.to(-125, 0);
  t.go(.6);
  const b = t.w.units.find(q => q.kind === 'building');
  ok('cone: never for buildings', t.w.rangeTo(t.u, b) === 550);
}
/* the same every time */
{
  const run = () => {
    const t = mk(2, [[515 + B, 0]]);
    const o = [];
    t.shoot();
    for (let i = 0; i < 5; i++) {
      t.to(-600, i % 2 ? 90 : -90);
      t.go(.1);
      o.push(t.u.ext);
      t.shoot();
    }
    return o.join();
  };

  ok('the same moves give the same reach', run() === run());
}
