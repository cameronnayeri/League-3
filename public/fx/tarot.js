'use strict';
/* How the tarot champion's abilities look for now: plain cards, lines and one simple chariot, so she can be played. Her real effects come later.
   The rules are in tarot.js. Drawing only. world.js makes this once and gives it env, game.js reaches it as W3.tarot.
   Every shape on the street is exactly as big as what it does. */
(window.Effects ||= {}).tarot = env => {
/* simple pictures for her ability buttons, until she has real ones like the others */
{
  const star = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * .6283) * r * (i % 2 ? .42 : 1), y - Math.cos(i * .6283) * r * (i % 2 ? .42 : 1)].map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>`;
  const card = (x, y, turn, inner) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-19" y="-30" width="38" height="60" rx="4" fill="#fff6e2" stroke="#d99a2b" stroke-width="4"/>${inner}</g>`;
  const heart = '<path fill="#e0407f" d="M0 13C-22-3-9-18 0-7 9-18 22-3 0 13Z"/>', spoke = Array.from({ length: 4 }, (_, i) => `<path stroke="#ffcf4a" stroke-width="6" d="M64 24V104" transform="rotate(${i * 45} 64 64)"/>`).join('');
  const pics = {
    passive: '<path fill="#fff6e2" stroke="#ffcf4a" stroke-width="5" d="M12 66Q64 14 116 66 64 118 12 66Z"/><circle cx="64" cy="66" r="21" fill="#8a5cc0"/><circle cx="64" cy="66" r="9" fill="#1d1230"/>' + star(64, 20, 13, '#ffcf4a'),
    q: card(30, 78, -16, star(0, 0, 14, '#e0a010')) + card(64, 62, 0, '<path fill="#5a7fd8" d="M5-14A14 14 0 1 0 5 14 11 11 0 0 1 5-14Z"/>') + card(98, 78, 16, '<circle r="9" fill="#f07818"/><circle r="14" fill="none" stroke="#f07818" stroke-width="5" stroke-dasharray="5 6"/>'),
    w: '<path fill="#ffcf4a" d="M64 78Q58 28 22 34 8 40 12 58 26 46 34 62L40 96H64Z"/><path fill="#8dffcf" d="M64 78Q70 28 106 34 120 40 116 58 102 46 94 62L88 96H64Z"/><rect x="34" y="92" width="60" height="14" fill="#fff6e2"/><circle cx="12" cy="64" r="8" fill="#fff"/><circle cx="116" cy="64" r="8" fill="#fff"/>',
    e: '<path stroke="#ff7ab8" stroke-width="7" d="M34 80L94 48"/>' + card(30, 80, -10, heart) + card(98, 48, 10, heart),
    r: spoke + '<circle cx="64" cy="64" r="42" fill="none" stroke="#ffcf4a" stroke-width="11"/><circle cx="64" cy="64" r="12" fill="#fff6e2"/>' };
  for (const k in pics) ICONS['tarot.' + k] = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#432660"/>${pics[k]}</svg>`);
}
const { R, Geo, hex, TX, clamp, pen, faceOf, fx } = env;
const { spots } = window.Tarot;
fx('Tarot: marks', [['ta.aim', 'Where the Q cards would land, while Q is ready', 1, 0, 1, 1, '']]);
const HUE = ['#ffe27a', '#a9c8ff', '#ffa02e'], GOLD = '#ffcf4a', PINK = '#ff7ab8', LILAC = '#b48cff';

/* ---------- the pictures on the cards: star, moon and sun, as outlines about 1 across to each side ---------- */
const turn = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = f(i); return [Math.sin(a) * r, Math.cos(a) * r]; });
const MOON = [...Array.from({ length: 13 }, (_, i) => { const a = -2.2 + i / 12 * 4.4; return [-Math.cos(a) * .9 + .15, Math.sin(a) * .9]; }), ...Array.from({ length: 11 }, (_, i) => { const a = 1.75 - i / 10 * 3.5; return [-Math.cos(a) * .62 + .5, Math.sin(a) * .7]; })];
const SIGN = [turn(10, i => i % 2 ? .4 : 1), MOON, turn(24, i => i % 2 ? .62 : 1)];

/* ---------- models, a solid from flat pieces ---------- */
const no = [0, 0];
const make = f => { const g = Geo(); f((c, ...p) => { for (let i = 2; i < p.length; i++) { g.tri(p[0], p[i - 1], p[i], no, no, no, hex(c), -2); g.tri(p[0], p[i], p[i - 1], no, no, no, hex(c), -2); } }); return R.mesh([{ v: g.v, tex: TX.white }]); };
/* a card 280 wide and 170 deep, its long side across the way it flies (y). One face has the picture, the other is purple */
const W = 140, D = 85;
const card = (sign, c) => make(p => {
  const flat = (x, y, z, col) => p(col, [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
  flat(W, D, 3, GOLD); flat(W - 9, D - 9, 4, '#fff6e2'); flat(W, D, -3, GOLD); flat(W - 9, D - 9, -4, '#5b3578'); flat(W * .55, D * .55, -5, GOLD); flat(W * .5, D * .5, -6, '#432660');
  for (const [a, b] of [[[-W, -D], [W, -D]], [[W, -D], [W, D]], [[W, D], [-W, D]], [[-W, D], [-W, -D]]]) p(GOLD, [...a, -3], [...b, -3], [...b, 3], [...a, 3]);
  if (sign) for (let i = 0; i < sign.length; i++) { const a = sign[i], b = sign[(i + 1) % sign.length], m = sign === MOON ? sign[(sign.length + 12 - i) % sign.length] : [0, 0]; p(c, [m[0] * 58, m[1] * 58, 6], [a[0] * 58, a[1] * 58, 6], [b[0] * 58, b[1] * 58, 6]); }
});
const box = (p, [x0, y0, z0], [x1, y1, z1], [top, side, front]) => {
  p(top, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  p(side, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]); p(side, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
  p(front, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); p(front, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
};
const chariot = () => make(p => {
  const V = ['#8a5cc0', '#5b3578', '#6f45a0'], G = ['#ffdf7e', '#d99a2b', '#ffcf4a'], H = ['#ffffff', '#cfc4e0', '#e8e0f2'];
  box(p, [-62, -95, 40], [62, 10, 56], V); box(p, [-62, 0, 56], [62, 14, 120], G); box(p, [-66, -95, 56], [-54, 10, 100], V); box(p, [54, -95, 56], [66, 10, 100], V); // the car
  for (const s of [-1, 1]) { // a wheel and a horse on each side
    const x = s * 78, n = 12; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (r, t, o) => [x + o, -45 + Math.cos(t) * r, 42 + Math.sin(t) * r]; p(i % 2 ? '#d99a2b' : '#ffcf4a', q(0, 0, s * 5), q(42, a, s * 5), q(42, b, s * 5)); p('#b87a1e', q(42, a, -5), q(42, b, -5), q(42, b, 5), q(42, a, 5)); }
    const h = s * 34; box(p, [h - 17, 45, 46], [h + 17, 135, 84], H); box(p, [h - 11, 120, 80], [h + 11, 142, 122], H); box(p, [h - 10, 132, 104], [h + 10, 172, 124], H); for (const y of [52, 118]) for (const q of [-12, 6]) box(p, [h + q, y, 0], [h + q + 7, y + 9, 48], H);
  }
});
const M = {}, model = k => M[k] ||= k === 'chariot' ? chariot() : k === 'back' ? card(null) : card(SIGN[k], ['#e0a010', '#5a7fd8', '#f07818'][k]);

/* ---------- on the street ---------- */
const spot = (z, x, y) => [z.x + z.fx * y - z.fy * x, z.y + z.fy * y + z.fx * x];
const rect = (z, k = 1) => pen.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => spot(z, x * z.half * k, y * z.r * k)));
const sign = (z, i, size, a) => { pen.poly(SIGN[i].map(([x, y]) => spot(z, x * size, y * size))); pen.fill(HUE[i], a); };
const flat = (z, i, col, a, k) => { // one landing: the edge in the team's color, filling up until it lands
  rect(z); pen.fill(HUE[i], .12 * a); pen.alpha = a; pen.st(col, 4); pen.alpha = 1;
  if (k != null) { rect(z, k); pen.fill(HUE[i], .3 * a); }
  sign(z, i, Math.min(z.half, z.r) * .62, .75 * a);
};
const which = z => { const i = Math.floor(z.v / 1e6); return [clamp(i - 1, 0, 2), z.v - i * 1e6]; };

/* true: this zone is drawn here */
function ground(z, col) {
  const k = clamp(z.t / z.d, 0, 1);
  if (z.k === 'tarotcard') flat(z, which(z)[0], col, 1, k);
  else if (z.k === 'tarotlover' || z.k === 'tarottoss') { // on its way the circle fills up, then it shrinks as the time runs out
    const air = z.k === 'tarottoss' ? z.d : z.half, up = z.t < air;
    pen.circ(z.x, z.y, z.r, 32); pen.fill(PINK, .2); pen.st(col, 3); pen.circ(z.x, z.y, z.r * (up ? z.t / air : 1 - clamp((z.t - air) / (z.d - air), 0, 1)), 32);
    if (up) pen.fill(PINK, .35); else pen.st(PINK, 4);
  }
  else if (z.k === 'tarotline') { // fx, fy is the first card
    const l = Math.hypot(z.x - z.fx, z.y - z.fy) || 1, q = { x: (z.x + z.fx) / 2, y: (z.y + z.fy) / 2, fx: (z.x - z.fx) / l, fy: (z.y - z.fy) / l, half: z.half, r: l / 2 };
    rect(q); pen.fill(PINK, .12 + .25 * k); pen.st(col, 3, [10, 7]); pen.line(z.fx, z.fy, z.x, z.y, '#ffffff', 2 + 5 * k);
    pen.circ(z.x, z.y, z.r, 32); pen.fill(PINK, .2); pen.st(col, 3);
  } else if (z.k === 'tarotwake') {
    const long = Math.min(z.r * 2, z.v * z.t), out = clamp((z.d - z.t) * 2, 0, 1), q = { ...z, x: z.x - z.fx * (z.r - long / 2), y: z.y - z.fy * (z.r - long / 2), r: long / 2 };
    rect(q); pen.fill(GOLD, .2 * out); pen.alpha = out; pen.st(col, 2.5, [12, 8]);
    for (let y = (z.t * 260) % 150; y < long; y += 150) { const p = o => spot(z, o[0], y - z.r + o[1]); pen.poly([p([-46, -26]), p([0, 14]), p([46, -26]), p([46, -8]), p([0, 32]), p([-46, -8])]); pen.fill(GOLD, .5 * out); }
    pen.alpha = 1;
  } else return false;
  return true;
}
/* what she would do now, only on her own screen: x, y is where she stands, c the cursor */
function aim(u, x, y, c, zones) {
  const K = u.def.kit, dx = c.x - x, dy = c.y - y, l = Math.hypot(dx, dy) || 1, a = [dx / l, dy / l, l];
  if (F('ta.aim') > .5 && u.rank.q && !(u.cd.q > 0) && !u.cast) spots(K, x, y, a).forEach((p, i) => { const z = { ...p, fx: a[0], fy: a[1], half: K.qWide / 2, r: K.qDeep / 2 }; pen.alpha = .5; rect(z); pen.st(HUE[i], 2.5, [9, 7]); pen.alpha = 1; sign(z, i, 26, .4); });
  const one = u.stT > 0 && zones.find(z => z.k === 'tarotlover' && !z.done && !z.used && (z.own === u || z.own === u.id));
  if (one) { const m = Math.min(l, K.eLen); pen.alpha = .7; pen.line(one.x, one.y, x + a[0] * m, y + a[1] * m, PINK, 4); pen.alpha = 1; }
}
const F = id => window.FX.get(id);

/* ---------- things that last a moment, by the clock of the match ---------- */
let bits = []; env.wipe.push(() => { bits = []; });
const last = (d, draw) => bits.push({ t: env.NOW, d, draw });
function react(e) { // her show events
  const own = e.u, n = { tarotstar: 0, tarotmoon: 1, tarotsun: 2 }[e.s];
  if (n != null) { const z = { x: e.x, y: e.y, fx: e.dx, fy: e.dy, r: e.r, half: e.wide }; return last(.45, k => { rect(z, 1 + .06 * k); pen.fill(HUE[n], .65 * (1 - k)); sign(z, n, z.r * (.7 + .4 * k), 1 - k); }); }
  if (e.s === 'tarotsnap') { const l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, z = { x: (e.x + e.x2) / 2, y: (e.y + e.y2) / 2, fx: (e.x2 - e.x) / l, fy: (e.y2 - e.y) / l, r: l / 2, half: e.wide / 2 }; return last(.4, k => { rect(z); pen.fill(PINK, .7 * (1 - k)); pen.line(e.x, e.y, e.x2, e.y2, '#ffffff', 14 * (1 - k) + 1); }); }
  if (e.s === 'tarotfool' && e.t) return last(own.def.kit.wTime, (k, pos) => { const [x, y] = pos(e.t); pen.circ(x, y, 74 + 12 * k, 40); pen.fill('#ffffff', .35 * (1 - k)); pen.st('#8dffcf', 6); });
  if (e.s === 'dodged') return last(.5, k => { pen.circ(e.x, e.y, 70 + 90 * k, 40); pen.alpha = 1 - k; pen.st('#ffffff', 7); pen.alpha = 1; });
  if (e.s === 'fated' && e.t) return last(.35, (k, pos) => { const [x, y] = pos(e.t); pen.alpha = 1 - k; pen.circ(x, y, 60 + 60 * k, 36); pen.st(LILAC, 9); pen.alpha = 1; });
}
/* marks under people, and the moments above. Called once a picture from draw() in game.js */
function under(units, pos) {
  for (const u of units) {
    if (u.dead || u.kind !== 'champ' || !(u.buffs.sun > 0)) continue;
    const [x, y] = pos(u), t = env.NOW; pen.poly(SIGN[2].map(([a, b]) => { const c = Math.cos(t), s = Math.sin(t); return [x + (a * c - b * s) * 82, y + (a * s + b * c) * 82]; })); pen.fill(HUE[2], .4); pen.st('#ffe27a', 2);
  }
  bits = bits.filter(b => { const k = (env.NOW - b.t) / b.d; if (!(k >= 0 && k < 1)) return false; b.draw(k, pos); return true; });
}

/* ---------- in the air ---------- */
function flying(z, items) { // Q's card: from where it was to where it lands, turning over on the way
  if (z.k === 'tarottoss' || (z.k === 'tarotlover' && z.t < z.half)) { // E's card on its way, spinning flat
    const k = clamp(z.t / (z.k === 'tarottoss' ? z.d : z.half), 0, 1), back = z.v * (1 - k);
    items.push({ model: model('back'), x: z.x - z.fx * back, y: z.y - z.fy * back, z: 95 - 20 * k + 40 * Math.sin(k * Math.PI), face: env.NOW * 16, scale: .42 });
    return true;
  }
  if (z.k === 'tarotlover' || z.k === 'tarotline') {
    items.push({ model: model('back'), x: z.x, y: z.y, z: 74 + 7 * Math.sin(env.NOW * 3), face: env.NOW * 1.6, scale: .42, lean: [0, 1, 1.1] });
    return true;
  }
  if (z.k !== 'tarotcard') return false;
  const [i, far] = which(z), k = clamp(z.t / z.d, 0, 1), back = far * (1 - k);
  items.push({ model: model(i), x: z.x - z.fx * back, y: z.y - z.fy * back, z: 6 + (i ? 0 : 70 * (1 - k)) + Math.sin(k * Math.PI) * (i ? 60 + far * .25 : 70), face: faceOf(z.fx, z.fy), scale: 1, size: [z.half / W, z.r / D, 1], lean: [z.fx, z.fy, (k - 1) * Math.PI * 2 * (i ? .5 : 1)] });
  return true;
}
function shot(s, items, x, y, dx, dy) {
  if (s.k === 'chariot') items.push({ model: model('chariot'), x, y, z: 4 + 5 * Math.abs(Math.sin(env.NOW * 22)), face: faceOf(dx, dy), scale: Math.max(.3, s.w / 100), ink: env.INK });
  else items.push({ model: model('back'), x, y, z: 100, face: faceOf(dx, dy) + env.NOW * 14, scale: .2 }); // a basic attack
}
/* a card over the head of everybody who is Foretold, bright while the bonus damage is still there */
function tick(items, units, pos, sees) {
  for (const u of units) {
    if (!u.fore || u.dead || u.kind !== 'champ') continue;
    const [x, y] = pos(u); if (!sees(x, y)) continue;
    items.push({ model: model(u.fore.up ? 0 : 'back'), x, y, z: 250 + 6 * Math.sin(env.NOW * 4), face: 0, scale: u.fore.up ? .3 : .2, lean: [0, -1, .95] });
  }
}
return { tarot: { ground, aim, react, under, flying, shot, tick } };
};
