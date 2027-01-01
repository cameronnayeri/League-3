'use strict';
/* Snorkel's hits in style 2. Water with the logic of the energy shot's hit: flat against whoever is hit, then through them, and from then on paint is only taken away.
   Hers is round and heavy in front and thin behind. It breaks at the body first, so the round fronts are what stays longest.
   snburst: the last shot of her R. snsplit and snsplit2: her Q, one after the other. snmuz and snblast: the pistol and the rifle go off. snball, snrip, snbind: her E, a ball of water that breaks on them and stays round them as a net. snring: the street under the last shot of her R. sncrash: the big attack on somebody netted, a wave that breaks open to both sides, wide where the other one is long. Drawn for a push to the right, one body of a few tongues that are melted together, and turned at the end */
const SnorkelWater = (() => {
const DEEP = '#0a63e8', LIT = '#3cc2ff', CORE = '#eefaff';
const box = P => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), r = Math.max(...P.map(p => Math.max(0, p[2]))) + 1; return [Math.min(...X) - r, Math.max(...X) + r, Math.min(...Y) - r, Math.max(...Y) + r]; };
const limb = P => { const f = stroke(P), [a, b, c, e] = box(P); return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 40 ? m : f(x, y); }; };
/* an outline by hand: [x, y] is a sharp corner, [x, y, 1] lies in a curve */
const outline = (P, m = 7) => { const n = P.length, L = [], tan = i => { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return p[2] ? [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2] : null; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), fit = t => { const l = Math.hypot(...t) || 1, k = Math.min(1, len * 1.2 / l); return [t[0] * k, t[1] * k]; }; let s = tan(i), e = tan((i + 1) % n); L.push([a[0], a[1]]); if (!s && !e) continue; s &&= fit(s); e &&= fit(e); s ||= [1.5 * d[0] - e[0] / 2, 1.5 * d[1] - e[1] / 2]; e ||= [1.5 * d[0] - s[0] / 2, 1.5 * d[1] - s[1] / 2];
    for (let j = 1; j < m; j++) { const t = j / m, u = t * t, w = u * t, h = [2 * w - 3 * u + 1, w - 2 * u + t, 3 * u - 2 * w, w - u]; L.push([0, 1].map(q => h[0] * a[q] + h[1] * s[q] + h[2] * b[q] + h[3] * e[q])); } } return L; };
const sheet = (P, kx = 1, ky = 1) => { const L = outline(P.map(([x, y, c]) => [x * kx, y * ky, c])), f = poly(L), [a, b, c, e] = box(L.map(p => [...p, 0])); return (x, y) => { const m = Math.max(a - x, x - b, c - y, y - e); return m > 40 ? m : f(x, y); }; };
const spike = ([x, y, a, l, w], k) => limb(along(8, t => [x + Math.cos(a) * l * k * t, y + Math.sin(a) * l * k * t, w * (1 - t) - .3]));
/* one hit. P its outline when it is full, X loose lumps ahead of it, B bites [x, y, size, first drawing, stretched, turned], out: how long and how wide it is in the first drawings, last: how many drawings, far: how far it reaches, w: how thick its front is, size: all of it. J: drops that shoot out of it as long streaks, [x, y, way, how far, thickness, first drawing], fast at first and shorter with every drawing. white: how far the white goes */
const hit = ({ P, X = [], B, S, J = [], out, last, pat, k: melt, thin, reach, w, size = 1, white = 1 }) => (d, { f = 0, far = 1 } = {}) => {
  if (d >= last) return []; const c = Math.cos(f), s = Math.sin(f), L = [];
  const o = out[Math.min(d, out.length - 1)], full = out.length - 1, late = Math.max(0, d - full), body = [];
  /* flat against them */
  if (d < pat.length) body.push(limb(pat[d]));
  if (o) body.push(sheet(P, ...o)); if (d >= full) for (const l of X) body.push(sheet(l));
  const fly = J.map(([x, y, a, far, r, at]) => { const t = (d - at + 1) / 6; if (t <= 0 || t > 1) return null; const go = far * (1 - (1 - t) ** 2.4), long = far * (.62 * (1 - t) ** 1.3 + .07), ca = Math.cos(a), sa = Math.sin(a), q = r * Math.min(1, 1.5 * (1 - t) ** .6 + .12); return limb(along(7, u => [x + ca * (go - long * (1 - u)), y + sa * (go - long * (1 - u)), q * (.12 + .88 * u ** 1.2)])); }).filter(Boolean), sprayed = (x, y) => { let m = FAR; for (const b of fly) m = Math.min(m, b(x, y)); return m; };
  if (S && d < 5) for (const p of S) body.push(spike(p, [.5, 1, 1, .8, .45][d]));
  const H = B.map(([x, y, r, at, long = 1, rot = 0], i) => { const g = ramp(at - 1, at + 4.5, d); return g > 0 ? round(x, y, r * (.3 + .7 * g ** .8) + 2.6 * Math.max(0, d - at - 4), { s: long, rot, seed: 3 + i * 1.7, nicks: 2, deep: .09, uneven: .05 }) : 0; }).filter(Boolean);
  /* it wears off from behind: at the body at once, the fronts last */
  const wear = x => late ? thin * late * mix(1, .16, clamp(x / reach)) + w * .34 * ramp(last - full - 6, last - full - 1, late) ** 1.6 : 0;
  const whole = (x, y) => { let m = FAR; for (const b of body) m = smin(m, b(x, y), melt); return m; };
  const eaten = (x, y, v) => { if (v > 9) return v; let h = FAR; for (const b of H) h = smin(h, b(x, y), 9); return Math.max(v, -h); };
  const turn = g => (X, Y) => { const u = (X * c + Y * s) / far / size, v = (-X * s + Y * c) / size; return g(u, v) * Math.min(1, far + .08) * size; };
  L.push({ col: DEEP, f: turn((x, y) => eaten(x, y, whole(x, y) + wear(x))) });
  if (fly.length) L.push({ col: LIT, f: turn(sprayed) });
  /* paler toward the back: the same body again, pulled back and in, so the deep color is thick in front and on the low side */
  const pale = (back, up, by) => turn((x, y) => { const v = whole(x + back, y - up) + by + wear(x) * 1.15; return v > 9 ? v : Math.max(eaten(x, y, v), whole(x, y) + by * .55 + wear(x)); });
  L.push({ col: LIT, f: pale(w * .75, 3, w * .14) });
  /* the white is only where the push comes from, and it ends in a few points, never two of one length */
  if (d <= full + 4) { const by = w * (.34 + .07 * late), g = pale(w * 1.5, 2, by), head = reach * (o ? o[0] : 0) * (.86 - .1 * late) * white - (1 - white) * 90, row = Math.max(36, w * .95), len = [.2, .62, .05, .8, .36, .7, .12]; L.push({ col: CORE, f: (X, Y) => { const v = g(X, Y); if (v > 6) return v; const x = (X * c + Y * s) / far / size, y = (-X * s + Y * c) / size / row + 40, i = Math.floor(y), u = Math.abs(y - i - .5) * 2; return Math.max(v, (x - head * mix(1 - len[i % 7], .18, u ** 1.3)) * .4); } }); }
  return L;
};
const shapes = { sheet, limb };
const crescent = (h, x, w, bow) => along(14, t => { const u = t * 2 - 1; return [x - bow * u * u, h * u + 6, w * Math.sqrt(Math.max(0, 1 - u * u)) + .4]; });
return { shapes,
  /* the gun goes off: a fat lump jumps out of it, two thin jets go back past the gun, it tears open from the middle, and only drops are left. muz: pistol, blast: rifle, with jets to both sides like a muzzle brake */
  muz: hit({ last: 7, k: 6, thin: 2.6, reach: 150, w: 20, out: [[.5, .62], [1, 1]], pat: [],
    P: [[-6, 9], [-50, 46], [6, 30, 1], [32, 40, 1], [44, 86], [66, 46, 1], [104, 48, 1], [136, 30, 1], [148, 4, 1], [134, -18, 1], [102, -22, 1], [120, -42, 1], [110, -58, 1], [82, -50, 1], [60, -28, 1], [36, -30, 1], [0, -72], [8, -24, 1], [-34, -30], [-6, -8]],
    X: [[[92, 70], [108, 74, 1], [116, 86, 1], [102, 86, 1]], [[-54, -8], [-70, -4, 1], [-74, 4, 1], [-62, 4, 1]]],
    J: [[90, 10, .34, 120, 6, 2], [96, -10, -.5, 86, 5, 2], [100, 4, -.06, 150, 8, 2], [20, 30, 2.1, 60, 4.5, 2]],
    B: [[14, 2, 26, 2, 1.4, 0], [62, 8, 20, 3, 1.8, .2], [58, -36, 9, 3, 1.4, .5], [104, 14, 14, 4, 1.6, .2], [74, 40, 10, 4, 1.4, .6], [122, -4, 12, 5, 1.4, -.4]] }),
  blast: hit({ last: 9, k: 8, thin: 2.6, reach: 230, w: 30, out: [[.42, .6], [.9, .94], [1, 1]], pat: [],
    P: [[-6, 14], [-84, 76], [-8, 50, 1], [14, 78, 1], [-34, 160], [44, 104, 1], [62, 66, 1], [96, 60, 1], [116, 96, 1], [146, 104, 1], [160, 84, 1], [146, 56, 1], [190, 44, 1], [226, 14, 1], [222, -20, 1], [190, -40, 1], [148, -38, 1], [132, -66, 1], [98, -60, 1], [66, -54, 1], [44, -88, 1], [-22, -128], [10, -72, 1], [-6, -44, 1], [-70, -54], [-6, -14]],
    X: [[[168, 120], [188, 128, 1], [196, 142, 1], [180, 140, 1]], [[62, -108], [78, -112, 1], [82, -124, 1], [68, -122, 1]]],
    J: [[150, 20, .3, 190, 8, 3], [160, -14, -.36, 150, 6.5, 3], [170, 4, .04, 250, 11, 3], [40, 80, 1.9, 100, 7, 3], [30, -70, -2, 70, 5, 3], [120, 80, .8, 90, 5, 4]],
    B: [[22, 2, 40, 3, 1.5, 0], [100, 10, 34, 4, 1.8, .1], [20, 78, 16, 4, 1.7, 1.9], [34, -70, 13, 4, 1.6, -1.9], [160, 20, 24, 5, 1.6, .2], [122, 76, 16, 5, 1.4, .7], [110, -44, 14, 6, 1.5, .2], [198, -8, 18, 7, 1.4, 0]] }),
  /* the ball of her E breaks: its skin rips open from the middle into one lopsided sheet, more of it on one side */
  rip: hit({ last: 11, white: .12, k: 7, thin: 1.5, reach: 170, w: 26, out: [[.84, .84], [1, 1]], pat: [],
    P: [[-142, 22], [-88, 44, 1], [-70, 86, 1], [-24, 110, 1], [18, 104, 1], [36, 158], [70, 112, 1], [118, 122, 1], [146, 98, 1], [136, 66, 1], [170, 34, 1], [178, -8, 1], [152, -32, 1], [176, -86], [118, -66, 1], [90, -98, 1], [48, -108, 1], [22, -92, 1], [-20, -140], [-34, -90, 1], [-66, -78, 1], [-128, -84], [-90, -44, 1], [-84, -6, 1]],
    X: [[[160, 124], [180, 134, 1], [184, 148, 1], [170, 146, 1]], [[-110, 66], [-126, 72, 1], [-132, 84, 1], [-116, 82, 1]], [[70, -128], [88, -134, 1], [92, -148, 1], [76, -146, 1]]],
    J: [[110, 60, .5, 130, 7, 2], [120, -40, -.5, 110, 6, 2], [40, 100, 1.3, 90, 6, 2], [140, 10, .02, 130, 8, 3], [10, -90, -1.7, 80, 5, 3]],
    B: [[4, 4, 62, 1, 1.2, .3], [92, 30, 32, 1, 1.5, .5], [-58, 48, 17, 2, 1.5, 1], [66, -58, 26, 2, 1.6, -.4], [-60, -36, 20, 2, 1.4, .6], [30, 84, 15, 3, 1.5, .1], [132, -14, 18, 4, 1.4, 0], [118, 92, 13, 4, 1.5, .3], [10, -92, 14, 4, 1.5, 0], [142, 46, 13, 6, 1.4, .6], [-84, 6, 13, 5, 1.6, 1.5], [-24, 96, 12, 5, 1.5, .1]] }),
  burst: hit({ last: 20, size: .62, k: 8, thin: 1.1, reach: 474, w: 44, out: [0, [.3, .62], [.76, .9], [1, 1]],
    pat: [crescent(78, -8, 15, 26), crescent(108, -4, 22, 40)],
    P: [[-34, 88], [8, 56, 1], [78, 68, 1], [140, 100, 1], [196, 166, 1], [246, 192, 1], [292, 178, 1], [300, 146, 1], [276, 134, 1], [252, 146], [222, 112, 1], [262, 106, 1], [326, 128, 1], [368, 122, 1], [384, 98], [440, 88, 1], [486, 44, 1], [486, -8, 1], [446, -42, 1], [408, -34], [424, -62, 1], [408, -88, 1], [368, -86, 1], [320, -58, 1], [226, -46], [282, -84, 1], [304, -112, 1], [284, -132, 1], [238, -116, 1], [160, -70, 1], [92, -66, 1], [44, -96], [52, -62, 1], [4, -46, 1], [-38, -84], [-10, -20, 1], [-12, 30, 1]],
    X: [[[404, 142], [438, 144, 1], [458, 156, 1], [448, 172, 1], [426, 164, 1]], [[462, -82], [494, -78, 1], [508, -92, 1], [488, -104, 1]], [[330, 204], [348, 212, 1], [352, 224, 1], [338, 222, 1]]],
    S: [[-20, 70, 2.5, 74, 9], [-26, -52, -2.75, 52, 7], [-14, 96, 2.1, 40, 6]],
    J: [[380, 90, .3, 240, 11, 4], [430, -20, -.12, 300, 14, 4], [330, -90, -.5, 170, 8, 5], [260, 170, .8, 150, 8, 5], [420, 40, .1, 210, 8, 6]],
    B: [[0, 4, 48, 4, 1.2, 0], [230, 112, 30, 4, 1.9, .5], [236, -48, 30, 4, 2.4, .1], [74, 18, 38, 5, 1.8, .1], [382, 104, 18, 6, 1.6, -.6], [70, -58, 24, 6, 1.5, .2], [178, -30, 36, 6, 1.7, .1], [262, 148, 22, 7, 1.5, .3], [150, 92, 24, 8, 1.4, .8], [404, -40, 20, 8, 1.6, -.2], [214, 58, 36, 8, 1.9, .4], [250, -96, 18, 9, 1.4, -.5], [330, 104, 20, 10, 1.5, .1], [292, -6, 34, 10, 1.8, .1], [360, 76, 20, 14, 1.7, -.1], [404, 74, 18, 13, 1.6, -.3], [446, -20, 13, 14, 1.2, .6], [346, -72, 16, 11, 1.5, -.3]] }),
  crash: hit({ last: 17, size: .62, k: 8, thin: 1.2, reach: 318, w: 40, out: [0, [.42, .5], [.84, .86], [1, 1]],
    pat: [crescent(70, -14, 17, 24), crescent(112, -8, 22, 44)],
    P: [[-20, 0, 1], [-4, 46, 1], [-72, 146], [2, 126, 1], [38, 158, 1], [-18, 226], [58, 212, 1], [118, 226, 1], [168, 206, 1], [178, 174, 1], [150, 148], [200, 160, 1], [258, 150, 1], [284, 116, 1], [264, 84, 1], [226, 76], [290, 62, 1], [318, 20, 1], [308, -30, 1], [266, -50, 1], [214, -34], [248, -72, 1], [240, -112, 1], [200, -122, 1], [140, -84], [170, -134, 1], [150, -170, 1], [104, -172, 1], [50, -144, 1], [-34, -176], [10, -116, 1], [-62, -96], [-10, -40, 1]],
    X: [[[212, 196], [240, 200, 1], [254, 214, 1], [240, 226, 1]], [[318, 98], [346, 98, 1], [354, 86, 1], [338, 80, 1]], [[176, -190], [200, -196, 1], [208, -212, 1], [190, -210, 1]]],
    S: [[-24, 60, 2.7, 60, 8], [-30, -50, -2.8, 44, 7]],
    J: [[250, 130, .5, 170, 10, 4], [270, -10, -.05, 210, 13, 4], [200, -100, -.7, 150, 9, 4], [130, 200, 1.1, 120, 8, 5], [120, -150, -1.2, 110, 7, 5]],
    B: [[8, 0, 52, 4, 1, 0], [146, 142, 26, 4, 1.8, .7], [212, -32, 30, 5, 2.1, 0], [132, -86, 26, 5, 1.6, -.7], [24, 88, 38, 5, 1.5, .5], [26, -80, 34, 5, 1.5, -.5], [74, 8, 44, 6, 1.7, .1], [226, 80, 20, 6, 1.8, .2], [22, 180, 22, 7, 1.5, .7], [86, 214, 20, 8, 1.6, .1], [20, -146, 18, 7, 1.5, -.4], [200, 60, 28, 9, 1.4, .4], [118, -140, 16, 9, 1.5, -.3], [176, 118, 24, 9, 1.6, .5], [250, 10, 26, 10, 1.4, .1], [206, -96, 14, 10, 1.4, .2], [142, 184, 13, 11, 1.4, 0]] }),
  split: hit({ last: 13, size: .8, k: 6, thin: 1.6, reach: 220, w: 24, out: [[.3, .7], [.8, .94], [1, 1]],
    pat: [crescent(42, -2, 9, 14), crescent(50, 2, 9, 18)],
    P: [[-40, 52], [4, 48, 1], [54, 74, 1], [70, 110], [98, 106, 1], [142, 126, 1], [190, 118, 1], [216, 88, 1], [208, 58, 1], [186, 48], [206, 28, 1], [196, 0, 1], [160, -8, 1], [120, 4, 1], [64, 6], [100, -22, 1], [116, -46, 1], [98, -64, 1], [62, -56, 1], [34, -84], [16, -46, 1], [-36, -56], [-14, -16, 1], [-14, 18, 1]],
    X: [[[222, 118], [240, 124, 1], [248, 134, 1], [236, 138, 1]], [[136, -62], [156, -68, 1], [160, -80, 1], [146, -78, 1]], [[232, 22], [244, 26, 1], [248, 20, 1], [240, 14, 1]]],
    S: [[-8, 36, 2.6, 30, 4], [-10, -28, -2.8, 20, 3.5]],
    J: [[170, 70, .36, 140, 7, 3], [150, 10, -.06, 190, 9, 3], [90, -40, -.6, 100, 5.5, 3], [120, 100, .85, 80, 5, 4]],
    B: [[-4, 2, 28, 3, 1.1, 0], [66, 10, 22, 3, 2, 0], [184, 50, 16, 4, 1.8, .2], [50, -64, 14, 4, 1.4, .3], [70, 62, 17, 5, 1.6, .7], [130, 24, 18, 5, 1.7, .2], [96, 104, 13, 6, 1.6, .4], [92, -34, 12, 7, 1.4, -.6], [142, 128, 15, 6, 1.5, 0], [176, 8, 12, 8, 1.4, 0], [150, 62, 20, 8, 1.6, .3], [206, 100, 9, 9, 1.3, -.8], [158, 114, 14, 9, 1.6, .1]] }),
  /* the other Q hit: the same water, but the heavy wave goes low and the little one jumps up. They take turns */
  split2: hit({ last: 13, size: .8, k: 6, thin: 1.6, reach: 224, w: 24, out: [[.3, .7], [.8, .94], [1, 1]],
    pat: [crescent(44, -2, 9, 15), crescent(48, 2, 9, 17)],
    P: [[-34, 60], [6, 44, 1], [36, 62, 1], [66, 96, 1], [96, 106, 1], [116, 88, 1], [108, 62, 1], [66, 26], [118, 40, 1], [168, 34, 1], [196, 12, 1], [190, -8], [218, -26, 1], [224, -62, 1], [198, -92, 1], [160, -92, 1], [136, -78], [120, -98, 1], [88, -92, 1], [58, -64, 1], [38, -90], [22, -50, 1], [-42, -50], [-14, -16, 1], [-14, 16, 1]],
    X: [[[132, 112], [150, 122, 1], [152, 136, 1], [140, 132, 1]], [[236, -84], [254, -92, 1], [258, -104, 1], [244, -102, 1]], [[222, 26], [236, 34, 1], [246, 28, 1], [236, 20, 1]]],
    S: [[-8, 34, 2.7, 24, 4], [-12, -30, -2.9, 28, 3.5]],
    J: [[180, -50, -.34, 140, 7, 3], [160, 0, .06, 190, 9, 3], [90, 80, .8, 95, 5.5, 3], [120, -80, -.9, 80, 5, 4]],
    B: [[-4, 0, 28, 3, 1.1, 0], [70, 30, 20, 3, 1.8, .3], [188, -8, 15, 4, 1.8, -.2], [38, -76, 15, 4, 1.5, -.7], [44, -12, 26, 5, 1.8, -.2], [44, 66, 11, 5, 1.6, .8], [136, -76, 16, 5, 1.6, .5], [146, 38, 14, 6, 1.7, 0], [104, 72, 12, 7, 1.4, .6], [118, -30, 24, 8, 1.7, -.3], [204, -30, 11, 8, 1.4, .6], [104, -96, 13, 8, 1.6, 0], [180, -92, 13, 10, 1.5, 0]] })
};
})();
/* ---------- the ball of her E and what is left of it round them ---------- */
const SnorkelNet = (() => {
const DEEP = '#0a63e8', LIT = '#3cc2ff', CORE = '#eefaff', BACK = '#0b46ad';
/* The ball: 0 to 3 it swells out of the gun, 4 to 15 it flies and turns once round the way it flies, 16 to 20 it is out of reach and comes apart while it still flies. The heavy streams in its skin turn with it.
   Round in front, torn into points behind, and see-through in the middle */
const R = 88, SKIN = [[0, 1, 17], [1.9, .8, 11], [3.4, .95, 15], [4.9, .7, 8]], TAIL = [[2.5, 88, 17], [2.86, 62, 11], [3.2, 112, 20], [3.62, 50, 10], [3.9, 78, 14]];
const ball = d => { const a = d * TAU / 12, end = Math.max(0, d - 15), r = R * [.34, .66, .9, 1.04][d] || R, back = Math.min(1, (d + 1) / 5), L = [];
  const rim = v => 1 + .035 * Math.sin(2 * v + a) + .025 * Math.sin(3 * v - 2 * a) - (Math.cos(v) < 0 ? .05 * Math.cos(v) ** 2 : 0), disc = (x, y) => Math.hypot(x, y) - r * rim(Math.atan2(y, x));
  const tails = TAIL.map(([v, l, w], i) => { const k = back * (.72 + .28 * Math.sin(a * 2 + i * 2.1)) * (1 - end / 9), x = Math.cos(v) * r * .86, y = Math.sin(v) * r * .86; return stroke(along(8, t => [x - l * k * t, y * (1 + .1 * t) + 5 * Math.sin(a * 2 + i + t * 3) * t, w * (r / R) * (1 - t) ** .85 - .2])); });
  const whole = (x, y) => { let m = disc(x, y); for (const t of tails) m = smin(m, t(x, y), 12); return m; };
  const H = end ? [[0, 6, 54, 0, 1.2], [44, 44, 30, 1, 1.4], [-48, -30, 34, 0, 1.4], [30, -56, 24, 1, 1.3], [-40, 52, 26, 1, 1.5], [74, -10, 26, 3, 1.2], [-84, 10, 30, 1, 1.6], [66, 46, 20, 4, 1.2], [4, 82, 22, 3, 1.5], [0, -84, 20, 3, 1.4]].map(([x, y, s, at, long], i) => end > at ? round(x, y, s * (.25 + .28 * (end - at)), { s: long, rot: i * .7, seed: 5 + i, nicks: 2 }) : null).filter(Boolean) : [];
  const cut = f => (x, y) => { let v = f(x, y); if (v > 6) return v; for (const h of H) v = Math.max(v, -h(x, y)); return v; };
  L.push({ col: DEEP, see: .62, f: cut(whole) });
  /* the edge: thick in front and below, thin above */
  L.push({ col: DEEP, f: cut((x, y) => { const v = whole(x, y); return v > 3 ? v : Math.max(v, -(whole(x + 5, y - 5) + 12)); }) });
  /* the streams in its skin */
  const streams = SKIN.map(([v, m, w]) => { const f = t => { const p = mix(.16, 2.72, t), q = v + a + p * .55; return [Math.cos(p) * r * .9, Math.sin(p) * Math.sin(q) * r * .9, Math.cos(q)]; }; return { f, w: w * r / R * m }; });
  const band = (k, off, x0 = 0, x1 = 1) => { const S = streams.map(({ f, w }) => stroke(along(18, t => { const u = mix(x0, x1, t), [x, y, z] = f(u); return [x, y + off, z > -.12 ? w * k * (.35 + .65 * Math.min(1, z + .3)) * Math.sin(Math.PI * Math.min(1, t * .96 + .04)) ** .6 : -1]; }))); return (x, y) => { let m = FAR; for (const s of S) m = smin(m, s(x, y), 6); return Math.max(m, disc(x, y) + 3); }; };
  L.push({ col: LIT, f: cut(band(1, 0)) }); L.push({ col: CORE, f: cut(band(.4, 3, .34, .92)) });
  /* the light on top of it stays where it is */
  L.push({ col: CORE, f: cut(stroke(along(10, t => { const v = mix(1.15, 2.2, t); return [Math.cos(v) * r * .8, Math.sin(v) * r * .8, r * .062 * Math.sin(Math.PI * t) ** .6]; }))) });
  return L; };
/* round them: the skin of the ball, now only cords between holes of very unlike size, as large as a body. In front of them (small) and behind (big).
   0 to 4 it pulls tight, 5 to 16 it holds, 17 to 24 the cords wear through, thin places first, until only beads are left */
const g = dice(12), SITE = [[.2, .5, .84], [-.72, .1, .68], [.62, -.35, .7], [-.15, -.72, .67], [-.4, .86, .3], [.95, .3, .1], [-.98, -.3, 0], [.25, .95, -.2], [.5, -.86, 0], [-.6, -.75, -.3], [-.55, .4, -.73], [.55, .25, -.8], [.05, -.35, -.93], [.05, .02, 1]].map(([x, y, z], i) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, [.2, .02, .1, -.04, .06, .12, 0, .04, .08, 0, .14, .02, .1, -.16][i]]; });
const bind = (d, { big } = {}) => { const tight = [1.5, 1.24, 1.02, .93, 1.03][d] ?? 1, a = (d - 5) * TAU / 12, end = Math.max(0, d - 16), A = 62 * tight, B = 86 * (.3 + .7 * tight), fat = [.56, .36, .24, .18, .145][d] ?? .135, s = big ? -1 : 1;
  const cords = (thin, ox, oy) => (X, Y) => { const u = (X + ox) / A, v = (Y + oy) / B, q = Math.hypot(u, v); if (q > 1.12) return (q - 1.1) * A + 2; const e = Math.min(q, .985), m = q > .985 ? .985 / q : 1, x = u * m, y = v * m, z = s * Math.sqrt(1 - e * e); /* pulled askew, like a net that caught something */ const w0 = y * 1.15 + .3, cw = Math.cos(w0), sw = Math.sin(w0), xa = x * cw + z * sw, z1 = z * cw - x * sw, x1 = xa * .9 - y * .44, y1 = xa * .44 + y * .9; let d1 = 9, d2 = 9, d3 = 9, i1 = 0, i2 = 0, n = 0; for (const [p, w, r, big] of SITE) { const c = Math.acos(clamp(x1 * p + y1 * w + z1 * r, -1, 1)) - big; n++; if (c < d1) { d3 = d2; d2 = d1; d1 = c; i2 = i1; i1 = n; } else if (c < d2) { d3 = d2; d2 = c; i2 = n; } else if (c < d3) d3 = c; }
    /* lumps run along the cords while it holds */
    const lump = 1 + .3 * Math.sin(x * 5 + y * 3.4 + a) + .16 * Math.sin(y * 7 - x * 3 - a * 2), wear = end ? end * .034 * (1.1 - .75 * Math.sin(x * 9 + y * 6 + 1) * Math.sin(y * 8 - x * 4)) : 0, pair = [.62, 1.5, .85, 1.15, .7, 1.3][(i1 * 5 + i2 * 5 + i1 * i2) % 6], h = (fat * lump * (tight > 1.1 ? 1 : pair) + .2 * Math.max(0, 1 - (d3 - d1) / .5)) * thin - wear; return Math.max(((d2 - d1) / 2 - h * .5) * A * .8, (q - 1.04 - .03 * Math.sin(Math.atan2(v, u) * 5 + a)) * A); };
  if (big) return [{ col: BACK, f: cords(1, 0, 0) }];
  const L = [{ col: DEEP, f: cords(1.12, 0, 0) }, { col: LIT, f: cords(.66, 1.6, -2.4) }]; if (d < 21) L.push({ col: CORE, f: (x, y) => Math.max(cords(.24, 2.4, -3.6)(x, y), (-(x * -.5 + y * .87) + 26 + 14 * Math.sin(x * .06 + a)) * .6) });
  /* loose ends, torn off where the ball broke. They hang back and sway */
  if (d > 1) for (const [v, l, w, way] of [[3.5, 46, 8, 3.9], [-.75, 34, 6, -.35], [2.3, 30, 6.5, 2.75], [-1.75, 26, 5, -1.9]]) { const m = l * (1 - end / 9), x = Math.cos(v) * A * .96, y = Math.sin(v) * B * .96, q = way + .22 * Math.sin(a + v * 3); if (end < 6) L.unshift({ col: v > 2 ? LIT : DEEP, f: stroke(along(6, t => [x + Math.cos(q + t * .5) * m * t, y + Math.sin(q + t * .5) * m * t, w * (1 - t) ** .8 * (1 - end / 7) - .2])) }); }
  /* water squeezed out as it pulls tight */
  if (d > 2 && d < 9) for (const [v, l, w] of [[.5, 58, 6], [2.5, 44, 5], [-.4, 40, 4.5], [3.6, 52, 5.5], [1.4, 34, 4]]) { const t = (d - 2) / 7, o = 62 + l * (1 - (1 - t) ** 2.4), m = l * .5 * (1 - t) + 4, c = Math.cos(v), q = Math.sin(v) * 1.25; L.push({ col: LIT, f: stroke(along(5, u => [c * (o - m * (1 - u)), q * (o - m * (1 - u)) - 30 * t * t, w * (1 - t) ** .6 * (.2 + .8 * u)])) }); }
  return L; };
/* flat on the street where the last shot of her R lands: one drawing a point, then a ring that races out, torn into points inward, and comes apart */
const ring = d => { const r = [34, 92, 138, 168, 186, 196, 202][d], w = [30, 36, 38, 36, 32, 26, 18][d], z = Math.max(0, d - 3), T = [[.3, 1.5, .22], [1.25, .6, .13], [1.7, 1, .18], [3.1, 1.7, .24], [3.62, .7, .12], [4.9, 1.2, .18]], off = (v, p) => Math.abs(((v - p) % TAU + TAU * 1.5) % TAU - Math.PI);
  const f = k => (x, y) => { const l = Math.hypot(x, y), v = Math.atan2(y, x), out = r * (1 + .03 * Math.sin(3 * v + 1) + .02 * Math.sin(7 * v)), n = .5 + .5 * Math.sin(v * 2 + .6) * Math.sin(v * 5 + 2), h = w * k * (.55 + .75 * (.5 + .5 * Math.sin(v * 2 + 1.2))) - z * 7.5 * n; if (h <= 0) return 6; let deep = d === 1 ? h + 34 : h; if (d > 1) for (const [p, m, q] of T) deep = Math.max(deep, h + w * 1.9 * m * k * Math.max(0, 1 - off(v, p) / q) ** 1.6 * Math.max(0, 1 - z * .22)); return d ? Math.max(l - out + w * (1 - k) * .3, out - deep - l) : l - out * k; };
  return [{ col: DEEP, f: f(1) }, { col: LIT, f: f(.64) }, ...(d < 5 ? [{ col: CORE, f: f(.26) }] : [])]; };
return { ball, bind, ring }; })();
/* ---------- her shots in flight: water that was fired, not poured. 0, 0 is the middle of the slug, it flies to the right. First drawings: it leaves the gun and gets its length, then a loop, then it comes apart.
   All have a hard slug in front, water peeled off it in torn fins that sweep back, and a wake that is already broken. Pale blue bodies, the deep blue lies as sharp wedges in the front, the white at the back ---------- */
const SnorkelShots = (() => {
const DEEP = '#0a63e8', LIT = '#3cc2ff', CORE = '#eefaff', { sheet, limb } = SnorkelWater.shapes;
/* a wedge from its thick end to a point */
const wedge = (x, y, l, w, up = 0, bow = 0) => limb(along(8, t => [x - l * t, y + up * t + bow * Math.sin(Math.PI * t), w * (1 - t) ** .8 * Math.min(1, .45 + t * 4) - .25]));
const any = L => (x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };
/* len: how long it is, speed: how far it goes in one drawing, start: how many drawings it takes, loop: how many go round, end: how many it comes apart in
   P(b): its outline, b(i) wobbles from drawing to drawing around 1. wake: loose pieces behind it [x, y, long, thick, slant]. deep and white: wedges [x, y, long, thick, slant, bow]. nose: the front that is all deep, H: air in it [x, y, size, stretched, turned] */
const shot = ({ len, speed, start, loop, end, P, wake = [], deep = [], white = [], H = [], nose = 1e3, size = 1 }) => d => { const e = Math.max(0, d - start - loop + 1), a = (d - start) * TAU / loop, b = (i, m = .16) => 1 + m * Math.sin(a * (1 + i % 2) + i * 2.4), grow = Math.min(1, speed * (d + .6) / len), kx = x => x < 0 ? x * grow : x, k = Math.min(1, .72 + .14 * d);
  const body = sheet(P(b).map(([x, y, c]) => [kx(x), y * k, c])), slivers = (L, o) => any(L.map(([x, y, l, w, up = 0, bow = 0], i) => wedge(kx(x * (1 + .06 * Math.sin(a + i * 2 + o))), y * k, l * grow * b(i + o, .24), w, up, bow)));
  /* every loose piece is thrown back a little more with each drawing and starts over */
  const loose = wake.length && d > 0 ? any(wake.map(([x, y, l, w, up = 0], i) => { const f = (((d - start) / loop + i * .37) % 1 + 1) % 1, q = Math.sin(Math.PI * (.12 + .88 * f)) ** .5; return wedge(kx(x - 70 * f), y * (1 + .25 * f), l * grow * (.6 + .6 * (1 - f)), w * q, up); })) : () => FAR;
  const air = H.map(([x, y, r, s = 1.6, rot = 0], i) => round(kx(x) - 5 * Math.sin(a + i), y, r * b(i, .14), { s, rot, seed: 3 + i + (d % 2), nicks: 2, deep: .16 }));
  /* the end: bites from behind and from the sides, the slug is the last */
  if (e) for (let i = 0; i < 9; i++) { const g = dice(17 + i), x = -len * (1 - i / 8.5) + 30, t = e - i * .22 * end / 5; if (t > 0) air.push(round(x, (i % 2 ? 1 : -1) * 16 * g(.3, 1.5), (16 + 30 * g()) * (.4 + .34 * t), { s: 1.7, rot: g(-.4, .4), seed: i + 5, nicks: 2 })); }
  const cut = f => (x, y) => { let v = f(x, y); if (v > 6) return v; for (const h of air) v = Math.max(v, -h(x, y)); return v; }, inside = (f, by) => cut((x, y) => { const v = f(x, y); return v > 6 ? v : Math.max(v, body(x, y) + by); });
  const L = [{ col: LIT, f: cut((x, y) => Math.min(body(x, y), loose(x, y))) }], D = slivers(deep, 0), W = slivers(white, 5);
  if (white.length) L.push({ col: CORE, f: inside(W, 1.5) }); L.push({ col: DEEP, f: inside((x, y) => Math.min(D(x, y), nose - x + 6 * Math.sin(y * .22 + a)), 0) });
  return size === 1 ? L : L.map(l => ({ ...l, f: (x, y) => l.f(x / size, y / size) * size })); };
return {
  /* the big netted attack: a needle. Hardly thicker than a line, and so fast that its picture is mostly length */
  needle: shot({ len: 620, speed: 260, start: 1, loop: 4, end: 2, nose: 30,
    P: b => [[46, 2, 1], [38, 11, 1], [10, 15, 1], [-60, 15, 1], [-168 * b(1, .2), 34], [-130, 13, 1], [-250, 11, 1], [-390 * b(2, .16), 22], [-350, 7, 1], [-600, 1], [-360, -5, 1], [-250, -8, 1], [-310 * b(3, .16), -24], [-170, -12, 1], [-40, -14, 1], [16, -13, 1], [40, -8, 1]],
    deep: [[20, 5, 210, 7, 2], [10, -7, 130, 4.5, 0]], white: [[-60, 1, 460, 6], [-20, 8, 90, 2.6, 2]],
    wake: [[-430, 14, 90, 5], [-330, -26, 80, 5, -4], [-220, 34, 60, 4.5, 5]] }),
  /* the last shot of her R: one long bore of water, as thick in the middle as near its front. Fins peel off it in steps, dark wedges show how hard it is pushed */
  bore: shot({ len: 640, speed: 168, start: 3, loop: 6, end: 6, nose: 84,
    P: b => [[136, 3, 1], [131, 17, 1], [96, 31, 1], [20, 37, 1], [-60, 42, 1], [-210 * b(1, .2), 86], [-166, 45, 1], [-150, 33, 1], [-230, 31, 1], [-350 * b(2, .16), 64], [-300, 29, 1], [-380, 19, 1], [-480 * b(3, .1), 36], [-440, 12, 1], [-600, 2], [-440, -9, 1], [-370, -16, 1], [-456 * b(4, .12), -54], [-310, -31, 1], [-220, -33, 1], [-170, -38, 1], [-230 * b(5, .2), -66], [-90, -42, 1], [10, -37, 1], [92, -29, 1], [130, -14, 1]],
    deep: [[96, 11, 250, 12, 22], [100, -7, 390, 15, 2], [-110, -26, 200, 7, -12], [-260, 13, 150, 6, 6]], white: [[-10, 6, 440, 11, -4], [-40, 27, 130, 5, 12], [-330, 2, 220, 6]],
    H: [[-184, 38, 7, 2.8, -.3], [-320, 26, 6, 2.8, -.2], [-340, -27, 6, 2.8, .2]],
    wake: [[-520, 26, 120, 8], [-480, -42, 100, 7, -6], [-270, 80, 90, 8, 10], [-590, -6, 90, 7]] })
}; })();
/* ---------- her whistle. The only thing of hers that is not water: it is sound, in yellow. Every part follows a clip that Cameron picked on December 24 (ids of sakugabooru.com):
   the start is a thin star at her mouth that turns into a thick notched ring (217323), the ring on the street is heavy on one side and thin on the other (113179) and starts small and tight (22164), more rings open beside it round other middles and break into pieces where they are (204501), their inner edge is torn (274983), torn pieces are left behind the front (146607), and whoever it slows has patches of sound crawling over them (217319) ---------- */
const SnorkelWhistle = (() => {
const DEEP = '#f09a14', LIT = '#ffdc3e', CORE = '#fffbdc', turned = (v, p) => ((v - p) % TAU + TAU * 1.5) % TAU - Math.PI, { sheet, limb } = SnorkelWater.shapes;
/* a ring. x, y: its middle, r: its front, fat and lean: how thick on its heavy side and across from it, way: where the heavy side is, T: tears in the inner edge [where, half as wide, how deep, 0 to 1], G: gaps [where, half as wide], pointed on both sides */
const ring = ({ x: cx = 0, y: cy = 0, r, fat, lean = fat * .15, way, T = [], G = [], less = 0 }) => (deep, off) => (x, y) => { x -= cx; y -= cy; const l = Math.hypot(x, y), v = Math.atan2(y, x), near = l - r; if (near > 12 || near < -fat - 12) return Math.max(near, -fat - near); let h = mix(lean, fat, (.5 + .5 * Math.cos(v - way)) ** 1.7) - less;
  for (const [p, w, k] of T) { const u = Math.abs(turned(v, p)) / w; if (u < 1) h *= 1 - k * (1 - u); } for (const [p, w] of G) { const u = (Math.abs(turned(v, p)) - w) * r; h = Math.min(h, u * .32); } if (h <= .8) return 8; return Math.max(l - (r - h * off), r - h * Math.min(1, deep + off) - l) * .9; };
const rings = R => { const F = (a, b) => { const P = R.map(q => ring(q)(a, b)); return (x, y) => { let m = FAR; for (const f of P) m = Math.min(m, f(x, y)); return m; }; }; return [{ col: DEEP, f: F(1, 0) }, { col: LIT, f: F(.72, .0) }, { col: CORE, f: F(.3, .08) }]; };
const gaps = (G, late) => G.map(([p, at, w]) => [p, late > at ? w * (1 - .75 ** (late - at)) + .015 : -1]).filter(g => g[1] > 0);
/* the ring over the street, all of it 450 wide. The first is what counts: it is there in three drawings and stays on the edge of what it reaches */
const TORN = [[.2, .16, .8], [.62, .09, .55], [.95, .2, .9], [1.5, .12, .6], [1.86, .07, .8], [2.5, .2, .7], [3.4, .1, .5], [4.3, .22, .7], [5.1, .1, .85], [5.45, .17, .6], [5.95, .08, .75]];
const MAIN = { way: .35, far: [118, 292, 408, 440, 447, 450], fat: [44, 128, 84, 58, 44, 36, 31, 27, 23, 19, 15, 11, 7], lean: [13, 26, 17, 13, 11, 10, 9, 8, 7, 6, 5, 3, 2], G: [[1.25, 3, .26], [2.75, 2, .5], [4.0, 4, .3], [4.95, 3, .42], [.1, 6, .16], [5.85, 5, .2], [2.0, 6, .24]] };
const SIDE = [{ at: 2, x: -168, y: 92, way: 3.5, far: [70, 138, 160, 168, 170], fat: [40, 46, 28, 19, 14, 11, 8, 5], G: [[.6, 2, .4], [2.2, 3, .3], [5.1, 2, .45], [4.2, 5, .2]] }, { at: 3, x: 176, y: -138, way: 5.4, far: [48, 92, 106, 110], fat: [28, 30, 17, 12, 9, 6, 4], G: [[1.2, 2, .5], [3.1, 3, .35], [4.4, 4, .25]] }];
/* what is torn off behind the front: [where, how far out, outline along the ring and across it, first drawing] */
const LEFT = [[.62, 318, [[-88, 4], [-52, 26, 1], [-14, 12], [12, 34], [40, 16, 1], [92, 20], [48, -4, 1], [22, -26], [-4, -8], [-40, -14, 1]], 2], [-.35, 334, [[-60, -8], [-22, 18, 1], [8, 8], [30, 24], [64, 4], [20, -10, 1], [-10, -22]], 2], [1.35, 322, [[-46, 2], [-8, 16, 1], [44, 10], [12, -4], [-4, -18]], 3], [-1.15, 330, [[-52, 6], [-20, 14, 1], [10, 4], [50, 12], [16, -10, 1], [-16, -8]], 3], [3.6, 352, [[-40, 0], [0, 12, 1], [42, 4], [4, -8]], 3]];
const wave = d => { if (d > 12) return []; const R = [{ r: MAIN.far[Math.min(d, 5)], fat: MAIN.fat[d], lean: MAIN.lean[d], way: MAIN.way, T: d ? TORN.map(([p, w, k]) => [p + (d % 2 ? .02 : -.02), w * (1 + .1 * d), k]) : [], G: gaps(MAIN.G, d) }];
  for (const q of SIDE) { const t = d - q.at; if (t >= 0 && t < q.fat.length) R.push({ ...q, r: q.far[Math.min(t, q.far.length - 1)], fat: q.fat[t], lean: q.fat[t] * .22, T: [], G: gaps(q.G, t) }); }
  const L = rings(R), B = LEFT.map(([v, o, P, at], i) => { const t = d - at; if (t < 0 || t > 6) return null; const k = [1.06, 1, .96, .9, .84, .76, .66][t], out = o + 9 * Math.min(t, 3), c = Math.cos(v), s = Math.sin(v), f = sheet(P.map(([a, b, e]) => [a * k, b, e])), eat = t * t * .62 + (t > 0 ? (i % 3) * 1.1 : 0); return (x, y) => { const a = -x * s + y * c, u = x * c + y * s - out, m = f(a, u); return m > 30 ? m : m + eat; }; }).filter(Boolean);
  if (B.length) { const all = (x, y) => { let m = FAR; for (const f of B) m = Math.min(m, f(x, y)); return m; }; L.unshift({ col: DEEP, f: all }, { col: LIT, f: (x, y) => all(x, y) + 5 }); } return L; };
/* at her mouth, standing up toward whoever watches. A star of thin rays that turns, then a ring with notches, then smaller rings beside it, each with its own middle */
const rays = (A, r, w) => { const P = A.map(([a, l]) => limb(along(8, t => [Math.cos(a) * l * r * t, Math.sin(a) * l * r * t, w * (1 - t) ** 1.25 + .2]))); return (x, y) => { let m = Math.hypot(x, y) - w * 1.5; for (const f of P) m = Math.min(m, f(x, y)); return m; }; };
const FOUR = [[0, 1], [Math.PI / 2, .8], [Math.PI, .86], [-Math.PI / 2, .72]], THREE = [[.35, 1], [2.55, .72], [4.6, .86]], spun = (A, a) => A.map(([v, l]) => [v + a, l]), NOTCH = Array.from({ length: 11 }, (_, i) => [i * .571 + (i % 3) * .07, .05 + .02 * (i % 2), [.7, .4, .85, .3][i % 4]]);
const star = d => { const L = [], ray = (A, r, w) => { const f = rays(A, r, w), g = rays(A, r * .8, w * .5); L.push({ col: LIT, f }, { col: CORE, f: g }); };
  const O = [null, null, { r: 58, fat: 22, lean: 9 }, { r: 112, fat: 34, lean: 19 }, { r: 132, fat: 25, lean: 12 }, { r: 138, fat: 16, lean: 7 }, { r: 141, fat: 12, lean: 5 }, { r: 142, fat: 9, lean: 4 }, { r: 143, fat: 6, lean: 2.5 }, { r: 143, fat: 4, lean: 1.5 }][d]; const R = O ? [{ ...O, way: 2.3, T: d < 6 ? NOTCH : [], G: gaps([[1.1, 3, .3], [3.3, 4, .4], [5.2, 2, .5], [.2, 5, .2]], d) }] : [];
  for (const [at, x, y, way, F, W] of [[4, 34, 82, 5.2, [34, 56, 62, 64, 65], [17, 18, 11, 7, 4]], [5, -92, -28, 1.2, [24, 38, 43, 44], [13, 12, 7, 4]]]) { const t = d - at; if (t >= 0 && t < W.length) R.push({ x, y, r: F[Math.min(t, F.length - 1)], fat: W[t], lean: W[t] * .3, way, G: gaps([[1.9, 1, .4], [4.3, 2, .4]], t) }); }
  if (R.length) L.push(...rings(R)); if (d === 0) ray(FOUR, 168, 7); if (d === 1) ray(spun(FOUR, .28), 146, 6); if (d === 2) ray(spun(FOUR, .8), 100, 6); if (d === 4) ray(THREE, 150, 11); if (d === 5) ray(THREE, 116, 6); return L; };
/* whoever it slows: torn bands of sound that wash over them and keep crawling, each drawing a little elsewhere, with a thin loop or two in between. Big, middle and small, with the body showing between them. They are only taken away from after that */
const BAND = [[-4, 40, 1, .3, 0], [6, -22, .78, -.42, 1], [-8, 76, .5, -.12, 2], [4, -66, .52, .26, 2]], TORE = [[-54, 2], [-30, 17, 1], [-6, 12], [10, 20], [36, 14, 1], [58, -6], [30, -5, 1], [16, -17], [2, -7], [-24, -10, 1]];
const hush = d => { if (d > 23) return []; const s = Math.floor(d / 2), wob = (i, k) => Math.sin(s * 1.9 + i * 2.4 + k), z = ramp(12, 23, d);
  const B = BAND.map(([x, y, r, a, at], i) => { const t = d - at; if (t < 0) return null; const k = r * [.72, 1.12, 1][Math.min(2, t)], turn = a + wob(i, 3) * .16, c = Math.cos(turn), n = Math.sin(turn), flip = (s + i) % 2 ? -1 : 1, f = sheet(TORE.map(([p, q, e], j) => [p * k * flip + wob(i + j, 1) * 4 * r, q * k + wob(i + j * 2, 4) * 3 * r, e])), px = x + wob(i, 0) * 7, py = y + wob(i, 1.7) * 7, eat = 15 * r * z ** 1.3 + (i % 2) * 3 * z; return (X, Y) => { X -= px; Y -= py; const m = f(X * c + Y * n, -X * n + Y * c); return m > 30 ? m : m + eat; }; }).filter(Boolean);
  const body = (x, y) => { let m = FAR; for (const f of B) m = Math.min(m, f(x, y)); return m; };
  const O = [[-6, 30, 19, 0, 16], [10, -26, 26, 4, 20], [2, 58, 14, 8, 23]].filter(o => d >= o[3] && d < o[4]).map(([x, y, r, at, end], i) => ({ x: x + wob(i, 2) * 3, y: y + wob(i, 4) * 3, r: r * out3((d - at + 1) / 3), fat: 4.6 * (1 - .5 * ramp(at + 4, end, d)), lean: 2, way: i * 2 + s, G: gaps([[i + 1, 2, .5], [i + 4, 4, .4]], d - at) }));
  return [{ col: DEEP, f: body }, { col: LIT, f: (x, y) => Math.max(body(x, y), body(x + 4, y - 4) + 2) }, { col: CORE, f: (() => { const P = O.map(q => ring(q)(1, 0)); return (x, y) => { let m = FAR; for (const f of P) m = Math.min(m, f(x, y)); return m; }; })() }]; };
const out3 = t => 1 - (1 - clamp(t)) ** 3;
return { wave, star, hush }; })();
/* her passive: somebody gets wet. After two clips Cameron picked (December 24): Free! Dive to the Future, episode 2, water that lets go of a swimming cap, and episode 11, loose drops beside a face.
   A pale coat over head and shoulders with a torn lower edge. It opens at the top first, so what is left are stripes that run down, and lumps in big, middle and small that hang beside them */
const SnorkelWet = (() => {
const DEEP = '#1f86ff', LIT = '#9fe0ff', CORE = '#ffffff', { sheet } = SnorkelWater.shapes;
/* the coat, drawing by drawing: it lands over the head, opens there in stripes, tears into two sides, and what runs down breaks up on its way. HOLE: where the head is out of it again */
const COAT = [
  [[[-40, 30], [-46, 62, 1], [-34, 92, 1], [-12, 106, 1], [-2, 124], [8, 106, 1], [34, 96, 1], [60, 106], [48, 78, 1], [50, 52, 1], [44, 14], [34, 48, 1], [22, 30], [12, 52, 1], [-8, 4], [-16, 48, 1], [-28, 36]]],
  [[[-58, -34], [-54, 20, 1], [-68, 44], [-56, 60, 1], [-50, 86, 1], [-24, 108, 1], [10, 108, 1], [40, 92, 1], [58, 100], [58, 62, 1], [66, 30, 1], [60, -14], [48, 20, 1], [38, -56], [28, 6, 1], [18, -10], [8, 16, 1], [-4, -38], [-14, 12, 1], [-26, -6], [-36, 22, 1], [-46, -4, 1]]],
  [[[-62, -70], [-52, -20, 1], [-60, 16, 1], [-78, 32], [-58, 44, 1], [-46, 78], [-38, 40, 1], [-24, 28, 1], [-30, 2, 1], [-22, -44], [-36, -14, 1], [-46, -30, 1]], [[34, 72], [48, 58, 1], [64, 76], [62, 40, 1], [70, 10, 1], [62, -20, 1], [66, -62], [52, -24, 1], [42, -82], [34, -20, 1], [24, -36], [22, 6, 1], [30, 34, 1]], [[-10, 22], [0, 6, 1], [10, 26], [8, -14, 1], [2, -58], [-6, -16, 1]]],
  [[[-58, -20], [-50, 12], [-44, -16, 1], [-30, -2], [-34, -34, 1], [-28, -68], [-44, -44, 1], [-60, -88], [-61, -50, 1]], [[44, 28], [54, 6, 1], [67, 22], [64, -14, 1], [60, -50, 1], [66, -88], [50, -60, 1], [42, -40, 1], [34, -86], [31, -44, 1], [40, -10, 1]], [[0, -38], [7, -56, 1], [2, -84], [-6, -58, 1]]],
  [[[-52, -34], [-44, -60, 1], [-50, -90], [-59, -62, 1]], [[-30, -58], [-25, -76, 1], [-30, -92], [-36, -76, 1]], [[58, -18], [65, -46, 1], [58, -88], [51, -52, 1]], [[36, -58], [41, -76, 1], [36, -92], [30, -74, 1]]],
  [[[-50, -68], [-46, -82, 1], [-50, -92], [-55, -80, 1]], [[57, -56], [62, -74, 1], [57, -92], [52, -74, 1]]]];
const HOLE = [[-24, 97, 1], [6, 99, 1], [28, 82, 1], [32, 46], [23, 60, 1], [14, 26], [6, 56, 1], [-3, 44], [-10, 60, 1], [-20, 18], [-29, 62, 1]];
/* lumps: [x, y, how far it drifts, size, first drawing, last, outline] */
const BEAN = [[-15, -4, 1], [-13, 8, 1], [-2, 9, 1], [6, 5, 1], [14, 11, 1], [20, 2, 1], [13, -8, 1], [1, -5, 1], [-8, -11, 1]], DROP = [[-9, 1, 1], [-1, 8, 1], [10, 3, 1], [3, -8, 1]], TORN = [[-18, 0, 1], [-8, 9, 1], [6, 8, 1], [22, 17], [15, 2, 1], [8, -9, 1], [-6, -8, 1]];
const LUMPS = [[56, 58, 32, 14, 1.05, 2, 14, BEAN], [-58, 38, -28, 8, .9, 2, 12, TORN], [64, 4, 24, 6, .72, 3, 14, DROP], [-50, 82, -22, 16, .62, 2, 10, DROP], [44, 96, 16, 18, .66, 2, 11, TORN], [-64, -8, -18, 4, .5, 3, 14, DROP], [84, 34, 26, 4, .42, 3, 14, DROP], [-80, 62, -20, 6, .36, 3, 12, DROP], [72, 84, 18, 8, .3, 3, 13, DROP]];
const douse = d => { if (d > 13) return []; const B = (COAT[d] || []).map(P => sheet(P)), hole = d === 1 ? sheet(HOLE) : null;
  for (const [x, y, dx, dy, k, at, end, P] of LUMPS) { const t = d - at; if (t < 0 || d >= end) continue; const go = 1 - .62 ** (t + .6), eat = k * 12 * ramp(end - 5, end, d) ** 1.4, X = x * .72 + dx * go * 1.7, Y = y + dy * go * 1.7 - t * t * .32, a = (x > 0 ? 1 : -1) * t * .13, c = Math.cos(a), s = Math.sin(a), f = sheet(P.map(([p, q, e]) => [p * k * 1.1, q * k * 1.1, e])); B.push((u, v) => { u -= X; v -= Y; const m = f(u * c + v * s, -u * s + v * c); return m > 30 ? m : m + eat; }); }
  const body = (x, y) => { let m = FAR; for (const f of B) m = Math.min(m, f(x, y)); return hole && m < 9 ? Math.max(m, -hole(x, y)) : m; };
  /* deep on the low right side, pale inside, a white rim on the high left side */
  return [{ col: DEEP, f: body }, { col: LIT, f: (x, y) => { const v = body(x, y); return v > 6 ? v : Math.max(v, body(x + 2.8, y - 3.4) + 1.4); } }, { col: CORE, f: (x, y) => { const v = body(x, y); return v > 4 ? v : Math.max(v, -(body(x - 2.8, y + 3.4) + .8)); } }]; };
return { douse }; })();
const sndouse = SnorkelWet.douse;
/* the water of her R on the street, before only a damp patch is left. Flat on the ground, going to the right.
   wash: R1 and R2, half as large as in the game. After Free! OVA (one solid splash, then strings, then strokes), Mushishi Zoku Shou, episode 21 (the torn edge in flat tones) and Children of the Sea (foam lines that join and split, with the ground between them).
   wake: one piece of what the last shot throws up on both sides, a new one every few steps. After Weathering With You (white spikes that lean back, high right behind and lower further back) and Ponyo (thick lumps in two tones that run off) */
const SnorkelGround = (() => {
const DEEP = '#1f86ff', LIT = '#9fe0ff', CORE = '#ffffff', { sheet } = SnorkelWater.shapes;
const tones = body => [{ col: DEEP, f: body }, { col: LIT, f: (x, y) => { const v = body(x, y); return v > 6 ? v : Math.max(v, body(x + 2.4, y - 3) + 1.1); } }, { col: CORE, f: (x, y) => { const v = body(x, y); return v > 4 ? v : Math.max(v, -(body(x - 2.6, y + 3.2) + .7)); } }];
const X0 = -330, LONG = 655, WIDE = 172;
/* the fan: how far each finger reaches, from one side to the other, long and short ones in no order */
const TIPS = [.8, .95, .84, .89, 1, .82, .93, .86, .98, .8, .9];
const fan = go => { const P = [[X0 + LONG * .07, 0]], n = TIPS.length, at = (v, l, e) => [X0 + LONG * l, v * WIDE * l * (1 - .1 * v * v), e]; P.push(at(-.8, .17, 1)); for (const [l, v] of [[.3, -1.2], [.36, -.92], [.52, -1.14], [.57, -.93]]) P.push(at(v, l * Math.min(1, go * 1.15), l === .36 || l === .57 ? 1 : 0)); for (let i = 0; i < n; i++) { const v = -1 + 2 * (i + .5) / n; P.push(at(v, TIPS[i] * go)); if (i < n - 1) P.push(at(v + 1 / n, (Math.min(TIPS[i], TIPS[i + 1]) - .07 - .035 * (i % 3)) * go, 1)); } for (const [l, v] of [[.61, .94], [.54, 1.16], [.4, .92], [.33, 1.13]]) P.push(at(v, l * Math.min(1, go * 1.15), l === .61 || l === .4 ? 1 : 0)); P.push(at(.8, .17, 1)); return P; };
/* cells, long in the way of the shot: how far a spot is from the nearest border between two of them */
const rnd = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const cells = (x, y, w, h) => { const u = x / w, v = y / h, a = Math.floor(u), b = Math.floor(v); let m1 = 99, m2 = 99, p1 = [0, 0], p2 = [1, 0]; for (let i = a - 1; i < a + 2; i++) for (let j = b - 1; j < b + 2; j++) { const p = [i + .1 + .8 * rnd(i, j, 1), j + .1 + .8 * rnd(i, j, 2)], d = Math.hypot(p[0] - u, p[1] - v); if (d < m1) { m2 = m1; p2 = p1; m1 = d; p1 = p; } else if (d < m2) { m2 = d; p2 = p; } } return [(m2 - m1) * h * .62, Math.abs(p1[0] - p2[0]) / (Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) || 1)]; };
const smooth = (x, y) => .5 + .25 * Math.sin(x * .031 + 2 * Math.sin(y * .043 + 1)) + .25 * Math.sin(y * .067 + x * .019 + 1.7 * Math.sin(x * .027));
const wash = d => { if (d > 9) return []; const f = sheet(fan([.5, .82, 1, 1.01, 1.02, 1.03, 1.035, 1.04, 1.04, 1.04][d]));
  return tones((x, y) => { let v = f(x, y); if (v > 8 || d < 2) return v; const u = (x - X0) / LONG, q = smooth(x, y), t = d - 1.6 - u * 2.4 + q; if (t <= 0) return v; /* it opens where it landed first, and what runs across tears before what runs along */
    const [c, across] = cells(x + 16 * Math.sin(y * .04 + 1), y + 9 * Math.sin(x * .021), 118 - 40 * u, 40), string = 19 * Math.exp(-t * .62) * (.45 + 1.1 * q) + 2.6 - Math.max(0, t - 1.5) * 1.1 * across - Math.max(0, t - 3) * (1.5 * (1 - q)) - Math.max(0, t - 6) * .5; return Math.max(v + Math.max(0, t - 5) * 1.2, c - string); }); };
const HIGH = [[-150, 8], [-134, 32], [-106, 24, 1], [-122, 64], [-72, 38, 1], [-54, 48, 1], [-66, 92], [-16, 50, 1], [4, 56, 1], [-6, 80], [40, 42, 1], [58, 54], [88, 24, 1], [136, 6], [92, 9, 1], [40, 13, 1], [-20, 18, 1], [-62, 9, 1], [-104, 13, 1]];
const OTHER = [[-138, -6], [-150, -44], [-98, -30, 1], [-92, -56], [-50, -36, 1], [-22, -46, 1], [-40, -78], [22, -44, 1], [36, -66], [70, -30, 1], [128, -8], [80, -10, 1], [30, -16, 1], [-34, -11, 1], [-86, -16, 1]];
const wakeOf = (A, B, seed) => d => { if (d > 8) return []; const out = [.55, 1, 1.18, 1.28, 1.35, 1.4, 1.43, 1.45, 1.46][d], back = [0, -4, -12, -18, -22, -25, -27, -28, -29][d], eat = [0, 0, 3, 6.5, 10, 13.5, 17, 20, 23][d], S = [A, B].map(P => sheet(P.map(([x, y, c]) => [x + back, y * out, c]))), mid = d < 2 ? SnorkelWater.shapes.limb([[-150, 2, 3], [-60, 0, 15 - 5 * d], [60, 0, 15 - 5 * d], [138, 0, 2]]) : null;
  const D0 = Array.from({ length: 9 }, (_, i) => { const t = d - 1 - i % 2, k = clamp(t / 6), side = i % 2 ? 1 : -1, x = -120 + 30 * i + 16 * rnd(i, seed, 5) - 46 * k, y = side * (60 + 34 * rnd(i, seed, 6) + 46 * (1 - (1 - k) ** 2)), r = (t < 0 ? 0 : [7, 3.5, 5, 2.6][i % 4] * (1 - k ** 2)); return r > .5 ? round(x, y, r, { s: 1.5, rot: side * 2, seed: 3 + i }) : null; }).filter(Boolean);
  return tones((x, y) => { let m = FAR; S.forEach((f, i) => { m = Math.min(m, f(x, y) + eat * (.45 + 1.1 * (.5 + .5 * Math.sin(x * .062 + i * 2.1 + seed)))); }); if (mid) m = Math.min(m, mid(x, y)); for (const f of D0) m = Math.min(m, f(x, y)); return m; }); };
const flipped = P => P.map(([x, y, c]) => [x * .94 - 6, -y * 1.08, c]).reverse(), one = wakeOf(HIGH, OTHER, 1), two = wakeOf(flipped(OTHER), flipped(HIGH), 2);
return { wash, cells, smooth, wake: (d, { big }) => (big ? two : one)(d) }; })();
const snwash = SnorkelGround.wash, snwake = SnorkelGround.wake;
const snneedle = SnorkelShots.needle, snbore = SnorkelShots.bore, snwave = SnorkelWhistle.wave, snstar = SnorkelWhistle.star, snhush = SnorkelWhistle.hush;
const snmuz = SnorkelWater.muz, snblast = SnorkelWater.blast, snrip = SnorkelWater.rip, snball = SnorkelNet.ball, snbind = SnorkelNet.bind, snring = SnorkelNet.ring;
const snburst = SnorkelWater.burst, snsplit = SnorkelWater.split, snsplit2 = SnorkelWater.split2, sncrash = SnorkelWater.crash;
