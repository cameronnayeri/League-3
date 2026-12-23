'use strict';
/* Clobber's uppercut (the third Q): five looks for the rectangle it hits, to pick from in Effects, Clobber: uppercut.
   Each fills exactly the rectangle that hurts, from his middle to its far end, and carries the punch up off the street.
     upperTell({ u, dx, dy, r, wide, d, strong })         once, as he winds up for d seconds. r: how long the rectangle is, wide: how far to each side
     upperHit({ u, x, y, dx, dy, r, wide, strong })       once, as it hits or misses, from the spot x, y
     uppering(dt, items)                                  world.js, once a picture, before fistsStep
   strong is the uppercut after his W shield broke: bigger and in the colors of the shield.
   All of it is two meshes with one shader each: light (the edges, walls and wave) and solid things (slabs and spikes). The fists are his own arm (fists.js).
   Drawing only, on the game's clock */
(window.Effects ||= {}).uppercut = env => {
  const { R, clamp, fx, set, hex } = env;
  const THREE = R.three;
  const LOOKS = ['1 Light walls', '2 Wave', '3 Fists', '4 Street slabs', '5 Spikes'];
  fx('Clobber: uppercut', [
    ['cu.look', 'Look', 1, 0, LOOKS.length - 1, 1, LOOKS],
    ['cu.high', 'How high it goes', 1, .3, 2, .05, ' x'],
    ['cu.time', 'How long it lasts', .46, .15, 1.5, .01, ' s'],
    ['cu.edge', 'Edge of the hit area: thickness', 9, 0, 30, .5, ' units'],
    ['cu.fill', 'Hit area filling up: strength', .34, 0, 1, .01, ' x'],
    ['cu.light', 'Light on the street', .6, 0, 3, .05, ' x'],
    ['cu.more', 'After a broken shield: how much bigger', 1.3, 1, 2, .05, ' x'],
    ['cu.hot', 'Hot color', '#fff3c4', 0, 0, 0, 'color'],
    ['cu.body', 'Color', '#ff8a1f', 0, 0, 0, 'color'],
    ['cu.deep', 'Dark color', '#a8320c', 0, 0, 0, 'color'],
    ['cu.sHot', 'After a broken shield: hot color', '#f0f9ff', 0, 0, 0, 'color'],
    ['cu.sBody', 'After a broken shield: color', '#2f8dff', 0, 0, 0, 'color'],
    ['cu.sDeep', 'After a broken shield: dark color', '#1535a0', 0, 0, 0, 'color'],
    ['cu.stone', 'Slabs: top', '#9a9297', 0, 0, 0, 'color'],
    ['cu.side', 'Slabs: sides', '#4b4448', 0, 0, 0, 'color']
  ]);
  const S = set('cu');
  const WALLS = 0;
  const WAVE = 1;
  const FISTS = 2;
  const SLABS = 3;
  const SPIKES = 4;

  /* ---------- the drawing. what: kind, how far it has come, how solid, 1 for the strong one. spot: where on its own piece, and how big that piece is ---------- */
  const EDGE = 0;
  const WALL = 1;
  const SHEET = 2;
  const STONE = 3;
  const SPIKE = 4;
  const VERT = `attribute vec4 spot, what; varying vec4 vS; flat varying vec4 vW;
void main() { vS = spot; vW = what; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const HEAD = `precision highp float; precision highp int;
uniform float uTime, uEdge, uFill; uniform vec3 uHot, uBody, uDeep, uSHot, uSBody, uSDeep, uStone, uSide;
varying vec4 vS; flat varying vec4 vW;
GLSL_NOISE
void over(inout vec4 c, vec3 col, float a) { c = vec4(col * a + c.rgb * (1.0 - a), a + c.a * (1.0 - a)); }`;
  /* premultiplied: color with no cover only adds light */
  const LIGHT = `${HEAD}
/* a row of pointed flames, each about w wide, up to high. Below 0 inside */
float teeth(float u, float v, float w, float high, float seed) {
  float best = -1e3, c = floor(u / w);
  for (int i = -1; i <= 1; i++) {
    float n = c + float(i), r = hash(ivec2(int(n), 3), seed), t = clamp(v / (high * (0.5 + 0.5 * r)), 0.0, 1.0);
    float mid = (n + 0.5 + 0.35 * (r - 0.5)) * w + sin(v * 0.03 + r * 6.0) * w * 0.22 * t;
    best = max(best, 0.72 * w * pow(1.0 - t, 0.8) - abs(u - mid) - (t >= 1.0 ? w : 0.0));
  }
  return -best;
}
void main() {
  bool strong = vW.w > 0.5; vec3 hot = strong ? uSHot : uHot, body = strong ? uSBody : uBody, deep = strong ? uSDeep : uDeep;
  int kind = int(vW.x + 0.5); float k = vW.y, live = vW.z; vec4 c = vec4(0.0);
  if (kind == ${EDGE}) { /* on the street: the true border of what is hit, its line lies just inside. It fills up from him to the far end */
    float side = abs(vS.y) - vS.w, end = max(-vS.x, vS.x - vS.z), d = max(side, end), out1 = length(max(vec2(side, end), 0.0)), w = uEdge * (strong ? 1.35 : 1.0);
    float in1 = step(d, 0.0), front = k * vS.z, full = step(vS.x, front);
    over(c, deep * 0.25, exp(-(d > 0.0 ? out1 : -d * 1.6) / 9.0) * 0.55);
    over(c, body, in1 * (0.25 + 0.75 * full + full * smoothstep(front - 70.0, front, vS.x)) * uFill);
    if (uEdge > 0.0) over(c, mix(body, hot, 0.7), smoothstep(0.9, -0.9, abs(d + w * 0.5) - w * 0.5));
    c *= 1.0 - smoothstep(14.0, 22.0, out1);
  } else if (kind == ${WALL}) { /* vS: along it, up, its length, its height. k: how far its foot has left the street */
    float n = noise(vec2(vS.x / 30.0, vS.y / 90.0 - uTime * 4.0), 3.0), foot = vS.y - k * vS.w * (1.1 + 0.5 * n);
    float d = teeth(vS.x, vS.y, 62.0, vS.w, 5.0), in1 = smoothstep(1.2, -1.2, d) * smoothstep(-1.2, 1.2, foot), deepIn = max(-d, 0.0), t = vS.y / max(vS.w, 1.0);
    float core = smoothstep(7.0, 9.5, deepIn), hem = k > 0.01 ? 0.0 : smoothstep(13.0, 9.0, vS.y);
    vec3 col = mix(hot, mix(body, deep, 0.75 * t), core); col = mix(col, hot, hem);
    over(c, col, in1 * mix(0.95, mix(0.8, 0.5, t), core * (1.0 - hem)));
    c.rgb += body * exp(-max(d, 0.0) / 10.0) * 0.28 * smoothstep(-1.2, 1.2, foot) * (1.0 - in1) * (1.0 - smoothstep(vS.w * 0.9, vS.w * 1.05, vS.y));
  } else { /* a sheet that rolls out, vS: along it, across, where its front is, half its width. k: where its tail is */
    float a = noise(vec2(vS.y / 13.0, vS.x / 170.0), 8.0), b = noise(vec2(vS.y / 34.0, 2.0), 9.0), front = vS.z - vS.x - (a * 26.0 + b * 44.0) , tail = vS.x - k - (1.0 - a) * 90.0 * step(0.5, k), side = vS.w - abs(vS.y);
    float in1 = smoothstep(-1.2, 1.2, front) * smoothstep(-1.2, 1.2, tail) * smoothstep(-0.6, 0.6, side), rim = min(min(front, side), k > 0.5 ? tail : 99.0);
    float heat = exp(-max(front, 0.0) / 90.0), streak = smoothstep(0.52, 0.6, a);
    vec3 col = mix(deep, body, clamp(0.35 + heat + 0.35 * streak, 0.0, 1.0)); col = mix(col, hot, max(step(rim, 9.0), step(0.62, a) * step(0.42, heat)));
    over(c, col, in1 * clamp(0.62 + 0.5 * heat + 0.12 * streak, 0.0, 0.96));
  }
  gl_FragColor = c * live;
}`;
  const SOLID = `${HEAD}
void main() {
  bool strong = vW.w > 0.5; vec3 hot = strong ? uSHot : uHot, body = strong ? uSBody : uBody, deep = strong ? uSDeep : uDeep;
  vec3 col; float rim = min(vS.x, vS.y);
  if (vW.x < ${STONE}.5) { /* a piece of street. vS: how far from its edges in units, how lit, 1 for a side */
    col = vS.w > 0.5 ? mix(uSide, body, 0.75 * exp(-vS.y / 9.0)) * vS.z : uStone * vS.z;
    if (vS.w < 0.5) col = mix(col, mix(body, hot, 0.5), smoothstep(5.0, 3.6, rim));
  } else { /* a spike. vS: how far from its ridges, how far up (0 to 1), how lit */
    col = mix(deep, body, smoothstep(0.0, 0.45, vS.y)); col = mix(col, hot, smoothstep(0.5, 0.95, vS.y) * 0.9) * vS.z;
    col = mix(col, hot, smoothstep(4.0, 2.6, vS.x));
  }
  gl_FragColor = vec4(col, 1.0) * vW.z;
}`;

  const uniforms = {};
  for (const k of ['Time', 'Edge', 'Fill']) uniforms['u' + k] = { value: 0 };
  const COLORS = { uHot: 'hot', uBody: 'body', uDeep: 'deep', uSHot: 'sHot', uSBody: 'sBody', uSDeep: 'sDeep', uStone: 'stone', uSide: 'side' };
  for (const k in COLORS) uniforms[k] = { value: new THREE.Vector3() };

  const SIZE = 11;
  function mesh(name, room, frag, order, depthWrite) {
    const buf = new THREE.InterleavedBuffer(new Float32Array(room * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    for (const [k, w, at] of [['position', 3, 0], ['spot', 4, 3], ['what', 4, 7]]) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      name, vertexShader: VERT, fragmentShader: frag, uniforms,
      side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    });
    const self = { model: R.single(geo, mat, order), n: 0 };
    self.put = (p, spot, what) => {
      if (self.n >= room) return;
      const i = self.n++ * SIZE;
      buf.array.set(p, i);
      buf.array.set(spot, i + 3);
      buf.array.set(what, i + 7);
    };
    self.done = items => {
      geo.setDrawRange(0, self.n);
      if (!self.n) return;
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, self.n * SIZE);
      buf.needsUpdate = true;
      items.push({ model: self.model });
    };
    return self;
  }
  let light = null;
  let solid = null;
  let cold = 3; // the first pictures draw one triangle of nothing, so the shaders are ready before the first punch
  import('../glsl.js')
    .then(({ GLSL }) => {
      const full = s => s.replace('GLSL_NOISE', () => GLSL.NOISE);
      light = mesh('uppercut light', 3000, full(LIGHT), 6.4, false);
      solid = mesh('uppercut solid', 3000, full(SOLID), 5.8, true);
    })
    .catch(e => console.error('Could not make the uppercut', e));

  /* four corners as two triangles. p and s: their places and spots, in a round */
  const quad = (m, p, s, what) => {
    for (const i of [0, 1, 2, 0, 2, 3]) m.put(p[i], s[i], what);
  };
  const smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const out = (k, n = 3) => 1 - (1 - clamp(k, 0, 1)) ** n;
  const rnd = (i, j) => {
    const v = Math.sin(i * 91.7 + j * 37.3) * 43758.5;
    return v - Math.floor(v);
  };

  let plays = [];
  /* a along the punch, b to its left, z up */
  const at = (q, a, b, z) => [q.x + q.dx * a - q.dy * b, q.y + q.dy * a + q.dx * b, z];

  function edge(q, k, live) {
    const p = 22;
    const { r, wide } = q;
    const c = [[-p, -wide - p], [r + p, -wide - p], [r + p, wide + p], [-p, wide + p]];
    quad(light, c.map(([a, b]) => at(q, a, b, 10.5)), c.map(([a, b]) => [a, b, r, wide]), [EDGE, k, live, q.strong]);
  }

  /* 1: the border itself shoots up as walls of flame, open only behind him, then leaves the street */
  function walls(q, wind, k, tall) {
    const { r, wide } = q;
    const high = k < 0 ? 38 * smooth(0, 1, wind) : (38 + 210 * out(k / .4)) * tall;
    if (high < 2) return;
    const lift = k < 0 ? 0 : smooth(.35, 1, k);
    const reach = k < 0 ? wind * r : r;
    const wall = (a0, b0, a1, b1, len) =>
      quad(light, [at(q, a0, b0, 8), at(q, a1, b1, 8), at(q, a1, b1, 8 + high), at(q, a0, b0, 8 + high)], [[0, 0], [len, 0], [len, high], [0, high]].map(([u, v]) => [u, v, len, high]), [WALL, lift, 1 - smooth(.75, 1, k), q.strong]);
    wall(0, wide, reach, wide, reach);
    wall(0, -wide, reach, -wide, reach);
    if (reach >= r) wall(r, -wide, r, wide, wide * 2 + .5);
  }

  /* 2: a wave as wide as the hit area rolls out along the street and curls up and back at the far end */
  function wave(q, wind, k, tall) {
    const { r, wide } = q;
    const R0 = 105 * tall;
    const flat = Math.max(10, r - R0);
    const turn = 3.7; // how far it curls, radians
    const long = flat + R0 * turn * .92;
    const front = k < 0 ? 70 * wind : 70 + (long + 40 - 70) * out(k / .5, 2.2);
    const tail = k < 0 ? 0 : (long + 120) * smooth(.3, 1, k);
    const spot = u => {
      if (u < flat) return [u, 12];
      const g = Math.min(turn, (u - flat) / (R0 * .92));
      const s = 1 - .1 * g; // the curl gets tighter
      return [flat + Math.sin(g) * R0 * s, 12 + (1 - Math.cos(g)) * R0 * (1.12 - .04 * g)];
    };
    const N = 34;
    const last = Math.min(long, front);
    for (let i = 0; i < N; i++) {
      const u0 = (last * i) / N;
      const u1 = (last * (i + 1)) / N;
      const [a0, z0] = spot(u0);
      const [a1, z1] = spot(u1);
      quad(light, [at(q, a0, -wide, z0), at(q, a1, -wide, z1), at(q, a1, wide, z1), at(q, a0, wide, z0)], [[u0, -wide], [u1, -wide], [u1, wide], [u0, wide]].map(([u, v]) => [u, v, front, wide]), [SHEET, tail, 1, q.strong]);
    }
  }

  /* 3: his own arms punch up out of the street, row by row, higher the further out, over the whole hit area. Each is gone soon, so they never hide anybody for long */
  function fists(q, k, tall) {
    if (k < 0 || !env.fistPut) return;
    const { r, wide } = q;
    const rows = Math.max(1, Math.round(r / 95));
    const cols = Math.max(1, Math.round((wide * 2) / 100));
    const l = Math.hypot(.3, 1);
    const skin = env.skinOf(q.u.key, q.u.chroma);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const f = (k - (i / rows) * .48 - .05 * rnd(i, j)) / .5;
        if (f <= 0 || f >= 1) continue;
        const high = (70 + 170 * (i / Math.max(1, rows - 1)) + 30 * rnd(i, j + 3)) * tall;
        const z = -20 + (high + 20) * out(f / .32) + 30 * f;
        const [x, y] = at(q, (r / rows) * (i + .5), -wide + ((2 * wide) / cols) * (j + .5), 0);
        const size = (Math.min(r / rows, (2 * wide) / cols) * .8) * (q.strong ? 1.12 : 1);
        env.fistPut({ skin, x, y, z, way: [(q.dx * .3) / l, (q.dy * .3) / l, 1 / l], side: j % 2 ? 1 : -1, wide: size, go: smooth(.5, 1, f), seed: q.seed + i * 3 + j, body: S[q.strong ? 'sBody' : 'body'] });
      }
    }
  }

  const CUBE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  /* how lit a flat side is, from the way it faces */
  const lit = (a, b, c) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map(t => t / l);
    if (n[2] < 0 || (n[2] < .01 && n[1] > 0)) n = n.map(t => -t);
    return clamp(.74 + .3 * (-.6 * n[0] - .25 * n[1] + .55 * n[2]), .5, 1.1);
  };

  /* 4: the street in the hit area breaks into slabs. Row by row they are punched up, turn over a little, and fall back into place. Nothing stays */
  function slabs(q, wind, k, tall) {
    const { r, wide } = q;
    const rows = Math.max(1, Math.round(r / 95));
    const cols = Math.max(1, Math.round((wide * 2) / 95));
    const la = r / rows / 2;
    const lb = wide / cols;
    const thick = 24;
    const live = k < 0 ? smooth(0, .4, wind) : 1 - smooth(.86, 1, k);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const late = (i / rows) * .2;
        const f = k < 0 ? 0 : clamp((k - late) / .66, 0, 1);
        const rise = (35 + 135 * ((i + 1) / rows) + 45 * rnd(i, j)) * tall;
        const z = (k < 0 ? 4 + (4 * rnd(i, j + 5) * wind) : 4 + rise * 4 * f * (1 - f));
        const flip = Math.sin(f * Math.PI) * (.5 + .5 * rnd(i, j + 9));
        const roll = Math.sin(f * Math.PI) * (rnd(i, j + 13) - .5) * .8;
        const ca = la * (2 * i + 1);
        const cb = -wide + lb * (2 * j + 1);
        const corner = (a, b, h) => at(q, ca + a * Math.cos(flip) - h * Math.sin(flip), cb + b * Math.cos(roll) - h * Math.sin(roll), z + h + a * Math.sin(flip) + b * Math.sin(roll) + la * Math.abs(Math.sin(flip)));
        const top = CUBE.map(([a, b]) => corner(a * (la - 2), b * (lb - 2), 0));
        const low = CUBE.map(([a, b]) => corner(a * (la - 7), b * (lb - 7), -thick));
        const what = [STONE, 0, live, q.strong];
        const t = lit(top[0], top[1], top[2]);
        for (let e = 0; e < 4; e++) {
          const n = (e + 1) % 4;
          const s = lit(top[e], top[n], low[n]);
          quad(solid, [top[e], top[n], low[n], low[e]], [[0, thick], [0, thick], [0, 0], [0, 0]].map(v => [v[0], v[1], s, 1]), what);
        }
        /* the top in four triangles, so each knows how far its edge is */
        const mid = corner(0, 0, 0);
        for (let e = 0; e < 4; e++) {
          const far = e % 2 ? la : lb;
          solid.put(top[e], [0, 999, t, 0], what);
          solid.put(top[(e + 1) % 4], [0, 999, t, 0], what);
          solid.put(mid, [far, 999, t, 0], what);
        }
      }
    }
  }

  /* 5: thick spikes that stand foot to foot over the whole hit area, taller the further out. They shoot up row by row and are pulled up into the air */
  function spikes(q, wind, k, tall) {
    const { r, wide } = q;
    const rows = Math.max(1, Math.round(r / 95));
    const cols = Math.max(1, Math.round((wide * 2) / 100));
    const la = r / rows / 2;
    const lb = wide / cols;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const f = k < 0 ? 0 : k - (i / rows) * .16;
        const h = (105 + 135 * ((i + 1) / rows) + 40 * rnd(i, j)) * tall;
        const up = k < 0 ? .1 * smooth(i / rows, (i + 1) / rows, wind) : .1 + .9 * out(f / .16);
        const gone = smooth(.42, .84, f);
        if (up < .01 || gone >= 1) continue;
        const ca = la * (2 * i + 1);
        const cb = -wide + lb * (2 * j + 1);
        const thin = 1 - gone;
        const foot = 10 + h * .75 * gone;
        const tip = at(q, ca + la * .5, cb, 10 + h * up * (1 + .12 * gone));
        const base = CUBE.map(([a, b]) => at(q, ca + a * (la - 1) * thin, cb + b * (lb - 1) * thin, foot));
        for (let e = 0; e < 4; e++) {
          const a = base[e];
          const b = base[(e + 1) % 4];
          const s = lit(a, b, tip);
          const mid = a.map((v, n) => (v + b[n]) / 2);
          const half = (e % 2 ? lb : la) * thin;
          const what = [SPIKE, 0, 1, q.strong];
          const T = up;
          for (const c of [a, b]) {
            solid.put(c, [0, 0, s, 0], what);
            solid.put(mid, [half, 0, s, 0], what);
            solid.put(tip, [0, T, s, 0], what);
          }
        }
      }
    }
  }

  const strongOf = o => (o.strong ? 1 : 0);
  function upperTell(o) {
    plays = plays.filter(q => q.u !== o.u || q.hit >= 0);
    plays.push({ u: o.u, x: o.u.x, y: o.u.y, dx: o.dx, dy: o.dy, r: o.r, wide: o.wide, d: Math.max(.01, o.d || .18), strong: strongOf(o), t: 0, hit: -1, seed: Math.random() * 90 });
  }
  function upperHit(o) {
    let q = plays.find(p => p.u === o.u && p.hit < 0);
    if (!q) plays.push((q = { d: .01, t: .01, seed: Math.random() * 90 }));
    Object.assign(q, { u: o.u, x: o.x ?? o.u.x, y: o.y ?? o.u.y, dx: o.dx, dy: o.dy, r: o.r, wide: o.wide, strong: strongOf(o), hit: 0 });
  }

  function uppering(dt, items) {
    if (!light) return;
    light.n = solid.n = 0;
    if (cold) {
      cold--;
      for (const m of [light, solid]) for (let i = 0; i < 3; i++) m.put([0, 0, -900], [0, 0, 1, 1], [0, 0, 0, 0]);
    }
    const LAST = .2; // called off: how long the wind up takes to fade
    for (const q of plays) {
      if (q.hit >= 0) q.hit += dt;
      else {
        q.t += dt;
        [q.x, q.y] = env.POS ? env.POS(q.u) : [q.u.x, q.u.y];
      }
      const wind = clamp(q.t / q.d, 0, 1);
      const k = q.hit < 0 ? -1 : q.hit / S.time;
      const tall = S.high * (q.strong ? S.more : 1);
      if (k >= 1) continue;
      const off = q.hit < 0 ? 1 - smooth(q.d + .1, q.d + LAST, q.t) : 1;
      if (off <= 0) continue;
      edge(q, wind, q.hit < 0 ? off : 1 - smooth(.35, .95, k));
      if (off < 1) continue;
      if (S.look === WALLS) walls(q, wind, k, tall);
      else if (S.look === WAVE) wave(q, wind, k, tall);
      else if (S.look === FISTS) fists(q, k, tall);
      else if (S.look === SLABS) slabs(q, wind, k, tall);
      else if (S.look === SPIKES) spikes(q, wind, k, tall);
      if (k >= 0 && S.light > 0) {
        const [x, y] = at(q, q.r * .55, 0, 0);
        env.light({ x, y, z: 70 + 160 * k, r: q.r * .9, color: S[q.strong ? 'sBody' : 'body'], power: S.light * (1 - k) });
      }
    }
    plays = plays.filter(q => (q.hit < 0 ? q.t < q.d + LAST : q.hit < S.time));
    uniforms.uTime.value = env.NOW % 600;
    uniforms.uEdge.value = S.edge;
    uniforms.uFill.value = S.fill;
    for (const k in COLORS) uniforms[k].value.set(...hex(S[COLORS[k]]));
    solid.done(items);
    light.done(items);
  }

  env.wipe.push(() => {
    plays = [];
  }); // a new match
  return { upperTell, upperHit, uppering };
};
