'use strict';
/* Servo's W as heat: the cutting beam and the place where it bites into the street. In the colours of hot metal, so W never looks like his cyan shots.
   cut and spot are the cutting laser: light, not a drawn stick. beam and bite are the look before it, kept behind the switch ServoLook 'laser'.
   Only the picture: where the beam goes and how fast comes from the rules (fx/servo.js, svLaser). What it leaves behind is the tar's own work (tar.js) */
window.ServoHeat = (() => {
const LONG = 760; // the sheets are always this long, the paint stops where the street is: nothing is built again while the beam runs
/* from white hot to the last dull red. pal of the small pieces too: sparks, impact, light */
const INKS = { cInk: '#1c0503', cRed: '#8f1303', cDeep: '#e23c04', cOrange: '#ff7a08', cGold: '#ffb62c', cPale: '#ffe89a', cWhite: '#fffcea' };
const beamSheet = S => { const out = S.sheet(), box = (kind, a, b, w) => out.strip(kind, [[a, 0, w, w], [b, 0, w, w]]); box(0, -90, LONG, 90); box(1, 0, LONG, 26); box(2, -20, 90, 60); return out.done(); };
const SHAPES = `float px; float edge(float d) { return clamp(d / px + 0.5, 0.0, 1.0); } float rnd(int i, int k, float s) { return hash(ivec2(i, k), s); }
float kite(vec2 p, vec2 a, float an, float len, float w, float fat) { p -= a; p = vec2(p.x * cos(an) + p.y * sin(an), -p.x * sin(an) + p.y * cos(an)); float s = p.x / max(1.0, len); return s <= 0.0 || s >= 1.0 || w < 0.4 ? -99.0 : w * min(s / fat, (1.0 - s) / (1.0 - fat)) - abs(p.y); }`;
const BEAM = `uniform float uT, uL, uSeed, uStart, uPower; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
${SHAPES}
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); int k = int(vI.y + 0.5); float x = vP.x, y = vP.y; if (x > uL) discard; vec3 c; float cover = 0.0, swell = 1.0 + 0.7 * uStart;
  if (k == 0) { float d = abs(y), m = exp(-(x * x + y * y) / 1500.0), on = smoothstep(-20.0, 15.0, x) * (1.0 - smoothstep(uL - 40.0, uL, x)); gl_FragColor = vec4((vec3(0.42, 0.09, 0.01) * exp(-d / 14.0) * on * (1.0 - smoothstep(50.0, 88.0, d)) + vec3(0.6, 0.2, 0.03) * m) * uPower * swell, 0.0); return; }
  if (k == 1) { /* the beam: a hard white line, gold round it, an orange body, and a red rim that burns ragged and streams down toward the street */
    float run = x - uT * 2600.0, w = (11.0 + 4.0 * x / max(1.0, uL)) * swell, lick = noise(vec2(run / 34.0, sign(y) * 3.0), uSeed) - 0.5, fine = noise(vec2(run / 13.0, sign(y) * 7.0), uSeed + 4.0) - 0.5, rim = w * (1.0 + 0.55 * lick + 0.3 * fine), d = rim - abs(y);
    c = mix(cRed, cDeep, edge(d - w * 0.12)); c = mix(c, cOrange, edge(w * (0.74 + 0.35 * lick) - abs(y))); c = mix(c, cGold, edge(w * (0.5 - 0.25 * fine) - abs(y)));
    float cut = noise(vec2(run / 60.0, y / 2.6), uSeed + 9.0); c = mix(c, cRed, edge((cut - 0.76) * 16.0) * edge(abs(y) - w * 0.36)); /* darker scales in the orange */
    c = mix(c, cPale, edge(w * 0.36 - abs(y))); c = mix(c, cWhite * 1.3, edge(w * 0.25 * (1.0 + 0.3 * fine) - abs(y))); cover = edge(d) * smoothstep(-1.0, 3.0, x); }
  else { /* the mouth: short uneven tongues, new ones 30 times a second */
    float st = floor(uT * 30.0), d = -99.0; for (int i = 0; i < 5; i++) { float up = i % 2 == 0 ? 1.0 : -1.0; d = max(d, kite(vec2(x, y), vec2(-3.0, up * 9.0), up * (0.2 + 0.75 * rnd(i, int(st), uSeed)), (26.0 + 30.0 * rnd(i, int(st) + 50, uSeed)) * swell, 6.0 * swell, 0.2)); } d = max(d, 13.0 * swell - length(vec2(x * 0.8, y)));
    c = mix(cDeep, cGold, edge(d - 1.6)); c = mix(c, cWhite * 1.2, edge(d - 4.0)); cover = edge(d); }
  gl_FragColor = vec4(c * cover, cover); }`;
/* where it bites. x runs the way the laser runs, 0 is the spot */
const HALF = 150, biteSheet = S => { const out = S.sheet(); out.strip(0, [[0, 0, 130, 130], [HALF * 2, 0, 130, 130]]); return out.done(); };
const BITE = `uniform float uT, uSeed, uStart, uPower; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
${SHAPES}
void main() { px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))); vec2 p = vec2(vP.x - ${HALF}.0, vP.y); float r = length(p * vec2(0.85, 1.0)), big = 1.0 + 0.5 * uStart; vec3 c = vec3(0.5, 0.13, 0.015) * exp(-r / 26.0) * (1.0 - smoothstep(90.0, 128.0, r)) * uPower; float cover = 0.0;
  /* melted street thrown up in tongues: forward and to the sides, hardly back. Drawn anew 24 times a second, each picture its own */
  int st = int(floor(uT * 24.0)); float d = -99.0; for (int i = 0; i < 9; i++) { float up = i % 2 == 0 ? 1.0 : -1.0, a = up * (0.08 + 0.17 * float(i) * (0.7 + 0.6 * rnd(i, st, uSeed))), len = (i < 5 ? 62.0 + 84.0 * rnd(i, st + 100, uSeed) : 30.0 + 30.0 * rnd(i, st + 100, uSeed)) * big; d = max(d, kite(p, vec2(cos(a), sin(a)) * 9.0, a, len, (i < 5 ? 7.5 : 6.0) * big, 0.22)); }
  float pool = 21.0 * big * (1.0 + 0.22 * (noise(vec2(atan(p.y, p.x) * 2.0, float(st)), uSeed) - 0.5)) - r; d = max(d, pool);
  float o = edge(d + 2.0) * 0.7; vec3 hot = mix(cRed, cDeep, edge(d - 0.8)); hot = mix(hot, cOrange, edge(d - 2.0)); hot = mix(hot, cGold, edge(d - 4.2)); hot = mix(hot, cWhite * 1.35, edge(max(d - 7.0, pool - 6.0)));
  cover = max(o, edge(d)); c = c * (1.0 - cover) + mix(cInk, hot, edge(d)) * cover; gl_FragColor = vec4(c, cover); }`;
const beam = { paint: BEAM, inks: INKS, nums: { uT: 0, uL: 100, uSeed: 1, uStart: 0, uPower: 1 } }, bite = { paint: BITE, inks: INKS, nums: { uT: 0, uSeed: 1, uStart: 0, uPower: 1 } };
/* ---------- the cutting laser ----------
   Where it covers, it covers only a little: enough to stay amber over a white shop front and over bright melt, where light that is only added would vanish. No step in brightness anywhere but at the filament, so no edge of a tube */
const cutSheet = S => { const out = S.sheet(); out.strip(0, [[-6, 0, 62, 62], [LONG, 0, 62, 62]]); out.strip(1, [[-46, 0, 46, 46], [46, 0, 46, 46]]); return out.done(); };
const CUT = `uniform float uT, uL, uSeed, uStart, uPower; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
void main() { float px = max(1e-3, length(vec2(dFdx(vP.y), dFdy(vP.y)))), x = vP.x, d = abs(vP.y), cover; vec3 c;
  if (vI.y > 0.5) { /* the mouth: a small glow that sits in the ring of lenses */ float r = length(vP), out1 = 1.0 - smoothstep(30.0, 45.0, r); c = (cWhite * 1.5 * exp(-r * r / 34.0) + cGold * 0.55 * exp(-r * r / 150.0) + cDeep * 0.2 * exp(-r / 13.0)) * out1 * (1.0 + 0.6 * uStart); cover = 0.8 * exp(-r * r / 60.0); }
  else { if (x > uL + 3.0) discard; /* the filament. Thicker and thinner spots run down it, slow swells and fine ones. Never thinner than a pixel or two, however far away */
    float slow = noise(vec2((x - uT * 1700.0) / 95.0, 1.5), uSeed), fine = noise(vec2((x - uT * 3000.0) / 24.0, 7.5), uSeed + 3.0), live = 0.72 + 0.4 * slow + 0.2 * fine, foot = smoothstep(uL - 170.0, uL, x), tip = 1.0 - smoothstep(uL - 60.0, uL, x), on = smoothstep(-3.0, 4.0, x) * (1.0 - smoothstep(uL - 2.0, uL + 3.0, x));
    float w = max(1.7, 1.1 * px) * (0.88 + 0.24 * slow + 0.25 * foot + 0.6 * uStart), core = 1.0 - smoothstep(w * 0.6, w * 1.15 + px * 0.5, d), e = d / (w + max(3.4 + 1.2 * slow, 2.0 * px)), edge = exp(-e * e * e * 1.4), far = exp(-d / 13.0) * (1.0 - smoothstep(42.0, 60.0, d)) * tip;
    c = (vec3(3.2) * core * live + mix(cOrange, cGold, 0.4 + 0.12 * live) * (0.7 + 0.25 * live) * edge * (1.0 - core) + cOrange * far * 0.05) * on * (1.0 + 0.4 * uStart); cover = max(core, max(0.95 * edge, 0.12 * far)) * on; } // the edge covers almost all that is behind it: over a white window and over the bright seam it stays a dark orange line on both sides of the white
  gl_FragColor = vec4(c * uPower, cover); }`;
/* where it bites, on the street. x runs the way the laser runs, 0 is the spot. The brightest thing of the whole ability: a white core drawn out along the way it runs, blunt in front and a tail behind, with a narrow hot rim. The seam behind it is the tar's own (tar.js, cut) */
const spotSheet = S => { const out = S.sheet(); out.strip(0, [[0, 0, 110, 110], [HALF * 2, 0, 110, 110]]); return out.done(); };
const SPOT = `uniform float uT, uSeed, uStart, uPower; uniform vec3 cInk, cRed, cDeep, cOrange, cGold, cPale, cWhite;
void main() { vec2 p = vec2(vP.x - ${HALF}.0, vP.y); float big = 1.0 + 0.45 * uStart, tail = clamp(-p.x / 46.0, 0.0, 1.0), flick = 0.94 + 0.12 * noise(vec2(uT * 45.0, 2.5), uSeed);
  float r = length(vec2(p.x > 0.0 ? p.x / 13.0 : p.x / 46.0, p.y / (10.0 - 5.0 * tail))) / (big * flick), rag = 1.0 + 0.3 * (noise(vec2(p.x / 11.0 + uT * 110.0, p.y / 7.0), uSeed) - 0.5) * smoothstep(0.1, 0.8, tail); r *= rag;
  float core = 1.0 - smoothstep(0.7, 0.95, r), rim = 1.0 - smoothstep(0.95, 1.75, r), wide = length(p * vec2(p.x > 0.0 ? 1.0 : 0.6, 1.0)) / big, end = 1.0 - smoothstep(60.0, 100.0, length(p));
  vec3 c = vec3(4.5) * core + mix(cGold, cOrange, smoothstep(0.8, 1.15, r)) * 1.15 * rim * (1.0 - core) + cOrange * 0.32 * exp(-wide / 13.0) * end; gl_FragColor = vec4(c * uPower, max(max(core, 0.95 * rim), 0.35 * exp(-wide / 13.0) * end)); }`;
const cut = { ...beam, paint: CUT }, spot = { ...bite, paint: SPOT };
(window.DRAWINGS ||= []).push(beam, bite, cut, spot); // made ready while the page loads, see warm() in vfx.js
return { LONG, HALF, INKS, beam, beamSheet, bite, biteSheet, cut, cutSheet, spot, spotSheet }; })();
