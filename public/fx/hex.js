'use strict';
/* Ghostly magic for a ranged basic attack, for any champion: it gathers round a hand, flies as a white hot wisp that cools to dark purple along a curling tail, and bursts where it lands. How it looks is worked out in hex.js, this file says how it moves.
     hexHand(key, x, y, z, k, look)      every picture while a hand charges. key: which hand, k: 0 to 1. Stop asking and it blows away by itself
     hexOff(x, y, z, dx, dy, look)       once, as the shot leaves the hand
     hexShot(s, x, y, z, dx, dy, look)   every picture for a shot in the air. s: the shot. Stop asking and the tail runs into the head and is gone
     hexHit(x, y, z, dx, dy, look)       once, where it lands. dx, dy: the way the shot flew
     hexWisp(x, y, z, vx, vy, vz, r, life, look)   one loose shred of it that drifts, stretches and blows away
     hexing(dt)                          world.js, once a picture, after all of those
   look: whatever should differ from the sliders under Ghost magic in Effects, by the same names: { size: 1.2, long: 260, body: '#3ddc6a' }. With only body given, the dark end, the hot middle and the glow are made from it. Keep one look and hand over the same one every time.
   Drawing only, on the game's clock */
(window.Effects ||= {}).hex = env => {
const { PITCH, clamp, fly, fx, mixc, toHex, hex } = env;
fx('Ghost magic', [['hex.size', 'Size of all of it', 1, .3, 3, .05, ' x'], ['hex.head', 'Shot: head', 27, 8, 60, 1, ' units'], ['hex.long', 'Shot: length', 250, 60, 500, 5, ' units'], ['hex.curl', 'Shot: how far the tail curls', 34, 0, 90, 1, ' units'], ['hex.horns', 'Shot: horns', 1, 0, 2, .05, ' x'], ['hex.strands', 'Shot: threads that wind round it', 1, 0, 3, .05, ' x'], ['hex.shed', 'Shot: shreds it leaves behind', 1, 0, 3, .1, ' x'],
  ['hex.hand', 'Magic round the hand', 24, 0, 50, 1, ' units'], ['hex.off', 'Burst at the hand', 44, 0, 100, 1, ' units'], ['hex.hit', 'Burst where it lands', 74, 0, 160, 1, ' units'], ['hex.hitTime', 'Burst: how long', .42, .1, 1, .01, ' s'], ['hex.sparkle', 'Sparks', 1, 0, 3, .1, ' x'],
  ['hex.fray', 'How much the edges fray', 1, 0, 3, .05, ' x'], ['hex.shade', 'Darkness round it', .8, 0, 1, .02, ' x'], ['hex.bloom', 'Glow of the bright parts', .16, 0, 2, .05, ' x'], ['hex.halo', 'Glow: how far', 46, 0, 120, 1, ' units'], ['hex.shine', 'How strong all of it is', 1, 0, 1.5, .05, ' x'], ['hex.light', 'Light on the street', .45, 0, 3, .05, ' x'],
  ['hex.body', 'Color', '#7a2bf5', 0, 0, 0, 'color'], ['hex.dark', 'Cold end color', '#14032f', 0, 0, 0, 'color'], ['hex.bright', 'Hot color', '#fbf4ff', 0, 0, 0, 'color'], ['hex.glow', 'Glow color', '#a877ff', 0, 0, 0, 'color']]);
const UP = Math.sin(PITCH), HIGH = Math.cos(PITCH), TAU = Math.PI * 2, F = window.FX.get;
let G = null, hands = new Map(), shots = new Map(), splats = [], shreds = [], stars = [], seeds = 0;
const kit = () => G || (G = window.Hex ? Hex.make(env.VX) : null), S = (look, k) => look && look[k] != null ? look[k] : F('hex.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rand = (a, b) => a + Math.random() * (b - a), rnd = (i, s) => { const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5; return h - Math.floor(h); };
/* the four colors of a look, worked out once */
const pals = new Map(); let palV = -1;
function pal(look) { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (p) return p; const own = look && look.body, b = own && hex(own), c = (k, to, much) => look && look[k] || (own ? toHex(mixc(b, to, much)) : F('hex.' + k)); p = G.pal(S(look, 'body'), c('dark', [.02, 0, .08], .82), c('bright', [1, 1, 1], .92), c('glow', [1, 1, 1], .3)); if (pals.size > 40) pals.clear(); pals.set(look, p); return p; }
const close = (look, k = 1, thick = 14, halo = 1) => G.close(S(look, 'halo') * (S(look, 'size') * .5 + .5) * halo, S(look, 'shine') * k, thick);
const lamp = (x, y, z, r, look, power) => { const l = S(look, 'light'); if (l > 0 && power > 0) env.light({ x, y, z, r, color: S(look, 'glow') === F('hex.glow') && look && look.body ? look.body : S(look, 'glow'), power: power * l }); };
const twinkle = (x, y, z, size, look, life = .26, wait = 0) => { const m = S(look, 'sparkle'); if (m > 0) stars.push({ x, y, z, size: size * S(look, 'size') * Math.min(1.6, m), look, t: -wait, life, turn: rand(-.3, .3) }); };
function hexWisp(x, y, z, vx, vy, vz, r, life, look) { if (!kit()) return; shreds.push({ x, y, z, vx, vy, vz, r, life, look, g: -40, t: 0, seed: ++seeds % 190, bend: rand(-1, 1) }); if (shreds.length > 60) shreds.shift(); }
/* a loose shred: a short curl that gets longer, bends over and frays until nothing is left */
function shred(q) { const k = q.t / q.life, u = q.vx, v = q.vy * UP + q.vz * HIGH, l = Math.hypot(u, v) || 1, fx = u / l, fy = v / l, r = q.r * smooth(0, .12, k) * (1 - .45 * k), L = q.r * (2.4 + 3.4 * k); if (r < .6) return; G.open(q.x, q.y, q.z, pal(q.look));
  for (let i = 0; i < 6; i++) { const f = i / 5, side = q.bend * q.r * (1.1 + 1.6 * k) * Math.sin(f * 4.4 + q.seed + q.t * 5) * f; G.dot(-fx * L * f - fy * side, -fy * L * f + fx * side, r * (1 - f) ** .8 + .2, !i); }
  G.flow(fx, fy, L * (1.15 - .4 * k), .12 + .88 * k * k, q.seed); close(q.look, .9, q.r * (.75 + k), .55); }

/* ---------- the hand ---------- */
function hexHand(key, x, y, z, k, look) { if (!kit()) return; let h = hands.get(key); if (!h) hands.set(key, h = { t: 0, k: 0, on: 0, seed: ++seeds % 90 }); h.x = x; h.y = y; h.z = z; h.k = clamp(k, 0, 1); h.look = look; h.seen = true; }
function hand(h) { const { t, k, seed, look } = h, R = S(look, 'hand') * S(look, 'size') * (.4 + .6 * k * k) * smooth(0, 1, h.on) * (1 + .07 * Math.sin(t * 38) * k); if (R < 1) return;
  /* flames that stand up from the hand, each at its own height, and sway */
  G.open(h.x, h.y, h.z, pal(look)); G.dot(0, 0, R * .62, true); for (let i = 0; i < 5; i++) { const w = (i - 2) / 2, p = (t * 1.9 + rnd(i, seed)) % 1, tall = R * (1.3 + 1.7 * p) * (1.15 - .4 * w * w), fat = R * .42 * Math.sin(Math.PI * Math.min(1, p + .12)), sway = R * .5 * Math.sin(t * 8 + i * 2.2 + seed); if (fat < .6) continue; G.dot(w * R * .5, 0, fat, true); G.dot(w * R * .75 + sway * .35, tall * .5, fat * .62); G.dot(w * R * .55 + sway, tall, .2); }
  G.flow(0, -1, R * 3, .25 * (1 - h.on), seed); close(look, .75 + .35 * k, R * .7, .8);
  /* threads that wind in toward it, faster the closer they come */
  G.open(h.x, h.y, h.z, pal(look)); for (let i = 0; i < 4; i++) { const p = (t * 2.3 + i / 4) % 1, far = R * (.35 + 2.7 * (1 - p) ** 1.3), a = seed + i * 1.62 + p * p * 4.6, fat = R * .17 * Math.sin(Math.PI * p); if (fat < .3) continue; for (let j = 0; j < 6; j++) { const f = j / 5, q = far + R * .95 * f * (1 - p * .5), b = a - f * 1.15; G.dot(Math.cos(b) * q, Math.sin(b) * q * .8, fat * (1 - f) + .15, !j); } }
  G.flow(0, 0, R * 3.6, .1, seed + 7); close(look, .85 * h.on, R * .2, .5); lamp(h.x, h.y, h.z, 220, look, 1.2 * k * h.on);
  if (t > (h.next || .05) && h.on > .9) { h.next = t + .07; hexWisp(h.x + rand(-.5, .5) * R, h.y, h.z + R * .8, rand(-30, 30), 0, rand(70, 130), R * rand(.24, .38), rand(.25, .4), look); } }

/* ---------- the burst, small at the hand and big where it lands: a white flash that shoots long thin rays, most of them onward, then frays ---------- */
const burst = (x, y, z, dx, dy, size, n, life, look, ahead) => { if (!(size > 0)) return; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; splats.push({ x, y, z, size, n, life, look, ahead, t: 0, seed: ++seeds % 90, a: Math.atan2(dy * UP, dx) }); if (splats.length > 24) splats.shift(); };
function drawBurst(q) { const { size, n, seed, ahead, look } = q, k = q.t / q.life, out = 1 - (1 - clamp(q.t / .1, 0, 1)) ** 2.6, grow = out + .3 * k, hot = 1 - smooth(.08, .5, k), c = Math.cos(q.a), s = Math.sin(q.a);
  /* rays */
  G.open(q.x, q.y, q.z, pal(look)); G.dot(c * size * .06, s * size * .06, size * (.4 * hot + .12) * (.5 + .5 * out), true);
  for (let i = 0; i < n; i++) { const a = ((i + .5 + (rnd(i, seed) - .5) * .8) / n - .5) * TAU, front = .5 + .5 * Math.cos(a), b = q.a + a * (1 - ahead * .42), l = size * (.5 + ahead * 1.35 * front ** 3) * (.6 + .75 * rnd(i, seed + 1)) * grow, w = size * (.105 + .115 * rnd(i, seed + 2)) * (.7 + .6 * front) * (1 - .5 * k), cb = Math.cos(b), sb = Math.sin(b), bow = (rnd(i, seed + 3) - .5) * l * (.12 + .4 * k), from = .7 * smooth(.15, 1, k); /* the root lets go and the ray flies on */
    G.dot(cb * l * from, sb * l * from, w * (1 - .6 * from), true); G.dot(cb * l * (from + (1 - from) * .5) - sb * bow, sb * l * (from + (1 - from) * .5) + cb * bow, w * .62); G.dot(cb * l, sb * l, .2); }
  G.flow(0, 0, size * (1.5 + ahead * .6), k * k * .95, seed); close(look, 1.1 - .3 * k, size * (.13 + .22 * k));
  /* a torn wave of light that runs ahead of it */
  if (ahead >= 1) { const far = size * (.35 + .95 * out + .25 * k), fat = size * .1 * (1 - k); G.open(q.x, q.y, q.z, pal(look)); for (const [mid, half] of [[0, 1], [2.3, .55], [-2.1, .5]]) for (let j = 0; j < 9; j++) { const f = j / 4 - 1, b = q.a + mid + f * half + (rnd(1, seed) - .5) * .4, r = far * (mid ? .74 : 1); G.dot(Math.cos(b) * r, Math.sin(b) * r, fat * (1 - f * f) ** .7 * (mid ? .6 : 1) + .15, !j); }
    G.flow(0, 0, size * 3.2, .1 + .9 * k, seed + 5); close(look, .9 * (1 - k * .4), size * .09, .7); }
  lamp(q.x, q.y, q.z, size * 6, look, 2.4 * (1 - smooth(.05, .8, k))); }
function hexOff(x, y, z, dx, dy, look) { if (!kit()) return; const m = S(look, 'size'), l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; burst(x, y, z, dx, dy, S(look, 'off') * m, 8, .2, look, .9); for (let i = 0; i < 3; i++) { const s = i - 1, v = rand(90, 170); hexWisp(x, y, z, dx * v - dy * s * v, dy * v + dx * s * v, rand(20, 90), rand(5, 8) * m, rand(.25, .36), look); } }
function hexHit(x, y, z, dx, dy, look) { if (!kit()) return; const m = S(look, 'size'), size = S(look, 'hit') * m, T = S(look, 'hitTime'), l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (!(size > 0)) return; burst(x, y, z, dx, dy, size, 11, T, look, 1);
  for (let i = 0; i < 5; i++) { const s = (i - 2) * .55 + rand(-.2, .2), v = size * rand(1.6, 3.4); hexWisp(x + dx * 10, y + dy * 10, z + rand(-.2, .3) * size, (dx - dy * s) * v, (dy + dx * s) * v, size * rand(.2, 1.4), size * rand(.09, .16), T * rand(1, 1.6), look); }
  for (let i = 0; i < 5; i++) { const s = rand(-1.2, 1.2), d = size * rand(.5, 1.25); twinkle(x + (dx - dy * s) * d, y + (dy + dx * s) * d, z + size * rand(-.2, .8), size * rand(.13, .3), look, rand(.18, .34), rand(.02, .16)); } }

/* ---------- the shot ---------- */
const MOST = 48, N = 23;
function hexShot(s, x, y, z, dx, dy, look) { let q = shots.get(s); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  if (!q) shots.set(s, q = { path: new Float32Array(MOST * 3), n: 0, gone: 0, trav: 0, t: 0, shed: 60, glint: rand(60, 120), side: Math.abs(dx) > .2 ? Math.sign(dx) : Math.random() < .5 ? -1 : 1, bend: Math.random() < .5 ? -1 : 1, seed: ++seeds % 90 });
  const P = q.path, i = q.n * 3, d = q.n ? Math.hypot(x - P[i - 3], y - P[i - 2], z - P[i - 1]) : 0; q.dx = dx; q.dy = dy; q.look = look; q.seen = true;
  if (q.n && d < 1) return; if (d > 400) { q.n = 0; } if (q.n === MOST) { P.copyWithin(0, 3); q.n--; } q.v = d; q.trav += d; P[q.n * 3] = x; P[q.n * 3 + 1] = y; P[q.n * 3 + 2] = z; q.n++; }
const U = new Float32Array(N), V = new Float32Array(N), W = new Float32Array(N), NX = new Float32Array(N), NY = new Float32Array(N);
/* how fat it is from the head (0) to the tip of the tail (1): fat, pinched, a small swelling near the end, then a point */
const FAT = [[0, .6], [.08, .72], [.16, .6], [.26, .42], [.38, .31], [.5, .25], [.62, .19], [.73, .16], [.84, .15], [.91, .09], [1, .015]], fatAt = s => { let i = 1; while (i < FAT.length - 1 && FAT[i][0] < s) i++; const [a, p] = FAT[i - 1], [b, q] = FAT[i]; return p + (q - p) * smooth(a, b, s); };
function wisp(q, dt) { const { path: P, look, side, t } = q, m = S(look, 'size'), left = 1 - q.gone, R = S(look, 'head') * m * Math.min(1, .72 + q.trav / 260) * (left > .45 ? 1 : left / .45), e = (q.n - 1) * 3, hx = P[e], hy = P[e + 1], hz = P[e + 2], full = S(look, 'long') * m, L = Math.min(full, q.trav + R * .8) * left ** 1.3; if (R < .8) return;
  /* the middle line: back along the way it really flew, pushed aside in a wave that stays behind in the street, so the tail runs through the curves the head left */
  let j = q.n - 1, done = 0, sx = q.dx, sy = q.dy * UP, sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl; const curl = S(look, 'curl') * m * (L / full), wave = TAU / (full * .95);
  for (let i = 0; i < N; i++) { const f = i / (N - 1), s = L * f; let x, y, z; for (;;) { if (j <= 0) { const o = s - done; x = P[0] - q.dx * o; y = P[1] - q.dy * o; z = P[2]; break; } const a = j * 3, b = a - 3, d = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); if (done + d >= s) { const k = d ? (s - done) / d : 0; x = P[a] + (P[b] - P[a]) * k; y = P[a + 1] + (P[b + 1] - P[a + 1]) * k; z = P[a + 2] + (P[b + 2] - P[a + 2]) * k; break; } done += d; j--; }
    const u = x - hx, v = (y - hy) * UP + (z - hz) * HIGH, off = curl * q.bend * f ** 1.15 * 1.25 * Math.sin((q.trav * .55 - s) * wave + q.seed + t * 3); U[i] = u - sy * off; V[i] = v + sx * off; W[i] = R * fatAt(f); }
  G.open(hx, hy, hz, pal(look)); for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), x = U[a] - U[b], y = V[a] - V[b], l = Math.hypot(x, y) || 1; NX[i] = -y / l; NY[i] = x / l; G.dot(U[i], V[i], W[i], !i); }
  /* the head: a round snout, two lumps, and two little horns on top that bend backward. at(f, n): f heads forward, n heads aside */
  const w = Math.sin(t * 21 + q.seed) * .13, fx = NY[1] * Math.cos(w) - -NX[1] * Math.sin(w), fy = NY[1] * Math.sin(w) + -NX[1] * Math.cos(w), at = (f, n, r, start) => G.dot((fx * f - fy * n * side) * R, (fy * f + fx * n * side) * R, r * R, start), wob = Math.sin(t * 27 + q.seed * 2) * .06, H = S(look, 'horns');
  at(.42 + wob, -.08, .84 - wob, true); at(-.28, .4 + wob, .68, true); at(-.32, -.4 - wob, .6, true);
  if (H > 0) { at(.12, .7, .36, true); at(-.02, .9 + .4 * H, .3); at(-.3, 1 + .74 * H + wob, .2); at(-.75, 1.05 + .9 * H + wob, .03); at(-.62, .74, .36, true); at(-.86, .88 + .3 * H, .27); at(-1.2 - .1 * H, .94 + .52 * H - wob, .17); at(-1.6 - .26 * H, .94 + .6 * H - wob, .03); }
  G.flow(sx, sy, L * 1.12, q.gone * .7, q.seed); close(look, 1, R * .46);
  /* two thin threads that wind round the body, one ahead of the other */
  const st = S(look, 'strands'); if (st > 0 && L > full * .3) { G.open(hx, hy, hz, pal(look)); for (const o of [0, 1]) for (let i = 1, on = true; i < N; i += 2) { const f = i / (N - 1), off = R * (.5 + .75 * Math.sin(Math.PI * Math.min(1, f * 1.25))) * Math.sin(f * 9.5 - t * 24 + o * Math.PI + q.seed); G.dot(U[i] + NX[i] * off, V[i] + NY[i] * off, R * .12 * Math.min(1.6, st) * Math.sin(Math.PI * Math.min(1, f + .06)) ** .6 + .1, on); on = false; } G.flow(sx, sy, L * 1.25, .06 + q.gone * .8, q.seed + 3); close(look, .85, R * .14, .5); }
  lamp(hx, hy, hz, 270 * m, look, 1.5 * left);
  /* shreds of it stay behind and drift, and now and then a spark */
  if (!q.gone && q.trav > q.shed && S(look, 'shed') > 0) { q.shed = q.trav + rand(38, 62) / S(look, 'shed'); const i = 5 + Math.floor(Math.random() * 12), b = Math.random() < .5 ? 1 : -1, v = rand(120, 260); hexWisp(hx + U[i], hy + V[i] * UP, hz + V[i] * HIGH, q.dx * v - q.dy * b * 60, q.dy * v + q.dx * b * 60, rand(-10, 60), R * rand(.2, .36), rand(.22, .4), look); }
  if (!q.gone && q.trav > q.glint) { q.glint = q.trav + rand(70, 130); const i = 3 + Math.floor(Math.random() * 14); twinkle(hx + U[i] + rand(-1, 1) * R, hy + V[i] * UP, hz + V[i] * HIGH + rand(-.6, 1.2) * R, rand(7, 15), look, rand(.16, .3)); } }

/* world.js, once a picture */
function hexing(dt) { if (!kit()) return; G.set(F('hex.fray'), F('hex.shade'), F('hex.bloom'));
  shreds = fly(shreds, dt); for (const q of shreds) shred(q);
  for (const [s, q] of shots) { q.t += dt; if (!q.seen) { q.gone += dt / .11; if (q.gone >= 1) { shots.delete(s); continue; } } q.seen = false; wisp(q, dt); }
  for (const [key, h] of hands) { h.t += dt; h.on = h.seen ? Math.min(1, h.on + dt / .07) : h.on - dt / .15; h.seen = false; if (h.on <= 0) { hands.delete(key); continue; } hand(h); }
  for (const q of splats) { drawBurst(q); q.t += dt; } splats = splats.filter(q => q.t < q.life);
  for (const q of stars) { q.t += dt; if (q.t > 0 && q.t < q.life) { const k = q.t / q.life; G.twinkle(q.x, q.y, q.z, q.size * (k < .3 ? .3 + k / .3 * .7 : 1 - smooth(.3, 1, k)), q.turn + k * .7, pal(q.look)); } } stars = stars.filter(q => q.t < q.life);
  for (const p of plays) p(dt); if (plays.length) plays = plays.filter(p => !p.done);
  G.frame(env.NOW); }
const hexClear = () => { hands.clear(); shots.clear(); splats = []; shreds = []; stars = []; plays = []; };

/* in the library (library.js). A show asks for the pieces every picture, like a champion's file would */
let plays = []; const show = f => { let t = 0; const p = dt => { if (f(t, p) === false) p.done = true; t += dt; }; plays.push(p); };
const charge = (p, key, T, x, y) => t => { if (t > T) return false; hexHand(key, x, y, p.z, t / T); };
env.lib({ name: 'Ghost magic, a whole shot', kind: 'Magic', use: "hexHand(u, x, y, z, k, look) while the hand charges, hexOff(x, y, z, dx, dy, look) as it leaves, hexShot(s, x, y, z, dx, dy, look) every picture, hexHit(x, y, z, dx, dy, look) where it lands. look: { size: 1, body: '#8a3dff' }", play: p => { const key = {}, x = p.x - p.dx * 100, y = p.y - p.dy * 100, T = .35, far = 520, v = 1700; let off = false; show(t => { if (t < T) { hexHand(key, x, y, p.z, t / T); return; } if (!off) { off = true; hexOff(x, y, p.z, p.dx, p.dy); } const d = (t - T) * v; if (d < far) { hexShot(key, x + p.dx * d, y + p.dy * d, p.z, p.dx, p.dy); return; } hexHit(x + p.dx * far, y + p.dy * far, p.z, p.dx, p.dy); return false; }); } });
env.lib({ name: 'Ghost magic round a hand', kind: 'Magic', use: 'hexHand(key, x, y, z, k, look) every picture, k from 0 to 1', play: p => show(charge(p, {}, 1.6, p.x, p.y)) });
env.lib({ name: 'Ghost magic burst', kind: 'Magic', use: "hexHit(x, y, z, dx, dy, { hit: 74, hitTime: .42, body: '#8a3dff' })", play: p => hexHit(p.x, p.y, p.z, p.dx, p.dy) });
return { hexHand, hexOff, hexShot, hexHit, hexWisp, hexing, hexClear }; };
