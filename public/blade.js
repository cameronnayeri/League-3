/* Blades, blood and dust for any champion, every shape worked out in a shader: no pictures and no flat models. Ike uses it first (fx/ike.js).
   The way of working is Omie's (people/Omie/fx/VFX_LESSONS.md): a mark is left behind in the world by whatever passed, and every spot of it ages from the moment it was reached. Edges are crisp, gaps stay open, and only the hottest metal is brighter than white.

   const B = Blade.make(R, VX, Ground.of(R));                       // while loading
   every picture, for everything there is: B.put(B.STREAK, x, y, z, { dir: [dx, dy, dz], len, wide, k, seed })   then B.frame(items)
   k is the age from 0 to 1. dir is the way a piece points, it turns around that to face the camera. color: its own color for the edge and glow of metal, or for dust. side: its other direction, for a piece that lies in a plane of its own.

   Metal (STREAK, ARC, STAR, SLIVER) is drawn over the picture with its own glow, in vfx.js. Blood and dust (BURST, DROP, DUST, TUFT, BILLOW) stand in the street: houses hide them, the light of the day colours them. Stains lie on the street (ground.js), and so do signs round somebody's feet: B.sign(), three looks. */
import * as THREE from 'three';
import { GLSL } from './glsl.js';

const STREAK = 0, ARC = 1, STAR = 2, SLIVER = 3, BURST = 4, DROP = 5, DUST = 6, TUFT = 7, BILLOW = 8, PER = 20;
const COLOURS = { white: '#ffffff', cool: '#e4eefc', shade: '#8fa9cc', steel: '#ff3850', deep: '#8a0c20', glow: '#ff1c38', hot: '#ff2a4a', hotDeep: '#5a0618', blood: '#b30f26', bloodDark: '#17060b', bloodShine: '#ff5a62', dust: '#efe8db', dustMid: '#c9bfb0', dustDark: '#94897f' };

const VERT = `attribute vec4 iAt; attribute vec4 iDir; attribute vec4 iSide; attribute vec4 iSize; attribute vec4 iTint; uniform float uNear;
varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vT;
void main() { vec3 f = normalize(iDir.xyz), to = cameraPosition - iAt.xyz, s = dot(iSide.xyz, iSide.xyz) > 0.01 ? iSide.xyz : cross(to, f); s = normalize(s + vec3(1e-5, 0.0, 0.0));
  vP = position.xy * iSize.xy; vA = vec4(iAt.w, iDir.w, iSide.w, iSize.z); vB = vec4(iSize.xy, iSize.w, iTint.w); vT = iTint;
  vec3 transformed = iAt.xyz + f * vP.x + s * vP.y;
  #include <project_vertex>
  vec4 near = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + (iSize.z < 5.5 ? uNear : 0.0), -1.0), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; // blood starts inside a body and still shows
}`;
const HEAD = `varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vT; // vT: a color of its own (black: the usual one), and how thick a cut is
#define born vA.x
#define age vA.y
#define tone vA.z
#define kind vA.w
#define LEN vB.x
#define WIDE vB.y
#define own vB.z
float ease(float k) { k = 1.0 - clamp(k, 0.0, 1.0); return 1.0 - k * k * k; }
/* 1 where d is above 0, one pixel soft */
float crisp(float d) { return clamp(d / max(1e-4, fwidth(d)) + 0.5, 0.0, 1.0); }
`;
/* thrown liquid, below 0 inside. p from -1 to 1, thrown along +x from the left. grown: how far out it is, thin: how much of it has run out, spread: how wide the fan is */
const SPLAT = `
float rnd1(float i, float s) { return hash(ivec2(int(i), 17), s); }
float join(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float splat(vec2 p, float grown, float thin, float spread, float sd) {
  vec2 q = p - vec2(-0.42, 0.0); float d = length((q - vec2(0.2, 0.0)) * vec2(0.55, 1.0)) - 0.2 * grown * (1.0 - 1.25 * thin);
  for (int i = 0; i < 10; i++) { float f = float(i), a = ((f + 0.5) / 10.0 - 0.5 + (rnd1(f, sd) - 0.5) * 0.12) * spread, mid = 1.0 - abs(a) / max(0.01, spread), l = mix(0.4, 1.3, rnd1(f, sd + 1.0)) * mix(0.6, 1.0, mid) * grown, w = mix(0.03, 0.1, rnd1(f, sd + 2.0));
    vec2 v = vec2(cos(a), sin(a)); float t = dot(q, v), y = dot(q, vec2(-v.y, v.x)) - 0.05 * sin(t * 5.0 + rnd1(f, sd + 3.0) * 6.28);
    float from = thin * l * 0.92, u = clamp(t, from, l), arm = length(vec2(t - u, y)) - w * mix(1.5, 0.3, clamp(u / max(l, 0.01), 0.0, 1.0)) * (1.0 - 0.75 * thin);
    float drop = length((vec2(t - l, y)) * vec2(0.7, 1.0)) - w * 1.05 * (1.0 - 0.6 * thin); d = join(d, min(arm, drop), 0.05); }
  return d + 0.10 * (noise(vec2(length(q) * 4.5, atan(q.y, q.x) * 5.0), sd + 4.0) - 0.5) * smoothstep(0.1, 0.5, length(q)); } // torn along the way it flew
`;
/* anime dust, flat cel shapes, below 0 inside. tuft: a few sharp wedges kicked out of one spot toward +x, never two the same. billow: a thin tail over the street that swells into a low puff, thins to a neck and curls up into a big head at +x. Both leave in pieces */
const KICK = `
float tuft(vec2 p, float k, float sd) { float d = 9.0, big = floor(rnd1(1.0, sd) * 3.0);
  for (int i = 0; i < 4; i++) { float f = float(i), main = abs(f - big) < 0.5 ? 1.0 : 0.0, a = mix(-0.1, 0.3, (f + 0.8 * rnd1(f, sd + 1.0)) / 3.8), l = mix(mix(0.3, 0.62, rnd1(f, sd + 2.0)), 0.92, main) * ease(k / 0.35), from = l * smoothstep(0.25 + 0.2 * rnd1(f, sd + 3.0), 1.0, k), w = mix(0.05, 0.095, rnd1(f, sd + 4.0)) * mix(1.0, 1.5, main) * (1.0 - 0.7 * smoothstep(0.4, 1.0, k));
    vec2 v = vec2(cos(a), sin(a)), q = p - vec2(-0.44 + 0.1 * rnd1(f, sd + 5.0), -0.12 + 0.05 * f); float t = dot(q, v), y = dot(q, vec2(-v.y, v.x)) - mix(0.1, 0.4, rnd1(f, sd + 6.0)) * t * t + 0.03, u = clamp((t - from) / max(0.02, l - from), 0.0, 1.0);
    float h = w * 1.9 * pow(u + 1e-4, 0.55) * pow(1.0 - u + 1e-4, 0.85) * (y < 0.0 ? 0.75 : 1.0); d = min(d, max(abs(y) - h, max(from - t, t - l))); }
  return d; }
/* one lump. It grows, then a bite opens in it from below and eats it down to a sliver of its lit side */
float blob(vec2 p, vec2 c, float r, float k, float i, float sd) { float j = rnd1(i, sd), g = ease(k / (0.35 + 0.25 * max(0.0, c.x))), bite = smoothstep(0.36 + 0.24 * rnd1(i, sd + 9.0), 1.0, k); r *= mix(0.8, 1.22, j) * g; vec2 q = p - vec2(c.x + 0.07 * (j - 0.5), -0.6 + (c.y + 0.6) * (0.35 + 0.65 * g));
  return r < 0.012 ? 9.0 : max(length(q) - r, bite > 0.0 ? r * 1.12 * bite - length(q - vec2(-0.3, -0.75) * r * (1.0 - 0.8 * bite)) : -9.0); }
/* end: 0 seen from the side, 1 from behind, for dust thrown up or down the picture: the same lumps heaped up round the middle, with no tail */
float billow(vec2 p, float k, float sd, float end) { p.y = (p.y + 0.6) * mix(0.92, 1.4, rnd1(20.0, sd)) - 0.6; p.x -= (rnd1(21.0, sd) - 0.6) * 0.5 * (p.y + 0.6); p.y -= 0.04 * sin(p.x * 4.0 + sd);
  float d = blob(p, mix(vec2(0.42, -0.36), vec2(-0.12, -0.34), end), 0.23, k, 0.0, sd); d = join(d, blob(p, mix(vec2(0.66, -0.14), vec2(0.3, -0.36), end), 0.2, k, 1.0, sd), 0.04); d = join(d, blob(p, mix(vec2(0.56, 0.2), vec2(0.1, 0.02), end), 0.27, k, 2.0, sd), 0.04); d = join(d, blob(p, mix(vec2(0.3, 0.27), vec2(-0.26, -0.02), end), 0.16, k, 3.0, sd), 0.05); d = join(d, blob(p, mix(vec2(0.8, 0.12), vec2(0.42, -0.1), end), 0.15, k, 4.0, sd), 0.03);
  d = max(d, mix(0.1, 0.2, rnd1(22.0, sd)) * ease(k / 0.5) * (1.0 - end) - length(p - vec2(0.3, -0.02))); // the hook under the curl
  float low = join(blob(p, mix(vec2(-0.36, -0.44), vec2(-0.44, -0.4), end), 0.18, k, 5.0, sd), blob(p, mix(vec2(-0.55, -0.52), vec2(-0.68, -0.5), end), 0.1, k, 6.0, sd), 0.08); low = min(low, blob(p, mix(vec2(-0.08, -0.55), vec2(0.62, -0.5), end), 0.09, k, 7.0, sd));
  float thin = (1.0 - smoothstep(0.3, 0.7, k)) * (1.0 - smoothstep(0.15, 0.5, end)), u = clamp((p.x + 1.0) / 0.75, 0.0, 1.0), tail = max(abs(p.y + 0.56) - 0.085 * u * u * thin * smoothstep(-0.02, -0.4, p.x), p.x), neck = abs(length((p - vec2(0.1, -0.52)) * vec2(1.0, 0.8)) - 0.2) - (0.016 + 0.05 * clamp(p.x + 0.1, 0.0, 0.4)) * thin; neck = max(neck, -0.55 - p.y);
  if (thin > 0.02) low = min(low, min(max(tail, -1.0 - p.x), neck)); return max(min(d, low), -0.63 - p.y); }
`;
/* signs lying on the street round somebody's feet, below 0 inside, lengths in units with their feet at 0, 0. A slash runs out along +x, the sign on their back points along +x */
const SIGNS = `
float join(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
/* a bent spike from a to b, w thick at its fattest, which is mid of the way along (0: a thorn that grows out of something). bow: how far its middle is pushed aside */
float spike(vec2 p, vec2 a, vec2 b, float bow, float w, float mid) { vec2 v = b - a; float l = length(v); v /= l; p -= a; float t = dot(p, v) / l, y = dot(p, vec2(-v.y, v.x)) - bow * 4.0 * t * (1.0 - t), c = clamp(t, 0.0, 1.0);
  return length(vec2((t - c) * l * (t > 1.0 ? 2.6 : 1.0), y)) - w * (c < mid ? pow(c / mid, 0.75) : pow((1.0 - c) / (1.0 - mid), 0.95)); }
float oval(vec2 p, vec2 c, vec2 r, float a) { p = turn(-a) * (p - c); float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
/* 1. a clean cut: thin, long at both ends, a little crooked */
float cutLine(vec2 p, float sd) { float t = clamp((p.x - 62.0) / 140.0, 0.0, 1.0), j = hash(ivec2(3, 1), sd); p.y -= (j < 0.5 ? -1.0 : 1.0) * (22.0 * abs(t - 0.34) - 8.0) * mix(0.7, 1.0, hash(ivec2(4, 1), sd)); return spike(p, vec2(54.0, 0.0), vec2(212.0, 0.0), 0.0, 11.0, 0.27); }
/* the crescent on the back: d.x the crescent, d.y the thorn that grows out of it */
vec2 crescent(vec2 p, float grow) { float a = atan(p.y, p.x), r = length(p), smear = noise(vec2(a * 3.2, r / 3.4), 5.0), A = mix(0.62, 0.2, grow), w = mix(20.0, 40.0, grow); // two circles, one pushed aside: that is what draws the ends out so long
  vec2 d; float in1 = 128.0 - w * (cos(a + 0.12) - A); d.x = max(r - 128.0 - 9.0 * smear * smear * clamp(1.0 - abs(a) * 0.8, 0.0, 1.0), in1 - r + 1.0) + 60.0 * max(0.0, abs(a) - 1.35);
  float t = spike(p, vec2(218.0, 12.0), vec2(62.0, 0.0), 6.0, 12.5, 0.6); t = join(t, spike(p, vec2(112.0, 6.0), vec2(170.0, 50.0), 13.0, 10.0, 0.12), 4.0); t = join(t, spike(p, vec2(114.0, -6.0), vec2(162.0, -52.0), -13.0, 9.0, 0.12), 4.0); t = min(t, spike(p, vec2(150.0, -20.0), vec2(192.0, -30.0), -4.0, 3.6, 0.3)); d.y = t; /* a barbed thorn stuck in their back */
  return d; }
/* 2. a gouge torn into the street, wet and black, with barbs and a hole */
float gouge(vec2 p, float sd) { float m = hash(ivec2(5, 2), sd) < 0.5 ? -1.0 : 1.0; p.y *= m; p += (vec2(noise(p / 24.0 + time * 0.3, sd), noise(p / 24.0 - time * 0.25, sd + 2.0)) - 0.5) * 9.0;
  float d = spike(p, vec2(52.0, 3.0), vec2(220.0, -4.0), 9.0, 11.0, 0.27); d = join(d, spike(p, vec2(110.0, 10.0), vec2(76.0, 34.0), -9.0, 7.0, 0.0), 8.0); d = join(d, spike(p, vec2(122.0, 4.0), vec2(172.0, -22.0), 9.0, 7.0, 0.0), 8.0);
  return max(d, -oval(p, vec2(98.0, 9.5), vec2(17.0, 3.8), 0.03)); }
/* the same as spike, but it runs round: from angle a0 at r0 out to a1 at r1 */
float hook(vec2 p, float a0, float a1, float r0, float r1, float w, float mid) { float r = length(p), t = (atan(p.y, p.x) - a0) / (a1 - a0), c = clamp(t, 0.0, 1.0), y = r - mix(r0, r1, c * c * 0.6 + c * 0.4); return length(vec2((t - c) * abs(a1 - a0) * r * (t > 1.0 ? 2.6 : 1.0), y)) - w * (c < mid ? pow(c / mid, 0.75) : pow((1.0 - c) / (1.0 - mid), 0.95)); }
/* liquid ink on the back: two long tails, tongues that peel off them, a tall thorn in the middle, and holes */
float ink(vec2 p, float grow, float sd) { p += (vec2(noise(p / 30.0 + time * 0.4, sd), noise(p / 30.0 - time * 0.35, sd + 4.0)) - 0.5) * 9.0; float a = atan(p.y, p.x), g = mix(0.42, 1.0, grow);
  float r = length(p), w = mix(24.0, 36.0, grow), d = max(r - 122.0, 122.0 - w * (cos(a + 0.1) - mix(0.7, 0.16, grow)) - r) + 60.0 * max(0.0, abs(a) - 1.4); /* a crescent, the way look 1 has it */
  d = join(d, spike(p, vec2(94.0, 6.0), vec2(98.0 + 124.0 * g, -20.0 * g), 17.0 * g, 16.0, 0.3), 12.0); d = join(d, spike(p, vec2(108.0, -6.0), vec2(62.0, 6.0), -6.0, 11.0, 0.0), 10.0);
  if (grow > 0.7) { float k = smoothstep(0.7, 1.0, grow); d = join(d, spike(p, vec2(122.0, 10.0), vec2(122.0 + 50.0 * k, 10.0 + 32.0 * k), 11.0, 8.0, 0.0), 8.0); d = join(d, hook(p, -0.36, -0.36 - 0.42 * k, 114.0, 158.0, 9.0, 0.0), 8.0); d = join(d, hook(p, 0.5, 0.5 + 0.36 * k, 114.0, 150.0, 8.0, 0.0), 8.0);
    d = join(d, hook(p, -0.4, -0.4 + 0.36 * k, 98.0, 74.0, 7.0, 0.0), 8.0); d = join(d, hook(p, 0.42, 0.42 + 0.34 * k, 98.0, 80.0, 7.0, 0.0), 7.0); d = join(d, hook(p, -0.86, -0.86 - 0.24 * k, 114.0, 136.0, 6.0, 0.0), 6.0); }
  d = max(d, -hook(p, -0.24, -0.84, 111.0, 114.0, 5.0, 0.4)); d = max(d, -hook(p, 0.22, 0.72, 110.0, 114.0, 4.4, 0.4)); return max(d, -spike(p, vec2(118.0, 5.0), vec2(168.0, 4.0), 3.0, 5.5, 0.35)); }
/* 3. a claw of steel, ground on one side: d.x the claw, d.y below 0 on the bright side of its ridge. at: where it starts, to: its tip */
vec2 claw(vec2 p, vec2 at, vec2 to, float bow, float w) { vec2 v = to - at; float l = length(v); v /= l; vec2 q = p - at; float t = dot(q, v) / l, y = dot(q, vec2(-v.y, v.x)) - bow * 4.0 * t * (1.0 - t), c = clamp(t, 0.0, 1.0), h = w * (c < 0.24 ? pow(c / 0.24, 0.6) : pow((1.0 - c) / 0.76, 0.85));
  float d = length(vec2((t - c) * l, y)) - h; return vec2(max(d, w * 0.55 - length(q - v * l * 0.06 + vec2(-v.y, v.x) * w * -0.9)), y - h * 0.1); }
vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 bigClaw(vec2 p) { return nearer(claw(p, vec2(60.0, -22.0), vec2(204.0, 32.0), -22.0, 14.5), claw(p, vec2(112.0, -44.0), vec2(160.0, -22.0), -7.0, 4.6)); }
vec2 jaws(vec2 p, float grow, float both) { vec2 d = vec2(99.0, 1.0); float r = length(p), a = atan(p.y, p.x);
  for (int i = -2; i <= 2; i++) { float f = float(i), g = clamp(grow * 3.4 - abs(f), 0.0, 1.0), k = (i == 0 ? 1.4 : 1.0 - 0.13 * abs(f)); if (g <= 0.0) continue; vec2 q = turn(-f * 0.35 - 0.025 * sin(time * 2.2 + f * 1.7) * step(0.99, grow)) * p; q.x = 104.0 + (q.x - 104.0) / k; q.y /= k; vec2 e = claw(q, vec2(94.0, -32.0), vec2(94.0 + 56.0 * g, 30.0 * g), -14.0, 12.0 * g); e.x *= k; d = nearer(d, e); }
  if (both > 0.0) { float n = floor(a / 0.2618 + 0.5); for (float i = n - 1.0; i <= n + 1.0; i++) { float m = abs(i) > 12.5 ? 24.0 - abs(i) : abs(i); if (m < 3.5 || m == 4.0 || m == 12.0 || (m - 4.0) / 8.0 > both * 1.2) continue; vec2 e = claw(turn(-i * 0.2618) * p, vec2(101.0, -16.0), vec2(120.0, 15.0), -5.5, 5.2); d = nearer(d, e); } }
  return d; }
`;
const SIGN = `vec2 p = vec2(uv.x - strip.len * 0.5, uv.y) / p_zoom; s.alpha = 0.0; float r = length(p), age = strip.age, hot = p_hot, back = p_part, live = 0.5 + 0.5 * sin(time * 5.0 + strip.seed);
  float reach = 60.0 + 170.0 * (1.0 - pow(1.0 - clamp(age / 0.13, 0.0, 1.0), 3.0)), on = back > 0.5 ? 1.0 : crisp(reach - p.x) * step(20.0, p.x), run = back > 0.5 ? 0.0 : exp(-abs(p.x - 60.0 - age * 620.0) / 16.0) * step(age, 0.4), bright = max(p_flash, run); // it is cut from the body outward, and a glint runs after the edge
  vec3 rim = mix(cCool, cSteel, hot), dark = mix(cShade * 0.5, cDeep, hot), core = mix(cCool * 1.05, cWhite * 1.5, hot), halo = mix(cCool * 0.22, cGlow, hot); float show = 1.0, d = 99.0; vec3 c = vec3(0.0);
  if (back > 0.5) { rim = mix(cSteel * 0.55, cSteel, hot); dark = cDeep; core = mix(cSteel * 0.8, cWhite * 1.5, hot); halo = cGlow; show = mix(0.62, 1.0, hot); }
  if (p_look < 1.5) { /* white hot in a red rim */
    float t = 99.0; if (back > 0.5) { vec2 e = crescent(p, mix(0.25, 1.0, p_grow)); d = e.x; t = e.y + 60.0 * (1.0 - hot); } else { d = cutLine(p, strip.seed); }
    float w = back > 0.5 ? 4.2 : 2.6, comb = noise(vec2(back > 0.5 ? atan(p.y, p.x) * 5.0 : p.x / 40.0, (back > 0.5 ? r : p.y) / 2.6), strip.seed); c = mix(dark, rim, crisp(-d - 0.8)); c = mix(c, core, crisp(-d - w - 2.2 * comb));
    float all = d;
    if (back > 0.5 && t < 7.0) { c = mix(cBloodDark, c, crisp(t - 3.0)); c = mix(c, rim, crisp(-t)); c = mix(c, cBloodDark, crisp(-t - 3.2)); c = mix(c, core, crisp(-t - 10.0 + 1.5 * live)); } /* the thorn: a black heart in a red rim, cut free from the crescent by a dark line */
    all = min(all, t); s.alpha = max(crisp(-all), 0.8 * crisp(2.4 - min(d, t))); if (all > 0.0) c = cBloodDark; d = min(d, t); }
  else if (p_look < 2.5) { /* black liquid with a burning rim */
    d = back > 0.5 ? ink(p, p_grow, strip.seed) : gouge(p, strip.seed); float w = back > 0.5 ? 7.5 : 5.0, tip = smoothstep(110.0, 215.0, r); w *= back > 0.5 ? mix(1.0, 0.6, smoothstep(150.0, 215.0, r)) : mix(1.0, 0.6, smoothstep(140.0, 208.0, p.x)); vec3 lit = mix(rim, core, clamp(0.14 * tip * hot + bright, 0.0, 1.0));
    c = mix(mix(dark, lit, smoothstep(0.1, 0.75, d / w)), cBloodDark * 0.6, crisp(-d)); s.alpha = crisp(w - d); d -= w; }
  else { /* steel ground on one side */
    vec2 e = back > 0.5 ? jaws(p, p_grow, p_both) : bigClaw(p); d = e.x + 16.0 * max(0.0, noise(p / 8.0, strip.seed + 3.0) - 0.8); /* nicks in the edge */ c = mix(mix(dark, rim, 0.25), rim, crisp(-e.y)); c = mix(c, core, crisp(-e.y - 1.0) * crisp(2.6 + e.y * 0.9 + 1.5 * hot) ); c = mix(rim, c, crisp(-d - 1.3)); if (d > 0.0) c = cBloodDark; s.alpha = crisp(2.6 - d); d -= 1.0; }
  float rest = 1.0 - smoothstep(0.75, 1.0, r / 228.0), wisp = noise(p / 13.0 - normalize(p + 0.01) * time * 0.9, strip.seed + 8.0), glow = exp(-pow(max(d, 0.0) / 12.0, 1.3)) * (0.3 + 0.7 * wisp) * mix(0.05, 0.85 + 0.25 * live, hot) * rest;
  float lay = show * on * (1.0 - p_gone), body = s.alpha * lay * step(r, 227.0) * (back > 0.5 && p_look < 2.5 ? step(-60.0, p.x) : 1.0); c = mix(c, cWhite * 1.2, clamp(bright, 0.0, 1.0) * crisp(-d) * 0.8);
  s.base = vec3(0.0); s.alpha = max(body, 0.7 * hot * min(1.0, glow) * lay); /* the street goes dark round something that glows, or the red would turn pink on it by day */ s.glow = (c * body + halo * mix(1.0, 0.42, hot) * glow * lay * (1.0 - body)) * (1.0 - p_gone); /* light looks brighter than its number, so it has to leave faster than the ink */`;
const METAL = `uniform vec3 cWhite, cSteel, cShade, cDeep, cGlow, cHot, cHotDeep, cCool; uniform float uGlow;
void main() { vec3 c = vec3(0.0), rim = tone < 0.0 ? cCool : mix(cSteel, cHot, tone), deep = tone < 0.0 ? cShade : mix(cDeep, cHotDeep, tone), halo = tone < 0.0 ? cCool * 0.3 : mix(cGlow, cHot, tone); float a = 0.0, light = 0.0; if (dot(vT.rgb, vec3(1.0)) > 0.0) { rim = halo = vT.rgb; deep = vT.rgb * 0.3; }
  if (kind < 1.5) { /* a shing: a white hot middle in a colored rim, both ends drawn out long and thin, with one loose hair beside it. It is laid down from its start to its end and thins out in the same order.
       u: how far along (0 to 1), y: how far beside its middle line in units, + is the outside. A stab is straight with a slight bow, a cut runs round */
    float u, y, h, run; 
    if (kind < 0.5) { u = vP.x / LEN + 0.5; run = LEN; h = own; y = vP.y - own * 1.6 * (4.0 * u * (1.0 - u) - 0.6); }
    else { float R = LEN / 2.6; u = atan(vP.y, vP.x) / own + 0.5; run = R * own; h = R * vT.w * 0.5; y = length(vP) - R + h * 0.9; }
    float front = ease(age / 0.42), old = clamp((age - 0.22 - 0.3 * u) / 0.48, 0.0, 1.0), on = step(0.0, u) * step(u, front), fat = u < 0.62 ? pow(max(0.0, u / 0.62), 1.4) : pow(max(0.0, (1.0 - u) / 0.38), 1.05); fat = max(fat, 0.0);
    float comb = noise(vec2(u * run / 90.0, y / 3.2), born), half1 = h * fat * (1.0 - old) + 0.7 * smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u) * (1.0 - old), core = half1 * (0.8 - 0.55 * old) - h * 0.07 * (0.4 + comb);
    float e = half1 - abs(y + h * 0.16 * (comb - 0.5)), split = crisp(noise(vec2(u * run / 120.0, y / 2.2), born + 5.0) - 0.7) * smoothstep(0.62, 0.8, u); // the end splits into strands
    a = crisp(e) * on * (1.0 - 0.85 * split); c = mix(deep, rim, crisp(e - half1 * 0.14)); c = mix(c, cWhite * 1.6, crisp(core - abs(y)) * (1.0 - split));
    for (int i = 0; i < 1; i++) { float f = float(i), g = hash(ivec2(i, 7), born), from = 0.12 + 0.3 * g + 0.08 * f, to = from + 0.3 + 0.25 * hash(ivec2(i, 8), born), v = clamp((u - from) / (to - from), 0.0, 1.0), off = (i == 1 ? -1.0 : 1.0) * h * (1.0 + 0.5 * f * v + 0.7 * v), w = 1.0 * sin(3.14159 * v) * (1.0 - old), t = crisp(w - abs(y - off)) * step(0.2, w) * on; a = max(a, t); c = mix(c, mix(rim, cWhite, 0.55 * sin(3.14159 * v)), t * (1.0 - crisp(e))); }
    light = step(0.0, u) * (1.0 - smoothstep(front - 0.16, front + 0.001, u) * step(front, 0.999)) * exp(-max(0.0, abs(y) - half1 * 0.8) / max(3.0, h * 0.45)) * smoothstep(0.02, 0.45, u) * smoothstep(1.0, 0.75, u) * (1.0 - old) * 0.42;
    if (kind < 0.5) light *= 1.0 - smoothstep(0.32, 0.48, abs(vP.y) / WIDE); else light *= 1.0 - smoothstep(1.05, 1.28, length(vP) / (LEN / 2.6));
  } else if (kind < 2.5) { /* a glint: a star with hollow sides and one long ray */
    float k = age < 0.22 ? age / 0.22 : 1.0 - (age - 0.22) / 0.78, s = own * (0.15 + 0.85 * k); vec2 q = abs(vP) / vec2(s, s * 0.52); float d = 1.0 - pow(q.x + 1e-4, 0.55) - pow(q.y + 1e-4, 0.55);
    a = crisp(d) * smoothstep(0.0, 0.08, k); c = mix(rim, cWhite * 1.8, crisp(d - 0.12)); float r = length(vP) / own; light = exp(-r * r * 9.0) * k * k * 0.75;
  } else { /* a sliver: a splinter of light, a hot bit in the blood, or a line of speed */
    float u = vP.x / LEN + 0.5, h = own * (u > 0.8 ? (1.0 - u) / 0.2 : u / 0.8) * (1.0 - age * age), e = h - abs(vP.y); a = crisp(e) * step(0.12, h); c = mix(rim, cWhite * 1.2, crisp(e - h * 0.45) * (1.0 - age)); a *= 1.0 - 0.6 * age; light = exp(-abs(vP.y) / max(1.0, own * 1.4)) * sin(3.14159 * clamp(u, 0.0, 1.0)) * (1.0 - age) * 0.5 * (1.0 - smoothstep(0.3, 0.5, abs(vP.y) / WIDE)); }
  gl_FragColor = vec4(c * a + halo * light * uGlow * (1.0 - 0.9 * a), a); }`; // the glow stays off the metal, or the white turns pink
const STUFF = `uniform vec3 cBlood, cBloodDark, cBloodShine, cDust, cDustMid, cDustDark;
/* wet: a dark rim, the body, and a hard shine on the side turned to the light. d in units */
vec3 wet(float d, float thick) { vec2 g = vec2(dFdx(d), dFdy(d)); float up = dot(g / max(1e-5, length(g)), normalize(vec2(-0.55, 0.83))); vec3 c = mix(cBloodDark, cBlood, crisp(-d - thick * (0.75 - 0.5 * up))); return mix(c, cBloodShine, crisp(-d - thick * 1.1) * crisp(thick * 2.3 + d) * smoothstep(0.55, 0.7, up)); }
void main() { vec3 c = cBlood; float a = 0.0;
  if (kind < 4.5) { vec2 p = vP / (LEN * 0.5); float d = splat(p, ease(age / 0.42), smoothstep(0.28, 1.0, age), own, born); a = crisp(-d); c = wet(d * LEN * 0.5, max(1.2, LEN * 0.012)); }
  else if (kind < 5.5) { /* a drop and the string it pulls behind it, which breaks into beads */
    float b = LEN * 0.5 - own - vP.x, T = max(1.0, LEN - 2.0 * own), k = clamp(b / T, 0.0, 1.0), neck = noise(vec2(b / (own * 1.7), 3.0), born), h = own * pow(1.0 - k, 0.8) * mix(1.0, 0.25 + 1.1 * smoothstep(0.35, 0.6, neck), smoothstep(0.08, 0.35, k)) * mix(1.0, 0.55, smoothstep(0.0, 0.3, k));
    float d = b < 0.0 ? length(vec2(b, vP.y)) - own : abs(vP.y) - h; a = crisp(-d) * step(b, T); c = wet(d, own * 0.24); }
  else if (kind > 6.5) { /* anime dust: one flat light color, with a shade and a dark edge where the shape turns away from the light, cut as hard as paper */
    bool t = dot(vT.rgb, vec3(1.0)) > 0.0, tf = kind < 7.5; vec2 p = vP / (tf ? LEN : LEN * 0.5), away = vec2(0.35 * own, -0.94); float s = tf ? 0.05 : 0.1, n = 0.6 + 0.8 * noise(p * 3.0, born + 3.0);
    float d = tf ? tuft(p, age, born) : billow(p, age, born, tone), d1 = tf ? tuft(p + away * s * n, age, born) : billow(p + away * s * 1.5 * n, age, born, tone), d2 = tf ? tuft(p + away * s * 0.4, age, born) : billow(p + away * s * 0.5 * n, age, born, tone); a = crisp(-d);
    c = mix(t ? vT.rgb * vec3(0.33, 0.32, 0.34) : cDustDark, t ? vT.rgb * vec3(0.62, 0.6, 0.6) : cDustMid, crisp(-d2)); c = mix(c, t ? vT.rgb : cDust, crisp(-d1)); }
  else { /* dust: a few round lumps low over the street. They swell, then wear away from the thin places in, so a puff breaks up instead of fading */
    vec2 p = vP / (vec2(LEN, WIDE) * 0.5), w = vec2(noise(p * 2.6 + age * 0.8, born), noise(p * 2.6 - age * 0.6, born + 9.0)) - 0.5, q = p + w * 0.34; float best = -1.0, shade = 0.0, g = ease(age / 0.6);
    for (int i = 0; i < 7; i++) { float f = float(i), r = mix(0.34, 0.54, hash(ivec2(i, 3), born)) * (0.45 + 0.55 * g); vec2 m = vec2(mix(-0.52, 0.52, (f + 0.5) / 7.0) * (0.45 + 0.55 * g), -0.42 + 0.55 * hash(ivec2(i, 5), born) * (1.0 - abs(f - 3.0) / 4.0) + 0.16 * g), v = (q - m) / r; float h = 1.0 - dot(v, v); h = h > 0.0 ? sqrt(h) * r : h; if (h > best) { best = h; shade = dot(v, vec2(-0.45, 0.8)); } }
    float worn = noise(p * vec2(3.4, 4.2) + vec2(0.0, -age), born + 21.0), cut = smoothstep(0.4, 1.0, age) * 0.6; a = crisp(best - cut * (0.25 + 0.95 * worn)) * (0.94 - 0.35 * age) * smoothstep(-1.0, -0.8, p.y);
    bool t = dot(vT.rgb, vec3(1.0)) > 0.0; c = mix(t ? vT.rgb * vec3(0.33, 0.32, 0.34) : cDustDark, t ? vT.rgb * vec3(0.62, 0.6, 0.6) : cDustMid, crisp(shade + 0.38 + 0.4 * w.x)); c = mix(c, t ? vT.rgb : cDust, crisp(shade - 0.22 + 0.4 * w.y)); }
  if (a < 0.004) discard; vec3 outgoingLight = c; vec4 diffuseColor = vec4(c, 1.0);
  #include <opaque_fragment>
  gl_FragColor = vec4(linearToOutputTexel(vec4(gl_FragColor.rgb, 1.0)).rgb * a, a); }`;
const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

const tints = new Map(), tintOf = h => { let c = tints.get(h); if (!c) { const k = new THREE.Color(h); tints.set(h, c = [Math.max(.001, k.r), k.g, k.b]); } return c; };
/* one draw call for all pieces of a material, however many */
function heap(mat) { const geo = new THREE.InstancedBufferGeometry(); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.instanceCount = 0; let room = 0, buf, n = 0;
  const grow = to => { const old = buf && buf.array; if (room) geo.dispose(); room = to; buf = new THREE.InstancedInterleavedBuffer(new Float32Array(to * PER), PER).setUsage(THREE.DynamicDrawUsage); if (old) buf.array.set(old); ['iAt', 'iDir', 'iSide', 'iSize', 'iTint'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); }; grow(64);
  return { geo, mat, add(kind, x, y, z, q) { if (n === room) grow(room * 2); const d = q.dir || [1, 0, 0], s = q.side || [0, 0, 0], c = q.color ? tintOf(q.color) : [0, 0, 0]; buf.array.set([x, y, z, q.seed || 0, d[0], d[1], d[2] || 0, q.k || 0, s[0], s[1], s[2] || 0, q.tone || 0, q.len, q.wide || q.len, kind, q.own || 0, c[0], c[1], c[2], q.thick ?? .34], n++ * PER); },
    flush() { geo.instanceCount = n; if (n) { buf.clearUpdateRanges(); buf.addUpdateRange(0, n * PER); buf.needsUpdate = true; } const was = n; n = 0; return was; } }; }

export function make(R, VX, G) {
  const C = Object.fromEntries(Object.entries(COLOURS).map(([k, c]) => ['c' + k[0].toUpperCase() + k.slice(1), { value: new THREE.Color(c) }])), nums = { uGlow: { value: 1 }, uNear: { value: 70 } }, uniforms = { ...C, ...nums };
  const head = 'precision highp float; precision highp int;\n' + HEAD + GLSL.NOISE;
  const metal = heap(new THREE.ShaderMaterial({ name: 'blade metal', vertexShader: VERT, fragmentShader: head + METAL, ...over, depthTest: false, uniforms: { ...uniforms } }));
  const stuff = heap(R.mooded(new THREE.ShaderMaterial({ name: 'blade blood and dust', vertexShader: VERT, fragmentShader: head + SPLAT + KICK + STUFF, ...over, uniforms: { ...uniforms } }), 1));
  const mesh = new THREE.Mesh(metal.geo, metal.mat), scene = new THREE.Scene(), layer = { scene, on: false, glow: .12, from: 1 }; mesh.frustumCulled = false; scene.add(mesh); VX.layer(layer);
  const model = R.single(stuff.geo, stuff.mat, 6);
  const stains = G && G.surface({ name: 'blood', params: { gone: 0, fan: 2 }, uniforms: { cBlood: C.cBlood, cBloodDark: C.cBloodDark }, head: 'uniform vec3 cBlood, cBloodDark;\nfloat crisp(float d) { return clamp(d / max(1e-4, fwidth(d)) + 0.5, 0.0, 1.0); }' + SPLAT,
    surface: `vec2 p = vec2(uv.x / strip.len * 2.0 - 1.0, uv.y / strip.wide * 2.0); float d = splat(p, 0.55 + 0.45 * smoothstep(0.0, 0.12, strip.age), 0.0, p_fan, strip.seed), dry = smoothstep(0.0, 3.0, strip.age);
      s.alpha = crisp(-d) * (0.92 - 0.2 * dry) * (1.0 - p_gone) /* once it lies there only how much shows changes, never its shape */; s.base = mix(cBloodDark, cBlood, crisp(-d - 0.05 - 0.09 * noise(vec2(p.x * 2.0, p.y * 7.0), strip.seed + 6.0)) * (0.75 - 0.6 * dry) * (1.0 - smoothstep(-0.25, 0.3, p.x))); /* black at the rim like ink, red where it is thick, near where it came from */` });
  const signs = G && G.surface({ name: 'signs', params: { look: 1, part: 0, grow: 1, hot: 0, gone: 0, both: 0, flash: 0, zoom: 1 }, uniforms: { cBloodDark: C.cBloodDark, cSteel: C.cSteel, cDeep: C.cDeep, cGlow: C.cGlow, cWhite: C.cWhite, cCool: C.cCool, cShade: C.cShade }, head: 'uniform vec3 cBloodDark, cSteel, cDeep, cGlow, cWhite, cCool, cShade;\nfloat crisp(float d) { return clamp(d / max(1e-4, fwidth(d)) + 0.5, 0.0, 1.0); }\nfloat rnd1(float i, float s) { return hash(ivec2(int(i), 17), s); }' + SIGNS, surface: SIGN });
  let cold = 4; // the first pictures draw one piece nobody sees, or the first stab of a fight would stop the game for a moment
  return { STREAK, ARC, STAR, SLIVER, BURST, DROP, DUST, TUFT, BILLOW,
    put(kind, x, y, z, q) { (kind < BURST ? metal : stuff).add(kind, x, y, z, q); },
    /* a stain on the street, asked for again every picture. x, y: where the blood came from, dx, dy: the way it was thrown */
    stain(q) { if (stains) stains.strip({ ...q, x: q.x - (q.dx ?? 1) * q.len * .29, y: q.y - (q.dy || 0) * q.len * .29 }); },
    /* one slash (part 0) or the sign on somebody's back (part 1), asked for again every picture. x, y: their feet, dx, dy: the way it points. look 1 to 3, grow: how much of it is there, hot 0 to 1, gone 0 to 1, both 1: joined with the other part, flash, zoom, age and seed */
    sign(q) { const l = Math.hypot(q.dx, q.dy) || 1, s = 460 * (q.zoom || 1); if (signs) signs.strip({ ...q, x: q.x - q.dx / l * s / 2, y: q.y - q.dy / l * s / 2, len: s, wide: s }); },
    look(o) { for (const k in o) { const c = C['c' + k[0].toUpperCase() + k.slice(1)]; if (c) c.value.set(o[k]); } if (o.glow1 != null) nums.uGlow.value = o.glow1; if (o.bloom != null) layer.glow = o.bloom; },
    frame(items) { if (cold && cold--) { metal.add(SLIVER, 0, 0, -900, { len: 1, own: .1 }); stuff.add(DROP, 0, 0, -900, { len: 1, own: .1 }); } layer.on = metal.flush() > 0; if (stuff.flush()) items.push({ model }); } }; }
if (typeof window !== 'undefined') window.Blade = { make }; // for the files that are not modules
