/* Small shader functions every effect can use. Plain GLSL text, put in front of a fragment shader: there is no build step.
   Lengths are game units, d is a signed distance: below 0 inside a shape, 0 on its edge.
   Only what something uses is in here. Add a function when an effect needs it, not before. Used by ground.js and strips.js. */

/* ---------- numbers that look random but are always the same for the same place and seed. Whole number maths, so every graphics card agrees and far corners of the map are as good as the middle */
const NOISE = `
uint mixBits(uint n) { n ^= n >> 16; n *= 0x7feb352dU; n ^= n >> 15; n *= 0x846ca68bU; return n ^ (n >> 16); }
uvec4 mixBits4(uvec4 n) { n ^= n >> 16; n *= 0x7feb352dU; n ^= n >> 15; n *= 0x846ca68bU; return n ^ (n >> 16); }
float hash(ivec2 p, float seed) { return float(mixBits(uint(p.x) * 0x9e3779b9U ^ mixBits(uint(p.y) + floatBitsToUint(seed))) >> 8) / 16777216.0; }
/* smooth noise from 0 to 1, about one bump for every 1 of p */
float noise(vec2 p, float seed) { vec2 c = floor(p), f = p - c; ivec2 i = ivec2(c); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  uvec4 y = mixBits4(uvec4(uint(i.y), uint(i.y), uint(i.y + 1), uint(i.y + 1)) + floatBitsToUint(seed)); // hash() of all four corners at once. One by one they give the same numbers, but the shader takes three times as long to load
  vec4 h = vec4(mixBits4(uvec4(uint(i.x), uint(i.x + 1), uint(i.x), uint(i.x + 1)) * 0x9e3779b9U ^ y) >> 8) / 16777216.0; vec2 m = mix(h.xz, h.yw, f.x); return mix(m.x, m.y, f.y); }
/* the same with finer bumps added, each half as strong. Still 0 to 1 */
float layers(vec2 p, int n, float seed) { float v = 0.0, a = 1.0, t = 0.0; for (int i = 0; i < n; i++) { v += noise(p, seed + float(i) * 7.31) * a; t += a; a *= 0.5; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; } return v / t; }
`;

/* ---------- shapes and their edges */
const SHAPES = `
/* a box with round corners. p from its middle, h half its size, r how round */
float boxShape(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
/* wears a shape's edge away in big bays and small nibbles. It only ever cuts inward, at most by amount, so nothing is drawn outside the real area */
float wornEdge(float d, vec2 p, float amount, float size, float seed) { return d + amount * (0.72 * noise(p / size, seed) + 0.28 * noise(p / (size * 0.3), seed + 5.0)); }
/* a hard step at 0, as sharp as the screen allows: flat layers of paint with clean borders */
float crisp(float d) { return clamp(d / max(1e-4, fwidth(d)) + 0.5, 0.0, 1.0); }
/* how much of a pixel the shape covers. soft fades it over that many units, inward. Never harder than one pixel, so the edge does not crawl */
float coverage(float d, float soft) { return 1.0 - smoothstep(-max(soft, fwidth(d)), 0.0, d); }
`;

/* ---------- things that form along a line, like a beam dragged over the street */
const TIME = `
/* how long ago a spot this far along was reached, by something that moves at speed. Below 0: not yet. speed 0: all of it at once */
float ageAt(float along, float age, float speed) { return speed > 0.0 ? age - along / speed : age; }
`;

/* ---------- light on a surface that is not really bumpy */
const LIGHT = `
/* heights here, one step along x and one step along y, in units. The way the surface faces */
vec3 normalFrom(float h, float hx, float hy, float step) { return normalize(vec3(h - hx, h - hy, step)); }
/* where the eye looks after it bounces off. Always upward: a street reflects what is above it */
vec3 bounce(vec3 at, vec3 n) { vec3 r = reflect(normalize(at - cameraPosition), n); return normalize(vec3(r.xy, max(0.02, abs(r.z)))); }
/* how much a surface reflects, more at a flat angle. straight: how much when seen from straight above */
float fresnel(vec3 at, vec3 n, float straight) { return straight + (1.0 - straight) * pow(1.0 - clamp(dot(normalize(cameraPosition - at), n), 0.0, 1.0), 5.0); }
`;

export const GLSL = { NOISE, SHAPES, TIME, LIGHT, all: NOISE + SHAPES + TIME + LIGHT };

/* Many noises in one shader. A noise() of its own for each makes the shader slow to load, so they are looked up in a loop. Two ways to do it, used the same:
   MANY.load is the quickest to load: about a fifth quicker than the other. MANY.draw is the quickest to draw, nearly twice as fast: for something that covers a lot of the screen.
   Each noise has a slot. In a shader's text, with const m = MANY.load:  ${m.head(12)}  outside of the functions, for 12 slots,  ${m.ask(0, 'at / 40.0', '3.0')}  place and seed for slot 0,
   ${m.look(0, 12)}  works out slots 0 to 11 (it may do up to three more),  ${m.get(0)}  is what came out, the same as noise(at / 40.0, 3.0), and  ${m.three(0)}  is slots 0, 1 and 2 as a vec3.
   The first slot of a look can be divided by 4. Needs a uniform int uOne that is always 1, or the loop is written out in full */
const slot = (name, i) => `${name}${i >> 2}.${'xyzw'[i % 4]}`, threeOf = get => i => `vec3(${get(i)}, ${get(i + 1)}, ${get(i + 2)})`, named = i => slot('got', i), listed = i => `got[${i}]`;
export const MANY = {
  load: { head: n => `vec3 ask[${n}]; float got[${n}];`, ask: (i, place, seed) => `ask[${i}] = vec3(${place}, ${seed});`, get: listed, three: threeOf(listed),
    look: (from, to) => `for (int i = ${from}; i < ${to} * uOne; i++) got[i] = noise(ask[i].xy, ask[i].z);` },
  /* four at a time, and the loop picks its numbers by name: graphics cards are slow at lists */
  draw: { head: n => `vec4 ${Array.from({ length: Math.ceil(n / 4) }, (_, i) => `askX${i}, askY${i}, askS${i}, got${i}`).join(', ')};
vec4 noise4(vec4 x, vec4 y, vec4 seed) { vec4 cx = floor(x), cy = floor(y), fx = x - cx, fy = y - cy; fx = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0); fy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0);
  uvec4 ix = uvec4(ivec4(cx)), iy = uvec4(ivec4(cy)) + floatBitsToUint(seed), y0 = mixBits4(iy), y1 = mixBits4(iy + 1U), x0 = ix * 0x9e3779b9U, x1 = (ix + 1U) * 0x9e3779b9U;
  return mix(mix(vec4(mixBits4(x0 ^ y0) >> 8) / 16777216.0, vec4(mixBits4(x1 ^ y0) >> 8) / 16777216.0, fx), mix(vec4(mixBits4(x0 ^ y1) >> 8) / 16777216.0, vec4(mixBits4(x1 ^ y1) >> 8) / 16777216.0, fx), fy); }`,
    ask: (i, place, seed) => `${slot('askX', i)} = (${place}).x; ${slot('askY', i)} = (${place}).y; ${slot('askS', i)} = ${seed};`, get: named, three: threeOf(named),
    look(from, to) {
      const all = Array.from({ length: Math.ceil((to - from) / 4) }, (_, i) => i + from / 4), pick = k => all.map((g, i) => (i < all.length - 1 ? `i == ${i} ? ${k}${g} : ` : k + g)).join('');
      if (all.length === 1) return `got${all[0]} = noise4(${['askX', 'askY', 'askS'].map(pick)});`;
      return `for (int i = 0; i < ${all.length} * uOne; i++) { vec4 v = noise4(${['askX', 'askY', 'askS'].map(pick).join(', ')}); ${all.map((g, i) => `if (i == ${i}) got${g} = v;`).join(' ')} }`; } }
};
