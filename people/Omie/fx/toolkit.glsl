// Small pieces every effect shader can use. Plain GLSL, put in front of a fragment shader.
#include <packing>

// 1 inside a shape, 0 outside. d: distance from the middle line divided by the shape's half width (1 = its edge). soft: how much of the inside fades
float shapeMask(float d, float soft) { return 1.0 - smoothstep(1.0 - max(soft, 0.001), 1.0, d); }

// noise that slides along x, its lookup pushed around by a second noise so it swirls
float flowNoise(sampler2D tex, sampler2D warpTex, vec2 p, float t, float speed, float warp) {
  vec2 w = vec2(texture2D(warpTex, p * 0.6 + vec2(t * speed * 0.5, 0.0)).r, texture2D(warpTex, p * 0.6 + vec2(0.37, 0.71) - vec2(t * speed * 0.4, 0.0)).r) - 0.5;
  return texture2D(tex, p + w * warp + vec2(t * speed, 0.0)).r;
}

// brightness 0..1 to colour through four stops at the positions in at. bands > 0: steps instead of a smooth ramp
vec3 colourRamp(float v, vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec4 at, float bands) {
  if (bands > 0.5) v = floor(v * bands + 0.5) / bands;
  vec3 c = mix(c0, c1, smoothstep(at.x, at.y, v));
  c = mix(c, c2, smoothstep(at.y, at.z, v));
  return mix(c, c3, smoothstep(at.z, at.w, v));
}

// erosion: keeps only where the noise is above a rising threshold, with a soft edge
float erode(float n, float threshold, float edge) { return threshold <= 0.0 ? 1.0 : smoothstep(threshold - edge, threshold + edge, n); }

// depth fade: 1 well in front of the world, softening to 0 where the effect meets the ground or a wall, 0 behind it.
// depth: the world's depth picture, myViewZ: this pixel's depth from the camera (negative, as three.js keeps it), dist: how far the softening reaches
float depthFade(sampler2D depth, vec2 uv, float myViewZ, float near, float far, float dist) {
  float sceneZ = perspectiveDepthToViewZ(texture2D(depth, uv).x, near, far);
  return clamp((myViewZ - sceneZ) / max(dist, 0.001), 0.0, 1.0);
}
