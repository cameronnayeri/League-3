'use strict';
/* Fire made in code, for any champion. On the street it is one low fire, like burning oil: the shader looks through a thin layer of flames from the top down to the ground, so they have a real height, lean, join and tear, and it lies under everyone, so it hides nobody. What burns on a body or flies is made of cards.
   Ask again every picture for as long as it should burn. x, y the spot, z how high.
     fireCircle({ x, y, r, t, left, seed, look })   a burning circle. t: seconds since it began, left: seconds until it is over
     fireSpot({ x, y, r, t, left, seed, look })     the same, for many spots that run together, like a trail
     fireCircle({ ..., sweep: { from, time, lag } })   a fire that goes round: it starts at the angle from, takes time seconds, and is lag seconds later at the edge
     fireBurst(x, y, z, size, k, look)              flames thrown out from a point. k: 0 to 1
     fireTail(x, y, z, dx, dy, long, wide, look)    fire streaming out behind something that flies along dx, dy
     fireOn(key, x, y, z, size, how, look)          somebody on fire. how: 0 a little, 1 the whole body. key: any number, so two bodies do not burn alike
     flame(x, y, z, high, wide, { seed, power, lean, turn, look })   one flame by itself
     flaming()                                      world.js, once a picture, after all of those
   look: other colors, { hot, mid, deep, burnt } as #rrggbb. Hand over the same one every time.
   All the cards together are one draw call and so is the street, however much burns. The edge on the street is exactly the size that is asked for.
   Drawing only, on the game's clock */
(window.Effects ||= {}).flames = env => {
  const { R, PITCH, clamp, fx, set, hex } = env;
  const THREE = R.three;
  const TAU = Math.PI * 2;
  fx('Fire', [
    ['fire.high', 'Flames: height', 1, .2, 3, .05, ' x'],
    ['fire.wide', 'Flames: width', 1, .3, 3, .05, ' x'],
    ['fire.many', 'Street: how much of it burns', 1, 0, 2, .05, ' x'],
    ['fire.speed', 'How fast it burns', 1, 0, 3, .05, ' x'],
    ['fire.wisp', 'On somebody: bright threads', 3, 0, 10, .25, ' x'],
    ['fire.body', 'Flames: how solid', .8, 0, 1, .02, ''],
    ['fire.bright', 'Flames: brightness', 1, 0, 2, .05, ' x'],
    ['fire.edge', 'Street: white edge', 7, 0, 25, .5, ' units'],
    ['fire.dark', 'Street: burnt black', .8, 0, 1, .02, ''],
    ['fire.light', 'Light on everything near it', .9, 0, 3, .05, ' x'],
    ['fire.hot', 'Edge color', '#fff4cf', 0, 0, 0, 'color'],
    ['fire.mid', 'Flame color', '#ffae1c', 0, 0, 0, 'color'],
    ['fire.deep', 'Outer flame color', '#ff4a0a', 0, 0, 0, 'color'],
    ['fire.burnt', 'Burnt color', '#120604', 0, 0, 0, 'color']
  ]);
  const S = set('fire');
  const rnd = (i, s) => {
    const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5;
    return h - Math.floor(h);
  };
  const num = h => parseInt(h.slice(1), 16);
  const dye = (look, k) => num((look && look[k]) || S[k]);

  /* ---------- the flames: cards, all in one draw call ---------- */
  const VERT = `
attribute vec4 iAt; attribute vec4 iSize; attribute vec4 iMore; attribute vec4 iTint;
varying vec2 vP; flat varying vec4 vSize; flat varying vec4 vMore; flat varying vec3 vHot, vMid, vDeep, vBurnt;
const float UP = ${Math.sin(PITCH).toFixed(5)}, HIGH = ${Math.cos(PITCH).toFixed(5)};
vec3 rgb(float c) { return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
void main() {
  vSize = iSize; vMore = iMore; vHot = rgb(iTint.x); vMid = rgb(iTint.y); vDeep = rgb(iTint.z); vBurnt = rgb(iTint.w);
  vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], 0.0)), back = vec3(-right.y, right.x, 0.0), at = iAt.xyz;
  float H = iSize.x, W = iSize.y, pad = 16.0 + W * 0.25;
  if (iMore.x < 0.5) { /* it stands on the street: x to the right, y up the screen */
    float lean = abs(iMore.y) * H * 0.6;
    vP = vec2(position.x * 2.0 * (W * 1.5 + pad + lean), position.y < 0.25 ? -pad : position.y < 0.75 ? 0.0 : H * 1.3 + pad);
    at += right * vP.x + back * min(vP.y / UP, 0.0) + vec3(0.0, 0.0, max(vP.y, 0.0) / HIGH);
  } else { /* it faces the camera, turned any way */
    bool round1 = iMore.x > 1.5;
    vP = round1 ? vec2(position.x * 2.0, position.y * 2.0 - 1.0) * (H + pad) : vec2(position.x * 2.0 * (W * 1.5 + pad), mix(-pad - W, H * 1.3 + pad, position.y));
    float c = cos(iAt.w), s = sin(iAt.w); vec2 q = vec2(vP.x * s + vP.y * c, vP.y * s - vP.x * c); /* y of the card runs along the angle */
    at += right * q.x + (back * UP + vec3(0.0, 0.0, HIGH)) * q.y;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;
  /* iAt: spot, angle. iSize: height, half the width, seed, how strong. iMore: 0 stands, 1 faces the camera, 2 a round flash; which way it leans; how far gone; how much of the burnt color inside */
  const FRAG = `precision highp float; precision highp int;
uniform float uIds, uTime, uWisp, uBody, uBright;
varying vec2 vP; flat varying vec4 vSize; flat varying vec4 vMore; flat varying vec3 vHot, vMid, vDeep, vBurnt;
GLSL_NOISE
float rnd(float a, float b) { return hash(ivec2(int(a), int(b)), vSize.z); }
void main() {
  if (uIds > 0.5) discard;
  float H = vSize.x, W = vSize.y, sd = vSize.z, power = vSize.w * uBright, T = uTime + sd * 7.0; vec2 p = vP;
  if (vMore.x > 1.5) { /* the flash: a hot middle with uneven points */
    float a = atan(p.y, p.x), l = length(p), k = vMore.z, turn = a / 6.28318 + 0.5, m = turn * 11.0, i = floor(m), f = abs(fract(m) * 2.0 - 1.0);
    float R0 = H * (0.4 + 0.45 * f * f * (0.35 + 0.65 * rnd(mod(i, 11.0), 7.0)) + 0.3 * (noise(p / (H * 0.16) - T * 2.0, sd) - 0.5)) * (1.0 - 0.25 * k), d = l - R0, in1 = clamp(-d / R0, 0.0, 1.0), fade = 1.0 - k * k;
    vec3 c = mix(vDeep, mix(vMid, vHot, smoothstep(0.12, 0.45, in1)), smoothstep(0.0, 0.2, in1)) * smoothstep(0.0, 0.3, in1) + vDeep * exp(-max(d, 0.0) / (H * 0.09)) * 0.35 * (1.0 - smoothstep(H * 0.8, H, l));
    gl_FragColor = vec4(c * fade * power, smoothstep(0.0, 0.3, in1) * fade * min(power, 1.0)); return;
  }
  /* gas, not a shape: noise that streams upward, pulled thin and torn apart the higher it gets */
  float g = p.y / H, up = max(g, 0.0), tall = H / W; p.x -= vMore.y * max(p.y, 0.0) * (0.4 + 0.6 * g);
  float x = p.x / W; x += (noise(vec2(x * 0.7, g * tall * 0.55 - T * 1.5), sd) - 0.5) * 1.9 * up + (noise(vec2(x * 1.9, g * tall * 1.3 - T * 2.7), sd + 3.0) - 0.5) * 0.8 * smoothstep(0.0, 0.5, g);
  float reach = 0.72 + 0.5 * noise(vec2(x * 1.1 + 7.0, T * 1.6), sd + 5.0), q = g / reach, wide = 1.05 * pow(clamp(1.0 - q, 0.0, 1.0), 0.55) * smoothstep(-0.12, 0.1, g) + 0.1;
  float a1 = noise(vec2(x * 2.1, g * tall * 0.8 - T * 2.9), sd + 11.0), a2 = noise(vec2(x * 4.8 + a1, g * tall * 1.5 - T * 4.4), sd + 17.0), n = a1 * 0.56 + a2 * 0.44;
  float core = 1.0 - abs(x) / wide, m = core * 0.95 + (n - 0.5) * (1.25 + 1.8 * up) - 0.38 * q - 1.6 * smoothstep(0.75, 1.0, q), heat = smoothstep(0.02, 0.95, m);
  /* thin bright threads inside it, and loose shreds above it */
  float thread = pow(1.0 - abs(2.0 * n - 1.0), 5.0) * smoothstep(-0.12, 0.35, m) * uWisp * 0.18;
  heat = clamp(heat + thread * (1.0 - 0.4 * up), 0.0, 1.25);
  float cool = heat * (0.95 - 0.5 * smoothstep(0.1, 1.0, g)) * (0.72 + 0.5 * n);
  vec3 light = mix(vDeep * vec3(0.75, 0.55, 0.5), vDeep, smoothstep(0.02, 0.3, cool)); light = mix(light, vMid, smoothstep(0.22, 0.7, cool)); light = mix(light, vHot, smoothstep(0.66, 1.05, cool));
  float body = smoothstep(0.0, 0.42, heat), glow = exp(-max(-m, 0.0) * 5.5) * (1.0 - body) * smoothstep(1.25, 0.5, g) * smoothstep(1.7, 0.7, abs(x));
  light = light * body * (0.7 + 0.4 * cool) + vDeep * glow * 0.2;
  float alpha = body * uBody * mix(0.5, 1.0, vMore.w) + glow * 0.05;
  /* a breath of dark smoke where it ends */
  float smoke = smoothstep(0.5, 0.8, noise(vec2(x * 1.3, g * tall * 0.6 - T * 1.7), sd + 23.0)) * smoothstep(0.55, 0.9, g) * smoothstep(1.3, 1.0, g) * smoothstep(1.2, 0.3, abs(x)) * (1.0 - body) * 0.22 * vMore.w; light += vBurnt * smoke; alpha += smoke;
  /* some of them let a spark go */
  if (rnd(3.0, 1.0) < 0.4) { float clock = T * 0.9, life = floor(clock), k = clock - life, r1 = rnd(life, 8.0); vec2 at1 = vec2((r1 - 0.5) * W + sin(k * 7.0 + r1 * 9.0) * W * 0.35, H * (0.3 + 0.95 * k)); float dot1 = smoothstep(1.9, 0.5, length((vP - at1) * vec2(1.0, 0.7))) * smoothstep(0.0, 0.15, k) * (1.0 - k); light += mix(vMid, vHot, 0.5) * dot1; alpha = max(alpha, dot1 * 0.7); }
  vec2 rim = smoothstep(vec2(0.0), vec2(14.0, 14.0), vec2(W * 1.5 + 16.0 + W * 0.25 + abs(vMore.y) * H * 0.6 - abs(vP.x), H * 1.3 + 16.0 + W * 0.25 - vP.y)); light *= rim.x * rim.y; alpha *= rim.x * rim.y;
  power *= smoothstep(-W * 0.35 - 6.0, W * 0.5, p.y) * (1.0 - smoothstep(0.75, 1.0, vMore.z)); /* no hard end on the street */
  gl_FragColor = vec4(light * power, alpha * min(power, 1.0));
}`;
  const MOST = 700;
  const PER = 16;
  const uniforms = { uIds: { value: 0 }, uTime: { value: 0 }, uWisp: { value: 3 }, uBody: { value: .5 }, uBright: { value: 1 } };
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, .5, 0, .5, .5, 0, -.5, 1, 0, .5, 1, 0], 3));
  geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * PER), PER).setUsage(THREE.DynamicDrawUsage);
  ['iAt', 'iSize', 'iMore', 'iTint'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  geo.instanceCount = 0;
  let mesh = null;
  let cold = 3;
  import('../glsl.js')
    .then(async ({ GLSL }) => {
      const mat = new THREE.ShaderMaterial({
        name: 'flames', vertexShader: VERT, fragmentShader: FRAG.replace('GLSL_NOISE', () => GLSL.NOISE), uniforms,
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
      });
      const q = new THREE.Mesh(geo, mat);
      q.frustumCulled = false;
      q.renderOrder = 5.2; // over the marks on the street
      q.onBeforeRender = r => {
        uniforms.uIds.value = r.getRenderTarget() ? 1 : 0; // left out of the picture that gives everyone a number for the ink line
        mat.uniformsNeedUpdate = true;
      };
      const warm = new THREE.Scene();
      warm.add(q);
      await R.renderer.compileAsync(warm, new THREE.PerspectiveCamera(), R.scene).catch(() => 0);
      q.visible = false;
      R.scene.add(q);
      mesh = q;
    })
    .catch(e => console.error('Could not make the flames', e));

  let cards = [];
  const card = (x, y, z, angle, H, W, seed, power, kind, lean, gone, fill, look) => {
    if (H > 2 && power > .01 && cards.length < MOST) cards.push([x, y, z, angle, H, W, seed, power, kind, lean, gone, fill, dye(look, 'hot'), dye(look, 'mid'), dye(look, 'deep'), dye(look, 'burnt')]);
  };
  const flame = (x, y, z, high, wide, { seed = 1, power = 1, lean = 0, turn = null, gone = 0, fill = 1, look } = {}) =>
    card(x, y, z, turn ?? 0, high * S.high, wide * S.wide, seed, power, turn == null ? 0 : 1, lean, gone, fill, look);

  /* ---------- the street: circles that run together, one surface (ground.js) ---------- */
  const SPOTS = 512;
  const data = new Float32Array(SPOTS * 8);
  const tex = new THREE.DataTexture(data, SPOTS, 2, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  const own = { fireAt: { value: tex }, fEdge: { value: 7 }, fHigh: { value: 1 }, fMany: { value: 1 }, fBody: { value: 1 }, fSize: { value: 1 }, fBright: { value: 1 }, fDark: { value: .8 }, fSpeed: { value: 1 } };
  const HEAD = `uniform sampler2D fireAt; uniform float fEdge, fHigh, fMany, fBody, fSize, fBright, fDark, fSpeed;
vec3 rgb(float c) { return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
vec3 lin(vec3 s) { return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }
/* how far a spot is outside the fire (under 0: inside), how much is left of it there, and for how long it has burnt */
vec3 fireHere(vec2 at) { float d = 1e4, lit = -9.0, fade = 0.0, sum = 0.0001; int from = int(p_from + 0.5), many = int(p_many + 0.5);
  for (int i = 0; i < many; i++) { vec4 c = texelFetch(fireAt, ivec2(from + i, 0), 0); vec2 q = at - c.xy; float l = length(q), o = l - c.z; if (o > 90.0) continue;
    vec4 e = texelFetch(fireAt, ivec2(from + i, 1), 0); float share = min(1.0, l / c.z), age = e.y > 0.0 ? c.w - fract((atan(q.y, q.x) - e.x) / 6.28318) * e.y - share * e.w : c.w - share * e.w;
    o = max(o, -age * 600.0); if (o > 90.0) continue; d = min(d, o); if (age < 0.0) continue; float w = exp(-max(o, -40.0) / 12.0); sum += w; fade += e.z * w; lit = max(lit, age); }
  return vec3(d, fade / sum, lit); }`;
  const LOOK = `vec3 eye = cameraPosition - vWorld; vec2 ray = eye.xy / max(eye.z, 1.0); float tall = 78.0 * fHigh;
vec3 f0 = fireHere(at), f1 = fireHere(at + ray * tall); if (min(f0.x, f1.x) > 40.0) { s.alpha = 0.0; return; }
float t = time * fSpeed, d = f0.x, in1 = coverage(d, 1.5), deepIn = max(-d, 0.0), fade = f0.x < 0.0 ? f0.y : max(f0.y, f1.y);
vec3 hot = rgb(p_hot), mid = rgb(p_mid), deep = rgb(p_deep), burnt = rgb(p_burnt), c = vec3(0.0); float body = 0.0;
/* the fire has a real height: look through it from the top down to the street. Sheets of flame stand on winding lines, joined to each other, and get thin and torn as they rise */
vec2 half1 = (at + ray * tall * 0.35) / fSize; float blow = noise(half1 / 63.0 + vec2(t * 0.3, -t * 0.6), 3.0) - 0.5, patchy = noise(half1 / 96.0 + vec2(t * 0.12, -t * 0.2), 23.0) - 0.5, d0 = clamp(d, -45.0, 45.0), d1 = clamp(f1.x, -45.0, 45.0);
for (int i = 0; i < 13; i++) { float k = 1.0 - (float(i) + 0.5) / 13.0, o = mix(d0, d1, k), inside = smoothstep(7.0, -8.0, o); if (inside <= 0.0 || body > 0.97) continue; vec2 p = (at + ray * k * tall) / fSize;
  float curl = noise(vec2(p.x / 21.0 + p.y / 60.0, p.y / 34.0 + k * 1.5 - t * 2.6), 5.0) - 0.5;
  vec2 q = p + vec2(blow * 52.0 + curl * 30.0, 0.0) * (0.25 + k); q = mat2(0.94, 0.34, -0.34, 0.94) * q;
  float edge1 = exp(-max(-o, 0.0) / 30.0), need = mix(0.36, 0.8, pow(k, 0.62)), n = noise(q / vec2(34.0, 42.0) + vec2(0.0, -t * 0.35), 11.0) * 0.46 + noise(q / vec2(14.0, 33.0) + vec2(0.0, k * 1.1 - t * 2.0), 17.0) * 0.36 + patchy * 0.42 + edge1 * 0.12 + (fMany - 1.0) * 0.25;
  if (n + 0.18 < need) continue; float e = noise(q / vec2(6.5, 21.0) + vec2(n * 1.6, k * 1.6 - t * 3.8), 19.0); n += e * 0.18;
  float m = n - need, heat = smoothstep(0.0, 0.26, m) * inside;
  float warm = heat * (0.55 + 0.55 * e) * (1.1 - 0.6 * k) + 0.1 * edge1; vec3 light = mix(deep * vec3(0.7, 0.5, 0.5), deep, smoothstep(0.0, 0.25, warm)); light = mix(light, mid, smoothstep(0.26, 0.7, warm)); light = mix(light, hot, smoothstep(0.78, 1.25, warm) * 0.9);
  float thick = heat * fBody * 0.42; c += light * thick * (1.0 - body) * (0.72 + 0.42 * warm); body += thick * (1.0 - body); }
c *= 1.15 * fBright;
/* what glows on the street under it */
float ember = noise(at / 31.0 + vec2(0.0, -t * 0.4), 33.0); c += deep * (0.05 + 0.22 * ember * ember) * in1 * (1.0 - body);
/* the edge: hot right where it stops hurting, falling off softly into the circle and a little outward */
float turn = noise(at / 15.0 + vec2(0.0, -t * 2.6), 41.0), wide = fEdge * (0.35 + 0.9 * turn), white = (1.0 - smoothstep(wide * 0.2, wide * 1.5 + 1.0, deepIn)) * in1 * (0.55 + 0.45 * turn), away = max(max(deepIn - wide, d), 0.0);
c += (hot * white + (mid * exp(-away / mix(4.0, 9.0, in1)) * mix(0.25, 0.5, in1) + deep * exp(-away / mix(14.0, 26.0, in1)) * mix(0.3, 0.4, in1)) * (1.0 - white)) * (1.0 - body * 0.7);
/* where it has only just caught */
float fresh = exp(-max(f0.z, 0.0) / 0.07); c += (hot * fresh * 0.6 + mid * exp(-max(f0.z, 0.0) / 0.2) * 0.4) * in1;
s.base = lin(burnt); s.glow = lin(min(c, vec3(1.3))) * fade; s.alpha = max(in1 * fDark, body) * fade;`;
  let floor = null;
  const street = () =>
    floor ||
    (floor = window.Ground
      ? Ground.of(R).surface({ name: 'fire', order: 5.1, z: 11.4, pad: 90, params: { from: 0, many: 0, hot: 0, mid: 0, deep: 0, burnt: 0 }, uniforms: own, head: HEAD, surface: LOOK })
      : null);

  let spots = [];
  const fadeOf = q => clamp((q.left ?? 9) * 3, 0, 1); // it only fades, its shape stays
  const lay = q => {
    if (spots.length < SPOTS && q.r > 1) spots.push(q);
  };

  function fireCircle(q) {
    lay(q);
    lamp(q);
  }
  function fireSpot(q) {
    lay(q);
    if (((q.seed || 0) | 0) % 4 === 0) lamp(q, .6);
  }
  function lamp(q, much = 1) {
    if (S.light > 0) env.light({ x: q.x, y: q.y, z: 50, r: q.r * 1.7 + 90, color: (q.look && q.look.deep) || S.deep, power: S.light * much * fadeOf(q) * Math.min(1, q.t * 8) * (.9 + .1 * Math.sin(env.NOW * 19 + q.x)) });
  }

  function fireBurst(x, y, z, size, k, look) {
    if (k < 0 || k >= 1 || !(size > 0)) return;
    const out = 1 - (1 - k) ** 3;
    for (let i = 0; i < 11; i++) {
      const a = ((i + rnd(i, 3) * .7) / 11) * TAU;
      const from = size * .34 * out;
      const long = size * (.42 + .3 * rnd(i, 4)) * (1 + .35 * Math.sin(a)) * Math.min(1, k * 9) * (1 - .55 * k);
      flame(x + Math.cos(a) * from, y, z + 1 + Math.sin(a) * from, long, size * .14 * (1 - .5 * k), { seed: i * 7 + 1, turn: a, gone: k, look, power: 1.1 });
    }
    if (k < .5) card(x, y, z + 2, 0, size * (.35 + .4 * out), 1, 3, 1, 2, 0, k * 2, 1, look);
    if (S.light > 0) env.light({ x, y, z, r: size * 2, color: (look && look.mid) || S.mid, power: 2.2 * S.light * (1 - k) });
  }
  function fireTail(x, y, z, dx, dy, long, wide, look) {
    const a = Math.atan2(-dy * Math.sin(PITCH), -dx);
    flame(x, y, z, long, wide, { turn: a, seed: 11, look });
    flame(x, y, z + 1, long * .5, wide * .62, { turn: a, seed: 23, look, fill: .2 });
    if (S.light > 0) env.light({ x, y, z, r: 200, color: (look && look.mid) || S.mid, power: .8 * S.light });
  }
  function fireOn(key, x, y, z, size, how, look) {
    const s = ((key * 13) % 40) + 1;
    if (how < .5) {
      flame(x - 20 * size, y + 16, z + 20, 84 * size, 25 * size, { seed: s, look });
      flame(x + 22 * size, y + 14, z + 20, 68 * size, 22 * size, { seed: s + 3, look });
      flame(x + 4 * size, y - 24, z + 4, 40 * size, 16 * size, { seed: s + 5, look, power: .8, fill: .3 });
      return;
    }
    /* big ones behind, so whoever burns is never hidden, and low ones at the feet */
    for (const [dx, h, w, l] of [[0, 150, 50, 0], [-32, 108, 35, -.14], [34, 116, 36, .16]]) flame(x + dx * size, y + 22 - Math.abs(dx) * .2, z + 4, h * size, w * size, { seed: s + 7 + ((dx + 40) | 0), lean: l, look, power: 1.1 });
    for (const [dx, h] of [[-30, 58], [0, 38], [28, 62]]) flame(x + dx * size, y - 26, z + 4, h * size, 19 * size, { seed: s + 9 + ((dx + 40) | 0), look, power: .9, fill: .3 });
    if (S.light > 0) env.light({ x, y, z: z + 60, r: 230, color: (look && look.deep) || S.deep, power: .8 * S.light });
  }

  let plays = [];
  function flaming() {
    for (const p of plays) p();
    plays = plays.filter(p => !p.done);
    if (street() && spots.length) {
      /* circles that touch are one fire, so there is no edge between them */
      const n = spots.length;
      const top = spots.map((_, i) => i);
      const find = i => {
        while (top[i] !== i) i = top[i] = top[top[i]];
        return i;
      };
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
          const a = spots[i];
          const b = spots[j];
          if (a.look === b.look && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2) top[find(i)] = find(j);
        }
      }
      const pools = new Map();
      for (let i = 0; i < n; i++) pools.set(find(i), [...(pools.get(find(i)) || []), spots[i]]);
      let at = 0;
      for (const pool of pools.values()) {
        let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
        const from = at;
        for (const q of pool) {
          data.set([q.x, q.y, q.r, q.t], at * 4);
          data.set([q.sweep ? q.sweep.from : 0, q.sweep ? q.sweep.time : 0, fadeOf(q), q.sweep ? q.sweep.lag : .1], (SPOTS + at++) * 4);
          x0 = Math.min(x0, q.x - q.r);
          x1 = Math.max(x1, q.x + q.r);
          y0 = Math.min(y0, q.y - q.r);
          y1 = Math.max(y1, q.y + q.r);
        }
        const { look } = pool[0];
        floor.strip({ x: x0, y: (y0 + y1) / 2, dx: 1, dy: 0, len: x1 - x0, wide: y1 - y0, seed: 5, from, many: pool.length, hot: dye(look, 'hot'), mid: dye(look, 'mid'), deep: dye(look, 'deep'), burnt: dye(look, 'burnt') });
      }
      tex.needsUpdate = true;
      own.fEdge.value = S.edge;
      own.fHigh.value = S.high;
      own.fMany.value = S.many;
      own.fBody.value = S.body;
      own.fSize.value = S.wide;
      own.fBright.value = S.bright;
      own.fDark.value = S.dark;
      own.fSpeed.value = S.speed;
    }
    spots = [];
    if (!mesh) {
      cards = [];
      return;
    }
    if (cold && cold--) card(0, 0, -9000, 0, 50, 20, 1, 1, 0, 0, 0, 1); // drawn once far under the street, or the first fire of a match would stop the game for a moment
    mesh.visible = cards.length > 0;
    geo.instanceCount = cards.length;
    if (cards.length) {
      cards.sort((a, b) => b[1] - a[1]); // the ones behind first
      cards.forEach((c, i) => buf.array.set(c, i * PER));
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, cards.length * PER);
      buf.needsUpdate = true;
      uniforms.uTime.value = (env.NOW % 600) * S.speed;
      uniforms.uWisp.value = S.wisp;
      uniforms.uBody.value = S.body;
      uniforms.uBright.value = S.bright;
    }
    cards = [];
  }
  env.wipe.push(() => {
    plays = [];
    spots = [];
    cards = [];
    if (mesh) mesh.visible = false;
  }); // a new match

  /* in the library (library.js). A show asks for the fire every picture, like a champion's file would */
  const show = (T, f) => {
    const t0 = env.NOW;
    const p = () => {
      const t = env.NOW - t0;
      if (t >= T) p.done = true;
      else f(t);
    };
    plays.push(p);
  };
  env.lib({ name: 'Burning circle', kind: 'Fire', use: 'fireCircle({ x, y, r: 190, t, left, seed: 1 }) every picture. t: seconds since it began, left: seconds until it is over', play: p => show(2.6, t => fireCircle({ x: p.x, y: p.y, r: 170, t, left: 2.6 - t, seed: 1 })) });
  env.lib({ name: 'Fire burst', kind: 'Fire', use: 'fireBurst(x, y, z, size, k) every picture, k from 0 to 1', play: p => show(.4, t => fireBurst(p.x, p.y, p.z, 170, t / .4)) });
  env.lib({ name: 'Somebody on fire', kind: 'Fire', use: 'fireOn(u.id, x, y, z, size, how) every picture. how: 0 a little, 1 the whole body', play: p => show(2, () => fireOn(3, p.foe.x, p.foe.y, 0, 1, 1)) });
  env.lib({ name: 'Fire behind something that flies', kind: 'Fire', use: 'fireTail(x, y, z, dx, dy, long, wide) every picture', play: p => show(.7, t => fireTail(p.x + p.dx * t * 700, p.y + p.dy * t * 700, p.z, p.dx, p.dy, 150, 17)) });
  return { flame, fireCircle, fireSpot, fireBurst, fireTail, fireOn, flaming };
};
