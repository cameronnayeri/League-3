/* Rook's second kind of R (public/crow/r.js): a revolver in each hand, and a second shot after every basic attack */
const { M, MAPS, ok } = require('./lib.js'), Y = 2130, Crow = globalThis.Crow, Tips = require('../public/tips.js');
Tips.num = M;
const mk = ({ chroma = 0, x = 300, rank = 1, set = {} } = {}) => {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'crow', { chroma }), ev = [];
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (const k in set) w.set('CHAMPS.crow.kit.' + k, set[k]);
  w.tool(u, { k: 'pt', a: 'level', n: 18 });
  Object.assign(u.rank, { q: 3, e: 1, r: rank });
  Object.assign(u, { x: -400, px: -400, y: Y, py: Y });
  const dummy = at => { const t = w.hack.dummy(at, Y, 'eon'); t.max = t.hp = 9e4; t.armor = 0; t.post = { x: at, y: Y }; return t; }, t = dummy(-400 + x);
  const go = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const e of w.events) ev.push({ ...e, at: w.t }); w.events.length = 0; if (f && f()) return true; } return false; };
  go(.05);
  return { w, u, t, ev, go, dummy, K: u.def.kit, key: k => w.send('me', { k, x: t.x, y: t.y }), hit: q => w.send('me', { k: 'attack', id: (q || t).id }), of: n => ev.filter(e => e.k === n || e.s === n),
    first() { return this.of('loose').filter(e => !e.two); }, second() { return this.of('loose').filter(e => e.two); }, nums() { return this.of('num').filter(e => e.t === t); } };
};
{
  const t = mk();
  ok('she starts with it, bots too', t.K.rKind === 2);
  t.hit(); t.go(3);
  ok('without R one shot an attack', t.first().length > 1 && !t.second().length);
  t.u.crN = 1; t.ev.length = 0; t.key('r'); t.go(.05);
  ok('R takes them out, fills her gun and starts the cooldown', t.u.crD > 7.8 && t.u.crN === 5 && t.u.cd.r > 50 && t.of('crowtwo').length === 1, [t.u.crD, t.u.crN, t.u.cd.r].join());
  ok('and she attacks 20% faster', Math.abs(t.w.rate(t.u) - t.u.as - t.u.def.as * .2) < 1e-6, t.w.rate(t.u), t.u.as);
  t.ev.length = 0; t.key('r'); t.go(.05);
  ok('R again does nothing', !t.of('crowtwo').length && t.u.crD > 0);
  t.go(4);
  const a = t.first(), b = t.second(), gap = b.map((e, i) => e.at - a[i].at);
  ok('every attack has a second shot', a.length > 2 && a.length - b.length < 2 && b.every(e => e.t === t.t), a.length + ' ' + b.length);
  ok('a moment later, quicker than Lucian', gap.every(g => g > .1 && g < .15), gap.map(g => g.toFixed(3)).join());
  ok('only the first one uses up a shot', t.u.crN === (5 - a.length % 5) % 5 || t.u.crN === 5 - a.length, t.u.crN + ' ' + a.length);
  const n = t.nums().map(e => e.n), k = n[1] / n[0];
  ok('for 75% of the damage', Math.abs(k - .75) < .01, n.slice(0, 2).join());
  t.go(6);
  ok('over after its time, and attacks are single again', !(t.u.crD > 0) && t.of('crowtwoaway').length === 1);
  ok('and the attack speed is gone', Math.abs(t.w.rate(t.u) - t.u.as) < 1e-6);
  t.go(2); t.ev.length = 0; t.go(4);
  ok('no second shot any more', t.first().length > 1 && !t.second().length);
}
{
  const d = [1, 2, 3].map(rank => { const t = mk({ rank }); t.key('r'); t.go(.02); return Math.round(t.u.crD); });
  ok('it lasts longer with each rank', d.join() === '8,10,12', d.join());
}
{ // on hits: the burn of the red buff and life steal work from the second shot alone
  const t = mk({ set: { rPart: 100 } });
  t.key('r'); t.go(.3); t.u.steal = 50; t.u.hp = 100;
  t.hit(); t.go(3, () => t.second().length);
  const hp = t.u.hp, h0 = t.nums().length; t.go(.3, () => t.nums().length > h0);
  t.ev.length = 0; t.go(4, () => t.of('struck').some(e => !e.two));
  const clean = !(t.t.slow > 0); t.u.buffs.ember = 9; t.go(.3, () => t.of('struck').some(e => e.two));
  ok('life steal counts for both', t.u.hp > hp + 20, hp.toFixed(0) + ' ' + t.u.hp.toFixed(0));
  ok('and so does what a buff adds to a hit', clean && t.t.slow > 0);
  const c = mk(); let s = 0; c.key('r'); c.go(.3); c.hit(); c.go(.1); for (let i = 0; i < 5 * 60; i++) { c.u.crit = 100; c.go(1 / 60); } s = c.nums();
  ok('each rolls its own crit', s.length > 3 && s.every(e => e.crit), s.length);
}
{ // with Q
  const t = mk({ x: 200 });
  t.key('r'); t.go(.3); t.key('q'); t.go(.02);
  ok('Q works as before', t.u.crP === 5 && t.u.range === 310);
  t.ev.length = 0; t.hit(); t.go(3, () => !(t.u.crP > 0)); t.go(.2);
  const a = t.first(), b = t.second(), n = t.nums().map(e => e.n);
  ok('five quick shots, each with its second', a.length === 5 && b.length === 5, a.length + ' ' + b.length);
  ok('one after the other, never two at once', b.every((e, i) => e.at > a[i].at + .05 && (!a[i + 1] || e.at < a[i + 1].at - .05)), a.map((e, i) => (b[i].at - e.at).toFixed(2)).join());
  ok('75% of what the quick shot deals', Math.abs(n[1] / n[0] - .75) < .02, n.slice(0, 2).join());
}
{ // somebody dies to the first
  const t = mk({ set: { rGap: .4 } }), q = t.dummy(-200); t.key('r'); t.go(.3); t.hit(); t.go(2, () => t.first().length);
  t.t.hp = 1; t.go(1, () => t.second().length);
  ok('the second goes to somebody else in range', t.t.dead && t.second()[0] && t.second()[0].t === q);
  const z = mk({ set: { rGap: .4 } }); z.key('r'); z.go(.3); z.hit(); z.go(2, () => z.first().length); z.t.hp = 1; z.go(1);
  ok('or nowhere', z.t.dead && !z.second().length);
}
{ // moving and rolling meanwhile, and dying
  const t = mk(); t.key('r'); t.go(.3); t.hit(); t.go(2, () => t.first().length); t.w.send('me', { k: 'move', x: -900, y: Y }); t.go(.3);
  ok('walking away does not lose the second shot', t.second().length === 1);
  t.hit(); t.go(3, () => t.first().length > 1); t.u.hp = .001; t.u.regen = 0;
  const foe = t.w.join('foe', 1, 'eon'); Object.assign(foe, { x: t.u.x + 100, y: Y, px: t.u.x + 100, py: Y }); t.w.send('foe', { k: 'attack', id: t.u.id }); t.go(4, () => t.u.dead); t.go(.1);
  ok('dying ends it', t.u.dead && !(t.u.crD > 0) && !t.u.crB);
}
{ // ten second shots for each R, however often she reloads, and no limit at the last rank
  const run = rank => { const t = mk({ rank, set: { rDur: 30, rDurUp: 0 } }); t.key('r'); t.go(.3); t.ev.length = 0; t.hit();
    for (let i = 0; i < 20 && t.u.crD > 0; i++) { t.u.crN = 5; if (i === 1) { t.u.cd.e = 0; t.key('e'); t.go(.5); t.hit(); } if (i === 3) { t.u.cd.q = 0; t.key('q'); } t.go(1); } t.go(.5); return t; };
  const t = run(1), a = t.second().length;
  ok('ten second shots, with reloads from Q and E in between', a === 10 && t.of('croweroll').length === 1, a);
  ok('then the gun goes away before the time is up', !(t.u.crD > 0) && t.of('crowtwoaway').length === 1 && t.first().length > 10);
  t.u.cd.r = 0; t.key('r'); t.go(.05); ok('the next R has ten again', t.u.crDS === 10 && t.u.crD > 29, t.u.crDS);
  const m = run(3); ok('no limit at the last rank', m.second().length > 14 && !(m.u.crDS > 0), m.second().length);
  const n = mk({ rank: 3 }); n.key('r'); n.go(13); ok('but the time still ends it', !(n.u.crD > 0) && n.of('crowtwoaway').length === 1);
  const e = mk(); e.key('r'); e.go(4); const d = e.u.crD; e.u.cd.e = 0; e.key('e'); e.go(.5); ok('E does not give it more time', e.u.crD < d, e.u.crD);
}
{ // the Rook with the repeater
  const t = mk({ chroma: 1 }); t.hit(); t.go(1.2); t.key('q'); t.go(.02); ok('repeater: her pistol is out', t.u.crP === 6);
  t.key('r'); t.go(.05);
  ok('R in the middle of Q leaves Q going', t.u.crP > 0 && Crow.six(t.u) && t.u.crN === 5, t.u.crP);
  t.go(4); ok('she fights with two revolvers', t.second().length > 4);
  t.go(7); ok('and then has her repeater again', !Crow.six(t.u) && t.u.crN <= 4);
}
{ // the old one is a switch away, also in the middle of it
  const t = mk(); t.key('r'); t.go(.3); t.w.set('CHAMPS.crow.kit.rKind', 1); t.go(.1);
  ok('switching back puts it away', !(t.u.crD > 0));
  t.u.cd.r = 0; t.key('r'); t.go(.05); ok('and R loads the last bullet', t.u.crL === 1 && !(t.u.crD > 0));
  const c = k => JSON.stringify(Tips.get(t.u, k, () => 1)); ok('its cards speak of it', /Last bullet/.test(c('r')) && /second time|second/.test(c('e')));
  t.w.set('CHAMPS.crow.kit.rKind', 2); const r = c('r');
  ok('the cards of the new one do not', /Two of a kind/.test(r) && /"v":\[8,10,12\]/.test(r) && !/Last bullet|while it is loaded|no health left/.test(r + c('e')), r.slice(0, 300));
}
{
  const look = require('../public/champs.js').LIST.crow.look, has = new Set(require('../public/assets/crow.json').clips), u = { chroma: 0, crD: 5 }, q = { ...u, crP: 3, crPT: 2 };
  const need = [u, q].flatMap(v => [...look.armed(v), ...look.gait(v)]);
  ok('every move is in her model', need.every(n => /^two/.test(n) && has.has(n)) && look.upper.every(n => has.has(n)), need.join());
  ok('the second gun shows only with R', !look.hide(u).includes('revolver2') && look.hide({ chroma: 0 }).includes('revolver2') && !look.hide({ chroma: 1, crD: 5 }).includes('revolver') && look.hide({ chroma: 1, crD: 5 }).includes('repeater'));
}
