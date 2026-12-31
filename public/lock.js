/* Gimbal's lock-on: what the player playing Gimbal sees on the enemy he is attacking. Drawing only: it never touches the rules,
   never delays a shot, and knows only what this picture shows (units out of sight or dead are let go at once, where they were last seen).
   A reticle on the ground round the target.
   It converges in about 0.1 s, tightens a little with each shot (never adding up), and opens outward and fades when he lets go. Only one at a time.
   Its shape says what an attack order would do right now (LOOK):
     near: in his usual reach. Four pieces with ticks
     far:  only in reach because of what he earned. Nearly a whole ring, brighter
     out:  out of reach, he would drive in. Four short pieces, wider and fainter. Losing the lock, they turn: an eighth of a turn, and it is gone
   Another champion gets the reticle and the arc for whoever he can reach from further away right now, as long as he can (far in game.js, Snorkel's net).
   Snorkel's is drawn as water in fx/soaked.js, from the numbers wet() gives: the pen leaves it alone.
   And the cyan arc on the street: how far he reaches right now, only while that is further than usual. With reach 2 a short piece in front of the one he is locked onto, with 3 the whole cone it holds for */
(root => {
const K = {
  acquire: .1, // seconds to converge
  release: .18, // seconds to open and fade when switching, losing sight or the target dies
  disengage: .35, // seconds to open and fade when he stops aiming there (the head keeps its aim this long)
  pulse: .07, // seconds a firing pulse takes to fade (it is set, never added, so 2.5 shots a second stay readable)
  sub: .4, // how visible a subdued lock is
  colour: '#ffb02e', // COLOURS has two more to compare
  turn: 22,
  keep: .05, // how fast the shape changes (1/s), and seconds out of reach before it says so
  arc: '#36e2ff',
  arcIn: .1,
  arcOut: .15,
  arcFrom: 3 // the arc: its colour, seconds to come and go, and from how many units it shows
};
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
/* h: half of each piece (radians), a: how visible, w: line, r: how far outside their body, tick: the four ticks */
const LOOK = { near: { h: .5, a: .8, w: 2.6, r: 16, tick: 1 }, far: { h: .7, a: 1, w: 3.4, r: 14, tick: 0 }, out: { h: .28, a: .85, w: 2.8, r: 22, tick: 0 } };
const reachOf = (me, t, far) => (far ? far.ext : root.Cast && me.def ? root.Cast.stretch(me, t) : 0);

/* what an attack order would do. A little slack between near and far, both can be shot. Out waits a moment, in never does */
function where(l, me, dt, far) {
  const t = l.u;
  const g = Math.hypot(me.x - t.x, me.y - t.y) - (me.range == null ? 1e9 : me.range) - (me.r || 0) - (t.r || 0);
  if (g > 0 && g > reachOf(me, t, far)) {
    l.off = (l.off || 0) + dt;
    return !l.s || l.off >= K.keep ? 'out' : l.s;
  }
  l.off = 0;
  return g > (l.s === 'far' ? -8 : 4) || (g > 0 && l.s !== 'near') ? 'far' : 'near';
}

const COLOURS = { pale: '#dff8ff', red: '#ff4a3d', amber: '#ffb02e' };
let X = null;
let L = null;
let R = null;
let lastShot = null;
let shown = new Set();

/* once a picture, before drawing. me: the local champion; units: what the player sees; sv: W3.gimbal(me); dt: the game's
   picture time (0 when paused); far: { t, ext }, for a champion who is not Gimbal, whom he reaches from further away and by how much, or nothing */
function update(dt, me, units, sv, pos, tar, far) {
  shown = new Set(units.filter(u => !u.dead && !u.gone));
  const on = me && me.key === 'gimbal' && !me.dead;
  const her = !on && me && !me.dead && far && shown.has(far.t) ? far : null;
  if (R) {
    R.t += dt;
    if (R.t >= R.d) R = null;
  }

  if (on || !me || me.dead) arc(on ? me : null, dt, pos);
  else ahead(me, her, dt, pos);
  if (X) X.tar = tar;
  /* his own tar is down: the arc steps back, or it looks like a part of W */
  if (!on && !her) {
    if (L && me && !me.dead && me.key !== 'gimbal') {
      letGo(L, K.release);
      L = null;
    } else if (!me || me.dead || me.key === 'gimbal') {
      L = null;
      R = null;
    }
    return;
  }

  const o = me.order;
  const ord = o && (o.k === 'attack' || o.k === 'amove') && o.t && shown.has(o.t) ? o.t : null;
  const head =
    !(me.def && me.def.kit.pReach > 1) && sv && sv.target && shown.has(sv.target) && sv.target.team !== me.team
      ? sv.target
      : null;
  // idle: only his head still points there
  const mine = me.lkG > 0 && me.lk && shown.has(me.lk) ? me.lk : null;
  const want = her ? her.t : ord || mine || head;
  const grace = (me.def && me.def.kit.pGrace) || 1;
  const idle = u => (her || u === ord || u === mine ? 0 : 1);
  // the one it is letting go, before a new release replaces it
  const back = R && want && R.u === want ? cl(1 - R.t / R.d, 0, 1) : null;

  if (L && L.u !== want) {
    let d = K.release;
    if (!want && shown.has(L.u) && !L.u.dead) d = K.disengage;
    letGo(L, d);
    L = null;
  }

  // back on the one it was letting go: carry on, no restart
  if (want && !L) {
    L = { u: want, wet: !!her, k: back != null ? back : 0, p: 0, sub: idle(want), s: null, seen: null };
    if (R && R.u === want) R = null;
  }
  if (!L) return;

  L.k = Math.min(1, L.k + dt / K.acquire + 1e-9);
  L.sub += (idle(want) - L.sub) * Math.min(1, dt * 18);
  L.p = Math.max(0, L.p - dt / K.pulse);

  const f = sv && sv.fired;
  if (f && f.t !== lastShot) {
    lastShot = f.t;
    if (L.k >= .5) L.p = 1;
  }

  const first = !L.s;
  const q = LOOK[(L.s = where(L, me, dt, her))];
  const f1 = first ? 1 : 1 - Math.exp(-dt * K.turn);
  L.f = L.f || {};
  for (const k in q) L.f[k] = first ? q[k] : L.f[k] + (q[k] - L.f[k]) * f1;

  const left = L.u === mine ? cl(me.lkG / grace, 0, 1) : 1;
  L.rot = L.s === 'out' ? ((1 - left) * Math.PI) / 4 : 0;
  L.dim = L.s === 'out' ? .6 + .4 * cl(me.lkG / .25, 0, 1) : 1;
  if (L.u !== mine) L.dim = 1;

  const [x, y] = pos(L.u);
  L.seen = { x, y, r: L.u.r };
}

/* let go: a ghost that opens outward and fades where the target was last seen */
function letGo(l, d) {
  R = { u: l.u, wet: l.wet, t: 0, d, seen: l.seen, sub: l.sub, f: l.f, rot: l.rot, dim: l.dim };
}

/* X: the arc as it is drawn now. r0: his usual reach, e: how much further, a: which way, w: half its width (radians),
   k: how visible */
function arc(me, dt, pos) {
  const m = me && me.def ? me.def.kit.pReach : 0;
  const t = me && me.lk;
  const sees = t && shown.has(t);
  const live = me && me.lkG > 0 && me.ext > K.arcFrom && (m === 3 || (m === 2 && (sees || (X && X.id === t))));
  if (live) {
    const [x, y] = pos(me);
    const r0 = me.range + me.r;
    const id = m === 3 ? 'cone' : t;
    if (!X || X.id !== id) X = { id, k: 0, e: 0 };
    let a = me.lkA || 0;
    if (m === 2 && sees) {
      const [tx, ty] = pos(t);
      a = Math.atan2(ty - y, tx - x);
    }

    X.e += (me.ext - X.e) * (1 - Math.exp(-dt * 22));
    Object.assign(X, {
      x,
      y,
      r0,
      a,
      cone: m === 3,
      w: m === 3 ? (me.def.kit.pCone * Math.PI) / 360 : Math.atan(((t ? t.r : 50) + 84) / (r0 + X.e))
    });
    X.k = Math.min(1, X.k + dt / K.arcIn);
    const to = m === 3 ? .8 : L && L.u === t ? { near: .7, far: 1, out: .55 }[L.s] : .7;
    X.b = X.b == null ? to : X.b + (to - X.b) * (1 - Math.exp(-dt * K.turn));
  } else if (X) {
    if (me) [X.x, X.y] = pos(me);
    X.k -= dt / K.arcOut;
    X.e *= Math.exp(-dt * 9);
    if (X.k <= 0) X = null;
  }
}

/* the same arc for anybody else: a short piece in front of the one it is for. It slides out from the usual reach, and is brighter
   once they are inside it */
function ahead(me, far, dt, pos) {
  const [x, y] = pos(me);
  if (far && far.ext > K.arcFrom) {
    const t = far.t;
    const r0 = me.range + me.r;
    const [tx, ty] = pos(t);
    if (!X || X.id !== t) X = { id: t, wet: true, k: 0, e: 0 };
    X.e += (far.ext - X.e) * (1 - Math.exp(-dt * 22));
    const to = Math.hypot(tx - x, ty - y) - t.r <= r0 + far.ext ? 1 : .55;
    Object.assign(X, { x, y, r0, a: Math.atan2(ty - y, tx - x), cone: false, w: Math.atan((t.r + 160) / (r0 + X.e)) });
    X.k = Math.min(1, X.k + dt / K.arcIn);
    X.b = X.b == null ? to : X.b + (to - X.b) * (1 - Math.exp(-dt * K.turn));
  } else if (X) {
    Object.assign(X, { x, y });
    X.k -= dt / K.arcOut;
    X.e *= Math.exp(-dt * 9);
    if (X.k <= 0) X = null;
  }
}

/* the arc leaves room for the ring on the target, so the two never cross: from which way to which way (radians). 9 is nowhere */
function gap(r) {
  if (!L || !L.seen) return [9, 9];
  const dx = L.seen.x - X.x;
  const dy = L.seen.y - X.y;
  const d = Math.hypot(dx, dy);
  const R1 = L.seen.r + 24;
  const c = (d * d + r * r - R1 * R1) / (2 * d * r);
  if (d <= 1 || Math.abs(c) >= 1) return [9, 9];
  const h = Math.acos(c);
  const way = Math.atan2(dy, dx) - X.a;
  const m = X.a + Math.atan2(Math.sin(way), Math.cos(way));
  return [m - h, m + h];
}

function drawArc(pen) {
  const r = X.r0 + X.e;
  const a0 = X.a - X.w;
  const a1 = X.a + X.w;
  const at = (a, d) => [X.x + Math.cos(a) * d, X.y + Math.sin(a) * d];
  const al = cl(X.k, 0, 1) * X.b * cl(X.e / 24, .5, 1) * (X.tar ? .4 : 1);
  const wd = 4.2 + .8 * cl((X.b - .7) / .3, 0, 1);
  const part = (b0, b1, k) => {
    if (b1 - b0 < .004) return;
    pen.alpha = al * k;
    pen.circ(X.x, X.y, r, Math.max(3, Math.ceil((b1 - b0) * 26)), 0, b0, b1);
    pen.st(K.arc, wd);
  };
  const [g0, g1] = gap(r);

  const cut = (b0, b1, k) => {
    if (g1 <= b0 || g0 >= b1) {
      part(b0, b1, k);
    } else {
      part(b0, Math.max(b0, g0), k);
      part(Math.min(b1, g1), b1, k);
    }
  };

  // brightest where the arm points, gone at the sides
  if (X.cone) {
    for (let i = 0; i < 12; i++) {
      const s = (a1 - a0) / 12;
      const q = Math.abs(i - 5.5) / 5.5;
      cut(a0 + i * s, a0 + (i + 1) * s, 1 - .85 * q * q);
    }
  } else {
    cut(a0, a1, 1);
    pen.alpha = al;
    for (const a of [a0, a1]) {
      const p = at(a, r - 12);
      const q = at(a, r);
      pen.line(p[0], p[1], q[0], q[1], K.arc, wd);
    }
  }
}

// the red ring stays off where the reticle shows the same thing. t: the one it would go round
function hides(me, t) {
  return me && (me.key === 'gimbal' || !!(t && L && L.u === t));
}

/* the reticle, drawn with the street pen so people stand in front of it */
function ground(pen) {
  const was = pen.halo;
  pen.halo = true;
  if (X && X.k > .01 && !X.wet) drawArc(pen);

  if (L && L.seen && !L.wet) reticle(pen, L, ease(L.k), L.p, 0);
  if (R && R.seen && !R.wet) reticle(pen, R, 1, 0, R.t / R.d);
  pen.halo = was;
  pen.alpha = 1;
}

function reticle(pen, l, e, p, out) {
  const s = l.seen;
  const f = l.f;
  const r = (s.r + f.r) * (1 + 1.1 * (1 - e) + .5 * ease(out)) - 4 * p;
  const spin = ((1 - e) * Math.PI) / 4 + l.rot;
  const a = e * (1 - out) * (1 - l.sub * (1 - K.sub)) * l.dim * cl(f.a + .15 * p, 0, 1);
  const tick = f.tick * cl(1 - 2 * l.sub, 0, 1);
  if (a <= .01) return;
  pen.alpha = cl(a, 0, 1);

  for (let i = 0; i < 4; i++) {
    const m = spin + Math.PI / 4 + (i * Math.PI) / 2;
    pen.circ(s.x, s.y, r, 10, 0, m - f.h, m + f.h);
    pen.st(K.colour, f.w + p);
  }

  if (tick > .05) {
    pen.alpha = cl(a * tick, 0, 1);
    for (let i = 0; i < 4; i++) {
      const m = spin + (i * Math.PI) / 2;
      const c = Math.cos(m);
      const q = Math.sin(m);
      const a0 = r + 9 - 5 * p;
      const a1 = r - 1;
      pen.line(s.x + c * a0, s.y + q * a0, s.x + c * a1, s.y + q * a1, K.colour, 2.5 + p);
    }
  }
}

/* the same ring and arc for whoever draws them as water. rings: x, y, r how wide, h half of each of the four pieces (radians),
   w how thick, k how much of it is there (0 to 1), out how far it has let go. arc: from way a0 to a1 round x, y at r, without g0 to g1 */
function wet() {
  const rings = [];
  const ring = (l, e, out) => rings.push({ x: l.seen.x, y: l.seen.y, r: (l.seen.r + l.f.r) * (1 + 1.1 * (1 - e)), h: l.f.h, w: l.f.w, k: e, out });
  if (L && L.wet && L.seen) ring(L, ease(L.k), 0);
  if (R && R.wet && R.seen) ring(R, 1, cl(R.t / R.d, 0, 1));
  if (!X || !X.wet || X.k <= .01) return { rings, arc: null };
  const r = X.r0 + X.e;
  const [g0, g1] = gap(r);
  return { rings, arc: { x: X.x, y: X.y, r, a0: X.a - X.w, a1: X.a + X.w, g0, g1, k: cl(X.k, 0, 1), b: X.b } };
}

/* for tests and the champions page */
const state = () => ({
  lock: L && { u: L.u, k: L.k, p: L.p, sub: L.sub, s: L.s },
  ghost: R && { u: R.u, t: R.t, d: R.d, x: R.seen.x, y: R.seen.y },
  arc: X && { ...X }
});

root.GimbalLock = {
  K,
  LOOK,
  COLOURS,
  update,
  ground,
  hides,
  wet,
  state,
  reset() {
    X = null;
    L = null;
    R = null;
    lastShot = null;
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
