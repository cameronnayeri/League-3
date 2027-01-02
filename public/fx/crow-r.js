'use strict';
/* How Crow's R looks and sounds. What belongs in here is explained at the top of public/fx/crow-kit.js, its rules are in public/crow/r.js.
   The drawings are in people/Cameron/drawn/crowlast.js, which says which of Cameron's picked clips each one follows.
     over her head   one brass bullet for every shot left while the special one is in, and that one last: bigger and blue. For everybody
     loaded          the round itself, a body in the room, tumbles over her gun in ribbons of smoke and drops into the breech, which snaps shut
     ready           a ring with lightning slides back over the barrel (the half second of warning), then a small one stays at the muzzle.
                     With the revolver it is a plain ring that closes around the middle of the gun (Cameron: closer to her hand, no electricity)
     fired           one picture in ink, the blast, the bullet, rings on its way and what hangs in the air. fx/crow-cel.js hands the special shot over to
                     env.crowLast: fly() once a picture, gone() at its end. takes(t): this hit belongs to the special one, so no normal hit is drawn
     second roll     the one of her E that goes straight to this bullet: sparks on her, and some that stay over the street. Its dust is in crow-cel.js
     hit, kill       right through, and then they break into black plates
   Every sound is borrowed: the pump of Snorkel's gun for the clack, and her sniper */
(window.CrowFx ||= {}).r = env => {
  const { R, Geo, TX, hex, fx, set, clamp, RAD } = env;
  fx('Rook R: last bullet', [
    ['crr.size', 'Size of the bullets over her head', 40, 10, 80, 1, ' units'],
    ['crr.big', 'The special one is larger', 1.45, 1, 3, .05, ' x'],
    ['crr.gap', 'Space between them', 24, 8, 60, 1, ' units'],
    ['crr.up', 'Higher or lower', 6, -80, 120, 1, ' units'],
    ['crr.glow', 'Light of the gun while it is ready', 1, 0, 3, .1, ' x'],
    ['crr.shot', 'Size of the big shot', 1, .5, 2, .05, ' x'],
    ['crr.round', 'Size of the round she loads', 2.7, 1, 5, .1, ' x']
  ]);
  fx("Rook's spirit gun", [
    ['crs.solid', 'How solid it is', .38, 0, 1, .02, ' x'],
    ['crs.glow', 'Glow around it', 1, 0, 3, .05, ' x'],
    ['crs.wide', 'How far the glow reaches', 2.6, 0, 8, .1, ' x'],
    ['crs.light', 'Light on the street', .5, 0, 3, .05, ' x'],
    ['crs.deep', 'Color of the middle', '#1f74ff', 0, 0, 0, 'color'],
    ['crs.rim', 'Color of the edges', '#9eedff', 0, 0, 0, 'color']
  ]);
  const G = set('crs');
  const S = set('crr'), BLUE = '#3f8cff', INK = { width: 3, color: '#1c1424' }, FLAT = 52 * RAD;

  /* a bullet, one unit high and standing up, light from the top left. cols: the case and the tip, each [lit, shade] */
  const bulletOf = (body, tip) => {
    const g = Geo(), N = 10, no = [0, 0];
    const rows = [[-.5, 0], [-.5, .2], [-.43, .2], [-.43, .165], [.12, .165], [.12, .145], [.32, .11], [.45, .05], [.5, 0]];
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) {
      const at = (i, j) => { const a = i / N * Math.PI * 2; return [Math.cos(a) * rows[j][1], Math.sin(a) * rows[j][1], rows[j][0]]; };
      const m = (i + .5) / N * Math.PI * 2, col = hex((j < 4 ? body : tip)[Math.cos(m) < .35 ? 0 : 1]), a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      g.tri(a, b, c, no, no, no, col, -2); g.tri(a, c, d, no, no, no, col, -2);
    }
    return R.mesh([{ v: g.v, tex: TX.white, glow: true }]);
  };
  const BRASS = bulletOf(['#ffcf6b', '#c98a2e'], ['#e9a765', '#a8642f']), LAST = bulletOf(['#5aa0ff', '#2a62d8'], ['#eaf3ff', '#9cc4ff']);

  const P = env.paints, { spin } = env.stone, WAY = 500 /* how long the drawing of the way is */, FAR = 230 /* and the tail of the bullet */, LOAD = .56, WARN = .44;
  env.drawnFor('crow', ['crowcurl', 'crowsnap', 'crowring', 'crowhold', 'crowboom', 'crowslug', 'crowlane', 'crowhoop', 'crowpierce', 'crowfell', 'crowarc', 'crowlive', 'crowclose', 'crowband', 'crowsform', 'crowsgone']);
  const show = (name, o) => env.drawn({ name, quick: 1, dx: 1, dy: 0, ...o }), pos = u => (env.POS && env.POS(u)) || [u.x, u.y];
  const loaded = u => u.key === 'crow' && u.crL > 0 && !u.dead, next = u => loaded(u) && u.crN === 1 && !(u.crT > 0) && !(Crow.six(u) && u.crP > 0);
  /* her last quick shots before it, with the revolver: the clack is heard and the blue bullet over her head beats, but the ring is only for the special bullet itself */
  const coming = u => loaded(u) && Crow.six(u) && u.crP > 0 && u.crP <= Crow.soon(u);
  /* a spot on her gun as it was in the last picture, and the way the barrel points */
  const spot = (u, k) => { const [x, y] = pos(u), s = env.ST.get(u.id), p = s && s.tips && s.tips[Crow.six(u) ? { muzzle: 'six', breech: 'sixload' }[k] : k]; return p && Math.hypot(p[0] - x, p[1] - y) < 220 ? p.slice() : k === 'muzzle' ? [x + u.fx * 90, y + u.fy * 90, 95] : [x + u.fx * 30, y + u.fy * 30, 100]; };
  /* the middle of her revolver, where the cylinder ends. Her ring sits there */
  const middle = u => { const a = spot(u, 'breech'), b = spot(u, 'muzzle'); return a.map((v, i) => v + (b[i] - v) * .2); };
  const barrel = u => { const a = spot(u, 'breech'), b = spot(u, 'muzzle'), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return l > 20 ? [dx / l, dy / l] : [u.fx, u.fy]; };

  /* the gun made of light in her left hand: its middle, and the way it points. It is remembered for the moment it goes */
  const lights = new Map(), second = u => { const s = env.ST.get(u.id), a = s && s.tips && s.tips.sixload2, b = s && s.tips && s.tips.six2, [x, y] = pos(u); if (!a || !b || Math.hypot(b[0] - x, b[1] - y) > 220) return null; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { at: a.map((v, i) => v + (b[i] - v) * .45), way: l > 12 ? [dx / l, dy / l] : [u.fx, u.fy] }; };
  /* strands of light weave it together, and at the end it comes apart into them again */
  const comes = u => show('crowsform', { x: 0, y: 0, z: 0, turn: 1, near: 60, size: .85, at: () => { if (u.dead) return false; const q = second(u); return q && { x: q.at[0], y: q.at[1], z: q.at[2], b: TAIL(P.along(...q.way)) }; } });
  const goes = u => { const q = lights.get(u.id); lights.delete(u.id); if (!q || u.dead || env.NOW - q.t > .5) return; const [x, y, z] = q.at; show('crowsgone', { x, y, z, dx: q.way[0], dy: q.way[1], turn: 1, near: 60, size: .85 }); env.light({ x, y, z, r: 260, color: BLUE, power: 1.2 }); };

  /* the round: a case of brass and a blue bullet in it, both along z, with flat sides */
  const ROUND = (() => { const N = 8, body = rows => { const S = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, m = (a + b) / 2, [z0, r0] = rows[j], [z1, r1] = rows[j + 1], l = Math.hypot(z1 - z0, r0 - r1) || 1; S.push({ P: [[Math.cos(a) * r0, Math.sin(a) * r0, z0], [Math.cos(b) * r0, Math.sin(b) * r0, z0], [Math.cos(b) * r1, Math.sin(b) * r1, z1], [Math.cos(a) * r1, Math.sin(a) * r1, z1]], n: [Math.cos(m) * (z1 - z0) / l, Math.sin(m) * (z1 - z0) / l, (r0 - r1) / l] }); } return S; };
    return [body([[-13, .2], [-13, 5], [-10.4, 5], [-10.4, 4.1], [4, 4.1], [6, 3.3]]), body([[5.6, 3.1], [9, 2.9], [12.5, 1.8], [15, .2]])]; })();

  let since = new Map(); // when her gun began to glow
  let rounds = [], later = [], holds = new Map(), aimed = new Map(), last = new Map();
  env.wipe.push(() => { rounds = []; later = []; for (const m of [since, holds, aimed, last, lights]) m.clear(); });
  const wait = (t, f) => later.push({ t: env.NOW + t, f });

  /* ---------- the special bullet on its way ---------- */
  const TAIL = o => ({ u: o.u, v: o.v, dry: true });
  env.crowLast = {
    takes: t => env.NOW - (aimed.get(t.id) ?? -9) < .2,
    fly(q, s, gun) {
      const u = s.by, k = S.shot, to = s.f ? pos(s.f) : q.C;
      if (!q.last6) {
        q.last6 = true; q.gun = u && typeof u === 'object' ? gun(u, 'muzzle', q.dx, q.dy) : [q.x, q.y, 100]; q.long = Math.max(60, Math.hypot(to[0] - q.gun[0], to[1] - q.gun[1])); q.end = q.gun; q.on = true; q.hoops = [[.2, .62], [.47, 1], [.74, .5]];
        const [x, y, z] = q.gun;
        show('crowboom', { x, y, z, dx: q.dx, dy: q.dy, turn: 1, near: 60, size: k });
        env.light({ x: x + q.dx * 40, y: y + q.dy * 40, z: 100, r: 620, color: BLUE, power: 2.6 });
        show('crowslug', { x, y, z, dx: q.dx, dy: q.dy, turn: 1, near: 40, stays: () => q.on, at: () => { if (env.NOW - q.last > .05) return false; const b = P.along(q.dx, q.dy), m = clamp(Math.hypot(q.end[0] - x, q.end[1] - y) / FAR, .3, 1); return { x: q.end[0], y: q.end[1], z: q.end[2], size: k, b: TAIL({ u: b.u.map(v => v * m), v: b.v }) }; } });
      }
      q.last = env.NOW; if (s.f) aimed.set(s.f.id, env.NOW);
      const left = s.f ? Math.hypot(to[0] - q.C[0], to[1] - q.C[1]) : 0, m = clamp(1 - left / q.long, 0, 1), [gx, gy, gz] = q.gun;
      q.end = [gx + (to[0] - gx) * m, gy + (to[1] - gy) * m, gz + (88 - gz) * m];
      env.light({ x: q.end[0], y: q.end[1], z: 90, r: 380, color: BLUE, power: 1.6 });
      while (q.hoops.length && m >= q.hoops[0][0]) { const [at, size] = q.hoops.shift(); show('crowhoop', { x: gx + (to[0] - gx) * at, y: gy + (to[1] - gy) * at, z: gz + (88 - gz) * at, dx: q.dx, dy: q.dy, turn: 1, near: 30, size: size * k }); }
    },
    gone(q) { q.on = false; const [x, y, z] = q.gun, [X, Y, Z] = q.end, l = Math.hypot(X - x, Y - y); if (l < 80) return; const b = P.along((X - x) / l, (Y - y) / l), o = { x: (x + X) / 2, y: (y + Y) / 2, z: (z + Z) / 2, b: TAIL({ u: b.u.map(v => v * l / WAY), v: b.v }) }; show('crowlane', { ...o, near: 20, at: () => o }); }
  };

  /* ---------- the round drops into the gun ---------- */
  function load(u) {
    const q = { u, t: 0, at: null }; rounds.push(q);
    const left = barrel(u)[0] < 0 ? 1 : -1;
    wait(.06, () => show('crowcurl', { dx: -left, near: 30, size: 1.25, x: 0, y: 0, z: 0, at: () => q.at ? { x: q.at[0], y: q.at[1], z: q.at[2] } : null }));
  }
  function tumble(q, dt) {
    q.t += dt; const u = q.u, k = clamp(q.t / LOAD, 0, 1); if (u.dead) return false;
    const [x, y, z] = spot(u, 'breech'), [dx, dy] = barrel(u), back = 1 - k;
    /* up out of her hand, over the gun and down into it. It hangs at the top */
    q.at = [x - dx * 34 * back, y - dy * 34 * back, z + 138 * Math.sin(Math.PI * (.22 + .78 * k)) + 2];
    if (k >= 1) { if (!q.done) { q.done = true; const s = { x, y, z: z + 4 }; show('crowsnap', { ...s, dx, dy, turn: 1, near: 60, size: .9 }); env.light({ x, y, z: 100, r: 300, color: BLUE, power: 1.6 }); } return q.t < LOAD + .7; /* the ribbons are still there */ }
    const step = Math.floor(q.t * 25) / 25 / LOAD, turn = spin([-dy, dx, 0], 1.57 - (1 - Math.min(1, step * 1.08)) * 7.4);
    for (const [i, b] of ROUND.entries()) env.stone.put(b, { x: q.at[0], y: q.at[1], z: q.at[2], turn, paint: i ? 'lead' : 'brass', size: S.round });
    return true;
  }
  /* the ring in front of the muzzle, back over the barrel and past her hand */
  function warn(u) { const t0 = env.NOW;
    /* the revolver: only a ring, without lightning. It closes around the middle of the gun and stays there */
    if (Crow.six(u)) return void show('crowclose', { x: 0, y: 0, z: 0, turn: 1, near: 50, at: () => { if (!next(u)) return false; const [x, y, z] = middle(u); return { x, y, z, b: TAIL(P.along(...barrel(u))) }; } });
    show('crowring', { x: 0, y: 0, z: 0, turn: 1, near: 60, at: () => { if (u.dead) return false; const k = clamp((env.NOW - t0) / WARN, 0, 1), [x, y, z] = spot(u, 'muzzle'), [dx, dy] = barrel(u), go = 74 - 176 * k * k; return { x: x + dx * go, y: y + dy * go, z, b: TAIL(P.along(dx, dy)) }; } }); }
  function hold(u) { const q = { last: env.NOW }; holds.set(u.id, q); show(Crow.six(u) ? 'crowband' : 'crowhold', { x: 0, y: 0, z: 0, turn: 1, near: 50, stays: () => next(u), at: () => { q.last = env.NOW; if (!next(u)) return false; const [dx, dy] = barrel(u); if (Crow.six(u)) { const [x, y, z] = middle(u); return { x, y, z, b: TAIL(P.along(dx, dy)) }; } const [x, y, z] = spot(u, 'muzzle'); return { x: x + dx * 8, y: y + dy * 8, z, b: TAIL(P.along(dx, dy)) }; } }); }

  /* two drawings and one light, nothing else, so it costs next to nothing */
  function sparks(u, e) {
    const l = Math.hypot(e.dx, e.dy) || 1, dx = e.dx / l, dy = e.dy / l, d = e.d || .35, [x, y] = pos(u), far = clamp((e.r || 300) / 300, .35, 1.2), t0 = env.NOW;
    show('crowarc', { x, y, z: 62, dx, dy, turn: 1, near: 110, size: 1.15, at: () => { if (u.dead) return false; const [X, Y] = pos(u); if (env.NOW - t0 < d) env.light({ x: X, y: Y, z: 70, r: 260, color: BLUE, power: 1.1 }); return { x: X, y: Y, z: 62 }; } });
    wait(d * .45, () => show('crowlive', { x: x + dx * 110 * far, y: y + dy * 110 * far, z: 30, dx, dy, turn: 1, near: 10, size: far * 1.15 }));
  }

  return {
    react(e) {
      if (e.s === 'croweroll' && e.n === 2) sparks(e.u, e);
      const u = e.u;
      if (e.s === 'crowload6') load(u);
      /* the new R: both revolvers snap up ready, with the light of her breech (crowsnap) at each */
      if (e.s === 'crowtwo') wait(.05, () => comes(u));
      if (e.s === 'crowtwo') for (const [n, t] of [['sixload', .2], ['sixload2', .27]]) wait(t, () => {
        if (u.dead) return;
        const s = env.ST.get(u.id), p = s && s.tips && s.tips[n], [x, y, z] = p || spot(u, 'breech');
        show('crowsnap', { x, y, z: z + 4, dx: u.fx, dy: u.fy, turn: 1, near: 60, size: .8 }); env.light({ x, y, z: 100, r: 280, color: BLUE, power: 1.5 });
      });
      if (e.s === 'crowcock' && !coming(u)) { since.set(u.id, env.NOW); warn(u); }
      if (e.s === 'crowlasthit') {
        const [x, y] = pos(u), l = Math.hypot(e.x - x, e.y - y) || 1;
        show('crowpierce', { x: e.x, y: e.y, z: 88, dx: (e.x - x) / l, dy: (e.y - y) / l, turn: 1, near: 130, size: S.shot });
        env.light({ x: e.x, y: e.y, z: 90, r: 480, color: BLUE, power: 2.2 }); last.set(u.id, { x: e.x, y: e.y });
      }
      if (e.s === 'crowagain') {
        const at = last.get(u.id) || (e.x != null && e);
        /* the hole first, then they fall apart */
        if (at) wait(.1, () => { show('crowfell', { x: at.x, y: at.y, z: 84, near: 150, size: 1.1 * S.shot }); env.light({ x: at.x, y: at.y, z: 100, r: 520, color: '#9cc8ff', power: 2 }); });
        /* R and E are back: her gun snaps shut once more */
        wait(.42, () => { if (u.dead) return; const [x, y, z] = spot(u, 'breech'), [dx, dy] = barrel(u); show('crowsnap', { x, y, z: z + 4, dx, dy, turn: 1, near: 60, size: 1.1 }); });
      }
    },
    tick(items, dt, o) {
      const now = env.NOW, L = R.spirit;
      L.uSolid.value = G.solid; L.uGlow.value = G.glow; L.uWide.value = G.wide; L.uDeep.value = hex(G.deep); L.uRim.value = hex(G.rim);
      later = later.filter(q => now < q.t || (q.f(), false));
      rounds = rounds.filter(q => tumble(q, dt));
      for (const u of o.units) {
        if (u.key === 'crow') { if (Crow.two(u) && !u.dead) { const q = second(u); if (q) lights.set(u.id, { ...q, t: now }); } else if (lights.has(u.id)) goes(u); }
        const s = u.key === 'crow' && Crow.two(u) && !u.dead && G.light > 0 && env.ST.get(u.id), tip = s && s.drawn && items.includes(s.drawn) && s.tips && s.tips.sixload2;
        if (tip) env.light({ x: tip[0], y: tip[1], z: tip[2], r: 170, color: G.deep, power: G.light * (.9 + .1 * Math.sin(now * 5)) });
        if (!loaded(u)) { since.delete(u.id); holds.delete(u.id); continue; }
        const [x, y] = o.pos(u);
        if (!o.sees(x, y)) continue;
        const ready = next(u), n = u.crT > 0 ? 1 : Math.max(1, u.crN), size = S.size, gap = S.gap, big = S.big, at = o.mount(u, x, y, size * big / 2 + S.up, 26);
        if (ready && !since.has(u.id)) { since.set(u.id, now); if (Crow.six(u)) warn(u); } // right after her quick shots: the ring closes while she spins the gun
        if (!ready) { since.delete(u.id); holds.delete(u.id); }
        const t = ready ? now - since.get(u.id) : 0, soon = coming(u), beat = soon ? 1.12 + .1 * Math.sin(now * 12) : ready ? 1 + .35 * Math.exp(-t * 7) + .1 * Math.sin(t * 12) : 1;
        /* the special one is the last on the right, they go from the left */
        for (let i = 0; i < n; i++) {
          const last = i === n - 1;
          items.push({ model: last ? LAST : BRASS, x: at.x + (i - (n - 1) / 2) * gap + (last && n > 1 ? gap * .25 : 0), y: at.y, z: at.z, face: 0, scale: size * (last ? big * beat : 1), lean: [0, 1, FLAT], ink: INK });
        }
        if (!ready) continue;
        /* after the warning a small ring stays at the muzzle. It starts again when it was lost, for example in the fog */
        const q = holds.get(u.id); if (t > WARN - .06 && (!q || now - q.last > .3)) hold(u);
        const [X, Y] = Crow.six(u) ? middle(u) : spot(u, 'muzzle'); env.light({ x: X, y: Y, z: 90, r: 300, color: BLUE, power: S.glow * (1.1 + 1.3 * Math.exp(-t * 6) + .2 * Math.sin(Math.floor(now * 25) * 2.4)) });
      }
    }
  };
};
