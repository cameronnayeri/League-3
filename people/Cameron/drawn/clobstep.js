/* Clobber's W, the side step: what his body tears open behind him. bake.js clobstep puts it on a sheet, clobber-cel.js plays it.
   References (sakugabooru):
     21578   Hajime no Ippo Rising, opening, 1.7 to 2.2 s: boxers stepping in and slipping aside, seen from above. One solid wedge, as wide as the body at the boxer, back to a ragged point,
             made of long splinters of very uneven length that all lie along the step. There at once, held, and at the end it splits into separate patches and scratches
     208545  My Hero Academia 61, 8.0 to 8.5 s: the same as flat blue energy on a high camera, a slab as thick as the body with pointed tongues at its back
     236066  Demon Slayer 12, 8.5 to 9 s: how it goes. It splits along its length into bars, and the bars get thin
   Drawn along x from 0, where he stood, to 260, where he stops. He slips under a punch, so it scoops down in the middle.
   d 0 to 5: he is on the way, 44 units further in each drawing. From 6 on he stands, and it comes apart */
const STEP = { long: 260, n: 12, go: 44, scoop: 12,
  /* [middle, half as wide, where its point is, how much of it goes with each drawing after he stands, where it snaps]. By hand: one that leads, two in the middle, small ones */
  lanes: [
    [3, 15, -34, 2.7, .46], [-14, 10, 22, 2.0, .36], [20, 8.5, 44, 2.1, .66],
    [-27, 6, -6, 1.15, .24], [32, 4.6, 96, 1.2, .8], [-37, 4, 74, 1.1, .6], [11, 5, -62, 1.0, .14], [-6, 5, -16, .95, .3], [40, 2.6, 30, .55, .5], [-45, 2.4, 128, .6, .85], [27, 3.2, -22, .7, .2]
  ] };
function clobstep(d) {
  const { long, go, scoop, lanes } = STEP, front = d < 6 ? Math.min(long, go * d + 40) : long, age = Math.max(0, d - 5), pose = d >> 1, L = [];
  const way = x => -scoop * 1.25 * Math.sin(Math.PI * clamp(x / long, -.12, 1.1));
  lanes.forEach(([c, w, tail, less, snap], i) => {
    const g = dice(31 + i * 5 + pose * 17); // each drawing is held for two, and the next one has new points
    let from = tail + g(-12, 12) + (i === 6 || i === 7 || i === 10 ? 0 : age * g(4, 13)), to = front - Math.abs(c) * .55 + g(-6, 6) - age ** 1.5 * [3, 7, 5, 9, 12, 8, 16, 11, 10, 14, 15][i];
    if (d === 0) from = Math.max(from, -34 - Math.abs(c) * .2);
    if (to - from < 14) return;
    const at = from + (to - from) * snap, tooth = g(34, 58), t0 = g(0, 50), deep = Math.min(4.5, w * .3) * (i > 7 ? .4 : 1);
    /* half as wide at x, when its point is at start: a long point behind, a blunt end at his body, and small splinters along its edge that point back */
    const wide = (x, start) => { const k = (x - start) / (to - start), back = clamp(k / .6) ** .7, head = clamp((to - x) / 40) ** .45, saw = ((x + t0) / tooth % 1 + 1) % 1, nick = saw < .82 ? saw / .82 : (1 - saw) / .18;
      return (w * (1.2 + .4 * clamp((x - to + 170) / 120)) - deep * (1 - nick)) * back * head - age * less * (.7 + 1.5 * Math.exp(-(((x - at) / 26) ** 2)) + .3 * k); };
    L.push({ i, c, w, from, to, wide });
  });
  /* one lane, m: how much of its width, up: moved to the light side, back: how far its point is pulled in */
  const lane = (q, m = 1, less = 0, up = 0, back = 0) => { const from = q.from + (q.to - q.from) * back; return (x, y) => { const side = Math.abs(y - way(x) - q.c - up), over = Math.max(from - x, x - q.to); if (over > 0) return Math.max(over, side - q.w * 1.5, 1); return (side - (q.wide(x, from) * m - less)) * .75; }; };
  const all = (Q, ...a) => any(Q.map((q, n) => lane(q, ...a.slice(0, 3), a[3] && a[3] + .09 * (n % 3))));
  if (!L.length) return [];
  const lit = L.filter(q => [0, 1, 2, 4, 6, 7].includes(q.i)), hot = L.filter(q => q.i === 0 || q.i === 2);
  return [
    { col: '#2152e6', f: all(L), glow: '#1b3fb0' },
    { col: '#55adff', f: all(lit, .6, .4, 2.5, .16) },
    ...(hot.length ? [{ col: '#ecf8ff', f: all(hot, .36, .8, 3.5, .4) }] : [])
  ];
}
