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
})();
