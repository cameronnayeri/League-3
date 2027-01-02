'use strict';
/* A star flash, after Sarkisov's GIFs 5, 12 and 29. Every bright drawing is another star around the same point: a long blade,
   a wide star that is already hollow, a tall one. Nothing turns or grows. Then the middle is gone and the spikes stay where
   they were, as bent slivers that break from the middle out, with a few loose chips.
   A star is a list of spikes. Its outline goes from valley to tip to valley, both edges bend in and carry barbs that point to the tip */
{
Studio.add({
  key: 'star', name: 'Star flash',
  view: [-190, -190, 190, 190],
  common: { angle: 60, glow: 125, glowNear: 7, glowFar: 32 },
  params: [
    { id: 'stars', group: 'Shape', name: 'Stars after each other', min: 1, max: 4, step: 1, def: 3, main: 1, help: 'Each one is a single drawing' },
    { id: 'turn', group: 'Force', name: 'Next star points away by', min: 0, max: 90, step: 5, def: 60, unit: '°', help: '0 keeps every star on the same line', rnd: [30, 80] },
    { id: 'reach', group: 'Shape', name: 'Longest spike', min: 50, max: 170, step: 5, def: 150, unit: ' units', main: 1, rnd: [110, 160] },
    { id: 'tail', group: 'Shape', name: 'Spike on the other side', min: 10, max: 100, step: 5, def: 75, unit: '%', main: 1, help: 'Compared with the longest', rnd: [25, 95] },
    { id: 'spikes', group: 'Shape', name: 'Shorter spikes', min: 1, max: 9, step: 1, def: 5, main: 1, rnd: [2, 7] },
    { id: 'spikeLong', group: 'Shape', name: 'Length of the shorter ones', min: 15, max: 100, step: 5, def: 45, unit: '%', rnd: [30, 65] },
    { id: 'mix', group: 'Shape', name: 'Shorter ones all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 is one medium and the rest stubs', rnd: [0, 40] },
    { id: 'width', group: 'Shape', name: 'Thickness', min: 30, max: 220, step: 5, def: 100, unit: '%', main: 1, rnd: [70, 150] },
    { id: 'nicks', group: 'Shape', name: 'Barbs on the edges', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [25, 85] },
    { id: 'fork', group: 'Shape', name: 'Split tips', min: 0, max: 100, step: 5, def: 40, unit: '%', rnd: [0, 70] },
    { id: 'hollow', group: 'Bites', name: 'Hole in the middle star', min: 0, max: 200, step: 5, def: 100, unit: '%', help: 'Every star but the first and the last is hollow', rnd: [50, 140] },
    { id: 'hooks', group: 'Hooks and scraps', name: 'Spikes that stay as slivers', min: 0, max: 8, step: 1, def: 4, main: 1, rnd: [3, 6] },
    { id: 'hookWidth', group: 'Hooks and scraps', name: 'Width of the slivers', min: 30, max: 250, step: 5, def: 100, unit: '%', rnd: [70, 150] },
    { id: 'hookBend', group: 'Hooks and scraps', name: 'Bend of the slivers', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [25, 80] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Loose chips', min: 0, max: 24, step: 1, def: 11, main: 1, rnd: [5, 16] },
    { id: 'scrapSize', group: 'Hooks and scraps', name: 'Size of the chips', min: 20, max: 250, step: 5, def: 100, unit: '%', rnd: [70, 150] },
    { id: 'spread', group: 'Hooks and scraps', name: 'Chips reach out to', min: 20, max: 100, step: 5, def: 55, unit: '%', rnd: [45, 80] },
    { id: 'seedling', group: 'Parts', name: 'Tiny star first', on: 1, def: 0 },
    { id: 'after', group: 'Parts', name: 'Dark trace of the last star', on: 1, def: 1 },
    { id: 'streak', group: 'Parts', name: 'Long line of light', on: 1, def: 0 },
    { id: 'streakAngle', group: 'Parts', name: 'Line points to', min: 0, max: 175, step: 5, def: 0, unit: '°', rnd: 0 },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 6, max: 20, step: 1, def: 9, main: 1, rnd: [7, 12] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 2, rnd: [1, 3] },
    { id: 'rim', group: 'Tones and color', name: 'Colored tips', min: 0, max: 100, step: 5, def: 40, unit: '%', rnd: [20, 70] },
    { id: 'light', group: 'Tones and color', name: 'Light tone', color: 1, def: '#f4fcff' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#8fd0ff' },
    { id: 'dark', group: 'Tones and color', name: 'Dark tone', color: 1, def: '#2f6fd6' },
    { id: 'traceCol', group: 'Tones and color', name: 'Dark trace', color: 1, def: '#10141d' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#2f74ff' }
  ],
  presets: [
    { name: 'Big', set: { seed: 2 } },
    { name: 'Small', set: { stars: 1, seedling: 1, reach: 110, tail: 45, spikes: 4, spikeLong: 60, hooks: 3, scraps: 6, n: 7, after: 0, width: 110 } },
    { name: 'Ember', set: { stars: 1, seedling: 1, angle: 260, reach: 135, tail: 35, spikes: 4, spikeLong: 75, mix: 50, width: 125, nicks: 40, fork: 0, hooks: 5, hookWidth: 130, scraps: 7, n: 9, after: 0, tones: 1, seed: 2, light: '#ffa84d', mid: '#ff7a33', dark: '#c23a1c', glowCol: '#ff5a1a' } },
    { name: 'Glint', set: { stars: 2, seedling: 1, angle: 65, turn: 20, reach: 105, tail: 85, spikes: 5, spikeLong: 60, width: 130, hollow: 0, hooks: 2, scraps: 4, n: 7, after: 0, streak: 1, seed: 5, light: '#fbffc4', mid: '#dcf26a', dark: '#8fae2a', glowCol: '#9bc21c' } }
  ],
  make(p, g) {
    const S = p.stars, first = p.seedling ? 1 : 0, last = Math.min(p.n - 2, first + S - 1), R = p.reach, C0 = R * .17 * p.width / 100, T = p.turn * Math.PI / 180, lean = g() < .5 ? -1 : 1;
    const dir = (a, r) => [Math.cos(a) * r, Math.sin(a) * r], q2 = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
    /* one star. long: 1 = full reach. bold: how much of the shorter spikes it has */
    const star = (axis, long, bold, body = 1) => {
      const L = R * long, C = C0 * body, N = [{ a: axis, l: L, k: 1 }, { a: axis + Math.PI + g(-.22, .22), l: L * p.tail / 100 * g(.88, 1.05), k: .8 }], big = sizes(p.spikes, p.mix / 100, g), flip = g() < .5 ? 0 : 1, per = [0, 0];
      big.forEach((_, i) => per[(i + flip) % 2]++); const seen = [0, 0], place = big.map((_, i) => { const s = (i + flip) % 2, j = seen[s]++; return axis + s * Math.PI + .42 + (Math.PI - .84) * clamp((j + .5 + g(-.42, .42)) / per[s]); });
      big.forEach((k, i) => N.push({ a: place[i], l: Math.max(C * 1.25, L * p.spikeLong / 100 * k * bold * g(.85, 1.15)), k: .2 + .6 * k }));
      N.forEach(s => { s.a = (s.a % TAU + TAU) % TAU; s.c = g(.8, 1.15); s.bend = g(-.05, .05); s.split = s.l > C * 2.2 && g() * 100 < p.fork ? { r: g(.6, .78), d: g(.07, .14) * (g() < .5 ? -1 : 1), l: g(.82, .97) } : 0; });
      N.sort((a, b) => a.a - b.a);
      const V = N.map((s, i) => { const e = N[(i + 1) % N.length], gap = ((e.a - s.a) % TAU + TAU) % TAU, w = clamp(.5 + (s.k - e.k) * .25, .3, .7); return { a: s.a + gap * w, r: C * g(.5, 1.1) * (gap > 2 ? .8 : 1) }; });
      /* barbs: where on the edge, how long, how far out. Few big, more small */
      const barbs = l => { const B = []; let n = p.nicks / 100 * clamp(l / R * 5, .4, 3.4); while (g() < n) { B.push([g(.16, .74), (g() < .35 ? g(.1, .17) : g(.04, .08)), g(.12, .3)]); n--; } return B.sort((a, b) => a[0] - b[0]); };
      N.forEach(s => { s.b = [barbs(s.l), barbs(s.l)]; s.in = [barbs(s.l), barbs(s.l)]; });
      /* the outline. k: spike length, c: size of the middle, inner: the other set of barbs, so the light is a drawing of its own */
      const outline = (k, c, inner) => { const P = []; N.forEach((s, i) => {
          const l = Math.max(s.l * k, C * c * .9), tip = dir(s.a + s.bend, l), side = (v, m) => {
            const A = dir(v.a, v.r * c), n = [-Math.sin(s.a) * m, Math.cos(s.a) * m], w = C * c * .4 * s.c * (.4 + s.k * .6), b = dir(s.a, C * .55 + Math.max(s.l, C * .9) * .2), ctl = [b[0] + n[0] * w, b[1] + n[1] * w], O = [], bs = inner ? s.in[m > 0 ? 1 : 0] : s.b[m > 0 ? 1 : 0]; let skip = 0;
            for (let j = 0; j < 9; j++) { const t = j / 9, x = bs.find(z => z[0] >= t && z[0] < t + 1 / 9); if (t >= skip) O.push(q2(A, ctl, tip, t)); if (x && x[0] >= skip) { const h = x[1] * l, at = q2(A, ctl, tip, x[0]), to = q2(A, ctl, tip, Math.min(1, x[0] + .05)), e = Math.hypot(to[0] - at[0], to[1] - at[1]) || 1, ux = (to[0] - at[0]) / e, uy = (to[1] - at[1]) / e; O.push(at, [at[0] + (ux + n[0] * x[2] * 1.3) * h, at[1] + (uy + n[1] * x[2] * 1.3) * h]); skip = x[0] + .07; O.push(q2(A, ctl, tip, skip)); } }
            return O; };
          P.push(...side(V[(i + N.length - 1) % N.length], -1), tip);
          if (s.split && !inner) { const m = Math.sign(s.split.d); const f = dir(s.a + s.split.d, l * s.split.l), v = dir(s.a + s.split.d * .3, l * s.split.r), far = z => Math.hypot(z[0], z[1]) > l * s.split.r * .82; if (m < 0) { P.pop(); while (P.length > 1 && far(P[P.length - 1])) P.pop(); P.push(f, v, tip); P.push(...side(V[i], 1).reverse()); } else P.push(v, f, ...side(V[i], 1).reverse().filter((z, q) => !far(z))); return; }
          P.push(...side(V[i], 1).reverse()); }); return P; };
      const O = outline(1, 1, 0), I = outline(mix(.98, .45, p.rim / 100), 1.12, 1), M = outline(mix(1, .75, p.rim / 100), 1.1, 1);
      return { N, L, axis, all: boxed(poly(O), O), mid: boxed(poly(M), M), light: boxed(poly(I), I) };
    };
    /* where each star points: the first along the force, the next away from it, the third nearly across the second */
    const off = [0, 1, -.5, .45], axis = i => p.a + lean * off[i] * T + (i ? g(-.12, .12) : 0), A = Array.from({ length: S }, (_, i) => star(axis(i), S === 1 ? 1 : i === 0 ? .94 : i === S - 1 ? .86 : 1, i === 0 && S > 1 ? .55 : i && i < S - 1 ? 1.15 : 1, i && i < S - 1 ? 1.25 : 1)), tiny = first ? star(p.a, .34, .8, .42) : 0;
    const C = C0;
    /* the ragged hole. Bigger than the valleys, so the star falls apart into its spikes */
    const hole = A.map((s, i) => { if (!p.hollow || i === 0 || i === S - 1) return 0; const r = C * 1.15 * p.hollow / 100, m = 10, c = dir(g(0, TAU), C * g(.3, .5)), P = Array.from({ length: m }, (_, j) => { const d = dir((j + g(-.3, .3)) / m * TAU, r * (g() < .35 ? g(1.2, 1.6) : g(.6, 1.05))); return [d[0] + c[0], d[1] + c[1], g(-.03, .1)]; }); return ink(P); });
    /* what the last star leaves: its longest spikes, bent, each with its own life */
    const end = A[S - 1], stay = [...end.N].sort((a, b) => b.l - a.l).slice(0, p.hooks), all = p.n - last - 1, Q = stay.map((s, i) => {
      const big = i < 2 ? 1 : g(.45, .7), w = Math.min(C * .36, s.l * .1) * p.hookWidth / 100 * big, side = i % 2 ? lean : -lean;
      return { s, w, from: i < 2 ? .04 : g(.2, .45), side, bow: side * s.l * .34 * p.hookBend / 100 * g(.7, 1.2), fat: g(.66, .8), life: i === 0 ? 1.08 : i === 1 ? .8 : g(.45, .75), fork: g() < .7 ? g(.75, .9) : 0, gap: g(.32, .5), notch: g(.45, .75) };
    });
    const sliver = (h, k) => { /* k: 0 fresh, 1 gone. The thin end near the middle goes first */
      k **= .68; const { s } = h, lo = mix(h.from, .88, k ** 1.7), hi = mix(.99, .97, k), n = 18, fresh = 1 - k, u = dir(s.a, 1), v = [-u[1], u[0]], P1 = [], P2 = [];
      const at = t => { const r = s.l * t, o = h.bow * 4 * t * (1 - t) * (.6 + t * .4) - h.bow * .1; return [u[0] * r + v[0] * o, u[1] * r + v[1] * o]; };
      for (let j = 0; j <= n; j++) { const e = j / n, t = mix(lo, hi, e), c = at(t), z = at(t + .01), a = Math.atan2(z[1] - c[1], z[0] - c[0]), m = [-Math.sin(a), Math.cos(a)], x = t < h.fat ? (Math.max(0, (t - lo) / (h.fat - lo || 1)) ** 2.7) : Math.max(0, (hi - t) / (hi - h.fat || 1)) ** 1.05, w = Math.max(j && j < n ? .75 : 0, h.w * clamp(x) * fresh ** .75), i = h.side;
        P1.push([c[0] + m[0] * w, c[1] + m[1] * w]); P2.push([c[0] - m[0] * w, c[1] - m[1] * w]);
        if (h.fork && t > h.fat && t < h.fat + (hi - lo) / n + 1e-6 && k < .55) { const L = i > 0 ? P1 : P2, y = s.l * .11 * fresh, sg = i > 0 ? 1 : -1; L.push([c[0] + Math.cos(a) * y + m[0] * sg * (w + y * .5), c[1] + Math.sin(a) * y + m[1] * sg * (w + y * .5)], [c[0] + Math.cos(a) * y * .35 + m[0] * sg * w * .45, c[1] + Math.sin(a) * y * .35 + m[1] * sg * w * .45]); } }
      const all = [...P2, ...P1.reverse()], f = boxed(poly(all), all); if (k < .5) return f; const c = at(mix(lo, hi, h.gap)); return cut(f, round(c[0], c[1], h.w * .6 + s.l * .06 * k, { seed: h.notch * 99 }));
    };
    /* loose chips: angular, pointed outward, one or two big ones. They hang where the hollow star was */
    const heaps = [g(0, TAU)]; heaps.push(heaps[0] + g(1.7, 2.8), heaps[0] - g(1.2, 2)); const cs = sizes(p.scraps, 0, g).map((k, i) => i > 2 ? k * g(.6, 1.2) : k), chips = cs.map((k, i) => { const a = g() < .2 ? g(0, TAU) : heaps[i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2] + g(-.62, .62), r = R * p.spread / 100 * g(.45, 1.05), l = R * .125 * (k ** .8) * p.scrapSize / 100, t = a + g(-.6, .6), w = l * g(.16, .34); return { a: t, x: dir(a, r)[0], y: dir(a, r)[1], l, w, s: g() < .5 ? 1 : -1, b: g(.1, .5), hook: g() < .35 ? g(.15, .42) : 0, at: Math.max(first, last - (S > 1 ? g() < .7 ? 0 : -1 : -1)), end: last + 1 + (!p.hooks && !i ? all + .6 : all * mix(g(.12, .5), .8, k * .7)) }; });
    const chip = (c, k) => { const u = dir(c.a, 1), v = [-u[1] * c.s, u[0] * c.s], m = 1 - k, q = (a, b) => [c.x + u[0] * a * c.l + v[0] * b * c.w * m, c.y + u[1] * a * c.l + v[1] * b * c.w * m]; if (c.hook) { const h = c.hook * c.l / c.w / m; return line(soft([[...q(-1 + k * .8, 0), .15], [...q(-.3, h * .7), c.w * .45 * m], [...q(.35, h * .55), c.w * .8 * m], [...q(1.05, -h * .5), .1]], 4)); } return ink([q(-1 + k * .6, 1.5 * c.b), q(-.1, -1), q(1, .2), q(.15, .25), q(.05, 1.5)]); };
    const trace = (s, k) => any(s.N.filter(x => x.l > R * .45).map(x => { const a = dir(x.a, x.l * mix(.42, .7, k)), b = dir(x.a + x.bend, x.l * 1.04); return line(leaf(a[0], a[1], b[0], b[1], C * .15 * (1 - k * .5), { at: .3 })); }));
    return { n: p.hooks || p.scraps ? p.n : last + 1, draw: d => {
      const i = d - first, L = [], pieces = d >= first ? chips.filter(c => d >= c.at && d < c.end).map(c => chip(c, .85 * ramp(c.at, c.end, d))) : [];
      if (p.after) { const s = A[Math.min(i, S) - 1], t = A[Math.min(i, S) - 2]; if (i > 0 && i < S) L.push({ col: p.traceCol, f: trace(s, 0) }); if (t && i <= S) L.push({ col: p.traceCol, f: trace(t, .8) }); }
      const lay = (o, m, l) => { if (p.tones > 2) L.push({ col: p.dark, f: o, glow: p.glowCol, slack: 6 }); if (p.tones > 1) L.push({ col: p.mid, f: p.tones > 2 ? m : o, glow: p.glowCol, slack: 6 }); L.push({ col: p.light, f: p.tones > 1 ? l : o, glow: p.glowCol, slack: 6 }); };
      if (p.streak && d <= last + 1) { const k = d < first ? .55 : d <= last ? 1 : .35, a = p.streakAngle * Math.PI / 180, z = dir(a, 175 * Math.min(1, .75 + k * .25)); const w = C * .16 * k, y = [z[0] * .5, z[1] * .5]; L.push({ glow: p.glowCol, f: line(leaf(-z[0], -z[1], z[0], z[1], w + .5, { at: .47 })) }, { col: p.mid, glow: p.mid, f: line(leaf(-y[0] * 1.1, -y[1] * 1.1, y[0], y[1], w * .5, { at: .5 })) }); }
      const s = d < first ? tiny : i < S ? A[i] : 0;
      if (s) { const h = d >= first && hole[i], x = f => { const b = h ? cut(f, h) : f; return pieces.length ? any([b, ...pieces]) : b; }; const out = x(s.all), body = x => pieces.length ? any([x, ...pieces]) : x, within = f => { const b = h ? cut(f, (X, Y) => h(X, Y)) : f; return body((X, Y) => Math.max(b(X, Y), out(X, Y) + .2)); }; lay(out, within(s.mid), within(s.light)); return L; }
      const t = d - last - 1, F = Q.map(h => { const k = ramp(-.6, all * h.life, t); return k < 1 ? sliver(h, k) : 0; }).filter(Boolean).concat(pieces); if (!F.length) return L;
      const f = any(F), rim = mix(0, 1, p.rim / 100) * (.6 + t * .5); lay(f, (X, Y) => f(X, Y) + rim * .5, (X, Y) => f(X, Y) + rim); return L;
    } };
  }
});
}
