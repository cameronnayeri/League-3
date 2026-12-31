'use strict';
/* Gimbal's R in motion: one laser from the moment it leaves until the last of its light is gone. 
   All of it at once, steady for about 53 ms, then the white is cut off and the cyan breaks into five streaks that run on and thin out. Q's strong shot is the same drawing, wider, slower to go (PACE) and with a strand inside for every lens it used.
   Also here: what a shot does to everyone it goes through (hit) and the light Q gathers before it (gather). Everything is worked out from the shot's age and its seed, so slow motion, pause and any frame rate show the same shot.
   This file is only the picture. When a shot leaves, along which line and whom it hits comes from the rules (fx/gimbal.js, svRShot). Shapes from strips.js, drawn by VX.drawing in vfx.js.
   x runs from the muzzle to the end, y across, in game units. The three sheets only give the paint room, the shapes are drawn in the paint */
window.GimbalShot = (() => {
  // the Workshop: whose shots to remember, and the last one, for its marks on the street
  const SEEN = { id: null, shot: null };
  // LIFE: seconds until nothing is left. BACK: room behind the start, the head jumps back while the beam stays
  const HALO = 0;
  const BEAM = 1;
  const MOUTH = 2;
  const LIFE = .152;
  const PACE = .58;
  const HITLIFE = .25;
  const BACK = 130;
  /* first: this piece starts at the muzzle (up close a shot has two pieces) */
  function build(S, L, half, first, big = 1) {
    const out = S.sheet();
    const box = (kind, a, b, w) => out.strip(kind, [[a, 0, w, w], [b, 0, w, w]]);
    box(HALO, -BACK - 110, L + 90, 155 + half);
    box(BEAM, -BACK, L + 2, half * 2.1);
    if (first) box(MOUTH, -BACK - 20, 60 + 150 * big, 92 * big);
    return out.done();
  }
  /* what changes when, in seconds of a plain shot. The other times are in the paint */
  const TIME = Timeline.make('R, the shot', { life: LIFE, tracks: { uShut: [[0, 1], [.053, 1], [.061, 0, 'in']] }, layers: { uShowHalo: 'Soft light', uShowBody: 'Cyan', uShowCore: 'White', uShowInk: 'Strokes', uShowMouth: 'Muzzle' } });
  const HITTIME = Timeline.make('R, the impact', { life: HITLIFE, tracks: { uFlash: [[0, 1], [.016, 1], [.055, 0, 'in']], uBurst: [[0, .55], [.02, 1, 'out'], [.11, 0, 'in']], uRest: [[0, 0], [.03, 1], [.09, .8], [.24, 0]] }, layers: { uShowFlash: 'Contact flash', uShowExit: 'Out of their back', uShowShards: 'Fragments', uShowRest: 'What lingers' } });
  /* how much light the shot gives at this age: all of it at once, then quickly gone. */
  const light = a => (a < .03 ? 1 : Math.max(0, 1 - (a - .03) / .06) ** 1.5);

  /* linear light, brighter than 1 is what glows */
  const INKS = { cInk: '#04102e', cNavy: '#08246b', cDeep: '#0a50c8', cBlue: '#0a90f2', cCyan: '#1fdcff', cPale: '#a9f7ff', cWhite: '#ffffff' };
  const PAINT = `uniform float uAge, uSeed, uLen, uOff, uAll, uFrom, uHalf, uLight, uTilt, uPower, uStrands, uBig, uShut, uShowHalo, uShowBody, uShowCore, uShowInk, uShowMouth; uniform sampler2D uInk; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
uniform vec4 uPiece[10], uStroke[12], uWind[6], uFine[3], uWedge[4], uRing[1]; uniform uvec2 uRow[13]; uniform float uPieces, uFines, uLate, uLoose, uKeep, uJet, uJetOn; // from work() below: nothing that is the same in every pixel is worked out in here
float H, px; // half the width that hurts, how many units one pixel is
float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); } // a clean border, also where two pieces with different numbers meet
/* a streak: pointed behind, fullest near its front. s: 0 to 1 along it */
float leaf(float s) { return s <= 0.0 || s >= 1.0 ? 0.0 : min(1.0, 1.55 * pow(s, 0.8) * pow(1.0 - s, 0.42)); }

void main() {
  if (uOff > 0.0 && vP.x < 0.0) discard; // the second piece starts where the first one ends
  H = uHalf; vec2 gx = dFdx(vP), gy = dFdy(vP); px = max(1e-3, length(vec2(gx.y, gy.y))); int kind = int(vI.y + 0.5); vec2 p = vec2(vP.x + uOff, vP.y); float x = p.x - uFrom, y = p.y; vec3 c = vec3(0.0); float cover = 0.0; // x: from the muzzle as it is now, p.x: along the shot, which stays where it is
  if (kind == 0) { /* soft light around it, only added */
    float d = max(0.0, abs(y) - H), e = smoothstep(-30.0, 20.0, x) * (1.0 - smoothstep(uAll - 60.0, uAll + 30.0, p.x)), m = exp(-dot(vec2(x - 26.0, y), vec2(x - 26.0, y)) / 3000.0);
    gl_FragColor = vec4((vec3(0.0, 0.15, 0.34) * 0.75 * exp(-d / 15.0) * (1.0 - smoothstep(60.0, 130.0, d)) * e + vec3(0.02, 0.24, 0.46) * m) * uLight, 0.0) * uShowHalo; return; }

  if (kind == 1) { /* ---------- the beam */
    float shape = (uPower > 0.5 ? mix(0.4, 1.0, smoothstep(-20.0, 95.0, x)) : 1.0 + 0.55 * pow(max(0.0, 1.0 - max(0.0, x) / 74.0), 2.0)) * sqrt(clamp((uAll - p.x) / 46.0, 0.0, 1.0)), hw = H * shape, a = abs(y) / H;
    vec2 n0 = noiseOn(vec2(p.x / 46.0), uRow[0]) - 0.5; float body = hw - abs(y), core = hw * (0.42 + 0.1 * (y > 0.0 ? n0.x : n0.y)) - abs(y);

    /* the white is cut off at once, then the cyan lets go from the muzzle on, in five pieces. Until a piece starts it fills its stretch from edge to edge, so all of them together are the whole beam. Then it becomes a streak that runs forward, thins and is gone at its own time. No fading */
      core = uShut < 0.02 ? -99.0 : (core + abs(y)) * uShut - abs(y);
      if (uPieces > -0.5) { float d = -99.0; for (int i = 0; float(i) < uPieces; i++) { vec4 at = uPiece[i * 2], how = uPiece[i * 2 + 1]; float s = (p.x - at.x) / max(1.0, at.y - at.x);
            vec2 n = noiseOn(vec2((p.x - at.z) / 30.0), uRow[i + 1]); float half1 = hw * 0.56 * mix(1.0, leaf(s) * how.y, how.x) * how.z - how.x * H * 0.13 * mix(n.x, n.y, at.w); half1 -= 6.0 * step(half1, 0.7); // thinner than a hair: nothing, not even its outline
            d = max(d, min(half1 - abs(y - how.w * hw), mix(min(p.x - at.x, at.y - p.x) + 3.0, 99.0, step(0.02, how.x)))); } body = min(body, d); }

    /* flat paint: blue at the rim, cyan, a paler band beside the white. uLate: what is left at the end is light, not dark paint */
    float grain = noise(vec2((p.x - uLoose) / 70.0, y / 5.0), uSeed + 3.0) - 0.5; c = mix(cBlue, cCyan, max(uLate, edge((0.86 + 0.3 * grain - a) * H))); c = mix(c, mix(cCyan, cPale, 0.35), edge((0.56 + 0.4 * grain - a) * H));
    /* strokes of torn ink. Dark cuts along the cyan (x navy, y a softer blue), then white ones (z) that tear the border of the core. Each runs at its own speed and gets longer.
       One is: where it starts, how long, its middle (its side is also which way it is turned) and how far to each side. The picture is asked for with its own step to the next pixel: without, the loop would be written out while it loads */
    vec3 ink = vec3(0.0);
    for (int n = 0; float(n) < 12.0 * uOne; n++) { vec4 k = uStroke[n]; vec2 g = vec2(1.0 / k.y, 0.36 * sign(k.z) / max(0.01, k.w)), q = vec2((p.x - k.x) / k.y, 0.53 + (y - k.z) * g.y);
      if (q.x >= 0.0 && q.x <= 1.0 && q.y >= 0.02 && q.y <= 0.98 && k.w >= 0.3) ink = max(ink, smoothstep(0.3, 0.7, textureGrad(uInk, q, gx * g, gy * g).r) * vec3(n < 4, n > 3 && n < 6, n > 5)); }
    float hot = ink.z; c = mix(c, cDeep, ink.y * uShowInk); c = mix(c, cNavy, ink.x * uShowInk);
    float thin2 = 1.0; if (uPower > 0.5) { /* Q's: a strand for every lens it used. They leave the mouth apart, wind round each other and run together into one core, thicker and thicker. Between them it is see-through, so whoever is in it can still be seen */
      float rim = max(uLate, edge((a - 0.76 - 0.3 * grain) * H)), join = smoothstep(uAll * 0.08, uAll * 0.62, p.x), solid = rim; c = mix(mix(cDeep, cBlue, edge(grain * 9.0 - 0.6)), c, rim);
      float close = mix(0.7, 0.13, join); for (int n = 0; float(n) < 2.0 * uStrands; n++) { bool near = float(n) >= uStrands; vec4 k = uWind[near ? n - int(uStrands) : n]; float an = p.x / 118.0 + k.x, front = cos(an); // first all that are behind, then all in front
        if ((front > 0.0) == near) { float w = H * (0.052 + 0.035 * front) * (0.55 + 0.9 * noiseOn(vec2(p.x / 90.0 - k.y), uRow[6 + int(k.z)]).x) * k.w, f = w - abs(y - sin(an) * hw * close); if (w >= 0.4) { float o = edge(f + 2.4); c = mix(mix(c, cNavy, o * 0.7), near ? cWhite : cCyan, edge(f)); solid = max(solid, o); } } }
      core = min(core, hw * mix(0.1, 0.3, join) * uShut - abs(y)); hot *= edge(hw * 0.42 - abs(y)); thin2 = mix(0.62, 1.0, solid); }
    float white = max(edge(core), hot * uShowInk * edge(hw * 0.58 - abs(y))) * uShowCore; c = mix(c, cPale, edge(core + 1.2) * 0.7 * uShowCore); c = mix(c, cWhite, white);
    cover = max(edge(body) * uShowBody * thin2, white); float line = edge(max(body, core) + 2.2) * (1.0 - cover) * (1.0 - 0.55 * uLate) * uShowBody; // a thin dark outline, so it reads on a light street
    /* fine strokes that got out, thinner than anything that hurts */
    for (int i = 0; float(i) < uFines; i++) { vec4 k = uFine[i]; float f = edge(k.w * leaf((p.x - k.x) / k.y) - abs(y - k.z)); c = mix(c, cCyan, f * (1.0 - cover)); cover = max(cover, f); }
    c = mix(cInk, c, cover / max(1e-3, max(cover, line))); cover = max(cover, line * 0.7); float root = clamp((x + 1.0) / px, 0.0, 1.0); cover *= root;
  } else { /* ---------- at the muzzle: the basic attack's wedge and two accents, bigger, and a ring of pressure in pieces. Gone by 60 ms */
    x /= uBig; y /= uBig; px /= uBig; float d = -99.0, hotter = -99.0;
    if (x > -4.0) { d = 27.0 * uKeep * pow(max(0.0, 1.0 - (x + 4.0) / uJet), 1.5) - abs(y); hotter = d - 5.0 * uKeep; }
    for (int i = 0; float(i) < 4.0 * uOne; i++) { vec4 k = uWedge[i]; vec2 r = vec2(x, y - k.x); r = vec2(r.x * k.y + r.y * k.z, -r.x * k.z + r.y * k.y); float s = r.x / k.w, f = s < 0.0 || s > 1.0 ? -99.0 : (i < 2 ? 11.0 : 6.05) * uKeep * min(1.0, s * 6.0) * pow(1.0 - s, 0.8) - abs(r.y); if (f > d) { d = f; hotter = f - 3.2 * uKeep; } }
    c = mix(mix(cBlue, cCyan, edge(d - 1.4)), cWhite * 1.25, edge(hotter)); cover = edge(d) * uJetOn;
    vec2 o = vec2((x - uRing[0].x) / uTilt, y); float arc = noiseOn(vec2(atan(o.y, o.x) * 1.9 + 7.0), uRow[12]).x, th = uRing[0].z * smoothstep(0.4, 0.62, arc), ring = edge(th - abs(length(o) - uRing[0].y)) * step(0.25, th) * uRing[0].w;
    c = mix(c, mix(cCyan, cPale, 0.5), ring * (1.0 - cover)); cover = max(cover, ring) * uShowMouth; }
  gl_FragColor = vec4(c * cover, cover);
}`;
  /* the numbers of a shot that are the same in every pixel */
  function work(U, S) {
    const v = k => U[k].value;
    const A = v('uAge') * 1000; // its age in milliseconds
    const seed = v('uSeed');
    const all = v('uAll');
    const H = v('uHalf');
    const shut = v('uShut');
    const strands = v('uStrands');
    const rnd = (i, k) => S.hash(i, k, seed);
    const side = i => (i % 2 ? -1 : 1);
    const T = Math.max(0, A - 18) / 500; // how far the strokes inside have run
    const late = S.smooth(66, 98, A);
    U.uLate.value = late;
    U.uLoose.value = 900 * T;
    // two lines of noise, see noiseOn() in strips.js. In uRow: the white's upper and lower edge, five pieces, six strands, the ring
    const line = (at, a, b, seed) => v('uRow').set([S.row(a, seed), S.row(b, seed)], at * 2);
    line(0, 4, -4, seed);
    line(12, 1, 1, seed + 6);

    /* the five pieces it comes apart into, three above and two below. -1: it has not come apart yet */
    let n = 0;
    if (A > 56) {
      const y = .48 - .1 * S.smooth(60, 100, A);
      for (let i = 0; i < 5; i++) {
        const top = i < 3;
        const k = top ? i : i - 3;
        const many = top ? 3 : 2;
        const long = all / many;
        const from = 57 + 6 * k + 7 * rnd(i, 61);
        const till = 104 + 9 * k + 26 * rnd(i, 62);
        const q = Math.min(1, Math.max(0, (A - from) / (till - from)));
        if (q >= 1) continue;
        const a = k ? long * (k + .45 * (rnd(i, 63) - .5)) : -130;
        const b = k === many - 1 ? all : long * (k + 1 + .45 * (rnd(i + 1, 63) - .5));
        const fy = (i * 3.7) % 1;
        const go = (90 + 270 * rnd(i, 64)) * q * (1.6 - .6 * q);
        v('uPiece')[n * 2].set(a + go + (b - a) * .42 * q, Math.min(all, b + go * 1.25), go, fy * fy * fy * (fy * (fy * 6 - 15) + 10));
        line(n + 1, Math.floor(i * 3.7), Math.floor(i * 3.7) + 1, seed + 2);
        v('uPiece')[n * 2 + 1].set(S.smooth(0, .3, q), .6 + .9 * rnd(i, 9), 1 - q * q * q, top ? y : -y);
        n++;
      }
    }
    U.uPieces.value = A > 56 ? n : -1;

    /* the ink: 0 to 3 navy, 4 and 5 blue, 6 to 11 white */
    [0, 1, 4, 5, 2, 3].forEach((i, j) => {
      const x = (all * (i + .7 * rnd(i, 12) - .3)) / 6 + 26 + (500 + 2600 * rnd(i, 11)) * T;
      v('uStroke')[j].set(x, (210 + 190 * rnd(i, 13)) * (1 + 5 * T), side(i) * H * (.62 + .12 * rnd(i, 14)), H * (.36 + .14 * rnd(i, 15)) * (1 - late));
    });
    for (let i = 0; i < 6; i++) {
      const x = (all * (i + .6 * rnd(i, 22) - .4)) / 6 + (900 + 2800 * rnd(i, 21)) * T;
      v('uStroke')[6 + i].set(x, (210 + 190 * rnd(i, 23)) * (1 + 6 * T), side(i) * H * .26, H * .4 * shut);
    }
    for (let i = 0; i < 6; i++) {
      line(6 + i, i * 5, i * 5, seed);
      v('uWind')[i].set((i * 6.28318) / Math.max(1, strands) - A * .045, A * .02, i, 1 - S.smooth(48 + 7 * i, 74 + 9 * i, A));
    }

    n = 0;
    for (let i = 0; i < 3; i++) {
      const w = 1.9 * (1 - S.smooth(60, 86 + 20 * rnd(i, 34), A));
      if (w < .15) continue;
      const x = all * (.12 + .27 * i + .12 * rnd(i, 31)) + T * (900 + 1500 * rnd(i, 33));
      v('uFine')[n++].set(x, (60 + 80 * rnd(i, 32)) * (1 + 4 * T), side(i) * H * (1.2 + .25 * rnd(i, 35)), w);
    }
    U.uFines.value = n;

    /* at the muzzle. A wedge: how far to its side it starts, its direction, its length */
    const k = Math.min(1, A / 56);
    const e = 1 - (1 - Math.min(1, A / 60)) ** 2;
    U.uKeep.value = 1 - k * k;
    U.uJet.value = 118 * (1 - .45 * k);
    U.uJetOn.value = k <= .99 ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      const an = (((i < 2 ? 40 : 17) + 9 * rnd(i, 51)) * side(i) * Math.PI) / 180;
      v('uWedge')[i].set(side(i) * (i < 2 ? 15 : 13), Math.cos(an), Math.sin(an), (i < 2 ? 62 : 92) * (.85 + .3 * rnd(i, 52)) * (.8 + .4 * k));
    }
    v('uRing')[0].set(6 + 62 * e, 27 + 42 * e, 5 * (1 - e * .85), A >= 2 && A <= 60 ? 1 : 0);
  }
  /* ---------- what it does to somebody it goes through. x runs the way the shot went, 0 is the middle of the body. A small hard flash where it goes in, everything else leaves by their back: a forked tongue, a few long fragments, and a sliver that stays a moment.
   Nothing round and nothing over the body, so they can still be seen */
  const HB = 80,
    HF = 250;

  const buildHit = (S, L) => {
    const out = S.sheet();
    out.strip(0, [[0, 0, 120, 120], [L, 0, 120, 120]]);
    return out.done();
  };

  const HITPAINT = `uniform float uAge, uSeed, uR, uSize, uFlash, uBurst, uRest, uShowFlash, uShowExit, uShowShards, uShowRest; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite; uniform vec4 uKite[36], uCoat[18]; uniform float uKites;
float px; float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); }
/* all of it is long kites, one after another. uKite: where it starts, its direction, how long, how wide, where along it is widest, and a round spot at its start. uCoat: how far in its white begins, how wide its dark outline is and how strong, and which colours.
   Colours 0: this kite and the next ones are one shape, painted with the last of them */
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))) / uSize; vec2 p = vec2(vP.x - ${HB}.0, vP.y) / uSize; vec3 c = cInk; float cover = 0.0, d = -99.0;
  for (int i = 0; float(i) < uKites; i++) { vec4 a = uKite[i * 2], b = uKite[i * 2 + 1], coat = uCoat[i]; vec2 q = p - a.xy; q = vec2(q.x * a.z + q.y * a.w, -q.x * a.w + q.y * a.z); float s = q.x / max(1.0, b.x);
    if (s > 0.0 && s < 1.0 && b.y >= 0.4) d = max(d, b.y * min(s / b.z, (1.0 - s) / (1.0 - b.z)) - abs(q.y)); d = max(d, b.w - length(q));
    if (coat.w > 0.5) { float e = edge(d), o = edge(d + coat.y) * (1.0 - e) * coat.z; c = mix(c, cNavy, o); c = mix(c, mix(coat.w < 1.5 ? mix(cBlue, cCyan, uRest) : coat.w < 2.5 ? cCyan : cPale, cWhite, edge(d - coat.x)), e); cover = max(cover, max(o, e)); d = -99.0; } }
  gl_FragColor = vec4(c * cover, cover); }`;
  function hitWork(U, S) {
    const v = k => U[k].value;
    const seed = v('uSeed');
    const R = v('uR') / v('uSize');
    const T = v('uAge');
    const flash = v('uFlash');
    const burst = v('uBurst');
    const rest = v('uRest');
    const rnd = (i, k) => S.hash(i, k, seed);
    const side = i => (i % 2 ? -1 : 1);
    const NONE = -1e4;
    let n = 0;
    const kite = (x, y, an, len, w, fat, spot, inset, line, dark, coat) => {
      v('uKite')[n * 2].set(x, y, Math.cos(an), Math.sin(an));
      v('uKite')[n * 2 + 1].set(len, w, fat, spot);
      v('uCoat')[n++].set(inset, line, dark, coat);
    };
    // what lingers
    if (v('uShowRest') > .5 && rest > 0) {
      for (let i = 0; i < 3; i++) {
        kite(R * .9 + 16 * i + 90 * T, side(i) * (5 + 9 * rnd(i, 1)), side(i) * (.1 + .2 * rnd(i, 2)), 20 + 26 * rnd(i, 3), 2.6 * rest, .3, NONE, 1e4, 0, 0, i === 2 ? 1 : 0);
      }
    }
    // the forked tongue out of their back
    if (v('uShowExit') > .5 && burst > 0) {
      for (let i = 0; i < 4; i++) {
        const an = i ? side(i) * (.24 + .17 * i + .12 * rnd(i, 11)) : .04;
        kite(R * .35, side(i) * 3, an, (i ? 78 + 48 * rnd(i, 12) : 150) * burst, (i ? 13 : 15) * burst, .3, NONE, 4.2, 2, .8, i === 3 ? 2 : 0);
      }
    }
    // fragments: thrown hard, slowed by the air, gone by getting thin
    for (let i = 0; i < 6 && v('uShowShards') > .5; i++) {
      const an = side(i) * (.08 + .62 * rnd(i, 21) * (.5 + .5 * rnd(i, 22)));
      const go = ((900 + 1300 * rnd(i, 23)) * (1 - Math.exp(-9 * T))) / 9;
      const k = Math.min(1, T / (.1 + .11 * rnd(i, 24)));
      if (k >= 1) continue;
      const w = (4.4 + 4.6 * rnd(i, 25)) * (1 - k * k);
      kite(R * .5 + Math.cos(an) * go, side(i) * 5 * rnd(i, 27) + Math.sin(an) * go, an, (32 + 34 * rnd(i, 26)) * (1.15 - .5 * k), w, .68, NONE, w * .36, 1.8, .75, 2);
    }
    // where it goes in
    if (v('uShowFlash') > .5 && flash > 0) {
      [1.42, -1.7, 2.35, -2.6, 3.05].forEach((an, i) => {
        kite(-R * .75, 0, an + .3 * (rnd(i, 31) - .5), (i < 2 ? 54 : 34) * (.75 + .5 * rnd(i, 32)) * flash, 7 * flash, .16, i ? NONE : 8.5 * flash, 1.5, 0, 0, i === 4 ? 3 : 0);
      });
    }
    U.uKites.value = n;
  }
  /* ---------- Q waits, then goes: light is drawn in from around the muzzle. x along the barrel, uK how far the attack
     has wound up */
  const buildGather = (S, L) => {
    const out = S.sheet();
    out.strip(0, [[0, 0, 110, 110], [L, 0, 110, 110]]);
    return out.done();
  };

  const GATHERPAINT = `uniform float uTime, uK, uN, uTilt, uMid, uBall, uStreaks; uniform vec4 uStreak[26]; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
void main() { float px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); vec2 p = vec2((vP.x - uMid) / uTilt, vP.y); vec3 c = vec3(0.0); float cover = 0.0;
  /* streaks on their way in, the last one is the ball of light in the middle. uStreak: which way it comes from, how far out it is, how long, how wide */
  for (int i = 0; float(i) <= uStreaks; i++) { bool ball = float(i) == uStreaks; // its flicker stays in here: far into a match a graphics card's sin() is a little different from the page's
    vec4 k = uStreak[i * 2]; float w = uStreak[i * 2 + 1].x, s = (dot(p, k.xy) - k.z) / k.w, y = dot(p, vec2(-k.y, k.x)) + 5.0 * s * s;
    float d = ball ? uBall * (1.0 + 0.08 * sin(uTime * 60.0)) - length(vec2((vP.x - uMid) * 0.9, vP.y)) : s < 0.0 || s > 1.0 ? -99.0 : w * (1.0 - s) * min(1.0, s * 8.0) - abs(y), e = clamp(d / px + 0.5, 0.0, 1.0); c = mix(c, mix(cCyan, cWhite, clamp((d - (ball ? 2.0 : 0.8)) / px, 0.0, 1.0)), e); cover = max(cover, e); }
  gl_FragColor = vec4(c * cover, cover); }`;
  function gatherWork(U, S) {
    const v = k => U[k].value;
    const f32 = Math.fround;
    const time = v('uTime');
    const K = v('uK');
    const many = Math.min(12, Math.floor(v('uN') + .5) + 2 + Math.floor(K * 5));
    let n = 0;
    for (let i = 0; i < many; i++) {
      const r0 = S.hash(i, 3, 5);
      // rounded step by step like a graphics card does it: late in a match the last digits show
      const go = f32(f32(f32(f32(time) * f32(1.5 + f32(.7) * r0)) + f32(K) * f32(1.3)) + r0 * 7);
      const f = go - Math.floor(go);
      const an = 6.28318 * S.hash(i, Math.floor(go), 9) + 1.5 * f;
      const w = (2.4 + 3.4 * K) * Math.sin(3.14159 * Math.min(1, f * 1.02));
      if (w < .3) continue;
      v('uStreak')[n * 2].set(Math.cos(an), Math.sin(an), 98 - 77 * f * f, 22 + 40 * f);
      v('uStreak')[n * 2 + 1].x = w;
      n++;
    }
    U.uStreaks.value = n;
    U.uBall.value = 4 + 13 * K;
  }
  const zeros = s => Object.fromEntries(s.split(' ').map(k => [k, 0]));
  const art = {
    name: 'R and Q beam',
    paint: PAINT,
    inks: INKS,
    pics: { uInk: 'vfx/ink.png' },
    lists: { uPiece: 10, uStroke: 12, uWind: 6, uFine: 3, uWedge: 4, uRing: 1 },
    rows: { uRow: 13 },
    work,
    nums: {
      ...zeros(
        'uAge uSeed uLen uOff uAll uFrom uHalf uLight uPower uStrands uShut uShowHalo uShowBody uShowCore uShowInk uShowMouth uPieces uFines uLate uLoose uKeep uJet uJetOn'
      ),
      uTilt: .4,
      uBig: 1
    }
  };
  const hit = {
    name: 'R impact',
    paint: HITPAINT,
    inks: INKS,
    nums: zeros('uAge uSeed uR uSize uFlash uBurst uRest uShowFlash uShowExit uShowShards uShowRest uKites'),
    lists: { uKite: 36, uCoat: 18 },
    work: hitWork
  };
  const gather = { name: 'Q gathering', paint: GATHERPAINT, inks: INKS, nums: { ...zeros('uTime uK uN uMid uBall uStreaks'), uTilt: .4 }, lists: { uStreak: 26 }, work: gatherWork };
  (window.DRAWINGS ||= []).push(art, hit, gather); // made ready while the page loads
  return { LIFE, PACE, HITLIFE, TIME, HITTIME, SEEN, build, light, art, hit, buildHit, HB, HF, gather, buildGather };
})();
