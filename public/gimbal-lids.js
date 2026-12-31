'use strict';
/* Gimbal's eyelids: an upper and a lower shell round his face, like an eye's. Each comes in two plates that slide over each other, so they fold away against the head when his eye is wide open.
   Drawing only: nothing here changes the rules. gimbal.js asks parts() and bonesOf() for the model and mind() once a picture. test/gimbal-lids.js checks that they never cut into him.
   Angles are degrees up from straight ahead, round an axle through the sides of his face. up: the edge of the upper lid, lo: the edge of the lower one, roll: both tipped to one side */
(root => {
const AXLE = 74; // how far in front of the wrist the axle sits
const WIDE = { up: 74, lo: -76 }; // as open as they go: no part of them in front of the muzzle's rim, so E's reach looks as it is
const SHUT = -6; // where they meet
const R = [49.2, 52]; // the front plates, inside and outside
const R2 = [46.2, 48.8]; // the back plates, under them
const ARC = 38; // of the upper lid's plates
const LOW = 44; // of the lower lid's
/* half of the lid's outline from the middle to the axle: [how far to the side, how big its circle is there] */
const SIDE = [[16, 1], [26, .9], [36, .7], [43, .47], [47, .3]];
const FURY = 55; // R opens the barrel under them: the upper lid stays further down

/* everything about how they feel. Degrees, Hz, seconds */
const LIDS = {
  on: 1,
  hz: 6.5,
  z: .52, // their spring: quick, with some overshoot
  blink: .2, // one blink
  every: 3.4, // about this long between blinks
  much: 1 // how strong his expressions are, 0 keeps the lids at rest
};
/* his faces: upper, lower, roll. In a fight the upper lid stays high, so the lenses, which say how many emitters are lit, can be seen from the game's camera: the lower one does the frowning */
const FACE = {
  rest: [46, -58, 0],
  drive: [54, -62, 0],
  notice: [73, -74, 0],
  curious: [27, -34, 9],
  sleepy: [3, -20, 0],
  aim: [62, -46, 0],
  keen: [56, -36, 0], // all emitters lit
  loaded: [74, -66, 0], // Q is ready to go
  weld: [28, -27, 0], // W: he squints at the glare
  brace: [74, -76, 0], // E: his face is the paddle
  fury: [48, -34, 0],
  happy: [60, -13, 5], // somebody he shot at is dead: the lower lid comes up in a smile
  scared: [72, -72, 0],
  dizzy: [30, -34, 0],
  ouch: [-2, -10, 0]
};

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const RAD = Math.PI / 180;

/* a piece of a lid from angle a to b, between two circles */
function shell(bone, a, b, [r0, r1], c) {
  const n = Math.max(1, Math.round((b - a) / 9.5));
  const arc = (r, i) => {
    const t = (a + ((b - a) * i) / n) * RAD;
    return [Math.cos(t) * r, Math.sin(t) * r];
  };
  const out = Array.from({ length: n + 1 }, (_, i) => arc(r1, i));
  const back = Array.from({ length: n + 1 }, (_, i) => arc(r0, n - i));
  // across x the plane is (y, z), see prism() in gimbal.js
  const poly = [...out, ...back].map(([y, z]) => [-z, y]);
  const rings = [...SIDE.map(([x, k]) => [-x, k, k]).reverse(), ...SIDE.map(([x, k]) => [x, k, k])];
  return { bone, s: 'prism', at: [0, 0, 0], rot: [0, 90, 0], poly, rings, c };
}

function parts() {
  const hub = s => ({ bone: 'lid', s: 'loft', n: 12, at: [0, 0, 0], rot: [0, 90, 0], loft: (s > 0 ? [[42, 9, 9], [49, 9, 9], [51, 6, 6]] : [[-51, 6, 6], [-49, 9, 9], [-42, 9, 9]]), c: 'g' });
  return [
    shell('lidA', 4.5, ARC, R, 'h'),
    shell('lidA', 0, 5, [R[0] - .2, R[1] + 1], 'm'), // the dark edge, so the line of the eye reads from far away
    shell('lidB', 0, ARC, R2, 'h2'),
    shell('lidE', -LOW, 0, R2, 'h2'),
    shell('lidD', -LOW, -4.5, R, 'h'),
    shell('lidD', -5, 0, [R[0] - .2, R[1] + 1], 'm'),
    hub(1),
    hub(-1)
  ];
}

const bones = { lid: ['wrist', 0, AXLE, 0], lidA: ['lid', 0, 0, 0], lidB: ['lid', 0, 0, 0], lidD: ['lid', 0, 0, 0], lidE: ['lid', 0, 0, 0] };

/* the lids as bone turns. open: how far R has the barrel open, 0 to 1: they ride forward with its front half */
function bonesOf(up, lo, roll = 0, open = 0) {
  const k = LIDS.on ? 1 : .001;
  up = cl(up, SHUT, mix(WIDE.up, FURY, open));
  lo = cl(lo, WIDE.lo, Math.min(SHUT, up));
  const back = mix(26, WIDE.up, (up - SHUT) / (WIDE.up - SHUT));
  return {
    lid: [0, roll, 0, 0, 9 * open, 0, k],
    lidA: [up, 0, 0, 0, 0, 0],
    lidB: [back, 0, 0, 0, 0, 0],
    lidD: [lo, 0, 0, 0, 0, 0],
    lidE: [mix(-34, WIDE.lo, (lo - SHUT) / (WIDE.lo - SHUT)), 0, 0, 0, 0, 0]
  };
}

const start = () => ({ x: [46, -58, 0], v: [0, 0, 0], t: 0, n: 0, next: 1.5, b: 9, twice: 0, calm: 0, ouch: 9, daze: 9, shots: 0, was: '' });

/* one picture. a: his motion (see make() in gimbal.js), I: what step() got, and hurt: he just lost a good piece of health, stun, low: nearly dead,
   won: seconds since somebody he fought died, loaded: Q waits for his next shot. m: moving, c: how much he is in a fight, rnd: his own dice */
function mind(a, I, { moving, c, k }, dt, spr, rnd) {
  const L = a.lids || (a.lids = start());
  const act = I.act;
  const idle = a.idle.ph;
  L.t += dt;
  L.ouch = I.hurt ? 0 : L.ouch + dt;
  L.daze += dt;
  const how = act ? act.k : '';
  if (L.was === 'e' && how !== 'e') {
    L.daze = 0; // he just hit somebody with his face
    L.b = 0;
    L.twice = 1;
  }
  L.was = how;

  /* which face */
  const still = !I.tgt && !moving && !act && !(I.sen > 0) && c < .05;
  L.calm = still && idle === 'rest' ? L.calm + dt : still ? L.calm : 0;
  let f = FACE.rest;
  let hz = LIDS.hz;
  let side = 1;
  const nod = L.calm > 9 && idle === 'rest';
  if (I.stun) {
    f = [FACE.dizzy[0] + 15 * Math.sin(L.t * 6), FACE.dizzy[1] + 12 * Math.sin(L.t * 6 + 2), 9 * Math.sin(L.t * 4)];
  } else if (L.ouch < .16) {
    f = FACE.ouch;
    hz *= 1.8;
  } else if (how === 'e') {
    f = FACE.brace;
    hz *= 2;
  } else if (how === 'w') f = FACE.weld;
  else if (I.won < 1.7) {
    f = FACE.happy;
    side = Math.sin(L.t * 9) > 0 ? 1 : -1;
  } else if (L.daze < .7) f = [50, -48, 8 * Math.sin(L.daze * 14) * (1 - L.daze / .7)];
  else if (I.sen > 0) f = FACE.fury;
  else if (I.loaded) f = FACE.loaded;
  else if (I.low) f = [FACE.scared[0], FACE.scared[1], 3 * Math.sin(L.t * 31)];
  else if (I.tgt || c > .3) f = FACE.aim.map((v, i) => mix(v, FACE.keen[i], k));
  else if (moving) f = FACE.drive;
  else if (idle === 'notice') {
    if (L.sleep) L.calm = 0;
    f = FACE.notice;
  } else if (idle === 'look') {
    f = FACE.curious;
    side = a.idle.look < 0 ? 1 : -1;
  } else if (nod) {
    f = FACE.sleepy;
    hz = .55; // they sink slowly
  }

  /* he nods off, then catches himself */
  if (L.sleep && !nod) {
    L.v[0] += 900;
    L.b = -.18;
    L.twice = 1;
  }
  L.sleep = nod;
  if (L.calm > 13.5) L.calm = 0;

  /* each shot makes him wince a little, a strong one more */
  if (a.shots !== L.shots) {
    const big = a.lastBig ? 1 : 0;
    if (dt > 0 && a.shots > L.shots) {
      L.v[0] -= (big ? 1500 : 330) * LIDS.much;
      L.v[1] += (big ? 1300 : 260) * LIDS.much;
    }
    L.shots = a.shots;
  }

  for (let i = 0; i < 3; i++) {
    const to = mix(FACE.rest[i], f[i], LIDS.much) * (i === 2 ? side : 1);
    let e;
    [e, L.v[i]] = spr(L.x[i] - to, L.v[i], i === 2 ? hz * .6 : hz, hz < 2 ? 1 : LIDS.z, dt);
    L.x[i] = to + e;
  }

  /* blinks: now and then, sometimes two. Less in a fight, a lot when he is scared */
  L.next -= dt * (I.low ? 2.2 : c > .3 ? .6 : 1);
  if (L.next <= 0 && !nod && how !== 'e') {
    L.n++;
    L.b = 0;
    L.twice = rnd(400 + L.n * 3) < .28 ? 1 : 0;
    L.next = LIDS.every * (.5 + 1.1 * rnd(401 + L.n * 3));
  }
  L.b += dt / Math.max(.05, LIDS.blink);
  if (L.b >= 1.15 && L.twice && L.b < 9) {
    L.b = 0;
    L.twice = 0;
  }
  const b = L.b < 0 || how === 'e' ? 0 : L.b < .3 ? L.b / .3 : L.b < .45 ? 1 : L.b < 1 ? 1 - (L.b - .45) / .55 : 0;
  const s = b * b * (3 - 2 * b);
  return (L.out = [mix(L.x[0], SHUT, s), mix(L.x[1], SHUT, s), cl(L.x[2], -11, 11) * (1 - s)]);
}

root.GimbalLids = { LIDS, FACE, WIDE, SHUT, AXLE, parts, bones, bonesOf, mind };
})(typeof window !== 'undefined' ? window : globalThis);
