/* Crow's W, the flashbang: how far it goes, who it stuns and for how long */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130;
const mk = (at = 200) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma: 1 /* with her repeater */ }), seen = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, { x: -500, px: -500, y: Y, py: Y, level: 9 });
  u.rank.w = 1;
  const d = w.hack.dummy(-500 + at, Y, 'eon');
  d.max = d.hp = 9e4;
  return { w, u, d, seen, K: u.def.kit, go(s) { for (let i = 0; i < s * 60; i++) { w.tick(); for (const e of w.events) if (e.k === 'show') seen.push(e); } } };
};
const near = (a, b, by = .03) => Math.abs(a - b) < by;
{
  const t = mk();
  t.w.send('me', { k: 'w', x: t.d.x, y: Y });
  t.go(.1);
  ok('nobody is stunned before it goes off', !t.d.stun && t.seen.some(e => e.s === 'crowwtoss'));
  let most = 0, time = 0;
  for (let i = 0; i < 90; i++) { t.go(1 / 60); most = Math.max(most, t.d.stun); if (t.d.stun > 0) time += 1 / 60; }
  ok('it stuns for a moment', near(most, t.K.wStun) && near(time, t.K.wStun, .05), most.toFixed(2), time.toFixed(2));
  ok('and hurts once', t.d.hp < 9e4 && t.d.hp > 9e4 - 100 && t.seen.filter(e => e.s === 'crowwbang').length === 1, 9e4 - t.d.hp);
  ok('it is on cooldown', t.u.cd.w > 10);
  ok('it uses no shot', t.u.crN === t.u.def.kit.pMag, t.u.crN);
}
{
  const t = mk(900);
  t.w.send('me', { k: 'w', x: t.d.x, y: Y });
  t.go(1);
  const b = t.seen.find(e => e.s === 'crowwbang');
  ok('it never goes further than its range', b && near(b.x - -500, t.K.wLen, 1) && t.d.hp === 9e4, b && b.x);
}
{
  const t = mk(900);
  t.w.send('me', { k: 'w', x: -460, y: Y });
  t.go(1);
  const b = t.seen.find(e => e.s === 'crowwbang');
  ok('with the cursor right beside her it still flies all the way', b && near(b.x - -500, t.K.wLen, 1), b && b.x);
}
{
  const t = mk(150), far = t.w.hack.dummy(-500 + 260, Y, 'eon'), side = t.w.hack.dummy(-500 + 320, Y + 150, 'eon');
  t.w.send('me', { k: 'w', x: 0, y: Y });
  t.go(.3);
  const b = t.seen.find(e => e.s === 'crowwbang');
  ok('it goes off on the first enemy in the way', b && b.x + 500 < 150 && t.seen.filter(e => e.s === 'crowwbang').length === 1, b && b.x + 500);
  ok('and stuns who stands near them, nobody further off', t.d.stun > 0 && far.stun > 0 && !(side.stun > 0), t.d.stun, far.stun, side.stun);
}
{
  const t = mk(200 + 600);
  const pal = t.w.addBot(0, 'eon', { mode: 'idle', level: 6, x: -350, y: Y });
  Object.assign(pal, { x: -350, px: -350, y: Y, py: Y });
  t.w.send('me', { k: 'w', x: -350, y: Y });
  let hurt = 0;
  for (let i = 0; i < 40; i++) { t.go(1 / 60); hurt = Math.max(hurt, t.u.stun || 0, pal.stun || 0); }
  ok('it leaves her and her team alone', !hurt && t.seen.some(e => e.s === 'crowwbang'));
}
{
  const t = mk(), b = t.w.addBot(1, 'crow', { mode: 'fight', skill: 'hard', level: 11, x: -250, y: Y });
  b.rank.w = 3;
  /* they can be hurt like anybody, or she would rightly stay away, but never run out of health */
  t.u.max = 9e4;
  for (let i = 0; i < 1200 && !t.seen.some(e => e.s === 'crowwbang' && e.u === b); i++) { t.u.hp = 900; t.go(.1); }
  ok('a bot throws it', t.seen.some(e => e.s === 'crowwbang' && e.u === b));
}
