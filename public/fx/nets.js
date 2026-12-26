'use strict';
/* Five looks for a thrown net. Snorkel's E is number 2, the lane rope, Cameron's pick. The others are kept in the effects library. Any champion can throw one.
     netFly({ id, kind, x, y, dx, dy, from: [x, y, z], wide, left, v, own })   every picture while it flies. id: any key, from: where it left the hand
       left: how far it still goes, v: how fast. With those it fades over the last FADE units and is gone when it gets there, so a miss never hangs still. own: this page moves it itself, so it stops being asked for exactly where it stopped
     netLand({ kind, x, y, dx, dy, time, target })               once, when it catches somebody. It takes over the one in the air and wraps them for so long. target can be left out: then it is whoever stands there
     netsStep(dt), netsClear()                                   world.js
   Stop asking for a net that caught nobody and it drops on the street.
   kind: 1 rope net (a spinning throw net of thick water ropes), 2 lane rope (the floats that divide a swimming pool), 3 whirlpool, 4 breaking wave, 5 pool light (the web of light on the floor of a pool).
   Every net is one sheet of spots, at(q, a, v). It has a place for each spot in the air and one round the body, and the catch is the way from the first to the second.
   Everything is a real shape with its own light and shadow. It is drawn like the chains (chains.js): into a picture of its own, laid on the glow layer, and hidden by whoever stands in front.
   Drawing only, on the game's clock */
(window.Effects ||= {}).nets = env => {
  const { R, PITCH, clamp, fly, fx } = env;
  const THREE = R.three;
  const TAU = Math.PI * 2;
  /* waterInk: the same water in other colors, for a second copy of it (styles.js) */
  const F = k => (env.waterInk && env.waterInk[k]) ?? window.FX.get(k);

  fx('Snorkel E: new nets', [
    ['net.size', 'Size in the air', .75, .4, 2, .05, ' x'],
    ['net.thick', 'Thickness of ropes and floats', 1, .4, 2, .05, ' x'],
    ['net.open', 'Fully open after', 230, 20, 700, 10, ' units'],
    ['net.spin', 'How fast it turns', 1, 0, 3, .05, ' x'],
    ['net.catch', 'Time to close round somebody', .17, .05, .6, .01, ' s'],
    ['net.squeeze', 'Tugs while it holds', 0, 0, 3, .05, ' x'],
    ['net.splash', 'Splash', 1, 0, 2.5, .05, ' x'],
    ['net.bloom', 'Glow of the bright parts', .16, 0, 2, .02, ' x'],
    ['net.halo', 'Glow round it', .22, 0, 2, .05, ' x'],
    ['net.shadow', 'Shadow on the street', .5, 0, 1, .02, ' x'],
    ['net.light', 'Light on the street', .6, 0, 3, .05, ' x'],
    ['net.deep', 'Dark water', '#03164a', 0, 0, 0, 'color'],
    ['net.body', 'Water', '#0a63e8', 0, 0, 0, 'color'],
    ['net.lit', 'Lit water', '#4cc4ff', 0, 0, 0, 'color'],
    ['net.foam', 'Foam and shine', '#f2fbff', 0, 0, 0, 'color']
  ]);

  const S = k => F('net.' + k);
  const smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const rnd = (i, s) => {
    const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5;
    return h - Math.floor(h);
  };
  const EYE = [0, -Math.cos(PITCH), Math.sin(PITCH)];
  const Y = [0, Math.sin(PITCH), Math.cos(PITCH)];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const unit = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /* ---------- how it is painted ---------- */
  const WATER = 0, SPOUT = 1, WAVE = 2, WEB = 3, CROWN = 4, PLASTIC = 5, SHADOW = 6;
  const col = () => ({ value: new THREE.Color() });
  const U = {
    uIds: { value: null }, uDeep: { value: null }, uSee: { value: new THREE.Vector4(1, 2, 1, 1) }, uBox: { value: new THREE.Vector4() },
    uTime: { value: 0 }, cDeep: col(), cBody: col(), cLit: col(), cFoam: col()
  };
  /* is somebody with an ink line in front of this spot? The same as in chains.js */
  const HIDE = `precision highp float; precision highp int;
uniform sampler2D uIds; uniform highp sampler2D uDeep; uniform highp vec4 uSee, uBox;
float nearer(highp vec2 p, highp float z, out bool who) {
  ivec2 q = ivec2(floor(p)); vec4 id = texelFetch(uIds, q, 0);
  who = id.r + id.b > 0.002; if (!who) return 0.0;
  highp float m = uSee.x * uSee.y / (uSee.y - texelFetch(uDeep, q, 0).r * (uSee.y - uSee.x));
  return step(m + 1.0, z);
}
float hidden() {
  highp vec2 p = gl_FragCoord.xy * uSee.z;
  if (p.x < uBox.x + 1.0 || p.y < uBox.y + 1.0 || p.x >= uBox.z - 1.0 || p.y >= uBox.w - 1.0) return 0.0;
  highp float z = 1.0 / gl_FragCoord.w; bool who; float h = nearer(p, z, who); if (who) return h;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; h = max(h, nearer(p + vec2(cos(a), sin(a)) * uSee.w, z, who)); }
  return h;
}
`;
  const VS = `attribute vec2 aSpot; attribute vec4 aInfo; varying vec3 vN, vAt; varying vec2 vQ; varying vec3 vI; flat varying float vKind;
void main() { vN = normal; vAt = position; vQ = aSpot; vKind = aInfo.x; vI = aInfo.yzw; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
  /* vI: how hot, how far gone (0 whole, 1 nothing left), and one number of its own */
  const FS = HIDE + `uniform float uTime; uniform vec3 cDeep, cBody, cLit, cFoam;
varying vec3 vN, vAt; varying vec2 vQ; varying vec3 vI; flat varying float vKind;
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { return vec2(h21(p), h21(p + 71.7)); }
float haze(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
/* the web of light on the floor of a pool: far from the edge between two cells is dark, on the edge is bright. around: it closes after so many cells across */
float web(vec2 p, float around) {
  vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g; c.x = mod(c.x, around); vec2 o = h22(c); o = 0.5 + 0.36 * sin(uTime * 3.2 + 6.2832 * o); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a;
}
/* water with a thick body: dark where you look through it, light gathered on the side away from the sun, a bright rim, a hard shine */
vec3 water(vec3 n, vec3 e, float heat) {
  vec3 L = normalize(vec3(-0.45, -0.3, 0.84)); float face = max(dot(n, e), 0.0), rim = pow(1.0 - face, 2.4), back = pow(clamp(dot(-n, normalize(L - e * 0.55)) * 0.5 + 0.55, 0.0, 1.0), 3.0);
  vec3 r = reflect(-e, n); float sky = smoothstep(0.35, 0.95, r.z), sun = smoothstep(0.86, 0.95, dot(r, L));
  vec3 c = mix(cDeep, cBody, clamp(0.2 + 0.85 * back + 0.4 * sky, 0.0, 1.0)); c = mix(c, cLit, clamp(back * back * 0.9 + rim * 0.75, 0.0, 1.0)); c *= 1.3; c += cFoam * (sun * 1.25 + rim * rim * 0.35);
  return mix(mix(c, cLit * 1.1, smoothstep(0.0, 0.5, heat)), cFoam * 1.35, smoothstep(0.45, 1.0, heat));
}
void main() {
  if (vKind > 5.5) { float a = vI.x * (1.0 - vI.y) * smoothstep(1.0, 0.35, abs(vQ.y)); if (a < 0.01 || hidden() > 0.5) discard; gl_FragColor = vec4(cDeep * 0.12 * a, a); return; }
  vec3 e = normalize(cameraPosition - vAt), n = normalize(vN); bool front = dot(n, e) > 0.0; if (!front) n = -n;
  float gone = vI.y, heat = vI.x, cut = haze(vAt.xy * 0.045 + vAt.z * vec2(0.03, 0.05)) * 0.65 + haze(vAt.xz * 0.11 + 9.0) * 0.35; vec3 c;
  if (vKind < 0.5) { /* a rope of water: strands wind round it */
    float w = sin((vQ.x * 2.0 + vQ.y * vI.z) * 6.2832); vec3 t = normalize(cross(n, normalize(dFdx(vAt) + 1e-5))); if (vI.z > 0.0) n = normalize(n + t * cos((vQ.x * 2.0 + vQ.y * vI.z) * 6.2832) * 0.42);
    c = water(n, e, heat); if (vI.z > 0.0) c *= 0.62 + 0.38 * smoothstep(-0.9, 0.1, w); }
  else if (vKind < 1.5) { /* the whirlpool: bands that wind inward, foam on their backs, dark between them */
    float turn = vQ.x * 3.0 + vQ.y * vI.z - uTime * 1.5, s = fract(turn), band = smoothstep(0.0, 0.5, s) * smoothstep(1.0, 0.72, s), torn = haze(vec2(vQ.x * 34.0 - uTime * 14.0, vQ.y * 9.0)), fine = haze(vec2(vQ.x * 80.0 - uTime * 26.0, vQ.y * 22.0));
    n = normalize(n + vec3(0.0, 0.0, 1.0) * (band - 0.5) * 0.9); c = water(n, e, 0.0) * (0.35 + 0.9 * band); float fo = band * (0.72 + 0.3 * torn) + fine * 0.12; c = mix(c, mix(cLit * 1.25, cFoam * 1.3, smoothstep(0.86, 0.98, fo)), smoothstep(0.66, 0.86, fo)); if (!front) c *= 0.45; c = mix(c, cFoam * 1.3, heat);
    cut = mix(cut, band * (0.75 + 0.35 * torn), 0.9); if (vQ.y > 0.86) cut -= (vQ.y - 0.86) * 5.0 * torn; }
  else if (vKind < 2.5) { /* the wave: streaks pulled up its face, a net of foam that tears open toward the lip */
    vec2 p = vec2(vQ.x * 13.0, vQ.y * 5.0 - uTime * 3.4); float f = web(p + (haze(p * 1.4) - 0.5) * 0.7, 1000.0), high = vQ.y, line = smoothstep(0.26 * (0.35 + high), 0.0, f), run = haze(vec2(vQ.x * 60.0, vQ.y * 3.0 - uTime * 5.0)), lip = smoothstep(0.8, 0.97, high + (run - 0.5) * 0.2);
    n = normalize(n + vec3(run - 0.5, 0.0, 0.5 - run) * 0.7); c = water(n, e, 0.0); c = mix(c, cLit, 0.55 * smoothstep(0.45, 0.85, high) * (front ? 0.6 : 1.0)); c *= 0.62 + 0.5 * run; c = mix(c, cFoam * 1.12, clamp(line * (0.45 + 0.6 * high) + lip, 0.0, 1.0)); c = mix(c, cFoam * 1.3, heat);
    cut = min(1.0, cut * 0.5 + line * 0.5 + lip * 0.3 + 0.12); }
  else if (vKind < 3.5) { /* pool light: a thick web of light on dark clear water */
    float around = 1000.0; vec2 p = vec2(cos(vQ.x * 6.2832), sin(vQ.x * 6.2832)) * vQ.y * vI.z + 20.0; p.y += (haze(vec2(vAt.z * 0.02, uTime)) - 0.5) * 0.3; float f = web(p, around), line = smoothstep(0.17, 0.03, f), soft = exp(-f * 5.5), edge = smoothstep(0.93, 0.97, vQ.y);
    float rim = pow(1.0 - max(dot(n, e), 0.0), 2.0); c = mix(cDeep * 0.8, cBody, soft * 0.8 + rim * 0.5); c = mix(c, cLit * 1.15, clamp(soft * soft * 1.1, 0.0, 1.0)); c = mix(c, cFoam * 1.7, max(line, edge)); if (!front) c *= 0.5; c = mix(c, cFoam * 1.6, heat);
    cut = cut * 0.45 + line * 0.55; float a = mix(0.62, 1.0, clamp(line + soft, 0.0, 1.0)); if (gone > 0.0) { float g = gone * 1.1 - 0.05; if (cut < g) discard; c = mix(cFoam * 1.9, c, smoothstep(0.0, 0.12, cut - g)); } if (hidden() > 0.5) discard; gl_FragColor = vec4(c * a, a); return; }
  else if (vKind < 4.5) { /* the crown of a splash: thin at the top, foam at its edge */
    float run = haze(vec2(vQ.x * 46.0, vQ.y * 2.0 - uTime * 4.0)); n = normalize(n + vec3(run - 0.5, 0.5 - run, 0.0) * 0.8); c = water(n, e, 0.0) * (0.55 + 0.6 * run); c = mix(c, cFoam * 1.15, smoothstep(0.62, 0.95, vQ.y + (run - 0.5) * 0.35)); if (!front) c *= 0.6; cut = cut * 0.5 + run * 0.5; }
  else { /* the plastic of a lane rope: heat is which color, the third number how white hot */
    vec3 L = normalize(vec3(-0.45, -0.3, 0.84)), base = heat < 0.5 ? vec3(0.78, 0.02, 0.03) : heat < 1.5 ? vec3(0.86, 0.9, 0.94) : vec3(0.015, 0.13, 0.62); float d = dot(n, L) * 0.5 + 0.5, rib = 0.72 + 0.28 * smoothstep(-0.6, 0.4, sin(vQ.x * 6.2832 * 8.0));
    c = base * (0.16 + 0.95 * d * d) * mix(1.0, rib, vQ.y); c += cLit * pow(1.0 - max(dot(n, e), 0.0), 3.0) * 0.45; c += vec3(1.0) * smoothstep(0.9, 0.97, dot(reflect(-e, n), L)) * 0.8; c = mix(c, cFoam * 1.5, vI.z);
    if (gone > 0.0) { if (hidden() > 0.5) discard; float a = 1.0 - smoothstep(0.0, 1.0, gone); gl_FragColor = vec4(mix(c, cFoam * 0.7, smoothstep(0.0, 0.6, gone) * 0.7) * a, a); return; } }
  if (gone > 0.0) { float g = gone * 1.12 - 0.06; if (cut < g) discard; c = mix(cFoam * 1.2, c, smoothstep(0.0, 0.09, cut - g)); }
  if (hidden() > 0.5) discard;
  gl_FragColor = vec4(c, 1.0);
}`;
  const over = { transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

  /* one mesh for all of a kind, written anew every picture: place, direction, spot on the shape, and four numbers for the paint */
  const PER = 12;
  function heap(room, order, depth) {
    const data = new Float32Array(room * PER);
    const index = new Uint32Array(room * 6);
    const buf = new THREE.InterleavedBuffer(data, PER).setUsage(THREE.DynamicDrawUsage);
    const idx = new THREE.BufferAttribute(index, 1).setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
    geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(buf, 3, 3));
    geo.setAttribute('aSpot', new THREE.InterleavedBufferAttribute(buf, 2, 6));
    geo.setAttribute('aInfo', new THREE.InterleavedBufferAttribute(buf, 4, 8));
    geo.setIndex(idx);
    geo.setDrawRange(0, 0);
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ name: 'nets', vertexShader: VS, fragmentShader: FS, uniforms: U, depthWrite: depth, ...over }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    let n = 0;
    let m = 0;
    return {
      mesh,
      full: more => n + more > room,
      get at() {
        return n;
      },
      spot(p, d, u, v, kind, hot, gone, own) {
        const i = n * PER;
        data[i] = p[0]; data[i + 1] = p[1]; data[i + 2] = p[2];
        data[i + 3] = d[0]; data[i + 4] = d[1]; data[i + 5] = d[2];
        data[i + 6] = u; data[i + 7] = v;
        data[i + 8] = kind; data[i + 9] = hot; data[i + 10] = gone; data[i + 11] = own;
        n++;
      },
      quad(a, b, c, d) {
        index[m++] = a; index[m++] = b; index[m++] = c; index[m++] = a; index[m++] = c; index[m++] = d;
      },
      done() {
        geo.setDrawRange(0, m);
        if (m) {
          buf.clearUpdateRanges();
          buf.addUpdateRange(0, n * PER);
          buf.needsUpdate = true;
          idx.clearUpdateRanges();
          idx.addUpdateRange(0, m);
          idx.needsUpdate = true;
        }
        const was = m;
        n = m = 0;
        return was;
      }
    };
  }
  const solid = heap(60000, 1, true);
  const shade = heap(9000, 0, false);
  const inner = new THREE.Scene();
  inner.add(shade.mesh, solid.mesh);

  /* soft light behind a net, and the flash when it closes: cards that face the camera */
  const glowGeo = new THREE.InstancedBufferGeometry();
  glowGeo.setIndex([0, 1, 2, 0, 2, 3]);
  glowGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const glowBuf = new THREE.InstancedInterleavedBuffer(new Float32Array(40 * 8), 8).setUsage(THREE.DynamicDrawUsage);
  glowGeo.setAttribute('iAt', new THREE.InterleavedBufferAttribute(glowBuf, 4, 0));
  glowGeo.setAttribute('iB', new THREE.InterleavedBufferAttribute(glowBuf, 4, 4));
  glowGeo.instanceCount = 0;
  const glowMesh = new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({
    name: 'nets glow', uniforms: U, depthWrite: false, depthTest: false, ...over,
    vertexShader: `attribute vec4 iAt, iB; varying vec2 vP; varying vec4 vB; void main() { vP = position.xy; vB = iB; gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + vec3(1.0, 0.0, 0.0) * vP.x * iAt.w + vec3(0.0, ${Y[1].toFixed(4)}, ${Y[2].toFixed(4)}) * vP.y * iAt.w * iB.w, 1.0); }`,
    fragmentShader: HIDE + `uniform vec3 cBody, cLit, cFoam, cDeep; varying vec2 vP; varying vec4 vB;
void main() { float r = length(vP), a = pow(clamp(1.0 - r, 0.0, 1.0), 2.0); if (vB.y < 0.0) { /* mist */ a *= -vB.y; if (a < 0.004 || hidden() > 0.5) discard; gl_FragColor = vec4(cFoam * 0.7 * a, a); return; } if (a * (vB.x + vB.y) < 0.004 || vB.z > 0.5 && hidden() > 0.5) discard; gl_FragColor = vec4((mix(cBody, cLit, 0.35) * a * 0.55) * vB.x + cFoam * pow(a, 3.0) * 2.4 * vB.y + cLit * a * vB.y, a * vB.x * 0.3); }`
  }));
  glowMesh.frustumCulled = false;
  glowMesh.renderOrder = -1;
  inner.add(glowMesh);
  let glows = 0;
  /* soft: how strong the light is, hot: how strong the flash in its middle */
  const glow = (p, r, soft, hot = 0, tall = 1, behind = 1) => {
    if (glows >= 40 || r < 1) return;
    glowBuf.array.set([p[0], p[1], p[2], r, soft * S('halo'), hot, behind, tall], glows++ * 8);
  };

  /* the picture of its own, the same way as in chains.js */
  let pic = null;
  let idle = 0;
  let laidOn = false;
  let cold = 4;
  const laid = new THREE.Scene();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    name: 'nets picture', uniforms: { pic: { value: null } }, ...over, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D pic; varying vec2 vUv; void main() { gl_FragColor = texture2D(pic, vUv); }'
  }));
  const layer = { scene: laid, on: false, glow: .16, from: .9 };
  glass.frustumCulled = false;
  laid.add(glass);
  glass.onBeforeRender = (r, scene, camera) => {
    const out = r.getRenderTarget();
    const w = out ? out.width : 4;
    const h = out ? out.height : 4;
    const q = camera.userData.solid;
    if (!pic) {
      pic = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: r.getPixelRatio() < 1.5 ? 4 : 2 });
      glass.material.uniforms.pic.value = pic.texture;
    }
    if (pic.width !== w || pic.height !== h) pic.setSize(w, h);
    if (q && q.on) {
      U.uIds.value = q.ids;
      U.uDeep.value = q.depth;
      U.uSee.value.set(camera.near, camera.far, q.w / w, 2 * q.pr);
      U.uBox.value.set(...q.box);
    } else U.uBox.value.set(0, 0, 0, 0);
    const auto = r.autoClear;
    r.setRenderTarget(pic);
    r.autoClear = false;
    r.clear();
    r.render(inner, camera);
    r.setRenderTarget(out);
    r.autoClear = auto;
  };

  /* ---------- shapes ---------- */
  /* a round rope through a list of spots. r: how thick, a number or f(0 to 1). wind: how tight its strands wind, 0 is smooth */
  const SIDES = 7;
  const RING = Array.from({ length: SIDES + 1 }, (_, i) => [Math.cos(i / SIDES * TAU), Math.sin(i / SIDES * TAU)]);
  function rope(P, r, { hot = 0, gone = 0, wind = .03, kind = WATER, shadow = true } = {}) {
    const n = P.length;
    if (n < 2 || gone >= 1 || solid.full(n * (SIDES + 1))) return;
    const o = solid.at;
    let run = 0;
    for (let i = 0; i < n; i++) {
      const T = unit(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]));
      const A = unit(cross(Math.abs(T[2]) > .92 ? [0, 1, 0] : [0, 0, 1], T));
      const B = cross(T, A);
      const w = typeof r === 'function' ? r(i / (n - 1)) : r;
      const h = typeof hot === 'function' ? hot(i / (n - 1)) : hot;
      if (i) run += Math.hypot(...sub(P[i], P[i - 1]));
      for (let j = 0; j <= SIDES; j++) {
        const d = [A[0] * RING[j][0] + B[0] * RING[j][1], A[1] * RING[j][0] + B[1] * RING[j][1], A[2] * RING[j][0] + B[2] * RING[j][1]];
        solid.spot(add(P[i], d, w), d, j / SIDES, run, kind, h, gone, wind);
      }
    }
    for (let i = 0; i + 1 < n; i++)
      for (let j = 0; j < SIDES; j++) {
        const a = o + i * (SIDES + 1) + j;
        solid.quad(a, a + 1, a + SIDES + 2, a + SIDES + 1);
      }
    if (shadow) under(P, r, gone);
  }
  /* the shadow of a rope on the street, softer and wider the higher it is */
  function under(P, r, gone) {
    const s = S('shadow');
    const n = P.length;
    if (s <= 0 || shade.full(n * 2)) return;
    const o = shade.at;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)];
      const b = P[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const high = Math.max(0, P[i][2]);
      const w = (typeof r === 'function' ? r(i / (n - 1)) : r) * 1.5 + high * .035 + 2;
      const x = P[i][0] + high * .16;
      const y = P[i][1] + high * .1;
      for (const d of [-1, 1]) shade.spot([x - (b[1] - a[1]) / l * w * d, y + (b[0] - a[0]) / l * w * d, 3], EYE, 0, d, SHADOW, s, gone, 0);
    }
    for (let i = 0; i + 1 < n; i++) shade.quad(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2);
  }
  /* a round shadow */
  function pool(x, y, r, dark, gone = 0) {
    const s = S('shadow') * dark;
    if (s <= 0 || shade.full(50)) return;
    const o = shade.at;
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * TAU;
      shade.spot([x, y, 2.5], EYE, 0, 0, SHADOW, s, gone, 0);
      shade.spot([x + Math.cos(a) * r, y + Math.sin(a) * r, 2.5], EYE, 0, 1, SHADOW, s, gone, 0);
    }
    for (let i = 0; i < 24; i++) shade.quad(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2);
  }
  /* a sheet: at(u, v) gives the spot, u and v from 0 to 1. round: its left and right edge are the same line */
  function sheet(at, nu, nv, kind, { round = true, hot = 0, gone = 0, own = 0 } = {}) {
    if (gone >= 1 || solid.full((nu + 1) * (nv + 1))) return;
    const P = [];
    for (let j = 0; j <= nv; j++) {
      const row = [];
      for (let i = 0; i <= nu; i++) row.push(round && i === nu ? row[0] : at(i / nu, j / nv));
      P.push(row);
    }
    const o = solid.at;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const l = i ? i - 1 : round ? nu - 1 : 0;
        const r = i < nu ? i + 1 : round ? 1 : nu;
        const d = unit(cross(sub(P[j][r], P[j][l]), sub(P[Math.min(nv, j + 1)][i], P[Math.max(0, j - 1)][i])));
        solid.spot(P[j][i], d, i / nu, j / nv, kind, typeof hot === 'function' ? hot(i / nu, j / nv) : hot, typeof gone === 'function' ? gone(i / nu, j / nv) : gone, own);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = o + j * (nu + 1) + i;
        solid.quad(a, a + 1, a + nu + 2, a + nu + 1);
      }
  }
  /* a thing turned round an axis: prof is a list of [how far along, how far out]. For drops, weights and floats */
  function lathe(p, T, prof, n, kind, hot, gone, own) {
    if (solid.full(prof.length * (n + 1))) return;
    const A = unit(cross(Math.abs(T[2]) > .92 ? [0, 1, 0] : [0, 0, 1], T));
    const B = cross(T, A);
    const o = solid.at;
    prof.forEach(([x, r], k) => {
      const a = prof[Math.max(0, k - 1)];
      const b = prof[Math.min(prof.length - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nr = (b[0] - a[0]) / l;
      const nx = -(b[1] - a[1]) / l;
      for (let j = 0; j <= n; j++) {
        const g = j / n * TAU;
        const c = Math.cos(g);
        const s = Math.sin(g);
        const d = [A[0] * c + B[0] * s, A[1] * c + B[1] * s, A[2] * c + B[2] * s];
        solid.spot([p[0] + T[0] * x + d[0] * r, p[1] + T[1] * x + d[1] * r, p[2] + T[2] * x + d[2] * r], add([d[0] * nr, d[1] * nr, d[2] * nr], T, nx), j / n, r / 12, kind, hot, gone, own);
      }
    });
    for (let k = 0; k + 1 < prof.length; k++)
      for (let j = 0; j < n; j++) {
        const a = o + k * (n + 1) + j;
        solid.quad(a, a + 1, a + n + 2, a + n + 1);
      }
  }
  const BALL = [[-1, .02], [-.72, .69], [0, 1], [.72, .69], [1, .02]];
  const ball = (p, r, T = [0, 0, 1], long = 1, hot = 0) => lathe(p, T, BALL.map(([x, y]) => [x * r * long, y * r]), 7, WATER, hot, 0, 0);
  const FLOAT = [[-.5, .3], [-.5, .84], [-.3, 1], [.3, 1], [.5, .84], [.5, .3]];
  const floatAt = (p, T, r, color, hot = 0, gone = 0) => lathe(p, T, FLOAT.map(([x, y]) => [x * r * .92, y * r]), 9, PLASTIC, color, gone, hot);

  /* ---------- the body it closes round ---------- */
  const BODY = [[0, 56], [.25, 48], [.5, 47], [.68, 50], [.8, 42], [.93, 33], [1.03, 5]];
  const wide = f => {
    for (let i = 1; i < BODY.length; i++)
      if (f <= BODY[i][0]) {
        const [a, r] = BODY[i - 1];
        return r + (BODY[i][1] - r) * (f - a) / (BODY[i][0] - a);
      }
    return 5;
  };
  const place = t => (env.POS ? env.POS(t) : [t.x, t.y]);

  /* ---------- one net ----------
     q.k: 0 in the air, 1 closed. q.end: 0 whole, 1 gone. q.t: since it was thrown, q.since: since it caught somebody */
  let nets = [];
  let drops = [];
  let crowns = [];
  let seeds = 0;

  /* from the net's own directions (ahead, to the side, up) to the street */
  const local = (q, f, s, z) => [q.x + q.dx * f - q.dy * s, q.y + q.dy * f + q.dx * s, Math.max(3, q.kind === 2 ? z : z * (1 - .9 * q.end))];
  /* closed: a spot at angle a, height f of the body, w times as wide. It pulls and gives while it holds */
  const round = (q, a, f, w = 1, more = 0) => {
    const r = (wide(f) * q.pull * w + more) * q.scale;
    return [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, Math.max(3, f * q.tall)];
  };
  const spread = q => S('size') * (q.wide || 1) * (.12 + .88 * (1 - (1 - q.open) ** 2));

  function splashDrops(q, n, size = 1, up = 1) {
    const m = S('splash');
    for (let i = 0; i < n * m; i++) {
      const a = rand(0, TAU);
      const v = rand(90, 330);
      drops.push({ x: q.x + Math.cos(a) * 40, y: q.y + Math.sin(a) * 40, z: q.tall * rand(.15, .7), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(120, 420) * up, r: rand(4, 9.5) * size, t: 0, life: rand(.35, .6) });
    }
    if (drops.length > 170) drops.splice(0, drops.length - 170);
  }
  const crown = (q, size, high, life = .38) => S('splash') > 0 && crowns.push({ x: q.x, y: q.y, size: size * q.scale * S('splash'), high: high * S('splash'), t: 0, life, seed: rand(0, 90) });

  /* the water that still ties it to the gun, torn off behind */
  function tail(q, n, thick, kind = WATER, wind = .02) {
    if (q.since >= 0 && q.since > .12) return;
    const far = Math.hypot(q.x - q.from[0], q.y - q.from[1]);
    const back = Math.min(far - 10, 250 * (1 - .6 * smooth(250, 650, far)));
    const gone = q.since >= 0 ? q.since / .12 : 0;
    if (back < 20) return;
    const z = f => 92 + (q.from[2] - 92) * f * back / far;
    for (let k = 0; k < n; k++) {
      const P = [];
      for (let i = 0; i <= 14; i++) {
        const f = i / 14;
        const a = f * 7 - q.t * 16 + k * TAU / n;
        const w = 17 * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (n > 1 ? 1 : .4);
        P.push(local(q, -20 - f * back, Math.cos(a) * w, z(f) + Math.sin(a) * w));
      }
      if (q.end < .6) rope(P, f => (thick * S('thick') * (1 - f) ** .7 + .2) * (1 - q.end / .6), { kind, wind, gone, hot: f => .2 + .3 * f });
    }
  }

  /* 1. rope net: a throw net that spins, with a thick rim and a weight of water on every knot of it */
  const RINGS = [.13, .44, .74, 1];
  const FALL = [1.03, .8, .45, .1];
  function ropeNet(q) {
    const N = 8;
    const spin = q.turn;
    const R1 = 108 * spread(q);
    const th = S('thick');
    const at = (j, i) => {
      const a = (i + (j % 2) * .5) / N * TAU + spin;
      const rho = RINGS[j];
      const wob = 1 + .05 * Math.sin(a * 3 + q.t * 11);
      const r = rho * R1 * wob;
      const f = Math.cos(a) * r;
      const flyAt = local(q, f - (1 - rho) * 26, Math.sin(a) * r, 104 + 44 * (1 - rho * rho) - f * .24 + 7 * Math.sin(a * 2 - q.t * 13) * rho);
      if (!q.k) return flyAt;
      const g = a - q.since * 1.2 * Math.exp(-q.since * 7);
      return mix(flyAt, round(q, g, FALL[j], 1 + .1 * Math.sin(g * 3 + q.since * 9) * q.tug), clamp(q.k * 1.35 - .35 * (1 - rho), 0, 1.06));
    };
    const K = RINGS.map((_, j) => Array.from({ length: N }, (_, i) => at(j, i)));
    const mid = [q.k ? q.x : q.x - q.dx * 26, q.k ? q.y : q.y - q.dy * 26, 0];
    const o = { gone: q.end, hot: .8 * q.flash };
    const cord = (a, b, r) => {
      const P = [];
      for (let i = 0; i <= 4; i++) {
        const f = i / 4;
        const p = mix(a, b, f);
        /* closed, a cord lies on the body and does not cut through it: keep it as far out as its ends */
        if (q.k > .5) {
          const ra = Math.hypot(a[0] - mid[0], a[1] - mid[1]);
          const rb = Math.hypot(b[0] - mid[0], b[1] - mid[1]);
          const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1;
          const m = (ra + (rb - ra) * f) / l;
          p[0] = mid[0] + (p[0] - mid[0]) * m;
          p[1] = mid[1] + (p[1] - mid[1]) * m;
        } else p[2] -= Math.sin(f * Math.PI) * 5;
        P.push(p);
      }
      rope(P, f => r * (1.25 - .5 * Math.sin(Math.PI * f)), o);
    };
    for (let j = 0; j + 1 < RINGS.length; j++)
      for (let i = 0; i < N; i++) {
        cord(K[j][i], K[j + 1][i], (4.8 + j * .4) * th);
        cord(K[j][i], K[j + 1][(i + (j % 2 ? 1 : N - 1)) % N], (4.8 + j * .4) * th);
      }
    const rim = [];
    for (let i = 0; i <= N * 4; i++) {
      const a = K[3][Math.floor(i / 4) % N];
      const b = K[3][(Math.floor(i / 4) + 1) % N];
      const p = mix(a, b, (i % 4) / 4);
      const bow = 1 + .05 * Math.sin((i % 4) / 4 * Math.PI);
      rim.push([q.x + (p[0] - q.x) * bow, q.y + (p[1] - q.y) * bow, p[2]]);
    }
    rope(rim, 7.6 * th, o);
    if (q.end < .5) for (const p of K[3]) ball(add(p, [0, 0, -3]), 13.5 * th * (1 - q.end), [0, 0, 1], 1, .8 * q.flash);
    if (!q.k) tail(q, 2, 9);
  }

  /* 2. lane rope: three rows of pool floats with four cords across, that wind round somebody and turn to mist */
  function laneNet(q) {
    const s = spread(q);
    const th = S('thick');
    const back = Math.atan2(q.dy, q.dx);
    const at = (u, v) => {
      const w = u * 116 * s;
      const flyAt = local(q, 14 - v * 104 * s - u * u * 34 * s, w, 100 + 13 * Math.sin(q.t * 15 - v * 3 + u * 2.2) * (.4 + v) + 12 * v);
      if (!q.k) return flyAt;
      const k = clamp(q.k * 1.5 - .5 * Math.abs(u), 0, 1.05);
      return mix(flyAt, round(q, back + u * Math.PI * 1.04, .74 - v * .5 + u * .05, 1, 7 * th), k);
    };
    /* at the end nothing flies off: the floats pale and thin out where they are, and a little mist hangs there for a moment */
    const left = 1 - smooth(0, 1, q.end);
    if (left <= .01) return;
    const r = 11 * th;
    const row = (f, n, first) => {
      const P = [];
      for (let i = 0; i <= n; i++) P.push(f(i / n));
      if (left > .5) rope(P, 2.6 * th * (2 * left - 1), { wind: 0 });
      let run = 0;
      let next = r * .5;
      let k = 0;
      for (let i = 1; i <= n; i++) {
        const d = sub(P[i], P[i - 1]);
        const l = Math.hypot(...d);
        while (next <= run + l) {
          const p = add(P[i - 1], d, (next - run) / l);
          const c = Math.floor(k / 3) % 2 ? 1 : first;
          floatAt(p, unit(d), r * (.55 + .45 * q.open) * (1 - .25 * q.end), c, .85 * q.flash, q.end);
          next += r * 1.02;
          k++;
        }
        run += l;
      }
    };
    for (let j = 0; j < 3; j++) row(u => at(u * 2 - 1, j / 2), 26, j === 1 ? 2 : 0);
    for (let i = 0; i < 4; i++) {
      const P = [];
      for (let j = 0; j <= 8; j++) P.push(at((i + .5) / 2 - 1, j / 8));
      if (left > .5) rope(P, 6.5 * th * (2 * left - 1), { hot: .7 * q.flash });
    }
    if (q.end > 0)
      for (let i = 0; i < 7; i++) {
        const p = at(((i * .37 + .1) % 1) * 1.7 - .85, (i % 3) / 2);
        glow([p[0], p[1], p[2] + 30 * q.end], (30 + 26 * q.end) * q.scale, 0, -.2 * Math.sin(Math.PI * Math.min(1, .15 + q.end * .85)), .8);
      }
    if (!q.k) tail(q, 1, 8);
  }

  /* 3. whirlpool: a spinning dish of water that stands up into a waterspout round somebody */
  function whirl(q) {
    const s = 112 * spread(q);
    const at = (u, v) => {
      const a = u * TAU;
      const r = s * (.1 + .9 * v);
      const f = Math.cos(a) * r;
      const flyAt = local(q, f, Math.sin(a) * r, 62 + 66 * v ** 1.6 - f * .16 + 8 * Math.sin(a * 3 + v * 5 - q.turn * 3) * v);
      if (!q.k) return flyAt;
      const g = a + Math.atan2(q.dy, q.dx);
      const high = .02 + v * .98;
      const drop = 1 - q.end ** 2;
      const p = round(q, g, .5, 1.02 + .5 * v * v + .1 * Math.sin(g * 2 + v * 5 - q.since * 13) + q.end * 1.2);
      return mix(flyAt, [p[0] + Math.sin(v * 5 - q.since * 9) * 6, p[1] + Math.cos(v * 5 - q.since * 9) * 6, Math.max(3, high * q.tall * drop)], clamp(q.k, 0, 1.05));
    };
    const open = q.k > 0 ? .52 * smooth(.3, 1, q.k) + .5 * q.end : 0;
    sheet(at, 40, 9, SPOUT, { own: 2.4, hot: .7 * q.flash, gone: Math.max(.0001, open) });
    /* three thick arms that wind through it, so it has weight */
    for (let k = 0; k < 3; k++) {
      const P = [];
      for (let i = 0; i <= 20; i++) {
        const f = i / 20;
        const p = at((((k / 3 + f * (q.k ? .95 : .55) - q.turn * .16) % 1) + 1) % 1, q.k ? .08 + .86 * f : .3 + .7 * f);
        P.push([p[0], p[1], p[2] + (q.k ? 0 : 5)]);
      }
      rope(P, f => (2 + 9 * Math.sin(Math.PI * (.12 + .8 * f))) * S('thick') * (1 - q.end), { hot: .8 * q.flash, wind: .012, gone: q.end, shadow: false });
    }
    pool(q.x + 14, q.y + 10, (q.k ? 75 * q.scale : s) * 1.05, .75, q.end);
    if (!q.k) tail(q, 3, 8);
  }

  /* 4. breaking wave: it runs along the street with a curling lip, folds round somebody and falls */
  const CURL = [[-78, 0], [-52, 16], [-30, 44], [-14, 78], [4, 104], [28, 112], [50, 98], [58, 76]];
  const curl = v => {
    const f = clamp(v, 0, 1) * (CURL.length - 1);
    const i = Math.min(CURL.length - 2, Math.floor(f));
    const k = f - i;
    return [CURL[i][0] + (CURL[i + 1][0] - CURL[i][0]) * k, CURL[i][1] + (CURL[i + 1][1] - CURL[i][1]) * k];
  };
  function wave(q) {
    const s = spread(q);
    const back = Math.atan2(q.dy, q.dx);
    const at = (u, v) => {
      const w = u * 2 - 1;
      const [f, z] = curl(v);
      const high = Math.max(.02, 1 - Math.abs(w) ** 2.6) * (.4 + .6 * s) * (1 + .1 * Math.sin(w * 7 + q.t * 9));
      const flyAt = local(q, (f * (.12 + .88 * high) - w * w * 58) * Math.min(1, s * 1.1), w * 126 * s, 3 + z * high);
      if (!q.k) return flyAt;
      const a = back + Math.PI + w * Math.PI * 1.02 + q.since * 2.2 * q.k;
      const hold = smooth(0, .3, q.since - S('catch'));
      const drop = 1 - q.end;
      const r = (92 - 28 * hold - f * (.62 - .1 * hold)) * q.pull * q.scale * (1 + q.end * .8);
      return mix(flyAt, [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 3 + z * (1.1 - .38 * hold) * q.scale * drop * (1 + .13 * Math.sin(a * 3 + q.since * 8))], q.k);
    };
    sheet(at, 44, 14, WAVE, { round: false, hot: .6 * q.flash, gone: (u, v) => Math.max(.0001, .3 * smooth(.6, 1, q.k) + .75 * q.end + .8 * (1 - q.k) * smooth(.34, 0, v)) });
    const lip = [];
    for (let i = 0; i <= 34; i++) lip.push(at(i / 34, 1));
    rope(lip, f => (3 + 5.5 * Math.sin(Math.PI * f) * (1 + .5 * Math.sin(f * 40 + q.t * 14))) * S('thick') * (1 - q.end), { hot: .75, wind: 0, gone: q.end });
    pool(q.x, q.y, q.k ? 92 * q.scale : 105 * s, .8, q.end);
    if (!q.k && q.dt > 0 && Math.random() < q.dt * 60) {
      const p = lip[Math.floor(rand(6, 29))];
      drops.push({ x: p[0], y: p[1], z: p[2], vx: q.dx * rand(200, 500), vy: q.dy * rand(200, 500), vz: rand(40, 190), r: rand(3.5, 8), t: 0, life: rand(.25, .4) });
    }
  }

  /* 5. pool light: a sheet of light that swims like a ray, then lies on somebody like a second skin and burns away */
  function light(q) {
    const s = 112 * spread(q);
    const at = (u, v) => {
      const a = u * TAU;
      const c = Math.cos(a);
      const n = Math.sin(a);
      const r = v * s * (1.12 - .2 * Math.cos(a * 4));
      const f = c * r;
      const w = n * r;
      const flyAt = local(q, f - 10, w, 100 + 26 * Math.sin(Math.abs(w) * .024 - q.t * 11) * Math.min(1, Math.abs(w) / 55) + 10 * Math.sin(f * .04 - q.t * 14));
      if (!q.k) return flyAt;
      const g = a + Math.atan2(q.dy, q.dx) + q.since * .5;
      const high = 1.03 - v * 1.0;
      return mix(flyAt, round(q, g, high, 1.12 + .06 * Math.sin(g * 3 + high * 9 - q.since * 11) + .25 * q.end, 2), clamp(q.k * 1.3 - .3 * (1 - v), 0, 1.05));
    };
    sheet(at, 40, 14, WEB, { own: 2.6, hot: .75 * q.flash + .5 * smooth(0, .3, q.end), gone: q.end });
    const rim = [];
    for (let i = 0; i <= 40; i++) rim.push(at((i % 40) / 40, 1));
    rope(rim, 4.4 * S('thick') * (1 - q.end), { hot: .8, wind: 0, gone: q.end });
    if (!q.k) {
      pool(q.x + 16, q.y + 10, s * .95, .8);
      tail(q, 2, 8, WATER, 0);
    }
  }
  const DRAW = [null, ropeNet, laneNet, whirl, wave, light];

  /* ---------- for the champion's file ---------- */
  function make(o) {
    const q = { kind: clamp(Math.round(o.kind), 1, 5), t: 0, turn: 0, open: 0, k: 0, since: -1, end: 0, over: -1, flash: 0, pull: 1, tug: 0, tall: 190, scale: 1, seed: ++seeds % 90, dt: 0, from: [o.x, o.y, 95], ...o };
    nets.push(q);
    return q;
  }
  /* the last stretch of a throw, in units: it fades there, still flying */
  const FADE = 260;
  function netFly(o) {
    let q = nets.find(q => q.id === o.id && q.since < 0);
    if (!q) q = make(o);
    Object.assign(q, { x: o.x, y: o.y, dx: o.dx, dy: o.dy, left: o.left ?? Infinity, seen: true });
  }
  function netLand(o) {
    let q = null;
    for (const p of nets) if (p.since < 0 && p.over < 0 && Math.hypot(p.x - o.x, p.y - o.y) < 260) q = p;
    q ||= make({ ...o, open: 1 });
    let t = o.target || null;
    let best = 90;
    if (!t && env.UNITS)
      for (const u of env.UNITS.values()) {
        if (u.dead || u.gone || u.kind === 'building') continue;
        const d = Math.hypot(u.x - o.x, u.y - o.y);
        if (d < best) {
          best = d;
          t = u;
        }
      }
    const scale = clamp(((t && t.r) || 58) / 58, .5, 1.8);
    Object.assign(q, { target: t, since: 0, end: 0, hold: o.time > 0 ? +o.time : 1, scale, tall: 190 * scale, open: Math.max(q.open, .75) });
    if (!t) Object.assign(q, { x: o.x, y: o.y });
  }
  const netsClear = () => {
    nets = [];
    drops = [];
    crowns = [];
  };
  env.wipe.push(netsClear);

  /* it lets go */
  function burst(q) {
    q.over = q.t;
    const p = [q.x, q.y, q.tall * .45];
    if (q.kind === 2) return; // the lane rope turns to mist, see laneNet()
    if (q.kind === 5) glow(p, 150, .5, .5);
    else {
      splashDrops(q, q.kind === 4 ? 26 : 18);
      crown(q, q.kind === 4 ? 125 : 90, q.kind === 4 ? 80 : 60);
    }
  }
  function step(q, dt) {
    q.t += dt;
    q.dt = dt;
    q.turn += dt * 6.5 * S('spin');
    if (q.since < 0) {
      q.open = clamp(Math.hypot(q.x - q.from[0], q.y - q.from[1]) / S('open'), .04, 1);
      if (!q.seen && q.over < 0) {
        /* no longer asked for: the news that it caught somebody may still be on its way */
        q.lost = (q.lost || 0) + dt;
        /* at the end of its way, or somebody else's (theirs are taken away a moment before the picture gets there): it flies on */
        q.glide = q.v > 0 && (!q.own || q.left < FADE);
        if (q.lost > (q.glide ? .25 : .1)) {
          q.tall = 60;
          if (q.kind === 2) burst(q);
          else {
            q.over = q.t;
            if (q.kind !== 5) splashDrops(q, 8, .8, .6);
          }
        }
      }
      if (!q.seen && q.glide) {
        q.x += q.dx * q.v * dt;
        q.y += q.dy * q.v * dt;
        q.left -= q.v * dt;
      }
      q.seen = false;
      if (q.over >= 0) q.end = clamp((q.t - q.over) / (q.kind === 2 ? .3 : .25), 0, 1);
      if (q.left < FADE) q.end = Math.max(q.end, clamp(1 - (q.left - 20) / (FADE - 20), 0, 1));
      if (q.end >= 1 && q.left <= 0) return false;
    } else {
      const was = q.since;
      q.since += dt;
      const T = S('catch');
      const k = clamp(q.since / T, 0, 1);
      q.k = 1 - (1 - k) ** 2.2;
      const u = q.target;
      const now = u && (env.UNITS && env.UNITS.get(u.id) || u);
      if (now && !now.dead && !now.gone) [q.x, q.y] = place(now);
      else if (u && q.over < 0) burst(q);
      const s = q.since - T;
      if (was < T && q.since >= T) {
        if (q.kind !== 5) splashDrops(q, 16);
        if (q.kind === 4) crown(q, 120, 95, .42);
        else if (q.kind !== 5) crown(q, 85, 50, .3);
      }
      const beat = (s / .34) % 1;
      q.tug = s > 0 ? S('squeeze') * Math.exp(-beat * 4) : 0;
      q.pull = 1 + .5 * (1 - q.k) + (s > 0 ? .2 * Math.exp(-s * 16) * Math.cos(s * 40) : 0) + .05 * q.tug;
      q.flash = s > -.03 ? .5 * Math.exp(-Math.max(0, s) * 18) : 0;
      if (q.over < 0 && q.since > T + q.hold) burst(q);
      if (q.over >= 0) q.end = clamp((q.t - q.over) / (q.kind === 5 ? .38 : .28), 0, 1);
      if (q.flash > .05) glow(add([q.x, q.y, q.tall * .5], EYE, 20), 150 * q.scale, 0, .5 * q.flash);
    }
    const mid = [q.x, q.y, q.since < 0 ? 95 : q.tall * .5];
    glow(mid, (q.since < 0 ? 205 * spread(q) : 165 * q.scale), .8 * (1 - q.end), 0, q.since < 0 ? .85 : 1.15, 1);
    DRAW[q.kind](q);
    const l = S('light') * (1 - q.end) * (q.kind === 5 ? 1.7 : 1);
    if (l > 0) env.light({ x: q.x, y: q.y, z: 80, r: 320, color: S('lit'), power: l * (.7 + 1.3 * q.flash) });
    return q.over < 0 || q.end < 1;
  }

  /* world.js, once a picture */
  function netsStep(dt) {
    if (!laidOn) {
      if (!env.VX) return;
      laidOn = true;
      env.VX.layer(layer);
    }
    U.uTime.value = env.NOW % 600;
    U.cDeep.value.set(S('deep'));
    U.cBody.value.set(S('body'));
    U.cLit.value.set(S('lit'));
    U.cFoam.value.set(S('foam'));
    layer.glow = S('bloom');
    nets = nets.filter(q => step(q, dt));

    drops = fly(drops, dt, { g: 1300, drag: 1.2 }).filter(q => q.z > 2);
    for (const q of drops) {
      const v = Math.hypot(q.vx, q.vy, q.vz) || 1;
      ball([q.x, q.y, q.z], q.r * (1 - .5 * (q.t / q.life) ** 2), [q.vx / v, q.vy / v, q.vz / v], 1 + Math.min(1.3, v / 380), .15);
    }
    for (const q of crowns) {
      q.t += dt;
      const k = clamp(q.t / q.life, 0, 1);
      const out = 1 - (1 - k) ** 2;
      sheet((u, v) => {
        const a = u * TAU;
        const tooth = .55 + .45 * Math.sin(u * TAU * 9 + q.seed) * Math.sin(u * TAU * 4 + q.seed * 2);
        const r = q.size * (.42 + .5 * out + v * (.12 + .3 * k));
        return [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 3 + v * q.high * Math.sin(Math.PI * Math.min(1, .12 + k * .9)) * tooth];
      }, 54, 5, CROWN, { gone: Math.max(.0001, k * k) });
    }
    crowns = crowns.filter(q => q.t < q.life);
    /* the first pictures draw one of each that nobody sees, or the first net of a fight would stop the game for a moment */
    if (cold && cold--) {
      ball([0, 0, -900], .1);
      pool(0, 0, .1, 1);
      glow([0, 0, -900], 1.1, .1);
    }
    glowGeo.instanceCount = glows;
    glowBuf.needsUpdate = glows > 0;
    shade.done();
    layer.on = solid.done() + glows > 0;
    glows = 0;
    if (layer.on) idle = 0;
    else if (pic && (idle += dt) > 20 && pic.width > 4) pic.setSize(4, 4);
  }

  /* the Workshop shows one look without changing the setting: netTry.look, 0 is the setting and -1 her first net, the one in snorkel.js. netLook(setting) says which one it is now */
  const netTry = { look: 0 };

  const netLook = set => (netTry.look ? Math.max(0, netTry.look) : set);
  /* the same water for other effects, asked for again every picture before netsStep: they land in the same picture, so it costs no second one. soaked.js is the example.
     rope, sheet, ball, pool and glow are above. drip(o) lets one drop fly, crown(q, size, high, life) is the crown of a splash at q: { x, y, scale } */
  const drip = o => drops.length < 170 && drops.push({ t: 0, life: .45, ...o });
  const water = { rope, sheet, ball, pool, glow, crown, drip, wide, WATER, SPOUT };

  return { water, netTry, netLook, netFly, netLand, netsStep, netsClear };
};
