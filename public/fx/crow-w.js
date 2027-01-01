'use strict';
/* How Crow's W, the flashbang, looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/w.js.
   A stand in until Cameron has picked its look: a small can that tumbles through the air, a ragged star of
   light that circles swallow, sparks that fly off in long arcs, and a gray puff. The whole screen never goes white.
   After Canaan, episode 3 (Sakugabooru 140996: the wedge of light, the fan of sparks, the gray puff) and Canaan, episode 12 (228492: the long arcs).
   The same in every style. Drawing only, on the game's clock */
(window.CrowFx ||= {}).w = env => {
  const { clamp, fx } = env, F = window.FX.get, D = env.paints, TAU = Math.PI * 2;
  fx("Crow's flashbang", [
    ['cf.size', 'Size of the star (1 is as wide as it stuns)', .95, .3, 2, .05, ' x'],
    ['cf.time', 'The star is gone after', .3, .1, 1, .02, ' s'],
    ['cf.sparks', 'Sparks', 26, 0, 60, 1, ''],
    ['cf.smoke', 'Smoke', 1, 0, 2, .05, ' x'],
    ['cf.light', 'Light on the street and houses', 2.2, 0, 6, .1, ' x']
  ]);
  const LOOK = D.palette('crow flashbang', { DEEP: '#ffab2e', LIT: '#ffe07a', CORE: '#fffdf2' }), SMOKE = D.palette('crow flashbang smoke', { DEEP: '#8f8c96', LIT: '#c3c0c8', CORE: '#efedf2' });
  let on = [], tosses = [];
  env.wipe.push(() => { on = []; tosses = []; });

  /* points far and near in turn, all different, so it is torn and not a badge */
  const star = (g, n, r, low) => D.shape(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * TAU + g(-.09, .09), d = i % 2 ? r * low * g(.8, 1.15) : r * (i % 4 ? g(.5, .72) : g(.82, 1));
    return [Math.cos(a) * d, Math.sin(a) * d * .86];
  }));

  /* how high the can is, k from 0 to 1 on its way */
  const arc = k => 105 * (1 - k) + 34 * k + Math.sin(k * Math.PI) * 70;

  function react(e, mine, play) {
    /* both sounds are Smokey's for now: the flick of his lighter and the pop of his cigarette */
    if (e.s === 'crowwtoss') { play('flick', e.u); if (e.u) tosses.push({ u: e.u, t: 0, d: e.d || .1 }); return; }
    if (e.s !== 'crowwbang') return;
    play('cigpop', e);
    const seed = 1 + Math.random() * 90, g = D.dice(seed), r = e.r * F('cf.size');
    on.push({
      x: e.x, y: e.y, r: e.r, seed, t: 0,
      big: star(g, 11, r, .42), mid: star(g, 10, r * .74, .4), core: star(g, 9, r * .5, .46),
      sparks: Array.from({ length: F('cf.sparks') }, () => ({ a: g(0, TAU), v: g(420, 1150), up: g(60, 460), life: g(.3, .66), w: g(3, 6), c: g() < .4 ? 'CORE' : g() < .6 ? 'LIT' : 'DEEP' })),
      smoke: Array.from({ length: 6 }, (_, i) => {
        const R = g(.2, .34) * r, P = Array.from({ length: 8 }, (_, j) => { const a = (j / 8) * TAU, d = R * g(.72, 1.1); return [Math.cos(a) * d, Math.sin(a) * d * .8, j % 3 ? 1 : 0]; });
        return { a: (i / 6) * TAU + g(-.3, .3), d: g(.16, .46) * r, late: g(0, .07), S: D.shape(P), in: D.shape(P.map(([x, y, c]) => [x * .66 + R * .1, y * .6 + R * .2, c])) };
      })
    });
  }

  function air(z) {
    if (z.k !== 'crowwcan') return false;
    const K = D.kit();
    if (!K) return true;
    D.use(LOOK);
    const k = clamp(z.t / z.d, 0, 1), at = q => [z.fx + (z.x - z.fx) * q, z.fy + (z.y - z.fy) * q, arc(q)];
    const C = at(k), b = D.turned(D.STAND, -Math.sign(z.x - z.fx || 1) * z.t * 21), box = (L, l, w, c, x = 0) => K.top.strip(L, C, b, [[x - l, 0, w], [x + l, 0, w]], c);
    /* a short thin trail, so that the eye finds something this small */
    for (let i = 1; i < 6; i++) {
      const A = at(Math.max(0, k - i * .05)), B = at(Math.max(0, k - (i - 1) * .05)), dx = B[0] - A[0], dy = (B[1] - A[1]) * .6 + (B[2] - A[2]) * .8;
      K.air.strip(1, A, D.STAND, [[0, 0, 6 - i], [dx, dy, 7 - i]], D.C.LIT, .5 - i * .08);
    }
    box(3, 19, 12, '#0c0f1a');
    box(4, 16, 9, '#39415a');
    box(5, 4, 9, '#3d7bff');
    box(4, 4, 5, '#c9d2e6', 20);
    return true;
  }

  function ground(z, col) {
    if (z.k !== 'crowwcan') return false;
    const pen = env.pen, k = clamp(z.t / z.d, 0, 1);
    pen.circ(z.x, z.y, z.r, 48);
    pen.st(col, 2.5);
    pen.circ(z.x, z.y, z.r * k, 48);
    pen.fill(col, .22);
    return true;
  }

  function bang(q) {
    const K = D.kit();
    if (!K) return;
    D.use(LOOK);
    const C = [q.x, q.y - 45, 118], N = [q.x, q.y - 80 * Math.cos(env.PITCH), 70 + 80 * Math.sin(env.PITCH)] /* sparks fly in front of everybody */, G = [q.x, q.y, 5], all = F('cf.time'), t = q.t;
    /* the light goes first */
    const lit = clamp(1 - t / (all * .9), 0, 1);
    if (lit > 0) {
      env.light({ x: q.x, y: q.y, z: 90, r: q.r * 3.2, color: '#ffe9b0', power: F('cf.light') * lit * lit });
      K.air.round(0, C, D.STAND, q.r * 1.5, D.C.LIT, .55 * lit, 1, .1);
    }
    /* the edge of what it stuns, thin and gone at once */
    const ring = clamp(t / .28, 0, 1);
    if (ring < 1) K.low.strip(2, G, D.GROUND, Array.from({ length: 57 }, (_, i) => { const a = (i / 56) * TAU, w = 7 * (1 - ring); return [Math.cos(a) * (q.r - w), Math.sin(a) * (q.r - w), w]; }), D.C.LIT, .9);
    /* smoke: behind the star, and what is left after it */
    const much = F('cf.smoke');
    D.use(SMOKE);
    for (const s of q.smoke) {
      const m = t - .05 - s.late;
      if (m <= 0 || much <= 0) continue;
      const go = 1 - Math.exp(-7 * m), d = s.d * (.5 + .9 * go), A = [q.x + Math.cos(s.a) * d, q.y + Math.sin(s.a) * d * .7, 44 + m * 46], k = clamp((m - .22) / .5, 0, 1);
      D.engulf(A, D.STAND, [[s.S, 'DEEP'], [s.in, 'LIT']], q.seed + s.a, k, { from: [0, -1], where: { s: much * (.45 + .55 * go) } });
    }
    D.use(LOOK);
    /* the star is there at once, stays whole for a blink, then the circles take it */
    if (t < all) {
      const s = t < .034 ? .72 : 1 + .06 * (t / all), k = clamp((t - .07) / (all - .07), 0, 1);
      D.engulf(C, D.STAND, [[q.big, 'DEEP'], [q.mid, 'LIT'], [q.core, 'CORE']], q.seed, k, { where: { s } });
    }
    /* sparks: each a thin line along its own arc, heavy in front */
    for (const p of q.sparks) {
      if (t >= p.life) continue;
      const at = m => { const d = (p.v * (1 - Math.exp(-5 * m))) / 5; return [Math.cos(p.a) * d, Math.sin(p.a) * d * .62 + (p.up * m - 620 * m * m) * .78]; };
      const k = t / p.life, back = .08 + .06 * (1 - k);
      K.top.strip(6, N, D.STAND, Array.from({ length: 6 }, (_, i) => { const [x, y] = at(Math.max(0, t - back * (1 - i / 5))); return [x, y, p.w * (i / 5) * (1 - k * k)]; }), D.C[p.c]);
    }
  }

  function tick(items, dt) {
    /* her free hand throws it: back, then out in front. There is no move for it yet */
    for (const q of tosses) {
      q.t += dt;
      const u = q.u, [x, y] = env.POS ? env.POS(u) : [u.x, u.y], k = clamp(q.t / .05, 0, 1) * clamp((q.d + .2 - q.t) / .12, 0, 1), f = clamp((q.t - q.d * .5) / Math.max(.05, q.d * .6), 0, 1);
      if (k > 0 && !u.dead) env.state(u).grip = { arm: 'L', to: [x + u.fx * (-10 + 85 * f) - u.fy * 34, y + u.fy * (-10 + 85 * f) + u.fx * 34, 135 - 25 * f], k, till: env.NOW + .1 };
    }
    tosses = tosses.filter(q => q.t < q.d + .2);
    for (const q of on) { bang(q); q.t += dt; }
    on = on.filter(q => q.t < 1);
  }
  return { react, air, ground, tick };
};
