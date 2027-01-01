'use strict';
/* Crow in style 2: her basic attack. Everything flat is drawn (people/Cameron/drawn/crow.js, which says what each sheet is and which of Cameron's picked clips it follows), this file plays it at the right place.
   The empty shells are bodies in the room, made with the tools of stone.js: they tumble out of the gun, bounce, lie on the street for a moment and sink into it. How a style file works: restyle.js */
(window.Restyle ||= {})['crow-cel'] = D => {
const { env } = D, { spin, ONE } = env.stone, BLUE = '#3f8cff', WAY = 500 /* how long the drawing of the trail is */, FLASHES = ['crowfla', 'crowflb', 'crowflc'], HITS = ['crowhita', 'crowhitb'];
env.drawnFor('crow', [...FLASHES, ...HITS, 'crowbolt', 'crowtrail', 'crowsmoke', 'crowwisp'], { style: 'cel' }); env.stone.ask();
const show = (name, o) => env.drawn({ name, quick: 1, dx: 1, dy: 0, ...o }), rnd = (a, b) => a + Math.random() * (b - a), pos = t => (env.POS && env.POS(t)) || [t.x, t.y];
/* a spot on her gun, as it was in the last picture. Without one (she is not on the screen yet) about where it would be */
const gun = (u, k, dx, dy) => { const [x, y] = pos(u), s = env.ST.get(u.id), p = s && s.tips && s.tips[k]; return p && Math.hypot(p[0] - x, p[1] - y) < 220 ? p.slice() : k === 'muzzle' ? [x + dx * 105, y + dy * 105, 105] : [x + dx * 30 - dy * 8, y + dy * 30 + dx * 8, 105]; };

/* ---------- shells ---------- */
/* a tube along z: flat sides, a wider rim at its foot, a dark mouth */
const LONG = 11, TUBE = (() => { const S = [], side = (r, z0, z1, n = 8) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, c = [Math.cos(a) * r, Math.sin(a) * r], d = [Math.cos(b) * r, Math.sin(b) * r]; S.push({ P: [[...c, z0], [...d, z0], [...d, z1], [...c, z1]], n: [Math.cos(m), Math.sin(m), 0] }); } }, lid = (r, z, up, dark, n = 8) => S.push({ P: Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r, z]), n: [0, 0, up], cut: dark });
  side(4.9, -LONG, -LONG + 2.6); lid(4.9, -LONG, -1, 0); lid(4.9, -LONG + 2.6, 1, 0); side(3.9, -LONG + 2.6, LONG); lid(3.9, LONG, 1, 1); return S; })();
let shells = [], later = [], n = 0;
const wait = (t, f) => later.push({ t, f });
function eject(u, dx, dy) {
  const [x, y, z] = gun(u, 'breech', dx, dy), side = 1, back = rnd(40, 90), out = rnd(120, 170);
  /* out over her right arm, a bit back */
  const q = { x, y, z, vx: dy * out * side - dx * back, vy: -dx * out * side - dy * back, vz: rnd(330, 400), roll: rnd(15, 21), axis: [-dx, -dy, rnd(-.5, .5)], turn: spin([dx, dy, 0], 1.57), t: 0, due: 0, down: 0 }; shells.push(q); if (shells.length > 40) shells.shift();
  show('crowwisp', { x, y, z, size: .9, at: () => ({ x: q.x, y: q.y, z: q.z + 4 }) }); }
/* lying: along the street, whichever way it came down */
const flat = a => spin([-Math.sin(a), Math.cos(a), 0], 1.57);
function roll(q, dt) {
  q.t += dt;
  if (!q.down) { q.vz -= 1700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (q.z < 6 && q.vz < 0) { q.z = 6; if (q.vz < -190) { q.vz *= -.36; q.vx *= .62; q.vy *= .62; q.roll *= -.7; } else { q.down = q.t; q.z = 5; q.turn = flat(Math.atan2(q.vy, q.vx) + 1.57 + rnd(-.5, .5)); } } }
  q.due += dt; while (q.due > .04) { q.due -= .04; if (!q.down) q.turn = spin(q.axis, q.roll * .04, q.turn); } // turns 25 times a second, like the drawings
  const sink = q.down ? (q.t - q.down - 1.3) / .2 : 0; if (sink >= 1) return false;
  env.stone.put(TUBE, { x: q.x, y: q.y, z: q.z - Math.max(0, Math.ceil(sink * 4) / 4) * 11, turn: q.turn, paint: 'brass', size: 1.15 }); return true; }

return {
  shot: {
    auto(q, s) {
      if (s.big && env.crowLast) return env.crowLast.fly(q, s, gun); // the special bullet of her R draws itself (fx/crow-r.js)
      const u = s.by;
      if (!q.gun) { q.gun = u && typeof u === 'object' ? gun(u, 'muzzle', q.dx, q.dy) : [q.x, q.y, 100]; q.long = Math.max(60, s.f ? Math.hypot(pos(s.f)[0] - q.gun[0], pos(s.f)[1] - q.gun[1]) : q.far || 400);
        const [x, y, z] = q.gun; show(FLASHES[n++ % 3], { x, y, z, dx: q.dx, dy: q.dy, turn: 1, near: 50, size: .82 }); env.light({ x: x + q.dx * 30, y: y + q.dy * 30, z: 90, r: 330, color: BLUE, power: 1.3 });
        /* the smoke leans away from her, to the left or to the right */
        wait(.06, () => show('crowsmoke', { x, y, z: z - 6, dx: q.dx < 0 ? -1 : 1, size: .8, near: 20 })); if (u && typeof u === 'object') wait(.1, () => eject(u, q.dx, q.dy));
        /* the bullet, from the muzzle to wherever it is. Its tail is never longer than its way */
        q.on = true; q.end = q.gun; show('crowbolt', { x, y, z, dx: q.dx, dy: q.dy, turn: 1, near: 30, stays: () => q.on, at: () => { if (env.NOW - q.last > .05) return false; const b = D.along(q.dx, q.dy), k = D.clamp(Math.hypot(q.end[0] - x, q.end[1] - y) / 230, .25, 1); return { x: q.end[0], y: q.end[1], z: q.end[2], b: { u: b.u.map(v => v * k), v: b.v, dry: true } }; } }); }
      q.last = env.NOW; const left = s.f ? Math.hypot(pos(s.f)[0] - q.C[0], pos(s.f)[1] - q.C[1]) : 0, k = D.clamp(1 - left / q.long, 0, 1), [gx, gy, gz] = q.gun, tx = s.f ? pos(s.f)[0] : q.C[0], ty = s.f ? pos(s.f)[1] : q.C[1];
      q.end = [gx + (tx - gx) * k, gy + (ty - gy) * k, gz + (88 - gz) * k]; }
  },
  gone: {
    auto(q) { if (q.last6) return env.crowLast.gone(q); q.on = false; if (!q.gun) return; const [x, y, z] = q.gun, [X, Y, Z] = q.end, l = Math.hypot(X - x, Y - y); if (l < 60) return; const b = D.along((X - x) / l, (Y - y) / l), o = { x: (x + X) / 2, y: (y + Y) / 2, z: (z + Z) / 2, b: { u: b.u.map(v => v * l / WAY), v: b.v, dry: true } }; show('crowtrail', { ...o, at: () => o }); }
  },
  basic: {
    loose() {}, // all of it starts with the bullet, which knows where it is going
    hit(u, t, e) { if (env.crowLast && env.crowLast.takes(t)) return; const [x, y] = pos(t), [X, Y] = pos(u), l = Math.hypot(x - X, y - Y) || 1, dx = (x - X) / l, dy = (y - Y) / l, r = Math.min(t.r || 40, 60) * .4; show(HITS[n % 2], { x: x + dx * r, y: y + dy * r, z: t.kind === 'minion' ? 55 : 88, dx, dy, turn: 1, near: 130, size: (e && e.crit ? 1.3 : 1) * (t.kind === 'minion' ? .8 : 1) }); env.light({ x, y, z: 80, r: 260, color: BLUE, power: .8 }); }
  },
  step(dt) { later = later.filter(q => (q.t -= dt) > 0 || (q.f(), false)); shells = shells.filter(q => roll(q, dt)); },
  clear() { shells = []; later = []; }
}; };
