/* The long skirt of a coat, like Roamer's. Any model with the bones tail0_0, tail0_1 and so on, tail1_0 and so on, gets it by itself.
   Each tail<chain> hangs from the hips, the chains stand round the body in order, and between the last and the first is the slit.
   Every joint is a soft weight on a spring that wants to be where the hips put it, so the cloth lags, swings past and settles.
   The legs push it: thighs, shins and feet are round bars, and cloth that gets in their way is moved outward, never through them.
   Neighbours hold on to each other, so it opens like cloth and does not stretch. It runs after the animation, so it works with every clip.

     const coat = new Tails(THREE, model);   once, after the model is loaded
     coat.update(dt, by);                    every picture, after the mixer. dt in seconds of the game's clock
     by: null, or a pose made by hand for this moment: { w, a }. w is how much it counts, 0 to 1. a has a line for each chain,
         with how many degrees each of its pieces stands out from hanging straight down. The cloth follows it closely, but the legs
         still push it and it still hangs together. Roamer's stomp has one, see COAT in fx/roamer.js

   Sizes come from the coat itself, so it looks the same at any scale. Change the feel here. */
export const FEEL = {
  speed: 1.7,    // swings a second. Lower is heavier and lazier
  settle: .6,    // 0 swings forever, 1 stops dead with no swing
  trail: .3,     // how much it streams back while he moves at a steady speed
  hem: .7,       // how much slower the bottom swings than the top. 1 is the same
  leg: .25,      // how thick the thighs are for the cloth, next to the length of a thigh
  shin: .29,     // the same for the lower legs, with wide trouser ends
  foot: .36,     // the same for the feet
  stiff: .35,    // how much a piece follows the bend of the piece above it. 0 is a string, 1 is a board
  kick: .35,     // how much of a leg's push stays in the cloth as speed
  part: 34,      // degrees the two edges beside the slit are pushed to the side by a leg, so the coat opens
  smooth: .3,    // how much neighbours move as one, so the hem stays round
  give: 1.12,    // how far two neighbours can move apart, next to how they were made
  reach: .65,    // the farthest the bottom can swing, next to the length of the skirt
  rounds: 2,     // how often in each step the legs push and the pieces pull back to their length. Loose cloth of many pieces needs more
  fall: 0,       // 0 keeps the shape it was made in and tips with the hips, 1 is loose cloth that hangs straight down however he leans
  flare: .3,     // how far loose cloth stands out from the body while it hangs. Only counts with fall
  over: 1.12,    // how much thicker the legs count for where loose cloth lies, so it is already out of the way when a leg comes
  rise: 25,      // how quickly loose cloth makes way for a leg
  sink: 5,       // how slowly it falls again after the leg is gone. Low is light cloth
  share: .5,     // how much a strip rises with its neighbour that lies on a leg
  wave: 0,       // slow waves that run down and round loose cloth, how far they turn it: the size at a run. Standing still a tenth of it is left
  beat: 1.1,     // how many of those waves pass in a second
  tuck: 0,       // how far the top of loose cloth sinks in against his back, next to how far it stands off. Most at the back, none at the slit
  wall: 0,       // how far cloth can swing in toward the body, next to its length, when it may not go through. 0 is no limit, the legs alone hold it
  core: 0,       // 1: outward is seen from the bone the cloth hangs from, for a cape that is only behind her. 0: from the middle of the ring
  most: 0,       // the fastest cloth can move next to where it wants to be, in its own lengths a second, so a quick turn never whips it round. 0 is no limit
  still: null    // other numbers for loose cloth while he stands still and his legs are calm, like { flare: 0 }
};
/* what is different for one model, by its name. Boulder: wide trousers next to his short legs, and a coat of loose, light cloth that flows and never bounces */
export const OWN = { boulder: { leg: .47, shin: .47, foot: .3, speed: 1.15, settle: 1, trail: .16, hem: .6, stiff: .06, kick: .08, smooth: .2, give: 1.5, reach: 1.6, rounds: 4, fall: .8, flare: .3, over: 1.3, share: .8, rise: 60, wave: .42, beat: 1.1, still: { flare: 0, tuck: .35, over: 1.15, leg: .38, shin: .38, share: .7, rise: 8, speed: .8 } },
  drunk: { leg: .32, shin: .27, speed: 1.6, settle: .5, stiff: .25, rounds: 3 }, // Drunk: a short robe over wide hips
  crow: { leg: .19, shin: .18, foot: .22, speed: 1.15, settle: .8, trail: .26, hem: .7, stiff: .3, part: 0, reach: .6, most: 2, rounds: 3, wall: .03, core: 1 } }; // Crow: a long cape from her shoulders, open in front
/* A short cape over the shoulders, like Crow's: the bones cape0_0, cape0_1 and so on, from the chest. Her arms are in the way instead of her legs, and the cloth lies on top of them (lift: how much of the push goes up).
   new Tails(THREE, model, CAPE, 'cape') */
export const CAPE = { speed: 1.9, settle: .8, most: 4, trail: .3, hem: .8, leg: .18, shin: .2, stiff: .3, part: 0, smooth: .25, give: 1.25, reach: 1.1, rounds: 3, lift: 1.1,
  limbs: [['armL', 'foreL'], ['foreL', 'handL', 'shin'], ['armR', 'foreR'], ['foreR', 'handR', 'shin']] };
/* The same cape when there is no long coat under it: closer to her body (bare() in gfx.js). at(x, y, z): where a spot of the cloth goes, in the sizes of Crow's model,
   x her left, y up, z forward. Nothing changes at her neck, and the most from `low` down. right, left and back: how much of the distance is left there. The front stays, her chest is right behind it */
export const FIT = { top: 157, low: 124, mid: 4, right: .52, left: .78, back: .72,
  at(x, y, z) { const k = Math.min(1, Math.max(0, (this.top - y) / (this.top - this.low))), t = k * k * (3 - 2 * k), b = z - this.mid;
    return [x * (1 - (1 - (x < 0 ? this.right : this.left)) * t), y, this.mid + b * (b < 0 ? 1 - (1 - this.back) * t : 1)]; } };
export const CLOSE = { ...CAPE, leg: .2, trail: .2 };
/* what changes while a pose made by hand counts fully */
const HAND = { speed: 6, settle: .8, trail: 0, hem: .85, smooth: .12, give: 1.9, reach: 1.7 };
const LEGS = [['legL', 'shinL'], ['shinL', 'footL'], ['footL', 'toeL'], ['legR', 'shinR'], ['shinR', 'footR'], ['footR', 'toeR']];

export class Tails {
  constructor(THREE, root, set = {}, bones = 'tail') {
    const by = {}, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(); let own; root.traverse(o => { if (o.isBone) by[o.name] = o; else if (bones === 'tail') own ||= OWN[o.name]; }); this.set = { ...FEEL, ...own, ...set };
    const C = []; for (let c = 0; by[`${bones}${c}_0`]; c++) { const b = []; while (by[`${bones}${c}_${b.length}`]) b.push(by[`${bones}${c}_${b.length}`]); C.push(b); }
    this.ok = C.length > 2 && C.every(b => b.length > 1); if (!this.ok) return;
    root.updateMatrixWorld(true); this.hips = C[0][0].parent; const inv = this.hips.matrixWorld.clone().invert(), hq = Q(), S = V(); this.hips.matrixWorld.decompose(V(), hq, S); this.scale0 = S.x; hq.invert();
    const up = V().set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(Q())), mid = V();
    this.c = C.map(b => { const at = b.map(o => V().setFromMatrixPosition(o.matrixWorld)), n = b.length; at.push(at[n - 1].clone().multiplyScalar(2).sub(at[n - 2])); mid.addScaledVector(at[0], 1 / C.length);
      return { b, world: b.map(o => hq.clone().multiply(o.getWorldQuaternion(Q()))), out: V(), dir: V(), p: at.map((q, i) => ({ k: i / n, raw: q, rest: q.clone().applyMatrix4(inv), len: i ? q.distanceTo(at[i - 1]) : 0, p: V(), v: V(), at: V(), was: V(), hang: V(), t: V(), old: V() })) }; });
    if (this.set.core) mid.setFromMatrixPosition(this.hips.matrixWorld);
    this.tucks = this.set.tuck || this.set.still && this.set.still.tuck; const hm = mid.clone().applyMatrix4(inv); this.c.forEach(c => { c.off = c.p[0].rest.distanceTo(hm); });
    this.n = this.c[0].p.length - 1; const N = this.c.length;
    this.c.forEach((c, i) => { c.out.copy(c.p[0].raw).sub(mid); c.out.addScaledVector(up, -c.out.dot(up)).normalize(); c.own = c.out.clone().applyQuaternion(hq); const s = i === 0 ? 1 : i === N - 1 ? -1 : 0; if (s) c.out.applyAxisAngle(up, s * this.set.part * Math.PI / 180); if (this.set.lift) c.out.addScaledVector(up, this.set.lift).normalize(); c.out.applyQuaternion(hq); });
    this.c.forEach((c, i) => { const d = this.c[i + 1]; c.gap = d ? c.p.map((q, j) => q.raw.distanceTo(d.p[j].raw)) : null; });
    this.long = this.c[0].p.reduce((a, q) => a + q.len, 0); this.legs = (this.set.limbs || LEGS).filter(l => by[l[0]] && by[l[1]]).map((l, i) => ({ a: by[l[0]], b: by[l[1]], thick: l[2] ? l[2] : l[0].startsWith('foot') ? 'foot' : l[0].startsWith('shin') ? 'shin' : 'leg', A: V(), B: V(), A0: V(), B0: V(), a1: V(), d: V() }));
    const th = this.legs[0]; this.thigh = th ? V().setFromMatrixPosition(th.a.matrixWorld).distanceTo(V().setFromMatrixPosition(th.b.matrixWorld)) : 0;
    this.A = V(); this.B = V(); this.D = V(); this.S = V(); this.M = V(); this.A2 = V(); this.HQ = Q(); this.PQ = Q(); this.WQ = Q(); this.DQ = Q(); this.live = false;
  }
  /* call when he is moved somewhere new, like a respawn */
  reset() { this.live = false; }
  /* how far a point has to go along dir to be out of every leg */
  out(p, dir, size) { const { A, legs, now: s } = this; let most = 0;
    for (const l of legs) { const r = this.thigh * size * s[l.thick], e = l.d, ee = e.dot(e) || 1e-9; A.copy(p).sub(l.a1); // where the line through p along dir passes closest to the bar
      const de = dir.dot(e), da = dir.dot(A), ea = e.dot(A), den = ee - de * de; let u = den > 1e-6 * ee ? (ea - de * da) / den : ea / ee; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const t = u * de - da /* along dir from p to there */, x = A.x + dir.x * t - e.x * u, y = A.y + dir.y * t - e.y * u, z = A.z + dir.z * t - e.z * u, q = r * r - x * x - y * y - z * z; if (q > 0) { const need = t + Math.sqrt(q); if (need > most) most = need; } }
    return most; }
  /* what the skirt wants to be, from a pose made by hand */
  shape({ w, a }) { const { A, B, D } = this;
    this.c.forEach((c, j) => { const r = a[j]; if (!r) return; A.copy(c.own).applyQuaternion(this.HQ); A.z = 0; A.normalize(); B.copy(c.p[0].at);
      for (let i = 1; i < c.p.length; i++) { const q = c.p[i], t = r[i - 1] * Math.PI / 180, l = D.copy(q.hang).sub(c.p[i - 1].hang).length(); B.addScaledVector(A, Math.sin(t) * l); B.z -= Math.cos(t) * l; q.at.lerp(B, w); } }); }
  /* the top of every strip goes in toward the middle of the body, and its first bone with it */
  tuck(k) { const { A, c: L } = this; L.forEach((c, j) => { const q = c.p[0]; A.copy(c.own).multiplyScalar(-k * c.off * Math.sin(Math.PI * j / (L.length - 1))).add(q.rest); c.b[0].position.copy(A); q.at.copy(A).applyMatrix4(this.hips.matrixWorld); }); }
  /* is this spot inside a leg? k: how much thicker the legs count */
  inside(p, size, k) { const { A2, legs, now: s } = this;
    for (const l of legs) { const r = this.thigh * size * s[l.thick] * k, e = A2.copy(l.B).sub(l.A), x = p.x - l.A.x, y = p.y - l.A.y, z = p.z - l.A.z; let u = (x * e.x + y * e.y + z * e.z) / (e.dot(e) || 1e-9); u = u < 0 ? 0 : u > 1 ? 1 : u;
      const a = x - e.x * u, b = y - e.y * u, c = z - e.z * u; if (a * a + b * b + c * c < r * r) return true; }
    return false; }
  /* loose cloth: every piece wants to hang straight down from the one above it. A leg in the way turns it outward, just enough to lie on top.
     Slow waves run down and round it. c.turn has the angle of each piece, 0 is down, 90 degrees is straight away from the body */
  loose(s, dt, size) { const { A, B, D, M, c: L, n } = this, long = this.long * size, top = L[0].p[0], step = .14;
    this.beat = ((this.beat || 0) + dt * s.beat * (.45 + .55 * this.go)) % 1000;
    L.forEach((c, j) => { c.turn ||= []; c.flat ||= new A.constructor(); c.flat.copy(c.own).applyQuaternion(this.HQ).setZ(0).normalize(); B.copy(top === c.p[0] ? top.at : c.p[0].at);
      for (let i = 1; i <= n; i++) { const q = c.p[i], l = D.copy(q.hang).sub(c.p[i - 1].hang).length(); let a = Math.atan2(D.dot(c.flat), -D.z); a += (Math.atan(s.flare) - a) * s.fall;
        a += Math.sin(6.2832 * (this.beat - q.k * .55 + j * .17)) * s.wave * q.k * (.1 + .9 * this.go);
        const free = a => { D.copy(c.flat).multiplyScalar(Math.sin(a)); D.z -= Math.cos(a); M.copy(B).addScaledVector(D, l); if (this.inside(M, size, s.over)) return false; M.addScaledVector(D, -l / 2); return i === 1 || !this.inside(M, size, s.over); };
        const down = a; let k = 0; while (k < 16 && !free(a)) { k++; a += step; }
        if (k > 15) a = down; /* it starts inside a leg, nothing to do but hang */ else if (k) for (let h = step / 2; h > .015; h /= 2) if (free(a - h)) a -= h; // no more than it needs, or it would jump from step to step
        const was = c.turn[i]; c.turn[i] = a = was === undefined || !this.live ? a : was + (a - was) * Math.min(1, dt * (a > was ? s.rise : s.sink)); D.copy(c.flat).multiplyScalar(Math.sin(a)); D.z -= Math.cos(a); B.addScaledVector(D, l); } });
    L.forEach((c, j) => { B.copy(c.p[0].at); const o = L[j - 1] || c, e = L[j + 1] || c; // a leg between two strips lifts both
      for (let i = 1; i <= n; i++) { const q = c.p[i], l = D.copy(q.hang).sub(c.p[i - 1].hang).length(), a = c.turn[i] + Math.max(0, Math.max(o.turn[i], e.turn[i]) - c.turn[i]) * s.share; D.copy(c.flat).multiplyScalar(Math.sin(a)); D.z -= Math.cos(a); q.at.copy(B.addScaledVector(D, l)); } }); }
  update(dt, by) {
    if (!this.ok) return; if (by && !this.c.every((c, j) => by.a[j] && by.a[j].length >= this.n)) by = null; // made for another coat, with fewer strips or pieces
    const w1 = by ? Math.min(1, Math.max(0, by.w)) : 0; let s = this.set; if (w1) { s = { ...s }; for (const k in HAND) s[k] += (HAND[k] - s[k]) * w1; }
    const { c: L, n, A, B, D, S, M, HQ, PQ, WQ, DQ } = this; dt = Math.min(.05, Math.max(0, dt)); if (!dt) return;
    this.hips.updateWorldMatrix(true, false); this.hips.matrixWorld.decompose(A, HQ, S); const size = S.x / this.scale0, long = this.long * size; if (!(size > .02)) { this.live = false; return; } // shrunk away
    for (const c of L) { c.dir.copy(c.out).applyQuaternion(HQ); for (const q of c.p) { q.was.copy(q.at); q.at.copy(q.rest).applyMatrix4(this.hips.matrixWorld); q.hang.copy(q.at); } }
    for (const l of this.legs) { l.A0.copy(l.A); l.B0.copy(l.B); l.A.setFromMatrixPosition(l.a.matrixWorld); l.B.setFromMatrixPosition(l.b.matrixWorld); if (l.thick !== 'leg') l.B.addScaledVector(A.copy(l.B).sub(l.A), l.thick === 'foot' ? .5 : .32); /* the toes, and down to the heel */ }
    if (s.fall || s.wave) { const go = this.live ? Math.min(1, A.copy(L[0].p[0].at).sub(L[0].p[0].was).setZ(0).length() / dt / (long * 6)) : 0; this.go = (this.go || 0) + (go - (this.go || 0)) * Math.min(1, dt * 4);
      if (s.still) { let step = 0; if (this.live) for (const l of this.legs) step = Math.max(step, l.B.distanceTo(l.B0) / dt / long); // kicking on the spot is not standing still either
        const busy = Math.min(1, Math.max(this.go * 1.5, (step - .4) / .8, 0)); this.busy = (this.busy || 0) + (busy - (this.busy || 0)) * Math.min(1, dt * (busy > (this.busy || 0) ? 15 : 2.5)); s = { ...s }; for (const k in s.still) s[k] += (s.still[k] - s[k]) * (1 - this.busy); } if (this.tucks) this.tuck(s.tuck); this.now = s; this.loose(s, dt, size); } else this.now = s;
    if (w1) this.shape(by);
    if (!this.live) { this.live = true; for (const c of L) for (const q of c.p) { q.p.copy(q.at); q.was.copy(q.at); q.v.set(0, 0, 0); } for (const l of this.legs) { l.A0.copy(l.A); l.B0.copy(l.B); } }
    A.copy(L[0].p[0].at).sub(L[0].p[0].was); if (A.length() > long * .9) { for (const c of L) for (const q of c.p) { q.p.add(A); q.was.add(A); q.v.multiplyScalar(.3); } for (const l of this.legs) { l.A0.add(A); l.B0.add(A); } } // a blink brings the coat along as it hangs, no whip
    const steps = Math.max(1, Math.ceil(dt * 90)), h = dt / steps, far = long * s.reach;
    for (let k = 1; k <= steps; k++) { const f = k / steps; for (const l of this.legs) { l.a1.lerpVectors(l.A0, l.A, f); l.d.lerpVectors(l.B0, l.B, f).sub(l.a1); }
      for (const c of L) { for (let i = 0; i <= n; i++) { const q = c.p[i]; q.t.lerpVectors(q.was, q.at, f); if (!i) { q.p.copy(q.t); continue; } q.old.copy(q.p);
          const w = 6.2832 * s.speed * (1 + (s.hem - 1) * q.k), cc = 2 * s.settle * w; A.copy(q.at).sub(q.was).multiplyScalar((1 - s.trail) / dt); B.copy(q.p).sub(q.t);
          q.v.addScaledVector(B, -w * w * h).addScaledVector(A, cc * h).multiplyScalar(1 / (1 + cc * h)); q.p.addScaledVector(q.v, h); } }
      for (let r = 0; r < s.rounds; r++) {
        if (s.smooth) for (let j = 0; j < L.length; j++) for (let i = 1; i <= n; i++) { const q = L[j].p[i]; A.set(0, 0, 0); let m = 0; for (const d of [-1, 1]) { const e = L[j + d]; if (e) { A.add(e.p[i].p).sub(e.p[i].t); m++; } } q.p.addScaledVector(A.divideScalar(m).add(q.t).sub(q.p), s.smooth * .5); }
        if (s.stiff) for (const c of L) for (let i = 2; i <= n; i++) { const q = c.p[i], o = c.p[i - 1]; A.copy(o.p).sub(o.t).multiplyScalar(q.k / o.k).add(q.t).sub(q.p); q.p.addScaledVector(A, s.stiff * .5); }
        for (let j = 0; j + 1 < L.length; j++) { const a = L[j], b = L[j + 1]; for (let i = 1; i <= n; i++) { const p = a.p[i].p, q = b.p[i].p, most = a.gap[i] * size * s.give; A.copy(q).sub(p); const l = A.length(); if (l > most) { A.multiplyScalar((l - most) / l * .5); p.add(A); q.sub(A); } } }
        for (let j = 0; j < L.length; j++) { const a = L[j], b = L[j + 1]; for (let i = 1; i <= n; i++) { const p = a.p[i].p; let m = this.out(p, a.dir, size); if (m) p.addScaledVector(a.dir, m);
            M.copy(p).add(a.p[i - 1].p).multiplyScalar(.5); m = this.out(M, a.dir, size); if (m) p.addScaledVector(a.dir, m * 1.2);
            if (b) { const q = b.p[i].p; M.copy(p).add(q).multiplyScalar(.5); D.copy(a.dir).add(b.dir).normalize(); m = this.out(M, D, size); if (m) { p.addScaledVector(D, m); q.addScaledVector(D, m); }
              M.copy(p).add(q).add(a.p[i - 1].p).add(b.p[i - 1].p).multiplyScalar(.25); m = this.out(M, D, size); if (m) { p.addScaledVector(D, m); q.addScaledVector(D, m); } } } }
        for (const c of L) for (let i = 1; i <= n; i++) { const q = c.p[i], o = c.p[i - 1].p; A.copy(q.p).sub(o); let l = A.length(); if (l < 1e-6) { A.copy(q.t).sub(c.p[i - 1].t); l = A.length() || 1; } q.p.copy(o).addScaledVector(A, q.len * size / l); } } // every piece keeps its length
      if (s.most) for (const c of L) for (let i = 1; i <= n; i++) { const q = c.p[i], top = s.most * long * h * q.k; B.copy(q.at).sub(q.was).divideScalar(steps).add(q.old); const d = A.copy(q.p).sub(B).length(); if (d > top) q.p.copy(B).addScaledVector(A, top / d); }
      for (const c of L) for (let i = 1; i <= n; i++) { const q = c.p[i]; if (q.p.z < 2 * size) q.p.z = 2 * size; A.copy(q.p).sub(q.t); const l = A.length(), m = far * q.k; if (l > m) q.p.copy(q.t).addScaledVector(A, m / l); if (s.wall) { const d = A.copy(q.p).sub(q.t).dot(c.dir) + long * s.wall * q.k; if (d < 0) q.p.addScaledVector(c.dir, -d); } A.copy(q.p).sub(q.old).divideScalar(h); q.v.lerp(A, s.kick); } }
    for (const c of L) { PQ.copy(HQ); for (let i = 0; i < n; i++) { const o = c.b[i]; A.copy(c.p[i + 1].hang).sub(c.p[i].hang).normalize(); B.copy(c.p[i + 1].p).sub(c.p[i].p).normalize(); DQ.setFromUnitVectors(A, B); WQ.copy(DQ).multiply(HQ).multiply(c.world[i]); o.quaternion.copy(PQ.invert()).multiply(WQ); PQ.copy(WQ); } c.b[0].updateMatrixWorld(true); }
  }
}
