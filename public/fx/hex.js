'use strict';
/* Cute and evil goo magic for a ranged basic attack, for any champion: it gathers round a hand, flies as a fat headed wisp with two little horns and a curling tail, and lands as a splat. How it looks is worked out in hex.js, this file says how it moves.
     hexHand(key, x, y, z, k, look)      every picture while a hand charges. key: which hand, k: 0 to 1. Stop asking and it shrinks away by itself
     hexOff(x, y, z, dx, dy, look)       once, as the shot leaves the hand
     hexShot(s, x, y, z, dx, dy, look)   every picture for a shot in the air. s: the shot. Stop asking and the tail runs into the head and is gone
     hexHit(x, y, z, dx, dy, look)       once, where it lands. dx, dy: the way the shot flew
     hexing(dt)                          world.js, once a picture, after all of those
   look: whatever should differ from the sliders under Goo magic in Effects, by the same names: { size: 1.2, long: 260, body: '#3ddc6a' }. With only body given, the dark line, the shine and the glow are made from it. Keep one look and hand over the same one every time.
   Drawing only, on the game's clock */
(window.Effects ||= {}).hex = env => {
const { PITCH, clamp, fly, fx, mixc, toHex, hex } = env;
fx('Goo magic', [['hex.size', 'Size of all of it', 1, .3, 3, .05, ' x'], ['hex.head', 'Shot: head', 27, 8, 60, 1, ' units'], ['hex.long', 'Shot: length', 225, 60, 500, 5, ' units'], ['hex.curl', 'Shot: how far the tail curls', 34, 0, 90, 1, ' units'], ['hex.horns', 'Shot: horns', 1, 0, 2, .05, ' x'], ['hex.shed', 'Shot: drops that come off', 1, 0, 4, .1, ' x'],
  ['hex.hand', 'Goo round the hand', 22, 0, 50, 1, ' units'], ['hex.off', 'Pop at the hand', 34, 0, 100, 1, ' units'], ['hex.hit', 'Splat', 62, 0, 160, 1, ' units'], ['hex.hitTime', 'Splat: how long', .35, .1, 1, .01, ' s'], ['hex.sparkle', 'Twinkles', 1, 0, 3, .1, ' x'],
  ['hex.rim', 'Dark line round it', 1.7, 0, 8, .1, ' units'], ['hex.halo', 'Glow: how far', 34, 0, 90, 1, ' units'], ['hex.shine', 'Glow: how strong', .6, 0, 1.5, .05, ' x'], ['hex.light', 'Light on the street', .7, 0, 3, .05, ' x'],
  ['hex.body', 'Color', '#c25cff', 0, 0, 0, 'color'], ['hex.dark', 'Dark line color', '#2c0a5c', 0, 0, 0, 'color'], ['hex.bright', 'Shine color', '#e9a4ff', 0, 0, 0, 'color'], ['hex.glow', 'Glow color', '#2f0e96', 0, 0, 0, 'color']]);
const UP = Math.sin(PITCH), HIGH = Math.cos(PITCH), TAU = Math.PI * 2, F = window.FX.get;
let G = null, hands = new Map(), shots = new Map(), splats = [], drops = [], stars = [], seeds = 0;
const kit = () => G || (G = window.Hex ? Hex.make(env.VX) : null), S = (look, k) => look && look[k] != null ? look[k] : F('hex.' + k), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, rand = (a, b) => a + Math.random() * (b - a), rnd = (i, s) => { const h = Math.sin(i * 91.7 + s * 47.3) * 43758.5; return h - Math.floor(h); };
/* the four colors of a look, worked out once */
const pals = new Map(); let palV = -1;
function pal(look) { if (palV !== env.fxVer) { pals.clear(); palV = env.fxVer; } let p = pals.get(look); if (p) return p; const own = look && look.body, b = own && hex(own), c = (k, to, much) => look && look[k] || (own ? toHex(mixc(b, to, much)) : F('hex.' + k)); p = G.pal(S(look, 'body'), c('dark', [.02, 0, .08], .82), c('bright', [1, 1, 1], .6), c('glow', [.05, 0, .35], .5)); if (pals.size > 40) pals.clear(); pals.set(look, p); return p; }
const close = (look, k = 1) => G.close(S(look, 'halo') * (S(look, 'size') * .5 + .5), S(look, 'shine') * k);
const lamp = (x, y, z, r, look, power) => { const l = S(look, 'light'); if (l > 0 && power > 0) env.light({ x, y, z, r, color: S(look, 'glow') === F('hex.glow') && look && look.body ? look.body : S(look, 'glow'), power: power * l }); };
const twinkle = (x, y, z, size, look, life = .26, wait = 0) => { const m = S(look, 'sparkle'); if (m > 0) stars.push({ x, y, z, size: size * S(look, 'size') * Math.min(1.6, m), look, t: -wait, life, turn: rand(-.3, .3) }); };
const drip = (x, y, z, vx, vy, vz, r, life, look, g = 500) => { drops.push({ x, y, z, vx, vy, vz, r, life, look, g, t: 0 }); if (drops.length > 48) drops.shift(); };

/* ---------- the hand ---------- */
function hexHand(key, x, y, z, k, look) { let h = hands.get(key); if (!h) hands.set(key, h = { t: 0, k: 0, on: 0, seed: ++seeds % 90 }); h.x = x; h.y = y; h.z = z; h.k = clamp(k, 0, 1); h.look = look; h.seen = true; }
function hand(h) { const { t, k, seed, look } = h, R = S(look, 'hand') * S(look, 'size') * (.42 + .58 * k * k) * smooth(0, 1, h.on) * (1 + .05 * Math.sin(t * 31) * k); if (R < 1) return; G.open(h.x, h.y, h.z, pal(look));
  /* fat lumps that roll over each other */
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 4.2, q = R * (.5 + .1 * Math.sin(t * 13 + i * 2.1)); G.dot(Math.cos(a) * q, Math.sin(a) * q * .85, R * (.5 + .12 * Math.sin(t * 9 + i * 1.7 + seed)), true); } G.dot(0, 0, R * .55, true);
  /* tongues that lick up and curl over */
  for (let i = 0; i < 3; i++) { const p = (t * 2.1 + i / 3 + seed * .37) % 1, w = i - 1, l = R * (1.15 + .85 * p) * (i === 1 ? 1.15 : .9), fat = R * .4 * Math.sin(Math.PI * Math.min(1, p * 1.15 + .02)), s = (i % 2 ? 1 : -1) * R * .5 * p; if (fat < .8) continue; G.dot(w * R * .55, R * .2, fat, true); G.dot(w * R * .62 + s * .5, l * .62, fat * .72); G.dot(w * R * .5 - s * .3, l * .92, fat * .36); G.dot(w * R * .5 - s * 1.2, l * 1.08, fat * .06 + .1); }
  /* drops on their way in */
  if (h.on > .9 && k < .95) for (let i = 0; i < 2; i++) { const p = (t * 2.6 + i * .5) % 1, a = seed + i * 3.4 + p * 2.6, q = R * (.7 + 2.1 * (1 - p)), a2 = a - .32, q2 = q + R * .42; G.dot(Math.cos(a) * q, Math.sin(a) * q, R * .25 * smooth(0, .25, p), true); G.dot(Math.cos(a2) * q2, Math.sin(a2) * q2, .3); }
  close(look, .55 + .45 * k); lamp(h.x, h.y, h.z, 190, look, .9 * k * h.on); }

/* ---------- the splat, small at the hand and big where it lands ---------- */
const splat = (x, y, z, dx, dy, size, n, life, look, ahead) => { if (!(size > 0)) return; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; splats.push({ x, y, z, size, n, life, look, ahead, t: 0, seed: ++seeds % 90, a: Math.atan2(dy * UP, dx) }); if (splats.length > 24) splats.shift(); };
function drawSplat(q) { const { size, n, seed, ahead, look } = q, k = q.t / q.life, out = 1 - (1 - clamp(q.t / .085, 0, 1)) ** 2.4, thin = smooth(.38, .95, k), slow = out + .12 * k, sag = size * .32 * k * k, c = Math.cos(q.a), s = Math.sin(q.a), body = size * .5 * (.55 + .45 * out) * (1 - thin) ; G.open(q.x, q.y, q.z, pal(look));
  if (body > .6) { G.dot(c * size * .12 * slow, s * size * .12 * slow - sag * .4, body, true); G.dot(-c * size * .2, -s * size * .2 - sag * .4, body * .72, true); }
  /* fingers of goo with a fat drop at the end. The middle thins out first, so the drop comes loose */
  for (let i = 0; i < n; i++) { const a = ((i + .5 + (rnd(i, seed) - .5) * .7) / n - .5) * TAU, front = .5 + .5 * Math.cos(a), b = q.a + a * (1 - ahead * .34), l = size * (.52 + ahead * .75 * front * front) * (.78 + .5 * rnd(i, seed + 1)) * slow, w = size * (.105 + .085 * rnd(i, seed + 2)) * (.8 + .45 * front), cb = Math.cos(b), sb = Math.sin(b), bow = (rnd(i, seed + 3) - .5) * l * .3, last = .55 + .42 * rnd(i, seed + 4), tip = w * (1.12 - .1 * out) * (1 - smooth(last - .35, last, k)), mid = w * .66 * (1 - 1.35 * smooth(.2, last, k)), near = .6 + .2 * smooth(.3, 1, k), root = w * 1.7 * (1 - 1.25 * thin);
    if (root > .5) G.dot(cb * l * .15, sb * l * .15 - sag * .4, root, true); if (mid > .5) G.dot(cb * l * near - sb * bow, sb * l * near + cb * bow - sag * .7, mid); if (tip > .5) { if (mid <= .5) G.dot(cb * l * .78, sb * l * .78 - sag * .9, tip * .15, true); G.dot(cb * l, sb * l - sag, tip); } }
  close(look, 1 - thin); lamp(q.x, q.y, q.z, size * 5.5, look, 1.5 * (1 - smooth(.1, .8, k))); }
function hexOff(x, y, z, dx, dy, look) { if (!kit()) return; const m = S(look, 'size'), l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; splat(x, y, z, dx, dy, S(look, 'off') * m, 6, .17, look, .8); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, v = rand(120, 200); drip(x, y, z, dx * v - dy * s * v, dy * v + dx * s * v, rand(60, 150), rand(4, 6) * m, .22, look); } }
function hexHit(x, y, z, dx, dy, look) { if (!kit()) return; const m = S(look, 'size'), size = S(look, 'hit') * m, T = S(look, 'hitTime'), l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; splat(x, y, z, dx, dy, size, 9, T, look, 1);
  for (let i = 0; i < 4; i++) { const s = (i - 1.5) * .6 + rand(-.15, .15), v = size * rand(4.5, 7); drip(x + dx * 14, y + dy * 14, z, (dx - dy * s) * v, (dy + dx * s) * v, size * rand(.5, 3.4), size * rand(.085, .135), T * rand(.75, 1), look, 900); }
  const h = size * .62; twinkle(x - dy * h * .5 - dx * h * .3, y + dx * h * .5 - dy * h * .3, z + h, size * .34, look, .26, .04); if (S(look, 'sparkle') > .5) twinkle(x + dy * h * .7 + dx * h, y - dx * h * .7 + dy * h, z + h * .2, size * .2, look, .2, .12); }

/* ---------- the shot ---------- */
const MOST = 48, N = 23;
function hexShot(s, x, y, z, dx, dy, look) { let q = shots.get(s); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  if (!q) shots.set(s, q = { path: new Float32Array(MOST * 3), n: 0, gone: 0, trav: 0, t: 0, shed: rand(120, 170), glint: rand(90, 200), side: Math.abs(dx) > .2 ? Math.sign(dx) : Math.random() < .5 ? -1 : 1, bend: Math.random() < .5 ? -1 : 1, seed: ++seeds % 90 });
  const P = q.path, i = q.n * 3, d = q.n ? Math.hypot(x - P[i - 3], y - P[i - 2], z - P[i - 1]) : 0; q.dx = dx; q.dy = dy; q.look = look; q.seen = true;
  if (q.n && d < 1) return; if (d > 400) { q.n = 0; } if (q.n === MOST) { P.copyWithin(0, 3); q.n--; } q.v = d; q.trav += d; P[q.n * 3] = x; P[q.n * 3 + 1] = y; P[q.n * 3 + 2] = z; q.n++; }
const U = new Float32Array(N), V = new Float32Array(N), W = new Float32Array(N), NX = new Float32Array(N), NY = new Float32Array(N);
/* how fat it is from the head (0) to the tip of the tail (1): fat, pinched, a small swelling near the end, then a point */
const FAT = [[0, .6], [.08, .7], [.16, .56], [.26, .37], [.38, .26], [.5, .19], [.62, .12], [.73, .075], [.84, .21], [.91, .14], [1, .015]], fatAt = s => { let i = 1; while (i < FAT.length - 1 && FAT[i][0] < s) i++; const [a, p] = FAT[i - 1], [b, q] = FAT[i]; return p + (q - p) * smooth(a, b, s); };
function wisp(q, dt) { const { path: P, look, side, t } = q, m = S(look, 'size'), left = 1 - q.gone, R = S(look, 'head') * m * Math.min(1, .72 + q.trav / 260) * (left > .45 ? 1 : left / .45), e = (q.n - 1) * 3, hx = P[e], hy = P[e + 1], hz = P[e + 2], full = S(look, 'long') * m, L = Math.min(full, q.trav + R * .8) * left ** 1.3; if (R < .8) return;
  /* the middle line: back along the way it really flew, pushed aside in a wave that stays behind in the street, so the tail runs through the curves the head left */
  let j = q.n - 1, done = 0, sx = q.dx, sy = q.dy * UP, sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl; const curl = S(look, 'curl') * m * (L / full), wave = TAU / (full * .95);
  for (let i = 0; i < N; i++) { const f = i / (N - 1), s = L * f; let x, y, z; for (;;) { if (j <= 0) { const o = s - done; x = P[0] - q.dx * o; y = P[1] - q.dy * o; z = P[2]; break; } const a = j * 3, b = a - 3, d = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); if (done + d >= s) { const k = d ? (s - done) / d : 0; x = P[a] + (P[b] - P[a]) * k; y = P[a + 1] + (P[b + 1] - P[a + 1]) * k; z = P[a + 2] + (P[b + 2] - P[a + 2]) * k; break; } done += d; j--; }
    const u = x - hx, v = (y - hy) * UP + (z - hz) * HIGH, off = curl * q.bend * f ** 1.15 * 1.25 * Math.sin((q.trav * .55 - s) * wave + q.seed + t * 3); U[i] = u - sy * off; V[i] = v + sx * off; W[i] = R * fatAt(f); }
  G.open(hx, hy, hz, pal(look)); for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), x = U[a] - U[b], y = V[a] - V[b], l = Math.hypot(x, y) || 1; NX[i] = -y / l; NY[i] = x / l; G.dot(U[i], V[i], W[i], !i); }
  /* the head: a round snout, two lumps, and two little horns on top that bend backward. at(f, n): f heads forward, n heads aside */
  const w = Math.sin(t * 21 + q.seed) * .13, fx = NY[1] * Math.cos(w) - -NX[1] * Math.sin(w), fy = NY[1] * Math.sin(w) + -NX[1] * Math.cos(w), at = (f, n, r, start) => G.dot((fx * f - fy * n * side) * R, (fy * f + fx * n * side) * R, r * R, start), wob = Math.sin(t * 27 + q.seed * 2) * .06, H = S(look, 'horns');
  at(.42 + wob, -.08, .84 - wob, true); at(-.28, .4 + wob, .68, true); at(-.32, -.4 - wob, .6, true);
  if (H > 0) { at(.12, .7, .36, true); at(.06, .86 + .34 * H, .25); at(-.12, .95 + .62 * H + wob, .12); at(-.38, 1 + .74 * H + wob, .02); at(-.62, .74, .36, true); at(-.78, .86 + .24 * H, .23); at(-1 - .1 * H, .92 + .44 * H - wob, .11); at(-1.12 - .26 * H, .92 + .5 * H - wob, .02); }
  /* the nub on the thin part, with its tip bent over */
  const o = 11, grow = R * smooth(.35, .8, L / full); if (grow > 1) { const x = NX[o], y = NY[o], tx = y, ty = -x, nub = (f, n, r, start) => G.dot(U[o] + tx * f * grow - x * n * grow * side, V[o] + ty * f * grow - y * n * grow * side, r * grow, start); nub(.1, 0, .3, true); nub(-.05, .36, .2); nub(-.18, .68, .21); nub(-.42, .88, .13); nub(-.72, .86, .02); }
  close(look, left); lamp(hx, hy, hz, 240 * m, look, 1.1 * left);
  /* drops come off the tail, and now and then a twinkle */
  if (!q.gone && q.trav > q.shed && S(look, 'shed') > 0) { q.shed = q.trav + rand(90, 150) / S(look, 'shed'); const i = N - 3, b = side * (Math.random() < .5 ? 1 : -1); drip(hx + U[i], hy + V[i] * UP, hz + V[i] * HIGH, q.dx * 90 - q.dy * b * 70, q.dy * 90 + q.dx * b * 70, 20, R * rand(.2, .27), .2, look, 260); }
  if (!q.gone && q.trav > q.glint) { q.glint = q.trav + 420; const i = 5; twinkle(hx + U[i], hy + V[i] * UP, hz + V[i] * HIGH + R * 1.2, 15, look); } }

/* world.js, once a picture */
function hexing(dt) { if (!kit()) return; G.rim(F('hex.rim'));
  for (const q of drops = fly(drops, dt)) { const k = q.t / q.life, r = q.r * (1 - k * k), v = Math.hypot(q.vx, q.vy, q.vz), u = q.vx, w = q.vy * UP + q.vz * HIGH, l = Math.hypot(u, w) || 1, s = r * (1.1 + Math.min(1.8, v / 260)); if (r < .6) continue; G.open(q.x, q.y, q.z, pal(q.look)); G.dot(0, 0, r, true); G.dot(-u / l * s - w / l * r * .5, -w / l * s + u / l * r * .5, r * .12); close(q.look, .45 * (1 - k)); }
  for (const [s, q] of shots) { q.t += dt; if (!q.seen) { q.gone += dt / .11; if (q.gone >= 1) { shots.delete(s); continue; } } q.seen = false; wisp(q, dt); }
  for (const [key, h] of hands) { h.t += dt; h.on = h.seen ? Math.min(1, h.on + dt / .07) : h.on - dt / .15; h.seen = false; if (h.on <= 0) { hands.delete(key); continue; } hand(h); }
  for (const q of splats) { drawSplat(q); q.t += dt; } splats = splats.filter(q => q.t < q.life);
  for (const q of stars) { q.t += dt; if (q.t > 0 && q.t < q.life) { const k = q.t / q.life; G.twinkle(q.x, q.y, q.z, q.size * (k < .3 ? .3 + k / .3 * .7 : 1 - smooth(.3, 1, k)), q.turn + k * .7, pal(q.look)); } } stars = stars.filter(q => q.t < q.life);
  for (const p of plays) p(dt); if (plays.length) plays = plays.filter(p => !p.done);
  G.frame(); }
const hexClear = () => { hands.clear(); shots.clear(); splats = []; drops = []; stars = []; plays = []; };

/* in the library (library.js). A show asks for the pieces every picture, like a champion's file would */
let plays = []; const show = f => { let t = 0; const p = dt => { if (f(t, p) === false) p.done = true; t += dt; }; plays.push(p); };
const charge = (p, key, T, x, y) => t => { if (t > T) return false; hexHand(key, x, y, p.z, t / T); };
env.lib({ name: 'Goo magic, a whole shot', kind: 'Magic', use: "hexHand(u, x, y, z, k, look) while the hand charges, hexOff(x, y, z, dx, dy, look) as it leaves, hexShot(s, x, y, z, dx, dy, look) every picture, hexHit(x, y, z, dx, dy, look) where it lands. look: { size: 1, body: '#c25cff' }", play: p => { const key = {}, x = p.x - p.dx * 100, y = p.y - p.dy * 100, T = .35, far = 520, v = 1700; let off = false; show(t => { if (t < T) { hexHand(key, x, y, p.z, t / T); return; } if (!off) { off = true; hexOff(x, y, p.z, p.dx, p.dy); } const d = (t - T) * v; if (d < far) { hexShot(key, x + p.dx * d, y + p.dy * d, p.z, p.dx, p.dy); return; } hexHit(x + p.dx * far, y + p.dy * far, p.z, p.dx, p.dy); return false; }); } });
env.lib({ name: 'Goo round a hand', kind: 'Magic', use: 'hexHand(key, x, y, z, k, look) every picture, k from 0 to 1', play: p => show(charge(p, {}, 1.6, p.x, p.y)) });
env.lib({ name: 'Goo splat', kind: 'Magic', use: "hexHit(x, y, z, dx, dy, { hit: 62, hitTime: .35, body: '#c25cff' })", play: p => hexHit(p.x, p.y, p.z, p.dx, p.dy) });
return { hexHand, hexOff, hexShot, hexHit, hexing, hexClear }; };
