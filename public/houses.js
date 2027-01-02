/* Houses that stand between you and the camera: six ways to keep you in sight, picked in the testing tools (Tab, Practice) or with J in a match. Only you see it.
   Which houses are in the way is worked out here, how that looks is a few lines in the shader of every house (HOUSE_VS and HOUSE_FS in gfx.js).

   city.js numbers its houses and says for each where it stands (q), how tall it is (top) and how tall it may be without hiding a street (low).
   Houses.place(list)   a new city
   Houses.step(...)     once a picture, gives R.frame() what it needs: { how, hole, data, n }
   Houses.covers(x, y)  is somebody standing there behind a house? For the shape behind houses */
(root => {
const MODES = {
  fade: { how: 2, name: 'Houses fade to a low block', about: 'What hides you goes down to a low solid block, a whole group of houses at once, so you still see where you cannot walk.' },
  today: { how: 0, name: 'Hole with hard edge', about: 'How it was: a round hole moves along with you, also when nothing hides you' },
  soft: { how: 1, name: 'Soft hole', about: 'Like Baldur\'s Gate 3: a hole with a soft, uneven edge that grows when a house hides you and closes after' },
  sink: { how: 3, name: 'House goes down', about: 'Like the cutaway walls in The Sims: the houses in front of you go down to knee height and rise again' },
  shape: { how: 4, name: 'Your shape shows', about: 'Like Torchlight 2: houses stay as they are, whoever is behind one shows as a colored shape' },
  low: { how: 5, name: 'Low houses', about: 'Like League of Legends: houses by a street are always too low to hide anybody, so nothing ever has to move' }
};
const KEYS = Object.keys(MODES);
const OPEN = .32; // seconds for a house to get out of the way
const SHUT = .5; // and to come back
const STAY = .25; // it waits this long first, so nothing flickers when you walk along a corner
const KNEE = 34; // how tall a house is once it went down
const WIDE = 64; // the houses' numbers go to the graphics card as a picture this wide and high

/* sliders, in Effects under Houses in front of you (fx/kit.js). near: houses start to go when you are this close to being hidden. wide: how far to both sides of you the street is cleared.
   stump: how tall the solid rest of a faded house is, it shows where nobody can walk
   group: houses that touch fade together, in groups about this big, 0 one by one */
const START = { near: 90, wide: 260, group: 520, stump: 40, shape: 0, line: 0, thick: 1.5, color: '#e6ecf5' }; // shape, line: how much you see of where a faded group was, in %, 0 for nothing (it lay over the street behind and looked like ground): one flat shape, and how much stronger the line round it is
const set = k => root.FX?.get('houses.' + k) ?? START[k];

let key = 'fade';
let list = [];
let eye = [0, -1000, 1500];
let open = 0; // how far the soft hole is open
let left = 0; // how long the hiding house still counts
let news = 0; // goes up when a number changed, or gfx.js would send the same picture again and again
const data = new Float32Array(WIDE * WIDE * 4);
const ease = k => k * k * (3 - 2 * k);
const toward = (v, to, dt) => (to > v ? Math.min(to, v + dt / OPEN) : Math.max(to, v - dt / SHUT));

const inside = (p, x, y) => {
  let r = false;
  for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
    const a = p[i], b = p[k];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
};
/* does this house hide the spot z above the street at x, y? A line from there toward the camera is followed until it is higher than the house */
function hides(h, x, y, z) {
  if (h.top <= z) return false;
  const k = (h.top - z) / (eye[2] - z), dx = (eye[0] - x) * k, dy = (eye[1] - y) * k, b = h.box;
  if (Math.max(x, x + dx) < b[0] || Math.min(x, x + dx) > b[2] || Math.max(y, y + dy) < b[1] || Math.min(y, y + dy) > b[3]) return false;
  const n = Math.ceil(Math.hypot(dx, dy) / 20);
  for (let i = 0; i <= n; i++) if (inside(h.q, x + (dx * i) / n, y + (dy * i) / n)) return true;
  return false;
}
const covers = (x, y, z = 20) => list.some(h => hides(h, x, y, z));

/* do two outlines touch? A gap of 14 still counts, houses in a row stand a little apart */
const GAP = 14;
const toLine = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
const near1 = (p, q) => p.some(v => q.some((a, i) => toLine(v, a, q[(i + 1) % q.length]) < GAP));
const touch = (g, h) => {
  const a = g.box, b = h.box;
  return a[0] < b[2] + GAP && b[0] < a[2] + GAP && a[1] < b[3] + GAP && b[1] < a[3] + GAP && (near1(g.q, h.q) || near1(h.q, g.q));
};
const around = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
/* houses that touch become groups: from one house on, always the neighbor that keeps the group smallest, until it is as big as it may be */
let groups = [];
let cut = -1; // the size they were made with
function group(size) {
  cut = size;
  if (!list.length || list[0].by) for (const h of list) h.of = null;
  else for (const h of list) h.by = list.filter(q => q !== h && touch(h, q));
  groups = [];
  const span = b => Math.max(b[2] - b[0], b[3] - b[1]);
  for (const h of list) {
    if (h.of) continue;
    const g = { all: [h], box: h.box, k: 0 };
    h.of = g;
    while (size > 0) {
      let best = null, least = size;
      for (const m of g.all) for (const q of m.by) {
        if (q.of) continue;
        const s = span(around(g.box, q.box));
        if (s <= least) { least = s; best = q; }
      }
      if (!best) break;
      best.of = g;
      g.all.push(best);
      g.box = around(g.box, best.box);
    }
    /* a house left over alone goes with a neighbor */
    const to = size > 0 && g.all.length === 1 && h.by.find(q => q.of && q.of !== g);
    if (to) { h.of = to.of; to.of.all.push(h); to.of.box = around(to.of.box, h.box); }
    else groups.push(g);
  }
}

function place(houses) {
  list = (houses || []).slice(0, WIDE * WIDE - 2).map(h => {
    const X = h.q.map(v => v[0]), Y = h.q.map(v => v[1]);
    return { ...h, k: 0, box: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] };
  });
  open = left = 0;
  cut = -1;
}

/* me: [x, y] or nothing, cam: where the camera is, dt: seconds */
function step(me, cam, dt) {
  eye = cam;
  const { how } = MODES[key];
  const fades = how === 2, near = fades ? set('near') : 22, wide = fades ? set('wide') : 110;
  if (fades && cut !== set('group')) group(set('group'));
  /* near only counts to the sides and toward the camera, so a house behind you never goes */
  const hidden = me && how > 0 && how < 4 && [-near, 0, near].some(d => covers(me[0] + d, me[1]) || (fades && covers(me[0] + d * .7, me[1] - near)));
  left = hidden ? STAY : Math.max(0, left - dt);
  const on = !!me && left > 0;
  open = how === 1 ? toward(open, on ? 1 : 0, dt) : 0;
  const mine = how === 2 || how === 3;
  /* not only the one house: also those that hide the street right beside you, or you look out of a narrow gap */
  const n = Math.max(2, Math.ceil(wide / 55)), spots = [];
  if (mine && on) for (let i = -n; i <= n; i++) for (const back of fades ? [0, near] : [0]) spots.push([me[0] + (wide * i) / n, me[1] - back]);
  const reach = wide + 900; // nothing further away can be in the way
  const inWay = h => spots.length > 0 && Math.abs(h.box[0] - me[0]) < reach && Math.abs(h.box[3] - me[1]) < reach && spots.some(([x, y]) => hides(h, x, y, 10));
  if (fades) for (const g of groups) g.k = toward(g.k, g.all.some(inWay) ? 1 : 0, dt);
  const low = fades ? set('stump') : KNEE;
  list.forEach((h, i) => {
    h.k = fades ? h.of.k : mine ? toward(h.k, inWay(h) ? 1 : 0, dt) : 0;
    const k = ease(h.k), o = (i + 2) * 4;
    const was = data[o], gone = data[o + 1];
    data[o] = how === 5 ? Math.min(1, h.low / h.top) : mine ? 1 + (Math.min(1, low / h.top) - 1) * k : 1; // how tall it is, 1 as built
    data[o + 1] = how === 2 ? k : 0; // how much of the faint shape shows
    data[o + 2] = fades ? k : 0; // how far it is down, for the stripes
    if (data[o] !== was || data[o + 1] !== gone) news++;
  });
  const ghost = fades && set('shape') + set('line') > 0 && groups.some(g => g.k > 0) ? { shape: set('shape') / 100, line: set('line') / 100, thick: set('thick'), color: set('color') } : null;
  return { how, hole: how === 0 ? 1 : ease(open), data, wide: WIDE, news, ghost };
}

root.Houses = {
  MODES, WIDE, START, place, step, covers,
  get groups() { return groups; },
  get key() { return key; },
  set(k) { key = MODES[k] ? k : 'fade'; return key; },
  next(by = 1) { return KEYS[(KEYS.indexOf(key) + by + KEYS.length) % KEYS.length]; }
};
})(typeof window !== 'undefined' ? window : globalThis);
