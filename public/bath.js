'use strict';
/* The home screen: an old Japanese bathhouse, white tile everywhere but the painted wall, and full of fog. Everyone waits here between matches. Drawing only, world.js puts the people in.
   x runs along the pool, y goes away from the camera, z is up. The people stand in two rows, at y -62 and y 38, the pool starts behind them at y 150, the painted wall is at y 700.
   Banks of fog drift at y -96 and y -122, thinner toward the top so faces show. Whoever is not picked stands behind them, the picked one walks out in front, to y -200.
   The floor is wet: it is a little see through, and everything is drawn a second time upside down under it (flip in gfx.js).
   Light is painted into the corners of every shape by lit(), from the list LAMPS. Nothing here is lit by the computer while it runs. */
(root => {
const WALL = 700;
const RIM = [150, 190];
const WATER = 24;
const MX = [-640, 920];
const MZ = [112, 486]; // the painting
const LAMPS = [-620, -206, 0, 206, 620].map((x, i) => ({ x, y: 205, z: i === 2 ? 384 : 366 }));
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* ---------- pictures, small on purpose so the pixels show ---------- */
function canvas(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
}

/* f says the colour of every dot, or nothing. Dots of the same colour beside each other are drawn in one go */
const dots = (k, w, h, f) => {
  for (let y = 0; y < h; y++) {
    let from = 0;
    let was = null;
    for (let x = 0; x <= w; x++) {
      const c = x < w ? f(x, y) : null;
      if (c === was) continue;
      if (was) {
        k.fillStyle = was;
        k.fillRect(from, y, x - from, 1);
      }
      from = x;
      was = c;
    }
  }
};

/* the same for a part from y0 down where every dot is painted: f gives [red, green, blue] from 0 to 1, written straight into the picture */
const solid = (k, y0, w, h, f) => {
  const m = k.createImageData(w, h);
  const d = m.data;
  for (let y = 0, o = 0; y < h; y++) {
    for (let x = 0; x < w; x++, o += 4) {
      const c = f(x, y0 + y);
      for (let i = 0; i < 3; i++) d[o + i] = Math.round(Math.max(0, Math.min(1, c[i])) * 255);
      d[o + 3] = 255;
    }
  }
  k.putImageData(m, 0, y0);
};
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join()},${a})`;

/* the painted wall: evening over a lake, a mountain, a gate in the water and the last train home */
const mural = hex =>
  canvas(520, 125, (k, W, H) => {
    const SKY = ['#3a4a92', '#4d5aa4', '#6b6cb4', '#9382bd', '#c193b4', '#e5a99f', '#f5c795', '#fbdfa6'].map(hex);
    const HZ = 84;
    const h = (x, s = 1) => {
      const q = Math.sin(x * 12.9898 + s * 78.233) * 43758.5453;
      return q - Math.floor(q);
    };

    const soft = (x, s) => {
      const i = Math.floor(x);
      const f = x - i;
      const g = f * f * (3 - 2 * f);
      return h(i, s) + (h(i + 1, s) - h(i, s)) * g;
    };

    solid(k, 0, W, HZ, (x, y) => {
      const v = (y / HZ) * 7 + ((x + y) % 2 ? .22 : -.22);
      return SKY[Math.max(0, Math.min(7, Math.round(v)))];
    });

    k.fillStyle = '#fff1c9';
    for (let y = -17; y <= 17; y++) {
      const q = Math.floor(Math.sqrt(17.4 * 17.4 - y * y));
      k.fillRect(398 - q, 26 + y, q * 2 + 1, 1);
    }
    k.fillStyle = '#f7dca4';
    for (let y = -3; y <= 3; y++) k.fillRect(391 + Math.abs(y), 30 + y, 9 - Math.abs(y) * 2, 1);
    k.fillRect(402, 17, 6, 4);

    // long flat clouds with round ends
    const bar = (x, y, w, c) => {
      k.fillStyle = c;
      k.fillRect(x + 2, y, w - 4, 5);
      k.fillRect(x, y + 1, w, 3);
    };

    for (const [x, y, w, c] of [[20, 18, 74, '#8f8ac6'], [48, 23, 88, '#a79acb'], [330, 33, 70, '#f0c7b4'], [352, 38, 96, '#f8dcc0'], [452, 14, 58, '#8580c0'], [434, 19, 50, '#9c92c9'], [150, 47, 70, '#eab9ac'], [124, 52, 62, '#f6d0b4']]) {
      bar(x, y, w, c);
    }
    const far = each(W, x => HZ - 8 - soft(x / 26, 4) * 12 - soft(x / 9, 5) * 3);
    dots(k, W, HZ, (x, y) => (y > far[x] ? '#7f7fb8' : null));

    // the mountain
    const top = x => {
      const d = Math.abs(x - 244);
      return 13 + (d < 9 ? soft(x / 2.4, 8) * 2.4 : 0) + 71 * (1 - Math.exp(-Math.max(0, d - 7) / 62)) * 1.12;
    };
    const snow = each(W, x => 33 + soft(x / 5, 2) * 13 - Math.abs(x - 244) * .05);
    const edge = each(W, top);
    const bent = each(HZ, y => soft(y / 5, 6) * 10);

    dots(k, W, HZ, (x, y) => {
      const t = edge[x];
      if (y < t) return null;
      const lit = x + bent[y] < 247;
      const s = y < snow[x] + (lit ? 4 : 0);
      return s
        ? lit
          ? '#fff6ea'
          : '#c9c6e4'
        : y - t < 1.4
          ? '#8f9bd2'
          : lit
            ? soft(x / 6 + y / 11, 7) > .62
              ? '#6a7cc0'
              : '#5c6db2'
            : soft(x / 7 - y / 9, 9) > .6
              ? '#44539a'
              : '#3b4989';
    });

    const near = each(W, x => HZ - 3 - soft(x / 15, 12) * 8);
    dots(k, W, HZ, (x, y) => (y > near[x] && (x < 190 || x > 330) ? (y - near[x] < 2 ? '#4f7a78' : '#3c625f') : null));
    const deep = hex('#2f6f86');
    const white = hex('#e9e6f2');
    const blue = hex('#43549a');
    solid(k, HZ, W, H - HZ, (x, y) => {
      const d = y - HZ;
      const my = HZ - d * 1.9;
      const m = my > 0 && my > top(x + Math.sin(y * 1.7) * (1 + d / 14));
      const g = Math.min(7, Math.max(0, 7 - (d / 41) * 6.2 + ((x + y) % 2 ? .3 : -.3)));
      let c = mixc(SKY[Math.round(g)], deep, .42 + d / 90);
      if (m) c = mixc(c, my < 34 ? white : blue, .55);

      const w = Math.sin(x * .21 + Math.sin(y * 2.3) * 3 + y * y * .9);
      if (w > .93 - d / 160) c = mixc(c, [1, .93, .85], .42);
      return c;
    });

    for (let i = 0; i < 17; i++) {
      k.fillStyle = '#ffedc2';
      const q = 3 + h(i, 3) * 13 * (1 - i / 22);
      k.fillRect(398 - q + (h(i, 8) - .5) * 5, HZ + 2 + i * 2, q * 2, 1);
    }

    /* the gate */ const G = (x, y, w, hh, c) => {
      k.fillStyle = c;
      k.fillRect(x, y, w, hh);
    };
    G(104, 74, 4, 27, '#b93a32');
    G(133, 74, 4, 27, '#b93a32');
    G(107, 74, 1, 27, '#7d2430');
    G(136, 74, 1, 27, '#7d2430');
    G(99, 70, 43, 4, '#cf4a3a');
    G(96, 68, 49, 3, '#3a2c48');
    G(94, 67, 4, 2, '#3a2c48');
    G(143, 67, 4, 2, '#3a2c48');
    G(101, 80, 39, 3, '#b93a32');
    G(119, 74, 3, 6, '#7d2430');
    for (let i = 0; i < 8; i++) {
      G(104 + (i % 2), 102 + i * 2, 4, 1, '#8d3c50');
      G(133 - (i % 2), 102 + i * 2, 4, 1, '#8d3c50');
    }

    /* the bridge and the train */ G(300, 78, 220, 3, '#4a4468');
    G(300, 81, 220, 1, '#2d2a48');
    for (let x = 308; x < 520; x += 24) {
      G(x, 81, 4, 18, '#4a4468');
      G(x + 3, 81, 1, 18, '#2d2a48');
    }
    for (const x of [334, 378, 422]) {
      G(x, 66, 42, 11, '#e4e2ee');
      G(x, 65, 42, 1, '#a7a6c4');
      G(x, 73, 42, 2, '#6f7cd0');
      for (let i = 0; i < 5; i++) G(x + 3 + i * 8, 68, 5, 4, '#ffd88a');
      G(x + 4, 77, 8, 1, '#2d2a48');
      G(x + 30, 77, 8, 1, '#2d2a48');
    }
    G(331, 70, 3, 3, '#fff3c4');

    /* pines, close by */ const pine = (x0, y0, s, side) => {
      k.fillStyle = '#3a2a35';
      for (let i = 0; i < 62 * s; i++) {
        k.fillRect(
          Math.round(x0 + side * Math.sin(i / 17) * 7 + side * i * .16),
          y0 - i,
          Math.max(2, Math.round((6 - i / 14) * s)),
          1
        );
      }

      for (const [dx, dy, w] of [[-14, 20, 40], [14, 30, 44], [-8, 42, 46], [18, 52, 36], [4, 62, 34]]) {
        const cx = x0 + (dx + dy * .16) * side * s;
        const cy = y0 - dy * s;
        for (let yy = -8; yy <= 3; yy++) {
          for (let xx = -w / 2; xx <= w / 2; xx++) {
            const e =
              (xx / (w / 2)) ** 2 +
              (yy / (yy < 0 ? 8.5 : 4)) ** 2 +
              h(Math.round(xx / 3) + dx, Math.round(yy / 3)) * .34;
            if (e < 1.06) {
              k.fillStyle = yy < -3 - h(xx, 5) * 2 ? '#5f9a72' : yy < 0 ? '#3d7a62' : '#2a5750';
              k.fillRect(Math.floor(cx + xx * s), Math.floor(cy + yy * s), 2, 2);
            }
          }
        }
      }
    };

    pine(34, 124, 1.25, 1);
    pine(492, 124, 1.15, -1);
    k.fillStyle = '#2f5650';
    for (let x = 0; x < W; x++) {
      const v = 4 + soft(x / 13, 31) * 5 - (x > 90 && x < 430 ? 9 : 0);
      if (v > 0) k.fillRect(x, H - v, 1, v);
    }

    // it is painted on tiles
    k.fillStyle = 'rgba(38,30,64,.2)';
    for (let x = 0; x < W; x += 13) k.fillRect(x, 0, 1, H);
    for (let y = 6; y < H; y += 13) k.fillRect(0, y, W, 1);

    k.fillStyle = 'rgba(255,255,255,.1)';
    for (let x = 1; x < W; x += 13) {
      for (let y = 7; y < H; y += 13) if (h(x, y) > .6) k.fillRect(x, y, 11, 1);
    }
  });

function build(R, { Geo, hex, rng, pool }) {
  const T = R.three;
  const rnd = rng(23);
  const out = { parts: [], flip: [], move: [] };
  const JP = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP",serif';

  const tx = (c, rep = true) => R.texture(c, rep);
  const g = v => [v, v, v];

  const PIC = {
    paint: tx(mural(hex), false),
    /* boards running along u, 4 to a picture */ wood: tx(
      canvas(64, 32, (k, w, h) => {
        const row = [0, 1, 2, 3].map(() => .84 + rnd() * .16);
        const off = [0, 1, 2, 3].map(() => Math.floor(rnd() * 64));
        solid(k, 0, w, h, (x, y) => {
          const b = y >> 3;
          if (y % 8 === 0) return g(.5);
          if ((x + off[b]) % 64 === 0) return g(.56);
          const s = Math.sin((x + off[b]) * .17 + Math.sin(y * 2.1 + b) * 2.4 + y * 1.9);
          return g(row[b] * (s > .72 ? .86 : s < -.8 ? 1.06 : 1) - (y % 8 === 7 ? .07 : 0));
        });
      })
    ),
    beam: tx(
      canvas(32, 32, (k, w, h) =>
        solid(k, 0, w, h, (x, y) => {
          const s = Math.sin(y * 1.15 + Math.sin(x * .196) * 1.3) + Math.sin(y * .52 + 1) * .5;
          return g(.9 + (s > .95 ? -.14 : s < -1 ? .1 : 0) + rnd() * .03);
        })
      )
    ),
    tile: tx(
      canvas(48, 48, (k, w, h) => {
        const t = Array.from({ length: 36 }, () => rnd());
        const line = hex('#b9c8d1');
        solid(k, 0, w, h, (x, y) => {
          const a = x % 8;
          const b = y % 8;
          const q = t[(x >> 3) + (y >> 3) * 6];
          if (a === 0 || b === 0) return line;
          const v = q > .93 ? -.07 : q < .12 ? .02 : -.02 * q;
          return [.955 + v, .975 + v, .985 + v * .7].map(
            c =>
              c + (a === 1 || b === 7 ? .03 : a === 7 || b === 1 ? -.045 : 0) + (a === 2 && b === 5 && q > .4 ? .05 : 0)
          );
        });
      })
    ),
    sign: tx(
      canvas(256, 64, k => {
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        const ink = (t, x, y, s, c) => {
          k.font = `bold ${s}px ${JP}`;
          k.fillStyle = c;
          k.fillText(t, x, y);
        };

        k.fillStyle = '#ffdf9c';
        k.fillRect(0, 0, 64, 64);
        k.fillStyle = '#f2b965';
        for (let y = 5; y < 64; y += 7) k.fillRect(0, y, 64, 1);
        ink('湯', 32, 33, 40, '#6b1f22');

        k.fillStyle = '#31449c';
        k.fillRect(64, 0, 64, 64);
        k.fillStyle = '#26367f';
        for (let y = 0; y < 64; y += 2) k.fillRect(64, y, 64, 1);
        ink('ゆ', 96, 32, 50, '#f3ecdc');

        k.fillStyle = '#a8332f';
        k.fillRect(128, 0, 64, 64);
        k.fillStyle = '#922a2a';
        for (let y = 0; y < 64; y += 2) k.fillRect(128, y, 64, 1);
        ink('ゆ', 160, 32, 50, '#f3ecdc');

        k.fillStyle = '#f4f7ff';
        k.fillRect(192, 0, 64, 64);
        ink('牛乳', 224, 33, 27, '#2c55b0');
      }),
      false
    )
  };
  const SG = i => [i / 4 + .004, (i + 1) / 4 - .004];

  /* ---------- light and shapes ---------- */
  const warm = [1, .74, .46];
  const lit = (p, n, ao = 1) => {
    let r0 = .62;
    let g0 = .72;
    let b0 = .79;
    for (const l of LAMPS) {
      const x = l.x - p[0];
      const y = l.y - p[1];
      const z = l.z - p[2];
      const r = Math.hypot(x, y, z) || 1;
      const f = .3 + .7 * Math.max(0, n ? (x * n[0] + y * n[1] + z * n[2]) / r : 1);
      const k = (.46 * f) / (1 + (r / 250) ** 2);
      r0 += warm[0] * k;
      g0 += warm[1] * k;
      b0 += warm[2] * k;
    }
    return [Math.min(1.08, r0) * ao, Math.min(1.08, g0) * ao, Math.min(1.08, b0) * ao];
  };

  const L = () => ({ wood: [], beam: [], tile: [], paint: [], sign: [], plain: [], glow: [] });
  const room = L();
  const put = (v, p, uv, c) => v.push(p[0], p[1], p[2], uv[0], uv[1], c[0], c[1], c[2], 0);
  const NO = [-999, -999];
  /* a flat piece from corner o along a and b, cut into nu by nv so the light can change across it. uv: [u0, v0, u1, v1] */
  function face(v, o, a, b, uv, tint = [1, 1, 1], nu = 1, nv = 1, ao) {
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n) || 1;
    n.forEach((q, i) => {
      n[i] = q / l;
    });

    const at = (i, j) => {
      const s = i / nu;
      const t = j / nv;
      const p = [0, 1, 2].map(q => o[q] + a[q] * s + b[q] * t);
      const k = lit(p, n, ao ? ao(p, s, t) : 1);
      return [p, uv ? [uv[0] + (uv[2] - uv[0]) * s, uv[1] + (uv[3] - uv[1]) * t] : NO, tint.map((q, i) => q * k[i])];
    };

    /* a corner is shared by up to four squares, so each is worked out once */
    const all = each((nu + 1) * (nv + 1), i => at(Math.floor(i / (nv + 1)), i % (nv + 1)));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const m0 = i * (nv + 1) + j;
        const q = [all[m0], all[m0 + nv + 1], all[m0 + nv + 2], all[m0 + 1]];
        for (const m of [0, 1, 2, 0, 2, 3]) put(v, ...q[m]);
      }
    }
  }
  /* a box seen from the front. s: units for one picture. along: which way the grain runs */
  function box(v, x0, y0, z0, x1, y1, z1, tint, s = 96, seg = 90, ao) {
    const w = x1 - x0;
    const d = y1 - y0;
    const h = z1 - z0;
    const up = h > Math.max(w, d);
    const N = q => Math.max(1, Math.round(q / seg));
    const U = (a, b) => (s ? (up ? [0, 0, b / s, a / s] : [0, 0, a / s, b / s]) : null);
    if (up && s) {
      face(v, [x1, y0, z0], [0, 0, h], [-w, 0, 0], [0, 0, h / s, w / s], tint, N(h), 1, ao);
      face(v, [x0, y0, z0], [0, 0, h], [0, d, 0], [0, 0, h / s, d / s], tint, N(h), 1, ao);
      face(v, [x1, y1, z0], [0, 0, h], [0, -d, 0], [0, 0, h / s, d / s], tint, N(h), 1, ao);
    } else {
      face(v, [x0, y0, z0], [w, 0, 0], [0, 0, h], U(w, h), tint, N(w), N(h), ao);
      face(v, [x0, y1, z0], [0, -d, 0], [0, 0, h], U(d, h), tint, N(d), N(h), ao);
      face(v, [x1, y0, z0], [0, d, 0], [0, 0, h], U(d, h), tint, N(d), N(h), ao);
    }
    face(v, [x0, y0, z1], [w, 0, 0], [0, d, 0], s && [0, 0, w / s, d / s], tint, N(w), N(d), ao);
  }
  /* something round: rings = [[z, radius], ...] from the bottom up, seen from outside */
  function round(v, x, y, rings, tint, o = {}) {
    const n = o.n || 10;
    const at = (i, [z, r]) => {
      const a = ((i + (o.off || 0)) / n) * 6.2832;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r * (o.sq || 1), z];
    };

    for (let j = 0; j + 1 < rings.length; j++) {
      for (let i = 0; i < n; i++) {
        const A = rings[j];
        const B = rings[j + 1];
        const q = [at(i, A), at(i + 1, A), at(i + 1, B), at(i, B)];
        const m = ((i + .5 + (o.off || 0)) / n) * 6.2832;
        const N = [Math.cos(m), Math.sin(m), (A[1] - B[1]) / (Math.abs(B[0] - A[0]) + .1)];
        const c = o.tint ? o.tint(i, j) : tint;
        const uv = o.uv ? o.uv(i, j) : [NO, NO, NO, NO];
        const lc = q.map(p => {
          const k = o.glow
            ? [1, 1, 1]
            : lit([p[0] + (o.at || [0])[0], p[1] + (o.at || [0, 0])[1], p[2] + (o.at || [0, 0, 0])[2]], N);
          return c.map((h, e) => h * k[e]);
        });
        for (const e of [0, 1, 2, 0, 2, 3]) put(v, q[e], uv[e], lc[e]);
      }
    }

    if (o.lid) {
      const r = rings[rings.length - 1];
      for (let i = 0; i < n; i++) {
        const z = o.lidZ ?? r[0];
        const k = o.glow ? [1, 1, 1] : lit([x + (o.at || [0])[0], y + (o.at || [0, 0])[1], z], [0, 0, 1]);
        for (const p of [[x, y, z], at(i, [z, r[1]]), at(i + 1, [z, r[1]])]) {
          put(
            v,
            p,
            NO,
            o.lid.map((h, e) => h * k[e])
          );
        }
      }
    }
  }
  const C = k => hex(k);
  const WOOD = C('#c98f5c');
  const PALE = C('#e2b27a');

  /* ---------- the room: white tile, 8 to a picture of 144 units ---------- */
  const X = 1500;
  const TS = 144;
  const WH = [1, 1, 1];
  const low = p => Math.min(1, .8 + p[2] / 420);
  const tiles = (x0, y0, z0, x1, y1, z1, ao) => box(room.tile, x0, y0, z0, x1, y1, z1, WH, TS, 72, ao);
  const wall = (x0, x1, z0, z1) =>
    face(
      room.tile,
      [x0, WALL, z0],
      [x1 - x0, 0, 0],
      [0, 0, z1 - z0],
      [x0 / TS, z0 / TS, x1 / TS, z1 / TS],
      WH,
      Math.ceil((x1 - x0) / 120),
      Math.ceil((z1 - z0) / 90),
      p => (p[2] > 480 ? 1 - (p[2] - 480) / 900 : 1)
    );

  wall(-X, X, 0, MZ[0]);
  wall(-X, MX[0], MZ[0], MZ[1]);
  wall(MX[1], X, MZ[0], MZ[1]);
  wall(-X, X, MZ[1], 900);

  face(
    room.paint,
    [MX[0], WALL - 4, MZ[0]],
    [MX[1] - MX[0], 0, 0],
    [0, 0, MZ[1] - MZ[0]],
    [0, 0, 1, 1],
    [1.55, 1.32, 1.14],
    16,
    5
  );
  // a rounded white edge around the painting
  for (const [a, b, c, d] of [
    [MX[0] - 9, MZ[0] - 9, MX[1] + 9, MZ[0]],
    [MX[0] - 9, MZ[1], MX[1] + 9, MZ[1] + 9],
    [MX[0] - 9, MZ[0], MX[0], MZ[1]],
    [MX[1], MZ[0], MX[1] + 9, MZ[1]]
  ]) {
    box(room.plain, a, WALL - 12, b, c, WALL, d, C('#dfe8ec'), 0, 120);
  }
  face(
    room.tile,
    [-X, WALL, 900],
    [2 * X, 0, 0],
    [0, -WALL - 3600, 0],
    [0, 0, (2 * X) / TS, (WALL + 3600) / TS],
    [.8, .84, .88],
    12,
    28
  );
  for (const s of [-1, 1]) {
    face(room.tile, [s * X, -3600, 0], [0, 0, 900], [0, WALL + 3600, 0], [0, 0, 900 / TS, (WALL + 3600) / TS], WH, 5, 27);
  }
  /* the pool */
  tiles(-X, RIM[0], 0, X, RIM[1], 36, p => (p[2] < 30 ? .8 + p[2] / 170 : 1.04));
  face(room.tile, [-X, RIM[1], 36], [2 * X, 0, 0], [0, 0, -20], [0, 0, (2 * X) / TS, .14], [.75, .85, .88], 20);
  box(room.plain, -X, RIM[0] - 4, 33, X, RIM[0] + 3, 39, C('#eef4f6'), 0, 120);
  /* pillars */
  for (const x of [-985, -372, 372, 985]) {
    tiles(x - 27, 152, 0, x + 27, 206, 900, low);
    tiles(x - 36, 143, 0, x + 36, 215, 36, low);
  }
  /* where the hot water comes in: a tiled block with a steel lip */
  const SP = 250;
  tiles(SP - 72, 628, 0, SP + 72, WALL, 108);
  tiles(SP - 36, 640, 108, SP + 36, WALL, 144);
  box(room.plain, SP - 22, 560, 112, SP + 22, 642, 117, C('#c9d6de'), 0);
  for (const s of [-1, 1]) {
    box(room.plain, SP + s * 24 - 2, 558, 112, SP + s * 24 + 2, 642, 124, C('#aebfca'), 0);
  }

  /* ---------- things people left around ---------- */
  const staves = i => (i % 2 ? PALE : mixc(PALE, WOOD, .45));
  const hoop = C('#6f452f');

  const bucket = (v, x, y, z, s = 1, o = {}) => {
    round(
      v,
      x,
      y,
      [
        [z, 20 * s],
        [z + 8 * s, 21 * s]
      ],
      PALE,
      { n: 12, tint: staves, ...o }
    );
    round(
      v,
      x,
      y,
      [
        [z + 8 * s, 21.8 * s],
        [z + 12 * s, 22.2 * s]
      ],
      hoop,
      { n: 12, ...o }
    );
    round(
      v,
      x,
      y,
      [
        [z + 12 * s, 21.6 * s],
        [z + 24 * s, 23 * s]
      ],
      PALE,
      { n: 12, tint: staves, ...o }
    );
    round(
      v,
      x,
      y,
      [
        [z + 24 * s, 23.8 * s],
        [z + 28 * s, 24 * s]
      ],
      hoop,
      { n: 12, ...o }
    );
    round(
      v,
      x,
      y,
      [
        [z + 28 * s, 23.4 * s],
        [z + 33 * s, 24 * s]
      ],
      PALE,
      { n: 12, tint: staves, lid: o.full || C('#8a5f42'), lidZ: z + (o.full ? 26 : 20) * s, ...o }
    );
  };

  for (const [x, z] of [[-582, 0], [-532, 0], [-482, 0], [-557, 33], [-507, 33], [-532, 66]]) {
    bucket(room.plain, x + 4, 116, z, 1, { off: x });
  }
  bucket(room.plain, -640, 70, 0, 1.1);

  const stool = (x, y) => {
    box(room.beam, x - 24, y - 14, 18, x + 24, y + 14, 24, PALE, 64);
    box(room.beam, x - 20, y - 12, 0, x - 14, y + 12, 18, WOOD, 64);
    box(room.beam, x + 14, y - 12, 0, x + 20, y + 12, 18, WOOD, 64);
  };
  for (const [x, z] of [[522, 0], [572, 0], [622, 0], [547, 33], [597, 33], [572, 66]]) {
    bucket(room.plain, x, 116, z, 1, { off: x });
  }
  stool(700, 100);
  stool(-690, 108);

  for (const [x, c] of [[-120, '#f4efe6'], [92, '#f4efe6'], [520, '#dfe6f5']]) {
    box(room.plain, x - 24, 160, 42, x + 24, 184, 49, C(c), 0);
    box(room.plain, x - 22, 161, 49, x + 22, 183, 56, C(c), 0);
    box(room.plain, x + 6, 159, 42.5, x + 11, 160, 55, C('#4a62c0'), 0);
  }
  /* the milk fridge, and the lucky cat on top of it */
  const FX = -178,
    FY = 118;
  box(room.plain, FX - 38, FY - 26, 0, FX + 38, FY + 30, 8, C('#3a3f63'), 0);
  box(room.plain, FX - 40, FY - 28, 8, FX + 40, FY + 30, 138, C('#d7dcec'), 0);
  face(room.sign, [FX - 38, FY - 29, 112], [76, 0, 0], [0, 0, 24], [SG(3)[0], .28, SG(3)[1], .72], [1.2, 1.2, 1.2]);
  const bright = (o, a, b, c) => {
    const p = [o, o.map((v, i) => v + a[i]), o.map((v, i) => v + a[i] + b[i]), o.map((v, i) => v + b[i])];
    for (const m of [0, 1, 2, 0, 2, 3]) put(room.glow, p[m], NO, c);
  };

  bright([FX - 33, FY - 28.6, 16], [66, 0, 0], [0, 0, 90], C('#bfe4ff'));
  for (let r = 0; r < 3; r++) {
    const z = 19 + r * 30;
    bright([FX - 33, FY - 29, z - 3], [66, 0, 0], [0, 0, 3], C('#7f8fb8'));
    for (let i = 0; i < 6; i++) {
      const x = FX - 30 + i * 10.4;
      const c = [['#ffffff', '#3f6fe0'], ['#c99063', '#7a4a2e'], ['#ffd3de', '#d9486a']][(i + r) % 3].map(C);
      bright([x, FY - 29.4, z], [7.4, 0, 0], [0, 0, 15], c[0]);
      bright([x + 1.6, FY - 29.4, z + 15], [4.2, 0, 0], [0, 0, 5], c[0]);
      bright([x + 1.2, FY - 29.6, z + 19], [5, 0, 0], [0, 0, 3.4], c[1]);
    }
  }

  bright([FX - 33, FY - 29.8, 16], [5, 0, 0], [0, 0, 90], [.95, 1, 1]);
  box(room.plain, FX + 33, FY - 32, 50, FX + 36, FY - 28, 84, C('#8088a8'), 0);

  const cat = room.plain;
  const W1 = C('#f6f1ea');
  round(cat, FX - 8, FY, [[138, 15], [150, 18], [162, 13]], W1, { n: 8 });
  round(cat, FX - 8, FY - 2, [[160, 10], [168, 16], [178, 16], [185, 10]], W1, { n: 8, lid: W1 });
  for (const s of [-1, 1]) round(cat, FX - 8 + s * 9, FY - 1, [[182, 5], [193, .4]], W1, { n: 4 });

  box(cat, FX - 20, FY - 15, 160, FX + 4, FY - 8, 163.5, C('#c8352e'), 0);
  box(cat, FX - 11, FY - 19, 155, FX - 5, FY - 14, 161, C('#ffc23a'), 0);
  for (const s of [-1, 1]) {
    box(cat, FX - 8 + s * 6 - 1.6, FY - 18.6, 174, FX - 8 + s * 6 + 1.6, FY - 17, 177, C('#2a2030'), 0);
  }
  box(cat, FX - 9.2, FY - 19, 170.5, FX - 6.8, FY - 17, 172.5, C('#e77b7b'), 0);

  const layers = (l, size) => [{ v: l.wood, tex: PIC.wood }, { v: l.beam, tex: PIC.beam }, { v: l.tile, tex: PIC.tile }, { v: l.paint, tex: PIC.paint }, { v: l.sign, tex: PIC.sign }, { v: l.plain }, { v: l.glow, glow: true }];

  const mainRoom = R.mesh(layers(room));
  out.flip.push({ model: mainRoom });
  out.parts.push({ model: mainRoom });

  /* ---------- things that move ---------- */
  const mk = f => {
    const l = L();
    f(l);
    return R.mesh(layers(l));
  };
  const M = out.move;

  const paw = mk(l => {
    round(l.plain, 0, 0, [[0, 4.6], [17, 5], [23, 3]], W1, { n: 6, lid: W1, at: [FX, FY, 160] });
  });
  M.push((T, items) =>
    items.push({
      model: paw,
      x: FX + 9,
      y: FY - 8,
      z: 160,
      roll: .25 + .42 * Math.max(0, Math.sin(T * 2.2)),
      both: 1
    })
  );
  const lamp = mk(l => {
    const prof = [[-84, 15], [-78, 27], [-62, 36], [-42, 38], [-22, 36], [-6, 27], [0, 15]];
    const n = 12;
    round(l.sign, 0, 0, prof, [1, 1, 1], {
      n,
      glow: 1,
      uv: (i, j) => {
        const u = [SG(0)[0], SG(0)[1]];
        const a = (i % (n / 2)) / (n / 2);
        const b = a + 1 / (n / 2);
        const U = q => u[0] + (u[1] - u[0]) * (1 - (1 - q));
        const z = q => 1 - (prof[q][0] + 84) / 84;
        const Y = q => 1 - z(q);
        return [
          [U(a), Y(j)],
          [U(b), Y(j)],
          [U(b), Y(j + 1)],
          [U(a), Y(j + 1)]
        ];
      }
    });

    round(l.plain, 0, 0, [[-92, 15.5], [-83, 15.5]], C('#2a1d28'), { n: 10, at: [0, 205, 300] });
    round(l.plain, 0, 0, [[-1, 15.5], [7, 15.5]], C('#2a1d28'), { n: 10, lid: C('#3a2a34'), at: [0, 205, 380] });
    box(l.plain, -1.2, -1.2, 6, 1.2, 1.2, 540, C('#2a1d28'), 0);
    box(l.plain, -2, -2, -112, 2, 2, -92, C('#c8352e'), 0);
  });
  LAMPS.forEach((p, i) =>
    M.push((T, items) =>
      items.push({
        model: lamp,
        x: p.x,
        y: p.y,
        z: p.z + 42,
        roll: Math.sin(T * .9 + i * 1.7) * .035,
        face: Math.sin(T * .6 + i) * .05,
        both: 1
      })
    )
  );
  /* floating in the water */
  const yuzu = mk(l => {
    round(l.plain, 0, 0, [[-8, 5], [-3, 10], [3, 10], [8, 5]], C('#ffcf3f'), {
      n: 8,
      lid: C('#ffe27a'),
      at: [0, 260, 24]
    });
    box(l.plain, -1, -1, 8, 1, 1, 12, C('#4c7a3c'), 0);
  });
  const duck = mk(l => {
    const Y = C('#ffd43a');
    const a = { n: 8, at: [0, 260, 24] };
    round(l.plain, 0, 0, [[-6, 10], [0, 17], [8, 16], [13, 8]], Y, { ...a, lid: Y, sq: .78 });
    round(l.plain, 9, 0, [[10, 6], [17, 10.5], [25, 10], [30, 5]], Y, { ...a, lid: Y });
    box(l.plain, 17, -4, 16, 25, 4, 20, C('#ff8a24'), 0);
    box(l.plain, 12, -10, 20, 15, -9, 24, C('#2a2030'), 0);
  });
  const tub = mk(l => bucket(l.plain, 0, 0, -12, 1.15, { full: C('#f4efe6'), at: [0, 280, 24] }));

  const float = (m, x, y, s, k) =>
    M.push((T, items) => {
      const t = T;
      items.push({
        model: m,
        x: x + Math.sin(t * .13 + k) * 26,
        y: y + Math.cos(t * .11 + k * 2) * 14,
        z: WATER + Math.sin(t * 1.5 + k) * 2.2,
        roll: Math.sin(t * 1.2 + k) * .07,
        face: k + Math.sin(t * .1 + k) * .6,
        scale: s
      });
    });

  [[-250, 250], [-160, 330], [-70, 236], [40, 300], [96, 238], [170, 350], [330, 260], [420, 320], [-420, 280], [-330, 400], [540, 250], [-560, 250], [10, 420]].forEach(([x, y], i) =>
    float(yuzu, x, y, .95 + (i % 3) * .12, i * 1.9)
  );
  float(duck, 118, 280, 1.25, 2.6);
  float(duck, -310, 250, 1, 5);
  float(tub, -120, 258, 1, 1.1);
  float(tub, 460, 280, 1, 4);

  /* ---------- water, the wet floor and the steam ---------- */
  const N = 64;
  const nd = new Uint8Array(N * N);
  const base = Array.from({ length: 4 }, (_, o) => {
    const s = 8 << o > 64 ? 64 : 8 << o;
    return { s, v: Array.from({ length: s * s }, () => rnd()) };
  });

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let q = 0,
        a = .55,
        t = 0;
      for (const b of base) {
        const u = (x / N) * b.s;
        const w = (y / N) * b.s;
        const i = Math.floor(u);
        const j = Math.floor(w);
        const f = u - i;
        const e = w - j;
        const F = f * f * (3 - 2 * f);
        const E = e * e * (3 - 2 * e);
        const V = (m, n) => b.v[(n % b.s) * b.s + (m % b.s)];
        q += a * ((V(i, j) * (1 - F) + V(i + 1, j) * F) * (1 - E) + (V(i, j + 1) * (1 - F) + V(i + 1, j + 1) * F) * E);
        t += a;
        a *= .5;
      }
      nd[y * N + x] = (q / t) * 255;
    }
  }

  const noise = new T.DataTexture(nd, N, N, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;

  const U = {
    time: { value: 0 },
    noise: { value: noise },
    paint: { value: PIC.paint },
    box: { value: new T.Vector4(MX[0], MZ[0], MX[1] - MX[0], MZ[1] - MZ[0]) },
    dim: { value: 1 },
    haze: { value: new T.Vector3(.5, .45, .5) }
  };
  const VS =
    'varying vec3 vP; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

  const flatGeo = (x0, x1, y0, y1, z) => {
    const q = new T.PlaneGeometry(x1 - x0, y1 - y0);
    q.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
    return q;
  };
  const up = (x0, x1, z0, z1, y) => {
    const q = new T.PlaneGeometry(x1 - x0, z1 - z0);
    q.rotateX(Math.PI / 2);
    q.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    return q;
  };

  const water = new T.ShaderMaterial({
    uniforms: U,
    side: T.DoubleSide,
    vertexShader: VS,
    fragmentShader: `uniform float time, dim; uniform sampler2D noise, paint; uniform vec4 box; uniform vec3 haze; varying vec3 vP;
    float n(vec2 p) { return texture2D(noise, p).r; }
    void main() { vec2 q = floor(vP.xy / vec2(5., 4.)) * vec2(5., 4.); float a = n(q / vec2(420., 190.) + time * vec2(.012, .02)), b = n(q / vec2(230., 120.) - time * vec2(.02, .013)), w = a - b;
      vec3 d = normalize(vP - cameraPosition), r = normalize(vec3(d.x + w * .22, d.y, -d.z + w * .16)); vec3 h = vP + r * ((${WALL}. - vP.y) / max(.05, r.y)); vec2 u = (h.xz - box.xy) / box.zw;
      vec3 c = vec3(.66, .74, .78); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) c = texture2D(paint, u).rgb * .8; else if (u.y <= 0.) c = vec3(.62, .72, .76);
      vec3 deep = mix(vec3(.20, .50, .54), vec3(.42, .70, .70), smoothstep(.35, .7, a)); float f = .30 + .42 * pow(1. - abs(d.z), 4.); c = mix(deep, c, f);
      float line = smoothstep(.035, .0, abs(w - .03)) * smoothstep(.42, .6, b); c += vec3(.95, .80, .62) * line * .34;
      for (int i = -1; i < 2; i++) { float x = (vP.x - float(i) * 206. - d.x / d.y * (vP.y - 205.) * .12) / (20. + abs(w) * 220.); c += vec3(1., .55, .22) * exp(-x * x) * smoothstep(520., 190., vP.y) * (.05 + .12 * smoothstep(.02, .0, abs(w))); }
      c = mix(c, haze, smoothstep(240., 760., vP.y) * .55); gl_FragColor = vec4(c * dim, 1.);
      #include <colorspace_fragment>
    }`
  });
  const pour = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: VS, fragmentShader: `uniform float time, dim; uniform sampler2D noise; varying vec3 vP; varying vec2 vU; void main() { float s = texture2D(noise, vec2(floor(vU.x * 9.) / 9. * .7, floor(vU.y * 24.) / 24. * .35 + time * 1.15)).r, e = abs(vU.x - .5) * 2.; if (e > .82 + (s - .5) * .5) discard; gl_FragColor = vec4(mix(vec3(.45, .68, .74), vec3(1.), smoothstep(.45, .62, s)) * dim, .8);
      #include <colorspace_fragment>
    }` });
  /* sheets of steam standing one behind the other: thick where it leaves the water, thin and torn higher up */
  const steam = (y, z0, z1, o) => {
    const mt = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        ...U,
        k: { value: new T.Vector4(o.a, o.s, o.rise, o.drift) },
        at: { value: new T.Vector4(z0, z1, o.seed, o.low || 0) }
      },
      vertexShader: VS,
      fragmentShader: `uniform float time, dim; uniform sampler2D noise; uniform vec4 k, at; uniform vec3 haze; varying vec3 vP;
      void main() { vec2 q = floor(vP.xz / 4.) * 4.; float h = clamp((q.y - at.x) / (at.y - at.x), 0., 1.); vec2 p = vec2(q.x * .62, q.y * .8) / (430. * k.y) + at.z;
        float b = texture2D(noise, p * .55 + time * vec2(k.w * .6, -k.z * .5)).r, a = texture2D(noise, p + (b - .5) * .34 + time * vec2(k.w, -k.z)).r, v = a * .62 + b * .38;
        float m = smoothstep(.30 + h * .30, .74 + h * .12, v + (1. - h) * .20) * (1. - smoothstep(.45, 1., h)) * smoothstep(0., .05 + at.w, h);
        float e = floor(m * k.x * 30. + .5) / 30.; if (e <= .01) discard; float l = exp(-pow((q.y - 350.) / 190., 2.)); gl_FragColor = vec4(mix(haze, vec3(1., .93, .84) * dim, .18 + l * .34) * mix(.90, 1.05, v), min(e, .85));
        #include <colorspace_fragment>
      }`
    });
    return R.single(up(-X, X, z0, z1, y), mt, o.order);
  };
  /* a bank of fog as tall as a person and more. Thick and thin parts drift past, so whoever is behind it comes and goes */
  const bank = (y, z1, o) => {
    const mt = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { ...U, k: { value: new T.Vector4(o.a, o.speed, o.seed, o.thin) }, top: { value: z1 } },
      vertexShader: VS,
      fragmentShader: `uniform float time, dim, top; uniform sampler2D noise; uniform vec4 k; uniform vec3 haze; varying vec3 vP;
      void main() { vec2 q = floor(vP.xz / 3.) * 3.; q.y = abs(q.y); float h = clamp(q.y / top, 0., 1.), big = texture2D(noise, vec2(q.x / 2500. + k.z + time * k.y, q.y / 4200. + k.z * 3. + time * .0035)).r, c = smoothstep(.40, .58, big);
        vec2 p = q / vec2(760., 560.) + k.z; float b = texture2D(noise, p * .6 + time * vec2(k.y * .9, -.010)).r, a = texture2D(noise, p * 1.5 + (b - .5) * .5 + time * vec2(k.y * 1.7, -.022)).r, v = b * .6 + a * .4;
        float m = mix(k.w, 1., c) * smoothstep(.16, .62, v + c * .22) * (1. - smoothstep(.50, 1., h + (a - .5) * .5)) * smoothstep(0., .10, h + .03) * mix(1., .5, smoothstep(50., 170., q.y));
        float e = floor(m * k.x * 40. + .5) / 40.; if (e <= .01) discard; gl_FragColor = vec4(mix(haze, vec3(1., .92, .80) * dim, .16 + .34 * v * smoothstep(60., 330., vP.z)), min(e, .95));
        #include <colorspace_fragment>
      }`
    });
    return R.single(up(-X, X, o.under ? -z1 : 0, o.under ? 0 : z1, y), mt, o.order);
  };

  const floorPic = canvas(96, 96, (k, w, h) => {
    const t = Array.from({ length: 36 }, () => rnd());
    dots(k, w, h, (x, y) => {
      const a = x % 16;
      const b = y % 16;
      const q = t[(x >> 4) + (y >> 4) * 6];
      if (a === 0 || b === 0) return 'rgba(150,172,186,.86)';
      const c = [226, 236, 240].map(v =>
        Math.round(v * (1 - (q > .9 ? .07 : q * .03) + (a === 1 || b === 15 ? .03 : 0)))
      );
      return `rgba(${c.map(v => Math.min(255, v)).join()},${(.62 + q * .12).toFixed(2)})`;
    });
  });

  const ft = tx(floorPic);
  const fv = [];
  face(
    fv,
    [-X, RIM[0] - 3750, 0],
    [2 * X, 0, 0],
    [0, 3750, 0],
    [0, 0, (2 * X) / 208, 3750 / 208],
    [1, 1, 1],
    60,
    85,
    p => 1 - .16 * Math.max(0, (p[1] - 95) / 55)
  );
  const fg = new T.BufferGeometry();
  const n = fv.length / 9;
  const P = new Float32Array(n * 3);
  const UV = new Float32Array(n * 2);
  const CO = new Float32Array(n * 3);
  const tc = new T.Color();
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    P.set([fv[o], fv[o + 1], fv[o + 2]], i * 3);
    UV.set([fv[o + 3], fv[o + 4]], i * 2);
    tc.setRGB(fv[o + 5], fv[o + 6], fv[o + 7], T.SRGBColorSpace);
    CO.set([tc.r, tc.g, tc.b], i * 3);
  }
  fg.setAttribute('position', new T.BufferAttribute(P, 3));
  fg.setAttribute('uv', new T.BufferAttribute(UV, 2));
  fg.setAttribute('color', new T.BufferAttribute(CO, 3));

  out.parts.push(
    {
      model: R.single(
        fg,
        R.mooded(new T.MeshBasicMaterial({ map: ft, vertexColors: true, transparent: true, side: T.DoubleSide }), 1),
        -3
      )
    },
    { model: R.single(flatGeo(-X, X, RIM[1], WALL, WATER), water, -2) },
    { model: R.single(up(SP - 18, SP + 18, WATER, 122, 559), pour, -1) }
  );
  /* soft light around the lanterns, the fridge, and light falling in from the windows */
  const glow = (x, y, z, w, h, c) => {
    const G = Geo();
    G.quad(
      [x - w, y, z - h],
      [x + w, y, z - h],
      [x + w, y, z + h],
      [x - w, y, z + h],
      hex(c),
      0,
      [[0, 0], [1, 0], [1, 1], [0, 1]]
    );
    return G.v;
  };

  out.parts.push({
    model: R.mesh([
      {
        v: [
          ...LAMPS.flatMap(p => [
            ...glow(p.x, 203, p.z, 190, 170, '#5a3716'),
            ...glow(p.x, 160, p.z, 80, 86, '#5e3a18')
          ]),
          ...glow(FX, FY - 34, 62, 110, 110, '#14283c')
        ],
        tex: pool,
        add: true
      }
    ])
  });
  for (const [y, a, b, o] of [[640, WATER, 520, { a: .30, s: 1.6, rise: .026, drift: .010, seed: .1, order: 6 }], [480, WATER, 350, { a: .44, s: 1.2, rise: .034, drift: -.012, seed: .37, order: 7 }], [330, WATER, 280, { a: .62, s: .95, rise: .046, drift: .014, seed: .62, order: 8 }], [226, WATER, 260, { a: .70, s: .8, rise: .056, drift: -.010, seed: .83, order: 9 }], [-262, 0, 110, { a: .80, s: .95, rise: .014, drift: -.030, seed: .55, order: 14, low: .4 }], [-420, -10, 130, { a: .66, s: 1.3, rise: .010, drift: .026, seed: .9, order: 15, low: .5 }]]) {
    out.parts.push({ model: steam(y, a, b, o), extra: o.order === 6 || o.order === 8 || o.order === 15 });
  }
  for (const [y, z, o] of [[132, 330, { a: .55, speed: .0065, seed: .17, thin: .25, order: 10 }], [-96, 400, { a: .84, speed: -.0115, seed: .44, thin: .04, order: 11 }], [-96, 400, { a: .84, speed: -.0115, seed: .44, thin: .04, order: -5, under: 1 }], [-122, 380, { a: .82, speed: .0150, seed: .71, thin: .03, order: 12 }], [-122, 380, { a: .82, speed: .0150, seed: .71, thin: .03, order: -4, under: 1 }], [-262, 360, { a: .26, speed: -.0150, seed: .93, thin: 0, order: 13 }]]) {
    out.parts.push({ model: bank(y, z, o) });
  }

  out.frame = (t, dim, haze) => {
    U.time.value = t;
    U.dim.value = dim;
    U.haze.value.set(...haze);
  };
  /* everything to draw this time. people: the characters, they get a reflection too */
  out.thin = false; // fewer sheets of steam, for a slow computer

  out.items = (t, people) => {
    const it = out.parts.filter(p => !(out.thin && p.extra)).map(p => ({ model: p.model }));
    const mv = [];
    for (const f of M) f(t, mv);
    it.push({ model: mainRoom, flip: true });
    for (const q of [...mv, ...people]) {
      it.push(q);
      if (q.both || people.includes(q)) it.push({ ...q, flip: true, ink: null, tips: null });
    }
    return it;
  };

  return out;
}

root.Bath = { build };
})(window);
