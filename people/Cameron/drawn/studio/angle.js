'use strict';
/* An angular slash, after the red one in Sarkisov's GIF 17: a ribbon with hard corners, like bent glass.
   A path of corners is rolled first: the turns get sharper toward the front, the stretches are of very different length. Each drawing the front arrives AT a corner, so it always ends in a point.
   After that paint is only taken away, from one edge, tail first: the strip that goes turns dark for one drawing. The straight stretches snap, the corners stay as bent splinters, flakes stay where paint was.
   Everything is worked out on the path: u = units along it from the tail, v = units in from the outer edge */
{
const vec = a => [Math.cos(a), Math.sin(a)], add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k], RAD = Math.PI / 180;
/* what is left of the width, by how many drawings ago the front came by */
const LEFT = [[0, 1], [1, .8], [2, .5], [3, .3], [4, .17], [5.5, .05], [7, -.03]], left = k => { if (k <= 0) return 1; for (let i = 1; i < LEFT.length; i++) if (k < LEFT[i][0]) return mix(LEFT[i - 1][1], LEFT[i][1], ramp(LEFT[i - 1][0], LEFT[i][0], k)); return -.03; };
const when = f => LEFT.findIndex(q => q[1] < f), shape = Q => boxed(poly(Q), Q);

/* one cut. S: { segs: [[length, turn before it in radians, width at its end]], way, face: the heading it has on average, at: its middle, born: the drawing in which each corner is reached, slow }. to: puts a point on the picture */
function ribbon(S, p, g, to) {
  const N = S.segs.length, A = [], P = [[0, 0]], U = [0]; let a = 0, all = 0;
  S.segs.forEach(([l, t]) => { a += t * S.way; A.push(a); all += a * l; }); const L = S.segs.reduce((s, q) => s + q[0], 0), off = S.face - all / L; S.segs.forEach(([l], i) => { A[i] += off; P.push(add(P[i], vec(A[i]), l)); U.push(U[i] + l); });
  /* its middle goes where it belongs */
  const X = P.map(q => q[0]), Y = P.map(q => q[1]), cx = (Math.min(...X) + Math.max(...X)) / 2 - S.at[0], cy = (Math.min(...Y) + Math.max(...Y)) / 2 - S.at[1]; for (const q of P) { q[0] -= cx; q[1] -= cy; }
  const W = [0, ...S.segs.map(s => s[2])], W0 = Math.max(...W), side = S.way * Math.PI / 2, born = S.born, slow = S.slow;
  /* from an outer corner to its inner one, and how much longer that is than the width */
  const inn = P.map((_, i) => { const m = A[Math.max(0, i - 1)], q = A[Math.min(N - 1, i)]; return [vec((m + q) / 2 + side), Math.min(1.75, 1 / Math.max(.2, Math.cos((q - m) / 2)))]; });
  const face = u => { let i = 0; while (i < N - 1 && u > U[i + 1]) i++; return i; }, full = u => { const i = face(u); return mix(W[i], W[i + 1], (u - U[i]) / (U[i + 1] - U[i])); };
  const spot = (u, v, c = -1) => { if (c > 0 && c < N) return add(P[c], inn[c][0], v * inn[c][1]); const i = face(u); return add(add(P[i], vec(A[i]), u - U[i]), vec(A[i] + side), v); };
  /* which edge stays: 0 the outer one, 1 the inner one, .5 the middle line */
  const stay = p.from === 'outside' ? 1 : p.from === 'both' ? .5 : 0, fast = p.thinning / 100, uneven = p.uneven / 100, tail = p.tailFirst / 100;
  const keep = P.map((_, i) => g(-.5, .7) * uneven * 1.6 - (1 - U[i] / L) * (tail - .4) * 1.6), age = (d, i) => (d - born[i]) / slow * fast;
  const snap = S.segs.map((_, i) => ({ t: g() < .5 ? g(.24, .4) : g(.58, .74), early: g(-.2, .8), hard: g(.8, 1.3), tooth: g(.12, .3) * p.nicks / 50 }));
  /* the nodes of drawing d: [place on the path, width that is left, number of the corner or -1] */
  const nodes = d => { const R = [], at = i => { const k = age(d, i) - keep[i] * .8; return mix(W[i], W0, .12) * left(k) - Math.max(0, k - 5) * 2; };
    for (let i = 0; i <= N; i++) { R.push([U[i], i === 0 ? -Math.max(0, age(d, 1)) * 3 : i === N ? Math.min(0, 1 - Math.max(0, age(d, N)) * 2) : at(i), i]); if (i === N) break;
      const s = snap[i], w0 = i === 0 ? 0 : Math.max(0, at(i)), w1 = i === N - 1 ? 0 : Math.max(0, at(i + 1)), end = i === 0 || i === N - 1, k = age(d, i + 1) + s.early, b = p.brittle / 100;
      const gone = k < .9 ? 0 : k < 2 ? mix(0, .55, (k - .9) / 1.1) * Math.min(1, b) : mix(.55 * Math.min(1, b), 2.6, (k - 2) / 3) * s.hard * b, u = mix(U[i], U[i + 1], s.t), w = mix(w0, w1, s.t) * (end ? 1.5 : 1) * (1 - gone), o = s.tooth * mix(.35, 1, ramp(.5, 2.5, k));
      /* a tooth in the edge: it rises slowly and drops at once */
      if (w > 0 && k > .2 && o > .02) R.push([u - 2, w * (1 + o), -1], [u + 3, w * Math.max(.1, 1 - o * .8), -1]); else R.push([u, w, -1]); }
    return R; };
  const lo = ([u, w, c]) => stay ? Math.max(0, (c >= 0 ? W[c] : full(u)) - Math.max(0, w)) * stay : 0;
  /* cut where the width falls below 0: every piece is one outline with straight edges */
  const pieces = (R, head) => { const O = []; let c = null; const zero = (a, b) => { const u = a[1] === b[1] ? a[0] : mix(a[0], b[0], ramp(a[1], b[1], 0)); return spot(u, lo([u, 0, -1])); };
    for (let i = 0; i < R.length; i++) { const q = R[i], b = R[i - 1];
      if (q[1] > .35) { if (!c) c = { o: [b ? b[1] <= 0 ? zero(b, q) : spot(b[0], lo(b)) : spot(q[0], 0)], n: [] }; const v = lo(q), e = spot(q[0], v, q[2]); c.o.push(e); c.n.push(spot(q[0], v + q[1], q[2]));
        /* the front has arrived at a corner and already leans into the next stretch */
        if (q[2] === head) { c.o.push(add(e, vec(A[Math.min(N - 1, head)]), q[1] * .95)); O.push(c); return O; } }
      else if (c) { c.o.push(zero(b, q)); O.push(c); c = null; } }
    if (c) { const q = R[R.length - 1]; c.o.push(spot(q[0], 0)); O.push(c); } return O; };
  const headAt = d => { let h = 0; for (let i = 1; i <= N; i++) if (born[i] <= d) h = i; return h; }, seed = () => { const l = U[1] * .5; return [shape([P[0], spot(l, 0), spot(l * 1.12, Math.max(4, W[1] * .55))].map(to))]; };
  const chip = Array.from({ length: p.chips }, (_, j) => { const i = Math.min(N - 1, 1 + (j * 2 + Math.floor(g(0, 2))) % Math.max(1, N - 1)); return { i, t: g(.12, .85), l: g(12, 30) * (j ? .7 : 1), v: W[i] * g(.14, .3) * p.chipSize / 100 }; });
  const chips = d => chip.filter(c => d >= mix(born[c.i], born[c.i + 1], c.t) + .4).map(c => { const u = mix(U[c.i], U[c.i + 1], c.t), k = p.chipSize / 100, pt = (du, v) => add(add(P[c.i], vec(A[c.i]), u - U[c.i] + du), vec(A[c.i] + side), v); return shape([pt(-c.l * .3 * k, -4), pt(c.l * k, c.v), pt(c.l * .45 * k, -4)].map(to)); });
  const bare = (d, back = 0) => { const h = headAt(d); if (!h) return d < born[0] ? [] : seed(); let R = nodes(d - back); if (h < N) R = R.filter(q => q[0] <= U[h] + .01); return pieces(R, h < N ? h : -9).map(c => [...c.o, ...c.n.reverse()]).filter(Q => Q.length > 2).map(Q => shape(Q.map(to))); };
  /* the light on each face: along the edge that stays, with a step at every fold, torn at its back end. It draws back to the front corner */
  const lit = S.segs.map((_, i) => ({ k: clamp(p.lightWide / 100 * (1 + (i % 2 ? -1 : 1) * p.facets / 100 * g(.35, .8)), .12, .95), tear: [g(14, 34), g(-6, 10), g(8, 24), g(-12, 2)].map(v => v * p.lightTear / 50), last: g(.5, .8) }));
  const light = d => { const h = headAt(d), out = []; if (!h) return bare(d);
    for (let i = 0; i < h; i++) { const q = lit[i], k0 = age(d, i + 1), l = U[i + 1] - U[i], a = k0 < .5 ? 0 : k0 < 1.5 ? .12 : mix(.3, q.last, ramp(1.5, 4, k0)), w = c => c === 0 || c === N ? 0 : Math.max(0, W[c] * left(age(d, c) - keep[c] * .8)), wa = w(i), wb = w(i + 1), k = q.k * mix(1, .7, ramp(1, 4, k0)), wm = mix(wa, wb, a) + (i === 0 || i === N - 1 ? 3 : 0);
      const at = (t, v) => { const u = mix(U[i], U[i + 1], t); return add(add(P[i], vec(A[i]), t * l), vec(A[i] + side), v + lo([u, wm, -1])); }, T = q.tear.map(v => v * Math.min(1, l / 110) / l), Q = [], cor = (c, v) => spot(U[c], v + lo([U[c], w(c), c]), c);
      if (a === 0 && i > 0) Q.push(cor(i, wa * k), cor(i, 0)); else Q.push(at(a + T[2], wm * k), at(a + T[3], wm * k * .72), at(a + T[0], wm * k * .5), at(a + T[1], wm * k * .3), at(a - T[2] * 1.6, 0));
      Q.push(cor(i + 1, 0)); if (i + 1 === h && h < N) Q.push(add(cor(h, 0), vec(A[h]), wb * .95 * Math.min(1, k * 1.15))); if (i + 1 < N) Q.push(cor(i + 1, wb * k)); out.push(shape(Q.map(to))); }
    return out; };
  /* flakes: left in the strip the edge has gone through. Now and then a big one, some medium, the rest small */
  const F = [], same = p.flakeMix / 100; for (let i = 0; i < N; i++) { const n = Math.round(p.scraps * (U[i + 1] - U[i]) / 100); for (let j = 0; j < n; j++) { const l = mix(j === 0 && i % 2 ? g(18, 26) : j < 2 ? g(8, 13) : g(3.2, 6), 11, same) * p.scrapSize / 100, t = (((j * 2 + 1) % (n | 1)) + g(.1, .9)) / (n | 1); F.push({ i, u: mix(U[i], U[i + 1], t), t, k: g(.3, .95), l, a: g(-.22, .22), fat: g(.13, .2), more: g(0, 3) }); } }
  const flakes = d => F.map(f => { const w = mix(W[f.i], W[f.i + 1], f.t), t = (d - mix(born[f.i], born[f.i + 1], f.t)) / slow * fast, out = Math.min(4, LEFT[when(f.k)]?.[0] ?? 4), k = (t - out) * 100 / p.scrapLife; if (t < out || w < 4) return null; const m = Math.floor(k / 2 + .01), z = 1 - m * .3 - Math.max(0, m - 1) * .1 + (f.l > 15 ? .1 : 0), l = f.l * z; if (z <= 0 || k > 4 + f.more + (f.l > 8 ? 1.5 : 0) || l < 1.6) return null;
    const c = add(add(P[f.i], vec(A[f.i]), f.u - U[f.i]), vec(A[f.i] + side), stay ? w * (1 - f.k) : w * f.k), e = vec(A[f.i] + f.a), n = vec(A[f.i] + f.a + side), r = l * f.fat, pt = (a, b) => add(add(c, e, l * a), n, r * b); return shape([pt(-.5, 0), pt(-.1, -.7), pt(.18, -.8), pt(.5, 0), pt(.1, .3), pt(-.2, .4)].map(to)); }).filter(Boolean);
  return { bare, light, chips, flakes, first: born[0] };
}

/* rolls the corners of a cut. n corners, turn all in all, sharper toward the front */
function roll(p, g, { n, long, turn, width, grow, from, sharpen, mixed, fat }) {
  const N = n + 1, un = 1 - mixed, peak = g(.55, .88), T = Array.from({ length: n }, (_, i) => mix(1, (i + 1) * 2 / (n + 1), sharpen) * g(1 - .38 * un, 1 + .38 * un)), all = T.reduce((a, b) => a + b, 0) || 1, turns = T.map(t => Math.min(150, turn * t / all) * RAD);
  const l = Array.from({ length: N }, (_, i) => { const t = N > 1 ? i / (N - 1) : .5; return mix(1, .42 + .95 * Math.exp(-(((t - peak) / .26) ** 2)), un) * g(1 - .32 * un, 1 + .32 * un); }), sum = l.reduce((a, b) => a + b, 0), len = l.map(q => q / sum * long);
  const segs = len.map((q, i) => [q, i ? turns[i - 1] : 0, 0]); let u = 0;
  for (let i = 0; i < n; i++) { u += len[i]; const t = u / long, w = width * (t < fat ? .2 + .8 * t / fat : Math.max(.16, 1 - ((t - fat) / (1 - fat)) ** 1.3)) * g(.92, 1.08), room = Math.min(len[i] * (i ? 1 : 1.4), len[i + 1]) * .8 / Math.max(.35, Math.tan(turns[i] / 2)); segs[i][2] = Math.min(w, room); }
  /* the front arrives at a corner in every drawing. More corners than drawings: several at once at the thin beginning, never more than the length asks for */
  const G = Math.min(grow, N + 1), born = [from]; let k = 0; for (let i = 1; i <= N; i++) { const rest = N - i, want = G <= 1 ? 0 : Math.max(1, G - 1 - rest); k = Math.max(k, want); born.push(from + k); }
  return { segs, born };
}

Studio.add({
  key: 'angle', name: 'Angular slash',
  view: [-215, -215, 215, 215],
  feet: -70,
  common: { angle: 10 },
  params: [
    { id: 'way', group: 'Force', name: 'Swing', pick: [['cw', 'Clockwise'], ['ccw', 'Against the clock']], def: 'cw' },
    { id: 'lean', group: 'Force', name: 'Turned into the swing', min: -90, max: 90, step: 5, def: 0, unit: '°', rnd: [-25, 25] },
    { id: 'ahead', group: 'Force', name: 'In front of the caster', min: -60, max: 120, step: 5, def: 0, unit: ' units', rnd: 0 },
    { id: 'tilt', group: 'Force', name: 'Lying flat', min: 0, max: 75, step: 5, def: 0, unit: '%', main: 1, help: '0 stands up facing you, 75 lies on the street', rnd: [0, 45] },
    { id: 'corners', group: 'Shape', name: 'Corners', min: 1, max: 7, step: 1, def: 4, main: 1, rnd: [2, 5] },
    { id: 'turn', group: 'Shape', name: 'Turn, all corners together', min: 20, max: 400, step: 5, def: 285, unit: '°', main: 1, help: 'Above 300 it winds inward', rnd: [110, 320] },
    { id: 'sharpen', group: 'Shape', name: 'Sharper toward the front', min: 0, max: 100, step: 5, def: 100, unit: '%', help: '0: every corner bends the same', rnd: [40, 100] },
    { id: 'length', group: 'Shape', name: 'Length of the path', min: 120, max: 1000, step: 10, def: 710, unit: ' units', main: 1, rnd: [360, 800] },
    { id: 'mix', group: 'Shape', name: 'Stretches all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 is long, medium and short', rnd: [0, 40] },
    { id: 'width', group: 'Shape', name: 'Thickness', min: 6, max: 130, step: 1, def: 68, unit: ' units', main: 1, rnd: [44, 84] },
    { id: 'fat', group: 'Shape', name: 'Fattest place', min: 15, max: 85, step: 1, def: 42, unit: '%', help: '0 is the tail, 100 is the front', rnd: [30, 65] },
    { id: 'nicks', group: 'Shape', name: 'Teeth in the inner edge', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [20, 80] },
    { id: 'chips', group: 'Shape', name: 'Chips in the outer edge', min: 0, max: 8, step: 1, def: 3, rnd: [0, 5] },
    { id: 'chipSize', group: 'Shape', name: 'Size of the chips', min: 30, max: 250, step: 10, def: 100, unit: '%', rnd: [70, 160] },
    { id: 'from', group: 'Breaking', name: 'Paint goes from', pick: [['inside', 'The inner edge'], ['outside', 'The outer edge'], ['both', 'Both edges']], def: 'inside' },
    { id: 'thinning', group: 'Breaking', name: 'How fast it thins', min: 40, max: 200, step: 5, def: 100, unit: '%', main: 1, rnd: [80, 130] },
    { id: 'tailFirst', group: 'Breaking', name: 'Tail goes first', min: 0, max: 100, step: 5, def: 40, unit: '%', rnd: [20, 80] },
    { id: 'uneven', group: 'Breaking', name: 'Corners go one by one', min: 0, max: 100, step: 5, def: 60, unit: '%', help: '0: all corners last the same', rnd: [30, 100] },
    { id: 'brittle', group: 'Breaking', name: 'Brittle', min: 0, max: 250, step: 10, def: 100, unit: '%', main: 1, help: '0 only thins, above 100 it snaps early into short splinters', rnd: [60, 180] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Flakes', min: 0, max: 20, step: 1, def: 7, main: 1, help: 'For every 100 units of the path', rnd: [3, 11] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Size of the flakes', min: 30, max: 300, step: 10, def: 100, unit: '%', rnd: [70, 160] },
    { id: 'flakeMix', group: 'Hooks and scraps', name: 'Flakes all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', rnd: [0, 30] },
    { id: 'scrapLife', group: 'Hooks and scraps', name: 'Flakes stay', min: 30, max: 250, step: 10, def: 100, unit: '%', rnd: [70, 150] },
    { id: 'second', group: 'Parts', name: 'A second cut', on: 1, def: 1, main: 1 },
    { id: 'secondAt', group: 'Parts', name: 'It starts in drawing', min: 1, max: 16, step: 1, def: 7, rnd: [3, 9] },
    { id: 'secondLong', group: 'Parts', name: 'Its length', min: 80, max: 600, step: 10, def: 320, unit: ' units', rnd: [200, 400] },
    { id: 'secondWide', group: 'Parts', name: 'Its thickness', min: 4, max: 90, step: 1, def: 34, unit: ' units', rnd: [16, 44] },
    { id: 'secondCorners', group: 'Parts', name: 'Its corners', min: 1, max: 4, step: 1, def: 2 },
    { id: 'secondTurn', group: 'Parts', name: 'Its turn', min: 0, max: 250, step: 5, def: 45, unit: '°', rnd: [20, 90] },
    { id: 'secondWay', group: 'Parts', name: 'It points', min: -180, max: 180, step: 5, def: -10, unit: '°', help: '0 is straight ahead', rnd: [-50, 50] },
    { id: 'secondOff', group: 'Parts', name: 'It sits ahead by', min: -100, max: 150, step: 5, def: 60, unit: ' units', rnd: [20, 80] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 8, step: 1, def: 5, main: 1, help: 'The front stops at a corner in each one, so never more than corners plus 2', rnd: [3, 5] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 5, max: 28, step: 1, def: 14, main: 1, help: 'The second cut may add some', rnd: [9, 17] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'lightWide', group: 'Tones and color', name: 'Width of the light', min: 10, max: 95, step: 5, def: 65, unit: '%', rnd: [40, 80] },
    { id: 'facets', group: 'Tones and color', name: 'Every face catches it differently', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [20, 90] },
    { id: 'lightTear', group: 'Tones and color', name: 'Torn end of the light', min: 0, max: 150, step: 5, def: 50, unit: '%', rnd: [30, 90] },
    { id: 'rim', group: 'Tones and color', name: 'Rim around the light', min: 0, max: 10, step: .5, def: 1.5, unit: ' units', rnd: [1, 3] },
    { id: 'darkWide', group: 'Tones and color', name: 'Dark strip that goes', min: 0, max: 200, step: 10, def: 100, unit: '%', rnd: [60, 130] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#ffd9e0' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#ff4a68' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#8f1f45' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#ff1f4f' }
  ],
  presets: [
    { name: 'Big', set: { seed: 2 } },
    { name: 'Small', set: { corners: 3, turn: 220, length: 350, width: 56, fat: 45, chips: 1, scraps: 6, grow: 4, n: 10, second: 0, seed: 10 } },
    { name: 'Ice', set: { corners: 5, turn: 200, sharpen: 30, length: 580, width: 84, fat: 55, nicks: 80, chips: 4, chipSize: 150, brittle: 150, scraps: 6, scrapSize: 160, second: 0, n: 15, facets: 90, seed: 4, light: '#f2fdff', mid: '#6fd0f2', dark: '#2b6d9c', glowCol: '#2aa4e0' } },
    { name: 'Quick cut', set: { corners: 2, turn: 95, length: 380, width: 50, fat: 55, grow: 3, n: 8, chips: 1, scraps: 4, second: 0, seed: 3, light: '#fffbe0', mid: '#ffb52e', dark: '#a3441a', glowCol: '#ff8a1c' } }
  ],
  make(p, g) {
    const way = p.way === 'cw' ? -1 : 1, flat = 1 - p.tilt / 100, c = Math.cos(p.a), s = Math.sin(p.a), to = ([x, y]) => { const X = x + p.ahead; return [X * c - y * s, (X * s + y * c) * flat]; };
    const big = roll(p, g, { n: p.corners, long: p.length, turn: p.turn, width: p.width, grow: p.grow, from: 0, sharpen: p.sharpen / 100, mixed: p.mix / 100, fat: p.fat / 100 }), last = big.born[big.born.length - 1];
    const cuts = [{ ...big, way, face: way * (90 - p.lean + g(-14, 14)) * RAD, at: [0, 0], slow: Math.max(.35, (p.n - last - 1) / 9 * (p.second ? 1 : 1.35)) }]; let n = p.n;
    if (p.second) { const at = p.secondAt - 1, two = roll(p, g, { n: p.secondCorners, long: p.secondLong, turn: p.secondTurn, width: p.secondWide, grow: Math.max(1, p.grow - 2), from: at, sharpen: .2, mixed: .5, fat: .3 }); cuts.push({ ...two, way, face: p.secondWay * -way * RAD, at: [p.secondOff, 0], slow: .7 * cuts[0].slow }); n = Math.max(n, at + 5 + Math.round(3 * cuts[0].slow)); }
    const R = cuts.map(q => ribbon(q, p, g, to));
    return { n, draw: d => { const L = [];
      for (const r of R) { if (d < r.first) continue; const b = r.bare(d), k = r.flakes(d); if (!b.length && !k.length) continue; const ch = r.chips(d), no = f => ch.length ? cut(f, any(ch)) : f, now = b.length ? no(any(b)) : null, paint = any([...(now ? [now] : []), ...k]);
        if (p.tones === 1) { L.push({ col: p.light, f: paint, glow: p.glowCol, slack: 4 }); continue; }
        if (p.tones > 2 && now && p.darkWide > 0) { const w = r.bare(d, .95 * p.darkWide / 100); if (w.length) L.push({ col: p.dark, f: no(any(w)), slack: 4 }); }
        L.push({ col: p.mid, f: paint, glow: p.glowCol, slack: 4 }); const lit = now ? r.light(d) : []; if (lit.length) { const f = any(lit); L.push({ col: p.light, f: (x, y) => Math.max(f(x, y), now(x, y) + p.rim), glow: p.glowCol, slack: 4 }); } }
      return L; } };
  }
});
}
