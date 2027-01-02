/* the moves for Recall and Teleport (public/channel.js, public/moves/channel.json): everybody has one, it goes round without a jump, and nobody sinks into the street or comes apart */
const fs = require('fs');
const path = require('path');
const nodesOf = require('./glb.js');
const Channel = require('../public/channel.js');
const Cast = require('../public/champs.js');
const all = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/moves/channel.json')));
let bad = 0;
const ok = (v, what) => {
  console.log((v ? 'ok   ' : 'FAIL ') + what);
  if (!v) bad++;
};
(async () => {
  const T = await import('three');
  for (const k of Object.keys(Cast.LIST)) {
    const look = Cast.LIST[k].look || {};
    if (look.stub) continue; // Gimbal: callPose() in gimbal.js
    if (look.human) {
      const M = JSON.parse(fs.readFileSync(path.join(__dirname, `../public/moves/${look.human}.json`)));
      ok(M.channel && M.stances[M.channel.stance] && M.stances[M.channel.up], k + ' has both stances for a channel');
      continue;
    }
    ok(all[k], k + ' has a move in channel.json');
    if (!all[k]) continue;
    const nodes = Channel.inFile(nodesOf(path.join(__dirname, `../public/assets/${k}.glb`)));
    const t0 = Date.now();
    const c = Channel.make(T, nodes, [], all[k], all);
    ok(c && c.clips.length === 2, k + ' has a body the move fits');
    if (!c) continue;
    const ms = Date.now() - t0;
    for (const clip of c.clips) ok(clip.tracks.every(q => q.values.every(Number.isFinite)), `${k} ${clip.name}: only numbers`);

    /* play it on the skeleton */
    const bones = nodes.map(n => {
      const o = new T.Object3D();
      o.name = n.name;
      o.position.fromArray(n.t);
      o.quaternion.fromArray(n.q);
      o.scale.fromArray(n.s);
      return o;
    });
    const top = new T.Object3D();
    nodes.forEach((n, i) => (n.parent < 0 ? top : bones[n.parent]).add(bones[i]));
    top.updateMatrixWorld(true);
    const hips = bones.find(b => b.name === 'hips' || b.name === 'Hip');
    const spot = b => new T.Vector3().setFromMatrixPosition(b.matrixWorld);
    const unit = spot(hips).y / 50;
    const at = (clip, t) => {
      for (const q of clip.tracks) {
        const [n, what] = q.name.split('.');
        const b = bones.find(x => x.name === n);
        b[what].fromArray(q.createInterpolant().evaluate(t));
      }
      top.updateMatrixWorld(true);
      return bones.map(b => spot(b).divideScalar(unit));
    };
    const [go, up] = c.clips;
    const [a, b] = c.mark.loop;
    const limbs = bones.map((x, i) => i).filter(i => /^(toe|foot|shin|hand|head)|_(Foot|Hand|Calf)$|^Head$/.test(nodes[i].name));
    const gap = (p, q) => Math.max(...limbs.map(i => p[i].distanceTo(q[i])));
    ok(gap(at(go, a), at(go, b)) < 1, `${k}: the end of the loop is its start (${gap(at(go, a), at(go, b)).toFixed(2)})`);
    ok(gap(at(go, b), at(up, 0)) < .5, `${k}: the jump starts where the loop ends`);
    let low = 99;
    let fast = 0;
    let was = null;
    for (let t = a; t <= b + 1e-6; t += 1 / 30) {
      const p = at(go, Math.min(t, b));
      for (const i of limbs) low = Math.min(low, p[i].y);
      if (was) fast = Math.max(fast, gap(p, was) * 30);
      was = p;
    }
    ok(low > -1.5, `${k}: nothing is under the street (${low.toFixed(1)})`);
    ok(fast < 260, `${k}: nothing jumps from picture to picture (${fast.toFixed(0)} a second)`);
    console.log(`${k}: lowest ${low.toFixed(1)}, fastest ${fast.toFixed(0)}, made in ${ms} ms`);
  }

  /* Gimbal: his arm goes up and round and comes back, with every joint inside its limits */
  {
    require('../public/gimbal.js');
    const G = globalThis.GimbalAnim;
    const LIM = { sh: [-25, 165], el: [-172, -6], wr: [-112, 95] };
    const a = G.make(3);
    let out = '';
    let high = 0;
    let least = 999;
    for (let t = 0; t < 7.5; t += 1 / 60) {
      const on = t > .5 && t < 6.5;
      const o = G.step(a, { x: 0, y: 0, z: 0, face: 1, tgt: null, ext: 0, head: 0, edge: 0, lit: 0, every: null, sen: 0, t, act: on ? { k: 'c', id: 'c1', hz: 4.5, t: t - .5, left: 6.5 - t, face: 1 } : null }, 1 / 60);
      if (on) for (const j in LIM) { const d = (a.q[j] * 180) / Math.PI; if (!(d >= LIM[j][0] - 6 && d <= LIM[j][1] + 6)) out = `${j} ${d.toFixed(0)} at ${t.toFixed(2)}`; }
      high = Math.max(high, o.rig.muzzle[2]);
      least = Math.min(least, o.rig.muzzle[2]);
    }
    ok(!out, 'gimbal: his joints stay inside their limits while he calls ' + out);
    ok(high > 300 && least > 20, `gimbal: he reaches up high and never into the street (${least.toFixed(0)} to ${high.toFixed(0)})`);
  }

  /* what is shown when */
  const m = { loop: [1, 3], go: .5 };
  ok(Channel.at(m, .4, 5)[1] === .4 && Math.abs(Channel.at(m, 3.5, 2)[1] - 1.5) < 1e-9, 'gets into it once, then goes round');
  ok(Channel.at(m, 3.5, .2)[0] === 'channelup', 'jumps just before the end');
  if (bad) process.exit(1);
  console.log('ok: everybody has something to do while they channel');
})();
