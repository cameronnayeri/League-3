'use strict';
/* Gimbal's W as heat: the cutting beam and the place where it bites into the street. In the colours of hot metal, so W never looks like his cyan shots.
   Only the picture: where the beam goes and how fast comes from the rules (fx/gimbal.js, svLaser). What it leaves behind is the tar's own work (tar.js) */
window.GimbalHeat = (() => {
  // the sheets are always this long, the paint stops where the street is: nothing is built again while the beam runs
  const LONG = 760;
  /* from white hot to the last dull red. pal of the small pieces too: sparks, impact, light */
  const INKS = { cInk: '#1c0503', cRed: '#8f1303', cDeep: '#e23c04', cOrange: '#ff7a08', cGold: '#ffb62c', cPale: '#ffe89a', cWhite: '#fffcea' };

  const beamSheet = S => {
    const out = S.sheet();
    const box = (kind, a, b, w) => out.strip(kind, [[a, 0, w, w], [b, 0, w, w]]);
    box(0, -90, LONG, 90);
    box(1, 0, LONG, 26);
    box(2, -20, 90, 60);
    return out.done();
  };

  const SHAPES = `float px; float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); }
/* a pointed tongue, widest near its start. k: its direction, how long, how wide */
float tongue(vec2 p, vec4 k, float fat) { p = vec2(p.x * k.x + p.y * k.y, -p.x * k.y + p.y * k.x); float s = p.x / max(1.0, k.z); return s <= 0.0 || s >= 1.0 ? -99.0 : k.w * min(s / fat, (1.0 - s) / (1.0 - fat)) - abs(p.y); }`;
  // rounded like the numbers in a shader, so a step of time falls in the same picture as before
  const f32 = Math.fround;
  const side = i => (i % 2 ? -1 : 1);
  const BEAM = `uniform float uT, uL, uSeed, uStart, uPower, uRun; uniform vec4 uTongue[5]; uniform uvec2 uRow[2]; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
${SHAPES}
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); int k = int(vI.y + 0.5); float x = vP.x, y = vP.y; if (x > uL) discard; vec3 c; float cover = 0.0, swell = 1.0 + 0.7 * uStart;
  if (k == 0) { float d = abs(y), m = exp(-(x * x + y * y) / 1500.0), on = smoothstep(-20.0, 15.0, x) * (1.0 - smoothstep(uL - 40.0, uL, x)); gl_FragColor = vec4((vec3(0.42, 0.09, 0.01) * exp(-d / 14.0) * on * (1.0 - smoothstep(50.0, 88.0, d)) + vec3(0.6, 0.2, 0.03) * m) * uPower * swell, 0.0); return; }
  if (k == 1) { /* the beam: a hard white line, gold round it, an orange body, and a red rim that burns ragged and streams down toward the street */
    vec2 at = vec2((x - uRun) / 34.0, (x - uRun) / 13.0), rough = noiseOn(at, y > 0.0 ? uRow[0] : uRow[1]) - 0.5; float run = x - uRun, w = (11.0 + 4.0 * x / max(1.0, uL)) * swell, lick = rough.x, fine = rough.y, rim = w * (1.0 + 0.55 * lick + 0.3 * fine), d = rim - abs(y);
    c = mix(cRed, cDeep, edge(d - w * 0.12)); c = mix(c, cOrange, edge(w * (0.74 + 0.35 * lick) - abs(y))); c = mix(c, cGold, edge(w * (0.5 - 0.25 * fine) - abs(y)));
    float cut = noise(vec2(run / 60.0, y / 2.6), uSeed + 9.0); c = mix(c, cRed, edge((cut - 0.76) * 16.0) * edge(abs(y) - w * 0.36)); /* darker scales in the orange */
    c = mix(c, cPale, edge(w * 0.36 - abs(y))); c = mix(c, cWhite * 1.3, edge(w * 0.25 * (1.0 + 0.3 * fine) - abs(y))); cover = edge(d) * smoothstep(-1.0, 3.0, x); }
  else { /* the mouth: short uneven tongues, new ones 30 times a second */
    float d = -99.0; for (int i = 0; float(i) < 5.0 * uOne; i++) d = max(d, tongue(vec2(x + 3.0, y + (i % 2 == 0 ? -9.0 : 9.0)), uTongue[i], 0.2)); d = max(d, 13.0 * swell - length(vec2(x * 0.8, y)));
    c = mix(cDeep, cGold, edge(d - 1.6)); c = mix(c, cWhite * 1.2, edge(d - 4.0)); cover = edge(d); }
  gl_FragColor = vec4(c * cover, cover); }`;
  // the numbers that are the same in every pixel
  function beamWork(U, S) {
    const seed = U.uSeed.value;
    const swell = 1 + .7 * U.uStart.value;
    const st = Math.floor(f32(f32(U.uT.value) * 30));
    U.uRun.value = U.uT.value * 2600;
    U.uRow.value.set([S.row(3, seed), S.row(7, seed + 4), S.row(-3, seed), S.row(-7, seed + 4)]);
    U.uTongue.value.forEach((k, i) => {
      const an = side(i) * (.2 + .75 * S.hash(i, st, seed));
      k.set(Math.cos(an), Math.sin(an), (26 + 30 * S.hash(i, st + 50, seed)) * swell, 6 * swell);
    });
  }
  /* where it bites. x runs the way the laser runs, 0 is the spot */
  const HALF = 150;
  const biteSheet = S => {
    const out = S.sheet();
    out.strip(0, [
      [0, 0, 130, 130],
      [HALF * 2, 0, 130, 130]
    ]);
    return out.done();
  };

  const BITE = `uniform float uT, uSeed, uStart, uPower; uniform vec4 uTongue[9]; uniform uvec2 uRow[1]; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
${SHAPES}
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); vec2 p = vec2(vP.x - ${HALF}.0, vP.y); float r = length(p * vec2(0.85, 1.0)), big = 1.0 + 0.5 * uStart; vec3 c = vec3(0.5, 0.13, 0.015) * exp(-r / 26.0) * (1.0 - smoothstep(90.0, 128.0, r)) * uPower; float cover = 0.0;
  /* melted street thrown up in tongues: forward and to the sides, hardly back. Drawn anew 24 times a second, each picture its own */
  float d = -99.0; for (int i = 0; float(i) < 9.0 * uOne; i++) d = max(d, tongue(p - uTongue[i].xy * 9.0, uTongue[i], 0.22));
  float pool = 21.0 * big * (1.0 + 0.22 * (noiseOn(vec2(atan(p.y, p.x) * 2.0), uRow[0]).x - 0.5)) - r; d = max(d, pool);
  float o = edge(d + 2.0) * 0.7; vec3 hot = mix(cRed, cDeep, edge(d - 0.8)); hot = mix(hot, cOrange, edge(d - 2.0)); hot = mix(hot, cGold, edge(d - 4.2)); hot = mix(hot, cWhite * 1.35, edge(max(d - 7.0, pool - 6.0)));
  cover = max(o, edge(d)); c = c * (1.0 - cover) + mix(cInk, hot, edge(d)) * cover; gl_FragColor = vec4(c, cover); }`;
  function biteWork(U, S) {
    const seed = U.uSeed.value;
    const big = 1 + .5 * U.uStart.value;
    const st = Math.floor(f32(f32(U.uT.value) * 24));
    U.uRow.value.fill(S.row(st, seed));
    U.uTongue.value.forEach((k, i) => {
      const an = side(i) * (.08 + .17 * i * (.7 + .6 * S.hash(i, st, seed)));
      const r = S.hash(i, st + 100, seed);
      k.set(Math.cos(an), Math.sin(an), (i < 5 ? 62 + 84 * r : 30 + 30 * r) * big, (i < 5 ? 7.5 : 6) * big);
    });
  }
  const beam = { name: 'W beam', paint: BEAM, inks: INKS, nums: { uT: 0, uL: 100, uSeed: 1, uStart: 0, uPower: 1, uRun: 0 }, lists: { uTongue: 5 }, rows: { uRow: 2 }, work: beamWork };
  const bite = { name: 'W bite', paint: BITE, inks: INKS, nums: { uT: 0, uSeed: 1, uStart: 0, uPower: 1 }, lists: { uTongue: 9 }, rows: { uRow: 1 }, work: biteWork };
  (window.DRAWINGS ||= []).push(beam, bite); // made ready while the page loads, see warm() in vfx.js
  return { LONG, HALF, INKS, beam, beamSheet, bite, biteSheet };
})();
