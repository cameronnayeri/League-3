'use strict';
/* What Snorkel leaves on a champion, and her big attack:
     the mark of her first Q (snQ): thick streams of water that race round their body. The second Q makes them snap shut and burst.
     the sight (snE) over the health bar that says her long, big attack is ready for them.
     the big attack: a long, straight lance of water that throws water off its sides and splashes up where it lands.
     the last shot of her R: a spinning torpedo of water that leaves rings in the air and goes right through whoever it hits.
   Both teams see all of it. The water is drawn with the tools of nets.js (env.water).
   Drawing only. When a sign starts and ends is in champs.js and engine.js */
(window.Effects ||= {}).soaked = env => {
  const { jetFx, fx, set, glow, FACE, R, water: W, clamp } = env;

  /* the big attack: this jet is only the light behind the lance, and the fine drops */
  jetFx('ab', 'Snorkel: big netted attack, wake', {
    cCore: '#ffffff', cEdge: '#0080ff', cGlow: '#0080ff', cBulb: '#cae4ff', cBulbDeep: '#0055aa', cShine: '#ffffff', cWet: '#06122a', cWetShine: '#7fc8ff',
    wide: 8, core: .4, glowW: 2.6, glowS: .5, bright: 1, trail: 560, hold: .25, curve: 1.4, wob: .08, z: 100, fade: .2,
    bulb: 0, bLong: 2.8, bwob: .25, headLen: 520, headW: 58, headS: .8,
    flakes: 5, flakeSize: .7, flakeOut: 1, flakeLife: .4, drops: .9, dropSize: 1.7, dropFly: 1.8,
    mDrops: 44, mGlow: 120, hDrops: 40, hUp: .5, hGlow: 90, tight: .8,
    wet: 0, wetW: 26, wetDark: .45, wetShine: .4, wetRag: .4, puddle: 0, puddleLife: 2
  });
  fx('Snorkel: big netted attack', [
    ['sl.size', 'Lance thickness', 23, 5, 60, 1, ' units'],
    ['sl.long', 'Lance length', 460, 100, 900, 10, ' units'],
    ['sl.gap', 'Water thrown off its sides every', 75, 0, 400, 5, ' units'],
    ['sl.hit', 'Size of the hit', 1, 0, 2.5, .05, ' x']
  ]);
  fx('Snorkel: R sniper shot', [
    ['sr.size', 'Torpedo thickness', 48, 10, 120, 1, ' units'],
    ['sr.long', 'Torpedo length', 400, 60, 900, 10, ' units'],
    ['sr.spin', 'How fast it spins', 26, 0, 60, 1, ''],
    ['sr.gap', 'A ring in the air every', 210, 0, 600, 10, ' units'],
    ['sr.ring', 'Size of the rings', 118, 0, 300, 2, ' units'],
    ['sr.stay', 'Rings last', .5, .1, 1.5, .05, ' s'],
    ['sr.hit', 'Size of the hit', 1.45, 0, 3, .05, ' x']
  ]);
  fx('Snorkel: Q mark', [
    ['sm.size', 'How far round the body', 1, .5, 2, .05, ' x'],
    ['sm.thick', 'Thickness of the streams', 15, 2, 30, .5, ' units'],
    ['sm.spin', 'How fast they race', 3, 0, 20, .5, ''],
    ['sm.wave', 'How far they go up and down', 8, 0, 60, 1, ' units'],
    ['sm.tail', 'White toward the tail', 1, 0, 1.5, .05, ' x'],
    ['sm.glow', 'Glow behind them', .7, 0, 2, .05, ' x'],
    ['sm.pop', 'Size of the burst', 1, 0, 2.5, .05, ' x']
  ]);
  fx('Snorkel: netted sight', [
    ['sn.high', 'Height', 345, 100, 600, 5, ' units'],
    ['sn.sight', 'Netted sight size', 46, 0, 120, 1, ' units'],
    ['sn.cSight', 'Netted sight color', '#ffd93b', 0, 0, 0, 'color'],
    ['sn.cLine', 'Outline color', '#0a1c38', 0, 0, 0, 'color']
  ]);
  fx('Snorkel: big netted attack, range', [
    ['si.thick', 'Thickness of the water', 8.5, 0, 20, .5, ' units'],
    ['si.flow', 'How fast it runs round them', .7, 0, 5, .1, ''],
    ['si.sway', 'How much it sways', 2, 0, 12, .5, ' units'],
    ['si.white', 'White toward the tail', 1, 0, 1.5, .05, ' x']
  ]);
  const S = set('sn');
  const TAU = Math.PI * 2;
  let K = { v: -1 };

  function build() {
    if (K.v === env.fxVer) return K;
    if (K.sight) R.drop(K.sight);
    K = { v: env.fxVer };

    const make = f => {
      const P = [];
      const faces = [];
      const strip = (a, b, color, d) => {
        /* the band between two outlines with the same number of points */
        const at = P.length;
        for (let i = 0; i < a.length; i++) P.push(FACE(...a[i], d), FACE(...b[i], d));
        for (let i = 0; i < a.length; i++) {
          const p = at + i * 2;
          const q = at + ((i + 1) % a.length) * 2;
          faces.push([p, q, p + 1, color], [q, q + 1, p + 1, color]);
        }
      };
      const fill = (pts, color, d) => strip(pts, pts.map(() => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0])), color, d);
      f(strip, fill);
      return glow(P, faces);
    };

    const circle = r => Array.from({ length: 32 }, (_, i) => [Math.cos((i / 32) * TAU) * r, Math.sin((i / 32) * TAU) * r]);
    const tick = (n, from, to, w) =>
      [[from, -w], [to, -w], [to, w], [from, w]].map(([x, y]) => (n === 0 ? [x, y] : n === 1 ? [-y, x] : n === 2 ? [-x, -y] : [y, -x]));
    K.sight = make((strip, fill) => {
      strip(circle(1.09), circle(.71), S.cLine, 0);
      for (let n = 0; n < 4; n++) fill(tick(n, .55, 1.48, .2), S.cLine, 0);
      strip(circle(1), circle(.8), S.cSight, 2);
      for (let n = 0; n < 4; n++) fill(tick(n, .64, 1.39, .11), S.cSight, 3);
    });
    return K;
  }

  /* one sign on one champion: jumps in, beats in its last second, and is gone in a blink. s is where it is remembered */
  function sign(s, key, left, dt) {
    const q = (s[key] ||= { k: 0, t: 0 });
    if (left > 0) {
      if (!q.on) q.t = 0;
      q.on = true;
      q.k = 1;
    } else {
      q.on = false;
      q.k = Math.max(0, q.k - dt / .1);
    }
    q.t += dt;
    if (!q.k) return 0;
    const come = q.t < .1 ? (q.t / .1) * 1.35 : q.t < .22 ? 1.35 - ((q.t - .1) / .12) * .35 : 1;
    const last = q.on && left < 1 ? 1 - .16 * (.5 + .5 * Math.sin(left * 22)) : 1;
    return come * last * q.k;
  }

  /* ---------- the mark ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  let bursts = [];
  let shots = new Map();
  let rings = [];
  let turn = 0;
  env.wipe.push(() => {
    bursts = [];
    rings = [];
    shots = new Map();
  });

  /* three streams chasing each other round a body, on a ring that leans. k: 0 gone, 1 there, above 1 wider. hot: how white */
  function belt(x, y, up, scale, k, hot, gone) {
    const M = set('sm');
    const size = scale * M.size;
    for (let n = 0; n < 3; n++) {
      const P = [];
      const a0 = turn + (n / 3) * TAU;
      for (let i = 0; i <= 18; i++) {
        const f = i / 18;
        const a = a0 - f * 1.75;
        const r = (76 + 7 * Math.sin(a * 2 + turn)) * size * k;
        const lean = M.wave * Math.sin(a + turn * .22 + n * .5);
        P.push([x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(4, up + (88 + lean - f * 14) * scale)]);
      }
      const T = M.thick * scale;
      // blunt in front, long and thin behind. Blue at the head and white toward the tail, like the stream of her Q (watershots.js)
      W.rope(P, f => T * Math.min(1, .35 + f * 7) * (1 - f) ** .75 + .3, { hot: f => clamp(Math.max(hot, M.tail * f * 1.25), 0, 1), gone, wind: .012 });
    }
  }

  function marked(u, s, x, y, k, left, dt) {
    const M = set('sm');
    const scale = clamp((u.r || 58) / 58, .6, 1.8);
    const up = u.z || 0;
    const last = left > 0 && left < 1 ? .5 + .5 * Math.sin(left * 22) : 0;
    if (s.snDrop.t === dt) W.crown({ x, y, scale }, 70, 40, .26);
    /* it closes in from outside when it comes */
    const t = s.snDrop.t;
    const wide = 1 + 1.1 * Math.max(0, 1 - t / .2) ** 2 + (1 - Math.min(1, k)) * .7 + (u.snE ? .3 : 0); // further out while a net is round them
    belt(x, y, up, scale, wide, .9 * last + .8 * Math.max(0, 1 - t / .25), clamp(1 - k, 0, 1));
    W.glow([x, y - 10, up + 85 * scale], 150 * scale, M.glow * Math.min(1, k), 0, 1);
    if (dt > 0 && Math.random() < dt * 11) {
      const a = turn + Math.floor(rand(0, 3)) * TAU / 3;
      const c = Math.cos(a);
      const n = Math.sin(a);
      const r = 78 * scale * M.size;
      W.drip({ x: x + c * r, y: y + n * r, z: up + 90 * scale, vx: -n * 190 + c * 90, vy: c * 190 + n * 90, vz: rand(60, 200), r: rand(3.5, 6.5) * scale, life: rand(.3, .45) });
    }
  }

  /* thick spikes of water thrown out of one spot. ways: list of [x, y, z, how long, how thick] */
  const spikes = o => bursts.push({ t: 0, life: .34, ...o });
  function bursting(dt) {
    for (const q of bursts) {
      q.t += dt;
      if (q.t < 0) continue;
      const k = clamp(q.t / q.life, 0, 1);
      const out = 1 - (1 - k) ** 3;
      for (const [dx, dy, dz, len, r] of q.ways) {
        const P = [];
        for (let i = 0; i <= 8; i++) {
          const f = i / 8;
          const l = len * (out * (.3 + .7 * f) + .12 * f);
          P.push([q.x + dx * l, q.y + dy * l, Math.max(3, q.z + dz * l - 260 * (k * f) ** 2 * .35)]);
        }
        W.rope(P, f => r * Math.min(1, .5 + f * 3) * (1 - f) ** .8 * (1 - .4 * k) + .2, { hot: f => clamp(.9 - k * 3.5 + Math.max(0, f - .6) * 1.6, 0, 1), gone: k ** 2.2, wind: .02 });
      }
      const h = Math.max(0, 1 - q.t / .13);
      if (h) W.glow([q.x, q.y - 20, q.z + 15], q.size * (.75 - .2 * h), .6 * h, .3 * h, 1, 1);
      if (h) env.light({ x: q.x, y: q.y, z: 90, r: q.size * 2.2, color: '#7fd0ff', power: 2 * h });
    }
    bursts = bursts.filter(q => q.t < q.life);
  }
  /* a ring of water that opens and gets thin, standing across the way (dx, dy) */
  function ringing(dt) {
    for (const q of rings) {
      q.t += dt;
      const k = clamp(q.t / q.life, 0, 1);
      const r = q.r * (.3 + .7 * (1 - (1 - k) ** 2.4));
      const P = [];
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * TAU;
        const c = Math.cos(a) * r * (1 + .05 * Math.sin(a * 5 + q.seed));
        const n = Math.sin(a) * r * (1 + .05 * Math.sin(a * 5 + q.seed));
        P.push([q.x - q.dy * c, q.y + q.dx * c, Math.max(3, q.z + n)]);
      }
      W.rope(P, f => q.w * (1 - k * .75) * (.62 + .38 * Math.sin(f * TAU * 2 + q.seed)), { hot: f => .75 * Math.max(0, Math.sin(f * TAU * 2 + q.seed + 1)) ** 4, gone: k ** 2, wind: .012 });
    }
    rings = rings.filter(q => q.t < q.life);
  }
  const ring = o => rings.push({ t: 0, life: .3, w: 6, seed: rand(0, 6), ...o });

  /* the second Q: the streams snap shut on the body, then everything goes out at once */
  function popped(x, y) {
    const k = set('sm').pop;
    if (!(k > 0)) return;
    const ways = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + rand(-.22, .22);
      const up = i % 2 ? rand(.55, .85) : rand(.12, .3);
      const c = Math.sqrt(1 - up * up);
      ways.push([Math.cos(a) * c, Math.sin(a) * c, up, (i % 3 ? rand(95, 150) : rand(190, 235)) * k, (i % 3 ? rand(9, 13) : rand(16, 20)) * k]);
    }
    spikes({ x, y, z: 85, ways, size: 240 * k, life: .38 });
    W.crown({ x, y, scale: 1 }, 150 * k, 105 * k, .42);
    for (let i = 0; i < 26 * k; i++) {
      const a = rand(0, TAU);
      const v = rand(180, 520);
      W.drip({ x, y, z: rand(60, 120), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(120, 480), r: rand(5, 11) * k, life: rand(.35, .6) });
    }
  }

  /* ---------- the last shot of her R ---------- */
  /* world.js, once a picture for each one in the air */
  function torpedo(s, dx, dy) {
    const B = set('sr');
    const z = set('r').z;
    let m = shots.get(s);
    if (!m) {
      shots.set(s, m = { x0: s.x, y0: s.y, run: 0, spin: rand(0, 6), torpedo: 1 });
      if (B.gap > 0) ring({ x: s.x + dx * 30, y: s.y + dy * 30, z, dx, dy, r: B.ring * 1.2, w: 18, life: B.stay });
      W.glow([s.x, s.y, z], 190, 1, .8, 1, 0);
    }
    const went = m.x == null ? 0 : Math.hypot(s.x - m.x, s.y - m.y);
    m.run += went;
    Object.assign(m, { x: s.x, y: s.y, dx, dy, seen: true });
    m.spin += (env.FDT || 0) * B.spin;
    if (B.gap > 0 && m.run >= B.gap) {
      m.run %= B.gap;
      ring({ x: s.x - dx * 60, y: s.y - dy * 60, z, dx, dy, r: B.ring, w: 15, life: B.stay });
    }
    const far = Math.hypot(s.x - m.x0, s.y - m.y0) + 40;
    const len = Math.min(B.long, far);
    const R0 = B.size * (.55 + .45 * Math.min(1, far / 200));
    /* a round nose, the widest place a quarter back, then a long tail */
    const body = v => R0 * (v < .22 ? Math.sqrt(1 - (1 - v / .22) ** 2) * .98 + .02 : (1 - (v - .22) / .78) ** .8 * .9 + .1);
    const at = (a, v, more = 1) => {
      const r = body(v) * more;
      const c = Math.cos(a) * r;
      return [s.x + dx * (24 - v * len) - dy * c, s.y + dy * (24 - v * len) + dx * c, z + Math.sin(a) * r];
    };
    W.sheet((u, v) => at(u * TAU + m.spin, v), 24, 18, W.SPOUT, { own: 2.2, gone: .0001, hot: (u, v) => .8 * Math.max(0, 1 - v * 7) });
    for (let n = 0; n < 3; n++) {
      const P = [];
      for (let i = 0; i <= 26; i++) {
        const f = i / 26;
        P.push(at((n / 3) * TAU + m.spin + f * 7, .1 + f * 1.02 > 1 ? 1 : .1 + f * .9, 1.12 + f * .9));
      }
      W.rope(P, f => R0 * .27 * Math.sin(Math.PI * (.12 + .88 * f)) + .3, { hot: f => clamp(.9 - f * 4.5, 0, 1), wind: .02, shadow: n === 0 });
    }
    W.glow([s.x - dx * len * .3, s.y - dy * len * .3, z], R0 * 4.2, 1, .25, .8);
    env.light({ x: s.x, y: s.y, z: 90, r: 300, color: '#4cc4ff', power: 1.1 });
  }
  /* it goes through them: most of the water leaves on the far side */
  function struck(m) {
    const k = set('sr').hit;
    if (!(k > 0)) return;
    const z = set('r').z;
    const { dx, dy } = m;
    const x = m.x + dx * 45;
    const y = m.y + dy * 45;
    const way = Math.atan2(dy, dx);
    const ways = [];
    for (let i = 0; i < 9; i++) {
      const w = (i / 8) * 2 - 1;
      const a = way + w * 1.05;
      const up = i % 2 ? .5 : .1;
      const c = Math.sqrt(1 - up * up);
      ways.push([Math.cos(a) * c, Math.sin(a) * c, up, (285 - 150 * Math.abs(w)) * k * rand(.9, 1.1), (19 - 7 * Math.abs(w)) * k]);
    }
    for (const w of [-1, 1]) ways.push([Math.cos(way + w * 2.3) * .8, Math.sin(way + w * 2.3) * .8, .6, 95 * k, 10 * k]);
    spikes({ x, y, z: z - 10, ways, size: 250 * k, life: .4 });
    ring({ x: x + dx * 25, y: y + dy * 25, z, dx, dy, r: 135 * k, w: 17 * k, life: .3 });
    W.crown({ x, y, scale: 1 }, 105 * k, 60 * k, .4);
    for (let i = 0; i < 24 * k; i++) {
      const a = way + rand(-.9, .9);
      const v = rand(300, 850);
      W.drip({ x, y, z: rand(70, 130), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(60, 380), r: rand(5, 11) * k, life: rand(.35, .6) });
    }
  }

  /* ---------- the big attack ---------- */
  /* world.js, once a picture for each one in the air: a spear of water from the gun to its point */
  function lance(s, dx, dy) {
    const B = set('sl');
    const z = set('ab').z;
    let m = shots.get(s);
    if (!m) {
      shots.set(s, m = { x0: s.x, y0: s.y, run: 0, homing: !!s.f });
      W.glow([s.x, s.y, z], 130, 1, .8, 1, 0);
    }
    m.run += m.x == null ? 0 : Math.hypot(s.x - m.x, s.y - m.y);
    Object.assign(m, { x: s.x, y: s.y, dx, dy, seen: true });
    if (B.gap > 0 && m.run >= B.gap) {
      m.run = rand(-.5, .4) * B.gap;
      m.side = -(m.side || 1);
      const ways = [];
      for (let i = 0; i < 2; i++) {
        const out = rand(.2, .55) * m.side;
        ways.push([dx * .6 - dy * out, dy * .6 + dx * out, rand(0, .3), rand(70, 170), rand(5, 9)]); // it goes the way of the shot and falls behind it
      }
      spikes({ x: s.x - dx * 90, y: s.y - dy * 90, z, ways, size: 0, life: rand(.2, .32) });
    }
    const len = Math.min(B.long, Math.hypot(s.x - m.x0, s.y - m.y0) + 60);
    const T = env.NOW;
    const at = (a, v) => {
      const r = B.size * (v < .16 ? (v / .16) ** .7 : (1 - (v - .16) / .84) ** .7) * (1 + .1 * Math.sin(v * 22 + T * 40)) + .2;
      const c = Math.cos(a) * r;
      return [s.x + dx * (40 - v * len) - dy * c, s.y + dy * (40 - v * len) + dx * c, z + Math.sin(a) * r];
    };
    W.sheet((u, v) => at(u * TAU, v), 18, 22, W.SPOUT, { own: .5, gone: (u, v) => Math.max(.0001, (v - .75) * 2.2), hot: (u, v) => .95 * Math.max(0, 1 - v * 9) });
    W.glow([s.x - dx * len * .2, s.y - dy * len * .2, z], B.size * 6, 1, .2, .8);
    env.light({ x: s.x, y: s.y, z: 90, r: 280, color: '#4cc4ff', power: 1 });
  }
  /* it breaks on them: the water goes up and to the sides */
  function broke(m) {
    const k = set('sl').hit;
    if (!(k > 0)) return;
    const x = m.x + m.dx * 30;
    const y = m.y + m.dy * 30;
    const way = Math.atan2(m.dy, m.dx);
    const ways = [];
    for (let i = 0; i < 8; i++) {
      const a = way + (i / 8) * TAU + rand(-.2, .2);
      const up = i % 2 ? rand(.75, .9) : rand(.3, .5);
      const c = Math.sqrt(1 - up * up);
      ways.push([Math.cos(a) * c, Math.sin(a) * c, up, rand(100, 150) * k, rand(11, 15) * k]);
    }
    spikes({ x, y, z: set('ab').z - 15, ways, size: 200 * k, life: .34 });
    W.crown({ x, y, scale: 1 }, 95 * k, 85 * k, .36);
    for (let i = 0; i < 16 * k; i++) {
      const a = rand(0, TAU);
      const v = rand(150, 420);
      W.drip({ x, y, z: rand(70, 120), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(150, 450), r: rand(4, 9) * k, life: rand(.3, .5) });
    }
  }

  function soaking(dt, items, units, pos, sees) {
    turn = (turn + dt * set('sm').spin) % (TAU * 100);
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      const s = env.state(u);
      if (!u.snQ && !u.snE && !s.snDrop && !s.snSight) continue;
      const left = !u.dead && u.snQ ? u.snQ.t : 0;
      const a = sign(s, 'snDrop', left, dt);
      const b = sign(s, 'snSight', !u.dead && u.snE ? u.snE.t : 0, dt);
      const [x, y] = pos(u);
      if (sees && !sees(x, y)) continue;
      if (a > .02 && !env.off('snorkel', 'mark')) marked(u, s, x, y, s.snDrop.k, left, dt);
      const z = S.high + (u.z || 0) + 5 * Math.sin(env.NOW * 4);
      if (b * S.sight > .5 && !env.off('snorkel', 'sight')) items.push({ model: build().sight, x, y, z, scale: S.sight * b });
    }
    /* the ones that are not in the air any more have landed */
    for (const [s, m] of shots) {
      if (!m.seen) {
        shots.delete(s);
        if (m.homing) broke(m); // the torpedo waits for the news that it hit: it can also miss
      }
      m.seen = false;
    }
    bursting(dt);
    ringing(dt);
    reaching();
  }

  /* how far she reaches the one she netted (lock.js says where): four streams run slowly round them, and one lies on the street where
     her reach ends. The colors of her Q, blue at the head and white toward the tail. Only the player on Snorkel sees it */
  function reaching() {
    const I = set('si');
    const lock = window.GimbalLock;
    if (!lock || !(I.thick > 0) || env.off('snorkel', 'reach')) return;
    const { rings, arc } = lock.wet();
    const run = env.NOW * I.flow;
    /* a stream along part of a circle, its head at a0 + long. white: how white its tail is */
    const stream = (c, r, a0, long, thick, gone) => {
      const n = Math.max(6, Math.ceil((r * Math.abs(long)) / 14));
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + long * (1 - i / n);
        const d = r + I.sway * Math.sin(a * 5 + run * 3);
        P.push([c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 7]);
      }
      W.rope(P, f => thick * Math.min(1, .4 + f * 6) * (1 - f) ** .6 + .3, { hot: f => clamp(I.white * f * 1.1, 0, 1), gone, wind: .008, shadow: false });
    };
    for (const q of rings)
      for (let i = 0; i < 4; i++) stream(q, q.r, run + (i * TAU) / 4 - q.h, q.h * 2, (I.thick * q.w) / 3.4, Math.max(1 - q.k, q.out));
    if (arc) {
      /* two streams from the middle out to the sides, or from the ring when it sits in the way. Thinner while the target is out of reach */
      const mid = (arc.a0 + arc.a1) / 2;
      const cut = arc.g0 < arc.a1 && arc.g1 > arc.a0;
      const thick = I.thick * (.35 + .65 * arc.b);
      const left = cut ? arc.g0 : mid;
      const right = cut ? arc.g1 : mid;
      if (left - arc.a0 > .01) stream(arc, arc.r, left, arc.a0 - left, thick, 1 - arc.k);
      if (arc.a1 - right > .01) stream(arc, arc.r, right, arc.a1 - right, thick, 1 - arc.k);
    }
  }

  /* her show events. The fine drops come from snorkel.js */
  function soaked(e) {
    if (e.s === 'pqpop') popped(e.x, e.y);
    if (e.s === 'pr3hit') struck(e);
    return false;
  }

  Object.assign(W, { spikes, ring });

  return { soaking, soaked, torpedo, lance };
};
