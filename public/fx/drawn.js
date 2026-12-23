'use strict';
/* Effects that are drawn one drawing at a time, 25 a second: the first tests after the study of December 23, on the style test page (/?effects=styles, style 1), and the dust of Clobber's and Ike's dashes in style 2.
   Nothing in here slides, turns, scales or fades. Every drawing is worked out by itself by the files in people/Cameron/drawn, and bake.js there puts them on sheets. This file only shows the right one at the right time.
     drawn({ name, big, x, y, z, dx, dy, stand })   once. x, y, z: the middle of the drawing. stand: it stands on the street, so its foot is there
     drawnSoon(name)  loads it ahead. quick: 1 in drawn() leaves an effect out rather than play it late
     drawnStep(dt, items)                           world.js, once a picture. Costs nothing while nothing plays, and a sheet is only loaded when it is needed */
(window.Effects ||= {}).drawn = env => {
  const { R, paints: P, light } = env, THREE = R.three, FPS = 25, MANY = 16 /* of one drawing at the same time */, LOADER = new THREE.TextureLoader(), at = window.at || String, sets = new Map(); let plays = [];
  const card = (src, glow) => { const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(18 * MANY), 3), uv = new THREE.BufferAttribute(new Float32Array(12 * MANY), 2); pos.usage = uv.usage = THREE.DynamicDrawUsage; geo.setAttribute('position', pos); geo.setAttribute('uv', uv);
    const tex = LOADER.load(at(src)); tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.generateMipmaps = !glow; tex.minFilter = glow ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    const mat = new THREE.ShaderMaterial({ name: 'Drawn effects', uniforms: { uT: { value: tex }, uK: { value: glow ? .75 : 1 } }, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: glow ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D uT; uniform float uK; varying vec2 vU; void main() { vec4 c = texture2D(uT, vU); if (c.a < 0.004) discard; gl_FragColor = c * uK; }' });
    return { geo, pos, uv, tex, model: R.single(geo, mat, glow ? 7.2 : 7.3, 0) }; };
  const setOf = key => { let s = sets.get(key); if (!s && window.DRAWN[key]) { const e = window.DRAWN[key]; s = { ...e, body: card(`assets/fx/drawn-${key}.png`), halo: e.glow ? card(`assets/fx/drawn-${key}-glow.png`, true) : null, ready: false }; sets.set(key, s); Promise.all([s.body, s.halo].filter(Boolean).map(c => R.ask(c.model))).then(() => { s.ready = true; }); } return s; };
  /* n: its place among all that play from the same sheet, so they are one drawing for the graphics card */
  const lay = (c, q, d, n, [cols, rows, x0, x1, y0, y1], more) => { const m = q.flip, b = P.STAND /* what would be under the street comes toward the camera, or a cast down the screen is cut off */, i = d % cols, j = Math.floor(d / cols), e = more ? 0 : .5 / 4096; x0 -= more; x1 += more; y0 -= more; y1 += more;
    [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([u, v], w) => { c.pos.setXYZ(n * 6 + w, ...P.spot(q.C, b, (u ? x1 : x0) * m, v ? y1 : y0)); c.uv.setXY(n * 6 + w, (i + (u ? 1 - e : e)) / cols, 1 - (j + 1 - (v ? 1 - e : e)) / rows); }); c.pos.needsUpdate = c.uv.needsUpdate = true; };
  function drawn(o) { const a = Math.round(Math.atan2(o.dy, Math.abs(o.dx) < 1e-3 ? 0 : Math.abs(o.dx)) / (Math.PI / 4)) + 2, key = `${o.name}-${o.big ? 'big' : 'small'}-${a}`, s = setOf(key); if (!s) return; if (plays.filter(q => q.s === s).length >= MANY) plays.splice(plays.findIndex(q => q.s === s), 1); plays.push({ s, t: 0, flip: o.dx < -1e-3 ? -1 : 1, C: [o.x, o.y, o.z || 0], stand: o.stand, quick: o.quick, d: -1, light: o.light }); }
  function drawnStep(dt, items) { if (!plays.length) return; const counts = new Map(); plays = plays.filter(q => { if (!q.s.ready || !q.s.body.tex.image) return !q.quick || (q.wait = (q.wait || 0) + dt) < .1; const d = Math.floor(q.t * FPS + 1e-6); q.t += dt; if (d >= q.s.n) return false;
      const n = counts.get(q.s) || 0; counts.set(q.s, n + 1); if (d !== q.d || n !== q.n) { q.d = d; q.n = n; lay(q.s.body, q, d, n, q.s.at, 0); if (q.s.halo) lay(q.s.halo, q, d, n, q.s.at, q.s.glow); }
      if (q.light) { const k = q.light.k[d] || 0; if (k) light({ x: q.light.x, y: q.light.y, z: 80, r: 380, color: q.light.color, power: k }); } return true; });
    for (const [s, n] of counts) for (const c of [s.body, s.halo]) if (c) { c.geo.setDrawRange(0, n * 6); items.push({ model: c.model }); } }
  const drawnClear = () => { plays = []; }; env.wipe.push(drawnClear);
  /* loads all of one effect ahead, so its first time is not late. Costs nothing once it is asked for */
  const asked = new Set(), drawnSoon = name => { if (asked.has(name)) return; asked.add(name); for (const k of Object.keys(window.DRAWN)) if (k.startsWith(name + '-')) setOf(k); };
  return { drawn, drawnSoon, drawnStep, drawnClear, get drawing() { return plays.length; } }; };
