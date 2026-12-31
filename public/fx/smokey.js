'use strict';
/* Smokey: flames, embers, smoke and burning oil.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).smokey = env => {
const { R, fly, fx, set, npic, puff, SMOKE, FLAME, clamp, rnd } = env;

fx('Smokey: pictures', [['sm.code', 'Fire made in code (0 = the old fire)', 1, 0, 1, 1, ''], ['sm.pic', 'Use the Midjourney pictures (0 = old shapes)', 1, 0, 1, 1, '']]);
fx('Smokey: flames', [['sm.floor', 'Flat orange fire painted on the street', .45, 0, 1, .01, ' x'], ['sm.flameH', 'Flame height', 170, 20, 500, 1, ' units'], ['sm.flameW', 'Flame width', 1, .2, 3, .05, ' x'], ['sm.flameGlow', 'Flame brightness', 1.6, 0, 3, .05, ' x'], ['sm.flameFlick', 'Flame flicker (pictures a second)', 12, 0, 40, 1, ''], ['sm.flameWobble', 'Flame size wobble', 1, 0, 3, .05, ' x'], ['sm.flameLean', 'Flames lean apart', .25, 0, 1, .01, ' radians'], ['sm.cFlame', 'Flame tint', '#ffffff', 0, 0, 0, 'color']]);
fx('Smokey: embers', [['sm.embers', 'Embers off each flame (a second)', 2.5, 0, 20, .1, ''], ['sm.emberSize', 'Ember size', 14, 2, 60, 1, ' units'], ['sm.emberRise', 'How fast they rise', 90, 0, 400, 5, ' units a second'], ['sm.emberDrift', 'How far they drift sideways', 40, 0, 200, 5, ' units a second'], ['sm.emberLife', 'How long they last', .9, .1, 3, .05, ' s'], ['sm.emberGlow', 'Ember brightness', 1.4, 0, 3, .05, ' x'], ['sm.emberStar', 'Share that are little stars', .25, 0, 1, .05, '']]);
fx('Smokey: smoke', [['sm.smokeA', 'Smoke strength', .55, 0, 1, .01, ''], ['sm.smokeSize', 'Smoke size', 1, .1, 4, .05, ' x'], ['sm.smokeGrow', 'Smoke grows by', 1.6, .5, 4, .05, ' x'], ['sm.smokeLife', 'Smoke lasts', 1, .2, 4, .05, ' x'], ['sm.fireSmoke', 'Smoke off each flame (a second)', .5, 0, 5, .05, ''], ['sm.cSmoke', 'Smoke tint', '#ffffff', 0, 0, 0, 'color']]);
fx('Smokey: Q cigarette and burst', [['sm.trail', 'Fire trail length', 170, 0, 600, 5, ' units'], ['sm.trailW', 'Fire trail width', 1, .2, 4, .05, ' x'], ['sm.trailGlow', 'Fire trail brightness', 1.3, 0, 3, .05, ' x'], ['sm.burst', 'Burst size', 260, 0, 800, 5, ' units'], ['sm.burstTime', 'Burst time', .3, .05, 1.5, .01, ' s'], ['sm.burstGlow', 'Burst brightness', 1.4, 0, 3, .05, ' x'], ['sm.burstSparks', 'Sparks from the burst', 12, 0, 60, 1, ''], ['sm.burstSpeed', 'Spark speed', 380, 0, 1200, 10, ' units a second'],
  ['sm.ring', 'Fire ring size, times the circle', 1, .3, 2.5, .01, ' x'], ['sm.ringGlow', 'Fire ring brightness', 1.1, 0, 3, .05, ' x'], ['sm.ringFlick', 'Fire ring flicker (pictures a second)', 8, 0, 30, 1, ''], ['sm.ringFlames', 'Flames standing round the ring', 6, 0, 24, 1, ''], ['sm.ringFlameSize', 'Their size', .5, 0, 2, .05, ' x']]);
fx('Smokey: E trail and R', [['sm.trailFlames', 'Flames on each burning trail spot', 2, 0, 8, 1, ''], ['sm.trailFlameSize', 'Their size', .45, 0, 2, .05, ' x'], ['sm.rFlames', 'Flames on the R fire', 18, 0, 60, 1, ''], ['sm.rFlameSize', 'Their size', .7, 0, 2, .05, ' x']]);
/* ---------- Smokey's fire from Cameron's Midjourney picks: flames (five pictures taking turns so they flicker), embers rising off them, cartoon smoke, a fiery trail behind his cigarette, a burst where it lands and a ring of fire round the burning circle. Settings in Effects under Smokey ---------- */
const SM = set('sm'), smPic = () => SM.pic >= .5;
let FDT = 0, embs = [], burstSeen = new WeakSet();
env.wipe.push(() => { embs = []; }); // a new match
function ember(x, y, z, o = {}) { const star = Math.random() < SM.emberStar, k = star ? 4 + (Math.random() * 3 | 0) : 1 + (Math.random() * 3 | 0); embs.push({ x, y, z, vx: (Math.random() - .5) * 2 * SM.emberDrift, vy: (Math.random() - .5) * 2 * SM.emberDrift, vz: SM.emberRise * (.6 + Math.random() * .8), g: 0, t: 0, life: SM.emberLife * (.6 + Math.random() * .8), s: SM.emberSize * (.6 + Math.random() * .8), k, ph: Math.random() * 9, ...o }); if (embs.length > 260) embs.shift(); }
function fireCard(items, x, y, z, size, i, T) { const w = SM.flameWobble, n = 1 + (((Math.floor(T * SM.flameFlick + i * 1.7)) % 5) + 5) % 5, H = SM.flameH * size * (.88 + .12 * w * Math.sin(T * 17 + i * 2.4) + .08 * w * Math.sin(T * 29 + i * 5)), m = npic('smflame' + n, 'up', 16 * SM.flameGlow, SM.cFlame); if (!m) return false;
  items.push({ model: m, x, y, z, face: Math.sin(i * 12.9898) * SM.flameLean, size: [H * SM.flameW * (i % 2 ? -1 : 1), H, H] });
  if (FDT > 0) { if (Math.random() < SM.embers * size * FDT) ember(x + (Math.random() - .5) * H * .3, y + (Math.random() - .5) * H * .3, z + H * .45); if (Math.random() < SM.fireSmoke * size * FDT) puff(SMOKE, x, y, z + H * .8, { vz: 55, a: 1.6 * size, b: 1.6 * size * SM.smokeGrow, life: 1.2, pk: 1 }); } return true; }
/* a ring of fire round a burning circle (Q, and oil on fire), two pictures taking turns, with flames standing round the edge */
const floorFire = () => smPic() ? SM.floor : 1; // how strong the flat orange fire painted on the street is, so the flame pictures stand out on it
function fireRing(z, fade, T, items) { if (fade <= 0) return; const fl = SM.ringFlick ? Math.floor(T * SM.ringFlick) : 0, m = npic('smfring' + (1 + fl % 2), 'flat', 16 * SM.ringGlow * fade, SM.cFlame), D = z.r * 2 * SM.ring / .66; if (m) items.push({ model: m, x: z.x, y: z.y, z: 4, face: fl * 2.1 + z.x, size: [D, D, 1] });
  const n = Math.round(SM.ringFlames); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + z.x * .01; fire(items, z.x + Math.cos(a) * z.r * .85, z.y + Math.sin(a) * z.r * .85, SM.ringFlameSize * fade, i + Math.floor(z.x), T); } }
function smoking(dt, items) { embs = fly(embs, dt, { drag: 1.5 });
  for (const e of embs) { const k = e.t / e.life, f = Math.min(1, k * 8) * (1 - k) * (.75 + .25 * Math.sin(e.t * 30 + e.ph)), m = npic('smspark' + e.k, 'face', 16 * SM.emberGlow * f + 1); if (m) items.push({ model: m, x: e.x, y: e.y, z: e.z, scale: e.s * (1 - k * .5) + .01 }); } }
const fire = (items, x, y, size, i, T, z = 0) => { if (size > .03 && smPic() && fireCard(items, x, y, z, size, i, T)) return; if (size > .03) items.push({ model: FLAME, x, y, z, face: i * 2.4 + Math.sin(T * 3 + i) * .5, scale: size * (.82 + .2 * Math.sin(T * 17 + i * 2.4) + .12 * Math.sin(T * 29 + i * 5)) }); };
/* n spots spread evenly over a circle */
const spread = (n, r, f) => { for (let i = 0; i < n; i++) { const q = Math.sqrt((i + .5) / n) * r, a = i * 2.39996; f(Math.cos(a) * q, Math.sin(a) * q, i); } };
/* Smokey's R: where he faces. The first turn whips around to throw the oil and slows down, the second follows the fire */
const turnOf = z => { const T1 = z.half, T2 = z.fy, e = z.t; return { T1, T2, e, a: z.fx + 6.2832 * (1 - (1 - Math.min(1, e / T1)) ** 1.7 + clamp((e - T1) / T2, 0, 1)) }; };
/* the drops of that splash: which way, how far out they land (0 to 1) and how long they fly. Most land just ahead of the oil, every second one goes high and lands late */
const DROPS = 44, dropOf = (z, i) => { const high = i % 2 === 0, d = high ? .35 + rnd(i, 11) * .5 : .62 + rnd(i, 11) * .34; return { a: (i + rnd(i, 10) * .9) / DROPS * 6.2832, d, high, size: 1.3 + rnd(i, 12) * 1.9, life: high ? .32 + rnd(i, 13) * .22 : .03 + d * .13 }; };
/* what lies on the street. Returns true when it drew this one */
const blot = (z, r, w = .05) => Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.2832, q = r * (1 - w + w * Math.sin(a * 3 + z.x) + w * .7 * Math.sin(a * 7 + z.y)); return [z.x + Math.cos(a) * q, z.y + Math.sin(a) * q]; });

/* ---------- oil: the liquid of Gimbal's melted street (tar.js), in the shape of Smokey's puddles, trail and splash (oil.js). ground() in world.js says every picture which oil there is, frame() draws it.
   Settings in Effects under Smokey: oil. 0 on the first one brings the flat shapes back ---------- */
if (window.Tar) fx('Smokey: oil', [['oil.on', 'Liquid oil (0 = old flat shapes)', 1, 0, 1, 1, ''], ['oil.drops', 'Drops round a puddle', 6, 0, 16, 1, ''], ...Object.entries(Tar.DIALS).filter(([q]) => !['drops', 'heat', 'boil', 'splash'].includes(q)).map(([q, [name, a, b, s]]) => ['oil.' + q, name, Tar.LOOKS.W[q], a, b, s, ''])]);
let oilFace = null, oilV = -1, oils = [];
/* asked for as soon as a Smokey is seen, so the shader is ready before his first can lands */
const oilOf = () => { if (!oilFace) oilFace = window.Oil && window.Tar && window.Ground ? Oil.shared(Ground.of(R)) : null; if (oilFace && oilV !== env.fxVer) { oilV = env.fxVer; for (const q in Tar.DIALS) if (window.FX.was('oil.' + q) != null && q !== 'drops') oilFace.set(q, window.FX.get('oil.' + q)); } return oilFace; };
const oilOn = () => !!window.Tar && window.FX.get('oil.on') >= .5 && !!oilOf();
const oilSpot = (x, y, r, gone) => { if (r > 1 && gone < 1) oils.push({ x, y, r, gone }); };
/* a puddle (W, and the same one on fire) or a spot of the trail. r: how far it has spread, a: 1 there, 0 gone. The drops come from the place, so they stay the same when it catches fire */
function oilPool(z, r, a, trail) { oilSpot(z.x, z.y, r, 1 - a); if (trail) return; const n = Math.round(window.FX.get('oil.drops')), s = Math.round(z.x) * .37 + Math.round(z.y) * .71; for (let i = 0; i < n; i++) { const an = (i + rnd(i, s)) / n * 6.2832, q = r * (.93 + .1 * rnd(i, s + 1)); oilSpot(z.x + Math.cos(an) * q, z.y + Math.sin(an) * q, r / z.r * (4 + 9 * rnd(i, s + 2) ** 2), 1 - a); } }
/* his R: a pool with round fingers racing out ahead of it, and the drops that landed before it got there. n: how far out it is, 0 to 1 */
function oilSplash(z, n, a) { oilSpot(z.x, z.y, z.r * n * (1 - (1 - n) * .28), 1 - a); if (n >= 1) return;
  for (let i = 0; i < 14; i++) { const an = (i + .5 - z.x * .01) / 14 * 6.2832, f = .25 + 1.1 * rnd(i, 15), tip = z.r * Math.min(1, n * (1 + (1 - n) * (f - .28))), w = z.r * (.07 + .05 * rnd(i, 14)) * Math.min(1, n * 3); for (const [q, s] of [[tip - w, 1], [tip - w * 2.2, .85]]) if (q > 0) oilSpot(z.x + Math.cos(an) * q, z.y + Math.sin(an) * q, w * s, 1 - a); }
  for (let i = 0; i < DROPS; i++) { const q = dropOf(z, i); if (z.t >= q.life) oilSpot(z.x + Math.cos(q.a) * q.d * z.r, z.y + Math.sin(q.a) * q.d * z.r, 8 + q.size * 6, 1 - a); } }
function oiling(units) { if (oils.length) oilOf().draw(oils); else if (!oilFace && units.some(u => u.key === 'smokey')) oilOn(); oils = []; }

/* ---------- his fire, made in code (flames.js). The old one with the pictures above comes back with "Fire made in code" on 0 ---------- */
const coded = () => SM.code >= .5;
/* what burns on the street. False for the part of his R before the fire starts, then only the oil is there */
function burning(z) {
  const left = z.d - z.t;
  const seed = 1 + (Math.abs(Math.round(z.x * 3 + z.y * 7)) % 97);
  if (z.k === 'spill') {
    if (z.t <= z.half) return false;
    env.fireCircle({ x: z.x, y: z.y, r: z.r, t: z.t - z.half, left, seed, sweep: { from: z.fx, time: z.fy, lag: Cast.FIRELAG } });
    return true;
  }
  if (z.k === 'flame' && z.half) env.fireSpot({ x: z.x, y: z.y, r: z.r, t: z.t, left, seed });
  else env.fireCircle({ x: z.x, y: z.y, r: z.r, t: z.t, left, seed });
  if (z.k === 'ember') env.fireBurst(z.x, z.y, 34, SM.burst * .8, z.t / SM.burstTime);
  return true;
}
const cigTail = (s, dx, dy) => env.fireTail(s.x, s.y, 88, dx, dy, SM.trail * 1.15, 22 * SM.trailW);
const ashTail = (s, dx, dy) => env.fireTail(s.x, s.y, 88, dx, dy, 80, 12);
/* his show events: the flat rings are not needed any more. The lighter is a small burst at his hand */
let sparks = [];
env.wipe.push(() => { sparks = []; });
function smoked(e) {
  if (!coded() || e.v !== 'flare') return false;
  if (e.s === 'flick') sparks.push({ x: e.x, y: e.y, t: 0, life: .22 });
  return true;
}
function lighting(dt) {
  for (const q of sparks) env.fireBurst(q.x, q.y, 105, 74, (q.t += dt) / q.life);
  sparks = sparks.filter(q => q.t < q.life);
}

/* ---------- his oil and his fire on the street in styles 2 and 5 (smokey-cel.js, smokey-laser.js). Everything is a circle: a puddle is one, a trail is many, a splash is a pool with fingers made of circles.
   They melt into one shape because they are painted in layers (all rims, then all insides) and the pattern belongs to the street, not to the circle: where two overlap they have the same color. All of it is one draw call.
     smokeStreet(name, pattern, fire, oil)   pattern: GLSL with vec4 fireAt(vec2 w, float edge, float big, float heat) and vec3 oilAt(vec2 w), rgb and how solid it is (below 0.5 it burns away first).
                                             fire, oil: four colors each, dark to bright, in the shader uF and uO
       oil(x, y, r, gone)                    gone: 0 there, 1 eaten up
       fire(x, y, r, { gone, heat, big, sweep: [from, seconds since it was lit, seconds for a turn] })   heat: 1 just caught fire, calm: 1 only the dark burning ground with hardly a flame, so something in front of it stands out, big: one circle by itself, so its edge may burn brighter
       puddle(z, r, gone)   splash(z, gone)  a W puddle with its drops, and the oil of his R flying out
       flush(items)                          once a picture */
const STREET_VERT = 'attribute vec4 aP, aS; attribute vec4 aT; varying vec2 vW; varying vec4 vP, vS, vT; void main() { vW = position.xy; vP = aP; vS = aS; vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const streetFrag = pattern => `precision highp float; uniform float uTime; uniform vec3 uF[4], uO[4]; varying vec2 vW; varying vec4 vP, vS, vT;
float h2(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); }
${pattern}
void main() { float px = max(1e-3, max(length(dFdx(vW)), length(dFdy(vW)))), d = length(vP.xy), a = clamp((vP.z - d) / px + 0.5, 0.0, 1.0), lit = 9.0, heat = vS.y;
  if (vT.x > 0.0) { float turn = fract((atan(vP.y, vP.x) - vS.z) / 6.2831853); lit = vS.w - turn * vT.x - d / vT.z * ${window.Cast ? Cast.FIRELAG.toFixed(3) : '0.150'}; a *= clamp(lit / (px * vT.x / (6.2831853 * max(d, 20.0)) + 0.002), 0.0, 1.0); heat = max(heat, 1.0 - lit / 0.26); }
  if (a < 0.004) discard;
  vec3 c; float solid = soft(vW / 34.0) * 0.7 + 0.15;
  if (vP.w > 0.5) { vec4 f = fireAt(vW, vT.z - d, vS.z > 50.0 ? 0.0 : 1.0, clamp(heat, -1.0, 1.0)); solid = f.a; c = vT.y > 0.5 ? f.rgb : mix(uF[2], uF[3], step(0.35, heat)); }
  else c = vT.y > 0.5 ? oilAt(vW) : uO[2];
  a *= vS.x <= 0.0 ? 1.0 : clamp((solid - vS.x * 1.05) * 14.0 + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(c * a, a); }`;
function smokeStreet(name, pattern, fire, oil) {
  const THREE = R.three, W = 15, lists = [[], [], [], []], col = l => l.map(c => new THREE.Vector3(...env.hex(c)));
  const geo = new THREE.BufferGeometry(), mat = new THREE.ShaderMaterial({ name, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: { value: 0 }, uF: { value: col(fire) }, uO: { value: col(oil) } }, vertexShader: STREET_VERT, fragmentShader: streetFrag(pattern) });
  let room = 0, buf = null, model = null, ready = false;
  const load = () => { if (!model) { model = R.single(geo, mat, 4.35, 4); Promise.resolve(R.ask(model)).then(() => { ready = true; }); } };
  const put = (L, x, y, r, kind, s, t) => { if (r > .5) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) lists[L].push(x + i * r, y + j * r, 0, i * r, j * r, r, kind, ...s, ...t); };
  const self = {
    load,
    oil(x, y, r, gone = 0, rim = 5) { if (gone >= 1) return; const s = [gone, 0, 0, 0]; put(0, x, y, r, 0, s, [0, 0, r, 0]); const i = Math.min(rim, r * .3); put(1, x + i * .4, y - i * .55, r - i, 0, s, [0, 1, r, 0]); },
    fire(x, y, r, { gone = 0, heat = 0, calm = 0, big = true, sweep = null, rim = 7 } = {}) { if (gone >= 1) return; const s = [gone, calm ? -calm : Math.max(0, heat), sweep ? sweep[0] : big ? 0 : 99, sweep ? sweep[1] : 0], n = sweep ? sweep[2] : 0; put(2, x, y, r, 1, s, [n, 0, r, 0]); put(3, x, y, r - Math.min(rim, r * .3), 1, s, [n, 1, r, 0]); },
    puddle(z, r, gone) { self.oil(z.x, z.y, r, gone); const s = Math.round(z.x) * .37 + Math.round(z.y) * .71; for (let i = 0; i < 7; i++) { const a = (i + rnd(i, s)) / 7 * 6.2832, q = r * (.95 + .1 * rnd(i, s + 1)); self.oil(z.x + Math.cos(a) * q, z.y + Math.sin(a) * q, r / z.r * (5 + 11 * rnd(i, s + 2) ** 2), gone, 3); } },
    splash(z, gone) { const n = window.Cast.flood(z); self.oil(z.x, z.y, z.r * n * (1 - (1 - n) * .28), gone, 7); if (n >= 1) return;
      for (let i = 0; i < 14; i++) { const an = (i + .5 - z.x * .01) / 14 * 6.2832, f = .25 + 1.1 * rnd(i, 15), tip = z.r * Math.min(1, n * (1 + (1 - n) * (f - .28))), w = z.r * (.07 + .05 * rnd(i, 14)) * Math.min(1, n * 3); for (let j = 0; j < 5; j++) { const q = tip - w * (1 + j * .8); if (q > 0) self.oil(z.x + Math.cos(an) * q, z.y + Math.sin(an) * q, w * (1 + .12 * j), gone); } }
      for (let i = 0; i < DROPS; i++) { const q = dropOf(z, i); if (z.t >= q.life) self.oil(z.x + Math.cos(q.a) * q.d * z.r, z.y + Math.sin(q.a) * q.d * z.r, 8 + q.size * 6, gone, 3); } },
    flush(items) { const n = lists.reduce((t, l) => t + l.length, 0); if (!n) { geo.setDrawRange(0, 0); return; } load(); mat.uniforms.uTime.value = env.NOW % 1000;
      if (n > room) { geo.dispose(); room = Math.max(n, room * 2, 60 * 6 * W); buf = new THREE.InterleavedBuffer(new Float32Array(room), W).setUsage(THREE.DynamicDrawUsage); for (const [k, w, at] of [['position', 3, 0], ['aP', 4, 3], ['aS', 4, 7], ['aT', 4, 11]]) geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, w, at)); }
      let at = 0; for (const l of lists) { if (l.length) buf.array.set(l, at); at += l.length; l.length = 0; } buf.clearUpdateRanges(); buf.addUpdateRange(0, n); buf.needsUpdate = true; geo.setDrawRange(0, n / W); if (ready) items.push({ model }); } };
  return self; }

return { smokeStreet, smokeTips: new Map(), coded, burning, cigTail, ashTail, smoked, lighting, oilOn, oilPool, oilSplash, oiling, SM, smPic, fire, fireRing, burstSeen, ember, spread, DROPS, dropOf, blot, floorFire, turnOf, get FDT() { return FDT; }, set FDT(v) { FDT = v; }, smoking }; };
