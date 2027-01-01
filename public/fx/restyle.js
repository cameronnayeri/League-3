'use strict';
/* The switch between three looks for every ability: Current, Style 2 (cel, Arcane made in code) and Style 5 (laser, like Servo).
   It is in the testing tools under Practice, and in the Workshop. Only the look, only on this computer, for every champion on the screen.

   Each champion has one file for each style, public/fx/<champion>-cel.js and public/fx/<champion>-laser.js. What such a file does not draw yet is drawn the
   current way, so a half finished champion never has holes. A file says what it draws like this:

     (window.Restyle ||= {})['clobber-cel'] = D => ({
       show:   { slam(e, u) { ... } },          an ability event (every show(u, 'slam', ...) in champs.js). e has what the kit sent: x, y, dx, dy, r, deg, t ...
       basic:  { loose(u), hit(u, t, e) },      a basic attack leaves (ranged only), and lands on t. e.crit: a critical hit
       shot:   { auto(q, s) { ... } },          something that flies, once a picture. q is a cast that moves along: q.C where it is now, q.t its age, q.went how far, q.b its direction
       gone:   { auto(q, s) { ... } },          the same shot has just ended, by hitting or not
       zone:   { ember(q, z) { ... } },         a zone on the street, once a picture. q.k runs from 0 to 1, q.left are the seconds left, q.r its size. A zone without a name is called plain
       body(u, x, y, dt, m) { ... },            once a picture for every one of this champion on the screen: passives, charges, trails, whatever stays with them. m is an empty object to keep things in
       on(t, x, y, dt, m) { ... },              once a picture for everybody on the screen, minions too: marks and burns that this champion leaves on others
       step(dt, items) { ... }, clear() { ... },       once a picture, and when a match starts over
       off:    ['aura', 'fists'],               pieces of the current look that run by themselves and have to stop, see off() below
     });
     D is everything in paints.js, and from here play(), env and like (the effects of the style test: D.like.cel.slam.hit(q, t)). A handler that returns false lets the current look draw it after all.

   restyled(what, e, more)   true: a style has drawn this, so the current look must not
   off(champion, name)       true: this piece of the current look is replaced. Ask it before drawing something that no event starts */
(window.Effects ||= {}).restyle = env => {
const P = env.paints, { clamp } = env, MODES = ['now', 'cel', 'laser'], NAMES = ['Current', 'Style 2', 'Style 5'];
env.fx('Styles', [['style.look', 'Every ability drawn in', 0, 0, 2, 1, NAMES]]);
const mode = () => MODES[window.FX.get('style.look')] || 'now';

/* ---------- drawings that run by themselves ---------- */
let runs = [];
/* play({ x, y, dx, dy, far, reach, area ... }, life, (q, t, k) => { ... }, { color: 'ember', under: true, wait: .1 })
   draws for life seconds. t: seconds since the start, k: from 0 to 1. under: beneath everybody who stands there. follow: a champion it stays with. Returning false ends it early */
function play(o, life, draw, { color = 'blue', under = false, wait = 0, follow = null } = {}) { const q = o && o.b && o.once ? o : P.cast(o || {}); if (runs.length > 260) runs.shift(); runs.push({ q, life, draw, color, under, wait, follow, t: 0 }); return q; }
function run(r, dt) {
  if ((r.t += dt) < r.wait) return true;
  const t = r.t - r.wait, q = r.q; if (t >= r.life) return false;
  if (r.follow && env.POS && !r.follow.dead) { const [x, y] = env.POS(r.follow), mx = x - q.x, my = y - q.y; if (mx || my) { q.x = x; q.y = y; q.ix += mx; q.iy += my; q.ex += mx; q.ey += my; for (const c of [q.M, q.S, q.C, q.E]) { c[0] += mx; c[1] += my; } } }
  q.t = t; P.use(r.color); const f = () => r.draw(q, t, t / r.life); return (r.under ? P.under(f) : f()) !== false; }

const D = Object.create(Object.defineProperties({}, Object.getOwnPropertyDescriptors(P)), { env: { value: env }, play: { value: play }, like: { value: env.styleTest.like } });
/* the file of one champion in the style that is on, or null */
const made = {};
function part(key, m = mode()) { if (m === 'now' || !key) return null; const id = key + '-' + m; if (id in made) return made[id]; const f = (window.Restyle || {})[id]; return (made[id] = f ? f(D) : null); }
const keyOf = u => u && (u.key || (env.unitOf && env.unitOf(u) || {}).key);
/* a drawing with a mistake in it must never stop the game: it is told once, and the current look takes over.
   Only a step is tried again in the next picture: everything a champion has out there hangs on it, and nothing takes over from it */
const broken = new Set();
function draw(id, f, ...a) { const step = id.endsWith(' step'); if (!f || broken.has(id) && !step) return false; if (!P.kit()) return false; try { P.use('blue'); return f(...a) !== false; } catch (e) { if (!broken.has(id)) console.error('Style ' + mode() + ', ' + id + ': ' + (e.stack || e)); broken.add(id); return false; } }

/* ---------- shots and zones: a cast that is kept as long as they live ---------- */
let shots = new Map(), zones = new Map(), units = new Map(), stamp = 0;
function flying(s, { dx, dy, al = 1 }) { let q = shots.get(s); const lead = s.v && !s.buf ? s.v / 60 * (al - 1) : 0, x = s.x + dx * lead, y = s.y + dy * lead;
  if (!q) { q = P.cast({ x, y, dx, dy, far: s.f ? Math.hypot(s.f.x - x, s.f.y - y) : s.len || 0 }); q.u = s.by || null; shots.set(s, q); }
  const l = Math.hypot(dx, dy) || 1; if (Math.abs(dx / l - q.dx) + Math.abs(dy / l - q.dy) > .002) { q.dx = dx / l; q.dy = dy / l; q.b = P.along(q.dx, q.dy); q.w = P.longer(q.b, q.dy); q.f = { u: [q.dx, q.dy, 0], v: [-q.dy, q.dx, 0] }; }
  q.t += env.FDT || 0; q.went = Math.hypot(x - q.x, y - q.y); q.C = [x, y, q.z]; q.seen = stamp; return q; }
function lying(z) { let q = zones.get(z); if (!q) zones.set(z, q = P.cast({ x: z.fx ?? z.x, y: z.fy ?? z.y, dx: z.x - (z.fx ?? z.x), dy: z.y - (z.fy ?? z.y), far: Math.hypot(z.x - (z.fx ?? z.x), z.y - (z.fy ?? z.y)) }));
  Object.assign(q, { ix: z.x, iy: z.y, ex: z.x, ey: z.y, r: z.r, area: z.r, t: z.t, k: clamp(z.t / z.d, 0, 1), left: Math.max(0, z.d - z.t), team: z.team, seen: stamp }); q.E = [z.x, z.y, q.z]; return q; }
const mem = (id, u) => { const k = mode() + ' ' + id + ' ' + u.id; let m = units.get(k); if (!m) units.set(k, m = {}); m.seen = stamp; return m; };

/* ---------- what the game asks ---------- */
const ZONES = {}; // which champion a named zone belongs to, learned from who made it
/* whoever threw it may stand where this page cannot see them. Then its name says whose it is: the champion in the match whose file draws one like it */
const byName = (what, name) => { if (!name || name === 'auto') return null; const end = '-' + mode(), id = Object.keys(made).find(id => id.endsWith(end) && made[id] && made[id][what] && made[id][what][name]); return id ? id.slice(0, -end.length) : null; };
function ownerOf(z) { const k = keyOf(z.own != null && typeof z.own !== 'object' ? env.unitOf(z.own) : z.own); if (k && z.k) ZONES[z.k] = k; return k || ZONES[z.k] || byName('zone', z.k); }
function restyled(what, e, more = {}) {
  if (mode() === 'now') return false;
  if (what === 'show') { const k = keyOf(e.u), p = part(k); return !!p && draw(k + ' ' + e.s, p.show && p.show[e.s], e, e.u); }
  if (what === 'loose' || what === 'hit') { const k = keyOf(e.u), p = part(k), f = p && p.basic && p.basic[what]; return !!f && draw(k + ' basic ' + what, f, e.u, e.t || e, e); }
  if (what === 'wall') { const p = part('clobber'); return !!p && draw('clobber wall', p.show && p.show.wall, e, e.u); }
  if (what === 'summon') { const p = part('spells'); return !!p && draw('spells ' + e.k + (e.s || ''), p.show && p.show[e.k === 'summon' ? e.s : e.k], e, e.u); }
  if (what === 'shot') { const k = e.key || keyOf(e.by) || byName('shot', e.k), p = part(k), f = p && p.shot && p.shot[e.k]; if (!f) return false; const q = flying(e, more); q.key = k; return draw(k + ' shot ' + e.k, f, q, e); }
  if (what === 'zone' || what === 'ground') { const k = e.k === 'tp' ? 'spells' : ownerOf(e), p = part(k), id = k + ' zone ' + (e.k || 'plain'), f = p && p.zone && p.zone[e.k || 'plain']; if (!f || broken.has(id)) return false;
    /* it is asked twice a picture: for the marks on the street, and for what stands on it. It is drawn the first time */
    const q = lying(e); if (q.drawn === stamp) return q.took; q.drawn = stamp; return (q.took = draw(id, f, q, e)); }
  return false; }
const off = (key, name) => { const p = part(key); return !!(p && p.off && p.off.includes(name)); };
/* Homeguard (u.hg), the same in both styles: a few thin dashes of air hang where they ran and only get thinner there, all along the way they went,
   one long, the others much shorter. Fewer and thinner the less of it is left. After two of Cameron's picks: the dashes round the meteor in
   One Piece 1055 (sakugabooru 223783) and the cut that thins where it hangs in Gurren Lagann 3 (62529) */
const DASHES = [[28, 20, 84, 7.5], [-26, 34, 26, 4], [-38, 12, 46, 5.5], [12, 58, 20, 3.4], [40, 40, 34, 4.4]], HANG = .42; // to the side, height, half its length, half its width
const AIR = { DEEP: '#7fb9d8', LIT: '#c9ecf8', CORE: '#ffffff' };
let aired = false;
function guarded(u, x, y, dt, m) {
  const H = m.dashes ||= [], n = env.NOW, l = m.last, k = Math.min(1, (u.hg || 0) / 4); m.last = [x, y];
  while (H.length && !(n - H[0].t < HANG && n >= H[0].t)) H.shift();
  if (l && dt > 0) { const s = Math.hypot(x - l[0], y - l[1]); if (s > 220) H.length = 0; else if (k > 0 && s > .5 && (m.gone = (m.gone || 0) + s) > 46 + 50 * (1 - k)) { m.gone = 0; const i = m.i = (m.i || 0) + 1, [o, z, half, w] = DASHES[i % DASHES.length], dx = (x - l[0]) / s, dy = (y - l[1]) / s; H.push({ x: x - dy * o - dx * (half + 20), y: y + dx * o - dy * (half + 20), z, dx, dy, half, w: w * (.45 + .55 * k), t: n, lit: i % DASHES.length === 0 }); } }
  if (!H.length) return;
  if (!aired) aired = !!P.palette('homeguard', AIR);
  const C = P.use('homeguard');
  P.under(() => { for (const h of H) { const a = (n - h.t) / HANG, w = h.w * (1 - a) ** .8 * Math.min(1, a * 8 + .3), L = h.half, at = (f, q) => [h.dx * L * f, h.dy * L * f, w * q, w * q]; P.kit().top.strip(h.lit ? 3 : 2, [h.x, h.y, h.z], P.GROUND, [at(-1, 0), at(-.3, .6), at(.35, 1), at(1, 0)], h.lit ? C.CORE : C.LIT, .8); } });
}
/* world.js, once a picture for everybody on the screen */
function restyling(u, x, y, dt) { const m = mode(); if (m === 'now' || u.dead || u.kind === 'building') return;
  if (u.kind === 'champ') { const p = part(u.key, m); if (p && p.body) draw(u.key + ' body', p.body, u, x, y, dt, mem(u.key + ' body', u)); const s = part('spells', m); if (s && s.body) draw('spells body', s.body, u, x, y, dt, mem('spells body', u)); if (!u.dummy || u.hg > 0) draw('homeguard', guarded, u, x, y, dt, mem('homeguard', u)); }
  for (const id in window.Restyle || {}) { if (!id.endsWith('-' + m)) continue; const k = id.slice(0, -m.length - 1), p = part(k, m); if (p && p.on) draw(k + ' on', p.on, u, x, y, dt, mem(k + ' on', u)); } }
/* these champions are in the match: the files of the style that is on say which drawings they need (drawnFor) */
function styleHere(keys) { const m = mode(); if (m !== 'now' && P.kit()) { for (const k of keys) part(k, m); part('spells', m); } }
let was = 'now';
/* world.js, once a picture after shots, zones and the style test */
function restyleStep(dt, items) {
  const m = mode(); if (m !== was) { was = m; runs = []; shots.clear(); zones.clear(); units.clear(); }
  if (m !== 'now') {
    P.kit(); for (const id in made) if (made[id] && made[id].step && id.endsWith('-' + m)) draw(id + ' step', made[id].step, dt, items);
    if (env.stone) draw('stone step', () => env.stone.draw(dt, items)); // once for everybody who uses it: it is one drawing
    for (const [s, q] of shots) if (q.seen !== stamp) { shots.delete(s); const p = part(q.key), f = p && p.gone && p.gone[s.k]; if (f) draw(q.key + ' gone ' + s.k, f, q, s); }
    for (const [z, q] of zones) if (q.seen !== stamp) zones.delete(z);
    for (const [k, q] of units) if (q.seen !== stamp) units.delete(k); }
  runs = runs.filter(r => { try { return run(r, dt); } catch (e) { console.error('Style ' + m + ': ' + (e.stack || e)); return false; } });
  P.finish(items); stamp++; }
const wipe = () => { runs = []; shots.clear(); zones.clear(); units.clear(); for (const id in made) if (made[id] && made[id].clear) made[id].clear(); }; env.wipe.push(wipe);

return { paintTools: D, styleHere, restyled, off, restyling, restyleStep, styleSwitch: { solid: P.solid, MODES, NAMES, mode, broken, get i() { return window.FX.get('style.look'); }, set i(v) { window.FX.set('style.look', v); }, set(i) { window.FX.set('style.look', i); }, has: (key, m) => !!part(key, m), wipe } }; };
