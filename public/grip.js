/* An arm that reaches for a spot while any move plays: he holds something up, or grabs something. The shoulder and the elbow are worked out, whatever the clip does with them.
   In an item of gfx.js: grip: { arm: 'R', to: [x, y, z], k }   to: where the hand should be, in the game's units. k: 0 is the clip, 1 is all the way there
   In an effects file: env.state(u).grip = { arm, to, k, till: env.NOW + .1 }, again in every picture (world.js passes it on). Example: ikerip in fx/ike-cel.js
   For any model with the bones armR, foreR and handR (or L) */
let V;
/* turns a bone so that what points along from points along to, in the world */
function swing(b, from, to, k) {
  V.q.setFromUnitVectors(V.f.copy(from).normalize(), V.t.copy(to).normalize());
  if (k < 1) V.q.slerp(V.one, 1 - k);
  b.parent.matrixWorld.decompose(V.p, V.w, V.s);
  b.quaternion.premultiply(V.w).premultiply(V.q).premultiply(V.w.invert());
  b.updateWorldMatrix(false, true);
}
/* before the clip is played: what was turned goes back, because a clip does not write a bone that stands still again */
export function letGo(inst) {
  if (inst.held) for (const [b, q] of inst.held) b.quaternion.copy(q);
  inst.held = null;
}
/* after it */
export function grip(THREE, inst, { arm = 'R', to, k = 1 }) {
  const A = inst.by['arm' + arm], B = inst.by['fore' + arm], C = inst.by['hand' + arm];
  if (!A || !B || !C || !(k > 0)) return;
  V ||= Object.fromEntries([...'abceftpsdn'].map(n => [n, new THREE.Vector3()]).concat([...'qw'].map(n => [n, new THREE.Quaternion()]), [['one', new THREE.Quaternion()]]));
  inst.held = [A, B].map(b => [b, b.quaternion.clone()]);
  A.updateWorldMatrix(true, true);
  const { a, b, c, e, d, n } = V, at = (v, o) => v.setFromMatrixPosition(o.matrixWorld);
  at(a, A); at(b, B); at(c, C);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), far = Math.min((l1 + l2) * .985, Math.max(Math.abs(l1 - l2) * 1.05, d.fromArray(to).sub(a).length())), x = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  d.normalize();
  n.set(0, 0, -1).addScaledVector(d, d.z); // the elbow hangs down
  if (n.lengthSq() < .01) n.copy(b).sub(a).addScaledVector(d, -n.dot(d));
  n.normalize();
  e.copy(a).addScaledVector(d, x).addScaledVector(n, h);
  swing(A, b.sub(a), e.sub(a), k);
  at(b, B); at(c, C);
  e.copy(a).addScaledVector(d, far); at(a, A); // where the hand ends up
  swing(B, c.sub(b), e.sub(b), k);
}
