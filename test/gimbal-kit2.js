// Gimbal's new kit (kitNew 2): the emitters that belong to Q, Q's beam, the E that carries people onto a line, E and tar in
// either order, R's sixth laser and its last shot. Today's kit stays the default
const { M, MAPS, ok } = require('./lib.js');
const Net = (require('../public/net.js'), globalThis.Net);
const Tips = require('../public/tips.js');

const Y = 2130;
const X = -500;
const TICK = 1 / 60;
const K = 'CHAMPS.gimbal.kit.';
const D = Math.PI / 180;
const near = (a, b, by = .01) => Math.abs(a - b) <= by;

/* he stands at X, Y and faces along x. at: each enemy champion as [how far, which way in degrees] */
function set(at = [[400, 0]], o = {}) {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'gimbal');
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 18; i++) w.hack.level(u);
  Object.assign(u.rank, { q: 5, w: 5, e: 5, r: 3 }, o.rank);
  if (!o.old) w.set(K + 'kitNew', 2);

  Object.assign(u, { x: X, px: X, y: Y, py: Y, fx: 1, fy: 0 }, o.me);
  const T = { w, u, ev: [], tk: 0 };
  const spot = ([r, a]) => [u.x + Math.cos(a * D) * r, u.y + Math.sin(a * D) * r];
  T.ds = at.map(p => {
    const [x, y] = spot(p);
    const d = w.hack.dummy(x, y, 'clobber');
    Object.assign(d, { x, px: x, y, py: y, post: { x, y }, max: 90000, hp: 90000, armor: 0 });
    return d;
  });
  T.d = T.ds[0];
  T.minion = p => {
    const [x, y] = spot(p);
    const k = w.num.MINION.melee;
    const m = w.unit({ kind: 'minion', type: 'melee', k, team: 1, x, y, r: k.r, max: 90000, ad: 0, range: k.range, lane: 0, pts: [{ x, y }, { x, y }], i: 1, side: 0 });
    return Object.assign(m, { hp: 90000, armor: 0 });
  };
  T.go = s => {
    for (let i = 0; i < Math.round(s * 60); i++) {
      w.tick();
      T.tk++;
      for (const e of w.events) T.ev.push({ ...e, tk: T.tk });
    }
  };
  T.until = (f, s = 3) => {
    for (let i = 0; i < s * 60 && !f(); i++) T.go(TICK);
    return f();
  };
  T.s = c => w.send('me', c);
  T.of = s => T.ev.filter(e => e.k === 'show' && e.s === s);
  T.hit = t => T.s({ k: 'attack', id: t.id });
  /* Q loaded with so many lit, then one attack on t. Gives back who lost how much */
  T.beam = (t, em) => {
    u.em = em;
    u.emIdle = 0;
    u.atk = 0;
    T.s({ k: 'q', x: t.x, y: t.y });
    T.hit(t);
    const all = w.units.filter(q => q.team === 1 && q.kind !== 'building');
    const was = all.map(q => q.hp);
    const n = T.of('gimbalshot').length;
    T.until(() => T.of('gimbalshot').length > n);
    T.s({ k: 'stop' });
    const lost = new Map(all.map((q, i) => [q, was[i] - q.hp]));
    return q => lost.get(q);
  };
  T.press = (a, r = 400) => T.s({ k: 'e', x: u.x + Math.cos(a * D) * r, y: u.y + Math.sin(a * D) * r });
  T.tar = () => w.zones.find(z => z.k === 'gimbaltar' && !z.done);
  T.go(TICK);
  return T;
}
const from = (t, d) => Math.hypot(d.x - t.u.x, d.y - t.u.y);
const way = (t, d) => Math.atan2(d.y - t.u.y, d.x - t.u.x) / D;
const lost = d => 90000 - d.hp;

/* ---------- the switch and the numbers ---------- */
{
  const t = set([[300, 0]], { old: 1 });
  ok("today's kit is the default", t.u.def.kit.kitNew === 1);
  t.press(0);
  t.go(.05);
  ok('without the switch E is the old one', near(t.u.eUp.d, .19) && near(t.w.cool(t.u, 'e'), 12));
  t.go(.5);
  t.beam(t.d, 3);
  t.go(.3);
  ok('and Q is one bolt', t.of('gimbalshot').at(-1).mode === 'bolt' && !t.of('gimbalpierce').length);
  const n = Object.keys(t.u.def.kit).filter(k => /^n[qer][A-Z]/.test(k));
  ok('every new number has a slider and a label', n.length === 34 && n.every(k => M.TUNE.get(K + k) && /^New [QER] /.test(M.TUNE.get(K + k).name)), n.length);
}

/* ---------- the emitters are Q's ---------- */
const BASE = .65 * 1.34; // attacks a second with nothing lit, at level 18
{
  const t = set([[400, 0]], { rank: { q: 0 } });
  t.hit(t.d);
  t.go(4);
  ok('no Q, no emitters', t.of('gimballand').length >= 3 && !t.u.em && near(t.w.rate(t.u), BASE), t.u.em);
}
for (const r of [1, 2, 3, 4, 5]) {
  const top = 1.561; // .115 for each one lit at every rank, the same as today's kit
  const t = set([[400, 0]], { rank: { q: r } });
  t.u.em = 6;
  const all = t.w.rate(t.u);
  t.u.em = 0;
  ok(`rank ${r}: .87 to ${top} attacks a second`, near(all, top, 1e-4) && near(t.w.rate(t.u), BASE, 1e-6), all);
}
{
  const t = set();
  t.hit(t.d);
  t.until(() => t.of('gimballand').length === 3, 5);
  t.s({ k: 'stop' });
  const n = t.u.em;
  const at = t.tk;
  const off = [];
  for (let i = 0; i < 300; i++) {
    const was = t.u.em;
    t.go(TICK);
    if (t.u.em < was) off.push((t.tk - at) * TICK);
  }
  ok('one lit for each hit, dark after 2.5 s, then one every .5 s', n === 3 && off.length === 3 && near(off[0], 2.5, .04) && near(off[1] - off[0], .5, .02) && near(off[2] - off[1], .5, .02), n, off.map(v => v.toFixed(2)).join(' '));
}

/* ---------- Q's beam ---------- */
for (const [r, one] of [[1, 14], [3, 24], [5, 34]]) {
  const t = set([[400, 0]], { rank: { q: r } });
  const got = t.beam(t.d, 4)(t.d);
  ok(`Q rank ${r}: the attack and four times ${one} + 10%`, near(got, t.u.ad + 4 * (one + .1 * t.u.ad)), got.toFixed(1));
}
{
  const t = set();
  t.u.em = 6;
  t.s({ k: 'q', x: t.d.x, y: t.d.y });
  t.hit(t.d);
  t.until(() => t.u.wind);
  const d = t.u.wind.d;
  const a = t.tk;
  t.until(() => t.of('gimbalshot').length);
  ok('its wind up is never shorter than .15 s', near(d, .15, 1e-6) && t.tk - a >= 8, d, t.tk - a);
  t.until(() => t.u.wind);
  ok('a plain attack still winds up as fast as his attack speed says', near(t.u.wind.d, .15 / t.w.rate(t.u), 1e-6));
}
{
  const t = set([[400, 0], [700, 0], [860, 0]]);
  const h = t.beam(t.d, 2);
  const full = t.u.ad + 2 * (34 + .1 * t.u.ad);
  const e = t.of('gimbalshot')[0];
  ok('through a champion everyone takes all of it, and 50% more when they line up', t.ds.every(d => near(h(d), full * 1.5)), t.ds.map(d => h(d).toFixed(0)).join(' '));
  ok('800 long, 50 wide', e.n === 800 && e.wide === 25);
  ok('three champions light three', t.u.em === 5, t.u.em);
}
{
  const t = set([[400, 0], [880, 0]]);
  const h = t.beam(t.d, 2);
  ok('nobody past 800 is hit, and one champion alone gets no more', h(t.ds[1]) === 0 && near(h(t.d), t.u.ad + 2 * (34 + .1 * t.u.ad)) && t.u.em === 3);
}
{
  const t = set([[600, 0], [700, 0]]);
  const m = t.minion([300, 0]);
  const m2 = t.minion([420, 0]);
  const h = t.beam(m, 2);
  const full = t.u.ad + 2 * (34 + .1 * t.u.ad);
  ok('behind a minion everyone takes 60%, the minion all of it', near(h(m), full) && near(h(m2), full * .6), h(m), h(m2));
  ok('two champions behind it still take 50% more', near(h(t.d), full * .6 * 1.5) && near(h(t.ds[1]), full * .6 * 1.5));
  ok('one lit for the beam, one for the second champion', t.u.em === 4, t.u.em);
}
{
  const wide = off => {
    const t = set([[300, 0], [600, 0]]);
    t.ds[1].y = t.ds[1].post.y = Y + off;
    return t.beam(t.d, 0)(t.ds[1]) > 0;
  };
  const r = set().d.r;
  ok('its edge is 25 to each side', wide(25 + r - 2) && !wide(25 + r + 2));
}
{
  const t = set();
  t.s({ k: 'q', x: t.d.x, y: t.d.y });
  t.hit(t.d);
  t.until(() => t.u.wind);
  t.s({ k: 'move', x: X, y: Y + 400 });
  t.until(() => t.of('gimbalshot').length);
  const e = t.of('gimbalshot')[0];
  const y = t.u.y - Y;
  ok('a move order drives him on and the beam still leaves', !!e && y > 25 && y < 70, y.toFixed(0));
  ok('its line is fixed as it leaves, from where he is then', near(e.y, t.u.y, 6) && near(Math.atan2(e.dy, e.dx), Math.atan2(t.d.y - e.y, t.d.x - e.x), 1e-6) && e.dy < -.05);
  t.go(1);
  ok('and he drives on after it', t.u.y - Y > 200 && t.of('gimbalshot').length === 1);
}
{
  const t = set([[400, 0], [400, 60]]);
  const far = t.ds[1];
  Object.assign(far, { x: X + 580, y: Y + 228 });
  far.post = { x: far.x, y: far.y };
  t.u.spells = { d: 'blink', f: 'rush' };
  t.s({ k: 'q', x: t.d.x, y: t.d.y });
  t.hit(t.d);
  t.until(() => t.u.wind);
  t.s({ k: 'd', x: X + 100, y: Y - 380 });
  t.until(() => t.of('gimbalshot').length);
  ok('Blink in the wind up makes a line of two', t.of('gimbalshot').length === 1 && lost(t.d) > 0 && lost(far) > 0 && t.u.y < Y - 300);
}
{
  const t = set();
  t.hit(t.d);
  t.until(() => t.u.wind);
  t.s({ k: 'move', x: X, y: Y + 400 });
  t.go(.3);
  ok('a plain attack is still called off by a move order', !t.of('gimbalshot').length);
}
{
  const t = set([[400, 0], [560, 0]]);
  t.hit(t.d);
  t.until(() => t.u.lk === t.d);
  t.go(.05);
  t.u.ext = 60;
  const m = t.minion([200, 0]);
  t.beam(m, 0);
  ok('the beam through the one he holds keeps the lock and the reach', t.u.lk === t.d && t.u.ext > 55 && t.u.lkG > .7, t.u.ext);
  Object.assign(m, { x: X, y: Y + 250 });
  t.beam(m, 0);
  ok('a beam that misses them locks onto whom he clicked', t.u.lk === m && !t.u.ext);
  const s = set([[400, 0], [560, 0]]);
  s.beam(s.d, 0);
  ok('and it never locks onto somebody it only goes through', s.u.lk === s.d);
}
{
  const t = set([[600, 0], [700, 0]]);
  const m = t.minion([300, 0]);
  Object.assign(m, { kind: 'monster', camp: { units: [m], calm: 0 }, hx: m.x, hy: m.y, ms: 0 });
  const h = t.beam(m, 2);
  ok('behind a monster everyone takes all of it', near(h(m), t.u.ad + 2 * (34 + .1 * t.u.ad)) && near(h(t.d), h(m) * 1.5) && near(h(t.ds[1]), h(t.d)), h(m), h(t.d));
}
{
  const t = set([[400, 0], [600, 0]]);
  t.ds[1].inv = 9;
  const h = t.beam(t.d, 2);
  ok('somebody nothing can touch does not make a line of two', near(h(t.d), t.u.ad + 2 * (34 + .1 * t.u.ad)) && !h(t.ds[1]) && t.u.em === 3, h(t.d), t.u.em);
  const o = set();
  o.d.inv = 9;
  o.beam(o.d, 2);
  ok('and lights nothing', o.of('gimbalshot')[0].emp === 1 && o.u.em === 2, o.u.em);
  ok('the marks leave them out', t.w.hook(t.u).beamAt(t.u, t.d).got.length === 1);
  const s = set();
  s.d.inv = 9;
  s.hit(s.d);
  s.go(.6);
  ok('nor does a plain attack on them', s.of('gimballand').length === 1 && !s.u.em);
}
{
  const t = set([[400, 0], [1300, 0]]);
  t.s({ k: 'q', x: t.d.x, y: t.d.y });
  t.hit(t.d);
  t.until(() => t.u.wind);
  t.d.x += 2000;
  t.until(() => t.of('gimbalshot').length);
  const n = t.of('gimbalshot')[0].n;
  ok('a target who is suddenly far away does not make the beam endless', n >= 800 && n <= 1000 && !lost(t.d) && !lost(t.ds[1]), n);
}
{
  const t = set([[900, 90]]);
  const b = t.w.units.find(q => q.kind === 'building' && q.team === 1 && q.type === 'tower');
  Object.assign(t.u, { x: b.x - 420, px: b.x - 420, y: b.y, py: b.y, max: 1e6, hp: 1e6 });
  t.go(TICK);
  t.s({ k: 'q', x: b.x, y: b.y });
  t.hit(b);
  t.until(() => t.of('gimbalshot').length);
  ok('the beam never locks onto a building', t.of('gimbalshot').length === 1 && t.of('gimbalshot')[0].emp === 1 && !t.u.lk);
}

/* ---------- E ---------- */
for (const [r, cd, n] of [[1, 16, 90], [3, 14, 170], [5, 12, 250]]) {
  const t = set([[300, 40]], { rank: { e: r } });
  t.press(0);
  t.go(2 * TICK);
  const c = t.u.cd.e;
  t.go(.5);
  ok(`E rank ${r}: ${n} + 60%, ${cd} s`, near(lost(t.d), n + .6 * t.u.ad) && near(c, cd, .05), lost(t.d), c.toFixed(2));
}
for (const [n, at, a] of [['from the left', 80, 0], ['from the right', -80, 0], ['behind him', 100, 180], ['straight at them', 0, 0]]) {
  const t = set([[300, at]]);
  t.press(a);
  t.go(TICK * 2);
  const up = { ...t.u.eUp };
  const end = way({ u: { x: 0, y: 0 } }, { x: Math.cos(up.a0 + up.dir * 45 * D), y: Math.sin(up.a0 + up.dir * 45 * D) });
  t.go(.28);
  const mid = from(t, t.d);
  t.go(.4);
  const off = Math.abs(((way(t, t.d) - a + 540) % 360) - 180);
  ok(`${n}: the sweep ends at the mouse, they are carried round and slide out 200`, near(up.d, .15) && near(Math.abs(end), Math.abs(a), .01) && off < .5 && near(from(t, t.d), 500, 8) && mid < 400, off.toFixed(2), from(t, t.d).toFixed(0), mid.toFixed(0));
}
{
  const t = set([[350, 85]]);
  t.press(0);
  const r = [];
  for (let i = 0; i < 30; i++) {
    t.go(TICK);
    if (t.u.sweep) r.push(from(t, t.d));
  }
  ok('as far from him as they were while they are carried', r.length >= 8 && Math.min(...r) > 335 && Math.max(...r) < 351, Math.min(...r).toFixed(0), Math.max(...r).toFixed(0));
}
{
  const t = set([[440, 30]]);
  t.w.set(K + 'neOut', 260);
  t.press(0);
  t.go(.8);
  ok('never further than he can shoot', near(from(t, t.d), 550 + t.u.r + t.d.r, 3), from(t, t.d).toFixed(0));
  const s = set([[400 + 66 + 6, 0]]);
  s.press(0);
  s.go(.6);
  const at = r => {
    const s = set([[r, 0]]);
    s.press(0);
    s.go(.6);
    return lost(s.d) > 0;
  };
  ok('and it reaches 400, to their edge', !lost(s.d) && lost(t.d) > 0 && at(398 + s.d.r) && !at(402 + s.d.r));
}
{
  const dir = (at, a, o) => {
    const t = set(at, o);
    t.press(a);
    t.go(TICK * 2);
    return t.u.eUp.dir;
  };
  ok('it comes from the side of the nearest champion', dir([[350, -60], [200, 60]], 0) === -1 && dir([[200, -60], [350, 60]], 0) === 1);
  ok('out of reach does not count, and behind him neither', dir([[500, -60], [390, 60]], 0) === -1 && dir([[390, -60], [150, 170]], 0) === 1);
  ok('with nobody there, from the side he faces', dir([[900, 0]], 60) === 1 && dir([[900, 0]], -60) === -1);
  const t = set([[390, 60]]);
  t.minion([150, -60]);
  t.press(0);
  t.go(TICK * 2);
  const m = set([[900, 0]]);
  m.minion([150, -60]);
  m.press(0);
  m.go(TICK * 2);
  ok('a champion comes before a nearer minion, a minion before nothing', t.u.eUp.dir === -1 && m.u.eUp.dir === 1);
}
{
  const t = set([[200, 80], [380, 0]]);
  t.press(0);
  t.go(.8);
  ok('point at a second enemy and the first lands in front of them', near(way(t, t.d), 0, .5) && near(way(t, t.ds[1]), 0, .5) && from(t, t.d) < from(t, t.ds[1]) - 100, from(t, t.d).toFixed(0), from(t, t.ds[1]).toFixed(0));
  const h = t.beam(t.d, 1);
  ok('and Q goes through both', h(t.d) > 0 && h(t.ds[1]) > 0);
}
{
  const t = set([[300, 60]]);
  const m = t.minion([250, 40]);
  t.press(0);
  t.go(.6);
  ok('minions are carried too', near(way(t, m), 0, 1) && from(t, m) > 400, way(t, m).toFixed(1), from(t, m).toFixed(0));
}
{
  /* somewhere with a wall in the way of the slide */
  const t = set([[300, 0]]);
  let wall = null;
  for (let x = -1500; x < 1500 && !wall; x += 50) {
    for (let y = 1500; y < 2800 && !wall; y += 50) {
      const open = r => [0, 1].every(() => { const q = t.w.free(x + r, y); return Math.hypot(q.x - x - r, q.y - y) < 1; });
      let ok = true;
      for (let r = 0; r <= 300; r += 20) ok = ok && open(r);
      if (ok && !open(400)) wall = [x, y];
    }
  }
  const s = set([[250, 0]], { me: { x: wall[0], px: wall[0], y: wall[1], py: wall[1] } });
  const lands = s.w.hook(s.u).landings(s.u, { x: wall[0] + 300, y: wall[1] }).out[0];
  s.press(0);
  s.go(.8);
  ok('a wall stops them', !s.d.knock && from(s, s.d) >= 250 && from(s, s.d) < 401, from(s, s.d).toFixed(0));
  ok('and the mark said so', Math.hypot(lands.x - s.d.x, lands.y - s.d.y) < 32);
}
{
  const t = set([[300, 70], [350, -40], [250, 180]]);
  const L = t.w.hook(t.u).landings(t.u, { x: X + 400, y: Y });
  t.press(0);
  t.go(.8);
  const q = L.out.find(g => g.t === t.d) || L.out[0];
  ok('the marks: only whom this sweep catches, where they land', L.out.length === 1 && Math.hypot(q.x - q.t.x, q.y - q.t.y) < 12 && L.out.every(g => lost(g.t) > 0) && t.ds.filter(d => lost(d) > 0).length === 1, L.out.length);
}
{
  const t = set([[300, 60]]);
  t.hit(t.d);
  t.until(() => t.u.wind);
  t.press(0);
  t.s({ k: 'w', x: X + 400, y: Y });
  t.go(TICK);
  const held = !t.u.eUp && !t.u.wUp && !!t.u.wind;
  t.go(.9);
  const s = t.of('gimbalshot')[0];
  const up = t.of('gimbaleup')[0];
  const wc = t.of('gimbalwc')[0];
  const w = t.of('gimbalw')[0];
  ok('a shot that winds up goes out first, then E, then the W pressed after it', held && s && up && wc && up.tk >= s.tk && up.tk - s.tk <= 2 && !t.ev.some(e => e.k === 'cancel'), s && s.tk, up && up.tk, wc && wc.tk);
  ok('that W starts as the sweep ends, .12 s', wc.tk - up.tk >= 18 && wc.tk - up.tk <= 21 && w.tk - wc.tk <= 8, wc.tk - up.tk, w.tk - wc.tk);
}
{
  const t = set([[300, 60]]);
  t.hit(t.d);
  t.until(() => t.of('gimbalshot').length);
  t.press(0);
  t.go(TICK * 2);
  t.s({ k: 'move', x: X, y: Y - 400 });
  t.go(.2);
  ok('he keeps driving through it', Y - t.u.y > 40 && !!t.u.sweep, (Y - t.u.y).toFixed(0));
  const s = set([[300, 60]]);
  s.press(0);
  s.go(TICK * 2);
  s.hit(s.d);
  s.until(() => s.u.sweep);
  s.until(() => !s.u.sweep);
  ok('his next shot is ready the moment it ends', !!s.u.wind);
}
{
  const t = set([[350, 85]]);
  t.press(0);
  t.until(() => t.d.knock);
  t.go(TICK * 2);
  t.u.stun = 1;
  t.go(.5);
  ok('a stun ends it and drops them there', !t.u.sweep && !t.d.knock && from(t, t.d) < 360 && way(t, t.d) > 3, way(t, t.d).toFixed(0));
}
for (const [n, x, y] of [['Blink ahead', 400, 0], ['Blink back', -400, 0], ['Blink aside', 0, -400], ['thrown 100', 100, 0]]) {
  const t = set([[300, 80]]);
  t.u.spells = { d: 'blink', f: 'rush' };
  t.press(0);
  t.until(() => t.d.knock);
  t.go(TICK * 2);
  const [dx, dy] = [t.d.x, t.d.y];
  if (n === 'thrown 100') t.u.x += x;
  else t.s({ k: 'd', x: X + x, y: Y + y });
  t.go(TICK);
  const gone = Math.hypot(t.u.x - X, t.u.y - Y);
  t.go(1);
  const by = Math.hypot(t.d.x - dx, t.d.y - dy);
  ok(`${n} during the sweep drops whom he carries where they are`, gone > 90 && by < 1 && !t.d.knock, by.toFixed(0));
}

/* ---------- E and tar ---------- */
{
  const t = set([[300, 70]]);
  t.s({ k: 'w', x: X + 400, y: Y });
  t.go(.8);
  t.press(0);
  t.until(() => t.d.slowBy > .5 && t.d.slow > 0, 2);
  const s = t.d.slow;
  t.go(1.2);
  ok('W, then E: stuck, 70% for .8 s', near(t.d.slowBy, .7) || (near(s, .8, .03) && t.of('gimbalcatch').length === 1), s.toFixed(2));
  ok('once for one E', t.of('gimbalcatch').length === 1);
}
{
  const t = set([[300, 70]]);
  t.press(0);
  t.go(.05);
  t.s({ k: 'w', x: X + 400, y: Y });
  let most = 0;
  for (let i = 0; i < 70; i++) {
    t.go(TICK);
    if (t.d.slow > 0) most = Math.max(most, t.d.slowBy);
  }
  ok('E, then W: stuck as the laser gets there', near(most, .7) && t.of('gimbalcatch').length === 1);
}
{
  /* E so long after the tar, or W pressed so long after E */
  const gap = (s, first) => {
    const t = set([[300, 0]]);
    let apart = 0;
    if (first === 'tar') {
      t.s({ k: 'w', x: X + 400, y: Y });
      t.go(.8);
      t.w.zones = [];
      const c = t.u.tarT.get(t.d);
      t.until(() => t.w.t - c >= s - .28, 3);
      Object.assign(t.d, { x: X + 300, y: Y });
      t.press(0);
      t.until(() => t.u.eTag && t.u.eTag.size);
      apart = t.w.t - c;
      t.go(.5);
    } else {
      t.press(0);
      t.until(() => t.u.eTag && t.u.eTag.size);
      const c = t.w.t;
      t.go(s);
      t.s({ k: 'w', x: X + 400, y: Y });
      t.until(() => t.u.tarT && t.u.tarT.has(t.d));
      apart = t.w.t - c;
      t.go(.5);
    }
    return first === 'e' || near(apart, s, .06) ? t.of('gimbalcatch').length : 'was ' + apart.toFixed(2);
  };
  const g = [gap(1.35, 'tar'), gap(1.65, 'tar'), gap(1.44, 'e'), gap(1.55, 'e')];
  ok('E up to 1.5 s after the tar, or W pressed up to 1.5 s after E', g.join() === '1,0,1,0', g.join());
}
{
  const t = set([[420, 0]]);
  t.s({ k: 'w', x: X + 400, y: Y });
  t.go(.9);
  t.press(90);
  t.press(0);
  t.until(() => t.d.knock);
  t.go(TICK);
  const tags = t.u.eTag.size;
  t.w.hack.hurt(t.u, 99999);
  t.go(TICK);
  const dead = t.u.dead && t.d.knock == null;
  t.until(() => !t.u.dead, 120);
  t.go(.2);
  ok('what E and the tar had marked ends with him', tags === 1 && dead && !t.u.dead && !t.of('gimbalcatch').length && !(t.d.slow > 0));
}

/* ---------- R ---------- */
{
  const t = set([[400, 0], [800, 0]]);
  t.s({ k: 'r', x: X + 400, y: Y });
  t.hit(t.d);
  t.until(() => t.of('gimbalshot').length === 7, 6);
  const L = t.of('gimbalshot');
  ok('every sixth laser is wide, 40 and 14 for each lit', L.every((e, i) => e.wide === (i === 5 ? (40 + 14 * e.lit) / 2 : 15) && e.n === 850), L.map(e => e.wide).join(' '));
  ok('others take 70%', near(lost(t.ds[1]) / lost(t.d), .7, 1e-6));
  ok('each champion a laser hits is a charge', t.u.rCh === 14, t.u.rCh);
  ok('Q in R: everyone takes all of it, as wide as before', (() => {
    const h = t.beam(t.d, 6);
    const e = t.of('gimbalshot').at(-1);
    return near(h(t.d), h(t.ds[1])) && near(h(t.d), (t.u.ad + 6 * (34 + .1 * t.u.ad)) * 1.5) && e.wide === 62 && e.n === 850;
  })());
}
{
  const t = set([[400, 0], [800, 0]]);
  t.s({ k: 'r', x: X + 400, y: Y });
  t.go(.2);
  t.hit(t.d);
  t.until(() => t.of('gimbalshot').length === 2, 3);
  t.s({ k: 'q', x: X + 400, y: Y });
  t.hit(t.d);
  t.until(() => t.of('gimbalshot').length === 6, 4);
  const L = t.of('gimbalshot');
  ok('Q in R charges the last shot and counts as one of the six', L[2].emp === 1 && t.u.rCh === 12 && t.u.rN === 6 && L[5].six === 1 && L.filter(e => e.six).length === 1, t.u.rCh, L.map(e => e.six + '' + e.emp).join(' '));
  const s = set();
  s.s({ k: 'r', x: X + 400, y: Y });
  s.d.inv = 99;
  s.hit(s.d);
  s.go(3);
  ok('lasers at somebody nothing can touch charge and light nothing', s.of('gimbalshot').length > 1 && !s.u.rCh && !s.u.em && !s.u.rHit);
}
/* the last shot, pressed. ch: charges */
const last = (ch, at = [[400, 0], [800, 0], [400, 90]], o = {}) => {
  const t = set(at);
  t.s({ k: 'r', x: X + 400, y: Y });
  t.go(1);
  t.u.rCh = ch;
  t.s({ k: 'r', x: X + 300, y: Y });
  t.go(TICK);
  if (o.mid) {
    t.go(.2);
    o.mid(t);
  }
  t.at = t.tk;
  t.until(() => t.of('gimballast').length, .7);
  return t;
};
{
  const t = last(4);
  const full = (250 + .6 * t.u.ad) * 1.32;
  const e = t.of('gimballast')[0];
  ok('R again: .5 s later, 250 + 60%, 8% more for each charge', near(t.tk - t.at, 29, 2) && near(lost(t.d), full) && near(lost(t.ds[1]), full) && !lost(t.ds[2]), t.tk - t.at, lost(t.d).toFixed(1), full.toFixed(1));
  ok('850 long, 220 wide, and R is over', e.n === 850 && e.wide === 110 && !t.u.sen && !t.u.fin && t.u.cd.r > 60);
  ok('at most twice as much', near(lost(last(50).d), (250 + .6 * t.u.ad) * 2));
}
{
  const t = last(0, undefined, { mid: t => (t.u.stun = .5) });
  t.go(3);
  ok('a stun while he aims: lost', !t.of('gimballast').length && !t.u.fin && !lost(t.d));
  const s = last(0, undefined, { mid: t => t.s({ k: 'move', x: X, y: Y + 400 }) });
  ok('he can drive meanwhile, the way it goes stays', s.of('gimballast').length === 1 && s.u.y > Y + 60 && s.of('gimballast')[0].dy === 0);
  const q = last(0, undefined, { mid: t => t.hit(t.d) });
  ok('and does not shoot meanwhile', !q.of('gimbalshot').length);
}
{
  const t = set([[400, 0], [400, 50]]);
  t.s({ k: 'r', x: X, y: Y });
  t.go(.2);
  t.s({ k: 'r', x: X, y: Y });
  t.go(.2);
  ok('pressing R twice at once does not use it up', t.u.sen > 5 && !t.u.fin);
  t.hit(t.ds[1]);
  t.until(() => t.of('gimbalshot').length === 3, 5);
  t.s({ k: 'stop' });
  const ch = t.u.rCh;
  t.until(() => !t.u.sen, 7);
  t.d.hp = t.ds[1].hp = 90000;
  t.go(.4);
  const none = !t.of('gimballast').length;
  t.until(() => t.of('gimballast').length, 1);
  const e = t.of('gimballast')[0];
  ok('time runs out: .5 s later at the last champion he hit', ch === 3 && none && e && near(Math.atan2(e.dy, e.dx) / D, 50, 1) && near(lost(t.ds[1]), (250 + .6 * t.u.ad) * 1.24) && !lost(t.d));
  t.go(3);
  ok('once', t.of('gimballast').length === 1);
  const s = set();
  s.s({ k: 'r', x: X, y: Y });
  s.go(8);
  ok('nobody hit, no last shot', !s.of('gimballast').length);
}
for (const [n, f] of [
  ['a knock', u => (u.knock = { dx: 0, dy: 1, v: 600, left: 40, len: 40 })],
  ['being lifted', u => (u.up = .2)],
  ['a charm', u => (u.charm = { left: .2, by: null })]
]) {
  const t = last(3, undefined, { mid: t => f(t.u) });
  t.go(3);
  ok(`${n} while he aims: lost too`, !t.of('gimballast').length && !t.u.fin && !lost(t.d));
}
/* R with one attack on the first, and then he waits until so many seconds of it are left */
const out = (left, at) => {
  const t = set(at || [[400, 0]]);
  t.s({ k: 'r', x: X, y: Y });
  t.hit(t.d);
  t.until(() => t.of('gimbalshot').length === 1);
  t.s({ k: 'stop' });
  t.until(() => t.u.sen <= left, 8);
  return t;
};
const ends = t => {
  t.go(3);
  const L = t.of('gimballast');
  return L.length ? L.map(e => Math.round(Math.atan2(e.dy, e.dx) / D)).join() : 'none';
};
const again = t => t.s({ k: 'r', x: X, y: Y - 400 });
{
  const t = out(0, [[400, 0], [800, 4]]);
  t.until(() => t.u.fin);
  const both = t.u.rCh;
  const a = t.u.fin.a / D;
  ok('it goes at the one he clicked, not at the last in the line', both === 2 && near(a, 0, .5) && ends(t) === '0', both, a.toFixed(1));
}
{
  const t = out(0);
  t.until(() => t.u.fin);
  t.go(.1);
  again(t);
  t.go(TICK);
  const from = t.tk;
  const cd = t.u.cd.r;
  t.until(() => t.of('gimballast').length, 1);
  ok('R just after the time ran out still turns it to the mouse', near(t.tk - from, 29, 2) && cd > 60 && !t.ev.some(e => e.k === 'no') && ends(t) === '-90', t.tk - from);
  const s = out(0);
  s.until(() => s.u.fin);
  s.go(.25);
  again(s);
  ok('but not .25 s after', ends(s) === '0');
  const n = set();
  n.s({ k: 'r', x: X, y: Y });
  n.until(() => n.u.sen > 0);
  n.until(() => !n.u.sen, 8);
  n.go(.1);
  again(n);
  ok('also when he hit nobody', ends(n) === '-90');
}
{
  const t = out(.2);
  t.press(0);
  t.go(.05);
  again(t);
  ok('R pressed at the very end while E swings goes to the mouse', t.u.sen > 0 && ends(t) === '-90');
  const s = out(.1);
  s.press(0);
  s.until(() => !s.u.sen);
  const due = !!s.u.due;
  again(s);
  ok('and so does R while the last shot waits for E', due && ends(s) === '-90');
}
{
  const t = out(.1);
  t.u.stun = 1;
  ok('a stun as the time runs out: lost', ends(t) === 'none' && !t.u.due);
  const r = out(.05);
  r.u.stun = .1;
  r.until(() => !r.u.sen);
  r.until(() => !(r.u.stun > 0));
  again(r);
  ok('and R right after it does not bring it back', ends(r) === 'none' && !r.of('gimballastup').length);
  const s = out(.1);
  s.press(0);
  s.until(() => s.u.due);
  s.u.stun = .3;
  ok('a stun while it waits for the arm: lost', ends(s) === 'none');
  const a = out(0);
  a.until(() => a.u.fin);
  a.go(.1);
  a.u.stun = .3;
  ok('a stun while it aims by itself: lost', ends(a) === 'none');
}
{
  const t = out(0);
  t.until(() => t.u.fin);
  t.u.em = 4;
  t.w.hack.hurt(t.u, 99999);
  t.go(TICK);
  const u = t.u;
  ok('death ends his aim, charges and emitters', u.dead && !u.fin && !u.due && !u.rCh && !u.rN && !u.rHit && !u.em && ends(t) === 'none');
  const s = out(2);
  s.w.hack.hurt(s.u, 99999);
  s.go(TICK);
  ok('and R itself', s.u.dead && !s.u.sen && !s.u.rCh && ends(s) === 'none');
  const b = out(.1);
  b.press(0);
  b.until(() => b.u.due);
  b.w.hack.hurt(b.u, 99999);
  b.go(TICK);
  ok('and a last shot that waits', b.u.dead && !b.u.due && ends(b) === 'none');
}
{
  const t = out(0);
  t.until(() => t.u.fin);
  t.w.set(K + 'kitNew', 1);
  t.go(TICK * 2);
  ok("back to today's kit while he aims: nothing is left over", !t.u.fin && !t.u.due);
}

/* ---------- the cards and the line to other pages ---------- */
{
  const t = set([[400, 0]], { rank: { q: 3, e: 3, r: 2 } });
  const T = Object.fromEntries(['passive', 'q', 'w', 'e', 'r'].map(k => [k, Tips.get(t.u, k, t.w.cool)]));
  const said = Object.values(T).map(c => c.name + ' ' + c.text + ' ' + c.rows.map(r => r.n).join(' ')).join(' ');
  const val = (k, n, r) => Tips.value(t.u, T[k].rows.find(q => q.n === n), r);
  ok('new cards, in plain words', T.passive.name === 'Telescoping joints' && !/[\u2013\u2014]/.test(said) && T.w.text === t.u.def.w[1]);
  ok('their numbers are the ones above', near(val('q', 'Each lit emitter', 3), 24 + .1 * t.u.ad) && near(val('e', 'Damage', 3), 170 + .6 * t.u.ad) && near(val('r', 'Last shot', 2), 175 + .6 * t.u.ad) && near(val('q', 'Attacks a second per emitter', 1), .115) && near(val('q', 'Attacks a second per emitter', 5), .115) && near(val('e', 'Cooldown', 1), 16));
  const o = set([[400, 0]], { old: 1 });
  ok("today's cards stay as they were", Tips.get(o.u, 'passive', o.w.cool).name === 'Emitters');
}
{
  const t = set([[300, -60]]);
  const idx = Object.fromEntries(Net.C.map((k, i) => [k, i]));
  const at = k => Net.champ(t.u)[idx[k]];
  ok('as many numbers as names', Net.champ(t.u).length === Net.C.length && !at('qbA') && !at('lsK'));
  t.s({ k: 'q', x: X, y: Y });
  t.hit(t.d);
  t.until(() => t.u.wind);
  ok('the way the beam will go is sent while it winds up', near(at('qbA') - 10, -Math.PI / 3, 1e-6), at('qbA'));
  t.go(.5);
  ok('and not after', !at('qbA'));
  t.s({ k: 'r', x: X, y: Y });
  t.go(1.4);
  ok('lasers and charges', at('rN') === t.u.rN && at('rCh') === t.u.rCh && t.u.rCh > 0);
  t.s({ k: 'r', x: X + 300, y: Y });
  t.go(.2);
  ok('and the aim of the last shot', at('lsK') === 1 && near(at('lsA'), 0, 1e-6) && at('lsT') > .1);
}
