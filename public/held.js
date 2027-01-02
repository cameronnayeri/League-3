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
/* numbers under this name are for the hands, with nothing in them */
export const BARE = 'bare';
const SIDE = { L: 'LeftHand', R: 'RightHand' };

/* which way the fingers of a hand close, worked out from how the model was bound to its bones. Null without fingers */
function handOf(THREE, inst, s) {
  const by = inst.ours, V = () => new THREE.Vector3();
  const bind = new Map();
  for (const me of inst.meshes) if (me.isSkinnedMesh) me.skeleton.bones.forEach((b, i) => bind.has(b) || bind.set(b, me.skeleton.boneInverses[i].clone().invert()));
  const mat = b => bind.get(b) || b.matrixWorld, at = b => V().setFromMatrixPosition(mat(b));
  const hand = by['hand' + s], i1 = by[SIDE[s] + 'Index1'], i2 = by[SIDE[s] + 'Index2'];
  const last = by[SIDE[s] + 'Pinky1'] || by[SIDE[s] + 'Ring1'] || by[SIDE[s] + 'Middle1'], thumb = by[SIDE[s] + 'Thumb1'];
  const fore = by['fore' + s], head = by.head || by.neck, hips = by.hips;
  if (!hand || !fore) return null;
  const fingers = i1 && i2;
  const ahead = fingers ? at(i2).sub(at(i1)).normalize() : at(hand).sub(at(fore)).normalize();
  let side = fingers && last ? at(i1).sub(at(last)) : thumb ? at(thumb).sub(at(hand)) : null; // towards the index finger
  if (!side) { // a fist without fingers: the palm looks down
    if (!head || !hips) return null;
    side = V().crossVectors(ahead, at(head).sub(at(hips))).multiplyScalar(s === 'R' ? -1 : 1);
  }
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
      l.push(joint(b, V().crossVectors(d.normalize(), to).normalize(), d));
    }
    return l;
  });
  /* how a joint turns: x bends it towards the palm, y to the side of the thumb, z around itself. The left hand is the mirror of the right */
  function joint(b, bend, d) {
    const x = turn(b, bend), z = turn(b, d).multiplyScalar(s === 'R' ? 1 : -1), y = V().crossVectors(z, x).normalize();
    z.crossVectors(x, y);
    const frame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const rest = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(mat(b.parent).clone().invert().multiply(mat(b))));
    return { b, axis: x, frame, back: frame.clone().invert(), rest };
  }
  const m = by[SIDE[s] + 'Middle1'] || i1, tip = m ? at(m) : at(hand).lerp(at(fore), -.4), size = tip.distanceTo(at(hand));
  const spot = at(hand).lerp(tip, .72).addScaledVector(palm, size * .22), inv = mat(hand).clone().invert(), W = new THREE.Matrix4();
  /* in the hand's own directions: the middle of the palm, and a frame: y where the fingers point, z towards the index finger */
  return { bones, wrist: joint(hand, V().crossVectors(ahead, palm), ahead), palm: spot.applyMatrix4(inv), frame: W.makeBasis(turn(hand, ahead.clone().cross(side)), turn(hand, ahead), turn(hand, side)) };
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

const RAD = Math.PI / 180;
/* a turn of a joint: [bend, side, around] in degrees, in its own frame */
export const bent = (THREE, q, j, a) => q.setFromEuler(new THREE.Euler(a[0] * RAD, a[1] * RAD, a[2] * RAD)).premultiply(j.frame).multiply(j.back);
export const jointOf = (palm, name) => (name === 'wrist' ? palm.wrist : (palm.bones[FINGERS.indexOf(name.slice(0, -1))] || [])[name.slice(-1) - 1]);

/* turns a bone by q, given in the world */
function swing(THREE, b, q) {
  const w = b.parent.getWorldQuaternion(new THREE.Quaternion());
  b.quaternion.premultiply(w).premultiply(q).premultiply(w.invert());
  b.updateWorldMatrix(false, true);
}
const face = (b, w) => { // points the hand the way it was
  const p = b.parent.getWorldQuaternion(w.clone());
  b.quaternion.copy(p.invert().multiply(w));
  b.updateWorldMatrix(false, true);
};
/* brings a hand to a spot. The elbow stays on the side where the move has it */
function bring(THREE, inst, d, to) {
  const A = inst.ours['arm' + d], B = inst.ours['fore' + d], C = inst.ours['hand' + d], V = () => new THREE.Vector3(), at = o => V().setFromMatrixPosition(o.matrixWorld), q = new THREE.Quaternion();
  A.updateWorldMatrix(true, true);
  const a = at(A), l1 = a.distanceTo(at(B)), l2 = at(B).distanceTo(at(C)), way = to.clone().sub(a), look = C.getWorldQuaternion(new THREE.Quaternion());
  const far = Math.min((l1 + l2) * .995, Math.max(Math.abs(l1 - l2) * 1.02, way.length()));
  way.normalize();
  swing(THREE, A, q.setFromUnitVectors(at(C).sub(a).normalize(), way));
  const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = at(B).sub(a);
  n.addScaledVector(way, -n.dot(way));
  if (n.lengthSq() < 1e-4 * l1 * l1) n.set(0, 0, -1).addScaledVector(way, way.z);
  const e = a.clone().addScaledVector(way, x).addScaledVector(n.normalize(), h);
  swing(THREE, A, q.setFromUnitVectors(at(B).sub(a).normalize(), e.clone().sub(a).normalize()));
  swing(THREE, B, q.setFromUnitVectors(at(C).sub(at(B)).normalize(), a.clone().addScaledVector(way, far).sub(at(B)).normalize()));
  face(C, look);
}
/* turns the elbow around the line from the shoulder to the hand. The hand stays */
function elbow(THREE, inst, d, deg) {
  const A = inst.ours['arm' + d], C = inst.ours['hand' + d], V = () => new THREE.Vector3();
  A.updateWorldMatrix(true, true);
  const look = C.getWorldQuaternion(new THREE.Quaternion()), line = V().setFromMatrixPosition(C.matrixWorld).sub(V().setFromMatrixPosition(A.matrixWorld)).normalize();
  swing(THREE, A, new THREE.Quaternion().setFromAxisAngle(line, deg * RAD * (d === 'R' ? 1 : -1)));
  face(C, look);
}

export function held(THREE, inst, H, a) {
  inst.base = inst.from = null;
  if (!H) return;
  const { p, p2, g, q, q2, s, w } = tools(THREE), k = a.from ? Math.min(1, Math.max(0, a.k ?? 1)) : 1;
  inst.loose = [];
  inst.base = new Map(); // what a joint was before it was posed, for the tool
  inst.from = {}; // and where the hands were
  const palms = hands(THREE, inst), late = [];
  for (const name in H) {
    const b = inst.by[name], bare = name === BARE;
    if (!b && !bare) continue;
    const B = pick(H[name], a.clip), A = k < 1 ? pick(H[name], a.from.clip) : B;
    let seen = true;
    if (b) {
      const much = B.size ?? 1, was = A.size ?? 1;
      save(inst, b);
      seen = b.scale.x > .5; // put away: the hands do what the move wants
      p.fromArray(A.at || ZERO).lerp(p2.fromArray(B.at || ZERO), k);
      q.fromArray(A.turn || ONE).slerp(q2.fromArray(B.turn || ONE), k);
      const size = was + (much - was) * k, o = a.over || a, sp = o.t != null && pick(H[name], o.clip).spin;
      if (sp && o.t > sp.from && o.t < sp.to) { // round a finger, whole turns, so it ends how it began
        const r = (o.t - sp.from) / (sp.to - sp.from);
        q2.setFromAxisAngle(g.set(1, 0, 0), (sp.fast && o.rate > 1.5 ? sp.fast : sp.turns) /* fewer turns when there is little time, or it flickers */ * Math.PI * 2 * r * (2 - r));
        p.add(g.fromArray(sp.at).applyQuaternion(q)).sub(g.fromArray(sp.at).applyQuaternion(q.multiply(q2)));
      }
      p.sub(g.fromArray(B.grip || ZERO).multiplyScalar(size).applyQuaternion(q)); // it turns around the spot where it is held
      b.position.add(p.multiply(b.scale).applyQuaternion(b.quaternion));
      b.quaternion.multiply(q);
      b.scale.multiplyScalar(size);
    }
    if (seen && (A.hands || B.hands || A.curl || B.curl || A.pose || B.pose || A.still || B.still || A.move || B.move)) late.push([b, A, B]);
  }
  if (!late.length) return;

  /* each hand: what it holds says how it looks, then other things, then the hands by themselves */
  const sides = [...'LR'].filter(d => inst.ours['hand' + d]).map(d => {
    const hand = inst.ours['hand' + d], arm = inst.ours['arm' + d] && inst.ours['fore' + d];
    const order = late.map(l => [!l[0] ? 2 : under(l[0], hand) ? 0 : 1, l]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const get = f => { for (const [, A, B] of order) { const x = A[f] && A[f][d], y = B[f] && B[f][d]; if (x || y) return [x, y]; } return []; };
    const on = arm && order.find(([b, A, B]) => b && !under(b, hand) && ((A.hands && A.hands[d]) || (B.hands && B.hands[d])));
    return { d, hand, arm, get, on };
  });
  const mix = (x, y) => (x || 0) * (1 - k) + (y || 0) * k;
  const angle = (x, y, j, out) => bent(THREE, out, j, x || ZERO).slerp(bent(THREE, q2, j, y || ZERO), k);
  const shape = ({ d, hand, arm, get, on }) => {
    const [mx, my] = get('move'), turn = mix(mx && mx.elbow, my && my.elbow);
    if (arm && turn) {
      for (const n of ['arm', 'hand']) save(inst, inst.ours[n + d]);
      elbow(THREE, inst, d, turn);
    }
    const h = palms[d];
    if (!h) return;
    const [x, y] = get('pose'), [cx, cy] = get('curl'), [sx, sy] = get('still');
    inst.base.set(hand, hand.quaternion.clone());
    if ((x && x.wrist) || (y && y.wrist)) {
      save(inst, hand);
      hand.quaternion.multiply(angle(x && x.wrist, y && y.wrist, h.wrist, q));
    }
    const fixed = mix(sx ? 1 : 0, sy ? 1 : 0);
    h.bones.forEach((l, f) => l.forEach((j, n) => {
      const name = FINGERS[f] + (n + 1), u = x && x[name], v = y && y[name], deg = mix(cx && cx[f], cy && cy[f]);
      if (!fixed && !u && !v && !deg) return;
      save(inst, j.b);
      if (fixed) j.b.quaternion.slerp(j.rest, fixed); // not what the move does with the fingers, but always the same hand
      inst.base.set(j.b, j.b.quaternion.clone());
      if (u || v) j.b.quaternion.multiply(angle(u, v, j, q));
      if (deg) j.b.quaternion.multiply(q.setFromAxisAngle(j.axis, deg * RAD));
    }));
  };
  const chest = inst.ours.chest || inst.ours.spine1 || inst.ours.hips;
  for (const o of sides) { // where a hand is moved to, seen from the chest
    if (!o.arm || !chest) continue;
    const [x, y] = o.get('move');
    o.hand.updateWorldMatrix(true, false);
    chest.updateWorldMatrix(true, false);
    const from = (inst.from[o.d] = { hand: new THREE.Vector3().setFromMatrixPosition(o.hand.matrixWorld), turn: new THREE.Quaternion(), size: 1 });
    chest.matrixWorld.decompose(p2, from.turn, s);
    from.size = s.x;
    p.set(...ZERO.map((_, i) => mix(x && x.at && x.at[i], y && y.at && y.at[i])));
    if (p.lengthSq() > 1e-8) {
      for (const n of ['arm', 'fore', 'hand']) save(inst, inst.ours[n + o.d]);
      bring(THREE, inst, o.d, p.multiplyScalar(s.x).applyQuaternion(from.turn).add(from.hand));
    }
    if (!o.on) shape(o);
  }
  for (const o of sides) { // the other hand, on the item that is in place now
    if (!o.arm || !chest) { shape(o); continue; }
    if (!o.on) continue;
    const { d, hand } = o, [b, A, B] = o.on, x = A.hands && A.hands[d], y = B.hands && B.hands[d];
    const how = (x ? 1 - k : 0) + (y ? k : 0);
    p.fromArray((x || y).at).lerp(p2.fromArray((y || x).at), k);
    q.fromArray((x || y).turn).slerp(q2.fromArray((y || x).turn), k);
    for (const n of ['arm', 'fore', 'hand']) save(inst, inst.ours[n + d]);
    b.updateWorldMatrix(true, false);
    grip(THREE, { by: inst.ours }, { arm: d, to: p.applyMatrix4(b.matrixWorld).toArray(), k: how });
    b.matrixWorld.decompose(p2, w, s);
    q.premultiply(w);
    hand.parent.updateWorldMatrix(true, false);
    hand.parent.matrixWorld.decompose(p2, w, s);
    hand.quaternion.slerp(q.premultiply(w.invert()), how);
    shape(o);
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
