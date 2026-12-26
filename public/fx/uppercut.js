'use strict';
/* Clobber's uppercut (the third Q): one big solid crescent that scoops low along the street, out as far as he hits, and up over his head. It is the way his fist goes, not a drawing of the hit area.
     upperTell({ u, dx, dy, r, wide, d, strong })         once, as he winds up for d seconds. r: how far he hits, wide: how far to each side
     upperHit({ u, x, y, dx, dy, r, wide, strong })       once, as it hits or misses, from the spot x, y
     uppering(dt, items)                                  world.js, once a picture
   strong is the uppercut after his W shield broke: bigger and in the colors of the shield.
   Seen from above, a crescent that stands straight up is only a line when he punches up or down the screen. So it leans over to one side the more he does that (LEAN).
   Drawing only, on the game's clock */
(window.Effects ||= {}).uppercut = env => {
  const { R, clamp, fx, set, hex } = env;
  const THREE = R.three;
  fx('Clobber: uppercut', [
    ['cu.long', 'How far out it goes, times his reach', 1, .3, 1.5, .01, ' x'],
    ['cu.tall', 'How high it goes', 330, 80, 700, 5, ' units'],
    ['cu.thick', 'Thickness', 118, 10, 300, 1, ' units'],
    ['cu.time', 'How long it lasts', .36, .1, 1.5, .01, ' s'],
    ['cu.torn', 'How torn its inside is', 1, 0, 2, .05, ' x'],
    ['cu.glow', 'Glow round it', .5, 0, 2, .05, ' x'],
    ['cu.light', 'Light on the street', .6, 0, 3, .05, ' x'],
    ['cu.dust', 'Dust it kicks up', 1, 0, 2, .05, ' x'],
    ['cu.more', 'After a broken shield: how much bigger', 1.2, 1, 2, .05, ' x'],
    ['cu.hot', 'Hot color', '#fff6d2', 0, 0, 0, 'color'],
    ['cu.body', 'Color', '#ff8a1f', 0, 0, 0, 'color'],
    ['cu.deep', 'Dark color', '#d9480f', 0, 0, 0, 'color'],
    ['cu.sHot', 'After a broken shield: hot color', '#f0f9ff', 0, 0, 0, 'color'],
    ['cu.sBody', 'After a broken shield: color', '#2f8dff', 0, 0, 0, 'color'],
    ['cu.sDeep', 'After a broken shield: dark color', '#1a48cc', 0, 0, 0, 'color']
  ]);
  const S = set('cu');
  const LEAN = .8;
  const BACK = .7; // and back toward him when he punches up the screen, or it would be squeezed to a sliver
  const GLOW = 46; // how far the glow goes past its edges, units

  /* spot: along it (0 his feet, 1 over his head), units in from its outer edge, how thick it is there, a number of its own. what: how far its head has come, how far its tail is eaten, how solid, 1 for the strong one */
  const VERT = `attribute vec4 spot, what; varying vec4 vS; flat varying vec4 vW;
void main() { vS = spot; vW = what; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  /* premultiplied: color with no cover only adds light */
  const FRAG = `precision highp float; precision highp int;
uniform float uTorn, uGlow; uniform vec3 uHot, uBody, uDeep, uSHot, uSBody, uSDeep;
varying vec4 vS; flat varying vec4 vW;
GLSL_NOISE
void main() {
  bool strong = vW.w > 0.5; vec3 hot = strong ? uSHot : uHot, body = strong ? uSBody : uBody, deep = strong ? uSDeep : uDeep;
  float u = vS.x, in1 = vS.y, thick = max(vS.z, 0.01), v = in1 / thick;
  /* long streaks that run along it: they tear its inside and make its tail go in strands */
  float seed = floor(vS.w + 0.5), a = noise(vec2(in1 / 13.0, u * 3.2), seed), b = noise(vec2(in1 / 30.0 + 9.0, u * 7.0), seed + 3.0);   // a seed that is not whole is a little different on every pixel: speckles
  float inner = thick * (1.0 - uTorn * (0.42 * b * smoothstep(0.0, 0.3, u))) - in1;
  float head = (vW.x - u - 0.05 * v) * 700.0, tail = (u - vW.y * 1.35 + 0.35 * a) * 700.0;
  float d = min(min(in1, inner), min(head, vW.y > 0.0 ? tail : 1e3));
  float solid = clamp(d / max(fwidth(d), 0.01) + 0.5, 0.0, 1.0) * smoothstep(1.0, 4.0, thick) * step(-1.5, min(in1, inner));
  float heat = 1.0 - v + 0.30 * (a - 0.5);                                  // the outside of the scoop is the hottest
  vec3 col = mix(deep, body, smoothstep(0.24, 0.30, heat));
  col = mix(col, hot, smoothstep(0.50, 0.56, heat - 0.55 * vW.y) * step(5.0, in1));        // a rim of color stays round the white
  float off = max(max(-in1, (in1 - thick) / 0.6), 0.0) / ${GLOW}.0, near = max(1.0 - off, 0.0);
  float g = near * near * smoothstep(-0.08, 0.06, min(vW.x - u, u - vW.y * 1.2 + 0.1)) * uGlow * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u) * (1.0 - vW.y);
  gl_FragColor = vec4(col * solid + body * g * (1.0 - solid), solid) * vW.z;
}`;

  const uniforms = {};
  for (const k of ['Torn', 'Glow']) uniforms['u' + k] = { value: 0 };
  const COLORS = { uHot: 'hot', uBody: 'body', uDeep: 'deep', uSHot: 'sHot', uSBody: 'sBody', uSDeep: 'sDeep' };
  for (const k in COLORS) uniforms[k] = { value: new THREE.Vector3() };

  const SIZE = 11;
  function mesh(name, room, frag, order) {
    const buf = new THREE.InterleavedBuffer(new Float32Array(room * SIZE), SIZE).setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    for (const [k, w, at] of [['position', 3, 0], ['spot', 4, 3], ['what', 4, 7]]) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      name, vertexShader: VERT, fragmentShader: frag, uniforms,
      side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false,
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
  let scoop = null;
  let cold = 3; // the first pictures draw one triangle of nothing, so the shader is ready before the first punch
  import('../glsl.js')
    .then(({ GLSL }) => {
      scoop = mesh('uppercut', 6000, FRAG.replace('GLSL_NOISE', () => GLSL.NOISE), 6.4);
    })
    .catch(e => console.error('Could not make the uppercut', e));

  const smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const FROM = -128 * Math.PI / 180; // where on its round it starts: under and behind him. 0 is straight ahead, 90 straight up
  const TO = 112 * Math.PI / 180;
  const N = 40;

  function draw(q, head, eaten, live, k) {
    const big = q.strong ? S.more : 1;
    const long = q.r * S.long * (q.strong ? 1 + (S.more - 1) * .4 : 1);
    const high = S.tall * big;
    const grow = .94 + .08 * k;
    const ra = long * .66 * grow; // half as long and half as high as the whole round
    const rz = high * .5 * grow;
    const ca = long - ra;
    const cz = rz + 14 + 26 * k;
    const lean = LEAN * (1.1 + .35 * q.dy) * (1 - Math.abs(q.dx)) * q.side;
    const what = [head, eaten, live, q.strong];
    /* the spot at angle t, e units outside its line */
    const at = (t, e) => {
      const l = Math.hypot(Math.cos(t) * rz, Math.sin(t) * ra) || 1;
      const up = Math.max(9, cz + Math.sin(t) * rz + (Math.sin(t) * ra / l) * e);
      const b = -26 * Math.sign(q.dx || 1) * (1 - Math.abs(q.dy)) + (up - rz * .85) * lean;
      const a = ca + Math.cos(t) * ra + (Math.cos(t) * rz / l) * e - (up - rz) * BACK * Math.max(0, q.dy);
      return [q.x + q.dx * a - q.dy * b, q.y + q.dy * a + q.dx * b, up];
    };
    const row = i => {
      const u = i / N;
      const t = FROM + (TO - FROM) * u;
      const w = S.thick * big * Math.sin(Math.PI * u ** .95) ** 1.25;
      /* in three lanes: the glow outside, the crescent, the glow inside */
      return [-GLOW, 0, w, w + GLOW * .6].map(d => [at(t, -d), [u, d, w, q.seed]]);
    };
    let was = row(0);
    for (let i = 1; i <= N; i++) {
      const now = row(i);
      for (let j = 0; j < 3; j++) for (const [p, s] of [was[j], was[j + 1], now[j + 1], was[j], now[j + 1], now[j]]) scoop.put(p, s, what);
      was = now;
    }
  }

  const strongOf = o => (o.strong ? 1 : 0);
  const start = o => ({ d: .01, t: 0, hit: -1, u: o.u, x: o.x ?? o.u.x, y: o.y ?? o.u.y, dx: o.dx, dy: o.dy, r: o.r, wide: o.wide, strong: strongOf(o), side: o.dx < 0 ? -1 : 1, seed: Math.floor(Math.random() * 90) });
  function upperTell(o) {
    plays = plays.filter(q => q.u !== o.u || q.hit >= 0);
    plays.push({ ...start(o), x: o.u.x, y: o.u.y, d: Math.max(.01, o.d || .18) });
  }
  function upperHit(o) {
    plays = plays.filter(q => q.u !== o.u || q.hit >= 0);
    const q = { ...start(o), hit: 0 };
    plays.push(q);
    if (!env.dustKick || !S.dust) return;
    /* dust thrown forward off the street, on both sides of the scoop */
    for (const s of [-1, 1]) {
      const b = q.wide * .55 * s;
      env.dustKick(q.x + q.dx * q.r * .5 - q.dy * b, q.y + q.dy * q.r * .5 + q.dx * b, q.dx, q.dy, 1, { size: 80 * S.dust, life: .5 }, s > 0);
    }
  }

  let plays = [];
  function uppering(dt, items) {
    if (!scoop) return;
    scoop.n = 0;
    if (cold) {
      cold--;
      for (let i = 0; i < 3; i++) scoop.put([0, 0, -900], [0, 0, 1, 1], [0, 0, 0, 0]);
    }
    const LAST = .12; // called off: how long the wind up takes to fade
    for (const q of plays) {
      if (q.hit < 0) {
        /* the wind up: only its low end, sweeping up to his fist */
        q.t += dt;
        [q.x, q.y] = env.POS ? env.POS(q.u) : [q.u.x, q.u.y];
        const live = 1 - smooth(q.d + .06, q.d + LAST, q.t);
        if (live > 0) draw(q, .3 * smooth(0, 1, q.t / q.d), 0, live, 0);
        continue;
      }
      q.hit += dt;
      const k = q.hit / S.time;
      if (k >= 1) continue;
      draw(q, .3 + .8 * (1 - (1 - clamp(k / .28, 0, 1)) ** 2), smooth(.3, 1, k), 1, k);
      if (S.light > 0) {
        const a = q.r * (.3 + .4 * Math.min(1, k * 3));
        env.light({ x: q.x + q.dx * a, y: q.y + q.dy * a, z: 60 + 200 * k, r: q.r * .9, color: S[q.strong ? 'sBody' : 'body'], power: S.light * (1 - k) });
      }
    }
    plays = plays.filter(q => (q.hit < 0 ? q.t < q.d + LAST : q.hit < S.time));
    uniforms.uTorn.value = S.torn;
    uniforms.uGlow.value = S.glow;
    for (const k in COLORS) uniforms[k].value.set(...hex(S[COLORS[k]]));
    scoop.done(items);
  }

  env.wipe.push(() => {
    plays = [];
  }); // a new match
  return { upperTell, upperHit, uppering };
};
