'use strict';

/* The 3D picture of the match. game.js says what is where, this file draws it with gfx.js and city.js. No rules here.
   Champions are finished models, assets/<key>.glb, with these moves
     idle, run   play by themselves
     attack      look.attack in champs.js lists the moves basic attacks take turns with
     the rest    champs.js asks for them by name, with move(u, 'ult', .18): the hit of that move lands .18 s from now
   When a move hits is in its .json, under events. speed there is how fast the run was recorded, in units a second.
   Minions, camps, the dummy and coins are simple shapes: recipes in models.js or here. */
window.World3D = cv => {
  const PF = window.Perf || { in() {}, out() {}, span: (n, f) => f(), mark() {}, note() {} }; // where the time goes, perf.js
  const R = Gfx.create(cv);
  if (!R) return null;
const { Geo, hex, rng } = Gfx, RAD = Math.PI / 180, PITCH = 56 * RAD, clamp = (v, a, b) => v < a ? a : v > b ? b : v, faceOf = (x, y) => Math.atan2(-x, y), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

/* ---------- the look of the city, kept in this browser ---------- */
/* time of day, picked by each player for themselves (Settings, or N in a match). Day is warm late afternoon light like Cameron's overpass picture: haze is the fog and sky, light multiplies everything */
const MOODS = { Day: { time: 0, tint: 0, fog: .2, sat: 1.02, lamps: .8, pools: 0, smog: .9, haze: '#cdd9e4', light: '#f8faff', zenith: '#6fa3d6', veil: '#22304a', veilA: .8 }, Night: { time: .8, tint: .6, fog: .7, sat: .65, lamps: 1.05, smog: 1.1, zenith: '#141a33' } };
const read = () => { try { return JSON.parse(localStorage['lab2.city'] || '{}'); } catch { return {}; } }, kept = read(), look = { mood: { color: '#8e95e0', ...((kept.mood && Object.values(MOODS).find(q => q.time === kept.mood.time)) || MOODS.Day) }, cut: kept.cutaway !== false }; /* only which mood was picked is kept: its colors always come fresh from MOODS */ /* an old saved mood (Dusk, Evening) starts as Day */
const keep = () => { try { localStorage['lab2.city'] = JSON.stringify({ ...read(), mood: look.mood, cutaway: look.cut, front: window.Houses && Houses.key }); } catch {} };

  Houses.set(kept.front);
  const setMood = n => {
    const m = look.mood;
    for (const k of ['haze', 'light', 'zenith', 'pools', 'veil', 'veilA']) delete m[k];
    Object.assign(m, MOODS[n]);
    keep();
  };
  const moodName = () => (Object.entries(MOODS).find(([, q]) => q.time === look.mood.time) || ['Day'])[0];

  /* ---------- pictures for the ground ---------- */
const TX = (() => { const r = rng(3), n = 32, grey = v => { const h = Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'); return '#' + h + h + h; }, off = Array.from({ length: 4 }, () => Math.floor(r() * 8)), tone = Array.from({ length: 64 }, () => .86 + r() * .12);
  const asphalt = R.texture(Gfx.paint(n, n, () => grey(.88 + r() * .12)), true), stone = R.texture(Gfx.paint(n, n, (x, y) => { const row = y >> 3, u = (x + off[row]) % n; return y % 8 === 0 || u % 8 === 0 ? grey(.72) : grey(tone[row * 8 + (u >> 3)]); }), true), pool = R.texture(Gfx.paint(32, 32, (x, y) => grey(Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5) ** 1.6)));
  const c = document.createElement('canvas'), BG = ['#d9dcea', '#b98a86', '#8fa5c9', '#dcc9a4', '#a99cc4', '#9dbcb8'], k = c.getContext('2d'); c.width = 40 * City.SIGNS.length; c.height = 112;
  City.SIGNS.forEach((t, i) => { k.fillStyle = '#4b5070'; k.fillRect(i * 40, 0, 40, 112); k.fillStyle = BG[i % BG.length]; k.fillRect(i * 40 + 3, 3, 34, 106); k.fillStyle = '#353a54'; const z = Math.min(28, 98 / t.length); k.font = 'bold ' + z + 'px "Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; [...t].forEach((q, j) => k.fillText(q === 'ー' ? '｜' : q, i * 40 + 20, 56 + (j - (t.length - 1) / 2) * z)); });
  return { asphalt, stone, pool, sign: R.texture(c), white: R.texture(Gfx.paint(2, 2, () => '#ffffff')) }; })();

  /* ---------- the city, built again only when the map really changed ---------- */
  let city = null,
    cityKey = '',
    want = null,
    wantAt = 0; // when to build, by the real clock: the map tools work while the game is paused
  /* city.js wants y pointing down and turns it around, so it is turned around once before */
  const flat = M => {
    const p = v => ({ ...v, y: -v.y });
    const ps = a => a.map(q => q.map(p));
    return {
      ...M,
      ground: ps(M.ground),
      bases: ps(M.bases),
      walls: ps(M.walls),
      brush: ps(M.brush),
      river: ps(M.river),
      jungle: ps(M.jungle),
      clear: ps(M.clear),
      camps: M.camps.map(p),
      towers: M.towers.map(p),
      paths: M.paths.map(l => ({ ...l, pts: l.pts.map(p) })),
      box: { ...M.box, y0: -M.box.y1, y1: -M.box.y0 }
    };
  };
  let lastM = null;
  let lots = [];

  /* the heavy part happens behind the page (works.js). Until it is there the old city stays, or the loading screen */
  function build(M) {
    const opts = { ...City.DEFAULT, ...kept.city, look: cityLook(), towers: false, flat: true };
    const made = c => PF.span('Placing the city', () => place(M, c));
    if (M.art) return Works.city(Coast.plain(M), { seed: 7 }, { tri: R.triangles }, made);
    Works.city(City.plain(flat(M.duel ? { ...M, paths: [], bases: [] } : M), true), opts, { tri: R.triangles }, made);
  }

  let strokes = null; // the brush strokes of coast.js, made when the first map needs them
  const brushed = () => (strokes ||= R.strokes(Coast.brush(Gfx.rng)));

  function place(M, c) {
    const L = c.layers;
    if (city) for (const m of [...city.parts, ...city.towers.map(t => t.m)]) R.drop(m);
    lots = c.lots;
    Houses.place(c.houses);

    city = {
      parts: [
        R.mesh([
          c.picture ? { cuts: L.ground, paint: brushed(), picture: c.picture, wide: c.box.w } : { cuts: L.ground },
          { cuts: L.stone },
          M.art ? { cuts: L.solid, paint: brushed() } : { cuts: L.solid, cut: true },
          { cuts: L.glow, cut: true, glow: true },
          { cuts: L.sign, tex: TX.sign, cut: true, glow: true }
        ]),
        R.mesh([{ cuts: L.pool, tex: TX.pool, add: 'pool' }])
      ],
      towers: c.towers.map(t => ({
        x: t.x,
        y: t.y,
        m: R.mesh([{ cuts: t.layers.solid, ...(M.art && { paint: brushed() }) }, { cuts: t.layers.glow, glow: true }])
      })),
      w: M.box.x1 - M.box.x0
    };
    city.parts[1].base = 1; // belongs to the street, also when a look draws the picture in parts
    city.parts[1].template.traverse(q => {
      if (q.isMesh) q.renderOrder = 3;
    });
    /* lamp light lies on the street itself: under surfaces (4) and marks (5) */
    if (window.Ground) Ground.of(R).photos.map(city.parts, M.box);
  }
  const keyOf = M => JSON.stringify([M.art || 0, M.zones || 0, M.walls, M.brush, M.river, M.towers, M.box, M.bld || [], M.off || [], cityLook()]);

  function map(M) {
    want = M;
    wantAt = performance.now() + (city ? 250 : 0);
    if (!city || Math.abs((city.w || 0) - (M.box.x1 - M.box.x0)) > 1) load();
  }

  function load() {
    env.NAV = want.nav || null;
    env.coast = !!want.art; // mist instead of smog, see fx/vents.js
    const M = want;
    const k = keyOf(M);
    want = null;
    lastM = M;
    if (k === cityKey) return;
    cityKey = k;
    PF.span('Asking for the city', () => build(M));
    env.smogMap(M);
  }

  /* ---------- finished characters ---------- */
  const AS = {};
  const INFO = {};
  fetch(at('assets/index.json'))
    .then(r => r.json())
    .then(l => {
      for (const a of l) INFO[a.name] = a;
    })
    .catch(() => {});
  let NOW = 0; // seconds of match picture. It follows the game's speed, so slow motion and pause slow every effect too

  /* a file that did not come through is asked for again, three more times. Until then AS and MOVESOF hold null for it */
  const RETRY = 4000;
  const tries = {};
  const again = (store, k, e, name) => {
    console.error('Could not open ' + name, e);
    tries[name] = (tries[name] || 0) + 1;
    if (tries[name] <= 3) setTimeout(() => delete store[k], RETRY);
  };
  /* the move for Recall and Teleport (channel.js) is worked out once for each model, right after it loaded. Without the file everybody just stands there */
  let poseFile = null;
  const channels = () => (poseFile ||= fetch(at('moves/channel.json')).then(r => (r.ok ? r.json() : null)).catch(() => (poseFile = null)));
  const channelled = (k, m, all) => {
    try {
      const c = all && PF.span('Channel move ' + k, () => window.Channel.make(R.three, window.Channel.inFile(m.nodes), m.clips, all[k], all));
      if (!c) return;
      m.clips.push(...c.clips);
      m.channel = c.mark;
    } catch (e) {
      console.error('No channel move for ' + k, e); // he stands still then
    }
  };
  const asset = k => {
    if (!(k in AS)) {
      AS[k] = null;
      const poses = channels();
      R.load(at('assets/' + k + '.glb')).then(
        async m => {
          channelled(k, m, await poses);
          AS[k] = m;
        },
        e => again(AS, k, e, k + '.glb')
      );
    }
    return AS[k];
  };

  const INK = { width: 3, color: '#1c1424' };

  /* ---------- simple shapes ---------- */
  const made = {};
  const shape = (k, team = 0) => made[k + team] || (made[k + team] = R.model(Models[k] || SHAPES[k], team));
  const beast = (c, c2, o = {}) => ({
    ink: { width: 2.4, color: '#1c1424' },
    bones: { root: [null, 0, 0, 0], head: ['root', 0, 30, 52] },
    colors: { a: c, b: c2, eye: '#ffe27a' },
    parts: [
      { bone: 'root', s: 'ball', at: [0, -4, 42], r: [22, 38, 22], n: 7, rings: 4, c: 'a', jit: 2 },
      { bone: 'root', s: 'box', at: [13, 20, 14], size: [11, 12, 30], taper: [1.2, 1.2], c: 'b', mirror: true },
      { bone: 'root', s: 'box', at: [13, -26, 14], size: [12, 13, 30], taper: [1.3, 1.3], c: 'b', mirror: true },
      { bone: 'head', s: 'box', at: [0, 8, 4], size: [26, 28, 24], taper: [.8, .8], c: 'a' },
      { bone: 'head', s: 'box', at: [0, 26, -2], size: [15, 16, 13], c: 'b' },
      { bone: 'head', s: 'cyl', at: [9, 0, 22], r: 6, r2: 0, h: o.horn || 18, n: 4, c: 'b', mirror: true },
      { bone: 'head', s: 'box', at: [9, 22, 8], size: [6, 3, 4], c: 'eye', mirror: true },
      { bone: 'root', s: 'cyl', at: [0, -44, 52], rot: [55, 0, 0], r: 7, r2: 1, h: 34, n: 5, c: 'b' }
    ]
  });
  const brute = (c, c2, glow) => ({ ink: { width: 2.6, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 30, 108] }, colors: { a: c, b: c2, g: glow }, parts: [
  { bone: 'root', s: 'ball', at: [0, 0, 82], r: [52, 40, 46], n: 7, rings: 4, c: 'a', jit: 5 }, { bone: 'root', s: 'box', at: [24, 0, 22], size: [28, 32, 46], taper: [1.1, 1], c: 'b', mirror: true }, { bone: 'root', s: 'box', at: [64, 12, 60], size: [26, 30, 78], taper: [.8, .8], c: 'b', mirror: true }, { bone: 'root', s: 'ball', at: [0, 30, 84], r: [18, 14, 18], n: 6, rings: 3, c: 'g' }, { bone: 'root', s: 'cyl', at: [44, -8, 128], rot: [0, 25, 0], r: 13, r2: 0, h: 46, n: 5, c: 'g', mirror: true },
  { bone: 'head', s: 'box', at: [0, 8, 4], size: [38, 34, 32], taper: [.75, .8], c: 'a' }, { bone: 'head', s: 'box', at: [10, 25, 8], size: [9, 3, 6], c: 'g', mirror: true }] });
  /* a champion drawn by code. Gimbal (gimbal.js): the body takes a pose, the lens ring is placed on the muzzle with as many lit as he has emitters.
   His motion (GimbalAnim in gimbal.js) runs here every picture: steering, wheels, IK, the held muzzle, recoil and idle glances. Looks only.
   u.gimbalPose and u.gimbalLit are for the champions page only: they show a held pose or a number of lit lenses without touching the rules */
  const stubOf = k => ((Cast.LIST[k] || {}).look || {}).stub;
  /* how high a champion comes up on the screen while he stands still, for his health bar. rise(forward, high) says how high a
     spot looks. Measured once, in his standing pose, facing away from the camera, where a head that leans forward sticks up most.
     So it never moves with his moves or his turning. 0: his model is not here yet */
  const REACH = {};
  const reach = (k, rise) => {
    const id = k + sizeOf(k); // measured again when the Workshop changes how big he is drawn
    if (id in REACH) return REACH[id];
    const made = stubOf(k);
    const m = made ? env.svBody() : asset(skin(k));
    if (!m) return 0;
    let top = 0;
    const how = made ? { pose: GimbalRig.bones(GimbalRig.POSES.idle) } : { clip: 'idle' };
    PF.span('Height of ' + k, () => R.corners(m, how, (y, z) => (top = Math.max(top, rise(y * sizeOf(k), z * sizeOf(k))))));
    return (REACH[id] = top);
  };
  let UNITS = new Map();
  let POS = null;
  let RATE = null;
  const unitOf = t => (t == null ? null : typeof t === 'object' ? t : UNITS.get(t) || null);
const SHAPES = { wolf: beast('#7b86a8', '#4d5470'), pup: beast('#98a2c0', '#666e8c', { horn: 12 }), ember: brute('#a4483a', '#5c2b2c', '#ffb25e'), flow: brute('#4a6fb0', '#2c3c68', '#8fe4ff'),
  stone: { ink: { width: 2.4, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 8, 50] }, colors: { a: '#8d8a96', b: '#6c6a78', g: '#ffe27a' }, parts: [{ bone: 'root', s: 'ball', at: [0, 0, 28], r: [38, 34, 30], n: 6, rings: 4, c: 'a', jit: 6 }, { bone: 'root', s: 'ball', at: [36, 8, 18], r: 14, n: 5, rings: 3, c: 'b', jit: 3, mirror: true }, { bone: 'head', s: 'ball', at: [0, 0, 8], r: [22, 20, 18], n: 6, rings: 3, c: 'b', jit: 3 }, { bone: 'head', s: 'box', at: [8, 18, 10], size: [7, 4, 5], c: 'g', mirror: true }] },
  dragon: { ink: { width: 2.8, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 104, 128], wingR: ['root', 34, 10, 116], wingL: ['root', -34, 10, 116] }, colors: { a: '#3f8f80', b: '#e8c98a', c: '#2a5f60', g: '#ffe27a' }, parts: [{ bone: 'root', s: 'ball', at: [0, 0, 86], r: [52, 78, 46], n: 8, rings: 5, c: 'a', jit: 3 }, { bone: 'root', s: 'ball', at: [0, 10, 66], r: [38, 62, 34], n: 7, rings: 4, c: 'b' }, { bone: 'root', s: 'cyl', at: [0, 78, 112], rot: [-52, 0, 0], r: 27, r2: 19, h: 80, n: 7, c: 'a' }, { bone: 'root', s: 'cyl', at: [0, -108, 78], rot: [100, 0, 0], r: 28, r2: 3, h: 120, n: 6, c: 'a' }, { bone: 'root', s: 'box', at: [40, 30, 24], size: [28, 34, 50], taper: [1.2, 1.1], c: 'c', mirror: true }, { bone: 'root', s: 'box', at: [38, -44, 24], size: [30, 36, 50], taper: [1.2, 1.1], c: 'c', mirror: true },
    { bone: 'wingR', s: 'box', at: [86, -14, 14], size: [170, 92, 6], taper: [.6, .5], c: 'c', mirror: true }, { bone: 'head', s: 'box', at: [0, 18, 10], size: [48, 62, 36], taper: [.7, .8], c: 'a' }, { bone: 'head', s: 'box', at: [0, 56, 2], size: [32, 32, 18], c: 'b' }, { bone: 'head', s: 'cyl', at: [17, -18, 38], rot: [35, 0, 0], r: 8, r2: 0, h: 46, n: 5, c: 'b', mirror: true }, { bone: 'head', s: 'box', at: [19, 38, 18], size: [7, 10, 8], c: 'g', mirror: true }] },
  baron: { ink: { width: 2.8, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], mid: ['root', 0, 0, 120], head: ['mid', 0, 26, 120] }, colors: { a: '#6d4a86', b: '#b89ac8', c: '#3c2a52', g: '#ff8a7a' }, parts: [{ bone: 'root', s: 'loft', n: 9, loft: [[-10, 112, 104], [40, 88, 80], [125, 66, 60]], c: 'a' }, { bone: 'mid', s: 'loft', n: 9, loft: [[-6, 67, 60], [60, 58, 52, 8], [122, 48, 42, 22]], c: 'a' }, { bone: 'root', s: 'ball', at: [0, 56, 60], r: [52, 34, 62], n: 7, rings: 4, c: 'b' }, { bone: 'mid', s: 'ball', at: [0, 42, 46], r: [36, 22, 56], n: 7, rings: 4, c: 'b' }, { bone: 'root', s: 'cyl', at: [86, 40, 60], rot: [-20, 50, 0], r: 18, r2: 2, h: 130, n: 5, c: 'c', mirror: true },
    { bone: 'head', s: 'box', at: [0, 22, 24], size: [100, 92, 62], taper: [.7, .8], c: 'a' }, { bone: 'head', s: 'box', at: [0, 62, 4], size: [78, 46, 26], c: 'b' }, { bone: 'head', s: 'cyl', at: [42, -8, 72], rot: [20, 30, 0], r: 14, r2: 0, h: 72, n: 5, c: 'c', mirror: true }, { bone: 'head', s: 'box', at: [28, 66, 34], size: [16, 6, 10], c: 'g', mirror: true }] },
  dummy: { ink: { width: 2.4, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 0, 132] }, colors: { s: '#d8b877', w: '#7a5a42', c: '#c9483c' }, parts: [{ bone: 'root', s: 'box', at: [0, 0, 5], size: [78, 78, 10], c: 'w' }, { bone: 'root', s: 'cyl', at: [0, 0, 44], r: 8, h: 80, n: 6, c: 'w' }, { bone: 'root', s: 'loft', n: 8, at: [0, 0, 92], loft: [[-34, 24, 20], [0, 30, 25], [34, 25, 21]], c: 's' }, { bone: 'root', s: 'box', at: [0, 0, 112], size: [128, 13, 13], c: 'w' }, { bone: 'root', s: 'loft', n: 8, at: [0, 0, 90], loft: [[-5, 31, 26], [5, 31, 26]], c: 'c' }, { bone: 'head', s: 'ball', at: [0, 0, 18], r: 22, n: 7, rings: 5, c: 's' }, { bone: 'head', s: 'loft', n: 8, at: [0, 0, 16], loft: [[-4, 23, 23], [4, 23, 23]], c: 'c' }] },
  /* Ike's bike, a plain shape for now */
  bike: { ink: { width: 2, color: '#1c1424' }, bones: { root: [null, 0, 0, 0] }, colors: { t: '#1e1a22', h: '#9a9aa2', r: '#b8322e', k: '#26212a', c: '#c9c9d1', e: '#6f6c74' }, parts: [{ s: 'cyl', rot: [0, 90, 0], at: [0, 58, 26], r: 26, h: 12, n: 10, c: 't' }, { s: 'cyl', rot: [0, 90, 0], at: [0, -58, 26], r: 26, h: 12, n: 10, c: 't' }, { s: 'cyl', rot: [0, 90, 0], at: [0, 58, 26], r: 10, h: 15, n: 8, c: 'h' }, { s: 'cyl', rot: [0, 90, 0], at: [0, -58, 26], r: 10, h: 15, n: 8, c: 'h' },
    { s: 'box', at: [0, 0, 40], size: [12, 96, 14], c: 'r' }, { s: 'box', at: [0, 14, 58], size: [28, 36, 18], c: 'r' }, { s: 'box', at: [0, -22, 60], size: [24, 34, 8], c: 'k' }, { s: 'box', at: [0, 4, 30], size: [24, 28, 22], c: 'e' }, { s: 'box', at: [0, 50, 52], rot: [-20, 0, 0], size: [8, 6, 48], c: 'c' }, { s: 'box', at: [0, 54, 76], size: [58, 6, 6], c: 'c' }, { s: 'box', at: [10, -50, 22], size: [6, 40, 6], c: 'c' }] },
  gatepost0: { bones: { root: [null, 0, 0, 0] }, colors: { a: '#4a4f63', b: '#3f8fe0' }, parts: [{ s: 'box', at: [0, 0, 12], size: [52, 52, 24], c: 'a' }, { s: 'box', at: [0, 0, 84], size: [30, 30, 130], c: 'a' }, { s: 'box', at: [0, 0, 158], size: [40, 40, 20], c: 'b' }] },
  gateweb0: { bones: { root: [null, 0, 0, 0] }, colors: { b: '#3f8fe0' }, parts: [{ s: 'box', at: [0, 0, 74], size: [316, 6, 116], c: 'b' }] },
  gatepost1: { bones: { root: [null, 0, 0, 0] }, colors: { a: '#4a4f63', b: '#e0404a' }, parts: [{ s: 'box', at: [0, 0, 12], size: [52, 52, 24], c: 'a' }, { s: 'box', at: [0, 0, 84], size: [30, 30, 130], c: 'a' }, { s: 'box', at: [0, 0, 158], size: [40, 40, 20], c: 'b' }] },
  gateweb1: { bones: { root: [null, 0, 0, 0] }, colors: { b: '#e0404a' }, parts: [{ s: 'box', at: [0, 0, 74], size: [316, 6, 116], c: 'b' }] },
  rubble: { bones: { root: [null, 0, 0, 0] }, colors: { a: '#7c819a', b: '#5f647e' }, parts: [{ s: 'cyl', at: [0, 0, 10], r: 74, r2: 66, h: 22, n: 8, c: 'b' }, { s: 'box', at: [-26, 10, 34], rot: [10, 18, 20], size: [42, 40, 40], c: 'a' }, { s: 'box', at: [30, -18, 28], rot: [-14, 8, 50], size: [34, 30, 28], c: 'a' }, { s: 'box', at: [16, 30, 24], rot: [4, -20, 10], size: [24, 26, 22], c: 'b' }] } };

  /* ---------- effects: a file for each champion in fx/, sharing env. kit.js is the tools they all use ---------- */
const env = { wipe: [], /* what each effects file clears when a new match starts */ R, light: R.light, get POS() { return POS; }, get NOW() { return NOW; }, get UNITS() { return UNITS; }, faceOf, RAD, get RATE() { return RATE; }, unitOf, PITCH, Geo, hex, TX, clamp }, share = o => Object.defineProperties(env, Object.getOwnPropertyDescriptors(o)); share(Effects.kit(env));

  const {
    fly,
    boltOf,
    starOf,
    gemOf,
    bowOf,
    npic,
    rnd,
    ASH,
    DUST,
    DROP,
    pop,
    puff,
    SMOKE,
    FLAME,
    fx,
    set,
    WATER,
    FOAM,
    JET
  } = env;

  const LIGHT = [['#ffffff', '#eafaff', '#9be8ff', '#7fd8f7'], ['#ffffff', '#fff0ec', '#ffb09a', '#ff7f6a']];
  const BOLT = LIGHT.map(c => boltOf(...c));
  const STAR = LIGHT.map(c => starOf(c[0], c[2]));
  const ORB = LIGHT.map(c => gemOf(c[0], c[2], c[3]));
  const BOW = LIGHT.map(c => bowOf(c[0], c[2]));
  const GEM = [gemOf('#8fb4ff', '#c4d8ff', '#5b82e0'), gemOf('#ff8a7a', '#ffc4b8', '#d8574a')];
  /* effects drawn by shaders on their own glowing layer (vfx.js): Eon's Q for now. What is not there gets sparks and
     ribbons from juice.js */
  // sparks, trails and how hits land, from juice.js. kills: your last hits since game.js looked
  const VX = Vfx.create(R.renderer);
  /* ---------- shaders only some champions need. The page has to wait for every shader, up to a second for a big one, and Firefox forgets them
     between visits. So a page only waits for those of the champions who are there. The rest follow while nobody is busy, one at a time.
     A browser that can go on drawing meanwhile (R.ahead, Chrome) is asked for all of them right away */
  const OWN = {
    all: () => [VX.warm(), ...env.smogJobs()],
    eon: () => VX.jobs('eon', R.prep),
    gimbal: () => [R.prepMetal(), ...VX.jobs('gimbal', R.prep)],
    clobber: () => [{ name: 'Dust', start: () => env.bladesReady(false), finish() {} }],
    boulder: () => [{ name: 'Dust', start: () => env.bladesReady(false), finish() {} }],
    ike: () => [R.prepGhost(), { name: 'Blood and blades', start: () => env.bladesReady(true), finish() {} }], // he hides
    crow: () => [R.prepGhost()] // her crow fades as it flies off
  };
  const jobs = [];
  const asked = new Set();
  let restT = 0;
  const own = (k, need) => {
    if (OWN[k] && !asked.has(k)) {
      asked.add(k);
      for (const q of OWN[k]()) {
        const j = Object.assign(q, { k, need, on: !q.start, asked: !q.start });
        if (R.ahead) begin(j);
        jobs.push(j);
      }
    }
    if (need) {
      for (const j of jobs) {
        if (j.k !== k) continue;
        j.need = true;
        begin(j);
      }
    }
  };
  const begin = j => {
    if (j.asked) return;
    j.asked = true;
    j.start().then(() => {
      j.on = true;
    });
  };
  let more = true; // is there anything hidden left to get ready (R.askOne)
  let later = ''; // what is loading behind the game, and when that was last true
  let laterT = 0;
  const nameOf = k => Cast.LIST[k]?.name || 'effects';
  /* every picture: keys are the champions who are there, free is true while a short stop would bother nobody, next: who may come later, mine: your own champion */
  function soon(keys, free, next, mine) {
    env.styleHere(keys);
    env.drawnHere(keys, mine);
    own('all', true);
    for (const k of keys) own(k, true);
    if (R.dry) more = true;
    if (R.ahead) for (const k in OWN) own(k, false);
    /* whatever uses a shader for the first time waits for every shader that is still on its way, not only for its own. So nothing is finished before all are ready */
    let i = R.ahead || !R.unready() ? jobs.findIndex(j => j.need && j.on) : -1;
    if (i < 0 && free && performance.now() > restT) {
      restT = performance.now() + 350;
      const busy = R.unready();
      if (busy || jobs.length) laterT = performance.now();
      if (busy) return; // one at a time: in Firefox the picture waits while one is on its way
      if (more) more = R.askOne();
      else {
        if (!jobs.length) {
          const k = next.find(q => OWN[q] && !asked.has(q));
          if (k) own(k, false);
        }
        i = jobs.findIndex(j => j.on);
        if (i < 0 && jobs.length) begin(jobs[0]);
      }
      later = more ? 'effects' : jobs.length ? nameOf(jobs[0].k) : later;
    }
    if (i < 0) return;
    const [j] = jobs.splice(i, 1);
    PF.in('Getting shaders ready');
    j.finish();
    PF.out();
  }
  /* what is still missing of the place, these champions and their shaders, for the loading screen */
  const missing = (keys, match) => ({
    sheets: match ? env.drawnLeft() : [0, 0], // your own champion's drawn effects: how many are missing, of how many
    place: match ? !city || Works.busy : !(city || bath),
    models: keys.filter(k => !stubOf(k) && !asset(skin(k))).map(nameOf),
    shaders: R.unready() + jobs.filter(j => j.need).length,
    all: R.shaders,
    surfaces: window.Ground?.main?.waiting || 0
  });
  const FX = Juice.create(R, PITCH);
  const kills = [];
  asset('jerrycan');
  asset('cigarette');
  /* steam vent puffs; F reads a setting of the Effects tab (window.FX, from fx/kit.js) */
  const F = id => window.FX.get(id);
  /* the houses' look (city.js): a colour for each district, roofs, the outline round each block. Changing one builds
     the city again (see cityFx in frame) */
  const CL0 = City.LOOK;
  fx('City', [['city.mask', 'Keep every color inside the gamut (0 = off)', CL0.mask, 0, 1, 1, ''], ['city.shape', 'Gamut shape', CL0.shape, 0, 5, 1, City.SHAPES], ['city.hue', 'Turn the gamut (its main hue, the palette turns with it)', CL0.hue, 0, 360, 1, ' degrees'], ['city.reach', 'How far the point reaches (saturation)', CL0.reach, 0, .35, .005, ''], ['city.round', 'Size of the round end (teardrop, how wide the greys go)', CL0.round, 0, .2, .005, ''],
  ['city.flat', 'How flat (less light and shadow)', CL0.flat, 0, 1, .01, ' x'], ['city.value', 'Value contrast (1 = as made)', CL0.value, 0, 1.5, .01, ' x'],
  ['city.cHarbor', 'House color by the harbor', CL0.cHarbor, 0, 0, 0, 'color'], ['city.cMiddle', 'House color in the middle', CL0.cMiddle, 0, 0, 0, 'color'], ['city.cCity', 'House color in the city', CL0.cCity, 0, 0, 0, 'color'],
  ['city.roof', 'Roof brightness', CL0.roof, .3, 1.5, .01, ' x'], ['city.vary', 'How much houses in a block differ', CL0.vary, 0, .4, .01, ' x'], ['city.blockVary', 'How much blocks differ from each other', CL0.blockVary, 0, .6, .01, ' x'],
  ['city.line', 'Line where the street meets the buildings (0 = off)', CL0.line, 0, 1, 1, ''], ['city.cLine', 'That line\'s color', CL0.cLine, 0, 0, 0, 'color'], ['city.lineW', 'That line\'s width', CL0.lineW, 1, 40, .5, ' units']]);
  const cityLook = () => Object.fromEntries(Object.keys(CL0).map(k => [k, F('city.' + k)]));
  let cityFx = 0;
  function zone(z, T, items) {
    if (env.jerrySlide.fire(z)) return; // the trail of Jerry's slide looks the same in every style
    if (env.restyled('zone', z)) return;
    const left = z.d - z.t;
    if (z.k === 'toot') return whistle(z);
    if (z.k === 'wbomb') return waterBomb(z);
    if (z.k === 'slip') return;
    if (z.k === 'can') {
      const m = asset('jerrycan');
      const k = clamp(z.t / z.d, 0, 1);
      if (m) {
        items.push({
          model: m,
          x: z.fx + (z.x - z.fx) * k,
          y: z.fy + (z.y - z.fy) * k,
          z: 130 * (1 - k) + Math.sin(k * Math.PI) * 190,
          face: faceOf(z.x - z.fx, z.y - z.fy),
          roll: -k * 9,
          scale: 135,
          ink: INK
        });
      }
    } else if (z.k === 'oil') {
      const m = asset('jerrycan');
      if (m) {
        items.push({
          model: m,
          x: z.x,
          y: z.y,
          z: 12,
          face: z.x * .01,
          roll: 1.5708,
          scale: 135 * clamp(left * 4, .01, 1),
          ink: INK
        });
      }
    } else if (env.coded() && (z.k === 'flame' || z.k === 'ember' || z.k === 'spill') && env.burning(z)) {
      return; // his fire made in code (fx/smokey.js)
    } else if (z.k === 'flame' && smPic()) {
      const fade = clamp((z.d - z.t) * 3, 0, 1) * Math.min(1, z.t * 8);
      if (z.half) {
        for (let i = 0; i < SM.trailFlames; i++) {
          const a = i * 2.4 + z.x;
          const r = z.r * .45 * (i ? 1 : 0);
          fire(
            items,
            z.x + Math.cos(a) * r,
            z.y + Math.sin(a) * r,
            SM.trailFlameSize * fade,
            i + Math.floor(z.x + z.y),
            T
          );
        }
      } else {
        fireRing(z, fade, T, items);
      }
    } else if (z.k === 'ember') {
      if (smPic()) {
        fireRing(z, clamp((z.d - z.t) * 3, 0, 1) * Math.min(1, z.t * 8), T, items);
        const k = z.t / SM.burstTime;
        if (k < 1) {
          const m = npic('smfburst', 'face', 16 * SM.burstGlow * (1 - k * k));
          if (m) {
            items.push({
              model: m,
              x: z.x,
              y: z.y,
              z: 50,
              scale: SM.burst * (.35 + .65 * (1 - (1 - k) ** 3)) + .01
            });
          }
        }

        if (!burstSeen.has(z) && z.t < .15) {
          burstSeen.add(z);
          for (let i = 0; i < SM.burstSparks; i++) {
            const a = (i / SM.burstSparks) * 6.2832 + Math.random();
            const v = SM.burstSpeed * (.5 + Math.random() * .6);
            ember(z.x, z.y, 40, {
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v,
              vz: 150 + Math.random() * 250,
              g: 900,
              life: .45 + Math.random() * .3,
              k: 4 + ((Math.random() * 3) | 0)
            });
          }
        }
      }
      spread(5, z.r * .6, (x, y, i) =>
        fire(items, z.x + x, z.y + y, .62 * Math.sin(clamp(z.t / z.d, 0, 1) * Math.PI), i, T)
      );
    } else if (z.k === 'dust') {
      /* first his boots strike sparks, then the dust comes up */
      for (let i = 0; i < 16; i++) {
        const t0 = (i / 16) * .13;
        const k = (z.t - t0) / (.16 + rnd(i, 5) * .16);
        if (k <= 0 || k >= 1) continue;
        const a = (rnd(i, 6) - .5) * 1.7;
        const c = -Math.cos(a);
        const s = -Math.sin(a);
        const far = 60 + t0 * 900;
        const v = (90 + rnd(i, 7) * 150) * (1 - (1 - k) ** 2);
        items.push({
          model: ASH,
          x: z.x + z.fx * far + (z.fx * c - z.fy * s) * v,
          y: z.y + z.fy * far + (z.fy * c + z.fx * s) * v,
          z: 8 + Math.sin(k * Math.PI) * (22 + rnd(i, 8) * 40),
          face: i + k * 9,
          scale: (.3 + rnd(i, 9) * .35) * (1 - k * k) + .01
        });
      }

      for (let i = 0; i < 24; i++) {
        const t0 = .1 + rnd(i, 4) * .35;
        const k = (z.t - t0) / (z.d - t0);
        if (k <= 0 || k >= 1) continue;
        const a = (rnd(i) - .5) * 2.3;
        const far = (1 - (1 - k) ** 3) * z.r * (.45 + rnd(i, 1) * .75) - 30;
        const c = -Math.cos(a);
        const s = -Math.sin(a);
        const dx = z.fx * c - z.fy * s;
        const dy = z.fy * c + z.fx * s;
        items.push({
          model: DUST,
          x: z.x + z.fx * 60 + dx * far,
          y: z.y + z.fy * 60 + dy * far,
          z: 12 + rnd(i, 2) * 46 * k + 10 * k,
          face: i + k * 2,
          scale: (1.5 + rnd(i, 3) * 2) * Math.min(1, k * 7) * Math.min(1, (1 - k) * 2.6) + .01
        });
      }
    } else if (z.k === 'bouldercurve') {
      boulder.wall(z, items);
    } else if (z.k === 'giantrock') {
      boulder.rock(z, items);
    } else if (z.k === 'bbbomb') {
      env.beeboBomb(z, items);
    } else if (crowKit.air(z, items) || jerryKit.air(z, items)) {
      // Crow's abilities
    } else if (tarot.flying(z, items)) {
      // her cards in the air
    } else if (z.k === 'spill') {
      if (smPic() && z.t > z.half) {
        const t = z.t - z.half;
        const out = clamp((z.d - z.t) * 2, 0, 1);
        const n = Math.round(SM.rFlames);
        for (let i = 0; i < n; i++) {
          const q = (i + .5) / n;
          const age = t - q * z.fy;
          if (age <= 0) continue;
          const a = z.fx + q * 6.2832 + (rnd(i, 30) - .5) * .3;
          const r = z.r * (.2 + .72 * rnd(i, 31));
          fire(
            items,
            z.x + Math.cos(a) * r,
            z.y + Math.sin(a) * r,
            SM.rFlameSize * Math.min(1, age * 4) * out * (.7 + .5 * rnd(i, 32)),
            i,
            T
          );
        }
      }

      // the oil and the fire themselves are flat, in ground()
      if (z.t < .6) {
        for (let i = 0; i < DROPS; i++) {
          const q = dropOf(z, i);
          const k = z.t / q.life;
          if (k >= 1) continue;
          const r = 45 + k * (q.d * z.r - 45);

          items.push({
            model: DROP,
            x: z.x + Math.cos(q.a) * r,
            y: z.y + Math.sin(q.a) * r,
            z: 60 * (1 - k) + Math.sin(k * Math.PI) * (q.high ? 150 : 45) + 6,
            face: i + k * 5,
            scale: q.size * (1 - k * .35)
          });
        }
      }
    }
  }
  function ground(z, col, T) {
    if (env.jerrySlide.oil(z)) return true;
    if (env.restyled('ground', z)) return true;
    const left = z.d - z.t;
    const fade = clamp(left * 3, 0, 1);
    const k = clamp(z.t / z.d, 0, 1);
    const edge = (dash = [7, 5], out = 0) => {
      pen.circ(z.x, z.y, z.r + out, 52);
      pen.st(col, 2.5, dash);
    };
    const oil = (r, a) => {
      if (oilOn()) return oilPool(z, r, a, z.k === 'slick' || z.half);
      pen.poly(blot(z, r));
      pen.fill('#120d1a', .86 * a);
      pen.circ(z.x - r * .28, z.y + r * .3, r * .34, 20);
      pen.fill('#5a4c7c', .34 * a);
      pen.circ(z.x + r * .36, z.y - r * .22, r * .18, 16);
      pen.fill('#3f6f86', .3 * a);
    };

    if (z.k === 'bouldercurve') return boulder.edge(z, fade);
    if (z.k === 'giantrock') return boulder.rockSpot(z, col);
    if (z.k === 'bbbomb') return env.beeboRing(z, pen);
    if (crowKit.ground(z, col) || jerryKit.ground(z, col) || tarot.ground(z, col) || wetFloor(z, col)) return true;
    if (z.k === 'gimbaltar') return true; // drawn in frame(), with the surfaces on the street
    /* where Teleport lands, everyone sees it */
    switch (z.k) {
      case 'mercy': // only a clock, the spark that flies is a shot
        return true;
      /* Downpour, an item: fills up until it heals */
      case 'font': {
        pen.circ(z.x, z.y, z.r, 60);
        pen.fill('#3fbf6a', .1);
        pen.st(col, 4, [10, 7]);
        pen.circ(z.x, z.y, z.r * k, 60);
        pen.fill('#3fbf6a', .16);
        pen.st('#d9ffe4', 3);
        const a = z.r * .16, b = z.r * .05;
        for (const [x, y, w, h] of [[-b, -a, 2 * b, 2 * a], [-a, -b, a - b, 2 * b], [b, -b, a - b, 2 * b]]) {
          pen.poly([[z.x + x, z.y + y], [z.x + x + w, z.y + y], [z.x + x + w, z.y + y + h], [z.x + x, z.y + y + h]]);
          pen.fill('#d9ffe4', .55);
        }
        return true;
      }
      case 'tp': {
        const T = NOW;
        if (env.FDT > 0 && Math.random() < .5) {
          const a = Math.random() * 6.28;
          const r = z.r * (.4 + Math.random() * .6);
          mote('teleport', z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 0, {
            vz: 150 + Math.random() * 220,
            a: .4,
            b: .05,
            life: .8
          });
        }
        pen.alpha = fade;
        pen.circ(z.x, z.y, z.r, 48);
        pen.fill('#8b5cf6', .2);
        pen.st('#c9b2ff', 4, [9, 6]);
        pen.circ(z.x, z.y, z.r * k, 40);
        pen.st('#efe6ff', 3);
        for (let i = 0; i < 3; i++) {
          const q = (T * .8 + i / 3) % 1;
          pen.circ(z.x, z.y, z.r * (1 - q * .8), 36);
          pen.st('#b48cff', 2 + 3 * q);
        }
        pen.alpha = 1;
        return true;
      }
      case 'ticket':
        env.roamTicket(z); // Roamer's E, see fx/roamer.js
        return true;
      case 'lantern':
        /* the E of his second kit. A thin ring for your own team: from here an ally can take it */
        env.roamTicket(z, 1);
        if (z.team === 0) {
          const reach = Moba.CHAMPS.roamer.kit.eTake;
          pen.alpha = Math.min(1, z.t * 3, left * 3) * .55;
          pen.circ(z.x, z.y, reach, 72);
          pen.st('#b88aff', 3, [18, 16]);
          pen.alpha = 1;
        }
        return true;
      case 'scout':
        return env.scouting(pen, z); // the trinket, see fx/scout.js
      case 'toot':
        return true; /* her whistle is drawn in 3D, see whistle() */
      case 'can':
        edge();
        return true;
      case 'oil':
        oil(z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), fade);
        edge();
        return true;
      case 'slick':
        /* a spot of Smokey's E trail: oil without a ring, so the spots run together */
        oil(z.r * (1 - (1 - Math.min(1, z.t * 6)) ** 3), fade);
        return true;
      case 'flame':
        /* half: a burning trail spot, no ring */
        {
          const fl = floorFire();
          oil(z.r, fade);
          if (env.coded()) {
            if (!z.half) edge(null, 5); // the team's color, just outside the white edge of the fire
            return true;
          }
          pen.poly(blot(z, z.r));
          pen.fill('#ff7420', (.56 + .07 * Math.sin(T * 13)) * fade * fl);
          pen.circ(z.x, z.y, z.r * .55, 30);
          pen.fill('#ffb03a', .3 * fade * fl);
        }
        if (!z.half) edge(null);
        return true;
      case 'ember':
        if (env.coded()) {
          edge(null, 5);
          return true;
        }
        pen.circ(z.x, z.y, z.r * Math.min(1, z.t * 12), 30);
        pen.fill('#ff9d3c', .5 * (1 - k) * floorFire());
        pen.st(col, 3);
        return true;
      case 'dust':
        if (z.t > .1) {
          pen.poly(blot(z, z.r * Math.min(1, (z.t - .1) * 6), .08));
          pen.fill('#c2a67f', .32 * fade);
        }
        edge();
        return true;
      case 'spill': {
        const n = Cast.flood(z);
        const N = n < 1 ? 168 : 108;
        const at = (a, r) => [z.x + Math.cos(a) * r, z.y + Math.sin(a) * r];
        const rim = a => z.r * (.992 + .008 * Math.sin(a * 5 + z.x));
        /* round fingers of different lengths while the oil flies out, a round pool once it has landed. s is how far
           behind the front */
        const front = (a, s = 1) => {
          if (n >= 1) return rim(a) * s;
          const q = ((((a / 6.2832) * 14 + z.x * .01) % 14) + 14) % 14;
          const i = Math.floor(q);
          const u = Math.abs(q - i - .5) / (.3 + .16 * rnd(i, 14));
          const f = u < 1 ? (1 - u ** 3) * (.25 + 1.1 * rnd(i, 15)) : 0;
          return rim(a) * s * Math.min(1, n * (1 + (1 - n) * (f - .28)));
        };
        const ring = s => Array.from({ length: N }, (_, i) => at((i / N) * 6.2832, front((i / N) * 6.2832, s)));

        const sheen = (s, lw, a) => {
          if (a <= 0) return;
          pen.alpha = a;
          pen.poly(ring(s));
          pen.st('#5a4c7c', lw);
          pen.alpha = 1;
        };

        if (oilOn()) {
          oilSplash(z, n, fade);
        } else {
          if (n < 1) {
            for (let i = 0; i < DROPS; i++) {
              const q = dropOf(z, i);
              const r = q.d * z.r;
              if (z.t < q.life || r < front(q.a)) continue;
              pen.circ(...at(q.a, r), 8 + q.size * 6, 12);
              pen.fill('#120d1a', .86);
            }
          }

          const pts = ring(1);
          pen.poly([[z.x, z.y], ...pts, pts[0]]);
          pen.fill('#120d1a', .86 * fade);
          for (const [x, y, r, c, a] of [[-.28, .3, .34, '#5a4c7c', .34], [.36, -.22, .18, '#3f6f86', .3], [.1, .62, .12, '#5a4c7c', .3], [-.5, -.42, .15, '#5a4c7c', .26]]) {
            pen.circ(z.x + x * z.r * n, z.y + y * z.r * n, r * z.r * n, 22);
            pen.fill(c, a * fade);
          }

          const calm = clamp((z.t - .15) / .5, 0, 1);
          sheen(.955, 4 + 8 * (1 - n), 1 - calm);
          sheen(.45 + .4 * calm, 3, .7 * (1 - calm));
          sheen(.2 + .45 * calm, 3, .5 * (1 - calm));
        }
        /* the fire goes around with him. Bands by how long a spot has burned, brightest at the front */
        const t = z.t - z.half;
        const W = [0, .05, .12, .2, .31, 99];
        const C = ['#fff0b0', '#ffdb78', '#ffc23a', '#ff9424', '#ff7420'];
        const A = [.92, .86, .8, .7, .56 + .05 * Math.sin(T * 11)];
        if (t > 0 && !env.coded()) {
          const far = Array.from({ length: N + 1 }, (_, i) => {
            const q = i / N;
            const w = .014 * Math.sin(q * 75 - T * 10) + .01 * Math.sin(q * 130 + T * 14);
            return W.map(
              (s, j) => rim(z.fx + q * 6.2832) * clamp((t - s - (j ? w : 0) - q * z.fy) / Cast.FIRELAG, 0, 1)
            );
          });

          for (let i = 0; i < N; i++) {
            const a = z.fx + (i / N) * 6.2832;
            const b = a + 6.2832 / N;
            const p = far[i];
            const q = far[i + 1];
            for (let j = 0; j < 5; j++) {
              if (p[j] > p[j + 1] || q[j] > q[j + 1]) {
                pen.poly([at(a, p[j + 1]), at(a, p[j]), at(b, q[j]), at(b, q[j + 1])]);
                pen.fill(C[j], A[j] * fade * floorFire());
              }
            }
          }
        }
        edge(t > 0 ? null : undefined, t > 0 && env.coded() ? 5 : 0);
        return true;
      }
    }
    return false;
  }

  /* ---------- what each unit is doing, remembered between pictures ---------- */
  let ST = new Map();

  const state = u => {
    let s = ST.get(u.id);
    if (!s) {
      ST.set(
        u.id,
        (s = {
          face: faceOf(u.fx || 0, u.fy || 1),
          clip: 'idle',
          t: Math.random() * 3,
          k: 1,
          from: null,
          v: 0,
          x: null,
          n: 0,
          up: 0
        })
      );
    }
    return s;
  };
  let SPIN = new Map(); // who is in the middle of Smokey's R, by the zone it makes

  const reset = () => {
    leaving = [];
    PEOPLE.clear();
    VX.clear();
    ST = new Map();
    env.sparks = [];
    env.calm();
    env.stormClear();
    env.hexClear();
    env.catsClear();
    env.quakeClear();
    env.ticketClear();
    env.chainsClear();
    env.roamClear();
    FX.clear();
    env.puffs = [];
    env.prints = [];
    bladeClear();
    for (const f of env.wipe) f();
    env.cracksClear();
    GimbalLock.reset();
  };
  /* how high on a body a hit lands, how big its pieces are, and their colours */
  const CHEST = { melee: 44, caster: 40, cannon: 56, super: 74, wolf: 44, pup: 34, stone: 34, ember: 84, flow: 84, dragon: 100, baron: 170 };
  const chest = u => (u.kind === 'building' ? 90 : u.kind === 'champ' ? 84 : CHEST[u.type] || 60);
  const HUNK = { cannon: 1.35, super: 1.7, pup: .8, ember: 1.6, flow: 1.6, dragon: 2.4, baron: 3 };
  const hues = {};
  const pieces = u =>
    u.kind === 'minion'
      ? Juice.TEAMS[u.team ? 1 : 0]
      : hues[u.type] ||
        (hues[u.type] = [
          '#ffffff',
          (SHAPES[u.type] || SHAPES.stone).colors.a,
          (SHAPES[u.type] || SHAPES.stone).colors.b
        ]);
  /* look.fx in champs.js: who has sparks and ribbons from juice.js. The others draw their own */
  const styled = key => !!((Cast.LIST[key] && Cast.LIST[key].look) || {}).fx;
  /* a champion's hit lands. power: 1 a basic attack, 2 an ability. mine: it is yours, so it is drawn at full strength */
  // Gimbal's: a shorter body flash, so his impact owns the moment of contact
  function hit(by, t, power, mine, name, c) {
    const d = Math.hypot(t.x - by.x, t.y - by.y);
    const dx = d > 1 ? (t.x - by.x) / d : by.fx;
    const dy = d > 1 ? (t.y - by.y) / d : by.fy;
    const p = mine ? power : power * .6;
    const r = t.kind === 'building' ? t.r * .9 : t.r * .3;
    if (!styled(by.key));
    else if (name === 'eonqhit') {
      VX.flash('land', { x: t.x - dx * r, y: t.y - dy * r, z: chest(t), dx, dy });
    } else {
      FX.impact([t.x - dx * r, t.y - dy * r, chest(t)], dx, dy, p, Juice.styleOf(by.key, by.team), t.dead);
    }
    if (by && by.key === 'gimbal') svLog('flash+flinch', t.id);
    if (!t.stub) {
      FX.struck(
        state(t),
        dx,
        dy,
        t.kind === 'building'
          ? p * .12
          : p * ((t.k && t.k.boss) || t.pid === 'me' ? .3 : t.kind === 'champ' ? .7 : 1)
      );
      if (c) {
        const h = state(t).hx;
        h.c = c;
        h.flash *= .5;
      }
    }
  }
  /* remember who hurt it last, so a body knows which way to break and whether it was your last hit */
  const tag = (by, t, mine) => {
    if (t.stub) return;
    const s = state(t);
    const d = Math.hypot(t.x - by.x, t.y - by.y) || 1;
    s.tag = { mine, at: NOW * 1000, dx: (t.x - by.x) / d, dy: (t.y - by.y) / d, c: Juice.styleOf(by.key, by.team) };
  };

  function slain(t, by) {
    const d = by ? Math.hypot(t.x - by.x, t.y - by.y) || 1 : 1;
    const c = Juice.styleOf(by && by.key, by ? by.team : 1 - t.team);
    /* no pieces for a champion: the body falls over and stays, see fallen(). The training dummy still breaks */
    if (t.prop) FX.shatter([t.x, t.y, 84], by ? (t.x - by.x) / d : 0, by ? (t.y - by.y) / d : 0, 1.5, Juice.TEAMS[t.team ? 1 : 0], true, c);
    FX.ring([t.x, t.y, 14], 30, 190, 16, .32, c, true);
  }
  /* a body: white for a blink, then it breaks. Returns false once there is nothing left to draw */
  function falling(u, s, x, y, dt) {
    if (!s.down) s.down = { t: 0, fresh: s.x != null };
    const k = s.down;
    const g = s.tag && NOW * 1000 - s.tag.at < 700 ? s.tag : null;
    if (g && g.mine && !k.told && k.fresh) {
      k.told = 1;
      kills.push(u);
    }
    k.t += dt;
    if (k.t < .055 && k.fresh) return true;
    if (!k.done) {
      k.done = 1;
      if (k.fresh) {
        FX.shatter(
          [x, y, chest(u)],
          g ? g.dx : 0,
          g ? g.dy : 0,
          HUNK[u.type] || 1,
          pieces(u),
          !!(g && g.mine),
          g ? g.c : null
        );
      }
    }
    return false;
  }
  const hitOf = (k, c) => ((INFO[k] || {}).events || {})[c] ?? .4;
  const has = (m, c) => m.clips.some(q => q.name === c);
  const longOf = (m, c) => (m.clips.find(q => q.name === c) || { duration: 1 }).duration;
  /* start a move so that its hit lands d seconds from now */
  function act(u, clip, d) {
    if (personAct(u, clip, d)) return;
    const s = state(u);
    s.rest = null;
    s.still = 0;
    const h = hitOf(u.key, clip);
    const L = Cast.LIST[u.key].look || {};
    /* upper: moves that lie over whatever her legs are doing, so she keeps running under them. See over in gfx.js */
    if ((L.upper || []).includes(clip)) return void (s.over = { clip, t: 0, k: 0, rate: h / Math.max(.05, d), hit: h, legs: u.moving ? 0 : 1 });
    const t0 = L.snap && (L.attack || []).includes(clip) ? h * L.snap : 0;
    /* snap: skip that much of a basic attack's wind up, so the punch comes at once */
    s.act = { clip, rate: (h - t0) / Math.max(.05, d), hit: h, t0, d: Math.max(.05, d), e: 0 };
    s.fresh = 1;
    s.t0 = 0;
  }

  function blendTo(s, clip, t, mix) {
    s.from = { clip: s.clip, t: s.t, once: s.once };
    s.once = false;
    s.k = 0;
    s.mix = mix;
    s.clip = clip;
    s.t = t;
  }

  /* gait in the .json of a model: it has a move for setting off ("runstart"), so he pushes off instead of fading from standing to running.
     start: where in the run it ends. Gives back true while it is shown. A hard turn sets off again, the other way.
     Stopping has no move on purpose: he stands at once, a stop that plays out gets in the way every time he stops to shoot */
  function setOff(s, u, m, G, run, dt) {
    if (!run) {
      if (s.clip !== 'run' && s.clip !== 'runstart') return false;
      blendTo(s, 'idle', 0, .1);
      return true;
    }
    const pace = clamp((s.v || 0) / ((INFO[u.key] || {}).speed || 330), .8, 1.7);
    const back = (s.wasX ?? u.fx) * u.fx + (s.wasY ?? u.fy) * u.fy; // below 0: he turned more than a quarter since a moment ago
    if (s.clip === 'runstart' && !(back < -.4 && s.t > .2)) {
      s.t += dt * pace;
      if (s.t >= longOf(m, 'runstart') - .01) blendTo(s, 'run', G.start, .08);
      return true;
    }
    if (s.clip === 'run' && back >= -.4) return false;
    blendTo(s, 'runstart', s.clip === 'run' ? .06 : 0, .07);
    s.once = true;
    return true;
  }

  /* he leans into a turn: toward where he goes now and away from where he went a moment ago, for a model with gait */
  function bank(s, u, dt) {
    const k = 1 - Math.exp(-dt * 9);
    s.wasX = (s.wasX ?? u.fx) + (u.fx - (s.wasX ?? u.fx)) * k;
    s.wasY = (s.wasY ?? u.fy) + (u.fy - (s.wasY ?? u.fy)) * k;
    const x = u.fx - s.wasX, y = u.fy - s.wasY, d = Math.hypot(x, y);
    return d > .02 ? [x / d, y / d, Math.min(1, d) * 17 * RAD] : null;
  }

  /* seconds until he is there, while he channels Recall or Teleport */
  const channeling = u => (u.dead || u.stun > 0 ? null : u.recall > 0 ? u.recall : u.port ? Math.max(.01, u.port.t) : null);
  let HID = null; // who is invisible right now, from the engine
  let leaving = []; // enemies who just turned invisible: the last picture of them, fading out where it was
  const LEAVE = .2;
  /* a champion moved by human.js. The strike waits for the rules: landed() is their word that it hit. DRESS: what the
     Workshop changes about how somebody looks and moves */
  const PEOPLE = new Map();
  const MOVESOF = {};
  const DRESS = {};
  const cues = [];
  const TICK = Moba.TICK;

  const movesOf = k => {
    if (!(k in MOVESOF)) {
      MOVESOF[k] = null;
      fetch(at('moves/' + k + '.json'))
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .then(j => {
          MOVESOF[k] = j;
        })
        .catch(e => again(MOVESOF, k, e, 'moves/' + k));
    }
    return MOVESOF[k];
  };

  /* an ability asks for a move: the bat (swing) or the free hand (anything else that is written as a throw) */
  function personAct(u, clip, d) {
    const LOOK = (Cast.LIST[u.key] || {}).look || {};
    if (!LOOK.human) return false;
    const q = PEOPLE.get(u.id);
    if (!q) return true;
    if (clip === 'swing') q.sw = { id: 'w' + (q.swings = (q.swings || 0) + 1), wind: d, every: 9 };
    else if (q.M[clip]) q.H.toss(clip, d, LOOK.back ? LOOK.back(u) : null);
    return true;
  }
  function person(u, s, m, name, x, y, z, dt, look, scale, items) {
    const M = movesOf(name);
    const o = DRESS[u.key] || {};
    const info = INFO[u.key] || {};
    const LOOKS = (Cast.LIST[u.key] || {}).look || {}; // stance(u) and carry(u) there name a stance and a way to carry the bat for right now
    if (!M || !m.nodes) return;
    let q = PEOPLE.get(u.id);
    if (!q || q.M !== M || q.set !== o.set || q.nodes !== m.nodes) {
      PEOPLE.set(u.id, (q = { M, set: o.set, nodes: m.nodes, H: human(u.key, m.nodes, M, o.set), n: 0, was: null, rushes: 0 }));
    }

    const W = u.wind;
    const H = q.H;
    const left = channeling(u); // Recall or Teleport
    if (W && (!q.was || (W !== q.wind && W.t < q.t - 1e-6))) {
      q.n++;
      q.d = W.t + Math.ceil((W.d - W.t) / TICK - 1e-6) * TICK;
    }
    /* the rules only look every 60th of a second: this is the moment it really lands */
    q.was = W;
    q.wind = W;
    q.t = W ? W.t : 0;
    const t = W && W.t0;

    H.face = o.face ? o.face() : { ...Object.values(info.faces || { a: {} })[0] };
    const k = (o.scale ? o.scale() : 1) * sizeOf(u.key);
    if (H.throwT != null && LOOKS.back) H.from = LOOKS.back(u) || H.from; // the ball that comes back, for the mitt
    if (dt > 0 || !H.D) {
      H.step(dt || 1e-5, {
        x,
        y,
        z,
        face: s.face,
        scale: k,
        move: !!u.moving && !(u.stun > 0),
        stance: (left != null && !u.moving && M.channel && (left < M.channel.go ? M.channel.up : M.channel.stance)) || (LOOKS.stance && LOOKS.stance(u)) || o.stance,
        charge: LOOKS.charge ? LOOKS.charge(u) : null, // winding up: how far, 1 is all the way
        ball: !!(LOOKS.ball && LOOKS.ball(u)), // he has his ball
        sky: LOOKS.sky ? LOOKS.sky(u) : null, // it is up in the air and comes down for him
        carry: (LOOKS.carry && LOOKS.carry(u)) || o.carry,
        fight: u.atk > 0 && !u.moving && !(u.stun > 0),
        wait: q.sw ? 0 : 1,
        look: null,
        attack: W
          ? {
              id: q.n,
              wind: q.d,
              every: W.d / u.def.wind,
              t: Math.min(q.d, W.t + (env.AL || 0) * TICK),
              dist: t && t.x != null ? Math.hypot(t.x - u.x, t.y - u.y) / k : 0
            }
          : q.sw || null
      });
      if (W || (q.sw && (H.doneId === q.sw.id || u.dead || u.stun > 0))) q.sw = null;
    }

    /* where his weight met the street in this picture (puffs in the moves file) */
    if (H.puffs.length) { for (const [px, py, pk, way] of H.puffs) if (env.beeboPuff) env.beeboPuff(px, py, pk, way); H.puffs.length = 0; }
    if ((H.rushes || 0) > q.rushes) {
      q.rushes = H.rushes;
      cues.push(u);
    }
    s.rig2 = H;
    items.push({ ...look, model: m, x, y, z, face: s.face, scale: scale * k, rig: H, eyes: H.eyes, ink: INK, squash: (look.squash || 0) + (H.squash || 0) });
  }
  /* the rules say his swing hit t. Returns false for everybody who is not moved this way */
  /* the bat comes from his right: the blow goes away from him and to his left */
  function landed(u, t, mine) {
    const q = PEOPLE.get(u.id);
    if (!q || !((Cast.LIST[u.key] || {}).look || {}).human) return false;
    q.H.landed();
    const d = Math.hypot(t.x - u.x, t.y - u.y) || 1;
    const fx = d > 1 ? (t.x - u.x) / d : u.fx;
    const fy = d > 1 ? (t.y - u.y) / d : u.fy;
    const a = 48 * RAD;
    const dx = fx * Math.cos(a) - fy * Math.sin(a);
    const dy = fx * Math.sin(a) + fy * Math.cos(a);

    if (!t.stub) {
      FX.struck(
        state(t),
        dx,
        dy,
        t.kind === 'building' ? .15 : (mine ? 1 : .6) * 1.2 * ((t.k && t.k.boss) || t.pid === 'me' ? .3 : 1)
      );
    }
    const near = t.kind === 'building' ? t.r * .9 : 20;
    if (env.beeboCrack && env.off && env.off('beebo', 'splinters')) env.beeboCrack({ x: t.x - fx * near, y: t.y - fy * near, h: Math.min(88, chest(t)) - 14, dx, dy, n: 0 });
    else env.woodHit(t.x - fx * near, t.y - fy * near, Math.min(88, chest(t)), dx, dy, mine ? 1 : .7);
    return true;
  }
  /* how quick a walk is that comes from somewhere else: look.pace names its slider in Effects */
  const paceOf = L => (L.pace ? window.FX.get(L.pace) : 1);

  /* another set of colors for the same model, picked in the Effects tab. Beebo: assets/beebo-magic.glb, made by tools/recolor.py */
  const skin = k => (k !== 'beebo' ? k : ['beebo', 'beebo-magic', 'beebo-soldier'][F('bb.look')] || k);
  /* the soldier is built with a big head, hands and feet, so all of him is drawn smaller and he stands as tall as before */
  const SOLID = [{ bone: 'head', at: [0, -1, 132], r: 36 }]; // the ball his bat stays out of, instead of the one in the moves file: this helmet is bigger
  const sizeOf = k => (k === 'gimbal' ? GimbalAnim.ANIM.size : skin(k) === 'beebo-soldier' ? .88 : 1);
  const human = (k, nodes, M, set) => {
    const H = new Human(nodes, M, set || {});
    if (skin(k) === 'beebo-soldier') Object.assign(H, { solid: SOLID, mitt: 1 });
    return H;
  };

  /* a dead champion: tips over onto their back where they died and lies there until they are back. There are no death
     moves yet, so it is their idle, held still, with arms and legs gone slack (limp in gfx.js). Goro stands on four legs and
     Gimbal on his wheels, so they fall on their side. Seen for the first time when already dead: lying from the start */
  const FALL = .42;
  const SIDEWAYS = { nue: 1, gimbal: 1 };
  function fallen(u, x, y, dt, items) {
    if (u.prop) return;
    const s = state(u);
    if (!s.body) {
      if (!SIDEWAYS[u.key] && !(s.x != null)) s.face = faceOf(u.fx, u.fy);
      s.body = { t: s.x != null ? 0 : 9, clip: s.clip, at: s.t, face: s.face ?? faceOf(u.fx, u.fy) };
      s.act = s.aura = s.guard = s.rest = null;
      s.up = s.kick = s.gone = s.ride = s.hid = 0;
    }
    const B = s.body;
    const n0 = items.length;
    B.t += dt;
    s.x = x;
    s.y = y;
    s.face = B.face;
    const f = Math.min(1, B.t / FALL);
    const over = B.t < FALL ? f * f : 1 - .05 * Math.max(0, Math.sin(((B.t - FALL) / .16) * Math.PI)) * (B.t < FALL + .16 ? 1 : 0); // one small bounce
    const fx = -Math.sin(B.face);
    const fy = Math.cos(B.face);
    const side = SIDEWAYS[u.key];
    const [lx, ly] = side ? [-fy, fx] : [-fx, -fy]; // the way they fall
    const L = Cast.LIST[u.key].look || {};
    const scale = (u.sz || 1) * sizeOf(u.key);
    const half = (side ? 45 : 70) * scale * over; // the middle of the body ends up where they died
    const at0 = {
      x: x - lx * half,
      y: y - ly * half,
      z: (side ? 26 : 15) * scale * over,
      face: B.face,
      scale,
      flash: B.t < .07 ? 1 : 0,
      lean: [lx, ly, over * 88 * RAD],
      ink: INK
    };
    const m = stubOf(u.key) ? null : asset(skin(u.key));
    if (stubOf(u.key)) {
      const v = B.as || (B.as = Object.create(u, { gimbalPose: { value: 'idle' }, gimbalLit: { value: 0 } }));
      stub(v, at0.x, at0.y, at0.z, s, { flash: at0.flash, lean: at0.lean }, u.sz || 1, items); // he puts his own size on top
    } else if (m) {
      const k = Math.min(1, B.t / .18);
      items.push({
        ...at0,
        model: m,
        limp: f,
        anim: { hide: L.hide ? L.hide(u) : null, clip: 'idle', t: 0, from: k < 1 && has(m, B.clip) ? { clip: B.clip, t: Math.min(B.at || 0, longOf(m, B.clip) - .01) } : null, k }
      });
    }
    B.items = items.slice(n0);
    B.x = x;
    B.y = y;
  }

  function champion(u, x, y, dt, items) {
    const s = state(u);
    if (s.body) {
      leaving.push({ u, x: s.body.x, y: s.body.y, items: s.body.items, t: 0 }); // back in the game: the body fades
      s.body = null;
    }
    const m = u.prop || stubOf(u.key) ? null : asset(skin(u.key));
    s.v +=
      ((s.x == null || dt <= 0 ? 0 : Math.min(900, Math.hypot(x - s.x, y - s.y) / dt)) - s.v) * Math.min(1, dt * 12);
    s.x = x;
    s.y = y;
    s.face = turn(s.face, faceOf(u.fx, u.fy), dt * (u.cast || u.wind ? 30 : 16));
    /* gone for a moment, like the start of Clobber's R: he stretches thin and shoots up where he was, then drops down
       thin where he lands and pops back to size */
    if (s.gone > 0 && !u.dead) {
      s.gone -= dt;
      const W = s.warp;
      const m0 = asset(skin(u.key));
      if (!W || !m0 || W.d <= 0) return;
      const p = clamp(1 - s.gone / W.d, 0, 1);
      const up = p < .5;
      const k = up ? p / .5 : (1 - p) / .5;
      const thin = 1 - CL.warpThin * k;
      const sc = u.sz || 1;

      items.push({
        model: m0,
        x: up ? W.x0 : W.x1,
        y: up ? W.y0 : W.y1,
        z: k * k * CL.warpHigh,
        face: s.face,
        scale: sc,
        size: [thin, thin, 1 + (CL.warpLong - 1) * k],
        anim: { clip: has(m0, s.clip) ? s.clip : 'idle', t: s.t || 0, from: null, k: 1 },
        ink: INK
      });
      return;
    }
    s.up = u.up > 0 ? Math.max(s.up, u.up) : 0;
    let z =
      (u.z || 0) +
      (!s.up
        ? 0
        : s.up > 1
          ? 75 * clamp(Math.min((s.up - u.up) / .12, u.up / .08), 0, 1) /* held up */
          : Math.sin(Math.PI * (1 - u.up / s.up)) * 120);
    const scale = (u.sz || 1) * (u.hit < .1 ? 1.05 : 1);
    /* drawing the bow, letting go, and the push back from it */
    const ranged = Cast.LIST[u.key] && u.def && u.def.shot;
    if (u.wind && ranged && styled(u.key) && !u.prop && !env.off(u.key, 'gather')) {
      FX.gather(
        [x + u.fx * 44, y + u.fy * 44, 112 + z],
        clamp(u.wind.t / u.wind.d, 0, 1),
        u.force || 0,
        Juice.styleOf(u.key, u.team)
      );
    }
    if (s.kick > 0) s.kick = Math.max(0, s.kick - dt / .16);

    const b = FX.body(s, x, y, dt);
    x = b.x;
    y = b.y;
    if (b.held) dt = 0;
    const kb = ((s.kick || 0) ** 2 * Juice.J.recoil) / 100;
    x -= u.fx * 11 * kb;
    y -= u.fy * 11 * kb;
    const look = {
      flash: b.flash,
      flashColor: b.flashColor,
      lean: b.lean ? [b.lean[0], b.lean[1], b.lean[2] * .6] : kb ? [-u.fx, -u.fy, .13 * kb] : null,
      squash: (b.squash || 0) * .6
    };
    if (s.aura) Object.assign(look, s.aura.look); // Clobber's combo: a soft glow, and white hair when it is full
    else if (u.burn && u.burn.hot && env.coded()) look.shine = { color: window.FX.get('fire.deep'), much: .16 + .05 * Math.sin(NOW * 23 + u.id) }; // in flames
    if (s.guard) look.shine = s.guard; // the shield of his W, blue

    if (!u.prop && u.key === 'boulder' && boulder.body(u, { ...look, x, y, z, face: s.face, scale }, items, m)) return;
    if (u.prop) {
      items.push({
        ...look,
        model: shape('dummy'),
        x,
        y,
        z,
        face: s.face,
        scale,
        pose: { root: [Math.sin(u.hit * 26) * 14 * Math.exp(-u.hit * 4), 0, 0, 0, 0, 0] },
        ink: INK
      });
      return;
    }
    if (stubOf(u.key)) return stub(u, x, y, z, s, look, scale, items);
    if (!m) return;
    const L = Cast.LIST[u.key].look || {};
    const own = (L.armed && L.armed(u)) || L.attack || ['attack'];
    const /* armed: moves for basic attacks while something is in hand, like Ike's katana */ tips =
        s.tips ||
        (s.tips =
          m.kind === 'asset' && L.goo
            ? { hand: null, case: null }
            : m.kind === 'asset' && L.rest
              ? { cig: null, lip: null, pistol: null, sniper: null }
              : m.kind === 'asset' && u.key === 'clobber'
                ? { handR: null, foreR: null } // his right fist, for the charge of his E in fx/clobber-cel.js
              : m.kind === 'asset' && u.key === 'ike'
                ? { handR: null } // his free hand, for the heart in fx/ike-cel.js
              : m.kind === 'asset' && u.key === 'eon'
                ? { bow: null } // where his attacks leave and his star sits, for fx/eon-cel.js
              : m.kind === 'asset' && u.key === 'crow'
                ? { muzzle: null, breech: null, barrel: null, six: null, sixload: null, perch: null } // where her repeater fires, and her pistol, where the shells fly out (fx/crow-cel.js) and where her bird sits (fx/crow-bird.js)
              : m.kind === 'asset' && L.shot === 'booze'
                ? { handR: null } // Drunk's throwing hand, for fx/drunk.js
                : m.kind === 'asset' && L.tail
                  ? { Tail10: null, Tail09: null, Tail08: null, Tail07: null, Tail06: null, Tail05: null, Tail04: null, L_Hand: null, R_Hand: null } // Goro's tail from its end, and his paws, for fx/goro-cel.js
                  : null);
    const sp = L.spin && SPIN.get(u.id);
    /* a lit cigarette smokes and glows, in his hand or in his mouth */
    if (tips) {
      const p = tips.cig || tips.lip;
      if (p) {
        items.push({
          model: ASH,
          x: p[0],
          y: p[1],
          z: p[2],
          face: s.puff * 3 || 0,
          scale: .1 + .04 * Math.sin((s.puff || 0) * 5)
        });
        const own = env.off(u.key, 'smoke');
        if (own) env.smokeTips.set(u.id, p);
        else env.wisp('u' + u.id, p[0], p[1], p[2] + 2);
        if (!own && !env.wispy() && (s.puffT = (s.puffT || 0) - dt) <= 0) {
          s.puffT = .17;
          puff(SMOKE, p[0], p[1], p[2] + 3, {
            vx: (Math.random() - .5) * 10,
            vy: (Math.random() - .5) * 10,
            vz: 34,
            a: .14,
            b: .5,
            life: 1.15
          });
        }
        s.puff = (s.puff || 0) + dt;
      }
    }

    const coded = env.coded();
    const burns = !env.off('smokey', 'burning') || u.ign;
    if (coded && burns && (u.burn || u.ign) && !u.dead) env.fireOn(u.id, x, y, z, u.sz || 1, u.burn && u.burn.hot ? 1 : 0);
    if (!coded && burns && ((u.burn && !u.burn.hot) || u.ign) && !u.dead) {
      for (let i = 0; i < 3; i++) {
        fire(
          items,
          x + Math.cos(i * 2.1 + s.face) * 24,
          y + Math.sin(i * 2.1 + s.face) * 24,
          .34,
          i + u.id,
          NOW,
          z + 28 + i * 34
        );
      }
    }
    /* in flames (Smokey's two fires): the whole body burns, flames all around from the feet up over the head */
    if (!coded && burns && u.burn && !u.dead && u.burn.hot) {
      const T = NOW;
      const h = 150 * (u.sz || 1);
      for (let i = 0; i < 11; i++) {
        const k = i / 10;
        const a = i * 2.39996 + T * .6;
        const r = 30 * (1 - k * .45) * (u.sz || 1);
        fire(items, x + Math.cos(a) * r, y + Math.sin(a) * r, .62 - k * .22, i + u.id, T, z + 8 + k * h);
      }
    }

    if (u.wetT > 0 && !u.dead && !env.off('snorkel', 'wet')) drip(u, x, y, dt, z);
    summoning(u, x, y, z, dt, env.off('spells', 'lasting'));
    /* goo gathers round his hand while he winds up */
    if (L.goo && u.wind && !u.dead && tips.hand && !env.off(u.key, 'hand')) {
      env.hexHand(u.id, ...tips.hand, clamp(u.wind.t / u.wind.d, 0, 1), L.goo);
    }
    /* invisible: he and his team see him see through. It fades in and out instead of switching */
    s.hid = clamp((s.hid || 0) + (HID && HID(u) ? dt : -dt) / .15, 0, 1);
    if (s.hid > 0) look.see = 1 - .62 * s.hid;
    /* a Statue (an item): all gold and in the pose they were in */
    if (u.statue > 0 && !u.dead) {
      look.flash = .8;
      look.flashColor = GOLDEN;
      dt = 0;
    }
    const hid = !!(HID && HID(u));
    if (hid && !s.hidden) env.vanished(u, x, y);
    s.hidden = hid;
    if (L.human) return person(u, s, m, L.human, x, y, z, dt, look, scale, items);

    if (sp) {
      const q = turnOf(sp);
      const f =
        q.e < q.T1
          ? (q.e / q.T1) * .7
          : q.e < q.T1 + q.T2
            ? .7 + ((q.e - q.T1) / q.T2) * .9
            : 1.6 + (q.e - q.T1 - q.T2);
      if (f < 1.95 && !(u.stun > 0)) {
        s.act = null;
        s.face = faceOf(Math.cos(q.a), Math.sin(q.a));
        if (s.clip !== L.spin) blendTo(s, L.spin, f, .08);
        s.t = f;
        s.k = Math.min(1, s.k + dt / .08);
        if (s.k >= 1) s.from = null;
        items.push({
          ...look,
          model: m,
          x,
          y,
          z,
          face: s.face,
          scale,
          anim: { clip: s.clip, t: f, from: s.from, k: s.k },
          ink: INK,
          tips
        });
        return;
      }
    }

    /* L.glide: in a dash he stands still in one picture of a move, and the ground carries him (Boulder's E). It lifts him, also in
       the wind up right after the dash, and sets him down again */
    if (L.glide) {
      const lift = boulder.high(); // as high as the block, a slider in Effects
      if (u.dash && !u.dead) s.ride = Math.min(lift, (s.ride || 0) + dt * lift * 17);
      else if (s.ride && (!u.cast || u.dead)) s.ride = Math.max(0, s.ride - dt * lift * 11);
      z += s.ride || 0;
      const tip = boulder.tip(u); // the block tilts the way he slides, and he with it, round the foot of the block
      if (tip) {
        x += tip.dx * Math.sin(tip.far) * (s.ride || 0);
        y += tip.dy * Math.sin(tip.far) * (s.ride || 0);
        z -= (1 - Math.cos(tip.far)) * (s.ride || 0);
        look.lean = [tip.dx, tip.dy, tip.far];
      }
    }
    if (L.glide && u.dash && !(u.stun > 0)) {
      s.act = null;
      if (s.clip !== L.glide.clip) blendTo(s, L.glide.clip, L.glide.t, .06);
      s.t = L.glide.t;
      s.k = Math.min(1, s.k + dt / .06);
      if (s.k >= 1) s.from = null;
      items.push({ ...look, model: m, x, y, z, face: s.face, scale, anim: { clip: s.clip, t: s.t, from: s.from, k: s.k }, ink: INK, tips });
      return;
    }

    if (s.over) {
      const o = s.over, end = longOf(m, o.clip);
      const on = o.rate > 1.5 && o.t < o.hit && (L.flip || []).includes(o.clip); // look.flip: when it has to be quick, it goes on into the wind up of the next attack
      if (u.stun > 0 || u.dead || u.dash || (!on && (u.wind || (s.act && s.fresh)))) o.off = 1; // something else to do
      o.t += dt * (o.t < o.hit ? o.rate : 1);
      o.k = clamp(o.k + (o.off || o.t > end - .1 ? -dt / (o.off ? .05 : .1) : dt / .04), 0, 1);
      o.legs = clamp(o.legs + (u.moving || s.v > 90 ? -dt : dt) / .1, 0, 1);
      if (o.t >= end || (o.off && !o.k)) s.over = null;
    }
    if (u.wind && !s.wound) {
      s.wound = true;
      act(u, own[s.n++ % own.length], Math.max(.05, u.wind.d - u.wind.t));
      s.act.swing = u.key === 'eon' ? 1 : 2;
    }
    if (!u.wind) s.wound = false;

    /* a basic attack: the wind up starts fast and eases into the hit, then the follow through is stretched over the
       time until he can attack again, so he never stands idle waiting */
    if (s.act) {
      const a = s.act;
      if (s.fresh) {
        s.fresh = 0;
        blendTo(s, a.clip, a.t0 || 0, Math.min(L.mix || .05, a.d * .4));
        s.once = true;
      } else if (a.swing === 2) {
        a.e += dt;
        const len = longOf(m, a.clip);
        if (a.e < a.d) {
          const p = a.e / a.d;
          s.t = a.t0 + (a.hit - a.t0) * (1 - (1 - p) ** 2.2);
        } else {
          const left = u.atk > .02 ? (L.follow ? Math.min(u.atk, L.follow) : u.atk) : 0;
          /* follow: a champion whose follow through is short, then back to standing */
          s.t = Math.max(s.t, a.hit) + dt * (left ? Math.max(0, len - Math.max(s.t, a.hit)) / left : 1.25);
        }

        if (!u.wind && s.t < a.hit * .75) {
          s.act = null;
        } else if (s.t >= len || (s.t > a.hit + .12 && u.moving && !u.dash) || (u.stun > 0 && s.t < a.hit)) {
          s.act = null;
        }
      } else {
        s.t += dt * (s.t < a.hit ? a.rate : 1.25);
        if (a.swing && !u.wind && s.t < a.hit * .75) {
          s.act = null;
        } else if (
          s.t >= longOf(m, a.clip) ||
          (s.t > a.hit + .12 && u.moving && !u.dash) ||
          (u.stun > 0 && s.t < a.hit)
        ) {
          s.act = null;
        }
      }
      if (u.dead) s.act = null;
    }
    const left = channeling(u);
    if (left == null) s.channel = 0;
    /* a move that goes on as long as he is untouchable, with spectral arms flying out of him (fx/fists.js) */
    const loop = u.inv > 0 && !(u.statue > 0) && !env.tarot.isFool(u) && (Cast.LIST[u.key].look || {}).hold;
    if (loop && s.fresh !== 1 && !(s.act && s.act.clip === 'slam')) {
      s.act = null;
      if (s.clip !== loop) {
        blendTo(s, loop, 0, .06);
      } else {
        s.t += dt;
      }
      const f = s.fists || (s.fists = {});
      Object.assign(f, { x, y, dx: u.fx, dy: u.fy });
      if (!env.off(u.key, 'fists')) env.fistsFly(f, dt);
    } else if (left != null && !u.cast && !u.dash && m.channel) {
      /* Recall and Teleport: he gets into it, goes round in it, and jumps up just before he is gone */
      s.act = null;
      s.rest = null;
      s.still = 0;
      const [clip, t] = window.Channel.at(m.channel, (s.channel = (s.channel || 0) + dt), left);
      if (s.clip !== clip) {
        blendTo(s, clip, t, clip === 'channelup' ? .1 : .2);
        s.once = clip === 'channelup';
      }
      s.t = t;
    } else if (!s.act) {
      const run = (u.moving || s.v > 90) && !(u.stun > 0) && !u.knock;
      const ride = L.loop && L.loop(u);
      const gait = L.gait && L.gait(u); // [standing, running] while something else is in hand
      const go = ride || (gait ? gait[run ? 1 : 0] : run ? L.run || 'run' : s.rest || 'idle');
      /* L.loop: a move that goes round on its own while it says so, like Ike on his bike */

      /* L.run: a champion without a run of his own walks with another move */

      /* standing around for a while: something to do */
      s.still = run || u.wind ? 0 : (s.still || 0) + dt;
      if (run) {
        s.rest = null;
      } else if (L.rest) {
        if (s.rest && s.clip === s.rest && s.t > longOf(m, s.rest) * (longOf(m, s.rest) < 5 ? 3 : 1) - .3) {
          s.rest = null;
          s.still = 0;
        } else if (!s.rest && s.still > 5) {
          s.rest = L.rest[(s.bored = (s.bored || 0) + 1) % L.rest.length];
        }
      }
      const G = go === (run ? 'run' : s.rest || 'idle') && (INFO[u.key] || {}).gait;
      if (G && setOff(s, u, m, G, run, dt)) {
        // he is pushing off or braking
      } else if (s.clip !== go) {
        blendTo(s, go, run ? .1 : 0, .14);
      } else {
        s.t +=
          dt * (run && !ride ? (clamp(s.v / ((INFO[u.key] || {}).speed || 330), .6, 1.7) * Juice.J.steps * paceOf(L)) / 100 : 1);
      }
      const into = G && bank(s, u, dt);
      if (into && run && !look.lean) look.lean = into;
      if (run && Juice.J.lean && !look.lean) look.lean = [u.fx, u.fy, Juice.J.lean * RAD];
    }

    /* tumble in the .json of a model: moves in which somebody also turns head over heels, far is how far round in each picture of the move, up and mid
       the spot they turn round. Cut short, they turn the rest quickly */
    const over = (INFO[u.key] || {}).tumble;
    if (over) {
      const T = s.act && s.fresh !== 1 && over[s.clip], full = Math.PI * 2;
      if (T) {
        const i = s.t * T.fps, n = Math.min(T.far.length - 1, Math.floor(i)), m = Math.min(T.far.length - 1, n + 1);
        s.far = T.far[n] + (T.far[m] - T.far[n]) * (i - Math.floor(i));
        s.round = T;
        if (!u.dash && !u.moving) s.v = Math.min(s.v, 80); // standing: the speed of the dash, still fading, must not start the walk for a moment
      } else if (s.far > 0 && (s.far += dt * 26) >= full) s.far = 0;
      if (s.far > 0 && s.far < full) look.tumble = { far: s.far, up: s.round.up, mid: s.round.mid };
    }

    s.k = Math.min(1, s.k + dt / (s.mix || .1));
    if (s.from) {
      s.from.t += dt;
      /* a finished move holds its last pose while it fades. Without this it would start over for a moment */
      if (s.from.once) s.from.t = Math.min(s.from.t, longOf(m, s.from.clip) - .01);
    }
    if (s.k >= 1) s.from = null;

    s.drawn = {
      ...look,
      model: m,
      x,
      y,
      z,
      face: s.face,
      scale,
      anim: {
        hide: L.hide ? L.hide(u, s.over) : null,
        over: s.over,
        calm: L.calm && (s.clip === L.run || (s.from && s.from.clip === L.run)) ? { ...L.calm, clip: L.run } : null,
        /* also while the walk fades out, or he jerks forward when he stops */ clip: has(m, s.clip) ? s.clip : 'idle',
        t: s.act ? Math.min(s.t, longOf(m, s.clip) - .01) : s.t,
        from: s.from,
        k: s.k
      },
      open: env.caseOf(u), // how far his suitcase is open, see fx/roamer.js
      grip: s.grip && s.grip.till > NOW ? s.grip : null, // an arm that reaches for something, see grip.js
      /* his coat in a move that has it made by hand, also while that move fades out */
      coat:
        env.coatOf(s.clip, s.t, s.k) || (s.from && s.k < 1 ? env.coatOf(s.from.clip, s.from.t, 1 - s.k) : null),
      ink: INK,
      ...(L.tail && env.litOf(u.id)), // how far his tail (tip) and his arms (paws) are lit, see goro.js
      tips
    };
    items.push(s.drawn); // what sits on them asks for it: on in gfx.js
  }
  const GOLDEN = { r: .9, g: .52, b: .06 };
  const MOVE = {};
  const sample = (c, t) => Gfx.sample(MOVE[c] || (MOVE[c] = Gfx.clipOf(Models.minion, c, Anims)), t);
  const SIZE = { melee: 1, caster: .88, cannon: 1.3, super: 1.7 };
  function minion(u, x, y, dt, T, items) {
    const s = state(u);
    const far = s.x == null ? 0 : Math.hypot(x - s.x, y - s.y);
    s.v += ((dt > 0 ? far / dt : 0) - s.v) * Math.min(1, dt * 8);
    s.x = x;
    s.y = y;
    s.face = turn(s.face, faceOf(u.fx, u.fy), dt * 10);
    const L = MOVE.attack ? MOVE.attack.len : 1;

    if (u.dead) {
      if (!falling(u, s, x, y, dt)) return;
    } else {
      s.down = null;
    }
    const b = FX.body(s, x, y, dt);
    x = b.x;
    y = b.y;
    if (u.wind) {
      s.a = L * .55 * clamp(u.wind.t / u.wind.d, 0, 1) + .001;
    } else if (s.a > 0 && !b.held && (s.a += dt * 1.4) > L) {
      s.a = 0;
    }

    items.push({
      model: shape('minion', u.team),
      x,
      y,
      face: s.face,
      flash: u.dead ? 1 : b.flash,
      lean: b.lean,
      squash: b.squash,
      scale: SIZE[u.type] * (u.hit < .08 && !u.dead && !s.hx ? 1.06 : 1),
      pose: s.a > 0 ? sample('attack', s.a) : sample(s.v > 60 ? 'run' : 'idle', T + u.id * .37),
      ink: INK
    });
    if (u.burn && !u.dead && !env.off('smokey', 'burning')) {
      if (env.coded()) env.fireOn(u.id, x, y, 0, .62, 0);
      else fire(items, x, y, .42, u.id, T, 38);
    }
  }
  function monster(u, x, y, dt, T, items) {
    const s = state(u);
    s.v += ((s.x == null || dt <= 0 ? 0 : Math.hypot(x - s.x, y - s.y) / dt) - s.v) * Math.min(1, dt * 8);
    s.x = x;
    s.y = y;
    s.face = turn(s.face, faceOf(u.fx, u.fy), dt * 8);
    if (s.bite > 0) s.bite -= dt;
    const w = u.wind ? -u.wind.t / u.wind.d : s.bite > 0 ? s.bite / .25 : 0;
    const b = Math.sin(T * 2 + u.id);
    const run = s.v > 40 ? Math.sin(T * 13) : 0;
    if (u.dead) {
      if (!falling(u, s, x, y, dt)) return;
    } else {
      s.down = null;
    }
    const h = FX.body(s, x, y, dt);
    x = h.x;
    y = h.y;

    items.push({
      model: shape(u.type),
      x,
      y,
      z: u.type === 'dragon' ? 30 + b * 8 : Math.abs(run) * 8,
      face: s.face,
      flash: u.dead ? 1 : h.flash,
      lean: h.lean,
      squash: h.squash,
      scale: u.hit < .08 && !u.dead && !s.hx ? 1.03 : 1,
      pose: {
        root: [-w * 16 + run * 4, 0, 0, 0, w * 24, 0],
        head: [-w * 22 + b * 4, 0, b * 6, 0, 0, 0],
        mid: [-w * 14 + b * 3, b * 4, 0, 0, 0, 0],
        wingR: [0, Math.sin(T * 4) * 22 - 8, 0, 0, 0, 0],
        wingL: [0, 8 - Math.sin(T * 4) * 22, 0, 0, 0, 0]
      },
      ink: INK
    });
  }

  function tower(u, T, items, dt) {
    const h = FX.body(state(u), u.x, u.y, dt);
    if (u.gone) return items.push({ model: shape('rubble'), x: u.x, y: u.y, scale: u.r / 88 });
    const t = city.towers.find(q => Math.hypot(q.x - u.x, q.y - u.y) < 5);
    if (t) {
      items.push({ model: t.m, x: h.x, y: h.y, flash: h.flash * .45, scale: u.hit < .08 ? 1.01 : 1 });
    }
    if (u.type !== 'tower') {
      items.push({
        model: GEM[u.team],
        x: u.x,
        y: u.y,
        z: (u.type === 'nexus' ? 560 : 330) + Math.sin(T * 2) * 10,
        face: T,
        scale: u.type === 'nexus' ? 1.6 : .8
      });
    }
  }
  /* a shot with the new effects: Eon, towers and minions */
  // how wide and how long the ribbon behind each kind of shot is
  const LONG = { auto: [9, 210], bolt: [10, 260], star: [17, 420], orb: [20, 260], wave: [46, 900], tower: [12, 200] };
  function flying(s, items, al, dt) {
    let dx = s.dx;
    let dy = s.dy;
    if (s.f) {
      const d = Math.hypot(s.f.x - s.x, s.f.y - s.y) || 1;
      dx = (s.f.x - s.x) / d;
      dy = (s.f.y - s.y) / d;
    }
    /* the rules move sixty times a second, the picture can be faster */
    const lead = s.v && !s.buf ? (s.v / 60) * (al - 1) : 0;
    const q = { x: s.x + dx * lead, y: s.y + dy * lead, face: faceOf(dx, dy) };
    const t = s.team ? 1 : 0;

    /* one height all the way. From this camera, coming down looks like a curve */ let z = 70;
    if (s.k === 'auto' || s.k === 'bolt') {
      if (s.f) {
        const d = Math.hypot(s.f.x - q.x, s.f.y - q.y);
        s.far0 = s.far0 || Math.max(1, d);
        z = 112 + (chest(s.f) - 112) * clamp(1 - d / s.far0, 0, 1);
      }
    }
    const up = (s.by && s.by.force) || 0;
    const w = LONG[s.k];
    if (s.k === 'star') {
      const kit = (s.by && s.by.def && s.by.def.kit) || Cast.champs.eon.kit;
      return VX.bolt(
        s,
        { x: q.x, y: q.y, dx, dy },
        s.ox == null ? 0 : Math.hypot(q.x - s.ox, q.y - s.oy) - 40,
        kit.qLen
      );
    }
    if (s.k === 'tower') z = 60 + 240 * clamp(Math.hypot(s.f.x - s.x, s.f.y - s.y) / 800, 0, 1);
    if (w) {
      FX.trail(
        s,
        [q.x - dx * 20, q.y - dy * 20, z],
        Juice.styleOf(s.key || (s.k === 'tower' ? 'eon' : s.by && s.by.key), s.team),
        w[0] * (s.k === 'auto' ? 1 + up * .12 : 1),
        w[1] * (s.k === 'auto' ? 1 + up * .12 : 1)
      );
    }

    if (s.k === 'tower') {
      items.push({ ...q, model: ORB[t], z, scale: .45 });
    } else if (s.k === 'minion') {
      items.push({ ...q, model: ORB[t], z: 52, scale: s.big ? .34 : .2 });
    } else if (s.k === 'orb') {
      items.push({ ...q, model: ORB[t], z, scale: 1.6 }, { ...q, model: STAR[t], z, scale: 4.4 });
    } else if (s.k === 'wave') {
      items.push({ ...q, model: BOW[t], z }, { ...q, model: BOLT[t], z, scale: 3 });
    } else {
      items.push({ ...q, model: BOLT[t], z, scale: s.k === 'star' ? 1.7 : 1 + up * .05 });
    }
  }
  /* goo magic (look.goo in champs.js, drawn by fx/hex.js): it leaves from the hand, wherever the snap has it, and comes
     over to the middle of whoever it hits on the way */
  const gooOf = key => ((Cast.LIST[key] || {}).look || {}).goo;
  const gooHit = (u, t) => {
    const d = Math.hypot(t.x - u.x, t.y - u.y) || 1;
    const dx = (t.x - u.x) / d;
    const dy = (t.y - u.y) / d;
    const r = t.kind === 'building' ? t.r * .9 : t.r * .3;
    env.hexHit(t.x - dx * r, t.y - dy * r, chest(t), dx, dy, gooOf(u.key));
  };
  function gooShot(s, dx, dy, al) {
    const L = gooOf(s.key);
    const lead = s.v && !s.buf ? (s.v / 60) * (al - 1) : 0;
    const x = s.x + dx * lead;
    const y = s.y + dy * lead;
    const d = s.f ? Math.hypot(s.f.x - x, s.f.y - y) : 0;
    if (!s.goo) {
      const st = s.by && ST.get(s.by.id);
      const h = st && st.tips && st.tips.hand;
      s.goo = { far: Math.max(1, d), off: h ? [h[0] - x, h[1] - y] : [0, 0], z: h ? h[2] : 100 };
      env.hexOff(x + s.goo.off[0], y + s.goo.off[1], s.goo.z, dx, dy, L);
    }
    const g = s.goo;
    const k = clamp(1 - d / g.far, 0, 1);
    const z1 = s.f ? chest(s.f) : g.z;
    env.hexShot(s, x + g.off[0] * (1 - k), y + g.off[1] * (1 - k), g.z + (z1 - g.z) * k, dx, dy, L);
  }
  function shot(s, items, al, dt) {
    let dx = s.dx;
    let dy = s.dy;
    if (s.f) {
      const d = Math.hypot(s.f.x - s.x, s.f.y - s.y) || 1;
      dx = (s.f.x - s.x) / d;
      dy = (s.f.y - s.y) / d;
    }
    if (env.restyled('shot', s, { dx, dy, al })) return;
    const q = { x: s.x, y: s.y, face: faceOf(dx, dy) };
    const t = s.team ? 1 : 0;

    // Ike's bike rolling on alone after he jumps off
    if (s.k === 'ikebike') {
      items.push({ ...q, model: shape('bike'), ink: INK });
      ikeRoll(s, env.FDT || 0);
      return;
    }

    if (s.k === 'cig') {
      const m = asset('cigarette');
      const T = NOW;
      if (m) items.push({ ...q, model: m, z: 88, roll: T * 24, scale: 430, ink: INK });
      items.push({ ...q, model: ASH, z: 88, scale: .9 + .2 * Math.sin(T * 40) });
      if (env.wispQ > 0) env.wisp('cig' + (s.id ?? t), s.x, s.y, 90, { size: 1.6, life: .5, rise: .35, long: 3, power: env.wispQ });
      if (env.coded()) {
        env.cigTail(s, dx, dy);
        return;
      }
      if (smPic() && SM.trail > 0) {
        const tm = npic(
          'smstreak' + (1 + ((((s.id || 0) % 3) + 3) % 3)),
          'len',
          16 * SM.trailGlow * (.9 + .1 * Math.sin(T * 50)),
          SM.cFlame
        );
        if (tm) items.push({ ...q, model: tm, z: 87, size: [SM.trail * SM.trailW, SM.trail, 1] });
        if (env.FDT > 0 && Math.random() < .6) {
          ember(s.x, s.y, 86, { vz: 20 + Math.random() * 40, life: .35, s: SM.emberSize * .7 });
        }
      }
      if (env.FDT > 0) puff(SMOKE, s.x, s.y, 86, { vz: 22, a: .55, b: .1, life: .4 });
      if (env.FDT > 0 && Math.random() < .5) {
        puff(ASH, s.x, s.y, 86, {
          vx: (Math.random() - .5) * 90,
          vy: (Math.random() - .5) * 90,
          vz: 10,
          a: .5,
          b: .05,
          life: .35
        });
      }
    } else if (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'water') {
      if (s.big) env.lance(s, dx, dy); // on somebody she netted
      jet(s, s.big ? 'ab' : 'a', 'pistol', dx, dy, items);
    } else if (s.k === 'booze' || (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'booze')) {
      env.boozeShot(s, { dx, dy, al });
    } else if (s.k === 'auto' && gooOf(s.key)) {
      gooShot(s, dx, dy, al);
    } else if (s.k === 'squirt') {
      jet(s, 'q', 'pistol', dx, dy, items);
    } else if (s.k === 'snipe') {
      env.torpedo(s, dx, dy);
      jet(s, 'r', 'sniper', dx, dy, items);
    } else if (s.k === 'blob') {
      net(s, dx, dy, items);
    } else if (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'ash') {
      const T = NOW;
      if (env.coded()) {
        items.push({ ...q, model: ASH, z: 88, scale: .62 });
        env.ashTail(s, dx, dy);
        return;
      }
      for (let i = 0; i < 4; i++) {
        items.push({
          ...q,
          model: i ? ASH : FLAME,
          x: s.x - dx * i * 13 + Math.sin(T * 30 + i * 2) * 5,
          y: s.y - dy * i * 13 + Math.cos(T * 34 + i * 2) * 5,
          z: 88 - i * 2,
          roll: i ? 0 : 1.57,
          scale: i ? .62 - i * .12 : .24
        });
      }
      if (env.FDT > 0 && Math.random() < .4) puff(SMOKE, s.x, s.y, 86, { vz: 14, a: .22, b: .05, life: .3 });
    } else if (s.k === 'gimbalbolt') {
      svSlug(s, q, al);
    } // stage 3B: the slug replaces the old orb
    else if (s.k === 'gimbalemp') {
      svQ(s, q, al);
    } // stage 3C: Q's fan of rounds replaces the stand-in star
    else if (s.k === 'boulder') {
      boulder.shot(s, items);
    } else if (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'card') {
      tarot.shot(s, items, s.x, s.y, dx, dy);
    }
    else if (!crowKit.shot(s, items, s.x, s.y, dx, dy) && !jerryKit.shot(s, items, s.x, s.y, dx, dy)) {
      flying(s, items, al, dt);
    }
  }

  /* ---------- marks on the ground and the fog of war. game.js fills both ---------- */
  const pen = R.pen();
  let veil = null;

  function fog(n) {
    if (veil) R.drop(veil);
    veil = R.veil(n.W, n.H, n.ox, n.oy, n.D);
    return veil;
  }
  /* everything that can turn up in a match is drawn once under the street, so nothing has to be prepared in the middle
     of a fight */
  /* the outline of what the mouse is over: blue for your team, red for the rest. A right click or an ability aimed at
     an enemy makes it swell and glow for half a second */
  fx('Outlines', [['hl.width', 'Hover outline width', 3, 0, 10, .5, ' px'], ['hl.glow', 'Hover glow size', 4, 0, 20, .5, ' px'], ['hl.glowA', 'Hover glow strength', .35, 0, 1, .01, ''], ['hl.pick', 'Picked: outline grows by', 3, 0, 12, .5, ' px'], ['hl.pickGlow', 'Picked: glow grows by', 8, 0, 30, .5, ' px'], ['hl.pickA', 'Picked: glow strength', .7, 0, 1, .01, ''], ['hl.rise', 'Picked: time to grow', .06, .01, .5, .01, ' s'], ['hl.fall', 'Picked: time to shrink back', .3, .05, .45, .01, ' s'],
  ['hl.cAlly', 'Ally color', '#3d8bff', 0, 0, 0, 'color'], ['hl.cFoe', 'Enemy color', '#ff3344', 0, 0, 0, 'color']]);
  /* snaps out fast, then eases back */
  const HL = set('hl');
  /* the ink line round everybody, one look for the whole picture */
  fx('Outlines', [['line.width', 'Ink line width', 1.4, 0, 5, .1, ' px'], ['line.full', 'Ink line strength', .7, 0, 1, .05, ''], ['line.color', 'Ink line color', '#1c1424', 0, 0, 0, 'color']]);
  const LINE = set('line');
  const inkLine = () => ({ width: LINE.width || .01, full: LINE.width > 0 ? LINE.full : 0, color: LINE.color });
  const highlight = (u, o) => {
    const L = o.locked && o.locked.u === u ? o.locked : null;
    if (!L && o.hover !== u) return null;
    const ally = u.team === 0;
    const k = !L ? 0 : L.t < HL.rise ? 1 - (1 - L.t / HL.rise) ** 2 : Math.max(0, 1 - (L.t - HL.rise) / HL.fall) ** 2;

    return {
      color: ally ? HL.cAlly : HL.cFoe,
      width: HL.width + HL.pick * k,
      glow: HL.glow + HL.pickGlow * k,
      glowA: HL.glowA + (HL.pickA - HL.glowA) * k
    };
  };
  let warm = 3;

  const under = (items, x, y) => {
    if (!warm) return;
    warm--;
    for (const t of [0, 1]) {
      for (const m of [
        BOLT[t],
        STAR[t],
        ORB[t],
        BOW[t],
        GEM[t],
        shape('minion', t),
        ...(t
          ? []
          : [
              FLAME,
              SMOKE,
              DUST,
              DROP,
              ASH,
              WATER,
              FOAM,
              JET,
              ...Object.values(SPX),
              ...['r', 'e'].flatMap(p => {
                const K = fxBuild(p);
                return [K.bulb, K.glint, K.glow, K.comet, K.flake, ...K.beads];
              }),
              asset('jerrycan'),
              asset('cigarette')
            ].filter(Boolean))
      ]) {
        items.push({ model: m, x, y, z: -700, scale: .3, ink: m.kind === 'recipe' ? INK : null, pose: {} });
      }
    }
    for (const k in SHAPES) {
      items.push({ model: shape(k), x, y, z: -700, scale: .3, ink: INK, pose: {} });
    }
  };
  /* how sharp the picture is. Auto starts at full size and steps down while the computer cannot keep up. A few slow
     pictures in between do not count. If a step does not help, the picture was not the reason and it goes back. Once
     it runs well again it tries the way back up, waiting longer each time it had to come down again.
     Sharp draws up to twice as large as the screen, which smooths edges, ink lines and textures. Fast is small */
  const WAIT = 8000;
  const Q = { mode: 'auto', ratio: 1, list: [], was: 0, back: 0, stop: false, good: 0, wait: WAIT, from: 0 };
  const fits = many => Math.sqrt(many / Math.max(1, innerWidth * innerHeight)); // the ratio for this many pixels
  const most = () => Math.min(2, devicePixelRatio || 1, fits(5e6));
  const fine = () => { // a bit more than the screen has only blurs, so then exactly that
    const own = Math.min(2, devicePixelRatio || 1);
    const v = Math.min(2, fits(8.3e6));
    return v > own * 1.2 ? v : Math.max(most(), Math.min(own, v));
  };
  const to = v => R.ratio((Q.ratio = v));
  function quality(mode) {
    Object.assign(Q, { mode, was: 0, back: 0, stop: false, good: 0, wait: WAIT, from: 0 });
    Q.list.length = 0;
    to(mode === 'fast' ? Math.min(1, most()) * .7 : mode === 'sharp' ? fine() : most());
  }

  function pace(ms) {
    if (Q.mode !== 'auto' || ms > 250 || document.hidden) return;
    if (Q.list.push(ms) < 50) return;
    const all = Q.list.reduce((a, b) => a + b);
    const usual = Q.list.sort((a, b) => a - b).slice(0, 42);
    const m = usual.reduce((a, b) => a + b) / usual.length; // without the 8 slowest: a stutter is not a slow computer
    Q.list.length = 0;
    const was = Q.was;
    Q.was = 0;
    if (was && m > was * .93) {
      Q.stop = true;
      return to(Q.back);
    }
    if (m < 18.5) {
      Q.from = 0;
      Q.good += all;
      if (Q.ratio > most() - .01 || Q.good < Q.wait) return;
      Q.good = 0;
      Q.from = Q.ratio;
      return to(Math.min(most(), Q.ratio / .8));
    }
    Q.good = 0;
    if (Q.from) {
      const v = Q.from; // the step up was too much
      Q.from = 0;
      Q.wait = Math.min(Q.wait * 2, 120000);
      return to(v);
    }
    if (Q.stop || Q.ratio <= .55) return;
    Q.was = m;
    Q.back = Q.ratio;
    to(Math.max(.55, Q.ratio * .8));
  }

  function puffing(dt, items) {
    for (const p of (env.puffs = fly(env.puffs, dt))) {
      const k = p.t / p.life;
      if (p.m === SMOKE && smPic()) {
        const sz = 46 * SM.smokeSize * Math.max(p.a, p.b) * (1 + (SM.smokeGrow - 1) * k);
        const a = SM.smokeA * Math.min(1, k * 6) * (1 - k);
        const m = a > .02 && npic('smoke' + p.pk, 'face', a * 16, SM.cSmoke, true);
        if (m) items.push({ model: m, x: p.x, y: p.y, z: p.z, size: [sz * p.flip, sz, sz] });
        continue;
      }
      items.push({
        model: p.m,
        x: p.x,
        y: p.y,
        z: p.z,
        face: p.x,
        scale: Math.max(.01, (p.a + (p.b - p.a) * k) * Math.min(1, (1 - k) * 3.5))
      });
    }
  }
  let guests = [];
  let view = null;
  /* o: cam { x, y }, dist, F (how many pixels one unit is at distance 1), t, dt, units, shots, zones, coins, pos(u), me, shake */
  /* steam vents (o.vents, on and off from steam() in the engine): an iron grate in the street that glows for a second
     before it blows. The smoke is in fx/vents.js */
  /* gates in a base wall (o.gates, the rules are n.gate in the engine): two posts and a see-through curtain in the color of the
     team that walks through, drawn thinner when it is yours */
  function gating(o, items) {
    for (const g of o.gates || []) {
      const x = (g.a.x + g.b.x) / 2, y = (g.a.y + g.b.y) / 2, l = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) || 1;
      const ux = (g.b.x - g.a.x) / l, uy = (g.b.y - g.a.y) / l, c = g.team ? '#e0404a' : '#3f8fe0';
      const face = faceOf(-uy, ux);
      for (const s of [-1, 1]) items.push({ model: shape('gatepost' + g.team), x: x + ux * s * 172, y: y + uy * s * 172, face, ink: INK });
      items.push({ model: shape('gateweb' + g.team), x, y, face, see: (g.team ? .6 : .34) + .05 * Math.sin(NOW * 2.2) });
      pen.line(x - ux * 165, y - uy * 165, x + ux * 165, y + uy * 165, c, 12);
    }
  }
  const ventS = new WeakMap();
  function venting(o) {
    for (const v of o.vents || []) {
      let s = ventS.get(v);
      if (!s) ventS.set(v, (s = { on: v.on }));
      const left = v.on ? 0 : o.ventEvery - ((o.clock + v.at * o.ventEvery) % o.ventEvery);
      const soon = !v.on && left < 1.2;
      const g = Math.min(80, v.r * .4);

      if (v.on && !s.on && o.sees && window.Snd) Snd.play('dust', v, .7);
      s.on = v.on;

      const was = pen.halo;
      pen.halo = false;
      pen.circ(v.x, v.y, g + 12, 28);
      pen.fill('#7d818c');
      pen.circ(v.x, v.y, g, 28);
      pen.fill(soon ? '#d9772e' : '#23262e');
      for (let i = -2; i <= 2; i++) {
        const h = Math.sqrt(Math.max(0, g * g - (i * g * .36) ** 2));
        pen.line(v.x + i * g * .36, v.y - h, v.x + i * g * .36, v.y + h, '#7d818c', 5);
      }
      if (!v.on) {
        pen.circ(v.x, v.y, v.r, 40);
        pen.alpha = soon ? .8 : .3;
        pen.st('#f1f2f5', soon ? 2.5 : 1.5, [6, 6]);
        pen.alpha = 1;
      }
      pen.halo = was;
    }
  }
  function frame(o) {
    PF.in('Everything that moves');
    if (cityFx !== env.fxVer) {
      cityFx = env.fxVer;
      if (lastM && city && !want) {
        want = lastM;
        wantAt = performance.now() + 300;
      }
    }
    /* an Effects setting changed: load() builds the city again only when the City group did */
    NOW += o.dt;
    env.svLights = [];
    env.AL = o.al;
    env.ZONES = o.zones;
    env.FDT = o.dt;
    /* al: how far this picture is between two steps of the rules */
    UNITS = new Map(o.units.map(u => [u.id, u]));
    POS = o.pos;
    RATE = o.rate || null;
    if (want && performance.now() >= wantAt) load();
    if (!city) return PF.out();
    const items = city.parts.map(m => ({ model: m }));
    const T = o.t;
    const dt = o.dt;
    venting(o);
    gating(o, items);
    pen.end();
    items.push({ model: pen.model }, { model: FX.model });
    FX.begin();
    if (veil) items.push({ model: veil });
    under(items, o.cam.x, o.cam.y);
    const here = new Set();

    SPIN = new Map();
    for (const z of o.zones) {
      if (z.k === 'spill') SPIN.set(z.own && z.own.id != null ? z.own.id : z.own, z);
    }
    HID = o.hid;
    PF.in('Champions and minions');
    for (const u of o.units) {
      here.add(u.id);
      const n0 = items.length;
      if (u.kind === 'building') {
        tower(u, T, items, dt);
      } else {
        const [x, y] = o.pos(u);
        if (!o.sees(x, y)) {
          const s = ST.get(u.id);
          if (s) s.x = null;
          continue;
        }
        if (u.kind === 'champ') {
          if (u.dead || u.rise > 0) fallen(u, x, y, dt, items); // rise: gets up again, see Rebirth in items.js
          else champion(u, x, y, dt, items);
          env.ghosting(u, x, y, dt, items, n0);
          if (env.tarot.fooled(u, x, y, items, n0)) continue; // the tarot champion's W: a card stands there in their place
          const s = ST.get(u.id);
          if (s) s.last = !u.dead && o.fades && o.fades(u) && !HID(u) ? { u, x, y, items: items.slice(n0) } : null;
        } else if (u.kind === 'minion') {
          minion(u, x, y, dt, T, items);
        } else {
          monster(u, x, y, dt, T, items);
        }
        env.restyling(u, x, y, dt);
        if (Houses.key === 'shape' && u.kind === 'champ' && Houses.covers(x, y, 0)) {
          const who = u === o.self ? 3 : o.self && u.team === o.self.team ? 1 : 2;
          for (let i = n0; i < items.length; i++) if (items[i].ink && !items[i].flip) items[i].behind = who;
        }
        const deep = env.within(u, x, y, dt); // in smoke: darker and a bit see-through
        if (deep > 0) env.shadow(items, n0, deep);
      }

      const hl = highlight(u, o);
      if (hl) {
        for (let i = n0; i < items.length; i++) if (items[i].ink && !items[i].flip) items[i].hi = hl;
      }
    }
    for (const [id, s] of ST) {
      if (here.has(id)) continue;
      if (s.last) {
        leaving.push({ ...s.last, t: 0 });
        env.vanished(s.last.u, s.last.x, s.last.y);
      }
      ST.delete(id);
    }
    for (const q of leaving) {
      q.t += dt;
      const k = q.t / LEAVE;
      if (k >= 1) continue;
      for (const it of q.items) items.push({ ...it, see: 1 - k, ink: k < .35 ? it.ink : null, tips: null });
    }
    leaving = leaving.filter(q => q.t < LEAVE);
    PF.out();
    PF.in('Ability effects');

    env.FDT = dt;
    for (const s of o.shots) shot(s, items, o.al, dt);
    svAfter();
    svTrisTo(items);
    jetsEnd(dt, items);
    whistles(dt, items);
    clobbering(dt, items, o.units, o.pos);
    boulder.tick(items, o.units, o.pos);
    tarot.tick(items, o.units, o.pos, o.sees, o);
    crowKit.tick(items, dt, o);
    jerryKit.tick(items, dt, o);
    env.auraing(dt, o.units, o.pos, o.sees);
    env.dizzying(dt, items, o.units, o.pos, o.sees, o);
    env.charming(dt, items, o.units, o.pos, o.sees, o);
    env.revealing(dt, items, o.units, o.pos, o.sees, o);
    nuing(dt, items, o.units, o.pos);
    ikeing(items, o.units, o.pos, o.sees);
    soaking(dt, items, o.units, o.pos, o.sees);
    blading(dt, items);
    decaling(dt, items);
    env.uppering(dt, items); // before his arms: one look is made of them
    env.storms(dt);
    env.hexing(dt);
    env.roaming();
    env.drinking(dt, o.units, o.pos);
    env.ticketStep(dt, items); // before the cats: it says where its own cat is
    env.catsStep(dt, items);
    env.fistsStep(dt);
    env.quakeStep(dt, items);
    env.chainsStep(dt, items);
    env.stylesStep(dt);
    env.drawnHere(o.units.filter(u => u.kind === 'champ').map(u => u.key)); // for the Workshop, which does not ask soon()
    env.drawnStep(dt, items);
    env.netsStep(dt);
    env.bolting(items);
    env.lighting(dt);

    /* something thrown (lob) is in the air far from where it lands, so it is drawn also when that spot is off the screen */
    for (const z of o.zones) if (z.k && (z.lob || o.sees(z.x, z.y))) zone(z, T, items);
    for (const z of o.zones) if (z.k === 'gimbaltar' && !z.done) svTar(z);
    env.restyleStep(dt, items); // after everything a style may draw: units, shots and zones
    env.flaming(); // after everything that burns
    for (const z of o.zones) if (z.k === 'scout' && z.team === 0 && !z.done) env.shown(z);
    env.smogging(o, dt, items);
    env.wisping(); // and everything that smokes
    PF.in('Oil, tar and blood on the street');
    if (window.Ground) {
      oiling(o.units);
      Ground.of(R).frame(NOW, items);
    } // surfaces on the street (ground.js)
    PF.out();

    // models the Workshop shows, in the game yet or not. at: hold this second of the move
    for (const g of guests) {
      const m = asset(skin(g.key));
      g.t += dt;
      if (g.step) g.step(dt, m);
      if (m) {
        items.push({
          rig: g.rig,
          model: m,
          dye: g.dye,
          x: g.x,
          y: g.y,
          z: g.z || 0,
          face: g.face ?? Math.PI,
          scale: (g.scale || 1) * sizeOf(g.key),
          eyes: g.rig ? g.rig.eyes : g.eyes,
          anim: { clip: g.clip && has(m, g.clip) ? g.clip : (m.clips[0] || {}).name, t: g.at ?? g.t, k: 1 },
          ink: INK
        });
      }
    }

    puffing(dt, items);
    smoking(dt, items);
    woodHits(dt, items, o.units);

    env.coining(o, items);
    for (const s of (env.sparks = fly(env.sparks, dt, { drag: 5, lift: 5 }))) {
      items.push({ model: STAR[s.team], x: s.x, y: s.y, z: s.z, scale: Math.max(.01, s.s * (1 - s.t / s.life)) });
    }

    FX.step(dt);
    PF.out();
    const H = cv.clientHeight;
    const VIEW = window.CAPCAM || view;
    const tilt = VIEW ? VIEW.pitch : o.pitch || PITCH;
    const away = Math.cos(tilt) * o.dist;
    const yaw = VIEW ? VIEW.yaw || 0 : 0;
    const houses = Houses.step(look.cut && o.me && !(o.self && o.self.dead) && o.dist < 3200 ? o.me : null, [o.cam.x + Math.sin(yaw) * away, o.cam.y - Math.cos(yaw) * away, Math.sin(tilt) * o.dist], dt);
    /* look from somewhere else: { yaw, pitch, dist, z }. The Workshop sets view, captures CAPCAM */
    R.frame({
      inkStyle: inkLine(),
      cam: {
        target: [o.cam.x - (o.shake[0] * o.dist) / o.F, o.cam.y + (o.shake[1] * o.dist) / o.F, VIEW ? VIEW.z || 0 : 0],
        yaw: VIEW ? VIEW.yaw : 0,
        pitch: VIEW ? VIEW.pitch : o.pitch || PITCH,
        dist: o.dist * (VIEW ? VIEW.dist || 1 : 1),
        fov: (2 * Math.atan(H / 2 / o.F)) / RAD
      },
      items,
      sky: '#1a2230',
      time: NOW,
      mood: look.mood,
      after: camera => VX.draw(camera, dt),
      cutAt: look.cut && o.me && o.dist < 3200 ? [o.me[0], o.me[1], 90] : null,
      houses
    });
    PF.out();
  }
  /* the home screen: everyone waits in the bathhouse (bath.js). The camera goes to the picked one, who takes a step forward */
  let bath = null,
    bathT = 0,
    slideTo = 0,
    slow = 0,
    slowN = 0;
  /* they stand like in a team photo: two rows, the back row looking through the gaps of the front row. The picked one walks out in front of the fog
     (the banks in bath.js at y -96 and -122). Everything in the room that they could touch starts at y 92 */
  const PICKED = -200;
  const ROWS = [-62, 38];
  /* half of the room each of them takes from left to right, so nobody touches the others, also when one from the back row walks out between two in front */
  const SIDE = { clobber: 56, eon: 43, smokey: 48, snorkel: 60, nue: 80, ike: 50, roamer: 48, gimbal: 76 };
  const sideOf = k => SIDE[k] || 52;
  const INKED = -134; // out of the fog
  const spot = {};
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  function menu(all, pick, left, dt, low = 0, worn = {}, right = 0) {
    /* Gimbal stands last: his head sticks out to that side and would hide whoever is next to him */
    const keys = [...all.filter(k => !stubOf(k)), ...all.filter(k => stubOf(k))];
    NOW += dt;
    if (want) load();
    if (!bath) bath = PF.span('Building the bathhouse', () => Bath.build(R, { Geo, hex, rng, pool: TX.pool }));
    const calm =
      still.matches; /* a computer set to less motion: only the camera stops swaying, people still walk and the fog still drifts */
    const T = (bathT += dt);
    if (!bath.thin && T > 2) {
      slow += dt;
      if (++slowN === 60) {
        if (slow > 60 * .03) bath.thin = true;
        slow = slowN = 0;
      }
    }

    const W = cv.clientWidth;
    const H = cv.clientHeight;
    const spots = {};
    let wide = 0;
    for (const k of keys) {
      spots[k] = wide + sideOf(k);
      wide += 2 * sideOf(k);
    }
    if (keys.some(stubOf)) wide += 44; // Gimbal's head swings out further than his wheels
    for (const k of keys) spots[k] -= wide / 2;
    const small = W < 700;
    const fov = 34;
    const t = Math.tan((fov / 2) * RAD);
    /* as close as the free part of the window allows with everyone in it, also when the first or the last one is picked and stands closer */
    const dist = Math.max(620, ((wide / 2 + 34) * H) / (t * Math.max(1, W - left - right)) - PICKED) + low * .6;
    const people = [];
    slideTo +=
      ((spots[pick] || 0) * .05 - slideTo) *
      Math.min(1, dt * 4);
    pen.begin(1.5);
    keys.forEach((k, i) => {
      const made = stubOf(k); // Gimbal: no clips, his wheels and arm move by themselves
      const m = made ? null : asset(skin(k));
      const row = ROWS[i % ROWS.length];
      const q =
        spot[k] ||
        (spot[k] = {
          y: k === pick ? PICKED : row,
          v: 0,
          w: 0,
          rt: 0,
          face: null,
          clip: 'idle',
          t: i * 1.3,
          k: 1,
          next: 5 + i * 3.1,
          n: 0,
          puffT: 0
        });
      q.t += dt;
      q.k = Math.min(1, q.k + dt / .35);
      if (!m && !made) return;

      // now and then a small move of their own
      const has = c => m && m.clips.find(x => x.name === c);
      const L = Cast.LIST[k].look || {};
      const rest = [...(L.rest || []), 'idle2'].filter(has);
      const go = c => {
        q.from = { clip: q.clip, t: q.t };
        q.clip = c;
        q.t = 0;
        q.k = 0;
      };

      if (q.clip === 'idle') {
        if ((q.next -= dt) < 0 && rest.length) {
          go(rest[q.n++ % rest.length]);
          q.next = 6 + ((i * 2.3 + q.n * 1.7) % 5);
        }
      } else if (q.t > has(q.clip).duration - .4) {
        go('idle');
      }
      /* picked: they walk out of the fog toward you. Not picked any more: they turn around and walk back in */
      const x = spots[k];
      const to = k === pick ? PICKED : row;
      const gap = to - q.y;
      const dir = Math.sign(gap);
      const go2 = Math.abs(gap) > 1.5;
      const ahead = faceOf(-x * .0011 - .12, -1);
      if (q.face == null) q.face = ahead;

      {
        q.face = turn(q.face, go2 && dir > 0 ? 0 : ahead, dt * 8);
        const facing = dir > 0 ? Math.cos(q.face) : -Math.cos(q.face);
        const most = go2 ? Math.min(225, Math.abs(gap) * 5 + 25) * clamp(facing * 1.4 - .3, 0, 1) : 0;
        q.v += (most - q.v) * Math.min(1, dt * 9);
        q.y = go2 ? q.y + dir * Math.min(Math.abs(gap), q.v * dt) : to;
        q.w += ((go2 ? clamp(q.v / 130, 0, 1) : 0) - q.w) * Math.min(1, dt * 10);
        q.rt += dt * Math.max(.35, q.v / (((INFO[k] || {}).speed || 450) * (L.run ? 1 : .72))) * paceOf(L);
      }

      const y = q.y;
      const walk = q.w > .03;
      const tips = { cig: null, lip: null };
      for (const [r, a] of [[62, .16], [46, .22], [30, .2]]) {
        pen.circ(x, y, r, 22);
        pen.fill('#22344a', a);
      }
      if (made) {
        people.push(...env.svWait(q, x, y, q.face, dt, y < INKED));
        return;
      }
      const as = { chroma: Chromas.clean(k, worn[k]) }, hid = L.hide ? L.hide(as) : null, gait = L.gait && L.gait(as), own = c => (c && gait && c.clip === 'idle' ? { ...c, clip: gait[0] } : c); // Rook with her revolver stands and walks another way
      /* the home screen hides the same parts a match does when nothing is going on */
      people.push({
        model: m,
        scale: sizeOf(k),
        x,
        y,
        z: q.w * 2,
        face: q.face,
        anim: walk
          ? {
              clip: (gait && gait[1]) || L.run || 'run',
              t: q.rt,
              from: own({ clip: q.clip, t: q.t }),
              k: q.w * (L.run ? 1 : .66),
              hide: hid,
              calm: L.run && L.calm ? { ...L.calm, clip: L.run } : null
            }
          : own({ clip: q.clip, t: q.t, from: q.k < 1 ? own(q.from) : null, k: q.k, hide: hid }),
        ink: y < INKED ? INK : null,
        tips
      });
      /* L.run is a real walk (Ike, Roamer). For the others two thirds of a run over standing still makes one */

      /* no ink line on people in the fog */
      q.tips = tips;
    });

    pen.end();
    const items = bath.items(T, people);
    const cowgirl = people.find(p => p.model && p.model.key === 'crow');
    if (cowgirl) crowKit.wait(cowgirl, items, T); // the crow on her hat
    items.push({ model: pen.model });

    for (const k of keys) {
      const q = spot[k];
      const p = q.last;
      if (!p) continue;
      items.push({ model: ASH, x: p[0], y: p[1], z: p[2], face: T * 3, scale: .1 + .03 * Math.sin(T * 5) });
      env.wisp('menu ' + k, p[0], p[1], p[2] + 2);
      if (!env.wispy() && (q.puffT -= dt) <= 0) {
        q.puffT = .17;
        puff(SMOKE, p[0], p[1], p[2] + 3, {
          vx: (Math.random() - .5) * 10,
          vy: (Math.random() - .5) * 10,
          vz: 34,
          a: .14,
          b: .5,
          life: 1.15
        });
      }
    }
    puffing(dt, items);
    env.wisping();

    const push = (((left - right) / W) * t * dist * W) / H;
    const sway = calm ? 0 : Math.sin(T * .21) * 10;
    const night = clamp((look.mood.time - .42) / .38, -.6, 1);
    const mixh = (a, b, k) =>
      '#' +
      a
        .map((v, n) =>
          Math.round(v + (b[n] - v) * k)
            .toString(16)
            .padStart(2, '0')
        )
        .join('');
    const hz =
      night > 0 ? mixh([204, 219, 228], [96, 112, 160], night) : mixh([204, 219, 228], [226, 204, 190], -night);
    const mood = {
      time: 0,
      tint: 0,
      fog: .28,
      sat: 1.12,
      lamps: 1,
      haze: hz,
      light: night > 0 ? mixh([250, 252, 255], [150, 162, 205], night) : '#fff8f0'
    };

    bath.frame(
      T,
      1 - .5 * Math.max(0, night),
      hex(hz).map(v => v ** 2.2)
    );
    R.frame({
      inkStyle: inkLine(),
      home: 1,
      cam: {
        target: [
          slideTo - push + sway,
          0,
          160 - ((low * 2 * t * dist) / H) * .5 + (calm ? 0 : Math.sin(T * .17) * 4)
        ],
        yaw: 0,
        pitch: -Math.asin(Math.min(.055, 80 / dist)), // looking up a little, but from far away the camera must stay above the floor
        dist,
        fov
      },
      items,
      time: NOW,
      mood
    });
    for (const k of keys) {
      const q = spot[k];
      q.last = q.tips && (q.tips.cig || q.tips.lip);
    }
  }

  /* everything above is ready: now the champions. The order matters, a later file may use an earlier one */
  share({
    channeling,
    state,
    VX,
    pen,
    chest,
    shape,
    INK,
    get ST() {
      return ST;
    }
  });
  for (const k of ['library', 'bolt', 'storm', 'hex', 'spells', 'blades', 'snorkel', 'nets', 'soaked', 'watershots', 'cracks', 'uppercut', 'clobber', 'aura', 'dizzy', 'coins', 'charmed', 'revealed', 'ghosted', 'vents', 'fists', 'goro', 'flames', 'wisps', 'smokey', 'gimbal', 'ike', 'beebo', 'cats', 'quake', 'ticket', 'chains', 'roamer', 'drunk', 'paints', 'drawn', 'marks', 'scout', 'stone', 'styles', 'names', 'restyle']) {
    share(Effects[k](env));
  }
  const {
    whistle,
    waterBomb,
    wetFloor,
    oilOn,
    oilPool,
    oilSplash,
    oiling,
    smPic,
    SM,
    fire,
    fireRing,
    burstSeen,
    ember,
    spread,
    DROPS,
    dropOf,
    blot,
    svTar,
    svTrisTo,
    mote,
    floorFire,
    svLog,
    CL,
    stub,
    drip,
    summoning,
    turnOf,
    jet,
    net,
    svSlug,
    svQ,
    SPX,
    fxBuild,
    svAfter,
    jetsEnd,
    whistles,
    clobbering,
    nuing,
    decaling,
    smoking,
    svPools,
    ikeing,
    soaking,
    soaked,
    ike,
    ikeRoll,
    blading,
    bladeClear,
    summonFx,
    splash,
    spray,
    squirtHit,
    blast,
    tooted,
    smash,
    clob,
    clHit,
    nue,
    nueHit,
    wetFeet,
    svFire,
    svEndQ,
    svEnd,
    svW,
    woodHits
  } = env;
  /* the bat meets his bomb: the bat sticks for a moment and splinters of light fly the way the bomb goes */
  env.batOf = u => { const q = PEOPLE.get(u.id); return q ? q.H.at('barrel') : null; };
  /* his ball while it is out. Online the owner of somebody else's zone is only an id */
  if (window.Beebo) window.Beebo.out = u => (env.ZONES || []).filter(z => z.k === 'bbbomb' && !z.done && (z.own === u || z.own === u.id || (z.own && z.own.id === u.id))).pop() || null;
  env.ballOf = u => { const q = PEOPLE.get(u.id); return q && q.H.mitt && q.H.have >= 1 && q.H.p ? q.H.at('ball') : null; };
  /* his mitt, and how hard he pulls at the ball from afar right now: 0 to 1 */
  env.pullOf = u => { const H = (PEOPLE.get(u.id) || {}).H; if (!H || !H.mitt || H.throwT == null || !(H.reaches[H.throwAs] || H.throwAs === 'ride')) return null; const C = H.M[H.throwAs].contact, t = (H.throwT * C) / (H.throwD || C); return t < C ? { p: H.at('ball').p, k: Math.min(1, t / .08) } : null; };
  env.beeboHit = e => { const q = PEOPLE.get(e.u.id); if (q) { const home = e.how === 'home'; q.H.landed(home ? .12 : (e.n || 0) > .9 ? .07 : undefined, home); } /* the bat bites longer the harder he hit it */ if (!(env.off && env.off('beebo', 'splinters'))) env.woodHit(e.x, e.y, Math.max(30, e.h || 60), e.dx, e.dy, .7 + .6 * (e.n || 0)); };
  share(Effects.boulder(Object.assign(Object.create(env), { shape, SHAPES, INK })));
  share(Effects.tarot(Object.assign(Object.create(env), { INK })));
  share(Effects.crowKit(env));
  share(Effects.jerryKit(env));
  const { boulder, tarot, crowKit, jerryKit } = env;

  /* window.W3 is what the testing tools (panel.js) read W3.lots from: the city's own buildings, made by city.js, in
     game coordinates */
  // rig: Gimbal's muzzle, lenses (ap) and their direction, from the last picture
  return (window.W3 = {
    setMood,
    moodName,
    get lots() {
      return lots;
    },
    styles: env.styleTest, // the style test in the Workshop
    paintTools: env.paintTools, // what the library of themes draws with, see fx/themes.js
    off: env.off,
    restyled: env.restyled, // every ability in another style, see fx/restyle.js
    off: env.off,
    styleSwitch: env.styleSwitch,
    marks: env.marks, // hit areas on the ground, see fx/marks.js
    get library() {
      return env.library;
    },
    set libWay(v) {
      env.libWay = v; // [x, y] which way the effects library casts
    },
    R,
    VX,
    pen,
    ready: k => !!(stubOf(k) || asset(skin(k))), // is this champion's model here yet
    sizeOf,
    newHuman: human,
    reach,
    light: R.light,
    /* R.light in gfx.js: { x, y, z, r, color, power }, asked for again every picture */ /* for the Workshop: the finished models, where to look from, and models standing in the street, or none */ models:
      () => Object.values(INFO),
    view(v) {
      view = v;
    },
    dress(key, o) {
      if (o) {
        DRESS[key] = o;
      } else {
        delete DRESS[key];
      }
    },
    /* how a champion moved by human.js looks: { stance, carry, set, face(), scale() } */ human: u =>
      (PEOPLE.get(u.id) || {}).H || null,
    landed,
    cues,
    guest(g) {
      const was = guests;
      guests = [].concat(g || []).map((q, i) => ({ ...q, t: was[i] && was[i].clip === q.clip ? was[i].t : 0 }));
    },
    away: u => (ST.get(u.id) || {}).gone > 0,
    /* teleporting (Clobber's R): no health bar until he is there */ model: asset,
    rig: u => (ST.get(u.id) || {}).rig || null,
    /* for Gimbal's next effects: who he is locked on, the one before, when he took it and let one go, his last shot
       (lens, before the kick) and the rig */
    boulder,
    beebo: { hit: e => env.beeboHit(e), caught: e => env.beeboCaught(e), gone: e => env.beeboGone(e), hop: e => env.beeboHop(e), aim: (u, x, y, c, zones) => env.beeboAim(u, x, y, c, zones, env.pen) },
    tarot,
    crowKit,
    jerryKit,
    svPools,
    svAims: (...a) => env.svAims(...a),
    svLands: (...a) => env.svLands(...a),
    svShade: (...a) => env.svShade(...a),
    gimbal: u => {
      const s = ST.get(u.id);
      const a = s && s.sa;
      return a
        ? {
            target: a.tgt || null,
            previous: a.prev || null,
            lockT: a.lockT ?? null,
            lostT: a.lostT ?? null,
            fired: a.fired || null,
            rig: s.rig || null,
            now: NOW
          }
        : null;
    },
    struck(u, dx, dy, power, c) {
      // struck: the flash, freeze and flinch of a hit, c the flash colour
      const s = state(u);
      FX.struck(s, dx, dy, power);
      s.hx.c = c;
    },
    ground,
    summonFx,
    splash,
    spray,
    squirtHit,
    blast,
    tooted,
    smash,
    smoked: e => env.smoked(e),
    clob,
    clHit,
    nue,
    nueHit,
    drunk: env.drunk,
    drunkHit: env.drunkHit,
    ike,
    soaked,
    roam: env.roam,
    wetFeet,
    fog,
    quality,
    pace,
    get ratio() {
      return Q.ratio;
    },
    get now() {
      return NOW;
    },
    look,
    MOODS,
    keep,
    map,
    frame,
    menu,
    soon,
    get sheetBytes() {
      return env.drawnBytes;
    },
    missing,
    expect(k) {
      if (!stubOf(k)) asset(skin(k));
    },
    get later() {
      const must = jobs.find(j => j.need);
      return must ? nameOf(must.k) : performance.now() - laterT < 700 ? later : env.drawnBusy() ? 'effects' : '';
    },
    act,
    pop,
    loot: env.loot,
    coinLanded: env.coinLanded,
    coinRain: env.coinRain,
    reset,
    styled,
    goo: gooOf,
    gooHit,
    hit,
    show(name, u, e) {
      if (name === 'gimbalshot' && u) {
        svFire(u, e);
        return false;
      }
      if ((name === 'gimballand' || name === 'gimballost') && u) {
        if (e.emp) {
          svEndQ(u, e, name === 'gimballand');
        } else {
          svEnd(u, e, name === 'gimballand');
        }
        return false;
      }
      if (/^gimbal(w(c|hit|stop)?|ehit|catch|pierce|last)$/.test(name) && u) {
        svW(u, name, e);
        return false;
      }
      if (name !== 'eonq') return false;
      VX.flash('release', { x: u.x + u.fx * 60, y: u.y + u.fy * 60, z: 108, dx: u.fx, dy: u.fy });
      return true;
    },
    tag,
    slain,
    kills,
    loose(u) {
      if (!styled(u.key)) return;
      state(u).kick = 1;
      FX.muzzle(
        [u.x + u.fx * 56, u.y + u.fy * 56, 112],
        u.fx,
        u.fy,
        1 + (u.force || 0) * .12,
        Juice.styleOf(u.key, u.team)
      );
    },
    bite: u => {
      state(u).bite = .25;
    }
  });
};
