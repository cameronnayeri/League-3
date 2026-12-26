/* Nue: the Q lunge and bite, the W that shakes off slows, and the R leap */
const { M, MAPS, ok } = require('./lib.js');

const Y = 2130;

const mk = () => {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'nue');
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 18; i++) w.hack.level(u);
  for (let i = 0; i < 40; i++) {
    for (const k of ['r', 'q', 'w', 'e'])
      if (w.canRank(u, k)) {
        w.send('me', {k:'rank',a:k});
        w.tick();
      }
  }
  u.x = u.px = -500;
  u.y = u.py = Y;
  const d = w.hack.dummy(0, Y, 'clobber');
  d.post = {x:0,y:Y};
  d.max = d.hp = 90000;
  u.ev = [];
  const go = s => {
    for (let i = 0; i < s * 60; i++) {
      w.tick();
      u.ev.push(...w.events.map(e => e.k + (e.s ? ':' + e.s : '')));
    }
  };
  go(.1);
  return { w, u, d, go, ev: u.ev, s: c => w.send('me', c), hit: () => d.max - d.hp };
};

let t = mk();
t.u.x = t.u.px = -330;
t.go(.05);
t.u.hp = t.u.max / 2;
const hp0 = t.u.hp;
t.s({k:'q',x:0,y:Y});
t.go(.1);
ok('Q coils first', t.u.x === -330 && !!t.u.cast);
t.go(.45);
ok('Q lunges into the champion and bites', t.ev.includes('show:bite') && t.hit() > 0 && t.d.root > 0, t.hit() | 0);
ok('the bite heals him', t.u.hp > hp0, (t.u.hp - hp0) | 0);
ok('and he stops at them', Math.abs(t.u.x - t.d.x) < t.u.r + t.d.r + 40, (t.d.x - t.u.x) | 0);

t = mk();
t.d.x = t.d.px = t.d.post.x = 1500;
t.go(.05);
t.s({k:'q',x:0,y:Y});
t.go(1.2);
ok(
  'Q with nobody in the way goes the full length, then slides on',
  !t.ev.includes('show:bite') && t.ev.includes('show:skid') && t.u.x + 500 > 370 && t.u.x + 500 < 500,
  (t.u.x + 500) | 0
);

t = mk();
t.u.x = t.u.px = -150;
t.go(.05);
const h0 = t.hit();
t.s({k:'w',x:0,y:Y});
t.go(.45);
ok('W does not stop him', !t.u.cast && !(t.u.rest > 0));
ok('W hurts enemies around him', t.hit() > h0, (t.hit() - h0) | 0);
ok('and works him up', t.u.wT > 0);
ok('it no longer slows their attacks', !(t.d.dull > 0));

t = mk();
t.d.x = t.d.px = t.d.post.x = 1500;
t.go(.05);
t.s({k:'q',x:0,y:Y});
t.go(.8);
ok('a missed Q slows him', t.u.slow > 0 && t.u.slowBy > 0, t.u.slow.toFixed(2));
t.go(1);
ok('for a second', !(t.u.slow > 0));

t = mk();
t.u.x = t.u.px = -150;
t.u.slow = 2;
t.u.slowBy = .5;
t.go(.05);
t.s({k:'w',x:0,y:Y});
t.go(.05);
ok('W shakes off slows', !(t.u.slow > 0));
ok('and speeds him up for a moment', t.w.speed ? t.w.speed(t.u) > t.u.ms : t.u.wFastT > 0);
t.go(1.5);
ok('then the speed wears off', !(t.u.wFastT > 0));

t = mk();
t.s({k:'r',x:0,y:Y});
t.go(.2);
ok('R: he crouches first', !t.u.leap && !!t.u.cast && !(t.u.z > 0));
t.go(.3);
ok('then nothing can touch him in the sky', t.u.inv > 0 && t.u.z > 400, t.u.z | 0);
t.go(.15);
ok('he hangs up there for a moment', t.u.z > 400, t.u.z | 0);
t.go(.4);
ok(
  'and crashes down, stunning',
  t.ev.includes('show:thunder') && t.d.stun > 0 && t.hit() > 0 && !(t.u.z > 0),
  t.hit() | 0
);

t = mk();
t.u.x = t.u.px = -300;
t.go(.05);
t.s({k:'e',x:0,y:Y});
t.go(.08);
ok('E: the tail cocks first, a circle shows where', t.hit() === 0 && t.w.zones.some(z => !z.done && Math.abs(z.x) < 5));
t.go(.3);
ok('then stings the spot and stuns', t.hit() > 0 && t.d.stun > 0, t.hit() | 0);

t = mk();
t.u.x = t.u.px = -300;
t.go(.05);
t.s({ k: 'e', x: -300, y: Y + 300 });
t.go(.5);
ok('E on a spot away from someone misses them', t.hit() === 0);

/* how long until it lands on somebody that far away */
const lands = d => {
  const q = mk();
  q.u.x = q.u.px = -d;
  q.go(.05);
  q.s({ k: 'e', x: 0, y: Y });
  let n = 0;
  while (q.hit() === 0 && n < 60) {
    q.go(1 / 60);
    n++;
  }
  return n / 60;
};
const near = lands(170);
const mid = lands(290);
const far = lands(415);
ok('E lands later the further away the spot is', near < mid - .05 && mid < far - .05 && far < .4, [near, mid, far].map(v => v.toFixed(2)).join(' '));

/* minions on his way. Both stand still, so only Q can hurt them */
const pack = (...spots) => {
  const q = mk();
  q.m = spots.map(([x, y]) => {
    const m = q.w.hack.dummy(x, Y + y, 'clobber');
    m.kind = 'minion';
    m.stun = 99;
    q.w.champs.splice(q.w.champs.indexOf(m), 1);
    m.max = m.hp = 90000;
    return m;
  });
  q.d.x = q.d.px = q.d.post.x = 1500;
  q.lost = i => q.m[i].max - q.m[i].hp;
  return q;
};
t = pack([-300, 0], [-250, 20], [-300, 400]);
t.go(.05);
t.s({ k: 'q', x: 0, y: Y });
t.go(1);
ok('Q hurts every minion on the way', t.lost(0) > 100 && t.lost(1) > 100, `${t.lost(0) | 0} ${t.lost(1) | 0}`);
ok('once each', Math.abs(t.lost(0) - t.lost(1)) < 1);
ok('and not the one beside it', t.lost(2) === 0);
ok('hitting only minions is no miss', !(t.u.slow > 0) && !t.ev.includes('show:skid') && t.u.x + 500 > 300, (t.u.x + 500) | 0);

t = pack([-400, 0]);
t.d.x = t.d.px = t.d.post.x = -250;
t.go(.05);
t.s({ k: 'q', x: 0, y: Y });
t.go(1);
ok('a minion in front does not save the champion behind it', t.lost(0) > 0 && t.d.hp < t.d.max && t.ev.includes('show:bite'));

const slash = worked => {
  const q = pack([-350, 100], [-650, 0], [-150, 0]);
  q.d.x = q.d.px = q.d.post.x = -360;
  q.d.y = q.d.py = q.d.post.y = Y - 40;
  q.go(.05);
  if (worked) q.u.wT = 5;
  q.s({ k: 'attack', id: q.d.id });
  for (let i = 0; i < 90 && q.hit() === 0; i++) q.go(1 / 60);
  return q;
};
t = slash(0);
ok('a normal attack hits only one', t.hit() > 0 && t.lost(0) === 0, t.hit() | 0);
t = slash(1);
ok('while W lasts an attack hits everyone in front of him', t.hit() > 0 && t.lost(0) > 0, `${t.hit() | 0} ${t.lost(0) | 0}`);
ok('not behind him and not out of reach', t.lost(1) === 0 && t.lost(2) === 0);
ok('and counts once for Frenzy', t.u.force === 1, t.u.force);
