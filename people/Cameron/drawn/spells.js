'use strict';
/* The summoner spells of style 2 that are drawn one drawing at a time. The drawing is done by the generators next to this file, here is only how each spell sets them.
     port     the beam, straight up from the feet. The middle goes round for as long as Teleport takes */
const SPELLS = {};
const spellOf = (id, key, set) => SPELLS[id] ||= Studio.make(key, set);
/* the beam is drawn around its own middle, so it is moved up by half its length */
const PORT = 600, BEAM = { seed: 4, far: PORT, angle: 90, wide: 25, level: 55, pushes: 80, often: 130, flow: 150, core: 50, streaks: 4, flameOn: 0, ribbons: 2, ribbonOut: 34, hitOn: 0, gatherOn: 0, dustOn: 0, round: 14, last: 7, light: '#fbeeff', beamCol: '#a24dff', ribbonCol: '#c79bff', ribbonDark: '#6a3fb0', glowCol: '#7429d8' };
function port(d) { return spellOf('port', 'beam', BEAM).draw(d).map(l => ({ ...l, f: (x, y) => l.f(x, y - PORT / 2) })); }
