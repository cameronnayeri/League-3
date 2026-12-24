/* Drunk's stumbling walk (public/tipsy.js), run without a page: she walks, stops and turns every way for a while, at several speeds and frame rates. Her body never leaves the spot the rules have her on,
   feet on the street stay put, nothing jumps from one picture to the next, she does trip, and while she aims she faces the target */
const path = require('path'), pub = f => path.join(__dirname, '..', 'public', f);
const Tipsy = require(pub('tipsy.js')), nodes = require('./glb.js')(pub('assets/drunk.glb')), moves = require(pub('moves/drunk.json'));
const { wrap, len, sub } = Tipsy.math, ok = (v, what, ...more) => { console.log(v ? 'ok  ' : 'FAIL', what, ...more); if (!v) process.exitCode = 1; };
const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

for (const [speed, fps] of [[335, 60], [335, 144], [335, 30], [150, 60], [480, 60]]) {
  let away = 0, snap = 0, slid = 0, stood = 0, trips = 0, bad = 0, low = 1e9, bent = 0;
  for (let id = 1; id < 5; id++) {
    const W = new Tipsy(nodes, moves, id); let x = 0, y = 0, was = null, feet = null;
    for (let i = 0; i < 25 * fps; i++) {
      const leg = Math.floor(i / fps / 1.2), go = leg % 6 !== 5, a = rnd(leg + id * 50) * 6.283; if (go) { x += Math.cos(a) * speed / fps; y += Math.sin(a) * speed / fps; }
      W.step(1 / fps, { x, y, face: Math.atan2(-Math.cos(a), Math.sin(a)), move: go, k: 1 });
      if (Object.values(W.D).flat().concat(W.hips).some(v => !Number.isFinite(v))) bad++;
      away = Math.max(away, Math.hypot(W.hips[0], W.hips[1])); low = Math.min(low, W.hips[2] / W.high);
      if (was) for (const k in W.D) { const d = Math.min(1, Math.abs(W.D[k].reduce((s, v, j) => s + v * was[k][j], 0))); snap = Math.max(snap, 2 * Math.acos(d) * 57.3 * fps / 60); }
      for (const k of 'LR') { const f = W.feet[k]; if (!f.on) continue; stood++; if (W['miss' + k] > 4) bent++; if (feet && feet[k].on) slid = Math.max(slid, Math.hypot(f.x - feet[k].x, f.y - feet[k].y)); }
      was = W.D; feet = { L: { ...W.feet.L }, R: { ...W.feet.R } };
    }
    trips += W.trips || 0;
  }
  const t = `${speed} a second, ${fps} pictures:`;
  ok(!bad, t, 'every bone has a place'); ok(away < 40, t, 'her body stays close to where she is', away.toFixed(1)); ok(slid < .01 && bent / stood < .03, t, 'feet on the street stay put', slid.toFixed(3), (bent / stood).toFixed(3));
  ok(snap < 60, t, 'nothing jumps', snap.toFixed(0) + ' degrees a picture at most'); ok(low > .6, t, 'she never sits down', low.toFixed(2)); ok(trips > 8, t, 'she trips', trips);
}
{ const W = new Tipsy(nodes, moves, 2); let x = 0; for (let i = 0; i < 60; i++) W.step(1 / 60, { x: (x += 5.6), y: 0, face: -Math.PI / 2, move: true, k: 1 });
  for (let i = 0; i < 9; i++) W.step(1 / 60, { x, y: 0, face: Math.PI / 2, move: false, hold: true, k: 0 });
  ok(Math.abs(wrap(W.face - Math.PI / 2)) < .35, 'she turns to what she aims at within 0.15 s', wrap(W.face - Math.PI / 2).toFixed(2));
  const f = { ...W.feet.L }; W.step(1 / 60, { x: x + 700, y: 300, face: Math.PI / 2, move: false, k: 1 }); ok(Math.hypot(W.feet.L.x - x - 700, W.feet.L.y - 300) < 80, 'a teleport takes her feet along'); }
