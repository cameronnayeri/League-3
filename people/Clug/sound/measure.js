'use strict';
/* node people/Clug/sound/measure.js q_ t_   what each cleaned take is like, for the sounds that start with these letters:
   its length, when it is loudest, when 10% and 90% of it has been heard, how bright it is, how much is under 200 Hz */
const { load } = require('./board.js'), T = load(), want = process.argv.slice(2), SR = 44100;
for (const n in T) if (!want.length || want.some(w => n.startsWith(w))) {
  const x = T[n]; let e = 0, z = 0, top = 0, p = 0, lo = 0, y = 0; const k = 1 - Math.exp(-2 * Math.PI * 200 / SR);
  for (let i = 1; i < x.length; i++) { e += x[i] ** 2; z += (x[i] - x[i - 1]) ** 2; if (Math.abs(x[i]) > top) { top = Math.abs(x[i]); p = i; } y += (x[i] - y) * k; lo += y * y; }
  let s = 0, a = 0, b = 0; for (let i = 0; i < x.length && !b; i++) { s += x[i] ** 2; if (!a && s > e * .1) a = i; if (s > e * .9) b = i; }
  const t = v => (v / SR).toFixed(2);
  console.log(n.padEnd(10), 'long', t(x.length), 'loudest', t(p), 'from', t(a), 'to', t(b), String(Math.round(Math.sqrt(z / e) * SR / 6.283)).padStart(5) + ' Hz', 'low', Math.round(lo / e * 100) + '%');
}
