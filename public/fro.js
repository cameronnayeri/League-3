/* Springy hair for a character whose head has the bones froTop, froBack, froFront, froL and froR.
   Each bone is a soft weight on a spring. It wants to sit where the head puts it, so it lags when he starts,
   swings past when he stops, and settles. It runs after the animation, so it works with every clip.

     const fro = new Fro(THREE, model);      once, after the model is loaded
     fro.update(dt);                         every frame, after the mixer. dt in seconds

   Sizes come from the hair itself, so it looks the same at any scale. Change the feel in fro.set. */
export const FEEL = {
  speed: 4.2, // swings a second. Lower is heavier and lazier
  settle: .77, // 0 wobbles forever, 1 stops dead with no swing
  amount: 1.15, // how far it moves. 0 is off
  trail: .45, // how much it leans back while he runs at a steady speed
  puff: .3, // how much the sides spread when the top is pushed down
  reach: .42 // the farthest it can go, next to the width of the hair
};

// the top is the slowest, so it never moves as one block
const NAMES = ['froTop', 'froBack', 'froFront', 'froL', 'froR'];
const PACE = [.92, 1.04, 1.12, 1, 1];

export class Fro {
  constructor(THREE, root, set = {}) {
    this.set = { ...FEEL, ...set };
    const by = {};
    const V = () => new THREE.Vector3();
    root.traverse(o => {
      if (NAMES.includes(o.name)) by[o.name] = o;
    });

    this.ok = NAMES.every(n => by[n]);
    if (!this.ok) return;
    this.root = root;
    this.head = by.froTop.parent;
    this.b = NAMES.map((n, i) => ({
      o: by[n],
      pace: PACE[i],
      rest: by[n].position.clone(),
      turn: by[n].quaternion.clone(),
      p: V(),
      v: V(),
      at: V(),
      was: V(),
      off: V(),
      dir: V()
    }));

    const [top, , , l, r] = this.b;
    this.mid = l.rest.clone().add(r.rest).multiplyScalar(.5);
    this.up = top.rest.clone().sub(this.mid).normalize();
    this.wide = l.rest.distanceTo(r.rest) / 2;

    for (const b of this.b) b.dir.copy(b.rest).sub(this.mid).normalize();

    this.A = V();
    this.B = V();
    this.M = V();
    this.Q = new THREE.Quaternion();
    this.HQ = new THREE.Quaternion();
    this.I = new THREE.Quaternion();
    this.S = V();
    this.live = false;
  }

  /* call when he is moved somewhere new, like a respawn, so the hair does not fly across the map */
  reset() {
    this.live = false;
  }

  update(dt) {
    if (!this.ok) return;
    const { set: s, b: L, A, B, M, S, HQ, Q, I } = this;
    dt = Math.min(.05, Math.max(0, dt));
    if (!dt) return;

    this.head.updateWorldMatrix(true, false);
    this.head.matrixWorld.decompose(A, HQ, S);
    const size = this.wide * S.x;
    const far = size * s.reach;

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

    // a blink brings it along and gives it a kick
    A.copy(L[0].at).sub(L[0].was);
    if (A.length() > size * 6) {
      B.copy(A)
        .normalize()
        .multiplyScalar(-size * 5);
      for (const b of L) {
        b.p.add(A);
        b.was.copy(b.at);
        b.v.copy(B);
      }
    }

    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    for (let k = 1; k <= n; k++) {
      M.set(0, 0, 0);
      for (const b of L) {
        B.lerpVectors(b.was, b.at, k / n);
        b.off.copy(b.p).sub(B);
        M.addScaledVector(b.off, 1 / L.length);
      }

      for (const b of L) {
        const w = 6.2832 * s.speed * b.pace;
        const c = 2 * s.settle * w;
        A.copy(b.at)
          .sub(b.was)
          .multiplyScalar((1 - s.trail) / dt);

        b.v.addScaledVector(b.off, -w * w * h).addScaledVector(M.sub(b.off), w * w * .5 * h);
        M.add(b.off);
        b.v.addScaledVector(A, c * h).multiplyScalar(1 / (1 + c * h));
        b.p.addScaledVector(b.v, h);
      }
    }
    I.copy(HQ).invert();
    for (const b of L) {
      b.off.copy(b.p).sub(b.at);
      const l = b.off.length();
      if (l > far * 2) {
        b.p.copy(b.at).addScaledVector(b.off, (far * 2) / l);
        b.off.multiplyScalar((far * 2) / l);
      }

      // soft stop, then into the head's own space
      const m = b.off.length();
      if (m > 1e-6) b.off.multiplyScalar((s.amount * far * Math.tanh(m / far)) / m);
      b.off.applyQuaternion(I).divideScalar(S.x || 1);
    }
    const press = -L[0].off.dot(this.up);
    L.forEach((b, i) => {
      if (i) b.off.addScaledVector(b.dir, press * s.puff);

      b.o.position.copy(b.rest).add(b.off);
      A.copy(b.o.position).sub(this.mid).normalize();
      Q.setFromUnitVectors(b.dir, A);
      I.identity().slerp(Q, .5);
      b.o.quaternion.copy(b.turn).premultiply(I);
      b.o.updateMatrixWorld(true);
    });
  }
}
