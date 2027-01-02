'use strict';
/* Crow's gun burns while her Q is on. It needs smokey.js before it: the flames move the way his do. References (2027-01-01):
     crowpfire    flames on the barrel. small: at the muzzle, big: a lower clump further back. They cling to the thing that burns and pieces tear off upward (the lighter in Trigun Stampede, Sakugabooru 220259),
                  a pale middle, hard orange and red edges and thrown sparks (the burning blade in Demon Slayer, Sakugabooru 117031 at 17 s). The colors are the ones of her pistol's shots
     crowpfume    one puff of smoke off it: a lump with a loose tail that thins out as it rises (Gunsmith Cats, number 47 on Cameron's page of gun clips). The game leaves one behind every moment, so they trail after her. small and big are two kinds
   Both stand upright whichever way she aims. The top of the barrel is at 0, 0 */
const BURN = { birth: 3, round: 14, last: 5 };
const WARM = { edge: '#ff2f0a', mid: '#ff8a2e', hot: '#fff3dc', spark: '#ffb04a', belly: '#e0521c' };
/* crowsfire, crowsfume: the same on the gun made of light in her left hand, in the blue of its shots */
const COLD = { edge: '#1746ff', mid: '#58c3ff', hot: '#f5fcff', spark: '#8fdcff', belly: '#2f6bff' };
function crowpfire(d, { big }, C = WARM) {
  const N = BURN.round, e = d - BURN.birth - N, [L, put] = board(), P = [];
  /* [x, y, tall, half as wide, bend] */
  const F = big ? [[-5, -2, 30, 6, .2], [5, -2, 38, 7, -.16], [0, -3, 22, 6, .26]] : [[0, -3, 62, 10, .14], [-9, -3, 40, 8, -.22], [8, -3, 47, 8, .24], [-3, -4, 30, 8, -.14], [4, -4, 54, 7, -.1]];
  F.forEach((f, i) => { const t = ((d - BURN.birth - i * N * .382) % N + N) % N; if (e >= 0 && t < e * 1.8) return; P.push(flameAt(f, t / N, d < BURN.birth ? [.6, 1.1, 1.25][d] : 1)); });
  /* what joins them, low on the metal */
  const w = big ? 9 : 14, r = (big ? 4.5 : 6.5) * (e < 0 ? 1 : .6 - e * .2); if (e < 3) P.push([[-w, -2, r * .3], [-w * .4, -3, r], [w * .4, -3, r * .9], [w, -1, r * .3]].map(([x, y, q], i) => [x, y, q * (1 + .22 * Math.sin(d / N * TAU + i * 2))]));
  fire3(put, P, 4, { edge: C.edge, mid: C.mid, hot: C.hot });
  /* sparks: up and a bit aside, each its own way */
  if (e < 2) for (const [x, v, side, at, l] of big ? [[2, 62, -14, 4, 9]] : [[-4, 92, -20, 0, 6], [6, 104, 17, 5, 7], [1, 78, 8, 10, 5]]) { const t = ((d - BURN.birth - at) % N + N) % N / N, y = 14 + v * (1 - (1 - t) ** 1.8), X = x + side * t + 3 * Math.sin(t * 9 + at); if (d >= BURN.birth && t < .8) put(C.spark, line(leaf(X, y, X + side * .12, y + l, 1.9 * (1 - t), { at: .5, foot: .4 })), BLAZE); }
  return L; }
/* x, y, size, when the bite comes, from where */
const PUFF = [[[0, 24, 17, .34, -1.7], [14, 35, 12, .42, -.9], [-12, 37, 11, .3, 3.5], [3, 47, 10, .5, -1.2]], [[2, 22, 14, .3, -1.4], [-12, 33, 14, .44, -2.2], [9, 40, 12, .38, -.5], [-5, 50, 8, .5, -1.6]]];
function crowpfume(d, { big }, C = WARM) {
  const k = d / 21, up = 74 * (1 - (1 - k) ** 1.7), G = PUFF[big].map(([x, y, r, late, from], i) => { const v = clamp((k - late) / (.97 - late)), R = r * (.5 + .75 * (1 - (1 - k) ** 2)), X = x * (.5 + k * .9), Y = up + y * (.6 + .55 * k);
    return { X, Y, R, f: round(X, Y, R, { seed: i + (big ? 30 : 11), nicks: 1, deep: .07 }), b: v > 0 ? round(X + Math.cos(from) * R * (2 - 1.95 * v), Y + Math.sin(from) * R * (2 - 1.95 * v), R * (.75 + .5 * v), { seed: i + 50, nicks: 1 }) : null }; });
  const cut = (o, f) => o.b ? without(f, o.b) : f, side = big ? -1 : 1;
  /* the tail: from where it left the metal, one bend, and it breaks from below */
  const tail = along(14, u => [side * 8 * Math.sin(u * 4.4 + k * 2) * (.4 + .6 * u), up * .3 + (up * .7 + 18) * u, (1.6 + 3.4 * u) * clamp(1 - k * 2.2) - Math.max(0, k * 1.9 - u - .45) * 9]);
  const f = melt([...G.map(o => cut(o, o.f)), line(tail)], 5), lit = melt(G.slice(0, 3).map((o, i) => cut(o, round(o.X - o.R * .2, o.Y + o.R * .2, o.R * [.86, .8, .6][i], { seed: 3, nicks: 1 }))), 9), see = .86 * (1 - k * .4), L = [{ col: '#54494f', f, see }];
  L.push({ col: '#93878a', f: both(f, lit), see });
  /* the fire lights its belly while it is young */
  if (d < 6) L.push({ col: C.belly, f: both(f, (x, y) => -G.reduce((m, o) => Math.min(m, Math.hypot(x - o.X, y - o.Y - o.R * .35) - o.R * .95), 99)), see: .8 - d * .13 });
  return L; }
const crowsfire = (d, o) => crowpfire(d, o, COLD).map(l => l.glow ? { ...l, glow: '#1f6bff' } : l) /* or it would shine orange */, crowsfume = (d, o) => crowpfume(d, o, COLD);
