'use strict';

/* Beebo: his bat and his ball are magic. Where the bat lands: a few splinters of pale light thrown the way the bat went, one of them violet, and a soft flash, gone in a tenth of a second.
   The bat carries a small light of its own, which grows while he winds up. The ball is a dark orb with light inside, two rings of light turning around it and a few motes. It does not roll.
   Drawing only. world.js makes this once and gives it env, what the files share. The return at the end is what the others may use */
(window.Effects ||= {}).beebo = env => {
  const { fx, set, glow, R } = env;
  fx('Beebo: where the bat lands', [['bb.size', 'Size', 104, 0, 200, 1, ' units'], ['bb.time', 'How long it stays', .12, .03, .5, .01, ' s'], ['bb.wide', 'How wide the splinters are', 1, .2, 3, .05, ' x'], ['bb.open', 'How far they fan out', 34, 0, 90, 1, ' degrees'], ['bb.cCream', 'Light', '#e6f7ff', 0, 0, 0, 'color'], ['bb.cRed', 'Second light', '#b48cff', 0, 0, 0, 'color'], ['bb.aura', 'Light on the bat', 1, 0, 3, .05, ' x'], ['bb.aim', 'While he winds up, a line to where the bat would send the ball (0: off)', 1, 0, 1, 1, ''], ['bb.carry', 'His walk: 0 the bat on his shoulder, 1 the bat low in both hands, 2 dragging it behind him', 2, 0, 2, 1, ''], ['bb.look', 'His look: 0 as he was, 1 violet coat and a dark bat with bands of light, 2 baseball soldier with a jersey cape', 2, 0, 2, 1, '']]);
  const BB = set('bb');
  const K = { v: -1 };
  let hits = [];
  env.wipe.push(() => (hits = []));
  /* one splinter, from the contact forward (y), a thin kite with a ridge, so it shows from every side */
  function build() {
    if (K.v === env.fxVer) return K;
    for (const m of [K.cream, K.red]) if (m) R.drop(m);
    K.v = env.fxVer;
    const P = [[0, -.12, 0], [-.13, .28, 0], [.13, .28, 0], [0, 1, 0], [0, .28, .12], [0, .28, -.12]];
    const one = c =>
      glow(
        P,
        [[0, 1, 4], [0, 4, 2], [1, 3, 4], [4, 3, 2], [0, 5, 1], [0, 2, 5], [1, 5, 3], [5, 2, 3]].map(f => [...f, c])
      );
    K.cream = one(BB.cCream);
    K.red = one(BB.cRed);
    return K;
  }

  function woodHit(x, y, z, dx, dy, k = 1) {
    if (hits.length > 24) hits.shift();
    hits.push({ x, y, z, a: Math.atan2(-dx, dy), k, t: 0 });
  }
  /* [turned, how long, how wide, up, red] */
  const SPLINTERS = [[0, 1, 1], [-1, .68, .8], [1.05, .74, .85], [.42, .56, .7, 1]];

  /* the light on his bat: small all the time, big and gold when he is wound up all the way */
  function aura(items, units) {
    if (!BB.aura || !env.batOf) return;
    for (const u of units) {
      if (u.key !== 'beebo' || u.dead) continue;
      heldBall(u, items); pulling(u, items);
      const b = env.batOf(u); if (!b) continue;
      const m = ball(), K = u.def.kit, f = u.bbC ? Math.min(1, u.bbC.t / K.wCharge) : 0, T = env.NOW, [x, y, z] = b.p;
      items.push({ model: f >= 1 ? m.haloHot : m.halo, x, y, z, scale: BB.aura * (16 + 46 * f) * (1 + .12 * Math.sin(T * (8 + 14 * f))) });
      if (f > 0) for (let i = 0; i < 3; i++) { const a = T * (5 + 6 * f) + i * 2.094, r = 26 - 12 * f; items.push({ model: f >= 1 ? m.moteHot : m.mote, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: z + Math.sin(a * 1.7) * 10, face: a, scale: 4 + 4 * f }); }
    }
  }

  function woodHits(dt, items, units) {
    if (units) aura(items, units);
    if (!hits.length) return;
    const m = build(), M = ball();
    for (const q of hits) { const p = q.t / BB.time; if (p < 1) items.push({ model: M.halo, x: q.x, y: q.y, z: q.z + 14, scale: BB.size * q.k * (.5 + .9 * p) * (1 - p) * 1.6 + .01 }); }
    for (const q of hits) {
      const p = q.t / BB.time;
      q.t += dt;
      if (p >= 1) continue;
      const grow = .55 + .45 * Math.min(1, p * 3.5);
      const thin = 1 - p ** 2;
      for (const [t, l, w, red] of SPLINTERS) {
        const a = q.a + (t * BB.open * Math.PI) / 180;
        const L = BB.size * q.k * l;
        const far = L * (.16 + .5 * p);
        /* starts clear of the body, which is flashing white */
        items.push({
          model: red ? m.red : m.cream,
          x: q.x - Math.sin(a) * far,
          y: q.y + Math.cos(a) * far,
          z: q.z + 14 + (red ? 8 : 0),
          face: a,
          size: [L * 1.5 * w * BB.wide * thin + .01, L * grow + .01, L * 1.5 * thin + .01]
        });
      }
    }
    hits = hits.filter(q => q.t < BB.time);
  }

  /* ---------- the ball ---------- */
  fx('Beebo: the ball', [['bm.size', 'Size', 1, .5, 2.5, .05, ' x'], ['bm.hand', 'Size in his mitt (0: the same as out)', 0, 0, 40, .5, ' units'], ['bm.trail', 'Trail when it flies', 1, 0, 1, 1, ''], ['bm.turn', 'How fast its rings turn', 1, 0, 4, .05, ' x'], ['bm.glow', 'How bright it is', 1, 0, 3, .05, ' x'], ['bm.cBody', 'Orb', '#1d1640', 0, 0, 0, 'color'], ['bm.cGlow', 'Light', '#7fd4ff', 0, 0, 0, 'color'], ['bm.cRune', 'Rings', '#c7a6ff', 0, 0, 0, 'color'], ['bm.cHot', 'Once it is hit', '#ffd77a', 0, 0, 0, 'color']]);
  const BM = set('bm'), B = { v: -1 };
  function ball() {
    if (B.v === env.fxVer) return B;
    for (const m of [B.body, B.core, B.coreHot, B.halo, B.haloHot, B.ring, B.ringHot, B.ring2, B.ring2Hot, B.mote, B.moteHot]) if (m) R.drop(m);
    B.v = env.fxVer;
    const { Geo, hex, TX, softGlow } = env, g = Geo(), no = [0, 0], N = 14, M = 9, at = (i, j) => { const a = i / N * 6.2832, b = j / M * 3.1416; return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; };
    /* the orb: dark, lighter toward the top, so it reads as round without any mark on it that could be seen turning */
    const paint = (A, C, D, c) => { const n = [0, 1, 2].map(i => (A[i] + C[i] + D[i]) / 3), k = .75 + .9 * Math.max(0, n[2]) ** 2 + .25 * Math.max(0, -n[0] * .5 - n[1] * .5); g.tri(A, C, D, no, no, no, hex(c).map(x => Math.min(1, x * k)), -2); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (j < M - 1) paint(a, d, c, BM.cBody); if (j) paint(a, c, b, BM.cBody); }
    B.body = R.mesh([{ v: g.v, tex: TX.white }]);
    /* a ring of light around it, lying tilted. Turned about the upright by `face`, so it wobbles like a gyroscope and never flips */
    const ring = (c, tilt, r) => { const P = [], F = [], n = 28, ct = Math.cos(tilt), st = Math.sin(tilt); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, w = .035 + .03 * (i % 7 === 0); for (const [rr, zz] of [[r - w, 0], [r + w, 0], [r, w * 1.6]]) { const x = Math.cos(a) * rr, y = Math.sin(a) * rr; P.push([x, y * ct - zz * st, y * st + zz * ct]); } } for (let i = 0; i < n; i++) { const a = i * 3, b = ((i + 1) % n) * 3; F.push([a, a + 1, b + 1, c], [a, b + 1, b, c], [a + 1, a + 2, b + 2, c], [a + 1, b + 2, b + 1, c], [a + 2, a, b, c], [a + 2, b, b + 2, c]); } return glow(P, F); };
    const star = c => glow([[0, 0, 1], [.7, 0, 0], [0, .7, 0], [-.7, 0, 0], [0, -.7, 0], [0, 0, -1]], [[0, 1, 2, c], [0, 2, 3, c], [0, 3, 4, c], [0, 4, 1, c], [5, 2, 1, c], [5, 3, 2, c], [5, 4, 3, c], [5, 1, 4, c]]);
    for (const [hot, c, c2] of [['', BM.cGlow, BM.cRune], ['Hot', BM.cHot, BM.cHot]]) {
      B['halo' + hot] = softGlow(hex(c), .75 * BM.glow); B['core' + hot] = softGlow(hex(c), 1.5 * BM.glow);
      B['ring' + hot] = ring(c2, .5, 1.32); B['ring2' + hot] = ring(c, -1.05, 1.5); B['mote' + hot] = star(c);
    }
    return B;
  }
  const hotTill = new Map(); // until when the ball in his mitt is hot, on the game's clock
  /* the ball he has not thrown yet, in his mitt. The same orb, small */
  function heldBall(u, items) {
    const q = env.ballOf && env.ballOf(u); if (!q) return;
    const m = ball(), [x, y, z] = q.p, r = BM.hand > 0 ? BM.hand : ((u.def && u.def.kit && u.def.kit.qSize) || 32) * BM.size, T = env.NOW, hot = hotTill.get(u.id) > T ? 'Hot' : ''; // gold in his mitt after a diving catch
    items.push({ model: m['halo' + hot], x, y, z, scale: r * (hot ? 4 : 2.6) * (1 + .06 * Math.sin(T * 5)) }, { model: m.body, x, y, z, face: 0, scale: r }, { model: m['core' + hot], x, y, z, scale: r * .62 }, { model: m['ring' + hot], x, y, z, face: T * 1.3 * BM.turn, scale: r });
  }
  /* he pulls at the ball without touching it: light in the mitt, and sparks that run from the ball to it */
  function pulling(u, items) {
    if (env.off && env.off('beebo', 'pulling')) return;
    const q = env.pullOf && env.pullOf(u), z = q && window.Beebo.out(u); if (!z || z.h == null) return;
    const m = ball(), T = env.NOW, [x, y, h] = q.p, dx = z.x - x, dy = z.y - y, dz = z.h - h, l = Math.hypot(dx, dy) || 1, n = 9;
    items.push({ model: m.halo, x, y, z: h, scale: 34 * q.k + .01 });
    for (let i = 0; i < n; i++) { const k = (((i / n - T * 1.8) % 1) + 1) % 1, w = Math.sin(k * 6.28 + T * 9) * 12 * Math.sin(k * 3.14); items.push({ model: m.mote, x: x + dx * k - (dy / l) * w, y: y + dy * k + (dx / l) * w, z: h + dz * k + Math.sin(k * 3.14) * 22, face: T * 6 + i, scale: (4 + 5 * k) * q.k + .01 }); }
  }
  /* his weight meets the street: lumps of dust, one big, two medium, the rest small, thrown away from where his feet pushed. k: how hard. way: [x, y] where most of it goes, or none for all round (a landing) */
  function beeboPuff(x, y, k, way) {
    if (!env.kicks) return; const n = Math.round(4 + 4 * k), a0 = Math.random() * 6.28;
    for (let i = 0; i < n; i++) { const big = i ? (i < 3 ? .62 : .34) : 1, a = way ? Math.atan2(way[1], way[0]) + (Math.random() - .5) * 1.5 : a0 + i / n * 6.28 + (Math.random() - .5) * .7, v = (way ? 95 + 150 * Math.random() : 170 + 170 * Math.random()) * (.6 + .6 * k) * (1.25 - .4 * big);
      env.kicks.push({ x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18, z: 7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 30 + 70 * Math.random() * k, face: Math.random() * 6.28, s: (16 + 24 * k) * big, t: 0, life: (.32 + .3 * Math.random()) * (.8 + .3 * k) }); }
  }
  const past = new WeakMap();
  function beeboBomb(z, items) {
    if (z.h == null) return;
    if (z.far) { const K = Moba.CHAMPS.beebo.kit; if (z.farT != null) window.Beebo.drift(z, K, env.NOW - z.farT); z.farT = env.NOW; } // somebody else's: carried on from what the server said last
    const m = ball(), s = z.s || 24, r = s * BM.size, T = env.NOW, lit = window.Beebo.isHot(z) || z.home || z.how === 'rocket' || z.how === 'slam' || z.how === 'pull' || z.ult > 0, hot = lit ? 'Hot' : '', fly = z.how !== 'rest', beat = 1 + .06 * Math.sin(T * 5), fast = BM.turn * (fly ? 2.2 : 1);
    items.push({ model: m['halo' + hot], x: z.x, y: z.y, z: z.h + r * .35, scale: Math.min(r * 2.1 * beat, (z.h + r * .35) / .64) }); // never so big that the street cuts it off
    items.push({ model: m.body, x: z.x, y: z.y, z: z.h, face: 0, scale: r }); // no ink line: that is only for characters, and it would draw the rings in black where they cross the orb
    items.push({ model: m['core' + hot], x: z.x, y: z.y, z: z.h, scale: r * .62 * (2 - beat) });
    items.push({ model: m['ring' + hot], x: z.x, y: z.y, z: z.h, face: T * 1.3 * fast, scale: r });
    items.push({ model: m['ring2' + hot], x: z.x, y: z.y, z: z.h, face: -T * .9 * fast + 1, scale: r });
    for (let i = 0; i < 3; i++) { const a = T * 2.1 * fast + i * 2.094, up = Math.sin(T * 1.7 + i * 2.4); items.push({ model: m['mote' + hot], x: z.x + Math.cos(a) * r * 1.7, y: z.y + Math.sin(a) * r * 1.7, z: z.h + up * r * .7, face: a, scale: r * .09 }); }
    const L = past.get(z) || []; past.set(z, L); if (!fly || z.how === 'pull' || !BM.trail) { L.length = 0; return; }
    const l = L[L.length - 1]; if (!l || Math.hypot(l[0] - z.x, l[1] - z.y, l[2] - z.h) > r * .5) L.push([z.x, z.y, z.h, T]); while (L.length && T - L[0][3] > .22) L.shift();
    for (const [x, y, h, t] of L) items.push({ model: m['halo' + hot], x, y, z: h, scale: r * 1.5 * (1 - (T - t) / .23) + .01 });
  }
  /* on the street: its shadow, smaller the higher it is, and what is about to happen: the spot where a fly ball comes down, the way a ball across will go, the ring of the ult.
     Every edge here is exactly where it hits. His own side sees gold, the other side red */
  const shotFrom = new WeakMap();
  function beeboRing(z, pen) {
    if (z.h == null) return true;
    const K = Moba.CHAMPS.beebo.kit, size = z.s || 24, k = Math.max(.35, 1 - Math.max(0, z.h - size) / 700), col = z.team === 0 ? '#ffd35a' : '#ff5a4a';
    const B = window.Beebo, high = z.how === 'shot' && z.up >= 20 && !z.on;
    if (high && z.tx != null) {
      /* where it comes down. The big edge is exactly what it hits, the gold brackets inside close on the spot where he can catch it and are there when the ball is */
      const g = B.falls(z, K), left = (z.vz + Math.sqrt(z.vz * z.vz + 2 * g * Math.max(0, z.h - size))) / g, n = Math.max(0, Math.min(1, left / 1.3)), x = z.tx, y = z.ty, R = z.br, r = K.cCatch + (R - K.cCatch) * n;
      pen.circ(x, y, R, 56); pen.fill(col, .1 + .12 * (1 - n)); pen.circ(x, y, R, 56); pen.st(col, 4);
      if (z.up > 25) { pen.circ(x, y, r, 48); pen.st('#fff6dc', 3 + 3 * (1 - n));
        for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, c = Math.cos(a), s = Math.sin(a), q = 9 + 5 * (1 - n), o = K.cCatch * (.34 + .5 * n); pen.poly([[x + c * (o + 30) - s * q, y + s * (o + 30) + c * q], [x + c * o, y + s * o], [x + c * (o + 30) + s * q, y + s * (o + 30) - c * q]]); pen.fill('#fff6dc', .85); } }
    }
    if (z.how === 'rocket' && z.tx != null) { pen.circ(z.tx, z.ty, K.kBlast, 56); pen.fill(col, .16); pen.circ(z.tx, z.ty, K.kBlast, 56); pen.st(col, 5); } // where it will blow up, exactly as big as it hits
    if ((z.how === 'rocket' && z.tx != null) || (z.how === 'back' && z.hold > 0 && z.own && z.own.x != null)) {
      const [x, y] = z.how === 'rocket' ? [z.tx, z.ty] : [z.own.x, z.own.y], l = Math.hypot(x - z.x, y - z.y) || 1, ax = (x - z.x) / l, ay = (y - z.y) / l, w = K.cWide;
      pen.poly([[z.x - ay * w, z.y + ax * w], [x - ay * w, y + ax * w], [x + ay * w, y - ax * w], [z.x + ay * w, z.y - ax * w]]); pen.fill(col, .16);
      for (const s of [-1, 1]) { const b = w * s, c = (w - 3) * s; pen.poly([[z.x - ay * b, z.y + ax * b], [x - ay * b, y + ax * b], [x - ay * c, y + ax * c], [z.x - ay * c, z.y + ax * c]]); pen.fill(col, .8); }
    }
    pen.circ(z.x, z.y, size * k, 28); pen.fill('#0b0d18', .4 * k);
    if (z.how === 'shot' && Math.hypot(z.vx, z.vy) > 300 && z.h - size < K.wHead) {
      /* off the bat: a streak behind it, no longer than the way it has come */
      const v = Math.hypot(z.vx, z.vy) || 1, ax = z.vx / v, ay = z.vy / v, from = shotFrom.get(z) || (shotFrom.set(z, [z.x, z.y]), [z.x, z.y]), L = Math.min(z.home ? 420 : 260, Math.hypot(z.x - from[0], z.y - from[1])), W = z.home ? 20 : 13;
      const tail = (w, l) => pen.poly([[z.x - ay * w, z.y + ax * w], [z.x - ax * l, z.y - ay * l], [z.x + ay * w, z.y - ax * w]]); tail(W * 2, L * 1.5); pen.fill(z.home ? BM.cHot : BM.cRune, .35); tail(W, L); pen.fill(z.home ? '#ffd35a' : '#ffffff', .9);
    } else shotFrom.delete(z);
    if (z.how === 'rest') { pen.circ(z.x, z.y, size * 1.7, 36); pen.st(BM.cGlow, 3); }
    if (z.fuse > 0 && K.bomb) { const p = 1 - z.fuse / Math.max(.01, K.bFuse), beat = .5 + .5 * Math.sin(env.NOW * (8 + 22 * p)); pen.circ(z.x, z.y, K.kBlast, 64); pen.fill('#ff8a3a', .06 + .16 * p * beat); pen.circ(z.x, z.y, K.kBlast, 64); pen.st('#ffb25a', 2 + 3 * p); } /* the fuse: where it will blow up, beating faster */
    if (K.bomb && Math.round(K.eWay) === 3 && z.live && z.own && z.own.x != null && z.how !== 'slam' && z.how !== 'pull') { const near = Math.hypot(z.own.x - z.x, z.own.y - z.y) < K.eFar, sx = z.how === 'shot' && !z.on && z.tx != null ? z.tx : z.x, sy = z.how === 'shot' && !z.on && z.tx != null ? z.ty : z.y; pen.alpha = near ? .8 : .25; pen.circ(sx, sy, K.eNear, 48); pen.st('#8fe3ff', near ? 2.5 : 1.5, [10, 8]); pen.alpha = 1; } /* aim E inside this ring and he dashes to the bomb. Pale: too far away */
    if (z.how === 'slam' || z.how === 'pull' || z.ult > 0) {
      /* the ult holds its breath: the ring is there at once, whole, and only gets denser. Nothing closes in before the snap */
      const p = z.ult > 0 ? 1 - z.ult / Math.max(.01, K.rDrop + K.rWait) : z.how === 'slam' ? 0 : 1 - Math.max(0, z.pt) / Math.max(.01, K.rWait); pen.circ(z.x, z.y, K.rRing, 72); pen.fill('#6a4fd6', .1 + .2 * p * p); pen.circ(z.x, z.y, K.rRing, 72); pen.st(col, 5 + 3 * p);
    }
    return true;
  }
  /* while he winds up: what the bat would do with the ball if he let go right now, as it really will fly (Beebo.guess): the line changes while the ball falls, that is how the timing is learned.
     Orange the rocket, with the ring it blows up in. Gold a home run, violet a line drive, white straight up, grey a grounder. */
  const WAY = { rocket: '#ff9a2e', homer: '#ffd35a', arc: '#cdbcff', line: '#cdbcff', pop: '#ffffff', ground: '#b9b4a6' };
  function beeboAim(u, x, y, c, zones, pen) {
    const B = window.Beebo, C = u.bbC; if (!B || !BB.aim) return;
    const K = u.def.kit, d = Math.hypot(c.x - x, c.y - y) || 1, a = [(c.x - x) / d, (c.y - y) / d, d], out = B.out && B.out(u);
    if (C) {
      /* no ball out yet, and the cursor aims: the line a toss would get right now, thinner, so he can line it up before he throws */
      if (!out && K.wLine) { const f = Math.min(.999, C.t / K.wCharge), L = B.guess({ x: x + a[0] * 60, y: y + a[1] * 60, h: K.hOn ? K.sHigh : 90, s: K.qSize, vx: 0, vy: 0, vz: 0, v0: 1, how: K.hOn ? 'toss' : 'rest', hold: 0, hot: 0 }, K, a, f, { x, y, v: u.bbV }, B.wall), w = 1.5 + 2 * f, ax = a[0] * w, ay = a[1] * w; pen.alpha = .55; pen.poly([[L.x0 - ay, L.y0 + ax], [L.x - ay, L.y + ax], [L.x + ay, L.y - ax], [L.x0 + ay, L.y0 - ax]]); pen.fill(WAY.line, .8); pen.circ(L.x, L.y, 11, 16); pen.fill(WAY.line, .85); if (L.br) { pen.circ(L.x, L.y, L.br, 48); pen.st(WAY.line, 2.5); } pen.alpha = 1; return; }
      const near = out && B.inReach({ x, y }, [out], K); if (!near) return;
      const f = Math.min(.999, C.t / K.wCharge), L = B.guess(near, K, a, f, { x, y, v: u.bbV }, B.wall), col = WAY[L.how], w = 2.5 + 3 * f, P = L.path, rocket = L.how === 'rocket', high = L.up >= 20 || rocket;
      pen.alpha = .9;
      const until = high && !rocket ? P.findIndex((p, i) => i && p[2] <= (near.s || 24) + 1) : -1, Q = until > 1 ? P.slice(0, until + 1) : P;
      for (let i = 1; i < Q.length; i++) { if (high && !rocket && i % 3 === 0) continue; const [x0, y0] = Q[i - 1], [x1, y1] = Q[i], l = Math.hypot(x1 - x0, y1 - y0); if (l < 1) continue; const ax = (x1 - x0) / l * w, ay = (y1 - y0) / l * w; pen.poly([[x0 - ay, y0 + ax], [x1 - ay, y1 + ax], [x1 + ay, y1 - ax], [x0 + ay, y0 - ax]]); pen.fill(col, .85); }
      if (high) { pen.circ(L.x, L.y, L.br, 48); pen.fill(col, .12); pen.circ(L.x, L.y, L.br, 48); pen.st(col, 3.5); } else { const e = P[P.length - 1]; pen.circ(e[0], e[1], 13, 16); pen.fill(col, .9); }
      /* the ball is up: a ring round its spot comes down with it onto a fixed one. When they meet it is at the height of a home run */
      if (!K.wLine && near.h - near.s > 12 && near.how !== 'back') { pen.circ(near.x, near.y, 40, 32); pen.st('#ffffff', 2.5); pen.circ(near.x, near.y, Math.max(8, 40 + (L.h0 - 135) * .5), 40); pen.st(col, 5); }
      pen.alpha = 1; return;
    }
  }
  /* he has it: after a diving catch the ball in his mitt stays gold for as long as it is hot. Hit, it is over */
  const beeboCaught = e => { if (e.t > 0) hotTill.set(e.u.id, env.NOW + (e.t || 3)); };
  const beeboGone = e => hotTill.delete(e.u.id);
  /* a bounce: a few lumps of dust jump away from the spot and a little light with them */
  function beeboHop(e) { if (e.dx != null && !((e.s === 'bbthru' || e.s === 'bbbonk') && env.off && env.off('beebo', 'splinters'))) { woodHit(e.x, e.y, 70, e.dx, e.dy, 1 + .7 * (e.n || 0)); woodHit(e.x, e.y, 40, e.dx, e.dy, .8); } /* the ball meets somebody: the crack of the bat's own hit, thrown the way the ball goes */ if (env.kicks) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + Math.random(), v = 110 + Math.random() * 90; env.kicks.push({ x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 60 + Math.random() * 60, face: Math.random() * 6.28, s: 16 + Math.random() * 10, t: 0, life: .35 + Math.random() * .2 }); }
    if (!(env.off && env.off('beebo', 'splinters'))) for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; woodHit(e.x, e.y, 14, Math.cos(a), Math.sin(a), .6); } }
  return { woodHit, woodHits, beeboBomb, beeboRing, beeboAim, beeboHop, beeboPuff, beeboCaught, beeboGone };
};
