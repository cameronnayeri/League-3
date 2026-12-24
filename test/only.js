/* Target champions only: with `only`, an attack move goes past everything that is no champion */
const { M, MAPS, ok } = require('./lib.js');

const play = only => {
  const w = M.World(MAPS.arena);
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, 'clobber');
  const m = w.join('m', 1, 'clobber', { dummy: 1 });
  const t = w.join('foe', 1, 'clobber', { dummy: 1 });
  m.kind = 'minion'; // held still, so it needs no lane
  m.stun = 1e9;
  w.champs.splice(w.champs.indexOf(m), 1);
  const put = (q, x) => { q.x = q.px = x; q.y = q.py = 0; };
  put(u, -400);
  put(m, -250);
  put(t, 150);
  w.tick();
  w.send('me', { k: 'amove', x: 500, y: 0, ...(only ? { only: 1 } : {}) });
  const first = () => { for (let i = 0; i < 600; i++) { w.tick(); if (m.hp < m.max) return 'minion'; if (t.hp < t.max) return 'champion'; } return 'nobody'; };
  return { w, u, m, t, first };
};

ok('a normal attack move hits the minion in the way', play(0).first() === 'minion');
const g = play(1);
ok('with the key held it walks on to the champion', g.first() === 'champion' && g.m.hp === g.m.max);
const h = play(1);
h.t.x = h.t.px = 5000;
ok('with no champion near it hits nobody', h.first() === 'nobody');
