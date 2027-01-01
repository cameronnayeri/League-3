/* The champion bots (public/bots.js): three difficulties that only differ in how well they play, everybody uses their keys, nobody walks into towers or
   freezes, and the best ones beat the easiest. More numbers: node tools/botmatch.js */
const { M, MAPS, ok } = require('./lib.js');
const B = require('../public/bots.js');
let seed = 11;
Math.random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const SEVEN = ['clobber', 'snorkel', 'nue', 'servo', 'ike', 'drunk', 'crow'];

const w0 = M.World(M.cleanMap(MAPS.lane));
const same = B.LEVELS.map(skill => { const u = w0.addBot(0, 'servo', { mode: 'fight', skill }); return [u.max, u.ad, u.armor, u.def.ms, u.as, u.gold].join(); });
ok('a difficulty changes no number of the champion', new Set(same).size === 1, same.join(' | '));
ok('an unknown difficulty is the middle one', w0.addBot(0, 'servo', { mode: 'fight', skill: 'constructor' }).skill === 'medium');
ok('beginners have no summoner spells to use', B.SKILL.easy.spells === 0 && B.SKILL.hard.spells > 0);

const used = {}, sum = { easy: 0, hard: 0 }, gold = { easy: 0, hard: 0 };
let tower = 0, froze = 0, where = '';
const play = (map, blue, red, mins) => {
  const w = M.World(M.cleanMap(MAPS[map])), us = [];
  for (const [t, [skill, keys]] of [blue, red].entries()) for (const k of keys) us.push(w.addBot(t, k, { mode: 'fight', skill, level: 6 }));
  const still = new Map();
  while (w.t < mins * 60 && !w.over) {
    w.tick();
    for (const e of w.events) {
      if (e.k === 'spell' && us.includes(e.u)) (used[e.u.key] ||= new Set()).add(e.s);
      if (e.k === 'slain' && us.includes(e.t) && e.by && e.by.kind === 'building') tower++;
    }
    for (const u of us) {
      const s = still.get(u) || { n: 0 };
      still.set(u, s);
      s.n = u.dead || u.atPad || u.wind || u.cast || u.recall > 0 || Math.hypot(u.x - s.x, u.y - s.y) > 3 ? 0 : s.n + 1;
      if (!s.n) { s.x = u.x; s.y = u.y; }
      if (s.n === 60 * 20) { froze++; where += ` ${map} ${u.key} ${u.ai && u.ai.why}`; }
    }
  }
  for (const u of us) { sum[u.skill] += u.score.kills; gold[u.skill] += u.score.earned; }
};
const A = SEVEN.slice(0, 3), C = SEVEN.slice(3, 6), D = ['crow', 'snorkel', 'clobber'];
play('city', ['hard', A], ['easy', A], 6);
play('train', ['easy', C], ['hard', C], 6);
play('city', ['easy', D], ['hard', D], 6);
play('lane', ['hard', ['servo', 'nue']], ['easy', ['clobber', 'ike']], 6);
for (const k of SEVEN) ok(`${k} uses every ability`, used[k] && used[k].size === 4, [...(used[k] || [])].join(''));
ok('towers kill next to nobody', tower <= 2, tower);
ok('nobody stands on one spot for 20 seconds', !froze, froze + where);
ok('the best ones win more fights than the beginners', sum.hard > sum.easy * 2, sum.hard, 'to', sum.easy);
ok('and earn more', gold.hard > gold.easy * 1.15, Math.round(gold.hard), 'to', Math.round(gold.easy));
