'use strict';
/*
  Cuts the parts of an effect out of paintings on a black background, in full colour, and turns them so their front points up.

  node tools/fx-cut.js              everything in tools/fx-cut.json
  node tools/fx-cut.js sky_blade    only that part

  Every part in fx-cut.json has a name, which becomes public/fx/tex/<name>.png, and:
  from          the picture, in people/Omie/designs
  nose, tail    the front and the back of the part, in pixels of the picture
  side          how many pixels to keep on each side of the line between them
  out           width and height of the saved picture. Only 64, 128, 256 and so on: the game can make no other size smooth. Not smaller than the part is in the painting
  solid         true for a thing with a bright outline: its dark inside stays, the outline is the hard edge, and the glow around it becomes thin light. Without it everything dark is see-through, for light and clouds
  open          [from, to] for a solid thing without a back: between these shares of its length the solid inside fades out
  rim           how bright the outline is where it is darkest, 0 to 1 (0.22)
  mask          the name for a second picture, only of the inside without the outline, so something can flow in there
  tile          true for a picture that repeats along its length: mirrored once, nothing see-through
  thick         how much body light and clouds get, so they keep their colour on a bright street (1.6)
  round         true to fade out toward the edges of the picture, for something that is cut off there
  Needs ffmpeg.
*/
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), PARTS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fx-cut.json'), 'utf8'));
const run = (tool, args, input) => execFileSync(tool, ['-v', 'error', ...args], { input, maxBuffer: 1 << 30 });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const opened = {};
function open(file) {
  if (opened[file]) return opened[file];
  const full = path.join(ROOT, 'people/Omie/designs', file);
  const [W, H] = String(run('ffprobe', ['-show_entries', 'stream=width,height', '-of', 'csv=p=0', full])).trim().split(',').map(Number);
  return opened[file] = { W, H, px: run('ffmpeg', ['-i', full, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']) };
}

function cut(name, o) {
  const { W, H, px } = open(o.from), [nx, ny] = o.nose, [tx, ty] = o.tail, long = Math.hypot(tx - nx, ty - ny), ax = (tx - nx) / long, ay = (ty - ny) / long;
  const ahead = o.ahead ?? 10, [w, high] = o.out, h = o.tile ? high / 2 : high, sx = o.side * 2 / w, sy = (long + ahead * 2) / h, rgb = new Float32Array(w * h * 3), top = new Float32Array(w * h), lum = new Float32Array(w * h);
  const at = (x, y, c) => x < 0 || y < 0 || x >= W || y >= H ? 0 : px[(y * W + x) * 3 + c];
  const n = Math.max(1, Math.ceil(Math.max(sx, sy))); // look at several spots when the picture gets smaller
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (y + (j + .5) / n) * sy - ahead, v = (x + (i + .5) / n) * sx - o.side, fx = nx + ax * u - ay * v, fy = ny + ay * u + ax * v, x0 = Math.floor(fx), y0 = Math.floor(fy), a = fx - x0, b = fy - y0;
    for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] += ((at(x0, y0, c) * (1 - a) + at(x0 + 1, y0, c) * a) * (1 - b) + (at(x0, y0 + 1, c) * (1 - a) + at(x0 + 1, y0 + 1, c) * a) * b) / n / n;
  }
  for (let i = 0; i < w * h; i++) { top[i] = Math.max(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]) / 255; lum[i] = (rgb[i * 3] + rgb[i * 3 + 1] + rgb[i * 3 + 2]) / 765; }

  /* where the outline is: coming from outside, the first bright ridge. The edge is where it gets more than half as bright */
  const least = o.rim ?? .22, rows = [], body = y => o.open ? smooth(o.open[1], o.open[0], y / h) : 1;
  if (o.solid) for (let y = 0; y < h; y++) {
    const from = dir => {
      let best = 0, x = dir > 0 ? 0 : w - 1, stop = w;
      for (let k = 0; k < w; k++, x += dir) { const v = lum[y * w + x]; if (v > best) { best = v; stop = k; } else if (best > least && k > stop + 2) break; }
      if (best <= least) return null;
      x = dir > 0 ? 0 : w - 1;
      let was = 0;
      for (let k = 0; k < w; k++, x += dir) { const v = lum[y * w + x]; if (v >= best * .62) return x - dir * (v - best * .62) / Math.max(.001, v - was); was = v; }
      return null;
    };
    const a = from(1), b = from(-1);
    rows.push(a === null || b === null || b - a < 1 ? null : [a, b]);
  }
  const middle = (y, k) => { const q = rows.slice(Math.max(0, y - 9), y + 10).filter(Boolean).map(e => e[k]).sort((m, n) => m - n); return q.length > 2 ? q[q.length >> 1] : null; }; // one odd row cannot make a step
  const ends = rows.map((_, y) => rows[y] ? [middle(y, 0), middle(y, 1)] : [null, null]);

  if (o.solid && !o.open) { // a closed shape without dents: a tight band around all the edges found, from the nose to the tail
    const first = Math.round(ahead / sy), last = Math.round((long + ahead) / sy), mid = (w - 1) / 2;
    for (const k of [0, 1]) {
      const sign = k ? 1 : -1, band = [];
      for (let y = first; y <= last; y++) {
        const v = y === first || y === last ? 0 : rows[y] && y > first + 4 && y < last - 4 ? (rows[y][k] - mid) * sign : null;
        if (v === null) continue;
        while (band.length > 1) { const [a, b] = band.slice(-2); if ((b[1] - a[1]) * (y - b[0]) <= (v - b[1]) * (b[0] - a[0])) band.pop(); else break; }
        band.push([y, v]);
      }
      for (let i = 1; i < band.length; i++) for (let y = band[i - 1][0]; y <= band[i][0]; y++) ends[y][k] = mid + sign * (band[i - 1][1] + (band[i][1] - band[i - 1][1]) * (y - band[i - 1][0]) / (band[i][0] - band[i - 1][0]));
    }
    ends.forEach((e, y) => { if (y < first || y > last) e[0] = e[1] = null; });
  }

  const out = Buffer.alloc(w * high * 4), mask = Buffer.alloc(w * high * 4, 255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, rim = Math.min(x + .5, w - x - .5) / w, end = Math.min(y + .5, h - y - .5) / w;
    let a = 1 - (1 - Math.min(1, Math.max(0, top[i] - .02))) ** (o.thick ?? 1.6), full = a, inner = 0;
    if (o.solid) {
      const [l, r] = ends[y], far = l === null ? -9 : Math.min(x - l, r - x), k = body(y), inside = Math.min(1, Math.max(0, far + .5));
      a = top[i] ** 1.5 * .5 * k + a * (1 - k); // around the outline only thin light
      full = Math.max(inside * k, inside * a, (1 - inside) * a);
      inner = smooth(w * .035, w * .1, far) * k;
    }
    const soft = smooth(0, .06, rim) * smooth(0, .06, end) * (o.round ? smooth(1, .72, Math.hypot(x / w * 2 - 1, y / h * 2 - 1)) : 1);
    full = o.tile ? 1 : full * soft;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = full < .004 ? 0 : Math.min(255, rgb[i * 3 + c] / Math.max(Math.min(1, full), top[i], .02) + inner * [10, 14, 46][c] * (1 - top[i]));
    out[i * 4 + 3] = Math.round(full * 255);
    mask[i * 4 + 3] = Math.round(inner * 255);
    if (o.tile) for (let c = 0; c < 4; c++) out[((high - 1 - y) * w + x) * 4 + c] = out[i * 4 + c];
  }
  const save = (to, data) => run('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${high}`, '-i', '-', path.join(ROOT, 'public/fx/tex', to + '.png')], data);
  save(name, out);
  if (o.mask) save(o.mask, mask);
  console.log(`${name}: ${w} by ${high}, its shape is 1 by ${((long + ahead * 2) / o.side / 2).toFixed(2)}`);
}
const only = process.argv.slice(2);
for (const name in PARTS) if (!only.length || only.includes(name)) cut(name, PARTS[name]);
