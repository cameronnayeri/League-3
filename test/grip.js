/* An arm that reaches for a spot (public/grip.js): the hand gets there, nothing stretches, and it goes back to the move afterwards */
const { ok, done } = require('./lib.js');
(async () => {
  const THREE = await import('three'), fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, '../public/grip.js'), 'utf8');
  const { grip, letGo } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  const root = new THREE.Group(), by = {}, bone = (n, on, x, y, z) => { const b = by[n] = new THREE.Bone(); b.name = n; b.position.set(x, y, z); on.add(b); return b; };
  root.scale.setScalar(2); root.rotation.z = .7; root.position.set(100, -50, 0);
  const chest = bone('chest', root, 0, 0, 60); chest.rotation.set(.2, .4, -.1); bone('handR', bone('foreR', bone('armR', chest, 0, -10, 0), 0, -14, 0), 0, -13, 0); by.armR.rotation.x = .5; by.foreR.rotation.y = .3;
  const at = n => { root.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(by[n].matrixWorld); }, inst = { by }, before = at('handR'), rest = by.armR.quaternion.clone(), l1 = at('armR').distanceTo(at('foreR')), a = at('armR');
  const to = a.clone().add(new THREE.Vector3(20, 15, 30));
  grip(THREE, inst, { to: to.toArray() }); ok('the hand is where it should be', at('handR').distanceTo(to) < .01, at('handR').distanceTo(to)); ok('the arm is as long as before', Math.abs(at('armR').distanceTo(at('foreR')) - l1) < .01);
  letGo(inst); ok('and lets go again', at('handR').distanceTo(before) < .01 && by.armR.quaternion.angleTo(rest) < 1e-6);
  grip(THREE, inst, { to: [a.x, a.y, a.z + 900] }); ok('too far away: it points there', Math.abs(at('handR').x - a.x) < 1 && at('handR').z > a.z + 45, at('handR').z - a.z); letGo(inst);
  grip(THREE, inst, { to: to.toArray(), k: .5 }); ok('half the way', at('handR').distanceTo(to) > 1 && at('handR').distanceTo(before) > 1); letGo(inst);
  done && done();
})();
