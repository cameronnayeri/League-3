/* Last hits under a tower. Nothing in the rules sets them up: they come from how much health minions have next to the damage of a tower,
   so this looks at every few minutes of a match. Fresh minions stand in front of a real tower and nobody else hits them */
const { M, MAPS, ok } = require('./lib.js');
const doc = M.cleanMap(MAPS.lane);

/* health after each shot of the tower, as it is when the wave that spawned `walk` seconds ago gets there */
const shots = (type, minute, guard, walk = 35) => {
  const w = M.World(doc);
  w.opt.waves = false;
  w.opt.jungle = false;
  const b = w.units.find(u => u.kind === 'building' && u.team === 1 && (guard ? u.guard : u.type === 'tower' && !u.guard));
  const k = w.num.MINION[type];
  const up = (minute * 60) / 90;
  w.t = minute * 60 + walk;
  const m = w.unit({ kind: 'minion', type, k, team: 0, x: b.x - 300, y: b.y - 300, r: k.r, max: k.hp + k.grow * up, ad: 0, range: k.range, as: 1, ms: 0, lane: 0, pts: [{ x: b.x, y: b.y }, { x: b.x + 1, y: b.y }], i: 1, side: 0, think: 9e9, aggro: 0, skip: 0, miss: 0 });
  const left = [];
  let was = m.hp;
  for (let i = 0; i < 60 * 15 && !m.dead; i++) {
    w.tick();
    if (m.hp < was) left.push(Math.max(0, m.hp));
    was = m.hp;
  }
  return { max: m.max, left };
};

const ads = Object.values(M.CHAMPS).filter(c => !c.dev).map(c => c.ad);
const weak = Math.min(...ads);
const strong = Math.max(...ads);

for (const guard of [false, true]) {
  const where = guard ? 'nexus tower' : 'lane tower';
  for (const min of [0, 5, 10, 20, 30]) {
    const a = shots('melee', min, guard);
    const lv = 1 + Math.min(17, min * .9); // about the level of somebody at that time, without items
    const ad = weak + 2.5 * (lv - 1);
    ok(`${where}, minute ${min}: a melee minion lives through two shots, and one basic attack is enough then`, a.left.length === 3 && a.left[1] > 5 && a.left[1] < ad, a.left.map(Math.round).join(' '), 'attack ' + Math.round(ad));
    const c = shots('caster', min, guard);
    const part = 1 - c.left[0] / c.max;
    ok(`${where}, minute ${min}: one shot takes about three quarters of a caster minion`, c.left.length === 2 && part > .7 && part < .82, Math.round(part * 100) + '%');
  }
}
{
  const rest = shots('caster', 0).left[0];
  ok('at the start the weakest attack needs two hits for that caster, and some extra attack damage makes it one', weak < rest && weak + 25 > rest && strong + 10 > rest, rest, weak, strong);
}
