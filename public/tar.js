/* Melted street: thick, nearly black liquid with a raised lip. A material for ground.js, not an ability: nothing in here knows who made it, or when.
   One shader, a look is a set of numbers (LOOKS: W is the one abilities use, A, B and C are the study it came from), every number a slider in the test bench (Workshop, Ground surfaces).

   const tar = Tar.make(Ground.of(R)); tar.look('A');          // while loading
   every picture: tar.strip({ x, y, dx, dy, len: 600, wide: 220, age, seed })          // it is simply there
   or, melted by something that runs along it: speed (units a second), left (seconds until it is gone), stop (how far it got, if it was stopped). Each spot then goes from
   white hot to orange to dull red to black by its own age (or, with warm 0, through blue: the look before that). Something falling in: cx, cy (along the strip, off its middle) and ca, seconds since then

   How it is made: the outline is a distance, the thickness follows from the distance (lip, basin, folds), the way it faces follows from the thickness,
   and everything that shines (sky, houses, glints, lights) only looks at the way it faces. So they always agree. */
const N = 7, M = 11; // tongues, droplets

/* what each number does, and its slider: [name, from, to, step] */
export const DIALS = {
  big: ['Shape: large lobes (units)', 0, 80, 1], mid: ['Shape: medium waves', 0, 40, 1], tongue: ['Shape: tongues', 0, 60, 1], drops: ['Shape: droplets', 0, 2, .05],
  bead: ['Edge bead: how high', 0, 6, .1], rim: ['Lip: how wide', 4, 80, 1], rimH: ['Lip: how high', 0, 40, .5], level: ['Lip: basin level beside it', 0, 1, .02], fold: ['Folds near the edge', 0, 4, .05], broad: ['Broad swells inside', 0, 30, .5],
  stain: ['Shape: dark wet street out to the true edge', 0, 1, .02], heat: ['Melting: brightness', 0, 3, .05], boil: ['Melting: how rough the surface is', 0, 20, .5], splash: ['Something falls in: waves', 0, 20, .5], ink: ['Ink: how light', 0, 4, .05], sky: ['Sky: brightness', 0, 3, .05], walls: ['Houses: brightness', 0, 1, .01], lamps: ['Windows: brightness', 0, 1, .01], tall: ['Houses: units that fit in', 100, 900, 10], soft: ['Reflection: blur', 0, 5, .1], edge: ['Reflection: how soft its edges are', .02, .5, .01], rag: ['Reflection: how torn its edges are', 0, 1, .02], bend: ['Reflection: how much the surface bends it', 0, 3, .05], patch: ['Reflection: dull patches', 0, 1, .02],
  warm: ['Heat: 1 hot metal, 0 the old blue', 0, 1, 1], cool: ['Heat: seconds until it is black', .2, 2.5, .05], resid: ['Heat: what stays in the cracks', 0, 2, .05], hue: ['Heat: colour, red to gold', -1, 1, .05], bubble: ['Heat: bubbles', 0, 2, .05],
  lipLight: ['Lights: on the lip', 0, 3, .05], glint: ['Glints: strength', 0, 4, .05], thin: ['Glints: how thin', 0, 1, .01], gaps: ['Glints: how broken', 0, 1, .01], streak: ['Glints: long streaks inside', 0, 3, .05], sheen: ['Soft shine on the lip', 0, 2, .05], spread: ['Lights: how spread out', 0, 1, .02], light: ['Lights: sharp glints', 0, 6, .1], lightSoft: ['Lights: soft shine', 0, 3, .05], flat: ['Flat tones instead of smooth ones', 0, 1, .05] };
export const LOOKS = {
  /* mostly B's torn reflections, C's deep blacks and clean highlights, A's thick lip and folds */
  W: { name: 'Meltdown', warm: 1, cool: 1, resid: .7, hue: 0, bubble: 1, stain: .42, heat: 1, boil: 7, splash: 9, bead: 2.4, lipLight: 1, big: 25, mid: 13, tongue: 34, drops: 1.1, rim: 30, rimH: 12, level: .36, fold: .55, broad: 9, ink: .9, sky: .74, walls: .03, lamps: .02, tall: 470, soft: 3.6, edge: .24, rag: .42, bend: 1.4, patch: .5, streak: .4, glint: 1.05, thin: .5, gaps: .5, sheen: .36, spread: .5, light: 1.1, lightSoft: .9, flat: .12 },
  A: { warm: 0, cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Heavy tar', bead: 2.6, lipLight: 1, big: 40, mid: 10, tongue: 40, drops: 1, rim: 40, rimH: 15, level: .3, fold: 1.1, broad: 7, ink: 1, sky: .6, walls: .05, lamps: .025, tall: 520, soft: 3, edge: .22, rag: .55, bend: 1, patch: .7, streak: .6, glint: 2.2, thin: .72, gaps: .45, sheen: .35, light: 2.6, lightSoft: .35, flat: 0 },
  B: { warm: 0, cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Glossy melted asphalt', bead: 1.8, lipLight: 1.2, big: 34, mid: 7, tongue: 30, drops: .7, rim: 24, rimH: 9, level: .5, fold: .45, broad: 11, ink: 1.2, sky: 1.45, walls: .05, lamps: .05, tall: 430, soft: 1.8, edge: .12, rag: .35, bend: 1.7, patch: .3, streak: 1.2, glint: 1.7, thin: .6, gaps: .4, sheen: .5, light: 2.4, lightSoft: .8, flat: 0 },
  C: { warm: 0, cool: 1, resid: 0, hue: 0, bubble: 0, spread: 0, stain: 0, heat: 1, boil: 6, splash: 9, name: 'Stylized viscous liquid', bead: 2.4, lipLight: 1.4, big: 46, mid: 4, tongue: 46, drops: 1.3, rim: 32, rimH: 14, level: .3, fold: 0, broad: 9, ink: 1.4, sky: .85, walls: 0, lamps: 0, tall: 500, soft: 3.4, edge: .03, rag: .3, bend: 1.2, patch: 0, streak: 1, glint: 2.4, thin: .5, gaps: .3, sheen: .6, light: 3.2, lightSoft: .5, flat: 1 } };
const KEYS = Object.keys(DIALS);

const HEAD = `${KEYS.map(k => `uniform float t_${k};`).join(' ')}
/* the colour of something this hot: 0 a last dull red, .5 orange, 1 nearly white */
vec3 burn(float T) { vec3 c = mix(vec3(0.045, 0.002, 0.0), vec3(0.62, 0.035, 0.003), smoothstep(0.0, 0.3, T)); c = mix(c, vec3(1.25, 0.24, 0.012), smoothstep(0.26, 0.55, T)); c = mix(c, vec3(1.6, 0.72, 0.1), smoothstep(0.52, 0.78, T)); c = mix(c, vec3(1.7, 1.5, 0.85), smoothstep(0.78, 1.0, T)); return c * vec3(1.0, 1.0 + 0.55 * t_hue, 1.0); }
float born, gone; vec2 fell; // of this spot: seconds since it melted, and how far the whole strip is on its way out, 0 to 1. Where something fell in, from the middle
vec4 tongueAt[${N}]; vec4 tongueTo[${N}]; vec4 dropAt[${M}]; // from, how thick there and at its end; droplets: place, half its size along x and y
float wob(vec2 p, float s) { return noise(p, s) * 2.0 - 1.0; }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; } // two shapes that flow into each other
/* how far the pool reaches at this place along the strip, on its upper and lower side. Each side wanders by itself */
vec2 reach(float x) { float hy = strip.wide * 0.5 - 3.0; float a = noise(vec2(x / 118.0, 1.7), strip.seed + 2.0), b = noise(vec2(x / 96.0, 8.3), strip.seed + 3.0), k = x / strip.len * 2.0; return vec2(hy - t_big * smoothstep(0.15, 0.85, a), hy - t_big * smoothstep(0.15, 0.85, b)) - vec2(0.3, 0.2) * t_big * smoothstep(0.55, 1.0, k * (hash(ivec2(3, 3), strip.seed) > 0.5 ? 1.0 : -1.0)); } // smoothstep: bays and lobes with calm stretches, not waves. One end narrower
/* the tongues and droplets of this strip, worked out once for each pixel. They come in groups with quiet stretches between them */
void prepare() { float hx = strip.len * 0.5; for (int i = 0; i < ${N}; i++) { float s = strip.seed + 20.0; ivec2 c = ivec2(i, 1); float a = hash(c, s), b = hash(c + ivec2(0, 1), s), e = hash(c + ivec2(0, 2), s), g = hash(c + ivec2(0, 3), s);
    float x = (float(i / 2) / ${((N - 1) / 2).toFixed(1)} * 1.5 - 0.75 + (a - 0.5) * 0.5) * hx, up = i % 2 == 0 ? 1.0 : -1.0; vec2 r = reach(x); vec2 from = vec2(x, up > 0.0 ? r.x - 14.0 : -r.y + 14.0), go = normalize(vec2((b - 0.5) * 3.4, up)); bool fat = i % 3 == 1; float far = fat ? 10.0 + t_tongue * 0.4 * e : 14.0 + t_tongue * (0.2 + 1.0 * e * e), thick = fat ? 20.0 + 16.0 * g : 5.0 + 7.0 * g * g; if (!fat && b < 0.22) far = 0.0; // a few broad ones, thin ones of every length, some places nothing
    from.y = clamp(from.y, -strip.wide * 0.5, strip.wide * 0.5); tongueAt[i] = vec4(from, thick * 1.5, 0.0); tongueTo[i] = vec4(from + go * far, thick * 0.62, 0.0); }
  for (int i = 0; i < ${M}; i++) { ivec2 c = ivec2(i, 9); float s = strip.seed + 40.0, a = hash(c, s), b = hash(c + ivec2(0, 1), s), e = hash(c + ivec2(0, 2), s); int k = int(a * a * ${N}.0); vec2 go = normalize(tongueTo[k].xy - tongueAt[k].xy + vec2((b - 0.5) * 40.0, 0.0)); float size = (1.5 + 6.5 * e * e) * t_drops;
    dropAt[i] = vec4(tongueTo[k].xy + go * (12.0 + 20.0 * b) + vec2(-go.y, go.x) * (e - 0.5) * 46.0, size * mix(0.7, 1.5, b), size * mix(0.65, 1.0, a)); } }
/* the outline: below 0 inside. p from the middle of the strip */
float shape(vec2 p) { float hx = strip.len * 0.5; vec2 r = reach(p.x); float up = smoothstep(-24.0, 24.0, p.y), hy = mix(r.y, r.x, up), end = p.x < 0.0 ? 1.0 : 0.72; // one end blunter than the other
  float mid = (r.x - r.y) * 0.5, half2 = (r.x + r.y) * 0.5; vec2 q = vec2(p.x + 7.0 * wob(vec2(p.y / 60.0, 4.0), strip.seed), p.y - mid);
  float d = boxShape(q, vec2(hx - 5.0, half2), min(half2, hx) * end) - 2.0;
  d += t_mid * wob(p / 58.0, strip.seed + 6.0) * smoothstep(0.42, 0.7, noise(p / 150.0, strip.seed + 7.0)); // waves only here and there
  for (int i = 0; i < ${N}; i++) { vec2 a = tongueAt[i].xy, b = tongueTo[i].xy, ab = b - a; float k = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); k = k * k * (3.0 - 2.0 * k) * 0.35 + k * 0.65; float own = length(p - a - ab * k) - mix(tongueAt[i].z, tongueTo[i].z, sqrt(k)); d = melt(d, max(own, min(d, -14.0)), 26.0); } // it only adds at the edge: deep inside, the pool stays as it was
  for (int i = 0; i < ${M}; i++) { vec2 e = max(dropAt[i].zw, vec2(0.01)), v = p - dropAt[i].xy; d = melt(d, (length(v / e) - 1.0) * min(e.x, e.y), 5.0); }
  if (p_speed > 0.0) { float x = p.x + hx, front = min(strip.age * p_speed, p_stop), a = strip.age - x / p_speed, w = clamp(a / 0.13, 0.0, 1.0); // only as far as it is melted. A fresh spot starts narrow and pushes the street aside, a little too far, then settles
    d += (1.0 - w * (2.0 - w)) * strip.wide * 0.24 - 5.0 * exp(-pow((a - 0.13) / 0.05, 2.0)); if (front < strip.len - 1.0 || p_stop < strip.len - 1.0) d = -melt(-d, front - x - p.y * p.y * 0.0016 + 5.0 * wob(p / 24.0, strip.seed + 9.0), 22.0); }
  return d; }
/* how thick it is, from how far inside: it swells up at once at the edge, stands as a lip, then sinks into the basin. lip: how wide the lip is there */
float lipAt(vec2 p) { vec2 r = reach(p.x); return min((r.x + r.y) * 0.33, t_rim * mix(0.45, 1.5, noise(p / 95.0, strip.seed + 11.0)) * mix(0.75, 1.2, smoothstep(-0.4, 0.4, p.y / strip.wide))); } // never so wide that two lips meet in a narrow place
float thick(float d, vec2 p, float lip) { float t = max(-d, 0.0), a = lip * 0.36, rise = min(t / a, 1.0), h = t_rimH * (t < a ? sqrt(max(0.0, 1.0 - (1.0 - rise) * (1.0 - rise))) : mix(1.0, t_level, smoothstep(a, lip, t)));
  h += t_bead * exp(-pow((t - 5.0) / 3.2, 2.0)); // the skin pulled tight along the edge: where the thin glints sit
  float in1 = smoothstep(lip * 0.7, lip + 26.0, t); h += t_broad * wob(p / vec2(170.0, 105.0) + time * vec2(0.035, 0.022), strip.seed + 13.0) * in1; // it never quite stops moving
  if (t_warm > 0.5) { if (born < t_cool && born > 0.0) h += (1.0 - smoothstep(0.1, 0.95, born / t_cool)) * t_boil * wob(p / 27.0 + (1.0 - exp(-2.2 * born)) * vec2(1.1, -0.8), strip.seed + 19.0) * smoothstep(0.0, 14.0, t); } // it stiffens as it cools
  else if (born < 0.42) h += (1.0 - smoothstep(0.12, 0.42, born)) * t_boil * wob(p / 25.0 + time * vec2(1.3, -0.9), strip.seed + 19.0) * smoothstep(0.0, 14.0, t);
  if (p_ca >= 0.0) { float r = length((p - fell) * vec2(0.8, 1.0)) - 24.0, run = p_ca * 330.0; h += t_splash * exp(-p_ca * 3.4) * sin((r - run) * 0.115) * exp(-pow((r - run * 0.75) / (26.0 + run * 0.3), 2.0)) * smoothstep(0.0, 10.0, t); }
  if (t_fold > 0.0) h += t_fold * sin((t + 13.0 * wob(p / 42.0, strip.seed + 15.0)) * 0.36) * smoothstep(0.0, a * 1.5, t) * exp(-max(t - a, 0.0) / (lip * 0.8)) * smoothstep(0.4, 0.75, noise(p / 80.0, strip.seed + 17.0)) * 1.5; // folds run along the edge and die out toward the middle
  return h; }
float step2(float lo, float hi, float v) { float m = (lo + hi) * 0.5, w = clamp(fwidth(v), 0.0001, (hi - lo) * 1.5 + 0.02); return mix(smoothstep(lo, hi, v), smoothstep(m - w, m + w, v), t_flat); } // smooth, or one hard edge when tones are flat
/* a fixed light far away, seen in the surface: only where the surface faces just right, so it draws thin lines along the lip */
float glintOf(vec3 n, vec3 h) { float k = dot(n, normalize(h)); return step2(mix(0.955, 0.991, t_thin), mix(0.985, 0.9985, t_thin), k); }`;

const LOOK = `vec2 p = uv - vec2(strip.len * 0.5, 0.0); if (max(abs(p.x) - strip.len * 0.5, abs(p.y) - strip.wide * 0.5) > uPad2) { s.alpha = 0.0; return; }
  born = p_speed > 0.0 ? strip.age - uv.x / p_speed : 9.0; gone = p_speed > 0.0 ? clamp(1.0 - p_left / 0.25, 0.0, 1.0) : 0.0; fell = vec2(p_cx - strip.len * 0.5, p_cy);
  prepare(); float px = max(length(dFdx(uv)), length(dFdy(uv))), e = clamp(px, 1.0, 4.0), d = shape(p); // from far away the slopes are taken over a whole pixel, or the glints would sparkle
  vec2 gd = vec2(shape(p + vec2(e, 0.0)) - d, shape(p + vec2(0.0, e)) - d) / e; // which way is out
  mat2 toWorld = mat2(strip.dir, vec2(-strip.dir.y, strip.dir.x)); vec2 out2 = toWorld * gd;
  float body = coverage(d, 0.0), under = (1.0 - smoothstep(0.0, 8.0, d)) * smoothstep(0.1, 0.9, -out2.y) * 0.55; // a dark line where the near side meets the street
  if (gone > 0.0) { float eat = 0.65 * noise(at / 40.0, 41.0) + 0.35 * noise(at / 13.0, 43.0); body *= smoothstep(gone * 1.3 - 0.3, gone * 1.3, eat); under *= 1.0 - gone; } // it sinks back into the street in patches
  /* the true edge of the ability: the street is dark and wet up to there, fading in, so the tar's own shape can wander */
  float box = boxShape(p, vec2(strip.len, strip.wide) * 0.5, 34.0) + 7.0 * wob(at / 34.0, 45.0), wet = 0.0; if (t_stain > 0.0 && p_speed > 0.0) wet = (1.0 - smoothstep(-13.0, 5.0, box)) * t_stain * smoothstep(0.03, 0.2, born) * (uv.x < p_stop ? 1.0 : 0.0) * (1.0 - gone);
  s.alpha = max(max(body, under), wet); s.base = vec3(0.0); float hot = born < 0.4 && born > 0.0 ? 1.0 - smoothstep(0.08, 0.36, born) : 0.0; if (t_warm > 0.5) { hot = p_speed > 0.0 && born > 0.0 ? 1.0 - smoothstep(0.06, 0.5, born / t_cool) : 0.0; if (hot > 0.0 && d > 0.0 && d < 34.0) s.glow = burn(0.14 + 0.24 * hot) * hot * exp(-d / 7.0) * (1.0 - smoothstep(14.0, 34.0, d)) * 0.9 * t_heat; hot = 0.0; }
  if (hot > 0.0 && d > 0.0 && d < 40.0) s.glow = vec3(0.05, 0.42, 1.0) * hot * exp(-d / 9.0) * 0.55 * t_heat; // the street beside it lights up
  if (max(body, under) < 0.004) return;
  float lip = lipAt(p), h = thick(d, p, lip); vec2 slope = vec2(thick(d + gd.x * e, p + vec2(e, 0.0), lip) - h, thick(d + gd.y * e, p + vec2(0.0, e), lip) - h) / e; slope = toWorld * slope; slope *= min(1.0, 1.6 / max(length(slope), 0.001));
  vec3 n = normalize(vec3(-slope, 1.0)), here = vec3(at, vWorld.z); float t = max(-d, 0.0), basin = smoothstep(lip * 0.45, lip * 1.15, t);

  /* what it mirrors: the sky as one dull mass, the houses as dark shapes with torn edges, windows barely */
  vec2 calm = slope * t_bend; calm *= min(1.0, 0.3 / max(length(calm), 0.001)); Front f = front(here, normalize(vec3(-calm, 1.0)), t_tall, t_soft);
  float torn = t_rag * (0.5 * wob(at / vec2(46.0, 21.0), 3.0) + 0.3 * wob(at / vec2(15.0, 8.0), 5.0) * (1.0 - t_flat)), open = step2(0.5 - t_edge, 0.5 + t_edge, f.sky + torn * smoothstep(0.02, 0.2, f.sky * (1.0 - f.sky)));
  float dull = mix(1.0, smoothstep(0.25, 0.7, noise(at / vec2(150.0, 80.0), 7.0)), t_patch), haze = dot(skyColor(), vec3(0.3, 0.5, 0.2)); vec3 sky = vec3(0.42, 0.62, 1.05) * haze; // the brightness of the mood's haze, always a cold steel blue
  vec3 c = vec3(0.0035, 0.0045, 0.0085) * t_ink;
  c += (sky * open * 0.42 * t_sky * dull + (dot(f.base, vec3(0.4)) * vec3(0.5, 0.66, 1.0) * t_walls + mix(vec3(dot(f.glow, vec3(0.33))) * vec3(0.7, 0.85, 1.1), f.glow, 0.3) * t_lamps) * (1.0 - open) * (1.0 - open)) * basin;
  /* the lip faces everywhere: where it leans away from us it sees the sky, where it leans toward us the dark street */
  float lean = step2(0.1, 0.75, n.y + 0.25 * n.x), wall = basin * (1.0 - basin) * 4.0; c += sky * lean * (1.0 - basin * 0.6) * t_sheen * mix(0.35, 1.0, noise(at / 60.0, 9.0)) * 0.55;
  c *= 1.0 - 0.75 * smoothstep(0.05, 0.6, -n.y) * max(wall, 1.0 - basin); c *= mix(1.0, smoothstep(0.0, 3.5, t), 0.8);

  /* glints: thin, broken lines. Two far lights, a cold one behind and a warm one to the side */
  float broken = step2(mix(-0.2, 0.42, t_gaps), mix(0.1, 0.7, t_gaps), noise(at / vec2(34.0, 26.0), 21.0)), g1 = glintOf(n, vec3(-0.42, 0.36, 0.83)), g2 = glintOf(n, vec3(0.42, -0.5, 0.72)) * smoothstep(0.35, 0.6, noise(at / vec2(70.0, 45.0), 23.0)); float keep = body * mix(1.0, 0.25, basin);
  c += (vec3(0.62, 0.8, 1.0) * g1 + vec3(1.0, 0.72, 0.42) * g2 * 0.6) * broken * t_glint * keep * 0.55;
  /* and long thin streaks on the broad swells, where the pool tips just a little toward the sky. Only in a few places */
  vec2 swell = vec2(wob((p + vec2(4.0, 0.0)) / vec2(150.0, 62.0), strip.seed + 33.0) - wob((p - vec2(4.0, 0.0)) / vec2(150.0, 62.0), strip.seed + 33.0), wob((p + vec2(0.0, 4.0)) / vec2(150.0, 62.0), strip.seed + 33.0) - wob((p - vec2(0.0, 4.0)) / vec2(150.0, 62.0), strip.seed + 33.0)); swell = toWorld * swell; // a swell of its own: the outline's middle line would make them dead straight
  float across = dot(swell, vec2(0.25, 0.97)) - 0.03, along = dot(swell, vec2(0.97, -0.25)), wide = 0.007 + 0.5 * fwidth(across), whole = (1.0 - smoothstep(0.02, 0.06, fwidth(across))) * smoothstep(0.2, 0.7, -dFdy(across) / (fwidth(across) + 1e-6)); /* one side of a swell only, or it would close into a ring */ c += vec3(0.6, 0.82, 1.0) * step2(0.25, 0.9, exp(-across * across / (wide * wide)) * exp(-along * along / 0.003)) * whole * smoothstep(lip * 1.1, lip * 1.1 + 25.0, t) * step2(0.5, 0.72, noise(at / vec2(120.0, 60.0), 31.0)) * basin * t_streak * 0.5 * (p_speed > 0.0 ? 0.55 + 0.45 * sin(time * 1.1 + at.x * 0.021) : 1.0);
  if (lMany > 0) { c += lightAt(here, normalize(vec3(-slope * 1.4, 1.0))) * (1.0 - basin * 0.92) * t_lipLight * 0.045 * step2(0.15, 0.6, length(slope)); vec3 sharp = lightShine(here, n, mix(110.0, 9.0, t_spread)) * mix(0.25, 1.0, broken) * t_light + lightShine(here, normalize(vec3(-calm, 1.0)), 9.0) * t_lightSoft * 0.12 * mix(0.4, 1.0, dull); float m = max(sharp.r, max(sharp.g, sharp.b)); sharp *= mix(1.0, m > 0.12 ? 0.75 / max(m, 0.75) + 0.25 : 0.35, t_flat); c += sharp + vec3(smoothstep(0.7, 1.6, m)) * 0.5; } // the brightest spots go white
  if (p_speed > 0.0 && t_warm > 0.5) { /* heat. It starts white, and the black closes over it in plates: first where the melt is calm, last in the cracks between them. Those stay red for a while. Everything slows down as it cools */
    c *= mix(0.55, 1.7, smoothstep(0.035, 0.22, max(c.r, max(c.g, c.b)))) * mix(1.0, 0.55, smoothstep(0.7, 0.1, p_left)); // blacker blacks and harder gloss
    float k = born / t_cool, seam = abs(p.y + 9.0 * wob(vec2(p.x / 70.0, 2.0), strip.seed + 73.0)) / (strip.wide * 0.5), own = k * mix(0.75, 1.35, noise(at / 78.0, 71.0)) * (0.8 + 0.75 * seam) + (0.05 + 0.3 * seam * seam) * smoothstep(0.0, 0.16, k); /* the cut itself is the hottest, down the middle: a seam, not a pool */ // it dries at the end; each place cools at its own pace, the edge a little sooner
    if (k < 3.2) { float drift = (1.0 - exp(-2.2 * born)) * 0.75; vec2 q = uv / vec2(104.0, 25.0) + 0.6 * vec2(wob(at / 44.0 + drift, 55.0), wob(at / 44.0 - drift, 57.0)); float m = 1.0 - abs(noise(q, 51.0) * 2.0 - 1.0), m2 = 1.0 - abs(noise(q * 2.3 + 7.0, 53.0) * 2.0 - 1.0); m = m * 0.84 + 0.16 * m2;
      float kk = clamp(own, 0.0, 1.0), from = mix(-0.3, 0.95, pow(kk, 0.42)), open = smoothstep(from, from + mix(0.5, 0.07, sqrt(kk)), m), near1 = smoothstep(from - 0.24, from + 0.04, m), T = open * (0.86 - 0.52 * sqrt(kk)) * (0.78 + 0.34 * m);
      float live = 1.0 - smoothstep(0.86, 1.12, own); c = mix(c, c * 0.3, near1 * live * 0.8); c += burn(0.17) * near1 * (1.0 - kk) * live * 0.9 * t_heat; c = mix(c, burn(T) * t_heat, open * live);
      c += burn(0.2) * smoothstep(0.93, 0.985, m) * smoothstep(0.7, 1.0, own) * exp(-max(0.0, k - 0.9) * 1.5) * (0.8 + 0.2 * sin(time * 5.0 + at.x * 0.05)) * t_resid * 1.6; // the last red, deep in the cracks
      if (t_bubble > 0.0 && k > 0.12 && k < 1.25) { vec2 g = at / 31.0; ivec2 cell = ivec2(floor(g)); vec2 o = vec2(hash(cell, 81.0), hash(cell, 83.0)); float when = 0.15 + 0.8 * hash(cell, 85.0), a = (k - when) * t_cool / 0.26, rr = (2.6 + 4.4 * hash(cell, 87.0)) * t_bubble; if (a > 0.0 && a < 1.0 && t > 9.0) { float R = rr * min(1.0, a * 1.7), far = length((g - floor(g) - 0.28 - 0.44 * o) * 31.0), pop = smoothstep(0.62, 0.7, a), ring = 1.0 - smoothstep(0.0, 1.4 + px * 0.5, abs(far - R * (1.0 + 0.7 * pop))); float inR = 1.0 - smoothstep(R - 1.0, R, far); c = mix(c, vec3(0.012, 0.007, 0.008), inR * (1.0 - pop) * 0.8); c += burn(0.62 - 0.4 * kk) * (ring * (1.0 - pop * a) + inR * pop * (1.0 - a) * 1.4) * 0.9; } }
      c += burn(1.0 - 0.3 * seam) * (1.0 - smoothstep(0.02, 0.085, born)) * (1.0 - 0.6 * seam) * t_heat; }
    if (gone > 0.0) { float eat = 0.65 * noise(at / 40.0, 41.0) + 0.35 * noise(at / 13.0, 43.0), line = gone * 1.3 - 0.15; c = mix(c, vec3(0.006, 0.005, 0.006), gone * 0.7) + burn(0.24) * (1.0 - smoothstep(0.0, 0.07, abs(eat - line))) * (1.0 - gone) * 0.45 * body; } // a thin red line eats it up
    if (p_ca >= 0.0 && p_ca < 1.2) { /* somebody fell in: the skin breaks round them and the heat below shows, then it closes again */
      float r = length(p - fell), wide = 34.0 + 210.0 * (1.0 - exp(-p_ca * 9.0)), g = exp(-p_ca * 3.2), m = 1.0 - abs(noise(at / 30.0 + 0.4 * vec2(wob(at / 26.0, 65.0), wob(at / 26.0, 67.0)), 61.0) * 2.0 - 1.0), in2 = 1.0 - smoothstep(wide * 0.45, wide, r), crack = smoothstep(0.97 - 0.22 * g, 0.99, m) * in2;
      c = mix(c, burn(0.25 + 0.6 * g) * t_heat, crack * min(1.0, g * 1.8)); c += burn(0.7) * exp(-r * r / 1500.0) * exp(-p_ca * 8.0) * 1.1; } }
  else if (p_speed > 0.0) { c = mix(c, c * 0.35 + 0.002, gone); // the gloss goes first
    if (born < 0.4) { /* melting: white where the laser is, then blue and rough, then the black closes over it from the edges */
      vec2 fl = uv / vec2(46.0, 24.0); fl += 0.9 * vec2(wob(at / 38.0 + time * 0.9, 55.0), wob(at / 38.0 - time * 0.8, 57.0)); float m = 1.0 - abs(noise(fl, 51.0) * 2.0 - 1.0); m = m * 0.8 + 0.2 * noise(fl * 2.7, 53.0); float blue = 1.0 - smoothstep(0.1 + 0.12 * m, 0.24 + 0.12 * m, born + 0.05 * (1.0 - smoothstep(0.0, 22.0, t))), white = 1.0 - smoothstep(0.025, 0.075, born);
      c = mix(c * smoothstep(0.1, 0.34, born), vec3(0.012, 0.17, 0.62) * (0.12 + 1.3 * m * m) + vec3(0.2, 0.75, 1.0) * pow(m, 9.0) * 1.9, blue * min(1.0, t_heat)) * mix(1.0, t_heat, blue) + vec3(0.85, 0.97, 1.0) * white * 1.6 * t_heat; }
    if (p_ca >= 0.0) { /* a short discharge through the tar, and a glance of light where it fell in */
      float r = length(p - fell), g = exp(-p_ca * 9.0), vein = 1.0 - smoothstep(0.0, 0.05 + r * 0.00012, abs(noise(at / 44.0 + floor(p_ca * 24.0) * 3.7, 61.0) - 0.5));
      c += (vec3(0.2, 0.85, 1.0) * vein * (1.0 - smoothstep(30.0, 60.0 + 520.0 * min(p_ca * 5.0, 0.32), r)) * 1.5 + vec3(0.5, 0.9, 1.0) * exp(-r * r / 1500.0) * 0.8) * g; } }
  s.glow = s.glow * (1.0 - body) + c * body;`;

/* one for each drawing: what an ability shows and what the test bench changes are the same tar */
const made = new WeakMap(); export const shared = G => { let t = made.get(G); if (!t) made.set(G, t = make(G)); return t; };
export function make(G) {
  const uniforms = { uPad2: { value: 60 } }; for (const k of KEYS) uniforms['t_' + k] = { value: LOOKS.W[k] };
  const face = G.surface({ name: 'tar', fronts: true, pad: 60, uniforms, params: { speed: 0, left: 9, stop: 1e5, cx: 0, cy: 0, ca: -1 }, head: 'uniform float uPad2;\n' + HEAD, surface: LOOK });
  return { strip: face.strip, drop: face.drop, face, set(k, v) { uniforms['t_' + k].value = v; }, get: k => uniforms['t_' + k].value, look(q) { for (const k of KEYS) uniforms['t_' + k].value = LOOKS[q][k]; } }; }

window.Tar = { make, shared, LOOKS, DIALS }; // for the files that are not modules
