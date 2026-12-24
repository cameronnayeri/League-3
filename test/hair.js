/* Loose hair (public/hair.js) on a simple skeleton: it swings, comes to rest, never stretches and never ends up in front of her */
const { ok } = require('./lib.js');
(async () => {
  const THREE = await import('three'), fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, '../public/hair.js'), 'utf8');
  const { Hair } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  const root = new THREE.Group(), by = {}, add = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); (p ? by[p] : root).add(b); by[n] = b; };
  add('hips', null, 0, 0, 97); add('neck', 'hips', 0, 0, 45); add('head', 'neck', 0, 0, 7);
  for (let i = 0; i < 6; i++) add('hair0_' + i, i ? 'hair0_' + (i - 1) : 'head', 0, i ? -2.5 : -18, i ? -13 : 14); // she looks along +y
  const hair = new Hair(THREE, root), A = new THREE.Vector3(), B = new THREE.Vector3(), tip = () => A.setFromMatrixPosition(by.hair0_5.matrixWorld).clone(), rel = () => tip().sub(B.setFromMatrixPosition(by.head.matrixWorld));
  ok('it finds the strand', hair.ok && hair.c.length === 1);
  const go = (s, v, turn = 0, dt = 1 / 60) => { let front = -1e9, most = 0, bad = 0; const n = Math.round(s / dt);
    for (let i = 0; i < n; i++) { root.position.addScaledVector(v, dt); root.rotation.z += turn * dt; root.updateMatrixWorld(true); hair.update(dt); const r = rel().applyAxisAngle(new THREE.Vector3(0, 0, 1), -root.rotation.z); front = Math.max(front, r.y); if (!Number.isFinite(r.x + r.y + r.z)) bad++;
      for (let j = 1; j < 6; j++) most = Math.max(most, Math.abs(A.setFromMatrixPosition(by['hair0_' + j].matrixWorld).distanceTo(B.setFromMatrixPosition(by['hair0_' + (j - 1)].matrixWorld)) / Math.hypot(2.5, 13) - 1)); }
    return { front, most, bad, r: rel() }; }, still = new THREE.Vector3(), run = new THREE.Vector3(0, 345, 0);
  const a = go(2, still), b = go(.15, run), c = go(1.2, run), d = go(1, still), e = go(2.5, still);
  ok('it streams back when she starts', b.r.y < a.r.y - 8, a.r.y.toFixed(1), b.r.y.toFixed(1));
  ok('and still a bit while she runs', c.r.y < a.r.y - 2, c.r.y.toFixed(1));
  ok('it stays behind her when she stops', d.front < -5, d.front.toFixed(1));
  ok('and comes to rest', e.r.distanceTo(a.r) < 5, e.r.distanceTo(a.r).toFixed(1));
  const f = go(.6, still, 9), g = go(1, new THREE.Vector3(200, -200, 0), -6, 1 / 20); root.position.x += 900; const h = go(.5, still);
  ok('no piece stretches', Math.max(b.most, c.most, d.most, f.most, g.most, h.most) < .01);
  ok('no broken numbers, also when she blinks', !(b.bad + d.bad + f.bad + g.bad + h.bad));

  /* the ends of a rope belt, with the same file: on her real model */
  const b0 = fs.readFileSync(require('path').join(__dirname, '../public/assets/drunk.glb')), J = JSON.parse(b0.slice(20, 20 + b0.readUInt32LE(12))), names = J.nodes.map(n => n.name);
  ok('her rope has two ends with bones', ['cord0_0', 'cord0_4', 'cord1_0', 'cord1_4'].every(n => names.includes(n)));
  ok('her robe has a skirt with bones', ['tail0_0', 'tail0_2', 'tail10_0', 'tail10_2'].every(n => names.includes(n)));
  const { CORD } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64')), r2 = new THREE.Group(), at = {}, put = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); (p ? at[p] : r2).add(b); at[n] = b; };
  put('hips', null, 0, 0, 97); put('neck', 'hips', 0, 0, 45); for (const [s, x] of [['L', 10], ['R', -10]]) { put('leg' + s, 'hips', x, 0, -4); put('shin' + s, 'leg' + s, 0, 0, -41); put('foot' + s, 'shin' + s, 0, 0, -37); }
  for (let i = 0; i < 5; i++) put('cord0_' + i, i ? 'cord0_' + (i - 1) : 'hips', i ? 0 : 12, i ? 0 : -24, i ? -9 : -8);
  const cord = new Hair(THREE, r2, CORD, 'cord'), end = () => new THREE.Vector3().setFromMatrixPosition(at.cord0_4.matrixWorld).sub(r2.position), walk = (s, v) => { let far = -1e9; for (let i = 0; i < s * 60; i++) { r2.position.y += v / 60; r2.updateMatrixWorld(true); cord.update(1 / 60); far = Math.max(far, end().y); } return far; };
  walk(1, 0); const rest = end(); walk(.12, 345); const lag = end().y - rest.y; walk(1, 345); const front = walk(1.5, 0);
  ok('an end of the rope lags, stays outside her legs and comes to rest', cord.ok && lag < -4 && front < -8 && end().distanceTo(rest) < 3, lag.toFixed(1), front.toFixed(1), end().distanceTo(rest).toFixed(1));

  /* on a skirt: when a leg pushes the cloth out, the rope goes out with it */
  const { Tails } = await import('data:text/javascript;base64,' + fs.readFileSync(require('path').join(__dirname, '../public/tails.js')).toString('base64')), r3 = new THREE.Group(); at.hips = null;
  put('hips', null, 0, 0, 97); at.hips.removeFromParent(); r3.add(at.hips); put('neck', 'hips', 0, 0, 45);
  for (let c = 0; c < 5; c++) { const a = -.6 - c * .5; for (let i = 0; i < 3; i++) put(`tail${c}_${i}`, i ? `tail${c}_${i - 1}` : 'hips', i ? 0 : Math.cos(a) * 14, i ? 0 : Math.sin(a) * 14, i ? -10 : -9); }
  for (let i = 0; i < 5; i++) put('cord0_' + i, i ? 'cord0_' + (i - 1) : 'hips', 0, i ? 0 : -18, i ? -7 : -8);
  const skirt = new Tails(THREE, r3), over = new Hair(THREE, r3, CORD, 'cord', skirt), y = n => new THREE.Vector3().setFromMatrixPosition(at[n].matrixWorld).y, was = y('cord0_4');
  for (let c = 0; c < 5; c++) at[`tail${c}_0`].rotation.x = -.5; r3.updateMatrixWorld(true); for (let i = 0; i < 90; i++) over.update(1 / 60);
  ok('the rope lies on the skirt and never sinks into it', skirt.ok && y('cord0_4') < was - 5 && y('cord0_4') < y('tail2_2') - 1, was.toFixed(1), y('cord0_4').toFixed(1), y('tail2_2').toFixed(1));
})();
