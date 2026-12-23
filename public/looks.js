/* Looks for the whole game: the finished picture (streets, champions, effects) goes through one more shader before it reaches the screen.
   Off unless somebody picks one: then nothing here runs. Bars, numbers and menus are other canvases and never change, and the bathhouse behind the menu keeps its own light.
   How: gfx.js draws in parts while a look is on. First everything solid (bare), then smoke, marks and effects on top (pic). The fog of war is left out
   and drawn here, so every look has its own. The numbered picture covers the whole screen, so a look knows who is where and how deep everything is.
   From that it works out for every spot: its place in the world, if it is street, wall or roof, if the sun reaches it, how deep in a corner it lies.
   That is the picture `surf`. Patterns are laid out in the world, not on the screen, so they stay on the street when the camera moves.
   A new look: a block in LOOKS.
     day, night: light, haze (fog and sky), sat, fog, lamps, pools (lamp light on the street, poolColor), smog, zenith. What is left out stays as the game has it
     ink: { color, width } of the line round champions
     sun: from where the light comes. glow: n, the look gets glow(uv): what is brighter than n, blurred
     main: sets `c`, the finished street and houses, before champions, effects and the fog of war. It can use:
       b     the solid picture there, small patterns smoothed away        raw   the same with everything on it
       sun   1 in the light, 0 in shadow (shade(), softSun is the same, blurred)   ao    1 in the open, 0 deep in a corner
       up    1 street or roof, 0 wall     road  1 street                  P     the place in the world, q the place on its surface
       pool  1 under a street lamp at night
       ln    1 on an edge                 night 0 by day, 1 at night      lamp  1 on what shines by itself at night
     over: 1  the game is drawn as always, with its own light and fog of war, and main only colors the finished picture: it has at() and glow(), none of the rest
     who, fx, fow: what happens to champions, effects and the fog of war. The usual ones are USUAL */
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const HEAD = `uniform sampler2D pic, bare, surf, idT, depT, glowT, fogT, sunT; uniform vec2 res; uniform float pr, time, night, wide; uniform vec4 hole, fogBox; uniform float fogA; uniform vec3 eye, sunAt; uniform vec2 nf; uniform mat4 VP, iVP, sunVP; uniform vec2 sunPx; varying vec2 vUv;
const vec3 LW = vec3(.299, .587, .114);
vec3 at(vec2 p) { return texture2D(pic, p).rgb; }
float lum(vec3 c) { return dot(c, LW); }
vec3 sat(vec3 c, float k) { return max(vec3(0.), mix(vec3(lum(c)), c, k)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
vec3 glow(vec2 p) { return texture2D(glowT, p).rgb; }
vec3 screen(vec3 a, vec3 b) { return 1. - (1. - clamp(a, 0., 1.)) * (1. - clamp(b, 0., 1.)); }
/* 1 on whoever has an ink line: champions, minions, camps, coins */
float who(vec2 p) { return step(.002, texture2D(idT, p).r); }
/* depth as it is stored is flat over any flat surface, whatever the angle, so only real edges bend it */
float dep(vec2 p) { return 1. - texture2D(depT, p).r; }
float far(vec2 p) { float d = texture2D(depT, p).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
vec3 world(vec2 p) { vec4 q = iVP * vec4(vec3(p, texture2D(depT, p).r) * 2. - 1., 1.); return q.xyz / q.w; }
/* 1 on what is left of a house that turned see-through in front of you: a pattern of dots, no edges and no corners. Everything else there is as real as elsewhere */
float cutOff(vec2 p) { if (hole.w <= 0. || length((p - hole.xy) * vec2(res.x / res.y, .8)) > hole.w * 1.02 || far(p) > hole.z - 28.) return 0.; return step(22., world(p).z); }
float bend(vec2 p, vec2 w) { float c = dep(p), a = dep(p + vec2(w.x, 0.)) + dep(p - vec2(w.x, 0.)) - 2. * c, b = dep(p + vec2(0., w.y)) + dep(p - vec2(0., w.y)) - 2. * c;
  if (hole.w > 0. && cutOff(p) + cutOff(p + vec2(w.x, 0.)) + cutOff(p - vec2(w.x, 0.)) + cutOff(p + vec2(0., w.y)) + cutOff(p - vec2(0., w.y)) > 0.) return 0.;
  return max(abs(a), abs(b)) / max(c, 1e-5); }
/* a line w pixels wide round everything, smooth because it looks four times */
float edge(vec2 p, float w, float from) { vec2 q = w * pr * .5 / res, s = q * .5; float e = 0.;
  e += smoothstep(from, from * 2.2, bend(p + s * vec2(.5, 1.), q)); e += smoothstep(from, from * 2.2, bend(p + s * vec2(-1., .5), q));
  e += smoothstep(from, from * 2.2, bend(p + s * vec2(-.5, -1.), q)); e += smoothstep(from, from * 2.2, bend(p + s * vec2(1., -.5), q)); return e * .25; }
/* small patterns become one flat color, edges stay */
vec3 flatten(sampler2D t, vec2 p, float r) { vec3 c = texture2D(t, p).rgb, s = c; float n = 1.;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = sqrt((float(i) + .5) / 12.) * r * pr; vec3 q = texture2D(t, p + vec2(cos(a), sin(a)) * d / res).rgb; float w = exp(-dot(q - c, q - c) * 28.); s += q * w; n += w; }
  return s / n; }
/* n steps of light, with a soft seam so nothing flickers */
float steps(float l, float n) { float x = l * n, f = floor(x); return (f + smoothstep(.38, .62, x - f)) / n; }
/* printed dots and drawn lines, in units of the world. k: how much of the surface they cover. w is one pixel, so they stay smooth and melt into a tone when they get too small */
float dots(vec2 p, float s, float k, float w) { p = mat2(.7071, -.7071, .7071, .7071) * p / s; float d = length(fract(p) - .5), r = sqrt(clamp(k, 0., 1.)) * .66, e = max(w / s, .02); return mix(smoothstep(r + e, r - e, d), k, smoothstep(.35, .7, e)); }
float hatch(vec2 p, float s, float k, float w) { float x = (p.x + p.y) * .7071 / s, d = abs(fract(x) - .5) * 2., e = max(2. * w / s, .02); return mix(smoothstep(k + e, k - e, d), k, smoothstep(.5, 1., e)); }
`;

/* sun, corners, up, edge */
const SURF = `void main() { if (texture2D(depT, vUv).r > .99999) { gl_FragColor = vec4(1., 1., 0., 0.); return; }
  vec2 e = 1. / res; vec3 P = world(vUv), r = world(vUv + vec2(e.x, 0.)) - P, l = P - world(vUv - vec2(e.x, 0.)), t = world(vUv + vec2(0., e.y)) - P, d = P - world(vUv - vec2(0., e.y));
  vec3 n = normalize(cross(dot(r, r) < dot(l, l) ? r : l, dot(t, t) < dot(d, d) ? t : d)); if (dot(n, eye - P) < 0.) n = -n;
  float here = far(vUv), sun = smoothstep(.02, .14, dot(n, sunAt));
  /* seen from the sun (shade() below): is something nearer to it than this spot? Seven looks round it, and most have to say so, or wires would throw scratches */
  if (cutOff(vUv) < .5 && P.z < 6. && hole.w > 0. && length((vUv - hole.xy) * vec2(res.x / res.y, .8)) < hole.w * 1.12) sun = 1.; // street between the dots of a see-through house: its neighbours say nothing about which way it faces
  if (sun > 0.) { vec4 c = sunVP * vec4(P + n * (1.5 + sunPx.y * 1.5) + sunAt * 2., 1.); vec3 q = c.xyz * .5 + .5; float hit = step(texture2D(sunT, q.xy).r, q.z);
    for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; hit += step(texture2D(sunT, q.xy + vec2(cos(a), sin(a)) * sunPx.x * 1.8).r, q.z); }
    sun *= 1. - smoothstep(.35, .65, hit / 7.); }
  float ao = 0., R = 55. * res.y / (here * .75) / res.y, seen = 0.;
  for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., a = float(i) * 2.399 + .4; vec2 p = vUv + vec2(cos(a) * res.y / res.x, sin(a)) * k * R; vec3 v = world(p) - P; float L = length(v); if (cutOff(p) < .5) ao += max(0., dot(n, v) / (L + 1.) - .12) * smoothstep(110., 40., L); }
  /* seams in the street are no edges: something has to stand up */
  vec2 k = wide * pr * .7 / res; float z = P.z, tall = max(max(abs(world(vUv + vec2(k.x, 0.)).z - z), abs(world(vUv - vec2(k.x, 0.)).z - z)), max(abs(world(vUv + vec2(0., k.y)).z - z), abs(world(vUv - vec2(0., k.y)).z - z)));
  gl_FragColor = vec4(mix(sun, 1., cutOff(vUv)), clamp(1. - ao / 12. * 2.4 * (1. - cutOff(vUv)), 0., 1.), n.z > .6 ? 1. : 0., edge(vUv, wide, .0085) * mix(1., smoothstep(3., 9., tall), step(z, 9.))); }`;

const USUAL = {
  /* champions keep their own colors, with a little of the light of the place */
  who: 'vec3 h = raw * mix(vec3(1.), tint, .35);',
  /* effects keep their colors */
  fx: 'vec3 f = raw;',
  fow: 'c = mix(c, vec3(.05, .07, .14), dark * .8);'
};

/* what every look starts from */
const START = `vec4 S = texture2D(surf, vUv); { float ln0 = S.a, n = 1.; for (int i = 0; i < 10; i++) { float a = float(i) * 2.399, r = sqrt((float(i) + .5) / 10.) * 2.6 * pr; S += texture2D(surf, vUv + vec2(cos(a), sin(a)) * r / res); n++; } S /= n; S.r = smoothstep(.36, .64, S.r); S.a = ln0; } // what most of its neighbours say: smooth edges, no specks
  vec3 raw = at(vUv), b0 = texture2D(bare, vUv).rgb, b = flatten(bare, vUv, 4.), P = world(vUv), c = b, tint = vec3(1.);
  float sun = S.r, ao = S.g, up = max(step(.5, texture2D(surf, vUv).b), step(P.z, 15.)), ln = S.a, m = who(vUv), sky = step(.99999, texture2D(depT, vUv).r);
  float road = up * step(P.z, 16.) * (1. - sky), px = far(vUv) / res.y * .75; vec2 q = up > .5 ? P.xy : vec2((P.x + P.y) * .7071, P.z), scr = vUv * res / pr;
  float hiB = max(b.r, max(b.g, b.b)), lamp = night * smoothstep(.72, .95, hiB) * (1. - m) * step(18., P.z);
  float pool = night * road * smoothstep(.07, .32, b.r - b.b); // in the light of a street lamp
  vec3 dif = abs(raw - b0); float fx = smoothstep(.012, .075, max(dif.r, max(dif.g, dif.b)));
  float dark = 0.; { vec4 A = iVP * vec4(vUv * 2. - 1., 1., 1.); vec3 way = A.xyz / A.w - eye; vec2 g = eye.xy - way.xy * eye.z / way.z; if (fogA > 0.) dark = texture2D(fogT, (g - fogBox.xy) / fogBox.zw).r * fogA; }
`;
const SOFT = `float softSun = 0., softAo = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, r = sqrt((float(i) + .5) / 12.) * 7. * pr; vec2 s = texture2D(surf, vUv + vec2(cos(a), sin(a)) * r / res).rg; softSun += s.x / 12.; softAo += s.y / 12.; }
`;

/* the family of Cartoon, summer: steps of light, real shadows and lines in a dark shade of the thing itself.
   street and paved: the color of the road and how much of it. n how many steps, k how strong the colors, lit and shd the light and the shadow (day, night), hard how sharp shadows end, line how dark lines are */
const toon = ({ n, k, lit, shd, hard, line, street = '.80, .77, .74', paved = .5, lift = .62, soft = 0, vivid = 1.25 }) => ({
  main: `float l = max(lum(b), .001); c = sat(b * (steps(pow(l, ${lift.toFixed(2)}), ${n.toFixed(1)}) + .05) / l, ${k.toFixed(2)}); c = mix(c, vec3(${street}) * (steps(pow(l, ${lift.toFixed(2)}), ${n.toFixed(1)}) + .32), road * ${paved.toFixed(2)});
      vec3 lit = mix(vec3(${lit[0]}), vec3(${lit[1]}), night), shd = mix(vec3(${shd[0]}), vec3(${shd[1]}), night);
      float s = smoothstep(.5 - ${hard.toFixed(3)}, .5 + ${hard.toFixed(3)}, ${soft ? 'softSun' : 'sun'}), a = smoothstep(.5, .78, ${soft ? 'softAo' : 'ao'});
      c *= mix(shd, lit, s) * mix(vec3(.72, .66, .88), vec3(1.), a); c = mix(c, vec3(1., .74, .42) * mix(.7, 1., s), steps(pool, 3.) * .8); c = mix(c, b * 1.2, lamp);
      c = mix(c, c * ${(1 - line).toFixed(2)} + vec3(.05, .02, .12) * ${line.toFixed(2)}, ln * .95); tint = mix(lit * .5 + .5, lit * .5 + .55, night);`,
  who: `vec3 h = sat(raw, ${vivid.toFixed(2)}) * tint * mix(.86, 1.06, smoothstep(.4, .6, sun));`
});

const LOOKS = {
  cartoon: {
    name: 'Cartoon',
    about: 'Flat colors in steps, dark lines round everything',
    main: `vec3 o = b0; c = flatten(bare, vUv, 5.); float l = max(lum(c), .001), s = steps(pow(l, .72), 6.) + .04; c *= s / l; c = sat(c, 1.5); c = mix(c, vec3(.09, .06, .13), ln * .85);`,
    who: 'vec3 h = raw; { float l = max(lum(h), .001); h = sat(h * mix(steps(pow(l, .72), 6.) + .04, pow(l, .85), .55) / l, 1.5); }',
    fx: 'vec3 f = raw; { float l = max(lum(f), .001); f = sat(f * (steps(pow(l, .72), 6.) + .04) / l, 1.4); }'
  },
  neon: {
    name: 'Neon night',
    about: 'Dark blue city, everything bright glows',
    over: 1,
    glow: .5,
    main: `vec2 d = (vUv - .5); d *= dot(d, d) * .006; c = vec3(at(vUv + d).r, at(vUv).g, at(vUv - d).b);
      float l = lum(c); c = sat(c, 1.45); c *= mix(vec3(.42, .50, .95), vec3(1.12, 1., 1.1), smoothstep(.12, .75, l)); c = mix(c, c * c * (3. - 2. * c), .7);
      c += vec3(.02, .015, .06) * (1. - l); vec3 g = sat(glow(vUv), 1.7) * vec3(1.05, .85, 1.25); c = 1. - (1. - clamp(c, 0., 1.)) * (1. - clamp(g * .95, 0., 1.));
      c *= 1. - .35 * smoothstep(.4, .95, distance(vUv, vec2(.5)));`
  },
  summer: {
    name: 'Cartoon, summer',
    about: 'Cartoon in bright sun, with real shadows from every house and lamp',
    sun: [-.62, .3, .72],
    ink: { color: '#2a1838', width: 2.4 },
    day: { light: '#ffffff', haze: '#bfe2fb', zenith: '#4fa8ec', sat: 1.2, fog: .12, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#2b3a78', zenith: '#101a44', sat: 1.1, fog: .3, pools: 1.5, lamps: 1.25 },
    ...toon({ n: 7, k: 1.55, lit: ['1.2, 1.1, .9', '.50, .70, .94'], shd: ['.50, .54, .86', '.25, .29, .62'], hard: .15, line: .78 }),
    fow: 'c = mix(c, c * vec3(.42, .47, .68) + vec3(.02, .03, .07), smoothstep(.2, .55, dark));'
  },
  bold: {
    name: 'Cartoon, bold',
    about: 'Thick black lines, few steps, deep shadows and loud colors',
    sun: [-.5, .5, .70],
    wide: 3.8,
    ink: { color: '#0b0812', width: 3.8 },
    day: { light: '#ffffff', haze: '#ffd98a', zenith: '#ff9d5c', sat: 1.3, fog: .08, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#412a8c', zenith: '#160c3e', sat: 1.25, fog: .2, pools: 1.5, lamps: 1.3 },
    ...toon({ n: 4, k: 2, lit: ['1.22, 1.14, .98', '.66, .64, .92'], shd: ['.34, .30, .62', '.17, .14, .48'], street: '.70, .78, .96', paved: .78, hard: .08, line: .97, lift: .56, vivid: 1.45 }),
    fow: 'c = mix(c, c * vec3(.34, .30, .54) + vec3(.02, .01, .06), smoothstep(.3, .42, dark));'
  },
  gentle: {
    name: 'Cartoon, soft',
    about: 'Thin colored lines, light pastel colors, soft shadows',
    sun: [-.55, .35, .76],
    soft: 1,
    wide: 1.8,
    ink: { color: '#6b4a72', width: 2 },
    day: { light: '#ffffff', haze: '#fff0e6', zenith: '#b5e0f2', sat: 1.1, fog: .3, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#6a6cb8', zenith: '#33387a', sat: 1.05, fog: .35, pools: 1.2, lamps: 1.2 },
    ...toon({ n: 9, k: 1.45, lit: ['1.14, 1.09, 1.02', '.66, .72, 1.08'], shd: ['.74, .70, .94', '.42, .44, .78'], street: '.93, .86, .82', paved: .5, hard: .34, line: .52, lift: .44, soft: 1, vivid: 1.15 }),
    fow: 'c = mix(c, mix(vec3(.60, .58, .74), vec3(.15, .16, .34), night) * (.6 + .45 * lum(c)), smoothstep(.05, .6, dark) * .82);'
  },
  sunset: {
    name: 'Cartoon, sunset',
    about: 'Low orange sun, long violet shadows',
    sun: [-.80, .16, .40],
    glow: .7,
    ink: { color: '#2c0f38', width: 2.4 },
    day: { light: '#ffffff', haze: '#ffb98a', zenith: '#e8688a', sat: 1.2, fog: .35, pools: .6, lamps: 1.1 },
    night: { light: '#ffffff', haze: '#6a2f78', zenith: '#1d1048', sat: 1.15, fog: .4, pools: 1.6, lamps: 1.3 },
    ...toon({ n: 6, k: 1.55, lit: ['1.42, 1.02, .66', '.98, .52, .74'], shd: ['.50, .36, .74', '.28, .18, .54'], street: '.86, .76, .80', paved: .45, hard: .14, line: .8 }),
    last: 'c = screen(c, glow(vUv) * vec3(.5, .3, .16));',
    fow: 'c = mix(c, c * vec3(.46, .34, .60) + vec3(.05, .02, .08), smoothstep(.2, .55, dark));'
  },
  comic: {
    name: 'Comic book',
    about: 'Thick ink, strong colors and printed dots in the shadows',
    sun: [-.5, .45, .74],
    ink: { color: '#0d0a14', width: 3.4 },
    wide: 3.4,
    day: { light: '#ffffff', haze: '#ffe9b0', zenith: '#58b6e8', sat: 1.25, fog: .1, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#3b2f86', zenith: '#181040', sat: 1.2, fog: .2, pools: 1.2, lamps: 1.25 },
    main: `float l = max(lum(b), .001); vec3 k = sat(b / max(hiB, .05), 2.1); float v = steps(pow(l, .55), 4.); c = k * (v * .95 + .12);
      vec3 paper = mix(vec3(1., .95, .80), vec3(.42, .46, .95), night); c = mix(c, c * paper * 1.12, .9);
      float s = smoothstep(.4, .6, sun); vec3 blue = mix(vec3(.17, .17, .48), vec3(.05, .04, .20), night);
      c = mix(c, blue, dots(q, 13., .62 * (1. - s), px) * .82); c = mix(c, c * .62, (1. - s) * .45);
      c = mix(c, c * vec3(1.05, .8, .55), dots(q + 6.5, 13., .16 * road * s * (1. - night), px) * .55);
      c = mix(c, vec3(.05, .04, .08), smoothstep(.46, .36, ao) * .9); c = mix(c, b * 1.2, lamp);
      c = mix(c, vec3(.04, .03, .07), ln);`,
    who: 'vec3 h = sat(raw, 1.45); { float l = max(lum(h), .001); h *= mix(1., (steps(pow(l, .7), 5.) + .06) / l, .5); } h = mix(h, h * vec3(.45, .42, .75), dots(scr, 5., .45 * (1. - smoothstep(.4, .6, sun)), 1.) * .6);',
    fx: 'vec3 f = sat(raw, 1.35);',
    fow: 'c = mix(c, vec3(.05, .04, .13), dots(q, 17., smoothstep(.05, .8, dark) * .3, px) * .75); c = mix(c, c * .62, smoothstep(.2, .5, dark) * .7);'
  },
  fine: {
    name: 'Fine line',
    about: 'Thin lines, soft flat colors and hatching, like a French comic',
    sun: [-.66, .22, .71],
    ink: { color: '#2b2350', width: 1.7 },
    wide: 1.5,
    day: { light: '#ffffff', haze: '#ffe3cf', zenith: '#8fd0d6', sat: 1., fog: .25, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#5a5aa8', zenith: '#262a66', sat: 1., fog: .35, pools: 1.2, lamps: 1.2 },
    main: `float l = pow(lum(b), .6); vec3 k = sat(b / max(hiB, .05), 1.9); // each kind of surface has its own soft color, the house's own shows through
      vec3 dayC = road > .5 ? mix(vec3(.80, .62, .52), vec3(1., .88, .70), smoothstep(.35, .8, l)) : up > .5 ? mix(vec3(.90, .47, .40), vec3(.98, .76, .55), smoothstep(.3, .75, l)) : mix(vec3(.52, .70, .70), vec3(.97, .93, .82), smoothstep(.25, .7, l));
      vec3 nightC = road > .5 ? mix(vec3(.23, .25, .50), vec3(.44, .46, .72), smoothstep(.35, .8, l)) : up > .5 ? mix(vec3(.36, .26, .56), vec3(.60, .42, .68), smoothstep(.3, .75, l)) : mix(vec3(.17, .30, .48), vec3(.38, .52, .68), smoothstep(.25, .7, l));
      c = mix(mix(dayC, nightC, night), k * mix(vec3(.95, .9, .84), vec3(.5, .52, .8), night), smoothstep(.12, .5, (hiB - min(b.r, min(b.g, b.b))) / max(hiB, .05)) * .7);
      float s = smoothstep(.35, .65, sun); c *= mix(mix(vec3(.70, .62, .86), vec3(.62, .60, .84), night), vec3(1.), s);
      vec3 ink = mix(vec3(.22, .17, .38), vec3(.07, .06, .20), night); float far_ = smoothstep(900., 2600., far(vUv));
      c = mix(c, ink, hatch(q, 15., .13, px) * (1. - s) * .55 + hatch(vec2(-q.x, q.y), 15., .12, px) * smoothstep(.72, .5, ao) * .55);
      c = mix(c, vec3(1., .72, .52), steps(pool, 3.) * .7); c = mix(c, b * 1.25, lamp); c = mix(c, ink, ln * (.92 - .5 * far_)); tint = mix(vec3(1.05, 1., .94), vec3(.85, .88, 1.1), night);`,
    who: 'vec3 h = sat(raw, 1.15) * 1.08 * tint;',
    fow: 'vec3 fd = mix(vec3(.50, .47, .66), vec3(.11, .11, .27), night); c = mix(c, fd * (.55 + .45 * lum(c)), smoothstep(.1, .6, dark) * .85); c = mix(c, fd * .6, hatch(q, 22., .1, px) * smoothstep(.2, .6, dark) * .6);'
  },
  manga: {
    name: 'Manga',
    smoke: 0,
    about: 'Black and white with screen tones. Only champions, minions and abilities have color',
    sun: [-.45, .5, .74],
    ink: { color: '#08080a', width: 3 },
    wide: 2.6,
    day: { light: '#ffffff', haze: '#ffffff', zenith: '#e8e8ee', sat: 0., fog: .25, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#3a3a44', zenith: '#101014', sat: 0., fog: .3, pools: 1.4, lamps: 1.3 },
    main: `float l = pow(lum(b), .55), s = smoothstep(.4, .6, sun); vec3 pap = vec3(.975, .97, .95), ink = vec3(.05, .05, .07);
      float t = road > .5 ? .0 : up > .5 ? .13 : .0; t += (1. - smoothstep(.25, .8, l)) * mix(.32, .10, road); // darker things get more tone
      t = mix(t, t * .5 + .52, night); float k = mix(t + .34, t, s); k *= smoothstep(.03, .09, k);
      c = mix(pap, ink, mix(dots(q, 9., clamp(k, 0., .86), px) * .9, clamp(k, 0., .9) * .62 + .30 * dots(q, 9., clamp(k, 0., .86), px), night)); if (road > .5) c = mix(c, pap, smoothstep(.70, .80, l) * mix(1., .75, night)); // the white marks of the street
      c = mix(c, ink, hatch(q, 11., .30, px) * smoothstep(.70, .50, ao) * .85); c = mix(c, vec3(1.), lamp); c = mix(c, ink, ln);`,
    who: 'vec3 h = sat(raw, 1.35) * 1.06;',
    fx: 'vec3 f = sat(raw, 1.3); { float k = max(raw.r, max(raw.g, raw.b)) - min(raw.r, min(raw.g, raw.b)); f = mix(mix(c, vec3(steps(lum(raw), 4.) * 1.05), .8), f, smoothstep(.04, .16, k)); }',
    fow: 'c = mix(c, vec3(.07, .07, .09), max(hatch(vec2(-q.x, q.y), 26., smoothstep(.1, .6, dark) * .22, px) * .8, smoothstep(.1, .55, dark) * mix(.38, .6, night)));'
  },
  film: {
    name: 'Anime film',
    about: 'Painted streets, warm sun and the shadows of clouds passing over',
    sun: [-.70, .28, .62],
    soft: 1,
    glow: .66,
    ink: { color: '#3a2430', width: 1.6 },
    day: { light: '#fffaf0', haze: '#d6ecff', zenith: '#3f94e0', sat: 1.25, fog: .3, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#1f3f66', zenith: '#0a1a3c', sat: 1.1, fog: .45, pools: 1.7, lamps: 1.3 },
    main: `float w = cloud(q / 95. + cloud(q / 210.) * 2.), g = cloud(q / 23.); c = pow(b, vec3(.80)); c = sat(c, mix(1.45, .95, road)); c *= .88 + .20 * w + .10 * g; // paint laid on in washes
      c = mix(c, c * mix(vec3(.80, 1.0, .66), vec3(.7, 1.02, .98), night), road * smoothstep(.50, .78, w) * .42); // moss and dust between the stones
      float sky2 = smoothstep(.46, .62, cloud(P.xy / 1150. + time * vec2(.012, .006))), s = softSun * mix(1. - sky2 * .75, 1., night);
      vec3 lit = mix(vec3(1.32, 1.21, 1.03), vec3(.42, .60, .92), night), shd = mix(vec3(.56, .64, .90), vec3(.20, .30, .56), night);
      c *= mix(shd, lit, s); c *= mix(vec3(.55, .50, .66), vec3(1.), smoothstep(.25, .95, softAo)); c = mix(c, b * vec3(1.3, 1.12, .85), lamp);
      c = mix(c, c * .45, ln * .55); c = mix(c, c * c * (3. - 2. * c), .35); c = screen(c, glow(vUv) * mix(vec3(.45, .36, .22), vec3(.95, .66, .36), night));
      tint = mix(mix(vec3(.82, .87, 1.02), vec3(1.14, 1.05, .9), s), vec3(.76, .86, 1.12), night);`,
    who: 'vec3 h = sat(raw, 1.2) * mix(vec3(1.), tint, .7);',
    fx: 'vec3 f = screen(raw, glow(vUv) * .35);',
    fow: 'c = mix(c, mix(vec3(.24, .33, .48), vec3(.03, .06, .14), night) * (.6 + .7 * lum(c)), smoothstep(.0, .65, dark) * .82);'
  },
  water: {
    name: 'Watercolor',
    about: 'Thin paint on white paper, darker where it dried, with pencil lines',
    sun: [-.55, .4, .73],
    soft: 1,
    ink: { color: '#4a3b52', width: 1.8 },
    wide: 1.8,
    day: { light: '#ffffff', haze: '#fbf6ec', zenith: '#a9d3e6', sat: 1.3, fog: .5, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#7f8cc0', zenith: '#3b478a', sat: 1.2, fog: .4, pools: 1.2, lamps: 1.25 },
    main: `float w = cloud(q / 120. + cloud(q / 60.) * 1.3), g = noise(q / 9.) * .5 + noise(q / 4.) * .5, pg = noise(scr * .55) * .5 + hash(floor(scr)) * .5;
      vec3 k = sat(b / max(hiB, .05), 2.); k = mix(k, road > .5 ? vec3(.93, .84, .74) : up > .5 ? vec3(.62, .76, .90) : vec3(.96, .88, .80), .42); float l = pow(lum(b), .62);
      float d = (1.05 - l) * (.55 + .75 * w) + .06 * g; d += .20 * smoothstep(.035, .0, abs(w - .5)) * .8; // how much paint lies there, with a darker rim where a wash dried
      d += .28 * (1. - smoothstep(.0, .55, abs(softAo - .62) * 2.2)) * .5;
      vec3 pap = mix(vec3(.985, .97, .94), vec3(.52, .58, .86), night); c = pap * mix(vec3(1.), k * mix(1., .72, night), clamp(d * 1.25, 0., 1.));
      float s = smoothstep(.25, .75, softSun + (g - .5) * .35); c *= mix(mix(vec3(.66, .64, .88), vec3(.52, .54, .80), night), vec3(1.), s);
      c *= mix(vec3(.70, .62, .78), vec3(1.), smoothstep(.3, .9, softAo)); c = mix(c, vec3(1., .80, .52) * (.9 + .15 * w), pool * .75); c = mix(c, vec3(1., .93, .72), lamp);
      c = mix(c, vec3(.27, .23, .34), ln * (.35 + .55 * smoothstep(.3, .6, noise(q / 14.)))); c *= .955 + .07 * pg;`,
    who: 'vec3 h = sat(raw, 1.25); h = mix(h, 1. - (1. - h) * .88, .7); h *= .97 + .05 * hash(floor(scr));',
    fow: 'float fe = smoothstep(.12, .5, dark + (w - .5) * .35); c = mix(c, mix(vec3(.55, .56, .72), vec3(.17, .19, .38), night) * (.72 + .4 * lum(c)) * (.9 + .2 * w), fe * .85);'
  },
  toy: {
    name: 'Toy box',
    about: 'A little model town: smooth plastic, soft shadows, sweet colors',
    sun: [-.5, .42, .76],
    soft: 1,
    glow: .74,
    ink: { color: '#4b2f55', width: 0 },
    day: { light: '#ffffff', haze: '#ffe6ea', zenith: '#a5dcff', sat: 1.35, fog: .3, pools: 0, lamps: 1 },
    night: { light: '#ffffff', haze: '#5a4b9c', zenith: '#241c5c', sat: 1.25, fog: .3, pools: 1.5, lamps: 1.3 },
    main: `vec3 k = sat(b / max(hiB, .05), 2.3); float l = pow(lum(b), .5); k = mix(k, road > .5 ? vec3(.80, .82, .98) : up > .5 ? vec3(.62, .90, .86) : vec3(1., .84, .80), .5); c = k * (.36 + .72 * l);
      vec3 lit = mix(vec3(1.12, 1.06, .98), vec3(.60, .56, .92), night), shd = mix(vec3(.62, .58, .86), vec3(.27, .25, .60), night);
      c *= mix(shd, lit, smoothstep(.1, .9, softSun)); c *= mix(vec3(.42, .32, .56), vec3(1.), smoothstep(.1, .95, softAo));
      c += (1. - night * .5) * ln * softSun * vec3(.30, .27, .24) * (1. - road); // light caught by the rounded edges
      c = mix(c, vec3(1., .70, .48), pool * .7); c = mix(c, vec3(1.15, .98, .70), lamp); c = screen(c, glow(vUv) * mix(.25, .8, night)); tint = mix(vec3(1.06, 1.02, 1.), vec3(.82, .82, 1.15), night);`,
    who: 'vec3 h = sat(pow(raw, vec3(.88)), 1.35) * mix(vec3(1.), tint, .7) * mix(.84, 1.10, smoothstep(.1, .9, softSun)) * mix(vec3(.78, .70, .86), vec3(1.), smoothstep(.1, .8, softAo));',
    fow: 'c = mix(c, mix(vec3(.47, .44, .70), vec3(.09, .08, .24), night) * (.55 + .5 * lum(c)), smoothstep(0., .65, dark) * .86);'
  },
  rain: {
    name: 'Rain',
    about: 'Wet streets that mirror houses, lamps and abilities',
    sun: [-.3, .4, .86],
    soft: 1,
    glow: .55,
    ink: { color: '#0c1420', width: 2 },
    day: { light: '#f2f7ff', haze: '#a9bccc', zenith: '#61758a', sat: 1., fog: .55, pools: .9, lamps: 1.15, smog: 1.1 },
    night: { light: '#7f94c8', haze: '#22335a', zenith: '#0a1226', sat: .95, fog: .6, pools: 1.7, lamps: 1.35, smog: 1.1 },
    main: `c = b0 * mix(vec3(.80, .88, .98), vec3(.72, .84, 1.12), night); c *= mix(vec3(.45, .47, .58), vec3(1.), smoothstep(.2, .95, softAo)); c *= .92 + .18 * softSun; c = sat(pow(c, vec3(.86)), 1.3);
      float pud = smoothstep(.44, .56, cloud(P.xy / 260.)) * road, wet = road * mix(.42, 1., pud); vec2 rip = vec2(0.);
      for (int i = 0; i < 2; i++) { vec2 g = P.xy / 46. + float(i) * 17.3, id = floor(g); float h = hash(id + float(i) * 3.1), t = fract(time * 1.1 + h * 9.), ti = floor(time * 1.1 + h * 9.); vec2 o = fract(g) - .3 - .4 * vec2(hash(id + ti), hash(id - ti)); float d = length(o); rip += o / max(d, .01) * sin((d - t * .42) * 60.) * smoothstep(.06, .0, abs(d - t * .42)) * (1. - t); }
      if (wet > .01) { vec3 w = normalize(P - eye), n = normalize(vec3(rip * .09 * pud + (vec2(noise(P.xy / 7.), noise(P.yx / 7. + 9.)) - .5) * mix(.09, .012, pud), 1.)), r = reflect(w, n); vec3 got = mix(vec3(.50, .58, .67), vec3(.07, .10, .20), night); float hit = 0.;
        for (int i = 0; i < 20; i++) { float k = (float(i) + 1.) / 20., s = 6. + 520. * k * k; vec4 v = VP * vec4(P + r * s, 1.); vec2 p = v.xy / v.w * .5 + .5; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) break; float gap = v.w - far(p); if (gap > 0. && gap < 40. + s * .35) { float a = i == 0 ? 0. : 6. + 520. * (k - .05) * (k - .05), z = s; for (int j = 0; j < 5; j++) { float mid = (a + z) * .5; v = VP * vec4(P + r * mid, 1.); p = v.xy / v.w * .5 + .5; if (v.w > far(p)) z = mid; else a = mid; } got = at(p); if (fogA > 0.) got *= 1. - .6 * smoothstep(0., .65, texture2D(fogT, (world(p).xy - fogBox.xy) / fogBox.zw).r * fogA); got = mix(got, mix(vec3(.50, .58, .67), vec3(.07, .10, .20), night), smoothstep(.55, 1., k)); hit = 1.; break; } }
        c *= mix(1., .58, wet); float fr = .16 + .84 * pow(1. - max(0., dot(-w, n)), 3.); c += got * wet * mix(.46, .40 + fr, hit) * mix(.8, 1.35, hit * night); c += glow(vUv) * wet * .35; }
      c += pool * vec3(.55, .34, .14); c += pud * abs(rip.x + rip.y) * .07; c = mix(c, c * .5, ln * .5); c = mix(c, b0 * vec3(1.3, 1.1, .85), lamp); c = screen(c, glow(vUv) * mix(vec3(.35), vec3(.9, .75, .6), night)); tint = mix(vec3(.90, .96, 1.03), vec3(.74, .85, 1.12), night);`,
    who: 'vec3 h = sat(raw, 1.2) * mix(vec3(1.), tint, .6) * 1.08;',
    fx: 'vec3 f = screen(raw, glow(vUv) * .5);',
    fow: 'c = mix(c, mix(vec3(.33, .40, .48), vec3(.04, .06, .13), night) * (.6 + .8 * lum(c)), smoothstep(0., .65, dark) * .8);',
    last: `for (int i = 0; i < 3; i++) { float z = 1. + float(i) * .7; vec2 r = vec2(vUv.x * res.x / res.y + vUv.y * .10, vUv.y) * vec2(70., 3.2) * z; r.y += time * (7. - float(i)) + hash(vec2(floor(r.x), float(i))) * 20.; vec2 f = fract(r) - .5; float on = step(.86, hash(floor(r) + float(i) * 9.)); c += on * smoothstep(.09, 0., abs(f.x)) * smoothstep(.5, .1, abs(f.y)) * .10 * mix(vec3(1.), vec3(.6, .75, 1.), night); }`
  },
  snow: {
    name: 'Snow',
    about: 'Snow on roofs and streets, cold blue shadows, flakes in the air',
    sun: [-.64, .3, .70],
    soft: 1,
    glow: .8,
    ink: { color: '#1c2440', width: 2.2 },
    day: { light: '#ffffff', haze: '#e6f0fb', zenith: '#9cc6ea', sat: 1.05, fog: .45, pools: .35, lamps: 1.15 },
    night: { light: '#8c9cd0', haze: '#2c3c6c', zenith: '#101a40', sat: 1., fog: .5, pools: 1.6, lamps: 1.35 },
    main: `float w = cloud(q / 150.), g = noise(q / 5.) * .5 + noise(q / 13.) * .5, l = lum(b), s = smoothstep(.15, .85, softSun);
      float roof = up * (1. - road), drift = smoothstep(.95, .62, softAo), cov = roof * smoothstep(.05, .35, w + g * .3) + road * clamp(.70 + .22 * smoothstep(.3, .6, w) + drift * .5 - .12 * smoothstep(.60, .72, w + (g - .5) * .06), 0., 1.);
      cov += (1. - up) * smoothstep(.70, .85, noise(vec2(q.x / 40., q.y / 9.))) * .35; cov = clamp(cov, 0., 1.) * (1. - sky);
      vec3 lit = mix(vec3(1.08, 1.03, .96), vec3(.50, .59, .80), night), shd = mix(vec3(.60, .72, .96), vec3(.24, .31, .52), night), pool_ = max(vec3(0.), b - .30) * night * vec3(1.5, 1.05, .6);
      vec3 base = sat(pow(b, vec3(mix(.85, .7, night))), 1.25) * mix(shd, lit, s) * mix(1., .82, road), sn = vec3(.92, .95, 1.) * mix(shd, lit, s) * (.94 + .08 * g) + pool_ * .9;
      sn += pow(hash(floor(q / 2.5)), 60.) * s * .5; sn *= mix(vec3(.72, .78, .95), vec3(1.), smoothstep(.2, .9, softAo)); c = mix(base * mix(vec3(.6, .62, .75), vec3(1.), smoothstep(.2, .9, softAo)), sn, cov);
      c = mix(c, mix(vec3(.30, .36, .54), vec3(.08, .10, .24), night), ln * .5); c = mix(c, b * vec3(1.6, 1.3, .9), lamp); c = screen(c, glow(vUv) * mix(vec3(.08), vec3(.9, .7, .45), night)); tint = mix(vec3(.98, 1.01, 1.06), vec3(.78, .87, 1.14), night);`,
    who: 'vec3 h = sat(raw, 1.25) * mix(vec3(1.), tint, .6);',
    fow: 'c = mix(c, mix(vec3(.44, .53, .68), vec3(.05, .08, .19), night) * (.55 + .5 * lum(c)), smoothstep(0., .65, dark) * .85);',
    last: `for (int i = 0; i < 3; i++) { float z = 13. + float(i) * 8.; vec2 r = vec2(vUv.x * res.x / res.y, vUv.y) * z + eye.xy * .0009 * z; r += vec2(sin(time * .6 + float(i) * 2.) * .35 + time * .25, time * (1.5 + float(i) * .3)); vec2 id = floor(r), o = fract(r) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .7; c = mix(c, vec3(1.), step(.55, hash(id + 3.)) * smoothstep(.085, .035, length(o)) * mix(.75, .5, night)); }`
  }
};

const FINAL = L => L.over ? `void main() { vec3 c; ${L.main} gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` : `void main() { ${START} ${L.soft ? SOFT : ''} ${L.main}
  if (sky > .5) c = b0;
  { ${L.who || USUAL.who} c = mix(c, h, m); } { ${L.fx || USUAL.fx} ${L.smoke === 0 ? '' : 'float col = max(raw.r, max(raw.g, raw.b)) - min(raw.r, min(raw.g, raw.b)); f = mix(f * mix(vec3(1.), tint, 1.5) * mix(1.28, 1.05, night), f, smoothstep(.10, .28, col)); /* grey smoke stands in the light of the place */'} c = mix(c, f, fx); }
  { ${L.fow || USUAL.fow} } ${L.last || ''} gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`;

const BRIGHT = `uniform float from; void main() { vec2 e = 1. / res; vec3 c = (at(vUv + e * vec2(-1., -1.)) + at(vUv + e * vec2(1., -1.)) + at(vUv + e * vec2(-1., 1.)) + at(vUv + e)) * .25;
  float h = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(from, from + .35, h), 1.); }`;
const BLUR = `uniform vec2 way; void main() { vec3 c = at(vUv) * .1964; vec2 e = way / res; 
  c += (at(vUv + e * 1.41) + at(vUv - e * 1.41)) * .2969; c += (at(vUv + e * 3.29) + at(vUv - e * 3.29)) * .0945; c += (at(vUv + e * 5.18) + at(vUv - e * 5.18)) * .0104; gl_FragColor = vec4(c, 1.); }`;

let picked = '';
const WARM = '#ffb45e'; // lamp light on the street
const SUN = [-.6, .35, .72];

/* one for each drawing canvas, made by gfx.js */
function make(renderer, ids) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geo = new THREE.PlaneGeometry(2, 2);
  const nothing = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  nothing.needsUpdate = true;
  const v = x => ({ value: x });
  const U = { bare: v(null), surf: v(null), idT: v(ids.texture), depT: v(ids.depthTexture), glowT: v(null), fogT: v(nothing), pr: v(1), time: v(0), night: v(0), wide: v(2.2), hole: v(new THREE.Vector4()), fogBox: v(new THREE.Vector4(0, 0, 1, 1)), fogA: v(0), eye: v(new THREE.Vector3()), sunAt: v(new THREE.Vector3()), nf: v(new THREE.Vector2(1, 2)), sunT: v(null), sunVP: v(new THREE.Matrix4()), sunPx: v(new THREE.Vector2()), VP: v(new THREE.Matrix4()), iVP: v(new THREE.Matrix4()) };
  const pass = (body, more = {}) => {
    // pic and res are its own, the rest is the same for every pass of a picture
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, res: v(new THREE.Vector2(1, 1)), pic: v(null), ...more }, vertexShader: VS, fragmentShader: HEAD + body, depthTest: false, depthWrite: false });
    const scene = new THREE.Scene();
    const q = new THREE.Mesh(geo, m);
    q.frustumCulled = false;
    scene.add(q);
    return { scene, u: m.uniforms };
  };
  const made = {};
  const target = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const surf = pass(SURF);
  const surfRT = target();
  /* everything solid once more, seen from the sun: how far the light gets. So a shadow does not care what the camera sees, or which house is see-through */
  const SUNW = 2048, DEEP = 12000;
  const sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -DEEP, DEEP);
  sunCam.up.set(0, 0, 1);
  let sunRT = null;
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  let bare = null, copy = null, small = null, bright = null, blur = null;

  /* the shaders are asked for when a look is picked. Until they are ready the game is drawn as always */
  function get(key) {
    if (made[key]) return made[key];
    const L = LOOKS[key];
    const p = (made[key] = pass(FINAL(L)));
    p.L = L;
    const asks = L.over ? [] : [p, surf];
    if (L.glow && !blur) {
      small = [target(), target()];
      bright = pass(BRIGHT, { from: v(.6) });
      blur = pass(BLUR, { way: v(new THREE.Vector2()) });
    }
    if (L.glow) asks.push(bright, blur);
    const out = renderer.getRenderTarget();
    renderer.setRenderTarget(null);
    const mine = renderer.compileAsync(p.scene, cam);
    renderer.setRenderTarget(surfRT); // the others are drawn into a picture, not onto the screen: another shader for three.js
    for (const a of asks) a.asked ||= a === p || renderer.compileAsync(a.scene, cam);
    renderer.setRenderTarget(out);
    Promise.all([mine, ...asks.map(a => a.asked)]).then(() => (p.ready = true), e => console.warn('look', key, e));
    return p;
  }
  const run = (p, from, to, w, h) => {
    p.u.pic.value = from;
    p.u.res.value.set(w, h);
    renderer.setRenderTarget(to);
    renderer.render(p.scene, cam);
  };
  const grab = (t, w, h) => {
    if (!t || t.image.width !== w || t.image.height !== h) {
      if (t) t.dispose();
      t = new THREE.FramebufferTexture(w, h);
      t.minFilter = t.magFilter = THREE.LinearFilter;
    }
    renderer.setRenderTarget(null);
    renderer.copyFramebufferToTexture(t);
    return t;
  };
  let on = null;

  return {
    /* before anything of a picture. True: a look is on, and gfx.js has to draw in parts */
    begin() {
      const p = picked ? get(picked) : null;
      on = p && p.ready ? p : null;
      Looks.on = on ? picked : ''; // the one that is really drawn: a new one first waits for its shader
      return !!on && !on.L.over;
    },
    /* a look that only colors the finished picture */
    over: () => !!(on && on.L.over),
    /* the light of the place in this look. md is the game's own */
    mood(md) {
      const own = on && md && on.L[md.time > .4 ? 'night' : 'day'];
      return own ? { ...md, tint: 0, veilA: 0, poolColor: WARM, ...own } : md;
    },
    ink: () => (on && on.L.ink) || null,
    /* the camera of the sun, over the part of the world that c sees, and the picture it draws into */
    shade(c) {
      if (!sunRT) sunRT = new THREE.WebGLRenderTarget(SUNW, SUNW, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(SUNW, SUNW, THREE.UnsignedIntType) });
      const s = sunCam;
      s.position.fromArray(on.L.sun || SUN).normalize();
      U.sunAt.value.copy(s.position);
      s.lookAt(0, 0, 0);
      s.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        A.set(x, y, 1).unproject(c).sub(c.position).normalize();
        for (const z of [0, 400]) {
          const far = A.z < 0 ? Math.min((z - c.position.z) / A.z, c.position.z * 3) : c.position.z * 3;
          B.copy(A).multiplyScalar(Math.max(0, far)).add(c.position).applyMatrix4(s.matrixWorldInverse);
          x0 = Math.min(x0, B.x), x1 = Math.max(x1, B.x), y0 = Math.min(y0, B.y), y1 = Math.max(y1, B.y);
        }
      }
      // as big in steps, and moved by whole pixels: or the edges of shadows crawl when the camera moves
      const w = Math.ceil((Math.max(x1 - x0, y1 - y0) + 40) / 200) * 200, px = w / SUNW, mx = Math.round((x0 + x1) / 2 / px) * px, my = Math.round((y0 + y1) / 2 / px) * px;
      s.left = mx - w / 2, s.right = mx + w / 2, s.bottom = my - w / 2, s.top = my + w / 2;
      s.updateProjectionMatrix();
      U.sunVP.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
      U.sunPx.value.set(1 / SUNW, px);
      U.sunT.value = sunRT.depthTexture;
      return { camera: s, target: sunRT };
    },
    /* everything solid is on the canvas */
    solid() {
      bare = grab(bare, renderer.domElement.width, renderer.domElement.height);
    },
    /* everything is on the canvas. q: { time, hole, camera, night, veil } */
    end(q) {
      const w = renderer.domElement.width, h = renderer.domElement.height, L = on.L, c = q.camera;
      const auto = renderer.autoClear, cut = renderer.getScissorTest();
      renderer.autoClear = false;
      renderer.setScissorTest(false);
      copy = grab(copy, w, h);
      U.bare.value = L.over ? null : bare;
      U.time.value = q.time % 3600;
      U.hole.value.copy(q.hole);
      U.night.value = q.night;
      U.wide.value = L.wide || 2.2;
      U.eye.value.copy(c.position);
      U.nf.value.set(c.near, c.far);
      U.VP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      U.iVP.value.copy(U.VP.value).invert();
      U.fogT.value = q.veil ? q.veil.fog.value : nothing;
      U.fogA.value = q.veil ? q.veil.much.value / .65 : 0;
      if (q.veil) U.fogBox.value.copy(q.veil.box.value);
      const pr = (U.pr.value = renderer.getPixelRatio());
      if (!L.over) {
        if (surfRT.width !== w || surfRT.height !== h) surfRT.setSize(w, h);
        run(surf, copy, surfRT, w, h);
        U.surf.value = surfRT.texture;
      }
      if (L.glow) {
        const a = Math.max(1, Math.round(w / pr / 4)), b = Math.max(1, Math.round(h / pr / 4));
        for (const t of small) if (t.width !== a || t.height !== b) t.setSize(a, b);
        bright.u.from.value = L.glow;
        run(bright, copy, small[0], a, b);
        for (const s of [1, 2.2]) {
          blur.u.way.value.set(s, 0);
          run(blur, small[0].texture, small[1], a, b);
          blur.u.way.value.set(0, s);
          run(blur, small[1].texture, small[0], a, b);
        }
        U.glowT.value = small[0].texture;
      }
      run(on, copy, null, w, h);
      renderer.autoClear = auto;
      renderer.setScissorTest(cut);
    }
  };
}

const Looks = {
  LOOKS,
  make,
  on: '',
  get key() {
    return picked;
  },
  set(k) {
    picked = Object.hasOwn(LOOKS, k) ? k : '';
  }
};
window.Looks = Looks;
export default Looks;
