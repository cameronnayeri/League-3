'use strict';
/* Pings: show your team a place or somebody, without typing. The rules are ping() in engine.js, only the own team is told
   (tells() in server.js). game.js does the keys and the clicks and calls this file to draw.
   After League's: a tap is a plain ping, holding opens a wheel with the others, V is the danger ping at once. The shapes and
   colors follow League's too, but every drawing here is our own: blue diamond, red triangle, blue arrow, green flag,
   yellow question mark. An enemy that is pinged gets a red crosshair, and the ping goes with them while you can see them.
     KINDS    each kind: name, color, way (where it is on the wheel, none: not on it), icon (an svg path, 24 by 24)
     Every ping stands as an icon over the spot with the name of who sent it, and a ring opens on the street and on the small map.
     The sounds are PING in sound.js. Who is muted never gets here (muted in game.js) */
(root => {
const KINDS = {
  here: { name: 'Look here', color: '#4fb4ff', icon: 'M12 1 22 12 12 23 2 12ZM12 7.5 8 12l4 4.5 4-4.5Z' },
  foe: { name: 'Target', color: '#ff4a3d', icon: 'M10.5 1h3v4.2a7 7 0 0 1 5.3 5.3H23v3h-4.2a7 7 0 0 1-5.3 5.3V23h-3v-4.2a7 7 0 0 1-5.3-5.3H1v-3h4.2a7 7 0 0 1 5.3-5.3ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z' }, // never sent: a plain ping on an enemy
  danger: { name: 'Danger', color: '#ff4a3d', way: 'up', icon: 'M12 1.5 23.5 22H.5ZM10.5 8.5l.5 7h2l.5-7ZM10.7 17v2.6h2.6V17Z' },
  way: { name: 'On my way', color: '#4fb4ff', way: 'right', icon: 'M8.5 1h7v10H22L12 23 2 11h6.5Z' },
  help: { name: 'Help me', color: '#3ed672', way: 'down', icon: 'M4 1h3v1.5h14L17 8l4 5.5H7V23H4Z' },
  miss: { name: 'Enemy missing', color: '#ffd21f', way: 'left', icon: 'M5.5 8.5C5.5 4.3 8.300 1.500 12.200 1.500c3.900 0 6.600 2.400 6.600 5.800 0 2.600-1.400 4-3 5.200-1.400 1-1.900 1.600-1.900 3H10c0-2.800 1.100-4.100 2.800-5.400 1.200-.9 1.800-1.500 1.800-2.600 0-1.300-1-2.200-2.500-2.200-1.700 0-2.700 1.200-2.700 3.200ZM10 17.800h4.100V22H10Z' }
};
const TIME = 3.2; // seconds on the street
const { min, max, sin, PI } = Math;
const part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const out = k => 1 - (1 - k) ** 3;
let list = [];

/* ---------- pings that are up ---------- */
// e: the event, { s: kind, x, y, t: who was pinged, u: who sent it }
function add(e, me) {
  const t = e.t && e.t.kind ? e.t : null;
  const k = e.s === 'here' && t && t.team !== me.team ? 'foe' : KINDS[e.s] ? e.s : 'here';
  list = list.filter(p => !(p.by === e.u.id && p.k === k && Math.hypot(p.x - e.x, p.y - e.y) < 160)); // the same again in one place starts over
  list.push({ k, x: e.x, y: e.y, unit: t, by: e.u.id, name: e.u.name || '', t: 0 });
  if (list.length > 60) list.shift(); // only so it can never slow the picture down
}
// goes with whoever was pinged, but only while they are in the picture: it must not follow somebody into the dark
function step(dt, units) {
  for (const p of list) {
    p.t += dt;
    if (!p.unit) continue;
    const u = units.find(q => q.id === p.unit.id);
    if (!u || u.dead || u.gone) { p.unit = null; continue; }
    p.x = u.x;
    p.y = u.y;
    p.r = u.r;
  }
  list = list.filter(p => p.t < TIME);
}
// the whole thing is there at once and shrinks away at the end
const size = p => out(part(p.t, 0, .14)) * (1 - part(p.t, TIME - .16, TIME) ** 2);

/* on the street: one ring that stays, and two that run out of it */
function ground(pen) {
  for (const p of list) {
    const c = KINDS[p.k].color, z = size(p), r = max(70, (p.r || 0) + 34);
    if (z <= 0) continue;
    pen.alpha = 1;
    pen.circ(p.x, p.y, r * z, 40);
    pen.fill(c, .16);
    pen.st(c, 5);
    for (const at of [0, .45]) {
      const k = part(p.t, at, at + .6);
      if (k <= 0 || k >= 1) continue;
      pen.circ(p.x, p.y, r * (1 + 1.5 * out(k)), 48);
      pen.st(c, 9 * (1 - k) + .5);
    }
  }
  pen.alpha = 1;
}

const shapes = {};
const shape = k => (shapes[k] ||= new Path2D(KINDS[k].icon));
// one icon with its middle at x, y, px tall, with a dark edge so it reads on any street
function icon(g, k, x, y, px) {
  const s = px / 24;
  if (!(s > .02)) return;
  g.save();
  g.translate(x - 12 * s, y - 12 * s);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineWidth = 5;
  g.strokeStyle = '#0a1022';
  g.stroke(shape(k));
  g.fillStyle = KINDS[k].color;
  g.fill(shape(k), 'evenodd');
  g.restore();
}

/* over the street. P puts a spot of the world on the screen, tall(u) is how tall somebody is, near is how close the camera is */
function over(g, P, tall, near) {
  for (const p of list) {
    const z = size(p);
    const [x, y] = P(p.x, p.y, p.unit ? tall(p.unit) + 95 : 0);
    const px = 34 * max(.7, near);
    const hop = p.t < .34 ? sin(part(p.t, .1, .34) * PI) * 9 : 0; // lands, and hops once
    const top = y - px * (p.unit ? 1.7 : 1.05) - 30 * (1 - part(p.t, 0, .1)) - hop;
    icon(g, p.k, x, top, px * z);
    if (z < .9 || !p.name) continue;
    g.font = '700 12px Overpass,Arial,sans-serif';
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = '#0a1022';
    const low = p.unit ? top - px * .5 - 6 : y + 14;
    g.strokeText(p.name, x, low);
    g.fillStyle = '#fff';
    g.fillText(p.name, x, low);
  }
}

/* on the small map. T puts a spot of the world on it */
function mini(g, T) {
  for (const p of list) {
    const c = KINDS[p.k].color, z = size(p), [x, y] = T(p.x, p.y);
    for (const at of [0, .6, 1.2]) {
      const k = part(p.t, at, at + .6);
      if (k <= 0 || k >= 1) continue;
      g.beginPath();
      g.arc(x, y, 14 + 34 * out(k), 0, 7);
      g.strokeStyle = c;
      g.lineWidth = 6 * (1 - k) + .5;
      g.stroke();
    }
    icon(g, p.k, x, y, 32 * z);
  }
}

/* ---------- the wheel ---------- */
const DEAD = 26; // this close to the middle is still the plain ping, in pixels
let box = null;
const pick = (dx, dy) => {
  if (Math.hypot(dx, dy) < DEAD) return 'here';
  const way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  return Object.keys(KINDS).find(k => KINDS[k].way === way);
};
function wheel(x, y, on) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'pingwheel';
    for (const [k, K] of Object.entries(KINDS)) {
      if (k === 'foe') continue;
      const b = document.createElement('div');
      b.dataset.k = k;
      b.className = K.way || 'mid';
      b.innerHTML = `<svg viewBox="-2 -2 28 28" aria-hidden="true"><path d="${K.icon}" fill="${K.color}" fill-rule="evenodd" stroke="#0a1022" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/></svg>`;
      if (K.way) b.append(K.name);
      box.append(b);
    }
    document.body.append(box);
  }
  box.hidden = false;
  // close to an edge it moves in, so nothing is cut off. Which way you pull counts from where you pressed
  box.style.left = max(150, min(innerWidth - 150, x)) + 'px';
  box.style.top = max(112, min(innerHeight - 112, y)) + 'px';
  for (const b of box.children) b.classList.toggle('on', b.dataset.k === on);
}
const shut = () => { if (box) box.hidden = true; };

root.Pings = { KINDS, DEAD, add, step, ground, over, mini, pick, wheel, shut, drop: ids => { list = list.filter(p => !ids.includes(p.by)); }, clear: () => { list = []; shut(); }, get list() { return list; } };
})(typeof window !== 'undefined' ? window : globalThis);
