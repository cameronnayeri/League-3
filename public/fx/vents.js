'use strict';
/* The smoke that hides people: the brush in the alleys and the steam vents. Rolling clouds that well up from the street, drift and wear away,
   in the way of the smoke in bolt.js, but lit from above and with rounder lumps.

   Clouds nobody you can see is in are thick. As soon as one of them is somebody you can see, that whole cloud turns light and see-through and
   everyone inside a little darker, the way League does it. It only goes by the units this page draws, so it never tells
   that somebody hidden is in there.

     env.smogMap(M)              a new map: where the brush is
     env.within(u, x, y, dt)     somebody who is drawn this picture. Gives how far in they are, 0 to 1, as it fades in and out
     env.shadow(items, from, k)  makes what they are drawn with, from that place in the list on, darker and a bit see-through
     env.smogging(o, dt, items)  once a picture, after everybody. o is what frame() in world.js gets

   Everything is cards facing the camera (and some lying on the street) in one mesh, so all smoke on the screen is one draw call.
   Drawing only. Who sees whom is decided by lit() in engine.js */
(window.Effects ||= {}).vents = env => {
const { R, PITCH, clamp, fx, set } = env, THREE = R.three;
fx('Smog', [
  ['smog.col', 'Light side', '#d3d0cd', 0, 0, 0, 'color'], ['smog.mid', 'Middle', '#a3a4ad', 0, 0, 0, 'color'], ['smog.dark', 'Shadow side', '#6f7285', 0, 0, 0, 'color'],
  ['smog.solid', 'How solid', .95, .1, 1, .01, ' x'], ['smog.size', 'Size of the clouds', 1, .5, 1.8, .01, ' x'], ['smog.rise', 'How far they rise', 46, 0, 150, 1, ' units'],
  ['smog.life', 'How long a cloud lasts', 5.5, 1, 15, .1, ' s'], ['smog.ventLife', 'How long a cloud lasts in a steam vent', 2.6, .5, 15, .1, ' s'],
  ['smog.open', 'With somebody you see inside: how much of the clouds stays', .05, 0, 1, .01, ' x'], ['smog.floor', 'With somebody you see inside: how much of the smoke on the street stays', .42, 0, 1, .01, ' x'],
  ['smog.light', 'With somebody you see inside: how much lighter', .6, 0, 1, .01, ' x'], ['smog.dim', 'Whoever is inside: how much darker', .74, 0, .95, .01, ' x'], ['smog.clear', 'Whoever is inside: how see-through', .2, 0, .8, .01, ' x'], ['smog.fast', 'How long that change takes', .22, .02, 1, .01, ' s'],
  ['smog.muffle', 'You are inside: how muffled everything else sounds', .7, 0, 1, .01, ' x']]);
const S = set('smog');
const STEP = 76, FLOOR = 88, CAP = 900, PER = 12;

/* round lumps of three sizes and soft noise in one small picture that repeats. Made once, so the shader only has to look things up */
function lumps() {
  const N = 256, data = new Uint8Array(N * N * 4), rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const round = (u, v, n, s) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
    let d = 9;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const p = (i + a + n) % n, q = (j + b + n) % n;
      d = Math.min(d, (i + a + rnd(p, q, s) - x) ** 2 + (j + b + rnd(p, q, s + 1) - y) ** 2);
    }
    return Math.sqrt(Math.max(0, 1 - d / 1.1)); // a ball seen from above
  };
  const soft = (u, v, n, s) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), e = t => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j), g = (p, q) => rnd((i + p) % n, (j + q) % n, s);
    return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, k = (y * N + x) * 4;
    data[k] = 255 * (round(u, v, 6, 1) * .55 + round(u, v, 13, 5) * .17 + soft(u, v, 6, 40) * .18 + soft(u, v, 14, 43) * .1);
    data[k + 1] = 255 * (soft(u, v, 5, 20) * .6 + soft(u, v, 11, 23) * .4);
    data[k + 2] = 255 * (soft(u, v, 5, 30) * .6 + soft(u, v, 11, 33) * .4);
    data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const all = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * PER), PER).setUsage(THREE.DynamicDrawUsage);
const g = new THREE.InstancedBufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
for (const [k, at] of [['iAt', 0], ['iLook', 4], ['iHow', 8]]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(all, 4, at));
g.instanceCount = 0;
const U = { map: { value: lumps() }, time: { value: 0 }, tint: R.smogLook.tint, light: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, dark: { value: new THREE.Vector3() }, up: { value: new THREE.Vector2(Math.sin(PITCH), Math.cos(PITCH)) } };
const model = R.single(g, new THREE.ShaderMaterial({ name: 'Smog', uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  /* iAt: where, size. iLook: seed, wear (0 whole, 1 gone), alpha, how open. iHow: 1 lies on the street, which way it is turned, how high up in the cloud */
  vertexShader: `attribute vec4 iAt, iLook, iHow; uniform vec2 up; varying vec2 vP; varying vec4 vL; varying vec3 vH;
void main() { vP = position.xy; vL = iLook; vH = iHow.xyz; vec2 p = position.xy * iAt.w; vec3 q = iAt.xyz + (iHow.x > .5 ? vec3(p, 0.) : vec3(p.x, up * (p.y + iAt.w * .55)));
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float time; uniform vec3 tint, light, mid, dark; varying vec2 vP; varying vec4 vL; varying vec3 vH;
void main() { float body = 1. - length(vP); if (body <= 0.) discard;
  vec2 at = vec2(vL.x * .37, vL.x * .73), w = vP * vec2(vH.y, 1.) * .15 + at - vec2(0., time * .012);
  vec2 bend = texture2D(map, vP * .1 + at.yx + time * .006).gb - .5; w += bend * .09;
  float h = texture2D(map, w).r, h2 = texture2D(map, w + vec2(-.012, .02) * vec2(vH.y, 1.)).r;
  float thick = body * 1.5 + (h - .55) * 1.2 + bend.x * (vH.x > .5 ? 3. : 2.) - .2 - vL.y * 1.5, a = smoothstep(0., .5, thick) * min(1., body * (vH.x > .5 ? 1.7 : 5.)) * vL.z; if (a < .004) discard;
  float lit = .46 + (h - h2) * 1.9 + bend.y * .5 + (vH.x > .5 ? -.12 : vP.y * .34) + vH.z * .2;
  vec3 c = mix(dark, mid, smoothstep(.08, .42, lit)); c = mix(c, light, smoothstep(.44, .78, lit)); c = mix(c, light, vL.w);
  gl_FragColor = vec4(c * tint, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` }), 5.3); // over the marks on the street, under anybody half invisible (5.4)

/* ---------- where the clouds stand ---------- */
const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
/* how far inside an outline a spot is, below 0 outside */
function depth(p, x, y) {
  let d = 1e9, c = false;
  for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
    const a = p[i], b = p[k], dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c ? d : -d;
}
/* one patch: its clouds, the far ones first. deep(x, y) says how far inside a spot is. Clouds near the edge are smaller, so the smoke ends where the hiding ends */
function patch(id, x0, y0, x1, y1, deep) {
  const spots = [];
  for (const flat of [1, 0]) {
    const step = flat ? FLOOR : STEP;
    let row = 0;
    for (let y = y0 + step * .3; y < y1; y += step * .87, row++) for (let x = x0 + step * (row & 1 ? .8 : .3); x < x1; x += step) {
      const px = x + (rnd(x, y) - .5) * step * .5, py = y + (rnd(y, x) - .5) * step * .5, d = deep(px, py);
      if (d < 14) continue;
      const seed = rnd(px, py + 3) * 50;
      spots.push({ x: px, y: py, flat, seed, size: flat ? Math.min(150, d + 52) : Math.min(112, 48 + d * .5) * (.85 + .3 * rnd(py, px)), up: Math.min(1, d / 120), phase: rnd(px + 7, py), side: seed % 1 < .5 ? 1 : -1 });
    }
  }
  spots.sort((a, b) => b.flat - a.flat || b.y - a.y);
  return { id, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.hypot(x1 - x0, y1 - y0) / 2, spots, open: 0 };
}
let patches = [], vents = new Map(), nav = null, busy = new Set();
function smogMap(M) {
  nav = M.nav;
  vents = new Map();
  let id = 0;
  /* the same small ones are left out as in engine.js, so the numbers are the ones in nav.bush */
  patches = M.brush.filter(q => Math.abs(q.reduce((s, v, i) => { const b = q[(i + 1) % q.length]; return s + v.x * b.y - b.x * v.y; }, 0)) >= 20000).map(q => {
    const xs = q.map(v => v.x), ys = q.map(v => v.y);
    return patch(++id, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => depth(q, x, y));
  });
}
const ventOf = v => {
  let p = vents.get(v);
  if (!p) {
    vents.set(v, (p = patch(v.id, v.x - v.r, v.y - v.r, v.x + v.r, v.y + v.r, (x, y) => v.r + 12 - Math.hypot(x - v.x, y - v.y))));
    p.vent = v;
    p.k = v.on ? 1 : 0;
  }
  return p;
};

/* ---------- every picture ---------- */
const dims = new WeakMap(), toward = (a, b, dt) => a + clamp(b - a, -dt / S.fast, dt / S.fast);
function within(u, x, y, dt) {
  const i = nav ? Math.floor((y - nav.oy) / nav.D) * nav.W + Math.floor((x - nav.ox) / nav.D) : -1, b = (nav && nav.bush[i]) || 0;
  if (b) busy.add(b);
  const k = toward(dims.get(u) || 0, b ? 1 : 0, dt);
  dims.set(u, k);
  return k;
}
const C = new THREE.Color();
/* only bodies and what they hold (they have an ink line): light and shadows would turn into solid shapes. Simple meshes share one material between all copies */
function shadow(items, from, k) {
  for (let i = from; i < items.length; i++) { const it = items[i]; if (!it.ink || !it.model || it.model.kind === 'mesh') continue; it.dim = k * S.dim; it.see = (it.see ?? 1) * (1 - k * S.clear); }
}
let n = 0;
function put(x, y, z, size, seed, wear, alpha, open, flat, side, up) {
  if (n >= CAP || alpha < .01 || wear >= 1) return;
  const a = all.array, i = n++ * PER;
  a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = size; a[i + 4] = seed; a[i + 5] = wear; a[i + 6] = alpha; a[i + 7] = open; a[i + 8] = flat; a[i + 9] = side; a[i + 10] = up;
}
function draw(p, o) {
  const T = env.NOW, v = p.vent, k = v ? p.k : 1, out = 1 - (1 - k) ** 3, life = v ? S.ventLife : S.life, thin = 1 - p.open * (1 - S.open), low = 1 - p.open * (1 - S.floor), pale = p.open * S.light;
  for (const q of p.spots) {
    /* a vent throws its smoke out of the grate, and when it stops the smoke wears away where it is */
    const gone = v && !v.on ? 1 - k : 0, go = v && v.on ? out : 1, x = v ? v.x + (q.x - v.x) * go : q.x, y = v ? v.y + (q.y - v.y) * go : q.y, size = q.size * S.size * (.35 + .65 * go);
    if (q.flat) { put(x, y, 9, size, q.seed, gone, S.solid * low * Math.min(1, k * 4), pale, 1, q.side, 0); continue; }
    /* each cloud lives on its own clock: it wells up low, swells while it rises, and wears away as the next one comes */
    for (const half of [0, .5]) {
      const t = (T / life + q.phase + half) % 1, turn = Math.floor(T / life + q.phase + half), come = clamp(t / .3, 0, 1), leave = clamp((t - .55) / .45, 0, 1);
      put(x + Math.sin(turn * 2.4 + q.seed) * 16, y + Math.cos(turn * 1.7 + q.seed) * 12, 4 + (S.rise * t + (v ? 26 : 12) * come) * q.up * go, size * (.62 + .5 * Math.sqrt(t)), q.seed + turn * 1.31 + half, Math.max(leave, gone), S.solid * thin * come * Math.min(1, k * 4), pale, 0, q.side, q.up * t);
    }
  }
}
/* a vent about to blow: a few wisps out of the grate */
function wisps(v, much) {
  for (let i = 0; i < 4; i++) { const t = (env.NOW * 1.3 + i / 4) % 1; put(v.x + Math.sin(i * 2.6) * 26, v.y + Math.cos(i * 2.6) * 20, 6 + 90 * t, 22 + 34 * t, i * 3.7 + Math.floor(env.NOW * 1.3 + i / 4), t, much * .8 * Math.min(1, t * 5), 0, 0, 1, t); }
}
function smogging(o, dt, items) {
  n = 0;
  for (const [k, u] of [['col', 'light'], ['mid', 'mid'], ['dark', 'dark']]) { C.set(S[k]); U[u].value.set(C.r, C.g, C.b).multiplyScalar(R.smogLook.dens.value); };
  U.time.value = env.NOW;
  const near = [];
  for (const v of o.vents || []) {
    const p = ventOf(v);
    p.k = clamp(p.k + (v.on ? dt * 2.6 : -dt * 1.1), 0, 1);
    if (!v.on && p.k <= 0) { const left = o.ventEvery - ((o.clock + v.at * o.ventEvery) % o.ventEvery); if (left < 1.2) wisps(v, 1 - left / 1.2); }
    else near.push(p);
  }
  near.push(...patches);
  const seen = near.filter(p => { p.open = toward(p.open, busy.has(p.id) ? 1 : 0, dt); return Math.hypot(p.x - o.cam.x, p.y - o.cam.y) < o.dist * 1.15 + p.r; });
  for (const p of seen.sort((a, b) => b.y - a.y)) draw(p, o);
  busy.clear();
  g.instanceCount = n;
  if (!n) return;
  all.clearUpdateRanges();
  all.addUpdateRange(0, n * PER);
  all.needsUpdate = true;
  items.push({ model });
}
return { smogMap, within, shadow, smogging };
};
