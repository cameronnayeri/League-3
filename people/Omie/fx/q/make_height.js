/* Turns black and white pictures (from image AI) into height fields for the bolt: brightest along each stroke's spine, falling to zero at its edge.
   The shader wears strokes away with a rising cut on that height, so they thin from their edges, and its highlights are the top of it.
   Reads source/braidN.png and source/strokeN.png. Writes tex/BraidN.png (2048x512, tiles left to right), tex/StrokeN.png (512x256)
   and tex/Strokes.png (all strokes stacked, for the strands). Plain Node, no packages: node make_height.js */
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const HERE = __dirname, SRC = path.join(HERE, 'source'), OUT = path.join(HERE, 'tex');

function readPng(file) { // 8 bit, not interlaced: grey, grey+alpha, RGB or RGBA. Returns grey 0..1
  const b = fs.readFileSync(file); let p = 8, w, h, type, idat = [];
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[12]) throw new Error(file + ': needs 8 bit, not interlaced'); type = d[9]; }
    if (t === 'IDAT') idat.push(d); p += 12 + n; }
  const bpp = { 0: 1, 4: 2, 2: 3, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (row + 1)], s = y * (row + 1) + 1, o = y * row;
    for (let x = 0; x < row; x++) { const a = x >= bpp ? px[o + x - bpp] : 0, up = y ? px[o - row + x] : 0, c = y && x >= bpp ? px[o - row + x - bpp] : 0, r = raw[s + x];
      let v; if (f === 0) v = r; else if (f === 1) v = r + a; else if (f === 2) v = r + up; else if (f === 3) v = r + ((a + up) >> 1);
      else { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c); }
      px[o + x] = v & 255; } }
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const o = i * bpp; g[i] = (bpp >= 3 ? (px[o] + px[o + 1] + px[o + 2]) / 3 : px[o]) / 255 * (bpp === 2 || bpp === 4 ? px[o + bpp - 1] / 255 : 1); }
  return { w, h, g };
}
function writePng(file, w, h, v) { // grey 8 bit from 0..1
  const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = Math.round(Math.max(0, Math.min(1, v[y * w + x])) * 255);
  const crc = buf => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 0;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
function edt1(f, n, from) { // squared distance along one line (Felzenszwalb), and which spot it is nearest to
  const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) { let s; while (true) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break; }
    if (s <= z[k]) { v[0] = q; z[0] = -Infinity; z[1] = Infinity; k = 0; continue; } k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; if (from) from[q] = v[k]; } return d;
}
/* distance from every pixel to the nearest "on" pixel, and which one it is */
function nearest(on, w, h) {
  const BIG = 1e12, a = new Float64Array(w * h), row = new Int32Array(w * h), f = new Float64Array(h), fr = new Int32Array(h);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = on[y * w + x] ? 0 : BIG; const d = edt1(f, h, fr); for (let y = 0; y < h; y++) { a[y * w + x] = d[y]; row[y * w + x] = fr[y]; } }
  const dist = new Float32Array(w * h), idx = new Int32Array(w * h), fc = new Int32Array(w);
  for (let y = 0; y < h; y++) { const d = edt1(a.subarray(y * w, y * w + w), w, fc); for (let x = 0; x < w; x++) { dist[y * w + x] = Math.sqrt(d[x]); idx[y * w + x] = row[y * w + fc[x]] * w + fc[x]; } }
  return { dist, idx };
}
function heightField({ w, h, g }) {
  const mask = new Uint8Array(w * h), out = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { mask[i] = g[i] > .5 ? 1 : 0; out[i] = 1 - mask[i]; } // the clean black and white shape
  const d = nearest(out, w, h).dist, spine = new Uint8Array(w * h);
  /* the spine: inside pixels where the distance stops climbing. Off the spine it rises about one pixel per pixel, on it the two sides cancel */
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!mask[i]) continue;
    const gx = (d[i + 1] - d[i - 1]) / 2, gy = (d[i + w] - d[i - w]) / 2; if (gx * gx + gy * gy < .55 * .55) spine[i] = 1; }
  /* height: how far in from the edge, as a part of how far the nearest spine point is in */
  const { idx } = nearest(spine, w, h), H = new Float32Array(w * h);
  const near = maxFilter(d, w, h, 12); // the deepest point nearby, for pixels whose nearest spine is a stray one in a corner
  for (let i = 0; i < w * h; i++) { if (!mask[i]) continue; let ref = Math.max(d[idx[i]], .5); if (d[i] > ref * .9) ref = Math.max(ref, near[i]); const k = Math.min(1, d[i] / ref); H[i] = Math.sqrt(1 - (1 - k) * (1 - k)); } // a round tube, not a sharp ridge: wearing away eats in from the edges
  return blur(H, w, h, 1);
}
function maxFilter(v, w, h, r) { // the biggest value in a square around each pixel
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, v[y * w + k]); a[y * w + x] = m; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, a[k * w + x]); b[y * w + x] = m; }
  return b;
}
function blur(v, w, h, r) { // a small box blur, twice, so the spine is a soft ridge, not a sharp crease
  let a = v; for (let n = 0; n < 2; n++) { const b = new Float32Array(w * h), c = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, m = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += a[y * w + xx]; m++; } } b[y * w + x] = s / m; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, m = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += b[yy * w + x]; m++; } } c[y * w + x] = s / m; }
    a = c; } return a;
}
function box(H, w, h, padX, padY) { // where the strokes are, with some room around
  let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (H[y * w + x] > .01) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const px = Math.round((x1 - x0) * padX), py = Math.round((y1 - y0) * padY);
  return { x0: Math.max(0, x0 - px), x1: Math.min(w - 1, x1 + px), y0: Math.max(0, y0 - py), y1: Math.min(h - 1, y1 + py) };
}
function sample(H, w, h, x, y) { // bilinear
  x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, o = j * w + i;
  return (H[o] * (1 - fx) + H[o + 1] * fx) * (1 - fy) + (H[o + w] * (1 - fx) + H[o + w + 1] * fx) * fy;
}
function braid(n) {
  const src = readPng(path.join(SRC, 'braid' + n + '.png')), H = heightField(src), b = box(H, src.w, src.h, 0, .15);
  const cw = b.x1 - b.x0 + 1, ch = b.y1 - b.y0 + 1, fade = cw * .12, len = cw - fade, W = 2048, Hh = 512, out = new Float32Array(W * Hh);
  /* tiles left to right: the last 12% fades into the first 12% */
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const sx = x / W * len, sy = b.y0 + y / Hh * (ch - 1), v = sample(H, src.w, src.h, b.x0 + sx, sy);
    out[y * W + x] = sx < fade ? (() => { const k = sx / fade, e = sample(H, src.w, src.h, b.x0 + sx + len, sy); return v * k + e * (1 - k); })() : v; }
  writePng(path.join(OUT, 'Braid' + n + '.png'), W, Hh, out);
  return { name: 'Braid' + n, aspect: +(len / ch).toFixed(2) }; // how much longer than wide the band really is
}
function stroke(n) { // straightened: its centre line runs along the middle and its fattest part fills most of the height, so the strand's turn gives the bend
  const src = readPng(path.join(SRC, 'stroke' + n + '.png')), H = heightField(src), b = box(H, src.w, src.h, .01, 0), W = 512, Hh = 256, out = new Float32Array(W * Hh);
  const cols = []; let fat = 1;
  for (let x = b.x0; x <= b.x1; x++) { let t = -1, e = -1; for (let y = 0; y < src.h; y++) if (H[y * src.w + x] > .02) { if (t < 0) t = y; e = y; } cols.push(t < 0 ? null : [(t + e) / 2, e - t]); if (t >= 0) fat = Math.max(fat, e - t); }
  for (let i = 0; i < cols.length; i++) if (!cols[i]) cols[i] = cols[i - 1] || cols.find(Boolean); // gaps take the neighbour's centre
  const span = fat * 1.25;
  for (let x = 0; x < W; x++) { const f = x / (W - 1) * (cols.length - 1), i = Math.floor(f), c = cols[Math.min(i + 1, cols.length - 1)][0] * (f - i) + cols[i][0] * (1 - f + i);
    for (let y = 0; y < Hh; y++) out[y * W + x] = sample(H, src.w, src.h, b.x0 + f, c + (y / (Hh - 1) - .5) * span); }
  writePng(path.join(OUT, 'Stroke' + n + '.png'), W, Hh, out); return out;
}
const want = process.argv.slice(2), has = k => !want.length || want.includes(k), files = fs.readdirSync(SRC);
for (const f of files) { const m = f.match(/^braid(\d+)\.png$/); if (m && has('braid')) console.log(braid(m[1])); }
const strokes = files.map(f => f.match(/^stroke(\d+)\.png$/)).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);
if (strokes.length && has('stroke')) { const all = strokes.map(stroke), at = new Float32Array(512 * 256 * all.length); all.forEach((s, i) => at.set(s, i * 512 * 256));
  writePng(path.join(OUT, 'Strokes.png'), 512, 256 * all.length, at); console.log('Strokes.png: ' + all.length + ' strokes stacked, top is Stroke' + strokes[0]); }
