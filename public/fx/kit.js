'use strict';

/* The drawing tools every effect shares: simple shapes, puffs and sparks, picture cards, and the settings of the Effects sliders (fx, F, set).
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).kit = env => {
  const { Geo, hex, R, TX, clamp, PITCH } = env;

  /* light: bolts, stars and crystals, a few flat triangles each */
  const glow = (pts, faces, o) => {
    const g = Geo();
    for (const [a, b, c, col] of faces) {
      g.tri(pts[a], pts[b], pts[c], [0, 0], [0, 0], [0, 0], hex(col), -2);
    }
    return R.mesh([{ v: g.v, tex: TX.white, glow: true, ...o }]);
  };

  const boltOf = (w1, w2, a, b) =>
    glow(
      [[0, 46, 0], [7, 20, 0], [0, 20, 7], [-7, 20, 0], [0, 20, -7], [0, -110, 0]],
      [[0, 1, 2, w1], [0, 2, 3, w1], [0, 3, 4, w2], [0, 4, 1, w2], [5, 2, 1, a], [5, 3, 2, b], [5, 4, 3, a], [5, 1, 4, b]]
    );

  const starOf = (c1, c2) => {
    const p = [];
    const f = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? 4 : 20;
      p.push([Math.cos(a) * r, Math.sin(a) * r * .56, Math.sin(a) * r * .83]);
    }
    p.push([0, 0, 0]);
    for (let i = 0; i < 8; i++) f.push([8, i, (i + 1) % 8, i % 2 ? c2 : c1]);
    return glow(p, f);
  };

  const gemOf = (c1, c2, c3) => {
    const p = [[0, 0, 64], [0, 0, -64]];
    const f = [];

    for (let i = 0; i < 6; i++) p.push([Math.cos(i * 1.0472) * 34, Math.sin(i * 1.0472) * 34, 0]);

    for (let i = 0; i < 6; i++) {
      const a = 2 + i;
      const b = 2 + ((i + 1) % 6);
      f.push([0, a, b, i % 2 ? c1 : c2], [1, b, a, i % 2 ? c2 : c3]);
    }
    return glow(p, f);
  };

  const bowOf = (c1, c2) => {
    const p = [];
    const f = [];
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const a = (i / n - .5) * 2;
      const x = a * 160;
      const y = -a * a * 120;
      p.push([x, y + 40, 0], [x * .92, y - 34 * (1 - a * a), 0], [x * .96, y, 34 * (1 - a * a)]);
    }
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      const m = k + 3;
      f.push(
        [k, m, k + 2, c1],
        [m, m + 2, k + 2, c1],
        [k + 2, m + 2, k + 1, c2],
        [m + 2, m + 1, k + 1, c2],
        [k + 2, m, k, c1],
        [k + 2, m + 2, m, c1]
      );
    }
    return glow(p, f);
  };
  /* everything that flies: moves a list of { x, y, z, vx, vy, vz, t, life } on by dt and gives back the ones to draw now (t below 0 has not started yet).
   g pulls down (or q.g, each its own), drag slows it over the street, lift up and down, floor is how low it can fall. How it looks is up to each effect */
  function fly(list, dt, { g = 0, drag = 0, lift = 0, floor = -1e9 } = {}) {
    const d = Math.exp(-drag * dt);
    const l = Math.exp(-lift * dt);
    const out = [];

    for (const q of list) {
      q.t += dt;
      if (q.t < 0) continue;
      q.vz = (q.vz || 0) - (q.g ?? g) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z = Math.max(floor, q.z + q.vz * dt);
      q.vx *= d;
      q.vy *= d;
      q.vz *= l;
      if (q.t < q.life) out.push(q);
    }
    return out;
  }
  let sparks = [];

  function pop(x, y, z, n = 5, size = .8, speed = 260, team = 0) {
    sparks.push({ x, y, z, vx: 0, vy: 0, vz: 0, s: size * 2.2, t: 0, life: .13, team });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random();
      const v = speed * (.5 + Math.random() * .7);
      sparks.push({
        x,
        y,
        z,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: (Math.random() - .2) * v,
        s: size * (.4 + Math.random() * .6),
        t: 0,
        life: .22 + Math.random() * .2,
        team
      });
    }
    if (sparks.length > 140) sparks.splice(0, sparks.length - 140);
  }
  /* ---------- fire, oil, dust and smoke. A few chunky shapes, moved about every picture ---------- */
  const flameOf = () => {
    const g = Geo();
    const W = ['#ffe27a', '#ffc23a'];
    const M = ['#ff9d2e', '#ff8420'];
    const H = ['#ff6a1f', '#f0481c'];
    const T = (a, b, c, k) => g.tri(a, b, c, [0, 0], [0, 0], [0, 0], hex(k), -2);
    for (const [x, y, r, h] of [[0, 0, 17, 88], [17, 9, 11, 54], [-14, 12, 10, 44]]) {
      const n = 5;
      const ring = (q, z, w) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 6.2832 + w;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q, z];
        });
      const a = ring(r * .8, 0, 0);
      const b = ring(r, h * .26, .4);
      const c = ring(r * .6, h * .6, .8);
      const tip = [x + r * .35, y, h];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const k = i % 2;
        T(a[i], a[j], b[i], W[k]);
        T(a[j], b[j], b[i], W[k]);
        T(b[i], b[j], c[i], M[k]);
        T(b[j], c[j], c[i], M[k]);
        T(c[i], c[j], tip, H[k]);
      }
    }
    return R.mesh([{ v: g.v, tex: TX.white, glow: true }]);
  };

  const lumpOf = (c1, c2, glows) => {
    const g = Geo();
    const n = 6;
    const P = [[0, 0, 11]];
    const F = [];
    for (const [z, r, w] of [[5, 9.5, 0], [-5, 9, .5]]) {
      for (let i = 0; i < n; i++) {
        const a = ((i + w) / n) * 6.2832;
        P.push([Math.cos(a) * r, Math.sin(a) * r, z]);
      }
    }
    P.push([0, 0, -10]);
    for (let i = 0; i < n; i++) {
      const a = 1 + i;
      const b = 1 + ((i + 1) % n);
      const c = 7 + i;
      const d = 7 + ((i + 1) % n);
      F.push([0, a, b, c1], [a, c, b, c1], [b, c, d, c2], [13, d, c, c2]);
    }
    for (const [a, b, c, k] of F) g.tri(P[a], P[b], P[c], [0, 0], [0, 0], [0, 0], hex(k), -2);
    return R.mesh([{ v: g.v, tex: TX.white, glow: glows }]);
  };

  const FLAME = flameOf();
  const SMOKE = lumpOf('#d9d6d2', '#b9b5b4');
  const DUST = lumpOf('#cdb491', '#a98d6c');
  const DROP = lumpOf('#1d2532', '#090c12');
  const ASH = starOf('#ffd27a', '#ff6a1f');
  const rnd = (i, k = 0) => {
    const h = Math.sin(i * 91.7 + k * 47.3 + 3) * 43758.5;
    return h - Math.floor(h);
  };

  SMOKE.soft = ASH.soft = true; // the ink line does not go around these
  let puffs = [];

  const puff = (m, x, y, z, o) => {
    const p = { m, x, y, z, vx: 0, vy: 0, vz: 30, a: .3, b: .8, life: 1, t: 0, ...o };
    if (m === SMOKE) {
      p.life *= env.SM.smokeLife;
      p.pk = p.pk ? [1, 2, 4, 6][(Math.random() * 4) | 0] : [3, 5, 7][(Math.random() * 3) | 0];
      p.flip = Math.random() < .5 ? -1 : 1;
    }
    puffs.push(p);
    if (puffs.length > 240) puffs.shift();
  };
  /* ---------- water: Snorkel's shots, splashes and wet feet ---------- */
  const WATER = lumpOf('#8fd6fa', '#2f95dc', true);
  const FOAM = lumpOf('#ffffff', '#b5e4fb', true);
  const JET = boltOf('#ffffff', '#dff5ff', '#7accf4', '#3f9fe0');
  const WET = [WATER, FOAM];
  WATER.soft = FOAM.soft = true;
  /* ---------- effect settings: the Effects tab in the testing tools. Only the look, never the rules, so each player has their own, kept in this browser ----------
   fx(group, [id, name, start value, min, max, step, unit]). A unit of 'color' is a color picker. Read a value with F(id). Copy in the Effects tab gives the changed ones, to bake in here as start values */
  const FXD = {};
  const FXL = [];
  const fxv = (() => {
    try {
      return JSON.parse(localStorage.mobaFX || '{}') || {};
    } catch {
      return {};
    }
  })();
  const F = id => fxv[id] ?? FXD[id];

  const fx = (group, list) => {
    for (const [id, name, def, min, max, step, unit] of list) {
      FXD[id] = def;
      FXL.push({ id, group, name, def, min, max, step, unit });
    }
  };

  let fxVer = 0;

  const fxSave = () => {
    fxVer++;
    try {
      localStorage.mobaFX = JSON.stringify(fxv);
    } catch {}
  };

  window.FX = {
    list: FXL,
    get: F,
    was: id => FXD[id],
    changed: () => ({ ...fxv }),
    set(id, v) {
      if (v == null || v === FXD[id]) {
        delete fxv[id];
      } else {
        fxv[id] = v;
      }
      fxSave();
    },
    all(d) {
      for (const k of Object.keys(fxv)) delete fxv[k];
      for (const k in d || {}) if (k in FXD) fxv[k] = d[k];
      fxSave();
    }
  };
  /* a water jet's settings, the same list for each jet: p is its name (q for Snorkel's Q, r for her sniper shot), d its
     start values */
  const jetFx = (p, title, d) => {
    const c = (k, name) => [p + '.' + k, name, d[k], 0, 0, 0, 'color'];
    const n = (k, name, min, max, step, unit) => [p + '.' + k, name, d[k], min, max, step, unit];
    fx(title + ': line', [
      n('wide', 'Thickness', 1, 80, .5, ' units'),
      n('core', 'White middle width', 0, 1, .01, ' x'),
      n('glowW', 'Glow width', 1, 6, .05, ' x'),
      n('glowS', 'Glow strength', 0, 1.5, .01, ' x'),
      n('bright', 'Brightness', 0, 2, .01, ' x'),
      n('trail', 'Fade trail length', 0, 3000, 10, ' units'),
      n('hold', 'Fully bright part of the trail', 0, 1, .01, ' x'),
      n('curve', 'Fade curve', .2, 5, .05, ' x'),
      n('wob', 'Thickness wobble', 0, .5, .01, ' x'),
      n('z', 'Height', 0, 300, 1, ' units'),
      n('fade', 'Fade out after it is gone', .02, 2, .01, ' s'),
      c('cCore', 'Middle color'),
      c('cEdge', 'Edge color'),
      c('cGlow', 'Glow color')
    ]);
    fx(title + ': front', [
      n('bulb', 'Bulb size', 0, 120, .5, ' units'),
      n('bLong', 'Bulb length', .3, 6, .05, ' x'),
      n('bwob', 'Bulb wobble', 0, .5, .01, ' x'),
      n('headLen', 'Glow trailing back from the front', 0, 3000, 10, ' units'),
      n('headW', "That glow's width", 0, 200, 1, ' units'),
      n('headS', "That glow's strength", 0, 2, .01, ' x'),
      c('cBulb', 'Bulb color'),
      c('cBulbDeep', 'Bulb shadow color'),
      c('cShine', 'Bulb shine color')
    ]);
    fx(title + ': splashes along the line', [
      n('flakes', 'How many', 0, 20, .1, ''),
      n('flakeSize', 'Size', 0, 4, .05, ' x'),
      n('flakeOut', 'How far out they fly', 0, 4, .05, ' x'),
      n('flakeLife', 'How long they last', .05, 1.5, .01, ' s')
    ]);
    fx(title + ': drops and flashes', [
      n('drops', 'Drops peeling off the front', 0, 1, .01, ' x'),
      n('dropSize', 'Drop size', 0, 5, .05, ' x'),
      n('dropFly', 'Drop speed', 0, 4, .05, ' x'),
      n('mDrops', 'Drops at the gun', 0, 80, 1, ''),
      n('mGlow', 'Flash at the gun', 0, 400, 1, ' units'),
      n('hDrops', 'Drops where it lands', 0, 120, 1, ''),
      n('hUp', 'Splash height', 0, 4, .05, ' x'),
      n('hGlow', 'Flash where it lands', 0, 400, 1, ' units'),
      n('tight', 'Flash tightness', .05, 1, .01, ' x')
    ]);
    fx(title + ': wet line on the ground', [
      n('wet', 'How long it stays', 0, 10, .1, ' s'),
      n('wetW', 'Width', 0, 150, 1, ' units'),
      n('wetDark', 'How dark', 0, 1, .01, ' x'),
      n('wetShine', 'Shine down the middle', 0, 1, .01, ' x'),
      n('wetRag', 'Ragged edges', 0, 1, .01, ' x'),
      n('puddle', 'Puddle where it lands', 0, 300, 1, ' units'),
      n('puddleLife', 'How long the puddle stays', 0, 10, .1, ' s'),
      c('cWet', 'Wet color'),
      c('cWetShine', 'Shine color')
    ]);
  };
  fx('Whole game', [['game.shake', 'Screen shake', 1, 0, 3, .05, ' x']]);
  fx('Houses in front of you', [
    ['houses.near', 'Fade starts this close to a house', Houses.START.near, 22, 250, 2, ' units'],
    ['houses.wide', 'Street cleared to each side', Houses.START.wide, 60, 700, 10, ' units'],
    ['houses.group', 'Size of a group (0 one by one)', Houses.START.group, 0, 1400, 20, ' units'],
    ['houses.stump', 'Solid rest: how tall', Houses.START.stump, 6, 120, 2, ' units'],
    ['houses.shape', 'Faded shape: how much you see', Houses.START.shape, 0, 60, 1, ' %'],
    ['houses.line', 'Line round it: how much stronger', Houses.START.line, 0, 60, 1, ' %'],
    ['houses.thick', 'Line round it: how thick', Houses.START.thick, .5, 6, .25, ' px'],
    ['houses.color', 'Color of shape and line', Houses.START.color, 0, 0, 0, 'color']
  ]);
  for (const g in Hurt.SETTINGS) fx(g, Hurt.SETTINGS[g]); // what was just lost on a health bar (hurtbar.js)
  for (const g in Clicks.SETTINGS) fx(g, Clicks.SETTINGS[g]); // the marks where you click to walk (clicks.js)
  /* ---------- Snorkel's water jets (Q, and the sniper shot of her R): a glowing line that shoots out of the gun with a fade trailing behind the front, a bulb of water at the front with a glow streaking back from it ----------
   Colors and shapes from Cameron's Midjourney sheets. All of it is lit by adding light, so dark means see through. The line is made of fixed length pieces from the front back, cut at the gun, so it never stretches.
   The sniper shot also throws splashes off the sides of the line and leaves a wet line on the street for a moment */
  const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const scl = (c, k) => c.map(v => v * k);
  const toHex = c =>
    '#' +
    c
      .map(x =>
        Math.round(clamp(x, 0, 1) * 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('');
  const SET = {};
  const set = p => SET[p] || (SET[p] = new Proxy({}, { get: (_, k) => F(p + '.' + k) }));
  const KIT = {};

  const soft = m => {
    m.soft = true;
    return m;
  };
  const addMesh = v => soft(R.mesh([{ v, tex: TX.white, add: true }]));
  /* rows of [y, half width, brightness] with a brightness across [x, k]: a flat glow lying along the line */
  const sheet = (rows, across, c) => {
    const v = [];
    const put = (x, y, k) => v.push(x, y, 0, 0, 0, c[0] * k, c[1] * k, c[2] * k, -2);

    for (let i = 0; i + 1 < rows.length; i++) {
      const [y0, w0, b0] = rows[i];
      const [y1, w1, b1] = rows[i + 1];
      for (let j = 0; j + 1 < across.length; j++) {
        const [xa, ka] = across[j];
        const [xb, kb] = across[j + 1];
        put(xa * w0, y0, ka * b0);
        put(xb * w0, y0, kb * b0);
        put(xb * w1, y1, kb * b1);
        put(xa * w0, y0, ka * b0);
        put(xb * w1, y1, kb * b1);
        put(xa * w1, y1, ka * b1);
      }
    }
    return addMesh(v);
  };
  /* one piece of the line, front y = 0 as bright as a, back y = -1 as bright as b (in 16ths). Every corner has its own
     color, so it is a smooth fade */
  const piece = (K, a, b) => {
    const key = a * 17 + b;
    if (K.P[key]) return K.P[key];
    const v = [];
    const put = (x, y, c, k) => v.push(x, y, 0, 0, 0, c[0] * k, c[1] * k, c[2] * k, -2);
    const A = K.acr;

    for (let i = 0; i + 1 < A.length; i++) {
      const [x0, c0] = A[i];
      const [x1, c1] = A[i + 1];
      const fa = a / 16;
      const fb = b / 16;
      put(x0, 0, c0, fa);
      put(x1, 0, c1, fa);
      put(x1, -1, c1, fb);
      put(x0, 0, c0, fa);
      put(x1, -1, c1, fb);
      put(x0, -1, c0, fb);
    }

    return (K.P[key] = addMesh(v));
  };
  /* ---------- her whistle (W): rings of sound racing out to the edge, a burst with an exclamation mark over her head, shards and lines flying out, sparks on everyone it slows ----------
   From Cameron's Midjourney picks. The rings are lit by adding light, the burst and shards are flat colors. All of it is in the Effects tab under Snorkel W */
  // a spot on a flat card that faces the camera, d toward the camera
  const WK = { v: -1 };
  const W = set('w');
  const FACE = (u, v, d = 0) => (
    (d *= .01),
    [u, Math.sin(PITCH) * v - Math.cos(PITCH) * d, Math.cos(PITCH) * v + Math.sin(PITCH) * d]
  );
  /* a soft glow card facing the camera: bright middle fading out smoothly */
  const softGlow = (c, k) => {
    const v = [];
    const n = 16;
    const rings = [[0, 1], [.25, .7], [.5, .38], [.75, .14], [1, 0]];
    const put = (q, b) => v.push(q[0], q[1], q[2], 0, 0, c[0] * b * k, c[1] * b * k, c[2] * b * k, -2);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832;
      const a1 = ((i + 1) / n) * 6.2832;
      const A = (r, a) => FACE(Math.cos(a) * r, Math.sin(a) * r, -1);
      for (let j = 0; j + 1 < rings.length; j++) {
        const [r0, b0] = rings[j];
        const [r1, b1] = rings[j + 1];
        put(A(r0, a0), b0);
        put(A(r1, a0), b1);
        put(A(r1, a1), b1);
        put(A(r0, a0), b0);
        put(A(r1, a1), b1);
        put(A(r0, a1), b0);
      }
    }
    return addMesh(v);
  };
  /* Nue's lightning pictures, from Cameron's Midjourney picks: six bolts (1 to 3 soft and pixelly, 4 to 6 sharp), two crackling rings for his R (taking turns, so it flickers) and the red ring of his W. Lit by adding light, so black is see through.
   npic(name, shape, level, tint): 'up' stands from the street to 1 high, leaning back to face the camera, as wide as the picture, the top of the picture up ('down' is the same upside down, the thick end on the street); 'lie' lies along y from 0 to 1 ('lie3' is the 4th of n.trailRep slices, for a trail made of pieces); 'flat' is centered on the street, 1 across. level is brightness in 16ths */
  const NP = {};

  for (const k of [
    'bolt1',
    'bolt2',
    'bolt3',
    'bolt4',
    'bolt5',
    'bolt6',
    'zapring1',
    'zapring2',
    'wring',
    'smfburst',
    'smfring1',
    'smfring2',
    ...[1, 2, 3, 4, 5].map(i => 'smflame' + i),
    ...[1, 2, 3, 4, 5, 6, 7].map(i => 'smspark' + i),
    ...[1, 2, 3].map(i => 'smstreak' + i),
    ...[1, 2, 3, 4, 5, 6, 7].map(i => 'smoke' + i)
  ]) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.width;
      c.height = im.height;
      c.getContext('2d').drawImage(im, 0, 0);
      NP[k] = { tex: R.texture(c), asp: im.width / im.height };
    };
    im.src = (window.at || String)('assets/fx/' + k + '.png');
  }

  const NPC = { v: -1, m: new Map() };
  const npic = (k, shape, lv, tint = env.NS.cBolt, see = false) => {
    const P = NP[k];
    if (!P) return null;
    if (NPC.v !== fxVer) {
      NPC.v = fxVer;
      for (const m of NPC.m.values()) R.drop(m);
      NPC.m.clear();
    }
    lv = clamp(Math.round(lv), 1, see ? 16 : 40);
    const key = k + shape + lv + tint + (see ? 'A' : '');
    let m = NPC.m.get(key);
    if (m) return m;

    const c = see ? hex(tint) : scl(hex(tint), lv / 16);
    const v = [];
    const a = P.asp / 2;
    const b = .5 / P.asp;
    const sl = shape.startsWith('lie') && shape.length > 3 ? +shape.slice(3) : -1;
    const n = Math.round(env.NS.trailRep);
    const v0 = sl < 0 ? 0 : sl / n;
    const v1 = sl < 0 ? 1 : (sl + 1) / n;
    const sp = Math.sin(PITCH);
    const cp = Math.cos(PITCH);
    const q =
      shape === 'up'
        ? [[-a, 0, 0, 0, 1], [a, 0, 0, 1, 1], [a, sp, cp, 1, 0], [-a, sp, cp, 0, 0]]
        : shape === 'down'
          ? [[-a, 0, 0, 0, 0], [a, 0, 0, 1, 0], [a, sp, cp, 1, 1], [-a, sp, cp, 0, 1]]
          : shape === 'flat'
            ? [[-.5, -.5, 0, 0, 0], [.5, -.5, 0, 1, 0], [.5, .5, 0, 1, 1], [-.5, .5, 0, 0, 1]]
            : shape === 'face'
              ? [
                  [-a, -.5 * sp, -.5 * cp, 0, 1],
                  [a, -.5 * sp, -.5 * cp, 1, 1],
                  [a, .5 * sp, .5 * cp, 1, 0],
                  [-a, .5 * sp, .5 * cp, 0, 0]
                ]
              : shape === 'len'
                ? [[-b, -1, 0, 0, 0], [b, -1, 0, 0, 1], [b, 0, 0, 1, 1], [-b, 0, 0, 1, 0]]
                : [[-a, 0, 0, 0, v0], [a, 0, 0, 1, v0], [a, 1, 0, 1, v1], [-a, 1, 0, 0, v1]];

    for (const i of [0, 1, 2, 0, 2, 3]) v.push(...q[i], c[0], c[1], c[2], -2);
    m = soft(R.mesh([see ? { v, tex: P.tex, fade: lv / 16 } : { v, tex: P.tex, add: true }]));
    NPC.m.set(key, m);
    return m;
  };

  return {
    fly,
    boltOf,
    starOf,
    gemOf,
    bowOf,
    lumpOf,
    puff,
    jetFx,
    fx,
    KIT,
    get fxVer() {
      return fxVer;
    },
    set,
    mixc,
    scl,
    sheet,
    addMesh,
    toHex,
    glow,
    soft,
    rnd,
    piece,
    WK,
    W,
    FACE,
    softGlow,
    pop,
    npic,
    NP,
    WET,
    WATER,
    SMOKE,
    FLAME,
    ASH,
    DUST,
    DROP,
    get sparks() {
      return sparks;
    },
    set sparks(v) {
      sparks = v;
    },
    get puffs() {
      return puffs;
    },
    set puffs(v) {
      puffs = v;
    },
    FOAM,
    JET
  };
};
