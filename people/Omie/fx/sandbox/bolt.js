/* The bolt: ONE quad along the way the shot flies, turned around its own length to face the camera. Its look is all in the shader.
   x runs from 0 at the end of the tail to 1 at the tip, y across. Sizes in game units */
import * as THREE from 'three';

export const BOLT = { // the sliders, with their starting values
  length: 330, headWidth: 44, tailWidth: 28, capLength: .22, taper: .7, softness: .6,
  swirlSize: 70, swirlSpeed: 1.6, swirlStrength: .35, coreSize: .4, coreBrightness: 1.0, brightness: 1.8,
  edgeColour: '#0b4f74', midColour: '#1fb6c8', brightColour: '#9ff3ff', coreColour: '#ffffff',
  morph: .4, morphSize: 220, morphSpeed: 2, bend: .2, blurInside: 4, strandBreakup: .5, headGlow: 0, strands: 3, strandWave: 220, strandTwist: 4, strandSpread: .55, strandThickness: .2, strandWobble: .5, strandBrightness: 1, bodyAmount: .5, swirlPicture: 'Noise4', streakPicture: 'Aura', banding: false, bands: 4, erosion: .2, deathFrom: .55, height: 70, meetSoftness: 40,
  lightColour: '#3fc8ff', light: 12, lightReach: 900, groundGlow: .6, groundLength: 520, groundWidth: 220, hitLight: 30, hitFlash: 2, shake: .25,
};

const VERT = 'varying vec2 vUv; varying float vViewZ; void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vViewZ = v.z; gl_Position = projectionMatrix * v; }';
const FRAG = `
uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar, uMeet;
varying float vViewZ;
uniform float uHeadGlow;
uniform float uBreak, uMorph, uMorphSize, uMorphSpeed, uBend;
uniform float uStrands, uWave, uTwist, uAmp, uThick, uWobble, uStrandBright, uBodyAmt;
uniform float uTime, uLen, uHeadW, uTailW, uCapLen, uTaper, uSoft, uSwirlSize, uSwirlSpeed, uSwirlStrength, uCoreSize, uCoreBright, uBright, uBands, uErode, uDeath, uQuadW, uPad;
uniform vec3 uC0, uC1, uC2, uC3; uniform vec4 uStops; uniform sampler2D uNoiseA, uNoiseB, uStreak;
varying vec2 vUv;
float smax(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0); return mix(b, a, h) + k * h * (1.0 - h); }
float halfWidth(float x) {
  if (x <= 0.0 || x >= 1.0) return 0.0;
  float j = 1.0 - uCapLen;                                   // where the cap meets the tail
  float cap = x >= j ? uHeadW * sqrt((1.0 - x) / uCapLen) : uHeadW * (1.0 - smoothstep(0.0, uCapLen * 0.5, j - x));
  float tail = uTailW * pow(clamp(x / j, 0.0, 1.0), uTaper);
  return smax(cap, tail, uHeadW * 0.25);
}
void main() {
  float x = (vUv.x - uPad) / (1.0 - 2.0 * uPad), y = (vUv.y * 2.0 - 1.0) * uQuadW;
  /* morphing: the outline bulges and pinches and the middle line bends, slowly changing as it flies. Soft noise, looked up in two places that drift apart */
  vec2 mq = vec2(x * uLen / uMorphSize, 0.0);
  float m1 = texture2D(uNoiseB, mq + vec2(uTime * uMorphSpeed * 0.31, uTime * uMorphSpeed * 0.17)).r - 0.5;
  float m2 = texture2D(uNoiseB, mq * 0.8 + vec2(0.5 - uTime * uMorphSpeed * 0.23, 0.3 + uTime * uMorphSpeed * 0.29)).r - 0.5;
  float keepTip = 1.0 - smoothstep(0.75, 1.0, x); // the tip stays where the hitbox is
  y -= m2 * uBend * uHeadW * 2.0 * keepTip;
  float w = halfWidth(x) * max(0.15, 1.0 + m1 * uMorph * 2.5 * mix(0.4, 1.0, keepTip)), d = abs(y) / max(w, 0.001);
  float mask = shapeMask(d, uSoft) * step(0.0001, w);
  mask *= 1.0 - smoothstep(1.0 - uCapLen * uSoft * 0.7, 1.0, x); // the tip softens the same way as the sides, never a hard front
  vec2 p = vec2(x * uLen, y) / uSwirlSize;
  float n1 = flowNoise(uNoiseA, uNoiseB, p, uTime, uSwirlSpeed, uSwirlStrength * 4.0);
  float n2 = texture2D(uStreak, vec2(p.y * 0.5, p.x * 0.25 + uTime * uSwirlSpeed * 0.8) + (n1 - 0.5) * uSwirlStrength).r;
  float body = (0.55 * n1 + 0.65 * n2) * (1.0 - d * d);
  float core = exp(-pow(d / max(uCoreSize, 0.01), 2.0)) * smoothstep(0.15, 0.95, x) * uCoreBright;
  /* twisting strands: like a rope seen from the side, each one a wave that turns as it flies, dimmer when it is behind */
  float strands = 0.0, first = 0.0;
  for (int i = 0; i < 5; i++) { if (float(i) >= uStrands) break;
    float ph = 6.2832 * (x * uLen / uWave + uTwist * uTime) + float(i) * 6.2832 / uStrands;
    float along = (x * uLen + uWave * uTwist * uTime) / uWave; // moves with the twist, so everything on a strand travels with it
    float wob = texture2D(uNoiseB, vec2(along * 0.35, 0.13 + float(i) * 0.29)).r - 0.5;
    float amp = uAmp * (0.7 + 0.6 * texture2D(uNoiseB, vec2(along * 0.2, 0.61 + float(i) * 0.17)).r);
    float yc = w * (amp * sin(ph) + wob * uWobble);
    if (i == 0) first = yc;
    float n = texture2D(uNoiseA, vec2(along * 0.8, 0.37 + float(i) * 0.23)).r; // breaks the strand up: thicker, thinner, gone
    float s = exp(-pow((y - yc) / max(w * uThick * (0.5 + n), 0.5), 2.0)) * mix(1.0, smoothstep(0.25, 0.75, n), uBreak);
    strands += s * (0.45 + 0.55 * (0.5 + 0.5 * cos(ph))); }
  /* the head: a soft bright oval inside the cap, in front of the strands */
  float hx = (x - (1.0 - uCapLen * 0.55)) * uLen / max(uCapLen * uLen * 0.6, 1.0), hy = y / max(uHeadW * 0.75, 1.0);
  float head = exp(-(hx * hx + hy * hy) * 1.6) * uHeadGlow;
  float b = mask * (body * uBodyAmt + strands * uStrandBright * (1.0 - smoothstep(0.6, 1.0, head / max(uHeadGlow, 0.001))) + core) + head * shapeMask(d, uSoft);
  float e = uErode * pow(1.0 - x, 2.0) + uDeath * 1.2;
  /* the holes ride the spiral: the pattern travels with the twist and bends with the first strand */
  vec2 ep = vec2((x * uLen + uWave * uTwist * uTime) / uSwirlSize, (y - first) / uSwirlSize) * 0.7 + (n1 - 0.5) * uSwirlStrength;
  b *= erode(texture2D(uNoiseA, ep).r, e, 0.08);
  vec3 c = colourRamp(clamp(b, 0.0, 1.0), uC0, uC1, uC2, uC3, uStops, uBands);
  float fade = depthFade(uDepth, gl_FragCoord.xy / uRes, vViewZ, uNear, uFar, uMeet);
  gl_FragColor = vec4(c * b * uBright * fade, mask * fade); // alpha: the outline, so blur can stay inside it
}`;

export const PICTURES = ['Noise1', 'Noise2', 'Noise3', 'Noise4', 'Aura', 'Aura_2'];
export async function makeBolt() {
  const lib = await (await fetch('/fx-sandbox/toolkit.glsl', { cache: 'no-store' })).text(), load = new THREE.TextureLoader();
  const got = {}, tex = n => got[n] || (got[n] = (t => (t.wrapS = t.wrapT = THREE.RepeatWrapping, t))(load.load('/fx-sandbox/q/tex/' + n + '.png')));
  const U = { uMorph: { value: 0 }, uMorphSize: { value: 200 }, uMorphSpeed: { value: 1 }, uBend: { value: 0 }, uBreak: { value: 0 }, uHeadGlow: { value: 0 }, uStrands: { value: 3 }, uWave: { value: 200 }, uTwist: { value: 3 }, uAmp: { value: .6 }, uThick: { value: .18 }, uWobble: { value: .5 }, uStrandBright: { value: 1 }, uBodyAmt: { value: 1 }, uTime: { value: 0 }, uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 10 }, uFar: { value: 60000 }, uMeet: { value: 40 }, uNoiseA: { value: tex('Noise4') }, uNoiseB: { value: tex('Noise2') }, uStreak: { value: tex('Aura') }, uPad: { value: .03 }, uStops: { value: new THREE.Vector4(0, .25, .6, 1) },
    ...Object.fromEntries('uLen uHeadW uTailW uCapLen uTaper uSoft uSwirlSize uSwirlSpeed uSwirlStrength uCoreSize uCoreBright uBright uBands uErode uDeath uQuadW'.split(' ').map(k => [k, { value: 0 }])),
    uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VERT, fragmentShader: lib + FRAG });
  mat.blending = THREE.CustomBlending; mat.blendSrc = mat.blendDst = THREE.OneFactor; mat.blendSrcAlpha = mat.blendDstAlpha = THREE.OneFactor;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.frustumCulled = false;
  /* at: { x, y, z, dx, dy } the hit spot and the way it flies. age: seconds since it left, death: 0 to 1 while it tears apart */
  function place(B, at, age, death, camera, t) {
    const grow = Math.min(1, age / .05), len = B.length * (.35 + .65 * grow), qw = Math.max(B.headWidth, B.tailWidth) * 1.35, pad = U.uPad.value, full = len / (1 - 2 * pad);
    const set = { uLen: len, uHeadW: B.headWidth, uTailW: B.tailWidth, uCapLen: B.capLength, uTaper: B.taper, uSoft: B.softness, uSwirlSize: B.swirlSize, uSwirlSpeed: B.swirlSpeed, uSwirlStrength: B.swirlStrength,
      uCoreSize: B.coreSize, uCoreBright: B.coreBrightness, uBright: B.brightness, uBands: B.banding ? B.bands : 0, uMorph: B.morph, uMorphSize: B.morphSize, uMorphSpeed: B.morphSpeed, uBend: B.bend, uBreak: B.strandBreakup, uHeadGlow: B.headGlow, uStrands: B.strands, uWave: B.strandWave, uTwist: B.strandTwist, uAmp: B.strandSpread, uThick: B.strandThickness, uWobble: B.strandWobble, uStrandBright: B.strandBrightness, uBodyAmt: B.bodyAmount, uErode: B.erosion, uDeath: death, uQuadW: qw, uTime: t, uMeet: B.meetSoftness };
    for (const k in set) U[k].value = set[k]; U.uNoiseA.value = tex(B.swirlPicture); U.uStreak.value = tex(B.streakPicture);
    U.uC0.value.set(B.edgeColour); U.uC1.value.set(B.midColour); U.uC2.value.set(B.brightColour); U.uC3.value.set(B.coreColour);
    /* the hit spot sits in the middle of the cap, so the tip is a little ahead of it */
    const f = Math.hypot(at.dx, at.dy) || 1, dx = at.dx / f, dy = at.dy / f, tip = len * B.capLength * .5, mid = tip - full / 2;
    mesh.position.set(at.x + dx * mid, at.y + dy * mid, at.z); mesh.scale.set(full, qw * 2, 1);
    /* lie along the way it flies, then turn around that line until the face looks at the camera */
    const ax = new THREE.Vector3(dx, dy, 0), to = camera.position.clone().sub(mesh.position);
    const n = to.sub(ax.clone().multiplyScalar(to.dot(ax))).normalize(), s = n.clone().cross(ax);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, s, n));
  }
  /* a soft patch of light on the ground under the shot, in the bolt's colour */
  const G = { uColour: { value: new THREE.Color() }, uStrength: { value: 0 }, uDepth: U.uDepth, uRes: U.uRes, uNear: U.uNear, uFar: U.uFar };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: G, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: VERT, fragmentShader: lib + `uniform vec3 uColour; uniform float uStrength; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar; varying vec2 vUv; varying float vViewZ;
      void main() { vec2 p = (vUv - 0.5) * 2.0; float r = dot(p, p), a = exp(-r * 3.0) * (1.0 - smoothstep(0.6, 1.0, r));
        float front = depthFade(uDepth, gl_FragCoord.xy / uRes, vViewZ, uNear, uFar, 4.0); gl_FragColor = vec4(uColour * a * uStrength * front, 1.0); }` }));
  glow.frustumCulled = false;
  /* B: the sliders, at: where the head is, strength: 0 to 1 */
  function ground(B, at, strength) {
    const f = Math.hypot(at.dx, at.dy) || 1, dx = at.dx / f, dy = at.dy / f, l = B.groundLength, back = l * .3;
    glow.position.set(at.x - dx * back, at.y - dy * back, 3); glow.scale.set(l, B.groundWidth, 1); glow.rotation.set(0, 0, Math.atan2(dy, dx));
    G.uColour.value.set(B.lightColour); G.uStrength.value = B.groundGlow * strength;
  }
  /* the world's depth picture and the camera, for the soft meeting with the ground and walls */
  function world(depth, w, h, camera) { U.uDepth.value = depth; U.uRes.value.set(w, h); U.uNear.value = camera.near; U.uFar.value = camera.far; }
  return { mesh, place, glow, ground, world };
}
