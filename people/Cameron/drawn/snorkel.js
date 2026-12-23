'use strict';
/* Snorkel's hits in style 2. Water with the logic of the energy shot's hit: flat against whoever is hit, then through them, and from then on paint is only taken away.
   Hers is round and heavy in front and thin behind. It breaks at the body first, so the round fronts are what stays longest.
   snburst: the last shot of her R. snsplit and snsplit2: her Q, one after the other. sncrash: the big attack on somebody netted, a wave that breaks open to both sides, wide where the other one is long. Drawn for a push to the right, one body of a few tongues that are melted together, and turned at the end */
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
/* one hit. P its outline when it is full, X loose lumps ahead of it, B bites [x, y, size, first drawing, stretched, turned], out: how long and how wide it is in the first drawings, last: how many drawings, far: how far it reaches, w: how thick its front is, size: all of it */
const hit = ({ P, X = [], B, S, out, last, pat, k: melt, thin, reach, w, size = 1 }) => (d, { f = 0, far = 1 } = {}) => {
  if (d >= last) return []; const c = Math.cos(f), s = Math.sin(f), L = [];
  const o = out[Math.min(d, out.length - 1)], full = out.length - 1, late = Math.max(0, d - full), body = [];
  /* flat against them */
  if (d < pat.length) body.push(limb(pat[d]));
  if (o) body.push(sheet(P, ...o)); if (d >= full) for (const l of X) body.push(sheet(l));
  if (S && d < 5) for (const p of S) body.push(spike(p, [.5, 1, 1, .8, .45][d]));
  const H = B.map(([x, y, r, at, long = 1, rot = 0], i) => { const g = ramp(at - 1, at + 4.5, d); return g > 0 ? round(x, y, r * (.3 + .7 * g ** .8) + 2.6 * Math.max(0, d - at - 4), { s: long, rot, seed: 3 + i * 1.7, nicks: 2, deep: .09, uneven: .05 }) : 0; }).filter(Boolean);
  /* it wears off from behind: at the body at once, the fronts last */
  const wear = x => late ? thin * late * mix(1, .16, clamp(x / reach)) + w * .34 * ramp(last - full - 6, last - full - 1, late) ** 1.6 : 0;
  const whole = (x, y) => { let m = FAR; for (const b of body) m = smin(m, b(x, y), melt); return m; };
  const eaten = (x, y, v) => { if (v > 9) return v; let h = FAR; for (const b of H) h = smin(h, b(x, y), 9); return Math.max(v, -h); };
  const turn = g => (X, Y) => { const u = (X * c + Y * s) / far / size, v = (-X * s + Y * c) / size; return g(u, v) * Math.min(1, far + .08) * size; };
  L.push({ col: DEEP, f: turn((x, y) => eaten(x, y, whole(x, y) + wear(x))) });
  /* paler toward the back: the same body again, pulled back and in, so the deep color is thick in front and on the low side */
  const pale = (back, up, by) => turn((x, y) => { const v = whole(x + back, y - up) + by + wear(x) * 1.15; return v > 9 ? v : Math.max(eaten(x, y, v), whole(x, y) + by * .55 + wear(x)); });
  L.push({ col: LIT, f: pale(w * .75, 3, w * .14) });
  /* the white is only where the push comes from, and it ends in a few points, never two of one length */
  if (d <= full + 4) { const by = w * (.34 + .07 * late), g = pale(w * 1.5, 2, by), head = reach * (o ? o[0] : 0) * (.86 - .1 * late), row = Math.max(36, w * .95), len = [.2, .62, .05, .8, .36, .7, .12]; L.push({ col: CORE, f: (X, Y) => { const v = g(X, Y); if (v > 6) return v; const x = (X * c + Y * s) / far / size, y = (-X * s + Y * c) / size / row + 40, i = Math.floor(y), u = Math.abs(y - i - .5) * 2; return Math.max(v, (x - head * mix(1 - len[i % 7], .18, u ** 1.3)) * .4); } }); }
  return L;
};
const crescent = (h, x, w, bow) => along(14, t => { const u = t * 2 - 1; return [x - bow * u * u, h * u + 6, w * Math.sqrt(Math.max(0, 1 - u * u)) + .4]; });
return {
  burst: hit({ last: 20, size: .62, k: 8, thin: 1.1, reach: 474, w: 44, out: [0, [.3, .62], [.76, .9], [1, 1]],
    pat: [crescent(78, -8, 15, 26), crescent(108, -4, 22, 40)],
    P: [[-34, 88], [8, 56, 1], [78, 68, 1], [140, 100, 1], [196, 166, 1], [246, 192, 1], [292, 178, 1], [300, 146, 1], [276, 134, 1], [252, 146], [222, 112, 1], [262, 106, 1], [326, 128, 1], [368, 122, 1], [384, 98], [440, 88, 1], [486, 44, 1], [486, -8, 1], [446, -42, 1], [408, -34], [424, -62, 1], [408, -88, 1], [368, -86, 1], [320, -58, 1], [226, -46], [282, -84, 1], [304, -112, 1], [284, -132, 1], [238, -116, 1], [160, -70, 1], [92, -66, 1], [44, -96], [52, -62, 1], [4, -46, 1], [-38, -84], [-10, -20, 1], [-12, 30, 1]],
    X: [[[404, 142], [438, 144, 1], [458, 156, 1], [448, 172, 1], [426, 164, 1]], [[462, -82], [494, -78, 1], [508, -92, 1], [488, -104, 1]], [[330, 204], [348, 212, 1], [352, 224, 1], [338, 222, 1]]],
    S: [[-20, 70, 2.5, 74, 9], [-26, -52, -2.75, 52, 7], [-14, 96, 2.1, 40, 6]],
    B: [[0, 4, 48, 4, 1.2, 0], [230, 112, 30, 4, 1.9, .5], [236, -48, 30, 4, 2.4, .1], [74, 18, 38, 5, 1.8, .1], [382, 104, 18, 6, 1.6, -.6], [70, -58, 24, 6, 1.5, .2], [178, -30, 36, 6, 1.7, .1], [262, 148, 22, 7, 1.5, .3], [150, 92, 24, 8, 1.4, .8], [404, -40, 20, 8, 1.6, -.2], [214, 58, 36, 8, 1.9, .4], [250, -96, 18, 9, 1.4, -.5], [330, 104, 20, 10, 1.5, .1], [292, -6, 34, 10, 1.8, .1], [360, 76, 20, 14, 1.7, -.1], [404, 74, 18, 13, 1.6, -.3], [446, -20, 13, 14, 1.2, .6], [346, -72, 16, 11, 1.5, -.3]] }),
  crash: hit({ last: 17, size: .62, k: 8, thin: 1.2, reach: 318, w: 40, out: [0, [.42, .5], [.84, .86], [1, 1]],
    pat: [crescent(70, -14, 17, 24), crescent(112, -8, 22, 44)],
    P: [[-20, 0, 1], [-4, 46, 1], [-72, 146], [2, 126, 1], [38, 158, 1], [-18, 226], [58, 212, 1], [118, 226, 1], [168, 206, 1], [178, 174, 1], [150, 148], [200, 160, 1], [258, 150, 1], [284, 116, 1], [264, 84, 1], [226, 76], [290, 62, 1], [318, 20, 1], [308, -30, 1], [266, -50, 1], [214, -34], [248, -72, 1], [240, -112, 1], [200, -122, 1], [140, -84], [170, -134, 1], [150, -170, 1], [104, -172, 1], [50, -144, 1], [-34, -176], [10, -116, 1], [-62, -96], [-10, -40, 1]],
    X: [[[212, 196], [240, 200, 1], [254, 214, 1], [240, 226, 1]], [[318, 98], [346, 98, 1], [354, 86, 1], [338, 80, 1]], [[176, -190], [200, -196, 1], [208, -212, 1], [190, -210, 1]]],
    S: [[-24, 60, 2.7, 60, 8], [-30, -50, -2.8, 44, 7]],
    B: [[8, 0, 52, 4, 1, 0], [146, 142, 26, 4, 1.8, .7], [212, -32, 30, 5, 2.1, 0], [132, -86, 26, 5, 1.6, -.7], [24, 88, 38, 5, 1.5, .5], [26, -80, 34, 5, 1.5, -.5], [74, 8, 44, 6, 1.7, .1], [226, 80, 20, 6, 1.8, .2], [22, 180, 22, 7, 1.5, .7], [86, 214, 20, 8, 1.6, .1], [20, -146, 18, 7, 1.5, -.4], [200, 60, 28, 9, 1.4, .4], [118, -140, 16, 9, 1.5, -.3], [176, 118, 24, 9, 1.6, .5], [250, 10, 26, 10, 1.4, .1], [206, -96, 14, 10, 1.4, .2], [142, 184, 13, 11, 1.4, 0]] }),
  split: hit({ last: 13, size: .8, k: 6, thin: 1.6, reach: 220, w: 24, out: [[.3, .7], [.8, .94], [1, 1]],
    pat: [crescent(42, -2, 9, 14), crescent(50, 2, 9, 18)],
    P: [[-40, 52], [4, 48, 1], [54, 74, 1], [70, 110], [98, 106, 1], [142, 126, 1], [190, 118, 1], [216, 88, 1], [208, 58, 1], [186, 48], [206, 28, 1], [196, 0, 1], [160, -8, 1], [120, 4, 1], [64, 6], [100, -22, 1], [116, -46, 1], [98, -64, 1], [62, -56, 1], [34, -84], [16, -46, 1], [-36, -56], [-14, -16, 1], [-14, 18, 1]],
    X: [[[222, 118], [240, 124, 1], [248, 134, 1], [236, 138, 1]], [[136, -62], [156, -68, 1], [160, -80, 1], [146, -78, 1]], [[232, 22], [244, 26, 1], [248, 20, 1], [240, 14, 1]]],
    S: [[-8, 36, 2.6, 30, 4], [-10, -28, -2.8, 20, 3.5]],
    B: [[-4, 2, 28, 3, 1.1, 0], [66, 10, 22, 3, 2, 0], [184, 50, 16, 4, 1.8, .2], [50, -64, 14, 4, 1.4, .3], [70, 62, 17, 5, 1.6, .7], [130, 24, 18, 5, 1.7, .2], [96, 104, 13, 6, 1.6, .4], [92, -34, 12, 7, 1.4, -.6], [142, 128, 15, 6, 1.5, 0], [176, 8, 12, 8, 1.4, 0], [150, 62, 20, 8, 1.6, .3], [206, 100, 9, 9, 1.3, -.8], [158, 114, 14, 9, 1.6, .1]] }),
  /* the other Q hit: the same water, but the heavy wave goes low and the little one jumps up. They take turns */
  split2: hit({ last: 13, size: .8, k: 6, thin: 1.6, reach: 224, w: 24, out: [[.3, .7], [.8, .94], [1, 1]],
    pat: [crescent(44, -2, 9, 15), crescent(48, 2, 9, 17)],
    P: [[-34, 60], [6, 44, 1], [36, 62, 1], [66, 96, 1], [96, 106, 1], [116, 88, 1], [108, 62, 1], [66, 26], [118, 40, 1], [168, 34, 1], [196, 12, 1], [190, -8], [218, -26, 1], [224, -62, 1], [198, -92, 1], [160, -92, 1], [136, -78], [120, -98, 1], [88, -92, 1], [58, -64, 1], [38, -90], [22, -50, 1], [-42, -50], [-14, -16, 1], [-14, 16, 1]],
    X: [[[132, 112], [150, 122, 1], [152, 136, 1], [140, 132, 1]], [[236, -84], [254, -92, 1], [258, -104, 1], [244, -102, 1]], [[222, 26], [236, 34, 1], [246, 28, 1], [236, 20, 1]]],
    S: [[-8, 34, 2.7, 24, 4], [-12, -30, -2.9, 28, 3.5]],
    B: [[-4, 0, 28, 3, 1.1, 0], [70, 30, 20, 3, 1.8, .3], [188, -8, 15, 4, 1.8, -.2], [38, -76, 15, 4, 1.5, -.7], [44, -12, 26, 5, 1.8, -.2], [44, 66, 11, 5, 1.6, .8], [136, -76, 16, 5, 1.6, .5], [146, 38, 14, 6, 1.7, 0], [104, 72, 12, 7, 1.4, .6], [118, -30, 24, 8, 1.7, -.3], [204, -30, 11, 8, 1.4, .6], [104, -96, 13, 8, 1.6, 0], [180, -92, 13, 10, 1.5, 0]] })
};
})();
const snburst = SnorkelWater.burst, snsplit = SnorkelWater.split, snsplit2 = SnorkelWater.split2, sncrash = SnorkelWater.crash;
