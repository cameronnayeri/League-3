/* Puts what a champion holds where public/holds.js says, after any move: the item, the other hand on it, and the fingers.
     loosen(inst)                  before the clip is played: everything back where the clip had it
     held(THREE, inst, H, a)       after it. H: Holds.of(champion), a: { clip, from: { clip }, k } like the game plays it
   inst: { by: { name: bone }, meshes }. gfx.js and the tool at /hold both use this, so what the tool shows is what a match shows */
import { grip, letGo } from './grip.js';

/* bones have other names in files from Mixamo, Tripo and Character Creator. In here everybody has ours */
const MIXAMO = { Hips: 'hips', Spine: 'spine', Spine1: 'spine1', Spine2: 'chest', Neck: 'neck', Head: 'head' };
const PART = { Shoulder: 'shoulder', Arm: 'arm', ForeArm: 'fore', Hand: 'hand', UpLeg: 'leg', Leg: 'shin', Foot: 'foot', ToeBase: 'toe',
  Clavicle: 'shoulder', Upperarm: 'arm', Forearm: 'fore', Thigh: 'leg', Calf: 'shin' };
export function ours(name) {
  const n = name.replace(/^mixamorig\d*[:_]?/i, '');
  if (MIXAMO[n]) return MIXAMO[n];
  const m = /^(Left|Right|L_|R_)(\w+)$/.exec(n);
  if (!m) return n;
  const left = m[1][0] === 'L', f = /^(?:Hand)?(Thumb|Index|Middle|Mid|Ring|Pinky)_?0?(\d)$/.exec(m[2]);
  if (f) return (left ? 'LeftHand' : 'RightHand') + (f[1] === 'Mid' ? 'Middle' : f[1]) + f[2];
  return PART[m[2]] ? PART[m[2]] + (left ? 'L' : 'R') : n;
}
export const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const SIDE = { L: 'LeftHand', R: 'RightHand' };

/* which way the fingers of a hand close, worked out from how the model was bound to its bones. Null without fingers */
function handOf(THREE, inst, s) {
  const by = inst.ours, V = () => new THREE.Vector3();
  const bind = new Map();
  for (const me of inst.meshes) if (me.isSkinnedMesh) me.skeleton.bones.forEach((b, i) => bind.has(b) || bind.set(b, me.skeleton.boneInverses[i].clone().invert()));
  const mat = b => bind.get(b) || b.matrixWorld, at = b => V().setFromMatrixPosition(mat(b));
  const hand = by['hand' + s], i1 = by[SIDE[s] + 'Index1'], i2 = by[SIDE[s] + 'Index2'];
  const last = by[SIDE[s] + 'Pinky1'] || by[SIDE[s] + 'Ring1'] || by[SIDE[s] + 'Middle1'], thumb = by[SIDE[s] + 'Thumb1'];
  if (!hand || !i1 || !i2) return null;
  const ahead = at(i2).sub(at(i1)).normalize();
  const side = last ? at(i1).sub(at(last)) : thumb ? at(thumb).sub(at(hand)) : null; // towards the index finger
  if (!side) return null;
  side.addScaledVector(ahead, -side.dot(ahead)).normalize();
  const palm = V().crossVectors(side, ahead).multiplyScalar(s === 'R' ? 1 : -1); // out of the palm
  const turn = (b, axis) => axis.clone().transformDirection(mat(b).clone().invert()).normalize();
  const bones = FINGERS.map((f, n) => {
    const l = [];
    for (let i = 1; i < 4; i++) {
      const b = by[SIDE[s] + f + i], next = by[SIDE[s] + f + (i + 1)];
      if (!b) break;
      const d = next ? at(next).sub(at(b)) : l.length ? at(b).sub(at(l[l.length - 1].b)) : ahead.clone();
      const to = n ? palm : palm.clone().sub(side).normalize(); // the thumb closes over the palm
      l.push({ b, axis: turn(b, V().crossVectors(d.normalize(), to).normalize()) });
    }
    return l;
  });
  const m = by[SIDE[s] + 'Middle1'] || i1, size = at(m).distanceTo(at(hand));
  const spot = at(hand).lerp(at(m), .72).addScaledVector(palm, size * .22), inv = mat(hand).clone().invert(), W = new THREE.Matrix4();
  /* in the hand's own directions: the middle of the palm, and a frame: y where the fingers point, z towards the index finger */
  return { bones, palm: spot.applyMatrix4(inv), frame: W.makeBasis(turn(hand, ahead.clone().cross(side)), turn(hand, ahead), turn(hand, side)) };
}
export function hands(THREE, inst) {
  if (!inst.ours) {
    inst.ours = {};
    for (const n in inst.by) inst.ours[ours(n)] ||= inst.by[n];
    inst.palms = { L: handOf(THREE, inst, 'L'), R: handOf(THREE, inst, 'R') };
  }
  return inst.palms;
}

const ZERO = [0, 0, 0], ONE = [0, 0, 0, 1];
/* the numbers of one item for one move */
export const pick = (h, clip) => (h.in && h.in[clip] ? { ...h, ...h.in[clip], in: null } : h);

let T;
function tools(THREE) {
  T ||= { p: new THREE.Vector3(), p2: new THREE.Vector3(), g: new THREE.Vector3(), s: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), w: new THREE.Quaternion(), m: new THREE.Matrix4() };
  return T;
}
const save = (inst, b) => inst.loose.push([b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);

export function loosen(inst) {
  const l = inst.loose;
  if (!l) return;
  for (let i = l.length; i--;) {
    const [b, p, q, s] = l[i];
    b.position.copy(p);
    b.quaternion.copy(q);
    b.scale.copy(s);
  }
  inst.loose = null;
}

export function held(THREE, inst, H, a) {
  if (!H) return;
  const { p, p2, g, q, q2, s, w, m } = tools(THREE), k = a.from ? Math.min(1, Math.max(0, a.k ?? 1)) : 1;
  inst.loose = [];
  const palms = hands(THREE, inst), late = [];
  for (const name in H) {
    const b = inst.by[name];
    if (!b) continue;
    const B = pick(H[name], a.clip), A = k < 1 ? pick(H[name], a.from.clip) : B, much = B.size ?? 1, was = A.size ?? 1;
    save(inst, b);
    const seen = b.scale.x > .5; // put away: the other hand lets go too
    p.fromArray(A.at || ZERO).lerp(p2.fromArray(B.at || ZERO), k);
    q.fromArray(A.turn || ONE).slerp(q2.fromArray(B.turn || ONE), k);
    const size = was + (much - was) * k;
    p.sub(g.fromArray(B.grip || ZERO).multiplyScalar(size).applyQuaternion(q)); // it turns around the spot where it is held
    b.position.add(p.multiply(b.scale).applyQuaternion(b.quaternion));
    b.quaternion.multiply(q);
    b.scale.multiplyScalar(size);
    if (seen && (A.hands || B.hands || A.curl || B.curl)) late.push([b, A, B]);
  }
  for (const [b, A, B] of late) {
    for (const d of 'LR') {
      const x = A.hands && A.hands[d], y = B.hands && B.hands[d], o = y || x, hand = inst.ours['hand' + d];
      if (!o || !hand || !inst.ours['arm' + d] || !inst.ours['fore' + d] || under(b, hand)) continue;
      const how = (x ? 1 - k : 0) + (y ? k : 0);
      p.fromArray((x || y).at).lerp(p2.fromArray(o.at), k);
      q.fromArray((x || y).turn).slerp(q2.fromArray(o.turn), k);
      for (const n of ['arm', 'fore', 'hand']) save(inst, inst.ours[n + d]);
      b.updateWorldMatrix(true, false);
      const root = b.matrixWorld;
      grip(THREE, { by: inst.ours }, { arm: d, to: p.applyMatrix4(root).toArray(), k: how });
      root.decompose(p2, w, s);
      q.premultiply(w);
      hand.parent.updateWorldMatrix(true, false);
      hand.parent.matrixWorld.decompose(p2, w, s);
      hand.quaternion.slerp(q.premultiply(w.invert()), how);
    }
    for (const d of 'LR') {
      const x = A.curl && A.curl[d], y = B.curl && B.curl[d];
      if ((!x && !y) || !palms[d]) continue;
      palms[d].bones.forEach((l, i) => {
        const deg = ((x && x[i]) || 0) * (1 - k) + ((y && y[i]) || 0) * k;
        if (!deg) return;
        for (const f of l) {
          save(inst, f.b);
          f.b.quaternion.multiply(q.setFromAxisAngle(f.axis, (deg * Math.PI) / 180));
        }
      });
    }
  }
}
/* does b hang on that hand? Then the hand cannot reach for it */
export const under = (b, hand) => {
  for (let o = b; o; o = o.parent) if (o === hand) return true;
  return false;
};
/* a thing the model does not have, on one of its bones */
export function addTo(THREE, scene, name, h, thing) {
  let on = null;
  scene.traverse(o => { if (!on && o.isBone && (o.name === h.on || ours(o.name) === h.on)) on = o; });
  if (!on) return null;
  const b = new THREE.Bone();
  b.name = name;
  b.add(thing);
  on.add(b);
  return b;
}
export { letGo };
