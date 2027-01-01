/* Ike's Q, R and backstab mark in style 2, made with the generators of the particle studio (kit.js, studio/angle.js, pierce.js, comet.js, spurt.js) in his colors. public/fx/ike-cel.js plays them.
   ikelunge: his Q, the one stab where he lands, one hard blade straight ahead. Baked one way and larger than he needs, the game turns it and makes it smaller
   ikepierce: the first one he stabs on the way (Q). The blade goes in flat and comes out of their back
   ikerush: his R dash, blood torn along behind him
   ikegore: his R hits, they burst open behind. big: it kills
   ikeback: the crescent behind somebody whose back is open. Blood that beats like a heart, a loop, lying on the street. x is the way behind them */
const STEEL = { light: '#ffffff', mid: '#b9c4de', dark: '#a8163a', glowCol: '#c01c40' }, GORE = { light: '#ffd9cc', mid: '#dc1426', dark: '#6a0818', glowCol: '#c80f28' }, IKE = {}, ike = (k, f) => IKE[k] ||= f(), grade = f => Math.round(((f / Math.PI * 180) % 360 + 360) % 360);
const put = (e, d, x = 0, y = 0) => d < 0 || d >= e.n ? [] : e.draw(d).map(l => ({ ...l, f: (X, Y) => l.f(X - x, Y - y) }));
function ikelunge(d) { const e = ike('lunge', () => Studio.make('angle', { ...STEEL, angle: 0, way: 'cw', lean: 90, corners: 2, turn: 46, sharpen: 30, length: 350, width: 58, fat: 66, mix: 0, nicks: 70, chips: 2, brittle: 130, thinning: 95, tailFirst: 80, scraps: 4, scrapSize: 150, second: 0, grow: 4, n: 11, seed: 3, glow: 40 })); return put(e, d + 2 /* the stab hurts at once: the first drawing is already half out */, 140, -14); }
function ikepierce(d, { f }) { const e = ike('pierce' + f, () => Studio.make('pierce', { ...GENS.pierce.presets.find(p => p.name === 'Needle').set, ...STEEL, angle: grade(f), hit: 96, body: 64, blade: 190, blades: f < -.1 ? 5 : 3, bladeWide: 110, flat: 1, drops: 5, glow: 40 })); return put(e, d); }
function ikerush(d) { const e = ike('rush', () => Studio.make('comet', { ...GORE, light: '#ff6a5e', glowCol2: '#5a0614', angle: 0, far: 300, speed: 72, head: 13, long: 220, fins: 170, finH: 46, finL: 150, teeth: 3, kick: 160, life: 7, dashes: 8, dashL: 70, dashW: 5, hitOn: 0, core: 14, seed: 4, glow: 50 })); return put(e, d, 150, 0); }
function ikegore(d, { f, big }) { const k = big ? 1.3 : 1, e = ike('gore' + big + f, () => ({ hit: Studio.make('pierce', { ...GENS.pierce.presets.find(p => p.name === 'Shatter').set, ...GORE, angle: grade(f), size: 100 * k, hit: 130, body: 70, blade: 175, spread: 24, flat: 1, last: 5, drops: 10, glow: 55 }), wet: Studio.make('spurt', { ...GENS.spurt.presets.find(p => p.name === 'Big').set, angle: grade(f), size: 88 * k, seed: 5, dark: '#5e0818', mid: '#a30d24', light: '#ff7a78' }) })); return [...put(e.wet, d - 1), ...put(e.hit, d)]; }

/* ---------- the crescent: 4 drawings to splash down, 40 that go round (one calm heartbeat, 1.6 seconds), 7 to run apart. Cameron found the first, stronger beat distracting: CALM is how much of it is left ---------- */
const IN = 4, ROUND = 40, CALM = .4, OUT = 7, REACH = 104, HALF = 62 * Math.PI / 180;
const bump = (t, at, up, down) => { let q = ((t - at) % 1 + 1) % 1; return q < up ? Math.sin(q / up * Math.PI / 2) : Math.max(0, 1 - (q - up) / down) ** 2; };
const heart = t => CALM * (bump(t, 0, .1, .34) + .5 * bump(t, .25, .08, .34));
/* where drops are thrown off: angle, how far, how thick, how late */
const THROWN = [[.27, 22, 5, .02]];
/* the two halves run a little unlike: 0 on one side, 1 on the other, soft in the middle or there is a notch */
const other = a => .5 - .5 * Math.tanh(a * 7);
function ikeback(d) { const go = d < IN ? 0 : d < IN + ROUND ? (d - IN) / ROUND : 0, grow = d < IN ? [.34, .8, 1.12, 1.05][d] : 1, end = d >= IN + ROUND ? (d - IN - ROUND + 1) / (OUT + .5) : 0, open = HALF * Math.min(1, grow);
  /* the beat starts in the middle and runs out to both points */
  const push = a => end ? .15 * (1 - end) : heart(go - Math.abs(a) * .1), flow = a => { let v = 0; for (const [n, m, s] of [[1.7, 1.2, 1.3], [3.6, .7, 4.1]]) v += m * Math.sin((Math.abs(a) * n - go) * TAU + s + 1.7 * other(a)); return v; };
  const width = a => { const q = Math.abs(a) / open; return q >= 1 ? -3 * (q - 1) * REACH * .2 : Math.max(0, 1 - q * q) ** .72; };
  const outer = a => REACH + 5 + width(a) * (4 + 11 * push(a)) - end * 7 * (1 + .6 * Math.sin(a * 9 + 2)), inner = a => REACH + 5 - width(a) * (17 + 15 * push(a) + 2.8 * flow(a)) + end * 34 * (.75 + .5 * Math.sin(a * 6.5 + 1));
  const drops = []; for (const [a, far, r, late] of THROWN) { const t = d < IN ? -1 : end ? -1 : ((go - late) % 1 + 1) % 1, x = Math.cos(a), y = Math.sin(a), R0 = outer(a) - 3; if (t < 0) continue; const k = 1 - (1 - Math.min(1, t / .34)) ** 2, tip = R0 + far * k, s = r * (t < .22 ? 1 : 1 - (t - .22) / .24); if (s <= .4) continue;
    if (t < .22) drops.push(line([[x * (R0 - 8), y * (R0 - 8), r * 1.5 * (1 - t / .3)], [x * (R0 + (tip - R0) * .55), y * (R0 + (tip - R0) * .55), r * .55 * (1 - t / .2)], [x * tip, y * tip, s]])); else drops.push(line([[x * (tip - s * 1.3), y * (tip - s * 1.3), s * .45], [x * tip, y * tip, s * .85]])); }
  if (end) for (const [i, a] of [-.95, -.55, -.1, .3, .62, .98].entries()) { const s = [5, 8, 6, 9, 5, 4][i] * Math.max(0, 1 - end * .9); drops.push(round(Math.cos(a) * REACH, Math.sin(a) * REACH, s, { s: 1.6, rot: a + Math.PI / 2, seed: i + 2 })); }
  if (d < IN && d) for (const [i, a] of [-.55, -.15, .4].entries()) drops.push(line([[Math.cos(a) * 96, Math.sin(a) * 96, 7], [Math.cos(a) * (112 + 14 * d), Math.sin(a) * (112 + 14 * d), [2, 3.5, 4.5, 2][i] * (1 - d * .15)]]));
  const wet = drops.length ? melt(drops, 5) : null, body = (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), over = (Math.abs(a) - open) * r, v = Math.max(r - outer(a), inner(a) - r, over) * .9; return wet && r > 60 ? smin(v, wet(x, y), 7) : v; };
  const beat = d < IN ? CALM : end ? 0 : Math.min(1, heart(go)), hue = Math.round(34 + 86 * beat).toString(16).padStart(2, '0'), low = Math.round(3 + 9 * beat).toString(16).padStart(2, '0');
  /* a dark skin, the blood, its lit side toward the middle of the curve, and a wet shine that runs along it */
  const lit = 7 + 5 * beat; return [{ col: '#4a0614', f: (x, y) => body(x, y) - 2.6, glow: `#${hue}${low}${low}`, slack: 6 }, { col: '#a30d24', f: body, slack: 6 },
    { col: '#d81a30', slack: 8, f: (x, y) => { const v = body(x, y) + 2.4; if (v > 3) return v; const r = Math.hypot(x, y) || 1; return Math.max(v, -body(x + x / r * lit, y + y / r * lit) * .8); } },
    { col: '#ffc2b4', slack: 8, f: (x, y) => { const v = body(x, y) + 4.6; if (v > 3) return v; const r = Math.hypot(x, y) || 1, a = Math.atan2(y, x), run = .5 + .5 * Math.sin((Math.abs(a) * 1.5 - go + .1 + .27 * other(a)) * TAU); return Math.max(v, r - inner(a) - 4.6 - 4.4 * run * (1 + .5 * beat), (run < .3 ? .3 - run : 0) * 40); } }]; }
