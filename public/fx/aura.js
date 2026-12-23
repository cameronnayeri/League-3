'use strict';
/* Clobber's passive on his body. A small see through flame always wraps him, and how solid it is shows how many combo stacks he has.
   With it a soft glow on his whole body that bumps a tiny bit with each stack. Only a full combo has blurred speed lines racing up, and white hair.
   The flame is two flat cards in one draw call, worked out in the shader: one stands behind him so it never hides him, one has a few low licks in front.
   The glow and the hair are done by gfx.js (shine and dye of an item): world.js takes them from state(u).aura.look.
   auraing(dt, units, pos, sees) runs once a picture, called from world.js.
   Drawing only, on the game's clock. How many stacks there are is u.force */
(window.Effects ||= {}).aura = env => {
  const { R, clamp, fx, set, state, hex, PITCH } = env;
  const THREE = R.three;
  fx('Clobber: combo aura', [
    ['ca.on', 'Aura (0 is off)', 1, 0, 1, 1, ''],
    ['ca.low', 'Fire: how solid with 1 stack', .08, 0, 1, .01, ' x'],
    ['ca.most', 'Fire: how solid when full', .36, 0, 1, .01, ' x'],
    ['ca.high', 'Fire: height', 150, 60, 500, 5, ' units'],
    ['ca.wide', 'Fire: width', 94, 30, 200, 1, ' units'],
    ['ca.speed', 'Fire: how fast it rises', 1, 0, 3, .05, ' x'],
    ['ca.rim', 'Fire: bright edge', 5, 0, 25, .5, ' units'],
    ['ca.body', 'Glow on his body when full', .16, 0, 1, .01, ' x'],
    ['ca.bump', 'Glow bump with each stack', .1, 0, 1, .01, ' x'],
    ['ca.lines', 'Full: how strong the speed lines are', .7, 0, 1, .02, ' x'],
    ['ca.race', 'Full: how fast the lines go up', 520, 0, 2000, 10, ' units a second'],
    ['ca.white', 'Full: white hair (0 is off)', 1, 0, 1, 1, ''],
    ['ca.hot', 'Edge color', '#fffbd6', 0, 0, 0, 'color'],
    ['ca.mid', 'Flame color', '#ffc21f', 0, 0, 0, 'color'],
    ['ca.deep', 'Outer flame color', '#ff5a10', 0, 0, 0, 'color'],
    ['ca.line', 'Speed line color', '#fff6d0', 0, 0, 0, 'color'],
    ['ca.hair', 'Hair color when full', '#ffffff', 0, 0, 0, 'color']
  ]);
  const S = set('ca');

  /* sizes on the card are what the player sees: x to the right, y up the screen, 0, 0 at the feet */
  const VERT = `
attribute vec4 iAt; attribute vec4 iForm; attribute vec4 iMove;
varying vec2 vP; flat varying vec4 vForm; flat varying vec4 vMove;
const float UP = ${Math.sin(PITCH).toFixed(5)}, HIGH = ${Math.cos(PITCH).toFixed(5)};
void main() {
  vForm = iForm; vMove = iMove;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], 0.0); right = normalize(right);
  vec3 back = vec3(-right.y, right.x, 0.0);
  vec3 at = iAt.xyz; float kind = iForm.x, s = iAt.w;
  {
    /* the card lies on the street up to the line it stands on, then goes straight up */
    float stand = (kind < 0.5 ? 42.0 : -48.0) * s, line = stand * UP, low = -140.0 * s, high = 440.0 * s;
    float y = position.y < 0.25 ? low : position.y < 0.75 ? line : high;
    vP = vec2(position.x * 460.0, y / s);
    at += right * vP.x * s + back * min(y / UP, stand) + vec3(0.0, 0.0, 5.0 + max(0.0, y - line) / HIGH);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;
  /* iForm: which card, how full (0 to 1), how solid the fire is, how strong the speed lines. iMove: seed, how far the lines have come, its own clock, which way it leans */
  const FRAG = `precision highp float; precision highp int;
uniform float uIds, uHigh, uWide, uRim;
uniform vec3 uHot, uMid, uDeep, uLine;
varying vec2 vP; flat varying vec4 vForm; flat varying vec4 vMove;
GLSL_NOISE
float rnd(float a, float b) { return hash(ivec2(int(a), int(b)), vMove.x); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/* half the width of the body of the flame, t from 0 at the bottom to 1 at the top */
float girth(float t) { t = clamp(t, 0.0, 1.0); return pow(t, 0.42) * pow(1.0 - t, 0.72) * 1.4; }
/* a pointed lick from a to b, r thick at its root, bent sideways by bow */
float lick(vec2 p, vec2 a, vec2 b, float r, float bow) {
  vec2 v = b - a; float l = length(v); v /= max(l, 1e-3); vec2 q = vec2(dot(p - a, v), dot(p - a, vec2(-v.y, v.x)));
  float h = clamp(q.x / l, 0.0, 1.0); q.y -= bow * h * h;
  return length(vec2(q.x - h * l, q.y)) - r * pow(1.0 - h, 0.85);
}
float flame(vec2 p, float W, float H, float T, float wild) {
  float foot = -34.0, t = (p.y - foot) / H;
  float d = max(length(vec2(max(abs(p.x) - W * girth(t), 0.0), max(foot - p.y, 0.0))) + min(abs(p.x) - W * girth(t), 0.0) * 0.85, p.y - foot - H);
  d = melt(d, length((p - vec2(0.0, foot + W * 0.5)) / vec2(1.0, 0.62)) - W * 0.8, 20.0);
  for (int i = 0; i < 15; i++) {
    float n = float(i), clock = T * (1.5 + 0.7 * rnd(n, 1.0)) + rnd(n, 2.0), life = floor(clock), k = clock - life, side = i % 2 == 0 ? 1.0 : -1.0;
    float r1 = rnd(n, life + 3.0), r2 = rnd(n + 40.0, life + 3.0), full = pow(sin(3.1416 * k), 0.65); bool top = i > 9;
    float t0 = top ? 0.52 + 0.2 * r1 + 0.12 * k : 0.04 + 0.5 * r1 + 0.24 * k;
    vec2 a = vec2(top ? (r2 - 0.5) * 1.3 * W * girth(t0) : side * W * girth(t0) * 0.84, foot + H * t0);
    float L = H * (0.24 + 0.24 * r2) * full * wild * (top ? 1.15 : 1.0);
    vec2 b = a + vec2(top ? -a.x * 0.35 : side * L * (0.42 - 0.6 * t0), L);
    d = melt(d, lick(p, a, b, W * (0.2 + 0.1 * r1) * full, side * L * -0.12), 7.0);
  }
  return d;
}
/* thin streaks that race up, sharp in front with a long blurred tail */
float streaks(vec2 p, float W, float H) {
  float sum = 0.0;
  for (int i = 0; i < 9; i++) {
    float n = float(i) + 90.0, long1 = 55.0 + 75.0 * rnd(n, 1.0), way = H + 90.0 + long1, run = vMove.y * (0.8 + 0.5 * rnd(n, 2.0)) + rnd(n, 3.0) * way, life = floor(run / way), y = run - life * way - 40.0;
    float x = ((float(i) + rnd(n, life + 4.0)) / 9.0 * 2.0 - 1.0) * W * 1.15, back1 = (y - p.y) / long1;
    if (back1 < -0.1 || back1 > 1.0) continue;
    float along = smoothstep(-0.03, 0.05, back1) * pow(1.0 - max(back1, 0.0), 1.4), thick = mix(2.7, 1.2, max(back1, 0.0));
    sum = max(sum, along * exp(-pow((p.x - x) / thick, 2.0)) * (0.6 + 0.4 * rnd(n, life + 5.0)) * smoothstep(-40.0, 0.0, p.y) * (1.0 - smoothstep(H * 0.8, H + 60.0, p.y)));
  }
  return sum;
}
void main() {
  if (uIds > 0.5) discard;
  float kind = vForm.x, power = vForm.z, T = vMove.z, W = uWide, H = uHigh;
  vec2 p = vP; p.x -= vMove.w * max(0.0, p.y) * (0.5 + p.y / 500.0);
  float line = vForm.w > 0.0 ? streaks(p, W, H) * vForm.w : 0.0;
  p.x += sin(p.y / 34.0 - T * 7.0) * 3.0 * smoothstep(20.0, 140.0, p.y);
  vec3 light = vec3(0.0); float alpha = 0.0;
  if (kind > 0.5) { /* in front: a few low licks */
    float d = 1e3;
    for (int i = 0; i < 7; i++) {
      float n = float(i) + 60.0, clock = T * (1.7 + 0.6 * rnd(n, 1.0)) + rnd(n, 2.0), life = floor(clock), h = clock - life, r1 = rnd(n, life + 3.0), f = pow(sin(3.1416 * h), 0.7);
      vec2 a = vec2((float(i) / 6.0 - 0.5) * 1.4 * W + (r1 - 0.5) * 18.0, -34.0 + 20.0 * pow(abs(float(i) / 3.0 - 1.0), 2.0) + 30.0 * h); float L = H * (0.13 + 0.13 * r1) * f;
      d = min(d, lick(p, a, a + vec2(a.x * 0.08, L), W * 0.11 * f, (r1 - 0.5) * L * 0.5));
    }
    float in1 = smoothstep(0.8, -0.8, d), edge = smoothstep(-uRim * 0.6, 0.0, d);
    alpha = in1 * mix(0.3, 0.7, edge); light = mix(uMid, uHot, edge) * alpha;
  } else {
    float d = flame(p, W, H, T, 0.9), deepIn = max(-d, 0.0), in1 = smoothstep(0.9, -0.9, d);
    /* light that streams up inside, in hard strokes */
    float run = noise(vec2(p.x / 13.0, p.y / 75.0 - T * 3.4), vMove.x) * 0.65 + noise(vec2(p.x / 6.0, p.y / 48.0 - T * 5.0), vMove.x + 4.0) * 0.35, stroke = smoothstep(0.52, 0.6, run);
    float rim = uRim * (0.55 + 0.9 * run), edge = 1.0 - smoothstep(rim - 1.2, rim + 1.2, deepIn), band = 1.0 - smoothstep(rim * 1.6, rim * 5.0, deepIn);
    vec3 c = mix(mix(uDeep, uMid, clamp(0.35 + band * 0.7 + stroke * 0.5, 0.0, 1.0)), uHot, edge);
    float a = mix(0.4 + 0.4 * band + 0.2 * stroke, 1.0, edge) * in1;
    /* a second, darker flame round the first */
    float jag = 8.0 + 9.0 * noise(vec2(p.x / 20.0, p.y / 34.0 - T * 4.0), vMove.x + 9.0), shell = smoothstep(0.9, -0.9, d - jag) * smoothstep(-40.0, 20.0, p.y);
    c = mix(uDeep, c, in1); a = max(a, shell * 0.75);
    float halo = exp(-max(d - jag, 0.0) / 11.0) * 0.4 * (1.0 - a);
    light = c * a + mix(uMid, uDeep, 0.35) * halo; alpha = a + halo * 0.25;
  }
  power *= 0.35 + 0.65 * smoothstep(-45.0, 30.0, p.y); /* fainter on the street under him */
  light *= power; alpha *= power;
  gl_FragColor = vec4(mix(light, uLine, line), mix(alpha, 1.0, line));
}`;

  const MOST = 40;
  const PER = 12;
  const uniforms = { uIds: { value: 0 } };
  const NUMS = { uWide: 'wide', uHigh: 'high', uRim: 'rim' };
  const COLORS = { uHot: 'hot', uMid: 'mid', uDeep: 'deep', uLine: 'line' };
  for (const k in NUMS) uniforms[k] = { value: 0 };
  for (const k in COLORS) uniforms[k] = { value: new THREE.Vector3() };

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, .5, 0, .5, .5, 0, -.5, 1, 0, .5, 1, 0], 3));
  geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * PER), PER).setUsage(THREE.DynamicDrawUsage);
  ['iAt', 'iForm', 'iMove'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  geo.instanceCount = 0;

  /* like the arms of his R: it lies in the street itself, and is left out of the picture that gives everyone a number for the ink line */
  let mesh = null;
  let cold = 3;
  import('../glsl.js')
    .then(async ({ GLSL }) => {
      const mat = new THREE.ShaderMaterial({
        name: 'combo aura', vertexShader: VERT, fragmentShader: FRAG.replace('GLSL_NOISE', () => GLSL.NOISE), uniforms,
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
      });
      const q = new THREE.Mesh(geo, mat);
      q.frustumCulled = false;
      q.renderOrder = 5.1; // over the marks on the street, under the spectral arms
      q.onBeforeRender = r => {
        uniforms.uIds.value = r.getRenderTarget() ? 1 : 0;
        mat.uniformsNeedUpdate = true;
      };
      const warm = new THREE.Scene();
      warm.add(q);
      await R.renderer.compileAsync(warm, new THREE.PerspectiveCamera(), R.scene).catch(() => 0);
      q.visible = false;
      R.scene.add(q);
      mesh = q;
    })
    .catch(e => console.error('Could not make the aura', e));

  const FULL = 10; // stacks
  const toward = (from, to, step) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));
  let n = 0;
  let seeds = 0;
  const card = (...v) => {
    if (n < MOST) buf.array.set(v, n++ * PER);
  };

  /* one body, once a picture. a is what is remembered about it */
  function aura(a, u, x, y, dt) {
    const force = Math.min(FULL, u.force || 0);
    if (force > a.force) a.bump = 1;
    a.force = force;
    a.k = toward(a.k, force / FULL, dt / .35);
    a.full = toward(a.full, force >= FULL ? 1 : 0, dt / (force >= FULL ? .1 : .3));
    a.bump = Math.max(0, a.bump - dt / .2);
    a.look = null;
    if (a.k <= 0) return;

    a.clock += dt * S.speed;
    a.run += dt * S.race;
    /* it trails a bit behind a champion on the move. A jump across the map does not count */
    const v = dt > 0 && a.x != null ? (x - a.x) / dt : 0;
    if (Math.abs(v) < 2500) a.lean += (clamp(v / 1500, -.3, .3) - a.lean) * Math.min(1, dt * 9);
    a.x = x;

    const seen = state(u).hidden ? .35 : 1;
    const fire = S.most > 0 ? clamp(a.k * FULL, 0, 1) * (S.low + (S.most - S.low) * Math.max(0, (a.k * FULL - 1) / (FULL - 1))) * seen : 0;
    const lines = a.full * S.lines * seen;
    const size = clamp((u.r || 66) / 66, .6, 1.8);
    for (const kind of [0, 1]) card(x, y, u.z || 0, size, kind, a.full, fire * (kind ? .7 : 1), lines * (kind ? .7 : 1), a.seed + kind, a.run, a.clock, a.lean);
    a.look = { shine: { color: S.mid, much: (S.body * a.k + S.bump * a.bump) * seen } };
    if (S.white && a.full > 0) a.look.dye = { old: '#0d5c55', to: S.hair, much: a.full }; // the dark green of his hair, only his hair has it
  }

  function auraing(dt, units, pos, sees) {
    n = 0;
    for (const u of units) {
      if (u.kind !== 'champ' || u.key !== 'clobber') continue;
      const s = state(u);
      const [x, y] = pos(u);
      if (!S.on || !mesh || !sees(x, y) || s.gone > 0 || u.dead) {
        s.aura = null;
        continue;
      }
      /* somebody who walks into sight has it already */
      const f = Math.min(FULL, u.force || 0);
      aura((s.aura ||= { force: f, k: f / FULL, full: f >= FULL ? 1 : 0, bump: 0, clock: 0, run: 0, lean: 0, seed: (++seeds % 50) + 1, look: null }), u, x, y, dt);
    }
    if (!mesh) return;

    /* the first pictures draw one far under the street, or the first stack of a match would stop the game for a moment */
    if (cold && cold--) card(0, 0, -9000, 1, 0, 1, 1, 1, 1, 0, 0, 0);
    mesh.visible = n > 0;
    geo.instanceCount = n;
    if (!n) return;
    for (const k in NUMS) uniforms[k].value = S[NUMS[k]];
    for (const k in COLORS) uniforms[k].value.set(...hex(S[COLORS[k]]));
    buf.clearUpdateRanges();
    buf.addUpdateRange(0, n * PER);
    buf.needsUpdate = true;
  }

  env.wipe.push(() => {
    if (mesh) mesh.visible = false;
  }); // a new match
  return { auraing };
};
