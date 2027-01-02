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
  /* Q: the card that is up, in its color, with what it does as a shape: shield, burst, heart, snowflake, sun */
  const SIGNS = ['<path fill="#4b9dff" d="M0-19L16-13V1C16 12 8 18 0 22-8 18-16 12-16 1V-13Z"/>', star(0, 0, 21, '#ff5a3c'), '<path fill="#2fbf6b" d="M-6-19H6V-6H19V6H6V19H-6V6H-19V-6H-6Z"/>', '<path stroke="#9a6cf0" stroke-width="6" stroke-linecap="round" d="M0-20V20M-17-10L17 10M-17 10L17-10"/>', '<circle r="11" fill="#f0a018"/><circle r="18" fill="none" stroke="#f0a018" stroke-width="6" stroke-dasharray="6 8.1"/>'];
  const card5 = i => `<g transform="translate(64 66) scale(1.55)"><rect x="-26" y="-34" width="52" height="68" rx="5" fill="#fff6e2" stroke="#d99a2b" stroke-width="4"/>${SIGNS[i]}</g>` + SIGNS.map((_, n) => `<circle cx="${32 + n * 16}" cy="7" r="${n === i ? 5.5 : 3}" fill="${n === i ? '#ffcf4a' : '#a58cc4'}"/>`).join('');
  const pics = {
    passive: '<path fill="#fff6e2" stroke="#ffcf4a" stroke-width="5" d="M12 66Q64 14 116 66 64 118 12 66Z"/><circle cx="64" cy="66" r="21" fill="#8a5cc0"/><circle cx="64" cy="66" r="9" fill="#1d1230"/>' + star(64, 20, 13, '#ffcf4a'),
    ...Object.fromEntries(SIGNS.map((d, i) => ['q' + (i + 1), card5(i)])), q: card5(0),
    w: '<path fill="#ffcf4a" d="M64 78Q58 28 22 34 8 40 12 58 26 46 34 62L40 96H64Z"/><path fill="#8dffcf" d="M64 78Q70 28 106 34 120 40 116 58 102 46 94 62L88 96H64Z"/><rect x="34" y="92" width="60" height="14" fill="#fff6e2"/><circle cx="12" cy="64" r="8" fill="#fff"/><circle cx="116" cy="64" r="8" fill="#fff"/>',
    e: '<path stroke="#ff7ab8" stroke-width="7" d="M34 80L94 48"/>' + card(30, 80, -10, heart) + card(98, 48, 10, heart),
    r: '<circle cx="64" cy="64" r="50" fill="#fff6e2" stroke="#ffcf4a" stroke-width="8"/><path stroke="#d99a2b" stroke-width="6" d="M64 16V112M16 64H112M30 30L98 98M30 98L98 30"/><circle cx="64" cy="64" r="15" fill="#8a5cc0" stroke="#ffcf4a" stroke-width="5"/>' };
  for (const k in pics) ICONS['tarot.' + k] = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#432660"/>${pics[k]}</svg>`);
}
const { R, Geo, hex, TX, clamp, pen, faceOf, fx, PITCH, INK } = env;
const { touches, cardOf, CARDS } = window.Tarot;
fx('Tarot: marks', [['ta.aim', 'Where the card would land, while Q is held or R is on', 1, 0, 1, 1, '']]);
fx('Tarot: cards', [
  ['ta.qSpin', 'Q: rounds a second of the thrown card', 1.85, 0, 6, .05, ''],
  ['ta.held', 'Q: height of the card in her hand', 120, 40, 300, 5, ' units'],
  ['ta.fool', 'W: height of the Fool', 215, 80, 400, 5, ' units'],
  ['ta.foolTip', 'W: how far it leans back', 25, 0, 60, 1, ' degrees'],
  ['ta.love', 'E: height of the cards', 175, 60, 400, 5, ' units'],
  ['ta.spin', 'E: rounds a second', .35, 0, 3, .05, ''],
  ['ta.wheel', 'R: height of the cards round her', 66, 20, 200, 2, ' units'],
  ['ta.wheelR', 'R: how far they are from her', 120, 60, 300, 5, ' units'],
  ['ta.wheelV', 'R: rounds a second', .22, 0, 2, .02, '']
]);
/* by card: shield, damage, heal, slow, more damage */
const HUE = ['#5aa9ff', '#ff5a3c', '#52e08a', '#b48cff', '#ffc53a'], GOLD = '#ffcf4a', PINK = '#ff7ab8', LILAC = '#b48cff';

/* ---------- the cards ----------
   A card lies flat, its middle at 0: 170 wide (x) and 280 high (y, the top of the picture at +y), the front up. Round corners and a gold edge.
   card(front, back) by the names in PICS. The pictures load when a tarot champion is in the match. Until then there is no card */
const PICS = ['back', 'fool', 'lovers', 'chariot', 'tower', 'star', 'hanged', 'sun', 'wheel'], pic = {}, made = {};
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
const SUITS = ['chariot', 'tower', 'star', 'hanged', 'sun'];

/* ---------- on the street ---------- */
const spot = (z, x, y) => [z.x + z.fx * y - z.fy * x, z.y + z.fy * y + z.fx * x];
const rect = (z, k = 1) => pen.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => spot(z, x * z.half * k, y * z.r * k)));
const which = z => { const i = Math.floor(z.v / 1e6); return [clamp(i - 1, 0, 4), z.v - i * 1e6]; };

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
  else if (z.k === 'tarotlay') { // it lies there: a glow in the color of what it does, a line in the team's color, and a thin one that shrinks as its time runs out
    const [i] = which(z), beat = .5 + .5 * Math.sin(z.t * Math.PI * 4);
    rect(z, 1.1); pen.fill(HUE[i], .3 + .16 * beat); rect(z, 1.1); pen.st(HUE[i], 5); rect(z, 1.02); pen.st(col, 5);
    const l = z.half * (1 - k); pen.line(...spot(z, -l, -z.r * 1.24), ...spot(z, l, -z.r * 1.24), HUE[i], 6);
  }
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
  if (F('ta.aim') > .5 && u.rank.q && (u.taQ > 0 || (u.taR > 0 && !(u.taG > .15)))) {
    const i = u.taQ > 0 ? cardOf(K, u.taQ) : u.taN, m = Math.min(l, K.qLen), z = { x: x + a[0] * m, y: y + a[1] * m, fx: a[0], fy: a[1], half: K.qWide / 2, r: K.qDeep / 2 };
    rect(z); pen.fill(HUE[i], .2); pen.st(HUE[i], 5, [12, 9]);
  }
  const one = u.stT > 0 && zones.find(z => z.k === 'tarotlover' && !z.done && !z.used && (z.own === u || z.own === u.id));
  if (one) { const m = Math.min(l, K.eLen); pen.alpha = .7; pen.line(one.x, one.y, x + a[0] * m, y + a[1] * m, PINK, 4); pen.alpha = 1; }
}
const F = id => window.FX.get(id);

/* ---------- things that last a moment, by the clock of the match ---------- */
let bits = [], toss = [], fools = new Map(), zones = []; env.wipe.push(() => { bits = []; toss = []; zones = []; fools.clear(); });
const last = (d, draw) => bits.push({ t: env.NOW, d, draw });
function react(e) { // her show events
  const own = e.u, n = { tarotchariot: 0, tarottower: 1, tarotstar: 2, tarothanged: 3, tarotsun: 4 }[e.s];
  if (n != null) { const z = { x: e.x, y: e.y, fx: e.dx, fy: e.dy, r: e.r, half: e.wide }; if (off('marks') && (n === 2 || n === 4)) return; /* drawn in style 2 */ return last(.45, k => { rect(z, 1 + .22 * k); pen.fill(HUE[n], .45 * (1 - k)); pen.alpha = 1 - k; pen.st(HUE[n], 7); pen.alpha = 1; }); }
  if (off('marks') && e.s !== 'tarotwheel') { // style 2 draws the rest. The cards themselves stay
    if (e.s === 'tarotfoolfly' && e.t) toss.push({ t: env.NOW, d: e.d, x: e.x, y: e.y, u: e.t });
    if (e.s === 'tarotfool' && e.t) fools.set(e.t.id, { t: env.NOW, d: e.d });
    return;
  }
  if (e.s === 'tarotsnap') { const l = Math.hypot(e.x2 - e.x, e.y2 - e.y) || 1, z = { x: (e.x + e.x2) / 2, y: (e.y + e.y2) / 2, fx: (e.x2 - e.x) / l, fy: (e.y2 - e.y) / l, r: l / 2, half: e.wide / 2 }; return last(.4, k => { rect(z); pen.fill(PINK, .7 * (1 - k)); pen.line(e.x, e.y, e.x2, e.y2, '#ffffff', 14 * (1 - k) + 1); }); }
  if (e.s === 'tarotfoolfly' && e.t) return void toss.push({ t: env.NOW, d: e.d, x: e.x, y: e.y, u: e.t });
  if (e.s === 'tarotfool' && e.t) fools.set(e.t.id, { t: env.NOW, d: e.d });
  if (e.s === 'tarotfool' && e.t) return last(e.d, (k, pos) => { const [x, y] = pos(e.t); pen.circ(x, y, 74 + 12 * k, 40); pen.fill('#ffffff', .35 * (1 - k)); pen.st('#8dffcf', 6); });
  if (e.s === 'dodged') return last(.5, k => { pen.circ(e.x, e.y, 70 + 90 * k, 40); pen.alpha = 1 - k; pen.st('#ffffff', 7); pen.alpha = 1; });
  if (e.s === 'tarotwheel') return last(.5, (k, pos) => { const [x, y] = pos(own); pen.circ(x, y, 70 + 130 * k, 50); pen.fill(GOLD, .35 * (1 - k)); pen.alpha = 1 - k; pen.st(GOLD, 8); pen.alpha = 1; });
}
/* marks under people, and the moments above. Called once a picture from draw() in game.js */
function under(units, pos) {
  bits = bits.filter(b => { const k = (env.NOW - b.t) / b.d; if (!(k >= 0 && k < 1)) return false; b.draw(k, pos); return true; });
  /* a ring under everybody a card is working on. zones: the cards that were drawn in the last picture */
  for (const z of zones) {
    const [i] = which(z), good = CARDS[i].good;
    for (const u of units) {
      if (u.dead || u.kind === 'building' || (good ? u.kind !== 'champ' || u.team !== z.team : u.team === z.team)) continue;
      const [x, y] = pos(u);
      if (touches(z, { x, y, r: u.r || 50 })) { pen.circ(x, y, (u.r || 50) + 8, 32); pen.st(HUE[i], 5); }
    }
  }
  zones = [];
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
  if (z.k === 'tarotlay') { // Q's card on the street. It fades at the very end
    zones.push(z);
    const [i] = which(z), left = z.d - z.t, see = clamp(left / .4, 0, 1);
    items.push({ model: card(SUITS[i]), x: z.x, y: z.y, z: 3, ...across(z), ...(see < 1 ? { see } : {}) });
    return true;
  }
  if (z.k !== 'tarotcard') return false;
  /* on its way it turns equally fast however far it is thrown, counted back from the landing so it always lands flat and face up. A short throw also flies lower */
  const [i, far] = which(z), k = clamp(z.t / z.d, 0, 1), back = far * (1 - k);
  const angle = -Math.max(0, z.d - z.t) * F('ta.qSpin') * Math.PI * 2, rise = 70 * Math.min(1, z.d / .5);
  items.push({ model: card(SUITS[i]), x: z.x - z.fx * back, y: z.y - z.fy * back, z: 6 + 70 * (1 - k) + Math.sin(k * Math.PI) * rise, ...across(z), lean: [z.fx, z.fy, angle] });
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
  /* W's card on its way to an ally, wherever they go */
  toss = toss.filter(b => now >= b.t && now - b.t < b.d && !b.u.dead);
  for (const b of toss) { const [tx, ty] = pos(b.u), k = (now - b.t) / b.d, x = b.x + (tx - b.x) * k, y = b.y + (ty - b.y) * k; if (sees(x, y)) items.push({ model: card('fool'), x, y, z: 95 + 50 * Math.sin(k * Math.PI), face: now * 16, scale: high(130) }); }
  for (const u of units) {
    if (u.kind !== 'champ') continue;
    const [x, y] = pos(u);
    if (u.dead || !sees(x, y)) continue;
    if (u.key === 'tarot' && !isFool(u)) {
      /* Q is held: the card that is up stands over her, everybody sees it. It flips when the next one comes */
      if (u.taQ > 0) {
        const K = u.def.kit, i = cardOf(K, u.taQ), into = clamp((u.taQ - i * K.qStep) / .14, 0, 1), h = F('ta.held'), f = facing(false);
        items.push({ model: card(SUITS[i]), ...overhead(u, x, y, h / 2 + 3 * Math.sin(now * 5), 30), ...f, face: f.face + (1 - into) * Math.PI * .5, scale: high(h) * (.85 + .15 * into) });
      } else if (u.taR > 0) {
        /* R: the cards she still has circle her, and the next one stands over her */
        const h = F('ta.wheel'), R0 = F('ta.wheelR'), H = F('ta.held'), turn = now * F('ta.wheelV') * Math.PI * 2;
        for (let i = u.taN + 1; i < SUITS.length; i++) { const a = turn + i / SUITS.length * Math.PI * 2; items.push({ model: card(SUITS[i]), x: x + Math.cos(a) * R0, y: y + Math.sin(a) * R0, z: 95 + 6 * Math.sin(now * 3 + i), ...facing(false), scale: high(h) }); }
        if (u.taN < SUITS.length) items.push({ model: card(SUITS[u.taN]), ...overhead(u, x, y, H / 2 + 3 * Math.sin(now * 5), 30), ...facing(false), scale: high(H) });
      }
    }
  }
}
return { tarot: { ground, aim, react, under, flying, shot, tick, fooled, isFool, placed } };
};
