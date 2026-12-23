'use strict';
/* The water Snorkel shoots all the time: her basic attack (a), her Q (q) and the first two shots of her R (rs).
     each shot is one thick stream with a blunt front and a long thin tail, torn off at the gun. The Q has two thinner streams that peel off its sides, her R throws a whole fan of streams that fall on the street
     where one lands, spikes of water go on past whoever it hits
   Made of the same water as the mark of her Q, her net and her big shots (env.water, in nets.js). Rings and spirals belong to the big shots (soaked.js), these stay simple.
     waterShot(s, p, tipKey, dx, dy)   every picture while a shot flies. s: the shot, tipKey: the bone it leaves from
     waterHit(x, y, dx, dy, p)         where one lands
     waterBlast(e, from)               one R shot: e is the event, from: [x, y, z] of the gun
     waterStep(dt)                     snorkel.js, once a picture after the shots
   Drawing only */
(window.Effects ||= {}).watershots = env => {
  const { fx, set, clamp, RAD } = env;
  const rand = (a, b) => a + Math.random() * (b - a);

  const dials = (p, title, d, more = []) => {
    const n = (k, name, min, max, step, unit) => [p + '.' + k, name, d[k], min, max, step, unit];
    fx(title, [
      n('bulb', 'Thickness of the stream', 1, 60, .5, ' units'),
      n('trail', 'Length of the stream', 20, 1500, 10, ' units'),
      n('wave', 'How much it snakes', 0, 3, .05, ' x'),
      n('white', 'White at the front', 0, 1.5, .05, ' x'),
      n('glow', 'Glow round it', 0, 2, .05, ' x'),
      n('fade', 'Fade out after it is gone', .02, 1, .01, ' s'),
      n('drops', 'Drops peeling off', 0, 1, .01, ' x'),
      n('dropSize', 'Drop size', 0, 4, .05, ' x'),
      n('mGlow', 'Flash at the gun', 0, 400, 1, ' units'),
      n('mDrops', 'Drops at the gun', 0, 40, 1, ''),
      ...more.map(q => n(...q))
    ]);
  };
  const LAND = [['z', 'Height', 0, 300, 1, ' units'], ['hit', 'Size of the splash where it lands', 0, 3, .05, ' x'], ['hGlow', 'Flash where it lands', 0, 400, 1, ' units'], ['hDrops', 'Drops where it lands', 0, 60, 1, '']];
  dials('q', 'Snorkel Q', { bulb: 21.5, trail: 660, wave: .7, white: .8, glow: .7, fade: .16, drops: .59, dropSize: 1.5, mGlow: 67, mDrops: 8, z: 100, hit: 1, hGlow: 48, hDrops: 12, side: .45 },
    [['side', 'Thickness of the streams at its sides', 0, 1, .05, ' x'], ...LAND]);
  dials('a', 'Snorkel basic attack', { bulb: 12, trail: 200, wave: .5, white: .8, glow: .4, fade: .12, drops: .3, dropSize: 1.1, mGlow: 30, mDrops: 3, z: 100, hit: .5, hGlow: 30, hDrops: 4 }, LAND);
  dials('rs', 'Snorkel R sprays', { bulb: 11, trail: 340, wave: 1, white: .8, glow: .8, fade: .2, drops: .3, dropSize: 1.3, mGlow: 140, mDrops: 12, streaks: 16, second: .6, time: .26, reach: .5, land: 1 }, [
    ['streaks', 'Streams in the wide first shot', 1, 60, 1, ''],
    ['second', 'Streams in the second shot, times the first', .1, 2, .05, ' x'],
    ['time', 'How long they fly', .05, 1.5, .01, ' s'],
    ['reach', 'Shortest reach, times the range', 0, 1, .01, ' x'],
    ['land', 'Splashes where they fall', 0, 2.5, .05, ' x']
  ]);
  fx('Snorkel R sprays: wet street', [
    ['rs.fan', 'Wet fan on the ground stays', 2.2, 0, 10, .1, ' s'],
    ['rs.fanDark', 'How dark the fan is', .3, 0, 1, .01, ' x'],
    ['rs.fanRag', 'Ragged fan edge', .5, 0, 1, .01, ' x'],
    ['rs.cWet', 'Wet color', '#06122a', 0, 0, 0, 'color']
  ]);

  let shots = new Map(); // in the air, by shot
  let gone = []; // their tail still catches up with the front
  let streams = []; // the fan of her R
  let flashes = [];
  env.wipe.push(() => {
    shots = new Map();
    gone = [];
    streams = [];
    flashes = [];
  });

  /* thick right behind a blunt front, long and thin behind */
  const taper = f => Math.sqrt(Math.min(1, .12 + f * 11)) * (1 - f) ** 1.25;
  const flash = (x, y, z, r, life) => r > 0 && flashes.push({ x, y, z, r, life, t: 0 });
  const drip = o => env.water.drip(o);

  /* one stream from its front m.x, m.y, m.z back toward the gun. m.run: how far it has come, m.r: how thick. end: 0 whole, 1 gone */
  function stream(m, S, end, sides, points) {
    const W = env.water;
    const ax = m.x - m.nx;
    const ay = m.y - m.ny;
    const D = Math.hypot(ax, ay);
    const len = Math.min(S.trail, D) * (1 - end) ** 1.4;
    if (len < 8) return;
    const ux = ax / D;
    const uy = ay / D;
    /* the bends stand still on the street and the water runs through them. The front itself flies straight */
    const bend = o => S.wave * m.r * .75 * Math.sin((D - o) * .021 + m.seed) * Math.min(1, o / 150);
    const at = (o, off) => {
      const w = bend(o) + off;
      return [m.x - ux * o - uy * w, m.y - uy * o + ux * w, m.high ? m.high(1 - o / D) : m.z + (m.nz - m.z) * o / D];
    };
    const line = (from, long, off) => Array.from({ length: points }, (_, i) => at(from + (i / (points - 1)) * long, off(i / (points - 1))));
    const melt = end ** 1.5;
    const thin = 1 - .4 * end;
    W.rope(line(-m.r * .6, len, () => 0), f => m.r * thin * taper(f) + .25, { hot: f => clamp(S.white * (1 - f * len / (m.r * 3.2)), 0, 1), gone: melt, wind: .012 });
    for (const w of sides) {
      const from = m.r * (w > 0 ? 1.2 : 3.4);
      if (len < from + 60) continue;
      W.rope(line(from, Math.min(len - from, S.trail * .34), f => w * m.r * (.75 + 1.1 * f ** .8)), f => m.r * S.side * thin * taper(f) + .2,
        { hot: f => clamp(S.white * (.8 - f * 6), 0, 1), gone: melt, wind: .02, shadow: false });
    }
  }

  function burst(p, x, y, z, dx, dy, wide) {
    const S = set(p);
    flash(x, y, z, S.mGlow, .12);
    const way = Math.atan2(dy, dx);
    for (let i = 0; i < S.mDrops; i++) {
      const a = way + rand(-wide, wide);
      const v = rand(220, 560);
      drip({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(20, 200), r: rand(2.4, 4.4) * S.dropSize, life: rand(.18, .32) });
    }
  }

  function waterShot(s, p, tipKey, dx, dy) {
    const S = set(p);
    let m = shots.get(s);
    if (!m) {
      const st = env.ST.get(s.by && typeof s.by === 'object' ? s.by.id : s.by);
      const tip = st && st.tips && st.tips[tipKey];
      let nx = s.ox == null ? s.x - dx * 40 : s.ox + dx * 55;
      let ny = s.oy == null ? s.y - dy * 40 : s.oy + dy * 55;
      let nz = 96;
      if (tip && Math.hypot(tip[0] - nx, tip[1] - ny) < 200) [nx, ny, nz] = tip;
      m = { p, nx, ny, nz, homing: !!s.f, seed: rand(0, 6) };
      shots.set(s, m);
      burst(p, nx, ny, nz, dx, dy, .4);
    }
    Object.assign(m, { x: s.x, y: s.y, z: S.z, dx, dy, r: S.bulb, seen: true });
    stream(m, S, 0, p === 'q' && S.side > 0 ? [-1, 1] : [], p === 'q' ? 26 : 11);
    env.water.glow([s.x - dx * S.bulb * 2, s.y - dy * S.bulb * 2, S.z], S.bulb * 5, S.glow, 0, .8);
    if (env.FDT > 0 && Math.random() < S.drops * env.FDT * 60) {
      const w = Math.random() < .5 ? -1 : 1;
      const o = rand(1, 5) * S.bulb;
      drip({ x: s.x - dx * o - dy * w * S.bulb, y: s.y - dy * o + dx * w * S.bulb, z: S.z, vx: dx * 160 - dy * w * 130, vy: dy * 160 + dx * w * 130, vz: rand(30, 150), r: rand(2.2, 4) * S.dropSize, life: rand(.22, .36) });
    }
  }

  /* most of the water goes on past them, a little comes back */
  function waterHit(x, y, dx, dy, p) {
    const S = set(p);
    const W = env.water;
    const k = S.hit;
    const z = S.z - 10;
    flash(x, y, z, S.hGlow, .16);
    const way = Math.atan2(dy, dx);
    if (k > 0) {
      const small = p === 'a';
      const n = small ? 5 : 8;
      const ways = [];
      for (let i = 0; i < n; i++) {
        const w = (i / (n - 1)) * 2 - 1;
        const a = way + w * (small ? 1.5 : 1.9);
        const up = i % 2 ? .55 : .15;
        const c = Math.sqrt(1 - up * up);
        ways.push([Math.cos(a) * c, Math.sin(a) * c, up, (150 - 75 * Math.abs(w)) * k * rand(.85, 1.15), (13 - 4 * Math.abs(w)) * k]);
      }
      W.spikes({ x: x + dx * 14, y: y + dy * 14, z, ways, size: 130 * k, life: small ? .22 : .3 });
      if (!small) W.crown({ x, y, scale: 1 }, 78 * k, 38 * k, .32);
    }
    for (let i = 0; i < S.hDrops; i++) {
      const a = way + rand(-2, 2);
      const v = rand(110, 420);
      drip({ x, y, z: rand(60, 120), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(100, 360), r: rand(2.6, 5) * S.dropSize, life: rand(.28, .48) });
    }
  }

  function waterBlast(e, [nx, ny, nz]) {
    const S = set('rs');
    burst('rs', nx, ny, nz, e.dx, e.dy, e.deg * RAD);
    const a0 = Math.atan2(e.dy, e.dx);
    const h = e.deg * RAD;
    const n = Math.max(1, Math.round(S.streaks * (e.n === 1 ? 1 : S.second)));
    for (let i = 0; i < n; i++) {
      const a = a0 + (((i + .5) / n) * 2 - 1) * h * .95 + (rand(-.5, .5) * h) / n;
      const fat = i % 3 === 1;
      streams.push({
        nx, ny, nz, dx: Math.cos(a), dy: Math.sin(a), t: 0, end: 0,
        /* the thick ones go furthest */
        dist: e.r * (S.reach + (1 - S.reach) * (fat ? rand(.75, 1) : rand(0, .9))),
        size: fat ? rand(1.35, 1.7) : rand(.7, 1.05),
        life: S.time * rand(.8, 1.2), top: rand(10, 40), seed: rand(0, 6)
      });
    }
  }

  function flyStream(q, dt) {
    const S = set('rs');
    q.t += dt;
    const k = Math.min(1, q.t / q.life);
    const go = q.dist * (1 - (1 - k) ** 1.7);
    q.x = q.nx + q.dx * go;
    q.y = q.ny + q.dy * go;
    q.r = S.bulb * q.size;
    /* up a little, then down onto the street */
    q.high = f => {
      const l = Math.max(0, f) * go / q.dist;
      return Math.max(q.r * .7, q.nz * (1 - l ** 2.2) + q.top * 4 * l * (1 - l));
    };
    if (k >= 1) {
      if (!q.end && S.land > 0) {
        if (q.size > 1.2) env.water.crown({ x: q.x, y: q.y, scale: 1 }, 46 * S.land, 30 * S.land, .28);
        for (let i = 0; i < 2; i++)
          drip({ x: q.x, y: q.y, z: 12, vx: q.dx * rand(60, 260) + rand(-90, 90), vy: q.dy * rand(60, 260) + rand(-90, 90), vz: rand(120, 300), r: rand(2.4, 4.4) * S.dropSize, life: rand(.25, .4) });
      }
      q.end = Math.min(1, q.end + dt / S.fade);
    } else if (dt > 0 && Math.random() < S.drops * dt * 20)
      drip({ x: q.x, y: q.y, z: q.high(1), vx: q.dx * 200 + rand(-120, 120), vy: q.dy * 200 + rand(-120, 120), vz: rand(20, 160), r: rand(2, 3.6) * S.dropSize, life: .28 });
    stream(q, S, q.end, [], 12);
    return q.end < 1;
  }

  function waterStep(dt) {
    for (const [s, m] of shots) {
      if (!m.seen) {
        shots.delete(s);
        gone.push({ ...m, end: 0 });
        if (m.homing) waterHit(m.x, m.y, m.dx, m.dy, m.p);
      }
      m.seen = false;
    }
    gone = gone.filter(m => {
      const S = set(m.p);
      m.end += dt / S.fade;
      if (m.end >= 1) return false;
      stream(m, S, m.end, m.p === 'q' && S.side > 0 ? [-1, 1] : [], m.p === 'q' ? 26 : 11);
      return true;
    });
    if (streams.length) {
      /* one light for the whole fan, travelling with it */
      const S = set('rs');
      const at = [0, 0, 0];
      let left = 0;
      for (const q of streams) {
        if (q.x != null) for (const [i, v] of [q.x, q.y, 60].entries()) at[i] += v / streams.length;
        left += (1 - q.end) / streams.length;
      }
      if (at[2] > 59) env.water.glow(at, 210, S.glow * .5 * left, 0, .7);
    }
    streams = streams.filter(q => flyStream(q, dt));
    flashes = flashes.filter(q => {
      q.t += dt;
      const k = 1 - q.t / q.life;
      if (k <= 0) return false;
      env.water.glow([q.x, q.y, q.z], q.r * (1.15 - .3 * k), .8 * k, .6 * k, 1, 0);
      return true;
    });
  }

  return { waterShot, waterHit, waterBlast, waterStep };
};
