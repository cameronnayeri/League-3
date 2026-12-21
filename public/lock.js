/* Servo's lock-on: what the player playing Servo sees on the enemy he is attacking. Drawing only: it never touches the rules,
   never delays a shot, and knows only what this picture shows (units out of sight or dead are let go at once, where they were last seen).
   Four looks to compare, picked on the champions page (Lock-on): a, the old red ring; b, optical brackets; c, a ground reticle; d, brackets and a faint targeting line.
   States: acquire (converges in about 0.1 s), track (still), fire (a short contraction with each servoshot, never adding up),
   subdued (he was told to move but his head still aims there), release (opens outward and fades). Only one lock at a time. */
(root => {
  const S = { style: 'c' }; // C was picked (2026-12-21). A, B and D stay to compare
  const K = {
    acquire: .1,      // seconds to converge
    release: .18,     // seconds to open and fade when switching, losing sight or the target dies
    disengage: .35,   // seconds to open and fade when he stops aiming there (the head keeps its aim this long)
    pulse: .07,       // seconds a firing pulse takes to fade (it is set, never added, so 2.5 shots a second stay readable)
    sub: .4,          // how visible a subdued lock is
    colour: '#dff8ff', dark: 'rgba(6,14,22,.55)',
  };
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  let L = null, R = null, lastShot = null, shown = new Set();

  /* once a picture, before drawing. me: the local champion; units: what the player sees; sv: W3.servo(me); dt: the game's picture time (0 when paused) */
  function update(dt, me, units, sv, pos, high) {
    shown = new Set(units.filter(u => !u.dead && !u.gone)); const on = me && me.key === 'servo' && !me.dead && S.style !== 'a';
    if (R) { R.t += dt; if (R.t >= R.d) R = null; }
    if (!on) { L = null; R = null; return; }
    const o = me.order, ord = o && (o.k === 'attack' || o.k === 'amove') && o.t && shown.has(o.t) ? o.t : null, head = sv && sv.target && shown.has(sv.target) && sv.target.team !== me.team ? sv.target : null;
    const want = ord || head;
    const back = R && want && R.u === want ? cl(1 - R.t / R.d, 0, 1) : null; // the one it is letting go, before a new release replaces it
    if (L && L.u !== want) { let d = K.release; if (!want && shown.has(L.u) && !L.u.dead) d = K.disengage; letGo(L, d); L = null; }
    if (want && !L) { L = { u: want, k: back != null ? back : 0, p: 0, sub: ord ? 0 : 1, seen: null }; if (R && R.u === want) R = null; } // back on the one it was letting go: carry on, no restart
    if (!L) return;
    L.k = Math.min(1, L.k + dt / K.acquire + 1e-9); L.sub += ((ord ? 0 : 1) - L.sub) * Math.min(1, dt * 18); L.p = Math.max(0, L.p - dt / K.pulse);
    const f = sv && sv.fired; if (f && f.t !== lastShot) { lastShot = f.t; if (L.k >= .5) L.p = 1; }
    const [x, y] = pos(L.u); L.seen = { x, y, r: L.u.r, h: high(L.u) * .7 + (L.u.z || 0), z: L.u.z || 0 }; L.from = sv && sv.rig ? sv.rig.muzzle : null; }
  /* let go: a ghost that opens outward and fades where the target was last seen */
  function letGo(l, d) { R = { u: l.u, t: 0, d, seen: l.seen, sub: l.sub, style: S.style }; }
  function hides(me) { return me && me.key === 'servo' && S.style !== 'a'; } // the old red ring stays off while a new look shows the same thing

  /* the ground reticle (c), drawn with the street pen so people stand in front of it */
  function ground(pen) { if (S.style !== 'c') return; const was = pen.halo; pen.halo = true;
    if (L && L.seen) reticle(pen, L.seen, ease(L.k), L.p, L.sub, 0);
    if (R && R.style === 'c' && R.seen) reticle(pen, R.seen, 1, 0, R.sub, R.t / R.d);
    pen.halo = was; pen.alpha = 1; }
  function reticle(pen, s, e, p, sub, out) { const r0 = s.r + 16, r = r0 * (1 + 1.1 * (1 - e) + .5 * ease(out)) - 4 * p, spin = (1 - e) * Math.PI / 4, a = e * (1 - out) * (1 - sub * (1 - K.sub));
    if (a <= .01) return; pen.alpha = cl(a * (.8 + .2 * p), 0, 1);
    for (let i = 0; i < 4; i++) { const m = spin + Math.PI / 4 + i * Math.PI / 2, h = .5; pen.circ(s.x, s.y, r, 10, 0, m - h, m + h); pen.st(K.colour, 2.6 + p); }
    if (sub < .5) { pen.alpha = cl(a * (1 - 2 * sub), 0, 1); for (let i = 0; i < 4; i++) { const m = spin + i * Math.PI / 2, c = Math.cos(m), q = Math.sin(m), a0 = r + 9 - 5 * p, a1 = r - 1; pen.line(s.x + c * a0, s.y + q * a0, s.x + c * a1, s.y + q * a1, K.colour, 2.5 + p); } } }

  /* the brackets (b, d) and the targeting line (d), in screen space on the flat layer under the health bars. P(x, y, z) gives [screen x, y, scale] */
  function screen(g, P) { if (S.style !== 'b' && S.style !== 'd') return; g.save(); g.lineCap = 'square';
    if (L && L.seen) { if (S.style === 'd' && L.from) line(g, P, L, ease(L.k)); brackets(g, P, L.seen, ease(L.k), L.p, L.sub, 0); }
    if (R && (R.style === 'b' || R.style === 'd') && R.seen) brackets(g, P, R.seen, 1, 0, R.sub, R.t / R.d);
    g.restore(); }
  function brackets(g, P, s, e, p, sub, out) { const a = e * (1 - ease(out)) * (1 - sub * (1 - K.sub)); if (a <= .01) return;
    const [bx, by, q] = P(s.x, s.y, s.z), [, ty] = P(s.x, s.y, s.h), hw = Math.max(11, s.r * 1.15 * q), top = ty - 3, bot = by + 4, cy = (top + bot) / 2, hh = Math.max(14, (bot - top) / 2);
    const k = (1 + .9 * (1 - e)) * (1 + .12 * sub) * (1 + .6 * ease(out)) * (1 - .1 * p), w2 = hw * k, h2 = hh * k, c = cl(Math.min(w2, h2) * .38 * (1 - .3 * sub), 5, 15);
    const path = () => { g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = bx + sx * w2, y = cy + sy * h2; g.moveTo(x - sx * c, y); g.lineTo(x, y); g.lineTo(x, y - sy * c); } };
    g.globalAlpha = a; path(); g.strokeStyle = K.dark; g.lineWidth = 4 + p; g.stroke();
    g.globalAlpha = cl(a * (.85 + .3 * p), 0, 1); path(); g.strokeStyle = K.colour; g.lineWidth = (sub > .5 ? 1.5 : 2) + p; g.stroke(); g.globalAlpha = 1; }
  /* a hair-thin line from his emitter head: a quick scan out to the target as it locks, then barely there. Never while subdued, dimmer as he fires so it never reads as a shot */
  function line(g, P, l, e) { const f = l.from, s = l.seen, A = P(f[0], f[1], f[2]), B = P(s.x, s.y, s.z + (s.h - s.z) * .55), a = (1 - l.sub) * (1 - .8 * l.p); if (a <= .01) return;
    const lx = A[0] + (B[0] - A[0]) * e, ly = A[1] + (B[1] - A[1]) * e; g.globalAlpha = .32 * a; g.strokeStyle = K.colour; g.lineWidth = 1.2; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(lx, ly); g.stroke(); g.setLineDash([]);
    if (e < 1) { const t0 = Math.max(0, e - .25); g.globalAlpha = .7 * a; g.lineWidth = 1.5; g.beginPath(); g.moveTo(A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0); g.lineTo(lx, ly); g.stroke(); }
    g.globalAlpha = 1; }
  /* for tests and the champions page */
  const state = () => ({ lock: L && { u: L.u, k: L.k, p: L.p, sub: L.sub }, ghost: R && { u: R.u, t: R.t, d: R.d } });
  root.ServoLock = { S, K, update, ground, screen, hides, state, reset() { L = null; R = null; lastShot = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
