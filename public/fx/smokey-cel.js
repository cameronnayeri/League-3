'use strict';
/* smokey in style 2, after the clips Cameron picked on 2026-12-24: black smoke that opens inside the fire, rings of flame that close from one spot, a thin film of oil.
   The drawings are made by people/Cameron/drawn/smokey.js and played by fx/drawn.js. Here is what plays when. What is not in here is drawn the current way.
   How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md. Oil and fire on the street are smokeStreet() in fx/smokey.js, here is only their pattern */
(window.Restyle ||= {})['smokey-cel'] = D => {
const { env, use, TAU, clamp, mix, out, held, dice, spot, flat, line, kite, CARD, GROUND, UP } = D;
const FIRE = D.palette('smokey', { DEEP: '#e63a16', LIT: '#ff9f2c', CORE: '#fff0b6', GHOST: '#43131a' });
const OIL = D.palette('smokey oil', { DEEP: '#1d2947', LIT: '#5f7bab', CORE: '#d3e2f6', GHOST: '#10162b', MID: '#2f4270', DARK: '#141c34' });
const SMOKE = D.palette('smokey smoke', { DEEP: '#76808c', LIT: '#b4bec8', CORE: '#eef2f5', GHOST: '#4a525c' });

/* a field of drawn flames, one row in front of the other, each fat low down with one tip and a bend like an S. They grow, let go and come back elsewhere, on dark burning ground. A new drawing 16 times a second */
const PATTERN = `
vec4 fireAt(vec2 w, float edge, float big, float heat) { float T = floor(uTime * 16.0) / 16.0, calm = soft(w / 150.0 + vec2(0.0, -T * 0.25)), rim = big * (1.0 - smoothstep(20.0, 90.0, edge));
  float glow = soft(w / vec2(96.0, 70.0) + vec2(T * 0.5, -T * 0.3)) * 0.7 + soft(w / vec2(31.0, 24.0) - vec2(0.0, T * 0.7)) * 0.3; vec3 c = mix(uF[0], uF[1], 0.18 * step(0.5, glow) + 0.3 * step(0.68, glow)); float full = 0.0; if (heat > 0.25) c = uF[1]; if (heat > 0.6) c = uF[2]; if (heat > 0.86) c = uF[3];
  float r0 = floor(w.y / 36.0);
  for (int j = 0; j < 4; j++) { float row = r0 - float(j), off = h2(vec2(row, 3.0)), c0 = floor(w.x / 62.0 - off);
    for (int i = -1; i < 2; i++) { vec2 k = vec2(c0 + float(i), row); float a = h2(k), f = T * (1.5 + 0.6 * a) + a * 9.0, n = mod(floor(f), 53.0), u = fract(f), b = h2(k + vec2(n, n * 3.0)); if (b < 0.4 - 0.32 * rim - 0.3 * calm - heat * 0.4 + 0.22 * step(heat, -0.5)) continue;
      float tall = (52.0 + 78.0 * h2(k + vec2(n * 2.0, 7.0))) * pow(sin(3.14159 * (0.12 + 0.86 * u)), 0.7) * (1.0 + 0.3 * heat), y = (w.y - (row + 0.6 * h2(k + 5.0)) * 36.0 - 30.0 * u * u) / tall; if (y < 0.0 || y > 1.0) continue;
      float side = b > 0.7 ? 1.0 : -1.0, x = w.x - (k.x + off + 0.5 + 0.5 * (a - 0.5)) * 62.0 - side * tall * 0.15 * sin(y * 3.8 + 0.4), half1 = (15.0 + 13.0 * a) * (1.0 - 0.35 * u) * (1.0 + 0.5 * heat), v = half1 * (y < 0.22 ? sqrt(y / 0.22) : pow((1.0 - y) / 0.78, 1.2)) - abs(x); if (v <= 0.0) continue;
      full = 1.0; c = uF[1]; if (v > half1 * (0.26 + 0.3 * u - 0.2 * heat)) c = uF[2]; if (v > half1 * (0.56 + 0.5 * u - 0.3 * heat) && y > 0.07) c = uF[3]; } }
  return vec4(c, clamp(soft(w / 40.0) * 0.55 + 0.4 * full, 0.0, 1.0)); }
/* a thin film on dark wet ground: light lines that make uneven cells. They drift, get thin, and break here and there. A new drawing 12 times a second */
vec3 oilAt(vec2 w) { float T = floor(uTime * 12.0) / 12.0 * 0.32; vec2 q = w / vec2(74.0, 56.0); q += 0.8 * (vec2(soft(q * 0.9 + T), soft(q * 0.9 - T + 7.0)) - 0.5) + 0.34 * vec2(soft(q * 2.3 - T), soft(q * 2.3 + T + 4.0)); vec2 g = floor(q); float a = 9.0, b = 9.0;
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 k = g + vec2(float(i), float(j)); float r = h2(k), s = h2(k + 17.0); vec2 d = k + 0.5 + 0.4 * vec2(sin(T * 2.0 + r * 6.28), cos(T * 1.7 + s * 6.28)) - q; float l = length(d) * (0.6 + 0.9 * r); if (l < a) { b = a; a = l; } else if (l < b) b = l; }
  float n = soft(w / 88.0 + T), line = b - a, wide = 0.02 + 0.13 * smoothstep(0.34, 0.8, n); vec3 c = uO[0]; if (soft(q * 0.7 + vec2(3.0, -T)) > 0.55) c = uO[1]; if (line < wide + 0.05) c = mix(uO[0], vec3(0.0), 0.3); if (line < wide) c = uO[2]; if (line < wide * 0.42 && n > 0.62) c = uO[3]; return c; }`;
const F0 = D.PALETTE[FIRE], O0 = D.PALETTE[OIL];
const S = env.smokeStreet('Jerry: street, style 2', PATTERN, [F0.GHOST, F0.DEEP, F0.LIT, F0.CORE], ['#17203a', '#273658', '#5f7bab', '#cfdff4']);
S.load(); // asked for as soon as he is seen, so it is there before his first oil
let things = []; // models to show in this picture, without an ink line
const model = (name, o) => { const m = window.W3 && window.W3.model(name); if (m) things.push({ model: m, ...o }); };

/* ---------- the drawings ---------- */
const SHEETS = ['smlit', 'smpool', 'smlow', 'smkick', 'smrun', 'smburn', 'smblaze', 'smspark', 'smash', 'smflick'];
/* only his first kit plays these, and they are 400 MB on the graphics card. They wait until somebody has it */
const FIRST = ['smburst', 'smring', 'smwide', 'smsplash', 'smoil', 'smspin', 'smcig'];
let first = false;
env.drawnFor('smokey', SHEETS, { style: 'cel' });
env.drawnFor('smokey', FIRST, { style: 'cel', when: () => first });
const show = (name, o) => env.drawn({ name, dx: 1, dy: 0, z: 5, ...o });
const fades = (x, y, power, n = 7) => ({ x, y, color: D.PALETTE[FIRE].LIT, k: Array.from({ length: n }, (_, i) => power * (1 - i / n)) });
/* a ring of fire: the far half stands behind whoever is in it, the near half in front. DEEP: as in drawn/smokey.js */
const DEEP = .72, ring = (name, x, y, r, stays) => { show(name, { x, y: y + r * DEEP, big: 1, stays }); show(name, { x, y: y - r * DEEP, stays }); };
/* true as long as a zone is there. It stops a little earlier, so the last flames go out together with it */
const lasts = (q, early = .4) => () => q.left > early && env.NOW - q.at < .12;
/* clumps of flame that stand on the street now: [x, y, until when] */
let lows = [];
const clump = (x, y, q, d) => { lows = lows.filter(o => o[2] > env.NOW); if (lows.some(o => Math.hypot(o[0] - x, o[1] - y) < 62)) return; lows.push([x, y, env.NOW + d]); show('smlow', { x, y, big: Math.round(x + y) & 1, stays: lasts(q) }); };
/* yours or theirs, just outside the edge */
const team = (q, r, a = 1) => { for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + .2; D.K.low.strip(2, [q.ix, q.iy, 5], GROUND, Array.from({ length: 11 }, (_, j) => { const c = b + j / 10 * .82; return [Math.cos(c) * (r + 7), Math.sin(c) * (r + 7), 2.6, 2.6]; }), q.team ? '#ff4438' : '#4d7dff', a); } };
/* a spot of the trail is a bit wider or slimmer than the next, so its edge is never a ruler's */
const uneven = z => z.r * (.9 + .16 * env.rnd(Math.round(z.x) % 91, Math.round(z.y) % 89));
/* the fire runs along the trail in jumps: a few spots catch at the same moment. From the ones before to the furthest new ones goes a piece of racing fire, both ways if it runs both ways */
let lit = [], before = [], litAt = 0;
const races = e => { lit.push({ x: e.x, y: e.y }); };
function racing() {
  if (!lit.length) return;
  if (env.NOW - litAt > .4 || env.NOW < litAt) before = [];
  const near = (p, L) => L.reduce((m, o) => { const d = Math.hypot(o.x - p.x, o.y - p.y); return d < m.d ? { d, o } : m; }, { d: 1e9, o: null }), heads = [];
  for (const p of lit.map(p => ({ ...p, from: near(p, before) })).sort((a, b) => b.from.d - a.from.d)) {
    const { d, o } = p.from;
    if (!o || d < 60 || d > 320 || near(p, heads).d < 120) continue;
    heads.push(p); show('smrun', { x: (o.x + p.x) / 2, y: (o.y + p.y) / 2, dx: p.x - o.x, dy: p.y - o.y, near: 40, light: fades(p.x, p.y, .5) });
  }
  before = lit; lit = []; litAt = env.NOW;
}

/* ---------- burning people: what lies in front of them and what lies behind ---------- */
function burns(t, x, y, hot, m) {
  m.x = x; m.y = y; m.at = env.NOW; m.hot = hot;
  if (m.on === hot && !m.out) return;
  m.on = hot; m.out = false;
  const size = (t.sz || 1) * (t.kind === 'champ' ? .74 : .52), name = hot ? 'smblaze' : 'smburn', here = () => env.NOW - m.at < .12, o = { name, x, y, dx: 1, dy: 0, stays: () => here() && !m.out && m.hot === hot, at: () => ({ x: m.x, y: m.y, z: 4, size }) };
  env.drawn({ ...o, big: 1 }); env.drawn({ ...o, near: 200 });
}

/* ---------- smoke: one ribbon that remembers where the tip was. Wide where it faces us, narrow where it turns over ---------- */
function ribbon(m, p, { life = 1.5, rise = 78, wide = 7.5 } = {}) { const T = env.NOW; (m.way ||= []); if (T < (m.last || 0) - .01 || T - (m.last || 0) > .15) m.way = []; /* a gap: it starts anew, or a straight line runs from there to here */ const l = m.way[m.way.length - 1]; if (!l || T - l[3] > .045) m.way.push([...p, T]); m.last = T; while (m.way.length && T - m.way[0][3] > life) m.way.shift(); if (m.way.length < 3) return;
  /* when he runs, only the last bit of it stays with him and thins out, or it is pulled into a long hair behind him */
  const far = []; for (let i = m.way.length - 1, d = 0, b = p; i >= 0; b = m.way[i--]) { d += Math.hypot(m.way[i][0] - b[0], m.way[i][1] - b[1]); far[i] = clamp((1 - d / 95) * 2.2, 0, 1); }
  const P = m.way.map(([x, y, z, t0], i) => { const a = T - t0, k = a / life, s = 15 * k ** .7, X = x - p[0] + s * Math.sin(t0 * 3.4 + k * 2.4) + 9 * k * Math.sin(t0 * 7), Y = (y - p[1]) * UP[1] + (z - p[2] + rise * out(k, 1.6)) * UP[2], w = wide * Math.sin(Math.PI * Math.min(1, k * .97 + .03)) ** .7 * (.24 + .76 * Math.abs(Math.sin(t0 * 2.9 + 1))); return [X, Y, (w + .5) * far[i], (w * .7 + .5) * far[i]]; }).filter((q, i) => far[i] > 0);
  P.push([0, 0, .8, .8]); const B = D.K.air; B.strip(3, p, CARD, P, D.C.DEEP, .8); B.strip(4, p, CARD, P.map(([x, y, a, b]) => [x + a * .22, y, a * .55, b * .55]), D.C.LIT, .95); }

/* ---------- things that fly ---------- */
/* turned to the way it goes, and no longer than the way it has already gone. long: how far the drawing reaches back */
const flies = (q, name, long) => { q.at = env.NOW; if (q.on) return; q.on = 1; const b = { ...D.along(q.dx, q.dy), dry: true }; show(name, { x: q.C[0], y: q.C[1], z: 88, dx: q.dx, dy: q.dy, turn: 1, stays: () => env.NOW - q.at < .05, at: () => ({ x: q.C[0], y: q.C[1], z: 88, b: { ...b, u: b.u.map(v => v * Math.min(1, (q.went + 30) / long)) } }) }); };

/* where the can will land: the whole circle at once, and a fill that is full when it does */
const lands = (q, k) => { const a = Math.min(1, q.t / .08), C = [q.ix, q.iy, 4]; D.K.low.round(0, C, GROUND, q.r, D.C.DEEP, .28 * a); D.K.low.round(1, C, GROUND, q.r * k, D.C.DEEP, .4 * a); team(q, q.r - 5, a); };
const canAt = (z, k) => [z.fx + (z.x - z.fx) * k, z.fy + (z.y - z.fy) * k, 130 * (1 - k) + Math.sin(k * Math.PI) * 190];
const gone = q => clamp(1 - q.left / .32, 0, 1);

return {
  basic: {
    loose(u) { show('smflick', { x: u.x + u.fx * 30, y: u.y + u.fy * 30, z: 92, near: 60, size: .7 }); },
    hit(u, t) { const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, r = (t.r || 30) * .3; show('smspark', { x: t.x - dx / d * r, y: t.y - dy / d * r, z: t.kind === 'champ' ? 84 : t.kind === 'building' ? 90 : 60, dx, dy, near: 120, light: fades(t.x, t.y, .4, 4) }); } },
  shot: {
    auto(q) { flies(q, 'smash', 105); },
    cig(q) { flies(q, 'smcig', 250); model('cigarette', { x: q.C[0], y: q.C[1], z: 88, face: env.faceOf(q.dx, q.dy), roll: env.NOW * 24, scale: 430 }); env.light({ x: q.C[0], y: q.C[1], z: 70, r: 220, color: D.PALETTE[FIRE].LIT, power: .5 }); } },
  show: {
    flick(e, u) { show('smflick', { x: u.x + u.fx * 26, y: u.y + u.fy * 26, z: 100, near: 60, size: e.v === 'flare' ? 1.2 : 1 }); },
    cigpop(e, u) { show('smburst', { x: e.x, y: e.y, dx: e.x - u.x, dy: e.y - u.y, light: fades(e.x, e.y, 1.1, 9) }); },
    lob() { },
    splash(e) { show('smsplash', { x: e.x, y: e.y, big: 1 }); },
    ignite(e) { show('smlit', { x: e.x, y: e.y, big: 1, light: fades(e.x, e.y, 1.1, 9) }); },
    spread(e) { races(e); },
    pour(e, u) { if (!(u.stT > 0)) show('smkick', { x: u.x, y: u.y, z: 40, dx: u.fx, dy: u.fy }); },
    breath(e) { show('smflick', { x: e.x, y: e.y, z: 60, near: 120, size: 1.6, light: fades(e.x, e.y, .8) }); } },
  zone: {
    /* the can in the air: a thin trail along its arc, and where it will land */
    can(q, z) { use(OIL); const k = q.k; model('jerrycan', { x: canAt(z, k)[0], y: canAt(z, k)[1], z: canAt(z, k)[2], face: env.faceOf(z.x - z.fx, z.y - z.fy), roll: -k * 9, scale: 135 }); lands(q, k);
      /* oil glugs out of it: one rope of it, that swells and narrows, and tears into long drops further back */
      const P = canAt(z, k), at = f => { const c = canAt(z, Math.max(0, f)), u = (k - f) * z.d; return [c[0] - P[0], (c[1] - P[1]) * UP[1] + (c[2] - P[2] - 230 * u * u) * UP[2]]; }, long = Math.min(k, .3), fat = f => (5 + 14 * Math.max(0, Math.sin(f * 15 - k * 9)) ** 1.6) * (1 - f) ** .5 * Math.min(1, .5 + f * 4); if (k < .04) return;
      const R0 = line(f => at(k - .02 - f * long), fat, 30), g = dice(q.seed); D.K.air.strip(3, P, CARD, R0, D.C.MID); D.K.air.strip(4, P, CARD, R0.slice(1, 28).map(([x, y, w]) => [x, y, w * .02, w * .68]), D.C.LIT); D.K.air.strip(5, P, CARD, R0.slice(3, 18).map(([x, y, w]) => [x, y, -w * .28, w * .52]).map(v => v[3] + v[2] > 1.2 ? v : [v[0], v[1], 0, 0]), D.C.CORE);
      for (let i = 0; i < 4; i++) { const f = k - .36 - i * .075; if (f < .02) break; const a = at(f), b = at(f + .035), r = [9, 6, 8, 5][i]; D.K.air.strip(3, P, CARD, kite(a[0], a[1] + g(-10, 10), Math.atan2(b[1] - a[1], b[0] - a[0]), r * 3.4, r, .7), i % 2 ? D.C.LIT : D.C.MID); } },
    oil(q, z) { use(OIL); S.puddle(z, z.r * (1 - (1 - Math.min(1, z.t * 5)) ** 3), gone(q)); team(q, q.r, 1 - gone(q)); model('jerrycan', { x: z.x, y: z.y, z: 12, face: z.x * .01, roll: 1.5708, scale: 135 * clamp(q.left * 4, .01, 1) }); },
    slick(q, z) { S.oil(z.x, z.y, uneven(z) * (1 - (1 - Math.min(1, z.t * 6)) ** 3), gone(q)); },
    /* oil on fire. half: a spot of the trail, which has no ring */
    flame(q, z) {
      const g = gone(q), trail = !!z.half; q.at = env.NOW;
      S.oil(z.x, z.y, trail ? uneven(z) : z.r, Math.max(g, q.t > .2 ? 1 : 0));
      S.fire(z.x, z.y, (trail ? uneven(z) : z.r) * mix(.35, 1, out(q.t / .16)), { gone: g, calm: 1, big: !trail, rim: 0 });
      if (!q.on) { q.on = 1; if (trail) clump(z.x, z.y, q, z.d); else ring('smpool', z.x, z.y, z.r, lasts(q)); }
      if (!trail) team(q, q.r, 1 - g);
      env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.PALETTE[FIRE].LIT, power: (trail ? .15 : .7) * (1 - g) }); },
    ember(q, z) {
      const g = gone(q); q.at = env.NOW;
      S.fire(z.x, z.y, z.r * mix(.4, 1, out(q.t / .12)), { gone: g, calm: 1, rim: 0 });
      if (!q.on) { q.on = 1; ring('smring', z.x, z.y, z.r, lasts(q)); }
      team(q, q.r, 1 - g);
      env.light({ x: z.x, y: z.y, z: 50, r: z.r * 2.2, color: D.PALETTE[FIRE].LIT, power: .7 * (1 - g) }); },
    /* his R. A thin sheet of oil goes round with him while the pool shoots out, then bands of fire wind round over it, and the edge burns */
    spill(q, z) {
      const g = gone(q), e = z.t - z.half, R = z.r, LAG = window.Cast.FIRELAG, b = { u: [Math.cos(z.fx), Math.sin(z.fx), 0], v: [-Math.sin(z.fx), Math.cos(z.fx), 0] }, flat = name => show(name, { x: z.x, y: z.y, z: 9, big: 1, at: () => ({ x: z.x, y: z.y, z: 9, b }) });
      q.at = env.NOW; if (e < z.fy + .4) S.splash(z, g); team(q, R, 1 - g);
      if (e < 0) { if (!q.on) { q.on = 1; flat('smoil'); }
        use(OIL); for (let i = 0; i < env.DROPS; i++) { const o = env.dropOf(z, i), f = z.t / o.life; if (f >= 1) continue; const h = 60 * (1 - f) + Math.sin(f * Math.PI) * (o.high ? 150 : 45) + 6, d = o.d * R * f, s = 5 + o.size * 3.2, P = [z.x + Math.cos(o.a) * d, z.y + Math.sin(o.a) * d, h]; D.K.air.round(3, P, CARD, s, D.C.DEEP); D.K.air.round(4, spot(P, CARD, -s * .25, s * .3), CARD, s * .4, D.C.LIT); } return; }
      if (q.on !== 2) { q.on = 2; flat('smspin'); q.pits = Array.from({ length: 11 }, (_, i) => { const a = i * 2.39996 + .7, m = Math.sqrt((i + 1) / 12) * .82; return { x: z.x + Math.cos(a) * R * m, y: z.y + Math.sin(a) * R * m }; }); }
      S.fire(z.x, z.y, R, { gone: g, calm: 1, rim: 0, sweep: [z.fx, e, z.fy] });
      q.pits = q.pits.filter(p => { if (!(window.Cast.spill(z, p.x, p.y).lit > .1)) return true; clump(p.x, p.y, q, q.left); return false; });
      if (!q.edge && e > z.fy + LAG) { q.edge = 1; ring('smwide', z.x, z.y, R, lasts(q)); }
      if (e < z.fy + LAG) { const a = z.fx + TAU * (e / z.fy) - .5; env.light({ x: z.x + Math.cos(a) * R * .6, y: z.y + Math.sin(a) * R * .6, z: 60, r: 340, color: D.PALETTE[FIRE].LIT, power: .8 }); }
      env.light({ x: z.x, y: z.y, z: 60, r: R * 1.2, color: D.PALETTE[FIRE].LIT, power: .6 * (1 - g) * Math.min(1, e / z.fy) }); } },
  body(u, x, y, dt, m) { if (u.def) first = u.def.kit.vKind === 1; const p = env.smokeTips.get(u.id); if (p) { use(SMOKE); m.smoke ||= {}; ribbon(m.smoke, p); use(FIRE); D.K.top.round(5, p, CARD, 3.4 + .7 * Math.sin(env.NOW * 5), D.C.LIT); env.smokeTips.delete(u.id); }
    /* pouring: a stream out of the can behind him, and low streaks that show how fast he is */
    if (dt > 0) { const vx = (x - (m.x ?? x)) / dt, vy = (y - (m.y ?? y)) / dt, v = Math.hypot(vx, vy); m.go = v > 60 ? [vx / v, vy / v] : null; m.x = x; m.y = y; }
    if (u.eS === 1 && m.go) { use(OIL); const [dx, dy] = m.go, s = held(env.NOW, 16), g = dice(s % 97 + 3), b = D.along(-dx, -dy), C = [x - dx * 26, y - dy * 26, 62]; D.K.air.strip(3, C, CARD, line(f => [-dx * 46 * f, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 4 + 7 * Math.sin(f * 7 - s) ** 2 * f + 5 * f, 8), D.C.DEEP); D.K.air.strip(4, C, CARD, line(f => [-dx * 46 * f - 2, -dy * 46 * f * UP[1] - 58 * UP[2] * f * f], f => 1.6 + 2.4 * f, 8), D.C.LIT);
      D.under(() => { for (const o of [-1, 1]) D.K.top.strip(3, [x - dx * 34 - dy * o * 30, y - dy * 34 + dx * o * 30, 30 + g(-10, 10)], b, kite(0, 0, 0, g(60, 120), g(5, 8), .15), o > 0 ? D.C.LIT : D.C.MID); }); } },
  on(t, x, y, dt, m) { if (!t.burn || t.dead) { m.out = true; return; } burns(t, x, y, !!t.burn.hot, m); },
  step(dt, items) { racing(); S.flush(items); for (const o of things) items.push(o); things = []; },
  clear() { things = []; lows = []; lit = []; before = []; env.smokeTips.clear(); },
  off: ['burning', 'smoke'] }; };
