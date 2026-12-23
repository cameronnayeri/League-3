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
