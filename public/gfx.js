/* 3D drawing on three.js. Two kinds of model:
   recipes (models.js): shapes on bones, built here into one skinned mesh, posed by keyframe clips (anims.js);
   assets (public/assets/*.glb): finished models from the Blender pipeline, with their own skeleton and clips.
   The world is z up, a model faces +y and its right hand is +x, one unit is one game unit.
   Colours are flat by default (the look comes from colours and painted textures), nothing is lit while it runs.
   The ink line is drawn last, around each character as the player sees it. No game rules here. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { Fro } from './fro.js'; // springy hair
import { Dangle } from './dangle.js'; // a loose snorkel
import { Tails, CAPE, CLOSE, FIT } from './tails.js'; // the long skirt of a coat, and a short cape over the shoulders
import { grip, letGo } from './grip.js'; // an arm that reaches for a spot
import { held, loosen, addTo } from './held.js'; // what a champion holds, placed with the tool at /hold
import { haunt, light as spirit, LOOK as SPIRIT } from './spirit.js'; // things in a hand that are made of light
import { Hair, BRAID, BARE, CORD, WHEAT } from './hair.js'; // a ponytail and loose locks, or the ends of a rope
import { Lid } from './lid.js'; // a suitcase that opens in the hand
import Looks from './looks.js'; // a look for the whole picture, off unless picked
import * as Metal from './metal.js'; // metal, paint, rubber and glass for recipes that ask for it
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const RAD = Math.PI / 180;
const hex = h => {
  const n = parseInt(String(h).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const TEAM = [['#3f6fe0', '#284a9e'], ['#d9483c', '#932e26']]; // blue side, red side: "team" and "team2" in a recipe

const { Pieces } = window; // pieces.js: the arrays behind mesh() and smog()
const { rng } = Pieces;

const wob = (p, a) => {
  if (!a) return p;
  const h = k => {
    const s =
      Math.sin(
        Math.round(p[0] * 10) * 12.9898 + Math.round(p[1] * 10) * 78.233 + Math.round(p[2] * 10) * 37.719 + k * 19.19
      ) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  return [p[0] + h(1) * a, p[1] + h(2) * a, p[2] + h(3) * a];
};

const lin = c => {
  const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  return [k.r, k.g, k.b];
};

/* ---------- plain triangles for ground and such. Each vertex: place 3, picture spot 2, colour 3, part 1 ---------- */
const NOTEX = [-999, -999];
const STRIDE = 9;

function Geo() {
  const v = [];
  return {
    v,
    tri(a, b, c, ta, tb, tc, col, id) {
      for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) {
        v.push(p[0], p[1], p[2], t[0], t[1], col[0], col[1], col[2], id);
      }
    },
    quad(a, b, c, d, col, id, uv) {
      const [t0, t1, t2, t3] = uv || [NOTEX, NOTEX, NOTEX, NOTEX];
      this.tri(a, b, c, t0, t1, t2, col, id);
      this.tri(a, c, d, t0, t2, t3, col, id);
    }
  };
}

/* ---------- recipe shapes, in their own space. Each calls out(corners, side) for every face ---------- */
const SHAPES = {
  box(p, out) {
    const [w, d, h] = p.size || [20, 20, 20];
    const tp = Array.isArray(p.taper) ? p.taper : [p.taper ?? 1, p.taper ?? 1];
    const W = w / 2;
    const D = d / 2;
    const H = h / 2;
    const X = W * tp[0];
    const Y = D * tp[1];
    const sh = p.shift || [0, 0];
    const b = [[-W, -D, -H], [W, -D, -H], [W, D, -H], [-W, D, -H]];
    const t = [
      [-X + sh[0], -Y + sh[1], H],
      [X + sh[0], -Y + sh[1], H],
      [X + sh[0], Y + sh[1], H],
      [-X + sh[0], Y + sh[1], H]
    ];

    out([t[2], t[3], b[3], b[2]], 'front');
    out([t[0], t[1], b[1], b[0]], 'back');
    out([t[1], t[2], b[2], b[1]], 'right');
    out([t[3], t[0], b[0], b[3]], 'left');
    out([t[3], t[2], t[1], t[0]], 'top');
    out([b[0], b[1], b[2], b[3]], 'bottom');
  },
  cyl(p, out) {
    const r = p.r ?? 10;
    const r2 = p.r2 ?? r;
    const h = p.h ?? 20;
    SHAPES.loft(
      {
        n: p.n || 8,
        turn: p.turn,
        loft: [
          [-h / 2, r, r],
          [h / 2, r2, r2]
        ]
      },
      out
    );
  },
  ball(p, out) {
    const n = Math.max(3, p.n || 8);
    const m = Math.max(2, p.rings || 5);
    const r = Array.isArray(p.r) ? p.r : [p.r ?? 10, p.r ?? 10, p.r ?? 10];
    const at = (i, j) => {
      const a = (i / n) * Math.PI * 2;
      const b = (j / m) * Math.PI;
      return [Math.cos(a) * Math.sin(b) * r[0], Math.sin(a) * Math.sin(b) * r[1], Math.cos(b) * r[2]];
    };

    for (let j = 0; j < m; j++) {
      for (let i = 0; i < n; i++) {
        const a = at(i, j);
        const b = at(i + 1, j);
        const c = at(i + 1, j + 1);
        const d = at(i, j + 1);
        if (j === 0) {
          out([a, d, c], 'side');
        } else if (j === m - 1) {
          out([a, d, b], 'side');
        } else {
          out([a, d, c, b], 'side');
        }
      }
    }
  },
  /* prism: a flat outline (poly, [x, y] points going round, convex) pushed along z through rings [z, scale x, scale y,
     move x, move y]. Chamfered plates and housings */
  prism(p, out) {
    const P = p.poly || [[-10, -10], [10, -10], [10, 10], [-10, 10]];
    const R = p.rings || [[-10, 1, 1], [10, 1, 1]];
    const n = P.length;
    const rs = R.map(r =>
      P.map(([x, y]) => [x * (r[1] ?? 1) + (r[3] || 0), y * (r[2] ?? r[1] ?? 1) + (r[4] || 0), r[0]])
    );

    for (let k = 0; k + 1 < rs.length; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        out([rs[k][i], rs[k][j], rs[k + 1][j], rs[k + 1][i]], 'side');
      }
    }

    if (p.cap !== false) {
      const lo = rs[0];
      const hi = rs[rs.length - 1];
      for (let i = 1; i < n - 1; i++) {
        out([lo[0], lo[i + 1], lo[i]], 'bottom');
        out([hi[0], hi[i], hi[i + 1]], 'top');
      }
    }
  },
  loft(p, out) {
    const n = Math.max(3, p.n || 10);
    const R = p.loft && p.loft.length > 1 ? p.loft : [[-10, 10, 10], [10, 10, 10]];
    const a0 = (p.turn || 0) * RAD;

    const ring = r =>
      Array.from({ length: n }, (_, i) => {
        const a = a0 + (i / n) * Math.PI * 2;
        return [Math.cos(a) * (r[1] ?? 0) + (r[4] || 0), Math.sin(a) * (r[2] ?? r[1] ?? 0) + (r[3] || 0), r[0]];
      });
    const rs = R.map(ring);

    for (let k = 0; k + 1 < rs.length; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = rs[k][i];
        const b = rs[k][j];
        const c = rs[k + 1][j];
        const d = rs[k + 1][i];
        const tiny = r => (r[1] ?? 0) < .01;

        if (tiny(R[k + 1])) {
          out([a, b, d], 'side');
        } else if (tiny(R[k])) {
          out([a, c, d], 'side');
        } else {
          out([a, b, c, d], 'side');
        }
      }
    }

    if (p.cap !== false) {
      const lo = rs[0];
      const hi = rs[rs.length - 1];
      if ((R[0][1] ?? 0) > .01) for (let i = 1; i < n - 1; i++) out([lo[0], lo[i + 1], lo[i]], 'bottom');
      if ((R[R.length - 1][1] ?? 0) > .01) {
        for (let i = 1; i < n - 1; i++) out([hi[0], hi[i], hi[i + 1]], 'top');
      }
    }
  }
};
const SIDE = { front: [0, 1, 0], back: [0, -1, 0], right: [1, 0, 0], left: [-1, 0, 0], top: [0, 0, 1] };
const ACROSS = { front: [-1, 0, 0], back: [1, 0, 0], right: [0, 1, 0], left: [0, -1, 0], top: [1, 0, 0] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const swapSide = b => (/R$/.test(b) ? b.slice(0, -1) + 'L' : /L$/.test(b) ? b.slice(0, -1) + 'R' : b);

function partsOf(rec) {
  const out = [];
  (rec.parts || []).forEach((p, id) => {
    if (p.hide) return;
    out.push({ ...p, id });
    if (p.mirror) {
      const at = p.at || [0, 0, 0];
      const r = p.rot || [0, 0, 0];
      out.push({
        ...p,
        id,
        at: [-at[0], at[1], at[2]],
        rot: [r[0], -r[1], -r[2]],
        bone: swapSide(p.bone || 'root'),
        flip: true,
        shift: p.shift ? [-p.shift[0], p.shift[1]] : undefined,
        loft: p.loft ? p.loft.map(q => [q[0], q[1], q[2], q[3] || 0, -(q[4] || 0)]) : undefined
      });
    }
  });
  return out;
}

function paint(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const k = c.getContext('2d');
  const d = k.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = fn(x, y);
      const i = (y * w + x) * 4;
      if (!v) continue;
      const [r, g, b] = hex(v);
      d.data[i] = r * 255;
      d.data[i + 1] = g * 255;
      d.data[i + 2] = b * 255;
      d.data[i + 3] = 255;
    }
  }
  k.putImageData(d, 0, 0);
  return c;
}

/* ---------- keyframe clips: keys are [time, turn x, turn y, turn z, move x, move y, move z], turns in degrees ---------- */
// one key of a clip: [time, turn x, y, z, move x, y, z], numbers at the end may be left out
const val = k => [k[1] || 0, k[2] || 0, k[3] || 0, k[4] || 0, k[5] || 0, k[6] || 0];

function sample(clip, t) {
  const out = {};
  if (!clip) return out;
  const L = Math.max(.01, clip.len || 1);
  const loop = clip.loop !== false;
  const ease = clip.ease || 'curve';
  t = loop ? ((t % L) + L) % L : Math.max(0, Math.min(L, t));

  for (const b in clip.keys || {}) {
    const K = clip.keys[b];
    const n = K ? K.length : 0;
    if (!n) continue;
    if (n === 1) {
      out[b] = val(K[0]);
      continue;
    }

    let i0, i1, ta, tc;
    let i = 0;
    while (i < n && K[i][0] <= t) i++;
    if (i === n) i = -1;
    if (i === 0 || i < 0) {
      if (!loop) {
        out[b] = val(K[i === 0 ? 0 : n - 1]);
        continue;
      }
      i0 = n - 1;
      i1 = 0;
      ta = K[i0][0] - (i === 0 ? L : 0);
      tc = K[i1][0] + (i === 0 ? 0 : L);
    } else {
      i0 = i - 1;
      i1 = i;
      ta = K[i0][0];
      tc = K[i1][0];
    }
    const f = tc > ta ? (t - ta) / (tc - ta) : 0;
    /* the four keys around t, read in place: this runs for every bone of every minion in every picture */
    const a = K[i0];
    const c = K[i1];
    const v6 = (out[b] = [0, 0, 0, 0, 0, 0]);
    if (ease === 'linear') {
      for (let j = 0; j < 6; j++) {
        const v = a[j + 1] || 0;
        v6[j] = v + ((c[j + 1] || 0) - v) * f;
      }
    } else if (ease === 'smooth') {
      const s = f * f * (3 - 2 * f);
      for (let j = 0; j < 6; j++) {
        const v = a[j + 1] || 0;
        v6[j] = v + ((c[j + 1] || 0) - v) * s;
      }
    } else {
      const before = K[loop ? (i0 - 1 + n) % n : Math.max(0, i0 - 1)];
      const after = K[loop ? (i1 + 1) % n : Math.min(n - 1, i1 + 1)];
      const f2 = f * f;
      const f3 = f2 * f;
      for (let j = 0; j < 6; j++) {
        const p0 = before[j + 1] || 0;
        const p1 = a[j + 1] || 0;
        const p2 = c[j + 1] || 0;
        const p3 = after[j + 1] || 0;
        v6[j] =
          .5 *
          (2 * p1 +
            (-p0 + p2) * f +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 +
            (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
      }
    }
  }
  return out;
}

const clipOf = (rec, move, lib) => {
  const name = (rec.clips || {})[move] || move;
  return (rec.anims || {})[name] || ((lib || {})[rec.rig || 'biped'] || {})[name] || null;
};

/* illustrated shading for a finished model with a picture (a .glb): every part (helmet, jacket, boots) has its own colours in shadow and in light, its own highlight and its own light along the edge.
   The numbers come with the model (paint in tools/blender/tune/<name>.json, put there by prep, parts.py says what each part is), so nothing about one character is in here.
   parts: [{ dark, light: what the picture's colour is multiplied by, gloss: [how strong, where it starts (0 to 1, higher is smaller), how soft], rim }]. facet: 1 every triangle one tone, 0 smooth. steps: 1 three clear tones, 0 none. ao: how dark corners get, aoTint: their colour.
   look: sliders over all of it, for the Workshop, 1 is as made */
const PARTS = 12;

function suited(m, u) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, u);
    sh.vertexShader =
      `attribute float _part, _ao; uniform vec3 pDark[${PARTS}], pLight[${PARTS}]; uniform vec4 pGloss[${PARTS}]; varying vec3 vPN, vPV, vPD, vPL; varying vec4 vPG; varying float vPA;\n` +
      sh.vertexShader
        .replace(
          '#include <defaultnormal_vertex>',
          '#include <defaultnormal_vertex>\nvPN = normalize(transformedNormal);'
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nint pI = int(_part + .5); vPV = mvPosition.xyz; vPD = pDark[pI]; vPL = pLight[pI]; vPG = pGloss[pI]; vPA = _ao;'
        );
    sh.fragmentShader =
      'uniform vec4 pLook; uniform vec3 pMix, pTint; varying vec3 vPN, vPV, vPD, vPL; varying vec4 vPG; varying float vPA;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { vec3 e = -normalize(vPV), f = normalize(cross(dFdx(vPV), dFdy(vPV))), n = normalize(vPN), L = normalize(vec3(-.5, .6, .62)), c = diffuseColor.rgb; if (dot(f, e) < 0.) f = -f; if (dot(n, f) < 0.) n = -n; n = normalize(mix(n, f, clamp(pMix.x * pLook.x, 0., 1.)));
      float open = mix(1., smoothstep(.0, .95, vPA), clamp(pMix.z * pLook.y, 0., 1.)), t = smoothstep(-.35, .9, dot(n, L)) * mix(.72, 1., open), q = t * 3.; t = mix(t, (floor(q) + smoothstep(.3, .7, fract(q))) / 3., pMix.y);
      vec3 col = c * mix(vPD, vPL, t) * mix(pTint, vec3(1.), open);
      float s = smoothstep(vPG.y, min(1., vPG.y + vPG.z), dot(n, normalize(L + e))) * vPG.x * pLook.z * open; col = mix(col, mix(c, vec3(1., .97, .9), .62) * 1.12, clamp(s, 0., 1.));
      col += mix(c, vec3(.62, .72, 1.), .5) * pow(1. - max(0., dot(n, e)), 2.5) * smoothstep(-.1, .7, n.y) * vPG.w * pLook.w * open;
      diffuseColor.rgb = col; }`
      );
  };

  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + 'suit';
  return m;
}

const suitOf = p => {
  const v3 = a => new THREE.Vector3(...a);
  const all = f => Array.from({ length: PARTS }, (_, i) => f(p.parts[Math.min(i, p.parts.length - 1)]));
  return {
    pDark: { value: all(q => v3(q.dark)) },
    pLight: { value: all(q => v3(q.light)) },
    pGloss: { value: all(q => new THREE.Vector4(...(q.gloss || [0, .9, .1]), q.rim || 0)) },
    pMix: { value: new THREE.Vector3(p.facet ?? 1, p.steps ?? 0, p.ao ?? 1) },
    pTint: { value: v3(p.aoTint || [.4, .4, .5]) },
    pLook: { value: new THREE.Vector4(1, 1, 1, 1) }
  };
};

/* how big the picture is, for the see through buildings */
const PF = window.Perf || { in() {}, out() {}, span: (n, f) => f(), mark() {}, note() {} }; // where the time goes, perf.js
const RU = { rScreen: { value: new THREE.Vector2(1, 1) } };
const DONE = new WeakSet();
/* the mood: one colour laid over the whole world, fog with distance, and how strong lamps are. Each material has a weight, rMood: the world 1, characters less so
   they stay readable, lights 0, and -1 for passes that must not change. rCut: buildings between the player and the camera turn see through */
const MU = {
  mOn: { value: 0 },
  mMul: { value: new THREE.Vector3(1, 1, 1) },
  mSat: { value: 1 },
  mFog: { value: new THREE.Vector3() },
  mFogA: { value: 0 },
  mDist: { value: 2000 },
  mLamp: { value: 1 },
  mPool: { value: 1 },
  mPoolC: { value: new THREE.Vector4(0, 0, 0, 0) }, // another color for the lamp light on the street, the last number is how much of it
  mCut: { value: new THREE.Vector4(0, 0, 0, 0) },
  hHow: { value: 0 }, // houses in front of you, see houses.js: which way they get out of it
  hMe: { value: 0 }, // where you stand from back to front: only what is nearer to the camera gets the soft hole
  hData: { value: null } // and for each house how tall it is now and how far it has faded
};
/* lights from effects. All that every material carries is how many there are and one tiny picture that holds them: for each light its place and reach, then its colour (already times its power).
   No lights: the shaders skip all of it and nothing is sent. LIGHTS is how many shine at once */
const LIGHTS = 8;
const LDATA = new Float32Array(LIGHTS * 8);
const LU = {
  lMany: { value: 0 },
  lData: { value: new THREE.DataTexture(LDATA, 2, LIGHTS, THREE.RGBAFormat, THREE.FloatType) }
};
/* how lights fall on a spot. The flat look stays: each face has one brightness, from the way it points, with the edge
   of the light worn soft. Characters (their mood weight is under 1) take less, and never so much that their own colours
   wash out */
const LIGHT_GLSL = `#ifndef LIT_DARK\n#define LIT_DARK .03 // what even black things give back, so a dark street still shows the light. A surface that is really black, like liquid, sets 0\n#endif\nuniform int lMany;\nuniform sampler2D lData;
vec3 lightAt(vec3 at, vec3 n) { vec3 sum = vec3(0.); for (int i = 0; i < lMany; i++) { vec4 q = texelFetch(lData, ivec2(0, i), 0); vec3 to = q.xyz - at; float d2 = dot(to, to), k = d2 / (q.w * q.w); if (k >= 1.) continue; k = (1. - k) * (1. - k); sum += texelFetch(lData, ivec2(1, i), 0).rgb * k * (.3 + .7 * max(0., dot(n, to) / sqrt(d2 + 1.))); } return sum; }
/* the lights mirrored in something wet: a glint where the ray that bounces off meets one. sharp: 20 a wide sheen, 200 a small bright spot */
vec3 lightShine(vec3 at, vec3 n, float sharp) { vec3 r = reflect(normalize(at - cameraPosition), n), sum = vec3(0.); for (int i = 0; i < lMany; i++) { vec4 q = texelFetch(lData, ivec2(0, i), 0); vec3 to = q.xyz - at; float d2 = dot(to, to), k = max(0., 1. - d2 / (q.w * q.w)); sum += texelFetch(lData, ivec2(1, i), 0).rgb * k * pow(max(0., dot(r, to) / sqrt(d2 + 1.)), sharp); } return sum; }\n`;

const MOOD_HEAD =
  'varying float vDeep;\nvarying vec3 vWorld;\nuniform vec2 rScreen;\nuniform vec3 rHitC;\nuniform float rMood, rCut, rAdd, rHit, mOn, mSat, mFogA, mDist, mLamp, mPool;\nuniform vec3 mMul, mFog;\nuniform vec4 mCut, mPoolC, rShine, rDye;\nuniform float rClear, rDim;\nuniform vec3 rDyeOld;\n#ifdef DYE_MASK\nuniform sampler2D rDyeMap;\n#endif\n';

const MOOD_FS = `#include <opaque_fragment>
  if (rDye.a > 0.) { vec3 c = gl_FragColor.rgb, old = rDyeOld; float cm = max(c.r, max(c.g, c.b)), om = max(old.r, max(old.g, old.b)); float same = 1. - smoothstep(.35, .5, distance(c / max(cm, 1e-4), old / max(om, 1e-4)));
#ifdef DYE_MASK
    vec2 mask = texture2D(rDyeMap, vMapUv).rg; same = mask.r; om = max(.002, mask.g / max(mask.r, 1e-3));
#endif
    gl_FragColor.rgb = mix(c, rDye.rgb * clamp(cm / om, .6, 1.1), same * rDye.a); }
  if (rShine.a > 0.) { vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); float edge = 1. - abs(dot(n, normalize(cameraPosition - vWorld))); gl_FragColor.rgb += rShine.rgb * rShine.a * (mix(vec3(.3), .07 + 1.6 * gl_FragColor.rgb, rClear) + edge * edge); }
#ifdef HOUSES
  { /* a fixed pattern of dots that thins out, so a house fades without having to be drawn after everything else. The numbered picture (rMood under 0) only knows there or gone */
    vec2 g = mod(floor(gl_FragCoord.xy), 4.); vec2 g2 = mod(g, 2.), g4 = floor(g / 2.); float dot4 = (4. * mod(2. * g2.x + 3. * g2.y, 4.) + mod(2. * g4.x + 3. * g4.y, 4.) + .5) / 16.; if (rMood < -.5) dot4 = .5;
    float foot = 1. - smoothstep(4., 20., vWorld.z), there = 1.;
    if (vFade > 0.) there = 1. - vFade;
    if (hHow > .5 && hHow < 1.5 && mCut.w > 0. && vWorld.y < hMe) { vec2 d = gl_FragCoord.xy / rScreen - mCut.xy; d.x *= rScreen.x / rScreen.y;
      float wob = sin(vWorld.x * .043 + sin(vWorld.z * .051) * 1.7) * .06 + sin(vWorld.z * .067 + vWorld.x * .021 + 2.) * .05; there = max(foot, smoothstep(.62, 1.02, length(d * vec2(1., .8)) / mCut.w + wob)); }
    if (there < dot4) discard; }
  if (hHow < .5 && mCut.w > 0. && vWorld.z > 24. && vDeep < mCut.z - 30.) { vec2 d = gl_FragCoord.xy / rScreen - mCut.xy; d.x *= rScreen.x / rScreen.y; float q = mod(floor(gl_FragCoord.x * .5) + floor(gl_FragCoord.y * .5), 2.), l = length(d * vec2(1., .8)) / mCut.w; if (l < .72 || (l < 1. && q < .5)) discard; }
#endif
  vec3 lit = vec3(0.); if (lMany > 0 && rMood > 0.) { vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); vec3 b = lightAt(vWorld, dot(n, cameraPosition - vWorld) < 0. ? -n : n);
    lit = (gl_FragColor.rgb + LIT_DARK) * b; if (rMood < .9) { lit *= .85; lit /= 1. + max(lit.r, max(lit.g, lit.b)) * 1.3; } }
  if (mOn > .5 && rMood > -.5) { vec3 c = gl_FragColor.rgb; float fog = smoothstep(1.02, 2.3, vDeep / mDist) * mFogA;
    if (rMood > 0.) { c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, mix(1., mSat, rMood)); c *= mix(vec3(1.), mMul, rMood); c = mix(c + lit, mFog, fog * (rMood > .9 ? 1. : .6)); }
    else { if (rAdd > 1.5) c = mix(c, mPoolC.rgb * max(c.r, max(c.g, c.b)), mPoolC.a); c *= rAdd > 1.5 ? mPool : rAdd > .5 ? 1. : mLamp; /* street light pools (add: 'pool') follow the time of day, effects lit by adding light never do */ c = rAdd > .5 ? c * (1. - fog) : mix(c, mFog, fog * .45); }
    gl_FragColor.rgb = c; } else gl_FragColor.rgb += lit;
  gl_FragColor.rgb *= 1. - rDim;
  if (rHit > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, rHitC, rHit);`;
/* The street is not flat: its tar lies at 4, lines and curbs up to 8, rails at 12 (city.js). An effect that lies lower would flicker with them or
   vanish under them. So whatever see-through thing is drawn just above the ground counts as this high when the graphics card asks what is in
   front. It does not move on the screen, and people and houses still stand in front of it. single(), mulMat() and matOf() do it by themselves, so an
   effect can lie at any height from 0 up */
const STREET = 12.6;
const LIFT = { value: 0 }; // 0: the home screen, which has no street
const LIFT_HEAD = 'uniform float uLift;\n';
const LIFT_VS = `
  if (uLift > 0.0 && gl_Position.w > 1.0) {
    vec3 seen = vec3(gl_Position.x / projectionMatrix[0][0], gl_Position.y / projectionMatrix[1][1], -gl_Position.w), rise = vec3(viewMatrix[2].xyz);
    float eyeUp = -dot(rise, viewMatrix[3].xyz), up = eyeUp + dot(rise, seen);
    if (up > -1.0 && up < uLift && eyeUp > uLift + 1.0) { // under the street stays under the street
      float far = seen.z * (eyeUp - uLift) / (eyeUp - up);
      gl_Position.z = min(gl_Position.z, (projectionMatrix[2][2] * far + projectionMatrix[3][2]) / -far * gl_Position.w);
    }
  }
`;
function lifted(m) {
  if (!m.isShaderMaterial || !m.transparent || m.depthWrite || !m.depthTest || m.uniforms.uLift) return m;
  const end = m.vertexShader.lastIndexOf('}');
  m.uniforms.uLift = LIFT;
  m.vertexShader = LIFT_HEAD + m.vertexShader.slice(0, end) + LIFT_VS + m.vertexShader.slice(end);
  return m;
}

/* a house gets lower by its number (houses.js), which stands where other things have their spot in a picture */
const HOUSE_VS = `vFade = 0.; if (uv.x > 1.5) { int hi = int(uv.x + .5); vec4 hq = texelFetch(hData, ivec2(hi % 64, hi / 64), 0); if (hHow > .5) { vFade = hq.y; if (transformed.z > 0.) transformed.z *= hq.x; } }
`;
const MOOD_VS = `#include <project_vertex>
  vDeep = gl_Position.w; vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
#ifdef LIES
${LIFT_VS}#endif`;
// how white each material is right now, for the flash on a hit, and its colour (white unless an item says flashColor)
const HIT = new WeakMap();
const HITC = new WeakMap();
const WHITE = new THREE.Color(1, 1, 1);
/* dim: 0 to 1 makes an item darker, for whoever stands in smoke. An item can also glow softly (shine: { color, much }, with clear: 1 his own colors light up instead of getting a layer of that color) and have one of its colors swapped for another (dye: { old, to, much }, as #rrggbb), like Clobber's hair at a full combo.
   A model can say itself what may be swapped, when other parts have the same color: a picture as its emissive picture (red: may be swapped, green: how bright that part is in the real picture), and dye: 1 in the material's extras */
const COAT = new WeakMap();
const C3 = new THREE.Color();

/* every material goes through here: mood, fog, see through buildings and the flash on a hit */
function mooded(m, mood = 1, cut = 0, add = 0) {
  if (DONE.has(m)) return m;
  DONE.add(m);
  m.userData.house = !!cut;
  const hit = { value: 0 };
  const hitC = { value: new THREE.Color(1, 1, 1) };
  HIT.set(m, hit);
  HITC.set(m, hitC);
  const coat = { rShine: { value: new THREE.Vector4(0, 0, 0, 0) }, rClear: { value: 0 }, rDim: { value: 0 }, rDye: { value: new THREE.Vector4(0, 0, 0, 0) }, rDyeOld: { value: new THREE.Vector3() } };
  COAT.set(m, coat);
  const prev = m.onBeforeCompile;
  const key = m.customProgramCacheKey();

  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, RU, MU, LU, { rMood: { value: mood }, rCut: { value: cut }, rAdd: { value: add }, rHit: hit, rHitC: hitC }, coat);

    if (m.defines && 'LIES' in m.defines) sh.uniforms.uLift = LIFT;
    sh.vertexShader =
      '#ifdef LIES\n' + LIFT_HEAD + '#endif\nvarying float vDeep;\nvarying vec3 vWorld;\n' + sh.vertexShader.replace('#include <project_vertex>', (cut ? HOUSE_VS : '') + MOOD_VS);
    if (cut) sh.vertexShader = 'varying float vFade;\nuniform float hHow;\nuniform sampler2D hData;\n' + sh.vertexShader;

    sh.fragmentShader = (cut ? '#define HOUSES\nvarying float vFade;\nuniform float hHow, hMe;\n' : '') + MOOD_HEAD + LIGHT_GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', MOOD_FS);
  };
  m.customProgramCacheKey = () => key + '|mood' + (cut ? '|house' : '');
  return m;
}

/* Parts of a body that light up from their end: any model with the bones Tail01, Tail02 and so on gets it by itself (Goro). An item says tip and paws, 0 to 1: how far the light has come down the tail, and up both arms from
   the claws. Flat bands with a torn edge: white at the end, then light blue, then a thin deep blue. On the arms white only comes in once they are lit far up. Each corner of the model knows how far from the end it is, worked out
   once from the bones in their rest pose */
const TIPS = new WeakMap();
const ARM = ['Upperarm', 'Forearm', 'Hand', 'Mid1', 'Mid2', 'Mid3'];
/* places on a thing somebody holds (holds.js), which has only one bone: [the thing, where on it in the model's units]. An item asks for them in tips, like for the end of a bone */
const SPOTS = { muzzle: ['repeater', [0, 1.78, 42.1]], breech: ['repeater', [1.5, 2.6, 7]], barrel: ['pistol', [0, 5.3, 25]] /* the pistol of her second Q */, six: ['revolver', [0, 7.3, 28.6]], sixload: ['revolver', [0, 6.2, 5.5]], six2: ['revolver2', [0, 7.3, 28.6]], sixload2: ['revolver2', [0, 6.2, 5.5]] /* the muzzle and the cylinder of her revolver */, perch: ['head', [-3, 9.6, -10.4]] /* on the brim of Crow's hat, left of the crown, for her bird (fx/crow-bird.js) */ };
const tipped = (mesh, m) => {
  const g = mesh.geometry;
  if (!g.attributes.aLit) {
    const { bones, boneInverses } = mesh.skeleton;
    const { position, skinIndex, skinWeight } = g.attributes;
    const v = new THREE.Vector3(), a = new THREE.Vector3(), d = new THREE.Vector3();
    const lit = new Float32Array(position.count * 2);
    /* along a chain of bones, for all corners that hang on bones called like own. Puts 0 (where it begins) to 1 (its end) into row */
    const along = (chain, own, row) => {
      const T = chain.map(n => bones.findIndex(b => b.name === n)).filter(i => i >= 0);
      if (T.length < 2) return;
      const mine = new Set(bones.map((b, i) => (own.test(b.name) ? i : -1)));
      const at = T.map(i => new THREE.Vector3().setFromMatrixPosition(boneInverses[i].clone().invert()));
      at.push(at.at(-1).clone().multiplyScalar(2).sub(at.at(-2))); // the last bone is about as long as the one before
      const from = [0];
      for (let k = 0; k < T.length; k++) from.push(from[k] + at[k].distanceTo(at[k + 1]));
      const found = [];
      let top = 0;
      for (let i = 0; i < position.count; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++) if (mine.has(skinIndex.getComponent(i, k))) w += skinWeight.getComponent(i, k);
        if (w < .5) continue;
        v.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
        let best = 1e9, far = 0;
        for (let k = 0; k < T.length; k++) {
          d.subVectors(at[k + 1], at[k]);
          const f = Math.min(k === T.length - 1 ? 1.5 : 1, Math.max(0, a.subVectors(v, at[k]).dot(d) / d.lengthSq()));
          const q = a.copy(at[k]).addScaledVector(d, f).distanceToSquared(v);
          if (q < best) {
            best = q;
            far = from[k] + f * (from[k + 1] - from[k]);
          }
        }
        found.push([i, far]);
        top = Math.max(top, far);
      }
      for (const [i, far] of found) lit[i * 2 + row] = Math.max(.001, far / top);
    };
    along(bones.map(b => b.name).filter(n => /^Tail\d+$/.test(n)).sort(), /^Tail\d+$/, 0);
    for (const s of ['L_', 'R_']) along(ARM.map(n => s + n), new RegExp('^' + s + '(Upperarm|Elbow|Forearm|Hand|Thumb|Index|Mid|Ring|Pinky)'), 1);
    g.setAttribute('aLit', new THREE.BufferAttribute(lit, 2));
  }
  const tip = { value: new THREE.Vector2() }, prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.uniforms.rLit = tip;
    sh.vertexShader = 'attribute vec2 aLit;\nvarying vec2 vLit;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vLit = aLit;');
    sh.fragmentShader = 'varying vec2 vLit;\nuniform vec2 rLit;\n' + sh.fragmentShader.replace('if (rHit > 0.)', `if (rLit.x + rLit.y > 0.) { vec2 f = vec2(9.); float torn = .02 * sin(vWorld.x * .31 + vWorld.y * .23) * sin(vWorld.z * .27 + 1.);
    if (rLit.x > 0. && vLit.x > 0.) f = vec2((1. - vLit.x + torn) / rLit.x, .56);
    if (rLit.y > 0. && vLit.y > 0.) f = vec2((1. - vLit.y + torn * 1.5) / rLit.y, max(0., rLit.y - .5) * .62);
    if (f.x < 1.) gl_FragColor.rgb = f.x < f.y ? vec3(.93, .98, 1.) : f.x < .84 ? vec3(.13, .52, 1.) : vec3(.02, .13, .66); }
  if (rHit > 0.)`);
  };
  m.customProgramCacheKey = () => key + '|lit';
  TIPS.set(m, tip);
};

/* ---------- the ink line: every inked thing gets a number, then a last pass draws where numbers meet ---------- */
const INK_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const INK_FS = `uniform sampler2D ids; uniform vec2 px; uniform float wid; uniform vec3 ink; uniform float soft; uniform vec2 who;
float id(vec2 p) { return dot(texture2D(ids, p).rg, who); } // who: the inked things (red) or the highlighted ones (green)
void main() { vec2 at = gl_FragCoord.xy * px; float c = id(at), best = 99.; bool near = false;
  for (int i = 0; i < 14; i++) { float a = float(i) * .4488, q = id(at + vec2(cos(a), sin(a)) * (i % 2 == 0 ? wid : wid * .55) * px); if (abs(q - c) > .002) { near = true; break; } }
  if (!near) discard; // most of the picture ends here, after a few looks instead of 144
  for (int i = 0; i < 16; i++) { float a = float(i) * .3927; vec2 d = vec2(cos(a), sin(a));
    for (int j = 1; j <= 5; j++) { float r = wid * float(j) / 5.; float q = id(at + d * r * px); if (q > .002 && abs(q - c) > .002) { best = min(best, r); break; } } }
  float a = soft > 0. ? soft * pow(clamp(1. - best / wid, 0., 1.), 1.6) : clamp(wid + .75 - best, 0., 1.); if (a <= 0.) discard; gl_FragColor = vec4(ink, a); }`; // soft: a glow fading out over wid instead of a hard line

/* Firefox translates shaders on its own time too, but has no way to ask if one is ready: every question makes the page wait for it, and three.js asks at the
   first use. Chrome has one (KHR_parallel_shader_compile). Here Firefox gets the same: a fence goes into the graphics card's queue right behind each shader,
   and looking at a fence never waits. So a shader that was asked for early (compile) and is only used once it is ready costs the page nothing.
   The queue is one line, though: a picture drawn meanwhile waits behind the shaders. That is why nothing is drawn under the loading screen (dry) */
const LINKED = 0x91b1;
if (typeof WebGL2RenderingContext !== 'undefined') {
  const G = WebGL2RenderingContext.prototype;
  const { getExtension, linkProgram, getProgramParameter } = G;
  const fences = new WeakMap(); // for each drawing without the extension: its shaders that are not ready yet
  let end = 0; // when the last one was done
  G.getExtension = function (n) {
    const e = getExtension.call(this, n);
    if (e || n !== 'KHR_parallel_shader_compile') return e;
    if (!fences.has(this)) fences.set(this, new Map());
    return { COMPLETION_STATUS_KHR: LINKED, made: true };
  };
  G.linkProgram = function (p) {
    linkProgram.call(this, p);
    fences.get(this)?.set(p, { f: this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE, 0), at: performance.now(), sent: false });
  };
  G.getProgramParameter = function (p, what) {
    const all = what === LINKED && fences.get(this);
    if (!all) return getProgramParameter.call(this, p, what);
    const q = all.get(p);
    if (!q) return true;
    if (!q.sent) {
      this.flush();
      for (const o of all.values()) o.sent = true;
    }
    if (this.getSyncParameter(q.f, this.SYNC_STATUS) === this.UNSIGNALED) return false;
    this.deleteSync(q.f);
    all.delete(p);
    const t = performance.now();
    const from = Math.max(q.at, end);
    end = t;
    PF.note('behind', PF.shader?.(p) || 'no name', from, t - from);
    return true;
  };
}

function create(cv) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: cv,
      antialias: (devicePixelRatio || 1) < 1.5,
      powerPreference: 'high-performance'
    });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 60000);
  camera.up.set(0, 0, 1);
  // frame() does it, once a picture and only for what is drawn. three.js would do all of it for every pass, also the
  // hundreds of spare copies that are hidden
  scene.matrixWorldAutoUpdate = false;
  /* what one pass draws, as a flat list: only the meshes, never the spare copies or the bones. three.js would walk through
     all of them, thousands of objects, for every pass. The meshes stay where they are in `scene` */
  const lay = () => Object.assign(new THREE.Scene(), { matrixWorldAutoUpdate: false });
  const view = lay(); // the picture
  const idView = lay(); // the numbered picture, for the ink line
  /* what an effect puts into `scene` itself instead of on the list of items (R.scene.add), like the flames and the cats. It is drawn whenever it is visible, in both pictures.
     Copies of models are put in with `hold`, they are found through their model */
  const loose = new Set();
  const hold = o => THREE.Object3D.prototype.add.call(scene, o);
  scene.add = (...l) => {
    for (const o of l) loose.add((hold(o), o));
    return scene;
  };
  // every model made; materials kept by shape, since cloning copies userData as plain data
  const live = new Set();
  let now = []; // the ones in this picture, in the order they were made, and the picture before
  let before = [];
  let born = 0;
  const byAge = (a, b) => a.age - b.age;
  const MATS = new WeakMap();
  const SRC = new WeakMap();

  const ids = new THREE.WebGLRenderTarget(4, 4, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
  });
  const idMats = new Map();
  const looks = Looks.make(renderer, ids);
  let veiled = null; // the fog of war of this picture, when a look draws it
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const flat = (r, g, cut, b) => {
    const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    m.color.setRGB(r / 255, g / 255, b / 255, THREE.LinearSRGBColorSpace);
    return cut ? mooded(m, -1, 1) : mooded(m, -1);
  };
  /* the numbered picture is also what hides an effect behind the one who makes it (Strips.SOLID in strips.js): its
     depth, and in blue whose metal it is. The number of an inked thing, or of the item it says it is part of (partOf).
     Good only for this picture and only inside its scissor box */
  const solid = { on: false, pic: 0, ids: ids.texture, depth: ids.depthTexture, w: 1, h: 1, pr: 1, box: [0, 0, 0, 0] };
  camera.userData.solid = solid;
  /* red says which inked thing it is, green which highlighted one, black neither. A mesh with bones never shares one
     with a mesh without: three.js would look its shader up again at every switch */
  const idMat = (n, h, cut, me, b = 0) => {
    const k = n + h * 256 + (cut ? 65536 : 0) + (me.isSkinnedMesh ? 131072 : 0) + b * 262144;
    let m = idMats.get(k);
    if (!m) idMats.set(k, (m = flat(n, h, cut, b)));
    return m;
  };

  const inkMat = new THREE.ShaderMaterial({ name: 'Ink line',
    uniforms: {
      ids: { value: ids.texture },
      px: { value: new THREE.Vector2() },
      wid: { value: 2 },
      ink: { value: new THREE.Vector3() },
      soft: { value: 0 },
      who: { value: new THREE.Vector2(1, 0) }
    },
    vertexShader: INK_VS,
    fragmentShader: INK_FS,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });

  /* the shape of whoever stands behind a house: a flat color with a light rim. 1 your team, 2 the other, 3 you */
  const NOHOLE = new THREE.Vector4();
  const behind = new THREE.WebGLRenderTarget(4, 4, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
  });
  const behindMat = new THREE.ShaderMaterial({ name: 'Shape behind houses',
    uniforms: { ids: { value: ids.texture }, dep: { value: ids.depthTexture }, me: { value: behind.texture }, meDep: { value: behind.depthTexture }, px: { value: new THREE.Vector2() } },
    vertexShader: INK_VS,
    fragmentShader: `uniform sampler2D ids, dep, me, meDep; uniform vec2 px;
float far(float d) { return 600000. / (60000. - d * 59990.); } // the camera sees from 10 to 60000
float who(vec2 p) { return floor(texture2D(me, p).r * 255. + .5); }
void main() { vec2 at = gl_FragCoord.xy / vec2(textureSize(ids, 0)); float w = who(at); if (w < .5) discard;
  if (texture2D(ids, at).r > .002 || far(texture2D(meDep, at).r) - far(texture2D(dep, at).r) < 6.) discard; // seen, or somebody else stands there
  float rim = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * .5236; if (who(at + vec2(cos(a), sin(a)) * px * 2.) < .5) rim += 1.; }
  vec3 c = w > 2.5 ? vec3(.16, .78, .62) : w > 1.5 ? vec3(.86, .2, .2) : vec3(.2, .5, .92); gl_FragColor = vec4(mix(c, vec3(1.), min(1., rim * .4) * .85), rim > 0. ? .95 : .62); }`,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });

  /* what stays of houses that faded: all of them once more in a picture of their own, only how far each has faded, and how deep it is. Then one flat shape over the
     finished picture, so no wall shows through another, with a line along its inner edge. Gaps of a few pixels between houses are closed first, or they would get a line too. It has the depth of the houses, so what stands in front of them stays in front */
  const gone = new THREE.WebGLRenderTarget(4, 4, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
  });
  const goneMat = new THREE.ShaderMaterial({ name: 'Faded houses, where',
    uniforms: { hData: MU.hData },
    vertexShader: `uniform sampler2D hData; varying float vF; void main() { vF = 0.; if (uv.x > 1.5) { int i = int(uv.x + .5); vF = texelFetch(hData, ivec2(i % 64, i / 64), 0).y; }
  gl_Position = vF > 0. ? projectionMatrix * modelViewMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying float vF; void main() { gl_FragColor = vec4(vF, 0., 0., 1.); }',
    side: THREE.DoubleSide
  });
  const ghostMat = new THREE.ShaderMaterial({ name: 'Faded houses',
    uniforms: { gone: { value: gone.texture }, dep: { value: gone.depthTexture }, color: { value: new THREE.Vector3() }, much: { value: new THREE.Vector3() }, gap: { value: 1 } }, // much: the shape, the line on top, how thick in pixels
    vertexShader: INK_VS,
    fragmentShader: `uniform sampler2D gone, dep; uniform vec3 color, much; uniform int gap; ivec2 top;
const ivec2 WAY[4] = ivec2[4](ivec2(1, 0), ivec2(0, 1), ivec2(1, 1), ivec2(1, -1));
float raw(ivec2 p) { return texelFetch(gone, clamp(p, ivec2(0), top), 0).r; }
/* how far the houses at this pixel faded. In a gap: what is on both sides of it. from: where that was found */
float at(ivec2 p, out ivec2 from) { from = p; float f = raw(p); if (f > 0.) return f;
  for (int i = 0; i < 4; i++) for (int k = 1; k <= 3; k++) { ivec2 d = WAY[i] * gap * k; float a = raw(p + d); if (a <= 0.) continue; for (int j = 1; j <= 3; j++) { float b = raw(p - WAY[i] * gap * j); if (b > 0.) { from = clamp(p + d, ivec2(0), top); return min(a, b); } } }
  return 0.; }
void main() { top = textureSize(gone, 0) - 1; ivec2 p = ivec2(gl_FragCoord.xy), from, no; float f = at(p, from); if (f <= 0.) discard;
  float e = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * .5236; e += max(0., f - at(p + ivec2(round(vec2(cos(a), sin(a)) * much.z)), no)); }
  gl_FragDepth = texelFetch(dep, from, 0).r; gl_FragColor = vec4(color, f * much.x + min(f, e * .34) * much.y); }`,
    transparent: true,
    depthWrite: false
  });
  const ghostScene = new THREE.Scene();
  {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ghostMat);
    q.frustumCulled = false;
    ghostScene.add(q);
  }
  function ghosts(g) {
    const w = renderer.domElement.width, h = renderer.domElement.height;
    if (gone.width !== w || gone.height !== h) gone.setSize(w, h);
    const city = view.children.filter(q => q.material.userData.house), were = city.map(q => q.material), all = idView.children;
    for (const q of city) q.material = goneMat;
    idView.children = city;
    renderer.setRenderTarget(gone);
    renderer.info.render.frame--; // still the same picture, as for the ink
    inOrder(idView, camera);
    renderer.setRenderTarget(null);
    idView.children = all;
    city.forEach((q, i) => (q.material = were[i]));
    ghostMat.uniforms.color.value.set(...hex(g.color));
    ghostMat.uniforms.much.value.set(g.shape, g.line, g.thick * renderer.getPixelRatio());
    ghostMat.uniforms.gap.value = Math.max(1, Math.round(renderer.getPixelRatio()));
    renderer.autoClear = false;
    render(ghostScene, inkCam);
    renderer.autoClear = true;
  }

  /* the sky: zenith at the top of the screen down to the haze */
  let skyKey = '',
    skyTex = null;
  const skyOf = (low, top) => {
    if (!top) return new THREE.Color(low);
    const a = new THREE.Color(low);
    const key = a.getHexString() + top;
    if (key === skyKey) return skyTex;
    skyKey = key;
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 128;
    const k = c.getContext('2d');
    const g = k.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, top);
    g.addColorStop(.55, '#' + a.clone().lerp(new THREE.Color(top), .35).getHexString());
    g.addColorStop(1, '#' + a.getHexString());
    k.fillStyle = g;
    k.fillRect(0, 0, 2, 128);
    if (skyTex) skyTex.dispose();
    skyTex = new THREE.CanvasTexture(c);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    return skyTex;
  };

  const inkScene = new THREE.Scene();
  const inkCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const INKN = 200;
  const inkGeo = new THREE.BufferGeometry();
  const inkPos = new THREE.BufferAttribute(new Float32Array(INKN * 18), 3).setUsage(THREE.DynamicDrawUsage);
  inkGeo.setAttribute('position', inkPos);
  inkGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(INKN * 12), 2));
  const inkMesh = new THREE.Mesh(inkGeo, inkMat);
  {
    const q = inkMesh;
    q.frustumCulled = false;
    inkScene.add(q);
  }
  /* the ink pass only looks at the boxes of the screen that hold an inked thing */
  let boxes = [];
  const BV = new THREE.Vector3();
  function boxOf(m, it, pad, W, H) {
    const s = it.scale || 1;
    const rad = (m.rad || m.top || 100) * s;
    const t = Math.tan((camera.fov * RAD) / 2);
    BV.set(it.x || 0, it.y || 0, (it.z || 0) + (m.top * s) / 2).applyMatrix4(camera.matrixWorldInverse);
    const d = -BV.z;
    if (d - rad < camera.near) {
      if (d + rad > camera.near) boxes.push([-1, -1, 1, 1]);
      return;
    }

    const x = BV.x / (d * t * camera.aspect);
    const y = BV.y / (d * t);
    const rx = rad / ((d - rad) * t * camera.aspect) + (pad / W) * 2;
    const ry = rad / ((d - rad) * t) + (pad / H) * 2;
    const b = [Math.max(-1, x - rx), Math.max(-1, y - ry), Math.min(1, x + rx), Math.min(1, y + ry)];
    if (b[0] < b[2] && b[1] < b[3]) boxes.push(b);
  }

  function texture(canvas, repeat) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  /* mul: a picture laid over what is behind it by multiplying, white leaves it as it is. The picture comes in decoded
     to linear, so it is put back to its own grays first, or a mid gray multiplies like near black. How strong is the
     red of the vertex color, so a mesh made weaker fades it */
  const mulMat = map => {
    const m = new THREE.ShaderMaterial({ name: 'Crack pictures', uniforms: { map: { value: map } }, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: 'varying vec2 vU; varying float vK; void main() { vU = uv; vK = pow(color.r, .4545); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying float vK; void main() { vec3 t = pow(texture2D(map, vU).rgb, vec3(.4545)); gl_FragColor = vec4(mix(vec3(1.), t, vK), 1.); }' });
    return lifted(m);
  };
  // forceSinglePass: or three.js draws see through ones twice and looks up their shader again both times
  const matOf = (map, mood = 1, cut = 0, add = 0, fade = null) => {
    const m = mooded(
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        map,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        ...(add
          ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
          : fade != null
            ? { transparent: true, depthWrite: false, opacity: fade }
            : {})
      }),
      mood,
      cut,
      add
    );
    if (add || fade != null) m.defines = { ...m.defines, LIES: '' }; // glowing and half see-through pictures, see LIFT_VS
    LIKE.set(m, [map && map.uuid, mood, cut, add, fade].join());
    return m;
  };
  /* materials that look the same whoever has them, so what wears them can be drawn in one go (gather) */
  const LIKE = new WeakMap();

  /* a recipe becomes one skinned mesh: every corner follows exactly one bone */
  function model(rec, team = 0) {
    const colRaw = k => {
      let v = (rec.colors || {})[k] ?? k;
      if (v === 'team') v = TEAM[team][0];
      if (v === 'team2') v = TEAM[team][1];
      return v;
    };
    /* pictures: each (picture, part colour) gets its own spot, the see through pixels filled with that colour. Spot 0
       is plain white */
    const tx = rec.tex || {};
    const spots = new Map();
    for (const p of partsOf(rec)) if (p.tex && tx[p.tex]) spots.set(p.tex + '|' + p.c, [p.tex, p.c]);

    let W = 4,
      H = 4;
    for (const [, [n]] of spots) {
      const r = tx[n].rows || [];
      W += (r[0] || '').length + 2;
      H = Math.max(H, r.length);
    }

    const where = {};
    const fill = {};
    let x0 = 4;
    for (const [key, [n, c]] of spots) {
      const r = tx[n].rows || [];
      const w = (r[0] || '').length;
      where[key] = [x0 / W, 0, (x0 + w) / W, r.length / H];
      for (let y = 0; y < r.length; y++) {
        for (let x = 0; x < w; x++) {
          const ch = r[y][x];
          const k = (tx[n].ink || {})[ch];
          fill[x0 + x + ',' + y] = ch !== '.' && k ? colRaw(k) : colRaw(c);
        }
      }
      x0 += w + 2;
    }

    const atlas = texture(paint(W, H, (x, y) => (x < 4 && y < 4 ? '#ffffff' : fill[x + ',' + y] || null)));
    atlas.minFilter = THREE.NearestMipmapLinearFilter;
    const WHITE = [2 / W, 2 / H];
    /* bones, with their sizes worked into where everything sits */
    const bones = [];
    const at = {};
    for (const [n, b] of Object.entries(rec.bones || {})) {
      at[n] = bones.length;
      const s = b[4] == null ? [1, 1, 1] : Array.isArray(b[4]) ? b[4] : [b[4], b[4], b[4]];
      bones.push({ n, parent: b[0] == null ? -1 : (at[b[0]] ?? -1), off: [b[1] || 0, b[2] || 0, b[3] || 0], scale: s });
    }

    if (!bones.length) {
      at.root = 0;
      bones.push({ n: 'root', parent: -1, off: [0, 0, 0], scale: [1, 1, 1] });
    }

    const rest = [];
    bones.forEach((b, i) => {
      const ps = b.parent < 0 ? [1, 1, 1] : bones[b.parent].scale;
      const po = b.parent < 0 ? [0, 0, 0] : rest[b.parent];
      b.local = [b.off[0] * ps[0], b.off[1] * ps[1], b.off[2] * ps[2]];
      rest[i] = [po[0] + b.local[0], po[1] + b.local[1], po[2] + b.local[2]];
    });

    const P = [];
    const C = [];
    const U = [];
    const SI = [];
    const SW = [];
    const MT = [];
    const MO = [];
    const lk = rec.shade && rec.shade.metal;
    let top = 0;
    const mtx = new THREE.Matrix4();
    const e = new THREE.Euler();
    const v3 = new THREE.Vector3();

    for (const p of partsOf(rec)) {
      const S = SHAPES[p.s || 'box'];
      if (!S) continue;
      const bi = at[p.bone || 'root'] ?? 0;
      const b = bones[bi];
      const col = lin(hex(colRaw(p.c || '#ff00ff')));
      const spot = p.tex && where[p.tex + '|' + p.c];
      const face = p.face || 'front';

      const r0 = p.rot || [0, 0, 0];
      e.set(r0[0] * RAD, r0[1] * RAD, r0[2] * RAD, 'ZYX');
      mtx.makeRotationFromEuler(e).setPosition(...(p.at || [0, 0, 0]));

      const tr = p.texRect || [0, 0, 20, 20];
      const dir = SIDE[face] || SIDE.front;
      const across = ACROSS[face] || ACROSS.front;
      const pad = .01 / W;
      const U0 = u => {
        u = Math.max(0, Math.min(1, p.flip ? 1 - u : u));
        return spot[0] + pad + (spot[2] - spot[0] - 2 * pad) * u;
      };
      const V0 = v => spot[1] + pad + (spot[3] - spot[1] - 2 * pad) * Math.max(0, Math.min(1, v));

      const tag = lk && Metal.tagger(lk, p, S, mtx);
      S(p, (q, side) => {
        let uv = null;
        const mt = tag && tag(q, side);
        if (spot && (p.s || 'box') === 'box') {
          if (side === face && q.length === 4) {
            uv = [
              [U0(0), V0(0)],
              [U0(1), V0(0)],
              [U0(1), V0(1)],
              [U0(0), V0(1)]
            ];
          }
        } else if (spot) {
          const cen = [0, 1, 2].map(k => q.reduce((s, v) => s + v[k], 0) / q.length);
          let nn = cross(sub(q[1], q[0]), sub(q[q.length - 1], q[0]));
          if (dot(nn, [cen[0], cen[1], face === 'top' ? cen[2] : 0]) < 0) nn = nn.map(x => -x);
          const l = Math.hypot(...nn) || 1;

          const pr = v => [
            (dot(v, across) - tr[0]) / tr[2] + .5,
            face === 'top' ? .5 - (v[1] - tr[1]) / tr[3] : .5 - (v[2] - tr[1]) / tr[3]
          ];
          const pc = pr(cen);

          if (dot(nn, dir) / l > .2 && pc[0] >= 0 && pc[0] <= 1 && pc[1] >= 0 && pc[1] <= 1) {
            uv = q.map(v => {
              const k = pr(v);
              return [U0(k[0]), V0(k[1])];
            });
          }
        }

        const w = q.map(v => {
          v3.set(...wob(v, p.jit || 0)).applyMatrix4(mtx);
          return [v3.x * b.scale[0] + rest[bi][0], v3.y * b.scale[1] + rest[bi][1], v3.z * b.scale[2] + rest[bi][2]];
        });

        const tris = q.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];

        for (const t of tris) {
          for (const k of t) {
            P.push(...w[k]);
            top = Math.max(top, w[k][2]);
            if (uv) {
              C.push(1, 1, 1);
              U.push(uv[k][0], 1 - uv[k][1]);
            } else {
              C.push(...(rec.tint ? rec.tint(w[k], p, col) : col));
              U.push(WHITE[0], 1 - WHITE[1]);
            }
            SI.push(bi, 0, 0, 0);
            SW.push(1, 0, 0, 0);
            if (mt) {
              const a = mt(q[k]);
              MT.push(a[0], a[1]);
              MO.push(a[2], a[3], a[4]);
            }
          }
        }
      });
    }
    atlas.flipY = true; // pictures are written top row first

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));

    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    if (lk) {
      g.setAttribute('metalTag', new THREE.Float32BufferAttribute(MT, 2));
      g.setAttribute('metalOff', new THREE.Float32BufferAttribute(MO, 3));
    }
    g.computeVertexNormals();

    const B = bones.map(b => {
      const o = new THREE.Bone();
      o.name = b.n;
      o.rotation.order = 'ZYX';
      o.position.set(...b.local);
      return o;
    });
    const mesh = new THREE.SkinnedMesh(g, matOf(atlas));
    const root = new THREE.Group();

    root.add(mesh);
    bones.forEach((b, i) => (b.parent < 0 ? root : B[b.parent]).add(B[i])); // beside the mesh, not in it, or three.js looks through all bones in every pass
    root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(B));
    mesh.frustumCulled = false;

    g.computeBoundingSphere();
    const m = {
      kind: 'recipe',
      rad: g.boundingSphere.radius * 1.5 + Math.abs(g.boundingSphere.center.z - top / 2),
      rec,
      template: root,
      atlas,
      geo: g,
      bones: bones.map(b => ({ n: b.n, local: b.local })),
      tris: P.length / 9,
      top,
      pool: []
    };
    live.add(m);
    return m;
  }

  // game units in one unit of its skeleton
  const unitOf = o => {
    let s = 1;
    o.traverse(b => {
      if (b.name === 'eyeL') s = b.parent.getWorldScale(new THREE.Vector3()).x;
    });
    return s;
  };
  /* finished assets from the pipeline: a .glb with its own skeleton and clips */
  const loader = new GLTFLoader();
  const keyOf = url => url.split('/').pop().split('.')[0];
  async function load(url) {
    const file = await loader.loadAsync(url);
    const key = keyOf(url);
    for (const [name, h] of window.Holds ? Holds.added(key) : []) { // things he holds that are not in his model
      try {
        const thing = (await loader.loadAsync((window.at || String)('assets/' + h.file))).scene;
        addTo(THREE, file.scene, name, h, h.spirit ? haunt(THREE, thing) : thing);
      } catch (e) {
        console.error('Could not open ' + h.file, e);
      }
    }
    return PF.span('Model ' + url.split('/').pop().split('?')[0], () => opened(url, file));
  }
  function opened(url, gl) {
    const root = new THREE.Group();
    const turn = new THREE.Group();
    turn.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))
    );
    turn.add(gl.scene);
    root.add(turn);

    const looks = [];
    let tris = 0,
      maps = 0;
    gl.scene.traverse(o => {
      if (o.isMesh) {
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        o.frustumCulled = false;
        const mm = Array.isArray(o.material) ? o.material : [o.material];
        for (const q of mm) {
          const p = q.userData.look && JSON.parse(q.userData.look);
          if (p && p.parts) looks.push((q.userData.suit = suitOf(p)));
          if (q.map) {
            maps = Math.max(maps, q.map.image ? q.map.image.width : 0);
            // painted pictures are smoothed up close. Only small ones, made of clear pixels, keep them
            if ((p && p.smooth) || (q.map.image && q.map.image.width >= 512)) {
              q.map.magFilter = THREE.LinearFilter;
              q.map.anisotropy = 4;
            } else {
              q.map.magFilter = THREE.NearestFilter;
            }
          }
        }
        SRC.set(o.geometry, o.material);
      }
    });

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const bones = new Set();
    gl.scene.traverse(o => {
      if (o.isBone) bones.add(o.name);
    });

    const rad = box.getSize(new THREE.Vector3()).length() * .62;
    const m = {
      kind: 'asset',
      unit: unitOf(gl.scene),
      rad,
      url,
      key: keyOf(url),
      template: root,
      clips: gl.animations,
      tris: Math.round(tris),
      top: box.max.z,
      tex: maps,
      boneCount: bones.size,
      looks,
      nodes: nodesOf(root),
      pool: []
    };
    live.add(m);
    return m;
  }
  /* the resting skeleton as plain numbers, parents first, for public/human.js */
  const nodesOf = root => {
    const out = [];
    const seen = new Map();
    root.traverse(o => {
      if (o.isMesh) return;
      seen.set(o, out.length);
      out.push({
        name: o.name,
        parent: seen.has(o.parent) ? seen.get(o.parent) : -1,
        q: o.quaternion.toArray(),
        t: o.position.toArray(),
        s: o.scale.toArray(),
        bone: !!o.isBone
      });
    });
    return out;
  };
  /* plain triangles with their own texture: subs = [{ v: Geo().v, tex, glow, add, cut, mul, fade }], fade: see through, how much shows (0 to 1), for a picture with its own see through parts like smoke.
     glow: a light, the mood does not darken it. add: a pool of light on the ground. mul: a picture multiplied onto what is behind it, like a crack in the street. cut: gets see through in front of the player */
  /* size = how big the pieces are, for something as large as the city: pieces outside the picture are not drawn at all. A sub can also come
     with its arrays ready, from Pieces.cut(): { cuts } instead of { v } */
  function mesh(subs, size = 0) {
    const root = new THREE.Group();
    let tris = 0;
    for (const s0 of subs) {
      const cuts = s0.cuts || Pieces.cut(s0.v, size);
      if (!cuts[0]?.P.length) continue;
      const mm = s0.mul
        ? mulMat(s0.tex)
        : matOf(
            s0.tex || null,
            s0.glow || s0.add ? 0 : 1,
            s0.cut ? 1 : 0,
            s0.add === 'pool' ? 2 : s0.add ? 1 : 0,
            s0.fade ?? null
          );
      mm.userData.glow = !!s0.glow;
      for (const { P, U, C, N } of cuts) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(P, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        g.setAttribute('color', new THREE.BufferAttribute(C, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(N, 3));

        tris += P.length / 9;
        const o = new THREE.Mesh(g, mm);
        MATS.set(g, mm);
        if (s0.add || s0.fade != null) o.renderOrder = 6;
        /* light and see through pictures after the marks on the street (5), so oil does not cover the flames standing in it */
        root.add(o);
      }
    }

    const m = {
      kind: 'mesh',
      template: root,
      tris,
      top: 0,
      pool: [],
      soft: subs.every(s => s.add || s.mul || s.fade != null),
      cut: subs.some(s => s.cut)
    };
    live.add(m);
    return m;
  }
  /* the light the smoke of the vents and the brush stands in (fx/vents.js), set by the mood every picture */
  const SMOG = { dens: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) } };

  /* three.js makes another shader for a shape without any points than for one with them. Shapes that get their points later, when there is something to
     draw, start with one, or the shader asked for ahead (ask) would be the wrong one and the page would wait for the right one at the first use */
  const pointed = g => {
    if (!g.attributes.position) g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    return g;
  };
  const single = (g, mt, order, z = 0) => {
    pointed(g);
    lifted(mt);
    const o = new THREE.Mesh(g, mt);
    o.frustumCulled = false;
    o.position.z = z;
    o.renderOrder = order;
    MATS.set(g, mt);
    const root = new THREE.Group();
    root.add(o);
    const m = { kind: 'mesh', template: root, tris: 0, top: 0, pool: [], soft: true };
    live.add(m);
    return m;
  };
  /* a pen for marks on the ground: rings, areas and lines, lying on the street so people and houses stand in front of them.
     begin(unit) once a picture, unit = how big one pixel is in the world. Then a path, circ, wedge, poly or line, and st (a line, width in pixels, dash [on, off]) or fill */
  function pen(z = 11) {
    let cap = 6000;
    let n = 0;
    let unit = 1;
    let path = [];
    let loop = false;
    const g = new THREE.BufferGeometry();
    const A = {};
    const DEF = { position: [3, Float32Array], tint: [4, Float32Array], dash: [3, Float32Array] };
    const hues = new Map();

    const room = () => {
      for (const k in DEF) {
        const [w, T] = DEF[k];
        const a = new T(cap * w);
        if (A[k]) a.set(A[k].array.subarray(0, n * w));
        A[k] = new THREE.BufferAttribute(a, w).setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(k, A[k]);
      }
    };
    room();

    const mt = new THREE.ShaderMaterial({ name: 'Marks on the street', transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 tint; attribute vec3 dash; varying vec4 vT; varying vec3 vD; void main() { vT = tint; vD = dash; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec4 vT; varying vec3 vD; void main() { if (vD.y > 0. && mod(vD.x, vD.y + vD.z) > vD.y) discard; gl_FragColor = vT; }' });

    const hue = c => {
      let h = hues.get(c);
      if (!h) {
        hues.set(
          c,
          (h = [
            ...hex(c.length === 4 ? '#' + [...c.slice(1)].map(q => q + q).join('') : c.slice(0, 7)),
            c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1
          ])
        );
      }
      return h;
    };

    const put = (x, y, h, a, d, on, off, z = 0) => {
      const p = A.position.array;
      const t = A.tint.array;
      const s = A.dash.array;
      const i = n * 3;
      const j = n * 4;
      p[i] = x;
      p[i + 1] = y;
      p[i + 2] = z;
      t[j] = h[0];
      t[j + 1] = h[1];
      t[j + 2] = h[2];
      t[j + 3] = h[3] * a;
      s[i] = d;
      s[i + 1] = on;
      s[i + 2] = off;
      n++;
    };
    const need = k => {
      if (n + k > cap) {
        while (n + k > cap) cap *= 2;
        g.dispose();
        room();
      }
    };

    const stroke = (h, a, lw, dash) => {
      const P = path;
      const m = P.length;
      const w = (lw * unit) / 2;
      const on = dash ? dash[0] * unit : 0;
      const off = dash ? dash[1] * unit : 0;
      if (m < 2) return;
      need(m * 6);
      let d = 0,
        ox = 0,
        oy = 0;
      const side = i => {
        let x = 0,
          y = 0;
        for (const q of [i - 1, i]) {
          const a = loop ? (q + m - 1) % (m - 1) : q;
          if (a < 0 || a > m - 2) continue;
          const u = P[a];
          const v = P[a + 1];
          const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
          x += (v[1] - u[1]) / l;
          y -= (v[0] - u[0]) / l;
        }
        const l = Math.hypot(x, y) || 1;
        ox = (x / l) * w;
        oy = (y / l) * w;
      };

      side(0);
      for (let i = 0; i + 1 < m; i++) {
        const a0 = P[i];
        const b = P[i + 1];
        const x = ox;
        const y = oy;
        const l = Math.hypot(b[0] - a0[0], b[1] - a0[1]);
        const e = d + l;
        side(i + 1);
        put(a0[0] + x, a0[1] + y, h, a, d, on, off);
        put(a0[0] - x, a0[1] - y, h, a, d, on, off);
        put(b[0] + ox, b[1] + oy, h, a, e, on, off);
        put(b[0] + ox, b[1] + oy, h, a, e, on, off);
        put(a0[0] - x, a0[1] - y, h, a, d, on, off);
        put(b[0] - ox, b[1] - oy, h, a, e, on, off);
        d = e;
      }
    };
    const DARK = [0, 0, 0, .55];
    const T = {
      model: single(g, mt, 5, z),
      alpha: 1,
      halo: false,
      begin(u) {
        n = 0;
        unit = u;
        T.alpha = 1;
      },
      end() {
        g.setDrawRange(0, n);
        if (!n) return; // a range of nothing would send the whole buffer to the graphics card
        for (const k in A) {
          A[k].clearUpdateRanges();
          A[k].addUpdateRange(0, n * DEF[k][0]);
          A[k].needsUpdate = true;
        }
      },
      circ(x, y, r, k = 48, _, a0 = 0, a1 = 6.2832) {
        path = [];
        loop = a1 - a0 > 6.28;
        for (let i = 0; i <= k; i++) {
          const a = a0 + ((a1 - a0) * i) / k;
          path.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
        }
      },
      wedge(x, y, r, a0, a1, k = 18) {
        T.circ(x, y, r, k, 0, a0, a1);
        path.unshift([x, y]);
        path.push([x, y]);
        loop = true;
      },
      poly(p) {
        path = [...p, p[0]];
        loop = true;
      },
      st(c, lw = 1.5, dash) {
        if (T.halo) stroke(DARK, T.alpha, lw + 2.5, dash);
        stroke(hue(c), T.alpha, lw, dash);
      },
      fill(c, a = 1) {
        const h = hue(c);
        const m = path.length;
        need(m * 3);
        for (let i = 1; i + 1 < m; i++) {
          for (const q of [path[0], path[i], path[i + 1]]) put(q[0], q[1], h, a * T.alpha, 0, 0, 0, q[2]); // a third number lifts a corner off the ground
        }
      },
      line(x, y, x2, y2, c, lw) {
        path = [[x, y], [x2, y2]];
        loop = false;
        T.st(c, lw);
      }
    };
    return T;
  }
  /* loose triangles in their own colours, new ones every picture, all drawn in one go: sparks, trails, pieces. begin,
     tri(a, b, c, rgb), end */
  function shards(cap = 9000) {
    const g = new THREE.BufferGeometry();
    let n = 0;
    const pos = new THREE.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const tint = new THREE.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('tint', tint);
    g.setDrawRange(0, 0);

    const mt = new THREE.ShaderMaterial({ name: 'Sparks and pieces', transparent: true, side: THREE.DoubleSide, vertexShader: 'attribute vec3 tint; varying vec3 vT; void main() { vT = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vT; void main() { gl_FragColor = vec4(vT, 1.); }' });

    return {
      model: single(g, mt, 6),
      begin() {
        n = 0;
      },
      tri(a, b, c, h) {
        if (n + 3 > cap) return;
        const P = pos.array;
        const T = tint.array;
        for (const q of [a, b, c]) {
          const i = n * 3;
          P[i] = q[0];
          P[i + 1] = q[1];
          P[i + 2] = q[2];
          T[i] = h[0];
          T[i + 1] = h[1];
          T[i + 2] = h[2];
          n++;
        }
      },
      end() {
        g.setDrawRange(0, n);
        if (!n) return;
        for (const a of [pos, tint]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, n * 3);
          a.needsUpdate = true;
        }
      }
    };
  }
  /* fog of war: one small picture of the whole map, W by H squares of size D from (ox, oy), 0 clear to 255 dark, laid
     over everything */
  /* the fog of war's color and strength, set by the mood: a cool blue haze by day, near black at night */
  const VEIL = { col: { value: new THREE.Vector3(0, 0, 0) }, mul: { value: 1 } };
  function veil(W, H, ox, oy, D) {
    const data = new Uint8Array(W * H);
    const t = new THREE.DataTexture(data, W, H, THREE.RedFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    const u = {
      fog: { value: t },
      box: { value: new THREE.Vector4(ox, oy, W * D, H * D) },
      much: { value: .65 },
      col: VEIL.col,
      mul: VEIL.mul
    };

    const mt = new THREE.ShaderMaterial({ name: 'Fog of war', uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vW; void main() { vW = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D fog; uniform vec4 box; uniform float much, mul; uniform vec3 col; varying vec2 vW; void main() { float a = texture2D(fog, (vW - box.xy) / box.zw).r * much * mul; if (a < .004) discard; gl_FragColor = vec4(col, min(a, 1.)); }' });

    return Object.assign(single(new THREE.PlaneGeometry(60000, 60000), mt, 90), {
      data,
      fow: u,
      atlas: t, // so drop() lets go of it
      show(much, moved = true) {
        if (moved) t.needsUpdate = true;
        u.much.value = much;
      }
    });
  }

  function drop(m) {
    for (const i of m.pool) {
      scene.remove(i.obj);
      if (m.kind === 'mesh') for (const me of i.meshes) me.geometry.dispose();
    }
    if (m.geo) m.geo.dispose();
    if (m.atlas) m.atlas.dispose();
    live.delete(m);
  }

  /* ---------- chromas: the pictures of a finished model with other colors (chromas.js) ----------
     chroma(m, { masks: addresses, one for each picture, parts: [{ was, to, dyed }] in the order of the masks }) paints the new pictures once, on the graphics card, and
     returns { ready, maps, dyes, bin() }. Draw with it by putting it on an item as skin. Until it is ready the item keeps its own colors.
     Each part goes from its old color to the new one in OKLab, so light and dark stay as painted. A part without `to` stays as it is */
  const PAINTS = 12;
  const picLoader = new THREE.TextureLoader();
  let easel = null;
  const CHROMA_FS = `uniform sampler2D pic, mask; uniform vec3 was[${PAINTS}], to[${PAINTS}]; uniform float on[${PAINTS}], glow[${PAINTS}]; uniform bool dye; varying vec2 vUv;
vec3 lab(vec3 c) { vec3 q = pow(max(vec3(0.), mat3(.4122214708, .2119034982, .0883024619, .5363325363, .6806995451, .2817188376, .0514459929, .1073969566, .6299787005) * c), vec3(1. / 3.)); return mat3(.2104542553, 1.9779984951, .0259040371, .7936177850, -2.4285922050, .7827717662, -.0040720468, .4505937099, -.8086757660) * q; }
vec3 rgb(vec3 c) { vec3 q = mat3(1., 1., 1., .3963377774, -.1055613458, -.0638541728, .2158037573, -.0894841775, -1.2914855480) * c; q = q * q * q; return mat3(4.0767416621, -1.2684380046, -.0041960863, -3.3077115913, 2.6097574011, -.7034186147, .2309699292, -.3413193965, 1.7076147010) * q; }
void main() { vec4 c = texture2D(pic, vUv); int k = int(texture2D(mask, vUv).r * 10.2 + .5) - 1; gl_FragColor = vec4(c.rgb, 1.); if (k < 0 || k >= ${PAINTS}) return;
  if (dye) { gl_FragColor.g = min(1., c.g * glow[k]); return; }
  if (on[k] < .5) return; vec3 a = lab(was[k]), b = lab(to[k]), p = lab(c.rgb); float l = b.x + (p.x - a.x) * clamp(b.x / a.x, .6, 1.4); if (l > .88) l = .88 + .1 * (1. - exp((.88 - l) * 10.)); l = max(l, .06);
  gl_FragColor.rgb = clamp(rgb(vec3(l, b.yz * min(1.15, l / b.x) + (p.yz - a.yz) * .1)), 0., 1.); }`;
  function paintOver(pic, mask, parts, dye, small) {
    if (!easel) {
      const list = f => Array.from({ length: PAINTS }, f);
      const mat = new THREE.ShaderMaterial({
        name: 'chroma', depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { pic: { value: null }, mask: { value: null }, dye: { value: false }, was: { value: list(() => new THREE.Color()) }, to: { value: list(() => new THREE.Color()) }, on: { value: list(() => 0) }, glow: { value: list(() => 1) } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: CHROMA_FS
      });
      const s = new THREE.Scene();
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      q.frustumCulled = false;
      s.add(q);
      easel = { s, mat, cam: new THREE.Camera() };
    }
    if (!pic) return null; // only asking for the shader
    const U = easel.mat.uniforms;
    const w = Math.max(1, pic.image.width >> small);
    const h = Math.max(1, pic.image.height >> small);
    const out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: pic.magFilter, anisotropy: pic.anisotropy });
    out.texture.wrapS = pic.wrapS;
    out.texture.wrapT = pic.wrapT;
    out.texture.flipY = false;
    out.texture.channel = pic.channel;
    U.pic.value = pic;
    U.mask.value = mask;
    U.dye.value = dye;
    for (let i = 0; i < PAINTS; i++) {
      const p = parts[i];
      U.on.value[i] = p && p.to ? 1 : 0;
      U.glow.value[i] = 1;
      if (!p || !p.to) continue;
      U.was.value[i].set(p.was);
      U.to.value[i].set(p.to);
      const top = c => Math.max(c.r, c.g, c.b);
      if (p.dyed) U.glow.value[i] = top(U.to.value[i]) / top(U.was.value[i]); // how bright it is in the new picture, for the white that comes over it
    }
    const back = renderer.getRenderTarget();
    renderer.setRenderTarget(out);
    renderer.render(easel.s, easel.cam);
    renderer.setRenderTarget(back);
    return out;
  }
  function chroma(m, { masks, parts }) {
    const pics = []; // [picture, its dye mask], in the order of the file
    m.template.traverse(o => {
      if (!o.isMesh) return;
      for (const q of [].concat(SRC.get(o.geometry) || o.material)) {
        if (q.map && !pics.some(p => p[0] === q.map)) pics.push([q.map, q.userData.dye ? q.emissiveMap : null]);
      }
    });
    const made = [];
    const skin = {
      ready: false,
      maps: new Map(),
      list: [], // the same new pictures in the order of the file, for an effect that opened the model itself
      dyes: new Map(),
      bin() {
        skin.ready = false;
        for (const t of made) t.dispose();
      }
    };
    paintOver(null);
    skin.done = Promise.all([renderer.compileAsync(easel.s, easel.cam), ...masks.map(a => picLoader.loadAsync(a))]).then(([, ...ms]) =>
      PF.span('Painting a chroma', () => {
        ms.forEach((mask, i) => {
          if (!pics[i]) return;
          const [pic, dye] = pics[i];
          mask.flipY = false;
          mask.colorSpace = THREE.NoColorSpace;
          mask.minFilter = mask.magFilter = THREE.NearestFilter;
          mask.generateMipmaps = false;
          const a = paintOver(pic, mask, parts, false, 0);
          made.push(a);
          skin.maps.set(pic, a.texture);
          skin.list[i] = a.texture;
          if (dye && parts.some(p => p.dyed && p.to)) {
            const b = paintOver(dye, mask, parts, true, 1);
            made.push(b);
            skin.dyes.set(dye, b.texture);
          }
          mask.dispose();
        });
        skin.ready = true;
      })
    );
    return skin;
  }
  /* puts one on, or takes it off again */
  function wear(inst, skin) {
    for (const me of inst.meshes) {
      for (const q of [].concat(me.material)) {
        const u = q.userData;
        if (!q.map) continue;
        u.map0 ||= q.map;
        q.map = (skin && skin.maps.get(u.map0)) || u.map0;
        if (u.dyeMap) {
          u.dye0 ||= u.dyeMap.value;
          u.dyeMap.value = (skin && skin.dyes.get(u.dye0)) || u.dye0;
        }
      }
    }
  }

  /* the same mesh without the triangles that hang on the bones of a long coat (tail0_0 and on), or nothing if it has none.
     What is left is moved closer to her (FIT in tails.js), the rest of it is shared */
  const SHORT = new WeakMap();
  function shortOf(me) {
    const g = me.geometry;
    if (!me.isSkinnedMesh || !g.index) return null;
    if (SHORT.has(g)) return SHORT.get(g);
    const { skinIndex: J, skinWeight: W } = g.attributes, tail = me.skeleton.bones.map(b => /^tail\d/.test(b.name)), keep = [], I = g.index;
    const hangs = i => { let w = 0; for (let k = 0; k < 4; k++) if (tail[J.getComponent(i, k)]) w += W.getComponent(i, k); return w > .5; };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(hangs)) keep.push(...t); }
    let s = null;
    if (keep.length < I.count) {
      s = new THREE.BufferGeometry();
      for (const k in g.attributes) s.setAttribute(k, g.attributes[k]);
      s.setIndex(keep);
      const P = g.attributes.position, N = g.attributes.normal, p = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = FIT.at(x, y, z), a = FIT.at(x + 1, y, z)[0] - q[0], b = FIT.at(x, y, z + 1)[2] - q[2], v = [N.getX(i) / a, N.getY(i), N.getZ(i) / b], l = Math.hypot(...v) || 1;
        for (let k = 0; k < 3; k++) { p[i * 3 + k] = q[k]; n[i * 3 + k] = v[k] / l; }
      }
      s.setAttribute('position', new THREE.BufferAttribute(p, 3));
      s.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      s.boundingBox = g.boundingBox;
      s.boundingSphere = g.boundingSphere;
    }
    SHORT.set(g, s);
    return s;
  }
  /* the short cape of one copy, made to fit without the long part: its bones go where FIT (tails.js) puts them, and the mesh gets a skeleton that was made that way.
     Gives a list, the cape as it was and the close one: { spots: [bone, place], cape, braid, bones: [mesh, skeleton] } */
  function fitted(inst, obj) {
    obj.updateMatrixWorld(true);
    const gl = obj.children[0].children[0].matrixWorld, back = gl.clone().invert(), own = inst.bones.filter(b => /^cape\d/.test(b.name)), was = new Map(own.map(b => [b, b.matrixWorld.clone()]));
    const to = own.map(b => { const v = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(back); return v.set(...FIT.at(v.x, v.y, v.z)).applyMatrix4(gl); });
    const sets = [{ spots: own.map(b => [b, b.position.clone()]), cape: inst.cape, braid: inst.fro, bones: inst.long.map(([me]) => [me, me.skeleton]) }];
    own.forEach((b, i) => { b.position.copy(b.parent.worldToLocal(to[i])); b.updateMatrixWorld(true); }); // a bone comes after the one it hangs from
    const cape = new Tails(THREE, obj, CLOSE, 'cape');
    sets.push({ spots: own.map(b => [b, b.position.clone()]), cape, braid: inst.by.hair0_0 ? new Hair(THREE, obj, BARE, 'hair', [cape]) : inst.fro,
      bones: inst.long.map(([me]) => { const k = me.skeleton; return [me, new THREE.Skeleton(k.bones, k.bones.map((b, i) => (was.has(b) ? b.matrixWorld.clone().invert().multiply(was.get(b)).multiply(k.boneInverses[i]) : k.boneInverses[i].clone())))]; }) });
    for (const [b, p] of sets[0].spots) b.position.copy(p);
    obj.updateMatrixWorld(true);
    return sets;
  }
  /* takes the long part off, or puts it back */
  function bare(inst, on) {
    if (!inst.long) return;
    const set = inst.sets[on ? 1 : 0];
    for (const [b, p] of set.spots) b.position.copy(p);
    if (!!inst.isBare === on) return;
    inst.isBare = on;
    inst.long.forEach(([me, whole, short], i) => {
      for (const q of me.under ? [me, me.under] : [me]) { // under: what is drawn first while he is see-through
        q.geometry = on ? short : whole;
        q.skeleton = set.bones[i][1];
      }
    });
    (inst.cape = set.cape).reset();
    (inst.fro = set.braid).reset();
    if (!on) inst.skirt.reset();
  }

  /* one copy of a model for each time a frame draws it */
  function instance(m) {
    const obj = m.kind === 'mesh' ? m.template.clone() : cloneRig(m.template);
    const inst = { obj, meshes: [], bones: [], mixer: null, actions: {}, on: [], see: 1 };
    obj.traverse(o => {
      if (o.isBone) inst.bones.push(o);
      if (o.isMesh) {
        inst.meshes.push(o);

        if (m.kind === 'recipe') {
          o.material = matOf(o.material.map, .45);
          if (m.rec.shade && m.rec.shade.metal) Metal.metal(o.material, m.rec.shade.metal);
        } else if (m.kind === 'asset') {
          const src = SRC.get(o.geometry) || o.material;
          o.material = Array.isArray(src) ? src.map(flatOf) : flatOf(src);
        } else {
          o.material = MATS.get(o.geometry);
        }
      }
    });
    /* a model is several meshes on the same bones, and copying it gives each its own set. One set is worked out and sent once */
    const sets = [];
    for (const me of inst.meshes) {
      if (!me.isSkinnedMesh) continue;
      const k = me.skeleton;
      const same = sets.find(q => q.bones.length === k.bones.length && q.bones.every((b, i) => b === k.bones[i] && q.boneInverses[i].equals(k.boneInverses[i])));
      if (same) me.bind(same, me.bindMatrix);
      else sets.push(k);
    }
    /* everything in it, parents first, and the meshes that go into a pass (one inside another comes along by itself) */
    inst.nodes = [];
    obj.traverse(o => o !== obj && inst.nodes.push(o));
    inst.tops = inst.meshes.filter(o => {
      for (let p = o.parent; p; p = p.parent) if (p.isMesh) return false;
      return true;
    });
    if (m.kind === 'mesh') {
      inst.balls = inst.tops.map(() => new THREE.Sphere());
      for (const o of inst.tops) o.look = lookOf(m, o);
      for (const o of inst.nodes) o.updateMatrix();
    }
    if (m.kind === 'recipe') {
      const sk = inst.meshes[0].skeleton;
      inst.bones = sk.bones;
    }

    if (m.kind === 'asset' && m.clips.length) {
      inst.mixer = new THREE.AnimationMixer(obj);
      for (const c of m.clips) {
        const a = inst.mixer.clipAction(c);
        a.play();
        a.setEffectiveWeight(0);
        a.enabled = false;
        inst.actions[c.name] = a;
      }
    }

    const by = {};
    for (const b of inst.bones) by[b.name] = b;
    inst.by = by;
    if (by.Tail01) for (const q of inst.meshes) if (q.isSkinnedMesh) for (const o of [].concat(q.material)) tipped(q, o);
    if (by.froTop) inst.fro = new Fro(THREE, obj);
    if (by.snorkel0) inst.fro = new Dangle(THREE, obj, 'snorkel');
    if (by.tail0_0) inst.fro = new Tails(THREE, obj);
    if (by.cape0_0) inst.cape = new Tails(THREE, obj, CAPE, 'cape');
    if (by.hair0_0) {
      if (by.tail0_0) inst.skirt = inst.fro; // loose hair and a loose skirt, like Drunk
      inst.fro = new Hair(THREE, obj, by.cape0_0 ? BRAID : {}, 'hair', inst.cape && [inst.skirt, inst.cape]); // a braid lies on a cape and goes with it
    }
    /* without the long part of a cape (bare): another list of triangles, and the braid lies on the short cape and then on her back. Crow */
    if (by.tail0_0 && by.cape0_0) {
      inst.long = inst.meshes.map(me => [me, me.geometry, shortOf(me)]).filter(q => q[2]);
      inst.sets = fitted(inst, obj);
    }
    if (by.cord0_0) inst.cord = new Hair(THREE, obj, CORD, 'cord', inst.skirt); // the ends of a rope belt
    if (by.wheat0_0) inst.wheat = new Hair(THREE, obj, WHEAT, 'wheat'); // the stalk in somebody's mouth
    if (by.case && by.lid) inst.lid = new Lid(THREE, obj);
    if (by.eyeL && by.eyeR) {
      inst.eyes = {
        mesh: inst.meshes.find(q => q.morphTargetDictionary),
        L: by.eyeL,
        R: by.eyeR,
        rest: { L: restOf(by.eyeL), R: restOf(by.eyeR) }
      };
    }
    inst.cloth = ['scarfA', 'scarfB', 'scarfC', 'scarfD']
      .map(t => {
        const c = [];
        while (by[t + c.length]) c.push(by[t + c.length]);
        return c;
      })
      .filter(c => c.length > 2)
      .map(bones => ({ bones, rest: bones.map(b => ({ q: b.quaternion.clone(), p: b.position.clone() })), p: null }));

    hold(obj);
    m.pool.push(inst);
    return inst;
  }
  /* where everything in one copy is now. The parts of a plain mesh never move in it, so a copy that did not move is done at once */
  /* an item that sits on a bone of another one, like the crow on Crow's hat: on: { it: that item, earlier in the list, bone, at: the spot and turn: how it is turned
     (a quaternion), both seen from the bone, far: [x, y, z] how far it still is from there, loose: 1 it turns the way its own face and roll say, 0 with the bone }.
     It is worked out after the other one has its pose, so it never trails behind. Gives its turn, and its place goes on the item */
  const SEAT = { p: new THREE.Vector3(), q: new THREE.Quaternion(), r: new THREE.Quaternion(), s: new THREE.Vector3(), back: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))).invert() };
  function seated(it) {
    const o = it.on, to = o.it.instPic === solid.pic && o.it.inst, b = to && to.by[o.bone];
    if (!b) return null;
    if (to.done !== solid.pic) settle(to);
    b.matrixWorld.decompose(SEAT.p, SEAT.q, SEAT.s);
    SEAT.p.fromArray(o.at).applyMatrix4(b.matrixWorld);
    [it.x, it.y, it.z] = SEAT.p.toArray().map((v, i) => v + (o.far ? o.far[i] : 0));
    return SEAT.q.multiply(SEAT.r.fromArray(o.turn)).multiply(SEAT.back);
  }
  function settle(inst) {
    const obj = inst.obj;
    inst.done = solid.pic;
    obj.updateMatrix();
    if (inst.balls) {
      if (inst.set && obj.matrixWorld.equals(obj.matrix)) return;
      inst.set = true;
      obj.matrixWorld.copy(obj.matrix);
      for (const o of inst.nodes) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      for (let i = 0; i < inst.balls.length; i++) {
        const me = inst.tops[i];
        const g = me.geometry;
        if (me.frustumCulled && !g.boundingSphere) g.computeBoundingSphere();
        if (g.boundingSphere) inst.balls[i].copy(g.boundingSphere).applyMatrix4(me.matrixWorld);
      }
      return;
    }
    obj.matrixWorld.copy(obj.matrix);
    for (const o of inst.nodes) {
      o.updateMatrix();
      o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      if (o.isSkinnedMesh) o.bindMatrixInverse.copy(o.matrixWorld).invert();
    }
  }
  /* the part of the screen a mesh can be in, from -1 to 1. Null: behind the camera or right in front of it */
  const rectOf = (ball, out) => {
    BV.copy(ball.center).applyMatrix4(camera.matrixWorldInverse);
    const r = ball.radius;
    const d = -BV.z;
    const a = d - r;
    if (a < camera.near) return null;
    const t = Math.tan((camera.fov * RAD) / 2);
    const z = d + r;
    const w = t * camera.aspect;
    out[0] = (BV.x - r) / ((BV.x < r ? a : z) * w);
    out[1] = (BV.y - r) / ((BV.y < r ? a : z) * t);
    out[2] = (BV.x + r) / ((BV.x > -r ? a : z) * w);
    out[3] = (BV.y + r) / ((BV.y > -r ? a : z) * t);
    return out;
  };
  const R4 = [0, 0, 0, 0];
  /* does a mesh reach into one of these boxes on the screen? They are a bit larger here, for the width of the line */
  const inBoxes = (ball, list, px, py) => {
    const r = rectOf(ball, R4);
    if (!r) return true;
    for (const b of list) if (b[0] < r[2] + px && b[2] > r[0] - px && b[1] < r[3] + py && b[3] > r[1] - py) return true;
    return false;
  };
  /* ---------- many small things in one go. A fight has a hundred cards, sparks and chips, and three.js takes longer to get one ready than the graphics card to draw it.
     So those that look alike are copied into one list of triangles, already in place, and drawn together. The picture stays the same:
     solid ones can go in any order, light that is added too, and see through ones only together when they are neighbours, far to near */
  const SMALL = 600; // corners. Anything bigger is better off by itself
  const WIDE = 8; // numbers for a corner: place 3, picture spot 2, colour 3
  const heap = { n: 0, room: 0, used: 0, buf: null, at: null, all: [] };
  const roomy = n => {
    if (n <= heap.room) return;
    let room = heap.room || 8192;
    while (room < n) room *= 2;
    const old = heap.buf;
    heap.room = room;
    heap.buf = new THREE.InterleavedBuffer(new Float32Array(room * WIDE), WIDE).setUsage(THREE.DynamicDrawUsage);
    if (old) heap.buf.array.set(old.array);
    const part = (k, at) => new THREE.InterleavedBufferAttribute(heap.buf, k, at);
    heap.at = { position: part(3, 0), uv: part(2, 3), color: part(3, 5) };
    heap.at.normal = heap.at.position; // nobody reads it, but without one three.js would want another shader
    for (const q of heap.all) {
      const { start, count } = q.geometry.drawRange;
      q.geometry.dispose();
      dress(q);
      q.geometry.setDrawRange(start, count);
    }
  };
  const dress = q => {
    q.geometry = new THREE.BufferGeometry();
    for (const k in heap.at) q.geometry.setAttribute(k, heap.at[k]);
  };
  const plain = (a, k) => a && a.isBufferAttribute && !a.isInterleavedBufferAttribute && a.itemSize === k && a.array instanceof Float32Array;
  const smallOf = g => {
    const a = g.attributes;
    g.small = !g.index && !g.groups.length && g.drawRange.count === Infinity && plain(a.position, 3) && plain(a.uv, 2) && plain(a.color, 3) && a.position.count <= SMALL ? a.position.count : 0;
    return g.small;
  };
  /* flashing, glowing, dyed or dimmed right now: then it looks like nobody else */
  const dressed = q => {
    const c = COAT.get(q);
    return HIT.get(q).value > 0 || c.rShine.value.w > 0 || c.rDye.value.w > 0 || c.rDim.value > 0;
  };
  /* what may go together with others: the name of its look, or nothing. Asked once for a copy */
  const lookOf = (m, me) => {
    const k = me.frustumCulled && smallOf(me.geometry) && LIKE.get(me.material);
    return k ? k + (m.cut ? ' cut' : '') + (m.soft ? ' soft' : '') + (m.base ? ' base' : '') : '';
  };
  /* some meshes that look alike as one mesh */
  function together(list) {
    if (list.length === 1) return list[0];
    let n = 0;
    for (const me of list) n += me.geometry.small;
    roomy(heap.n + n);
    let q = heap.all[heap.used];
    if (!q) {
      q = new THREE.Mesh(undefined, list[0].material);
      q.frustumCulled = false;
      dress(q);
      heap.all.push(q);
    }
    heap.used++;
    q.dark = null;
    q.low = list[0].low;
    q.material = list[0].material;
    q.renderOrder = list[0].renderOrder;
    q.geometry.setDrawRange(heap.n, n);
    const A = heap.buf.array;
    let i = heap.n * WIDE;
    for (const me of list) {
      const { position, uv, color } = me.geometry.attributes;
      const P = position.array;
      const U = uv.array;
      const C = color.array;
      const e = me.matrixWorld.elements;
      const [a, b, c, , d, f, g, , h, j, k, , x, y, z] = e;
      for (let v = 0, p = 0, t = 0; v < me.geometry.small; v++, p += 3, t += 2, i += WIDE) {
        const px = P[p];
        const py = P[p + 1];
        const pz = P[p + 2];
        A[i] = a * px + d * py + h * pz + x;
        A[i + 1] = b * px + f * py + j * pz + y;
        A[i + 2] = c * px + g * py + k * pz + z;
        A[i + 3] = U[t];
        A[i + 4] = U[t + 1];
        A[i + 5] = C[p];
        A[i + 6] = C[p + 1];
        A[i + 7] = C[p + 2];
      }
    }
    heap.n += n;
    return q;
  }
  const D4 = new THREE.Vector4();
  /* how far away a mesh is, as three.js measures it: its middle, in depth */
  function deepOf(me, ball) {
    if (ball) {
      D4.copy(ball.center);
    } else if (me.isSkinnedMesh && !me.material.transparent) {
      D4.setFromMatrixPosition(me.matrixWorld); // solid: the order changes nothing
    } else {
      const o = me.isSkinnedMesh ? me : me.geometry;
      if (!o.boundingSphere) o.computeBoundingSphere();
      D4.copy(o.boundingSphere.center).applyMatrix4(me.matrixWorld);
    }
    D4.w = 1;
    me.deep = D4.applyMatrix4(PV).z;
  }
  /* three.js sorts by the same things (its painterSort): solid ones by material and near to far, see through ones far to near */
  const bySolid = (a, b) => a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.deep - b.deep || a.id - b.id;
  const byGlass = (a, b) => a.renderOrder - b.renderOrder || b.deep - a.deep || a.id - b.id;
  const free = []; // the visible ones in `loose`
  const solids = [];
  const glass = [];
  const piles = new Map(); // solid ones, by look
  /* see through things, far to near. One may join others that look like it further back in the order only if nothing in between
     touches it on the screen, or if both are only light that is added: then the order makes no difference */
  let bins = [];
  const spill = out => {
    for (const b of bins) out.push(together(b.list));
    bins = [];
  };
  const touch = (list, r) => {
    for (const me of list) {
      const q = me.rect;
      if (!q || !r || (q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return true;
    }
    return false;
  };
  /* everything that shows, in the order it is drawn in, the small things together */
  function gather(out) {
    heap.n = heap.used = 0;
    piles.clear();
    glass.sort(byGlass);
    let order = 0;
    for (const me of glass) {
      const glow = me.material.blending === THREE.AdditiveBlending && !me.material.depthWrite;
      if (me.renderOrder !== order) spill(out);
      order = me.renderOrder;
      let k = bins.length - 1;
      if (me.like) {
        while (k >= 0 && bins[k].like !== me.like && ((glow && bins[k].glow) || !touch(bins[k].list, me.rect))) k--;
        if (k >= 0 && bins[k].like !== me.like) k = -1;
      } else {
        k = -1;
      }
      if (k >= 0) bins[k].list.push(me);
      else bins.push({ like: me.like, glow, list: [me] });
    }
    spill(out);
    glass.length = 0;
    let n = 0;
    for (const me of solids) {
      const l = me.like && piles.get(me.like);
      if (l) l.push(me);
      else if (me.like) piles.set(me.like, [me]);
      else solids[n++] = me;
    }
    solids.length = n;
    for (const l of piles.values()) {
      const q = together(l);
      if (q !== l[0]) {
        q.deep = l[0].deep;
        if (!l[0].softId) q.dark = idMat(0, 0, l[0].cutId, q); // what it is in the numbered picture
        for (const me of l) me.gone = solid.pic;
      }
      solids.push(q);
    }
    piles.clear();
    solids.sort(bySolid);
    for (const me of solids) out.push(me);
    solids.length = 0;
    if (heap.n) {
      heap.buf.clearUpdateRanges();
      heap.buf.addUpdateRange(0, heap.n * WIDE);
      heap.buf.needsUpdate = true;
    }
  }
  /* cloth strips (bones called scarfA0, scarfA1 and so on): a line of points that falls, drags behind and swings. Runs
     after the clip, so it works with every clip */
  const A3 = new THREE.Vector3();
  const B3 = new THREE.Vector3();
  const PQ = new THREE.Quaternion();
  const WQ = new THREE.Quaternion();
  const DQ = new THREE.Quaternion();
  const S3 = new THREE.Vector3();
  const TO = new THREE.Vector3();
  const down = b => {
    b.updateMatrix();
    b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
  };

  function cloth(inst, it) {
    const now = clock;
    const dt = Math.min(.04, Math.max(0, now - (inst.clothT ?? now - .016)));
    inst.clothT = now;

    const bx = Math.sin(it.face || 0);
    const by = -Math.cos(it.face || 0); // straight behind him
    for (const [k, c] of inst.cloth.entries()) {
      const n = c.bones.length;
      for (let i = 0; i < n; i++) {
        c.bones[i].quaternion.copy(c.rest[i].q);
        c.bones[i].position.copy(c.rest[i].p);
        down(c.bones[i]);
      }

      const hang = c.hang || (c.hang = c.bones.map(() => new THREE.Vector3()));
      c.bones.forEach((b, i) => hang[i].setFromMatrixPosition(b.matrixWorld));
      if (!c.p) {
        c.p = hang.map(v => v.clone());
        c.o = hang.map(v => v.clone());
        c.len = hang.map((v, i) => (i ? v.distanceTo(hang[i - 1]) : 0));
        c.size = S3.setFromMatrixScale(c.bones[0].matrixWorld).x;
      }

      // a blink pulls it along
      const size = Math.max(.02, S3.setFromMatrixScale(c.bones[0].matrixWorld).x / c.size);
      const jump = A3.copy(hang[0]).sub(c.p[0]);
      if (jump.length() > 120) {
        for (let i = 0; i < n; i++) {
          c.p[i].addScaledVector(jump, .8);
          c.o[i].addScaledVector(jump, .8);
        }
      } else if (Math.abs(jump.z) > 4) {
        for (let i = 1; i < n; i++) {
          // a jump too, or it would stand straight up when he lands
          c.p[i].z += jump.z * .75;
          c.o[i].z += jump.z * .75;
        }
      }
      const steps = dt > 0 ? Math.max(1, Math.round(dt / .008)) : 0; // paused: nothing moves
      const h = steps ? dt / steps : 0;
      /* o is where a point was one step ago, so the way from o to p is its speed. When steps get longer or shorter,
         that way has to as well, or the scarf speeds up with the frame rate */
      const other = steps && c.h ? h / c.h : 1;
      if (steps) c.h = h;
      const p0 = c.p[0].clone();
      for (let s = 1; s <= steps; s++) {
        c.p[0].lerpVectors(p0, hang[0], s / steps);
        const keep = Math.exp(-3.2 * h) * (s === 1 ? other : 1);

        for (let i = 1; i < n; i++) {
          const p = c.p[i];
          const o = c.o[i];
          const w = i / n;
          const gust = Math.sin(now * 2.1 + i * .9 + k * 2) * .6 + Math.sin(now * 5.3 + i * 1.6 + k) * .4;
          A3.copy(p).sub(o).multiplyScalar(keep);
          o.copy(p);
          p.add(A3);
          p.z -= 620 * h * h;
          const push = (150 + 170 * gust) * w * h * h;
          p.x += bx * push + by * push * gust * .5;
          p.y += by * push - bx * push * gust * .5;
        }

        for (let r = 0; r < 4; r++) {
          for (let i = 1; i < n; i++) {
            const p = c.p[i];
            const q = c.p[i - 1];
            const d = A3.copy(p).sub(q);
            const l = d.length() || 1;
            const f = (l - c.len[i] * size) / l;
            if (i === 1) {
              p.addScaledVector(d, -f);
            } else {
              p.addScaledVector(d, -f * .5);
              q.addScaledVector(d, f * .5);
            }

            const back = (p.x - c.p[0].x) * bx + (p.y - c.p[0].y) * by;
            const min = 1.5 * i;
            if (back < min) {
              p.x += bx * (min - back);
              p.y += by * (min - back);
            }
            if (p.z < 4) p.z = 4;
          }
        }
      }

      for (let i = 0; i + 1 < n; i++) {
        const b = c.bones[i];
        const k = c.bones[i + 1];
        down(b);
        down(k);
        A3.setFromMatrixPosition(b.matrixWorld);
        B3.setFromMatrixPosition(k.matrixWorld).sub(A3).normalize();
        TO.copy(c.p[i + 1])
          .sub(c.p[i])
          .normalize();
        DQ.setFromUnitVectors(B3, TO);
        b.parent.matrixWorld.decompose(A3, PQ, S3);
        b.matrixWorld.decompose(A3, WQ, S3);
        WQ.premultiply(DQ);
        b.quaternion.copy(PQ.invert().multiply(WQ));
      }
    }
    for (const c of inst.cloth) c.bones[0].updateMatrixWorld(true);
  }

  const flatOf = s => {
    if (s.userData.spirit) return s.userData.spirit === 'shape' ? shapeOnly : spirit(THREE, s.userData.spirit, s.map); // a weapon made of light, spirit.js
    const f = new THREE.MeshBasicMaterial({
      map: s.map || null,
      color: s.color ? s.color.clone() : 0xffffff,
      vertexColors: !!s.vertexColors,
      transparent: s.transparent,
      alphaTest: s.alphaTest,
      side: s.side
    });
    if (s.userData.dye && s.map && s.emissiveMap) {
      f.defines = { DYE_MASK: '' };
      const d = (f.userData.dyeMap = { value: s.emissiveMap }); // a chroma puts its own here
      f.onBeforeCompile = sh => { sh.uniforms.rDyeMap = d; };
    }
    mooded(f, .45);
    return s.userData.suit ? suited(f, s.userData.suit) : f;
  };
  /* eyes made by prep (bones eyeL and eyeR, and shapes to blend to). it.eyes: { any shape: 0 to 1, open, size, width,
     height: 1 is as made, turn: degrees, + raises the outer end, apart, up: game units along the face. L, R: the same
     for one eye only, on top }. Runs after the clip, so it works with every clip */
  const restOf = b => ({ p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() });
  const EV = new THREE.Vector3();
  const EQ = new THREE.Quaternion();
  const OUT = new THREE.Vector3(0, 0, 1);
  function eyes(inst, m, e) {
    const E = inst.eyes;
    const M = E.mesh;
    if (M) {
      for (const k in M.morphTargetDictionary) {
        M.morphTargetInfluences[M.morphTargetDictionary[k]] = e[k] || 0;
      }
    }

    for (const [k, sg] of [['L', 1], ['R', -1]]) {
      const b = E[k];
      const r = E.rest[k];
      const o = e[k] || {};
      const mul = n => (e[n] ?? 1) * (o[n] ?? 1);
      const add = n => (e[n] || 0) + (o[n] || 0);
      const u = m.unit;
      b.quaternion.copy(r.q).multiply(EQ.setFromAxisAngle(OUT, add('turn') * sg * RAD));
      b.position.copy(r.p).add(EV.set((add('apart') * sg) / u, add('up') / u, 0).applyQuaternion(r.q));
      b.scale.set(
        r.s.x * mul('size') * mul('width'),
        r.s.y * mul('size') * mul('height') * Math.max(.04, mul('open')),
        r.s.z
      );
    }
  }
  const ZERO = [0, 0, 0, 0, 0, 0];
  const NOEYES = {};

  // a seventh number makes that bone, and all that hangs on it, bigger
  function pose(inst, m, P) {
    inst.bones.forEach((b, i) => {
      const k = P[b.name] || ZERO;
      const l = m.bones[i].local;
      b.position.set(l[0] + k[3], l[1] + k[4], l[2] + k[5]);
      b.rotation.set(k[0] * RAD, k[1] * RAD, k[2] * RAD, 'ZYX');
      b.scale.setScalar(k[6] || 1);
    });
  }

  /* over: { clip, t, k, legs }: a second move on top of the first, k of it. Her hips and legs take legs of that, so she can draw a pistol
     while she runs. Read straight from the move, without the mixer, so the move below stays as it is */
  const LEGS = /^(hips|leg|shin|foot|toe)/;
  function layOver(inst, o) {
    const x = inst.actions[o.clip];
    if (!x) return;
    const l = ((inst.lays ||= {})[o.clip] ||= x.getClip().tracks.map(t => {
      const i = t.name.lastIndexOf('.'), b = inst.by[t.name.slice(0, i)], how = t.name.slice(i + 1);
      return b && (how === 'quaternion' || (how === 'position' && b.name === 'hips')) ? { b, how, legs: LEGS.test(b.name), at: t.createInterpolant() } : null;
    }).filter(Boolean));
    inst.overed = [...new Set(l.map(q => q.b))].map(b => [b, b.position.clone(), b.quaternion.clone()]);
    for (const { b, how, legs, at } of l) {
      const w = o.k * (legs ? o.legs : 1), v = at.evaluate(Math.min(o.t, x.getClip().duration - .001));
      if (w <= 0) continue;
      if (how === 'position') b.position.lerp(LAYP.fromArray(v), w);
      else b.quaternion.slerp(LAYQ.fromArray(v), w);
    }
  }
  const LAYP = new THREE.Vector3(), LAYQ = new THREE.Quaternion();
  function play(inst, a) {
    const use = (name, t, w) => {
      const x = inst.actions[name];
      if (!x || w <= 0) return;
      x.enabled = true;
      x.setEffectiveWeight(w);
      inst.on.push(x);
      x.time = ((t % x.getClip().duration) + x.getClip().duration) % x.getClip().duration;
    };
    const none = () => {
      for (const x of inst.on) {
        x.setEffectiveWeight(0);
        x.enabled = false; // or the mixer asks each move of his in every picture
      }
      inst.on.length = 0;
    };
    /* calm: { from, k, re }: the bones whose names match re are pulled k of the way toward the first pose of the move
       from. Ike walks with his swagger, arms toned down */
    /* calm.pin: a bone (the hips) kept where the first pose of from has it, front to back and side to side, so a move
       that walks forward by itself walks in place. It still bobs up and down */
    /* the mixer leaves a bone alone when its move has the same pose as in the picture before (paused, or a copy of him held still).
       What calm changed has to be taken out first then, or it is added again in every picture and the hips fly away */
    if (inst.calmed) for (const [b, p, q] of inst.calmed) b.position.copy(p), b.quaternion.copy(q);
    inst.calmed = null;
    if (inst.overed) for (const [b, p, q] of inst.overed) b.position.copy(p), b.quaternion.copy(q);
    inst.overed = null;
    const C =
      a.calm &&
      inst.actions[a.calm.from] &&
      (inst.calm ||
        (none(),
        use(a.calm.from, 0, 1),
        inst.mixer.update(0),
        (inst.calm = inst.bones.filter(b => a.calm.re.test(b.name)).map(b => [b, b.quaternion.clone()])),
        (inst.calmPin = inst.bones.filter(b => b.name === a.calm.pin).map(b => [b, b.position.clone()])),
        inst.calm));

    /* take out only the walk's own drift: its share r of the pose moves from where the walk has the hips to p. Pulling
       the blended spot r of the way left a lurch while the walk faded into the idle */
    none();
    const k = a.from ? Math.min(1, Math.max(0, a.k ?? 1)) : 1;
    /* a move that fades into itself, like her next shot while the last one is not over, needs to be there twice. With one the rest of
       the weight went to how the model was made, so the arms jumped out to the sides for a moment */
    const again = k < 1 && a.from && a.from.clip === a.clip && inst.actions[a.clip];
    if (again && !inst.actions['2 ' + a.clip]) {
      const x = (inst.actions['2 ' + a.clip] = inst.mixer.clipAction(again.getClip().clone()));
      x.play();
      x.enabled = false;
    }
    if (a.from) use((again ? '2 ' : '') + a.from.clip, a.from.t, 1 - k);
    use(a.clip, a.t, k);
    inst.mixer.update(0);
    if (C) {
      const raw = (inst.calmRaw ||= [...new Set([...C, ...(inst.calmPin || [])].map(q => q[0]))].map(b => [b, b.position.clone(), b.quaternion.clone()]));
      for (const [b, p, q] of raw) p.copy(b.position), q.copy(b.quaternion);
      inst.calmed = raw;
      const r = a.calm.clip
        ? (a.clip === a.calm.clip ? k : 0) + (a.from && a.from.clip === a.calm.clip ? 1 - k : 0)
        : k;
      /* how much of the pose is the calmed move */
      for (const [b, q] of C) b.quaternion.slerp(q, a.calm.k * r);
      for (const [b, p] of inst.calmPin || []) {
        const run = a.calm.clip && inst.actions[a.calm.clip];
        const pt = inst.pinT || (inst.pinT = {});
        if (run && !(a.calm.clip in pt)) {
          const tk = run.getClip().tracks.find(t => t.name === b.name + '.position');
          pt[a.calm.clip] = tk ? tk.createInterpolant() : null;
        }
        const w = run && pt[a.calm.clip] ? pt[a.calm.clip].evaluate(run.time) : null;

        if (w) {
          b.position.x += (p.x - w[0]) * r;
          b.position.z += (p.z - w[2]) * r;
        } else {
          b.position.x += (p.x - b.position.x) * r;
          b.position.z += (p.z - b.position.z) * r;
        }
      }
    }

    if (a.over && a.over.k > 0) layOver(inst, a.over);

    for (const b of inst.hid || []) b.scale.setScalar(1);
    bare(inst, !!a.hide && a.hide.includes('long cape')); // not a bone
    inst.hid = a.hide ? inst.bones.filter(b => a.hide.includes(b.name)) : null;
    for (const b of inst.hid || [])
      b.scale.setScalar(
        .001
      ); /* hide: bones shrunk to nothing, like Ike's sheath while his katana is out. Bones without keys keep their scale, so they are set back first */
  }

  /* every corner of a model in one held pose: f(how far forward, how high), in game units from the spot he stands on.
     how: { clip } the first picture of a move, or { pose } for a model built in code. Slow, so once for each model */
  function corners(m, how, f) {
    const inst = m.pool[0] || instance(m);
    const obj = inst.obj;
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    obj.scale.set(1, 1, 1);
    if (m.kind === 'recipe') pose(inst, m, how.pose || {});
    else if (inst.mixer && inst.actions[how.clip]) {
      letGo(inst);
      loosen(inst); // or what he holds is put back later to how it was before this
      play(inst, { clip: how.clip, t: 0 });
    }
    settle(inst);
    inst.done = null; // the next picture puts him back where he belongs
    for (const me of inst.meshes) {
      const n = me.geometry.attributes.position.count;
      for (let i = 0; i < n; i += 2) {
        me.getVertexPosition(i, A3).applyMatrix4(me.matrixWorld);
        f(A3.y, A3.z);
      }
    }
  }

  /* a light in this picture: ask again every picture for as long as it should shine. x, y, z where, r how far it reaches, color, power 1 is a normal lamp.
     Only the ground, houses and characters take it. When more than 8 shine, the ones that matter least are left out: weak, small or far from the middle of the picture */
  let lamps = [];
  let lampOf = new Map();
  const light = q => {
    if (q.power > 0 && q.r > 0) lamps.push(q);
  };
  function lighting(tg) {
    if (!lamps.length) {
      LU.lMany.value = 0;
      return;
    }
    if (lamps.length > LIGHTS) {
      for (const q of lamps) {
        q.rank = (q.power * q.r) / (600 + Math.max(0, Math.hypot(q.x - tg[0], q.y - tg[1]) - q.r));
      }
      lamps.sort((a, b) => b.rank - a.rank);
      lamps.length = LIGHTS;
    }

    lamps.forEach((q, i) => {
      let c = lampOf.get(q.color);
      if (!c) {
        if (lampOf.size > 200) lampOf.clear();
        lampOf.set(q.color, (c = lin(hex(q.color || '#ffffff'))));
      }
      LDATA.set([q.x, q.y, q.z ?? 60, q.r, c[0] * q.power, c[1] * q.power, c[2] * q.power, 0], i * 8);
    });

    LU.lData.value.needsUpdate = true;
    LU.lMany.value = lamps.length;
    lamps = [];
  }

  /* see: how much of a model shows, 0 to 1, for someone invisible. Its shape is laid down first, so only the nearest
     side shows and not his insides */
  const shapeOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  function ghost(inst, see) {
    const on = see < 1;
    for (const me of inst.meshes) {
      if (me.userData.spirit) { // see-through already, it has its own number for this
        if (me.material.uniforms) me.material.uniforms.uSee.value = see;
        continue;
      }
      for (const q of [].concat(me.material)) {
        if (!q.ghost0) q.ghost0 = [q.blending, me.renderOrder];
        q.blending = on ? THREE.CustomBlending : q.ghost0[0];
        if (on) {
          q.blendSrc = THREE.ConstantAlphaFactor;
          q.blendDst = THREE.OneMinusConstantAlphaFactor;
          q.blendAlpha = see;
        }
        me.renderOrder = on ? 5.5 : q.ghost0[1];
      }

      if (on && !me.under) {
        const c = (me.under = me.clone(false));
        c.material = shapeOnly;
        if (me.isSkinnedMesh) c.bind(me.skeleton, me.bindMatrix);
        c.renderOrder = 5.4;
        c.onBeforeRender = () => {};
        me.parent.add(c);
        inst.nodes.push(c);
        inst.tops.push(c);
        if (inst.balls) inst.balls.push(new THREE.Sphere()); // one for each in tops
        inst.done = 0; // it has no place yet
        inst.set = false;
      }
      if (me.under) me.under.visible = on;
    }
  }

  /* limp: a dead body lying on its back. Arms fall to the sides, legs lie nearly straight and the head rolls over, whatever the
     move it stopped in had them do. Works on every model with the bones armL, foreL, handL, legL and so on. The bones are put
     back before the next move, because a mixer does not write a pose it thinks is still there. Each: bone, the bone it points
     at, and the way it points: to their left, forward, up */
  const SLACK = [
    ['armL', 'foreL', .8, .05, -.6], ['foreL', 'handL', .62, .1, -.78],
    ['armR', 'foreR', -.95, .05, .1], ['foreR', 'handR', -.55, .1, .83],
    ['legL', 'shinL', .22, .1, -1], ['shinL', 'footL', .1, -.05, -1],
    ['legR', 'shinR', -.38, .3, -.9], ['shinR', 'footR', -.02, -.28, -1],
    /* Goro, who lies on his side: legs stretched out, the tail flat behind him */
    ['L_Thigh', 'L_Calf', .1, -.75, -.8], ['L_Calf', 'L_Foot', 0, -.5, -1], ['R_Thigh', 'R_Calf', 0, -.2, -1], ['R_Calf', 'R_Foot', 0, -.75, -.7],
    ['L_Upperarm', 'L_Forearm', .1, .7, -.8], ['L_Forearm', 'L_Hand', 0, .45, -1], ['R_Upperarm', 'R_Forearm', 0, .2, -1], ['R_Forearm', 'R_Hand', 0, .8, -.6],
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ['Tail0' + i, i < 9 ? 'Tail0' + (i + 1) : 'Tail10', .06, -1, -.55 + i * .13])
  ];
  const SQ = new THREE.Quaternion(), SQ2 = new THREE.Quaternion(), SQ3 = new THREE.Quaternion(), SV0 = new THREE.Vector3(), SV1 = new THREE.Vector3(), SV2 = new THREE.Vector3();
  function slacken(inst, it) {
    const obj = inst.obj, k = Math.min(1, it.limp);
    inst.limp = [];
    obj.updateMatrixWorld(true);
    /* turns a bone by q, given in the world */
    const twist = (b, q) => {
      inst.limp.push([b, b.quaternion.clone()]);
      b.getWorldQuaternion(SQ2).premultiply(q);
      b.quaternion.copy(b.parent.getWorldQuaternion(SQ3).invert().multiply(SQ2));
      b.updateMatrixWorld(true);
    };
    for (const [n, to, l, f, u] of SLACK) {
      const b = inst.by[n], c = inst.by[to];
      if (!b || !c) continue;
      SV0.setFromMatrixPosition(b.matrixWorld);
      SV1.setFromMatrixPosition(c.matrixWorld).sub(SV0).normalize();
      SV2.set(-l, f, u).normalize().applyQuaternion(obj.quaternion); // a model looks along +y, its left is -x
      SQ.setFromUnitVectors(SV1, SV2);
      twist(b, SQ3.identity().slerp(SQ, k).clone());
    }
    const h = inst.by.head;
    if (h) twist(h, new THREE.Quaternion().setFromAxisAngle(SV1.set(0, 0, 1).applyQuaternion(obj.quaternion), .7 * k));
    inst.done = 0;
  }

  const LEAN = new THREE.Quaternion();
  const LAX = new THREE.Vector3();
  let last = null,
    clock = 0;
  idView.background = new THREE.Color(0, 0, 0);
  const FR = new THREE.Frustum();
  const PV = new THREE.Matrix4();
  /* o.time: the game's clock in seconds, so pause and slow motion reach smog, scarves and hair too */
  /* dry: nothing is drawn, the shaders this picture would use are asked for instead. How many are still on their way: unready() */
  let dry = false;
  const seen = { traverse: f => view.traverseVisible(f), traverseVisible() {} };
  const render = (s, c) => (dry ? renderer.compile(s === view ? seen : s, c, s) : renderer.render(s, c));
  /* a list that is already in order */
  const inOrder = (s, c) => {
    renderer.sortObjects = false;
    render(s, c);
    renderer.sortObjects = true;
  };
  const unready = () => renderer.info.programs.reduce((n, p) => n + !p.isReady(), 0);
  /* asks for the shaders of one model, and tells when they are there */
  const ask = m => renderer.compileAsync({ traverse: f => m.template.traverse(f), traverseVisible() {} }, camera, scene);
  /* what is hidden now but will be drawn some day: asks for one shader that is not there yet, and says if there was one */
  let rest = null;
  function askOne() {
    if (!rest) {
      rest = [];
      scene.traverse(q => q.isMesh && rest.push(q));
      for (const m of live) m.template?.traverse(q => q.isMesh && rest.push(q));
    }
    const had = renderer.info.programs.length;
    while (rest.length) {
      const q = rest.pop();
      renderer.compile({ traverse: f => f(q), traverseVisible() {} }, camera, scene);
      if (renderer.info.programs.length > had) return true;
    }
    return false;
  }

  function frame(o) {
    PF.in('Placing everyone');
    clock = o.time || 0;
    SPIRIT.uT.value = clock;
    lighting(o.cam.target);
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (
      // rounded down, as setSize does it. Otherwise it would start over in every picture when Windows is set to 125%
      renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(H * renderer.getPixelRatio())
    ) {
      renderer.setSize(W, H, false);
    }

    const c = o.cam;
    const tg = c.target;
    const cp = Math.cos(c.pitch);
    camera.fov = c.fov || 40;
    camera.aspect = W / H;
    camera.near = Math.max(2, c.dist / 80);
    camera.position.set(
      tg[0] - Math.sin(c.yaw) * cp * c.dist,
      tg[1] - Math.cos(c.yaw) * cp * c.dist,
      tg[2] + Math.sin(c.pitch) * c.dist
    );
    camera.lookAt(tg[0], tg[1], tg[2]);
    camera.updateProjectionMatrix();
    /* mood = { time: 0 dusk to 1 night, tint: 0 to 1 toward color, color, fog, sat, lamps, smog }. cutAt = [x, y, z] of
       whoever must stay in sight */
    LIFT.value = o.home ? 0 : STREET;
    const whole = !o.home && looks.begin() && !dry; // a look is on: it has its own light, and the picture is drawn in parts
    const md = whole ? looks.mood(o.mood) : o.mood;
    MU.mOn.value = md ? 1 : 0;
    MU.mCut.value.w = 0;
    camera.updateMatrixWorld();

    if (md) {
      const peri = lin(hex(md.color || '#8e95e0'));
      const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      const dark = 1 - .72 * md.time;
      const full = Math.max(...peri, .01);

      MU.mMul.value.set(
        ...mixv(
          mixv([.96, .86, .84], [.8, .84, 1], md.time),
          peri.map(v => v / full),
          md.tint
        ).map(v => v * dark * 1.06)
      );
      MU.mSat.value = md.sat;
      MU.mFogA.value = md.fog;
      MU.mLamp.value = md.lamps;
      MU.mPool.value = md.pools ?? md.lamps;
      MU.mPoolC.value.set(...lin(hex(md.poolColor || '#000000')), md.poolColor ? 1 : 0);
      VEIL.col.value.set(...lin(hex(md.veil || '#000000')));
      VEIL.mul.value = md.veilA ?? 1;
      /* pools: the light lamps throw on the street, off by day */
      MU.mDist.value = c.dist;

      const fg = mixv(
        mixv(lin(hex('#b7a9b8')), lin(hex('#5c6284')), md.time),
        peri.map(v => v * (.85 - .6 * md.time)),
        md.tint * .7
      );
      if (md.haze) {
        const z = lin(hex(md.haze));

        for (let i = 0; i < 3; i++) fg[i] = z[i];

        MU.mMul.value.set(...lin(hex(md.light || '#ffffff')));
      }
      /* a place with a light of its own */
      MU.mFog.value.set(...fg);
      o.sky = new THREE.Color().setRGB(...fg, THREE.LinearSRGBColorSpace);

      {
        const t = mixv(fg, [1, 1, 1], .5 + .2 * (1 - md.time));
        const top = Math.max(...t, .01);
        SMOG.tint.value.set(...t.map(v => (v / top) * (1 - .45 * md.time)));
      }
      /* the smog takes the hue of the air but stays light, dimmer at night */
      SMOG.dens.value = md.smog ?? 1;
    } else {
      SMOG.tint.value.set(.6, .62, .7);
      SMOG.dens.value = 1;
    }

    if (o.cutAt) {
      const v = new THREE.Vector3(...o.cutAt);
      const w = -v.clone().applyMatrix4(camera.matrixWorldInverse).z;
      v.project(camera);
      MU.mCut.value.set((v.x + 1) / 2, (v.y + 1) / 2, w, (190 / c.dist) * 1.35 * (o.houses ? o.houses.hole : 1));
    }
    MU.hHow.value = o.houses ? o.houses.how : 0;
    MU.hMe.value = o.cutAt ? o.cutAt[1] : 0;
    if (o.houses) {
      const { data, wide } = o.houses;
      if (!MU.hData.value) MU.hData.value = new THREE.DataTexture(data, wide, wide, THREE.RGBAFormat, THREE.FloatType);
      if (o.houses.news !== MU.hData.news) MU.hData.value.needsUpdate = true;
      MU.hData.news = o.houses.news;
    }

    view.background = skyOf(o.sky || '#1b2433', md && md.zenith);
    boxes = [];
    let hiBoxes = [];
    const inkPad = 8 * renderer.getPixelRatio();
    let inked = 0;
    solid.on = false;
    solid.pic++;
    [before, now] = [now, before];
    now.length = 0;

    o.items.forEach(it => {
      const m = it.model;
      if (!m) return;
      if (m.pic !== solid.pic) {
        m.pic = solid.pic;
        m.used = 0;
        now.push(m);
      }
      const n = m.used++;
      const inst = m.pool[n] || instance(m);
      const obj = inst.obj;
      const s = it.scale || 1;

      it.inst = inst;
      it.instPic = solid.pic;
      const seat = it.on && seated(it);
      obj.visible = true;
      obj.position.set(it.x || 0, it.y || 0, it.z || 0);
      obj.rotation.set(it.roll || 0, 0, it.face || 0, 'ZYX');
      if (seat) obj.quaternion.slerp(seat, 1 - (it.on.loose || 0));
      const sz = it.size;
      obj.scale.set(s * (sz ? sz[0] : 1), s * (sz ? sz[1] : 1), s * (sz ? sz[2] : 1));
      if (it.flip) {
        obj.position.z *= -1;
        obj.rotation.x *= -1;
        obj.scale.z *= -1;
      }
      // inkAs: an item before this one in the list that it shares one ink line with, so there is no line between the two
      const mate = it.inkAs && it.inkAs.inkPic === solid.pic ? it.inkAs.inkN : 0;
      inst.ink = it.ink && it.ink.width > 0 ? mate || ++inked : 0;
      if (inst.ink) {
        it.inkN = inst.ink;
        it.inkPic = solid.pic;
        it.inkBox = null;
      }
      inst.own = inst.ink || (it.partOf && it.partOf.inkPic === solid.pic ? it.partOf.inkN : 0);
      inst.hi = it.hi || null;
      inst.behind = (inst.ink && it.behind) || 0;
      if (inst.hi) {
        const n0 = boxes.length;
        boxOf(
          m,
          it,
          inkPad + ((inst.hi.glow || 0) + (inst.hi.width || 3)) * renderer.getPixelRatio(),
          W * renderer.getPixelRatio(),
          H * renderer.getPixelRatio()
        );
        hiBoxes.push(...boxes.splice(n0));
      }
      if (inst.ink) {
        inst.inkStyle = it.ink;
        const n0 = boxes.length;
        boxOf(m, it, inkPad, W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
        it.inkBox = boxes[n0] || null;
      }

      // lean: [x, y, how far] tips it over that way
      if (it.squash) obj.scale.set(s * (1 + it.squash), s * (1 + it.squash), s * (1 - it.squash));
      if (it.lean && it.lean[2]) {
        obj.quaternion.premultiply(LEAN.setFromAxisAngle(LAX.set(-it.lean[1], it.lean[0], 0), it.lean[2]));
      }
      // a reflection: the same thing upside down, copied from the one just before it
      if (it.flip) {
        bare(inst, !!m.pool[n - 1].isBare);
        if (inst.bones.length) {
          /* how it was before it copied somebody. This copy can be a champion of its own later, and what the other one had put away would stay put away */
          inst.loose ||= inst.bones.map(b => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
          inst.bones.forEach((b, i) => {
            const a = m.pool[n - 1].bones[i];
            b.position.copy(a.position);
            b.quaternion.copy(a.quaternion);
            b.scale.copy(a.scale);
          });
        }
      } else if (m.kind === 'recipe') {
        pose(inst, m, it.pose || {});
      } else if (it.rig) {
        it.rig.apply(inst.by);
      } /* moved by human.js, no clip */ else if (m.kind === 'asset' && inst.mixer && it.anim) {
        if (inst.limp) for (const [b, q] of inst.limp) b.quaternion.copy(q);
        inst.limp = null;
        letGo(inst);
        loosen(inst);
        play(inst, it.anim);
        if (window.Holds) held(THREE, inst, Holds.of(m.key), it.anim);
        if (it.grip && !it.flip) grip(THREE, inst, it.grip);
        if (it.limp > 0) slacken(inst, it);
      }
      if (inst.eyes) eyes(inst, m, it.eyes || NOEYES);
      if (inst.lid && !it.flip) inst.lid.update(it.open);
      /* what hangs loose needs to know where the rest of him is. It puts its own bones right again after it moved them, so once is enough */
      if ((inst.cloth.length || inst.fro) && !it.flip) settle(inst);
      if (inst.cloth.length && !it.flip) cloth(inst, it);
      if (inst.fro && !it.flip) {
        const dt = Math.min(.05, Math.max(1e-4 /* paused: hold still, not let go */, clock - (inst.froT ?? clock - .016)));
        if (inst.skirt && !inst.isBare) inst.skirt.update(dt);
        if (inst.cape) inst.cape.update(dt);
        inst.fro.update(dt, it.coat /* a pose for the coat made by hand, see tails.js */);
        if (inst.cord) inst.cord.update(dt);
        if (inst.wheat) inst.wheat.update(dt);
        inst.froT = clock;
      }

      /* tumble: { far, up, mid } turns somebody head over heels, far in radians, round a spot up above the street and mid in front of the feet.
         After the cloth and the hair, so they roll along as they hang instead of being whipped round */
      if (it.tumble && !it.flip) {
        const { up, mid } = it.tumble, far = -it.tumble.far /* models look along y */, y = mid * s, z = up * s;
        obj.position.add(A3.set(0, y - y * Math.cos(far) + z * Math.sin(far), z - y * Math.sin(far) - z * Math.cos(far)).applyQuaternion(obj.quaternion));
        obj.quaternion.multiply(LEAN.setFromAxisAngle(LAX.set(1, 0, 0), far));
        settle(inst);
      }

      // where the end of something he holds is, for smoke
      if (it.tips) {
        for (const k in it.tips) {
          if (k === 'case' && inst.lid) {
            it.tips.case = inst.lid.mouth.toArray(); // the middle of Roamer's suitcase, where it opens
            continue;
          }
          const spot = SPOTS[k], b = spot ? inst.by[spot[0]] : inst.by[k + 'tip'] || inst.by[k];
          if (!b) continue;
          if (inst.done !== solid.pic) settle(inst);
          it.tips[k] =
            S3.setFromMatrixScale(b.matrixWorld).x > .5 * s ? (spot ? A3.fromArray(spot[1]).applyMatrix4(b.matrixWorld) : A3.setFromMatrixPosition(b.matrixWorld)).toArray() : null;
        }
      }

      const hit = it.flash || 0;
      if (inst.hit !== hit || hit) {
        for (const me of inst.meshes) {
          for (const q of [].concat(me.material)) {
            const u = HIT.get(q);
            if (u) u.value = hit;
            const c = HITC.get(q);
            if (c) c.value.copy(it.flashColor || WHITE);
          }
        }
      }
      if (inst.by.Tail01) for (const me of inst.meshes) for (const q of [].concat(me.material)) if (TIPS.has(q)) TIPS.get(q).value.set(it.tip || 0, it.paws || 0);

      inst.hit = hit;
      const skin = it.skin && it.skin.ready ? it.skin : null;
      if (skin !== (inst.skin || null)) {
        inst.skin = skin;
        wear(inst, skin);
      }
      if (it.shine || it.dye || inst.coated) {
        inst.coated = !!(it.shine || it.dye);
        const put = (v, color, much) => {
          C3.set(color);
          v.set(C3.r, C3.g, C3.b, much);
        };
        for (const me of inst.meshes) {
          for (const q of [].concat(me.material)) {
            const c = COAT.get(q);
            if (!c) continue;
            put(c.rShine.value, it.shine ? it.shine.color : '#000000', it.shine ? it.shine.much : 0);
            c.rClear.value = (it.shine && it.shine.clear) || 0;
            put(c.rDye.value, it.dye ? it.dye.to : '#000000', it.dye ? it.dye.much : 0);
            if (it.dye) put(c.rDyeOld.value, it.dye.old);
          }
        }
      }
      if ((it.dim || 0) !== (inst.dim || 0)) {
        inst.dim = it.dim || 0;
        for (const me of inst.meshes) for (const q of [].concat(me.material)) if (COAT.has(q)) COAT.get(q).rDim.value = inst.dim;
      }
      const see = it.see ?? 1;
      if (see !== inst.see) {
        inst.see = see;
        ghost(inst, see);
      }
    });

    const shown = view.children;
    shown.length = 0;
    FR.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (now.some(m => !m.age)) for (const m of live) m.age ??= ++born;
    now.sort(byAge);
    for (const m of now) {
      const n = m.used;
      for (let i = 0; i < n; i++) {
        const inst = m.pool[i];
        if (inst.done !== solid.pic) settle(inst);
        for (let k = 0; k < inst.tops.length; k++) {
          const me = inst.tops[k];
          if (!dry && !whole /* the sun of a look also needs what stands outside the picture */ && inst.balls && me.frustumCulled && !FR.intersectsSphere(inst.balls[k])) continue;
          if (!me.visible || (me.userData.spirit && S3.setFromMatrixScale(me.matrixWorld).x < .01) /* put away */) continue;
          me.seen = solid.pic;
          deepOf(me, inst.balls && me.frustumCulled ? inst.balls[k] : null);
          me.like = me.look && !dry && inst.see >= 1 && !dressed(me.material) ? me.look : '';
          me.low = !m.soft || !!m.base; // for a look: solid, or part of the street
          if (me.material.transparent) {
            me.rect = me.like ? rectOf(inst.balls[k], me.rect || [0, 0, 0, 0]) : null;
            glass.push(me);
          } else {
            /* what the numbered picture tells apart stays by itself */
            if (inst.ink || inst.hi || inst.own || me.renderOrder) me.like = '';
            me.cutId = m.cut;
            me.softId = m.soft;
            solids.push(me);
          }
        }
      }
    }
    free.length = 0;
    for (const o of loose) {
      if (o.parent !== scene) loose.delete(o);
      else o.traverseVisible(me => me.isMesh && free.push(me));
    }
    for (const me of free) {
      deepOf(me);
      me.like = '';
      me.rect = null;
      me.low = me.both = true;
      (me.material.transparent ? glass : solids).push(me);
    }
    /* copies the picture before had, and this one does not */
    for (const m of before) {
      const n = m.pic === solid.pic ? m.used : 0;
      for (let i = n; i < m.was; i++) m.pool[i].obj.visible = false;
    }
    for (const m of now) m.was = m.used;
    gather(shown);

    const bw = renderer.domElement.width;
    const bh = renderer.domElement.height;
    RU.rScreen.value.set(bw, bh);
    renderer.setRenderTarget(null);
    PF.in('Drawing the picture');
    if (whole) parts();
    else inOrder(view, camera);
    PF.out();
    PF.in('Outlines');
    /* ink: number each inked thing, everything else black, then draw where the numbers meet.
       a highlight: an item with hi { color, width, glow, glowA } gets its own colored line round its outline, with a soft glow outside it. Only its outline that shows: things in front of it hide it. Both read the same numbered picture */
    if (whole || ((boxes.length || hiBoxes.length) && o.ink !== false)) {
      if (ids.width !== bw || ids.height !== bh) ids.setSize(bw, bh);
      const pr = renderer.getPixelRatio();

      if (boxes.length > INKN) boxes = [[-1, -1, 1, 1]];
      hiBoxes = hiBoxes.slice(0, INKN);
      const all = [...boxes, ...hiBoxes];
      const px = (32 * pr) / bw; // 16 pixels
      const py = (32 * pr) / bh;
      const saved = [];
      const back = []; // who stands behind a house, for houses.js
      const drawn = idView.children;
      drawn.length = 0;
      const his = [];
      let style = null;
      for (const m of now) {
        if (m.soft) continue;
        for (let i = 0; i < m.used; i++) {
          const inst = m.pool[i];
          if (inst.ink && !style) style = inst.inkStyle;
          if (inst.hi) his.push(inst);
          const h = inst.hi ? his.length : 0;
          /* the line only looks into the boxes, so what does not reach into one is left out: most of the city */
          for (let k = 0; k < inst.tops.length; k++) {
            const me = inst.tops[k];
            if (me.seen !== solid.pic || me.gone === solid.pic || me.userData.spirit /* no dark line around light */) continue;
            if (!dry && !whole && inst.balls && me.frustumCulled && !inBoxes(inst.balls[k], all, px, py)) continue;
            drawn.push(me);
            if (me.material === shapeOnly) continue;
            if (inst.behind) back.push(me, inst.behind);
            saved.push(me, me.material);
            me.material = idMat(inst.ink, h, !inst.ink && !h && m.cut, me, inst.own);
          }
        }
      }

      for (const me of free) drawn.push(me);
      for (let i = 0; i < heap.used; i++) {
        const q = heap.all[i];
        if (!q.dark) continue;
        drawn.push(q);
        saved.push(q, q.material);
        q.material = q.dark;
      }
      drawn.sort(bySolid);

      style = (whole && looks.ink()) || o.inkStyle || style || { width: 2, color: '#1c1424' };

      let x0 = 1,
        y0 = 1,
        x1 = -1,
        y1 = -1;
      for (const b of all) {
        x0 = Math.min(x0, b[0]);
        y0 = Math.min(y0, b[1]);
        x1 = Math.max(x1, b[2]);
        y1 = Math.max(y1, b[3]);
      }

      {
        if (whole) [x0, y0, x1, y1] = [-1, -1, 1, 1];
        const a = Math.max(0, Math.floor(((x0 + 1) / 2) * bw) - 8);
        const b = Math.max(0, Math.floor(((y0 + 1) / 2) * bh) - 8);
        const c = Math.min(bw, Math.ceil(((x1 + 1) / 2) * bw) + 8);
        const d = Math.min(bh, Math.ceil(((y1 + 1) / 2) * bh) + 8);
        ids.scissorTest = true;
        ids.scissor.set(a, b, c - a, d - b);
        solid.on = c > a && d > b;
        solid.w = bw;
        solid.h = bh;
        solid.pr = pr;
        solid.box = [a, b, c, d];
      }

      renderer.setRenderTarget(ids);
      renderer.info.render.frame--; // still the same picture: or three.js works out every skeleton and sends it to the graphics card again
      /* Firefox only tells that a shader is ready once something is drawn after it. Nothing is under the loading screen, so an empty picture is, or loading takes
         a second longer. A few times a second is enough (frame() in game.js): every picture would make the page stand still until the shaders are done */
      if (dry) renderer.clear();
      inOrder(idView, camera);
      if (whole) {
        /* once more from the sun, for the shadows of a look. No house is see-through for the sun */
        const s = looks.shade(camera), w = MU.mCut.value.w, how = MU.hHow.value;
        MU.mCut.value.w = 0;
        if (how < 4.5) MU.hHow.value = 0; // low houses are low for the sun too
        renderer.setRenderTarget(s.target);
        renderer.info.render.frame--;
        inOrder(idView, s.camera);
        MU.mCut.value.w = w;
        MU.hHow.value = how;
      }
      if (back.length) {
        /* they once more, alone: where this is further away than the numbered picture, something hides them */
        if (behind.width !== bw || behind.height !== bh) behind.setSize(bw, bh);
        drawn.length = 0;
        for (let i = 0; i < back.length; i += 2) {
          back[i].material = idMat(back[i + 1], 0, 0, back[i]);
          drawn.push(back[i]);
        }
        renderer.setRenderTarget(behind);
        renderer.info.render.frame--;
        inOrder(idView, camera);
      }
      renderer.setRenderTarget(null);
      for (let i = 0; i < saved.length; i += 2) saved[i].material = saved[i + 1];

      const U = inkMat.uniforms;
      const at = bs => {
        const P = inkPos.array;
        bs.forEach((b, i) =>
          P.set([b[0], b[1], 0, b[2], b[1], 0, b[2], b[3], 0, b[0], b[1], 0, b[2], b[3], 0, b[0], b[3], 0], i * 18)
        );
        inkPos.needsUpdate = true;
        inkGeo.setDrawRange(0, bs.length * 6);
      };
      const line = (wid, soft) => {
        U.wid.value = wid;
        U.soft.value = soft;
        render(inkScene, inkCam);
      };

      U.px.value.set(1 / bw, 1 / bh);
      renderer.autoClear = false;

      if (boxes.length && o.ink !== false) {
        at(boxes);
        U.who.value.set(1, 0);
        U.ink.value.set(...hex(style.color || '#1c1424'));
        line((style.width || 2) * pr, 0);
      }

      if (back.length && boxes.length) {
        at(boxes);
        behindMat.uniforms.px.value.set(pr / bw, pr / bh);
        inkMesh.material = behindMat;
        render(inkScene, inkCam);
        inkMesh.material = inkMat;
      }

      if (his.length && hiBoxes.length) {
        const h = his[0].hi;
        at(hiBoxes);
        U.who.value.set(0, 1);
        U.ink.value.set(...hex(h.color || '#ffffff'));
        if (h.glow > 0) line(Math.max(1, ((h.width || 3) + h.glow) * pr), h.glowA ?? .6);
        line(Math.max(1, (h.width || 3) * pr), 0);
      }

      renderer.autoClear = true;
    }
    PF.out();
    if (o.houses && o.houses.ghost && !dry) {
      PF.in('Faded houses');
      ghosts(o.houses.ghost);
      PF.out();
    }
    // the effects layer from vfx.js, over the ink
    if (o.after && !dry) {
      renderer.setRenderTarget(null);
      PF.in('Glowing effects');
      o.after(camera);
      PF.out();
    }
    if (whole || (!o.home && !dry && looks.over())) {
      PF.in('Look');
      looks.end({ time: clock, hole: o.houses && o.houses.how ? NOHOLE : MU.mCut.value, camera, night: md ? clamp01(md.time / .8) : 0, veil: veiled });
      PF.out();
    }
    PF.out();
    last = { W, H };
    return last;
  }

  /* the picture in parts, for a look (looks.js): everything solid with the lamp light on the street, then all that lies or floats on top.
     The fog of war (veil) stays out, the look draws it itself */
  function parts() {
    veiled = null;
    for (const m of now) if (m.fow) veiled = m.fow;
    const list = view.children;
    const top = list.filter(q => (!q.low || q.both) && !(veiled && q.material.uniforms === veiled));
    view.children = list.filter(q => q.low);
    inOrder(view, camera);
    looks.solid();
    if (top.length) {
      const bg = view.background;
      view.background = null;
      view.children = top;
      renderer.autoClear = false;
      renderer.info.render.frame--; // still the same picture, as for the ink
      inOrder(view, camera);
      renderer.autoClear = true;
      view.background = bg;
    }
    view.children = list;
  }

  /* the shaders a match needs, got ready in the background while the page loads. Without this each one stops the game
     for a moment the first time something uses it */
  {
    const all = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera();
    const map = texture(paint(4, 4, () => '#ffffff'));
    const g = new THREE.PlaneGeometry(1, 1);
    const bone = new THREE.Bone();
    const add = (m, rig) => {
      const q = rig ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m);
      if (rig) q.bind(new THREE.Skeleton([bone]));
      q.frustumCulled = false;
      all.add(q);
    };

    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
    const mats = [matOf(map), matOf(map, 1, 0, 1), matOf(map, 1, 0, 0, .5), mulMat(map)];
    for (const m of mats) add(m);
    add(matOf(null, 1, 1)); // houses
    add(matOf(map, .45), 1);
    add(shapeOnly, 1);
    add(goneMat);
    renderer.compile(all, cam);
    renderer.compile(inkScene, inkCam);
    renderer.compile(ghostScene, inkCam);

    all.clear();
    for (const rig of [0, 1]) {
      for (const cut of [0, 1]) add(idMat(0, 0, cut, { isSkinnedMesh: !!rig }), rig);
    }
    renderer.setRenderTarget(ids);
    renderer.compile(all, cam);
    renderer.setRenderTarget(null);
    renderer.getContext().flush(); // off they go, while the page builds the city
  }
  /* one material got ready before it is needed: start() asks for it, finish() draws it once where nobody sees it, when it is ready.
     ahead: the browser does many at the same time and draws meanwhile (Chrome). Firefox does one after the other and the picture waits, see soon() in world.js */
  const ahead = !renderer.getContext().getExtension('KHR_parallel_shader_compile')?.made;
  const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  function prep(name, mat, { geo = null, rig = false, layer = false } = {}) {
    const s = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera();
    const g = geo || new THREE.PlaneGeometry(1, 1);
    const m = rig ? new THREE.SkinnedMesh(g, mat) : new THREE.Mesh(g, mat);
    if (rig) m.bind(new THREE.Skeleton([new THREE.Bone()]));
    m.frustumCulled = false;
    s.add(m);
    const into = f => {
      const was = renderer.getRenderTarget();
      const cut = renderer.getScissorTest();
      const auto = renderer.autoClear;
      const box = renderer.getScissor(new THREE.Vector4());
      renderer.setRenderTarget(layer ? tiny : null);
      if (!layer) {
        renderer.autoClear = false;
        renderer.setScissor(0, 0, 1, 1);
        renderer.setScissorTest(true);
      }
      const r = f();
      renderer.setRenderTarget(was);
      renderer.setScissor(box);
      renderer.setScissorTest(cut);
      renderer.autoClear = auto;
      return r;
    };
    return {
      name,
      start: () => into(() => renderer.compileAsync(s, cam)),
      finish: () => into(() => renderer.render(s, cam))
    };
  }
  /* metal, for models built in code: only Servo so far, so it is not among the shaders everybody waits for */
  const prepMetal = () => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(16), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(16).fill(.25), 4));
    const map = texture(paint(4, 4, () => '#ffffff'));
    return prep('Metal', Metal.metal(matOf(map, .45), Metal.look(() => 0, [])), { geo: g, rig: true });
  };

  /* the shape under somebody see-through (ghost above). Made the first time it is drawn, the page would stand still for it */
  const prepGhost = () => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(16), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(16).fill(.25), 4));
    return prep('See-through', shapeOnly, { geo: g, rig: true, layer: true });
  };

  /* a weapon made of light, spirit.js. LOOK: its numbers, for sliders */
  const prepSpirit = () => ['body', 'glow'].map(k => prep('Spirit ' + k, spirit(THREE, k, texture(paint(4, 4, () => '#ffffff')))));

  return {
    prep,
    prepMetal,
    prepGhost,
    prepSpirit,
    spirit: SPIRIT,
    ahead,
    ask,
    askOne,
    pointed,
    unready,
    get shaders() {
      return renderer.info.programs.length;
    },
    get dry() {
      return dry;
    },
    set dry(v) {
      dry = v;
      cv.style.visibility = v ? 'hidden' : ''; // or Firefox holds the whole page back until this canvas has its picture, behind all shaders
      rest = null; // another place has other hidden things
    },
    three: THREE,
    renderer,
    scene,
    model,
    corners,
    load,
    mesh,
    single,
    mooded,
    light,
    smogLook: SMOG,
    pen,
    shards,
    veil,
    ratio(v) {
      if (Math.abs(v - renderer.getPixelRatio()) > .01) renderer.setPixelRatio(v);
    },
    triangles: p =>
      THREE.ShapeUtils.triangulateShape(
        p.map(v => new THREE.Vector2(v[0], v[1])),
        []
      ),
    texture,
    drop,
    chroma,
    frame
  };
}

const Gfx = { create, metal: Metal, Geo, paint, rng, hex, sample, clipOf };
window.Gfx = Gfx;
export default Gfx;
