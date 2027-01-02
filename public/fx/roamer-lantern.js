'use strict';
/* The lantern of Roamer's second kit (E), in style 2: a dark paper lantern with ribs of light and a flame of ghost light in it, in the colors of his Q.
   The ribs, the loop of wire and the way it swings from that loop are after the lanterns in Rainbow Parade (Sakugabooru 225882). New in every picture of the game, from the time alone.
     RoamerLantern(D).draw(x, y, z, k, t, go)   every picture. x, y, z: its middle. k: how big, 0 to 1. t: seconds since it was thrown. go: 0 whole to 1 gone */
window.RoamerLantern = D => {
  const { STAND, TAU, mix, clamp, dice } = D, DARK = '#140626', LINE = '#b88aff', GLOW = '#8f5cff', PALE = '#f3e8ff', HIGH = 31 /* half its height */, WIDE = 27;
  const leafy = f => Math.max(0, Math.sin(Math.PI * f)) ** .7, belly = v => WIDE * (.5 + .5 * Math.sqrt(Math.max(0, 1 - v * v)) ** 1.15) * (1 - .07 * v); // a little heavier below
  function draw(x, y, z, k, t, go) { const K = D.kit(); if (!K || k < .05 || go >= 1) return;
    const A = K.air, C = [x, y, z], b = STAND, swing = .13 * Math.sin(t * 2.7) + .05 * Math.sin(t * 6.1 + 1), c = Math.cos(swing), n = Math.sin(swing), TOP = HIGH + 22, at = (u, v) => [k * (u * c - (v - TOP) * -n), k * (TOP + u * n + (v - TOP) * c)]; // it hangs from the loop, so that stays where it is
    const strip = (layer, P, color, alpha = 1) => A.strip(layer, C, b, P.map(([u, v, w]) => [...at(u, v), w * k, w * k]), color, alpha), flick = (m, s) => m * (.6 * Math.sin(t * 31 + s * 2.1) + .4 * Math.sin(t * 47 + s * 5)); // the flame never stands still
    A.round(0, C, b, 105 * k * (1 + .05 * Math.sin(t * 9)) * (1 - go * .6), GLOW, .5 * (1 - go), 1, .45);
    if (go > 0) { /* it bursts: ribs and splinters fly apart, thinner and thinner, the light goes up in a few wisps */
      const f = 1 - (1 - go) ** 2.2, h = dice(11); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + h(-.25, .25), r = mix(12, h(38, 92), f), l = h(7, 24) * (1 - .3 * go), w = h(1.6, 4.6) * (1 - go) ** .7, turn = a + h(-.9, .9) + go * h(-2, 2), px = Math.cos(a) * r, py = Math.sin(a) * r - 26 * go * go, q = h(-.25, .25); strip(i % 3 ? 5 : 4, [-1, -.3, .35, 1].map((s, j) => [px + Math.cos(turn) * l * s - Math.sin(turn) * l * q * (j % 3 ? 1 : 0), py + Math.sin(turn) * l * s + Math.cos(turn) * l * q * (j % 3 ? 1 : 0), [0, w, w * .75, 0][j]]), i % 3 ? (i % 2 ? LINE : PALE) : DARK); }
      return; }
    /* the paper, dark, with light coming through round the flame */
    const rows = Array.from({ length: 13 }, (_, i) => i / 6 - 1); strip(1, rows.map(v => [0, v * HIGH, belly(v)]), DARK, .93);
    const lean = 4 * Math.sin(t * 5.3), lit = (h, w, up, j) => Array.from({ length: 15 }, (_, i) => { const f = i / 14, v = -22 + h * f; return [lean * f * f + Math.sin(t * 17 + f * 5 + j) * 4.5 * f, v, w * 1.95 * f ** .5 * (1 - f) ** up * (1 + .13 * Math.sin(f * 8 + t * 13 + j))]; });
    strip(2, lit(48 + flick(3, 0), 18.5, .95, 0), GLOW, .95); strip(3, lit(37 + flick(4, 1), 11, 1.05, 2), LINE); strip(4, lit(25 + flick(4, 2), 5.4, 1.1, 4), PALE);
    /* the ribs run round it and bow down, darker where the light is behind them. Uneven, some do not go all the way */
    [[-.7, -.95, .8], [-.4, -1, 1], [-.08, -.8, 1], [.24, -1, .7], [.55, -.9, .95]].forEach(([v, from, to], i) => { const w = belly(v), bow = 5.2 + 1.5 * v, P = (m, s0, s1) => Array.from({ length: 9 }, (_, j) => { const f = j / 8, s = mix(s0, s1, f); return [w * s, v * HIGH - bow * Math.sqrt(Math.max(0, 1 - s * s)), m * leafy(clamp(f, .02, .98))]; }); strip(5, P(1.7, -.72, .72), DARK, .9); strip(6, P(i % 2 ? 1.5 : 1.1, from, mix(from, to, .34)), LINE); strip(6, P(i % 2 ? 1 : 1.5, mix(from, to, .7), to), LINE); });
    /* light down its edges, much heavier on the left */
    for (const s of [-1, 1]) strip(6, Array.from({ length: 11 }, (_, i) => { const f = i / 10, v = mix(s < 0 ? -.8 : -.5, .92, f); return [s * (belly(v) - 1), v * HIGH, (s < 0 ? 2 : 1.2) * leafy(f)]; }), s < 0 ? PALE : LINE);
    /* its two rings, the loop it hangs from, and a tail of threads that lags behind the swing */
    for (const [v, w, h] of [[HIGH - 1, 15.5, 4.4], [-HIGH + 1, 13, 3.8]]) { strip(5, [[-w, v, h * .7], [-w * .6, v, h], [w * .6, v, h], [w, v, h * .7]], DARK); strip(6, [[-w * .9, v + h * .45, 0], [-w * .3, v + h * .5, 1.3], [w * .75, v + h * .45, 0]], LINE); }
    strip(5, Array.from({ length: 11 }, (_, i) => { const a = Math.PI * i / 10; return [-Math.cos(a) * 12, HIGH + 3 + Math.sin(a) * 19, 1.1 + .7 * Math.sin(a * 1.4)]; }), LINE);
    for (const [u, l, w] of [[-4, 15, 1.8], [1, 24, 2.6], [5, 12, 1.4]]) strip(5, Array.from({ length: 6 }, (_, i) => { const f = i / 5; return [u + f * f * (9 * Math.cos(t * 2.7) + 3 * Math.sin(t * 8 + u)), -HIGH - 2 - l * f, w * (1 - f) ** .7]; }), u === 1 ? LINE : GLOW); }
  return { draw }; };
