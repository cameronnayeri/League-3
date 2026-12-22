/* A loose tube on somebody's head, like Snorkel's snorkel. Any model with the bones snorkel0, snorkel1 and so on gets it by itself.
   The first bone stays where the head puts it. The others are soft weights on springs, looser toward the tip, so the tube lags when she starts,
   whips past when she stops, wobbles and knocks against the side of her head. It runs after the animation, so it works with every clip.

     const tube = new Dangle(THREE, model, 'snorkel');   once, after the model is loaded
     tube.update(dt);                                    every frame, after the mixer. dt in seconds

   Sizes come from the tube itself, so it looks the same at any scale. Change the feel here. */
export const FEEL = {
  speed: 2.5, // wobbles a second. Lower is heavier and lazier
  settle: .13, // 0 wobbles forever, 1 stops dead with no swing
  reach: 1.35, // the farthest the tip can go, next to the length of the tube
  trail: .3, // how much it leans back while she runs at a steady speed
  whip: .14, // how much later the tip follows than the bottom
  knock: .5 // how hard it bounces off her head
};

export class Dangle {
  constructor(THREE, root, name, set = {}) {
    this.set = { ...FEEL, ...set };
    const by = {};
    const V = () => new THREE.Vector3();
    const Q = () => new THREE.Quaternion();
    root.traverse(o => {
      if (o.isBone) by[o.name] = o;
    });

    const B = [];
    while (by[name + B.length]) B.push(by[name + B.length]);
    this.ok = B.length > 2;
    if (!this.ok) return;

    root.updateMatrixWorld(true);
    this.head = B[0].parent;
    const inv = this.head.matrixWorld.clone().invert();
    const hq = Q();
    const n = B.length - 1;
    this.head.matrixWorld.decompose(V(), hq, V());
    hq.invert();

    this.b = B.map((o, i) => ({
      o,
      k: i / n,
      turn: o.quaternion.clone(),
      world: hq.clone().multiply(o.getWorldQuaternion(Q())),
      rest: V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv),
      p: V(),
      v: V(),
      at: V(),
      was: V(),
      off: V(),
      now: V()
    }));

    this.long = 0;
    for (let i = 1; i <= n; i++) this.long += this.b[i].rest.distanceTo(this.b[i - 1].rest);

    // toward the head, in the head's own space
    const side = V().setFromMatrixPosition(B[n].matrixWorld).x - V().setFromMatrixPosition(this.head.matrixWorld).x;
    this.in = V()
      .set(-Math.sign(side) || 1, 0, 0)
      .applyQuaternion(root.getWorldQuaternion(Q()))
      .applyQuaternion(hq);

    this.A = V();
    this.B = V();
    this.C = V();
    this.S = V();
    this.HQ = Q();
    this.PQ = Q();
    this.WQ = Q();
    this.DQ = Q();
    this.live = false;
  }

  /* call when she is moved somewhere new, like a respawn, so it does not fly across the map */
  reset() {
    this.live = false;
  }

  update(dt) {
    if (!this.ok) return;
    const { set: s, b: L, A, B, C, S, HQ, PQ, WQ, DQ } = this;
    const n = L.length - 1;
    dt = Math.min(.05, Math.max(0, dt));
    if (!dt) return;

    this.head.updateWorldMatrix(true, false);
    this.head.matrixWorld.decompose(A, HQ, S);
    const size = this.long * S.x;
    const inn = C.copy(this.in).applyQuaternion(HQ);
    const gap = size * .03;

    for (const b of L) {
      b.was.copy(b.at);
      b.at.copy(b.rest).applyMatrix4(this.head.matrixWorld);
    }

    if (!this.live) {
      for (const b of L) {
        b.p.copy(b.at);
        b.was.copy(b.at);
        b.v.set(0, 0, 0);
      }
      this.live = true;
    }

    // a dash or a blink brings it along and gives it a kick
    A.copy(L[0].at).sub(L[0].was);
    if (A.length() > size * 2.5) {
      B.copy(A)
        .normalize()
        .multiplyScalar(-size * 14);
      for (const b of L) {
        b.p.add(A);
        b.was.copy(b.at);
        b.v.copy(B);
      }
    }

    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    for (let k = 1; k <= steps; k++) {
      for (let i = 1; i <= n; i++) {
        const b = L[i];
        const w = 6.2832 * s.speed * (1 + s.whip * (1 - 2 * b.k));
        const c = 2 * s.settle * w;

        B.lerpVectors(b.was, b.at, k / steps);
        b.off.copy(b.p).sub(B);
        A.copy(b.at)
          .sub(b.was)
          .multiplyScalar((1 - s.trail) / dt);

        b.v
          .addScaledVector(b.off, -w * w * h)
          .addScaledVector(A, c * h)
          .multiplyScalar(1 / (1 + c * h));
        b.p.addScaledVector(b.v, h);
        // her head is in the way
        const d = B.sub(b.p).dot(inn) * -1 - gap;
        const vin = b.v.dot(inn) - A.copy(b.at).sub(b.was).divideScalar(dt).dot(inn);
        if (d > 0) {
          b.p.addScaledVector(inn, -d);
          if (vin > 0) b.v.addScaledVector(inn, -(1 + s.knock) * vin);
        }
      }
    }
    L[0].now.copy(L[0].at);
    for (let i = 1; i <= n; i++) {
      const b = L[i];
      const far = size * s.reach;
      b.off.copy(b.p).sub(b.at);
      const m = b.off.length();
      if (m > far * 1.6) {
        b.off.multiplyScalar((far * 1.6) / m);
        b.p.copy(b.at).add(b.off);
      }

      // soft stop. The bottom hardly moves and the tip a lot, so it bends in one smooth curve
      const l = b.off.length();
      b.now.copy(b.at);
      if (l > 1e-6) b.now.addScaledVector(b.off, (far * b.k ** 1.3 * Math.tanh(l / far)) / l);
    }

    PQ.copy(HQ);
    for (let i = 0; i < n; i++) {
      const b = L[i];
      const e = L[i + 1];
      A.copy(e.at).sub(b.at).normalize();
      B.copy(e.now).sub(b.now).normalize();
      DQ.setFromUnitVectors(A, B);
      WQ.copy(DQ).multiply(HQ).multiply(b.world);
      b.o.quaternion.copy(PQ.invert()).multiply(WQ);
      PQ.copy(WQ);
    }

    L[0].o.updateMatrixWorld(true);
  }
}
