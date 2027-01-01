/* What a champion holds, placed by public/held.js with the numbers of public/holds.js: it ends up where it should, the other hand stays on it, fingers close, and all of it goes back before the next picture */
const { ok } = require('./lib.js');
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '../public', f);
(async () => {
  const THREE = await import('three'), b64 = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
  const { held, loosen, hands, ours, addTo } = await import(b64(fs.readFileSync(at('held.js'), 'utf8').replace("'./grip.js'", `'${b64(fs.readFileSync(at('grip.js'), 'utf8'))}'`)));
  const Holds = require(at('holds.js'));
  ok('bones of Mixamo and Tripo get our names', ours('mixamorig:RightForeArm') === 'foreR' && ours('mixamorigLeftHandIndex2') === 'LeftHandIndex2' && ours('L_Upperarm') === 'armL' && ours('R_Mid1') === 'RightHandMiddle1' && ours('pistol') === 'pistol');
  for (const k in Holds.SHOW) { // the names in the list are really bones in the models
    const b = fs.readFileSync(at('assets/' + k + '.glb')), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), names = new Set(j.nodes.map(n => n.name)), miss = Object.keys(Holds.SHOW[k].items).filter(n => !names.has(n));
    ok(k + ' has every item in the list', !miss.length, miss.join());
  }
  for (const k in Holds.LIST) for (const [n, h] of Holds.added(k)) ok(`${k}: the file of ${n} is there`, fs.existsSync(at('assets/' + h.file)) && /^held\//.test(h.file), h.file);

  /* what the browser keeps: a try shows until it is in the list */
  const box = {};
  globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
  const was = Holds.LIST.tarot, a = { card: { size: 2 } }, b = { card: { size: 3 } };
  Holds.write({ tarot: a });
  ok('a try is used', Holds.read().tarot.card.size === 2 && Holds.of('tarot').card.size === 2);
  Holds.write({ tarot: a }, true);
  Holds.LIST.tarot = { card: { size: 2, in: {} } };
  ok('copied and in the list: the list counts', !Holds.read().tarot);
  Holds.LIST.tarot = was;
  Holds.read();
  Holds.write({ tarot: b });
  Holds.LIST.tarot = a;
  ok('changed after copying: nothing is lost', Holds.read().tarot.card.size === 3);
  if (was) Holds.LIST.tarot = was; else delete Holds.LIST.tarot;

  const root = new THREE.Group(), by = {}, bone = (n, on, x, y, z) => { const b = (by[n] = new THREE.Bone()); b.name = n; b.position.set(x, y, z); on.add(b); return b; };
  root.scale.setScalar(2);
  const chest = bone('chest', root, 0, 0, 60);
  for (const [s, x] of [['R', 1], ['L', -1]]) {
    const h = bone('hand' + s, bone('fore' + s, bone('arm' + s, chest, x * 3, 0, 0), 0, 6, -10), 0, 12, 2), side = s === 'R' ? 'RightHand' : 'LeftHand';
    for (const [f, d] of [['Index', -1], ['Pinky', 1]]) bone(side + f + 2, bone(side + f + 1, h, x * d, 4, 0), 0, 2, 0); // palms down, fingers ahead
  }
  const gun = addTo(THREE, root, 'gun', { on: 'handR' }, new THREE.Group());
  by.gun = gun;
  root.updateMatrixWorld(true);
  const inst = { by, meshes: [] }, where = (b, p = [0, 0, 0]) => { root.updateMatrixWorld(true); return b.localToWorld(new THREE.Vector3(...p)); };
  const all = () => JSON.stringify(Object.values(by).map(b => [b.position.toArray(), b.quaternion.toArray(), b.scale.toArray()])), before = all();
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(.3, .2, 1)).toArray(), H = { gun: { at: [1, 2, 3], turn, size: 1.5, grip: [0, 5, 0], hands: { L: { at: [-1, 4, 0], turn: [0, 0, 0, 1] } }, curl: { R: [0, 50, 0, 0, 0] }, in: { ult: { at: [9, 9, 9], turn, size: 1.5 } } } };
  const spot = by.handR.localToWorld(new THREE.Vector3(1, 2, 3)), tip = where(by.RightHandIndex2);
  held(THREE, inst, H, { clip: 'idle' });
  ok('the grip is where it should be', where(gun, [0, 5, 0]).distanceTo(spot) < 1e-3);
  ok('the other hand is on it', where(by.handL).distanceTo(where(gun, [-1, 4, 0])) < .05, where(by.handL).distanceTo(where(gun, [-1, 4, 0])));
  ok('the finger closes towards the palm', where(by.RightHandIndex2).z < tip.z - .5, where(by.RightHandIndex2).z - tip.z);
  loosen(inst);
  ok('everything goes back', all() === before);
  held(THREE, inst, H, { clip: 'ult', from: { clip: 'idle' }, k: .5 });
  ok('between two moves it is in between', where(gun, [0, 5, 0]).distanceTo(by.handR.localToWorld(new THREE.Vector3(5, 5.5, 6))) < 1e-3);
  loosen(inst);
  gun.scale.setScalar(.001);
  const free = where(by.handL);
  held(THREE, inst, H, { clip: 'idle' });
  ok('put away: the other hand is free', where(by.handL).distanceTo(free) < 1e-6);
  loosen(inst);
  gun.scale.setScalar(1);

  /* hands placed and posed by hand, with nothing in them too */
  const hand0 = where(by.handR), elbow0 = where(by.foreR), long = [where(by.armR).distanceTo(elbow0), elbow0.distanceTo(hand0)], way = b => { root.updateMatrixWorld(true); return b.getWorldQuaternion(new THREE.Quaternion()); }, way0 = way(by.handR), fist0 = where(by.RightHandIndex2), left0 = where(by.LeftHandIndex2);
  const arms = () => [where(by.armR).distanceTo(where(by.foreR)), where(by.foreR).distanceTo(where(by.handR))].every((v, i) => Math.abs(v - long[i]) < .01);
  held(THREE, inst, { bare: { move: { R: { at: [1, 2, 1.5] } } } }, { clip: 'idle' });
  const went = where(by.handR).distanceTo(hand0), hand1 = where(by.handR), elbow1 = where(by.foreR);
  ok('a moved hand goes there', went > 2 && went < 8, went);
  ok('the arm keeps its length', arms());
  ok('and the hand points the same way', way(by.handR).angleTo(way0) < .01, way(by.handR).angleTo(way0));
  loosen(inst);
  ok('a moved hand goes back', all() === before);
  held(THREE, inst, { bare: { move: { R: { at: [1, 2, 1.5], elbow: 40 } } } }, { clip: 'idle' });
  ok('the elbow swings out, the hand stays', where(by.foreR).distanceTo(elbow1) > 1 && where(by.handR).distanceTo(hand1) < .05 && arms(), [where(by.foreR).distanceTo(elbow1), where(by.handR).distanceTo(hand1)]);
  loosen(inst);
  held(THREE, inst, { bare: { pose: { R: { Index1: [60, 0, 0] }, L: { Index1: [60, 0, 0] } } } }, { clip: 'idle' });
  ok('one joint bends towards the palm, on both hands', where(by.RightHandIndex2).z < fist0.z - 1 && where(by.LeftHandIndex2).z < left0.z - 1, [where(by.RightHandIndex2).z - fist0.z, where(by.LeftHandIndex2).z - left0.z]);
  loosen(inst);
  held(THREE, inst, { bare: { pose: { R: { wrist: [50, 0, 0] } } } }, { clip: 'idle' });
  ok('the wrist bends and stays in its place', where(by.handR).distanceTo(hand0) < 1e-3 && Math.abs(way(by.handR).angleTo(way0) - 50 * Math.PI / 180) < .01);
  loosen(inst);
  by.RightHandIndex1.rotation.x = .8; // a move with its own fingers
  const own = all();
  held(THREE, inst, { bare: { still: { R: 1 } } }, { clip: 'idle' });
  ok('fingers held still do not follow the move', where(by.RightHandIndex2).distanceTo(fist0) < 1e-3, where(by.RightHandIndex2).distanceTo(fist0));
  loosen(inst);
  ok('and get it back after', all() === own);
  held(THREE, inst, null, { clip: 'idle' });
  ok('a champion without numbers stays as made', !inst.loose && hands(THREE, inst).R);
})();
