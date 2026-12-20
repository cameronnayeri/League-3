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
add('clobber', { name: 'Clobber', role: 'Fighter. The longer the combo, the harder he hits', hp: 660, hpG: 110, ad: 66, adG: 3.5, armor: 33, arG: 4.6, as: .7, asG: 3, ms: 340, range: 165, body: 66, regen: 5, wind: .18,
  passive: ['Combo', 'Every hit adds to his combo, up to ten. The higher it is, the faster he punches and the more damage everything he does deals.'], q: ['One, two, three', 'Press up to three times, with a second between each. The jab and the hook hit a small space right in front of him. The uppercut is wider, hits harder and lifts everyone.'], w: ['Bob and weave', 'Step in a direction. Basic attacks miss him for a moment. If one does, the combo is full, Q is the uppercut at once, and that uppercut deals bonus damage.'],
  e: ['Haymaker', 'A quick short dash, then a narrow slam that throws them back. Move the cursor after the dash to swing somewhere else. Into a wall, it stuns.'], r: ['Ten count', 'Only on a stunned champion: lifted by the uppercut, or thrown into a wall by the Haymaker. He jumps to them, holds them up with a storm of punches and slams them down. Nothing can hurt him meanwhile. His next Q is the uppercut.'],
  cd: { q: [9, 8.5, 8, 7.5, 7], w: [13, 12, 11, 10, 9], e: [12, 11, 10, 9, 8], r: [100, 85, 70] }, dmg: { q: ['Each punch', [40, 62, 84, 106, 128], { ad: .5 }], e: ['Haymaker', [90, 135, 180, 225, 270], { ad: .7 }], r: ['All the punches', [150, 240, 330], { ad: .8 }], r2: ['The slam', [100, 160, 220], { ad: .5 }] },
  kit: { pUp: ['Passive each', 4, '% attack speed'], pDmg: ['Passive each hit', 3, '% damage'], pTime: ['Combo lasts', 4, ' s'], qLen: ['Q jab and hook reach', 240, ' units'], qWide: ['Q jab and hook width', 110, ' units'], qBig: ['Q uppercut reach', 290, ' units'], qHard: ['Q uppercut damage', 150, '% of a punch'], qGap: ['Q wait between casts', 1, ' s'], qTime: ['Q time for the next', 3, ' s'], qWait: ['Q jab and hook stand still', .22, ' s'], qUp: ['Q uppercut lift', .8, ' s'], wLen: ['W step', 260, ' units'], wTime: ['W lasts', .9, ' s'], wMore: ['W uppercut bonus damage', 50, '%'], eDash: ['E dash', 170, ' units'], eWait: ['E slam after the dash', .3, ' s'], eLen: ['E slam reach', 300, ' units'], eDeg: ['E slam to each side', 14, ' degrees'], ePush: ['E push', 260, ' units'], rLen: ['R range', 800, ' units'], rTime: ['R punching lasts', 1.3, ' s'], rHits: ['R punches', 20, ' hits'] },
  make: ({ w, k, dm, aim, cast, damage, shove, lift, stun, hits, tug, cone, line, march, put, show, move, cd, CL, dist }) => { const up = (u, n) => { u.force = Math.min(10, (u.force || 0) + n); u.forceT = k(u).pTime; }, more = u => 1 + k(u).pDmg / 100 * (u.force || 0), hurts = (u, t, d) => damage(u, t, d * more(u), { spell: 1 });
    /* R needs a stunned champion: lifted by the uppercut or thrown into a wall. air: somebody he threw who has not landed yet, so an early press can wait for the wall */
    const prey = u => w.champs.filter(t => t.team !== u.team && !t.dead && t.stun > 0 && !(t.inv > 0) && dist(u, t) < k(u).rLen && w.sees(u.team, t)), open = u => prey(u).length > 0, air = u => !CL && w.champs.some(t => t.knock && t.knock.by === u && t.knock.stun);
    const next3 = u => { u.st = 2; u.free3 = u.cd.q + 5; }; /* the cooldown stays what it was */
    const ready3 = u => { u.st = 2; u.free3 = 5; u.qT = u.qG = 0; u.cd.q = Math.max(0, (u.lastQ || -9) + k(u).qGap - w.t); /* even a free uppercut waits its turn */ }; return { own: 'q', // st is how many punches of Q are done
    rate: u => u.as * (1 + k(u).pUp / 100 * u.force), power: (u, t, d) => d * more(u), note: u => [u.force ? `Combo ${u.force}` : '', u.st >= 2 ? 'next Q is the uppercut' : ''].filter(Boolean).join(', '), again: (u, q) => q === 'q' && u.qT > 0 ? u.qT : 0, gap: (u, q) => q === 'q' ? u.qG : 0, landed(u) { up(u, 1); },
    need: (u, q) => q !== 'r' || open(u) || air(u) ? '' : 'R needs a stunned champion', lit: (u, q) => q === 'r' && u.rank.r > 0 && !(u.cd.r > 0) && open(u),
    tick(u) { if (!CL && u.st && !(u.qT > 0) && !(u.free3 > 0)) u.st = 0; if (u.free3 > 0) u.free3 -= T; if (u.clean > 0) u.clean -= T; if (u.swing && !u.dash && !u.cast) u.swing = null; if (u.early && !air(u)) { if (w.t - u.early.t < .5) w.send(u.pid, u.early.c); u.early = null; }
      if (CL && u.inv > .1) { /* the server is playing his R: stand still and look at whoever is up */ if (!u.cast && !u.dash) { cast(u, [u.fx, u.fy], 9, () => {}); u.cast.step = () => { if (!(u.inv > 0)) u.cast = null; }; u.path = null; } const t = w.champs.filter(q => q.up > 0 && q.team !== u.team).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (t) { const d = dist(t, u) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d; } } },
    hurt(u, d, src, o) { if (!(u.stT > 0) || !src || o.spell || src.kind === 'building') return d; if (!u.dodged) { u.dodged = 1; up(u, 10); ready3(u); u.clean = 5; show(u, 'counter', { v: 'ring', r: 140, tint: '#ffd60a' }); } return 0; },
    q(u, c) { const K = k(u), a = aim(u, c), n = Math.min(2, u.st || 0), big = n === 2, wait = big ? .18 : K.qWait, hard = big ? K.qHard / 100 * (u.clean > 0 ? 1 + K.wMore / 100 : 1) : 1; if (big) { u.st = 0; u.free3 = u.clean = 0; cd(u, 'q'); } else { u.st = n + 1; u.qT = K.qTime; u.qG = K.qGap; u.cd.q = 0; } u.lastQ = w.t; u.atk = Math.min(u.atk, .15); move(u, ['attack', 'hook', 'ult'][n], wait);
      cast(u, a, wait, () => { const hit = t => { hurts(u, t, dm(u, 'q') * hard); up(u, 1); if (big && !t.dead) { lift(t, K.qUp); } };
        /* a punch that catches nobody swooshes instead */
        if (big) { const got = cone(u, u.x, u.y, a[0], a[1], K.qBig, 40, hit); show(u, got ? 'upper' : 'whiff', { v: 'cone', dx: a[0], dy: a[1], r: K.qBig, deg: 45, tint: '#ffd60a' }); } else { const got = line(u, u.x, u.y, a[0], a[1], K.qLen, K.qWide / 2, hit); show(u, got ? (n ? 'hook' : 'glove') : 'whiff', { v: 'box', dx: a[0], dy: a[1], r: K.qLen, wide: K.qWide / 2, tint: n ? '#ffe27a' : '#ffffff' }); } }); },
    w(u, c) { const K = k(u), a = aim(u, c); u.stT = K.wTime; u.dodged = 0; show(u, 'swish'); move(u, 'weave', .12); u.path = null; u.dash = { dx: a[0], dy: a[1], left: Math.max(1, march(u, a[0], a[1], K.wLen)), v: 1100, step() {} }; },
    /* the dash is always the same length. The slam goes where the cursor is by then: the page sends 'aim' while u.swing is set */
    e(u, c) { const K = k(u), a = aim(u, c), far = Math.max(1, march(u, a[0], a[1], K.eDash)), v = 1500, way = () => { const b = u.swing ? aim(u, u.swing) : a; return b[2] > 40 ? b : a; }; u.swing = { x: c.x, y: c.y }; show(u, 'grab'); move(u, 'haymaker', far / v + K.eWait); u.path = null; u.fx = a[0]; u.fy = a[1];
      const slam = () => { const b = way(); u.swing = null; u.fx = b[0]; u.fy = b[1]; show(u, 'slam', { v: 'cone', dx: b[0], dy: b[1], r: K.eLen, deg: K.eDeg, tint: '#ff9d3c' }); cone(u, u.x, u.y, b[0], b[1], K.eLen, K.eDeg, t => { hurts(u, t, dm(u, 'e')); up(u, 1); if (!t.dead) shove(t, b[0], b[1], K.ePush, { v: 1600, stun: 1, by: u, n: 40 }); }); };
      u.dash = { dx: a[0], dy: a[1], left: far, v, step() { if (u.dash.left > .01) return; cast(u, way(), K.eWait, slam); u.cast.step = () => { const b = way(); u.fx = b[0]; u.fy = b[1]; }; } }; },
    /* only the server plays this one, it knows who is in the air */
    r(u, c) { if (CL) return false; const K = k(u), far = q => Math.hypot(q.x - c.x, q.y - c.y), P = prey(u).sort((a, b) => far(a) - far(b)), t0 = P[0]; if (!t0) { if (air(u)) u.early = { c, t: w.t }; return false; } const held = P.filter(t => dist(t, t0) < 450), a = aim(u, t0), x = u.x, y = u.y, all = K.rTime + .3, num = Math.max(1, Math.round(K.rHits)), gap = Math.min(a[2], 185); let n = 0, down = false;
      put(u, t0.x - a[0] * gap, t0.y - a[1] * gap); show(u, 'rush', { v: 'blink', x2: x, y2: y }); for (const t of held) { t.knock = null; lift(t, all); } u.inv = all + .05;
      cast(u, a, all, () => { const S = new Set(held.filter(t => !t.dead)), at = [...S][0] || u; hits(u, at.x, at.y, 230, t => S.add(t)); show(u, 'slam', { v: 'blast', x: at.x, y: at.y, r: 230, tint: '#ff9d3c' }); for (const t of S) { if (held.includes(t)) t.up = 0; hurts(u, t, dm(u, 'r2')); up(u, 1); stun(t, .5); } u.inv = 0; next3(u); });
      u.cast.step = q => { const live = held.filter(t => !t.dead && w.champs.includes(t)), t = live[0]; if (!t) { u.cast = null; u.inv = 0; return next3(u); } const d = dist(t, u) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d;
        for (const o of live) if (o !== t && dist(o, t) > 90) { const e = dist(o, t), s = 1500 * T; tug(o, (t.x - o.x) / e * s, (t.y - o.y) / e * s); }
        while (n < num && q.t >= n * K.rTime / num) { n++; for (const o of live) if (!o.dead) { hurts(u, o, dm(u, 'r') / num); show(u, 'flurry', { v: 'punch', x: o.x + (Math.random() - .5) * 70, y: o.y + (Math.random() - .5) * 70 }); } up(u, 1); }
        if (!down && q.t >= K.rTime) { down = true; move(u, 'slam', .3); } }; } }; },
  snd: { wind: 'blade', swing: 'glove' }, plan: ['blade', 'boots', 'heart', 'gloves', 'vest', 'fang'], ai: { r: ['at', 800], q: ['at', 230], e: ['at', 430, 0, 0, .4], w: ['at', 420, 0, 0, .5, 'hurt'] },
  look: { attack: ['attack', 'hook'], hold: 'barrage' } });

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
