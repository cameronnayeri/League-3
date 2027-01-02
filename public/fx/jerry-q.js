'use strict';
/* How Jerry's Q looks and sounds in his second kit. What belongs in here is explained at the top of public/fx/jerry-kit.js, its rules are in public/jerry/q.js.
   Everything is drawn by hand, drawing by drawing, in people/Cameron/drawn/jerryq.js, where the references are named too. The same in every style and for all three ways it can work:
     jqoil in flight, jqrest while it waits for the second press, jqhit when it lands on somebody, jqlit when it lights, jqfire in flight, jqboom at the end.
   Sounds are his own from the first kit. Drawing only */
(window.JerryFx ||= {}).q = env => {
  const HIGH = 80 /* how high it flies */, OIL = 214, FIRE = 190 /* how long the two are drawn, behind their front */, EDGE = 150 /* from the middle of jqboom to its edge */, D = env.paints;
  env.drawnFor('smokey', ['jqoil', 'jqrest', 'jqhit', 'jqlit', 'jqfire', 'jqboom']);
  let live = new Map();
  env.wipe.push(() => { live = new Map(); });
  const once = (name, x, y, [dx, dy], size = 1, near = 30, z = HIGH) => env.drawn({ name, x, y, z, dx, dy, turn: 1, size, near, quick: 1 });
  /* events do not say which way it flew, so ask the shot that was seen last near there */
  const wayAt = e => { let best = null, far = 260; for (const q of live.values()) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (env.NOW - q.at < .5 && d < far) best = q, far = d; } return best ? [best.dx, best.dy] : e.u ? [e.x - e.u.x || 1, e.y - e.u.y] : [1, 0]; };
  /* shows name for as long as q is seen and has it. long: it is pulled out behind it and never longer than the way it has come */
  const fly = (q, name, long) => { if (q.name === name || q.name === '') return; q.name = name; env.drawn({ name, x: q.x, y: q.y, z: HIGH, dx: q.dx, dy: q.dy, turn: 1, near: 20, stays: () => q.name === name && env.NOW - q.at < .05, at: () => { if (!long) return { x: q.x, y: q.y, z: HIGH + 5 * Math.sin(env.NOW * 3.1) }; const b = D.along(q.dx, q.dy); return { x: q.x, y: q.y, z: HIGH, b: { ...b, u: b.u.map(v => v * q.long), dry: true } }; } }); };
  return {
    react(e, mine, play) {
      if (/^jerryq(hit|lit|boom)$/.test(e.s)) for (const q of live.values()) if (Math.hypot(q.x - e.x, q.y - e.y) < 200 && q.fire === (e.s === 'jerryqboom')) q.name = ''; // what flew is gone in the same picture
      if (e.s === 'jerryqthrow') play('lob', e.u);
      if (e.s === 'jerryqhit') { const d = wayAt(e), l = Math.hypot(...d) || 1; once('jqhit', e.x + d[0] / l * 35, e.y + d[1] / l * 35, d, 1.4, 95); /* in front of whoever it hits, and out behind them */ play('splash', e, 1.25, .7); }
      if (e.s === 'jerryqlit') { once('jqlit', e.x, e.y, [e.dx, e.dy]); play('ignite', e); }
      if (e.s === 'jerryqboom') { once('jqboom', e.x, e.y, wayAt(e), e.r / EDGE, 60, 45 /* lower, so it covers the circle it hurts */); play('cigpop', e); }
    },
    shot(s, items, x, y, dx, dy) {
      const fire = s.k === 'jerryqfire'; if (!fire && s.k !== 'jerryqoil') return false;
      let q = live.get(s.id); const dt = Math.max(env.FDT || 0, 0);
      if (!q || q.fire !== fire) live.set(s.id, q = { x, y, went: 0, fast: 1, long: .3, fire });
      const step = Math.hypot(x - q.x, y - q.y); q.went += step;
      /* other pages only know where it is: it waits when it has stopped moving */
      if (dt > 0) q.fast += ((step / dt > 90 ? 1 : 0) - q.fast) * Math.min(1, dt * 16);
      Object.assign(q, { x, y, at: env.NOW }); if (step > .5 || !q.dx && !q.dy) { q.dx = dx; q.dy = dy; }
      q.long = Math.min(1, (q.went + 40) / (fire ? FIRE : OIL)) * (fire ? 1 : .25 + .75 * q.fast);
      if (fire) { fly(q, 'jqfire', FIRE); env.light({ x, y, z: 60, r: 240, color: '#ff6a1e', power: .7 }); }
      else if (q.fast < .2) fly(q, 'jqrest'); else if (q.name !== 'jqrest' || q.fast > .6) fly(q, 'jqoil', OIL);
      return true;
    },
    tick() { for (const [id, q] of live) if (env.NOW - q.at > .6) live.delete(id); }
  };
};
