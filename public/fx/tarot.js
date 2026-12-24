'use strict';
/* How the tarot champion's abilities look: real cards with Clug's pictures (assets/fx/tarot-*.jpg, made by people/Clug/tarot/cards.js),
   and plain lines on the street for now.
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
const { R, Geo, hex, TX, clamp, pen, faceOf, fx, PITCH, INK } = env;
const { spots } = window.Tarot;
fx('Tarot: marks', [['ta.aim', 'Where the Q cards would land, while Q is ready', 0, 0, 1, 1, '']]);
fx('Tarot: cards', [
  ['ta.fore', 'Passive: height of the card over them', 84, 20, 250, 2, ' units'],
  ['ta.qSpin', 'Q: rounds a second of the thrown card', 1.85, 0, 6, .05, ''],
  ['ta.qStay', 'Q: how long a landed card stays on the street', .55, 0, 3, .05, ' s'],
  ['ta.fool', 'W: height of the Fool', 215, 80, 400, 5, ' units'],
  ['ta.foolTip', 'W: how far it leans back', 25, 0, 60, 1, ' degrees'],
  ['ta.love', 'E: height of the cards', 175, 60, 400, 5, ' units'],
  ['ta.spin', 'E: rounds a second', .35, 0, 3, .05, ''],
  ['ta.judge', 'R: height of the card over everybody', 230, 60, 500, 5, ' units'],
  ['ta.shake', 'R: how hard the cards shake at the end', .5, 0, 3, .1, ' x']
]);
const HUE = ['#ffe27a', '#a9c8ff', '#ffa02e', '#d9c2ff'], GOLD = '#ffcf4a', PINK = '#ff7ab8', LILAC = '#b48cff';

/* ---------- the pictures on the cards: star, moon, sun and the trumpet of Judgement, as outlines about 1 across to each side ---------- */
const turn = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = f(i); return [Math.sin(a) * r, Math.cos(a) * r]; });
const MOON = [...Array.from({ length: 13 }, (_, i) => { const a = -2.2 + i / 12 * 4.4; return [-Math.cos(a) * .9 + .15, Math.sin(a) * .9]; }), ...Array.from({ length: 11 }, (_, i) => { const a = 1.75 - i / 10 * 3.5; return [-Math.cos(a) * .62 + .5, Math.sin(a) * .7]; })];
const SIGN = [turn(10, i => i % 2 ? .4 : 1), MOON, turn(24, i => i % 2 ? .62 : 1), [[-1, .1], [.3, .2], [1, .62], [1, -.62], [.3, -.2], [-1, -.1]]];

/* ---------- the cards ----------
   A card lies flat, its middle at 0: 170 wide (x) and 280 high (y, the top of the picture at +y), the front up. Round corners and a gold edge.
   card(front, back) by the names in PICS. The pictures load when a tarot champion is in the match. Until then there is no card */
const PICS = ['back', 'fool', 'priestess', 'lovers', 'star', 'moon', 'sun', 'judgement'], pic = {}, made = {};
const CW = 85, CH = 140, THICK = 2.5;
let asked = false;
function load() {
  if (asked) return;
  asked = true;
  for (const k of PICS) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.width; c.height = im.height;
      c.getContext('2d').drawImage(im, 0, 0);
      pic[k] = R.texture(c);
      pic[k].magFilter = 1006; // three.js's LinearFilter: smooth up close, not in squares
      R.renderer.initTexture(pic[k]); // now, not when she throws the first one
      if (Object.keys(pic).length === PICS.length) for (const q of PICS) R.ask(card(q));
    };
    im.src = (window.at || String)('assets/fx/tarot-' + k + '.jpg');
  }
}
const EDGE = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([x, y, q]) => Array.from({ length: 5 }, (_, i) => { const a = (q + i / 4) * Math.PI / 2, r = 9; return [x * (CW - r) + Math.cos(a) * r, y * (CH - r) + Math.sin(a) * r]; }));
function card(front, back = 'back') {
  const key = front + back;
  if (made[key]) return made[key];
  load();
  if (!pic[front] || !pic[back]) return null;
  const F = Geo(), B = Geo(), G = Geo(), white = [1, 1, 1], gold = hex(GOLD), no = [0, 0], n = EDGE.length;
  const uv = ([x, y], side) => [.5 + side * x / CW / 2, .5 + y / CH / 2];
  for (let i = 0; i < n; i++) {
    const p = EDGE[i], q = EDGE[(i + 1) % n], at = (c, z) => [c[0], c[1], z], T = THICK;
    F.tri([0, 0, T], at(p, T), at(q, T), [.5, .5], uv(p, 1), uv(q, 1), white, -2);
    B.tri([0, 0, -T], at(q, -T), at(p, -T), [.5, .5], uv(q, -1), uv(p, -1), white, -2);
    G.tri(at(p, -T), at(q, -T), at(q, T), no, no, no, gold, -2);
    G.tri(at(p, -T), at(q, T), at(p, T), no, no, no, gold, -2);
  }
  return made[key] = R.mesh([{ v: F.v, tex: pic[front], glow: true }, { v: B.v, tex: pic[back], glow: true }, { v: G.v, tex: TX.white, glow: true }]);
}
/* how high a card is, as a scale. facing: turned to the camera, upside down when wrong */
const high = h => h / (CH * 2), TIP = Math.PI / 2 - PITCH;
const facing = wrong => wrong ? { roll: -TIP, face: Math.PI } : { roll: TIP, face: 0 };
/* a card lying across a throw: its long side across the way it goes, the picture as upright as it can be on the screen */
const across = (z, over) => { const s = z.fx < 0 ? -1 : 1; return { face: faceOf(-z.fy * s, z.fx * s), size: [z.r / CW * (over || 1), z.half / CH * (over || 1), 1] }; };
const SUITS = ['star', 'moon', 'sun'];

/* ---------- on the street ---------- */
const spot = (z, x, y) => [z.x + z.fx * y - z.fy * x, z.y + z.fy * y + z.fx * x];
const rect = (z, k = 1) => pen.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => spot(z, x * z.half * k, y * z.r * k)));
const sign = (z, i, size, a) => { pen.poly(SIGN[i].map(([x, y]) => spot(z, x * size, y * size))); pen.fill(HUE[i], a); };
const which = z => { const i = Math.floor(z.v / 1e6); return [clamp(i - 1, 0, 2), z.v - i * 1e6]; };

/* style 2 (tarot-cel.js) draws everything on the street itself, apart from where something is about to land: a flat tint in the team's color with no border, that fills up from the middle */
const off = name => !!env.off && env.off('tarot', name), placed = new Map(); // placed: where the priestess is over somebody, for the sign that is drawn there
const CARDLIKE = Array.from({ length: 24 }, (_, i) => { const a = (i + .5) / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = .3; return [Math.sign(c) * Math.abs(c) ** q, Math.sign(s) * Math.abs(s) ** q]; });
const tint = (z, k) => pen.poly(CARDLIKE.map(([x, y]) => spot(z, x * z.half * k, y * z.r * k)));
/* true: this zone is drawn here */
function ground(z, col) {
  const k = clamp(z.t / z.d, 0, 1);
  if (off('marks') && ['tarotcard', 'tarotlover', 'tarottoss', 'tarotline'].includes(z.k)) {
    if (z.k === 'tarotcard') { if (k > .85) return true; /* the card itself is on it by now */ tint(z, 1); pen.fill(col, .24); tint(z, .2 + .8 * k); pen.fill(col, .26); return true; }
    if (z.k === 'tarotline') { const l = Math.hypot(z.x - z.fx, z.y - z.fy) || 1, X = (z.x - z.fx) / l, Y = (z.y - z.fy) / l, h = z.half; for (const m of [1, k]) { pen.poly([[0, 0], [.06, .8], [.16, 1], [.84, 1], [.94, .8], [1, 0], [.94, -.8], [.84, -1], [.16, -1], [.06, -.8]].map(([a, b]) => [z.fx + X * l * a - Y * h * b * m, z.fy + Y * l * a + X * h * b * m])); pen.fill(col, .13); } return true; }
    const air = z.k === 'tarottoss' ? z.d : z.half, up = z.t < air; pen.circ(z.x, z.y, z.r, 32); pen.fill(col, .2); pen.circ(z.x, z.y, z.r * (up ? z.t / air : 1 - clamp((z.t - air) / (z.d - air), 0, 1)), 32); pen.fill(up ? col : PINK, .4); return true;
  }
  if (z.k === 'tarotcard') { rect(z); pen.fill(col, .12); rect(z); pen.st(col, 6); } // where Q's card will land: a line and a light tint in the team's color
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
let bits = [], rise = [], toss = [], lying = [], fools = new Map(), over = new Map(), call = null; env.wipe.push(() => { bits = []; rise = []; toss = []; lying = []; fools.clear(); over.clear(); placed.clear(); call = null; });
const last = (d, draw) => bits.push({ t: env.NOW, d, draw });
function react(e) { // her show events
  const own = e.u, n = { tarotstar: 0, tarotmoon: 1, tarotsun: 2 }[e.s];
  if (n != null) { const z = { x: e.x, y: e.y, fx: e.dx, fy: e.dy, r: e.r, half: e.wide }; lying.push({ t: env.NOW, n, z }); if (off('marks')) return; return last(.45, k => { rect(z, 1 + .06 * k); pen.fill(HUE[n], .45 * (1 - k)); pen.alpha = 1 - k; pen.st(HUE[n], 7); pen.alpha = 1; }); }
  if (off('marks')) { // style 2 draws the rest. The cards themselves stay
    if (e.s === 'tarotfoolfly' && e.t) toss.push({ t: env.NOW, d: e.d, x: e.x, y: e.y, u: e.t });
    if (e.s === 'tarotfool' && e.t) fools.set(e.t.id, { t: env.NOW, d: e.d });
    if (e.s === 'tarotcall') call = { t: env.NOW, d: e.d };
    if (e.s === 'tarotpop' && e.t) rise.push({ t: env.NOW, u: e.t, good: e.good });
    return;
  }
  if (e.s === 'tarotsnap') { const l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, z = { x: (e.x + e.x2) / 2, y: (e.y + e.y2) / 2, fx: (e.x2 - e.x) / l, fy: (e.y2 - e.y) / l, r: l / 2, half: e.wide / 2 }; return last(.4, k => { rect(z); pen.fill(PINK, .7 * (1 - k)); pen.line(e.x, e.y, e.x2, e.y2, '#ffffff', 14 * (1 - k) + 1); }); }
  if (e.s === 'tarotfoolfly' && e.t) return void toss.push({ t: env.NOW, d: e.d, x: e.x, y: e.y, u: e.t });
  if (e.s === 'tarotfool' && e.t) fools.set(e.t.id, { t: env.NOW, d: e.d });
  if (e.s === 'tarotfool' && e.t) return last(e.d, (k, pos) => { const [x, y] = pos(e.t); pen.circ(x, y, 74 + 12 * k, 40); pen.fill('#ffffff', .35 * (1 - k)); pen.st('#8dffcf', 6); });
  if (e.s === 'dodged') return last(.5, k => { pen.circ(e.x, e.y, 70 + 90 * k, 40); pen.alpha = 1 - k; pen.st('#ffffff', 7); pen.alpha = 1; });
  if (e.s === 'tarotcall') call = { t: env.NOW, d: e.d }; // the cards over everybody shake harder the closer it is
  if (e.s === 'tarotcall') return last(e.d, (k, pos) => { // her long wind up: a ring closes in on her. Gone when she is stopped
    if (own.dead || (k > .15 && !own.cast)) return;
    const [x, y] = pos(own); pen.circ(x, y, 80, 40); pen.fill(HUE[3], .15 + .35 * k); pen.circ(x, y, 80 + 220 * (1 - k), 60); pen.st(HUE[3], 7);
  });
  if (e.s === 'tarotpop' && e.t) rise.push({ t: env.NOW, u: e.t, good: e.good });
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
    items.push({ model: card('lovers'), x: z.x - z.fx * back, y: z.y - z.fy * back, z: 95 - 20 * k + 40 * Math.sin(k * Math.PI), face: env.NOW * 16, scale: high(130) });
    return true;
  }
  if (z.k === 'tarotlover' || z.k === 'tarotline') { // it stands upright and turns round, the second a quarter turn ahead, so one of them always shows its face or back
    const h = F('ta.love');
    items.push({ model: card('lovers'), x: z.x, y: z.y, z: h / 2 + 14 + 5 * Math.sin(env.NOW * 3), roll: Math.PI / 2, face: env.NOW * F('ta.spin') * Math.PI * 2 + (z.k === 'tarotline' ? Math.PI / 2 : 0), scale: high(h) });
    return true;
  }
  if (z.k !== 'tarotcard') return false;
  /* the Star turns equally fast however far it is thrown, counted back from the landing so it always lands flat and face up: once around on
     the longest throw, only the last part of that on a short one, which also flies lower. Then each bounce turns the card half over: the one that landed is on one side, the next on the other */
  const [i, far] = which(z), k = clamp(z.t / z.d, 0, 1), back = far * (1 - k);
  const left = Math.max(0, z.d - z.t), angle = i ? (k - 1) * Math.PI : -left * F('ta.qSpin') * Math.PI * 2, rise = i ? 60 + far * .25 : 70 * Math.min(1, z.d / .5);
  items.push({ model: i ? card(SUITS[i], SUITS[i - 1]) : card('star'), x: z.x - z.fx * back, y: z.y - z.fy * back, z: 6 + (i ? 0 : 70 * (1 - k)) + Math.sin(k * Math.PI) * rise, ...across(z), lean: [z.fx, z.fy, angle] });
  return true;
}
function shot(s, items, x, y, dx, dy) {
  items.push({ model: card('back'), x, y, z: 100, face: faceOf(dx, dy) + env.NOW * 14, scale: high(58) }); // a basic attack
}
/* W: whoever is the Fool is a card for that time. It whirls in and out. Called for each champion after they were drawn, items from n0 on are theirs */
const isFool = u => { const f = fools.get(u.id); return !!f && env.NOW >= f.t && env.NOW - f.t < f.d; };
function fooled(u, x, y, items, n0) {
  const f = fools.get(u.id);
  if (!f) return false;
  const t = env.NOW - f.t;
  if (!(t >= 0 && t < f.d) || u.dead) { fools.delete(u.id); return false; }
  const m = card('fool');
  if (!m) return false;
  const h = F('ta.fool'), tip = F('ta.foolTip') * Math.PI / 180, turn = Math.min(.2, f.d / 3), come = clamp(t / turn, 0, 1), go = clamp((f.d - t) / (turn * .6), 0, 1);
  items.length = n0;
  items.push({ model: m, x, y, z: (u.z || 0) + h / 2 * Math.cos(tip) + 6, roll: Math.PI / 2 - tip, face: (1 - come) ** 2 * Math.PI * 1.5 - (1 - go) ** 2 * Math.PI / 2, scale: high(h) * (.8 + .2 * come), ink: INK });
  return true;
}
/* the cards over people, and the ones that are left over for a moment. Once a picture */
function tick(items, units, pos, sees, o) {
  if (!asked && units.some(u => u.key === 'tarot')) load();
  const now = env.NOW;
  /* over somebody's health bar and in the middle of it, everywhere on the screen: mount() in game.js */
  const overhead = (u, x, y, up, px) => { const { x: X, y: Y, z } = o.mount(u, x, y, up, px); return { x: X, y: Y, z }; };
  const straight = (u, x, y, z) => ({ x: o.beside(x, y, z, o.midOf(u)), y, z });
  /* what a landing of Q leaves on the street */
  const stay = F('ta.qStay');
  lying = lying.filter(b => now >= b.t && now - b.t < stay);
  for (const b of lying) if (sees(b.z.x, b.z.y)) items.push({ model: card(SUITS[b.n]), x: b.z.x, y: b.z.y, z: 3, ...across(b.z), see: .85 * (1 - (now - b.t) / stay) });
  /* Judgement falls: the card goes up from everybody it healed, and down onto everybody it hurt */
  rise = rise.filter(b => now >= b.t && now - b.t < .7);
  for (const b of rise) {
    const [x, y] = pos(b.u), k = (now - b.t) / .7, h = F('ta.judge') * .75;
    if (sees(x, y)) items.push({ model: card('judgement'), ...straight(b.u, x, y, 90 + 260 * (b.good ? 1 - (1 - k) ** 3 : 1 - k ** 2)), ...facing(!b.good), scale: high(h), see: Math.min(1, (1 - k) * 2.2) });
  }
  /* W's card on its way to an ally, wherever they go */
  toss = toss.filter(b => now >= b.t && now - b.t < b.d && !b.u.dead);
  for (const b of toss) { const [tx, ty] = pos(b.u), k = (now - b.t) / b.d, x = b.x + (tx - b.x) * k, y = b.y + (ty - b.y) * k; if (sees(x, y)) items.push({ model: card('fool'), x, y, z: 95 + 50 * Math.sin(k * Math.PI), face: now * 16, scale: high(130) }); }
  for (const u of units) {
    if (u.kind !== 'champ') continue;
    const [x, y] = pos(u);
    if (u.dead || !u.judged || !sees(x, y)) over.delete(u.id);
    if (u.dead || !sees(x, y)) continue;
    /* she is calling Judgement: a big card over everybody it will reach, upside down for her enemies */
    if (u.judged) {
      if (!over.has(u.id)) over.set(u.id, now);
      const t = Math.max(0, now - over.get(u.id)), k = clamp(t / .3, 0, 1), pop = 1 - (1 - k) ** 3 + Math.sin(k * Math.PI) * .12, h = F('ta.judge') * pop;
      /* it starts to tremble after a moment and shakes hard at the end. Everybody's card in its own rhythm */
      const far = clamp(call && now >= call.t && now - call.t < call.d + .3 ? (now - call.t) / call.d : t / 2, 0, 1), s = F('ta.shake') * clamp((far - .1) / .9, 0, 1) ** 1.6, own = u.id * 1.7;
      const jolt = (a, b) => (Math.sin(now * a + own) + Math.sin(now * b + own * 2)) / 2;
      if (h > 2) {
        const at = overhead(u, x, y, h / 2 + 4 * Math.sin(t * 3) * (1 - far), 30), f = facing(!u.judged.good);
        items.push({ model: card('judgement'), ...at, x: at.x + 13 * s * jolt(71, 97), y: at.y + 8 * s * jolt(83, 61), ...f, face: f.face + .2 * s * jolt(67, 89), scale: high(h) });
      }
      continue;
    }
    /* Foretold: the High Priestess over them, as long as the bonus damage is there. Always in the same place, the chicks of a stun are under the health bar */
    if (u.fore && !rise.some(b => b.u === u)) {
      const h = F('ta.fore');
      const at = overhead(u, x, y, h / 2 + 3 * Math.sin(now * 4), 26);
      placed.set(u.id, at);
      items.push({ model: card('priestess'), ...at, ...facing(false), scale: high(h) });
    }
  }
}
return { tarot: { ground, aim, react, under, flying, shot, tick, fooled, isFool, placed } };
};
