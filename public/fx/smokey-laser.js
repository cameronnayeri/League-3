'use strict';
/* smokey in style 5: fire as hard, straight blades of light on black glowing street, oil as dark cut glass with glints running over it. What is not in here is drawn the current way.
   How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md. Oil and fire on the street are smokeStreet() in fx/smokey.js, here is only their pattern */
(window.Restyle ||= {})['smokey-laser'] = D => {
const { env, play, use, TAU, clamp, mix, out, pop, leave, dice, spot, turned, hot, dart, shards, broken, pierced, flat, leaf, line, kite, arc, CARD, GROUND, UP, GLOW } = D;
const FIRE = D.palette('smokey hot', { DEEP: '#ff3a0c', LIT: '#ffa82a', CORE: '#fff3c8', DARK: '#8f1a0a', H3: '#ff3206', H4: '#ff5c1c' });
const OIL = D.palette('smokey glass', { DEEP: '#274a86', LIT: '#7fb0e6', CORE: '#eaf5ff', DARK: '#152544', H3: '#1f4f9c', H4: '#3f78c4' });
const SMOKE = D.palette('smokey haze', { DEEP: '#5f6c7c', LIT: '#a9b8c8', CORE: '#f3f7fa' });

/* blades of light, one row in front of the other: straight sides, widest low down, one tip. Each is there at once, stands, and thins out */
const PATTERN = `
vec4 fireAt(vec2 w, float edge, float big, float heat) { float T = uTime, calm = soft(w / 150.0 + vec2(0.0, -T * 0.25)), rim = big * (1.0 - smoothstep(20.0, 90.0, edge));
  vec3 c = uF[0]; vec2 p = w / vec2(190.0, 120.0), z0 = vec2(p.x + p.y, p.x - p.y); c = mix(uF[0], uF[1], 0.26 * step(0.62, h2(floor(z0 * 1.4) + 3.0))); float full = 0.0; if (heat > 0.25) c = uF[1]; if (heat > 0.6) c = uF[2]; if (heat > 0.86) c = uF[3];
  float r0 = floor(w.y / 40.0);
  for (int j = 0; j < 4; j++) { float row = r0 - float(j), off = h2(vec2(row, 3.0)), c0 = floor(w.x / 54.0 - off);
    for (int i = -1; i < 2; i++) { vec2 k = vec2(c0 + float(i), row); float a = h2(k), f = T * (1.7 + 0.7 * a) + a * 9.0, n = mod(floor(f), 53.0), u = fract(f), b = h2(k + vec2(n, n * 3.0)); if (b < 0.42 - 0.34 * rim - 0.25 * calm - heat * 0.4) continue;
      float up = min(1.0, u * 7.0), z = max(0.0, (u - 0.4) / 0.6); z *= z; float tall = (58.0 + 88.0 * h2(k + vec2(n * 2.0, 7.0))) * up * (1.0 - 0.45 * z) * (1.0 + 0.3 * heat), y = (w.y - (row + 0.6 * h2(k + 5.0)) * 40.0 - 40.0 * z) / tall; if (y < 0.0 || y > 1.0) continue;
      float x = w.x - (k.x + off + 0.5 + 0.5 * (a - 0.5)) * 54.0 - (b - 0.7) * 0.7 * y * tall, half1 = (8.0 + 13.0 * a) * (1.0 - z) * (1.0 + 0.6 * heat), v = half1 * (y < 0.24 ? y / 0.24 : (1.0 - y) / 0.76) - abs(x); if (v <= 0.0) continue;
      full = 1.0; c = uF[1]; if (v > half1 * 0.22) c = uF[2]; if (v > half1 * (0.46 + 0.4 * z)) c = uF[3]; } }
  return vec4(c, clamp(h2(floor(z0 * 5.0)) * 0.55 + 0.4 * full, 0.0, 1.0)); }
vec3 oilAt(vec2 w) { vec2 q = w / vec2(120.0, 74.0), c = floor(q), f = q - c, best = c; float d1 = 9.0, d2 = 9.0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(float(i), float(j)), o = g + 0.5 + 0.8 * (vec2(h2(c + g), h2(c + g + 31.7)) - 0.5) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; best = c + g; } else d2 = min(d2, d); }
  /* cut glass: flat faces, and now and then a glint runs over all of them, each face a little earlier or later */
  float h = h2(best + 3.0), run = fract((w.x + w.y * 0.6) / 620.0 - uTime * 0.42 + h * 0.17); vec3 col = h > 0.62 ? uO[1] : mix(uO[0], uO[1], h > 0.3 ? 0.45 : 0.0); if (run < 0.1) col = mix(uO[1], uO[2], 0.45); if (run > 0.012 && run < 0.04) col = uO[2]; if (run > 0.02 && run < 0.028) col = uO[3]; if (d2 - d1 < 0.05 && h > 0.5) col = mix(col, uO[2], 0.5); return col; }`;
const S = env.smokeStreet('Smokey: street, style 5', PATTERN, ['#2a0a08', '#ff3a0c', '#ffa82a', '#fff6d4'], ['#0f1a30', '#1d3156', '#7fb0e6', '#eaf5ff']);
S.load(); // asked for as soon as he is seen, so it is there before his first oil
let things = [];
const model = (name, o) => { const m = window.W3 && window.W3.model(name); if (m) things.push({ model: m, ...o }); };

/* ---------- pieces ---------- */
/* a blade that stands under everybody. The glowing ones (hot) are drawn over people, so only quick things use those */
const blade = (C, a, len, w, heat = 1, b = CARD) => flat(D.K.top, C, b, kite(0, 0, a, len, w, .24), { lead: .1, heat });
const blades = (q, r, n, H, left, at) => D.under(() => { for (let i = 0; i < n; i++) { const per = .5 + (i % 5) * .06, f = env.NOW / per + i * .618, u = f % 1, g = dice(q.seed + i * 3.17 + Math.floor(f) % 97 * 7.7), a = g(0, TAU), m = r * Math.sqrt(g(.05, .86)), z = leave(u, .4, 1), h = H * (i % 3 ? g(.5, .85) : g(1, 1.4)) * Math.min(1.1, pop(u * per, .04)) * (1 - .5 * z) * left; if (h < 6 || (at && !at(a, m))) continue; blade([q.ix + Math.cos(a) * m, q.iy + Math.sin(a) * m, 5 + 26 * z], Math.PI / 2 + g(-.24, .24), h, H * .14 * (1 - z)); } });
const team = (q, r, a = 1) => { for (let i = 0; i < 4; i++) { const b = i / 4 * TAU + .3; D.K.low.strip(2, [q.ix, q.iy, 5], GROUND, Array.from({ length: 13 }, (_, j) => { const c = b + j / 12 * 1.35, w = 3.4 * Math.sin(Math.PI * (.06 + .88 * j / 12)) ** .5; return [Math.cos(c) * (r + 7), Math.sin(c) * (r + 7), w, w]; }), q.team ? '#ff4438' : '#4d7dff', a); } };
/* the glow lies behind everybody, so nobody turns orange in it */
const flash = (C, r, k, c = 'H3') => { if (k > 0) D.under(() => D.K.air.round(0, C, CARD, r, D.C[c], .75 * k, GLOW, .1)); };

/* ---------- what happens once ---------- */
/* the cigarette lands: a fan of light that leans the way it flew, stands, and slides apart. A broken ring runs out to the reach */
const burst = (q, t) => { const A = q.area, C = [q.x, q.y - 6, 6], lean = -q.dx * .4, h = 1 - t / .16; flash([q.x, q.y, 40], A * 1.7, h);
  D.under(() => { for (const [a, l, w, d] of [[.12, 1.75, 27, 0], [-.4, 1.25, 23, .008], [.62, 1.3, 21, .014], [-.92, .95, 17, .02], [1.1, 1, 16, .022]]) { const u = t - d, p = pop(u, .034), z = leave(u, .15, .42); if (u > 0 && z < 1) blade(spot(C, CARD, Math.cos(Math.PI / 2 - a + lean) * A * .7 * z, Math.sin(Math.PI / 2 - a + lean) * A * .7 * z), Math.PI / 2 - a + lean, A * l * p * (1 - .45 * z), w * (1 - z) ** .8, 1.2); } });
  const k = t / .34; if (k < 1) broken(q, [q.x, q.y, 8], GROUND, A * (.25 + .74 * out(k, 4.5)), 13 * (1 - k * k), 8, .8 * (1 - .4 * k)); shards(q, C, CARD, t, 10, 1500, 1.2, Math.PI / 2 + lean, .85); };
/* oil catches: the light runs out to the edge, and blades stand up behind it */
const catches = (q, t) => { const A = q.area, k = t / .32; flash([q.x, q.y, 30], A * 1.6, 1 - t / .22); if (k < 1) broken(q, [q.x, q.y, 8], GROUND, A * (.2 + .79 * out(k, 3.5)), 15 * (1 - k * k), 7, .82); D.under(() => { for (const [x, y, h, w, a, d] of [[-.1, .1, 1.1, 20, .05, 0], [.42, .2, .7, 16, -.12, .02], [-.52, 0, .8, 17, .14, .025], [.2, -.4, .5, 13, -.06, .04], [-.32, -.48, .42, 12, .1, .045], [.7, -.18, .45, 12, -.2, .05]]) { const u = t - d, p = pop(u, .034), z = leave(u, .16, .42); if (u > 0 && z < 1) blade([q.x + x * A, q.y + y * A, 5 + 70 * z], Math.PI / 2 + a, A * h * p * (1 - .4 * z), w * (1 - z) ** .8 * (A / 190), 1.2); } }); };
/* the can bursts: splinters of dark glass in a low crown, with a cold edge of light running out */
const splash = (q, t) => { const A = q.area, C = [q.x, q.y - 4, 5], k = t / .3; flash([q.x, q.y, 30], A, .6 * (1 - t / .14)); if (k < 1) broken(q, [q.x, q.y, 8], GROUND, A * (.2 + .79 * out(k, 3.5)), 9 * (1 - k * k), 7, .7);
  D.under(() => { for (const [a, l, w, heat] of [[.3, .85, 20, .4], [-.45, .62, 18, 0], [.95, .75, 15, .4], [-1.05, .85, 16, .4], [1.35, .55, 11, 0], [-.08, .45, 13, 1]]) { const p = pop(t, .034), z = leave(t, .13, .42), b = Math.PI / 2 - a; if (z < 1) blade(spot(C, CARD, Math.cos(b) * A * .6 * z, Math.sin(b) * A * .6 * z), b, A * l * p * (1 - .4 * z), w * (1 - z) ** .8, heat); } }); shards(q, C, CARD, t, 8, 1300, 1.3, Math.PI / 2, .7); };
const lighter = (q, t) => { flash(q.C, 100, 1 - t / .16); dart(q.C, CARD, 1.5, 78, 12, t, .32, .55); dart(q.C, CARD, 2.5, 42, 7, t, .24, .5, 8); dart(q.C, CARD, .5, 50, 7, t - .01, .24, .5, 8); dart(q.C, CARD, -.7, 32, 6, t - .01, .2, .5, 8); };
const flicks = size => (q, t) => { const C = [q.x + q.dx * 24, q.y + q.dy * 24, 92]; flash(C, 60 * size, .7 * (1 - t / .12)); for (const [a, l, w] of [[0, 88, 9], [.55, 46, 7], [-.5, 52, 7]]) dart(C, q.b, a, l * size, w * size ** .5, t, .22, .5, 10); };
const ashHit = (q, t) => { flash(q.E, 110, 1 - t / .1); pierced(q, t, .62); shards(q, q.E, q.w, t, 5, 1050, .6, 0, .75); };
const kick = (q, t) => D.under(() => { for (const [a, l, w, h] of [[0, 190, 15, .4], [.36, 125, 11, 0], [-.32, 145, 12, .4]]) { const p = pop(t, .034), z = leave(t, .1, .34), b = turned(q.f, Math.PI); if (z < 1) blade(spot([q.x, q.y, 8], b, Math.cos(a) * l * .6 * z, Math.sin(a) * l * .6 * z), a, l * p * (1 - .4 * z), w * (1 - z) ** .8, h, b); } });
const breath = (q, t) => { const k = t / .34; flash([q.x, q.y, 40], 200, 1 - t / .16); if (k < 1) broken(q, [q.x, q.y, 8], GROUND, 40 + 170 * out(k, 4), 13 * (1 - k * k), 6, .75); };

/* ---------- burning people: blades behind them, short ones at the feet ---------- */
function burns(t, x, y, on, m) { const s = (t.sz || 1) * (t.kind === 'champ' ? 1 : .7), seed = (t.id * 3.7) % 60, T = env.NOW; m.t = Math.min(1, (m.t || 0) + (env.FDT || 0) * 8); if (on) flash([x, y, 70], 135, .42, 'H4');
  const some = (n, per, f) => { for (let i = 0; i < n; i++) { const c = T / per + i * .43, u = c % 1; f(i, u, dice(seed + n * 7 + i * 2.3 + Math.floor(c) % 97 * 5.1), Math.min(1.1, pop(u * per, .035)) * m.t, leave(u, .4, 1)); } };
  D.under(() => { if (on) some(4, .56, (i, u, g, p, z) => { const side = i % 2 ? 1 : -1; blade([x + side * g(4, 26) * s, y + 4, 4 + 46 * z * s], Math.PI / 2 - side * g(.02, .16), 215 * s * g(.8, 1.1) * p * (1 - .4 * z), 21 * s * (1 - z) ** .8); });
    some(on ? 7 : 4, .46, (i, u, g, p, z) => { const side = i % 2 ? 1 : -1; blade([x + side * g(20, 44) * s, y - 8, 4 + 26 * z * s], Math.PI / 2 - side * g(.05, .4), (on ? 98 : 74) * s * g(.7, 1.2) * p * (1 - .4 * z), 10 * s * (1 - z) ** .8); }); });
  some(on ? 3 : 1, .5, (i, u, g, p, z) => blade([x + g(-32, 32) * s, y - 24 * s, 4], Math.PI / 2 + g(-.4, .4), 38 * s * p * (1 - .4 * z), 6 * s * (1 - z)));
  some(on ? 4 : 2, .8, (i, u, g) => hot([x, y, 20], CARD, kite(g(-46, 46) * s, (20 + 180 * u) * s, 1.57 + g(-.3, .3), 24 * (1 - u * .5), 3.6 * (1 - u * u), .5), { white: .4 })); }

/* ---------- smoke: straight slivers that rise one after the other, each turned a little ---------- */
function haze(m, p) { const T = env.NOW, n = m.n ||= []; if (T < (m.last || 0) - .01) n.length = 0; m.last = T; if (!n.length || T - n[n.length - 1].t > .13) { m.i = (m.i || 0) + 1; n.push({ t: T, p: [...p], i: m.i }); } while (n.length && T - n[0].t > 1.15) n.shift();
  for (const o of n) { const u = (T - o.t) / 1.15, side = o.i % 2 ? 1 : -1; flat(D.K.air, o.p, CARD, kite(side * 7 * out(u), 4 + 74 * out(u, 1.7), Math.PI / 2 - side * (.5 - .25 * u), (15 + 17 * u) * Math.min(1, u * 6), 3.6 * Math.sin(Math.PI * Math.min(1, u * .85 + .15)), .4), { lead: .2, heat: .9 - u, alpha: .9 }); } }

/* ---------- things that fly ---------- */
function flyer(q, len, w, { wide = 0 } = {}) { const t = q.t, long = Math.min(1, q.went / len + .2), g = dice(q.seed + Math.floor(env.NOW * 30)), H = D.K.hot; H.beam(0, q.C, q.b, -len * 1.25 * long, 18, w * 2.8, D.C.H3, .7); flash(q.C, w * 4, .5, 'H2'); if (wide) D.K.low.strip(1, [q.C[0], q.C[1], 5], q.f, kite(30, 0, Math.PI, len * 1.4 * long, wide, .1), D.C.DEEP, .24);
  hot(q.C, q.b, kite(w * 1.6, 0, Math.PI, len * long, w, .14), { white: .62, lead: 0 }); for (const y of [-1, 1]) hot(q.C, q.b, kite(-w * .6, y * w * 1.05, Math.PI - y * .03, len * .5 * long * g(.8, 1.2), w * .38, .2), { white: .4, lead: 0 });
  for (let j = 1; j < 6; j++) { const i = Math.floor(q.went / 62) - j, a = j / 6; if (i < 0) break; const d = dice(q.seed + i); hot(spot([q.x + q.dx * i * 62, q.y + q.dy * i * 62, q.C[2]], q.b, 0, d(-1.8, 1.8) * w), q.b, kite(0, 0, Math.PI, w * 3.4 * (1 - a * .5), w * .32 * (1 - a), .4), { white: .4 }); } }

/* where the can will land: the whole circle at once, and a fill that is full when it does */
const lands = (q, k) => { const a = Math.min(1, q.t / .08), C = [q.ix, q.iy, 4]; D.K.low.round(0, C, GROUND, q.r, D.C.DEEP, .28 * a); D.K.low.round(1, C, GROUND, q.r * k, D.C.DEEP, .4 * a); team(q, q.r - 5, a); };
const canAt = (z, k) => [z.fx + (z.x - z.fx) * k, z.fy + (z.y - z.fy) * k, 130 * (1 - k) + Math.sin(k * Math.PI) * 190];
const fresh = q => Math.min(1, q.t / .07), gone = q => clamp(1 - q.left / .32, 0, 1);
const edge = (q, r, w, n, left, way = 1) => { if (left > 0) broken(q, [q.ix, q.iy, 7], turned(GROUND, way * env.NOW * .35), r, w * left, n, .6); };

return {
  basic: {
    loose(u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .22, flicks(.7), { color: FIRE }); },
    hit(u, t) { const d = Math.hypot(t.x - u.x, t.y - u.y) || 1; play({ x: u.x, y: u.y, dx: t.x - u.x, dy: t.y - u.y, far: Math.max(0, d - (t.r || 30) * .3), z: t.kind === 'champ' ? 84 : t.kind === 'building' ? 90 : 60 }, .4, ashHit, { color: FIRE }); } },
  shot: {
    auto(q) { use(FIRE); q.C[2] = 88; flyer(q, 120, 8); },
    cig(q, s) { use(FIRE); q.C[2] = 88; model('cigarette', { x: q.C[0], y: q.C[1], z: 88, face: env.faceOf(q.dx, q.dy), roll: env.NOW * 24, scale: 430 }); flyer(q, 260, 17, { wide: s.w || 0 }); } },
  show: {
    flick(e, u) { if (e.v === 'flare') play({ x: e.x, y: e.y, C: [e.x + u.fx * 26, e.y + u.fy * 26, 104] }, .34, lighter, { color: FIRE }); else play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .24, flicks(1.3), { color: FIRE }); },
    cigpop(e, u) { play({ x: e.x, y: e.y, dx: e.x - u.x, dy: e.y - u.y, area: e.r }, .46, burst, { color: FIRE }); },
    lob(e, u) { play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .24, flicks(1.4), { color: OIL }); },
    splash(e, u) { play({ x: e.x, y: e.y, area: u.def.kit.wSize[1] }, .44, splash, { color: OIL }); },
    ignite(e) { play({ x: e.x, y: e.y, area: e.r }, .48, catches, { color: FIRE }); },
    spread(e) { play({ x: e.x, y: e.y }, .3, (q, t) => D.under(() => { const g = dice(q.seed), p = pop(t, .034), z = leave(t, .1, .3); blade([q.x + g(-14, 14), q.y - 6, 5 + 50 * z], Math.PI / 2 + g(-.2, .2), g(75, 110) * p * (1 - .4 * z), 13 * (1 - z) ** .8, 1.2); }), { color: FIRE }); },
    pour(e, u) { if (!(u.stT > 0)) play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .36, kick, { color: OIL }); },
    breath(e) { play({ x: e.x, y: e.y }, .36, breath, { color: FIRE }); } },
  zone: {
    can(q, z) { use(OIL); const k = q.k, P = canAt(z, k), k0 = Math.max(0, k - .36); model('jerrycan', { x: P[0], y: P[1], z: P[2], face: env.faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 9, scale: 135 }); lands(q, k); if (k < .03) return;
      const way = off => line(f => { const c = canAt(z, mix(k0, k, f)); return [c[0] - P[0], (c[1] - P[1]) * UP[1] + (c[2] - P[2]) * UP[2] + off * f]; }, f => (off ? 5 : 13) * leaf(f, .86), 14); flash(P, 85, .45, 'H4'); hot(P, CARD, way(0), { white: .34, lead: .9 }); for (const o of [22, -20]) hot(P, CARD, way(o), { white: .3, lead: .9 }); },
    oil(q, z) { use(OIL); const g = gone(q); S.puddle(z, z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), g); team(q, q.r, 1 - g); model('jerrycan', { x: z.x, y: z.y, z: 12, face: z.x * .01, roll: 1.5708, scale: 135 * clamp(q.left * 4, .01, 1) }); },
    slick(q, z) { S.oil(z.x, z.y, z.r * (1 - (1 - Math.min(1, z.t * 6)) ** 3), gone(q)); },
    flame(q, z) { use(FIRE); const g = gone(q), trail = !!z.half; S.oil(z.x, z.y, z.r, Math.max(g, q.t > .2 ? 1 : 0)); S.fire(z.x, z.y, z.r * mix(.35, 1, out(q.t / .12)), { gone: g, heat: 1 - q.t / .18, big: !trail }); blades(q, z.r * .92, trail ? 1 : 10, trail ? 66 : 84, fresh(q) * (1 - g)); if (!trail) { team(q, q.r, 1 - g); edge(q, z.r - 4, 5, 4, (1 - g) * fresh(q)); } env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: (trail ? .15 : .8) * (1 - g) }); },
    ember(q, z) { use(FIRE); const g = gone(q); S.fire(z.x, z.y, z.r * mix(.4, 1, out(q.t / .08)), { gone: g, heat: .5 - q.t / .14 }); blades(q, z.r * .92, 8, 72, fresh(q) * (1 - g)); team(q, q.r, 1 - g); edge(q, z.r - 4, 5, 4, (1 - g) * fresh(q)); env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.C.LIT, power: .5 * (1 - g) }); },
    /* his R: a long cold blade goes round with him while the oil shoots out, then a white hot one sweeps over it. Its tip is the reach, and it is where the oil is lit in that moment */
    spill(q, z) { const g = gone(q), e = z.t - z.half, n = window.Cast.flood(z), R = z.r, C = [z.x, z.y, 10]; if (e < z.fy + .4) S.splash(z, g); team(q, R, 1 - g);
      const sweep = (a, r, w, long, x, white) => { for (const [f, k, l, off] of [[.95, 1, 1, 0], [.7, .45, .72, .14], [.5, .3, .5, .3]]) hot(C, GROUND, arc(0, 0, r * f, a - off - long * l * (1 - .5 * x), a - off, w * k * (1 - x) ** .8, .84, 28), { white: white * (1 - x), lead: .88 }); };
      if (e < 0) { use(OIL); const a = env.turnOf(z).a, x = leave(z.t, z.half * .5, z.half); sweep(a, R * Math.min(1, .3 + .72 * n), 26, mix(.4, 2, Math.min(1, z.t * 5)), x, .3);
        for (let i = 0; i < env.DROPS; i += 2) { const o = env.dropOf(z, i), f = z.t / o.life; if (f >= 1) continue; const d = o.d * R * f, s = 14 + o.size * 9; hot([z.x + Math.cos(o.a) * d, z.y + Math.sin(o.a) * d, 60 * (1 - f) + Math.sin(f * Math.PI) * (o.high ? 150 : 45) + 6], D.along(Math.cos(o.a), Math.sin(o.a)), kite(0, 0, 0, s, s * .16, .6), { white: .4 }); } return; }
      use(FIRE); S.fire(z.x, z.y, R, { gone: g, sweep: [z.fx, e, z.fy] }); blades(q, R * .94, 28, 92, 1 - g, (a, m) => window.Cast.spill(z, z.x + Math.cos(a) * m, z.y + Math.sin(a) * m).lit > .08);
      const s = e - window.Cast.FIRELAG, k = s / z.fy, x = leave(s, z.fy * .9, z.fy + .26); if (x < 1 && k > -.1) { const a = z.fx + TAU * Math.min(1.02, k); sweep(a, R, 38, mix(.25, 1.9, clamp(e / .3, 0, 1)), x, .4); const P = [z.x + Math.cos(a) * R * .85, z.y + Math.sin(a) * R * .85]; flash([...P, 20], 130, .6 * (1 - x), 'H4'); env.light({ x: P[0], y: P[1], z: 60, r: 300, color: D.C.LIT, power: .7 * (1 - x) });
        const G = dice(q.seed + 8); for (let i = 0; i < 14; i++) { const a0 = z.fx + TAU * (i + .5) / 14, u = s - z.fy * (i + .5) / 14, die = u / G(.2, .38), r = R * G(.6, .98), go = 150 * out(die), l = G(36, 68), w = G(5, 8); if (u < 0 || die >= 1) continue; const c = Math.cos(a0), i1 = Math.sin(a0); hot(C, GROUND, kite(c * r - i1 * go, i1 * r + c * go, a0 + 1.45, l * (1 - die * .4), w * (1 - die * die), .68)); } }
      if (k >= 1) edge(q, R - 5, 6, 6, (1 - g) * Math.min(1, (k - 1) * 6)); env.light({ x: z.x, y: z.y, z: 60, r: R * 1.2, color: D.C.LIT, power: .7 * (1 - g) * Math.min(1, e / z.fy) }); } },
  body(u, x, y, dt, m) { const p = env.smokeTips.get(u.id); if (p) { use(SMOKE); haze(m.haze ||= {}, p); use(FIRE); const s = 5 + Math.sin(env.NOW * 5); flat(D.K.top, p, CARD, kite(-s, 0, 0, s * 2, s * .55, .5), { lead: .5 }); env.smokeTips.delete(u.id); }
    if (dt > 0) { const vx = (x - (m.x ?? x)) / dt, vy = (y - (m.y ?? y)) / dt, v = Math.hypot(vx, vy); m.go = v > 60 ? [vx / v, vy / v] : null; m.x = x; m.y = y; }
    if (u.eS === 1 && m.go) { use(OIL); const [dx, dy] = m.go, g = dice(Math.floor(env.NOW * 30) % 97 + 3), C = [x - dx * 26, y - dy * 26, 62], b = D.along(-dx, -dy), end = [-dx * 46, -dy * 46 * UP[1] - 56 * UP[2]], a = Math.atan2(end[1], end[0]); flat(D.K.air, C, CARD, kite(0, 0, a, Math.hypot(...end) * g(.95, 1.1), 7, .7), { lead: .7 }); D.under(() => { for (const o of [-1, 1]) blade([x - dx * 34 - dy * o * 30, y - dy * 34 + dx * o * 30, 30 + g(-8, 8)], 0, g(80, 150), 5.5, o > 0 ? 1 : .3, b); }); } },
  on(t, x, y, dt, m) { if (!t.burn || t.dead) { m.t = 0; return; } use(FIRE); burns(t, x, y, !!t.burn.hot, m); },
  step(dt, items) { S.flush(items); for (const o of things) items.push(o); things = []; },
  clear() { things = []; env.smokeTips.clear(); },
  off: ['burning', 'smoke'] }; };
