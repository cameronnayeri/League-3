// Servo's rules, played on the server's clock: shots counted in ticks, bolts in flight, the reset, R's lasers, W, E and the emitters
globalThis.ClipperLib = require('../public/clipper.js'); const mm = require('../public/mapgen.js'); globalThis.makeMap = mm; globalThis.editMap = mm.editMap;
const M = require('../public/engine.js'), MAPS = require('../public/maps.js');
let bad = 0; const ok = (n, v, ...x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, ...x); };
const Y = 2130, X = -500, TICK = 1 / 60;
function mk(o = {}) {
  const w = M.World(MAPS.city), u = w.join('me', 0, o.key || 'servo'); w.rules.firstWave = 1e9; w.nextWave = 1e9; for (const c of w.camps) c.next = 1e9;
  for (let i = 1; i < 18; i++) w.hack.level(u); for (let i = 0; i < 40; i++) for (const k of ['r', 'q', 'w', 'e']) if (w.canRank(u, k)) { w.send('me', { k: 'rank', a: k }); w.tick(); }
  u.x = u.px = X; u.y = u.py = Y; u.fx = 1; u.fy = 0;
  const ds = (o.at || [[400, 0]]).map(([dx, dy]) => { const d = w.hack.dummy(X + dx, Y + dy, 'clobber'); d.x = d.px = X + dx; d.y = d.py = Y + dy; d.post = { x: d.x, y: d.y }; d.max = d.hp = 90000; d.armor = 0; return d; });
  const T = { w, u, d: ds[0], ds, ev: [], tk: 0 };
  T.go = s => { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); T.tk++; for (const e of w.events) T.ev.push({ ...e, tk: T.tk }); } };
  T.s = c => w.send('me', c); T.of = s => T.ev.filter(e => e.k === 'show' && e.s === s);
  T.go(.05); return T;
}
const gaps = l => l.slice(1).map((e, i) => e.tk - l[i].tk), fired = t => t.of('servoshot');

// the passive: base 0.85, plus 0.275 for each emitter, capped at 2.5
{ const t = mk(); const got = [0, 1, 2, 3, 4, 5, 6].map(n => { t.u.em = n; return t.w.rate(t.u); });
  ok('attack speed by emitters 0.85 to 2.5', got.every((v, n) => Math.abs(v - (.85 + .275 * n)) < 1e-9), got.map(v => v.toFixed(3)).join(' ')); }
for (const n of [0, 3, 6]) { const t = mk(); t.s({ k: 'attack', id: t.d.id }); const want = 1 / (.85 + .275 * n);
  for (let i = 0; i < 60 * 8; i++) { t.u.em = n; t.u.emIdle = 0; t.go(TICK); }
  const g = gaps(fired(t)).slice(2), avg = g.reduce((a, b) => a + b, 0) / g.length * TICK;
  ok(`${n} emitters: bolts leave ${Math.round(want * 1000)} ms apart`, Math.abs(avg - want) < .004, `measured ${(avg * 1000).toFixed(1)} ms over ${g.length} gaps`); }

// bolts: they fly, then hit, and only then light an emitter. The ramp still reaches 2.5 with the flight time in it
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(.5); const f = fired(t)[0], land = t.of('servoland')[0], fly = (400 - 40) / 3000 * 60;
  ok('a bolt flies about 360 / 3000 s before it lands', f && land && f.mode === 'bolt' && Math.abs(land.tk - f.tk - fly) <= 2, f && land && `${land.tk - f.tk} ticks, about ${fly.toFixed(1)} expected`);
  const t2 = mk(); t2.s({ k: 'attack', id: t2.d.id }); while (!fired(t2).length) t2.go(TICK); const em0 = t2.u.em || 0, hp0 = t2.d.hp; t2.go(TICK);
  ok('nothing happens when it leaves', em0 === 0 && !t2.u.em && t2.d.hp === hp0, t2.u.em); t2.go(.3); ok('it lights one when it lands', t2.u.em === 1 && t2.d.hp < hp0, t2.u.em);
  t.go(8); const g = gaps(fired(t)).slice(-6), sh = fired(t), landed = t.of('servoland').length;
  ok('the ramp reaches 6 emitters and 24 ticks between bolts', t.u.em === 6 && g.every(x => x === 24), t.u.em, g.join(' '));
  ok('every bolt that left landed, and the emitters went up one per landing until six', landed === sh.length || landed === sh.length - 1, landed, 'landed of', sh.length);
  ok('the first leaves from emitter 1, then they take turns', sh[0].ap === 0 && ['012345', '123450', '234501', '345012', '450123', '501234'].includes(sh.slice(-6).map(e => e.ap).join('')), sh.slice(0, 7).map(e => e.ap).join(' '));
  const t3 = mk(); for (let i = 0; i < 6; i++) t3.u.items.push('gloves'); t3.w.refresh(t3.u); t3.s({ k: 'attack', id: t3.d.id }); t3.go(8); ok('six attack speed items still stop at 24 ticks', gaps(fired(t3)).slice(-6).every(x => x === 24), gaps(fired(t3)).slice(-6).join(' ')); }
{ const t = mk(); let up = 0, prev = 0; t.s({ k: 'attack', id: t.d.id }); for (let i = 0; i < 60 * 3; i++) { t.go(TICK); const e = t.u.em || 0; if (e !== prev) { up += e - prev; prev = e; } }
  ok('exactly one emitter per landed bolt', up === Math.min(6, t.of('servoland').length), up, t.of('servoland').length); }
// a bolt keeps going after he walks away
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); while (!fired(t).length) t.go(TICK); t.s({ k: 'move', x: X - 600, y: Y }); t.go(.4);
  ok('he walks away at once and the bolt still lands', t.of('servoland').length === 1 && t.u.x < X - 50, Math.round(t.u.x - X)); }

// Q: a normal bolt, Q at once, the strong one follows while the first is still flying
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(8); t.u.em = 6; const c0 = fired(t).length; while (fired(t).length === c0) t.go(TICK); const plain = fired(t).at(-1), k0 = t.tk;
  t.s({ k: 'q' }); let both = 0; for (let i = 0; i < 20; i++) { t.go(TICK); both = Math.max(both, t.w.shots.filter(s => s.k === 'servobolt' || s.k === 'servoemp').length); }
  const strong = fired(t).find(e => e.tk > k0), lands = t.of('servoland').filter(e => e.tk > plain.tk);
  ok('Q right after a bolt: the strong one leaves after the wind up of 6 emitters', strong && strong.emp === 1 && strong.used === 6 && strong.tk - k0 <= 5, strong && `${strong.tk - k0} ticks after Q`);
  ok('both are in the air together', both === 2, both);
  ok('the plain bolt lands after Q and starts the emitters again, then the strong one adds one', lands.length === 2 && lands[0].emp === 0 && lands[1].emp === 1 && lands[1].used === 6 && t.u.em === 2, lands.map(e => e.emp).join(' '), t.u.em);
  t.go(2); const next = fired(t).find(e => e.tk > strong.tk);
  ok('after it, the next bolt waits at his new speed, Q emptied the emitters', next && next.tk - strong.tk >= Math.floor(60 / 1.125), next && `${next.tk - strong.tk} ticks (${Math.round((next.tk - strong.tk) / .06)} ms)`); }
{ const t = mk(); t.u.em = 6; t.s({ k: 'q' }); t.go(.5); ok('while Q waits, his attack speed is the emptied one', t.w.rate(t.u) === .85 && t.u.ovArm === 1, t.w.rate(t.u)); }
{ const t = mk(); t.u.em = 6; t.d.hp = 40000; t.s({ k: 'q' }); t.go(TICK); t.s({ k: 'attack', id: t.d.id }); t.go(.5);
  const q = t.u.log[0], want = t.u.ad + 6 * (28 + .1 * t.u.ad) + .015 * 6 * 50000; ok('Q damage: damage + 6 emitters + 9% of missing health, read when it lands', Math.abs(q.d - Math.round(want)) <= 1 && q.mode === 'bolt', q.d, Math.round(want)); }
{ const t = mk(); t.u.em = 0; t.s({ k: 'q' }); t.go(TICK); t.s({ k: 'attack', id: t.d.id }); t.go(.5); ok('Q with no emitters: one ordinary bolt', t.u.log[0].d === t.u.ad && t.u.em === 1 && fired(t)[0].used === 0, t.u.log[0].d); }
// what it was when it left is what it does: R and new emitters after launch change nothing
{ const t = mk(); t.u.em = 6; t.s({ k: 'q' }); t.go(TICK); t.s({ k: 'attack', id: t.d.id }); while (!fired(t).length) t.go(TICK); t.u.sen = 8; t.u.em = 3; t.d.hp = 40000; t.go(.4);
  const q = t.u.log[0], want = t.u.ad + 6 * (28 + .1 * t.u.ad) + .015 * 6 * 50000; ok('a strong bolt in the air stays a bolt with 6 emitters when R starts', q.mode === 'bolt' && Math.abs(q.d - Math.round(want)) <= 1, q.mode, q.d); }

// R: lasers that hit at once, through the line, never past the target
{ const t = mk({ at: [[250, 0], [400, 0], [600, 0], [700, 0], [600, 120]] }); t.s({ k: 'r' }); t.go(.3);
  ok('R adds range', t.u.range === 650, t.u.range); const hp = t.ds.map(d => d.hp); t.s({ k: 'attack', id: t.ds[2].id }); const n0 = fired(t).length; while (fired(t).length === n0) t.go(TICK);
  const lost = t.ds.map((d, i) => Math.round(hp[i] - d.hp)), f = fired(t).at(-1);
  ok('a laser hits the tick it fires: the target, 60% to the others on the line, none past it', f.mode === 'laser' && lost[2] === t.u.ad && lost[0] === Math.round(t.u.ad * .6) && lost[1] === lost[0] && lost[3] === 0 && lost[4] === 0, lost.join(' '));
  ok('lasers leave nothing in the air', !t.w.shots.some(s => s.k === 'servobolt'), t.w.shots.length);
  t.u.em = 6; t.s({ k: 'stop' }); t.go(.1); t.s({ k: 'q' }); t.go(TICK); const h2 = t.ds.map(d => d.hp); t.s({ k: 'attack', id: t.ds[2].id }); const n1 = fired(t).length; while (fired(t).length === n1) t.go(TICK);
  const lost2 = t.ds.map((d, i) => Math.round(h2[i] - d.hp)), b = fired(t).at(-1);
  ok('Q in R: one thick beam at once, drawn as wide as it hits', b.mode === 'laser' && b.emp === 1 && b.wide === (40 + 14 * 6) / 2 && lost2[4] > 0 && lost2[3] === 0 && lost2[2] > lost2[0], 'half width', b.wide, lost2.join(' '));
  t.go(8); ok('R ends after 8 s on its own', !(t.u.sen > 0) && t.u.range === 475, t.u.range); }
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); while (!fired(t).length) t.go(TICK); t.s({ k: 'stop' }); t.s({ k: 'r' }); t.go(.5);
  ok('a bolt fired before R stays a bolt and lands as one', t.u.log[0] && t.u.log[0].mode === 'bolt' && t.of('servoland').length === 1, t.u.log[0] && t.u.log[0].mode); }

// decay
{ const t = mk(); t.s({ k: 'attack', id: t.d.id }); t.go(8); t.s({ k: 'stop' }); t.go(.3); const last = t.of('servoland').at(-1).tk, at = s => { while (t.tk < last + Math.round(s * 60)) t.go(TICK); return t.u.em; };
  const seen = [at(1.45), at(1.55), at(1.75), at(1.85), at(2.15), at(3.4)]; ok('emitters wait 1.5 s after the last landing, then go dark one every 0.3 s', seen.join(' ') === '6 5 5 4 3 0', seen.join(' ')); }

// W: charge, then a slow ball at 750 that only champions stop, one field
{ const t = mk({ at: [[500, 0]] }), w = t.w, K = M.MINION.melee, m = w.unit({ kind: 'minion', type: 'melee', k: K, team: 1, x: X + 200, y: Y, r: K.r, max: 5000, ad: 0, range: K.range, lane: 0, pts: [{ x: X + 200, y: Y }, { x: X + 200, y: Y }], i: 1, side: 0 }); m.hp = 5000;
  t.s({ k: 'w', x: t.d.x, y: Y }); const k0 = t.tk; t.go(1.5); const go = t.of('servow')[0], hit = t.of('servowhit')[0], fields = w.zones.filter(z => z.k === 'servofield'), want = 21 + (500 - 40 - 30 - t.d.r * .8) / 750 * 60;
  ok('W charges 0.35 s, then flies at 750', go && Math.abs(go.tk - k0 - 21) <= 1 && hit && Math.abs(hit.tk - k0 - want) <= 3, go && go.tk - k0, hit && hit.tk - k0, 'expected about', want.toFixed(0));
  ok('it flies through a minion and hits the champion', m.hp === 5000 && t.d.hp < 90000, m.hp);
  ok('one field where it hit, the 30% slow does not stack with the field', fields.length === 1 && t.d.slowBy === .3, fields.length, t.d.slowBy); }
{ const t = mk({ at: [[0, 900]] }); t.s({ k: 'w', x: 1000, y: Y }); t.go(1.5); const f = t.w.zones.filter(z => z.k === 'servofield'); ok('W at full range: one field at the end', f.length === 1 && Math.abs(f[0].x - (X + 40 + 575)) < 15, f.length && Math.round(f[0].x - X)); }

// E: reach 340, every enemy once, knocked 420 along the swing at 1300
{ const t = mk({ at: [[300, 0], [0, -300], [0, 300], [-300, 0], [480, 0]] }), walk = t.w.nav.walkable; let o = null; // open ground: nothing in the way within 560
  const B = t.w.map.box; for (let x = B.x0; x < B.x1 && !o; x += 50) for (let y = B.y0; y < B.y1 && !o; y += 50) { let free = true; for (let a = 0; a < 6.3 && free; a += .2) for (let r = 0; r <= 560 && free; r += 40) free = walk(x + Math.cos(a) * r, y + Math.sin(a) * r); if (free) o = { x, y }; }
  const place = (q, x, y) => { q.x = q.px = x; q.y = q.py = y; q.post = { x, y }; }; place(t.u, o.x, o.y); [[300, 0], [0, -300], [0, 300], [-300, 0], [480, 0]].forEach(([a, b], i) => place(t.ds[i], o.x + a, o.y + b)); t.u.fx = 1; t.u.fy = 0;
  t.s({ k: 'attack', id: t.ds[4].id }); t.go(.5); const n0 = t.tk, start = t.ds.map(d => ({ x: d.x, y: d.y }));
  t.s({ k: 'e', x: t.u.x, y: t.u.y + 300 }); t.go(1); const hits = t.ev.filter(e => e.tk > n0 && e.k === 'num' && e.by === t.u && e.spell), count = t.ds.map(d => hits.filter(e => e.t === d).length);
  ok('E reaches 340: each enemy in reach once, not the one at 480', count.join(' ') === '1 1 1 1 0', count.join(' '));
  ok('no basic attacks while it winds up and turns', fired(t).filter(e => e.tk > n0 && e.tk <= n0 + 36).length === 0);
  const moved = t.ds.slice(0, 4).map((d, i) => [Math.round(d.x - start[i].x), Math.round(d.y - start[i].y)]), far = moved.map(([a, b]) => Math.round(Math.hypot(a, b)));
  ok('counterclockwise: each knocked 420 along the swing', moved[0][1] > 400 && moved[1][0] > 400 && moved[2][0] < -400 && moved[3][1] < -400 && far.every(v => Math.abs(v - 420) < 15), JSON.stringify(moved)); }
{ const t = mk({ at: [[0, 300]] }); t.s({ k: 'e', x: t.u.x, y: Y - 300 }); t.go(.22); const d1 = t.u.sweep.dir; t.go(.8); const t3 = mk(); t3.s({ k: 'e', x: t3.u.x + 300, y: Y }); t3.go(.22); const t4 = mk(); t4.s({ k: 'e', x: t4.u.x - 300, y: Y }); t4.go(.22);
  ok('clockwise when the cursor is to the right, counterclockwise straight ahead or behind', d1 === -1 && t.d.x - X > 400 && t3.u.sweep.dir === 1 && t4.u.sweep.dir === 1, d1, Math.round(t.d.x - X)); }
// E's wind up: 0.2 s while he keeps moving, then the same sweep. It starts the way he faced when E was pressed. A stun stops it
{ const t = mk(), K = { eWind: globalThis.Cast.LIST.servo.kit.eWind[1] }; t.s({ k: 'move', x: t.u.x, y: t.u.y + 2000 }); t.go(.3); const y0 = t.u.y, f0 = Math.atan2(t.u.fy, t.u.fx); t.s({ k: 'e', x: t.u.x + 300, y: t.u.y }); t.go(.18);
  const mid = { up: !!t.u.eUp, sweep: !!t.u.sweep, moved: t.u.y - y0 }; t.go(.04); const y1 = t.u.y, at = t.u.sweep && t.u.sweep.a0; t.go(.2); const still = Math.abs(t.u.y - y1);
  ok(`E winds up for ${K.eWind} s before the sweep, and he keeps moving meanwhile`, K.eWind === .2 && mid.up && !mid.sweep && t.u.sweep && mid.moved > 50, JSON.stringify(mid));
  ok('the sweep starts the way he faced when E was pressed, and he stands while it turns, as before', Math.abs(at - f0) < .1 && still < 1e-6, at, f0, still); }
{ const t = mk(); t.s({ k: 'e', x: t.u.x + 300, y: t.u.y }); t.go(.1); t.u.stun = .5; t.go(.6); ok('a stun during the wind up stops E: no sweep', !t.u.sweep && !t.u.eUp && !t.ev.some(e => e.k === 'show' && e.s === 'servoe'), !!t.u.sweep); }
{ require('../public/tips.js'); const row = globalThis.Tips.ROWS.servo.e.find(r => r.kit === 'eWind'); ok('the ability card shows the wind up', row && row.v[0] === .2, row && row.v); }
// terrain: a knock toward a wall stops at the wall and never ends inside it
{ const t = mk({ at: [[300, 0]] }), walk = t.w.nav.walkable; let spot = null;
  for (let x = -3000; x < 3000 && !spot; x += 40) for (let y = -2000; y < 2400 && !spot; y += 40) if (walk(x, y) && walk(x + 300, y) && walk(x + 300, y + 80) && !walk(x + 300, y + 240) && walk(x + 150, y)) spot = { x, y };
  const u = t.u, d = t.d; u.x = u.px = spot.x; u.y = u.py = spot.y; d.x = d.px = spot.x + 300; d.y = d.py = spot.y; d.post = { x: d.x, y: d.y }; u.fx = 1; u.fy = 0; t.go(TICK); t.s({ k: 'e', x: u.x, y: u.y + 300 }); t.go(1);
  ok('a knock into a wall stops at the wall, never inside it', walk(d.x, d.y) && d.y - spot.y > 40 && d.y - spot.y < 240, Math.round(d.y - spot.y), 'of 420, wall inside 240'); }
// E knocks someone into W's field
{ const t = mk({ at: [[300, 0], [300, 420]] }); t.s({ k: 'w', x: t.ds[1].x, y: t.ds[1].y }); t.go(1.4); const f = t.w.zones.find(z => z.k === 'servofield');
  t.u.fx = 1; t.u.fy = 0; t.s({ k: 'e', x: t.u.x, y: Y + 300 }); t.go(.75); const a = t.ds[0];
  ok('E knocks an enemy into W\'s field and the field slows them', f && Math.hypot(a.x - f.x, a.y - f.y) < f.r && a.slow > 0 && Math.abs(a.slowBy - .2) < 1e-9, f && Math.round(Math.hypot(a.x - f.x, a.y - f.y)), a.slowBy); }

// other champions: attacks exactly as far apart as their attack speed says
for (const key of ['eon', 'snorkel', 'smokey']) /* not Clobber: his combo raises his speed during the fight */ { const t = mk({ key, at: [[key === 'clobber' ? 120 : 400, 0]] }); t.s({ k: 'attack', id: t.d.id }); t.go(6); const sw = t.ev.filter(e => (e.k === 'swing' || e.k === 'loose') && e.u === t.u), g = gaps(sw).slice(3), avg = g.reduce((a, b) => a + b, 0) / g.length * TICK, want = 1 / t.w.rate(t.u);
  ok(`${key}: attacks ${Math.round(want * 1000)} ms apart`, Math.abs(avg - want) < .004, `measured ${(avg * 1000).toFixed(1)} ms`); }

console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
