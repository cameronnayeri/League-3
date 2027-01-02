/* Loose hair, like Drunk's ponytail and front locks. Any model with the bones hair0_0, hair0_1 and so on, hair1_0 and so on, gets it by itself.
   Each hair<strand> hangs from the head, top to tip, and the last bone is only the end of the strand. Every joint is a soft weight on a spring that
   wants to be where the head puts it, pulled down a little by its own weight, so the hair lags when she starts, swings past when she stops and settles.
   Her back, her shoulders and her face are in the way. It runs after the animation, so it works with every clip.

     const hair = new Hair(THREE, model);   once, after the model is loaded
     hair.update(dt);                       every picture, after the mixer. dt in seconds of the game's clock
     new Hair(THREE, model, CORD, 'cord')   the same for the ends of a rope belt, with the bones cord0_0 and so on. They hang from whatever the first one is on

   Sizes come from the hair itself, so it looks the same at any scale. Change the feel here. */
export const FEEL = {
  speed: 1.35, // swings a second of the longest strand. Shorter ones are quicker by themselves. Lower is heavier and lazier
  settle: .42, // 0 swings forever, 1 stops dead with no swing
  trail: .2, // how much it streams back while she moves at a steady speed
  hang: .55, // 0: the hair leans with the head like a board. 1: it always hangs straight down
  whip: .35, // how much later the tip follows than the top
  stiff: .3, // how much a piece follows the bend of the piece above it. 0 is a string, 1 is a board
  reach: .85, // the farthest the tip can swing, next to the length of the strand
  side: .12, // how far a strand can swing to the wrong side of her, next to its length. The ponytail stays behind her when she stops
  air: .025, // how much it moves when she stands still
  kick: .5, // how much of a push by what is in the way stays in the hair as speed. 0 and it only makes way
  most: 0 // the fastest a piece can fly next to where it wants to be, in lengths of the strand a second. 0 is no limit
};
/* what is in the way: from bone, to bone, how thick next to the length of her upper body */
const BODY = [['neck', 'hips', .4], ['armL', 'foreL', .13], ['armR', 'foreR', .13], ['shoulderL', 'armL', .16], ['shoulderR', 'armR', .16], ['head', 'head', .6]];

/* the ends of Drunk's rope: heavier than hair, and her legs are in the way */
export const CORD = { speed: 1.6, settle: .5, trail: .45, hang: .85, whip: .3, stiff: .3, reach: .7, side: .1, air: .012,
  body: [['legL', 'shinL', .2], ['shinL', 'footL', .16], ['legR', 'shinR', .2], ['shinR', 'footR', .16], ['spine', 'hips', .3]] };

/* the stalk in the cowgirl's mouth, bones wheat0_0 and on: it points where her head does and bobs at every step */
export const WHEAT = { speed: 2.6, settle: .16, trail: .5, hang: .05, whip: .25, stiff: .55, reach: .36, side: .5, air: .08, body: [] };

/* a heavy braid down her back, like Crow's. Her arms are not in its way: a rifle coming up threw it over her shoulder */
export const BRAID = { speed: 1.9, settle: .85, trail: .45, hang: .75, whip: .2, stiff: .55, reach: .2, side: .5, air: .006, kick: .1, most: 2.2, body: [['neck', 'hips', .4], ['head', 'head', .6]] };
/* the same braid without the long part of her cape: it lies on the shawl, and what hangs below that falls on her back */
export const BARE = { ...BRAID, free: 1, lay: .12 };

export class Hair {
  /* over: the skirt it hangs on (Tails, public/tails.js), so it lies on the cloth and never sinks into it. Update the skirt first.
     A list of them: the strand lies on a cape and goes where the cape goes, each piece on the cloth it was closest to */
  constructor(THREE, root, set = {}, bones = 'hair', over = null) {
    this.ride = Array.isArray(over);
    this.overs = [].concat(over || []).filter(o => o.ok);
    this.over = this.overs[0] || null;
    this.set = { ...FEEL, ...set };
    const by = {}, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
    root.traverse(o => { if (o.isBone) by[o.name] = o; });
    const L = [];
    for (let c = 0; by[`${bones}${c}_0`]; c++) {
      const b = [];
      while (by[`${bones}${c}_${b.length}`]) b.push(by[`${bones}${c}_${b.length}`]);
      L.push(b);
    }
    this.ok = L.length > 0 && L.every(b => b.length > 2);
    if (!this.ok) return;

    root.updateMatrixWorld(true);
    this.root = root;
    this.head = L[0][0].parent;
    const place = o => V().setFromMatrixPosition(o.matrixWorld);
    const hi = this.head.matrixWorld.clone().invert(), ri = root.matrixWorld.clone().invert(), hq = Q();
    this.head.matrixWorld.decompose(V(), hq, V());
    hq.invert();

    const tall = by.neck && by.hips ? place(by.neck).distanceTo(place(by.hips)) : 0;
    this.body = tall ? (set.body || BODY).filter(q => by[q[0]] && by[q[1]]).map(([a, b, r]) => ({ a: by[a], b: by[b], thick: r * tall, up: a === b ? tall * .28 : 0, A: V(), B: V() })) : [];
    this.A = V(); this.B = V(); this.C = V(); this.S = V(); this.U = V();
    this.HQ = Q(); this.PQ = Q(); this.WQ = Q(); this.DQ = Q();
    this.bars();

    this.c = L.map(b => {
      const at = b.map(place);
      let long = 0, near = V();
      const p = at.map((q, i) => {
        const len = i ? q.distanceTo(at[i - 1]) : 0;
        long += len;
        /* lay: it lies this far from the cloth at most, next to the length of her upper body, also when it was made further away. What hangs below the cloth moves along */
        let on = this.lie(q), low = q;
        if (set.lay && i) {
          if (on.on && on.off > set.lay * tall) near.copy(this.U).multiplyScalar(set.lay * tall - on.off);
          low = q.clone().add(near);
          if (on.on) on = this.lie(low);
        }
        return { rest: q.clone().applyMatrix4(hi), low: low.clone().applyMatrix4(ri), len, k: i / (at.length - 1), p: V(), v: V(), at: V(), was: V(), lean: V(), t: V(), old: V(),
          ...on, clear: this.body.map(l => Math.min(l.thick, this.gap(q, l) * .96)) }; // hair that lies on her stays as close as it was made
      });
      // which side of her it hangs on, seen from above
      const from = place(this.head).applyMatrix4(ri), out = p[p.length - 1].low.clone().sub(from), up = V().set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(Q()).invert());
      out.addScaledVector(up, -out.dot(up)).normalize();
      return { b, p, long, out, way: V(), world: b.map(o => hq.clone().multiply(o.getWorldQuaternion(Q()))) };
    });
    this.long = Math.max(...this.c.map(c => c.long));
    this.size0 = this.S.setFromMatrixScale(this.head.matrixWorld).x;
    this.t = 0;
    this.live = false;
  }

  /* call when she is moved somewhere new, like a respawn */
  reset() { this.live = false; }

  /* where the things in the way are now */
  bars() {
    for (const l of this.body) {
      l.A.setFromMatrixPosition(l.a.matrixWorld);
      l.B.setFromMatrixPosition(l.b.matrixWorld);
      if (l.up) { // a ball in the middle of the head
        this.U.set(0, 1, 0).transformDirection(l.a.matrixWorld);
        l.A.addScaledVector(this.U, l.up * (this.size || 1));
        l.B.copy(l.A);
      }
    }
  }
  /* from the middle of one of them to a point: how far, and the way in C */
  gap(p, l) {
    const { B, C } = this;
    B.copy(l.B).sub(l.A);
    const u = Math.min(1, Math.max(0, C.copy(p).sub(l.A).dot(B) / (B.lengthSq() || 1)));
    return C.addScaledVector(B, -u).length();
  }

  /* which cloth a point of the strand lies on, how far outside it, and where that is next to the two bones of the cloth around it */
  lie(q) {
    /* free: a piece below the hem of the cloth lies on nothing */
    if (!this.over) return { off: 0 };
    if (!this.ride) return { off: this.above(q) };
    const { A, B, C } = this;
    let near = 1e9, on = null, below = false;
    for (const cloth of this.overs) for (const c of cloth.c) c.b.forEach((b, i) => {
      const next = c.b[i + 1], last = c.b[i - 1];
      A.setFromMatrixPosition(b.matrixWorld);
      if (next) B.setFromMatrixPosition(next.matrixWorld).sub(A);
      else B.copy(A).sub(C.setFromMatrixPosition(last.matrixWorld));
      const u = Math.min(1, Math.max(0, C.copy(q).sub(A).dot(B) / (B.lengthSq() || 1))), d = C.addScaledVector(B, -u).length();
      if (d < near) {
        near = d;
        below = u === 1 && !next;
        /* halfway down a piece it is all that piece's, near a joint half the neighbour's */
        const other = u < .5 ? last : next, part = other ? Math.abs(u - .5) : 0;
        on = { cloth, bones: [[b, 1 - part], ...(other ? [[other, part]] : [])] };
      }
    });
    if (below && this.set.free) return { off: -1e9 };
    return { on: { cloth: on.cloth, bones: on.bones.map(([b, w]) => ({ b, w, p: q.clone().applyMatrix4(b.matrixWorld.clone().invert()) })) }, off: this.above(q, on.cloth) };
  }

  /* how far a point is outside the cloth, next to the strip that is closest. Its way out is in U */
  above(p, over = this.over) {
    const { B, C, U } = this;
    let near = 1e9, far = 0;
    for (const c of over.c) {
      for (let i = 0; i < c.b.length; i++) {
        C.setFromMatrixPosition(c.b[i].matrixWorld);
        if (i + 1 < c.b.length) B.setFromMatrixPosition(c.b[i + 1].matrixWorld).sub(C); // the last piece goes on the way the one before it goes
        const u = Math.max(0, C.sub(p).dot(B) / -(B.lengthSq() || 1));
        C.addScaledVector(B, i + 1 < c.b.length ? Math.min(1, u) : Math.min(1.6, u));
        const d = C.lengthSq();
        if (d < near) {
          near = d;
          U.copy(c.out).transformDirection(over.hips.matrixWorld);
          far = -C.dot(U);
        }
      }
    }
    return far;
  }

  update(dt) {
    if (!this.ok) return;
    const { set: s, c: L, A, B, C, S, HQ, PQ, WQ, DQ } = this;
    dt = Math.min(.05, Math.max(0, dt));
    if (!dt) return;
    this.t += dt;
    this.head.updateWorldMatrix(true, false);
    this.head.matrixWorld.decompose(A, HQ, S);
    const size = (this.size = S.x / this.size0);
    if (!(size > .02)) { this.live = false; return; } // shrunk away
    this.bars();

    for (const c of L) {
      for (const q of c.p) {
        q.was.copy(q.at);
        q.lean.copy(q.rest).applyMatrix4(this.head.matrixWorld);
        q.at.copy(q.lean);
      }
      const top = c.p[0];
      c.way.copy(c.out).transformDirection(this.root.matrixWorld);
      for (const q of c.p) { // the same strand on a head held straight, as far as its weight pulls it there
        if (!q.k) continue;
        A.copy(q.low).applyMatrix4(this.root.matrixWorld).sub(B.copy(top.low).applyMatrix4(this.root.matrixWorld)).add(top.at);
        q.at.lerp(A, s.hang * Math.min(1, q.k * 1.5));
        q.at.x += Math.sin(this.t * 1.7 + q.k * 2 + c.long) * s.air * c.long * size * q.k;
        q.at.y += Math.sin(this.t * 1.25 + q.k * 1.6) * s.air * c.long * size * q.k;
      }
      if (this.ride) c.p.forEach((q, i) => { // it lies on the cape: where the cloth is now, that is where it wants to be
        if (!i || !q.on) return;
        A.set(0, 0, 0);
        for (const o of q.on.bones) A.addScaledVector(B.copy(o.p).applyMatrix4(o.b.matrixWorld), o.w);
        q.at.lerp(A, i > 1 ? 1 : .5);
      });
    }
    if (!this.live) {
      this.live = true;
      for (const c of L) for (const q of c.p) { q.p.copy(q.at); q.was.copy(q.at); q.v.set(0, 0, 0); }
    }
    A.copy(L[0].p[0].at).sub(L[0].p[0].was);
    if (A.length() > this.long * size * 1.5) { // a blink brings it along and gives it a kick
      B.copy(A).normalize().multiplyScalar(-this.long * size * 5);
      for (const c of L) for (const q of c.p) { q.p.add(A); q.was.add(A); q.v.copy(B); }
    }

    const steps = Math.max(1, Math.ceil(dt * 90)), h = dt / steps;
    for (let k = 1; k <= steps; k++) {
      for (const c of L) {
        const quick = Math.sqrt(this.long / c.long), n = c.p.length;
        for (let i = 0; i < n; i++) {
          const q = c.p[i];
          q.t.lerpVectors(q.was, q.at, k / steps);
          if (!i) { q.p.copy(q.t); continue; }
          q.old.copy(q.p);
          const w = 6.2832 * s.speed * quick * (1 + s.whip * (1 - 2 * q.k)), cc = 2 * s.settle * w;
          A.copy(q.at).sub(q.was).multiplyScalar((1 - s.trail) / dt);
          B.copy(q.p).sub(q.t);
          q.v.addScaledVector(B, -w * w * h).addScaledVector(A, cc * h).multiplyScalar(1 / (1 + cc * h));
          q.p.addScaledVector(q.v, h);
          if (i > 1) { // as bent as the piece above it
            const o = c.p[i - 1];
            q.p.addScaledVector(A.copy(o.p).sub(o.t).multiplyScalar(q.k / o.k).add(q.t).sub(q.p), s.stiff * .3);
          }
          const far = c.long * size * s.reach * q.k;
          const d = A.copy(q.p).sub(q.t).length();
          if (d > far) q.p.copy(q.t).addScaledVector(A, far / d);
        }
        for (let r = 0; r < 2; r++) {
          for (let i = 1; i < n; i++) {
            const q = c.p[i];
            this.body.forEach((l, j) => {
              const need = q.clear[j] * size, d = this.gap(q.p, l);
              if (d < need) q.p.addScaledVector(C, (need - d) / (d || 1));
            });
            if (this.over) {
              const need = q.off * size - this.above(q.p, q.on ? q.on.cloth : this.over);
              if (need > 0) q.p.addScaledVector(this.U, need);
            }
            const past = A.copy(c.p[0].p).sub(q.p).dot(c.way) - c.long * size * s.side * q.k;
            if (past > 0) q.p.addScaledVector(c.way, past);
            const o = c.p[i - 1].p; // every piece keeps its length
            A.copy(q.p).sub(o);
            const l = A.length();
            if (l > 1e-6) q.p.copy(o).addScaledVector(A, (q.len * size) / l);
          }
        }
        for (let i = 1; i < n; i++) { // what stopped it takes its speed too
          const q = c.p[i];
          if (s.most) { // what is in the way, or cloth that moves under it, never makes it jump
            B.copy(q.at).sub(q.was).divideScalar(steps).add(q.old);
            const d = A.copy(q.p).sub(B).length(), top = s.most * c.long * size * h * q.k;
            if (d > top) q.p.copy(B).addScaledVector(A, top / d);
          }
          q.v.lerp(A.copy(q.p).sub(q.old).divideScalar(h), s.kick);
        }
      }
    }

    for (const c of L) {
      PQ.copy(HQ);
      for (let i = 0; i < c.b.length - 1; i++) {
        A.copy(c.p[i + 1].lean).sub(c.p[i].lean).normalize();
        B.copy(c.p[i + 1].p).sub(c.p[i].p).normalize();
        DQ.setFromUnitVectors(A, B);
        WQ.copy(DQ).multiply(HQ).multiply(c.world[i]);
        c.b[i].quaternion.copy(PQ.invert()).multiply(WQ);
        PQ.copy(WQ);
      }
      c.b[0].updateMatrixWorld(true);
    }
  }
}
