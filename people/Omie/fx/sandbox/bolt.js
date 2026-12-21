/* The bolt: ONE quad along the way the shot flies, turned around its own length to face the camera. Its look is all in the shader.
   x runs from 0 at the end of the tail to 1 at the tip, y across. Sizes in game units */
import * as THREE from 'three';

export const BOLT = { // the sliders, with their starting values
  growTime: .05, oval: 0, ovalMiddle: .6, ovalPoint: .7, resolution: .5, length: 470, headWidth: 62, tailWidth: 56, capLength: .32, taper: .35, softness: .6, height: 103, meetSoftness: 60,
  stripPicture: 'Strip1', stripLength: 420, slideA: .5, slideB: .8, wobble: .08, cut: .35, edgeSoftness: .12, solidity: .9, backing: .25,
  darkColour: '#03252b', tailColour: '#19c9a0', bodyColour: '#2fe0d0', headColour: '#38b6ff', brightColour: '#d8fbff', hiCut: .45, hiAmount: .8, headSolidity: .9, headSharpness: 1.6, hotSpot: 1.5,
  morph: .1, morphSize: 380, morphSpeed: 2.5, deathFrom: .8,
  fixedWidth: false, textureWidth: 120, ageInPlace: false, erodeBy: .35, ageWobble: 2, highlightFromHeight: false, randomStart: false,
  strands: false, strandsVisible: 3, strandSpacing: 73, strandLengthMin: 120, strandLengthMax: 320, sweepMin: 100, sweepMax: 300, radiusMin: 12, radiusMax: 35, thicknessMin: 12, thicknessMax: 35, strandSeed: 1, crossBright: .5,
  headLength: 1, coreColour: '', transitionColour: '#22d3ee', transitionAmount: 0, tailFade: 0, bridge: 0, headSquash: 1, headPoint: 0, headFeather: 0, headInto: 0, headWarp: 0, hotTight: 1,
  strandWidth: 1, strandOpacity: 1, strandFeather: 0, brightVary: 0, erodeAmount: 1, diffuseAmount: 0, diffuseWidth: 2.25, highlightBreaks: 0,
  lightColour: '#2fd8e0', light: 1, lightReach: 900, groundGlow: .2, groundLength: 460, groundWidth: 220, hitLight: 30, hitFlash: 2, shake: .25,
};
export const SPEED = 2000; // the Q's flight speed: slide speeds are parts of it

const VERT = 'varying vec2 vUv; varying float vViewZ; void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vViewZ = v.z; gl_Position = projectionMatrix * v; }';
const FRAG = `
uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar, uMeet;
varying float vViewZ; varying vec2 vUv;
uniform sampler2D uStrip, uNoiseB;
uniform float uTime, uLen, uHeadW, uTailW, uCapLen, uTaper, uSoft, uQuadW, uPad, uDeath, uMorph, uMorphSize, uMorphSpeed;
uniform float uOval, uOvalMid, uOvalPoint;
uniform float uStripLen, uSlideA, uSlideB, uWobble, uCut, uEdge, uSolid, uBacking, uHeadSolid, uHeadSharp, uHot;
uniform vec3 uDarkColour, uTailColour, uBodyColour, uHeadColour, uBrightColour;
uniform float uHiCut, uHiAmount, uFixedW, uTexW, uAgeMode, uAfter, uErodeBy, uAgeWobble, uHiTop, uOffset;
uniform vec3 uCoreColour, uTransColour; uniform float uHeadLen, uTransAmt, uTailFade, uBridge;
uniform float uHeadSquash, uHeadPoint, uHeadFeather, uHeadInto, uHeadWarp, uHotTight, uStrandW, uStrandOp, uStrandFeather, uBrightVary, uErodeAmt, uDiffAmt, uDiffW, uHiBreak;
uniform sampler2D uStrokes; uniform float uStrands, uStrokeCount, uTipS, uSpacing, uLenMin, uLenMax, uSweepMin, uSweepMax, uRadMin, uRadMax, uThMin, uThMax, uSeed, uCross;
float hash1(float k, float s) { return fract(sin(k * 127.1 + s * 311.7) * 43758.5453); }
/* finite strands: separate strokes born along the path, each making part of a turn around the flight line.
   s: distance along the path from Eon, y: across, both in game units. Returns the tallest height, the extra where they cross, and how lit the tallest one is */
void strands(float s, float y, out float best, out float crossing, out float lit, out float diff, out float gate) {
  float sum = 0.0, k0 = floor((s - uLenMax) / uSpacing - 0.4); best = 0.0; lit = 1.0; diff = 0.0; gate = 1.0;
  for (int i = 0; i < 6; i++) {
    float k = k0 + float(i), born = (k + (hash1(k, uSeed + 1.0) - 0.5) * 0.8) * uSpacing, L = mix(uLenMin, uLenMax, hash1(k, uSeed + 2.0)), t = (s - born) / L;
    if (t < 0.0 || t > 1.0) continue;
    float turn = radians(mix(uSweepMin, uSweepMax, hash1(k, uSeed + 3.0))) * (hash1(k, uSeed + 4.0) < 0.5 ? -1.0 : 1.0);
    float ang = hash1(k, uSeed + 5.0) * 6.2832 + turn * t, r = mix(uRadMin, uRadMax, hash1(k, uSeed + 6.0)), th = mix(uThMin, uThMax, hash1(k, uSeed + 7.0)) * uStrandW;
    float idx = floor(hash1(k, uSeed + 8.0) * uStrokeCount), off = y - r * sin(ang);
    /* the soft layer: the same stroke, wider, underneath */
    float vd = 0.5 + off / (th * 1.25 * uDiffW);
    if (vd > 0.0 && vd < 1.0) diff = max(diff, texture2D(uStrokes, vec2(t, (idx + clamp(vd, 0.02, 0.98)) / uStrokeCount)).r);
    float v = 0.5 + off / (th * 1.25);                                    // the stroke pictures are straightened, their fattest part 1/1.25 of the height
    if (v < 0.0 || v > 1.0) continue;
    float h = texture2D(uStrokes, vec2(t, (idx + clamp(v, 0.02, 0.98)) / uStrokeCount)).r;
    float n = texture2D(uNoiseB, vec2(t * L / 160.0, hash1(k, uSeed + 9.0))).r; // brightness changes along the stroke
    sum += h; if (h > best) { best = h; lit = (1.0 - 0.5 * max(0.0, -cos(ang))) * mix(1.0, 0.45 + n * 1.1, uBrightVary); gate = mix(1.0, smoothstep(0.42, 0.62, n), uHiBreak); } // far side of the turn dimmer
  }
  crossing = sum - best;
}
float smax(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0); return mix(b, a, h) + k * h * (1.0 - h); }
float halfWidth(float x) {
  if (x <= 0.0 || x >= 1.0) return 0.0;
  float j = 1.0 - uCapLen;                                   // where the cap meets the tail
  float cap = x >= j ? uHeadW * sqrt((1.0 - x) / uCapLen) : uHeadW * (1.0 - smoothstep(0.0, uCapLen * 0.5, j - x));
  float tail = uTailW * pow(clamp(x / j, 0.0, 1.0), uTaper);
  float old = smax(cap, tail, uHeadW * 0.25);
  /* the oval: one football shape over the whole length, widest at "middle", pointier with "point" */
  float t = x < uOvalMid ? (uOvalMid - x) / uOvalMid : (x - uOvalMid) / (1.0 - uOvalMid);
  float oval = uHeadW * pow(max(0.0, 1.0 - t * t), uOvalPoint);
  return mix(old, oval, uOval);
}
void main() {
  float x = (vUv.x - uPad) / (1.0 - 2.0 * uPad), y = (vUv.y * 2.0 - 1.0) * uQuadW;
  /* outline morph: the width bulges and pinches a little, the tip stays where the hitbox is */
  float m1 = texture2D(uNoiseB, vec2(x * uLen / uMorphSize, 0.0) + vec2(uTime * uMorphSpeed * 0.31, uTime * uMorphSpeed * 0.17)).r - 0.5;
  float w = halfWidth(x) * max(0.15, 1.0 + m1 * uMorph * 2.5 * mix(1.0, 0.4, smoothstep(0.75, 1.0, x))), d = abs(y) / max(w, 0.001);
  float env = shapeMask(d, uSoft) * step(0.0001, w) * (1.0 - smoothstep(1.0 - uCapLen * uSoft * 0.7, 1.0, x)); // the soft shape, tip included
  /* the inside: two copies of the strip sliding back at different speeds, wobbled. Where they drift apart it morphs */
  /* material age: how long ago the head passed this spot, plus the time since the hit. Only used when it ages in place */
  float matAge = (1.0 - x) * uLen / 2000.0 + uAfter, ageK = clamp(matAge / max(uErodeBy, 0.001), 0.0, 1.0);
  float u = mix(x * uLen, (x - 1.0) * uLen, uAgeMode) / uStripLen + uOffset;                              // aged: measured from the head, so it stays put in the world
  float v = mix(y / max(w, 0.001) * 0.5 + 0.5, 0.5 + y / max(uTexW, 1.0), uFixedW);             // fixed width: the picture keeps its real size
  float inside = mix(env, 1.0, uFixedW), mask = mix(1.0, env, uFixedW);                          // fixed width: the outline only masks
  vec2 wob = vec2(texture2D(uNoiseB, vec2(u * 0.5 - uTime * 0.7, uTime * 0.3)).r, texture2D(uNoiseB, vec2(u * 0.5 + 0.41 - uTime * 0.7, 0.57 + uTime * 0.3)).r) - 0.5;
  wob *= uWobble * mix(1.0, ageK * uAgeWobble, uAgeMode);
  float a, b2 = 1.0, crossing = 0.0, lit = 1.0, diff = 0.0, gate = 1.0;
  if (uStrands > 0.5) strands(uTipS - (1.0 - x) * uLen, y + wob.y * 100.0, a, crossing, lit, diff, gate);
  else { a = texture2D(uStrip, vec2(u + uTime * uSlideA, v) + wob).r; b2 = texture2D(uStrip, vec2(u * 0.71 + 0.37 + uTime * uSlideB, 1.0 - v) + wob * 1.3).r; }
  float cut = uCut + mix(uDeath, ageK * uErodeAmt, uAgeMode) * (1.0 - uCut) * 1.2;              // death: the cut rises, strokes thin and tear
  float edge = uEdge + uStrandFeather * uStrands;                          // strands can have softer edges
  float ink = smoothstep(cut - edge, cut + edge, a * inside) * mask;   // shape and eyes: copy A only, so the second copy never fills the eyes
  float hi = smoothstep(uHiCut - uEdge, uHiCut + uEdge, a * mix(b2, 1.0, uHiTop) * inside) * mask; // from the top of the height, or where both copies agree
  hi = max(hi * gate, clamp(crossing * uCross, 0.0, 1.0) * ink);                 // strands brighten where they cross // bright strokes where both copies agree
  vec3 tint = mix(uTailColour, uBodyColour, smoothstep(0.0, 0.6, x));
  tint = mix(tint, uTransColour, smoothstep(0.35, 0.7, x) * uTransAmt);      // a third colour between the body and the head
  vec3 col = mix(uDarkColour, tint * lit, ink);
  col = mix(col, uBrightColour, hi * uHiAmount);
  float alpha = max(ink * uSolid * mix(1.0, uStrandOp, uStrands), env * uBacking * mix(1.0, 1.0 - ageK, uAgeMode)); // backing darkens the eddies, and wears away with the strokes when aged
  alpha *= mix(1.0 - uTailFade, 1.0, smoothstep(0.0, 0.6, x));           // the tail more see-through
  /* the soft layer under the strands, in the body colour, wearing away with age too */
  float dA = diff * uDiffAmt * uStrands * mask * mix(1.0, 1.0 - ageK, uAgeMode);
  vec3 pm = col * alpha + tint * lit * dA * (1.0 - alpha); alpha = alpha + dA * (1.0 - alpha); col = pm / max(alpha, 0.0001);
  /* the bridge: the strands near the head glow in the between colour, a thin bright core of the strokes that runs into the head */
  float zone = smoothstep(0.45, 0.75, x) * (1.0 - smoothstep(0.88, 0.98, x));
  float br = smoothstep(0.55, 0.85, a) * zone * uBridge * uStrands * mask;   // only the bright core of the main strokes, so it stays thin and the gaps stay open
  pm = col * alpha * (1.0 - br) + uTransColour * br; alpha = alpha + br * (1.0 - alpha); col = pm / max(alpha, 0.0001);
  /* the head: a solid oval in the cap, and one hot spot, the only thing brighter than 1 */
  float hx = (x - (1.0 - uCapLen * 0.55)) * uLen / max(uCapLen * uLen * 0.6, 1.0), hy = y / max(uHeadW * 0.75, 1.0);
  vec2 hn = vec2(texture2D(uNoiseB, vec2(x * uLen / 160.0 - uTime * 1.3, y / 160.0 + 0.2)).r, texture2D(uNoiseB, vec2(x * uLen / 160.0 + 0.5, y / 160.0 - uTime * 1.1)).r) - 0.5;
  hx += hn.x * uHeadWarp * 1.5 * (1.0 - smoothstep(-0.5, 0.3, hx)); hy += hn.y * uHeadWarp * 1.5; // organic wobble of its outline, never pushing the front past the end of the bolt
  float front = sqrt(1.386 / max(uHeadSharp, 0.01)) / (1.0 + uHeadPoint * 0.5); hx = front + (hx - front) / max(uHeadLen, 0.05); // shorter, its front kept where it is
  hy /= uHeadSquash;                                                       // thinner top to bottom
  if (hx > 0.0) { hy = hy * (1.0 + uHeadPoint * hx) + uHeadPoint * 0.35 * hx * hx; hx *= 1.0 + uHeadPoint * 0.5; } // a pointed front that leans a little to one side
  else hx /= 1.0 + uHeadFeather * 2.0;                                     // the back stretches out into the strands
  float h = exp(-(hx * hx + hy * hy) * uHeadSharp) * (1.0 - uDeath);
  float back = (1.0 - smoothstep(-0.5, 0.0, hx)), ha = smoothstep(0.25 - 0.2 * uHeadFeather * back, 0.6 + 0.3 * uHeadFeather * back, h) * (1.0 - uHeadInto * ink * (1.0 - smoothstep(-0.8, 0.0, hx))); // strands show through its back half
  col = mix(col, uHeadColour, ha); alpha = max(alpha, ha * uHeadSolid);
  vec3 glow = uCoreColour * pow(h, 4.0 * uHotTight) * uHot;                // a higher power: a smaller brightest spot
  float fade = depthFade(uDepth, gl_FragCoord.xy / uRes, vViewZ, uNear, uFar, uMeet);
  gl_FragColor = vec4((col * alpha + glow) * fade, alpha * fade); // premultiplied: colour times alpha, plus glow on top
}`;

export const PICTURES = ['Braid1', 'Braid2', 'Braid3', 'Braid4', 'Braid5', 'Strip1', 'Strip2', 'Strip3', 'Strip4', 'Strip5', 'Noise1', 'Noise2', 'Noise3', 'Noise4', 'Aura', 'Aura_2'];
export async function makeBolt() {
  const lib = await (await fetch('/fx-sandbox/toolkit.glsl', { cache: 'no-store' })).text(), load = new THREE.TextureLoader();
  let bust = 0; const got = {}, tex = n => got[n] || (got[n] = (t => (t.wrapS = t.wrapT = THREE.RepeatWrapping, n === 'Strokes' && (t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping, t.generateMipmaps = false, t.minFilter = THREE.LinearFilter), t))(load.load('/fx-sandbox/q/tex/' + n + '.png' + (bust ? '?v=' + bust : ''))));
  /* reload: read every picture again, so a repainted strip shows at once */
  const reload = () => { for (const k in got) got[k].dispose(); for (const k in got) delete got[k]; bust = Date.now(); };
  const U = { uTime: { value: 0 }, uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 10 }, uFar: { value: 60000 }, uMeet: { value: 40 }, uPad: { value: .03 },
    uStrip: { value: null }, uNoiseB: { value: null }, uStrokes: { value: null },
    ...Object.fromEntries('uLen uHeadW uTailW uCapLen uTaper uSoft uQuadW uDeath uMorph uMorphSize uMorphSpeed uOval uOvalMid uOvalPoint uStripLen uSlideA uSlideB uWobble uCut uEdge uSolid uBacking uHeadSolid uHeadSharp uHot uHiCut uHiAmount uFixedW uTexW uAgeMode uAfter uErodeBy uAgeWobble uHiTop uOffset uStrands uStrokeCount uTipS uSpacing uLenMin uLenMax uSweepMin uSweepMax uRadMin uRadMax uThMin uThMax uSeed uCross uHeadSquash uHeadPoint uHeadFeather uHeadInto uHeadWarp uHotTight uStrandW uStrandOp uStrandFeather uBrightVary uErodeAmt uDiffAmt uDiffW uHiBreak uHeadLen uTransAmt uTailFade uBridge'.split(' ').map(k => [k, { value: 0 }])),
    ...Object.fromEntries('uDarkColour uTailColour uBodyColour uHeadColour uBrightColour uCoreColour uTransColour'.split(' ').map(k => [k, { value: new THREE.Color() }])) };
  /* premultiplied alpha: one blend that covers solid through glowing */
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: lib + FRAG,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.frustumCulled = false;
  /* at: { x, y, z, dx, dy } the hit spot and the way it flies. age: seconds since it left, death: 0 to 1 while it tears apart */
  function place(B, at, age, death, camera, t) {
    const grow = Math.min(1, age / Math.max(.001, B.growTime)), len = B.ageInPlace ? Math.max(10, Math.min(B.length, (at.travelled || 0) + B.length * B.capLength * .5)) : B.length * (.35 + .65 * grow), qw = Math.max(B.headWidth, B.tailWidth) * 1.35, pad = U.uPad.value, full = len / (1 - 2 * pad);
    const set = { uLen: len, uHeadW: B.headWidth, uTailW: B.tailWidth, uCapLen: B.capLength, uTaper: B.taper, uSoft: B.softness, uQuadW: qw, uDeath: death, uTime: t, uMeet: B.meetSoftness,
      uOval: B.oval, uOvalMid: B.ovalMiddle, uOvalPoint: B.ovalPoint, uMorph: B.morph, uMorphSize: B.morphSize, uMorphSpeed: B.morphSpeed, uStripLen: B.stripLength, uSlideA: B.slideA * SPEED / B.stripLength, uSlideB: B.slideB * SPEED / B.stripLength,
      uWobble: B.wobble, uCut: B.cut, uEdge: B.edgeSoftness, uSolid: B.solidity, uBacking: B.backing, uHeadSolid: B.headSolidity, uHeadSharp: B.headSharpness, uHot: B.hotSpot, uHiCut: B.hiCut, uHiAmount: B.hiAmount,
      uFixedW: B.fixedWidth ? 1 : 0, uTexW: B.textureWidth, uAgeMode: B.ageInPlace ? 1 : 0, uAfter: B.ageInPlace ? at.after || 0 : 0, uErodeBy: B.erodeBy, uAgeWobble: B.ageWobble,
      uHiTop: B.highlightFromHeight ? 1 : 0, uOffset: B.randomStart ? ((at.cast || 0) * .618034) % 1 : 0, uStrands: B.strands ? 1 : 0, uStrokeCount: 5, uSpacing: Math.max(10, B.strandSpacing),
      uLenMin: B.strandLengthMin, uLenMax: Math.max(B.strandLengthMin, B.strandLengthMax), uSweepMin: B.sweepMin, uSweepMax: B.sweepMax, uRadMin: B.radiusMin, uRadMax: B.radiusMax, uThMin: B.thicknessMin, uThMax: B.thicknessMax,
      uSeed: B.strandSeed + (at.cast || 0) * 7.13, uCross: B.crossBright,
      uHeadSquash: B.headSquash, uHeadPoint: B.headPoint, uHeadFeather: B.headFeather, uHeadInto: B.headInto, uHeadWarp: B.headWarp, uHotTight: B.hotTight,
      uStrandW: B.strandWidth, uStrandOp: B.strandOpacity, uStrandFeather: B.strandFeather, uBrightVary: B.brightVary, uErodeAmt: B.erodeAmount, uDiffAmt: B.diffuseAmount, uDiffW: B.diffuseWidth, uHiBreak: B.highlightBreaks, uHeadLen: B.headLength, uTransAmt: B.transitionAmount, uTailFade: B.tailFade, uBridge: B.bridge };
    for (const k in set) U[k].value = set[k]; U.uStrip.value = tex(B.stripPicture); U.uNoiseB.value = tex('Noise2'); U.uStrokes.value = tex('Strokes');
    U.uDarkColour.value.set(B.darkColour); U.uTailColour.value.set(B.tailColour); U.uBodyColour.value.set(B.bodyColour); U.uHeadColour.value.set(B.headColour); U.uBrightColour.value.set(B.brightColour); U.uCoreColour.value.set(B.coreColour || B.headColour); U.uTransColour.value.set(B.transitionColour);
    /* the hit spot sits in the middle of the cap, so the tip is a little ahead of it */
    const f = Math.hypot(at.dx, at.dy) || 1, dx = at.dx / f, dy = at.dy / f, tip = len * B.capLength * .5, mid = tip - full / 2;
    U.uTipS.value = (at.travelled || 0) + tip; // how far along the path the tip is, for the strands
    mesh.position.set(at.x + dx * mid, at.y + dy * mid, at.z); mesh.scale.set(full, qw * 2, 1);
    /* lie along the way it flies, then turn around that line until the face looks at the camera */
    const ax = new THREE.Vector3(dx, dy, 0), to = camera.position.clone().sub(mesh.position);
    const n = to.sub(ax.clone().multiplyScalar(to.dot(ax))).normalize(), s = n.clone().cross(ax);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, s, n));
  }
  /* a soft patch of light on the ground under the shot, in the bolt's colour */
  const G = { uColour: { value: new THREE.Color() }, uStrength: { value: 0 }, uDepth: U.uDepth, uRes: U.uRes, uNear: U.uNear, uFar: U.uFar };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: G, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: VERT, fragmentShader: lib + `uniform vec3 uColour; uniform float uStrength; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar; varying vec2 vUv; varying float vViewZ;
      void main() { vec2 p = (vUv - 0.5) * 2.0; float r = dot(p, p), a = exp(-r * 3.0) * (1.0 - smoothstep(0.6, 1.0, r));
        float front = depthFade(uDepth, gl_FragCoord.xy / uRes, vViewZ, uNear, uFar, 4.0); gl_FragColor = vec4(uColour * a * uStrength * front, 0.0); }` })); // alpha 0 and One/One blending: only adds light (AdditiveBlending multiplied it by that alpha 0, so it added nothing)
  glow.frustumCulled = false;
  /* B: the sliders, at: where the head is, strength: 0 to 1 */
  function ground(B, at, strength) {
    const f = Math.hypot(at.dx, at.dy) || 1, dx = at.dx / f, dy = at.dy / f, l = B.groundLength, back = l * .3;
    glow.position.set(at.x - dx * back, at.y - dy * back, 15); glow.scale.set(l, B.groundWidth, 1); glow.rotation.set(0, 0, Math.atan2(dy, dx));
    G.uColour.value.set(B.lightColour); G.uStrength.value = B.groundGlow * strength;
  }
  /* the world's depth picture and the camera, for the soft meeting with the ground and walls */
  function world(depth, w, h, camera) { U.uDepth.value = depth; U.uRes.value.set(w, h); U.uNear.value = camera.near; U.uFar.value = camera.far; }
  return { mesh, place, glow, ground, world, reload };
}
