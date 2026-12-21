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
             fire(u, t) a basic attack that hits at once and does everything itself (the engine has already said 'swing') | reach(u) attack range right now | windRate(u) attacks a second for the next wind up only, 0 for the usual
     ai      how a bot uses it: [how to aim, range, shot speed, wind up, chance]

   Own movement and drawings also run on the player's page, so they feel instant. Anything that touches
   someone else goes through A.hits, A.cone, A.line or a shot's hit, which only run on the server.
             own       letters of the abilities that start their own cooldown with A.cd(u, 'q')
             again(u, k) seconds left to press a key a second time | gap(u, k) seconds until that is allowed
             scope(u) how far a big shot will go, for the line on the street while it is aimed
             dealt(u, t, d, o) after they hurt someone | drain(u) % of damage that heals them | feast(u, t) when anything dies close by
   look    rest: moves for when they stand around. spin: the move for an R like Smokey's. shot: what basic attacks look like
           fx: basic attacks and hits use the sparks and ribbons from juice.js
           attack: the moves of their model that basic attacks take turns with. Abilities ask for a move themselves, see world.js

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
    hurt(u, d, src, o) { if (!(u.stT > 0) || !src || o.spell || src.kind === 'building') return d; if (!u.dodged) { u.dodged = 1; up(u, 10); ready3(u); u.clean = 5; show(u, 'dodge', { v: 'ring', r: 140, tint: '#ffd60a' }); } return 0; },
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
      put(u, t0.x - a[0] * gap, t0.y - a[1] * gap); show(u, 'leap', { v: 'blink', x2: x, y2: y }); for (const t of held) { t.knock = null; lift(t, all); } u.inv = all + .05;
      cast(u, a, all, () => { const S = new Set(held.filter(t => !t.dead)), at = [...S][0] || u; hits(u, at.x, at.y, 230, t => S.add(t)); show(u, 'slam', { v: 'blast', x: at.x, y: at.y, r: 230, tint: '#ff9d3c' }); for (const t of S) { if (held.includes(t)) t.up = 0; hurts(u, t, dm(u, 'r2')); up(u, 1); stun(t, .5); } u.inv = 0; next3(u); });
      u.cast.step = q => { const live = held.filter(t => !t.dead && w.champs.includes(t)), t = live[0]; if (!t) { u.cast = null; u.inv = 0; return next3(u); } const d = dist(t, u) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d;
        for (const o of live) if (o !== t && dist(o, t) > 90) { const e = dist(o, t), s = 1500 * T; tug(o, (t.x - o.x) / e * s, (t.y - o.y) / e * s); }
        while (n < num && q.t >= n * K.rTime / num) { n++; for (const o of live) if (!o.dead) { hurts(u, o, dm(u, 'r') / num); show(u, 'flurry', { v: 'punch', x: o.x + (Math.random() - .5) * 70, y: o.y + (Math.random() - .5) * 70 }); } up(u, 1); }
        if (!down && q.t >= K.rTime) { down = true; move(u, 'slam', .3); } }; } }; },
  snd: { wind: 'windup', swing: 'glove' }, plan: ['blade', 'boots', 'heart', 'gloves', 'vest', 'fang'], ai: { r: ['at', 800], q: ['at', 230], e: ['at', 430, 0, 0, .4], w: ['at', 420, 0, 0, .5, 'hurt'] },
  look: { attack: ['attack', 'hook'], hold: 'barrage' } });

/* ---------- 2. Eon, the boy with the fallen star. He has the abilities of the old test archer until Omie gives him his own, see people/Omie/designs/eon.md ---------- */
add('eon', { name: 'Eon', role: 'Ranged. Long shots and a blink', hp: 600, hpG: 102, ad: 60, adG: 2.75, armor: 24, arG: 4.2, as: .625, asG: 2.5, ms: 325, range: 550, body: 58, regen: 3.5, wind: .18839, shot: 2000,
  passive: ['Star power', 'Landing abilities speeds up his attacks, up to 5 times.'], q: ['Star shot', 'A long shot that stops on the first enemy. Landing it takes time off every cooldown.'], w: ['Falling star', 'Marks a champion or boss. His next hit on them pops it.'],
  e: ['Starstep', 'Jump, and land up to 475 units away. Goes over walls.'], r: ['Bow of light', 'After a second, a huge wave crosses the whole map.'],
  cd: { q: [5.5, 5.25, 5, 4.75, 4.5], w: [8, 8, 8, 8, 8], e: [26, 23, 20, 17, 14], r: [120, 105, 90] }, dmg: { q: ['Shot', [20, 45, 70, 95, 120], { ad: 1.3 }], w: ['Pop', [80, 135, 190, 245, 300], { plus: 1.15 }], r: ['Champions', [350, 600, 850], { plus: 1.1 }], r2: ['Everyone else', [150, 225, 300], { plus: 1.1 }] },
  kit: { pUp: ['Passive each', 10, '% attack speed'], pTime: ['Passive lasts', 6, ' s'], qLen: ['Q range', 1200, ' units'], qWide: ['Q width', 48, ' units'], qFast: ['Q speed', 2000, ''], qBack: ['Q takes off', 1.5, ' s'], wLen: ['W range', 1200, ' units'], wWide: ['W width', 54, ' units'], wFast: ['W speed', 1700, ''], wTime: ['W mark lasts', 4, ' s'], eLen: ['E range', 475, ' units'], rWide: ['R width', 160, ' units'], rFast: ['R speed', 2000, ''] },
  make: ({ k, dm, aim, cast, beam, damage, mark, put, show, move }) => { const up = u => { u.force = Math.min(5, (u.force || 0) + 1); u.forceT = k(u).pTime; }, pop = (u, t) => { if (!t.marks || t.marks.by !== u || t.dead) return; t.marks = null; show(u, 'eonpop', { v: 'ring', x: t.x, y: t.y, r: 130, tint: '#9be8ff' }); damage(u, t, dm(u, 'w'), { spell: 1 }); }; return {
    rate: u => u.as + u.def.as * k(u).pUp / 100 * u.force, note: u => u.force ? `Star power ${u.force} of 5` : '', landed: pop,
    q(u, c) { const K = k(u); move(u, 'q', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonq'); beam(u, 'star', aim(u, c), { v: K.qFast, w: K.qWide, len: K.qLen, hit(t) { up(u); for (const q of 'qwer') u.cd[q] = Math.max(0, u.cd[q] - K.qBack); show(u, 'eonqhit', { v: 'spark', x: t.x, y: t.y }); pop(u, t); damage(u, t, dm(u, 'q'), { spell: 1 }); } }); }); },
    w(u, c) { const K = k(u); move(u, 'attack2', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonw'); beam(u, 'orb', aim(u, c), { v: K.wFast, w: K.wWide, len: K.wLen, big: 1, boss: 1, hit(t) { up(u); mark(u, t, K.wTime, 1); show(u, 'eonwhit', { v: 'spark', x: t.x, y: t.y }); } }); }); },
    e(u, c) { const K = k(u); show(u, 'eone'); move(u, 'blink', .25); cast(u, aim(u, c), .25, () => { const a = aim(u, c), m = Math.min(K.eLen, a[2]), x = u.x, y = u.y; put(u, x + a[0] * m, y + a[1] * m); show(u, 'eonblink', { v: 'blink', x2: x, y2: y }); }); },
    r(u, c) { const K = k(u), a = aim(u, c); show(u, 'eonrc'); move(u, 'ult', 1); cast(u, a, 1, () => { show(u, 'eonr'); beam(u, 'wave', a, { v: K.rFast, w: K.rWide, len: 20000, seen: new Set(), hit(t) { up(u); pop(u, t); damage(u, t, dm(u, t.kind === 'champ' ? 'r' : 'r2'), { spell: 1 }); } }); }); u.cast.big = 1; } }; },
  snd: { wind: 'eondraw', loose: 'eonaa', hit: 'eonhit' }, plan: ['blade', 'boots', 'stone', 'fang', 'blade', 'heart'], ai: { r: ['lead', 2000, 2000, 1, 1, 'low'], w: ['lead', 1000, 1700, .25, .5], q: ['lead', 1100, 2000, .25], e: ['away', 220] },
  look: { attack: ['attack', 'attack2'], fx: 1 } });

/* ---------- 3. Smokey, who lays down oil and lights it. Cameron's ---------- */
/* his R on the ground. A splash of oil in every direction at once, then one round of fire. The zone carries: fx where he started, half when the fire starts, fy how long the fire takes to go around.
   flood says how much of the way out the oil is, 0 to 1. Fast at first, then it settles. spill says for any spot how long it has been wet and how long it has been burning, in seconds. Below zero is not yet.
   The rules and the drawing both ask these, so what you see is what hurts */
const TAU = Math.PI * 2, FIRELAG = .15 /* s later at the edge than beside him */, gush = z => Math.min(.4, z.half * .6), flood = z => 1 - (1 - Math.min(1, z.t / gush(z))) ** 2;
function spill(z, x, y) { const r = Math.min(1, Math.hypot(x - z.x, y - z.y) / z.r), a = (((Math.atan2(y - z.y, x - z.x) - z.fx) / TAU) % 1 + 1) % 1; return { wet: z.t - gush(z) * (1 - Math.sqrt(1 - r)), lit: z.t - z.half - a * z.fy - r * FIRELAG }; }
add('smokey', { name: 'Smokey', role: 'Mage. Pours oil, then lights it', hp: 580, hpG: 98, ad: 54, adG: 2.6, armor: 23, arG: 4.1, as: .64, asG: 2.2, ms: 330, range: 475, body: 58, regen: 3.5, wind: .2, shot: 1500,
  passive: ['Slow burn', 'His abilities set people on fire. They take damage for a few seconds, and every new hit starts the time over.'], q: ['Flick', 'Flicks his cigarette in a straight line. It bursts into a small circle on the first enemy, or where it lands. It lights any oil it flies over.'], w: ['Jerry can', 'Lobs a can that spills a circle of oil. Oil slows enemies. Light it with Q or E and it burns everyone in it.'],
  e: ['Dust up', 'Dashes forward and kicks up a cloud behind him. Enemies in the dust are slowed. Sparks from his boots light any oil he dashes over.'], r: ['Grease fire', 'Splashes oil all around him, which slows enemies a lot. Then he spins once, breathing fire, and lights all of it. He can barely walk meanwhile. Stunning him before the fire starts stops it.'],
  cd: { q: [6.5, 6, 5.5, 5, 4.5], w: [14, 13, 12, 11, 10], e: [15, 14, 13, 12, 11], r: [110, 95, 80] }, dmg: { p: ['Burn, each half second', [7], { ad: .07 }], q: ['Damage', [65, 105, 145, 185, 225], { ad: .7 }], w: ['Fire, each half second', [22, 34, 46, 58, 70], { ad: .16 }], r: ['When it lights', [130, 210, 290], { ad: .7 }], r2: ['Fire, each half second', [30, 45, 60], { ad: .16 }] },
  kit: { pTime: ['Passive lasts', 3, ' s'], qLen: ['Q range', 850, ' units'], qWide: ['Q width', 42, ' units'], qFast: ['Q speed', 1700, ''], qSpot: ['Q circle', 100, ' units'], wLen: ['W range', 600, ' units'], wSize: ['W oil size', 190, ' units'], wOil: ['W oil stays', 7, ' s'], wSlow: ['W slow', 28, '%'], wFire: ['W burns for', 3.5, ' s'], eLen: ['E dash', 200, ' units'], eSize: ['E dust size', 165, ' units'], eTime: ['E dust stays', 1.4, ' s'], eSlow: ['E slow', 40, '%'], rSize: ['R size', 430, ' units'], rSlow: ['R oil slow', 60, '%'], rOil: ['R oil spin', .75, ' s'], rFire: ['R fire spin', .95, ' s'], rBurn: ['R burns for', 2.5, ' s'], rWalk: ['R walking speed', 10, '%'] },
  make: ({ w, k, dm, aim, cast, beam, zone, at, hits, damage, slow, march, show, move, CL, dist }) => {
    const burn = (u, t) => { if (t.dead || t.kind === 'building' || t.inv > 0) return; t.burn = { by: u, left: k(u).pTime, dps: dm(u, 'p'), tick: (t.burn && t.burn.tick) || 0 }; }, hurts = (u, t, d) => { damage(u, t, d, { spell: 1 }); burn(u, t); };
    const oils = u => w.zones.filter(z => z.k === 'oil' && z.own === u && !z.done);
    const light = (u, z) => { z.done = 1; show(u, 'ignite', { v: 'flare', x: z.x, y: z.y, r: z.r }); zone(u, 'flame', z.x, z.y, z.r, k(u).wFire, { every: .5, run: (f, all) => { for (const t of all()) hurts(u, t, dm(u, 'w')); } }); };
    const lands = (u, x, y) => { const K = k(u); zone(u, 'ember', x, y, K.qSpot, .4, {}); show(u, 'cigpop', { v: 'flare', x, y, r: K.qSpot }); for (const z of oils(u)) if (Math.hypot(z.x - x, z.y - y) < z.r + K.qSpot * .5) light(u, z); hits(u, x, y, K.qSpot, t => hurts(u, t, dm(u, 'q'))); };
    return {
    need: u => u.stT > 0 ? 'Not while he is spinning' : '', speed: (u, v) => u.stT > 0 ? v * k(u).rWalk / 100 : v,
    tick(u) { if (!(u.stT > 0)) return; u.wind = null; u.atk = Math.max(u.atk, .15); if (u.stun > 0 || u.up > 0 || u.knock) u.stT = 0; },
    q(u, c) { const K = k(u), a = aim(u, c); move(u, 'flick', .22); cast(u, a, .22, () => { show(u, 'flick'); beam(u, 'cig', a, { v: K.qFast, w: K.qWide, len: K.qLen, step(s) { for (const z of oils(u)) if (Math.hypot(z.x - s.x, z.y - s.y) < z.r) light(u, z); }, finish: s => lands(u, s.x, s.y), hit: (t, s) => lands(u, s.x, s.y) }); }); },
    w(u, c) { const K = k(u), p = at(u, c, K.wLen), a = aim(u, c); move(u, 'lob', .22); cast(u, a, .22, () => { show(u, 'lob'); zone(u, 'can', p.x, p.y, K.wSize, .5, { lob: 1, end() { show(u, 'splash', { v: 'none', x: p.x, y: p.y }); zone(u, 'oil', p.x, p.y, K.wSize, K.wOil, { every: .2, run: (z, all) => { for (const t of all()) slow(t, K.wSlow / 100, .35); } }); } }); }); },
    /* his boots throw sparks, so oil he starts in or dashes over lights up */
    e(u, c) { const K = k(u), scrape = () => { for (const z of oils(u)) if (Math.hypot(z.x - u.x, z.y - u.y) < z.r) light(u, z); }, a = aim(u, c), x = u.x - a[0] * 60, y = u.y - a[1] * 60; show(u, 'dust'); move(u, 'dash', .06); u.path = null; u.dash = { dx: a[0], dy: a[1], left: Math.max(1, march(u, a[0], a[1], K.eLen)), v: 1150, step: scrape }; scrape(); zone(u, 'dust', x, y, K.eSize, K.eTime, { fx: a[0], fy: a[1], every: .2, run: (z, all) => { for (const t of all()) { slow(t, K.eSlow / 100, .35); burn(u, t); } } }); },
    /* not a cast, because he keeps walking. u.stT counts the two spins down */
    r(u, c) { const K = k(u), a = aim(u, c), T1 = K.rOil, seen = new Map(); u.stT = T1 + K.rFire; u.fx = a[0]; u.fy = a[1]; show(u, 'pour');
      zone(u, 'spill', u.x, u.y, K.rSize, T1 + K.rFire + K.rBurn, { fx: Math.atan2(a[1], a[0]), fy: K.rFire, half: T1, every: .1, run(z, all) { if (z.t < T1 && (u.dead || !(u.stT > 0))) { z.done = 1; return; }
        if (!z.said && z.t >= T1) { z.said = 1; show(u, 'breath', { v: 'none', x: z.x, y: z.y }); }
        for (const t of all()) { const d = dist(t, z) || 1, m = Math.max(0, d - t.r * .5) / d, q = spill(z, z.x + (t.x - z.x) * m, z.y + (t.y - z.y) * m); if (q.lit >= 0) { const n = seen.get(t) || 0; if (z.t >= n) { seen.set(t, z.t + .5); hurts(u, t, dm(u, n ? 'r2' : 'r')); } } else if (q.wet >= 0) slow(t, K.rSlow / 100, .25); }
        for (const o of oils(u)) { const d = dist(o, z) || 1, m = Math.min(1, Math.max(0, d - o.r) / d); if (d < z.r + o.r && spill(z, z.x + (o.x - z.x) * m, z.y + (o.y - z.y) * m).lit >= 0) light(u, o); } } }); } }; },
  snd: { loose: 'ash', hit: 'ashhit' }, plan: ['blade', 'boots', 'stone', 'heart', 'blade', 'vest'], ai: { r: ['at', 330], w: ['lead', 600, 900, .3, .7], q: ['lead', 800, 1700, .22], e: ['away', 260] },
  look: { attack: ['attack', 'attack3', 'attack2'], rest: ['smoke', 'sway'], spin: 'ult', shot: 'ash' } });

/* ---------- 4. Snorkel, the pool kid with the water guns. Cameron's, brought over from cameron-legacy ---------- */
/* st is how many shots of her R are left, stT how long she has for them, rG the wait between two */
add('snorkel', { name: 'Snorkel', role: 'Ranged. Pool kid with two water guns', hp: 580, hpG: 100, ad: 56, adG: 2.7, armor: 23, arG: 4.3, as: .65, asG: 2.6, ms: 330, range: 525, body: 58, regen: 3.5, wind: .18, shot: 1900,
  passive: ['Goggles', 'Champions she hits drip water. She sees them through fog and brush for a moment.'], q: ['Squirt', 'Shoots a thin jet of water that stops on the first enemy. Press Q again for a second shot before the cooldown starts.'], w: ['No running!', 'Blows her lifeguard whistle. Every enemy around her is slowed.'],
  e: ['Blowback', 'Fires a big blob of water that throws her the other way. It slows the first enemy it hits.'], r: ['Super soaker', 'Three shots from her sniper, all with the same long range. A wide blast that slows, a tighter one that hurts more, then a thin shot that hurts more the lower they are. The first two hurt less from far away.'],
  cd: { q: [7, 6.5, 6, 5.5, 5], w: [15, 14, 13, 12, 11], e: [15, 14, 13, 12, 11], r: [110, 95, 80] }, dmg: { q: ['Each shot', [15, 32, 50, 67, 85], { ad: .65 }], e: ['Damage', [60, 95, 130, 165, 200], { ad: .5 }], r: ['First shot', [80, 130, 180], { plus: .5 }], r2: ['Second shot', [120, 185, 250], { plus: .7 }], r3: ['Sniper shot', [150, 225, 300], { plus: .9, more: '20 / 25 / 30% of the health they are missing' }] },
  kit: { pSee: ['Passive sees them for', 3, ' s'], qTime: ['Q time for the second shot', 3.5, ' s'], qGap: ['Q wait between shots', .6, ' s'], qLen: ['Q range', 970, ' units'], qWide: ['Q width', 42, ' units'], qFast: ['Q speed', 2300, ''], wLen: ['W reaches', 450, ' units'], wSlow: ['W slow at rank 1', 35, '%'], wMore: ['W slow each rank after', 5, '%'], wTime: ['W slow lasts', 2, ' s'],
    eLen: ['E range', 750, ' units'], eWide: ['E width', 70, ' units'], eFast: ['E speed', 1700, ''], eBack: ['E throws her back', 375, ' units'], eSlow: ['E slow', 50, '%'], eTime: ['E slow lasts', 1, ' s'], rLen: ['R range, all three', 1310, ' units'], r1Wide: ['R first shot to each side', 12, ' degrees'], r1Slow: ['R first shot slow', 40, '%'], r2Wide: ['R second shot to each side', 5, ' degrees'], r2Slow: ['R second shot slow', 20, '%'], rFar: ['R first two at full range', 40, '% damage'], rGap: ['R wait between shots', .75, ' s'], rTime: ['R time for all three', 8, ' s'] },
  make: ({ w, k, dm, aim, cast, beam, zone, hits, cone, damage, slow, march, show, move, cd, dist, clamp }) => {
    const shots = u => u.st > 0 ? 4 - u.st : 1, empty = u => { u.st = 0; u.stT = u.rG = 0; cd(u, 'r'); };
    return { own: 'qr', again: (u, q) => q === 'q' ? Math.max(0, u.qT) : q === 'r' && u.st > 0 ? u.stT : 0, gap: (u, q) => q === 'q' ? u.qG : q === 'r' ? u.rG || 0 : 0, note: u => u.st > 0 ? `Super soaker shot ${shots(u)} of 3` : '',
    dealt(u, t) { if (t.kind === 'champ') t.wetT = Math.max(t.wetT || 0, k(u).pSee); }, done: u => { if (u.st > 0) empty(u); }, fatal(u) { if (u.st > 0) empty(u); return false; },
    tick(u) { if (u.rG > 0 && (u.rG -= T) <= 0) { u.rG = 0; if (u.sbuf && u.sbuf.k === 'r') { const c = u.sbuf; u.sbuf = null; w.send(u.pid, c); } } },
    /* how far the sniper shot will go from here, for the line on the street */
    scope: u => k(u).rLen,
    q(u, c) { const K = k(u), two = u.qT > 0; if (two) cd(u, 'q'); else { u.qT = K.qTime; u.qG = K.qGap; u.cd.q = 0; } show(u, 'ppump'); move(u, 'attack', .2); cast(u, aim(u, c), .2, () => { show(u, two ? 'pq2' : 'pq'); beam(u, 'squirt', aim(u, c), { v: K.qFast, w: K.qWide, len: K.qLen, hit(t) { show(u, 'pqhit', { v: 'splash', x: t.x, y: t.y, n: 8 }); damage(u, t, dm(u, 'q'), { spell: 1 }); } }); }); },
    /* the zone is only the rings on the street, the slow happens at once */
    w(u) { const K = k(u); move(u, 'whistle', .15); cast(u, [u.fx, u.fy], .15, () => { const by = Math.min(95, K.wSlow + K.wMore * Math.max(0, u.rank.w - 1)) / 100; show(u, 'pw'); zone(u, 'toot', u.x, u.y, K.wLen, .6, {}); hits(u, u.x, u.y, K.wLen, t => { slow(t, by, K.wTime); if (t.kind === 'champ') show(u, 'pmope', { v: 'none', x: t.x, y: t.y }); }); }); },
    /* the shot goes to the cursor, she goes the other way */
    e(u, c) { const K = k(u), a = aim(u, c); move(u, 'blast', .12); cast(u, a, .12, () => { show(u, 'pe', { v: 'splash', x: u.x + a[0] * 90, y: u.y + a[1] * 90, n: 9 });
      beam(u, 'blob', a, { v: K.eFast, w: K.eWide, len: K.eLen, hit(t) { show(u, 'pehit', { v: 'splash', x: t.x, y: t.y, n: 18 }); slow(t, K.eSlow / 100, K.eTime); damage(u, t, dm(u, 'e'), { spell: 1 }); } });
      u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.dash = { dx: -a[0], dy: -a[1], left: Math.max(1, march(u, -a[0], -a[1], K.eBack)), v: 1300, step() {} }; }); },
    r(u, c) { const K = k(u), a = aim(u, c), n = shots(u); if (n === 1) { u.st = 3; u.stT = K.rTime; u.cd.r = 0; } if (n === 3) empty(u); else { u.st--; u.rG = K.rGap; }
      if (n < 3) { const deg = K[`r${n}Wide`], by = K[`r${n}Slow`] / 100, len = K.rLen; show(u, 'ppump'); move(u, 'soak', .2); cast(u, a, .2, () => { show(u, 'pr' + n, { v: 'spray', dx: a[0], dy: a[1], r: len, deg, n });
        cone(u, u.x, u.y, a[0], a[1], len, deg, t => { const far = clamp((Math.max(0, dist(t, u) - t.r) - 120) / Math.max(1, len - 120), 0, 1); if (by) slow(t, by, 1.5); damage(u, t, dm(u, n === 1 ? 'r' : 'r2') * (1 - (1 - K.rFar / 100) * far), { spell: 1 }); }); }); return; }
      show(u, 'pr3c'); move(u, 'ult', .55); cast(u, a, .55, () => { show(u, 'pr3'); beam(u, 'snipe', a, { v: 4200, w: 50, len: K.rLen, big: 1, hit(t) { const miss = [.2, .25, .3][Math.max(1, u.rank.r) - 1] * (t.max - t.hp); show(u, 'pr3hit', { v: 'splash', x: t.x, y: t.y, n: 22 }); damage(u, t, dm(u, 'r3') + (t.kind === 'champ' ? miss : Math.min(400, miss)), { spell: 1 }); } }); }); u.cast.big = 1; } }; },
  snd: { loose: 'paa', hit: 'pahit' }, plan: ['blade', 'boots', 'gloves', 'fang', 'stone', 'blade'], ai: { r: ['lead', 1150, 4200, .3, .9, 'low'], w: ['at', 420, 0, 0, .6], e: ['at', 320], q: ['lead', 900, 2300, .2] },
  look: { attack: ['attack'], rest: ['twirl', 'flair'], shot: 'water' } });

/* ---------- 5. Servo, a laser arm on wheels. Stage 1.5: the rules, drawn as a stand-in capsule. The plan: people/Omie/designs/servo.md ---------- */
const SERVO_NAME = 'Servo';
add('servo', { name: SERVO_NAME, role: 'Marksman. Fast bolts that fire faster the more they land', hp: 620, hpG: 100, ad: 58, adG: 3, armor: 24, arG: 4.2, as: .85, asG: 0, ms: 330, range: 475, body: 56, regen: 3.5, wind: .15,
  passive: ['Emitters', 'Every basic attack that lands lights one of six emitters, and each one lit makes him attack faster. When he stops landing them they go dark one by one.'],
  q: ['Overload', 'Uses up every lit emitter and resets his attack. The next basic attack hits harder for each emitter used, and harder still the more health they are missing.'],
  w: ['Electric shot', 'Charges, then fires a slow ball of lightning that stops on the first champion. It slows them and leaves a field that slows anyone inside.'],
  e: ['Arm swing', 'His arm unfolds for a moment while he keeps moving, then sweeps all the way around him, starting the way he faced and turning the short way toward the cursor. Every enemy it passes is hit once and knocked along the swing.'], r: ['Sentry', 'Drops low for 8 seconds. More range, and his basic attacks become lasers that hit at once and go through every enemy on the line to the target. Q fires one thick beam down that line.'],
  cd: { q: [10, 9, 8, 7, 6], w: [9, 8.5, 8, 7.5, 7], e: [16, 15, 14, 13, 12], r: [100, 85, 70] }, dmg: { q: ['Each emitter used', [12, 16, 20, 24, 28], { ad: .1 }], w: ['Damage', [60, 95, 130, 165, 200], { ad: .5 }], e: ['Damage', [70, 110, 150, 190, 230], { plus: .6 }] },
  kit: { pPer: ['Passive attacks a second per emitter', .275, '/s'], pWait: ['Passive stays lit after the last hit', 1.5, ' s'], pDrop: ['Passive then one goes dark every', .3, ' s'], pBolt: ['Passive bolt speed', 3000, ''],
    qExec: ['Q missing health per emitter', 1.5, '%'], qLast: ['Q waits for the next attack', 6, ' s'],
    wCharge: ['W charge', .35, ' s'], wLen: ['W range', 575, ' units'], wWide: ['W width', 30, ' units'], wFast: ['W speed', 750, ''], wSlow: ['W slow', 30, '%'], wSlowT: ['W slow lasts', 1.5, ' s'], wField: ['W field size', 160, ' units'], wFieldT: ['W field lasts', 2, ' s'], wFieldSlow: ['W field slow', 20, '%'],
    eWind: ['E wind up', .2, ' s'], eReach: ['E reach', 340, ' units'], eTime: ['E sweep takes', .4, ' s'], eKnock: ['E knock', 420, ' units'], eKnockV: ['E knock speed', 1300, ''],
    rTime: ['R lasts', 8, ' s'], rCast: ['R drops low in', .2, ' s'], rRange: ['R extra range', 175, ' units'], rSide: ['R others on the line take', 60, '%'], rLine: ['R line width', 30, ' units'], rBeam: ['R Q beam width', 40, ' units'], rBeamPer: ['R Q beam width per emitter', 14, ' units'] },
  make: ({ w, CL, k, dm, aim, cast, beam, send, zone, hits, damage, slow, shove, show, move, dist }) => {
    const TAU = Math.PI * 2, MAX = 6, wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };
    /* the full width of Q's beam in R. The hit and the drawing both use this */
    const wide = (u, n) => k(u).rBeam + k(u).rBeamPer * n;
    const light = u => { u.em = Math.min(MAX, (u.em || 0) + 1); u.emIdle = 0; u.emDrop = 0; };
    const log = (u, o) => { if (CL) return; (u.log || (u.log = [])).push({ t: w.t, ...o }); if (u.log.length > 8) u.log.shift(); };
    const field = (u, x, y) => { if (CL) return; const K = k(u); zone(u, 'servofield', x, y, K.wField, K.wFieldT, { every: T, run(z, who) { for (const q of who()) slow(q, K.wFieldSlow / 100, 2 * T + .001); } }); };
    /* one hit of a basic attack. used: emitters Q put in it, 0 for a plain one. Missing health is read when it lands */
    const hurt = (u, q, base, used, share) => damage(u, q, (base + (used ? used * dm(u, 'q') + k(u).qExec / 100 * used * Math.max(0, q.max - q.hp) : 0)) * share);
    function sweepE(u, K, a0, dir) { const S = u.sweep = { a0, dir, t: 0, d: K.eTime, at: a0, hit: new Set() };
        show(u, 'servoe', { a0, dir }); move(u, 'e', K.eTime); cast(u, [Math.cos(a0), Math.sin(a0)], K.eTime, () => { u.sweep = null; if (!CL) u.eLog = [...S.hit].map(q => q.id); });
        u.cast.step = c2 => { S.t = c2.t; const from = S.at, to = a0 + dir * TAU * Math.min(1, c2.t / S.d), span = (to - from) * dir; S.at = to; u.fx = Math.cos(to); u.fy = Math.sin(to);
          hits(u, u.x, u.y, K.eReach, q => { if (S.hit.has(q)) return; const dx = q.x - u.x, dy = q.y - u.y, d = Math.hypot(dx, dy) || 1, pad = d > q.r ? Math.asin(q.r / d) : Math.PI, rel = wrap((Math.atan2(dy, dx) - from) * dir);
            if (rel > span + pad && rel < TAU - pad) return; S.hit.add(q); damage(u, q, dm(u, 'e'), { spell: 1 }); shove(q, -dy / d * dir, dx / d * dir, K.eKnock, { v: K.eKnockV }); show(u, 'servoehit', { v: 'spark', x: q.x, y: q.y }); }); }; }
    /* E's wind up: he keeps moving, nothing else attacks. A stun, a knock up or another spell's cast stops it */
    function windE(u, K) { const E = u.eUp; if (!E) return; if (u.stun > 0 || u.up > 0 || u.cast || u.leap || u.dead) { u.eUp = null; return; }
      E.t += T; u.atk = Math.max(u.atk, E.d - E.t + T); if (E.t >= E.d - 1e-9) { u.eUp = null; u.wind = null; u.path = null; sweepE(u, K, E.a0, E.dir); } }
    return {
      rate: u => (u.def.as + k(u).pPer * (u.em || 0)) * (u.asUp || 1), reach: u => u.def.range + (u.sen > 0 ? k(u).rRange : 0), wide,
      /* the wind up of the overloaded shot keeps the speed he had before Q used the emitters. Nothing else does */
      windRate: u => u.ovArm ? u.ovRate : 0,
      lit: (u, q) => (q === 'q' && !!u.ovArm) || (q === 'r' && u.sen > 0),
      note: u => `Emitters ${u.em || 0} of ${MAX}` + (u.ovArm ? `, overload ready (${u.ovN || 0})` : '') + (u.sen > 0 ? `, sentry ${u.sen.toFixed(1)} s` : ''),
      fatal(u) { Object.assign(u, { em: 0, emA: 0, ovArm: 0, ovN: 0, sen: 0, sweep: null, eUp: null }); return false; },
      tick(u) { const K = k(u); if (u.sen > 0) u.sen = Math.max(0, u.sen - T); windE(u, K); u.range = u.def.range + (u.sen > 0 ? K.rRange : 0);
        if (u.ovArm && (u.ovT -= T) <= 0) u.ovArm = u.ovN = 0;
        if (!CL && u.em > 0 && (u.emIdle = (u.emIdle || 0) + T) >= K.pWait && (u.emDrop = (u.emDrop || 0) - T) <= 0) { u.em--; u.emDrop = K.pDrop; }
        if (!u.em) u.emA = 0; },
      /* a basic attack leaves. Outside R: a bolt that flies to the target, and everything about it is decided now except the missing health.
         In R: a laser that hits at once, through everyone on the line to the target and never past it */
      fire(u, t) { const K = k(u), d0 = dist(u, t) || 1, dx = (t.x - u.x) / d0, dy = (t.y - u.y) / d0, lit = u.em || 0, ap = (u.emA || 0) % Math.max(1, lit), used = u.ovArm ? u.ovN || 0 : 0, emp = u.ovArm ? 1 : 0, laser = u.sen > 0, base = u.ad;
        u.emA = ap + 1; u.ovArm = u.ovN = 0;
        if (!CL) { (u.fired || (u.fired = [])).push(w.t); if (u.fired.length > 8) u.fired.shift(); } // when each one left, for the readout
        const o = { mode: laser ? 'laser' : 'bolt', ap, lit, emp, used, t, dx, dy };
        if (!laser) {
          show(u, 'servoshot', { ...o, x: u.x + dx * 40, y: u.y + dy * 40 });
          const s = send(u, t, emp ? 'servoemp' : 'servobolt', K.pBolt, q => { const d = hurt(u, q, base, used, 1); light(u); log(u, { d: Math.round(d), n: 1, emp: emp ? used : -1, mode: 'bolt' }); show(u, 'servoland', { v: 'none', x: q.x, y: q.y, t: q, emp, used }); }, 0, { x: u.x + dx * 40, y: u.y + dy * 40 });
          s.used = used; s.lost = () => show(u, 'servolost', { v: 'none', x: s.x, y: s.y, emp, used }); return; }
        const width = emp ? wide(u, used) : K.rLine;
        show(u, 'servoshot', emp ? { ...o, v: 'box', x: u.x, y: u.y, r: d0, wide: width / 2, tint: '#ffe27a' } : { ...o, v: 'zap', x: u.x + dx * 30, y: u.y + dy * 30, x2: t.x, y2: t.y, tint: '#9be8ff' });
        let dealt = hurt(u, t, base, used, 1), more = 0;
        hits(u, (u.x + t.x) / 2, (u.y + t.y) / 2, d0 / 2 + width, q => { if (q === t) return; const on = (q.x - u.x) * dx + (q.y - u.y) * dy, off = Math.abs((q.x - u.x) * dy - (q.y - u.y) * dx); if (on > 0 && on <= d0 && off < width / 2 + q.r) { more++; dealt += hurt(u, q, base, used, K.rSide / 100); } });
        if (!CL) light(u); log(u, { d: Math.round(dealt), n: 1 + more, emp: emp ? used : -1, mode: 'laser' }); },
      /* no cast time: the reset has to let a normal attack and the strong one go out back to back */
      q(u) { u.ovRate = Math.min(2.5, w.rate(u)); u.ovN = u.em || 0; u.ovArm = 1; u.ovT = k(u).qLast; u.em = 0; u.emA = 0; u.atk = 0; show(u, 'servoq', { n: u.ovN }); },
      w(u, c) { const K = k(u); move(u, 'w', K.wCharge); show(u, 'servowc'); cast(u, aim(u, c), K.wCharge, () => { show(u, 'servow');
        beam(u, 'servow', aim(u, c), { v: K.wFast, w: K.wWide, len: K.wLen, champs: 1, hit(t) { slow(t, K.wSlow / 100, K.wSlowT); damage(u, t, dm(u, 'w'), { spell: 1 }); show(u, 'servowhit', { v: 'ring', x: t.x, y: t.y, r: K.wField, tint: '#9be8ff' }); field(u, t.x, t.y); }, finish(s) { field(u, s.x, s.y); } }); }); },
      /* one full turn, starting from where he faced, the short way toward the cursor. Straight ahead or exactly behind turns counterclockwise */
      /* E: a short wind up while he keeps moving (the arm unfolds), then the sweep. The start and the way round are fixed when the key is pressed */
      e(u, c) { const K = k(u), a0 = Math.atan2(u.fy, u.fx), a = aim(u, c), dir = wrap(Math.atan2(a[1], a[0]) - a0) > Math.PI + 1e-6 ? -1 : 1;
        if (!(K.eWind > 0)) return sweepE(u, K, a0, dir); u.eUp = { t: 0, d: K.eWind, a0, dir }; u.atk = Math.max(u.atk, K.eWind + T); show(u, 'servoeup', { a0, dir, d: K.eWind }); },
      r(u) { const K = k(u); move(u, 'r', K.rCast); show(u, 'servor'); cast(u, [u.fx, u.fy], K.rCast, () => { u.sen = K.rTime; }); } }; },
  snd: {}, plan: ['gloves', 'blade', 'gloves', 'boots', 'fang', 'gloves'], ai: { w: ['lead', 560, 750, .35], q: ['at', 450, 0, 0, .5], e: ['at', 320], r: ['at', 600, 0, 0, .7] },
  look: { stub: 'servo' } });

const round = v => { const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p) * p; };
const champs = {}, sliders = [];
for (const [key, o] of Object.entries(LIST)) { const { kit, make, ai, snd, plan, dmg, look, ...c } = o; champs[key] = { ...c, kit: Object.fromEntries(Object.entries(kit).map(([k, v]) => [k, v[1]])) };
  for (const [k, [name, v, unit]] of Object.entries(kit)) sliders.push({ key, k, name, min: unit === ' s' ? .05 : unit === '' ? 100 : 0, max: unit === '%' && v <= 100 ? Math.max(100, round(v * 3)) : round(v * 4), step: v >= 100 ? 10 : v >= 8 ? 1 : v >= 2 ? .1 : .05, unit: unit.length < 10 ? unit : '' }); }

root.Cast = { LIST, champs, sliders, spill, flood, FIRELAG };
if (typeof module !== 'undefined') module.exports = root.Cast;
})(typeof window !== 'undefined' ? window : globalThis);
