'use strict';
/* How Crow's R looks and sounds: simple stand ins until it gets a drawing of its own. What belongs in here is explained at the top of public/fx/crow-kit.js,
   its rules are in public/crow/r.js.
     over her head   one brass bullet for every shot left while the special one is in, and that one last: bigger and blue. For everybody
     ready           her gun glows blue and the blue bullet beats, as long as the special one is next
     fired           the flash, bullet and hit of her normal shot (fx/crow-cel.js, from Cameron's picked clips, the blue ones are 16, 17, 23 and 27), larger, with a streak of blue
   Every sound is borrowed: the pump of Snorkel's gun for the clack, and her sniper */
(window.CrowFx ||= {}).r = env => {
  const { R, Geo, TX, hex, fx, set, clamp, RAD } = env;
  fx('Crow R: last bullet', [
    ['crr.size', 'Size of the bullets over her head', 40, 10, 80, 1, ' units'],
    ['crr.big', 'The special one is larger', 1.45, 1, 3, .05, ' x'],
    ['crr.gap', 'Space between them', 24, 8, 60, 1, ' units'],
    ['crr.up', 'Higher or lower', 6, -80, 120, 1, ' units'],
    ['crr.glow', 'Glow of the gun', 1, 0, 3, .1, ' x'],
    ['crr.shot', 'Size of the big shot', 1.7, .5, 4, .1, ' x']
  ]);
  const S = set('crr'), BLUE = '#3f8cff', INK = { width: 3, color: '#1c1424' }, FLAT = 52 * RAD;

  /* a bullet, one unit high and standing up, light from the top left. cols: the case and the tip, each [lit, shade] */
  const bulletOf = (body, tip) => {
    const g = Geo(), N = 10, no = [0, 0];
    const rows = [[-.5, 0], [-.5, .2], [-.43, .2], [-.43, .165], [.12, .165], [.12, .145], [.32, .11], [.45, .05], [.5, 0]];
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) {
      const at = (i, j) => { const a = i / N * Math.PI * 2; return [Math.cos(a) * rows[j][1], Math.sin(a) * rows[j][1], rows[j][0]]; };
      const m = (i + .5) / N * Math.PI * 2, col = hex((j < 4 ? body : tip)[Math.cos(m) < .35 ? 0 : 1]), a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      g.tri(a, b, c, no, no, no, col, -2); g.tri(a, c, d, no, no, no, col, -2);
    }
    return R.mesh([{ v: g.v, tex: TX.white, glow: true }]);
  };
  const BRASS = bulletOf(['#ffcf6b', '#c98a2e'], ['#e9a765', '#a8642f']), LAST = bulletOf(['#5aa0ff', '#2a62d8'], ['#eaf3ff', '#9cc4ff']);
  const STAR = env.starOf('#ffffff', BLUE), STREAK = env.glow([[0, .5, 0], [-.5, 0, 0], [.5, 0, 0], [0, -.5, 0]], [[0, 1, 2, '#e8f2ff'], [3, 2, 1, BLUE]]);
  STAR.soft = STREAK.soft = true;

  let since = new Map(); // when her gun began to glow
  let streaks = [];
  env.wipe.push(() => { since.clear(); streaks = []; });
  const loaded = u => u.key === 'crow' && u.crL > 0 && !u.dead, next = u => loaded(u) && u.crN === 1 && !(u.crT > 0);
  const muzzle = (u, x, y) => { const s = env.ST.get(u.id), p = s && s.tips && s.tips.muzzle; return p && Math.hypot(p[0] - x, p[1] - y) < 220 ? p : [x + u.fx * 90, y + u.fy * 90, 95]; };

  return {
    react(e, mine, play) {
      const u = e.u, loud = mine ? 1 : .9;
      if (e.s === 'crowload6') play('spump', u, 1.25, .6);
      if (e.s === 'crowcock') { play('spump', u, .8, 1.7 * loud); since.set(u.id, env.NOW); }
      if (e.s === 'crowlast') {
        const [x, y] = (env.POS && env.POS(u)) || [u.x, u.y], [X, Y, Z] = muzzle(u, x, y), l = Math.hypot(e.x - X, e.y - Y) || 1, dx = (e.x - X) / l, dy = (e.y - Y) / l, size = S.shot;
        play('ssnipe', u, .9, loud);
        env.drawn({ name: 'crowflb', quick: 1, x: X, y: Y, z: Z, dx, dy, turn: 1, near: 60, size: .82 * size });
        env.light({ x: X, y: Y, z: 90, r: 520, color: BLUE, power: 2.2 });
        streaks.push({ t: env.NOW, x: X, y: Y, z: Z, dx, dy, l });
      }
      if (e.s === 'crowlasthit') {
        play('ssnipehit', e, .9, loud);
        const [x, y] = (env.POS && env.POS(u)) || [u.x, u.y], l = Math.hypot(e.x - x, e.y - y) || 1;
        env.drawn({ name: 'crowhita', quick: 1, x: e.x, y: e.y, z: 88, dx: (e.x - x) / l, dy: (e.y - y) / l, turn: 1, near: 90, size: .9 * S.shot });
        env.light({ x: e.x, y: e.y, z: 90, r: 420, color: BLUE, power: 1.8 });
      }
      if (e.s === 'crowagain' && mine) play('cready');
    },
    tick(items, dt, o) {
      const now = env.NOW;
      for (const u of o.units) {
        if (!loaded(u)) { since.delete(u.id); continue; }
        const [x, y] = o.pos(u);
        if (!o.sees(x, y)) continue;
        const ready = next(u), n = u.crT > 0 ? 1 : Math.max(1, u.crN), size = S.size, gap = S.gap, big = S.big, at = o.mount(u, x, y, size * big / 2 + S.up, 26);
        if (ready && !since.has(u.id)) since.set(u.id, now);
        if (!ready) since.delete(u.id);
        const t = ready ? now - since.get(u.id) : 0, beat = ready ? 1 + .35 * Math.exp(-t * 7) + .1 * Math.sin(t * 12) : 1;
        /* the special one is the last on the right, they go from the left */
        for (let i = 0; i < n; i++) {
          const last = i === n - 1;
          items.push({ model: last ? LAST : BRASS, x: at.x + (i - (n - 1) / 2) * gap + (last && n > 1 ? gap * .25 : 0), y: at.y, z: at.z, face: 0, scale: size * (last ? big * beat : 1), lean: [0, 1, FLAT], ink: INK });
        }
        if (!ready) continue;
        const [X, Y, Z] = muzzle(u, x, y), k = S.glow * (1 + 1.4 * Math.exp(-t * 6)) * (1 + .15 * Math.sin(now * 17));
        items.push({ model: STAR, x: X, y: Y, z: Z, face: now * 3, scale: 2.2 * k });
        env.light({ x: X, y: Y, z: 90, r: 300, color: BLUE, power: Math.min(2.4, 1.3 * k) });
      }
      /* the way the bullet went: thinner and gone in a moment */
      streaks = streaks.filter(s => now >= s.t && now - s.t < .22);
      for (const s of streaks) { const k = clamp((now - s.t) / .22, 0, 1), from = s.l * k * .6, l = s.l - from; items.push({ model: STREAK, x: s.x + s.dx * (from + l / 2), y: s.y + s.dy * (from + l / 2), z: s.z, face: env.faceOf(s.dx, s.dy), size: [26 * S.shot * (1 - k), l, 1], scale: 1 }); }
    }
  };
};
