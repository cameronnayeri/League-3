'use strict';
/* Tarot in style 2. All of it is drawn (people/Cameron/drawn/tarot.js, which says what each sheet is and which of Cameron's picked clips it follows). This file only plays them at the right place.
   Clug's cards stay: they are in tarot.js, which leaves its own marks on the street out while 'marks' is in off below. How a style file works: restyle.js */
(window.Restyle ||= {})['tarot-cel'] = D => {
const { env } = D, SHEETS = ['tarslabs', 'tarslabm', 'tarslabl', 'tarstar', 'tarmoon', 'tarsun', 'tarwrap', 'tarline', 'tarsnap', 'tartie', 'tarsign', 'tarcircle', 'tarflame', 'tarchase', 'tarup', 'tardown', 'tarhit'];
const FLAT = { u: [1, 0, 0], v: [0, 1, 0] }, LONG = 400 /* how long the drawings of her line are */, RIM = 170 /* of the circle, as in drawn/tarot.js */, HALF = .72 * RIM;
const show = (name, o) => env.drawn({ name, stand: 1, quick: 1, dx: 1, dy: 0, ...o }), pos = (t, e) => { const p = env.POS && env.POS(t); return p || [e ? e.x : t.x, e ? e.y : t.y]; };
/* goes along with somebody. back: that much further away from the camera, so whoever it is about stands in front of it */
const with_ = (name, t, e, o = {}, back = 0) => { let [x, y] = pos(t, e); const at = () => { if (!t.dead) [x, y] = pos(t, e); return { x, y: y + back, z: (o.z || 0) + (o.b ? 0 : t.z || 0), b: o.b }; }; show(name, { x, y: y + back, ...o, at }); };
let later = [], snaps = [], calls = [];
const wait = (t, f) => later.push({ t, f }), stretched = (x, y, x2, y2) => { const l = Math.hypot(x2 - x, y2 - y) || 1, b = D.along((x2 - x) / l, (y2 - y) / l); return { b: { u: b.u.map(v => v * l / LONG), v: b.v, dry: true }, x: (x + x2) / 2, y: (y + y2) / 2 }; };
/* a landing of Q: the light on the card, and what stands up out of it, a little behind its middle so nobody on the card is covered */
const lands = (slab, name, size, color, power) => e => { show(slab, { x: e.x, y: e.y, z: 5, dx: e.dx, dy: e.dy, turn: 1, lie: 1 }); show(name, { x: e.x, y: e.y + 40, size }); env.light({ x: e.x, y: e.y, z: 80, r: 330, color, power }); };
return {
  show: {
    tarotstar: lands('tarslabs', 'tarstar', .8, '#ffdf62', .7), tarotmoon: lands('tarslabm', 'tarmoon', .9, '#a4c8ff', .8), tarotsun: lands('tarslabl', 'tarsun', 1.05, '#ff9a26', 1.1),
    tarotfool(e) { with_('tarwrap', e.t, e, { near: 170 }); with_('tarwrap', e.t, e, { big: 1 }, 14); },
    dodged(e) { show('tarhit', { x: e.x, y: e.y, z: 120, turn: 1, dx: 1, dy: .4 }); },
    tarotsnap(e) { const o = stretched(e.x, e.y, e.x2, e.y2); show('tarsnap', { x: o.x, y: o.y, z: 45, at: () => ({ ...o, z: 45 }) }); snaps.push({ ...e, t: env.NOW, had: new Set() }); env.light({ x: o.x, y: o.y, z: 70, r: 380, color: '#ff86bf', power: .8 }); },
    /* the sign, where the High Priestess is over them */
    foretold(e) { const t = e.t; if (t) show('tarsign', { x: e.x, y: e.y, size: .72, at: () => { const p = !t.dead && !t.judged && t.fore && env.tarot.placed.get(t.id); return p ? { ...p, y: p.y - 5 } : null; } }); },
    fated(e) { const t = e.t; if (!t) return; const p = env.tarot.placed.get(t.id), [x, y] = pos(t, e), dx = p ? p.x - x : 0, dy = p ? p.y - y : 0, z = p ? p.z : 210; let X = x, Y = y; show('tarsign', { big: 1, x, y, size: .85, at: () => { if (!t.dead) [X, Y] = pos(t, e); return { x: X + dx, y: Y + dy - 5, z }; } }); },
    /* the circle opens round her, and the fire comes when she is a third of the way */
    tarotcall(e, u) { const c = { u, id: u.id, t: env.NOW, on: true }, d = e.d || 2; calls.push(c); const stays = () => (c.on &&= !u.dead && env.NOW - c.t < d - .02 && (env.NOW - c.t < .3 || !!u.cast)), [x, y] = pos(u, e);
      show('tarcircle', { big: 1, x, y, z: 4, dx: 1, dy: 0, turn: 1, lie: 1, stays }); wait(d * .33, () => { if (!stays()) return; show('tarflame', { big: 1, x, y: y + HALF, stays }); show('tarflame', { x, y: y - HALF, stays }); }); },
    tarotpop(e) { if (!e.t) return; with_(e.good ? 'tarup' : 'tardown', e.t, e, {}, 26); const [x, y] = pos(e.t, e); env.light({ x, y, z: 90, r: 330, color: e.good ? '#ffdf62' : '#ff4a8d', power: 1 }); }
  },
  basic: { hit(u, t) { const [x, y] = pos(t); show('tarhit', { x, y, z: 85, dx: x - u.x, dy: y - u.y, turn: 1, size: 1.15, near: 60 }); } },
  /* the threads between her two cards, as long as the line waits. Everything else about zones is in tarot.js, so this never says it is done */
  zone: { tarotline(q, z) { q.last = env.NOW; if (!q.on) { q.on = 1; const o = stretched(z.fx, z.fy, z.x, z.y); show('tarline', { x: o.x, y: o.y, z: 70, stays: () => env.NOW - q.last < .06, at: () => ({ ...o, z: 70 }) }); } return false; } },
  on(t, x, y, dt, m) {
    /* whoever the snap has caught gets tied up */
    for (const s of snaps) { if (s.had.has(t.id) || t.team === (s.u && s.u.team)) continue; const dx = s.x2 - s.x, dy = s.y2 - s.y, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - s.x) * dx + (y - s.y) * dy) / l)); if (Math.hypot(x - s.x - dx * k, y - s.y - dy * k) > (s.wide || 100) / 2 + (t.r || 30) || t.inv > 0) continue; s.had.add(t.id); const size = t.kind === 'champ' ? 1 : .6; with_('tartie', t, null, { size }); with_('tartie', t, null, { big: 1, size }, 14); }
    /* a ring under everybody she calls, apart from herself: she has the circle */
    if (t.judged && !m.ring && !calls.some(c => c.on && c.id === t.id)) { m.ring = 1; with_('tarchase', t, null, { big: t.judged.good ? 0 : 1, z: 5, b: FLAT, stays: () => !!t.judged && !t.dead }); }
    if (!t.judged) m.ring = 0;
  },
  /* the sheets are only loaded when she is in the match */
  body() { if (!lands.soon) { lands.soon = 1; SHEETS.forEach(n => env.drawnSoon(n, /^tar(slab|circle)/.test(n) ? 1 : 0)); } },
  step(dt) {
    later = later.filter(q => (q.t -= dt) > 0 || (q.f(), false)); snaps = snaps.filter(s => env.NOW - s.t < .12); calls = calls.filter(c => env.NOW - c.t < 4 && env.NOW >= c.t); },
  clear() { later = []; snaps = []; calls = []; },
  off: ['marks']
}; };
