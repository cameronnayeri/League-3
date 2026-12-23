/* A suitcase that opens in the hand, like Roamer's. Any model with the bones `case` (in the left hand, its middle is the
   grip) and `lid` under it (its middle is the hinge, at the bottom of the seam) can use it. It turns bones after the
   animation, so it works with every clip, and with a new model as long as those names stay.

     const lid = new Lid(THREE, model);   once, after the model is loaded
     lid.update(open);                    every picture, after the mixer and before the coat (tails.js)

   open: { k, lift }, both 0 to 1 (k may go a little over, for a bounce)
     k      how far the lid is open
     lift   how much he holds the case out in front of him, turned so that the opening faces ahead
   Who opens it and when is in fx/roamer.js (openCase). The feel is here, in degrees. */
export const FEEL = {
  wide: 104,   // how far the lid opens. 90 is flat out ahead, more hangs down
  arm: 36,     // how far the upper arm swings forward
  elbow: 8,    // how far the forearm comes up on top of that
  turn: 90,    // how far the case turns, so the stickers face ahead. Forearm and hand share it
  tip: 24      // how far the bottom of the case kicks out ahead, so the opening looks up a little
};

export class Lid {
  constructor(THREE, root) {
    const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
    this.root = root;
    this.by = {};
    root.traverse(o => { if (o.isBone) this.by[o.name] = o; });
    this.ok = ['armR', 'armL', 'foreL', 'handL', 'case', 'lid'].every(n => this.by[n]);
    this.hinge = this.ok && this.by.lid.quaternion.clone();
    this.up = V(); this.side = V(); this.A = V(); this.B = V(); this.R = Q(); this.P = Q(); this.W = Q(); this.C = Q();
    this.mouth = V();
    /* the line the lid turns round, seen from the case: he stands in his rest pose here, stickers to his left */
    if (this.ok) {
      root.updateWorldMatrix(true, true);
      const at = n => V().setFromMatrixPosition(this.by[n].matrixWorld);
      this.up.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(this.W));
      const left = at('armL').sub(at('armR'));
      left.addScaledVector(this.up, -left.dot(this.up)).normalize();
      this.hang = root.getWorldQuaternion(Q()).invert().multiply(this.by.case.getWorldQuaternion(Q()));
      this.left = left.clone().applyQuaternion(this.W.invert());
      this.axis = this.up.clone().cross(left).applyQuaternion(this.by.case.getWorldQuaternion(this.P).invert());
    }
  }
  /* turns a bone by deg round a line in the world, on top of the pose it has */
  turn(b, axis, deg) {
    if (!deg) return;
    b.parent.getWorldQuaternion(this.P);
    this.R.setFromAxisAngle(axis, deg * Math.PI / 180);
    this.W.copy(this.P).invert().multiply(this.R).multiply(this.P);
    b.quaternion.premultiply(this.W);
    b.updateWorldMatrix(false, true);
  }
  update(open) {
    if (!this.ok) return;
    const { by, up, side, A, B, W } = this;
    by.lid.quaternion.copy(this.hinge);   // no clip moves the lid, so nothing else would close it again
    this.root.updateWorldMatrix(true, true);
    if (open && (open.k > 0 || open.lift > 0)) {
      const { k, lift } = open;
      this.root.getWorldQuaternion(W);
      up.set(0, 0, 1).applyQuaternion(W);   // models stand along z, like the game
      side.copy(this.left).applyQuaternion(W);
      const c = by.case, keep = c.getWorldQuaternion(this.C);
      this.turn(by.armL, side, -FEEL.arm * lift);
      this.turn(by.foreL, side, -FEEL.elbow * lift);
      A.setFromMatrixPosition(by.handL.matrixWorld).sub(B.setFromMatrixPosition(by.foreL.matrixWorld)).normalize();
      this.turn(by.foreL, A, FEEL.turn * .5 * lift);
      this.turn(by.handL, up, -FEEL.turn * .5 * lift);
      /* the case goes from how it hung before the arm moved to facing straight ahead, whatever the clip does with the hand */
      this.R.setFromAxisAngle(up, -FEEL.turn * Math.PI / 180);
      keep.slerp(this.R.multiply(this.root.getWorldQuaternion(W)).multiply(this.hang), Math.min(1, lift));
      this.P.copy(c.parent.getWorldQuaternion(W)).invert();
      c.quaternion.copy(this.P).multiply(keep);
      c.updateWorldMatrix(false, true);
      this.turn(c, side, -FEEL.tip * lift);
      B.copy(this.axis).applyQuaternion(c.getWorldQuaternion(W));
      this.turn(by.lid, B, FEEL.wide * k);
    }
    this.mouth.setFromMatrixPosition(by.case.matrixWorld).lerp(B.setFromMatrixPosition(by.lid.matrixWorld), .55);
  }
}
