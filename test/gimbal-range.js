// Gimbal's range starts at his head: the head is drawn where the rules say it is. W is quick enough to press between two shots.
// And E, then W, in both kits: it reaches whoever E hit, they stick in the tar, and W always goes the way the mouse was as it was pressed
const { M, MAPS, ok } = require('./lib.js');
const Tips = require('../public/tips.js');
globalThis.Cast = globalThis.Cast || { swing: p => p, whip: p => p };
require('../public/gimbal.js');
const A = globalThis.GimbalAnim;

const TICK = 1 / 60;
const G = M.CHAMPS.gimbal;
const HEAD = G.kit.pHead + G.body; // 241 from his middle
const FOE = 58; // Clobber
const EDGE = G.range + G.body + FOE;
const near = (a, b, by) => Math.abs(a - b) <= by;

/* ---------- where the light leaves ---------- */
/* he shoots for 6 s at somebody at the edge. o.ext: how far his arm is stretched, they stand that much further away. o.drive: he drives round them.
   Gives back the least and the most, over every shot after the first: muzzle to his own middle, and muzzle to the target's */
function shots(dir, o = {}) {
  const ext = o.ext || 0;
  const far = EDGE + ext;
  const a = A.make('range');
  const every = 1 / 1.5;
  const own = [];
  const gap = [];
  let next = .8;
  for (let i = 0; i < 360; i++) {
    const t = i * TICK;
    const w = dir + (o.drive ? (330 * t) / far : 0);
    const x = -Math.cos(w) * far;
    const y = -Math.sin(w) * far;
    if (t >= next) {
      next += every;
      const m = a.rig.muzzle;
      own.push(Math.hypot(m[0] - x, m[1] - y));
      gap.push(Math.hypot(m[0], m[1]));
      A.fire(a, { ap: 0, t: { id: 1 }, mode: 'bolt', emp: 0 }, t);
    }
    A.step(a, { act: null, x, y, z: 0, face: 0, tgt: [0, 0, 95], lit: o.lit || 0, sen: 0, ext, head: HEAD, edge: EDGE, every, t }, TICK);
  }
  return { own: [Math.min(...own), Math.max(...own)], gap: [Math.min(...gap), Math.max(...gap)], n: own.length };
}
const all = o => {
  const l = Array.from({ length: 8 }, (_, i) => shots((i * Math.PI) / 4, o));
  const pick = k => [Math.min(...l.map(q => q[k][0])), Math.max(...l.map(q => q[k][1]))];
  return { own: pick('own'), gap: pick('gap'), n: Math.min(...l.map(q => q.n)) };
};
for (const [name, o] of [
  ['standing', {}],
  ['standing, six lit', { lit: 6 }],
  ['driving round them', { drive: 1 }],
  ['driving round them, six lit', { drive: 1, lit: 6 }]
]) {
  const r = all(o);
  ok(`${name}: every shot at the edge leaves 185 past his body, in eight directions`, r.n >= 7 && near(r.own[0], HEAD, 6) && near(r.own[1], HEAD, 6) && near(r.gap[0], EDGE - HEAD, 6) && near(r.gap[1], EDGE - HEAD, 6), r.own.map(Math.round).join('-'), r.gap.map(Math.round).join('-'));
}
{
  const r = all({ ext: 150, lit: 6 });
  ok('stretched all the way the head goes along', r.own[0] > HEAD + 145 && r.gap[1] < EDGE - HEAD + 12, r.own.map(Math.round).join('-'), r.gap.map(Math.round).join('-'));
}
{
  /* the first shot: the arm is home, he is told to attack, and his wind up is all the time it has */
  const a = A.make('first');
  const I = { act: null, x: 0, y: 0, z: 0, face: 0, lit: 0, sen: 0, ext: 0, head: HEAD, every: 1 };
  let t = 0;
  for (; t < 2; t += TICK) A.step(a, { ...I, tgt: null, edge: 0, t }, TICK);
  const from = Math.hypot(a.rig.muzzle[0], a.rig.muzzle[1]);
  for (let i = 0; i < Math.round((G.wind / G.as) * 60); i++, t += TICK) A.step(a, { ...I, tgt: [EDGE, 0, 95], edge: EDGE, t }, TICK);
  const to = Math.hypot(a.rig.muzzle[0], a.rig.muzzle[1]);
  ok('the first shot: out by the time it leaves', from < 200 && to > HEAD - 25, from.toFixed(0), to.toFixed(0));
}

/* ---------- E, then W ---------- */
function set(kit, at = [[300, 0]], o = {}) {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'gimbal');
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 18; i++) w.hack.level(u);
  Object.assign(u.rank, { q: 5, w: 5, e: 5, r: 3 });
  w.set('CHAMPS.gimbal.kit.kitNew', kit);
  Object.assign(u, { x: -500, px: -500, y: 2130, py: 2130, fx: 1, fy: 0 });
  const ds = at.map(([dx, dy]) => {
    const [x, y] = [u.x + dx, u.y + dy];
    if (o.minion) {
      const k = w.num.MINION.melee;
      const m = w.unit({ kind: 'minion', type: 'melee', k, team: 1, x, y, r: k.r, max: 90000, ad: 0, range: k.range, lane: 0, pts: [{ x, y }, { x, y }], i: 1, side: 0 });
      return Object.assign(m, { hp: 90000, armor: 0, ms: 0 });
    }
    const d = w.hack.dummy(x, y, 'clobber');
    return Object.assign(d, { x, px: x, y, py: y, post: { x, y }, max: 90000, hp: 90000, armor: 0 });
  });
  const t = { w, u, d: ds[0], ds, ev: [], tk: 0 };
  t.go = s => {
    for (let i = 0; i < Math.round(s * 60); i++) {
      w.tick();
      t.tk++;
      for (const e of w.events) t.ev.push({ ...e, tk: t.tk });
    }
  };
  t.until = (f, s = 3) => {
    for (let i = 0; i < s * 60 && !f(); i++) t.go(TICK);
    return f();
  };
  t.of = s => t.ev.filter(e => e.k === 'show' && e.s === s);
  t.e = () => w.send('me', { k: 'e', x: u.x + 400, y: u.y, a: 0, s: 1 });
  t.w1 = () => w.send('me', { k: 'w', x: t.d.x, y: t.d.y });
  t.go(TICK);
  return t;
}
/* E hits them, and W is pressed so long after the swing ends, at where they are then. run: 'stand', 'side' or 'away', as fast as Eon walks (325), slower while slowed.
   o.early: pressed this long after E instead, while it swings, at the mark that shows where E puts them. The mouse goes somewhere else at once */
function combo(kit, s, run = 'stand', o = {}) {
  const t = set(kit, o.at || [[300, 0]], o);
  const { u, d } = t;
  let mark = null;
  const step = () => {
    if (run !== 'stand' && u.eEnd > 0 && !d.knock) {
      const l = Math.hypot(d.x - u.x, d.y - u.y);
      const [x, y] = [(d.x - u.x) / l, (d.y - u.y) / l];
      const v = (325 / 1.4) * TICK * (d.slow > 0 ? 1 - d.slowBy : 1); // speeds on the cards are for home, out here they are 1.4 times less
      d.x += (run === 'away' ? x : -y) * v;
      d.y += (run === 'away' ? y : x) * v;
      d.post = { x: d.x, y: d.y };
    }
    if (o.early && mark) t.w.send('me', { k: 'aim', x: u.x - 400, y: u.y });
    t.go(TICK);
  };
  const wait = (f, n) => {
    for (let i = 0; i < n * 60 && !f(); i++) step();
  };
  const lands = o.early && t.w.hook(u).landings(u, { a: 0, s: 1 }).out[0];
  t.e();
  if (o.early) {
    wait(() => 0, s);
  } else {
    wait(() => u.eEnd > 0, 2);
    wait(() => 0, s);
  }
  const a = t.tk;
  const h = d.hp;
  if (o.early) t.w.send('me', { k: 'w', x: (mark = lands).x, y: lands.y });
  else t.w1();
  step();
  const wind = u.wUp && u.wUp.d;
  wait(() => t.of('gimbalw').length, 1);
  const fires = t.of('gimbalw').length ? t.of('gimbalw')[0].tk - a : 0;
  let slow = 0;
  for (let i = 0; i < 60; i++) {
    step();
    if (d.slow > 0) slow = Math.max(slow, d.slowBy);
  }
  const E = o.early ? t.ev.filter(e => e.k === 'num' && e.t === d && e.spell).reduce((q, e) => Math.max(q, e.n), 0) : 0; // his E is in it too
  return { t, wind, fires, hurt: h - d.hp - E, slow, stuck: t.of('gimbalcatch').length };
}
/* E to the right, then W pressed `when`, so many degrees beside that. drive: he drives across the way W is aimed. away: the mouse goes the other way right after the press.
   Gives back how many degrees the laser is off from where the mouse was */
function way(kit, when, off, drive, away) {
  const t = set(kit);
  const { u } = t;
  const A = (off * Math.PI) / 180;
  t.e();
  if (when === 'in the wind up') t.go(.05);
  else if (when === 'in the swing') t.until(() => u.sweep && u.sweep.t > .03);
  else {
    t.until(() => u.eEnd > 0);
    t.go(when);
  }
  if (drive) t.w.send('me', { k: 'move', x: u.x - Math.sin(A) * 600, y: u.y + Math.cos(A) * 600 });
  t.go(TICK * 3);
  const [x, y] = [u.x, u.y];
  t.w.send('me', { k: 'w', x: x + Math.cos(A) * 260, y: y + Math.sin(A) * 260 });
  for (let i = 0; i < 60 && !t.of('gimbalw').length; i++) {
    if (away) t.w.send('me', { k: 'aim', x: u.x - Math.cos(A) * 300, y: u.y - Math.sin(A) * 300 });
    t.go(TICK);
  }
  const z = t.w.zones.find(q => q.k === 'gimbaltar');
  if (!z || (drive && Math.hypot(u.x - x, u.y - y) < 15)) return 999;
  return (Math.acos(Math.min(1, z.dx * Math.cos(A) + z.dy * Math.sin(A))) * 180) / Math.PI;
}
const full = r => near(r.hurt, 230 + .6 * r.t.u.ad, .5) && near(r.slow, .7, 1e-9) && r.stuck === 1;
for (const kit of [1, 2]) {
  const name = kit === 1 ? "today's kit" : 'the new kit';
  for (const s of [.1, .3, .5, .8]) {
    const r = ['stand', 'side', 'away'].map(run => combo(kit, s, run));
    ok(`${name}, W ${s} s after E: hits and sticks once, whether they stand, walk aside or run straight away`, r.every(q => full(q) && near(q.wind, .12, 1e-9) && q.fires <= 8), r.map(q => `${q.hurt.toFixed(0)}/${q.slow}/${q.stuck}`).join(' '));
  }
  ok(`${name}, 1.2 s after: when they stand or walk aside`, full(combo(kit, 1.2)) && full(combo(kit, 1.2, 'side')));
  const late = combo(kit, 1.7);
  ok(`${name}: pressed 1.7 s after E it hits, but they are not stuck any more`, late.hurt > 200 && near(late.slow, .3, 1e-9) && !late.stuck, late.slow, late.stuck);
  const no = combo(kit, .5, 'stand', { at: [[900, 0]] });
  ok(`${name}: an E that hits nobody leads to nothing`, !no.stuck && !no.hurt);

  const e = set(kit);
  e.e();
  e.until(() => e.of('gimbalehit').length);
  const by = e.d.slowBy;
  const first = e.tk;
  e.until(() => !(e.d.slow > 0), 3);
  ok(`${name}: E slows by 35% for 1.25 s`, near(by, .35, 1e-9) && near((e.tk - first) * TICK, 1.25, .04), by, ((e.tk - first) * TICK).toFixed(2));

  /* pressed while it swings, at the mark */
  for (const s of [.05, .2]) {
    const r = ['stand', 'side', 'away'].map(run => combo(kit, s, run, { early: 1 }));
    const end = r.map(q => q.t.of('gimbalw')[0].tk * TICK);
    ok(`${name}, W ${s} s after E was pressed: it waits, then goes to the mark it was aimed at, and they stick`, r.every(full) && end.every(v => v > .4), r.map(q => `${q.hurt.toFixed(0)}/${q.slow}/${q.stuck}`).join(' '));
  }

  /* W goes the way the mouse was from him as it was pressed, whatever he and the mouse do until it starts */
  for (const when of ['in the wind up', 'in the swing', .1, .3, .8]) {
    const l = [];
    for (const off of [90, 180]) for (const drive of [0, 1]) for (const away of [0, 1]) l.push(way(kit, when, off, drive, away));
    ok(`${name}, E one way and W another, ${when > 0 ? `${when} s after` : when}: W goes the way it was pressed`, l.every(v => v < 2), l.map(v => v.toFixed(1)).join(' '));
  }

  /* W pressed before the E in front of it could start: both go, in that order */
  const q = set(kit);
  q.w.send('me', { k: 'w', x: q.u.x - 400, y: q.u.y });
  q.go(.05);
  q.u.cd.w = 0;
  q.e();
  q.w1();
  q.go(1.2);
  const at = k => q.of(k).map(v => v.tk);
  ok(`${name}: E and W both waiting for the arm: E first, then W`, at('gimbalw').length === 2 && at('gimbale').length === 1 && at('gimbalw')[0] < at('gimbale')[0] && at('gimbale')[0] < at('gimbalw')[1], at('gimbalw').join(), at('gimbale').join());

  /* the mark */
  const m = set(kit, [[280, -90], [900, 0]]);
  const L = m.w.hook(m.u).landings(m.u, { x: m.u.x + 400, y: m.u.y, a: 0, s: 1 }).out;
  m.e();
  m.until(() => m.of('gimbalehit').length);
  const hit = m.of('gimbalehit')[0];
  m.go(.6);
  const off = (x, y) => Math.hypot(x - m.d.x, y - m.d.y);
  ok(`${name}: the marks show where E puts them, before it and as it hits`, L.length === 1 && L[0].t === m.d && off(L[0].x, L[0].y) < 14 && off(hit.lx, hit.ly) < 14 && Math.hypot(m.d.x - m.u.x - 280, m.d.y - m.u.y + 90) > 180, L[0] && off(L[0].x, L[0].y).toFixed(1), off(hit.lx, hit.ly).toFixed(1));
}
{
  const t = set(1);
  t.w1();
  t.go(TICK);
  ok('a W that did not wait keeps the aim of its press', t.u.wUp && (t.w.send('me', { k: 'aim', x: t.u.x - 400, y: t.u.y }), t.go(.2), t.w.zones.find(z => z.k === 'gimbaltar').dx > .999));
}

/* ---------- W in the middle of shooting ---------- */
/* somebody in range, so many attacks a second, and W pressed this far between two of them (0 to 1). Gives back how much later the shots after it come, in s */
function cost(rate, part) {
  const run = press => {
    const t = set(1, [[400, 0]]);
    for (const [k, v] of [['as', rate], ['asG', 0], ['kit.pPer', 0]]) t.w.set('CHAMPS.gimbal.' + k, v);
    Object.assign(t.d, { max: 9e6, hp: 9e6 });
    t.w.send('me', { k: 'attack', id: t.d.id });
    const s = () => t.of('gimbalshot');
    t.until(() => s().length === 3, 5);
    if (press) {
      t.go((part / rate));
      t.w1();
    }
    t.until(() => s().length === 7, 8);
    return s()[6].tk;
  };
  return (run(1) - run(0)) * TICK;
}
for (const [rate, most] of [[1, .5], [1.5, .7], [2, .95]]) {
  const l = [0, .2, .4, .6, .8, .95].map(p => cost(rate, p));
  ok(`W at ${rate} attacks a second: nothing when pressed right after a shot, never more than ${most} of an attack`, l[0] < .03 && Math.max(...l) * rate <= most, l.map(v => v.toFixed(2)).join(' '));
}
{
  const t = set(1);
  t.w1();
  t.until(() => t.of('gimbalw').length);
  const z = t.w.zones.find(q => q.k === 'gimbaltar');
  ok("W's laser runs its 600 in .25 s", near(z.len / z.v, .25, 1e-9) && z.len === 600, z.len / z.v);
}

/* ---------- the cards ---------- */
for (const kit of [1, 2]) {
  const t = set(kit);
  const c = k => Tips.get(t.u, k, t.w.cool);
  const val = (k, n) => {
    const r = c(k).rows.find(q => q.n.toLowerCase().endsWith(n));
    return r && Tips.value(t.u, r, 1);
  };
  ok(`kit ${kit}: the cards say where his range comes from and how E and W go together`, /starts at his head/.test(c('passive').text) && /where you pointed when you pressed it/.test(c('e').text) && /where you point when you press it/.test(c('w').text) && val('passive', 'head reaches past his body by') === 185 && val('passive', 'head shoots') === 365 && val('e', 'tar sticks within') === 1.5 && val('e', 'slows whoever it hits by') === 35 && val('e', 'slows for') === 1.25, val('passive', 'head reaches past his body by'), val('passive', 'head shoots'), val('e', 'tar sticks within'));
}
