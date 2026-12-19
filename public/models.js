/* Model recipes. Each model is made of parts, and each part is one shape fixed to a bone:
   s: 'box' (size [width, depth, height], taper = how much smaller the top is, shift = top slides [x, y])
      'cyl' (r, r2 = top radius, 0 makes a cone, h, n = sides)    'ball' (r or [rx, ry, rz], n, rings)
   name: what the lab calls it. at: centre of the part, measured from its bone. rot: [x, y, z] turn in degrees. c: a colour name from colors.
   mirror: true copies a right side part (x above 0) to the left. jit: shakes the corners for rough rocks and leaves.
   tex + face: a small pixel picture on one face of a box. Pixels are letters, ink says which colour each letter is.
   The model faces +y, z is up, +x is its right hand. One unit is one game unit, a champion is about 200 tall.
   Edit these in the lab (open /lab), then press Copy recipe and paste it back here. */
const Models = {

scout: {
  "name": "Scout",
  "note": "Original model for the Ezreal slot: a ranged scout with a short bow and a wide hat. Not Riot's design",
  "attack": "bow",
  "motion": { "stride": 0.8, "arms": 0.7, "bob": 8 },
  "bones": { "root": [null, 0, 0, 0], "hips": ["root", 0, 0, 62], "chest": ["hips", 0, 0, 6], "head": ["chest", 0, 0, 50], "armR": ["chest", 25, 0, 42], "armL": ["chest", -25, 0, 42], "legR": ["hips", 11, 0, 0], "legL": ["hips", -11, 0, 0] },
  "colors": { "skin": "#f2c7a2", "hair": "#4b2e22", "coat": "#2e6d68", "coat2": "#245652", "scarf": "#e0a338", "pants": "#3a3350", "boots": "#4a2e21", "belt": "#2b1d17", "hat": "#6a4a2e", "bow": "#8b5a2b", "string": "#efe6d2", "metal": "#c9c2b0", "eye": "#1d1720", "iris": "#2f8c7a", "white": "#ffffff", "blush": "#ef9f95", "mouth": "#8a3b36" },
  "parts": [
    { "name": "leg", "bone": "legR", "s": "box", "at": [0, 0, -28], "size": [17, 18, 52], "taper": 0.85, "c": "pants", "mirror": true },
    { "name": "boot", "bone": "legR", "s": "box", "at": [0, 4, -55], "size": [19, 28, 14], "taper": [1, 0.8], "c": "boots", "mirror": true },
    { "name": "hips", "bone": "hips", "s": "box", "at": [0, 0, 2], "size": [38, 26, 18], "c": "pants" },
    { "name": "belt", "bone": "hips", "s": "box", "at": [0, 0, 10], "size": [41, 29, 6], "c": "belt" },
    { "name": "buckle", "bone": "hips", "s": "box", "at": [0, 14, 10], "size": [8, 3, 7], "c": "metal" },
    { "name": "coat", "bone": "chest", "s": "box", "at": [0, 0, 24], "size": [38, 27, 38], "taper": [1.15, 1], "c": "coat" },
    { "name": "coat tail", "bone": "hips", "s": "box", "at": [0, -3, -8], "size": [42, 28, 24], "taper": [0.92, 0.95], "shift": [0, 0], "c": "coat2" },
    { "name": "scarf", "bone": "chest", "s": "cyl", "at": [0, 0, 45], "r": 19, "r2": 16, "h": 11, "n": 8, "c": "scarf" },
    { "name": "scarf end", "bone": "chest", "s": "box", "at": [-10, -16, 34], "size": [10, 4, 28], "rot": [18, 0, 12], "c": "scarf" },
    { "name": "quiver", "bone": "chest", "s": "cyl", "at": [8, -17, 28], "r": 8, "h": 42, "n": 6, "rot": [0, -24, 0], "c": "belt" },
    { "name": "arrows", "bone": "chest", "s": "box", "at": [17, -17, 50], "size": [10, 8, 10], "rot": [0, -24, 0], "c": "string" },
    { "name": "sleeve", "bone": "armR", "s": "box", "at": [3, 0, -15], "size": [14, 16, 34], "taper": 0.85, "c": "coat", "mirror": true },
    { "name": "hand", "bone": "armR", "s": "ball", "at": [4, 0, -36], "r": 8, "n": 6, "rings": 4, "c": "skin", "mirror": true },
    { "name": "bow grip", "bone": "armL", "s": "box", "at": [-4, 4, -36], "size": [5, 5, 14], "c": "belt" },
    { "name": "bow top", "bone": "armL", "s": "box", "at": [-4, 8, -12], "size": [4, 5, 34], "rot": [-22, 0, 0], "c": "bow" },
    { "name": "bow bottom", "bone": "armL", "s": "box", "at": [-4, 8, -60], "size": [4, 5, 34], "rot": [22, 0, 0], "c": "bow" },
    { "name": "string", "bone": "armL", "s": "box", "at": [-4, 1, -36], "size": [1.5, 1.5, 66], "c": "string" },
    { "name": "head", "bone": "head", "s": "box", "at": [0, 2, 30], "size": [56, 50, 52], "taper": 0.93, "c": "skin", "tex": "face", "face": "front" },
    { "name": "hair top", "bone": "head", "s": "box", "at": [0, -3, 48], "size": [60, 54, 22], "taper": 0.85, "c": "hair" },
    { "name": "hair back", "bone": "head", "s": "box", "at": [0, -21, 26], "size": [60, 16, 46], "taper": [1, 0.8], "c": "hair" },
    { "name": "hair side", "bone": "head", "s": "box", "at": [27, 0, 30], "size": [8, 30, 34], "taper": [1, 0.8], "c": "hair", "mirror": true },
    { "name": "hat brim", "bone": "head", "s": "cyl", "at": [0, -2, 60], "r": 50, "h": 4, "n": 10, "rot": [-8, 0, 0], "c": "hat" },
    { "name": "hat crown", "bone": "head", "s": "cyl", "at": [0, -4, 72], "r": 30, "r2": 24, "h": 24, "n": 8, "rot": [-8, 0, 0], "c": "hat" },
    { "name": "hat band", "bone": "head", "s": "cyl", "at": [0, -3, 64], "r": 31, "r2": 30, "h": 6, "n": 8, "rot": [-8, 0, 0], "c": "scarf" }
  ],
  "tex": {
    "face": { "ink": { "h": "hair", "k": "eye", "w": "white", "b": "iris", "p": "blush", "m": "mouth" }, "rows": [
      "hhhhhhhhhhhhhhhh",
      "hhhhhhhhhhhhhhhh",
      "hhhhhhhhhhhhhhhh",
      "hh.hhhhhhh.hhhhh",
      "h.....hhh......h",
      "................",
      "..kkk......kkk..",
      "..kwbk....kbwk..",
      "..kbbk....kbbk..",
      "..kbbk....kbbk..",
      "...kk......kk...",
      "................",
      ".pp..........pp.",
      ".......mm.......",
      "................",
      "................"] }
  }
},

minion: {
  "name": "Minion",
  "note": "Melee minion. Body and crest take the team colour",
  "attack": "swing",
  "motion": { "stride": 0.9, "arms": 0.6, "bob": 6, "pace": 13 },
  "bones": { "root": [null, 0, 0, 0], "hips": ["root", 0, 0, 30], "chest": ["hips", 0, 0, 4], "head": ["chest", 0, 0, 30], "armR": ["chest", 20, 0, 24], "armL": ["chest", -20, 0, 24], "legR": ["hips", 9, 0, 0], "legL": ["hips", -9, 0, 0] },
  "colors": { "body": "team", "dark": "team2", "metal": "#b8bcc4", "metal2": "#6f7480", "leather": "#4a3223", "steel": "#dfe3ea", "gold": "#d8a93a", "slit": "#15121a", "glow": "#ffe27a" },
  "parts": [
    { "name": "leg", "bone": "legR", "s": "box", "at": [0, 0, -14], "size": [12, 14, 26], "taper": 0.9, "c": "dark", "mirror": true },
    { "name": "foot", "bone": "legR", "s": "box", "at": [0, 3, -27], "size": [14, 20, 8], "c": "metal2", "mirror": true },
    { "name": "body", "bone": "chest", "s": "box", "at": [0, 0, 14], "size": [34, 26, 30], "taper": [1.12, 1], "c": "body" },
    { "name": "belt", "bone": "hips", "s": "box", "at": [0, 0, 2], "size": [33, 25, 9], "c": "leather" },
    { "name": "helmet", "bone": "head", "s": "box", "at": [0, 0, 20], "size": [48, 44, 42], "taper": 0.78, "c": "metal", "tex": "visor", "face": "front" },
    { "name": "crest", "bone": "head", "s": "box", "at": [0, -2, 45], "size": [6, 38, 12], "taper": [1, 0.7], "c": "body" },
    { "name": "arm", "bone": "armR", "s": "box", "at": [2, 0, -11], "size": [11, 12, 24], "taper": 0.85, "c": "dark", "mirror": true },
    { "name": "hand", "bone": "armR", "s": "ball", "at": [3, 0, -25], "r": 6.5, "n": 6, "rings": 4, "c": "leather", "mirror": true },
    { "name": "blade", "bone": "armR", "s": "box", "at": [3, 4, -50], "size": [8, 3, 40], "taper": [0.5, 1], "c": "steel" },
    { "name": "guard", "bone": "armR", "s": "box", "at": [3, 3, -30], "size": [16, 5, 4], "c": "gold" },
    { "name": "shield rim", "bone": "armL", "s": "box", "at": [-9, 6, -16], "size": [6, 30, 32], "taper": [1, 0.85], "c": "metal2" },
    { "name": "shield", "bone": "armL", "s": "box", "at": [-12, 6, -16], "size": [3, 25, 27], "taper": [1, 0.85], "c": "body" }
  ],
  "tex": {
    "visor": { "ink": { "k": "slit", "e": "glow" }, "rows": [
      "............",
      "............",
      "............",
      "............",
      "kkkkkkkkkkkk",
      "kkeekkkkeekk",
      "kkkkkkkkkkkk",
      ".....kk.....",
      ".....kk.....",
      "............"] }
  }
},

tree: {
  "name": "Tree",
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
