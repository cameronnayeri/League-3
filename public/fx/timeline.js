'use strict';
/* A small score for an effect: how long it lives, what changes when, and which layers it has. For the effects of any champion.
   const T = Timeline.make('Name', { life: .15, tracks: { uCore: [[0, 1], [.054, 1], [.062, 0, 'snap']] }, layers: { uShowCore: 'White core' } });
   A track is a list of [seconds, value, how it gets there]. T.read(age) gives every track's value at that age, and 1 or 0 for every layer: names of uniforms, so it can go straight into VX.drawing.
   Nothing here runs by itself: the age comes from the effects clock, so pause, slow motion and holding one moment all work. The Workshop shows the layers and holds a moment (Timeline.hold, in seconds, or null) */
window.Timeline = (() => {
  const EASE = {
    line: k => k,
    in: k => k * k,
    out: k => 1 - (1 - k) * (1 - k),
    snap: k => 1 - (1 - k) ** 4,
    smooth: k => k * k * (3 - 2 * k),
    step: k => (k < 1 ? 0 : 1)
  };

  const at = (keys, t) => {
    let i = 0;
    while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const a = keys[i];
    const b = keys[i + 1];
    if (!b || t <= a[0]) return a[1];
    return a[1] + (b[1] - a[1]) * (EASE[b[2]] || EASE.line)((t - a[0]) / (b[0] - a[0]));
  };

  const all = new Map();

  function make(name, { life, tracks = {}, layers = {} }) {
    const off = {};
    const T = {
      name,
      life,
      tracks,
      layers,
      off,
      at: (track, t) => at(tracks[track], t),
      read(t, out = {}) {
        for (const k in tracks) out[k] = at(tracks[k], t);
        for (const k in layers) out[k] = off[k] ? 0 : 1;
        return out;
      }
    };
    all.set(name, T);
    return T;
  }

  return { at, make, all, hold: null };
})();
