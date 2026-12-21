'use strict';
/* The 3D picture of the match. game.js says what is where, this file draws it with gfx.js and city.js. No rules here.
   Champions are finished models, assets/<key>.glb, with these moves
     idle, run   play by themselves
     attack      look.attack in champs.js lists the moves basic attacks take turns with
     the rest    champs.js asks for them by name, with move(u, 'ult', .18): the hit of that move lands .18 s from now
   When a move hits is in its .json, under events. speed there is how fast the run was recorded, in units a second.
   Minions, camps, the dummy and coins are simple shapes: recipes in models.js or here. */
window.World3D = cv => {
const R = Gfx.create(cv); if (!R) return null;
const { Geo, hex, rng } = Gfx, RAD = Math.PI / 180, PITCH = 56 * RAD, clamp = (v, a, b) => v < a ? a : v > b ? b : v, faceOf = (x, y) => Math.atan2(-x, y), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

/* ---------- the look of the city, the same numbers as in the lab (/lab), kept in this browser ---------- */
const MOODS = { Dusk: { time: .2, tint: .4, fog: .55, sat: .78, lamps: .85, smog: 1 }, Evening: { time: .42, tint: .55, fog: .6, sat: .74, lamps: 1, smog: 1 }, Night: { time: .8, tint: .6, fog: .7, sat: .65, lamps: 1.05, smog: 1.1 } };
const read = () => { try { return JSON.parse(localStorage['lab2.city'] || '{}'); } catch { return {}; } }, kept = read(), look = { mood: { ...MOODS.Evening, color: '#8e95e0', ...kept.mood }, cut: kept.cutaway !== false };
const keep = () => { try { localStorage['lab2.city'] = JSON.stringify({ ...read(), mood: look.mood, cutaway: look.cut }); } catch {} };

/* ---------- pictures for the ground ---------- */
const TX = (() => { const r = rng(3), n = 32, grey = v => { const h = Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'); return '#' + h + h + h; }, off = Array.from({ length: 4 }, () => Math.floor(r() * 8)), tone = Array.from({ length: 64 }, () => .86 + r() * .12);
  const asphalt = R.texture(Gfx.paint(n, n, () => grey(.88 + r() * .12)), true), stone = R.texture(Gfx.paint(n, n, (x, y) => { const row = y >> 3, u = (x + off[row]) % n; return y % 8 === 0 || u % 8 === 0 ? grey(.72) : grey(tone[row * 8 + (u >> 3)]); }), true), pool = R.texture(Gfx.paint(32, 32, (x, y) => grey(Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5) ** 1.6)));
  const c = document.createElement('canvas'), BG = ['#d9dcea', '#b98a86', '#8fa5c9', '#dcc9a4', '#a99cc4', '#9dbcb8'], k = c.getContext('2d'); c.width = 40 * City.SIGNS.length; c.height = 112;
  City.SIGNS.forEach((t, i) => { k.fillStyle = '#4b5070'; k.fillRect(i * 40, 0, 40, 112); k.fillStyle = BG[i % BG.length]; k.fillRect(i * 40 + 3, 3, 34, 106); k.fillStyle = '#353a54'; const z = Math.min(28, 98 / t.length); k.font = 'bold ' + z + 'px "Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; [...t].forEach((q, j) => k.fillText(q === 'ー' ? '｜' : q, i * 40 + 20, 56 + (j - (t.length - 1) / 2) * z)); });
  return { asphalt, stone, pool, sign: R.texture(c), white: R.texture(Gfx.paint(2, 2, () => '#ffffff')) }; })();

/* ---------- the city, built again only when the map really changed ---------- */
let city = null, cityKey = '', want = null, wantT = 0;
/* city.js wants y pointing down and turns it around, so it is turned around once before */
const flat = M => { const p = v => ({ ...v, y: -v.y }), ps = a => a.map(q => q.map(p)); return { ...M, ground: ps(M.ground), bases: ps(M.bases), walls: ps(M.walls), brush: ps(M.brush), river: ps(M.river), jungle: ps(M.jungle), clear: ps(M.clear), camps: M.camps.map(p), towers: M.towers.map(p), paths: M.paths.map(l => ({ ...l, pts: l.pts.map(p) })), box: { ...M.box, y0: -M.box.y1, y1: -M.box.y0 } }; };
function build(M) { const c = City.build(flat(M), { ...City.DEFAULT, ...kept.city, towers: false }, { Geo, rng, tri: R.triangles }), L = c.layers; if (city) for (const m of [...city.parts, ...city.towers.map(t => t.m)]) R.drop(m);
  city = { parts: [R.mesh([{ v: L.ground.v, tex: TX.asphalt }, { v: L.stone.v, tex: TX.stone }, { v: L.solid.v, cut: true }, { v: L.glow.v, cut: true, glow: true }, { v: L.sign.v, tex: TX.sign, cut: true, glow: true }], 1300), R.mesh([{ v: L.pool.v, tex: TX.pool, add: true }], 1300), R.smog(c.smog)], towers: c.towers.map(t => ({ x: t.x, y: t.y, m: R.mesh([{ v: t.layers.solid.v }, { v: t.layers.glow.v, glow: true }]) })) }; }
const keyOf = M => JSON.stringify([M.walls, M.brush, M.river, M.towers, M.box]);
function map(M) { want = M; wantT = city ? .25 : 0; if (!city || Math.abs((city.w || 0) - (M.box.x1 - M.box.x0)) > 1) load(); }
function load() { const M = want, k = keyOf(M); want = null; if (k === cityKey) return; cityKey = k; build(M); city.w = M.box.x1 - M.box.x0; }

/* ---------- finished characters ---------- */
const AS = {}, INFO = {}; fetch('assets/index.json').then(r => r.json()).then(l => { for (const a of l) INFO[a.name] = a; }).catch(() => {});
let NOW = 0; // seconds of match picture. It follows the game's speed, so slow motion and pause slow every effect too
const asset = k => { if (!(k in AS)) { AS[k] = null; R.load('assets/' + k + '.glb').then(m => { AS[k] = m; }, e => console.error('Could not open ' + k, e)); } return AS[k]; };
const INK = { width: 3, color: '#1c1424' };

/* ---------- simple shapes ---------- */
const made = {}, shape = (k, team = 0) => made[k + team] || (made[k + team] = R.model(Models[k] || SHAPES[k], team));
const beast = (c, c2, o = {}) => ({ ink: { width: 2.4, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 30, 52] }, colors: { a: c, b: c2, eye: '#ffe27a' }, parts: [
  { bone: 'root', s: 'ball', at: [0, -4, 42], r: [22, 38, 22], n: 7, rings: 4, c: 'a', jit: 2 }, { bone: 'root', s: 'box', at: [13, 20, 14], size: [11, 12, 30], taper: [1.2, 1.2], c: 'b', mirror: true }, { bone: 'root', s: 'box', at: [13, -26, 14], size: [12, 13, 30], taper: [1.3, 1.3], c: 'b', mirror: true },
  { bone: 'head', s: 'box', at: [0, 8, 4], size: [26, 28, 24], taper: [.8, .8], c: 'a' }, { bone: 'head', s: 'box', at: [0, 26, -2], size: [15, 16, 13], c: 'b' }, { bone: 'head', s: 'cyl', at: [9, 0, 22], r: 6, r2: 0, h: o.horn || 18, n: 4, c: 'b', mirror: true }, { bone: 'head', s: 'box', at: [9, 22, 8], size: [6, 3, 4], c: 'eye', mirror: true }, { bone: 'root', s: 'cyl', at: [0, -44, 52], rot: [55, 0, 0], r: 7, r2: 1, h: 34, n: 5, c: 'b' }] });
const brute = (c, c2, glow) => ({ ink: { width: 2.6, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 30, 108] }, colors: { a: c, b: c2, g: glow }, parts: [
  { bone: 'root', s: 'ball', at: [0, 0, 82], r: [52, 40, 46], n: 7, rings: 4, c: 'a', jit: 5 }, { bone: 'root', s: 'box', at: [24, 0, 22], size: [28, 32, 46], taper: [1.1, 1], c: 'b', mirror: true }, { bone: 'root', s: 'box', at: [64, 12, 60], size: [26, 30, 78], taper: [.8, .8], c: 'b', mirror: true }, { bone: 'root', s: 'ball', at: [0, 30, 84], r: [18, 14, 18], n: 6, rings: 3, c: 'g' }, { bone: 'root', s: 'cyl', at: [44, -8, 128], rot: [0, 25, 0], r: 13, r2: 0, h: 46, n: 5, c: 'g', mirror: true },
  { bone: 'head', s: 'box', at: [0, 8, 4], size: [38, 34, 32], taper: [.75, .8], c: 'a' }, { bone: 'head', s: 'box', at: [10, 25, 8], size: [9, 3, 6], c: 'g', mirror: true }] });
/* a champion drawn by code. Servo (servo.js): the body takes a pose, the lens ring is placed on the muzzle with as many lit as he has emitters.
   His motion (ServoAnim in servo.js) runs here every picture: steering, wheels, IK, the held muzzle, recoil and idle glances. Looks only.
   u.servoPose and u.servoLit are for the champions page only: they show a held pose or a number of lit lenses without touching the rules */
const stubOf = k => ((Cast.LIST[k] || {}).look || {}).stub;
const SV = window.ServoRig, SA = window.ServoAnim, svBody = {}, svLens = [], svBodyOf = v => svBody[v] || (svBody[v] = R.model(SV.body(v))), svLensOf = (n, eye, sel = -1, st = null, spec = null) => { const k = (spec ? spec.join(',') : n + '|' + sel + '|' + st) + '|' + (eye ? 1 : 0); return svLens[k] || (svLens[k] = R.model(SV.lenses(n, eye, sel, st, spec))); };
const SVDOT = ['#ffffff', '#ff4fd8', '#4fff8a', '#ffe14f', '#4fc3ff', '#ff6a3d'].map(c => R.model({ bones: { root: [null, 0, 0, 0] }, colors: { a: c }, parts: [{ s: 'ball', r: 7, n: 8, rings: 4, c: 'a' }] }));
let UNITS = new Map(), POS = null, RATE = null; const unitOf = t => t == null ? null : typeof t === 'object' ? t : UNITS.get(t) || null;
const aimAt = t => { const [x, y] = POS ? POS(t) : [t.x, t.y]; return [x, y, (t.z || 0) + (t.kind === 'champ' ? 95 : t.kind === 'building' ? 160 : 60)]; };
/* who he is fighting: your own Servo knows his order; anyone's Servo is fighting whatever his last shots went at, for a short while.
   Kept for effects: sa.tgt (now), sa.prev (the one before), sa.lockT (when he took this one), sa.lostT (when he last let one go) */
function svTake(sa, t) { if (t !== sa.tgt) { if (sa.tgt) sa.prev = sa.tgt; sa.tgt = t; sa.lockT = NOW; } sa.tgtT = NOW; }
function svTarget(u, sa) { const o = u.order, ot = o && (o.k === 'attack' || o.k === 'amove') && o.t, live = t => t && !t.dead && !t.gone && UNITS.has(t.id);
  if (live(ot)) { svTake(sa, ot); return ot; }
  if (live(sa.tgt) && NOW - sa.tgtT < SA.ANIM.hold && Math.hypot(sa.tgt.x - u.x, sa.tgt.y - u.y) < u.range + 500) return sa.tgt;
  if (sa.tgt) { sa.prev = sa.tgt; sa.lostT = NOW; } sa.tgt = null; return null; }
function stub(u, x, y, z, s, look, scale, items) {
  const w = u.sweep, lit = u.servoLit != null ? u.servoLit : u.em || 0, g = w && (w.at != null ? w.at : w.a0 + w.dir * Math.PI * 2 * Math.min(1, w.t / w.d)), dt = s.svT == null ? 0 : NOW - s.svT; s.svT = NOW;
  let face = s.face, pose, r, dbg = null;
  if (u.servoPose || !SA.ANIM.on) { const p = { ...SV.poses()[u.servoPose || (w ? 'e' : u.sen > 0 ? 'r' : 'idle')] }; if (w && !u.servoPose) p.yaw = (faceOf(Math.cos(g), Math.sin(g)) - s.face) / RAD; pose = SV.bones(p); r = SV.rig(p, x, y, z, s.face); if (s.sa) s.sa.reset = 1; }
  else { const sa = s.sa || (s.sa = SA.make(u.id)), t = svTarget(u, sa), E = u.eUp;
    /* E's wind up: its own clock from when it was first seen, so the unfold is smooth between the server's updates */
    if (E) { if (s.euT == null) s.euT = NOW - (E.t || 0); } else s.euT = null;
    const windE = E ? { g: faceOf(Math.cos(E.a0), Math.sin(E.a0)), k: Math.min(1, (NOW - s.euT) / (E.d || .2)) } : null, every = RATE && RATE(u) > 0 ? 1 / RATE(u) : null;
    const o = SA.step(sa, { x, y, z, face: s.face, tgt: t ? aimAt(t) : null, lit, sweep: w ? { g: faceOf(Math.cos(g), Math.sin(g)) } : null, windE, every, sen: u.sen || 0, t: NOW }, dt);
    face = o.hd; pose = o.bones; r = o.rig; dbg = o.dbg; }
  items.push({ ...look, model: svBodyOf(SV.use), x, y, z, face, scale, ink: SV.INK, pose });
  s.rig = r; r.lit = lit; r.next = (u.emA || 0) % Math.max(1, lit); r.fired = s.sa && s.sa.fired || null; // for effects: where each lens is and where it points, and the last shot's lens before the kick
  const eye = !!(s.sa && s.sa.tgt && s.sa.tgt.team !== u.team && SA.ANIM.on && !u.servoPose); // the red optic: lit while his head tracks an enemy
  const L = svLensFx(u, s, r, lit);
  if (s.sa && !u.servoPose && SA.ANIM.on) svSpot(s, r, lit);
  svWCharge(u, s, r);
  items.push({ model: svLensOf(Math.max(0, Math.min(6, lit)), eye, L.sel, L.st, L.spec), x: r.ring[0], y: r.ring[1], z: r.ring[2], face: r.yaw, roll: r.pitch, scale: 1, pick: false, pose: {} });
  if (SA.ANIM.debug) { const pts = [r.shoulder, r.elbow, r.wrist, r.muzzle, dbg && dbg.want, dbg && dbg.held]; pts.forEach((p, i) => p && items.push({ model: SVDOT[i], x: p[0], y: p[1], z: p[2], pick: false, pose: {} })); } }
/* Servo fired (the event servoshot): kick his arm, and remember the lens it left from so the bolt starts there. Lasers are moved to it at once */
const svShots = new Map();
function svFire(u, e) { svLog('fire', e.ap, e.mode, e.emp ? 1 : 0); const s = state(u); s.spotT = NOW; const normal = e.mode === 'bolt' && !e.emp, tid = e.t && e.t.id != null ? e.t.id : e.t;
  const qShot = e.mode === 'bolt' && e.emp, n = Math.max(0, Math.min(6, e.used || 0)), R0 = s.rig && s.rig.ap && s.rig.ring ? s.rig : null; // Q's strong shot: every lens it used, where it is before the kick
  const qPend = f => { const L = n && R0 ? R0.ap.slice(0, n).map(a => [a.x, a.y, a.z]) : f ? [[f.x, f.y, f.z]] : [], C = R0 ? R0.ring.slice() : f ? [f.x, f.y, f.z] : [e.x, e.y, 112], d = R0 ? R0.dir.slice() : [e.dx || 1, e.dy || 0, 0];
    svPendQ.push({ by: u.id, t: NOW, L, C, n, spawn: { x: e.x, y: e.y } }); if (s.pv) s.pv.qf = { t: NOW, n }; s.qMuz = { t: NOW, n, L: n ? L : [], C, d }; svLog('qfire', n); };
  if (!s.sa || !SA.ANIM.on || u.servoPose) { if (qShot) qPend(null); if (normal) { s.fire = { i: e.ap || 0, t: NOW }; svPend.push({ by: u.id, tid, t: NOW, f: null, spawn: { x: e.x, y: e.y } }); } return; }
  const t = unitOf(e.t); if (t) svTake(s.sa, t); const f = SA.fire(s.sa, { ...e, laser: e.mode === 'laser' }, NOW); if (!f) return;
  if (qShot) qPend(f);
  if (normal) { s.fire = { i: f.i, t: NOW }; svPend.push({ by: u.id, tid, t: NOW, f: { x: f.x, y: f.y, z: f.z }, spawn: { x: e.x, y: e.y } }); } // this shot's own lens, before the kick
  if (e.mode === 'laser') { e.x = f.x; e.y = f.y; e.z = f.z; } }
/* W, Electric shot (stage 3D), drawing only: the charge (servowc), the release (servow), the shot in flight, the rupture, the victim's reaction and the ground field. Numbers in Vfx.SV.W */
const svWs = new Map(), svWPend = [], svWBursts = [], svWZaps = [], svWSeen = new Map();
const svH = n => { n = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
function svW(u, name) { const s = state(u), X = Vfx.SV.W; svLog(name);
  if (name === 'servowc') { s.wc = { t: NOW, d: Cast.LIST.servo.kit.wCharge[1], seed: (svH(Math.round(NOW * 9973) + u.id * 7) * 1e6) | 0 }; s.wcEnd = null; }
  else { if (s.wc) s.wcEnd = { t: NOW, k: 1, wc: s.wc }; s.wc = null; const r = s.rig;
    if (r && r.ring) { svWPend.push({ by: u.id, t: NOW, M: r.ring.slice() }); svWBursts.push({ t: NOW, P: r.ring.map((v, i) => v + r.dir[i] * 8), d: r.dir.slice(), size: X.relSize, life: X.relTime, seed: (svH(u.id * 31 + Math.round(NOW * 997)) * 97) % 97, arcs: X.relArcs, len: X.relArcLen, see: svSee(r.dir) }); } }
  if (!s.sa || !SA.ANIM.on || u.servoPose) return; if (name === 'servowc') SA.charge(s.sa, Cast.LIST.servo.kit.wCharge[1], NOW); else SA.release(s.sa, NOW); }
/* the charge: brief irregular arcs jump between the six lenses, more of them, faster and nearer the middle as it builds, highly charged in the last 70 ms.
   The lenses themselves are not touched, so the passive's look is exactly what it was when the charge ends. An interrupted charge lets the arm go and fades in 70 ms */
function svWCharge(u, s, r) { const X = Vfx.SV.W;
  if (s.wc && !u.cast && (NOW - s.wc.t < s.wc.d * .85 || NOW - s.wc.t > s.wc.d + .12)) { s.wcEnd = { t: NOW, k: Math.min(1, (NOW - s.wc.t) / s.wc.d), wc: s.wc }; s.wc = null; if (s.sa) SA.drop(s.sa, NOW); svLog('wcancel'); }
  const end = s.wcEnd && NOW - s.wcEnd.t < .07 ? s.wcEnd : null, C = s.wc || (end && end.wc); if (!C || !r || !r.ap) return;
  const fade = s.wc ? 1 : 1 - (NOW - end.t) / .07, el = NOW - C.t, k = s.wc ? Math.min(1, el / C.d) : end.k, see = svSee(r.dir), vis = (.15 + .85 * see) * fade, hot = k > 1 - X.hot / C.d;
  const n = Math.round(X.arcs[0] + (X.arcs[1] - X.arcs[0]) * k * k) + (hot ? 1 : 0), per = X.arcMin + (X.arcMax - X.arcMin) * k, br = (X.arcBright[0] + (X.arcBright[1] - X.arcBright[0]) * Math.pow(k, 2.2)) * vis;
  for (let i = 0; i < n; i++) { const P = per * (1 + .23 * i), q = (el + i * .37 * P) / P, cyc = Math.floor(q), ph = q - cyc; if (ph > X.arcOn) continue;
    const sd = C.seed + i * 131 + cyc * 7919, a = Math.floor(svH(sd) * 6), mid = svH(sd + 1) < .2 + .6 * k; let b = Math.floor(svH(sd + 2) * 5); if (b >= a) b++;
    const A = r.ap[a], B = mid ? { x: r.ring[0], y: r.ring[1], z: r.ring[2] } : r.ap[b]; if (!A || !B) continue; const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = Math.hypot(dx, dy, dz); if (L < 2) continue;
    VX.servo('arc', { pal: 'w', x: (A.x + B.x) / 2 + r.dir[0] * 2, y: (A.y + B.y) / 2 + r.dir[1] * 2, z: (A.z + B.z) / 2 + r.dir[2] * 2, dx, dy, dz, len: L + 3, wide: 16, stray: 2 + 1.6 * k, seed: (sd % 1000) / 10, time: el, bright: br * (1 - .4 * ph / X.arcOn) }); }
  const R = Math.hypot(r.ap[0].x - r.ring[0], r.ap[0].y - r.ring[1], r.ap[0].z - r.ring[2]) || 19, d = r.dir;
  VX.servo('halo', { pal: 'w', x: r.ring[0] + d[0] * 5, y: r.ring[1] + d[1] * 5, z: r.ring[2] + d[2] * 5, dx: d[0], dy: d[1], dz: d[2], ring: R, bright: (X.haloBright[0] + (X.haloBright[1] - X.haloBright[0]) * k * k) * vis, k: hot ? .3 * vis : 0 });
  svLights.push({ x: r.ring[0] + d[0] * 30, y: r.ring[1] + d[1] * 30, r: 55 + 35 * k, a: (.035 + .1 * k * k) * fade, c: '#9a6bff' }); }
/* in flight: on the real shot, its own clock. It leaves from the muzzle before the kick and eases onto the shot's line over the first stretch, never slower than half its speed, so it never stalls or runs back */
function svWBall(s, q, al) { const X = Vfx.SV.W, id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by, dx = s.dx ?? 1, dy = s.dy ?? 0; let o = svWs.get(id);
  if (!o) { const i = svWPend.findIndex(p => p.by === byId && NOW - p.t < .5), p = i >= 0 ? svWPend.splice(i, 1)[0] : null, P0 = [s.ox != null ? s.ox + dx * 40 : s.x, s.oy != null ? s.oy + dy * 40 : s.y];
    const M = p ? p.M : [P0[0], P0[1], X.z], off = [M[0] - P0[0], M[1] - P0[1], M[2] - X.z], lead = off[0] * dx + off[1] * dy;
    o = { P0, off, D: Math.max(X.blendMin, X.blend * Math.abs(lead)), t0: NOW, seed: (svH(typeof id === 'number' ? id : 7) * 997) % 50, prev: null, trav: 0, d: [dx, dy, 0] }; svWs.set(id, o); svLog('wball'); }
  const v = Cast.LIST.servo.kit.wFast[1], x = s.x + dx * v * TICK * al, y = s.y + dy * v * TICK * al, a = Math.max(0, (x - o.P0[0]) * dx + (y - o.P0[1]) * dy), f = a < o.D ? (1 - a / o.D) ** 2 : 0;
  const H = [x + o.off[0] * f, y + o.off[1] * f, X.z + o.off[2] * f];
  if (o.prev) { const m = [H[0] - o.prev[0], H[1] - o.prev[1], H[2] - o.prev[2]], l = Math.hypot(...m); if (l > .3) { o.d = m.map(w => w / l); o.trav += l; } } o.prev = H; o.seen = NOW;
  const t = NOW - o.t0, d = o.d, WL = X.wakeLen;
  VX.servo('wake', { pal: 'w', x: H[0] - d[0] * WL / 2, y: H[1] - d[1] * WL / 2, z: H[2] - d[2] * WL / 2, dx: d[0], dy: d[1], dz: d[2], len: WL, wide: X.wakeHalf * 3.2, stray: X.wakeHalf, trav: o.trav, seed: o.seed, time: t });
  VX.servo('ball', { pal: 'w', x: H[0], y: H[1], z: H[2], dx: d[0], dy: d[1], dz: d[2], len: X.size * 5.5, wide: X.size * 5.5, size: X.size, stray: X.coreR, seed: o.seed, time: t, bright: X.glow });
  svLights.push({ x: H[0], y: H[1], r: 62, a: .09, c: '#9a6bff' }); }
/* the champion W stopped on: the nearest enemy champion to the hit's spot. Short arcs crawl over its body while it flashes */
function svWHit(u, e) { let best = null, bd = 60; for (const v of UNITS.values()) if (v.kind === 'champ' && v.team !== u.team && !v.dead) { const d = Math.hypot(v.x - e.x, v.y - e.y); if (d < bd) { bd = d; best = v; } }
  if (best) svWZaps.push({ t: NOW, id: best.id, seed: (svH(best.id * 13 + Math.round(NOW * 977)) * 1e5) | 0 }); svLog('whit', best ? best.id : -1); return best; }
/* the field, on the street under everyone: exactly the rules' spot and size. A light violet fill, an edge whose brightness and thickness vary, short discharges along it
   and now and then partway across. A wave runs out to the edge when it appears; in its last 250 ms it flickers and dims, the edge still readable until it is gone */
function svField(z) { const X = Vfx.SV.W, t = z.t, left = z.d - z.t, r = z.r, key = Math.round(z.x) + ',' + Math.round(z.y), sd0 = (Math.round(z.x) * 73856093 ^ Math.round(z.y) * 19349663) | 0;
  if (!svWSeen.has(key)) { svWSeen.set(key, NOW); if (t < .15) svWBursts.push({ t: NOW - t, P: [z.x, z.y, 46], d: [1, 0, 0], size: X.rupSize, life: X.rupTime, seed: svH(sd0) * 97, rup: 1 }); svLog('wfield', Math.round(z.x), Math.round(z.y), r); }
  svWSeen.set(key, NOW);
  const e = left < X.endT ? Math.max(0, left / X.endT) : 1, flick = e < 1 ? (svH(Math.floor(t * 40) * 31 + sd0) < .2 + .7 * e ? 1 : .45) : 1, est = Math.min(1, t / X.wave), wave = 1 - (1 - est) ** 2;
  const A = (c, a) => c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0'), line = (P, c, w) => { for (let i = 0; i + 1 < P.length; i++) pen.line(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], c, w); };
  const halo0 = pen.halo; pen.halo = false; // light, not ink: no dark outline under these strokes
  pen.circ(z.x, z.y, r * 1.04, 56); pen.fill('#8f6bff', X.light * e * wave);
  pen.circ(z.x, z.y, r * wave, 64); pen.fill('#7a3cff', X.fill * (.55 + .45 * e) * flick);
  if (est >= 1) { pen.circ(z.x, z.y, r - 6, 72); pen.st(A('#9d63ff', X.band * e * flick), 12); }
  const rimA = (.45 + .55 * est) * flick * (.55 + .45 * e); pen.circ(z.x, z.y, r, 80); pen.st(A('#6f63ff', X.glowRim * rimA), 9);
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2 + .012, v = .5 + .5 * Math.sin(i * 2.3 + sd0 + t * 1.7) * Math.sin(i * .9 + t * 1.1 + sd0 * 2);
    pen.circ(z.x, z.y, r, 4, 0, a0, a1); pen.st(A('#d8b8ff', (X.rim[0] + (X.rim[1] - X.rim[0]) * v) * rimA), X.rimW[0] + (X.rimW[1] - X.rimW[0]) * v); }
  if (est < 1) { pen.circ(z.x, z.y, r * wave, 72); pen.st(A('#a066ff', .35 * (1 - est)), 14); pen.circ(z.x, z.y, r * wave, 72); pen.st(A('#f2e8ff', .9 * (1 - .6 * est)), 3.2); }
  if (est >= 1 && e > .3) {
    for (let i = 0; i < X.runs; i++) { const P = .5 + .17 * i, ph = svH(sd0 + i) * P, c = Math.floor((t + ph) / P), u = (t + ph - c * P) / X.runLife; if (u >= 1) continue;
      const sd = sd0 * 7 + i * 131 + c * 977, a = svH(sd) * Math.PI * 2, dir = svH(sd + 1) < .5 ? -1 : 1, a0 = a + dir * u * .5, pts = [];
      for (let k = 0; k <= 8; k++) { const ang = a0 + dir * .42 * k / 8, rr = r + (svH(sd + 3 + k + Math.floor(u * 4) * 17) - .5) * 9 * (k > 0 && k < 8 ? 1 : .3); pts.push([z.x + Math.cos(ang) * rr, z.y + Math.sin(ang) * rr]); }
      const g = (1 - u) * e; line(pts, A('#b06bff', .45 * g), 6); line(pts, A('#f6eeff', .95 * g), 1.8); }
    const P = X.crossEvery, c = Math.floor(t / P), u = (t - c * P - P * .4) / X.cross;
    if (u >= 0 && u < 1) { const sd = sd0 * 3 + c * 389, a = svH(sd) * Math.PI * 2, inn = .3 + .2 * svH(sd + 1), b = a + (svH(sd + 2) - .5) * .3, pts = [];
      for (let k = 0; k <= 6; k++) { const f = k / 6, rr = r * (1 - inn * f), ang = a + (b - a) * f, j = k && k < 6 ? (svH(sd + 5 + k) - .5) * 18 : 0; pts.push([z.x + Math.cos(ang) * rr - Math.sin(ang) * j, z.y + Math.sin(ang) * rr + Math.cos(ang) * j]); }
      const g = (1 - u) * e; line(pts, A('#b06bff', .4 * g), 5); line(pts, A('#f6eeff', .9 * g), 1.6); } }
  pen.halo = halo0; return true; }
/* the release, the rupture and the victim's arcs */
function svWAfter() { const X = Vfx.SV.W;
  for (let i = svWBursts.length - 1; i >= 0; i--) { const b = svWBursts[i], a = NOW - b.t; if (a > b.life) { svWBursts.splice(i, 1); continue; } const k = a / b.life, vis = b.see != null ? .3 + .7 * b.see : 1;
    VX.servo('burst', { pal: 'w', x: b.P[0], y: b.P[1], z: b.P[2], dx: b.d[0], dy: b.d[1], dz: b.d[2], len: b.size * 2.6, wide: b.size * 2.6, size: b.size, k, seed: b.seed, bright: vis });
    if (b.arcs) for (let j = 0; j < b.arcs; j++) { const h = svH(Math.round(b.seed * 100) + j * 17 + Math.floor(a / .04) * 3), ang = (h - .5) * 1.3, c = Math.cos(ang), sn = Math.sin(ang), d = [b.d[0] * c - b.d[1] * sn, b.d[0] * sn + b.d[1] * c, b.d[2] + (svH(j + 9) - .5) * .4], L = b.len * (.55 + .45 * svH(j * 5 + 1));
      VX.servo('arc', { pal: 'w', x: b.P[0] + d[0] * L / 2, y: b.P[1] + d[1] * L / 2, z: b.P[2] + d[2] * L / 2, dx: d[0], dy: d[1], dz: d[2], len: L, wide: 18, stray: 3.5, seed: h * 50, time: a, bright: 1.2 * (1 - k) * vis }); }
    svLights.push({ x: b.P[0], y: b.P[1], r: b.rup ? 125 : 80, a: (b.rup ? .17 : .12) * (1 - k), c: '#9a6bff' }); }
  for (let i = svWZaps.length - 1; i >= 0; i--) { const z = svWZaps[i], a = NOW - z.t; if (a > X.zapTime) { svWZaps.splice(i, 1); continue; } const v = UNITS.get(z.id); if (!v) continue;
    const [x, y] = POS ? POS(v) : [v.x, v.y], h = chest(v) + (v.z || 0), k = a / X.zapTime, cyc = Math.floor(a / .05), rr = (v.r || 30) * .8;
    for (let j = 0; j < X.zapArcs; j++) { const sd = z.seed + j * 37 + cyc * 101, a0 = svH(sd) * Math.PI * 2, a1 = a0 + (svH(sd + 3) - .5) * 2.2, A = [x + Math.cos(a0) * rr * .5, y + Math.sin(a0) * rr * .5, h * (.35 + .55 * svH(sd + 1))], B = [x + Math.cos(a1) * rr, y + Math.sin(a1) * rr, h * (.2 + .8 * svH(sd + 2))];
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz); if (L < 4) continue;
      VX.servo('arc', { pal: 'w', x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, z: (A[2] + B[2]) / 2, dx, dy, dz, len: L + 4, wide: 16, stray: 3, seed: (sd % 997) / 10, time: a, bright: 1.1 * (1 - k) }); } }
  for (const [id, o] of svWs) if (o.seen !== NOW) svWs.delete(id);
  for (let i = svWPend.length - 1; i >= 0; i--) if (NOW - svWPend[i].t > .5) svWPend.splice(i, 1);
  for (const [k, t] of svWSeen) if (NOW - t > 1) svWSeen.delete(k); }
/* ---------- Servo's basic attack (stage 3B): the lens, the muzzle flash, the slug, the impact and their light. Drawn by vfx.js (Vfx.SV holds the looks), timed on the effects clock ---------- */
const svPend = [], svSlugs = new Map(), svHits = []; let svLights = [];
/* captures only: when each step of a shot shows, on the effects clock. Off unless a capture sets window.SVLOG */
const svLog = (...a) => { if (window.SVLOG) SVLOG.push([...a, +NOW.toFixed(4)]); };
/* the firing lens: warm while the attack winds up, hot as it fires, then dim and back. Only a normal attack: never in R or for Q's shot */
function svLensFx(u, s, r, lit) { const F = s.fire, X = Vfx.SV; let sel = -1, st = null;
  if (F) { const a = NOW - F.t, A = r.ap && r.ap[F.i % 6]; if (a < .035) st = 'hot'; else if (a < .09) st = 'dim'; else if (a < .14) st = 'mid'; else s.fire = null; if (st) sel = F.i % 6;
    /* the effects layer has no depth: a lens facing away from the camera would glow through the head, so its glint fades and the flash starts past the rim */
    if (A && a < X.muzzleTime) { const d = A.dir || r.dir, see = Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35)), push = 22 * (1 - see);
      VX.servo('muzzle', { x: A.x + d[0] * push, y: A.y + d[1] * push, z: A.z + d[2] * push, dx: d[0], dy: d[1], dz: d[2], k: a / X.muzzleTime, dot: see });
      if (see > 0) VX.servo('glint', { x: A.x + d[0] * 3, y: A.y + d[1] * 3, z: A.z + d[2] * 3, len: X.glint, wide: X.glint, bright: see * (1 - a / X.muzzleTime) });
      svLights.push({ x: A.x + d[0] * 30, y: A.y + d[1] * 30, r: 70, a: .13 * (1 - a / X.muzzleTime) }); } }
  const W = u.wind; if (W && W.d > 0 && !s.wl) { s.wl = 1; svLog('windup'); } if (!W) s.wl = 0; if (sel < 0 && W && W.d > 0 && !(u.sen > 0) && !u.ovArm) { const k = Math.min(1, Math.max(0, W.t / W.d)); sel = (u.emA || 0) % Math.max(1, lit); st = k < .5 ? 'warm' : 'hot'; }
  return { sel, st, spec: u.servoLit != null ? null : svPassive(u, s, r, lit, sel, st) }; }
/* ---------- stage 3C: the passive (each lens's state, the charge glow) and Q, Overload (armed lenses, the fan of rounds, one impact) ---------- */
const svSee = d => Math.min(1, Math.max(0, (-d[1] * Math.cos(PITCH) + d[2] * Math.sin(PITCH) + .05) / .35)); // how much a direction faces the camera: the effects layer has no depth, so anything at the lenses fades as they turn away
/* every lens's state this picture. Lenses come online with a flash, go a little brighter at 4 and 5, surge together once on reaching 6, power down one by one when the emitters run out,
   and stay armed (near white) while Q waits. Q's lenses discharge together when the strong shot leaves; if Q runs out unused they power down together */
/* close range (stage 2B.2): while the head looks steeply down at a target, a small cyan pool where the barrel meets the street, like a lamp over its subject.
   Faint while tracking, brighter with emitters and for a moment after each shot. No cone and no line, only light on the ground */
function svSpot(s, r, lit) { const X = Vfx.SV, c = s.sa.close || 0, dz = -r.dir[2]; if (c < .02 || dz < .45 || !s.sa.tgt) return;
  const steep = Math.min(1, (dz - .45) / .45), k = c * steep * steep, t = Math.min(320, Math.max(0, r.ring[2] / dz)), x = r.ring[0] + r.dir[0] * t, y = r.ring[1] + r.dir[1] * t;
  const f = s.spotT != null ? Math.max(0, 1 - (NOW - s.spotT) / X.spotFire) : 0, a = k * (X.spotTrack + X.spotLit * lit / 6 + X.spotShot * f * f);
  if (a > .003) svLights.push({ x, y, r: X.spotR * (1 + .15 * f), a }); }
function svPassive(u, s, r, lit, sel, st) { const X = Vfx.SV, e = Math.max(0, Math.min(6, lit | 0)), armed = !!u.ovArm && !(u.sen > 0);
  const P = s.pv || (s.pv = { em: e, arm: false, on: Array(6).fill(-9), off: Array(6).fill(-9), full: -9, armT: -9, armN: 0, qf: null });
  if (e > P.em) { for (let i = P.em; i < e; i++) P.on[i] = NOW; if (e === 6) { P.full = NOW; svLog('full'); } }
  else if (e < P.em && !(armed && !P.arm)) { for (let i = e; i < P.em; i++) P.off[i] = NOW; svLog('decay', e); }
  if (armed && !P.arm) { P.armT = NOW; P.armN = Math.min(6, u.ovN || 0); svLog('armed', P.armN); }
  if (!armed && P.arm && !(P.qf && NOW - P.qf.t < .15)) { for (let i = 0; i < P.armN; i++) P.off[i] = NOW; svLog('disarmed'); }
  P.em = e; P.arm = armed;
  const base = e >= 6 ? 'on3' : e >= 4 ? 'on2' : 'on', spec = [];
  for (let i = 0; i < 6; i++) { let f;
    if (armed && i < P.armN) f = NOW - P.armT < .05 ? 'hot' : 'warm';
    else if (P.qf && i < P.qf.n && NOW - P.qf.t < .14) { const a = NOW - P.qf.t; f = a < .035 ? 'hot' : a < .08 ? 'mid' : 'dim'; }
    else if (i < e) { const a = NOW - P.on[i], b = NOW - P.full; f = a < .04 || b < .05 ? 'hot' : a < .11 || b < .14 ? 'warm' : base; }
    else { const a = NOW - P.off[i]; f = a < .05 ? 'mid' : a < .17 ? 'dim' : 'off'; }
    spec.push(i === sel && st ? st : f); }
  /* the glow: from 4 emitters, strongest at 6, with a very small electrical flutter at 6. One flare when 6 is reached. Q armed glows by how many it holds */
  let G = [0, 0, 0, 0, X.glow4, X.glow5, X.glow6][e]; if (e === 6) { const c = Math.floor(NOW * 1.3), h = Math.abs(Math.sin(c * 12.9898) * 43758.5) % 1; G *= 1 + X.flutter * (.6 * Math.sin(NOW * 31) + .4 * Math.sin(NOW * 73 + 1.3)) + (h < .5 && NOW * 1.3 - c < .06 ? X.tick : 0); }
  if (armed) G = Math.max(G, X.qArmGlow * (.35 + .11 * P.armN));
  const fl = NOW - P.full < X.flareTime ? 1 - (NOW - P.full) / X.flareTime : 0;
  if ((G > 0 || fl > 0) && r.ring && r.ap && r.ap[0]) { const d = r.dir, C = r.ring, see = svSee(d), R = Math.hypot(r.ap[0].x - C[0], r.ap[0].y - C[1], r.ap[0].z - C[2]) || 19;
    VX.servo('halo', { x: C[0] + d[0] * 5, y: C[1] + d[1] * 5, z: C[2] + d[2] * 5, dx: d[0], dy: d[1], dz: d[2], bright: G * (.42 + .58 * see), k: fl * fl * (.4 + .6 * see), ring: R });
    svLights.push({ x: C[0] + d[0] * 30, y: C[1] + d[1] * 30, r: 60 + 50 * Math.min(1, G + fl), a: .075 * G + .12 * fl }); } // light on the street around the muzzle: what shows the charge from behind
  /* Q's discharge: one small flash at every lens that took part, and one shared flash that grows with them */
  const M = s.qMuz; if (M && NOW - M.t < X.muzzleTime) { const a = (NOW - M.t) / X.muzzleTime, d = M.d, see = svSee(d), push = 22 * (1 - see);
    for (const L of M.L) VX.servo('muzzle', { x: L[0] + d[0] * push, y: L[1] + d[1] * push, z: L[2] + d[2] * push, dx: d[0], dy: d[1], dz: d[2], k: a, dot: see * .6, len: X.muzzleLen * .7, wide: X.muzzleWide * .55 });
    const g = 1 + X.qMuzzlePer * M.n; VX.servo('muzzle', { x: M.C[0] + d[0] * (push + 4), y: M.C[1] + d[1] * (push + 4), z: M.C[2] + d[2] * (push + 4), dx: d[0], dy: d[1], dz: d[2], k: a, dot: see, len: X.muzzleLen * g, wide: X.muzzleWide * g, bright: M.n ? .55 : .8 });
    svLights.push({ x: M.C[0] + d[0] * 40, y: M.C[1] + d[1] * 40, r: 80 + 12 * M.n, a: (.12 + .02 * M.n) * (1 - a) }); }
  return spec; }
/* Q's rounds. Each starts at its own lens (before the kick) and they fan out sideways, widest about 40 percent of the way, then close in on the point the shot lands.
   All of them are exactly as far along as the real shot, so they arrive together on its land event */
const svPendQ = [], svQs = new Map();
const svFan = k => k * Math.pow(1 - k, 1.5) / .18590; // 0 at both ends, 1 at 40 percent
function svQ(s, q, al) { const X = Vfx.SV, id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by; let o = svQs.get(id);
  if (!o) { const i = svPendQ.findIndex(p => p.by === byId && NOW - p.t < .4), p = i >= 0 ? svPendQ.splice(i, 1)[0] : null, sp = p ? p.spawn : { x: s.x, y: s.y };
    o = { L: p && p.L.length ? p.L : [[sp.x, sp.y, 112]], C: p ? p.C : [sp.x, sp.y, 112], n: p ? p.n : 0, sp, by: byId, k: 0 }; svQs.set(id, o); svLog('qslug', o.L.length); }
  const t = unitOf(s.f); if (!t) return; const [tx, ty] = POS ? POS(t) : [t.x, t.y], C = o.C, gx = tx - C[0], gy = ty - C[1], gd = Math.hypot(gx, gy) || 1, rr = (t.r || 30) * .5;
  let qx = q.x, qy = q.y; const rd = Math.hypot(tx - qx, ty - qy); if (!s.buf && al > 0 && s.v && rd > 1e-6) { const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr)); qx += (tx - qx) / rd * m; qy += (ty - qy) / rd * m; }
  const T = [tx - gx / gd * rr, ty - gy / gd * rr, chest(t) * X.aim], trav = Math.hypot(qx - o.sp.x, qy - o.sp.y), rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr), k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
  o.k = Math.max(o.k, k); const D = Math.hypot(T[0] - C[0], T[1] - C[1], T[2] - C[2]), n = o.L.length, W = Math.min(X.qFan * D, X.qFanMax) * (n > 1 ? 1 : X.qFanOne), side = [-gy / gd, gx / gd, 0];
  /* order the rounds by where their lens sits across the shot, so their paths never cross */
  if (!o.ord) o.ord = o.L.map((L, j) => [(L[0] - C[0]) * side[0] + (L[1] - C[1]) * side[1], j]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const at = (L, sj, kk) => { const f = svFan(kk) * W / 2, lift = f * X.qLift * (1 - sj * sj); return [L[0] + (T[0] - L[0]) * kk + side[0] * sj * f, L[1] + (T[1] - L[1]) * kk + side[1] * sj * f, L[2] + (T[2] - L[2]) * kk + lift]; };
  const heads = [], br = X.qBright / (1 + X.qDim * Math.max(0, n - 1)); let cx = 0, cy = 0;
  o.ord.forEach((j, rank) => { const L = o.L[j], sj = n > 1 ? -1 + 2 * rank / (n - 1) : (n === 1 && o.n ? .6 : 0), H = at(L, sj, o.k), B = at(L, sj, Math.max(0, o.k - .02)), Hn = at(L, sj, Math.min(1, o.k + .02));
    const d = v3n(Hn[0] - B[0], Hn[1] - B[1], Hn[2] - B[2]) || v3n(T[0] - L[0], T[1] - L[1], T[2] - L[2]) || [1, 0, 0], tr = o.k * Math.hypot(T[0] - L[0], T[1] - L[1], T[2] - L[2]);
    heads.push({ H, d, tr }); cx += H[0] / n; cy += H[1] / n;
    VX.servo('slug', { x: H[0], y: H[1], z: H[2], dx: d[0], dy: d[1], dz: d[2], trav: tr, half: o.n ? X.qHalf : X.qHalf * .85, core: X.qCore, tail: X.qTail, bright: o.n ? br : X.qZero, glow: o.n >= 4 ? X.qGlow : 1 }); });
  o.heads = heads; o.T = T; o.d = v3n(T[0] - C[0], T[1] - C[1], T[2] - C[2]) || [1, 0, 0]; o.q = { x: q.x, y: q.y }; o.seen = NOW; svLights.push({ x: cx, y: cy, r: 50 + 6 * n, a: .07 + .01 * n }); }
function svEndQ(u, e, hit) { svLog(hit ? 'qland' : 'qlost'); const X = Vfx.SV; let best = null, bd = 1e9; for (const [id, o] of svQs) if (o.by === u.id && o.q && !o.fade) { const d = Math.hypot(o.q.x - e.x, o.q.y - e.y); if (d < bd) { bd = d; best = [id, o]; } }
  if (!hit) { if (best) best[1].fade = NOW; return; }
  const t = unitOf(e.t), o = best && best[1], n = o ? o.n : (e.used || 0); if (best) svQs.delete(best[0]);
  const [tx, ty] = t ? (POS ? POS(t) : [t.x, t.y]) : [e.x, e.y], rr = ((t && t.r) || 30) * .5, from = o ? o.C : [u.x, u.y, 112];
  const hz = v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0], P = [tx - hz[0] * rr, ty - hz[1] * rr, (t && t.kind ? chest(t) : 110) * X.aim], d = (o && o.d) || v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || hz;
  const sc = 1 + X.qHitPer * n; svLog('qimpact', n); svHits.push({ P, d, t: NOW, sc, T: n ? X.qHitTime : X.hitTime, sh: svFrags(n ? Math.min(X.qFragMax, X.fragMin + 1 + Math.ceil(n * .6)) : 0, sc), q: n }); }
/* the slug: straight from its own lens to where the shot will land on the target, as far along as the real shot is. It never goes backwards and is never moved by the arm afterwards.
   Between the game's steps it is moved on by the share of a step already gone (al), so it glides at any frame rate. A shot from the server (s.buf) is already placed smoothly */
const TICK = 1 / 60; /* the game step, as in engine.js */
const v3n = (x, y, z) => { const l = Math.hypot(x, y, z); return l > 1e-6 ? [x / l, y / l, z / l] : null; };
function svSlug(s, q, al) { const id = s.id != null ? s.id : s, by = unitOf(s.by), byId = by ? by.id : s.by; let o = svSlugs.get(id);
  if (!o) { const i = svPend.findIndex(p => p.by === byId && NOW - p.t < .4), p = i >= 0 ? svPend.splice(i, 1)[0] : null, sp = p ? p.spawn : { x: s.x, y: s.y };
    o = { O: p && p.f ? [p.f.x, p.f.y, p.f.z] : [sp.x, sp.y, 112], sp, by: byId }; svSlugs.set(id, o); svLog('slug'); }
  const t = unitOf(s.f); if (!t) return; const [tx, ty] = POS ? POS(t) : [t.x, t.y], O = o.O, gx = tx - O[0], gy = ty - O[1], gd = Math.hypot(gx, gy) || 1, rr = (t.r || 30) * .5;
  let qx = q.x, qy = q.y; const rd = Math.hypot(tx - qx, ty - qy); if (!s.buf && al > 0 && s.v && rd > 1e-6) { const m = Math.min(s.v * TICK * al, Math.max(0, rd - rr)); qx += (tx - qx) / rd * m; qy += (ty - qy) / rd * m; }
  const T = [tx - gx / gd * rr, ty - gy / gd * rr, chest(t) * Vfx.SV.aim], trav = Math.hypot(qx - o.sp.x, qy - o.sp.y), rem = Math.max(0, Math.hypot(tx - qx, ty - qy) - rr), k = trav + rem > 1e-6 ? trav / (trav + rem) : 1;
  o.k = Math.max(o.k || 0, k); const H = [O[0] + (T[0] - O[0]) * o.k, O[1] + (T[1] - O[1]) * o.k, O[2] + (T[2] - O[2]) * o.k];
  /* the way it points: the straight line it is on right now, in 3D (down or up to the chest it aims at). If the target moved, that line turned with it */
  o.d = v3n(T[0] - O[0], T[1] - O[1], T[2] - O[2]) || o.d || [by ? by.fx : 1, by ? by.fy : 0, 0];
  o.head = H; o.T = T; o.q = { x: q.x, y: q.y }; o.seen = NOW; o.trav = Math.hypot(H[0] - O[0], H[1] - O[1], H[2] - O[2]);
  VX.servo('slug', { x: H[0], y: H[1], z: H[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav }); svLights.push({ x: H[0], y: H[1], r: 46, a: .08 }); }
/* it landed (servoland) or was lost (servolost). The impact is where the shot really meets the target now: its near side at the chest, along the slug's line */
function svEnd(u, e, hit) { svLog(hit ? 'land' : 'lost'); let best = null, bd = 1e9; for (const [id, o] of svSlugs) if (o.by === u.id && o.q && !o.fade) { const d = Math.hypot(o.q.x - e.x, o.q.y - e.y); if (d < bd) { bd = d; best = [id, o]; } }
  if (!hit) { if (best) best[1].fade = NOW; return; }
  const t = unitOf(e.t), o = best && best[1]; if (best) svSlugs.delete(best[0]);
  const [tx, ty] = t ? (POS ? POS(t) : [t.x, t.y]) : [e.x, e.y], rr = ((t && t.r) || 30) * .5, from = o ? o.O : [u.x, u.y, 112];
  let d = o && o.d; const hz = d ? d.slice() : v3n(tx - from[0], ty - from[1], 0) || [u.fx || 1, u.fy || 0, 0], f = Math.hypot(hz[0], hz[1]) || 1, hx = hz[0] / f, hy = hz[1] / f;
  const P = [tx - hx * rr, ty - hy * rr, (t && t.kind ? chest(t) : 110) * Vfx.SV.aim]; if (!d) d = v3n(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || [hx, hy, 0];
  svLog('impact'); svHits.push({ P, d, t: NOW, sh: svFrags() }); }
/* the fragments of one impact: 3 to 5, thrown mostly sideways and back toward Servo, each its own size and speed */
function svFrags(want = 0, sc = 1) { const X = Vfx.SV, n = want || X.fragMin + Math.floor(Math.random() * (X.fragMax - X.fragMin + 1)), side = Math.random() < .5 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) { const s = (i % 2 ? -1 : 1) * side, a = s * (X.fragAngle[0] + Math.random() * (X.fragAngle[1] - X.fragAngle[0])) * RAD, big = i === 0 ? 1 : .65 + Math.random() * .35;
    out.push({ a, v: X.fragSpeed * (.7 + Math.random() * .6) * (1.15 - .3 * big) * Math.sqrt(sc), up: (Math.random() - .3) * 260, len: X.fragLen * big * sc, wide: X.fragWide * big * Math.sqrt(sc), at: X.fragStart + Math.random() * .012 }); } return out; }
/* every picture after the shots: impacts, fragments, slugs fading out, and nothing left behind */
function svAfter() { const X = Vfx.SV; svWAfter();
  for (const [id, o] of svSlugs) { if (o.seen === NOW) continue; if (o.fade != null && o.head) { const k = (NOW - o.fade) / .08; if (k < 1) { VX.servo('slug', { x: o.head[0], y: o.head[1], z: o.head[2], dx: o.d[0], dy: o.d[1], dz: o.d[2], trav: o.trav * (1 - k), k }); continue; } } if (o.seen == null || NOW - o.seen > .15 || o.fade != null) svSlugs.delete(id); }
  for (let i = svPend.length - 1; i >= 0; i--) if (NOW - svPend[i].t > .4) svPend.splice(i, 1);
  for (const [id, o] of svQs) { if (o.seen === NOW) continue; if (o.fade != null && o.heads) { const k = (NOW - o.fade) / .08; if (k < 1) { for (const h of o.heads) VX.servo('slug', { x: h.H[0], y: h.H[1], z: h.H[2], dx: h.d[0], dy: h.d[1], dz: h.d[2], trav: h.tr * (1 - k), k, half: X.qHalf, core: X.qCore, tail: X.qTail, glow: o.n >= 4 ? X.qGlow : 1 }); continue; } } if (o.seen == null || NOW - o.seen > .15 || o.fade != null) svQs.delete(id); }
  for (let i = svPendQ.length - 1; i >= 0; i--) if (NOW - svPendQ[i].t > .4) svPendQ.splice(i, 1);
  for (let i = svHits.length - 1; i >= 0; i--) { const h = svHits[i], HT = h.T || X.hitTime, a = NOW - h.t, d = h.d, at = a * X.hitTime / HT; if (a > HT) { svHits.splice(i, 1); continue; }
    VX.servo('hit', { x: h.P[0], y: h.P[1], z: h.P[2], dx: d[0], dy: d[1], dz: d[2], k: a / HT, seed: h.sh.length, scale: h.sc || 1 }); svLights.push({ x: h.P[0], y: h.P[1], r: 90 * (1 + .45 * ((h.sc || 1) - 1)), a: (.2 + .04 * (h.q || 0)) * Math.max(0, 1 - at / .09) });
    const hl = Math.hypot(d[0], d[1]) || 1, bx = -d[0] / hl, by = -d[1] / hl; /* back toward Servo, flat */
    for (const q of h.sh) { const t = at - q.at; if (t < 0) continue; const c = Math.cos(q.a), sn = Math.sin(q.a), vx = (bx * c - by * sn) * q.v, vy = (bx * sn + by * c) * q.v, go = (1 - Math.exp(-X.fragDrag * t)) / X.fragDrag, sh = 1 - Math.min(1, Math.max(0, (at - X.fragShrink) / (X.hitTime - X.fragShrink)));
      if (sh > 0) VX.servo('shard', { x: h.P[0] + vx * go, y: h.P[1] + vy * go, z: h.P[2] + q.up * go, dx: vx, dy: vy, dz: q.up * .3, k: 1 - sh, len: q.len * (.55 + .45 * sh), wide: q.wide * sh ** .5 }); } } }
/* the light they throw on the street, drawn with the ground marks (game.js) so people stand in front of it */
function svPools(p) { for (const l of svLights) for (const [f, a] of [[1, .3], [.62, .35], [.32, .4]]) { p.circ(l.x, l.y, l.r * f, 20); p.fill(l.c || '#55f5ff', l.a * a); } }
function svBolt(s, q) { const by = unitOf(s.by), st = by && ST.get(by.id), f = st && st.sa && st.sa.fired, id = s.id != null ? s.id : s; let o = svShots.get(id);
  if (!o) { o = { t: NOW, d: f && NOW - f.t < .2 ? [f.x - s.x, f.y - s.y, f.z - 96] : null, x: s.x, y: s.y }; svShots.set(id, o); if (svShots.size > 64) for (const [k, v] of svShots) if (NOW - v.t > 2) svShots.delete(k); }
  if (!o.d) return 96; const k = Math.max(0, 1 - Math.hypot(s.x - o.x, s.y - o.y) / 140); q.x += o.d[0] * k; q.y += o.d[1] * k; return 96 + o.d[2] * k; }
const SHAPES = { wolf: beast('#7b86a8', '#4d5470'), pup: beast('#98a2c0', '#666e8c', { horn: 12 }), ember: brute('#a4483a', '#5c2b2c', '#ffb25e'), flow: brute('#4a6fb0', '#2c3c68', '#8fe4ff'),
  stone: { ink: { width: 2.4, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 8, 50] }, colors: { a: '#8d8a96', b: '#6c6a78', g: '#ffe27a' }, parts: [{ bone: 'root', s: 'ball', at: [0, 0, 28], r: [38, 34, 30], n: 6, rings: 4, c: 'a', jit: 6 }, { bone: 'root', s: 'ball', at: [36, 8, 18], r: 14, n: 5, rings: 3, c: 'b', jit: 3, mirror: true }, { bone: 'head', s: 'ball', at: [0, 0, 8], r: [22, 20, 18], n: 6, rings: 3, c: 'b', jit: 3 }, { bone: 'head', s: 'box', at: [8, 18, 10], size: [7, 4, 5], c: 'g', mirror: true }] },
  dragon: { ink: { width: 2.8, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 104, 128], wingR: ['root', 34, 10, 116], wingL: ['root', -34, 10, 116] }, colors: { a: '#3f8f80', b: '#e8c98a', c: '#2a5f60', g: '#ffe27a' }, parts: [{ bone: 'root', s: 'ball', at: [0, 0, 86], r: [52, 78, 46], n: 8, rings: 5, c: 'a', jit: 3 }, { bone: 'root', s: 'ball', at: [0, 10, 66], r: [38, 62, 34], n: 7, rings: 4, c: 'b' }, { bone: 'root', s: 'cyl', at: [0, 78, 112], rot: [-52, 0, 0], r: 27, r2: 19, h: 80, n: 7, c: 'a' }, { bone: 'root', s: 'cyl', at: [0, -108, 78], rot: [100, 0, 0], r: 28, r2: 3, h: 120, n: 6, c: 'a' }, { bone: 'root', s: 'box', at: [40, 30, 24], size: [28, 34, 50], taper: [1.2, 1.1], c: 'c', mirror: true }, { bone: 'root', s: 'box', at: [38, -44, 24], size: [30, 36, 50], taper: [1.2, 1.1], c: 'c', mirror: true },
    { bone: 'wingR', s: 'box', at: [86, -14, 14], size: [170, 92, 6], taper: [.6, .5], c: 'c', mirror: true }, { bone: 'head', s: 'box', at: [0, 18, 10], size: [48, 62, 36], taper: [.7, .8], c: 'a' }, { bone: 'head', s: 'box', at: [0, 56, 2], size: [32, 32, 18], c: 'b' }, { bone: 'head', s: 'cyl', at: [17, -18, 38], rot: [35, 0, 0], r: 8, r2: 0, h: 46, n: 5, c: 'b', mirror: true }, { bone: 'head', s: 'box', at: [19, 38, 18], size: [7, 10, 8], c: 'g', mirror: true }] },
  baron: { ink: { width: 2.8, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], mid: ['root', 0, 0, 120], head: ['mid', 0, 26, 120] }, colors: { a: '#6d4a86', b: '#b89ac8', c: '#3c2a52', g: '#ff8a7a' }, parts: [{ bone: 'root', s: 'loft', n: 9, loft: [[-10, 112, 104], [40, 88, 80], [125, 66, 60]], c: 'a' }, { bone: 'mid', s: 'loft', n: 9, loft: [[-6, 67, 60], [60, 58, 52, 8], [122, 48, 42, 22]], c: 'a' }, { bone: 'root', s: 'ball', at: [0, 56, 60], r: [52, 34, 62], n: 7, rings: 4, c: 'b' }, { bone: 'mid', s: 'ball', at: [0, 42, 46], r: [36, 22, 56], n: 7, rings: 4, c: 'b' }, { bone: 'root', s: 'cyl', at: [86, 40, 60], rot: [-20, 50, 0], r: 18, r2: 2, h: 130, n: 5, c: 'c', mirror: true },
    { bone: 'head', s: 'box', at: [0, 22, 24], size: [100, 92, 62], taper: [.7, .8], c: 'a' }, { bone: 'head', s: 'box', at: [0, 62, 4], size: [78, 46, 26], c: 'b' }, { bone: 'head', s: 'cyl', at: [42, -8, 72], rot: [20, 30, 0], r: 14, r2: 0, h: 72, n: 5, c: 'c', mirror: true }, { bone: 'head', s: 'box', at: [28, 66, 34], size: [16, 6, 10], c: 'g', mirror: true }] },
  dummy: { ink: { width: 2.4, color: '#1c1424' }, bones: { root: [null, 0, 0, 0], head: ['root', 0, 0, 132] }, colors: { s: '#d8b877', w: '#7a5a42', c: '#c9483c' }, parts: [{ bone: 'root', s: 'box', at: [0, 0, 5], size: [78, 78, 10], c: 'w' }, { bone: 'root', s: 'cyl', at: [0, 0, 44], r: 8, h: 80, n: 6, c: 'w' }, { bone: 'root', s: 'loft', n: 8, at: [0, 0, 92], loft: [[-34, 24, 20], [0, 30, 25], [34, 25, 21]], c: 's' }, { bone: 'root', s: 'box', at: [0, 0, 112], size: [128, 13, 13], c: 'w' }, { bone: 'root', s: 'loft', n: 8, at: [0, 0, 90], loft: [[-5, 31, 26], [5, 31, 26]], c: 'c' }, { bone: 'head', s: 'ball', at: [0, 0, 18], r: 22, n: 7, rings: 5, c: 's' }, { bone: 'head', s: 'loft', n: 8, at: [0, 0, 16], loft: [[-4, 23, 23], [4, 23, 23]], c: 'c' }] },
  fist: { ink: { width: 2, color: '#1c1424' }, bones: { root: [null, 0, 0, 0] }, colors: { a: '#0a74ff', w: '#fde3c0' }, parts: [{ s: 'ball', at: [0, 6, 0], r: [15, 18, 14], n: 7, rings: 4, c: 'a' }, { s: 'box', at: [-12, 2, 6], size: [9, 18, 10], c: 'a' }, { s: 'box', at: [0, -15, 0], size: [20, 12, 20], c: 'w' }] },
  coin: { ink: { width: 2, color: '#1c1424' }, bones: { root: [null, 0, 0, 0] }, colors: { g: '#ffd60a', d: '#d39a12' }, parts: [{ s: 'cyl', rot: [90, 0, 0], r: 28, h: 8, n: 12, c: 'g' }, { s: 'cyl', rot: [90, 0, 0], r: 18, h: 11, n: 8, c: 'd' }] },
  rubble: { bones: { root: [null, 0, 0, 0] }, colors: { a: '#7c819a', b: '#5f647e' }, parts: [{ s: 'cyl', at: [0, 0, 10], r: 74, r2: 66, h: 22, n: 8, c: 'b' }, { s: 'box', at: [-26, 10, 34], rot: [10, 18, 20], size: [42, 40, 40], c: 'a' }, { s: 'box', at: [30, -18, 28], rot: [-14, 8, 50], size: [34, 30, 28], c: 'a' }, { s: 'box', at: [16, 30, 24], rot: [4, -20, 10], size: [24, 26, 22], c: 'b' }] } };

/* light: bolts, stars and crystals, a few flat triangles each */
const glow = (pts, faces, o) => { const g = Geo(); for (const [a, b, c, col] of faces) g.tri(pts[a], pts[b], pts[c], [0, 0], [0, 0], [0, 0], hex(col), -2); return R.mesh([{ v: g.v, tex: TX.white, glow: true, ...o }]); };
const boltOf = (w1, w2, a, b) => glow([[0, 46, 0], [7, 20, 0], [0, 20, 7], [-7, 20, 0], [0, 20, -7], [0, -110, 0]], [[0, 1, 2, w1], [0, 2, 3, w1], [0, 3, 4, w2], [0, 4, 1, w2], [5, 2, 1, a], [5, 3, 2, b], [5, 4, 3, a], [5, 1, 4, b]]);
const starOf = (c1, c2) => { const p = [], f = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 4 : 20; p.push([Math.cos(a) * r, Math.sin(a) * r * .56, Math.sin(a) * r * .83]); } p.push([0, 0, 0]); for (let i = 0; i < 8; i++) f.push([8, i, (i + 1) % 8, i % 2 ? c2 : c1]); return glow(p, f); };
const gemOf = (c1, c2, c3) => { const p = [[0, 0, 64], [0, 0, -64]], f = []; for (let i = 0; i < 6; i++) p.push([Math.cos(i * 1.0472) * 34, Math.sin(i * 1.0472) * 34, 0]); for (let i = 0; i < 6; i++) { const a = 2 + i, b = 2 + (i + 1) % 6; f.push([0, a, b, i % 2 ? c1 : c2], [1, b, a, i % 2 ? c2 : c3]); } return glow(p, f); };
const bowOf = (c1, c2) => { const p = [], f = [], n = 10; for (let i = 0; i <= n; i++) { const a = (i / n - .5) * 2, x = a * 160, y = -a * a * 120; p.push([x, y + 40, 0], [x * .92, y - 34 * (1 - a * a), 0], [x * .96, y, 34 * (1 - a * a)]); } for (let i = 0; i < n; i++) { const k = i * 3, m = k + 3; f.push([k, m, k + 2, c1], [m, m + 2, k + 2, c1], [k + 2, m + 2, k + 1, c2], [m + 2, m + 1, k + 1, c2], [k + 2, m, k, c1], [k + 2, m + 2, m, c1]); } return glow(p, f); };
const LIGHT = [['#ffffff', '#eafaff', '#9be8ff', '#7fd8f7'], ['#ffffff', '#fff0ec', '#ffb09a', '#ff7f6a']], BOLT = LIGHT.map(c => boltOf(...c)), STAR = LIGHT.map(c => starOf(c[0], c[2])), ORB = LIGHT.map(c => gemOf(c[0], c[2], c[3])), BOW = LIGHT.map(c => bowOf(c[0], c[2])), GEM = [gemOf('#8fb4ff', '#c4d8ff', '#5b82e0'), gemOf('#ff8a7a', '#ffc4b8', '#d8574a')];
/* effects drawn by shaders on their own glowing layer (vfx.js): Eon's Q for now. What is not there gets sparks and ribbons from juice.js */
const VX = Vfx.create(R.renderer), FX = Juice.create(R, PITCH), kills = []; // sparks, trails and how hits land, from juice.js. kills: your last hits since game.js looked
let sparks = []; function pop(x, y, z, n = 5, size = .8, speed = 260, team = 0) { sparks.push({ x, y, z, vx: 0, vy: 0, vz: 0, s: size * 2.2, t: 0, life: .13, team }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), v = speed * (.5 + Math.random() * .7); sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (Math.random() - .2) * v, s: size * (.4 + Math.random() * .6), t: 0, life: .22 + Math.random() * .2, team }); } if (sparks.length > 140) sparks.splice(0, sparks.length - 140); }

/* ---------- fire, oil, dust and smoke. A few chunky shapes, moved about every picture ---------- */
const flameOf = () => { const g = Geo(), W = ['#ffe27a', '#ffc23a'], M = ['#ff9d2e', '#ff8420'], H = ['#ff6a1f', '#f0481c'], T = (a, b, c, k) => g.tri(a, b, c, [0, 0], [0, 0], [0, 0], hex(k), -2); for (const [x, y, r, h] of [[0, 0, 17, 88], [17, 9, 11, 54], [-14, 12, 10, 44]]) { const n = 5, ring = (q, z, w) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + w; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; }), a = ring(r * .8, 0, 0), b = ring(r, h * .26, .4), c = ring(r * .6, h * .6, .8), tip = [x + r * .35, y, h]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = i % 2; T(a[i], a[j], b[i], W[k]); T(a[j], b[j], b[i], W[k]); T(b[i], b[j], c[i], M[k]); T(b[j], c[j], c[i], M[k]); T(c[i], c[j], tip, H[k]); } } return R.mesh([{ v: g.v, tex: TX.white, glow: true }]); };
const lumpOf = (c1, c2, glows) => { const g = Geo(), n = 6, P = [[0, 0, 11]], F = []; for (const [z, r, w] of [[5, 9.5, 0], [-5, 9, .5]]) for (let i = 0; i < n; i++) { const a = (i + w) / n * 6.2832; P.push([Math.cos(a) * r, Math.sin(a) * r, z]); } P.push([0, 0, -10]); for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n, c = 7 + i, d = 7 + (i + 1) % n; F.push([0, a, b, c1], [a, c, b, c1], [b, c, d, c2], [13, d, c, c2]); } for (const [a, b, c, k] of F) g.tri(P[a], P[b], P[c], [0, 0], [0, 0], [0, 0], hex(k), -2); return R.mesh([{ v: g.v, tex: TX.white, glow: glows }]); };
const FLAME = flameOf(), SMOKE = lumpOf('#d9d6d2', '#b9b5b4'), DUST = lumpOf('#cdb491', '#a98d6c'), DROP = lumpOf('#2b2436', '#15101c'), ASH = starOf('#ffd27a', '#ff6a1f'), rnd = (i, k = 0) => { const h = Math.sin(i * 91.7 + k * 47.3 + 3) * 43758.5; return h - Math.floor(h); };
SMOKE.soft = ASH.soft = true; // the ink line does not go around these
asset('jerrycan'); asset('cigarette');
let puffs = []; const puff = (m, x, y, z, o) => { puffs.push({ m, x, y, z, vx: 0, vy: 0, vz: 30, a: .3, b: .8, life: 1, t: 0, ...o }); if (puffs.length > 240) puffs.shift(); };
/* ---------- water: Snorkel's shots, splashes and wet feet ---------- */
const WATER = lumpOf('#8fd6fa', '#2f95dc', true), FOAM = lumpOf('#ffffff', '#b5e4fb', true), JET = boltOf('#ffffff', '#dff5ff', '#7accf4', '#3f9fe0'), WET = [WATER, FOAM]; WATER.soft = FOAM.soft = true;
function splash(x, y, n = 10, z = 80) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + Math.random(), v = 60 + Math.random() * 150 + n * 3; puff(WET[i % 3 ? 0 : 1], x, y, z, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 120 + Math.random() * 190, g: 900, a: .5 + Math.random() * .7, b: .25, life: .42 + Math.random() * .2 }); } }
/* a burst in a wedge, deg to each side. The drops are fast and slow, so it fills up evenly */
function spray(x, y, dx, dy, r, deg, n = 34, out = 40) { const a0 = Math.atan2(dy, dx); for (let i = 0; i < n; i++) { const a = a0 + (((i * .618 + .1) % 1) * 2 - 1) * deg * RAD * .94, life = .24 + rnd(i, 21) * .2, v = r * (.2 + .76 * Math.sqrt((i + .5) / n)) / life; puff(WET[i % 4 ? 0 : 1], x + dx * out, y + dy * out, 78 + out * .25, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 60 + rnd(i, 23) * 190, g: 760, a: .8, b: 1.5 + rnd(i, 24) * 1.3, life }); } }
/* wherever somebody wet walks: prints on the street and drops off the body */
let prints = []; function drip(u, x, y, dt, z) { const s = state(u); if ((s.dripT = (s.dripT || 0) - dt) <= 0) { s.dripT = .12; const a = Math.random() * 6.283; puff(WATER, x + Math.cos(a) * 26, y + Math.sin(a) * 26, z + 60 + Math.random() * 70, { vz: -20, g: 500, a: .42, b: .3, life: .42 }); } const q = s.print; if (!q || Math.hypot(q.x - x, q.y - y) > 58) { s.foot = -(s.foot || 1); s.print = { x, y }; prints.push({ x: x - u.fy * 16 * s.foot, y: y + u.fx * 16 * s.foot, t: 0 }); if (prints.length > 120) prints.shift(); } }
function wetFeet(dt) { for (const q of prints) { q.t += dt; pen.alpha = clamp(1 - q.t / 1.8, 0, 1) * .8; pen.circ(q.x, q.y, 14, 10); pen.fill('#7accf4'); } pen.alpha = 1; prints = prints.filter(q => q.t < 1.8); }
const fire = (items, x, y, size, i, T, z = 0) => { if (size > .03) items.push({ model: FLAME, x, y, z, face: i * 2.4 + Math.sin(T * 3 + i) * .5, scale: size * (.82 + .2 * Math.sin(T * 17 + i * 2.4) + .12 * Math.sin(T * 29 + i * 5)), pick: false }); };
/* n spots spread evenly over a circle */
const spread = (n, r, f) => { for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n) * r, a = i * 2.39996; f(Math.cos(a) * q, Math.sin(a) * q, i); } };
/* Smokey's R: where he faces. The first turn whips around to throw the oil and slows down, the second follows the fire */
const turnOf = z => { const T1 = z.half, T2 = z.fy, e = z.t; return { T1, T2, e, a: z.fx + 6.2832 * (1 - (1 - Math.min(1, e / T1)) ** 1.7 + clamp((e - T1) / T2, 0, 1)) }; };
/* the drops of that splash: which way, how far out they land (0 to 1) and how long they fly. Most land just ahead of the oil, every second one goes high and lands late */
const DROPS = 44, dropOf = (z, i) => { const high = i % 2 === 0, d = high ? .35 + rnd(i, 11) * .5 : .62 + rnd(i, 11) * .34; return { a: (i + rnd(i, 10) * .9) / DROPS * 6.2832, d, high, size: 1.3 + rnd(i, 12) * 1.9, life: high ? .32 + rnd(i, 13) * .22 : .03 + d * .13 }; };
function zone(z, T, items) { const left = z.d - z.t;
  if (z.k === 'can') { const m = asset('jerrycan'), k = clamp(z.t / z.d, 0, 1); if (m) items.push({ model: m, x: z.fx + (z.x - z.fx) * k, y: z.fy + (z.y - z.fy) * k, z: 130 * (1 - k) + Math.sin(k * Math.PI) * 190, face: faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 9, scale: 135, ink: INK, pick: false }); }
  else if (z.k === 'oil') { const m = asset('jerrycan'); if (m) items.push({ model: m, x: z.x, y: z.y, z: 12, face: z.x * .01, roll: 1.5708, scale: 135 * clamp(left * 4, .01, 1), ink: INK, pick: false }); }
  else if (z.k === 'ember') spread(5, z.r * .6, (x, y, i) => fire(items, z.x + x, z.y + y, .62 * Math.sin(clamp(z.t / z.d, 0, 1) * Math.PI), i, T));
  else if (z.k === 'dust') { /* first his boots strike sparks, then the dust comes up */
    for (let i = 0; i < 16; i++) { const t0 = i / 16 * .13, k = (z.t - t0) / (.16 + rnd(i, 5) * .16); if (k <= 0 || k >= 1) continue; const a = (rnd(i, 6) - .5) * 1.7, c = -Math.cos(a), s = -Math.sin(a), far = 60 + t0 * 900, v = (90 + rnd(i, 7) * 150) * (1 - (1 - k) ** 2); items.push({ model: ASH, x: z.x + z.fx * far + (z.fx * c - z.fy * s) * v, y: z.y + z.fy * far + (z.fy * c + z.fx * s) * v, z: 8 + Math.sin(k * Math.PI) * (22 + rnd(i, 8) * 40), face: i + k * 9, scale: (.3 + rnd(i, 9) * .35) * (1 - k * k) + .01, pick: false }); }
    for (let i = 0; i < 24; i++) { const t0 = .1 + rnd(i, 4) * .35, k = (z.t - t0) / (z.d - t0); if (k <= 0 || k >= 1) continue; const a = (rnd(i) - .5) * 2.3, far = (1 - (1 - k) ** 3) * z.r * (.45 + rnd(i, 1) * .75) - 30, c = -Math.cos(a), s = -Math.sin(a), dx = z.fx * c - z.fy * s, dy = z.fy * c + z.fx * s; items.push({ model: DUST, x: z.x + z.fx * 60 + dx * far, y: z.y + z.fy * 60 + dy * far, z: 12 + rnd(i, 2) * 46 * k + 10 * k, face: i + k * 2, scale: (1.5 + rnd(i, 3) * 2) * Math.min(1, k * 7) * Math.min(1, (1 - k) * 2.6) + .01, pick: false }); } }
  else if (z.k === 'spill') { if (z.t < .6) for (let i = 0; i < DROPS; i++) { const q = dropOf(z, i), k = z.t / q.life; if (k >= 1) continue; const r = 45 + k * (q.d * z.r - 45); // the oil and the fire themselves are flat, in ground()
    items.push({ model: DROP, x: z.x + Math.cos(q.a) * r, y: z.y + Math.sin(q.a) * r, z: 60 * (1 - k) + Math.sin(k * Math.PI) * (q.high ? 150 : 45) + 6, face: i + k * 5, scale: q.size * (1 - k * .35), pick: false }); } } }
/* what lies on the street. Returns true when it drew this one */
const blot = (z, r, w = .05) => Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.2832, q = r * (1 - w + w * Math.sin(a * 3 + z.x) + w * .7 * Math.sin(a * 7 + z.y)); return [z.x + Math.cos(a) * q, z.y + Math.sin(a) * q]; });
function ground(z, col, T) { const left = z.d - z.t, fade = clamp(left * 3, 0, 1), k = clamp(z.t / z.d, 0, 1), edge = (dash = [7, 5]) => { pen.circ(z.x, z.y, z.r, 52); pen.st(col, 2.5, dash); }, oil = (r, a) => { pen.poly(blot(z, r)); pen.fill('#120d1a', .86 * a); pen.circ(z.x - r * .28, z.y + r * .3, r * .34, 20); pen.fill('#5a4c7c', .34 * a); pen.circ(z.x + r * .36, z.y - r * .22, r * .18, 16); pen.fill('#3f6f86', .3 * a); };
  if (z.k === 'servofield') return svField(z);
  switch (z.k) { case 'toot': /* her whistle: rings of sound that run out to the edge, one after the other */ pen.circ(z.x, z.y, z.r, 60); pen.fill('#ffe14d', .2 * (1 - k)); pen.st(col, 2.5, [7, 5]); for (let i = 0; i < 4; i++) { const q = clamp((z.t - i * .07) / .3, 0, 1); if (q <= 0 || q >= 1) continue; pen.circ(z.x, z.y, z.r * (1 - (1 - q) ** 2), 60); pen.st(i % 2 ? '#ffffff' : '#ffd21f', 10 * (1 - q) + 3); } return true;
    case 'can': edge(); return true; case 'oil': oil(z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), fade); edge(); return true;
    case 'flame': oil(z.r, fade); pen.poly(blot(z, z.r)); pen.fill('#ff7420', (.56 + .07 * Math.sin(T * 13)) * fade); pen.circ(z.x, z.y, z.r * .55, 30); pen.fill('#ffb03a', .3 * fade); edge(null); return true;
    case 'ember': pen.circ(z.x, z.y, z.r * Math.min(1, z.t * 12), 30); pen.fill('#ff9d3c', .5 * (1 - k)); pen.st(col, 3); return true;
    case 'dust': if (z.t > .1) { pen.poly(blot(z, z.r * Math.min(1, (z.t - .1) * 6), .08)); pen.fill('#c2a67f', .32 * fade); } edge(); return true;
    case 'spill': { const n = Cast.flood(z), N = n < 1 ? 168 : 108, at = (a, r) => [z.x + Math.cos(a) * r, z.y + Math.sin(a) * r], rim = a => z.r * (.992 + .008 * Math.sin(a * 5 + z.x));
        /* round fingers of different lengths while the oil flies out, a round pool once it has landed. s is how far behind the front */
        const front = (a, s = 1) => { if (n >= 1) return rim(a) * s; const q = ((a / 6.2832 * 14 + z.x * .01) % 14 + 14) % 14, i = Math.floor(q), u = Math.abs(q - i - .5) / (.3 + .16 * rnd(i, 14)), f = u < 1 ? (1 - u ** 3) * (.25 + 1.1 * rnd(i, 15)) : 0; return rim(a) * s * Math.min(1, n * (1 + (1 - n) * (f - .28))); }, ring = s => Array.from({ length: N }, (_, i) => at(i / N * 6.2832, front(i / N * 6.2832, s)));
        const sheen = (s, lw, a) => { if (a <= 0) return; pen.alpha = a; pen.poly(ring(s)); pen.st('#5a4c7c', lw); pen.alpha = 1; };
        if (n < 1) for (let i = 0; i < DROPS; i++) { const q = dropOf(z, i), r = q.d * z.r; if (z.t < q.life || r < front(q.a)) continue; pen.circ(...at(q.a, r), 8 + q.size * 6, 12); pen.fill('#120d1a', .86); }
        const pts = ring(1); pen.poly([[z.x, z.y], ...pts, pts[0]]); pen.fill('#120d1a', .86 * fade); for (const [x, y, r, c, a] of [[-.28, .3, .34, '#5a4c7c', .34], [.36, -.22, .18, '#3f6f86', .3], [.1, .62, .12, '#5a4c7c', .3], [-.5, -.42, .15, '#5a4c7c', .26]]) { pen.circ(z.x + x * z.r * n, z.y + y * z.r * n, r * z.r * n, 22); pen.fill(c, a * fade); }
        const calm = clamp((z.t - .15) / .5, 0, 1); sheen(.955, 4 + 8 * (1 - n), 1 - calm); sheen(.45 + .4 * calm, 3, .7 * (1 - calm)); sheen(.2 + .45 * calm, 3, .5 * (1 - calm));
        /* the fire goes around with him. Bands by how long a spot has burned, brightest at the front */
        const t = z.t - z.half, W = [0, .05, .12, .2, .31, 99], C = ['#fff0b0', '#ffdb78', '#ffc23a', '#ff9424', '#ff7420'], A = [.92, .86, .8, .7, .56 + .05 * Math.sin(T * 11)];
        if (t > 0) { const far = Array.from({ length: N + 1 }, (_, i) => { const q = i / N, w = .014 * Math.sin(q * 75 - T * 10) + .01 * Math.sin(q * 130 + T * 14); return W.map((s, j) => rim(z.fx + q * 6.2832) * clamp((t - s - (j ? w : 0) - q * z.fy) / Cast.FIRELAG, 0, 1)); });
          for (let i = 0; i < N; i++) { const a = z.fx + i / N * 6.2832, b = a + 6.2832 / N, p = far[i], q = far[i + 1]; for (let j = 0; j < 5; j++) if (p[j] > p[j + 1] || q[j] > q[j + 1]) { pen.poly([at(a, p[j + 1]), at(a, p[j]), at(b, q[j]), at(b, q[j + 1])]); pen.fill(C[j], A[j] * fade); } } }
        edge(t > 0 ? null : undefined); return true; } } return false; }

/* ---------- what each unit is doing, remembered between pictures ---------- */
let ST = new Map(); const state = u => { let s = ST.get(u.id); if (!s) ST.set(u.id, s = { face: faceOf(u.fx || 0, u.fy || 1), clip: 'idle', t: Math.random() * 3, k: 1, from: null, v: 0, x: null, n: 0, up: 0 }); return s; };
let SPIN = new Map(); // who is in the middle of Smokey's R, by the zone it makes
const reset = () => { VX.clear(); ST = new Map(); sparks = []; FX.clear(); puffs = []; prints = []; loots = []; };
/* how high on a body a hit lands, how big its pieces are, and their colours */
const CHEST = { melee: 44, caster: 40, cannon: 56, super: 74, wolf: 44, pup: 34, stone: 34, ember: 84, flow: 84, dragon: 100, baron: 170 }, chest = u => u.kind === 'building' ? 90 : u.kind === 'champ' ? 84 : CHEST[u.type] || 60, HUNK = { cannon: 1.35, super: 1.7, pup: .8, ember: 1.6, flow: 1.6, dragon: 2.4, baron: 3 };
const hues = {}, pieces = u => u.kind === 'minion' ? Juice.TEAMS[u.team ? 1 : 0] : hues[u.type] || (hues[u.type] = ['#ffffff', (SHAPES[u.type] || SHAPES.stone).colors.a, (SHAPES[u.type] || SHAPES.stone).colors.b]);
/* look.fx in champs.js: who has sparks and ribbons from juice.js. The others draw their own */
const styled = key => !!(Cast.LIST[key] && Cast.LIST[key].look || {}).fx;
/* a champion's hit lands. power: 1 a basic attack, 2 an ability. mine: it is yours, so it is drawn at full strength */
function hit(by, t, power, mine, name, c) { const d = Math.hypot(t.x - by.x, t.y - by.y), dx = d > 1 ? (t.x - by.x) / d : by.fx, dy = d > 1 ? (t.y - by.y) / d : by.fy, p = mine ? power : power * .6, r = t.kind === 'building' ? t.r * .9 : t.r * .3; if (!styled(by.key)) ; else if (name === 'eonqhit') VX.flash('land', { x: t.x - dx * r, y: t.y - dy * r, z: chest(t), dx, dy }); else FX.impact([t.x - dx * r, t.y - dy * r, chest(t)], dx, dy, p, Juice.styleOf(by.key, by.team), t.dead); if (by && by.key === 'servo') svLog('flash+flinch', t.id); if (!t.stub) { FX.struck(state(t), dx, dy, t.kind === 'building' ? p * .12 : p * (t.k && t.k.boss || t.pid === 'me' ? .3 : t.kind === 'champ' ? .7 : 1)); if (c) { const h = state(t).hx; h.c = c; h.flash *= .5; } } } // Servo's: a shorter body flash, so his impact owns the moment of contact
/* remember who hurt it last, so a body knows which way to break and whether it was your last hit */
const tag = (by, t, mine) => { if (t.stub) return; const s = state(t), d = Math.hypot(t.x - by.x, t.y - by.y) || 1; s.tag = { mine, at: NOW * 1000, dx: (t.x - by.x) / d, dy: (t.y - by.y) / d, c: Juice.styleOf(by.key, by.team) }; };
function slain(t, by) { const d = by ? Math.hypot(t.x - by.x, t.y - by.y) || 1 : 1, c = Juice.styleOf(by && by.key, by ? by.team : 1 - t.team); FX.shatter([t.x, t.y, 84], by ? (t.x - by.x) / d : 0, by ? (t.y - by.y) / d : 0, 1.5, Juice.TEAMS[t.team ? 1 : 0], true, c); FX.ring([t.x, t.y, 14], 30, 190, 16, .32, c, true); }
/* a body: white for a blink, then it breaks. Returns false once there is nothing left to draw */
function falling(u, s, x, y, dt) { if (!s.down) s.down = { t: 0, fresh: s.x != null }; const k = s.down, g = s.tag && NOW * 1000 - s.tag.at < 700 ? s.tag : null; if (g && g.mine && !k.told && k.fresh) { k.told = 1; kills.push(u); } k.t += dt; if (k.t < .055 && k.fresh) return true; if (!k.done) { k.done = 1; if (k.fresh) FX.shatter([x, y, chest(u)], g ? g.dx : 0, g ? g.dy : 0, HUNK[u.type] || 1, pieces(u), !!(g && g.mine), g ? g.c : null); } return false; }
/* gold for a kill: three coins burst out of the body and fly home to the killer, wherever he walks. got() when the first one is there */
let loots = []; function loot(x, y, u, got) { const a = Math.random() * 6.283; for (let i = 0; i < 3; i++) loots.push({ x, y, u, got: i ? null : got, t: -i * .07, vx: Math.cos(a + i * 2.094) * 95, vy: Math.sin(a + i * 2.094) * 95, n: i }); }
function looting(o, items) { for (const c of loots) { c.t += o.dt; const t = Math.max(0, c.t), [ux, uy] = o.pos(c.u), out = 1 - (1 - Math.min(1, t / .3)) ** 3, k = clamp((t - .22) / .4, 0, 1) ** 2, x = c.x + c.vx * out, y = c.y + c.vy * out, z = 70 + 130 * out; if (k >= 1) { c.done = 1; if (c.got) c.got(); else pop(ux, uy, 90, 3, .5, 160); continue; } items.push({ model: shape('coin'), x: x + (ux - x) * k, y: y + (uy - y) * k, z: z + (90 - z) * k, face: o.t * 14 + c.n * 2, scale: 1 - k * .35, ink: { width: 2, color: '#1c1424' } }); } loots = loots.filter(c => !c.done); }
const hitOf = (k, c) => ((INFO[k] || {}).events || {})[c] ?? .4, has = (m, c) => m.clips.some(q => q.name === c), longOf = (m, c) => (m.clips.find(q => q.name === c) || { duration: 1 }).duration;
/* start a move so that its hit lands d seconds from now */
function act(u, clip, d) { const s = state(u); s.rest = null; s.still = 0; const h = hitOf(u.key, clip); s.act = { clip, rate: h / Math.max(.05, d), hit: h }; s.fresh = 1; s.t0 = 0; }
function blendTo(s, clip, t, mix) { s.from = { clip: s.clip, t: s.t, once: s.once }; s.once = false; s.k = 0; s.mix = mix; s.clip = clip; s.t = t; }
function champion(u, x, y, dt, items) { const s = state(u), m = u.prop || stubOf(u.key) ? null : asset(u.key); s.v += ((s.x == null || dt <= 0 ? 0 : Math.min(900, Math.hypot(x - s.x, y - s.y) / dt)) - s.v) * Math.min(1, dt * 12); s.x = x; s.y = y; s.face = turn(s.face, faceOf(u.fx, u.fy), dt * (u.cast || u.wind ? 30 : 16));
  s.up = u.up > 0 ? Math.max(s.up, u.up) : 0; const z = (u.z || 0) + (!s.up ? 0 : s.up > 1 ? 75 * clamp(Math.min((s.up - u.up) / .12, u.up / .08), 0, 1) /* held up */ : Math.sin(Math.PI * (1 - u.up / s.up)) * 120), scale = (u.sz || 1) * (u.hit < .1 ? 1.05 : 1);
  /* drawing the bow, letting go, and the push back from it */
  const ranged = Cast.LIST[u.key] && u.def && u.def.shot; if (u.wind && ranged && styled(u.key) && !u.prop) FX.gather([x + u.fx * 44, y + u.fy * 44, 112 + z], clamp(u.wind.t / u.wind.d, 0, 1), u.force || 0, Juice.styleOf(u.key, u.team)); if (s.kick > 0) s.kick = Math.max(0, s.kick - dt / .16);
  const b = FX.body(s, x, y, dt); x = b.x; y = b.y; if (b.held) dt = 0; const kb = (s.kick || 0) ** 2 * Juice.J.recoil / 100; x -= u.fx * 11 * kb; y -= u.fy * 11 * kb; const look = { flash: b.flash, flashColor: b.flashColor, lean: b.lean ? [b.lean[0], b.lean[1], b.lean[2] * .6] : kb ? [-u.fx, -u.fy, .13 * kb] : null, squash: (b.squash || 0) * .6 };
  if (u.prop) { items.push({ ...look, model: shape('dummy'), x, y, z, face: s.face, scale, pose: { root: [Math.sin(u.hit * 26) * 14 * Math.exp(-u.hit * 4), 0, 0, 0, 0, 0] }, ink: INK }); return; } if (stubOf(u.key)) return stub(u, x, y, z, s, look, scale, items); if (!m) return;
  const L = Cast.LIST[u.key].look || {}, own = L.attack || ['attack'], tips = s.tips || (s.tips = m.kind === 'asset' && L.rest ? { cig: null, lip: null } : null), sp = L.spin && SPIN.get(u.id);
  /* a lit cigarette smokes and glows, in his hand or in his mouth */
  if (tips) { const p = tips.cig || tips.lip; if (p) { items.push({ model: ASH, x: p[0], y: p[1], z: p[2], face: s.puff * 3 || 0, scale: .1 + .04 * Math.sin((s.puff || 0) * 5), pick: false }); if ((s.puffT = (s.puffT || 0) - dt) <= 0) { s.puffT = .17; puff(SMOKE, p[0], p[1], p[2] + 3, { vx: (Math.random() - .5) * 10, vy: (Math.random() - .5) * 10, vz: 34, a: .14, b: .5, life: 1.15 }); } s.puff = (s.puff || 0) + dt; } }
  if (u.burn && !u.dead) for (let i = 0; i < 3; i++) fire(items, x + Math.cos(i * 2.1 + s.face) * 24, y + Math.sin(i * 2.1 + s.face) * 24, .34, i + u.id, NOW, z + 28 + i * 34);
  if (u.wetT > 0 && !u.dead) drip(u, x, y, dt, z);
  if (sp) { const q = turnOf(sp), f = q.e < q.T1 ? q.e / q.T1 * .7 : q.e < q.T1 + q.T2 ? .7 + (q.e - q.T1) / q.T2 * .9 : 1.6 + (q.e - q.T1 - q.T2); if (f < 1.95 && !(u.stun > 0)) { s.act = null; s.face = faceOf(Math.cos(q.a), Math.sin(q.a)); if (s.clip !== L.spin) blendTo(s, L.spin, f, .08); s.t = f; s.k = Math.min(1, s.k + dt / .08); if (s.k >= 1) s.from = null; items.push({ ...look, model: m, x, y, z, face: s.face, scale, anim: { clip: s.clip, t: f, from: s.from, k: s.k }, ink: INK, tips }); return; } }
  if (u.wind && !s.wound) { s.wound = true; act(u, own[s.n++ % own.length], Math.max(.05, u.wind.d - u.wind.t)); s.act.swing = 1; } if (!u.wind) s.wound = false;
  if (s.act) { const a = s.act; if (s.fresh) { s.fresh = 0; blendTo(s, a.clip, 0, .05); s.once = true; } else { s.t += dt * (s.t < a.hit ? a.rate : 1.25); if (a.swing && !u.wind && s.t < a.hit * .75) s.act = null; else if (s.t >= longOf(m, a.clip) || (s.t > a.hit + .12 && u.moving && !u.dash) || (u.stun > 0 && s.t < a.hit)) s.act = null; } if (u.dead) s.act = null; }
  /* a move that goes on as long as he is untouchable, with gloves flying everywhere */
  const loop = u.inv > 0 && (Cast.LIST[u.key].look || {}).hold; if (loop && s.fresh !== 1 && !(s.act && s.act.clip === 'slam')) { s.act = null; if (s.clip !== loop) blendTo(s, loop, 0, .06); else s.t += dt; s.fist = (s.fist || 0) + dt * 7;
    for (let i = 0; i < 14; i++) { const q = s.fist + i * .618, n = Math.floor(q), p = q - n, r = v => { const h = Math.sin(i * 91.7 + n * 47.3 + v) * 43758.5; return h - Math.floor(h); }, sd = (r(1) - .5) * 210, f = 70 + p * 110; items.push({ model: shape('fist'), x: x + u.fx * f + u.fy * sd, y: y + u.fy * f - u.fx * sd, z: 60 + r(2) * 170 + p * 15, face: s.face + (r(3) - .5) * .5, scale: (.8 + r(4) * .45) * Math.min(1, p * 5, (1 - p) * 6) + .01, pose: {}, ink: INK, pick: false }); } }
  else if (!s.act) { const run = (u.moving || s.v > 90) && !(u.stun > 0) && !u.knock, mine = Juice.P.run, go = run ? u.key === 'eon' && has(m, mine) ? mine : 'run' : s.rest || 'idle'; /* standing around for a while: something to do */ s.still = run || u.wind ? 0 : (s.still || 0) + dt; if (run) s.rest = null; else if (L.rest) { if (s.rest && s.clip === s.rest && s.t > longOf(m, s.rest) * (longOf(m, s.rest) < 5 ? 3 : 1) - .3) { s.rest = null; s.still = 0; } else if (!s.rest && s.still > 5) s.rest = L.rest[(s.bored = (s.bored || 0) + 1) % L.rest.length]; } if (s.clip !== go) blendTo(s, go, run ? .1 : 0, .14); else s.t += dt * (run ? clamp(s.v / ((INFO[u.key] || {}).speed || 330), .6, 1.7) * Juice.J.steps / 100 : 1); if (run && Juice.J.lean && !look.lean) look.lean = [u.fx, u.fy, Juice.J.lean * RAD]; }
  s.k = Math.min(1, s.k + dt / (s.mix || .1)); if (s.from) { s.from.t += dt; /* a finished move holds its last pose while it fades. Without this it would start over for a moment */ if (s.from.once) s.from.t = Math.min(s.from.t, longOf(m, s.from.clip) - .01); } if (s.k >= 1) s.from = null;
  items.push({ ...look, model: m, x, y, z, face: s.face, scale, anim: { clip: has(m, s.clip) ? s.clip : 'idle', t: s.act ? Math.min(s.t, longOf(m, s.clip) - .01) : s.t, from: s.from, k: s.k }, ink: INK, tips }); }
const MOVE = {}, sample = (c, t) => Gfx.sample(MOVE[c] || (MOVE[c] = Gfx.clipOf(Models.minion, c, Anims)), t), SIZE = { melee: 1, caster: .88, cannon: 1.3, super: 1.7 };
function minion(u, x, y, dt, T, items) { const s = state(u), far = s.x == null ? 0 : Math.hypot(x - s.x, y - s.y); s.v += ((dt > 0 ? far / dt : 0) - s.v) * Math.min(1, dt * 8); s.x = x; s.y = y; s.face = turn(s.face, faceOf(u.fx, u.fy), dt * 10); const L = MOVE.attack ? MOVE.attack.len : 1;
  if (u.dead) { if (!falling(u, s, x, y, dt)) return; } else s.down = null; const b = FX.body(s, x, y, dt); x = b.x; y = b.y; if (u.wind) s.a = L * .55 * clamp(u.wind.t / u.wind.d, 0, 1) + .001; else if (s.a > 0 && !b.held && (s.a += dt * 1.4) > L) s.a = 0;
  items.push({ model: shape('minion', u.team), x, y, face: s.face, flash: u.dead ? 1 : b.flash, lean: b.lean, squash: b.squash, scale: SIZE[u.type] * (u.hit < .08 && !u.dead && !s.hx ? 1.06 : 1), pose: s.a > 0 ? sample('attack', s.a) : sample(s.v > 60 ? 'run' : 'idle', T + u.id * .37), ink: INK }); if (u.burn && !u.dead) fire(items, x, y, .42, u.id, T, 38); }
function monster(u, x, y, dt, T, items) { const s = state(u); s.v += ((s.x == null || dt <= 0 ? 0 : Math.hypot(x - s.x, y - s.y) / dt) - s.v) * Math.min(1, dt * 8); s.x = x; s.y = y; s.face = turn(s.face, faceOf(u.fx, u.fy), dt * 8); if (s.bite > 0) s.bite -= dt; const w = u.wind ? -u.wind.t / u.wind.d : s.bite > 0 ? s.bite / .25 : 0, b = Math.sin(T * 2 + u.id), run = s.v > 40 ? Math.sin(T * 13) : 0; if (u.dead) { if (!falling(u, s, x, y, dt)) return; } else s.down = null; const h = FX.body(s, x, y, dt); x = h.x; y = h.y;
  items.push({ model: shape(u.type), x, y, z: u.type === 'dragon' ? 30 + b * 8 : Math.abs(run) * 8, face: s.face, flash: u.dead ? 1 : h.flash, lean: h.lean, squash: h.squash, scale: u.hit < .08 && !u.dead && !s.hx ? 1.03 : 1, pose: { root: [-w * 16 + run * 4, 0, 0, 0, w * 24, 0], head: [-w * 22 + b * 4, 0, b * 6, 0, 0, 0], mid: [-w * 14 + b * 3, b * 4, 0, 0, 0, 0], wingR: [0, Math.sin(T * 4) * 22 - 8, 0, 0, 0, 0], wingL: [0, 8 - Math.sin(T * 4) * 22, 0, 0, 0, 0] }, ink: INK }); }
function tower(u, T, items, dt) { const h = FX.body(state(u), u.x, u.y, dt); if (u.gone) return items.push({ model: shape('rubble'), x: u.x, y: u.y, scale: u.r / 88 }); const t = city.towers.find(q => Math.hypot(q.x - u.x, q.y - u.y) < 5); if (t) items.push({ model: t.m, x: h.x, y: h.y, flash: h.flash * .45, scale: u.hit < .08 ? 1.01 : 1 }); if (u.type !== 'tower') items.push({ model: GEM[u.team], x: u.x, y: u.y, z: (u.type === 'nexus' ? 560 : 330) + Math.sin(T * 2) * 10, face: T, scale: u.type === 'nexus' ? 1.6 : .8 }); }
/* a shot with the new effects: Eon, towers and minions */
const LONG = { auto: [9, 210], bolt: [10, 260], star: [17, 420], orb: [20, 260], wave: [46, 900], tower: [12, 200] }; // how wide and how long the ribbon behind each kind of shot is
function flying(s, items, al, dt) { let dx = s.dx, dy = s.dy; if (s.f) { const d = Math.hypot(s.f.x - s.x, s.f.y - s.y) || 1; dx = (s.f.x - s.x) / d; dy = (s.f.y - s.y) / d; } /* the rules move sixty times a second, the picture can be faster */ const lead = s.v && !s.buf ? s.v / 60 * (al - 1) : 0, q = { x: s.x + dx * lead, y: s.y + dy * lead, face: faceOf(dx, dy), pick: false }, t = s.team ? 1 : 0;
  /* one height all the way. From this camera, coming down looks like a curve */ let z = 70; if (s.k === 'auto' || s.k === 'bolt') { if (s.f) { const d = Math.hypot(s.f.x - q.x, s.f.y - q.y); s.far0 = s.far0 || Math.max(1, d); z = 112 + (chest(s.f) - 112) * clamp(1 - d / s.far0, 0, 1); } } const up = s.by && s.by.force || 0, w = LONG[s.k]; if (s.k === 'star') { const kit = (s.by && s.by.def && s.by.def.kit) || Cast.champs.eon.kit; return VX.bolt(s, { x: q.x, y: q.y, dx, dy }, s.ox == null ? 0 : Math.hypot(q.x - s.ox, q.y - s.oy) - 40, kit.qLen); } if (s.k === 'tower') z = 60 + 240 * clamp(Math.hypot(s.f.x - s.x, s.f.y - s.y) / 800, 0, 1); if (w) FX.trail(s, [q.x - dx * 20, q.y - dy * 20, z], Juice.styleOf(s.key || (s.k === 'tower' ? 'eon' : s.by && s.by.key), s.team), w[0] * (s.k === 'auto' ? 1 + up * .12 : 1), w[1] * (s.k === 'auto' ? 1 + up * .12 : 1));
  if (s.k === 'tower') items.push({ ...q, model: ORB[t], z, scale: .45 }); else if (s.k === 'minion') items.push({ ...q, model: ORB[t], z: 52, scale: s.big ? .34 : .2 }); else if (s.k === 'orb') items.push({ ...q, model: ORB[t], z, scale: 1.6 }, { ...q, model: STAR[t], z, scale: 4.4 }); else if (s.k === 'wave') items.push({ ...q, model: BOW[t], z }, { ...q, model: BOLT[t], z, scale: 3 }); else items.push({ ...q, model: BOLT[t], z, scale: s.k === 'star' ? 1.7 : 1 + up * .05 }); }
function shot(s, items, al, dt) { let dx = s.dx, dy = s.dy; if (s.f) { const d = Math.hypot(s.f.x - s.x, s.f.y - s.y) || 1; dx = (s.f.x - s.x) / d; dy = (s.f.y - s.y) / d; } const q = { x: s.x, y: s.y, face: faceOf(dx, dy), pick: false }, t = s.team ? 1 : 0;
  if (s.k === 'cig') { const m = asset('cigarette'), T = NOW; if (m) items.push({ ...q, model: m, z: 88, roll: T * 24, scale: 430, ink: INK }); items.push({ ...q, model: ASH, z: 88, scale: .9 + .2 * Math.sin(T * 40) }); puff(SMOKE, s.x, s.y, 86, { vz: 22, a: .55, b: .1, life: .4 }); if (Math.random() < .5) puff(ASH, s.x, s.y, 86, { vx: (Math.random() - .5) * 90, vy: (Math.random() - .5) * 90, vz: 10, a: .5, b: .05, life: .35 }); }
  else if (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'water') { for (let i = 0; i < 4; i++) items.push({ ...q, model: WET[i === 2 ? 1 : 0], x: s.x - dx * i * 17, y: s.y - dy * i * 17, z: 112 - i * i, roll: i, scale: .95 - i * .19 }); if (Math.random() < .35) puff(WATER, s.x, s.y, 108, { vz: -20, g: 500, a: .34, b: .2, life: .3 }); }
  else if (s.k === 'squirt' || s.k === 'snipe') { const big = s.k === 'snipe', k = (big ? 2.5 : 1.25), T = NOW, n = big ? 12 : 7, gap = big ? 34 : 24; items.push({ ...q, model: JET, z: 112, scale: k });
    const gone = s.ox == null ? 1e9 : Math.hypot(s.x - s.ox, s.y - s.oy) - 110; /* the tail starts at the nozzle */ for (let i = 0; i < n && (30 + i * gap) * k ** .5 < gone; i++) { const w = Math.sin(T * 40 + i * 1.3) * (big ? 13 : 6) * (i / n + .2); items.push({ ...q, model: WET[i % 3 ? 0 : 1], x: s.x - dx * (30 + i * gap) * k ** .5 - dy * w, y: s.y - dy * (30 + i * gap) * k ** .5 + dx * w, z: 112 - i * 1.2, roll: i, scale: (big ? 2.1 : 1.15) * k ** .5 * (1 - i / n * .7) }); }
    for (let i = 0; i < (big ? 3 : 1) && 60 * i < gone; i++) puff(WATER, s.x - dx * 60 * i, s.y - dy * 60 * i, 106, { vx: (Math.random() - .5) * 120, vy: (Math.random() - .5) * 120, vz: 30, g: 620, a: big ? .8 : .45, b: .3, life: .4 }); }
  else if (s.k === 'blob') { /* her E: one fat wobbling ball of water with foam boiling off it */ const T = NOW; items.push({ ...q, model: WATER, z: 96, roll: T * 9, scale: 4.1 + .35 * Math.sin(T * 31) }); for (let i = 0; i < 7; i++) { const a = i * 2.4 + T * 8, b = 26 + 6 * Math.sin(T * 23 + i); items.push({ ...q, model: WET[i % 2], x: s.x - dx * (12 + i * 13) - dy * Math.cos(a) * b, y: s.y - dy * (12 + i * 13) + dx * Math.cos(a) * b, z: 96 + Math.sin(a) * b, roll: a, scale: 1.9 - i * .18 }); } for (let i = 0; i < 2; i++) puff(WET[i], s.x, s.y, 92, { vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, vz: 60, g: 700, a: .9, b: .3, life: .4 }); }
  else if (s.k === 'auto' && (Cast.LIST[s.key] || { look: {} }).look.shot === 'ash') { const T = NOW; for (let i = 0; i < 4; i++) items.push({ ...q, model: i ? ASH : FLAME, x: s.x - dx * i * 13 + Math.sin(T * 30 + i * 2) * 5, y: s.y - dy * i * 13 + Math.cos(T * 34 + i * 2) * 5, z: 88 - i * 2, roll: i ? 0 : 1.57, scale: i ? .62 - i * .12 : .24 }); if (Math.random() < .4) puff(SMOKE, s.x, s.y, 86, { vz: 14, a: .22, b: .05, life: .3 }); }
  else if (s.k === 'servow') svWBall(s, q, al); // stage 3D: W's electric shot replaces the stand-in orb
  else if (s.k === 'servobolt') svSlug(s, q, al); // stage 3B: the slug replaces the old orb
  else if (s.k === 'servoemp') svQ(s, q, al); // stage 3C: Q's fan of rounds replaces the stand-in star
  else flying(s, items, al, dt); }

/* ---------- marks on the ground and the fog of war. game.js fills both ---------- */
const pen = R.pen(); let veil = null; function fog(n) { if (veil) R.drop(veil); veil = R.veil(n.W, n.H, n.ox, n.oy, n.D); return veil; }
/* everything that can turn up in a match is drawn once under the street, so nothing has to be prepared in the middle of a fight */
let warm = 3; const under = (items, x, y) => { if (!warm) return; warm--; for (const t of [0, 1]) for (const m of [BOLT[t], STAR[t], ORB[t], BOW[t], GEM[t], shape('minion', t), ...(t ? [] : [FLAME, SMOKE, DUST, DROP, ASH, WATER, FOAM, JET, asset('jerrycan'), asset('cigarette')].filter(Boolean))]) items.push({ model: m, x, y, z: -700, scale: .3, ink: m.kind === 'recipe' ? INK : null, pose: {} }); for (const k in SHAPES) items.push({ model: shape(k), x, y, z: -700, scale: .3, ink: INK, pose: {} }); };
/* how sharp the picture is. Auto starts sharp and steps down while the computer cannot keep up. If a step does not help, the picture was not the reason and it goes back */
const Q = { mode: 'auto', ratio: 1, n: 0, sum: 0, was: 0, back: 0, stop: false }, most = () => Math.min(2, devicePixelRatio || 1, Math.sqrt(5e6 / Math.max(1, innerWidth * innerHeight)));
function quality(mode) { Object.assign(Q, { mode, n: 0, sum: 0, was: 0, stop: false, ratio: mode === 'fast' ? Math.min(1, most()) * .7 : most() }); R.ratio(Q.ratio); }
function pace(ms) { if (Q.mode !== 'auto' || Q.stop || ms > 250 || document.hidden) return; Q.sum += ms; if (++Q.n < 50) return; const m = Q.sum / Q.n; Q.n = Q.sum = 0; if (Q.was) { if (m > Q.was * .93) { Q.ratio = Q.back; Q.stop = true; Q.was = 0; return R.ratio(Q.ratio); } Q.was = 0; } if (m < 18.5 || Q.ratio <= .55) return; Q.was = m; Q.back = Q.ratio; Q.ratio = Math.max(.55, Q.ratio * .8); R.ratio(Q.ratio); }

function puffing(dt, items) { for (const p of puffs) { p.t += dt; if (p.g) p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } puffs = puffs.filter(p => p.t < p.life); for (const p of puffs) { const k = p.t / p.life; items.push({ model: p.m, x: p.x, y: p.y, z: p.z, face: p.x, scale: Math.max(.01, (p.a + (p.b - p.a) * k) * Math.min(1, (1 - k) * 3.5)), pick: false }); } }
/* o: cam { x, y }, dist, F (how many pixels one unit is at distance 1), t, dt, units, shots, zones, coins, pos(u), me, shake */
function frame(o) { NOW += o.dt; svLights = []; UNITS = new Map(o.units.map(u => [u.id, u])); POS = o.pos; RATE = o.rate || null; if (want && (wantT -= o.dt) <= 0) load(); if (!city) return; const items = city.parts.map(m => ({ model: m, pick: false })), T = o.t, dt = o.dt; pen.end(); items.push({ model: pen.model, pick: false }, { model: FX.model, pick: false }); FX.begin(); if (veil) items.push({ model: veil, pick: false }); under(items, o.cam.x, o.cam.y); const here = new Set();
  SPIN = new Map(); for (const z of o.zones) if (z.k === 'spill') SPIN.set(z.own && z.own.id != null ? z.own.id : z.own, z);
  for (const u of o.units) { here.add(u.id); if (u.kind === 'building') { tower(u, T, items, dt); continue; } const [x, y] = o.pos(u); if (!o.sees(x, y)) { const s = ST.get(u.id); if (s) s.x = null; continue; } if (u.kind === 'champ') { if (!u.dead) champion(u, x, y, dt, items); } else if (u.kind === 'minion') minion(u, x, y, dt, T, items); else monster(u, x, y, dt, T, items); } for (const id of ST.keys()) if (!here.has(id)) ST.delete(id);
  for (const s of o.shots) shot(s, items, o.al, dt); svAfter();
  for (const z of o.zones) if (z.k && o.sees(z.x, z.y)) zone(z, T, items);
  if (window.Ground) Ground.of(R).frame(NOW, items); // surfaces on the street (ground.js)
  puffing(dt, items);
  for (const c of o.coins) { const k = clamp(c.t / c.fly, 0, 1); items.push({ model: shape('coin'), x: c.x0 + (c.x - c.x0) * k, y: c.y0 + (c.y - c.y0) * k, z: 22 + Math.sin(k * Math.PI) * (90 + c.fly * 60), face: T * 11 + c.x, scale: c.big ? .8 : .6, ink: { width: 1.6, color: '#1c1424' } }); } looting(o, items);
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const q = Math.max(0, 1 - 5 * dt); s.vx *= q; s.vy *= q; s.vz *= q; } sparks = sparks.filter(s => s.t < s.life); for (const s of sparks) items.push({ model: STAR[s.team], x: s.x, y: s.y, z: s.z, scale: Math.max(.01, s.s * (1 - s.t / s.life)), pick: false });
  FX.step(dt); const H = cv.clientHeight; R.frame({ cam: { target: [o.cam.x - o.shake[0] * o.dist / o.F, o.cam.y + o.shake[1] * o.dist / o.F, 0], yaw: window.CAPCAM ? CAPCAM.yaw : 0, pitch: window.CAPCAM ? CAPCAM.pitch : PITCH, dist: o.dist * (window.CAPCAM ? CAPCAM.dist || 1 : 1), /* CAPCAM: capture only, a side view for reviews */ fov: 2 * Math.atan(H / 2 / o.F) / RAD }, items, sky: '#1a2230', shadowAt: [o.cam.x, o.cam.y, 0], shadowSize: 1500, light: look.lit ? 'lit' : 'flat', mood: look.mood, after: camera => VX.draw(camera, dt), cutAt: look.cut && o.me && o.dist < 3200 ? [o.me[0], o.me[1], 90] : null }); }
/* the home screen: everyone waits in the bathhouse (bath.js). The camera goes to the picked one, who takes a step forward */
let bath = null, bathT = 0, slideTo = 0, slow = 0, slowN = 0; const FRONT = -88, BACK = 102, spot = {}, still = matchMedia('(prefers-reduced-motion:reduce)');
function menu(keys, pick, left, dt, low = 0) { NOW += dt; if (want) load(); if (!bath) bath = Bath.build(R, { Geo, hex, rng, pool: TX.pool }); const calm = still.matches /* a computer set to less motion: only the camera stops swaying, people still walk and the fog still drifts */, T = bathT += dt; if (!bath.thin && T > 2) { slow += dt; if (++slowN === 60) { if (slow > 60 * .03) bath.thin = true; slow = slowN = 0; } }
  const W = cv.clientWidth, H = cv.clientHeight, mid = (keys.length - 1) / 2, small = W < 700, GAP = 156, dist = (small ? 860 : 620) + low * .6, fov = 34, people = [];
  slideTo += ((Math.max(0, keys.indexOf(pick)) - mid) * GAP * (small ? 1 : keys.length > 3 ? .85 : .32) - slideTo) * Math.min(1, dt * 4);
  pen.begin(1.5); keys.forEach((k, i) => { const m = stubOf(k) ? null : asset(k), q = spot[k] || (spot[k] = { y: k === pick ? FRONT : BACK, v: 0, w: 0, rt: 0, face: null, clip: 'idle', t: i * 1.3, k: 1, next: 5 + i * 3.1, n: 0, puffT: 0 }); q.t += dt; q.k = Math.min(1, q.k + dt / .35); if (!m) return;
    const has = c => m.clips.find(x => x.name === c), L = Cast.LIST[k].look || {}, rest = [...(L.rest || []), 'idle2'].filter(has), go = c => { q.from = { clip: q.clip, t: q.t }; q.clip = c; q.t = 0; q.k = 0; }; // now and then a small move of their own
    if (q.clip === 'idle') { if ((q.next -= dt) < 0 && rest.length) { go(rest[q.n++ % rest.length]); q.next = 6 + (i * 2.3 + q.n * 1.7) % 5; } } else if (q.t > has(q.clip).duration - .4) go('idle');
    /* picked: they walk out of the fog toward you. Not picked any more: they turn around and walk back in */
    const x = (i - mid) * GAP, to = k === pick ? FRONT : BACK, gap = to - q.y, dir = Math.sign(gap), go2 = Math.abs(gap) > 1.5, ahead = faceOf(-x * .0011 - .12, -1); if (q.face == null) q.face = ahead;
    { q.face = turn(q.face, go2 && dir > 0 ? 0 : ahead, dt * 8); const facing = dir > 0 ? Math.cos(q.face) : -Math.cos(q.face), most = go2 ? Math.min(225, Math.abs(gap) * 5 + 25) * clamp(facing * 1.4 - .3, 0, 1) : 0; q.v += (most - q.v) * Math.min(1, dt * 9); q.y = go2 ? q.y + dir * Math.min(Math.abs(gap), q.v * dt) : to; q.w += ((go2 ? clamp(q.v / 130, 0, 1) : 0) - q.w) * Math.min(1, dt * 10); q.rt += dt * Math.max(.35, q.v / (((INFO[k] || {}).speed || 450) * .72)); }
    const y = q.y, walk = q.w > .03, tips = { cig: null, lip: null }; people.push({ model: m, x, y, z: q.w * 10, face: q.face, anim: walk ? { clip: 'run', t: q.rt, from: { clip: q.clip, t: q.t }, k: q.w * .66 } : { clip: q.clip, t: q.t, from: q.k < 1 ? q.from : null, k: q.k }, ink: y < -26 ? INK : null, tips }); /* two thirds of a run over standing still makes a walk */ /* no ink line on people in the fog */ q.tips = tips; for (const [r, a] of [[62, .16], [46, .22], [30, .2]]) { pen.circ(x, y, r, 22); pen.fill('#22344a', a); } });
  pen.end(); const items = bath.items(T, people); items.push({ model: pen.model, pick: false });
  for (const k of keys) { const q = spot[k], p = q.last; if (!p) continue; items.push({ model: ASH, x: p[0], y: p[1], z: p[2], face: T * 3, scale: .1 + .03 * Math.sin(T * 5), pick: false }); if ((q.puffT -= dt) <= 0) { q.puffT = .17; puff(SMOKE, p[0], p[1], p[2] + 3, { vx: (Math.random() - .5) * 10, vy: (Math.random() - .5) * 10, vz: 34, a: .14, b: .5, life: 1.15 }); } } puffing(dt, items);
  const t = Math.tan(fov / 2 * RAD), push = left / W * t * dist * W / H, sway = calm ? 0 : Math.sin(T * .21) * 10, night = clamp((look.mood.time - .42) / .38, -.6, 1), mixh = (a, b, k) => '#' + a.map((v, n) => Math.round(v + (b[n] - v) * k).toString(16).padStart(2, '0')).join(''), hz = night > 0 ? mixh([204, 219, 228], [96, 112, 160], night) : mixh([204, 219, 228], [226, 204, 190], -night), mood = { time: 0, tint: 0, fog: .28, sat: 1.12, lamps: 1, haze: hz, light: night > 0 ? mixh([250, 252, 255], [150, 162, 205], night) : '#fff8f0' };
  bath.frame(T, 1 - .5 * Math.max(0, night), hex(hz).map(v => v ** 2.2)); R.frame({ cam: { target: [slideTo - push + sway, 0, (small ? 160 : 137) - low * 2 * t * dist / H * .5 + (calm ? 0 : Math.sin(T * .17) * 4)], yaw: 0, pitch: -.055, dist, fov }, items, shadowAt: [0, 0, 0], shadowSize: 800, light: 'flat', mood }); for (const k of keys) { const q = spot[k]; q.last = q.tips && (q.tips.cig || q.tips.lip); } }
return { R, VX, pen, rig: u => (ST.get(u.id) || {}).rig || null, // rig: Servo's muzzle, lenses (ap) and their direction, from the last picture
  /* for Servo's next effects: who he is locked on, the one before, when he took it and let one go, his last shot (lens, before the kick) and the rig */
  svPools, svVictim: svWHit, servo: u => { const s = ST.get(u.id), a = s && s.sa; return a ? { target: a.tgt || null, previous: a.prev || null, lockT: a.lockT ?? null, lostT: a.lostT ?? null, fired: a.fired || null, rig: s.rig || null, now: NOW } : null; },
  struck(u, dx, dy, power, c) { const s = state(u); FX.struck(s, dx, dy, power); s.hx.c = c; }, // struck: the flash, freeze and flinch of a hit, c the flash colour
   ground, splash, spray, wetFeet, fog, quality, pace, get ratio() { return Q.ratio; }, get now() { return NOW; }, look, MOODS, keep, map, frame, menu, act, pop, loot, reset, styled, hit, show(name, u, e) { if (name === 'servoshot' && u) { svFire(u, e); return false; } if ((name === 'servoland' || name === 'servolost') && u) { if (e.emp) svEndQ(u, e, name === 'servoland'); else svEnd(u, e, name === 'servoland'); return false; } if ((name === 'servowc' || name === 'servow') && u) { svW(u, name); return false; } if (name !== 'eonq') return false; VX.flash('release', { x: u.x + u.fx * 60, y: u.y + u.fy * 60, z: 108, dx: u.fx, dy: u.fy }); return true; }, tag, slain, kills, loose(u) { if (!styled(u.key)) return; state(u).kick = 1; FX.muzzle([u.x + u.fx * 56, u.y + u.fy * 56, 112], u.fx, u.fy, 1 + (u.force || 0) * .12, Juice.styleOf(u.key, u.team)); }, bite: u => { state(u).bite = .25; } };
};
