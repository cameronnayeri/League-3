/* The dust slam aimed at the camera (down, and down to the side) is a drawing of its own: heap() in dust.js here, made in the particle studio.
   kit.js (one folder up) and dust.js are copies from the studio. bake.js uses them for the first two ways of dust */
const nearDust = {};
function dust(d, { big, way }) { const k = big + '-' + way, e = nearDust[k] ||= Studio.make('dust', big ? { ...GENS.dust.presets.find(p => p.name === 'Big').set, size: 132, n: 24, angle: 270 + way * 45 } : { ...GENS.dust.presets[0].set, n: 12, angle: 270 + way * 45 }); return d < e.n ? e.draw(d) : []; }
