'use strict';
/* Beebo's basic attack with the real rules, no page: when it hits, what calls it off, how evenly the next one follows, and that nobody can pick him yet.
   The drawing side: the strike comes in the same step as the rules' hit, once. node test/beebo-attack.js say prints the times */
const { M, MAPS, ok } = require('./lib.js');
const say = process.argv[2] === 'say';
require('../public/gimbal.js');
const Human = require('../public/human.js');
const nodes = require('./glb.js')(__dirname + '/../public/assets/beebo.glb');
const MOVES = JSON.parse(require('fs').readFileSync(__dirname + '/../public/moves/beebo.json'));

const Y = 2130;
const T = M.TICK;
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

function make({ as = .75, wind = .18, far, key = 'beebo', foe = 'eon' } = {}) {
  const w = M.World(MAPS.city);
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, key);
  const id = 'CHAMPS.' + key + '.';
  if (key === 'beebo') {
    w.set(id + 'as', as);
    w.set(id + 'wind', wind);
  }
  const d = w.hack.dummy(0, Y, foe);
  d.max = d.hp = 1e6;
  const edge = w.reach(u) + u.r + d.r;
  u.x = u.px = d.x - (far ?? edge - 5);
  u.y = u.py = d.y;
  w.tick();

  const ev = [];
  let n = 0;
  const go = (k = 1) => {
    for (let i = 0; i < k; i++) {
      w.tick();
      n++;
      for (const e of w.events) if (e.u === u || e.t === d) ev.push({ k: e.k, n, hp: d.hp });
    }
  };
  return {
    w,
    u,
    d,
    edge,
    ev,
    go,
    get n() {
      return n;
    },
    hits: () => ev.filter(e => e.k === 'swing').length,
    attack() {
      w.send('me', { k: 'attack', id: d.id });
    },
    move(x, y) {
      w.send('me', { k: 'move', x: x ?? u.x - 400, y: y ?? Y });
    },
    lost: () => 1e6 - d.hp
  };
}

/* the hit, for each wind up */
for (const [wind, ms] of [[.15, 200], [.18, 240], [.21, 280]]) {
  const t = make({ wind });
  t.attack();
  t.go(40);
  const a = t.ev.find(e => e.k === 'wind');
  const h = t.ev.find(e => e.k === 'swing');
  const got = (h.n - a.n) * T * 1000;
  ok(
    `wind up of ${ms} ms lands on the first step after it`,
    got >= ms - .1 && got < ms + 1000 * T + .1,
    got.toFixed(1) + ' ms'
  );
}
/* ten in a row are exactly as far apart as his attack speed says */
for (const as of [.75, 1.5, 2.5]) {
  const t = make({ as });
  t.attack();
  t.go(Math.ceil((11 / as) * 60));
  const a = t.ev
    .filter(e => e.k === 'wind')
    .slice(0, 10)
    .map(e => e.n);
  const h = t.ev
    .filter(e => e.k === 'swing')
    .slice(0, 10)
    .map(e => e.n);
  const each = 60 / as;
  const off = Math.max(...a.map((n, i) => Math.abs(n - a[0] - i * each)));
  const offH = Math.max(...h.map((n, i) => Math.abs(n - h[0] - i * each)));
  if (say) {
    console.log(
      as,
      'starts',
      a.map(n => ((n - a[0]) * T * 1000).toFixed(0)).join(' '),
      '| hits',
      h.map(n => ((n - a[0]) * T * 1000).toFixed(0)).join(' ')
    );
  }

  ok(
    `ten attacks at ${as} a second never drift`,
    a.length === 10 && h.length === 10 && off <= 1.01 && offH <= 1.01,
    'at most ' + (Math.max(off, offH) * T * 1000).toFixed(1) + ' ms off'
  );
}
/* calling it off: one step before the hit nothing happens, one step after it he walks at once and the hit counts once */
{
  const probe = make();
  probe.attack();
  probe.go(40);
  const at = probe.ev.find(e => e.k === 'swing').n;

  {
    const t = make();
    t.attack();
    t.go(at - 1);
    t.move();
    t.go(60);
    ok(
      'moving one step before the hit: no hit, no damage',
      t.hits() === 0 && t.lost() === 0 && t.ev.some(e => e.k === 'cancel')
    );
  }

  {
    const t = make();
    t.attack();
    t.go(at);
    const x = t.u.x;
    const nums = () => t.ev.filter(e => e.k === 'num').length;
    t.move();
    t.go(1);
    const first = x - t.u.x;
    t.go(9);
    ok(
      'moving one step after it: he walks at once, one hit',
      first > 3 && t.hits() === 1 && nums() === 1 && t.lost() > 0,
      first.toFixed(1) + ' units in the first step'
    );
    const a = t.ev.find(e => e.k === 'wind').n;
    t.attack();
    t.go(120);
    const b = t.ev.filter(e => e.k === 'wind')[1].n;
    ok(
      'and the next attack is not early',
      (b - a) * T >= 1 / .75 - T - 1e-6,
      ((b - a) * T * 1000).toFixed(0) + ' ms after the first'
    );
  }

  {
    const t = make();
    t.attack();
    t.go(5);
    t.u.stun = .5;
    t.go(3);
    ok('a stun ends the wind up', !t.u.wind && t.hits() === 0);
  }

  {
    const t = make();
    t.attack();
    t.go(5);
    t.d.dead = true;
    t.go(1);
    const off = !t.u.wind;
    /* the dummy comes back by itself, so a new swing may start after this */
    t.go(at - 6);
    ok('the target dies first: no hit', off && t.hits() === 0);
  }

  {
    const t = make();
    const d2 = t.w.hack.dummy(t.u.x - 60, Y, 'eon');
    t.attack();
    t.go(5);
    t.w.send('me', { k: 'attack', id: d2.id });
    t.go(40);
    ok('another target in the wind up: only one of the two is hit', t.ev.filter(e => e.k === 'swing').length <= 1);
  }

  {
    const t = make();
    t.attack();
    t.go(5);
    t.w.send('me', { k: 'q', x: 0, y: Y });
    t.go(at);
    ok('an ability he does not have yet does not break his swing', t.hits() === 1 && t.ev.some(e => e.k === 'no'));
  }

  {
    const t = make({ far: 900 });
    t.attack();
    t.go(200);
    const h = t.ev.find(e => e.k === 'swing');
    ok(
      'running in: he attacks from the edge of his reach',
      h && Math.hypot(t.u.x - t.d.x, t.u.y - t.d.y) <= t.edge + 1
    );
  }
}
/* what you see is one with the rules: driven the way world.js does it */
const { add, mul, sub, len, dot } = Human.math;
for (const [as, wind] of [[.75, .15], [.75, .18], [.75, .21], [1.5, .18], [2.5, .18]]) {
  for (const how of ['near', 'normal', 'edge']) {
    const t0 = make({ as, wind });
    const far = { near: 80, normal: 130, edge: t0.edge - 1 }[how];
    const t = make({ as, wind, far });
    const H = new Human(nodes, MOVES);
    let id = 0;
    let was = null;
    let eff = 0;
    let seen = 0;
    let strikes = 0;
    let worst = 0;
    let wrong = 0;
    let face = -Math.PI / 2;

    const step = () => {
      const W = t.u.wind;
      if (W && W !== was) {
        id++;
        eff = W.t + Math.ceil((W.d - W.t) / T - 1e-6) * T;
      }
      was = W;
      const n = t.hits();
      if (n > seen) {
        seen = n;
        H.landed();
      }
      H.step(T, {
        x: t.u.x,
        y: t.u.y,
        z: 0,
        face,
        move: !!t.u.moving,
        wait: 1,
        fight: t.u.atk > 0,
        attack: W ? { id, wind: eff, every: 1 / as, t: W.t, dist: far } : null
      });
      if (H.contact) {
        strikes++;
        if (strikes !== seen) wrong++;
        const b = H.bat;
        const p = H.at('barrel').p;
        const c = [t.d.x, t.d.y, p[2]];
        /* how far the red stripe is from the near side of a body 20 wide */
        const over = t.d.x - t.u.x - 20 - (p[0] - t.u.x) - 7;
        worst = Math.max(worst, over, Math.abs(p[1] - t.u.y) - 40);
      }
    };

    for (let i = 0; i < 30; i++) step();
    t.attack();
    for (let i = 0; i < 60 * 3.2; i++) {
      t.go(1);
      step();
    }

    ok(
      `drawn at ${as} a second, ${Math.round((wind / as) * 1000)} ms, ${how}: each strike in the step of its hit, stripe on the body`,
      strikes === seen && seen >= 2 && !wrong && worst < 8,
      strikes + ' of ' + seen,
      'stripe short by ' + worst.toFixed(1)
    );
  }
}
ok('nobody can pick him yet', !M.ROSTER.includes('beebo') && !!M.CHAMPS.beebo.dev);
ok('everybody else can still be picked', M.ROSTER.length === 11, M.ROSTER.join(' '));
