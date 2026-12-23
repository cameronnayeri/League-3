const { M, MAPS, ok } = require('./lib.js');
let bad = 0,
  n = 0;
for (const k of ['city']) {
  for (const gap of [0,300,700,1400,2500,5000]) {
    for (const seed of [MAPS[k].seed, 3, 77]) {
      const d = M.cleanMap({ ...MAPS[k], gap, seed });
      const w = M.World(d);
      n++;
      const r = w.map.gen.raw;
      const walk = w.nav.walkable;
      // flood from the blue base
      const N = w.map.nav;
      const start = w.map.pad0;
      const id = (x, y) => Math.floor((y - N.oy) / N.D) * N.W + Math.floor((x - N.ox) / N.D);
      const seen = new Uint8Array(N.W * N.H);
      const q = [id(start.x, start.y)];
      while (q.length) {
        const c = q.pop();
        if (seen[c] || N.clr[c] < 60 || N.block[c]) continue;
        seen[c] = 1;
        q.push(c + 1, c - 1, c + N.W, c - N.W);
      }

      const lost = w.camps.filter(c => !seen[id(c.x, c.y)]).length;
      const sym = w.map.walls.flat().length;
      let uneven = 0;
      for (let i = 0; i < 400; i++) {
        const x = (Math.random() - .5) * 8000;
        const y = (Math.random() - .5) * 3400;
        const a = r.sym
          .map(g => {
            const u = w.map.gen.un({x,y});
            return w.map.gen.T({ x: u.x * g[0], y: u.y * g[1] });
          })
          .map(v => walk(v.x, v.y));
        if (new Set(a).size > 1) uneven++;
      }

      if (lost || !w.joined() || uneven > 36 || !seen[id(w.map.pad1.x, w.map.pad1.y)]) {
        bad++;
        console.log(
          'BAD',
          k,
          'gap',
          gap,
          'seed',
          seed,
          'camps cut off',
          lost,
          'lanes',
          w.joined(),
          'uneven spots',
          uneven
        );
      }
    }
  }
}
ok(n + ' maps: every camp and both bases can be reached, both sides alike', !bad, bad, 'bad');
