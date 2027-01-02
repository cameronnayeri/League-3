/* The champion bots (public/bots.js): three difficulties that only differ in how well they play, everybody uses their keys, nobody walks into towers or
   freezes, and the best ones beat the easiest. More numbers: node tools/botmatch.js */
const { M, MAPS, ok } = require('./lib.js');
const B = require('../public/bots.js');
let seed = 11;
Math.random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const SEVEN = ['clobber', 'snorkel', 'nue', 'gimbal', 'ike', 'drunk', 'crow'];

const w0 = M.World(M.cleanMap(MAPS.lane));
const same = B.LEVELS.map(skill => { const u = w0.addBot(0, 'gimbal', { mode: 'fight', skill }); return [u.max, u.ad, u.armor, u.def.ms, u.as, u.gold].join(); });
ok('a difficulty changes no number of the champion', new Set(same).size === 1, same.join(' | '));
ok('an unknown difficulty is the middle one', w0.addBot(0, 'gimbal', { mode: 'fight', skill: 'constructor' }).skill === 'medium');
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
play('lane', ['hard', ['gimbal', 'nue']], ['easy', ['clobber', 'ike']], 6);
for (const k of SEVEN) ok(`${k} uses every ability`, used[k] && used[k].size === 4, [...(used[k] || [])].join(''));
ok('towers kill next to nobody', tower <= 2, tower);
ok('nobody stands on one spot for 20 seconds', !froze, froze + where);
ok('the best ones win more fights than the beginners', sum.hard > sum.easy * 2, sum.hard, 'to', sum.easy);
ok('and earn more', gold.hard > gold.easy * 1.15, Math.round(gold.hard), 'to', Math.round(gold.easy));

/* low is no reason to go home by itself: at 40% somebody nobody is after stays, at 10% they go, and an enemy who falls to one hit is hit first */
const low = (share, foe) => {
  const w = M.World(M.cleanMap(MAPS.lane));
  w.rules.firstWave = w.nextWave = 1e9;
  const u = w.addBot(0, 'gimbal', { mode: 'fight', skill: 'hard', level: 6, x: 0, y: 0 });
  u.home = false;
  const e = foe && w.addBot(1, 'drunk', { mode: 'still', level: 6, x: 260, y: 260 });
  let left = false;
  for (let i = 0; i < 60 * 8; i++) {
    if (!u.dead && u.hp > u.max * share) u.hp = u.max * share;
    if (e && !e.dead && i < 2) e.hp = 40;
    w.tick();
    if (u.recall > 0 || (u.ai && u.ai.home)) left = true;
    if (e && e.dead) return 'killed';
  }
  return left ? 'left' : 'stayed';
};
ok('with 40% health and nobody there, a bot stays', low(.4) === 'stayed');
ok('with 10% health it goes home', low(.1) === 'left');
ok('but takes a kill that is one hit away first', low(.15, 1) === 'killed');

/* two at the top and one at the bottom, and a person counts */
const split = (key, person) => {
  const w = M.World(M.cleanMap(MAPS[key]));
  for (const c of ['drunk', 'snorkel', 'nue'].slice(0, person < 0 ? 3 : 2)) w.addBot(0, c, { mode: 'fight', skill: 'hard' });
  const h = person < 0 ? null : w.join(90, 0, 'ike'), p = h && w.map.paths[person].pts, at = h && p[p.length >> 1];
  for (let i = 0; i < 60 * 45; i++) {
    if (h && w.t > 15) { h.x = at.x; h.y = at.y; h.hp = h.max; }
    w.tick();
  }
  const on = [0, 0];
  for (const c of w.champs) on[c.bot ? c.lane : person]++;
  return { on: on + '', low: w.champs.filter(c => c.bot && c.lane === 1).map(c => c.key) + '' };
};
for (const key of ['city', 'train']) {
  const a = split(key, -1);
  ok(`${key}: three bots go two to the top, one to the bottom, and not the supporter`, a.on === '2,1' && a.low === 'nue', `${a.on} ${a.low}`);
  ok(`${key}: with a person at the top one bot joins them`, split(key, 0).on === '2,1');
  ok(`${key}: with a person at the bottom both bots go to the top`, split(key, 1).on === '2,1');
}

/* jungle camps: only right after pushing a wave, seldom, never the one closest to their own base */
{
  const w = M.World(M.cleanMap(MAPS.city)), had = new Map();
  let trips = 0, wrong = 0, idle = 0;
  for (const t of [0, 1]) for (const c of ['gimbal', 'nue', 'clobber']) w.addBot(t, c, { mode: 'fight', skill: 'hard' });
  for (let i = 0; i < 60 * 60 * 7; i++) {
    w.tick();
    if (i % 6 === 0) for (const u of w.champs) {
      const c = (u.ai && u.ai.camp) || null;
      if (c && had.get(u) !== c) {
        const pad = w.map['pad' + u.team], d = q => Math.hypot(q.x - pad.x, q.y - pad.y);
        trips++;
        if (w.camps.every(q => d(q) >= d(c))) wrong++;
        if (!(w.t - u.ai.pushT < 9)) idle++;
      }
      had.set(u, c);
    }
  }
  ok('bots never take the camp closest to their base', wrong === 0, wrong);
  ok('and the others only right after pushing a wave', idle === 0, idle);
  ok('and seldom', trips <= 18, trips);
}
