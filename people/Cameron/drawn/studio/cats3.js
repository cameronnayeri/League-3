'use strict';
/* Roamer's Q after the wolves of light (clip 12): the game's own cat, see-through, drawn with thin lines of light. From its chest back it is one long ribbon that runs out in a point.
   1. Loose curved strokes sweep out of the case.
   2. The cats run in bends that cross each other. The ribbon lies where the cat was and only gets thinner there, long strokes lie beside it.
   3. At the end each cat curls up, its lines break, and a few curved strokes are left. */
{
const RUNS = [['leap', 'stand', 'pounce', 'stand'], ['pounce', 'stand', 'leap', 'stand'], ['stand', 'leap', 'stand', 'pounce']];
POSES.stand = [.2, -.2, .1, 1.2, 1, .15];
function build(p, g) { const n = p.cats, Z = sizes(n, p.mix / 100, g), C = [], w = p.wide * Math.PI / 180, m = g() < .5 ? 1 : -1, base = [.1, -.8, .85, -.3, .5, -1.05, 1.1], behind = [0, 1.3, 2.3, 3.3, 3.9, 2.7, 4.6];
  for (let i = 0; i < n; i++) { const S = p.size * Z[i], late = behind[i % 7] * .75, far = p.reach * (1 - .06 * behind[i % 7]) - S * .4, sd = g(0, 99), up = i % 2 ? 1 : -1;
    const O = []; let s = g(60, 130); while (s < far) { O.push({ s, side: g() < .5 ? 1 : -1, out: g(1.25, 2.1), l: S * g(.7, 1.7), w: S * g(.035, .075), life: g(3, 5), curl: g(.1, .22) }); s += p.strokes ? g(150, 260) / (p.strokes / 10) : 1e9; }
    C.push({ i, S, a: m * base[i % 7] * w, late, far, sd, O, amp: S * g(.3, .5) * p.weave / 100, wl: g(330, 430), ph: g(0, .6) + (up > 0 ? 0 : Math.PI), curl: up * m * g(.8, 1.1), time: p.fly * (i ? g(.86, 1.12) : 1), ease: 1 + p.ease / 100 * (i ? g(.65, 1.35) : 1), hop: g(0, 4), lines: [g(.25, .5), g(-.45, -.15), g(-.05, .2)], cut: [g(.15, .4), g(.35, .6), g(.5, .8)], end: Array.from({ length: 3 }, (_, k) => ({ a: k * 2 + g(-.3, .3), r: S * g(.45, .85), l: S * g(.7, 1.3) * (k ? 1 : 1.3), w: S * g(.05, .09), life: g(3, p.last) })) }); C[i].dive = Math.max(4, Math.round(late + C[i].time) + 1); }
  return { p, C, out: Array.from({ length: 5 }, (_, i) => ({ a: [.1, -.5, .55, -.95, .3][i] + g(-.12, .12), l: p.size * [2.6, 1.9, 1.6, 1, .9][i] * g(.85, 1.15), w: p.size * [.16, .1, .08, .06, .05][i], c: (i % 2 ? -1 : 1) * g(.12, .24) })), n: Math.max(...C.map(c => c.dive)) + p.last - 4 }; }
/* how far a cat is in drawing d: it shoots out and eases off. when: in which drawing it was at s */
const at = (c, d) => c.far * (1 - (1 - clamp((d - 1 - c.late) / c.time)) ** c.ease), when = (c, s) => 1 + c.late + c.time * (1 - (1 - clamp(s / c.far)) ** (1 / c.ease));
function draw(q, d) { const { p } = q, L = [], X0 = -p.reach / 2 * Math.cos(p.a), Y0 = -p.reach / 2 * Math.sin(p.a), put = (col, f, o = {}) => f && L.push({ col, f, slack: 8, ...o });
  const path = (c, s) => c.amp * Math.sin(s / c.wl * TAU + c.ph) * clamp(s / 200), world = (f, a) => { const C = Math.cos(p.a + a), S = Math.sin(p.a + a); return (x, y) => { x -= X0; y -= Y0; return f(x * C + y * S, y * C - x * S); }; };
  const spot = (c, s) => { const h = path(c, s), A = p.a + c.a; return [X0 + Math.cos(A) * s - Math.sin(A) * h, Y0 + Math.sin(A) * s + Math.cos(A) * h]; };
  /* a curved stroke of the brush: pointed at both ends */
  const stroke1 = (x, y, a, l, w, curl) => line(leaf(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, w, { at: .55, curl }));
  /* d can lie between two drawings, for a sheet with more than 25 a second: then everything is on its way from one to the next */
  const tween = L => { const i = Math.min(L.length - 1, Math.floor(d)); return mix(L[i], L[Math.min(L.length - 1, i + 1)], d - Math.floor(d)); };
  if (d < 4) { const F = [], M = []; q.out.forEach((o, i) => { if (d > 2 && i % 2) return; const k0 = tween([0, .06, .4, .72, .95]), k1 = tween([.45, .95, 1, 1, 1]), l = o.l * (k1 - k0), m = o.l * (k0 + k1) / 2, A = p.a + o.a, x = X0 + Math.cos(A) * m, y = Y0 + Math.sin(A) * m, w = o.w * tween([1, 1, .7, .4, .1]); if (i < 3) M.push(stroke1(x, y, A, l, w * 1.5, o.c)); F.push(stroke1(x - Math.sin(A) * w * Math.sign(o.c), y + Math.cos(A) * w * Math.sign(o.c), A, l * .9, w * (i < 3 ? .4 : .8), o.c)); }); put(p.fill, any(M), { see: Math.min(1, p.see / 100 + .2), glow: p.glowCol }); put(p.light, any(F), { glow: p.glowCol }); }
  const S = q.C.slice().sort((a, b) => spot(b, at(b, d))[1] - spot(a, at(a, d))[1]);
  for (const c of S) { const s = at(c, d), gone = Math.max(0, d - c.dive + 1), run = !gone; if (s < c.S * .9 || gone > p.last) continue;
    const born = clamp((d - c.late) / 3, .65, 1), size = c.S * born, A = p.a + c.a, [x, y] = spot(c, s), [x2, y2] = spot(c, s - 24), look = Math.atan2(y - y2, x - x2), side = Math.cos(look), wa = Math.atan2(Math.sin(look) / Math.sin(p.from * Math.PI / 180), side) - side * .42; /* a bit toward you, so both eyes show */
    /* the ribbon: as wide as the cat's chest where it joins, a point at its end */
    const join = s + c.S * (.24 * Math.max(0, Math.sin(look)) - .1), long = Math.min(join, (join - at(c, d - p.life) + c.S * .5) * (1 - gone / (p.last * .8))), W = size * .44 * (1 - .12 * gone), lw = p.line * (.7 + .5 * c.S / p.size), rib = (x, y) => { const z = (join - x) / long, h = y - path(c, x); return [z, h, W * Math.max(0, 1 - z) ** .8 * (1 + .16 * Math.sin(x / 47 + c.sd)) * (.74 + .26 * clamp((join - x) / size / .7)) * (gone > 1 ? mix(1, Math.sqrt(clamp((join - x) / (W * gone * .5))), clamp(gone - 1)) : 1)]; }, off = (x, y) => Math.max(-x, x - join, Math.abs(y - path(c, clamp(x, 0, join))) - W * 1.3);
    let body = null, lines = null; if (long > 30) { body = world((x, y) => { const m = off(x, y); if (m > 12) return m; const [z, h, w] = rib(x, y); if (z > 1) return Math.max(m, (z - 1) * long, Math.abs(h) - 1) + 1; return Math.max((Math.abs(h) - w) * .93, x - join); }, c.a);
      lines = world((x, y) => { const m = off(x, y); if (m > 12) return m; const [z, h, w] = rib(x, y); if (z > 1 || z < 0) return Math.max(m, 6); const e = Math.abs(h) - w, t = lw * (h > 0 ? .75 : 1.25) * clamp(1.15 - z) * clamp((join - x) / 45 + .1) * (1 + .5 * Math.sin(x / 61 + c.sd + (h > 0 ? 0 : 2))); let f = Math.abs(e + t) - t;
        /* inside: a few long lines that follow it, each starts and ends somewhere else */
        for (let i = 0; i < 3; i++) { const k = z - c.cut[i] * .5, l = .42 + .12 * i; if (k < 0 || k > l) continue; const b = lw * .85 * Math.sin(Math.PI * k / l) ** .7; f = Math.min(f, Math.abs(h - w * c.lines[i] * 1.3) - b); } if (gone) f += lw * .28 * gone * (1 + Math.sin(x / 33 + c.sd * 3)); return f; }, c.a); }
    let cat = null; if (gone < 4) { const way = RUNS[c.i % 3], u = (d / p.stride * 4 + c.hop) % 4, u0 = Math.floor(u), k = u - u0, A0 = way[u0], A1 = way[(u0 + 1) % 4], po = POSES[A0].map((v, i) => mix(v, POSES[A1][i], k)), TIP = { leap: .1, pounce: -.12, stand: 0 }, tip = mix(mix(TIP[A0], TIP[A1], k), .25 * Math.min(gone, 4) * .8, clamp(gone)), f = catFlat({ size, a: wa + (run ? 0 : c.curl * .25 * gone), tip, pose: po, side: Math.sin(c.sd + d * .35) * .22, front: -.3, line: lw * 1.6, from: p.from }), o = [x, y + gone * 5]; cat = { all: shift(f.all, ...o), lines: shift(f.lines, ...o), eyes: f.sees ? shift(f.eyes, ...o) : null };
      if (gone > 1) { const A2 = look, open = clamp(gone - 1), r = c.S * (.3 * gone - .1) * open, B = [round(x + Math.cos(A2) * c.S * .75, y + Math.sin(A2) * c.S * .75, r, { seed: c.sd, uneven: .1 }), round(x + c.S * .3, y - c.S * .55, c.S * .28 * gone * open, { seed: c.sd + 1, s: 1.4 })]; for (const k of ['all', 'lines', 'eyes']) { if (!cat[k]) continue; const f0 = cat[k]; cat[k] = (X, Y) => { let v = f0(X, Y); if (v < 8) for (const b of B) v = Math.max(v, -b(X, Y)); return v; }; } } }
    const fill = any([body, cat && cat.all].filter(Boolean)), light = any([lines, cat && cat.lines].filter(Boolean)); if (!body && !cat) continue;
    if (p.solid && cat) put(p.deep, cat.all, { see: p.solid / 100 }); put(p.fill, fill, { see: p.see / 100 * mix(1, .8, clamp(gone - 2)), glow: p.glowCol });
    /* lines of the ribbon stop where the cat begins */
    if (cat && lines) { const a = cat.all; put(p.light, (X, Y) => { const v = lines(X, Y); return v > 8 ? v : Math.max(v, -a(X, Y) * 2); }, { glow: p.glowCol }); put(p.light, cat.lines, { glow: p.glowCol }); } else put(p.light, light, { glow: p.glowCol });
    if (cat && cat.eyes) put(p.eyes, cat.eyes, { glow: p.eyeGlow });
    /* strokes beside it, left where it ran */
    const F = []; for (const o of c.O) { const e = d - when(c, o.s) - .4; if (e < 0 || e > o.life) continue; const [a, b] = spot(c, o.s), k = e / o.life, l = o.l * (e < 1 ? .6 : 1 - .55 * k), [a2, b2] = spot(c, o.s + 10), t = Math.atan2(b2 - b, a2 - a); F.push(stroke1(a - Math.sin(t) * o.side * o.out * W + Math.cos(t) * o.l * .3 * k, b + Math.cos(t) * o.side * o.out * W + Math.sin(t) * o.l * .3 * k, t, l, o.w * (1 - k * .8), -o.side * o.curl)); }
    /* the end: strokes round the spot where it curled up */
    if (gone) for (const o of c.end) { const e = gone - 1; if (e < 1 || e > o.life) continue; const k = e / o.life, a = o.a + c.curl * (e * .22), r = o.r * 1.15; F.push(stroke1(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, a + Math.PI / 2 * Math.sign(c.curl), o.l * (1 - .6 * k), o.w * (1 - .75 * k), -.24 * Math.sign(c.curl))); }
    if (F.length) put(p.light, any(F), { glow: p.glowCol }); }
  return L; }
Studio.add({ key: 'cats3', name: 'Cats of light', view: [-450, -450, 450, 450], common: { angle: 0, glow: 100, glowNear: 6, glowFar: 22 },
  params: [
    { id: 'reach', group: 'Force', name: 'Reach', min: 250, max: 800, step: 10, def: 640, unit: ' units', main: 1, rnd: [540, 660] },
    { id: 'wide', group: 'Force', name: 'Half width of the cone', min: 0, max: 45, step: 1, def: 13, unit: '°', main: 1, rnd: [8, 18] },
    { id: 'fly', group: 'Timing', name: 'Drawings it runs', min: 4, max: 30, step: 1, def: 16, main: 1, rnd: [12, 18] },
    { id: 'ease', group: 'Timing', name: 'Fast start, slow end', min: 0, max: 250, step: 5, def: 100, unit: '%', main: 1, rnd: [50, 140], help: '0 is the same speed all the way' },
    { id: 'stride', group: 'Timing', name: 'Drawings a stride takes', min: 4, max: 24, step: 1, def: 11, rnd: [8, 14] },
    { id: 'cats', group: 'Shape', name: 'Cats', min: 1, max: 10, step: 1, def: 5, main: 1, rnd: [3, 7] },
    { id: 'size', group: 'Shape', name: 'Size of the biggest cat', min: 40, max: 180, step: 2, def: 104, unit: ' units', main: 1, rnd: [84, 116] },
    { id: 'from', group: 'Shape', name: 'Seen from above', min: 10, max: 80, step: 2, def: 28, unit: '°', rnd: 0, help: 'How steeply you look down on the cats. The game is 56' },
    { id: 'mix', group: 'Shape', name: 'All the same size', min: 0, max: 100, step: 5, def: 25, unit: '%', rnd: [0, 50] },
    { id: 'weave', group: 'Shape', name: 'How far they weave', min: 0, max: 250, step: 5, def: 65, unit: '%', main: 1, rnd: [30, 100] },
    { id: 'strokes', group: 'Hooks and scraps', name: 'Strokes beside them', min: 0, max: 30, step: 1, def: 10, main: 1 },
    { id: 'line', group: 'Shape', name: 'Thickness of the lines', min: 1, max: 6, step: .5, def: 2, unit: ' units', rnd: [1.5, 3] },
    { id: 'life', group: 'Timing', name: 'Drawings the ribbon lasts', min: 2, max: 16, step: 1, def: 7, rnd: [4, 8] },
    { id: 'last', group: 'Timing', name: 'Drawings it takes to break up', min: 3, max: 14, step: 1, def: 8, rnd: [6, 10] },
    { id: 'fill', group: 'Tones and color', name: 'Body', color: 1, def: '#6a26e0' },
    { id: 'see', group: 'Tones and color', name: 'How solid the body is', min: 0, max: 100, step: 5, def: 55, unit: '%', rnd: 0 },
    { id: 'deep', group: 'Tones and color', name: 'Dark inside the cat', color: 1, def: '#0b0414' },
    { id: 'solid', group: 'Tones and color', name: 'How dark the cat is', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: 0 },
    { id: 'light', group: 'Tones and color', name: 'Lines', color: 1, def: '#e2ccff' },
    { id: 'eyes', group: 'Tones and color', name: 'Eyes', color: 1, def: '#fff0c8' },
    { id: 'glowCol', group: 'Glow', name: 'Glow', color: 1, def: '#8f5cff' },
    { id: 'eyeGlow', group: 'Glow', name: 'Glow of the eyes', color: 1, def: '#ffb45c' }
  ],
  presets: [{ name: 'Light', set: {} }, { name: 'Dark', set: { fill: '#140626', see: 85, light: '#b88aff' } }],
  make(p, g) { const q = build(p, g); return { n: q.n, draw: d => draw(q, d) }; }
});
}
