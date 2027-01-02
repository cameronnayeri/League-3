// Snorkel's mark (two Qs) and her net (E, then one long, big attack)
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;

const mk = (x = -400, level = 9) => {
  const w = M.World(MAPS.city);
  w.set('CHAMPS.snorkel.kit.vKind', 1); // her first kit. mk2 below takes the second, the one she starts with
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
  t.go(1.1);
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

/* her second kit (vKind 2): any ability marks, the next one brings bonus damage, and W is a puddle to slip on */
const mk2 = (x = -400) => {
  const t = mk(x);
  t.w.set('CHAMPS.snorkel.kit.vKind', 2); // this works out everybody's health again
  t.d.max = t.d.hp = 1e6;
  t.d.armor = 0;
  return t;
};
const bonus = t => t.u.def.kit.pDmg + t.u.def.kit.pUp * (t.u.level - 1) + t.u.def.kit.pAd / 100 * t.u.ad;
const W = (t, x = 0, y = Y) => {
  t.s({ k: 'w', x, y });
  t.go(1);
};
const stroll = (t, x, y = Y) => (t.d.post = { x, y });
/* somebody who walks: a real champion on the other side */
const foe = (t, x, y) => {
  t.d.x = t.d.px = 3000;
  t.d.post = { x: 3000, y: Y };
  const f = t.w.join('foe', 1, 'clobber');
  f.x = f.px = x;
  f.y = f.py = y;
  f.max = f.hp = 1e6;
  return f;
};
{
  const t = mk2();
  Q(t);
  const one = t.hit();
  ok('second kit: the first Q marks and hits like always', !!t.d.snQ && t.n('pqmark') === 1);
  Q(t);
  ok('the second Q uses the mark up for the bonus', near(t.hit(), one * 2 + bonus(t)) && !t.d.snQ && t.n('pqpop') === 1, t.hit().toFixed(0), 'bonus', bonus(t).toFixed(0));
  ok('nobody is Revealed or wet by it', !(t.d.revT > 0) && !(t.d.wetT > 0));
}
{
  const t = mk2();
  t.s({ k: 'e', x: 0, y: Y });
  t.go(1);
  const e = t.hit();
  ok('E marks too', !!t.d.snQ && !!t.d.snE);
  t.s({ k: 'attack', id: t.d.id });
  t.go(.3);
  t.s({ k: 'stop' });
  t.go(.5);
  ok('a basic attack leaves the mark alone', !!t.d.snQ && t.hit() > e);
  Q(t);
  ok('E, then Q uses it up', !t.d.snQ && t.n('pqpop') === 1);
}
{
  const t = mk2();
  t.s({ k: 'r', x: 0, y: Y });
  t.go(1.3);
  ok('R: the first shot marks', t.n('pqmark') === 1 && !t.n('pqpop') && !!t.d.snQ);
  t.s({ k: 'r', x: 0, y: Y });
  t.go(1);
  ok('the second uses the mark up', t.n('pqpop') === 1 && !t.d.snQ && !t.u.st && t.u.cd.r > 40);
}
{
  const t = mk2();
  const f = foe(t, 100, Y);
  Object.assign(t.d, { x: 0, px: 0, post: { x: 0, y: Y } });
  t.go(.1);
  Q(t);
  const one = !!t.d.snQ && !f.snQ;
  t.s({ k: 'r', x: 0, y: Y });
  t.go(.5);
  ok('the first R shot leaves a mark on everyone it hits, also right after using one up', one && t.n('pqpop') === 1 && t.d.snQ && t.d.snQ.t > 3 && f.snQ && f.snQ.t > 3);
}
{
  const t = mk2();
  W(t);
  const h = t.hit();
  ok('W hits where it lands, once, and marks', near(h, 50 + .5 * t.u.ad) && !!t.d.snQ && t.n('pwland') === 1, h.toFixed(0));
  t.go(1.2);
  ok('standing still in the puddle is safe', !(t.d.stun > 0) && !t.n('pwslip'));
  const z = t.w.zones.find(q => q.k === 'slip');
  ok('it is still there', !!z);
  t.go(2);
  ok('and gone after 3 s', !t.w.zones.some(q => q.k === 'slip'));
}
{
  const t = mk2();
  const f = foe(t, 0, Y);
  W(t);
  t.w.send('foe', { k: 'move', x: 600, y: Y });
  t.go(.05);
  ok('whoever moves in it slips and is stunned', f.stun > .8 && f.stun <= 1 && t.n('pwslip') === 1, f.stun);
  ok('the slip does not set off the mark of the same W', !!f.snQ && !t.n('pqpop'));
  t.go(1.1);
  t.w.send('foe', { k: 'move', x: 600, y: Y });
  t.go(.8);
  ok('only once for each puddle', t.n('pwslip') === 1 && f.x > 200, f.x);
}
{
  const t = mk2();
  const f = foe(t, 420, Y);
  W(t);
  const h = f.hp;
  ok('outside of it nothing happens', f.hp === f.max && !f.snQ);
  t.w.send('foe', { k: 'move', x: -100, y: Y });
  t.go(.9);
  ok('walking into it is a slip as well, and marks', t.n('pwslip') === 1 && f.stun > 0 && !!f.snQ && f.hp === h, f.x);
}
{
  const t = mk2();
  const f = foe(t, 0, Y);
  t.w.send('foe', { k: 'move', x: 60, y: Y });
  W(t, 60);
  t.go(1);
  ok('whoever stops in time is safe', !t.n('pwslip') && !(f.stun > 0));
}
{
  const t = mk2();
  t.w.leave(t.u);
  const f = foe(t, 0, Y);
  const b = t.w.addBot(0, 'snorkel', { level: 9, x: -450, y: Y });
  b.max = b.hp = 9e6;
  const seen = {};
  for (let i = 0; i < 60 * 60; i++) {
    t.w.tick();
    if (i % 200 === 0) t.w.send('foe', { k: 'move', x: Math.random() * 500, y: Y });
    if (i % 300 === 0) Object.assign(b, { x: -450, px: -450, y: Y, py: Y });
    for (const e of t.w.events) if (e.u === b && e.s) seen[e.s] = (seen[e.s] || 0) + 1;
  }
  ok('a bot plays the second kit', seen.pwlob > 2 && seen.pqpop > 3 && !seen.pw, JSON.stringify(seen));
}
{
  const T = require('../public/tips.js');
  const t = mk2();
  const cool = (u, k) => t.u.def.cd[k][0];
  const p = T.get(t.u, 'passive', cool);
  const w = T.get(t.u, 'w', cool);
  ok('the cards tell the second kit', p.name === 'Soaked' && w.name === 'Wet floor' && w.reach === 850 && !w.rows.some(r => /slow/i.test(r.n)) && w.rows.some(r => r.n === 'Stun' && r.v.length === 5), w.rows.map(r => r.n).join(', '));
  ok('she starts with it', M.World(MAPS.city).num.CHAMPS.snorkel.kit.vKind === 2);
  t.w.set('CHAMPS.snorkel.kit.vKind', 1);
  const w1 = T.get(t.u, 'w', cool);
  ok('and the first one is as it was', T.get(t.u, 'passive', cool).name === 'Goggles' && w1.name === 'No running!' && w1.rows.map(r => r.n).join() === 'Reaches,Slow at rank 1,Slow each rank after,Slow lasts,Mana cost,Cooldown' && w1.reach === 450, w1.rows.map(r => r.n).join());
}
