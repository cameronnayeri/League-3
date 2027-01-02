/* The tiny stop after an ability, for Cameron's champions. Each one is played twice, with its stop and without:
   the difference in when they walk off is the stop. The click to walk comes early, so this also shows it is not lost */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;

const mk = (key, x) => {
  const w = M.World(MAPS.city);
  if (key === 'smokey') w.set('CHAMPS.smokey.kit.vKind', 1); // his first kit
  const u = w.join('me', 0, key);
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  for (let i = 0; i < 40; i++) for (const k of 'rqwe') if (w.canRank(u, k)) (w.send('me', { k: 'rank', a: k }), w.tick());
  u.x = u.px = -500;
  u.y = u.py = Y;
  const d = w.hack.dummy(x, Y, 'eon');
  d.post = { x, y: Y };
  d.max = d.hp = 9e4;
  const t = { w, u, d, s: c => w.send('me', c), go: s => { for (let i = 0; i < Math.round(s * 60); i++) w.tick(); } };
  t.go(.05);
  return t;
};

/* steps until they walk away after the ability, with this stop */
const leaves = (key, k, x, stop, before) => {
  const t = mk(key, x);
  if (stop != null) t.u.def.kit[k + 'Rest'] = stop;
  if (before) before(t);
  t.s({ k, x: t.d.x, y: Y });
  t.s({ k: 'move', x: t.u.x, y: Y + 700 });
  const u = t.u;
  for (let i = 1; i < 60 * 6; i++) {
    const y = u.y;
    t.w.tick();
    if (!u.dash && !u.leap && !u.cast && u.y > y + .5 && !(u.stT > 0 && key === 'smokey' && k === 'r')) return i;
  }
  return NaN;
};

const upper = t => Object.assign(t.u, { st: 2, qT: 3 });
const lifted = t => Object.assign(t.d, { up: 1, rT: 1, rBy: t.u, rTeam: 0 });
const pouring = t => {
  t.s({ k: 'e', x: 0, y: Y });
  t.go(.3);
};
const charged = t => {
  t.s({ k: 'w', x: 0, y: Y });
  t.go(.5);
};
for (const [key, k, x, before, say = ''] of [
  ['clobber', 'q', -300, upper, ' uppercut'],
  ['clobber', 'w', 300],
  ['clobber', 'e', -200],
  ['clobber', 'r', -200, lifted],
  ['smokey', 'q', 0],
  ['smokey', 'w', 0],
  ['smokey', 'e', 0, pouring, ' lighter'],
  ['smokey', 'r', 300],
  ['snorkel', 'q', 0],
  ['snorkel', 'w', 0],
  ['snorkel', 'e', 0],
  ['snorkel', 'r', 0],
  ['nue', 'q', -250, null, ' bite'],
  ['nue', 'q', 900, null, ' miss'],
  ['nue', 'r', 0],
  ['drunk', 'q', 0],
  ['drunk', 'e', 0],
  ['drunk', 'r', -250],
  ['ike', 'w', 0, charged],
  ['ike', 'r', -250]
]) {
  const want = Cast.champs[key].kit[k + 'Rest'];
  const a = leaves(key, k, x, 0, before);
  const b = leaves(key, k, x, null, before);
  ok(`${key} ${k.toUpperCase()}${say}: stands still ${want} s longer, then walks`, want > 0 && Math.abs(b - a - want * 60) <= 1.01, a, b);
}

/* what is used on the move, or powers up the next attack, does not stop them */
for (const [key, k] of [['clobber', 'q'], ['smokey', 'e'], ['ike', 'q'], ['ike', 'w'], ['nue', 'w']]) {
  const t = mk(key, 300);
  t.s({ k: 'move', x: -500, y: Y + 700 });
  t.go(.2);
  t.s({ k, x: 0, y: Y });
  let still = 0;
  for (let i = 0; i < 20; i++) {
    const y = t.u.y;
    t.go(1 / 60);
    if (t.u.y <= y) still++;
  }
  ok(`${key} ${k.toUpperCase()}: keeps walking`, still === 0 && !(t.u.rest > 0), still);
}
