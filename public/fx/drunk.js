'use strict';
/* Drunk's effects: liquor. The drawings are made by people/Cameron/drawn/drunk.js (one drawing at a time, 25 a second) and played by fx/drawn.js. Here is what plays when, and who it goes along with.
     drunk(e)                             takes her show events, true when the plain marks of game.js must not come too
     drunkHit(u, t)                       her basic attack lands
     boozeShot(s, { dx, dy, al })         every picture: her Q (`booze`) and her basic attack while they fly
     drinking(dt, units, pos)             every picture: the drink round an ally with her W, Tipsy round her own feet, and what is due
   She has one look, the same in Current, style 2 and style 5. Drawing only */
(window.Effects ||= {}).drunk = env => {
  const { fx, clamp, PITCH } = env;
  const F = window.FX.get;
  /* her walk (public/tipsy.js). The numbers start where FEEL has them */
  const T = Tipsy.FEEL;
  fx("Drunk's walk", [['dr.sway', 'Body wanders to each side', T.sway, 0, 30, 1, ' units'], ['dr.lean', 'She tips over with it', T.lean, 0, 30, 1, ' degrees'], ['dr.swing', 'Turns after a new direction', T.swing, .6, 5, .05, ''], ['dr.settle', 'Steady after a turn', T.settle, .1, .95, .05, ''],
    ['dr.carry', 'Keeps going the old way', T.carry, 0, 1.5, .05, ''], ['dr.trips', 'Trips once in (0 never)', T.trips, 0, 20, 1, ' steps'], ['dr.trip', 'How hard she trips', T.trip, 0, 2, .05, ''], ['dr.messy', 'Uneven steps', T.messy, 0, 2, .05, ''], ['dr.loose', 'Loose arms and head', T.loose, 0, 2, .05, ''], ['dr.steps', 'Quickness of her steps', T.steps, .5, 2, .05, '']]);
  env.tipsySet = () => { const o = {}; for (const k in T) o[k] = F('dr.' + k); return o; };
  const SHEETS = ['drunkorb', 'drunkheal', 'drunktoss', 'drunksplash', 'drunkgulp', 'drunkbuff', 'drunkkick', 'drunkstruck', 'drunkdrip', 'drunkring', 'drunkpool', 'drunkrope', 'drunkbind', 'drunkflick', 'drunkdrop', 'drunktip', 'drunkflood', 'drunkcling', 'drunkpuddle', 'drunkblot'];
  const LIGHT = '#ffb43a';
  const CHEST = 84;
  let ropes = [];
  let due = []; // [when, what]
  let frame = 0;
  const seen = new Map(); // who is on the screen: id -> { u, x, y, frame }
  const flying = new Map(); // shots
  const sick = new Map(); // who has the poison of her R: id -> { end, from, x, y, t }, the last three are the last spot they dripped on
  const on = new Map(); // id -> what goes round them just now
  env.wipe.push(() => { ropes = []; due = []; seen.clear(); for (const q of flying.values()) if (q.told) q.told.quiet(); flying.clear(); on.clear(); sick.clear(); for (const id of [...strain.keys()]) slack(id); });

  const wait = (s, f) => due.push([env.NOW + s, f]);
  const spotOf = u => { const p = u && seen.get(u.id); return p && frame - p.frame < 2 ? p : null; };
  const hand = u => {
    const s = env.ST.get(u.id);
    const p = spotOf(u) || u;
    return (s && s.tips && s.tips.handR) || [p.x + u.fx * 40, p.y + u.fy * 40, 100];
  };
  /* goes along with somebody, z over the street. Not drawn while they are not on the screen */
  const along = (u, z, size) => () => { const p = spotOf(u); return p && { x: p.x, y: p.y, z, size: size && size() }; };
  /* round a body: the half in front of them and the half behind */
  const round = (name, u, z, { stays, size } = {}) => {
    const o = { name, x: 0, y: 0, dx: 1, dy: 0, at: along(u, z, size), stays };
    env.drawn({ ...o, big: 1 });
    env.drawn({ ...o, near: 200 }); // up to the head, which is that much closer to the camera than the feet
  };
  /* from A to B, for a drawing that is 400 long: as long as it has to be, never thicker, and always facing the camera */
  const CAM = [0, -Math.cos(PITCH), Math.sin(PITCH)];
  const between = (A, B, fat = 1) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const v = [CAM[1] * d[2] - CAM[2] * d[1], CAM[2] * d[0], -CAM[1] * d[0]];
    const l = (Math.hypot(...v) || 1) * (d[0] < 0 ? -1 : 1);
    return { x: A[0], y: A[1], z: A[2], b: { u: d.map(q => q / 400), v: v.map(q => (q / l) * fat) } };
  };
  const link = (u, t, z, fat) => () => { const p = spotOf(t); return spotOf(u) && p && between(hand(u), [p.x, p.y, z], fat); };
  /* thrown: it leaves her hand once, and from then on nothing she does moves it. Whoever it is for may walk on, so its far end goes along with them until it is there (s seconds), and the nearer to her the less */
  const thrown = (u, t, z, fat, s) => {
    const p = spotOf(t) || t;
    const end = [p.x, p.y];
    const o = between(hand(u), [...end, z], fat);
    const t0 = env.NOW;
    let g = [0, 0];
    const bend = x => { const k = clamp(x / 400, 0, 1) ** 3; return [g[0] * k, g[1] * k, 0]; };
    return () => {
      const q = env.NOW - t0 < s && spotOf(t);
      if (q) { const a = q.x - end[0]; const b = q.y - end[1]; const k = Math.min(1, 160 / (Math.hypot(a, b) || 1)); g = [a * k, b * k]; } // not after somebody who blinked away
      return { ...o, bend };
    };
  };
  const splash = (t, z = 80, name = 'drunksplash', shine = LIGHT) => { const p = spotOf(t); if (p) env.drawn({ name, x: p.x, y: p.y, z, near: 130, dx: 1, dy: 0, at: along(t, z), light: shine && { x: p.x, y: p.y, color: shine, k: [.5, .6, .4, .25, .12] } }); };

  const say = (n, at) => (typeof Snd === 'undefined' ? null : Snd.play(n, at)); // the tests have no sound
  const strain = new Map(); // the sound of her ropes holding, one for all of them: her id -> it
  const slack = id => { const s = strain.get(id); if (s) s.quiet(); strain.delete(id); };

  const EVENTS = {
    drunkache() {}, // these two are only heard
    drunkhang() {},
    drunkq() {}, // and this one with the orb, in boozeShot()
    /* the orb of her Q off a wall: some of its wisps stay there */
    drunkbounce(e) { env.drawn({ name: 'drunkheal', quick: 1, near: 60, x: e.x, y: e.y, z: 70, dx: 1, dy: 0, size: .7 }); },
    drunkheal(e) { if (e.t) splash(e.t, 84, 'drunkheal', null); },
    /* the drink gets there in a quarter of a second, then it splashes */
    drunkw(e) {
      let t = null;
      let near = 160;
      for (const p of seen.values()) { const d = Math.hypot(p.x - e.x2, p.y - e.y2); if (p.u !== e.u && p.u.team === e.u.team && d < near) { near = d; t = p.u; } }
      if (!t) return;
      env.drawn({ name: 'drunktoss', x: 0, y: 0, dx: 1, dy: 0, near: 40, at: thrown(e.u, t, CHEST + 10, 1.2, .42) });
      wait(.25, () => { splash(t, 80, 'drunkgulp', '#c9d63a'); if (spotOf(t)) say('ddrink', t); });
    },
    drunke(e) {
      const n = Math.hypot(e.dx, e.dy) || 1;
      env.drawn({ name: 'drunkkick', turn: 1, quick: 1, x: e.x, y: e.y, z: 66, dx: e.dx, dy: e.dy, size: e.r / 480, light: { x: e.x + (e.dx / n) * e.r * .6, y: e.y + (e.dy / n) * e.r * .6, color: '#ffd890', k: [.4, .45, .35, .3, .25, .2, .15, .1] } });
    },
    /* somebody was kicked: dust bursts out behind them as they take off, and again where they skid */
    drunkkicked(e) {
      if (!e.t || e.t.kind === 'building') return;
      const n = Math.hypot(e.dx, e.dy) || 1;
      const dx = e.dx / n;
      const dy = e.dy / n;
      const dust = big => { const p = spotOf(e.t); if (p) env.drawn({ name: 'dash', quick: 1, big, stand: 1, x: p.x, y: p.y, dx: -dx, dy: -dy }); };
      const hold = e.u.def.kit.eHold;
      /* the hit goes along with them: air and liquor behind them, the splash in front. Then what is left runs down */
      const champ = e.t.kind === 'champ';
      const o = { name: 'drunkstruck', turn: 1, quick: 1, x: 0, y: 0, dx, dy, size: champ ? 1 : .7, at: along(e.t, champ ? CHEST : 50) };
      env.drawn({ ...o, big: 1 });
      env.drawn({ ...o, near: 200 });
      if (champ) wait(hold + .24, () => !e.t.dead && env.drawn({ name: 'drunkdrip', x: 0, y: 0, dx: 1, dy: 0, near: 200, at: along(e.t, 4) }));
      wait(hold, () => dust(true));
      wait(hold + .13, () => dust(false));
    },
    drunkr(e) {
      if (e.kind === 2) { // the poison: a heavy flood, quick at first and slow at the end
        env.drawn({ name: 'drunkflood', lie: 1, turn: 1, x: e.x, y: e.y, z: 5, dx: 1, dy: 0, size: e.r / 225, light: { x: e.x, y: e.y, color: LIGHT, k: [.3, .4, .45, .45, .4, .35, .3, .25, .2, .15, .1, .05] } });
        return;
      }
      env.drawn({ name: 'drunkring', lie: 1, turn: 1, x: e.x, y: e.y, z: 5, dx: 1, dy: 0, size: e.r / 225, light: { x: e.x, y: e.y, color: LIGHT, k: [.7, .8, .6, .4, .3, .2, .1] } });
      const u = e.u;
      const t0 = env.NOW;
      wait(.16, () => env.drawn({ name: 'drunkpool', lie: 1, turn: 1, x: e.x, y: e.y, z: 6, dx: 1, dy: 0, at: along(u, 6), stays: () => !u.dead && (env.NOW - t0 < .3 || ropes.some(q => q.u.id === u.id)) }));
    },
    drunktie(e) {
      if (!e.t || e.t.x == null) return;
      drop(e.t);
      const q = { u: e.u, t: e.t, end: env.NOW + e.d + .1 };
      const holds = () => ropes.includes(q);
      ropes.push(q);
      if (!strain.has(e.u.id)) strain.set(e.u.id, say('dhold', e.u));
      env.drawn({ name: 'drunkrope', x: 0, y: 0, dx: 1, dy: 0, near: 40, at: link(q.u, q.t, 78, 1.35), stays: holds });
      wait(.14, () => { if (holds()) round('drunkbind', q.t, 58, { stays: holds }); });
    },
    /* the poison: it wells up round them when the flood gets there. Nobody says when it is over */
    drunkpoison(e) {
      if (!e.t || e.t.x == null) return;
      const far = Math.min(450, Math.hypot(e.t.x - e.u.x, e.t.y - e.u.y));
      sick.set(e.t.id, { end: env.NOW + e.d, from: env.NOW + (far / 450) ** 1.8 * .3, x: e.t.x, y: e.t.y, t: env.NOW });
    },
    drunksnap(e) { if (e.t) drop(e.t); },
    /* she hauls: the ropes hold until everybody has arrived, and they come in with a splash */
    drunkyank(e) {
      slack(e.u.id);
      for (const q of ropes) if (q.u.id === e.u.id) { q.end = env.NOW + .24; wait(.12, () => splash(q.t)); }
    }
  };
  function drop(t) { ropes = ropes.filter(q => q.t.id !== t.id); }
  function drunk(e) { const f = EVENTS[e.s]; if (f) f(e); return !!f; }

  function drunkHit(u, t) {
    const d = Math.hypot(t.x - u.x, t.y - u.y) || 1;
    const dx = (t.x - u.x) / d;
    const dy = (t.y - u.y) / d;
    const r = t.kind === 'building' ? t.r * .9 : t.r * .3;
    env.drawn({ name: 'drunkdrop', turn: 1, quick: 1, near: 50, x: t.x - dx * r, y: t.y - dy * r, z: t.kind === 'champ' ? CHEST : 55, dx, dy });
  }

  /* the drawing goes where the shot is. When the shot is gone, its end plays on that spot */
  function boozeShot(s, { dx, dy, al = 1 }) {
    const lead = s.v && !s.buf ? (s.v / 60) * (al - 1) : 0;
    const x = s.x + dx * lead;
    const y = s.y + dy * lead;
    let q = flying.get(s);
    if (!q) {
      flying.set(s, q = {});
      const stays = () => frame - q.frame < 2;
      if (s.k === 'auto') {
        const h = s.by && spotOf(s.by) ? hand(s.by) : [x, y, 95];
        q.off = [h[0] - x, h[1] - y, h[2]];
        q.far = Math.max(1, s.f ? Math.hypot(s.f.x - x, s.f.y - y) : 1);
        env.drawn({ name: 'drunkflick', quick: 1, turn: 1, x, y, dx, dy, at: () => q.C, stays });
      } else {
        q.told = say('dq', s); // as long as the whole way
        env.drawn({ name: 'drunkorb', near: 40, x, y, dx, dy, size: s.w / 90, at: () => q.C, stays });
      }
    }
    q.frame = frame + 1; // the shots come before drinking() in a picture
    if (!q.off) q.C = { x, y, z: 70 };
    else { // it leaves her hand and comes over to the middle of whoever it hits
      const k = s.f ? clamp(Math.hypot(s.f.x - x, s.f.y - y) / q.far, 0, 1) : 0;
      const z1 = s.f && s.f.kind !== 'champ' ? 55 : CHEST;
      q.C = { x: x + q.off[0] * k, y: y + q.off[1] * k, z: z1 + (q.off[2] - z1) * k, b: env.paints.along(dx, dy) };
    }
  }

  /* starts something round somebody and keeps it for as long as it is true. left: not on the screen any more */
  const keep = (id, u, is, start) => {
    const k = id + u.id;
    if (!is() || on.has(k)) return;
    on.set(k, 1);
    start(() => { const p = seen.get(u.id); const yes = p && p.u === u && frame - p.frame < 60 && !u.dead && is(); if (!yes) on.delete(k); return yes; });
  };
  /* it hangs on them and drips into a puddle. While they walk the puddle is small and they leave splats behind */
  function poisoned(u, x, y, q, dt) {
    const v = Math.hypot(x - (q.px ?? x), y - (q.py ?? y)) / Math.max(dt, .001);
    q.px = x;
    q.py = y;
    if (dt > 0) q.wide = (q.wide ?? 1) + ((v > 60 ? .7 : 1) - (q.wide ?? 1)) * Math.min(1, dt * 5);
    keep('sick', u, () => env.NOW < (sick.get(u.id)?.end || 0), stays => {
      env.drawn({ name: 'drunkpuddle', lie: 1, turn: 1, x: 0, y: 0, dx: 1, dy: 0, at: along(u, 5, () => 1.15 * q.wide), stays });
      round('drunkcling', u, 4, { stays, size: () => 1.15 });
    });
    if (env.NOW > q.end - .3 || env.NOW < q.t + .24 || Math.hypot(x - q.x, y - q.y) < 70) return;
    const a = u.id * 7 + env.NOW * 31; // every splat lies another way
    env.drawn({ name: 'drunkblot', quick: 1, lie: 1, turn: 1, x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, z: 4, dx: Math.cos(a), dy: Math.sin(a), size: .8 + .35 * Math.abs(Math.sin(a * 3)) });
    Object.assign(q, { x, y, t: env.NOW });
  }
  function drinking(dt, units, pos) {
    frame++;
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      const [x, y] = pos(u);
      seen.set(u.id, { u, x, y, frame });
      if (u.dead) { sick.delete(u.id); continue; }
      const q = sick.get(u.id);
      if (q && env.NOW >= q.from) {
        if (!q.told) say('dsick', u);
        q.told = 1;
        poisoned(u, x, y, q, dt);
      }
      keep('buff', u, () => u.pep > 0, stays => wait(.8, () => round('drunkbuff', u, 4, { stays }))); // when the splash falls off
      if (u.key !== 'drunk') continue;
      for (const n of [...SHEETS, 'dash']) env.drawnSoon(n);
      keep('tip', u, () => u.force > 0, stays => round('drunktip', u, 4, { stays, size: () => .75 + .1 * Math.min(6, u.force || 0) }));
    }
    ropes = ropes.filter(q => env.NOW < q.end && !q.u.dead && !q.t.dead);
    for (const id of [...strain.keys()]) if (!ropes.some(q => q.u.id === id)) slack(id);
    for (const [s, q] of flying) {
      if (frame - q.frame > 5 && q.told) { q.told.quiet(); q.told = null; } // it ended early
      if (frame - q.frame > 60) flying.delete(s);
    }
    const now = due.filter(q => q[0] <= env.NOW);
    if (now.length) { due = due.filter(q => q[0] > env.NOW); for (const q of now) q[1](); }
  }
  return { drunk, drunkHit, boozeShot, drinking };
};
