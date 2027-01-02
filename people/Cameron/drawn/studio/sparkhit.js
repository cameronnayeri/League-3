'use strict';
/* Spark hit: metal on metal. After Space Dandy 23, Kill la Kill 7 and clip 96, with the timing of Sarkisov's GIFs.
   Sparks are thrown in a few bundles. While they are fast they are one solid mass: a point where the metal met, a far edge torn into tips of very different length.
   Then the gaps between them run back to the contact and every spark is alone. Its tip stays about where it was, the rest catches up with it: long, short, dot. A long one snaps into a string of dashes.
   A spark never leaves its path, and in every drawing it is drawn again with another length and thickness */
{
const RAD = Math.PI / 180;
/* how much of a spark is left behind its tip, by drawings since it was full */
const LEFT = [1, .62, .36, .2, .11, .07, .05], left = k => { if (k <= 0) return 1; const i = Math.min(LEFT.length - 2, Math.floor(k)); return Math.max(.03, mix(LEFT[i], LEFT[i + 1], Math.min(1, k - i))); };

/* one shower out of the point (0, 0). o: a its direction, R its reach, count sparks in groups bundles, at the drawing it starts in */
function shower(p, g, o) {
  o.dot = o.dot || Math.min(2.1, p.width * .45);
  const S = o.spread * RAD, mixed = p.mix / 100, para = p.para / 100, grow = o.grow, B = [], K = [];
  /* the bundles: uneven steps across the fan. The one with the long spark sits near the middle, never quite in it. The outer ones are short, or the whole thing looks like a wing */
  const m = Math.max(1, Math.min(o.groups, o.count)), step = Array.from({ length: m }, () => g(.55, 1.45)), all = step.reduce((a, b) => a + b, 0), main = m < 3 ? 0 : clamp(Math.round((m - 1) / 2 + (g() < .5 ? -.6 : .6)), 0, m - 1), side = g() < .5 ? -1 : 1; let u = 0;
  const reach = sizes(m, mixed, g).map(k => .3 + .7 * k), rest = reach.slice(1).sort(() => g() - .5); for (let i = 0; i < m; i++) { const t = m === 1 ? 0 : (u + step[i] / 2) / all - .5; u += step[i]; B.push({ th: t * S * side, w: step[i] / all * S * (1 - p.gaps / 100), r: i === main ? 1 : (rest.pop() ?? 1) * (o.loose ? 1 : mix(1.4, .75, Math.abs(t) * 2)), n: 0 }); }
  for (let i = 0; i < o.count; i++) { let b = B[main]; if (i) { const best = B.map(q => (q.n + 1) / (q.w + .05) * g(.7, 1.3)); b = B[best.indexOf(Math.min(...best))]; } b.n++; }
  B.forEach((b, j) => { for (let i = 0; i < b.n; i++) { const t = b.n === 1 ? 0 : i / (b.n - 1) - .5, first = j === main && i === Math.floor(b.n / 2), k = first ? 1 : b.r * mix(i % 2 ? g(.5, .78) : g(.72, .98), .9, mixed);
    K.push({ b: j, th: o.a + b.th + t * b.w * (1 - para) + g(-.04, .04), off: t * b.w * para * .62 * b.r * o.R + g(-.5, .5) * p.width * .6, r: o.R * k, w: p.width * mix(.55 + .6 * k * k, .9, mixed) * g(.75, 1.25) * o.fat, curl: g(-1, 1) * p.curl / 100 * .35, late: first ? 0 : g(-.5, .9) * p.uneven / 60, first, drop: g(.5, 1.4), sd: Math.floor(g(1, 9000)),
      /* where a long one snaps: dashes of very different length with gaps between, counted from the tip back */
      cuts: (() => { const L = []; let x = 1; const lens = [g(.24, .36), g(.08, .12), g(.16, .24), g(.05, .08)], turned = g() < .4; if (turned) [lens[0], lens[2]] = [lens[2], lens[0]]; for (const l of lens) { if (x - l < .06) break; L.push([x - l, x]); x -= l + g(.05, .15); } return L; })() }); } });
  const place = q => q.th + (q.off || 0) / (o.R * .6); K.sort((a, b) => place(a) - place(b));
  const G = p.gravity / 100 * .3;
  /* a place on the path of a spark, s from 0 (contact) to 1 (tip) and a bit on. The later the more it has fallen */
  const on = (q, s, fall = 0) => { const l = s * q.r, h = (q.off || 0) * (1 - Math.exp(-Math.max(0, l) / o.R * 5)), c = Math.cos(q.th), z = Math.sin(q.th), e = h + q.curl * s * s * q.r; return [c * l - z * e, z * l + c * e - G * s * s * q.r * (q.r / 130) - fall]; };
  const tip = t => t < 0 ? 0 : t < grow - 1 ? 1 - (1 - (t + 1) / grow) ** 1.9 : 1 + .11 * p.fly / 50 * (1 - Math.exp(-(t - grow + 1) / 1.6));
  /* one dash from a to b on the path: thin behind, thickest near the front, a short point */
  const dash = (q, a, b, w, fall, slim = .1) => { w = Math.min(w, Math.max(1, q.r * (b - a) * slim)); const n = q.r * (b - a) > 26 ? 7 : 4, P = []; for (let i = 0; i <= n; i++) { const s = i / n, [x, y] = on(q, mix(a, b, s), fall); P.push([x, y, w * (s < .65 ? .25 + .75 * (s / .65) ** .8 : 1 - .8 * ((s - .65) / .35) ** 1.5)]); } return line(P); };
  return d => { const t = d - o.at, hot = [], mid = [], cold = []; if (t < 0) return { hot, mid, cold };
    const x = dice(p.seed * 131 + d * 17 + o.at * 7 + 5), k = (t - grow + 1) * p.fast / 100, life = 1 + p.stay2 / 100 * 5.5;
    const tips = K.map(q => tip(t) * (t < grow ? x(.93, 1.06) : 1));
    K.forEach((q, i) => { const old = k + q.late; let b = tips[i]; const fall = Math.max(0, old - 2.6) ** 1.5 * 3.2 * q.drop * p.gravity / 50, w = q.w * x(.86, 1.14), long = q.r > o.R * .5 && (q.first || q.sd % 3) && p.snap > 0, end = life * (q.first ? (o.keep ? 99 : 1.05) : .2 + .8 * dice(q.sd)() ** (p.few / 30)); if (old > end) return;
      const box = old < 2.2 - p.cool / 100 * 1.2 ? hot : old < 4.6 - p.cool / 100 * 2 ? mid : cold;
      if (k <= .01) { if (o.loose) return void hot.push(dash(q, b * dice(q.sd + 2)(.4, .72), b, w * .55)); /* some have already lost their tip */ if (!q.first && dice(q.sd + 9)() < p.torn / 100) { const m = b * dice(q.sd + 4)(.62, .8); hot.push(dash(q, 0, m, w), dash(q, m + b * .09, b * 1.12, w * .75)); } else hot.push(dash(q, 0, b, w)); return; }
      if (long && old > 1.3 - p.snap / 100) { /* the string: the back dashes go first, each gets shorter from behind */
        const thinner = Math.max(.32, 1 - Math.max(0, old - 1) * .17); let some = 0; q.cuts.forEach(([a, z], j) => { const gone = 1.6 + (q.cuts.length - j) * .62 + dice(q.sd + j * 3)() * 1.1, len = (z - a) * Math.min(1, left(old - .7) * 1.35); if (old > gone || len * q.r < 1.2) return; some++; const e = b * z; box.push(dash(q, e - len, e, Math.max(o.dot * .8, w * thinner * (j ? .85 : 1)), fall * (.6 + .4 * j))); });
        if (some) return; }
      const l = left(old) * (long ? .8 : 1), wide = Math.max(o.dot, w * Math.max(.4, 1 - Math.max(0, old) * .11)), len = Math.max(l, wide * 1.6 / q.r); box.push(dash(q, Math.max(o.loose ? .45 : 0, b - len), b, wide, fall, .3)); });
    /* the mass: everything between the sparks, as far out as the gaps have not reached yet */
    const cap = (l, v) => { const m = l * v, c = o.R * (t < grow ? .52 : .3) * p.mass / 60 * (t < grow ? tip(t) : 1); return m > c ? c + (m - c) * .22 : m; }, deep = t < grow ? mix(.86, .78, t / grow) : [.4, .16][Math.round(k) - 1] || 0;
    if (deep > 0 && K.length > 1 && p.mass > 0) { const P = [[0, 0]], M = p.mass / 60;
      const run = [K]; if (t >= grow) { run.length = 0; let c = [K[0]]; for (let i = 1; i < K.length; i++) if (K[i].b !== K[i - 1].b) { run.push(c); c = [K[i]]; } else c.push(K[i]); run.push(c); }
      for (const c of run) { const Q = [[0, 0, 0]]; c.forEach((q, i) => { const r = tips[K.indexOf(q)], v = Math.min(.95, deep * M * (t < grow ? 1 : 1.5)), n = c[i + 1]; if (i === 0) { const e = on({ ...q, th: q.th - .05 }, cap(q.r, r * v) * .8 / q.r); Q.push([...e, 0]); } Q.push([...on(q, Math.min(r * .97, cap(q.r, r * v) * 1.2 / q.r)), .03]);
          if (n) { const s = cap(Math.min(q.r * r, n.r * tips[K.indexOf(n)]), v) * x(.8, 1.12) * (q.b !== n.b ? 1 - p.gaps / 130 : 1), h = { ...q, th: (q.th + n.th) / 2 + x(-.02, .02), off: ((q.off || 0) + (n.off || 0)) / 2, r: s, curl: 0 }; Q.push([...on(h, 1), .03]); } else Q.push([...on({ ...q, th: q.th + .05 }, cap(q.r, r * v) * .8 / q.r), 0]); }); hot.push(ink(Q)); } }
    return { hot, mid, cold }; };
}

Studio.add({
  key: 'sparkhit', name: 'Spark hit',
  view: [-215, -215, 215, 215],
  common: { angle: 35 },
  params: [
    { id: 'reach', group: 'Force', name: 'Longest spark', min: 40, max: 260, step: 5, def: 130, unit: ' units', main: 1, rnd: [90, 200] },
    { id: 'spread', group: 'Force', name: 'Width of the fan', min: 10, max: 300, step: 5, def: 95, unit: '°', main: 1, help: 'Narrow is a grinder, wide is a clash', rnd: [50, 150] },
    { id: 'gravity', group: 'Force', name: 'Falling', min: 0, max: 150, step: 5, def: 40, unit: '%', help: 'Sparks bend to the street and the dots drop', rnd: [10, 80] },
    { id: 'lumps', group: 'Shape', name: 'Sparks', min: 1, max: 60, step: 1, def: 17, main: 1, rnd: [10, 32] },
    { id: 'groups', group: 'Shape', name: 'Bundles', min: 1, max: 10, step: 1, def: 5, main: 1, help: 'Sparks fly in groups that point almost the same way', rnd: [3, 7] },
    { id: 'para', group: 'Shape', name: 'Sparks of a bundle side by side', min: 0, max: 100, step: 5, def: 75, unit: '%', help: '0: they spread out like a brush', rnd: [40, 100] },
    { id: 'gaps', group: 'Shape', name: 'Space between bundles', min: 0, max: 90, step: 5, def: 50, unit: '%', rnd: [30, 65] },
    { id: 'mix', group: 'Shape', name: 'Sparks all alike', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 is one very long, some medium, many short', rnd: [0, 30] },
    { id: 'width', group: 'Shape', name: 'Thickness', min: 1, max: 16, step: .5, def: 4, unit: ' units', main: 1, rnd: [3, 6] },
    { id: 'curl', group: 'Shape', name: 'Bent paths', min: 0, max: 200, step: 5, def: 40, unit: '%', rnd: [10, 90] },
    { id: 'mass', group: 'Shape', name: 'Solid mass at the start', min: 0, max: 100, step: 5, def: 60, unit: '%', main: 1, help: '0: single sparks from the first drawing', rnd: [40, 80] },
    { id: 'torn', group: 'Breaking', name: 'Tips already loose at the start', min: 0, max: 100, step: 5, def: 35, unit: '%', rnd: [10, 70] },
    { id: 'snap', group: 'Breaking', name: 'Long ones snap into dashes', min: 0, max: 100, step: 5, def: 50, unit: '%', help: '0: never, 100: at once', rnd: [30, 100] },
    { id: 'few', group: 'Breaking', name: 'Most go out early', min: 10, max: 150, step: 5, def: 60, unit: '%', main: 1, rnd: [30, 90] },
    { id: 'uneven', group: 'Breaking', name: 'Sparks go one by one', min: 0, max: 100, step: 5, def: 60, unit: '%', rnd: [30, 100] },
    { id: 'fly', group: 'Breaking', name: 'Dashes fly on', min: 0, max: 200, step: 5, def: 60, unit: '%', help: 'How far they get after the hit is full', rnd: [30, 110] },
    { id: 'back', group: 'Parts', name: 'Sparks thrown back', min: 0, max: 14, step: 1, def: 3, rnd: [0, 6] },
    { id: 'backLong', group: 'Parts', name: 'Their length', min: 10, max: 100, step: 5, def: 40, unit: '%', rnd: [25, 60] },
    { id: 'fine', group: 'Parts', name: 'Fine red sparks', min: 0, max: 50, step: 1, def: 10, rnd: [0, 24] },
    { id: 'second', group: 'Parts', name: 'A second shower', on: 1, def: 0, main: 1 },
    { id: 'secondAt', group: 'Parts', name: 'It starts in drawing', min: 2, max: 12, step: 1, def: 4, rnd: [3, 6] },
    { id: 'secondLong', group: 'Parts', name: 'Its reach', min: 20, max: 120, step: 5, def: 62, unit: '%', rnd: [45, 85] },
    { id: 'secondWay', group: 'Parts', name: 'It is turned by', min: -180, max: 180, step: 5, def: 40, unit: '°', rnd: [-60, 60] },
    { id: 'grow', group: 'Timing', name: 'Drawings until full', min: 1, max: 5, step: 1, def: 2, main: 1, rnd: [1, 3] },
    { id: 'n', group: 'Timing', name: 'All drawings', min: 4, max: 26, step: 1, def: 10, main: 1, help: 'Everything after the hit is spread over these', rnd: [8, 15] },
    { id: 'stay2', group: 'Timing', name: 'Dots stay', min: 10, max: 100, step: 5, def: 100, unit: '%', rnd: [60, 100] },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'cool', group: 'Tones and color', name: 'Cools down early', min: 0, max: 100, step: 5, def: 50, unit: '%', rnd: [20, 80] },
    { id: 'rim', group: 'Tones and color', name: 'Rim around the light', min: 0, max: 6, step: .1, def: 1.5, unit: ' units', rnd: [.8, 2.4] },
    { id: 'light', group: 'Tones and color', name: 'Hot tone', color: 1, def: '#fff8cf' },
    { id: 'mid', group: 'Tones and color', name: 'Middle tone', color: 1, def: '#ffc021' },
    { id: 'dark', group: 'Tones and color', name: 'Cold tone', color: 1, def: '#f2602a' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#ff8a1c' }
  ],
  presets: [
    { name: 'Small', set: { n: 9, seed: 8 } },
    { name: 'Big', set: { reach: 190, spread: 120, lumps: 30, groups: 7, width: 5.5, back: 5, fine: 18, second: 1, n: 14 } },
    { name: 'Clash of blades', set: { reach: 165, spread: 215, lumps: 26, groups: 6, gaps: 60, width: 4.5, back: 2, fine: 14, n: 12, seed: 4 } },
    { name: 'Grinder', set: { reach: 200, spread: 38, lumps: 24, groups: 4, gaps: 30, para: 60, width: 3, gravity: 85, back: 1, fine: 16, torn: 60, n: 12, seed: 2 } },
    { name: 'Cold steel', set: { reach: 140, spread: 80, lumps: 12, groups: 4, width: 4.5, back: 2, fine: 0, n: 9, seed: 5, light: '#ffffff', mid: '#9fdcff', dark: '#4f86c9', glowCol: '#3f9cf0' } }
  ],
  make(p, g) {
    /* everything after the hit is spread over the drawings that are left */
    const q = { ...p, fast: 100 * 6.6 / Math.max(1, p.n - p.grow - (p.second ? 1.5 : 0)) }, W = [];
    W.push(shower(q, g, { a: p.a, R: p.reach, spread: p.spread, count: p.lumps, groups: p.groups, grow: p.grow, at: 0, fat: 1, keep: 1 }));
    if (p.back) W.push(shower({ ...q, mass: 0 }, g, { a: p.a + Math.PI + g(-.3, .3), R: p.reach * p.backLong / 100, spread: Math.min(230, 330 - p.spread), count: p.back, groups: Math.ceil(p.back * .6), grow: Math.min(p.grow, 2), at: 0, fat: .7, loose: 1 }));
    if (p.fine) W.push(((f) => d => { const l = f(d); return { hot: [], mid: [], cold: [...l.hot, ...l.mid, ...l.cold] }; })(shower({ ...q, mass: 0, width: Math.max(1.4, p.width * .34), snap: 0, uneven: 100, mix: 20, few: 60 }, g, { a: p.a + g(-.2, .2), R: p.reach * .72, spread: Math.min(300, p.spread * 1.7), count: p.fine, groups: Math.max(2, Math.ceil(p.fine / 3)), grow: p.grow, at: 1, fat: 1, dot: 1.1 })));
    if (p.second) W.push(shower(q, g, { a: p.a + p.secondWay * RAD, R: p.reach * p.secondLong / 100, spread: p.spread * .6, count: Math.max(3, Math.round(p.lumps * .4)), groups: Math.max(2, Math.round(p.groups * .5)), grow: Math.max(1, p.grow - 1), at: p.secondAt - 1, fat: .85 }));
    return { n: p.n, draw: d => { const A = W.map(f => f(d)), all = k => A.flatMap(l => l[k]), hot = all('hot'), mid = all('mid'), cold = all('cold'), L = [], put = (F, col) => F.length && L.push({ col, f: any(F), glow: p.glowCol, slack: 3 });
      if (p.tones === 1) { put([...hot, ...mid, ...cold], p.light); return L; }
      put(cold, p.tones > 2 ? p.dark : p.mid); put([...hot, ...mid], p.mid);
      if (hot.length) { const f = any(hot); L.push({ col: p.light, f: (x, y) => f(x, y) + p.rim, glow: p.glowCol, slack: 3 }); }
      return L; } };
  }
});
}
