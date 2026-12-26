'use strict';
/* Coins and gold: how every coin in the game looks and flies. Drawing only, on the game's clock. Who gets how much is in engine.js.
   The moves are Cameron's picks from the page of coin references (2026-12-24):
     the coin       flat color, thick edge, dark line (Squad Busters), white for a moment as it turns to face you, one four pointed star at its highest point
     kill gold      a burst round the body, a short stop in the air, then home one after another. The number goes up with each
     last hit       the same with one coin
     dragon, baron  a fountain (Diablo): up out of the body, down in a circle, bouncing, and they lie there before they come home
     catch coin     hops on its edge when it lands, lower each time (Squad Busters)
     a win          big see-through coins turning slowly (the opening of The Guild Receptionist)
     loot(x, y, u, got, kind)   kind: 'kill', 'camp', 'last' or 'boss'. got(k, last) runs for each coin that gets there, k is the share of the gold so far
     coinLanded(c, u)           a catch coin came down. u is who caught it, or null when nobody did
     coinRain()                 the big slow ones
     coining(o, items)          once a picture, called from world.js
   The sliders are the groups that start with Coins, in Effects */
(window.Effects ||= {}).coins = env => {
  const { R, clamp, fx, set, RAD } = env;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);

  fx('Coins: the coin', [
    ['co.size', 'Size', .78, .3, 2, .02, ' x'],
    ['co.thick', 'Thickness', 15, 4, 40, 1, ' units'],
    ['co.rim', 'Width of the edge', 6, 0, 14, 1, ' units'],
    ['co.lean', 'Leans back to face you', 42, 0, 56, 1, ' degrees'],
    ['co.spin', 'Turns a second', 1.9, 0, 6, .1, ''],
    ['co.white', 'White when it faces you (seconds)', .07, 0, .3, .01, ' s'],
    ['co.star', 'Star at the top (0 is off)', 1, 0, 3, .05, ' x'],
    ['co.starT', 'Star stays', .22, .05, .8, .01, ' s'],
    ['co.line', 'Dark line', 2.4, 0, 6, .1, ' px'],
    ['co.face', 'Color', '#ffd21f', 0, 0, 0, 'color'],
    ['co.edge', 'Color of the edge', '#e08a00', 0, 0, 0, 'color'],
    ['co.ink', 'Color of the line', '#1c1424', 0, 0, 0, 'color']
  ]);
  fx('Coins: kills and last hits', [
    ['cb.n', 'Coins for a kill', 7, 1, 16, 1, ''],
    ['cb.camp', 'Coins for a buff camp', 3, 1, 10, 1, ''],
    ['cb.wide', 'How far out', 120, 20, 300, 5, ' units'],
    ['cb.high', 'How high', 215, 80, 400, 5, ' units'],
    ['cb.out', 'Flying out', .24, .05, .8, .01, ' s'],
    ['cb.wait', 'Stop in the air', .22, 0, 1, .01, ' s'],
    ['cb.gap', 'Time between two coins', .06, 0, .3, .01, ' s'],
    ['cb.home', 'Flying home', .3, .1, 1, .01, ' s'],
    ['cb.last', 'Last hit: size', .8, .3, 2, .05, ' x']
  ]);
  fx('Coins: dragon and baron', [
    ['cf.n', 'Coins', 16, 4, 40, 1, ''],
    ['cf.up', 'How hard they shoot up', 620, 200, 1200, 10, ''],
    ['cf.wide', 'Size of the circle', 300, 60, 600, 5, ' units'],
    ['cf.drop', 'How fast they fall', 1150, 400, 3000, 50, ''],
    ['cf.hop', 'Bounce', .38, 0, .8, .02, ' x'],
    ['cf.lie', 'Lying there', 1, 0, 6, .1, ' s'],
    ['cf.far', 'Come home from this close', 1600, 0, 6000, 100, ' units']
  ]);
  fx('Coins: the one you catch', [
    ['cc.hop', 'First hop when it lands', 58, 0, 160, 2, ' units'],
    ['cc.less', 'Each hop is lower', .5, .2, .9, .02, ' x'],
    ['cc.home', 'Into you after', .36, .05, 1, .01, ' s'],
    ['cc.miss', 'Missed: gone after', .8, .2, 3, .05, ' s']
  ]);
  fx('Coins: a win', [
    ['cw.n', 'Coins', 9, 0, 24, 1, ''],
    ['cw.size', 'Size', 3, 1, 10, .1, ' x'],
    ['cw.see', 'How solid', .5, .1, 1, .05, ''],
    ['cw.spin', 'Turns a second', .22, 0, 1, .02, ''],
    ['cw.fall', 'Falling', 65, 0, 400, 5, ' units a second'],
    ['cw.time', 'Stays', 3.6, 1, 10, .1, ' s']
  ]);
  const S = set('co');
  const B = set('cb');
  const D = set('cf');
  const C = set('cc');
  const W = set('cw');

  /* ---------- the models. They are made again when a slider moves ---------- */
  const RAD0 = 28; // half of a coin at size 1
  const made = { v: -1 };
  const bones = { root: [null, 0, 0, 0] };

  function models() {
    if (made.v === env.fxVer) return made;
    made.v = env.fxVer;
    const flat = { rot: [90, 0, 0] };
    made.coin = R.model({
      bones,
      ink: { width: S.line, color: S.ink },
      colors: { face: S.face, edge: S.edge },
      parts: [
        { s: 'cyl', ...flat, r: RAD0, h: S.thick, n: 18, c: 'edge' },
        { s: 'cyl', ...flat, r: RAD0 - S.rim, h: S.thick + 3, n: 18, c: 'face' },
        { s: 'cyl', ...flat, r: 8, h: S.thick + 6, n: 4, c: 'edge' }
      ]
    }, 0);
    /* four long points in the plane of the coin */
    const point = (a, h, r) => ({ s: 'cyl', at: [Math.sin(a) * h / 2, 0, Math.cos(a) * h / 2], rot: [0, a / RAD, 0], r, r2: 0, h, n: 4, c: 'w' });
    made.star = R.model({ bones, colors: { w: '#ffffff' }, parts: [0, 1, 2, 3].map(i => point(i * Math.PI / 2, i % 2 ? 34 : 48, 8)) }, 0);
    made.star.soft = true;
    return made;
  }

  /* one coin in the picture. turn: how far round it is. flat: 0 on its edge, 1 lying down */
  function draw(items, x, y, z, turn, size, { flat = 0, see = 1, rate = S.spin * TAU } = {}) {
    if (size < .02 || see < .02) return;
    const c = Math.abs(Math.cos(turn));
    const lit = flat ? 0 : clamp((c - Math.cos(rate * S.white / 2)) * 40, 0, 1); // white for S.white seconds, twice a round
    items.push({
      model: models().coin,
      x,
      y,
      z,
      face: turn,
      roll: flat * Math.PI / 2,
      lean: [0, 1, S.lean * RAD * (1 - flat)],
      scale: size,
      flash: lit,
      see,
      ink: { width: size > 2 ? 0 : S.line, color: S.ink }, // no line round the big ones: it costs four times the whole picture
      pick: false
    });
  }

  let stars = [];
  const twinkle = (x, y, z, size) => {
    if (S.star > 0) stars.push({ x, y, z, size: size * S.star, t: 0 });
  };

  /* ---------- gold that comes to you ---------- */
  let flights = [];

  function loot(x, y, u, got, kind = 'kill') {
    const boss = kind === 'boss';
    const n = boss ? D.n : kind === 'last' ? 1 : kind === 'camp' ? B.camp : B.n;
    const a = Math.random() * TAU;
    const all = { left: n, n, got };
    for (let i = 0; i < n; i++) {
      const way = a + (i / n) * TAU + (boss ? rnd(-.25, .25) : 0);
      const q = { x, y, u, all, i, t: 0, dx: Math.cos(way), dy: Math.sin(way), turn: rnd(0, TAU), size: S.size * (kind === 'last' ? B.last : 1) };
      if (boss) {
        q.t = -i * .025;
        q.boss = 1;
        q.v = D.up * rnd(.72, 1.08);
        q.wide = D.wide * rnd(.5, 1);
        q.size *= rnd(.95, 1.2);
      } else {
        q.wide = B.wide * (kind === 'last' ? .45 : 1);
        q.high = B.high * (kind === 'last' ? .85 : 1) + (i % 2) * 24;
      }
      flights.push(q);
    }
  }

  /* where a coin is that shoots up from z0, falls and bounces lower each time */
  function bounce(t, z0, v, g, keep, floor) {
    let end = (v + Math.sqrt(v * v + 2 * g * Math.max(0, z0 - floor))) / g;
    if (t < end) return { z: z0 + v * t - g * t * t / 2, hops: 0 };
    let up = (g * end - v) * keep;
    for (let hops = 1; hops < 6 && up > 40; hops++) {
      t -= end;
      end = 2 * up / g;
      if (t < end) return { z: floor + up * t - g * t * t / 2, hops };
      up *= keep;
    }
    return { z: floor, hops: 9 };
  }

  const arrive = q => {
    q.done = 1;
    q.all.left--;
    q.all.got(1 - q.all.left / q.all.n, !q.all.left);
  };

  /* the way home: slow at first, then faster and faster, wherever you walk */
  function home(q, t, fly, o, items, x, y, z) {
    const k = clamp(t / fly, 0, 1) ** 2.4;
    if (k >= 1) return arrive(q);
    const [ux, uy] = o.pos(q.u);
    q.turn += o.dt * S.spin * TAU * 1.6;
    draw(items, x + (ux - x) * k, y + (uy - y) * k, z + (90 - z) * k, q.turn, q.size * (1 - k * .4));
  }

  function burst(q, o, items) {
    const out = 1 - (1 - clamp(q.t / B.out, 0, 1)) ** 3;
    const go = B.out + B.wait + q.i * B.gap;
    const x = q.x + q.dx * q.wide * out;
    const y = q.y + q.dy * q.wide * out;
    const z = 70 + (q.high - 70) * out;
    if (!q.i && !q.lit && q.t >= B.out) {
      q.lit = 1;
      twinkle(x, y, z + 14, q.size);
    }
    if (q.t >= go) return home(q, q.t - go, B.home, o, items, x, y, z);
    q.turn += o.dt * S.spin * TAU * (q.t < B.out ? 2 : .55); // it turns slowly while it hangs there
    draw(items, x, y, z, q.turn, q.size * Math.min(1, .3 + q.t / B.out));
  }

  function fountain(q, o, items) {
    const t = q.t;
    if (t < 0) return;
    const floor = 9 * q.size;
    const b = bounce(t, 110, q.v, D.drop, D.hop, floor);
    if (!q.i && !q.lit && t >= q.v / D.drop) {
      q.lit = 1;
      twinkle(q.x, q.y, b.z + 20, q.size * 1.5);
    }
    if (b.hops === 9) q.down ??= t;
    const slide = 1 - (1 - clamp(t / (2.3 * q.v / D.drop), 0, 1)) ** 1.6;
    const x = q.x + q.dx * q.wide * slide;
    const y = q.y + q.dy * q.wide * slide;
    q.flat = clamp((q.flat || 0) + (b.hops > 1 ? o.dt * 5 : 0), 0, 1);
    /* they leave one after another. Too far away to see them come: you have the gold already, and they fade where they lie */
    const go = 2.6 * D.up / D.drop + D.lie + q.i * B.gap;
    if (q.down != null && t > go) {
      const [ux, uy] = o.pos(q.u);
      q.near ??= Math.hypot(ux - x, uy - y) < D.far;
      if (q.near) return home(q, t - Math.max(go, q.down), B.home * 1.25, o, items, x, y, floor);
      const see = 1 - (t - go) / .5;
      if (see <= 0) return arrive(q);
      return draw(items, x, y, floor, q.turn, q.size, { flat: 1, see });
    }
    q.turn += o.dt * S.spin * TAU * 1.3 * (1 - q.flat);
    draw(items, x, y, b.z + (RAD0 * q.size - floor) * clamp(b.hops, 0, 1) * (1 - q.flat), q.turn, q.size, { flat: q.flat });
  }

  /* ---------- the coin you catch ---------- */
  let drops = [];
  const sizeOf = c => S.size * (c.big ? 1 : .78);

  function toss(c, o, items) {
    const k = clamp(c.t / c.fly, 0, 1);
    const x = c.x0 + (c.x - c.x0) * k;
    const y = c.y0 + (c.y - c.y0) * k;
    const size = sizeOf(c);
    const z = RAD0 * size + Math.sin(k * Math.PI) * (90 + c.fly * 60);
    if (k >= .5 && k < .7 && !c.lit && !c.foe) {
      c.lit = 1;
      twinkle(x, y, z + 14, size);
    }
    draw(items, x, y, z, c.x + c.t * S.spin * TAU, size);
  }

  function coinLanded(c, u) {
    const far = Math.hypot(c.x - c.x0, c.y - c.y0) || 1;
    drops.push({ x: c.x, y: c.y, dx: (c.x - c.x0) / far, dy: (c.y - c.y0) / far, size: sizeOf(c), turn: c.x + (c.fly || 0) * S.spin * TAU, u, t: 0 });
  }

  function hopping(q, o, items) {
    const end = q.u ? C.home : C.miss;
    const floor = RAD0 * q.size;
    const g = 1900;
    const b = bounce(q.t, floor, Math.sqrt(2 * g * C.hop), g, Math.sqrt(C.less), floor);
    const roll = 1 - (1 - clamp(q.t / .6, 0, 1)) ** 2;
    const x = q.x + q.dx * 46 * roll;
    const y = q.y + q.dy * 46 * roll;
    if (q.u && q.t > end) {
      const [ux, uy] = o.pos(q.u);
      const k = ((q.t - end) / .16) ** 2;
      if (k >= 1) return void (q.done = 1);
      return draw(items, x + (ux - x) * k, y + (uy - y) * k, b.z + (90 - b.z) * k, q.turn, q.size * (1 - k * .6));
    }
    const see = q.u ? 1 : clamp((end - q.t) / .3, 0, 1);
    if (!see) return void (q.done = 1);
    q.turn += o.dt * S.spin * TAU;
    draw(items, x, y, b.z, q.turn, q.size, { see });
  }

  /* ---------- a win ---------- */
  let rain = null;

  function coinRain() {
    rain = { t: 0, all: Array.from({ length: W.n }, (_, i) => ({ a: ((i + .5) / W.n - .5) * 2, b: rnd(-.7, 1.1), far: rnd(0, 1), turn: rnd(0, TAU), way: i % 2 ? 1 : -1, tip: rnd(-.7, .7) })) };
  }

  /* they hang between you and the street, spread over the picture */
  function raining(o, items) {
    rain.t += o.dt;
    const see = Math.min(rain.t / .4, (W.time - rain.t) / .6, 1) * W.see;
    if (rain.t >= W.time) return void (rain = null);
    const p = o.pitch || 56 * RAD;
    const high = innerHeight / 2 / o.F * o.dist; // half of the picture, in units on the street
    const wide = innerWidth / 2 / o.F * o.dist;
    for (const q of rain.all) {
      const up = q.b * high * .62 - W.fall * rain.t * (.7 + q.far * .6);
      const near = o.dist * (.34 + q.far * .1); // high enough to stay clear of the street and the towers
      const turn = q.turn + rain.t * W.spin * TAU * q.way;
      draw(items, o.cam.x + q.a * wide * .62 + q.tip * 60, o.cam.y + up * Math.sin(p) - near * Math.cos(p), Math.max(40, up * Math.cos(p) + near * Math.sin(p)), turn, W.size * (.7 + q.far * .5), { see, rate: W.spin * TAU });
      const it = items[items.length - 1];
      it.lean = [Math.sin(q.tip), Math.cos(q.tip), S.lean * RAD]; // each one is tilted its own way
    }
  }

  function coining(o, items) {
    for (const c of o.coins) toss(c, o, items);
    for (const q of flights) {
      q.t += o.dt;
      (q.boss ? fountain : burst)(q, o, items);
    }
    for (const q of drops) {
      q.t += o.dt;
      hopping(q, o, items);
    }
    if (rain) raining(o, items);
    flights = flights.filter(q => !q.done);
    drops = drops.filter(q => !q.done);
    for (const s of stars) {
      s.t += o.dt;
      const k = s.t / S.starT;
      if (k >= 1) continue;
      const big = s.size * (k < .3 ? .4 + k * 2.4 : 1.12 * (1 - (k - .3) / .7) ** .7);
      if (big > .02) items.push({ model: models().star, x: s.x, y: s.y, z: s.z, lean: [0, 1, 56 * RAD], scale: big, flash: 1, pick: false });
    }
    stars = stars.filter(s => s.t < S.starT);
  }

  env.wipe.push(() => {
    flights = [];
    drops = [];
    stars = [];
    rain = null;
  });
  return { loot, coinLanded, coinRain, coining };
};
