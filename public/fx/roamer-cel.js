'use strict';
/* roamer in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   Style 2 is the old look made flat (flat.js), with new drawings for his basic attack, W and the fire of his E: the last part of this file.
   Style 5 (roamer-laser.js) has one drawn thing that leads each ability: a ghost cat with two tails that lands as a torn open cat's eye (basic attack), black cats with their tails up and torn claw marks (Q),
   the line of an earthquake meter standing up out of the street (W), a station clock, train tracks and his suitcase (E), chains of flat links with a padlock (R).
   RoamerDrawn holds where things are and when (cats, chains, the ticket) and the shapes of style 5 */
window.RoamerDrawn = D => {
  const { env, CARD, GROUND, UP, TAU, mix, clamp, out, dice, leave, pop } = D, CAM = [0, -UP[2], UP[1]], TALL = 190;
  /* the same spot on the screen, but in front of whoever stands there */
  const near = (C, d = 88) => C.map((v, i) => v + CAM[i] * d);
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* a drawing that lies along the way from A to B and faces the camera */
  const facing = (A, B) => { const d = B.map((v, i) => v - A[i]), u = unit(d); let v = unit(cross(CAM, u)); if (v[1] * UP[1] + v[2] * UP[2] < 0) v = v.map(q => -q); return { b: { u, v }, len: Math.hypot(...d) }; };
  const place = u => env.POS ? env.POS(u) : [u.x, u.y];
  /* only as long as he winds up: a stun ends it. a: seconds, f(where it is, k from 0 to 1) */
  const calling = (e, f, color) => { const u = e.u; D.play({ x: e.x, y: e.y }, e.d, (q, t, k) => { if (u.dead || t > .15 && !u.cast) return false; f(q, t, k); }, { color }); };

  /* ---------- Q: the pack, the same one as in the current look, and how far its front and its tail are ---------- */
  const pack = (e, look) => { const u = e.u, [x, y, z] = env.roamSpot(u, 'case'), dx = e.x + e.dx * e.r - x, dy = e.y + e.dy * e.r - y; return env.catPack({ x, y, z, dx, dy, reach: Math.hypot(dx, dy), deg: e.deg, time: e.d, n: 7, look }); };
  const run = (e, t) => { const s = v => 1 - (1 - clamp(v / e.d, 0, 1)) ** 1.45, front = e.r * s(t), gone = leave(t, e.d * .8, e.d + .24); return { front, tail: mix(e.r * s(t - .19) * .9, front * .96, gone), gone, half: Math.tan(e.deg * D.RAD) }; };

  /* ---------- W: a circle pushed a little ahead, the same as quakeEdge in the rules ---------- */
  const oval = (dx, dy) => { const face = Math.atan2(dy, dx); return a => (.94 + .06 * Math.cos(a - face)); };
  /* the needle of an earthquake meter bent into a ring. calm: 1 a smooth ring, 0 it shakes the most. gaps: how many pieces are missing */
  const needle = (q, r, w, seed, calm, { from = 0, to = 1, n = 120, fat = .5 } = {}) => { const edge = q.edge, g = dice(q.seed + seed), turn = g(0, TAU), H = Array.from({ length: n + 1 }, () => g(-1, 1)), P = []; for (let i = 0; i <= n; i++) { const f = i / n, a = turn + mix(from, to, f) * TAU, hard = Math.max(0, Math.sin(a * 3 + seed)) ** 2, z = (i % 2 ? 1 : -1) * (.35 + .65 * Math.abs(H[i])) * hard * (1 - calm), rr = r * edge(a) - Math.max(0, z) * w * 2.6 - Math.max(0, -z) * w * 1.1 /* never past the reach */, side = fat + (1 - fat) * (.5 + .5 * Math.cos(a * 2 + seed)), end = Math.min(1, f * 9, (1 - f) * 9); P.push([Math.cos(a) * rr, Math.sin(a) * rr, w * .5 * side * end, w * .5 * side * end]); } return P; };

  /* ---------- R: where the chains come from. Even on the screen, on the street and in the air. The first one comes out of his hand ---------- */
  const chains = (e, reach = 235, n = 6) => { const g = dice((e.t.id != null ? String(e.t.id).length : 1) + env.NOW % 50), [x, y] = place(e.t), hand = env.roamSpot(e.u, 'hand'), a0 = Math.atan2((hand[1] - y) * UP[1] + (hand[2] - 90) * UP[2], hand[0] - x), L = [{ mine: true, a: a0, wait: 0, s: g(0, 9) }];
    for (let i = 0; i < n; i++) { const a = a0 + (i + 1) / (n + 1) * TAU + g(-.13, .13), up = Math.sin(a), air = up > .25, z = air ? TALL * g(.75, 1.1) : 7, d = reach * g(.88, 1.14) * (1 - .14 * Math.abs(up)); L.push({ air, a, at: [Math.cos(a) * d, (up * d - (z - 90) * UP[2]) / UP[1], z], wait: g(0, .05), s: g(0, 9) }); }
    /* who breaks first when the time runs out. His own and one more hold until the end */
    L.slice(1).sort((p, q) => p.s - q.s).slice(1).forEach((c, i, l) => { c.early = 1 - i / l.length; }); return L; };
  /* one hold, from the throw to the break. draw(c, A, E, s, q): a chain from A to E. s: { out: how far it has come, since: seconds since it snapped tight, broke: seconds since it broke or -1 } */
  const hold = (e, color, draw, body, end) => { const T = e.t, L = chains(e), fly = e.u.def && e.u.def.kit.rFly || .18, all = e.d; let held = false, over = -1, snaps = 0;
    D.play({ x: e.x, y: e.y, dx: e.x - e.u.x, dy: e.y - e.u.y }, all + .6, (q, t) => { const [x, y] = place(T); if (over < 0) { q.x = x; q.y = y; if (T.stun > 0) held = true; if (T.dead || t >= all || (held || t > .6) && !(T.stun > 0)) over = t; } const since = t - fly, left = all - t, warn = (all - fly) * .42;
      for (const c of L) { let A = c.at ? [q.x + c.at[0], q.y + c.at[1], c.at[2]] : null; if (c.mine) { const [ux, uy] = place(e.u); c.off ||= (h => [h[0] - ux, h[1] - uy, h[2]])(env.roamSpot(e.u, 'hand')); if (over < 0 || !c.last) c.last = [ux + c.off[0], uy + c.off[1], c.off[2]]; A = c.last; }
        const E = [q.x + Math.cos(c.a) * 36, q.y - 6, 88 + Math.sin(c.a) * 26]; if (c.broke == null && (over >= 0 || c.early && since > .1 && left < c.early * warn)) { c.broke = t; if (over < 0) env.roamSnap({ x: (A[0] + q.x) / 2, y: (A[1] + q.y) / 2 }, snaps++); }
        /* it tugs now and then, a different one each time */
        const p = t / .55 + c.s, on = dice(c.s + Math.floor(p))() < .45, tug = on && since > .15 ? Math.exp(-(p % 1) * 5) * Math.min(1, (p % 1) * 14) : 0;
        draw(c, A, E, { out: since >= 0 ? 1 : clamp((t - c.wait) / (fly - c.wait), 0, 1) ** 1.3, t, since, tug, broke: c.broke == null ? -1 : t - c.broke }, q); }
      if (over < 0) { if (since > -.03) body(q, since, left); } else { q.E = [q.x, q.y, 92]; end(q, t - over); if (t - over > .55) return false; } }, { color }); };
  /* the middle line of a chain from A to E, as it hangs now: at(units from A) gives [along, aside] in its own drawing */
  const line = (A, E, s, c) => { const { b, len } = facing(A, E), long = s.broke >= 0 ? len * .6 * (1 - Math.min(1, s.broke / .16) ** 2) : len * s.out, at = d => { const f = clamp(d / len, 0, 1), mid = Math.sin(Math.PI * f); let y = s.since < 0 ? Math.sin(d * .04 - s.t * 38 + c.s) * 15 * (1 - s.out * .7) * mid : (Math.sin(s.since * 62 + c.s) * 15 * Math.exp(-s.since * 8) + Math.sin(f * 9 - s.t * 45) * 9 * s.tug + Math.sin(s.t * 47 + c.s * 3) * .9) * mid; if (s.broke >= 0) y += Math.sin(f * 6 + s.broke * 30) * 60 * s.broke * f; return [d, y]; }; return { b, len, long, at }; };

  /* ---------- E: the ticket. One q for each zone, however it was first seen ---------- */
  const R0 = 104, PAPER = 17; // the size of the hole and its clock, the same as in the current look, and half the ticket's width
  let thrown = new Map(), walks = new Map();
  const throwIt = (e, kit, tone) => { const w = { x: e.x, y: e.y, from: env.roamSpot(e.u, 'case'), fly: e.d, seed: env.NOW * 7 % 90 + 1, kit, tone, at: env.NOW }; thrown.set(e.u.id, w); return w; };
  /* the ticket that belongs to a zone. Never seen being thrown: it just walks there */
  const walkOf = (z, kit, tone) => { let w = walks.get(z); if (!w) { const id = z.own && typeof z.own === 'object' ? z.own.id : z.own; w = thrown.get(id); if (!w || env.NOW - w.at > 1.5 || Math.hypot(w.x - z.x, w.y - z.y) > 60) w = { x: z.x, y: z.y, from: [z.x, z.y, 40], fly: 0, seed: 7, kit, tone, at: env.NOW - z.t }; w.of = z.d - (z.t > .6 ? 0 : w.fly); walks.set(z, w); w.zone = z; if (walks.size > 30) walks.delete(walks.keys().next().value); } return w; };
  const endOf = (x, y) => { for (const [z, w] of walks) if (Math.hypot(w.x - x, w.y - y) < 60) { walks.delete(z); w.over = true; return w; } for (const [k, w] of thrown) if (!w.over && Math.hypot(w.x - x, w.y - y) < 60 && env.NOW - w.at < 9) { w.over = true; return w; } return null; };
  /* the paper, in the colors of the current one: red, two dark diamonds, gold ends. b: how it lies, m: its size, half: -1 or 1 for one half of a torn one, punch: a hole in it */
  const paper = (B, L, C, b, m = 1, { half = 0, punch = 0 } = {}) => { const w = PAPER * m, h = w * 1.66, x0 = half > 0 ? 0 : -h, x1 = half < 0 ? 0 : h, box = (a, c, k, color, l) => B.strip(l, C, b, [[a, 0, k, k], [c, 0, k, k]], color), rip = half ? w * .22 : 0; if (m < .05) return;
    if (half) B.strip(L, C, b, Array.from({ length: 7 }, (_, i) => { const y = (i / 6 * 2 - 1) * w, e = (i % 2 ? rip : -rip); return [half * e * .5, y, Math.abs(e) + 1, Math.abs(e) + 1]; }), '#fff3dc'); box(x0, x1, w, '#fbb834', L + 1); box(Math.max(x0, -h * .76), Math.min(x1, h * .76), w, '#cc2a26', L + 2);
    for (const s of [-1, 1]) if (!half || half === s) B.strip(L + 3, C, b, [[s * h * .02, 0, 0, 0], [s * h * .37, 0, w * .74, w * .74], [s * h * .72, 0, 0, 0]], '#3a2140'); if (punch) B.round(L + 4, C, b, w * .42 * punch, D.C.CORE); };
  /* held in the cat's mouth, and as it flutters */
  const level = a => ({ u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0] });
  /* ---------- his own shapes. Both styles draw the same ones: ink(C, b, pts, heat) is how a style paints one, dark(C, b, pts) is a dark piece on top of it.
     Every ability is led by one of them: a ghost cat with two tails and a cat's eye (basic attack), tails and torn claw marks (Q), the line of an earthquake meter (W), a station clock, train tracks and the suitcase (E), a padlock on chains (R) ---------- */
  /* a cat's tail: even all the way, a round tip, and the end curls up. w: how thick, sway: how far it swings, curl: how much its tip turns */
  const tail = (x, y, h, len, w, sway, ph, curl, n = 18) => { const P = []; for (let i = 0; i <= n; i++) { const f = i / n, k = w * Math.min(1, .7 + f * 2) * Math.min(1, (1 - f) * 6 + .12) ** .5; P.push([x, y, k, k]); const a = h + sway * Math.sin(f * 5.5 + ph) + curl * Math.max(0, f - .55) ** 1.4 * 4; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; } return P; };
  /* the ghost cat from above, the way it flies is to the right: a round nose, two ears laid back by the speed, two tails */
  const HEAD = [[37, 0], [34, 9], [25, 18], [11, 24], [2, 27], [-24, 50], [-27, 24], [-40, 17], [-56, 10], [-66, 0]];
  const ghost = (C, b, m, t, ink, dark, long = 1) => { for (const s of [-1, 1]) if (long > .05) ink(C, b, tail(-46 * m, s * 7 * m, Math.PI - s * .16, 170 * m * long, 9.5 * m, .75, -t * 24 + s, -s * 1.5), .5); const at = (k, o) => HEAD.map(([x, w]) => [(x * k + o) * m, 0, w * k * m, w * k * m]); ink(C, b, at(1, 0), 0); ink.lit(C, b, at(.74, 3)); ink.core(C, b, at(.44, 8)); for (const s of [-1, 1]) dark(C, b, [[5 * m, s * 15 * m, 0, 0], [12 * m, s * 11.5 * m, 4.6 * m, 4.6 * m], [23 * m, s * 5.5 * m, 0, 0]]); };
  /* two bright eyes on a running cat */
  const eyes = (p, m, a, ink) => { if (!m || a < .3) return; const b = D.along(Math.cos(p.a), Math.sin(p.a)), k = p.size / 68 * a, C = near([m.x ?? m[0], m.y ?? m[1], m.z ?? m[2]], 30); for (const s of [-1, 1]) ink(C, b, [[-26 * k, s * 12 * k, 0, 0], [-20 * k, s * 9 * k, 4 * k, 4 * k], [-11 * k, s * 5 * k, 0, 0]]); };
  /* a cat's eye, torn open by the hit: lopsided, with ragged lashes and one long corner the way the shot flew (to the right). open: 0 shut to 1 wide, slit: half the width of its pupil, which is a real hole. So it dies from the inside: the pupil grows until only the torn lids are left */
  const LIDS = [[-98, -9], [-72, 11], [-86, 27], [-46, 31, 1], [-33, 66], [-15, 43], [6, 47, 1], [31, 84], [36, 39], [62, 27], [124, 47], [86, 15], [176, 5], [94, -9], [110, -30], [58, -25], [30, -42, 1], [0, -47, 1], [-34, -39, 1], [-58, -27], [-76, -46], [-73, -17]], IRIS = [[-44, 4, 1], [-28, 27, 1], [-4, 39, 1], [26, 34, 1], [58, 19], [112, 6], [62, -9], [34, -28, 1], [2, -38, 1], [-28, -24, 1]], HOT = [[4, 33, 1], [24, 27, 1], [46, 9], [82, 4], [42, -9], [24, -22, 1], [4, -31, 1], [17, 0, 1]];
  const eye = (open, slit) => { const at = P => P.map(([x, y, r]) => [x * (.55 + .45 * open), y * open, r]), h = 35 * open, w = slit * (.4 + .6 * open), hole = [[-5, h], [-5 + w, h * .45, 1], [-5 + w, -h * .45, 1], [-5, -h], [-5 - w, -h * .45, 1], [-5 - w, h * .45, 1]], big = slit > 21; return { lids: D.shape(at(LIDS), [hole]), iris: big ? null : D.shape(at(IRIS), [hole]), hot: big || slit > 18 ? null : D.shape(at(HOT)), pupil: big ? null : D.shape(hole) }; };
  /* where it opens: on the near side of whoever is hit, clear of their body, so the pupil can be seen. Only its long corner goes through them. People are taller than wide, so it stays further off when it flies up or down the screen */
  const before = q => D.spot(near(q.E), q.w, -(58 + 62 * Math.abs(q.dy)), 0);
  /* how it opens, looks and dies, the same in both styles */
  const look = t => { const p = pop(t, .03), z = leave(t, .19, .42); return z >= 1 ? null : { ...eye(Math.max(.06, Math.min(1.1, p) * (1 - .45 * z)), t < .19 ? mix(17, 8, out(t / .12)) : mix(8, 37, out((t - .19) / .1))), z }; };
  /* where claws went through: three torn strips next to each other. Rough edges, no curve. k: how far they are ripped open, thin: 0 whole to 1 gone */
  const rips = (seed, k, thin) => { const g = dice(seed); return [[-31, 62, 10], [0, 84, 14], [30, 58, 9.5]].map(([o, l, w], j) => { const n = 9, P = [], to = clamp(k * 1.3 - j * .12, 0, 1); for (let i = 0; i <= n; i++) { const f = i / n, e = Math.min(1, f * 5 + .25, (1 - f) * 2.2), q = w * e * (1 - thin); P.push([o + g(-1.5, 1.5), l - 2 * l * f * to, q * (g() < .4 ? g(1.3, 1.9) : g(.6, .9)), q * (g() < .4 ? g(1.3, 1.9) : g(.6, .9))]); } return P; }); };
  /* the line of an earthquake meter that stands up out of the street in a ring round x, y. On the screen, so draw it on CARD at [x, y, 0] */
  const quakeLine = (edge, r, h, seed, w = 1, n = 88) => { const g = dice(seed), H = Array.from({ length: n }, (_, i) => (.12 + .88 * Math.max(0, Math.sin(i / n * TAU * 4 + seed)) ** 1.6) * g(.55, 1)); return Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, m = H[i % n], z = i % 2 ? h * m : 3, rr = r * edge(a) - Math.abs(Math.cos(a)) * (z - 3) * .55, k = (3.5 + h * m * .1) * w; return [Math.cos(a) * rr, Math.sin(a) * rr * UP[1] + z * UP[2], k, k]; }); };
  /* the same line straight across, w to each side */
  const shake = (seed, w, h, thick, n = 18) => { const g = dice(seed); return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, m = Math.sin(Math.PI * f) ** 1.3 * g(.5, 1); return [(f * 2 - 1) * w, (i % 2 ? 1 : -1) * h * m, thick * (.35 + m), thick * (.35 + m)]; }); };
  /* a station clock lying in the street: twelve marks and two blunt hands. big: the hand that says how much time is left, small: the one that races */
  const clock = (C, R, big, small, ink, pale = 1) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, far = i % 3 === 0, w = far ? 7 : 4, r0 = R * (far ? .66 : .74), r1 = R * .88; ink(C, GROUND, [[r0, 0], [mix(r0, r1, .5), 0], [r1, 0]].map(([r]) => [Math.cos(a) * r, Math.sin(a) * r, w, w]), pale * (far ? .5 : .2)); }
    for (const [a, l, w] of [[small, .6, 4.5], [big, .56, 8]]) ink(C, GROUND, [-.14, 0, .5, .94, 1].map((f, i) => [Math.cos(a) * R * l * f, Math.sin(a) * R * l * f, w * [.7, 1, .8, .62, .1][i], w * [.7, 1, .8, .62, .1][i]]), 1); };
  /* train tracks from a to b along the way q goes, each sleeper jumps up as the front passes it */
  const rails = (G, b, a, c, thin, ink) => { if (c - a < 12) return; for (let x = Math.ceil(a / 32) * 32; x < c; x += 32) { const k = pop((c - x) / 700, .03) * (1 - thin); ink(G, b, [[x, -31 * k, 5.5 * k, 5.5 * k], [x, 0, 5.5 * k, 5.5 * k], [x, 31 * k, 5.5 * k, 5.5 * k]], 0); } for (const s of [-1, 1]) ink(G, b, [0, .33, .66, 1].map(f => [mix(a, c, f), s * 17, 4.2 * (1 - thin), 4.2 * (1 - thin)]), 1); };
  /* the suitcase thrown open: two halves fall away to both sides of him. box(C, b, x0, x1, y0, y1, layer, color) */
  const openCase = (F, k, z, box) => { const h = 205 * (1 - z), w = 74 * (1 - z); if (h < 20) return; for (const s of [-1, 1]) { const b = D.turned(CARD, -s * 1.12 * k), C = D.spot(F, CARD, s * 14, 0); box(C, b, 0, s * w, 6, h, 2, 'DEEP'); box(C, b, s * 9, s * (w - 9), 16, h - 10, 3, 'DARK'); for (const f of [.27, .68]) box(C, b, 0, s * w, h * f, h * f + 15, 4, 'LIT'); } };
  /* a padlock. up: how far the bow is out, apart: 0 whole, more and its two halves fly off */
  const padlock = (C, b, m, up, apart, ink, dark) => { const bow = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * 17 * m, (17 + up * 16 + Math.sin(a) * 19) * m, 5.2 * m, 5.2 * m]; }); if (!apart) { ink(C, b, [[-17 * m, (4 + up * 16) * m, 5.2 * m, 5.2 * m], ...bow, [17 * m, 8 * m, 5.2 * m, 5.2 * m]], .4); ink(C, b, [[-28, 17], [-25, 21], [25, 21], [28, 17]].map(([x, w]) => [x * m, -7 * m, w * m, w * m]), 1); dark(C, b, [[0, 4, 5.5], [0, -3, 5.5], [0, -5, 2.6], [0, -18, 4.6]].map(([x, y, w]) => [x, y * m, w * m, w * m])); return; }
    for (const s of [-1, 1]) { const o = D.turned(b, -s * apart * 1.3), P = D.spot(C, b, s * 95 * apart, 70 * apart - 130 * apart * apart); ink(P, o, [[0, 16], [s * 8, 21], [s * 25, 21], [s * 28, 17]].map(([x, w], i) => [x * m, -7 * m + (i ? 0 : 3), w * m, w * m]), .8); ink(P, o, (s < 0 ? bow.slice(0, 6) : bow.slice(7)), .2); } };
  const clear = () => { thrown.clear(); walks.clear(); };
  return { facing, place, calling, pack, run, oval, needle, hold, line, R0, throwIt, walkOf, endOf, paper, level, clear, CAM, TALL, tail, ghost, look, before, rips, quakeLine, shake, clock, rails, padlock, openCase, near, eyes };
};
(window.Restyle ||= {})['roamer-cel'] = D => {
  const { clamp } = D, W = window.RoamerDrawn(D), NAMES = ['rcats', 'rflare', 'rbolt', 'rhit', 'rring', 'rspikes', 'rgo', 'rcome'], CRACKS = { ripples: 0, spikes: 0, light: 0 };
  /* Q is one drawing of dark ghost cats with lines of light, their bodies run on as ribbons (people/Cameron/drawn/roamcats.js, Cameron's pick, December 24). It goes from the suitcase to where the cone of the rules ends.
     The cat of E and R are the look he always had, made flat by flat.js. What is in here is drawn anew by people/Cameron/drawn/roamer.js and played 25 a second by drawn.js (Cameron's pick, December 23).
     Nothing slides: a shot in the air is a new drawing further on, and the ones before it stay where they were made and are eaten */
  const pose = (name, [x, y, z], dx, dy, o) => D.env.drawn({ name, x, y, z, dx, dy, turn: 1, quick: 1, ...o });
  return {
    off: ['hand', 'cats'], clear: W.clear, step() { for (const n of NAMES) D.env.drawnSoon(n); },
    basic: {
      loose() { /* the flare comes with the shot, below: he may still be turning, the shot knows the way */ },
      hit(u, t) { const [x, y] = W.place(t), [ux, uy] = W.place(u), d = Math.hypot(x - ux, y - uy) || 1, dx = (x - ux) / d, dy = (y - uy) / d; pose('rhit', [x - dx * 24, y - dy * 24, t.kind === 'champ' ? 92 : 55], dx, dy, { near: 90, size: t.kind === 'champ' ? .74 : .6, light: { x, y, color: '#7a2bf5', k: [1, .9, .7, .45, .25, .1] } }); } },
    shot: { auto(q, s) { if (!q.off) { const h = s.by ? D.env.roamSpot(s.by, 'hand') : [q.x, q.y, 95]; q.off = [h[0] - q.x, h[1] - q.y, h[2] - 95]; q.long = Math.max(1, q.far); q.n = -1; const [tx, ty] = s.f ? W.place(s.f) : [q.x + q.dx * q.long, q.y + q.dy * q.long]; q.way = [tx - h[0], ty - h[1]]; if (q.long > 90) pose('rflare', h, ...q.way); } const n = Math.floor(q.t * 25 + 1e-6); if (n === q.n) return; q.n = n; if (n < 2) return; /* the thorn of the flare is its front until here */ const k = clamp(1 - q.went / q.long, 0, 1); pose('rbolt', [q.C[0] + q.off[0] * k, q.C[1] + q.off[1] * k, 95 + q.off[2] * k], ...(k > .3 ? q.way : [q.dx, q.dy]), { big: n % 2, light: { x: q.C[0], y: q.C[1], color: '#7a2bf5', k: [.5] } }); } },
    show: {
      /* the sound, the suitcase and the timing stay in roamer.js: mine('cats') is off, so the old swarm is not drawn */
      roamcats(e) { const [x, y, z] = D.env.roamSpot(e.u, 'case'), [ux, uy] = W.place(e.u); D.env.drawn({ name: 'rcats', x, y, z, to: [ux + e.dx * e.r, uy + e.dy * e.r, 34], long: 640, light: { x: x + e.dx * 120, y: y + e.dy * 120, color: '#7a2bf5', k: [.8, 1, .9, .7, .5, .35, .2, .1] } }); return false; },
      /* W: rring is a circle of 320, moved a little ahead: that is quakeEdge. The cracks are the ones he always had, a mark on the street may stay and fade */
      roamquake(e) { const l = Math.hypot(e.dx, e.dy) || 1, dx = e.dx / l, dy = e.dy / l; D.env.quake({ x: e.x, y: e.y, dx, dy, reach: e.r, look: CRACKS }); pose('rring', [e.x + dx * e.r * .06, e.y + dy * e.r * .06, 6], dx, dy, { lie: 1, size: e.r * .94 / 320, light: { x: e.x, y: e.y, color: '#7a2bf5', k: [1.6, 1.6, 1.3, 1, .7, .4, .2] } }); pose('rspikes', [e.x, e.y, 8], 1, 0, { stand: 1 }); },
      /* E: ghost fire takes him, over him, and brings him back, behind him so he is seen at once. Everything else is still drawn by ticket.js */
      roamgo(e) { const [x, y] = W.place(e.u); pose('rgo', [x, y, 8], 1, 0, { stand: 1, near: 190, light: { x, y, color: '#7a2bf5', k: [.6, 1, 1.3, 1.2, 1, .7, .4, .2] } }); return false; },
      roamcome(e) { pose('rcome', [e.x, e.y + 26, 8], 1, 0, { stand: 1, light: { x: e.x, y: e.y, color: '#7a2bf5', k: [1.2, 1.5, 1.3, 1, .8, .5, .3, .2] } }); return false; } }
  };
};
