/* Drawn shapes for the effects of any champion: strips along their own middle line, with a left and a right edge set point by point. Tears, notches and long tips are real corners, so edges stay crisp at any size.
   All strips of one drawing are one mesh, painted in the order they were made. A champion's file says which strips there are and how each kind is painted. vfx.js draws the mesh in the same pass, with the same glow, as every other piece (VX.drawing). First used by public/fx/servo-ray.js */
import * as THREE from 'three';
import { GLSL } from './glsl.js';

/* seeded numbers from 0 to 1: the same seed is always the same drawing */
const dice = seed => { let s = (Math.imul(seed * 1000 | 0, 2654435761) ^ 0x5bd1e995) >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; r(); r(); return r; };
/* a middle line: from x, y at an angle (degrees), bending by so many on its way. side: 1 or -1, which side of the drawing */
const path = (x, y, deg, len, bend, side) => t => { const a = (deg + bend * t * .5) * Math.PI / 180; return [x + Math.cos(a) * len * t, side * (y + Math.sin(a) * len * t)]; };

/* collects strips. st: [x, y, left, right] along the middle line, left and right are how far the edges are from it. kind: a number the paint knows, tone: 0 to 1 for the paint, seed: any number for the paint */
function sheet() { const pos = [], edge = [], info = [], idx = [];
  return { strip(kind, st, tone = .5, seed = 0) { const n0 = pos.length / 3; let run = 0, all = 0; for (let i = 1; i < st.length; i++) all += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]);
    st.forEach((p, i) => { const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1]);
      for (const s of [1, -1]) { const w = s > 0 ? p[2] : p[3]; pos.push(p[0] + nx * w * s, p[1] + ny * w * s, 0); edge.push(w * s, p[2], p[3]); info.push(run / all, kind, tone, seed); } });
    for (let i = 0; i < st.length - 1; i++) { const a = n0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } },
  done() { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(pos, 3)); g.setAttribute('aEdge', new F(edge, 3)); g.setAttribute('aInfo', new F(info, 4)); g.setIndex(idx); return g; } }; }

/* uFlat squeezes the drawing across: see VX.drawing.
   For the paint: vP the place in the drawing, vE how far from the middle line and how far each edge is from it, vI how far along the strip (0 to 1), its kind and its tone, vSeed its seed (flat: rounded a little differently in every pixel, numbers made from it would be speckles) */
const VERT = `attribute vec3 aEdge; attribute vec4 aInfo; uniform float uFlat; varying vec3 vE; varying vec3 vI; varying vec2 vP; flat varying float vSeed;
void main() { vE = aEdge * uFlat; vI = aInfo.xyz; vSeed = aInfo.w; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y * uFlat, 0.0, 1.0); }`;
const HEAD = `precision highp float; precision highp int; uniform float uFlat; varying vec3 vE; varying vec3 vI; varying vec2 vP; flat varying float vSeed;
${GLSL.NOISE}${GLSL.SHAPES}
/* how much of a pixel a strip covers */
float drawnEdge(vec3 e) { float px = max(1e-4, fwidth(e.x)); return clamp(min(e.y - e.x, e.x + e.z) / px + 0.5, 0.0, 1.0) * min(1.0, (e.y + e.z) / px); }
`;
/* paint: a fragment shader's uniforms and main(), without the head. inks: its colours, nums: its numbers, pics: black and white pictures of strokes, by address */
const pic = src => { const t = new THREE.TextureLoader().load(src); t.anisotropy = 4; return t; };
const material = ({ paint, inks, nums, pics = {} }, base) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + paint, side: THREE.DoubleSide, ...base, uniforms: { uFlat: { value: 1 }, ...Object.fromEntries(Object.entries(nums).map(([k, v]) => [k, { value: v }])), ...Object.fromEntries(Object.entries(pics).map(([k, src]) => [k, { value: pic(src) }])), ...Object.fromEntries(Object.entries(inks).map(([k, c]) => [k, { value: new THREE.Color(c) }])) } });
export default { dice, path, sheet, material };
