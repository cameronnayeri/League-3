'use strict';

/* Beebo: where his bat lands. A few cream splinters of light thrown the way the bat went, one of them red like its stripe, gone in a tenth of a second. Nothing hangs in the air behind the bat.
   Drawing only. world.js makes this once and gives it env, what the files share. The return at the end is what the others may use */
(window.Effects ||= {}).beebo = env => {
  const { fx, set, glow, R } = env;
  fx('Beebo: where the bat lands', [['bb.size', 'Size', 104, 0, 200, 1, ' units'], ['bb.time', 'How long it stays', .12, .03, .5, .01, ' s'], ['bb.wide', 'How wide the splinters are', 1, .2, 3, .05, ' x'], ['bb.open', 'How far they fan out', 34, 0, 90, 1, ' degrees'], ['bb.cCream', 'Cream', '#fff1cf', 0, 0, 0, 'color'], ['bb.cRed', 'Red', '#e23b2b', 0, 0, 0, 'color']]);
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

  function woodHits(dt, items) {
    if (!hits.length) return;
    const m = build();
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

  /* ---------- the bomb ---------- */
  fx('Beebo: the bomb', [['bm.ring', 'Timing ring on the street', 1, 0, 1, 1, ''], ['bm.size', 'Size', 1, .5, 2.5, .05, ' x'], ['bm.trail', 'Trail when it flies', 1, 0, 1, 1, ''], ['bm.cBody', 'Bomb', '#2b2f45', 0, 0, 0, 'color'], ['bm.cBand', 'Stripe', '#ff5a3c', 0, 0, 0, 'color'], ['bm.cSpark', 'Fuse', '#ffd35a', 0, 0, 0, 'color']]);
  const BM = set('bm'), B = { v: -1 };
  function ball() {
    if (B.v === env.fxVer) return B;
    for (const m of [B.body, B.spark, B.puff]) if (m) R.drop(m);
    B.v = env.fxVer;
    const { Geo, hex, TX } = env, g = Geo(), no = [0, 0], N = 10, M = 7, at = (i, j) => { const a = i / N * 6.2832, b = j / M * 3.1416; return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; };
    const paint = (A, C, D, c) => { const n = [0, 1, 2].map(i => (A[i] + C[i] + D[i]) / 3), k = .8 + .5 * Math.max(-.3, n[0] * -.45 + n[1] * -.55 + n[2] * .7); g.tri(A, C, D, no, no, no, hex(c).map(x => Math.min(1, x * k)), -2); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1), col = j === 3 ? BM.cBand : BM.cBody; if (j < M - 1) paint(a, d, c, col); if (j) paint(a, c, b, col); }
    for (let i = 0; i < 6; i++) { const p = (q, z) => [Math.cos(q * 1.0472) * .28, Math.sin(q * 1.0472) * .28, z]; paint(p(i, .9), p(i + 1, .9), p(i + 1, 1.22), '#c9b48a'); paint(p(i, .9), p(i + 1, 1.22), p(i, 1.22), '#c9b48a'); paint(p(i, 1.22), p(i + 1, 1.22), [0, 0, 1.22], '#c9b48a'); }
    B.body = R.mesh([{ v: g.v, tex: TX.white }]);
    const star = c => glow([[0, 0, 1], [.7, 0, 0], [0, .7, 0], [-.7, 0, 0], [0, -.7, 0], [0, 0, -.6]], [[0, 1, 2, c], [0, 2, 3, c], [0, 3, 4, c], [0, 4, 1, c], [5, 2, 1, c], [5, 3, 2, c], [5, 4, 3, c], [5, 1, 4, c]]);
    B.spark = star(BM.cSpark); B.puff = star(BM.cBand);
    return B;
  }
  const past = new WeakMap();
  function beeboBomb(z, items) {
    const m = ball(), s = z.own && z.own.def ? z.own.def.kit.qSize : 24, r = s * BM.size, T = env.NOW, hot = 0, spin = z.age * (z.how === 'toss' ? 5 : 16);
    items.push({ model: m.body, x: z.x, y: z.y, z: z.h, face: env.faceOf(z.vx || 0, z.vy || 1), roll: spin, scale: r * (1 + hot * .12), ink: env.INK });
    items.push({ model: m.spark, x: z.x, y: z.y, z: z.h + r * 1.35, face: T * 20, scale: r * (.34 + .16 * Math.sin(T * 55)) });
    const L = past.get(z) || []; past.set(z, L); if (z.how === 'toss' || z.how === 'rest' || !BM.trail) { L.length = 0; return; }
    const l = L[L.length - 1]; if (!l || Math.hypot(l[0] - z.x, l[1] - z.y, l[2] - z.h) > 16) L.push([z.x, z.y, z.h, T]); while (L.length && T - L[0][3] > .16) L.shift();
    for (const [x, y, h, t] of L) items.push({ model: m.puff, x, y, z: h, face: t * 9, scale: r * .55 * (1 - (T - t) / .17) + .01 });
  }
  /* on the street: its shadow, and the beat. A white ring where the bomb is, and one that closes on it: when they meet, it is at his bat. Orange for the first time (a drive),
     blue for the hop (a lob), and bright while a swing started now would be clean. A lob shows where it lands, and closes the same way for the second hit */
  const TELL = { 1: '#ff9a3c', 2: '#6fb6ff', 3: '#5cff7a', ult: '#c77dff' };
  function beeboRing(z, pen) {
    const K = Moba.CHAMPS.beebo.kit, own = z.own && z.own.def ? z.own.def.kit : K, k = Math.max(.35, 1 - z.h / 700);
    pen.circ(z.x, z.y, 24 * k, 20); pen.fill('#0b0d18', .45 * k);
    if (!BM.ring) return true;
    const close = (x, y, r, left, c, clean) => { pen.circ(x, y, r, 40); pen.st('#ffffff', 2); if (left > -clean) { pen.circ(x, y, r * (1 + Math.max(0, left) * 2.4), 40); pen.st(c, Math.abs(left) <= clean ? 7 : 4); } };
    if (z.how === 'toss') { const one = z.age <= own.qBeat1 + own.wSloppy, beat = one ? own.qBeat1 : own.qBeat2; close(z.x, z.y, 40, beat - own.wWait - z.age, TELL[one ? 1 : 2], own.wClean); }
    if (z.how === 'lob') { if (z.ult) { pen.circ(z.tx, z.ty, z.r, 56); pen.fill(TELL.ult, .12); pen.circ(z.tx, z.ty, z.r, 56); pen.st(TELL.ult, 5); } else if (z.twice) { pen.circ(z.tx, z.ty, z.r, 40); pen.st('#ffffff', 2); } else close(z.tx, z.ty, z.r, z.T - z.lt - own.wWait - own.pClean / 2, TELL[3], own.pClean / 2); }
    if (z.how === 'pull') { pen.circ(z.x, z.y, z.r * Math.max(.1, z.pt / own.rPull), 56); pen.st(TELL.ult, 6); }
    return true;
  }
  /* it goes off: a flash, and lumps thrown out from the middle */
  function beeboBoom(e) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + .3; woodHit(e.x, e.y, 40, Math.cos(a), Math.sin(a), 1.5); } env.light && env.light({ x: e.x, y: e.y, z: 80, r: 420, color: '#ff9a3c', power: 1.4 }); }

  return { woodHit, woodHits, beeboBomb, beeboRing, beeboBoom };
};
