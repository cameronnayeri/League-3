/* Ghosted: walks through units while it lasts, also when everybody else bumps into them, and other pages hear of it */
const { M, MAPS, ok } = require('./lib.js');
const Net = require('../public/net.js');

const walk = time => {
  const w = M.World(MAPS.arena);
  w.rules.ghost = 0;
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  const u = w.join('me', 0, 'clobber');
  const m = w.join('m', 1, 'clobber', { dummy: 1 });
  m.kind = 'minion'; // held still, so it needs no lane
  m.stun = 1e9;
  w.champs.splice(w.champs.indexOf(m), 1);
  u.x = u.px = -300;
  u.y = u.py = 8;
  m.x = m.px = m.y = m.py = 0;
  w.tick();
  u.ghT = time;
  w.send('me', { k: 'move', x: 300, y: 8 });
  let off = 0;
  for (let i = 0; i < 180; i++) {
    w.tick();
    off = Math.max(off, Math.abs(u.y - 8));
  }
  return { w, u, off };
};

const bumps = walk(0);
ok('without it he is pushed aside', bumps.off > 10, bumps.off);
const g = walk(9);
ok('ghosted he walks straight through', g.off < 1 && g.u.x > 250, g.off, g.u.x);
ok('it runs out', g.u.ghT < 6.1 && walk(1).u.ghT <= 0, g.u.ghT);
ok('other pages are told', Math.abs(Net.champ(g.u)[Net.idx(Net.C).gh] - g.u.ghT) < 1e-6 && Net.champ(g.u).length === Net.C.length);
g.w.tool(g.u, { a: 'ghosted', v: false });
ok('the switch in Practice turns it off', !(g.u.ghT > 0));
g.w.tool(g.u, { a: 'ghosted', v: true });
ok('and on', g.u.ghT > 1000);
