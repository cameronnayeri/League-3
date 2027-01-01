'use strict';
/* How Crow's W, the flashbang, looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/w.js.
   Ink black and electric blue like her shots, after the flash clips Cameron picked. Everything but the thin line behind the ball is drawn: people/Cameron/drawn/crowflash.js,
   whose top says what each sheet is and which clip it follows. This file plays them at the right place and time. The whole screen never goes white.
   The same in every style. Drawing only, on the game's clock */
(window.CrowFx ||= {}).w = env => {
  const { clamp, fx } = env, F = window.FX.get, D = env.paints, BLUE = '#3f8cff', WIDE = 150 /* the sheets are drawn for a flash this wide */;
  fx("Crow's flashbang", [
    ['cf.size', 'Size of the bang (1 is as wide as it stuns)', .88, .3, 2, .02, ' x'],
    ['cf.burn', 'The burnt spot stays', 1.3, 0, 5, .1, ' s'],
    ['cf.dust', 'Dust and smoke (0 is off)', 1, 0, 1, 1, ''],
    ['cf.light', 'Light on the street and houses', 2.2, 0, 6, .1, ' x']
  ]);
  env.drawnFor('crow', ['crowwring', 'crowwburn'], { low: 1 });
  env.drawnFor('crow', ['crowwball', 'crowwbang', 'crowwdust', 'crowwrise']);
  const LINE = D.palette('crow flashbang', { DEEP: '#1746ff', LIT: '#58c3ff', CORE: '#f5fcff' });
  let on = [], tosses = [], lines = [], later = [];
  env.wipe.push(() => { on = []; tosses = []; lines = []; later = []; });
  const show = (name, o) => env.drawn({ name, quick: 1, dx: 1, dy: 0, ...o }), wait = (t, f) => later.push({ t, f });

  /* how high the ball is, k from 0 to 1 on its way */
  const arc = k => 105 * (1 - k) + 34 * k + Math.sin(k * Math.PI) * 70;

  function react(e, mine, play) {
    /* both sounds are Smokey's for now: the flick of his lighter and the pop of his cigarette */
    if (e.s === 'crowwtoss') { play('flick', e.u); if (e.u) tosses.push({ u: e.u, t: 0, d: e.d || .1 }); return; }
    if (e.s !== 'crowwbang') return;
    play('cigpop', e);
    const { x, y } = e, size = (e.r || WIDE) / WIDE, soot = F('cf.burn'), from = env.NOW;
    on.push({ x, y, r: e.r || WIDE, t: 0 });
    show('crowwbang', { x, y, z: 78, near: 60, size: size * F('cf.size') });
    wait(.04, () => show('crowwring', { x, y, z: 5, lie: 1, size }));
    /* whole for most of its time, then drawing by drawing fainter */
    if (soot > 0) wait(.08, () => show('crowwburn', { x, y, z: 5, lie: 1, size, pick: 1, at: () => { const t = env.NOW - from, d = t < soot * .6 ? 0 : Math.floor((t - soot * .6) / (soot * .4) * 8); return d > 7 ? false : { x, y, z: 5, d }; } }));
    if (F('cf.dust')) { wait(.08, () => { show('crowwdust', { x, y, z: 5, big: 1, size }); show('crowwdust', { x, y, z: 5, near: 40, size }); }); wait(.2, () => show('crowwrise', { x, y, z: 6, size })); }
  }

  function air(z) {
    if (z.k !== 'crowwcan') return false;
    const at = q => [z.fx + (z.x - z.fx) * q, z.fy + (z.y - z.fy) * q, arc(q)], where = () => clamp(z.t / z.d, 0, 1);
    let q = lines.find(l => l.z === z);
    if (!q) {
      lines.push(q = { z, at, k: 0, seen: 0, left: 0 });
      show('crowwball', { x: z.fx, y: z.fy, z: 105, near: 30, stays: () => env.NOW - q.seen < .05, at: () => { if (env.NOW - q.seen > .05) return false; const [x, y, h] = at(where()); return { x, y, z: h }; } });
    }
    q.seen = env.NOW;
    q.k = where();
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

  /* the thin line the ball leaves: never quite straight, another one 25 times a second. Once it went off the line breaks up from its old end */
  function trail(q, dt) {
    const K = D.kit(), flying = env.NOW - q.seen < .05;
    if (!flying) q.left += dt;
    const gone = clamp(q.left / .16, 0, 1);
    if (gone >= 1) return false;
    if (!K || q.k <= 0) return true;
    D.use(LINE);
    const g = D.dice(1 + Math.floor(env.NOW * 25) % 97), from = Math.max(0, q.k - .8, q.k * gone), N = 14, P = Array.from({ length: N + 1 }, (_, i) => q.at(from + (q.k - from) * i / N)), C = P[N], up = (p, o) => (p[1] - C[1]) * D.STAND[o][1] + (p[2] - C[2]) * D.STAND[o][2];
    const V = P.map((p, i) => { const u = i / N, w = 5.5 * (1 - u) * (u > 0 ? 1 : .4) + 1.5; return [p[0] - C[0] + g(-w, w), up(p, 'v') + g(-w, w), (.5 + 3 * u) * (1 - gone) * g(.55, 1.25)]; });
    K.air.strip(1, C, D.STAND, V.map(([x, y, w]) => [x, y, w + 1.8]), D.C.DEEP, .9);
    K.air.strip(2, C, D.STAND, V, D.C.CORE);
    return true;
  }

  function tick(items, dt) {
  /* her free hand throws it: back, then out in front. There is no move for it yet */
    for (const q of tosses) {
      q.t += dt;
      const u = q.u, [x, y] = env.POS ? env.POS(u) : [u.x, u.y], k = clamp(q.t / .05, 0, 1) * clamp((q.d + .2 - q.t) / .12, 0, 1), f = clamp((q.t - q.d * .5) / Math.max(.05, q.d * .6), 0, 1);
      if (k > 0 && !u.dead) env.state(u).grip = { arm: 'L', to: [x + u.fx * (-10 + 85 * f) - u.fy * 34, y + u.fy * (-10 + 85 * f) + u.fx * 34, 135 - 25 * f], k, till: env.NOW + .1 };
    }
    tosses = tosses.filter(q => q.t < q.d + .2);
    later = later.filter(q => (q.t -= dt) > 0 || (q.f(), false));
    lines = lines.filter(q => trail(q, dt));
    /* the light is there at once and goes before the drawings do */
    for (const q of on) { const k = 1 - q.t / .3; env.light({ x: q.x, y: q.y, z: 90, r: q.r * 3, color: BLUE, power: F('cf.light') * k * k }); q.t += dt; }
    on = on.filter(q => q.t < .3);
  }
  return { react, air, ground, tick };
};
