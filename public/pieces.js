/* Turns drawn shapes into the plain arrays the graphics card gets. No three.js and no page in here, because works.js uses it behind the page as well.
   gfx.js puts the arrays into meshes: cut() is behind R.mesh(), smog() and puffs() behind R.smog() */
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

/* how far a place is from an outline, below zero outside. Math.hypot is slow, so it is only asked when a side can really be the nearest */
const near = (p, x, y) => {
  let d = 1e9,
    dd = 1e18,
    c = false;
  for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
    const a = p[i];
    const b = p[k];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const ex = x - a[0] - dx * t;
    const ey = y - a[1] - dy * t;
    const q = ex * ex + ey * ey;
    if (q <= dd) {
      d = Math.min(d, Math.hypot(ex, ey));
      dd = q * (1 + 1e-9);
    }
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c ? d : -d;
};

const hash = (x, y) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const box = p => {
  const xs = p.map(v => v[0]);
  const ys = p.map(v => v[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/* the solid puffs over the soft cloud. ball: { P, N }, a round shape made of loose triangles */
function puffs(list, high, ball) {
  const P = [];
  const N = [];
  const C = [];
  const bp = ball.P;
  const bn = ball.N;
  const blob = (x, y, z, rx, rz, ph) => {
    for (let i = 0; i < bp.length; i += 3) {
      P.push(x + bp[i] * rx, y + bp[i + 1] * rx, z + bp[i + 2] * rz);
      N.push(bn[i] / rx, bn[i + 1] / rx, bn[i + 2] / rz);
      C.push(x, y, z, ph);
    }
  };

  for (const p of list) {
    const [x0, y0, x1, y1] = box(p);
    const S = 95;
    for (let y = y0 + S / 2; y < y1; y += S * .87) {
      for (let x = x0 + S / 2 + (Math.round(y / S) & 1 ? S / 2 : 0); x < x1; x += S) {
        const jx = x + (hash(x, y) - .5) * S * .5;
        const jy = y + (hash(y, x) - .5) * S * .5;
        const d = near(p, jx, jy);
        if (d < 8) continue;
        const k = Math.min(1, d / 200);
        const r = (60 + 62 * k) * (.85 + hash(jx, jy) * .3);
        const h = (r * (.9 + .45 * k) * high) / 130;
        const ph = hash(jy, jx) * 6.283;
        blob(jx, jy, h * .55, r, h, ph);
        if (d > 150 && hash(jx + 1, jy) < .55) {
          blob(jx + (hash(jx, 3) - .5) * 40, jy + (hash(3, jy) - .5) * 40, h * 1.25, r * .62, h * .6, ph + 1.7);
        }
      }
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C) };
}

/* the soft cloud: one lumpy surface over each outline. A: how high each corner is, ID: which cloud */
function smog(list, high) {
  const P = [];
  const N = [];
  const A = [];
  const ID = [];
  list.forEach((p, pi) => {
    const b = box(p);
    const x0 = b[0] - 30;
    const y0 = b[1] - 30;
    const x1 = b[2] + 30;
    const y1 = b[3] + 30;
    const S = 100;
    const blobs = [];
    for (let y = y0 + S / 2; y < y1; y += S * .87) {
      for (let x = x0 + S / 2 + (Math.round((y - y0) / S) & 1 ? S / 2 : 0); x < x1; x += S) {
        const jx = x + (hash(x, y) - .5) * S * .6;
        const jy = y + (hash(y, x) - .5) * S * .6;
        const d = near(p, jx, jy);
        if (d < 10) continue;
        const k = Math.min(1, d / 220);
        const r = (75 + 70 * k) * (.8 + hash(jx, jy) * .4);
        blobs.push([jx, jy, r, ((r * (.62 + .4 * k) * high) / 130) * (.8 + hash(jy, jx) * .4)]);
      }
    }
    if (!blobs.length) return;
    const G = 30;
    const nx = Math.ceil((x1 - x0) / G) + 1;
    const ny = Math.ceil((y1 - y0) / G) + 1;
    const H = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * G;
        const y = y0 + j * G;
        const d = near(p, x, y);
        if (d < -20) continue;
        let sum = 0;

        /* soft maximum: puffs that meet melt together */
        for (const [bx, by, r, h] of blobs) {
          const q = 1 - ((x - bx) ** 2 + (y - by) ** 2) / (r * r);
          if (q > 0) sum += Math.exp((Math.sqrt(q) * h) / 28);
        }
        H[j * nx + i] = sum > 0 ? Math.max(0, Math.log(sum) * 28) * Math.min(1, Math.max(0, (d + 20) / 90)) : 0;
      }
    }
    const at = (i, j) => H[Math.max(0, Math.min(ny - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];

    const vert = (i, j) => {
      const h = at(i, j);
      const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * G);
      const gy = (at(i, j + 1) - at(i, j - 1)) / (2 * G);
      P.push(x0 + i * G, y0 + j * G, 6 + h);
      N.push(-gx, -gy, 1);
      A.push(h);
      ID.push(pi * 1.7);
    };

    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        if (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1) <= 1) continue;
        vert(i, j);
        vert(i + 1, j);
        vert(i + 1, j + 1);
        vert(i, j);
        vert(i + 1, j + 1);
        vert(i, j + 1);
      }
    }
  });
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), ID: new Float32Array(ID) };
}

root.Pieces = { cut, smog, puffs, rng };
})(typeof window !== 'undefined' ? window : globalThis);
