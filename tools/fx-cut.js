'use strict';
/*
  Cuts one painted shape out of a picture with a plain background and turns it so its front points up, in full colour, ready for an effect.

  node tools/fx-cut.js picture.png star --nose 633,250 --tail 1180,110 --side 75

  Saves public/fx/tex/star.png, and star_red.png for the other team.
  --nose, --tail  the front and the back of the shape, in pixels of the picture
  --side          how many pixels to keep on each side of the line between them. There has to be a little plain background at the edge
  --ahead         how many pixels to keep in front of the nose, for its glow (12)
  --fill          fills holes from the nose to this share of the length, for shapes that are as dark inside as the background (0)
  --drop          x,y,width,height: a part to leave out. Can be used more than once
  --out           width of the saved picture (160)
  Needs ffmpeg.
*/
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const redden = require('./redden.js');

const [picture, name, ...rest] = process.argv.slice(2), opt = { ahead: '12', fill: '0', out: '160', drop: [] };
if (!picture || !name) { console.error(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
for (let i = 0; i < rest.length; i += 2) { const k = rest[i].slice(2); if (k === 'drop') opt.drop.push(rest[i + 1].split(',').map(Number)); else opt[k] = rest[i + 1]; }
const two = k => opt[k].split(',').map(Number), [nx, ny] = two('nose'), [tx, ty] = two('tail'), side = +opt.side, ahead = +opt.ahead;

const run = (args, input) => execFileSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 30 });
const [W, H] = String(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', picture])).trim().split(',').map(Number);
const src = run(['-i', picture, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);

/* ---------- turn it ---------- */
const long = Math.hypot(tx - nx, ty - ny), ax = (tx - nx) / long, ay = (ty - ny) / long; // from the nose to the tail
const w = +opt.out, step = side * 2 / w, h = Math.round((long + ahead) / step);
const rgb = new Float32Array(w * h * 3), skip = new Uint8Array(w * h);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const u = (y + .5) * step - ahead, v = (x + .5) * step - side, px = nx + ax * u - ay * v, py = ny + ay * u + ax * v;
  const x0 = Math.min(W - 2, Math.max(0, Math.floor(px))), y0 = Math.min(H - 2, Math.max(0, Math.floor(py))), fx = Math.min(1, Math.max(0, px - x0)), fy = Math.min(1, Math.max(0, py - y0));
  const at = (i, j, c) => src[((y0 + j) * W + x0 + i) * 3 + c];
  for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] = (at(0, 0, c) * (1 - fx) + at(1, 0, c) * fx) * (1 - fy) + (at(0, 1, c) * (1 - fx) + at(1, 1, c) * fx) * fy;
  if (px < 0 || py < 0 || px >= W || py >= H || opt.drop.some(([a, b, dw, dh]) => px >= a && px < a + dw && py >= b && py < b + dh)) skip[y * w + x] = 1;
}

/* ---------- the plain background, measured along both sides ---------- */
const edge = Math.max(3, Math.round(w * .05));
const sideOf = from => Array.from({ length: h }, (_, y) => {
  const all = [0, 0, 0, 0];
  for (let q = Math.max(0, y - 12); q <= Math.min(h - 1, y + 12); q++) for (let x = from; x < from + edge; x++) if (!skip[q * w + x]) { for (let c = 0; c < 3; c++) all[c] += rgb[(q * w + x) * 3 + c]; all[3]++; }
  return all[3] ? all.slice(0, 3).map(v => v / all[3]) : null;
});
const near = list => list.map((v, i) => { for (let d = 0; !v && d < h; d++) v = list[i - d] || list[i + d]; return v; });
const L = near(sideOf(0)), R = near(sideOf(w - edge));

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const out = Buffer.alloc(w * h * 4), alpha = new Float32Array(w * h), back = (x, y, c) => L[y][c] + (R[y][c] - L[y][c]) * x / (w - 1);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x;
  let a = 0; // the least paint that explains this colour. Soft glow stays thin this way, and what is clearly paint becomes solid
  for (let c = 0; c < 3; c++) { const b = back(x, y, c), d = rgb[i * 3 + c] - b; a = Math.max(a, d > 0 ? d / (255 - b) : -d / Math.max(b, 60)); }
  a = Math.max(0, a - .05) / .95;
  a += (1 - a) * smooth(.28, .55, a);
  alpha[i] = skip[i] ? 0 : a * smooth(0, edge, Math.min(x, w - 1 - x) + .5) * smooth(0, 4, h - 1 - y);
}
const rows = Math.floor(h * +opt.fill), ends = [];
for (let y = 0; y < rows; y++) {
  let a = 0, b = w - 1;
  while (a < w && alpha[y * w + a] < .6) a++;
  while (b > a && alpha[y * w + b] < .6) b--;
  ends.push([a, b]);
}
const middle = (y, k) => { const q = ends.slice(Math.max(0, y - 8), y + 9).map(e => e[k]).sort((m, n) => m - n); return q[q.length >> 1]; };
for (let y = 0; y < rows; y++) for (let x = middle(y, 0); x < middle(y, 1); x++) alpha[y * w + x] = Math.max(alpha[y * w + x], smooth(1, .8, y / rows));
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x, a = alpha[i];
  for (let c = 0; c < 3; c++) out[i * 4 + c] = a < .02 ? rgb[i * 3 + c] : Math.min(255, Math.max(0, (rgb[i * 3 + c] - (1 - a) * back(x, y, c)) / a));
  out[i * 4 + 3] = Math.round(a * 255);
}

const save = (file, data) => run(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', path.join(__dirname, '..', 'public', 'fx', 'tex', file)], data);
save(name + '.png', out);
for (let i = 0; i < out.length; i += 4) { const c = redden([out[i], out[i + 1], out[i + 2]]); out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; }
save(name + '_red.png', out);
console.log(`${name}: ${w} by ${h}`);
