/* MOBA map generator. Pure: makeMap(params) returns shapes in game units (a champion walks 340 units a second).
   Needs clipper.js. Origin is the middle of the map, blue base on the left. */
(function (root) {
const C = root.ClipperLib || require('./clipper.js');
const SPEED = 340,
  K = 10;

/* ---------- small helpers ---------- */
function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

function rng(str) {
  let a = hash(str);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const P = (x, y) => ({ x, y });

const area2 = p => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
};

const ccw = p => (area2(p) < 0 ? p.slice().reverse() : p);

/* ---------- Clipper wrappers, paths are arrays of {x,y} in units ---------- */
const up = ps => ps.map(p => p.map(v => ({ X: Math.round(v.x * K), Y: Math.round(v.y * K) })));
const down = ps => ps.map(p => p.map(v => P(v.X / K, v.Y / K)));
const OP = { and: C.ClipType.ctIntersection, or: C.ClipType.ctUnion, not: C.ClipType.ctDifference };

function bool(op, a, b) {
  const c = new C.Clipper();
  const out = new C.Paths();
  const nz = C.PolyFillType.pftNonZero;
  if (a.length) c.AddPaths(up(a), C.PolyType.ptSubject, true);
  if (b && b.length) c.AddPaths(up(b), C.PolyType.ptClip, true);
  c.Execute(OP[op], out, nz, nz);
  return down(out);
}

function grow(ps, d, round) {
  const o = new C.ClipperOffset(2, 60);
  const out = new C.Paths();
  o.AddPaths(up(ps), round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
  o.Execute(out, d * K);
  return down(out);
}

const areaOf = ps => Math.abs(ps.reduce((s, p) => s + area2(p), 0));

/* convex polygon clipped by a.x*x + a.y*y <= c; every edge keeps a tag saying what made it */
function cut(poly, ax, ay, c, tag) {
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = ax * a.x + ay * a.y - c;
    const db = ax * b.x + ay * b.y - c;
    if (da <= 0) out.push(a);

    if (da <= 0 !== db <= 0) {
      const t = da / (da - db);
      const q = P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      q.tag = da <= 0 ? tag : a.tag;
      out.push(q);
    }
  }
  return out;
}

function capsule(a, b, w, n) {
  const r = w / 2;
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  const out = [];

  for (let i = 0; i <= n; i++) {
    const g = t - Math.PI / 2 + (Math.PI * i) / n;
    out.push(P(b.x + r * Math.cos(g), b.y + r * Math.sin(g)));
  }

  for (let i = 0; i <= n; i++) {
    const g = t + Math.PI / 2 + (Math.PI * i) / n;
    out.push(P(a.x + r * Math.cos(g), a.y + r * Math.sin(g)));
  }

  return ccw(out);
}

/* the testing arena: one small room, drawn by hand, with something of everything. No towers, camps or jungle */
function arena() {
  const box = (x0, y0, x1, y1) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
  const disc = (x, y, r, n, t = 0) =>
    Array.from({ length: n }, (_, i) =>
      P(x + Math.cos(t + (i / n) * 6.2832) * r, y + Math.sin(t + (i / n) * 6.2832) * r)
    );
  const X = 1900;
  const Y = 1200;
  const c = 450;
  const ground = [
    [P(-X + c, -Y), P(X - c, -Y), P(X, -Y + c), P(X, Y - c), P(X - c, Y), P(-X + c, Y), P(-X, Y - c), P(-X, -Y + c)]
  ];
  const bases = [disc(-1350, 0, 300, 28), disc(1350, 0, 300, 28)];
  const walls = [
    box(420, -240, 540, 240), // right behind the dummy, for pushing it against
    box(-700, 560, 250, 670), // long and thin, for jumping over
    [P(640, 520), P(1180, 520), P(1180, 1000), P(1060, 1000), P(1060, 640), P(640, 640)], // a corner to get stuck in
    disc(-760, -520, 110, 7, .2),
    disc(-420, -760, 140, 8, .5),
    disc(-330, -380, 80, 6), // pillars
    [P(620, -900), P(1120, -980), P(1250, -700), P(980, -520), P(700, -600)]
  ]; // a big rock
  const brush = [capsule(P(-560, 860), P(60, 860), 230, 6), capsule(P(30, -820), P(330, -700), 230, 6)];
  const river = [capsule(P(-1250, -760), P(-980, -900), 330, 8)];
  const pts = ground.flat();
  const lanes = [[P(-1350, 0), P(1350, 0)]];
  return {
    speed: SPEED,
    ground,
    bases,
    jungle: ground,
    river,
    walls: walls.map(ccw),
    brush,
    clearings: [],
    camps: [],
    orbits: [],
    reach: P(X, Y),
    sym: [[1, 1]],
    towers: [],
    lanes,
    notes: [],
    pads: [P(-1350, 0), P(1350, 0)],
    bounds: P(X, Y),
    stats: { length: 8, side: 8, across: 7, small: 0, buff: 0, boss: 0, wall: .1 }
  };
}

/* the bot arena: a tiny room for one against one. Two flat sides and a round end on each. Inside, a long wall, a round post and a bush
   for each side: every piece has a twin turned half way round the middle, so both sides are the same. The straight line between the two starts stays open */
function duel() {
  const X = 400;
  const R = 700;
  const ground = [capsule(P(-X, 0), P(X, 0), R * 2, 12)];
  const both = (x0, y0, x1, y1, w) => [capsule(P(x0, y0), P(x1, y1), w, 8), capsule(P(-x0, -y0), P(-x1, -y1), w, 8)];
  const disc = x => Array.from({ length: 20 }, (_, i) => P(x + Math.cos((i / 20) * 6.2832) * 130, Math.sin((i / 20) * 6.2832) * 130));
  return {
    speed: SPEED,
    ground,
    bases: [disc(-650), disc(650)],
    jungle: ground,
    river: [],
    walls: [...both(-330, -230, -90, -390, 110), ...both(330, -240, 331, -240, 130)].map(ccw),
    brush: both(110, -600, 470, -600, 190),
    clearings: [],
    camps: [],
    orbits: [],
    reach: P(X + R, R),
    sym: [[1, 1]],
    towers: [],
    lanes: [[P(-650, 0), P(650, 0)]],
    notes: [],
    pads: [P(-650, 0), P(650, 0)],
    bounds: P(X + R, R),
    stats: { length: 4, side: 4, across: 4, small: 0, buff: 0, boss: 0, wall: 0 }
  };
}

function makeMap(p) {
  if (p.draw) return drawMap(p);
  if (p.duel) return duel();
  if (p.arena) return arena();
  let m = plan(p);
  if (p.gap > 0) m = widen(m, p.gap, p);
  return p.corners === 'city' ? blocks(m, p) : m;
}

function plan(p) {
  const three = p.lanes === 3;
  const mir = p.symmetry === 'mirror';
  const notes = [];
  const R = name => rng(p.seed + '/' + name);
  const G = mir ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 1], [-1, -1]];
  const img = (g, v) => P(v.x * g[0] || 0, v.y * g[1] || 0);

  /* ---------- outline, bases, lanes ----------
       The body is one quarter (end, shoulder, middle) mirrored four ways. A pointed end with no flat stretch at 100%
       thickness is a true square standing on its corner; turn the view 45 degrees and it is the classic MOBA map. */
  const L = p.length * SPEED;
  const hx = L / 2;
  const B = p.base;
  const lw = p.lane;
  const mid = three ? p.midLane : 0;
  const D = hx - .55 * B;
  const front = { diamond: 1, square: .8, round: 1, octagon: .95 }[p.baseShape] * B;
  const F = D - front;
  const least = lw + mid / 2 + 150;
  const hy = Math.max(least, (p.tall / 100) * (D + B));
  const X = Math.max(D + B * (1 - (1.6 * p.stick) / 100), F + lw / 2 + .25 * B);
  const S = (X * p.flat) / 100;
  const eh = (hy * p.blunt) / 100;
  const yc = Math.max(least, hy * (1 - (p.waist / 100) * Math.min(1, (2 * p.flat) / 100)));
  const uniq = a => a.filter((v, i) => dist(v, a[(i + 1) % a.length]) > 1);
  let body = uniq([
    P(-X, -eh),
    P(-S, -hy),
    P(0, -yc),
    P(S, -hy),
    P(X, -eh),
    P(X, eh),
    P(S, hy),
    P(0, yc),
    P(-S, hy),
    P(-X, eh)
  ]);
  if (p.soft > 0) {
    // every corner becomes a curve that can reach the middle of both edges
    const k = p.soft / 200;
    const n = 10;
    body = uniq(
      body.flatMap((v, i) => {
        const a = body[(i - 1 + body.length) % body.length];
        const b = body[(i + 1) % body.length];
        const q0 = P(v.x + (a.x - v.x) * k, v.y + (a.y - v.y) * k);
        const q1 = P(v.x + (b.x - v.x) * k, v.y + (b.y - v.y) * k);

        return Array.from({ length: n + 1 }, (_, j) => {
          const t = j / n;
          const m = 1 - t;
          return P(m * m * q0.x + 2 * m * t * v.x + t * t * q1.x, m * m * q0.y + 2 * m * t * v.y + t * t * q1.y);
        });
      })
    );
  }
  body = [ccw(body)];
  const ringOf = (n, rr, t0) =>
    Array.from({ length: n }, (_, i) =>
      P(rr * Math.cos(t0 + (i / n) * 6.283185307), rr * Math.sin(t0 + (i / n) * 6.283185307))
    );
  const baseAt = s =>
    ccw(
      (p.baseShape === 'diamond'
        ? ringOf(4, B, 0)
        : p.baseShape === 'square'
          ? ringOf(4, front * Math.SQRT2, Math.PI / 4)
          : p.baseShape === 'octagon'
            ? ringOf(8, front / Math.cos(Math.PI / 8), Math.PI / 8)
            : ringOf(64, front, 0)
      ).map(v => P(v.x + s * D, v.y))
    );
  const bases = [baseAt(-1), baseAt(1)];
  const ground = bool('or', body, bases);

  const has = (ps, x, y) => {
    let c = false;
    for (const a of ps) {
      for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
        const u = a[i];
        const v = a[j];
        if (u.y > y !== v.y > y && x < ((v.x - u.x) * (y - u.y)) / (v.y - u.y) + u.x) c = !c;
      }
    }
    return c;
  };

  const len = a => a.slice(1).reduce((s, v, i) => s + dist(a[i], v), 0);

  const along = (a, f) => {
    let d = f * len(a);
    for (let i = 1; i < a.length; i++) {
      const s = dist(a[i - 1], a[i]);
      if (d <= s || i === a.length - 1) {
        const t = s ? d / s : 0;
        return P(a[i - 1].x + (a[i].x - a[i - 1].x) * t, a[i - 1].y + (a[i].y - a[i - 1].y) * t);
      }
      d -= s;
    }
  };
  /* the outline moved inward by d, from its left end over the top to the center line */
  function rail(d) {
    const a = grow(body, -d).sort((u, v) => Math.abs(area2(v)) - Math.abs(area2(u)))[0];
    const n = a.length;
    const top = v => v.y < -.5;
    const i0 = a.findIndex((v, i) => !top(v) && top(a[(i + 1) % n]));
    const run = [];
    const zero = (u, v) => (Math.abs(u.y) < .6 ? P(u.x, 0) : P(u.x + ((v.x - u.x) * u.y) / (u.y - v.y), 0));
    let i = (i0 + 1) % n;
    run.push(zero(a[i0], a[i]));
    while (top(a[i])) {
      run.push(a[i]);
      i = (i + 1) % n;
    }
    run.push(zero(a[i], a[(i - 1 + n) % n]));
    if (run[0].x > 0) run.reverse();
    const out = [];

    for (let k = 0; k < run.length; k++) {
      if (run[k].x >= -.5) {
        const u = run[k - 1];
        const t = u ? (0 - u.x) / (run[k].x - u.x || 1) : 0;
        out.push(P(0, u ? u.y + (run[k].y - u.y) * t : run[k].y));
        break;
      }
      out.push(run[k]);
    }

    return out;
  }
  const full = rail(lw / 2);
  const total = len(full);
  let g = total * .6;
  while (g > 0 && !has(bases, along(full, g / total).x, along(full, g / total).y)) g -= 15;
  g = Math.max(0, g);
  const gate = along(full, g / total);
  const gd = Math.hypot(gate.x + D, gate.y) || 1;
  const pull = Math.min(.2 * B, gd * .5);
  const inhib = P(gate.x + ((-D - gate.x) / gd) * pull, -Math.max(.2 * B, -(gate.y - (gate.y / gd) * pull)));
  const nexus = P(-hx, 0);
  const midIn = P(-F - .25 * B, 0);

  const after = [];
  {
    let d = 0;
    full.forEach((v, i) => {
      if (i) d += dist(full[i - 1], v);
      if (d > g + 30) after.push(v);
    });
  }

  const side = [inhib, gate, ...after];
  const middle = [midIn, P(0, 0)];
  const flip = v => P(-v.x, v.y);
  const both = a => [...a, ...a.slice(0, -1).reverse().map(flip)];
  const lanes = [both(side), both(side).map(v => P(v.x, -v.y))];
  if (three) lanes.push(both(middle));

  const towers = [];
  const addT = (kind, v) => {
    for (const s of [1, -1]) towers.push({ kind, team: s > 0 ? 'blue' : 'red', x: v.x * s, y: v.y });
  };
  addT('nexus', nexus);
  for (const s of [1, -1]) {
    addT('tower', P(-hx + .22 * B, -.31 * B * s));
    addT('inhib', P(inhib.x, inhib.y * s));

    for (let i = 1; i <= p.towers; i++) {
      const v = along(side, ((p.push / 100) * i) / p.towers);
      addT('tower', P(v.x, v.y * s));
    }
  }
  if (three) {
    if (p.midInhib) addT('inhib', midIn);

    for (let i = 1; i <= p.towers; i++) addT('tower', along(middle, ((p.push / 100) * i) / p.towers));
  }

  /* ---------- jungle areas ---------- */
  const big = ps => ps.filter(a => area2(a) > 60000);
  // everything between the lanes
  const open = big(
    bool(
      'not',
      grow(body, -lw),
      bases.flatMap(b => grow([b], 260, p.corners !== 'city'))
    )
  );
  const Jx = Math.max(1, ...open.flat().map(v => Math.abs(v.x)));
  const Jy = Math.max(1, ...open.flat().map(v => Math.abs(v.y)));
  const box = (x0, y0, x1, y1) => ccw([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)].map(v => ((v.tag = -1), v)));
  const far = hx * 2;
  const frames = three ? [box(-far, -far, far, -mid / 2), box(-far, mid / 2, far, far)] : [box(-far, -far, far, far)];
  frames.forEach(a => a.forEach(v => (v.tag = -1)));
  const jungle = three ? frames.flatMap(a => big(bool('and', open, [a]))) : open;
  const comp = y => (three && y > 0 ? 1 : 0);

  const shrunk = {};
  const inside = (x, y, m) => {
    const k = Math.round(m);
    return has(shrunk[k] || (shrunk[k] = k ? grow(jungle, -k) : jungle), x, y);
  };

  /* ---------- river ---------- */
  const kind = !three || p.river !== 'along' ? p.river : 'none';
  const bend = p.riverBend / 100;
  const rw = p.riverWidth;
  const span = kind === 'along' ? Jx : Jy;
  const sway = t =>
    mir ? 0 : Math.sin((Math.PI * t) / span) * bend * (kind === 'along' ? Math.max(0, Jy * .45 - rw / 2) : Jx * .28);
  const half = t =>
    (rw / 2) *
    (mir ? 1 + bend * .55 * Math.cos((Math.PI * 2 * t) / span) : 1 + .12 * Math.cos((Math.PI * 4 * t) / span));
  let river = [];
  if (kind !== 'none') {
    const n = p.corners === 'round' ? 32 : 10;
    const a = [];
    const b = [];

    for (let i = -n; i <= n; i++) {
      const t = (span * 1.02 * i) / n;
      const m = sway(t);
      const h = half(t);
      a.push(kind === 'along' ? P(t, m - h) : P(m - h, t));
      b.unshift(kind === 'along' ? P(t, m + h) : P(m + h, t));
    }

    river = bool('and', [ccw(a.concat(b))], open);
  }
  const wet = (x, y) =>
    kind === 'none' ? 1e9 : kind === 'along' ? Math.abs(y - sway(x)) - half(x) : Math.abs(x - sway(y)) - half(y);

  /* ---------- camps and rocks: circles that keep their distance, copied through the symmetry ---------- */
  let serial = 0;
  const sites = [];
  const path = p.path;
  const scale = p.clearing / 100;
  const wallT = 110;

  const orbit = v => {
    const out = [];
    for (const g of G) {
      const i = img(g, v);
      if (!out.some(u => dist(u, i) < 1)) out.push(i);
    }
    return out;
  };

  const free = (x, y, r, f) => {
    for (const g of G) {
      const d = Math.hypot(x * g[0] - x, y * g[1] - y);
      if (d > 1 && comp(y * g[1]) === comp(y) && d < 2 * r * f) return false;
    }
    return sites.every(s => comp(s.y) !== comp(y) || Math.hypot(s.x - x, s.y - y) >= (s.R + r) * f);
  };

  const add = (v, props) => {
    const id = serial++;
    const seen = [];
    G.forEach((g, n) => {
      const u = img(g, v);
      if (seen.some(q => dist(q, u) < 1)) return;
      seen.push(u);
      sites.push(Object.assign({ orb: id, g: n }, props, u));
    });
  };

  const lineOf = v =>
    Math.hypot(v.x, v.y) < 1 ? 'c' : mir && Math.abs(v.x) < 1 ? 'x' : mir && Math.abs(v.y) < 1 ? 'y' : '';
  let names = new Set(); // each camp keeps one name, so its walls and doors stay recognizable while it moves

  const nameFor = type => {
    let n = 1;
    while (names.has(type + n)) n++;
    names.add(type + n);
    return type + n;
  };

  const RAD = { boss: 430, buff: 290, small: 230 };
  function place(type, count, pick, test, rnd) {
    const r = RAD[type] * scale;
    const Rr = r + wallT + path / 2;
    let done = 0;
    for (let k = 0; k < count; k++) {
      let best = null;
      for (const f of [1, .92, .85, .78, .72]) {
        for (let i = 0; i < 450; i++) {
          const v = pick(rnd, k);
          if (!inside(v.x, v.y, r + wallT * .6) || !free(v.x, v.y, Rr, f) || !test(v, r)) continue;
          const near = sites.reduce((m, s) => Math.min(m, dist(s, v)), 2500);
          const sc = near + rnd() * 900 - (type === 'boss' ? Math.abs(v.x) * .3 : 0);
          if (!best || sc > best.sc) best = { v, sc };
        }
        if (best) break;
      }
      if (best) {
        add(best.v, { type, r, R: Rr, camp: true, id: nameFor(type), pin: -1 });
        done++;
      }
    }
    return done;
  }
  const dry = (v, r) => wet(v.x, v.y) >= r + wallT * .5;
  const bank = (v, r) => kind === 'none' || (wet(v.x, v.y) >= r * .55 && wet(v.x, v.y) <= r + 420);
  /* camps moved by hand: each goes to the closest spot that works, the one being dragged gives way to the others */
  const pins = (p.pins || []).map((q, n) => ({ ...q, n, size: q.line === 'c' ? 1 : mir && !q.line ? 4 : 2 }));
  function pinned(want) {
    const have = { boss: 0, buff: 0, small: 0 };
    const took = [];

    for (const q of pins.slice().sort((a, b) => b.size - a.size)) {
      const c = q.type === 'boss' ? q.size : q.size / 2;
      if (have[q.type] + c <= want[q.type]) {
        have[q.type] += c;
        took.push(q);
      }
    }

    took.sort((a, b) => (a.n === p.grab) - (b.n === p.grab) || a.n - b.n);
    took.forEach(q => names.add(q.id));
    for (const q of took) {
      const r = RAD[q.type] * scale;
      const fits = (x, y, m, gap) =>
        inside(x, y, r + m) &&
        G.every(g => {
          const d = Math.hypot(x * g[0] - x, y * g[1] - y);
          return d < 1 || d >= 2 * r + gap;
        }) &&
        sites.every(t => Math.hypot(t.x - x, t.y - y) >= t.r + r + gap);

      const x0 = q.line === 'c' || q.line === 'x' ? 0 : q.u * Jx;
      const y0 = q.line === 'c' || q.line === 'y' ? 0 : q.v * Jy;
      let v = null;
      for (const [m, gap] of [
        [wallT * .5, 60],
        [0, 0]
      ]) {
        for (let d = 0; d < 2 * Math.max(Jx, Jy) && !v; d += d < 600 ? 25 : 80) {
          const n = d ? (q.line === 'c' ? 0 : q.line ? 2 : 36) : 1;
          const t0 = q.line === 'x' ? Math.PI / 2 : 0;

          for (let i = 0; i < n; i++) {
            const t = t0 + (i / n) * 2 * Math.PI;
            const x = q.line === 'x' || q.line === 'c' ? 0 : x0 + d * Math.cos(t);
            const y = q.line === 'y' || q.line === 'c' ? 0 : y0 + d * Math.sin(t);
            if (fits(x, y, m, gap)) {
              v = P(x, y);
              break;
            }
          }
        }
        if (v) break;
      }
      if (v) {
        add(v, { type: q.type, r, R: r + wallT + path / 2, camp: true, id: q.id, pin: q.n });
      } else {
        have[q.type] -= q.type === 'boss' ? q.size : q.size / 2;
      }
    }
    return have;
  }
  /* a layout that cannot hold every camp is tried again a few times, and the fullest one wins */
  let fullest = null;
  for (let tryNo = 0; tryNo < 8; tryNo++) {
    sites.length = 0;
    notes.length = 0;
    campsOnce('#' + tryNo);

    const missing = notes.reduce((m, q) => m + q.want - q.got, 0);
    if (!fullest || missing < fullest.missing) {
      fullest = { missing, sites: sites.slice(), notes: notes.slice() };
    }
    if (!missing) break;
  }
  sites.splice(0, sites.length, ...fullest.sites);
  notes.splice(0, notes.length, ...fullest.notes);
  function campsOnce(tag) {
    names = new Set();
    const held = pinned({ boss: p.boss, buff: p.buff, small: p.small });
    const rnd = R('boss' + tag);
    const n = p.boss - held.boss;
    let want = p.boss;
    let pits = held.boss;
    if (n % 2 && !three)
      pits += place(
        'boss',
        1,
        () => P(0, 0),
        () => true,
        rnd
      );
    const rest = n - (n % 2);
    if (rest) {
      const axis = u => P(0, -Jy * u());
      const beside = u => {
        // one pit by the river or near the middle, its twin across the map
        if (kind === 'across') {
          const y = -Jy * u();
          return P(sway(y) + (u() < .5 ? -1 : 1) * (half(y) + RAD.boss * scale * (.6 + u() * .6)), y);
        }
        return P((u() * 2 - 1) * Jx * .3, -Jy * u());
      };
      if (mir && rest === 4) {
        pits +=
          4 *
          place(
            'boss',
            1,
            u => P(-Jx * .62 * u(), -Jy * u()),
            (v, r) => Math.abs(v.x) > r && (kind === 'none' || dry(v, r)),
            rnd
          );
      } else if (mir) {
        pits += 2 * place('boss', 1, axis, (v, r) => (kind === 'along' ? dry(v, r * .7) : true), rnd);
      } else {
        pits += 2 * place('boss', rest / 2, beside, kind === 'along' ? bank : () => true, rnd);
      }
    }
    if (pits < want) notes.push({ what: 'boss pits', got: pits, want });
    const quarter = (u, k) => P((mir || k % 2 === 0 ? -1 : 1) * Jx * u(), -Jy * u());
    /* in mirror mode an odd count puts one camp on a center line: its two copies are one per team */
    const center = u =>
      three || kind === 'along' ? P(0, -Jy * u()) : kind === 'across' || u() < .5 ? P(-Jx * u(), 0) : P(0, -Jy * u());
    const kinds = [
      ['buff', p.buff - held.buff, 'buff camps'],
      ['small', p.small - held.small, 'small camps']
    ];
    const got = {};
    for (const [type, n] of kinds) {
      const rnd = R(type + ' center' + tag);
      const ok = v => Math.hypot(v.x, v.y) > 1;
      got[type] =
        mir && n % 2
          ? place(type, 1, center, ok, rnd) || (three ? 0 : place(type, 1, u => P(-Jx * u(), 0), ok, rnd))
          : 0;
    }
    for (const [type, n, name] of kinds) {
      got[type] += mir
        ? 2 * place(type, Math.floor(n / 2), quarter, dry, R(type + tag))
        : place(type, n, quarter, dry, R(type + tag));
      if (got[type] < n) {
        notes.push({ what: name + ' per team', got: got[type] + held[type], want: n + held[type] });
      }
    }
  }
  /* rocks are scattered as if there were no camps, the ones in a camp's way are dropped, then the gaps are filled.
         That keeps everything far from a moved camp where it was. */
  {
    const rnd = R('rocks');
    const base = p.rock / 2;
    const darts = [];
    const camps = sites.slice();
    for (let i = 0, n = Math.min(5000, 900 + (areaOf(jungle) / (base * base)) * 9); i < n; i++) {
      const r = base * (.75 + .6 * rnd());
      const a = rnd();
      const b = rnd();
      const c = rnd();
      const open = rnd() > p.density / 100;
      let v = mir ? P(-Jx * a, -Jy * b) : P(Jx * (2 * a - 1), -Jy * b);
      if (mir && Math.abs(v.x) < r && c < .6) v.x = 0;
      if (mir && !three && Math.abs(v.y) < r && c > .3) v.y = 0;
      if (!mir && !three && Math.hypot(v.x, v.y) < r) v = P(0, 0);
      if (inside(v.x, v.y, 20)) darts.push({ v, r, open, id: 'r' + i });
    }

    const put = d => {
      if (free(d.v.x, d.v.y, d.r, 1)) {
        add(d.v, { type: 'rock', R: d.r, open: d.open, id: d.id });
        return true;
      }
    };

    sites.length = 0;
    const first = darts.filter(put);

    sites.splice(0, sites.length, ...camps);
    first.forEach(put);
    darts.forEach(put);
  }

  /* ---------- cells around every site, edges between cells are possible paths ---------- */
  const at = (g, s) => sites.findIndex(u => Math.abs(u.x - s.x * g[0]) < 1 && Math.abs(u.y - s.y * g[1]) < 1);
  const maps = G.map(g => sites.map(s => at(g, s)));
  const edges = new Map();
  const key = (i, j) => (i < j ? i + '_' + j : j + '_' + i);
  const visible = e => {
    // the stretch of an edge that is really in the jungle
    const n = Math.max(2, Math.round(dist(e.a, e.b) / 60));
    const pt = k => P(e.a.x + ((e.b.x - e.a.x) * k) / n, e.a.y + ((e.b.y - e.a.y) * k) / n);
    const on = [];

    for (let k = 0; k <= n; k++) {
      const v = pt(k);
      if (inside(v.x, v.y, 0)) on.push(k);
    }

    if (on.length) {
      const u = pt(on[0]);
      const v = pt(on[on.length - 1]);
      e.len = dist(u, v);
      e.m = P((u.x + v.x) / 2, (u.y + v.y) / 2);
    }
  };
  sites.forEach((s, i) => {
    let c = frames[comp(s.y)];

    sites.forEach((t, j) => {
      if (i === j || comp(t.y) !== comp(s.y) || !c.length) return;
      c = cut(
        c,
        2 * (t.x - s.x),
        2 * (t.y - s.y),
        t.x * t.x + t.y * t.y - s.x * s.x - s.y * s.y + s.R * s.R - t.R * t.R,
        j
      );
    });

    s.cell = c;

    c.forEach((a, k) => {
      const b = c[(k + 1) % c.length];
      if (a.tag > i && dist(a, b) > 1) {
        const e = { i, j: a.tag, a, b, len: 0, w: path };
        visible(e);
        edges.set(key(i, a.tag), e);
      }
    });
  });
  const edgeOrbit = e => [...new Set(maps.map(m => key(m[e.i], m[e.j])))].map(k => edges.get(k)).filter(Boolean);

  /* every camp gets one or two ways in */
  const openings = [];
  const seenO = new Set();
  sites.forEach((s, i) => {
    if (!s.camp || seenO.has(s.orb)) return;
    seenO.add(s.orb);
    const rO = R('doors ' + s.id);
    const opts = [];
    for (let k = 0; k < 16; k++) {
      // look around for where a path or a lane is close by
      const ang = (k * Math.PI) / 8;
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      let d = 1e9,
        tag = -1;

      s.cell.forEach((a, n) => {
        const b = s.cell[(n + 1) % s.cell.length];
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const den = ux * ey - uy * ex;
        if (Math.abs(den) < 1e-6) return;
        const t = ((a.x - s.x) * ey - (a.y - s.y) * ex) / den;
        if (t > 0 && t < d) {
          d = t;
          tag = a.tag;
        }
      });

      for (let t = s.r; t < d; t += 40) {
        if (!inside(s.x + ux * t, s.y + uy * t, 0)) {
          d = t + 40;
          tag = -1;
          break;
        }
      }

      const m = P(s.x + ux * d, s.y + uy * d);
      let w = (.2 + rO()) * Math.min(1, (s.r + wallT + path) / d);
      if (tag < 0) w *= s.type === 'small' ? .45 : .2;
      if (s.type === 'boss') {
        w =
          w * .3 + 1 - Math.min(1, (kind === 'none' ? Math.hypot(m.x * .3, m.y) : Math.max(0, wet(m.x, m.y))) / 2500);
      }
      opts.push({ m, w, tag, ang });
    }
    opts.sort((a, b) => b.w - a.w);
    const pick = opts.slice(0, 1);
    const n = s.type === 'boss' ? 1 : s.type === 'buff' ? 2 : rO() < .5 ? 1 : 2;
    if (n > 1 && opts.length > 1) {
      pick.push(opts.slice(1).sort((a, b) => Math.cos(a.ang - pick[0].ang) - Math.cos(b.ang - pick[0].ang))[0]);
    }
    for (const d of pick) {
      const w = path * (s.type === 'boss' ? 1.7 : 1.1);
      for (const g of G) openings.push([img(g, s), img(g, d.m), w]);
      if (d.tag >= 0) {
        const e = edges.get(key(i, d.tag));
        if (e) edgeOrbit(e).forEach(x => (x.keep = true));
      }
    }
  });

  /* join neighbors into bigger walls, but never close a loop, so nowhere gets sealed off */
  {
    const list = [];
    const seen = new Set();

    for (const [k, e] of edges) {
      if (seen.has(k)) continue;
      const orb = edgeOrbit(e);
      orb.forEach(x => seen.add(key(x.i, x.j)));
      const rnd = R('paths ' + [sites[e.i].id, sites[e.j].id].sort().join(' '));
      list.push({ orb, o: rnd(), m: rnd(), w: rnd() });
    }

    list.sort((a, b) => a.o - b.o);
    let par = sites.map((_, i) => i);

    const find = (u, i) => {
      while (u[i] !== i) i = u[i];
      return i;
    };

    for (const { orb, m, w } of list) {
      orb.forEach(e => (e.w = path * (.85 + .5 * w * w)));
      if (m < p.paths / 100 || orb.some(e => e.keep || sites[e.i].open || sites[e.j].open)) continue;
      const t = par.slice();
      let ok = true;

      for (const e of orb) {
        const a = find(t, e.i);
        const b = find(t, e.j);
        if (a === b) {
          ok = false;
          break;
        }
        t[a] = b;
      }

      if (ok) {
        par = t;
        orb.forEach(e => (e.shut = true));
      }
    }
  }

  /* ---------- carve ---------- */
  const round = p.corners === 'round';
  const cap = round ? 8 : 2;
  const carve = [];
  for (const e of edges.values()) if (!e.shut) carve.push(capsule(e.a, e.b, e.w, cap));
  for (const [a, b, w] of openings) carve.push(capsule(a, b, w, cap));
  const clear = [];
  const shape = {};
  sites.forEach(s => {
    if (s.open && s.cell.length > 2) carve.push(ccw(s.cell.map(v => P(v.x, v.y))));
    if (!s.camp) return;
    const n = round ? 32 : 9;
    const f =
      shape[s.orb] ||
      (shape[s.orb] = (rC => Array.from({ length: n }, () => (round ? 1 : .94 + rC() * .2)))(R('clearing ' + s.id)));
    const first = sites.find(u => u.orb === s.orb);
    const sx = first.x * s.x < 0 ? -1 : 1;
    const sy = first.y * s.y < 0 ? -1 : 1;
    clear.push(
      ccw(
        f.map((k, i) =>
          P(s.x + sx * s.r * k * Math.cos((i / n) * 6.2832), s.y + sy * s.r * k * Math.sin((i / n) * 6.2832))
        )
      )
    );
  });
  /* pits that sit on a mirror line get mirrored outlines too */
  const clearAll = bool(
    'or',
    G.flatMap(g => clear.map(c => ccw(c.map(v => img(g, v)))))
  );

  /* noise that respects the symmetry */
  const rN = R('noise');
  const waves = Array.from({ length: 7 }, (_, i) => ({
    k: 6.2832 / (330 + i * 210),
    t: rN() * 6.2832,
    a: rN() * 6.2832,
    b: rN() * 6.2832
  }));

  const raw = (x, y) => {
    let dx = 0,
      dy = 0;
    for (const w of waves) {
      const s = (x * Math.cos(w.t) + y * Math.sin(w.t)) * w.k;
      dx += Math.sin(s + w.a);
      dy += Math.sin(s + w.b);
    }
    return [dx, dy];
  };

  const amp = ((p.rough / 100) * 62) / Math.sqrt((waves.length * G.length) / 2);

  const push = v => {
    let x = 0,
      y = 0;
    for (const g of G) {
      const d = raw(v.x * g[0], v.y * g[1]);
      x += d[0] * g[0];
      y += d[1] * g[1];
    }
    return P(v.x + x * amp, v.y + y * amp);
  };

  const split = (ps, s) =>
    ps.map(a =>
      a.flatMap((v, i) => {
        const b = a[(i + 1) % a.length];
        const n = Math.max(1, Math.round(dist(v, b) / s));
        return Array.from({ length: n }, (_, k) => P(v.x + ((b.x - v.x) * k) / n, v.y + ((b.y - v.y) * k) / n));
      })
    );

  const domain = [
    ccw(
      mir
        ? [P(-hx * 2, -hx * 2), P(0, -hx * 2), P(0, 0), P(-hx * 2, 0)]
        : [P(-hx * 2, -hx * 2), P(hx * 2, -hx * 2), P(hx * 2, 0), P(-hx * 2, 0)]
    )
  ];

  const fold = ps => {
    const a = bool('and', ps, domain);
    return bool(
      'or',
      G.flatMap(g =>
        a.map(c => {
          const m = c.map(v => img(g, v));
          return g[0] * g[1] < 0 ? m.reverse() : m;
        })
      )
    );
  };

  const tidy = (ps, min) =>
    ps
      .filter(a => Math.abs(area2(a)) > min)
      .map(a => C.Clipper.CleanPolygon(up([a])[0], (round ? 4 : 12) * K))
      .filter(a => a.length > 2)
      .map(a => down([a])[0]);

  let walls = bool('not', jungle, carve.concat(clearAll, river));
  if (amp > 0) {
    walls = bool(
      'and',
      bool(
        'or',
        split(walls, round ? 110 : 190).map(a => a.map(push))
      ),
      jungle
    );
  }
  /* rough walls may lean into a path but never pinch it shut */
  const core = w => Math.max(170, w * .72);
  const cores = [];
  for (const e of edges.values()) if (!e.shut) cores.push(capsule(e.a, e.b, core(e.w), cap));
  for (const [a, b, w] of openings) cores.push(capsule(a, b, core(w), cap));
  walls = bool('not', walls, clearAll.concat(cores));

  if (round) {
    walls = grow(grow(walls, -60), 60, true);
    walls = bool('and', walls, jungle);
  } else {
    walls = bool('and', grow(grow(walls, -42), 42), jungle);
  }

  walls = fold(tidy(walls, 45000)).filter(a => Math.abs(area2(a)) > 45000);

  /* ---------- brush ---------- */
  let brush = [];
  if (p.brush > 0) {
    const rnd = R('brush');
    const spots = [];
    const taken = [];
    const inner = [...edges.values()]
      .filter(e => !e.shut && e.len > 230)
      .map(e => [
        e.m,
        Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x),
        Math.min(e.len * .6, 420),
        e.w * 1.6,
        R('brush ' + [sites[e.i].id, sites[e.j].id].sort().join(' '))()
      ])
      .filter(e => e[0].y <= 1 && (!mir || e[0].x <= 1))
      .sort((a, b) => a[4] - b[4]);

    const rim = rail(70);
    const outer = () => {
      const s = !mir && rnd() < .5 ? -1 : 1;
      const f = .12 + rnd() * .86;
      const v = along(rim, f);
      const w = along(rim, Math.min(1, f + .01));
      const z = along(rim, f - .01);
      return [P(v.x * s, v.y), Math.atan2(w.y - z.y, (w.x - z.x) * s), 420, 220];
    };

    const wish = mir ? p.brush : p.brush * 2;
    for (let k = 0; k < wish; k++) {
      for (let i = 0; i < 60; i++) {
        const lane = k % 3 === 2;
        const s = lane ? outer() : inner.shift();
        if (!s) break;
        if (
          (lane && has(bases, s[0].x, s[0].y)) ||
          (lane && bases.some(b => b.some(v => dist(v, s[0]) < 260))) ||
          orbit(s[0]).some(v => taken.some(u => dist(u, v) < 520)) ||
          towers.some(t => dist(t, s[0]) < 330) ||
          sites.some(c => c.camp && dist(c, s[0]) < c.r + 60) ||
          wet(s[0].x, s[0].y) < 20
        ) {
          continue;
        }

        orbit(s[0]).forEach(v => taken.push(v));
        spots.push(s);
        break;
      }
    }
    const d = s => P((Math.cos(s[1]) * s[2]) / 2, (Math.sin(s[1]) * s[2]) / 2);
    const strips = at =>
      bool(
        'or',
        spots
          .filter(s => (s[3] === 220) === at)
          .flatMap(s =>
            G.map(g =>
              capsule(
                img(g, P(s[0].x - d(s).x, s[0].y - d(s).y)),
                img(g, P(s[0].x + d(s).x, s[0].y + d(s).y)),
                s[3],
                cap + 1
              )
            )
          )
      );
    brush = bool('and', strips(false), jungle).concat(bool('not', bool('and', strips(true), ground), open));
    brush = bool('not', bool('or', brush), walls.concat(clearAll, river));
    brush = fold(tidy(grow(grow(brush, -25), 25), 16000));
  }

  const firsts = sites.filter((s, i) => s.camp && sites.findIndex(u => u.orb === s.orb) === i);
  const orbits = firsts.map(s => ({ type: s.type, id: s.id, pin: s.pin, u: s.x / Jx, v: s.y / Jy, line: lineOf(s) }));
  const camps = sites
    .filter(s => s.camp)
    .map(s => ({ type: s.type, x: s.x, y: s.y, r: s.r, orbit: firsts.findIndex(u => u.orb === s.orb), g: G[s.g] }));
  const laneLen = 2 * (dist(nexus, inhib) + len(side));
  const pts = ground.flat();
  return {
    speed: SPEED,
    ground,
    bases,
    jungle,
    river,
    walls,
    brush,
    clearings: clearAll,
    camps,
    orbits,
    reach: { x: Jx, y: Jy },
    sym: G,
    round,
    towers,
    lanes,
    notes,
    bounds: { x: Math.max(...pts.map(v => v.x)), y: Math.max(...pts.map(v => v.y)) },
    stats: {
      length: L / SPEED,
      side: laneLen / SPEED,
      across: (-2 * full[full.length - 1].y) / SPEED,
      small: camps.filter(c => c.type === 'small').length / 2,
      buff: camps.filter(c => c.type === 'buff').length / 2,
      boss: camps.filter(c => c.type === 'boss').length,
      wall: areaOf(walls) / (areaOf(jungle) || 1)
    }
  };
}

/* ---------- extra middle: the map is cut down the line halfway between the bases, the halves slide apart as they are,
     and the new ground between them is filled. A pit and a river on the line stay where they are. ---------- */
function widen(m, g, p) {
  const h = g / 2;
  const far = 1e5;
  const side = x => (x < 0 ? -1 : 1);
  const box = (a, b, c, d) => [P(a, b), P(c, b), P(c, d), P(a, d)];
  const slide = (ps, s) => ps.map(a => a.map(v => P(v.x + s * h, v.y)));

  const open = ps => {
    if (!ps.length) return ps;
    const L = bool('and', ps, [box(-far, -far, 0, far)]);
    const R = bool('and', ps, [box(0, -far, far, far)]);
    const mid = [];
    for (const a of ps) {
      const ys = [];
      a.forEach((u, i) => {
        const v = a[(i + 1) % a.length];
        if (u.x > .05 !== v.x > .05) ys.push(u.y + ((v.y - u.y) * (.05 - u.x)) / (v.x - u.x));
      });
      ys.sort((x, y) => x - y);

      for (let i = 0; i + 1 < ys.length; i += 2) mid.push(box(-h - 1, ys[i], h + 1, ys[i + 1]));
    }
    return bool('or', slide(L, -1).concat(slide(R, 1), mid.map(ccw)));
  };

  const middle = a => a.reduce((s, v) => P(s.x + v.x / a.length, s.y + v.y / a.length), P(0, 0));
  const still = m.camps.filter(c => Math.abs(c.x) < 1);
  const far0 = v => (Math.abs(v.x) < 1 ? v : Object.assign({}, v, { x: v.x + side(v.x) * h }));

  const part = ps =>
    pieces(ps).flatMap(w => {
      const c = middle(w[0]);
      const span = Math.min(...w[0].map(v => v.x)) < -1 && Math.max(...w[0].map(v => v.x)) > 1;
      if (still.some(k => dist(k, c) < k.r + 150)) return w;
      return span ? open(w) : slide(w, side(c.x));
    });

  const across = p.river === 'across';
  const jungle = open(m.jungle);
  const river = across ? m.river : open(m.river);
  const clearings = m.clearings.map(a => {
    const c = middle(a);
    return Math.abs(c.x) < 5 ? a : slide([a], side(c.x))[0];
  });
  const brush = part(m.brush);
  let walls = part(m.walls);
  /* new rocks where the ground is new: what is left once every wall, clearing and the river has a path around it,
     broken up where it gets long */
  const r0 = rng(p.seed + '/middle');
  const path = p.path;
  const all = ps => m.sym.flatMap(g => ps.map(a => ccw(a.map(v => P(v.x * g[0], v.y * g[1])))));
  const keep = p.density / 100;
  if (keep > 0) {
    const taken = bool(
      'or',
      grow(walls, path).concat(grow(clearings, path * .7), river.length ? grow(river, 60) : [])
    );
    let free = bool('and', bool('not', jungle, taken), [box(-h - 500, -far, h + 500, far)]);

    for (let n = 0; n < 3; n++) {
      const cuts = [];
      for (const w of pieces(free)) {
        const a = w[0];
        const c = middle(a);
        let u = a[0];
        let v = a[0];
        for (const q of a) {
          for (const t of a) {
            if (dist(q, t) > dist(u, v)) {
              u = q;
              v = t;
            }
          }
        }
        const l = dist(u, v);
        if (l < p.rock * 1.35) continue;
        const t = Math.atan2(v.y - u.y, v.x - u.x) + Math.PI / 2 + (r0() - .5) * .7;
        const k = (r0() - .5) * .25;
        const o = P(c.x + (v.x - u.x) * k, c.y + (v.y - u.y) * k);
        cuts.push(
          capsule(
            P(o.x + Math.cos(t) * 1500, o.y + Math.sin(t) * 1500),
            P(o.x - Math.cos(t) * 1500, o.y - Math.sin(t) * 1500),
            path * .85,
            2
          )
        );
      }
      if (!cuts.length) break;
      free = bool('not', free, pieces(free).length ? all(cuts) : []);
    }

    free = bool('and', grow(grow(free, -75), 75), jungle);
    const rough = [];
    for (const w of pieces(free)) {
      if (areaOf(w) < 55000) continue;
      const c = middle(w[0]);
      if (c.x < 0 || (c.x === 0 && c.y < 0)) {
        if (r0() > keep + .25) continue;
        rough.push(
          w[0].flatMap((v, n) => {
            const z = w[0][(n + 1) % w[0].length];
            const l = dist(v, z);
            const out = [v];
            if (l > 420) {
              const f = .35 + r0() * .3;
              const q = P(v.x + (z.x - v.x) * f, v.y + (z.y - v.y) * f);
              const d = dist(q, c) || 1;
              const e = 25 + r0() * 45;
              out.push(P(q.x - ((q.x - c.x) / d) * e, q.y - ((q.y - c.y) / d) * e));
            }
            return out;
          })
        );
      }
    }

    walls = walls.concat(bool('or', all(rough)));
  }

  const ground = open(m.ground);
  const pts = ground.flat();
  const lanes = m.lanes.map(l =>
    l.flatMap((v, i) => {
      const u = l[i - 1];
      const out = [];
      if (u && u.x < -1 && v.x > 1) {
        const t = -u.x / (v.x - u.x);
        const y = u.y + (v.y - u.y) * t;
        out.push(P(-h, y), P(h, y));
      }
      if (Math.abs(v.x) < 1) {
        out.push(P(-h, v.y), P(0, v.y), P(h, v.y));
        if (u && u.x > 1) out.reverse();
      } else {
        out.push(far0(v));
      }
      return out;
    })
  );

  const made = Object.assign({}, m, {
    ground,
    bases: m.bases.map(a => slide([a], side(middle(a).x))[0]),
    jungle,
    river,
    walls,
    brush: brush.length && river.length && across ? bool('not', brush, river) : brush,
    clearings,
    camps: m.camps.map(far0),
    towers: m.towers.map(far0),
    lanes,
    reach: P(m.reach.x + h, m.reach.y),
    gap: g,
    pinReach: m.reach,
    bounds: { x: Math.max(...pts.map(v => v.x)), y: Math.max(...pts.map(v => v.y)) },
    stats: {
      ...m.stats,
      length: m.stats.length + g / m.speed,
      side: m.stats.side + g / m.speed,
      wall: areaOf(walls) / (areaOf(jungle) || 1)
    }
  });
  // a camp that got walled in gets a way out to both sides
  if (still.length) {
    for (const reach of [200, 500, 900, 1400, 2000]) {
      if (sealed(made, made.walls) <= sealed(m, m.walls)) break;
      made.walls = scrap(
        bool(
          'not',
          walls,
          still.flatMap(k => [-1, 1].map(s => ccw(capsule(P(0, k.y), P(s * (h + reach), k.y), path * 1.1, 3))))
        ),
        25000
      );
    }
  }
  return made;
}

/* ---------- city blocks: corners 'city' keeps the outline, lanes, towers and camps, and lays the jungle out again as blocks between alleys.
     One side is cut in two by an alley, then each part again, until the blocks are small enough; the other side is its copy. An alley always runs
     through the middle of a camp first, so every camp has a way in from two sides. Camps become square. A river becomes a straight railway.
     path = alley width, rock = block size, paths = how often a big block is cut, rough = how crooked the alleys are, density = how few blocks are left empty,
     free = how far an alley may turn from square (0 makes rectangles, 100 lets it run up to 80 degrees off, so blocks come out as any shape) */
function blocks(m, p) {
  const r = rng(p.seed + '/city');
  const far = 1e5;
  const mir = p.symmetry === 'mirror';
  const along = p.river === 'along';
  const rail = p.river !== 'none';
  const h = (rail ? p.riverWidth : p.path) / 2;
  const box = (a, b, c, d) => [P(a, b), P(c, b), P(c, d), P(a, d)];
  const part = along ? box(-far, -far, mir ? 0 : far, -h) : box(-far, -far, -h, mir ? 0 : far);
  const square = (c, k) => box(c.x - k, c.y - k, c.x + k, c.y + k);
  const plazas = m.camps.map(c => square(c, c.r * .88));

  const road = (o, t, w) => {
    const x = Math.cos(t);
    const y = Math.sin(t);
    const L = 3e4;
    return ccw([
      P(o.x + x * L - (y * w) / 2, o.y + y * L + (x * w) / 2),
      P(o.x - x * L - (y * w) / 2, o.y - y * L + (x * w) / 2),
      P(o.x - x * L + (y * w) / 2, o.y - y * L - (x * w) / 2),
      P(o.x + x * L + (y * w) / 2, o.y + y * L - (x * w) / 2)
    ]);
  };

  const out = [];
  const alleys = [];
  const crook = (p.rough / 100) * .5;
  const go = (a, n) => {
    const xs = a.map(v => v.x);
    const ys = a.map(v => v.y);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const w = x1 - x0;
    const l = y1 - y0;
    const wide = w >= l;
    const c = m.camps.filter(c => hit(a, c)).sort((u, v) => v.r - u.r)[0];
    const most = Math.max(w, l);
    if (!c && (n > 9 || most < p.rock * (.85 + r() * .3) || (r() > p.paths / 100 && most < p.rock * 2))) {
      if (r() < .6 + (p.density / 100) * .4) out.push(a);
      return;
    }
    const at = .5 + (r() - .5) * .26;
    const o = c
      ? P(c.x + (r() - .5) * c.r * .7, c.y + (r() - .5) * c.r * .7)
      : P(wide ? x0 + w * at : (x0 + x1) / 2, wide ? (y0 + y1) / 2 : y0 + l * at);
    const t = (wide ? Math.PI / 2 : 0) + (r() - .5) * (crook + ((p.free || 0) / 100) * 2.8);
    const size = p.path * (.9 + .35 * r());
    const strip = road(o, t, size);
    for (const q of bool('and', [a], [strip])) {
      const f = q.map(v => v.x * Math.cos(t) + v.y * Math.sin(t));
      const s = Math.max(...f) - Math.min(...f);
      if (s > 500) {
        alleys.push({
          c: P(q.reduce((z, v) => z + v.x, 0) / q.length, q.reduce((z, v) => z + v.y, 0) / q.length),
          t,
          w: size,
          s
        });
      }
    }
    for (const q of bool('not', [a], [strip])) if (areaOf([q]) > 9000) go(q, n + 1);
  };
  for (const a of pieces(bool('and', m.jungle, [part]))) go(a[0], 0);
  const all = ps =>
    bool(
      'or',
      m.sym.flatMap(g => ps.map(a => ccw(a.map(v => P(v.x * g[0], v.y * g[1])))))
    );
  const tidy = ps => grow(grow(ps, -60), 60).filter(a => areaOf([a]) > 45000);
  let walls = tidy(bool('and', bool('not', all(out), plazas), m.jungle));
  for (const c of m.camps) {
    if (sealed({ ...m, camps: [c] }, walls)) {
      walls = tidy(bool('not', walls, all([capsule(c, along ? P(c.x, 0) : P(0, c.y), p.path, 1)])));
    }
  }
  const river = rail ? bool('and', m.jungle, [along ? box(-far, -h, far, h) : box(-h, -far, h, far)]) : [];
  const spots = [];
  for (const e of alleys.map(e => [r(), e]).sort((a, b) => a[0] - b[0])) {
    const { c, t, w, s } = e[1];
    if (spots.length >= p.brush) break;
    if (
      m.camps.some(q => dist(q, c) < q.r * .9 + 240) ||
      m.towers.some(q => dist(q, c) < 380) ||
      m.sym.some(g => spots.some(q => dist(q.c, P(c.x * g[0], c.y * g[1])) < 800)) ||
      Math.abs(along ? c.y : c.x) < h + 150
    ) {
      continue;
    }

    const k = Math.min(230, s * .4);
    const q = v => P(c.x + Math.cos(t) * v, c.y + Math.sin(t) * v);
    spots.push({ c, a: bool('and', [road(c, t, w + 40)], [road(q(0), t + Math.PI / 2, k * 2)])[0] });
  }
  const brush = bool('not', all(spots.map(q => q.a)), walls.concat(plazas, river))
    .concat(bool('not', m.brush, m.jungle))
    .filter(a => areaOf([a]) > 16000);
  /* two tracks, one past each side of the middle, with trains that run opposite ways: the same for both teams. dir is
     along y, or x for a railway along the map */
  return Object.assign({}, m, {
    walls,
    brush,
    river,
    clearings: bool('or', plazas),
    rail: rail
      ? {
          along,
          half: h,
          tracks: [
            { at: -h * .58, dir: -1 },
            { at: h * .58, dir: 1 }
          ]
        }
      : null,
    stats: { ...m.stats, wall: areaOf(walls) / (areaOf(m.jungle) || 1) }
  });
}

/* ---------- terrain edits, laid over the generated walls, brush and river ----------
     Each edit is stored once, as shares of the jungle's width and height, and repeated through the symmetry:
     { kind: 'add' | 'cut', on, line: [[u, v]...], w }   a pen stroke; on is wall, brush or river, and for cut also all
     { kind: 'shape', from: rings, rings }           a wall that was moved, reshaped or (no rings) deleted
     rings: [{ hole, p: [[u, v]...] }]
     one: 1 leaves out the mirrored copies. free: 1 lets a drawn wall stand in a lane or a clearing. */
const copies = (m, ps, one) =>
  (one ? [[1, 1]] : m.sym).flatMap(g =>
    ps.map(a => {
      const c = a.map(v => P(v.x * g[0], v.y * g[1]));
      return g[0] * g[1] < 0 ? c.reverse() : c;
    })
  );

const real = (m, pts) => pts.map(([u, v]) => P(u * m.reach.x, v * m.reach.y));
const share = (m, pts) => pts.map(v => [v.x / m.reach.x, v.y / m.reach.y]);

function solid(m, rings) {
  const out = rings.filter(r => !r.hole).map(r => ccw(real(m, r.p)));
  const holes = rings.filter(r => r.hole).map(r => ccw(real(m, r.p)));
  return out.length ? (holes.length ? bool('not', out, holes) : bool('or', out)) : [];
}

function stroke(m, e) {
  const a = real(m, e.line);
  const n = m.round ? 8 : 3;
  const caps = [];
  if (a.length === 1) caps.push(capsule(a[0], a[0], e.w, n));

  for (let i = 1; i < a.length; i++) caps.push(capsule(a[i - 1], a[i], e.w, n));

  return bool('or', copies(m, caps, e.one).map(ccw));
}

/* separate walls, each with its holes: [[outer, hole, hole], ...] */
function pieces(walls) {
  const outs = walls.filter(a => area2(a) > 0).map(a => [a]);
  for (const h of walls.filter(a => area2(a) < 0)) {
    const home = outs.filter(o => hit(o[0], h[0])).sort((a, b) => area2(a[0]) - area2(b[0]))[0];
    if (home) home.push(h);
  }
  return outs;
}

const hit = (a, q) => {
  let c = false;
  for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
    const u = a[i];
    const v = a[j];
    if (u.y > q.y !== v.y > q.y && q.x < ((v.x - u.x) * (q.y - u.y)) / (v.y - u.y) + u.x) c = !c;
  }
  return c;
};

const scrap = (ps, min) =>
  pieces(ps)
    .filter(a => areaOf(a) > min)
    .flat();

function apply(m, t, e) {
  let { walls, brush, river, free = [] } = t;
  if (e.kind === 'shape') {
    const from = bool('or', copies(m, solid(m, e.from), e.one));
    const open = free.length
      ? pieces(free)
          .filter(a => areaOf(bool('and', a, from)) < .5 * areaOf(a))
          .flat()
      : free;
    const left = pieces(walls)
      .filter(a => areaOf(bool('and', a, from)) < .5 * areaOf(a))
      .flat();
    const rest = scrap(bool('not', left, grow(from, 12)), 25000);
    const now = e.rings.length ? copies(m, solid(m, e.rings), e.one) : [];
    if (e.free) {
      return {
        walls: rest,
        brush,
        river,
        free: now.length ? bool('or', open, bool('not', bool('and', now, m.ground), m.bases)) : open
      };
    }
    return { walls: now.length ? bool('or', rest, now) : rest, brush, river, free: open };
  }
  const on = e.on || (e.kind === 'add' ? 'wall' : 'all');
  const off = (ps, st, min) => (ps.length ? scrap(bool('not', ps, st), min) : ps);
  if (e.kind === 'cut') {
    const st = stroke(m, e);
    const hits = k => on === 'all' || on === k;
    return {
      walls: hits('wall') ? off(walls, st, 9000) : walls,
      brush: hits('brush') ? off(brush, st, 6000) : brush,
      river: hits('river') ? off(river, st, 6000) : river,
      free: hits('wall') ? off(free, st, 9000) : free
    };
  }
  /* paint: the new terrain replaces whatever was under it. Walls stay in the jungle, brush and water stay out of the bases */
  if (on === 'wall' && e.free) {
    const st = bool('not', bool('and', stroke(m, e), m.ground), m.bases);
    return st.length ? { walls, free: free.length ? bool('or', free, st) : st, brush: off(brush, st, 6000), river } : t;
  }
  const st =
    on === 'wall' ? bool('and', stroke(m, e), m.jungle) : bool('not', bool('and', stroke(m, e), m.ground), m.bases);
  const lay = (k, ps, min) => (on === k ? (ps.length ? bool('or', ps, st) : st) : off(ps, st, min));
  return st.length
    ? {
        walls: lay('wall', walls, 9000),
        brush: lay('brush', brush, 6000),
        river: lay('river', river, 6000),
        free: on === 'wall' ? free : off(free, st, 9000)
      }
    : t;
}

/* returns the fields of m that edits change; keeps finished steps so only the latest edit is worked out again */
function editMap(m, edits) {
  const steps = m.steps || (m.steps = []);
  let t = { walls: m.walls, brush: m.brush, river: m.river };

  edits.forEach((e, i) => {
    const k = JSON.stringify(e);
    if (!steps[i] || steps[i].k !== k) {
      steps.length = i;
      steps[i] = { k, t: apply(m, t, e) };
    }
    t = steps[i].t;
  });

  steps.length = edits.length;
  if (!edits.length) return { ...t, stats: m.stats, sealed: 0 };
  let walls = scrap(bool('and', bool('not', t.walls, m.clearings), m.jungle), 9000);
  if (t.free && t.free.length) walls = bool('or', walls.concat(t.free));
  const brush = t.brush.length ? scrap(bool('not', t.brush, walls.concat(m.clearings)), 6000) : [];
  return {
    walls,
    brush,
    river: t.river,
    stats: { ...m.stats, wall: areaOf(walls) / (areaOf(m.jungle) || 1) },
    sealed: sealed(m, walls)
  };
}

/* how many camps a champion can no longer walk to from the blue base */
function sealed(m, walls) {
  const d = 70;
  const nx = Math.ceil(m.bounds.x / d) + 1;
  const ny = Math.ceil(m.bounds.y / d) + 1;
  const W = 2 * nx + 1;
  const grid = new Uint8Array(W * (2 * ny + 1));
  const fill = (ps, val) => {
    for (let j = -ny; j <= ny; j++) {
      const y = j * d + .37;
      const xs = [];
      for (const a of ps) {
        for (let i = 0, k = a.length - 1; i < a.length; k = i++) {
          const u = a[i];
          const v = a[k];
          if (u.y > y !== v.y > y) xs.push(((v.x - u.x) * (y - u.y)) / (v.y - u.y) + u.x);
        }
      }

      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i] / d); x * d <= xs[i + 1]; x++) {
          if (x >= -nx && x <= nx) grid[(j + ny) * W + x + nx] = val;
        }
      }
    }
  };
  fill(m.ground, 1);
  fill(grow(walls, 55, true), 0);
  const id = v => (Math.round(v.y / d) + ny) * W + Math.round(v.x / d) + nx;
  const go = [id(m.towers[0] || m.pads[0])];
  const seen = new Uint8Array(grid.length);

  while (go.length) {
    const c = go.pop();
    if (seen[c] || !grid[c]) continue;
    seen[c] = 1;
    go.push(c + 1, c - 1, c + W, c - W);
  }

  return m.camps.filter(c => !seen[id(c)]).length;
}

/* the wall under a point, ready to edit. A wall on a center line is handed over as one half, its copies complete it */
function pickWall(m, walls, q, tol) {
  const w = pieces(walls).find(a => hit(a[0], q) && !a.slice(1).some(h => hit(h, q)));
  if (!w) return null;

  const size = areaOf(w);
  const self = m.sym.map(g =>
    g[0] * g[1] === 1 && g[0] === 1
      ? false
      : areaOf(
          bool(
            'and',
            w,
            w.map(a => {
              const c = a.map(v => P(v.x * g[0], v.y * g[1]));
              return g[0] * g[1] < 0 ? c.reverse() : c;
            })
          )
        ) >
        .9 * size
  );

  const has = (a, b) => m.sym.some((g, i) => self[i] && g[0] === a && g[1] === b);
  const mx = has(-1, 1);
  const my = has(1, -1);
  const spin = has(-1, -1) && !mx && !my;
  const far = 1e5;
  let part = w;
  const half = (x0, y0, x1, y1) => {
    part = bool('and', part, [ccw([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)])]);
  };
  if (mx) {
    if (q.x < 0) {
      half(-far, -far, 0, far);
    } else {
      half(0, -far, far, far);
    }
  }
  if (my || spin) {
    if (q.y < 0) {
      half(-far, -far, far, 0);
    } else {
      half(-far, 0, far, far);
    }
  }
  if (mx || my || spin) {
    part = pieces(part)
      .sort((a, b) => hit(b[0], q) - hit(a[0], q) || areaOf(b) - areaOf(a))
      .slice(0, spin ? 9 : 1)
      .flat();
  }
  const rings = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) }));
  return {
    from: rings(w),
    full: rings(part),
    rings: rings(part.map(a => thin(a, tol, { mx, my: my || spin }))),
    mx,
    my,
    spin
  };
}

/* walls end where the jungle does: the part of a moved wall that is left, or null when nothing needs trimming */
function trimWall(m, w, rings, tol) {
  const was = solid(m, rings);
  const part = pieces(bool('and', was, m.jungle)).sort((a, b) => areaOf(b) - areaOf(a))[0];
  if (!part || areaOf(part) > .995 * areaOf(was)) return null;
  const to = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) }));
  return { full: to(part), rings: to(part.map(a => thin(a, tol, { mx: w.mx, my: w.my || w.spin }))) };
}

/* fewer corners to drag: drop the ones that barely change the outline, keep those on a center line */
function thin(a, tol, on) {
  const keep = a.map(v => (on.mx && Math.abs(v.x) < 1) || (on.my && Math.abs(v.y) < 1));
  const n = a.length;
  let i0 = keep.indexOf(true);
  if (i0 < 0) i0 = 0;

  let i1 = 0,
    d1 = -1;
  a.forEach((v, i) => {
    const d = dist(v, a[i0]);
    if (d > d1) {
      d1 = d;
      i1 = i;
    }
  });

  keep[i0] = keep[i1] = true;
  const walk = (i, j) => {
    let best = 0,
      at = -1;
    const u = a[i % n];
    const v = a[j % n];
    const l = dist(u, v) || 1;

    for (let k = i + 1; k < j; k++) {
      const q = a[k % n];
      const d = keep[k % n] ? 1e9 : Math.abs((v.x - u.x) * (q.y - u.y) - (v.y - u.y) * (q.x - u.x)) / l;
      if (d > best) {
        best = d;
        at = k;
      }
    }

    if (best > tol) {
      keep[at % n] = true;
      walk(i, at);
      walk(at, j);
    }
  };

  const b = (i1 - i0 + n) % n;
  walk(i0, i0 + b);
  walk(i0 + b, i0 + n);

  const out = a.filter((_, i) => keep[i]);
  return out.length > 2 ? out : a;
}

/* the wall under a point as an edit, for dragging or deleting inside the game. A wall without a twin across the map is
   handled alone */
function grabWall(m, walls, q, mirror) {
  const w = pieces(walls).find(a => hit(a[0], q) && !a.slice(1).some(h => hit(h, q)));
  if (!w) return null;
  const size = areaOf(w);
  const jail = areaOf(bool('and', w, m.jungle)) < .97 * size;

  const twins = m.sym.every(
    g =>
      areaOf(
        bool(
          'and',
          walls,
          w.map(a => {
            const c = a.map(v => P(v.x * g[0], v.y * g[1]));
            return g[0] * g[1] < 0 ? c.reverse() : c;
          })
        )
      ) >
      .85 * size
  );
  const to = ps => ps.map(a => ({ hole: area2(a) < 0, p: share(m, a) }));
  const one = !mirror || !twins;

  if (one) return { from: to(w), rings: to(w), one: 1, free: jail ? 1 : 0 };
  const k = pickWall(m, walls, q, 35);
  return { from: k.from, rings: k.full, mx: k.mx, my: k.my, spin: k.spin, free: jail ? 1 : 0 };
}

/* buildings placed by hand: list of { k, x, y, dx, dy, w, l, h, one, i } in generator units, (dx, dy) the way the front faces.
     Each is repeated through the symmetry unless one, its footprint (w along the front, l deep) joins the walls. mir: a mirrored copy */
function placeBuildings(m, walls, list) {
  const bld = [];
  const rects = [];
  for (const b of list) {
    for (const g of b.one ? [[1, 1]] : m.sym) {
      const x = b.x * g[0];
      const y = b.y * g[1];
      const dx = b.dx * g[0];
      const dy = b.dy * g[1];
      const rx = -dy;
      const ry = dx;
      const L = b.l / 2;
      const W = b.w / 2;
      // a copy on top of itself, in the exact middle
      const p = [[L, W], [L, -W], [-L, -W], [-L, W]].map(([a, c]) => P(x + dx * a + rx * c, y + dy * a + ry * c));
      if (bld.some(q => q.i === b.i && dist(q, P(x, y)) < 1)) continue;
      bld.push({ k: b.k, x, y, dx, dy, w: b.w, l: b.l, h: b.h, mir: g[0] * g[1] < 0, g, i: b.i, p });
      rects.push(ccw(p));
    }
  }
  return { walls: rects.length ? bool('or', walls.concat(rects)) : walls, bld };
}

/* ---------- drawn maps: a doc with draw: 1 holds shapes drawn by hand in the editor (/editor). See drawMap.
     Every shape: { id, k, pts: [[x, y, ix, iy, ox, oy]...], closed, w, one, team, type, r }, the handles relative to their anchor.
     drawPath and drawCopies are shared with the editor, so its preview and the game always agree. ---------- */
const DRAW_SYM = s =>
  s === 'rotate' ? [[1, 1], [-1, -1]] : s === 'sides' ? [[1, 1], [-1, 1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const DOT = { nexus: 1, tower: 1, inhib: 1, camp: 1, vent: 1 };
const PAINT = { path: 1, plaza: 1, river: 1, brush: 1, block: 1 };
const SHUT = { ground: 1, base: 1, plaza: 1, block: 1, zone: 1 };
const CAMP_R = { boss: 430, buff: 290, small: 230 };

/* a shape's anchors as points, curves cut into pieces of about 40 units */
function drawPath(s) {
  const a = (s && Array.isArray(s.pts) ? s.pts : []).filter(
    q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])
  );
  if (!a.length) return [];
  if (DOT[s.k] || a.length === 1) return [P(a[0][0], a[0][1])];
  const n = a.length;
  const closed = (s.closed || SHUT[s.k]) && n > 1;
  const out = [P(a[0][0], a[0][1])];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const u = a[i];
    const v = a[(i + 1) % n];
    const ox = +u[4] || 0;
    const oy = +u[5] || 0;
    const ix = +v[2] || 0;
    const iy = +v[3] || 0;
    const p0 = P(u[0], u[1]);
    const p3 = P(v[0], v[1]);
    if (!ox && !oy && !ix && !iy) {
      out.push(p3);
      continue;
    }
    const p1 = P(p0.x + ox, p0.y + oy);
    const p2 = P(p3.x + ix, p3.y + iy);
    const k = Math.max(2, Math.min(120, Math.ceil((dist(p0, p1) + dist(p1, p2) + dist(p2, p3)) / 40)));

    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const m = 1 - t;
      const A = m * m * m;
      const B = 3 * m * m * t;
      const Cc = 3 * m * t * t;
      const D = t * t * t;
      out.push(P(A * p0.x + B * p1.x + Cc * p2.x + D * p3.x, A * p0.y + B * p1.y + Cc * p2.y + D * p3.y));
    }
  }
  const res = out.filter((v, i) => !i || dist(v, out[i - 1]) > .5);
  if (closed && res.length > 1 && dist(res[0], res[res.length - 1]) < .5) res.pop();
  return res;
}

/* the shape and its copies through the map's symmetry (only itself with one: 1). Each copy carries g, the factors that made it */
function drawCopies(doc, s) {
  const base = drawPath(s);
  if (!base.length) return [];
  const out = [];
  const near = (a, b) =>
    a.length === b.length &&
    (a.every((v, i) => dist(v, b[i]) < 1) || a.every((v, i) => dist(v, b[b.length - 1 - i]) < 1));
  for (const g of s.one ? [[1, 1]] : DRAW_SYM(doc && doc.symmetry)) {
    const c = base.map(v => P(v.x * g[0] || 0, v.y * g[1] || 0));
    if (out.some(o => near(o, c))) continue;
    c.g = g;
    out.push(c);
  }
  return out;
}

/* a stroke of width w along a line */
function line(ps, w) {
  const o = new C.ClipperOffset(2, 60);
  const out = new C.Paths();
  o.AddPaths(up(ps), C.JoinType.jtRound, C.EndType.etOpenRound);
  o.Execute(out, (w / 2) * K);
  return down(out);
}

/* a lane with mid is that much wider in the middle of the map: all of it up to 1000 from the middle line, none from 2000 on */
const wideAt = (x, w, mid) => {
  const t = Math.max(0, Math.min(1, (2000 - Math.abs(x)) / 1000));
  return w + mid * t * t * (3 - 2 * t);
};

/* the outline of a lane whose width changes, wide has one number for each point */
function belly(ps, wide) {
  const sides = [[], []];
  ps.forEach((v, i) => {
    const a = ps[Math.max(0, i - 1)];
    const b = ps[Math.min(ps.length - 1, i + 1)];
    const d = dist(a, b) || 1;
    const nx = (-(b.y - a.y) / d) * (wide[i] / 2);
    const ny = ((b.x - a.x) / d) * (wide[i] / 2);
    sides[0].push(P(v.x + nx, v.y + ny));
    sides[1].push(P(v.x - nx, v.y - ny));
  });
  return bool('or', [ccw(sides[0].concat(sides[1].reverse()))]);
}

const len = a => a.slice(1).reduce((s, v, i) => s + dist(a[i], v), 0);

const meanY = a => {
  let s = 0,
    l = 0;
  for (let i = 1; i < a.length; i++) {
    const d = dist(a[i - 1], a[i]);
    s += ((a[i - 1].y + a[i].y) / 2) * d;
    l += d;
  }
  return l ? s / l : a[0].y;
};

const toLine = (v, a) => {
  let m = 1e9;
  for (let i = 1; i < a.length; i++) {
    const u = a[i - 1];
    const b = a[i];
    const dx = b.x - u.x;
    const dy = b.y - u.y;
    const t = Math.max(0, Math.min(1, ((v.x - u.x) * dx + (v.y - u.y) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(u.x + dx * t - v.x, u.y + dy * t - v.y));
  }
  return m;
};

/* the structures: copies on the other side of the middle line change team, a structure without a team takes the side it
   stands on */
function drawTowers(doc, shapes, say) {
  const towers = [];
  const name = { nexus: 'nexus', tower: 'tower', inhib: 'inhibitor tower' };
  for (const k of ['nexus', 'inhib', 'tower']) {
    for (const s of shapes.filter(q => q.k === k)) {
      for (const a of drawCopies(doc, s)) {
        const v = a[0];
        const g = a.g;
        let team = s.team === 'blue' || s.team === 'red' ? s.team : null;
        if (team && g[0] < 0) team = team === 'blue' ? 'red' : 'blue';

        if (!team) {
          if (Math.abs(v.x) < 1) {
            say(`A ${name[k]} stands on the middle line, so it belongs to no team. Give it a team or move it.`);
            continue;
          }
          team = v.x < 0 ? 'blue' : 'red';
        }

        towers.push({ kind: k, team, x: v.x, y: v.y });
      }
    }
  }
  return towers;
}

/* the lanes, blue end first: [top, bottom, middle]. A half lane that ends at the middle line is joined to the copy that
   meets it there */
function drawLanes(doc, ctx = {}) {
  const shapes = ((doc && doc.shapes) || []).filter(s => s && s.k === 'lane');
  const say = ctx.say || (() => {});
  const mir = (doc && doc.symmetry) !== 'rotate';
  const nb = ctx.blue || P(-1, 0);
  const nr = ctx.red || P(1, 0);
  const tol = 260;
  const whole = [];
  const halves = [];
  for (const s of shapes) {
    const w = s.w || 0;
    for (const a of drawCopies(doc, s)) {
      if (a.length < 2) continue;
      const e0 = Math.abs(a[0].x) < tol;
      const e1 = Math.abs(a[a.length - 1].x) < tol;
      // ends at the middle: cut it there, or carry it on to it
      if (e0 !== e1) {
        let p = e1 ? a.slice() : a.slice().reverse();
        const sx = Math.sign(p[0].x) || -1;

        const k = p.findIndex(v => v.x * sx <= 0);
        if (k > 0) {
          const u = p[k - 1];
          const v = p[k];
          const t = u.x / (u.x - v.x);
          p = p.slice(0, k).concat(P(0, u.y + (v.y - u.y) * t));
        } else if (k < 0) {
          p.push(P(0, p[p.length - 1].y));
        }

        halves.push({ p, w, s, side: sx });
      } else {
        // a lane drawn whole: its copy across the middle is the same lane
        if (mir && a.g[0] < 0 && !s.one) continue;
        whole.push({ p: a.slice(), w, s });
      }
    }
  }
  const lanes = whole.slice();
  const used = new Set();
  halves.forEach((h, i) => {
    if (used.has(i)) return;
    used.add(i);
    const end = h.p[h.p.length - 1];
    let best = -1;
    let bd = Math.max(700, h.w || doc.lane || 750);

    halves.forEach((q, j) => {
      if (used.has(j) || q.side === h.side) return;
      const d = dist(end, q.p[q.p.length - 1]);
      if (d < bd) {
        bd = d;
        best = j;
      }
    });

    if (best < 0) {
      say('A lane stops at the middle line and nothing meets it there. Draw its other half.');
      lanes.push(h);
      return;
    }

    used.add(best);
    const q = halves[best].p.slice().reverse();
    lanes.push({ p: h.p.concat(dist(q[0], end) < 1 ? q.slice(1) : q), w: h.w || halves[best].w, s: h.s });
  });
  const kept = []; // the same lane twice is one lane

  for (const l of lanes) {
    const w = l.w || doc.lane || 750;
    if (
      kept.some(k => {
        const pts = l.p.filter((_, i) => i % 3 === 0);
        return pts.reduce((m, v) => m + toLine(v, k.p), 0) / pts.length < w * .5;
      })
    ) {
      continue;
    }
    kept.push(l);
  }

  for (const l of kept) {
    if (dist(l.p[0], nb) + dist(l.p[l.p.length - 1], nr) > dist(l.p[0], nr) + dist(l.p[l.p.length - 1], nb)) {
      l.p.reverse();
    }
  }
  kept.sort((a, b) => meanY(a.p) - meanY(b.p));
  let out = kept;

  if (kept.length > 3) {
    say(`There are ${kept.length} lanes. Only the top, bottom and middle ones are used.`);
    const top = kept[0];
    const bot = kept[kept.length - 1];
    const mid = kept.slice(1, -1).sort((a, b) => Math.abs(meanY(a.p)) - Math.abs(meanY(b.p)))[0];
    out = [top, mid, bot];
  }

  if (out.length === 3) out = [out[0], out[2], out[1]];
  return out.map((l, i) => ({
    pts: l.p,
    wide: l.s && l.s.mid ? l.p.map(v => wideAt(v.x, l.w, l.s.mid)) : null,
    w: l.w || (i === 2 ? doc.midLane || doc.lane || 650 : doc.lane || 750),
    id: l.s && l.s.id
  }));
}

/* the raw map from a drawn doc. Inside the ground everything is buildings unless a shape opens it, shapes apply in list order,
     then lanes, bases and camp clearings are always opened. notes: { say } sentences for whatever is missing or broken */
function drawMap(doc) {
  const G = DRAW_SYM(doc.symmetry);
  const notes = [];
  const said = new Set();
  const say = s => {
    if (!said.has(s)) {
      said.add(s);
      notes.push({ say: s });
    }
  };

  const shapes = (Array.isArray(doc.shapes) ? doc.shapes : []).filter(s => s && typeof s.k === 'string');
  const of = k => shapes.filter(s => s.k === k);
  const wide = s => s.w || (s.k === 'brush' ? 300 : s.k === 'river' ? 500 : 300);

  const area = s => {
    const out = [];
    for (const a of drawCopies(doc, s)) {
      if ((s.closed || SHUT[s.k]) && a.length > 2) {
        out.push(...bool('or', [ccw(a)]));
      } else {
        out.push(...line([a], wide(s)));
      }
    }
    return out.length > 1 ? bool('or', out) : out;
  };

  const union = list => {
    const a = list.flat();
    return a.length ? bool('or', a) : [];
  };
  const inPoly = (ps, v) => {
    let c = false;
    for (const a of ps) if (hit(a, v)) c = !c;
    return c;
  };

  const mid = a => a.reduce((s, v) => P(s.x + v.x / a.length, s.y + v.y / a.length), P(0, 0));

  let ground = union(of('ground').map(area));
  const bases = union(of('base').map(area));
  if (!of('ground').length) say('There is no ground. Draw the outline of the map.');
  /* structures, then a nexus for any team that has none, so the map still plays */
  let towers = drawTowers(doc, shapes, say);
  for (const team of ['blue', 'red']) {
    const mine = towers.filter(t => t.team === team && t.kind === 'nexus');
    const Team = team === 'blue' ? 'Blue' : 'Red';
    const s = team === 'blue' ? -1 : 1;
    if (mine.length > 1) {
      say(`${Team} has ${mine.length} nexuses. Only the first one counts.`);
      towers = towers.filter(t => !(t.team === team && t.kind === 'nexus') || t === mine[0]);
    }
    if (!mine.length) {
      // in its base, else where its lanes start, else far out on its side
      const b = pieces(bases)
        .map(w => mid(w[0]))
        .filter(v => v.x * s > 0)
        .sort((u, v) => v.x * s - u.x * s)[0];
      const ends = drawLanes(doc).map(l => (team === 'blue' ? l.pts[0] : l.pts[l.pts.length - 1]));
      const far = shapes.flatMap(q => drawPath(q)).reduce((m, v) => Math.max(m, Math.abs(v.x)), 1500) * .8;

      const e = ends.length && mid(ends);
      const v = b || (e ? P(e.x + s * 400, e.y) : P(s * far, 0));
      say(`${Team} has no nexus. One stands in for it until you draw one.`);
      towers.push({ kind: 'nexus', team, x: v.x, y: v.y });
    }
  }
  const nx = t => towers.find(q => q.kind === 'nexus' && q.team === t);
  const nb = nx('blue');
  const nr = nx('red');
  /* lanes */
  let lanes = drawLanes(doc, { blue: nb, red: nr, say });
  if (!lanes.length) {
    say('There are no lanes. A straight one runs between the nexuses until you draw some.');
    lanes = [{ pts: [P(nb.x, nb.y), P(nr.x, nr.y)], w: doc.lane || 750 }];
  }
  const laneArea = union(lanes.map(l => line([l.pts], l.w).concat(l.wide ? belly(l.pts, l.wide) : [])));
  /* camps, each copy knows its original (orbit) and the factors that made it (g) */
  const camps = [];
  const firsts = [];
  for (const s of of('camp')) {
    const type = CAMP_R[s.type] ? s.type : 'small';
    const r = Number.isFinite(s.r) && s.r > 0 ? s.r : CAMP_R[type];
    const cs = drawCopies(doc, s);
    if (!cs.length) continue;
    firsts.push({ type, id: s.id, v: cs[0][0], line: Math.abs(cs[0][0].x) < 1 && Math.abs(cs[0][0].y) < 1 ? 'c' : '' });
    for (const a of cs) {
      camps.push({
        type,
        x: a[0].x,
        y: a[0].y,
        r,
        orbit: firsts.length - 1,
        g: a.g,
        ...(type === 'boss' && s.who ? { who: s.who } : {})
      });
    }
  }
  /* steam vents: at is when each blows, as a share of the time between two blasts. Copies blow together, the vents of a
     map take turns */
  const vents = of('vent').flatMap((s, i, l) =>
    drawCopies(doc, s).map(a => ({
      x: a[0].x,
      y: a[0].y,
      r: Number.isFinite(s.r) && s.r > 0 ? s.r : 200,
      at: i / l.length
    }))
  );
  /* gates: only the team whose half it stands in walks through, see n.gate in engine.js */
  const gates = of('gate').flatMap(s =>
    drawCopies(doc, s)
      .filter(a => a.length > 1)
      .map(a => ({ a: a[0], b: a[a.length - 1], w: s.w || 120, team: a[0].x + a[a.length - 1].x < 0 ? 0 : 1 }))
  );
  const ring = (c, r) =>
    ccw(
      Array.from({ length: 36 }, (_, i) =>
        P(c.x + r * Math.cos((i / 36) * 6.2832), c.y + r * Math.sin((i / 36) * 6.2832))
      )
    );
  // a nexus always has room around it
  const clearings = camps.length
    ? bool(
        'or',
        camps.map(c => ring(c, c.r))
      )
    : [];
  const yards = bool(
    'or',
    [nb, nr].map(v => ring(v, 450))
  );
  /* the ground: the outline, and the bases, lanes and clearings always stand on it */
  if (!ground.length) {
    const pts = shapes.flatMap(q => drawPath(q)).concat(towers);
    const x = pts.reduce((m, v) => Math.max(m, Math.abs(v.x)), 2000) + 800;
    const y = pts.reduce((m, v) => Math.max(m, Math.abs(v.y)), 1500) + 800;
    ground = [ccw([P(-x, -y), P(x, -y), P(x, y), P(-x, y)])];
  }
  ground = bool('or', ground, bases.concat(laneArea, clearings, yards));
  /* buildings everywhere, then the shapes in list order: a spot is open when the last shape over it opens it. Worked out per copy of each shape,
       against only the later shapes whose box touches it, so a busy drawing stays quick */
  const simple = ps => ps.map(a => down([C.Clipper.CleanPolygon(up([a])[0], 2.5 * K)])[0]).filter(a => a.length > 2);
  const pieceOf = (s, a) => simple((s.closed || SHUT[s.k]) && a.length > 2 ? bool('or', [ccw(a)]) : line([a], wide(s)));

  const items = [];
  shapes.forEach((s, n) => {
    if (!(s.k in PAINT)) return;
    for (const a of drawCopies(doc, s)) {
      const A = pieceOf(s, a);
      if (!A.length) continue;
      const v = A.flat();
      items.push({
        n,
        k: s.k,
        A,
        x0: Math.min(...v.map(q => q.x)),
        x1: Math.max(...v.map(q => q.x)),
        y0: Math.min(...v.map(q => q.y)),
        y1: Math.max(...v.map(q => q.y))
      });
    }
  });

  const touch = (a, b) => a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
  const later = (it, f) => items.filter(q => q.n > it.n && f(q.k) && touch(q, it)).flatMap(q => q.A);

  const t0 = Date.now();
  const minus = (it, f) => {
    if (Date.now() - t0 > 8000) {
      throw new Error('This drawing takes too long to build. Use fewer or simpler shapes.');
    }
    const c = later(it, f);
    return c.length ? bool('not', it.A, c) : it.A;
  };

  const opens = items.filter(q => q.k !== 'block').flatMap(q => q.A);
  let walls = bool(
    'and',
    (opens.length ? bool('not', ground, opens) : ground).concat(
      items.filter(q => q.k === 'block').flatMap(q => minus(q, k => k !== 'block'))
    ),
    ground
  );
  let brush = items.filter(q => q.k === 'brush').flatMap(q => minus(q, k => k === 'block'));
  let river = items.filter(q => q.k === 'river').flatMap(q => minus(q, k => k === 'block'));
  brush = brush.length ? bool('or', brush) : [];
  river = river.length ? bool('or', river) : [];
  /* fewer corners: curves were cut finer than anyone can see, and the live tools carry wall outlines around */
  const keep = laneArea.concat(bases, yards, clearings);
  ground = simple(ground);
  walls = simple(scrap(bool('and', grow(grow(bool('not', walls, keep), -25), 25), ground), 12000));
  brush = brush.length ? simple(scrap(bool('not', bool('and', brush, ground), walls), 6000)) : [];
  river = river.length ? simple(scrap(bool('not', bool('and', river, ground), walls), 6000)) : [];
  const jungle = simple(scrap(bool('not', ground, laneArea.concat(bases, yards)), 20000));
  /* towers: blue first, nexus first, then along their lanes */
  const along = v => {
    let best = { d: 1e9, lane: 0, out: 0 };
    lanes.forEach((l, li) => {
      let run = 0;
      for (let i = 1; i < l.pts.length; i++) {
        const a = l.pts[i - 1];
        const b = l.pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const L = Math.hypot(dx, dy) || 1;
        const t = Math.max(0, Math.min(1, ((v.x - a.x) * dx + (v.y - a.y) * dy) / (L * L)));
        const d = Math.hypot(a.x + dx * t - v.x, a.y + dy * t - v.y);
        if (d < best.d - 1) best = { d, lane: li, out: run + t * L };
        run += L;
      }
    });
    return best;
  };

  const rank = { nexus: 0, inhib: 1, tower: 2 };
  towers = towers
    .map(t => ({ t, o: along(t) }))
    .sort(
      (a, b) =>
        (a.t.team === 'red') - (b.t.team === 'red') ||
        rank[a.t.kind] - rank[b.t.kind] ||
        a.o.lane - b.o.lane ||
        (a.t.team === 'red' ? b.o.out - a.o.out : a.o.out - b.o.out)
    )
    .map(q => q.t);
  /* what is wrong, in plain words */
  const bounds = ground
    .flat()
    .reduce((o, v) => ({ x: Math.max(o.x, Math.abs(v.x)), y: Math.max(o.y, Math.abs(v.y)) }), { x: 1, y: 1 });
  const m = {
    speed: SPEED,
    draw: 1,
    ground,
    bases: pieces(bases).map(w => w[0]),
    jungle,
    river,
    walls,
    brush,
    clearings,
    camps,
    vents,
    gates,
    zones: of('zone').flatMap(s => drawCopies(doc, s).map(a => ({ type: s.type, pts: ccw(a) }))), // only for the look, see coast.js
    towers,
    notes,
    lanes: lanes.map(l => l.pts),
    laneW: lanes.map(l => l.w),
    wide: lanes.map(l => l.wide),
    sym: G,
    round: true,
    reach: P(5000, 5000),
    bounds
  };
  m.orbits = firsts.map(f => ({
    type: f.type,
    id: f.id,
    pin: -1,
    u: f.v.x / m.reach.x,
    v: f.v.y / m.reach.y,
    line: f.line
  }));
  const names = ['top', 'bottom', 'middle'];
  const Name = s => s[0].toUpperCase() + s.slice(1);
  const home = (v, team) => inPoly(bases, v) || dist(v, nx(team)) < 900;
  lanes.forEach((l, i) => {
    const a = l.pts[0];
    const b = l.pts[l.pts.length - 1];
    const n = lanes.length > 1 ? `The ${names[i]} lane` : 'The lane';

    if (!home(a, 'blue') && !home(b, 'red')) {
      say(`${n} reaches neither base.`);
    } else if (!home(a, 'blue')) {
      say(`${n} does not reach the blue base.`);
    } else if (!home(b, 'red')) {
      say(`${n} does not reach the red base.`);
    }
  });
  if (!of('base').length) say('There are no bases. Draw one for each team.');
  const reach = walk(m, walls);
  const lost = camps.filter(c => !reach(c));
  m.sealed = lost.length;
  for (const c of lost) {
    say(
      `${Name(c.type === 'boss' ? 'boss pit' : c.type + ' camp')} at ${Math.round(c.x)}, ${Math.round(c.y)} is walled in. Open a street to it.`
    );
  }
  if (!reach(nr)) say('The bases are not joined. Open a way from one to the other.');
  const count = t => camps.filter(c => c.type === t).length;
  m.stats = {
    length: dist(nb, nr) / SPEED,
    side: len(lanes[0].pts) / SPEED,
    across: lanes.length > 1 ? Math.abs(meanY(lanes[1].pts) - meanY(lanes[0].pts)) / SPEED : 0,
    small: count('small') / 2,
    buff: count('buff') / 2,
    boss: count('boss'),
    wall: areaOf(walls) / (areaOf(jungle) || 1)
  };
  return m;
}

/* ---------- random walls in a drawn map: uneven lots with streets between them, in every plaza with fill: 1. The ones it made carry auto: 1 and are
     replaced each time. Everything else (locked, drawn or moved by hand, camps, towers, lanes, streets) stays, and the new walls keep clear of it.
     fill = { seed, size, street, full, rough, gaps: spots of deleted walls that stay empty }. Same settings, same walls. Returns { fill, shapes } ---------- */
const FILL = { seed: 1, size: 770, street: 190, full: 100, rough: 100, gaps: [] };

function scatter(doc, more) {
  const F = Object.assign({}, FILL, doc.fill, more);
  const G = DRAW_SYM(doc.symmetry);
  const kept = doc.shapes.filter(s => !(s.k === 'block' && s.auto));
  const rot = doc.symmetry === 'rotate';
  const four = G.length === 4;
  const far = 3e4;
  const poly = s => drawCopies(doc, s).map(ccw);
  const union = a => (a.length ? bool('or', a) : []);
  const area = union(kept.filter(s => s.k === 'plaza' && s.fill).flatMap(poly));
  const done = shapes => ({ fill: F, shapes });
  if (!area.length) return done(kept);
  // one side is made, its copies are the rest. 6 past the middle, so the halves melt together
  const part = [[P(-far, -far), P(6, -far), P(6, four ? 6 : far), P(-far, four ? 6 : far)]];
  const round = (v, r) =>
    ccw(
      Array.from({ length: 24 }, (_, i) =>
        P(v.x + r * Math.cos((i * Math.PI) / 12), v.y + r * Math.sin((i * Math.PI) / 12))
      )
    );
  const off = [];
  for (const s of kept) {
    for (const a of drawCopies(doc, s)) {
      if (!a.length) continue;
      const open = ['lane', 'path', 'river', 'brush'].includes(s.k);
      if (DOT[s.k]) {
        off.push(
          round(
            a[0],
            s.k === 'camp'
              ? (s.r || CAMP_R[s.type] || 230) + 70
              : s.k === 'vent'
                ? (s.r || 200) + 40
                : s.k === 'nexus'
                  ? 500
                  : 230
          )
        );
      } else if (s.k === 'block') {
        off.push(...grow([ccw(a)], Math.min(F.street, 250)));
      } else if (s.k === 'base') {
        off.push(...grow([ccw(a)], 200));
      } else if (open) {
        off.push(
          ...(s.closed && a.length > 2
            ? grow([ccw(a)], 15)
            : line([a], (s.w || (s.k === 'lane' ? doc.lane || 750 : s.k === 'river' ? 500 : 300)) + 30))
        );
      }
    }
  }

  let room = bool('and', area, part);
  if (off.length) room = bool('not', room, union(off));
  if (!room.length) return done(kept);

  const v = area.flat();
  const x0 = Math.min(...v.map(q => q.x));
  const y0 = Math.min(...v.map(q => q.y));
  const x1 = rot ? Math.max(...v.map(q => q.x)) : 0;
  const y1 = four ? 0 : Math.max(...v.map(q => q.y));
  const r = rng('walls/' + F.seed);
  const z = F.size;
  /* one spot for each lot. Spots close to a mirror line sit on it, so a lot can reach across the middle */
  let spots = [];
  const snap = p => {
    if (!rot && p.x > -.3 * z) p.x = 0;
    if (four && p.y > -.3 * z) p.y = 0;
    return p;
  };
  const all = () => {
    const o = [];
    for (const p of spots) {
      for (const g of G) {
        const q = P(p.x * g[0] || 0, p.y * g[1] || 0);
        if (!o.some(k => dist(k, q) < 1)) o.push(q);
      }
    }
    return o;
  };

  for (let t = 0; t < 2500 && spots.length < 400; t++) {
    const p = snap(P(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)));
    const m = z * (.9 + r() * .2);
    if (rot && Math.hypot(p.x, p.y) < m * .5) continue;
    if (spots.every(q => G.every(g => Math.hypot(q.x * g[0] - p.x, q.y * g[1] - p.y) > m))) {
      spots.push(p);
    }
  }

  const cell = (p, pts, gap) => {
    let q = [
      P(p.x - z * 1.2, p.y - z * 1.2),
      P(p.x + z * 1.2, p.y - z * 1.2),
      P(p.x + z * 1.2, p.y + z * 1.2),
      P(p.x - z * 1.2, p.y + z * 1.2)
    ];
    for (const o of pts) {
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const l = Math.hypot(dx, dy);
      if (l < 1 || l > z * 3.4) continue;
      q = cut(q, dx / l, dy / l, (dx * (o.x + p.x) + dy * (o.y + p.y)) / 2 / l - gap);
      if (q.length < 3) return [];
    }
    return q;
  };

  const mean = q => {
    let x = 0,
      y = 0,
      A = 0;
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length];
      const c = a.x * b.y - b.x * a.y;
      A += c;
      x += (a.x + b.x) * c;
      y += (a.y + b.y) * c;
    });
    return A ? P(x / A / 3, y / A / 3) : q[0];
  };

  // evened out: calmer, more alike lots
  for (let n = Math.round((100 - F.rough) / 14); n > 0; n--) {
    const pts = all();
    spots = spots.map(p => {
      const q = cell(p, pts, 0);
      if (q.length < 3) return p;
      const c = mean(q);
      if (!rot && p.x === 0) c.x = 0;
      if (four && p.y === 0) c.y = 0;
      return c;
    });
  }

  const ids = new Set(kept.map(s => s.id));
  const out = [];
  const r1 = q => Math.round(q * 10) / 10;
  const small = Math.min(50000, z * z * .085);
  let n = 0;
  const pts = all();
  const gaps = Array.isArray(F.gaps) ? F.gaps : [];
  // left empty: an open square
  for (const p of pts) {
    if (p.x > z * 1.3 || (four && p.y > z * 1.3)) continue;
    const twin = G.map(g => P(p.x * g[0], p.y * g[1])).sort((a, b) => a.x - b.x || a.y - b.y)[0];
    if (rng(F.seed + '/' + Math.round(twin.x) + '/' + Math.round(twin.y))() * 100 >= F.full) continue;

    const q = cell(p, pts, F.street / 2);
    if (q.length < 3) continue;
    let c = bool('and', [ccw(q)], room);
    c = grow(grow(c, -85), 85);
    if (!c.length) continue;
    c = bool('and', grow(grow(c, 70), -70), room);

    for (const w of c) {
      const b = down([C.Clipper.CleanPolygon(up([w])[0], 30 * K)])[0];
      if (!b || b.length < 3 || area2(b) < small) continue;
      const m = b.reduce((a, k) => P(a.x + k.x / b.length, a.y + k.y / b.length), P(0, 0));
      if (gaps.some(g => Math.hypot(g[0] - m.x, g[1] - m.y) < 160)) continue;

      let id;
      do id = 'w' + ++n;
      while (ids.has(id));
      out.push({
        id,
        k: 'block',
        closed: 1,
        auto: 1,
        pts: b.map(k => [r1(k.x > -12 && !rot ? 6 : k.x), r1(four && k.y > -12 ? 6 : k.y), 0, 0, 0, 0])
      });
    }
  }
  // right over the plazas, so whatever is drawn later stays on top
  const at = kept.reduce((m, s, i) => (s.k === 'plaza' || s.k === 'ground' ? i + 1 : m), 0);
  return done([...kept.slice(0, at), ...out.slice(0, Math.max(0, 600 - kept.length)), ...kept.slice(at)]);
}

/* which spots a champion can walk to from the blue nexus: returns a test for a point */
function walk(m, walls) {
  const d = 70;
  const nx = Math.ceil(m.bounds.x / d) + 1;
  const ny = Math.ceil(m.bounds.y / d) + 1;
  const W = 2 * nx + 1;
  const grid = new Uint8Array(W * (2 * ny + 1));
  const fill = (ps, val) => {
    for (let j = -ny; j <= ny; j++) {
      const y = j * d + .37;
      const xs = [];
      for (const a of ps) {
        for (let i = 0, k = a.length - 1; i < a.length; k = i++) {
          const u = a[i];
          const v = a[k];
          if (u.y > y !== v.y > y) xs.push(((v.x - u.x) * (y - u.y)) / (v.y - u.y) + u.x);
        }
      }

      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i] / d); x * d <= xs[i + 1]; x++) {
          if (x >= -nx && x <= nx) grid[(j + ny) * W + x + nx] = val;
        }
      }
    }
  };
  fill(m.ground, 1);
  if (walls.length) fill(grow(walls, 55, true), 0);
  const id = v => (Math.round(v.y / d) + ny) * W + Math.round(v.x / d) + nx;
  const seen = new Uint8Array(grid.length);
  const start = m.towers.find(t => t.team === 'blue' && t.kind === 'nexus') || m.towers[0];
  const go = [];

  // the nexus itself may sit on a wall
  for (let r = 0; r < 5 && !go.length; r++) {
    for (let a = -r; a <= r; a++) {
      for (let b = -r; b <= r; b++) {
        const c = id(P(start.x + a * d, start.y + b * d));
        if (grid[c]) go.push(c);
      }
    }
  }

  while (go.length) {
    const c = go.pop();
    if (seen[c] || !grid[c]) continue;
    seen[c] = 1;
    go.push(c + 1, c - 1, c + W, c - W);
  }

  return v => {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) if (seen[id(P(v.x + a * d, v.y + b * d))]) return true;
    }
    return false;
  };
}

root.drawPath = drawPath;
root.drawCopies = drawCopies;
root.drawMap = drawMap;
root.drawLanes = drawLanes;
root.scatter = scatter;
root.FILL = FILL;

root.grabWall = grabWall;
root.makeMap = makeMap;
root.editMap = editMap;
root.pickWall = pickWall;
root.trimWall = trimWall;
root.shareOf = share;
root.realOf = real;
root.placeBuildings = placeBuildings;

if (typeof module !== 'undefined') {
  module.exports = makeMap;
  Object.assign(makeMap, { editMap, pickWall, grabWall, share, real, pieces, placeBuildings, drawMap, drawPath, drawCopies, drawLanes, scatter, FILL });
}
})(typeof window !== 'undefined' ? window : globalThis);
