/* Bots against bots, without a picture, as fast as the computer goes. Says how they play: who wins, minions a minute, deaths, to whom, and how much they stand around.
   node tools/botmatch.js map=city n=4 min=20 a=hard b=easy blue=clobber,snorkel,drunk red=nue,gimbal,ike
   a and b are the difficulties, mirror=1 gives both sides the same champions. The sides swap every match, so a better side of the map does not count */
require('../test/lib.js');
const MAPS = require('../public/maps.js'), M = globalThis.Moba;
const O = Object.fromEntries(process.argv.slice(2).map(s => s.split('=')));
const num = (k, d) => (O[k] == null ? d : +O[k]);
const SEVEN = ['clobber', 'snorkel', 'nue', 'gimbal', 'ike', 'drunk', 'crow'];
const pickSix = () => { const l = SEVEN.slice(); for (let i = l.length; i--; ) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return [l.slice(0, 3), l.slice(3, 6)]; };
const size = num('size', 3), N = num('n', 4), mins = num('min', 20), all = {}, by = {}, side = [{}, {}];
const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
let wins = [0, 0, 0], ms = 0, ticks = 0, len = 0;
for (let g = 0; g < N; g++) {
  const w = M.World(M.cleanMap(MAPS[O.map || 'city'])), [p, q] = pickSix(), A = (O.blue ? O.blue.split(',') : p).slice(0, size), B = (O.red ? O.red.split(',') : O.mirror ? A : q).slice(0, size), flip = g % 2;
  const put = (team, keys, skill) => keys.map(k => { const u = w.addBot(team, k, { mode: 'fight', skill, level: num('level', 1) }); u.grp = skill === undefined ? 0 : team === flip ? 0 : 1; return u; });
  const as = put(flip, A, O.a), bs = put(1 - flip, B, O.b), us = [...as, ...bs]; for (const u of as) u.grp = 0; for (const u of bs) u.grp = 1;
  const S = new Map(us.map(u => [u, { still: 0, tower: 0, deathT: 0, deathC: 0, deathM: 0, cast: 0, hpT: 0, home: 0, alive: 0 }]));
  const t0 = process.hrtime.bigint();
  while (w.t < mins * 60 && !w.over) {
    w.tick(); ticks++;
    for (const e of w.events) {
      if (e.k === 'spell' && S.has(e.u)) { S.get(e.u).cast++; add(by[e.u.key] ||= {}, 'use ' + e.s, 1); }
      if (e.k === 'summon' || e.k === 'blink' || e.k === 'rush') if (S.has(e.u)) add(by[e.u.key] ||= {}, e.s || e.k, 1);
      if (e.k === 'slain' && S.has(e.t)) { const s = S.get(e.t), k = e.by && e.by.kind; k === 'building' ? s.deathT++ : k === 'champ' ? s.deathC++ : s.deathM++; if (O.log) console.log((w.t / 60).toFixed(1), e.t.key, 'L' + e.t.level, 'by', e.by && (e.by.key || e.by.type), (e.t.x | 0) + ',' + (e.t.y | 0)); }
      if (O.log && (e.k === 'fall' || e.k === 'boss')) console.log((w.t / 60).toFixed(1), e.k, e.t.type, e.t.team);
    }
    for (const u of us) if (!u.dead) { const s = S.get(u); s.alive += 1 / 60; if (!u.moving && !u.wind && !u.cast && !u.dash && !(u.recall > 0) && !u.home) s.still += 1 / 60; if (u.atPad) s.home += 1 / 60; }
  }
  ms += Number(process.hrtime.bigint() - t0) / 1e6; len += w.t;
  const win = w.over ? (w.over.win === flip ? 0 : 1) : 2; wins[win]++;
  console.log(`match ${g + 1}: ${A} vs ${B}, ${win === 2 ? 'nobody' : win ? 'b' : 'a'} won, ${(w.t / 60).toFixed(1)} min, kills ${w.team[flip].kills}:${w.team[1 - flip].kills}, towers ${w.team[flip].towers}:${w.team[1 - flip].towers}, dragons ${w.team[flip].dragons}:${w.team[1 - flip].dragons}`);
  for (const u of us) for (const o of [by[u.key] ||= {}, side[u.grp]]) { const s = S.get(u), m = w.t / 60; add(o, 'n', 1); add(o, 'min', m); add(o, 'cs', u.score.minions); add(o, 'mon', u.score.monsters); add(o, 'k', u.score.kills); add(o, 'd', u.score.deaths); add(o, 'dT', s.deathT); add(o, 'dM', s.deathM); add(o, 'still', s.still); add(o, 'home', s.home); add(o, 'cast', s.cast); add(o, 'lvl', u.level); add(o, 'gold', u.score.earned); add(o, 'alive', s.alive); add(o, 'caught', u.score.caught); add(o, 'missed', u.score.missed); }
}
const row = (k, o) => console.log(k.padEnd(9), `cs/min ${(o.cs / o.min).toFixed(1)}  monsters/game ${(o.mon / o.n).toFixed(1)}  k/d per 10 min ${(o.k / o.min * 10).toFixed(1)}/${(o.d / o.min * 10).toFixed(1)}  by tower ${(o.dT / o.n).toFixed(1)} by minions ${(o.dM / o.n).toFixed(1)}  still ${(100 * o.still / o.alive).toFixed(0)}%  base ${(100 * o.home / o.alive).toFixed(0)}%  gold/min ${(o.gold / o.min).toFixed(0)}  casts/min ${(o.cast / o.min).toFixed(1)}  level ${(o.lvl / o.n).toFixed(1)}  coins ${o.caught}/${o.caught + o.missed}`);
for (const k in by) { row(k, by[k]); if (O.use) console.log('   ', Object.entries(by[k]).filter(([q]) => /^use|^[a-z]{4,}$/.test(q) && !['home', 'alive', 'still', 'cast', 'gold', 'caught', 'missed'].includes(q)).map(([q, v]) => `${q} ${(v / by[k].min).toFixed(2)}`).join(', ')); }
row('side a', side[0]); row('side b', side[1]);
console.log(`a ${wins[0]} b ${wins[1]} none ${wins[2]}, ${(len / 60 / N).toFixed(1)} min a match, ${(ms / ticks).toFixed(3)} ms a step`);
