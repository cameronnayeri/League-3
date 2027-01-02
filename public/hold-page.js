/* The held items tool, /hold: a champion plays their moves, you put what they hold where it belongs.
   Every number it makes goes to Holds (holds.js) and is used by held.js, the same code a match uses, so what you see here is what you get.
   Kept in the browser: the numbers in localStorage (mobaHolds, a match reads them too), opened files in IndexedDB */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { held, loosen, hands, pick, under, addTo, ours, bent, jointOf, BARE, FINGERS } from './held.js';

const $ = id => document.getElementById(id), RAD = Math.PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const round = (a, n = 4) => a.map(v => +v.toFixed(n) || 0);
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const title = s => { const t = s.replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, (_, a, b) => a + ' ' + b.toLowerCase()); return t[0].toUpperCase() + t.slice(1); };
const S = { key: '', item: '', clip: '', t: 0, play: true, speed: 1, hand: '', joint: '', side: 'R', along: true, follow: false, xray: false, glow: true, before: false, picking: '', off: {}, sizes: {} };

/* ---------- what is kept ---------- */
const doc = structuredClone(Holds.read()); // { champion: { item: numbers } }
const same = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});
const H = () => (doc[S.key] ||= structuredClone(Holds.LIST[S.key] || {}));
const past = [], next = [];
let last = '';
function keep(sent) {
  try { Holds.write(doc, sent); } catch { say('The browser would not keep this. Copy it before you leave'); }
}
/* one step that Undo takes back */
function commit() {
  const now = JSON.stringify(H());
  if (now !== last) {
    past.push([S.key, last]);
    if (past.length > 200) past.shift();
    next.length = 0;
    last = now;
    keep();
  }
  paint();
}
async function step(from, to) {
  if (!from.length) return;
  const [key, was] = from.pop();
  if (key !== S.key) await open(key);
  to.push([key, JSON.stringify(H())]);
  doc[key] = JSON.parse(was);
  last = was;
  await things();
  keep();
  if (!all().some(q => q[0] === S.item)) choose('');
  paint();
}

/* files somebody opened */
const db = new Promise(done => {
  const r = indexedDB.open('held', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => done(r.result);
  r.onerror = () => done(null);
});
const store = async (how, ...a) => {
  const d = await db;
  if (!d) return null;
  return new Promise(done => {
    const r = d.transaction('files', how === 'get' || how === 'getAllKeys' ? 'readonly' : 'readwrite').objectStore('files')[how](...a);
    r.onsuccess = () => done(r.result);
    r.onerror = () => done(null);
  });
};
const loader = new GLTFLoader();
async function parse(name, bytes) {
  if (/\.fbx$/i.test(name)) {
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    const g = new FBXLoader().parse(bytes, '');
    return { scene: g, animations: g.animations || [] };
  }
  return loader.parseAsync(bytes, '');
}

/* ---------- the room ---------- */
const cv = $('hd-cv'), stage = $('hd-stage');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#aeb9c4');
const camera = new THREE.PerspectiveCamera(35, 1, 1, 8000);
camera.up.set(0, 0, 1);
camera.position.set(190, 430, 190);
const orbit = new OrbitControls(camera, cv);
orbit.target.set(0, 0, 95);
orbit.enableDamping = false;
orbit.minDistance = 20;
orbit.maxDistance = 2500;
orbit.zoomToCursor = true;
scene.add(new THREE.HemisphereLight('#ffffff', '#9a94a8', 2.2));
const sun = new THREE.DirectionalLight('#fff4e0', 2);
sun.position.set(200, 300, 500);
scene.add(sun);
const grid = new THREE.GridHelper(400, 16, '#7d8893', '#98a4af');
grid.rotation.x = Math.PI / 2;
scene.add(grid);
const handle = new THREE.Object3D();
scene.add(handle);
const gizmo = new TransformControls(camera, cv);
gizmo.setSize(.75);
gizmo.setSpace('local');
scene.add(gizmo.getHelper());
gizmo.attach(handle);

const GLOW = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .18, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
const UNDER = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .75, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });

/* ---------- the champion ---------- */
let inst = null, mixer = null, clips = [], action = null, shapes = {}, turn = 0;
/* their files: ours from the game, or one somebody opened (key my:name.glb) */
const isMine = k => k.startsWith('my:');
async function open(key) {
  const my = ++turn;
  note('Loading');
  let file;
  try {
    if (isMine(key)) {
      const bytes = await store('get', key);
      if (!bytes) throw new Error('The browser does not have that file any more. Open it again');
      file = await parse(key, bytes.slice(0));
      for (const k of (await store('getAllKeys')) || []) if (k.startsWith('move:' + key + ':')) file.animations.push(...(await movesIn(k.split(':').pop(), (await store('get', k)).slice(0))));
    } else {
      const r = await fetch(at('assets/' + key + '.glb'));
      if (!r.ok) throw new Error('Could not load ' + key);
      file = await parse(key + '.glb', await r.arrayBuffer());
    }
  } catch (e) {
    console.error(e);
    note(e.message || 'Could not open that file');
    return false;
  }
  if (my !== turn) return false;
  for (const c of file.animations) if (c.name === 'mixamo.com') c.name = key.replace(/^my:|\.\w+$/g, ''); // every Mixamo file calls its move that
  const bones = [];
  file.scene.traverse(o => { if (o.isBone) bones.push(o); });
  if (!bones.length) {
    note('That character has no skeleton yet. Rig it first (Tripo or Mixamo), then open it again');
    return false;
  }
  if (inst) scene.remove(inst.obj);
  /* the same way round as in a match: up is z, they look along y */
  const obj = new THREE.Group(), round3 = new THREE.Group();
  round3.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)));
  round3.add(file.scene);
  obj.add(round3);
  inst = { obj, bones, meshes: [], by: {} };
  for (const b of bones) inst.by[b.name] ||= b;
  obj.traverse(o => {
    if (!o.isMesh) return;
    inst.meshes.push(o);
    o.frustumCulled = false;
    for (const m of [].concat(o.material)) { // metal needs a room to mirror, there is none here
      if ('metalness' in m) m.metalness = Math.min(.2, m.metalness), m.roughness = Math.max(.6, m.roughness);
      m.userData.was = { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite };
    }
  });
  obj.updateMatrixWorld(true);
  if (isMine(key)) {
    const box = new THREE.Box3().setFromObject(obj, true), tall = box.max.z - box.min.z;
    if (tall < 100 || tall > 300) obj.scale.setScalar(185 / tall);
    obj.updateMatrixWorld(true);
  }
  hands(THREE, inst);
  scene.add(obj);
  mixer = new THREE.AnimationMixer(obj);
  clips = file.animations.filter(c => c.duration > 0);
  S.key = key;
  S.item = S.hand = S.joint = S.picking = '';
  S.off = {};
  last = JSON.stringify(H());
  await things();
  if (my !== turn) return false;
  action = null;
  move((clips.find(c => c.name === 'idle') || clips[0] || {}).name || '');
  choose((all()[0] || [''])[0]);
  look(S.follow ? 'hand' : 'body');
  try { localStorage.setItem('hold-last', key); } catch {}
  note('');
  xray();
  paint();
  faces();
  return true;
}

/* every item: [bone, name for people, numbers of an added one or null] */
function all() {
  const show = Holds.SHOW[S.key];
  return [...Object.entries(show ? show.items : {}).filter(([k]) => inst && inst.by[k]).map(([k, n]) => [k, n, null]), ...Object.entries(H()).filter(([, h]) => h.file).map(([k, h]) => [k, title(k), h]), ...(inst && (inst.palms.L || inst.palms.R) ? [[BARE, 'Hands, nothing in them', null]] : [])];
}
const there = () => !!S.item && (S.item === BARE || !!inst.by[S.item]);
/* hangs up what was added, and cuts every item out of the model, so it can glow, be clicked and be measured */
async function things() {
  for (const k in inst.extra || {}) {
    inst.extra[k].removeFromParent();
    delete inst.by[k];
  }
  inst.extra = {};
  for (const [k, , h] of all()) {
    if (!h) continue;
    try {
      const bytes = await store('get', 'item:' + h.file), file = bytes ? bytes.slice(0) : await fetch(at('assets/' + h.file)).then(r => { if (!r.ok) throw new Error(h.file + ' is not in this browser. Add it again'); return r.arrayBuffer(); });
      const thing = (await parse(h.file, file)).scene;
      thing.traverse(o => { if (o.isMesh) { o.frustumCulled = false; for (const m of [].concat(o.material)) { if ('metalness' in m) m.metalness = Math.min(.2, m.metalness); m.userData.was = { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite }; } } });
      const b = addTo(THREE, inst.obj, k, h, thing);
      if (b) inst.by[k] = inst.extra[k] = b;
    } catch (e) {
      console.error(e);
      say(e.message);
    }
  }
  inst.ours = null;
  hands(THREE, inst);
  for (const k in shapes) for (const m of shapes[k].parts) m.removeFromParent();
  shapes = {};
  for (const [k] of all()) if (inst.by[k]) shapes[k] = cut(k);
}
function cut(name) {
  const root = inst.by[name], mine = new Set(), lists = new Map(), p = V(), box = new THREE.Box3(), pts = [];
  root.traverse(o => { if (o.isBone) mine.add(o); });
  for (const b of mine) lists.set(b, []);
  for (const me of inst.meshes) {
    if (!me.isSkinnedMesh) continue;
    const g = me.geometry, n = g.index ? g.index.count : g.attributes.position.count, bones = me.skeleton.bones;
    if (!bones.some(b => mine.has(b))) continue;
    const boneOf = i => { let w = -1, j = 0; for (let c = 0; c < 4; c++) { const x = g.attributes.skinWeight.getComponent(i, c); if (x > w) w = x, j = g.attributes.skinIndex.getComponent(i, c); } return j; };
    for (let t = 0; t < n; t += 3) {
      const i0 = g.index ? g.index.getX(t) : t, j = boneOf(i0);
      if (!mine.has(bones[j])) continue;
      for (let c = 0; c < 3; c++) lists.get(bones[j]).push(...p.fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(t + c) : t + c).applyMatrix4(me.bindMatrix).applyMatrix4(me.skeleton.boneInverses[j]).toArray());
    }
  }
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
  for (const o of inst.extra[name] ? [root] : []) o.traverse(me => { // an added thing is a plain mesh
    if (!me.isMesh) return;
    const g = me.geometry, n = g.index ? g.index.count : g.attributes.position.count, l = lists.get(root);
    m4.multiplyMatrices(inv, me.matrixWorld);
    for (let t = 0; t < n; t++) l.push(...p.fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(t) : t).applyMatrix4(m4).toArray());
  });
  const parts = [];
  for (const [b, l] of lists) {
    if (!l.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
    const me = new THREE.Mesh(g, HIDDEN);
    me.frustumCulled = false;
    me.userData.item = name;
    me.renderOrder = 5;
    m4.multiplyMatrices(inv, b.matrixWorld);
    for (let i = 0; i < l.length; i += 3) { p.set(l[i], l[i + 1], l[i + 2]).applyMatrix4(m4); box.expandByPoint(p); pts.push(p.clone()); }
    b.add(me);
    parts.push(me);
  }
  return { parts, box, pts, long: box.isEmpty() ? 1 : Math.max(...box.getSize(V()).toArray()) };
}

/* ---------- every picture ---------- */
const W0 = new THREE.Matrix4(), W1 = new THREE.Matrix4(); // where the item is before and after it was placed
let was = performance.now(), hid = [];
function pose() {
  if (!inst) return;
  loosen(inst);
  for (const b of hid) b.scale.setScalar(1);
  hid = [];
  if (action) {
    action.time = Math.min(S.t, action.getClip().duration - 1e-4);
    mixer.update(0);
  }
  for (const [k] of all()) if (isOff(k) && inst.by[k]) { hid.push(inst.by[k]); inst.by[k].scale.setScalar(.001); }
  const b = inst.by[S.item];
  inst.obj.updateMatrixWorld(true);
  const own = b && b.matrix.clone();
  held(THREE, inst, S.before ? Holds.LIST[S.key] : H(), { clip: S.clip });
  inst.obj.updateMatrixWorld(true);
  if (b) { W1.copy(b.matrixWorld); W0.multiplyMatrices(b.parent.matrixWorld, own); } // before, but in the hand where it is now
}
const isOff = k => k in S.off ? S.off[k] : !!(Holds.HIDE[S.key] && Holds.HIDE[S.key](S.clip).includes(k));
/* put away by the move itself */
const away = k => { if (k === BARE) return false; const b = inst && inst.by[k]; return !!b && W0.getMaxScaleOnAxis() < .05 * inst.obj.getWorldScale(V()).x; };
const handBone = d => inst.ours['hand' + d];
const palmAt = d => inst.palms[d] ? inst.palms[d].palm.clone().applyMatrix4(handBone(d).matrixWorld) : handBone(d).getWorldPosition(V());

/* the numbers that change right now: for every move, or only this one */
const own = () => { const h = H()[S.item]; return !!(h && h.in && h.in[S.clip]); };
function edit() {
  const h = (H()[S.item] ||= {});
  return h.in && h.in[S.clip] ? h.in[S.clip] : h;
}
const now = () => pick(H()[S.item] || {}, S.clip);
/* the arrows sit where the item is held, in the palm of a hand that holds on, on the wrist of any other hand, or on one joint */
const holds = d => !!(S.item !== BARE && now().hands && now().hands[d] && !under(inst.by[S.item], handBone(d)));
const jointNow = () => S.hand && S.joint && inst.palms[S.hand] ? jointOf(inst.palms[S.hand], S.joint) : null;
function toHandle() {
  if (!inst || !there()) return;
  const h = now(), q = Q(), s = V(), j = jointNow();
  if (j) {
    j.b.matrixWorld.decompose(handle.position, q, s);
    q.multiply(j.frame); // red bends it, green goes to the side, blue turns it around
  } else if (S.hand) {
    handBone(S.hand).matrixWorld.decompose(handle.position, q, s);
    if (holds(S.hand)) handle.position.copy(palmAt(S.hand));
  } else if (S.item === BARE) handle.position.copy(palmAt(S.side));
  else {
    W1.decompose(handle.position, q, s);
    handle.position.fromArray(h.grip || [0, 0, 0]).applyMatrix4(W1);
  }
  handle.quaternion.copy(q);
  handle.scale.setScalar(1);
}
/* a part of the numbers for one hand, made when it is not there yet */
const hand = (f, d = S.hand || S.side) => { const e = edit(); e[f] = structuredClone(e[f] || now()[f] || {}); return [e[f], d]; };
const tidy = a => a.map(v => +v.toFixed(1) || 0);
function setPose(d, name, a) {
  const [o] = hand('pose', d), p = (o[d] ||= {});
  p[name] = tidy(a);
  if (!p[name].some(Boolean)) delete p[name];
  if (!Object.keys(p).length) delete o[d];
}
/* how a joint was before it was posed, and the degrees that bring it to the turn q (its own, next to its parent) */
const baseOf = j => inst.base?.get(j.b)?.clone() || j.b.quaternion.clone();
function degrees(j, q, curl = 0) {
  q = baseOf(j).invert().multiply(q).multiply(Q().setFromAxisAngle(j.axis, -curl * RAD));
  const e = new THREE.Euler().setFromQuaternion(j.back.clone().multiply(q).multiply(j.frame));
  return [e.x / RAD, e.y / RAD, e.z / RAD];
}
const curlOf = (d, name) => { const i = FINGERS.indexOf(name.slice(0, -1)), c = now().curl; return (i >= 0 && c && c[d] && c[d][i]) || 0; };
const inParent = (b, w) => b.parent.getWorldQuaternion(Q()).invert().multiply(w);

let stuck = null; // where the item was when somebody began to move the hand away from it
const stick = () => { stuck = !S.along && S.hand && !S.joint && S.item !== BARE && under(inst.by[S.item], handBone(S.hand)) ? { at: V().fromArray(now().grip || [0, 0, 0]).applyMatrix4(W1), turn: W1.decompose(V(), Q(), V()) && new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(W1)) } : null; };
/* the item goes back to where it was in the room, the hand has moved */
function unstick() {
  if (!stuck) return;
  pose();
  const e = edit(), q = Q();
  W0.decompose(V(), q, V());
  e.at = round(stuck.at.clone().applyMatrix4(W0.clone().invert()).toArray());
  e.turn = round(q.invert().multiply(stuck.turn).toArray(), 5);
}
function fromHandle(how = gizmo.mode) {
  const e = edit(), p = V(), q = Q(), s = V(), j = jointNow();
  if (j) return setPose(S.hand, S.joint, degrees(j, inParent(j.b, handle.quaternion.clone().multiply(j.back)), curlOf(S.hand, S.joint)));
  if (S.hand && holds(S.hand)) {
    const hb = handBone(S.hand), h = inst.palms[S.hand], palm = h ? h.palm.clone() : V(), turn = handle.quaternion.clone();
    const wrist = palm.multiply(hb.getWorldScale(V())).applyQuaternion(turn).negate().add(handle.position), bend = h && now().pose?.[S.hand]?.wrist;
    if (bend) turn.multiply(bent(THREE, Q(), h.wrist, bend).invert()); // the wrist comes on top of this
    W1.decompose(p, q, s);
    hand('hands')[0][S.hand] = { at: round(wrist.applyMatrix4(W1.clone().invert()).toArray()), turn: round(q.invert().multiply(turn).toArray(), 5) };
  } else if (S.hand) {
    if (how === 'rotate') {
      if (inst.palms[S.hand]) setPose(S.hand, 'wrist', degrees(inst.palms[S.hand].wrist, inParent(handBone(S.hand), handle.quaternion)));
    } else {
      const [o, d] = hand('move'), f = inst.from?.[d];
      if (f) o[d] = { ...o[d], at: round(handle.position.clone().sub(f.hand).applyQuaternion(f.turn.clone().invert()).divideScalar(f.size).toArray(), 3) };
    }
    unstick();
  } else if (S.item !== BARE) {
    W0.decompose(p, q, s);
    e.at = round(handle.position.clone().applyMatrix4(W0.clone().invert()).toArray());
    e.turn = round(q.invert().multiply(handle.quaternion).toArray(), 5);
  }
}
let size0 = 1;
gizmo.addEventListener('dragging-changed', e => {
  orbit.enabled = !e.value;
  if (e.value) {
    size0 = now().size ?? 1;
    stick();
    S.held = true;
  } else {
    S.held = false;
    stuck = null;
    handle.scale.setScalar(1);
    commit();
  }
});
gizmo.addEventListener('objectChange', () => {
  if (!there() || away(S.item)) return;
  if (gizmo.mode === 'scale' && !S.hand) {
    const k = handle.scale.toArray().sort((a, b) => Math.abs(Math.log(Math.max(.01, b))) - Math.abs(Math.log(Math.max(.01, a))))[0];
    edit().size = +Math.max(.02, Math.min(50, size0 * Math.max(.05, k))).toFixed(4);
  } else fromHandle();
  numbers();
});

let wide = 0, high = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (t - was) / 1000);
  was = t;
  if (stage.clientWidth !== wide || stage.clientHeight !== high) {
    wide = stage.clientWidth;
    high = stage.clientHeight;
    renderer.setSize(wide, high, false);
    camera.aspect = wide / Math.max(1, high);
    camera.updateProjectionMatrix();
  }
  if (!inst) return renderer.render(scene, camera);
  if (S.play && !S.held && action) {
    S.t = (S.t + dt * S.speed) % action.getClip().duration;
    timer();
  }
  const from = focus && focus();
  pose();
  if (from && S.follow && !S.held) { // the camera goes along with the hand
    const d = focus().sub(from);
    camera.position.add(d);
    orbit.target.add(d);
  }
  const on = there() && (S.hand || S.item !== BARE) && !S.before && !isOff(S.item) && !away(S.item);
  if (!S.held) toHandle();
  gizmo.enabled = on;
  gizmo.getHelper().visible = on && !S.picking;
  marks();
  for (const k in shapes) for (const m of shapes[k].parts) m.material = k !== S.item || S.before ? HIDDEN : S.xray ? UNDER : S.glow && !S.held ? GLOW : HIDDEN;
  hint();
  orbit.update();
  renderer.render(scene, camera);
}

/* ---------- looking ---------- */
const mainHand = () => (S.item === BARE ? S.side : S.item && inst.by[S.item] && ['L', 'R'].find(d => handBone(d) && under(inst.by[S.item], handBone(d)))) || 'R';
const focus = () => (S.hand ? palmAt(S.hand) : S.item && inst.by[S.item] && handle.parent ? V().fromArray(now().grip || [0, 0, 0]).applyMatrix4(W1) : handBone(mainHand()) ? palmAt(mainHand()) : V(0, 0, 95));
const FROM = { front: [0, 1, .08], left: [-1, .02, .08], right: [1, .02, .08], back: [0, -1, .08], top: [0, .02, 1], match: [0, -Math.cos(56 * RAD), Math.sin(56 * RAD)] };
function look(how) {
  const way = camera.position.clone().sub(orbit.target), far = way.length();
  if (how === 'hand' || how === 'body') {
    S.follow = how === 'hand';
    pose();
    orbit.target.copy(S.follow ? focus() : V(0, 0, 95));
    camera.position.copy(orbit.target).add(way.setLength(S.follow ? 150 : 480));
  } else camera.position.copy(orbit.target).add(V(...FROM[how]).setLength(far));
  orbit.update();
  views();
}
function views() {
  $('hd-views').replaceChildren(
    ...[['body', 'Whole body'], ['hand', 'Hand'], ['front', 'Front'], ['left', 'Left'], ['right', 'Right'], ['back', 'Back'], ['top', 'Top'], ['match', 'As in a match']].map(([k, n]) => el('button', { className: 'btn' + ((k === 'hand' && S.follow) || (k === 'body' && !S.follow) ? ' on' : ''), textContent: n, onclick: () => look(k) })),
    el('button', { className: 'btn' + (S.glow ? ' on' : ''), textContent: 'Glow', title: 'The picked item shines orange', onclick: () => { S.glow = !S.glow; views(); } }),
    el('button', { className: 'btn' + (S.xray ? ' on' : ''), textContent: 'See through', title: 'See the item inside the hand', onclick: () => { S.xray = !S.xray; xray(); views(); } })
  );
}
function xray() {
  if (inst) inst.obj.traverse(o => { if (o.isMesh && !o.userData.item) for (const m of [].concat(o.material)) { const w = m.userData.was; if (!w) continue; m.transparent = S.xray || w.transparent; m.opacity = S.xray ? .35 : w.opacity; m.depthWrite = S.xray ? true : w.depthWrite; m.needsUpdate = true; } });
}

/* dots to click: one on each hand, and on every joint of the hand that is being posed */
const DOT = new THREE.SphereGeometry(1, 12, 8), dots = [];
const dotMat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: .95 });
const PLAIN = dotMat('#ffffff'), PICKED = dotMat('#ff8a1f'), EDGE = dotMat('#16181c');
function marks() {
  const want = [];
  if (there() && !S.before && !S.picking) for (const d of 'LR') {
    if (!handBone(d)) continue;
    if (S.hand !== d) want.push([handBone(d).getWorldPosition(V()), d, '', 1.5]);
    else {
      if (S.joint) want.push([handBone(d).getWorldPosition(V()), d, '', 1.3]);
      if ($('d-joint').open && inst.palms[d]) for (const [f, l] of inst.palms[d].bones.entries()) l.forEach((j, n) => want.push([j.b.getWorldPosition(V()), d, FINGERS[f] + (n + 1), .8]));
    }
  }
  while (dots.length < want.length) { const o = new THREE.Mesh(DOT, PLAIN), e = new THREE.Mesh(DOT, EDGE); o.renderOrder = 21; e.renderOrder = 20; e.scale.setScalar(1.35); o.add(e); scene.add(o); dots.push(o); }
  dots.forEach((o, i) => {
    o.visible = !!want[i];
    if (!o.visible) return;
    const [p, d, name, big] = want[i];
    o.position.copy(p);
    o.scale.setScalar(big * camera.position.distanceTo(p) * .0045);
    o.material = S.hand === d && name && name === S.joint ? PICKED : PLAIN;
    o.userData = { d, name };
  });
  /* each hand that can be picked has its name next to its dot */
  for (const d of 'LR') {
    const i = want.findIndex(q => q[1] === d && !q[2]), t = tags[d];
    t.hidden = i < 0 || S.hand === d;
    if (t.hidden) continue;
    const v = want[i][0].clone().project(camera), x = ((v.x + 1) / 2) * wide, y = ((1 - v.y) / 2) * high, left = x < wide / 2;
    t.style.transform = `translate(${Math.round(x + (left ? -14 : 14))}px,${Math.round(y - 12)}px)` + (left ? ' translateX(-100%)' : '');
  }
}
const NAMES = { R: 'Right hand', L: 'Left hand' }, tags = {};
for (const d of 'LR') $('hd-tags').append((tags[d] = el('button', { textContent: NAMES[d], hidden: true, onclick: () => go(d) })));
/* one of the three things to place: the item (''), or a hand. The camera comes closer when it is far away */
function go(d) {
  S.picking = '';
  grab(d);
  if (d) near();
}
function near() {
  const far = camera.position.distanceTo(orbit.target);
  pose();
  const at = focus(), way = camera.position.clone().sub(orbit.target);
  orbit.target.copy(at);
  camera.position.copy(at).add(way.setLength(Math.min(far, 230)));
  S.follow = true;
  orbit.update();
  views();
}
/* the arrows go to a hand, or one joint of it. Without a hand they go back to the item */
function grab(d, name = '') {
  const fresh = d && !name && (!S.hand || S.joint);
  S.hand = d;
  S.joint = name;
  if (d) S.side = d;
  if (name) $('d-joint').open = true;
  if (name) gizmo.setMode('rotate'); else if (fresh || gizmo.mode === 'scale') gizmo.setMode('translate');
  if (name) gizmo.setSpace('local');
  paint();
}

/* ---------- clicks in the picture ---------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let down = null;
/* the dot closest to the pointer, or nothing */
function dotAt(e) {
  const r = cv.getBoundingClientRect();
  let best = null, near = 11;
  for (const o of dots) {
    if (!o.visible || S.picking) continue;
    const v = o.position.clone().project(camera), far = Math.hypot(((v.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - v.y) / 2) * r.height + r.top - e.clientY);
    if (far < near && !(S.joint === o.userData.name && S.hand === o.userData.d)) near = far, best = o.userData;
  }
  return best;
}
cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.button, !!gizmo.axis && !S.picking]; });
cv.addEventListener('pointerup', e => {
  if (!down || down[2] || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 || !inst) return;
  const dot = dotAt(e); // a click on a dot, a drag moves the arrows even when they lie over one
  if (dot) return dot.name ? grab(dot.d, dot.name) : go(dot.d);
  if (down[3]) return;
  const r = cv.getBoundingClientRect();
  ray.setFromCamera(mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  const list = Object.entries(shapes).filter(([k]) => !isOff(k) && (!S.picking || k === S.item)).flatMap(([, s]) => s.parts), m = list.map(o => o.material);
  for (const o of list) o.material = GLOW; // a hidden material is not hit
  const hit = ray.intersectObjects(list, false)[0];
  list.forEach((o, i) => (o.material = m[i]));
  if (!hit) return S.picking && say('That was not the item. Try again');
  if (!S.picking) return choose(hit.object.userData.item);
  if (S.picking === 'grip') gripAt(hit.point);
  else handAt(hit);
  S.picking = '';
  commit();
});
/* the clicked spot goes into the palm. Moves with their own numbers keep the item where it was */
function gripAt(point) {
  const h = (H()[S.item] ||= {}), old = h.grip || [0, 0, 0], g = point.clone().applyMatrix4(W1.clone().invert());
  for (const n of [h, ...Object.values(h.in || {})]) n.at = round(g.clone().sub(V(...old)).multiplyScalar(n.size ?? 1).applyQuaternion(Q().fromArray(n.turn || [0, 0, 0, 1])).add(V(...(n.at || [0, 0, 0]))).toArray());
  h.grip = round(g.toArray());
  const d = mainHand(), b = inst.by[S.item];
  if (handBone(d) && under(b, handBone(d))) edit().at = round(palmAt(d).applyMatrix4(W0.clone().invert()).toArray());
}
/* the other hand takes hold there. The click says where along the item. From which side and how slanted is tried out: the way the arm reaches and the wrist bends least */
function handAt(hit) {
  const d = S.hand, palm = inst.palms[d], parts = shapes[S.item].parts;
  handle.quaternion.copy(handBone(d).getWorldQuaternion(Q()));
  handle.position.copy(hit.point);
  if (!palm) return fromHandle();
  const s = shapes[S.item], size = s.box.getSize(V()).toArray(), i = size.indexOf(Math.max(...size)), along = V(+(i === 0), +(i === 1), +(i === 2)).transformDirection(W1);
  if (along.dot(hit.point.clone().sub(palmAt(mainHand()))) < 0) along.negate();
  const out = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if (out.dot(ray.ray.direction) > 0) out.negate();
  out.addScaledVector(along, -out.dot(along));
  if (out.length() < .2) out.crossVectors(along, V(0, 0, 1));
  if (out.length() < .2) out.set(1, 0, 0);
  out.normalize();
  const first = new THREE.Raycaster(), m = parts.map(o => o.material), far = 300;
  for (const o of parts) o.material = GLOW;
  const skin = (c, u) => { first.set(c.clone().addScaledVector(u, far), u.clone().negate()); const l = first.intersectObjects(parts, false); return l.length ? l : null; };
  const through = skin(hit.point, out), mid = through ? through[0].point.clone().lerp(through[through.length - 1].point, .5) : hit.point.clone(); // the middle of it, there
  const spots = [];
  for (let n = 0; n < 16; n++) {
    const u = out.clone().applyAxisAngle(along, (n / 16) * 2 * Math.PI), l = skin(mid, u);
    for (const slant of [-40, -20, 0, 20, 40]) spots.push([u, l ? l[0].point : hit.point, slant, Math.min(n, 16 - n) * 22.5]);
  }
  parts.forEach((o, n) => (o.material = m[n]));
  const put = ([u, at, slant]) => {
    const inn = u.clone().negate(), side = along.clone().applyAxisAngle(inn, slant * RAD), ahead = V().crossVectors(inn, side).multiplyScalar(d === 'R' ? 1 : -1);
    handle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(ahead, side), ahead, side)).multiply(Q().setFromRotationMatrix(palm.frame).invert());
    handle.position.copy(at);
    fromHandle();
  };
  let best = null, least = Infinity;
  const j = palm.wrist;
  for (const o of spots) {
    put(o);
    pose();
    const e = new THREE.Euler().setFromQuaternion(j.back.clone().multiply(j.rest.clone().invert()).multiply(j.b.quaternion).multiply(j.frame));
    const bad = Math.abs(e.x / RAD) + 1.3 * Math.abs(e.y / RAD) + .7 * Math.abs(e.z / RAD) + 20 * palmAt(d).distanceTo(o[1]) + .2 * Math.abs(o[2]) + .15 * o[3];
    if (bad < least) least = bad, best = o;
  }
  put(best);
  const h = now();
  if (!['pose', 'still', 'curl'].some(f => h[f] && h[f][d])) shapeHand('Grip', d); // it closes too
}

/* ---------- a new item: a first guess that is close ---------- */
function like(how) {
  const h = H()[S.item], b = inst.by[S.item], s = shapes[S.item], size = s.box.getSize(V()).toArray();
  const mid = s.box.getCenter(V()), heavy = s.pts.reduce((a, p) => a.add(p), V()).divideScalar(s.pts.length || 1);
  const axis = i => V(+(i === 0), +(i === 1), +(i === 2)), long = size.indexOf(Math.max(...size)), L = axis(long);
  if (heavy.clone().sub(mid).dot(L) > 0) L.negate(); // most of it is at the back: the handle, the stock
  const up = axis(long === 1 ? 2 : 1), along = p => p.clone().sub(mid).dot(L) / size[long] + .5, tall = p => p.clone().sub(mid).dot(up) / size[long === 1 ? 2 : 1] + .5;
  const sword = how === 'sword', grips = s.pts.filter(p => (sword ? along(p) < .2 : along(p) < .55 && tall(p) < .35));
  const g = grips.length ? grips.reduce((a, p) => a.add(p), V()).divideScalar(grips.length) : mid.clone();
  const d = mainHand(), e = edit(), onHand = handBone(d) && under(b, handBone(d)) && inst.palms[d];
  h.grip = round(g.toArray());
  if (!onHand) return void Object.assign(e, { at: [0, 0, 0], turn: [0, 0, 0, 1] });
  /* a gun points where the fingers point and stands up towards the index finger, a blade comes out at the index finger */
  const from = new THREE.Matrix4().makeBasis(V().crossVectors(L, up), L, up), to = inst.palms[d].frame.clone();
  const q = Q().setFromRotationMatrix(to);
  if (sword) q.multiply(Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
  q.multiply(Q().setFromRotationMatrix(from).invert());
  /* from the hand's directions to the bone's own, which has the item */
  const wq = W0.decompose(V(), Q(), V()) && Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(W0));
  e.turn = round(wq.clone().invert().multiply(handBone(d).getWorldQuaternion(Q())).multiply(q).toArray(), 5);
  e.at = round(palmAt(d).applyMatrix4(W0.clone().invert()).toArray());
}
async function addItem(file) {
  if (!inst) return;
  const bytes = await file.arrayBuffer();
  try { await parse(file.name, bytes.slice(0)); } catch (e) { console.error(e); return say('Could not open ' + file.name); }
  await store('put', bytes, 'item:' + file.name);
  let name = file.name.replace(/\.\w+$/, '').replace(/[^a-z0-9]+/gi, ' ').trim().replace(/ (\w)/g, (_, c) => c.toUpperCase()).slice(0, 24) || 'item', n = 2;
  name = name[0].toLowerCase() + name.slice(1);
  const base = name;
  while (inst.by[name] || H()[name]) name = base + n++;
  H()[name] = { file: file.name, on: inst.ours.handR ? 'handR' : inst.bones[0].name, at: [0, 0, 0], turn: [0, 0, 0, 1], size: 1, grip: [0, 0, 0] };
  await things();
  choose(name);
  pose();
  const s = shapes[name], size = s.box.getSize(V()).toArray().sort((a, b) => b - a);
  H()[name].size = +(80 / (s.long * W0.getMaxScaleOnAxis())).toFixed(5);
  S.sizes[S.key + name] = H()[name].size;
  like(size[1] / size[0] > .18 ? 'gun' : 'sword');
  commit();
  say('Added. Now click where it is held, then drag');
}

/* ---------- the panels ---------- */
let sayT = 0;
function say(s) {
  $('hd-say').textContent = s;
  clearTimeout(sayT);
  sayT = setTimeout(() => ($('hd-say').textContent = ''), 6000);
}
let noted = '';
const note = s => { noted = s; $('hd-note').textContent = s; };
function hint() {
  const s = !there() ? '' : S.picking === 'grip' ? 'Click the spot on the item where the hand holds it. Esc to stop' : S.picking === 'hand' ? 'Now click the spot on the item where this hand holds on. Esc to stop' : isOff(S.item) ? 'A match does not show this item in this move. Press Hidden to show it here' : away(S.item) ? 'This item is put away at this moment. Pick another move or moment' : S.before ? 'Before' : short() ? 'The arm is too short for that spot. Move the hand or the item closer' : '';
  if (s !== noted) note(s);
  stage.classList.toggle('pick', !!S.picking);
}
/* does a hand hold on to a spot it cannot reach? */
function short() {
  const h = now().hands || {}, m = now().move || {};
  if (S.hand && !holds(S.hand) && m[S.hand] && m[S.hand].at && inst.from && inst.from[S.hand]) {
    const f = inst.from[S.hand];
    return handBone(S.hand).getWorldPosition(V()).distanceTo(V(...m[S.hand].at).multiplyScalar(f.size).applyQuaternion(f.turn).add(f.hand)) > 2;
  }
  return S.item !== BARE && Object.keys(h).some(d => handBone(d) && !under(inst.by[S.item], handBone(d)) && handBone(d).getWorldPosition(V()).distanceTo(V(...h[d].at).applyMatrix4(W1)) > 2);
}
function choose(k) {
  S.item = k;
  S.hand = S.joint = S.picking = '';
  if (k && inst.by[k]) S.side = mainHand();
  if (k === BARE) { S.hand = S.side; gizmo.setMode('translate'); }
  paint();
}
function move(name) {
  const c = clips.find(q => q.name === name);
  if (action) action.stop();
  action = null;
  S.clip = c ? name : '';
  S.t = 0;
  S.picking = '';
  if (c) {
    loosen(inst);
    action = mixer.clipAction(c);
    action.play();
  }
  paint();
}
function timer() {
  const d = action ? action.getClip().duration : 0, t = $('time');
  t.max = d || 1;
  t.value = S.t;
  t.style.setProperty('--p', (d ? (S.t / d) * 100 : 0) + '%');
  $('time-o').textContent = d ? S.t.toFixed(2) + ' s' : '';
}
const seg = (id, v, f) => { for (const b of $(id).querySelectorAll('button')) { b.classList.toggle('on', b.dataset.v === String(v)); b.onclick = () => { b.blur(); f(b.dataset.v); }; } };

const AX = ['#e0362c', '#3f9b1f', '#2c5be0'], boxes = { at: [], turn: [] };
for (const k of ['at', 'turn']) for (let i = 0; i < 3; i++) {
  const b = el('input', { type: 'number', step: k === 'at' ? .5 : 1, ariaLabel: (k === 'at' ? 'Move ' : 'Turn ') + 'xyz'[i] });
  b.style.setProperty('--a', AX[i]);
  b.oninput = () => {
    const v = boxes[k].map(q => parseFloat(q.value) || 0);
    if (S.hand) return;
    if (k === 'at') { const h = now(), g = h.grip || [0, 0, 0], u = W0.getMaxScaleOnAxis(); edit().at = round(v.map((n, j) => n / u + g[j])); } else edit().turn = round(Q().setFromEuler(new THREE.Euler(...v.map(n => n * RAD))).toArray(), 5);
  };
  b.onchange = commit;
  boxes[k].push(b);
  $('n-' + k).append(b);
}
/* a row with a slider: [where, name, from, to, read, write] */
const rows = [];
function row(into, name, min, max, read, write, unit = '°') {
  const r = el('input', { type: 'range', min, max, step: 1 }), o = el('output');
  r.oninput = () => {
    if (!there()) return;
    stick();
    write(+r.value);
    unstick();
    stuck = null;
    numbers();
  };
  r.onchange = commit;
  $(into).append(el('label', { className: 'hd-r' }, name, r, o));
  rows.push({ r, o, read, unit });
}
const moved = () => (now().move || {})[S.side] || {}, angles = name => ((now().pose || {})[S.side] || {})[name] || [0, 0, 0];
const BENDS = [['Bend', 110], ['To the side', 60], ['Around', 100]];
row('arm-rows', 'Elbow', -180, 180, () => moved().elbow || 0, v => { const [o, d] = hand('move', S.side); o[d] = { ...o[d], elbow: v }; });
BENDS.forEach(([n, m], i) => row('arm-rows', ['Wrist bend', 'Wrist side', 'Wrist turn'][i], i === 1 ? -80 : -m, i === 1 ? 80 : m, () => angles('wrist')[i], v => { const a = [...angles('wrist')]; a[i] = v; setPose(S.side, 'wrist', a); }));
const curls = () => (now().curl && now().curl[S.side]) || [0, 0, 0, 0, 0];
[['All', -1], ...FINGERS.map((f, i) => [f === 'Pinky' ? 'Little' : f, i])].forEach(([n, i]) => row('curls', n, -40, 100, () => (i < 0 ? Math.round(curls().reduce((a, b) => a + b, 0) / 5) : curls()[i]), v => {
  const l = [...curls()], [o, d] = hand('curl', S.side);
  if (i < 0) l.fill(v); else l[i] = v;
  o[d] = l;
}));
BENDS.forEach(([n, m], i) => row('joint-rows', n, -m, m, () => angles(S.joint)[i], v => { if (!S.joint) return; const a = [...angles(S.joint)]; a[i] = v; setPose(S.side, S.joint, a); }));

/* hands that are ready: degrees for the three joints of a finger, from a flat hand */
const READY = {
  Flat: { Thumb: [0, 0, 0], all: [0, 0, 0] },
  Relaxed: { Thumb: [8, 12, 10], all: [18, 25, 15] },
  Grip: { Thumb: [25, 30, 25], all: [60, 75, 45] },
  Trigger: { Thumb: [25, 30, 25], Index: [20, 35, 20], all: [60, 75, 45] },
  Fist: { Thumb: [35, 45, 40], all: [85, 95, 65] },
  Point: { Thumb: [30, 40, 35], Index: [0, 0, 0], all: [85, 95, 65] }
};
const shapeOf = name => { const o = {}; for (const f of FINGERS) (READY[name][f] || READY[name].all).forEach((v, i) => { if (v) o[f + (i + 1)] = [v, 0, 0]; }); return o; };
function shapeHand(name, d) {
  const [o] = hand('pose', d), [c] = hand('curl', d), [s] = hand('still', d), was = o[d] || {};
  o[d] = was.wrist ? { wrist: was.wrist } : {};
  delete c[d];
  s[d] = 1;
  Object.assign(o[d], shapeOf(name));
}
const ready = name => { shapeHand(name, S.side); commit(); };
for (const n in READY) $('ready').append(el('button', { textContent: n, onclick: () => ready(n) }));
/* from now on the fingers do not follow the move any more, and look as they do at this moment. Or the other way round */
function still(v) {
  const d = S.side, h = inst.palms[d], [s] = hand('still', d), [o] = hand('pose', d), pd = (o[d] ||= {});
  if (v) for (const [f, l] of h.bones.entries()) l.forEach((j, n) => {
    const q = j.b.quaternion.clone().multiply(Q().setFromAxisAngle(j.axis, -curls()[f] * RAD)), e = new THREE.Euler().setFromQuaternion(j.back.clone().multiply(j.rest.clone().invert()).multiply(q).multiply(j.frame));
    pd[FINGERS[f] + (n + 1)] = tidy([e.x / RAD, e.y / RAD, e.z / RAD]);
  });
  else for (const n in pd) if (n !== 'wrist') delete pd[n];
  if (v) s[d] = 1; else delete s[d];
  commit();
}
const bar = (r, v) => { r.value = v; r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); };
function numbers() {
  if (!there()) return;
  for (const q of rows) { const v = q.read(); bar(q.r, v); q.o.textContent = Math.round(v) + q.unit; }
  for (const q of $('joint-rows').querySelectorAll('input')) q.disabled = !S.joint;
  if (S.item === BARE) return;
  const h = now(), g = h.grip || [0, 0, 0], u = away(S.item) ? 1 : W0.getMaxScaleOnAxis() || 1, eu = new THREE.Euler().setFromQuaternion(Q().fromArray(h.turn || [0, 0, 0, 1]));
  (h.at || [0, 0, 0]).forEach((v, i) => { if (document.activeElement !== boxes.at[i]) boxes.at[i].value = +((v - g[i]) * u).toFixed(1); });
  [eu.x, eu.y, eu.z].forEach((v, i) => { if (document.activeElement !== boxes.turn[i]) boxes.turn[i].value = Math.round(v / RAD); });
  const s = h.size ?? 1, mid = (S.sizes[S.key + S.item] ||= s); // the slider starts in the middle
  bar($('size'), (Math.log(s / mid) / Math.log(4)) * 100);
  $('size-o').textContent = Math.round((shapes[S.item] ? shapes[S.item].long : 1) * s * u);
}
$('size').oninput = e => { const mid = S.sizes[S.key + S.item]; edit().size = +(mid * 4 ** (e.target.value / 100)).toFixed(5); numbers(); };
$('size').onchange = commit;

async function faces() {
  const mine = ((await store('getAllKeys')) || []).filter(isMine);
  $('champs').replaceChildren(...[...Object.keys(Holds.SHOW), ...mine].map(k => {
    const pic = el('i', { className: 'face' }), name = isMine(k) ? k.slice(3).replace(/\.\w+$/, '') : Holds.SHOW[k].name;
    if (isMine(k)) pic.textContent = name.slice(0, 2); else pic.style.backgroundImage = `url("${at('assets/face/' + k + '.jpg')}")`;
    return el('button', { className: k === S.key ? 'on' : '', onclick: () => open(k) }, pic, name.slice(0, 14));
  }));
}
const PLACES = [['handR', 'Right hand'], ['handL', 'Left hand'], ['foreR', 'Right forearm'], ['foreL', 'Left forearm'], ['chest', 'Back or chest'], ['hips', 'Hips'], ['head', 'Head'], ['legR', 'Right leg'], ['legL', 'Left leg']];
function paint() {
  if (!inst) return;
  $('covers').textContent = covers();
  $('undo').disabled = !past.length;
  $('redo').disabled = !next.length;
  $('items').replaceChildren(...all().map(([k, n]) => el('div', { className: 'hd-it' + (k === S.item ? ' on' : '') }, el('button', { textContent: n, onclick: () => choose(k) }), k === BARE ? '' : el('button', { className: 'eye', textContent: isOff(k) ? 'Hidden' : 'Shown', title: 'Only in this tool', onclick: () => { S.off[k] = !isOff(k); paint(); } }))));
  if (!all().some(([k]) => k !== BARE)) $('items').prepend(el('p', { textContent: 'No items yet.' }));
  const h = H()[S.item] || {};
  $('hd-moves').replaceChildren(...clips.map(c => el('button', { className: (c.name === S.clip ? 'on' : '') + (h.in && h.in[c.name] ? ' own' : ''), textContent: title(c.name), title: h.in && h.in[c.name] ? 'This move has its own place' : '', onclick: () => move(c.name) })));
  if (!clips.length) $('hd-moves').append('This character has no moves. Add moves takes them from a Mixamo file made with the same character');
  $('play').textContent = S.play ? 'Pause' : 'Play';
  seg('rate', S.speed, v => { S.speed = +v; paint(); });
  timer();
  $('mine-note').hidden = !isMine(S.key);
  if (isMine(S.key)) $('mine-note').replaceChildren('This file is only in your browser. ', el('button', { className: 'btn', textContent: 'Remove', onclick: async () => { const k = S.key; for (const f of (await store('getAllKeys')) || []) if (f === k || f.startsWith('move:' + k + ':')) await store('delete', f); delete doc[k]; for (let i = past.length; i--;) if (past[i][0] === k) past.splice(i, 1); next.length = 0; keep(); open('snorkel'); } }));
  $('open-moves').hidden = !isMine(S.key);
  const on = there();
  $('edit').hidden = !on;
  $('none').hidden = on;
  if (!on) return;
  const extra = !!h.file, b = inst.by[S.item], alone = own();
  $('scope').children[1].textContent = 'Only ' + (S.clip ? title(S.clip) : 'this');
  $('scope').hidden = !S.clip;
  seg('scope', alone ? 'one' : 'all', v => {
    if ((v === 'one') === alone) return;
    const o = (H()[S.item] ||= {});
    if (v === 'one') {
      const { at: a = [0, 0, 0], turn: t = [0, 0, 0, 1], size = 1 } = o, n = S.item === BARE ? {} : { at: a, turn: t, size };
      for (const f of ['hands', 'curl', 'pose', 'still', 'move']) if (o[f]) n[f] = o[f];
      (o.in ||= {})[S.clip] = structuredClone(n);
    } else {
      delete o.in[S.clip];
      if (!Object.keys(o.in).length) delete o.in;
      say('This move is like every other move again. Undo brings its own place back');
    }
    commit();
  });
  $('scope-on').textContent = alone ? 'only ' + title(S.clip) : 'every move';
  $('d-move').hidden = !S.clip;
  $('scope-note').textContent = alone ? 'What you change now is only for this move.' : 'What you change now is for every move. Moves with a yellow mark keep their own.';
  $('onrow').hidden = $('like').hidden = $('drop').hidden = !extra;
  $('on').replaceChildren(...PLACES.filter(([k]) => inst.ours[k]).map(([k, n]) => el('option', { value: k, textContent: n, selected: k === h.on })));
  seg('mode', gizmo.mode, v => { mode(v); });
  seg('space', gizmo.space, v => { gizmo.setSpace(v); paint(); });
  $('mode').children[2].disabled = !!S.hand;
  $('mode').children[0].disabled = !!S.joint;
  for (const k of ['at', 'turn']) for (const q of boxes[k]) q.disabled = !!S.hand;
  const d = S.side, thing = (all().find(q => q[0] === S.item) || [])[1], first = mainHand(), other = first === 'R' ? 'L' : 'R', hasArm = q => !!(inst.ours['arm' + q] && inst.ours['fore' + q] && handBone(q));
  const mine = S.item !== BARE && handBone(d) && under(b, handBone(d)), onIt = holds(d), arm = hasArm(d), flesh = !!inst.palms[d] && inst.palms[d].bones.some(l => l.length);
  const part = S.joint ? `${S.joint.slice(0, -1).replace('Pinky', 'Little')}, ${['at the palm', 'middle', 'tip'][S.joint.slice(-1) - 1]}` : '';
  /* the things to place, in the order that works best */
  const steps = [...(S.item === BARE ? [] : ['']), ...[first, other].filter(q => handBone(q))], after = steps[steps.indexOf(S.hand) + 1], label = q => (q ? NAMES[q] : thing);
  $('who').replaceChildren(...steps.map(q => el('button', { className: q === S.hand ? 'on' : '', textContent: label(q), onclick: () => go(q) })));
  $('next').textContent = after === undefined ? 'Next: see it in every move' : 'Next: ' + label(after).toLowerCase();
  $('next').onclick = () => {
    if (after !== undefined) return go(after);
    S.hand = S.joint = S.picking = '';
    if (S.item === BARE) S.hand = S.side;
    S.play = true;
    look('body');
    paint();
    say('Click the moves at the bottom. All good? Press Copy for Claude');
  };
  const drag = gizmo.mode === 'rotate' ? 'Drag a ring' : gizmo.mode === 'scale' ? 'Drag a box' : 'Drag an arrow', does = { translate: 'move', rotate: 'turn', scale: 'size' }[gizmo.mode];
  $('todo').textContent = S.picking ? `Now click the ${thing.toLowerCase()} in the picture, where ${S.picking === 'grip' ? 'the hand' : 'this hand'} should hold it.` : S.joint ? 'Drag a ring to bend this joint. Red opens and closes it.'
    : !S.hand ? (does === 'move' ? 'Drag an arrow until it sits well in the hand. Press Turn to point it another way.' : does === 'turn' ? 'Drag a ring until it points the right way.' : 'Drag a box to make it bigger or smaller.')
    : onIt ? `${drag} to ${does === 'turn' ? 'turn this hand on' : 'slide this hand along'} the ${thing.toLowerCase()}. Then pick a finger shape.`
    : mine ? `Pick a finger shape. ${drag} to ${does === 'turn' ? 'bend the wrist' : 'move the whole arm'}${S.along ? `, the ${thing.toLowerCase()} comes along` : ''}.`
    : S.item !== BARE && arm ? `Should this hand hold the ${thing.toLowerCase()} too? Press Holds on, then click the spot.`
    : `${drag} to ${does === 'turn' ? 'bend the wrist' : 'move the hand, the arm follows'}.${flesh ? ' Then pick a finger shape.' : ''}`;
  $('pick-grip').classList.toggle('on', S.picking === 'grip');
  $('pick-hand').classList.toggle('on', S.picking === 'hand');
  $('place').hidden = $('d-item').hidden = !!S.hand || S.item === BARE;
  $('hands').hidden = $('d-arm').hidden = $('hand-more').hidden = !S.hand;
  $('mode').children[0].disabled = !!S.joint || (!!S.hand && !arm);
  $('along-row').hidden = !mine;
  seg('along', S.along ? '1' : '', v => { S.along = !!v; paint(); });
  $('hold-on').hidden = S.item === BARE || mine || !arm;
  $('on-item').children[1].textContent = 'Holds on';
  seg('on-item', onIt ? '1' : '', v => { if (!!v !== onIt) reach(d, !!v); });
  $('pick-hand').parentNode.hidden = !onIt;
  $('shape').hidden = !flesh;
  $('fingers').hidden = !S.hand || !flesh;
  const shape = Object.keys(READY).find(n => (now().still || {})[d] && same(shapeOf(n), (({ wrist, ...o }) => o)((now().pose || {})[d] || {})) && !curls().some(Boolean));
  for (const q of $('ready').children) q.classList.toggle('on', q.textContent === shape);
  seg('still', (now().still || {})[d] ? '1' : '', v => { if (!!v !== !!(now().still || {})[d]) still(!!v); });
  $('joint-name').textContent = part;
  $('finger').replaceChildren(...FINGERS.map((f, i) => { const o = el('button', { textContent: f === 'Pinky' ? 'Little' : f, disabled: !inst.palms[d] || !inst.palms[d].bones[i].length }); o.dataset.v = f; return o; }));
  const at1 = S.joint.slice(-1) || '1', fin = S.joint.slice(0, -1);
  seg('finger', fin, v => grab(d, v + Math.min(at1, inst.palms[d].bones[FINGERS.indexOf(v)].length)));
  seg('knuckle', fin && at1, v => fin && grab(d, fin + v));
  for (const q of $('knuckle').children) q.disabled = !fin || !inst.palms[d].bones[FINGERS.indexOf(fin)][q.dataset.v - 1];
  numbers();
}
function reach(d, v) {
  if (v) {
    S.joint = '';
    S.hand = S.side = d;
    if (gizmo.mode === 'scale') gizmo.setMode('translate');
    hand('hands', d)[0][d] = { at: [0, 0, 0], turn: [0, 0, 0, 1] };
    toHandle();
    fromHandle();
    S.picking = 'hand';
    S.play = false;
  } else {
    const [o] = hand('hands', d);
    delete o[d];
    if (!Object.keys(o).length && !own()) delete edit().hands;
  }
  commit();
}
$('d-joint').ontoggle = () => { if (!$('d-joint').open && S.joint) grab(S.hand); };
$('mirror').onclick = () => {
  const d = S.side, o = d === 'L' ? 'R' : 'L', n = now();
  if (!inst.palms[o]) return say('There is no other hand');
  for (const f of ['curl', 'pose', 'still']) if ((n[f] && n[f][d]) || (n[f] && n[f][o])) {
    const [e] = hand(f, o), v = structuredClone((n[f] && n[f][d]) || null);
    if (f === 'pose' && v) { delete v.wrist; if (e[o] && e[o].wrist) v.wrist = e[o].wrist; }
    if (v) e[o] = v; else delete e[o];
  }
  commit();
  say('The fingers of the other hand look the same now');
};
$('hand-reset').onclick = () => {
  for (const f of ['curl', 'pose', 'still', 'move']) if (now()[f]) { const [o] = hand(f, S.side); delete o[S.side]; }
  commit();
};
const mode = v => { gizmo.setMode(S.joint ? 'rotate' : v === 'scale' && S.hand ? 'translate' : v); paint(); };

$('undo').onclick = () => step(past, next);
$('redo').onclick = () => step(next, past);
$('play').onclick = e => { e.target.blur(); S.play = !S.play; paint(); };
$('time').oninput = e => { S.play = false; S.t = Math.min(+e.target.value, +e.target.max - 1e-4); $('play').textContent = 'Play'; timer(); };
$('before').onpointerdown = () => (S.before = true);
addEventListener('pointerup', () => (S.before = false));
addEventListener('blur', () => (S.before = false));
$('pick-grip').onclick = () => { S.hand = S.joint = ''; S.picking = 'grip'; S.play = false; paint(); };
$('pick-hand').onclick = () => { S.hand = S.side; S.joint = ''; S.picking = 'hand'; S.play = false; paint(); };
$('reset').onclick = async () => {
  const h = H()[S.item];
  if (!h) return;
  if (h.file) { delete h.in; for (const f of ['hands', 'curl', 'pose', 'still', 'move']) delete h[f]; pose(); like('gun'); } else if (Holds.LIST[S.key] && Holds.LIST[S.key][S.item]) H()[S.item] = structuredClone(Holds.LIST[S.key][S.item]);
  else delete H()[S.item];
  S.hand = S.joint = '';
  commit();
};
$('drop').onclick = async () => { delete H()[S.item]; await things(); choose((all()[0] || [''])[0]); commit(); };
$('on').onchange = async e => { const h = H()[S.item]; h.on = e.target.value; delete h.in; for (const f of ['hands', 'curl', 'pose', 'still', 'move']) delete h[f]; S.hand = ''; await things(); pose(); like('gun'); commit(); };
for (const b of $('like').children) b.onclick = () => { like(b.dataset.v); commit(); };
for (const b of $('flip').children) b.onclick = () => { if (away(S.item)) return; S.hand = S.joint = ''; toHandle(); handle.quaternion.multiply(Q().setFromAxisAngle(V(+(b.dataset.v === 'x'), +(b.dataset.v === 'y'), +(b.dataset.v === 'z')), Math.PI / 2)); fromHandle(); commit(); };

/* which moves the copied text is about, said next to the button */
function covers() {
  const who = Object.keys(doc).filter(k => !same(doc[k], Holds.LIST[k])), mine = who.includes(S.key);
  if (!who.length) return 'Nothing to copy yet';
  const own = [...new Set(Object.values(mine ? doc[S.key] : {}).flatMap(h => Object.keys(h.in || {})))].map(title), names = who.filter(k => k !== S.key).map(k => (isMine(k) ? k.slice(3).replace(/\.\w+$/, '') : Holds.SHOW[k].name));
  const list = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]);
  return 'Copies ' + (mine ? 'every move' + (own.length ? ` (${list(own)} ${own.length > 1 ? 'have their' : 'has its'} own place)` : '') : '') + (names.length ? (mine ? ', and ' : '') + list(names) : '');
}
$('copy').onclick = () => {
  const o = {};
  for (const k in doc) if (!same(doc[k], Holds.LIST[k])) o[k] = doc[k];
  if (!Object.keys(o).length) return say('Nothing was changed yet');
  const files = [...new Set([...Object.keys(o).filter(isMine).map(k => k.slice(3)), ...Object.values(o).flatMap(c => Object.values(c).filter(h => h.file && !/^held\//.test(h.file)).map(h => h.file))])];
  const text = 'Held items from /hold. Make these the new standard in public/holds.js.' + (files.length ? ' Files that go with it: ' + files.join(', ') + '.' : '') + '\n' + JSON.stringify(o);
  $('out').hidden = false;
  const t = $('hd-text');
  t.value = text;
  t.focus();
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {} // the site is plain http, where the newer way is not allowed
  keep(true);
  say(ok ? 'Copied. Paste it to Claude' + (files.length ? ', with the files' : '') : 'Copy the text at the right yourself');
  $('out').scrollIntoView({ block: 'end' });
};

/* ---------- files ---------- */
let want = 'item';
const ask = w => () => { want = w; $('file').value = ''; $('file').click(); };
$('open-item').onclick = ask('item');
$('open-body').onclick = ask('body');
$('open-moves').onclick = ask('moves');
const movesIn = async (name, bytes) => {
  const a = (await parse(name, bytes)).animations.filter(c => c.duration > 0), base = name.replace(/\.\w+$/, '');
  a.forEach((c, i) => (c.name = a.length > 1 ? c.name : base));
  return a;
};
async function take(file, w) {
  if (!/\.(glb|fbx)$/i.test(file.name)) return say('That is not a .glb or .fbx file');
  if (w === 'item') return addItem(file);
  const bytes = await file.arrayBuffer();
  if (w === 'moves') {
    const key = S.key;
    try { if (!(await movesIn(file.name, bytes.slice(0))).length) return say('There are no moves in that file'); } catch (e) { console.error(e); return say('Could not open ' + file.name); }
    await store('put', bytes, 'move:' + key + ':' + file.name);
    return open(key);
  }
  const key = 'my:' + file.name;
  await store('put', bytes, key);
  if (!(await open(key))) { await store('delete', key); faces(); }
}
$('file').onchange = e => e.target.files[0] && take(e.target.files[0], want);
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => {
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if (!f) return;
  /* a file with a skeleton is a character, anything else is an item */
  let w = 'item';
  try { (await parse(f.name, await f.arrayBuffer())).scene.traverse(o => { if (o.isSkinnedMesh) w = 'body'; }); } catch {}
  take(f, w);
});

/* ---------- keys ---------- */
addEventListener('keydown', e => {
  if (!inst || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return;
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
  if (ctrl) {
    if (k === 'z') { e.preventDefault(); e.shiftKey ? step(next, past) : step(past, next); }
    if (k === 'y') { e.preventDefault(); step(next, past); }
    return;
  }
  if (k === 'shift') { gizmo.setRotationSnap(15 * RAD); gizmo.setTranslationSnap(2); return; }
  if (k === 'escape') { if (S.picking) { S.picking = ''; paint(); } else if (S.joint) grab(S.hand); else if (S.hand && S.item !== BARE) grab(''); return; }
  if (k === 'b') return void (S.before = true);
  if (k === 'w' || k === 'e' || k === 'r') return S.item && mode({ w: 'translate', e: 'rotate', r: 'scale' }[k]);
  if (k === 'f') return look('hand');
  if (k === ' ') { e.preventDefault(); S.play = !S.play; return paint(); }
  if (k === ',' || k === '.') { const d = action ? action.getClip().duration : 1; S.play = false; S.t = (S.t + (k === '.' ? 1 : -1) / 30 + d) % d; return paint(); }
  const way = { arrowleft: [-1, 0, 0], arrowright: [1, 0, 0], arrowup: [0, 1, 0], arrowdown: [0, -1, 0], pageup: [0, 0, -1], pagedown: [0, 0, 1] }[k];
  if (!way || e.target.type === 'range' || !there() || (S.item === BARE && !S.hand) || away(S.item)) return;
  e.preventDefault();
  toHandle();
  stick();
  const v = V(...way);
  if (gizmo.mode === 'scale' && !S.hand) edit().size = +((now().size ?? 1) * (1 + (way[0] + way[1]) * (e.shiftKey ? .1 : .01))).toFixed(5);
  else if (gizmo.mode === 'rotate') { const ax = way[2] ? V(0, 0, way[2]) : V(-way[1], way[0], 0); handle.quaternion.premultiply(Q().setFromAxisAngle(ax.applyQuaternion(camera.quaternion), (e.shiftKey ? 15 : 1) * RAD)); fromHandle(); }
  else { handle.position.add(v.applyQuaternion(camera.quaternion).multiplyScalar(e.shiftKey ? 3 : .3)); fromHandle(); }
  stuck = null;
  numbers();
  clearTimeout(nudge);
  nudge = setTimeout(commit, 350); // a row of steps is one Undo
});
let nudge = 0;
addEventListener('keyup', e => {
  if (e.key === 'Shift') { gizmo.setRotationSnap(null); gizmo.setTranslationSnap(null); }
  if (e.key.toLowerCase() === 'b') S.before = false;
});

window.HOLD = { S, pose, edit, now, H, commit, get inst() { return inst; }, palmAt, W0, W1, handle, camera, orbit, shapes: () => shapes, fromHandle, toHandle, take, reach, choose, move, look, gripAt, grab, go, ready, still, dots, marks }; // for tests
requestAnimationFrame(frame);
let first = 'snorkel';
try { first = localStorage.getItem('hold-last') || first; } catch {}
open(first).then(ok => ok || open('snorkel'));
