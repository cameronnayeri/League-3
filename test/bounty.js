/* bounties and shutdowns, and more experience for whoever is behind */
const { M, MAPS, ok } = require('./lib.js');
const near = (a, b, d = .01) => Math.abs(a - b) <= d;

/* three against three that stand still, without minions, and no gold by itself */
function match(n = 3) {
  const w = M.World(MAPS.lane);
  w.opt.waves = false;
  w.num.rules.trickle = 0;
  const T = [0, 1].map(t => Array.from({ length: n }, (_, i) => w.join(`p${t}${i}`, t, ['eon', 'clobber', 'snorkel'][i])));
  w.tick();
  const kill = (a, t) => {
    w.events.length = 0;
    const g = a ? a.gold : 0;
    w.hack.strike(a, t);
    const ev = w.events.slice();
    t.dead = false;
    t.hp = t.max;
    t.respawn = 0;
    return { got: a ? a.gold - g : 0, ev, slain: ev.find(e => e.k === 'slain'), wanted: ev.find(e => e.k === 'wanted') };
  };
  return { w, A: T[0], B: T[1], kill };
}

{
  const { w, A, B, kill } = match();
  const r = [];
  const shown = [];
  for (let i = 0; i < 7; i++) {
    const k = kill(A[0], B[i % 3]);
    r.push(k.got);
    shown.push(w.bounty(A[0]));
    if (i === 0) ok('one kill is no bounty yet', !k.wanted);
    if (i === 1) ok('two kills in a row are, and everybody hears it', k.wanted && k.wanted.u === A[0] && k.wanted.g === 150);
    if (i === 2) ok('it is said once, not with every kill', !k.wanted);
  }
  ok('the first two deaths pay in full, then less for each, never below the least', r[0] === 300 && r[3] === 300 && r[6] === 225, r.join());
  ok('the bounty grows with every kill and stops at the most', shown[1] === 150 && shown[2] === 300 && shown[3] === 450 && Math.max(...shown) === 700, shown.join());
  const k = kill(B[0], A[0]);
  ok('ending it pays the kill and the bounty', k.got === 1000 && k.slain.prize === 700 && k.slain.to === B[0], k.got);
  ok('what was over the most stays for the next life', w.bounty(A[0]) === 150, w.bounty(A[0]));
  ok('a shutdown puts a bounty on whoever got it', w.bounty(B[0]) > 0, w.bounty(B[0]));
}
{
  const { w, A, B, kill } = match();
  for (let i = 0; i < 3; i++) kill(A[0], B[i]);
  const was = w.bounty(A[0]);
  kill(null, A[0]);
  ok('dying with no enemy champion around changes nothing', was === 300 && w.bounty(A[0]) === 300);
  w.hack.hurtBy(B[1], A[0], 5);
  const g = B[1].gold;
  const k = kill(null, A[0]);
  ok('a tower had the last hit: the last champion who hurt them gets the bounty, not the kill', B[1].gold - g === 300 && k.slain.to === B[1] && B[1].score.kills === 0 && w.bounty(A[0]) === 0, B[1].gold - g);
  for (let i = 0; i < 8; i++) kill(B[2], A[2]);
  ok('somebody who keeps dying is worth the least', w.killGold(A[2]) === 100);
  kill(A[2], B[0]);
  ok('and a kill brings that back up', w.killGold(A[2]) === 250, w.killGold(A[2]));
}
{
  const { w, A, B, kill } = match();
  A[1].farm = 3000;
  ok('a big lead in farm is a bounty too', w.bounty(A[1]) === 150, w.bounty(A[1]));
  for (const q of B) q.farm = 3000;
  ok('the same farm as everybody else is none', w.bounty(A[1]) === 0);
  A[1].farm = 6000;
  kill(B[0], A[1]);
  ok('it is paid once', w.bounty(A[1]) === 0 && near(A[1].farm, 3000));
}
{
  const { w, A, B, kill } = match();
  ok('the same level gets nothing extra', [...A, ...B].every(u => w.catchUp(u) === 0));
  for (const u of [...A.slice(1), ...B]) while (u.level < 6) w.hack.level(u);
  A[0].level = 5; A[0].xp = 0; // everybody else just reached 6
  ok('one level behind is a little', near(w.catchUp(A[0]), 17.5), w.catchUp(A[0]));
  A[0].level = 3;
  ok('three are a lot', near(w.catchUp(A[0]), 87.5), w.catchUp(A[0]));
  A[0].level = 1;
  ok('never more than the most', w.catchUp(A[0]) === 100);
  ok('whoever is ahead loses nothing', w.catchUp(A[1]) === 0);
  A[0].level = 3; A[0].xp = 0;
  kill(A[0], B[0]);
  const all = (100 + 20 * 6) * 1.875;
  ok('a kill gives that much more', near(A[0].xp, all, .5), A[0].xp, all);
  w.tick();
  ok('and its player is told', A[0].cxp > 0);
  A[0].level = 3; w.num.rules.catchUp = 0;
  ok('0 on the slider turns it off', w.catchUp(A[0]) === 0);
}
{
  const w = M.World(MAPS.lane);
  const u = w.join('me', 0, 'eon');
  w.tick();
  ok('alone there is nobody to catch up with and no bounty', w.catchUp(u) === 0 && w.bounty(u) === 0);
}
