/* Melted street: thick, nearly black liquid with a raised lip. A material for ground.js, not an ability: nothing in here knows who made it, or when.
   One shader, a look is a set of numbers (LOOKS: W is the one abilities use, A, B and C are the study it came from), every number a slider in the test bench (Workshop, Ground surfaces).

   const tar = Tar.make(Ground.of(R)); tar.look('A');          // while loading
   every picture: tar.strip({ x, y, dx, dy, len: 600, wide: 220, age, seed })          // it is simply there
   or, melted by something that runs along it: speed (units a second), left (seconds until it is gone), stop (how far it got, if it was stopped). Each spot then goes from
   white hot to orange to dull red to black by its own age. The middle, where the laser cut, stays hot the longest. Something falling in: cx, cy (along the strip, off its middle) and ca, seconds since then

   How it is made: the outline is a distance, the thickness follows from the distance (lip, basin, folds), the way it faces follows from the thickness,
   and everything that shines (sky, houses, glints, lights) only looks at the way it faces. So they always agree. */
import { MANY } from './glsl.js';

const N = 7, M = 11; // tongues, droplets

/* what each number does, and its slider: [name, from, to, step] */
export const DIALS = {
  big: ['Shape: large lobes (units)', 0, 80, 1], mid: ['Shape: medium waves', 0, 40, 1], tongue: ['Shape: tongues', 0, 60, 1], drops: ['Shape: droplets', 0, 2, .05],
  bead: ['Edge bead: how high', 0, 6, .1], rim: ['Lip: how wide', 4, 80, 1], rimH: ['Lip: how high', 0, 40, .5], level: ['Lip: basin level beside it', 0, 1, .02], fold: ['Folds near the edge', 0, 4, .05], broad: ['Broad swells inside', 0, 30, .5],
  stain: ['Shape: dark wet street out to the true edge', 0, 1, .02], heat: ['Melting: brightness', 0, 3, .05], boil: ['Melting: how rough the surface is', 0, 20, .5], splash: ['Something falls in: waves', 0, 20, .5], ink: ['Ink: how light', 0, 4, .05], sky: ['Sky: brightness', 0, 3, .05], walls: ['Houses: brightness', 0, 1, .01], lamps: ['Windows: brightness', 0, 1, .01], tall: ['Houses: units that fit in', 100, 900, 10], soft: ['Reflection: blur', 0, 5, .1], edge: ['Reflection: how soft its edges are', .02, .5, .01], rag: ['Reflection: how torn its edges are', 0, 1, .02], bend: ['Reflection: how much the surface bends it', 0, 3, .05], patch: ['Reflection: dull patches', 0, 1, .02],
  cool: ['Heat: seconds until it is black', .2, 2.5, .05], resid: ['Heat: what stays in the cracks', 0, 2, .05], hue: ['Heat: colour, red to gold', -1, 1, .05], bubble: ['Heat: bubbles', 0, 2, .05],
  lipLight: ['Lights: on the lip', 0, 3, .05], glint: ['Glints: strength', 0, 4, .05], thin: ['Glints: how thin', 0, 1, .01], gaps: ['Glints: how broken', 0, 1, .01], streak: ['Glints: long streaks inside', 0, 3, .05], sheen: ['Soft shine on the lip', 0, 2, .05], spread: ['Lights: how spread out', 0, 1, .02], light: ['Lights: sharp glints', 0, 6, .1], lightSoft: ['Lights: soft shine', 0, 3, .05], flat: ['Flat tones instead of smooth ones', 0, 1, .05] };
export const LOOKS = {
  /* mostly B's torn reflections, C's deep blacks and clean highlights, A's thick lip and folds */
  W: { name: 'Meltdown', cool: 1, resid: .7, hue: 0, bubble: 1, stain: .42, heat: 1, boil: 7, splash: 9, bead: 2.4, lipLight: 1, big: 25, mid: 13, tongue: 34, drops: 1.1, rim: 30, rimH: 12, level: .36, fold: .55, broad: 9, ink: .9, sky: .74, walls: .03, lamps: .02, tall: 470, soft: 3.6, edge: .24, rag: .42, bend: 1.4, patch: .5, streak: .4, glint: 1.05, thin: .5, gaps: .5, sheen: .36, spread: .5, light: 1.1, lightSoft: .9, flat: .12 },
  A: { cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Heavy tar', bead: 2.6, lipLight: 1, big: 40, mid: 10, tongue: 40, drops: 1, rim: 40, rimH: 15, level: .3, fold: 1.1, broad: 7, ink: 1, sky: .6, walls: .05, lamps: .025, tall: 520, soft: 3, edge: .22, rag: .55, bend: 1, patch: .7, streak: .6, glint: 2.2, thin: .72, gaps: .45, sheen: .35, light: 2.6, lightSoft: .35, flat: 0 },
  B: { cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Glossy melted asphalt', bead: 1.8, lipLight: 1.2, big: 34, mid: 7, tongue: 30, drops: .7, rim: 24, rimH: 9, level: .5, fold: .45, broad: 11, ink: 1.2, sky: 1.45, walls: .05, lamps: .05, tall: 430, soft: 1.8, edge: .12, rag: .35, bend: 1.7, patch: .3, streak: 1.2, glint: 1.7, thin: .6, gaps: .4, sheen: .5, light: 2.4, lightSoft: .8, flat: 0 },
  C: { cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Stylized viscous liquid', bead: 2.4, lipLight: 1.4, big: 46, mid: 4, tongue: 46, drops: 1.3, rim: 32, rimH: 14, level: .3, fold: 0, broad: 9, ink: 1.4, sky: .85, walls: 0, lamps: 0, tall: 500, soft: 3.4, edge: .03, rag: .3, bend: 1.2, patch: 0, streak: 1, glint: 2.4, thin: .5, gaps: .3, sheen: .6, light: 3.2, lightSoft: .5, flat: 1 } };
const KEYS = Object.keys(DIALS);

/* what thick() needs to know at one of its three spots: broad swells, boiling, and two for the folds */
const askThick = (ask, p, i) => [ask(i, `(${p}) / vec2(170.0, 105.0) + time * vec2(0.035, 0.022)`, 'strip.seed + 13.0'), ask(i + 3, `(${p}) / 27.0 + (1.0 - exp(-2.2 * born)) * vec2(1.1, -0.8)`, 'strip.seed + 19.0'), ask(i + 6, `(${p}) / 42.0`, 'strip.seed + 15.0'), ask(i + 9, `(${p}) / 80.0`, 'strip.seed + 17.0')].join(' ');

/* both are texts, made with one of the two ways to look up many noises: MANY.load or MANY.draw in glsl.js */
const HEAD = ({ head, get, ask, three, look }) => `uniform int uOne; // always 1, so the loops below stay loops: with a plain number the graphics compiler writes every round out in full, and this shader took 20 seconds to load in Firefox
${KEYS.map(k => `uniform float t_${k};`).join(' ')}
/* the colour of something this hot: 0 a last dull red, .5 orange, 1 nearly white */
vec3 burn(float T) { vec3 c = mix(vec3(0.045, 0.002, 0.0), vec3(0.62, 0.035, 0.003), smoothstep(0.0, 0.3, T)); c = mix(c, vec3(1.25, 0.24, 0.012), smoothstep(0.26, 0.55, T)); c = mix(c, vec3(1.6, 0.72, 0.1), smoothstep(0.52, 0.78, T)); c = mix(c, vec3(1.7, 1.5, 0.85), smoothstep(0.78, 1.0, T)); return c * vec3(1.0, 1.0 + 0.55 * t_hue, 1.0); }
float born, gone; vec2 fell; // of this spot: seconds since it melted, and how far the whole strip is on its way out, 0 to 1. Where something fell in, from the middle
uniform sampler2D pieces; // the tongues and droplets of each strip, worked out in pieceOf() below: they are the same for all of its pixels
${head(30)} // many noises, each with a slot: see MANY in glsl.js. shape() uses slots 0 to 17, then the same slots are used again for everything else
float wob(vec2 p, float s) { return noise(p, s) * 2.0 - 1.0; }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; } // two shapes that flow into each other
vec3 melt(vec3 a, vec3 b, float k) { vec3 h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/* From here on everything is done for three spots at once, one in each part of a vec3: here, a step along x and a step along y. That gives the slopes, and is far quicker to load than going round three times */
/* how far the pool reaches at the three spots, half of both sides together */
vec3 half3;
/* the outline: below 0 inside. X and Y from the middle of the strip, X.z is X.x and Y.y is Y.x. Each side wanders by itself */
vec3 shape(vec3 X, vec3 Y) { float hx = strip.len * 0.5, hy = strip.wide * 0.5 - 3.0; float sd = strip.seed;
  ${ask(3, 'vec2(X.x / 118.0, 1.7)', 'sd + 2.0')} ${ask(4, 'vec2(X.y / 118.0, 1.7)', 'sd + 2.0')} ${ask(5, 'vec2(X.x / 96.0, 8.3)', 'sd + 3.0')} ${ask(6, 'vec2(X.y / 96.0, 8.3)', 'sd + 3.0')} ${ask(7, 'vec2(Y.x / 60.0, 4.0)', 'sd')} ${ask(8, 'vec2(Y.z / 60.0, 4.0)', 'sd')}
  vec2 a = vec2(X.x, Y.x), b = vec2(X.y, Y.y), c = vec2(X.z, Y.z); ${ask(9, 'a / 58.0', 'sd + 6.0')} ${ask(10, 'b / 58.0', 'sd + 6.0')} ${ask(11, 'c / 58.0', 'sd + 6.0')} ${ask(12, 'a / 150.0', 'sd + 7.0')} ${ask(13, 'b / 150.0', 'sd + 7.0')} ${ask(14, 'c / 150.0', 'sd + 7.0')} ${ask(15, 'a / 24.0', 'sd + 9.0')} ${ask(16, 'b / 24.0', 'sd + 9.0')} ${ask(17, 'c / 24.0', 'sd + 9.0')}
  ${look(0, 18)}
  /* smoothstep: bays and lobes with calm stretches, not waves. One end narrower */
  vec4 bay = t_big * smoothstep(0.15, 0.85, vec4(${get(3)}, ${get(4)}, ${get(5)}, ${get(6)})); vec2 less = t_big * smoothstep(0.55, 1.0, X.xy / strip.len * 2.0 * texelFetch(pieces, ivec2(${2 * N + M}, int(p_row)), 0).x); vec3 up = (hy - bay.xyx) - 0.3 * less.xyx, low = (hy - bay.zwz) - 0.2 * less.xyx; half3 = (up + low) * 0.5;
  vec3 curve = min(half3, hx) * mix(vec3(0.72), vec3(1.0), lessThan(X, vec3(0.0))), qx = abs(X + 7.0 * (vec3(${get(7)}, ${get(7)}, ${get(8)}) * 2.0 - 1.0)) - (hx - 5.0) + curve, qy = abs(Y - (up - low) * 0.5) - half3 + curve; // one end blunter than the other
  vec3 ox = max(qx, 0.0), oy = max(qy, 0.0), d = sqrt(ox * ox + oy * oy) + min(max(qx, qy), 0.0) - curve - 2.0;
  d += t_mid * (${three(9)} * 2.0 - 1.0) * smoothstep(0.42, 0.7, ${three(12)}); // waves only here and there
  for (int i = 0; i < ${N} * uOne; i++) { vec4 q = texelFetch(pieces, ivec2(i * 2, int(p_row)), 0); vec2 w = texelFetch(pieces, ivec2(i * 2 + 1, int(p_row)), 0).xy; vec3 x = X - q.x, y = Y - q.y, k = clamp((x * q.z + y * q.w) / dot(q.zw, q.zw), 0.0, 1.0); k = k * k * (3.0 - 2.0 * k) * 0.35 + k * 0.65; x -= q.z * k; y -= q.w * k; d = melt(d, max(sqrt(x * x + y * y) - mix(vec3(w.x), vec3(w.y), sqrt(k)), min(d, -14.0)), 26.0); } // it only adds at the edge: deep inside, the pool stays as it was
  for (int i = 0; i < ${M} * uOne; i++) { vec4 q = texelFetch(pieces, ivec2(${2 * N} + i, int(p_row)), 0); vec3 x = (X - q.x) / q.z, y = (Y - q.y) / q.w; d = melt(d, (sqrt(x * x + y * y) - 1.0) * min(q.z, q.w), 5.0); }
  if (p_speed > 0.0) { vec3 x = X + hx, a = strip.age - x / p_speed, w = clamp(a / 0.13, 0.0, 1.0), k = (a - 0.13) / 0.05; float front = min(strip.age * p_speed, p_stop); // only as far as it is melted. A fresh spot starts narrow and pushes the street aside, a little too far, then settles
    d += (1.0 - w * (2.0 - w)) * strip.wide * 0.24 - 5.0 * exp(-k * k); if (front < strip.len - 1.0 || p_stop < strip.len - 1.0) d = -melt(-d, front - x - Y * Y * 0.0016 + 5.0 * (${three(15)} * 2.0 - 1.0), 22.0); }
  return d; }
/* how wide the lip is here. n: a noise */
float lipAt(vec2 p, float n) { return min(half3.x * 0.66, t_rim * mix(0.45, 1.5, n) * mix(0.75, 1.2, smoothstep(-0.4, 0.4, p.y / strip.wide))); } // never so wide that two lips meet in a narrow place
/* how thick it is, from how far inside: it swells up at once at the edge, stands as a lip, then sinks into the basin. lip: how wide the lip is there. It uses slots 0 to 11, asked for in askThick() */
vec3 thick(vec3 d, vec3 X, vec3 Y, float lip) { vec3 t = max(-d, 0.0), k; float a = lip * 0.36; vec3 rise = 1.0 - min(t / a, 1.0), h = t_rimH * mix(mix(vec3(1.0), vec3(t_level), smoothstep(a, lip, t)), sqrt(max(vec3(0.0), 1.0 - rise * rise)), lessThan(t, vec3(a)));
  k = (t - 5.0) / 3.2; h += t_bead * exp(-k * k); // the skin pulled tight along the edge: where the thin glints sit
  h += t_broad * (${three(0)} * 2.0 - 1.0) * smoothstep(lip * 0.7, lip + 26.0, t); // it never quite stops moving
  if (born < t_cool && born > 0.0) h += (1.0 - smoothstep(0.1, 0.95, born / t_cool)) * t_boil * (${three(3)} * 2.0 - 1.0) * smoothstep(0.0, 14.0, t); // it stiffens as it cools
  if (p_ca >= 0.0) { vec3 x = (X - fell.x) * 0.8, y = Y - fell.y, r = sqrt(x * x + y * y) - 24.0; float run = p_ca * 330.0; k = (r - run * 0.75) / (26.0 + run * 0.3); h += t_splash * exp(-p_ca * 3.4) * sin((r - run) * 0.115) * exp(-k * k) * smoothstep(0.0, 10.0, t); }
  h += t_fold * sin((t + 13.0 * (${three(6)} * 2.0 - 1.0)) * 0.36) * smoothstep(0.0, a * 1.5, t) * exp(-max(t - a, 0.0) / (lip * 0.8)) * smoothstep(0.4, 0.75, ${three(9)}) * 1.5; // folds run along the edge and die out toward the middle
  return h; }
float step2(float lo, float hi, float v) { float m = (lo + hi) * 0.5, w = clamp(fwidth(v), 0.0001, (hi - lo) * 1.5 + 0.02); return mix(smoothstep(lo, hi, v), smoothstep(m - w, m + w, v), t_flat); } // smooth, or one hard edge when tones are flat
/* a fixed light far away, seen in the surface: only where the surface faces just right, so it draws thin lines along the lip */
float glintOf(vec3 n, vec3 h) { float k = dot(n, normalize(h)); return step2(mix(0.955, 0.991, t_thin), mix(0.985, 0.9985, t_thin), k); }
/* the lights of effects, each looked at once: lit is lightAt(at, n), a and b are lightShine(at, na, sharpA) and lightShine(at, nb, 9.0) of gfx.js */
void lights(vec3 at, vec3 n, vec3 na, vec3 nb, float sharpA, out vec3 lit, out vec3 a, out vec3 b) { vec3 eye = normalize(at - cameraPosition), ra = reflect(eye, na), rb = reflect(eye, nb); lit = a = b = vec3(0.0);
  for (int i = 0; i < lMany; i++) { vec4 q = texelFetch(lData, ivec2(0, i), 0); vec3 to = q.xyz - at, c = texelFetch(lData, ivec2(1, i), 0).rgb; float d2 = dot(to, to), k = max(0.0, 1.0 - d2 / (q.w * q.w)); c *= k; to /= sqrt(d2 + 1.0); lit += c * k * (0.3 + 0.7 * max(0.0, dot(n, to))); a += c * pow(max(0.0, dot(ra, to)), sharpA); b += c * pow(max(0.0, dot(rb, to)), 9.0); } }`;

const LOOK = ({ get, ask, look }) => `vec2 p = uv - vec2(strip.len * 0.5, 0.0); if (max(abs(p.x) - strip.len * 0.5, abs(p.y) - strip.wide * 0.5) > uPad2) { s.alpha = 0.0; return; }
  born = p_speed > 0.0 ? strip.age - uv.x / p_speed : 9.0; gone = p_speed > 0.0 ? clamp(1.0 - p_left / 0.25, 0.0, 1.0) : 0.0; fell = vec2(p_cx - strip.len * 0.5, p_cy);
  float px = max(length(dFdx(uv)), length(dFdy(uv))), e = clamp(px, 1.0, 4.0), d; vec3 X = vec3(p.x, p.x + e, p.x), Y = vec3(p.y, p.y, p.y + e); /* here, a step along x and a step along y. From far away the slopes are taken over a whole pixel, or the glints would sparkle */
  ${ask(0, 'at / 40.0', '41.0')} ${ask(1, 'at / 13.0', '43.0')} ${ask(2, 'at / 34.0', '45.0')} vec3 ds = shape(X, Y); d = ds.x; float eat = 0.65 * ${get(0)} + 0.35 * ${get(1)}, worn = ${get(2)} * 2.0 - 1.0; // how it goes away, and the wet street. shape() looks these three up with its own
  vec2 gd = (ds.yz - d) / e; // which way is out
  mat2 toWorld = mat2(strip.dir, vec2(-strip.dir.y, strip.dir.x)); vec2 out2 = toWorld * gd;
  float body = coverage(d, 0.0), under = (1.0 - smoothstep(0.0, 8.0, d)) * smoothstep(0.1, 0.9, -out2.y) * 0.55; // a dark line where the near side meets the street
  if (gone > 0.0) { body *= smoothstep(gone * 1.3 - 0.3, gone * 1.3, eat); under *= 1.0 - gone; } // it sinks back into the street in patches
  /* the true edge of the ability: the street is dark and wet up to there, fading in, so the tar's own shape can wander */
  float box = boxShape(p, vec2(strip.len, strip.wide) * 0.5, 34.0) + 7.0 * worn, wet = 0.0; if (t_stain > 0.0 && p_speed > 0.0) wet = (1.0 - smoothstep(-13.0, 5.0, box)) * t_stain * smoothstep(0.03, 0.2, born) * (uv.x < p_stop ? 1.0 : 0.0) * (1.0 - gone);
  s.alpha = max(max(body, under), wet); s.base = vec3(0.0); float hot = p_speed > 0.0 && born > 0.0 ? 1.0 - smoothstep(0.06, 0.5, born / t_cool) : 0.0; if (hot > 0.0 && d > 0.0 && d < 34.0) s.glow = burn(0.14 + 0.24 * hot) * vec3(1.0, 1.9, 1.0) /* more yellow than the melt itself: on a blue street it would look pink */ * hot * exp(-d / 7.0) * (1.0 - smoothstep(14.0, 34.0, d)) * 0.9 * t_heat; // the street beside it lights up
  if (max(body, under) < 0.004) return;
  /* every noise below is looked up here: slot, place and seed. The first 12 are for thick() */
  float drift = (1.0 - exp(-2.2 * born)) * 0.75; vec2 sw = vec2(150.0, 62.0); float ss = strip.seed + 33.0; ${askThick(ask, 'p', 0)} ${askThick(ask, 'vec2(X.y, Y.y)', 1)} ${askThick(ask, 'vec2(X.z, Y.z)', 2)}
  ${ask(12, 'at / vec2(46.0, 21.0)', '3.0')} ${ask(13, 'at / vec2(15.0, 8.0)', '5.0')} ${ask(14, 'at / vec2(150.0, 80.0)', '7.0')} ${ask(15, 'at / 60.0', '9.0')} // torn edges, dull patches, the lip
  ${ask(16, 'at / vec2(34.0, 26.0)', '21.0')} ${ask(17, 'at / vec2(70.0, 45.0)', '23.0')} // glints
  ${ask(18, '(p + vec2(4.0, 0.0)) / sw', 'ss')} ${ask(19, '(p - vec2(4.0, 0.0)) / sw', 'ss')} ${ask(20, '(p + vec2(0.0, 4.0)) / sw', 'ss')} ${ask(21, '(p - vec2(0.0, 4.0)) / sw', 'ss')} ${ask(22, 'at / vec2(120.0, 60.0)', '31.0')} // streaks
  ${ask(23, 'vec2(p.x / 70.0, 2.0)', 'strip.seed + 73.0')} ${ask(24, 'at / 78.0', '71.0')} ${ask(25, 'at / 44.0 + drift', '55.0')} ${ask(26, 'at / 44.0 - drift', '57.0')} // heat
  ${ask(27, 'at / 26.0', '65.0')} ${ask(28, 'at / 26.0', '67.0')} ${ask(29, 'p / 95.0', 'strip.seed + 11.0')} // somebody falling in, how wide the lip is
  ${look(0, 30)}
  float lip = lipAt(p, ${get(29)}); vec3 hs = thick(d + e * vec3(0.0, gd), X, Y, lip); vec2 slope = (hs.yz - hs.x) / e; slope = toWorld * slope; slope *= min(1.0, 1.6 / max(length(slope), 0.001));
  vec2 q = uv / vec2(104.0, 25.0) + 0.6 * (vec2(${get(25)}, ${get(26)}) * 2.0 - 1.0); ${ask(0, 'q', '51.0')} ${ask(1, 'q * 2.3 + 7.0', '53.0')} ${ask(2, `at / 30.0 + 0.4 * (vec2(${get(27)}, ${get(28)}) * 2.0 - 1.0)`, '61.0')} ${look(0, 3)} // these three look at a place that other noises have bent. thick() is done with the first slots
  vec3 n = normalize(vec3(-slope, 1.0)), here = vec3(at, vWorld.z); float t = max(-d, 0.0), basin = smoothstep(lip * 0.45, lip * 1.15, t);

  /* what it mirrors: the sky as one dull mass, the houses as dark shapes with torn edges, windows barely */
  vec2 calm = slope * t_bend; calm *= min(1.0, 0.3 / max(length(calm), 0.001)); vec3 lit, sa, sb; lights(here, normalize(vec3(-slope * 1.4, 1.0)), n, normalize(vec3(-calm, 1.0)), mix(110.0, 9.0, t_spread), lit, sa, sb); // the lights come this early because a loop further down can make the shader slower to load
  Front f = front(here, normalize(vec3(-calm, 1.0)), t_tall, t_soft);
  float torn = t_rag * (0.5 * (${get(12)} * 2.0 - 1.0) + 0.3 * (${get(13)} * 2.0 - 1.0) * (1.0 - t_flat)), open = step2(0.5 - t_edge, 0.5 + t_edge, f.sky + torn * smoothstep(0.02, 0.2, f.sky * (1.0 - f.sky)));
  float dull = mix(1.0, smoothstep(0.25, 0.7, ${get(14)}), t_patch), haze = dot(skyColor(), vec3(0.3, 0.5, 0.2)); vec3 sky = vec3(0.42, 0.62, 1.05) * haze; // the brightness of the mood's haze, always a cold steel blue
  vec3 c = vec3(0.0035, 0.0045, 0.0085) * t_ink;
  c += (sky * open * 0.42 * t_sky * dull + (dot(f.base, vec3(0.4)) * vec3(0.5, 0.66, 1.0) * t_walls + mix(vec3(dot(f.glow, vec3(0.33))) * vec3(0.7, 0.85, 1.1), f.glow, 0.3) * t_lamps) * (1.0 - open) * (1.0 - open)) * basin;
  /* the lip faces everywhere: where it leans away from us it sees the sky, where it leans toward us the dark street */
  float lean = step2(0.1, 0.75, n.y + 0.25 * n.x), wall = basin * (1.0 - basin) * 4.0; c += sky * lean * (1.0 - basin * 0.6) * t_sheen * mix(0.35, 1.0, ${get(15)}) * 0.55;
  c *= 1.0 - 0.75 * smoothstep(0.05, 0.6, -n.y) * max(wall, 1.0 - basin); c *= mix(1.0, smoothstep(0.0, 3.5, t), 0.8);

  /* glints: thin, broken lines. Two far lights, a cold one behind and a warm one to the side */
  float broken = step2(mix(-0.2, 0.42, t_gaps), mix(0.1, 0.7, t_gaps), ${get(16)}), g1 = glintOf(n, vec3(-0.42, 0.36, 0.83)), g2 = glintOf(n, vec3(0.42, -0.5, 0.72)) * smoothstep(0.35, 0.6, ${get(17)}); float keep = body * mix(1.0, 0.25, basin);
  c += (vec3(0.62, 0.8, 1.0) * g1 + vec3(1.0, 0.72, 0.42) * g2 * 0.6) * broken * t_glint * keep * 0.55;
  /* and long thin streaks on the broad swells, where the pool tips just a little toward the sky. Only in a few places */
  vec2 swell = vec2(${get(18)} - ${get(19)}, ${get(20)} - ${get(21)}) * 2.0; swell = toWorld * swell; // a swell of its own: the outline's middle line would make them dead straight
  float across = dot(swell, vec2(0.25, 0.97)) - 0.03, along = dot(swell, vec2(0.97, -0.25)), wide = 0.007 + 0.5 * fwidth(across), whole = (1.0 - smoothstep(0.02, 0.06, fwidth(across))) * smoothstep(0.2, 0.7, -dFdy(across) / (fwidth(across) + 1e-6)); /* one side of a swell only, or it would close into a ring */ c += vec3(0.6, 0.82, 1.0) * step2(0.25, 0.9, exp(-across * across / (wide * wide)) * exp(-along * along / 0.003)) * whole * smoothstep(lip * 1.1, lip * 1.1 + 25.0, t) * step2(0.5, 0.72, ${get(22)}) * basin * t_streak * 0.5 * (p_speed > 0.0 ? 0.55 + 0.45 * sin(time * 1.1 + at.x * 0.021) : 1.0);
  float tilt = step2(0.15, 0.6, length(slope)); if (lMany > 0) { c += lit * (1.0 - basin * 0.92) * t_lipLight * 0.045 * tilt; vec3 sharp = sa * mix(0.25, 1.0, broken) * t_light + sb * t_lightSoft * 0.12 * mix(0.4, 1.0, dull); float m = max(sharp.r, max(sharp.g, sharp.b)); sharp *= mix(1.0, m > 0.12 ? 0.75 / max(m, 0.75) + 0.25 : 0.35, t_flat); c += sharp + vec3(smoothstep(0.7, 1.6, m)) * 0.5; } // the brightest spots go white
  if (p_speed > 0.0) { /* heat. It starts white, and the black closes over it in plates: first where the melt is calm, last in the cracks between them. Those stay red for a while. Everything slows down as it cools */
    c *= mix(0.55, 1.7, smoothstep(0.035, 0.22, max(c.r, max(c.g, c.b)))) * mix(1.0, 0.55, smoothstep(0.7, 0.1, p_left)); // blacker blacks and harder gloss
    float k = born / t_cool, seam = abs(p.y + 9.0 * (${get(23)} * 2.0 - 1.0)) / (strip.wide * 0.5), own = k * mix(0.75, 1.35, ${get(24)}) * (0.8 + 0.75 * seam) + (0.05 + 0.3 * seam * seam) * smoothstep(0.0, 0.16, k); /* the cut itself is the hottest, down the middle: a seam, not a pool */
    // it dries at the end; each place cools at its own pace, the edge a little sooner
    if (k < 3.2) { float m = 1.0 - abs(${get(0)} * 2.0 - 1.0), m2 = 1.0 - abs(${get(1)} * 2.0 - 1.0); m = m * 0.84 + 0.16 * m2;
      float kk = clamp(own, 0.0, 1.0), from = mix(-0.3, 0.95, pow(kk, 0.42)), open = smoothstep(from, from + mix(0.5, 0.07, sqrt(kk)), m), near1 = smoothstep(from - 0.24, from + 0.04, m), T = open * (0.86 - 0.52 * sqrt(kk)) * (0.78 + 0.34 * m);
      float live = 1.0 - smoothstep(0.86, 1.12, own); c = mix(c, c * 0.3, near1 * live * 0.8); c += burn(0.17) * near1 * (1.0 - kk) * live * 0.9 * t_heat; c = mix(c, burn(T) * t_heat, open * live);
      c += burn(0.2) * smoothstep(0.93, 0.985, m) * smoothstep(0.7, 1.0, own) * exp(-max(0.0, k - 0.9) * 1.5) * (0.8 + 0.2 * sin(time * 5.0 + at.x * 0.05)) * t_resid * 1.6; // the last red, deep in the cracks
      if (t_bubble > 0.0 && k > 0.12 && k < 1.25) { vec2 g = at / 31.0; ivec2 cell = ivec2(floor(g)); vec2 o = vec2(hash(cell, 81.0), hash(cell, 83.0)); float when = 0.15 + 0.8 * hash(cell, 85.0), a = (k - when) * t_cool / 0.26, rr = (2.6 + 4.4 * hash(cell, 87.0)) * t_bubble; if (a > 0.0 && a < 1.0 && t > 9.0) { float R = rr * min(1.0, a * 1.7), far = length((g - floor(g) - 0.28 - 0.44 * o) * 31.0), pop = smoothstep(0.62, 0.7, a), ring = 1.0 - smoothstep(0.0, 1.4 + px * 0.5, abs(far - R * (1.0 + 0.7 * pop))); float inR = 1.0 - smoothstep(R - 1.0, R, far); c = mix(c, vec3(0.012, 0.007, 0.008), inR * (1.0 - pop) * 0.8); c += burn(0.62 - 0.4 * kk) * (ring * (1.0 - pop * a) + inR * pop * (1.0 - a) * 1.4) * 0.9; } }
      c += burn(1.0 - 0.3 * seam) * (1.0 - smoothstep(0.02, 0.085, born)) * (1.0 - 0.6 * seam) * t_heat; }
    if (gone > 0.0) { float line = gone * 1.3 - 0.15; c = mix(c, vec3(0.006, 0.005, 0.006), gone * 0.7) + burn(0.24) * (1.0 - smoothstep(0.0, 0.07, abs(eat - line))) * (1.0 - gone) * 0.45 * body; } // a thin red line eats it up
    if (p_ca >= 0.0 && p_ca < 1.2) { /* somebody fell in: the skin breaks round them and the heat below shows, then it closes again */
      float r = length(p - fell), wide = 34.0 + 210.0 * (1.0 - exp(-p_ca * 9.0)), g = exp(-p_ca * 3.2), m = 1.0 - abs(${get(2)} * 2.0 - 1.0), in2 = 1.0 - smoothstep(wide * 0.45, wide, r), crack = smoothstep(0.97 - 0.22 * g, 0.99, m) * in2;
      c = mix(c, burn(0.25 + 0.6 * g) * t_heat, crack * min(1.0, g * 1.8)); c += burn(0.7) * exp(-r * r / 1500.0) * exp(-p_ca * 8.0) * 1.1; } }
  s.glow = s.glow * (1.0 - body) + c * body;`;

/* one for each drawing: what an ability shows and what the test bench changes are the same tar */
const made = new WeakMap(); export const shared = G => { let t = made.get(G); if (!t) made.set(G, t = make(G)); return t; };
/* The tongues and droplets of one strip. They come in groups with quiet stretches between them. This used to be worked out in the shader, for every pixel again. hash and noise are the ones of glsl.js,
   bit for bit, so a strip looks the same as it always did. Four numbers each: two for a tongue (where from, which way and how far; how thick there and at its end), one for a droplet (place, half its size along x and y), then which end is narrower */
const WIDE = 2 * N + M + 1, ROWS = 64; // strips with a shape of their own that can be there at once
const asFloat = new Float32Array(1), asBits = new Uint32Array(asFloat.buffer), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mixBits = n => { n ^= n >>> 16; n = Math.imul(n, 0x7feb352d); n ^= n >>> 15; n = Math.imul(n, 0x846ca68b); return n ^ (n >>> 16); };
const hash = (x, y, seed) => { asFloat[0] = seed; return (mixBits(Math.imul(x, 0x9e3779b9) ^ mixBits(y + asBits[0])) >>> 8) / 16777216; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = v => v * v * v * (v * (v * 6 - 15) + 10), u = f(x - i); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), f(y - j)); };
export function pieceOf({ seed, len, wide, big, tongue, drops }, out, at) { seed = Math.fround(seed); const hx = len / 2, hy = wide / 2 - 3, narrow = hash(3, 3, seed) > .5 ? 1 : -1, ends = [];
  for (let i = 0; i < N; i++) { const s = seed + 20, a = hash(i, 1, s), b = hash(i, 2, s), e = hash(i, 3, s), g = hash(i, 4, s), x = ((Math.floor(i / 2) / ((N - 1) / 2)) * 1.5 - .75 + (a - .5) * .5) * hx, up = i % 2 ? -1 : 1, less = big * soft(.55, 1, (x / len) * 2 * narrow);
    const r = up > 0 ? hy - big * soft(.15, .85, noise(x / 118, 1.7, seed + 2)) - .3 * less : hy - big * soft(.15, .85, noise(x / 96, 8.3, seed + 3)) - .2 * less, y = clamp(up * (r - 14), -wide / 2, wide / 2), gx = (b - .5) * 3.4, l = Math.hypot(gx, 1), fat = i % 3 === 1;
    const far = fat ? 10 + tongue * .4 * e : b < .22 ? 0 : 14 + tongue * (.2 + e * e), thick = fat ? 20 + 16 * g : 5 + 7 * g * g, dx = (gx / l) * far, dy = (up / l) * far; // a few broad ones, thin ones of every length, some places nothing
    ends.push([x + dx, y + dy, dx, dy]); out.set([x, y, dx, dy, thick * 1.5, thick * .62, 0, 0], at + i * 8); }
  for (let i = 0; i < M; i++) { const s = seed + 40, a = hash(i, 9, s), b = hash(i, 10, s), e = hash(i, 11, s), [x, y, dx, dy] = ends[Math.floor(a * a * N)], tx = dx + (b - .5) * 40, l = Math.hypot(tx, dy), gx = tx / l, gy = dy / l, far = 12 + 20 * b, side = (e - .5) * 46, size = (1.5 + 6.5 * e * e) * drops;
    out.set([x + gx * far - gy * side, y + gy * far + gx * side, Math.max(.01, size * mix(.7, 1.5, b)), Math.max(.01, size * mix(.65, 1, a))], at + (2 * N + i) * 4); }
  out.set([narrow, 0, 0, 0], at + (WIDE - 1) * 4); }

export function make(G, many = MANY.load) {
  const uniforms = { uPad2: { value: 60 }, uOne: { value: 1 }, pieces: { value: null } }; for (const k of KEYS) uniforms['t_' + k] = { value: LOOKS.W[k] };
  const face = G.surface({ name: 'tar', fronts: true, pad: 60, uniforms, params: { speed: 0, left: 9, stop: 1e5, cx: 0, cy: 0, ca: -1, row: 0 }, head: 'uniform float uPad2;\n' + HEAD(many), surface: LOOK(many) });
  const data = new Float32Array(WIDE * ROWS * 4), rows = new Map(); let next = 0; // which strip is in which row, the oldest is written over
  function rowOf(q) { const v = k => uniforms['t_' + k].value, o = { seed: q.seed || 0, len: q.len, wide: q.wide, big: v('big'), tongue: v('tongue'), drops: v('drops') }, key = Object.values(o).join(); let r = rows.get(key); if (r != null) return r;
    r = next; next = (next + 1) % ROWS; for (const [k, was] of rows) if (was === r) rows.delete(k); rows.set(key, r); pieceOf(o, data, r * WIDE * 4);
    const T = G.R.three; if (!uniforms.pieces.value) uniforms.pieces.value = new T.DataTexture(data, WIDE, ROWS, T.RGBAFormat, T.FloatType); uniforms.pieces.value.needsUpdate = true; return r; }
  return { strip: q => face.strip({ ...q, row: rowOf(q) }), drop() { uniforms.pieces.value?.dispose(); face.drop(); }, face, set(k, v) { uniforms['t_' + k].value = v; }, get: k => uniforms['t_' + k].value, look(q) { for (const k of KEYS) uniforms['t_' + k].value = LOOKS[q][k]; } }; }

window.Tar = { make, shared, LOOKS, DIALS }; // for the files that are not modules
