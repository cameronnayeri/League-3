/* Servo's lock-on: what the player playing Servo sees on the enemy he is attacking. Drawing only: it never touches the rules,
   never delays a shot, and knows only what this picture shows (units out of sight or dead are let go at once, where they were last seen).
   A reticle on the ground round the target.
   States: acquire (converges in about 0.1 s), track (still), fire (a short contraction with each servoshot, never adding up),
   subdued (he was told to move but his head still aims there), release (opens outward and fades). Only one lock at a time. */
(root => {
  const K = {
    acquire: .1,      // seconds to converge
    release: .18,     // seconds to open and fade when switching, losing sight or the target dies
    disengage: .35,   // seconds to open and fade when he stops aiming there (the head keeps its aim this long)
    pulse: .07,       // seconds a firing pulse takes to fade (it is set, never added, so 2.5 shots a second stay readable)
    sub: .4,          // how visible a subdued lock is
    colour: '#dff8ff',
  };
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  let L = null, R = null, lastShot = null, shown = new Set();

  /* once a picture, before drawing. me: the local champion; units: what the player sees; sv: W3.servo(me); dt: the game's picture time (0 when paused) */
  function update(dt, me, units, sv, pos) {
    shown = new Set(units.filter(u => !u.dead && !u.gone)); const on = me && me.key === 'servo' && !me.dead;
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
    const [x, y] = pos(L.u); L.seen = { x, y, r: L.u.r }; }
  /* let go: a ghost that opens outward and fades where the target was last seen */
  function letGo(l, d) { R = { u: l.u, t: 0, d, seen: l.seen, sub: l.sub }; }
  function hides(me) { return me && me.key === 'servo'; } // the red ring stays off: the reticle shows the same thing

  /* the reticle, drawn with the street pen so people stand in front of it */
  function ground(pen) { const was = pen.halo; pen.halo = true;
    if (L && L.seen) reticle(pen, L.seen, ease(L.k), L.p, L.sub, 0);
    if (R && R.seen) reticle(pen, R.seen, 1, 0, R.sub, R.t / R.d);
    pen.halo = was; pen.alpha = 1; }
  function reticle(pen, s, e, p, sub, out) { const r0 = s.r + 16, r = r0 * (1 + 1.1 * (1 - e) + .5 * ease(out)) - 4 * p, spin = (1 - e) * Math.PI / 4, a = e * (1 - out) * (1 - sub * (1 - K.sub));
    if (a <= .01) return; pen.alpha = cl(a * (.8 + .2 * p), 0, 1);
    for (let i = 0; i < 4; i++) { const m = spin + Math.PI / 4 + i * Math.PI / 2, h = .5; pen.circ(s.x, s.y, r, 10, 0, m - h, m + h); pen.st(K.colour, 2.6 + p); }
    if (sub < .5) { pen.alpha = cl(a * (1 - 2 * sub), 0, 1); for (let i = 0; i < 4; i++) { const m = spin + i * Math.PI / 2, c = Math.cos(m), q = Math.sin(m), a0 = r + 9 - 5 * p, a1 = r - 1; pen.line(s.x + c * a0, s.y + q * a0, s.x + c * a1, s.y + q * a1, K.colour, 2.5 + p); } } }

  /* for tests and the champions page */
  const state = () => ({ lock: L && { u: L.u, k: L.k, p: L.p, sub: L.sub }, ghost: R && { u: R.u, t: R.t, d: R.d } });
  root.ServoLock = { K, update, ground, hides, state, reset() { L = null; R = null; lastShot = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
