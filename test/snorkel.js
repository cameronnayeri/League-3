// Snorkel's mark (two Qs) and her net (E, then one long, big attack)
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;

const mk = (x = -400, level = 9) => {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'snorkel');
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (const b of w.units) if (b.kind === 'building') b.range = 0;
  for (let i = 1; i < level; i++) w.hack.level(u);
  u.rank = { q: Math.min(5, level), w: 1, e: Math.min(5, level), r: 1 };
  u.x = u.px = x;
  u.y = u.py = Y;
  const d = w.hack.dummy(0, Y, 'clobber');
  d.post = { x: 0, y: Y };
  d.def = Object.assign({}, d.def, { armor: 0, arG: 0 });
  d.armor = 0;
  d.max = d.hp = 1e6;
  const ev = [];
  const t = {
    w,
    u,
    d,
    ev,
    n: s => ev.filter(e => e === s).length,
    hit: () => d.max - d.hp,
    s: c => w.send('me', c),
    go(s) {
      for (let i = 0; i < Math.round(s * 60); i++) {
        w.tick();
        for (const e of w.events) if (e.u === u) ev.push(e.s || e.k);
      }
    }
  };
  t.go(.1);
  t.s({ k: 'stop' });
  return t;
};
const near = (a, b) => Math.abs(a - b) < 1.5;
const Q = (t, x = 0, y = Y) => {
  t.s({ k: 'q', x, y });
  t.go(.7);
};

{
  const t = mk();
  Q(t);
  const one = t.hit();
  ok('the first Q leaves a mark', t.d.snQ && t.d.snQ.by === t.u.id && t.n('pqmark') === 1, one.toFixed(0));
  Q(t);
  ok('the second pops it, and both together do double', near(t.hit(), one * 4) && !t.d.snQ && t.n('pqpop') === 1, t.hit().toFixed(0));
  t.go(5);
  const h = t.hit(); // the dummy heals when left alone
  Q(t);
  ok('the next first Q is a normal one', near(t.hit() - h, one) && t.n('pqpop') === 1);
}
{
  const t = mk();
  Q(t, -400, Y + 900);
  Q(t);
  ok('without a mark the second Q is a normal one', t.hit() > 0 && !t.d.snQ && !t.n('pqpop'), t.hit().toFixed(0));
}
{
  const t = mk();
  Q(t);
  Q(t, -400, Y + 900);
  ok('a miss leaves the mark there', !!t.d.snQ);
  t.go(4);
  ok('until it runs out', !t.d.snQ && t.n('pqgone') === 1);
}
{
  const t = mk(-700);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(1.1);
  const h = t.hit();
  const x = t.u.x;
  ok('the net gives her more reach on them alone', t.d.snE && t.w.rangeTo(t.u, t.d) > 1000 && t.w.rangeTo(t.u, t.w.units.find(q => q !== t.d && q.team === 1)) === 525);
  t.s({ k: 'attack', id: t.d.id });
  while (!t.n('pabig') && t.u.x === x) t.go(1 / 60);
  ok('the big attack leaves from where she stands', t.n('pabig') === 1 && t.u.x === x && !t.d.snE, x.toFixed(0));
  t.s({ k: 'stop' });
  t.go(1);
  ok('and does twice her damage', near(t.hit() - h, t.u.ad * 2) && t.n('pabighit') === 1, (t.hit() - h).toFixed(0), 'normal', t.u.ad);
  t.u.x = t.u.px = -400;
  t.s({ k: 'attack', id: t.d.id });
  t.go(.8);
  ok('only once', t.n('pabig') === 1 && t.hit() - h < t.u.ad * 3.1);
}
{
  const t = mk(-700);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(1.1);
  const x = t.u.x;
  t.s({ k: 'amove', x: 0, y: Y });
  while (!t.n('pabig') && t.u.x === x) t.go(1 / 60);
  ok('an attack move picks the netted one too', t.n('pabig') === 1 && t.u.x === x);
}
for (const [len, back] of [[610, 375], [900, 200]]) {
  /* step back until the net misses: from the last spot where it hits, the big attack must reach without a step */
  let best = null;
  for (let far = len; far < len + 200; far += 5) {
    const t = mk(-far);
    t.w.set('CHAMPS.snorkel.kit.eLen', len);
    t.w.set('CHAMPS.snorkel.kit.eBack', back);
    t.s({ k: 'e', x: 0, y: Y });
    t.go(1.3);
    if (t.d.snE) best = { t, far };
  }
  const { t, far } = best;
  const gap = Math.hypot(t.u.x - t.d.x, t.u.y - t.d.y);
  const range = t.w.rangeTo(t.u, t.d);
  const spare = range + t.u.r + t.d.r - gap;
  const x = t.u.x;
  t.s({ k: 'attack', id: t.d.id });
  while (!t.n('pabig') && t.u.x === x) t.go(1 / 60);
  ok('the big attack reaches after the furthest net hit, E range ' + len, t.n('pabig') === 1 && t.u.x === x && spare >= 50 && spare < 90, 'hit from', far, 'apart', gap.toFixed(0), 'range', range.toFixed(0), 'to spare', spare.toFixed(0));
}
{
  /* she shoots straight ahead, the enemy is so far in front of her and so far to the side */
  const nets = (far, side) => {
    const t = mk(-far);
    t.d.y = t.d.py = t.d.post.y = Y + side;
    t.s({ k: 'e', x: 0, y: Y });
    t.go(1.2);
    return !!t.d.snE;
  };
  ok('the net catches as far as it shows', nets(700, 0) && !nets(740, 0));
  ok('and as wide', nets(400, 115) && nets(400, -115) && !nets(400, 135));
}
{
  const t = mk(-700);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(5);
  ok('unused, it runs out', !t.d.snE && t.n('penetgone') === 1 && t.w.rangeTo(t.u, t.d) === 525);
}
{
  const t = mk(-500);
  t.s({ k: 'e', x: 0, y: Y });
  t.go(.8);
  Q(t);
  const both = !!t.d.snQ && !!t.d.snE;
  t.d.hp = 1;
  t.s({ k: 'attack', id: t.d.id });
  t.go(1);
  ok('dying takes both off', both && t.d.dead && !t.d.snQ && !t.d.snE);
}
{
  const t = mk();
  t.w.leave(t.u);
  const b = t.w.addBot(0, 'snorkel', { level: 9, x: -450, y: Y });
  b.max = b.hp = 9e6;
  const seen = {};
  for (let i = 0; i < 60 * 60; i++) {
    t.w.tick();
    if (i % 300 === 0) {
      b.x = b.px = -450;
      b.y = b.py = Y;
    }
    for (const e of t.w.events) if (e.u === b && e.s) seen[e.s] = (seen[e.s] || 0) + 1;
  }
  ok('a bot pops marks and uses the big attack', seen.pqpop > 3 && seen.pabig > 1, JSON.stringify(seen));
}
// the whole combo without items: E, big attack, Q, Q, against a Clobber of the same level
for (const L of [1, 3, 6, 9, 13, 18]) {
  const ranks = L === 1 ? [1, 0] : L === 3 ? [1, 1] : L === 6 ? [3, 1] : L === 9 ? [5, 1] : L === 13 ? [5, 5] : [5, 5];
  const t = mk(-400, L);
  Object.assign(t.u.rank, { q: ranks[0], e: ranks[1] });
  const c = M.World(MAPS.city).num.CHAMPS.clobber;
  const arm = c.armor + c.arG * (L - 1);
  const hp = c.hp + c.hpG * (L - 1);
  const K = (v, s) => (v * s).toFixed(0);
  Q(t);
  Q(t);
  const q = t.hit();
  let e = 0;
  if (ranks[1]) {
    t.go(1);
    t.s({ k: 'e', x: 0, y: Y });
    t.go(1);
    t.s({ k: 'attack', id: t.d.id });
    t.go(.3);
    t.s({ k: 'stop' });
    t.go(.7);
    e = t.hit() - q;
  }
  const cut = 100 / (100 + arm);
  console.log(`level ${L}: Q+Q ${K(q, 1)}, E and big attack ${K(e, 1)}, all ${K(q + e, 1)}; after armor ${K(q + e, cut)} of ${hp} health (${K((q + e) * cut / hp, 100)}%), Q+Q alone ${K(q * cut / hp, 100)}%`);
}

/* her passive: whoever she hits is Revealed */
{
  const t = mk();
  t.s({ k: 'attack', id: t.d.id });
  t.go(1);
  t.s({ k: 'stop' });
  ok('a hit makes a champion wet and Revealed', t.d.wetT > 1.5 && t.d.revT > 1.5 && t.d.revT <= 3, t.d.revT);
  t.w.bare[0] = false;
  t.d.post = null;
  t.d.x = t.d.px = 1500;
  t.d.y = t.d.py = -1500;
  t.w.tick();
  ok('her team sees them in the dark', !t.w.lit(0, t.d.x, t.d.y) && t.w.sees(0, t.d));
  t.go(3.1);
  ok('and no longer after 3 s', !(t.d.revT > 0) && !t.w.sees(0, t.d));
}
