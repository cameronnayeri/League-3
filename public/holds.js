/* Where champions hold their things. Made with the tool at /hold ("Held items"), which writes the numbers: put what its Copy button gives in LIST.
   public/held.js moves the things, after every move a champion plays, so nothing has to be built again in Blender.

   LIST: { champion: { item: { ... } } }   item is the name of a bone in the model (Snorkel's pistol), or of a thing that is added to her hand:
     at     [x, y, z]        where its grip goes, seen from where the model has the item, in the model's units
     turn   [x, y, z, w]     how it is turned, a quaternion
     size   1                how big
     grip   [x, y, z]        the spot on the item where it is held. It turns and grows around that
     hands  { L: { at, turn } }   the other hand lies on the item, there. The arm reaches for it by itself. R for the right hand
     curl   { R: [thumb, index, middle, ring, pinky] }   fingers, in degrees on top of the move. More is further closed
     pose   { R: { wrist: [bend, side, around], Index2: [...] } }   single joints, in degrees. Thumb, Index, Middle, Ring, Pinky, 1 is at the palm, 3 the tip
     still  { R: 1 }         the fingers start from a flat hand, not from what the move does with them, so they look the same in every move
     move   { R: { at: [x, y, z], elbow: degrees } }   the hand goes somewhere else, seen from the chest. The arm follows, and what hangs on the hand too
     in     { ult: { at, turn, size, hands, curl, pose, still, move } }   other numbers for one move
     file, on                only for a thing the model does not have: 'held/repeater.glb' in public/assets, and the bone it hangs on, 'handR'
   The name bare instead of an item: only the hands (curl, pose, still, move, in), with nothing in them. What an item says about a hand goes first
   The browser keeps what somebody is trying out (localStorage mobaHolds). It shows in their own matches at once, only for them */
(root => {
const LIST = {
  snorkel: {
    pistol: { at: [1.2752, -2.143, 0], turn: [-0.01216, 0.02948, -0.22867, 0.97298], in: {
      twirl: { at: [1.2752, -2.143, 0], turn: [0, 0, 0.2623, -0.96499], size: 1 },
      ult: { at: [1.2752, -2.143, 0], turn: [0, 0, 0.00365, 0.99999], size: 1 } } },
    sniper: { at: [-6.3136, 17.2419, -2.9013], turn: [0, 0, 0, 1], in: {
      soak2: { at: [-3.7089, 10.837, -2.6976], turn: [0, 0, 0, 1], size: 1 },
      idle: { at: [-3.7089, 6.3734, -2.6976], turn: [0, 0, 0.00198, 1], size: 1 },
      soak: { at: [-16.4174, 4.6538, -2.8423], turn: [0, 0, 0, 0.99999], size: 1 } } }
  },
  crow: { repeater: {file: 'held/repeater.glb', on: 'handR', at: [-0.88, 6.45, 1.65], turn: [-0.4461, -0.3438, -0.7059, 0.4296], hands: {L: {at: [3.89, 5.95, 14.89], turn: [-0.1718, 0.3066, 0.8764, 0.3292]}}, in: {attack: {turn: [-0.688, -0.438, -0.1454, 0.5601], hands: {L: {at: [4.68, -1.29, 14.64], turn: [-0.0019, 0.496, 0.4245, 0.7575]}}}, walk: {turn: [-0.4206, -0.6346, -0.6438, 0.0768], hands: {L: {at: [1.75, 1.61, 10.99], turn: [0.7751, -0.1888, 0.0933, 0.5957]}}}}} } // Claude's first guess, until Cameron places it
};

/* what the tool can show, and the things in each model. A piece that hangs on another (a blade on its handle) is not in here, it comes along */
const SHOW = {
  snorkel: { name: 'Snorkel', items: { pistol: 'Water pistol', sniper: 'Water sniper' } },
  ike: { name: 'Ike', items: { knife: 'Switchblade', katana: 'Katana', katanaS: 'Katana in its sheath', saya: 'Sheath', comb: 'Comb' } },
  smokey: { name: 'Smokey', items: { can: 'Jerry can', cig: 'Cigarette', lip: 'Cigarette in the mouth' } },
  roamer: { name: 'Roamer', items: { case: 'Suitcase' } },
  eon: { name: 'Eon', items: { bow: 'Bow' } },
  clobber: { name: 'Clobber', items: {} },
  drunk: { name: 'Drunk', items: {} },
  boulder: { name: 'Boulder', items: {} },
  tarot: { name: 'Tarot', items: {} },
  nue: { name: 'Goro', items: {} },
  crow: { name: 'Crow', items: {} } // her repeater is in LIST
};
/* what a match hides during a move */
const HIDE = { ike: clip => (/^katana/.test(clip) ? ['katanaS', 'knife'] : ['katana']) };

const KEY = 'mobaHolds';
/* '#' remembers for each champion what LIST was when they started, and what they copied. Once LIST has changed and they did not
   go on after copying, their numbers are in it, and the browser's own go away. Otherwise an old try would hide LIST for good */
let mine = {}, notes = {};
const read = () => {
  let all = {};
  try { all = JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch {}
  notes = all['#'] || {};
  mine = {};
  for (const k in all) {
    const n = notes[k] || {};
    if (k !== '#' && !(n.sent && n.sent === JSON.stringify(all[k]) && n.was !== JSON.stringify(LIST[k] || {}))) mine[k] = all[k];
  }
  return mine;
};
const write = (all, sent) => {
  const o = {};
  for (const k in all) {
    const now = JSON.stringify(all[k]), was = JSON.stringify(LIST[k] || {});
    if (now !== was) o[k] = { was: (notes[k] || {}).was || was, sent: sent ? now : (notes[k] || {}).sent };
  }
  notes = o;
  mine = Object.fromEntries(Object.keys(o).map(k => [k, all[k]]));
  root.localStorage.setItem(KEY, JSON.stringify({ ...mine, '#': notes }));
};
read();
if (root.addEventListener) root.addEventListener('storage', e => { if (e.key === KEY || e.key === null) read(); });

const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
/* the numbers for one champion, or null when everything is where the model has it */
const of = k => (has(mine, k) ? mine[k] : has(LIST, k) ? LIST[k] : null);
/* things that are added to a model: [[name, item]] */
const added = k => (has(LIST, k) ? Object.entries(LIST[k]).filter(([, h]) => h.file) : []);

root.Holds = { LIST, SHOW, HIDE, of, added, read, write };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Holds;
})(typeof window !== 'undefined' ? window : globalThis);
