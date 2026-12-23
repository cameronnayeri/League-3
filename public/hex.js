/* Ghostly magic that glows, for any champion: soft energy worked out in a shader. White hot where it is thick, purple and then nearly black where it is thin, with streaks that run through it, edges that fray into wisps, a wide glow and darkness around it. No pictures. fx/hex.js says when a piece is born and how it moves, this file only draws.
   A piece is a flat card that faces the camera with up to 40 round dots on it. Dots in a row are joined into a limb that goes smoothly from one thickness to the next, and limbs that touch flow together. That is only the skeleton: the shader bends, frays and lights it.

   const G = Hex.make(VX);                                     // while loading
   G.open(x, y, z, pal)                                        // the middle of the card in the street, pal from G.pal(body, dark, bright, glow)
   G.dot(u, v, r, start)                                       // u to the right and v up on the card, in units. start: true begins a new limb
   G.flow(u, v, length, wear, seed)                            // which way it flies: the streaks run along it and it cools down and frays over that length. u and v both 0: it bursts out of the middle instead. wear: 0 whole, 1 all blown away
   G.close(halo, light, thick)                                 // how far the soft glow reaches, how strong everything is, and how deep inside it is white (units)
   G.twinkle(x, y, z, size, turn, pal)                         // a small spark of light
   G.frame(time)                                               // once a picture, after everything

   It is drawn over the picture, in vfx.js, with the glow of that layer. Pieces that lie over each other add up and get brighter */
import * as THREE from 'three';
import { GLSL } from './glsl.js';

const DOTS = 40, ROWS = 128, PER = 20;
const VERT = `attribute vec4 iAt; attribute vec4 iBox; attribute vec4 iInfo; attribute vec4 iTint; attribute vec4 iFlow;
varying vec2 vP; flat varying vec4 vI; flat varying vec4 vF; flat varying vec3 vBody; flat varying vec3 vDark; flat varying vec3 vBright; flat varying vec3 vGlow; flat varying float vMore;
vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }
void main() { vP = iBox.xy + position.xy * iBox.zw; vI = iInfo; vF = iFlow; vMore = iAt.w; vBody = open(iTint.x); vDark = open(iTint.y); vBright = open(iTint.z); vGlow = open(iTint.w);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + right * vP.x + up * vP.y, 1.0); }`;
const FLAT = window.Flat; // the flat version, style 2
const FRAG = `precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uDots; uniform float uTime, uFray, uShade;
varying vec2 vP; flat varying vec4 vI; flat varying vec4 vF; flat varying vec3 vBody; flat varying vec3 vDark; flat varying vec3 vBright; flat varying vec3 vGlow; flat varying float vMore;
${GLSL.NOISE}
${FLAT.GLSL}
float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/* below 0 inside the skeleton */
float bones(vec2 p) { float d = 1e4, limb = 1e4, melt = 1.0; vec4 a = vec4(0.0); int row = int(vI.x), n = int(vI.y);
  for (int i = 0; i < n; i++) { vec4 b = texelFetch(uDots, ivec2(i, row), 0);
    if (b.w > 0.0) { d = join(d, limb, melt); limb = length(p - b.xy) - b.z; melt = b.w; }
    else { vec2 v = b.xy - a.xy; float t = clamp(dot(p - a.xy, v) / max(dot(v, v), 1e-4), 0.0, 1.0); limb = join(limb, length(p - a.xy - v * t) - mix(a.z, b.z, t), max(0.5, mix(a.z, b.z, t) * 0.35)); }
    a = b; }
  return join(d, limb, melt); }
void main() {
  if (vI.y < 0.5) { /* a spark: a hot point with four short soft rays */
    float s = vI.z, cs = cos(vMore), sn = sin(vMore); vec2 q = mat2(cs, sn, -sn, cs) * vP / s; float r = length(q), ray = exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.5) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.5), hot = exp(-r * r * 60.0), k = 1.0 - smoothstep(0.7, 1.0, r);
    if (uFlat > 0.5) { float dia = pow(abs(q.x), 0.55) + pow(abs(q.y), 0.55), a = step(dia, 0.72); if (a < 0.5) discard; gl_FragColor = vec4(mix(vGlow, vBright, step(dia, 0.52)), 1.0); return; } /* flat: a small sharp diamond */
    gl_FragColor = vec4((vBright * (hot * 3.0 + ray * 1.6) + vGlow * exp(-r * 5.0) * 0.8) * k, (exp(-r * 4.0) * 0.4 + hot) * k); return; }
  float halo = vI.z, power = vI.w, wear = vF.w, seed = floor(vMore), thick = fract(vMore) * 100.0, len = vF.z, along, across, s; bool burst = dot(vF.xy, vF.xy) < 0.1;
  if (burst) { along = length(vP); across = (atan(vP.y, vP.x) + 3.1416) * 26.0; s = clamp(along / len, 0.0, 1.0); }
  else { along = -dot(vP, vF.xy); across = dot(vP, vec2(-vF.y, vF.x)); s = clamp(along / len, 0.0, 1.0); }
  /* the air it flies through: slow swirls push the edges about, more the further it is from the hot end */
  vec2 air = vP / 24.0 + (burst ? -normalize(vP + 1e-3) : vF.xy) * uTime * 3.4; vec2 push = vec2(layers(air, 2, seed), layers(air + 19.7, 2, seed + 3.0)) - 0.5;
  float d = bones(vP + push * uFray * (1.0 - 0.45 * uFlat) * mix(4.0, 26.0, s) * (1.0 + wear)); if (d > halo) discard;
  /* streaks of light that run through it, long along the flight and thin across it */
  float run = noise(vec2(along / 42.0 - uTime * 7.0, across / 6.5), seed + 11.0), fine = noise(vec2(along / 24.0 - uTime * 10.0, across / 3.2), seed + 17.0), streak = run * 0.65 + fine * 0.35;
  float gone = clamp(wear * 1.25 + s * s * 0.55, 0.0, 1.4), torn = smoothstep(gone - 0.3, gone + 0.12, streak + 0.16); /* holes open along the streaks, first at the cold end */
  float deep = max(-d, 0.0) / max(thick, 1.0), cover = smoothstep(2.5, -4.0, d) * torn, heat = clamp((1.0 - exp(-deep * 2.6)) * (1.08 - s * 1.0) * mix(0.72 + 0.4 * streak, 0.42 + 0.95 * streak, smoothstep(0.0, 0.4, burst ? 1.0 : s)) * (1.0 - wear * 0.75), 0.0, 1.0);
  vec3 c = mix(vDark, vBody, smoothstep(0.04, 0.42, heat)); c = mix(c, vBright, smoothstep(0.38, 0.78, heat)); c *= 0.7 + 0.75 * heat * heat; /* past white: that is what the glow of the layer grabs */
  c += vGlow * exp(-abs(d + 1.5) * 0.42) * 0.55 * (1.0 - s * 0.55) * streak * 1.6; /* a lit skin */
  if (uFlat > 0.5) { /* the same piece in flat tones: a dark sharp edge round it, three tones inside, and round holes that eat it from the cold end */
    float rim = min(2.0 + 0.16 * thick, 5.0), left = eaten(vP / (14.0 + 0.55 * thick) + (burst ? vec2(0.0) : vF.xy * uTime * 1.6), clamp(wear * 1.2 + s * s * 0.75 - 0.1, 0.0, 1.0), seed), in1 = clamp((1.0 - exp(-deep * 2.6)) * (1.12 - s * 0.95) * (0.85 + 0.3 * run) * (1.0 - wear * 0.6), 0.0, 1.0);
    float body = smoothstep(0.7, -0.7, d) * left, edge = smoothstep(rim + 0.7, rim - 0.7, d) * left; if (edge < 0.02) discard;
    vec3 f = mix(mix(mix(vDark * 0.7 + vBody * 0.3, vBody, step(0.2, in1)), mix(vGlow, vBody, 0.15), step(0.44, in1)), vBright, step(0.68, in1)); gl_FragColor = vec4(mix(vDark * 0.7 + vBody * 0.25, f, body) * edge, edge); return; }
  float far = clamp(1.0 - max(d, 0.0) / halo, 0.0, 1.0), near = exp(-max(d, 0.0) / (halo * 0.17)), left = (1.0 - s * 0.6) * (1.0 - wear) * mix(1.0, torn, 0.5);
  vec3 light = vGlow * (near * 0.42 + far * far * far * 0.1) * left; float shade = pow(far, 1.6) * uShade * left; /* the glow, and the darkness it stands in */
  float a = cover * mix(0.96, 0.82, s);
  gl_FragColor = vec4((c * a + light * (1.0 - a * 0.7)) * power, min(1.0, a + shade * (1.0 - a)) * min(1.0, power * 1.4)); }`;

function make(VX) {
  const data = new Float32Array(DOTS * ROWS * 4), tex = new THREE.DataTexture(data, DOTS, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const geo = new THREE.InstancedBufferGeometry(); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.instanceCount = 0;
  const MAX = ROWS + 32, buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * PER), PER).setUsage(THREE.DynamicDrawUsage), A = buf.array; ['iAt', 'iBox', 'iInfo', 'iTint', 'iFlow'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const uTime = { value: 0 }, uFray = { value: 1 }, uShade = { value: .5 }, mat = new THREE.ShaderMaterial({ name: 'hex magic', vertexShader: VERT, fragmentShader: FRAG, uniforms: { uFlat: FLAT.on, uDots: { value: tex }, uTime, uFray, uShade }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geo, mat), scene = new THREE.Scene(), layer = { scene, on: false, glow: .5, from: .8 }; mesh.frustumCulled = false; scene.add(mesh); VX.layer(layer);
  let n = 0, row = 0, dots = 0, x0, y0, x1, y1, ax, ay, az, tint, fu = 1, fv = 0, fl = 100, fw = 0, fs = 0, cold = 4; // the first pictures draw one piece nobody sees, or the first shot of a fight would stop the game for a moment
  const write = (x, y, z, turn, cx, cy, w, h, a, b, c, d, pal) => { const i = n++ * PER; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = turn; A[i + 4] = cx; A[i + 5] = cy; A[i + 6] = w; A[i + 7] = h; A[i + 8] = a; A[i + 9] = b; A[i + 10] = c; A[i + 11] = d; A[i + 12] = pal[0]; A[i + 13] = pal[1]; A[i + 14] = pal[2]; A[i + 15] = pal[3]; A[i + 16] = fu; A[i + 17] = fv; A[i + 18] = fl; A[i + 19] = fw; };
  const G = {
    pal: (...c) => c.map(h => parseInt(h.slice(1), 16)),
    open(x, y, z, pal) { ax = x; ay = y; az = z; tint = pal; fu = fv = fw = fs = 0; fl = 100; dots = 0; x0 = y0 = 1e9; x1 = y1 = -1e9; },
    dot(u, v, r, start) { if (dots >= DOTS || row >= ROWS || !(r > 0)) return; const i = (row * DOTS + dots++) * 4; data[i] = u; data[i + 1] = v; data[i + 2] = r; data[i + 3] = start || dots === 1 ? Math.max(1, r * .55) : 0; if (u - r < x0) x0 = u - r; if (u + r > x1) x1 = u + r; if (v - r < y0) y0 = v - r; if (v + r > y1) y1 = v + r; },
    flow(u, v, length, wear = 0, seed = 0) { const l = Math.hypot(u, v); fu = l ? u / l : 0; fv = l ? v / l : 0; fl = Math.max(1, length); fw = wear < 0 ? 0 : wear > 1 ? 1 : wear; fs = Math.floor(seed) % 200; },
    close(halo, light, thick = 14) { if (!dots || row >= ROWS || n >= MAX) return; const e = halo + 14; write(ax, ay, az, fs + Math.min(.98, thick / 100), (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + e * 2, y1 - y0 + e * 2, row++, dots, Math.max(3, halo), light, tint); },
    twinkle(x, y, z, size, turn, pal) { if (n < MAX && size > .5) write(x, y, z, turn, 0, 0, size * 2.2, size * 2.2, 0, 0, size, 1, pal); },
    set(fray, shade, glow) { uFray.value = fray; uShade.value = shade; layer.glow = glow; },
    frame(time) { uTime.value = time % 600; if (cold && cold--) { G.open(0, 0, -900, [0, 0, 0, 0]); G.dot(0, 0, .1, true); G.close(1, 0); }
      geo.instanceCount = n; layer.on = n > 0; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * PER); buf.needsUpdate = true; if (row) tex.needsUpdate = true; } n = row = 0; } };
  return G; }
window.Hex = { make }; // for the files that are not modules
