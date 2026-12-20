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
