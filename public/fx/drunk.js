'use strict';
/* Drunk's effects: liquor. The drawings are made by people/Cameron/drawn/drunk.js (one drawing at a time, 25 a second) and played by fx/drawn.js. Here is what plays when, and who it goes along with.
     drunk(e)                             takes her show events, true when the plain marks of game.js must not come too
     drunkHit(u, t)                       her basic attack lands
     boozeShot(s, { dx, dy, al })         every picture: her Q (`booze`) and her basic attack while they fly
     drinking(dt, units, pos)             every picture: the drink round an ally with her W, Tipsy round her own feet, and what is due
   The color of her liquor is a pick (DRINKS), in the testing tools under Practice and Effects.
   She has one look, the same in Current, style 2 and style 5. Drawing only */
(window.Effects ||= {}).drunk = env => {
  const { fx, clamp, PITCH } = env;
  const F = window.FX.get;
  /* her walk is Cameron's Mixamo clip, played at this speed. 1 is as it was recorded, about a quarter of how fast she really moves */
  fx("Drunk's walk", [['dr.pace', 'Speed of the walk', 1.4, .25, 5, .05, ' times']]);
  /* ---------- the color of her liquor ----------
     Her sheets are drawn in yellow. Another pick is put on while they are shown, so nothing is baked again. Only what is yellow changes: the green of Q and W and the pale air of her kick stay, and where W turns from yellow to green it now turns from the new color.
     tones: what the deepest shadow, the shadow, the liquor itself and its light become. glow: the light around it. All after real drinks */
  const DRINKS = [
    { name: 'Yellow' },
    { name: 'Whisky amber', tones: ['#4a1c08', '#7d3209', '#d9711a', '#ffe3b0'], glow: '#ff8a2a' },
    { name: 'Aperol orange', tones: ['#8c1f08', '#c93a0c', '#ff6a1f', '#ffe6c8'], glow: '#ff6a2a' },
    { name: 'Cloudy sake', tones: ['#7d6f66', '#a89888', '#f3ead6', '#fffefa'], glow: '#fff0d0' },
    { name: 'Campari red', tones: ['#4d0614', '#86091f', '#e01f38', '#ffd9d2'], glow: '#ff3048' },
    { name: 'Rosé pink', tones: ['#8a1f4c', '#c23a6e', '#ff86ab', '#fff0f0'], glow: '#ff7aa8' },
    { name: 'Violet liqueur', tones: ['#2c1160', '#4d239c', '#9a5cf5', '#efe2ff'], glow: '#9a60ff' }
  ];
  fx("Drunk's liquor", [['dr.liquor', 'Color', 3, 0, DRINKS.length - 1, 1, DRINKS.map(d => d.name)]]);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  const V3 = env.R.three.Vector3;
  const DYE = { uTone: { value: [0, 0, 0, 0].map(() => new V3()) }, uShine: { value: new V3() }, uDye: { value: 0 } };
  let drink = null;
  const pour = () => {
    const d = DRINKS[F('dr.liquor')] || DRINKS[0];
    if (d === drink) return;
    drink = d;
    DYE.uDye.value = d.tones ? 1 : 0;
    if (!d.tones) return;
    d.tones.forEach((c, i) => DYE.uTone.value[i].set(...rgb(c)));
    DYE.uShine.value.set(...rgb(d.glow));
  };
  /* the light on the street. mix: how much of it is her liquor */
  const lit = (c, much = 1) => {
    pour();
    if (!drink.tones) return c;
    const g = rgb(drink.glow);
    return '#' + rgb(c).map((v, i) => Math.round((v + (g[i] - v) * much) * 255).toString(16).padStart(2, '0')).join('');
  };
  /* old: the yellow of the sheets from shadow to light, by how bright it is. w: how much of a spot is yellow. Half way to green it goes over at once, because red or violet mixed with green is mud. much: 0 for the pale air of her kick */
  const GLSL = `
    uniform vec3 uTone[4]; uniform vec3 uShine; uniform float uDye;
    vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float l) { return l < 0.435 ? mix(a, b, clamp((l - 0.285) / 0.15, 0.0, 1.0)) : l < 0.74 ? mix(b, c, (l - 0.435) / 0.305) : mix(c, d, clamp((l - 0.78) / 0.19, 0.0, 1.0)); }
    vec3 dye(vec3 c, float glow) {
      if (uDye < 0.5) return c;
      float top = max(c.r, max(c.g, c.b)), span = top - min(c.r, min(c.g, c.b)), way = (c.r - c.g) / max(span, 0.004), full = span / max(top, 0.004);
      if (glow > 0.5) return mix(c, uShine * top, smoothstep(-0.8, 0.1, way));
      float w = smoothstep(mix(-0.3, -1.0, smoothstep(0.2, 0.45, full)), 0.12, way), much = mix(smoothstep(0.3, 0.5, full), smoothstep(0.06, 0.15, full), smoothstep(0.92, 0.96, top));
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 old = ramp(vec3(0.486, 0.227, 0.063), vec3(0.706, 0.373, 0.047), vec3(1.0, 0.753, 0.165), vec3(1.0, 0.973, 0.824), l), now = ramp(uTone[0], uTone[1], uTone[2], uTone[3], l), mint = ramp(vec3(0.027, 0.33, 0.31), vec3(0.043, 0.478, 0.447), vec3(0.184, 0.89, 0.525), vec3(0.945, 1.0, 0.847), l);
      return mix(c, clamp(mix(c + w * (mint - old), now, smoothstep(0.4, 0.6, w)), 0.0, 1.0), much);
    }
  `;
  const GREEN = /^drunk(orb|heal)-/;
  env.dyes = key => (key.startsWith('drunk') && !GREEN.test(key) ? { glsl: GLSL, uniforms: DYE } : null);
  const SHEETS = ['drunkorb', 'drunkheal', 'drunktoss', 'drunksplash', 'drunkgulp', 'drunkbuff', 'drunkkick', 'drunkthump', 'drunkring', 'drunkpool', 'drunkrope', 'drunkbind', 'drunkflick', 'drunkdrop', 'drunktip', 'drunkflood', 'drunkcling', 'drunkpuddle', 'drunkblot'];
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
  const splash = (t, z = 80, name = 'drunksplash', shine = LIGHT) => { const p = spotOf(t); if (p) env.drawn({ name, x: p.x, y: p.y, z, near: 130, dx: 1, dy: 0, at: along(t, z), light: shine && { x: p.x, y: p.y, color: lit(shine, shine === LIGHT ? 1 : .5), k: [.5, .6, .4, .25, .12] } }); };

  const say = (n, at, k = 1) => (typeof Snd === 'undefined' ? null : Snd.play(n, at, 1, k)); // the tests have no sound
  const strain = new Map(); // the sound of her ropes holding, one for all of them: her id -> it
  const slack = id => { const s = strain.get(id); if (s) s.quiet(); strain.delete(id); };

  /* how far somebody can be pushed from here before a wall stops them, as the push itself works it out in the engine */
  const freeWay = (p, dx, dy, far) => {
    const n = env.NAV;
    if (!n) return far;
    for (let l = 20; l < far; l += 20) {
      const i = Math.floor((p.x + dx * l - n.ox) / n.D);
      const j = Math.floor((p.y + dy * l - n.oy) / n.D);
      const c = j * n.W + i;
      if (i < 0 || j < 0 || i >= n.W || j >= n.H || n.clr[c] < 60 || (n.block && n.block[c])) return l - 20;
    }
    return far;
  };
  /* the skid is drawn 400 long. Made to fit the way once, it does not move after that */
  const slid = ({ x, y }, dx, dy, far, wide) => {
    const m = dx < 0 ? -1 : 1; // its light side stays up on the screen
    const o = { x, y, z: 5, b: { u: [dx * far / 400, dy * far / 400, 0], v: [-dy * m * wide, dx * m * wide, 0] } };
    return () => far > 60 && o;
  };

  /* somebody is thrown (e.dx, e.dy) `far`: a splash that goes along with them, and the street shows where they slid. hold: how long they hang there first */
  const skids = (e, hit, hold, far) => {
    if (!e.t || e.t.kind === 'building') return;
    const n = Math.hypot(e.dx, e.dy) || 1;
    const dx = e.dx / n;
    const dy = e.dy / n;
    const champ = e.t.kind === 'champ';
    /* the splash of her basic attack, a bit bigger. It goes along with them */
    if (hit) env.drawn({ name: hit, turn: 1, quick: 1, near: 120, x: 0, y: 0, dx, dy, size: champ ? 1 : .7, at: along(e.t, champ ? CHEST : 50) });
    /* they are back on their feet and slide. Online the push shows a moment after the hit, so this waits until they really move. Somebody with a wall behind them never does.
       The skid stays on the street, from where they were hit to where they stop, so a wall makes it shorter */
    const from = spotOf(e.t) || { x: e.x, y: e.y };
    const t1 = env.NOW + hold + .5;
    const slide = () => {
      const p = spotOf(e.t);
      if (e.t.dead || env.NOW > t1) return;
      if (!p || Math.hypot(p.x - e.x, p.y - e.y) <= 25) return void wait(.01, slide);
      say('dskid', e.t, champ ? 1 : .35);
      env.drawn({ name: 'drunkskid', turn: 1, lie: 1, quick: 1, ...from, dx, dy, at: slid(from, dx, dy, freeWay(from, dx, dy, far), champ ? 1 : .7) });
    };
    wait(hold, slide);
  };
  /* a rope of her liquor from her hand to somebody, for s seconds. It has them after `by` */
  const tether = (u, t, s, by) => {
    if (!t || t.x == null) return;
    drop(t);
    const q = { u, t, end: env.NOW + s };
    const holds = () => ropes.includes(q);
    ropes.push(q);
    env.drawn({ name: 'drunkrope', x: 0, y: 0, dx: 1, dy: 0, near: 40, at: link(u, t, 78, 1.35), stays: holds });
    wait(by, () => { if (holds()) round('drunkbind', t, 58, { stays: holds }); });
  };

  const EVENTS = {
    drunkache() {}, // these two are only heard
    drunkhang() {},
    drunkq() {}, // and this one with the orb, in boozeShot()
    /* the orb of her Q off a wall: some of its wisps stay there */
    drunkbounce(e) { env.drawn({ name: 'drunkheal', quick: 1, near: 60, x: e.x, y: e.y, z: 70, dx: 1, dy: 0, size: .7 }); },
    drunkheal(e) { if (e.t) splash(e.t, 84, 'drunkheal', null); },
    drunksting(e) { if (e.t) splash(e.t, 80); }, // her Q hurts an enemy: liquor, never the green of a heal
    /* the drink gets there in a quarter of a second, then it splashes */
    drunkw(e) {
      let t = null;
      let near = 160;
      if (e.own) { splash(e.u, 80, 'drunkgulp', '#c9d63a'); say('ddrink', e.u); return; } // she drinks it herself
      for (const p of seen.values()) { const d = Math.hypot(p.x - e.x2, p.y - e.y2); if (p.u !== e.u && (p.u.team !== e.u.team) === !!e.foe && !p.u.dead && d < near) { near = d; t = p.u; } }
      if (!t) return;
      env.drawn({ name: 'drunktoss', x: 0, y: 0, dx: 1, dy: 0, near: 40, at: thrown(e.u, t, CHEST + 10, 1.2, .42) });
      /* an enemy gets it in the face: no green, it runs down them for as long as it lasts */
      if (e.foe) {
        wait(.25, () => { splash(t); if (spotOf(t)) say('dh', t); });
        for (let s = .4; s < e.u.def.kit.wFoeT; s += .9) wait(s, () => spotOf(t) && !t.dead && env.drawn({ name: 'drunkdrip', x: 0, y: 0, dx: 1, dy: 0, near: 200, at: along(t, 4) }));
        return;
      }
      wait(.25, () => { splash(t, 80, 'drunkgulp', '#c9d63a'); if (spotOf(t)) say('ddrink', t); });
    },
    drunke(e) {
      const n = Math.hypot(e.dx, e.dy) || 1;
      env.mark('drunkwash', e, e.r / 480, e.wide / 50); // the wet street under it, as far and as wide as it hits
      env.drawn({ name: 'drunkkick', turn: 1, quick: 1, x: e.x, y: e.y, z: 66, dx: e.dx, dy: e.dy, size: e.r / 480, light: { x: e.x + (e.dx / n) * e.r * .6, y: e.y + (e.dy / n) * e.r * .6, color: lit('#ffd890', .6), k: [.4, .45, .35, .3, .25, .2, .15, .1] } });
    },
    /* somebody was kicked: a splash goes along with them, and the street shows where they slid */
    drunkkicked(e) { skids(e, 'drunkthump', e.u.def.kit.eHold, e.u.def.kit.ePush); },
    /* E again: a rope of liquor to everybody the kick hit. She hauls, they come back over the street the same way */
    drunkhook() {}, // only heard
    drunkreel(e) { tether(e.u, e.t, e.d, .06); },
    drunkreeled(e) { wait(.12, () => splash(e.t)); if (e.r > 0) skids(e, null, e.u.def.kit.eHold, e.r); },
    drunkr(e) {
      if (e.kind === 2) { // the poison: waves of it rise round her and crash. The near ones stand in front of people, all the rest lies under them
        env.drawn({ name: 'drunkflood', big: 1, lie: 1, turn: 1, x: e.x, y: e.y, z: 5, dx: 1, dy: 0, size: e.r / 450, light: { x: e.x, y: e.y, color: lit(LIGHT), k: [.3, .4, .45, .45, .45, .4, .4, .35, .35, .3, .3, .25, .25, .2, .2, .15, .1, .05] } });
        env.drawn({ name: 'drunkflood', x: e.x, y: e.y, z: 5, dx: 1, dy: 0, size: e.r / 450, near: 400 });
        return;
      }
      env.drawn({ name: 'drunkring', lie: 1, turn: 1, x: e.x, y: e.y, z: 5, dx: 1, dy: 0, size: e.r / 225, light: { x: e.x, y: e.y, color: lit(LIGHT), k: [.7, .8, .6, .4, .3, .2, .1] } });
      const u = e.u;
      const t0 = env.NOW;
      wait(.16, () => env.drawn({ name: 'drunkpool', lie: 1, turn: 1, x: e.x, y: e.y, z: 6, dx: 1, dy: 0, at: along(u, 6), stays: () => !u.dead && (env.NOW - t0 < .3 || ropes.some(q => q.u.id === u.id)) }));
    },
    drunktie(e) {
      if (!e.t || e.t.x == null) return;
      if (!strain.has(e.u.id)) strain.set(e.u.id, say('dhold', e.u));
      tether(e.u, e.t, e.d + .1, .14);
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

  /* ---------- the lines behind her Q ----------
     A line is let out at the rim of the orb and lies where the orb was, so it bends wherever the orb turned, also off a wall. It grows while the orb pulls it along, then the orb lets go of it: it stays there, its end runs after its head, and it thins out and fades. Thin and soft, with no hard edge, so the orb stays the main thing. New ones come all the time, a big one and then two thin ones, so there is never an even row of them.
     way: every place the orb has been, [x, y, how far it had flown, the way it flew as an angle that never jumps] */
  const LINE = { every: .055, high: 70, round: 40, body: '#35ec96', core: '#d9ffe0', strong: .78 };
  const spin = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function follow(q, x, y, dx, dy) {
    const W = q.way ||= [];
    const l = W[W.length - 1];
    const d = l ? Math.hypot(x - l[0], y - l[1]) : 0;
    if (l && d < 2) return;
    W.push([x, y, l ? l[2] + d : 0, l ? spin(l[3], Math.atan2(dy, dx)) : Math.atan2(dy, dx)]);
    if (W.length > 400) W.shift();
  }
  /* a place on the way, with its corners rounded off */
  function placeOn(W, s) {
    const at = t => {
      if (t <= W[0][2]) return W[0];
      let i = W.length - 1;
      if (t >= W[i][2]) return W[i];
      let a = 0;
      while (i - a > 1) { const m = (a + i) >> 1; if (W[m][2] <= t) a = m; else i = m; }
      const k = (t - W[a][2]) / (W[i][2] - W[a][2]);
      return W[a].map((v, j) => v + (W[i][j] - v) * k);
    };
    const R = LINE.round;
    const o = [0, 0, 0];
    for (const j of [-1, -.5, 0, .5, 1]) { const p = at(s + j * R); o[0] += p[0] / 5; o[1] += p[1] / 5; o[2] += p[3] / 5; }
    return o;
  }
  function lines(q, dt) {
    const P = env.paints;
    const K = P.kit();
    const W = q.way;
    if (!K || !W || W.length < 2) return;
    const far = W[W.length - 1][2];
    const flies = frame - q.frame < 2;
    q.lines ||= [];
    q.age = (q.age || 0) + dt;
    if (flies && far > 70 && q.age - (q.last || 0) > LINE.every) {
      q.last = q.age;
      const n = q.count = (q.count || 0) + 1;
      const g = P.dice(q.seed ||= 1 + Math.random() * 50); // one orb has its own dice
      for (let i = 0; i < n * 7; i++) g();
      const big = n % 3 === 0;
      /* above and below in turn, mostly near the rim: that is where one sees that it moves */
      const side = n % 2 ? 1 : -1;
      const off = side * (big ? g(34, 66) : g(10, 86));
      q.lines.push({ off, back: Math.sqrt(Math.max(0, 74 * 74 - off * off)) * .8, w: big ? g(6, 7.5) : g(3, 4.6), big, t: 0, grow: big ? g(.5, .78) : g(.25, .6), gone: g(.3, .46), from: null, wave: g(8, 17), k: g(.013, .022), a: g(0, 6) });
    }
    q.lines = q.lines.filter(o => {
      const head = far - o.back * q.size;
      if (o.from == null) o.from = Math.max(0, head);
      o.t += dt;
      if (o.end == null && (o.t > o.grow || !flies)) { o.end = Math.max(o.from + 1, head); o.let = o.t; }
      const e = o.end == null ? 0 : (o.t - o.let) / o.gone;
      if (e >= 1) return false;
      const to = o.end ?? head;
      const from = o.from + (to - o.from) * .55 * e * e;
      const long = to - from;
      if (long < 12) return true;
      const N = Math.max(8, Math.min(26, Math.ceil(long / 12)));
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const f = i / N;
        const d = from + long * f;
        const [x, y, a] = placeOn(W, d);
        /* they draw together behind the orb, like water behind a boat, and curl a little at the old end */
        const out = (o.off * (1 - .3 * clamp((far - d) / 420, 0, 1)) + o.wave * Math.sin(d * o.k + o.a) * (1.2 - f)) * q.size;
        const w = o.w * (.35 + .65 * P.leaf(f, .74)) * (1 - .5 * e) * Math.min(1, long / 60);
        pts.push([x - Math.sin(a) * out, y + Math.cos(a) * out, w, Math.sin(Math.PI * Math.min(1, f / .8) / 2) ** 1.5 * clamp((1 - f) / .12, 0, 1)]);
      }
      const C = [0, 0, LINE.high];
      const strong = LINE.strong * (1 - e) ** 1.3;
      K.top.soft(2, C, P.GROUND, pts, LINE.body, strong, .85);
      if (o.big) K.top.soft(3, C, P.GROUND, pts.map(p => [p[0], p[1], p[2] * .4, p[3]]), LINE.core, strong, .6);
      return true;
    });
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
        q.size = s.w / 90;
        env.drawn({ name: 'drunkorb', near: 40, x, y, dx, dy, size: s.w / 90, at: () => q.C, stays });
      }
    }
    q.frame = frame + 1; // the shots come before drinking() in a picture
    if (!q.off) { q.C = { x, y, z: 70 }; follow(q, x, y, dx, dy); }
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
  /* it hangs on them and drips into a puddle. While they walk they leave splats behind */
  function poisoned(u, x, y, q) {
    keep('sick', u, () => env.NOW < (sick.get(u.id)?.end || 0), stays => {
      env.drawn({ name: 'drunkpuddle', lie: 1, turn: 1, x: 0, y: 0, dx: 1, dy: 0, at: along(u, 5, () => 1.15), stays });
      round('drunkcling', u, 4, { stays, size: () => 1.15 });
    });
    if (env.NOW > q.end - .3 || env.NOW < q.t + .24 || Math.hypot(x - q.x, y - q.y) < 70) return;
    const a = u.id * 7 + env.NOW * 31; // every splat lies another way
    env.drawn({ name: 'drunkblot', quick: 1, lie: 1, turn: 1, x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, z: 4, dx: Math.cos(a), dy: Math.sin(a), size: .8 + .35 * Math.abs(Math.sin(a * 3)) });
    Object.assign(q, { x, y, t: env.NOW });
  }
  let listed = false;
  function drinking(dt, units, pos) {
    frame++;
    if (!listed) { // drawn.js is made after this file
      listed = true;
      env.drawnFor('drunk', ['drunkskid'], { low: 1 });
      env.drawnFor('drunk', SHEETS);
    }
    pour();
    for (const u of units) {
      if (u.kind !== 'champ') continue;
      const [x, y] = pos(u);
      seen.set(u.id, { u, x, y, frame });
      if (u.dead) { sick.delete(u.id); continue; }
      const q = sick.get(u.id);
      if (q && env.NOW >= q.from) {
        if (!q.told) say('dsick', u);
        q.told = 1;
        poisoned(u, x, y, q);
      }
      keep('buff', u, () => u.pep > 0, stays => wait(.8, () => round('drunkbuff', u, 4, { stays }))); // when the splash falls off
      if (u.key !== 'drunk') continue;
      env.paints.kit(); // for the lines behind her Q
      keep('tip', u, () => u.force > 0, stays => round('drunktip', u, 4, { stays, size: () => .75 + .1 * Math.min(6, u.force || 0) }));
    }
    ropes = ropes.filter(q => env.NOW < q.end && !q.u.dead && !q.t.dead);
    for (const id of [...strain.keys()]) if (!ropes.some(q => q.u.id === id)) slack(id);
    for (const [s, q] of flying) {
      if (frame - q.frame > 5 && q.told) { q.told.quiet(); q.told = null; } // it ended early
      if (q.way) lines(q, dt);
      if (frame - q.frame > 60 && !(q.lines && q.lines.length)) flying.delete(s);
    }
    const now = due.filter(q => q[0] <= env.NOW);
    if (now.length) { due = due.filter(q => q[0] > env.NOW); for (const q of now) q[1](); }
  }
  return { drunk, drunkHit, boozeShot, drinking };
};
