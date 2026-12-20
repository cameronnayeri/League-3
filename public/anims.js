/* Animations, shared by every model with the same bones. A biped needs root, hips, chest, head, armR, foreR,
   armL, foreL, legR, shinR, legL, shinL. Any model with those names can play every clip here, so a new character
   is rigged the moment its parts sit on those bones.
   A clip: len in seconds, loop, ease ('curve' flows through keys, 'smooth' eases in and out of each, 'linear').
   keys: bone: [[time, turn x, turn y, turn z, move x, move y, move z], ...] sorted by time. Turns are in degrees:
   x swings a hanging limb forward, y swings it out to the side, z turns around the up axis.
   Made in the lab (open /lab, Animation), then Copy animations and paste here. */
const Anims = {
biped: {
  "idle": { "len": 2, "loop": true, "ease": "curve", "keys": {
    "root": [[0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, -1.5]],
    "chest": [[0, 0, 0, 0], [1, 2, 0, 0]],
    "head": [[0, 0, 0, 0], [1, -2.5, 0, 2]],
    "armR": [[0, 0, -6, 0], [1, 3, -9, 0]], "foreR": [[0, 10, 0, 0], [1, 15, 0, 0]],
    "armL": [[0, 0, 6, 0], [1, 3, 9, 0]], "foreL": [[0, 10, 0, 0], [1, 15, 0, 0]] } },
  "run": { "len": 0.6, "loop": true, "ease": "curve", "keys": {
    "root": [[0, 0, 0, 0, 0, 0, 0], [0.15, 0, 0, 0, 0, 0, 7], [0.3, 0, 0, 0, 0, 0, 0], [0.45, 0, 0, 0, 0, 0, 7]],
    "hips": [[0, 0, 0, -8], [0.3, 0, 0, 8]],
    "chest": [[0, -10, 0, 8], [0.3, -10, 0, -8]],
    "head": [[0, 6, 0, -6], [0.3, 6, 0, 6]],
    "legR": [[0, 40, 0, 0], [0.15, 0, 0, 0], [0.3, -40, 0, 0], [0.45, 0, 0, 0]],
    "shinR": [[0, -8, 0, 0], [0.15, -12, 0, 0], [0.3, -35, 0, 0], [0.45, -75, 0, 0]],
    "legL": [[0, -40, 0, 0], [0.15, 0, 0, 0], [0.3, 40, 0, 0], [0.45, 0, 0, 0]],
    "shinL": [[0, -35, 0, 0], [0.15, -75, 0, 0], [0.3, -8, 0, 0], [0.45, -12, 0, 0]],
    "armR": [[0, -35, -8, 0], [0.3, 35, -8, 0]], "foreR": [[0, 40, 0, 0], [0.3, 60, 0, 0]],
    "armL": [[0, 35, 8, 0], [0.3, -35, 8, 0]], "foreL": [[0, 60, 0, 0], [0.3, 40, 0, 0]] } },
  "swing": { "len": 0.9, "loop": true, "ease": "smooth", "keys": {
    "chest": [[0, 0, 0, 0], [0.4, 4, 0, 15], [0.6, -15, 0, -20], [0.9, 0, 0, 0]],
    "armR": [[0, 0, -6, 0], [0.35, 150, -15, 0], [0.5, 150, -15, 0], [0.6, -20, -15, 0], [0.9, 0, -6, 0]],
    "foreR": [[0, 10, 0, 0], [0.35, 30, 0, 0], [0.5, 40, 0, 0], [0.6, 0, 0, 0], [0.9, 10, 0, 0]],
    "armL": [[0, 0, 6, 0], [0.4, 30, 10, 0], [0.6, 20, 6, 0], [0.9, 0, 6, 0]],
    "foreL": [[0, 20, 0, 0], [0.4, 60, 0, 0], [0.9, 20, 0, 0]],
    "legR": [[0, 0, 0, 0], [0.5, -15, 0, 0], [0.9, 0, 0, 0]],
    "legL": [[0, 0, 0, 0], [0.5, 15, 0, 0], [0.9, 0, 0, 0]] } }
}
};
if (typeof module !== 'undefined') module.exports = Anims; else window.Anims = Anims;
