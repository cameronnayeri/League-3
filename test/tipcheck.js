require('./stock/items.js');
// every damage number on a card against what the engine really does
const { M, MAPS, ok } = require('./lib.js');
const T = require('../public/tips.js');

const mk = (key, rk) => {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, key);
  w.rules.firstWave = 1e9;
  w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 9; i++) w.hack.level(u);
  w.hack.gold(u, 5000);
  u.items = ['tSword', 'tPick'];
  w.set(`CHAMPS.${key}.ap`, 150); // so a share of ability power counts too
  for (const q of w.units)
    if (q.kind === 'building') {
      q.range = 0;
    }
  for (const k of 'qwer') u.rank[k] = Math.min(rk, k === 'r' ? 3 : 5);
  u.x = u.px = -500;
  u.y = u.py = 2130;
  const d = w.hack.dummy(-200, 2130, 'clobber');
  d.post = {x:-200,y:2130};
  for (let i = 0; i < 5; i++) w.tick();
  d.def = Object.assign({}, d.def, {armor:0,arG:0,mr:0,mrG:0});
  d.armor = d.mr = 0;
  d.max = d.hp = 1e6;
  const go = s => {
    for (let i = 0; i < s * 60; i++) {
      w.tick();
    }
  };
  return { w, u, d, go, hit: () => d.max - d.hp };
};

const row = (c, k, i) => T.ROWS[c][k][i];
const eq = (n, a, b) => ok(n, Math.abs(a - b) <= Math.max(1.5, b * .012), 'card', b.toFixed(1), 'game', a.toFixed(1));

const run = (c, k, i, s, o = {}) => {
  for (const rk of [1, 3]) {
    const t = mk(c, rk);
    if (o.pre) o.pre(t);
    const want = T.value(t.u, row(c, k, i), rk) + (o.add || 0);
    t.w.send('me', { k, x: o.x ?? -200, y: 2130, id: t.d.id });
    t.u.order = { k: 'stop' };
    let h = 0;
    for (let n = 0; n < s * 60; n++) {
      t.w.tick();
      t.u.order = { k: 'stop' };
    }
    eq(c + ' ' + k + ' rank ' + rk, (o.read || (z => z.hit()))(t), want);
  }
};

run('clobber', 'q', 0, .5, {
  pre: t => {
    t.u.x = t.u.px = -400;
    t.u.st = 2;
    t.u.qT = 3;
  },
  read: z => z.hit() / (z.u.def.kit.qHard / 100)
});
/* the uppercut: 150% of a punch */
run('clobber', 'e', 0, .7);

run('eon', 'q', 0, .6);
run('eon', 'r', 0, 1.6);

run('drunk', 'q', 1, 1.2);
run('drunk', 'e', 0, .5);
run('drunk', 'r', 0, 2.6, { pre: t => t.w.set('CHAMPS.drunk.kit.rKind', 1) });
run('drunk', 'r', 1, 10.6);
run('snorkel', 'q', 0, .5);
run('snorkel', 'r', 0, .3, {
  pre: t => {
    t.u.x = t.u.px = -330;
  }
});
run('snorkel', 'e', 0, .5);

{
  const t = mk('snorkel', 3);
  t.u.x = t.u.px = -330;
  for (const i of [0, 1]) {
    t.d.hp = t.d.max;
    t.d.snQ = null; // without the bonus of her passive
    const want = T.value(t.u, row('snorkel', 'r', i), 3);
    t.w.send('me', {k:'r',x:-200,y:2130});
    for (let n = 0; n < 80; n++) {
      t.w.tick();
      t.u.order = { k: 'stop' };
    }
    eq('snorkel r shot ' + (i + 1), t.hit(), want);
  }
}

/* his first kit, then the oil of his second one on somebody close, and the explosion on somebody far enough away for it to be lit */
for (const [kind, i, x, say] of [[1, 0, -200, 'q'], [2, 1, -200, 'q oil'], [2, 2, 300, 'q explosion']]) for (const rk of [1, 3]) {
  const t = mk('smokey', rk);
  t.w.set('CHAMPS.smokey.kit.vKind', kind);
  t.d.x = t.d.px = t.d.post.x = x;
  t.w.send('me', {k:'q',x,y:2130});
  let h = 0;
  for (let n = 0; n < 120 && !h; n++) {
    t.u.order = { k: 'stop' };
    t.w.tick();
    h = t.hit();
  }
  eq('smokey ' + say + ' rank ' + rk, h, T.value(t.u, row('smokey', 'q', i), rk));
}

{
  const t = mk('eon', 3);
  const a = T.value(t.u, row('eon', 'w', 0), 3);
  const b = T.value(t.u, row('eon', 'q', 0), 3);
  t.w.send('me', {k:'w',x:-200,y:2130});
  t.u.order = { k: 'stop' };
  for (let i = 0; i < 40; i++) {
    t.w.tick();
    t.u.order = { k: 'stop' };
  }
  t.w.send('me', {k:'q',x:-200,y:2130});
  for (let i = 0; i < 40; i++) {
    t.w.tick();
    t.u.order = { k: 'stop' };
  }
  eq('eon w pop', t.hit() - b, a);
}

for (const c in M.CHAMPS) {
  for (const k of ['passive','q','w','e','r','d','f']) T.get(mk(c, 1).u, k, (u, q) => 1);
}
