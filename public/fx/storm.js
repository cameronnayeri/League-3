'use strict';
/* Storms: the lightning of bolt.js as finished effects that run by themselves once they are started, for any champion. The first ones were made for a monkey who falls out of the sky.
     skyBolt({ x, y, look })             one huge bolt winds down out of the sky and hits this spot. It blinks: for a few pictures all of it is gone, and it comes back in another shape
     smokeBurst({ x, y, r, look })       electric smoke with a line of light in it shoots out and stops at r, then clears from the middle outward
     stream({ u, on, look })             a thin stream of lightning behind a champion, wherever they go, as long as on() says so. Then it falls apart
   Ask every picture, for something that is still moving:
     winding(n, x, y, tip, seed, look)   the n-th shape of the huge bolt, down to tip, on its way to x, y
     blink(t, times, gone)               which shape it has now, or -1 while it is gone
   look: whatever should differ from STORM below. colors in it gives it other colors, see dye() in bolt.js. A look can have getters, so sliders reach it while it runs.
   Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).storm = env => {
const { bolt, snake, smoke, hoop, spots, beat, dye, clamp, rnd } = env;
const STORM = {
  height: 1150, wide: 64, thin: 7, sway: 170, bends: 5, stay: .42, gone: .05, drop: 0,          // the huge bolt: how high it starts, half its width at the top and at the bottom, how wide it winds, how long it stays, how long a blink is, how long it takes to come down (0: it is there at once)
  puffs: 26, puff: 70, line: 7.5, lineGlow: 34, rays: 16, spread: .2, clear: .3, fade: .24, zaps: 7,   // the smoke: clouds round the edge and their size, the line of light and how far it shines, streaks, seconds until it is out, until the middle is clear and until a cloud is gone, sparks
  stream: 6, streamStay: .5,                                                                    // the stream: half its width, and how long a spot of it stays
  light: 2.2, lightColor: '#5fb8ff', colors: null };
const lookOf = look => k => look && look[k] !== undefined ? look[k] : STORM[k];
let hits = [], bursts = [], streams = [];

const blink = (t, at, gone = STORM.gone) => { let n = 0; for (const a of at) { if (gone > 0 && t >= a && t < a + gone) return -1; if (t >= a) n++; } return n; };
/* each shape starts to the other side, comes from another part of the sky, and has another number of bends and another width, so no two after each other look alike */
const winding = (n, x, y, tip, seed, look, more) => { const S = lookOf(look), w = n % 4; dye(S('colors')); snake({ a: [x + (n % 2 ? -1 : 1) * (90 + 130 * rnd(seed + n, 411)), y + 40, S('height')], b: tip, w: S('wide'), w2: S('thin'), way: n % 2 ? 1 : -1, bends: Math.max(2, Math.round(S('bends')) + [0, -2, 1, -1][w]), sway: S('sway') * [1, 1.4, .7, 1.15][w], seed: seed + n * 37, ...more }); dye(); };

/* r: how big the flash and the light round it are */
const skyBolt = ({ x, y, r = 300, look, seed = Math.random() * 900 | 0 }) => { hits.push({ x, y, r, look, seed, t: -lookOf(look)('drop') }); };
function hitting(q) { const { x, y, r, look, seed } = q, S = lookOf(look), t = q.t, L = S('stay');
  if (t < 0) { const H = S('height'), k = 1 + t / S('drop'), n = blink(k * S('drop'), [.065], S('gone')); if (n >= 0) winding(n, x, y, [x, y, Math.max(6, H * (1 - k * k))], seed, look); env.light({ x, y, z: 300, r: r * 2, color: S('lightColor'), power: S('light') * .5 * k }); return true; }
  const n = t < L ? blink(t, [.085, .21, .32], S('gone')) : -1; if (n >= 0) { const k = clamp((t - L * .45) / (L * .55), 0, 1); winding(n + 2, x, y, [x, y, 6], seed, look, { w: S('wide') * (t < .06 ? 1.25 : 1), thin: 1 - k * .8 }); dye(S('colors')); spots(x, y, 30, 120, .9 * (1 - k), 1); }
  dye(S('colors')); if (t < .16) { const k = 1 - t / .16; spots(x, y, 14, r * (.6 + .4 * k), k, 1, true); spots(x, y, 120, 130 * k + 20, 1.2 * k, 1); } dye();
  env.light({ x, y, z: 160, r: r * 3.2, color: S('lightColor'), power: S('light') * (n >= 0 ? 1 - .7 * t / L : t < L ? .15 : 0) });
  return t < Math.max(L, .16); }

const smokeBurst = ({ x, y, r = 300, look, seed = Math.random() * 900 | 0 }) => { bursts.push({ x, y, r, look, seed, t: 0 }); };
function bursting(q) { const { x, y, r, t, look, seed } = q, S = lookOf(look), rn = i => rnd(seed + i, 401), spread = S('spread'), clear = S('clear'), fade = S('fade'), puff = S('puff'), all = spread + clear + fade; dye(S('colors'));
  /* a burst: most of the way in the first few pictures, then it eases onto the edge */
  const go = clamp(t / spread, 0, 1), out = (1 - 2 ** (-8 * go)) / (1 - 2 ** -8), puffs = [];
  /* the smoke fills the circle at once, then clears from the middle outward: the edge goes last. Clouds stand up, so they sit a little lower, to have their middle on the line */
  for (const [row, f] of [.26, .52, .76, 1].entries()) { const N = Math.round(S('puffs') * (row === 3 ? 1 : f * .5));
    for (let i = 0; i < N; i++) { const m = i + row * 40, a = (i + (rn(m + 90) - .5) * .6) / N * 6.2832 + row, size = puff * (.75 + .5 * rn(m + 91)) * (row === 3 ? 1 : 1.1), k = clamp((t - spread * .35 - clear * (f - .2) / .8) / fade, 0, 1), d = (row === 3 ? r - size * .62 : r * f * .9) * out + 26 * k * (row === 3 ? 0 : 1);
      if (k < 1) puffs.push([x + Math.cos(a) * d, y + Math.sin(a) * d - size * .38 * out, size * (.5 + .5 * out) * (1 + .15 * k), 6 + 20 * k, k, seed % 50 + m * 1.7, clamp(1 - t * 3, 0, 1) * (1.1 - f * .7)]); } }
  /* the line of light in the middle of the smoke: fat and white as it bursts out, tight once it is there. Streaks fly out with it */
  if (S('line') > 0) hoop(x, y, 18, (r - puff * .58) * out, S('line') * (1 + 1.6 * (1 - out)), S('lineGlow') * (1 + .7 * (1 - go)), seed % 60, clamp((t - spread - clear * .55) / (fade + .06), 0, 1));
  for (let i = 0; i < S('rays'); i++) { const k = t / (.13 + .07 * rn(i + 210)); if (k >= 1) break; const a = (i + rn(i + 200) * .8) / S('rays') * 6.2832, e = 1 - (1 - k) ** 2.5, d1 = r * (.5 + .46 * rn(i + 220)) * e, d0 = d1 * (.35 + .6 * k), c = Math.cos(a), s = Math.sin(a); bolt({ a: [x + c * d0, y + s * d0, 20], b: [x + c * d1, y + s * d1, 24], flat: true, w: 6 * (1 - k * .6), sway: 3, knots: 3, twin: 0, barbs: 0, seed: seed + i, heat: 1, halo: 24, glow: .7 }); }
  /* the clouds at the back first */
  puffs.sort((a, b) => b[1] - a[1]); for (const [px, py, size, z, k, s, lit] of puffs) smoke(px, py, z, size, s, k, 1, lit);
  /* sparks running along the circle, inside the smoke */
  for (let i = 0; i < S('zaps'); i++) { const b = Math.floor(t * 12 + i * .37), h = j => rnd(seed + b * 13 + i * 7 + j, 402); if (t < .06 || t > all * .9 || h(0) < t / all * .6) continue; const a0 = h(1) * 6.2832, da = .3 + .35 * h(2), d = (r - puff * .5) * out, up = 16 + 40 * h(3); bolt({ at: k => [x + Math.cos(a0 + da * k) * d, y + Math.sin(a0 + da * k) * d, 14 + up * Math.sin(k * Math.PI)], w: 7, sway: 15, knots: 5, twin: 1, barbs: 1, seed: b * 3 + i, heat: .4, halo: 30, glow: .7 }); }
  dye(); return t < all; }

/* up: how high on their body it starts */
const stream = ({ u, on, look, up = 70 }) => { const q = { u, on, look, up, dots: [], off: null }; streams.push(q); return q; };
function streaming(q, dt) { const { u, look, dots } = q, S = lookOf(look), stay = S('streamStay');
  if (q.off == null && !u.dead && q.on()) { const [x, y] = env.POS(u), z = (u.z || 0) + q.up, last = dots[dots.length - 1]; if (!last || Math.hypot(x - last.x, y - last.y, z - last.z) > 40) dots.push({ x, y, z, t: 0 }); } else q.off = (q.off ?? 0) + dt;
  for (const p of dots) p.t += dt; while (dots.length && dots[0].t > stay) dots.shift();
  const m = dots.length - 1; if (m >= 2 && S('stream') > 0) { const at = k => { const f = clamp(k, 0, 1) * m, i = Math.min(m - 1, Math.floor(f)), a = dots[i], b = dots[i + 1]; return [a.x + (b.x - a.x) * (f - i), a.y + (b.y - a.y) * (f - i), a.z + (b.z - a.z) * (f - i)]; }; dye(S('colors')); bolt({ at, w: S('stream'), sway: 15, knots: clamp(m, 4, 14), twin: 1, barbs: 1, seed: beat(15), die: clamp((q.off ?? 0) / .15, 0, 1), halo: 36, glow: .8 }); dye(); }
  return q.off == null || q.off < .15; }

/* all of them, once a picture */
function storms(dt) { const run = f => q => { const more = f(q, dt); q.t += dt; return more; }; hits = hits.filter(run(hitting)); bursts = bursts.filter(run(bursting)); streams = streams.filter(run(streaming)); }
const stormClear = () => { hits = []; bursts = []; streams = []; };

env.lib({ name: 'Bolt from the sky', kind: 'Lightning', use: 'skyBolt({ x, y, r: 300, look: { height: 1150, wide: 64, thin: 7, drop: .15, colors } })', play: p => skyBolt({ x: p.x, y: p.y, r: 300, look: { drop: .15 } }) });
env.lib({ name: 'Electric smoke burst', kind: 'Lightning', use: 'smokeBurst({ x, y, r: 260, look: { puffs: 26, puff: 70, line: 7.5, colors } })', play: p => smokeBurst({ x: p.x, y: p.y, r: 260 }) });
env.lib({ name: 'Stream behind a champion', kind: 'Lightning', use: 'stream({ u, on: () => u.leap, look: { stream: 6, streamStay: .5, colors } })', play: p => { const till = env.NOW + 4; stream({ u: p.u, on: () => env.NOW < till }); } });
return { STORM, blink, winding, skyBolt, smokeBurst, stream, storms, stormClear }; };
