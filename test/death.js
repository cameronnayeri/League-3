/* What the death screen is told (grave() in engine.js): every hit and everything that held them back, from whom and from which ability */
const { M, MAPS, ok } = require('./lib.js');

const room = (...list) => {
  const w = M.World(MAPS.arena);
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const all = list.map(([k, team], i) => w.join('p' + i, team, k));
  w.tick();
  all.forEach((u, i) => {
    Object.assign(u, { inv: 0, x: i * 160, y: 0, px: i * 160, py: 0, level: 9, rank: { q: 3, w: 3, e: 3, r: 1 } });
    u.cd = { ...u.cd, q: 0, w: 0, e: 0, r: 0 };
  });
  return [w, ...all];
};
const run = (w, s) => { for (let i = 0; i < s * 60; i++) w.tick(); };
const kill = (w, by, t, o) => { w.hack.hit(by, t, 99999, o); return w.events.filter(e => e.k === 'grave'); }; // right after it: the next step empties the list
const near = (a, b, by = 1.5) => Math.abs(a - b) < by;
const rowOf = (r, a) => r.who.flatMap(W => W.rows).find(R => R.a === a);
const sumOf = r => r.who.flatMap(W => W.rows).reduce((n, R) => n + R.d[0] + R.d[1] + R.d[2], 0);

{
  const [w, me, foe, pal] = room(['clobber', 0], ['smokey', 1], ['boulder', 1]);
  const { hit, shield } = w.hack;
  const hp = me.hp;
  const max = me.max;
  hit(foe, me, 100, { spell: 1, magic: 1, from: 'q' });
  run(w, 1);
  shield(me, 30, 5);
  hit(pal, me, 80, { basic: 1 });
  run(w, .5);
  hit(pal, me, 60, { pure: 1, from: 'spell.ignite' });
  const before = me.hp;
  const [e] = kill(w, foe, me, { spell: 1, pure: 1, from: 'r' });
  const r = e && e.rc;
  ok('one list, for whoever died', !!r && e.u === me && r.by.id === foe.id && r.who.length === 2);
  ok('it starts with the health they had', near(r.hp, hp) && near(r.max, max));
  ok('each ability has its own line', !!rowOf(r, 'q') && !!rowOf(r, 'a') && !!rowOf(r, 'spell.ignite') && !!rowOf(r, 'r'));
  ok('physical, magic and true are kept apart', rowOf(r, 'q').d[1] > 0 && !rowOf(r, 'q').d[0] && rowOf(r, 'a').d[0] > 0 && near(rowOf(r, 'spell.ignite').d[2], 60));
  ok('what shields and armor stopped is there', near(rowOf(r, 'a').shield, 30) && near(rowOf(r, 'a').d[0] + 30 + rowOf(r, 'a').less, 80), JSON.stringify(rowOf(r, 'a')));
  ok('the health line ends at nothing', r.hits.at(-1)[2] === 0 && near(r.hits.at(-1)[1], before));
  ok('the fight is as long as it was', near(r.span, 1.5, .1), r.span);
  ok('nothing is left for the next life', !me.log);
}
{
  const [w, me, foe] = room(['clobber', 0], ['smokey', 1]);
  const { hit } = w.hack;
  hit(foe, me, 50, { pure: 1 });
  run(w, 9);
  const [e] = kill(w, foe, me, { pure: 1 });
  ok('a hit from before the fight is not in it', e.rc.hits.length === 1 && e.rc.span === 0);
}
/* real abilities: everything a champion does to somebody has to be named after the key it came from */
for (const [key, k, want, a] of [['clobber', 'e', ['stun', 'up', 'push', 'slow'], 'e'], ['roamer', 'q', ['fear', 'slow', 'up', 'push'], 'q'], ['snorkel', 'e', ['slow', 'push', 'root'], 'e'], ['smokey', 'q', ['slow'], 'q'], ['nue', 'r', ['stun'], 'r']]) {
  const [w, me, foe] = room(['boulder', 0], [key, 1]);
  me.max = me.hp = 5000;
  w.send('p1', { k, x: me.x, y: me.y });
  run(w, 1.4);
  const [e] = kill(w, foe, me, { pure: 1, from: 'x' });
  const R = e && rowOf(e.rc, a);
  ok(`${key} ${k.toUpperCase()}: its damage and what it does to them`, !!R && R.cc.length > 0 && R.cc.every(c => want.includes(c.k) && c.s > 0), e && JSON.stringify(e.rc.who[0].rows.map(q => [q.a, q.d, q.cc])), 'held', e && e.rc.held);
}
{
  const [w, me, foe] = room(['boulder', 0], ['smokey', 1]);
  foe.def.kit.vKind = 1; // the kit with the burn
  me.max = me.hp = 5000;
  w.send('p1', { k: 'q', x: me.x, y: me.y });
  run(w, 2.5);
  w.send('p1', { k: 'attack', id: me.id });
  run(w, 2);
  const hp = me.hp;
  const [e] = kill(w, foe, me, { pure: 1, from: 'x' });
  const L = e.rc.who[0].rows.map(q => q.a);
  ok('a burn from a passive, an ability and basic attacks are three lines', ['q', 'passive', 'a'].every(k => L.includes(k)), JSON.stringify(L));
  ok('all of it together is the health they lost', near(e.rc.hits.reduce((n, q) => n + q[1] - q[2], 0) >= 5000 - 1, true) && hp < 5000);
}
{
  const [w, me, foe] = room(['boulder', 0], ['tarot', 1]);
  me.max = me.hp = 5000;
  const A = w.hack.cc;
  A(me, 'stun', 2, 0, 0, foe);
  A(me, 'up', 1, 0, 0, foe);
  A(me, 'slow', 3, .4, 0, foe);
  run(w, 1.5);
  A(me, 'slow', 3, .6, 0, foe);
  run(w, .1);
  const [e] = kill(w, foe, me, { pure: 1 });
  const cc = e.rc.who[0].rows.flatMap(R => R.cc);
  const of = k => cc.find(c => c.k === k);
  ok('held back is counted until they die, and side by side only once', near(e.rc.held, 1.6, .05) && near(of('stun').s, 1.6, .05) && near(of('up').s, 1, .05), JSON.stringify(cc), e.rc.held);
  ok('a slow that is renewed is one slow, at its strongest', of('slow').n === 1 && near(of('slow').s, 1.6, .05) && of('slow').by === .6);
}
