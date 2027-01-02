'use strict';
/* Gimbal's model, built in code from the shapes in gfx.js, and the poses it can hold. Drawing only: nothing here changes the rules.
   The body is one recipe with bones: root (the chassis), four wheels, turret (turns around z), shoulder, elbow and wrist (bend around x).
   The six lenses are a second, small recipe in seven versions (0 to 6 lit), placed on the muzzle each frame, so every Gimbal can light his own.
   Lens i is the emitter the rules call i (ap in champs.js): 0 at the top, then round the ring, 60 degrees apart, centre empty.
   The model faces +y, z is up, +x is his right. One unit is one game unit. */
(root => {
const D = {
  wheelR: 24,
  track: 62,
  sprung: 45,
  shoulder: 92,
  upper: 104,
  fore: 104,
  head: 88, // the shoulder pivot is 92 above the street, over the turn axis
  ring: 19.5,
  lensR: 9,
  face: 83.3 // lenses: how far from the middle, how big, and how far in front of the wrist they sit (the muzzle rim ends at 88)
};
/* colours. Honey and ivory armour, a graphite spine, dark lenses that still read, cyan when lit */
const C = { h: '#e9a83c', h2: '#c98a2c', i: '#efe2c6', g: '#3d3f47', g2: '#2a2b31', m: '#1d1e23', off: '#24414c', bez: '#15161a', on: '#7ff4ff', core: '#e6ffff', eye0: '#2a0f12', eye: '#ff3a2e', eyeC: '#ffc9bd', hot: '#f2ffff', warm: '#c2fbff', dim: '#1d5e6a', mid: '#46a9b8', on2: '#93f7ff', on3: '#aef9ff', w1: '#a82a08', w2: '#ff8a1c', w3: '#fff0b8' };
// hot, warm, dim, mid: one lens firing (see lenses) // eye: the red targeting optic in the middle of the lenses
const RAD = Math.PI / 180;
const INK = { width: 2.6, color: '#17130f' };

/* parts helpers: X, Y, Z are the axis a round part runs along */
const cylY = (bone, at, r, h, c, n = 10, o = {}) => ({
  bone,
  s: 'cyl',
  at,
  r,
  h,
  n,
  rot: [-90, 0, 0],
  c,
  turn: 180 / n,
  ...o
});

/* ---------- the model. Shapes ---------- */
// i2, s: the sections inside the arm, worn ivory and bare steel
const C2 = { h: '#e6a940', h2: '#c58a33', i: '#eee0c4', g: '#47484f', g2: '#303137', m: '#222327', d: '#17171b', i2: '#cfc7b4', s: '#aeb4bd' };
/* a flat outline pushed along one axis. poly: points in the plane across that axis, as [a, b]:
   along x the plane is (y, z), along y it is (x, z), along z it is (x, y). rings: [where along the axis, scale a, scale b] */
const ROT = { x: [0, 90, 0], y: [-90, 0, 0], z: [0, 0, 0] };
const toLocal = (ax, a, b) => (ax === 'x' ? [-b, a] : ax === 'y' ? [a, -b] : [a, b]);

function prism(bone, ax, at, poly, rings, c, o = {}) {
  const P = poly.map(([a, b]) => toLocal(ax, a, b));
  const R = rings.map(([t, sa, sb]) => {
    sb = sb ?? sa;
    return ax === 'x' ? [t, sb, sa] : [t, sa, sb];
  });

  return { bone, s: 'prism', at, rot: ROT[ax], poly: P, rings: R, c, ...o };
}

/* a rectangle w by h with its corners cut by k */
const crect = (w, h, k) => {
  const W = w / 2;
  const H = h / 2;
  return [
    [-W + k, -H],
    [W - k, -H],
    [W, -H + k],
    [W, H - k],
    [W - k, H],
    [-W + k, H],
    [-W, H - k],
    [-W, -H + k]
  ];
};

/* a block with chamfered corners and bevelled ends: w by h across the axis, len along it, bevel b */
const slab = (bone, ax, at, w, h, len, k, b, c, o = {}) =>
  prism(
    bone,
    ax,
    at,
    crect(w, h, k),
    [
      [-len / 2, (w - 2 * b) / w, (h - 2 * b) / h],
      [-len / 2 + b, 1, 1],
      [len / 2 - b, 1, 1],
      [len / 2, (w - 2 * b) / w, (h - 2 * b) / h]
    ],
    c,
    o
  );

/* a plate from an outline in its own plane, thick t, with bevelled faces */
const plate = (bone, ax, at, poly, t, b, c, o = {}) => {
  const sz = Math.min(...[0, 1].map(k => Math.max(...poly.map(q => q[k])) - Math.min(...poly.map(q => q[k]))));
  const s = (sz - 2 * b) / sz;
  return prism(
    bone,
    ax,
    at,
    poly,
    [
      [-t / 2, s],
      [-t / 2 + b, 1],
      [t / 2 - b, 1],
      [t / 2, s]
    ],
    c,
    o
  );
};

/* a round thing along an axis, from rings [where, radius] */
const round = (bone, ax, at, rings, c, n = 12, o = {}) => ({
  bone,
  s: 'loft',
  n,
  turn: 180 / n,
  at,
  rot: ax === 'x' ? [0, 90, 0] : ax === 'y' ? [-90, 0, 0] : [0, 0, 0],
  loft: rings.map(([t, r]) => [t, r, r]),
  c,
  ...o
});

/* a joint cap along x: an ivory rim with a dark recessed centre. side: +1 faces +x */
const cap = (bone, x, y, z, r, side, c = 'i') => [
  round(
    bone,
    'x',
    [x, y, z],
    [
      [0, r],
      [3 * side, r],
      [5.5 * side, r - 4],
      [5.5 * side, r * .42],
      [3.5 * side, r * .42]
    ].map(([t, q]) => [t * 1, q]),
    c,
    14
  ),
  round(
    bone,
    'x',
    [x + 3.7 * side, y, z],
    [
      [-.3, r * .4],
      [.3, r * .4]
    ],
    'd',
    10
  )
];

/* one section of the telescope along y, from a to b: a w by h beam (k: how much of its corners is cut) with a dark rail
   down each side and a collar at its far end */
const section = (bone, a, b, z, [w, h, k = 2.5], c, rail) => [
  slab(bone, 'y', [0, (a + b) / 2, z], w, h, b - a, k, 1, c),
  ...[1, -1].map(sx => slab(bone, 'y', [(sx * w) / 2, (a + b) / 2, z], 1.6, h * .3, b - a - 6, .4, .3, rail)),
  slab(bone, 'y', [0, b - 4, z], w + 1.8, h + 1.8, 6, k + 1.5, 1, rail)
];

/* the arm's telescope: how far its parts slide when the two links are up and fo long. The sections come out one after
   the other's share, so each always stays a good way inside the one before it, up to LONG */
const LONG = 258;

const slide = (up, fo) => {
  const a = Math.max(0, up - D.upper);
  const b = Math.max(0, fo - D.fore);
  const y = v => [0, 0, 0, 0, v, 0];
  return { upA: y(a * .3), upB: y(a * .84), upE: y(a), foA: y(b * .45), foB: y(b * .9), foE: y(b) };
};

/* the arm held out for E so that the front of the head is exactly reach away from his middle: links as long as that
   takes, nearly straight. Nearer than the closed arm can lie flat, the elbow comes up instead. grow: how much bigger
   the head is drawn; the links are shorter by what it gains, so its front stays where it was */
const STRAIGHT = { sh: 4, el: -12, wr: 5 }; // a little up from the shoulder, so the sleeves clear the fenders

function held(reach, grow = 1) {
  const p = (STRAIGHT.sh + STRAIGHT.el + STRAIGHT.wr) * RAD;
  const w = reach - D.head * grow * Math.cos(p);
  const a = STRAIGHT.sh * RAD;
  const b = (STRAIGHT.sh + STRAIGHT.el) * RAD;
  const L = w / (Math.cos(a) + Math.cos(b));
  if (L >= D.upper) return { ...STRAIGHT, up: Math.min(L, LONG), fo: Math.min(L, LONG) };
  const U = D.upper;
  const v = U * (Math.sin(a) + Math.sin(b));
  const el = -Math.acos(Math.max(-1, Math.min(1, (w * w + v * v) / (2 * U * U) - 1)));
  const sh = Math.atan2(v, w) - el / 2;
  return { sh: sh / RAD, el: el / RAD, wr: (p - sh - el) / RAD, up: U, fo: U };
}

/* an eight sided housing along y with its corners cut into narrow bevels, so every edge has a face of its own to catch
   the light. rings: [where along y, from the middle to a flat side] */
const OCT = (() => {
  const e = Math.tan(22.5 * RAD) - .1;
  const P = [];
  for (let i = 0; i < 8; i++) {
    const c = Math.cos(i * 45 * RAD);
    const s = Math.sin(i * 45 * RAD);
    for (const k of [-e, e]) P.push([c - s * k, s + c * k]);
  }
  return P;
})();

const oct = (bone, rings, c, o = {}) => prism(bone, 'y', [0, 0, 0], OCT, rings, c, o);

/* the head and the sections inside the arm. A long narrow neck stands between the wrist and the housing, which widens toward the lenses. A dark groove parts it from the muzzle, and the rim stands 3 in front of the lenses, so they sit in a socket. The rim ends exactly at D.head.
   In R it opens (see open() below): bandB and bandF slide apart with their half of the middle, the armour lifts off on flapL, flapR and flapT, and muz draws back. What is inside is always there */
const HEAD = {
  core: [36, 36.8],
  stub: [20.5, 18.5],
  gland: [23, 21],
  upA: [18, 20, 4],
  upB: [14.5, 16, 3],
  foA: [20.5, 18.5, 4],
  foB: [16.5, 14.5, 3],
  fork: (sx, F) =>
    plate('foE', 'x', [sx * 16, F - 13, 0], [[-21, -6], [-11, -14], [11, -16], [21, -9], [21, 9], [11, 16], [-11, 14], [-21, 6]], 6, 2, 'h'), // drawn round its own middle: plate() shrinks its bevelled faces toward 0, 0, which would leave a jagged notch behind the wrist
  parts: () => [
    round('wrist', 'y', [0, 0, 0], [[2, 12.5], [34, 12.5]], 'g2', 12), // the neck, narrow enough to turn inside the fork
    round('wrist', 'y', [0, 0, 0], [[13.5, 17], [15, 20], [18.5, 20], [20, 17]], 'g', 12), // the flange, in front of the fork's ends. In R the housing slides back over it
    /* the core, seen in R only */
    round('wrist', 'y', [0, 0, 0], [[34, 31.5], [76, 31.5]], 'g2', 8),
    ...[36, 44, 54, 64].map(y => round('wrist', 'y', [0, y, 0], [[-2, 34], [2, 34]], 'g', 8)),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({
      bone: 'wrist',
      s: 'box',
      at: [Math.sin(((i + .5) * Math.PI) / 4) * 33, 53, Math.cos(((i + .5) * Math.PI) / 4) * 33],
      size: [6, 38, 5],
      rot: [0, (i + .5) * 45, 0],
      c: 'g'
    })),
    oct('bandB', [[22, 20.5], [23, 23], [26, 24.5], [27, 23]], 'h2'),
    oct('bandB', [[25, 21.5], [33, 36.4]], 'h'),
    oct('bandB', [[32, 36.5], [33.5, 39.5], [39, 40], [40.5, 38.2]], 'h'),
    oct('bandB', [[39, 37.6], [49.6, 37.8], [49.6, 33]], 'h2'),
    oct('bandF', [[49.4, 33], [49.4, 37.8], [61, 38]], 'h2'),
    oct('bandF', [[59.5, 38.4], [61, 41.6], [70.5, 42.4], [72.5, 40.4], [72.5, 38.6]], 'h', { cap: false }), // open in front: the muzzle draws back into it
    ...[1, -1].map(sx =>
      prism(
        sx > 0 ? 'flapR' : 'flapL',
        'x',
        [sx * 39.2, 49.5, 0],
        [[-12, -11], [-8, -14.5], [9, -16.5], [12.5, -13], [12.5, 13], [9, 16.5], [-8, 14.5], [-12, 11]],
        [
          [-2.4 * sx, .9, .92],
          [-.4 * sx, 1, 1],
          [1.6 * sx, 1, 1],
          [2.8 * sx, .84, .88]
        ],
        'i'
      )
    ),
    slab('flapT', 'y', [0, 49.5, 39.4], 23, 5.4, 25, 3, 1.8, 'h'),
    oct('muz', [[71, 38], [74.5, 38], [76, 41], [81.2, 41]], 'm'),
    oct('muz', [[80.4, 40], [80.4, 41.6], [85.2, 41.6], [88, 38.8], [88, 36.2], [86.8, 35.2], [84.4, 35.2]], 'g', { cap: false }), // the rim, its front bevel wide enough to show as a light edge at match zoom
    oct('muz', [[84.4, 35.2], [84.4, 33.4], [81, 32.4]], 'm', { cap: false }) // the step down to the lenses
  ]
};

function body() {
  const L = D.upper;
  const F = D.fore;
  const H = HEAD;
  /* fender outline in (y, z) around its wheel: low at the ends, a flat top, chamfered */
  const fender = front =>
    front
      ? [[-30, -10], [26, -10], [33, -2], [30, 8], [20, 13], [-22, 13], [-31, 4]]
      : [[-26, -10], [30, -10], [31, 4], [22, 13], [-20, 13], [-30, 8], [-33, -2]];
  const parts = [
    /* undercarriage: a dark recessed frame, with graphite skirts between the wheels */
    slab('root', 'y', [0, 0, 27], 50, 24, 138, 7, 4, 'g2'), // narrow, so a wheel turned sideways clears it
    slab('root', 'y', [44, 0, 34], 10, 22, 34, 3, 2, 'g'),
    slab('root', 'y', [-44, 0, 34], 10, 22, 34, 3, 2, 'g'),
    /* the deck between the fenders, and the rear block */
    slab('root', 'y', [0, -4, 52], 60, 22, 120, 8, 4, 'h'), // 60 wide (was 74), so the fenders turn clear of it
    slab('root', 'y', [0, -60, 50], 62, 30, 26, 7, 4, 'h'),
    /* the rear housing: a graphite box on top, its back face darker */
    slab('root', 'y', [0, -55, 72], 54, 18, 30, 5, 3, 'g'),
    slab('root', 'y', [0, -71.5, 71], 44, 11, 3, 3, 1, 'g2'),
    /* the ivory front bumper, standing out from the deck, corners cut */
    slab('root', 'y', [0, 66, 36], 62, 30, 20, 8, 4, 'i'),
    /* the stepped turret platform */
    round('root', 'z', [0, 0, 62], [[0, 50], [3, 54], [8, 54], [10, 50]], 'g2', 16),
    round('turret', 'z', [0, 0, 0], [[-6, 47], [3, 47], [5, 44], [9, 44], [11, 41]], 'g', 16)
  ];
  /* four swerve modules. Each steers on its own bone (steer..), with its fender and knuckle, and the wheel rolls inside it (wheel..).
     Hub spokes and a tread notch show the roll. A graphite arm joins each module to the hull */
  for (const w of ['FL', 'FR', 'BL', 'BR']) {
    const b = 'wheel' + w;
    const st = 'steer' + w;
    const sx = w[1] === 'L' ? -1 : 1;
    const front = w[0] === 'F';
    const yc = front ? 44 : -44;
    parts.push(
      round(b, 'x', [0, 0, 0], [[-11, 20], [-8.5, 25], [8.5, 25], [11, 20]], 'm', 14),
      round(
        b,
        'x',
        [sx * 11, 0, 0],
        [
          [0, 13],
          [sx * 2, 11]
        ],
        'g',
        10
      ),
      round(
        b,
        'x',
        [sx * 12.5, 0, 0],
        [
          [0, 5],
          [sx * 1.5, 4]
        ],
        'd',
        8
      ),
      ...[0, 1, 2].map(i => ({
        bone: b,
        s: 'box',
        at: [sx * 12.6, 0, 0],
        size: [1.5, 3.2, 21],
        rot: [i * 60, 0, 0],
        c: 'h2'
      })),
      /* a tread block, inside the tread's width so it never shows past the tire's sides */
      { bone: b, s: 'box', at: [0, 0, 24.4], size: [15, 7, 2.2], c: 'g2' },
      /* the fender is wider than the tire, so the tire stays inside it, and low enough for the turret base to pass over
         it in R */
      plate(
        st,
        'x',
        [0, 0, 22],
        fender(front).map(([y, z]) => [y * .85, -8 + ((z + 10) * 16) / 23]),
        28,
        2,
        'h'
      ),
      /* the steering knuckle on the turning axis, and the arm that joins it to the hull (link: they are meant to meet) */
      round(st, 'z', [0, 0, 32.5], [[0, 10.5], [3, 10.5], [4.5, 9]], 'g', 12, { link: 1 }),
      round(st, 'z', [0, 0, 36], [[0, 8], [13, 8], [15, 6.5]], 'g', 12, { link: 1 }),
      slab('root', 'x', [(sx * (D.track + 18)) / 2, yc, 68], 12, 8, D.track - 18, 2.5, 1.5, 'g2', { link: 1 })
    );
  } // the arm runs above the fenders to the post
  parts.push(
    /* the yoke: two shaped cheeks on the turret, ivory caps over the shoulder pivot */
    ...[1, -1].flatMap(sx => [
      plate('turret', 'x', [sx * 27, 0, 22], [[-22, -14], [22, -14], [27, -4], [27, 12], [17, 26], [-17, 26], [-27, 12], [-27, -4]], 12, 3, 'h'),
      ...cap('turret', sx * 33, 0, 26, 24, sx)
    ]),
    round('turret', 'x', [0, 0, 26], [[-21, 21], [21, 21]], 'g', 12),
    /* upper arm, along +y. Inside of the fold is -z. Broad yellow plates near the shoulder, a graphite spine between
       them, a piston on the inside */
    round('shoulder', 'x', [0, 0, 0], [[-20, 19], [20, 19]], 'g2', 12),
    /* it telescopes (E): the sleeve stays on the shoulder, the far end with the elbow's caps slides out (upE), and two
       sections that lie one inside the other in there follow (upA, upB). At rest it looks like one piece */
    slab('shoulder', 'y', [0, 35, 2], 20, 22, 62, 5, 3, 'g'),
    slab('upE', 'y', [0, (66 + L - 4) / 2, 2], 20, 22, L - 4 - 66, 5, 3, 'g'),
    slab('shoulder', 'y', [0, 41, 13], 30, 7, 46, 3, 2.5, 'h'),
    slab('upE', 'y', [0, (65 + L - 15) / 2, 13], 30, 7, L - 15 - 65, 3, 2.5, 'h'),
    ...[1, -1].flatMap(sx => [
      plate(
        'shoulder',
        'x',
        [sx * 15.5, 0, 0],
        [[-16, -18], [24, -23], [64, -20], [64, 18], [24, 22], [-16, 18], [-23, 0]],
        8,
        2.5,
        'h'
      ),
      plate(
        'upE',
        'x',
        [sx * 15.5, 0, 0],
        [
          [64, -20],
          [76, -19],
          [L + 15, -13],
          [L + 20, 0],
          [L + 15, 13],
          [76, 17],
          [64, 18]
        ],
        8,
        2.5,
        'h'
      ),
      ...cap('upE', sx * 19.5, L, 0, 18, sx)
    ]),
    round('shoulder', 'y', [0, 0, -17], [[14, 6], [60, 6]], 'g', 8),
    round('upA', 'y', [0, 0, -17], [[17, 3.2], [92, 3.2]], 'g2', 6), // the piston that pushes the first section
    ...section('upA', 6, 98, 2, H.upA, 'i2', 'g2'),
    ...section('upB', 6, 98, 2, H.upB, 's', 'g'),
    /* forearm: a graphite core, a tapered yellow shell on top, a rod underneath, and a fork with caps at the wrist */
    round('elbow', 'x', [0, 0, 0], [[-11, 16], [11, 16]], 'g2', 12),
    slab('elbow', 'y', [0, F / 2 - 4, -2], 24, 22, F - 22, 6, 3, 'g'),
    slab('foE', 'y', [0, 80, -2], ...H.stub, 28, 4, 2, 'g'),
    slab('foE', 'y', [0, 69, -2], ...H.gland, 6, 4, 1.2, 'g2'), // the stub the fork stands on, inside the core until it slides out
    ...section('foA', 9, 87, -2, H.foA, 'i2', 'g2'),
    ...section('foB', 9, 87, -2, H.foB, 's', 'g'),
    prism(
      'elbow',
      'y',
      [0, 0, 0],
      [[-19, 2], [19, 2], [23, 12], [16, 25], [-16, 25], [-23, 12]],
      [[8, .84], [13, 1], [62, 1], [82, .74]],
      'h'
    ),
    round('elbow', 'y', [0, 0, -13], [[12, 3.5], [84, 3.5]], 'g2', 6),
    ...[1, -1].flatMap(sx => [H.fork(sx, F), ...cap('foE', sx * 19, F, 0, 13, sx, 'g')]),
    /* wrist: a knuckle, then the head */
    round('wrist', 'x', [0, 0, 0], [[-13, 13], [13, 13]], 'g2', 10),
    ...H.parts()
  );
  const rec = {
    name: 'Gimbal',
    ink: INK,
    colors: C2,
    parts,
    bones: {
      base: [null, 0, 0, 0],
      root: ['base', 0, 0, 0],
      ...Object.fromEntries(
        ['FL', 'FR', 'BL', 'BR'].flatMap(w => [
          ['steer' + w, ['base', (w[1] === 'L' ? -1 : 1) * D.track, w[0] === 'F' ? 44 : -44, 25]],
          ['wheel' + w, ['steer' + w, 0, 0, 0]]
        ])
      ),
      turret: ['root', 0, 0, 66],
      shoulder: ['turret', 0, 0, D.shoulder - 66],
      elbow: ['shoulder', 0, L, 0],
      wrist: ['elbow', 0, F, 0],
      upA: ['shoulder', 0, 0, 0],
      upB: ['shoulder', 0, 0, 0],
      upE: ['shoulder', 0, 0, 0],
      foA: ['elbow', 0, 0, 0],
      foB: ['elbow', 0, 0, 0],
      foE: ['elbow', 0, 0, 0],
      ...Object.fromEntries(['bandB', 'bandF', 'flapL', 'flapR', 'flapT', 'muz'].map(b => [b, ['wrist', 0, 0, 0]]))
    }
  };
  return rec;
}

/* how far each part of the barrel has moved, for t from 0 (closed) to 1 (open). One after the other, overlapping: the armour lifts, the bands slide apart, the muzzle draws back. Each goes a little too far and settles.
   The same way back when it closes, so it can turn round at any moment */
const settle = x => {
  x = x < 0 ? 0 : x > 1 ? 1 : x;
  const u = 1 - x;
  return (
    1 -
    u * u * u * (1 + 2.2 * x * (1 - x) * 4 * (x > .5 ? -.28 : .1)) +
    (x > 0 && x < 1 ? .09 * Math.sin(Math.PI * x) * x : 0)
  );
};

const OPEN = { flap: [0, .55], band: [.16, .78], muz: [.34, 1] };

function open(t) {
  const g = k => settle((t - OPEN[k][0]) / (OPEN[k][1] - OPEN[k][0]));
  const f = g('flap');
  const b = g('band');
  const m = g('muz');
  const at = (x, y, z) => [0, 0, 0, x, y, z];
  return {
    bandB: at(0, -9 * b, 0),
    bandF: at(0, 9 * b, 0),
    flapL: at(-8 * f, -10 * b, 0),
    flapR: at(8 * f, -10 * b, 0),
    flapT: at(0, -10 * b, 7 * f),
    muz: at(0, -7 * m + 3 * b, 0)
  };
}

/* the light inside: rings and slots on the core, seen only through the gap between the bands. col, core: its colours.
   Placed like the lenses, on their ring, so it sits behind it */
function inner(col, core) {
  const [ra, rb] = HEAD.core;
  const at = y => y - D.face;
  const parts = [
    cylY('root', [0, at(40.5), 0], ra, 3.4, 'a', 12),
    cylY('root', [0, at(47.5), 0], rb, 3.2, 'b', 12),
    cylY('root', [0, at(54.5), 0], ra, 3.4, 'a', 12)
  ];
  return { name: 'Gimbal core', bones: { root: [null, 0, 0, 0] }, colors: { a: col, b: core }, parts };
}

const POSES = {
  idle: { yaw: 0, sh: 118, el: -133, wr: 19, up: D.upper, fo: D.fore, drop: 0 },
  aim: { yaw: 0, sh: 45, el: -65, wr: 20, up: D.upper, fo: D.fore, drop: 0 },
  e: { yaw: 0, ...held(440), drop: 0 },
  r: { yaw: 0, sh: 34, el: -70, wr: 40, up: D.upper, fo: D.fore, drop: -6 } // sinks 6 on its springs (was 10), so the turret base stays clear of the fenders
};

/* the lenses, as one ring. lit: how many are on, lens 0 first. eye: the small red optic in the middle is lit (he is tracking an enemy).
   The optic sits back from the lens faces in its own dark socket */
/* sel, state: one lens in another state while it fires: warm (winding up), hot (the discharge), dim, then mid (recovering) */
/* spec: optional, each lens's own state (off, on, on2 and on3 brighter with more emitters, hot, warm, mid, dim), from
   the effects in world.js. Without it: lit lenses on, one lens sel in state */
function lenses(lit, eye, sel = -1, state = null, spec = null) {
  const parts = [
    cylY('root', [0, -.5, 0], 5.2, 2.4, 'bez', 10),
    cylY('root', [0, .85, 0], 3.3, .4, eye ? 'eye' : 'eye0', 10),
    ...(eye ? [cylY('root', [0, 1.1, 0], 1.3, .2, 'eyeC', 8)] : [])
  ];
  for (let i = 0; i < 6; i++) {
    const a = i * 60 * RAD;
    const x = Math.sin(a) * D.ring;
    const z = Math.cos(a) * D.ring;
    const on = i < lit;
    const st = spec ? spec[i] : i === sel ? state : null;
    const face = st || (on ? 'on' : 'off');
    const hasCore = st
      ? st === 'w2' || st === 'w3' || st === 'hot' || st === 'warm' || st === 'on' || st === 'on2' || st === 'on3'
      : on;
    parts.push(
      cylY('root', [x, -.5, z], D.lensR + 2.5, 2.4, 'bez', 10),
      cylY('root', [x, .9, z], D.lensR, 1.6, face, 10),
      ...(hasCore
        ? [
            cylY(
              'root',
              [x, 1.9, z],
              D.lensR * (st === 'on3' ? .5 : .42),
              .6,
              st === 'hot' || st === 'on3' || st === 'w3' ? 'hot' : st === 'w2' ? 'w3' : 'core',
              8
            )
          ]
        : [])
    );
  }
  return { name: 'Gimbal lenses', bones: { root: [null, 0, 0, 0] }, colors: C, parts };
}

/* where each lens sits on the ring, in the ring's own space (x right, z up) */
const LENS = Array.from({ length: 6 }, (_, i) => [Math.sin(i * 60 * RAD) * D.ring, Math.cos(i * 60 * RAD) * D.ring]);

/* poses: turn of the turret (degrees, + to his left), shoulder angle from flat (+ is up), elbow and wrist bends, and the two arm lengths.
   E is the arm held out (see held()), as far as E's reach. R is low and braced: the hull sinks on its wheels */
/* a pose as bone turns for gfx.js. Lengths move the next pivot along the link, nothing is stretched */
const bones = p => ({
  root: [0, 0, 0, 0, 0, p.drop],
  turret: [0, 0, p.yaw, 0, 0, 0],
  shoulder: [p.sh, 0, 0, 0, 0, 0],
  elbow: [p.el, 0, 0, 0, p.up - D.upper, 0],
  wrist: [p.wr, 0, 0, 0, p.fo - D.fore, 0],
  ...slide(p.up, p.fo)
});

/* where the muzzle and each lens are in the world. x, y: where he stands. face: the model's turn as world.js gives it (faceOf) */
function rig(p, x, y, z, face) {
  // forward and right on the street
  const yaw = face + p.yaw * RAD;
  const fx = -Math.sin(yaw);
  const fy = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const ry = Math.sin(yaw);
  const a1 = p.sh * RAD;
  const a2 = a1 + p.el * RAD;
  const a3 = a2 + p.wr * RAD;
  const sz = z + D.shoulder + p.drop;
  const ex = p.up * Math.cos(a1);
  const ez = sz + p.up * Math.sin(a1);
  const wx = ex + p.fo * Math.cos(a2);
  const wz = ez + p.fo * Math.sin(a2);
  const along = (d, h) => [x + fx * d, y + fy * d, h];
  const hc = Math.cos(a3);
  const hs = Math.sin(a3);
  const ring = along(wx + D.face * hc, wz + D.face * hs);
  const dir = [fx * hc, fy * hc, hs];
  const up = [-fx * hs, -fy * hs, hc];
  const ap = LENS.map(([lx, lz]) => ({
    x: ring[0] + rx * lx + up[0] * lz,
    y: ring[1] + ry * lx + up[1] * lz,
    z: ring[2] + up[2] * lz,
    dir
  }));
  return {
    yaw,
    pitch: a3,
    ring,
    dir,
    ap,
    muzzle: along(wx + D.head * hc, wz + D.head * hs),
    elbow: along(ex, ez),
    wrist: along(wx, wz),
    reach: p.up + p.fo + D.head
  };
}

/* ---------- motion (stage 2B). Client side and cosmetic: nothing here touches the rules ----------
   Every picture: the chassis steers after where he really goes, the arm is solved by IK to put the muzzle on a target point,
   and that point is moved by springs in the world, so when he fights the muzzle holds still while the chassis moves under it.
   All the feel is in ANIM. Frequencies are in turns a second (Hz), damping 1 means no overshoot */
const ANIM = {
  size: .88, // how big he is drawn, 1 is as he was made. Only his looks: how far he reaches and shoots are rules, so a smaller Gimbal slides his arm out further for the same spot
  on: 1,
  idle: 1,
  stab: 1,
  debug: 0,
  stabHz: 2.4,
  stabZeta: .85,
  stabMax: 70, // how the muzzle holds its place in the world while the chassis moves
  aimHz0: 4,
  aimHz6: 8.5, // sideways tracking at 0 and 6 emitters: tighter when charged
  followHz: 5,
  followZeta: .9, // out of combat the head follows the chassis more closely
  kick: 40,
  kickUp: .3,
  kickSide: .1,
  kickPitch: 9,
  kickZeta: .5,
  settle: .55, // recoil: units back, share up and sideways, degrees up, settle in this share of the time between shots
  kickQ: 1.6, // Q's shot kicks this much harder
  kickIn: .1,
  kickRise: 0,
  kickHold: 0,
  kickBack: .1,
  kickOver: .1, // share aimed at the shoulder (folds the elbow), seconds to full compression, seconds held, seconds back, overshoot
  kickMax: 60,
  recoil: 'a', // kicks that pile up are softly held under this; the preset in use
  qHold: .07,
  qIn: .45,
  qHull: 1.2, // Q: seconds held compressed, share folding the elbow, degrees the hull rocks (more with more emitters used)
  rKick: 1.2,
  rHull: .4, // R's lasers: a braced, controlled kick, a little stronger, and the hull rocks this many degrees
  ioHz: 4.5,
  aimRate: 600,
  backRate: 300,
  retain: .35,
  returnHz: 2.4,
  switchHz: 9,
  switchZeta: .72,
  combatIn: 2.6,
  combatOut: 1.2, // follow through after E, seconds the head keeps its last aim, returning, switching targets, into and out of fights
  /* swerve drive. Looks only: the game still moves him at once in any direction */
  steerTime: .08, // seconds a module takes to steer 90 degrees
  steerHold: 12,
  steerHyst: 15, // below this wheel speed a module keeps its angle; degrees past 90 before it picks the other way round
  hdHz: .45,
  hdTravel: 1.2,
  hdSustain: 200, // chassis heading out of fights: spring, seconds of travel it averages, average speed that counts as going somewhere
  hdFight: .3,
  hdBand: 15,
  hdRate: 150, // in a fight it turns slowly toward the target, letting this many degrees go; most degrees a second it ever turns
  turretHz: 2.6, // out of fights the turret turns toward where he goes
  susp: 1,
  suspHz: 2.4,
  suspZeta: .45,
  suspMax: 3.5, // suspension: strength, spring, the most degrees the hull leans
  rOpen: .3, // R: seconds the barrel takes to open and close
  rDrop: 6,
  rBrace: .4, // R: how far the hull sinks, and the share of its lean it keeps (braced)
  hold: 2.6, // blend into combat, and seconds he keeps tracking after the last shot
  idleHz: 3.2, // idle glances
  /* the longer reach: the arm follows what the rules say he has earned (I.ext), nothing here adds to it. exHz: how closely, exBack: how fast it comes home when the lock ends, exLink: the share of it each link slides out (more bends the elbow more), exUp: the head rises this much at 125,
     exRoom: the head never comes nearer to the target than this, less what sticks out in front of the wrist: the muzzle stops about 70 before their body, so he shoots and never pokes, exHull: degrees the hull leans back against the long arm */
  exHz: 7,
  exBack: 2.4,
  exLink: .5,
  exUp: 6,
  exRoom: 180,
  exHull: 1.1,
  /* his range starts at his head, so he reaches out with it: the further away the target, the further out the muzzle, from outFrom of the way to the edge of his range on, all the way (I.head, a rule: pHead) from outTo on.
     Beyond the edge he keeps it out while he drives in, up to outEnd, and has it back at outOff. outHz: how fast it goes out: it has to be there when the first shot leaves, a fifth of a second after the click. outBack: how fast it comes back */
  outFrom: .5,
  outTo: .92,
  outEnd: 1.3,
  outOff: 1.8,
  outHz: 6,
  outBack: 2.4,
  /* close range (stage 2B.2): inside closeFar the arm rises and looks down at the target, fully by closeNear. The barrel tips from closeMax to closeMin degrees below level,
     the muzzle hovers closeStand back along it from the torso (closeLow below the aim point), closeHz how fast it changes, closeR how much of it R keeps, R's long low arm comes in between rFar and rNear, by rIn more at the end, so the head does not cover somebody near, and under yawHold the aim keeps its last turn */
  /* W: he rises up over the street like something surveying it before a cut, then draws the laser. Muzzle out from his
     middle and above the street, at the start and at the end of the strip; how hard the laser pushes it back while it
     runs, how much it shivers, degrees the hull leans from it */
  wOut0: 62,
  wOut1: 214,
  wUp0: 178,
  wUp1: 206,
  wPush: 11,
  wShake: 1.3,
  wHull: 1.3,
  wHigh: 0,
  wRise: 5,
  wSh: 1.35,
  wEl: 1.05, // units higher or lower than that for all of it; how far the hull rises on its springs; how fast shoulder and elbow get there (more is sooner). The wrist does not wait for them: it aims by itself
  /* E, the paddle: how far the head is drawn in while he turns (shoulder, elbow, wrist, degrees), degrees he winds back past the edge, how far through the wind up the arm stays drawn in before it snaps out, degrees the wrist trails behind as the arm shoots out,
     degrees the hull leans against it, when the upper arm and the forearm slide out (shares of the wind up), degrees the hull rocks as they lock and as the swing stops (all of these grow with the reach), how fast the chassis helps turning (Hz, most degrees a second), degrees the hull rocks when it hits somebody.
     eSwell: how much bigger the head is while it can hurt. It grows as the forearm slides out and shrinks as it slides back; its front stays on E's reach */
  eTuck: [118, -152, 34],
  eBack: 26,
  eCock: 14,
  eSnap: .58,
  eWhip: 16,
  eHull: 2.4,
  eLong: [.4, .92, .5, 1],
  eClunk: .7,
  eStop: 1.1,
  eTurn: 1.5,
  eTurnMax: 420,
  eHit: 1.6,
  eSwell: .07,
  /* Recall: seconds folding up and shooting up, seconds and degrees of each stop of the head, seconds of the stretch at the end, how deep it nods, how far each link slides out,
     and shoulder, elbow and wrist folded, up and at the very end */
  cFold: .32,
  cRise: .34,
  cStop: .85,
  cStep: 75,
  cGo: .5,
  cNod: 24,
  cLong: 34,
  cIn: [132, -166, 20],
  cOut: [104, -34, -52],
  cEnd: [93, -8, -4],
  closeNear: 80,
  closeFar: 300,
  closeMax: 30,
  closeMin: 84,
  closeStand: 120,
  closeStand0: 60,
  closeLow: 30,
  closeHz: 3.5,
  closeR: 1,
  rNear: 260,
  rFar: 460,
  rIn: 26,
  yawHold: 40,
  closeSpare: 14
};

const smooth = (e0, e1, x) => {
  const t = cl((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const TAU = Math.PI * 2;
const wrapA = a => {
  a = (a + Math.PI) % TAU;
  return a < 0 ? a + TAU - Math.PI : a - Math.PI;
};
const mix = (a, b, k) => a + (b - a) * k;
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

/* a damped spring, solved exactly for one step, so it moves the same at any frame rate. x is the distance from where it
   wants to be, v its speed */
function spr(x, v, hz, z, dt) {
  if (!(dt > 0)) return [x, v];
  const w = TAU * hz;
  if (z >= .999) {
    const e = Math.exp(-w * dt);
    const c = v + w * x;
    return [(x + c * dt) * e, (v - w * c * dt) * e];
  }
  const wd = w * Math.sqrt(1 - z * z);
  const e = Math.exp(-z * w * dt);
  const co = Math.cos(wd * dt);
  const si = Math.sin(wd * dt);
  const B = (v + z * w * x) / wd;
  return [e * (x * co + B * si), e * (-z * w * (x * co + B * si) + wd * (B * co - x * si))];
}

/* the same spring chasing a point that moves in a straight line through the step. x: distance from where the point was at the start,
   v: speed, vt: the point's speed. Returns the distance from where the point is at the end, and the speed */
function sprM(x, v, vt, hz, z, dt) {
  if (!(dt > 0)) return [x, v];
  const ss = (-2 * z * vt) / (TAU * hz);
  const [f, fv] = spr(x - ss, v - vt, hz, z, dt);
  return [f + ss, fv + vt];
}

/* how far a spring started with speed 1 goes before it turns back: to make a kick of a set size at any stiffness */
const reachOf = (hz, z) => {
  const w = TAU * hz;
  const s = Math.sqrt(1 - z * z);
  const th = Math.atan2(s, z);
  return Math.exp((-z * th) / s) / w;
};

/* 3 by 3 turns and frames, for the arm */
const Rx = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};

const Ry = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};

const Rz = a => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};

// A times B, both 3 by 3, row after row. Written out: it runs dozens of times for every Gimbal in every picture
const mm = (A, B) => [
  A[0] * B[0] + A[1] * B[3] + A[2] * B[6],
  A[0] * B[1] + A[1] * B[4] + A[2] * B[7],
  A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
  A[3] * B[0] + A[4] * B[3] + A[5] * B[6],
  A[3] * B[1] + A[4] * B[4] + A[5] * B[7],
  A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
  A[6] * B[0] + A[7] * B[3] + A[8] * B[6],
  A[6] * B[1] + A[7] * B[4] + A[8] * B[7],
  A[6] * B[2] + A[7] * B[5] + A[8] * B[8]
];

const mv = (A, p) => [
  A[0] * p[0] + A[1] * p[1] + A[2] * p[2],
  A[3] * p[0] + A[4] * p[1] + A[5] * p[2],
  A[6] * p[0] + A[7] * p[1] + A[8] * p[2]
];

const tv = (A, p) => [
  A[0] * p[0] + A[3] * p[1] + A[6] * p[2],
  A[1] * p[0] + A[4] * p[1] + A[7] * p[2],
  A[2] * p[0] + A[5] * p[1] + A[8] * p[2]
];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const child = (f, R, t) => ({ R: mm(f.R, R), t: add(f.t, mv(f.R, t)) });
/* the hull leans about a point D.sprung above the street, not about the street: where the hull bone goes for a lean S */
const sprungAt = (S, drop) => {
  const h = D.sprung;
  return [-S[2] * h, -S[5] * h, drop + h - S[8] * h];
};

/* the whole chain, as gfx.js builds it: the object turned to hd, the hull (sinks by drop, tips by pitch and roll),
   turret, shoulder, elbow, wrist */
// the hull on its springs, for him standing at x, y, z
const hullOf = (q, x, y, z) => {
  const lean = mm(Ry(q.roll), Rx(q.pitch));
  return child({ R: Rz(q.hd), t: [x, y, z] }, lean, sprungAt(lean, q.drop));
};

function chain(q, x, y, z) {
  const root = hullOf(q, x, y, z);
  const tur = child(root, Rz(q.yaw), [0, 0, 66]);

  const sh = child(tur, Rx(q.sh), [0, 0, D.shoulder - 66]);
  const el = child(sh, Rx(q.el), [0, q.up, 0]);
  const wr = child(el, Rx(q.wr), [0, q.fo, 0]);
  if (q.grow) wr.R = wr.R.map(v => v * q.grow); // the head drawn bigger, from the wrist (E)
  return { root, tur, sh, el, wr };
}

/* where everything is, from the joints: the same answer rig() gives for held poses, plus the hull's tilt */
function rigOf(q, x, y, z) {
  const c = chain(q, x, y, z);
  const W = c.wr;
  const at = p => add(W.t, mv(W.R, p));
  const g = q.grow || 1;
  const dir = [W.R[1] / g, W.R[4] / g, W.R[7] / g];

  const ring = at([0, D.face, 0]);
  const ap = LENS.map(([lx, lz]) => {
    const p = at([lx, D.face, lz]);
    return { x: p[0], y: p[1], z: p[2], dir };
  });

  return {
    yaw: q.hd + q.yaw,
    pitch: q.sh + q.el + q.wr,
    ring,
    dir,
    ap,
    muzzle: at([0, D.head, 0]),
    shoulder: c.sh.t,
    elbow: c.el.t,
    wrist: W.t,
    grow: g,
    reach: q.up + q.fo + D.head * g
  };
}

/* the same places when the whole model is drawn bigger, squashed or tipped over, as it is for a moment when somebody
   hits him (scale, squash and lean of an item, see frame() in gfx.js). Without this the lenses and every effect would
   come off his head then. x, y, z: where he stands. A new one: the springs go on from the old */
function leant(r, x, y, z, scale = 1, squash = 0, lean = null) {
  const w = (lean && lean[2]) || 0;
  if (scale === 1 && !squash && !w) return r;
  const l = w ? Math.hypot(lean[0], lean[1]) || 1 : 1;
  const ax = w ? -lean[1] / l : 0;
  const ay = w ? lean[0] / l : 0;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const h = scale * (1 + squash);
  const v = scale * (1 - squash);

  const turn = p => {
    const a = p[0] * h;
    const b = p[1] * h;
    const d = p[2] * v;
    const k = (ax * a + ay * b) * (1 - c);
    return [a * c + ay * d * s + ax * k, b * c - ax * d * s + ay * k, d * c + (ax * b - ay * a) * s];
  };
  const at = p => {
    const q = turn([p[0] - x, p[1] - y, p[2] - z]);
    return [q[0] + x, q[1] + y, q[2] + z];
  };

  const e = turn(r.dir);
  const n = Math.hypot(...e) || 1;
  const dir = e.map(q => q / n);
  return {
    ...r,
    dir,
    ring: at(r.ring),
    muzzle: at(r.muzzle),
    shoulder: r.shoulder && at(r.shoulder), // a held pose (rig) does not say all of them
    elbow: r.elbow && at(r.elbow),
    wrist: r.wrist && at(r.wrist),
    ap: r.ap.map(q => {
      const p = at([q.x, q.y, q.z]);
      return { x: p[0], y: p[1], z: p[2], dir };
    })
  };
}

/* plane coordinates of a held pose: how far forward and up from the shoulder the muzzle is, and the barrel's angle */
const hvOf = (sh, el, wr, L1 = D.upper, L2 = D.fore) => {
  const a1 = sh * RAD;
  const a2 = a1 + el * RAD;
  const a3 = a2 + wr * RAD;
  return {
    h: L1 * Math.cos(a1) + L2 * Math.cos(a2) + D.head * Math.cos(a3),
    v: L1 * Math.sin(a1) + L2 * Math.sin(a2) + D.head * Math.sin(a3),
    p: a3
  };
};

const RELAX = hvOf(118, -133, 19);
const READY0 = hvOf(100, -120, 20);
const READY6 = hvOf(74, -102, 28);
const LOW = hvOf(30, -57, 24);
// the wrist folds down further than up: the head can look straight down at a target under the raised arm (stage 2B.2)
const LIM = { sh: [-25 * RAD, 165 * RAD], el: [-172 * RAD, -6 * RAD], wr: [-112 * RAD, 95 * RAD] };

/* close range: where the muzzle hovers over a target hT forward and vT up from the shoulder. The steepest barrel (from ph toward closeMax) and then the
   longest stand-off along it (closeStand down to closeStand0) that the two links reach with every joint inside its limits, closeSpare degrees kept for recoil */
function hover(hT, vT, ph, L1, L2) {
  const A = ANIM;
  const sp = A.closeSpare * RAD;
  const far = L1 + L2 - 1;
  const near = Math.abs(L1 - L2) + 45;
  for (let p = ph; p >= A.closeMax * RAD - 1e-6; p -= 3 * RAD) {
    const c = Math.cos(p);
    const sn = Math.sin(p);
    for (let st = A.closeStand; st >= A.closeStand0; st -= 5) {
      const h = Math.max(70, hT - st * c);
      const v = vT + st * sn;
      const wx = h - D.head * c;
      const wz = v + D.head * sn;
      const d = Math.hypot(wx, wz);

      if (d > far || d < near) continue;
      const el = -Math.acos(cl((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
      if (el < LIM.el[0] + sp || el > LIM.el[1] - sp) continue;

      const sh = Math.atan2(wz, wx) - Math.atan2(L2 * Math.sin(el), L1 + L2 * Math.cos(el));
      const wr = -p - sh - el;
      if (sh < LIM.sh[0] + sp || sh > LIM.sh[1] - sp || wr < LIM.wr[0] + sp || wr > LIM.wr[1] - sp) {
        continue;
      }
      return { h, v, p: -p, st };
    }
  }
  return null;
}

/* IK. M: where the muzzle should be, in the world. pitch: the barrel's angle up from level. q: the hull (hd, pitch, roll, drop) and the last turret turn.
   The turret turns to face M, then the wrist is put 88 behind M along the barrel and the two links reach it with the elbow folded up, as in idle.
   Out of reach: the wrist is pulled back into reach (the muzzle stops short). Too close to the turret's axis: pushed out, so the turn never spins */
function solve(q, M, pitch, x, y, z) {
  const root = hullOf(q, x, y, z);
  const p = tv(root.R, [M[0] - root.t[0], M[1] - root.t[1], M[2] - root.t[2]]); // the muzzle, seen from the hull
  let h = Math.hypot(p[0], p[1]);
  let yaw = q.yaw;
  // reaching up high and looking down folds the wrist further than anything else
  const wrLo = q.tall ? -138 * RAD : LIM.wr[0];
  if (h > 1e-6) yaw = q.yaw + wrapA(Math.atan2(-p[0], p[1]) - q.yaw);
  h = Math.max(h, q.tall ? 40 : 70);
  const v = p[2] - D.shoulder;
  let wx = h - D.head * Math.cos(pitch);
  let wz = v - D.head * Math.sin(pitch);
  const L1 = q.up;
  const L2 = q.fo;
  const far = L1 + L2 - 1;
  const near = Math.abs(L1 - L2) + 45;

  let d = Math.hypot(wx, wz);
  if (d > far || d < near) {
    const k = cl(d, near, far) / (d || 1);
    if (d < 1e-6) {
      wx = near;
      wz = 0;
    } else {
      wx *= k;
      wz *= k;
    }
    d = Math.hypot(wx, wz);
  }

  let el = -Math.acos(cl((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
  el = cl(el, ...LIM.el);
  let sh = Math.atan2(wz, wx) - Math.atan2(L2 * Math.sin(el), L1 + L2 * Math.cos(el));
  sh = cl(sh, ...LIM.sh);
  const wr = cl(pitch - sh - el, wrLo, LIM.wr[1]);
  return { yaw, sh, el, wr };
}

/* deterministic numbers from a seed, for idle timing and the variety between shots */
const hash = n => {
  n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};

const seedOf = id => {
  let h = 7;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};

const Z3 = () => [0, 0, 0];
function make(id) {
  return { seed: seedOf(id), reset: 1, shots: 0, kicks: [] };
}

function start(a, I) {
  Object.assign(a, {
    reset: 0,
    x: I.x,
    y: I.y,
    vel: [0, 0],
    acc: [0, 0],
    hd: I.face,
    hdV: 0,
    trav: [0, 0],
    tY: I.face,
    tYV: 0,
    mods: [0, 1, 2, 3].map(() => ({ s: 0, goal: 0, f: 0, roll: 0 })),
    pitch: 0,
    pitchV: 0,
    roll: 0,
    rollV: 0,
    drop: 0,
    dropV: 0,
    k: (I.lit || 0) / 6,
    kV: 0,
    c: I.tgt ? 1 : 0,
    cV: 0,
    rw: I.sen > 0 ? 1 : 0,
    rwV: 0,
    yaw: 0,
    P: null,
    PV: Z3(),
    r: Z3(),
    rV: Z3(),
    rho: 0,
    rhoV: 0,
    look: 0,
    lookV: 0,
    lean: 0,
    leanV: 0,
    tilt: 0,
    tiltV: 0,
    kicks: [],
    eRun: null, // a swing he was in the middle of, and which one: both belong to the life before
    eLock: I.act && I.act.id === a.eLock ? a.eLock : null, // a Blink in the middle of a swing: the arm is locked already
    lastFire: -9,
    Pw0: null,
    osc: [],
    aimY: null,
    aimYV: 0,
    lastAim: null,
    lostT: 9,
    wantPrev: null,
    io: { yaw: 0, sh: 0, el: 0, wr: 0, up: 0, fo: 0, grow: 0 },
    ioV: { yaw: 0, sh: 0, el: 0, wr: 0, up: 0, fo: 0, grow: 0 },
    ioHz: null,
    mode: '',
    lq: null,
    lv: { yaw: 0, sh: 0, el: 0, wr: 0, up: 0, fo: 0, grow: 0 },
    lean2: [0, 0],
    ex: 0,
    exV: 0,
    rn: null,
    rnV: 0,
    far: null,
    farV: 0,
    rise: 0,
    riseV: 0,
    idle: {
      ph: 'rest',
      t: 0,
      dur: 1.5 + 2 * hash(a.seed + 1),
      n: 0,
      look: 0,
      lean: 0,
      tilt: 0,
      hz: ANIM.idleHz,
      z: .8
    }
  });
}

/* the idle mind: long stillness, then something to one side catches his eye, he turns to it, leans in, holds, and settles back */
function idleMind(a, dt, quiet) {
  const m = a.idle;
  const r = i => hash(a.seed + m.n * 17 + i);
  if (!quiet) {
    Object.assign(m, {
      ph: 'rest',
      t: 0,
      dur: 1.2 + 1.5 * r(1),
      look: 0,
      lean: 0,
      tilt: 0,
      hz: ANIM.idleHz * 1.3,
      z: .9
    });
    return;
  }

  m.t += dt;
  if (m.t < m.dur) return;
  m.t = 0;
  m.n++;

  if (m.ph === 'rest') {
    const side = r(2) < .5 ? -1 : 1;
    Object.assign(m, {
      ph: 'notice',
      dur: .35 + .5 * r(3),
      look: side * (22 + 40 * r(4)),
      lean: 0,
      tilt: 6 * r(5) - 2,
      hz: ANIM.idleHz * 1.6,
      z: .75
    });
  } else if (m.ph === 'notice') {
    if (r(6) < .72) {
      Object.assign(m, {
        ph: 'look',
        dur: .9 + 1.8 * r(7),
        look: m.look * (.85 + .3 * r(8)),
        lean: 9 + 13 * r(9),
        tilt: -10 + 14 * r(10),
        hz: ANIM.idleHz * .7,
        z: .85
      });
    } else {
      Object.assign(m, { ph: 'back', dur: .8, look: 0, lean: 0, tilt: 0, hz: ANIM.idleHz, z: .5 });
    }
  } else if (m.ph === 'look') {
    if (r(11) < .3) {
      Object.assign(m, {
        ph: 'look',
        dur: .7 + r(12),
        look: m.look + (r(13) - .5) * 24,
        lean: m.lean + 4,
        tilt: m.tilt + (r(14) - .5) * 8,
        hz: ANIM.idleHz * 1.2,
        z: .8
      });
    } else {
      Object.assign(m, { ph: 'back', dur: .9, look: 0, lean: 0, tilt: 0, hz: ANIM.idleHz * .9, z: .5 });
    }
  } else {
    Object.assign(m, { ph: 'rest', dur: 2.6 + 5.5 * r(15), look: 0, lean: 0, tilt: 0, hz: ANIM.idleHz, z: .8 });
  }
}

/* W: the arm draws back while it charges (d seconds), then the release kicks like a smaller Q */
function charge(a, d, now) {
  if (a.reset || !a.rig) return;
  a.kicks.push({ charge: 1, d, n: ++a.shots, t: now });
}
/* a charge that never fires (W interrupted): its pull back lets go and settles, with no kick */
function drop(a, now) {
  if (!a.osc) return;
  for (const c of a.osc) if (c.charge) c.rel = Math.min(c.rel, Math.max(0, now - c.t0));
}
function release(a, now) {
  if (a.reset || !a.rig) return;
  a.kicks.push({ w: 1, n: ++a.shots, t: now });
}

/* a basic attack left (the event gimbalshot). Returns the lens it left from, where it was before the kick. Two within 30 ms of each other
   with the same target and kind are one shot seen twice */
function fire(a, e, now) {
  if (a.reset || !a.rig) return null;
  const key = (e.emp ? 'q' : 'b') + (e.t && e.t.id != null ? e.t.id : e.t);
  if (a.lastKey === key && now - a.lastFire < .03) return a.fired;
  a.lastKey = key;

  a.lastFire = now;
  a.shots++;

  const L = a.rig.ap[Math.max(0, Math.min(5, e.ap || 0))];
  a.fired = { i: e.ap || 0, x: L.x, y: L.y, z: L.z, dir: a.rig.dir.slice(), t: now, emp: !!e.emp, mode: e.mode };
  a.kicks.push({
    emp: !!e.emp,
    used: e.used || 0,
    n: a.shots,
    t: now,
    laser: !!e.laser || e.mode === 'laser',
    gain: e.gain ?? 1
  });
  return a.fired;
}

/* speed from where he really is. mx, my: how far he came since the last picture. It is filtered by a spring, whose own
   speed is the acceleration: smooth, and the same at any frame rate */
function travel(a, I, mx, my, dt) {
  if (dt > 0) {
    for (let i = 0; i < 2; i++) {
      const vm = (i ? my : mx) / dt;
      let e;
      [e, a.acc[i]] = spr(a.vel[i] - vm, a.acc[i], 6, 1, dt);
      a.vel[i] = vm + e;
    }
  }

  a.x = I.x;
  a.y = I.y;
}

/* the chassis heading is its own: it follows travel that lasts, or turns slowly toward a target in a fight. Brief
   moves and reversals leave it. Gives back how far he turned */
function heading(a, I, mx, my, paddle, dt) {
  const A = ANIM;
  const fight = !!I.tgt;
  if (dt > 0) {
    const kT = 1 - Math.exp(-dt / A.hdTravel);
    a.trav = [mix(a.trav[0], mx / dt, kT), mix(a.trav[1], my / dt, kT)];
  }
  let goal = a.hd;
  let hz = A.hdHz;

  if (fight) {
    const e = wrapA(Math.atan2(-(I.tgt[0] - I.x), I.tgt[1] - I.y) - a.hd);
    const b = A.hdBand * RAD;
    goal = a.hd + Math.sign(e) * Math.max(0, Math.abs(e) - b);
    hz = A.hdFight;
  }

  // the swing stops: its weight goes on into the hull
  if (!paddle && a.eRun) {
    bump(a, -a.eRun[0], -a.eRun[1], a.eRun[2]);
    a.eRun = null;
  }
  // he turns his whole body into the swing
  if (paddle) {
    goal = paddle.g;
    hz = A.eTurn;
  } else if (!fight && Math.hypot(a.trav[0], a.trav[1]) > A.hdSustain) {
    goal = Math.atan2(-a.trav[0], a.trav[1]);
  }

  const hd0 = a.hd;
  let e;
  [e, a.hdV] = spr(wrapA(a.hd - goal), a.hdV, hz, 1, dt);
  const mr = (paddle ? A.eTurnMax : Math.max(A.hdRate, a.hdLoose || 0)) * RAD;
  a.hdLoose = paddle ? A.eTurnMax : (a.hdLoose || 0) * Math.exp(-dt * 6);
  a.hdV = cl(a.hdV, -mr, mr);
  a.hd = hd0 + cl(wrapA(goal + e - hd0), -mr * dt, mr * dt);
  return wrapA(a.hd - hd0);
}

/* swerve modules: each wheel's travel is the chassis' travel plus the turn times where the wheel sits (v + w x r).
   Each picks the steering, forward or backward, that turns it least, keeps it near standstill, and rolls with its real
   distance. fw, rt: forward and to the right of the chassis on the street, dth: how far it turned */
function wheels(a, mx, my, dth, fw, rt, dt) {
  const A = ANIM;
  const dxL = mx * rt[0] + my * rt[1];
  const dyL = mx * fw[0] + my * fw[1];
  const rate = Math.PI / 2 / A.steerTime;
  a.mods.forEach((m, i) => {
    const rx = (i % 2 ? 1 : -1) * D.track;
    const ry = i < 2 ? 44 : -44;
    const dx = dxL - dth * ry;
    const dy = dyL + dth * rx;

    if (dt > 0 && Math.hypot(dx, dy) / dt > A.steerHold) {
      let d = wrapA(Math.atan2(-dx, dy) + (m.f ? Math.PI : 0) - m.s);
      if (Math.abs(d) > Math.PI / 2 + A.steerHyst * RAD) {
        m.f ^= 1;
        d = wrapA(d + Math.PI);
      }
      m.goal = m.s + d;
    }

    const e = m.goal - m.s;
    m.s += cl(e * (1 - Math.exp(-dt * 40)), -rate * dt, rate * dt);
    m.roll -= (dx * -Math.sin(m.s) + dy * Math.cos(m.s)) / 25;
  });
}

/* suspension: the hull leans back when he speeds up, forward when he brakes, outward on the side he pushes toward.
   The wheels stay on the street */
function suspension(a, fw, rt, dt) {
  const A = ANIM;
  const aL = a.acc[0] * fw[0] + a.acc[1] * fw[1];
  const aS = a.acc[0] * rt[0] + a.acc[1] * rt[1];
  const sg = 1.4e-3 * A.susp;
  const sm = A.suspMax * .8;
  // what the arm does pushes the hull too: W's laser, E's swing (degrees, away from lean2)
  const lx = a.lean2[0] * fw[0] + a.lean2[1] * fw[1];
  const ls = a.lean2[0] * rt[0] + a.lean2[1] * rt[1];
  const tP = (cl(aL * sg, -sm, sm) + lx) * RAD;
  const tR = (cl(-aS * sg, -sm, sm) - ls) * RAD;
  a.lean2 = [0, 0];
  [a.pitch, a.pitchV] = spr(a.pitch - tP, a.pitchV, A.suspHz, A.suspZeta, dt);
  a.pitch += tP;
  [a.roll, a.rollV] = spr(a.roll - tR, a.rollV, A.suspHz, A.suspZeta, dt);
  a.roll += tR;
}

/* the longer reach: the muzzle goes out by what he earned, the links slide out to carry it with the elbow still bent.
   While he drives away it grows as fast as he drives, so the head stays where it is and the chassis leaves from under
   it */
function longReach(a, I, h, dt) {
  const A = ANIM;
  const room = I.tgt ? Math.max(0, Math.hypot(I.tgt[0] - I.x, I.tgt[1] - I.y) - h - A.exRoom / A.size) : 0;
  const to = Math.min(I.ext || 0, room);
  const hz = to > 0 ? A.exHz : A.exBack;
  const vt = a.exT != null && dt > 0 && Math.abs(to - a.exT) < 900 * dt ? (to - a.exT) / dt : 0;
  let e;
  [e, a.exV] = sprM(a.ex - (to - vt * dt), a.exV, vt, hz, 1, dt);
  a.ex = Math.max(0, to + e);
  a.exT = to;
}

/* a.aimY goes toward want, the short way round. held: he has a target, or just lost one. Then it is quicker */
function turnAim(a, want, held, dt) {
  const A = ANIM;
  if (a.aimY == null) a.aimY = want;
  const jump = a.wantPrev == null || Math.abs(wrapA(want - a.wantPrev)) > .25 || held !== a.heldPrev;
  const vt = !jump && dt > 0 ? wrapA(want - a.wantPrev) / dt : 0;
  let e;
  [e, a.aimYV] = sprM(
    wrapA(a.aimY - (want - vt * dt)),
    a.aimYV,
    vt,
    held ? A.switchHz : A.returnHz,
    held ? A.switchZeta : 1,
    dt
  );
  /* a turret has a top speed: beyond following the target itself, it turns at most this fast */
  const top = (held ? A.aimRate : A.backRate) * RAD;
  const step = wrapA(want + e - a.aimY);
  const most = top * dt + Math.abs(vt) * dt;

  if (Math.abs(step) > most) {
    a.aimY = wrapA(a.aimY + Math.sign(step) * most);
    a.aimYV = Math.sign(step) * (top + Math.abs(vt));
  } else {
    a.aimY = wrapA(want + e);
  }

  a.wantPrev = want;
  a.heldPrev = held;
}

/* the muzzle point, held in the world by springs: along the aim and up and down it is soft (the chicken head),
   sideways tighter so the aim stays true. Pw: where it should be, u: the way it aims across the street, c: how much he
   is in a fight, k: how many emitters are lit, 0 to 1 */
function floatMuzzle(a, Pw, u, c, k, dt) {
  const A = ANIM;
  if (!a.P) {
    a.P = Pw.slice();
    a.PV = Z3();
  }
  if (!A.stab) {
    a.P = Pw.slice();
    a.PV = Z3();
  } else {
    const ul = [-u[1], u[0]];
    const P0 = a.Pw0 || Pw;
    const e = [a.P[0] - P0[0], a.P[1] - P0[1], a.P[2] - P0[2]];
    const ev = a.PV;
    const pv = dt > 0 ? [(Pw[0] - P0[0]) / dt, (Pw[1] - P0[1]) / dt, (Pw[2] - P0[2]) / dt] : Z3();
    const hzR = mix(A.followHz, A.stabHz, c);
    const hzL = mix(A.followHz, mix(A.aimHz0, A.aimHz6, k), c);
    const zz = mix(A.followZeta, A.stabZeta, c);
    const d2 = (p, w) => p[0] * w[0] + p[1] * w[1];
    let [er, vr] = sprM(d2(e, u), d2(ev, u), d2(pv, u), hzR, zz, dt);
    let [el, vl] = sprM(d2(e, ul), d2(ev, ul), d2(pv, ul), hzL, zz, dt);
    let [ez, vz] = sprM(e[2], ev[2], pv[2], hzR, zz, dt);

    const n = Math.hypot(er, el, ez);
    if (n > A.stabMax) {
      const s = A.stabMax / n;
      er *= s;
      el *= s;
      ez *= s;
    }

    a.P = [Pw[0] + u[0] * er + ul[0] * el, Pw[1] + u[1] * er + ul[1] * el, Pw[2] + ez];
    a.PV = [u[0] * vr + ul[0] * vl, u[1] * vr + ul[1] * vl, vz];
  }
}

/* one picture. I: x, y, z where he is; face, the way the game turns him; tgt, the point he fights [x, y, z] or null; head, how far from his middle the muzzle is when he shoots at the edge of his range, and edge, how far away somebody stands there; lit, emitters lit;
   act, an ability that uses the arm or null (see drawPose and swingPose); sen, R left; dt, seconds of game time since the last picture.
   Everything in and out of here is in the game's units. He is worked out as big as he was made (move) and drawn ANIM.size times that, so what comes in is made that much bigger first, and where his parts are is made smaller again */
function step(a, I, dt) {
  const S = ANIM.size;
  if (S === 1) return move(a, I, dt);
  const big = p => p && p.map(v => v / S);
  const act = I.act && { ...I.act };
  if (act && act.c) act.c = big(act.c);
  if (act && act.k === 'e') act.reach = (act.reach || 340) / S;

  const o = move(a, { ...I, x: I.x / S, y: I.y / S, z: I.z / S, tgt: big(I.tgt), ext: (I.ext || 0) / S, head: (I.head || 0) / S, edge: (I.edge || 0) / S, act }, dt);
  o.rig = a.rig = shrunk(o.rig, 0, 0, 0);
  for (const k in o.dbg) o.dbg[k] = o.dbg[k] && o.dbg[k].map(v => v * S);
  return o;
}

/* where his parts are when he is drawn ANIM.size times as big. x, y, z: what stays where it is, where he stands for a held pose */
const shrunk = (r, x, y, z) => ({ ...leant(r, x, y, z, ANIM.size), reach: r.reach * ANIM.size });

function move(a, I, dt) {
  const A = ANIM;
  if (a.reset || dt > .3 || a.x == null || Math.hypot(I.x - a.x, I.y - a.y) > 240 / A.size) start(a, I);
  dt = Math.max(0, dt);
  const mx = I.x - a.x;
  const my = I.y - a.y;
  const fight = !!I.tgt;
  const paddle = I.act && I.act.k === 'e' ? I.act : null;

  /* 1. the chassis: how fast he goes, where it points, its wheels and its springs */
  travel(a, I, mx, my, dt);
  const moving = Math.hypot(a.vel[0], a.vel[1]) > 40;
  const hd0 = a.hd;
  const dth = heading(a, I, mx, my, paddle, dt);
  const hm = hd0 + dth / 2;
  const fw = [-Math.sin(hm), Math.cos(hm)];
  const rt = [Math.cos(hm), Math.sin(hm)];
  wheels(a, mx, my, dth, fw, rt, dt);
  suspension(a, fw, rt, dt);

  /* 2. where the muzzle wants to be */
  /* out of fights the turret turns toward where he goes, round the side, never through the middle */
  {
    let e;
    [e, a.tYV] = spr(wrapA(a.tY - I.face), a.tYV, A.turretHz, 1, dt);
    a.tY = I.face + e;
  }
  /* emitters, R and combat as smooth weights */
  [a.k, a.kV] = spr(a.k - (I.lit || 0) / 6, a.kV, 1.1, 1, dt);
  a.k += (I.lit || 0) / 6;
  [a.rw, a.rwV] = spr(a.rw - (I.sen > 0 ? 1 : 0), a.rwV, 2.5, 1, dt);
  a.rw += I.sen > 0 ? 1 : 0;

  [a.c, a.cV] = spr(a.c - (fight ? 1 : 0), a.cV, fight ? A.combatIn : A.combatOut, 1, dt);
  a.c += fight ? 1 : 0;
  const c = cl(a.c, 0, 1);
  const k = cl(a.k, 0, 1);
  const rw = cl(a.rw, 0, 1);

  // W: the hull comes up on its springs, also out of R's crouch
  {
    const up = I.act && I.act.k === 'w' ? 1 : 0;
    [a.rise, a.riseV] = spr(a.rise - up, a.riseV, up ? 5 : 3, .8, dt);
    a.rise += up;
  }

  a.open = cl((a.open || 0) + ((I.sen > 0 ? 1 : -1) * dt) / Math.max(.05, A.rOpen), 0, 1);
  const drop = -A.rDrop * rw * (1 - cl(a.rise, 0, 1)) + A.wRise * a.rise;
  /* idle glances, only when he stands still out of combat */
  idleMind(a, dt, A.idle && !moving && c < .05 && !I.act && rw < .05);

  const m = a.idle;
  [a.look, a.lookV] = spr(a.look - m.look, a.lookV, m.hz, m.z, dt);
  a.look += m.look;
  [a.lean, a.leanV] = spr(a.lean - m.lean, a.leanV, m.hz, m.z, dt);
  a.lean += m.lean;
  [a.tilt, a.tiltV] = spr(a.tilt - m.tilt, a.tiltV, m.hz, m.z, dt);
  a.tilt += m.tilt;
  /* the hull's lean is held softly under its limit (less when braced in R): the wheel clearance test checks exactly these */
  const lim = A.suspMax * (1 - (1 - A.rBrace) * rw) * RAD;
  const q = {
    hd: a.hd,
    pitch: knee(a.pitch, lim),
    roll: knee(a.roll, lim),
    drop,
    yaw: a.yaw,
    up: D.upper,
    fo: D.fore,
    grow: 1
  };
  /* where the muzzle wants to be: a posture in the arm's plane, turned toward the target or the way he faces */
  const relax = { h: RELAX.h + a.lean + 14 * k, v: RELAX.v - .4 * a.lean - 8 * k, p: RELAX.p + a.tilt * RAD };
  const ready = { h: mix(READY0.h, READY6.h, k), v: mix(READY0.v, READY6.v, k) };
  let h = mix(relax.h, ready.h, c);
  let v = mix(relax.v, ready.v, c);
  {
    const to = I.tgt ? 1 - smooth(A.rNear, A.rFar, Math.hypot(I.tgt[0] - I.x, I.tgt[1] - I.y)) : 0;
    if (a.rn == null) a.rn = to;
    [a.rn, a.rnV] = spr(a.rn - to, a.rnV || 0, 1.8, 1, dt);
    a.rn += to;

    const n = cl(a.rn, 0, 1);
    const far = rw * (1 - n);
    h = mix(h, LOW.h, far) - A.rIn * rw * n;
    v = mix(v, LOW.v + 10, far) + A.rIn * rw * n;
  }
  /* the further away, the further out. In R he already lies further forward than that */
  {
    const d = I.tgt && I.edge > 0 ? Math.hypot(I.tgt[0] - I.x, I.tgt[1] - I.y) / I.edge : 0;
    const to = smooth(A.outFrom, A.outTo, d) * (1 - smooth(A.outEnd, A.outOff, d));
    if (a.far == null) a.far = to;
    [a.far, a.farV] = spr(a.far - to, a.farV || 0, to > a.far ? A.outHz : A.outBack, 1, dt);
    a.far += to;
    h = mix(h, Math.max(h, I.head || 0), cl(a.far, 0, 1));
  }
  longReach(a, I, h, dt);
  h += a.ex;
  v += (A.exUp * a.ex) / 125;
  if (!I.act) {
    q.up += a.ex * A.exLink;
    q.fo += a.ex * A.exLink;
  }

  const zS = I.z + drop + D.shoulder;
  const idleYaw = a.tY + a.look * RAD;
  /* where the head aims, as one angle that only ever turns the short way. On a target it follows it exactly; switching it swings over with a small settle.
     When the target is gone it keeps the last aim a moment, then turns back to where he goes, round the side */
  /* close range: how near the target is across the street, as a smooth weight. Right on top of him the turn has no
     direction, so it keeps the last one */
  const dT = I.tgt ? Math.hypot(I.tgt[0] - I.x, I.tgt[1] - I.y) : 1e9;
  const cwT = I.tgt ? 1 - smooth(A.closeNear, A.closeFar, dT) : 0;

  [a.cw, a.cwV] = spr((a.cw || 0) - cwT, a.cwV || 0, A.closeHz, 1, dt);
  a.cw += cwT;
  const cw = cl(a.cw, 0, 1) * c * (1 - (1 - A.closeR) * rw);

  const tY = I.tgt
    ? dT < A.yawHold && a.lastAim != null
      ? a.lastAim
      : Math.atan2(-(I.tgt[0] - I.x), I.tgt[1] - I.y)
    : null;
  if (tY != null) {
    a.lastAim = tY;
    a.lostT = 0;
  } else {
    a.lostT += dt;
  }

  const keep = tY == null && a.lastAim != null && a.lostT < A.retain;
  const want = tY != null ? tY : keep ? a.lastAim : idleYaw;
  const held = tY != null || keep;
  turnAim(a, want, held, dt);
  const yawW = a.aimY;
  /* close range: the muzzle hovers over the target and looks down at its torso, like a lamp leaning over its subject. The nearer, the steeper, almost straight down at point blank.
     From the barrel's angle and the stand-off, the muzzle's spot follows; solve() then puts the wrist the head's length behind it */
  if (cw > 1e-4) {
    const f =
      (I.tgt &&
        hover(
          dT,
          I.tgt[2] - A.closeLow - zS,
          mix(A.closeMax, A.closeMin, 1 - smooth(A.closeNear * .5, A.closeFar, dT)) * RAD,
          q.up,
          q.fo
        )) ||
      a.hov;
    /* a new target far away, or none any more because it died: the old look down fades out from where it was */
    if (f) {
      a.hov = f;
      h = mix(h, f.h, cw);
      v = mix(v, f.v, cw);
    }
  }

  const u = [-Math.sin(yawW), Math.cos(yawW)];
  const Pw = [I.x + u[0] * h, I.y + u[1] * h, zS + v];
  let pitch = mix(relax.p, LOW.p, rw);
  if (I.tgt) {
    const Tz = I.tgt[2] - A.closeLow * cw;
    const da = (I.tgt[0] - Pw[0]) * u[0] + (I.tgt[1] - Pw[1]) * u[1];
    const dh = Math.hypot(I.tgt[0] - Pw[0], I.tgt[1] - Pw[1]);
    const ap = Math.atan2(Tz - Pw[2], Math.max(mix(60, 6, cw), mix(dh, da, cw)));
    pitch = mix(pitch, cl(ap, mix(-.6, -A.closeMin * RAD, cw), .5), c);
  }
  a.close = cw; // for the effects: how much he is looking down at a target right now
  floatMuzzle(a, Pw, u, c, k, dt);
  a.Pw0 = Pw;
  /* close up, the barrel aims from where the muzzle really is after its springs, not where it wants to be: small
     offsets are big angles there */
  if (I.tgt && cw > 1e-4) {
    const Tz = I.tgt[2] - A.closeLow * cw;
    const da = (I.tgt[0] - a.P[0]) * u[0] + (I.tgt[1] - a.P[1]) * u[1];
    const ap = cl(Math.atan2(Tz - a.P[2], Math.max(6, da)), -A.closeMin * RAD, .5);
    a.lastAp = ap;
    pitch = mix(pitch, ap, cw);
  } else if (cw > 1e-4 && a.lastAp != null) {
    pitch = mix(pitch, a.lastAp, cw);
  } // it is gone: the barrel comes up from where it pointed, no snap

  /* 3. the shots he fired push it back, then the arm has to get it there */
  recoil(a, I, dt, u, rw);

  const M = add(a.P, a.r);
  const J = solve(q, M, pitch + a.rho, I.x, I.y, I.z);
  Object.assign(q, J);
  a.yaw = J.yaw;
  /* an ability that uses the arm takes over the pose. Whenever one starts, stops or gives way to another, the arm goes
     on from where it really is, at the speed it has */
  const act = I.act;
  if (act) {
    (act.k === 'w' ? drawPose : act.k === 'c' ? callPose : swingPose)(a, I, q, act);
    // his own aim starts from here again afterward
    a.aimY = wrapA(q.yaw + q.hd);
    a.aimYV = 0;
    a.wantPrev = null;
    a.P = a.Pw0 = null;
  } else if (a.ex > .01) {
    const l = (A.exHull * a.ex) / 125;
    a.lean2 = [-u[0] * l, -u[1] * l];
  }

  carry(a, q, act ? act.id : '', act ? act.hz : a.outHz || A.ioHz, dt);
  a.outHz = act ? act.out : a.outHz;
  if (act && act.k === 'w') aimWrist(a, q, act, I);

  return out(a, q, rigOf(q, I.x, I.y, I.z), { want: Pw, held: a.P, aim: M }, dt);
}

const IOK = ['yaw', 'sh', 'el', 'wr', 'up', 'fo', 'grow']; // grow: the head's size, comes and goes with the forearm

/* from one thing to the next without a jump: the difference between the last pose drawn and the new one, with the speed
   the joint had, fades on a spring. hz: one for all joints, or one each */
function carry(a, q, mode, hz, dt) {
  const g = a.lq;

  if (mode !== a.mode && g) {
    for (const k of IOK) {
      a.io[k] = k === 'yaw' ? wrapA(g.yaw - q.yaw - q.hd) : g[k] - q[k];
      a.ioV[k] = a.lv[k];
    }
    a.ioHz = hz;
  }

  a.mode = mode;
  for (const k of IOK) {
    [a.io[k], a.ioV[k]] = spr(a.io[k], a.ioV[k], a.ioHz == null ? ANIM.ioHz : a.ioHz[k] || a.ioHz.fo || a.ioHz, 1, dt);
    q[k] += a.io[k];
  }
  q.up = Math.max(q.up, D.upper);
  q.fo = Math.max(q.fo, D.fore);
  q.grow = Math.max(q.grow, 1);
}

/* W. act: c, the spot on the street the laser touches [x, y, z]; fire, 0 while it winds up and 1 while it runs; t, seconds since it started; id; hz.
   The nearer the spot, the higher the elbow and the steeper the barrel, almost straight down at first. The barrel's line always runs through that spot, wherever he drives */
function drawPose(a, I, q, w) {
  const A = ANIM;
  const dx = w.c[0] - I.x;
  const dy = w.c[1] - I.y;
  const D = Math.hypot(dx, dy);
  if (D > 30 || a.wY == null) a.wY = Math.atan2(-dx, dy);
  const s = smooth(80, 640, D);
  const f = w.fire ? Math.min(1, w.t / .05) : 0;
  const sh = f * A.wShake;
  const h = mix(A.wOut0, A.wOut1, s) - f * A.wPush + sh * Math.sin(w.t * 211);
  const z = mix(A.wUp0, A.wUp1, s) + A.wHigh + f * 3 + sh * Math.sin(w.t * 173 + 1);
  const u = [-Math.sin(a.wY), Math.cos(a.wY)];
  const M = [I.x + u[0] * h, I.y + u[1] * h, I.z + z];
  const pitch = cl(Math.atan2(w.c[2] - M[2], Math.max(3, D - h)), -88 * RAD, .3);

  Object.assign(q, solve({ ...q, tall: 1, yaw: wrapA(a.wY - q.hd) }, M, pitch, I.x, I.y, I.z));
  a.lean2 = [u[0] * f * A.wHull, u[1] * f * A.wHull];
  // afterward the head keeps looking there a moment
  a.lastAim = a.wY;
  a.lostT = 0;
}

/* Recall and Teleport. act: t, seconds since it started; left, seconds until he is there; face, where he looked. He folds up small, shoots the arm straight up like an antenna,
   and turns the head round for a signal, a bit at a time with a nod at every stop. Just before he goes he ducks and stretches as far up as he can */
function callPose(a, I, q, e) {
  const A = ANIM;
  const up = soft5((e.t - A.cFold) / A.cRise);
  const go = e.left < A.cGo ? 1 - e.left / A.cGo : 0;
  const duck = Math.sin(Math.PI * cl(go / .5, 0, 1)) * (go < .5 ? 1 : 0);
  const last = soft5((go - .45) / .4);
  const s = Math.max(0, e.t - A.cFold - A.cRise) / A.cStop;
  const n = Math.floor(s);
  const f = s - n;
  const turned = (n + soft5(f / .34)) * A.cStep;
  const nod = Math.sin(Math.PI * cl((f - .42) / .2, 0, 1)) + .6 * Math.sin(Math.PI * cl((f - .66) / .16, 0, 1));
  const Y = e.face + turned * RAD;
  const k = up * (1 - .55 * duck);
  const j = [0, 1, 2].map(i => mix(mix(A.cIn[i], A.cOut[i], k), A.cEnd[i], last));
  Object.assign(q, {
    yaw: wrapA(Y - q.hd),
    sh: j[0] * RAD,
    el: j[1] * RAD,
    wr: (j[2] - A.cNod * nod * up * (1 - last)) * RAD,
    up: D.upper + A.cLong * mix(.4 * k, 1, last),
    fo: D.fore + A.cLong * mix(.6 * k, 1, last),
    grow: 1
  });
  q.drop += -7 * (1 - up) * soft5(e.t / A.cFold) - 7 * duck + 5 * last;
  a.lean2 = [0, 0];
  a.lastAim = Y;
  a.lostT = 0;
}

function knee(x, L) {
  const k = .7 * L;
  const m = Math.abs(x);
  return m <= k ? x : Math.sign(x) * (k + (L - k) * Math.tanh((m - k) / (L - k)));
}

function shape(rise, back, over) {
  const z1 = .75;
  const w1 = Math.PI / rise / Math.sqrt(1 - z1 * z1);
  const lo = Math.log(Math.max(.005, over));
  const z2 = -lo / Math.sqrt(Math.PI * Math.PI + lo * lo);
  const w2 = (Math.PI - Math.acos(z2)) / back / Math.sqrt(1 - z2 * z2);
  return { hz1: w1 / TAU, z1, hz2: w2 / TAU, z2 };
}

function kickOf(a, s, every, u) {
  const A = ANIM;
  const r = j => hash(a.seed + s.n * 31 + j);
  const R = a.rig;
  const d = R ? R.dir : [u[0], u[1], 0];
  const side = [-u[1], u[0], 0];
  const sh = R
    ? [R.shoulder[0] - R.muzzle[0], R.shoulder[1] - R.muzzle[1], R.shoulder[2] - R.muzzle[2]]
    : [-d[0], -d[1], -d[2]];
  const sl = Math.hypot(...sh) || 1;
  const toSh = sh.map(v => v / sl);
  if (s.charge) {
    const o = { t0: s.t, x: Z3(), v: Z3(), rx: 0, rv: 0, hull: 0, push: [0, 0, 0], charge: 1 };
    const sp = shape(Math.max(.1, s.d), .12, .05);
    return Object.assign(o, sp, {
      rel: 9,
      T: [0, 1, 2].map(i => (-d[i] * .5 + toSh[i] * .5) * 16 + [0, 0, 4][i]),
      Tp: 4 * RAD
    });
  }
  const used = s.used || 0;
  const Q = {
    K: (12 + .5 * A.kick) * (A.kickQ + .06 * used),
    up: .35,
    side: .2,
    kin: A.qIn,
    pitch: A.kickPitch * 1.4,
    rise: .035,
    hold: A.qHold * (.7 + .05 * used),
    back: .12,
    over: .08,
    hull: A.qHull * (.6 + .07 * used)
  };
  const P = s.w
    ? { ...Q, K: Q.K * .6, hold: .03, hull: Q.hull * .6 }
    : s.emp
      ? s.laser
        ? { ...Q, K: Q.K * 1.25, hold: Q.hold + .02, kin: .55, side: .1, hull: Q.hull * 1.3 }
        : Q
      : s.laser
        ? {
            K: A.kick * A.rKick,
            up: A.kickUp * .5,
            side: 0,
            kin: Math.max(A.kickIn, .15),
            pitch: A.kickPitch * .6,
            rise: .03,
            hold: .025,
            back: .09,
            over: .02,
            hull: A.rHull
          }
        : { K: A.kick, up: A.kickUp, side: A.kickSide, kin: A.kickIn, pitch: A.kickPitch, rise: A.kickRise, hold: A.kickHold, back: A.kickBack, over: A.kickOver, hull: 0 };
  if (s.laser) for (const k of ['K', 'pitch', 'hull']) P[k] *= s.gain;
  const big = s.emp || s.laser ? .95 + .1 * r(1) : .85 + .3 * r(1);
  const sd = (r(2) < .5 ? -1 : 1) * (.4 + .6 * r(3));
  const K = P.K * big;
  const vec = [0, 1, 2].map(
    i => -d[i] * (1 - P.kin) + toSh[i] * P.kin + [0, 0, 1][i] * P.up * (.7 + .6 * r(4)) + side[i] * P.side * sd
  );
  const pk = P.pitch * RAD * big * (.8 + .4 * r(5));
  const o = { t0: s.t, x: Z3(), v: Z3(), rx: 0, rv: 0, hull: P.hull, push: vec };
  if (!(P.rise > 0)) {
    const kz = A.kickZeta;
    const hz = 3 / (kz * A.settle * every) / TAU;
    const g = 1 / reachOf(hz, kz);
    Object.assign(o, { rel: 0, hz1: hz, z1: kz, hz2: hz, z2: kz, T: Z3(), Tp: 0 });
    o.v = vec.map(v => g * K * v);
    o.rv = g * pk;
  } else {
    Object.assign(o, shape(P.rise, P.back, P.over), { rel: P.rise + P.hold, T: vec.map(v => K * v), Tp: pk });
  }
  return o;
}

function stage(o, T, Tp, hz, z, h) {
  for (let i = 0; i < 3; i++) {
    let e;
    [e, o.v[i]] = spr(o.x[i] - T[i], o.v[i], hz, z, h);
    o.x[i] = T[i] + e;
  }
  let e;
  [e, o.rv] = spr(o.rx - Tp, o.rv, hz, z, h);
  o.rx = Tp + e;
}

function adv(o, ta, tb) {
  ta = Math.max(ta, o.t0);
  if (!(tb > ta)) return;
  const tr = o.t0 + o.rel;

  if (ta < tr) {
    const te = Math.min(tb, tr);
    stage(o, o.T, o.Tp, o.hz1, o.z1, te - ta);
    ta = te;
  }
  if (tb > ta) stage(o, Z3(), 0, o.hz2, o.z2, tb - ta);
}

/* recoil. Each shot is its own small spring, with its stiffness fixed when it fires, so a new shot never changes one already moving; together they add up.
   Plain kicks (preset A, B) start with a push and settle in a share of the time between shots. Shaped ones (C, Q, R) are pulled back, held, then let go */
function recoil(a, I, dt, u, rw) {
  const A = ANIM;
  const lit = I.lit || 0;
  const every = cl(I.every > 0 ? I.every : 1 / Math.min(2.5, .85 + .275 * lit), .2, .8);
  for (const s of a.kicks.sort((p, q2) => p.t - q2.t)) {
    if (s.w) for (const c of a.osc) if (c.charge) c.rel = Math.min(c.rel, s.t - c.t0);
    const o = kickOf(a, s, every, u);
    a.osc.push(o);
    /* the hull takes the push too: back along the shot rocks it up at the front, sideways rolls it */
    if (o.hull) {
      const f = [-Math.sin(a.hd), Math.cos(a.hd)];
      const rt = [Math.cos(a.hd), Math.sin(a.hd)];
      const py = o.push[0] * f[0] + o.push[1] * f[1];
      const px = o.push[0] * rt[0] + o.push[1] * rt[1];
      const n = Math.hypot(px, py) || 1;
      const g = (o.hull * RAD) / reachOf(A.suspHz, A.suspZeta);
      a.pitchV += (-py / n) * g;
      a.rollV += (px / n) * g;
    }
  }
  a.kicks.length = 0;
  let r = Z3();
  let rho = 0;

  for (const o of a.osc) {
    adv(o, I.t - dt, I.t);
    r = add(r, o.x);
    rho += o.rx;
  }

  a.osc = a.osc.filter(o => I.t - o.t0 < 2.5 || Math.hypot(...o.x, ...o.v) > .01);

  const n = Math.hypot(...r);
  if (n > 1e-9) {
    const k = knee(n, A.kickMax) / n;
    r = r.map(v => v * k);
  }
  a.r = r;
  a.rho = knee(rho, 25 * RAD);
}

/* E. The reach is the rules' own (kit.eReach): from the first moment it can hurt to the last, the front of the head is that far out. A longer arm costs no time, it only looks heavier: he leans back further against it, the wrist trails more and the hull rocks when the sections lock and when the swing stops.
   act: g, the middle of the cone as a turn of the model; s, 1 or -1, the way he swings; half, half the cone; W, A, how long the wind up and the swing take; t, seconds since the key, reach.
   He is only dangerous while the arm is out: until just before the swing the head stays drawn in and cocked back, then it snaps to full reach.
   One movement: the elbow comes up and the head is drawn in while the turret turns to the starting edge and a little past it, then the elbow opens, the head comes over the top and the shoulder throws it down and out while it already turns,
   the wrist last, like a whip. Through the cone the turn is exactly the rules' own. After it carry() takes the speed over: that is the follow through */
/* W's aim: whatever shoulder and elbow are still doing, the wrist turns the barrel onto the spot on the street. In the
   first part of the wind up it lets go of what it did before */
function aimWrist(a, q, w, I) {
  const k = w.fire ? 1 : smooth(.15, .85, w.up ?? 1);
  const c = chain(q, I.x, I.y, I.z);
  const p = tv(
    c.el.R,
    [0, 1, 2].map(i => w.c[i] - c.wr.t[i])
  );
  const want = cl(Math.atan2(p[2], p[1]), -142 * RAD, LIM.wr[1]);
  q.wr = mix(q.wr, want, k);
}

const soft5 = x => {
  x = cl(x, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

function swingPose(a, I, q, e) {
  const A = ANIM;
  const { W, t } = e;
  const T = e.A;
  const way = root.Cast ? root.Cast.swing : p => p;
  const w2 = 2 * e.half;
  let Y;
  if (e.quick) {
    // the new E (kitNew 2): no drawing in first. The arm shoots out while it turns to the edge, carry() takes it there from wherever it is
    Y = e.g - e.s * e.half + (t < W ? 0 : e.s * w2 * root.Cast.whip((t - W) / T));
  } else if (t < W) {
    // comes back to the edge already moving
    const k = t / W;
    const D = Math.max(A.eBack * RAD, (.35 * w2 * W) / T);
    Y = e.g - e.s * e.half - e.s * (D * k * (1 - k) + A.eCock * RAD * 16 * k * k * (1 - k) * (1 - k));
  } else {
    Y = e.g - e.s * e.half + e.s * w2 * way((t - W) / T);
  }
  const n0 = A.eSnap;
  const n1 = 1 - n0;
  const E = e.quick ? 1 : soft5((t - n0 * W) / (n1 * W));
  const S = e.quick ? 1 : soft5((t - (n0 + .02) * W) / ((n1 - .02) * W));
  const R = e.quick ? 1 : soft5((t - (n0 + .06) * W) / ((n1 - .06) * W + .12 * T));
  const [s0, e0, r0] = A.eTuck;
  const H = held(e.reach || 340, 1 + A.eSwell);
  const out = e.quick ? 1 : soft5((t / W - A.eLong[2]) / (A.eLong[3] - A.eLong[2]));
  const heavy = cl(((e.reach || 340) - 340) / 200, -.4, 1.3);
  const [u0, u1] = A.eLong;
  Object.assign(q, {
    yaw: wrapA(Y - q.hd),
    sh: mix(s0, H.sh, S) * RAD,
    el: mix(e0, H.el, E) * RAD,
    wr: (mix(r0, H.wr, R) - A.eWhip * (1 + .4 * heavy) * Math.sin(Math.PI * R)) * RAD,
    up: mix(D.upper, H.up, e.quick ? 1 : soft5((t / W - u0) / (u1 - u0))),
    fo: mix(D.fore, H.fo, out),
    grow: 1 + A.eSwell * out
  });

  const u = [-Math.sin(Y), Math.cos(Y)];
  const lean = A.eHull * (1 + .45 * heavy) * E;
  a.lean2 = [u[0] * lean, u[1] * lean];

  if (t >= W) {
    if (a.eLock !== e.id) {
      a.eLock = e.id;
      bump(a, u[0], u[1], (A.eClunk / A.eHit) * (1 + heavy));
    }
    a.eRun = [-u[1] * e.s, u[0] * e.s, (A.eStop / A.eHit) * (1 + heavy)];
  }
  a.lastAim = Y + (e.quick ? 0 : e.s * .3);
  a.lostT = 0;
}

/* the head hit somebody: the hull rocks back against the way it swung. dx, dy: the way they fly */
function bump(a, dx, dy, n = 1) {
  if (a.reset || a.x == null) return;
  const f = [-Math.sin(a.hd), Math.cos(a.hd)];
  const r = [Math.cos(a.hd), Math.sin(a.hd)];
  const g = (ANIM.eHit * n * RAD) / reachOf(ANIM.suspHz, ANIM.suspZeta);
  a.pitchV += (dx * f[0] + dy * f[1]) * g;
  a.rollV -= (dx * r[0] + dy * r[1]) * g;
}

function out(a, q, r, dbg, dt) {
  a.q = q;
  a.rig = r;

  // what was drawn last, and how fast it moved
  {
    const g = a.lq || (a.lq = {});
    const Y = q.yaw + q.hd;
    for (const k of IOK) {
      const v = k === 'yaw' ? Y : q[k];
      if (dt > 1e-5 && g[k] != null) {
        a.lv[k] =
          cl((k === 'yaw' ? wrapA(v - g[k]) : v - g[k]) / dt, -40, 40) *
          (k === 'up' || k === 'fo' || k === 'grow' ? 0 : 1);
      }
      g[k] = v;
    }
  }

  const bones = {
    root: [q.pitch / RAD, q.roll / RAD, 0, 0, 0, q.drop],
    turret: [0, 0, q.yaw / RAD, 0, 0, 0],
    shoulder: [q.sh / RAD, 0, 0, 0, 0, 0],
    elbow: [q.el / RAD, 0, 0, 0, q.up - D.upper, 0],
    wrist: [q.wr / RAD, 0, 0, 0, q.fo - D.fore, 0, q.grow || 1],
    ...slide(q.up, q.fo)
  };
  if (a.open > 0) Object.assign(bones, open(a.open));
  const S = mm(Ry(q.roll), Rx(q.pitch));
  bones.root.splice(3, 3, ...sprungAt(S, q.drop));

  ['FL', 'FR', 'BL', 'BR'].forEach((w, i) => {
    const m = a.mods[i];
    bones['steer' + w] = [0, 0, m.s / RAD, 0, 0, 0];
    bones['wheel' + w] = [m.roll / RAD, 0, 0, 0, 0, 0];
  });

  return { hd: a.hd, bones, rig: r, dbg };
}

root.GimbalAnim = { ANIM, step, fire, charge, release, drop, bump, make, solve, rigOf, shrunk, spr, hvOf, LIM, wrapA, knee, leant };
root.GimbalRig = { held, slide, LONG, D, C, INK, POSES, open, inner, lenses, bones, rig, body };
})(typeof window !== 'undefined' ? window : globalThis);
