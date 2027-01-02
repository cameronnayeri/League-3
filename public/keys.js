/* Which key does what in a match, and the keys a player picked instead. Every job is named by the key it starts with:
   'q' is the first ability, also when a player moved it to X. So the rest of the game only ever asks for the start key.

     Keys.of(e)      the start key of the job that the pressed key does now, '' when it does nothing. Esc is 'escape'
     Keys.name('q')  what to call the key that does this job now, for texts. Keys.short('q') fits on a small button
     Keys.words(s)   a text written with the start keys ("Press Q again"), with the keys of this player in it
     Keys.set(k, to) gives a job another key. If that key had a job, the two swap

   A new key in the match: one row in LIST, then ask for its start key in the keydown listener in game.js. It shows up
   under Controls by itself. Somebody who had put another job on that key keeps it, and the new job waits without a key.
   Mouse buttons besides left and right count as keys too: mouse2 is the wheel, mouse4 and mouse5 are on the side */
(root => {
const LIST = [
  ['Abilities and fighting', [
    ['q', 'First ability'],
    ['w', 'Second ability'],
    ['e', 'Third ability'],
    ['r', 'Ultimate'],
    ['d', 'First summoner spell'],
    ['f', 'Second summoner spell'],
    ['a', 'Attack move, then left click'],
    ['s', 'Stop'],
    ['c', 'Hold it and clicks only hit champions'],
    ['g', 'Ping for your team where you point, also on the small map. Hold it and pull to a side for On my way, Help me, Enemy missing or Danger'],
    ['v', 'Danger ping'],
    ['b', 'Go home']
  ]],
  ['Items', [
    ['1', 'Use item 1'],
    ['2', 'Use item 2'],
    ['3', 'Use item 3'],
    ['4', 'Trinket: shows a place to your team, also in smoke'],
    ['5', 'Use item 4'],
    ['6', 'Use item 5'],
    ['7', 'Use item 6'],
    ['p', 'Shop']
  ]],
  ['Camera and menus', [
    [' ', 'Look at yourself'],
    ['y', 'Camera follows you, or not'],
    ['o', 'Open or close scores'],
    ['m', 'Menu'],
    ['l', 'Full screen, on or off'],
    ['n', 'Day or night, only for you'],
    ['k', 'Next look, with Shift the one before, only for you'],
    ['j', 'Next way to show houses in front of you']
  ]],
  ['Testing tools', [
    ['tab', 'Open or close the tools'],
    ['t', 'Teleport']
  ]]
];
const ALL = LIST.flatMap(g => g[1].map(r => r[0]));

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

let mine = {}; // only the jobs that are not on their start key: { q: 'x' }
let on = {}; // key: job
let at = {}; // job: key, '' for none

const build = () => {
  on = {};
  at = {};
  const put = (k, to) => {
    if (to && !on[to]) {
      on[to] = k;
      at[k] = to;
    }
  };
  for (const k of ALL) if (k in mine) put(k, mine[k]);
  for (const k of ALL) if (!(k in mine)) put(k, k);
  for (const k of ALL) at[k] = at[k] || '';
};
build();

const call = k => LONG[k] || SIGN[k] || (/^numpad/.test(k) ? 'Numpad ' + k.slice(6) : k.length > 1 ? k[0].toUpperCase() + k.slice(1) : k.toUpperCase());

const Keys = {
  LIST,
  raw,
  of: e => {
    const k = raw(e);
    return k === 'escape' ? k : on[k] || '';
  },
  at: k => at[k],
  name: k => (at[k] ? call(at[k]) : 'no key'),
  short: k => (at[k] ? SMALL[at[k]] || call(at[k]).slice(0, 3) : ''),
  words: s => s.replace(/\b([Pp]ress(?:es)? |or )([QWERDFS])\b(?= (?:again|while|to)\b)/g, (_, a, k) => a + Keys.name(k.toLowerCase())),
  /* why this key cannot be picked, '' when it can */
  not: to => FIXED[to] || '',
  /* returns the job that had the key before, if any. It gets the key that is free now */
  set(k, to) {
    if (!ALL.includes(k) || !to || FIXED[to] || to === 'escape' || at[k] === to) return '';
    const other = on[to] || '', old = at[k];
    mine[k] = to;
    if (other) mine[other] = old;
    for (const q of [k, other]) if (mine[q] === q) delete mine[q];
    build();
    return other;
  },
  reset() {
    mine = {};
    build();
  },
  get mine() {
    return mine;
  },
  /* what the browser remembered. Anything odd in there is left out */
  load(d) {
    mine = {};
    for (const k of ALL) {
      const to = d && typeof d === 'object' && Object.hasOwn(d, k) ? d[k] : null;
      if (typeof to === 'string' && to.length < 20 && !FIXED[to] && to !== 'escape' && to !== k) mine[k] = to;
    }
    build();
  }
};

root.Keys = Keys;
if (typeof module !== 'undefined') module.exports = Keys;
})(typeof window !== 'undefined' ? window : globalThis);
