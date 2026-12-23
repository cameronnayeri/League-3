'use strict';
/* node people/Clug/sound/board.js   cleans the takes and builds the sound board in people/Clug/art/boulder/board (stays off GitHub).
   It also mixes every ready mix once and says how long and loud each one is */
const fs = require('fs'), path = require('path');
const { render, SR } = require('./mix.js'), moments = require('./moments.js');
const ART = path.join(__dirname, '../art/boulder'), OUT = path.join(ART, 'board');
const layers = JSON.parse(fs.readFileSync(path.join(__dirname, 'layers.json'), 'utf8'));
const top = x => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
const body = x => { const n = Math.min(x.length, SR * .06 | 0); let s = 0, m = 0; for (let i = 0; i < x.length; i++) { s += x[i] ** 2; if (i >= n) s -= x[i - n] ** 2; m = Math.max(m, s); } return Math.sqrt(m / n); };
const db = v => 20 * Math.log10(v);

/* one channel, silence cut, soft ends, and the loudest moment of every take at the same level */
const clean = b => {
  const q = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
  let x = new Float32Array(q.length / 2); for (let i = 0; i < x.length; i++) x[i] = (q[i * 2] + q[i * 2 + 1]) / 65536;
  const m = top(x), loud = i => { let s = 0; for (let j = i; j < i + 48 && j < x.length; j++) s += Math.abs(x[j]); return s / 48 / m; };
  let a = 0, z = x.length - 48; while (a < z && loud(a) < .03) a += 24; while (z > a && loud(z) < .003) z -= 24;
  x = x.slice(Math.max(0, a - 90), z + 48);
  const raw = top(x); let lo = .01, hi = 30; const want = 10 ** (-10 / 20);
  for (let k = 0; k < 24; k++) { const g = (lo + hi) / 2, y = x.map(v => Math.tanh(v / raw * g) / Math.tanh(g)); if (body(y) < want) lo = g; else hi = g; }
  let y = x.map(v => Math.tanh(v / raw * lo)); const t = top(y); y = y.map(v => v / t); const k = Math.min(1, want / body(y));
  const f = Math.min(y.length >> 2, SR * .04 | 0);
  return y.map((v, i) => v * k * Math.min(1, i / 48, (y.length - 1 - i) / f));
};
/* for sounds that go round and round (r_): only the steady middle, and that at one level, or it would pulse */
const steady = x => {
  const w = SR * .12 | 0, P = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) P[i + 1] = P[i] + x[i] ** 2;
  const E = x.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(x.length, i + w); return Math.sqrt((P[b] - P[a]) / (b - a)); }), m = top(E);
  let a = 0, z = x.length - 1; while (E[a] < m * .22) a++; while (E[z] < m * .22) z--;
  let y = x.slice(a, z).map((v, i) => v * m / Math.max(E[a + i], m * .15)); const k = 10 ** (-13 / 20) / body(y); return y.map(v => Math.tanh(v * k));
};
const load = () => { const T = {}; for (const n in layers) for (let t = 1; t <= 4; t++) { const x = clean(fs.readFileSync(path.join(ART, 'sfx', `${n}${t}.pcm`))); T[n + t] = n.startsWith('r_') ? steady(x) : x; } return T; };
module.exports = { load };

if (require.main === module) {
  const T = load(), at = {}, bits = []; let p = 0;
  for (const n in T) { const x = T[n], b = Buffer.alloc(x.length * 2); x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32000), i * 2)); at[n] = [p, x.length]; p += x.length; bits.push(b); }
  const h = Buffer.alloc(44); h.write('RIFF'); h.writeUInt32LE(36 + p * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(p * 2, 40);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'takes.wav'), Buffer.concat([h, ...bits]));
  fs.writeFileSync(path.join(OUT, 'takes.json'), JSON.stringify(at));
  for (const f of ['mix.js', 'moments.js', 'picks.json']) fs.copyFileSync(path.join(__dirname, f), path.join(OUT, f));
  fs.copyFileSync(path.join(__dirname, 'board.html'), path.join(OUT, 'index.html'));
  console.log(`${Object.keys(T).length} takes, ${(p / SR).toFixed(0)} s, ${(p * 2 / 1e6).toFixed(1)} MB`);
  for (const n in layers) console.log(n.padEnd(9), [1, 2, 3, 4].map(t => `${(T[n + t].length / SR).toFixed(2)}s ${db(body(T[n + t])).toFixed(0)}dB`).join('  '));
  for (const m of moments) for (const x of m.mixes) {
    for (const l of x.layers) if (!T[l.s + l.t]) throw new Error(`${m.id} ${x.name}: no take ${l.s + l.t}`);
    const y = render(x, T, m.loop); if (!y.every(Number.isFinite)) throw new Error(`${m.id} ${x.name} is broken`);
    console.log(m.id.padEnd(10), x.name.padEnd(18), (y.length / SR).toFixed(2) + ' s', 'top', top(y).toFixed(2), 'body', db(body(y)).toFixed(1));
  }
}
