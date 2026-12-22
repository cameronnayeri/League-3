/* the resting skeleton of a finished model, the way gfx.js hands it to human.js, read without a page */
const fs = require('fs');

module.exports = f => {
  const b = fs.readFileSync(f);
  const n = b.readUInt32LE(12);
  const g = JSON.parse(b.slice(20, 20 + n));
  const h = Math.SQRT1_2;
  const joints = new Set(g.skins.flatMap(s => s.joints));

  const out = [{ name: '', parent: -1, q: [0, 0, 0, 1], t: [0, 0, 0], s: [1, 1, 1] }, { name: '', parent: 0, q: [0, h, h, 0], t: [0, 0, 0], s: [1, 1, 1] }];
  const go = (i, p) => {
    const q = g.nodes[i];
    if (q.mesh != null) return;
    out.push({
      name: q.name,
      parent: p,
      q: q.rotation || [0, 0, 0, 1],
      t: q.translation || [0, 0, 0],
      s: q.scale || [1, 1, 1],
      bone: joints.has(i)
    });
    const me = out.length - 1;
    for (const c of q.children || []) go(c, me);
  };
  for (const i of g.scenes[0].nodes) go(i, 1);
  return out;
};
