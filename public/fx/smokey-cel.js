'use strict';
/* smokey in style 2: flat fire eaten by round holes, glossy oil in three tones, smoke as one drawn ribbon. What is not in here is drawn the current way.
   How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md. Oil and fire on the street are smokeStreet() in fx/smokey.js, here is only their pattern */
(window.Restyle ||= {})['smokey-cel'] = D => {
const { env, play, use, TAU, clamp, mix, out, pop, leave, held, dice, spot, turned, behind, shard, slivers, flat, leaf, line, kite, arc, CARD, GROUND, STAND, UP, DISC } = D;
const FIRE = D.palette('smokey', { DEEP: '#e63a16', LIT: '#ff9f2c', CORE: '#fff0b6', GHOST: '#43131a' });
const OIL = D.palette('smokey oil', { DEEP: '#1d2947', LIT: '#5f7bab', CORE: '#d3e2f6', GHOST: '#10162b', MID: '#2f4270', DARK: '#141c34' });
const SMOKE = D.palette('smokey smoke', { DEEP: '#76808c', LIT: '#b4bec8', CORE: '#eef2f5', GHOST: '#4a525c' });

/* a field of drawn flames, one row in front of the other, each fat low down with one tip and a bend like an S. They grow, let go and come back elsewhere, on dark burning ground. A new drawing 16 times a second */
const PATTERN = `
vec4 fireAt(vec2 w, float edge, float big, float heat) { float T = floor(uTime * 16.0) / 16.0, calm = soft(w / 150.0 + vec2(0.0, -T * 0.25)), rim = big * (1.0 - smoothstep(20.0, 90.0, edge));
  vec3 c = mix(uF[0], uF[1], 0.34 * step(0.52, soft(w / vec2(52.0, 30.0) - vec2(0.0, T * 0.8)))); float full = 0.0; if (heat > 0.25) c = uF[1]; if (heat > 0.6) c = uF[2]; if (heat > 0.86) c = uF[3];
  float r0 = floor(w.y / 36.0);
  for (int j = 0; j < 4; j++) { float row = r0 - float(j), off = h2(vec2(row, 3.0)), c0 = floor(w.x / 62.0 - off);
    for (int i = -1; i < 2; i++) { vec2 k = vec2(c0 + float(i), row); float a = h2(k), f = T * (1.5 + 0.6 * a) + a * 9.0, n = mod(floor(f), 53.0), u = fract(f), b = h2(k + vec2(n, n * 3.0)); if (b < 0.4 - 0.32 * rim - 0.3 * calm - heat * 0.4) continue;
      float tall = (52.0 + 78.0 * h2(k + vec2(n * 2.0, 7.0))) * pow(sin(3.14159 * (0.12 + 0.86 * u)), 0.7) * (1.0 + 0.3 * heat), y = (w.y - (row + 0.6 * h2(k + 5.0)) * 36.0 - 30.0 * u * u) / tall; if (y < 0.0 || y > 1.0) continue;
      float side = b > 0.7 ? 1.0 : -1.0, x = w.x - (k.x + off + 0.5 + 0.5 * (a - 0.5)) * 62.0 - side * tall * 0.15 * sin(y * 3.8 + 0.4), half1 = (15.0 + 13.0 * a) * (1.0 - 0.35 * u) * (1.0 + 0.5 * heat), v = half1 * (y < 0.22 ? sqrt(y / 0.22) : pow((1.0 - y) / 0.78, 1.2)) - abs(x); if (v <= 0.0) continue;
      full = 1.0; c = uF[1]; if (v > half1 * (0.26 + 0.3 * u - 0.2 * heat)) c = uF[2]; if (v > half1 * (0.56 + 0.5 * u - 0.3 * heat) && y > 0.07) c = uF[3]; } }
  return vec4(c, clamp(soft(w / 40.0) * 0.55 + 0.4 * full, 0.0, 1.0)); }
vec3 oilAt(vec2 w) { float T = uTime * 0.22; vec2 q = w / vec2(230.0, 92.0); q += 0.35 * vec2(soft(q * 1.3 + T), soft(q * 1.1 - T + 9.0)); float n = soft(q * 1.6 + vec2(T, 0.0)), m = soft(q * 1.6 + vec2(T, 0.13));
  vec3 c = uO[0]; if (n > 0.52) c = uO[1]; if (n > 0.8 && m > 0.6) c = uO[2]; if (n > 0.89) c = uO[3]; return c; }`;
const F0 = D.PALETTE[FIRE], O0 = D.PALETTE[OIL];
const S = env.smokeStreet('Smokey: street, style 2', PATTERN, [F0.GHOST, F0.DEEP, F0.LIT, F0.CORE], ['#17203a', '#273658', '#5f7bab', '#cfdff4']);
S.load(); // asked for as soon as he is seen, so it is there before his first oil
let things = []; // models to show in this picture, without an ink line
const model = (name, o) => { const m = window.W3 && window.W3.model(name); if (m) things.push({ model: m, ...o }); };

/* ---------- pieces ---------- */
/* one tongue of flame from x, y on: fat low down, bent like an S, one sharp tip */
const tongue = (x, y, h, w, bend, lean = 0) => line(f => [x + lean * h * f + bend * h * .3 * Math.sin(f * 3.6), y + h * f], f => w * leaf(f, .24) * (f < .02 ? .3 : 1), 8);
/* short flames that lick up inside a circle and lie under everybody. at(a, r): false where it does not burn yet */
const licks = (q, r, n, H, left, at) => D.under(() => { const t = held(env.NOW, 16) / 16; for (let i = 0; i < n; i++) { const per = .46 + (i % 5) * .06, f = t / per + i * .618, u = f % 1, g = dice(q.seed + i * 3.17 + Math.floor(f) % 97 * 7.7), a = g(0, TAU), m = r * Math.sqrt(g(.05, .86)), big = i % 3 ? g(.55, .85) : g(1, 1.35), h = H * big * Math.sin(Math.PI * (.12 + .86 * u)) ** .7 * left; if (h < 7 || (at && !at(a, m))) continue;
  flat(D.K.top, [q.ix + Math.cos(a) * m, q.iy + Math.sin(a) * m, 5], CARD, tongue(0, 9 * u * big, h, H * .2 * big * (1 - .45 * u), i % 2 ? 1 : -1, g(-.16, .16)), { lead: .1, heat: u < .55 ? 1 : .4 }); } });
/* yours or theirs, just outside the edge */
const team = (q, r, a = 1) => { for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + .2; D.K.low.strip(2, [q.ix, q.iy, 5], GROUND, Array.from({ length: 11 }, (_, j) => { const c = b + j / 10 * .82; return [Math.cos(c) * (r + 7), Math.sin(c) * (r + 7), 2.6, 2.6]; }), q.team ? '#ff4438' : '#4d7dff', a); } };
const under = f => (q, t, k) => D.under(() => f(q, t, k));

/* ---------- what happens once ---------- */
/* the cigarette lands: it opens at once, forward, stands for a moment, and is eaten */
const burst = under((q, t) => { const B = D.K.top, g = dice(q.seed), p = pop(t), z = leave(t, .16, .5), C = [q.x, q.y - 6, 5], A = q.area, lean = -q.dx * .4; behind([q.x, q.y, 40], A * 1.7, .9 * Math.max(0, 1 - t / .3));
  D.K.street.put(4, [q.x, q.y, 6], GROUND, A * (.35 + .65 * p), A * (.35 + .65 * p), q.seed, Math.min(1, t / .45), { heat: 1.3 });
  for (const [x, y, h, w, b, late] of [[-.06, .2, 1.45, 36, 1, 0], [.4, .12, .95, 27, -1, .01], [-.46, .06, 1.05, 28, 1, .012], [.7, -.12, .55, 19, 1, .02], [-.74, -.16, .5, 18, -1, .02], [.16, -.42, .5, 19, 1, .03]]) { const o = pop(t - late); if (o > .05) flat(B, [q.x + x * A, q.y + y * A, 5], CARD, tongue(0, A * .55 * z, A * h * o * (1 - .6 * z), w * (A / 160) * (1 - z) ** .7, b * (.75 + .6 * z), lean + x * .5 + g(-.08, .08)), { lead: .1, heat: 1.25 - z }); }
  for (const [a, l, w, c] of [[.12, 1.5, 24, 'DEEP'], [-.5, 1.05, 19, 'LIT'], [.72, 1.1, 17, 'MID'], [-1.05, .8, 12, 'DEEP'], [1.2, .72, 11, 'LIT']]) shard(B, c === 'LIT' ? 3 : 2, C, Math.PI / 2 - a + lean, A * l * p, w, .22 * out(t / .2) + .78 * z, D.C[c], g);
  if (t < .13) for (const [a, l] of [[0, .62], [.6, .4], [-.7, .36]]) B.strip(6, C, CARD, D.torn(Math.PI / 2 - a + lean, 0, A * l * (1 - leave(t, .05, .13)), 15), D.C.CORE); slivers(q, [q.x, q.y, 24], turned(CARD, Math.PI / 2 + lean), t, 12, 1.2, 1500, 5.5); });
/* oil catches: a few tall tongues shoot up all over the puddle and let go */
const catches = under((q, t) => { const A = q.area, g = dice(q.seed), p = pop(t), z = leave(t, .16, .48); behind([q.x, q.y, 30], A * 1.6, .8 * Math.max(0, 1 - t / .35)); D.K.street.put(4, [q.x, q.y, 6], GROUND, A * (.3 + .7 * p), A * (.3 + .7 * p), q.seed, Math.min(1, t / .42), { heat: 1.4 });
  for (const [x, y, h, w, b] of [[-.1, .1, 1, 31, 1], [.42, .22, .66, 23, -1], [-.52, -.02, .72, 24, 1], [.2, -.4, .5, 19, -1], [-.3, -.5, .4, 16, 1], [.68, -.2, .42, 15, 1]]) flat(D.K.top, [q.x + x * A, q.y + y * A, 5], CARD, tongue(0, A * .5 * z, A * h * p * (1 - .55 * z), w * (1 - z) ** .7 * (A / 190), b * (.8 + .5 * z), g(-.12, .12)), { lead: .1, heat: 1.2 - z }); });
/* the can bursts: oil thrown up and out in a low crown, one tall piece beside a short one */
const splash = under((q, t) => { const A = q.area, g = dice(q.seed), p = pop(t), z = leave(t, .14, .46), C = [q.x, q.y - 4, 5], tint = D.C;
  for (const [a, l, w, c] of [[.3, .78, 27, 'DEEP'], [-.45, .6, 24, 'MID'], [.95, .72, 19, 'MID'], [-1.05, .8, 20, 'DEEP'], [1.35, .55, 13, 'LIT'], [-.08, .42, 17, 'LIT']]) shard(D.K.top, c === 'LIT' ? 4 : 2, C, Math.PI / 2 - a, A * l * p, w, .2 * out(t / .2) + .8 * z, tint[c], g);
  for (let i = 0; i < 12; i++) { const a = g(0, TAU), v = g(.35, 1) * A * 1.9, x = q.x + Math.cos(a) * v * t, y = q.y + Math.sin(a) * v * t, h = 12 + g(260, 470) * t - 1050 * t * t, r = g(4, 10); if (h > 4) { D.K.top.round(4, [x, y, h], CARD, r, tint.DEEP); D.K.top.round(5, spot([x, y, h], CARD, -r * .25, r * .3), CARD, r * .42, tint.LIT); } } });
/* the lighter: one leaf of flame out of his fist, with a kick of sparks */
const lighter = (q, t) => { const p = pop(t), z = leave(t, .12, .34), g = dice(q.seed); behind(q.C, 95, .9 * (1 - t / .36)); flat(D.K.top, q.C, CARD, tongue(0, 26 * z, 74 * p * (1 - .6 * z), 17 * (1 - z) ** .7, .7, .1), { lead: .1, heat: 1.2 }); for (const [a, l, w] of [[2.4, 44, 8], [.55, 52, 8], [-.5, 30, 7]]) shard(D.K.top, 3, q.C, a, l * p, w, .2 + .8 * z, D.C.LIT, g); slivers(q, q.C, CARD, t, 6, 3.1, 520, 4); };
/* something leaves his hand: a short crescent the way it goes */
const flicks = (size, heat) => (q, t) => { const k = clamp(t / .09, 0, 1), z = leave(t, .1, .26), C = [q.x + q.dx * 20, q.y + q.dy * 20, 92], a = mix(1.5, -.35, out(k)); flat(D.K.top, C, q.b, arc(0, 0, 48 * size, a + 1.5 * k * (1 - z * .6), a, 11 * size * (1 - z), .75, 12), { lead: .85, heat }); if (heat > .5) slivers(q, spot(C, q.b, 20 * size, 0), q.b, t, 4, .6, 620, 4); };
/* ash hits: a small flat burst that goes on through them, and grey crumbs */
const ashHit = (q, t) => { const wide = 1 + .9 * Math.max(0, q.dy) /* away from the camera it opens up, or the body hides it */, p = pop(t), z = leave(t, .1, .34), g = dice(q.seed), C = spot(q.E, q.w, 12 * out(t / .2), 0), r = 62 * (.4 + .6 * p); behind(C, 95, .8 * Math.max(0, 1 - t / .2)); if (t < .3) { D.K.flame.put(0, C, CARD, r * 1.15, r * 1.15, q.seed + 3, .05 + .9 * z, { ghost: 1, alpha: .45 * (1 - z) }); D.K.flame.put(0, C, CARD, r, r, q.seed, .06 + .2 * out(t / .15) + .7 * z, { heat: 1.2 }); }
  for (const [a, l, w, c] of [[.08, 108, 15, 'LIT'], [-.6, 74, 13, 'DEEP'], [.8, 62, 11, 'DEEP']]) shard(D.K.top, c === 'LIT' ? 4 : 3, C, a * wide - .35 * (wide - 1), l * p * wide ** .5, w, .2 * out(t / .15) + .8 * z, D.C[c], g, q.w); slivers(q, C, q.w, t, 5, .8, 900, 4.5);
  use(SMOKE); for (let i = 0; i < 4; i++) { const a = g(-1, 1), d = 30 + g(180, 420) * (1 - Math.exp(-7 * t)) / 7 * 1.6, k = t / .34; if (k < 1) D.K.top.strip(3, C, q.w, kite(Math.cos(a) * d, Math.sin(a) * d, a + 5 * t, 15, 6 * (1 - k * k), .5), i % 2 ? D.C.LIT : D.C.DEEP); } };
/* he takes off with the can: oil kicked back low over the street */
const kick = under((q, t) => { const p = pop(t), z = leave(t, .1, .36), g = dice(q.seed), b = turned(q.f, Math.PI); for (const [a, l, w, c] of [[0, 175, 23, 'DEEP'], [.42, 120, 16, 'MID'], [-.38, 135, 17, 'LIT']]) shard(D.K.top, c === 'LIT' ? 3 : 2, [q.x, q.y, 8], a, l * p, w, .15 * out(t / .2) + .85 * z, D.C[c], g, b); });
/* R turns from oil to fire: a flash at his feet that races out */
const breath = under((q, t) => { const p = pop(t), z = leave(t, .1, .4); D.K.flame.put(0, [q.x, q.y, 6], GROUND, 190 * (.3 + .7 * p), 190 * (.3 + .7 * p), q.seed, .05 + .2 * p + .75 * z, { heat: 1.5 }); });

/* ---------- burning people ---------- */
function burns(t, x, y, hot, m) { const s = (t.sz || 1) * (t.kind === 'champ' ? 1 : .7), T = held(env.NOW, 14) / 14, seed = (t.id * 3.7) % 60; m.t = Math.min(1, (m.t || 0) + (env.FDT || 0) * 6);
  D.under(() => { const C = [x, y - 10, 4];
    /* hot: three big flames take turns behind them, a little higher than the head */
    if (hot) { behind([x, y, 70], 150, .75); for (let i = 0; i < 3; i++) { const f = T * 1.7 + i / 3, u = f % 1, g = dice(seed + 90 + i * 3.1 + Math.floor(f) % 97 * 2.3), side = Math.floor(f + i) % 2 ? 1 : -1; flat(D.K.top, [x, y + 6, 4], CARD, tongue(side * g(4, 26) * s, 34 * u * u * s, 218 * s * g(.85, 1.1) * Math.sin(Math.PI * (.16 + .82 * u)) ** .7 * m.t, 40 * s * (1 - .45 * u), side * .9, side * -.08), { lead: .1, heat: u < .7 ? 1 : .4 }); } }
    const n = hot ? 7 : 4; for (let i = 0; i < n; i++) { const per = .4 + i % 3 * .07, f = T / per + i * .43, u = f % 1, g = dice(seed + i * 2.3 + Math.floor(f) % 97 * 5.1), side = i % 2 ? 1 : -1, h = (hot ? 92 : 66) * s * g(.7, 1.25) * Math.sin(Math.PI * (.14 + .84 * u)) ** .7 * m.t; flat(D.K.top, C, CARD, tongue(side * g(18, 40) * s, 6 + 30 * u, h, 13 * s * (1 - .4 * u) * g(.8, 1.25), side, side * -.12), { lead: .1, heat: u < .6 ? 1 : .4 }); } });
  /* in front only low ones at the feet, and pieces that rise */
  for (let i = 0; i < (hot ? 3 : 1); i++) { const per = .5, f = T / per + i * .37 + .2, u = f % 1, g = dice(seed + 31 + i * 4.3 + Math.floor(f) % 97 * 3.1), h = 36 * s * g(.8, 1.2) * Math.sin(Math.PI * (.14 + .84 * u)); flat(D.K.top, [x, y - 24 * s, 4], CARD, tongue(g(-32, 32) * s, 0, h, 8.5 * s, i % 2 ? 1 : -1), { lead: .1 }); }
  for (let i = 0; i < (hot ? 5 : 2); i++) { const per = .8, f = env.NOW / per + i / (hot ? 5 : 2), u = f % 1, g = dice(seed + 60 + i * 2 + Math.floor(f) % 97 * 3.3); D.K.top.strip(4, [x, y, 20], CARD, kite(g(-46, 46) * s + 14 * Math.sin(u * 5 + i), (20 + 175 * u) * s, 1.57 + g(-.5, .5), 17 * (1 - u * .5), 5 * (1 - u * u), .5), i % 2 ? D.C.LIT : D.C.DEEP); } }

/* ---------- smoke: one ribbon that remembers where the tip was. Wide where it faces us, narrow where it turns over ---------- */
function ribbon(m, p, { life = 1.5, rise = 78, wide = 7.5 } = {}) { const T = env.NOW; (m.way ||= []); if (T < (m.last || 0) - .01) m.way = []; const l = m.way[m.way.length - 1]; if (!l || T - l[3] > .045) m.way.push([...p, T]); m.last = T; while (m.way.length && T - m.way[0][3] > life) m.way.shift(); if (m.way.length < 3) return;
  const P = m.way.map(([x, y, z, t0]) => { const a = T - t0, k = a / life, s = 15 * k ** .7, X = x - p[0] + s * Math.sin(t0 * 3.4 + k * 2.4) + 9 * k * Math.sin(t0 * 7), Y = (y - p[1]) * UP[1] + (z - p[2] + rise * out(k, 1.6)) * UP[2], w = wide * Math.sin(Math.PI * Math.min(1, k * .97 + .03)) ** .7 * (.24 + .76 * Math.abs(Math.sin(t0 * 2.9 + 1))); return [X, Y, w + .5, w * .7 + .5]; });
  P.push([0, 0, .8, .8]); const B = D.K.air; B.strip(3, p, CARD, P, D.C.DEEP, .8); B.strip(4, p, CARD, P.map(([x, y, a, b]) => [x + a * .22, y, a * .55, b * .55]), D.C.LIT, .95); }

/* ---------- things that fly ---------- */
function flyer(q, s, { w, h, dot, wide = 0 }) { const t = q.t, n = held(t, 20), F = D.K.flame, B = D.K.top, long = Math.min(1, q.went / (w * 1.4) + .16), W = w * long, fast = Math.exp(-t / .1), H = h * (1 - .25 * fast); behind(q.C, h * 1.9, .7); if (wide) D.K.low.strip(1, [q.C[0], q.C[1], 5], q.f, kite(20, 0, Math.PI, W * 1.9, wide, .12), D.C.DEEP, .26);
  F.put(2, spot(q.C, q.b, 10 - W * 1.18, 0), q.b, W * 1.2, H * 1.2, q.seed + 5, (n - 2) * .15 % 1, { ghost: 1, alpha: .5 }); F.put(2, spot(q.C, q.b, 14 - W, 0), q.b, W, H, q.seed, n * .15 % 1, { heat: 1.15 }); B.strip(5, q.C, q.b, kite(dot * 1.6, 0, Math.PI, dot * 4.2, dot * .62, .2), D.C.CORE);
  /* embers that stay where they were lost */
  for (let j = 1; j < 7; j++) { const i = Math.floor(q.went / 52) - j, a = j / 7; if (i < 0) break; const d = dice(q.seed + i); B.strip(3, spot([q.x + q.dx * i * 52, q.y + q.dy * i * 52, q.C[2] - 40 * a * a], q.b, 0, d(-.6, .6) * h), q.b, kite(0, 0, Math.PI + d(-.4, .4), d(.35, .75) * h * (1 - a * .6), h * .1 * (1 - a), .45), i % 3 ? D.C.DEEP : D.C.LIT); } }

/* where the can will land: the whole circle at once, and a fill that is full when it does */
const lands = (q, k) => { const a = Math.min(1, q.t / .08), C = [q.ix, q.iy, 4]; D.K.low.round(0, C, GROUND, q.r, D.C.DEEP, .28 * a); D.K.low.round(1, C, GROUND, q.r * k, D.C.DEEP, .4 * a); team(q, q.r - 5, a); };
const canAt = (z, k) => [z.fx + (z.x - z.fx) * k, z.fy + (z.y - z.fy) * k, 130 * (1 - k) + Math.sin(k * Math.PI) * 190];
const fresh = q => Math.min(1, q.t / .07), gone = q => clamp(1 - q.left / .32, 0, 1);

return {
  basic: {
    loose(u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(.8, .9), { color: FIRE }); },
    hit(u, t) { const d = Math.hypot(t.x - u.x, t.y - u.y) || 1; play({ x: u.x, y: u.y, dx: t.x - u.x, dy: t.y - u.y, far: Math.max(0, d - (t.r || 30) * .3), z: t.kind === 'champ' ? 84 : t.kind === 'building' ? 90 : 60 }, .36, ashHit, { color: FIRE }); } },
  shot: {
    auto(q, s) { use(FIRE); q.C[2] = 88; flyer(q, s, { w: 84, h: 29, dot: 9 }); },
    cig(q, s) { use(FIRE); q.C[2] = 88; model('cigarette', { x: q.C[0], y: q.C[1], z: 88, face: env.faceOf(q.dx, q.dy), roll: env.NOW * 24, scale: 430 }); flyer(q, s, { w: 172, h: 64, dot: 13, wide: s.w || 0 });
      use(SMOKE); const n = held(q.t, 20), L = Math.min(190, q.went); if (L > 60) D.K.air.strip(1, q.C, q.b, line(f => [-L * (.35 + .9 * f), 26 * Math.sin(f * 7 - n * .8) * (.3 + f)], f => .8 + 7 * Math.abs(Math.cos(f * 7 - n * .8)) * leaf(f, .4), 18), D.C.LIT, .6); } },
  show: {
    flick(e, u) { if (e.v === 'flare') play({ x: e.x, y: e.y, C: [e.x + u.fx * 26, e.y + u.fy * 26, 104] }, .36, lighter, { color: FIRE }); else play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(1.35, 1), { color: FIRE }); },
    cigpop(e, u) { play({ x: e.x, y: e.y, dx: e.x - u.x, dy: e.y - u.y, area: e.r }, .55, burst, { color: FIRE }); },
    lob(e, u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .26, flicks(1.7, .4), { color: OIL }); },
    splash(e, u) { play({ x: e.x, y: e.y, area: u.def.kit.wSize[1] }, .5, splash, { color: OIL }); },
    ignite(e) { play({ x: e.x, y: e.y, area: e.r }, .5, catches, { color: FIRE }); },
    spread(e) { play({ x: e.x, y: e.y, area: e.r }, .3, under((q, t) => { const z = leave(t, .1, .3), g = dice(q.seed); flat(D.K.top, [q.x, q.y - 6, 5], CARD, tongue(g(-14, 14), 24 * z, g(62, 92) * pop(t) * (1 - .5 * z), 17 * (1 - z) ** .7, g(0, 1) > .5 ? 1 : -1, g(-.15, .15)), { lead: .1, heat: 1.2 }); }), { color: FIRE }); },
    pour(e, u) { if (!(u.stT > 0)) play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .38, kick, { color: OIL }); },
    breath(e) { play({ x: e.x, y: e.y }, .42, breath, { color: FIRE }); } },
  zone: {
    /* the can in the air: a thick drawn trail along its arc, and where it will land */
    can(q, z) { use(OIL); const k = q.k; model('jerrycan', { x: canAt(z, k)[0], y: canAt(z, k)[1], z: canAt(z, k)[2], face: env.faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 9, scale: 135 }); lands(q, k);
      const P = canAt(z, k), n = 12, k0 = Math.max(0, k - .34), at = f => { const c = canAt(z, mix(k0, k, f)); return [c[0] - P[0], (c[1] - P[1]) * UP[1] + (c[2] - P[2]) * UP[2]]; }; if (k > .03) { D.K.air.strip(1, P, CARD, line(at, f => 27 * leaf(f, .8), n), D.C.GHOST, .5); flat(D.K.air, P, CARD, line(at, f => 18 * leaf(f, .85), n), { lead: .9, heat: .4 }); }
      const g = dice(q.seed); for (let i = 0; i < 6; i++) { const f = .12 + i * .13, u = (k - f) * z.d; if (u < 0) continue; const c = canAt(z, f), h = c[2] - 520 * u * u - 40 * u, r = g(4, 8); if (h > 5) { D.K.top.strip(3, [c[0] + g(-14, 14), c[1], h], CARD, kite(0, r * 2.2, -1.57, r * 4, r, .72), i % 2 ? D.C.MID : D.C.DEEP); } } },
    oil(q, z) { use(OIL); S.puddle(z, z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), gone(q)); team(q, q.r, 1 - gone(q)); model('jerrycan', { x: z.x, y: z.y, z: 12, face: z.x * .01, roll: 1.5708, scale: 135 * clamp(q.left * 4, .01, 1) }); },
    slick(q, z) { S.oil(z.x, z.y, z.r * (1 - (1 - Math.min(1, z.t * 6)) ** 3), gone(q)); },
    /* oil on fire. half: a spot of the trail, which has no ring */
    flame(q, z) { use(FIRE); const g = gone(q), r = z.r * mix(.35, 1, out(q.t / .12)), trail = !!z.half; S.oil(z.x, z.y, z.r, Math.max(g, q.t > .2 ? 1 : 0)); S.fire(z.x, z.y, r, { gone: g, heat: 1 - q.t / .22, big: !trail }); licks(q, z.r * .92, trail ? 1 : 11, trail ? 62 : 76, fresh(q) * (1 - g)); if (!trail) team(q, q.r, 1 - g); env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: (trail ? .15 : .7) * (1 - g) }); },
    ember(q, z) { use(FIRE); const g = gone(q); S.fire(z.x, z.y, z.r * mix(.4, 1, out(q.t / .08)), { gone: g, heat: .5 - q.t / .14 }); licks(q, z.r * .92, 8, 66, fresh(q) * (1 - g)); team(q, q.r, 1 - g); env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: .7 * (1 - g) }); },
    /* his R. First a great blade of oil goes round with him while the pool shoots out, then a blade of fire sweeps over it. Its outer edge is the reach, its head is where it is lit in that moment */
    spill(q, z) { const g = gone(q), e = z.t - z.half, n = window.Cast.flood(z), R = z.r, C = [z.x, z.y, 9]; if (e < z.fy + .4) S.splash(z, g); team(q, R, 1 - g);
      const round = (a, m) => ({ u: [Math.cos(a), Math.sin(a), 0], v: [Math.sin(a) * m, -Math.cos(a) * m, 0] });
      if (e < 0) { use(OIL); const k = z.t / z.half, a = env.turnOf(z).a, x = leave(z.t, z.half * .5, z.half), r = R * Math.min(1, .3 + .72 * n); D.under(() => { const b = round(a, 1); D.K.flame.put(3 + mix(.08, .32, Math.min(1, k * 3)), C, b, r * 1.02, r * 1.02, q.seed, x, { heat: .95 }); D.K.flame.put(3.2, C, round(a - .3, 1), r * .62, r * .62, q.seed + 4, Math.min(1, x + .1), { heat: .7 }); });
        for (let i = 0; i < env.DROPS; i++) { const o = env.dropOf(z, i), f = z.t / o.life; if (f >= 1) continue; const h = 60 * (1 - f) + Math.sin(f * Math.PI) * (o.high ? 150 : 45) + 6, d = o.d * R * f, s = 5 + o.size * 3.2, P = [z.x + Math.cos(o.a) * d, z.y + Math.sin(o.a) * d, h]; D.K.air.round(3, P, CARD, s, D.C.DEEP); D.K.air.round(4, spot(P, CARD, -s * .25, s * .3), CARD, s * .4, D.C.LIT); } return; }
      use(FIRE); const spin = [z.fx, e, z.fy]; S.fire(z.x, z.y, R, { gone: g, sweep: spin }); const at = (a, m) => window.Cast.spill(z, z.x + Math.cos(a) * m, z.y + Math.sin(a) * m).lit > .08; licks(q, R * .94, 30, 84, 1 - g, at);
      const s = e - window.Cast.FIRELAG, k = s / z.fy, x = leave(s, z.fy * .9, z.fy + .3); if (x < 1) { const a = z.fx + TAU * Math.min(1.02, k); D.under(() => { const grow = clamp(e / .3, .05, 1), f = 3 + .24 * grow, b = round(a, 1); if (k > -.1) { D.K.flame.put(f, C, round(a - .1, 1), R * 1.02, R * 1.02, q.seed + 2, x, { ghost: 1, alpha: .5 * (1 - x) }); D.K.flame.put(f, C, b, R * 1.03, R * 1.03, q.seed, x, { heat: 1.25 }); D.K.flame.put(3 + .18 * grow, C, round(a + .35, 1), R * .64, R * .64, q.seed + 9, Math.min(1, x + .1), { heat: .85 }); }
          const G = dice(q.seed + 8); for (let i = 0; i < 16; i++) { const a0 = z.fx + TAU * (i + .5) / 16, u = s - z.fy * (i + .5) / 16, die = u / G(.25, .45), r = R * G(.5, .98), go = 130 * out(die); if (u < 0 || die >= 1) continue; const c = Math.cos(a0), S1 = Math.sin(a0); D.K.top.strip(3, C, GROUND, kite(c * r - S1 * go, S1 * r + c * go, a0 + 1.57, G(30, 60) * (1 - die * .5), G(6, 10) * (1 - die * die), .6), i % 3 ? D.C.DEEP : D.C.LIT); } }); const P = [z.x + Math.cos(a) * R * .5, z.y + Math.sin(a) * R * .5]; env.light({ x: P[0], y: P[1], z: 60, r: 300, color: D.C.LIT, power: .7 * (1 - x) }); }
      env.light({ x: z.x, y: z.y, z: 60, r: R * 1.2, color: D.C.LIT, power: .6 * (1 - g) * Math.min(1, e / z.fy) }); } },
  body(u, x, y, dt, m) { const p = env.smokeTips.get(u.id); if (p) { use(SMOKE); m.smoke ||= {}; ribbon(m.smoke, p); use(FIRE); D.K.top.round(5, p, CARD, 3.4 + .7 * Math.sin(env.NOW * 5), D.C.LIT); env.smokeTips.delete(u.id); }
    /* pouring: a stream out of the can behind him, and low streaks that show how fast he is */
    if (dt > 0) { const vx = (x - (m.x ?? x)) / dt, vy = (y - (m.y ?? y)) / dt, v = Math.hypot(vx, vy); m.go = v > 60 ? [vx / v, vy / v] : null; m.x = x; m.y = y; }
    if (u.eS === 1 && m.go) { use(OIL); const [dx, dy] = m.go, s = held(env.NOW, 16), g = dice(s % 97 + 3), b = D.along(-dx, -dy), C = [x - dx * 26, y - dy * 26, 62]; D.K.air.strip(3, C, CARD, line(f => [-dx * 46 * f, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 4 + 7 * Math.sin(f * 7 - s) ** 2 * f + 5 * f, 8), D.C.DEEP); D.K.air.strip(4, C, CARD, line(f => [-dx * 46 * f - 2, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 1.6 + 2.4 * f, 8), D.C.LIT);
      D.under(() => { for (const o of [-1, 1]) D.K.top.strip(3, [x - dx * 34 - dy * o * 30, y - dy * 34 + dx * o * 30, 30 + g(-10, 10)], b, kite(0, 0, 0, g(60, 120), g(5, 8), .15), o > 0 ? D.C.LIT : D.C.MID); }); } },
  on(t, x, y, dt, m) { if (!t.burn || t.dead) { m.t = 0; return; } use(FIRE); burns(t, x, y, !!t.burn.hot, m); },
  step(dt, items) { S.flush(items); for (const o of things) items.push(o); things = []; },
  clear() { things = []; env.smokeTips.clear(); },
  off: ['burning', 'smoke'] }; };
