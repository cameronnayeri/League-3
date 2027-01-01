/* The held items tool, /hold: a champion plays their moves, you put what they hold where it belongs.
   Every number it makes goes to Holds (holds.js) and is used by held.js, the same code a match uses, so what you see here is what you get.
   Kept in the browser: the numbers in localStorage (mobaHolds, a match reads them too), opened files in IndexedDB */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { held, loosen, hands, pick, under, addTo, ours, FINGERS } from './held.js';

const $ = id => document.getElementById(id), RAD = Math.PI / 180;
const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const round = (a, n = 4) => a.map(v => +v.toFixed(n) || 0);
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const title = s => { const t = s.replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, (_, a, b) => a + ' ' + b.toLowerCase()); return t[0].toUpperCase() + t.slice(1); };
const S = { key: '', item: '', clip: '', t: 0, play: true, speed: 1, hand: '', curl: 'R', follow: false, xray: false, glow: true, before: false, picking: '', off: {}, sizes: {} };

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
  S.item = S.hand = S.picking = '';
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
  return [...Object.entries(show ? show.items : {}).filter(([k]) => inst && inst.by[k]).map(([k, n]) => [k, n, null]), ...Object.entries(H()).filter(([, h]) => h.file).map(([k, h]) => [k, title(k), h])];
}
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
  if (b) W0.copy(b.matrixWorld);
  held(THREE, inst, S.before ? Holds.LIST[S.key] : H(), { clip: S.clip });
  inst.obj.updateMatrixWorld(true);
  if (b) W1.copy(b.matrixWorld);
}
const isOff = k => k in S.off ? S.off[k] : !!(Holds.HIDE[S.key] && Holds.HIDE[S.key](S.clip).includes(k));
/* put away by the move itself */
const away = k => { const b = inst && inst.by[k]; return !!b && W0.getMaxScaleOnAxis() < .05 * inst.obj.getWorldScale(V()).x; };
const handBone = d => inst.ours['hand' + d];
const palmAt = d => inst.palms[d] ? inst.palms[d].palm.clone().applyMatrix4(handBone(d).matrixWorld) : handBone(d).getWorldPosition(V());

/* the numbers that change right now: for every move, or only this one */
const own = () => { const h = H()[S.item]; return !!(h && h.in && h.in[S.clip]); };
function edit() {
  const h = (H()[S.item] ||= {});
  return h.in && h.in[S.clip] ? h.in[S.clip] : h;
}
const now = () => pick(H()[S.item] || {}, S.clip);
/* the arrows sit where the item is held, or in the palm of the other hand */
function toHandle() {
  if (!inst || !inst.by[S.item]) return;
  const h = now(), q = Q(), s = V();
  if (S.hand) {
    handBone(S.hand).matrixWorld.decompose(handle.position, q, s);
    handle.position.copy(palmAt(S.hand));
  } else {
    W1.decompose(handle.position, q, s);
    handle.position.fromArray(h.grip || [0, 0, 0]).applyMatrix4(W1);
  }
  handle.quaternion.copy(q);
  handle.scale.setScalar(1);
}
function fromHandle() {
  const e = edit(), p = V(), q = Q(), s = V();
  if (S.hand) {
    const hb = handBone(S.hand), palm = inst.palms[S.hand] ? inst.palms[S.hand].palm.clone() : V();
    const wrist = palm.multiply(hb.getWorldScale(V())).applyQuaternion(handle.quaternion).negate().add(handle.position);
    W1.decompose(p, q, s);
    e.hands = { ...(e.hands || now().hands), [S.hand]: { at: round(wrist.applyMatrix4(W1.clone().invert()).toArray()), turn: round(q.invert().multiply(handle.quaternion).toArray(), 5) } };
  } else {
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
    S.held = true;
  } else {
    S.held = false;
    handle.scale.setScalar(1);
    commit();
  }
});
gizmo.addEventListener('objectChange', () => {
  if (!S.item || away(S.item)) return;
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
  if (from && S.follow) { // the camera goes along with the hand
    const d = focus().sub(from);
    camera.position.add(d);
    orbit.target.add(d);
  }
  const on = !!S.item && !!inst.by[S.item] && !S.before && !isOff(S.item) && !away(S.item);
  if (!S.held) toHandle();
  gizmo.enabled = on;
  gizmo.getHelper().visible = on && !S.picking;
  for (const k in shapes) for (const m of shapes[k].parts) m.material = k !== S.item || S.before ? HIDDEN : S.xray ? UNDER : S.glow && !S.held ? GLOW : HIDDEN;
  hint();
  orbit.update();
  renderer.render(scene, camera);
}

/* ---------- looking ---------- */
const mainHand = () => (S.item && inst.by[S.item] && ['L', 'R'].find(d => handBone(d) && under(inst.by[S.item], handBone(d)))) || 'R';
const focus = () => (S.item && inst.by[S.item] && handle.parent ? V().fromArray(now().grip || [0, 0, 0]).applyMatrix4(W1) : handBone(mainHand()) ? palmAt(mainHand()) : V(0, 0, 95));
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

/* ---------- clicks in the picture ---------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let down = null;
cv.addEventListener('pointerdown', e => { down = gizmo.axis && !S.picking ? null : [e.clientX, e.clientY, e.button]; });
cv.addEventListener('pointerup', e => {
  if (!down || down[2] || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 || !inst) return;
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
/* the other hand lies flat on the clicked spot, with its index finger towards the far end of the item */
function handAt(hit) {
  const palm = inst.palms[S.hand], n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  handle.quaternion.copy(handBone(S.hand).getWorldQuaternion(Q()));
  if (palm) {
    if (n.dot(ray.ray.direction) > 0) n.negate();
    n.negate(); // where the palm looks: into the item
    const s = shapes[S.item], size = s.box.getSize(V()).toArray(), i = size.indexOf(Math.max(...size)), side = V(+(i === 0), +(i === 1), +(i === 2)).transformDirection(W1);
    if (side.dot(hit.point.clone().sub(palmAt(mainHand()))) < 0) side.negate();
    side.addScaledVector(n, -side.dot(n));
    if (side.length() > .2) {
      side.normalize();
      const ahead = V().crossVectors(n, side).multiplyScalar(S.hand === 'R' ? 1 : -1);
      handle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(ahead, side), ahead, side)).multiply(Q().setFromRotationMatrix(palm.frame).invert());
    }
  }
  handle.position.copy(hit.point);
  fromHandle();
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
  const s = !S.item || !inst.by[S.item] ? '' : S.picking === 'grip' ? 'Click the spot on the item where the hand holds it. Esc to stop' : S.picking === 'hand' ? 'Click the spot on the item where the other hand goes. Esc to stop' : isOff(S.item) ? 'A match does not show this item in this move. Press Hidden to show it here' : away(S.item) ? 'This item is put away at this moment. Pick another move or moment' : S.before ? 'Before' : short() ? 'The arm is too short for that spot. Move the hand or the item closer' : '';
  if (s !== noted) note(s);
  stage.classList.toggle('pick', !!S.picking);
}
/* does a hand hold on to a spot it cannot reach? */
function short() {
  const h = now().hands || {};
  return Object.keys(h).some(d => handBone(d) && !under(inst.by[S.item], handBone(d)) && handBone(d).getWorldPosition(V()).distanceTo(V(...h[d].at).applyMatrix4(W1)) > 2);
}
function choose(k) {
  S.item = k;
  S.hand = S.picking = '';
  if (k && inst.by[k]) S.curl = mainHand();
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
const fingers = [['All', -1], ...FINGERS.map((f, i) => [f === 'Pinky' ? 'Little' : f, i])].map(([n, i]) => {
  const r = el('input', { type: 'range', min: -40, max: 100, step: 1 }), o = el('output');
  const set = () => {
    const e = edit(), c = e.curl || structuredClone(now().curl || {}), l = [...(c[S.curl] || [0, 0, 0, 0, 0])];
    if (i < 0) l.fill(+r.value); else l[i] = +r.value;
    c[S.curl] = l;
    e.curl = c;
    numbers();
  };
  r.oninput = set;
  r.onchange = commit;
  $('curls').append(el('label', { className: 'hd-r' }, n, r, o));
  return { r, o, i };
});
const bar = (r, v) => { r.value = v; r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); };
function numbers() {
  if (!S.item || !inst.by[S.item]) return;
  const h = now(), g = h.grip || [0, 0, 0], u = away(S.item) ? 1 : W0.getMaxScaleOnAxis() || 1, eu = new THREE.Euler().setFromQuaternion(Q().fromArray(h.turn || [0, 0, 0, 1]));
  (h.at || [0, 0, 0]).forEach((v, i) => { if (document.activeElement !== boxes.at[i]) boxes.at[i].value = +((v - g[i]) * u).toFixed(1); });
  [eu.x, eu.y, eu.z].forEach((v, i) => { if (document.activeElement !== boxes.turn[i]) boxes.turn[i].value = Math.round(v / RAD); });
  const s = h.size ?? 1, mid = (S.sizes[S.key + S.item] ||= s); // the slider starts in the middle
  bar($('size'), (Math.log(s / mid) / Math.log(4)) * 100);
  $('size-o').textContent = Math.round((shapes[S.item] ? shapes[S.item].long : 1) * s * u);
  const c = (h.curl && h.curl[S.curl]) || [0, 0, 0, 0, 0];
  for (const f of fingers) { const v = f.i < 0 ? Math.round(c.reduce((a, b) => a + b, 0) / 5) : c[f.i]; bar(f.r, v); f.o.textContent = v + '°'; f.r.disabled = !inst.palms[S.curl] || (f.i >= 0 && !inst.palms[S.curl].bones[f.i].length); }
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
  $('undo').disabled = !past.length;
  $('redo').disabled = !next.length;
  $('items').replaceChildren(...all().map(([k, n]) => el('div', { className: 'hd-it' + (k === S.item ? ' on' : '') }, el('button', { textContent: n, onclick: () => choose(k) }), el('button', { className: 'eye', textContent: isOff(k) ? 'Hidden' : 'Shown', title: 'Only in this tool', onclick: () => { S.off[k] = !isOff(k); paint(); } }))));
  if (!all().length) $('items').append(el('p', { textContent: 'Nothing yet.' }));
  const h = H()[S.item] || {};
  $('hd-moves').replaceChildren(...clips.map(c => el('button', { className: (c.name === S.clip ? 'on' : '') + (h.in && h.in[c.name] ? ' own' : ''), textContent: title(c.name), title: h.in && h.in[c.name] ? 'This move has its own place' : '', onclick: () => move(c.name) })));
  if (!clips.length) $('hd-moves').append('This character has no moves. Add moves takes them from a Mixamo file made with the same character');
  $('play').textContent = S.play ? 'Pause' : 'Play';
  seg('rate', S.speed, v => { S.speed = +v; paint(); });
  timer();
  $('mine-note').hidden = !isMine(S.key);
  if (isMine(S.key)) $('mine-note').replaceChildren('This file is only in your browser. ', el('button', { className: 'btn', textContent: 'Remove', onclick: async () => { const k = S.key; for (const f of (await store('getAllKeys')) || []) if (f === k || f.startsWith('move:' + k + ':')) await store('delete', f); delete doc[k]; for (let i = past.length; i--;) if (past[i][0] === k) past.splice(i, 1); next.length = 0; keep(); open('snorkel'); } }));
  $('open-moves').hidden = !isMine(S.key);
  const on = !!S.item && !!inst.by[S.item];
  $('edit').hidden = !on;
  $('none').hidden = on;
  if (!on) return;
  const extra = !!h.file, b = inst.by[S.item], alone = own();
  $('ed-name').textContent = (all().find(q => q[0] === S.item) || [])[1];
  $('scope').children[1].textContent = 'Only ' + (S.clip ? title(S.clip) : 'this');
  $('scope').hidden = !S.clip;
  seg('scope', alone ? 'one' : 'all', v => {
    if ((v === 'one') === alone) return;
    const o = (H()[S.item] ||= {});
    if (v === 'one') {
      const { at: a = [0, 0, 0], turn: t = [0, 0, 0, 1], size = 1, hands: hh, curl } = o;
      (o.in ||= {})[S.clip] = structuredClone({ at: a, turn: t, size, ...(hh && { hands: hh }), ...(curl && { curl }) });
    } else {
      delete o.in[S.clip];
      if (!Object.keys(o.in).length) delete o.in;
      say('This move is like every other move again. Undo brings its own place back');
    }
    if (S.hand && !(now().hands || {})[S.hand]) S.hand = '';
    commit();
  });
  $('scope-note').textContent = alone ? 'What you change now is only for this move.' : 'What you change now is for every move without a yellow mark.';
  $('onrow').hidden = $('like').hidden = $('drop').hidden = !extra;
  $('on').replaceChildren(...PLACES.filter(([k]) => inst.ours[k]).map(([k, n]) => el('option', { value: k, textContent: n, selected: k === h.on })));
  seg('mode', gizmo.mode, v => { mode(v); });
  seg('space', gizmo.space, v => { gizmo.setSpace(v); paint(); });
  $('mode').children[2].disabled = !!S.hand;
  $('hands').replaceChildren(...['L', 'R'].filter(d => inst.ours['arm' + d] && inst.ours['fore' + d] && handBone(d) && !under(b, handBone(d))).map(d => {
    const has = !!(now().hands && now().hands[d]), n = d === 'L' ? 'Left hand' : 'Right hand';
    return el('button', { className: 'btn' + (has ? ' on' : ''), textContent: n + (has ? ' holds on' : ' is free'), onclick: () => reach(d, !has) });
  }));
  if (now().hands) for (const d in now().hands) $('hands').append(el('button', { className: 'btn' + (S.hand === d ? ' on' : ''), textContent: S.hand === d ? 'Done with this hand' : 'Move this hand', onclick: () => { S.hand = S.hand === d ? '' : d; if (S.hand) { S.curl = d; if (gizmo.mode === 'scale') gizmo.setMode('translate'); } paint(); } }));
  $('hand-more').hidden = !S.hand;
  $('hand-note').textContent = S.hand ? 'The arrows move the hand now, not the item.' : 'For two handed guns: let the free hand hold on, and it stays on the item in every move.';
  for (const k of ['at', 'turn']) for (const q of boxes[k]) q.disabled = !!S.hand;
  seg('curl-side', S.curl, v => { S.curl = v; paint(); });
  numbers();
}
function reach(d, v) {
  const e = edit(), all = { ...(now().hands || {}) };
  if (v) {
    S.hand = d;
    S.curl = d;
    if (gizmo.mode === 'scale') gizmo.setMode('translate');
    toHandle();
    fromHandle();
    S.picking = 'hand';
    S.play = false;
  } else {
    delete all[d];
    e.hands = all;
    if (!Object.keys(all).length) delete e.hands;
    S.hand = '';
  }
  commit();
}
const mode = v => { gizmo.setMode(v === 'scale' && S.hand ? 'translate' : v); paint(); };

$('undo').onclick = () => step(past, next);
$('redo').onclick = () => step(next, past);
$('play').onclick = e => { e.target.blur(); S.play = !S.play; paint(); };
$('time').oninput = e => { S.play = false; S.t = Math.min(+e.target.value, +e.target.max - 1e-4); $('play').textContent = 'Play'; timer(); };
$('before').onpointerdown = () => (S.before = true);
addEventListener('pointerup', () => (S.before = false));
addEventListener('blur', () => (S.before = false));
$('pick-grip').onclick = () => { S.hand = ''; S.picking = 'grip'; S.play = false; paint(); };
$('pick-hand').onclick = () => { S.picking = 'hand'; S.play = false; paint(); };
$('reset').onclick = async () => {
  const h = H()[S.item];
  if (!h) return;
  if (h.file) { delete h.in; delete h.hands; delete h.curl; pose(); like('gun'); } else if (Holds.LIST[S.key] && Holds.LIST[S.key][S.item]) H()[S.item] = structuredClone(Holds.LIST[S.key][S.item]);
  else delete H()[S.item];
  S.hand = '';
  commit();
};
$('drop').onclick = async () => { delete H()[S.item]; await things(); choose((all()[0] || [''])[0]); commit(); };
$('on').onchange = async e => { const h = H()[S.item]; h.on = e.target.value; delete h.in; delete h.hands; delete h.curl; S.hand = ''; await things(); pose(); like('gun'); commit(); };
for (const b of $('like').children) b.onclick = () => { like(b.dataset.v); commit(); };
for (const b of $('flip').children) b.onclick = () => { if (away(S.item)) return; toHandle(); handle.quaternion.multiply(Q().setFromAxisAngle(V(+(b.dataset.v === 'x'), +(b.dataset.v === 'y'), +(b.dataset.v === 'z')), Math.PI / 2)); fromHandle(); commit(); };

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
  if (k === 'escape') { S.picking = ''; return; }
  if (k === 'b') return void (S.before = true);
  if (k === 'w' || k === 'e' || k === 'r') return S.item && mode({ w: 'translate', e: 'rotate', r: 'scale' }[k]);
  if (k === 'f') return look('hand');
  if (k === ' ') { e.preventDefault(); S.play = !S.play; return paint(); }
  if (k === ',' || k === '.') { const d = action ? action.getClip().duration : 1; S.play = false; S.t = (S.t + (k === '.' ? 1 : -1) / 30 + d) % d; return paint(); }
  const way = { arrowleft: [-1, 0, 0], arrowright: [1, 0, 0], arrowup: [0, 1, 0], arrowdown: [0, -1, 0], pageup: [0, 0, -1], pagedown: [0, 0, 1] }[k];
  if (!way || e.target.type === 'range' || !S.item || !inst.by[S.item] || away(S.item)) return;
  e.preventDefault();
  toHandle();
  const v = V(...way);
  if (gizmo.mode === 'scale' && !S.hand) edit().size = +((now().size ?? 1) * (1 + (way[0] + way[1]) * (e.shiftKey ? .1 : .01))).toFixed(5);
  else if (gizmo.mode === 'rotate') { const ax = way[2] ? V(0, 0, way[2]) : V(-way[1], way[0], 0); handle.quaternion.premultiply(Q().setFromAxisAngle(ax.applyQuaternion(camera.quaternion), (e.shiftKey ? 15 : 1) * RAD)); fromHandle(); }
  else { handle.position.add(v.applyQuaternion(camera.quaternion).multiplyScalar(e.shiftKey ? 3 : .3)); fromHandle(); }
  numbers();
  clearTimeout(nudge);
  nudge = setTimeout(commit, 350); // a row of steps is one Undo
});
let nudge = 0;
addEventListener('keyup', e => {
  if (e.key === 'Shift') { gizmo.setRotationSnap(null); gizmo.setTranslationSnap(null); }
  if (e.key.toLowerCase() === 'b') S.before = false;
});

window.HOLD = { S, pose, edit, now, H, commit, get inst() { return inst; }, palmAt, W0, W1, handle, camera, orbit, shapes: () => shapes, fromHandle, toHandle, take, reach, choose, move, look, gripAt }; // for tests
requestAnimationFrame(frame);
let first = 'snorkel';
try { first = localStorage.getItem('hold-last') || first; } catch {}
open(first).then(ok => ok || open('snorkel'));
