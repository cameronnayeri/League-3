'use strict';
/* Turns a glowing shader into flat colors, for style 2. The effect itself stays the same: same shape, same way of moving. Only its last line changes, so what
   was a soft run from dark to white becomes four flat tones with crisp edges, and what frayed away is eaten by round holes, some big, some small.
     Flat.on       a uniform: 1 while style 2 is on and Roamer has his old look in it, version 1 or 3 (the buttons in the testing tools), else 0. In 3 some of it is drawn anew
     Flat.drawn    1 in version 3: roamer-cel.js draws some of his effects one drawing at a time
     Flat.GLSL     poster(c, dark, body, glow, bright)   c: what the shader was going to draw, premultiplied. The four tones in the same color space
                   eaten(p, gone, seed)                  1 where something is still there, 0 inside a hole. p: a spot, 1 is about one big hole apart. gone: 0 whole to 1 nothing left
   Used by hex.js, cats.js, quake.js, ticket.js and chains.js. Off, it costs one comparison a pixel */
window.Flat = {
  on: { get value() { const g = window.FX && window.FX.get; return g && g('style.look') === 1 && g('style.roamer') !== 1 ? 1 : 0; } },
  get drawn() { const g = window.FX.get; return g('style.look') === 1 && g('style.roamer') === 2 ? 1 : 0; },
  GLSL: `uniform float uFlat;
float bandAt(float v, float edge, float soft) { return smoothstep(edge - soft, edge + soft, v); }
vec4 poster(vec4 c, vec3 dark, vec3 body, vec3 glow, vec3 bright) {
  float g = c.g, v = max(c.r, max(c.g, c.b)), sg = max(fwidth(g) * 0.75, 1e-4), sv = max(fwidth(v) * 0.75, 1e-4), sa = max(fwidth(c.a) * 0.75, 1e-4), top = max(body.r, max(body.g, body.b));
  float b1 = bandAt(v, top * 0.5, sv), b2 = bandAt(g, mix(body.g, glow.g, 0.55), sg), b3 = bandAt(g, mix(glow.g, bright.g, 0.45), sg), b0 = bandAt(c.a, 0.34, sa) * 0.62, a = max(b0, b1);
  return vec4(mix(mix(mix(dark, body, b1), glow, b2), bright, b3) * a, a); }
float flatHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float eaten(vec2 p, float gone, float seed) { if (gone <= 0.0) return 1.0; if (gone >= 0.985) return 0.0; float left = 9.0; vec2 i = floor(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = i + vec2(float(x), float(y)); float h = flatHash(q + seed * 7.3), r = (0.16 + 1.3 * h * h) * 1.15 * smoothstep(0.55 * (1.0 - h), 1.0, gone) + step(0.85, gone) * (gone - 0.85) * 4.0; left = min(left, length(p - q - 0.15 - 0.7 * vec2(flatHash(q + seed + 3.1), flatHash(q + seed + 8.7))) - r); }
  return smoothstep(-0.02, 0.02, left); }
` };
