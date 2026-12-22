/* Smokey's oil: the liquid of Servo's melted street (tar.js, look W) in any shape. Tar is one straight strip, oil is a list of round spots that run together into one pool.
   The material itself is not copied. It is read out of tar.js, and only the outline is swapped, so when tar.js looks better, so does the oil.

   const oil = Oil.shared(Ground.of(R));                      // while loading
   every picture: oil.draw([{ x, y, r, gone }, ...])          // every spot there is. gone: 0 there, 1 sunk back into the street

   Everything is worked out from the place on the map, not from the pool, so a pool keeps its outline while it grows, joins another one or burns. */
const MOST = 512, FLOW = 40; // spots at once, how close two of them have to be to share a pool

/* the outline: below 0 inside. p is the place on the map. It also leaves behind how big the spots here are, how far gone, and the distance to the true edge */
const SHAPE = `uniform sampler2D oilAt; float oilR, oilEdge;
float shape(vec2 p) { float d = 1e4, sum = 0.0001, r = 0.0, g = 0.0; oilEdge = 1e4; int from = int(p_from + 0.5), many = int(p_many + 0.5);
  for (int i = 0; i < many; i++) { vec4 c = texelFetch(oilAt, ivec2(from + i, 0), 0); float own = length(p - c.xy) - c.z; if (own > 70.0) continue;
    oilEdge = min(oilEdge, own); d = melt(d, own + min(10.0, c.z * 0.12), clamp(c.z * 0.7, 3.0, 30.0)); float w = exp(-max(own, -90.0) / 14.0); sum += w; r += c.z * w; g += c.w * w; }
  oilR = r / sum; gone = g / sum; float k = clamp(oilR / 70.0, 0.0, 1.0);
  d += k * (t_big * 0.5 * smoothstep(0.15, 0.85, noise(p / 104.0, strip.seed + 2.0)) + t_mid * 0.7 * wob(p / 58.0, strip.seed + 6.0) * smoothstep(0.42, 0.7, noise(p / 150.0, strip.seed + 7.0))); // bays and waves
  return d - k * t_tongue * 0.4 * smoothstep(0.5, 0.85, noise(p / 36.0, strip.seed + 20.0)) * smoothstep(-24.0, -4.0, d); } // and tongues, back out to the true edge
float lipAt(vec2 p) { return max(2.0, min(oilR * 0.5, t_rim * mix(0.45, 1.5, noise(p / 95.0, strip.seed + 11.0)))); } // never so wide that two lips meet
`;

/* swaps one piece of tar.js, from one bit of text up to another. If that text is gone, say so instead of drawing something odd */
function swap(s, from, to, by) { const a = s.indexOf(from), b = a < 0 ? -1 : s.indexOf(to, a); if (b < 0) throw new Error(`oil.js: tar.js has changed, "${a < 0 ? from : to}" is not in it any more`); return s.slice(0, a) + by + s.slice(b); }
export function recipe(Tar) { let o = null; Tar.make({ surface: q => (o = q, {}) }); // what tar.js would hand to ground.js
  const head = swap(o.head, '/* how far the pool reaches', 'float thick(', SHAPE);
  let look = swap(o.surface, 'prepare();', ' float px', 'p = at;'); look = swap(look, 'float box = ', 's.alpha = max(', 'float wet = (1.0 - smoothstep(-13.0, 5.0, oilEdge + 7.0 * wob(at / 34.0, 45.0))) * t_stain * (1.0 - gone);\n  ');
  look = swap(look, 'haze = dot(', '; vec3 sky', 'haze = min(dot(skyColor(), vec3(0.3, 0.5, 0.2)), 0.13)'); // tar.js was made for dusk. A bright day sky would turn the black milky
  return { ...o, name: 'oil', head, surface: look, params: { ...o.params, from: 0, many: 0 } }; }

export function make(G, Tar = window.Tar) {
  const THREE = G.R.three, data = new Float32Array(MOST * 4), tex = new THREE.DataTexture(data, MOST, 1, THREE.RGBAFormat, THREE.FloatType), o = recipe(Tar); tex.needsUpdate = true;
  o.uniforms.oilAt = { value: tex }; const face = G.surface(o), of = k => o.uniforms['t_' + k];
  return { face, set(k, v) { if (of(k)) of(k).value = v; },
    draw(spots) { const n = Math.min(spots.length, MOST); if (!n) return;
      const top = Array.from({ length: n }, (_, i) => i), find = i => { while (top[i] !== i) i = top[i] = top[top[i]]; return i; };
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = spots[i], b = spots[j], r = a.r + b.r + FLOW, dx = a.x - b.x, dy = a.y - b.y; if (dx * dx + dy * dy < r * r) top[find(i)] = find(j); }
      const pools = new Map(); for (let i = 0; i < n; i++) { const k = find(i); if (!pools.has(k)) pools.set(k, []); pools.get(k).push(spots[i]); }
      let at = 0; for (const pool of pools.values()) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const from = at;
        for (const s of pool) { data.set([s.x, s.y, s.r, s.gone || 0], at++ * 4); x0 = Math.min(x0, s.x - s.r); x1 = Math.max(x1, s.x + s.r); y0 = Math.min(y0, s.y - s.r); y1 = Math.max(y1, s.y + s.r); }
        face.strip({ x: x0, y: (y0 + y1) / 2, dx: 1, dy: 0, len: x1 - x0, wide: y1 - y0, seed: 5, from, many: pool.length }); }
      tex.needsUpdate = true; } }; }

/* one for each drawing */
const made = new WeakMap(); export const shared = G => { let q = made.get(G); if (!q) made.set(G, q = make(G)); return q; };
if (typeof window !== 'undefined') window.Oil = { make, shared, recipe }; // for the files that are not modules
