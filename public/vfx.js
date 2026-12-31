/* Effects drawn by shaders, on their own layer over the game picture. The layer has its own glow (bloom) and tone mapping,
   so effects can be brighter than white and glow, while the city and the characters keep their flat look.
   Eon's Q: the bolt (finite helical strokes that stay where the head passed and wear away there), a release flash and a landing flash.
   Its numbers are Q below, with sliders on the effects page. Pictures: public/vfx/, made by people/Omie/fx/make_height.js from image AI strokes.
   Lessons from making it: people/Omie/fx/VFX_LESSONS.md. No game rules here. */
import * as THREE from 'three';
import Strips from './strips.js';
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
const Q = { ...Q0 };
try {
  const k = JSON.parse(localStorage.eonq || '{}');
  for (const n in k) if (n in Q0) Q[n] = k[n];
} catch {}

const keepQ = () => {
  try {
    localStorage.eonq = JSON.stringify(changed());
  } catch {}
};

const changed = () =>
  Object.fromEntries(
    Object.keys(Q0)
      .filter(k => Q[k] !== Q0[k])
      .map(k => [k, Q[k]])
  );

const VERT =
  'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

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
/* a flash: release (a streak along the shot) or landing (a burst with a thin ring going out). k: 0 to 1 over its life.
   Pure light: alpha 0 */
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
/* Gimbal's basic attack: the slug, the muzzle flash, the impact, its fragments and the lens glint. One shader, a mode each. Sizes in game units on the quad.
   Drawn in immediate mode: world.js puts what is alive this picture, with its age, and it is gone the next picture unless put again */
const SV = {
  coreLen: 36,
  coreHalf: 5.6,
  tail: 54,
  glowWide: 2.3,
  taper: 1.15, // slug: white-hot head length, half thickness, tapered tail behind it (fuller with a lower taper), soft glow width (times the half thickness)
  muzzleLen: 44,
  muzzleWide: 26,
  muzzleTime: .05, // muzzle wedge
  aim: .72, // the slug aims at this share of the target's chest height: the torso, under the health bar and the damage numbers
  hitSize: 130,
  hitTime: .16, // impact: its square, and how long all of it lasts after contact
  flashTime: .03,
  flashR: 8,
  flashGlow: 18, // 0 to 30 ms: the white-hot contact point and its tight cyan glow
  splash: [.012, .062],
  splashA: 50,
  splashB: 32,
  splashW: 11,
  splashLean: 26, // 15 to 60 ms: two unequal wedges across the shot, leaning back toward Gimbal by this many degrees
  fragMin: 3,
  fragMax: 5,
  fragStart: .026,
  fragSpeed: 1050,
  fragDrag: 15,
  fragAngle: [30, 80],
  fragLen: 30,
  fragWide: 13,
  fragShrink: .085, // fragments: how many, when they leave, speed and slowing, degrees off straight back, size, when they start to shrink
  glint: 11,
  resolution: 1,
  bloom: .22,
  bloomFrom: .6, // lens glint size; the layer renders at least this sharp while Gimbal's shots show; Gimbal's own glow (never Eon's)
  /* stage 3C, the passive: glow at 4, 5 and 6 emitters, a very small flutter and an occasional tick at 6, the flare
     when 6 is reached */
  glow4: .2,
  glow5: .3,
  glow6: .44,
  flutter: .05,
  tick: .14,
  flareTime: .2,
  /* stage 3C, Q: armed glow, the fan (share of the distance, most units, a single round's share, lift in the middle), each round (half thickness, white-hot length, tail),
     their brightness (and how much each extra round dims all of them), a Q with nothing in it, the shared muzzle flash per round, the impact per round, its time and most fragments */
  qArmGlow: .4,
  qFan: .26,
  qFanMax: 150,
  qFanOne: .3,
  qLift: .25,
  qHalf: 3.6,
  qCore: 24,
  qTail: 74,
  qBright: 1,
  qDim: .07,
  qZero: .6,
  qMuzzlePer: .12,
  qHitPer: .13,
  qHitTime: .23,
  qFragMax: 8,
  qGlow: .82, // the soft glow of each of Q's rounds at 4 to 6 emitters, so six stay six and do not merge
  /* close range spotlight (stage 2B.2): radius, while tracking, extra at six emitters, extra just after a shot, and how
     long that lasts */
  spotR: 44,
  spotTrack: .05,
  spotLit: .05,
  spotShot: .14,
  spotFire: .16,
  core: '#f2ffff',
  body: '#55f5ff',
  edge: '#00bdeb',
  glow: '#008fd8',
  /* R, Convergence: the light of the shots (fx/gimbal-shot.js), the light inside the open barrel (dark to bright), and
     for how many seconds before a shot the lenses light up */
  R: { ignite: .06, light: '#4fdcff', inner: ['#0f4a5c', '#38c8e6', '#b8f6ff'], core: '#f4ffff', body: '#35e0ff', edge: '#00b4f0', glow: '#0a5fd0' },
  E: { core: '#fffaf0', body: '#ffc45a', edge: '#ff9a2e', glow: '#a8560c' }, // E's hits: metal on something, not energy
  coreBright: 2.4,
  bodyBright: 1.2,
  glowBright: .26,
  /* W, Meltdown, drawn by fx/gimbal-heat.js. hot: the colours of the small pieces, power: how strong its light is, igniteT: how long it starts stronger, after: how long its last light takes,
     sparks and puffs of vapour a second, the sparks' speed and life, light: where it bites, how far and how strong */
  W: { hot: { core: '#fffcea', body: '#ffb62c', edge: '#ff7a08', glow: '#b22a04' }, power: 1, igniteT: .09, after: .1, sparks: 70, sparkV: [260, 760], sparkLife: [.1, .26], sparkLen: 30, vapour: 16, light: [400, 2.7] }
};

// colours stay strings in SV (it is copied as plain data), turned into colours here
const svCol = new Map();

const svPal = o =>
  [o.core, o.body, o.edge, o.glow].map(c => {
    let v = svCol.get(c);
    if (!v) svCol.set(c, (v = new THREE.Color(c)));
    return v;
  });

const SV_FS = `
uniform float uMode, uK, uL, uW, uB, uTrav, uC, uH, uT, uG, uX; uniform vec4 uTri[4]; uniform vec2 uHow; uniform vec3 uCore, uBody, uEdge, uGlow; varying vec2 vUv;
${Strips.SOLID}
/* four wedges at once, from svWedges() below. uTri: their directions (x, then y), how long, half how wide at their start */
vec4 wedges(vec2 p) { vec4 x = p.x * uTri[0] + p.y * uTri[1], y = p.y * uTri[0] - p.x * uTri[1]; return step(0.0, x) * step(x, uTri[2]) * (1.0 - smoothstep(-0.8, 0.8, abs(y) - uTri[3] * (1.0 - x / uTri[2]))); }
void main() {
  float X = (vUv.x - 0.5) * uL, Y = (vUv.y - 0.5) * uW; vec3 c = vec3(0.0); vec2 hid = solid(); float seen = 1.0 - hid.x, soft = 1.0 - hid.x * (1.0 - hid.y); // hidden by his own metal, see strips.js. Only the wide glow of the halo may lie on it
  if (uMode < 0.5) { /* slug: the front is near the quad's front end, everything behind it is limited to how far it has come. A smooth white core, a full cyan body, a tight glow */
    float back = (uL * 0.5 - 6.0) - X, vis = 1.0 - smoothstep(uTrav - 8.0, uTrav, back);
    float hw = back < uC ? uH : uH * pow(max(0.0, 1.0 - (back - uC) / uT), ${SV.taper.toFixed(3)}); hw *= sqrt(clamp((back + 1.2) / (uH * 1.1), 0.0, 1.0));
    float d = abs(Y) / max(hw, 0.05), on = step(0.0, back + 1.2) * (1.0 - smoothstep(uC + uT - 6.0, uC + uT, back)) * step(0.35, hw); // nothing past the tail's end: a width of nothing used to leave a one pixel dotted line there
    vec4 r = 1.0 - smoothstep(vec4(0.6, 0.95, 0.25, uC * 0.45), vec4(1.05, 1.6, 0.62, uC * 1.1), vec4(d, d, d, back)); float body = on * r.x, edge = on * r.y * (1.0 - body), hot = on * r.z * r.w;
    float gx = back < 0.0 ? -back / (uH * 1.4) : max(0.0, back - uC) / (uT * 0.7), halo = exp(-(pow(Y / (uH * uG), 2.0) + gx * gx) * 1.6);
    c = (uGlow * halo * ${SV.glowBright.toFixed(3)} * uX + uEdge * edge * 0.85 + uBody * body * ${SV.bodyBright.toFixed(3)} + uCore * hot * ${SV.coreBright.toFixed(3)}) * vis * (1.0 - uK);
  } else if (uMode < 1.5) { /* muzzle: a forward wedge from the aperture and two small side accents. Brightest at once */
    float x0 = X + uL * 0.5 - 4.0, on = (1.0 - uK) * (1.0 - uK), L = uL - 8.0; vec4 t = wedges(vec2(x0, Y)); float w = t.x, inner = t.y, acc = t.z + t.w;
    float dotv = exp(-(x0 * x0 + Y * Y) / 14.0) * uG * 0.6;
    c = (uBody * (w * 1.1 + acc * 0.9) + uCore * (inner * 1.6 + dotv * 2.2) + uGlow * exp(-(x0 * x0 / (L * L) + Y * Y / (uW * uW)) * 3.0) * 0.4) * on * uB;
  } else if (uMode < 2.5) { /* impact. X is the way the shot was going, uTrav the seconds since contact, uG which side the bigger wedge takes, uC how much bigger (Q) */
    X /= uC; Y /= uC; float r2 = X * X + Y * Y, flash = exp(-r2 / ${(SV.flashR ** 2).toFixed(1)}) * uHow.x, glow = exp(-r2 / ${(SV.flashGlow ** 2).toFixed(1)}) * uHow.x, e = uHow.y; vec4 t = wedges(vec2(X + 2.0, Y));
    float wb = min(t.x + t.y, 1.0), wc = min(t.z + t.w, 1.0); c = (uCore * (flash * 1.8 + wc * e * 0.75) + uEdge * wb * e * (1.0 - wc) * 0.75 + uBody * glow * 0.35) * uB; // flat bright shapes: white only in the middle, saturated cyan around it, kept under the glow threshold
  } else if (uMode < 3.5) { /* a fragment: a chunky tapered kite, blunt ahead and drawn out behind, white inside */
    float x = X / (uL * 0.5), hw = x > 0.3 ? (1.0 - x) / 0.7 : (x + 1.0) / 1.3, d = abs(Y) / max(0.001, uW * 0.5 * clamp(hw, 0.0, 1.0)), in1 = step(-1.0, x) * step(x, 1.0);
    float body = in1 * (1.0 - smoothstep(0.7, 1.0, d)), core = in1 * (1.0 - smoothstep(0.2, 0.45, d)) * smoothstep(-0.6, 0.2, x);
    c = (uEdge * body * (1.0 - core) * 0.8 + uCore * core * 0.85) * (1.0 - 0.45 * uK) * uB;
  } else if (uMode > 4.5) { /* the charge around the muzzle: a soft glow on the ring of lenses (uC its radius), uB how strong; uK the flare on reaching 6 */
    float r = sqrt(X * X + Y * Y), ann = exp(-pow((r - uC) / (uC * 0.5), 2.0)), inner = exp(-r * r / (uC * uC * 1.1)), outer = exp(-r * r / (uC * uC * 5.0)) * (1.0 - smoothstep(0.3, 0.5, r / uL)); /* gone before its square ends */
    c = (uBody * ann * 0.22 * seen + uGlow * outer * 0.2 * soft) * uB + ((uCore * inner * 0.9 + uBody * ann * 0.9) * seen + uGlow * outer * 0.7 * soft) * uK; seen = 1.0;
  } else { /* lens glint: a small hot dot with a soft edge */
    float r2 = X * X + Y * Y, R = uW * 0.2; c = (uCore * exp(-r2 / (R * R)) * 2.0 + uBody * exp(-r2 / (R * R * 4.0)) * 0.5) * uB;
  }
  gl_FragColor = vec4(c * seen, 0.0);
}`;
/* the wedges of a muzzle flash or an impact: what is the same in every pixel, worked out once a picture. uHow: how strong an impact's flash and its wedges are */
const svSmooth = Strips.smooth;
function svWedges(U, mode) {
  const T = U.uTri.value;
  const put = (i, an, len, half) => {
    T[0].setComponent(i, Math.cos(an));
    T[1].setComponent(i, Math.sin(an));
    T[2].setComponent(i, len);
    T[3].setComponent(i, half);
  };
  const k = U.uK.value;
  if (mode === 1) {
    const L = U.uL.value - 8;
    const W = U.uW.value;
    put(0, 0, L * (1 - .3 * k), W * .5);
    put(1, 0, L * .7, W * .22);
    put(2, .95, L * .32, W * .09);
    put(3, -.95, L * .32, W * .09);
  } else if (mode === 2) {
    const a = U.uTrav.value;
    const [s0, s1] = SV.splash;
    const grow = .6 + .4 * svSmooth(s0 - .01, s0 + .03, a);
    const lean = (SV.splashLean * Math.PI) / 180;
    const side = U.uG.value;
    const A = SV.splashA * grow;
    const B = SV.splashB * grow;
    const an = side * (Math.PI / 2 + lean);
    const bn = -side * (Math.PI / 2 + lean * 1.5);
    put(0, an, A, SV.splashW);
    put(1, bn, B, SV.splashW * .78);
    put(2, an, A * .62, SV.splashW * .42);
    put(3, bn, B * .55, SV.splashW * .36);
    U.uHow.value.set(a < SV.flashTime ? 1 - (.75 * a) / SV.flashTime : .25 * Math.max(0, 1 - (a - SV.flashTime) / .03), svSmooth(s0 - .01, s0 + .006, a) * (1 - svSmooth(s1 - .022, s1, a)));
  }
}
/* the layer onto the game picture: its glow is already in it, then tone mapping to the screen. Premultiplied */
const PUT_FS = `
uniform sampler2D pic; varying vec2 vUv;
vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off; float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
  float d = 0.24, np = 1.0 - d * d / (peak + d - 0.76); c *= np / peak; float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0); return mix(c, vec3(np), g); }
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() { vec4 c = texture2D(pic, vUv); gl_FragColor = vec4(srgb(clamp(neutral(max(c.rgb, 0.0)), 0.0, 1.0)), clamp(c.a, 0.0, 1.0)); }`;
const premult = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

const at = window.at || String; // the address of a file with its version, see server.js

function create(renderer) {
  const more = []; // scenes other files draw in this layer, see layer()
  const scene = new THREE.Scene(), load = new THREE.TextureLoader(), quad = new THREE.PlaneGeometry(1, 1);
  const strokes = load.load(at('vfx/strokes.png'), t => { t.needsUpdate = true; }); strokes.wrapS = strokes.wrapT = THREE.ClampToEdgeWrapping; strokes.generateMipmaps = false; strokes.minFilter = THREE.LinearFilter;
  const noise = load.load(at('vfx/noise.png')); noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  const layer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), Q.glow, Q.glowSpread, Q.glowFrom);
  Object.assign(bloom.blendMaterial, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // glow only adds light: on this see-through layer it must not add cover too
  const put = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'Effects onto the screen', uniforms: { pic: { value: layer.texture } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PUT_FS, ...premult }));
  const putScene = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); putScene.add(put); put.frustumCulled = false;
  const boltMat = new THREE.ShaderMaterial({ name: 'Eon: bolt', vertexShader: VERT, fragmentShader: BOLT_FS, side: THREE.DoubleSide, ...premult, uniforms: {} }), flashMat = new THREE.ShaderMaterial({ name: 'Eon: flash', vertexShader: VERT, fragmentShader: FLASH_FS, side: THREE.DoubleSide, ...premult, uniforms: {} });
  const NAMES = 'uTime uLen uHeadW uCapLen uSoft uQuadW uDeath uMorph uMorphSize uMorphSpeed uOvalMid uOvalPoint uWobble uCut uEdge uSolid uBacking uHeadSolid uHeadSharp uHot uHiCut uHiAmount uAfter uErodeBy uAgeWobble uHeadLen uTransAmt uTailFade uBridge uHeadSquash uHeadPoint uHeadFeather uHeadInto uHeadWarp uHotTight uStrandW uStrandOp uStrandFeather uBrightVary uErodeAmt uDiffAmt uDiffW uHiBreak uTipS uSpacing uLenMin uLenMax uSweepMin uSweepMax uRadMin uRadMax uThMin uThMax uSeed uCross'.split(' ');
  const CNAMES = [['uDarkColour', 'darkColour'], ['uTailColour', 'tailColour'], ['uBodyColour', 'bodyColour'], ['uHeadColour', 'headColour'], ['uBrightColour', 'brightColour'], ['uCoreColour', 'coreColour'], ['uTransColour', 'transitionColour']];
  /* pools: made once, reused */
  const bolts = [], flashes = [], live = new Map(), lit = []; let seeds = 0, clock = 0;
  function boltMesh() { let b = bolts.find(b => !b.on); if (b) return b; const U = { uPad: { value: .03 }, uStrokes: { value: strokes }, uNoise: { value: noise }, ...Object.fromEntries(NAMES.map(k => [k, { value: 0 }])), ...Object.fromEntries(CNAMES.map(([k]) => [k, { value: new THREE.Color() }])) }; const m = boltMat.clone(); m.uniforms = U; b = { mesh: new THREE.Mesh(quad, m), U, on: false }; b.mesh.frustumCulled = false; scene.add(b.mesh); bolts.push(b); return b; }
  const svScene = new THREE.Scene(); /* Gimbal's pieces get a pass of their own with their own glow, so they look the same whether or not an Eon effect is on screen */
  const svMat = new THREE.ShaderMaterial({ name: 'Gimbal: shots', vertexShader: VERT, fragmentShader: SV_FS, side: THREE.DoubleSide, ...premult, uniforms: {} }), svs = []; let svN = 0;
  function svMesh() { let m = svs[svN]; if (!m) { const U = Object.fromEntries('uMode uK uL uW uB uTrav uC uH uT uG uX'.split(' ').map(k => [k, { value: 0 }])); for (const [k, c] of [['uCore', SV.core], ['uBody', SV.body], ['uEdge', SV.edge], ['uGlow', SV.glow]]) U[k] = { value: new THREE.Color(c) }; Object.assign(U, Strips.owned(), { uTri: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uHow: { value: new THREE.Vector2() } });
    const mt = svMat.clone(); mt.uniforms = U; m = { mesh: new THREE.Mesh(quad, mt), U }; m.mesh.frustumCulled = false; svScene.add(m.mesh); svs.push(m); } svN++; m.mesh.visible = true; return m; }
  function flashMesh() { let f = flashes.find(f => !f.on); if (f) return f; const U = { uK: { value: 0 }, uLand: { value: 0 }, uBright: { value: 1 }, uCore: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() } }; const m = flashMat.clone(); m.uniforms = U; f = { mesh: new THREE.Mesh(quad, m), U, on: false }; f.mesh.frustumCulled = false; scene.add(f.mesh); flashes.push(f); return f; }
  const bit = () => { const s = Strips.sheet(); s.strip(0, [[0, 0, 1, 1], [1, 0, 1, 1]]); return s.done(); }; // the smallest drawing. A program made ready with another kind of shape would not be used again
  const drawn = new Map(), across = new THREE.Vector3(); let glowK = 1, drawnN = 1, maker = null, veil = VEIL; // drawings (strips.js), in the same pass as Gimbal's pieces
  const v3 = new THREE.Vector3(), ax = new THREE.Vector3(), to = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(), m4 = new THREE.Matrix4();
  /* who made a piece, for Strips.SOLID. Worked out once a picture for everyone who made one. Not drawn with an ink line this picture (out of sight), or no numbered picture at all: nothing hides it */
  const F3 = new THREE.Vector3(), D3 = new THREE.Vector3();
  function eyes(camera) { const q = camera.userData.solid, E = Strips.EYE; if (!q || !q.on) return null; E.uIds.value = q.ids; E.uDeep.value = q.depth; E.uEye.value.set(camera.near, camera.far, 1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]); E.uIdsAll.value.set(q.w, q.h); E.uIdsPx.value.set(q.w / layer.width, q.h / layer.height); return q; }
  function ownerOf(o, camera, q) { const b = o && q && o.body; if (!b || !b.inkBox || b.inkPic !== q.pic || b.inkN > 255) return Strips.FREE; if (o.pic === q.pic) return o.see; o.pic = q.pic; const S = o.see || (o.see = { own: new THREE.Vector3(), box: new THREE.Vector4(), face: new THREE.Vector4() }), B = b.inkBox;
    D3.set(...o.dir); F3.set(...o.ring); const turned = D3.dot(v3.copy(camera.position).sub(F3).normalize()); F3.applyMatrix4(camera.matrixWorldInverse); D3.transformDirection(camera.matrixWorldInverse);
    S.own.set(b.inkN / 255, ((b.ink || {}).width || 2) * q.pr, clamp(turned / .12, 0, 1)); S.face.set(D3.x, D3.y, D3.z, -D3.dot(F3)); S.box.set(Math.max(q.box[0], (B[0] + 1) / 2 * q.w), Math.max(q.box[1], (B[1] + 1) / 2 * q.h), Math.min(q.box[2], (B[2] + 1) / 2 * q.w), Math.min(q.box[3], (B[3] + 1) / 2 * q.h)); return S; }
  const hideBy = (U, m, camera, q) => { const S = ownerOf(m.by, camera, q); U.uOwn.value = S.own; U.uBox.value = S.box; U.uFace.value = S.face; U.uVeil.value = m.veil; };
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
    /* whose the next pieces and drawings are, until the next call or the end of the picture: only his own metal hides them. own: { body, ring, dir }, his inked item of this picture, the middle of his emitter's front and which way it points. Null: nobody's.
       soft: how much of the wide glow may lie on his metal, over: across what distance it fades there. reach: how far behind his emitter's front a piece may be and still sit on it: no limit for what is at the muzzle, short for what has flown off */
    by(own, { soft = VEIL.x, over = VEIL.y, reach = VEIL.z } = {}) { maker = own || null; veil = soft === VEIL.x && over === VEIL.y && reach === VEIL.z ? VEIL : new THREE.Vector3(soft, over, reach); },
    /* a flying Q, called every picture while it flies. key: the shot. at: { x, y, dx, dy } where the head is, travelled: how far from where it left, range: how far it can go */
    bolt(key, at, travelled, range) { let b = live.get(key); if (!b) { b = boltMesh(); b.on = true; b.seed = 8 + (seeds++ % 997) * 7.13; b.after = 0; live.set(key, b); } b.at = { ...at, travelled: Math.max(0, travelled) }; b.seen = true; b.ran = clamp((travelled + 40) / (range || 1200), 0, 1); },
    /* kind: 'release' or 'land'. at: { x, y, z, dx, dy } */
    flash(kind, at) { const f = flashMesh(); f.on = true; f.t = 0; f.kind = kind; f.at = at; },
    /* Gimbal's basic attack, one piece this picture. kind: slug (at = its front), muzzle (at = the aperture), hit, shard or glint (at = the middle).
       o: { x, y, z, dx, dy, k (0 to 1, its age), len, wide, bright, trav (slug: how far it has come) } */
    gimbal(kind, o) { const M = { slug: 0, muzzle: 1, hit: 2, shard: 3, glint: 4, halo: 5 }[kind], m = svMesh(), U = m.U;
      let dx = o.dx ?? 0, dy = o.dy ?? 0, dz = o.dz ?? 0; const f = Math.hypot(dx, dy, dz); if (f > 1e-9) { dx /= f; dy /= f; dz /= f; } else { dx = 1; dy = 0; dz = 0; } // a zero along x is real: never swap it for 1
      const cl = o.core ?? SV.coreLen, hf = o.half ?? SV.coreHalf, tl = o.tail ?? SV.tail, sc = o.scale || 1; // a slug may be slimmer (Q's rounds); an impact bigger
      const L = o.len || (M === 0 ? cl + tl + 44 : M === 1 ? SV.muzzleLen : M === 5 ? (o.ring || 19) * 7 : SV.hitSize * sc), W = o.wide || (M === 0 ? hf * 2 * SV.glowWide * 1.6 : M === 1 ? SV.muzzleWide : L);
      const P = svPal(o.pal === 'e' ? SV.E : o.pal === 'w' ? SV.W.hot : o.pal === 'r' ? SV.R : SV); U.uCore.value.copy(P[0]); U.uBody.value.copy(P[1]); U.uEdge.value.copy(P[2]); U.uGlow.value.copy(P[3]);
      const set = { uMode: M, uK: o.k || 0, uL: L, uW: W, uB: o.bright ?? 1, uTrav: M === 2 ? (o.k || 0) * SV.hitTime : o.trav ?? 1e4, uC: M === 2 ? sc : M === 5 ? o.ring || 19 : cl, uH: hf, uT: tl, uG: M === 1 ? o.dot ?? 1 : M === 2 ? (o.seed % 2 ? 1 : -1) : SV.glowWide, uX: o.glow ?? 1 }; for (const k in set) U[k].value = set[k]; svWedges(U, M); // uX: a slug's soft glow alone, its core untouched
      const off = M === 0 ? -(L * .5 - 6) : M === 1 ? L * .5 - 4 : 0; m.mesh.position.set(o.x + dx * off, o.y + dy * off, o.z + dz * off); m.mesh.scale.set(L, W, 1); m.by = maker; m.veil = veil; m.at = { dx, dy, dz, free: M >= 2 }; },
    /* a drawing made of strips (strips.js), asked for again every picture, in the same pass and glow as the pieces above. art: { paint, inks, nums }, from A to B in the world. It is built again only when key changes, make(Strips, length) builds it.
       It faces the camera, but squeezed so that a width in it looks exactly as wide as the same width lying on the street. glow: how much of the pass's glow, 1 is the usual */
    drawing(art, A, B, key, make, nums, glow = 1) { const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1; let q = drawn.get(art); if (!q) drawn.set(art, q = { n: 0, all: [] }); let d = q.all[q.n++]; if (!d) { d = new THREE.Mesh(quad, Strips.material(art, premult)); d.frustumCulled = false; svScene.add(d); q.all.push(d); } // the same drawing as often as needed in one picture: every one has its own numbers
      key = Math.round(L) + ',' + key; if (d.key !== key) { d.key = key; if (d.geometry !== quad) d.geometry.dispose(); d.geometry = make(Strips, Math.round(L)); } for (const k in nums) d.material.uniforms[k].value = nums[k]; if (art.work) art.work(d.material.uniforms, Strips);
      d.position.set(...A); d.at = [(B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L]; d.on = true; d.by = maker; d.veil = veil; glowK = Math.min(glowK, glow); d.renderOrder = drawnN++; },
    /* get drawings ready in the background, before they are needed: the first one would stop the game for a moment otherwise */
    prepare(arts) { const all = new THREE.Scene(); for (const a of arts) { const m = new THREE.Mesh(bit(), Strips.material(a, premult)); m.frustumCulled = false; all.add(m); } const out = renderer.getRenderTarget(); renderer.setRenderTarget(layer); const done = renderer.compileAsync(all, new THREE.PerspectiveCamera()); renderer.setRenderTarget(out); (this.kept ||= []).push(all); return done; },
    /* another file's own scene in this layer, with its own glow: { scene, on, glow, from }. on says if there is anything in it this picture. First used by blade.js */
    layer(q) { more.push(q); const out = renderer.getRenderTarget(); renderer.setRenderTarget(layer); const done = renderer.compileAsync(q.scene, new THREE.PerspectiveCamera()); renderer.setRenderTarget(out); return done; },
    clear() { for (const b of bolts) b.on = false; for (const f of flashes) f.on = false; live.clear(); },
    /* the shaders in here, got ready before they are needed (see soon() in world.js). for everybody: the glow and putting the layer on the screen. For one champion: jobs('eon'), jobs('gimbal'). prep: from gfx.js */
    warm: () => ({ name: 'Glow', start() { const cam = new THREE.PerspectiveCamera(), all = new THREE.Scene(), add = (m, g = quad) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; all.add(q); }; for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) add(m);
      this.finish = () => { const was = renderer.getRenderTarget(), auto = renderer.autoClear, cut = renderer.getScissorTest(); renderer.setScissorTest(false); layer.setSize(8, 8); bloom.setSize(64, 64); renderer.setRenderTarget(layer); renderer.render(all, cam); bloom.strength = 0; bloom.render(renderer, null, layer, 0, false); renderer.setRenderTarget(was); renderer.autoClear = auto; renderer.setScissorTest(cut); };
      const out = renderer.getRenderTarget(); renderer.setRenderTarget(layer); const a = renderer.compileAsync(all, cam); renderer.setRenderTarget(null); const b = renderer.compileAsync(putScene, flat); renderer.setRenderTarget(out);
      return Promise.all([a, b]); } }),
    jobs(who, prep) { const on = { layer: true }; if (who === 'eon') return [prep('Eon: bolt', boltMat, on), prep('Eon: flash', flashMat, on)];
      if (who === 'gimbal') return [prep('Gimbal: shots', svMat, on), ...(window.DRAWINGS || []).map(a => prep('Gimbal: ' + (a.name || 'drawing'), Strips.material(a, premult), { ...on, geo: bit() }))]; return []; },
    /* after the game picture: every effect into the layer, its glow, then onto the screen */
    draw(camera, dt) {
      maker = null; veil = VEIL; const t = (clock += dt); // the effect's own time, at the game's speed
      for (const [key, b] of live) { if (!b.seen) { b.after += dt; if (b.after > Math.max(Q.erodeBy, Q.headFade)) { b.on = false; live.delete(key); continue; } } b.seen = false;
        const run = Math.max(0, (b.ran - Q.deathFrom) / Math.max(.01, 1 - Q.deathFrom)); b.death = Math.min(1, Math.max(run, b.after / Math.max(.01, Q.headFade))); }
      for (const f of flashes) if (f.on && (f.t += dt) > (f.kind === 'land' ? Q.landTime : Q.releaseTime)) f.on = false;
      for (let i = svN; i < svs.length; i++) svs[i].mesh.visible = false; for (let i = 0; i < svN; i++) along(svs[i].mesh, svs[i].at.dx, svs[i].at.dy, camera, svs[i].at.free, svs[i].at.dz); let svAny = svN > 0; svN = 0;
      for (const q of drawn.values()) { q.n = 0; for (const d of q.all) { d.visible = !!d.on; if (!d.on) continue; d.on = false; svAny = true; along(d, d.at[0], d.at[1], camera, false, d.at[2]); const l = Math.hypot(d.at[0], d.at[1]) || 1; d.material.uniforms.uFlat.value = Math.max(.5, Math.abs(across.set(-d.at[1] / l, d.at[0] / l, 0).dot(s))); } } drawnN = 1;
      const glowNow = SV.bloom * glowK; glowK = 1;
      let eon = false; for (const b of bolts) { b.mesh.visible = b.on; eon = eon || b.on; } for (const f of flashes) { f.mesh.visible = f.on; eon = eon || f.on; }
      const extra = more.filter(q => q.on); if (!eon && !svAny && !extra.length) return;
      for (const b of bolts) if (b.on) drawBolt(b, camera, t);
      for (const f of flashes) if (f.on) { const land = f.kind === 'land', size = land ? Q.landSize : Q.releaseSize, U = f.U; U.uK.value = f.t / (land ? Q.landTime : Q.releaseTime); U.uLand.value = land ? 1 : 0; U.uBright.value = Q.flashBright; U.uCore.value.set(Q.coreColour); U.uEdge.value.set(Q.headColour);
        f.mesh.position.set(f.at.x, f.at.y, f.at.z); f.mesh.scale.set(size * (land ? 1 : 1.6), size * (land ? 1 : .6), 1); along(f.mesh, f.at.dx || 1, f.at.dy || 0, camera, true); }
      const out = renderer.getRenderTarget(), size = renderer.getDrawingBufferSize(v2), k = clamp(Math.max(eon ? Q.resolution : 0, svAny || extra.length ? SV.resolution : 0), .15, 1), w = Math.max(1, Math.round(size.x * k)), h = Math.max(1, Math.round(size.y * k));
      if (layer.width !== w || layer.height !== h) { layer.setSize(w, h); bloom.setSize(size.x, size.y); } // the glow is worked out at full size, so its spread is the same at any effect sharpness
      if (svAny) { const q = eyes(camera); for (const m of svs) if (m.mesh.visible) hideBy(m.U, m, camera, q); for (const p of drawn.values()) for (const d of p.all) if (d.visible) hideBy(d.material.uniforms, d, camera, q); }
      const auto = renderer.autoClear, cc = renderer.getClearColor(c0).clone(), ca = renderer.getClearAlpha(), cut = renderer.getScissorTest(); renderer.setScissorTest(false); // the ink pass leaves a scissor box on
      /* one pass each: the layer, its glow, then onto the screen */
      const pass = (sc, glow, from) => { renderer.setRenderTarget(layer); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.autoClear = false; renderer.render(sc, camera);
        bloom.strength = glow; bloom.radius = Q.glowSpread; bloom.threshold = from; if (glow > 0) bloom.render(renderer, null, layer, dt, false);
        renderer.setRenderTarget(out); renderer.autoClear = false; renderer.render(putScene, flat); };
      if (eon) pass(scene, Q.glow, Q.glowFrom); if (svAny) pass(svScene, glowNow, SV.bloomFrom); for (const q of extra) pass(q.scene, q.glow, q.from);
      renderer.autoClear = auto; renderer.setClearColor(cc, ca); renderer.setScissorTest(cut);
    },
  };
}
const v2 = new THREE.Vector2();
const VEIL = new THREE.Vector3(.4, 22, 1e4);
const c0 = new THREE.Color();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const Vfx = {
  create,
  SV,
  Q,
  Q0,
  QLIST,
  COLOURS,
  changed,
  set(k, v) {
    if (k in Q0) {
      Q[k] = v;
      keepQ();
    }
  },
  reset() {
    Object.assign(Q, Q0);
    keepQ();
  },
  paste(d) {
    for (const k in d || {}) if (k in Q0 && typeof d[k] === typeof Q0[k]) Q[k] = d[k];
    keepQ();
  }
};

window.Vfx = Vfx;
export default Vfx;
