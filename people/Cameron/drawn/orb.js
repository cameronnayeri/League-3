'use strict';
/* An energy orb, after Sarkisov's GIF 28 and clip 89. Three acts:
   1. birth: crescents arrive one after another, each is eaten from its tail, and the orb jumps in size when one lands
   2. the middle: the ball never turns. Currents push in from the rim and are eaten from behind, arms leave in uneven beats
      (swell, one big arm, a medium and a small one elsewhere, quiet). Its last drawing fits its first, so it can go round for ever
   3. the burst: dents, bulges, lumps on necks with torn spikes between them, eaten from the middle until hooks are left */
{
const any0 = (L, x, y) => { let m = FAR; for (const f of L) { const v = f(x, y); if (v < m) m = v; } return m; };
const AT = (L, d) => L[clamp(Math.floor(d), 0, L.length - 1)], wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
/* a strip along a path q(t) -> [x, y], from t0 to t1, w wide at its fattest place. Edges are torn: they rise slowly and drop at once */
const strip = (q, t0, t1, w, { fat = .6, tail = 1.1, front = .55, teeth = [], push = 0, foot = 0, wide = 1 } = {}) => {
  if (t1 - t0 < .02 || w < .4) return null;
  const N = 22, A = [], B = [];
  for (let i = 0; i <= N; i++) { const u = i / N, t = mix(t0, t1, u), [x, y] = q(t), [X, Y] = q(t + .01), l = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / l, ny = (X - x) / l;
    let h = w * (u < fat ? mix(foot, 1, (u / fat) ** tail) : Math.max(0, 1 - ((u - fat) / (1 - fat)) ** 2) ** front), a = h, b = h;
    for (const [at, long, deep, side] of teeth) if (t >= at && t < at + long) { const k = deep * w * (1 - (t - at) / long) ** 1.5 * Math.min(1, h / w * 1.3); if (side > 0) a += k; else b += k; }
    a *= wide; b *= wide; A.push([x + nx * (a * (1 + push)), y + ny * (a * (1 + push))]); B.push([x - nx * (b * (1 - push)), y - ny * (b * (1 - push))]); }
  return boxed(poly([...A, ...B.reverse()]), [...A, ...B]); };
const tears = (g, n, deep) => Array.from({ length: n }, () => [g(.1, .85), g(.08, .2), deep * g(.4, 1.3), g() < .6 ? -1 : 1]);
const bitten = (f, B, k) => B.length ? (x, y) => { const v = f(x, y); if (v > 8) return v; let o = FAR; for (const b of B) o = smin(o, b(x, y), k); return Math.max(v, -o); } : f;

Studio.add({
  key: 'orb', holds: 1, name: 'Energy orb',
  view: [-190, -190, 190, 190],
  feet: -80,
  common: { angle: 100 },
  params: [
    { id: 'radius', group: 'Shape', name: 'Size of the ball', min: 14, max: 70, step: 1, def: 44, unit: ' units', main: 1, rnd: [26, 54] },
    { id: 'uneven', group: 'Shape', name: 'Uneven edge', min: 0, max: 100, step: 5, def: 40, unit: '%', rnd: [20, 70] },
    { id: 'currents', group: 'Inside', name: 'Currents inside', min: 0, max: 6, step: 1, def: 3, main: 1, rnd: [2, 4], help: 'Dark shapes that curl in from the edge and get eaten from behind' },
    { id: 'currentSize', group: 'Inside', name: 'Size of the currents', min: 40, max: 160, step: 5, def: 100, unit: '%', rnd: [75, 130] },
    { id: 'currentLong', group: 'Inside', name: 'Drawings a current lasts', min: 5, max: 20, step: 1, def: 10, rnd: [8, 13] },
    { id: 'core', group: 'Inside', name: 'White core', min: 0, max: 100, step: 5, def: 80, unit: '%', main: 1, rnd: [50, 90], help: 'It leans to where the next big arm will come out' },
    { id: 'streaks', group: 'Inside', name: 'Light streaks across it', min: 0, max: 6, step: 1, def: 2, rnd: [1, 4] },
    { id: 'beats', group: 'Arms', name: 'Big arms', min: 0, max: 5, step: 1, def: 2, main: 1, rnd: [1, 3], help: 'How often it swells and throws out an arm in the middle' },
    { id: 'after', group: 'Arms', name: 'Smaller arms after each', min: 0, max: 4, step: 1, def: 2, rnd: [1, 3] },
    { id: 'armLong', group: 'Arms', name: 'Length of the arms', min: 30, max: 300, step: 5, def: 165, unit: '%', main: 1, rnd: [80, 170] },
    { id: 'armWidth', group: 'Arms', name: 'Thickness of the arms', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'curl', group: 'Arms', name: 'Curl', min: 0, max: 200, step: 5, def: 100, unit: '%', help: '0 is straight out, 200 wraps around the ball', rnd: [50, 150] },
    { id: 'licks', group: 'Arms', name: 'Small flames on its edge', min: 0, max: 8, step: 1, def: 4, main: 1, rnd: [2, 6], help: 'About how many there are at any time' },
    { id: 'swell', group: 'Arms', name: 'Swell before an arm', min: 0, max: 40, step: 1, def: 12, unit: '%', rnd: [6, 20] },
    { id: 'streams', group: 'Birth', name: 'Crescents that feed it', min: 0, max: 6, step: 1, def: 3, main: 1, rnd: [1, 4] },
    { id: 'streamFar', group: 'Birth', name: 'How far they come from', min: 120, max: 380, step: 10, def: 260, unit: '%', rnd: [200, 320] },
    { id: 'streamWidth', group: 'Birth', name: 'Thickness of the crescents', min: 30, max: 200, step: 5, def: 100, unit: '%', rnd: [70, 140] },
    { id: 'lumps', group: 'Burst', name: 'Lumps', min: 0, max: 8, step: 1, def: 5, main: 1, rnd: [3, 6] },
    { id: 'lumpSize', group: 'Burst', name: 'Size of the lumps', min: 30, max: 180, step: 5, def: 100, unit: '%', rnd: [75, 130] },
    { id: 'mix', group: 'Burst', name: 'All the same size', min: 0, max: 100, step: 5, def: 0, unit: '%', help: '0 is one big one, some medium, the rest small', rnd: [0, 30] },
    { id: 'reach', group: 'Burst', name: 'How far it bursts', min: 50, max: 180, step: 5, def: 100, unit: '%', rnd: [75, 130] },
    { id: 'spikes', group: 'Burst', name: 'Spikes', min: 0, max: 8, step: 1, def: 4, rnd: [2, 6] },
    { id: 'spikeLong', group: 'Burst', name: 'Length of the spikes', min: 40, max: 180, step: 5, def: 100, unit: '%', rnd: [70, 130] },
    { id: 'biteStart', group: 'Burst', name: 'First bite in drawing', min: 2, max: 8, step: 1, def: 3, rnd: [3, 5] },
    { id: 'scraps', group: 'Hooks and scraps', name: 'Scraps', min: 0, max: 30, step: 1, def: 14, rnd: [6, 22] },
    { id: 'gap', group: 'Timing', name: 'Drawings between crescents', min: 2, max: 10, step: 1, def: 5, rnd: [3, 6] },
    { id: 'mid', group: 'Timing', name: 'Drawings in the middle', min: 8, max: 120, step: 1, def: 50, main: 1, rnd: [36, 60], help: 'The middle fits onto itself, so a game can hold it as long as it needs' },
    { id: 'burst', group: 'Timing', name: 'Drawings of the burst', min: 6, max: 30, step: 1, def: 17, rnd: [12, 20] },
    { id: 'only', group: 'Timing', name: 'Show only the middle', on: 1, def: 0, rnd: 0 },
    { id: 'tones', group: 'Tones and color', name: 'Tones', min: 1, max: 3, step: 1, def: 3, rnd: [2, 3] },
    { id: 'light', group: 'Tones and color', name: 'Lightest', color: 1, def: '#f1fff4' },
    { id: 'main', group: 'Tones and color', name: 'Ball', color: 1, def: '#6ff2cf' },
    { id: 'mid2', group: 'Tones and color', name: 'Currents and arms', color: 1, def: '#1fa9c2' },
    { id: 'dark', group: 'Tones and color', name: 'Shade', color: 1, def: '#176b98' },
    { id: 'smoke', group: 'Tones and color', name: 'Lumps', color: 1, def: '#5c97cc' },
    { id: 'smokeDark', group: 'Tones and color', name: 'Lumps, far side', color: 1, def: '#3a5c9c' },
    { id: 'glowCol', group: 'Tones and color', name: 'Glow color', color: 1, def: '#12b8a6' }
  ],
  presets: [
    { name: 'Big', set: {} },
    { name: 'Small', set: { radius: 25, streams: 1, streamFar: 300, currents: 2, streaks: 1, beats: 2, after: 1, armLong: 150, licks: 3, mid: 30, lumps: 4, spikes: 3, burst: 11, scraps: 6 } },
    { name: 'Arcane', set: { seed: 5, light: '#ffe4fb', main: '#ff9df0', mid2: '#a862f0', dark: '#7440b8', smoke: '#8089cf', smokeDark: '#474b86', glowCol: '#b23cf0' } },
    { name: 'Wild sun', set: { seed: 8, radius: 38, beats: 4, after: 3, armLong: 210, currents: 4, swell: 18, streams: 4, gap: 4, spikes: 6, lumps: 4, light: '#fff6c9', main: '#ffc23d', mid2: '#f0642a', dark: '#b0323a', smoke: '#7d3b52', smokeDark: '#4d2a45', glowCol: '#f0601a' } }
  ],
  make(p, g) {
    const R = p.radius, big = R / 44, web = R * .2;
    /* ---------- birth ---------- */
    const S = Array.from({ length: p.streams }, (_, i) => i), a1 = g(0, TAU), hand = g() < .5 ? 1 : -1, feed = S.map(i => {
      const a = a1 + i * g(1.9, 2.6), c = (g() < .75 ? hand : -hand), far = R * p.streamFar / 100 * (i === 1 ? 1 : g(.65, .9)), turn = c * g(1.7, 2.5), size = i === 1 || p.streams === 1 ? 1 : g(.6, .85);
      const q = t => { const r = mix(far, R * .3, clamp(t, 0, 1.05) ** 1.25), z = a + turn * t; return [Math.cos(z) * r, Math.sin(z) * r]; };
      return { at: i * p.gap + (i ? Math.round(g(-.6, .6)) : 0), q, w: R * .27 * size * p.streamWidth / 100, teeth: tears(g, 4, .8), push: -c * .3, notch: g(1, 900), side: g() < .5 ? 1 : -1, bits: Array.from({ length: 6 }, (_, j) => ({ t: g(.02, .75), o: g(-1.6, 1.6), l: R * (j === 0 ? .3 : j < 3 ? g(.13, .2) : g(.05, .09)), c: g(-.25, .25) })) };
    });
    const HEAD = [.2, .47, .72, .9, 1, 1, 1, 1, 1], TAIL = [0, .02, .08, .22, .42, .6, .76, .9, 1], THIN = [.55, .9, 1, 1, .9, .72, .5, .3, .1];
    const birth = p.streams ? (p.streams - 1) * p.gap + 9 : 4;
    const grown = d => { if (!p.streams) return AT([.35, .75, .95, 1], d); let r = 0; feed.forEach((s, i) => { const e = d - s.at - 3, one = 1 / p.streams; if (e >= 0) r += one * AT([.55, .9, 1.08, 1], e); }); return r ? Math.sqrt(r) * 1 : 0; };

    /* ---------- the middle: every event starts and ends inside it, only the currents go round ---------- */
    const M = p.mid, arms = [], arm = (at, a, k, kind) => { const c = g() < .75 ? hand : -hand, long = R * p.armLong / 100 * k * (kind ? 1.1 : 1), turn = c * p.curl / 100 * (kind ? g(.05, .2) : g(.9, 1.5)) * (k < .5 ? .7 : 1);
      const lift = g(.8, 1.35), q = t => { const r = R * .72 + (long + R * .28) * t ** lift, z = a + turn * t; return [Math.cos(z) * r, Math.sin(z) * r]; };
      arms.push({ at: Math.round(at), a, k, kind, q, c, w: R * (kind ? .15 : .4) * p.armWidth / 100 * Math.sqrt(k), teeth: tears(g, k > .8 ? 4 : 2, .7), seed: g(1, 900), slow: k > .8 ? 1 : 0, bits: Array.from({ length: k > .8 ? 6 : 3 }, (_, j) => ({ t: g(.3, .95), o: g(-1.4, 1.4), l: R * (j === 0 ? .26 : j < 3 ? .14 : .07) * g(.8, 1.2), c: g(-.25, .25) })) }); };
    const LK = [[0, .55, 1.1], [0, 1, 1.15], [.05, 1, 1], [.3, 1, .8], [.5, 1, .6], [.68, 1, .42], [.82, 1, .28]], ln = Math.max(1, Math.round(M / 7 * p.licks)), licks = p.licks ? Array.from({ length: ln }, (_, i) => { const s = i % 4 === 0 ? 1 : i % 4 === 2 ? g(.5, .65) : g(.25, .4), a = g(0, .9) + i * 2.4, c = g() < .8 ? hand : -hand, long = R * mix(.22, .62, s) * p.armLong / 150, turn = c * mix(.55, 1.15, s) * (.4 + .6 * p.curl / 100);
      return { at: Math.round(M * (i + g(-.4, .4)) / ln), w: R * mix(.12, .27, s), own: i % 4 !== 2, teeth: tears(g, 2, .45).map(t => [t[0] * .5, ...t.slice(1)]), c, q: t => { const l = R * .8 + (long + R * .2) * t ** 1.5, z = a + turn * t; return [Math.cos(z) * l, Math.sin(z) * l]; } }; }) : [];
    const slot = p.beats ? (M - 6) / p.beats : 0; let way = p.a + g(-.4, .4); const beats = [];
    for (let i = 0; i < p.beats; i++) { const room = Math.max(0, slot - 13), at = 2 + slot * i + g(0, room), k = i === 0 || g() < .4 ? 1 : g(.75, .9); beats.push(Math.round(at)); arm(at, way, k, 0);
      let z = way; for (let j = 0; j < p.after; j++) { z += (j % 2 ? -1 : 1) * g(1.7, 2.7); arm(Math.min(M - 9, at + 2 + j * g(1.6, 3.4)), z, j === 0 ? g(.5, .62) : g(.24, .4), g() < .35); } way += g(1.8, 3.4); }
    const LIFE = 9;
    /* swells before an arm, is smaller after it, then slowly back. In steps, never smooth */
    const breath = m => { let k = 1; for (const b of beats) { const e = m - b; k += p.swell / 100 * (e === -2 ? .45 : e === -1 ? 1 : e === 0 ? .6 : e >= 1 && e < 9 ? [-.35, -.75, -.7, -.5, -.35, -.2, -.1, -.05][e - 1] : 0); } return k; };
    const kn = Math.max(1, Math.round(M / Math.max(1, p.currentLong) * p.currents)), C = p.currents ? Array.from({ length: kn }, (_, i) => { const s = i % 3 === 0 ? 1 : i % 3 === 1 ? g(.62, .78) : g(.38, .52); return { at: Math.round(M * (i + g(-.25, .25)) / kn), a: a1 + i * 2.4 + g(-.5, .5), w: mix(.08, .235, s) * p.currentSize / 100, c: g() < .88 ? hand : -hand, seed: g(1, 900), teeth: tears(g, 3, .55) }; }).map(c => { const turn = c.c * mix(1.5, 2.7, Math.min(1, c.w / .235)), end = .5 - .5 * Math.min(.36, c.w); return { ...c, q: t => { const l = mix(1.1, end, clamp(t, 0, 1.05) ** 1.2), z = c.a + turn * t; return [Math.cos(z) * l, Math.sin(z) * l]; } }; }) : [];
    const kl = p.currentLong, CH = [.34, .72, .94, 1, 1, 1, 1, 1], CT = [0, 0, 0, .06, .16, .27, .38, .48], CW = [.75, 1, 1, .95, .78, .56, .34, .17], streak = Array.from({ length: p.streaks }, (_, i) => { const a = g(0, TAU), o = g(-.35, .35), bow = g(.3, .7) * (g() < .5 ? 1 : -1); return { at: Math.round((M - 8) * (i + g(.2, .8)) / p.streaks), w: R * (i ? g(.06, .1) : .13), teeth: tears(g, 2, .8), q: t => { const u = mix(-1.05, 1.05, t), v = o + bow * (1 - u * u); return [(Math.cos(a) * u - Math.sin(a) * v) * R, (Math.sin(a) * u + Math.cos(a) * v) * R]; } }; });

    /* ---------- the burst ---------- */
    const far = R * 1.95 * p.reach / 100, sz = sizes(p.lumps, p.mix / 100, g), order = sz.map((_, i) => i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0), share = TAU / Math.max(1, p.lumps);
    const J = sz.map((s, i) => { const a = p.a + order[i] * share + (i ? g(-.34, .34) : 0), r = R * .92 * p.lumpSize / 100 * s ** .62, l = far * (i ? mix(.55, 1.02, g()) * g(.9, 1.1) : 1), bow = g(-.22, .22), side = g() < .5 ? 1 : -1;
      return { a, r, l, bow, side, k: s, late: i < 2 ? 0 : i % 2, seed: g(1, 900), w: -side * g(.5, .85), sat: Array.from({ length: i ? 2 : 3 }, (_, j) => ({ a: (j - (i ? .5 : 1)) * 1.15 + g(-.25, .25), l: g(.66, .86), r: g(.36, .66), seed: g(1, 900) })), wob: [g(-1, 1), g(-1, 1), g(-1, 1)], cut: g(.7, 1.3) }; });
    const ks = sizes(p.spikes, 0, g), K = ks.map((s, i) => { const t = p.a + (order.length ? 0 : 0) + share * ((i % 2 ? -1 : 1) * (Math.floor(i / 2) + .5)) * (p.lumps ? 1 : .7) + g(-.18, .18); return { a: p.spikes > p.lumps && i >= p.lumps ? g(0, TAU) : t, l: far * 1.38 * p.spikeLong / 100 * (i ? mix(.55, 1, s) : 1), w: R * (i ? .3 : .4) * Math.sqrt(s), late: i === 0 ? 1 : i % 2, side: g() < .5 ? 1 : -1, bow: g(-.12, .12), z: [g(.3, .6), g(-.15, .2), g(.6, .9), g(.45, .8)] }; });
    const Z = Array.from({ length: p.scraps }, (_, i) => { const j = J.length ? J[i % J.length] : { a: g(0, TAU), l: far, r: R * .6 }, a = j.a + g(-.55, .55), r = j.l * g(.35, 1.2), z = a + g(-1.2, 1.2); return { x: Math.cos(a) * r, y: Math.sin(a) * r, z, l: R * (i < 2 ? .42 : i < 6 ? g(.2, .28) : g(.08, .13)), c: g(-.35, .35), at: g(3.5, 7), till: i < 5 ? g(.85, 1.05) : g(.55, .95) }; });
    const arcs = [0, 1].map(i => { const a = p.a + g(-2.5, 2.5), r = far * (i ? .5 : .62), c = g() < .5 ? 1 : -1; return { at: 3 + i * 2, w: R * (i ? .07 : .11), teeth: tears(g, 2, .8), q: t => { const z = a + c * 1.5 * t, m = r * (1 + .25 * t); return [Math.cos(z) * m * .8, Math.sin(z) * m]; } }; });

    const mid0 = p.only ? 0 : birth, end0 = mid0 + M, n = p.only ? M : end0 + p.burst, rim = [0, 1, 2, 3, 4, 5].map(() => g(0, TAU)), full = 11;
    const scrap = (q, b, k) => { const [x, y] = q(b.t), [X, Y] = q(b.t + .02), l = Math.hypot(X - x, Y - y) || 1, u = (X - x) / l, v = (Y - y) / l, o = b.o * R * .14, h = b.l * .5 * (.6 + .4 * k); return line(leaf(x - v * o - u * h, y + u * o - v * h, x - v * o + u * h, y + u * o + v * h, b.l * .2 * k, { curl: b.c })); };

    const draw = d => {
      const L = [], back = [], hot = [], m = d - mid0, b = d - end0, act = b >= 0 && !p.only ? 3 : m >= 0 ? 2 : 1, bits = [];
      const lay = (col, f, shine = 1) => f && L.push({ col, f, glow: shine ? p.glowCol : undefined, slack: R * .3 });
      /* arriving crescents. They live on into the middle */
      if (!p.only) for (const s of feed) { const e = d - s.at; if (e < 0) continue;
        if (e < 9) { const f = strip(s.q, TAIL[e], HEAD[e], s.w * THIN[e], { teeth: s.teeth, push: s.push }); if (f) { const [x, y] = s.q(TAIL[e] + (e < 2 ? -.02 : .03)), B = e > 0 ? [round(x, y, s.w * (e < 3 ? .7 : 1) * 1.05, { seed: s.notch, nicks: 2, deep: .15 })] : []; if (e > 2) { const [X, Y] = s.q(mix(TAIL[e], HEAD[e], .38)), [U, V] = s.q(mix(TAIL[e], HEAD[e], .38) + .02), l = Math.hypot(U - X, V - Y) || 1; B.push(round(X - (V - Y) / l * s.w * s.side, Y + (U - X) / l * s.w * s.side, s.w * .3 * (e - 1) ** .7, { seed: s.notch + 7, nicks: 2, deep: .15 })); }
          back.push(bitten(f, B, 3)); const t0 = mix(TAIL[e], HEAD[e], e < 2 ? .16 : .3), t1 = mix(TAIL[e], HEAD[e], .95), h = strip(s.q, t0, t1, s.w * THIN[e] * .56, { teeth: s.teeth, push: s.push * 2.1, fat: .5 }); if (h) hot.push(bitten(h, B, 3)); } }
        s.bits.forEach((z, j) => { let w = TAIL.findIndex(t => t > z.t); if (w < 0) w = 8; const o = e - w; if (o >= 0 && o < 6) bits.push([scrap(s.q, z, [1, .95, .8, .6, .4, .2][o]), j % 2]); }); }
      /* arms: full in 3 drawings, then they come off at the root and are only taken away */
      const kick = []; if (act === 2) for (const a of arms) { const e = m - a.at; if (e < -1 || e >= LIFE) continue; if (e === -1) { kick.push([a.a, a.k * .16]); continue; }
        const h = (a.slow ? [.42, .8, 1, 1, 1, 1, 1, 1, 1] : [.5, 1, 1, 1, 1, 1, 1, 1, 1])[e], t = (a.slow ? [0, 0, 0, .2, .36, .52, .66, .79, .9] : [0, 0, .24, .44, .6, .74, .86, 1, 1])[e], w = a.w * (a.slow ? [1.05, 1.1, 1, .86, .72, .58, .44, .3, .2] : [1, .95, .8, .64, .46, .3, .2, 0, 0])[e], on = t === 0;
        const f = strip(a.q, t, h, w, { teeth: a.teeth, fat: on ? .12 : .4, foot: on ? .95 : 0, tail: .8, front: on ? 1.25 : 1, push: a.c * .15 }); if (f) { let F = f, H = strip(a.q, on ? .12 : mix(t, h, .16), mix(t, h, .86), w * .5, { teeth: a.teeth, fat: .3, front: 1.1, push: -a.c * .35, foot: .1 });
          if (!on) { const [x, y] = a.q(t + .02), [X, Y] = a.q(mix(t, h, .45)), z = Math.atan2(Y, X) + Math.PI / 2 * (a.seed % 2 < 1 ? 1 : -1), r = a.w * (a.slow ? [0, 0, 0, .5, .8, .95, 1, 1, 1] : [0, 0, .5, .8, .9, .9, .9, .9, .9])[e], B = [round(x, y, a.w * .72, { seed: a.seed, nicks: 2, deep: .15 }), round(X + Math.cos(z) * a.w * 1.05, Y + Math.sin(z) * a.w * 1.05, r, { seed: a.seed + 3, nicks: 2, deep: .15 })]; F = bitten(F, B, 3); if (H) H = bitten(H, B, 3); }
          (on ? kick : []).push([a.a, a.k * .1, F]); if (!on) back.push(F); if (H) hot.push(H); }
        a.bits.forEach((z, j) => { const o = e - (a.slow ? 3 : 2) - Math.floor(z.t * 3); if (o >= 0 && o < 6) bits.push([scrap(a.q, z, [1, .95, .8, .6, .4, .2][o]), j % 2]); }); }

      /* the ball */
      const size = act === 1 ? grown(d) : act === 2 ? breath(m) * (m < 2 && !p.only ? 1 : 1) : 1, r = R * size; let ball = null;
      if (size > 0 && (act < 3 || b < 2)) {
        const h = Math.floor((act === 2 ? m : d) / 2) % Math.max(1, Math.floor(M / 2)), un = p.uneven / 100, z = dice(p.seed * 31 + h), o1 = rim[0] + z(-.5, .5), o2 = rim[1] + z(-.6, .6), bump = kick;
        const base = (x, y) => { const l = Math.hypot(x, y); if (l > r * 1.8) return l - r * 1.3; const t = Math.atan2(y, x); let k = 1 + un * (.045 * Math.sin(2 * t + o1) + .035 * Math.abs(Math.sin(1.5 * t + o2)) - .02); for (const [a, v] of bump) { const q = Math.abs(wrap(t - a)); if (q < .6) k += v * (1 - q / .6) ** 2; } return l - r * k; };
        ball = base; if (act === 3) { const D = J.map((j, i) => { const next = j.a + share / 2 * (i % 2 ? 1 : -1); return round(Math.cos(next) * r * (b ? 1.12 : 1.25), Math.sin(next) * r * (b ? 1.12 : 1.25), r * (b ? .46 : .4) * j.cut, { seed: j.seed, nicks: 1 }); }), P = J.map(j => round(Math.cos(j.a) * r * (b ? .78 : .42), Math.sin(j.a) * r * (b ? .78 : .42), r * mix(.42, .68, Math.sqrt(j.k)), { seed: j.seed + 1, nicks: 2, deep: .12 })); const u = melt([base, ...P], r * .12); ball = D.length ? bitten(u, D, r * .12) : u; }
        if (act < 3) { const own = []; for (const k of licks) { const now = act === 2 ? m : d - birth, e = ((now - k.at) % M + M) % M; if (e > 6 || (!p.only && now - e < -4 && now < 7) || size < .9) continue; const [t0, t1, w] = LK[e], f = strip(k.q, t0, t1, k.w * w, { teeth: k.teeth, fat: t0 ? .4 : .1, foot: t0 ? 0 : 1, tail: .8, front: 1.3, push: k.c * .15 }); if (f) (k.own ? own : back).push(f); }
          if (own.length) { const f = ball, k = R * .12; ball = (x, y) => { let v = f(x, y); if (v > -k) for (const o of own) v = smin(v, o(x, y), k); return v; }; } }
        const on = kick.filter(k => k[2]).map(k => k[2]); if (on.length) { const f = ball; back.push((x, y) => { let v = f(x, y) + r * .015; for (const a of on) v = smin(v, a(x, y), web * 1.5); return v; }); }
        const dark = []; if (act < 3 || b === 0) for (const c of C) { const e = (((act === 1 ? d - birth : act === 3 ? M + b : m) - c.at) % M + M) % M; if (e >= kl) continue; const k = e / (kl - 1) * 7, i = Math.min(6, Math.floor(k)), o = k - i, v = T => mix(T[i], T[i + 1], o), t0 = v(CT), q = t => { const [x, y] = c.q(t); return [x * r, y * r]; }, w = c.w * r * v(CW), D = strip(q, t0, v(CH), w, { teeth: c.teeth, fat: k < 2.5 ? .15 : .35, foot: k < 2.5 ? 1 : 0, tail: .7, front: 1.5, push: c.c * .2 }); if (!D) continue; const [x, y] = q(t0 + .03); dark.push(k < 2.5 ? D : bitten(D, [round(x, y, w * .8, { seed: c.seed, nicks: 2, deep: .15 })], 2)); }
        L.ball = ball; L.dark = dark; L.r = r;
        if (p.core && (act < 3 || b === 0)) { let lx = -.13 * r, ly = .17 * r; if (act === 2) beats.forEach((t, i) => { const e = m - t, k = e >= -4 && e < 3 ? [.1, .2, .3, .36, .4, .3, .12][e + 4] : 0, a = arms.find(q => q.at === t && q.slow); if (a && k) { lx = mix(lx, Math.cos(a.a) * .4 * r, k * 2.5); ly = mix(ly, Math.sin(a.a) * .4 * r, k * 2.5); } }); const w = dice(p.seed * 57 + h); L.core = round(lx + w(-.05, .05) * r, ly + w(-.05, .05) * r, r * p.core / 100, { seed: p.seed * 3 + h, nicks: 4, deep: .13, uneven: .05 }); }
      }
      const flame = back.length ? any(back) : null, glare = hot.length ? any(hot) : null;
      /* the lumps, back to front: smoke, spikes, light */
      if (act === 3 && b > 0) {
        const D = 2 + (b - 2) * (full + 1) / Math.max(1, p.burst - 3), late = b < 2 ? b : D, st = p.biteStart, smoke = [], near = [], keep = [];
        const hold = late > 9 ? 9 + Math.floor((late - 9) / 2) * 2 : late;
        for (const j of J) { const e = Math.max(0, late - j.late * .7), k = e < 1 ? .4 : e < 2 ? mix(.55, .78, e - 1) : e < 3 ? mix(.88, 1, e - 2) : 1 + Math.min(.06, (e - 3) * .012), l = j.l * k, rr = j.r * (e < 2 ? mix(.6, .82, e / 2) : e < 3 ? .95 : 1), ux = Math.cos(j.a), uy = Math.sin(j.a), cx = ux * l, cy = uy * l;
          const q = ramp(st - .6 + j.late * .4, st + 7, hold), head = [round(cx, cy, rr, { s: 1.08, rot: j.a, seed: j.seed, nicks: 3, deep: .1 }), ...j.sat.map(t => round(cx + Math.cos(j.a + t.a) * rr * t.l, cy + Math.sin(j.a + t.a) * rr * t.l, rr * t.r, { seed: t.seed, nicks: 2, deep: .1 }))];
          const neck = t => [ux * l * t - uy * j.bow * l * Math.sin(t * Math.PI) * .7, uy * l * t + ux * j.bow * l * Math.sin(t * Math.PI) * .7];
          if (q < 1) { const nw = rr * (e < 3 ? .72 : mix(.62, .2, q ** .5)), N = line(along(10, t => { const [x, y] = neck(t * .95); return [x, y, nw * mix(.3, 1, t)]; })), whole = melt([...head, N], rr * .16); const B = [];
            if (q > 0) { const f = 1 - (1 - q) ** 1.7, o = mix(1.55, .22, f) * rr; B.push(round(cx - Math.cos(j.a + j.w) * o, cy - Math.sin(j.a + j.w) * o, rr * mix(.4, 1.24, f), { seed: j.seed + 9, nicks: 3, deep: .12 })); const z = j.a + j.side * 1.7, o2 = mix(1.5, .75, f) * rr; B.push(round(cx + Math.cos(z) * o2, cy + Math.sin(z) * o2, rr * mix(.25, .8, f) * j.cut, { seed: j.seed + 11, nicks: 2, deep: .12 })); if (j.r > R * .5) { const y2 = j.a - j.side * .75, f2 = ramp(.25, 1, q); if (f2 > 0) B.push(round(cx + Math.cos(y2) * rr * 1.75, cy + Math.sin(y2) * rr * 1.75, rr * mix(.2, 1, f2), { seed: j.seed + 12, nicks: 2, deep: .12 })); }
              B.push(round(0, 0, far * mix(.16, .42, f), { seed: j.seed + 13, nicks: 3, deep: .2 })); }
            const less = Math.max(0, q - .55) * rr * .3, body = bitten(whole, B, rr * .2), out = (x, y) => body(x, y) + less; smoke.push(out);
            const c2 = l * (e < 2 ? 1.2 : .98), lit = any([round(cx - ux * rr * .34, cy - uy * rr * .34 - rr * .05, rr * .92, { seed: j.seed + 20, nicks: 4, deep: .12 }), ...j.sat.slice(1).map(t => round(cx + Math.cos(j.a + t.a) * rr * t.l * .72, cy + Math.sin(j.a + t.a) * rr * t.l * .72, rr * t.r * .8, { seed: t.seed + 2, nicks: 2, deep: .12 })), N]); near.push((x, y) => Math.max(out(x, y) + 1.2 * (q > 0 ? 1 : 0), lit(x, y))); }
          /* what lasts: a crooked neck that lay inside from the start */
          if (late >= st) { const th = R * mix(.12, .06, ramp(st, 10, hold)) * Math.sqrt(j.k) * 1.15, tz = j.a + j.w * 2.3, tx = cx + Math.cos(tz) * rr * .74, ty = cy + Math.sin(tz) * rr * .74, P = soft(along(5, t => { const T = mix(.22, 1, t), [X, Y] = neck(T), z = T ** 3, x = X + (tx - cx) * z, y = Y + (ty - cy) * z, o = (t === 0 || t === 1 ? 0 : j.wob[Math.round(t * 5) % 3]) * R * .11; return [x - uy * o, y + ux * o, (t === 0 ? 0 : 1) * th * (Math.round(t * 5) % 2 ? .55 : 1.25) - R * .085 * ramp(5.5, 11.5, hold)]; }), 5); keep.push(line(P)); } }
        const sm = smoke.length ? any(smoke) : null, kp = keep.length ? any(keep) : null; const sp = [];
        for (const s of K) { const e = Math.floor(late - s.late * .8), i = Math.max(0, e - 1); if (e < 0 || i > 6) continue; const o = [.5, .86, 1, 1.05, 1.07, 1.08, 1.08][i] * s.l, t = [0, .04, .16, .42, .62, .76, .86][i], w = s.w * [.8, 1.1, 1, .85, .6, .38, .22][i], c = Math.cos(s.a), v = Math.sin(s.a), P = (u, h) => { const H = h * w + s.bow * s.l * u * u; return [c * u * o - v * H, v * u * o + c * H]; }, z = s.z, q = u => .07 + .93 * u;
          const pts = [[t, 0, .02], [mix(t, .7, .55), -.42 * q(1), 0], [.74, -1, 0], [.8, -.5, .05], [1, -z[1], .06], [.84, z[1] * .5 + .1, 0], [.9, z[2], .05], [mix(t, .66, .8), .55, 0]].map(([u, h, k]) => [...P(Math.max(t, u), h), k]); let f = ink(pts); if (i > 2) { const [x, y] = P(mix(t, 1, .45), s.side * 1.5); f = cut(f, round(x, y, s.w * (1 + i * .12), { seed: s.l, nicks: 2, deep: .12 })); } sp.push(f); }
        const li = []; for (const s of arcs) { const e = b - s.at; if (e < 0 || e > 3) continue; const f = strip(s.q, [0, .15, .5, .75][e], [.7, 1, 1, 1][e], s.w * [1, 1, .7, .4][e], { teeth: s.teeth, fat: .6 }); if (f) li.push(f); }
        const zz = []; for (const s of Z) { const k = hold < s.at ? 0 : ramp((full + 1.5) * s.till + 1.5, (full + 1.5) * s.till - 3.5, hold); if (k <= .08) continue; const c = Math.cos(s.z) * s.l * .5, v = Math.sin(s.z) * s.l * .5; zz.push(line(leaf(s.x - c, s.y - v, s.x + c, s.y + v, s.l * .2 * k, { curl: s.c }))); }
        if (p.tones > 1) { lay(p.smokeDark, sm, 0); if (near.length) lay(b < 3 ? p.mid2 : p.smoke, any(near), b < 3);  } else lay(p.main, sm);
        if (kp) lay(p.tones > 1 ? p.smoke : p.main, kp, 0); if (zz.length) lay(p.tones > 1 ? p.smoke : p.main, any(zz), 0);
        if (sp.length) lay(p.main, any(sp)); if (li.length) lay(p.light, any(li));
      }
      const A = bits.filter(z => z[1]).map(z => z[0]), B = bits.filter(z => !z[1]).map(z => z[0]);
      const list = []; const put = (col, f) => f && list.push({ col, f, glow: p.glowCol, slack: R * .3 });
      if (p.tones < 2) { put(p.main, flame); if (A.length + B.length) put(p.main, any([...A, ...B])); put(p.main, L.ball); return [...L, ...list]; }
      put(p.mid2, flame); if (B.length) put(p.mid2, any(B)); if (A.length) put(p.light, any(A));
      if (L.ball) { const f = L.ball, q = L.r; put(p.main, f); if (L.core && p.tones > 1) { const c = L.core; put(p.light, (x, y) => Math.max(f(x, y) + q * .1, c(x, y), L.dark.length ? q * .075 - any0(L.dark, x, y) : -1)); } if (L.dark.length) { const D = any(L.dark), i = (x, y) => Math.max(f(x, y) + .4, D(x, y)); put(p.mid2, i); if (p.tones > 2) { const u = q * .13; put(p.dark, (x, y) => { const v = i(x, y); return v > 0 ? v : Math.max(v, -Math.max(f(x - u * .5, y - u), D(x - u, y - u * .8))); }); } } }
      put(p.light, glare);
      if (act === 2) { const s = []; for (const k of streak) { const e = m - k.at; if (e < 0 || e > 4) continue; const f = strip(k.q, [0, 0, .2, .5, .78][e], [.5, 1, 1, 1, 1][e], k.w * [.9, 1.1, .85, .6, .35][e], { teeth: k.teeth, fat: .55 }); if (f) s.push(f); } if (s.length) put(p.light, any(s)); }
      return [...L, ...list];
    };
    return { n, draw, loop: p.only ? [0, M - 1] : [mid0, end0 - 1] };
  }
});
}

/* the two that bake.js puts on sheets for the game: preset Big and preset Small. orb.loop: the drawings that go round for as long as it stays */
const ORB = [1, 0].map(i => Studio.make('orb', GENS.orb.presets[i].set));
function orb(d, { big } = {}) { return ORB[big ? 1 : 0].draw(d); }
