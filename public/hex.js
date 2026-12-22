/* Goo that glows, for any champion's magic: solid flat shapes that melt into each other, worked out in a shader. No pictures. fx/hex.js says when a piece is born and how it moves, this file only draws.
   A piece is a flat card that faces the camera with up to 40 round dots on it. Dots in a row are joined into a limb that goes smoothly from one thickness to the next, and limbs that touch melt together. So a fat head, a thin neck and a curling tail are just dots with different sizes.

   const G = Hex.make(VX);                                     // while loading
   G.open(x, y, z, pal)                                        // the middle of the card in the street, pal from G.pal(body, dark, shine, glow)
   G.dot(u, v, r, start)                                       // u to the right and v up on the card, in units. start: true begins a new limb
   G.close(halo, light)                                        // how far the soft glow reaches, and how strong it is
   G.twinkle(x, y, z, size, turn, pal)                         // a small star with four points
   G.frame()                                                   // once a picture, after everything

   It is drawn over the picture, in vfx.js. Around every shape is a dark line and a soft dark violet glow that also covers a bit, so it stands out on a light street and on a dark one */
import * as THREE from 'three';

const DOTS = 40, ROWS = 96, PER = 16;
const VERT = `attribute vec4 iAt; attribute vec4 iBox; attribute vec4 iInfo; attribute vec4 iTint;
varying vec2 vP; flat varying vec4 vI; flat varying vec3 vBody; flat varying vec3 vDark; flat varying vec3 vShine; flat varying vec3 vGlow; flat varying float vTurn;
vec3 open(float c) { vec3 s = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)); }
void main() { vP = iBox.xy + position.xy * iBox.zw; vI = iInfo; vTurn = iAt.w; vBody = open(iTint.x); vDark = open(iTint.y); vShine = open(iTint.z); vGlow = open(iTint.w);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + right * vP.x + up * vP.y, 1.0); }`;
const FRAG = `precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uDots; uniform float uRim;
varying vec2 vP; flat varying vec4 vI; flat varying vec3 vBody; flat varying vec3 vDark; flat varying vec3 vShine; flat varying vec3 vGlow; flat varying float vTurn;
float join(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/* below 0 inside the goo */
float goo(vec2 p) { float d = 1e4, limb = 1e4, melt = 1.0; vec4 a = vec4(0.0); int row = int(vI.x), n = int(vI.y);
  for (int i = 0; i < n; i++) { vec4 b = texelFetch(uDots, ivec2(i, row), 0);
    if (b.w > 0.0) { d = join(d, limb, melt); limb = length(p - b.xy) - b.z; melt = b.w; }
    else { vec2 v = b.xy - a.xy; float t = clamp(dot(p - a.xy, v) / max(dot(v, v), 1e-4), 0.0, 1.0); float r = mix(a.z, b.z, t); limb = join(limb, length(p - a.xy - v * t) - r, max(0.5, r * 0.35)); }
    a = b; }
  return join(d, limb, melt); }
void main() { float px = max(fwidth(vP.x), fwidth(vP.y)) + 1e-4; vec3 c; float a, soft;
  if (vI.y < 0.5) { /* a twinkle: hollow sides, four points, white in the middle */
    float s = vI.z, cs = cos(vTurn), sn = sin(vTurn); vec2 q = abs(mat2(cs, sn, -sn, cs) * vP) / s; float d = (pow(pow(q.x + 1e-4, 0.5) + pow(q.y + 1e-4, 0.5), 2.0) - 1.0) * s * 0.45, r = length(vP) / s;
    a = clamp(uRim * 0.6 - d, 0.0, px) / px; c = mix(vDark, vShine, clamp(-d / px + 0.5, 0.0, 1.0)); c = mix(c, vec3(1.0), clamp((-d - s * 0.1) / px + 0.5, 0.0, 1.0)); soft = exp(-r * r * 5.0) * 0.6 * vI.w * (1.0 - smoothstep(0.7, 1.0, r)); }
  else { float d = goo(vP); if (d > vI.z) discard; float big = vI.z;
    a = clamp((uRim - d) / px + 0.5, 0.0, 1.0); c = mix(vDark, vBody, clamp(-d / px + 0.5, 0.0, 1.0));
    if (d < -8.5) { /* wet: a soft lighter lobe where the goo is fat, on the side of the light, and a deeper belly on the other side */
      float lit = goo(vP + vec2(-7.0, 10.5)), low = goo(vP + vec2(4.4, -7.2)); c = mix(c, mix(vBody, vDark, 0.42), clamp(low / px + 0.5, 0.0, 1.0) * clamp((-d - 4.0) / px, 0.0, 1.0)); c = mix(c, vShine, clamp((lit + 1.0) / px + 0.5, 0.0, 1.0) * clamp((-d - 8.9) / px, 0.0, 1.0)); }
    float k = clamp(1.0 - max(d - uRim * 0.5, 0.0) / big, 0.0, 1.0); soft = k * k * k * vI.w; }
  gl_FragColor = vec4(c * a + vGlow * soft * (1.0 - a), a + soft * 0.8 * (1.0 - a)); }`;

function make(VX) {
  const data = new Float32Array(DOTS * ROWS * 4), tex = new THREE.DataTexture(data, DOTS, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const geo = new THREE.InstancedBufferGeometry(); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.instanceCount = 0;
  const MAX = ROWS + 32, buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * PER), PER).setUsage(THREE.DynamicDrawUsage), A = buf.array; ['iAt', 'iBox', 'iInfo', 'iTint'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const rim = { value: 2.2 }, mat = new THREE.ShaderMaterial({ name: 'hex goo', vertexShader: VERT, fragmentShader: FRAG, uniforms: { uDots: { value: tex }, uRim: rim }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geo, mat), scene = new THREE.Scene(), layer = { scene, on: false, glow: 0, from: 1 }; mesh.frustumCulled = false; scene.add(mesh); VX.layer(layer);
  let n = 0, row = 0, dots = 0, x0, y0, x1, y1, ax, ay, az, tint, cold = 4; // the first pictures draw one piece nobody sees, or the first shot of a fight would stop the game for a moment
  const write = (x, y, z, turn, cx, cy, w, h, a, b, c, d, pal) => { const i = n++ * PER; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = turn; A[i + 4] = cx; A[i + 5] = cy; A[i + 6] = w; A[i + 7] = h; A[i + 8] = a; A[i + 9] = b; A[i + 10] = c; A[i + 11] = d; A[i + 12] = pal[0]; A[i + 13] = pal[1]; A[i + 14] = pal[2]; A[i + 15] = pal[3]; };
  const G = {
    pal: (...c) => c.map(h => parseInt(h.slice(1), 16)),
    open(x, y, z, pal) { ax = x; ay = y; az = z; tint = pal; dots = 0; x0 = y0 = 1e9; x1 = y1 = -1e9; },
    dot(u, v, r, start) { if (dots >= DOTS || row >= ROWS || !(r > 0)) return; const i = (row * DOTS + dots++) * 4; data[i] = u; data[i + 1] = v; data[i + 2] = r; data[i + 3] = start || dots === 1 ? Math.max(1, r * .55) : 0; if (u - r < x0) x0 = u - r; if (u + r > x1) x1 = u + r; if (v - r < y0) y0 = v - r; if (v + r > y1) y1 = v + r; },
    close(halo, light) { if (!dots || row >= ROWS || n >= MAX) return; const e = halo + 6; write(ax, ay, az, 0, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + e * 2, y1 - y0 + e * 2, row++, dots, Math.max(3, halo), light, tint); },
    twinkle(x, y, z, size, turn, pal) { if (n < MAX && size > .5) write(x, y, z, turn, 0, 0, size * 2.2, size * 2.2, 0, 0, size, 1, pal); },
    rim(v) { rim.value = v; },
    frame() { if (cold && cold--) { G.open(0, 0, -900, [0, 0, 0, 0]); G.dot(0, 0, .1, true); G.close(1, 0); }
      geo.instanceCount = n; layer.on = n > 0; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * PER); buf.needsUpdate = true; if (row) tex.needsUpdate = true; } n = row = 0; } };
  return G; }
window.Hex = { make }; // for the files that are not modules
