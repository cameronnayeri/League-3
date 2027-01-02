'use strict';
/* Tarot in style 2. All of it is drawn (people/Cameron/drawn/tarot.js, which says what each sheet is and which of Cameron's picked clips it follows). This file only plays them at the right place.
   The chariot, the tower and the hanged man of her new Q have no drawing yet and keep their plain marks. The sheets of what her old kit had (tarmoon, tarsign, tarcircle, tarflame,
   tarchase, tarup, tardown, tarslabm) are still baked and in git, for whoever draws the rest.
   Clug's cards stay: they are in tarot.js, which leaves its own marks on the street out while 'marks' is in off below. How a style file works: restyle.js */
(window.Restyle ||= {})['tarot-cel'] = D => {
const { env } = D, SHEETS = ['tarslabs', 'tarslabl', 'tarstar', 'tarsun', 'tarwrap', 'tarline', 'tarsnap', 'tartie', 'tarhit'];
for (const low of [0, 1]) env.drawnFor('tarot', SHEETS.filter(n => /^tarslab/.test(n) === !!low), { low, style: 'cel' });
const FLAT = { u: [1, 0, 0], v: [0, 1, 0] }, LONG = 400 /* how long the drawings of her line are */;
const show = (name, o) => env.drawn({ name, stand: 1, quick: 1, dx: 1, dy: 0, ...o }), pos = (t, e) => { const p = env.POS && env.POS(t); return p || [e ? e.x : t.x, e ? e.y : t.y]; };
/* goes along with somebody. back: that much further away from the camera, so whoever it is about stands in front of it */
const with_ = (name, t, e, o = {}, back = 0) => { let [x, y] = pos(t, e); const at = () => { if (!t.dead) [x, y] = pos(t, e); return { x, y: y + back, z: (o.z || 0) + (o.b ? 0 : t.z || 0), b: o.b }; }; show(name, { x, y: y + back, ...o, at }); };
let snaps = [];
const stretched = (x, y, x2, y2) => { const l = Math.hypot(x2 - x, y2 - y) || 1, b = D.along((x2 - x) / l, (y2 - y) / l); return { b: { u: b.u.map(v => v * l / LONG), v: b.v, dry: true }, x: (x + x2) / 2, y: (y + y2) / 2 }; };
/* a landing of Q: the light on the card, and what stands up out of it, a little behind its middle so nobody on the card is covered */
const lands = (slab, name, size, color, power) => e => { show(slab, { x: e.x, y: e.y, z: 5, dx: e.dx, dy: e.dy, turn: 1, lie: 1 }); show(name, { x: e.x, y: e.y + 40, size }); env.light({ x: e.x, y: e.y, z: 80, r: 330, color, power }); };
return {
  show: {
    tarotstar: lands('tarslabs', 'tarstar', .8, '#ffdf62', .7), tarotsun: lands('tarslabl', 'tarsun', 1.05, '#ff9a26', 1.1),
    tarotfool(e) { with_('tarwrap', e.t, e, { near: 170 }); with_('tarwrap', e.t, e, { big: 1 }, 14); },
    dodged(e) { show('tarhit', { x: e.x, y: e.y, z: 120, turn: 1, dx: 1, dy: .4 }); },
    tarotsnap(e) { const o = stretched(e.x, e.y, e.x2, e.y2); show('tarsnap', { x: o.x, y: o.y, z: 45, at: () => ({ ...o, z: 45 }) }); snaps.push({ ...e, t: env.NOW, had: new Set() }); env.light({ x: o.x, y: o.y, z: 70, r: 380, color: '#ff86bf', power: .8 }); }
  },
  basic: { hit(u, t) { const [x, y] = pos(t); show('tarhit', { x, y, z: 85, dx: x - u.x, dy: y - u.y, turn: 1, size: 1.15, near: 60 }); } },
  /* the threads between her two cards, as long as the line waits. Everything else about zones is in tarot.js, so this never says it is done */
  zone: { tarotline(q, z) { q.last = env.NOW; if (!q.on) { q.on = 1; const o = stretched(z.fx, z.fy, z.x, z.y); show('tarline', { x: o.x, y: o.y, z: 70, stays: () => env.NOW - q.last < .06, at: () => ({ ...o, z: 70 }) }); } return false; } },
  on(t, x, y, dt, m) {
    /* whoever the snap has caught gets tied up */
    for (const s of snaps) { if (s.had.has(t.id) || t.team === (s.u && s.u.team)) continue; const dx = s.x2 - s.x, dy = s.y2 - s.y, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - s.x) * dx + (y - s.y) * dy) / l)); if (Math.hypot(x - s.x - dx * k, y - s.y - dy * k) > (s.wide || 100) / 2 + (t.r || 30) || t.inv > 0) continue; s.had.add(t.id); const size = t.kind === 'champ' ? 1 : .6; with_('tartie', t, null, { size }); with_('tartie', t, null, { big: 1, size }, 14); }
  },
  step() { snaps = snaps.filter(s => env.NOW - s.t < .12); },
  clear() { snaps = []; },
  off: ['marks']
}; };
