'use strict';
/* Eon in style 2. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   His Q is not in here: the bolt, its flash and its hit are Omie's approved ones (public/vfx.js), and everything here takes its colors from that bolt.
   One thing is gold and nothing else is: the star his passive loads, on the bow, in the air and where it hits. So gold always means "the next attack is the strong one".
     basic attack   a long splinter of light with one barb, and a small torn hit
     loaded attack  a ragged gold head dragging three uneven streamers
     W              a falling rock of light, blunt in front, its fire swept back. It breaks in three pieces that stay round whoever it hits, and the next hit slams them together
     E              he is torn upward out of the street, a strip shows the way, and he comes down in a tall spear of light
     R              two limbs of a huge bow open beside him for a second, then a wave as wide as what it hits: a beak with torn wings swept back */
(window.Restyle ||= {})['eon-cel'] = D => {
const { clamp, mix, GROUND, CARD, STAND } = D, env = D.env;
D.palette('eon', { DEEP: '#1787c4', LIT: '#7fe3f5', CORE: '#f4feff' });
D.palette('eon star', { DEEP: '#e8871e', LIT: '#ffd04f', CORE: '#fffbe6' });
const pos = u => (env.POS && env.POS(u)) || [u.x, u.y], big = new Map() /* whose last attack was the loaded one, and when */, spent = new Map();
/* his bow, as it was in the last picture, or about where it would be */
const bow = (u, dx = u.fx, dy = u.fy) => { const [x, y] = pos(u), s = env.ST.get(u.id), p = s && s.tips && s.tips.bow; return p && Math.hypot(p[0] - x, p[1] - y) < 160 ? p.slice() : [x + dx * 46, y + dy * 46, 108]; };
/* an outline of [along, to the side] made bigger, longer or mirrored */
const sized = (P, sx, sy = sx, ox = 0) => P.map(([x, y, r]) => [x * sx + ox, y * sy, r]);
/* three flat layers of one outline, each pushed toward the front, all eaten by the same circles */
function layers(C, b, P, k, seed, { from = [-1, 0], lit = .68, core = .36, fx = 0, fy = 0 } = {}) {
  const in_ = s => D.shape(P.map(([x, y, r]) => [fx + (x - fx) * s, fy + (y - fy) * s * .92, r]));
  D.engulf(C, b, [[D.shape(P), 'DEEP'], [in_(lit), 'LIT'], ...(core > 0 ? [[in_(core), 'CORE']] : [])], seed, k, { from }); }

/* ---------- basic attack ---------- */
/* a splinter: one long point, a barb on one side only, a torn end. The nose is at 0 */
const DART = [[[0, 0], [-26, 7], [-38, 17], [-44, 6], [-84, 4], [-128, 0], [-78, -4], [-40, -7]], [[0, 0], [-24, 6], [-46, 20], [-42, 7], [-92, 5], [-120, 1], [-70, -3], [-36, -8]]];
/* the star: a ragged head, and a long, a middle and a short streamer */
const STAR = [
  [[26, 2], [8, 13], [-4, 30], [-16, 15], [-58, 24], [-46, 11], [-150, 7], [-64, -3], [-104, -19], [-30, -13], [-10, -25], [6, -12]],
  [[24, -3], [10, 12], [-10, 27], [-14, 13], [-72, 17], [-44, 8], [-138, -2], [-60, -7], [-88, -26], [-26, -14], [0, -29], [8, -11]],
  [[28, 0], [6, 15], [0, 25], [-20, 14], [-50, 29], [-52, 9], [-160, 2], [-70, -5], [-110, -12], [-34, -15], [-16, -23], [4, -13]]];
/* no longer than the way it has come: it leaves the bow, it does not start behind him */
const cut = (P, went) => P.map(([x, y, r]) => [Math.max(x, -went), y, r]);
const snap = [[[6, 0], [2, 4], [-6, 3], [-4, -3]], [[74, 4], [22, 12], [30, 40], [4, 12], [-14, 9], [-6, -8], [18, -26], [20, -7]], [[90, 6], [30, 9], [40, 52], [10, 14], [-8, 6], [-2, -6], [26, -36], [28, -6]]];
/* where an attack lands: mostly one tooth going on the way it flew */
const HIT = [[[10, 0], [4, 8], [-8, 6], [-12, -2], [-6, -9], [4, -8]], [[92, 8], [24, 17], [14, 46], [-18, 12], [-26, -14], [20, -18]], [[112, 10], [34, 15], [24, 58], [-10, 10], [-20, -16], [30, -16]]];
/* where the star lands: one long tooth, a crooked second one, stumps behind */
const BURST = [
  [[16, 0], [8, 10], [2, 20], [-8, 10], [-20, 8], [-12, -2], [-16, -14], [-2, -10], [6, -20], [10, -8]],
  [[176, 14], [52, 26], [70, 96], [12, 38], [-34, 70], [-30, 14], [-76, -10], [-22, -26], [18, -84], [44, -24]],
  [[204, 18], [66, 22], [88, 116], [22, 36], [-40, 86], [-22, 10], [-88, -14], [-12, -24], [26, -102], [56, -20]]];
const CHIP = [[0, 0], [12, 8], [40, 2], [14, -6]];
/* chips that fly off ahead. [angle, speed, size] by hand, so no two are the same */
function chips(q, t, list, go, from, life) { for (const [a, v, s] of list) { const d = go * v * (1 - Math.exp(-7 * t)) / 7 + 24, k = clamp((t - from) / (life - from) * (1.3 - s * .2), 0, 1), c = Math.cos(a), n = Math.sin(a);
  D.engulf(q.C, q.w, [[D.shape(CHIP.map(([x, y]) => [(x * c - y * n) * s + c * d, (x * n + y * c) * s + n * d])), s > .8 ? 'LIT' : 'DEEP']], q.seed + a, k, { from: [-1, 0] }); } }
function hit(x, y, z, dx, dy, s, star) {
  const side = Math.random() < .5 ? -1 : 1, hold = star ? .1 : .05, life = star ? .46 : .24;
  D.play({ x, y, z, dx, dy }, life, (q, t) => {
    const P = sized(D.through(star ? BURST : HIT, [0, .035, life], t), s, s * side); if (star) D.behind(q.C, 150 * s * (1 - t / life), .3);
    layers(q.C, q.w, P, clamp((t - hold) / (life - hold), 0, 1), q.seed, { core: t < hold + .05 ? .42 : 0, fx: 6 * s });
    if (star) chips(q, t, [[.5 * side, 1000, 1.25], [-.34 * side, 760, .8], [1.5 * side, 420, .55], [-2.3 * side, 300, .45]], s, .1, life);
  }, { color: star ? 'eon star' : 'eon' });
  env.light({ x, y, z: 80, r: star ? 380 : 220, color: star ? '#ffc24a' : '#7fe3f5', power: star ? 1.3 : .6 }); }

/* ---------- W ---------- */
/* blunt and heavy in front, its fire swept back in tongues of three sizes. Another drawing 14 times a second */
const ROCK = [
  [[46, 6], [30, 34], [2, 46], [-22, 60], [-26, 38], [-74, 44], [-56, 20], [-142, 12], [-70, -6], [-96, -34], [-34, -28], [-20, -52], [10, -44], [36, -24]],
  [[48, -4], [34, 28], [8, 48], [-34, 52], [-24, 34], [-94, 30], [-52, 14], [-126, -4], [-62, -14], [-82, -46], [-30, -32], [-6, -56], [16, -42], [38, -28]],
  [[44, 2], [36, 30], [0, 50], [-16, 66], [-30, 36], [-62, 52], [-60, 18], [-156, 4], [-74, -10], [-110, -24], [-36, -30], [-28, -46], [12, -47], [34, -30]]];
/* its pieces: a big one, a middle one, a small one */
const PIECE = [[[24, 2], [8, 15], [-14, 12], [-25, -3], [-8, -16], [12, -12]], [[15, 3], [0, 13], [-15, 3], [-8, -10], [9, -9]], [[10, 0], [-3, 7], [-9, -2], [1, -7]]], SIZES = [1.05, .95, .9], GAPS = [0, 2.5, 4.3];
/* the slam: a tall lopsided tower of light with a wide torn foot */
const TOWER = [
  [[0, 30], [6, 18], [12, 22], [12, 8], [30, 2], [14, -8], [-8, -10], [-26, -2], [-10, 6], [-14, 20], [-6, 14]],
  [[16, 262], [24, 120], [66, 168], [52, 62], [136, 48], [62, -12], [-30, -26], [-112, 12], [-48, 44], [-78, 128], [-16, 92]],
  [[26, 300], [18, 128], [86, 204], [48, 74], [170, 70], [72, -16], [-26, -32], [-142, 18], [-42, 54], [-106, 164], [-12, 104]]];

/* ---------- E ---------- */
/* a spear of light with a step in each side */
const SPEAR = [
  [[0, 330], [7, 200], [9, 90], [8, 0], [-8, 0], [-6, 110], [-4, 220]],
  [[6, 348], [17, 196], [34, 168], [38, 0], [-34, 0], [-28, 118], [-12, 138]],
  [[10, 300], [10, 190], [22, 160], [30, 0], [-26, 0], [-16, 104], [-6, 126]]];
/* what is thrown out of the street round its foot, seen from above: one long tongue, the others short */
const SPLAT = [[[20, 0], [10, 14], [-6, 16], [-18, 6], [-16, -10], [0, -18], [14, -10]], [[132, 14], [44, 46], [14, 96], [-58, 52], [-104, -8], [-26, -62], [56, -54]], [[152, 18], [54, 50], [18, 112], [-64, 58], [-122, -12], [-28, -72], [66, -62]]];
const TORN = [[[0, 130], [18, 90], [20, 10], [-16, 0], [-22, 70]], [[30, 250], [14, 140], [26, 30], [-10, 16], [-16, 120]], [[52, 330], [20, 210], [16, 96], [-2, 70], [0, 190]]];

/* ---------- R ---------- */
/* one limb of the bow, lying on the street: it grows out of him, sweeps back and ends in a torn tip. [along, to the side] */
const LIMB = [[[6, 10], [10, 22], [-4, 30], [-10, 16]], [[30, 12], [44, 70], [2, 150], [-58, 214], [-22, 132], [6, 70], [-6, 16]], [[36, 12], [56, 72], [14, 160], [-74, 236], [-18, 138], [14, 74], [-4, 16]]];
/* the wave. 1 to the side is exactly as far as it hits. The beak is a little off the middle, and no two feathers are as long */
const WAVE = [
  [[104, 4], [50, 26], [34, 74], [-10, 118], [-70, 160], [-62, 112], [-150, 104], [-84, 66], [-230, 40], [-96, 14], [-330, -6], [-92, -24], [-186, -58], [-70, -72], [-120, -118], [-44, -116], [-88, -160], [-4, -122], [32, -70], [52, -24]],
  [[108, -3], [52, 28], [30, 78], [-4, 120], [-80, 160], [-52, 110], [-122, 116], [-80, 62], [-262, 30], [-98, 10], [-300, -14], [-90, -28], [-212, -48], [-66, -74], [-98, -126], [-50, -112], [-72, -160], [-8, -120], [36, -74], [50, -26]]];
const inner = [[86, 2], [30, 26], [8, 72], [-40, 120], [-26, 74], [-64, 52], [-36, 26], [-170, 6], [-38, -20], [-80, -44], [-30, -66], [-52, -118], [6, -72], [32, -24]], heart = [[74, 2], [16, 20], [-8, 54], [-8, 20], [-84, 2], [-10, -16], [-16, -46], [18, -18]];
/* what the wave leaves standing behind it for a moment */
const WAKE = [[0, 14], [-90, 30], [-150, 14], [-240, 22], [-330, 4], [-250, -12], [-170, -8], [-110, -26], [-30, -12]];

return {
  off: ['gather', 'mark'],
  clear() { big.clear(); spent.clear(); },
  basic: {
    loose(u) { const C = bow(u), side = Math.random() < .5 ? -1 : 1; D.play({ x: C[0], y: C[1], z: C[2], dx: u.fx, dy: u.fy }, .17, (q, t) => layers(q.C, q.w, sized(D.through(snap, [0, .03, .17], t), .8, .8 * side), clamp((t - .05) / .12, 0, 1), q.seed, { core: t < .06 ? .4 : 0 }), { color: 'eon' }); },
    hit(u, t, e) {
      const [x, y] = pos(t), [X, Y] = pos(u), l = Math.hypot(x - X, y - Y) || 1, dx = (x - X) / l, dy = (y - Y) / l, r = Math.min(t.r || 40, 60) * .35, star = env.NOW - (big.get(u.id + ' ' + t.id) ?? -9) < .25, s = t.kind === 'minion' ? .75 : 1;
      big.delete(u.id + ' ' + t.id); hit(x - dx * r, y - dy * r, t.kind === 'minion' ? 55 : 90, dx, dy, (e && e.crit ? 1.25 : 1) * s * (star ? .8 : .85), star); }
  },
  show: {
    /* the star leaves the bow: the same snap as always, in gold and twice as big */
    eonbig(e, u) { spent.set(u.id, env.NOW); const C = bow(u), side = Math.random() < .5 ? -1 : 1; D.play({ x: C[0], y: C[1], z: C[2], dx: u.fx, dy: u.fy }, .26, (q, t) => { D.behind(q.C, 110 * (1 - t / .26), .35); layers(q.C, q.w, sized(D.through(snap, [0, .03, .26], t), 1.5, 1.4 * side), clamp((t - .07) / .19, 0, 1), q.seed, { core: t < .09 ? .45 : 0 }); }, { color: 'eon star' }); env.light({ x: C[0], y: C[1], z: 90, r: 300, color: '#ffc24a', power: 1 }); },
    eonbighit() {}, // drawn with the hit itself, which your own page knows first
    /* W leaves: three tongues of fire pushed out of the bow, the middle one is the longest */
    eonw(e, u) { const C = bow(u); D.play({ x: C[0], y: C[1], z: C[2], dx: u.fx, dy: u.fy }, .3, (q, t) => layers(q.C, q.w, sized(D.through([BURST[0], sized(BURST[1], .62, .7), sized(BURST[2], .66, .74)], [0, .04, .3], t), 1), clamp((t - .07) / .23, 0, 1), q.seed, { core: t < .1 ? .4 : 0 }), { color: 'eon' }); },
    /* the rock breaks on them. The pieces that stay are in on() */
    eonwhit(e, u) { const [X, Y] = pos(u), l = Math.hypot(e.x - X, e.y - Y) || 1; hit(e.x, e.y, 88, (e.x - X) / l, (e.y - Y) / l, 1.15, false); },
    /* the pieces slam together, and it goes up */
    eonpop(e) {
      const side = Math.random() < .5 ? -1 : 1, r = (e.r || 130) / 130;
      D.play({ x: e.x, y: e.y }, .62, (q, t) => {
        const S = sized(D.through(SPLAT, [0, .05, .6], t), r * 1.08, r * 1.08 * side); layers([q.x, q.y, 5], GROUND, S, clamp((t - .14) / .44, 0, 1), q.seed, { from: true, core: 0 });
      }, { color: 'eon', under: true });
      D.play({ x: e.x, y: e.y }, .56, (q, t) => {
        const C = [q.x, q.y + 6, 12]; D.behind([q.x, q.y, 80], 190 * (1 - t / .56), .34);
        layers(C, STAND, sized(D.through(TOWER, [0, .05, .56], t), side * .92 * r, r * .92), clamp((t - .12) / .42, 0, 1), q.seed, { from: [0, -1], lit: .7, core: t < .2 ? .4 : 0, fy: 10 });
        chips({ ...q, C: [q.x, q.y - 20, 70], w: CARD }, t, [[1.1 * side, 900, 1.2], [2.5 * side, 620, .7], [.2 * side, 700, .85], [-2.7 * side, 420, .5]], r, .12, .56);
      }, { color: 'eon' });
      env.light({ x: e.x, y: e.y, z: 90, r: 420, color: '#7fe3f5', power: 1.5 }); },
    /* E: light runs up him for as long as he winds up */
    eone(e, u) { D.play({ x: u.x, y: u.y }, .25, (q, t) => { for (const [x, w, at, h] of [[-34, 13, 0, 150], [26, 9, .06, 110], [-6, 7, .11, 190]]) { const k = clamp((t - at) / .12, 0, 1); if (k > 0) D.engulf([q.x, q.y, 6], STAND, [[D.shape([[x, h * k + 20], [x + w, h * k * .5], [x + w * .5, 0], [x - w * .6, h * k * .3]]), at ? 'LIT' : 'DEEP']], q.seed + at, clamp((t - at - .1) / .12, 0, 1), { from: [0, -1] }); } }, { color: 'eon', follow: u }); },
    eonblink(e, u) {
      const [x, y] = [u.x, u.y], X = e.x2 ?? x, Y = e.y2 ?? y, l = Math.hypot(x - X, y - Y), dx = l > 1 ? (x - X) / l : u.fx, dy = l > 1 ? (y - Y) / l : u.fy, side = dx < 0 ? -1 : 1;
      /* where he was: torn upward, leaning the way he goes */
      D.play({ x: X, y: Y }, .36, (q, t) => layers([q.x, q.y, 4], STAND, sized(D.through(TORN, [0, .06, .36], t), side * 1.15, .8), clamp((t - .08) / .28, 0, 1), q.seed, { from: [0, -1], core: t < .1 ? .34 : 0 }), { color: 'eon' });
      /* the way between: a strip low over the street, thin where he left and thick where he comes down, eaten from behind */
      if (l > 60) D.play({ x: X, y: Y, dx, dy }, .34, (q, t) => { const L = l * clamp(t / .05, .3, 1), P = [[L, 0], [L * .86, 20], [L * .6, 9], [L * .42, 13], [L * .16, 3], [0, 0], [L * .2, -4], [L * .55, -7], [L * .8, -15]]; layers([q.x, q.y, 30], q.f, P, clamp((t - .07) / .27, 0, 1), q.seed, { lit: .6, core: 0, fx: L * .8 }); }, { color: 'eon', under: true });
      /* where he is: the spear, and the street round its foot */
      D.play({ x, y, dx, dy }, .5, (q, t) => layers([q.x, q.y, 5], q.f, sized(D.through(SPLAT, [0, .05, .5], t), .95, .95 * side), clamp((t - .1) / .4, 0, 1), q.seed, { from: true, core: 0 }), { color: 'eon', under: true });
      D.play({ x, y }, .4, (q, t) => { D.behind([q.x, q.y, 90], 150 * (1 - t / .4), .34); layers([q.x, q.y + 14, 4], STAND, sized(D.through(SPEAR, [0, .04, .4], t), side * 1.5, .92), clamp((t - .09) / .29, 0, 1), q.seed, { from: [0, 1], core: t < .12 ? .5 : 0 }); }, { color: 'eon' });
      env.light({ x, y, z: 90, r: 360, color: '#7fe3f5', power: 1.3 }); },
    /* R: the limbs of the bow open beside him, and light is pulled in along the string */
    eonrc(e, u) {
      const g = D.dice(Math.random() * 99 | 0), dx = u.fx, dy = u.fy;
      D.play({ x: u.x, y: u.y, dx, dy }, 1, (q, t) => {
        if (!u.cast && t > .15) return false; // stopped
        const k = clamp(t / .9, 0, 1), open = 1 - (1 - clamp(t / .5, 0, 1)) ** 3, shake = t > .7 ? Math.sin(D.held(t, 20) * 2.4) * .03 : 0, C = [q.x + dx * 46, q.y + dy * 46, 6], G = bow(u);
        for (const s of [1, -1]) {
          const w = s * (s > 0 ? 1.06 : .92) * (.3 + .7 * open + shake), l = (.8 + .55 * open) * (1 - .12 * k), P = sized(D.morph(LIMB[1], LIMB[2], D.held(t, 12) % 2), l, w); layers(C, q.f, P, 0, q.seed, { lit: .66, core: t > .4 ? .2 + .2 * k : 0, fx: 20, fy: s * 90 });
          /* the string: from the tip of this limb to his bow, tighter and brighter toward the end */
          const [tx, ty] = P[3], A = [C[0] + dx * tx - dy * ty, C[1] + dy * tx + dx * ty, 10], v = [0, 1, 2].map(i => G[i] - A[i]), n = Math.hypot(...v) || 1, r = D.along(v[0] / n, v[1] / n); D.K.air.strip(3, A, { u: v.map(q => q / n), v: r.v }, [[0, 0, 0, 0], [n * .3, 0, 2 + 2 * k, 1], [n * .8, 0, 1, 2 + 3 * k], [n, 0, 0, 0]], k > .6 ? D.C.CORE : D.C.LIT, 1); }
        /* shards drawn to the bow, more and faster toward the end */
        for (let i = 0; i < 9; i++) { const at = [.02, .16, .3, .42, .5, .6, .68, .74, .8][i], n = clamp((t - at) / .22, 0, 1); if (n <= 0 || n >= 1) continue; const a = [2.4, -2.1, 1.3, 3, -.9, 2, -1.5, .7, -2.8][i], s = [1, .6, .8, .5, 1.1, .55, .7, .9, .6][i], r = mix(210, 34, n * n), c = Math.cos(a), m = Math.sin(a);
          D.K.air.fill(4, [q.x, q.y, 60], q.f, D.shape([[r, 0], [r + 16 * s, 6 * s], [r + 62 * s * (1 - n * .5), 0], [r + 14 * s, -5 * s]].map(([x, y]) => [x * c - y * m, x * m + y * c])), i % 3 ? D.C.LIT : D.C.CORE); }
        D.behind([q.x + dx * 40, q.y + dy * 40, 95], 50 + 110 * k, .14 + .3 * k);
      }, { color: 'eon', under: true }); },
    eonr(e, u) {
      const C = bow(u); D.play({ x: C[0], y: C[1], z: C[2], dx: u.fx, dy: u.fy }, .42, (q, t) => { D.behind(q.C, 260 * (1 - t / .42), .4); layers(q.C, q.w, sized(D.through(BURST, [0, .04, .42], t), 1.25, 1.3), clamp((t - .1) / .32, 0, 1), q.seed, { core: t < .14 ? .42 : 0 }); }, { color: 'eon' });
      D.play({ x: u.x, y: u.y, dx: u.fx, dy: u.fy }, .6, (q, t) => layers([q.x, q.y, 5], q.f, sized(D.through(SPLAT, [0, .05, .6], t), -1.35, 1.2, -20), clamp((t - .12) / .46, 0, 1), q.seed, { from: true, core: 0 }), { color: 'eon', under: true });
      env.light({ x: u.x, y: u.y, z: 100, r: 600, color: '#9becff', power: 1.8 }); },
    /* the wave goes through them */
    eonrhit(e) { hit(e.x, e.y, 90, e.dx || 1, e.dy || 0, e.small ? 1 : 1.9, false); }
  },
  shot: {
    auto(q, s) {
      if (!q.from) q.from = s.by && typeof s.by === 'object' && s.by.fx != null ? bow(s.by, q.dx, q.dy) : [q.x, q.y, 108];
      const [tx, ty] = s.f ? pos(s.f) : q.C, left = Math.hypot(tx - q.C[0], ty - q.C[1]), k = clamp(1 - left / Math.max(1, q.far), 0, 1), C = [q.C[0] + (q.from[0] - q.x) * (1 - k), q.C[1] + (q.from[1] - q.y) * (1 - k), mix(q.from[2], 90, k)];
      if (!s.big) { D.use('eon'); layers(C, q.b, cut(sized(DART[D.held(q.t, 16) % 2], 1.2, 1.35), q.went + 20), 0, q.seed, { lit: .74, core: .4 }); return; }
      if (s.f && s.by) big.set(s.by.id + ' ' + s.f.id, env.NOW);
      D.use('eon star'); D.behind(C, 78, .4); layers(C, q.b, cut(STAR[D.held(q.t, 16) % 3], q.went + 26), 0, q.seed, { lit: .72, core: .44, fx: 6 }); env.light({ x: C[0], y: C[1], z: 80, r: 220, color: '#ffc24a', power: .8 }); },
    orb(q, s) { D.use('eon'); const C = [q.C[0], q.C[1], 88], P = cut(ROCK[D.held(q.t, 14) % 3], q.went + 40); D.behind(C, 105, .34); layers(C, q.b, sized(P, 1, 1.05), 0, q.seed, { lit: .7, core: .4, fx: 16 }); env.light({ x: C[0], y: C[1], z: 80, r: 260, color: '#7fe3f5', power: .8 }); },
    /* as wide as it hits, lying level, so what it draws is what it does */
    wave(q, s) { D.use('eon');
      const C = [q.C[0], q.C[1], 62], wide = (s.w || 160) / 160, i = D.held(q.t, 15) % 2, f = q.went < 330 ? q.went + 30 : 1e9, sh = P => D.shape(cut(sized(P, 1, wide), f));
      D.behind(C, 250, .3); D.engulf(C, q.f, [[sh(WAVE[i]), 'DEEP'], [sh(sized(inner, 1, i ? 1 : .94)), 'LIT'], [sh(sized(heart, i ? 1 : 1.08, 1)), 'CORE']], q.seed, 0, { from: [-1, 0] });
      env.light({ x: C[0], y: C[1], z: 80, r: 480, color: '#9becff', power: 1.3 });
      if (q.went - (q.left0 || 0) > 210) { const n = q.n = (q.n || 0) + 1, s0 = [1, .55, .8][n % 3], o = [18, -46, 52][n % 3]; q.left0 = q.went; D.play({ x: C[0] - q.dx * 200 - q.dy * o, y: C[1] - q.dy * 200 + q.dx * o, dx: q.dx, dy: q.dy }, .4, (w, t) => layers([w.x, w.y, 30], w.f, sized(WAKE, s0, s0 * (n % 2 ? 1 : -1)), clamp((t - .05) / .35, 0, 1), w.seed, { core: 0 }), { color: 'eon', under: true }); } }
  },
  gone: {
    /* a W that hit nobody goes out in one puff of its own fire */
    orb(q) { D.play({ x: q.C[0], y: q.C[1], z: 88, dx: q.dx, dy: q.dy }, .22, (w, t) => layers(w.C, w.b, ROCK[0], t / .22, w.seed, { core: 0 }), { color: 'eon' }); }
  },
  body(u, x, y, dt, m) {
    const C = bow(u);
    /* he draws the string: three splinters are pulled in to the arrow */
    if (u.wind && !u.dead) { const k = clamp(u.wind.t / u.wind.d, 0, 1), gold = u.force > 0, b = D.along(u.fx, u.fy); D.use(gold ? 'eon star' : 'eon'); for (const [a, r, s] of [[.7, 74, 1], [-1.1, 52, .6], [2.6, 64, .75]]) { const d = mix(r, 8, k), c = Math.cos(a), n = Math.sin(a); D.K.top.fill(4, C, b, D.shape([[d, 0], [d + 10 * s, 4 * s], [d + 34 * s, 0], [d + 10 * s, -4 * s]].map(([X, Y]) => [X * c - Y * n, X * n + Y * c])), D.C.LIT); } }
    /* a star is loaded: it burns on the bow. It snaps in big, then another drawing 10 times a second, and it goes weak in its last second */
    const on = u.force > 0 && !u.dead && env.NOW - (spent.get(u.id) ?? -9) > .3; if (!on) { m.t = 0; return; }
    m.t = (m.t || 0) + dt; D.use('eon star'); const i = D.held(m.t, 10), weak = u.forceT > 0 && u.forceT < 1 && i % 2, s = (1 + 1.3 * Math.max(0, 1 - m.t / .16)) * (weak ? .6 : 1), a = [.2, -.3, .5, .05, -.5][i % 5];
    const FORM = [[[6, 60], [10, 13], [27, 5], [10, -6], [2, -40], [-8, -8], [-17, -10], [-7, 8]], [[-4, 50], [7, 14], [33, 9], [11, -5], [7, -31], [-6, -9], [-20, -4], [-9, 10]]][i % 2], c = Math.cos(a) * s, n = Math.sin(a) * s;
    D.behind(C, 62 * s, .5); layers(C, CARD, FORM.map(([X, Y]) => [X * c - Y * n, X * n + Y * c]), 0, 3 + i % 4, { lit: .74, core: .46 });
    /* and a small piece circles him, so it reads from behind him too */
    const w = m.t * 5, P = [x + Math.cos(w) * 52, y + Math.sin(w) * 52, 70]; D.around(w, () => D.K.top.fill(4, P, D.along(-Math.sin(w), Math.cos(w)), D.shape([[12, 0], [2, 6], [-38, 1], [0, -5]]), D.C.LIT));
    env.light({ x, y, z: 80, r: 170, color: '#ffc24a', power: .55 }); },
  /* the three pieces of his W round whoever wears them: they turn quickly at first, then slowly, close to the body */
  on(t, x, y, dt, m) {
    if (!t.marks || t.dead) { m.t = 0; return; }
    m.t = (m.t || 0) + dt; D.use('eon'); const r = (t.r || 50) * (1 + .9 * Math.max(0, 1 - m.t / .18)) + 12, w = m.t * 2.6 + 2 * (1 - Math.exp(-4 * m.t));
    for (let i = 0; i < 3; i++) { const a = w + GAPS[i], P = [x + Math.cos(a) * r, y + Math.sin(a) * r, [84, 62, 104][i]], b = D.along(-Math.sin(a), Math.cos(a)), s = SIZES[i] * 1.45;
      D.around(a, () => { D.K.air.fill(2, P, b, D.shape([[0, 8 * s], [-[74, 48, 34][i], 1], [0, -7 * s]]), D.C.DEEP); layers(P, b, sized(PIECE[i], s), 0, 7 + i, { lit: .7, core: i ? 0 : .4, fx: 5 }); }); } }
}; };
