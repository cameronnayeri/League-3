'use strict';
/* How the tarot champion's abilities look for now: plain cards and lines, so she can be played. Her real effects come later.
   The rules are in tarot.js. Drawing only. world.js makes this once and gives it env, game.js reaches it as W3.tarot.
   Every shape on the street is exactly as big as what it does. */
(window.Effects ||= {}).tarot = env => {
/* simple pictures for her ability buttons, until she has real ones like the others */
{
  const star = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => [x + Math.sin(i * .6283) * r * (i % 2 ? .42 : 1), y - Math.cos(i * .6283) * r * (i % 2 ? .42 : 1)].map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>`;
  const card = (x, y, turn, inner) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-19" y="-30" width="38" height="60" rx="4" fill="#fff6e2" stroke="#d99a2b" stroke-width="4"/>${inner}</g>`;
  const heart = '<path fill="#e0407f" d="M0 13C-22-3-9-18 0-7 9-18 22-3 0 13Z"/>';
  const pics = {
    passive: '<path fill="#fff6e2" stroke="#ffcf4a" stroke-width="5" d="M12 66Q64 14 116 66 64 118 12 66Z"/><circle cx="64" cy="66" r="21" fill="#8a5cc0"/><circle cx="64" cy="66" r="9" fill="#1d1230"/>' + star(64, 20, 13, '#ffcf4a'),
    q: card(30, 78, -16, star(0, 0, 14, '#e0a010')) + card(64, 62, 0, '<path fill="#5a7fd8" d="M5-14A14 14 0 1 0 5 14 11 11 0 0 1 5-14Z"/>') + card(98, 78, 16, '<circle r="9" fill="#f07818"/><circle r="14" fill="none" stroke="#f07818" stroke-width="5" stroke-dasharray="5 6"/>'),
    w: '<path fill="#ffcf4a" d="M64 78Q58 28 22 34 8 40 12 58 26 46 34 62L40 96H64Z"/><path fill="#8dffcf" d="M64 78Q70 28 106 34 120 40 116 58 102 46 94 62L88 96H64Z"/><rect x="34" y="92" width="60" height="14" fill="#fff6e2"/><circle cx="12" cy="64" r="8" fill="#fff"/><circle cx="116" cy="64" r="8" fill="#fff"/>',
    e: '<path stroke="#ff7ab8" stroke-width="7" d="M34 80L94 48"/>' + card(30, 80, -10, heart) + card(98, 48, 10, heart),
    r: '<rect x="8" y="26" width="112" height="76" rx="7" fill="#fff6e2" stroke="#d99a2b" stroke-width="7"/><path fill="#ffcf4a" stroke="#8a5cc0" stroke-width="4" stroke-linejoin="round" d="M24 59L76 56Q92 52 104 38V90Q92 76 76 72L24 69Z"/>' };
  for (const k in pics) ICONS['tarot.' + k] = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#432660"/>${pics[k]}</svg>`);
}
const { R, Geo, hex, TX, clamp, pen, faceOf, fx } = env;
const { spots } = window.Tarot;
fx('Tarot: marks', [['ta.aim', 'Where the Q cards would land, while Q is ready', 1, 0, 1, 1, '']]);
const HUE = ['#ffe27a', '#a9c8ff', '#ffa02e', '#d9c2ff'], GOLD = '#ffcf4a', PINK = '#ff7ab8', LILAC = '#b48cff';

/* ---------- the pictures on the cards: star, moon, sun and the trumpet of Judgement, as outlines about 1 across to each side ---------- */
const turn = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = f(i); return [Math.sin(a) * r, Math.cos(a) * r]; });
const MOON = [...Array.from({ length: 13 }, (_, i) => { const a = -2.2 + i / 12 * 4.4; return [-Math.cos(a) * .9 + .15, Math.sin(a) * .9]; }), ...Array.from({ length: 11 }, (_, i) => { const a = 1.75 - i / 10 * 3.5; return [-Math.cos(a) * .62 + .5, Math.sin(a) * .7]; })];
const SIGN = [turn(10, i => i % 2 ? .4 : 1), MOON, turn(24, i => i % 2 ? .62 : 1), [[-1, .1], [.3, .2], [1, .62], [1, -.62], [.3, -.2], [-1, -.1]]];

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
const M = {}, model = k => M[k] ||= k === 'back' ? card(null) : card(SIGN[k], ['#e0a010', '#5a7fd8', '#f07818', '#8a5cc0'][k]);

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
let bits = [], rise = [], toss = []; env.wipe.push(() => { bits = []; rise = []; toss = []; });
const last = (d, draw) => bits.push({ t: env.NOW, d, draw });
function react(e) { // her show events
  const own = e.u, n = { tarotstar: 0, tarotmoon: 1, tarotsun: 2 }[e.s];
  if (n != null) { const z = { x: e.x, y: e.y, fx: e.dx, fy: e.dy, r: e.r, half: e.wide }; return last(.45, k => { rect(z, 1 + .06 * k); pen.fill(HUE[n], .65 * (1 - k)); sign(z, n, z.r * (.7 + .4 * k), 1 - k); }); }
  if (e.s === 'tarotsnap') { const l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, z = { x: (e.x + e.x2) / 2, y: (e.y + e.y2) / 2, fx: (e.x2 - e.x) / l, fy: (e.y2 - e.y) / l, r: l / 2, half: e.wide / 2 }; return last(.4, k => { rect(z); pen.fill(PINK, .7 * (1 - k)); pen.line(e.x, e.y, e.x2, e.y2, '#ffffff', 14 * (1 - k) + 1); }); }
  if (e.s === 'tarotfoolfly' && e.t) return void toss.push({ t: env.NOW, d: e.d, x: e.x, y: e.y, u: e.t });
  if (e.s === 'tarotfool' && e.t) return last(own.def.kit.wTime, (k, pos) => { const [x, y] = pos(e.t); pen.circ(x, y, 74 + 12 * k, 40); pen.fill('#ffffff', .35 * (1 - k)); pen.st('#8dffcf', 6); });
  if (e.s === 'dodged') return last(.5, k => { pen.circ(e.x, e.y, 70 + 90 * k, 40); pen.alpha = 1 - k; pen.st('#ffffff', 7); pen.alpha = 1; });
  if (e.s === 'tarotcall') return last(e.d, (k, pos) => { // her long wind up: a ring closes in on her. Gone when she is stopped
    if (own.dead || (k > .15 && !own.cast)) return;
    const [x, y] = pos(own); pen.circ(x, y, 80, 40); pen.fill(HUE[3], .15 + .35 * k); pen.circ(x, y, 80 + 220 * (1 - k), 60); pen.st(HUE[3], 7);
  });
  if (e.s === 'tarotjudge') return last(.7, (k, pos) => { const [x, y] = pos(own); pen.circ(x, y, 80 + 900 * k, 90); pen.alpha = 1 - k; pen.st(HUE[3], 10); pen.alpha = 1; });
  if (e.s === 'tarotpop' && e.t) rise.push({ t: env.NOW, u: e.t });
  if (e.s === 'tarotpop' && e.t) return last(.5, (k, pos) => { const [x, y] = pos(e.t), c = e.good ? GOOD : BAD; pen.circ(x, y, 70 + 80 * k, 40); pen.fill(c, .5 * (1 - k)); pen.alpha = 1 - k; pen.st(c, 8); pen.alpha = 1; });
  if (e.s === 'fated' && e.t) return last(.35, (k, pos) => { const [x, y] = pos(e.t); pen.alpha = 1 - k; pen.circ(x, y, 60 + 60 * k, 36); pen.st(LILAC, 9); pen.alpha = 1; });
}
/* marks under people, and the moments above. Called once a picture from draw() in game.js */
const GOOD = '#8dffcf', BAD = '#ff4f66'; // Judgement: heals them, hurts them
function under(units, pos) {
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
  items.push({ model: model('back'), x, y, z: 100, face: faceOf(dx, dy) + env.NOW * 14, scale: .2 }); // a basic attack
}
/* a card over the head of everybody who is Foretold, bright while the bonus damage is still there */
function tick(items, units, pos, sees) {
  /* a card rises out of everybody Judgement hurt or healed */
  rise = rise.filter(b => env.NOW >= b.t && env.NOW - b.t < .7);
  for (const b of rise) { const [x, y] = pos(b.u), k = (env.NOW - b.t) / .7; if (sees(x, y)) items.push({ model: model(3), x, y, z: 60 + 260 * (1 - (1 - k) ** 3), face: 0, scale: .55 * Math.min(1, k * 6, (1 - k) * 4) + .01 }); }
  /* W's card on its way to an ally, wherever they go */
  toss = toss.filter(b => env.NOW >= b.t && env.NOW - b.t < b.d && !b.u.dead);
  for (const b of toss) { const [tx, ty] = pos(b.u), k = (env.NOW - b.t) / b.d, x = b.x + (tx - b.x) * k, y = b.y + (ty - b.y) * k; if (sees(x, y)) items.push({ model: model('back'), x, y, z: 95 + 50 * Math.sin(k * Math.PI), face: env.NOW * 16, scale: .42 }); }
  for (const u of units) {
    if (!u.fore || u.dead || u.kind !== 'champ') continue;
    const [x, y] = pos(u); if (!sees(x, y)) continue;
    items.push({ model: model(u.fore.up ? 0 : 'back'), x, y, z: 250 + 6 * Math.sin(env.NOW * 4), face: 0, scale: u.fore.up ? .3 : .2, lean: [0, -1, .95] });
  }
}
return { tarot: { ground, aim, react, under, flying, shot, tick } };
};
