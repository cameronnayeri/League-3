'use strict';
/* Shift and an ability: the ability is shown first and goes off with a left click. This file says what is shown for every
   ability, from the same numbers the rules use. game.js does the keys and the clicks (aimed), this only answers and draws.

     Aims.of(w, u, k, c)   what to show for ability k of u with the cursor at c, a list of the shapes below.
                           Or 'now': nothing to aim or to show, so Shift does the same as the key alone. Or 'hold': an ability that charges
     Aims.draw(pen, l, x, y, c)   draws that list, x and y is where the champion stands on the screen

   A new champion gets a line in KEYS. Without one the ability goes off at once. test/aims.js checks that everybody has all four.

     { ring: r }                    how far it reaches
     { lane: len, wide, from }      a straight strip toward the cursor, wide to each side, starting from units out
     { cone: len, deg, from }       deg to each side
     { area: r }                    around the champion
     { spot: reach, r, inner, min, to }  a circle at the cursor, never further than reach. to: 1 draws the way there
     { shape: f, reach }            f(x, y, a) gives a list of outlines, a is [dx, dy, how far the cursor is]
     { pick: unit }                 whoever it would hit, from target() in the kit. { pick: 'why not' } while there is nobody */
(root => {
const lane = (len, wide, from = 0) => ({ lane: len, wide, from }), cone = (len, deg, from = 0) => ({ cone: len, deg, from }), area = r => ({ area: r }), ring = r => ({ ring: r });
const spot = (reach, r, more) => [ring(reach), { spot: reach, r, ...more }];
const NOW = () => 'now', HOLD = () => 'hold';
const again = (w, u, k) => w.again(u, k) > 0;
/* a box that lies across the way it was thrown */
const card = (p, a, deep, half) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [p.x + a[0] * deep * i - a[1] * half * j, p.y + a[1] * deep * i + a[0] * half * j]);

/* each gets the numbers of the kit, the champion, the match and the spot under the cursor. two: they play their second kit */
const KEYS = {
  clobber: {
    q: (K, u) => u.st === 2 ? lane(K.qBig, K.qWide) : 'now', // the first two only power up his next punch
    w: (K, u) => lane(K.wLen, u.r),
    e: (K, u) => [lane(K.eDash, u.r), cone(K.eLen, K.eDeg, K.eDash)],
    r: () => [] // the whole map, whoever is open
  },
  eon: { q: K => lane(K.qLen, K.qWide), w: K => lane(K.wLen, K.wWide), e: (K, u) => spot(K.eLen, u.r, { to: 1 }), r: K => lane(4000, K.rWide) },
  smokey: root.Jerry.aims({ q: K => [lane(K.qLen, K.qWide), { spot: K.qLen, min: K.qLen, r: K.qSpot }], w: K => spot(K.wLen, K.wSize), e: NOW, r: K => area(K.rSize) }), // his second kit: in jerry/q.js and so on
  snorkel: {
    q: K => lane(K.qLen, K.qWide),
    w: (K, u, w, c, two) => two ? spot(K.wFar, K.wSize) : area(K.wLen),
    e: K => lane(K.eLen, K.eWide),
    r: (K, u) => u.st > 0 ? lane(K.r3Len, 50) : cone(K.rLen, K.r1Wide) // the spray, then the sniper shot
  },
  nue: { q: (K, u) => lane(K.qLen, u.r), w: K => area(K.wSize), e: K => spot(K.eLen, K.eSize, { min: K.eMin }), r: K => spot(K.rLen, K.rWide) },
  gimbal: { q: NOW, w: (K, u) => lane(K.wLen, K.wWide / 2, root.Cast.LIST[u.key].look.near), e: NOW /* game.js has an aim of its own for it, see swingIt */, r: NOW },
  ike: {
    q: (K, u, w, c, two) => two ? 'now' : 'hold',
    w: (K, u, w, c, two) => two ? 'hold' : 'now',
    e: (K, u, w, c, two) => two ? ring(K.eFar) : lane(K.eDash, u.r),
    r: K => ring(K.rRange)
  },
  roamer: {
    q: K => cone(K.qLen, K.qDeg),
    w: (K, u, w, c, two) => two ? [area(K.wPit), ...spot(K.wFar, K.wPit)] : { reach: 0, shape: (x, y, a) => { const f = Math.atan2(a[1], a[0]); return [Array.from({ length: 60 }, (_, i) => { const b = i / 60 * Math.PI * 2, r = K.wSize * root.Cast.quakeEdge(b); return [x + Math.cos(f + b) * r, y + Math.sin(f + b) * r]; })]; } },
    e: (K, u, w, c, two) => two ? spot(K.eFar, 110) : again(w, u, 'e') ? 'now' : spot(K.eLen, u.r),
    r: K => ring(K.rRange)
  },
  drunk: { q: K => lane(K.qLen, K.qWide), w: K => ring(K.wRange), e: (K, u, w) => again(w, u, 'e') ? 'now' : lane(K.eLen, K.eWide), r: K => area(K.rSize) },
  boulder: {
    q: (K, u, w) => again(w, u, 'q') ? { spot: 1e5, r: 40 } : lane(K.qLen, K.qWide), // again: they all roll to the cursor
    w: K => ({ reach: K.wLen, shape: (x, y, a) => { const d = Math.min(a[2], K.wLen); return [root.Boulder.curveLine({ x: x + a[0] * d, y: y + a[1] * d, r: Math.max(1, K.wArc), fx: Math.atan2(a[1], a[0]) + Math.PI, fy: Math.min(360, K.wDeg) * Math.PI / 360, half: Math.max(1, K.wWide / 2) }).out]; } }),
    e: K => [ring(K.eDash), { spot: K.eDash, r: K.eLen, to: 1 }],
    r: K => spot(K.rLen, K.rOut, { inner: K.rIn })
  },
  tarot: {
    /* held and let go like without Shift, fx/tarot.js draws where it lands. In R a click places the next card */
    q: (K, u) => u.taR > 0 ? { reach: K.qLen, shape: (x, y, a) => { const d = Math.min(a[2], K.qLen); return [card({ x: x + a[0] * d, y: y + a[1] * d }, a, K.qDeep / 2, K.qWide / 2)]; } } : 'now',
    w: K => ring(K.wLen),
    e: K => spot(K.eLen, 45),
    r: NOW // the whole map, nothing to point at
  },
  crow: Object.fromEntries([...'qwer'].map(k => [k, (...a) => root.CrowParts[k].aim ? root.CrowParts[k].aim(...a) : 'now'])) // in crow/q.js and so on
};

const of = (w, u, k, c) => {
  if (k === 't') return spot(w.num.TRINKET.range, w.num.TRINKET.size); // the trinket, the same for everybody
  const f = KEYS[u.key] && KEYS[u.key][k];
  if (!f) return 'now';
  const K = u.def.kit, l = f(K, u, w, c, K.vKind === 2);
  if (typeof l === 'string') return l;
  const H = w.hook(u), t = H.target && H.target(u, k, c), all = [].concat(l);
  if (t) all.push({ pick: t });
  return all;
};

const BLUE = '#6fc8ff', WHITE = '#ffffff';
const draw = (pen, list, x, y, c) => {
  const dx = c.x - x, dy = c.y - y, l = Math.hypot(dx, dy) || 1, a = [dx / l, dy / l, l], face = Math.atan2(dy, dx);
  const P = (f, s) => [x + a[0] * f - a[1] * s, y + a[1] * f + a[0] * s];
  const body = (fill = .2) => { pen.fill(BLUE, fill); pen.st(BLUE, 2.5); };
  const reach = r => { if (r > 0) { pen.alpha = .8; pen.circ(x, y, r, 90); pen.st(BLUE, 3); pen.alpha = 1; } };
  for (const s of list) {
    if (s.ring) reach(s.ring);
    if (s.lane) { pen.poly([P(s.from, s.wide), P(s.from + s.lane, s.wide), P(s.from + s.lane, -s.wide), P(s.from, -s.wide)]); body(); }
    if (s.cone) { const [px, py] = P(s.from, 0), h = s.deg * Math.PI / 180; if (h >= Math.PI) pen.circ(px, py, s.cone, 72); else pen.wedge(px, py, s.cone, face - h, face + h, 24); body(); }
    if (s.area) { pen.circ(x, y, s.area, 72); body(.14); }
    if (s.spot) {
      const d = Math.max(s.min || 0, Math.min(l, s.spot)), [px, py] = P(d, 0);
      if (s.to) pen.line(x, y, px, py, BLUE, 3);
      pen.circ(px, py, s.r, 56); body();
      if (s.inner) { pen.circ(px, py, s.inner, 48); body(.25); }
    }
    if (s.shape) { reach(s.reach); for (const p of s.shape(x, y, a)) { pen.poly(p); /* a bent outline cannot be filled as a fan, so only four corners are */ if (p.length < 5) pen.fill(BLUE, .2); pen.st(BLUE, 3); } }
    if (s.pick && s.pick.x != null) { const t = s.pick; pen.circ(t.x, t.y, t.r + 22, 40); pen.fill(WHITE, .22); pen.st(WHITE, 4); }
  }
};

root.Aims = { KEYS, of, draw };
if (typeof module !== 'undefined') module.exports = root.Aims;
})(typeof window !== 'undefined' ? window : globalThis);
