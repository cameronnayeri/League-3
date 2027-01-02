'use strict';
/* The move somebody does while they channel: Recall, and Teleport too. Looks only, nothing here changes the rules.
   Each champion has poses in public/moves/channel.json. Nothing is added to the .glb: when a model has loaded, make() works out the whole body from those poses once
   and hands it over as normal clips, "channel" and the jump at the end, "channelup", so blending, hair, coats and tails work as with every other move. Gimbal (gimbal.js) and Beebo (human.js) are moved by code
   and have their own.

   A champion in the file:
     about            what he does, in words
     loop: [a, b]     seconds. Before a he gets into it, a to b goes round as long as it lasts
     go               seconds: after b he jumps up, and this long before the channel is over that part starts (the clip "channelup"). world.js does the timing, see at()
     base, baseAt     the clip (and the second in it) everything not written here is taken from: fingers, loose parts, what he holds. "idle" and 0 if not said
     keys             [[second, value], ...] for each part, smooth in between without ever going past a key. Only a value: the same all the time
     up               where the jump at the end goes, for each part. What is not in there comes from "up" at the top of the file, which is everybody's
     sway             [[how much, times round in one loop, where it starts (0 to 1)], ...] for each part, added on top. It fades in on the way into the loop and out on the way out
     hide, show       bones that are shrunk to nothing, or that the base clip hides and this move needs

   Lengths: hips are 50 above the street when he stands, whoever he is. Places are [to his left, forward, up] from the spot he stands on, angles in degrees.
     whole            all of him about that spot: [to his left, forward, up, lean forward, tip to his left, turn to his left]
     hips             where they are                                turn, chest  [lean forward, tip to his left, turn to his left], chest on top of the hips
     head             the same, but seen from the ground: he keeps looking there whatever the back does
     handL, handR     where the wrist is                            elbowL, elbowR, kneeL, kneeR   which way it points
     onL, onR         "head", "chest" or "hips": the hand is then counted from that bone and goes along with it
     palmL, palmR     [which way the fingers point (3 numbers), which way the palm faces (3 numbers)], without it the hand goes on straight from the arm
     fistL, fistR     0 flat, 1 closed                              shrugL, shrugR   a shoulder, [forward, up] in degrees
     footL, footR     where the ankle is                            soleL, soleR    [turned out, heel up, tipped out]
     tail             [up, to his left, curl up] in degrees for each bone of a tail (Goro)
     place            { bone: { at: keys, turn: keys } } a thing set down in the world, like Roamer's suitcase */
(root => {
const RAD = Math.PI / 180;
const FPS = 30;
const HUMAN = {
  hips: 'hips', spine: ['spine', 'spine1', 'chest'], neck: ['neck'], head: 'head',
  arm: s => ['shoulder' + s, 'arm' + s, 'fore' + s, 'hand' + s], leg: s => ['leg' + s, 'shin' + s, 'foot' + s],
  finger: s => new RegExp('^' + (s === 'L' ? 'Left' : 'Right') + 'Hand(Index|Middle|Ring|Pinky)[123]$')
};
const MONKEY = {
  hips: 'Hip', spine: ['Waist', 'Spine01', 'Spine02'], neck: ['NeckTwist01', 'NeckTwist02'], head: 'Head',
  arm: s => [s + '_Clavicle', s + '_Upperarm', s + '_Forearm', s + '_Hand'], leg: s => [s + '_Thigh', s + '_Calf', s + '_Foot'],
  finger: s => new RegExp('^' + s + '_(Index|Mid|Ring|Pinky)[123]$'), tail: /^Tail\d\d$/
};

/* a value between keys: smooth, flat at every turning point, never past a key */
function curve(K, t) {
  const n = K.length;
  const val = i => (Array.isArray(K[i][1]) ? K[i][1] : [K[i][1]]);
  if (t <= K[0][0]) return val(0);
  if (t >= K[n - 1][0]) return val(n - 1);
  let i = 0;
  while (t >= K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0];
  const f = (t - K[i][0]) / h;
  const a = val(i);
  const b = val(i + 1);
  return a.map((v, j) => {
    const slope = k => (val(k + 1)[j] - val(k)[j]) / (K[k + 1][0] - K[k][0]);
    const lean = k => {
      if (k <= 0 || k >= n - 1) return 0;
      const p = slope(k - 1);
      const q = slope(k);
      return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
    };
    const f2 = f * f;
    const f3 = f2 * f;
    return v * (2 * f3 - 3 * f2 + 1) + b[j] * (3 * f2 - 2 * f3) + h * (lean(i) * (f3 - 2 * f2 + f) + lean(i + 1) * (f3 - f2));
  });
}
const ease = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);

/* the keys as written, and the jump at the end that everybody has: a dip, then up with the arms thrown high */
function full(D, all) {
  const b = D.loop[1];
  const end = b + D.go;
  const up = { ...((all || {}).up || {}), ...(D.up || {}) };
  const keys = {};
  for (const k of new Set([...Object.keys(D.keys), ...Object.keys(up)])) {
    const v = D.keys[k] ?? (k === 'whole' ? [0, 0, 0, 0, 0, 0] : null);
    if (v == null || (D.still || []).includes(k)) { if (v != null) keys[k] = Array.isArray(v[0]) ? v : [[0, v]]; continue; }
    const K = (Array.isArray(v) && Array.isArray(v[0]) ? v : [[0, v]]).slice();
    if (up[k] != null) {
      if (K[K.length - 1][0] < b) K.push([b, K[K.length - 1][1]]);
      K.push([end, up[k]]);
    }
    keys[k] = K;
  }
  return { ...D, keys };
}

/* which clip to show, and which second of it: e since he started, left until the channel is over */
function at(mark, e, left) {
  const [a, b] = mark.loop;
  if (left < mark.go) return ['channelup', Math.max(0, mark.go - left)];
  return ['channel', e < b ? e : a + ((e - a) % (b - a))];
}

/* the skeleton as gfx.js keeps it stands the way the game does, turned by its first two parts. Without them it is as in the .glb */
const inFile = nodes => nodes.slice(2).map(n => ({ ...n, parent: Math.max(-1, n.parent - 2) }));

/* T: three.js, nodes: the resting skeleton (m.nodes in gfx.js), clips: the ones of the model, D: his part of channel.json, all: the whole file. Gives back { clips, mark }, or null if this is not a body it knows */
function make(T, nodes, clips, D, all) {
  if (!D) return null;
  D = full(D, all);
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const Q = () => new T.Quaternion();
  const id = {};
  nodes.forEach((n, i) => (id[n.name] = i));
  const R = id.hips != null ? HUMAN : id.Hip != null && id.L_Thigh != null ? MONKEY : null;
  if (!R) return null;

  /* at rest, in the space of the file: x to his left, y up, z forward */
  const world = [];
  for (const n of nodes) {
    const m = new T.Matrix4().compose(V(...n.t), Q().fromArray(n.q), V(...n.s));
    world.push(n.parent < 0 ? m : m.premultiply(world[n.parent]));
  }
  const rp = world.map(m => V().setFromMatrixPosition(m));
  const rq = world.map(m => { const q = Q(); m.decompose(V(), q, V()); return q; });
  const unit = rp[id[R.hips]].y / 50;
  const place = a => V(a[0], a[2], a[1]).multiplyScalar(unit);
  const way = a => V(a[0], a[2], a[1]).normalize();
  const about = (x, y, z, r) => Q().setFromAxisAngle(V(x, y, z).normalize(), r * RAD);
  const angle = a => about(0, 1, 0, a[2] || 0).multiply(about(1, 0, 0, a[0] || 0)).multiply(about(0, 0, 1, -(a[1] || 0)));
  const frame = (d, n) => {
    const x = d.clone().normalize();
    const z = n.clone().addScaledVector(x, -n.dot(x)).normalize();
    return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, V().crossVectors(z, x), z));
  };

  /* what the base clip has for every bone, so nothing this move does not mention is lost while two moves blend */
  const base = {};
  const from = clips.find(c => c.name === (D.base || 'idle')) || clips[0];
  if (from) {
    for (const k of from.tracks) {
      const cut = k.name.lastIndexOf('.');
      (base[k.name.slice(0, cut)] ||= {})[k.name.slice(cut + 1)] = Array.from(k.createInterpolant().evaluate(D.baseAt || 0));
    }
  }
  const local = i => (base[nodes[i].name] || {}).quaternion || nodes[i].q;
  const offset = i => (base[nodes[i].name] || {}).position || nodes[i].t;

  const limb = (names, pole) => {
    const [a, b, c] = names.map(n => id[n]);
    const all = rp[c].clone().sub(rp[a]);
    const u = rp[b].clone().sub(rp[a]);
    const l = rp[c].clone().sub(rp[b]);
    const bent = u.clone().addScaledVector(all, -u.dot(all) / all.lengthSq());
    const side = bent.length() > .1 * all.length() ? bent : pole;
    const n = V().crossVectors(all, side).normalize();
    return { a, b, c, lu: u.length(), ll: l.length(), fu: frame(u, n).invert(), fl: frame(l, n).invert() };
  };
  const arms = {};
  const legs = {};
  for (const s of ['L', 'R']) {
    const A = R.arm(s);
    const g = s === 'L' ? 1 : -1;
    arms[s] = { sh: id[A[0]], ...limb(A.slice(1), V(0, 0, -1)), g };
    const d = rp[arms[s].c].clone().sub(rp[arms[s].b]).normalize();
    arms[s].out = d;
    arms[s].fh = frame(d, V(g * d.y, -g * d.x, 0)).invert(); // fingers and palm at rest
    arms[s].fingers = nodes.map((n, i) => i).filter(i => R.finger(s).test(nodes[i].name));
    legs[s] = { ...limb(R.leg(s), V(0, 0, 1)), g };
  }
  const tail = R.tail ? nodes.map((n, i) => i).filter(i => R.tail.test(nodes[i].name)).sort((a, b) => (nodes[a].name < nodes[b].name ? -1 : 1)) : [];

  const [a, b] = D.loop;
  const end = b + D.go;
  const get = (k, t, or) => {
    const v = D.keys[k] ? curve(D.keys[k], t).slice() : or ? or.slice() : null;
    const sw = (D.sway || {})[k];
    if (v && sw) {
      const much = ease(t / a) * ease((end - t) / D.go);
      for (const [amp, times, start] of sw) {
        const s = Math.sin(2 * Math.PI * (times * ((t - a) / (b - a)) + (start || 0))) * much;
        (Array.isArray(amp) ? amp : [amp]).forEach((x, i) => (v[i] += x * s));
      }
    }
    return v;
  };

  const turns = {}; // bone: [x, y, z, w, x, y, ...]
  const moves = {};
  const put = (list, i, v) => (list[nodes[i].name] ||= []).push(...v);
  const N = Math.round(end * FPS);
  const times = Array.from({ length: N + 1 }, (_, i) => i / FPS);

  for (const t of times) {
    const wq = []; // where every bone is now, filled from the hips outward
    const wp = [];
    const settle = i => {
      if (wq[i]) return;
      const p = nodes[i].parent;
      if (p < 0 || i === id[R.hips]) { wq[i] = rq[i].clone(); wp[i] = rp[i].clone(); return; }
      settle(p);
      wq[i] = wq[p].clone().multiply(Q().fromArray(local(i)));
      spot(i);
    };
    const spot = i => {
      const p = nodes[i].parent;
      settle(p);
      const sc = V().setFromMatrixScale(world[p]);
      wp[i] = V(...offset(i)).multiply(sc).applyQuaternion(wq[p]).add(wp[p]);
    };
    const set = (i, d) => { // d: how far it is turned in the world from where it rests
      const p = nodes[i].parent;
      settle(p);
      if (!wp[i]) spot(i);
      wq[i] = d.clone().multiply(rq[i]);
      put(turns, i, wq[p].clone().invert().multiply(wq[i]).toArray());
    };
    const now = i => wq[i].clone().multiply(rq[i].clone().invert());

    /* the trunk */
    const H = id[R.hips];
    const W = get('whole', t, [0, 0, 0, 0, 0, 0]);
    const turned = angle(get('turn', t, [0, 0, 0]));
    wp[H] = place(get('hips', t, [0, 0, 50]));
    settle(nodes[H].parent);
    wq[H] = null;
    set(H, turned);
    const C = angle(get('chest', t, [0, 0, 0]));
    R.spine.forEach((n, i) => set(id[n], turned.clone().multiply(Q().slerp(C, (i + 1) / R.spine.length))));
    const top = turned.clone().multiply(C);
    const hd = angle(get('head', t, [0, 0, 0]));
    R.neck.forEach((n, i) => set(id[n], top.clone().slerp(hd, (i + 1) / (R.neck.length + 1))));
    set(id[R.head], hd);

    const bend = (L, goal, pole, before) => {
      const o = wp[L.a];
      const d = goal.clone().sub(o);
      const far = Math.max(Math.abs(L.lu - L.ll) * 1.02, Math.min(d.length(), (L.lu + L.ll) * .995));
      d.normalize();
      const n = V().crossVectors(d, pole).normalize();
      const up = Math.acos(Math.max(-1, Math.min(1, (L.lu ** 2 + far ** 2 - L.ll ** 2) / (2 * L.lu * far))));
      const u = d.clone().applyQuaternion(Q().setFromAxisAngle(n, up)); // toward the pole
      const mid = o.clone().addScaledVector(u, L.lu);
      const l = o.clone().addScaledVector(d, far).sub(mid).normalize();
      set(L.a, frame(u, n).multiply(L.fu));
      const low = frame(l, n).multiply(L.fl);
      set(L.b, before ? before(low, l) : low);
    };

    for (const s of ['L', 'R']) {
      const A = arms[s];
      const on = D['on' + s];
      const hub = on && id[on === 'chest' ? R.spine[2] : on === 'hips' ? R.hips : R.head];
      const h = get('hand' + s, t, [A.g * 18, 2, 42]);
      const goal = on ? place(h).applyQuaternion(now(hub)).add(wp[hub]) : place(h);
      const sg = get('shrug' + s, t, [0, 0]);
      set(A.sh, top.clone().multiply(about(0, 1, 0, -A.g * sg[0])).multiply(about(0, 0, 1, A.g * sg[1])));
      wp[A.a] = null;
      spot(A.a);
      const palm = get('palm' + s, t);
      let hand = null;
      if (palm) {
        hand = frame(way(palm.slice(0, 3)), way(palm.slice(3))).multiply(A.fh);
        if (on) hand.premultiply(now(hub));
      }
      bend(A, goal, way(get('elbow' + s, t, [A.g * .6, -1, -.3])), (low, l) => {
        if (!hand) return low;
        /* half the twist of the wrist is in the forearm */
        const r = hand.clone().multiply(low.clone().invert());
        const tw = Q().set(l.x * (r.x * l.x + r.y * l.y + r.z * l.z), l.y * (r.x * l.x + r.y * l.y + r.z * l.z), l.z * (r.x * l.x + r.y * l.y + r.z * l.z), r.w);
        if (tw.lengthSq() < 1e-6) return low;
        tw.normalize();
        if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
        return Q().slerp(tw, .5).multiply(low);
      });
      wp[A.c] = null;
      spot(A.c);
      set(A.c, hand || now(A.b));
      const fist = get('fist' + s, t);
      if (fist) {
        /* a finger closes toward the palm, about the line across the knuckles */
        const palmAt = V(A.g * A.out.y, -A.g * A.out.x, 0).normalize();
        const axis = V().crossVectors(A.out, palmAt).normalize();
        for (const i of A.fingers) {
          const nth = +nodes[i].name.slice(-1);
          set(i, now(A.c).multiply(Q().setFromAxisAngle(axis, fist[0] * [0, 70, 155, 210][nth] * RAD)));
        }
      }
    }

    for (const s of ['L', 'R']) {
      const L = legs[s];
      wp[L.a] = null;
      spot(L.a);
      const so = get('sole' + s, t, [10, 0, 0]);
      bend(L, place(get('foot' + s, t, [L.g * 7, -1, 7])), way(get('knee' + s, t, [L.g * .25, 1, 0])));
      wp[L.c] = null;
      spot(L.c);
      set(L.c, angle([so[1], L.g * (so[2] || 0), L.g * so[0]]));
    }

    if (tail.length && D.keys.tail) {
      const k = tail.length;
      let q = now(nodes[tail[0]].parent);
      tail.forEach((i, j) => {
        const v = get('tail', t - 0);
        const sw = ((D.wave || [0, 1, 0])[0]) * Math.sin(2 * Math.PI * ((D.wave || [0, 1, 0])[1] * ((t - a) / (b - a)) - (j / k) * (D.wave || [0, 1, 0])[2])) * ease(t / a) * ease((end - t) / D.go);
        q = q.clone().multiply(about(1, 0, 0, v[0] + (v[2] * j) / k)).multiply(about(0, 0, 1, -(v[1] + sw)));
        set(i, q);
      });
    }

    /* things set down somewhere */
    for (const [n, p] of Object.entries(D.place || {})) {
      const i = id[n];
      if (i == null) continue;
      const up = nodes[i].parent;
      settle(up);
      const d = place(curve(p.at, t)).sub(wp[up]).applyQuaternion(wq[up].clone().invert()).divide(V().setFromMatrixScale(world[up]));
      put(moves, i, d.toArray());
      put(turns, i, wq[up].clone().invert().multiply(angle(curve(p.turn, t))).multiply(rq[i]).toArray());
    }

    /* all of him at once: turned about the spot he stands on, which only the hips have to know */
    const wh = angle(W.slice(3));
    const P = nodes[H].parent;
    const hp = wp[H].clone().applyQuaternion(wh).add(place(W));
    const list = turns[nodes[H].name];
    const hq = rq[P].clone().invert().multiply(wh).multiply(wq[H]).toArray();
    list.splice(list.length - 4, 4, ...hq);
    put(moves, H, hp.applyMatrix4(world[P].clone().invert()).toArray());
  }

  for (const v of Object.values(turns)) {
    for (let i = 4; i < v.length; i += 4) { // the short way round from picture to picture
      if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) for (let j = 0; j < 4; j++) v[i + j] *= -1;
    }
  }
  /* pictures n0 to n1 of it as one clip */
  const cut = (name, n0, n1) => {
    const tracks = [];
    const when = times.slice(0, n1 - n0 + 1);
    for (const [n, v] of Object.entries(turns)) tracks.push(new T.QuaternionKeyframeTrack(n + '.quaternion', when, v.slice(n0 * 4, (n1 + 1) * 4)));
    for (const [n, v] of Object.entries(moves)) tracks.push(new T.VectorKeyframeTrack(n + '.position', when, v.slice(n0 * 3, (n1 + 1) * 3)));
    for (const [n, o] of Object.entries(base)) {
      if (o.quaternion && !turns[n]) tracks.push(new T.QuaternionKeyframeTrack(n + '.quaternion', [0], o.quaternion));
      if (o.position && !moves[n]) tracks.push(new T.VectorKeyframeTrack(n + '.position', [0], o.position));
      const sc = (D.hide || []).includes(n) ? [.001, .001, .001] : (D.show || []).includes(n) ? [1, 1, 1] : o.scale;
      if (sc) tracks.push(new T.VectorKeyframeTrack(n + '.scale', [0], sc));
    }
    return new T.AnimationClip(name, (n1 - n0) / FPS, tracks);
  };
  const B = Math.round(b * FPS);
  return { clips: [cut('channel', 0, B), cut('channelup', B, N)], mark: { loop: [a, b], go: D.go } };
}

root.Channel = { make, at, inFile };
if (typeof module !== 'undefined') module.exports = root.Channel;
})(typeof window !== 'undefined' ? window : globalThis);
