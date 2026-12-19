/* Model recipes. Each model is parts fixed to bones.
   bones: name: [parent, across, forward, up, scale]. The place is measured from the parent bone, so moving a
      shoulder takes the whole arm along. scale (one number or [x, y, z]) stretches that bone's own parts and how far
      its children sit, which is how proportions change.
   parts: s is the shape:
      'loft' (loft: rings from bottom to top, each [height, half width, half depth, forward shift, sideways shift], n = sides)
      'box' (size [width, depth, height], taper = top size, shift = top slides [x, y])
      'cyl' (r, r2 = top radius, 0 makes a cone, h, n)    'ball' (r or [rx, ry, rz], n, rings)
   name: what the lab calls it. bone: which bone carries it. at: its middle, from the bone. rot: [x, y, z] turn in degrees.
   c: a colour name. mirror: true copies a right side part (x above 0) to the left bone. jit: roughens corners.
   tex: a small pixel picture. On a box it covers one face. On other shapes it is projected from face (front, back,
      left, right or top) onto texRect: [across, up, width, height] in the part's own space.
   ink: the outline. width in pixels, color, push = how far behind the inner lines sit.
   rig + clips: which shared animations (anims.js) play for idle, run and attack.
   The model faces +y, z is up, +x is its right hand. One unit is one game unit.
   Edit these in the lab (open /lab), then press Copy recipe and paste it back here. */
const Models = {

scout: {
  "name": "Scout",
  "note": "Original model for the Ezreal slot: a ranged scout with a short bow and a wide hat. Not Riot's design",
  "rig": "biped",
  "clips": { "idle": "idle", "run": "run", "attack": "bow" },
  "ink": { "width": 3, "color": "#1c1424", "push": 5 },
  "bones": { "root": [null, 0, 0, 0], "hips": ["root", 0, 0, 58], "chest": ["hips", 0, 0, 6], "head": ["chest", 0, 0, 42], "armR": ["chest", 18, 0, 36], "foreR": ["armR", 0, 0, -21], "armL": ["chest", -18, 0, 36], "foreL": ["armL", 0, 0, -21], "legR": ["hips", 9, 0, -3], "shinR": ["legR", 0, 0, -26], "legL": ["hips", -9, 0, -3], "shinL": ["legL", 0, 0, -26] },
  "colors": { "skin": "#f4cfac", "hair": "#5b3626", "brow": "#4a2a1e", "coat": "#2f7a72", "coat2": "#265f5a", "scarf": "#e7a93c", "shirt": "#efe8da", "pants": "#3b3554", "boots": "#5a3626", "cuff": "#7a4b31", "belt": "#2e1f18", "metal": "#d6cdb4", "hat": "#76522f", "bow": "#8b5a2b", "string": "#efe6d2", "eye": "#1d1720", "iris": "#2e9a86", "white": "#ffffff", "blush": "#f0a49a", "mouth": "#9a4a40" },
  "parts": [
    { "name": "thigh", "bone": "legR", "s": "loft", "n": 8, "loft": [[-27, 7, 7.5], [-12, 8, 8.5], [2, 9, 9.5]], "c": "pants", "mirror": true },
    { "name": "boot", "bone": "shinR", "s": "loft", "n": 8, "loft": [[-27, 8, 9.5, 2], [-20, 7.5, 8.5, 1], [-6, 8, 8.5], [1, 9, 9.5]], "c": "boots", "mirror": true },
    { "name": "toe", "bone": "shinR", "s": "box", "at": [0, 7, -25], "size": [14, 14, 8], "taper": [0.9, 0.7], "c": "boots", "mirror": true },
    { "name": "boot cuff", "bone": "shinR", "s": "loft", "n": 8, "loft": [[0, 10, 10.5], [4, 10.5, 11]], "c": "cuff", "mirror": true },
    { "name": "hips", "bone": "hips", "s": "loft", "loft": [[-5, 16, 12], [4, 17, 13], [10, 16.5, 12.5]], "c": "pants" },
    { "name": "coat skirt", "bone": "hips", "s": "loft", "loft": [[-22, 24, 19, -1], [-8, 20.5, 16, -0.5], [7, 17.5, 13.5]], "c": "coat2" },
    { "name": "belt", "bone": "hips", "s": "loft", "loft": [[5, 18.5, 14], [10, 18.5, 14]], "c": "belt" },
    { "name": "buckle", "bone": "hips", "s": "box", "at": [0, 14.5, 7.5], "size": [7, 2, 6], "c": "metal" },
    { "name": "body", "bone": "chest", "s": "loft", "loft": [[0, 16.5, 12.5], [12, 17.5, 13.5], [24, 18.5, 14], [32, 16, 12.5], [38, 9, 8]], "c": "coat" },
    { "name": "shirt", "bone": "chest", "s": "box", "at": [0, 13.4, 20], "size": [7, 2, 24], "taper": [1.5, 1], "c": "shirt" },
    { "name": "scarf", "bone": "chest", "s": "loft", "loft": [[30, 16.5, 13.5], [36, 17.5, 14.5], [42, 12, 10]], "c": "scarf" },
    { "name": "scarf end", "bone": "chest", "s": "box", "at": [-8, -13, 28], "size": [7, 2.5, 22], "rot": [14, 0, 10], "c": "scarf" },
    { "name": "quiver", "bone": "chest", "s": "cyl", "at": [8, -15, 22], "r": 6.5, "h": 34, "n": 6, "rot": [0, -22, 0], "c": "belt" },
    { "name": "arrows", "bone": "chest", "s": "box", "at": [14.5, -15, 38], "size": [9, 7, 8], "rot": [0, -22, 0], "c": "string" },
    { "name": "shoulder", "bone": "armR", "s": "ball", "r": 7.5, "n": 7, "rings": 4, "c": "coat", "mirror": true },
    { "name": "upper arm", "bone": "armR", "s": "loft", "n": 7, "loft": [[3, 7, 7], [-9, 6.5, 6.5], [-21, 5.5, 5.5]], "c": "coat", "mirror": true },
    { "name": "forearm", "bone": "foreR", "s": "loft", "n": 7, "loft": [[1, 5.5, 5.5], [-10, 5, 5], [-14, 6.5, 6.5], [-17, 6.5, 6.5]], "c": "coat", "mirror": true },
    { "name": "hand", "bone": "foreR", "s": "ball", "at": [0, 1, -21], "r": [5, 4.5, 6], "n": 6, "rings": 4, "c": "skin", "mirror": true },
    { "name": "bow grip", "bone": "foreL", "s": "box", "at": [0, 4, -21], "size": [3.5, 3.5, 10], "c": "belt" },
    { "name": "bow top", "bone": "foreL", "s": "box", "at": [0, 8, -6], "size": [3, 4, 30], "rot": [-18, 0, 0], "c": "bow" },
    { "name": "bow bottom", "bone": "foreL", "s": "box", "at": [0, 8, -36], "size": [3, 4, 30], "rot": [18, 0, 0], "c": "bow" },
    { "name": "string", "bone": "foreL", "s": "box", "at": [0, 1, -21], "size": [1, 1, 56], "c": "string" },
    { "name": "neck", "bone": "head", "s": "cyl", "at": [0, 0, 3], "r": 6, "h": 8, "n": 7, "c": "skin" },
    { "name": "head", "bone": "head", "s": "loft", "loft": [[4, 9, 8, 3], [9, 17, 15, 3], [15, 24, 21, 2], [24, 29, 25, 1], [36, 30.5, 26.5, 0], [48, 29, 26, -1], [57, 23, 21, -1.5], [63, 13, 13, -2], [65.5, 3, 3, -2]], "c": "skin", "tex": "face", "face": "front", "texRect": [0, 21, 40, 24] },
    { "name": "hair", "bone": "head", "s": "loft", "loft": [[31, 32, 28.5, -1.5], [42, 32, 28.5, -2], [52, 30, 27, -2.5], [59, 24, 22, -3], [64.5, 14, 14, -3], [67.5, 3, 3, -3]], "c": "hair" },
    { "name": "back hair", "bone": "head", "s": "loft", "loft": [[6, 25, 9, -18], [20, 30, 11, -17], [34, 31.5, 12, -15]], "c": "hair" },
    { "name": "side lock", "bone": "head", "s": "box", "at": [27, 6, 20], "size": [7, 14, 28], "taper": [0.5, 0.8], "c": "hair", "mirror": true },
    { "name": "bang", "bone": "head", "s": "loft", "at": [0, 27.2, 24], "n": 6, "loft": [[0, 0, 0], [12, 7, 2.5]], "c": "hair" },
    { "name": "side bang", "bone": "head", "s": "loft", "at": [12, 25.5, 25], "rot": [0, 0, -18], "n": 6, "loft": [[0, 0, 0], [11, 7, 2.5]], "c": "hair", "mirror": true },
    { "name": "hat brim", "bone": "head", "s": "loft", "at": [0, -2, 58], "rot": [-8, 0, 0], "n": 12, "loft": [[0, 46, 44], [2.5, 46, 44], [4, 33, 31]], "c": "hat" },
    { "name": "hat crown", "bone": "head", "s": "loft", "at": [0, -2, 58], "rot": [-8, 0, 0], "loft": [[3, 30, 28], [13, 28, 26], [22, 24, 22], [27, 17, 16], [29, 5, 5]], "c": "hat" },
    { "name": "hat band", "bone": "head", "s": "loft", "at": [0, -2, 58], "rot": [-8, 0, 0], "loft": [[3.5, 30.6, 28.6], [8.5, 29.6, 27.6]], "c": "scarf" }
  ],
  "tex": {
    "face": { "ink": { "h": "brow", "k": "eye", "w": "white", "i": "iris", "p": "blush", "m": "mouth" }, "rows": [
      "....................",
      "...hhh........hhh...",
      "....................",
      "...kkkk......kkkk...",
      "...kwik......kiwk...",
      "...kiik......kiik...",
      "...kiik......kiik...",
      "....kk........kk....",
      "..pp............pp..",
      ".........mm.........",
      "....................",
      "...................."] }
  }
},

minion: {
  "name": "Minion",
  "note": "Melee minion. Body, crest and shield take the team colour",
  "rig": "biped",
  "clips": { "idle": "idle", "run": "run", "attack": "swing" },
  "ink": { "width": 2.6, "color": "#1c1424", "push": 4 },
  "bones": { "root": [null, 0, 0, 0], "hips": ["root", 0, 0, 24], "chest": ["hips", 0, 0, 4], "head": ["chest", 0, 0, 22], "armR": ["chest", 14, 0, 18], "foreR": ["armR", 0, 0, -11], "armL": ["chest", -14, 0, 18], "foreL": ["armL", 0, 0, -11], "legR": ["hips", 7, 0, -2], "shinR": ["legR", 0, 0, -11], "legL": ["hips", -7, 0, -2], "shinL": ["legL", 0, 0, -11] },
  "colors": { "body": "team", "dark": "team2", "metal": "#b8bcc4", "metal2": "#6f7480", "leather": "#4a3223", "steel": "#dfe3ea", "gold": "#d8a93a", "slit": "#15121a", "glow": "#ffe27a" },
  "parts": [
    { "name": "thigh", "bone": "legR", "s": "loft", "n": 7, "loft": [[-11, 5, 5.5], [1, 6, 6.5]], "c": "dark", "mirror": true },
    { "name": "shin", "bone": "shinR", "s": "loft", "n": 7, "loft": [[-9, 5.5, 6], [0, 5, 5.5]], "c": "dark", "mirror": true },
    { "name": "foot", "bone": "shinR", "s": "box", "at": [0, 3, -8.5], "size": [10, 15, 5], "taper": [0.9, 0.8], "c": "metal2", "mirror": true },
    { "name": "belly", "bone": "chest", "s": "loft", "n": 9, "loft": [[-6, 14, 11.5], [3, 16, 13.5], [13, 16, 13.5], [20, 11.5, 10], [23, 6, 6]], "c": "body" },
    { "name": "belt", "bone": "hips", "s": "loft", "n": 9, "loft": [[-3, 14.5, 12], [3, 15, 12.5]], "c": "leather" },
    { "name": "helmet", "bone": "head", "s": "loft", "loft": [[0, 15, 14, 1], [8, 21, 19.5, 1], [19, 23, 21.5, 0], [29, 20.5, 19, 0], [36, 13, 12, 0], [39, 3, 3, 0]], "c": "metal", "tex": "visor", "face": "front", "texRect": [0, 17, 40, 14] },
    { "name": "crest", "bone": "head", "s": "box", "at": [0, -1, 39], "size": [4, 28, 9], "taper": [1, 0.6], "c": "body" },
    { "name": "shoulder", "bone": "armR", "s": "ball", "r": 6, "n": 6, "rings": 4, "c": "metal2", "mirror": true },
    { "name": "upper arm", "bone": "armR", "s": "loft", "n": 6, "loft": [[2, 5, 5], [-11, 4.2, 4.2]], "c": "dark", "mirror": true },
    { "name": "forearm", "bone": "foreR", "s": "loft", "n": 6, "loft": [[0, 4.2, 4.2], [-8, 4.6, 4.6]], "c": "dark", "mirror": true },
    { "name": "hand", "bone": "foreR", "s": "ball", "at": [0, 0, -11], "r": 4.5, "n": 6, "rings": 4, "c": "leather", "mirror": true },
    { "name": "guard", "bone": "foreR", "s": "box", "at": [0, 3, -11], "size": [11, 3.5, 3], "c": "gold" },
    { "name": "blade", "bone": "foreR", "s": "box", "at": [0, 3, -27], "size": [5.5, 2, 28], "taper": [0.25, 1], "rot": [0, 180, 0], "c": "steel" },
    { "name": "shield rim", "bone": "foreL", "s": "box", "at": [-5, 4, -6], "size": [3.5, 24, 26], "taper": [1, 0.85], "c": "metal2" },
    { "name": "shield", "bone": "foreL", "s": "box", "at": [-7, 4, -6], "size": [1.5, 20, 22], "taper": [1, 0.85], "c": "body" }
  ],
  "tex": {
    "visor": { "ink": { "k": "slit", "e": "glow" }, "rows": [
      "....................",
      "....................",
      "kkkkkkkkkkkkkkkkkkkk",
      "kkkkkeekkkkkkeekkkkk",
      "kkkkkkkkkkkkkkkkkkkk",
      ".........kk.........",
      ".........kk........."] }
  }
},

arrow: {
  "name": "Arrow",
  "bones": { "root": [null, 0, 0, 0] },
  "colors": { "wood": "#a7804f", "tip": "#d9dde4", "feather": "#efe6d2" },
  "parts": [
    { "name": "shaft", "s": "box", "size": [1.6, 40, 1.6], "c": "wood" },
    { "name": "tip", "s": "cyl", "at": [0, 23, 0], "rot": [-90, 0, 0], "r": 3, "r2": 0, "h": 7, "n": 4, "c": "tip" },
    { "name": "feathers", "s": "box", "at": [0, -17, 0], "size": [6, 7, 0.6], "c": "feather" }
  ]
},

tree: {
  "name": "Tree",
  "ink": { "width": 1.4, "color": "#12201a", "push": 6 },
  "bones": { "root": [null, 0, 0, 0] },
  "colors": { "bark": "#5b3d2b", "leaf": "#2f6b3a", "leaf2": "#3d8245", "leaf3": "#4f9a50" },
  "parts": [
    { "name": "trunk", "s": "cyl", "at": [0, 0, 45], "r": 15, "r2": 10, "h": 90, "n": 6, "c": "bark", "jit": 1.5 },
    { "name": "low leaves", "s": "cyl", "at": [0, 0, 125], "r": 78, "r2": 0, "h": 100, "n": 7, "c": "leaf", "jit": 7 },
    { "name": "mid leaves", "s": "cyl", "at": [0, 0, 180], "r": 58, "r2": 0, "h": 90, "n": 7, "turn": 25, "c": "leaf2", "jit": 6 },
    { "name": "top leaves", "s": "cyl", "at": [0, 0, 228], "r": 38, "r2": 0, "h": 70, "n": 6, "c": "leaf3", "jit": 4 }
  ]
},

rock: {
  "name": "Rock",
  "ink": { "width": 1.4, "color": "#1d1a17", "push": 6 },
  "bones": { "root": [null, 0, 0, 0] },
  "colors": { "rock": "#7d7568", "rock2": "#6a6357", "moss": "#557c3c" },
  "parts": [
    { "name": "big", "s": "ball", "at": [0, 0, 14], "r": [62, 50, 42], "n": 7, "rings": 4, "c": "rock", "jit": 9 },
    { "name": "small", "s": "ball", "at": [52, 28, 6], "r": [28, 24, 22], "n": 6, "rings": 3, "c": "rock2", "jit": 5 },
    { "name": "moss", "s": "ball", "at": [-6, 4, 46], "r": [36, 28, 10], "n": 6, "rings": 3, "c": "moss", "jit": 4 }
  ]
},

bush: {
  "name": "Bush",
  "note": "Brush that hides champions",
  "ink": { "width": 1.4, "color": "#12201a", "push": 6 },
  "bones": { "root": [null, 0, 0, 0] },
  "colors": { "a": "#2b5e30", "b": "#357038", "c": "#417f3c" },
  "parts": [
    { "name": "middle", "s": "ball", "at": [0, 0, 26], "r": [46, 40, 40], "n": 7, "rings": 4, "c": "b", "jit": 7 },
    { "name": "right", "s": "ball", "at": [42, 12, 18], "r": 32, "n": 6, "rings": 4, "c": "a", "jit": 6 },
    { "name": "left", "s": "ball", "at": [-40, 8, 16], "r": 30, "n": 6, "rings": 4, "c": "c", "jit": 6 },
    { "name": "back", "s": "ball", "at": [8, -34, 20], "r": 32, "n": 6, "rings": 4, "c": "a", "jit": 6 }
  ]
}

};
if (typeof module !== 'undefined') module.exports = Models; else window.Models = Models;
