/* The other Rook: no repeater, only a revolver with five shots. Q fills it and fires the same shots, R waits as the last of them */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, Crow = globalThis.Crow, Tips = require('../public/tips.js');
Tips.num = M;
const mk = (x, chroma = 0) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma }), ev = [];
  w.set('CHAMPS.crow.kit.rKind', 1); // the last bullet, she starts with two revolvers (crow-two.js)
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  Object.assign(u.rank, { q: 3, e: 1, r: 1 });
  Object.assign(u, { x: -400, px: -400, y: Y, py: Y });
  const t = w.hack.dummy(-400 + x, Y, 'eon'); t.max = t.hp = 9e4; t.armor = 0;
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const e of w.events) ev.push({ ...e, at: w.t, N: u.crN, P: u.crP }); } };
  go(.05);
  return { w, u, t, ev, go, key: k => w.send('me', { k, x: t.x, y: t.y }), hit: () => w.send('me', { k: 'attack', id: t.id }), of: n => ev.filter(e => e.k === n || e.s === n),
    shots(n) { const from = this.of('loose').length; while (this.of('loose').length < from + n && w.t < 60) go(1 / 60); } };
};
const look = M.CHAMPS && require('../public/champs.js').LIST.crow.look;
{
  const t = mk(300), r = mk(300, 1);
  ok('five shots, the repeater has four', t.u.crN === 5 && r.u.crN === 4, t.u.crN + ' ' + r.u.crN);
  ok('same range, damage and speed', t.u.range === r.u.range && t.u.ad === r.u.ad && t.w.rate(t.u) === r.w.rate(r.u));
  t.hit(); t.shots(5);
  ok('after five she reloads', t.u.crN === 0 && t.u.crT > 1.5, t.u.crN + ' ' + t.u.crT);
  t.go(.5); ok('with a move of her own', t.ev.some(e => Object.values(e).includes('gunload')));
  t.key('q'); t.go(.02);
  ok('Q fills it at once', t.u.crN === 5 && t.u.crP === 5 && !(t.u.crT > 0) && t.u.range === 310, [t.u.crN, t.u.crP, t.u.range].join());
  t.ev.length = 0; t.go(.25); t.shots(5 - t.of('loose').length);
  const s = t.of('loose');
  ok('five fast shots, and they are the ones in the gun', s.length === 5 && s[4].at - s[0].at < 1.5 && t.u.crN === 0 && t.u.crT > 1, s.map(e => e.N).join());
  ok('then Q is on cooldown', !t.u.crP && t.u.cd.q > 6 && t.u.range === 500);
}
{
  const t = mk(200);
  t.hit(); t.shots(2); t.key('q'); t.go(.25); t.shots(2); const n = t.u.crN;
  t.go(.3); t.key('q'); t.go(.02);
  ok('Q again keeps the shots that are left', !t.u.crP && t.u.crN > 0 && t.u.crN <= n, t.u.crN + ' ' + n);
}
{ // the special bullet: Q fires the others and stops before it
  const t = mk(200);
  t.key('r'); t.go(.1); t.key('q'); t.go(.02);
  ok('four quick shots with R loaded', t.u.crP === 4 && t.u.crN === 5, t.u.crP + ' ' + t.u.crN);
  t.ev.length = 0; t.hit(); t.shots(4);
  ok('the last one waits, with the warning', t.u.crN === 1 && t.u.crL === 1 && !t.of('crowlast').length && t.of('crowcock').length === 1 && !t.u.crP, t.of('crowcock').length);
  t.go(1.2); ok('then it is fired', t.of('crowlast').length === 1);
  const at = t.of('loose').map(e => e.at), gap = at[4] - at[3], warned = t.of('crowlast')[0].at - t.of('crowcock')[0].at;
  ok('as soon as another quick shot would have been', gap < at[3] - at[2] + .03, gap.toFixed(2) + ' ' + (at[3] - at[2]).toFixed(2));
  ok('and everybody had the whole warning', warned >= t.u.def.kit.pCock - .01, warned.toFixed(2));
}
{ // R with few quick shots left: no time for the warning before, so the special bullet waits for the rest of it
  const t = mk(200);
  t.key('q'); t.go(.25); t.hit(); t.shots(3); t.ev.length = 0; t.key('r'); t.go(2);
  const c = t.of('crowcock'), l = t.of('crowlast');
  ok('R late in Q still warns once, in full', c.length === 1 && l.length === 1 && l[0].at - c[0].at >= t.u.def.kit.pCock - .01, c.length + ' ' + l.length);
}
{ // R in the middle of Q
  const t = mk(200);
  t.key('q'); t.go(.25); t.hit(); t.shots(4); t.w.send('me', { k: 'stop' }); t.ev.length = 0; t.key('r'); t.go(.05);
  ok('R with one shot left ends Q and warns once', !t.u.crP && t.u.crN === 1 && t.of('crowcock').length === 1, [t.u.crP, t.u.crN, t.of('crowcock').length].join());
}
{ // changing the weapon in the middle of a match
  const t = mk(300, 1); t.key('q'); t.go(.1); t.w.tool(t.u, { k: 'pt', a: 'chroma', n: 0 }); t.go(.05);
  ok('another weapon is full and nothing of the old one goes on', t.u.crN === 5 && !t.u.crP && Crow.six(t.u), t.u.crN + ' ' + t.u.crP);
  const c = k => JSON.stringify(Tips.get(t.u, k, () => 1)), a = c('q') + c('passive');
  ok('the cards speak of the revolver only', !/repeater|pistol shots|in the gun/i.test(a) && /revolver/.test(a), a.slice(0, 200));
  t.u.chroma = 1; const b = c('q') + c('passive');
  ok('and of the repeater with that', /repeater/.test(b) && !/in the revolver/.test(b));
}
{
  const has = new Set(require('../public/assets/crow.json').clips), need = [], k = { chroma: 0, crPT: 1, crP: 3 };
  for (const u of [{ chroma: 0 }, k, { ...k, crP: 1 }, { chroma: 1, crPT: 1, crP: 1 }]) need.push(...(look.armed(u) || []), ...(look.gait(u) || []));
  ok('every move is in her model', [...need, ...look.upper].every(n => has.has(n)), need.filter(n => !has.has(n)).join());
  ok('the shawl is only a look, with either gun', [0, 1].every(n => { const q = look.hide({ chroma: n }), far = look.hide({ chroma: n + 2 }); return Crow.six({ chroma: n }) === !n && Crow.six({ chroma: n + 2 }) === !n && q.includes('long cape') && !far.includes('long cape') && q.filter(k => k !== 'long cape').join() === far.join(); }));
  ok('she starts with the revolver and the shawl, bots too', Crow.six({}) && Crow.bare({}) && (w => { const b = w.addBot(1, 'crow', {}); return b.chroma === 0 && Crow.size(b) === 5; })(M.World(MAPS.city)));
  ok('only one gun is ever in her hand', look.hide({ chroma: 2 }).join() === 'repeater,pistol,revolver2' && look.hide({ chroma: 1 }).includes('revolver'));
}
