/* Goro's drawn effects in style 2, made with the generators of the particle studio (kit.js, strike.js, sand.js, fire.js and studio/angle.js). bake.js puts them on sheets, public/fx/goro-cel.js plays them.
   goroclaw: three cuts with hard corners, a big one that leads, a medium and a small one. small: his right hand, big: his left hand
   gorosting: where the tail comes down (E). A crown of claws stands up out of the street, leaning away from him, bites tear it open and electric threads are left
   gorofall: he lands (R). One very fat bolt at once, with a crown of claws at its foot, nothing, then a wide thin bolt on a new path that breaks up. The same for every direction
   goroskid: he brakes after a miss (Q), his claws throw the street ahead of him in sharp blades
   goroscream, gorofury: W, the scream on the street and the arcs round his feet while it lasts
   gorowarna, b, c: R, the bolts on the street where he will land */
const FALL = 26, HAND = 12, STORM = { light: '#f3fbff', mid: '#59bdff', dark: '#1d4fc4', edge: '#59bdff', rim: 26, poolCol: '#2f6fe8', glowCol: '#2a78ff' }, GORO = {}, once = (k, f) => GORO[k] ||= f();
const moved = (L, x, y) => L.map(l => ({ ...l, f: (X, Y) => l.f(X - x, Y - y) })), deg = f => ((f / Math.PI * 180) % 360 + 360) % 360;
function goroclaw(d, { f, big }) { d += 2; /* the game holds still at the moment of a hit, so the first drawing is the one with everything in it */ const way = big ? 'cw' : 'ccw', c = Math.cos(f), s = Math.sin(f), h = big ? 1 : -1;
  /* length, thickness, turn, how far ahead, how far to the side, starts at drawing, seed */
  return once(`claw${big}${f}`, () => [[330, 50, 95, 6, 0, 0, 3], [210, 30, 60, 58, 26, 1, 8], [135, 19, 75, -40, 14, 1, 5]].map(([length, width, turn, on, off, at, seed], i) => ({ at, x: c * on - s * off * h, y: s * on + c * off * h, e: Studio.make('angle', { ...STORM, angle: Math.round(deg(f)), way, seed, corners: i ? 1 : 2, turn, length, width, fat: 58, mix: 0, grow: i ? 2 : 3, n: i ? 7 : 9, second: 0, chips: i ? 0 : 2, scraps: i ? 2 : 4, scrapSize: 150, brittle: 130, rim: 2.5, sharpen: 40 }) }))).slice().reverse().flatMap(q => d < q.at || d - q.at >= q.e.n ? [] : moved(q.e.draw(d - q.at), q.x, q.y)); }
/* E. Where the tail goes in, one hand of claws is torn out of the street and thrown on the way the tail came: a tall one when it goes up the screen, one that comes at you when it goes down.
   The hand is the fire burst's, standing straight, and then laid along the throw. long: how much of its length the camera sees that way */
function gorosting(d, { f }) { const E = once('sting' + f, () => { const side = Math.cos(f) > .01, down = Math.max(0, -Math.sin(f)), long = 1 - .22 * down, a = Math.atan2(Math.sin(f) + .3, Math.cos(f)) + (side ? .32 : .06);
    return { a, long, claws: Studio.make('fire', { ...GENS.fire.presets[0].set, ...STORM, angle: 90, seed: HAND, tall: 290, lumps: 5, mix: 40, thick: 40, spread: side ? 56 : 38, barb: 110, pull: 13, lean: 0, foot: 0, crest: 0, scraps: 8, scrapSize: 15, heat: 130, n: 13, grow: 2 }),
      foot: Studio.make('fire', { ...GENS.fire.presets[3].set, ...STORM, angle: 90, seed: 3, tall: 60, lumps: 1, thick: 14, lean: 0, foot: 130, footTall: 9, crest: 5, scraps: 0, heat: 130, n: 11, grow: 2 }) }; });
  if (d) d++; /* the seed, and then the whole hand at once */ if (d >= 13) return []; const c = Math.cos(E.a), s = Math.sin(E.a), L = E.claws.draw(d).map(l => ({ ...l, f: (x, y) => { const u = (x * c + y * s) / E.long, v = y * c - x * s; return l.f(-v, u) * E.long; } })); return [...(d < 11 ? E.foot.draw(d) : []), ...L]; }
/* R. He is the bolt, so it stands there whole the moment he lands, from the sky down to him, and keeps its path. Then round bites of very different sizes take it, the thin places first, and what they leave hangs in the air as hooks.
   Drawn smaller than it is: the game plays it with size 1.6 */
function gorofall(d) { const E = once('fall', () => { const bolt = Studio.make('strike', { ...GENS.strike.presets[0].set, ...STORM, rim: 45, high: 600, fat: 104, fatMix: 45, neck: 34, knees: 4, sway: 74, kink: 40, bow: 8, lean: 60, foot: 60, strands: 3, strand: 22, wide: 120, splits: 3, chips: 4, dust: 0, pool: 0, arcs: 0, strikes: 1, main: 1, stay: 7, breaks: 9, seed: FALL }), f0 = bolt.draw(0)[0].f, B = [];
    [[225, 84, 4, 1], [470, 52, 5, .9], [335, 34, 5, -.9], [95, 40, 6, -.9], [560, 30, 5, -.8], [400, 26, 6, .9], [270, 30, 7, -1], [150, 24, 6, .9], [30, 26, 8, .5]].forEach(([y, r, at, side], i) => { let a = 1e9, b = -1e9; for (let x = -300; x < 300; x += 3) if (f0(x, y) < 0) { a = Math.min(a, x); b = Math.max(b, x); } if (b < a) return; const m = (a + b) / 2, w = Math.min(70, (b - a) / 2); B.push({ x: m + side * w, y, r, at, seed: i * 7 + 3 }); });
    return { bolt, B }; });
  if (d >= E.bolt.n) return []; const H = E.B.filter(b => d >= b.at).map(b => round(b.x, b.y, b.r * [.4, .68, .9, 1, 1.08, 1.16, 1.24, 1.32, 1.4][Math.min(8, d - b.at)], { seed: b.seed, nicks: 3, deep: .12 })), eat = H.length ? any(H) : null;
  return E.bolt.draw(d).map((l, i) => eat ? { ...l, f: (x, y) => Math.max(l.f(x, y), -eat(x, y) + (i ? 4.5 : 0)) } : l); }
function goroskid(d, { f }) { const e = once('skid' + f, () => Studio.make('spray', { ...GENS.spray.presets[0].set, angle: Math.round(deg(f)), seed: 4, light: '#e0d6c3', dark: '#94866f', reach: 175, lumps: 4, width: 38, spread: f < -.1 ? 60 : 95, torn: 90, kick: 40, slivers: 26, n: 12 })); return d < e.n ? e.draw(d) : []; }

/* W, in his red. The scream, drawn from above for the street, 150 to its edge: a torn ring that is there at once and stops exactly where it hurts, three claws of very different sizes that open it from the middle,
   and two drawings later the echo inside, one long arc and one short one across from it */
const GORE = { light: '#fff1e6', mid: '#ff4a3c', dark: '#8d0a1e', ringLight: '#e2293a', ringDark: '#7d0b1e', glowCol: '#c01020' };
const rage = (seed, turn, more) => Studio.make('sweep', { ...GENS.sweep.presets[0].set, ...GORE, mid: '#e2293a', flat: 100, rise: 0, hook: 60, tall: 80, seed, angle: turn, ...more });
function goroscream(d) { const E = once('scream', () => [[0, Studio.make('cres', { ...GENS.cres.presets[0].set, ...GORE, arrows: 3, spread: 360, hub: 0, rings: 1, ringSize: 121, ringWide: 60, reach: 140, pieces: 5, loose: 45, smoke: 0, scraps: 12, seed: 3, n: 15 })],
    [2, rage(2, 200, { reach: 92, round: 200, wide: 34, open: 80, n: 14, grow: 2, flames: 7 })], [3, rage(6, 20, { reach: 80, round: 120, wide: 22, open: 85, n: 11, grow: 2, flames: 5 })]]);
  d++; /* the game holds still at a hit: the ring is there in the first drawing */ return E.flatMap(([at, e]) => d >= at && d - at < e.n ? e.draw(d - at) : []); }
/* while W lasts his voice goes on round his feet: one arc after another tears open along the same circle, a long one (big) and a short one (small) in turn. The game says where each one starts */
function gorofury(d, { big }) { const e = once('fury' + big, () => big ? rage(2, 0, { reach: 150, round: 215, wide: 52, open: 80, n: 15, grow: 3, flames: 7 }) : rage(6, 0, { reach: 145, round: 160, wide: 42, open: 85, n: 12, grow: 2, flames: 5 })); return d < e.n ? e.draw(d) : []; }
/* R, on the street where he will come down: a bolt from the rim (0, 0) inward, thick at the rim, one fat bend and hair thin ends, there at once and then bitten apart on the same path. Three that are not alike, long, middle and short. small is blue for a friend, big is red for an enemy */
const FOE = { light: '#fff3ea', mid: '#ff7a4a', dark: '#c4201c' };
function gorowarn(d, big, id, set) { const e = once('warn' + id + big, () => Studio.make('strike', { ...GENS.strike.presets[0].set, ...STORM, ...(big ? FOE : {}), dust: 0, pool: 0, arcs: 0, strikes: 1, main: 1, lean: 0, rim: 48, stay: 4, breaks: 5, ...set, edge: big ? '#e8401c' : '#2f7ff0' }));
  return d < e.n ? e.draw(d).map(l => ({ ...l, glow: '' /* it would blur them on the bright circle */, f: (x, y) => l.f(-y, x) })) : []; }
const gorowarna = (d, { big }) => gorowarn(d, big, 'a', { seed: 15, high: 330, fat: 84, neck: 12, knees: 2, sway: 46, strands: 1, strand: 14, wide: 60, splits: 3 });
const gorowarnb = (d, { big }) => gorowarn(d, big, 'b', { seed: 26, high: 270, fat: 62, neck: 10, knees: 3, sway: 30, strands: 1, strand: 10, wide: 40, splits: 2 });
const gorowarnc = (d, { big }) => gorowarn(d, big, 'c', { seed: 40, high: 190, fat: 40, neck: 7, knees: 2, sway: 32, strands: 0, splits: 1 });
