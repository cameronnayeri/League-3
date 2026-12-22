'use strict';
/* Servo's R as a drawing: one shot at its strongest, standing still. A study in the Workshop, the match does not use it yet.
   This file is only the picture: which shapes, where, and how each kind is painted. The shapes themselves come from strips.js, the drawing, glow and timing from vfx.js, the light on the street from env.light, like every other effect.
   Painted back to front: dark blades, the dark sheath, torn plates, shards, the beam, its white core, then the burst in the muzzle. They cover what is behind them, so the drawing keeps its darks. Only the soft light around it is added.
   x runs from the muzzle to the end, y across, in game units. Each piece has a seed and a place on the beam, so later its life can be played and each shot can differ a little */
window.ServoRay = (() => {
const LOOK0 = { core: 1, body: 1, shards: 1, long: 1, torn: 1, dark: 1, bloom: 1, seed: 1 }; // the Workshop's controls, 1 is the usual look
/* what the Workshop has set. on: shown, deg: which way he fires, bloom, light and real (what really hurts): switches, bare: nothing but Servo on a dark ground.
   motion: the moving look for his real shots (fx/servo-shot.js), '' is the live one, 'pulse' or 'breakup'. shot: the last one, for the marks on the street. hold: for checking only, a shot stands still at this many seconds */
const STUDY = { on: false, id: null, deg: 0, bloom: true, light: true, real: false, bare: false, motion: '', shot: null, hold: null, look: { ...LOOK0 } };
const DARK = 0, SHEATH = 1, PLATE = 2, SHARD = 3, BODY = 4, CORE = 5, LINE = 6, HALO = 7, RAIL = 8, FLASH = 9;

/* S: strips.js, L: how long the beam is, half: half the width that really hurts, look: LOOK0's numbers, rails: show that width */
function build(S, L, half, look, rails) {
  const out = S.sheet(), rnd = S.dice(look.seed), path = S.path, H = half * look.body, by = (v, k) => v * (1 + (rnd() * 2 - 1) * k), strip = (kind, st, tone) => out.strip(kind, st, tone, rnd() * 50);
  /* a blade: thickest a quarter of the way along, straight facets, a long point. One edge is fuller than the other */
  const blade = (kind, side, x, y, deg, len, w, tone, bend = 0, root = .35) => { len = by(len, .14) * look.long; w = by(w, .12) * (.45 + .55 * look.shards); if (look.shards < .04) return; const P = path(x * L / 620, y, by(deg, .12), len, bend, side), k = by(.24, .2);
    strip(kind, [[0, root, root * .8], [k * .6, .8, .72], [k, 1, .62], [k + .3, .56, .5], [.82, .2, .2], [1, 0, 0]].map(([t, a, b]) => [...P(t), (side > 0 ? a : b) * w, (side > 0 ? b : a) * w]), tone); };
  /* a torn plate: a ribbon that is pulled along with the beam, with bites out of its outer edge and a forked end */
  const plate = (side, x, y, deg, len, w, tone, bend) => { len = by(len, .16) * look.long; w = by(w, .12) * (.4 + .6 * look.shards); if (look.shards < .04) return; const P = path(x * L / 620, y, deg, len, bend, side), st = [], bites = 1 + Math.round(2 * Math.min(1.6, look.torn)), put = (t, o, i) => st.push([...P(t), (side > 0 ? o : i) * w, (side > 0 ? i : o) * w]);
    put(0, 0, .05); put(.07, .42, .3); let t = .1; for (let i = 0; i < bites; i++) { const n = (.82 - .1) / bites, full = Math.sin((.18 + .72 * (i / bites)) * Math.PI), step = n * by(1, .35), tear = Math.min(.92, .5 * look.torn * by(1, .5)); put(t, full * .7, .5 * full); put(t + step * .72, full * by(1, .15), .55 * full); put(t + step * .8, full * (1 - tear), .5 * full); t += step; } // each bite: a long rise and a sudden drop, like cloth tearing in the wind
    put(Math.min(.9, t + .04), .26, .2); put(1, 0, 0); strip(PLATE, st, tone); };
  /* a crisp line of light that thins out at both ends */
  const line = (x0, x1, y, w, tone, y1 = y) => strip(LINE, [[x0, y, 0, 0], [x0 + (x1 - x0) * .18, y + (y1 - y) * .18, w, w], [x0 + (x1 - x0) * .7, y + (y1 - y) * .7, w * .7, w * .7], [x1, y1, 0, 0]], tone);
  const up = rnd() < .5 ? 1 : -1, dn = -up, u = L / 620; // the heavier side: up or down


  strip(HALO, [[-170, 0, 190, 190], [L * .5, 0, 190, 190], [L + 90, 0, 190, 190]]);
  /* the darks. They sit behind everything, lean out further than the bright pieces and leave gaps between them */
  blade(DARK, up, 0, 24, 21, 196, 25, .1, -12); blade(DARK, up, 118, 26, 12, 170, 14, .3, -9);
  blade(DARK, dn, 4, 24, 19, 150, 22, .15, -11); blade(DARK, dn, 150, 20, 10, 190, 13, .2, -9);
  { const s = [], wide = 1.6, wob = x => 1 + .06 * Math.sin(x * .017 + look.seed); for (let i = 0; i <= 28; i++) { const t = i / 28, x = t * L * .93, w = H * wide * (1 - Math.pow(t, 7)); s.push([x, 0, Math.max(0, w * wob(x)), Math.max(0, w * .92 * wob(x + 400))]); } strip(SHEATH, s); } // the deep blue around the beam: clearly darker than what hurts
  /* torn plates, pulled along beside it */
  plate(up, 150, 44, 12, 214, 18, .4, -20); plate(up, 396, 22, 2, 96, 8, .3, 0);
  plate(dn, 66, 40, 13, 150, 13, .3, -18); plate(dn, 300, 22, 4, 128, 10, .55, -6);
  /* shards: a few big ones, each with room around it. Two that share a root leave a sharp notch */
  blade(SHARD, up, 2, 27, 41, 88, 17, .3, -10); blade(SHARD, up, 28, 17, 30, 178, 25, .62, -13); blade(SHARD, up, 128, 11, 19, 122, 16, .9, -7); blade(SHARD, up, 232, 11, 14, 74, 9, .8, -4);
  blade(SHARD, up, 142, 84, 22, 92, 9, .5, -4, .05);
  blade(SHARD, dn, 4, 24, 29, 84, 16, .45, -10); blade(SHARD, dn, 104, 13, 17, 150, 17, .8, -8); blade(SHARD, dn, 214, 11, 15, 84, 11, .85, -5);
  blade(SHARD, dn, 104, 58, 20, 62, 7, .6, -4, .05);
  /* the beam: one even width, exactly as wide as what hurts, opening up to the whole mouth of the head in the first stretch, and a long clean point at the end */
  const mouth = (x, w, open, reach) => w + (open - w) * Math.pow(Math.max(0, 1 - x / (reach * u)), 2.4), tip = (x, from, to) => { const k = Math.min(1, Math.max(0, (x - from) / (to - from))); return Math.sqrt(Math.max(0, 1 - k)) * (1 - .35 * k); };
  const tube = (kind, w, open, reach, from, to, rough, n) => { const s = [], a = rnd() * 9, b = rnd() * 9; for (let i = 0; i <= n; i++) { const t = i / n, x = to * (t < .3 ? t * .8 : .24 + (t - .3) * .76 / .7), m = mouth(x, w, open, reach) * tip(x, from, to), e = p => 1 + rough * (Math.sin(x * .031 + p) * .6 + Math.sin(x * .083 + p * 2.3) * .4); s.push([x, 0, m * e(a), m * e(b + 4)]); } strip(kind, s); };
  tube(BODY, H, 43, 96, L * .91, L, .02 * look.torn, 64);
  tube(CORE, H * .44 * look.core, 25 * (.6 + .4 * look.core), 100, L * .85, L * .97, .1 * look.torn, 72);
  /* bright pieces on top: they tie the shards to the beam */
  blade(SHARD, up, 20, 12, 17, 112, 12, 1, -10); blade(SHARD, dn, 30, 12, 15, 92, 11, 1, -9);
  /* lines of speed: a few long ones, not a rain of them */
  const q = Math.min(1.5, look.shards); if (q > .04) { line(150 * u, 392 * u, up * (H + 17), 1.5 * q, .5); line(300 * u, 560 * u, dn * (H + 12), 1.3 * q, .6); line(56 * u, 214 * u, dn * 47, 1.4 * q, .4, dn * 56); line(420 * u, 548 * u, up * (H + 9), 1.1 * q, .8); }
  /* a few broken off chips, near the muzzle */
  for (const [s, x, y, d, l, w, t] of [[up, 70, 70, 24, 22, 4, .6], [up, 232, 47, 12, 26, 3.4, .5], [dn, 128, 60, 20, 24, 3.6, .5], [dn, 330, 34, 8, 24, 3, .7], [up, 26, 58, 38, 18, 3.6, .2]]) blade(SHARD, s, x, y, d, l, w, t, 0, .2);
  /* the burst in the mouth: uneven white wedges out of the opening, over a hot heart */
  for (const [s, y, d, l, w] of [[up, 20, 27, 62, 7], [up, 32, 38, 34, 5], [dn, 18, 24, 54, 7], [dn, 31, 34, 40, 5.5], [up, 7, 9, 104, 8], [dn, 7, 8, 78, 7]]) blade(FLASH, s, -3, y, d, l, w, 1, -4, .7);
  if (rails) for (const s of [1, -1]) strip(RAIL, [[0, s * half, 1.1, 1.1], [L, s * half, 1.1, 1.1]]);
  return out.done(); }

/* linear light, brighter than 1 is what glows */
const INKS = { cInk: '#050a1c', cNavy: '#0a1c4e', cDeep: '#0b47b4', cBlue: '#0a86ee', cCyan: '#19d3ff', cPale: '#a4f6ff', cWhite: '#ffffff' };
const PAINT = `uniform float uDark, uGlow, uLen, uHalf; uniform vec3 cInk, cNavy, cDeep, cBlue, cCyan, cPale, cWhite;
void main() {
  float left = vE.y - vE.x, right = vE.x + vE.z, inside = min(left, right), v = (vE.x + vE.z) / max(1e-3, vE.y + vE.z); // v: 0 at the right edge, 1 at the left
  float cover = drawnEdge(vE), t = vI.x, tone = vI.z, seed = vSeed /* flat: rounded a little differently in every pixel, the numbers made from it would be speckles */, along = vP.x, y = abs(vP.y) / uHalf, add = 0.0; int k = int(vI.y + 0.5); vec3 c = cCyan;
  float out1 = vP.y > 0.0 ? v : 1.0 - v; // 0 at the side of the beam, 1 at the outer edge
  float grain = noise(vec2(along / 74.0, vP.y / 5.5 + 0.8 * noise(vec2(along / 130.0, vP.y / 16.0), seed)), seed + 3.0); // long brush strokes along the beam
  if (k == 0) { c = mix(cInk, cNavy, 0.25 + tone); c = mix(c, cDeep, crisp(0.24 - out1 + 0.25 * grain - 0.35 * t) * 0.75); cover *= uDark; }
  else if (k == 1) { float b = noise(vec2(along / 160.0, vP.y > 0.0 ? 2.0 : 9.0), seed) - 0.5; c = mix(cNavy, cDeep, crisp(1.36 + 0.24 * b - y)); cover *= 0.5 + 0.45 * min(1.0, uDark) * (1.0 - smoothstep(0.75, 1.0, t)); }
  else if (k == 2) { c = mix(cNavy, cDeep, 0.35 + tone * 0.8); c = mix(c, cBlue, crisp(0.62 - out1 + 0.5 * (grain - 0.5) - 0.25 * t)); c = mix(c, cCyan, crisp(0.2 + 0.28 * tone - out1 + 0.45 * (grain - 0.5) - 0.3 * t) * 0.9); c = mix(c, cInk, crisp(1.5 * uDark - max(0.0, vP.y > 0.0 ? left : right)) * 0.85); }
  else if (k == 3) { /* two facets with a hard ridge between them, a hot root, and a dark line under the shaded edge */
    float ridge = mix(0.52, 0.4, t), lit = crisp(ridge - out1); vec3 sh = mix(cDeep, cBlue, smoothstep(0.0, 0.8, tone)), li = mix(cBlue, cCyan, smoothstep(0.1, 0.55, tone)); c = mix(sh, li, lit);
    c = mix(c, mix(cCyan, cPale, tone), crisp(0.34 + 0.3 * tone - t - 1.1 * abs(out1 - ridge * 0.62)) * step(0.35, tone)); c = mix(c, cPale, crisp(0.13 - abs(out1 - ridge)) * crisp(0.8 - t) * smoothstep(0.2, 0.6, tone) * 0.85);
    c = mix(c, cNavy, crisp(1.3 - max(0.0, vP.y > 0.0 ? left : right)) * (1.0 - 0.6 * smoothstep(0.8, 1.0, tone)) * min(1.0, uDark)); }
  else if (k == 4) { /* the beam. Flat layers whose borders wander slowly along it: blue at the rim, then two cyans */
    float e = min(left, right) / max(1.0, uHalf), n = grain - 0.5; c = mix(cBlue, cCyan, crisp(e - 0.17 - 0.2 * n)); c = mix(c, mix(cCyan, cPale, 0.55), crisp(e - 0.44 - 0.34 * n)); 
    float slit = crisp(noise(vec2(along / 58.0, vP.y / 2.3), seed + 9.0) - 0.8 + 0.06 * (1.0 - uDark)) * crisp(e - 0.12) * smoothstep(60.0, 150.0, along) * (1.0 - smoothstep(0.7, 0.95, along / uLen)); c = mix(c, cBlue, slit * 0.85); }
  else if (k == 5) { c = cWhite; float e = min(left, right); c = mix(cPale, cWhite, crisp(e - 0.9)); float n = noise(vec2(along / 66.0, vP.y / 4.2 + 1.4 * noise(vec2(along / 90.0, 3.0), seed)), seed + 1.0); c = mix(c, cPale, crisp(n - 0.6) * crisp(e - 1.5) * (1.0 - smoothstep(0.35, 0.75, along / uLen))); c = mix(c, cCyan, crisp(n - 0.72) * crisp(e - 2.5) * (1.0 - smoothstep(90.0, 170.0, along))); }
  else if (k == 6) { c = mix(cBlue, cPale, tone); }
  else if (k == 7) { float d = max(0.0, abs(vP.y) - uHalf * 0.8), e = smoothstep(-60.0, 10.0, along) * (1.0 - smoothstep(uLen - 90.0, uLen + 50.0, along)), m = exp(-pow(length(vec2(along - 34.0, vP.y)) / 58.0, 2.0)); add = 1.0; c = (vec3(0.0, 0.13, 0.3) * exp(-d / 24.0) * 0.8 * (1.0 - smoothstep(70.0, 150.0, d)) * e + vec3(0.0, 0.2, 0.42) * m * 0.7) * uGlow; cover = 1.0; }
  else if (k == 8) { c = vec3(1.0, 0.62, 0.02); }
  else { c = mix(cPale, cWhite, crisp(0.72 - t)); }
  gl_FragColor = vec4(c * cover, add > 0.5 ? 0.0 : cover);
}`;
return { LOOK0, STUDY, build, art: { paint: PAINT, inks: INKS, nums: { uDark: 1, uGlow: 1, uLen: 1, uHalf: 15 } } }; })();
