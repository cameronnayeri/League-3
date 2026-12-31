'use strict';
/* What Gimbal is made of. The shading itself is public/metal.js, for any model built in code.
   Every part of his body lands in one slot, picked from its bone and its colour key (slotOf), so a new part gets a fitting one by itself. LOOK says for each slot which colour and which stuff: satin, brushed, polished, gun, graphite, paint, enamel, rubber (STUFF in metal.js) */
window.GimbalMetal = (() => {
  const SLOT = ['arm', 'head', 'groove', 'lid', 'hull', 'fender', 'yoke', 'cap', 'armour', 'bumper', 'frame', 'joint', 'base', 'vent', 'tire', 'hub', 'muz', 'deep', 'secA', 'secB', 'rail', 'rod', 'rim', 'tread'];
  const N = Object.fromEntries(SLOT.map((k, i) => [k, i]));
  /* bone and colour key to slot. Keys in gimbal.js: h and h2 the shell, i ivory, i2 and s the sections in the arm, g and
     g2 mechanics, m black, d the darkest */
  function slotOf(p) {
    const b = p.bone || 'root';
    const c = p.c;
    const wheel = /^wheel/.test(b);
    const low = /^(root|steer|base)/.test(b);
    const head = /^(wrist|band|flap|muz|lid)/.test(b);
    const sec = /^(up|fo)[AB]$/.test(b);

    if (c === 'i2') return 'secA';
    if (c === 's') return 'secB';
    if (c === 'd') return 'deep';

    // thin round bars: the pistons
    if (p.s === 'loft' && p.loft && !head && !wheel && (c === 'g' || c === 'g2') && p.loft.every(r => r[1] <= 6.5)) {
      return 'rod';
    }
    if (wheel) {
      return c === 'm' ? 'tire' : c === 'h2' || c === 'h' ? 'hub' : c === 'g' ? 'joint' : 'tread';
    }
    if (c === 'm') return head ? 'muz' : 'tire';
    if (c === 'h' || c === 'h2') {
      return head
        ? c === 'h2'
          ? 'groove'
          : /^flap/.test(b)
            ? 'lid'
            : 'head'
        : b === 'turret'
          ? 'yoke'
          : /^steer/.test(b)
            ? 'fender'
            : low
              ? 'hull'
              : 'arm';
    }
    if (c === 'i') return head ? 'armour' : low ? 'bumper' : 'cap';

    if (sec) return 'rail';
    if (b === 'muz') return 'rim';
    /* round the lenses, lighter than their face and the groove behind it */
    if (head) return 'vent';

    return b === 'turret' ? 'base' : c === 'g2' ? (low ? 'frame' : 'joint') : low ? 'frame' : 'joint';
  }

  /* warm ceramic: an ivory shell, dark steel mechanics, polished sections. For each slot its colour and its stuff. Cyan
     is his energy and orange the heat of W: neither is used on the body */
  const LOOK = {
  arm: ['#fff3da', 'enamel'], head: ['#fff8e2', 'enamel'], groove: ['#5b616b', 'brushed'], lid: ['#fff3da', 'enamel'], hull: ['#dccdaf', 'paint'], fender: ['#f0e6d0', 'paint'],
  yoke: ['#f6e9cc', 'enamel'], cap: ['#6d737d', 'satin'], armour: ['#535963', 'satin'], bumper: ['#666c76', 'paint'], frame: ['#2f3239', 'gun'], joint: ['#2f3239', 'gun'],
  base: ['#353941', 'gun'], vent: ['#2f323a', 'graphite'], tire: ['#3e3935', 'rubber'], hub: ['#aeb4bd', 'satin'], muz: ['#2c2e35', 'graphite'], deep: ['#1b1c21', 'graphite'],
  secA: ['#d3d8dc', 'polished'], secB: ['#edf0f2', 'polished'], rail: ['#444954', 'gun'], rod: ['#aab2bd', 'polished'], rim: ['#6b717c', 'gun'], tread: ['#5c564f', 'rubber'] };

  /* dark where parts meet, worked out once from the model at rest (arm straight forward) and stored in its corners as a
     grey, the colour comes later from LOOK */
  const JOINTS = [[0, 92], [104, 92], [208, 92]];
  const c01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  function contact([x, y, z], p) {
    const b = p.bone || 'root';
    const k = slotOf(p);
    let f = 1;
    if (/^(root|steer)/.test(b)) f *= .62 + .38 * c01((z - 4) / 40); // the street takes the light from below
    if (b === 'root' && z > 54 && Math.hypot(x, y) < 60) f *= .78; // under the turret
    if (b === 'turret' && z < 80 && k !== 'base') f *= .72; // where the yoke stands on it
    if (Math.abs(x) < 17) {
      for (const [jy, jz] of JOINTS) {
        const d = Math.hypot(y - jy, z - jz);
        if (d < 30) f *= .62 + (.38 * d) / 30;
      }
    }
    // deep in the sleeve at one end
    if (k === 'secA' || k === 'secB') {
      const t = c01((y - (b[0] === 'u' ? 0 : 104) - 6) / 90);
      f *= .74 + .26 * t;
    }
    // beside the bands, which stand out over it
    if (k === 'groove') f *= .66 + .34 * c01((8 - Math.abs(y - 208 - 47.5) + 6) / 10);
    return f;
  }

  let bodyLook = null,
    lensLook = null,
    model = null;
  /* his body, one model for every Gimbal */
  const body = (R, SV) => {
    if (model) return model;
    bodyLook = Gfx.metal.look(
      p => N[slotOf(p)],
      SLOT.map(k => LOOK[k])
    );
    return (model = R.model({
      ...SV.body(),
      shade: { metal: bodyLook },
      tint: (v, p) => {
        const f = contact(v, p);
        return [f, f, f];
      }
    }));
  };
  /* a ring of lenses (GimbalRig.lenses) as glass */
  const glass = rec => {
    if (!lensLook) {
      lensLook = Gfx.metal.look(
        p => (p.c === 'bez' ? 1 : /^(core|eyeC|hot|w3)$/.test(p.c) && p.r < 6 ? 2 : 0),
        [['#ffffff', 'glass'], ['#ffffff', 'graphite'], ['#ffffff', 'glow']]
      );
    }
    return { ...rec, shade: { metal: lensLook } };
  };

  return { LOOK, SLOT, slotOf, body, glass };
})();
