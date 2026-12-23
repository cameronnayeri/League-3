'use strict';
/* The summoner spells of style 2 that are drawn one drawing at a time. The drawing is done by the generators next to this file, here is only how each spell sets them.
     ignite   the fire burst, as wide as a champion, so they stand in it. Leans the way it was thrown
     port     the beam, straight up from the feet. The middle goes round for as long as Teleport takes */
const SPELLS = {};
const spellOf = (id, key, set) => SPELLS[id] ||= Studio.make(key, set);
const IGNITE = { seed: 11, tall: 265, lumps: 4, mix: 5, thick: 42, spread: 58, lean: 22, barb: 95, foot: 160, footTall: 13, crest: 7, scraps: 12, wave: 3, waveAt: 3, n: 17, heat: 48, light: '#ffe37a', mid: '#ff9020', dark: '#e2401a', glowCol: '#ff4a10' };
function ignite(d, { f = 0 } = {}) { return spellOf('ignite' + f, 'fire', { ...IGNITE, angle: (f * 180 / Math.PI + 360) % 360 }).draw(d); }
/* the beam is drawn around its own middle, so it is moved up by half its length */
const PORT = 600, BEAM = { seed: 4, far: PORT, angle: 90, wide: 25, level: 55, pushes: 80, often: 130, flow: 150, core: 50, streaks: 4, flameOn: 0, ribbons: 2, ribbonOut: 34, hitOn: 0, gatherOn: 0, dustOn: 0, round: 14, last: 7, light: '#fbeeff', beamCol: '#a24dff', ribbonCol: '#c79bff', ribbonDark: '#6a3fb0', glowCol: '#7429d8' };
function port(d) { return spellOf('port', 'beam', BEAM).draw(d).map(l => ({ ...l, f: (x, y) => l.f(x, y - PORT / 2) })); }
