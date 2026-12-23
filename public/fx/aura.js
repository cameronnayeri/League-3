'use strict';
/* Energy that rises off a body and grows with every stack, then jumps a level when it is full. Made for Clobber's passive.
   It is three flat cards in one draw call, all worked out in the shader:
     back     the flame, standing behind the champion, so it never hides them
     front    a few low licks and, when full, the lightning, in front of them
     street   the shockwave and the light at their feet
   auraing(dt, items, units, pos, sees) runs once a picture, called from world.js.
   Drawing only, on the game's clock. How many stacks there are is u.force */
(window.Effects ||= {}).aura = env => {
  const { R, clamp, fx, set, state, lumpOf, hex, PITCH } = env;
  const THREE = R.three;
  fx('Clobber: combo aura', [
    ['ca.on', 'Aura (0 is off)', 1, 0, 1, 1, ''],
    ['ca.size', 'Size of all of it', 1, .4, 2, .05, ' x'],
    ['ca.high', 'Height with 9 stacks', 185, 60, 500, 5, ' units'],
    ['ca.wide', 'Width with 9 stacks', 96, 30, 200, 1, ' units'],
    ['ca.full', 'How much bigger when full', 1.3, 1, 2.5, .02, ' x'],
    ['ca.speed', 'How fast it rises', 1, 0, 3, .05, ' x'],
    ['ca.strong', 'How strong it is', 1, 0, 1, .02, ' x'],
    ['ca.fill', 'How solid the middle is', .3, 0, 1, .02, ' x'],
    ['ca.front', 'Flames in front of him', .7, 0, 1, .02, ' x'],
    ['ca.rim', 'Bright edge', 7, 0, 25, .5, ' units']
  ]);
  fx('Clobber: combo aura when full', [
    ['ca.pop', 'Size of the burst', 1, 0, 2.5, .05, ' x'],
    ['ca.arcs', 'Lightning', 1, 0, 2, .05, ' x'],
    ['ca.rocks', 'Pebbles lifted, a second', 9, 0, 40, 1, ''],
    ['ca.light', 'Light on the street', .5, 0, 3, .05, ' x']
  ]);
  fx('Clobber: combo aura colors', [
    ['ca.hot', 'Building up: edge', '#eaf6ff', 0, 0, 0, 'color'],
    ['ca.mid', 'Building up: flame', '#3f9bff', 0, 0, 0, 'color'],
    ['ca.deep', 'Building up: middle', '#1238c8', 0, 0, 0, 'color'],
    ['ca.hot2', 'Full: edge', '#fffbd6', 0, 0, 0, 'color'],
    ['ca.mid2', 'Full: flame', '#ffc21f', 0, 0, 0, 'color'],
    ['ca.deep2', 'Full: outer flame', '#ff5a10', 0, 0, 0, 'color'],
    ['ca.arc', 'Lightning', '#5cc4ff', 0, 0, 0, 'color']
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
  if (kind > 1.5) { vP = position.xy * 2.0 - vec2(0.0, 1.0); at += (right * vP.x + back * vP.y) * s + vec3(0.0, 0.0, 5.0); }
  else {
    /* the card lies on the street up to the line it stands on, then goes straight up */
    float stand = (kind < 0.5 ? 42.0 : -48.0) * s, line = stand * UP, low = -140.0 * s, high = 440.0 * s;
    float y = position.y < 0.25 ? low : position.y < 0.75 ? line : high;
    vP = vec2(position.x * 460.0, y / s);
    at += right * vP.x * s + back * min(y / UP, stand) + vec3(0.0, 0.0, 5.0 + max(0.0, y - line) / HIGH);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;
  /* iForm: which card, how far built up (0 to 1), full (0 to 1), how strong. iMove: seed, white flash, its own clock, which way it leans */
  const FRAG = `precision highp float; precision highp int;
uniform float uIds, uHigh, uWide, uGrow, uFill, uRim, uArcs, uFront;
uniform vec3 uHot, uMid, uDeep, uHot2, uMid2, uDeep2, uArc;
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
/* one bolt from a to b, new every flicker */
float bolt(vec2 p, vec2 a, vec2 b, float n) {
  vec2 v = b - a; float l = length(v); v /= l; vec2 q = vec2(dot(p - a, v), dot(p - a, vec2(-v.y, v.x))); float h = clamp(q.x / l, 0.0, 1.0);
  float at = h * 7.0, i = floor(at), j0 = rnd(n, i) - 0.5, j1 = rnd(n, i + 1.0) - 0.5; if (i < 0.5) j0 = 0.0; if (i > 5.5) j1 = 0.0;
  float bend = mix(j0, j1, at - i) * l * 0.42; return length(vec2(q.x - h * l, (q.y - bend) * 0.8)) / (0.25 + sin(3.1416 * clamp(h, 0.04, 0.96)));
}
void main() {
  if (uIds > 0.5) discard;
  float kind = vForm.x, k = vForm.y, full = vForm.z, power = vForm.w, flash = vMove.y, T = vMove.z;
  vec3 hot = mix(uHot, uHot2, full), mid = mix(uMid, uMid2, full), deep = mix(uDeep, uDeep2, full);
  if (kind > 1.5) { /* the street. flash is how far the shockwave has run here */
    float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.0) discard; vec3 c = vec3(0.0); float alpha = 0.0;
    float pool = pow(1.0 - r, 2.2) * (0.22 + 0.3 * full) * k; c += mid * pool;
    if (flash > 0.0 && flash < 1.0) { float out1 = 0.16 + 0.74 * (1.0 - pow(1.0 - flash, 2.6)), spike = pow(1.0 - abs(fract(a * 4.138) - 0.5) * 2.0, 3.0) * 0.22 * rnd(floor(a * 4.138) + 50.0, 1.0), w = 0.13 * (1.0 - flash);
      float ring = smoothstep(out1 - w - 0.05, out1 - w * 0.4, r) * (1.0 - smoothstep(out1, out1 + 0.012, r - spike * (1.0 - flash))); float left = 1.0 - flash * flash;
      c = mix(c, mix(mid, hot, smoothstep(out1 - w * 0.6, out1, r)), ring * left); alpha = ring * left * 0.85; }
    gl_FragColor = vec4(c * power, alpha * power); return;
  }
  vec2 p = vP; p.x -= vMove.w * max(0.0, p.y) * (0.5 + p.y / 500.0);
  float grow = mix(1.0, uGrow, full), W = uWide * mix(0.85, 1.0, k) * mix(1.0, uGrow, full * 0.8), H = uHigh * mix(0.5, 1.0, k) * grow;
  p.x += sin(p.y / 34.0 - T * 7.0) * 3.5 * smoothstep(20.0, 140.0, p.y);
  if (kind > 0.5) { /* in front */
    vec3 c = vec3(0.0); float alpha = 0.0;
    float d = 1e3; for (int i = 0; i < 7; i++) { float n = float(i) + 60.0, clock = T * (1.7 + 0.6 * rnd(n, 1.0)) + rnd(n, 2.0), life = floor(clock), h = clock - life, r1 = rnd(n, life + 3.0), f = pow(sin(3.1416 * h), 0.7);
      vec2 a = vec2((float(i) / 6.0 - 0.5) * 1.4 * W + (r1 - 0.5) * 18.0, -34.0 + 20.0 * pow(abs(float(i) / 3.0 - 1.0), 2.0) + 30.0 * h); float L = H * (0.13 + 0.13 * r1) * f; d = min(d, lick(p, a, a + vec2(a.x * 0.08, L), W * 0.11 * f, (r1 - 0.5) * L * 0.5)); }
    float in1 = smoothstep(0.8, -0.8, d), edge = smoothstep(-uRim * 0.6, 0.0, d); c = mix(mid, hot, edge) * in1 * 0.8; alpha = in1 * mix(0.35, 0.8, edge); c += mid * exp(-max(d, 0.0) / 9.0) * 0.3 * (1.0 - in1); c *= uFront; alpha *= uFront;
    if (full > 0.5 && uArcs > 0.0) { for (int j = 0; j < 3; j++) { float n = float(j), beat = T * 5.5 + n * 0.37, cell = floor(beat), id = cell * 3.0 + n + 200.0; if (rnd(id, 1.0) > 0.62 * uArcs) continue; float on = 1.0 - smoothstep(0.35, 0.75, beat - cell); id += floor((beat - cell) * 3.0) * 1000.0;
        float side = rnd(id, 2.0) < 0.5 ? -1.0 : 1.0; vec2 a = vec2(side * W * (0.45 + 0.5 * rnd(id, 3.0)), H * (0.02 + 0.3 * rnd(id, 4.0))), b = a + vec2(-side * W * (0.2 + 0.7 * rnd(id, 5.0)), H * (0.2 + 0.25 * rnd(id, 6.0))); float e = bolt(p, a, b, id);
        float line = smoothstep(4.2, 2.6, e), glow = exp(-e / 8.0) * 0.8; c = mix(c, mix(uArc, vec3(1.0), smoothstep(3.0, 1.2, e)), line * on) + uArc * glow * on * (1.0 - line); alpha = mix(alpha, 1.0, line * on); alpha = max(alpha, glow * on * 0.3); } }
    gl_FragColor = vec4(min(c, 1.2) * power, alpha * power); return;
  }
  float d = flame(p, W, H, T, mix(0.8, 1.15, k)); if (d > 60.0) discard;
  float in1 = smoothstep(0.9, -0.9, d), deepIn = max(-d, 0.0);
  /* light that streams up inside, in hard strokes */
  float run = noise(vec2(p.x / 13.0, p.y / 75.0 - T * 3.4), vMove.x) * 0.65 + noise(vec2(p.x / 6.0, p.y / 48.0 - T * 5.0), vMove.x + 4.0) * 0.35, stroke = smoothstep(0.52, 0.6, run);
  float rim = uRim * (0.55 + 0.9 * run) * mix(0.75, 1.25, full), edge = 1.0 - smoothstep(rim - 1.2, rim + 1.2, deepIn), band = 1.0 - smoothstep(rim * 1.6, rim * 5.0, deepIn);
  vec3 body = mix(deep, mid, clamp(band * 0.9 + stroke * 0.55, 0.0, 1.0)); float solid = uFill + (0.8 - uFill) * band + stroke * 0.26;
  vec3 c = mix(body, hot, edge); float a = mix(min(solid, 0.92), 1.0, edge) * in1;
  /* full: a second, darker flame round the first */
  float jag = 15.0 + 16.0 * noise(vec2(p.x / 20.0, p.y / 34.0 - T * 4.0), vMove.x + 9.0), shell = full * smoothstep(0.9, -0.9, d - jag) * smoothstep(-40.0, 20.0, p.y);
  c = mix(uDeep2, c, in1); a = max(a, shell * 0.78); vec3 light = c * a;
  float halo = exp(-max(d - jag * full, 0.0) / 13.0) * (0.34 + 0.16 * full) * (1.0 - a); light += mix(mid, deep, 0.35) * halo;
  light = mix(light, hot * max(a, halo), clamp(flash, 0.0, 1.0));
  gl_FragColor = vec4(light * power, (a + halo * 0.25) * power);
}`;

  const MOST = 40;
  const PER = 12;
  const uniforms = { uIds: { value: 0 } };
  const NUMS = { uWide: 'wide', uHigh: 'high', uGrow: 'full', uFill: 'fill', uRim: 'rim', uArcs: 'arcs', uFront: 'front' };
  const COLORS = { uHot: 'hot', uMid: 'mid', uDeep: 'deep', uHot2: 'hot2', uMid2: 'mid2', uDeep2: 'deep2', uArc: 'arc' };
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
  let rocks = [];
  let stone = null;

  function card(kind, x, y, z, size, k, full, power, seed, flash, clock, lean) {
    if (n < MOST) buf.array.set([x, y, z, size, kind, k, full, power, seed, flash, clock, lean], n++ * PER);
  }

  /* one body, once a picture. a is what is remembered about it */
  function aura(a, u, x, y, dt) {
    const force = u.dead ? 0 : u.force || 0;
    const isFull = force >= FULL;
    if (isFull && !a.isFull) a.burst = 0;
    if (force > a.force && !isFull) a.pulse = 1;
    a.isFull = isFull;
    a.force = force;
    const want = force ? .1 + .9 * Math.min(1, force / (FULL - 1)) : 0;
    a.k = toward(a.k, want, dt * (want > a.k ? 3 : 2.6));
    a.full = toward(a.full, isFull ? 1 : 0, dt / (isFull ? .07 : .3));
    a.burst += dt;
    a.pulse = Math.max(0, a.pulse - dt / .16);
    if (a.k <= 0) return;

    a.clock += dt * S.speed * (.8 + .35 * a.k + .45 * a.full);
    /* it trails behind a champion on the move. A jump across the map does not count */
    const v = dt > 0 && a.x != null ? (x - a.x) / dt : 0;
    if (Math.abs(v) < 2500) a.lean += (clamp(v / 1100, -.5, .5) - a.lean) * Math.min(1, dt * 9);
    a.x = x;

    /* the moment it is full: it draws in, bursts out too far and settles */
    const t = a.burst;
    const jump = a.isFull && t < .4 ? 1 + S.pop * (t < .05 ? -.12 : .32 * (1 - (t - .05) / .35) ** 2) : 1;
    const flash = a.isFull ? Math.max(0, 1 - t / .16) : a.pulse * .4;
    const size = S.size * clamp((u.r || 66) / 66, .6, 1.8);
    const power = S.strong * Math.min(1, a.k * 4) * (state(u).hidden ? .35 : 1);
    const z = u.z || 0;
    const wave = a.isFull && t < .5 ? t / .5 : 0;
    card(2, x, y, 0, 190 * size * (1 + (wave ? .9 * S.pop : 0)), a.k, a.full, power, a.seed, S.pop ? wave : 0, a.clock, 0);
    if (a.isFull && t < .26 && S.pop) {
      const far = t / .26;
      card(0, x, y, z, size * (1 + S.pop * .6 * far), a.k, 1, power * .45 * (1 - far), a.seed + 3, .6, a.clock, a.lean);
    }
    card(0, x, y, z, size * jump * (1 + .07 * a.pulse), a.k, a.full, power, a.seed, flash, a.clock, a.lean);
    card(1, x, y, z, size * jump, a.k, a.full, power, a.seed + 1, 0, a.clock, a.lean);

    if (a.full > 0 && S.light > 0) env.light({ x, y, z: 90 + z, r: 330 * size, color: S.mid2, power: S.light * a.full * power * (1 + 2 * Math.max(0, 1 - t / .3)) });
    if (!a.isFull || !(S.rocks > 0)) return;
    a.next -= dt;
    let more = a.next <= 0 ? 1 : 0;
    if (more) a.next = 1 / S.rocks;
    if (t <= dt) more = Math.round(S.rocks * S.pop);
    for (; more > 0; more--) {
      const turn = Math.random() * 6.2832;
      const far = (45 + Math.random() * 65) * size;
      rocks.push({ x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far, up: 90 + Math.random() * 130, s: (.35 + Math.random() * .5) * size, face: turn, spin: (Math.random() - .5) * 7, t: 0, life: .7 + Math.random() * .5 });
    }
    if (rocks.length > 120) rocks.splice(0, rocks.length - 120);
  }

  function auraing(dt, items, units, pos, sees) {
    n = 0;
    if (!mesh) return;
    if (S.on) {
      for (const u of units) {
        if (u.kind !== 'champ' || u.key !== 'clobber') continue;
        const s = state(u);
        const [x, y] = pos(u);
        if (!sees(x, y) || s.gone > 0 || u.dead) {
          s.aura = null;
          continue;
        }
        /* somebody who walks into sight has it already, without the burst */
        const f = u.force || 0;
        const a = (s.aura ||= { force: f, isFull: f >= FULL, k: f ? .1 + .9 * Math.min(1, f / (FULL - 1)) : 0, full: f >= FULL ? 1 : 0, burst: 9, pulse: 0, clock: 0, lean: 0, next: 0, seed: (++seeds % 50) + 1 });
        aura(a, u, x, y, dt);
      }
    }

    if (rocks.length) stone ||= lumpOf('#5a5262', '#2b2533');
    for (const q of rocks) {
      q.t += dt;
      const k = q.t / q.life;
      if (k < 1) items.push({ model: stone, x: q.x, y: q.y, z: 4 + q.up * (1 - (1 - k) ** 2), face: q.face + q.spin * q.t, roll: q.spin * q.t, scale: q.s * Math.min(1, k * 8, (1 - k) * 3) + .001 });
    }
    rocks = rocks.filter(q => q.t < q.life);

    /* the first pictures draw one far under the street, or the first stack of a match would stop the game for a moment */
    if (cold && cold--) card(0, 0, 0, -9000, 1, 1, 1, 1, 1, 0, 0, 0);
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
    rocks = [];
    if (mesh) mesh.visible = false;
  }); // a new match
  return { auraing };
};
