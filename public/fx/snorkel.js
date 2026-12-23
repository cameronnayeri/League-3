'use strict';

/* Snorkel: her water jets, the net, the sniper shot, the whistle, splashes and wet feet.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).snorkel = env => {
  const {
    fly,
    jetFx,
    fx,
    KIT,
    R,
    set,
    hex,
    mixc,
    scl,
    sheet,
    PITCH,
    addMesh,
    toHex,
    glow,
    soft,
    starOf,
    Geo,
    TX,
    puff,
    rnd,
    faceOf,
    piece,
    RAD,
    WK,
    W,
    FACE,
    clamp,
    pen,
    WET,
    state,
    WATER
  } = env;

  const BLUE = { cCore: '#ffffff', cEdge: '#0080ff', cGlow: '#0080ff', cBulb: '#cae4ff', cBulbDeep: '#0055aa', cShine: '#ffffff', cWet: '#06122a', cWetShine: '#7fc8ff' };
  jetFx('q', 'Snorkel Q', {
    ...BLUE,
    wide: 6.5,
    core: .45,
    glowW: 2,
    glowS: .42,
    bright: 1,
    trail: 660,
    hold: .2,
    curve: 1.5,
    wob: .05,
    z: 100,
    fade: .16,
    bulb: 21.5,
    bLong: 2.6,
    bwob: .25,
    headLen: 800,
    headW: 34,
    headS: .85,
    flakes: 0,
    flakeSize: 1,
    flakeOut: 1,
    flakeLife: .3,
    drops: .59,
    dropSize: 1.5,
    dropFly: 1.65,
    mDrops: 32,
    mGlow: 67,
    hDrops: 41,
    hUp: .5,
    hGlow: 48,
    tight: .9,
    wet: 0,
    wetW: 22,
    wetDark: .45,
    wetShine: .4,
    wetRag: .4,
    puddle: 0,
    puddleLife: 2
  });
  jetFx('a', 'Snorkel basic attack', {
    ...BLUE,
    wide: 4,
    core: .45,
    glowW: 2,
    glowS: .4,
    bright: .9,
    trail: 200,
    hold: .1,
    curve: 1.6,
    wob: .05,
    z: 100,
    fade: .12,
    bulb: 12,
    bLong: 2.2,
    bwob: .2,
    headLen: 260,
    headW: 18,
    headS: .75,
    flakes: 0,
    flakeSize: 1,
    flakeOut: 1,
    flakeLife: .3,
    drops: .3,
    dropSize: 1.1,
    dropFly: 1.3,
    mDrops: 8,
    mGlow: 30,
    hDrops: 14,
    hUp: .5,
    hGlow: 30,
    tight: .9,
    wet: 0,
    wetW: 16,
    wetDark: .45,
    wetShine: .4,
    wetRag: .4,
    puddle: 0,
    puddleLife: 1.5
  });
  jetFx('e', 'Snorkel E', {
    ...BLUE,
    wide: 3,
    core: .4,
    glowW: 2.1,
    glowS: .45,
    bright: 1,
    trail: 300,
    hold: .15,
    curve: 1.5,
    wob: .05,
    z: 96,
    fade: .22,
    bulb: 10,
    bLong: 2,
    bwob: .2,
    headLen: 170,
    headW: 12,
    headS: .12,
    flakes: 1.2,
    flakeSize: .8,
    flakeOut: .8,
    flakeLife: .3,
    drops: .8,
    dropSize: 1.6,
    dropFly: 1.6,
    mDrops: 40,
    mGlow: 110,
    hDrops: 70,
    hUp: .9,
    hGlow: 120,
    tight: .85,
    wet: 0,
    wetW: 40,
    wetDark: .45,
    wetShine: .4,
    wetRag: .5,
    puddle: 75,
    puddleLife: 3
  });
  fx('Snorkel E: which net', [['e.look', '0 her first net, 1 rope net, 2 lane rope, 3 whirlpool, 4 breaking wave, 5 pool light', 2, 0, 5, 1, '']]);
  fx('Snorkel E: the net', [['e.heads', 'Streaks across the front', 6, 2, 12, 1, ''], ['e.netW', 'Net width to each side', 103, 0, 300, 1, ' units'], ['e.open', 'Fully open after', 391, 1, 750, 5, ' units'], ['e.rows', 'Rows of net', 2, 1, 6, 1, ''], ['e.depth', 'Gap between rows', 77, 5, 200, 1, ' units'],
  ['e.taper', 'Rows narrow toward the back', 0, 0, .5, .01, ' x'], ['e.strand', 'Strand thickness', 5, .5, 15, .1, ' units'], ['e.strandB', 'Strand brightness', .32, 0, 1, .01, ' x'], ['e.sway', 'Net sway', 1, 0, 1, .01, ' x']]);
  jetFx('rs', 'Snorkel R sprays', {
    ...BLUE,
    wide: 7,
    core: .4,
    glowW: 2.1,
    glowS: .45,
    bright: 1,
    trail: 340,
    hold: .15,
    curve: 1.5,
    wob: .05,
    z: 95,
    fade: .2,
    bulb: 11,
    bLong: 2,
    bwob: .2,
    headLen: 220,
    headW: 20,
    headS: .7,
    flakes: 1.5,
    flakeSize: .8,
    flakeOut: .8,
    flakeLife: .3,
    drops: .3,
    dropSize: 1.3,
    dropFly: 1.5,
    mDrops: 50,
    mGlow: 140,
    hDrops: 0,
    hUp: .6,
    hGlow: 0,
    tight: .9,
    wet: 0,
    wetW: 20,
    wetDark: .45,
    wetShine: .4,
    wetRag: .5,
    puddle: 0,
    puddleLife: 2
  });
  fx('Snorkel R sprays: the blast', [['rs.streaks', 'Streaks in the wide first shot', 16, 1, 60, 1, ''], ['rs.second', 'Streaks in the second shot, times the first', .6, .1, 2, .05, ' x'], ['rs.time', 'How long they fly', .26, .05, 1.5, .01, ' s'], ['rs.reach', 'Shortest reach, times the range', .5, 0, 1, .01, ' x'],
  ['rs.fan', 'Wet fan on the ground stays', 2.2, 0, 10, .1, ' s'], ['rs.fanDark', 'How dark the fan is', .3, 0, 1, .01, ' x'], ['rs.fanRag', 'Ragged fan edge', .5, 0, 1, .01, ' x']]);
  jetFx('r', 'Snorkel: R sniper shot, wake', {
    ...BLUE,
    puddle: 0,
    puddleLife: 2,
    wide: 5.5,
    core: .5,
    glowW: 2.3,
    glowS: .55,
    bright: 1.15,
    trail: 1100,
    hold: .3,
    curve: 1.2,
    wob: .14,
    z: 105,
    fade: .32,
    bulb: 0,
    bLong: 4.8,
    bwob: .31,
    headLen: 900,
    headW: 93,
    headS: .95,
    flakes: 7,
    flakeSize: .4,
    flakeOut: 1,
    flakeLife: 1.17,
    drops: 1,
    dropSize: 1.25,
    dropFly: 3.5,
    mDrops: 72,
    mGlow: 252,
    hDrops: 104,
    hUp: .15,
    hGlow: 161,
    tight: .58,
    wet: 2.6,
    wetW: 38,
    wetDark: .5,
    wetShine: .5,
    wetRag: .45
  });
  fx('Snorkel W: rings', [['w.rings', 'How many rings', 2, 1, 8, 1, ''], ['w.gap', 'Time between rings', .17, 0, .5, .01, ' s'], ['w.time', 'Time to reach the edge', .38, .05, 2, .01, ' s'], ['w.band', 'Ring thickness', .06, .02, .5, .01, ' x'], ['w.bright', 'Brightness', 1, 0, 2, .01, ' x'],
  ['w.gaps', 'Broken pieces in each ring', .35, 0, 1, .01, ' x'], ['w.spikes', 'Spikes on each ring', 4, 0, 16, 1, ''], ['w.spikeSize', 'Spike size', .45, 0, 3, .05, ' x'], ['w.cCore', 'Ring middle color', '#ffffff', 0, 0, 0, 'color'], ['w.cEdge', 'Ring edge color', '#ffe14d', 0, 0, 0, 'color']]);
  fx('Snorkel W: burst over her head', [['w.burst', 'Size', 62, 0, 200, 1, ' units'], ['w.high', 'Height', 295, 0, 500, 5, ' units'], ['w.stay', 'How long it stays', .55, .1, 3, .05, ' s'], ['w.pop', 'Pop', 1.8, 1, 2, .05, ' x'], ['w.spin', 'Wobble', .55, 0, 1, .01, ' x'],
  ['w.cStar', 'Burst color', '#ffeca8', 0, 0, 0, 'color'], ['w.cStarEdge', 'Burst edge color', '#ff9d9d', 0, 0, 0, 'color'], ['w.cMark', 'Exclamation color', '#fff3ce', 0, 0, 0, 'color'], ['w.cMarkEdge', 'Exclamation edge color', '#ff8080', 0, 0, 0, 'color'], ['w.cShine', 'Shine color', '#ffffff', 0, 0, 0, 'color']]);
  fx('Snorkel W: shards and lines', [['w.shards', 'Shards', 0, 0, 120, 1, ''], ['w.shardSize', 'Shard size', 1, 0, 4, .05, ' x'], ['w.shardFly', 'Shard speed', 1, 0, 4, .05, ' x'], ['w.shardLife', 'How long shards last', .55, .05, 2, .01, ' s'], ['w.lines', 'Lines out of her mouth', 9, 0, 40, 1, ''], ['w.lineLen', 'Line length', 1, 0, 4, .05, ' x'],
  ['w.sparks', 'Sweat drops on each slowed enemy', 5, 0, 12, 1, ''], ['w.sparkSize', 'Sweat drop size', 1.25, 0, 4, .05, ' x'], ['w.sweatUp', 'How high they pop', .25, 0, 3, .05, ' x'], ['w.sweatFall', 'How fast they slide down', 2.3, 0, 4, .05, ' x'], ['w.sweatSee', 'How solid they look', .76, .05, 1.5, .01, ' x'], ['w.sweatLife', 'How long they last', .5, .1, 3, .05, ' s'], ['w.cShardA', 'Shard color', '#ffe14d', 0, 0, 0, 'color'], ['w.cShardB', 'Second shard color', '#ff8a3a', 0, 0, 0, 'color'], ['w.cLine', 'Line color', '#fff3a6', 0, 0, 0, 'color'], ['w.cSweat', 'Sweat color', '#3d78d6', 0, 0, 0, 'color'], ['w.cSweatEdge', 'Sweat rim color', '#a8d4ff', 0, 0, 0, 'color'], ['w.cSweatShine', 'Sweat shine color', '#ffffff', 0, 0, 0, 'color']]);
  /* everything one jet is drawn with, made again when one of its settings changes */
  function fxBuild(p) {
    const K = KIT[p] || (KIT[p] = { v: -1, P: {} });
    if (K.v === env.fxVer) return K;
    K.v = env.fxVer;
    for (const m of [...Object.values(K.P), K.bulb, K.glow, K.comet, K.glint, K.flake, ...(K.beads || [])]) {
      if (m) R.drop(m);
    }
    K.P = {};

    const S = set(p);
    const core = hex(S.cCore);
    const edge = hex(S.cEdge);
    const gl = hex(S.cGlow);
    const br = S.bright;
    const cw = S.core;
    const gw = S.glowW;
    const gs = S.glowS;
    /* across the line: the middle color, the edge color at the edge, then the glow fading to nothing */
    const half = [
      [0, core],
      [cw, mixc(core, edge, .3)],
      [1, edge],
      [1 + (gw - 1) * .3, scl(gl, gs)],
      [Math.max(gw, 1.01), [0, 0, 0]]
    ].map(([x, c]) => [x, scl(c, br)]);
    K.acr = [
      ...half
        .slice(1)
        .reverse()
        .map(([x, c]) => [-x, c]),
      ...half
    ];
    /* the glow streaking back from the front: brightest right behind the bulb, thin and gone further back. Normalized:
       front at y = .05, back at y = -1 */
    K.comet = sheet(
      [[.05, .4, 0], [.02, .85, .85], [0, 1, 1], [-.2, .8, .8], [-.5, .5, .4], [-1, .2, 0]],
      [[-1, 0], [-.45, .45], [0, 1], [.45, .45], [1, 0]],
      scl(gl, S.headS * br)
    );
    /* a splash thrown off the side of the line: a soft sliver pointing back */
    K.flake = sheet(
      [[.5, 0, 0], [0, 1, 1], [-.5, .6, .55], [-1.5, 0, 0]],
      [[-1, 0], [0, 1], [1, 0]],
      scl(mixc(edge, core, .35), br)
    );
    /* a round flash that always faces the camera, for the gun and the splash. Tightness: how much of it is bright
       before it fades */
    {
      const v = [];
      const n = 14;
      const pt = PITCH;
      const t = S.tight;
      const c = scl(gl, br);
      const at = (r, a) => [Math.cos(a) * r, Math.sin(pt) * Math.sin(a) * r, Math.cos(pt) * Math.sin(a) * r];
      const put = (q, k) => v.push(q[0], q[1], q[2], 0, 0, c[0] * k, c[1] * k, c[2] * k, -2);

      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * 6.2832;
        const a1 = ((i + 1) / n) * 6.2832;
        put([0, 0, 0], 1);
        put(at(t * .9, a0), .55);
        put(at(t * .9, a1), .55);
        put(at(t * .9, a0), .55);
        put(at(1, a0), 0);
        put(at(1, a1), 0);
        put(at(t * .9, a0), .55);
        put(at(1, a1), 0);
        put(at(t * .9, a1), .55);
      }
      K.glow = addMesh(v);
    }
    /* the bulb, front at +y. A ring of 8 for each step of the profile [y, radius], flattened a little, with a shine egg
       poking out of its top */
    const bc = S.cBulb;
    const bd = S.cBulbDeep;
    const bm = toHex(mixc(hex(bc), hex(bd), .5));
    const sh = S.cShine;
    {
      const P = [];
      const Fc = [];
      const n = 8;
      const egg = (prof, k, oy, oz, col) => {
        const b = P.length;
        P.push([0, prof[0][0] * k + oy, oz]);
        for (const [y, r] of prof.slice(1)) {
          for (let j = 0; j < n; j++) {
            const a = ((j + .5) / n) * 6.2832;
            P.push([Math.cos(a) * r * k, y * k + oy, Math.sin(a) * r * k * .72 + oz]);
          }
        }

        const rings = prof.length - 1;
        const cc = j =>
          col || (Math.sin(((j + 1) / n) * 6.2832) > .35 ? bc : Math.sin(((j + 1) / n) * 6.2832) > -.35 ? bm : bd);
        for (let j = 0; j < n; j++) Fc.push([b, b + 1 + j, b + 1 + ((j + 1) % n), cc(j)]);
        for (let i = 0; i + 1 < rings; i++) {
          for (let j = 0; j < n; j++) {
            const a = b + 1 + i * n;
            const d = a + n;
            const j2 = (j + 1) % n;
            Fc.push([a + j, d + j, a + j2, cc(j)], [a + j2, d + j, d + j2, cc(j)]);
          }
        }
      };

      const prof = [[.62, 0], [.5, .55], [.3, .9], [.05, 1], [-.3, .86], [-.72, .56], [-1.15, .36]];
      egg(prof, 1, 0, 0);
      egg(prof.slice(0, 5), .56, .14, .36, sh);
      K.bulb = glow(P, Fc);
    }

    K.glint = soft(starOf(S.cCore, S.cEdge));
    K.beads = [[S.cCore, S.cEdge], [S.cShine, S.cCore], [S.cBulb, S.cBulbDeep]].map(([a, b]) => soft(cubeOf(a, b)));
    return K;
  }
  const cubeOf = (a, b) => {
    const g = Geo();
    const v = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]];
    const q = (i, j, k, l, c) => {
      g.tri(v[i], v[j], v[k], [0, 0], [0, 0], [0, 0], hex(c), -2);
      g.tri(v[i], v[k], v[l], [0, 0], [0, 0], [0, 0], hex(c), -2);
    };

    q(4, 5, 6, 7, a);
    q(0, 1, 5, 4, b);
    q(1, 2, 6, 5, b);
    q(2, 3, 7, 6, b);
    q(3, 0, 4, 7, b);
    q(0, 3, 2, 1, b);
    return R.mesh([{ v: g.v, tex: TX.white, glow: true }]);
  };

  const bead = (p, x, y, z, o) => {
    const K = fxBuild(p);
    const S = set(p);
    const k = S.dropSize;
    const f = S.dropFly;
    puff(K.beads[o.c ?? (Math.random() * 3) | 0], x, y, z, {
      g: 900,
      b: 2.5,
      life: .3,
      ...o,
      vx: (o.vx || 0) * f,
      vy: (o.vy || 0) * f,
      vz: (o.vz ?? 30) * f,
      a: (o.a || 4) * k,
      ...(o.b != null ? { b: o.b * k } : {})
    });
  };

  let glows = [];
  let flakes = [];
  let wets = [];
  let streaks = [];

  const tipOf = (u, key) => {
    const id = u && typeof u === 'object' ? u.id : u;
    const st = env.ST.get(id);
    return st && st.tips && st.tips[key];
  };

  const flare = (p, x, y, z, a, b, life) => {
    if (a > 0) glows.push({ p, x, y, z, a, b, life, t: 0 });
  };
  /* the burst at the nozzle: a tight cone of square drops and a quick flash */
  function muzzle(p, x, y, z, dx, dy) {
    const K = fxBuild(p);
    const S = set(p);
    puff(K.glint, x, y, z, { vz: 0, a: 1.5, b: .5, life: .08 });
    flare(p, x, y, z, S.mGlow, S.mGlow * .35, .14);
    for (let i = 0; i < S.mDrops; i++) {
      const a = Math.atan2(dy, dx) + (rnd(i, 31) - .5) * .7;
      const v = 240 + rnd(i, 32) * 380;
      bead(p, x, y, z, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 40 + rnd(i, 33) * 150,
        a: 3 + rnd(i, 34) * 3.5,
        b: 1,
        life: .16 + rnd(i, 35) * .12,
        c: i % 3
      });
    }
  }
  /* where it lands: a sharp crown of drops thrown up and back, and a flash */
  function squirtHit(x, y, dx = 0, dy = 0, p = 'q') {
    const K = fxBuild(p);
    const S = set(p);
    const z = S.z - 10;
    const n = S.hDrops;
    const up = S.hUp;
    const look = p === 'e' ? env.netLook(S.look) : 0;
    if (look > 0) {
      if (S.puddle > 0 && S.puddleLife > 0) wets.push({ k: 'puddle', x, y, r: S.puddle, t: 0, life: S.puddleLife, seed: Math.random() * 100, p });
      const her = [...env.UNITS.values()].find(u => u.key === 'snorkel');
      env.netLand({ kind: look, x, y, dx, dy, time: ((her && her.def && her.def.kit) || {}).eTime ?? 1 }); // as long as the slow
      return;
    }
    puff(K.glint, x, y, z, { vz: 0, a: 2.6, b: .6, life: .1 });
    flare(p, x, y, z, S.hGlow, S.hGlow * .35, .22);
    if (S.puddle > 0 && S.puddleLife > 0) {
      wets.push({ k: 'puddle', x, y, r: S.puddle, t: 0, life: S.puddleLife, seed: Math.random() * 100, p });
    }

    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + rnd(i, 41) * .4;
      const v = 90 + rnd(i, 42) * 220;
      bead(p, x, y, z, {
        vx: Math.cos(a) * v - dx * 140,
        vy: Math.sin(a) * v - dy * 140,
        vz: (200 + rnd(i, 43) * 300) * up,
        a: 3.5 + rnd(i, 44) * 4,
        b: 1.5,
        life: .32 + rnd(i, 45) * .18,
        g: 1300,
        c: i % 3
      });
    }
  }
  /* how bright the line is at a distance o behind the front, for a fade len long */
  const lineAt = (S, o, len) => {
    const t = o / Math.max(1, len);
    const h = S.hold;
    return t < h ? 1 : t >= 1 ? 0 : (1 - (t - h) / Math.max(.001, 1 - h)) ** S.curve;
  };
  /* one jet. Each shot keeps where it left the gun. end goes 0 to 1 after the shot is gone: the fade catches up with
     the front and swallows it */
  const JETS = new Map();
  let jetN = 0;
  let ghosts = [];
  function jetDraw(m, end, T, items) {
    const p = m.p;
    const K = fxBuild(p);
    const S = set(p);
    const hx = m.x;
    const hy = m.y;
    const hz = S.z;
    const lh = Math.hypot(hx - m.nx, hy - m.ny);
    const dz = m.nz - hz;
    const D = Math.hypot(lh, dz);
    const face = faceOf(m.dx, m.dy);
    const roll = Math.atan2(-dz, lh);
    const ux = D ? (hx - m.nx) / D : 0;
    const uy = D ? (hy - m.ny) / D : 0;
    const uz = D ? (hz - m.nz) / D : 0;
    const len = S.trail * (1 - end) ** 1.4;
    const k = 1 - end;
    const w = S.wide * (1 + S.wob * Math.sin(T * 53));
    const N = m.N || 12;
    const step = len / N;
    const q16 = v => Math.round(v * k * 16);
    /* pieces from the front back, each a fixed length. The last one is cut at the gun, never squeezed */
    if (len > 2) {
      for (let i = 0; i < N; i++) {
        const o0 = i * step;
        if (o0 >= D) break;
        const o1 = Math.min(D, o0 + step);
        const a = q16(lineAt(S, o0, len));
        const b = q16(lineAt(S, o1, len));
        if (!a && !b) break;
        items.push({
          model: piece(K, a, b),
          x: hx - ux * o0,
          y: hy - uy * o0,
          z: hz - uz * o0,
          face,
          roll,
          size: [w, o1 - o0, 1]
        });
      }
    }

    const bs = S.bulb * k ** .7;
    const bw = S.bwob;
    const gl = S.headLen * k;
    const gw = S.headW * k;
    if (gl > 1 && gw > 1) {
      items.push({
        model: K.comet,
        x: hx,
        y: hy,
        z: hz + 1,
        face,
        roll,
        size: [gw * (1 + bw * .6 * Math.sin(T * 37)), Math.min(gl, D + bs), 1]
      });
    }
    if (bs > 1) {
      items.push({
        x: hx,
        y: hy,
        z: hz,
        model: K.bulb,
        face,
        roll,
        size: [bs * (1 + bw * Math.sin(T * 31)), bs * S.bLong * (1 + bw * 1.3 * Math.sin(T * 23 + 1)), bs * .9]
      });
    }
  }
  /* p is q or r, tipKey the bone it leaves from */
  function jet(s, p, tipKey, dx, dy, items) {
    const T = env.NOW;
    const S = set(p);
    let m = JETS.get(s);
    if (!m) {
      const by = s.by && typeof s.by === 'object' ? s.by.id : s.by;
      const st = env.ST.get(by);
      const tip = st && st.tips && st.tips[tipKey];
      let nx = s.ox == null ? s.x - dx * 40 : s.ox + dx * 55;
      let ny = s.oy == null ? s.y - dy * 40 : s.oy + dy * 55;
      let nz = 96;
      if (tip && Math.hypot(tip[0] - nx, tip[1] - ny) < 200) [nx, ny, nz] = tip;
      m = { p, nx, ny, nz, lx: nx, ly: ny, homing: !!s.f };
      JETS.set(s, m);
      muzzle(p, nx, ny, nz, dx, dy);

      if (S.wet > 0) {
        m.wet = { k: 'line', x0: nx, y0: ny, x1: nx, y1: ny, t: 0, life: S.wet, seed: Math.random() * 100, p };
        wets.push(m.wet);
      }
    }

    Object.assign(m, { x: s.x, y: s.y, dx, dy, n: jetN });
    jetDraw(m, 0, T, items);
    if (m.wet) {
      m.wet.x1 = s.x;
      m.wet.y1 = s.y;
    }
    /* splashes thrown off the sides, for the stretch the front covered since the last picture */
    const run = Math.hypot(s.x - m.lx, s.y - m.ly);
    const many = (run / 100) * S.flakes;
    const count = Math.floor(many) + (Math.random() < many % 1 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const f = Math.random();
      const side = Math.random() < .5 ? -1 : 1;
      const off = S.wide * (.6 + Math.random() * 1.1);
      const out = (60 + Math.random() * 140) * S.flakeOut;
      flakes.push({
        p,
        x: m.lx + (s.x - m.lx) * f - dy * off * side,
        y: m.ly + (s.y - m.ly) * f + dx * off * side,
        z: S.z + (Math.random() - .5) * S.wide,
        vx: -dy * out * side - dx * 60,
        vy: dx * out * side - dy * 60,
        face: faceOf(dx - dy * side * .35, dy + dx * side * .35),
        s: (.7 + Math.random() * .7) * S.flakeSize,
        t: 0,
        life: S.flakeLife * (.7 + Math.random() * .6)
      });
    }

    m.lx = s.x;
    m.ly = s.y;
    if (Math.random() < S.drops) {
      const b = S.bulb;
      const sd = (Math.random() - .5) * b;
      bead(p, s.x - dx * b * .7 - dy * sd, s.y - dy * b * .7 + dx * sd, S.z, {
        vx: -dx * 160 - dy * sd * 6,
        vy: -dy * 160 + dx * sd * 6,
        vz: 60 + Math.random() * 90,
        a: 2.5 + Math.random() * 2.5,
        b: .8,
        life: .22
      });
    }
  }
  /* her E: a fan of streaks with a net of water strung between them, opening as it flies. Each strand is one piece of
     the line, stretched from one knot to the next */
  const NETS = new Map();
  let netGhosts = [];

  const strand = (K, A, B, w, a, items) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 2 || a <= 0) return;
    items.push({
      model: piece(K, a, a),
      x: B[0],
      y: B[1],
      z: B[2],
      face: faceOf((B[0] - A[0]) / L, (B[1] - A[1]) / L),
      size: [w, L, 1]
    });
  };

  function netDraw(m, end, T, items) {
    const p = m.p;
    const K = fxBuild(p);
    const S = set(p);
    const dx = m.dx;
    const dy = m.dy;
    const px = -dy;
    const py = dx;
    const open = Math.min(1, Math.hypot(m.x - m.nx, m.y - m.ny) / S.open);
    const n = Math.max(2, Math.round(S.heads));
    const rows = Math.max(1, Math.round(S.rows));
    const k = 1 - end;

    const knot = (r, i) => {
      const back = r * S.depth;
      const hw = S.netW * open * (1 - r * S.taper);
      const u = (i / (n - 1)) * 2 - 1;
      const sway = Math.sin(T * 9 + r * 1.3 + i * .9) * S.sway * S.depth * .5;
      return [
        m.x - dx * (back + sway * Math.abs(u)) + px * hw * u,
        m.y - dy * (back + sway * Math.abs(u)) + py * hw * u,
        S.z
      ];
    };

    const P = [];
    for (let r = 0; r < rows; r++) {
      P.push([]);
      for (let i = 0; i < n; i++) P[r].push(knot(r, i));
    }
    /* a streak from the gun to every knot in front, like her R sprays */
    m.heads = m.heads || [];
    for (let i = 0; i < n; i++) {
      const q = P[0][i];
      const L = Math.hypot(q[0] - m.nx, q[1] - m.ny) || 1;
      const h = m.heads[i] || (m.heads[i] = { p, nx: m.nx, ny: m.ny, nz: m.nz, N: 6 });
      Object.assign(h, { x: q[0], y: q[1], dx: (q[0] - m.nx) / L, dy: (q[1] - m.ny) / L });
      jetDraw(h, end, T, items);
    }

    const a = Math.round(16 * S.strandB * k);
    const w = S.strand * (1 - end * .5);

    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < n; i++) {
        if (i + 1 < n) strand(K, P[r][i], P[r][i + 1], w, a, items);
        if (r + 1 < rows) {
          if (i + 1 < n) strand(K, P[r][i], P[r + 1][i + 1], w, a, items);
          if (i > 0) strand(K, P[r][i], P[r + 1][i - 1], w, a, items);
        }
      }
    }
  }
  function net(s, dx, dy, items) {
    const T = env.NOW;
    const S = set('e');
    let m = NETS.get(s);

    if (!m) {
      const by = s.by && typeof s.by === 'object' ? s.by.id : s.by;
      const tip = tipOf(by, 'pistol');
      let nx = s.ox == null ? s.x - dx * 40 : s.ox + dx * 55;
      let ny = s.oy == null ? s.y - dy * 40 : s.oy + dy * 55;
      let nz = 96;
      if (tip && Math.hypot(tip[0] - nx, tip[1] - ny) < 200) [nx, ny, nz] = tip;
      m = { p: 'e', nx, ny, nz };
      NETS.set(s, m);
      muzzle('e', nx, ny, nz, dx, dy);
    }

    Object.assign(m, { x: s.x, y: s.y, dx, dy, n: jetN });
    /* one of the looks in nets.js, the lane rope unless the setting says another */
    const look = env.netLook(S.look);
    if (look > 0) {
      m.look = look;
      const her = env.UNITS && env.UNITS.get(s.by && typeof s.by === 'object' ? s.by.id : s.by);
      const kit = (her && her.def && her.def.kit) || {};
      /* how far it still goes. Somebody else's shot does not say, so it is counted from where it started, 40 in front of her */
      const own = s.len != null;
      const left = own ? s.len : kit.eLen > 0 && s.ox != null ? kit.eLen + 40 - Math.hypot(s.x - s.ox, s.y - s.oy) : Infinity;
      env.netFly({ id: s, kind: look, x: s.x, y: s.y, dx, dy, from: [m.nx, m.ny, m.nz], left, v: kit.eFast, own });
      return;
    }
    netDraw(m, 0, T, items);
    if (Math.random() < S.drops) {
      const sd = (Math.random() - .5) * 2 * S.netW;
      bead('e', s.x - dy * sd, s.y + dx * sd, S.z, {
        vx: -dx * 140,
        vy: -dy * 140,
        vz: 60 + Math.random() * 90,
        a: 2.5 + Math.random() * 2.5,
        b: .8,
        life: .25
      });
    }
  }
  /* shots gone since the last picture become ghosts that fade. One that ran out of range spills a few drops */
  function jetsEnd(dt, items) {
    const T = env.NOW;
    for (const [s, m] of JETS) {
      if (m.n !== jetN) {
        JETS.delete(s);
        ghosts.push({ ...m, e: 0 });
        if (m.homing) squirtHit(m.x, m.y, m.dx, m.dy, m.p);
        if (!m.homing && Math.hypot(m.x - m.nx, m.y - m.ny) > 820) {
          for (let i = 0; i < 6; i++) {
            bead(m.p, m.x, m.y, set(m.p).z, {
              vx: m.dx * 120 + (Math.random() - .5) * 160,
              vy: m.dy * 120 + (Math.random() - .5) * 160,
              vz: 40,
              a: 3,
              b: 1,
              life: .35
            });
          }
        }
      }
    }

    for (const q of streaks) {
      q.t += dt;
      const k = Math.min(1, q.t / q.life);
      const e = 1 - (1 - k) ** 2.2;
      q.x = q.nx + q.dx * q.dist * e;
      q.y = q.ny + q.dy * q.dist * e;
      q.n = jetN;
      jetDraw(q, 0, T, items);
      if (k >= 1) ghosts.push({ ...q, e: 0 });
    }
    streaks = streaks.filter(q => q.t < q.life);

    for (const [s, m] of NETS)
      if (m.n !== jetN) {
        NETS.delete(s);
        if (!m.look) netGhosts.push({ ...m, e: 0 });
      }
    for (const g of netGhosts) {
      g.e += dt / set(g.p).fade;
      if (g.e < 1) netDraw(g, g.e, T, items);
    }
    netGhosts = netGhosts.filter(g => g.e < 1);

    for (const g of ghosts) {
      g.e += dt / set(g.p).fade;
      if (g.e < 1) jetDraw(g, g.e, T, items);
    }
    ghosts = ghosts.filter(g => g.e < 1);
    jetN++;

    for (const g of glows) {
      g.t += dt;
      const k = g.t / g.life;
      if (k < 1) {
        items.push({ model: fxBuild(g.p).glow, x: g.x, y: g.y, z: g.z, scale: g.a + (g.b - g.a) * k });
      }
    }
    glows = glows.filter(g => g.t < g.life);

    for (const f of fly(flakes, dt, { drag: 6 })) {
      const k = f.t / f.life;
      {
        const sz = f.s * Math.min(1, k * 6) * (1 - k);
        items.push({
          model: f.m || fxBuild(f.p).flake,
          x: f.x,
          y: f.y,
          z: f.z,
          face: f.face,
          size: [(f.wide || 9) * sz, (f.long || 26) * sz * (1 + k), 1]
        });
      }
    }
    flakes = flakes.filter(f => f.t < f.life);
    if (flakes.length > 300) flakes.splice(0, flakes.length - 300);
  }
  /* her R sprays: a fan of short streaks of water from the sniper, a flash and drops at the gun, and a wet fan on the
     street. e is the event: x, y, dx, dy, r (range), deg (to each side), n (which shot) */
  function blast(e) {
    const p = 'rs';
    const S = set(p);
    const dx = e.dx;
    const dy = e.dy;
    const tip = tipOf(e.u, 'sniper');
    let nx = e.x + dx * 70;
    let ny = e.y + dy * 70;
    let nz = 100;
    if (tip && Math.hypot(tip[0] - nx, tip[1] - ny) < 200) [nx, ny, nz] = tip;

    muzzle(p, nx, ny, nz, dx, dy);
    const a0 = Math.atan2(dy, dx);
    const h = e.deg * RAD;
    const n = Math.max(1, Math.round(S.streaks * (e.n === 1 ? 1 : S.second)));

    for (let i = 0; i < n; i++) {
      const a = a0 + (((i + .5) / n) * 2 - 1) * h * .95 + ((Math.random() - .5) * h) / n;
      const d = e.r * (S.reach + (1 - S.reach) * Math.random());
      streaks.push({
        p,
        nx,
        ny,
        nz,
        x: nx,
        y: ny,
        lx: nx,
        ly: ny,
        dx: Math.cos(a),
        dy: Math.sin(a),
        dist: d,
        t: 0,
        life: S.time * (.8 + Math.random() * .4),
        N: 6
      });
    }

    if (S.fan > 0) {
      wets.push({ k: 'fan', x: e.x, y: e.y, a0, h, r: e.r, t: 0, life: S.fan, seed: Math.random() * 100, p });
    }
  }
  function wBuild() {
    if (WK.v === env.fxVer) return WK;
    WK.v = env.fxVer;
    for (const m of [...(WK.rings || []), ...(WK.sweat || []), WK.burst, WK.shardA, WK.shardB, WK.line]) {
      if (m) R.drop(m);
    }

    const core = hex(W.cCore);
    const edge = hex(W.cEdge);
    const br = W.bright;
    /* three rings with ragged edges, broken in places and with spikes, radius 1 */
    WK.rings = [0, 1, 2].map(seed => {
      const v = [];
      const n = 72;
      const bw = W.band;
      const put = (x, y, c, k) => v.push(x, y, 0, 0, 0, c[0] * k * br, c[1] * k * br, c[2] * k * br, -2);
      const r0 = rnd(seed, 61) * 6.28;

      const lit = i => {
        const a = (i / n) * 6.2832 + r0;
        let k = .75 + .25 * Math.sin(a * 3 + seed);
        for (let g = 0; g < 3; g++) {
          const at = rnd(seed * 7 + g, 62) * 6.2832;
          const d = Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at)));
          if (d < W.gaps * .9) k *= Math.min(1, d / (W.gaps * .9)) ** 2;
        }
        return k;
      };

      const ring = [
        [1 - bw, edge, 0],
        [1 - bw * .7, edge, .7],
        [1 - bw * .45, core, 1],
        [1 - bw * .2, edge, .85],
        [1, edge, 0]
      ];
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * 6.2832;
        const a1 = ((i + 1) / n) * 6.2832;
        const j0 = 1 + (rnd(seed * 97 + i, 63) - .5) * bw * .35;
        const j1 = 1 + (rnd(seed * 97 + ((i + 1) % n), 63) - .5) * bw * .35;
        const k0 = lit(i);
        const k1 = lit(i + 1);
        for (let b = 0; b + 1 < ring.length; b++) {
          const [ra, ca, ka] = ring[b];
          const [rb, cb, kb] = ring[b + 1];
          const A = (r, a, j) => [Math.cos(a) * r * j, Math.sin(a) * r * j];
          const p1 = A(ra, a0, j0);
          const p2 = A(rb, a0, j0);
          const p3 = A(rb, a1, j1);
          const p4 = A(ra, a1, j1);

          put(...p1, ca, ka * k0);
          put(...p2, cb, kb * k0);
          put(...p3, cb, kb * k1);
          put(...p1, ca, ka * k0);
          put(...p3, cb, kb * k1);
          put(...p4, ca, ka * k1);
        }
      }
      for (let i = 0; i < W.spikes; i++) {
        const a = ((i + rnd(seed * 13 + i, 64) * .7) / Math.max(1, W.spikes)) * 6.2832;
        const L = bw * (1.5 + rnd(i, 65) * 1.5) * W.spikeSize;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const tx = -sn;
        const ty = c;
        const b0 = [c * (1 - bw * .5) - tx * bw * .5, sn * (1 - bw * .5) - ty * bw * .5];
        const b1 = [c * (1 - bw * .5) + tx * bw * .5, sn * (1 - bw * .5) + ty * bw * .5];
        const tip = [c * (1 + L * .7) + tx * L, sn * (1 + L * .7) + ty * L];

        put(...b0, core, 1);
        put(...b1, edge, .8);
        put(...tip, edge, 0);
      }
      return addMesh(v);
    });
    /* the burst over her head: a spiky star and an exclamation mark, on a card that faces the camera */
    {
      const P = [];
      const Fc = [];
      const fan = (pts, col, d) => {
        const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]);
        const b = P.length;
        P.push(FACE(c[0], c[1], d));
        for (const p of pts) P.push(FACE(p[0], p[1], d));
        for (let i = 0; i < pts.length; i++) Fc.push([b, b + 1 + i, b + 1 + ((i + 1) % pts.length), col]);
      };

      const star = (k, d, col) => {
        const pts = [];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * 6.2832;
          const r = (i % 2 ? .5 + rnd(i, 66) * .12 : .85 + rnd(i, 67) * .35) * k;
          pts.push([Math.cos(a) * r, Math.sin(a) * r * .9]);
        }
        fan(pts, col, d);
      };

      star(1.08, 0, W.cStarEdge);
      star(.92, 1, W.cStar);
      fan([[-.22, 1.12], [.24, 1.12], [.11, -.2], [-.09, -.2]], W.cMarkEdge, 2);
      fan([[-.16, 1.04], [.18, 1.04], [.07, -.12], [-.06, -.12]], W.cMark, 3);
      fan([[-.06, .96], [.02, .96], [.0, .2], [-.04, .2]], W.cShine, 4);

      const dot = (r, col, d, ox = 0, oy = 0) => {
        const pts = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.2832;
          pts.push([ox + Math.cos(a) * r, -.5 + oy + Math.sin(a) * r]);
        }
        fan(pts, col, d);
      };
      dot(.17, W.cMarkEdge, 2);
      dot(.12, W.cMark, 3);
      dot(.045, W.cShine, 4, -.03, .03);

      WK.burst = glow(
        P.map(p => p.map(v => v * 1)),
        Fc
      );
    }

    /* a shard: a thin flat pyramid */ const shard = (a, b) =>
      glow(
        [[0, 1, 0], [-.45, -.6, 0], [.45, -.6, 0], [0, -.3, .25]],
        [[0, 1, 2, a], [0, 1, 3, b], [0, 3, 2, a], [1, 2, 3, b]]
      );
    WK.shardA = shard(W.cShardA, W.cShardB);
    WK.shardB = shard(W.cShardB, W.cShardA);
    /* an anime sweat drop: a see-through teardrop on a card facing the camera, lit by adding light: a faint middle, a
       brighter rim and a shine. Two, tilted each way */
    WK.sweat = [-1, 1].map(side => {
      const v = [];
      const t = side * .4;
      const k0 = W.sweatSee;
      const body = hex(W.cSweat);
      const rim = hex(W.cSweatEdge);
      const shine = hex(W.cSweatShine);
      const rot = ([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];

      const put = (q, c, k) => {
        const r = rot(q);
        const f = FACE(r[0], r[1], q[2] || 0);
        v.push(f[0], f[1], f[2], 0, 0, c[0] * k, c[1] * k, c[2] * k, -2);
      };

      const outline = [[0, 1.05]];
      for (let i = 0; i <= 12; i++) {
        const a = (.18 + (i / 12) * .64) * 6.2832 + Math.PI / 2 - .3;
        outline.push([Math.cos(a) * .58, -.35 + Math.sin(a) * .58]);
      }

      const inner = outline.map(([x, y]) => [x * .72, -.3 + (y + .3) * .72]);
      const c0 = [0, -.3];

      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length;
        put(c0, body, k0 * .35);
        put(inner[i], body, k0 * .5);
        put(inner[j], body, k0 * .5);
        put(inner[i], body, k0 * .5);
        put(outline[i], rim, k0);
        put(outline[j], rim, k0);
        put(inner[i], body, k0 * .5);
        put(outline[j], rim, k0);
        put(inner[j], body, k0 * .5);
      }

      const sc = [-.2, -.12, 1];
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * 6.2832;
        const a1 = ((i + 1) / 6) * 6.2832;
        put(sc, shine, k0 * 1.4);
        put([sc[0] + Math.cos(a0) * .09, sc[1] + Math.sin(a0) * .19, 1], shine, 0);
        put([sc[0] + Math.cos(a1) * .09, sc[1] + Math.sin(a1) * .19, 1], shine, 0);
      }

      return addMesh(v);
    });
    WK.line = sheet([[.5, 0, 0], [0, 1, 1], [-1.5, .4, .6], [-3, 0, 0]], [[-1, 0], [0, 1], [1, 0]], hex(W.cLine));
    return WK;
  }
  const TOOTS = new Map();
  let shards = [];
  let sweats = [];

  const ownerAt = z => {
    const id = z.own && z.own.id != null ? z.own.id : z.own;
    const st = env.ST.get(id);
    return st && st.x != null ? [st.x, st.y] : [z.x, z.y];
  };
  /* a whistle the first time it is seen: sets everything off. Its own clock, so the look does not depend on how long
     the zone lasts */
  function whistle(z) {
    if (TOOTS.has(z)) return;
    const K = wBuild();
    const [x, y] = ownerAt(z);
    const q = { z, x, y, r: z.r, t: 0, seed: Math.random() * 10 };
    TOOTS.set(z, q);

    for (let i = 0; i < W.shards; i++) {
      const a = rnd(i, 71) * 6.2832 + q.seed;
      const v = (300 + rnd(i, 72) * 600) * W.shardFly;
      shards.push({
        m: i % 3 ? K.shardA : K.shardB,
        x,
        y,
        z: 60 + rnd(i, 73) * 120,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 80 + rnd(i, 74) * 200,
        face: a,
        roll: rnd(i, 75) * 6,
        spin: (rnd(i, 76) - .5) * 30,
        s: (6 + rnd(i, 77) * 10) * W.shardSize,
        t: 0,
        life: W.shardLife * (.7 + rnd(i, 78) * .6)
      });
    }

    for (let i = 0; i < W.lines; i++) {
      const a = ((i + rnd(i, 79) * .6) / Math.max(1, W.lines)) * 6.2832 + q.seed;
      flakes.push({
        m: K.line,
        x: x + Math.cos(a) * 30,
        y: y + Math.sin(a) * 30,
        z: 120 + rnd(i, 80) * 40,
        vx: Math.cos(a) * 700,
        vy: Math.sin(a) * 700,
        face: faceOf(Math.cos(a), Math.sin(a)),
        s: W.lineLen,
        t: 0,
        life: .22,
        wide: 6,
        long: 30
      });
    }
  }
  /* someone the whistle slows: a burst of sparks around them */
  function tooted(x, y) {
    const K = wBuild();
    const n = Math.round(W.sparks);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const sd = side * (16 + Math.random() * 20);
      sweats.push({
        m: K.sweat[side > 0 ? 1 : 0],
        x: x + sd,
        y: y + (Math.random() - .5) * 20,
        z: 150 + Math.random() * 35,
        vx: side * (8 + Math.random() * 18),
        vy: 0,
        vz: (40 + Math.random() * 60) * W.sweatUp - 60 * W.sweatFall,
        g: 260 * W.sweatFall,
        s: (11 + Math.random() * 5) * W.sparkSize,
        t: -i * .07,
        life: W.sweatLife * (.8 + Math.random() * .4)
      });
    }
  }

  function whistles(dt, items) {
    const K = wBuild();
    const T = env.NOW;
    for (const [z, q] of TOOTS) {
      q.t += dt;
      const n = Math.max(1, Math.round(W.rings));
      const total = W.time + W.gap * (n - 1);
      const [ox, oy] = ownerAt(z);
      for (let i = 0; i < n; i++) {
        const k = (q.t - i * W.gap) / W.time;
        if (k <= 0 || k >= 1) continue;
        const r = q.r * (1 - (1 - k) ** 2.4);
        const fade = Math.min(1, (1 - k) * 3);
        if (fade < .06) continue;
        items.push({
          model: K.rings[(i + Math.floor(q.seed * 3)) % 3],
          x: q.x,
          y: q.y,
          z: 6 + i,
          face: q.seed * 2 + i * 1.9,
          scale: r,
          size: [1, 1, 1]
        });

        if (fade < 1) items[items.length - 1].scale = r * (1 + (1 - fade) * .04);
      }
      const st = W.stay;
      const b = q.t / st;
      if (b < 1) {
        const pop =
          b < .12
            ? (b / .12) * W.pop
            : b < .25
              ? W.pop + ((1 - W.pop) * (b - .12)) / .13
              : b > .82
                ? 1 - (b - .82) / .18
                : 1;
        items.push({
          model: K.burst,
          x: ox,
          y: oy,
          z: W.high,
          face: Math.sin(T * 14) * W.spin * (1 - b),
          scale: Math.max(.01, W.burst * pop)
        });
      }
      if (q.t > Math.max(total, st) + .1) TOOTS.delete(z);
    }

    for (const f of fly(shards, dt, { g: 900, drag: 2.5, floor: 4 })) {
      f.roll += f.spin * dt;
      const k = f.t / f.life;
      items.push({
        model: f.m,
        x: f.x,
        y: f.y,
        z: f.z,
        face: f.face,
        roll: f.roll,
        scale: f.s * Math.min(1, (1 - k) * 4)
      });
    }

    shards = shards.filter(f => f.t < f.life);
    if (shards.length > 300) shards.splice(0, shards.length - 300);
    for (const d of fly(sweats, dt, { floor: 10 })) {
      const k = d.t / d.life;
      items.push({
        model: d.m,
        x: d.x,
        y: d.y,
        z: d.z,
        scale:
          d.s *
            (k < .12 ? (k / .12) * 1.25 : k < .22 ? 1.25 - (k - .12) * 2.5 : k > .75 ? 1 - (k - .75) / .25 : 1) +
          .01
      });
    }
    sweats = sweats.filter(d => d.t < d.life);
    if (sweats.length > 60) sweats.splice(0, sweats.length - 60);
  }
  /* the wet line a shot leaves on the street: ragged, darker, with a shine down the middle, drying from the edges */
  function wetLines(dt) {
    for (const q of wets) {
      const S = set(q.p);
      const life = q.life;
      q.t += dt;
      const k = q.t / life;
      const a = clamp((1 - k) * 2.5, 0, 1);
      if (a <= 0) continue;
      const wob = (i, f = 1) => Math.sin(q.seed + i * 1.7 * f) * .5 + Math.sin(q.seed * 2 + i * .63 * f) * .5;

      if (q.k === 'puddle') {
        const r = q.r * (1 - .35 * k) * Math.min(1, q.t * 8);
        const pts = [];
        for (let i = 0; i <= 18; i++) {
          const an = (i / 18) * 6.2832;
          pts.push([
            q.x + Math.cos(an) * r * (1 + S.wetRag * .35 * wob(i % 18)),
            q.y + Math.sin(an) * r * (1 + S.wetRag * .35 * wob(i % 18))
          ]);
        }
        pen.alpha = a;
        pen.poly([[q.x, q.y], ...pts]);
        pen.fill(S.cWet, S.wetDark);
        if (S.wetShine > 0) {
          pen.circ(q.x - r * .2, q.y + r * .15, r * .35, 12);
          pen.fill(S.cWetShine, S.wetShine * .35);
        }
        continue;
      }

      if (q.k === 'fan') {
        const rr = q.r * Math.min(1, q.t / Math.max(.01, S.time));
        const m = 22;
        pen.alpha = a;
        for (let i = 0; i < m; i++) {
          const an0 = q.a0 - q.h + (2 * q.h * i) / m;
          const an1 = q.a0 - q.h + (2 * q.h * (i + 1)) / m;
          const r0 = rr * (1 - S.fanRag * .3 * (wob(i, 2) * .5 + .5));
          const r1 = rr * (1 - S.fanRag * .3 * (wob(i + 1, 2) * .5 + .5));
          const in0 = 60;
          pen.poly([
            [q.x + Math.cos(an0) * in0, q.y + Math.sin(an0) * in0],
            [q.x + Math.cos(an0) * r0, q.y + Math.sin(an0) * r0],
            [q.x + Math.cos(an1) * r1, q.y + Math.sin(an1) * r1],
            [q.x + Math.cos(an1) * in0, q.y + Math.sin(an1) * in0]
          ]);
          pen.fill(S.cWet, S.fanDark * (1 - .4 * k));
        }
        continue;
      }
      const L = Math.hypot(q.x1 - q.x0, q.y1 - q.y0);
      if (L < 10 || a <= 0) continue;

      const ux = (q.x1 - q.x0) / L;
      const uy = (q.y1 - q.y0) / L;
      const n = Math.max(2, Math.ceil(L / 34));
      const W = S.wetW * (1 - .45 * k);
      const rag = S.wetRag;
      const edge = (i, sd) => {
        const t = i / n;
        const h = Math.sin(q.seed + i * 1.7) * .5 + Math.sin(q.seed * 2 + i * .63) * .5;
        const ends = Math.min(1, t * 6, (1 - t) * 10 + .15);
        return W * ends * (1 + rag * h * .6) * .5 * sd;
      };

      const pt = (i, o) => {
        const t = i / n;
        return [q.x0 + ux * L * t - uy * o, q.y0 + uy * L * t + ux * o];
      };

      pen.alpha = a;
      for (let i = 0; i < n; i++) {
        pen.poly([pt(i, edge(i, 1)), pt(i + 1, edge(i + 1, 1)), pt(i + 1, edge(i + 1, -1)), pt(i, edge(i, -1))]);
        pen.fill(S.cWet, S.wetDark);
      }

      if (S.wetShine > 0) {
        pen.alpha = a * clamp((1 - k) * 1.6, 0, 1);
        for (let i = 0; i < n; i++) {
          pen.poly([
            pt(i, edge(i, .22)),
            pt(i + 1, edge(i + 1, .22)),
            pt(i + 1, edge(i + 1, -.08)),
            pt(i, edge(i, -.08))
          ]);
          pen.fill(S.cWetShine, S.wetShine * .7);
        }
      }
    }

    pen.alpha = 1;
    wets = wets.filter(q => q.t < q.life);
    if (wets.length > 30) wets.shift();
  }

  function splash(x, y, n = 10, z = 80) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + Math.random();
      const v = 60 + Math.random() * 150 + n * 3;
      puff(WET[i % 3 ? 0 : 1], x, y, z, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 120 + Math.random() * 190,
        g: 900,
        a: .5 + Math.random() * .7,
        b: .25,
        life: .42 + Math.random() * .2
      });
    }
  }
  /* a burst in a wedge, deg to each side. The drops are fast and slow, so it fills up evenly */
  function spray(x, y, dx, dy, r, deg, n = 34, out = 40) {
    const a0 = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const a = a0 + (((i * .618 + .1) % 1) * 2 - 1) * deg * RAD * .94;
      const life = .24 + rnd(i, 21) * .2;
      const v = (r * (.2 + .76 * Math.sqrt((i + .5) / n))) / life;
      puff(WET[i % 4 ? 0 : 1], x + dx * out, y + dy * out, 78 + out * .25, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vz: 60 + rnd(i, 23) * 190,
        g: 760,
        a: .8,
        b: 1.5 + rnd(i, 24) * 1.3,
        life
      });
    }
  }
  /* wherever somebody wet walks: prints on the street and drops off the body */
  let prints = [];
  env.wipe.push(() => {
    glows = [];
    flakes = [];
    wets = [];
    streaks = [];
    ghosts = [];
    netGhosts = [];
    shards = [];
    sweats = [];
  });

  function drip(u, x, y, dt, z) {
    const s = state(u);
    if ((s.dripT = (s.dripT || 0) - dt) <= 0) {
      s.dripT = .12;
      const a = Math.random() * 6.283;
      puff(
        WATER,
        x + Math.cos(a) * 26,
        y + Math.sin(a) * 26,
        z + 60 + Math.random() * 70,
        { vz: -20, g: 500, a: .42, b: .3, life: .42 }
      );
    }
    const q = s.print;
    if (!q || Math.hypot(q.x - x, q.y - y) > 58) {
      s.foot = -(s.foot || 1);
      s.print = { x, y };
      prints.push({ x: x - u.fy * 16 * s.foot, y: y + u.fx * 16 * s.foot, t: 0 });
      if (prints.length > 120) prints.shift();
    }
  }

  function wetFeet(dt) {
    env.scarring(dt);
    wetLines(dt);
    for (const q of prints) {
      q.t += dt;
      pen.alpha = clamp(1 - q.t / 1.8, 0, 1) * .8;
      pen.circ(q.x, q.y, 14, 10);
      pen.fill('#7accf4');
    }
    pen.alpha = 1;
    prints = prints.filter(q => q.t < 1.8);
  }

  return {
    get flakes() {
      return flakes;
    },
    get shards() {
      return shards;
    },
    whistle,
    get prints() {
      return prints;
    },
    set prints(v) {
      prints = v;
    },
    drip,
    jet,
    net,
    fxBuild,
    jetsEnd,
    whistles,
    splash,
    spray,
    squirtHit,
    blast,
    tooted,
    wetFeet
  };
};
