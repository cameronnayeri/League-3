/* Turns drawn shapes into the plain arrays the graphics card gets. No three.js and no page in here, because works.js uses it behind the page as well.
   gfx.js puts the arrays into meshes, see R.mesh() */
(root => {
const STRIDE = 9; // numbers in a corner, see Geo() in gfx.js: place 3, picture spot 2, colour 3, part 1

const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* screen colour to light, the numbers three.js uses */
const lin = c => (c < .04045 ? c * .0773993808 : Math.pow(c * .9478672986 + .0521327014, 2.4));

/* loose triangles into pieces of about size units (0: all in one), so what is outside the picture is not drawn. Returns [{ P, U, C, N }]:
   places, picture spots, colours and normals. Every triangle is flat, so its three corners share a normal */
function cut(v, size = 0) {
  const T = STRIDE * 3;
  const n = v.length / T;
  const of = new Uint16Array(n); // which piece each triangle belongs to
  const many = [];
  if (size) {
    const by = new Map();
    for (let t = 0, i = 0; t < n; t++, i += T) {
      const k =
        Math.floor((v[i] + v[i + STRIDE] + v[i + 2 * STRIDE]) / 3 / size) * 1e6 +
        Math.floor((v[i + 1] + v[i + 1 + STRIDE] + v[i + 1 + 2 * STRIDE]) / 3 / size);
      let p = by.get(k);
      if (p === undefined) {
        by.set(k, (p = many.length));
        many.push(0);
      }
      many[p]++;
      of[t] = p;
    }
  } else many.push(n);

  const out = many.map(m => ({
    P: new Float32Array(m * 9),
    U: new Float32Array(m * 6),
    C: new Float32Array(m * 9),
    N: new Float32Array(m * 9)
  }));
  const at = new Uint32Array(many.length);
  /* neighbours mostly have the same colour, so it is only worked out when it changes */
  let r = -1;
  let g = -1;
  let b = -1;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (let t = 0, i = 0; t < n; t++) {
    const { P, U, C, N } = out[of[t]];
    const m = at[of[t]]++;
    const o = m * 9;
    let u = m * 6;
    for (let e = o; e < o + 9; e += 3, i += STRIDE) {
      P[e] = v[i];
      P[e + 1] = v[i + 1];
      P[e + 2] = v[i + 2];
      U[u++] = v[i + 3];
      U[u++] = v[i + 4];
      if (v[i + 5] !== r) lr = lin((r = v[i + 5]));
      if (v[i + 6] !== g) lg = lin((g = v[i + 6]));
      if (v[i + 7] !== b) lb = lin((b = v[i + 7]));
      C[e] = lr;
      C[e + 1] = lg;
      C[e + 2] = lb;
    }
    const x1 = P[o + 6] - P[o + 3];
    const y1 = P[o + 7] - P[o + 4];
    const z1 = P[o + 8] - P[o + 5];
    const x2 = P[o] - P[o + 3];
    const y2 = P[o + 1] - P[o + 4];
    const z2 = P[o + 2] - P[o + 5];
    N[o] = y1 * z2 - z1 * y2;
    N[o + 1] = z1 * x2 - x1 * z2;
    N[o + 2] = x1 * y2 - y1 * x2;
    const s = 1 / (Math.sqrt(N[o] * N[o] + N[o + 1] * N[o + 1] + N[o + 2] * N[o + 2]) || 1);
    N[o + 3] = N[o + 6] = N[o] *= s;
    N[o + 4] = N[o + 7] = N[o + 1] *= s;
    N[o + 5] = N[o + 8] = N[o + 2] *= s;
  }
  return out;
}

root.Pieces = { cut, rng };
})(typeof window !== 'undefined' ? window : globalThis);
