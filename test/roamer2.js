/* Roamer's second kit (vKind 2): Q also fears, W is two small slams, E is a lantern an ally can take. The first kit is in roamer.js */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;
const ID = 'CHAMPS.roamer.kit.vKind';

/* him at -500, an enemy who does nothing at x, y */
function mk(x = 0, y = Y, kind = 2) {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'roamer');
  w.rules.firstWave = w.nextWave = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  for (const c of w.camps) c.next = 1e9;
  if (kind !== 2) w.set(ID, kind);
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 20; i++) {
    for (const k of 'rqwe') w.send('me', { k: 'rank', a: k });
    w.tick();
  }
  u.x = u.px = -500;
  u.y = u.py = Y;
  const d = w.hack.dummy(x, y, 'eon');
  d.max = d.hp = 9e4;
  const ev = [];
  const t = {
    w, u, d, ev,
    K: u.def.kit,
    s: (c, who = 'me') => w.send(who, c),
    go(s, f) {
      for (let i = 0; i < Math.round(s * 60); i++) {
        w.tick();
        for (const e of w.events) if (e.k === 'show') ev.push({ ...e, at: w.t });
        if (f && f()) return true;
      }
      return false;
    },
    hit: () => d.max - d.hp,
    n: s => ev.filter(e => e.s === s).length,
    at: s => (ev.find(e => e.s === s) || {}).at,
    /* a player on his side */
    pal(x, y = Y, key = 'ike', pid = 'pal') {
      const p = w.join(pid, 0, key);
      p.x = p.px = x;
      p.y = p.py = y;
      p.max = p.hp = 5000;
      return p;
    },
    lamp: () => w.zones.find(z => z.k === 'lantern' && !z.done),
    /* throws it and waits until it has landed */
    throwIt(x = 0, y = Y) {
      t.s({ k: 'e', x, y });
      t.go(.6);
      return t.lamp();
    }
  };
  t.go(.05);
  return t;
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- which kit ---------- */
{
  const t = mk(-300, Y, 1);
  ok('he starts with this kit, the first one is a switch away', mk().K.vKind === 2 && t.K.vKind === 1);
  t.s({ k: 'q', x: 0, y: Y });
  t.go(1.2);
  ok('its Q pushes and does not scare', Math.abs(t.d.x + 100) < 25 && !t.d.charm, t.d.x | 0);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(.6);
  ok('and its E is the ticket', t.w.zones.some(z => z.k === 'ticket') && !t.lamp());
}

/* ---------- Q ---------- */
{
  const t = mk(-300);
  t.s({ k: 'q', x: 0, y: Y });
  t.go(1, () => t.n('roamcathit'));
  t.go(1, () => !t.d.knock);
  const x = t.d.x;
  ok('Q pushes them back a little', Math.abs(x + 300 - t.K.qNudge) < 20, (x + 300).toFixed(0));
  const from = t.w.t;
  const left = t.d.charm && t.d.charm.left;
  ok('and scares them', !!t.d.charm && t.d.charm.fear > 0 && left > t.K.qFear * .6, left);
  t.go(2, () => !t.d.charm);
  const lasted = t.w.t - t.at('roamcathit');
  ok('the fear lasts about as long as it says', Math.abs(lasted - t.K.qFear) < .25, lasted.toFixed(2));
  const pace = (t.d.x - x) / (t.w.t - from);
  ok('they run away from him, slower than they walk', pace > 60 && pace < t.d.ms * .75 && Math.abs(t.d.y - Y) < 30, pace.toFixed(0));
  ok('Q hurts once', t.n('roamcathit') === 1 && t.hit() > 0);
}

/* ---------- W ---------- */
{
  /* somebody at his feet, and somebody where he aims */
  const t = mk(-400);
  const far = t.w.hack.dummy(0, Y, 'eon');
  far.max = far.hp = 9e4;
  t.s({ k: 'w', x: 0, y: Y });
  t.go(t.K.wWait + .15);
  const h1 = t.hit();
  ok('W: the first slam hits at his feet only', h1 > 0 && far.hp === far.max);
  ok('and slows heavily', Math.abs(t.d.slowBy - t.K.wHeavy / 100) < .01 && t.d.slow > .9, t.d.slowBy, t.d.slow);
  t.go(1.2);
  ok('the second one hits where he aimed only', far.hp < far.max && t.hit() === h1 && far.slow > 0);
  ok('each hurts the same', Math.abs(far.max - far.hp - h1) < 1, h1.toFixed(0), (far.max - far.hp).toFixed(0));
  const q = t.ev.filter(e => e.s === 'roamquake');
  ok('two slams, wGap apart', q.length === 2 && Math.abs(q[1].at - q[0].at - t.K.wGap) < .05, q.map(e => e.at.toFixed(2)).join(' '));
  ok('everyone is hurt once by each', t.n('roamshake') === 2);
  ok('both have the size of the number', q.every(e => e.r === t.K.wPit));
}
{
  const t = mk(3000);
  t.s({ k: 'w', x: 5000, y: Y });
  t.go(1);
  const z = t.ev.filter(e => e.s === 'roamquake')[1];
  ok('W past its range lands at the end of it', !!z && Math.abs(z.x - (t.u.x + t.K.wFar)) < 2, z && z.x | 0);
  const m = t.ev.filter(e => e.s === 'roamspot');
  ok('its mark is there too, once', m.length === 1 && !!z && m[0].x === z.x && m[0].y === z.y);
  ok('and is not taken away again', !t.n('roamspotoff'));
}
{
  /* the mark: there at the press, exactly where the second slam lands, whatever he does with the cursor after */
  const t = mk(3000);
  const from = t.w.t;
  t.s({ k: 'w', x: -200, y: Y + 130 });
  t.go(.04);
  const m = t.ev.find(e => e.s === 'roamspot');
  ok('the second slam is marked the moment he presses', !!m && m.at - from < .035 && !t.n('roamquake'), m && (m.at - from).toFixed(3));
  t.s({ k: 'move', x: -900, y: Y });
  t.go(1);
  const [a, b] = t.ev.filter(e => e.s === 'roamquake');
  ok('at the spot and size of the second slam', !!b && m.x === b.x && m.y === b.y && m.r === b.r && m.dx === b.dx && m.dy === b.dy && Math.hypot(m.x + 200, m.y - Y - 130) < 1);
  ok('and says when it lands', Math.abs(b.at - m.at - m.d) < .04, (b.at - m.at).toFixed(3), m.d);
  ok('only the second one is called far', b.far === 1 && !a.far);
}
{
  const t = mk(3000, Y, 1);
  t.s({ k: 'w', x: 0, y: Y });
  t.go(1);
  ok('the first kit has no mark', t.n('roamquake') === 1 && !t.n('roamspot') && !t.n('roamspotoff'));
}
for (const jolt of [null, 0]) {
  const t = mk(-400);
  if (jolt === 0) t.w.set('CHAMPS.roamer.kit.wJolt', 0);
  const far = t.w.hack.dummy(0, Y, 'eon');
  far.max = far.hp = 9e4;
  const long = [0, 0];
  t.s({ k: 'w', x: 0, y: Y });
  t.go(1.4, () => {
    [t.d, far].forEach((q, i) => (long[i] += q.stun > 0 ? 1 / 60 : 0));
  });
  if (jolt === 0) {
    ok('W with a stun of 0 stuns nobody, and still slows', !long[0] && !long[1] && t.d.slow > 0 && far.slow > 0);
  } else {
    ok('both slams stun a champion for wJolt', t.K.wJolt === .15 && long.every(s => Math.abs(s - t.K.wJolt) < .03), long.map(s => s.toFixed(3)).join(' '));
    ok('the slow goes on after it', t.d.slow > 0 && far.slow > 0 && Math.abs(far.slowBy - t.K.wHeavy / 100) < .01);
  }
}
{
  const t = mk(3000);
  t.w.tool(t.u, { k: 'pt', a: 'wave' });
  t.go(.2);
  const q = t.w.units.find(q => q.kind === 'minion' && q.team === 1);
  q.max = q.hp = 9e4;
  t.u.x = t.u.px = q.x - 80;
  t.u.y = t.u.py = q.y;
  t.s({ k: 'w', x: t.u.x + 600, y: q.y });
  let stunned = 0;
  t.go(.6, () => { stunned = Math.max(stunned, q.stun); });
  ok('minions are slowed and not stunned', q.slow > 0 && !(stunned > 0), q.slow, stunned);
}
for (const second of [0, 1]) {
  for (const [off, a, want] of [[-15, 0, 1], [15, 0, 0], [-15, Math.PI, 1], [15, Math.PI, 0], [-15, -1.5, 1], [15, -1.5, 0]]) {
    const t = mk(2500);
    const cx = second ? t.u.x + 500 : t.u.x;
    const L = t.K.wPit * Cast.quakeEdge(a) + off + t.d.r;
    t.d.x = t.d.px = cx + Math.cos(a) * L;
    t.d.y = t.d.py = Y + Math.sin(a) * L;
    t.s({ k: 'w', x: t.u.x + 500, y: Y });
    t.go(1.6);
    ok(`W slam ${second + 1} ${want ? 'reaches' : 'stops before'} them ${off} from its edge, at ${a.toFixed(1)}`, t.hit() > 0 === !!want);
  }
}
{
  const t = mk(0);
  t.s({ k: 'w', x: 0, y: Y });
  t.go(.05);
  t.u.stun = .5;
  const from = t.w.t;
  t.go(1.5);
  ok('a stun during the wind up stops both slams', !t.n('roamquake') && t.hit() === 0);
  ok('and takes the mark away at once', t.n('roamspot') === 1 && t.n('roamspotoff') === 1 && t.at('roamspotoff') - from < .06, (t.at('roamspotoff') - from).toFixed(3));
}
{
  const t = mk(3000);
  t.s({ k: 'w', x: 0, y: Y });
  t.go(.05);
  t.w.hack.hurt(t.u, 1e6);
  t.go(1);
  ok('so does his death', t.u.dead && !t.n('roamquake') && t.n('roamspotoff') === 1);
}
{
  const t = mk(3000);
  t.s({ k: 'w', x: 0, y: Y });
  t.go(.25);
  t.u.stun = .5;
  t.go(1);
  ok('a stun after the first slam stops nothing, and the mark stays', t.n('roamquake') === 2 && !t.n('roamspotoff'));
}

/* ---------- E ---------- */
{
  const t = mk(3000);
  const p = t.pal(200);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(.2);
  ok('E throws the lantern', t.n('roamlamp') === 1 && t.u.cd.e > 8);
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.05);
  ok('it has to land first', !p.leap && !t.n('roamtake'));
  t.go(1, () => p.leap);
  ok('and is taken the moment it has', !!p.leap && Math.abs(t.w.t - t.at('roamlamp') - t.K.eFly) < .06, (t.w.t - t.at('roamlamp')).toFixed(2));
  t.go(1.5, () => !p.leap);
  ok('and is pulled to beside him', gap(p, t.u) < t.u.r + p.r + 30 && p.x > t.u.x, gap(p, t.u) | 0);
  const want = 170 + .03 * t.u.max;
  ok('with a shield', Math.abs(p.shield - want) < 2, p.shield.toFixed(0), want.toFixed(0));
  ok('the lantern is used up', !t.lamp() && t.n('roamtake') === 1 && !t.n('roamlost'));
  t.go(t.K.eHold + .1);
  ok('the shield runs out', p.shield < 1, p.shield);
}
{
  const t = mk(3000);
  const p = t.pal(200);
  t.throwIt();
  const x = p.x;
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.2, () => p.leap);
  ok('an ally in reach takes it from where they are', !!p.leap && Math.abs(p.leap.x - x) < 1, p.leap && p.leap.x | 0);
}
{
  const t = mk(3000);
  const p = t.pal(900);
  t.throwIt();
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.3);
  ok('from further off they walk there first', !p.leap && p.x < 890 && !t.n('roamtake'), p.x | 0);
  t.go(4, () => p.leap);
  const at = p.x;
  ok('and take it once they are close', !!p.leap && at < t.K.eTake + p.r + 5 && at > t.K.eTake - 60, at | 0);
}
{
  const t = mk(3000);
  const p = t.pal(900);
  t.throwIt();
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.3);
  t.s({ k: 'move', x: 1200, y: Y }, 'pal');
  t.go(1.5);
  ok('another click calls it off', !t.n('roamtake') && p.x > 1100 && !!t.lamp(), p.x | 0);
}
{
  /* he walks on while they fly */
  const t = mk(3000);
  const p = t.pal(250);
  t.throwIt();
  t.s({ k: 'move', x: -1000, y: Y });
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.1);
  t.go(1.5, () => !p.leap);
  ok('they end beside him also when he walks', gap(p, t.u) < t.u.r + p.r + 35, gap(p, t.u) | 0);
}
{
  /* right beside him: no jump */
  const t = mk(3000);
  const p = t.pal(-400);
  t.throwIt(-300);
  t.s({ k: 'grab', x: -300, y: Y }, 'pal');
  t.go(1);
  ok('somebody beside him stays there and gets the shield', Math.abs(p.x + 400) < 5 && p.shield > 100, p.x | 0);
}
{
  /* over a wall: looks for one with free street on both sides */
  const t = mk(3000);
  const free = (x, y) => { const q = t.w.free(x, y); return Math.hypot(q.x - x, q.y - y) < 1; };
  let found = null;
  for (let y = 600; y < 3600 && !found; y += 60) {
    for (let x = -3000; x < 3000 && !found; x += 60) {
      const pts = [0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600].map(d => free(x + d, y));
      if (pts[0] && pts[1] && pts[9] && pts[10] && pts.slice(3, 7).every(v => !v)) found = { x, y };
    }
  }
  ok('the map has a wall to try', !!found);
  if (found) {
    const { x, y } = found;
    t.u.x = t.u.px = x;
    t.u.y = t.u.py = y;
    const p = t.pal(x + 600, y);
    t.throwIt(x + 540, y);
    let inside = 0;
    t.s({ k: 'grab', x: x + 540, y }, 'pal');
    t.go(1.5, () => { if (p.leap && !free(p.x, p.y)) inside++; return inside && !p.leap; });
    ok('pulled over the wall', inside > 3 && gap(p, t.u) < 220 && free(p.x, p.y), inside, gap(p, t.u) | 0);
  }
}
{
  const t = mk(3000);
  const p = t.pal(200);
  const q = t.pal(100, Y + 150, 'smokey', 'pal2');
  t.throwIt();
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.s({ k: 'grab', x: 0, y: Y }, 'pal2');
  t.go(1.5);
  ok('only the first ally gets it', t.n('roamtake') === 1 && p.shield > 0 && !(q.shield > 0) && Math.abs(q.x - 100) < 5, q.x | 0);
}
{
  const t = mk(3000);
  const foe = t.w.join('foe', 1, 'ike');
  foe.x = foe.px = 150;
  foe.y = foe.py = Y;
  t.throwIt();
  t.s({ k: 'grab', x: 0, y: Y }, 'foe');
  t.s({ k: 'grab', x: 0, y: Y });
  t.go(1);
  ok('no enemy can take it, and he cannot himself', !t.n('roamtake') && !!t.lamp() && Math.abs(foe.x - 150) < 5 && Math.abs(t.u.x + 500) < 5, foe.x | 0, t.u.x | 0);
}
{
  const t = mk(3000);
  t.throwIt();
  t.go(t.K.eStay - .6);
  ok('unused, it is there until its time is up', !!t.lamp());
  t.go(.7);
  ok('and then goes out', !t.lamp() && t.n('roamlost') === 1, t.n('roamlost'));
}
{
  const t = mk(3000);
  t.throwIt();
  t.u.x = t.u.px = -t.K.eLeash - 200;
  t.go(.2);
  ok('it goes out when he is too far away', !t.lamp() && t.n('roamlost') === 1);
}
{
  const t = mk(3000);
  const p = t.pal(200);
  t.throwIt();
  t.w.hack.hurt(t.u, 1e6);
  t.go(.2);
  ok('it goes out when he dies', t.u.dead && !t.lamp());
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.5);
  ok('and nobody can take it then', !p.leap && !t.n('roamtake'));
}
{
  const t = mk(3000);
  const p = t.pal(200);
  t.throwIt();
  p.stun = .5;
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.4);
  ok('a stunned ally cannot take it', !t.n('roamtake') && !p.leap);
  t.go(.4);
  ok('their click counts the moment the stun is over', t.n('roamtake') === 1);
}
{
  /* the click comes while they still stand still after an ability */
  const t = mk(3000);
  const p = t.pal(200);
  t.throwIt();
  p.rest = .3;
  t.s({ k: 'grab', x: 0, y: Y }, 'pal');
  t.go(.2);
  const early = t.n('roamtake');
  t.go(.3);
  ok('a click while they are busy waits', !early && t.n('roamtake') === 1);
}
{
  /* a second one takes the place of the first */
  const t = mk(3000);
  t.throwIt(0);
  t.u.cd.e = 0;
  t.throwIt(-100, Y + 200);
  ok('only one lantern at a time', t.w.zones.filter(z => z.k === 'lantern' && !z.done).length === 1);
}

/* ---------- bots ---------- */
{
  const t = mk(3000);
  const p = t.w.hack.dummy(200, Y, 'ike');
  p.team = 0;
  t.throwIt();
  t.go(2.5);
  ok('somebody of his team who only stands there takes it by themselves', t.n('roamtake') === 1 && gap(p, t.u) < 200);
}
{
  /* an ally bot in trouble. The enemy is on its other side */
  const t = mk(1100);
  const b = t.w.addBot(0, 'ike', { mode: 'fight', level: 18, x: 300, y: Y });
  b.hp = b.max * .25;
  t.s({ k: 'e', x: 100, y: Y });
  t.go(2.5, () => t.n('roamtake'));
  ok('a hurt ally bot takes it', t.n('roamtake') === 1);
}
{
  const t = mk(3000);
  t.w.units = t.w.units.filter(q => q !== t.d);
  t.w.champs = t.w.champs.filter(q => q !== t.d);
  t.u.max = t.u.hp = 9e5;
  t.u.x = t.u.px = 0;
  const b = t.w.addBot(1, 'roamer', { mode: 'fight', skill: 'hard', level: 18, x: 330, y: Y });
  const pal = t.w.addBot(1, 'ike', { mode: 'still', level: 18, x: 900, y: Y });
  b.max = b.hp = 9e5;
  pal.max = 9e5;
  const all = ['roamcats', 'roamquake', 'roamchain', 'roamlamp'];
  t.go(150, () => { pal.hp = pal.max * .3; if (gap(b, t.u) > 900) { b.x = b.px = 330; b.y = b.py = Y; } /* with a hurt friend it likes to keep away, which is not what this is about */ return all.every(t.n); });
  ok('a bot uses Q, W, R, and E for a hurt friend', all.every(t.n), all.map(s => s + ' ' + t.n(s)).join(', '));
}
{
  const t = mk(300);
  const b = t.w.addBot(1, 'roamer', { mode: 'fight', skill: 'hard', level: 18, x: -100, y: Y });
  t.u.max = t.u.hp = b.max = b.hp = 9e5;
  t.go(20);
  ok('and never without a friend who needs it', !t.n('roamlamp') && t.n('roamquake') > 0, t.n('roamlamp'));
}
