/* Made metal, paint, rubber and glass for models built from a recipe (gfx.js). A recipe asks for it with shade: { metal: look }, everything else in the game stays flat.
   Nothing is added to the picture but this one shader: no pass, no picture of the surroundings, no light that is worked out per lamp.
   look.slot(p) says which slot of the look a part belongs to (a number under SLOTS), look.table holds what each slot is made of. Both are plain uniforms, so another palette is there at once, on everyone, and nothing is built again.
   Example: public/fx/gimbal-metal.js.

   What makes it read as metal:
   - the light stands still in the world, near him, so it moves over him when he turns or reaches out;
   - brushed metal: each part has a grain, along its bone. The light is thin along the grain and wide across it, a band lying over the part. That band travels when the part turns;
   - what is mirrored: a cool pale sky from above, dark street from below, with a soft line between;
   - narrow faces (the bevels) catch a little more light. */
import * as THREE from 'three';
export const SLOTS = 24;

/* what each stuff does. tint: how much its light takes its own colour (metal 1, paint and glass 0). spec: how strong
   the light is. thin, wide: the band along the grain and across it, small is sharp. sky: how much it mirrors. bevel:
   how much the narrow faces light up. bow: how far its flat faces bend, for a soft run of light over them. deep: how
   dark its shadow side is */
export const STUFF = {
  satin: { tint: .92, spec: 1.25, thin: .042, wide: .62, sky: .26, bevel: .32, bow: .10, deep: .45 }, // machined, for the arm
  brushed: { tint: .88, spec: 1.0, thin: .052, wide: .70, sky: .22, bevel: .32, bow: .14, deep: .48 }, // softer and wider, for a housing
  polished: { tint: .30, spec: 1.2, thin: .030, wide: .45, sky: .50, bevel: .25, bow: .08, deep: .50 }, // bare steel rods and sleeves
  gun: { tint: .35, spec: .26, thin: .045, wide: .40, sky: .15, bevel: .15, bow: .10, deep: .50 }, // gunmetal joints
  graphite: { tint: .20, spec: .10, thin: .05, wide: .50, sky: .09, bevel: .12, bow: .06, deep: .62 },
  enamel: { tint: .12, spec: .42, thin: .040, wide: .32, sky: .12, bevel: .20, bow: .10, deep: .58 }, // glossy paint over metal, for a painted arm: a small light that still travels
  paint: { tint: .00, spec: .00, thin: .040, wide: .32, sky: .03, bevel: .07, bow: .00, deep: .60 }, // a flat coat, for a hull: light side, dark side, nothing that moves
  rubber: { tint: .00, spec: .00, thin: .05, wide: .60, sky: .04, bevel: .34, bow: .00, deep: .72 }, // the edge of the tread is lighter, or tire and ink line are one black blob
  glass: { tint: .00, spec: .00, thin: .30, wide: .30, sky: .00, bevel: .00, bow: .00, deep: 1.0 }, // its own colour as it is, with a window mirrored in it (below)
  glow: { tint: .00, spec: .00, thin: .30, wide: .30, sky: .00, bevel: .00, bow: .00, deep: 1.0 } // nothing at all: a light
};

/* a look: list = [[colour, stuff], ...], one for each slot. set() swaps what the slots are made of */
export function look(slot, list) {
  const col = Array.from({ length: SLOTS }, () => new THREE.Vector3(1, 1, 1));
  const a = Array.from({ length: SLOTS }, () => new THREE.Vector4());
  const b = Array.from({ length: SLOTS }, () => new THREE.Vector4());
  const c = new THREE.Color();

  const T = {
    slot,
    table: { mCol: { value: col }, mA: { value: a }, mB: { value: b } },
    set(l) {
      l.forEach(([hex, stuff], i) => {
        const s = STUFF[stuff] || STUFF.paint;
        c.set(hex);
        col[i].set(c.r, c.g, c.b);
        a[i].set(s.tint, s.spec, s.thin, s.wide);
        b[i].set(s.sky, s.bevel, stuff === 'glass' ? -1 : s.bow, s.deep);
      });
    }
  };

  T.set(list);
  return T;
}

/* for one part: what the shader has to know about each corner. The slot, how much of a bevel its face is, and where the
   corner sits in the part (-1 to 1 each way, turned like the part) */
export function tagger(lk, p, shape, turn) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  shape(p, q => {
    for (const v of q) {
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], v[i]);
        hi[i] = Math.max(hi[i], v[i]);
      }
    }
  });

  const slot = lk.slot(p);
  const v3 = new THREE.Vector3();
  const flat = new THREE.Matrix4().extractRotation(turn);
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  return (q, side) => {
    let thin = 1e9;
    const n = q.length;
    if (n === 4) {
      const mid = (i, j) => [0, 1, 2].map(k => (q[i][k] + q[j][k]) / 2);
      const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      thin = Math.min(far(mid(0, 1), mid(2, 3)), far(mid(1, 2), mid(3, 0)));
    }

    const edge = n === 4 && side === 'side' && size > 12 ? Math.max(0, Math.min(1, (6.5 - thin) / 3)) : 0;

    return v => {
      v3.set(
        ...[0, 1, 2].map(i => (hi[i] - lo[i] > .01 ? ((v[i] - lo[i]) / (hi[i] - lo[i])) * 2 - 1 : 0))
      ).applyMatrix4(flat);
      return [slot, edge, v3.x, v3.y, v3.z];
    };
  };
}

const VARY =
  'varying vec3 vMetalN, vMetalG, vMetalO, vMetalAt;\nvarying vec4 vMetalA, vMetalB;\nvarying float vMetalE;\n';

const VS = `#include <defaultnormal_vertex>
#ifdef USE_SKINNING
  vMetalN = transformedNormal; { mat3 mw = mat3(modelMatrix) * mat3(skinMatrix); vMetalG = mw * vec3(0., 1., 0.); vMetalO = mw * metalOff; } vMetalAt = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
#endif
  { int s = int(metalTag.x + .5); vMetalA = mA[s]; vMetalB = mB[s]; vMetalE = metalTag.y; vColor.rgb *= mCol[s]; }`;
/* the lights are places near him, in the world: above and a little to the left, as the match camera likes it. Colours
   of the sky and the street are fixed and quiet, the mood of the map goes over all of it afterwards */
const FS = `#include <color_fragment>
{ vec3 c = diffuseColor.rgb, n = normalize(vMetalN) * (gl_FrontFacing ? 1. : -1.) * mat3(viewMatrix), at = vWorld - vMetalAt, V = normalize(cameraPosition - vWorld);
  if (vMetalB.z < 0.) { // glass: its own light stays as bright as it was. A window is mirrored in it high on the left, it slides as he turns; glass that is off is darker toward its rim, with a faint light low on it
    vec3 o = vMetalO, e = vec3(-.55, -.15, .9); e = normalize(e - n * dot(e, n)); vec3 p = e * .72 - (V - n * dot(V, n)) * .16, q = o - p; float lum = dot(c, vec3(.3333)), off = 1. - smoothstep(.05, .35, lum);
    float w = (1. - smoothstep(.09, .15, abs(dot(q, e)))) * (1. - smoothstep(.26, .36, abs(dot(q, cross(n, e))))), lo = smoothstep(.62, .95, length(o)) * smoothstep(.55, .95, -dot(normalize(o + 1e-4), e));
    diffuseColor.rgb = c * (1. - .35 * off * smoothstep(.3, 1., length(o))) + vec3(.80, .93, 1.) * (w * mix(.50, .26, off) + lo * .07 * off) + off * smoothstep(.02, .05, c.b) * vec3(.025, .155, .17) * (.45 + .75 * smoothstep(.95, .1, length(o + e * .25))); } // glass that is off keeps a little teal deep inside, far weaker than one that is on
  else if (vMetalB.w < 1.) {
    n = normalize(n + (vMetalO - n * dot(vMetalO, n)) * vMetalB.z); vec3 g = normalize(vMetalG), pure = c / max(.001, max(c.r, max(c.g, c.b))), own = mix(vec3(1.), pow(pure, vec3(.62)), vMetalA.x); // .62: gold shines yellow, not orange
    vec3 L = normalize(vec3(-150., 60., 400.) - at);
    float t = smoothstep(-.30, .95, dot(n, L));
    vec3 shade = vMetalB.w * mix(vec3(.97, .98, 1.03), pure, min(.45, .42 * vMetalA.x + .12)), body = c * mix(shade, vec3(1.08, 1.05, 1.), t);
    /* so an arm is never one flat tone, wherever the bands are: every piece of metal runs from dark at its near end to light at its far one, and its underside is darker and cooler */
    float made = smoothstep(.10, .24, vMetalB.x), under = 1. - smoothstep(-.35, .55, n.z); body *= (1. + .15 * made * clamp(dot(vMetalO, g), -1., 1.)) * mix(vec3(1.), vec3(.74, .78, .87), under * made) * (1. + 1.4 * vMetalE * vMetalB.y);
    /* the bands: a row of long soft boxes hangs over him, so there is always one on the arm and the next comes in as it leaves. Thin along the grain, wide across it. The one in the middle is the strongest */
    vec3 h = normalize(L + V), s = normalize(cross(g, n) + 1e-4); float u = dot(g, h), nh = max(0., dot(n, h)), wd = vMetalA.z, across = dot(s, h) / vMetalA.w;
    float cell = abs(fract(u / .18 + .5) - .5) * .18, band = (1. - smoothstep(wd * .55, wd * 1.3, cell)) * (1. - .5 * min(1., abs(u) * 1.5)) * exp(-across * across) * smoothstep(.35, .85, nh), narrow = vMetalE * vMetalB.y * smoothstep(.5, .95, nh) * smoothstep(-.1, .5, n.z);
    /* what it mirrors */
    vec3 r = reflect(-V, n); float sky = smoothstep(-.45, .55, r.z), low = (r.z - .12) * 5.; vec3 env = mix(vec3(.10, .10, .11), vec3(.66, .73, .82), sky) + vec3(.35, .34, .33) * exp(-low * low);
    vec3 add = mix(own, vec3(1.), .20 * band) * (band * vMetalA.y + narrow) + own * max(vec3(0.), env - .30) * vMetalB.x * (.35 + .65 * dot(c, vec3(.3333)) + .12);
    /* the light of effects near him: a small glint in its colour */
    if (lMany > 0) { vec3 q = lightShine(vWorld, n, mix(50., 22., vMetalA.w)) * vMetalA.y; add += q * .30 / (1. + max(q.r, max(q.g, q.b))); }
    body *= 1. - vMetalB.x * (.32 * (1. - min(1., band * 1.4)) + .9 * (1. - sky)); // metal is darker beside its lights, and where it mirrors the street
    diffuseColor.rgb = max(vec3(0.), body + add); } }`;

/* turns a material made by gfx.js (it has been through mooded(), so vWorld and the lights are there) into metal */
export function metal(m, lk) {
  const before = m.onBeforeCompile;
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, lk.table);

    sh.vertexShader =
      `${VARY}attribute vec2 metalTag;\nattribute vec3 metalOff;\nuniform vec3 mCol[${SLOTS}];\nuniform vec4 mA[${SLOTS}], mB[${SLOTS}];\n` +
      sh.vertexShader.replace('#include <defaultnormal_vertex>', VS);

    sh.fragmentShader = VARY + sh.fragmentShader.replace('#include <color_fragment>', FS);
  };

  m.customProgramCacheKey = () => key() + '|metal';
  m.needsUpdate = true;
  return m;
}
