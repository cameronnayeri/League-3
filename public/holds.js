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
     spin   { turns, from, to, at }   in one move: it goes round a finger that many times between those two seconds. at: the finger, seen from the item
     file, on                only for a thing the model does not have: 'held/repeater.glb' in public/assets, and the bone it hangs on, 'handR'
   The name bare instead of an item: only the hands (curl, pose, still, move, in), with nothing in them. What an item says about a hand goes first
   The browser keeps what somebody is trying out (localStorage mobaHolds). It shows in their own matches at once, only for them */
(root => {
/* a closed hand, the Grip of the tool */
const GRIP = { Thumb1: [25, 0, 0], Thumb2: [30, 0, 0], Thumb3: [25, 0, 0] };
for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) Object.assign(GRIP, { [f + 1]: [60, 0, 0], [f + 2]: [75, 0, 0], [f + 3]: [45, 0, 0] });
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
  crow: {
    repeater: { file: 'held/repeater.glb', on: 'handR', at: [-0.766, 5.612, 1.435], turn: [-0.4461, -0.3438, -0.7059, 0.4296],
      hands: { L: { at: [5.385, 1.464, 12.108], turn: [0.62242, -0.39673, 0.55906, 0.3777] } },
      pose: { L: GRIP, R: { wrist: [0.3, -0.4, -4.5] } }, curl: {}, still: { L: 1 }, in: {
      attack: { turn: [-0.688, -0.438, -0.1454, 0.5601], hands: { L: { at: [4.598, 3.524, 15.19], turn: [0.64578, -0.39205, 0.54452, 0.36437] } }, move: { R: { at: [2.594, 6.329, 2.324] } } },
      walk: { turn: [-0.391, -0.2787, -0.8269, 0.2927], hands: {}, move: { L: { at: [-6.412, -6.511, -6.951] }, R: { at: [-4.546, -12.237, 8.332] } }, pose: { L: { ...GRIP, wrist: [1.1, -3.8, -29] }, R: { wrist: [1.6, -3.2, -34.1] } } } } },
    /* of her second Q. Nobody has placed it yet: the barrel goes where her fingers point */
    /* what the Rook without a repeater fights with (chromas.js). In her hand where the pistol is, not placed by anybody yet. To swap the gun, put another model at held/revolver.glb */
    revolver: { file: 'held/revolver.glb', on: 'handR', at: [-0.766, 5.612, 1.435], turn: [0.2807, 0.6072, 0.6766, -0.3078], pose: { R: GRIP }, still: { R: 1 },
      in: { twohipdraw: { spin: { turns: 1, from: .05, to: .2, at: [0, 1.5, 5] } }, twohipup: { spin: { turns: -2, fast: -1, from: .06, to: .34, at: [0, 1.5, 5] } }, hipdraw: { spin: { turns: 1, from: .05, to: .2, at: [0, 1.5, 5] } }, hipup: { spin: { turns: -2, fast: -1, from: .06, to: .34, at: [0, 1.5, 5] } } } },
    /* the second one, in her left hand while the new R lasts: the right one mirrored. spirit: made of blue light (spirit.js) */
    revolver2: { file: 'held/revolver.glb', spirit: 1, on: 'handL', at: [0.051, 4.822, -1.07], turn: [0.5597, 0.4853, 0.4694, -0.4806], pose: { L: GRIP }, still: { L: 1 },
      in: { twodraw: { spin: { turns: 1, from: .1, to: .24, at: [0, 1.5, 5] } }, twoaway: { spin: { turns: -2, from: .05, to: .3, at: [0, 1.5, 5] } }, twohipdraw: { spin: { turns: 1, from: .05, to: .2, at: [0, 1.5, 5] } }, twohipup: { spin: { turns: -2, fast: -1, from: .06, to: .34, at: [0, 1.5, 5] } } } },
    pistol: { file: 'held/pistol.glb', on: 'handR', at: [-0.766, 5.612, 1.435], turn: [0.2807, 0.6072, 0.6766, -0.3078], pose: { R: GRIP }, still: { R: 1 },
      in: { draw: { spin: { turns: -1, from: .09, to: .2, at: [0, 1.5, 5] } }, holster: { spin: { turns: 2, from: .06, to: .32, at: [0, 1.5, 5] } } } }
  },
  ike: {
    knife: { at: [-2.5542, 1.685, 1.2119], turn: [-0.3932, -0.04232, 0.0983, 0.9132], size: 1.421, pose: { L: { wrist: [26.6, -19.9, 46.8] } } },
    katana: { at: [6.4019, -8.3297, -7.3627], turn: [-0.31749, -0.82341, 0.36752, -0.29347] }
  }
};

/* what the tool can show, and the things in each model. A piece that hangs on another (a blade on its handle) is not in here, it comes along */
const SHOW = {
  snorkel: { name: 'Snorkel', items: { pistol: 'Water pistol', sniper: 'Water sniper' } },
  ike: { name: 'Slick', items: { knife: 'Switchblade', katana: 'Katana', katanaS: 'Katana in its sheath', saya: 'Sheath', comb: 'Comb' } },
  smokey: { name: 'Jerry', items: { can: 'Jerry can', cig: 'Cigarette', lip: 'Cigarette in the mouth' } },
  roamer: { name: 'Porter', items: { case: 'Suitcase' } },
  eon: { name: 'Eon', items: { bow: 'Bow' } },
  clobber: { name: 'Clobber', items: {} },
  drunk: { name: 'Lush', items: {} },
  boulder: { name: 'Boulder', items: {} },
  tarot: { name: 'Tarot', items: {} },
  nue: { name: 'Goro', items: {} },
  crow: { name: 'Rook', items: {} } // her repeater and her pistol are in LIST
};
/* what a match hides during a move */
const HIDE = { crow: clip => (/^two/.test(clip) ? ['repeater', 'pistol'] : /^(gun|hip)/.test(clip) ? ['repeater', 'pistol', 'revolver2'] : ['revolver2', /^(pistol|draw|holster)/.test(clip) ? 'repeater' : 'pistol', 'revolver']), ike: clip => (/^katana/.test(clip) ? ['katanaS', 'knife'] : ['katana']) };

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
