/* MOBA rules. No drawing, no mouse, no clock of its own: feed it commands, call tick(), read the state.
   Runs the same in a page or in node, so a server can own the match later. y points up, blue starts bottom left. */
(function (root) {
const TICK = 1 / 60, clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rr = (a, b) => a + Math.random() * (b - a);

/* ---------- numbers to tune ---------- */
const RULES = {
  startGold: 500, trickle: 2, firstWave: 5, waveEvery: 30, cannonEvery: 3, xpRange: 1500, inhibDown: 240, baronFrom: 600, recall: 6, sight: 500, chase: 750,
  gold: { dist: 180, extra: 80, spread: 50, fly: 1.4, gap: .3, size: 110, keep: 50, near: 1500 } }; // gold: the catch mechanic
const MINION = {
  melee: { hp: 480, ad: 12, range: 60, as: 1.1, r: 40, ms: 325, gold: 21, xp: 60, grow: 20 }, caster: { hp: 300, ad: 23, range: 500, as: .667, r: 36, ms: 325, gold: 14, xp: 30, grow: 12, shot: 900 },
  cannon: { hp: 900, ad: 40, range: 300, as: .9, r: 52, ms: 325, gold: 60, xp: 90, grow: 50, shot: 1100 }, super: { hp: 1600, ad: 180, range: 120, as: .8, r: 60, ms: 325, gold: 60, xp: 95, grow: 90 } };
const MONSTER = {
  wolf: { name: 'Wolf', hp: 720, ad: 22, range: 80, as: .7, r: 58, ms: 390, gold: 52, xp: 80, tall: 80 }, pup: { name: 'Pup', hp: 260, ad: 8, range: 60, as: .8, r: 38, ms: 400, gold: 14, xp: 22, tall: 50 },
  stone: { name: 'Stone', hp: 420, ad: 13, range: 70, as: .6, r: 48, ms: 340, gold: 27, xp: 42, tall: 70 },
  ember: { name: 'Ember', hp: 1900, ad: 50, range: 130, as: .55, r: 88, ms: 330, gold: 95, xp: 140, tall: 150, buff: 'ember' }, flow: { name: 'Flow', hp: 1900, ad: 50, range: 130, as: .55, r: 88, ms: 330, gold: 95, xp: 140, tall: 150, buff: 'flow' },
  dragon: { name: 'Dragon', hp: 4000, ad: 82, range: 250, as: .5, r: 130, ms: 300, gold: 40, coins: 5, xp: 260, tall: 190, boss: 1 }, baron: { name: 'Baron', hp: 9000, ad: 170, range: 420, as: .6, r: 170, ms: 0, gold: 70, coins: 8, xp: 600, tall: 320, boss: 1 } };
const CAMP = { wolves: { of: ['wolf', 'pup', 'pup'], first: 10, again: 90 }, stones: { of: ['stone', 'stone', 'stone'], first: 10, again: 90 }, ember: { of: ['ember'], first: 20, again: 180 }, flow: { of: ['flow'], first: 20, again: 180 },
  dragon: { of: ['dragon'], first: 120, again: 240 }, pit: { of: ['dragon'], first: 120, again: 240 }, baron: { of: ['baron'], first: 360, again: 360 } };
const BUILDING = { tower: { name: 'Tower', hp: 2400, ad: 165, range: 750, as: .83, r: 88, gold: 250 }, inhib: { name: 'Inhibitor tower', hp: 2800, ad: 190, range: 750, as: .83, r: 100, gold: 200 }, nexus: { name: 'Nexus', hp: 4000, ad: 0, range: 0, as: 1, r: 150, gold: 0 } };
const ITEMS = {
  blade: { name: 'Long blade', cost: 350, ad: 12, note: '+12 damage' }, heart: { name: 'Red heart', cost: 400, hp: 160, note: '+160 health' }, boots: { name: 'Boots', cost: 300, ms: 45, only: 1, note: '+45 move speed' },
  vest: { name: 'Plate vest', cost: 450, armor: 30, note: '+30 armor' }, gloves: { name: 'Quick gloves', cost: 400, as: 18, note: '+18% attack speed' }, stone: { name: 'Clear stone', cost: 500, haste: 12, note: '+12 ability haste' },
  fang: { name: 'Fang', cost: 950, ad: 22, steal: 10, note: '+22 damage, heal for 10% of it' }, purse: { name: 'Lucky purse', cost: 600, hp: 80, purse: 1, only: 1, note: '+80 health, catch circle 30% bigger, catches pay 25% more' } };
const at = (a, r) => a[clamp(r, 1, a.length) - 1];
const CHAMPS = {
  wren: { name: 'Wren', role: 'Fast fighter who dives in', hp: 610, hpG: 98, ad: 63, adG: 3.6, armor: 30, arG: 4, as: .7, asG: 3, ms: 345, range: 125, body: 62, regen: 3, wind: .2,
    passive: ['Quick fingers', 'Catching gold makes your next attack hit 35% harder and gives a burst of speed.'],
    q: ['Lunge', 'Dash and cut everyone you pass. Resets your attack. A kill gives back half the cooldown.'], w: ['Shrug off', 'Take 70% less damage for a moment, then slash around you, harder the more you blocked.'],
    e: ['Tag', 'Throw a knife. If it hits, press E again to leap to that target.'], r: ['Drop in', 'Leap to a spot and crash down. Hurts more the lower they are. A kill halves the cooldown.'],
    cd: { q: [8, 7.5, 7, 6.5, 6], w: [13, 12, 11, 10, 9], e: [12, 11, 10, 9, 8], r: [90, 75, 60] }, reach: { q: 340, e: 900, r: 650 } },
  anvil: { name: 'Anvil', role: 'Tanky brawler who shoves', hp: 690, hpG: 112, ad: 64, adG: 3.2, armor: 36, arG: 5, as: .63, asG: 2.2, ms: 335, range: 140, body: 70, regen: 5, wind: .24,
    passive: ['Heavy pockets', 'Catching gold gives you a small shield. It stacks up to 5 times.'],
    q: ['Hammer', 'Swing in a wide arc in front of you. Slows everyone hit.'], w: ['Brace', 'Gain a shield and burn everyone near you while it holds.'],
    e: ['Charge', 'Run forward, knock minions aside and shove the first big enemy. A wall behind them stuns.'], r: ['Quake', 'Three slams around you while you keep walking. The last one knocks everyone up.'],
    cd: { q: [7, 6.5, 6, 5.5, 5], w: [13, 12, 11, 10, 9], e: [14, 13, 12, 11, 10], r: [110, 95, 80] }, reach: { q: 340, e: 600, r: 420 } } };
/* test champions brought over from the kiting trainer. Same numbers, but nobody has mana here */
const VN = { pct: [.85, .95, 1.05, 1.15, 1.25], w: [.04, .055, .07, .085, .1], wMin: [40, 55, 70, 85, 100], e: [50, 85, 120, 155, 190], wall: [75, 127.5, 180, 232.5, 285], rAd: [35, 50, 65], rDur: [8, 10, 12], cut: [.3, .4, .5] };
const EZ = { q: [20, 45, 70, 95, 120], w: [80, 135, 190, 245, 300], e: [80, 130, 180, 230, 280], r: [350, 600, 850], rMin: [150, 225, 300] };
const JX = { first: [.15, .275, .4, .525, .65], more: [.075, .1375, .2, .2625, .325], reach: [100, 125, 150, 175, 200], w: [10, 60, 110, 160, 210], slow: [.4, .5, .6, .7, .8], e: [90, 140, 190, 240, 290], r: [200, 350, 500], miss: [.25, .3, .35] };
Object.assign(CHAMPS, {
  vayne: { name: 'Vayne', test: 1, role: 'Ranged. Tumbles, true damage, stealth', hp: 550, hpG: 103, ad: 60, adG: 2.35, armor: 23, arG: 4.6, as: .658, asG: 3.3, ms: 330, range: 550, body: 58, regen: 3.5, wind: .17544, shot: 2000,
    passive: ['Night Hunter', 'Faster when walking toward an enemy champion.'], q: ['Tumble', 'Roll a short way. Resets your attack and the next shot hits harder.'], w: ['Silver Bolts', 'Passive. Every third hit on the same target does bonus true damage.'], e: ['Condemn', 'Knock a target back. If they hit a wall they are stunned.'], r: ['Final Hour', 'More damage, shorter Tumble cooldown, and each Tumble hides you for a second.'],
    cd: { q: [6, 5, 4, 3, 2], w: [0, 0, 0, 0, 0], e: [20, 18, 16, 14, 12], r: [100, 85, 70] }, reach: { q: 300, e: 550, r: 0 } },
  ezreal: { name: 'Ezreal', test: 1, role: 'Ranged. Skillshots and a blink', hp: 600, hpG: 102, ad: 60, adG: 2.75, armor: 24, arG: 4.2, as: .625, asG: 2.5, ms: 325, range: 550, body: 58, regen: 3.5, wind: .18839, shot: 2000,
    passive: ['Rising Spell Force', 'Landing abilities speeds up your attacks, up to 5 stacks.'], q: ['Mystic Shot', 'A long shot that stops on the first enemy. Landing it takes 1.5 seconds off every cooldown.'], w: ['Essence Flux', 'Marks a champion or boss. Your next hit on them pops it.'], e: ['Arcane Shift', 'Blink, then fire a bolt at a nearby enemy, marked ones first.'], r: ['Trueshot Barrage', 'After a second, a huge wave crosses the whole map.'],
    cd: { q: [5.5, 5.25, 5, 4.75, 4.5], w: [8, 8, 8, 8, 8], e: [26, 23, 20, 17, 14], r: [120, 105, 90] }, reach: { q: 1200, w: 1200, e: 475, r: 0 } },
  jinx: { name: 'Jinx', test: 1, role: 'Ranged. Minigun, rockets and traps', hp: 630, hpG: 105, ad: 59, adG: 3.15, armor: 26, arG: 4.7, as: .625, asG: 1.4, ms: 325, range: 525, body: 58, regen: 3.75, wind: .16875, shot: 2750,
    passive: ['Get Excited', 'Very fast for 6 seconds after killing a champion, boss or building.'], q: ['Switcheroo', 'Swap between a minigun that speeds up and rockets with more range that splash.'], w: ['Zap', 'A fast long shot that slows the first enemy it hits.'], e: ['Flame Chompers', 'Throw three traps that hold champions and monsters in place.'], r: ['Death Rocket', 'Flies across the map. Hits harder the further it goes and the more hurt they are.'],
    cd: { q: [.9, .9, .9, .9, .9], w: [8, 7, 6, 5, 4], e: [24, 20.5, 17, 13.5, 10], r: [85, 65, 45] }, reach: { w: 1500, e: 925, r: 0 } } });
const BLINK = { cd: 240, len: 400 }, RUSH = { cd: 180, dur: 8, up: .35 }, BUFFT = 90, BARONT = 150;
const xpFor = l => 220 + 90 * l, maxRank = k => k === 'r' ? 3 : 5;

/* ---------- map: takes the settings copied from the map maker ---------- */
function loadMap(p) {
  let m = root.makeMap(p); if (p.edits && p.edits.length && root.editMap) m = Object.assign({}, m, root.editMap(m, p.edits));
  const a = (p.turn || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), T = v => { const x = v.x, y = -v.y; return { x: x * c - y * s, y: x * s + y * c }; };
  const step = ps => ps.map(q => q.flatMap((v, i) => { const b = q[(i + 1) % q.length], n = Math.max(1, Math.ceil(dist(v, b) / 350)); return Array.from({ length: n }, (_, k) => T({ x: v.x + (b.x - v.x) * k / n, y: v.y + (b.y - v.y) * k / n })); }));
  const M = { lanes: p.lanes, laneW: p.lane, midW: p.midLane || p.lane, notes: m.notes || [], ground: step(m.ground), bases: step(m.bases), walls: step(m.walls), brush: step(m.brush), river: step(m.river), jungle: step(m.jungle), clear: step(m.clearings), camps: [], towers: [] };
  M.paths = m.lanes.map(l => l.map(T)).map((pts, i) => ({ pts, w: i === 2 ? M.midW : M.laneW, name: ['top', 'bottom', 'middle'][i] }));
  const all = M.ground.flat(); M.box = { x0: Math.min(...all.map(v => v.x)), x1: Math.max(...all.map(v => v.x)), y0: Math.min(...all.map(v => v.y)), y1: Math.max(...all.map(v => v.y)) };
  /* walking grid with the distance to the nearest wall in every cell */
  const D = 40, pad = 3, ox = M.box.x0 - pad * D, oy = M.box.y0 - pad * D, W = Math.ceil((M.box.x1 - ox) / D) + pad, H = Math.ceil((M.box.y1 - oy) / D) + pad, clr = new Float32Array(W * H), ok = new Uint8Array(W * H);
  const fill = (ps, val) => { for (let j = 0; j < H; j++) { const y = oy + (j + .5) * D + .013, xs = []; for (const q of ps) for (let i = 0, k = q.length - 1; i < q.length; k = i++) { const u = q[i], v = q[k]; if (u.y > y !== v.y > y) xs.push((v.x - u.x) * (y - u.y) / (v.y - u.y) + u.x); } xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] - ox) / D - .5)); x < W && ox + (x + .5) * D <= xs[i + 1]; x++) ok[j * W + x] = val; } };
  fill(M.ground, 1); fill(M.walls, 0);
  for (let i = 0; i < W * H; i++) clr[i] = ok[i] ? 1e6 : 0;
  const rel = (i, j, d) => { if (clr[j] + d < clr[i]) clr[i] = clr[j] + d; }, S2 = D * Math.SQRT2;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; rel(i, i - 1, D); rel(i, i - W, D); rel(i, i - W - 1, S2); rel(i, i - W + 1, S2); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; rel(i, i + 1, D); rel(i, i + W, D); rel(i, i + W + 1, S2); rel(i, i + W - 1, S2); }
  const solid = ok.slice(), bush = new Uint8Array(W * H); let patches = 0; // every patch of brush gets its own number
  for (const q of M.brush) { let ar = 0; q.forEach((v, i) => { const b = q[(i + 1) % q.length]; ar += v.x * b.y - b.x * v.y; }); if (Math.abs(ar) < 20000) continue; ok.fill(0); fill([q], 1); patches++; for (let i = 0; i < W * H; i++) if (ok[i] && solid[i]) bush[i] = patches; }
  M.nav = { D, ox, oy, W, H, clr, bush, block: new Uint8Array(W * H) };
  /* which lane each tower guards, and how far out it stands */
  const onLane = (v, red) => { let best = null; M.paths.forEach((l, li) => { const pts = red ? l.pts.slice().reverse() : l.pts; let run = 0; for (let i = 1; i < pts.length; i++) { const q = foot(v, pts[i - 1], pts[i]); if (!best || q.d < best.d - 1) best = { d: q.d, lane: li, out: run + q.t * dist(pts[i - 1], pts[i]) }; run += dist(pts[i - 1], pts[i]); } }); return best; };
  for (const t of m.towers) { const v = T(t), o = onLane(v, t.team === 'red'); M.towers.push({ kind: t.kind, team: t.team === 'red' ? 1 : 0, x: v.x, y: v.y, lane: o.lane, out: o.out, off: o.d }); }
  for (const team of [0, 1]) { const nx = M.towers.find(t => t.kind === 'nexus' && t.team === team), mine = M.towers.filter(t => t.team === team && t.kind === 'tower').sort((a, b) => dist(a, nx) - dist(b, nx)); mine.slice(0, 2).forEach(t => { if (t.off > 60) { t.guard = true; t.lane = -1; } }); M['spawn' + team] = { x: nx.x, y: nx.y }; }
  /* camps: on each side the small ones take turns being wolves and stones, buffs take turns being ember and flow. The upper pit is baron */
  const pits = m.camps.filter(c => c.type === 'boss').map(c => T(c)).sort((a, b) => (b.y - b.x) - (a.y - a.x)), mine = { small: [0, 0], buff: [0, 0] };
  m.camps.map(c => Object.assign(T(c), { type: c.type, r: c.r })).sort((a, b) => Math.min(dist(a, M.spawn0), dist(a, M.spawn1)) - Math.min(dist(b, M.spawn0), dist(b, M.spawn1)) || a.x - b.x).forEach(v => { let type; const side = dist(v, M.spawn0) < dist(v, M.spawn1) ? 0 : 1;
    if (v.type === 'boss') type = pits.length === 1 ? 'pit' : pits.findIndex(q => dist(q, v) < 1) < pits.length / 2 ? 'baron' : 'dragon';
    else type = { small: ['wolves', 'stones'], buff: ['ember', 'flow'] }[v.type][mine[v.type][side]++ % 2];
    M.camps.push({ type, x: v.x, y: v.y, r: v.r, side }); });
  M.oneBuff = mine.buff[0] === 1 && mine.buff[1] === 1;
  /* pads where champions appear: behind the nexus */
  for (const team of [0, 1]) { const n = M['spawn' + team], l = Math.hypot(n.x, n.y) || 1; let best = n; for (let d = 420; d > 150; d -= 30) { const q = { x: n.x + n.x / l * d * -1, y: n.y + n.y / l * d * -1 }; if (clearAt(M.nav, q.x, q.y) > 60) { best = q; break; } } M['pad' + team] = best; }
  return M;
}
function foot(v, a, b) { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((v.x - a.x) * dx + (v.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return { t, d: Math.hypot(v.x - a.x - dx * t, v.y - a.y - dy * t), x: a.x + dx * t, y: a.y + dy * t }; }
const cell = (n, x, y) => { const i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D); return i < 0 || j < 0 || i >= n.W || j >= n.H ? -1 : j * n.W + i; };
const clearAt = (n, x, y) => { const c = cell(n, x, y); return c < 0 ? 0 : n.clr[c]; };
const walkC = (n, c) => c >= 0 && n.clr[c] >= 60 && !n.block[c], walkable = (n, x, y) => walkC(n, cell(n, x, y));
function stamp(n, t, v) { const R = t.r + 25; for (let x = t.x - R; x <= t.x + R; x += n.D / 2) for (let y = t.y - R; y <= t.y + R; y += n.D / 2) if (Math.hypot(x - t.x, y - t.y) <= R) { const c = cell(n, x, y); if (c >= 0) n.block[c] = v; } }
function see(n, a, b) { const d = dist(a, b), k = Math.ceil(d / (n.D * .5)); for (let i = 1; i <= k; i++) if (!walkable(n, a.x + (b.x - a.x) * i / k, a.y + (b.y - a.y) * i / k)) return false; return true; }
function nearFree(n, x, y) { if (walkable(n, x, y)) return { x, y }; for (let r = n.D / 2; r < 2600; r += n.D / 2) { const k = Math.max(8, Math.round(r / 12)); for (let i = 0; i < k; i++) { const t = i / k * 6.2832, u = x + Math.cos(t) * r, v = y + Math.sin(t) * r; if (walkable(n, u, v)) return { x: u, y: v }; } } return { x, y }; }
/* shortest way around the walls */
let gS = null, fr = null, st = null, stampN = 0;
function route(n, a, b0) {
  const b = nearFree(n, b0.x, b0.y); if (see(n, a, b)) return [b];
  const N = n.W * n.H; if (!gS || gS.length !== N) { gS = new Float32Array(N); fr = new Int32Array(N); st = new Int32Array(N); stampN = 0; } stampN += 2;
  const s0 = nearFree(n, a.x, a.y), s = cell(n, s0.x, s0.y), e = cell(n, b.x, b.y), ex = e % n.W, ey = e / n.W | 0, H = c => { const dx = Math.abs(c % n.W - ex), dy = Math.abs((c / n.W | 0) - ey); return Math.max(dx, dy) + .4142 * Math.min(dx, dy); };
  const heap = [], hf = [], put = (c, f) => { let i = heap.length; heap.push(c); hf.push(f); while (i) { const p = i - 1 >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = c; hf[i] = f; };
  const take = () => { const c = heap[0], x = heap.pop(), f = hf.pop(), L = heap.length; if (L) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= L) break; if (k + 1 < L && hf[k + 1] < hf[k]) k++; if (hf[k] >= f) break; heap[i] = heap[k]; hf[i] = hf[k]; i = k; } heap[i] = x; hf[i] = f; } return c; };
  gS[s] = 0; st[s] = stampN; fr[s] = -1; put(s, H(s)); let found = false;
  while (heap.length) { const c = take(); if (c === e) { found = true; break; } if (st[c] === stampN + 1) continue; st[c] = stampN + 1;
    for (let k = 0; k < 8; k++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k], q = c + dx + dy * n.W; if (!walkC(n, q) || (k > 3 && (!walkC(n, c + dx) || !walkC(n, c + dy * n.W)))) continue; if (st[q] === stampN + 1) continue; const g = gS[c] + (k > 3 ? 1.4142 : 1); if (st[q] !== stampN || g < gS[q]) { gS[q] = g; st[q] = stampN; fr[q] = c; put(q, g + H(q)); } } }
  if (!found) return [b];
  const pts = []; for (let c = e; c >= 0; c = fr[c]) pts.push({ x: n.ox + (c % n.W + .5) * n.D, y: n.oy + ((c / n.W | 0) + .5) * n.D }); pts.reverse(); pts[pts.length - 1] = b;
  const out = []; let from = a, i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !see(n, from, pts[j])) j--; out.push(pts[j]); from = pts[j]; i = j; } if (!out.length) out.push(b); return out;
}

/* what one unit can see: spread out from it, stop at walls */
function spot(n, vis, x, y, range) { const cx = Math.floor((x - n.ox) / n.D), cy = Math.floor((y - n.oy) / n.D), R = Math.round(range / n.D), W = n.W, H = n.H, c0 = cy * W + cx; if (cx < 0 || cy < 0 || cx >= W || cy >= H) return; vis[c0] = 1;
  const scan = (row, s0, e0, xx, xy, yx, yy) => { if (s0 < e0) return; let ns = 0; for (let j = row; j <= R; j++) { let blocked = false; for (let dx = -j, dy = -j; dx <= 0; dx++) { const X = cx + dx * xx + dy * xy, Y = cy + dx * yx + dy * yy, l = (dx - .5) / (dy + .5), r = (dx + .5) / (dy - .5); if (s0 < r) continue; if (e0 > l) break; const inn = X >= 0 && Y >= 0 && X < W && Y < H, c = Y * W + X; if (inn && dx * dx + dy * dy <= R * R) vis[c] = 1; const wall = !inn || n.clr[c] < 1; if (blocked) { if (wall) { ns = r; continue; } blocked = false; s0 = ns; } else if (wall && j < R) { blocked = true; scan(j + 1, s0, l, xx, xy, yx, yy); ns = r; } } if (blocked) break; } };
  for (const [a, b, c, d] of [[1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1], [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0], [1, 0, 0, -1]]) scan(1, 1, 0, a, b, c, d); }

/* ---------- the match ---------- */
function World(mapSettings, opt = {}) {
  const CL = !!opt.client, M = loadMap(mapSettings); if (opt.flip) { for (const t of M.towers) t.team = 1 - t.team; [M.pad0, M.pad1] = [M.pad1, M.pad0]; [M.spawn0, M.spawn1] = [M.spawn1, M.spawn0]; }
  const n = M.nav, rules = Object.assign({}, RULES, { gold: Object.assign({}, RULES.gold, opt.gold) });
  const w = { map: M, rules, t: 0, units: [], champs: [], traps: [], shots: [], zones: [], coins: [], camps: [], events: [], over: null, wave: 0, nextWave: rules.firstWave, team: [{ dragons: 0, baron: 0, towers: 0, kills: 0 }, { dragons: 0, baron: 0, towers: 0, kills: 0 }], cheat: {} };
  /* ---------- fog of war and brush ---------- */
  const SIGHTS = { champ: 1250, minion: 900, building: 1100 }, vis = [new Uint8Array(n.W * n.H), new Uint8Array(n.W * n.H)], inBush = [new Set(), new Set()]; let lookT = 0; w.vis = vis; w.inBush = inBush; w.lookN = 0;
  function look() { if (--lookT > 0) return; lookT = 6; w.lookN++; for (const team of [0, 1]) { vis[team].fill(0); inBush[team].clear(); } const done = [[], []]; for (const u of w.units) { if (u.team > 1 || u.dead || u.gone) continue; if (u.kind === 'minion') { if (!w.bushAt(u.x, u.y) && done[u.team].some(q => Math.abs(q.x - u.x) + Math.abs(q.y - u.y) < 170)) continue; done[u.team].push(u); } spot(n, vis[u.team], u.x, u.y, SIGHTS[u.kind]); if (u.kind !== 'building') { const b = n.bush[cell(n, u.x, u.y)]; if (b) inBush[u.team].add(b); } } 
    for (const c of w.camps) for (const team of [0, 1]) if (vis[team][cell(n, c.x, c.y)]) c.known[team] = c.up; }
  w.bushAt = (x, y) => n.bush[cell(n, x, y)] || 0;
  w.lit = (team, x, y) => { const c = cell(n, x, y); if (c < 0 || !vis[team][c]) return false; const b = n.bush[c]; return !b || inBush[team].has(b); };
  w.sees = (team, u) => u.team === team || !(u.hide > 0) && ( u.kind === 'building' || u.shownT > 0 || w.cheat.map || team > 1 || w.lit(team, u.x, u.y));
  /* the only thing a client should ever be sent */
  w.view = team => ({ units: w.units.filter(u => w.sees(team, u)), shots: w.shots.filter(s => s.team === team || w.cheat.map || w.lit(team, s.x, s.y)), traps: w.traps.filter(z => z.team === team || w.cheat.map || w.lit(team, z.x, z.y)), zones: w.zones.filter(z => z.team === team || w.cheat.map || w.lit(team, z.x, z.y) || (z.by && w.sees(team, z.by))) });
  if (CL) { w.client = true; w.rshots = []; w.sees = () => true; w.view = () => ({ units: w.units, shots: w.shots.concat(w.rshots), traps: w.traps, zones: w.zones }); }
  let ids = 1; const emit = (k, d) => w.events.push(Object.assign({ k }, d)), inbox = [];
  const unit = o => { const u = Object.assign({ id: ids++, hp: o.max, fx: o.team === 1 ? -1 : 1, fy: 0, px: o.x, py: o.y, atk: 0, wind: null, tgt: null, hit: 9, slow: 0, slowBy: 0, stun: 0, root: 0, knock: null, burn: null, armor: 0, shield: 0, dead: false }, o); w.units.push(u); return u; };
  const foes = (a, b) => a.team !== b.team && !b.dead && !b.gone, reach = (a, b, r) => dist(a, b) <= r + a.r + b.r;
  const around = (x, y, r, team, f) => { for (const u of w.units) if (u.team !== team && !u.dead && !u.gone && !(u.kind === 'building') && Math.hypot(u.x - x, u.y - y) <= r + u.r) f(u); };

  for (const t of M.towers) { const b = BUILDING[t.kind], u = unit({ kind: 'building', type: t.kind, name: t.guard ? 'Nexus tower' : b.name, team: t.team, x: t.x, y: t.y, r: b.r, max: b.hp, ad: b.ad, range: b.range, as: b.as, armor: 40, lane: t.lane, out: t.out, guard: !!t.guard, b, heat: 0, back: 0 }); stamp(n, u, 1); }
  for (const c of M.camps) w.camps.push({ type: c.type, def: CAMP[c.type], x: c.x, y: c.y, r: c.r, next: CAMP[c.type].first, alive: [], up: false, count: 0, known: [false, false] });
  const blds = team => w.units.filter(u => u.kind === 'building' && u.team === team);
  /* a lane falls from the outside in, then either lane's inhibitor opens the nexus towers, then the nexus */
  w.open = b => { if (b.dead || b.gone) return false; const all = blds(b.team); if (b.type === 'nexus') return !all.some(u => u.guard && !u.gone); if (b.guard) return all.some(u => u.type === 'inhib' && u.gone) || !all.some(u => u.type === 'inhib'); return !all.some(u => u !== b && !u.gone && !u.guard && u.type === 'tower' && u.lane === b.lane && u.out > b.out + 50) ; };
  const inhibDown = (team, lane) => blds(team).some(u => u.type === 'inhib' && u.lane === lane && u.gone);

  /* ---------- champions ---------- */
  w.join = (pid, team, key, o = {}) => { const c = CHAMPS[key], pad = M['pad' + team], u = unit({ kind: 'champ', key, def: c, name: o.name || c.name, pid, team, x: pad.x, y: pad.y, r: c.body, max: c.hp, range: c.range, level: 1, xp: 0, pts: 1, rank: { q: 0, w: 0, e: 0, r: 0 }, cd: { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0 }, gold: rules.startGold, items: [], order: null, path: null, dash: null, cast: null, buf: null, sbuf: null, buffs: {}, stackShield: 0, idle: 0, streak: 0, hide: 0, rk: false, rev: 0, revT: 0, force: 0, forceT: 0, ex: 0, exT: 0, dummy: !!o.dummy, score: { kills: 0, deaths: 0, caught: 0, missed: 0, minions: 0, monsters: 0, earned: 0 }, lastLand: 0, respawn: 0 }); w.champs.push(u); refresh(u); u.hp = u.max; return u; };
  function refresh(u) { const c = u.def, L = u.level - 1, s = k => u.items.reduce((a, i) => a + (ITEMS[i][k] || 0), 0), old = u.max, tm = w.team[u.team];
    u.max = Math.round(c.hp + c.hpG * L + s('hp')); if (old && u.max !== old) u.hp = clamp(u.hp + Math.max(0, u.max - old), 1, u.max); if (u.dead) u.hp = 0;
    u.ad = Math.round((c.ad + c.adG * L + s('ad') + (u.buffs.baron ? 40 : 0) + (u.buffs.hour ? at(VN.rAd, u.rank.r) : 0)) * (1 + .06 * tm.dragons)); u.armor = c.armor + c.arG * L + s('armor'); u.as = Math.min(2.5, c.as * (1 + c.asG * L / 100 + s('as') / 100)); u.haste = s('haste') + (u.buffs.flow ? 15 : 0); u.steal = s('steal'); u.purse = s('purse') ? 1 : 0;
    u.ms = c.ms + s('ms'); u.power = 1 + .06 * tm.dragons; }
  w.refresh = refresh;
  /* attacks per second right now, including what builds up in a fight */
  const rate = u => { if (u.key === 'ezreal') return Math.min(2.5, u.as + .0625 * u.force); if (u.key !== 'jinx') return u.as; const R = u.rank.q, v = (u.rk || !R ? u.as - (u.rk ? .1 * Math.max(0, u.as - .625) : 0) : u.as + (u.rev ? .625 * (at(JX.first, R) + (u.rev - 1) * at(JX.more, R)) : 0)) * (1 + .25 * u.ex); return Math.min(u.ex ? 9 : 2.5, v); }; w.rate = rate;
  w.state = (u, k) => { const V = u.key === 'vayne', J = u.key === 'jinx'; if (V && k === 'q') return { on: u.buffs.tumble > 0 }; if (V && k === 'r' && u.buffs.hour) return { on: true, t: u.buffs.hour.toFixed(0) }; if (V && k === 'w') return { passive: true }; if (J && k === 'q') return { on: u.rk, t: !u.rk && u.rev ? u.rev + '/3' : '' }; if (k === 'r' && u.cast && u.cast.big) return { on: true }; return {}; };
  w.note = u => u.key === 'ezreal' && u.force ? `Spell Force ${u.force}/5` : u.key === 'jinx' ? u.exT > 0 ? `Excited ${u.exT.toFixed(0)}` : u.rk ? 'Rockets' : 'Minigun' : '';
  const speed = u => { let v = u.ms; if (u.kind === 'champ') { v *= 1 + (u.buffs.rush ? RUSH.up : 0) + (u.buffs.quick ? .25 : 0) + (u.exT > 0 ? 1.75 * u.exT / 6 : 0); if (u.key === 'vayne' && u.moving && w.champs.some(t => t.team !== u.team && !t.dead && w.sees(u.team, t) && dist(u, t) < 2000 && (t.x - u.x) * u.fx + (t.y - u.y) * u.fy > dist(u, t) * .5)) v += u.buffs.hour ? 90 : 30; if (u.home) v *= 1.4; } if (u.slow > 0) v *= 1 - u.slowBy; return u.root > 0 ? 0 : v > 490 ? v * .5 + 230 : v > 415 ? v * .8 + 83 : v; };
  w.speed = speed;
  const cool = (u, k) => w.cheat.cd ? .3 : at(u.def.cd[k], u.rank[k]) * 100 / (100 + u.haste) * (u.key === 'vayne' && k === 'q' && u.buffs.hour ? 1 - at(VN.cut, u.rank.r) : 1);
  w.cool = (u, k) => k === 'd' ? BLINK.cd : k === 'f' ? RUSH.cd : u.rank[k] ? cool(u, k) : 1;
  function give(u, g) { if (CL) return; u.gold += g; u.score.earned += g; }
  function learn(u, x) { if (CL || u.level >= 18) return; u.xp += x; while (u.level < 18 && u.xp >= xpFor(u.level)) { u.xp -= xpFor(u.level); u.level++; u.pts++; refresh(u); emit('level', { u }); } }
  const canRank = (u, k) => u.pts > 0 && u.rank[k] < maxRank(k) && (k === 'r' ? u.level >= [6, 11, 16][u.rank.r] : u.rank[k] < Math.ceil(u.level / 2)); w.canRank = canRank;

  /* ---------- damage and dying ---------- */
  function damage(src, t, raw, o = {}) {
    if (CL) return 0; if (t.dead || t.gone || w.over) return 0; if (t.kind === 'building' && !w.open(t)) { if (src && src.kind === 'champ') emit('blocked', { u: src, t }); return 0; }
    let d = raw * 100 / (100 + (o.pure ? 0 : t.armor)); if (src && src.kind === 'champ' && src.power && o.spell) d *= src.power;
    if (t.kind === 'champ') { if (w.cheat.god && !t.dummy) d = 0; if (t.guardT > 0) { t.blocked += d * .7; d *= .3; } t.recall = 0; t.hurtT = 0; const s = Math.min(d, t.shield); if (s > 0) { t.shield -= s; d -= s; } const k = Math.min(d, t.stackShield); if (k > 0) { t.stackShield -= k; d -= k; } }
    t.hp -= d; t.hit = 0; if (src && src.kind === 'champ') { emit('num', { t, n: d, spell: !!o.spell, by: src }); if (src.steal && !o.burn) src.hp = Math.min(src.max, src.hp + d * src.steal / 100 * (o.spell ? .4 : 1)); t.last = src; if (t.kind === 'champ') { for (const m of w.units) if (m.team === t.team && !m.dead && m.kind === 'minion' && !m.home && dist(m, t) < 1000 && dist(m, src) - src.r < rules.sight) { m.aggro = 2; m.mad = src; m.skip = 0; m.think = 0; } for (const b of w.units) if (b.kind === 'building' && b.team === t.team && !b.gone && b.range && reach(b, src, b.range) && reach(b, t, b.range + 300)) { b.tgt = src; b.heat = 0; } } }
    if (t.kind === 'monster' && src) wake(t, src);
    if (t.hp <= 0) die(t, src); return d;
  }
  function wake(t, src) { const c = t.camp; if (c.calm > 0 || src.kind !== 'champ') return; if (!c.foe) emit('wake', { t }); c.foe = src; c.calmT = 0; }
  function shareOut(t, k, by) { // everyone close enough on the other side gets the xp and a coin of their own
    const near = w.champs.filter(c => c.team !== t.team && !c.dead && !c.dummy && dist(c, t) < rules.xpRange), split = near.length > 1 ? .62 : 1;
    for (const c of near) learn(c, k.xp * split); const pay = w.champs.filter(c => c.team !== t.team && !c.dead && !c.dummy && dist(c, t) < rules.gold.near); for (const c of pay) for (let i = 0; i < (k.coins || 1); i++) toss(c, t, k.gold * (pay.length > 1 ? .7 : 1), k); }
  function die(t, by) {
    t.hp = 0; t.hit = 0; const killer = by && by.kind === 'champ' ? by : null;
    if (killer && killer.key === 'jinx' && (t.kind === 'champ' || t.kind === 'building' || (t.k && t.k.boss))) { killer.ex = Math.min(5, killer.ex + 1); killer.exT = 6; emit('excited', { u: killer }); }
    if (t.kind === 'building') { t.gone = true; stamp(n, t, 0); if (t.type === 'nexus') { w.over = { win: 1 - t.team }; emit('over', { team: 1 - t.team, t }); return; } const tm = w.team[1 - t.team]; tm.towers++; if (t.type === 'inhib') { t.back = rules.inhibDown; } for (const c of w.champs) if (c.team !== t.team && !c.dummy) { give(c, t.b.gold * (dist(c, t) < 1600 ? 1 : .5)); learn(c, 120); } emit('fall', { t }); return; }
    t.dead = true;
    if (t.kind === 'minion') { shareOut(t, t.k, killer); if (killer) killer.score.minions++; emit('die', { t }); }
    else if (t.kind === 'monster') { const c = t.camp; c.alive = c.alive.filter(u => u !== t); shareOut(t, t.k, killer); if (killer) killer.score.monsters++; emit('die', { t });
      if (killer && t.k.buff) { killer.buffs[t.k.buff] = BUFFT; refresh(killer); emit('buff', { u: killer, b: t.k.buff }); }
      if (t.k.boss && killer) { if (t.type === 'dragon') { w.team[killer.team].dragons++; for (const u of w.champs) if (u.team === killer.team) refresh(u); } else for (const u of w.champs) if (u.team === killer.team && !u.dead) { u.buffs.baron = BARONT; refresh(u); } if (t.type === 'baron') w.team[killer.team].baron = BARONT; emit('boss', { t, u: killer }); }
      if (!c.alive.length) { c.up = false; c.next = c.def.again; c.foe = null; for (const q of [0, 1]) if (w.lit(q, c.x, c.y) || (killer && killer.team === q)) c.known[q] = false; } }
    else { t.respawn = t.dummy ? 4 : 5 + t.level * 1.5; t.score.deaths++; Object.assign(t, { order: null, path: null, dash: null, cast: null, buf: null, sbuf: null, wind: null, recall: 0, shield: 0, stackShield: 0, stacks: 0, stun: 0, slow: 0, root: 0, knock: null, burn: null, quake: null, guardT: 0, tag: null, hide: 0, rev: 0, force: 0, ex: 0, exT: 0 }); for (const k in t.buffs) delete t.buffs[k]; if (t.streak) { t.streak = 0; }
      if (killer) { killer.score.kills++; w.team[killer.team].kills++; give(killer, 150); learn(killer, 100 + 20 * t.level); for (let i = 0; i < 3; i++) toss(killer, t, 50, { coins: 3 }); } emit('slain', { t, by }); }
  }

  /* ---------- gold you catch: it hops from the body to a spot by your feet ---------- */
  function toss(c, t, gold, k) { const g = rules.gold, s = g.spread * Math.PI / 180, a = c.moving ? Math.atan2(c.fy, c.fx) + rr(-s, s) : Math.random() * 6.2832; let d = g.dist + Math.random() * g.extra, q;
    for (let i = 0; i < 14; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .45; q = { x: c.x + Math.cos(b) * d, y: c.y + Math.sin(b) * d }; if (walkable(n, q.x, q.y) && see(n, c, q)) break; if (i > 8) d *= .75; }
    q = nearFree(n, q.x, q.y); const land = Math.max(w.t + g.fly, c.lastLand + g.gap); c.lastLand = land; const keep = gold * g.keep / 100; give(c, keep);
    const o = { own: c, x0: t.x, y0: t.y, x: q.x, y: q.y, t: 0, fly: land - w.t, g: gold - keep, big: gold >= 50 }; w.coins.push(o); emit('toss', { c: o, keep }); }
  w.circle = c => rules.gold.size * (c.purse ? 1.3 : 1);
  function coins() { for (const c of w.coins) { c.t += TICK; const u = c.own; c.inside = !u.dead && dist(u, c) <= w.circle(u); if (CL) { if (c.t > c.fly + 2) c.done = true; continue; } if (c.t < c.fly) continue; c.done = true;
      if (c.inside) { const g = c.g * (u.purse ? 1.25 : 1); give(u, g); u.streak++; u.score.caught++; emit('catch', { c, g, u, streak: u.streak });
        if (u.key === 'wren') { u.buffs.edge = 6; u.buffs.quick = 1.5; } else if (u.key === 'anvil') { u.stacks = Math.min(5, (u.stacks || 0) + 1); u.stackT = 8; u.stackShield = Math.min(u.max * .03 * 5, u.stackShield + u.max * .03); } }
      else { u.streak = 0; u.score.missed++; emit('miss', { c, u }); } } w.coins = w.coins.filter(c => !c.done); }

  /* ---------- moving ---------- */
  function slide(u, dx, dy) { // step, and slip along whatever is in the way
    const x = u.x + dx, y = u.y + dy; if (walkable(n, x, y)) { u.x = x; u.y = y; return true; } if (walkable(n, x, u.y)) { u.x = x; return true; } if (walkable(n, u.x, y)) { u.y = y; return true; }
    if (!walkable(n, u.x, u.y)) { const q = nearFree(n, u.x, u.y), d = dist(u, q) || 1, s = Math.min(d, 8); u.x += (q.x - u.x) / d * s; u.y += (q.y - u.y) / d * s; } return false; }
  function walk(u, to, v) { const dx = to.x - u.x, dy = to.y - u.y, l = Math.hypot(dx, dy), s = v * TICK; if (l > .01) { u.fx = dx / l; u.fy = dy / l; } if (l <= s) { u.x = to.x; u.y = to.y; return true; } const x = u.x, y = u.y; slide(u, dx / l * s, dy / l * s); u.stuck = Math.hypot(u.x - x, u.y - y) < s * .3 ? (u.stuck || 0) + TICK : 0; return false; }
  function follow(u, to, v) { // keep a route, ask for a new one when the goal moves or it stops working
    if (!u.path || dist(u.goal, to) > 60 || u.stuck > .25) { u.goal = { x: to.x, y: to.y }; u.path = route(n, u, to); u.stuck = 0; } u.moving = true; if (u.path.length && walk(u, u.path[0], v)) u.path.shift(); return !u.path.length; }
  function bump(u, rad, v) { for (const m of grid(u)) { if (m === u || m.dead || m.gone || m.kind === 'champ' || (m.kind === 'building') || m.leap) continue; const R = rad + m.r * .8, dx = u.x - m.x, dy = u.y - m.y, d = Math.hypot(dx, dy) || 1; if (d < R) { const nx = dx / d, ny = dy / d, p = Math.min(R - d, 6), into = -(u.fx * nx + u.fy * ny); let mx = nx * p, my = ny * p; if (into > 0) { const sd = u.fx * -ny + u.fy * nx >= 0 ? 1 : -1; mx -= ny * sd * v * TICK * into * .8; my += nx * sd * v * TICK * into * .8; } slide(u, mx, my); } } }
  let cells = new Map(); const ck = (x, y) => Math.floor(x / 260) * 4096 + Math.floor(y / 260), rehash = () => { cells = new Map(); for (const u of w.units) if (!u.dead && !u.gone && u.kind !== 'building') { const k = ck(u.x, u.y), a = cells.get(k); a ? a.push(u) : cells.set(k, [u]); } };
  function* grid(u) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = cells.get(ck(u.x + i * 260, u.y + j * 260)); if (a) yield* a; } }
  const march = (u, dx, dy, len) => { let d = 0; while (d < len) { const k = Math.min(len, d + 12); if (!walkable(n, u.x + dx * k, u.y + dy * k)) break; d = k; } return d; };
  const aim = (u, c) => { let dx = c.x - u.x, dy = c.y - u.y, l = Math.hypot(dx, dy); if (l < 1) { dx = u.fx; dy = u.fy; l = 1; } return [dx / l, dy / l, l]; };
  const slowDown = (t, by, s) => { if (t.kind === 'building') return; if (t.slow <= 0 || by >= t.slowBy) { t.slowBy = by; t.slow = s; } }, shove = (t, dx, dy, len, o = {}) => { if (t.kind === 'building' || (t.k && t.k.boss)) return; t.knock = Object.assign({ dx, dy, left: len }, o); t.wind = null; if (t.kind === 'champ') { t.dash = null; t.cast = null; } };

  /* ---------- abilities ---------- */
  const KIT = {
    wren: {
      q(u, c) { const a = aim(u, c), R = u.rank.q, n0 = at([50, 80, 110, 140, 170], R) + .6 * u.ad, seen = new Set(); u.atk = 0; u.order = u.order && u.order.k === 'attack' ? u.order : null; u.path = null; emit('lunge', { u }); u.fx = a[0]; u.fy = a[1];
        u.dash = { dx: a[0], dy: a[1], left: march(u, a[0], a[1], Math.min(340, Math.max(160, a[2]))), v: 1350, step() { around(u.x, u.y, 70, u.team, t => { if (!seen.has(t)) { seen.add(t); const was = t.dead; damage(u, t, n0, { spell: 1 }); if (!was && t.dead) u.cd.q *= .5; } }); } }; },
      w(u) { const R = u.rank.w; u.guardT = .9; u.blocked = 0; emit('guard', { u }); u.guardEnd = () => { emit('spin', { u, r: 300 }); around(u.x, u.y, 300, u.team, t => damage(u, t, at([60, 100, 140, 180, 220], R) + .7 * u.ad + u.blocked * .4, { spell: 1 })); }; },
      e(u, c) { if (u.tag) { const t = u.tag.t; u.tag = null; if (t.dead) return false; const R = u.rank.e; emit('leap', { u }); jump(u, () => ({ x: t.x - (t.x - u.x) / (dist(u, t) || 1) * (t.r + u.r), y: t.y - (t.y - u.y) / (dist(u, t) || 1) * (t.r + u.r) }), .28, 90, () => { if (!t.dead) { damage(u, t, at([30, 55, 80, 105, 130], R) + .5 * u.ad, { spell: 1 }); u.atk = 0; u.order = { k: 'attack', t }; } }); return true; }
        const a = aim(u, c), R = u.rank.e; cast(u, a, .2, () => { emit('throw', { u }); w.shots.push({ k: 'tag', by: u, team: u.team, x: u.x + a[0] * 40, y: u.y + a[1] * 40, dx: a[0], dy: a[1], v: 1700, w: 55, len: 900, hit(t) { damage(u, t, at([50, 85, 120, 155, 190], R) + .5 * u.ad, { spell: 1 }); if (!t.dead) u.tag = { t, left: 2.5 }; emit('tagged', { t, u }); } }); }); },
      r(u, c) { const a = aim(u, c), m = Math.min(650, a[2]), q = nearFree(n, u.x + a[0] * m, u.y + a[1] * m), R = u.rank.r; emit('leap', { u, big: 1 }); w.zones.push({ x: q.x, y: q.y, r: 280, t: 0, d: .5, team: u.team, own: u }); jump(u, () => q, .5, 260, () => { emit('crash', { x: u.x, y: u.y, r: 280 }); let kill = false; around(u.x, u.y, 280, u.team, t => { const miss = t.max - t.hp; damage(u, t, at([160, 280, 400], R) + .9 * u.ad + Math.min(t.kind === 'champ' ? 1e9 : 400, miss * .25), { spell: 1 }); slowDown(t, .5, .8); if (t.dead && t.kind !== 'minion') kill = true; }); if (kill) u.cd.r *= .5; }); } },
    anvil: {
      q(u, c) { const a = aim(u, c), R = u.rank.q; cast(u, a, .28, () => { emit('cone', { u, r: 340 }); around(u.x, u.y, 340, u.team, t => { const d = dist(u, t) || 1; if (((t.x - u.x) * a[0] + (t.y - u.y) * a[1]) / d > .45 || d < u.r + t.r + 20) { damage(u, t, at([60, 105, 150, 195, 240], R) + .8 * u.ad, { spell: 1 }); slowDown(t, .4, 1.25); } }); }); },
      w(u) { const R = u.rank.w; u.shield = at([80, 130, 180, 230, 280], R) + .08 * u.max; u.shieldT = 3.5; u.shieldN = u.shield; u.burnT = 0; emit('brace', { u }); },
      e(u, c) { const a = aim(u, c), R = u.rank.e, dmg = at([60, 100, 140, 180, 220], R) + .6 * u.ad, seen = new Set(); cast(u, a, .15, () => { emit('charge', { u }); u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
        u.dash = { dx: a[0], dy: a[1], left: march(u, a[0], a[1], 600), v: 1100, step() { around(u.x, u.y, 45, u.team, t => { if (seen.has(t) || !u.dash) return; seen.add(t); damage(u, t, dmg, { spell: 1 }); if (t.dead) return; if (t.kind === 'minion' || (t.kind === 'monster' && t.r < 45)) { const sd = (t.x - u.x) * -a[1] + (t.y - u.y) * a[0] >= 0 ? 1 : -1; shove(t, -a[1] * sd, a[0] * sd, 130); } else { shove(t, a[0], a[1], 280, { stun: 1.25, by: u }); if (t.k && t.k.boss) t.stun = Math.max(t.stun, .5); emit('slam', { x: t.x, y: t.y }); u.dash = null; } }); } }; }); },
      r(u) { const R = u.rank.r; u.quake = { t: 0, n: 0, go() { const last = this.n === 2; emit('crash', { x: u.x, y: u.y, r: 420, soft: !last }); around(u.x, u.y, 420, u.team, t => { damage(u, t, at([90, 140, 190], R) + .4 * u.ad, { spell: 1 }); slowDown(t, .5, 1); if (last && t.kind !== 'building') { t.stun = Math.max(t.stun, t.k && t.k.boss ? .3 : .8); t.up = .8; t.wind = null; } }); } }; } } };
  function cast(u, a, d, fn) { u.fx = a[0]; u.fy = a[1]; u.cast = { t: 0, d, fn }; }
  function jump(u, where, d, h, end) { u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.leap = { x: u.x, y: u.y, t: 0, d, h, where, end }; }
  const busy = u => u.dash || u.cast || u.leap || u.knock || (u.wind && u.wind.firm);
  function spell(u, c) { const k = c.k, K = k.toUpperCase(); if (u.key === 'vayne' && k === 'w') return emit('no', { u, s: u.rank.w ? 'W is passive. Hit one target three times' : 'Learn W first' }); if (!u.rank[k]) return emit('no', { u, s: k === 'r' && u.level < 6 ? 'R opens at level 6' : `Learn ${K} first` }); const again = u.key === 'wren' && k === 'e' && u.tag;
    if (u.cd[k] > 0 && !again) { if (u.cd[k] < .3 && u.key !== 'jinx') { u.sbuf = c; return; } return emit('no', { u, s: `${K} is not ready` }); } const flip = u.key === 'jinx' && k === 'q'; if (busy(u) && !flip) { u.sbuf = c; return; } if (!flip) stopAttack(u); u.recall = 0; if (KIT[u.key][k](u, c) === false) return; if (!again) u.cd[k] = cool(u, k); emit('spell', { u, s: k }); }
  function stopAttack(u, said) { if (u.wind) { u.wind = null; u.atk = 0; if (said) emit('cancel', { u }); } }

  /* ---------- player commands. This is all a client ever sends ---------- */
  w.send = (pid, c) => inbox.push({ pid, c });
  function obey(u, c) { const k = c.k;
    if (k === 'rank') { if (canRank(u, c.a)) { u.pts--; u.rank[c.a]++; emit('rank', { u, a: c.a }); } return; }
    if (k === 'buy') { const it = ITEMS[c.item]; if (!it) return; if (!u.home && !u.dead) return emit('no', { u, s: 'Go home to shop. Press B to recall' }); if (u.items.length >= 6) return emit('no', { u, s: 'Your six slots are full' }); if (it.only && u.items.includes(c.item)) return emit('no', { u, s: 'You can only own one of those' }); if (u.gold < it.cost) return emit('no', { u, s: `You need ${Math.ceil(it.cost - u.gold)} more gold` }); u.gold -= it.cost; u.items.push(c.item); refresh(u); return emit('buy', { u }); }
    if (k === 'sell') { if (!u.home && !u.dead || !u.items[c.slot]) return; u.gold += Math.round(ITEMS[u.items[c.slot]].cost * .7); u.items.splice(c.slot, 1); refresh(u); return emit('buy', { u }); }
    if (u.dead) return; if (u.stun > 0 || u.up > 0) { if (k === 'move' || k === 'attack' || k === 'amove') u.buf = c; return; }
    if (k === 'd') { if (u.cd.d > 0) return emit('no', { u, s: 'Blink is not ready' }); if (u.dash || u.leap) { u.sbuf = c; return; } const a = aim(u, c), m = Math.min(a[2], BLINK.len), q = nearFree(n, u.x + a[0] * m, u.y + a[1] * m), o = { x: u.x, y: u.y }; u.x = u.px = q.x; u.y = u.py = q.y; u.path = null; u.recall = 0; u.cd.d = w.cheat.cd ? 1 : BLINK.cd; return emit('blink', { u, from: o }); }
    if (k === 'f') { if (u.cd.f > 0) return emit('no', { u, s: 'Rush is not ready' }); u.buffs.rush = RUSH.dur; u.cd.f = w.cheat.cd ? 1 : RUSH.cd; return emit('rush', { u }); }
    if (k === 'q' || k === 'w' || k === 'e' || k === 'r') return spell(u, c);
    if (busy(u)) { u.buf = c; return; }
    if (k === 'move') { stopAttack(u, 1); u.recall = 0; const q = nearFree(n, c.x, c.y); u.order = { k, x: q.x, y: q.y }; if (!u.goal || dist(u.goal, q) > 20) u.path = null; }
    else if (k === 'stop') { stopAttack(u, 1); u.recall = 0; u.order = { k }; u.path = null; }
    else if (k === 'attack') { const t = w.units.find(q => q.id === c.id); if (!t || !foes(u, t) || !w.sees(u.team, t)) return; if (u.wind && u.wind.t0 !== t) stopAttack(u, 1); u.recall = 0; if (!u.order || u.order.t !== t) u.path = null; u.order = { k, t }; }
    else if (k === 'amove') { u.recall = 0; if (u.wind) return; const t = closest(u, c, u.range + 250); const q = nearFree(n, c.x, c.y); u.path = null; u.order = { k, x: q.x, y: q.y, t }; }
    else if (k === 'recall') { if (u.home) return; stopAttack(u); u.order = { k: 'stop' }; u.path = null; u.recall = rules.recall; emit('recall', { u }); } }
  const closest = (u, to, r) => { let b = null, d = 1e9; for (const t of w.units) if (foes(u, t) && reach(u, t, r) && w.sees(u.team, t) && (t.kind !== 'building' || w.open(t)) && !(t.kind === 'monster' && !t.camp.foe)) { const k = dist(to, t); if (k < d) { d = k; b = t; } } return b; };

  function champ(u) {
    for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - TICK); u.moving = false; let fresh = false; for (const k in u.buffs) { u.buffs[k] -= TICK; if (u.buffs[k] <= 0) { delete u.buffs[k]; fresh = true; } } if (fresh) refresh(u);
    if (u.dead) { u.respawn -= TICK; if (!CL && u.respawn <= 0) { const p = u.post || M['pad' + u.team]; u.dead = false; u.x = u.px = p.x; u.y = u.py = p.y; u.hp = u.max; emit('back', { u }); } return; }
    u.atk = Math.max(0, u.atk - TICK); u.home = dist(u, M['pad' + u.team]) < 620 || dist(u, M['spawn' + u.team]) < 520; u.hurtT = (u.hurtT || 0) + TICK;
    u.hp = Math.min(u.max, u.hp + TICK * (u.home ? u.max * .12 : u.dummy && u.hurtT > 4 ? u.max * .2 : (u.def.regen + u.level * .5 + (u.buffs.flow ? 8 : 0)) / 2)); if (!u.dummy && w.t > 15) give(u, rules.trickle * TICK);
    if (u.shield > 0) { u.shieldT -= TICK; u.burnT = (u.burnT || 0) - TICK; if (u.key === 'anvil' && u.burnT <= 0) { u.burnT = .5; around(u.x, u.y, 290, u.team, t => damage(u, t, at([10, 16, 22, 28, 34], u.rank.w) + .01 * u.max, { spell: 1, burn: 1 })); } if (u.shieldT <= 0) u.shield = 0; } if (u.stackT > 0 && (u.stackT -= TICK) <= 0) { u.stacks = 0; u.stackShield = 0; } if (u.stackShield <= 0) u.stacks = 0;
    if (u.hide > 0 && (u.hide -= TICK) <= 0) emit('unhide', { u }); if (u.force && (u.forceT -= TICK) <= 0) u.force = 0; if (u.exT > 0 && (u.exT -= TICK) <= 0) u.ex = 0; if (u.rev && (u.revT -= TICK) <= 0) { u.rev--; u.revT = .5; }
    if (u.tag && ((u.tag.left -= TICK) <= 0 || u.tag.t.dead)) u.tag = null;
    if (u.guardT > 0 && (u.guardT -= TICK) <= 0) u.guardEnd();
    if (u.quake) { const q = u.quake; if (q.t <= 0) { q.go(); q.n++; q.t = .6; if (q.n > 2) u.quake = null; } else q.t -= TICK; }
    if (u.recall > 0 && (u.recall -= TICK) <= 0) if (CL) u.recall = .01; else { u.recall = 0; const p = M['pad' + u.team]; emit('home', { u, from: { x: u.x, y: u.y } }); u.x = u.px = p.x; u.y = u.py = p.y; u.order = null; u.path = null; return; }
    if (held(u)) return;
    if (u.leap) { const j = u.leap, to = j.where(); j.t += TICK; const k = clamp(j.t / j.d, 0, 1); u.x = j.x + (to.x - j.x) * k; u.y = j.y + (to.y - j.y) * k; u.z = Math.sin(k * Math.PI) * j.h; if (k >= 1) { u.z = 0; u.leap = null; const q = nearFree(n, u.x, u.y); u.x = q.x; u.y = q.y; j.end(); next(u); } return; }
    if (u.dash) { const d = u.dash, s = Math.min(d.left, d.v * TICK); u.x += d.dx * s; u.y += d.dy * s; d.left -= s; d.step(); if (u.dash && d.left <= .01) { u.dash = null; if (d.soft) { u.idle = .25; emit('landed', { u }); } } if (!u.dash) next(u); return; }
    if (u.cast) { const c = u.cast; c.t += TICK; if (c.t >= c.d) { u.cast = null; c.fn(); if (!busy(u)) next(u); } return; }
    if (u.wind) { const firm = u.wind.firm; swing(u); if (firm && !u.wind) next(u); return; }
    if (u.dummy) return;
    let a = u.order; if (!a) { u.idle += TICK; if (u.idle > .3 && !(u.recall > 0)) { const t = closest(u, u, u.range + 140); if (t && t.kind !== 'building') u.order = { k: 'attack', t, auto: 1 }; } return; } u.idle = 0;
    if (a.k === 'stop') return;
    if (a.k === 'reach') { if (!foes(u, a.t) || !w.sees(u.team, a.t)) { u.order = null; u.path = null; } else if (reach(u, a.t, 540)) { u.path = null; spell(u, a.c); } else { follow(u, a.t, speed(u)); bump(u, 34, speed(u)); } return; }
    if (a.k === 'move') { if (follow(u, a, speed(u))) { u.order = null; u.path = null; } else bump(u, 34, speed(u)); return; }
    if (a.k === 'amove') { if (!a.t || a.t.dead || a.t.gone || !reach(u, a.t, u.range + 420)) a.t = closest(u, u, u.range + 250); if (!a.t) { if (follow(u, a, speed(u))) { u.order = null; u.path = null; } else bump(u, 34, speed(u)); return; } }
    const t = a.t; if (!foes(u, t)) { u.path = null; if (a.k === 'amove') a.t = null; else { u.order = null; u.idle = .2; } return; }
    if (w.sees(u.team, t)) a.last = { x: t.x, y: t.y }; else { if (a.k === 'amove') { a.t = null; return; } if (!a.last || follow(u, a.last, speed(u))) { u.order = null; u.path = null; } return; } // lost them: go to where they were
    if (!reach(u, t, u.range)) { if (a.auto && !reach(u, t, u.range + 300)) { u.order = null; return; } follow(u, t, speed(u)); bump(u, 34, speed(u)); return; }
    u.path = null; if (u.atk <= 0) { face(u, t); u.hide = 0; u.wind = { t: 0, d: u.def.wind / rate(u), t0: t, firm: !!u.buffs.tumble, rk: u.rk }; emit('wind', { u }); } else face(u, t);
  }
  function next(u) { const a = u.sbuf, b = u.buf; u.sbuf = u.buf = null; if (a) obey(u, a); if (b) obey(u, b); }
  const face = (u, t) => { const d = dist(u, t) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d; };
  function swing(u) { const s = u.wind, t = s.t0; s.t += TICK; if (t.dead || t.gone) { u.wind = null; next(u); return; } face(u, t); if (s.t < s.d) return; u.wind = null; u.atk = Math.max(0, 1 / rate(u) - s.d); if (u.def.shot) return loose(u, t, s); let d = u.ad; const edge = u.buffs.edge; if (edge) { d *= 1.35; delete u.buffs.edge; } if (t.kind !== 'minion' || n.bush[cell(n, u.x, u.y)]) u.shownT = 1; emit('swing', { u, t, edge: !!edge }); damage(u, t, d); if (u.buffs.ember && t.kind !== 'building') { t.burn = { by: u, left: 3, dps: 8 + 2 * u.level }; slowDown(t, .15, 1.5); } }
  function loose(u, t, s) { // a ranged attack leaves: what it does is decided when it lands
    if (t.kind !== 'minion' || n.bush[cell(n, u.x, u.y)]) u.shownT = 1; const tum = u.buffs.tumble; let d = u.ad; if (tum) { d += u.ad * at(VN.pct, u.rank.q); delete u.buffs.tumble; } if (u.key === 'jinx') { if (s.rk) d *= 1.1; else if (u.rank.q) { u.rev = Math.min(3, u.rev + 1); u.revT = 2.5; } }
    emit('loose', { u, t, hard: !!tum, rk: s.rk }); w.shots.push({ k: 'auto', by: u, team: u.team, key: u.key, hard: !!tum, rk: s.rk, x: u.x + u.fx * 50, y: u.y + u.fy * 50, f: t, v: s.rk ? 1950 : u.def.shot, land(q) { if (u.key === 'ezreal') flux(u, q); damage(u, q, d, { hard: tum }); emit('struck', { u, t: q, hard: !!tum, rk: s.rk }); bolts(u, q); if (u.buffs.ember && q.kind !== 'building') { q.burn = { by: u, left: 3, dps: 8 + 2 * u.level }; slowDown(q, .15, 1.5); }
      if (s.rk) { emit('boom', { x: q.x, y: q.y, r: 250 }); around(q.x, q.y, 250, u.team, o => { if (o !== q) damage(u, o, d, { burn: 1 }); }); } } }); }
  function bolts(u, t) { if (u.key !== 'vayne' || !u.rank.w || t.kind === 'building' || t.dead) return; const b = t.bolts && t.bolts.by === u ? t.bolts : (t.bolts = { by: u, n: 0 }); b.left = 3.5; if (++b.n < 3) return emit('ring', { u, t, n: b.n }); t.bolts = null; emit('silver', { u, t }); const x = Math.max(at(VN.wMin, u.rank.w), t.max * at(VN.w, u.rank.w)); damage(u, t, t.kind === 'champ' ? x : Math.min(200, x), { pure: 1, spell: 1 }); }
  function flux(u, t) { if (!t.flux || t.flux.by !== u || t.dead) return; t.flux = null; emit('pop', { u, t }); damage(u, t, at(EZ.w, u.rank.w) + 1.15 * (u.ad - u.def.ad), { spell: 1 }); }
  const force = u => { u.force = Math.min(5, u.force + 1); u.forceT = 6; }, beam = (u, k, a, q) => w.shots.push(Object.assign({ k, by: u, team: u.team, x: u.x + a[0] * 40, y: u.y + a[1] * 40, ox: u.x, oy: u.y, dx: a[0], dy: a[1], fly: 1 }, q));
  Object.assign(KIT, {
    vayne: {
      q(u, c) { const a = aim(u, c); u.atk = 0; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.buffs.tumble = 3; u.fx = a[0]; u.fy = a[1]; if (u.buffs.hour) u.hide = 1; emit('roll', { u, hid: u.hide > 0 }); u.dash = { dx: a[0], dy: a[1], left: march(u, a[0], a[1], 300), v: 500 + speed(u), soft: 1, step() {} }; },
      w() { return false; },
      e(u, c) { let t = w.units.find(q => q.id === c.id) || null; if (!t) { let d = 260; for (const q of w.units) if (foes(u, q) && q.kind !== 'building' && w.sees(u.team, q) && dist(q, c) - q.r < d) { d = dist(q, c) - q.r; t = q; } } if (!t || t.kind === 'building' || !foes(u, t)) { emit('no', { u, s: 'Point at a target for E' }); return false; }
        if (!reach(u, t, 550)) { u.order = { k: 'reach', t, c: { k: 'e', x: t.x, y: t.y, id: t.id } }; u.path = null; return false; }
        face(u, t); const R = u.rank.e; u.hide = 0; emit('condemn', { u }); cast(u, [u.fx, u.fy], .25, () => { const ox = u.x, oy = u.y; u.order = { k: 'attack', t }; if (!t.dead) w.shots.push({ k: 'bolt', by: u, team: u.team, x: ox, y: oy, f: t, v: 2000, land(q) { damage(u, q, at(VN.e, R) + .5 * (u.ad - u.def.ad), { spell: 1 }); bolts(u, q); if (q.dead) return; const l = Math.hypot(q.x - ox, q.y - oy) || 1; emit('knock', { t: q }); shove(q, (q.x - ox) / l, (q.y - oy) / l, 475, { stun: 1.5, by: u, n: at(VN.wall, R) }); } }); }); },
      r(u) { u.buffs.hour = at(VN.rDur, u.rank.r); refresh(u); emit('hour', { u }); } },
    ezreal: {
      q(u, c) { const R = u.rank.q; emit('aimed', { u, near: !!closest(u, u, u.range), ready: u.atk <= 0 }); cast(u, aim(u, c), .25, () => { emit('snd', { u, s: 'ezq' }); beam(u, 'ezq', aim(u, c), { v: 2000, w: 60, len: 1200, hit(t) { force(u); for (const k in u.cd) if (k !== 'd' && k !== 'f') u.cd[k] = Math.max(0, u.cd[k] - 1.5); emit('snd', { t, u, s: 'ezqhit' }); flux(u, t); damage(u, t, at(EZ.q, R) + 1.3 * u.ad, { spell: 1 }); } }); }); },
      w(u, c) { cast(u, aim(u, c), .25, () => { emit('snd', { u, s: 'ezw' }); beam(u, 'ezw', aim(u, c), { v: 1700, w: 80, len: 1200, big: 1, boss: 1, hit(t) { force(u); t.flux = { by: u, left: 4 }; emit('snd', { t, u, s: 'ezwhit' }); } }); }); },
      e(u, c) { const R = u.rank.e; emit('snd', { u, s: 'eze' }); cast(u, aim(u, c), .25, () => { const a = aim(u, c), m = Math.min(475, a[2]), q = nearFree(n, u.x + a[0] * m, u.y + a[1] * m), o = { x: u.x, y: u.y }; u.x = u.px = q.x; u.y = u.py = q.y; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; emit('shift', { u, from: o });
          let t = null, d = 1e9; for (const f of w.units) if (foes(u, f) && f.kind !== 'building' && w.sees(u.team, f) && dist(u, f) < 750 + f.r) { const k = dist(u, f) - (f.flux ? 5000 : 0); if (k < d) { d = k; t = f; } } if (t) w.shots.push({ k: 'eze', by: u, team: u.team, x: u.x, y: u.y, f: t, v: 2000, land(f) { force(u); emit('snd', { t: f, u, s: 'ezqhit' }); flux(u, f); damage(u, f, at(EZ.e, R) + .6 * (u.ad - u.def.ad), { spell: 1 }); } }); }); },
      r(u, c) { const R = u.rank.r, a = aim(u, c); emit('snd', { u, s: 'ezrc' }); cast(u, a, 1, () => { emit('snd', { u, s: 'ezr' }); beam(u, 'ezr', a, { v: 2000, w: 160, len: 20000, seen: new Set(), hit(t) { force(u); flux(u, t); damage(u, t, at(t.kind === 'champ' ? EZ.r : EZ.rMin, R) + 1.1 * (u.ad - u.def.ad), { spell: 1 }); } }); }); u.cast.big = 1; } },
    jinx: {
      q(u) { u.rk = !u.rk; u.rev = 0; u.range = u.def.range + (u.rk ? at(JX.reach, u.rank.q) : 0); emit('swap', { u }); },
      w(u, c) { const R = u.rank.w; emit('snd', { u, s: 'jwc' }); cast(u, aim(u, c), Math.max(.4, .6 - .08 * (rate(u) / .625 - 1)), () => { emit('snd', { u, s: 'jw' }); beam(u, 'jw', aim(u, c), { v: 3300, w: 60, len: 1500, hit(t) { emit('snd', { t, u, s: 'jwhit' }); slowDown(t, at(JX.slow, R), 2); damage(u, t, at(JX.w, R) + 1.4 * u.ad, { spell: 1 }); } }); }); },
      e(u, c) { const a = aim(u, c), m = Math.min(925, a[2]), cx = u.x + a[0] * m, cy = u.y + a[1] * m, set = new Set(), R = u.rank.e; for (const i of [-1, 0, 1]) { const q = nearFree(n, cx - a[1] * i * 190, cy + a[0] * i * 190); w.traps.push({ by: u, team: u.team, x: q.x, y: q.y, fx: u.x, fy: u.y, t: 0, set, n: at(JX.e, R) }); } emit('snd', { u, s: 'jtoss' }); },
      r(u, c) { const R = u.rank.r, a = aim(u, c); emit('snd', { u, s: 'jrc' }); cast(u, a, .6, () => { emit('snd', { u, s: 'jr' }); beam(u, 'jr', a, { v: 1700, far: 2200, w: 140, len: 20000, big: 1, hit(t, s) { const k = clamp(s.gone / 1500, .1, 1); emit('crash', { x: t.x, y: t.y, r: 400, rocket: 1 }); around(t.x, t.y, 400, u.team, q => { const miss = at(JX.miss, R) * (q.max - q.hp); damage(u, q, (k * (at(JX.r, R) + 1.2 * (u.ad - u.def.ad)) + (q.kind === 'champ' ? miss : Math.min(800, miss))) * (q === t ? 1 : .8), { spell: 1 }); }); } }); }); u.cast.big = 1; } } });
  function traps() { for (const z of w.traps) { z.t += TICK; if (CL) { if (z.t > 6.5) z.done = 1; continue; } if (z.t < .9) continue; for (const t of w.units) if (!z.done && foes(z.by, t) && (t.kind === 'champ' || t.kind === 'monster') && !t.leap && !z.set.has(t) && dist(t, z) < 115 + t.r * .4) { z.done = 1; z.set.add(t); t.root = 1.5; t.knock = null; if (t.dash) t.dash = null; emit('snd', { t, u: z.by, s: 'jsnap' }); damage(z.by, t, z.n, { spell: 1 }); } if (z.t > 5.9) z.done = 1; } w.traps = w.traps.filter(z => !z.done); }
  function held(u) { // knocked, lifted or stunned
    if (u.knock) { const k = u.knock, s = Math.min(k.left, 1300 * TICK), x = u.x + k.dx * s, y = u.y + k.dy * s; if (!walkable(n, x, y)) { u.knock = null; if (k.stun) { u.stun = k.stun; emit('wall', { t: u }); if (k.by) damage(k.by, u, k.n || 60 + .4 * k.by.ad, { spell: 1 }); } } else { u.x = x; u.y = y; k.left -= s; if (k.left <= 0) u.knock = null; } return true; }
    if (u.up > 0) u.up -= TICK; if (u.stun > 0) { u.stun -= TICK; u.wind = null; u.cast = null; if (u.stun <= 0 && u.kind === 'champ') next(u); return true; } return false; }
  function sick(u) { u.hit += TICK; if (u.shownT > 0) u.shownT -= TICK; u.slow = Math.max(0, u.slow - TICK); u.root = Math.max(0, u.root - TICK); if (u.burn) { const b = u.burn; b.left -= TICK; b.tick = (b.tick || 0) + TICK; if (b.tick >= .5) { b.tick = 0; damage(b.by, u, b.dps, { pure: 1, burn: 1, spell: 1 }); } if (u.burn && b.left <= 0) u.burn = null; } if (u.bolts && (u.bolts.left -= TICK) <= 0) u.bolts = null; if (u.flux && (u.flux.left -= TICK) <= 0) u.flux = null; }

  /* ---------- minions, the same rules as the trainer: look around every .25 s, give up after 4 s, go home when dragged out of the lane ---------- */
  function spawnWave() { const k = w.wave++; w.units = w.units.filter(u => !u.dead || u.kind === 'champ'); if (w.units.filter(u => u.kind === 'minion').length > 260) return;
    M.paths.forEach((l, li) => { for (const team of [0, 1]) { const sup = inhibDown(1 - team, li), kinds = [...(sup ? ['super'] : []), 'melee', 'melee', 'melee', ...(!sup && k % rules.cannonEvery === 2 ? ['cannon'] : []), 'caster', 'caster', 'caster'], pts = [M['spawn' + team], ...(team ? l.pts.slice().reverse() : l.pts), M['spawn' + (1 - team)]];
      const a = pts[0], b = pts[1], d = dist(a, b) || 1, gx = (b.x - a.x) / d, gy = (b.y - a.y) / d;
      kinds.forEach((type, i) => { const m = MINION[type], side = (i % 2 ? 1 : -1) * 42, back = 330 - i * 70, q = nearFree(n, a.x + gx * (150 + back) - gy * side, a.y + gy * (150 + back) + gx * side), up = Math.floor(w.t / 90);
        unit({ kind: 'minion', type, k: m, team, x: q.x, y: q.y, r: m.r, max: m.hp + m.grow * up, ad: m.ad * (1 + .03 * up), range: m.range, as: m.as, ms: m.ms, lane: li, pts, i: 1, side, think: Math.random() * .25, aggro: 0, skip: 0, miss: 0 }); }); } }); }
  function offLane(u) { let best = 1e9, k = u.i; for (let i = Math.max(1, u.i - 1); i < Math.min(u.pts.length, u.i + 2); i++) { const f = foot(u, u.pts[i - 1], u.pts[i]); if (f.d < best) { best = f.d; k = i; u.fX = f.x; u.fY = f.y; } } u.near = k; return best; }
  function minion(u) {
    u.atk = Math.max(0, u.atk - TICK); if (held(u)) return; u.think -= TICK; u.skip -= TICK; u.aggro -= TICK; const v = speed(u), half = (M.paths[u.lane].w) / 2;
    if (u.think <= 0 || (u.tgt && (u.tgt.dead || u.tgt.gone))) { const fresh = u.think <= 0; u.think = .25; const off = offLane(u), last = u.i >= u.pts.length - 1; if (off > half + 70 && !last) { u.home = true; u.tgt = null; u.wind = null; u.aggro = 0; } else if (u.home && off < half * .6) { u.home = false; u.i = Math.max(u.i, u.near); }
      if (!u.home) { const was = u.tgt; let b = null, bd = 1e9; if (u.aggro > 0 && u.mad && !u.mad.dead && w.sees(u.team, u.mad) && dist(u, u.mad) - u.mad.r < (was === u.mad ? rules.chase : rules.sight)) b = u.mad;
        else for (const t of w.units) { if (!foes(u, t) || t.kind === 'monster' || (t.kind === 'building' && !w.open(t)) || (t.kind === 'champ' && !w.sees(u.team, t))) continue; let d = dist(u, t) - t.r - u.r; if (d > (last && t.kind === 'building' ? 1300 : t === was ? rules.chase : rules.sight) || (t.kind === 'champ' && u.skip > 0)) continue; if (t.kind === 'building') d += 1500; if (t.kind === 'champ') d += 3000; if (t === was) d -= 60; if (d < bd) { bd = d; b = t; } }
        if (b !== was) { u.miss = 0; u.wind = null; u.stuck = 0; } u.tgt = b; } }
    if (u.home) { walk(u, { x: u.fX, y: u.fY }, v); bump(u, u.r * .8, v); return; }
    if (u.wind) { const s = u.wind; s.t += TICK; if (s.t0.dead || s.t0.gone) { u.wind = null; return; } if (s.t >= s.d) { u.wind = null; u.atk = 1 / u.as - s.d; u.miss = 0; const bar = w.team[u.team].baron > 0 ? 1.5 : 1, n0 = u.ad * bar * (s.t0.kind === 'champ' ? .7 : s.t0.kind === 'building' ? .75 : 1); if (u.k.shot) { w.shots.push({ k: 'minion', by: u, team: u.team, x: u.x, y: u.y, f: s.t0, v: u.k.shot, n: n0, big: u.type === 'cannon' }); emit('mshot', { u }); } else { damage(u, s.t0, n0); emit('mhit', { u }); } } return; }
    const t = u.tgt; if (t) { u.miss += TICK; if (u.miss > 4) { if (t.kind === 'champ') u.skip = 4; u.tgt = null; u.aggro = 0; u.miss = 0; return; } if (reach(u, t, u.range)) { face(u, t); if (u.atk <= 0) u.wind = { t: 0, d: .28 / u.as, t0: t }; return; } walk(u, t, v); bump(u, u.r * .8, v); return; }
    const p = u.pts[Math.min(u.i, u.pts.length - 1)], o = u.pts[u.i - 1], d = dist(o, p) || 1, to = { x: p.x - (p.y - o.y) / d * u.side, y: p.y + (p.x - o.x) / d * u.side }; if (dist(u, to) < 130 && u.i < u.pts.length - 1) u.i++;
    if (u.stuck > .5) { const q = route(n, u, to)[0]; u.detour = q; u.stuck = 0; u.detT = 1.2; } if (u.detT > 0) { u.detT -= TICK; walk(u, u.detour, v); } else walk(u, to, v); bump(u, u.r * .8, v);
  }
  /* ---------- towers: minions first, unless you hit a champion they protect. Each shot in a row on a champion hits harder ---------- */
  function building(u) {
    if (u.gone) { if (u.type === 'inhib' && (u.back -= TICK) <= 0) { if (w.champs.some(c => !c.dead && dist(c, u) < u.r + 120)) { u.back = 1; return; } u.gone = false; u.hp = u.max; u.tgt = null; stamp(n, u, 1); emit('rise', { t: u }); } return; }
    u.hit += TICK; if (u.hit > 10 && u.hp < u.max && u.type === 'nexus') u.hp = Math.min(u.max, u.hp + 15 * TICK); if (!u.range) return; u.atk = Math.max(0, u.atk - TICK);
    if (u.tgt && (!foes(u, u.tgt) || !reach(u, u.tgt, u.range) || !w.sees(u.team, u.tgt))) { u.tgt = null; u.heat = 0; }
    if (!u.tgt) { let b = null, bd = 1e9; for (const t of w.units) { if (!foes(u, t) || t.kind === 'monster' || t.kind === 'building' || !reach(u, t, u.range) || !w.sees(u.team, t)) continue; const d = dist(u, t) + (t.kind === 'champ' ? 9000 : t.type === 'super' || t.type === 'cannon' ? -2000 : 0); if (d < bd) { bd = d; b = t; } } u.tgt = b; u.heat = 0; if (b && b.kind === 'champ') emit('warn', { u: b, t: u }); }
    if (u.tgt && u.atk <= 0) { const t = u.tgt; u.atk = 1 / u.as; const n0 = t.kind === 'champ' ? u.ad * (1 + .4 * Math.min(3, u.heat++)) * (1 + w.t / 1800) : t.max * ({ melee: .45, caster: .7, cannon: .15, super: .08 }[t.type] || .3) + 5; w.shots.push({ k: 'tower', by: u, team: u.team, x: u.x, y: u.y, z: 330, f: t, v: 1300, n: n0 * (t.kind === 'champ' ? 1 : 1), pure: t.kind !== 'champ' }); emit('tshot', { t: u, at: t }); } }

  /* ---------- jungle ---------- */
  function camps() { for (const c of w.camps) { if (!c.up) { if ((c.next -= TICK) <= 0) { c.up = true; c.foe = null; c.calm = 0;
      if (c.type === 'pit') c.def = w.t >= rules.baronFrom ? CAMP.baron : CAMP.dragon; // a single pit: dragons first, baron later
      else if (M.oneBuff && (c.type === 'ember' || c.type === 'flow') && c.count++) { c.type = c.type === 'ember' ? 'flow' : 'ember'; c.def = CAMP[c.type]; } // a single buff camp takes turns
      const up = w.t / 60, ds = c.def.of; c.alive = ds.map((type, i) => { const k = MONSTER[type], a = i / ds.length * 6.2832 + .6, d = ds.length > 1 ? (type === 'pup' ? 110 : type === 'wolf' ? 0 : 85) : 0, q = nearFree(n, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); return unit({ kind: 'monster', type, k, name: k.name, team: 2, x: q.x, y: q.y, hx: q.x, hy: q.y, r: k.r, max: Math.round(k.hp * (1 + .035 * up)), ad: k.ad * (1 + .03 * up), armor: k.boss ? 45 : 22, range: k.range, as: k.as, ms: k.ms, camp: c, sp: rr(3, 5), fx: -1, fy: -.4 }); }); emit('camp', { c }); } continue; }
      const f = c.foe; if (f) { c.calmT += TICK; if (f.dead || dist(f, c) > c.r + (c.def.of[0] === 'baron' ? 650 : 520) || c.calmT > 9) { c.foe = null; c.calm = 1; emit('calm', { c }); } } else if (c.calm > 0 && c.alive.every(u => dist(u, { x: u.hx, y: u.hy }) < 12)) c.calm = 0; } }
  function monster(u) { u.atk = Math.max(0, u.atk - TICK); const c = u.camp; if (held(u)) return; const f = c.foe;
    if (!f) { u.wind = null; const h = { x: u.hx, y: u.hy }; if (dist(u, h) > 6) walk(u, h, u.ms * 1.4 || 1); if (u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * (c.calm > 0 ? .35 : .08) * TICK); return; }
    if (u.wind) { const s = u.wind; s.t += TICK; if (s.t >= s.d) { u.wind = null; u.atk = 1 / u.as - s.d; if (!f.dead && reach(u, f, u.range + 120)) { damage(u, f, u.ad); c.calmT = 0; emit('bite', { u }); } } return; }
    if (u.k.boss && (u.sp -= TICK) <= 0) { // bosses mark the ground before they hit it
      if (u.type === 'dragon') { u.sp = 5; const d = dist(u, f) || 1, ax = (f.x - u.x) / d, ay = (f.y - u.y) / d; for (let i = 1; i <= 3; i++) w.zones.push({ x: u.x + ax * i * 190, y: u.y + ay * i * 190, r: 95 + i * 25, t: 0, d: .8 + i * .12, team: 2, n: 80 + u.ad * .5, by: u, fire: 1 }); emit('breath', { u }); }
      else { u.sp = 4.2; const rage = u.hp < u.max / 2 ? 5 : 3; for (let i = 0; i < rage; i++) { const a = Math.random() * 6.28, d = i ? rr(120, 420) : 0, q = { x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d }; w.zones.push({ x: q.x, y: q.y, r: 150, t: 0, d: 1 + i * .12, team: 2, n: 200 + u.ad * .5, by: u, up: i === 0 ? .6 : 0 }); } emit('breath', { u }); } }
    if (reach(u, f, u.range)) { face(u, f); if (u.atk <= 0) u.wind = { t: 0, d: .3 / Math.max(.5, u.as), t0: f }; } else if (u.ms) { u.path && (u.rp = (u.rp || 0) - TICK) <= 0 && (u.path = null, u.rp = .5); follow(u, f, speed(u)); bump(u, u.r * .7, speed(u)); } }

  function shots() { for (const s of w.shots) { if (s.f) { const d = dist(s, s.f), k = s.v * TICK; if (s.f.dead || s.f.gone) { s.done = 1; continue; } if (d <= k + s.f.r * .5) { s.done = 1; if (!CL) { if (s.land) s.land(s.f); else damage(s.by, s.f, s.n, { pure: s.pure }); emit('land', { s }); } } else { s.x += (s.f.x - s.x) / d * k; s.y += (s.f.y - s.y) / d * k; } }
      else { const k = s.v * TICK; s.x += s.dx * k; s.y += s.dy * k; s.len -= k; s.gone = (s.gone || 0) + k; if (s.gone > 1350 && s.far) s.v = s.far; if (s.len <= 0 || (s.fly ? cell(n, s.x, s.y) < 0 : clearAt(n, s.x, s.y) < 1)) s.done = 1; else for (const t of w.units) if (foes(s.by, t) && t.kind !== 'building' && dist(s, t) < s.w + t.r && !(s.big && t.kind === 'minion') && !(s.boss && t.kind === 'monster' && !t.k.boss) && !(s.seen && s.seen.has(t))) { if (s.seen) { s.seen.add(t); if (!CL) s.hit(t, s); } else { s.done = 1; if (!CL) s.hit(t, s); break; } } } } w.shots = w.shots.filter(s => !s.done); }
  function zones() { for (const z of w.zones) { z.t += TICK; if (z.t >= z.d) { z.done = 1; if (z.n && !CL) { emit('crash', { x: z.x, y: z.y, r: z.r, soft: 1, fire: z.fire }); for (const c of w.champs) if (!c.dead && dist(c, z) < z.r + c.r * .5 && !c.leap) { damage(z.by, c, z.n); if (z.up) { c.up = z.up; c.stun = Math.max(c.stun, z.up); } } } } } w.zones = w.zones.filter(z => !z.done); }

  w.tick = () => { w.events.length = 0; for (const u of w.units) { u.px = u.x; u.py = u.y; } if (w.over) return; w.t += TICK; rehash(); look();
    while (inbox.length) { const { pid, c } = inbox.shift(), u = w.champs.find(q => q.pid === pid); if (u) obey(u, c); }
    for (const t of w.team) t.baron = Math.max(0, t.baron - TICK); if ((w.nextWave -= TICK) <= 0) { w.nextWave = rules.waveEvery; spawnWave(); }
    camps(); for (const u of w.units.slice()) { if (u.kind === 'building') { building(u); continue; } if (u.kind === 'champ') { if (!u.dead) sick(u); champ(u); continue; } if (u.dead) { u.hit += TICK; continue; } sick(u); if (u.dead) continue; u.kind === 'minion' ? minion(u) : monster(u); }
    shots(); traps(); zones(); coins(); if (w.t % 1 < TICK) w.units = w.units.filter(u => !u.dead || u.kind === 'champ' || u.hit < .6); };
  /* one step of a client: your champion obeys at once, everything else is placed by the server's snapshots */
  w.clientTick = me => { w.events.length = 0; for (const u of w.units) { u.px = u.x; u.py = u.y; } if (w.over) return; w.t += TICK; rehash(); look(); while (inbox.length) { const { c } = inbox.shift(); if (!c.far) obey(me, c); }
    if (!me.dead) sick(me); champ(me); for (const u of w.units) if (u !== me) u.hit += TICK; shots(); traps(); zones(); coins(); };
  w.free = (x, y) => nearFree(n, x, y); w.stamp = (u, on) => stamp(n, u, on); w.unit = unit;
  w.drop = () => { w.units.length = 0; };
  w.hack = { gold(u, g) { give(u, g); }, level(u) { if (u.level < 18) { learn(u, xpFor(u.level) - u.xp); } }, dummy(x, y, key) { const d = w.join('dummy' + ids, 1, key, { dummy: 1, name: 'Dummy' }), q = nearFree(n, x, y); d.post = q; d.x = d.px = q.x; d.y = d.py = q.y; return d; }, skip(s) { for (let i = 0; i < s * 60 && !w.over; i++) w.tick(); }, camps() { for (const c of w.camps) if (!c.up) c.next = 0; }, heal(u) { u.hp = u.max; for (const k in u.cd) u.cd[k] = 0; } };
  w.nav = { walkable: (x, y) => walkable(n, x, y), route: (a, b) => route(n, a, b) };
  return w;
}
root.Moba = { VN, EZ, JX, World, loadMap, RULES, CHAMPS, ITEMS, MONSTER, BUILDING, MINION, TICK, xpFor, maxRank, BLINK, RUSH, clamp, dist };
if (typeof module !== 'undefined') module.exports = root.Moba;
})(typeof window !== 'undefined' ? window : globalThis);
