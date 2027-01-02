require('./stock/items.js');
// Gimbal's rules, played on the server's clock: shots counted in ticks, bolts in flight, the reset, R's lasers, W, E and
// the emitters
globalThis.ClipperLib = require('../public/clipper.js');
const mm = require('../public/mapgen.js');
globalThis.makeMap = mm;
globalThis.editMap = mm.editMap;

const M = require('../public/engine.js');
const MAPS = require('../public/maps.js');

let bad = 0;
const ok = (n, v, ...x) => {
  if (!v) bad++;
  console.log(v ? 'ok  ' : 'FAIL', n, ...x);
};

const Y = 2130;
const X = -500;
const TICK = 1 / 60;

function mk(o = {}) {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, o.key || 'gimbal');
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;

  for (let i = 1; i < 18; i++) w.hack.level(u);
  for (let i = 0; i < 40; i++) {
    for (const k of ['r', 'q', 'w', 'e']) {
      if (w.canRank(u, k)) {
        w.send('me', { k: 'rank', a: k });
        w.tick();
      }
    }
  }

  u.x = u.px = X;
  u.y = u.py = Y;
  u.fx = 1;
  u.fy = 0;

  const ds = (o.at || [[400, 0]]).map(([dx, dy]) => {
    const d = w.hack.dummy(X + dx, Y + dy, 'clobber');
    d.x = d.px = X + dx;
    d.y = d.py = Y + dy;
    d.post = { x: d.x, y: d.y };
    d.max = d.hp = 90000;
    d.armor = 0;
    return d;
  });

  const T = { w, u, d: ds[0], ds, ev: [], tk: 0 };

  T.go = s => {
    for (let i = 0; i < Math.round(s * 60); i++) {
      w.tick();
      T.tk++;
      for (const e of w.events) T.ev.push({ ...e, tk: T.tk });
    }
  };

  T.s = c => w.send('me', c);
  T.of = s => T.ev.filter(e => e.k === 'show' && e.s === s);
  T.go(.05);
  return T;
}

const tarOf = t => t.w.zones.find(z => z.k === 'gimbaltar' && !z.done);
const gaps = l => l.slice(1).map((e, i) => e.tk - l[i].tk);
const fired = t => t.of('gimbalshot');

// the passive: base 0.65, which levels (2% each, 34% at 18) and items speed up. Each emitter adds 0.115 to that, whatever the items say. It stops at 2.5
const AS = n => (.65 * 1.34) + .115 * n;
{
  const t = mk();
  const got = [0, 1, 2, 3, 4, 5, 6].map(n => {
    t.u.em = n;
    return t.w.rate(t.u);
  });

  ok(
    'attack speed by emitters 0.87 to 1.56 at level 18',
    got.every((v, n) => Math.abs(v - AS(n)) < 1e-9) && Math.abs(got[6] - 1.561) < 1e-9,
    got.map(v => v.toFixed(3)).join(' ')
  );
}
for (const n of [0, 3, 6]) {
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  const want = 1 / AS(n);

  for (let i = 0; i < 60 * 8; i++) {
    t.u.em = n;
    t.u.emIdle = 0;
    t.go(TICK);
  }

  const g = gaps(fired(t)).slice(2);
  const avg = (g.reduce((a, b) => a + b, 0) / g.length) * TICK;
  ok(
    `${n} emitters: bolts leave ${Math.round(want * 1000)} ms apart`,
    Math.abs(avg - want) < .004,
    `measured ${(avg * 1000).toFixed(1)} ms over ${g.length} gaps`
  );
}

// his own damage: 54 at level 1, 2.5 more a level
{
  const t = mk();
  const c = M.CHAMPS.gimbal;
  ok('damage 54 at level 1, 97 at 18', c.ad === 54 && c.adG === 2.5 && t.u.ad === 97, t.u.ad);
  // two items with 80% attack speed between them: on the .65 alone, the emitters stay what they are
  t.u.items.push('critasms1', 'hpadas1');
  t.w.refresh(t.u);
  const bare = t.w.rate(t.u);
  t.u.em = 6;
  ok('items speed up what he has with nothing lit, not the emitters', Math.abs(bare - .65 * (1.34 + .8)) < 1e-9 && Math.abs(t.w.rate(t.u) - bare - .69) < 1e-9, bare, t.w.rate(t.u));
}

// bolts: they fly, then hit, and only then light an emitter. The ramp still gets all the way up with the flight time in it
{
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  t.go(.5);
  const f = fired(t)[0];
  const land = t.of('gimballand')[0];
  const fly = ((400 - 40) / 3000) * 60;

  ok(
    'a bolt flies about 360 / 3000 s before it lands',
    f && land && f.mode === 'bolt' && Math.abs(land.tk - f.tk - fly) <= 2,
    f && land && `${land.tk - f.tk} ticks, about ${fly.toFixed(1)} expected`
  );

  const t2 = mk();
  t2.s({ k: 'attack', id: t2.d.id });
  while (!fired(t2).length) t2.go(TICK);
  const em0 = t2.u.em || 0;
  const hp0 = t2.d.hp;
  t2.go(TICK);

  ok('nothing happens when it leaves', em0 === 0 && !t2.u.em && t2.d.hp === hp0, t2.u.em);
  t2.go(.3);
  ok('it lights one when it lands', t2.u.em === 1 && t2.d.hp < hp0, t2.u.em);

  t.go(10);
  const g = gaps(fired(t)).slice(-6);
  const sh = fired(t);
  const landed = t.of('gimballand').length;
  ok(
    'the ramp reaches 6 emitters and 38 to 39 ticks between bolts',
    t.u.em === 6 && g.every(x => x === 38 || x === 39),
    t.u.em,
    g.join(' ')
  );
  ok(
    'every bolt that left landed, and the emitters went up one per landing until six',
    landed === sh.length || landed === sh.length - 1,
    landed,
    'landed of',
    sh.length
  );
  ok(
    'the first leaves from emitter 1, then they take turns',
    sh[0].ap === 0 &&
      ['012345', '123450', '234501', '345012', '450123', '501234'].includes(
        sh
          .slice(-6)
          .map(e => e.ap)
          .join('')
      ),
    sh
      .slice(0, 7)
      .map(e => e.ap)
      .join(' ')
  );

  const t3 = mk();
  for (let i = 0; i < 6; i++) t3.u.items.push('critasms1');
  t3.w.refresh(t3.u);
  t3.s({ k: 'attack', id: t3.d.id });
  t3.go(8);
  ok(
    'attack speed items count, and six of them stop at 24 ticks',
    gaps(fired(t3))
      .slice(-6)
      .every(x => x === 24),
    gaps(fired(t3)).slice(-6).join(' ')
  );
}
{
  const t = mk();
  let up = 0,
    prev = 0;
  t.s({ k: 'attack', id: t.d.id });
  for (let i = 0; i < 60 * 3; i++) {
    t.go(TICK);
    const e = t.u.em || 0;
    if (e !== prev) {
      up += e - prev;
      prev = e;
    }
  }

  ok('exactly one emitter per landed bolt', up === Math.min(6, t.of('gimballand').length), up, t.of('gimballand').length);
}
// a bolt keeps going after he walks away
{
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  while (!fired(t).length) t.go(TICK);
  t.s({ k: 'move', x: X - 600, y: Y });
  t.go(.4);

  ok(
    'he walks away at once and the bolt still lands',
    t.of('gimballand').length === 1 && t.u.x < X - 50,
    Math.round(t.u.x - X)
  );
}

// Q: a normal bolt, Q at once, the strong one follows while the first is still flying
{
  const t = mk();
  t.w.set('CHAMPS.gimbal.kit.pBolt', 1800); // slower bolts, so the plain one is still on its way
  t.d.max = t.d.hp = 90000;
  t.d.armor = 0;
  t.s({ k: 'attack', id: t.d.id });
  t.go(8);
  t.u.em = 6;
  const c0 = fired(t).length;
  while (fired(t).length === c0) t.go(TICK);
  const plain = fired(t).at(-1);
  const k0 = t.tk;

  t.s({ k: 'q' });
  let both = 0;
  for (let i = 0; i < 20; i++) {
    t.go(TICK);
    both = Math.max(both, t.w.shots.filter(s => s.k === 'gimbalbolt' || s.k === 'gimbalemp').length);
  }

  const strong = fired(t).find(e => e.tk > k0);
  const lands = t.of('gimballand').filter(e => e.tk > plain.tk);
  ok(
    'Q right after a bolt: the strong one leaves after the wind up of 6 emitters',
    strong && strong.emp === 1 && strong.used === 6 && strong.tk - k0 <= 7,
    strong && `${strong.tk - k0} ticks after Q`
  );
  ok('both are in the air together', both === 2, both);
  ok(
    'the plain bolt lands after Q, then the strong one, and all six stay lit',
    lands.length === 2 && lands[0].emp === 0 && lands[1].emp === 1 && lands[1].used === 6 && t.u.em === 6,
    lands.map(e => e.emp).join(' '),
    t.u.em
  );
  t.go(2);
  const next = fired(t).find(e => e.tk > strong.tk);
  ok(
    'and he goes on at full speed: Q uses nothing up',
    next && Math.abs(next.tk - strong.tk - 60 / AS(6)) < 1,
    next && `${next.tk - strong.tk} ticks (${Math.round((next.tk - strong.tk) / .06)} ms)`
  );
}

{
  const t = mk();
  t.u.em = 6;
  t.s({ k: 'q' });
  t.go(.5);
  ok(
    'while Q waits he keeps his emitters and his attack speed',
    Math.abs(t.w.rate(t.u) - AS(6)) < 1e-9 && t.u.ovArm === 1 && t.u.em === 6,
    t.w.rate(t.u)
  );
  t.u.em = 0;
  t.go(6);
  ok('unused, Q runs out after 6 s', !t.u.ovArm);
}

{
  const t = mk();
  t.u.em = 2;
  t.s({ k: 'attack', id: t.d.id });
  while (!fired(t).length) t.go(TICK);
  t.s({ k: 'q' });
  while (fired(t).length < 2) t.go(TICK);
  const q = fired(t)[1];
  const em = t.u.em;
  t.go(.25);
  const n = t.of('gimballand').length;
  ok(
    'Q early: it counts what is lit as it leaves, and lights exactly one more when it lands',
    q.used === em && t.u.em === Math.min(6, 2 + n),
    q.used,
    t.u.em,
    n
  );
}

{
  const t = mk();
  const w = t.w;
  const K = M.MINION.melee;
  const m = w.unit({
    kind: 'minion',
    type: 'melee',
    k: K,
    team: 1,
    x: X + 200,
    y: Y,
    r: K.r,
    max: 9000,
    ad: 0,
    range: K.range,
    lane: 0,
    pts: [
      { x: X + 200, y: Y },
      { x: X + 200, y: Y }
    ],
    i: 1,
    side: 0
  });
  m.hp = 9000;
  t.s({ k: 'attack', id: m.id });
  while (!t.u.em) t.go(TICK);
  ok('a minion lights one like anybody', t.u.em === 1);
}

{
  const t = mk();
  t.u.em = 6;
  t.d.hp = 40000;
  t.s({ k: 'q' });
  t.go(TICK);
  t.s({ k: 'attack', id: t.d.id });
  t.go(.5);

  const q = t.u.log[0];
  const want = t.u.ad + 6 * (34 + .1 * t.u.ad) + .015 * 6 * 50000;
  ok(
    'Q damage: damage + 6 emitters + 9% of missing health, read when it lands',
    Math.abs(q.d - Math.round(want)) <= 1 && q.mode === 'bolt',
    q.d,
    Math.round(want)
  );
}

{
  const t = mk();
  t.u.em = 0;
  t.s({ k: 'q' });
  t.go(TICK);
  t.s({ k: 'attack', id: t.d.id });
  t.go(.5);
  ok(
    'Q with no emitters: one ordinary bolt',
    t.u.log[0].d === t.u.ad && t.u.em === 1 && fired(t)[0].used === 0,
    t.u.log[0].d
  );
}
// what it was when it left is what it does: R and new emitters after launch change nothing
{
  const t = mk();
  t.u.em = 6;
  t.s({ k: 'q' });
  t.go(TICK);
  t.s({ k: 'attack', id: t.d.id });
  while (!fired(t).length) t.go(TICK);
  t.u.sen = 8;
  t.u.em = 3;
  t.d.hp = 40000;
  t.go(.4);

  const q = t.u.log[0];
  const want = t.u.ad + 6 * (34 + .1 * t.u.ad) + .015 * 6 * 50000;
  ok(
    'a strong bolt in the air stays a bolt with 6 emitters when R starts',
    q.mode === 'bolt' && Math.abs(q.d - Math.round(want)) <= 1,
    q.mode,
    q.d
  );
}

// R, Convergence: lasers that hit at once, through the target and on, everyone on the line once. Nothing else about him changes
{
  const t = mk({ at: [[200, 0], [400, 0], [600, 0], [820, 0], [980, 0], [400, 120], [600, -90]] });
  const hp = () => t.ds.map(d => d.hp);
  t.s({ k: 'move', x: X + 100, y: Y });
  t.go(.05);
  const x0 = t.u.x;
  t.s({ k: 'r' });
  t.go(.1);
  ok('R starts at once and he never stops driving', t.u.sen > 5.8 && t.u.x > x0 + 20, t.u.sen);
  ok('no extra range, emitters or speed', t.u.range === 550 && !t.u.em && Math.abs(t.w.rate(t.u) - AS(0)) < 1e-9);
  t.s({ k: 'stop' });
  t.u.x = t.u.px = X;
  t.go(TICK);

  let h = hp();
  t.s({ k: 'attack', id: t.ds[1].id });
  while (!fired(t).length) t.go(TICK);
  const lost = t.ds.map((d, i) => Math.round(h[i] - d.hp));
  const f = fired(t)[0];
  const side = Math.round(t.u.ad * .7);

  ok(
    'a laser hits the tick it fires: the target in full, 70% to everyone before and behind it, up to 850 away',
    f.mode === 'laser' && lost.join() === [side, t.u.ad, side, side, 0, 0, side * (90 < 15 + t.ds[6].r ? 1 : 0)].join(),
    lost.join(' '),
    'of',
    t.u.ad
  );
  ok('one emitter for all of it, and nothing in the air', t.u.em === 1 && !t.w.shots.some(s => s.k === 'gimbalbolt'));

  t.s({ k: 'stop' });
  t.go(.6);
  t.u.em = 6;
  t.d.hp = 9e4;
  h = hp();
  t.s({ k: 'q' });
  t.go(TICK);
  const n1 = fired(t).length;
  t.s({ k: 'attack', id: t.ds[1].id });
  while (fired(t).length === n1) t.go(TICK);
  const l2 = t.ds.map((d, i) => Math.round(h[i] - d.hp));
  const b = fired(t).at(-1);
  const full = t.u.ad + 6 * (34 + .1 * t.u.ad) + .015 * 6 * (t.ds[1].max - h[1]);

  ok(
    'Q in R: one much wider beam, with Q counted once',
    b.emp === 1 &&
      b.used === 6 &&
      b.wide === (40 + 14 * 6) / 2 &&
      Math.abs(l2[1] - full) <= 1 &&
      l2[5] > 0 &&
      l2[4] === 0 &&
      t.u.em === 6,
    l2.join(' '),
    'expected',
    Math.round(full)
  );
}

{
  const t = mk({ at: [[300, 200]] });
  t.s({ k: 'r' });
  t.go(.05);
  t.s({ k: 'attack', id: t.d.id });
  while (!fired(t).length) t.go(TICK);
  const f = fired(t)[0];
  const hp = t.d.hp;
  t.d.x = t.d.px = X + 300;
  t.d.y = t.d.py = Y - 300;
  t.go(.2);
  ok(
    'its line is fixed as it leaves: no following',
    Math.abs(f.dx - 300 / Math.hypot(300, 200)) < .02 && t.d.hp >= hp,
    f.dx.toFixed(2)
  );
}

{
  const t = mk({ at: [[400, 0]] });
  t.s({ k: 'r' });
  t.go(.05);
  t.s({ k: 'attack', id: t.d.id });
  t.go(5.7);
  const n = fired(t).filter(f => f.mode === 'laser').length;
  // nothing lit as it starts: shots at .17, 1.32, 2.33, 3.24, 4.06, 4.81 and 5.5 s
  ok('emitters build up in R as always, and he shoots as fast as ever', t.u.em === 6 && n === 7, t.u.em, n);
  t.go(.9);
  ok('R ends after 6 s on its own, and bolts are back', !(t.u.sen > 0) && fired(t).at(-1).mode === 'bolt');
}

{
  const t = mk({ at: [[480, 0]] });
  t.w.set('CHAMPS.gimbal.kit.rLen', 400);
  t.s({ k: 'r' });
  t.go(.05);
  t.s({ k: 'attack', id: t.d.id });
  t.go(1);
  ok(
    'it always gets to the target, however short it is set',
    t.u.log && t.u.log[0].mode === 'laser' && fired(t)[0].n >= 480
  );
  t.w.set('CHAMPS.gimbal.kit.rLen', null);
}

{
  const t = mk({ at: [[300, 0]] });
  t.s({ k: 'r' });
  t.go(.05);
  t.s({ k: 'w', x: X + 300, y: Y });
  t.go(.5);
  const a = !!tarOf(t);
  t.s({ k: 'e', x: X + 300, y: Y, a: 0, s: 1 });
  t.go(.5);
  ok('W and E work during R, and R goes on', a && t.of('gimbalehit').length === 1 && t.u.sen > 4.8);
  const v = mk({ at: [[300, 0]] });
  v.s({ k: 'w', x: X + 300, y: Y });
  v.go(.3);
  v.s({ k: 'r' });
  v.go(TICK * 2);
  ok('R can start in the middle of W', v.u.sen > 5.9 && !!v.u.beam);
}

{
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  while (!fired(t).length) t.go(TICK);
  t.s({ k: 'stop' });
  t.s({ k: 'r' });
  t.go(.5);

  ok(
    'a bolt fired before R stays a bolt and lands as one',
    t.u.log[0] && t.u.log[0].mode === 'bolt' && t.of('gimballand').length === 1,
    t.u.log[0] && t.u.log[0].mode
  );
}

// decay
{
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  t.go(8);
  t.s({ k: 'stop' });
  t.go(.5);
  const last = t.of('gimballand').at(-1).tk;
  const at = s => {
    while (t.tk < last + Math.round(s * 60)) t.go(TICK);
    return t.u.em;
  };

  const seen = [at(2.45), at(2.55), at(2.95), at(3.05), at(3.55), at(5.4)];
  ok(
    'emitters wait 2.5 s after the last landing, then go dark one every 0.5 s',
    seen.join(' ') === '6 5 5 4 3 0',
    seen.join(' ')
  );
}

// W: a short wind up, then a laser draws a straight strip away from him in 0.41 s. Everyone it passes is hit once, what
// it melted slows, and he drives all the while
const tar = t => t.w.zones.find(z => z.k === 'gimbaltar' && !z.done);
const KW = globalThis.Cast.LIST.gimbal.kit;
const wDmg = t => 230 + .6 * t.u.ad;
const numsOn = (t, d) => t.ev.filter(e => e.k === 'num' && e.t === d && e.spell && e.by === t.u);
{
  const t = mk({ at: [[200, 0], [400, 60], [620, -60], [900, 0], [400, 260]] });
  t.s({ k: 'w', x: X + 300, y: Y });
  const k0 = t.tk;
  t.go(.1);
  const early = !!tar(t);
  t.go(.05);
  const go = t.of('gimbalw')[0];

  ok(
    'W winds up 0.12 s before the laser starts',
    !early && go && Math.abs(go.tk - k0 - 8) <= 1 && !!tar(t),
    go && go.tk - k0
  );
  t.go(.5);
  const hits = t.ds.map(d => numsOn(t, d));
  const when = hits.slice(0, 3).map(h => h[0] && h[0].tk - go.tk);
  const n = hits.map(h => h.length).join(' ');
  ok('the laser goes through enemies: each on the strip once, none past its end or beside it', n === '1 1 1 0 0', n);
  const want = [200, 400, 620].map(x => ((x - 90 - t.d.r * .5) / (600 / .25)) * 60);
  ok(
    'it hits them one after the other, as it reaches them',
    when.every((v, i) => Math.abs(v - want[i]) <= 1.6),
    when.join(' '),
    'expected about',
    want.map(v => v.toFixed(1)).join(' ')
  );
  ok(
    'W damage is what the shot did: 230 + 60% of his damage at rank 5',
    Math.abs(hits[0][0].n - wDmg(t)) < 1.5,
    hits[0][0].n,
    wDmg(t)
  );

  ok(
    'the tar slows by 30% and does no more damage',
    t.ds.slice(0, 3).every(d => d.slow > 0 && Math.abs(d.slowBy - .3) < 1e-9) &&
      !(t.ds[3].slow > 0) &&
      !(t.ds[4].slow > 0)
  );
  t.go(1.4);
  ok(
    'no damage from standing in it',
    t.ds.slice(0, 3).every(d => numsOn(t, d).length === 1)
  );
  t.go(.25);
  ok('it is there until 2 s after the laser is done', !!tar(t));
  t.go(.4);
  ok('then it is gone, and so is the slow', !tar(t) && !(t.d.slow > 0), t.d.slow);
}
{
  const t = mk({ at: [[600, 0]] });
  t.s({ k: 'w', x: X + 300, y: Y });
  let first = 0;
  for (let i = 0; i < 50; i++) {
    t.go(TICK);
    if (t.d.slow > 0 && !first) first = t.tk - t.of('gimbalw')[0].tk;
  }

  ok(
    'the slow starts where the street is melted: the far end only when the laser gets there',
    first >= 10 && first <= 14,
    first,
    'ticks after the laser started'
  );
}
{
  const t = mk({ at: [[0, 900]] });
  t.s({ k: 'move', x: X, y: Y + 300 });
  t.go(.1);
  t.s({ k: 'w', x: X + 300, y: Y });
  const y0 = t.u.y;
  t.go(.28);
  const z = tar(t);
  const o = { x: z.x, y: z.y, fx: z.fx, fy: z.fy };
  const y1 = t.u.y;
  t.go(.3);
  const y2 = t.u.y;

  ok(
    'he drives during the wind up, the laser and after it',
    y1 - y0 > 40 && y2 - y1 > 80,
    Math.round(y1 - y0),
    Math.round(y2 - y1)
  );
  ok(
    'the strip stays where it was when the laser started',
    z.x === o.x &&
      z.y === o.y &&
      z.fx === o.fx &&
      Math.abs(o.fy - t.u.y) > 80 &&
      Math.abs(Math.hypot(z.x - z.fx, z.y - z.fy) - 300) < 1
  );
  ok('he can only shoot again when the laser is done', !fired(t).length);
}

{
  const t = mk({ at: [[120, 0]] });
  t.s({ k: 'move', x: X + 400, y: Y });
  t.go(.05);
  t.s({ k: 'w', x: t.u.x + 20, y: Y });
  t.go(.3);
  ok('driving past the spot he aimed at does not turn it round', tar(t) && tar(t).dx > .99, tar(t) && tar(t).dx);
}

{
  const t = mk({ at: [[200, 0], [600, 0]] });
  t.s({ k: 'w', x: X + 300, y: Y });
  t.go(.05);
  t.u.stun = .3;
  t.go(.6);
  ok('a stun during the wind up stops W', !tar(t) && !t.of('gimbalw').length);

  const b = mk({ at: [[200, 0], [600, 0]] });
  b.s({ k: 'w', x: X + 300, y: Y });
  b.go(.24);
  b.u.stun = .3;
  b.go(.4);
  const z = tar(b);
  ok(
    'a stun during the laser ends it there: what is melted stays, the rest is safe',
    z &&
      z.len > 100 &&
      z.len < 420 &&
      numsOn(b, b.ds[0]).length === 1 &&
      !numsOn(b, b.ds[1]).length &&
      b.ds[0].slow > 0 &&
      !(b.ds[1].slow > 0),
    z && Math.round(z.len)
  );
}
{
  const t = mk({ at: [[400, 100], [400, 175]] });
  t.s({ k: 'w', x: X + 300, y: Y });
  t.go(.5);
  t.go(TICK);
  const run = d => {
    d.order = { k: 'move', x: d.x, y: Y + 700 };
    d.mode = 'walk';
  };
  ok(
    'the edge: hit by the laser when it touches a body',
    numsOn(t, t.ds[0]).length === 1 && numsOn(t, t.ds[1]).length === (175 < 110 + t.ds[1].r ? 1 : 0)
  );
  run(t.ds[0]);

  t.ds[0].x = t.ds[0].px = X + 400;
  t.ds[0].y = t.ds[0].py = Y + 400;
  t.go(.27);
  ok('out of the tar the slow is gone a quarter second later', !(t.ds[0].slow > 0), t.ds[0].slow);
  t.ds[0].x = t.ds[0].px = X + 400;
  t.ds[0].y = t.ds[0].py = Y;
  t.go(.05);
  ok('walking into it slows, and does not hurt', t.ds[0].slow > 0 && numsOn(t, t.ds[0]).length === 1);
}

{
  const t = mk({ at: [[300, 0]] });
  t.s({ k: 'w', x: X + 300, y: Y });
  t.go(.03);
  t.s({ k: 'q' });
  t.s({ k: 'r' });
  t.go(.1);
  ok('Q and R go off during W', t.u.ovArm === 1 && t.of('gimbalr').length === 1);
}

{
  let spot = null;
  const t = mk({ at: [[0, 900]] });
  const walk = t.w.nav.walkable;
  const d = t.d;
  for (let x = -3000; x < 3000 && !spot; x += 40) {
    for (let y = -2200; y < 2400 && !spot; y += 40) {
      if (
        [0, 60, 120, 180, 240].every(q => walk(x, y + q)) &&
        ![320, 360, 400].some(q => walk(x, y + q)) &&
        [600, 630, 660].every(q => walk(x, y + q))
      ) {
        spot = { x, y };
      }
    }
  }

  t.u.x = t.u.px = spot.x;
  t.u.y = t.u.py = spot.y;
  d.x = d.px = spot.x;
  d.y = d.py = spot.y + 630;
  d.post = { x: d.x, y: d.y };
  t.go(TICK);
  t.s({ k: 'w', x: spot.x, y: spot.y + 300 });
  t.go(.75);
  const z = tar(t);
  ok(
    'W goes through walls: whole length, and hits whoever is behind them',
    z && z.len === 600 && numsOn(t, d).length === 1 && d.slow > 0,
    z && Math.round(z.len)
  );
}
{
  const T2 = M.TUNE;
  const has = k => {
    const q = T2.get('CHAMPS.gimbal.kit.' + k);
    return q && [q.min, q.max];
  };
  ok(
    'the sliders go as far as they should',
    JSON.stringify(['wLen', 'wWide', 'wWind', 'wSweep', 'wLast', 'wSlow'].map(has)) ===
      '[[400,900],[120,350],[0.05,0.4],[0.1,0.6],[1,4],[10,60]]',
    JSON.stringify(['wLen', 'wWide', 'wWind'].map(has))
  );

  const t = mk({ at: [[700, 0]] });
  t.w.set('CHAMPS.gimbal.kit.wLen', 900);
  t.w.set('CHAMPS.gimbal.kit.wSweep', .6);
  t.s({ k: 'w', x: X + 300, y: Y });
  t.go(.3);
  const z = tar(t);
  ok('and change it at once', z && Math.abs(z.v - 1500) < 1 && z.len > 800, z && [z.v, Math.round(z.len)].join(' '));
  t.w.set('CHAMPS.gimbal.kit.wLen', null);
  t.w.set('CHAMPS.gimbal.kit.wSweep', null);
}

// E, the paddle: the direction it is pressed in is the middle of a cone. The side picks which way the head goes through
// it. Everyone the head meets is hit once and flies the way it swings
const DEG = Math.PI / 180;
const open = (() => {
  const t = mk();
  const walk = t.w.nav.walkable;
  const B = t.w.map.box;
  for (let x = B.x0; x < B.x1; x += 50) {
    for (let y = B.y0; y < B.y1; y += 50) {
      let free = true;
      for (let a = 0; a < 6.3 && free; a += .2) {
        for (let r = 0; r <= 560 && free; r += 40) free = walk(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      if (free) return { x, y };
    }
  }
})();

/* he stands in the open facing fx, fy. at: enemies as [angle from north to the right, distance] */
function ring(at, fx = 0, fy = 1, key) {
  const t = mk({ at: at.map(() => [900, 0]), key });
  t.u.x = t.u.px = open.x;
  t.u.y = t.u.py = open.y;
  t.u.fx = fx;
  t.u.fy = fy;
  t.ds.forEach((d, i) => {
    const a = Math.PI / 2 - at[i][0] * DEG;
    d.x = d.px = open.x + Math.cos(a) * at[i][1];
    d.y = d.py = open.y + Math.sin(a) * at[i][1];
    d.post = { x: d.x, y: d.y };
  });
  t.n0 = t.tk;
  t.st = t.ds.map(d => ({ x: d.x, y: d.y }));
  return t;
}

const E = (t, s, a = Math.PI / 2) =>
  t.s({ k: 'e', x: t.u.x + Math.cos(a) * 300, y: t.u.y + Math.sin(a) * 300, a, ...(s ? { s } : {}) });
const hitsOf = t => t.ds.map(d => numsOn(t, d).length).join(' ');
const flew = (t, i) => {
  const d = t.ds[i];
  return [d.x - t.st[i].x, d.y - t.st[i].y];
};

const RIGHT = -1,
  LEFT = 1; // pulled to the right the head goes clockwise
for (const [side, name] of [[RIGHT, 'to the right'], [LEFT, 'to the left']]) {
  const t = ring([[0, 300], [-78, 300], [78, 300], [0, 560], [180, 300]]);
  E(t, side);
  t.go(1);
  ok(`E ${name}: only the cone in front, whichever way he swings`, hitsOf(t) === '1 0 0 0 0', hitsOf(t));
  const [x, y] = flew(t, 0);
  const far = Math.hypot(x, y);

  ok(
    'knocked 300 straight along the tangent',
    Math.sign(x) === -side && Math.abs(far - 300) < 12 && Math.abs(y) < 8,
    Math.round(x),
    Math.round(y)
  );
}
{
  const t = ring([[-26, 300], [0, 300], [26, 300]]);
  const o = [];
  E(t, RIGHT);
  t.go(.6);
  for (const d of t.ds) o.push(numsOn(t, d)[0]);
  ok(
    'several in one swing, each once, in the order the head meets them',
    o.every(Boolean) && hitsOf(t) === '1 1 1' && o[0].tk <= o[1].tk && o[1].tk <= o[2].tk && o[0].tk < o[2].tk,
    o.map(e => e && e.tk - t.n0).join(' ')
  );

  const a = t.of('gimbalehit').map(e => Math.atan2(e.dy, e.dx) / DEG);
  ok(
    'each flies along the swing at the spot where they were met',
    a[0] > a[1] && a[1] > a[2] && a[0] - a[2] > 15,
    a.map(v => v.toFixed(0)).join(' ')
  );
}

{
  const got = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([fx, fy]) => {
    const t = ring([[0, 300]], fx, fy);
    E(t, RIGHT);
    t.go(1);
    const e = t.of('gimbalehit')[0];
    return e && [e.tk - t.n0, ...flew(t, 0).map(Math.round)].join();
  });
  ok(
    'which way he faced before changes nothing: not when it hits, nor how they fly',
    got[0] && got.every(g => g === got[0]),
    got.join(' | ')
  );
}

{
  const way = (fx, fy) => {
    const t = ring([[0, 300]], fx, fy);
    E(t);
    t.go(.05);
    return t.u.eUp && t.u.eUp.dir;
  };

  ok(
    'no side picked: he starts from the edge he already faces',
    way(-1, .2) === RIGHT && way(1, .2) === LEFT,
    way(-1, .2),
    way(1, .2)
  );
}

{
  const t = ring([[0, 300]]);
  E(t, RIGHT);
  t.go(.18);
  const a = !!t.u.eUp && !t.u.sweep;
  t.go(.03);
  const b = !!t.u.sweep;
  t.go(.15);
  ok('0.19 s wind up, 0.15 s swing', a && b && !t.u.sweep && numsOn(t, t.d).length === 1);
  t.s({ k: 'attack', id: t.d.id });
  t.go(.35);
  ok(
    'nothing holds him afterward: he shoots at once',
    fired(t).length >= 1,
    fired(t)
      .map(e => e.tk - t.n0)
      .join(' ')
  );
}

{
  const t = ring([[0, 600]]);
  t.s({ k: 'move', x: open.x, y: open.y + 600 });
  t.go(.05);
  const y0 = t.u.y;
  E(t, RIGHT);
  t.go(.27);
  const mid = t.u.y;
  ok('he drives the whole time', mid - y0 > 70, Math.round(mid - y0));
  const u = ring([[0, 450]]);
  u.s({ k: 'move', x: open.x, y: open.y + 600 });
  u.go(TICK);
  E(u, RIGHT);
  u.go(.6);
  ok('and what he drives into reach is hit', hitsOf(u) === '1', hitsOf(u));
}

{
  let n = 0,
    all = 0;
  for (let i = 0; i < 24; i++) {
    for (const s of [RIGHT, LEFT]) {
      const t = ring([[(i % 8) * 4 - 14, 180 + 20 * (i % 7)]]);
      const d = t.d;
      const a = i * .9;
      const v = 6;
      E(t, s);
      for (let j = 0; j < 26; j++) {
        if (!d.knock) {
          const k = j - 13;
          d.x = t.st[0].x + Math.cos(a) * v * k * .5;
          d.y = t.st[0].y + Math.sin(a) * v * k * .5;
        }
        t.go(TICK);
      }
      all++;
      if (numsOn(t, d).length === 1) n++;
    }
  }
  ok('enemies running through the cone are never skipped or hit twice', n === all, n, 'of', all);
}

{
  const t = ring([[0, 300]]);
  E(t, RIGHT);
  t.go(.1);
  t.u.stun = .4;
  t.go(.6);
  ok('a stun during the wind up stops E', hitsOf(t) === '0' && !t.u.eUp && !t.u.sweep);
}

{
  const t = ring([[0, 300]]);
  t.s({ k: 'w', x: open.x + 300, y: open.y });
  t.go(.05);
  E(t, RIGHT);
  t.go(.1);
  const wait = !t.u.eUp && !!(t.u.wUp || t.u.beam);
  t.go(1.1);
  ok(
    'pressed during W, E waits for the arm and keeps its side',
    wait && hitsOf(t) === '1' && flew(t, 0)[0] > 120,
    hitsOf(t)
  );

  const q = ring([[0, 300]]);
  q.u.em = 6;
  q.s({ k: 'attack', id: q.d.id });
  while (!fired(q).length) q.go(TICK);
  q.s({ k: 'q' });
  E(q, LEFT);
  q.go(.35);
  ok('right after a shot and Q, E goes at once and Q stays loaded', q.of('gimbalehit').length === 1 && q.u.ovArm === 1);
}

{
  const b = ring([[0, 300]]);
  b.s({ k: 'e', x: b.d.x, y: b.d.y });
  b.go(.6);
  ok('a bot only gives a spot, and it works', hitsOf(b) === '1');
}

{
  require('../public/tips.js');
  const R = globalThis.Tips.ROWS.gimbal.e;
  const row = k => R.find(r => r.kit === k);
  ok(
    'the ability card: wind up, arc and knock, but not the picture settings',
    row('eWind').v[0] === .19 && row('eArc').v[0] === 90 && row('eKnock').v[0] === 300 && !row('eDrag') && !row('eRec')
  );

  const has = k => {
    const q = M.TUNE.get('CHAMPS.gimbal.kit.' + k);
    return q && [q.min, q.max];
  };
  ok(
    'E sliders',
    JSON.stringify(['eReach', 'eArc', 'eWind', 'eTime', 'eKnock', 'eOut', 'eRec'].map(has)) ===
      '[[260,525],[15,180],[0.05,0.3],[0.05,0.25],[100,500],[0,45],[0.05,0.3]]',
    JSON.stringify(['eReach', 'eArc'].map(has))
  );

  const t = ring([[-80, 300], [80, 300]]);
  t.w.set('CHAMPS.gimbal.kit.eArc', 170);
  E(t, LEFT);
  t.go(.6);
  ok('a wider arc hits more', hitsOf(t) === '1 1', hitsOf(t));
  t.w.set('CHAMPS.gimbal.kit.eArc', null);
}
// terrain: a knock toward a wall stops at the wall and never ends inside it
{
  const t = mk({ at: [[300, 0]] });
  const walk = t.w.nav.walkable;
  let spot = null;

  for (let x = -3000; x < 3000 && !spot; x += 40) {
    for (let y = -2000; y < 2400 && !spot; y += 40) {
      if (
        [0, 150, 300].every(d => walk(x + d, y)) &&
        [60, 120].every(d => walk(x + 300 + d * .25, y + d)) &&
        ![200, 220].some(d => walk(x + 300 + d * .25, y + d))
      ) {
        spot = { x, y };
      }
    }
  }

  const u = t.u;
  const d = t.d;
  u.x = u.px = spot.x;
  u.y = u.py = spot.y;
  d.x = d.px = spot.x + 300;
  d.y = d.py = spot.y;
  d.post = { x: d.x, y: d.y };
  t.go(TICK);
  E(t, LEFT, 0);
  t.go(1);

  ok(
    'a knock into a wall stops at the wall, never inside it',
    walk(d.x, d.y) && d.y - spot.y > 40 && d.y - spot.y < 230,
    Math.round(d.y - spot.y),
    'of about 290'
  );
}

// E straight into W, aimed where they fly: W follows the swing, and the laser gets them
for (const [s, name] of [[RIGHT, 'right'], [LEFT, 'left']]) {
  const t = ring([[0, 270]]);
  E(t, s);
  t.go(.1);
  t.s({ k: 'w', x: open.x - s * 280, y: open.y + 270 });
  t.go(.9);
  const a = t.of('gimbalehit')[0];
  const b = t.of('gimbalw')[0];
  const c = t.of('gimbalwhit')[0];
  const end = t.of('gimbale')[0].tk + 10;
  ok(
    `E to the ${name}, then W: the laser starts right after the swing and hits them`,
    a && b && c && b.tk - end <= 9 && numsOn(t, t.d).length === 2 && t.d.slow > 0,
    a && b && c && `swing over ${end - t.n0}, laser ${b.tk - t.n0}, hit ${c.tk - t.n0}`
  );
}

// W and E together: knocked into his tar they get stuck in the middle of its width
// his tar, lying where the test wants it
{
  const strip = (o = {}) => {
    const t = ring([[o.at ?? 0, o.far ?? 300], ...(o.more || [])]);
    const d = o.dir ?? 0;
    const a = Math.PI / 2 - d * DEG;
    const L = 600;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = open.x + (o.x ?? 0);
    const y = open.y + (o.y ?? 0);

    const z = {
      k: 'gimbaltar',
      x: x + (c * L) / 2,
      y: y + (s * L) / 2,
      r: L / 2,
      t: o.t ?? .6,
      d: 2.25,
      team: 0,
      own: t.u,
      fx: x,
      fy: y,
      half: 110,
      len: L,
      v: 2400,
      dx: c,
      dy: s,
      on: L,
      hit: new Set(),
      tk: 0,
      every: TICK,
      run: o.run && o.run(t)
    };
    t.w.zones.push(z);
    t.z = z;
    t.w.set('CHAMPS.gimbal.kit.eOut', 15);
    t.w.set('CHAMPS.gimbal.kit.eArc', 35);
    /* these are about lines crossing: a flat knock makes them easy to place */
    return t;
  };

  const mid = (t, i = 0) => {
    const d = t.ds[i];
    const z = t.z;
    return [(d.x - z.fx) * z.dx + (d.y - z.fy) * z.dy, (d.y - z.fy) * z.dx - (d.x - z.fx) * z.dy];
  };

  const got = t => t.of('gimbalcatch').length;

  /* the head goes to the right through an enemy straight north, who flies right and a little north. The strip runs
     north, beside them */
  /* the slow of a real strip, for one that was only put there */
  const slows = t => {
    t.s({ k: 'w', x: open.x - 900, y: open.y });
    t.go(.3);
    const z = t.w.zones.find(q => q.k === 'gimbaltar');
    t.w.zones.length = 0;
    t.u.beam = null;
    t.u.cd.w = 0;
    t.u.atk = 0;
    t.ev.length = 0;
    return z.run;
  };

  {
    const t = strip({ x: 200, y: 0, run: slows });
    E(t, RIGHT);
    t.go(.8);
    const [a, b] = mid(t);
    ok(
      'knocked straight across the tar: stuck in the middle of its width',
      got(t) === 1 && Math.abs(b) < 3 && a > 200 && a < 480,
      a.toFixed(0),
      b.toFixed(1)
    );
    ok('not pulled to the middle of its length', Math.abs(a - 300) > 40, a.toFixed(0));
    ok('slowed by 70%', t.d.slow > 0 && t.d.slowBy === .7, t.d.slowBy, t.d.slow.toFixed(2));

    const k0 = t.of('gimbalcatch')[0].tk;
    const live = () => {
      t.d.max = t.d.hp = 9e4;
    };
    while (t.tk < k0 + 46) {
      live();
      t.go(TICK);
    }
    live();
    /* it is the fountain's street: that burns, and must not end the check */
    const late = t.d.slowBy;
    t.go(.12);
    ok('for 0.8 s, then what is left of E\'s own slow', late === .7 && t.d.slow > 0 && t.d.slowBy === .35, late, t.d.slowBy);
    ok('no extra damage', numsOn(t, t.d).length === 1);
  }

  {
    const on = dir => {
      const t = strip({ dir, x: 133 - Math.sin(dir * DEG) * 300, y: 369 - Math.cos(dir * DEG) * 300 });
      E(t, RIGHT);
      t.go(.8);
      return got(t) ? Math.abs(mid(t)[1]) : -1;
    };

    const res = [-80, -45, -10, 15, 110, 150].map(on);
    ok(
      'at any angle across it: caught in its middle',
      res.every(b => b >= 0 && b < 4),
      res.map(b => b.toFixed(0)).join(' ')
    );
    const flat = [62, 52, 75, 242].map(on);
    ok(
      'nearly along it: caught too, inside',
      flat.every(b => b >= 0 && b < 90),
      flat.map(b => b.toFixed(0)).join(' ')
    );
  }

  {
    let worst = 0,
      ends = 0,
      n = 0,
      over = 0,
      wild = 0;
    for (let i = 0; i < 160; i++) {
      const r = k => {
        const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5;
        return v - Math.floor(v);
      };
      const s = i % 2 ? RIGHT : LEFT;

      const mk1 = tar => {
        const t = strip({ dir: r(1) * 360, x: (r(2) - .5) * 700, y: (r(3) - .3) * 700, far: 150 + r(4) * 220 });
        if (!tar) t.w.zones.length = 0;
        E(t, s);
        let j = 0,
          p = null;
        for (let q = 0; q < 50; q++) {
          t.go(TICK);
          if (p) j = Math.max(j, Math.hypot(t.d.x - p[0], t.d.y - p[1]));
          p = [t.d.x, t.d.y];
        }
        t.j = j;
        return t;
      };

      const t = mk1(1);
      worst = Math.max(worst, t.j);
      if (!got(t)) continue;
      n++;
      const [a, b] = mid(t);
      const f = Math.hypot(...flew(t, 0));
      if (a < -1 || a > 601 || Math.abs(b) > 111) ends++;
      over = Math.max(over, f);
    }

    ok(
      '160 knocks at random: whoever is caught ends in the tar, no further than the knock goes, without a jump',
      n > 40 && !ends && over < 305 && worst < 1300 / 60 + .5,
      n,
      'caught',
      ends,
      'outside',
      over.toFixed(0),
      'furthest',
      worst.toFixed(1),
      'in one step'
    );
  }

  {
    const t = strip({ x: -40, y: 100 });
    E(t, RIGHT);
    t.go(.8);
    const [a, b] = mid(t);
    ok(
      'already in the tar and knocked out of it: stuck too',
      got(t) === 1 && Math.abs(b) < 110,
      a.toFixed(0),
      b.toFixed(0)
    );
  }

  {
    const t = strip({ x: 120, y: 408, dir: 0 });
    E(t, RIGHT);
    t.go(.8);
    ok(
      'only the corner grazed: flies on',
      got(t) === 0,
      mid(t)
        .map(v => v.toFixed(0))
        .join(' ')
    );
  }

  {
    const t = strip({ x: 370, y: 0 });
    E(t, RIGHT);
    t.go(.8);
    const [, b] = mid(t);
    ok(
      'a knock that ends just inside the tar counts, right there',
      got(t) === 1 && b > 60 && b < 111 && Math.abs(Math.hypot(...flew(t, 0)) - 300) < 12,
      b.toFixed(0)
    );
  }

  {
    const t = strip({ x: 700, y: 0 });
    E(t, RIGHT);
    t.go(.8);
    ok('tar out of reach: the usual knock', got(t) === 0 && Math.abs(Math.hypot(...flew(t, 0)) - 300) < 12);
    const o = strip({ x: 200, y: 0, t: 2.08 });
    E(o, RIGHT);
    o.go(.8);
    ok('tar that is gone by then catches nobody', got(o) === 0 && Math.hypot(...flew(o, 0)) > 285);
    const f = strip({ x: 200, y: 0, t: -.5 });
    E(f, RIGHT);
    f.go(.8);
    ok('street that is not melted yet does not either', got(f) === 0);
  }

  {
    const t = strip({ x: 200, y: 0 });
    t.z.own = t.ds[0];
    E(t, RIGHT);
    t.go(.8);
    ok('only his own tar', got(t) === 0);
    const m = strip({ x: 190, y: 0, more: [[-14, 240], [16, 330]] });
    E(m, RIGHT);
    m.go(.9);
    ok(
      'several at once, each where their own path crosses it',
      got(m) === 3 && m.ds.every((d, i) => Math.abs(mid(m, i)[1]) < 40),
      m.ds
        .map((d, i) =>
          mid(m, i)
            .map(v => v.toFixed(0))
            .join('/')
        )
        .join(' ')
    );
  }

  {
    const t = ring([[90, 330]]);
    t.s({ k: 'w', x: open.x, y: open.y + 300 });
    t.go(.5);
    t.s({ k: 'move', x: open.x + 60, y: open.y });
    E(t, LEFT, 0);
    t.go(.9);
    ok('the real thing: W, then E', got(t) === 1 || Math.hypot(...flew(t, 0)) > 200, got(t));
  }

  {
    const has = k => {
      const q = M.TUNE.get('CHAMPS.gimbal.kit.' + k);
      return q && [q.min, q.max];
    };
    ok('sliders for being stuck', JSON.stringify(['eCatch', 'eCatchT'].map(has)) === '[[40,90],[0.3,1.5]]');
  }
}

// other champions: attacks exactly as far apart as their attack speed says
for (const key of ['eon', 'snorkel', 'smokey']) /* not Clobber: his combo raises his speed during the fight */ {
  const t = mk({ key, at: [[key === 'clobber' ? 120 : 400, 0]] });
  t.s({ k: 'attack', id: t.d.id });
  t.go(6);
  const sw = t.ev.filter(e => (e.k === 'swing' || e.k === 'loose') && e.u === t.u);
  const g = gaps(sw).slice(3);
  const avg = (g.reduce((a, b) => a + b, 0) / g.length) * TICK;
  const want = 1 / t.w.rate(t.u);

  ok(
    `${key}: attacks ${Math.round(want * 1000)} ms apart`,
    Math.abs(avg - want) < .004,
    `measured ${(avg * 1000).toFixed(1)} ms`
  );
}

console.log(bad ? `${bad} FAILED` : 'all good');
process.exit(bad ? 1 : 0);
