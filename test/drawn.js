// Drawn maps (draw: 1, made in the editor): they clean, build, play, minions walk every lane, every camp can be reached, and the live tools work on them
globalThis.ClipperLib = require('../public/clipper.js'); const mm = require('../public/mapgen.js'); globalThis.makeMap = mm; globalThis.editMap = mm.editMap; globalThis.placeBuildings = mm.placeBuildings;
const Moba = require('../public/engine.js'), MAPS = require('../public/maps.js');
let bad = 0; const said = require('./lib.js').ok, ok = (c, s) => { if (!said(s, c)) bad++; };
const copy = o => JSON.parse(JSON.stringify(o)), base = () => copy(MAPS.drawn), says = w => (w.map.notes || []).filter(q => q.say).map(q => q.say);
const box = (x0, y0, x1, y1) => [[x0, y0, 0, 0, 0, 0], [x1, y0, 0, 0, 0, 0], [x1, y1, 0, 0, 0, 0], [x0, y1, 0, 0, 0, 0]];

/* curves: a circle of four bezier anchors is cut into short pieces and comes out round */
{ const r = 500, k = .5523 * r, c = mm.drawPath({ k: 'plaza', closed: 1, pts: [[-r, 0, 0, k, 0, -k], [0, -r, -k, 0, k, 0], [r, 0, 0, -k, 0, k], [0, r, k, 0, -k, 0]] });
  let l = 0; c.forEach((v, i) => { l += Math.hypot(v.x - c[(i + 1) % c.length].x, v.y - c[(i + 1) % c.length].y); });
  ok(Math.abs(l / (2 * Math.PI * r) - 1) < .01 && c.length > 40, `a drawn circle is round, length ${l.toFixed(0)} from ${c.length} points`);
  ok(mm.drawPath({ k: 'block', pts: box(0, 0, 100, 100) }).length === 4, 'straight corners stay four points');
  ok(mm.drawCopies({ symmetry: 'mirror' }, { k: 'tower', pts: [[-100, -200]] }).length === 4 && mm.drawCopies({ symmetry: 'rotate' }, { k: 'tower', pts: [[-100, -200]] }).length === 2, 'mirror makes four copies, rotate two');
  ok(mm.drawCopies({ symmetry: 'mirror' }, { k: 'tower', pts: [[-100, -200]], one: 1 }).length === 1 && mm.drawCopies({ symmetry: 'mirror' }, { k: 'camp', pts: [[0, -200]] }).length === 2, 'one: 1 makes no copies, a camp on the middle line is one per side'); }

/* cleanMap checks a drawn doc */
{ const d = Moba.cleanMap({ ...base(), turn: 400, lane: -5, symmetry: 'nope', shapes: [...base().shapes, { id: 'a1', k: 'tower', pts: [[1e9, 0]] }, { k: 'magic', pts: [[0, 0]] }, { id: 'x', k: 'camp', type: 'huge', r: 1e6, pts: [[-100, -100, 5, 5, 5, 5], [0, 0]] }, { k: 'lane', pts: [[0, 0]] }, { k: 'path', pts: [[0, 0], [10, 10]], w: 'wide', team: 'red', extra: 1 }] });
  ok(d.draw === 1 && d.turn === 90 && d.lane === 300 && d.symmetry === 'mirror', 'numbers and picks are clamped');
  ok(new Set(d.shapes.map(s => s.id)).size === d.shapes.length, 'ids are unique');
  const cp = d.shapes.find(s => s.id === 'x'); ok(cp && cp.type === 'small' && cp.r === 900 && cp.pts.length === 1 && cp.pts[0].slice(2).every(v => v === 0), 'a camp keeps one anchor, a known type and a sane size: ' + JSON.stringify(cp));
  ok(!d.shapes.some(s => s.k === 'magic') && d.shapes.filter(s => s.k === 'lane').length === base().shapes.filter(s => s.k === 'lane').length, 'unknown kinds and a lane of one point are dropped');
  const pa = d.shapes[d.shapes.length - 1]; ok(pa.k === 'path' && pa.w === 300 && !pa.team && !pa.extra, 'a path gets a width, no team, nothing extra: ' + JSON.stringify(pa));
  ok(d.shapes.find(s => s.k === 'tower' && s.pts[0][0] === 20000), 'far anchors are pulled in');
  const many = Moba.cleanMap({ draw: 1, shapes: Array.from({ length: 900 }, (_, i) => ({ k: 'path', pts: Array.from({ length: 50 }, (_, j) => [i, j]) })) });
  ok(many.shapes.length <= 600 && many.shapes.reduce((n, s) => n + s.pts.length, 0) <= 20000, 'at most 600 shapes and 20000 anchors');
  const kept = Moba.cleanMap({ ...base(), edits: [{ kind: 'add', on: 'brush', line: [[-.3, -.3], [-.2, -.3]], w: 300 }], bld: [{ k: 'cafe', u: -.3, v: -.2 }], off: ['1,2'] });
  ok(kept.edits.length === 1 && kept.bld.length === 1 && kept.off.length === 1 && kept.lanes === 3, 'edits, buildings and lots left empty are kept, lanes counted');
  ok(JSON.stringify(Moba.cleanMap(kept)) === JSON.stringify(kept), 'cleaning twice changes nothing'); }

/* the example map: no complaints, three lanes, blue end first, every camp and both bases joined */
function check(name, doc, lanes, quiet = true, open = true) {
  let w; try { w = Moba.World(Moba.cleanMap(doc)); } catch (e) { ok(0, name + ' does not build: ' + e.stack); return null; }
  const M = w.map, N = M.nav;
  if (quiet) ok(!says(w).length, name + ' has notes: ' + says(w).join(' '));
  ok(M.paths.length === lanes, `${name}: ${lanes} lanes, got ${M.paths.length}`);
  ok(w.joined(), name + ': the lanes join the bases');
  const id = (x, y) => Math.floor((y - N.oy) / N.D) * N.W + Math.floor((x - N.ox) / N.D), seen = new Uint8Array(N.W * N.H), q = [id(M.pad0.x, M.pad0.y)];
  while (q.length) { const c = q.pop(); if (seen[c] || N.clr[c] < 60 || N.block[c]) continue; seen[c] = 1; q.push(c + 1, c - 1, c + N.W, c - N.W); }
  if (open) ok(w.camps.every(c => seen[id(c.x, c.y)]), name + ': every camp can be reached, cut off: ' + w.camps.filter(c => !seen[id(c.x, c.y)]).map(c => c.type).join(' '));
  ok(seen[id(M.pad1.x, M.pad1.y)], name + ': the red base can be reached');
  for (const l of M.paths) { let off = 0; for (let i = 1; i < l.pts.length; i++) for (let t = 0; t < 1; t += .25) { const a = l.pts[i - 1], b = l.pts[i]; if (N.clr[id(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)] < 60) off++; } ok(off <= 2, `${name}: the ${l.name} lane is open all along, ${off} spots blocked`); }
  for (const t of [0, 1]) ok(M.towers.filter(q => q.team === t && q.kind === 'nexus').length === 1, name + ': one nexus a team');
  return w;
}
const w = check('MAPS.drawn', base(), 3);
const nb = w.map.towers.find(t => t.team === 0 && t.kind === 'nexus'), nr = w.map.towers.find(t => t.team === 1 && t.kind === 'nexus');
ok(w.map.paths.every(l => Moba.dist(l.pts[0], nb) < Moba.dist(l.pts[0], nr)), 'lanes start at the blue end');
ok(w.map.towers.filter(t => t.guard).length === 4, 'two nexus towers a team, got ' + w.map.towers.filter(t => t.guard).length);
ok(w.map.camps.some(c => c.type === 'baron') && w.map.camps.some(c => c.type === 'dragon'), 'the two pits are baron and dragon');

/* variations */
{ const d = base(); d.symmetry = 'rotate'; const top = d.shapes.find(s => s.k === 'lane' && s.w === 700); d.shapes.push({ ...copy(top), id: 'bot', pts: top.pts.map(([x, y, a, b, c, e]) => [x, -y, a, -b, c, -e]) }); check('rotated', d, 3); }
{ const d = base(); d.shapes = d.shapes.filter(s => !(s.k === 'lane' && s.w === 650) && !((s.k === 'tower' || s.k === 'inhib') && s.pts[0][1] === 0)); check('two lanes', d, 2); }
{ const d = base(); d.shapes = d.shapes.filter(s => s.k !== 'lane'); d.shapes.push({ id: 'whole', k: 'lane', w: 700, pts: [[-3500, -500, 0, 0, 500, -1500], [3500, -500, -500, -1500, 0, 0]] }, { id: 'mid', k: 'lane', pts: [[-3300, 0, 0, 0, 0, 0], [3300, 0, 0, 0, 0, 0]] });
  const v = check('lanes drawn whole', d, 3, false); if (v) ok(!says(v).some(s => /lane/i.test(s)), 'whole lanes make no lane notes: ' + says(v).join(' ')); }
{ const d = base(); d.shapes.push({ id: 'solo', k: 'block', one: 1, pts: box(-3200, -2600, -2900, -2300) }); const v = check('one block, no copies', d, 3);
  if (v) { const T = v.map.gen.T, at = (x, y) => { const q = T({ x, y }); return v.nav.walkable(q.x, q.y); }; ok(!at(-3050, -2450) && at(3050, -2450) === w.nav.walkable(T({ x: 3050, y: -2450 }).x, T({ x: 3050, y: -2450 }).y), 'the block stands only where it was drawn'); } }
{ const d = base(), p = { id: 'st', k: 'path', w: 300, pts: [[-3000, -2400, 0, 0, 0, 0], [-2500, -2950, 0, 0, 0, 0]] }; d.shapes.push(p, { id: 'bk', k: 'block', pts: box(-2850, -2700, -2650, -2500) });
  const v = check('a block over a path', d, 3), T = v && v.map.gen.T, at = (x, y) => { const q = T({ x, y }); return v.nav.walkable(q.x, q.y); };
  if (v) ok(!at(-2750, -2600), 'the block over the path is solid');
  d.shapes.push({ ...p, id: 'st2' }); const u = Moba.World(Moba.cleanMap(d)), Tu = u.map.gen.T, q = Tu({ x: -2750, y: -2600 }); ok(u.nav.walkable(q.x, q.y), 'a path drawn after it opens it again'); }
{ const d = base(); d.shapes = d.shapes.filter(s => s.k !== 'nexus' && s.k !== 'base'); d.shapes.push({ id: 'shut', k: 'block', pts: box(-1100, -1650, -800, -650) }, { id: 'shut2', k: 'block', pts: box(-1250, -1450, -650, -850) });
  const v = check('broken on purpose', d, 3, false, false), s = v ? says(v).join(' ') : ''; ok(/Blue has no nexus/.test(s) && /Red has no nexus/.test(s) && /no bases/.test(s) && /Small camp at -950, -1150 is walled in/.test(s), 'notes say what is missing: ' + s); }
{ let v; try { v = Moba.World(Moba.cleanMap({ draw: 1, shapes: [] })); } catch (e) { ok(0, 'an empty drawing still makes a map: ' + e.message); } if (v) ok(/no ground/.test(says(v).join(' ')) && v.map.paths.length === 1, 'an empty drawing says there is no ground'); }

/* a match with six bots for four minutes: no errors, nothing becomes NaN */
{ const v = Moba.World(Moba.cleanMap(base())), ks = Moba.ROSTER; for (const t of [0, 1]) for (let i = 0; i < 3; i++) v.addBot(t, ks[(i * 2 + t) % ks.length], { mode: 'fight' });
  try { for (let i = 0; i < 60 * 60 * 4 && !v.over; i++) v.tick(); } catch (e) { ok(0, 'bot match: ' + e.stack); }
  ok(!v.champs.some(c => [c.x, c.y, c.hp, c.gold].some(Number.isNaN)), 'no champion is NaN'); ok(v.units.filter(u => u.kind === 'minion').length > 0, 'minions are out');
  ok(v.champs.reduce((n, c) => n + c.score.minions, 0) > 10, 'bots farm minions: ' + v.champs.reduce((n, c) => n + c.score.minions, 0)); }

/* minions walk every lane to the other side: the enemy has only a nexus that cannot be hurt and no minions */
for (const team of [0, 1]) { const v = Moba.World(Moba.cleanMap(base())); v.opt.safe = true; v.units = v.units.filter(u => !(u.kind === 'building' && u.team !== team && u.type !== 'nexus'));
  const far = v.map.paths.map(() => 0), lane = l => { const p = team ? l.pts.slice().reverse() : l.pts, at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Moba.dist(p[i - 1], p[i])); return { p, at, L: at[at.length - 1] }; }, ls = v.map.paths.map(lane);
  const prog = (u, l) => { let best = 1e9, k = 0; for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((u.x - a.x) * dx + (u.y - a.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(a.x + dx * t - u.x, a.y + dy * t - u.y); if (d < best) { best = d; k = (l.at[i - 1] + t * Math.hypot(dx, dy)) / l.L; } } return k; };
  for (let i = 0; i < 60 * 75; i++) { v.units = v.units.filter(u => !(u.kind === 'minion' && u.team !== team)); v.tick(); if (i % 30 === 0) for (const u of v.units) if (u.kind === 'minion' && u.team === team && !u.dead) far[u.lane] = Math.max(far[u.lane], prog(u, ls[u.lane])); }
  far.forEach((f, i) => ok(f > .85, `${team ? 'red' : 'blue'} minions walk the ${v.map.paths[i].name} lane to the other side, got ${(f * 100).toFixed(0)}%`)); }

/* the live tools: draw, erase, move and delete a wall, a building, a new city look, a camp moved, undo */
{ const v = Moba.World(Moba.cleanMap(base())), g = v.map.gen, raw = g.raw, sh = p => mm.share(raw, [p])[0];
  const walls0 = JSON.stringify(v.map.walls); let e = v.mapOp({ add: { kind: 'add', on: 'brush', line: [sh({ x: -2400, y: -1000 }), sh({ x: -2200, y: -1000 })], w: 300 } });
  ok(!e.err && v.map.brush.length > w.map.brush.length, 'brush can be drawn: ' + e.err);
  e = v.mapOp({ add: { kind: 'cut', on: 'all', line: [sh({ x: -1500, y: -1000 }), sh({ x: -1300, y: -800 })], w: 300 } }); ok(!e.err && JSON.stringify(v.map.walls) !== walls0, 'walls can be erased: ' + e.err);
  const wallAt = (x0, y0) => { const W = mm.pieces(v.map.gen.walls); for (let r = 0; r < 3000; r += 50) for (let a = 0; a < 6.28; a += .3) { const p = { x: x0 + r * Math.cos(a), y: y0 + r * Math.sin(a) }; if (p.x < -60 && p.y < -60 && W.some(w => inPoly(w[0], p) && !w.slice(1).some(h => inPoly(h, p)))) return p; } };
  const inPoly = (a, q) => { let c = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const u = a[i], z = a[j]; if (u.y > q.y !== z.y > q.y && q.x < (z.x - u.x) * (q.y - u.y) / (z.y - u.y) + u.x) c = !c; } return c; };
  const q = wallAt(-2300, -900), k = q && mm.grabWall(raw, g.walls, q, true); ok(k, 'a wall can be picked up');
  if (k) { const n0 = v.map.walls.length; e = v.mapOp({ add: { kind: 'shape', from: k.from, rings: [], one: k.one, free: k.free } }); ok(!e.err && v.map.walls.length < n0, 'a wall can be deleted: ' + e.err + ' ' + n0 + ' to ' + v.map.walls.length); }
  const q2 = wallAt(-1500, -2600), k2 = q2 && mm.grabWall(v.map.gen.raw, v.map.gen.walls, q2, true); if (k2) { e = v.mapOp({ add: { kind: 'shape', from: k2.from, rings: k2.rings.map(r => ({ hole: r.hole, p: r.p.map(([a, b]) => [a + .02, b]) })), one: k2.one, free: k2.free } }); ok(!e.err, 'a wall can be moved: ' + e.err); } else ok(0, 'a second wall to move');
  e = v.mapOp({ set: { bld: [{ k: 'store', u: -2600 / raw.reach.x, v: -1600 / raw.reach.y, w: 300, l: 300, h: 200, s: 1, a: 0 }] } }); ok(!e.err && v.map.bld.length === 4 && v.map.gen.raw === raw, 'a building is placed and copied, the drawing is not built again');
  e = v.mapOp({ set: { seed: 99 } }); ok(!e.err && v.doc.seed === 99 && v.doc.edits.length === 4 && v.doc.draw === 1, 'a new city look keeps the drawing and the edits');
  const camp = v.map.camps.find(c => c.type === 'ember' || c.type === 'flow'), orb = v.map.gen.raw.orbits[camp.orbit], to = { x: -1800, y: -1300 };
  e = v.mapOp({ set: { shapes: v.doc.shapes.map(s => s.id === orb.id ? { ...s, pts: [[to.x, to.y, 0, 0, 0, 0]] } : s) } }); ok(!e.err && e.what === 'moved a camp', 'a camp can be moved: ' + e.err);
  ok(v.map.gen.raw.camps.filter(c => c.type === 'buff').some(c => c.x === to.x && c.y === to.y) && v.map.gen.raw.camps.filter(c => c.type === 'buff').length === 4, 'the camp and its copies moved');
  const n = v.doc.edits.length; e = v.mapOp({ undo: 1 }); e = v.mapOp({ undo: 1 }); ok(!e.err && v.doc.edits.length === n && v.doc.seed !== 99, 'undo goes back: ' + e.err);
  e = v.mapOp({ doc: MAPS.city }); ok(!e.err && !v.doc.draw, 'the city can be loaded over it'); e = v.mapOp({ doc: MAPS.drawn }); ok(!e.err && v.doc.draw, 'and the drawn map over that'); }

console.log(bad ? bad + ' drawn map checks failed' : 'drawn maps ok'); process.exit(bad ? 1 : 0);
