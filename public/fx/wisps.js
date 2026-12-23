'use strict';
/* Thin smoke that rises as one ribbon, for anything that smoulders: a cigarette, a wick, a hot barrel. It leaves the tip as a thread, sways in long bends, turns over (narrow where it turns), slows down at the top, where the bends close into curls, opens up in the middle and is gone.
   Ask again every picture for as long as it should smoke. When nobody asks any more, what is in the air drifts on and fades.
     wisp(key, x, y, z, { size, life, rise, long, power })   smoke from that spot. key: any name, one for each thing that smokes
       size: 1 is a cigarette in a hand, life: seconds, rise: units, long: how far it may trail behind something that moves
     wisping()                                               world.js, once a picture, after all of those
   Every piece remembers where it left the tip, so smoke stays behind when the tip moves. All of it is one draw call. Drawing only, on the game's clock */
(window.Effects ||= {}).wisps = env => {
  const { R, fx, set, clamp } = env;
  const THREE = R.three;
  fx('Cigarette smoke', [
    ['wisp.on', 'Wispy ribbon (0 = the old puffs)', 1, 0, 1, 1, ''],
    ['wisp.power', 'How strong', .95, 0, 1, .02, ''],
    ['wisp.wide', 'Ribbon width', 1, .2, 4, .05, ' x'],
    ['wisp.rise', 'How high it rises', 165, 20, 400, 5, ' units'],
    ['wisp.life', 'How long it lasts', 2.4, .5, 5, .1, ' s'],
    ['wisp.long', 'Longest trail when he moves', 330, 50, 1000, 10, ' units'],
    ['wisp.sway', 'Size of the curls', 1, 0, 3, .05, ' x'],
    ['wisp.bends', 'How many bends', 1, .2, 3, .05, ' x'],
    ['wisp.turns', 'How often the ribbon turns over', 1, 0, 3, .05, ' x'],
    ['wisp.fill', 'How solid between its edges', .5, 0, 1, .02, ''],
    ['wisp.second', 'Second thin thread', .7, 0, 1, .05, ''],
    ['wisp.q', 'Smoke behind the thrown cigarette', .75, 0, 1, .05, ''],
    ['wisp.light', 'Edge color', '#f4f5f6', 0, 0, 0, 'color'],
    ['wisp.dark', 'Inner color', '#9aa3ab', 0, 0, 0, 'color']
  ]);
  const S = set('wisp');

  /* aAt: a spot on the middle line. aDir: which way the line runs there. aInfo: side (-1 or 1), half the width, how old (0 to 1), how strong. aMore: how far it has turned over, its number for the noise, how far along */
  const VERT = `
attribute vec3 aAt, aDir, aMore; attribute vec4 aInfo;
varying vec4 vI; varying vec3 vM;
void main() {
  vI = aInfo; vM = aMore;
  vec4 p = viewMatrix * vec4(aAt, 1.0);
  vec2 d = (viewMatrix * vec4(aDir, 0.0)).xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0, 1.0);
  p.xy += vec2(-d.y, d.x) * aInfo.x * aInfo.y;
  gl_Position = projectionMatrix * p;
}`;
  const FRAG = `precision highp float; precision highp int;
uniform float uIds, uFill; uniform vec3 uLight, uDark;
varying vec4 vI; varying vec3 vM;
GLSL_NOISE
void main() {
  if (uIds > 0.5) discard;
  float v = vI.x, e = 1.0 - abs(v), half1 = vI.y, old = vI.z, px = max(fwidth(v), 1e-4);
  float n = noise(vec2(vM.z * 0.035, v * 0.8), vM.y), fine = noise(vec2(vM.z * 0.09, v * 1.7 + 4.0), vM.y + 5.0);
  /* two light edges, never both the same, and a see-through sheet between them, darker toward the side that is turned away */
  float side = 0.5 + 0.5 * v * clamp(cos(vM.x) * 2.0, -1.0, 1.0), rim = mix(0.2, 0.62, side) * mix(1.15, 0.75, old) * (0.75 + 0.5 * n);
  float edge = 1.0 - smoothstep(rim * 0.45, rim, e), thin = 1.0 - smoothstep(1.2, 3.6, half1); edge = max(edge, thin);
  float open1 = smoothstep(0.4, 0.85, old + (n - 0.5) * 0.5), sheet = uFill * (0.55 + 0.6 * side) * (1.0 - open1);
  float a = mix(sheet, 1.0, edge) * smoothstep(0.0, px * 1.4 + 0.05 + 0.3 * old, e);
  /* it tears before it goes */
  float gone = smoothstep(0.5, 1.0, old); a *= smoothstep(gone * 1.15 - 0.3, gone * 1.15 + 0.12, n * 0.65 + fine * 0.35) * (1.0 - smoothstep(0.72, 1.0, old)) * mix(1.0, 0.72, old);
  a = clamp(a * vI.w, 0.0, 1.0);
  gl_FragColor = vec4(mix(uDark, uLight, clamp(edge * 0.85 + side * 0.3, 0.0, 1.0)) * a, a);
}`;
  const PTS = 160; // spots in one ribbon at most
  const MOST = PTS * 48;
  const at = new Float32Array(MOST * 6);
  const dir = new Float32Array(MOST * 6);
  const info = new Float32Array(MOST * 8);
  const more = new Float32Array(MOST * 6);
  const geo = new THREE.BufferGeometry();
  const parts = [['aAt', at, 3], ['aDir', dir, 3], ['aInfo', info, 4], ['aMore', more, 3]].map(([k, a, n]) => {
    const q = new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(k, q);
    return q;
  });
  geo.setAttribute('position', parts[0]);
  const index = new THREE.BufferAttribute(new Uint16Array(MOST * 6), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(index);
  geo.setDrawRange(0, 0);
  const uniforms = { uIds: { value: 0 }, uFill: { value: .4 }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uDark: { value: new THREE.Vector3(.6, .6, .6) } };
  let mesh = null;
  import('../glsl.js')
    .then(async ({ GLSL }) => {
      const mat = new THREE.ShaderMaterial({
        name: 'wisps', vertexShader: VERT, fragmentShader: FRAG.replace('GLSL_NOISE', () => GLSL.NOISE), uniforms,
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
      });
      const q = new THREE.Mesh(geo, mat);
      q.frustumCulled = false;
      q.renderOrder = 5.3; // over the flames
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
    .catch(e => console.error('Could not make the smoke', e));

  /* ribbons in the air. pts: [x, y, z, when it left, bend, how far along], the newest last */
  let live = new Map();
  let loose = [];
  let count = 0;
  const wispy = () => S.on >= .5;

  function wisp(key, x, y, z, { size = 1, life = 1, rise = 1, long = 1, power = 1 } = {}) {
    if (!wispy()) return;
    const now = env.NOW;
    let w = live.get(key);
    const far = w ? Math.hypot(x - w.x, y - w.y, z - w.z) : 0;
    if (w && (far > 260 || now - w.t > .3 || now < w.t)) {
      loose.push(w); // he blinked, or was out of sight
      w = null;
    }
    if (!w) {
      w = { x, y, z, t: now, bend: count * 2.1, run: 0, pts: [], seed: 1 + (count++ % 40) };
      live.set(key, w);
    }
    Object.assign(w, { size, life: S.life * life, rise: S.rise * rise, long: S.long * long, power: S.power * power });
    /* new pieces between where the tip was and where it is, so a slow picture leaves no corners */
    const dt = now - w.t;
    const step = Math.max(.016, w.life / 150);
    const last = w.pts[w.pts.length - 1];
    const due = last ? Math.max((now - last[3]) / step, Math.hypot(x - last[0], y - last[1], z - last[2]) / 9) : 1;
    const bend = w.bend + (dt * 7.6 + far * .026) * S.bends;
    if (due >= 1) {
      const n = clamp(Math.floor(Math.max(far / 9, dt / step)), 1, 24);
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        w.pts.push([w.x + (x - w.x) * k, w.y + (y - w.y) * k, w.z + (z - w.z) * k, w.t + dt * k, w.bend + (bend - w.bend) * k, w.run + (far + dt * 60) * k]);
      }
      if (w.pts.length > PTS - 1) w.pts.splice(0, w.pts.length - PTS + 1);
    }
    /* air rounds off the corners a swinging hand leaves, more the longer they hang there */
    const soft = Math.min(.45, dt * 11);
    for (let i = 1; i < w.pts.length - 1; i++) {
      const [a, p, b] = [w.pts[i - 1], w.pts[i], w.pts[i + 1]];
      for (let j = 0; j < 3; j++) p[j] += ((a[j] + b[j]) / 2 - p[j]) * soft;
    }
    w.run += far + dt * 60;
    w.bend = bend;
    w.x = x;
    w.y = y;
    w.z = z;
    w.t = now;
  }

  let verts = 0;
  let tris = 0;
  const line = Array.from({ length: PTS }, () => new Float32Array(7));
  /* one ribbon. thread: the thin second one, which leaves the first on its way up */
  function ribbon(w, now, thread, still) {
    const list = still ? w.pts : [...w.pts, [w.x, w.y, w.z, w.t, w.bend, w.run]];
    const n = Math.min(PTS, list.length);
    if (n < 3 || verts + n * 2 > MOST * 2 - 2) return;
    const s = w.size;
    for (let i = 0; i < n; i++) {
      const p = list[list.length - n + i];
      const k = clamp((now - p[3]) / w.life, 0, 1);
      const old = clamp(Math.max(k, (w.run - p[5]) / (w.long + w.life * 60)), 0, 1);
      const b = p[4] + (thread ? k * 2.4 : 0);
      /* long bends down low, wide curls once it has slowed down. Uneven on purpose */
      const a = b + 1.1 * Math.sin(b * .37 + w.seed);
      const out = (16 * k + 22 * k * k) * s * S.sway * (.7 + .3 * Math.sin(b * .61 + w.seed * 2)) * (thread ? 1.35 : 1);
      const q = line[i];
      q[0] = p[0] + Math.sin(a) * out + 14 * k * k * s;
      q[1] = p[1] + Math.cos(a * .93) * out * .8;
      q[2] = p[2] + w.rise * (1 - (1 - k) ** 2.1) + Math.sin(a * .7) * out * .25;
      const turn = (b * .62 + Math.sin(b * .23 + w.seed)) * S.turns + (thread ? 1.3 : 0);
      const c = Math.abs(Math.cos(turn));
      q[3] = (1.5 + (thread ? 1.8 : 14) * Math.min(1, k * 3.2) ** .8 * (.1 + .9 * c * c)) * s * S.wide;
      q[4] = old;
      q[5] = turn;
      q[6] = p[5];
    }
    /* never wider than the bend it is in, or the inside folds into corners */
    for (let i = 1; i < n - 1; i++) {
      const [a, q, b] = [line[i - 1], line[i], line[i + 1]];
      const [ux, uy, uz, vx, vy, vz] = [q[0] - a[0], q[1] - a[1], q[2] - a[2], b[0] - q[0], b[1] - q[1], b[2] - q[2]];
      const l = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) || 1;
      const angle = Math.acos(clamp((ux * vx + uy * vy + uz * vz) / l, -1, 1));
      q[3] = Math.min(q[3], 1.2 + (.75 * Math.sqrt(l)) / Math.max(angle, .02));
    }
    for (let j = 0; j < 4; j++) for (let i = 1; i < n - 1; i++) line[i][3] = (line[i - 1][3] + 2 * line[i][3] + line[i + 1][3]) / 4;
    const first = verts;
    const power = w.power * (thread ? S.second : 1);
    for (let i = 0; i < n; i++) {
      const q = line[i];
      const a = line[Math.max(0, i - 1)];
      const b = line[Math.min(n - 1, i + 1)];
      /* both ends run out thin once it has come off the tip */
      const end = still ? Math.min(1, (n - 1 - i) / 14) : 1;
      for (const v of [-1, 1]) {
        at.set([q[0], q[1], q[2]], verts * 3);
        dir.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], verts * 3);
        info.set([v, q[3] * (.3 + .7 * end), q[4], power * end], verts * 4);
        more.set([q[5], w.seed + (thread ? 50 : 0), q[6]], verts * 3);
        verts++;
      }
      if (i) {
        const j = first + i * 2;
        index.array.set([j - 2, j - 1, j, j - 1, j + 1, j], tris * 3);
        tris += 2;
      }
    }
  }

  let plays = [];
  function wisping() {
    for (const p of plays) p();
    plays = plays.filter(p => !p.done);
    if (!mesh) return;
    const now = env.NOW;
    verts = tris = 0;
    for (const [k, w] of live) {
      if (wispy() && now >= w.t && now - w.t < .12) continue;
      live.delete(k);
      loose.push(w);
    }
    loose = loose.filter(w => wispy() && now >= w.t && now - w.t < w.life).slice(-20);
    for (const w of [...loose, ...live.values()]) {
      while (w.pts.length && now - w.pts[0][3] > w.life) w.pts.shift();
      const still = loose.includes(w);
      if (S.second > 0) ribbon(w, now, true, still);
      ribbon(w, now, false, still);
    }
    mesh.visible = tris > 0;
    geo.setDrawRange(0, tris * 3);
    if (!tris) return;
    for (const q of [...parts, index]) {
      q.clearUpdateRanges();
      q.addUpdateRange(0, q === index ? tris * 3 : verts * q.itemSize);
      q.needsUpdate = true;
    }
    uniforms.uFill.value = S.fill;
    uniforms.uLight.value.fromArray(env.hex(S.light));
    uniforms.uDark.value.fromArray(env.hex(S.dark));
  }
  env.wipe.push(() => {
    live = new Map();
    loose = [];
    plays = [];
    if (mesh) mesh.visible = false;
  }); // a new match

  /* in the library (library.js) */
  const show = (T, f) => {
    const t0 = env.NOW;
    const p = () => {
      const t = env.NOW - t0;
      if (t >= T) p.done = true;
      else f(t);
    };
    plays.push(p);
  };
  env.lib({ name: 'Wispy smoke', kind: 'Smoke', use: "wisp('name' + u.id, x, y, z) every picture, from the tip of anything that smoulders", play: p => show(4, () => wisp('show', p.x, p.y, p.z)) });
  env.lib({ name: 'Wispy smoke behind something that flies', kind: 'Smoke', use: "wisp('name' + s.id, x, y, z, { life: .5, rise: .3, long: 3 }) every picture", play: p => show(.7, t => wisp('fly', p.x + p.dx * t * 700, p.y + p.dy * t * 700, p.z, { life: .5, rise: .3, long: 3 })) });
  return { wisp, wisping, wispy, get wispQ() { return S.q; } };
};
