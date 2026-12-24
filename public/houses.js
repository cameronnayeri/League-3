/* Houses that stand between you and the camera: six ways to keep you in sight, picked in the testing tools (Tab, Practice) or with J in a match. Only you see it.
   Which houses are in the way is worked out here, how that looks is a few lines in the shader of every house (HOUSE_VS and HOUSE_FS in gfx.js).

   city.js numbers its houses and says for each where it stands (q), how tall it is (top) and how tall it may be without hiding a street (low).
   Houses.place(list)   a new city
   Houses.step(...)     once a picture, gives R.frame() what it needs: { how, hole, data, n }
   Houses.covers(x, y)  is somebody standing there behind a house? For the shape behind houses */
(root => {
const MODES = {
  today: { how: 0, name: 'Hole with hard edge', about: 'How it was: a round hole moves along with you, also when nothing hides you' },
  soft: { how: 1, name: 'Soft hole', about: 'Like Baldur\'s Gate 3: a hole with a soft, uneven edge that grows when a house hides you and closes after' },
  fade: { how: 2, name: 'House fades', about: 'Like Stardew Valley: the whole house that hides you fades, and comes back when you are out' },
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

let key = 'today';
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

function place(houses) {
  list = (houses || []).slice(0, WIDE * WIDE - 2).map(h => {
    const X = h.q.map(v => v[0]), Y = h.q.map(v => v[1]);
    return { ...h, k: 0, box: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] };
  });
  open = left = 0;
}

/* me: [x, y] or nothing, cam: where the camera is, dt: seconds */
function step(me, cam, dt) {
  eye = cam;
  const { how } = MODES[key];
  const hidden = me && how > 0 && how < 4 && [-22, 0, 22].some(d => covers(me[0] + d, me[1]));
  left = hidden ? STAY : Math.max(0, left - dt);
  const on = !!me && left > 0;
  open = how === 1 ? toward(open, on ? 1 : 0, dt) : 0;
  const mine = how === 2 || how === 3;
  list.forEach((h, i) => {
    /* not only the one house: also those that hide the street right beside you, or you look out of a narrow gap */
    const to = mine && on && [-110, -55, 0, 55, 110].some(d => hides(h, me[0] + d, me[1], 10));
    h.k = mine ? toward(h.k, to ? 1 : 0, dt) : 0;
    const k = ease(h.k), o = (i + 2) * 4;
    const was = data[o], gone = data[o + 1];
    data[o] = how === 5 ? Math.min(1, h.low / h.top) : how === 3 ? 1 + (Math.min(1, KNEE / h.top) - 1) * k : 1; // how tall it is, 1 as built
    data[o + 1] = how === 2 ? k : 0; // how far it has faded
    if (data[o] !== was || data[o + 1] !== gone) news++;
  });
  return { how, hole: how === 0 ? 1 : ease(open), data, wide: WIDE, news };
}

root.Houses = {
  MODES, WIDE, place, step, covers,
  get key() { return key; },
  set(k) { key = MODES[k] ? k : 'today'; return key; },
  next(by = 1) { return KEYS[(KEYS.indexOf(key) + by + KEYS.length) % KEYS.length]; }
};
})(typeof window !== 'undefined' ? window : globalThis);
