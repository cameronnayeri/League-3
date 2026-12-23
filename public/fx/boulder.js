'use strict';
/* How Boulder looks: chunky warm brown rock, lumpy dust and broken street. The rules are in boulder.js.
   Drawing only. world.js makes this once and gives it env, what the files share. game.js reaches it as W3.boulder.
   Outlines on the street stay exactly where things hit, the rock and dust are decoration */
(window.Effects ||= {}).boulder = env => {
const { R, Geo, hex, TX, clamp, pen, faceOf, shape, INK, lumpOf, fly, crackle, slamLook } = env;
const { curveLine } = Boulder, HOT = new R.three.Color(1, .35, .1), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- the rock ---------- */
/* Every rock is made once, 100 units across the middle to the outside, and scaled when drawn. Shapes have no light of their
   own, so each face is shaded here by the way it faces */
const ROCK = ['#cf9f6c', '#b8875a', '#9c6e47'];
const rnd = (i, k = 0) => { const h = Math.sin(i * 91.7 + k * 47.3 + 11) * 43758.5; return h - Math.floor(h); };
function solid(P, F, tints, seed) {
  const g = Geo(), no = [0, 0], mid = [0, 1, 2].map(i => P.reduce((a, p) => a + p[i], 0) / P.length);
  F.forEach(([a, b, c], n) => {
    const A = P[a], B = P[b], C = P[c], u = [0, 1, 2].map(i => B[i] - A[i]), v = [0, 1, 2].map(i => C[i] - A[i]);
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (m.reduce((t, x, i) => t + x * ((A[i] + B[i] + C[i]) / 3 - mid[i]), 0) < 0) m = m.map(x => -x);
    const lit = (m[0] * -.45 + m[1] * -.55 + m[2] * .7) / (Math.hypot(...m) || 1), k = .82 + .26 * lit;
    g.tri(A, B, C, no, no, no, hex(tints[Math.floor(rnd(n, seed) * tints.length)]).map(x => Math.min(1, x * k)), -2);
  });
  return R.mesh([{ v: g.v, tex: TX.white }]);
}
/* a ball of 20 faces, or 80, knocked out of shape */
function lump(seed, fine) {
  const t = (1 + Math.sqrt(5)) / 2;
  const P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  if (fine) {
    const made = new Map(), half = (a, b) => {
      const key = a < b ? a + ',' + b : b + ',' + a;
      if (!made.has(key)) made.set(key, P.push(P[a].map((x, i) => (x + P[b][i]) / 2)) - 1);
      return made.get(key);
    };
    F = F.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), h = half(c, a); return [[a, d, h], [b, e, d], [c, h, e], [d, e, h]]; });
  }
  const at = P.map((p, i) => { const l = Math.hypot(...p), r = 100 * (.8 + .32 * rnd(i, seed)); return p.map(x => x / l * r); });
  return solid(at, F, ROCK, seed);
}
/* one jagged standing rock of the wall: never wider than 100, so it never reaches past where the wall blocks. 130 high */
function tooth(seed) {
  const n = 6, P = [], F = [];
  [[0, 100], [48, 98], [100, 66]].forEach(([h, r], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i + j * .5) / n * 6.2832, q = r * (.82 + .18 * rnd(i + j * n, seed));
      P.push([Math.cos(a) * q, Math.sin(a) * q, h * (j ? .8 + .4 * rnd(i, seed + j) : 1)]);
    }
  });
  P.push([30 * (rnd(1, seed) - .5), 30 * (rnd(2, seed) - .5), 130]);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n;
    F.push([a, b, a + n], [b, b + n, a + n]);
  }
  for (let i = 0; i < n; i++) F.push([2 * n + i, 2 * n + (i + 1) % n, 3 * n]);
  return solid(P, F, ROCK, seed);
}
const BIG = [1, 2, 3].map(i => lump(i, true)), SMALL = [4, 5, 6].map(i => lump(i, false)), TEETH = [7, 8, 9].map(tooth);
const DUST = [lumpOf('#d3b693', '#a98a68'), lumpOf('#bf9a72', '#8f7152')];
DUST[0].soft = DUST[1].soft = true; // no ink line around dust

/* ---------- what flies and what stays on the street ---------- */
let chunks = [], dust = [], marks = [], whirl = [], last = 0;
const trails = new Map(), seenWalls = new Map();
env.wipe.push(() => { chunks = []; dust = []; marks = []; whirl = []; trails.clear(); seenWalls.clear(); });
const any = list => list[Math.floor(Math.random() * list.length)];
/* dust: n clouds from a spot. speed: how fast they spread, r: how far from the spot they start */
function puff(x, y, n, { speed = 120, size = 2.4, r = 20, life = .55, z = 14 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i + Math.random()) / n * 6.2832, v = speed * (.5 + Math.random());
    dust.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 20 + Math.random() * 50, t: 0, life: life * (.7 + Math.random() * .6), s: size * (.6 + Math.random() * .8), m: any(DUST), face: Math.random() * 6 });
  }
  if (dust.length > 180) dust.splice(0, dust.length - 180);
}
/* chips of rock thrown out. dx, dy: mostly that way */
function chips(x, y, n, { speed = 320, up = 420, size = 13, z = 30, dx = 0, dy = 0, r = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = dx || dy ? Math.atan2(dy, dx) + (Math.random() - .5) * 1.8 : (i + Math.random()) / n * 6.2832, v = speed * (.35 + Math.random());
    chunks.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (.4 + Math.random()), t: 0, life: .5 + Math.random() * .5, s: size * (.55 + Math.random() * .9), m: any(SMALL), face: Math.random() * 6, spin: (Math.random() - .5) * 16 });
  }
  if (chunks.length > 150) chunks.splice(0, chunks.length - 150);
}
/* broken street: a faint dent, thin jagged cracks running out of it and broken slabs lifted round the middle */
function crack(x, y, r, life = 4) {
  const seed = Math.random() * 100, cracks = [], slabs = [];
  const at = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
  /* one zigzag, as short four cornered pieces that get thinner toward the tip */
  const run = (a, from, to, wide, k) => {
    let p = at(a, from);
    for (let j = 1; j <= 3; j++) {
      const q = at(a + (rnd(k + j, seed) - .5) * .45, from + (to - from) * j / 3);
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const w = wide * (1 - (j - 1) / 3), v = wide * (1 - j / 3);
      cracks.push([[p[0] + nx * w, p[1] + ny * w], [q[0] + nx * v, q[1] + ny * v], [q[0] - nx * v, q[1] - ny * v], [p[0] - nx * w, p[1] - ny * w]]);
      p = q;
    }
  };
  for (let i = 0; i < 7; i++) {
    const a = (i + rnd(i, seed) * .6) / 7 * 6.2832, l = r * (.7 + .5 * rnd(i, seed + 1));
    run(a, r * .25, l, Math.max(2.5, r * .028), i * 7);
    if (i % 2) run(a + .3, l * .45, l * .8, Math.max(2, r * .016), i * 7 + 60);
    const b = a + .45, d = r * (.3 + .1 * rnd(i, seed + 3));
    slabs.push([at(b - .25, d), at(b - .14, d + r * .2), at(b + .2, d + r * .14), at(b + .14, d - r * .03)]);
  }
  marks.push({ x, y, r, cracks, slabs, t0: env.NOW, life });
  if (marks.length > 14) marks.shift();
}
function streetMarks() {
  const halo = pen.halo;
  pen.halo = false;
  marks = marks.filter(m => env.NOW - m.t0 < m.life && env.NOW >= m.t0);
  for (const m of marks) {
    const k = clamp((m.life - (env.NOW - m.t0)) / (m.life * .35), 0, 1);
    pen.circ(m.x, m.y, m.r * .42, 14); pen.fill('#3a281c', .2 * k);
    for (const p of m.slabs) { pen.poly(p); pen.fill('#b39375', .7 * k); pen.alpha = k; pen.poly(p); pen.st('#3a281c', 1.5); pen.alpha = 1; }
    for (const p of m.cracks) { pen.poly(p); pen.fill('#2a1a12', .7 * k); }
  }
  pen.halo = halo;
}
/* his ground slams (the W stomp and the giant rock landing) break the street with Cameron's cracks, the ones under Clobber's
   R, in the colors of earth. Everything not named here is as in Effects under Clobber: E slam and R slam */
const SLAM = Object.assign(Object.create(slamLook), { cHot: '#ffe2a8', cMid: '#e08a3c', cFar: '#7a4a2a', cCold: '#22150d', cLip: '#d8bc94', cSlab: '#b8875a',
  cPool: '#c98a5a', cArc: '#ffd9a0', cArcGlow: '#d9843a', glow: .9, cool: .35, light: .25, darts: 0 });
const FOOT = Object.assign(Object.create(SLAM), { crater: .14 }); // under his own foot: a small hollow, so he does not stand in a hole
const slam = (x, y, r, look = SLAM) => crackle({ x, y, dx: 1, dy: 0, reach: r, spread: 0, size: r, look });
/* every picture: moves and draws what flies, and the ground that carries him in his dash */
function tick(items, units, pos) {
  const dt = clamp(env.NOW - last, 0, .05);
  last = env.NOW;
  for (const u of units) if (u.key === 'boulder' && u.dash && !u.dead) {
    const [x, y] = pos(u), { dx, dy } = u.dash;
    /* a slab of street under his feet, loose rock jumping round its front and left behind it */
    items.push({ model: BIG[1], x, y, z: -6, size: [.58, .58, .2], face: faceOf(dx, dy), ink: INK });
    for (let i = 0; i < 4; i++) { // two a side, so none of them stand in front of him
      const a = Math.atan2(dy, dx) + [-2, -1.25, 1.25, 2][i], q = 68 + 8 * rnd(i, 3), hop = Math.abs(Math.sin(env.NOW * 22 + i * 1.7));
      items.push({ model: SMALL[i % 3], x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, z: 2 + 7 * hop, face: i * 2, roll: env.NOW * 9 + i, scale: (10 + 6 * rnd(i, 8)) / 100 });
    }
    if (!dt) continue;
    puff(x - dx * 55, y - dy * 55, 1, { speed: 60, size: 2.2, r: 22, life: .4 });
    chips(x - dx * 40, y - dy * 40, 1, { speed: 140, up: 220, size: 11, z: 8, dx: -dx, dy: -dy });
  }
  dust = fly(dust, dt, { drag: 3.5, lift: 2 });
  for (const q of dust) {
    const k = q.t / q.life;
    items.push({ model: q.m, x: q.x, y: q.y, z: q.z, face: q.face, scale: q.s * Math.min(1, .5 + q.t * 9) * (1 - k * k * k) });
  }
  for (const q of chunks) if (q.z <= q.s * .6 && q.vz < 0) { q.vz *= -.3; q.vx *= .6; q.vy *= .6; q.spin *= .5; } // a small bounce
  chunks = fly(chunks, dt, { g: 1700, floor: 4 });
  for (const q of chunks) items.push({ model: q.m, x: q.x, y: q.y, z: q.z, face: q.face, roll: q.t * q.spin, scale: q.s / 100 * Math.min(1, (q.life - q.t) * 6), ink: q.s > 24 ? INK : null }); // small ones without a line, or a handful of them turns black
  /* rocks whipped round by his swing */
  whirl = whirl.filter(w => env.NOW - w.t0 < .24 && env.NOW >= w.t0);
  for (const w of whirl) {
    const k = (env.NOW - w.t0) / .24, a = w.from + w.turn * (1 - (1 - k) * (1 - k));
    items.push({ model: w.m, x: w.x + Math.cos(a) * w.r, y: w.y + Math.sin(a) * w.r, z: w.z, face: a, roll: k * 9, scale: w.s / 100 * (1 - k * k), ink: INK });
  }
}

/* ---------- the wall ---------- */
/* a row of jagged rocks along the curve. They burst out of the street one after another from the middle, glow more the
   closer the wall is to exploding (z.worn, 0 to 1), and sink at the end */
function wall(z, items) {
  const key = [z.x, z.y, z.r, z.fx, z.fy, z.half].map(v => v.toFixed(2)).join();
  let q = seenWalls.get(key);
  if (!q) {
    const cx = z.x - Math.cos(z.fx) * z.r, cy = z.y - Math.sin(z.fx) * z.r, n = Math.max(1, Math.ceil(2 * z.r * z.fy / (z.half * .95)));
    q = { spots: Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, a = z.fx + t * z.fy; return { x: cx + Math.cos(a) * z.r, y: cy + Math.sin(a) * z.r, wait: Math.abs(t) * .12, i }; }) };
    for (const [k, o] of seenWalls) if (Math.abs(env.NOW - o.seen) > 1) seenWalls.delete(k);
    seenWalls.set(key, q);
    if (z.t < .3) for (const p of q.spots) { puff(p.x, p.y, 3, { r: z.half * .8, speed: 90 }); chips(p.x, p.y, 2, { speed: 200, size: 12, r: z.half * .6 }); }
  }
  q.seen = env.NOW;
  const hot = (z.worn || 0) * (.3 + .12 * Math.sin(env.NOW * 9));
  for (const p of q.spots) {
    const k = clamp((z.t - p.wait) * 9, 0, 1), out = k + Math.sin(k * Math.PI) * .25, sink = clamp((z.d - z.t) * 4, 0, 1);
    if (k <= 0) continue;
    const s = z.half / 100, high = (p.i % 2 ? .72 : 1) * (.86 + .3 * rnd(p.i, 5));
    items.push({ model: TEETH[p.i % 3], x: p.x, y: p.y, z: -90 * s * (1 - sink), size: [s, s, high * (.05 + .95 * out * sink)], face: rnd(p.i, 9) * 6.28, flash: hot, flashColor: HOT }); // no ink line: the rocks stand so close that one round each was too heavy
  }
}
/* its outline on the street */
function edge(z, fade) {
  pen.poly(curveLine(z).out); pen.alpha = fade;
  pen.st(z.worn > .5 ? '#ff5a2f' : z.worn > 0 ? '#ff9d3c' : '#c8a86a', z.worn > 0 ? 5 : 2.5); pen.alpha = 1;
  return true;
}
/* the explosion spreading from it. k runs from 0 to 1 */
function blast(f, k) { pen.poly(curveLine({ x: f.x, y: f.y, r: f.r, fx: f.a, fy: f.h, half: f.wide + (f.half - f.wide) * k }).out); pen.st('#ff7a2f', 7); }

/* ---------- the giant rock, his R ---------- */
/* from his hands high into the air and down, small pebbles circling it. z.half is the inner circle */
function rock(z, items) {
  const k = clamp(z.t / z.d, 0, 1), size = Math.min(160, z.half * .75);
  const x = z.fx + (z.x - z.fx) * k, y = z.fy + (z.y - z.fy) * k, h = 180 * (1 - k) + size * .7 * k + Math.sin(k * Math.PI) * 520;
  items.push({ model: BIG[0], x, y, z: h, face: faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 7, scale: size / 100 * (.45 + .55 * Math.min(1, k * 4)), ink: INK });
  for (let i = 0; i < 5; i++) {
    const a = env.NOW * 7 + i * 1.257;
    items.push({ model: SMALL[i % 3], x: x + Math.cos(a) * size * 1.25, y: y + Math.sin(a) * size * 1.25, z: h + Math.sin(a * 1.7) * size * .4, face: a, roll: a * 2, scale: (11 + 7 * rnd(i, 3)) / 100, ink: INK });
  }
}
/* where it lands: both circles in the color of the team. The inner one fills up until it hits */
function rockSpot(z, col) {
  const k = clamp(z.t / z.d, 0, 1);
  pen.circ(z.x, z.y, z.half * .75 * (.35 + .65 * k), 32); pen.fill('#1a100a', .15 + .3 * k); // its shadow
  pen.circ(z.x, z.y, z.r, 64); pen.fill(col, .12); pen.circ(z.x, z.y, z.r, 64); pen.st(col, 3, [9, 6]);
  pen.circ(z.x, z.y, z.half * k, 48); pen.fill(col, .35); pen.circ(z.x, z.y, z.half, 48); pen.st(col, 6);
  return true;
}

/* ---------- the boulders ---------- */
/* each rolls the way it goes, as far round as it has travelled, and leaves dust and pebbles behind */
function shot(s, items) {
  if (!s.w) return;
  const id = s.id || s.sid || 0;
  let t = trails.get(id);
  if (!t || Math.hypot(s.x - t.x, s.y - t.y) > 500) trails.set(id, t = { x: s.x, y: s.y, roll: 0, gone: 0, face: 0 });
  const dx = s.x - t.x, dy = s.y - t.y, d = Math.hypot(dx, dy);
  if (d > .5) {
    t.face = faceOf(dx, dy); t.roll -= d / (s.w * .9); t.gone += d; t.x = s.x; t.y = s.y;
    if (t.gone > 75) {
      t.gone = 0;
      puff(s.x - dx / d * s.w * .7, s.y - dy / d * s.w * .7, 2, { speed: 50, size: 2.4, r: s.w * .4, life: .45 });
      chips(s.x, s.y, 1, { speed: 170, up: 260, size: 11, z: 10, r: s.w * .6 });
    }
  }
  items.push({ model: BIG[id % 3], x: s.x, y: s.y, z: s.w * .86, face: t.face, roll: t.roll, scale: s.w / 100, flash: s.red ? .42 + .12 * Math.sin(env.NOW * 16) : 0, flashColor: HOT, ink: INK });
}
/* a ring under each one, as wide as it hits: yellow, red when it will explode */
function under(shots) {
  streetMarks();
  for (const s of shots) {
    if (s.k !== 'boulder' || !s.w) continue;
    pen.circ(s.x, s.y, s.w, 36); pen.st(s.red ? '#ff2a2a' : '#ffd23f', s.red ? 7 : 2.5);
    if (s.red) { pen.circ(s.x, s.y, s.w, 36); pen.fill('#ff2a2a', .25); }
  }
}

/* ---------- himself ---------- */
/* o is where and how to draw him, model his own model once he has one. True when he was drawn here */
function body(u, o, items, model) {
  if (model) return false;
  // no model of his own yet: the training dummy, wobbling when hit
  items.push({ ...o, model: shape(Cast.LIST[u.key].look.shape), pose: { root: [Math.sin(u.hit * 26) * 14 * Math.exp(-u.hit * 4), 0, 0, 0, 0, 0] }, ink: INK });
  return true;
}

/* ---------- what his events change ---------- */
/* e is a show event, view what is on the screen. Gives back how hard the picture shakes for someone standing at `me` */
function react(e, view, me) {
  const u = e.u;
  if (!u || u.key !== 'boulder') return 0;
  const closest = ok => { const q = view.shots.filter(q => q.k === 'boulder' && ok(q)).sort((a, b) => near(a, e) - near(b, e))[0]; return q && near(q, e) < 300 ? q : null; };
  const shake = v => near(e, me) < 1400 ? v : 0;
  let q;
  switch (e.s) {
    case 'boulderq': { // torn out of the street in front of him
      const x = u.x + u.fx * 70, y = u.y + u.fy * 70;
      puff(x, y, 9, { speed: 130, size: 2.8 }); chips(x, y, 7, { speed: 220, dx: u.fx, dy: u.fy }); crack(x, y, 85, 3);
      break;
    }
    case 'bounces': chips(e.x, e.y, 8, { speed: 340 }); puff(e.x, e.y, 8, { speed: 210, r: 40 }); break;
    case 'bouncew': chips(e.x, e.y, 6, { speed: 280 }); puff(e.x, e.y, 5, { speed: 120, r: 45 }); break;
    case 'redden':
      if (q = closest(q => !q.red)) q.red = 1;
      chips(e.x, e.y, 9, { speed: 420 }); puff(e.x, e.y, 6, { speed: 180, r: 50 });
      return shake(.25);
    case 'rockblast': chips(e.x, e.y, 24, { speed: 520, up: 650, size: 20 }); puff(e.x, e.y, 18, { speed: 420, size: 3.6 }); crack(e.x, e.y, e.r * .8); return shake(.4);
    case 'wallcrack':
      if (q = view.zones.find(z => z.k === 'bouldercurve' && near(z, e) < 2)) q.worn = e.n;
      chips(e.x, e.y, 9, { speed: 260, z: 80 }); puff(e.x, e.y, 4, { z: 60 });
      break;
    case 'wallbreak': { // the whole curve flies apart
      const cx = e.x - Math.cos(e.a) * e.r, cy = e.y - Math.sin(e.a) * e.r, n = Math.max(1, Math.ceil(2 * e.r * e.h / 70));
      for (let i = 0; i <= n; i++) {
        const a = e.a + (i / n * 2 - 1) * e.h, x = cx + Math.cos(a) * e.r, y = cy + Math.sin(a) * e.r;
        chips(x, y, 5, { speed: 430, up: 600, size: 22, z: 50 }); puff(x, y, 3, { speed: 260, size: 3.4 });
        if (i % 3 === 1) crack(x, y, 110);
      }
      return shake(.5);
    }
    case 'stamp': slam(u.x, u.y, 150, FOOT); puff(u.x, u.y, 8, { speed: 220, r: 30 }); chips(u.x, u.y, 8, { speed: 240 }); return shake(.2);
    case 'charge': puff(u.x, u.y, 8, { speed: 150 }); chips(u.x, u.y, 4, { speed: 200, dx: -u.fx, dy: -u.fy }); break;
    case 'swing': { // rocks whipped round him, dust thrown off the edge
      const full = e.deg >= 180, half = e.deg * Math.PI / 180, from = Math.atan2(e.dy, e.dx) - half;
      for (let i = 0; i < 10; i++) whirl.push({ x: u.x, y: u.y, z: 35 + 55 * rnd(i, 2), r: e.r * (.55 + .4 * rnd(i, 4)), from: from + (full ? i / 10 * 6.2832 : i / 10 * half * .6), turn: full ? 2.6 : half * 1.3, s: 14 + 14 * rnd(i, 6), m: SMALL[i % 3], t0: env.NOW });
      for (let i = 0; i < 12; i++) {
        const a = from + (i + .5) / 12 * half * 2;
        puff(u.x + Math.cos(a) * e.r * .85, u.y + Math.sin(a) * e.r * .85, 1, { speed: 110, size: 2.6, r: 8, life: .4 });
      }
      break;
    }
    case 'lob': puff(u.x, u.y, 14, { speed: 220, size: 3 }); chips(u.x, u.y, 10, { speed: 260 }); crack(u.x, u.y, 110, 3); return shake(.15);
    case 'rockland': { // the big one: a crater, a ring of dust, and the rock breaks into pieces
      slam(e.x, e.y, e.r * 1.4);
      chips(e.x, e.y, 14, { speed: 420, up: 800, size: 46, z: 80 }); chips(e.x, e.y, 26, { speed: 650, up: 650, size: 18 });
      puff(e.x, e.y, 26, { speed: 620, size: 4.4, r: e.r * .5, life: .8 }); puff(e.x, e.y, 10, { speed: 90, size: 5, r: 40, life: 1, z: 50 });
      return shake(.7);
    }
  }
  return 0;
}
/* his punch lands */
function punch(t) { chips(t.x, t.y, 5, { speed: 240, up: 300, size: 10, z: 80 }); puff(t.x, t.y, 3, { speed: 100, size: 1.7, z: 70, life: .3 }); }

return { boulder: { wall, edge, rock, rockSpot, blast, shot, under, tick, body, react, punch } }; };
