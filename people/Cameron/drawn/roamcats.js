'use strict';
/* Roamer's Q in style 2: his ghost cats, dark with lines of light (Cameron's pick, December 24: "dark 100"). Made by studio/cats3.js from the game's own cat: cat-model.js is assets/cat.glb as numbers, cat3d.js turns it into flat shapes.
   rcats: the whole throw, 640 units long with its middle in the middle of the picture, in nine ways (sixteen with the mirrored ones), because the cone is only 11 degrees to each side. public/fx/drawn.js lays it from his suitcase to where the cone ends.
   Its front runs as far as the front of the rules does (qTime and the 1.45 in champs.js): when the time of Q changes a lot, change fly too */
{
const DARK = { fill: '#140626', see: 85, light: '#b88aff', seed: 1 }, FAR = 640, made = {};
/* far: how much shorter this way looks from the camera, 1 sideways */
globalThis.rcats = (d, { f, way }) => { const a = (way - 2) * Math.PI / 4, far = Math.hypot(Math.cos(a), Math.sin(a) * .829); return (made[way] ||= Studio.make('cats3', { ...DARK, angle: (f * 180 / Math.PI + 360) % 360 /* never below 0, the kit would make it 0 */, reach: Math.round(FAR * far) })).draw(d); };
/* the cat of his E (roamer-cel.js, ghost): only its front, 100 units long, the game draws the ribbon behind it. 24 ways it can look, counted against the clock from the right, 8 poses for each: six of a calm run that goes round, a leap and a landing. Drawing number way * 8 + pose */
const RUN = ['leap', 'stand', 'pounce'], TIP = { leap: .1, pounce: -.12, stand: 0 }, FRONT = { line: 5, light: '#b88aff', fill: '#140626', eyes: '#fff0c8', glow: '#8f5cff', eyeGlow: '#ffb45c' };
globalThis.rcat = d => { const look = Math.floor(d / 8) / 24 * Math.PI * 2, i = d % 8, from = 28, soft = i < 6 ? .55 : 1, a = i === 6 ? 'leap' : i === 7 ? 'pounce' : RUN[i >> 1], b = i < 6 ? RUN[((i >> 1) + 1) % 3] : a, k = i < 6 ? (i % 2) / 2 : 0, pose = POSES[a].map((v, j) => { const w = v + (POSES[b][j] - v) * k, s = POSES.stand[j]; return s + (w - s) * soft; }), side = Math.cos(look);
  const f = catFlat({ size: 100, a: Math.atan2(Math.sin(look) / Math.sin(from * Math.PI / 180), side) - side * .42, tip: (TIP[a] + (TIP[b] - TIP[a]) * k) * soft, pose, side: 0, front: -.3, line: FRONT.line, from });
  return [{ col: FRONT.fill, f: f.all, see: .85, glow: FRONT.glow, slack: 8 }, { col: FRONT.light, f: f.lines, glow: FRONT.glow, slack: 8 }, ...(f.sees ? [{ col: FRONT.eyes, f: f.eyes, glow: FRONT.eyeGlow, slack: 8 }] : [])]; };
}
