'use strict';
/* Roamer's Q in style 2: his ghost cats, dark with lines of light (Cameron's pick, December 24: "dark 100"). Made by studio/cats3.js from the game's own cat: cat-model.js is assets/cat.glb as numbers, cat3d.js turns it into flat shapes.
   rcats: the whole throw, 640 units long with its middle in the middle of the picture, in nine ways (sixteen with the mirrored ones), because the cone is only 11 degrees to each side. public/fx/drawn.js lays it from his suitcase to where the cone ends.
   Its front runs as far as the front of the rules does (qTime and the 1.45 in champs.js): when the time of Q changes a lot, change fly too */
{
const DARK = { fill: '#140626', see: 85, light: '#b88aff', seed: 1 }, FAR = 640, made = {};
/* far: how much shorter this way looks from the camera, 1 sideways */
globalThis.rcats = (d, { f, way }) => { const a = (way - 2) * Math.PI / 4, far = Math.hypot(Math.cos(a), Math.sin(a) * .829); return (made[way] ||= Studio.make('cats3', { ...DARK, angle: (f * 180 / Math.PI + 360) % 360 /* never below 0, the kit would make it 0 */, reach: Math.round(FAR * far) })).draw(d); };
}
