'use strict';
/* How Boulder looks: the wall, the boulders and their marks on the street. The rules are in boulder.js.
   Drawing only. world.js makes this once and gives it env, what the files share. game.js reaches it as W3.boulder */
(window.Effects ||= {}).boulder = env => {
const { R, Geo, hex, TX, clamp, pen, faceOf, shape, SHAPES, INK } = env;
const { curveLine } = Boulder, HOT = new R.three.Color(1, .35, .1), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- the wall ---------- */
/* one smooth band of rock, made when it rises. Shapes have no light of their own, so each side is shaded by the way it faces */
const WALLS = new Map();
env.wipe.push(() => { for (const q of WALLS.values()) R.drop(q.m); WALLS.clear(); });
function wallOf(z) {
  const key = [z.x, z.y, z.r, z.fx, z.fy, z.half].map(v => v.toFixed(2)).join(), old = WALLS.get(key);
  if (old) { old.seen = env.NOW; return old.m; }
  for (const [k, q] of WALLS) if (Math.abs(env.NOW - q.seen) > 1) { R.drop(q.m); WALLS.delete(k); }

  const g = Geo(), high = 62 + Math.min(40, z.half * .4), no = [0, 0], flat = [no, no, no, no];
  const tone = (c, k) => hex(c).map(v => Math.min(1, v * k));
  const layer = (k, h) => { const c = curveLine(z, k), p = q => [q[0] - z.x, q[1] - z.y, h]; return { ...c, out: c.out.map(p), a: p(c.a), b: p(c.b) }; };
  const L = [layer(1, 0), layer(.97, high * .34), layer(.9, high * .82), layer(.74, high)], N = L[0].out.length;
  ['#6c6a78', '#8d8a96', '#aaa6b2'].forEach((tint, j) => {
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N, a = L[j].out[i], b = L[j].out[i2], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const lit = ((b[1] - a[1]) * -.5 + (a[0] - b[0]) * -.86) / len;
      g.quad(a, b, L[j + 1].out[i2], L[j + 1].out[i], tone(tint, .92 + .2 * lit), -2, flat);
    }
  });
  /* the top: a band along the curve and a fan at each end */
  const { out, n, m: caps, a, b } = L[3], top = hex('#bdb8c2'), inner = i => out[n + caps + (n - i)], tri = (p, q, r) => g.tri(p, q, r, no, no, no, top, -2);
  for (let i = 0; i < n; i++) g.quad(out[i], out[i + 1], inner(i + 1), inner(i), top, -2, flat);
  for (let i = 0; i < caps; i++) { tri(b, out[n + i], out[n + i + 1]); tri(a, out[2 * n + caps + i], out[(2 * n + caps + 1 + i) % N]); }

  const m = R.mesh([{ v: g.v, tex: TX.white }]);
  WALLS.set(key, { m, seen: env.NOW });
  return m;
}
/* it rises, sinks at the end, and glows more the closer it is to exploding. z.worn is how close, 0 to 1 */
function wall(z, items) {
  const up = clamp(Math.min((z.d - z.t) * 4, z.t * 8), 0, 1);
  items.push({ model: wallOf(z), x: z.x, y: z.y, z: 0, size: [1, 1, .02 + .98 * up * (2 - up)], flash: (z.worn || 0) * (.3 + .12 * Math.sin(env.NOW * 9)), flashColor: HOT, ink: INK });
}
/* its outline on the street */
function edge(z, fade) {
  pen.poly(curveLine(z).out); pen.alpha = fade;
  pen.st(z.worn > .5 ? '#ff5a2f' : z.worn > 0 ? '#ff9d3c' : '#c8a86a', z.worn > 0 ? 5 : 2.5); pen.alpha = 1;
  return true;
}
/* the explosion spreading from it. k runs from 0 to 1 */
function blast(f, k) { pen.poly(curveLine({ x: f.x, y: f.y, r: f.r, fx: f.a, fy: f.h, half: f.wide + (f.half - f.wide) * k }).out); pen.st('#ff7a2f', 7); }

/* ---------- the giant rock, his R ---------- */
/* from his hands high into the air and down. z.half is the inner circle */
function rock(z, items) {
  const k = clamp(z.t / z.d, 0, 1), size = Math.min(150, z.half * .7);
  items.push({ model: shape('stone'), x: z.fx + (z.x - z.fx) * k, y: z.fy + (z.y - z.fy) * k, z: 180 * (1 - k) + size * .5 * k + Math.sin(k * Math.PI) * 520, face: faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 7, scale: size / 38, pose: { root: STILL, head: STILL }, ink: INK });
}
/* where it lands: both circles in the color of the team. The inner one fills up until it hits */
function rockSpot(z, col) {
  const k = clamp(z.t / z.d, 0, 1);
  pen.circ(z.x, z.y, z.r, 64); pen.fill(col, .12); pen.circ(z.x, z.y, z.r, 64); pen.st(col, 3, [9, 6]);
  pen.circ(z.x, z.y, z.half * k, 48); pen.fill(col, .35); pen.circ(z.x, z.y, z.half, 48); pen.st(col, 6);
  return true;
}

/* ---------- the boulders ---------- */
const STILL = [0, 0, 0, 0, 0, 0];
function shot(s, items) {
  items.push({ model: shape('stone'), x: s.x, y: s.y, z: s.w, face: env.NOW * 2.5 + (s.id || 0) * 1.3, scale: s.w / 38, pose: { root: STILL, head: STILL }, ink: INK });
}
/* a ring under each one, as wide as it hits: yellow, red when it will explode */
function under(shots) {
  for (const s of shots) {
    if (s.k !== 'boulder' || !s.w) continue;
    pen.circ(s.x, s.y, s.w, 36); pen.st(s.red ? '#ff2a2a' : '#ffd23f', s.red ? 7 : 2.5);
    if (s.red) { pen.circ(s.x, s.y, s.w, 36); pen.fill('#ff2a2a', .25); }
  }
}

/* ---------- himself ---------- */
/* o is where and how to draw him, model his own model once he has one. True when he was drawn here */
function body(u, o, items, model) {
  if (model) return false;
  // no model of his own yet: the training dummy, wobbling when hit
  items.push({ ...o, model: shape(Cast.LIST[u.key].look.shape), pose: { root: [Math.sin(u.hit * 26) * 14 * Math.exp(-u.hit * 4), 0, 0, 0, 0, 0] }, ink: INK });
  return true;
}

/* ---------- what his events change ---------- */
/* e is a show event, view what is on the screen. Gives back how hard the picture shakes for someone standing at `me` */
function react(e, view, me) {
  const closest = ok => { const q = view.shots.filter(q => q.k === 'boulder' && ok(q)).sort((a, b) => near(a, e) - near(b, e))[0]; return q && near(q, e) < 300 ? q : null; };
  let q;
  switch (e.s) {
    case 'wallcrack': if (q = view.zones.find(z => z.k === 'bouldercurve' && near(z, e) < 2)) q.worn = e.n; break;
    case 'redden': if (q = closest(q => !q.red)) q.red = 1; break;
    case 'wallbreak': case 'rockland': if (near(e, me) < 1400) return .5;
  }
  return 0;
}

return { boulder: { wall, edge, rock, rockSpot, blast, shot, under, body, react } }; };
