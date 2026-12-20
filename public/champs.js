'use strict';
/* The cast. Every champion in this file is one block: who they are, their numbers, and what the keys do.
   The engine turns a block into a playable champion, the ability cards, the sliders and the bot.

     stats   health, damage and so on. G on the end means added per level
     cd      seconds, by rank
     dmg     q: ['Name on the card', [by rank], { ad: share of your damage, plus: share of your bonus damage, pct: share of max health }]
             the first letter says which ability's rank counts. Read it with dm(u, 'q')
     kit     every other number. [name on the slider, value, unit]. Read it with k(u).name
     make    gets the tools A from the engine and returns q, w, e, r and the hooks below
             tick(u) every step | power(u, t, d) changes a basic attack | landed(u, t) after one lands | hurt(u, d, src) changes damage taken
             fatal(u) return true to survive | rate(u) attacks a second | speed(u, v) | done(u) when stT runs out | note(u) text by the level
     ai      how a bot uses it: [how to aim, range, shot speed, wind up, chance]

   Own movement and drawings also run on the player's page, so they feel instant. Anything that touches
   someone else goes through A.hits, A.cone, A.line or a shot's hit, which only run on the server.
             own       letters of the abilities that start their own cooldown with A.cd(u, 'q')
             again(u, k) seconds left to press a key a second time | gap(u, k) seconds until that is allowed
             dealt(u, t, d, o) after they hurt someone | drain(u) % of damage that heals them | feast(u, t) when anything dies close by
   look    attack: the moves of their model that basic attacks take turns with. Abilities ask for a move themselves, see world.js

   47 more champions, made before the 3D models, are on the branch cameron-legacy in champs.js to champs4.js. Their rules fit this
   file. Bring one back once it has a model: copy its block, and from that branch's engine.js any rule that only it used. */
(root => {
const T = 1 / 60, LIST = {}, add = (key, o) => { LIST[key] = o; };

/* ---------- 1. the lobster who became a boxer ---------- */
add('clobber', { name: 'Clobber', role: 'Fighter. Builds a combo, ends it', hp: 660, hpG: 110, ad: 66, adG: 3.5, armor: 33, arG: 4.6, as: .7, asG: 3, ms: 340, range: 165, body: 66, regen: 5, wind: .18,
  passive: ['Combo', 'Every hit adds to his combo, up to ten. Each one makes him punch faster. The Haymaker spends it all.'], q: ['One, two, three', 'Press up to three times. The jab and the hook hit a small space right in front of him. The uppercut is wider and lifts everyone.'], w: ['Bob and weave', 'Step in a direction. Basic attacks miss him for a moment. If one does, the combo is full and Q is the uppercut at once, with the damage of the jab and the hook added. Press W again soon after for a second step.'],
  e: ['Haymaker', 'A quick short dash, then a slam in front of him. Hurts more and sends them further for every hit in the combo. Into a wall, it stuns.'], r: ['Title fight', 'A boxing ring drops on a spot close to him. Enemies who touch the ropes are thrown back in. In the ring his combo never ends.'],
  cd: { q: [9, 8.5, 8, 7.5, 7], w: [13, 12, 11, 10, 9], e: [12, 11, 10, 9, 8], r: [115, 100, 85] }, dmg: { q: ['Each punch', [40, 62, 84, 106, 128], { ad: .5 }], e: ['Haymaker', [70, 110, 150, 190, 230], { ad: .6 }], e2: ['Each hit in the combo adds', [9, 13, 17, 21, 25], { ad: .06 }], r: ['Ropes', [90, 140, 190], { ad: .3 }] },
  kit: { pUp: ['Passive each', 4, '% attack speed'], pTime: ['Combo lasts', 4, ' s'], qLen: ['Q jab and hook reach', 240, ' units'], qWide: ['Q jab and hook width', 110, ' units'], qBig: ['Q uppercut reach', 290, ' units'], qTime: ['Q time for the next', 3, ' s'], qWait: ['Q jab and hook stand still', .22, ' s'], qUp: ['Q uppercut lift', .8, ' s'], wLen: ['W step', 260, ' units'], wTime: ['W lasts', .9, ' s'], wNext: ['W time for the second', 3, ' s'], eDash: ['E dash', 240, ' units'], eWait: ['E slam after the dash', .25, ' s'], eLen: ['E slam reach', 300, ' units'], ePush: ['E push', 180, ' units'], eMore: ['E push for each hit', 32, ' units'], rLen: ['R range', 400, ' units'], rSize: ['R size', 460, ' units'], rTime: ['R lasts', 6, ' s'] },
  make: ({ k, dm, aim, cast, damage, shove, lift, cone, line, march, at, zone, zoneAt, show, move, cd, CL, dist }) => { const up = (u, n) => { u.force = Math.min(10, (u.force || 0) + n); u.forceT = k(u).pTime; }; return { own: 'qw', // st is how many punches of Q are done
    rate: u => u.as * (1 + k(u).pUp / 100 * u.force), note: u => [u.force ? `Combo ${u.force}` : '', u.st >= 2 ? 'uppercut ready' : ''].filter(Boolean).join(', '), again: (u, q) => (q === 'q' ? u.qT : q === 'w' ? u.wT : 0) || 0, gap: (u, q) => q === 'q' ? u.qG : q === 'w' ? u.wG : 0, landed(u) { up(u, 1); },
    tick(u) { if (!CL && u.st && !(u.qT > 0) && !(u.free3 > 0)) u.st = 0; if (u.free3 > 0) u.free3 -= T; if (zoneAt(u, 'ring', u.x, u.y)) u.forceT = k(u).pTime; },
    hurt(u, d, src, o) { if (!(u.stT > 0) || !src || o.spell || src.kind === 'building') return d; if (!u.dodged) { u.dodged = 1; up(u, 10); u.st = 2; u.free3 = 5; u.cd.q = 0; show(u, 'counter', { v: 'ring', r: 140, tint: '#ffd60a' }); } return 0; },
    q(u, c) { const K = k(u), a = aim(u, c), n = Math.min(2, u.st || 0), big = n === 2, wait = big ? .18 : K.qWait, hurt = big ? u.free3 > 0 ? 3.5 : 1.5 : 1; /* after a dodge the uppercut carries the jab and the hook too */ if (big) { u.st = 0; u.free3 = 0; cd(u, 'q'); } else { u.st = n + 1; u.qT = K.qTime; u.qG = .3; u.cd.q = 0; } u.atk = Math.min(u.atk, .15); move(u, ['attack', 'hook', 'ult'][n], wait);
      cast(u, a, wait, () => { const hit = t => { damage(u, t, dm(u, 'q') * hurt, { spell: 1 }); up(u, 1); if (big) lift(t, K.qUp); };
        if (big) { show(u, 'slap', { v: 'cone', dx: a[0], dy: a[1], r: K.qBig, deg: 45, tint: '#ffd60a' }); cone(u, u.x, u.y, a[0], a[1], K.qBig, 40, hit); } else { show(u, n ? 'hook' : 'jab', { v: 'box', dx: a[0], dy: a[1], r: K.qLen, wide: K.qWide / 2, tint: n ? '#ffe27a' : '#ffffff' }); line(u, u.x, u.y, a[0], a[1], K.qLen, K.qWide / 2, hit); } }); },
    w(u, c) { const K = k(u), a = aim(u, c); if (u.wT > 0) cd(u, 'w'); else { u.wT = K.wNext; u.wG = .3; } u.stT = K.wTime; u.dodged = 0; show(u, 'hop'); move(u, 'weave', .12); u.path = null; u.dash = { dx: a[0], dy: a[1], left: Math.max(1, march(u, a[0], a[1], K.wLen)), v: 1100, step() {} }; },
    /* the dash stops short of the cursor, so he never runs past whoever he points at */
    e(u, c) { const K = k(u), a = aim(u, c), far = Math.max(1, march(u, a[0], a[1], Math.min(K.eDash, Math.max(0, a[2] - 130)))), v = 1500; show(u, 'motorup'); move(u, 'haymaker', far / v + K.eWait); u.path = null; u.fx = a[0]; u.fy = a[1];
      const slam = () => { const n = u.force || 0; u.force = 0; show(u, n > 5 ? 'stomp' : 'punch', { v: 'cone', dx: a[0], dy: a[1], r: K.eLen, deg: 35, tint: n > 5 ? '#ff3b2f' : '#ff9d3c' }); cone(u, u.x, u.y, a[0], a[1], K.eLen, 35, t => { damage(u, t, dm(u, 'e') + dm(u, 'e2') * n, { spell: 1 }); if (!t.dead) shove(t, a[0], a[1], K.ePush + K.eMore * n, { v: 1600, stun: 1, by: u, n: 40 }); }); };
      u.dash = { dx: a[0], dy: a[1], left: far, v, step() { if (u.dash.left <= .01) { cast(u, a, K.eWait, slam); u.cast.big = 1; } } }; },
    r(u, c) { const K = k(u), { x, y } = at(u, c, K.rLen), last = new Map(), inn = new Set(); show(u, 'bell', { v: 'ring', x, y, r: K.rSize, tint: '#fff' }); up(u, 10); zone(u, 'ring', x, y, K.rSize, K.rTime, { every: .05, run(b, all) { for (const t of all(null, K.rSize + 70)) { const d = dist(t, b); if (d < K.rSize - 60) { inn.add(t); continue; } if (!inn.has(t) || b.t - (last.has(t) ? last.get(t) : -9) < .5) continue; last.set(t, b.t); show(u, 'twang', { v: 'ring', x: t.x, y: t.y, r: 80, tint: '#e5352b' }); damage(u, t, dm(u, 'r'), { spell: 1 }); if (!t.dead) { t.dash = null; shove(t, (b.x - t.x) / d, (b.y - t.y) / d, 300, { v: 1500 }); } } } }); } }; },
  snd: { wind: 'blade', swing: 'jab' }, plan: ['blade', 'boots', 'heart', 'gloves', 'vest', 'fang'], ai: { r: ['at', 450, 0, 0, 1, 'low'], q: ['at', 230], e: ['at', 430, 0, 0, .4], w: ['at', 420, 0, 0, .5, 'hurt'] },
  look: { attack: ['attack', 'hook'] } });

/* ---------- 2. Eon, the boy with the fallen star. He has the abilities of the old test archer until Omie gives him his own, see people/Omie/designs/eon.md ---------- */
add('eon', { name: 'Eon', role: 'Ranged. Long shots and a blink', hp: 600, hpG: 102, ad: 60, adG: 2.75, armor: 24, arG: 4.2, as: .625, asG: 2.5, ms: 325, range: 550, body: 58, regen: 3.5, wind: .18839, shot: 2000,
  passive: ['Star power', 'Landing abilities speeds up his attacks, up to 5 times.'], q: ['Star shot', 'A long shot that stops on the first enemy. Landing it takes time off every cooldown.'], w: ['Falling star', 'Marks a champion or boss. His next hit on them pops it.'],
  e: ['Starstep', 'Blink, then fire a bolt at a close enemy, marked ones first.'], r: ['Bow of light', 'After a second, a huge wave crosses the whole map.'],
  cd: { q: [5.5, 5.25, 5, 4.75, 4.5], w: [8, 8, 8, 8, 8], e: [26, 23, 20, 17, 14], r: [120, 105, 90] }, dmg: { q: ['Shot', [20, 45, 70, 95, 120], { ad: 1.3 }], w: ['Pop', [80, 135, 190, 245, 300], { plus: 1.15 }], e: ['Bolt', [80, 130, 180, 230, 280], { plus: .6 }], r: ['Champions', [350, 600, 850], { plus: 1.1 }], r2: ['Everyone else', [150, 225, 300], { plus: 1.1 }] },
  kit: { pUp: ['Passive each', 10, '% attack speed'], pTime: ['Passive lasts', 6, ' s'], qLen: ['Q range', 1200, ' units'], qWide: ['Q width', 60, ' units'], qFast: ['Q speed', 2000, ''], qBack: ['Q takes off', 1.5, ' s'], wLen: ['W range', 1200, ' units'], wWide: ['W width', 80, ' units'], wFast: ['W speed', 1700, ''], wTime: ['W mark lasts', 4, ' s'], eLen: ['E range', 475, ' units'], eNear: ['E bolt reach', 750, ' units'], rWide: ['R width', 160, ' units'], rFast: ['R speed', 2000, ''] },
  make: ({ k, dm, aim, cast, beam, send, damage, mark, marked, pick, put, show, move, dist }) => { const up = u => { u.force = Math.min(5, (u.force || 0) + 1); u.forceT = k(u).pTime; }, pop = (u, t) => { if (!t.marks || t.marks.by !== u || t.dead) return; t.marks = null; show(u, 'eonpop', { v: 'ring', x: t.x, y: t.y, r: 130, tint: '#9be8ff' }); damage(u, t, dm(u, 'w'), { spell: 1 }); }; return {
    rate: u => u.as + u.def.as * k(u).pUp / 100 * u.force, note: u => u.force ? `Star power ${u.force} of 5` : '', landed: pop,
    q(u, c) { const K = k(u); move(u, 'attack', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonq'); beam(u, 'star', aim(u, c), { v: K.qFast, w: K.qWide, len: K.qLen, hit(t) { up(u); for (const q of 'qwer') u.cd[q] = Math.max(0, u.cd[q] - K.qBack); show(u, 'eonqhit', { v: 'spark', x: t.x, y: t.y }); pop(u, t); damage(u, t, dm(u, 'q'), { spell: 1 }); } }); }); },
    w(u, c) { const K = k(u); move(u, 'attack', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonw'); beam(u, 'orb', aim(u, c), { v: K.wFast, w: K.wWide, len: K.wLen, big: 1, boss: 1, hit(t) { up(u); mark(u, t, K.wTime, 1); show(u, 'eonwhit', { v: 'spark', x: t.x, y: t.y }); } }); }); },
    e(u, c) { const K = k(u); show(u, 'eone'); move(u, 'blink', .25); cast(u, aim(u, c), .25, () => { const a = aim(u, c), m = Math.min(K.eLen, a[2]), x = u.x, y = u.y; put(u, x + a[0] * m, y + a[1] * m); show(u, 'eonblink', { v: 'blink', x2: x, y2: y });
      const t = marked(u).find(q => dist(q, u) < K.eNear + q.r) || pick(u, u.x, u.y, K.eNear); if (t) send(u, t, 'bolt', 2000, q => { up(u); show(u, 'eonqhit', { v: 'spark', x: q.x, y: q.y }); pop(u, q); damage(u, q, dm(u, 'e'), { spell: 1 }); }, 0, u); }); },
    r(u, c) { const K = k(u), a = aim(u, c); show(u, 'eonrc'); move(u, 'ult', 1); cast(u, a, 1, () => { show(u, 'eonr'); beam(u, 'wave', a, { v: K.rFast, w: K.rWide, len: 20000, seen: new Set(), hit(t) { up(u); pop(u, t); damage(u, t, dm(u, t.kind === 'champ' ? 'r' : 'r2'), { spell: 1 }); } }); }); u.cast.big = 1; } }; },
  snd: { loose: 'eonaa', hit: 'eonhit' }, plan: ['blade', 'boots', 'stone', 'fang', 'blade', 'heart'], ai: { r: ['lead', 2000, 2000, 1, 1, 'low'], w: ['lead', 1000, 1700, .25, .5], q: ['lead', 1100, 2000, .25], e: ['away', 220] },
  look: { attack: ['attack'] } });

const round = v => { const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p) * p; };
const champs = {}, sliders = [];
for (const [key, o] of Object.entries(LIST)) { const { kit, make, ai, snd, plan, dmg, look, ...c } = o; champs[key] = { ...c, kit: Object.fromEntries(Object.entries(kit).map(([k, v]) => [k, v[1]])) };
  for (const [k, [name, v, unit]] of Object.entries(kit)) sliders.push({ key, k, name, min: unit === ' s' ? .05 : unit === '' ? 100 : 0, max: unit === '%' && v <= 100 ? Math.max(100, round(v * 3)) : round(v * 4), step: v >= 100 ? 10 : v >= 8 ? 1 : v >= 2 ? .1 : .05, unit: unit.length < 10 ? unit : '' }); }

root.Cast = { LIST, champs, sliders };
if (typeof module !== 'undefined') module.exports = root.Cast;
})(typeof window !== 'undefined' ? window : globalThis);
