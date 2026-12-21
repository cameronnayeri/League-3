/* A test bench for ground.js: Workshop, Champions, Ground surfaces. Loaded only when that is opened, no match uses it.
   It shows what a surface can do, not what any ability looks like. The houses in the reflection are made up here, until the real street fronts are photographed. */
const VIEWS = [[0, 'Flat'], [1, 'Pooled edge'], [2, 'Normals'], [3, 'Reflective']], LAYOUTS = [['one', 'One'], ['lap', 'Three overlapping'], ['four', 'All four views'], ['many', 'Twenty four']];
const FIRST = { view: 3, layout: 'one', len: 600, wide: 220, turn: 0, edge: 34, edgeSize: 95, soft: 5, ripple: 5, bump: 210, flow: .12, mirror: .5, squash: .3, heat: 0, speed: 0, seed: 1 };
const DIALS = [['len', 'Length', 50, 1500, 10], ['wide', 'Width', 20, 600, 5], ['turn', 'Direction (degrees)', -180, 180, 1], ['seed', 'Seed', 1, 50, 1],
  ['edge', 'Edge: how deep it is worn', 0, 100, 1], ['edgeSize', 'Edge: size of the bays', 20, 300, 5], ['soft', 'Edge: softness', 0, 60, 1],
  ['ripple', 'Surface: height', 0, 40, .5], ['bump', 'Surface: size of the bumps', 20, 500, 5], ['flow', 'Surface: how fast it moves', 0, 1, .01],
  ['mirror', 'Reflection: strength from above', 0, 1, .01], ['squash', 'Reflection: height of the houses kept', .05, 1, .01], ['heat', 'Glow where it is new', 0, 2, .05], ['speed', 'Forms at (units a second, 0 at once)', 0, 1500, 10]];
const SPEC = { name: 'demo', params: { view: 0, edge: 0, soft: 0, ripple: 0, bump: 200, mirror: .5, squash: .3, heat: 0 },
  head: `uniform float uEdgeSize, uFlow, uSpeed, uWall;
/* made up houses standing along the line y = uWall: walls, gaps, rows of windows, some lit */
vec3 houses(vec2 q) { float lot = floor(q.x / 250.0), x = fract(q.x / 250.0) * 250.0, tall = 190.0 + 230.0 * hash(ivec2(int(lot), 0), 3.0); vec3 sky = mix(vec3(0.10, 0.11, 0.22), vec3(0.03, 0.035, 0.09), clamp(q.y / 700.0, 0.0, 1.0));
  if (x < 14.0 || x > 236.0 || q.y > tall) return sky; vec3 wall = mix(vec3(0.16, 0.15, 0.22), vec3(0.24, 0.20, 0.22), hash(ivec2(int(lot), 1), 3.0)); vec2 c = vec2((x - 14.0) / 55.5, q.y / 74.0), f = fract(c); ivec2 i = ivec2(floor(c));
  if (f.x > 0.2 && f.x < 0.8 && f.y > 0.25 && f.y < 0.8 && q.y < tall - 12.0) return hash(i + ivec2(int(lot) * 9, 0), 8.0) > 0.45 ? vec3(0.95, 0.68, 0.34) : vec3(0.05, 0.06, 0.11); return wall; }`,
  height: 'return layers(at / p_bump + time * uFlow * vec2(0.4, 0.23), 2, strip.seed) * p_ripple;',
  surface: `float d = boxShape(uv - vec2(strip.len * 0.5, 0.0), vec2(strip.len, strip.wide) * 0.5, p_view < 0.5 ? 0.0 : 30.0);
  if (uSpeed > 0.0) d = max(d, uv.x - strip.age * uSpeed);
  if (p_view > 0.5) d = wornEdge(d, at, p_edge, uEdgeSize, strip.seed);
  s.alpha = coverage(d, p_view < 0.5 ? 0.0 : p_soft); s.base = vec3(0.012, 0.013, 0.02);
  vec3 n = surfaceNormal(at, uv, 3.0);
  if (p_view > 2.5) { vec3 here = vec3(at, vWorld.z), r = bounce(here, n); vec3 seen = vec3(0.05, 0.055, 0.12);
    if (r.y > 0.05) { vec3 h = here + r * ((uWall - at.y) / r.y); seen = houses(vec2(h.x, h.z * p_squash)); }
    s.base += seen * fresnel(here, n, p_mirror); }
  else if (p_view > 1.5) { s.base = vec3(0.0); s.glow = pow(n * 0.5 + 0.5, vec3(2.2)) * s.alpha; } /* shown as the plain numbers, so level ground is the usual pale blue */
  if (p_heat > 0.0) s.glow += vec3(0.10, 0.45, 1.5) * p_heat * exp(-2.0 * max(0.0, ageAt(uv.x, strip.age, uSpeed))) * s.alpha;` };

/* h: what show.js lends. el, seg, dial, btn: parts of the panel. w(), me(), street: the match */
export function open(h) {
  const G = window.Ground.main, W3 = window.__m.W3, S = { ...FIRST }, at = { x: h.street.x - 40, y: h.street.y }, U = Object.fromEntries(['uEdgeSize', 'uFlow', 'uSpeed', 'uWall'].map(k => [k, { value: 0 }]));
  let born = null, now = 0, walkers = [], churn = 0; const face = G.surface({ ...SPEC, uniforms: U }), out = h.el('pre', 'mut'); out.style.cssText = 'white-space:pre-wrap;font:12px/1.5 monospace;margin:4px 0';
  const info = () => { const i = G.R.renderer.info; return { programs: i.programs.length, geometries: i.memory.geometries, textures: i.memory.textures }; };
  const own = view => ({ view, edge: S.edge, soft: S.soft, ripple: S.ripple, bump: S.bump, mirror: S.mirror, squash: S.squash, heat: S.heat });
  function strips(t) { const a = S.turn * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), one = (x, y, view, seed, age, len = S.len, wide = S.wide) => face.strip({ x, y, dx, dy, len, wide, seed, age, ...own(view) });
    if (S.layout === 'one') one(at.x, at.y, S.view, S.seed, t); else if (S.layout === 'four') VIEWS.forEach(([v], i) => one(at.x, at.y + (1.5 - i) * (S.wide + 40), v, S.seed, t));
    else if (S.layout === 'lap') for (let i = 0; i < 3; i++) one(at.x + i * 130, at.y + (i - 1) * 90, S.view, S.seed + i, t + (2 - i) * .5); // each half a second newer than the one before
    else for (let i = 0; i < 24; i++) one(at.x - 500 + (i % 4) * 330, at.y + 420 - Math.floor(i / 4) * 170, S.view, S.seed + i, t, 300, 150); }
  const stop = G.paint(t => { now = t; if (born == null) born = t; U.uEdgeSize.value = S.edgeSize; U.uFlow.value = S.flow; U.uSpeed.value = S.speed; U.uWall.value = at.y + 420; strips(t - born);
    walkers.forEach((u, i) => { u.x = u.px = at.x + 300 + Math.sin(t * .9 + i * 2.1) * 420; u.y = u.py = at.y + (i - 1) * 70; u.post = { x: u.x, y: u.y }; u.hp = u.max; });
    if (churn > 0) { if (churn % 2) { G.churned.drop(); G.churned = null; } else { G.churned = G.surface({ ...SPEC, name: 'churn', uniforms: U }); G.churned.strip({ x: at.x, y: at.y, len: 100, wide: 60, ...own(3) }); } if (!--churn) say('After 200 made and removed: '); } });
  let first = ''; function say(s) { const i = info(); out.textContent = `${first}${s}${i.programs} shader programs, ${i.geometries} shapes, ${i.textures} pictures`; }
  const box = h.el('div', 'layers'), mood = () => W3.look.mood;
  box.append(h.el('p', 'mut', 'A test bench for the engine, not the look of any ability.'), h.seg(VIEWS, () => S.view, v => { S.view = v; }), h.seg(LAYOUTS, () => S.layout, v => { S.layout = v; }),
    h.btn('Put it here, the way I face', () => { const u = h.me(); at.x = u.x; at.y = u.y; S.turn = Math.round(Math.atan2(u.fy, u.fx) * 180 / Math.PI); born = null; }), h.btn('Start again', () => { born = null; }),
    h.btn('Champions walk over it, or stop', () => { if (walkers.length) { for (const u of walkers) h.w().leave(u); walkers = []; } else walkers = ['clobber', 'smokey', 'snorkel'].map(k => h.w().hack.dummy(at.x, at.y, k)); }),
    h.el('h3', '', 'Time'), h.seg([[0, 'Running'], [1, 'Paused']], () => +S.held || 0, v => { S.held = v; window.CAP.pause(!!v); }),
    h.el('h3', '', 'Mood'), h.seg(Object.keys(W3.MOODS).map(k => [k, k]), () => Object.keys(W3.MOODS).find(k => W3.MOODS[k].time === mood().time), k => Object.assign(mood(), W3.MOODS[k])),
    h.el('h3', '', 'Numbers'), ...DIALS.map(([k, n, a, b, s]) => h.dial(n, a, b, s, '', () => S[k], v => { S[k] = v; }, () => FIRST[k])),
    h.el('h3', '', 'Leaks'), h.btn('Make and remove 200 surfaces', () => { const i = info(); first = `Before: ${i.programs} programs, ${i.geometries} shapes, ${i.textures} pictures\n`; churn = 400; }), out);
  return { box, S, at, face, info, close() { stop(); face.drop(); if (G.churned) G.churned.drop(); G.churned = null; for (const u of walkers) h.w().leave(u); if (S.held) window.CAP.pause(false); box.remove(); } };
}
