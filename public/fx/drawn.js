'use strict';
/* Effects that are drawn one drawing at a time, 25 a second: the first tests after the study of December 23, on the style test page (/?effects=styles, style 1), and the dust of Clobber's and Ike's dashes in style 2.
   Nothing in here slides, turns, scales or fades. Every drawing is worked out by itself by the files in people/Cameron/drawn, and bake.js there puts them on sheets. This file only shows the right one at the right time.
     drawn({ name, big, x, y, z, dx, dy, stand })   once. x, y, z: the middle of the drawing. stand: it stands on the street, so its foot is there
                    something that lasts has a loop in drawn-sheets.js: hold is how many seconds its middle goes on longer, then the end follows. Without other ways it looks the same whichever way it is cast
                   near: it covers whoever stands less than that many units in front of it, without moving on the screen
                   turn: 1 it is turned all the way to dx, dy, not only to the nearest of eight ways. show in drawn-sheets.js: from which drawing on each stays for how many steps. lie: 1 it lies flat on the street, under everyone. size: how many times as large. For drawings made with one way only
                   to: [x, y, z], long: 640  it is a throw from x, y, z to there, and it was drawn that many units long with its middle in the middle. It points exactly there and ends there. For what is long and narrow, best baked in half ways too (ways in bake.js), so it is hardly turned and what has a face stays upright. No dx, dy and no size then
                   pick: 1  at() says which drawing, so it goes on until at() answers false
                   stays: () => true or false, instead of knowing the seconds: with false the middle stops and the end follows at once
                   at: () => ({ x, y, z }) or null, asked in every picture, for something that goes along with somebody or flies. It can also answer size and b, the way the drawing lies (b.u longer than 1 stretches it, like a rope between two people) and bend, x => [x, y, z]: how far the street moved under the spot x units along the drawing, for something that was thrown and lands on somebody who walks on. Only for a sheet with cuts. dim: no glow just now, where it would lie over a champion and change his color. d: which drawing, for a sheet that is not played but picked from (the head of Roamer's cat). null: not seen just now. false: it is over
     A sheet can have its own fps (drawn-sheets.js), for what flies too fast for 25.
     drawnFor(champion, names, { low, style })  says once which sheets belong to a champion. They are loaded behind the game as soon as that champion is in the match, and leave the graphics card a minute after nobody plays them any more.
                   low: 1 for sheets that lie on the street (lie), so what stands is drawn over them. style: 'cel', only while that style is on. when: () => true or false, for sheets behind a switch. champion '': always
     drawnSoon(name, low)  loads a sheet ahead that belongs to nobody. quick: 1 in drawn() leaves an effect out rather than play it late
     drawnHere(keys, mine)  world.js: these champions are there, and this one is yours: that one's sheets come first, and the loading screen waits for them (drawnLeft)
     drawnStep(dt, items)                           world.js, once a picture. Costs nothing while nothing plays
   The pictures are unpacked and sent to the graphics card by sheets.js, never in the middle of a picture of the game. Do not load one with TextureLoader: its first time would stop the game */
(window.Effects ||= {}).drawn = env => {
  const { R, paints: P, light } = env, THREE = R.three, FPS = 25, MANY = 16 /* of one drawing at the same time */, PICS = window.Sheets(R), at = window.at || String, sets = new Map(); let plays = [];
  /* dye: other colors for a champion's own sheets, from env.dyes (Drunk's liquor, in drunk.js): { glsl, uniforms }. glsl has vec3 dye(vec3 c, float glow), with c as it is on the sheet. Everybody else's shader stays as it is */
  const card = (src, glow, cuts = 1, low = 0, dye = null) => { const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(18 * MANY * cuts), 3), uv = new THREE.BufferAttribute(new Float32Array(12 * MANY * cuts), 2); pos.usage = uv.usage = THREE.DynamicDrawUsage; geo.setAttribute('position', pos); geo.setAttribute('uv', uv);
    const pic = PICS.picture(at(src), !glow);
    const mat = new THREE.ShaderMaterial({ name: 'Drawn effects', uniforms: { uT: { value: null }, uK: { value: glow ? .75 : 1 }, uNear: { value: 0 }, ...(dye && dye.uniforms) }, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: glow ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'uniform float uNear; varying vec2 vU; void main() { vU = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; if (uNear > 0.0) { m.z += uNear; vec4 c = projectionMatrix * m; gl_Position.z = c.z / c.w * gl_Position.w; } }', fragmentShader: (dye ? dye.glsl : '') + 'uniform sampler2D uT; uniform float uK; varying vec2 vU; void main() { vec4 c = texture2D(uT, vU); if (c.a < 0.004) discard; ' + (dye ? (glow ? 'c.rgb = dye(c.rgb, 1.0); ' : 'c.rgb = dye(min(c.rgb / c.a, 1.0), 0.0) * c.a; ') : '') + 'gl_FragColor = c * uK; }' });
    return { geo, pos, uv, pic, map: mat.uniforms.uT, near: mat.uniforms.uNear, model: R.single(geo, mat, (glow ? 7.2 : 7.3) - low * .2, 0) }; };
  const setOf = (key, low) => { let s = sets.get(key); if (!s && window.DRAWN[key]) { const e = window.DRAWN[key], dye = env.dyes && env.dyes(key); s = { fps: FPS, cuts: 1, ...e, body: card(`assets/fx/drawn-${key}.png`, false, e.cuts, low, dye), halo: e.glow ? card(`assets/fx/drawn-${key}-glow.png`, true, e.cuts, low, dye) : null, shaded: false, urgent: false, soon: false, used: 0 }; s.cards = [s.body, s.halo].filter(Boolean); sets.set(key, s); Promise.all(s.cards.map(c => R.ask(c.model))).then(() => { s.shaded = true; }); } return s; };
  /* can it be shown? */
  const ready = s => { if (!s.shaded || s.cards.some(c => !c.pic.there)) return false; for (const c of s.cards) c.map.value = c.pic.tex; s.urgent = false; return true; };
  /* ---------- which sheets are there, and in what order they come ---------- */
  const ROOM = 1.2e9 /* bytes on the graphics card. Above that nothing more is loaded ahead: what is missing then comes when it is used, a moment late, but without a stop */, GONE = 60 /* seconds a champion's sheets stay after he left */;
  const lists = [], seen = new Map() /* champion -> when he was there last */; let mine = '', checked = 0;
  const clock = () => performance.now() / 1000, style = () => (env.styleSwitch ? env.styleSwitch.mode() : 'now');
  const drawnFor = (key, names, { low, style = '', when = null } = {}) => { lists.push({ key, style, low, when, sheets: Object.keys(window.DRAWN).filter(k => names.includes(k.split('-')[0])) }); PICS.wake(); };
  const drawnHere = (keys, me) => { const t = clock(); for (const k of keys) seen.set(k, t); if (me !== undefined) mine = me || ''; if (t - checked > 1) { checked = t; sweep(t); PICS.wake(); } };
  const listed = l => (!l.when || l.when()) && (!l.style || l.style === style()) && (!l.key || clock() - (seen.get(l.key) ?? -1e9) < GONE);
  const lack = s => s.cards.find(c => !c.pic.asked && !c.pic.bad);
  PICS.next = () => {
    let c; for (const s of sets.values()) if (s.urgent && (c = lack(s))) { if (PICS.bytes > ROOM * 1.2) spare(); return c.pic; }
    const now = lists.filter(listed);
    for (const l of now) if (l.key === mine) for (const k of l.sheets) if ((c = lack(setOf(k, l.low)))) return c.pic;
    if (PICS.bytes > ROOM) return null;
    for (const s of sets.values()) if (s.soon && (c = lack(s))) return c.pic;
    for (const l of now) for (const k of l.sheets) if ((c = lack(setOf(k, l.low)))) return c.pic;
    return null; };
  const busy = s => s.urgent || plays.some(q => q.s === s), free = s => { for (const c of s.cards) { c.map.value = null; PICS.free(c.pic); } };
  /* what nobody here uses any more */
  const sweep = t => { const keep = new Set(lists.filter(listed).flatMap(l => l.sheets)); for (const [k, s] of sets) if (!keep.has(k) && !s.soon && t - s.used > GONE && !busy(s) && s.cards.some(c => c.pic.asked)) free(s); };
  /* too much at once: the one that was not played for the longest time makes room */
  const spare = () => { const own = new Set(lists.filter(l => l.key === mine && listed(l)).flatMap(l => l.sheets)); let old = null; for (const [k, s] of sets) if (!own.has(k) && !busy(s) && s.cards.some(c => c.pic.there) && (!old || s.used < old.used)) old = s; if (old) { old.soon = false; free(old); } };
  /* pictures of your own champion: [how many are still missing, how many there are] */
  const drawnLeft = () => { let n = 0, of = 0; for (const l of lists) if (l.key === mine && mine && listed(l)) for (const k of l.sheets) for (const c of setOf(k, l.low).cards) { of++; if (!c.pic.there && !c.pic.bad) n++; } return [n, of]; };
 
  const drawnBusy = () => PICS.busy;
  /* n: its place among all that play from the same sheet, so they are one drawing for the graphics card */
  const lay = (c, q, d, n, [cols, rows, x0, x1, y0, y1], more) => { const m = q.flip, b = q.b || P.STAND /* what would be under the street comes toward the camera, or a cast down the screen is cut off */, i = d % cols, j = Math.floor(d / cols), e = more ? 0 : .5 / 4096, z = q.size; x0 -= more; x1 += more; y0 -= more; y1 += more;
    const N = q.s.cuts; for (let k = 0; k < N; k++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, v], w) => { const u = (k + a) / N, x = x0 + (x1 - x0) * u, p = P.spot(q.C, b, x * m * z, (v ? y1 : y0) * z), g = q.bend && q.bend(x), t = (n * N + k) * 6 + w; if (g) for (const j of [0, 1, 2]) p[j] += g[j]; c.pos.setXYZ(t, ...p); c.uv.setXY(t, (i + e + (1 - 2 * e) * u) / cols, 1 - (j + 1 - (v ? 1 - e : e)) / rows); }); c.pos.needsUpdate = c.uv.needsUpdate = true; };
  /* along the way itself, not along its picture on the screen: then the perspective bends it like everything else */
  const basis = ({ dx, dy, lie }) => { const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const s = dx < 0 ? -1 : 1; return lie ? { u: [dx, dy, 0], v: [-dy * s, dx * s, 0] } : { ...P.along(dx, dy), dry: true }; };
  /* a throw from A to B, for a picture that shows way a (the left ones are the right ones mirrored). Along the throw it follows the throw itself, across it faces the camera */
  const between = ({ x, y, z, to, long }, a, flip) => { const A = [x, y, z || 0], d = to.map((v, i) => v - A[i]), k = 1 / long, w = (a - 2) * Math.PI / 4, X = Math.cos(w), Y = Math.sin(w) * P.UP[1], short = Math.hypot(X, Y), f = flip ? Math.PI - Math.atan2(Y, X) : Math.atan2(Y, X), l = Math.hypot(...d) || 1, C = [0, -P.UP[2], P.UP[1]];
    let v = [C[1] * d[2] - C[2] * d[1], C[2] * d[0] - C[0] * d[2], C[0] * d[1] - C[1] * d[0]]; const m = Math.hypot(...v) || 1, side = -Math.sin(f) * v[0] + Math.cos(f) * (v[1] * P.UP[1] + v[2] * P.UP[2]) < 0 ? -1 : 1; v = v.map(q => q / m * side * l * k); const u = d.map(q => q * k / short), c = Math.cos(f), s = Math.sin(f);
    return { at: A.map((q, i) => q + d[i] / 2), b: { u: u.map((q, i) => c * q - s * v[i]), v: u.map((q, i) => s * q + c * v[i]), dry: true } }; };
  function drawn(o) { if (o.to) o = { ...o, dx: o.to[0] - o.x, dy: o.to[1] - o.y }; const kind = `${o.name}-${o.big ? 'big' : 'small'}-`, step = window.DRAWN[kind + 2.5] ? 2 : 1; let a = Math.round(Math.atan2(o.dy, Math.abs(o.dx) < 1e-3 ? 0 : Math.abs(o.dx)) / (Math.PI / 4) * step) / step + 2; const round = !window.DRAWN[kind + a]; if (round) a = 2; const s = setOf(kind + a, o.lie); if (!s) return; s.used = clock(); if (!ready(s)) { s.urgent = true; PICS.wake(); } for (const c of [s.body, s.halo]) if (c) c.near.value = o.near || 0; if (plays.filter(q => q.s === s).length >= MANY) plays.splice(plays.findIndex(q => q.s === s), 1); const flip = !o.turn && !round && o.dx < -1e-3 ? -1 : 1, put = o.to && between(o, a, flip < 0); plays.push({ s, t: 0, flip, stays: o.stays, more: s.loop ? o.stays ? 1e6 : Math.round((o.hold || 0) * s.fps) : 0, C: put ? put.at : [o.x, o.y, o.z || 0], size: put ? 1 : o.size || 1, b: put ? put.b : o.turn && basis(o), stand: o.stand, quick: o.quick, d: -1, light: o.light, at: o.at, pick: o.pick }); }
  function drawnStep(dt, items) { if (!plays.length) return; const counts = new Map(); plays = plays.filter(q => { if (!ready(q.s)) return !q.quick || (q.wait = (q.wait || 0) + dt) < .1; if (q.stays && !q.stays()) { q.stays = null; if (q.s.loop && q.t * q.s.fps < q.s.loop[1] + q.more) { q.more = 0; q.t = (q.s.loop[1] + 1) / q.s.fps; } } let d = Math.floor(q.t * q.s.fps + 1e-6); q.t += dt; if (q.more && d > q.s.loop[0]) { const [a, b] = q.s.loop, stays = b - a + 1 + q.more; d = d - a < stays ? a + (d - a) % (b - a + 1) : d - q.more; } const step = d; if (q.s.show && d > q.s.show[0]) d = q.s.show[0] + Math.floor((d - q.s.show[0]) / q.s.show[1]); if (d >= q.s.n && !q.pick) return false;
      const w = q.at && q.at(); if (w === false) return false; if (q.at) { if (!w) return true; q.C[0] = w.x; q.C[1] = w.y; q.C[2] = w.z || 0; if (w.size) q.size = w.size; if (w.b) q.b = w.b; q.bend = w.bend; if (w.d != null) d = w.d; q.dim = w.dim; }
      const n = counts.get(q.s) || 0; counts.set(q.s, n + 1); if (d !== q.d || n !== q.n || w) { q.d = d; q.n = n; lay(q.s.body, q, d, n, q.s.at, 0); if (q.s.halo) lay(q.s.halo, q.dim ? { ...q, size: 0 } : q, d, n, q.s.at, q.s.glow); }
      if (q.light) { const k = q.light.k[step] || 0; if (k) light({ x: q.light.x, y: q.light.y, z: 80, r: 380, color: q.light.color, power: k }); } return true; });
    for (const [s, n] of counts) for (const c of [s.body, s.halo]) if (c) { c.geo.setDrawRange(0, n * 6 * s.cuts); items.push({ model: c.model }); } }
  const drawnClear = () => { plays = []; }; env.wipe.push(drawnClear);
  /* loads all of one effect ahead, so its first time is not late. Costs nothing once it is asked for */
  const asked = new Set(), drawnSoon = (name, low) => { if (asked.has(name)) return; asked.add(name); for (const k of Object.keys(window.DRAWN)) if (k.startsWith(name + '-')) setOf(k, low).soon = true; PICS.wake(); };
  return { drawn, drawnFor, drawnSoon, drawnHere, drawnLeft, drawnBusy, drawnStep, drawnClear, get drawnBytes() { return PICS.bytes; }, get drawing() { return plays.length; } }; };
