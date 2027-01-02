/* Which key does what in a match, and the keys a player picked instead. Every job has a short name that never changes, its
   job letter: 'q' is the first ability, also when a player moved it to X. The rest of the game only ever asks for that one.
   Most jobs start on the key of the same name. The ones that do not say so in their row: the shop is 'p' and starts on Z.
   Every job has room for two keys.

     Keys.of(e)      the job of the pressed key, '' when it has none. Esc is 'escape'
     Keys.name('q')  what to call the key that does this job now, for texts. Keys.short('q') fits on a small button
     Keys.words(s)   a text written with the job letters ("Press Q again"), with the keys of this player in it
     Keys.set(k, to, slot)   gives a job another key (slot 0 or 1). If that key had a job, the two swap
     Keys.clear(k, slot)     takes one away. Keys.back(k) puts one job back on the keys it starts with, Keys.reset() all of them

   A new key in the match: one row in LIST, then ask for its job letter in the keydown listener in game.js. It shows up
   under Controls by itself. Somebody who had put another job on that key keeps it, and the new job waits without a key.
   Mouse buttons besides left and right count as keys too: mouse2 is the wheel, mouse4 and mouse5 are on the side */
(root => {
/* [job, name, more about it, the keys it starts on when that is not just its own letter] */
const LIST = [
  ['Abilities and fighting', [
    ['q', 'First ability'],
    ['w', 'Second ability'],
    ['e', 'Third ability'],
    ['r', 'Ultimate'],
    ['d', 'First spell', 'The summoner spell on the left'],
    ['f', 'Second spell', 'The summoner spell on the right'],
    ['a', 'Attack move', 'Then left click', ['a', 'x']],
    ['s', 'Stop'],
    ['c', 'Champions only', 'Hold it and clicks only hit champions'],
    ['g', 'Ping', 'Where you point, also on the small map. Hold it and pull to a side for more'],
    ['v', 'Danger ping'],
    ['b', 'Go home']
  ]],
  ['Items', [
    ['p', 'Shop', '', ['z']],
    ['1', 'Item 1'],
    ['2', 'Item 2'],
    ['3', 'Item 3'],
    ['4', 'Trinket', 'Shows a place to your team, also in smoke'],
    ['5', 'Item 4'],
    ['6', 'Item 5'],
    ['7', 'Item 6']
  ]],
  ['Camera and menus', [
    ['o', 'Scores', 'Shown while you hold it', ['tab']],
    ['m', 'Menu'],
    [' ', 'See yourself', 'Hold it and the camera is on you'],
    ['y', 'Lock camera', 'It follows you, or not'],
    ['l', 'Full screen'],
    ['n', 'Day or night', 'Only for you'],
    ['k', 'Next look', 'Only for you. With Shift the one before'],
    ['j', 'Houses', 'The next way to show houses in front of you']
  ]],
  ['Testing tools', [
    ['tab', 'Testing tools', 'Open or close them', ['o']],
    ['t', 'Teleport']
  ]]
];
const ALL = LIST.flatMap(g => g[1].map(r => r[0]));
const START = Object.fromEntries(LIST.flatMap(g => g[1].map(r => [r[0], [...(r[3] || [r[0]]), ''].slice(0, 2)])));

/* keys that keep their job, and why */
const FIXED = {
  enter: 'Enter is for chat',
  numpadenter: 'Enter is for chat',
  shift: 'Shift goes together with other keys',
  control: 'Ctrl goes together with other keys',
  alt: 'Alt goes together with other keys',
  meta: 'That key belongs to your computer',
  contextmenu: 'That key belongs to your computer',
  f5: 'F5 belongs to your browser',
  f11: 'F11 belongs to your browser',
  f12: 'F12 belongs to your browser',
  f8: 'F8 shows what slows the game down'
};

const SIGN = { backquote: '`', minus: '-', equal: '=', bracketleft: '[', bracketright: ']', backslash: '\\', semicolon: ';', quote: "'", comma: ',', period: '.', slash: '/', intlbackslash: '<' };
const LONG = { ' ': 'Space', tab: 'Tab', capslock: 'Caps Lock', backspace: 'Backspace', delete: 'Delete', insert: 'Insert', home: 'Home', end: 'End', pageup: 'Page Up', pagedown: 'Page Down', arrowup: 'Up', arrowdown: 'Down', arrowleft: 'Left', arrowright: 'Right', mouse2: 'Mouse wheel', mouse4: 'Mouse 4', mouse5: 'Mouse 5' };
const SMALL = { ' ': 'Spc', capslock: 'Cap', backspace: 'Bsp', delete: 'Del', insert: 'Ins', pageup: 'PgU', pagedown: 'PgD', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', mouse2: 'M3', mouse4: 'M4', mouse5: 'M5' };

/* one name for the key itself. Letters go by what they write, so every keyboard layout works. Numbers and signs go by
   their place, because Shift changes what they write, and so do letters that Alt or another alphabet changes */
const raw = e => {
  const k = (e.key || '').toLowerCase(), c = e.code || '';
  if (/^[a-z]$/.test(k)) return k;
  const m = /^Key([A-Z])$/.exec(c) || /^(?:Digit|Numpad)(\d)$/.exec(c);
  if (m) return m[1].toLowerCase();
  if (/^\d$/.test(k) || k === ' ') return k;
  if (k.length > 1 && k !== 'dead' && k !== 'process' && k !== 'unidentified') return c.startsWith('Numpad') ? c.toLowerCase() : k;
  return c.toLowerCase() || k;
};

let mine = {}; // only the jobs that are not on their start keys: { q: ['x', ''] }
let on = {}; // key: job
let at = {}; // job: its two keys, '' for none

const build = () => {
  on = {};
  at = {};
  const put = (k, two) => {
    at[k] = two.map(to => (to && !on[to] ? ((on[to] = k), to) : ''));
  };
  for (const k of ALL) if (k in mine) put(k, mine[k]);
  for (const k of ALL) if (!(k in mine)) put(k, START[k]);
};
build();
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const main = k => at[k][0] || at[k][1];

const call = k => LONG[k] || SIGN[k] || (/^numpad/.test(k) ? 'Numpad ' + k.slice(6) : k.length > 1 ? k[0].toUpperCase() + k.slice(1) : k.toUpperCase());

const Keys = {
  LIST,
  raw,
  of: e => {
    const k = raw(e);
    return k === 'escape' ? k : on[k] || '';
  },
  at: main,
  both: k => [...at[k]],
  start: k => [...START[k]],
  call: to => (to ? call(to) : ''),
  /* the job on this key, by the name raw() gives it */
  job: to => on[to] || '',
  name: k => (main(k) ? call(main(k)) : 'no key'),
  short: k => (main(k) ? SMALL[main(k)] || call(main(k)).slice(0, 3) : ''),
  words: s => s.replace(/\b([Pp]ress(?:es)? |or )([QWERDFS])\b(?= (?:again|while|to)\b)/g, (_, a, k) => a + Keys.name(k.toLowerCase())),
  /* why this key cannot be picked, '' when it can */
  not: to => FIXED[to] || '',
  /* returns the job that had the key before, if any. It gets the key that is free now */
  set(k, to, slot = 0) {
    if (!ALL.includes(k) || !to || FIXED[to] || to === 'escape' || at[k][slot] === to) return '';
    const other = on[to] || '', old = at[k][slot];
    const two = [...at[k]];
    if (other) {
      const its = other === k ? two : [...at[other]]; // its own other key: the two change places
      its[its.indexOf(to)] = old;
      mine[other] = its;
    }
    two[slot] = to;
    mine[k] = two;
    tidy();
    return other === k ? '' : other;
  },
  clear(k, slot = 0) {
    mine[k] = at[k].map((to, i) => (i === slot ? '' : to));
    tidy();
  },
  /* returns the jobs that had its start keys meanwhile */
  back(k) {
    const were = START[k].map((to, i) => (to ? Keys.set(k, to, i) : (at[k][i] && Keys.clear(k, i), '')));
    return were.filter(Boolean);
  },
  changed: k => !same(at[k], START[k]),
  reset() {
    mine = {};
    build();
  },
  get mine() {
    return mine;
  },
  /* what the browser remembered. Anything odd in there is left out. Before a job could have two keys it was one text, not a list */
  load(d) {
    mine = {};
    const fine = to => typeof to === 'string' && to.length < 20 && !FIXED[to] && to !== 'escape';
    for (const k of ALL) {
      const v = d && typeof d === 'object' && Object.hasOwn(d, k) ? d[k] : null;
      if (typeof v === 'string' && v && fine(v)) mine[k] = [v, START[k][1] === v ? '' : START[k][1]];
      else if (Array.isArray(v) && v.length === 2 && v.every(fine)) mine[k] = [...v];
    }
    tidy();
  }
};
/* nothing is kept for a job that is back on its start keys */
const tidy = () => {
  build();
  for (const k in mine) if (same(at[k], START[k])) delete mine[k];
  build();
};

root.Keys = Keys;
if (typeof module !== 'undefined') module.exports = Keys;
})(typeof window !== 'undefined' ? window : globalThis);
