// The target frame: what the card of a unit says, alone and over a slow line, and that it never shows somebody you cannot see
const { M, MAPS, ok, wait, up, until, online } = require('./lib.js');
const Net = require('../public/net.js');
const fs = require('fs');
global.document = { getElementById: () => null };
const { STATES } = require('../public/target.js')({});

{ const w = M.World(MAPS.city), u = w.join('a', 0, 'clobber'), t = w.join('b', 1, 'eon');
  t.items = ['x'].map(() => Object.keys(M.ITEMS)[0]); w.refresh(t);
  let c = Net.card(w, t);
  ok('a champion: stats, items and score', c.st.ad === t.ad && c.st.armor === +t.armor.toFixed(2) && c.it.join() === t.items.join() && c.sc.join() === '0,0,0');
  ok('attack range, flat pen, and what comes back a second', c.st.range === t.range && c.st.fpen === 0 && c.st.fmpen === 0 && c.st.regen > 0 && c.st.mreg > 0);
  ok('nothing is on them at first', !c.fx.length, JSON.stringify(c.fx));
  ok('mana is on the card, full at first', c.mana.join() === t.manaMax + ',' + t.manaMax);
  t.manaMax = 300; t.mana = 120.4; ok('and what is left of it', Net.card(w, t).mana.join() === '120,300');
  const before = c.st.ms;
  Object.assign(t, { slow: 2, slowBy: .4, stun: 1, ign: { left: 3 }, charm: { left: 1, fear: .5 }, fore: { left: 2 }, weakT: 1, weakBy: 30 }); t.buffs.baron = 50;
  c = Net.card(w, t); const has = s => c.fx.find(q => q.s === s);
  ok('a slow with how strong it is and how long it lasts', has('slow') && has('slow').n === 40 && has('slow').t === 2);
  ok('stuns, fears, buffs and the rest', ['stun', 'ignite', 'fear', 'fore', 'weak', 'baron'].every(has), c.fx.map(q => q.s).join());
  ok('the move speed is the one right now', c.st.ms < before, c.st.ms, before);
  t.force = 2; t.forceT = 3; ok('their own stacks, like over the ability bar', Net.card(w, t).fx.some(q => q.a === 'passive' && q.n === 2));
  const secret = JSON.stringify(Net.card(w, t)); ok('not their gold or cooldowns', !/gold|"cd"/.test(secret));
  const b = Net.card(w, w.units.find(q => q.type === 'tower')); ok('a tower has no items, score or move speed', !b.it && !b.sc && b.st.ms == null && b.st.ad > 0);
  w.nextWave = 0; for (let i = 0; i < 1200 && !w.units.some(q => q.kind === 'minion'); i++) w.tick(); const m = w.units.find(q => q.kind === 'minion'); ok('a minion too', m && Net.card(w, m).st.ms > 0 && Net.card(w, m).st.ad > 0);
  for (const key of Object.keys(M.CHAMPS)) { const q = w.join('k' + key, 1, key); for (const k of 'qwer') q.rank[k] = 1; w.tick(); const d = JSON.stringify(Net.card(w, q)); if (/null/.test(d)) ok(key + ' has a card', false, d); }
  const src = fs.readFileSync(__dirname + '/../public/net.js', 'utf8'), part = src.slice(src.indexOf('const states ='), src.indexOf('const card =')), used = new Set([...part.matchAll(/(?:left|add)\('(\w+)'/g)].map(q => q[1]).concat(['ember', 'flow', 'baron', 'sugar', 'rush', 'fear', 'charm']));
  ok('everything on them has a name and a picture', [...used].every(k => STATES[k] && STATES[k][0] && (STATES[k][2] || STATES[k][4])) && Object.keys(STATES).every(k => used.has(k)), [...used].filter(k => !STATES[k]).join());
}

const { srv, player, server, started } = online();
(async () => {
  await up(server);
  const A = player('Ann', 'clobber'); await until(() => A.code);
  const B = player('Bob', 'ike', A.code); await until(() => A.lobby && A.lobby.all.length > 1);
  A.L.send({ k: 'start' }); await started(A, B);
  const a = A.M, b = B.M, put = async d => { A.L.send({ k: 'hack', x: -400, y: 2130 }); B.L.send({ k: 'hack', x: -400 + d, y: 2130 }); await wait(900); };
  await put(250);
  ok('nothing is sent before you click somebody', !a.tg);
  A.L.send({ k: 'look', id: b.me.id });
  ok('the one you clicked is sent', await until(() => a.tg && a.tg.id === b.me.id, 2000));
  ok('with the stats they see themselves', a.tg && Math.abs(a.tg.st.ad - b.me.ad) < 1 && Math.abs(a.tg.st.armor - b.me.armor) < 1);
  ok('the other player is told nothing', !b.tg);
  await put(4500); a.tg = null;
  A.L.send({ k: 'look', id: b.me.id }); await wait(900);
  ok('not while you cannot see them', !a.tg);
  await put(250); ok('and again once you do', await until(() => a.tg, 2000));
  A.L.send({ k: 'look', id: null }); await wait(500); a.tg = null; await wait(600);
  ok('nobody any more', !a.tg);
  for (const id of ['x', 1e9, -1, {}, 1.5]) A.L.send({ k: 'look', id });
  await wait(500); ok('nonsense does nothing', !a.tg && A.L.open !== false);
  srv.kill(); process.exit();
})();
