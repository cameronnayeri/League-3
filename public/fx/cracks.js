'use strict';
/* The street breaking under a heavy blow, made in code. It is built the way Cameron's reference drawing is:
     1. guide lines   rays from where the blow lands, tied together by rough rings, like a web. With no rays all round it is a thin cone running forward, with no rays to the front (front 0) a full circle that stops at size
     2. main shape    the lines swell into jagged black cracks: thick where they meet, thin between, with forks, spurs and loose splinters
     3. color         the middle glows and cools from the tips inward, and bright arcs whirl round it
   In the game that is also the order you see it in. web() makes the shape once per blow, the shader does all the moving, and all the cracks of one kind of blow are one draw call and all their flames another.
   Nothing in here knows who hit the street. Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).cracks = env => {
const { R, hex } = env, THREE = R.three, TAU = Math.PI * 2;
const MOST = 10;                                     // blows at once, the oldest goes first
const POOL = 0, LIP = 1, CRACK = 2, HALO = 3, ARC = 4, SHINE = 5, SLAB = 6, SWIPE = 7, SWIPEGLOW = 8;   // what a corner belongs to, see the shader
/* settings only a full circle has, and what they are for a look that does not say. torn breaks up the edge of the crater: 0 is a round hole, toward 1 it is a star that runs out into the cracks */
const CIRCLE = { crater: .36, torn: 0, rim: .97, cSlab: '#8f8998' }, of = (look, k) => look[k] ?? CIRCLE[k];
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- the shape. A corner is 13 numbers: place (3), way out to the edge (2), [distance from the blow, kind, side -1 to 1, seed], [blow x, y, when, web size] ---------- */
const SIZE = 13;
const list = o => { const out = [], back = [o.x, o.y, o.born, o.size];
  const corner = (p, ox, oy, along, kind, side, seed) => out.push(p[0], p[1], p[2] || 0, ox, oy, along, kind, side, seed, ...back);
  const strip = (row, kind) => {                      // row: [[place, left x, y, right x, y, along], ...]
    for (let i = 0; i + 1 < row.length; i++) {
      const [p, lx, ly, rx, ry, a, s = 0] = row[i], [q, mx, my, sx, sy, b, t = 0] = row[i + 1];
      corner(p, lx, ly, a, kind, -1, s); corner(p, rx, ry, a, kind, 1, s); corner(q, sx, sy, b, kind, 1, t);
      corner(p, lx, ly, a, kind, -1, s); corner(q, sx, sy, b, kind, 1, t); corner(q, mx, my, b, kind, -1, t);
    } };
  return { out, corner, strip }; };
function web(o) {
  const { out, corner, strip } = list(o), face = Math.atan2(o.dy, o.dx), S = o.look;
  /* a jagged crack along pts ([x, y, distance from the blow]). wide(u) is how thick it is from one end (0) to the other (1) */
  const cracks = [];
  const crack = (pts, wide, rough = 1) => {
    const line = []; let total = 0; const long = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); total += l; return l; });
    let done = 0;
    for (let i = 0; i + 1 < pts.length; i++) { const n = Math.max(1, Math.round(long[i] / 13)), a = pts[i], b = pts[i + 1];
      for (let j = i ? 1 : 0; j <= n; j++) { const k = j / n, off = j && j < n ? rand(-1, 1) * 2.6 * rough : 0, nx = -(b[1] - a[1]) / (long[i] || 1), ny = (b[0] - a[0]) / (long[i] || 1);
        line.push([a[0] + (b[0] - a[0]) * k + nx * off, a[1] + (b[1] - a[1]) * k + ny * off, a[2] + (b[2] - a[2]) * k, (done + long[i] * k) / (total || 1)]); }
      done += long[i]; }
    cracks.push(line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = wide(p[3]) * S.wide / 2, le = w * rand(.55, 1.45), ri = w * rand(.55, 1.45); // each side wanders by itself: that is what makes it look torn
      return [[p[0], p[1]], nx * le, ny * le, -nx * ri, -ny * ri, p[2]]; })); };

  const lay = () => {
    for (const c of cracks) strip(c.map(([p, lx, ly, rx, ry, a]) => [[p[0] + S.lip * .5, p[1] - S.lip, 0], lx, ly, rx, ry, a]), LIP);
    for (const c of cracks) if (c[0][5] < o.size * 1.6) strip(c.map(([p, lx, ly, rx, ry, a]) => { const l = Math.hypot(lx, ly) || 1, w = l + 9; return [p, lx / l * w, ly / l * w, -lx / l * w, -ly / l * w, a]; }), HALO);
    for (const c of cracks) strip(c, CRACK);
  };
  /* cracks along lines the caller made up, and nothing else: [[[x, y, distance from the blow], ...], how thick], ... Boulder's wall */
  if (o.lines) { for (const [pts, thick] of o.lines) crack(pts, u => .8 + thick * (1 - u) ** .8); lay(); return { street: new Float32Array(out), air: new Float32Array(0) }; }
  const hollow = o.look.rays > 0 ? o.size * of(S, 'crater') : 0;   // how wide the crater of a full circle is. Its cracks start at its edge, so nothing shows through while it fades
  /* 1. the rays. Those toward the front stretch out to the reach, the rest only as far as the web */
  const n = Math.round(S.rays), front = Math.max(n ? 0 : 1, Math.round(S.front)), rays = [], rings = [.16, .34, .58, .84];
  /* big, medium, small: one spine that runs all the way, two about half as thick on either side of it, then thin short ones. big is how thick, 1 for the spine */
  const lean = Math.random() < .5 ? 1 : -1;
  for (let i = 0; i < front; i++) { const role = i === 0 ? 0 : i < 3 ? 1 : 2, s = (i % 2 ? 1 : -1) * lean; rays.push({ far: 1, big: [1, i === 1 ? .52 : .38, rand(.14, .22)][role], a: o.spread * [rand(-.15, .15), s * rand(.55, .8), s * rand(.3, 1.15)][role], l: o.reach * [1, i === 1 ? rand(.72, .82) : rand(.52, .64), rand(.24, .46)][role] }); }
  /* all round the same: every third is a big one, no two of them alike */
  const free = front ? o.spread : 0, gap = (TAU - 2 * free) / (n + (front ? 1 : 0)), size = o.size / 120; for (let i = 1; i <= n; i++) { const role = [0, 2, 1, 2][i % 4]; rays.push({ far: 0, big: [rand(.75, 1), rand(.36, .52), rand(.12, .2)][role], a: free + gap * (i + rand(-.28, .28)), l: o.size * [rand(.92, 1), rand(.62, .88), rand(.36, .6)][role] }); }
  for (const r of rays) { const dir = face + r.a, fr = n ? [...rings.map(f => f * o.size / r.l).filter(f => f < .96), 1] : [.1, .24, .42, .68, 1];   // with a web round the blow the rings are circles, so every ray meets them equally far out
    let bend = 0; r.at = fr.map(f => { bend += rand(-1, 1) * (r.far ? .15 * o.spread : .1); const a = dir + bend * f, l = r.l * f; return [o.x + Math.cos(a) * l, o.y + Math.sin(a) * l, l]; });
    const from = hollow * .86, thick = S.middle * r.big, taper = r.big >= .75 ? .8 : 1.25, nodes = fr.map(f => (f * r.l - from) / Math.max(1, r.l - from));
    if (r.l > from + 8) crack([[o.x + Math.cos(dir) * from, o.y + Math.sin(dir) * from, from], ...r.at.filter(p => p[2] > from + 4)], u => { const near = Math.min(...nodes.map(f => Math.abs(f - u))); return thick * (1 - u) ** taper * (n ? 1 : Math.min(1, u * r.l / 42) ** .8) * (.62 + .5 * Math.max(0, 1 - near / .07)) + (u < .97 ? 1.6 * r.big ** .5 : 0); });   // thicker where a ring meets it
    /* it ends in a fork, and little spurs stick out where the rings meet it */
    const end = r.at[r.at.length - 1], mid = r.at[r.at.length - 2];
    for (const s of [-1, 1]) if (Math.random() < .7 && !(r.big < .3)) { const a = dir + s * rand(.3, .75) * (r.far ? .55 : 1), l = r.l * rand(.12, .24) * (r.far ? .45 : 1); crack([[mid[0] + (end[0] - mid[0]) * .55, mid[1] + (end[1] - mid[1]) * .55, mid[2] + (end[2] - mid[2]) * .55], [end[0] + Math.cos(a) * l * .2, end[1] + Math.sin(a) * l * .2, end[2]]].map((p, i) => i ? [p[0] - Math.sin(dir) * s * l * .6, p[1] + Math.cos(dir) * s * l * .6, p[2]] : p), u => 4.4 * r.big * (1 - u)); }
    for (const p of r.at.slice(1)) if (p[2] > hollow && Math.random() < S.spurs * (r.big < .3 ? .3 : 1)) { const a = dir + (Math.random() < .5 ? -1 : 1) * rand(.5, 1.3) * (r.far ? .6 : 1), l = rand(10, 26); crack([p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, p[2] + l]], u => (3 + 5 * r.big) * (1 - u) ** 1.4); } }
  /* a cone starts in a jagged point: every crack is sharp where it begins, and a few splinters stick out backward from there */
  if (!n) for (const [side, long, thick] of [[rand(-.25, .25), rand(20, 28), 6], [rand(.6, .95), rand(11, 17), 4], [-rand(.6, .95), rand(9, 14), 3]]) { const a = face + Math.PI + side, x = o.x + Math.cos(face) * 14, y = o.y + Math.sin(face) * 14; crack([[x, y, 0], [x + Math.cos(a) * (long + 14), y + Math.sin(a) * (long + 14), long]], u => thick * (1 - u), .5); }
  /* the rings: from ray to ray, each grows from both ends and closes in the middle. Farther out more of them are missing */
  rays.sort((a, b) => a.a - b.a);
  for (let i = 0; i < rays.length - (n ? 0 : 1); i++) for (let j = 0; j < 5; j++) { const r = rays[i]; let k0 = 1; if (n) while (k0 < 4 && rays[(i + k0) % rays.length].at.length - 1 <= j) k0++;   // past the rays that end before this ring
      const q = rays[(i + k0) % rays.length], m = Math.min(r.at.length, q.at.length); if (j >= m - (n ? 1 : 0)) continue;
      const a = r.at[n ? j : r.at.length - m + j], b = q.at[n ? j : q.at.length - m + j], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (Math.min(a[2], b[2]) < hollow * 1.05 || Math.random() < [.04, .06, .16, .4, .6][j] * S.gaps || l > o.size * 1.9) continue;
      const k = rand(.35, .65), c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; let pull = n ? rand(-.02, .03) : rand(-.05, .09); if (n) pull += ((a[2] + b[2]) / 2 / (Math.hypot(c[0] - o.x, c[1] - o.y) || 1) - 1) * [.2, .4, .8, 1][j]; c[0] += (c[0] - o.x) * pull;   // rounder farther out
       c[1] += (c[1] - o.y) * pull;
      const thick = (7.5 - j * 1.1) * (.3 + .5 * Math.min(r.big, q.big)) * (n ? 1.5 * size ** .5 : 1), form = u => 1.1 + thick * Math.abs(2 * u - 1) ** 2.2;
      if (j > 1 && Math.random() < .22) { crack([a, [...c, a[2] + l * k]], u => .4 + thick * (1 - u) ** 2); continue; }   // one that never closed
      crack([a, [...c, (a[2] + b[2]) / 2 + l / 2], b], form); }
  /* a full circle closes with a round edge: long bent cracks right on it, thick in the middle and sharp at both ends, with small gaps between them. rim is how much of the edge there is */
  if (n) for (let a = rand(0, TAU), end = a + TAU - .1; a < end;) { const wide = Math.min(rand(.35, .95), end - a), thick = [9, 6, 3.5][Math.random() * 3 | 0] * (o.size / 230) ** .5, m = Math.max(2, Math.ceil(wide / .14)), at = rand(.965, 1) * o.size;
    if (Math.random() < of(S, 'rim')) crack(Array.from({ length: m + 1 }, (_, i) => { const b = a + wide * i / m, d = Math.min(o.size, at + rand(-.012, .012) * o.size); return [o.x + Math.cos(b) * d, o.y + Math.sin(b) * d, d]; }), u => .8 + thick * Math.sin(Math.PI * u) ** .8, .6);
    a += wide + rand(-.06, .07); }
  /* loose splinters round the outside */
  for (let i = 0; i < S.splinters; i++) { const fwd = front > 0 && (!n || Math.random() < .45), a = face + (fwd ? rand(-1.25, 1.25) * o.spread : rand(-Math.PI, Math.PI)), d = fwd ? rand(.4, .98) * o.reach : o.size * rand(.5, 1), l = 5 + 20 * Math.random() ** 2.5, b = a + rand(-.8, .8), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; crack([[x, y, d], [x + Math.cos(b) * l, y + Math.sin(b) * l, d + l]], u => (1.5 + l * .25) * Math.sin(Math.PI * Math.min(1, u * 1.3 + .05)) * (u < .75 ? 1 : .4)); }

  /* 2. lay it down, what is under everything first: the pool of light, the light edge of the broken street, the glow along the cracks, the cracks */
  { const r = o.size * S.pool, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) corner([o.x, o.y], q[i][0] * r, q[i][1] * r, 0, POOL, q[i][0], q[i][1]); }
  lay();

  /* the crater in the middle of a full circle: one clean dark hollow with a torn edge. The light comes from the top left, so its far wall catches a little of it, and the floor is dark. Bands from the edge to the middle, side says how light a corner is */
  if (hollow > 0 && of(S, 'torn') > 0) { const torn = of(S, 'torn'), rim = [], bands = [[1, .5], [.8, .3], [.55, .06], [0, 0]], wall = a => (.5 - .5 * Math.cos(a - 2.1)) ** 1.6;
    /* it runs out to a point into the bigger cracks. Between two of them the street still stands, in big and small bites, no two alike */
    const main = rays.filter(r => r.big >= .3); main.forEach((r, i) => { const a = face + r.a, next = i + 1 < main.length ? main[i + 1].a - r.a : main[0].a + TAU - r.a, slim = Math.min(.17, next * .2), many = Math.max(2, Math.round(next / .3)), deep = rand(.25, 1);
      rim.push([a, 1 + torn * rand(.2, .8) * r.big], [a + slim * rand(.7, 1.3), 1 - torn * rand(.1, .5)]);
      for (let k = 0; k < many; k++) rim.push([a + slim * 1.4 + (next - slim * 2.8) * (k + rand(.2, .8)) / many, Math.max(.25, 1 - torn * deep * (k % 2 ? rand(.2, .7) : rand(.8, 1.2)))]);
      rim.push([a + next - slim * rand(.7, 1.3), 1 - torn * rand(.1, .5)]); });
    const put = (i, b) => { const [a, far] = rim[i % rim.length], d = hollow * bands[b][0] * far; corner([o.x, o.y], Math.cos(a) * d, Math.sin(a) * d, d, SLAB, bands[b][1] * wall(a), 0); };
    for (let b = 0; b < 3; b++) for (let i = 0; i < rim.length; i++) { put(i, b); put(i + 1, b); put(i + 1, b + 1); put(i, b); put(i + 1, b + 1); put(i, b + 1); } }
  else if (hollow > 0) { const many = 26, turn = rand(0, TAU), wall = a => (.5 - .5 * Math.cos(a - 2.1)) ** 1.6, edge = Array.from({ length: many }, (_, i) => rand(.93, 1.05) - (i % 2 ? .05 : 0)), bands = [[1, .5], [.84, .3], [.62, .06], [0, 0]];
    const put = (i, b) => { const a = turn + i / many * TAU, d = hollow * bands[b][0] * (1 + (edge[i % many] - 1) * (1 - b / 3)), x = Math.cos(a) * d, y = Math.sin(a) * d; corner([o.x, o.y], x, y, d, SLAB, bands[b][1] * wall(a), 0); };
    for (let b = 0; b < 3; b++) for (let i = 0; i < many; i++) { put(i, b); put(i + 1, b); put(i + 1, b + 1); put(i, b); put(i + 1, b + 1); put(i, b + 1); } }

  const street = out.length;
  /* 3. the darts: torn yellow flames, big medium and small too, lying along the cone (or out to all sides of a circle), sharp in front and ragged behind, shot forward out of the blow. They do not turn, so the shader only pushes them out */
  const darts = Math.round(S.darts);
  for (let i = 0; i < darts; i++) { const a = face + (front ? (darts === 1 ? 0 : i / (darts - 1) * 2 - 1) * o.spread * 1.15 + rand(-.03, .03) : (i + rand(-.2, .2)) / darts * TAU), c = Math.cos(a), t = Math.sin(a), sz = [.55, 1, .32][i % 3], from = o.reach * rand(.04, .16) / sz ** .5, l = o.reach * .62 * sz ** .7, fat = S.dartWide * 1.25 * sz, side = Math.random() < .5 ? 1 : -1, N = 20, z = rand(12, 30);
    const row = Array.from({ length: N + 1 }, (_, j) => { const u = j / N, w = fat * Math.sin(Math.PI * Math.min(1, u ** 1.25)) ** 1.3, barb = u < .7 ? [0, .3, 1.1, 0, 0, .5][j % 6] : 0, d = from + l * u, le = w * (.5 + (side > 0 ? barb : 0)), ri = w * (.5 + (side < 0 ? barb : 0)); return [[c * d, t * d, z], -t * le, c * le, t * ri, -c * ri, 0, u]; });
    strip(row.map(([p, lx, ly, rx, ry, k, u]) => { const g = fat * 1.7 * Math.sin(Math.PI * u); return [p, -t * g, c * g, t * g, -c * g, k, u]; }), SHINE);
    strip(row, ARC); }
  /* a circle that is not round: shape(angle from the way of the blow) says how far it goes there, as a share. Only the places move, no crack gets thicker or thinner. A hollow is kept in its off numbers */
  if (o.shape) for (let i = 0; i < street; i += SIZE) { const at = out[i + 6] === SLAB || out[i + 6] === POOL ? i + 3 : i, bx = at === i ? o.x : 0, by = at === i ? o.y : 0, x = out[at] - bx, y = out[at + 1] - by, k = o.shape(Math.atan2(y, x) - face); out[at] = bx + x * k; out[at + 1] = by + y * k; }
  return { street: new Float32Array(out.slice(0, street)), air: new Float32Array(out.slice(street)) }; }

/* bright torn crescents whirling round a champion. seed is where on the arc (0 the tail, 1 the head), the shader sweeps them on, whirls them and eats them from the tail */
function ring(o) { const { out, strip } = list(o), face = Math.atan2(o.dy, o.dx), S = o.look;
  const turn = Math.random() < .5 ? -1 : 1, many = Math.round(S.arcs);
  for (let i = 0; i < many; i++) { const a0 = face + (i + rand(-.12, .12)) / many * TAU, sweep = rand(1.45, 2.0), r = o.size * S.arcSize * rand(.88, 1.1), fat = o.size * S.arcWide * rand(.8, 1.2), z0 = rand(10, 24), z1 = rand(34, 62), N = 28;
    const row = Array.from({ length: N + 1 }, (_, j) => { const u = j / N, a = a0 + turn * sweep * u, bump = Math.sin(Math.PI * u ** 1.5) ** 1.35, barb = 1 + (u < .62 ? [0, .15, .75, 0, 0, .3, 1.5][j % 7] : 0), w = fat * bump, c = Math.cos(a), s = Math.sin(a);   // fat toward the head, a sharp point at both ends, barbs like small flames on the outside of the tail
      return [[c * r, s * r, z0 + (z1 - z0) * u], c * w * .3 * barb, s * w * .3 * barb, -c * w * .7, -s * w * .7, turn * (.8 + i * .07), u]; });
    strip(row.map(([p, lx, ly, rx, ry, a, u]) => { const l = Math.hypot(lx, ly) || 1, g = l + fat * .9 * Math.sin(Math.PI * u); return [p, lx / l * g, ly / l * g, -lx / l * g * 1.3, -ly / l * g * 1.3, a, u]; }), SHINE);
    strip(row, ARC);
    /* flecks torn off it */
    for (let k = 0; k < 3; k++) { const u = rand(.1, .95), a = a0 + turn * (sweep * u + rand(-.06, .06)), rr = r + rand(-.5, .55) * fat * 1.6, c = Math.cos(a), s = Math.sin(a), l = rand(3, 8), w = rand(1.2, 3); const p = d => [c * rr - s * turn * d, s * rr + c * turn * d, z0 + (z1 - z0) * u]; strip([[p(-l), 0, 0, 0, 0, turn * .8, u], [p(0), c * w, s * w, -c * w, -s * w, turn * .8, u], [p(l), 0, 0, 0, 0, turn * .8, u]], ARC); } }
  return { street: new Float32Array(0), air: new Float32Array(out) }; }

/* one thick torn swipe that stays where it is: laid on from its tail to its head, then eaten from the tail. o.f is the way it bulges and o.s the way it sweeps, both [x, y, z]. With an arc it is a crescent r wide round x, y, z, without one a blunt punch of length r with its head at x, y, z. fat: how thick at most */
function slash(o) { const { out, strip } = list({ ...o, size: 100 }), N = 26, spot = (a, r) => [0, 1, 2].map(i => [o.x, o.y, o.z][i] + (o.f[i] * Math.cos(a) + o.s[i] * Math.sin(a)) * r), row = (more, grow) => Array.from({ length: N + 1 }, (_, j) => { const u = j / N, barb = u < .66 ? [0, .1, .55, 0, 0, .3, .8][j % 7] : 0;
    if (o.arc) { const a = (u - .5) * o.arc, w = o.fat * Math.sin(Math.PI * u ** 1.35) ** 1.1 * more, g = grow * Math.sin(Math.PI * u); return [spot(a, o.r + w * (.35 + barb * .3) + g), spot(a, o.r - w * .65 - g), u]; }
    const w = o.fat * more * (u < .82 ? (u / .82) ** 1.3 * (1 + barb * .6) : Math.sqrt(Math.max(0, 1 - ((u - .82) / .18) ** 2))) / 2 + grow * Math.sin(Math.PI * u), at = s => [0, 1, 2].map(i => [o.x, o.y, o.z][i] - o.f[i] * o.r * (1 - u) + o.s[i] * w * s); return [at(1), at(-1), u]; });
  const lay = (rows, kind) => { for (let i = 0; i < N; i++) { const [a, b, u] = rows[i], [c, d, v] = rows[i + 1], put = (p, s, k) => out.push(p[0], p[1], p[2], 0, 0, 0, kind, s, k, o.x, o.y, o.born, 100); put(a, -1, u); put(b, 1, u); put(d, 1, v); put(a, -1, u); put(d, 1, v); put(c, -1, v); } };
  lay(row(1, o.fat * .5), SWIPEGLOW); lay(row(1, 0), SWIPE);
  return { street: new Float32Array(0), air: new Float32Array(out) }; }

/* ---------- the drawing. a: distance from the blow, kind, side, seed. b: the blow's place, when, web size ---------- */
const COLORS = ['cHot', 'cMid', 'cFar', 'cCold', 'cLip', 'cArc', 'cArcGlow', 'cPool', 'cSlab'], NUMBERS = ['speed', 'swell', 'cool', 'glow', 'poolS', 'arcTime', 'whirl', 'stay', 'fadeTime', 'lipS'];
const SHADER = { name: 'cracks', transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // color with no cover only adds light
  vertexShader: `attribute vec2 off; attribute vec4 a, b; uniform float now, ${NUMBERS.join(', ')};
varying float vAlong, vSide, vSeed, vAge, vSize; flat varying int vKind; varying vec2 vOff;
void main() {
  float age = now - b.z; int kind = int(a.y + 0.5); vec3 p = position; vec2 o = off; float l = length(off);
  if (kind == ${ARC} || kind == ${SHINE}) {                       // whirls round the blow, opening up and rising, fast first and then slower
    float k = clamp(age / arcTime, 0.0, 1.0), e = 1.0 - (1.0 - k) * (1.0 - k), t = a.x * whirl * (e - 0.6), c = cos(t), s = sin(t), grow = 0.72 + 0.34 * e; mat2 m = mat2(c, s, -s, c);
    p.xy = b.xy + m * p.xy * grow; p.z *= 0.4 + 0.9 * e; o = m * o * (k < 0.35 ? 0.6 + 1.1 * k : 1.0 - 0.75 * (k - 0.35) / 0.65);
  } else if (kind < ${SWIPE} && kind != ${POOL}) {                                   // a thin line first, then it tears open, a little too far, and settles. From then on it never changes shape, it only fades (see left below)
    float t = (age - a.x / speed) / swell, open = clamp(t, 0.0, 1.0); open = open * open * (3.0 - 2.0 * open) + 0.22 * sin(3.1416 * clamp(t * 0.5, 0.0, 1.0));
    float w = kind == ${HALO} ? l * open : min(l, 1.0) * 0.9 * (1.0 - open) + l * open; o = l > 0.0 ? off / l * w : off;
  }
  p.xy += o; vAlong = a.x; vSide = a.z; vSeed = a.w; vAge = age; vSize = b.w; vKind = kind; vOff = vec2(a.z, a.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  if (kind >= ${SWIPE}) { vec4 near = projectionMatrix * vec4(mv.xy, min(mv.z + 170.0, -1.0), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; } }`,   // a swipe shows in front of whoever threw it
  fragmentShader: `uniform vec3 ${COLORS.join(', ')}; uniform float ${NUMBERS.join(', ')};
varying float vAlong, vSide, vSeed, vAge, vSize; flat varying int vKind; varying vec2 vOff;
void main() {
  if (vAge < 0.0 || vAge > stay) discard;
  float left = clamp((stay - vAge) / fadeTime, 0.0, 1.0);      // the whole mark fades out as one
  if (vKind == ${ARC} || vKind == ${SHINE}) {
    float k = vAge / arcTime; if (k >= 1.0) discard; float head = k / 0.4, tail = (k - 0.45) / 0.55; if (vSeed > head || vSeed < tail) discard;
    if (vKind == ${ARC}) { gl_FragColor = vec4(mix(cArcGlow, cArc, smoothstep(-0.1, 0.35, vSeed - tail)), 1.0); return; }
    float s = 1.0 - abs(vSide); gl_FragColor = vec4(cArcGlow * s * s * 0.55 * (1.0 - k) * smoothstep(0.0, 0.15, vSeed - tail), 0.0); return; }
  if (vKind >= ${SWIPE}) { float k = vAge / arcTime; if (k >= 1.0) discard; float head = k / 0.22, tail = (k - 0.4) / 0.6, on = vSeed - tail; if (vSeed > head || on < 0.0) discard;
    if (vKind == ${SWIPEGLOW}) { float s = 1.0 - abs(vSide); gl_FragColor = vec4(cArcGlow * s * s * 0.5 * (1.0 - k) * smoothstep(0.0, 0.2, on), 0.0); return; }
    gl_FragColor = vec4(mix(cArcGlow, cArc, step(abs(vSide), 0.62 * smoothstep(0.02, 0.4, on) * smoothstep(0.05, 0.45, vSeed))), 1.0); return; }
  float cooled = exp(-max(0.0, vAge - 0.07) / cool);
  if (vKind == ${POOL}) { float r = length(vOff); if (r > 1.0) discard; float f = 1.0 - r; f = f * f * (1.0 + 1.6 * exp(-r * r * 26.0)); gl_FragColor = vec4(cPool * f * poolS * cooled * smoothstep(0.0, 0.05, vAge), 0.0); return; }
  if (vAlong > vAge * speed) discard;
  float far = vAlong / vSize, heat = clamp(glow * cooled * 1.55 - far * (0.62 + 0.5 * (1.0 - cooled)), 0.0, 1.0);   // the tips cool first, the middle stays hot longest
  if (vKind == ${SLAB}) { float hot = clamp(glow * cooled * 1.05 - far * 1.3, 0.0, 1.0) * (1.0 - 0.45 * vSide); vec3 c = mix(cCold, cSlab, vSide); c = mix(c, cMid, smoothstep(0.05, 0.6, hot)); gl_FragColor = vec4(mix(c, cHot, smoothstep(0.6, 1.0, hot)), 1.0) * left; return; }
  if (vKind == ${LIP}) { gl_FragColor = vec4(cLip, 1.0) * lipS * left; return; }
  if (vKind == ${HALO}) { float s = 1.0 - abs(vSide); gl_FragColor = vec4(mix(cFar, cMid, heat) * s * s * heat * 0.38, 0.0); return; }
  vec3 c = mix(cCold, cFar, smoothstep(0.0, 0.22, heat)); c = mix(c, cMid, smoothstep(0.18, 0.6, heat)); c = mix(c, cHot, smoothstep(0.62, 1.0, heat));
  gl_FragColor = vec4(c, 1.0) * left; }` };
/* everything made with the same settings (look) is drawn together, with its own colors and timing. The street and what flies over it share one list of corners: the arcs and flames come after the shadows and rings on the street */
const batches = new Map();
function batch(look) {
  if (batches.has(look)) return batches.get(look);
  const uniforms = { now: { value: 0 } }; for (const k of COLORS) uniforms[k] = { value: new THREE.Vector3() }; for (const k of NUMBERS) uniforms[k] = { value: 0 };
  const mat = new THREE.ShaderMaterial({ ...SHADER, uniforms }), low = new THREE.BufferGeometry(), high = new THREE.BufferGeometry(), models = [{ model: R.single(low, mat, 4.5, 10) }, { model: R.single(high, mat, 6.5, 10) }];
  let blows = [], buf = null, stale = false, room = 0;
  function lay() {
    stale = false; const list = [...blows.map(q => q.v.street), ...blows.map(q => q.v.air)], n = list.reduce((t, v) => t + v.length, 0), street = blows.reduce((t, q) => t + q.v.street.length, 0);
    if (n > room) { low.dispose(); high.dispose(); room = Math.max(n, room * 2); buf = new THREE.InterleavedBuffer(new Float32Array(room), SIZE).setUsage(THREE.DynamicDrawUsage); let at = 0; for (const [k, w] of [['position', 3], ['off', 2], ['a', 4], ['b', 4]]) { const part = new THREE.InterleavedBufferAttribute(buf, w, at); low.setAttribute(k, part); high.setAttribute(k, part); at += w; } }
    let at = 0; for (const v of list) { buf.array.set(v, at); at += v.length; } if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n); buf.needsUpdate = true; } low.setDrawRange(0, street / SIZE); high.setDrawRange(street / SIZE, (n - street) / SIZE); }
  function follow(q) { const [x, y] = env.POS ? env.POS(q.u) : [q.u.x, q.u.y]; if (x === q.x && y === q.y) return; q.x = x; q.y = y; for (let i = SIZE - 4; i < q.v.air.length; i += SIZE) { q.v.air[i] = x; q.v.air[i + 1] = y; } stale = true; }
  const self = { clear() { blows = []; }, add(q) { blows.push(q); if (blows.length > MOST) blows.shift(); stale = true; },
    draw(items) { if (!blows.length) return; const T = env.NOW, n = blows.length; blows = blows.filter(q => T - q.born < q.stay); for (const q of blows) if (q.u) follow(q); if (stale || blows.length !== n) lay(); if (!blows.length) return;
      uniforms.now.value = T; for (const k of COLORS) uniforms[k].value.set(...hex(of(look, k))); for (const k of NUMBERS) uniforms[k].value = Math.max(look[k], k === 'glow' || k === 'poolS' || k === 'lipS' || k === 'whirl' ? 0 : .01);
      for (const q of blows) { if (q.u || q.air) continue; const a = T - q.born, k = Math.exp(-Math.max(0, a - .05) / (look.cool * .6)); if (k > .03) env.light({ x: q.x, y: q.y, z: 45, r: q.size * 3.2, color: look.cMid, power: look.light * k }); }
      items.push(...models); },
    warm(items) { const v = new Float32Array(SIZE * 3); blows = [{ v: { street: v, air: v } }]; lay(); blows = []; items.push(...models); } };
  batches.set(look, self); return self; }

/* the street breaks at x, y, now. dx, dy is the way of the blow, reach how far its cracks run that way, spread how far to each side of it (radians), size how far they go all round and how far the glow goes,
   look a group of settings from set() (see Clobber: E slam in clobber.js for all of them), shape (or nothing) a function that bends the circle, see the end of web() */
function crackle(o) { const born = env.NOW; batch(o.look).add({ born, x: o.x, y: o.y, size: o.size, stay: o.look.stay, v: web({ ...o, born }) }); }
/* the arcs, round champion u and going along with them while they move. size as above */
function whirl(o) { const born = env.NOW, { x, y } = o.u; batch(o.look).add({ born, u: o.u, x, y, size: o.size, stay: o.look.arcTime, v: ring({ ...o, x, y, born }) }); }
function swipe(o) { const born = env.NOW; batch(o.look).add({ born, air: 1, x: o.x, y: o.y, size: 100, stay: o.look.arcTime, v: slash({ ...o, born }) }); }
let warm = 3;   // the first pictures draw one empty triangle, so the shader is ready before the first blow
function cracking(items) { if (warm) { warm--; batch(null).warm(items); } for (const b of batches.values()) b.draw(items); }
/* in the library, with Clobber's settings: a look is a group of settings from set(), copy his groups ce and cr for another champion */
env.lib({ name: 'Ground cracks, cone', kind: 'Ground', use: 'crackle({ x, y, dx, dy, reach: 260, spread: .22, size: 120, look })', play: p => crackle({ ...p, reach: 260, spread: .22, size: env.coneLook.size, look: env.coneLook }) });
env.lib({ name: 'Ground cracks, circle with a crater', kind: 'Ground', use: 'crackle({ x, y, dx, dy, reach: 230, spread: 0, size: 230, look }), with front: 0 in the look', play: p => crackle({ ...p, reach: 230, spread: 0, size: 230, look: env.slamLook }) });
env.lib({ name: 'Arcs whirling round a champion', kind: 'Energy', use: 'whirl({ u, dx, dy, size: 120, look })', play: p => whirl({ u: p.u, dx: p.dx, dy: p.dy, size: env.coneLook.size, look: env.coneLook }) });
env.lib({ name: 'Heavy swipe', kind: 'Energy', use: 'swipe({ x, y, z, f: [dx, dy, 0], s: [-dy, dx, .2], r: 150, arc: 2.7, fat: 62, look }), look needs arcTime, cArc and cArcGlow', play: p => swipe({ x: p.x - p.dx * 70, y: p.y - p.dy * 70, z: p.z, f: [p.dx, p.dy, 0], s: [-p.dy, p.dx, .2], r: 150, arc: 2.7, fat: 62, look: env.fistLook }) });
env.lib({ name: 'Heavy punch', kind: 'Energy', use: 'swipe({ x, y, z, f: [dx, dy, 0], s: [-dy, dx, 0], r: 200, fat: 58, look }), with no arc', play: p => swipe({ x: p.x + p.dx * 40, y: p.y + p.dy * 40, z: p.z, f: [p.dx, p.dy, 0], s: [-p.dy, p.dx, 0], r: 200, fat: 58, look: env.fistLook }) });
return { crackle, whirl, swipe, cracking, cracksClear() { for (const b of batches.values()) b.clear(); } }; };
