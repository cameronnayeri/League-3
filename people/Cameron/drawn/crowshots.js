/* Rook's shots, drawn again on January 2, 2027 after Cameron found the first ones too thin. They are made with the generators of the particle studio (kit.js, studio/muzzle.js, star.js, comet.js, pierce.js, sparkhit.js),
   because that look is what Cameron wants. Numbers as on the second page of gun clips.
     crowpfla, flb, flc    the quick shots of her Q, the strong look: two torn flashes that shoot on as bars (1, and 14 and 36, Devil May Cry), a star that breaks (3)
     crowpbolt             the bullet: thick and round in front (23, Blue Archive), with a tail that tears into orange and dark scraps (5)
     crowptrail            splinters along the way it took (24, Fate/strange Fake) and one pale ribbon that curled round it (14)
     crowphita             the hit: it stands flat against them, then long blades come out behind (6)
     crowphitb             the same moment as a burst of long blades. It opens from the middle and the blades bend as they leave (29, Solo Leveling, and 33, Sword Art Online II)
     crowphitc             a small lopsided fan of sparks, for minions (7, and 31, Fate/strange Fake, and 34, Sword Art Online II)
     crow...               the gun made of light while Q is on. Its flash falls apart into wisps (8, and 40, D.Gray-man), the shot is a white drop with strands blown back off it (11, and 57, Bleach),
                           the strands stay in the air as pieces of ribbon (10), and the hit is a needle out of their back (13) or a storm of curved shards (56, Bleach)
     crowy..., crowb...    her basic attack without Q, yellow and blue: fl, bolt, trail, hit. The plain versions of the same clips, because the strong ones were too much for every shot:
                           one tongue (1), a drop with one tail (23), a line that breaks into dashes (24) and a few straight lines out of their back (6 and 13)
     crowsform             that gun comes: strands weave in from all sides and close on it (42, Guilty Crown, and 41, Soul Eater)
     crowsgone             and goes: the same backwards, it comes apart into its strands
   Everything points to the right, the game turns it. The muzzle, the tip of the bullet and the spot that is hit are at 0, 0 */
const SHOT = {}, preset = (key, name) => GENS[key].presets.find(p => p.name === name).set;
const gunFx = (id, key, name, set) => SHOT[id] ||= Studio.make(key, { ...preset(key, name), ...set, angle: 0 });
const put = (e, d, x = 0, y = 0) => d < 0 || d >= e.n ? [] : e.draw(d).map(l => ({ ...l, f: (X, Y) => l.f(X - x, Y - y) }));
const at = (a, r, x = 0, y = 0) => [x + Math.cos(a) * r, y + Math.sin(a) * r], RAD = Math.PI / 180;
const SUN = { light: '#fffbe2', mid: '#ffd23a', dark: '#f08a12', second: '#ff9d1e', glowCol: '#ffb000', glowCol2: '#d86a00', ink: '#6b3206' };
const FIRE = { light: '#fff3dc', mid: '#ff9a2e', dark: '#f0380c', second: '#ff5a1e', glowCol: '#ff5a10', glowCol2: '#c42a06', ink: '#5a1408' };
const GHOST = { light: '#f0fbff', mid: '#5cc4ff', dark: '#2456d8', second: '#3d6ff0', glowCol: '#1f7dff', glowCol2: '#1a3fd0', ink: '#14265f' };

const shots = (id, C) => {
  /* the first drawing of a muzzle burst is a spark too small to see here: start with the second */
  const from1 = (...a) => d => put(gunFx(...a), d + 1);
  const bars = from1(id + 'a', 'muzzle', 'Speed bars', { ...C, long: 165, wide: 54, hand: 34, spikes: 5, spread: 55, pull: 11, grow: 2, eat: 4, last: 6, seed: 3, scraps: 6, scrapSize: 130 });
  const cloud = from1(id + 'b', 'muzzle', 'Small smoke', { ...C, long: 145, wide: 44, spikes: 4, spread: 50, pull: 10, lumps: 3, smoke: 46, grow: 2, eat: 4, last: 9, seed: 6, smokeMid: '#a59a8d', dark: '#5b534b' });
  const star = from1(id + 'c', 'star', 'Small', { ...C, size: 135 });
  /* the head stays at 0, the tail is new in each drawing. 9 is where its loop starts */
  const bolt = d => put(gunFx(id + 'd', 'comet', 'Bolt', { ...C, stays: 1, head: 17, long: 165, speed: 44, body: 72, finH: 32, finL: 110, fins: 110, teeth: 3, dashes: 8, dashL: 55, life: 5, round: 6 }), d + 7, -17 * .4 - 12 - 44 * 0);
  const hita = d => put(gunFx(id + 'e', 'pierce', 'Small', { ...C, hit: 118, blade: 158, body: 60, flat: 1 }), d + 1 /* right through at once */);
  const hitc = d => put(gunFx(id + 'f', 'sparkhit', 'Small', { ...C, size: 115 }), d);
  return { bars, cloud, star, bolt, hita, hitc };
};

/* ---------- a burst that opens from its middle ---------- */
/* each blade: [degrees, how far its point gets, half as wide, how much it bends on the way, when it is gone]. By hand: two long ones that lead, a close pair beside each, hardly any back toward her */
const BURST = [[-8, 176, 17, .3, 8], [7, 128, 11, .2, 6], [31, 152, 14, .5, 8], [45, 96, 8, .55, 5], [-36, 118, 12, -.35, 7], [-50, 148, 9, -.6, 8], [74, 112, 9, .7, 7], [-83, 84, 9, -.7, 6], [112, 62, 7, .7, 5], [158, 92, 8, -.5, 6], [-132, 70, 8, .6, 5]];
const burst = C => d => {
  if (d > 7) return [];
  const grow = [.5, .94, 1, 1.05, 1.09, 1.12, 1.15, 1.17][d], turnBy = [0, .04, .14, .3, .48, .66, .84, 1][d];
  /* a blade is one long curved stroke. Its foot walks out at its own pace, so the middle opens as an uneven star and never as a ring */
  const blades = (k, less, back) => any(BURST.map(([a, l, w, b, end], i) => {
    if (d >= end) return () => FAR;
    const h = a * RAD, r1 = l * grow * back, go = clamp((d - 1 - (i * 7 % 5) * .22) / (end - 1)), r0 = r1 * .8 * go ** .75, age = d / end;
    return line(along(16, u => { const r = mix(r0, r1, u), q = r / (l * grow), fat = go <= 0 ? (1 - u) ** .8 * 1.3 : (u < .3 ? mix(.25, 1, u / .3) : ((1 - u) / .7) ** .9); return [...at(h + b * turnBy * 2 * q * q - b * turnBy * .5, r), w * (1 - age * .6) * fat * k - less]; }));
  }));
  /* the solid middle is a lump that leans the way the bullet went. In the third drawing a big bite from behind has taken most of it */
  const core = k => d > 2 ? null : d === 2 ? cut(round(20, 2, 40 * k, { seed: 5, nicks: 4, deep: .2, s: 1.25 }), round(2, 4, 37, { s: 1.3, rot: .2, seed: 9, nicks: 3, deep: .25 })) : round(8, 1, (d ? 38 : 26) * k, { seed: 5, nicks: 4, deep: .22, s: 1.3 });
  const whole = (k, less, back, c) => { const o = core(c), f = blades(k, less, back); return o ? melt([f, o], 8) : f; }, L = [];
  if (d < 7) L.push({ col: C.dark, f: shift(whole(1.12, 0, 1, 1), -3, -4), glow: C.glowCol2 });
  L.push({ col: C.mid, f: whole(1, 0, 1, 1), glow: C.glowCol });
  if (d < 6) L.push({ col: C.light, f: shift(whole(.62, d * .3, [.84, .84, .82, .8, .78, .76][d], .8), 1, 2), glow: C.glowCol });
  /* a few loose splinters, thrown late */
  const S = [[20, 130, 30, 3.4, 2], [-44, 126, 24, 3, 2], [-18, 160, 18, 2.8, 3], [150, 92, 16, 2.4, 3]].map(([a, r, l, w, t]) => { const e = d - t; if (e < 0 || e > 5) return () => FAR; const h = a * RAD + e * .05, R = r + 34 * (1 - .7 ** e); return line(leaf(...at(h, R), ...at(h + .07, R + l), w * (1 - e / 6))); });
  L.push({ col: C.dark, f: any(S), glow: C.glowCol2 });
  return L;
};

/* ---------- the shot of the gun made of light ---------- */
/* strands: [side, how long, half as wide, how much it waves, its own beat]. They hang on the drop and are blown back */
const HAIR = [[-15, 172, 5, 9, 0], [-7, 226, 6.5, 6, 2.1], [3, 190, 5.5, 8, 4], [12, 150, 5, 10, 1.2], [19, 92, 3.6, 7, 3.1], [-21, 84, 3.4, 8, 5.2]];
function crowbolt(d) {
  const t = d / 6 * TAU, strand = (k, short) => any(HAIR.map(([s, l, w, v, b], i) => line(along(18, u => { const far = l * short * (1 + .1 * Math.sin(t + b * 2)); return [-20 - far * u, s * (.55 + 1.1 * Math.sin(Math.min(1, u * 1.7) * 1.5)) + v * u * Math.sin(u * 7 - t + b), (w * (1 - u) ** .8 * (1 + .45 * Math.sin(u * 11 - t * 2 + b * 3))) * k - u * 1.1]; }))));
  const drop = k => ink([[6, 0, -.05], [-9, 15 * k, -.05], [-34, 14 * k, .02], [-96 * k, 3, 0], [-60, -3, 0], [-36, -13 * k, -.03], [-10, -15 * k, -.05]]);
  return [{ col: GHOST.dark, f: strand(1.35, 1), glow: GHOST.glowCol2 }, { col: GHOST.mid, f: any([drop(1.18), strand(.9, .84)]), glow: GHOST.glowCol }, { col: GHOST.light, f: any([shift(drop(.84), -1, 1), strand(.42, .5)]), glow: GHOST.glowCol }];
}

/* ---------- what stays where a shot flew. 500 long, the game stretches it ---------- */
const WAY = 500;
/* splinters: [where, side, how long, half as wide, lean, when it is gone]. More and heavier toward the far end, none alike */
const CHIPS = [[-236, 2, 62, 2.6, .02, 3], [-170, -7, 92, 4, -.05, 5], [-118, 8, 34, 2.4, .2, 4], [-84, -2, 132, 5, .02, 6], [-10, 12, 44, 3, .24, 5], [6, -9, 84, 4, -.1, 6], [64, 3, 150, 7, .02, 7], [118, -13, 46, 3.4, -.24, 5], [150, 12, 62, 4, .16, 6], [200, -5, 50, 5, -.04, 7]];
const splinters = C => d => {
  const L = [], grow = (k, less) => any(CHIPS.map(([x, y, l, w, a, end], i) => { const e = d / end; if (e >= 1) return () => FAR; const out = d * (y > 0 ? 1.7 : -1.7) * (.6 + i % 3 * .4), from = l * .62 * e ** 1.4 /* eaten from behind */; return line(leaf(x + Math.cos(a) * from, y + out + Math.sin(a) * from, x + Math.cos(a) * l, y + out + Math.sin(a) * l, w * (1 - e * .55) * k - less, { at: .62, foot: .1 })); }));
  /* at first it is still one line, thick and thin */
  const rod = d < 2 ? line(along(50, u => [(u - .5) * WAY, 0, (2 + 5 * u) * (d ? .55 : 1) * (.7 + .5 * Math.sin(u * 31) * Math.sin(u * 13 + 1)) * Math.min(1, u * 9, (1 - u) * 12) - (d ? 1.3 * Math.sin(u * 47) ** 2 : 0)])) : null;
  /* the ribbon: one long lazy wave round the line, wide on top and thin below, and it tears at the thin places */
  const e = d / 8, rib = along(90, u => { const a = u * 11 + .6, s = Math.sin(a); return [(u - .46) * 430, s * (15 + 12 * u + 4.5 * d) + 2 * d, (2.6 + 1.9 * Math.cos(a - .5)) * Math.min(1, u * 6, (1 - u) * 6) * (1 - e * .6) - e * 2.2]; });
  if (d < 8) L.push({ col: C.pale, f: line(rib), see: .9 });
  L.push({ col: C.dark, f: shift(rod ? any([rod, grow(1.25, 0)]) : grow(1.25, 0), -1, -2.4), glow: C.glowCol2 }, { col: C.mid, f: rod ? any([rod, grow(1, 0)]) : grow(1, 0), glow: C.glowCol });
  if (d < 4) L.push({ col: C.light, f: rod ? any([line(along(40, u => [(u - .5) * WAY * .94, .6, (1.2 + 3 * u) * (d ? .4 : 1) * Math.min(1, u * 9, (1 - u) * 9)])), grow(.5, 0)]) : grow(.5, 0), glow: C.glowCol });
  return L;
};
/* pieces of ribbon: three strands that wave apart and break into unequal pieces, each ends in a hook */
const BANDS = [[0, 9, 7.5, 9, 0], [6, 15, 5, 12.5, 1.9], [-7, 13, 5.5, 10.6, 4.2]];
function crowtrail(d) {
  const e = d / 11, calm = 1 - (1 - e) ** 2, band = (k, less) => any(BANDS.map(([y, v, w, n, b], i) => line(along(110, u => {
    const x = (u - .5) * WAY, a = u * n + b, hurt = Math.sin(u * (9 + i * 3.1) + b * 2) * .6 + Math.sin(u * 23 + b) * .4;
    return [x + Math.cos(a * 1.7) * 9 * calm, y * (1 + calm) + Math.sin(a) * v * (.35 + 1.5 * calm) + calm * 7, (w * (1 - e * .45) * (.75 + .4 * Math.sin(a * 2.3)) * Math.min(1, u * 10, (1 - u) * 10)) * k - less - Math.max(0, hurt + .62 * (e * 2.2 - .75)) * 15 * Math.min(1, d / 2)]; }))));
  const L = [{ col: GHOST.dark, f: shift(band(1.3, 0), -2, -3), glow: GHOST.glowCol2 }]; if (d < 8) L.push({ col: GHOST.mid, f: band(.9, d * .12), glow: GHOST.glowCol }); if (d < 4) L.push({ col: GHOST.light, f: band(.5, d * .5), glow: GHOST.glowCol });
  return L;
}

/* ---------- the gun of light comes and goes. The middle of the gun is at 0, 0, it points to the right ---------- */
/* strands: [from where (degrees), how far out, how much it curls, half as wide, when it sets out, where it ends on the gun] */
const WEAVE = [[152, 130, 1.5, 7, 0, 34], [28, 112, -1.3, 6, .5, -22], [-74, 104, 1.5, 6.5, 1, 40], [96, 92, -1.6, 5, 1.5, 8], [-142, 122, -1.3, 6, 2, -30], [-20, 90, 1.5, 4.5, 2.5, 20]];
function crowsform(d) {
  const ropes = k => any(WEAVE.map(([a, r, c, w, t0, x], i) => { const g = (d - t0) / 6.5; if (g < 0 || g > 1.25) return () => FAR; const head = clamp(g * 1.5), tail = clamp(g * 1.5 - .5);
    return line(along(22, j => { const u = mix(tail, head, j), R = r * (1 - u) ** 1.15, h = a * RAD + c * u * 1.9; return [x * u + Math.cos(h) * R, Math.sin(h) * R * .8, w * k * Math.sin(Math.PI * clamp(j * .94 + .03)) ** .7 * (.55 + .6 * j)]; })); }));
  /* the gun as one bar of light: it fills from the grip to the muzzle, then it empties and leaves its upper edge */
  const e = d - 4, L = [{ col: GHOST.dark, f: shift(ropes(1.35), 0, -2), glow: GHOST.glowCol2 }, { col: GHOST.mid, f: ropes(1), glow: GHOST.glowCol }, { col: GHOST.light, f: ropes(.45), glow: GHOST.glowCol }];
  if (e >= 0 && e < 8) { const long = [-20, 24, 52, 58][e] ?? 60, h = [9, 13, 12, 9.5, 7, 5, 3.4, 2][e], bar = ink([[long + (e > 1 && e < 5 ? 26 - e * 3 : 0), 1, .03], [long * .4, h, .02], [-34, h * .9, .04], [-52, -h * 1.6, .05], [-30, -h * .7, .02], [long * .3, -h * .55, .03]]), b = e > 2 ? round(4 + e * 3, -h - 13 + e * 2, 15 + e * 1.6, { seed: 4, nicks: 2 }) : null, f = b ? cut(bar, b) : bar; L.push({ col: GHOST.mid, f, glow: GHOST.glowCol }); if (e < 5) L.push({ col: GHOST.light, f: (x, y) => f(x - 1, y - 1) + 2.4, glow: GHOST.glowCol }); }
  return L;
}
/* and the same backwards: the bar of light comes apart into its strands. No flame, because she only burns in Q */
const crowsgone = d => crowsform(9 - d);

/* ---------- her basic attack: one small simple shape for each part, so it stays quiet when she shoots all day (Cameron, January 2) ---------- */
/* hit: straight lines out of their back and nothing else. [side, lean, where its foot is, how long, half as wide, when it sets out, when it is gone]. One leads, the others are shorter and all differ */
const LINES = [[2, .02, 6, 112, 5.6, 0, 6], [-13, -.13, 14, 72, 4, 0, 5], [15, .17, 2, 58, 3.4, 1, 6], [-24, -.3, 4, 34, 2.6, 1, 5], [27, .36, 12, 26, 2.2, 0, 3]];
const calm = C => {
  const lines = (d, k) => any(LINES.map(([y, a, x, l, w, t0, end]) => { const e = (d - t0) / (end - t0); if (e < 0 || e >= 1) return () => FAR; const c = Math.cos(a), n = Math.sin(a), out = 1 - (1 - Math.min(1, e * 1.5 + .55)) ** 2, r0 = x + l * .95 * e ** 1.3, r1 = x + l * out * (1 + .12 * e); return line(leaf(c * r0, y + n * r0, c * r1, y + n * r1, w * (1 - e * .6) * k, { at: .3, foot: .25 })); }));
  const hit = d => { const L = [{ col: C.dark, f: shift(lines(d, 1.3), -1, -1.6), glow: C.glowCol2 }, { col: C.mid, f: lines(d, .95), glow: C.glowCol }];
    /* the bullet stands flat against them for two drawings */
    if (d < 2) { const flat = k => ink([[6 * k, 2, .02], [-3, [22, 27][d] * k, .05], [-7 * k, 0, .02], [-2, [-19, -24][d] * k, .05]]); L.push({ col: C.mid, f: flat([1, .7][d]), glow: C.glowCol }, { col: C.light, f: flat([.62, .36][d]), glow: C.glowCol }); }
    if (d < 4) L.push({ col: C.light, f: lines(d, .42), glow: C.glowCol }); return L; };
  /* one tongue out of the muzzle with a short spike on each side, gone in five drawings. It is eaten from the gun on */
  const fla = d => { const from = [0, 0, 16, 40, 62][d], to = [44, 74, 84, 92, 98][d], w = [11, 12, 8, 4.6, 2.4][d], side = [16, 27, 31, 0, 0][d];
    const f = k => any([line(leaf(from, 0, from + (to - from) * (k < .7 ? .8 : 1), 1.5, w * k, { at: .36, foot: .3 })), ...(side ? [line(leaf(from * .6 + 3, 2, side, side * .62, w * .34 * k)), line(leaf(from * .6 + 5, -2, side * .8, -side * .5, w * .28 * k))] : [])]);
    const L = [{ col: C.dark, f: shift(f(1.25), -1.5, -1.5), glow: C.glowCol2 }, { col: C.mid, f: f(1), glow: C.glowCol }]; if (d < 3) L.push({ col: C.light, f: f(.55), glow: C.glowCol }); return L; };
  /* the bullet: one drop with one thin tail */
  const bolt = d => { const t = d / 4 * TAU, drop = k => ink([[3, 0, -.05], [-8, 7.5 * k, -.04], [-44, 4 * k, .02], [-112 * (k > 1 ? 1 : k), 2 * Math.sin(t), 0], [-44, -4 * k, .02], [-8, -7.5 * k, -.04]]);
    return [{ col: C.dark, f: shift(drop(1.3), -3, -1), glow: C.glowCol2 }, { col: C.mid, f: drop(1), glow: C.glowCol }, { col: C.light, f: shift(drop(.55), -1, .4), glow: C.glowCol }]; };
  /* one thin line that breaks into a few dashes. More is left toward the far end */
  const DASH = [[-240, 120, 3], [-110, 74, 4], [-24, 128, 5], [116, 52, 5], [178, 66, 6]];
  const trail = d => { const f = (k, m) => any(DASH.map(([x, l, end]) => { const e = d / end; return e >= 1 ? () => FAR : line(leaf(x + l * .8 * e, 0, x + l, 0, (2.6 + x / 240 * .9) * (1 - e * .6) * k, { at: .6, foot: .2 })); }).concat(d < 1 ? [line(along(30, u => [(u - .5) * WAY, 0, (1 + 1.6 * u) * k * Math.min(1, u * 8, (1 - u) * 8)]))] : []));
    return [{ col: C.dark, f: shift(f(1.35), 0, -.8), glow: C.glowCol2 }, { col: C.mid, f: f(.9), glow: C.glowCol }]; };
  return { hit, fla, bolt, trail };
};
const SunLow = calm(SUN), GhostLow = calm(GHOST), Hot = shots('p', FIRE);
const crowyfl = SunLow.fla, crowybolt = SunLow.bolt, crowytrail = SunLow.trail, crowyhit = SunLow.hit, crowbfl = GhostLow.fla, crowbbolt = GhostLow.bolt, crowbtrail = GhostLow.trail, crowbhit = GhostLow.hit;
/* close and rough: shorter, much wider, and the bars come out of both sides */
const crowpfla = d => put(gunFx('pa', 'muzzle', 'Speed bars', { ...FIRE, long: 150, wide: 78, hand: 46, spikes: 6, spike: 130, spread: 60, pull: 12, grow: 2, eat: 3, last: 5, seed: 9, scraps: 7, scrapSize: 140 }), d + 1);
const crowpflb = d => put(gunFx('pb', 'muzzle', 'Speed bars', { ...FIRE, long: 165, wide: 66, hand: 40, spikes: 5, spike: 140, spread: 70, pull: 13, grow: 2, eat: 3, last: 5, seed: 14, scraps: 7, scrapSize: 140 }), d + 1);
const crowpflc = d => put(gunFx('pc', 'star', 'Small', { ...FIRE, size: 150, seed: 5 }), d + 1), crowpbolt = Hot.bolt, crowphita = Hot.hita, crowphitb = burst(FIRE), crowphitc = Hot.hitc, crowptrail = splinters({ ...FIRE, pale: '#ffdcb8' });
const ghostly = seed => d => put(gunFx('g' + seed, 'muzzle', 'Wisps', { ...GHOST, seed, long: 160, wide: 56, hand: 50, spikes: 4, spread: 55, pull: 11, wisps: 5, wispWidth: 11, dashes: 8, grow: 2, eat: 4, last: 9 }), d + 1);
const crowfla = ghostly(8), crowflb = ghostly(12), crowflc = ghostly(21), crowhitb = burst(GHOST);
const crowhita = d => put(gunFx('h', 'pierce', 'Needle', { ...GHOST, hit: 108, body: 60, blade: 185, flat: 1 }), d + 1), crowhitc = d => put(gunFx('hc', 'sparkhit', 'Small', { ...GHOST, size: 115 }), d);
