// Servo's rules, played on the server's clock: real shot to shot gaps in ticks, the reset, the cap, Q, E, R and the emitters
globalThis.ClipperLib = require('../public/clipper.js'); const mm = require('../public/mapgen.js'); globalThis.makeMap = mm; globalThis.editMap = mm.editMap;
const M = require('../public/engine.js'), MAPS = require('../public/maps.js');
let bad = 0; const ok = (n, v, ...x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, ...x); };
const Y = 2130, TICK = 1 / 60;
function mk(o = {}) {
  const w = M.World(MAPS.city), u = w.join('me', 0, 'servo'); w.rules.firstWave = 1e9; w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 18; i++) w.hack.level(u); for (let i = 0; i < 40; i++) for (const k of ['r', 'q', 'w', 'e']) if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  u.x = u.px = -500; u.y = u.py = Y; u.fx = 1; u.fy = 0;
  const dummies = (o.at || [[-100, 0]]).map(([dx, dy]) => { const d = w.hack.dummy(-500 + dx, Y + dy, 'clobber'); d.x = d.px = -500 + dx; d.y = d.py = Y + dy; d.post = { x: d.x, y: d.y }; d.max = d.hp = 90000; d.armor = 0; return d; });
  const T = { w, u, d: dummies[0], ds: dummies, ev: [], n: 0 };
  T.go = s => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); T.n++; for (const e of w.events) T.ev.push({ ...e, n: T.n }); } };
  T.s = c => w.send('me', c);
  T.shots = () => T.ev.filter(e => e.k === 'show' && e.s === 'servoshot');
  T.go(.05); return T;
}
const gaps = list => list.slice(1).map((e, i) => e.n - list[i].n);

// the table: base 0.85, plus 0.275 for each emitter, no items
{ const t = mk(); const got = [0, 1, 2, 3, 4, 5, 6].map(n => { t.u.em = n; return t.w.rate(t.u); });
  ok('attack speed by emitters 0.85 to 2.5', got.every((v, n) => Math.abs(v - (.85 + .275 * n)) < 1e-9), got.map(v => v.toFixed(3)).join(' ')); }

// real gaps between shots, with the emitters held at each count
for (const n of [0, 3, 6]) { const t = mk(); t.s({ k: 'attack', id: t.d.id }); const want = 1 / (.85 + .275 * n);
  for (let i = 0; i < 60 * 8; i++) { t.u.em = n; t.u.emIdle = 0; t.go(TICK); }
  const g = gaps(t.shots()).slice(2), avg = g.reduce((a, b) => a + b, 0) / g.length * TICK;
  ok(`${n} emitters: shots ${Math.round(want * 1000)} ms apart on average`, Math.abs(avg - want) < .004, `measured ${(avg * 1000).toFixed(1)} ms over ${g.length} gaps, ticks ${[...new Set(g)].join('/')}`); }

// six emitters reached by landing shots, then exactly 24 ticks (400 ms) between shots
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(8); const sh = t.shots(), g = gaps(sh).slice(-6);
  ok('the passive alone reaches 6 emitters and 2.5 a second', t.u.em === 6 && g.every(x => x === 24), `emitters ${t.u.em}, last gaps in ticks ${g.join(' ')}`);
  ok('the first shot fires from the first emitter, then they take turns', sh[0].ap === 0 && ['012345', '123450', '234501', '345012', '450123', '501234'].includes(sh.slice(-6).map(e => e.ap).join('')), sh.slice(0, 8).map(e => e.ap).join(' '), '...', sh.slice(-6).map(e => e.ap).join(' '));
  ok('each landed shot lights one', sh.length >= 6 && t.u.log.length > 0, 'shots', sh.length);
  const wind = t.ev.filter(e => e.k === 'wind').length; ok('wind up at the cap is 60 ms of the 400', Math.abs(t.u.def.wind / t.w.rate(t.u) - .06) < 1e-9, wind + ' wind ups'); }

// items on top still stop at 2.5
{ const t = mk(); for (let i = 0; i < 6; i++) t.u.items.push('gloves'); t.w.refresh(t.u); t.s({ k: 'attack', id: t.d.id }); t.go(8);
  const g = gaps(t.shots()).slice(-10); t.u.em = 0; const r0 = t.w.rate(t.u); t.u.em = 6;
  ok('six attack speed items: still 24 ticks apart at most speed', g.every(x => x === 24) && t.w.rate(t.u) === 2.5, `gaps ${g.join(' ')}, rate with 0 emitters ${r0.toFixed(3)}`); }

// decay: stays lit 1.5 s after the last hit, then one goes dark every 0.3 s
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(8); t.s({ k: 'stop' }); const last = t.shots().at(-1).n; const at = s => { while (t.n < last + Math.round(s * 60)) t.go(TICK); return t.u.em; };
  const seen = [at(1.45), at(1.55), at(1.75), at(1.85), at(2.15), at(3.4)]; ok('emitters wait 1.5 s, then go dark one every 0.3 s', seen.join(' ') === '6 5 5 4 3 0', seen.join(' ')); }

// W: a normal shot, then the reset lets the strong one out at once
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(8); const n0 = t.shots().length, h0 = t.d.hp; const c0 = t.shots().length; while (t.shots().length === c0) t.go(TICK); const before = t.shots().at(-1);
  const k0 = t.n; t.s({ k: 'w' }); t.go(1); const after = t.shots().filter(e => e.n > k0)[0], next = t.shots().filter(e => e.n > after.n)[0];
  ok('W right after a shot: the strong shot follows at once', after && after.n - k0 <= 5 && after.n - before.n < 8, after ? `${after.n - before.n} ticks after the last shot, ${after.n - k0} ticks after W` : 'no shot');
  ok('the reset never beats the cap afterwards: the next shot is 400 ms or more later', next && next.n - after.n >= 24, next && next.n - after.n, 'ticks');
  ok('it used all six, then the next shot had one lit again', after && after.emp === 1 && after.used === 6 && after.lit === 0 && next.lit === 1, after && after.used, after && after.lit, next && next.lit);
  const L = t.u.log, plain = L.find(q => q.emp < 0), strong = L.find(q => q.emp === 6), missing = 90000 - (t.d.hp + strong.d);
  void n0; void h0; ok('it hits harder', strong.d > plain.d * 2, plain.d, strong.d); }

// W execute: worked out from the target's missing health
{ const t = mk(); t.u.em = 6; t.d.hp = 40000; t.s({ k: 'w' }); t.go(TICK); t.s({ k: 'attack', id: t.d.id }); t.go(.3);
  const q = t.u.log[0], want = t.u.ad + 6 * (28 + .1 * t.u.ad) + .015 * 6 * 50000; ok('W damage: damage + 6 emitters + 9% of missing health', Math.abs(q.d - Math.round(want)) <= 1, q.d, Math.round(want)); }
{ const t = mk(); t.u.em = 0; t.s({ k: 'w' }); t.go(TICK); t.s({ k: 'attack', id: t.d.id }); t.go(.3); ok('W with no emitters: an ordinary shot', t.u.log[0].d === t.u.ad && t.u.em === 1, t.u.log[0].d, t.u.ad); }

// Q: minions never stop it, one field on the champion
{ const t = mk({ at: [[420, 0]] }), w = t.w, K = M.MINION.melee, m = w.unit({ kind: 'minion', type: 'melee', k: K, team: 1, x: -300, y: Y, r: K.r, max: 5000, ad: 0, range: K.range, lane: 0, pts: [{ x: -300, y: Y }, { x: -300, y: Y }], i: 1, side: 0 }); m.hp = 5000;
  t.s({ k: 'q', x: t.d.x, y: Y }); t.go(1.2); const fields = () => w.zones.filter(z => z.k === 'servofield');
  ok('Q flies through a minion and hits the champion', m.hp === 5000 && t.d.hp < 90000, 'minion', m.hp, 'champion', 90000 - t.d.hp);
  ok('one field, where it hit', fields().length === 1 && Math.hypot(fields()[0].x - t.d.x, fields()[0].y - t.d.y) < 40, fields().length);
  ok('the hit slows 30%, the field does not stack on top', t.d.slowBy === .3, t.d.slowBy); }
{ const t = mk({ at: [[0, 900]] }); t.s({ k: 'q', x: 1000, y: Y }); t.go(1.2); const f = t.w.zones.filter(z => z.k === 'servofield');
  ok('Q at full range: one field at the end', f.length === 1 && Math.abs(f[0].x - (-500 + 40 + 575)) < 25, f.length && f[0].x.toFixed(0)); }
{ const t = mk({ at: [[300, 0]] }); t.s({ k: 'q', x: 1000, y: Y + 2000 }); t.go(.05); t.w.zones.length = 0; const z = { k: 'servofield' }; void z;
  // a field placed on the dummy, then the dummy walks out
  t.d.slow = 0; const w = t.w; w.zones.length = 0; t.u.cd.q = 0; t.s({ k: 'q', x: t.d.x, y: Y }); t.go(1); t.d.slow = 0; t.d.slowBy = 0; t.go(.1);
  const inside = t.d.slow > 0 && Math.abs(t.d.slowBy - .2) < 1e-9; t.d.x = t.d.px = t.d.x + 400; t.go(3 * TICK); ok('field slows 20% inside and stops within a few ticks of leaving', inside && t.d.slow <= 0, inside, t.d.slow.toFixed(3)); }

// E: every enemy once, along the swing, never the far one, and no basic attacks while it turns
{ const t = mk({ at: [[200, 0], [0, -200], [0, 200], [-200, 0], [420, 0]] }); t.s({ k: 'attack', id: t.ds[4].id }); t.go(.6); const n0 = t.n, start = t.ds.map(d => ({ x: d.x, y: d.y }));
  t.s({ k: 'e', x: t.u.x, y: Y + 300 }); t.go(.45); const hitBy = t.ev.filter(e => e.n > n0 && e.k === 'num' && e.by === t.u && e.spell), count = t.ds.map(d => hitBy.filter(e => e.t === d).length);
  ok('E hits each enemy in reach exactly once and not the one out of reach', count.join(' ') === '1 1 1 1 0', count.join(' '));
  const sh = t.shots().filter(e => e.n > n0 && e.n <= n0 + 24); ok('no basic attacks during the sweep', sh.length === 0, sh.length);
  const dir = t.u.sweep ? t.u.sweep.dir : t.ev.find(e => e.s === 'servoe' && e.n > n0).dir; const moved = t.ds.slice(0, 4).map((d, i) => [Math.round(d.x - start[i].x), Math.round(d.y - start[i].y)]);
  // facing +x, cursor straight to +y: counterclockwise. Tangent (-ry, rx): the one ahead (+x) goes +y, the one at +y goes -x
  ok('cursor to the left turns counterclockwise and knocks along the swing', dir === 1 && moved[0][1] > 80 && moved[2][0] < -80 && moved[1][0] > 80 && moved[3][1] < -80, 'dir', dir, JSON.stringify(moved)); }
{ const t = mk({ at: [[0, 200]] }); t.s({ k: 'e', x: t.u.x, y: Y - 300 }); t.go(.02); const d1 = t.u.sweep.dir; t.go(.5);
  const t2 = mk(); t2.s({ k: 'e', x: t2.u.x - 300, y: Y }); t2.go(.02); const d2 = t2.u.sweep.dir; const t3 = mk(); t3.s({ k: 'e', x: t3.u.x + 300, y: Y }); t3.go(.02);
  ok('cursor to the right turns clockwise, straight behind or ahead turns counterclockwise', d1 === -1 && t.d.x - (-500) > 80 && d2 === 1 && t3.u.sweep.dir === 1, d1, Math.round(t.d.x + 500), d2, t3.u.sweep.dir); }

// R: more range, pierce up to the target and never past it, W's thick beam
{ const t = mk({ at: [[250, 0], [400, 0], [600, 0], [700, 0], [600, 120]] }); t.s({ k: 'r' }); t.go(.3);
  ok('R adds range', t.u.range === 475 + 175, t.u.range); const hp = t.ds.map(d => d.hp); t.s({ k: 'attack', id: t.ds[2].id }); t.go(.25);
  const lost = t.ds.map((d, i) => Math.round(hp[i] - d.hp)), s1 = t.u.log[0];
  ok('a basic goes through the line, 60% to the others, not past the target', lost[2] === t.u.ad && lost[0] === Math.round(t.u.ad * .6) && lost[1] === lost[0] && lost[3] === 0 && lost[4] === 0 && s1.n === 3, lost.join(' '));
  t.u.em = 6; t.s({ k: 'stop' }); t.go(.1); t.s({ k: 'w' }); t.go(TICK); t.s({ k: 'attack', id: t.ds[2].id }); const h2 = t.ds.map(d => d.hp); t.go(.25); const lost2 = t.ds.map((d, i) => Math.round(h2[i] - d.hp)), beam = t.shots().at(-1);
  const half = beam.wide; ok('W in R: one thick beam, its drawn width is its hit width', half === (40 + 14 * 6) / 2 && lost2[4] > 0 && lost2[3] === 0 && lost2[2] > lost2[0], 'half width', half, lost2.join(' '));
  t.go(8); ok('R ends after 8 s on its own', !(t.u.sen > 0) && t.u.range === 475, t.u.range); }

console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
