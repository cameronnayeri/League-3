'use strict';
/* Rook's W: the flashbang. Drawn again on January 2, 2027: the first one was an even star with a dark outline and then a wreath of equal lumps, and did not look like the effects of the particle studio. Cameron's picks from the second page of flash clips, numbers as on that page:
     crowwball    the thing she throws: a black ball with a light in it that rolls round (4 on the first page, Akudama Drive). Its thin line is drawn in public/fx/crow-w.js
     crowwbang    the bang, a new picture in nearly every drawing. Three flat planks that meet off to one side with loose bits round them (3, Dead Leaves, and the star 29). A ball in flat tones with wide torn blades that jump
                  from one pose to the next (4, Kill la Kill, and 16, Pokemon). Then it opens into thick hoops and arrowheads (9, Kill la Kill, 5, Atranger, and the crescent burst 31), holes leave thin yellow bridges
                  (18, Pokemon), dark smoke takes over from the light (24, Undead Unluck, 13, Mob Psycho 100, 30 and 32), and ends that snapped off curl up between bits that still glow (20, Undead Unluck)
     crowwring    the edge of what it stuns: uneven crescents that run round it and are eaten to thin arcs (1, Kill la Kill, and 13). Lies on the street, 150 wide like the ability
     crowwburn    the burnt spot, on the street. 0 is whole, then it only gets fainter
     crowwdust    dust of the street, pushed away to two sides (18)
   The hoops come from studio/cres.js, the dust from studio/dust.js. Yellow, never white, as Cameron asked. The spot where it goes off is at 0, 0 */
const Flash = (() => {
const INK = '#2b1503', C = ['#ff9a00', '#ffc81a', '#ffea45'], PALE = '#fffbd8' /* only the very middle, or it reads as white */, GRAY = ['#948b78', '#cbc3ae', '#efeadb'], DEG = Math.PI / 180, SQ = .829;
const L1 = (L, t) => { t = clamp(t, 0, L.length - 1); const i = Math.min(L.length - 2, Math.floor(t)); return mix(L[i], L[i + 1], t - i); };
const at = (a, r, x = 0, y = 0) => [x + Math.cos(a) * r, y + Math.sin(a) * r], both = (a, b) => (x, y) => Math.max(a(x, y), b(x, y)), less = (f, by) => (x, y) => f(x, y) + by;
const eat = (f, b) => b ? (x, y) => { const v = f(x, y); return v > 24 ? v : Math.max(v, -b(x, y)); } : f;

/* ---------- the ball ---------- */
function crowwball(d) { const a = (d * 97 + 35) * DEG, [x, y] = at(a, 5.5), b = round(0, 0, 15, { seed: 3, nicks: 0, uneven: .02 });
  return [{ col: '#171004', f: b }, { col: '#705820', f: both(less(b, 2), (X, Y) => -(Math.hypot(X - 4, Y + 4) - 14.5)) }, { col: C[0], f: round(x, y, 6.2, { seed: d + 2, nicks: 0 }), glow: C[0] }, { col: C[2], f: round(x, y, 3.2, { seed: d + 5, nicks: 0 }), glow: C[1] }]; }

/* ---------- the bang ---------- */
const SUNNY = { light: '#fff3a6', mid: '#ffd21e', ringLight: '#ffad0a', ringDark: '#c96c00', dark: '#3a2410', glowCol: '#ff9a00' };
/* a plank of light: [degrees, from, to, half as wide at its foot, half as wide at its end, how slanted it is cut off]. Flat, straight, torn off at the end */
const plank = ([a, r0, r1, w0, w1, sl = 0], x = 0, y = 0) => { const g = a * DEG, c = Math.cos(g), q = Math.sin(g), P = [[r0, -w0], [r1 - sl, -w1], [r1 - Math.abs(sl) * .5 - w1 * .9, -w1 * .15], [r1 + sl * .2, w1 * .35], [r1 + sl, w1], [r0, w0]].map(([u, v]) => [x + c * u - q * v, y + q * u + c * v]); return boxed(poly(P), P); };
/* the first three drawings: every one a pose of its own, and where the planks meet is never the middle */
const POSE = [
  { at: [-16, -9], P: [[24, 0, 138, 2, 11, 16], [141, 0, 62, 2, 9, -8], [252, 0, 84, 1.5, 6, 9]] },
  { at: [-10, -26], P: [[63, 0, 196, 9, 34, 26], [118, 0, 150, 7, 21, -18], [338, 0, 118, 5, 13, 12], [207, 0, 92, 4, 9, -8]] },
  { at: [14, 6], P: [[8, 0, 204, 10, 30, -22], [171, 0, 128, 8, 24, 20], [96, 0, 118, 6, 14, 12], [283, 0, 158, 7, 19, 16], [232, 0, 74, 4, 8, 6]] }];
const CHIPS = [[[72, 44, 20, 30], [-58, -52, 15, 200], [30, -70, 10, 290]], [[-92, 66, 26, 140], [112, -40, 20, 330], [-40, -96, 16, 245], [136, 74, 11, 20]], [[118, 92, 24, 50], [-108, -66, 30, 215], [-74, 108, 15, 125], [66, -116, 13, 300], [158, -58, 9, 350]]];
/* a loose bit: a V, one arm longer */
const vee = ([x, y, r, a]) => ink([[r, 0], [-r * .9, r * .62], [-r * .25, r * .05], [-r * .5, -r * .4]].map(([u, v]) => { const c = Math.cos(a * DEG), q = Math.sin(a * DEG); return [x + c * u - q * v, y + q * u + c * v]; }));
const BOOM = Studio.make('cres', { arrows: 4, rings: 3, waves: 2, gap: 3, n: 15, bites: 8, scraps: 14, needles: 3, ringSize: 118, reach: 160, seed: 10, angle: 35, ...SUNNY });
/* what is left of the ball: holes eat through it until thin yellow bridges hang in the smoke. [x, y, size, the drawing it opens in] */
const HOLES = [[-34, 30, 44, 3], [40, 44, 36, 3], [26, -44, 48, 3], [-58, -42, 34, 3], [84, 8, 30, 3.4], [-4, 88, 30, 3.5], [-92, 8, 26, 4], [-14, -96, 28, 4]];
const web = d => { const ball = melt([round(8, 4, 98, { seed: 6, nicks: 4, deep: .13, s: 1.12, rot: 2 }), round(...at(6.8, 74), 46, { seed: 10, nicks: 2 })], 7), less = (d - 3) * 2.6, B = HOLES.map(([x, y, r, t], i) => round(x, y, r * mix(.72, 1.34, clamp((d - t + 1) / 4)), { seed: i + 20, nicks: 2, deep: .1, s: 1.15, rot: i })); return (x, y) => { const v = ball(x, y); if (v > 20) return v; let m = v; for (const b of B) m = Math.max(m, -b(x, y)); return m + less; }; };
/* the ends that snapped off curl up at once: a straight piece with a tight hook, never half a moon. [x, y, length, turn, which way, comes, gone] */
const CURLS = [[-112, 40, 52, 150, 1, 5, 12], [70, 104, 40, 52, -1, 5, 13], [122, -46, 46, 322, 1, 6, 12], [-60, -100, 34, 236, -1, 6, 14], [14, 134, 22, 95, 1, 7, 12], [-140, -22, 20, 188, -1, 7, 14]];
const curl = ([x, y, l, a, s, t0, t1], d) => { const k = (d - t0) / (t1 - t0); if (k < 0 || k >= 1) return null; let h = a * DEG, [X, Y] = at(h, 16 * (1 - .6 ** (d - t0)), x, y); Y -= 9 * k * k; const from = .7 * k ** 1.4, P = along(18, u => { const p = [X, Y, u < from ? 0 : l * .1 * (u < .5 ? .45 + 1.1 * u : ((1 - u) / .5) ** .7) * (1 - k * .5)]; h += s * (.05 + (.3 + .25 * k) * u * u * 2.2); X += Math.cos(h) * l / 18 * 1.2; Y += Math.sin(h) * l / 18 * 1.2; return p; }); return line(P); };
/* and bits that glow on for a moment, each winks out at its own time. [x, y, size, comes, gone] */
const GLOWS = [[-84, 96, 5, 7, 15], [44, 62, 3.4, 8, 14], [96, 48, 4.4, 8, 16], [-30, -58, 3, 9, 15], [66, -92, 5.4, 7, 14], [-118, -64, 3.6, 8, 15], [142, 12, 3, 7, 13], [-8, 26, 4, 9, 16]];
function crowwbang(d) {
  if (d > 2) { const L = BOOM.draw(d - 1), c = CURLS.map(q => curl(q, d)).filter(Boolean), g = GLOWS.filter(q => d >= q[3] && d < q[4]).map(([x, y, r, t, e], i) => { const k = (d - t) / (e - t), X = x * (1 + .08 * k), Y = y + 10 * k; return line(leaf(X - r, Y - r * .8, X + r, Y + r * .8, r * .62 * (1 - k * .6), { at: .5, foot: .3 })); });
    if (d < 7) { const w = web(d), in2 = (x, y) => Math.max(w(x, y) + 2.2, w(x + 4, y + 5)); L.splice(1, 0, { col: SUNNY.ringLight, f: w, glow: SUNNY.glowCol }, ...(d < 5 ? [{ col: SUNNY.mid, f: in2, glow: SUNNY.glowCol }] : [])); }
    if (c.length) L.push({ col: d < 10 ? SUNNY.mid : SUNNY.ringLight, f: any(c), glow: SUNNY.glowCol }); if (g.length) L.push({ col: d < 12 ? SUNNY.mid : SUNNY.ringLight, f: any(g), glow: SUNNY.glowCol }); return L; }
  const { at: [x, y], P } = POSE[d], rays = any(P.map(p => plank(p, x, y))), bits = any(CHIPS[d].map(vee)), L = [];
  if (d) { const R = [0, 78, 96][d], ball = melt([round(4, 2, R, { seed: 4 + d, nicks: 4, deep: .13, s: 1.12, rot: d }), round(...at(d * 2.2 + 2.4, R * .74), R * .48, { seed: 8 + d, nicks: 2 }), round(...at(d * 2.2 + 5.2, R * .8), R * .36, { seed: 6 + d, nicks: 2 })], 7), bite = d === 2 ? any([round(-96, 62, 52, { seed: 3, nicks: 2 }), round(70, -98, 44, { seed: 5, nicks: 2 })]) : null, B = eat(ball, bite);
    /* three flat tones, each off to another side, so none of them is an even rim */
    L.push({ col: SUNNY.ringDark, f: B, glow: SUNNY.glowCol }, { col: SUNNY.ringLight, f: both(B, shift(ball, 9, 11)), glow: SUNNY.glowCol }, { col: SUNNY.mid, f: both(B, round(16, 20, R * .74, { seed: 12 + d, nicks: 5, deep: .2, s: 1.2, rot: .6 })), glow: SUNNY.glowCol }); }
  L.push({ col: SUNNY.mid, f: bits, glow: SUNNY.glowCol }, { col: SUNNY.light, f: rays, glow: SUNNY.glowCol });
  return L; }

/* ---------- the ring on the street ---------- */
/* three swept crescents chase each other round the edge, a long heavy one, a medium one and a short one. Each has its thick end torn and its thin end drawn out under the next, which leaves toward the middle.
   It is there in two drawings. Then each is eaten from its thick end by round bites and only thin pointed arcs stay. The outer edge is the edge of the ability, 150, and stays there.
   [where it starts, how far it goes round, how thick, gone at] */
const SWEEPS = [[-112, 205, 44, 8], [98, 118, 27, 6.6], [196, 84, 36, 7.4], [150, 62, 12, 5]];
function crowwring(d) { const R = [86, 139, 150][d] || 150, L = [];
  const body = fat => any(SWEEPS.map(([a, l, w, end], i) => { const k = clamp((d - 1.6 - i * .2) / (end - 1.6)); if (k >= 1) return () => FAR;
    const P = along(64, u => { const q = u < .035 ? u / .035 : 1, tooth = .2 * Math.max(0, 1 - Math.abs((u * (5 + i) + .3) % 1 - .1) * 5) * (1 - u), v = Math.max(0, w * (d ? 1 : .7) * (q * (1 - u) ** 1.15 * (1 + tooth)) * fat * (1 - k * .35)), r = v / 2, out = u > .8 ? ((u - .8) / .2) ** 2 * 20 * (i % 2 ? .4 : 1) : 0; return [...at((a + l * u - d * 2.5) * DEG, R - r - out), r - (u > .96 ? 3 * (u - .96) / .04 : 0)]; }), f = line(P);
    /* the bites come out of the inner edge, the first one where it is thickest */
    const B = k > 0 ? [0, .17, .42, .66].map((u, j) => { const z = clamp(k * 2.1 - j * .3); return z ? round(...at((a + l * (u + .04) - d * 2.5) * DEG, R - w * (1.25 - .75 * z)), w * (.35 + [.95, .6, .8, .5][j] * z), { seed: i * 4 + j + 2, nicks: 2, deep: .12, s: 1.5, rot: (a + l * u + 90) * DEG }) : null; }).filter(Boolean) : []; return B.length ? eat(f, any(B)) : f; }));
  L.push({ col: SUNNY.ringDark, f: body(1), glow: SUNNY.glowCol }, { col: d < 6 ? SUNNY.mid : SUNNY.ringLight, f: body(.72), glow: SUNNY.glowCol }); if (d < 4) L.push({ col: SUNNY.light, f: body(.36), glow: SUNNY.glowCol });
  return L; }

/* ---------- the burnt spot ---------- */
/* soot, blown mostly to one side: a soft uneven stain and loose swept strokes round it that follow the edge, none as long as the next. [where it starts, how far round, how far out, half as wide] */
const SCORCH = [[-38, 74, 84, 8], [62, 40, 72, 5], [128, 58, 90, 7], [214, 30, 78, 4], [248, 44, 104, 4.5], [8, 26, 112, 3.5]];
function crowwburn(d) { const see = .5 * (1 - d / 8) ** .9, S = by => any([melt([round(-8, 2, 42 + by, { seed: 6, nicks: 4, deep: .16, uneven: .12, s: 1.2, rot: .3 }), round(26, 16, 30 + by, { seed: 9, nicks: 3, deep: .14 })], 12), ...SCORCH.map(([a, l, r, w]) => line(along(20, u => [...at((a + l * u) * DEG, r + 14 * u * u), (w + by * .3) * Math.sin(Math.PI * u ** .7)])))]);
  return [{ col: '#5a3a12', f: S(9), see: see * .5, soft: 10 }, { col: '#20140a', f: S(0), see, soft: 6 }]; }

/* ---------- the dust ---------- */
/* the blast pushes the dust of the street away to two sides, never the same: a heavy one to the right, a low small one to the left that comes two drawings later and is gone first */
const DUST = { light: '#d8c296', dark: '#8b6d40' }, PUSH = [[Studio.make('dust', { seed: 3, angle: 20, size: 55, ...DUST }), 52, -40, 0], [Studio.make('dust', { seed: 8, angle: 170, size: 40, ...DUST }), -70, -22, 2]];
const crowwdust = d => PUSH.flatMap(([e, x, y, t]) => d < t || d - t >= e.n ? [] : e.draw(d - t).map(l => ({ ...l, f: shift(l.f, x, y) })));
return { crowwball, crowwbang, crowwring, crowwburn, crowwdust }; })();
const { crowwball, crowwbang, crowwring, crowwburn, crowwdust } = Flash;
