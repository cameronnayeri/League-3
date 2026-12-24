'use strict';
/* Drunk's abilities, as little as it takes to see what hits: everything is one amber lump or line. Real effects come later.
     drunk(e)                  takes her show events, true when it needs nothing else
     boozeShot(s, q, items)    every picture: her Q (`booze`) and her basic attack while they fly
     drinking(dt, items, ...)  every picture: the ropes of her R, drops falling off somebody with the poison of her other R, and a drop now and then off somebody with her W
   The circle of R, the box of E and the line of W are the plain marks of game.js (v in the events). Drawing only */
(window.Effects ||= {}).drunk = env => {
  const { lumpOf, puff, fx } = env;
  const F = window.FX.get;
  /* her walk (public/tipsy.js). The numbers start where FEEL has them */
  const T = Tipsy.FEEL;
  fx("Drunk's walk", [['dr.pace', 'Steps a second', T.pace, .5, 5, .1, ''], ['dr.stride', 'Length of a step on the street', T.stride, 30, 160, 2, ' units'], ['dr.sway', 'Body wanders to each side', T.sway, 0, 30, 1, ' units'], ['dr.lean', 'She tips over with it', T.lean, 0, 30, 1, ' degrees'], ['dr.swing', 'Turns after a new direction', T.swing, .6, 5, .05, ''], ['dr.settle', 'Steady after a turn', T.settle, .1, .95, .05, ''],
    ['dr.carry', 'Keeps going the old way', T.carry, 0, 1.5, .05, ''], ['dr.trips', 'Trips once in (0 never)', T.trips, 0, 20, 1, ' steps'], ['dr.trip', 'How hard she trips', T.trip, 0, 2, .05, ''], ['dr.messy', 'Uneven steps', T.messy, 0, 2, .05, ''], ['dr.loose', 'Loose arms and head', T.loose, 0, 2, .05, ''], ['dr.hop', 'Bounce between steps', T.hop, 0, 40, 1, ' units']]);
  env.tipsySet = () => { const o = {}; for (const k in T) o[k] = F('dr.' + k); return o; };
  const BOOZE = lumpOf('#ffd98a', '#d98a1e', true);
  BOOZE.soft = true;
  let ropes = [];
  const sick = new Map(); // who has the poison of her other R, and until when
  env.wipe.push(() => {
    ropes = [];
    sick.clear();
  });

  function drunk(e) {
    if (e.s === 'drunktie') {
      ropes = ropes.filter(q => q.t.id !== e.t?.id);
      if (e.t && e.t.x != null) ropes.push({ u: e.u, t: e.t, end: env.NOW + e.d + .1 });
      return true;
    }
    if (e.s === 'drunkpoison') {
      if (e.t && e.t.x != null) sick.set(e.t.id, env.NOW + e.d);
      return true;
    }
    if (e.s === 'drunksnap') {
      ropes = ropes.filter(q => q.t.id !== e.t?.id);
      return true;
    }
    if (e.s === 'drunkyank') {
      for (const q of ropes) if (q.u.id === e.u.id) q.end = env.NOW + .2; // until they have arrived
      return true;
    }
    return false; // the plain marks
  }

  /* the Q is as wide as what it heals, low over the street and three lumps long. The basic attack is one small drop */
  function boozeShot(s, q, items) {
    if (s.k === 'auto') return void items.push({ ...q, model: BOOZE, z: 95, scale: .8 });
    const w = s.w / 7;
    const l = Math.hypot(s.dx, s.dy) || 1;
    for (const [back, k] of [[0, 1], [50, .7], [90, .45]]) {
      items.push({ ...q, x: q.x - (s.dx / l) * back, y: q.y - (s.dy / l) * back, model: BOOZE, z: 26, size: [w * k, w * k * .5, 2.2 * k] });
    }
  }

  let drop = 0;
  function drinking(dt, items, units, pos) {
    const here = new Set(units);
    ropes = ropes.filter(q => env.NOW < q.end && !q.u.dead && !q.t.dead);
    for (const q of ropes) {
      if (!here.has(q.u) || !here.has(q.t)) continue;
      const [ax, ay] = pos(q.u);
      const [bx, by] = pos(q.t);
      const d = Math.hypot(bx - ax, by - ay) || 1;
      items.push({ model: BOOZE, x: (ax + bx) / 2, y: (ay + by) / 2, z: 80, face: Math.atan2(ax - bx, by - ay), size: [.55, d / 19, .55] });
    }
    if ((drop -= dt) > 0) return;
    drop = .25;
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      if (u.dead || env.NOW > sick.get(u.id)) sick.delete(u.id);
      if (u.dead) continue;
      const [x, y] = pos(u);
      const a = Math.random() * 6.283;
      /* poisoned: drops fall off them. With her W: they rise */
      if (sick.has(u.id)) puff(BOOZE, x + Math.cos(a) * 45, y + Math.sin(a) * 45, 120, { vz: -130, a: .7, b: .2, life: .7 });
      if (!(u.pep > 0)) continue;
      puff(BOOZE, x + Math.cos(a) * 40, y + Math.sin(a) * 40, 30, { vz: 110, a: .5, b: .1, life: .6 });
    }
  }
  return { drunk, boozeShot, drinking };
};
