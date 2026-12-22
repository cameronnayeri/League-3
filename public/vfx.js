/* Effects drawn by shaders, on their own layer over the game picture. The layer has its own glow (bloom) and tone mapping,
   so effects can be brighter than white and glow, while the city and the characters keep their flat look.
   Eon's Q: the bolt (finite helical strokes that stay where the head passed and wear away there), a release flash and a landing flash.
   Its numbers are Q below, with sliders on the effects page. Pictures: public/vfx/, made by people/Omie/fx/make_height.js from image AI strokes.
   Lessons from making it: people/Omie/fx/VFX_LESSONS.md. No game rules here. */
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/* Eon's Q, the approved version. Sizes in game units, times in seconds */
const Q0 = {
  length: 380, headWidth: 52, quadWidth: 76, capLength: .34, softness: .47, ovalMiddle: .62, ovalPoint: .75, morph: .12, morphSize: 380, morphSpeed: 2.5, height: 103,
  wobble: .1, ageWobble: 2, cut: .32, edgeSoftness: .28, solidity: .95, backing: .2, erodeBy: .35, erodeAmount: .6, deathFrom: .8, headFade: .14, hiCut: .9, hiAmount: 1,
  strandSpacing: 73, strandLengthMin: 120, strandLengthMax: 320, sweepMin: 100, sweepMax: 300, radiusMin: 12, radiusMax: 35, thicknessMin: 12, thicknessMax: 35, crossBright: .5,
  strandWidth: 1.3, strandOpacity: .85, strandFeather: .15, brightVary: .6, highlightBreaks: .6, diffuseAmount: .23, diffuseWidth: 2.25, bridge: .8,
  headLength: .8, headSquash: .78, headPoint: .5, headFeather: .7, headInto: .7, headWarp: .25, headSharpness: 1.2, headSolidity: .6, hotSpot: .8, hotTight: 2,
  darkColour: '#1d7684', tailColour: '#209b9d', bodyColour: '#60efd5', headColour: '#32bcff', brightColour: '#dcfff4', coreColour: '#d9ffff', transitionColour: '#48e5f5', transitionAmount: 1, tailFade: .15,
  releaseSize: 150, releaseTime: .14, landSize: 130, landTime: .2, flashBright: 2.2,
  resolution: .33, glow: .46, glowSpread: 0, glowFrom: .35,
};
/* the sliders: key, name, low, high, step */
const QLIST = [
  ['length', 'Length', 100, 800, 5], ['headWidth', 'Width', 20, 120, 1], ['height', 'Height above the street', 40, 160, 1], ['morph', 'Outline wobble', 0, .5, .01],
  ['strandSpacing', 'Strokes: space between', 20, 200, 1], ['strandWidth', 'Strokes: thickness', .3, 3, .05], ['strandOpacity', 'Strokes: solidity', 0, 1, .01], ['sweepMax', 'Strokes: most turn (degrees)', 0, 720, 5],
  ['brightVary', 'Strokes: brightness changes', 0, 1, .01], ['highlightBreaks', 'Highlights come and go', 0, 1, .01], ['diffuseAmount', 'Soft layer under the strokes', 0, 1, .01], ['bridge', 'Glowing link into the head', 0, 1, .01],
  ['erodeBy', 'Trail gone after (seconds)', .05, 1.5, .01], ['erodeAmount', 'How hard age wears it away', 0, 1.5, .01], ['backing', 'Fill between the strokes', 0, 1, .01], ['tailFade', 'Tail see-through', 0, 1, .01],
  ['headLength', 'Head length', .3, 2, .01], ['headSquash', 'Head thickness', .3, 1.5, .01], ['headSolidity', 'Head solidity', 0, 1, .01], ['hotSpot', 'Brightest spot', 0, 3, .05],
  ['releaseSize', 'Release flash size', 0, 400, 5], ['releaseTime', 'Release flash time', .03, .5, .01], ['landSize', 'Landing flash size', 0, 400, 5], ['landTime', 'Landing flash time', .03, .6, .01], ['flashBright', 'Flash brightness', 0, 6, .05],
  ['glow', 'Glow strength', 0, 2, .01], ['glowFrom', 'Glow starts at brightness', 0, 2, .01], ['resolution', 'Effect sharpness', .15, 1, .01],
];
const COLOURS = [['headColour', 'Head'], ['coreColour', 'Brightest spot'], ['transitionColour', 'Between head and body'], ['bodyColour', 'Body'], ['tailColour', 'Tail'], ['darkColour', 'Stroke edges'], ['brightColour', 'Highlights']];
const Q = { ...Q0 }; try { const k = JSON.parse(localStorage.eonq || '{}'); for (const n in k) if (n in Q0) Q[n] = k[n]; } catch {}
const keepQ = () => { try { localStorage.eonq = JSON.stringify(changed()); } catch {} };
const changed = () => Object.fromEntries(Object.keys(Q0).filter(k => Q[k] !== Q0[k]).map(k => [k, Q[k]]));

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const BOLT_FS = `
uniform float uTime, uLen, uHeadW, uCapLen, uSoft, uQuadW, uPad, uDeath, uMorph, uMorphSize, uMorphSpeed, uOvalMid, uOvalPoint, uWobble, uCut, uEdge, uSolid, uBacking;
uniform float uHeadSolid, uHeadSharp, uHot, uHiCut, uHiAmount, uAfter, uErodeBy, uAgeWobble, uHeadLen, uTransAmt, uTailFade, uBridge;
uniform float uHeadSquash, uHeadPoint, uHeadFeather, uHeadInto, uHeadWarp, uHotTight, uStrandW, uStrandOp, uStrandFeather, uBrightVary, uErodeAmt, uDiffAmt, uDiffW, uHiBreak;
uniform float uTipS, uSpacing, uLenMin, uLenMax, uSweepMin, uSweepMax, uRadMin, uRadMax, uThMin, uThMax, uSeed, uCross;
uniform vec3 uDarkColour, uTailColour, uBodyColour, uHeadColour, uBrightColour, uCoreColour, uTransColour;
uniform sampler2D uStrokes, uNoise;
varying vec2 vUv;
float hash1(float k, float s) { return fract(sin(k * 127.1 + s * 311.7) * 43758.5453); }
/* finite strands: separate strokes born along the path, each making part of a turn around the flight line. s: distance along the path, y: across.
   Out: the tallest height, the extra where they cross, how lit the tallest one is, the soft wider layer, and whether its highlight shows here */
void strands(float s, float y, out float best, out float crossing, out float lit, out float diff, out float gate) {
  float sum = 0.0, k0 = floor((s - uLenMax) / uSpacing - 0.4); best = 0.0; lit = 1.0; diff = 0.0; gate = 1.0;
  for (int i = 0; i < 6; i++) {
    float k = k0 + float(i), born = (k + (hash1(k, uSeed + 1.0) - 0.5) * 0.8) * uSpacing, L = mix(uLenMin, uLenMax, hash1(k, uSeed + 2.0)), t = (s - born) / L;
    if (t < 0.0 || t > 1.0) continue;
    float turn = radians(mix(uSweepMin, uSweepMax, hash1(k, uSeed + 3.0))) * (hash1(k, uSeed + 4.0) < 0.5 ? -1.0 : 1.0);
    float ang = hash1(k, uSeed + 5.0) * 6.2832 + turn * t, r = mix(uRadMin, uRadMax, hash1(k, uSeed + 6.0)), th = mix(uThMin, uThMax, hash1(k, uSeed + 7.0)) * uStrandW;
    float idx = floor(hash1(k, uSeed + 8.0) * 5.0), off = y - r * sin(ang);
    float vd = 0.5 + off / (th * 1.25 * uDiffW);                          // the soft layer: the same stroke, wider, underneath
    if (vd > 0.0 && vd < 1.0) diff = max(diff, texture2D(uStrokes, vec2(t, (idx + clamp(vd, 0.02, 0.98)) / 5.0)).r);
    float v = 0.5 + off / (th * 1.25);                                    // the stroke pictures are straightened, their fattest part 1/1.25 of the height
    if (v < 0.0 || v > 1.0) continue;
    float h = texture2D(uStrokes, vec2(t, (idx + clamp(v, 0.02, 0.98)) / 5.0)).r;
    float n = texture2D(uNoise, vec2(t * L / 160.0, hash1(k, uSeed + 9.0))).r; // brightness changes along the stroke
    sum += h; if (h > best) { best = h; lit = (1.0 - 0.5 * max(0.0, -cos(ang))) * mix(1.0, 0.45 + n * 1.1, uBrightVary); gate = mix(1.0, smoothstep(0.42, 0.62, n), uHiBreak); } // far side of the turn dimmer
  }
  crossing = sum - best;
}
/* the outline: one football shape over the whole length, widest at uOvalMid, pointier with a lower uOvalPoint */
float halfWidth(float x) {
  if (x <= 0.0 || x >= 1.0) return 0.0;
  float t = x < uOvalMid ? (uOvalMid - x) / uOvalMid : (x - uOvalMid) / (1.0 - uOvalMid);
  return uHeadW * pow(max(0.0, 1.0 - t * t), uOvalPoint);
}
void main() {
  float x = (vUv.x - uPad) / (1.0 - 2.0 * uPad), y = (vUv.y * 2.0 - 1.0) * uQuadW;
  float m1 = texture2D(uNoise, vec2(x * uLen / uMorphSize, 0.0) + vec2(uTime * uMorphSpeed * 0.31, uTime * uMorphSpeed * 0.17)).r - 0.5;  // the outline bulges and pinches a little
  float w = halfWidth(x) * max(0.15, 1.0 + m1 * uMorph * 2.5 * mix(1.0, 0.4, smoothstep(0.75, 1.0, x))), d = abs(y) / max(w, 0.001);
  float env = (1.0 - smoothstep(1.0 - max(uSoft, 0.001), 1.0, d)) * step(0.0001, w) * (1.0 - smoothstep(1.0 - uCapLen * uSoft * 0.7, 1.0, x));
  /* material age: how long ago the head passed this spot, plus the time since it stopped. The strokes stay put in the world and wear away by it */
  float ageK = clamp(((1.0 - x) * uLen / 2000.0 + uAfter) / max(uErodeBy, 0.001), 0.0, 1.0);
  float u = (x - 1.0) * uLen / 340.0;
  float wy = texture2D(uNoise, vec2(u * 0.5 + 0.41 - uTime * 0.7, 0.57 + uTime * 0.3)).r - 0.5;
  float a, crossing, lit, diff, gate;
  strands(uTipS - (1.0 - x) * uLen, y + wy * uWobble * ageK * uAgeWobble * 100.0, a, crossing, lit, diff, gate);
  float cut = uCut + ageK * uErodeAmt * (1.0 - uCut) * 1.2;                     // age: the cut rises, strokes thin from their edges and break up
  float edge = uEdge + uStrandFeather;
  float ink = smoothstep(cut - edge, cut + edge, a) * env;
  float hi = smoothstep(uHiCut - uEdge, uHiCut + uEdge, a) * env;               // highlights: the top of the height
  hi = max(hi * gate, clamp(crossing * uCross, 0.0, 1.0) * ink);                // strands brighten where they cross
  vec3 tint = mix(uTailColour, uBodyColour, smoothstep(0.0, 0.6, x));
  tint = mix(tint, uTransColour, smoothstep(0.35, 0.7, x) * uTransAmt);         // a third colour between the body and the head
  vec3 col = mix(uDarkColour, tint * lit, ink);
  col = mix(col, uBrightColour, hi * uHiAmount);
  float alpha = max(ink * uSolid * uStrandOp, env * uBacking * (1.0 - ageK));    // a faint backing that wears away with the strokes
  alpha *= mix(1.0 - uTailFade, 1.0, smoothstep(0.0, 0.6, x));                   // the tail more see-through
  float dA = diff * uDiffAmt * env * (1.0 - ageK);                                 // the soft layer under the strands
  vec3 pm = col * alpha + tint * lit * dA * (1.0 - alpha); alpha = alpha + dA * (1.0 - alpha); col = pm / max(alpha, 0.0001);
  /* the link: a thin bright core of the strokes near the head, in the between colour, so it stays thin and the gaps stay open */
  float br = smoothstep(0.55, 0.85, a) * smoothstep(0.45, 0.75, x) * (1.0 - smoothstep(0.88, 0.98, x)) * uBridge * env;
  pm = col * alpha * (1.0 - br) + uTransColour * br; alpha = alpha + br * (1.0 - alpha); col = pm / max(alpha, 0.0001);
  /* the head: a solid oval in the cap and one hot spot, the only thing brighter than 1 */
  float hx = (x - (1.0 - uCapLen * 0.55)) * uLen / max(uCapLen * uLen * 0.6, 1.0), hy = y / max(uHeadW * 0.75, 1.0);
  vec2 hn = vec2(texture2D(uNoise, vec2(x * uLen / 160.0 - uTime * 1.3, y / 160.0 + 0.2)).r, texture2D(uNoise, vec2(x * uLen / 160.0 + 0.5, y / 160.0 - uTime * 1.1)).r) - 0.5;
  hx += hn.x * uHeadWarp * 1.5 * (1.0 - smoothstep(-0.5, 0.3, hx)); hy += hn.y * uHeadWarp * 1.5; // a wobbling outline, never pushing the front past the end
  float front = sqrt(1.386 / max(uHeadSharp, 0.01)) / (1.0 + uHeadPoint * 0.5); hx = front + (hx - front) / max(uHeadLen, 0.05); // shorter, its front kept
  hy /= uHeadSquash;
  if (hx > 0.0) { hy = hy * (1.0 + uHeadPoint * hx) + uHeadPoint * 0.35 * hx * hx; hx *= 1.0 + uHeadPoint * 0.5; } // a pointed front leaning a little to one side
  else hx /= 1.0 + uHeadFeather * 2.0;                                     // the back stretches out into the strands
  float h = exp(-(hx * hx + hy * hy) * uHeadSharp) * (1.0 - uDeath);
  float back = 1.0 - smoothstep(-0.5, 0.0, hx), ha = smoothstep(0.25 - 0.2 * uHeadFeather * back, 0.6 + 0.3 * uHeadFeather * back, h) * (1.0 - uHeadInto * ink * (1.0 - smoothstep(-0.8, 0.0, hx)));
  col = mix(col, uHeadColour, ha); alpha = max(alpha, ha * uHeadSolid);
  vec3 glow = uCoreColour * pow(h, 4.0 * uHotTight) * uHot;
  gl_FragColor = vec4(col * alpha + glow, alpha); // premultiplied
}`;
/* a flash: release (a streak along the shot) or landing (a burst with a thin ring going out). k: 0 to 1 over its life. Pure light: alpha 0 */
const FLASH_FS = `
uniform float uK, uLand, uBright; uniform vec3 uCore, uEdge; varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float k = uK, on = smoothstep(0.0, 0.12, k) * (1.0 - k) * (1.0 - k);
  float streak = exp(-(p.x * p.x * 1.2 + p.y * p.y * 22.0) * 3.0), dot0 = exp(-dot(p, p) * 26.0);
  float r = length(p), burst = exp(-r * r * 9.0 * (1.0 + k * 2.0)), ring = exp(-pow((r - 0.2 - k * 0.7) / 0.05, 2.0)) * (1.0 - k);
  float edge = mix(streak, burst * 0.7 + ring * 0.8, uLand), core = mix(dot0 + streak * 0.4, burst * burst, uLand);
  float win = (1.0 - smoothstep(0.6, 1.0, abs(p.x))) * (1.0 - smoothstep(0.6, 1.0, abs(p.y))); // zero before the edge of the square, or the glow shows its outline
  gl_FragColor = vec4((uEdge * edge + uCore * core) * on * uBright * win, 0.0);
}`;
/* Servo's basic attack: the slug, the muzzle flash, the impact, its fragments and the lens glint. One shader, a mode each. Sizes in game units on the quad.
   Drawn in immediate mode: world.js puts what is alive this picture, with its age, and it is gone the next picture unless put again */
const SV = {
  coreLen: 36, coreHalf: 5.6, tail: 54, glowWide: 2.3, taper: 1.15,      // slug: white-hot head length, half thickness, tapered tail behind it (fuller with a lower taper), soft glow width (times the half thickness)
  muzzleLen: 44, muzzleWide: 26, muzzleTime: .05,                          // muzzle wedge
  aim: .72,                                                                // the slug aims at this share of the target's chest height: the torso, under the health bar and the damage numbers
  hitSize: 130, hitTime: .16,                                               // impact: its square, and how long all of it lasts after contact
  flashTime: .03, flashR: 8, flashGlow: 18,                                // 0 to 30 ms: the white-hot contact point and its tight cyan glow
  splash: [.012, .062], splashA: 50, splashB: 32, splashW: 11, splashLean: 26, // 15 to 60 ms: two unequal wedges across the shot, leaning back toward Servo by this many degrees
  fragMin: 3, fragMax: 5, fragStart: .026, fragSpeed: 1050, fragDrag: 15, fragAngle: [30, 80], fragLen: 30, fragWide: 13, fragShrink: .085, // fragments: how many, when they leave, speed and slowing, degrees off straight back, size, when they start to shrink
  glint: 11, resolution: 1, bloom: .22, bloomFrom: .6,                     // lens glint size; the layer renders at least this sharp while Servo's shots show; Servo's own glow (never Eon's)
  /* stage 3C, the passive: glow at 4, 5 and 6 emitters, a very small flutter and an occasional tick at 6, the flare when 6 is reached */
  glow4: .2, glow5: .3, glow6: .44, flutter: .05, tick: .14, flareTime: .2,
  /* stage 3C, Q: armed glow, the fan (share of the distance, most units, a single round's share, lift in the middle), each round (half thickness, white-hot length, tail),
     their brightness (and how much each extra round dims all of them), a Q with nothing in it, the shared muzzle flash per round, the impact per round, its time and most fragments */
  qArmGlow: .4, qFan: .26, qFanMax: 150, qFanOne: .3, qLift: .25, qHalf: 3.6, qCore: 24, qTail: 74, qBright: 1, qDim: .07, qZero: .6, qMuzzlePer: .12, qHitPer: .13, qHitTime: .23, qFragMax: 8, qGlow: .82, // the soft glow of each of Q's rounds at 4 to 6 emitters, so six stay six and do not merge
    /* close range spotlight (stage 2B.2): radius, while tracking, extra at six emitters, extra just after a shot, and how long that lasts */
    spotR: 44, spotTrack: .05, spotLit: .05, spotShot: .14, spotFire: .16,
  core: '#f2ffff', body: '#55f5ff', edge: '#00bdeb', glow: '#008fd8',
  coreBright: 2.4, bodyBright: 1.2, glowBright: .26,
  /* W, Electric shot (stage 3D): its own palette, an unstable violet charge. Every number for W is here */
  W: {
    core: '#f4ecff', body: '#a24bff', edge: '#c890ff', glow: '#5a5cff',          // near white lavender core, saturated violet, blue violet glow
    arcs: [1, 4], arcMin: .07, arcMax: .03, arcOn: .6, arcBright: [.35, 1.25], hot: .07, haloBright: [.15, .9], // charge: arcs (from 1 to 4), how often each reseeds (seconds, slow to fast), the share of that it shows, brightness; the last 70 ms
    relSize: 46, relTime: .11, relArcs: 3, relArcLen: 58,                       // release: discharge size and life, short branches forward from the muzzle
    z: 64, coreR: 6, size: 19, glow: 1, blend: 4, blendMin: 110,                 // flight: height, core and envelope radius (the hitbox is 15 wide either side), blend from the muzzle over blend times its lead
    wakeLen: 78, wakeHalf: 6.5,                                                 // wake: length and half width
    rupSize: 74, rupTime: .2, wave: .17,                                         // contact or range end: discharge size and life, the wave that runs out to the field's edge
    zapTime: .16, zapArcs: 3,                                                    // the victim: short arcs over the body
    fill: .09, band: .08, rim: [.55, 1], rimW: [1.8, 3.6], glowRim: .2, runs: 3, runLife: .16, cross: .1, crossEvery: .9, light: .05, endT: .25, // the field
  },
};
const svCol = new Map(), svPal = o => [o.core, o.body, o.edge, o.glow].map(c => { let v = svCol.get(c); if (!v) svCol.set(c, v = new THREE.Color(c)); return v; }); // colours stay strings in SV (it is copied as plain data), turned into colours here
const SV_FS = `
uniform float uMode, uK, uL, uW, uB, uTrav, uC, uH, uT, uG, uX; uniform vec3 uCore, uBody, uEdge, uGlow; varying vec2 vUv;
float tri(vec2 q, float len, float hw) { return q.x < 0.0 || q.x > len ? 0.0 : 1.0 - smoothstep(-0.8, 0.8, abs(q.y) - hw * (1.0 - q.x / len)); }
float hh(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float wedge(vec2 p, vec2 d, float len, float hw) { vec2 n = vec2(-d.y, d.x); return tri(vec2(dot(p, d), dot(p, n)), len, hw); }
void main() {
  float X = (vUv.x - 0.5) * uL, Y = (vUv.y - 0.5) * uW; vec3 c = vec3(0.0);
  if (uMode < 0.5) { /* slug: the front is near the quad's front end, everything behind it is limited to how far it has come. A smooth white core, a full cyan body, a tight glow */
    float back = (uL * 0.5 - 6.0) - X, vis = 1.0 - smoothstep(uTrav - 8.0, uTrav, back);
    float hw = back < uC ? uH : uH * pow(max(0.0, 1.0 - (back - uC) / uT), ${SV.taper.toFixed(3)}); hw *= sqrt(clamp((back + 1.2) / (uH * 1.1), 0.0, 1.0));
    float d = abs(Y) / max(hw, 0.05), on = step(0.0, back + 1.2) * (1.0 - smoothstep(uC + uT - 6.0, uC + uT, back)) * step(0.35, hw); // nothing past the tail's end: a width of nothing used to leave a one pixel dotted line there
    float body = on * (1.0 - smoothstep(0.6, 1.05, d)), edge = on * (1.0 - smoothstep(0.95, 1.6, d)) * (1.0 - body);
    float hot = on * (1.0 - smoothstep(0.25, 0.62, d)) * (1.0 - smoothstep(uC * 0.45, uC * 1.1, back));
    float gx = back < 0.0 ? -back / (uH * 1.4) : max(0.0, back - uC) / (uT * 0.7), halo = exp(-(pow(Y / (uH * uG), 2.0) + gx * gx) * 1.6);
    c = (uGlow * halo * ${SV.glowBright.toFixed(3)} * uX + uEdge * edge * 0.85 + uBody * body * ${SV.bodyBright.toFixed(3)} + uCore * hot * ${SV.coreBright.toFixed(3)}) * vis * (1.0 - uK);
  } else if (uMode < 1.5) { /* muzzle: a forward wedge from the aperture and two small side accents. Brightest at once */
    float x0 = X + uL * 0.5 - 4.0, on = (1.0 - uK) * (1.0 - uK), L = uL - 8.0;
    float w = tri(vec2(x0, Y), L * (1.0 - 0.3 * uK), uW * 0.5), inner = tri(vec2(x0, Y), L * 0.7, uW * 0.22);
    float acc = 0.0; for (int i = 0; i < 2; i++) { float a = i == 0 ? 0.95 : -0.95; vec2 r = vec2(x0 * cos(a) + Y * sin(a), -x0 * sin(a) + Y * cos(a)); acc += tri(r, L * 0.32, uW * 0.09); }
    float dotv = exp(-(x0 * x0 + Y * Y) / 14.0) * uG * 0.6;
    c = (uBody * (w * 1.1 + acc * 0.9) + uCore * (inner * 1.6 + dotv * 2.2) + uGlow * exp(-(x0 * x0 / (L * L) + Y * Y / (uW * uW)) * 3.0) * 0.4) * on * uB;
  } else if (uMode < 2.5) { /* impact. X is the way the shot was going, uTrav the seconds since contact, uG which side the bigger wedge takes, uC how much bigger (Q) */
    X /= uC; Y /= uC; float a = uTrav, r2 = X * X + Y * Y;
    float f = a < ${SV.flashTime.toFixed(3)} ? 1.0 - 0.75 * a / ${SV.flashTime.toFixed(3)} : 0.25 * max(0.0, 1.0 - (a - ${SV.flashTime.toFixed(3)}) / 0.03);
    float flash = exp(-r2 / ${(SV.flashR ** 2).toFixed(1)}) * f, glow = exp(-r2 / ${(SV.flashGlow ** 2).toFixed(1)}) * f;
    float s0 = ${SV.splash[0].toFixed(3)}, s1 = ${SV.splash[1].toFixed(3)}, e = smoothstep(s0 - 0.01, s0 + 0.006, a) * (1.0 - smoothstep(s1 - 0.022, s1, a)), grow = 0.6 + 0.4 * smoothstep(s0 - 0.01, s0 + 0.03, a);
    float lean = ${(SV.splashLean * Math.PI / 180).toFixed(4)}; vec2 dA = vec2(-sin(lean), uG * cos(lean)), dB = vec2(-sin(lean * 1.5), -uG * cos(lean * 1.5)); vec2 p = vec2(X + 2.0, Y);
    float LA = ${SV.splashA.toFixed(1)} * grow, LB = ${SV.splashB.toFixed(1)} * grow, wA = wedge(p, dA, LA, ${SV.splashW.toFixed(2)}), wB = wedge(p, dB, LB, ${(SV.splashW * .78).toFixed(2)});
    float cA = wedge(p, dA, LA * 0.62, ${(SV.splashW * .42).toFixed(2)}), cB = wedge(p, dB, LB * 0.55, ${(SV.splashW * .36).toFixed(2)});
    float wb = clamp(wA + wB, 0.0, 1.0), wc = clamp(cA + cB, 0.0, 1.0); c = (uCore * (flash * 1.8 + wc * e * 0.75) + uEdge * wb * e * (1.0 - wc) * 0.75 + uBody * glow * 0.35) * uB; // flat bright shapes: white only in the middle, saturated cyan around it, kept under the glow threshold
  } else if (uMode < 3.5) { /* a fragment: a chunky tapered kite, blunt ahead and drawn out behind, white inside */
    float x = X / (uL * 0.5), hw = x > 0.3 ? (1.0 - x) / 0.7 : (x + 1.0) / 1.3, d = abs(Y) / max(0.001, uW * 0.5 * clamp(hw, 0.0, 1.0)), in1 = step(-1.0, x) * step(x, 1.0);
    float body = in1 * (1.0 - smoothstep(0.7, 1.0, d)), core = in1 * (1.0 - smoothstep(0.2, 0.45, d)) * smoothstep(-0.6, 0.2, x);
    c = (uEdge * body * (1.0 - core) * 0.8 + uCore * core * 0.85) * (1.0 - 0.45 * uK) * uB;
  } else if (uMode > 5.5 && uMode < 6.5) { /* W: an electric arc from one end of the quad to the other. uH how far it strays, uG its seed, uT its clock. Kinked, not smooth: a few straight runs with a little crawl */
    float x = X / uL + 0.5, env = sin(3.14159 * clamp(x, 0.0, 1.0)), n = x * 7.0 + uG * 5.0, j = mix(hh(floor(n) + uG * 13.0), hh(floor(n) + 1.0 + uG * 13.0), fract(n)) - 0.5;
    float off = (j * 1.5 + sin(x * 23.0 + uG * 3.1 + uT * 11.0) * 0.25 + sin(x * 61.0 + uG * 7.7 - uT * 17.0) * 0.1) * uH * env, d = abs(Y - off);
    float inx = step(0.0, x) * step(x, 1.0), core = 1.0 - smoothstep(0.3, 1.0, d), glow = exp(-d * d / max(1.0, uH * uH * 0.35));
    c = (uCore * core * 1.5 + uBody * glow * 0.55 + uGlow * glow * 0.2) * inx * uB * (1.0 - uK);
  } else if (uMode > 6.5 && uMode < 7.5) { /* W in flight: a hot core (uH), an uneven envelope (uC) kept cleaner at the leading edge, and three arcs that crawl round the core. Smooth in time (uT): nothing is reseeded per frame */
    float r = length(vec2(X, Y)), th = atan(Y, X), t = uT, sd = uG;
    float n = sin(th * 3.0 + t * 7.0 + sd) * 0.5 + sin(th * 5.0 - t * 11.0 + sd * 2.3) * 0.3 + sin(th * 2.0 + t * 4.0 + sd * 0.7) * 0.2, front = max(0.0, cos(th));
    float R = uC * (1.0 + 0.17 * n * (1.0 - 0.75 * front)), env = 1.0 - smoothstep(R * 0.7, R, r), rim = exp(-pow((r - R * 0.88) / (R * 0.11), 2.0)) * (0.55 + 0.45 * n);
    float core = 1.0 - smoothstep(uH * 0.5, uH, r), inner = exp(-r * r / (uH * uH * 1.6)), arcs = 0.0;
    for (int i = 0; i < 3; i++) { float fi = float(i), sg = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0, ph = sd * 1.7 + fi * 2.1 + sg * t * (2.4 + fi * 1.3), da = atan(sin(th - ph), cos(th - ph));
      float span = 0.75 + 0.25 * sin(t * 3.0 + fi * 1.9), on = 1.0 - smoothstep(span * 0.55, span, abs(da)), rr = uC * (0.7 + 0.16 * fi) + uC * 0.15 * sin(da * 5.0 + t * 13.0 + fi * 3.0);
      arcs += on * (1.0 - smoothstep(0.45, 1.3, abs(r - rr))) * (0.6 + 0.4 * sin(t * (17.0 + fi * 6.0) + fi * 5.0)); }
    float glow = exp(-r * r / (uC * uC * 1.8));
    c = (uCore * (core * 1.3 + inner * 0.22 + arcs * 1.15) + uBody * (env * 0.5 + rim * 1.05) + uEdge * arcs * 0.35 + uGlow * glow * 0.22) * uB * (1.0 - uK);
  } else if (uMode > 7.5 && uMode < 8.5) { /* W's wake behind the ball: tapering from uH, broken into pieces that stay where they were left (uTrav: how far it has come), a little kinked */
    float b = uL * 0.5 - X, w = uTrav - b, hw = uH * pow(max(0.0, 1.0 - b / uL), 1.3);
    float g = sin(w * 0.09 + uG) * 0.5 + sin(w * 0.23 + uG * 2.0) * 0.35 + sin(w * 0.041 + uG) * 0.15, on = smoothstep(-0.12, 0.12, g + 0.45 - 0.9 * b / uL);
    float y0 = (hh(floor(w / 9.0) + uG) - 0.5) * hw * 0.9 + sin(w * 0.15 + uT * 6.0) * hw * 0.3, d = abs(Y - y0) / max(0.4, hw);
    float vis = step(uH * 0.4, b) * step(b, uL) * step(b, uTrav), core = 1.0 - smoothstep(0.15, 0.5, d), body = 1.0 - smoothstep(0.45, 1.0, d);
    c = (uCore * core * 0.9 + uBody * body * 0.7 + uGlow * exp(-d * d * 0.5) * 0.2) * on * vis * uB * (1.0 - uK);
  } else if (uMode > 8.5) { /* W's discharge: a hot point and a few short irregular branches (uC its size, uK how far through its life, uG the seed) */
    float r = length(vec2(X, Y)), th = atan(Y, X), k = uK, f = (1.0 - k), core = exp(-r * r / (uC * uC * 0.05)) * f * f, halo = exp(-r * r / (uC * uC * 0.35)) * f, br = 0.0;
    for (int i = 0; i < 6; i++) { float fi = float(i), a0 = hh(uG + fi * 3.7) * 6.2832, len = uC * (0.45 + 0.65 * hh(uG + fi * 1.9)) * (0.35 + 0.65 * min(1.0, k * 5.0));
      float dev = (hh(uG + fi * 5.3 + floor(r / 7.0)) - 0.5) * 0.7 * min(1.0, r / max(1.0, len)), da = atan(sin(th - a0 - dev), cos(th - a0 - dev)), wd = r * abs(sin(da)), al = r * cos(da);
      float live = step(0.3, hh(uG + fi * 9.1 + floor(k * 7.0))); br += step(0.0, al) * (1.0 - smoothstep(len * 0.6, len, al)) * (1.0 - smoothstep(0.5, 1.5, wd)) * live; }
    c = (uCore * (core * 2.0 + br * 1.1 * f) + uBody * (halo * 0.55 + br * 0.35 * f) + uGlow * halo * 0.3) * uB;
  } else if (uMode > 4.5) { /* the charge around the muzzle: a soft glow on the ring of lenses (uC its radius), uB how strong; uK the flare on reaching 6 */
    float r = sqrt(X * X + Y * Y), ann = exp(-pow((r - uC) / (uC * 0.5), 2.0)), inner = exp(-r * r / (uC * uC * 1.1)), outer = exp(-r * r / (uC * uC * 5.0));
    c = (uBody * ann * 0.22 + uGlow * outer * 0.2) * uB + (uCore * inner * 0.9 + uBody * ann * 0.9 + uGlow * outer * 0.7) * uK;
  } else { /* lens glint: a small hot dot with a soft edge */
    float r2 = X * X + Y * Y, R = uW * 0.2; c = (uCore * exp(-r2 / (R * R)) * 2.0 + uBody * exp(-r2 / (R * R * 4.0)) * 0.5) * uB;
  }
  gl_FragColor = vec4(c, 0.0);
}`;
/* the layer onto the game picture: its glow is already in it, then tone mapping to the screen. Premultiplied */
const PUT_FS = `
uniform sampler2D pic; varying vec2 vUv;
vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off; float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
  float d = 0.24, np = 1.0 - d * d / (peak + d - 0.76); c *= np / peak; float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0); return mix(c, vec3(np), g); }
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() { vec4 c = texture2D(pic, vUv); gl_FragColor = vec4(srgb(clamp(neutral(max(c.rgb, 0.0)), 0.0, 1.0)), clamp(c.a, 0.0, 1.0)); }`;
const premult = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

function create(renderer) {
  const scene = new THREE.Scene(), load = new THREE.TextureLoader(), quad = new THREE.PlaneGeometry(1, 1);
  const strokes = load.load('vfx/strokes.png', t => { t.needsUpdate = true; }); strokes.wrapS = strokes.wrapT = THREE.ClampToEdgeWrapping; strokes.generateMipmaps = false; strokes.minFilter = THREE.LinearFilter;
  const noise = load.load('vfx/noise.png'); noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  const layer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), Q.glow, Q.glowSpread, Q.glowFrom);
  Object.assign(bloom.blendMaterial, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // glow only adds light: on this see-through layer it must not add cover too
  const put = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { pic: { value: layer.texture } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PUT_FS, ...premult }));
  const putScene = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); putScene.add(put); put.frustumCulled = false;
  const boltMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BOLT_FS, side: THREE.DoubleSide, ...premult, uniforms: {} }), flashMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FLASH_FS, side: THREE.DoubleSide, ...premult, uniforms: {} });
  const NAMES = 'uTime uLen uHeadW uCapLen uSoft uQuadW uDeath uMorph uMorphSize uMorphSpeed uOvalMid uOvalPoint uWobble uCut uEdge uSolid uBacking uHeadSolid uHeadSharp uHot uHiCut uHiAmount uAfter uErodeBy uAgeWobble uHeadLen uTransAmt uTailFade uBridge uHeadSquash uHeadPoint uHeadFeather uHeadInto uHeadWarp uHotTight uStrandW uStrandOp uStrandFeather uBrightVary uErodeAmt uDiffAmt uDiffW uHiBreak uTipS uSpacing uLenMin uLenMax uSweepMin uSweepMax uRadMin uRadMax uThMin uThMax uSeed uCross'.split(' ');
  const CNAMES = [['uDarkColour', 'darkColour'], ['uTailColour', 'tailColour'], ['uBodyColour', 'bodyColour'], ['uHeadColour', 'headColour'], ['uBrightColour', 'brightColour'], ['uCoreColour', 'coreColour'], ['uTransColour', 'transitionColour']];
  /* pools: made once, reused */
  const bolts = [], flashes = [], live = new Map(), lit = []; let seeds = 0, clock = 0;
  function boltMesh() { let b = bolts.find(b => !b.on); if (b) return b; const U = { uPad: { value: .03 }, uStrokes: { value: strokes }, uNoise: { value: noise }, ...Object.fromEntries(NAMES.map(k => [k, { value: 0 }])), ...Object.fromEntries(CNAMES.map(([k]) => [k, { value: new THREE.Color() }])) }; const m = boltMat.clone(); m.uniforms = U; b = { mesh: new THREE.Mesh(quad, m), U, on: false }; b.mesh.frustumCulled = false; scene.add(b.mesh); bolts.push(b); return b; }
  const svScene = new THREE.Scene(); /* Servo's pieces get a pass of their own with their own glow, so they look the same whether or not an Eon effect is on screen */
  const svMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SV_FS, side: THREE.DoubleSide, ...premult, uniforms: {} }), svs = []; let svN = 0;
  function svMesh() { let m = svs[svN]; if (!m) { const U = Object.fromEntries('uMode uK uL uW uB uTrav uC uH uT uG uX'.split(' ').map(k => [k, { value: 0 }])); for (const [k, c] of [['uCore', SV.core], ['uBody', SV.body], ['uEdge', SV.edge], ['uGlow', SV.glow]]) U[k] = { value: new THREE.Color(c) };
    const mt = svMat.clone(); mt.uniforms = U; m = { mesh: new THREE.Mesh(quad, mt), U }; m.mesh.frustumCulled = false; svScene.add(m.mesh); svs.push(m); } svN++; m.mesh.visible = true; return m; }
  function flashMesh() { let f = flashes.find(f => !f.on); if (f) return f; const U = { uK: { value: 0 }, uLand: { value: 0 }, uBright: { value: 1 }, uCore: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() } }; const m = flashMat.clone(); m.uniforms = U; f = { mesh: new THREE.Mesh(quad, m), U, on: false }; f.mesh.frustumCulled = false; scene.add(f.mesh); flashes.push(f); return f; }
  const v3 = new THREE.Vector3(), ax = new THREE.Vector3(), to = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(), m4 = new THREE.Matrix4();
  /* lie along the way it flies, then turn around that line until the face looks at the camera */
  function along(mesh, dx, dy, camera, free, dz = 0) { ax.set(dx, dy, dz).normalize(); to.copy(camera.position).sub(mesh.position); n.copy(to).sub(v3.copy(ax).multiplyScalar(to.dot(ax)));
    if (n.lengthSq() < 1e-6 * to.lengthSq()) { free = true; } else n.normalize(); /* pointing straight at the camera: face it, and keep whatever of the line is left on screen */
    if (free) { n.copy(to).normalize(); ax.sub(v3.copy(n).multiplyScalar(ax.dot(n))); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).sub(v3.copy(n).multiplyScalar(n.x)); ax.normalize(); } s.copy(n).cross(ax); mesh.quaternion.setFromRotationMatrix(m4.makeBasis(ax, s, n)); }
  function drawBolt(b, camera, t) {
    const B = Q, at = b.at, U = b.U, len = Math.max(10, Math.min(B.length, at.travelled + B.length * B.capLength * .5));
    const set = { uLen: len, uHeadW: B.headWidth, uCapLen: B.capLength, uSoft: B.softness, uQuadW: B.quadWidth, uDeath: b.death, uTime: t, uOvalMid: B.ovalMiddle, uOvalPoint: B.ovalPoint, uMorph: B.morph, uMorphSize: B.morphSize, uMorphSpeed: B.morphSpeed,
      uWobble: B.wobble, uCut: B.cut, uEdge: B.edgeSoftness, uSolid: B.solidity, uBacking: B.backing, uHeadSolid: B.headSolidity, uHeadSharp: B.headSharpness, uHot: B.hotSpot, uHiCut: B.hiCut, uHiAmount: B.hiAmount,
      uAfter: b.after, uErodeBy: B.erodeBy, uAgeWobble: B.ageWobble, uSpacing: Math.max(10, B.strandSpacing), uLenMin: B.strandLengthMin, uLenMax: Math.max(B.strandLengthMin, B.strandLengthMax), uSweepMin: B.sweepMin, uSweepMax: B.sweepMax,
      uRadMin: B.radiusMin, uRadMax: B.radiusMax, uThMin: B.thicknessMin, uThMax: B.thicknessMax, uSeed: b.seed, uCross: B.crossBright, uHeadSquash: B.headSquash, uHeadPoint: B.headPoint, uHeadFeather: B.headFeather, uHeadInto: B.headInto, uHeadWarp: B.headWarp, uHotTight: B.hotTight,
      uStrandW: B.strandWidth, uStrandOp: B.strandOpacity, uStrandFeather: B.strandFeather, uBrightVary: B.brightVary, uErodeAmt: B.erodeAmount, uDiffAmt: B.diffuseAmount, uDiffW: B.diffuseWidth, uHiBreak: B.highlightBreaks, uHeadLen: B.headLength, uTransAmt: B.transitionAmount, uTailFade: B.tailFade, uBridge: B.bridge };
    for (const k in set) U[k].value = set[k]; for (const [u, k] of CNAMES) U[u].value.set(B[k]);
    const full = len / (1 - 2 * U.uPad.value), f = Math.hypot(at.dx, at.dy) || 1, dx = at.dx / f, dy = at.dy / f, tip = len * B.capLength * .5, mid = tip - full / 2;
    U.uTipS.value = at.travelled + tip; b.mesh.position.set(at.x + dx * mid, at.y + dy * mid, B.height); b.mesh.scale.set(full, B.quadWidth * 2, 1); along(b.mesh, dx, dy, camera, false);
  }
  return {
    /* a flying Q, called every picture while it flies. key: the shot. at: { x, y, dx, dy } where the head is, travelled: how far from where it left, range: how far it can go */
    bolt(key, at, travelled, range) { let b = live.get(key); if (!b) { b = boltMesh(); b.on = true; b.seed = 8 + (seeds++ % 997) * 7.13; b.after = 0; live.set(key, b); } b.at = { ...at, travelled: Math.max(0, travelled) }; b.seen = true; b.ran = clamp((travelled + 40) / (range || 1200), 0, 1); },
    /* kind: 'release' or 'land'. at: { x, y, z, dx, dy } */
    flash(kind, at) { const f = flashMesh(); f.on = true; f.t = 0; f.kind = kind; f.at = at; },
    /* Servo's basic attack, one piece this picture. kind: slug (at = its front), muzzle (at = the aperture), hit, shard or glint (at = the middle).
       o: { x, y, z, dx, dy, k (0 to 1, its age), len, wide, bright, trav (slug: how far it has come) } */
    servo(kind, o) { const M = { slug: 0, muzzle: 1, hit: 2, shard: 3, glint: 4, halo: 5, arc: 6, ball: 7, wake: 8, burst: 9 }[kind], m = svMesh(), U = m.U;
      let dx = o.dx ?? 0, dy = o.dy ?? 0, dz = o.dz ?? 0; const f = Math.hypot(dx, dy, dz); if (f > 1e-9) { dx /= f; dy /= f; dz /= f; } else { dx = 1; dy = 0; dz = 0; } // a zero along x is real: never swap it for 1
      const cl = o.core ?? SV.coreLen, hf = o.half ?? SV.coreHalf, tl = o.tail ?? SV.tail, sc = o.scale || 1; // a slug may be slimmer (Q's rounds); an impact bigger
      const L = o.len || (M >= 6 ? 40 : M === 0 ? cl + tl + 44 : M === 1 ? SV.muzzleLen : M === 5 ? (o.ring || 19) * 7 : SV.hitSize * sc), W = o.wide || (M === 0 ? hf * 2 * SV.glowWide * 1.6 : M === 1 ? SV.muzzleWide : L);
      const P = svPal(o.pal === 'w' ? SV.W : SV); U.uCore.value.copy(P[0]); U.uBody.value.copy(P[1]); U.uEdge.value.copy(P[2]); U.uGlow.value.copy(P[3]); // each draw its own colours: W is violet
      const set = { uMode: M, uK: o.k || 0, uL: L, uW: W, uB: o.bright ?? 1, uTrav: M === 2 ? (o.k || 0) * SV.hitTime : o.trav ?? 1e4, uC: M === 2 ? sc : M === 5 ? o.ring || 19 : M >= 6 ? o.size ?? 10 : cl, uH: M >= 6 ? o.stray ?? 4 : hf, uT: M >= 6 ? o.time ?? 0 : tl, uG: M === 1 ? o.dot ?? 1 : M === 2 ? (o.seed % 2 ? 1 : -1) : M >= 6 ? o.seed ?? 0 : SV.glowWide, uX: o.glow ?? 1 }; for (const k in set) U[k].value = set[k]; // uX: a slug's soft glow alone, its core untouched
      const off = M === 0 ? -(L * .5 - 6) : M === 1 ? L * .5 - 4 : 0; m.mesh.position.set(o.x + dx * off, o.y + dy * off, o.z + dz * off); m.mesh.scale.set(L, W, 1); m.at = { dx, dy, dz, free: M >= 2 && M !== 6 && M !== 8 }; },
    clear() { for (const b of bolts) b.on = false; for (const f of flashes) f.on = false; live.clear(); },
    /* get every shader here ready while the page loads. The graphics card needs up to half a second for them, and without this that is the first shot of a fight. It works in the background, then one round is drawn that nobody sees */
    warm() { const cam = new THREE.PerspectiveCamera(), all = new THREE.Scene(), add = m => { const q = new THREE.Mesh(quad, m); q.frustumCulled = false; all.add(q); }; for (const m of [boltMat, flashMat, svMat, bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) add(m);
      const out = renderer.getRenderTarget(); renderer.setRenderTarget(layer); const a = renderer.compileAsync(all, cam); renderer.setRenderTarget(null); const b = renderer.compileAsync(putScene, flat); renderer.setRenderTarget(out);
      return Promise.all([a, b]).then(() => { const was = renderer.getRenderTarget(), auto = renderer.autoClear, cut = renderer.getScissorTest(); renderer.setScissorTest(false); layer.setSize(8, 8); bloom.setSize(64, 64); renderer.setRenderTarget(layer); renderer.render(all, cam); bloom.strength = 0; bloom.render(renderer, null, layer, 0, false); renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.setScissorTest(cut); }); },
    /* after the game picture: every effect into the layer, its glow, then onto the screen */
    draw(camera, dt) {
      const t = (clock += dt); // the effect's own time, at the game's speed
      for (const [key, b] of live) { if (!b.seen) { b.after += dt; if (b.after > Math.max(Q.erodeBy, Q.headFade)) { b.on = false; live.delete(key); continue; } } b.seen = false;
        const run = Math.max(0, (b.ran - Q.deathFrom) / Math.max(.01, 1 - Q.deathFrom)); b.death = Math.min(1, Math.max(run, b.after / Math.max(.01, Q.headFade))); }
      for (const f of flashes) if (f.on && (f.t += dt) > (f.kind === 'land' ? Q.landTime : Q.releaseTime)) f.on = false;
      for (let i = svN; i < svs.length; i++) svs[i].mesh.visible = false; for (let i = 0; i < svN; i++) along(svs[i].mesh, svs[i].at.dx, svs[i].at.dy, camera, svs[i].at.free, svs[i].at.dz); const svAny = svN > 0; svN = 0;
      let eon = false; for (const b of bolts) { b.mesh.visible = b.on; eon = eon || b.on; } for (const f of flashes) { f.mesh.visible = f.on; eon = eon || f.on; }
      if (!eon && !svAny) return;
      for (const b of bolts) if (b.on) drawBolt(b, camera, t);
      for (const f of flashes) if (f.on) { const land = f.kind === 'land', size = land ? Q.landSize : Q.releaseSize, U = f.U; U.uK.value = f.t / (land ? Q.landTime : Q.releaseTime); U.uLand.value = land ? 1 : 0; U.uBright.value = Q.flashBright; U.uCore.value.set(Q.coreColour); U.uEdge.value.set(Q.headColour);
        f.mesh.position.set(f.at.x, f.at.y, f.at.z); f.mesh.scale.set(size * (land ? 1 : 1.6), size * (land ? 1 : .6), 1); along(f.mesh, f.at.dx || 1, f.at.dy || 0, camera, true); }
      const out = renderer.getRenderTarget(), size = renderer.getDrawingBufferSize(v2), k = clamp(Math.max(eon ? Q.resolution : 0, svAny ? SV.resolution : 0), .15, 1), w = Math.max(1, Math.round(size.x * k)), h = Math.max(1, Math.round(size.y * k));
      if (layer.width !== w || layer.height !== h) { layer.setSize(w, h); bloom.setSize(size.x, size.y); } // the glow is worked out at full size, so its spread is the same at any effect sharpness
      const auto = renderer.autoClear, cc = renderer.getClearColor(c0).clone(), ca = renderer.getClearAlpha(), cut = renderer.getScissorTest(); renderer.setScissorTest(false); // the ink pass leaves a scissor box on
      /* one pass each: the layer, its glow, then onto the screen */
      const pass = (sc, glow, from) => { renderer.setRenderTarget(layer); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.autoClear = false; renderer.render(sc, camera);
        bloom.strength = glow; bloom.radius = Q.glowSpread; bloom.threshold = from; if (glow > 0) bloom.render(renderer, null, layer, dt, false);
        renderer.setRenderTarget(out); renderer.autoClear = false; renderer.render(putScene, flat); };
      if (eon) pass(scene, Q.glow, Q.glowFrom); if (svAny) pass(svScene, SV.bloom, SV.bloomFrom);
      renderer.autoClear = auto; renderer.setClearColor(cc, ca); renderer.setScissorTest(cut);
    },
  };
}
const v2 = new THREE.Vector2(), c0 = new THREE.Color(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const Vfx = { create, SV, Q, Q0, QLIST, COLOURS, changed, set(k, v) { if (k in Q0) { Q[k] = v; keepQ(); } }, reset() { Object.assign(Q, Q0); keepQ(); }, paste(d) { for (const k in d || {}) if (k in Q0 && typeof d[k] === typeof Q0[k]) Q[k] = d[k]; keepQ(); } };
window.Vfx = Vfx; export default Vfx;
