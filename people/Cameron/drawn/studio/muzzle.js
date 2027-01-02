'use strict';
/* A muzzle burst, after Sarkisov's GIF 13: a flame at the hand, and no shot leaves it.
   1. A tiny leaf, then full in the second or third drawing. Every drawing has a new outline: one spike far longer than the others, edges that sink in between the points.
   2. It never leaves the hand. The next drawing is thin: a neck, a body with points, a neck, the tip. Bites come over both edges at the necks, so it falls apart into slivers that lie where the flame was.
   3. What it turns into are parts of their own, one or two drawings later, and any of them can be mixed:
        smoke  round lumps round the front half. One big bite in each, from the inside, leaves the outer rims as hooks that hang together
        bars   the flame is cut into lanes along the push. Each piece loses its back end first
        shell  the same flame again, larger and darker. It lives longer than the light and goes from the middle
        bolts  leave the body and come back to it. Long calm stretches, then a kink. A path stays and breaks up, a later one is a new path
        wisps  a web that was inside the flame: big holes that nearly touch and grow until it snaps, with short dashes along the push
   (0, 0) is the hand. Inside, u goes along the push (0 the hand, 1 the tip) and v across it */
{
const any2 = (A, x, y) => { let m = FAR; for (const a of A) { const v = a(x, y); if (v < m) m = v; } return m; };
/* a glow that goes out over a few drawings */
const dimmed = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const at = (L, i) => L[clamp(i, 0, L.length - 1)];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/* gets thinner, unevenly, so a piece snaps before it is gone */
const lose = (f, less, k = 1) => less > 0 ? (x, y) => { const d = f(x, y); return d > 9 ? d : d + less * (1 + .4 * Math.sin(x / 15 * k + y / 27) * Math.sin(y / 12 * k - x / 37)); } : f;
/* turns the bend of an edge down where the shape is too slim for it */
const sag = (b, half, long) => Math.min(b, .3 * Math.max(0, half) / Math.max(1, long));

/* ---------- the flame ---------- */
/* a profile through a few places [u, half width] */
const through = K => u => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return mix(K[i - 1][1], K[i][1], ramp(K[i - 1][0], K[i][0], u)); return 0; };
/* spikes: [u, side, height, how deep the notch behind it goes]. Goes along the lower edge to the tip and back along the upper one */
function outline(L, w, spikes, { pull, hand, tip, back, nick = .3 }) {
  const edge = s => { const P = []; for (const [u, , h, deep] of spikes.filter(q => q[1] === s).sort((a, b) => a[0] - b[0])) { const r = Math.max(.02, u - mix(.05, .24, deep)); if (P.length && r * L < P[P.length - 1][0] - L * .1) continue; P.push([u * L, s * (w(u) + h)], [r * L, s * w(r) * mix(1, .18, deep)]); } return P; };
  const D = edge(-1), U = edge(1), h = hand, low = [[0, -h], ...D], up = [[L * .015, h * .95], ...U], P = [];
  for (let i = 0; i < low.length; i++) { const a = low[i], b = low[i + 1] || tip, l = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push([a[0], a[1], sag(pull * (i % 2 ? 1 : .8), Math.abs(a[1]) + 2, l)]); }
  for (let i = up.length - 1; i >= 0; i--) { const a = i === up.length - 1 ? tip : up[i + 1], b = up[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push([a[0], a[1], sag(pull * (i % 2 ? .8 : 1), Math.abs(b[1]) + 2, l)]); }
  P.push([up[0][0], up[0][1], 0], [-back, h * nick, 0], [-back * .3, h * (nick - .55), 0]);
  return ink(P); }

Studio.add({
  key: 'muzzle', name: 'Muzzle burst', view: [-225, -225, 225, 225], common: { angle: 30, glowNear: 6, glowFar: 24 },
  params: [
    { id: 'long', group: 'Shape', name: 'Length', min: 60, max: 300, step: 5, def: 180, unit: ' units', main: 1, rnd: [120, 200] },
    { id: 'wide', group: 'Shape', name: 'Width', min: 10, max: 110, step: 1, def: 44, unit: ' units', main: 1, rnd: [28, 62] },
    { id: 'hand', group: 'Shape', name: 'Width at the hand', min: 10, max: 120, step: 5, def: 45, unit: '%', rnd: [25, 80] },
    { id: 'spikes', group: 'Shape', name: 'Points beside the long one', min: 0, max: 8, step: 1, def: 3, main: 1, rnd: [2, 6] },
    { id: 'spike', group: 'Shape', name: 'Length of those points', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [50, 150] },
    { id: 'mix', group: 'Shape', name: 'Points alike', min: 0, max: 100, step: 5, def: 20, unit: '%', rnd: [0, 50], help: '0 is one big and small ones, 100 all alike' },
    { id: 'spread', group: 'Shape', name: 'Forked front', min: 0, max: 100, step: 5, def: 25, unit: '%', help: 'How deep it is split between its points' },
    { id: 'pull', group: 'Shape', name: 'Edges bent inward', min: 0, max: 20, step: 1, def: 8, unit: '%', rnd: [3, 13] },
    { id: 'biteSize', group: 'Bites', name: 'Bite size', min: 40, max: 180, step: 5, def: 100, unit: '%', rnd: [75, 130] },
    { id: 'biteLong', group: 'Bites', name: 'Stretched along the push', min: 100, max: 400, step: 10, def: 220, unit: '%', rnd: [150, 300] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Slivers', min: 0, max: 14, step: 1, def: 4, rnd: [2, 8] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Sliver size', min: 20, max: 220, step: 5, def: 100, unit: '%', rnd: [60, 150] },
    { id: 'smoke', group: 'What it turns into', name: 'Smoke', min: 0, max: 100, step: 2, def: 52, unit: '%', main: 1, rnd: [0, 70], help: '0 is none' },
    { id: 'bars', group: 'What it turns into', name: 'Speed bars', min: 0, max: 14, step: 1, def: 0, main: 1, rnd: [0, 10], help: 'Lanes the flame is cut into. 0 is none' },
    { id: 'shell', group: 'What it turns into', name: 'Dark shell', min: 0, max: 100, step: 5, def: 0, unit: '%', main: 1, rnd: [0, 70], help: 'How much larger than the light. 0 is none' },
    { id: 'bolts', group: 'What it turns into', name: 'Lightning', min: 0, max: 7, step: 1, def: 0, main: 1, rnd: [0, 4] },
    { id: 'wisps', group: 'What it turns into', name: 'Wisps', min: 0, max: 9, step: 1, def: 0, main: 1, rnd: [0, 6] },
    { id: 'lumps', group: 'Smoke', name: 'Lumps', min: 2, max: 8, step: 1, def: 4, rnd: [3, 6] },
    { id: 'hookWidth', group: 'Smoke', name: 'Hook thickness', min: 5, max: 80, step: 1, def: 46, unit: '%', rnd: [30, 58] },
    { id: 'rise', group: 'Smoke', name: 'Rises', min: 0, max: 60, step: 2, def: 14, unit: ' units', rnd: [4, 28] },
    { id: 'barGap', group: 'Speed bars', name: 'Cuts in a lane', min: 0, max: 5, step: 1, def: 2, rnd: [1, 4] },
    { id: 'echo', group: 'Speed bars', name: 'Flashes once more', on: 1, def: 1 },
    { id: 'boltWidth', group: 'Lightning', name: 'Thickness', min: 1, max: 16, step: 1, def: 7, unit: ' units', rnd: [4, 10] },
    { id: 'boltOut', group: 'Lightning', name: 'How far it leaves', min: 20, max: 200, step: 5, def: 100, unit: '%', rnd: [60, 150] },
    { id: 'kink', group: 'Lightning', name: 'Kink', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [25, 80] },
    { id: 'wispWidth', group: 'Wisps', name: 'Web thickness', min: 2, max: 24, step: 1, def: 10, unit: ' units', rnd: [6, 15] },
    { id: 'curl', group: 'Wisps', name: 'Holes turned', min: 0, max: 200, step: 5, def: 100, unit: '%', rnd: [50, 150] },
    { id: 'dashes', group: 'Wisps', name: 'Dashes', min: 0, max: 30, step: 1, def: 0, rnd: [0, 16] },
    { id: 'grow', group: 'Timing', name: 'Full after', min: 2, max: 6, step: 1, def: 3, unit: ' drawings', main: 1, rnd: [2, 4] },
    { id: 'eat', group: 'Timing', name: 'Light is gone after', min: 2, max: 14, step: 1, def: 6, unit: ' more', rnd: [4, 8] },
    { id: 'last', group: 'Timing', name: 'The rest is gone after', min: 3, max: 24, step: 1, def: 13, unit: ' more', main: 1, rnd: [8, 16] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 2, step: 1, def: 2, rnd: 0, help: '1 is flat, to judge the shape' },
    { id: 'light', group: 'Tones and color', name: 'Light', color: 1, def: '#fff0c0' }, { id: 'mid', group: 'Tones and color', name: 'Light when it goes out', color: 1, def: '#ffb45e' },
    { id: 'second', group: 'Tones and color', name: 'Bars, shell and wisps', color: 1, def: '#8a5cf0' }, { id: 'boltCol', group: 'Tones and color', name: 'Lightning', color: 1, def: '#c4ecff' },
    { id: 'smokeMid', group: 'Tones and color', name: 'Smoke, light side', color: 1, def: '#5a302e' }, { id: 'dark', group: 'Tones and color', name: 'Smoke, dark side', color: 1, def: '#2a1517' },
    { id: 'glowCol', group: 'Glow', name: 'Glow color', color: 1, def: '#ff3040' }
  ],
  presets: [
    { name: 'Smoke', set: { seed: 2 } },
    { name: 'Speed bars', set: { seed: 3, smoke: 0, bars: 6, wide: 46, hand: 30, spikes: 5, spread: 45, light: '#ffe68a', mid: '#ffc45a', second: '#a45cf5', glowCol: '#ff7a20', eat: 5, last: 9 } },
    { name: 'Electric', set: { seed: 4, smoke: 0, shell: 45, bolts: 3, wide: 40, spread: 60, hand: 50, light: '#ecfbff', mid: '#a8ecff', second: '#66509e', glowCol: '#3a58ff', eat: 5, last: 11 } },
    { name: 'Wisps', set: { seed: 8, smoke: 0, wisps: 5, dashes: 12, wide: 44, spread: 40, hand: 55, light: '#e2fff4', mid: '#9af2da', second: '#3f9c8c', glowCol: '#1fb890', eat: 6, last: 13 } },
    { name: 'Small smoke', set: { seed: 6, long: 115, wide: 27, spikes: 2, smoke: 48, lumps: 3, scraps: 2, grow: 2, eat: 4, last: 9, rise: 8 } },
    { name: 'Small bars', set: { seed: 2, long: 115, wide: 28, hand: 30, spikes: 3, smoke: 0, bars: 4, barGap: 1, echo: 0, light: '#ffe68a', mid: '#ffc45a', second: '#a45cf5', glowCol: '#ff7a20', grow: 2, eat: 4, last: 3 } },
    { name: 'Small electric', set: { seed: 7, long: 115, wide: 26, spikes: 2, smoke: 0, shell: 45, bolts: 1, boltWidth: 5, spread: 50, scraps: 2, light: '#ecfbff', mid: '#a8ecff', second: '#66509e', glowCol: '#3a58ff', grow: 2, eat: 4, last: 5 } },
    { name: 'Small wisps', set: { seed: 12, long: 115, wide: 27, spikes: 2, smoke: 0, wisps: 3, wispWidth: 7, dashes: 5, scraps: 2, light: '#e2fff4', mid: '#9af2da', second: '#3f9c8c', glowCol: '#1fb890', grow: 2, eat: 4, last: 8 } }
  ],
  make(p) {
    const L = p.long, W = p.wide, c = p.f[0], s = p.f[1], m = c < -.01 ? -1 : 1, full = p.grow - 1, slim = full + 1, dim = slim + p.eat, n = Math.max(slim + p.last, dim - 1) + 1;
    const turned = f => (x, y) => f(x * c + y * s, (y * c - x * s) * m), world = (u, v) => [u * c - v * m * s, u * s + v * m * c], odd = 1 - p.mix / 100, tall = p.spike / 100;
    /* ---------- the spikes: where they sit follows from the seed, every drawing puts them a little elsewhere ---------- */
    const points = o => { const g = dice(p.seed + 1 + o), first = g() < .7 ? 1 : -1; return Array.from({ length: p.spikes }, (_, i) => [i === 0 ? g(.28, .4) : i === 1 ? g(.62, .76) : g(.16, .84), i === 0 ? first : i === 1 ? -first : g() < .5 ? 1 : -1, mix(1, [1, .72, .4, .3, .5, .26, .36, .24][i % 8], odd), i === 1 ? p.spread / 100 : i === 0 ? .1 + .25 * p.spread / 100 : g(0, .4) * p.spread / 100]); }, base = points(0), base2 = points(50);
    const flame = (d, k, big = 1, add = 0, own = base) => { const g = dice(p.seed * 5 + d * 31 + add), l = L * mix(.3, 1, k), w0 = W * mix(.35, 1, k) * big, h = p.hand / 100, w = through([[0, h * .8 * w0], [g(.12, .24), w0 * mix(h, 1, .62)], [g(.3, .5), w0 * .86], [.7, w0 * g(.4, .56)], [.9, w0 * .15], [1, 0]]);
      const young = k < .95, S = own.filter((_, i) => !young || i < 2 || g() < .45).map(([u, q, z, e], i) => [clamp(u + (young ? g(-.12, .16) * (i ? 1 : .7) : g(-.05, .05)), .1, .88), q, z * tall * w0 * .56 * (young ? g(.35, 1.3) : g(.8, 1.2)), young ? e * g(0, .8) : e]);
      return outline(l, w, S, { pull: p.pull / 100, hand: h * .8 * w0, tip: [l * g(.97, 1.04), w0 * g(-.05, .16)], back: w0 * g(.05, .2), nick: g(-.1, .6) }); };
    /* the thin one after it: neck, body, neck, tip. It stays the same to the end, only bites and loss change it */
    const thinOne = (big, add, x = 0, own = base) => { const g = dice(p.seed * 7 + add), w0 = W * big, h = p.hand / 100, a = g(.17, .24), b = g(.46, .56), e = g(.7, .78), w = through([[0, h * .62 * w0], [a, w0 * .3], [b, w0 * .5], [e, w0 * .13], [.86, w0 * .16], [1, 0]]);
      const S = [[b + g(-.05, .03), own[0]?.[1] ?? 1, .34 * tall * w0 * g(.8, 1.2), .15], [b + g(.06, .14), -(own[0]?.[1] ?? 1), .3 * tall * w0 * g(.7, 1.2), p.spread / 100 * .7], [g(.84, .9), g() < .5 ? 1 : -1, .1 * tall * w0, 0], [g(.05, .1), 1, .14 * tall * w0, 0]].slice(0, p.spikes + 1);
      return { a, b, e, w, w0, f: outline(L * (1 - x), w, S, { pull: p.pull / 100, hand: h * .62 * w0, tip: [L * (1 - x) * g(.98, 1.03), w0 * g(0, .14)], back: w0 * .1 }) }; };
    /* bites over both edges at the two necks, one side always ahead of the other, and one that hollows the body from the side */
    const eaten = (o, t, add) => { const g = dice(p.seed * 11 + add), q = p.biteSize / 100, st = p.biteLong / 100, B = []; const one = (u, side, r, late, st2 = st) => { const k = clamp((t - late) / .75); const R = r * q * o.w0 * (.45 + .55 * k); if (k > 0) B.push(round(u * L, side * (o.w(u) + R * .95 - (o.w(u) * 2.1) * k), R, { s: st2, rot: g(-.12, .12), seed: g(1, 900), nicks: 2, deep: .12 })); else g(), g(); };
      const f1 = g() < .5 ? 1 : -1, f2 = g() < .5 ? 1 : -1; one(o.a + .04, f1, .62, 0); one(o.a + .12, -f1, .46, .3); one(o.e - .02, f2, .5, 0); one(o.e + .06, -f2, .36, .25); one(o.b + g(-.06, .06), g() < .5 ? 1 : -1, .42, .55, st * .7); one(.04, -f1, .4, .5, 1.2);
      const cutAll = (x, y) => { let d = o.f(x, y); if (d > 12) return d; for (const b of B) { const v = -b(x, y); if (v > d) d = v; } return d; }; return cutAll; };
    const LIGHT = thinOne(1, 0, p.shell ? .16 : 0), SHELL = p.shell ? thinOne(1.1 + p.shell / 100 * 1.1, 3, -.1, base2) : null, big = 1 + p.shell / 100 * .75;
    /* slivers that were inside the flame, along the push */
    const SL = (() => { const g = dice(p.seed + 21); return Array.from({ length: p.scraps }, (_, i) => { const k = mix(1, .35, i / Math.max(1, p.scraps - 1)) * p.scrapSize / 100, u = i % 3 === 2 ? g(.66, .9) : g(.24, .6), q = i % 2 ? 1 : -1, l = L * .17 * k * g(.7, 1.3), v = q * W * g(.18, .42) * (u > .65 ? .6 : 1), a = g(-.05, .22) * -q; return { P: leaf(u * L - l / 2, v - a * l / 2, u * L + l / 2, v + a * l / 2, W * .085 * k * g(.8, 1.2) + 1, { at: g(.3, .7), curl: g(-.06, .06) }), end: g(.35, 1) }; }); })();

    /* ---------- smoke, in the picture's own directions because it rises ---------- */
    const SM = p.smoke ? (() => { const g = dice(p.seed + 41), S = L * p.smoke / 100 * .5, k = p.lumps, A = [], flip = m > 0 ? 1 : 1;
      /* the big ones go round the front of the flame, the last one is on its own by the hand */
      for (let i = 0; i < k; i++) { const own = i === k - 1 && k > 2, j = k > 2 ? k - 1 : k, t = j < 2 ? .5 : i / (j - 1), a = mix(2.45, -.95, t) + g(-.12, .12), r = own ? S * g(.46, .56) : S * [.86, .5, .66, .44, .76, .56, .48][(i + p.seed) % 7] * g(.94, 1.06), R = S * .62 + r * .38, u = own ? L * g(.36, .44) : L * .74 + Math.cos(a) * R * 1.15, v = own ? -W * g(.2, .4) : Math.sin(a) * R * flip; const [x, y] = world(u, v), [ox, oy] = own ? world(.5, .8) : world(Math.cos(a), Math.sin(a)); const o = [ox, oy + .3], l = Math.hypot(...o) || 1; A.push({ x, y: y + p.rise * (own ? .4 : 1), r, o: [o[0] / l, o[1] / l], sd: g(1, 900), late: own ? .2 : g(0, .25), own, st: g(1.05, 1.35), rot: a * (own ? 0 : m) * .8 + g(-.5, .5), fat: [1.5, .7, 1.1, .5][(i + p.seed * 3) % 4] * g(.85, 1.15), aim: g(-.75, .75) }); }
      { const [x, y] = world(L * .7, 0), [ox, oy] = world(1, .15); A.push({ x, y: y + p.rise, r: S * .72, o: [ox, oy], sd: g(1, 900), late: -.2, own: false, mid: 1, st: 1.1, rot: 0, fat: 0, aim: 0 }); }
      return A; })() : null;
    const MID = SM && SM[SM.length - 1], smoke = e0 => { /* e: drawings since it began. The hooks are held two by two */ const e = e0 < 5 ? e0 : 5 + Math.floor((e0 - 5) / 2) * 2; const G = e < 0 ? 0 : at([.6, .9, 1], e); if (!G) return null; const t = e - 2, near = e < 1 ? .5 : e < 2 ? .85 : 1, Rs = SM.map(q => round(mix(MID.x, q.x, near), mix(MID.y, q.y, near), q.r * G, { s: q.st, rot: q.rot, seed: q.sd + (e < 2 ? e : 2), nicks: 3, deep: .16, uneven: .09 })), end = n - 1 - (slim), left = clamp(t / Math.max(1, end - 2));
      const hook = p.hookWidth / 100, B = SM.map(q => { const k = clamp((t + 1 - q.late * 2) / 4.2); if (k <= 0) return null; const thick = q.r * hook * mix(1.7, 1, k) * q.fat, sh = q.r * .34, ca = Math.cos(q.aim), sa = Math.sin(q.aim), ox = q.o[0] * ca - q.o[1] * sa, oy = q.o[0] * sa + q.o[1] * ca, rb = q.r * mix(.35, 1, k) + sh * k - thick * k * .5; return round(q.x - ox * (sh + (1 - k) * q.r * .8), q.y - oy * (sh + (1 - k) * q.r * .8), Math.max(4, rb * (q.own ? .86 : .94)), { s: 1.08, rot: q.rot, seed: q.sd + 9, nicks: 2, deep: .1 }); }).filter(Boolean);
      const f = (x, y) => { let d = FAR; for (const r of Rs) { const v = r(x, y); d = smin(d, v, 5); } if (d > 12) return d; for (const b of B) { const v = -b(x, y); if (v > d) d = v; } return d; };
      return lose(f, left > .36 ? (left - .36) ** 1.3 * S0 * hook * .62 : 0, .8); }, S0 = L * p.smoke / 100 * .5;

    /* ---------- bars ---------- */
    const BA = p.bars ? (() => { const g = dice(p.seed + 61), Z = [], N = p.bars, H = W * 1.05; for (let j = 0; j < N; j++) { const q = N < 2 ? 0 : 1 - 2 * (j + g(.2, .8)) / N, v = q * H * .62, th = H / N * mix(.7, 2.3, [1, .15, .5, 0, .75, .3, .1, .6][(j * 3 + p.seed) % 8]), u0 = .04 + .42 * Math.abs(q) ** .8 + g(-.03, .06), u1 = 1.02 - .4 * Math.abs(q) * g(.6, 1.3) - g(0, .16); let a = Math.abs(q) < 1.1 / N ? 0 : u0; const cuts = Array.from({ length: p.barGap }, () => g(u0 + .08, u1 - .06)).sort((x, y) => x - y); for (const z of [...cuts, u1]) { if (z - a > .05) Z.push({ a, b: z, v: v + g(-.12, .12) * th, th: Math.min(th * g(.6, 1.1), (z - a) * L * .36), two: g() < .42, end: g(.25, 1) * (.75 + .25 * z), sk: g(.35, 1), sd: g(1, 900) }); a = z; } } return Z; })() : null;
    /* a piece with slanted ends and a step in one side */
    const bar = (a, b, v, th, sk) => { const x0 = a * L, x1 = b * L, h = th / 2, z = Math.min((x1 - x0) * .45, th * 1.6 * sk + 6), M = mix(x0, x1, .3 + .4 * sk); return x1 - x0 < 3 ? null : ink([[x0 - z * .4, v - h], [M, v - h, 0], [M + z * .35, v - h * .45], [x1 - z * .5, v - h * .5], [x1 + z * .7, v + h], [M - z * .2, v + h], [M - z * .6, v + h * .55], [x0 + z * .55, v + h * .6]]); };
    const bars = (e, two) => { /* e: 0 whole, then the back ends go */ const t = (e + .2) / Math.max(2, p.eat - 1), Q = BA.filter(q => q.two === two && t < q.end * 1.15).map(q => { const k = clamp(t / (q.end * 1.15)), l = q.b - q.a; return bar(q.a + l * .6 * k ** 1.5 - (e ? 0 : .02), q.b + (e ? -.06 * k * l : .015), q.v, q.th * (e ? 1.1 - .55 * k : 1.3), q.sk); }).filter(Boolean); return Q.length ? any(Q) : null; };
    /* it flashes once more: a few short ones at new places */
    const again = (e, two) => { if (e > 4) return null; const Q = []; for (let i = 0; i < 5 - e; i++) { const g = dice(p.seed * 3 + 400 + Math.floor(e / 2) * 17 + i); if ((i % 3 === 1) !== two) continue; const u = g(.4, .85), l = g(.06, .16) * (i ? .7 : 1.2); Q.push(bar(u, u + l, W * g(-.35, .4), W * .13 * [1, .8, .7, .5, .3][e] * (i ? .7 : 1.2), g(.4, 1))); } const F = Q.filter(Boolean); return F.length ? any(F) : null; };

    /* ---------- bolts ---------- */
    const ZAP = Array.from({ length: p.bolts }, (_, i) => { const g = dice(p.seed + 90 + i * 7), later = i >= 2, q = i % 2 ? -1 : 1, u0 = later ? g(.3, .4) : i ? g(.2, .4) : g(.1, .2), u1 = later ? g(.74, .86) : i ? g(.8, .88) : g(.94, 1), h = W * p.boltOut / 100 * (later ? g(.12, .3) : i ? g(.5, .7) : g(1, 1.25)), K = [], N = 5 + (i % 2), kk = p.kink / 100;
      for (let j = 0; j <= N; j++) { const t = clamp(j / N + (j && j < N ? g(-.06, .06) : 0)), arc = Math.sin(Math.PI * t ** .9), x = mix(u0, u1, t ** 1.15 * .9 + t * .1) * L, y = q * h * arc + (j && j < N ? (j % 2 ? 1 : -1) * W * .15 * kk * g(.2, 1.3) : 0); K.push([x, y]);
        /* the kink: a short step to the side right after a calm stretch */
        if (j && j < N && g() < .65) K.push([x + W * .1 * g(.2, 1), y - q * W * .3 * kk * g(.5, 1.3)]); }
      const P = K.map(([x, y], j) => [x, y, (j === 0 || j === K.length - 1 ? .35 : g(.45, 1.25)) * p.boltWidth * .5 * (i ? .75 : 1)]); 
      const born = slim + 1 + (later ? 3 + (i - 2) * 2 : i), long = later ? n - 1 - born : Math.round(p.eat * .8) + 1; return { P, born, long: Math.max(3, long), sd: g(1, 900), q }; });
    const bolt = (z, d) => { const e = d - z.born; if (e < 0 || e >= z.long) return null; const t = e / z.long, B = []; /* it runs out along its path in the first drawing, later its thin places go */
      const N = z.P.length, upTo = e ? N : Math.max(2, Math.ceil(N * .6)); for (let i = 0; i < upTo; i++) { const [x, y, r] = z.P[i]; B.push([x, y, r * (e ? 1 : .6)]); if (i < upTo - 1) { const [X, Y, R] = z.P[i + 1], k = mix(.35, .65, hash(i, z.sd)); B.push([mix(x, X, k), mix(y, Y, k), Math.min(r, R) * .62 * (e ? 1 : .7)]); } }
      const less = t < .35 ? 0 : (t - .35) / .65, C = B.map(([x, y, r], i) => [x, y, r * (1 - .35 * less) - p.boltWidth * .5 * less * (.35 + hash(i, z.sd + 3))]); return line(C); };

    /* ---------- wisps ---------- */
    /* a wider flame with big holes that nearly touch. What stands between them is a web: fat where three meet, thread where two do. Every other hole runs out over the edge, so the rim is never a closed ring */
    const WI = p.wisps ? (() => { const g = dice(p.seed + 130), S = 1.75, up = g() < .5 ? 1 : -1, f = melt([[.13, 0, .3, 1.5], [.36, .32 * up, .62, 1.5], [.5, -.34 * up, .5, 1.6], [.74, .2 * up, .46, 1.7], [.95, .1, .2, 2.4]].map(([u, v, z, q], i) => round((u + g(-.03, .03)) * L, v * W * g(.8, 1.3), z * W * g(.88, 1.12), { s: q, rot: g(-.2, .3) * up, seed: p.seed * 9 + i, nicks: 1, deep: .14, uneven: .08 })), 16), H = [], N = p.wisps + 8, w = p.wispWidth, C = p.curl / 100; for (let i = 0; i < N; i++) { let best = null, m = 0; for (let j = 0; j < 260; j++) { const x = g(.05, 1) * L, y = W * g(-1.2, 1.2), d = f(x, y); if (d > (i % 2 ? W * .06 : -3)) continue; let r = i % 2 ? Math.max(4, -d) + W * .2 : -d * 1.05 - w * .35; for (const h of H) r = Math.min(r, Math.hypot((h.x - x) / S, h.y - y) - h.r - w * h.gap - 1); r = Math.min(r, W * [.46, .4, .36, .3, .28, .26, .24][Math.min(i, 6)]); if (r > m) { m = r; best = { x, y, r }; } } if (!best || m < 3) break; H.push({ ...best, gap: g(.15, .6), rot: g(-.35, .35) * C, sd: g(1, 900), rate: g(.35, 1.25) }); }
      return { f, H }; })() : null;
    const DA = (() => { const g = dice(p.seed + 170); return Array.from({ length: p.dashes }, (_, i) => { const u = g(.25, 1.12), v = W * g(-.5, .75) * (1 - .45 * u), l = L * g(.05, .12) * (i % 4 ? .7 : 1.4); return { u, v, l, a: g(-.1, .3), w: g(.7, 1.5) * (i % 4 ? .8 : 1.3), end: g(.2, 1) }; }); })();
    const wisps = e => { if (!WI) return null; const t = clamp(e / (n - 1 - slim)), less = p.wispWidth * (t < .08 ? 0 : ((t - .08) / .92) ** 1.1), B = WI.H.map(h => round(h.x, h.y, h.r + less * h.rate * .62, { s: 1.75, rot: h.rot, seed: h.sd, nicks: 1, deep: .1, uneven: .07 })); return lose((x, y) => { let d = WI.f(x, y); if (d > 12) return d; for (const b of B) d = -smin(-d, b(x, y), 4.5); return d; }, less * .42, .7); };

    const draw = d => { const O = [], put = (col, f, glow, o) => f && O.push({ col, f, glow, ...o }), lit = p.glowCol, T2 = p.tones > 1, rim = (f, glow, col, hot) => { put(T2 ? p.mid : col, f, glow, { slack: 3 }); if (T2) put(hot, (x, y) => f(x, y) + 1.6, 0, { slack: 3 }); };
      const e = d - slim;
      if (SM && e >= 0) { const f = smoke(e); if (f) { put(p.dark, f, 0, { slack: 4 }); if (T2) { /* the light side of every lump, up and to the front of it. Where two lumps meet a dark fold is left */ const A = SM.map(q => { const l = Math.hypot(q.o[0] * .6, q.o[1] * .6 + .6) || 1, near = e < 1 ? .5 : e < 2 ? .85 : 1; return round(mix(MID.x, q.x, near) + q.o[0] * .6 / l * q.r * .3, mix(MID.y, q.y, near) + (q.o[1] * .6 + .6) / l * q.r * .3, q.r * (q.mid ? .7 : .86), { s: q.st, rot: q.rot, seed: q.sd + 31, nicks: 3, deep: .16, uneven: .09 }); }); put(p.smokeMid, (x, y) => { const a = f(x, y); return a > 2 ? a : Math.max(a, any2(A, x, y)); }, 0, { slack: 5 }); } } }
      if (d === 0) { const g = dice(p.seed + 3), l = L * .24; rim(turned(any([line(leaf(0, 0, l * .75, l * .16, W * .17, { at: .3, foot: .6, curl: .05 })), line(leaf(l * .7, l * .15, l * 1.35, l * g(.24, .34), W * .035 + .6, {}))])), lit, p.light, p.light); return O; }
      if (d < slim) { const k = full < 2 ? 1 : ((d) / full) ** (p.shell ? 1.1 : .75), f = flame(d, k); if (SHELL) put(p.second, turned(flame(d, Math.min(1.14, k * 1.14), big, 9, base2)), lit, { slack: 3 }); if (WI && d >= full) { const z = wisps(0); put(p.second, turned(z), 0); } if (BA && d === full) { const z = bars(0, true); put(p.second, z && turned(z), 0, { slack: 3 }); } rim(turned(f), lit, p.light, p.light); return O; }
      if (SHELL) { const t = (e - 1) / (p.eat + 1), f = t > 1.5 ? null : t < 0 ? SHELL.f : lose(eaten(SHELL, t * 1.15 + .12, 5), Math.max(0, t - .45) * W * .42); put(p.second, f && turned(f), 0, { slack: 4 }); }
      if (WI) put(p.second, turned(wisps(e)), T2 && e < 9 ? dimmed(lit, 1 - e / 9) : 0, { slack: 2 });
      if (BA) { const z = bars(e, true), y = bars(e, false); put(p.second, z && turned(z), 0, { slack: 3 }); if (y) rim(turned(y), lit, p.light, p.light); if (p.echo && e >= p.eat) { const a = again(e - p.eat, true), b = again(e - p.eat, false); put(p.second, a && turned(a), 0); if (b) rim(turned(b), lit, p.light, p.mid); } }
      else if (e < p.eat) { const t = e / p.eat, f = e === 0 ? LIGHT.f : lose(eaten(LIGHT, t * 1.7, 0), Math.max(0, t - .3) * W * .2), S = SL.filter(q => e && t < q.end).map(q => line(thin(q.P, 1 - .4 * t, t * 1.5))); rim(turned(any([f, ...S])), lit, p.light, t > .55 ? p.mid : p.light); }
      const Z = ZAP.map(z => bolt(z, d)).filter(Boolean); if (Z.length) put(p.boltCol, turned(any(Z)), lit);
      if (p.dashes) { const t = e / (n - 1 - slim), S = DA.filter(q => t < q.end).map(q => { const l = q.l * (1 - .6 * t / q.end) / 2, x = q.u * L, w = q.w * (1 - .5 * t / q.end) + .4; return line([[x - l, q.v - l * q.a, w * .3], [x + l * .3, q.v + l * .3 * q.a, w], [x + l, q.v + l * q.a, w * .5]]); }); if (S.length) put(p.light, turned(any(S)), lit); }
      return O; };
    return { n, draw };
  }
});
}
