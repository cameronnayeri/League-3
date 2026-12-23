/* Turns a mix into sound. The board and the game's pack both use this file, so a pick sounds the same in both.
   A mix is { oomph, loud, layers: [{ s: sound, t: take 1 to 4, v: volume %, at: seconds, p: half tones, off }] } */
(root => {
const SR = 44100;
/* the end of a sound melts into its start, so it can go round and round */
const melt = (y, s = .35) => {
  const n = y.length, c = Math.min(Math.floor(n / 3), Math.floor(SR * s)), z = y.slice(0, n - c);
  for (let i = 0; i < c; i++) { const w = i / c * Math.PI / 2; z[i] = y[i] * Math.sin(w) + y[n - c + i] * Math.cos(w); }
  return z;
};
const pitched = (x, k) => { const y = new Float32Array(Math.floor((x.length - 1) / k)); for (let i = 0; i < y.length; i++) { const f = i * k, j = Math.floor(f), r = f - j; y[i] = x[j] * (1 - r) + (x[j + 1] || 0) * r; } return y; };
/* a mix that goes round and round: every layer repeats by itself until the mix is about three seconds long, so layers of different
   lengths do not leave holes. Starts at only shifts a layer against the others */
const round = (parts, mix) => {
  const c = Math.floor(SR * .35), n = SR * 3 + c, y = new Float32Array(n), g = 1 + mix.oomph / 100 * 4, top = mix.loud / 100;
  for (const { x, k, a, v } of parts) { const z = melt(pitched(x, k), .25); for (let i = 0; i < n; i++) y[i] += z[(i + a) % z.length] * v; }
  for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] * g) * top;
  return melt(y);
};
const render = (mix, takes, loop) => {
  const on = mix.layers.filter(l => !l.off && takes[l.s + l.t]);
  const parts = on.map(l => ({ x: takes[l.s + l.t], k: 2 ** (l.p / 12), a: Math.round(l.at * SR), v: l.v / 100 }));
  if (loop) return round(parts, mix);
  const n = Math.max(1, ...parts.map(q => q.a + Math.floor(q.x.length / q.k)));
  const y = new Float32Array(n);
  for (const { x, k, a, v } of parts) for (let i = 0, m = Math.floor((x.length - 1) / k); i < m; i++) {
    const f = i * k, j = Math.floor(f), r = f - j; y[a + i] += (x[j] * (1 - r) + (x[j + 1] || 0) * r) * v;
  }
  /* oomph pushes everything into a soft ceiling: the body gets louder, the spikes do not */
  const g = 1 + mix.oomph / 100 * 4, top = mix.loud / 100;
  for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] * g) * top;
  for (let i = 0, c = Math.min(n, 1300); i < c; i++) y[n - 1 - i] *= i / c;
  return y;
};
root.Mix = { SR, render };
if (typeof module !== 'undefined') module.exports = root.Mix;
})(typeof window !== 'undefined' ? window : globalThis);
