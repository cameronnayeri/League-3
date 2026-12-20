'use strict';
/*
  Cuts the parts of an effect out of paintings on a black background, in full colour, and turns them so their front points up.

  node tools/fx-cut.js              everything in tools/fx-cut.json
  node tools/fx-cut.js sky_blade    only that part

  Every part in fx-cut.json has a name, which becomes public/fx/tex/<name>.png, and:
  from          the picture, in people/Omie/designs
  nose, tail    the front and the back of the part, in pixels of the picture
  side          how many pixels to keep on each side of the line between them
  out           width of the saved picture
  solid         true for a thing with a closed outline: its dark inside stays, only the black around it goes. Without it everything dark is see-through, for light and clouds
  open, start   this share of it fades out at the back, or at the front (0 to 1)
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
  const ahead = o.ahead ?? 10, w = o.out, step = o.side * 2 / w, h = Math.round((long + ahead * 2) / step), rgb = new Float32Array(w * h * 3), top = new Float32Array(w * h);
  const at = (x, y, c) => x < 0 || y < 0 || x >= W || y >= H ? 0 : px[(y * W + x) * 3 + c];
  const n = Math.max(1, Math.ceil(step)); // look at several spots when the picture gets smaller
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (y + (j + .5) / n) * step - ahead, v = (x + (i + .5) / n) * step - o.side, fx = nx + ax * u - ay * v, fy = ny + ay * u + ax * v, x0 = Math.floor(fx), y0 = Math.floor(fy), a = fx - x0, b = fy - y0;
    for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] += ((at(x0, y0, c) * (1 - a) + at(x0 + 1, y0, c) * a) * (1 - b) + (at(x0, y0 + 1, c) * (1 - a) + at(x0 + 1, y0 + 1, c) * a) * b) / n / n;
  }
  for (let i = 0; i < w * h; i++) top[i] = Math.max(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]) / 255;

  const inside = new Float32Array(w * h), rows = [];
  if (o.solid) for (let y = 0; y < h; y++) { // between the first and the last bright spot of each row
    let a = 0, b = w - 1;
    while (a < w && top[y * w + a] < .3) a++;
    while (b > a && top[y * w + b] < .3) b--;
    rows.push([a, b]);
  }
  const middle = (y, k) => { const q = rows.slice(Math.max(0, y - 6), y + 7).map(e => e[k]).sort((m, n) => m - n); return q[q.length >> 1]; }; // one odd row cannot make a step
  rows.forEach((_, y) => { for (let x = middle(y, 0); x <= middle(y, 1); x++) inside[y * w + x] = o.open ? smooth(1, 1 - o.open, y / h) : 1; });
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, rim = Math.min(x + .5, w - x - .5) / w, end = Math.min(y + .5, h - y - .5) / w;
    let a = 1 - (1 - Math.min(1, Math.max(0, top[i] - .02))) ** (o.thick ?? 1.6);
    a *= smooth(0, .06, rim) * smooth(0, .06, end);
    if (o.round) a *= smooth(1, .72, Math.hypot(x / w * 2 - 1, y / h * 2 - 1));
    if (o.open) a *= smooth(1, 1 - o.open, y / h);
    if (o.start) a *= smooth(0, o.start, y / h);
    const full = Math.max(a, inside[i]);
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.min(255, full > .004 ? rgb[i * 3 + c] / Math.max(full, top[i]) + inside[i] * [10, 14, 46][c] * (1 - top[i]) : 0);
    out[i * 4 + 3] = Math.round(full * 255);
  }
  run('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', path.join(ROOT, 'public/fx/tex', name + '.png')], out);
  console.log(`${name}: ${w} by ${h}`);
}
const only = process.argv.slice(2);
for (const name in PARTS) if (!only.length || only.includes(name)) cut(name, PARTS[name]);
