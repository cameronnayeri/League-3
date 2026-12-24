const { M, MAPS, ok } = require('./lib.js');

for (const k of ['city', 'lane']) {
  const w = M.World(MAPS[k]);
  const me = w.join('me', 0, 'clobber');
  w.cheat.god = true;
  w.tick();
  const L = [];
  for (let n = 0; n < 30 && !w.over; n++) {
    const t = w.units.filter(u => u.kind === 'building' && u.team === 1 && w.open(u)).sort((a, b) => b.out - a.out)[0];
    if (!t) {
      L.push('none open');
      break;
    }
    const q = w.nav.route(me, { x: t.x - 150, y: t.y - 150 });
    me.x = q[q.length - 1].x;
    me.y = q[q.length - 1].y;
    me.order = null;
    me.path = null;
    w.send('me', {k:'attack',id:t.id});
    let i = 0;
    for (; i < 240 && !t.gone; i++) {
      me.ad = 99999;
      w.tick();
    }
    if (!t.gone) {
      L.push(
        'STUCK ' +
          (t.guard ? 'guard' : t.type) +
          ' dist ' +
          M.dist(me, t).toFixed(0) +
          ' order ' +
          (me.order && me.order.k) +
          ' wind ' +
          !!me.wind +
          ' path ' +
          (me.path || []).length +
          ' dead ' +
          me.dead +
          ' stun ' +
          me.stun
      );
      break;
    }
    L.push((t.guard ? 'guard' : t.type) + '/' + t.lane);
  }
  console.log(k, L.join(' > '), '| over', JSON.stringify(w.over));
  ok('one champion can break every building in turn and win', w.over && w.over.win === 0);
}
