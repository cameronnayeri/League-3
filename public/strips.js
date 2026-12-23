/* Drawn shapes for the effects of any champion: strips along their own middle line, with a left and a right edge set point by point. Tears, notches and long tips are real corners, so edges stay crisp at any size.
   All strips of one drawing are one mesh, painted in the order they were made. A champion's file says which strips there are and how each kind is painted. vfx.js draws the mesh in the same pass, with the same glow, as every other piece (VX.drawing). First used by public/fx/servo-ray.js */
import * as THREE from 'three';
import { GLSL } from './glsl.js';

/* seeded numbers from 0 to 1: the same seed is always the same drawing */
const dice = seed => {
  let s = (Math.imul((seed * 1000) | 0, 2654435761) ^ 0x5bd1e995) >>> 0;
  const r = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
  r();
  r();
  return r;
};

/* hash() of glsl.js, the same numbers to the last digit. For work() of an art: whatever is the same in every pixel is worked out here once a picture, not in the shader, where every one of these costs loading time */
const F1 = new Float32Array(1);
const U1 = new Uint32Array(F1.buffer);
const mixBits = n => {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return n ^ (n >>> 16);
};
const hash = (x, y, seed) => {
  F1[0] = seed;
  return (mixBits(Math.imul(x, 0x9e3779b9) ^ mixBits(y + U1[0])) >>> 8) / 16777216;
};
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* room for so many vec4 in a shader, filled by work() */
const list = n => Array.from({ length: n }, () => new THREE.Vector4());

/* a middle line: from x, y at an angle (degrees), bending by so many on its way. side: 1 or -1, which side of the drawing */
const path = (x, y, deg, len, bend, side) => t => {
  const a = ((deg + bend * t * .5) * Math.PI) / 180;
  return [x + Math.cos(a) * len * t, side * (y + Math.sin(a) * len * t)];
};

/* collects strips. st: [x, y, left, right] along the middle line, left and right are how far the edges are from it.
   kind: a number the paint knows, tone: 0 to 1 for the paint, seed: any number for the paint */
function sheet() {
  const pos = [];
  const edge = [];
  const info = [];
  const idx = [];
  return {
    strip(kind, st, tone = .5, seed = 0) {
      const n0 = pos.length / 3;
      let run = 0,
        all = 0;
      for (let i = 1; i < st.length; i++) {
        all += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]);
      }

      st.forEach((p, i) => {
        const a = st[Math.max(0, i - 1)];
        const b = st[Math.min(st.length - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l;
        const ny = (b[0] - a[0]) / l;
        if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1]);

        for (const s of [1, -1]) {
          const w = s > 0 ? p[2] : p[3];
          pos.push(p[0] + nx * w * s, p[1] + ny * w * s, 0);
          edge.push(w * s, p[2], p[3]);
          info.push(run / all, kind, tone, seed);
        }
      });

      for (let i = 0; i < st.length - 1; i++) {
        const a = n0 + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    },
    done() {
      const g = new THREE.BufferGeometry();
      const F = THREE.Float32BufferAttribute;
      g.setAttribute('position', new F(pos, 3));
      g.setAttribute('aEdge', new F(edge, 3));
      g.setAttribute('aInfo', new F(info, 4));
      g.setIndex(idx);
      return g;
    }
  };
}

/* uFlat squeezes the drawing across: see VX.drawing.
   For the paint: vP the place in the drawing, vE how far from the middle line and how far each edge is from it, vI how far along the strip (0 to 1), its kind and its tone, vSeed its seed (flat: rounded a little differently in every pixel, numbers made from it would be speckles) */
const VERT = `attribute vec3 aEdge; attribute vec4 aInfo; uniform float uFlat; varying vec3 vE; varying vec3 vI; varying vec2 vP; flat varying float vSeed;
void main() { vE = aEdge * uFlat; vI = aInfo.xyz; vSeed = aInfo.w; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y * uFlat, 0.0, 1.0); }`;
const HEAD = `precision highp float; precision highp int; uniform float uFlat; varying vec3 vE; varying vec3 vI; varying vec2 vP; flat varying float vSeed;
${GLSL.NOISE}${GLSL.SHAPES}
/* how much of a pixel a strip covers */
float drawnEdge(vec3 e) { float px = max(1e-4, fwidth(e.x)); return clamp(min(e.y - e.x, e.x + e.z) / px + 0.5, 0.0, 1.0) * min(1.0, (e.y + e.z) / px); }
`;
/* ---------- who hides what. The effects are painted over the finished picture, without its depth, so that a beam stays readable on everyone it goes through. One thing has to hide them all the same: the metal of the one who makes them.
   gfx.js has already drawn a numbered picture for the ink line. Its blue says whose metal a pixel is, its depth how far away. So: his own metal, nearer than the effect, hides it, and the ink line round that metal belongs to it. Anybody else's body, houses and the street hide nothing.
   The front of the emitter (uFace: its plane, seen from the camera) hides nothing either as long as it is turned to the camera: light that sits on the lenses lies on them, whatever way its flat picture leans.
   solid(): x how much is hidden, y how much soft light still falls there: most beside the emitter, less the further back along the metal, never a spot where the hidden mouth is.
   uOwn: his number / 255, how wide the ink is in pixels, how far the front is turned to the camera (0 or 1, soft between). uBox: the pixels he can be in, nothing is looked up outside. uVeil: how much soft light, over what distance it fades, and how far behind the front a piece may be and still count as sitting on it. uEye: near, far, half the width and height of what the camera sees at distance 1 */
const SOLID = `uniform float uOne; uniform sampler2D uIds; uniform highp sampler2D uDeep; uniform highp vec4 uEye, uFace, uBox; uniform highp vec2 uIdsPx, uIdsAll; uniform vec3 uOwn; uniform vec3 uVeil;
highp vec3 solidAt(highp vec2 p, highp float z) { return vec3((p / uIdsAll * 2.0 - 1.0) * uEye.zw * z, -z); }
/* his metal at this pixel: how much it hides (-1: not his), and how far in front of the emitter's plane it is */
vec2 solidHit(highp vec2 p, highp float z, float on) { ivec2 q = ivec2(floor(p)); if (abs(texelFetch(uIds, q, 0).b - uOwn.x) > 0.002) return vec2(-1.0, 0.0);
  highp float m = uEye.x * uEye.y / (uEye.y - texelFetch(uDeep, q, 0).r * (uEye.y - uEye.x)), s = dot(uFace.xyz, solidAt(p, m)) + uFace.w; return vec2(smoothstep(0.0, 3.0, z - m) * (1.0 - on * smoothstep(-9.0, -6.5, s)), s); }
vec2 solid() { highp vec2 p = gl_FragCoord.xy * uIdsPx; if (p.x < uBox.x || p.y < uBox.y || p.x >= uBox.z || p.y >= uBox.w) return vec2(0.0, 1.0);
  highp float z = 1.0 / gl_FragCoord.w; float on = uOwn.z * step(-uVeil.z, dot(uFace.xyz, solidAt(p, z)) + uFace.w); vec2 c = vec2(0.0), h = c, off = c; float many = 25.0 * uOne; bool his = false;
  /* one loop and one solidHit() for all of it, the pixel itself first: written out three times it was a third of the loading of every drawing */
  for (int n = 0; float(n) < many; n++) { int i = n - 1; vec2 q = solidHit(p + off, z, on);
    if (n == 0) { c = q; his = c.x >= 0.0; if (his) { h = vec2(c.x * 0.5, c.y); many = 5.0; } }
    else if (his) h.x += 0.125 * (q.x < 0.0 ? c.x : q.x); // on him: only the steps between two of his own edges are worn off
    else { q.x *= i < 16 ? 1.0 : 0.5; if (q.x > h.x) h = q; } // beside him: his ink line, its last bit worn soft like the line itself
    float a = float(n) * 0.7854 + float(n / 8) * 0.3927, w = n < 8 ? 0.5 : n < 16 ? 1.0 : 1.0 + 0.75 / uOwn.y; off = his ? vec2(n < 2 ? 1.0 : -1.0, n % 2 == 0 ? 1.0 : -1.0) : vec2(cos(a), sin(a)) * uOwn.y * w; } // where to look next
  return vec2(h.x, uVeil.x * exp(min(0.0, h.y) / uVeil.y)); }
`;
/* the same for every effect, filled in by vfx.js once a picture. uOne is always 1: a loop to 6.0 * uOne is not written out six times while the shader is built, so it loads much faster */
const EYE = {
  uOne: { value: 1 },
  uIds: { value: null },
  uDeep: { value: null },
  uEye: { value: new THREE.Vector4(1, 2, 1, 1) },
  uIdsPx: { value: new THREE.Vector2(1, 1) },
  uIdsAll: { value: new THREE.Vector2(1, 1) }
};
/* nobody's: nothing hides it */
const FREE = {
  own: new THREE.Vector3(-1, 1, 0),
  box: new THREE.Vector4(1, 1, 0, 0),
  face: new THREE.Vector4(0, 0, 1, 0),
  veil: new THREE.Vector3(0, 1, 0)
};

const owned = () => ({
  ...EYE,
  uOwn: { value: FREE.own },
  uBox: { value: FREE.box },
  uFace: { value: FREE.face },
  uVeil: { value: FREE.veil }
});

/* what is hidden goes, all of it. What stays on his metal is only its light: it covers nothing, and however bright the
   hidden thing is, no more than a little, so a white point behind him never shows as a spot or a ring */
const hidden = paint =>
  '#define main drawn\n' +
  paint +
  '\n#undef main\nvoid main() { drawn(); vec2 q = solid(); if (q.x > 0.0) { vec4 g = gl_FragColor; float top = max(g.r, max(g.g, g.b)); gl_FragColor = mix(g, vec4(g.rgb * min(1.0, 0.14 / max(1e-4, top)) * q.y, 0.0), q.x); } }';

/* paint: a fragment shader's uniforms and main(), without the head. inks: its colours, nums: its numbers, pics: black
   and white pictures of strokes, by address. lists: how many vec4 in each list of numbers, every mesh has its own.
   work(U, Strips): fills lists and other numbers from nums, called by VX.drawing once a picture */
const pic = src => {
  const t = new THREE.TextureLoader().load((window.at || String)(src));
  t.anisotropy = 4;
  return t;
};

const material = ({ name = 'drawing', paint, inks, nums, lists = {}, pics = {} }, base) =>
  new THREE.ShaderMaterial({
    name,
    vertexShader: VERT,
    fragmentShader: HEAD + SOLID + hidden(paint),
    side: THREE.DoubleSide,
    ...base,
    uniforms: {
      ...owned(),
      uFlat: { value: 1 },
      ...Object.fromEntries(Object.entries(nums).map(([k, v]) => [k, { value: v }])),
      ...Object.fromEntries(Object.entries(lists).map(([k, n]) => [k, { value: list(n) }])),
      ...Object.fromEntries(Object.entries(pics).map(([k, src]) => [k, { value: pic(src) }])),
      ...Object.fromEntries(Object.entries(inks).map(([k, c]) => [k, { value: new THREE.Color(c) }]))
    }
  });

export default { hash, smooth, dice, path, sheet, material, SOLID, EYE, FREE, owned };
