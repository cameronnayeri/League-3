/* MOBA map generator. Pure: makeMap(params) returns shapes in game units (a champion walks 340 units a second).
   Needs clipper.js. Origin is the middle of the map, blue base on the left. */
(function (root) {
  const C = root.ClipperLib || require('./clipper.js');
  const SPEED = 340, K = 10;

  /* ---------- small helpers ---------- */
  function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
  function rng(str) { let a = hash(str); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const P = (x, y) => ({ x, y });
  const area2 = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return s / 2; };
  const ccw = p => area2(p) < 0 ? p.slice().reverse() : p;

  /* ---------- Clipper wrappers, paths are arrays of {x,y} in units ---------- */
  const up = ps => ps.map(p => p.map(v => ({ X: Math.round(v.x * K), Y: Math.round(v.y * K) })));
  const down = ps => ps.map(p => p.map(v => P(v.X / K, v.Y / K)));
  const OP = { and: C.ClipType.ctIntersection, or: C.ClipType.ctUnion, not: C.ClipType.ctDifference };
  function bool(op, a, b) {
    const c = new C.Clipper(), out = new C.Paths(), nz = C.PolyFillType.pftNonZero;
    if (a.length) c.AddPaths(up(a), C.PolyType.ptSubject, true);
    if (b && b.length) c.AddPaths(up(b), C.PolyType.ptClip, true);
    c.Execute(OP[op], out, nz, nz);
    return down(out);
  }
  function grow(ps, d, round) {
    const o = new C.ClipperOffset(2, 60), out = new C.Paths();
    o.AddPaths(up(ps), round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
    o.Execute(out, d * K);
    return down(out);
  }
  const areaOf = ps => Math.abs(ps.reduce((s, p) => s + area2(p), 0));

  /* convex polygon clipped by a.x*x + a.y*y <= c; every edge keeps a tag saying what made it */
  function cut(poly, ax, ay, c, tag) {
    const out = [], n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], da = ax * a.x + ay * a.y - c, db = ax * b.x + ay * b.y - c;
      if (da <= 0) out.push(a);
      if (da <= 0 !== db <= 0) { const t = da / (da - db), q = P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); q.tag = da <= 0 ? tag : a.tag; out.push(q); }
    }
    return out;
  }
  function capsule(a, b, w, n) {
    const r = w / 2, t = Math.atan2(b.y - a.y, b.x - a.x), out = [];
    for (let i = 0; i <= n; i++) { const g = t - Math.PI / 2 + Math.PI * i / n; out.push(P(b.x + r * Math.cos(g), b.y + r * Math.sin(g))); }
    for (let i = 0; i <= n; i++) { const g = t + Math.PI / 2 + Math.PI * i / n; out.push(P(a.x + r * Math.cos(g), a.y + r * Math.sin(g))); }
    return ccw(out);
  }

  /* the testing arena: one small room, drawn by hand, with something of everything. No towers, camps or jungle */
  function arena() {
    const box = (x0, y0, x1, y1) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], disc = (x, y, r, n, t = 0) => Array.from({ length: n }, (_, i) => P(x + Math.cos(t + i / n * 6.2832) * r, y + Math.sin(t + i / n * 6.2832) * r)), X = 1900, Y = 1200, c = 450;
    const ground = [[P(-X + c, -Y), P(X - c, -Y), P(X, -Y + c), P(X, Y - c), P(X - c, Y), P(-X + c, Y), P(-X, Y - c), P(-X, -Y + c)]], bases = [disc(-1350, 0, 300, 28), disc(1350, 0, 300, 28)];
    const walls = [box(420, -240, 540, 240), // right behind the dummy, for pushing it against
      box(-700, 560, 250, 670), // long and thin, for jumping over
      [P(640, 520), P(1180, 520), P(1180, 1000), P(1060, 1000), P(1060, 640), P(640, 640)], // a corner to get stuck in
      disc(-760, -520, 110, 7, .2), disc(-420, -760, 140, 8, .5), disc(-330, -380, 80, 6), // pillars
      [P(620, -900), P(1120, -980), P(1250, -700), P(980, -520), P(700, -600)]]; // a big rock
    const brush = [capsule(P(-560, 860), P(60, 860), 230, 6), capsule(P(30, -820), P(330, -700), 230, 6)], river = [capsule(P(-1250, -760), P(-980, -900), 330, 8)];
    const pts = ground.flat(), lanes = [[P(-1350, 0), P(1350, 0)]];
    return { speed: SPEED, ground, bases, jungle: ground, river, walls: walls.map(ccw), brush, clearings: [], camps: [], orbits: [], reach: P(X, Y), sym: [[1, 1]], towers: [], lanes, notes: [], pads: [P(-1350, 0), P(1350, 0)], bounds: P(X, Y), stats: { length: 8, side: 8, across: 7, small: 0, buff: 0, boss: 0, wall: .1 } };
  }
  function makeMap(p) { if (p.arena) return arena(); let m = plan(p); if (p.gap > 0) m = widen(m, p.gap, p); return p.corners === 'city' ? blocks(m, p) : m; }
  function plan(p) {
    const three = p.lanes === 3, mir = p.symmetry === 'mirror', notes = [];
    const R = name => rng(p.seed + '/' + name);
    const G = mir ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 1], [-1, -1]];
    const img = (g, v) => P(v.x * g[0] || 0, v.y * g[1] || 0);

    /* ---------- outline, bases, lanes ----------
       The body is one quarter (end, shoulder, middle) mirrored four ways. A pointed end with no flat stretch at 100%
       thickness is a true square standing on its corner; turn the view 45 degrees and it is the classic MOBA map. */
    const L = p.length * SPEED, hx = L / 2, B = p.base, lw = p.lane, mid = three ? p.midLane : 0;
    const D = hx - .55 * B, front = { diamond: 1, square: .8, round: 1, octagon: .95 }[p.baseShape] * B, F = D - front;
    const least = lw + mid / 2 + 150, hy = Math.max(least, p.tall / 100 * (D + B));
    const X = Math.max(D + B * (1 - 1.6 * p.stick / 100), F + lw / 2 + .25 * B);
    const S = X * p.flat / 100, eh = hy * p.blunt / 100, yc = Math.max(least, hy * (1 - p.waist / 100 * Math.min(1, 2 * p.flat / 100)));
    const uniq = a => a.filter((v, i) => dist(v, a[(i + 1) % a.length]) > 1);
    let body = uniq([P(-X, -eh), P(-S, -hy), P(0, -yc), P(S, -hy), P(X, -eh), P(X, eh), P(S, hy), P(0, yc), P(-S, hy), P(-X, eh)]);
    if (p.soft > 0) { // every corner becomes a curve that can reach the middle of both edges
      const k = p.soft / 200, n = 10;
      body = uniq(body.flatMap((v, i) => {
        const a = body[(i - 1 + body.length) % body.length], b = body[(i + 1) % body.length], q0 = P(v.x + (a.x - v.x) * k, v.y + (a.y - v.y) * k), q1 = P(v.x + (b.x - v.x) * k, v.y + (b.y - v.y) * k);
        return Array.from({ length: n + 1 }, (_, j) => { const t = j / n, m = 1 - t; return P(m * m * q0.x + 2 * m * t * v.x + t * t * q1.x, m * m * q0.y + 2 * m * t * v.y + t * t * q1.y); });
      }));
    }
    body = [ccw(body)];
    const ringOf = (n, rr, t0) => Array.from({ length: n }, (_, i) => P(rr * Math.cos(t0 + i / n * 6.283185307), rr * Math.sin(t0 + i / n * 6.283185307)));
    const baseAt = s => ccw((p.baseShape === 'diamond' ? ringOf(4, B, 0) : p.baseShape === 'square' ? ringOf(4, front * Math.SQRT2, Math.PI / 4) : p.baseShape === 'octagon' ? ringOf(8, front / Math.cos(Math.PI / 8), Math.PI / 8) : ringOf(64, front, 0)).map(v => P(v.x + s * D, v.y)));
    const bases = [baseAt(-1), baseAt(1)], ground = bool('or', body, bases);
    const has = (ps, x, y) => { let c = false; for (const a of ps) for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const u = a[i], v = a[j]; if (u.y > y !== v.y > y && x < (v.x - u.x) * (y - u.y) / (v.y - u.y) + u.x) c = !c; } return c; };

    const len = a => a.slice(1).reduce((s, v, i) => s + dist(a[i], v), 0);
    const along = (a, f) => { let d = f * len(a); for (let i = 1; i < a.length; i++) { const s = dist(a[i - 1], a[i]); if (d <= s || i === a.length - 1) { const t = s ? d / s : 0; return P(a[i - 1].x + (a[i].x - a[i - 1].x) * t, a[i - 1].y + (a[i].y - a[i - 1].y) * t); } d -= s; } };
    /* the outline moved inward by d, from its left end over the top to the center line */
    function rail(d) {
      const a = grow(body, -d).sort((u, v) => Math.abs(area2(v)) - Math.abs(area2(u)))[0], n = a.length, top = v => v.y < -.5;
      const i0 = a.findIndex((v, i) => !top(v) && top(a[(i + 1) % n])), run = [];
      const zero = (u, v) => Math.abs(u.y) < .6 ? P(u.x, 0) : P(u.x + (v.x - u.x) * u.y / (u.y - v.y), 0);
      let i = (i0 + 1) % n; run.push(zero(a[i0], a[i]));
      while (top(a[i])) { run.push(a[i]); i = (i + 1) % n; }
      run.push(zero(a[i], a[(i - 1 + n) % n]));
      if (run[0].x > 0) run.reverse();
      const out = [];
      for (let k = 0; k < run.length; k++) { if (run[k].x >= -.5) { const u = run[k - 1], t = u ? (0 - u.x) / ((run[k].x - u.x) || 1) : 0; out.push(P(0, u ? u.y + (run[k].y - u.y) * t : run[k].y)); break; } out.push(run[k]); }
      return out;
    }
    const full = rail(lw / 2), total = len(full);
    let g = total * .6; while (g > 0 && !has(bases, along(full, g / total).x, along(full, g / total).y)) g -= 15;
    g = Math.max(0, g);
    const gate = along(full, g / total), gd = Math.hypot(gate.x + D, gate.y) || 1, pull = Math.min(.2 * B, gd * .5);
    const inhib = P(gate.x + (-D - gate.x) / gd * pull, -Math.max(.2 * B, -(gate.y - gate.y / gd * pull))), nexus = P(-hx, 0);
    const midIn = P(-F - .25 * B, 0);
    const after = []; { let d = 0; full.forEach((v, i) => { if (i) d += dist(full[i - 1], v); if (d > g + 30) after.push(v); }); }
    const side = [inhib, gate, ...after], middle = [midIn, P(0, 0)];
    const flip = v => P(-v.x, v.y), both = a => [...a, ...a.slice(0, -1).reverse().map(flip)];
    const lanes = [both(side), both(side).map(v => P(v.x, -v.y))];
    if (three) lanes.push(both(middle));

    const towers = [], addT = (kind, v) => { for (const s of [1, -1]) towers.push({ kind, team: s > 0 ? 'blue' : 'red', x: v.x * s, y: v.y }); };
    addT('nexus', nexus);
    for (const s of [1, -1]) {
      addT('tower', P(-hx + .22 * B, -.31 * B * s));
      addT('inhib', P(inhib.x, inhib.y * s));
      for (let i = 1; i <= p.towers; i++) { const v = along(side, p.push / 100 * i / p.towers); addT('tower', P(v.x, v.y * s)); }
    }
    if (three) {
      if (p.midInhib) addT('inhib', midIn);
      for (let i = 1; i <= p.towers; i++) addT('tower', along(middle, p.push / 100 * i / p.towers));
    }

    /* ---------- jungle areas ---------- */
    const big = ps => ps.filter(a => area2(a) > 60000);
    const open = big(bool('not', grow(body, -lw), bases.flatMap(b => grow([b], 260, p.corners !== 'city')))); // everything between the lanes
    const Jx = Math.max(1, ...open.flat().map(v => Math.abs(v.x))), Jy = Math.max(1, ...open.flat().map(v => Math.abs(v.y)));
    const box = (x0, y0, x1, y1) => ccw([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)].map(v => (v.tag = -1, v)));
    const far = hx * 2, frames = three ? [box(-far, -far, far, -mid / 2), box(-far, mid / 2, far, far)] : [box(-far, -far, far, far)];
    frames.forEach(a => a.forEach(v => v.tag = -1));
    const jungle = three ? frames.flatMap(a => big(bool('and', open, [a]))) : open;
    const comp = y => three && y > 0 ? 1 : 0;
    const shrunk = {}, inside = (x, y, m) => { const k = Math.round(m); return has(shrunk[k] || (shrunk[k] = k ? grow(jungle, -k) : jungle), x, y); };

    /* ---------- river ---------- */
    const kind = !three || p.river !== 'along' ? p.river : 'none', bend = p.riverBend / 100, rw = p.riverWidth;
    const span = kind === 'along' ? Jx : Jy;
    const sway = t => mir ? 0 : Math.sin(Math.PI * t / span) * bend * (kind === 'along' ? Math.max(0, Jy * .45 - rw / 2) : Jx * .28);
    const half = t => rw / 2 * (mir ? 1 + bend * .55 * Math.cos(Math.PI * 2 * t / span) : 1 + .12 * Math.cos(Math.PI * 4 * t / span));
    let river = [];
    if (kind !== 'none') {
      const n = p.corners === 'round' ? 32 : 10, a = [], b = [];
      for (let i = -n; i <= n; i++) { const t = span * 1.02 * i / n, m = sway(t), h = half(t); a.push(kind === 'along' ? P(t, m - h) : P(m - h, t)); b.unshift(kind === 'along' ? P(t, m + h) : P(m + h, t)); }
      river = bool('and', [ccw(a.concat(b))], open);
    }
    const wet = (x, y) => kind === 'none' ? 1e9 : kind === 'along' ? Math.abs(y - sway(x)) - half(x) : Math.abs(x - sway(y)) - half(y);

    /* ---------- camps and rocks: circles that keep their distance, copied through the symmetry ---------- */
    let serial = 0;
    const sites = [], path = p.path, scale = p.clearing / 100, wallT = 110;
    const orbit = v => { const out = []; for (const g of G) { const i = img(g, v); if (!out.some(u => dist(u, i) < 1)) out.push(i); } return out; };
    const free = (x, y, r, f) => {
      for (const g of G) { const d = Math.hypot(x * g[0] - x, y * g[1] - y); if (d > 1 && comp(y * g[1]) === comp(y) && d < 2 * r * f) return false; }
      return sites.every(s => comp(s.y) !== comp(y) || Math.hypot(s.x - x, s.y - y) >= (s.R + r) * f);
    };
    const add = (v, props) => { const id = serial++, seen = []; G.forEach((g, n) => { const u = img(g, v); if (seen.some(q => dist(q, u) < 1)) return; seen.push(u); sites.push(Object.assign({ orb: id, g: n }, props, u)); }); };
    const lineOf = v => Math.hypot(v.x, v.y) < 1 ? 'c' : mir && Math.abs(v.x) < 1 ? 'x' : mir && Math.abs(v.y) < 1 ? 'y' : '';
    let names = new Set(); // each camp keeps one name, so its walls and doors stay recognizable while it moves
    const nameFor = type => { let n = 1; while (names.has(type + n)) n++; names.add(type + n); return type + n; };
    const RAD = { boss: 430, buff: 290, small: 230 };
    function place(type, count, pick, test, rnd) {
      const r = RAD[type] * scale, Rr = r + wallT + path / 2; let done = 0;
      for (let k = 0; k < count; k++) {
        let best = null;
        for (const f of [1, .92, .85, .78, .72]) {
          for (let i = 0; i < 450; i++) {
            const v = pick(rnd, k);
            if (!inside(v.x, v.y, r + wallT * .6) || !free(v.x, v.y, Rr, f) || !test(v, r)) continue;
            const near = sites.reduce((m, s) => Math.min(m, dist(s, v)), 2500), sc = near + rnd() * 900 - (type === 'boss' ? Math.abs(v.x) * .3 : 0);
            if (!best || sc > best.sc) best = { v, sc };
          }
          if (best) break;
        }
        if (best) { add(best.v, { type, r, R: Rr, camp: true, id: nameFor(type), pin: -1 }); done++; }
      }
      return done;
    }
    const dry = (v, r) => wet(v.x, v.y) >= r + wallT * .5;
    const bank = (v, r) => kind === 'none' || (wet(v.x, v.y) >= r * .55 && wet(v.x, v.y) <= r + 420);
    /* camps moved by hand: each goes to the closest spot that works, the one being dragged gives way to the others */
    const pins = (p.pins || []).map((q, n) => ({ ...q, n, size: q.line === 'c' ? 1 : mir && !q.line ? 4 : 2 }));
    function pinned(want) {
      const have = { boss: 0, buff: 0, small: 0 }, took = [];
      for (const q of pins.slice().sort((a, b) => b.size - a.size)) { const c = q.type === 'boss' ? q.size : q.size / 2; if (have[q.type] + c <= want[q.type]) { have[q.type] += c; took.push(q); } }
      took.sort((a, b) => (a.n === p.grab) - (b.n === p.grab) || a.n - b.n);
      took.forEach(q => names.add(q.id));
      for (const q of took) {
        const r = RAD[q.type] * scale, fits = (x, y, m, gap) => inside(x, y, r + m) && G.every(g => { const d = Math.hypot(x * g[0] - x, y * g[1] - y); return d < 1 || d >= 2 * r + gap; }) && sites.every(t => Math.hypot(t.x - x, t.y - y) >= t.r + r + gap);
        const x0 = q.line === 'c' || q.line === 'x' ? 0 : q.u * Jx, y0 = q.line === 'c' || q.line === 'y' ? 0 : q.v * Jy; let v = null;
        for (const [m, gap] of [[wallT * .5, 60], [0, 0]]) {
          for (let d = 0; d < 2 * Math.max(Jx, Jy) && !v; d += d < 600 ? 25 : 80) {
            const n = d ? q.line === 'c' ? 0 : q.line ? 2 : 36 : 1, t0 = q.line === 'x' ? Math.PI / 2 : 0;
            for (let i = 0; i < n; i++) { const t = t0 + i / n * 2 * Math.PI, x = q.line === 'x' || q.line === 'c' ? 0 : x0 + d * Math.cos(t), y = q.line === 'y' || q.line === 'c' ? 0 : y0 + d * Math.sin(t); if (fits(x, y, m, gap)) { v = P(x, y); break; } }
          }
          if (v) break;
        }
        if (v) add(v, { type: q.type, r, R: r + wallT + path / 2, camp: true, id: q.id, pin: q.n }); else have[q.type] -= q.type === 'boss' ? q.size : q.size / 2;
      }
      return have;
    }
    /* a layout that cannot hold every camp is tried again a few times, and the fullest one wins */
    let fullest = null;
    for (let tryNo = 0; tryNo < 8; tryNo++) {
      sites.length = 0; notes.length = 0; campsOnce('#' + tryNo);
      const missing = notes.reduce((m, q) => m + q.want - q.got, 0);
      if (!fullest || missing < fullest.missing) fullest = { missing, sites: sites.slice(), notes: notes.slice() };
      if (!missing) break;
    }
    sites.splice(0, sites.length, ...fullest.sites); notes.splice(0, notes.length, ...fullest.notes);
    function campsOnce(tag) {
      names = new Set();
      const held = pinned({ boss: p.boss, buff: p.buff, small: p.small });
      const rnd = R('boss' + tag), n = p.boss - held.boss; let want = p.boss, pits = held.boss;
      if (n % 2 && !three) pits += place('boss', 1, () => P(0, 0), () => true, rnd);
      const rest = n - n % 2;
      if (rest) {
        const axis = u => P(0, -Jy * u());
        const beside = u => { // one pit by the river or near the middle, its twin across the map
          if (kind === 'across') { const y = -Jy * u(); return P(sway(y) + (u() < .5 ? -1 : 1) * (half(y) + RAD.boss * scale * (.6 + u() * .6)), y); }
          return P((u() * 2 - 1) * Jx * .3, -Jy * u());
        };
        if (mir && rest === 4) pits += 4 * place('boss', 1, u => P(-Jx * .62 * u(), -Jy * u()), (v, r) => Math.abs(v.x) > r && (kind === 'none' || dry(v, r)), rnd);
        else if (mir) pits += 2 * place('boss', 1, axis, (v, r) => kind === 'along' ? dry(v, r * .7) : true, rnd);
        else pits += 2 * place('boss', rest / 2, beside, kind === 'along' ? bank : () => true, rnd);
      }
      if (pits < want) notes.push({ what: 'boss pits', got: pits, want });
    const quarter = (u, k) => P((mir || k % 2 === 0 ? -1 : 1) * Jx * u(), -Jy * u());
    /* in mirror mode an odd count puts one camp on a center line: its two copies are one per team */
    const center = u => three || kind === 'along' ? P(0, -Jy * u()) : kind === 'across' || u() < .5 ? P(-Jx * u(), 0) : P(0, -Jy * u());
    const kinds = [['buff', p.buff - held.buff, 'buff camps'], ['small', p.small - held.small, 'small camps']], got = {};
    for (const [type, n] of kinds) {
      const rnd = R(type + ' center' + tag), ok = v => Math.hypot(v.x, v.y) > 1;
      got[type] = mir && n % 2 ? place(type, 1, center, ok, rnd) || (three ? 0 : place(type, 1, u => P(-Jx * u(), 0), ok, rnd)) : 0;
    }
    for (const [type, n, name] of kinds) {
      got[type] += mir ? 2 * place(type, Math.floor(n / 2), quarter, dry, R(type + tag)) : place(type, n, quarter, dry, R(type + tag));
      if (got[type] < n) notes.push({ what: name + ' per team', got: got[type] + held[type], want: n + held[type] });
    }
    }
    { /* rocks are scattered as if there were no camps, the ones in a camp's way are dropped, then the gaps are filled.
         That keeps everything far from a moved camp where it was. */
      const rnd = R('rocks'), base = p.rock / 2, darts = [], camps = sites.slice();
      for (let i = 0, n = Math.min(5000, 900 + areaOf(jungle) / (base * base) * 9); i < n; i++) {
        const r = base * (.75 + .6 * rnd()), a = rnd(), b = rnd(), c = rnd(), open = rnd() > p.density / 100;
        let v = mir ? P(-Jx * a, -Jy * b) : P(Jx * (2 * a - 1), -Jy * b);
        if (mir && Math.abs(v.x) < r && c < .6) v.x = 0;
        if (mir && !three && Math.abs(v.y) < r && c > .3) v.y = 0;
        if (!mir && !three && Math.hypot(v.x, v.y) < r) v = P(0, 0);
        if (inside(v.x, v.y, 20)) darts.push({ v, r, open, id: 'r' + i });
      }
      const put = d => { if (free(d.v.x, d.v.y, d.r, 1)) { add(d.v, { type: 'rock', R: d.r, open: d.open, id: d.id }); return true; } };
      sites.length = 0; const first = darts.filter(put);
      sites.splice(0, sites.length, ...camps); first.forEach(put); darts.forEach(put);
    }

    /* ---------- cells around every site, edges between cells are possible paths ---------- */
    const at = (g, s) => sites.findIndex(u => Math.abs(u.x - s.x * g[0]) < 1 && Math.abs(u.y - s.y * g[1]) < 1);
    const maps = G.map(g => sites.map(s => at(g, s)));
    const edges = new Map(), key = (i, j) => i < j ? i + '_' + j : j + '_' + i;
    const visible = e => { // the stretch of an edge that is really in the jungle
      const n = Math.max(2, Math.round(dist(e.a, e.b) / 60)), pt = k => P(e.a.x + (e.b.x - e.a.x) * k / n, e.a.y + (e.b.y - e.a.y) * k / n), on = [];
      for (let k = 0; k <= n; k++) { const v = pt(k); if (inside(v.x, v.y, 0)) on.push(k); }
      if (on.length) { const u = pt(on[0]), v = pt(on[on.length - 1]); e.len = dist(u, v); e.m = P((u.x + v.x) / 2, (u.y + v.y) / 2); }
    };
    sites.forEach((s, i) => {
      let c = frames[comp(s.y)];
      sites.forEach((t, j) => { if (i === j || comp(t.y) !== comp(s.y) || !c.length) return; c = cut(c, 2 * (t.x - s.x), 2 * (t.y - s.y), t.x * t.x + t.y * t.y - s.x * s.x - s.y * s.y + s.R * s.R - t.R * t.R, j); });
      s.cell = c;
      c.forEach((a, k) => { const b = c[(k + 1) % c.length]; if (a.tag > i && dist(a, b) > 1) { const e = { i, j: a.tag, a, b, len: 0, w: path }; visible(e); edges.set(key(i, a.tag), e); } });
    });
    const edgeOrbit = e => [...new Set(maps.map(m => key(m[e.i], m[e.j])))].map(k => edges.get(k)).filter(Boolean);

    /* every camp gets one or two ways in */
    const openings = [], seenO = new Set();
    sites.forEach((s, i) => {
      if (!s.camp || seenO.has(s.orb)) return; seenO.add(s.orb);
      const rO = R('doors ' + s.id);
      const opts = [];
      for (let k = 0; k < 16; k++) { // look around for where a path or a lane is close by
        const ang = k * Math.PI / 8, ux = Math.cos(ang), uy = Math.sin(ang); let d = 1e9, tag = -1;
        s.cell.forEach((a, n) => { const b = s.cell[(n + 1) % s.cell.length], ex = b.x - a.x, ey = b.y - a.y, den = ux * ey - uy * ex; if (Math.abs(den) < 1e-6) return; const t = ((a.x - s.x) * ey - (a.y - s.y) * ex) / den; if (t > 0 && t < d) { d = t; tag = a.tag; } });
        for (let t = s.r; t < d; t += 40) if (!inside(s.x + ux * t, s.y + uy * t, 0)) { d = t + 40; tag = -1; break; }
        const m = P(s.x + ux * d, s.y + uy * d);
        let w = (.2 + rO()) * Math.min(1, (s.r + wallT + path) / d);
        if (tag < 0) w *= s.type === 'small' ? .45 : .2;
        if (s.type === 'boss') w = w * .3 + 1 - Math.min(1, (kind === 'none' ? Math.hypot(m.x * .3, m.y) : Math.max(0, wet(m.x, m.y))) / 2500);
        opts.push({ m, w, tag, ang });
      }
      opts.sort((a, b) => b.w - a.w);
      const pick = opts.slice(0, 1), n = s.type === 'boss' ? 1 : s.type === 'buff' ? 2 : rO() < .5 ? 1 : 2;
      if (n > 1 && opts.length > 1) pick.push(opts.slice(1).sort((a, b) => Math.cos(a.ang - pick[0].ang) - Math.cos(b.ang - pick[0].ang))[0]);
      for (const d of pick) {
        const w = path * (s.type === 'boss' ? 1.7 : 1.1);
        for (const g of G) openings.push([img(g, s), img(g, d.m), w]);
        if (d.tag >= 0) { const e = edges.get(key(i, d.tag)); if (e) edgeOrbit(e).forEach(x => x.keep = true); }
      }
    });

    /* join neighbors into bigger walls, but never close a loop, so nowhere gets sealed off */
    {
      const list = [], seen = new Set();
      for (const [k, e] of edges) { if (seen.has(k)) continue; const orb = edgeOrbit(e); orb.forEach(x => seen.add(key(x.i, x.j))); const rnd = R('paths ' + [sites[e.i].id, sites[e.j].id].sort().join(' ')); list.push({ orb, o: rnd(), m: rnd(), w: rnd() }); }
      list.sort((a, b) => a.o - b.o);
      let par = sites.map((_, i) => i);
      const find = (u, i) => { while (u[i] !== i) i = u[i]; return i; };
      for (const { orb, m, w } of list) {
        orb.forEach(e => e.w = path * (.85 + .5 * w * w));
        if (m < p.paths / 100 || orb.some(e => e.keep || sites[e.i].open || sites[e.j].open)) continue;
        const t = par.slice(); let ok = true;
        for (const e of orb) { const a = find(t, e.i), b = find(t, e.j); if (a === b) { ok = false; break; } t[a] = b; }
        if (ok) { par = t; orb.forEach(e => e.shut = true); }
      }
    }

    /* ---------- carve ---------- */
    const round = p.corners === 'round', cap = round ? 8 : 2, carve = [];
    for (const e of edges.values()) if (!e.shut) carve.push(capsule(e.a, e.b, e.w, cap));
    for (const [a, b, w] of openings) carve.push(capsule(a, b, w, cap));
    const clear = [], shape = {};
    sites.forEach(s => {
      if (s.open && s.cell.length > 2) carve.push(ccw(s.cell.map(v => P(v.x, v.y))));
      if (!s.camp) return;
      const n = round ? 32 : 9, f = shape[s.orb] || (shape[s.orb] = (rC => Array.from({ length: n }, () => round ? 1 : .94 + rC() * .2))(R('clearing ' + s.id)));
      const first = sites.find(u => u.orb === s.orb), sx = first.x * s.x < 0 ? -1 : 1, sy = first.y * s.y < 0 ? -1 : 1;
      clear.push(ccw(f.map((k, i) => P(s.x + sx * s.r * k * Math.cos(i / n * 6.2832), s.y + sy * s.r * k * Math.sin(i / n * 6.2832)))));
    });
    /* pits that sit on a mirror line get mirrored outlines too */
    const clearAll = bool('or', G.flatMap(g => clear.map(c => ccw(c.map(v => img(g, v))))));

    /* noise that respects the symmetry */
    const rN = R('noise'), waves = Array.from({ length: 7 }, (_, i) => ({ k: 6.2832 / (330 + i * 210), t: rN() * 6.2832, a: rN() * 6.2832, b: rN() * 6.2832 }));
    const raw = (x, y) => { let dx = 0, dy = 0; for (const w of waves) { const s = (x * Math.cos(w.t) + y * Math.sin(w.t)) * w.k; dx += Math.sin(s + w.a); dy += Math.sin(s + w.b); } return [dx, dy]; };
    const amp = p.rough / 100 * 62 / Math.sqrt(waves.length * G.length / 2);
    const push = v => { let x = 0, y = 0; for (const g of G) { const d = raw(v.x * g[0], v.y * g[1]); x += d[0] * g[0]; y += d[1] * g[1]; } return P(v.x + x * amp, v.y + y * amp); };
    const split = (ps, s) => ps.map(a => a.flatMap((v, i) => { const b = a[(i + 1) % a.length], n = Math.max(1, Math.round(dist(v, b) / s)); return Array.from({ length: n }, (_, k) => P(v.x + (b.x - v.x) * k / n, v.y + (b.y - v.y) * k / n)); }));
    const domain = [ccw(mir ? [P(-hx * 2, -hx * 2), P(0, -hx * 2), P(0, 0), P(-hx * 2, 0)] : [P(-hx * 2, -hx * 2), P(hx * 2, -hx * 2), P(hx * 2, 0), P(-hx * 2, 0)])];
    const fold = ps => { const a = bool('and', ps, domain); return bool('or', G.flatMap(g => a.map(c => { const m = c.map(v => img(g, v)); return g[0] * g[1] < 0 ? m.reverse() : m; }))); };
    const tidy = (ps, min) => ps.filter(a => Math.abs(area2(a)) > min).map(a => C.Clipper.CleanPolygon(up([a])[0], (round ? 4 : 12) * K)).filter(a => a.length > 2).map(a => down([a])[0]);

    let walls = bool('not', jungle, carve.concat(clearAll, river));
    if (amp > 0) walls = bool('and', bool('or', split(walls, round ? 110 : 190).map(a => a.map(push))), jungle);
    /* rough walls may lean into a path but never pinch it shut */
    const core = w => Math.max(170, w * .72), cores = [];
    for (const e of edges.values()) if (!e.shut) cores.push(capsule(e.a, e.b, core(e.w), cap));
    for (const [a, b, w] of openings) cores.push(capsule(a, b, core(w), cap));
    walls = bool('not', walls, clearAll.concat(cores));
    if (round) { walls = grow(grow(walls, -60), 60, true); walls = bool('and', walls, jungle); } else walls = bool('and', grow(grow(walls, -42), 42), jungle);
    walls = fold(tidy(walls, 45000)).filter(a => Math.abs(area2(a)) > 45000);

    /* ---------- brush ---------- */
    let brush = [];
    if (p.brush > 0) {
      const rnd = R('brush'), spots = [], taken = [];
      const inner = [...edges.values()].filter(e => !e.shut && e.len > 230).map(e => [e.m, Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x), Math.min(e.len * .6, 420), e.w * 1.6, R('brush ' + [sites[e.i].id, sites[e.j].id].sort().join(' '))()]).filter(e => e[0].y <= 1 && (!mir || e[0].x <= 1)).sort((a, b) => a[4] - b[4]);
      const rim = rail(70), outer = () => { const s = !mir && rnd() < .5 ? -1 : 1, f = .12 + rnd() * .86, v = along(rim, f), w = along(rim, Math.min(1, f + .01)), z = along(rim, f - .01); return [P(v.x * s, v.y), Math.atan2(w.y - z.y, (w.x - z.x) * s), 420, 220]; };
      const wish = mir ? p.brush : p.brush * 2;
      for (let k = 0; k < wish; k++) for (let i = 0; i < 60; i++) {
        const lane = k % 3 === 2, s = lane ? outer() : inner.shift();
        if (!s) break;
        if ((lane && has(bases, s[0].x, s[0].y)) || (lane && bases.some(b => b.some(v => dist(v, s[0]) < 260))) || orbit(s[0]).some(v => taken.some(u => dist(u, v) < 520)) || towers.some(t => dist(t, s[0]) < 330) || sites.some(c => c.camp && dist(c, s[0]) < c.r + 60) || wet(s[0].x, s[0].y) < 20) continue;
        orbit(s[0]).forEach(v => taken.push(v)); spots.push(s); break;
      }
      const d = s => P(Math.cos(s[1]) * s[2] / 2, Math.sin(s[1]) * s[2] / 2);
      const strips = at => bool('or', spots.filter(s => (s[3] === 220) === at).flatMap(s => G.map(g => capsule(img(g, P(s[0].x - d(s).x, s[0].y - d(s).y)), img(g, P(s[0].x + d(s).x, s[0].y + d(s).y)), s[3], cap + 1))));
      brush = bool('and', strips(false), jungle).concat(bool('not', bool('and', strips(true), ground), open));
      brush = bool('not', bool('or', brush), walls.concat(clearAll, river));
      brush = fold(tidy(grow(grow(brush, -25), 25), 16000));
    }

    const firsts = sites.filter((s, i) => s.camp && sites.findIndex(u => u.orb === s.orb) === i);
    const orbits = firsts.map(s => ({ type: s.type, id: s.id, pin: s.pin, u: s.x / Jx, v: s.y / Jy, line: lineOf(s) }));
    const camps = sites.filter(s => s.camp).map(s => ({ type: s.type, x: s.x, y: s.y, r: s.r, orbit: firsts.findIndex(u => u.orb === s.orb), g: G[s.g] }));
    const laneLen = 2 * (dist(nexus, inhib) + len(side)), pts = ground.flat();
    return {
      speed: SPEED, ground, bases, jungle, river, walls, brush, clearings: clearAll, camps, orbits, reach: { x: Jx, y: Jy }, sym: G, round, towers, lanes, notes,
      bounds: { x: Math.max(...pts.map(v => v.x)), y: Math.max(...pts.map(v => v.y)) },
      stats: { length: L / SPEED, side: laneLen / SPEED, across: -2 * full[full.length - 1].y / SPEED, small: camps.filter(c => c.type === 'small').length / 2, buff: camps.filter(c => c.type === 'buff').length / 2, boss: camps.filter(c => c.type === 'boss').length, wall: areaOf(walls) / (areaOf(jungle) || 1) }
    };
  }

  /* ---------- extra middle: the map is cut down the line halfway between the bases, the halves slide apart as they are,
     and the new ground between them is filled. A pit and a river on the line stay where they are. ---------- */
  function widen(m, g, p) {
    const h = g / 2, far = 1e5, side = x => x < 0 ? -1 : 1, box = (a, b, c, d) => [P(a, b), P(c, b), P(c, d), P(a, d)], slide = (ps, s) => ps.map(a => a.map(v => P(v.x + s * h, v.y)));
    const open = ps => { if (!ps.length) return ps; const L = bool('and', ps, [box(-far, -far, 0, far)]), R = bool('and', ps, [box(0, -far, far, far)]), mid = []; for (const a of ps) { const ys = []; a.forEach((u, i) => { const v = a[(i + 1) % a.length]; if (u.x > .05 !== v.x > .05) ys.push(u.y + (v.y - u.y) * (.05 - u.x) / (v.x - u.x)); }); ys.sort((x, y) => x - y); for (let i = 0; i + 1 < ys.length; i += 2) mid.push(box(-h - 1, ys[i], h + 1, ys[i + 1])); } return bool('or', slide(L, -1).concat(slide(R, 1), mid.map(ccw))); };
    const middle = a => a.reduce((s, v) => P(s.x + v.x / a.length, s.y + v.y / a.length), P(0, 0)), still = m.camps.filter(c => Math.abs(c.x) < 1), far0 = v => Math.abs(v.x) < 1 ? v : Object.assign({}, v, { x: v.x + side(v.x) * h });
    const part = ps => pieces(ps).flatMap(w => { const c = middle(w[0]), span = Math.min(...w[0].map(v => v.x)) < -1 && Math.max(...w[0].map(v => v.x)) > 1; if (still.some(k => dist(k, c) < k.r + 150)) return w; return span ? open(w) : slide(w, side(c.x)); });
    const across = p.river === 'across', jungle = open(m.jungle), river = across ? m.river : open(m.river), clearings = m.clearings.map(a => { const c = middle(a); return Math.abs(c.x) < 5 ? a : slide([a], side(c.x))[0]; }), brush = part(m.brush); let walls = part(m.walls);
    /* new rocks where the ground is new: what is left once every wall, clearing and the river has a path around it, broken up where it gets long */
    const r0 = rng(p.seed + '/middle'), path = p.path, all = ps => m.sym.flatMap(g => ps.map(a => ccw(a.map(v => P(v.x * g[0], v.y * g[1]))))), keep = p.density / 100;
    if (keep > 0) { const taken = bool('or', grow(walls, path).concat(grow(clearings, path * .7), river.length ? grow(river, 60) : [])); let free = bool('and', bool('not', jungle, taken), [box(-h - 500, -far, h + 500, far)]);
      for (let n = 0; n < 3; n++) { const cuts = []; for (const w of pieces(free)) { const a = w[0], c = middle(a); let u = a[0], v = a[0]; for (const q of a) for (const t of a) if (dist(q, t) > dist(u, v)) { u = q; v = t; } const l = dist(u, v); if (l < p.rock * 1.35) continue; const t = Math.atan2(v.y - u.y, v.x - u.x) + Math.PI / 2 + (r0() - .5) * .7, k = (r0() - .5) * .25, o = P(c.x + (v.x - u.x) * k, c.y + (v.y - u.y) * k); cuts.push(capsule(P(o.x + Math.cos(t) * 1500, o.y + Math.sin(t) * 1500), P(o.x - Math.cos(t) * 1500, o.y - Math.sin(t) * 1500), path * .85, 2)); } if (!cuts.length) break; free = bool('not', free, pieces(free).length ? all(cuts) : []); }
      free = bool('and', grow(grow(free, -75), 75), jungle); const rough = []; for (const w of pieces(free)) { if (areaOf(w) < 55000) continue; const c = middle(w[0]); if (c.x < 0 || (c.x === 0 && c.y < 0)) { if (r0() > keep + .25) continue; rough.push(w[0].flatMap((v, n) => { const z = w[0][(n + 1) % w[0].length], l = dist(v, z), out = [v]; if (l > 420) { const f = .35 + r0() * .3, q = P(v.x + (z.x - v.x) * f, v.y + (z.y - v.y) * f), d = dist(q, c) || 1, e = 25 + r0() * 45; out.push(P(q.x - (q.x - c.x) / d * e, q.y - (q.y - c.y) / d * e)); } return out; })); } }
      walls = walls.concat(bool('or', all(rough))); }
    const ground = open(m.ground), pts = ground.flat(), lanes = m.lanes.map(l => l.flatMap((v, i) => { const u = l[i - 1], out = []; if (u && u.x < -1 && v.x > 1) { const t = -u.x / (v.x - u.x), y = u.y + (v.y - u.y) * t; out.push(P(-h, y), P(h, y)); } if (Math.abs(v.x) < 1) { out.push(P(-h, v.y), P(0, v.y), P(h, v.y)); if (u && u.x > 1) out.reverse(); } else out.push(far0(v)); return out; }));
    const made = Object.assign({}, m, { ground, bases: m.bases.map(a => slide([a], side(middle(a).x))[0]), jungle, river, walls, brush: brush.length && river.length && across ? bool('not', brush, river) : brush, clearings, camps: m.camps.map(far0), towers: m.towers.map(far0), lanes, reach: P(m.reach.x + h, m.reach.y), gap: g, pinReach: m.reach, bounds: { x: Math.max(...pts.map(v => v.x)), y: Math.max(...pts.map(v => v.y)) }, stats: { ...m.stats, length: m.stats.length + g / m.speed, side: m.stats.side + g / m.speed, wall: areaOf(walls) / (areaOf(jungle) || 1) } });
    if (still.length) for (const reach of [200, 500, 900, 1400, 2000]) { if (sealed(made, made.walls) <= sealed(m, m.walls)) break; made.walls = scrap(bool('not', walls, still.flatMap(k => [-1, 1].map(s => ccw(capsule(P(0, k.y), P(s * (h + reach), k.y), path * 1.1, 3))))), 25000); } // a camp that got walled in gets a way out to both sides
    return made;
  }

  /* ---------- city blocks: corners 'city' keeps the outline, lanes, towers and camps, and lays the jungle out again as blocks between alleys.
     One side is cut in two by an alley, then each part again, until the blocks are small enough; the other side is its copy. An alley always runs
     through the middle of a camp first, so every camp has a way in from two sides. Camps become square. A river becomes a straight railway.
     path = alley width, rock = block size, paths = how often a big block is cut, rough = how crooked the alleys are, density = how few blocks are left empty,
     free = how far an alley may turn from square (0 makes rectangles, 100 lets it run up to 80 degrees off, so blocks come out as any shape) */
  function blocks(m, p) {
    const r = rng(p.seed + '/city'), far = 1e5, mir = p.symmetry === 'mirror', along = p.river === 'along', rail = p.river !== 'none', h = (rail ? p.riverWidth : p.path) / 2, box = (a, b, c, d) => [P(a, b), P(c, b), P(c, d), P(a, d)];
    const part = along ? box(-far, -far, mir ? 0 : far, -h) : box(-far, -far, -h, mir ? 0 : far), square = (c, k) => box(c.x - k, c.y - k, c.x + k, c.y + k), plazas = m.camps.map(c => square(c, c.r * .88));
    const road = (o, t, w) => { const x = Math.cos(t), y = Math.sin(t), L = 3e4; return ccw([P(o.x + x * L - y * w / 2, o.y + y * L + x * w / 2), P(o.x - x * L - y * w / 2, o.y - y * L + x * w / 2), P(o.x - x * L + y * w / 2, o.y - y * L - x * w / 2), P(o.x + x * L + y * w / 2, o.y + y * L - x * w / 2)]); };
    const out = [], alleys = [], crook = p.rough / 100 * .5;
    const go = (a, n) => {
      const xs = a.map(v => v.x), ys = a.map(v => v.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, l = y1 - y0, wide = w >= l, c = m.camps.filter(c => hit(a, c)).sort((u, v) => v.r - u.r)[0], most = Math.max(w, l);
      if (!c && (n > 9 || most < p.rock * (.85 + r() * .3) || (r() > p.paths / 100 && most < p.rock * 2))) { if (r() < .6 + p.density / 100 * .4) out.push(a); return; }
      const at = .5 + (r() - .5) * .26, o = c ? P(c.x + (r() - .5) * c.r * .7, c.y + (r() - .5) * c.r * .7) : P(wide ? x0 + w * at : (x0 + x1) / 2, wide ? (y0 + y1) / 2 : y0 + l * at), t = (wide ? Math.PI / 2 : 0) + (r() - .5) * (crook + (p.free || 0) / 100 * 2.8), size = p.path * (.9 + .35 * r()), strip = road(o, t, size);
      for (const q of bool('and', [a], [strip])) { const f = q.map(v => v.x * Math.cos(t) + v.y * Math.sin(t)), s = Math.max(...f) - Math.min(...f); if (s > 500) alleys.push({ c: P(q.reduce((z, v) => z + v.x, 0) / q.length, q.reduce((z, v) => z + v.y, 0) / q.length), t, w: size, s }); }
      for (const q of bool('not', [a], [strip])) if (areaOf([q]) > 9000) go(q, n + 1); };
    for (const a of pieces(bool('and', m.jungle, [part]))) go(a[0], 0);
    const all = ps => bool('or', m.sym.flatMap(g => ps.map(a => ccw(a.map(v => P(v.x * g[0], v.y * g[1])))))), tidy = ps => grow(grow(ps, -60), 60).filter(a => areaOf([a]) > 45000);
    let walls = tidy(bool('and', bool('not', all(out), plazas), m.jungle)); for (const c of m.camps) if (sealed({ ...m, camps: [c] }, walls)) walls = tidy(bool('not', walls, all([capsule(c, along ? P(c.x, 0) : P(0, c.y), p.path, 1)])));
    const river = rail ? bool('and', m.jungle, [along ? box(-far, -h, far, h) : box(-h, -far, h, far)]) : [], spots = [];
    for (const e of alleys.map(e => [r(), e]).sort((a, b) => a[0] - b[0])) { const { c, t, w, s } = e[1]; if (spots.length >= p.brush) break; if (m.camps.some(q => dist(q, c) < q.r * .9 + 240) || m.towers.some(q => dist(q, c) < 380) || m.sym.some(g => spots.some(q => dist(q.c, P(c.x * g[0], c.y * g[1])) < 800)) || Math.abs(along ? c.y : c.x) < h + 150) continue;
      const k = Math.min(230, s * .4), q = v => P(c.x + Math.cos(t) * v, c.y + Math.sin(t) * v); spots.push({ c, a: bool('and', [road(c, t, w + 40)], [road(q(0), t + Math.PI / 2, k * 2)])[0] }); }
    const brush = bool('not', all(spots.map(q => q.a)), walls.concat(plazas, river)).concat(bool('not', m.brush, m.jungle)).filter(a => areaOf([a]) > 16000);
    /* two tracks, one past each side of the middle, with trains that run opposite ways: the same for both teams. dir is along y, or x for a railway along the map */
    return Object.assign({}, m, { walls, brush, river, clearings: bool('or', plazas), rail: rail ? { along, half: h, tracks: [{ at: -h * .58, dir: -1 }, { at: h * .58, dir: 1 }] } : null, stats: { ...m.stats, wall: areaOf(walls) / (areaOf(m.jungle) || 1) } });
  }

  /* ---------- terrain edits, laid over the generated walls, brush and river ----------
     Each edit is stored once, as shares of the jungle's width and height, and repeated through the symmetry:
     { kind: 'add' | 'cut', on, line: [[u, v]...], w }   a pen stroke; on is wall, brush or river, and for cut also all
     { kind: 'shape', from: rings, rings }           a wall that was moved, reshaped or (no rings) deleted
     rings: [{ hole, p: [[u, v]...] }]
     one: 1 leaves out the mirrored copies. free: 1 lets a drawn wall stand in a lane or a clearing. */
  const copies = (m, ps, one) => (one ? [[1, 1]] : m.sym).flatMap(g => ps.map(a => { const c = a.map(v => P(v.x * g[0], v.y * g[1])); return g[0] * g[1] < 0 ? c.reverse() : c; }));
  const real = (m, pts) => pts.map(([u, v]) => P(u * m.reach.x, v * m.reach.y));
  const share = (m, pts) => pts.map(v => [v.x / m.reach.x, v.y / m.reach.y]);
  function solid(m, rings) {
    const out = rings.filter(r => !r.hole).map(r => ccw(real(m, r.p))), holes = rings.filter(r => r.hole).map(r => ccw(real(m, r.p)));
    return out.length ? holes.length ? bool('not', out, holes) : bool('or', out) : [];
  }
  function stroke(m, e) {
    const a = real(m, e.line), n = m.round ? 8 : 3, caps = [];
    if (a.length === 1) caps.push(capsule(a[0], a[0], e.w, n));
    for (let i = 1; i < a.length; i++) caps.push(capsule(a[i - 1], a[i], e.w, n));
    return bool('or', copies(m, caps, e.one).map(ccw));
  }
  /* separate walls, each with its holes: [[outer, hole, hole], ...] */
  function pieces(walls) {
    const outs = walls.filter(a => area2(a) > 0).map(a => [a]);
    for (const h of walls.filter(a => area2(a) < 0)) { const home = outs.filter(o => hit(o[0], h[0])).sort((a, b) => area2(a[0]) - area2(b[0]))[0]; if (home) home.push(h); }
    return outs;
  }
  const hit = (a, q) => { let c = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const u = a[i], v = a[j]; if (u.y > q.y !== v.y > q.y && q.x < (v.x - u.x) * (q.y - u.y) / (v.y - u.y) + u.x) c = !c; } return c; };
  const scrap = (ps, min) => pieces(ps).filter(a => areaOf(a) > min).flat();
  function apply(m, t, e) {
    let { walls, brush, river, free = [] } = t;
    if (e.kind === 'shape') {
      const from = bool('or', copies(m, solid(m, e.from), e.one)), open = free.length ? pieces(free).filter(a => areaOf(bool('and', a, from)) < .5 * areaOf(a)).flat() : free;
      const left = pieces(walls).filter(a => areaOf(bool('and', a, from)) < .5 * areaOf(a)).flat(), rest = scrap(bool('not', left, grow(from, 12)), 25000);
      const now = e.rings.length ? copies(m, solid(m, e.rings), e.one) : [];
      if (e.free) return { walls: rest, brush, river, free: now.length ? bool('or', open, bool('not', bool('and', now, m.ground), m.bases)) : open };
      return { walls: now.length ? bool('or', rest, now) : rest, brush, river, free: open };
    }
    const on = e.on || (e.kind === 'add' ? 'wall' : 'all'), off = (ps, st, min) => ps.length ? scrap(bool('not', ps, st), min) : ps;
    if (e.kind === 'cut') {
      const st = stroke(m, e), hits = k => on === 'all' || on === k;
      return { walls: hits('wall') ? off(walls, st, 9000) : walls, brush: hits('brush') ? off(brush, st, 6000) : brush, river: hits('river') ? off(river, st, 6000) : river, free: hits('wall') ? off(free, st, 9000) : free };
    }
    /* paint: the new terrain replaces whatever was under it. Walls stay in the jungle, brush and water stay out of the bases */
    if (on === 'wall' && e.free) { const st = bool('not', bool('and', stroke(m, e), m.ground), m.bases); return st.length ? { walls, free: free.length ? bool('or', free, st) : st, brush: off(brush, st, 6000), river } : t; }
    const st = on === 'wall' ? bool('and', stroke(m, e), m.jungle) : bool('not', bool('and', stroke(m, e), m.ground), m.bases);
    const lay = (k, ps, min) => on === k ? (ps.length ? bool('or', ps, st) : st) : off(ps, st, min);
    return st.length ? { walls: lay('wall', walls, 9000), brush: lay('brush', brush, 6000), river: lay('river', river, 6000), free: on === 'wall' ? free : off(free, st, 9000) } : t;
  }
  /* returns the fields of m that edits change; keeps finished steps so only the latest edit is worked out again */
  function editMap(m, edits) {
    const steps = m.steps || (m.steps = []); let t = { walls: m.walls, brush: m.brush, river: m.river };
    edits.forEach((e, i) => { const k = JSON.stringify(e); if (!steps[i] || steps[i].k !== k) { steps.length = i; steps[i] = { k, t: apply(m, t, e) }; } t = steps[i].t; });
    steps.length = edits.length;
    if (!edits.length) return { ...t, stats: m.stats, sealed: 0 };
    let walls = scrap(bool('and', bool('not', t.walls, m.clearings), m.jungle), 9000); if (t.free && t.free.length) walls = bool('or', walls.concat(t.free));
    const brush = t.brush.length ? scrap(bool('not', t.brush, walls.concat(m.clearings)), 6000) : [];
    return { walls, brush, river: t.river, stats: { ...m.stats, wall: areaOf(walls) / (areaOf(m.jungle) || 1) }, sealed: sealed(m, walls) };
  }
  /* how many camps a champion can no longer walk to from the blue base */
  function sealed(m, walls) {
    const d = 70, nx = Math.ceil(m.bounds.x / d) + 1, ny = Math.ceil(m.bounds.y / d) + 1, W = 2 * nx + 1, grid = new Uint8Array(W * (2 * ny + 1));
    const fill = (ps, val) => { for (let j = -ny; j <= ny; j++) { const y = j * d + .37, xs = []; for (const a of ps) for (let i = 0, k = a.length - 1; i < a.length; k = i++) { const u = a[i], v = a[k]; if (u.y > y !== v.y > y) xs.push((v.x - u.x) * (y - u.y) / (v.y - u.y) + u.x); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] / d); x * d <= xs[i + 1]; x++) if (x >= -nx && x <= nx) grid[(j + ny) * W + x + nx] = val; } };
    fill(m.ground, 1); fill(grow(walls, 55, true), 0);
    const id = v => (Math.round(v.y / d) + ny) * W + Math.round(v.x / d) + nx, go = [id(m.towers[0] || m.pads[0])], seen = new Uint8Array(grid.length);
    while (go.length) { const c = go.pop(); if (seen[c] || !grid[c]) continue; seen[c] = 1; go.push(c + 1, c - 1, c + W, c - W); }
    return m.camps.filter(c => !seen[id(c)]).length;
  }
  /* the wall under a point, ready to edit. A wall on a center line is handed over as one half, its copies complete it */
  function pickWall(m, walls, q, tol) {
    const w = pieces(walls).find(a => hit(a[0], q) && !a.slice(1).some(h => hit(h, q))); if (!w) return null;
    const size = areaOf(w), self = m.sym.map(g => g[0] * g[1] === 1 && g[0] === 1 ? false : areaOf(bool('and', w, w.map(a => { const c = a.map(v => P(v.x * g[0], v.y * g[1])); return g[0] * g[1] < 0 ? c.reverse() : c; }))) > .9 * size);
    const has = (a, b) => m.sym.some((g, i) => self[i] && g[0] === a && g[1] === b), mx = has(-1, 1), my = has(1, -1), spin = has(-1, -1) && !mx && !my, far = 1e5;
    let part = w;
    const half = (x0, y0, x1, y1) => { part = bool('and', part, [ccw([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)])]); };
    if (mx) q.x < 0 ? half(-far, -far, 0, far) : half(0, -far, far, far);
    if (my || spin) q.y < 0 ? half(-far, -far, far, 0) : half(-far, 0, far, far);
    if (mx || my || spin) part = pieces(part).sort((a, b) => hit(b[0], q) - hit(a[0], q) || areaOf(b) - areaOf(a)).slice(0, spin ? 9 : 1).flat();
    const rings = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) }));
    return { from: rings(w), full: rings(part), rings: rings(part.map(a => thin(a, tol, { mx, my: my || spin }))), mx, my, spin };
  }
  /* walls end where the jungle does: the part of a moved wall that is left, or null when nothing needs trimming */
  function trimWall(m, w, rings, tol) {
    const was = solid(m, rings), part = pieces(bool('and', was, m.jungle)).sort((a, b) => areaOf(b) - areaOf(a))[0];
    if (!part || areaOf(part) > .995 * areaOf(was)) return null;
    const to = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) }));
    return { full: to(part), rings: to(part.map(a => thin(a, tol, { mx: w.mx, my: w.my || w.spin }))) };
  }
  /* fewer corners to drag: drop the ones that barely change the outline, keep those on a center line */
  function thin(a, tol, on) {
    const keep = a.map(v => (on.mx && Math.abs(v.x) < 1) || (on.my && Math.abs(v.y) < 1)), n = a.length;
    let i0 = keep.indexOf(true); if (i0 < 0) i0 = 0;
    let i1 = 0, d1 = -1; a.forEach((v, i) => { const d = dist(v, a[i0]); if (d > d1) { d1 = d; i1 = i; } });
    keep[i0] = keep[i1] = true;
    const walk = (i, j) => { let best = 0, at = -1; const u = a[i % n], v = a[j % n], l = dist(u, v) || 1;
      for (let k = i + 1; k < j; k++) { const q = a[k % n], d = keep[k % n] ? 1e9 : Math.abs((v.x - u.x) * (q.y - u.y) - (v.y - u.y) * (q.x - u.x)) / l; if (d > best) { best = d; at = k; } }
      if (best > tol) { keep[at % n] = true; walk(i, at); walk(at, j); } };
    const b = (i1 - i0 + n) % n; walk(i0, i0 + b); walk(i0 + b, i0 + n);
    const out = a.filter((_, i) => keep[i]); return out.length > 2 ? out : a;
  }
  /* the wall under a point as an edit, for dragging or deleting inside the game. A wall without a twin across the map is handled alone */
  function grabWall(m, walls, q, mirror) {
    const w = pieces(walls).find(a => hit(a[0], q) && !a.slice(1).some(h => hit(h, q))); if (!w) return null; const size = areaOf(w), jail = areaOf(bool('and', w, m.jungle)) < .97 * size;
    const twins = m.sym.every(g => areaOf(bool('and', walls, w.map(a => { const c = a.map(v => P(v.x * g[0], v.y * g[1])); return g[0] * g[1] < 0 ? c.reverse() : c; }))) > .85 * size), to = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) })), one = !mirror || !twins;
    if (one) return { from: to(w), rings: to(w), one: 1, free: jail ? 1 : 0 }; const k = pickWall(m, walls, q, 35); return { from: k.from, rings: k.full, mx: k.mx, my: k.my, spin: k.spin, free: jail ? 1 : 0 };
  }
  /* buildings placed by hand: list of { k, x, y, dx, dy, w, l, h, one, i } in generator units, (dx, dy) the way the front faces.
     Each is repeated through the symmetry unless one, its footprint (w along the front, l deep) joins the walls. mir: a mirrored copy */
  function placeBuildings(m, walls, list) {
    const bld = [], rects = [];
    for (const b of list) for (const g of b.one ? [[1, 1]] : m.sym) { const x = b.x * g[0], y = b.y * g[1], dx = b.dx * g[0], dy = b.dy * g[1], rx = -dy, ry = dx, L = b.l / 2, W = b.w / 2;
      const p = [[L, W], [L, -W], [-L, -W], [-L, W]].map(([a, c]) => P(x + dx * a + rx * c, y + dy * a + ry * c)); if (bld.some(q => q.i === b.i && dist(q, P(x, y)) < 1)) continue; // a copy on top of itself, in the exact middle
      bld.push({ k: b.k, x, y, dx, dy, w: b.w, l: b.l, h: b.h, mir: g[0] * g[1] < 0, g, i: b.i, p }); rects.push(ccw(p)); }
    return { walls: rects.length ? bool('or', walls.concat(rects)) : walls, bld };
  }
  root.grabWall = grabWall; root.makeMap = makeMap; root.editMap = editMap; root.pickWall = pickWall; root.trimWall = trimWall; root.shareOf = share; root.realOf = real; root.placeBuildings = placeBuildings;
  if (typeof module !== 'undefined') { module.exports = makeMap; Object.assign(makeMap, { editMap, pickWall, grabWall, share, real, pieces, placeBuildings }); }
})(typeof window !== 'undefined' ? window : globalThis);
