/* Ground surfaces: any shader, lying on the street, under everyone. For the engine, so no champion is named in here.
   They are part of the real scene: units, walls and rails hide them, the mood and the fog colour them, range rings are drawn over them and they get no ink line.
   How to use it: people/Omie/GROUND.md. Try it: Workshop, Champions, Ground surfaces.

   const tar = Ground.of(R).surface({
     name: 'tar',
     params: { heat: 0, ripple: 4 },                 // numbers each strip can have for itself, up to 8, and what they are if not given. p_heat, p_ripple in the shader
     uniforms: { wall: { value: null } },            // what all strips share. Say them in the shader too
     height: 'return layers(at / 80., 2, strip.seed) * p_ripple;',            // optional: how high the surface pretends to be. Gives surfaceNormal(at, uv, step)
     fronts: true,                                   // optional: it can mirror the street around it. Gives front(from, ray, ...), see fronts.js
     surface: 's.base = vec3(.01); s.alpha = coverage(...);' })               // the look of one spot
   every picture: tar.strip({ x, y, dx, dy, len, wide, age, seed, heat: 1 })  // starts at x, y and runs along dx, dy

   All strips of a surface are one draw call, one material and one shader, however many there are. */
import { GLSL } from './glsl.js';
import { FRONTS, create as fronts } from './fronts.js';

const Z = 9.5, ORDER = 4;            // over road paint and tiles (up to 8), under the marks on the ground (height 11, order 5)
const FIRST = 16, PER = 16, MOST = 8; // room for this many strips at first, numbers for each strip, how many of a surface's own

const VERT = `attribute vec4 iPlace; attribute vec4 iShape; attribute vec4 iA; attribute vec4 iB; uniform float uPad;
varying vec2 vSpot; flat varying vec4 vShape; flat varying vec2 vDir; flat varying vec4 vA; flat varying vec4 vB;
void main() { vec2 at2 = vec2(mix(-uPad, iShape.x + uPad, position.x), position.y * (iShape.y + 2.0 * uPad));
  vSpot = at2; vShape = iShape; vDir = iPlace.zw; vA = iA; vB = iB;
  vec3 transformed = vec3(iPlace.xy + iPlace.zw * at2.x + vec2(-iPlace.w, iPlace.z) * at2.y, 0.0);
  #include <project_vertex>
}`;

const FRAG = (o, names) => `uniform float uTime;
varying vec2 vSpot; flat varying vec4 vShape; flat varying vec2 vDir; flat varying vec4 vA; flat varying vec4 vB;
struct Strip { float len; float wide; float age; float seed; vec2 dir; };
struct Surface { vec3 base; vec3 glow; float alpha; };
Strip strip; float time;
${GLSL.all}
${o.fronts ? FRONTS : ''}
${names.map((n, i) => `#define p_${n} ${i < 4 ? 'vA' : 'vB'}.${'xyzw'[i % 4]}`).join('\n')}
${o.head || ''}
${o.height ? `float height(vec2 at, vec2 uv) { ${o.height} }
vec3 surfaceNormal(vec2 at, vec2 uv, float e) { return normalFrom(height(at, uv), height(at + vec2(e, 0.0), uv + vec2(strip.dir.x, -strip.dir.y) * e), height(at + vec2(0.0, e), uv + vec2(strip.dir.y, strip.dir.x) * e), e); }` : ''}
void surface(vec2 at, vec2 uv, inout Surface s) { ${o.surface} }
void main() {
  strip = Strip(vShape.x, vShape.y, vShape.z, vShape.w, vDir); time = uTime;
  Surface s = Surface(vec3(0.0), vec3(0.0), 1.0); surface(vWorld.xy, vSpot, s); s.alpha = clamp(s.alpha, 0.0, 1.0);
  if (s.alpha < 0.002 && max(s.glow.r, max(s.glow.g, s.glow.b)) < 0.002) discard;
  vec3 outgoingLight = s.base; vec4 diffuseColor = vec4(s.base, 1.0);
  #include <opaque_fragment>
  /* the mood has done its work on the base. The glow is a light: night does not dim it, distance fog does */
  vec3 glow = s.glow * (mOn > 0.5 ? 1.0 - smoothstep(1.02, 2.3, vDeep / mDist) * mFogA : 1.0);
  gl_FragColor = vec4(linearToOutputTexel(vec4(gl_FragColor.rgb + glow, 1.0)).rgb * s.alpha + linearToOutputTexel(vec4(glow, 1.0)).rgb * (1.0 - s.alpha), s.alpha); // where there is glow but no surface it only adds light
}`;

const made = new WeakMap();
function create(R) {
  const THREE = R.three, time = { value: 0 }, all = new Set(), painters = new Set(), photos = fronts(R), cold = []; let coming = 0; // surfaces whose shader is still on its way, and those that wait to be drawn once
  /* ready is not enough for every browser: Firefox only really builds a shader when it is first drawn, a stall of 150 ms in the middle of a fight. So each is drawn once, one pixel of it, right before a picture that covers it */
  function thaw() { const { s, self } = cold.pop(), r = R.renderer, cam = new THREE.PerspectiveCamera(); cam.position.set(0, 0, 90); cam.updateMatrixWorld(); if (self.count) return; self.strip({ x: -200, y: 0, len: 400, wide: 400, age: .1 }); self.flush([]); const auto = r.autoClear, cut = r.getScissorTest(), box = r.getScissor(new THREE.Vector4()); r.setRenderTarget(null); r.autoClear = false; r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(s, cam); r.setScissor(box); r.setScissorTest(cut); r.autoClear = auto; self.flush([]); }

  function surface(o) {
    const names = Object.keys(o.params || {}), first = names.map(n => o.params[n]), bad = names.find(n => !/^[a-z]\w*$/i.test(n));
    if (bad != null || names.length > MOST) throw new Error(`Ground surface ${o.name}: ${bad != null ? `"${bad}" is no name for a number` : `at most ${MOST} numbers of its own`}`);
    const mat = new THREE.ShaderMaterial({ name: 'ground ' + o.name, defines: { LIT_DARK: '0.0' }, vertexShader: VERT, fragmentShader: FRAG(o, names), uniforms: { uTime: time, uPad: { value: o.pad || 0 }, ...(o.fronts ? photos.uniforms : {}), ...o.uniforms },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    R.mooded(mat, 1); // mood, fog and the rest, the same as every other material. It swaps lines three.js puts in, so look that it still found them
    const before = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { before.call(mat, sh, r); if (!sh.fragmentShader.includes('mOn > .5 && rMood') || !sh.vertexShader.includes('vWorld = ')) console.error(`Ground surface ${o.name}: the mood did not get in. Has three.js or retro() in gfx.js changed?`); };

    const geo = new THREE.InstancedBufferGeometry(); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, 1, -.5, 0, 1, .5, 0, 0, .5, 0], 3)); geo.instanceCount = 0;
    let room = 0, buf = null; const grow = n => { if (room) geo.dispose(); room = n; buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * PER), PER).setUsage(THREE.DynamicDrawUsage); ['iPlace', 'iShape', 'iA', 'iB'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); };
    grow(FIRST); if (o.fronts) photos.use();
    const model = R.single(geo, mat, o.order ?? ORDER, o.z ?? Z); let rows = [];

    const self = { name: o.name, uniforms: mat.uniforms, get count() { return geo.instanceCount; },
      /* one strip in this picture. Ask again every picture for as long as it should be there. age and seed: seconds since it began, and any number */
      strip(q) { rows.push(q); },
      flush(items) { const n = rows.length; geo.instanceCount = n; if (!n) return; if (n > room) grow(Math.max(n, room * 2));
        if (n > 1) rows.sort((a, b) => (b.age || 0) - (a.age || 0)); // the newest lies on top
        const A = buf.array; rows.forEach((q, i) => { const k = i * PER, l = Math.hypot(q.dx ?? 1, q.dy || 0) || 1; A[k] = q.x; A[k + 1] = q.y; A[k + 2] = (q.dx ?? 1) / l; A[k + 3] = (q.dy || 0) / l; A[k + 4] = q.len; A[k + 5] = q.wide; A[k + 6] = q.age || 0; A[k + 7] = q.seed || 0; for (let j = 0; j < names.length; j++) A[k + 8 + j] = q[names[j]] ?? first[j]; });
        buf.clearUpdateRanges(); buf.addUpdateRange(0, n * PER); buf.needsUpdate = true; rows = []; items.push({ model }); },
      drop() { if (!all.delete(self)) return; if (o.fronts) photos.leave(); rows = []; R.drop(model); geo.dispose(); mat.dispose(); } };
    all.add(self);
    { const s = new THREE.Scene(); s.add(model.template); coming++; R.renderer.compileAsync(s, new THREE.PerspectiveCamera(), R.scene).then(() => { coming--; if (all.has(self)) cold.push({ s, self }); }); } // ask for the shader now: the graphics card gets it ready in the background (about 60 ms), not at the first strip. So make surfaces while loading, not when an ability is used
    return self; }

  return { surface, R, photos,
    /* fn(now) runs every picture and asks for strips. Gives back a function that stops it */
    paint(fn) { painters.add(fn); return () => painters.delete(fn); },
    /* world.js calls this once a picture, before the scene is drawn. now: the match clock, so pause and slow motion work by themselves */
    frame(now, items) { time.value = now; if (cold.length && !R.dry) thaw(); if (!R.dry) photos.frame(); for (const f of painters) f(now); for (const s of all) s.flush(items); },
    get waiting() { return cold.length + coming; }, get surfaces() { return [...all]; } }; }

/* one for each drawing (gfx.js), made the first time it is asked for */
const Ground = {
  of(R) {
    let g = made.get(R);
    if (!g) made.set(R, (g = Ground.main = create(R)));
    return g;
  },
  main: null,
  GLSL // for shaders in files that are no modules (fx/)
};

window.Ground = Ground;
export default Ground;
