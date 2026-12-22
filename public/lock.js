/* Servo's lock-on: what the player playing Servo sees on the enemy he is attacking. Drawing only: it never touches the rules,
   never delays a shot, and knows only what this picture shows (units out of sight or dead are let go at once, where they were last seen).
   A reticle on the ground round the target.
   States: acquire (converges in about 0.1 s), track (still), fire (a short contraction with each servoshot, never adding up),
   subdued (his head still aims there, but he holds no contact), release (opens outward and fades). Only one lock at a time.
   Held: the rules say he is locked onto them (me.lk), so it stays fully lit while he drives. Losing contact, it loosens until the lock runs out.
   And the cyan arc on the street: how far he reaches right now, only while that is further than usual. With reach 2 a short piece in front of the one he is locked onto, with 3 the whole cone it holds for */
(root => {
  const K = {
    acquire: .1,      // seconds to converge
    release: .18,     // seconds to open and fade when switching, losing sight or the target dies
    disengage: .35,   // seconds to open and fade when he stops aiming there (the head keeps its aim this long)
    pulse: .07,       // seconds a firing pulse takes to fade (it is set, never added, so 2.5 shots a second stay readable)
    sub: .4,          // how visible a subdued lock is
    colour: '#dff8ff',   // COLOURS has two more to compare
    arc: '#36e2ff', arcIn: .1, arcOut: .22, arcFrom: 3, // the arc: its colour, seconds to come and go, and from how many units it shows
  };
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const COLOURS = { pale: '#dff8ff', red: '#ff4a3d', amber: '#ffb02e' };
  let X = null, L = null, R = null, lastShot = null, shown = new Set();

  /* once a picture, before drawing. me: the local champion; units: what the player sees; sv: W3.servo(me); dt: the game's picture time (0 when paused) */
  function update(dt, me, units, sv, pos, tar) {
    shown = new Set(units.filter(u => !u.dead && !u.gone)); const on = me && me.key === 'servo' && !me.dead;
    if (R) { R.t += dt; if (R.t >= R.d) R = null; }
    arc(on ? me : null, dt, pos); if (X) X.tar = tar; /* his own tar is down: the arc steps back, or it looks like a part of W */ if (!on) { L = null; R = null; return; }
    const o = me.order, ord = o && (o.k === 'attack' || o.k === 'amove') && o.t && shown.has(o.t) ? o.t : null, head = sv && sv.target && shown.has(sv.target) && sv.target.team !== me.team ? sv.target : null;
    const mine = me.lkG > 0 && me.lk && shown.has(me.lk) ? me.lk : null, want = ord || mine || head, grace = me.def && me.def.kit.pGrace || 1, loose = u => u !== mine ? 1 : 1 - cl(me.lkG / grace * 1.08, 0, 1); // loose: 0 in contact, up to 1 as the lock runs out
    const back = R && want && R.u === want ? cl(1 - R.t / R.d, 0, 1) : null; // the one it is letting go, before a new release replaces it
    if (L && L.u !== want) { let d = K.release; if (!want && shown.has(L.u) && !L.u.dead) d = K.disengage; letGo(L, d); L = null; }
    if (want && !L) { L = { u: want, k: back != null ? back : 0, p: 0, sub: ord ? 0 : loose(want), seen: null }; if (R && R.u === want) R = null; } // back on the one it was letting go: carry on, no restart
    if (!L) return;
    L.k = Math.min(1, L.k + dt / K.acquire + 1e-9); L.sub += ((ord ? 0 : loose(want)) - L.sub) * Math.min(1, dt * 18); L.p = Math.max(0, L.p - dt / K.pulse);
    const f = sv && sv.fired; if (f && f.t !== lastShot) { lastShot = f.t; if (L.k >= .5) L.p = 1; }
    const [x, y] = pos(L.u); L.seen = { x, y, r: L.u.r }; }
  /* let go: a ghost that opens outward and fades where the target was last seen */
  function letGo(l, d) { R = { u: l.u, t: 0, d, seen: l.seen, sub: l.sub }; }
  /* X: the arc as it is drawn now. r0: his usual reach, e: how much further, a: which way, w: half its width (radians), k: how visible */
  function arc(me, dt, pos) { const m = me && me.def ? me.def.kit.pReach : 0, t = me && me.lk, sees = t && shown.has(t), live = me && me.lkG > 0 && me.ext > K.arcFrom && (m === 3 || (m === 2 && (sees || (X && X.id === t))));
    if (live) { const [x, y] = pos(me), r0 = me.range + me.r, id = m === 3 ? 'cone' : t; if (!X || X.id !== id) X = { id, k: 0, e: 0 }; let a = me.lkA || 0; if (m === 2 && sees) { const [tx, ty] = pos(t); a = Math.atan2(ty - y, tx - x); }
      X.e += (me.ext - X.e) * (1 - Math.exp(-dt * 22)); Object.assign(X, { x, y, r0, a, cone: m === 3, w: m === 3 ? me.def.kit.pCone * Math.PI / 360 : Math.atan(((t ? t.r : 50) + 52) / (r0 + X.e)) }); X.k += (cl(me.lkG / (me.def.kit.pGrace || 1) * 1.25, 0, 1) - X.k) * Math.min(1, dt / K.arcIn); }
    else if (X) { if (me) [X.x, X.y] = pos(me); X.k -= dt / K.arcOut; X.e *= Math.exp(-dt * 9); if (X.k <= 0) X = null; } }
  function drawArc(pen) { const r = X.r0 + X.e, a0 = X.a - X.w, a1 = X.a + X.w, at = (a, d) => [X.x + Math.cos(a) * d, X.y + Math.sin(a) * d], al = cl(X.k, 0, 1) * cl(X.e / 24, .5, 1) * (X.tar ? .4 : 1), part = (b0, b1, k) => { if (b1 - b0 < .004) return; pen.alpha = al * k; pen.circ(X.x, X.y, r, Math.max(3, Math.ceil((b1 - b0) * 26)), 0, b0, b1); pen.st(K.arc, 4.2); };
    /* it leaves room for the ring on the target, so the two never cross */
    let g0 = 9, g1 = 9; if (L && L.seen) { const dx = L.seen.x - X.x, dy = L.seen.y - X.y, d = Math.hypot(dx, dy), R1 = L.seen.r + 24, c = (d * d + r * r - R1 * R1) / (2 * d * r); if (d > 1 && Math.abs(c) < 1) { const h = Math.acos(c), m = X.a + Math.atan2(Math.sin(Math.atan2(dy, dx) - X.a), Math.cos(Math.atan2(dy, dx) - X.a)); g0 = m - h; g1 = m + h; } }
    const cut = (b0, b1, k) => { if (g1 <= b0 || g0 >= b1) part(b0, b1, k); else { part(b0, Math.max(b0, g0), k); part(Math.min(b1, g1), b1, k); } };
    if (X.cone) for (let i = 0; i < 12; i++) { const s = (a1 - a0) / 12, q = Math.abs(i - 5.5) / 5.5; cut(a0 + i * s, a0 + (i + 1) * s, 1 - .85 * q * q); } // brightest where the arm points, gone at the sides
    else { cut(a0, a1, 1); pen.alpha = al; for (const a of [a0, a1]) { const p = at(a, r - 12), q = at(a, r); pen.line(p[0], p[1], q[0], q[1], K.arc, 4.2); } } }
  function hides(me) { return me && me.key === 'servo'; } // the red ring stays off: the reticle shows the same thing

  /* the reticle, drawn with the street pen so people stand in front of it */
  function ground(pen) { const was = pen.halo; pen.halo = true; if (X && X.k > .01) drawArc(pen);
    if (L && L.seen) reticle(pen, L.seen, ease(L.k), L.p, L.sub, 0);
    if (R && R.seen) reticle(pen, R.seen, 1, 0, R.sub, R.t / R.d);
    pen.halo = was; pen.alpha = 1; }
  function reticle(pen, s, e, p, sub, out) { const r0 = s.r + 16, r = r0 * (1 + 1.1 * (1 - e) + .5 * ease(out)) - 4 * p, spin = (1 - e) * Math.PI / 4, a = e * (1 - out) * (1 - sub * (1 - K.sub));
    if (a <= .01) return; pen.alpha = cl(a * (.8 + .2 * p), 0, 1);
    for (let i = 0; i < 4; i++) { const m = spin + Math.PI / 4 + i * Math.PI / 2, h = .5; pen.circ(s.x, s.y, r, 10, 0, m - h, m + h); pen.st(K.colour, 2.6 + p); }
    if (sub < .5) { pen.alpha = cl(a * (1 - 2 * sub), 0, 1); for (let i = 0; i < 4; i++) { const m = spin + i * Math.PI / 2, c = Math.cos(m), q = Math.sin(m), a0 = r + 9 - 5 * p, a1 = r - 1; pen.line(s.x + c * a0, s.y + q * a0, s.x + c * a1, s.y + q * a1, K.colour, 2.5 + p); } } }

  /* for tests and the champions page */
  const state = () => ({ lock: L && { u: L.u, k: L.k, p: L.p, sub: L.sub }, ghost: R && { u: R.u, t: R.t, d: R.d }, arc: X && { ...X } });
  root.ServoLock = { K, COLOURS, update, ground, hides, state, reset() { X = null; L = null; R = null; lastShot = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
