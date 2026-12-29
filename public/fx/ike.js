'use strict';
/* Ike: steel shings on his stabs, katana cuts, blood and dash dust, the red X of his mark and its pop, the sneak glint on his Q, the slashes round a marked champion's feet and the curve behind them (footSigns in blades.js), its crit, and his heart rip.
   The metal, the blood and the dust are shaders (blade.js, called through blades.js). The X, the marker, the rings and the heart are flat shapes made in here. Every number and color is in the Effects tab under Ike.
   His katana is part of his model (the sheath hides during E's attacks, see hide in his look). ike(e) takes his show events and returns true when it drew them, so the flat mark on the street is left out.
   Drawing only. world.js makes this once and gives it env */
(window.Effects ||= {}).ike = env => {
const { shape, INK, faceOf, fx, set, sheet, addMesh, glow, softGlow, FACE, hex, fly, clamp, rnd, starOf, shing, star, cut, slivers, speed, blood: spill, dashDust, smokePuff, footSigns, bladeLook, R } = env;

fx('Ike: stabs and slashes', [['ik.stabLen', 'Shing length', 225, 0, 500, 5, ' units'], ['ik.stabW', 'Shing width', 21, 1, 60, .5, ' units'], ['ik.stabLife', 'Shing stays', .26, .03, 1, .01, ' s'], ['ik.z', 'Height of the shings and cuts', 100, 0, 250, 1, ' units'],
  ['ik.slashR', 'Katana cut size', 185, 0, 400, 1, ' units'], ['ik.slashArc', 'How far round the cut goes', 215, 30, 300, 5, ' degrees'], ['ik.slashThick', 'Cut thickness', 0.42, .02, .8, .01, ' x'], ['ik.slashTilt', 'Cut tilt', 28, 0, 80, 1, ' degrees'], ['ik.slashLife', 'Cut stays', .3, .03, 1, .01, ' s'],
  ['ik.glowS', 'Glow round the metal', 0.3, 0, 3, .05, ' x'], ['ik.bloom', 'Glow of the hottest spots', .12, 0, 1.5, .01, ' x'], ['ik.twinkle', 'Star at the tip', 24, 0, 200, 1, ' units'], ['ik.sparks', 'Splinters of light on a hit', 1, 0, 30, 1, ''],
  ['ik.cSteel', 'Shing edge color', '#ffffff', 0, 0, 0, 'color'], ['ik.cSteelDark', 'Shing dark edge color', '#626262', 0, 0, 0, 'color'], ['ik.cSteelGlow', 'Shing glow color', '#ff1c38', 0, 0, 0, 'color']]);
fx('Ike: blood', [['ik.blood', 'Drops on a stab', 3, 0, 60, 1, ''], ['ik.bloodSlash', 'Drops on a katana cut', 12, 0, 60, 1, ''], ['ik.bloodPop', 'Drops when the mark pops', 30, 0, 80, 1, ''], ['ik.bloodSize', 'Drop size', 0.8, 0, 4, .05, ' x'], ['ik.bloodFly', 'How far it flies', 0.65, 0, 4, .05, ' x'], ['ik.splat', 'Splat size', 52, 0, 200, 1, ' units'], ['ik.bloodHot', 'Glowing red bits in it', 0.2, 0, 4, .05, ' x'], ['ik.stain', 'Stains on the street stay', 3.5, 0, 15, .1, ' s'], ['ik.stainSlash', 'Stain size of a katana attack', .4, 0, 2, .05, ' x'],
  ['ik.cBlood', 'Blood color, in the middle', '#b30f26', 0, 0, 0, 'color'], ['ik.cBloodDark', 'Blood color, at the rim', '#17060b', 0, 0, 0, 'color'], ['ik.cBloodShine', 'Shine on wet blood', '#ff5a62', 0, 0, 0, 'color']]);
fx('Ike: dash dust', [['ik.dustN', 'Wedges as he pushes off', 2, 0, 30, 1, ''], ['ik.dustGap', 'One wedge or billow every', 72, 10, 200, 1, ' units'], ['ik.dustSize', 'Dust size', 100, 0, 200, 1, ' units'], ['ik.dustLife', 'Dust lasts', .55, .05, 2, .01, ' s'],
  ['ik.cDust', 'Dust color', '#efe8db', 0, 0, 0, 'color'], ['ik.cDustMid', 'Dust shade', '#c9bfb0', 0, 0, 0, 'color'], ['ik.cDustDark', 'Dust dark side', '#94897f', 0, 0, 0, 'color']]);
fx('Ike: mark and pop', [['ik.markSize', 'Red X over a full mark', 46, 0, 200, 1, ' units'], ['ik.markZ', 'Its height', 215, 0, 400, 1, ' units'], ['ik.markLife', 'It pops up for', .55, .05, 2, .01, ' s'], ['ik.popLen', 'Pop: X cut length', 465, 0, 600, 5, ' units'], ['ik.popW', 'Pop: X cut width', 28, 1, 80, .5, ' units'],
  ['ik.popLife', 'Pop: X cut stays', .3, .05, 1.5, .01, ' s'], ['ik.popRing', 'Pop: red ring size', 140, 0, 400, 1, ' units'], ['ik.cMark', 'Mark color', '#ff2a4a', 0, 0, 0, 'color'], ['ik.cMarkDark', 'Mark outline color', '#2a0710', 0, 0, 0, 'color']]);
fx('Ike: marks on the target', [['ik.slashSize', 'Size of the three slashes', 0.55, 0, 2, .05, ' x'], ['ik.backSize', 'Size of the curve on their back', .74, 0, 2, .05, ' x'], ['ik.markGlint', 'Glint as a slash is added', 16, 0, 150, 1, ' units'], ['ik.markFade', 'They fade away in', .2, .02, 1.5, .01, ' s']]);
fx('Ike: switchblade Q', [['ik.qGlint', 'Glints on the blade while charging, a second', 0, 0, 20, .5, ''], ['ik.qLen', 'Dash shing width', 26, 0, 60, 1, ' units'], ['ik.qLife', 'Dash shing stays', .36, .05, 1.5, .01, ' s'], ['ik.qLines', 'Speed lines on the dash', 3, 0, 40, 1, '']]);
fx('Ike: turning invisible', [['ik.smokeN', 'Puffs of dark smoke', 5, 0, 30, 1, ''], ['ik.smokeSize', 'Size of a puff', 118, 10, 250, 1, ' units'], ['ik.smokeHigh', 'How far up his body', 80, 0, 250, 1, ' units'], ['ik.smokeWide', 'How far round him', 133, 0, 200, 1, ' units'], ['ik.smokeLife', 'It stays for', .7, .1, 3, .05, ' s'], ['ik.cSmoke', 'Smoke color', '#3f3850', 0, 0, 0, 'color']]);
fx('Ike: backstab W', [['ik.bsZ', 'Height of the flash', 120, 0, 300, 1, ' units'], ['ik.bsBlood', 'Blood when it is used', 22, 0, 80, 1, ''], ['ik.bsFlash', 'Flash when it is used', 1.8, 0, 6, .05, ' x'],
  ['ik.healBits', 'Red wisps when he heals', 5, 0, 40, 1, ''], ['ik.cBack', 'Marker color', '#ff2a4a', 0, 0, 0, 'color'], ['ik.cBackLight', 'Marker shine color', '#ffe0a0', 0, 0, 0, 'color']]);
fx('Ike: katana E', [['ik.drawFlash', 'Flash when he draws the katana', 70, 0, 300, 1, ' units'], ['ik.eLines', 'Speed lines on the dash', 3, 0, 40, 1, '']]);
fx('Ike: heart rip R', [['ik.rLines', 'Speed lines on the dash', 3, 0, 40, 1, ''], ['ik.ripBlood', 'Blood on the kill', 40, 0, 120, 1, ''], ['ik.ripHeart', 'Heart size', 40, 0, 150, 1, ' units'], ['ik.ripFlash', 'Flash on the kill', 3, 0, 8, .05, ' x'], ['ik.ripRing', 'Red ring on the kill', 220, 0, 600, 5, ' units'], ['ik.cHeart', 'Heart color', '#d81e3a', 0, 0, 0, 'color']]);

const IS = set('ik'), IK = { v: -1 };
const card = draw => { const P = [], Fc = [], fan = (pts, col, d) => { const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]), b = P.length; P.push(FACE(c[0], c[1], d)); for (const q of pts) P.push(FACE(q[0], q[1], d)); for (let i = 0; i < pts.length; i++) Fc.push([b, b + 1 + i, b + 1 + (i + 1) % pts.length, col]); }; draw(fan); return glow(P, Fc); };
function ikBuild() { if (IK.v === env.fxVer) return IK; if (IK.x) for (const m of [IK.redStar, IK.flash, IK.redFlash, IK.x, IK.heart, IK.redRing]) R.drop(m); IK.v = env.fxVer;
  bladeLook({ steel: IS.cSteel, deep: IS.cSteelDark, glow: IS.cSteelGlow, hot: IS.cMark, blood: IS.cBlood, bloodDark: IS.cBloodDark, bloodShine: IS.cBloodShine, dust: IS.cDust, dustMid: IS.cDustMid, dustDark: IS.cDustDark, glow1: IS.glowS, bloom: IS.bloom });
  IK.redStar = starOf(IS.cBackLight, IS.cBack); IK.flash = softGlow(hex(IS.cSteelGlow), 1.2); IK.redFlash = softGlow(hex(IS.cMark), 1.2);
  /* the red X over a full mark: two bars with a dark outline, facing the camera */
  const bar = (a, w, l) => { const c = Math.cos(a), s = Math.sin(a); return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, y]) => [x * c - y * s, x * s + y * c]); };
  IK.x = card(f => { f(bar(.785, .26, 1.08), IS.cMarkDark, 0); f(bar(-.785, .26, 1.08), IS.cMarkDark, 0); f(bar(.785, .16, .95), IS.cMark, 1); f(bar(-.785, .16, .95), IS.cMark, 1); });
  /* a heart, facing the camera, with a dark outline */
  const heart = k => Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 6.2832; return [16 * Math.sin(t) ** 3 / 17 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 * k]; });
  IK.heart = card(f => { f(heart(1.18), IS.cMarkDark, 0); f(heart(1), IS.cHeart, 1); f(heart(.38).map(([x, y]) => [x - .3, y + .25]), '#ff8a9a', 2); });
  /* a thin ring, radius 1 */
  IK.ring = (c, w) => { const v = [], n = 64, put = (x, y, k) => v.push(x, y, 0, 0, 0, c[0] * k, c[1] * k, c[2] * k, -2); for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832; for (const [ra, ka, rb, kb] of [[1 - w, 0, 1 - w * .3, 1], [1 - w * .3, 1, 1, 0]]) { put(Math.cos(a0) * ra, Math.sin(a0) * ra, ka); put(Math.cos(a0) * rb, Math.sin(a0) * rb, kb); put(Math.cos(a1) * rb, Math.sin(a1) * rb, kb); put(Math.cos(a0) * ra, Math.sin(a0) * ra, ka); put(Math.cos(a1) * rb, Math.sin(a1) * rb, kb); put(Math.cos(a1) * ra, Math.sin(a1) * ra, ka); } } return addMesh(v); };
  IK.redRing = IK.ring(hex(IS.cMark), .1);
  return IK; }

/* his flat marks (the X, the marker, flashes, rings, the heart): { x, y, z, t, life, ... } and draw(q, k) gives what to push, k from 0 to 1. Metal, blood and dust are in blades.js */
let bits = [];
env.wipe.push(() => { bits = []; }); // a new match

const add = (q, draw) => { bits.push({ t: 0, ...q, draw }); };
/* a shing of the switchblade, its tip at x, y */
const stab = (x, y, dx, dy, more = 1, tone = 0) => shing(x, y, IS.z, dx, dy, { len: IS.stabLen * more, wide: IS.stabW * more, life: IS.stabLife, star: 0, tone });
const blood = (x, y, dx, dy, n, spread = 1.4, big = 1, stay = IS.stain, mark = 1) => spill(x, y, IS.z, dx, dy, { n: Math.round(n), spread, splat: IS.splat * big, size: IS.bloodSize, far: IS.bloodFly, hot: Math.round(n * .6 * IS.bloodHot), stay: mark > 0 ? stay : 0, mark });
const chips = (x, y, dx, dy, more = 1, tone = 0) => slivers(x, y, IS.z, Math.round(IS.sparks * more), { dx, dy, spread: 2.6, tone });
const flash = (m, x, y, z, s, life = .2) => add({ x, y, z, life }, (q, k) => [{ model: m(), x: q.x, y: q.y, z: q.z, scale: s * (1 - k * .6) + .01 }]);
const ring = (m, x, y, r, time, z = 6) => add({ x, y, z, life: time }, (q, k) => [{ model: m(), x: q.x, y: q.y, z: q.z, scale: r * (1 - (1 - k) ** 2.2) + .01 }]);
let slashSide = 1;

/* his show events */
function ike(e) { ikBuild(); const u = e.u || {}, dx0 = e.dx ?? u.fx ?? 1, dy0 = e.dy ?? u.fy ?? 0, l = Math.hypot(dx0, dy0) || 1, dx = dx0 / l, dy = dy0 / l, Z = IS.z, X = e.x ?? u.x, Y = e.y ?? u.y, far = Math.hypot(X - u.x, Y - u.y) || 1, sx = (X - u.x) / far, sy = (Y - u.y) / far; // X, Y: who is hit, sx, sy: the way to them
  switch (e.s) {
    case 'ikestab': { stab(X + sx * 40, Y + sy * 40, sx, sy); blood(X, Y, sx, sy, IS.blood, 1.4, 1, 0); /* a plain attack leaves nothing on the street. A backstab or a pop it sets off brings its own blood */ chips(X, Y, sx, sy); return true; }
    case 'ikeslash': { const way = slashSide = -slashSide, r = IS.slashR; cut(X - sx * r * .7, Y - sy * r * .7, Z, sx, sy, { r, arc: IS.slashArc, tilt: IS.slashTilt * way, way, life: IS.slashLife, thick: IS.slashThick });
      star(X + sx * r * .1 - sy * way * r * .5, Y + sy * r * .1 + sx * way * r * .5, Z, IS.twinkle, .2, 0, IS.slashLife * .3); blood(X, Y, sx * .45 - sy * way, sy * .45 + sx * way, IS.bloodSlash, 1.1, 1.1, IS.stain, IS.stainSlash); chips(X, Y, -sy * way, sx * way); return true; }
    case 'ikemark': { const x = e.x ?? u.x, y = e.y ?? u.y; add({ x, y, z: IS.markZ, life: IS.markLife }, (q, k) => [{ model: ikBuild().x, x: q.x, y: q.y, z: q.z + k * 25, scale: IS.markSize * (k < .2 ? 1.35 * k / .2 : k < .3 ? 1.35 - .35 * (k - .2) / .1 : 1) * (k > .8 ? (1 - k) / .2 : 1) + .01 }]); flash(() => ikBuild().redFlash, x, y, IS.markZ, 1.1, .25); return true; }
    case 'ikepop': { for (const a of [.785, -.785]) { const c = Math.cos(a), n = Math.sin(a), ax = sx * c - sy * n, ay = sx * n + sy * c; shing(X + ax * IS.popLen / 2, Y + ay * IS.popLen / 2, Z, ax, ay, { len: IS.popLen, wide: IS.popW, life: IS.popLife, star: IS.twinkle * .8, tone: 1, wait: a < 0 ? .04 : 0 }); }
      add({ x: X, y: Y, z: IS.markZ, life: .4 }, (q, k) => [{ model: ikBuild().x, x: q.x, y: q.y, z: q.z, scale: IS.markSize * (1.3 + k * 1.2) * (1 - k) + .01 }]); flash(() => ikBuild().redFlash, X, Y, Z, 1.6, .25); ring(() => ikBuild().redRing, X, Y, IS.popRing, .3); blood(X, Y, sx, sy, IS.bloodPop, 2.4, 1.6); slivers(X, Y, Z, 4, { tone: 1, speed: 620 }); return true; }
    case 'ikeqon': return true; /* nothing shines while he sneaks */
    case 'ikeqgo': return true; /* the dust of every dash comes from his feet, in ikeing() */
    case 'ikeqhit': case 'ikeecut': stab(X + dx * 50, Y + dy * 50, dx, dy, e.s === 'ikeecut' ? 1.1 : 1); blood(X, Y, dx, dy, e.s === 'ikeecut' ? IS.bloodSlash : IS.blood + 4, 1.2, 1.1); chips(X, Y, dx, dy); return true;
    case 'ikeq': { env.slit(e, u); const L = e.r || 140; speed(X, Y, Z, dx, dy, Math.round(IS.qLines), L, L / ((u.def && u.def.kit && Cast.stabOf(u).qFast) || 1800)); return true; }
    /* the one stab where he lands */
    case 'ikeqstab': { const far = u.r + Cast.stabOf(u).qFront; shing(X + dx * (far * .75), Y + dy * (far * .75), Z, dx, dy, { len: far, wide: IS.qLen * .7, life: IS.qLife, star: IS.twinkle * 1.4 }); return true; }
    case 'ikekatana': star(u.x + dx * 25, u.y + dy * 25, 120, IS.twinkle * 1.6, .3); flash(() => ikBuild().flash, u.x, u.y, 110, IS.drawFlash / 60, .2); return true;
    case 'ikee': speed(u.x, u.y, Z - 10, dx, dy, Math.round(IS.eLines), e.r || 300, (e.r || 300) / 1500); return true;
    case 'ikewmark': flash(() => ikBuild().redFlash, X, Y, IS.bsZ, 1, .25); return true;
    case 'ikewstab': stab(X + sx * 70, Y + sy * 70, sx, sy, 1.5, 1);
      flash(() => ikBuild().redFlash, X, Y, Z, IS.bsFlash, .25); ring(() => ikBuild().redRing, X, Y, IS.popRing * .7, .25); blood(X, Y, sx, sy, IS.bsBlood, 1.6, 1.5); chips(X, Y, sx, sy, 1.6, 1); return true;
    case 'ikewheal': for (let i = 0; i < IS.healBits; i++) { const a = Math.random() * 6.2832, r = 25 + Math.random() * 35; add({ x: u.x + Math.cos(a) * r, y: u.y + Math.sin(a) * r, z: 40 + Math.random() * 60, life: .45 + Math.random() * .3, spin: Math.random() * 6 }, (q, k) => [{ model: ikBuild().redStar, x: q.x, y: q.y, z: q.z + k * 120, face: q.spin + k * 3, scale: .8 * Math.sin(Math.PI * k) + .01 }]); } return true;
    case 'ikerdash': speed(u.x, u.y, Z, dx, dy, Math.round(IS.rLines), 240, .12); return true;
    /* his R blinks: smoke where he was, and a smaller puff where he turns up. A stand in for every style, until Cameron has picked the clips */
    case 'ikeblink': vanished(u, e.x2, e.y2); smokePuff(X, Y, { n: Math.ceil(IS.smokeN / 2), size: IS.smokeSize * .7, high: IS.smokeHigh * .7, wide: IS.smokeWide * .7, life: IS.smokeLife * .7, color: IS.cSmoke }); return true;
    /* the kick off somebody (E of his second kit). A stand in, for every style */
    case 'ikekick': stab(X - dx * 10, Y - dy * 10, dx, dy, .9); ring(() => ikBuild().redRing, X, Y, IS.popRing * .7, .25); chips(X, Y, dx, dy, 1.4); return true;
    case 'ikerhit': stab(X + sx * 50, Y + sy * 50, sx, sy, 1.2); blood(X, Y, sx, sy, IS.bloodSlash, 1.4, 1.2); flash(() => ikBuild().redFlash, X, Y, Z, 1.2, .2); chips(X, Y, sx, sy, 1.4); return true;
    /* the kill: a huge red flash and ring, a burst of blood, and his heart torn out, flying back to Ike's hand and beating once */
    case 'ikerip': { const x = X, y = Y; flash(() => ikBuild().redFlash, x, y, Z, IS.ripFlash, .35); ring(() => ikBuild().redRing, x, y, IS.ripRing, .4); blood(x, y, -sx, -sy, IS.ripBlood, 2.6, 2.2); slivers(x, y, Z, 5, { tone: 1, speed: 700 });
      add({ x, y, z: Z, life: .9, hx: u.x + sx * 40, hy: u.y + sy * 40 }, (q, k) => { const m = Math.min(1, k / .3), e2 = 1 - (1 - m) ** 3, beat = 1 + .25 * Math.max(0, Math.sin((k - .3) * 22)) * (k > .3 && k < .75 ? 1 : 0); return [{ model: ikBuild().heart, x: q.x + (q.hx - q.x) * e2, y: q.y + (q.hy - q.y) * e2, z: q.z + 30 + Math.sin(m * Math.PI) * 60, scale: IS.ripHeart * (k < .1 ? k / .1 : 1) * beat * (k > .8 ? (1 - k) / .2 : 1) + .01 }]; }); return true; } }
  return false; }

/* every picture: his marks on the street round each champion who wears them, a glint on his blade while Q charges, then all the bits */
function ikeing(items, units, pos, sees) { const dt = env.FDT || 0, T = env.NOW; if (IK.v !== env.fxVer && units.some(u => u.key === 'ike')) ikBuild();
  for (const u of units) { if (u.kind !== 'champ') continue; const [x, y] = pos(u); if (sees && !sees(x, y)) continue;
    { const n = u.dead || !u.ike ? 0 : u.ike.n, f = u.dead || !u.ikW ? 0 : u.ikW.f; if (n && IK.v !== env.fxVer) ikBuild(); if (!env.off('ike', 'marks')) footSigns(env.state(u), u, x, y, { n, ready: n >= 3, f, size: IS.slashSize, back: IS.backSize, glint: IS.markGlint, fade: IS.markFade }); } if (u.dead) continue; // his hits and his backstab, on whoever wears them
    if (u.key !== 'ike') continue; const face = faceOf(u.fx, u.fy), st = env.state(u); if (!env.off('ike', 'dash dust')) dashDust(st, u, x, y, { n: IS.dustN, gap: IS.dustGap, size: IS.dustSize, life: IS.dustLife });
    if (u.ikQ > 0 && IS.qGlint > 0 && !env.off('ike', 'blade glint') && (st.glintT = (st.glintT || 0) - dt) <= 0) { st.glintT = 1 / IS.qGlint; star(x + u.fx * 40, y + u.fy * 40, 95, IS.twinkle * .7); } }
  for (const q of bits) { q.t += dt; const k = q.t / q.life; if (k >= 1) continue; for (const it of q.draw(q, k)) items.push(it); } bits = bits.filter(q => q.t < q.life);
  if (bits.length > 400) bits.splice(0, bits.length - 400); }
/* he turned invisible, seen by anyone: the smoke stays there and says nothing about where he goes */
function vanished(u, x, y) { if (u.key === 'ike' && !env.restyled('show', { u, s: 'hid', x, y })) smokePuff(x, y, { n: IS.smokeN, size: IS.smokeSize, high: IS.smokeHigh, wide: IS.smokeWide, life: IS.smokeLife, color: IS.cSmoke }); }
const ikeRoll = () => {};   /* the old bike R is gone; world.js still calls this for an ikebike shot */
return { ikeing, ike, vanished, ikeRoll }; };
