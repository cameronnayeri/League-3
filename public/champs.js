'use strict';
/* The cast. Every champion in this file is one block: who they are, their numbers, and what the keys do.
   The engine turns a block into a playable champion, the ability cards, the sliders and the bot.

     stats   health, damage and so on. G on the end means added per level. mr is magic resist, keep it under armor
     magic   1: all their abilities deal magic damage, which magic resist stops and not armor. Basic attacks stay physical
     steals  { q: 100 }: life steal works on Q, at this % of it. The hit has to name it too: damage(u, t, n, { spell: 1, steal: 'q' }).
             The card says so by itself. Every other ability gets nothing from life steal
     cd      seconds, by rank
     cost    mana, by ability: [at rank 1, more for every rank after that]. Paid when it goes off. Pressing the same key again (again, below) is free
     mana    how much they have at level 1, manaG per level. mreg is how much comes back a second, mregG per level
     dmg     q: ['Name on the card', [by rank], { ad: share of your damage, ap: share of your ability power, plus: share of your bonus damage, pct: share of max health }]
             the first letter says which ability's rank counts. Read it with dm(u, 'q')
     kit     every other number. [name on the slider, value, unit, and if you want [lowest, highest, step] for the slider]. Read it with k(u).name
     heals   heal(t, v, u) and shield(t, v, s, u): u is who casts it, for their heal and shield power. Leave it out only on yourself
     make    gets the tools A from the engine and returns q, w, e, r and the hooks below
             tick(u) every step | power(u, t, d) changes a basic attack | landed(u, t) after one lands | hurt(u, d, src) changes damage taken
             fatal(u) return true to survive | rate(u) attacks a second | speed(u, v) | done(u) when stT runs out | note(u) text by the level
             swingWay(u, a) which way a swing around direction a goes if the player did not pick a side, 1 or -1
             tied(u, key) true while another of their abilities must wait, though they can still walk: it goes off right after
             fire(u, t) a basic attack that hits at once and does everything itself (the engine has already said 'swing') | reach(u) attack range right now
     plan    what a bot buys: six items from items.js, in this order. It buys their parts on the way. ['msar', 'msmrten'] is one of the two: the first
             against a team that deals mostly physical damage, the second against mostly magic. An active in here needs a line in PRESS in bots.js
     ai2     for the second kind of an ability or a kit (vKind 2, see Snorkel): what differs from ai
     ai      how a bot uses it, unless the champion has a block in PLAY in bots.js: [how to aim ('ally': at the most hurt friend in range), range (or the name of a kit number), shot speed, wind up, chance, when,
             for 'ally': use it on an enemy this close when no friend needs it]

   Own movement and drawings also run on the player's page, so they feel instant. Anything that touches
   someone else goes through A.hits, A.cone, A.line or a shot's hit, which only run on the server.
             rest(u, s) stands still for s seconds after an ability went off. Clicks wait and count the moment it is over. Not calling it means no pause.
                       A dash calls it when it stops, not when it starts. No pause on what is used on the move or powers up the next attack
             own       letters of the abilities that start their own cooldown with A.cd(u, 'q')
             again(u, k) seconds left to press a key a second time | gap(u, k) seconds until that is allowed
             rings(u, mine) circles to draw on the street around a champion, mine: it is your own
             wait(u, k, t)   for bots: true means do not press this key at t yet. A second press then comes as soon as it is false
             charged(u, k, t) for bots: null is no charge, false holds it, true lets go at t
             pep(t, by, s, over) attacks faster by this share for s seconds, on an ally too. over(t) runs when it wears off
             stretch(u, t) more attack range against t only | far(u) the one that is for, so an attack move can pick them
             loosed(u, t, s) a ranged basic attack leaves as the shot s (s.big = 1 makes it a big one, s.more is damage on top that never crits)
             mid     letters that can be used in the middle of a dash, without ending it. Only for what moves nobody, like Crow's R
             leads   for bots: letters whose second press is aimed ahead of them too, like the first
             cds(u, k) a cooldown that comes from sliders, or nothing for the usual one | windFor(u, d) how long this attack winds up instead of d
             rolls(u) true while an attack winds up that a move order does not call off: they drive on | queue(u, c) what to keep when key c has to wait, for two in a row
             fixed   letters that go the way the mouse was from them as the key was pressed, whatever they do until it starts: that angle is c.a
             target(u, k, c) whoever ability k would go to with the cursor at c, or why there is nobody. For Shift and an ability (aims.js)
             more(u) how much further their basic attack reaches right now, whoever it is at. Only for the range circle, the rules ask stretch
             scope(u) how far a big shot will go, for the line on the street while it is aimed
             extra(u, t) gold on top for a minion they last hit or a champion they kill
             dealt(u, t, d, o) after they hurt someone | drain(u) % of damage that heals them | feast(u, t) when anything dies close by
   tuneCd  true gives sliders for the cooldowns too
   dmg     with { kit: 'q' } reads its numbers from the sliders qDmg, qUp and qAp (ability power). See hurts() in boulder.js
   quiet   numbers that have a slider but are not on the ability card
   alt     alt(d) gives other cards (words, rows, cd) while a champion tries a second kit, or nothing. See Gimbal
   look    rest: moves for when they stand around. spin: the move for an R like Smokey's. shot: what basic attacks look like
           fx: basic attacks and hits use the sparks and ribbons from juice.js
           attack: the moves of their model that basic attacks take turns with. Abilities ask for a move themselves, see world.js

           goo: basic attacks are ghost magic (fx/hex.js) that comes off the bone handtip
   bare    1 while a champion has no abilities yet: nothing to learn, no points and no buttons

   47 more champions, made before the 3D models, are on the branch cameron-legacy in champs.js to champs4.js. Their rules fit this
   file. Bring one back once it has a model: copy its block, and from that branch's engine.js any rule that only it used. */
(root => {
const T = 1 / 60, LIST = {}, add = (key, o) => { LIST[key] = o; };

/* ---------- 1. the lobster who became a boxer ---------- */
add('clobber', { name: 'Clobber', role: 'Fighter. The longer the combo, the harder he hits', hp: 620, hpG: 102, ad: 60, adG: 3.1, armor: 30, arG: 4.4, mr: 24, mrG: 2.2, as: .67, asG: 3, ms: 340, range: 125, body: 66, regen: 5, mana: 300, manaG: 40, mreg: 1.6, mregG: .08, wind: .18,
  passive: ['Combo', 'Each hit adds a combo stack, up to 10. Each stack gives attack speed and damage.'], q: ['One, two, three', 'Can be used 3 times. The first two each make his next basic attack come right away, faster and with bonus damage: a jab, then a hook. The third is an uppercut that deals more damage and lifts every enemy in a rectangle in front of him. Land each punch before the next use, which is ready once a normal attack fits in between.'], w: ['Bob and weave', 'Dash a short distance with a shield that holds until shortly after. If damage breaks the shield, his next Q within 5 s is the uppercut right away, with bonus damage. If Q is on cooldown, the uppercut waits until it is ready.'],
  e: ['Haymaker', 'Short dash, then a narrow slam that knocks enemies back, further the closer they are. Aim the slam after the dash. Enemies knocked into a wall are stunned.'], r: ['Ten count', 'Only on a champion lifted by his Q uppercut, or stunned by his E slamming them into a wall. Works at any distance, if you can see them. Teleports to them, punches repeatedly while keeping them in the air, then slams them down. All of it deals more damage the further away they are when he uses it. Can\'t be hurt during it.'],
  cost: { q: [20, 0], w: [20, 0], e: [25, 0], r: [50, 0] }, cd: { q: [9, 8.5, 8, 7.5, 7], w: [13, 12, 11, 10, 9], e: [13, 12, 11, 10, 9], r: [100, 85, 70] }, dmg: { q: ['Each punch', [28, 46, 64, 82, 100], { ad: .4 }], w: ['Shield', [60, 90, 120, 150, 180]], e: ['Haymaker', [75, 110, 145, 180, 215], { ad: .6 }], r: ['All the punches', [120, 190, 260], { ad: .6 }], r2: ['The slam', [100, 160, 220], { ad: .5 }] },
  kit: { pUp: ['Passive each', 3, '% attack speed'], pDmg: ['Passive each hit', 2, '% damage'], pTime: ['Combo lasts', 4, ' s'], qBig: ['Q uppercut reach', 380, ' units'], qWide: ['Q uppercut to each side', 100, ' units'], qHard: ['Q uppercut damage', 150, '% of a punch'], qTime: ['Q time to use it again', 4, ' s'], qWait: ['Q uppercut wind up', .18, ' s'], qUp: ['Q uppercut lift', .8, ' s'], qRest: ['Q stands still after the uppercut', .1, ' s', [0, 1, .05]], qBuf: ['Q powered punch waits', 4, ' s'], qAs: ['Q attack speed for a powered punch', 40, '%'], qGap: ['Q next use is ready after a powered punch', 1, ' normal attacks', [0, 2, .05]], wLen: ['W step', 260, ' units'], wTime: ['W shield stays after the step', .5, ' s', [0, 3, .05]], wRest: ['W stands still after the step', .05, ' s', [0, 1, .05]], wMore: ['W uppercut bonus damage', 50, '%'], eDash: ['E dash', 170, ' units'], eWait: ['E slam wind up after the dash', .38, ' s'], eRest: ['E stands still after the slam', .1, ' s', [0, 1, .05]], eLock: ['E aim locks after the dash', .2, ' s'], eLen: ['E slam reach', 300, ' units'], eDeg: ['E slam to each side', 7, ' degrees'], ePush: ['E push up close', 500, ' units'], eFar: ['E push at the tip', 160, ' units'], eSpeed: ['E push speed', 1600, ''], rFar: ['R bonus damage from afar', 100, '%', [0, 200, 5]], rTop: ['R full bonus from', 1500, ' units', [200, 6000, 50]], rGone: ['R time he is gone before he shows up', .15, ' s'], rTime: ['R punching lasts', 1.3, ' s'], rHits: ['R punches', 20, ' hits'], rRest: ['R stands still after the slam', .1, ' s', [0, 1, .05]] }, quiet: ['qRest', 'wRest', 'eRest', 'rRest'],
  make: ({ w, k, dm, aim, cast, rest, beam, damage, shove, lift, stun, ward, hits, tug, cone, line, march, put, show, move, cd, CL, dist }) => { /* his W shield was broken: the next Q is the uppercut at once. st is 2 without the time of a combo (qT), so his own page knows it too */ const gift = u => u.st === 2 && !(u.qT > 0) && !(u.qbuf > 0), up = (u, n) => { u.force = Math.min(10, (u.force || 0) + n); u.forceT = k(u).pTime; }, more = u => 1 + k(u).pDmg / 100 * (u.force || 0), hurts = (u, t, d) => damage(u, t, d * more(u), { spell: 1 });
    /* R only opens on a champion he set up himself: lifted by his uppercut, or slammed into a wall by his E, for as long as that stuns them. A push that meets no wall does not count, and no other stun does. t.rT is how long it stays open, t.rBy who opened it. air: somebody he threw who has not landed yet, so an early press can wait */
    const prey = u => w.champs.filter(t => t.team !== u.team && !t.dead && t.rT > 0 && (CL ? t.rTeam === u.team : t.rBy === u) && !(t.inv > 0) && w.sees(u.team, t)), open = u => prey(u).length > 0, air = u => !CL && w.champs.some(t => t.knock && t.knock.by === u && t.knock.stun);
    return { target: (u, key, c) => key === 'r' ? prey(u).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0] || 'Nobody to use R on' : null,
    own: 'q', // st is how many times Q was used in this combo: 1 the jab, 2 the hook. qbuf is 1 while that punch has not landed yet
    rate: u => u.as * (1 + k(u).pUp / 100 * u.force) * (u.qbuf > 0 ? 1 + k(u).qAs / 100 : 1), power: (u, t, d) => { if (u.qbuf > 0) { const first = u.st < 2, e = Math.hypot(t.x - u.x, t.y - u.y) || 1; u.qbuf = 0; u.qbufT = 0; u.qT = k(u).qTime; u.qPlain = 0; /* landed: Q can be used again. But only once a normal punch fits in: when it lands, or after the time it would have taken */ u.qG = k(u).qGap * (u.atk + u.def.wind / w.rate(u)); show(u, first ? 'glove' : 'hook', { v: 'none', dx: (t.x - u.x) / e, dy: (t.y - u.y) / e, r: e + t.r * .4, hx: t.x, hy: t.y }); d += dm(u, 'q'); } else { u.qPlain = 1; u.qG = 0; } /* a normal punch since the last powered one */
      return d * more(u); }, tags: u => [u.force > 0 && { a: 'passive', n: u.force, t: u.forceT, of: k(u).pTime }, u.qbuf > 0 && { a: 'q', n: u.qbuf, t: u.qbufT, of: k(u).qBuf }], note: u => [u.force ? `Combo ${u.force}` : '', u.qbuf > 0 ? 'powered punch' : u.st === 2 ? 'next Q is the uppercut' : u.st === 1 ? 'next Q is the hook' : ''].filter(Boolean).join(', '), again: (u, q) => q === 'q' && u.st > 0 && !u.qbuf && u.qT > 0 ? u.qT : 0, gap: (u, q) => q === 'q' ? u.qG : 0,
    /* Q pressed while a punch is on its way waits for it to land instead of calling it off. The uppercut only waits for the first normal one after the hook */
    tied: (u, q) => q === 'q' && !!u.wind && !gift(u) && (u.qbuf > 0 || !(u.st > 1) || !u.qPlain),
    /* bots: Q right after a normal punch, so the reset is worth the most, or before the time runs out. The uppercut only when it reaches */
    /* bots: R only once it is open, not while somebody is still flying. They never cross the map for it: ai below says how far they go */
    wait: (u, q, t) => q === 'r' ? !open(u) : q !== 'q' || u.qbuf > 0 ? false : u.st === 2 ? dist(u, t) > k(u).qBig * .9 : dist(u, t) - t.r > u.range + u.r || !(u.atk > .2) || (u.st === 1 && !u.qPlain && u.qT > 1), landed(u) { up(u, 1); },
    need: (u, q) => q === 'q' && u.qbuf > 0 ? 'Land your powered punch first' : q !== 'r' || open(u) || air(u) ? '' : 'R needs a champion hit by the uppercut or slammed into a wall by E', lit: (u, q) => q === 'q' ? gift(u) && !(u.cd.q > 0) : q === 'r' && u.rank.r > 0 && !(u.cd.r > 0) && open(u),
    down(u) { if (u.clean > 0) u.clean = u.st = 0; },
    tick(u) { if (!CL) for (const t of w.champs) { if (t.team === u.team) continue; if (t.slam === u) { /* into a wall: open while stunned */ t.slam = null; t.rBy = u; t.rT = t.stun; } else if (t.rBy === u && t.rT > 0) t.rT -= T; }
      if (u.qbuf > 0 && ((u.qbufT > 0 && (u.qbufT -= T) <= 0) || !u.st)) { u.qbuf = 0; u.st = 0; cd(u, 'q'); } /* the powered punch ran out, or he died with it */
      /* the uppercut from a broken shield: its time only runs while Q is ready. Unused, the cooldown starts only if a combo was under way */
      if (u.clean > 0 && !(u.cd.q > 0) && (u.clean -= T) <= 0) { u.clean = u.st = 0; if (u.mid) cd(u, 'q'); }
      if (!CL && u.st > 0 && !u.qbuf && !(u.qT > 0) && !(u.clean > 0)) { u.st = 0; if (!(u.cd.q > 0)) cd(u, 'q'); } /* Q was not used again in time */ if (u.swing && !u.dash && !u.cast) u.swing = null; if (u.early && !air(u)) { if (w.t - u.early.t < .5) w.send(u.pid, u.early.c); u.early = null; }
      if (CL && u.inv > .1) { /* the server is playing his R: stand still and look at whoever is up */ if (!u.cast && !u.dash) { cast(u, [u.fx, u.fy], 9, () => {}); u.cast.step = () => { if (!(u.inv > 0)) { u.cast = null; rest(u, k(u).rRest); } }; u.path = null; } const t = w.champs.filter(q => q.up > 0 && q.team !== u.team).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (t) { const d = dist(t, u) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d; } } },
    /* the shield of his W was broken by damage: the next Q is the uppercut at once, and it hits harder. A cooldown that is running stays. It gives no combo stacks, and neither does using W */
    broke(u) { u.stT = 0; if (u.rank.q > 0) { if (!(u.clean > 0)) u.mid = u.st > 0; u.clean = 5; u.st = 2; u.qbuf = u.qbufT = u.qT = u.qG = 0; } show(u, 'shieldbreak', { v: 'ring', r: 140, tint: '#ffd60a' }); },
    /* three presses: the first two each reset his basic attack and power it up (power, above), the third throws the uppercut: everybody in a rectangle, qBig long and qWide to each side */
    q(u, c) { const K = k(u);
      if ((u.st || 0) < 2) { u.st = (u.st || 0) + 1; u.qbuf = 1; u.qbufT = K.qBuf; u.cd.q = 0; u.qT = 0; u.qG = 0; u.atk = 0; show(u, 'qbuff', { v: 'none', n: u.st }); return; }
      const a = aim(u, c), strong = gift(u) ? 1 : 0, hard = K.qHard / 100 * (strong ? 1 + K.wMore / 100 : 1); u.st = 0; u.qT = 0; u.clean = 0; cd(u, 'q'); u.lastQ = w.t; u.atk = Math.min(u.atk, .15); move(u, 'ult', K.qWait);
      show(u, 'qtell', { v: 'qtell', n: 3, dx: a[0], dy: a[1], r: K.qBig, wide: K.qWide, d: K.qWait, strong });
      cast(u, a, K.qWait, () => { rest(u, K.qRest); const b = aim(u, c), got = line(u, u.x, u.y, b[0], b[1], K.qBig, K.qWide, t => { hurts(u, t, dm(u, 'q') * hard); up(u, 1); if (!t.dead) { lift(t, K.qUp); t.rBy = u; t.rT = K.qUp; } }); show(u, got ? 'upper' : 'whiff', { v: 'lane', dx: b[0], dy: b[1], r: K.qBig, wide: K.qWide, n: 3, strong }); }); },
    /* stT is how long the shield holds: the step and a moment after */
    w(u, c) { const K = k(u), a = aim(u, c), left = Math.max(1, march(u, a[0], a[1], K.wLen)), v = 1100; u.stT = left / v + K.wTime; ward(u, dm(u, 'w'), u.stT); u.fx = a[0]; u.fy = a[1]; show(u, 'swish'); move(u, 'weave', .12); u.path = null; u.dash = { dx: a[0], dy: a[1], left, v, step() { if (u.dash.left <= .01) rest(u, K.wRest); } }; },
    /* the dash is always the same length. The slam follows the cursor (the page sends 'aim' while u.swing is set) until E aim locks after the dash, then it is locked in so it can be side stepped */
    e(u, c) { const K = k(u), a = aim(u, c), far = Math.max(1, march(u, a[0], a[1], K.eDash)), v = 1500, way = () => { const b = u.swing ? aim(u, u.swing) : a; return b[2] > 40 ? b : a; }; u.swing = { x: c.x, y: c.y }; show(u, 'grab'); move(u, 'haymaker', far / v + K.eWait); u.path = null; u.fx = a[0]; u.fy = a[1];
      let lock = null; /* where the slam goes once it is locked in */ const slam = () => { const b = lock || way(); u.swing = null; rest(u, K.eRest); u.fx = b[0]; u.fy = b[1]; show(u, 'slam', { v: 'cone', dx: b[0], dy: b[1], r: K.eLen, deg: K.eDeg, tint: '#ff9d3c' }); cone(u, u.x, u.y, b[0], b[1], K.eLen, K.eDeg, t => { hurts(u, t, dm(u, 'e')); up(u, 1); if (!t.dead) { const f = Math.min(1, Math.max(0, (Math.hypot(t.x - u.x, t.y - u.y) - u.r) / Math.max(1, K.eLen - u.r))); shove(t, b[0], b[1], K.ePush + (K.eFar - K.ePush) * f, { v: K.eSpeed, ease: 1, stun: 1, by: u, n: 40 }); } }); };
      u.dash = { dx: a[0], dy: a[1], left: far, v, step() { if (u.dash.left > .01) return; cast(u, way(), K.eWait, slam); u.cast.step = c => { if (lock) return; const b = way(); u.fx = b[0]; u.fy = b[1]; if (c.t >= K.eLock) { lock = [b[0], b[1]]; u.swing = null; c.lock = 1; /* locked in: no more turning, and Blink waits for the punch */ } }; } }; },
    /* only the server plays this one, it knows who is in the air */
    r(u, c) { if (CL) return false; const K = k(u), far = q => Math.hypot(q.x - c.x, q.y - c.y), P = prey(u).sort((a, b) => far(a) - far(b)), t0 = P[0]; if (!t0) { if (air(u)) u.early = { c, t: w.t }; return false; } const held = P.filter(t => dist(t, t0) < 450), a = aim(u, t0), x = u.x, y = u.y, gone = K.rGone, all = gone + K.rTime + .3, num = Math.max(1, Math.round(K.rHits)), gap = Math.min(a[2], 185),
      big = 1 + K.rFar / 100 * Math.min(1, Math.max(0, a[2] - 185) / Math.max(1, K.rTop - 185)); /* the further away they are when he presses it, the more all of it hurts, up to rTop. None from where he would stand to punch anyway */ let n = 0, down = false;
      /* where he lands: beside them on the side he came from, or the nearest side with nothing in the way, so he never ends up behind a wall */
      let turn = 0, room = -1; for (const g of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { const m = march(t0, -(a[0] * Math.cos(g) - a[1] * Math.sin(g)), -(a[0] * Math.sin(g) + a[1] * Math.cos(g)), gap); if (m > room + 1) { room = m; turn = g; } if (room >= gap - 1) break; }
      const lx = a[0] * Math.cos(turn) - a[1] * Math.sin(turn), ly = a[0] * Math.sin(turn) + a[1] * Math.cos(turn); a[0] = lx; a[1] = ly;
      put(u, t0.x - lx * room, t0.y - ly * room); show(u, 'leap', { v: 'blink', x2: x, y2: y, d: gone }); for (const t of held) { t.knock = null; t.rT = 0; lift(t, all); } u.inv = all + .05;
      cast(u, a, all, () => { rest(u, K.rRest); const S = new Set(held.filter(t => !t.dead)), at = [...S][0] || u; hits(u, at.x, at.y, 230, t => S.add(t)); show(u, 'slam', { v: 'blast', x: at.x, y: at.y, r: 230, tint: '#ff9d3c' }); for (const t of S) { if (held.includes(t)) t.up = 0; hurts(u, t, dm(u, 'r2') * big); up(u, 1); stun(t, .5); } u.inv = 0; });
      u.cast.step = q => { const live = held.filter(t => !t.dead && w.champs.includes(t)), t = live[0]; if (!t) { u.cast = null; u.inv = 0; rest(u, K.rRest); return; } const d = dist(t, u) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d;
        for (const o of live) if (o !== t && dist(o, t) > 90) { const e = dist(o, t), s = 1500 * T; tug(o, (t.x - o.x) / e * s, (t.y - o.y) / e * s); }
        while (n < num && q.t >= gone + n * K.rTime / num) { n++; for (const o of live) if (!o.dead) { hurts(u, o, dm(u, 'r') * big / num); show(u, 'flurry', { v: 'punch', x: o.x + (Math.random() - .5) * 70, y: o.y + (Math.random() - .5) * 70 }); } up(u, 1); }
        if (!down && q.t >= gone + K.rTime) { down = true; move(u, 'slam', .3); } }; } }; },
  plan: ['hpad2', ['msar', 'msmrten'], 'hpad1', 'hpadas1', ['adar2', 'admrten1'], 'hpadhaste1'],
  snd: { wind: 'cwind', swing: 'chit' }, ai: { r: ['at', 800], q: ['at', 330], e: ['at', 430, 0, 0, .4], w: ['at', 420, 0, 0, .5, 'hurt'] },
  look: { attack: ['swing2', 'swing1'], hold: 'barrage' } }); /* swing1 and swing2 are timed for basic attacks already: quick wind up, hit at .2 s, so no snap */

/* ---------- 2. Eon, the boy with the fallen star. Ezreal is the bar for how he plays, the star on his bow is his own, see people/Omie/designs/eon.md ---------- */
add('eon', { name: 'Eon', role: 'Ranged. Long shots and a blink', hp: 600, hpG: 102, ad: 60, adG: 2.75, armor: 24, arG: 4.2, mr: 19, mrG: 2.1, as: .625, asG: 2.5, ms: 330, range: 550, body: 58, regen: 3.5, mana: 350, manaG: 45, mreg: 1.6, mregG: .1, wind: .18839, shot: 2000,
  passive: ['Star power', 'Landing an ability loads a star on his bow. His next basic attack fires it for bonus damage.'], q: ['Star shot', 'Long shot that stops on the first enemy hit. On hit, lowers all his cooldowns.'], w: ['Falling star', 'Shot that marks the first champion or boss hit. His next hit on them deals bonus damage.'],
  e: ['Starstep', 'Jump up to 475 units away, over walls.'], r: ['Bow of light', 'After 1 s, fires a wide wave across the whole map.'],
  cost: { q: [40, 3], w: [40, 3], e: [50, 3], r: [80, 0] }, cd: { q: [5.5, 5.25, 5, 4.75, 4.5], w: [8, 8, 8, 8, 8], e: [26, 23, 20, 17, 14], r: [120, 105, 90] }, dmg: { q: ['Shot', [30, 55, 80, 105, 130], { ad: 1.3 }], w: ['Pop', [80, 135, 190, 245, 300], { plus: 1.15 }], r: ['Champions', [350, 600, 850], { plus: 1.1 }], r2: ['Everyone else', [150, 225, 300], { plus: 1.1 }] },
  kit: { pDmg: ['Passive bonus damage at level 1', 20, '', [0, 200, 1]], pUp: ['Passive bonus damage each level after', 4, '', [0, 30, .5]], pAd: ['Passive bonus damage, of his damage', 50, '%', [0, 200, 5]], pTime: ['Passive star stays loaded', 5, ' s'], qLen: ['Q range', 1200, ' units'], qWide: ['Q width', 48, ' units'], qFast: ['Q speed', 2000, ''], qBack: ['Q takes off', 1.5, ' s'], wLen: ['W range', 1200, ' units'], wWide: ['W width', 54, ' units'], wFast: ['W speed', 1700, ''], wTime: ['W mark lasts', 4, ' s'], eLen: ['E range', 475, ' units'], rWide: ['R width', 160, ' units'], rFast: ['R speed', 2000, ''] },
  make: ({ k, dist, dm, aim, cast, beam, damage, mark, put, show, move }) => { /* u.force is 1 while a star is loaded. It is sent to players and runs out by itself */ const up = u => { u.force = 1; u.forceT = k(u).pTime; }, star = u => k(u).pDmg + k(u).pUp * (u.level - 1) + k(u).pAd / 100 * u.ad, pop = (u, t) => { if (!t.marks || t.marks.by !== u || t.dead) return; t.marks = null; show(u, 'eonpop', { v: 'ring', x: t.x, y: t.y, r: 130, tint: '#9be8ff' }); damage(u, t, dm(u, 'w'), { spell: 1 }); }; return {
    tags: u => [u.force > 0 && { a: 'passive', t: u.forceT, of: k(u).pTime }], note: u => u.force ? 'Star loaded' : '',
    wait: (u, k, t) => 'qw'.includes(k) && u.force > 0 && u.atk < .35 && dist(u, t) < u.range + u.r + t.r, // bots fire the star before they load the next one
    /* the star leaves with the attack, and hits with it */
    loosed(u, t, s) { if (!(u.force > 0)) return; u.force = u.forceT = 0; s.big = 1; s.more = star(u); show(u, 'eonbig', { v: 'none' }); },
    landed(u, t, d, s) { pop(u, t); if (!s || !s.big) return; show(u, 'eonbighit', { v: 'none', x: t.x, y: t.y }); },
    q(u, c) { const K = k(u); move(u, 'q', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonq'); beam(u, 'star', aim(u, c), { v: K.qFast, w: K.qWide, len: K.qLen, hit(t) { up(u); for (const q of 'qwer') u.cd[q] = Math.max(0, u.cd[q] - K.qBack); show(u, 'eonqhit', { v: 'spark', x: t.x, y: t.y }); pop(u, t); damage(u, t, dm(u, 'q'), { spell: 1 }); } }); }); },
    w(u, c) { const K = k(u); move(u, 'attack2', .25); cast(u, aim(u, c), .25, () => { show(u, 'eonw'); beam(u, 'orb', aim(u, c), { v: K.wFast, w: K.wWide, len: K.wLen, big: 1, boss: 1, hit(t) { up(u); mark(u, t, K.wTime, 1); show(u, 'eonwhit', { v: 'spark', x: t.x, y: t.y }); } }); }); },
    e(u, c) { const K = k(u); show(u, 'eone'); move(u, 'blink', .25); cast(u, aim(u, c), .25, () => { const a = aim(u, c), m = Math.min(K.eLen, a[2]), x = u.x, y = u.y; put(u, x + a[0] * m, y + a[1] * m); show(u, 'eonblink', { v: 'blink', x2: x, y2: y }); }); },
    r(u, c) { const K = k(u), a = aim(u, c); show(u, 'eonrc'); move(u, 'ult', 1); cast(u, a, 1, () => { show(u, 'eonr'); beam(u, 'wave', a, { v: K.rFast, w: K.rWide, len: 20000, seen: new Set(), hit(t) { up(u); pop(u, t); show(u, 'eonrhit', { v: 'none', x: t.x, y: t.y, dx: a[0], dy: a[1], small: t.kind === 'champ' ? 0 : 1 }); damage(u, t, dm(u, t.kind === 'champ' ? 'r' : 'r2'), { spell: 1 }); } }); }); u.cast.big = 1; } }; },
  plan: ['adcritl1', 'msas', 'adcrit2', 'adcritpen1', 'critasms2', 'adls2'],
  snd: { wind: 'eondraw', loose: 'eonaa', hit: 'eonhit' }, ai: { r: ['lead', 2000, 2000, 1, 1, 'low'], w: ['lead', 1000, 1700, .25, .5], q: ['lead', 1100, 2000, .25], e: ['away', 220] },
  look: { attack: ['attack', 'attack2'], fx: 1 } });

/* ---------- 3. Jerry (Jerry Diesel, Smokey in files and code), who lays down oil and lights it. Cameron's ---------- */
/* his R on the ground. A splash of oil in every direction at once, then one round of fire. The zone carries: fx where he started, half when the fire starts, fy how long the fire takes to go around.
   flood says how much of the way out the oil is, 0 to 1. Fast at first, then it settles. spill says for any spot how long it has been wet and how long it has been burning, in seconds. Below zero is not yet.
   The rules and the drawing both ask these, so what you see is what hurts */
const TAU = Math.PI * 2;
const FIRELAG = .15; /* s later at the edge than beside him */
const gush = z => Math.min(.4, z.half * .6);
const flood = z => 1 - (1 - Math.min(1, z.t / gush(z))) ** 2;
function spill(z, x, y) { const r = Math.min(1, Math.hypot(x - z.x, y - z.y) / z.r), a = (((Math.atan2(y - z.y, x - z.x) - z.fx) / TAU) % 1 + 1) % 1; return { wet: z.t - gush(z) * (1 - Math.sqrt(1 - r)), lit: z.t - z.half - a * z.fy - r * FIRELAG }; }
/* his second kit, where everything starts as oil and lights itself, is public/jerry.js. This is the first one, and the oil and fire both use */
add('smokey', (root.Jerry || require('./jerry.js')).kit({ name: 'Jerry', role: 'Mage. Pours oil, then lights it', magic: 1, hp: 600, hpG: 100, ad: 54, adG: 2.6, armor: 23, arG: 4.1, mr: 18, mrG: 2, as: .64, asG: 2.2, ms: 330, range: 475, body: 58, regen: 3.5, mana: 400, manaG: 50, mreg: 1.8, mregG: .12, wind: .2, shot: 1500,
  passive: ['Slow burn', 'Abilities set enemies on fire, dealing damage over time. New hits refresh the duration. Hit by 2 different fires (Q, W, E, R) within 3 s, a champion goes up in flames and burns much harder until it goes out. Any fire that touches oil ignites it.'], q: ['Flick', 'Throw a cigarette in a line. Bursts into a burning circle on the first enemy hit or where it lands. Ignites oil it passes over.'], w: ['Jerry can', 'Throw a can that leaves a circle of oil. 2 charges. Oil slows enemies. Burning oil damages everyone in it.'],
  e: ['Gas and go', 'Gain move speed and leave a trail of oil. Recast, up to 3 s after the trail ends, to ignite the oil under him. The fire spreads along the trail.'], r: ['Grease fire', 'Splash oil around him that slows enemies heavily, then spin and ignite all of it. Almost unable to move during it. Stunning him before the fire starts cancels it.'],
  cost: { q: [60, 5], w: [70, 5], e: [60, 5], r: [120, 0] }, cd: { q: [6.5, 6, 5.5, 5, 4.5], w: [14, 13, 12, 11, 10], e: [16, 15, 14, 13, 12], r: [110, 95, 80] }, dmg: { p: ['Burn, each half second', [7], { ap: .07 }], p2: ['In flames, each half second', [20], { ap: .18 }], q: ['Damage', [65, 105, 145, 185, 225], { ap: .7 }], w: ['Fire, each half second', [22, 34, 46, 58, 70], { ap: .16 }], e: ['Fire, each half second', [16, 24, 32, 40, 48], { ap: .12 }], r: ['When it lights', [130, 210, 290], { ap: .7 }], r2: ['Fire, each half second', [30, 45, 60], { ap: .16 }] },
  kit: { pTime: ['Passive lasts', 3, ' s'], pBoth: ['Passive two fires within', 3, ' s'], qLen: ['Q range', 900, ' units'], qWide: ['Q width', 70, ' units'], qFast: ['Q speed', 1700, ''], qSpot: ['Q circle', 160, ' units'], qStay: ['Q fire lasts', 1.2, ' s'], qRest: ['Q stands still after', .1, ' s', [0, 1, .05]], wLen: ['W range', 600, ' units'], wSize: ['W oil size', 190, ' units'], wOil: ['W oil stays', 7, ' s'], wSlow: ['W slow', 28, '%'], wFire: ['W burns for', 3.5, ' s'], wCans: ['W carries', 2, ' cans'], wRest: ['W stands still after', .1, ' s', [0, 1, .05]],
    eTime: ['E pours for', 2.5, ' s'], eFast: ['E move speed', 35, '%'], eWide: ['E oil width', 80, ' units'], eStep: ['E oil spot every', 50, ' units'], eOil: ['E oil stays', 6, ' s'], eSlow: ['E oil slow', 20, '%'], eLight: ['E time to light it after', 3, ' s'], eFire: ['E burns for', 3, ' s'], eRest: ['E stands still after lighting it', .05, ' s', [0, 1, .05]],
    rSize: ['R size', 430, ' units'], rSlow: ['R oil slow', 60, '%'], rOil: ['R oil spin', .75, ' s'], rFire: ['R fire spin', .95, ' s'], rBurn: ['R burns for', 2.5, ' s'], rWalk: ['R walking speed', 10, '%'], rRest: ['R stands still after the spin', .1, ' s', [0, 1, .05]] }, quiet: ['qRest', 'wRest', 'eRest', 'rRest'],
  make: ({ w, k, dm, aim, cast, rest, beam, zone, at, hits, damage, slow, ablaze, march, show, move, cd, CL, dist }) => {
    /* the burn. Each ability is its own fire (q cigarette, w can, e trail, r grease). Two of them on a champion within pBoth seconds and they go up in flames:
       hot, a much bigger burn that lasts until the fire goes out. t.fires holds when each of his fires last touched them */
    const burn = (u, t, form) => { if (k(u).vKind === 2 /* his second kit has another passive */ || t.dead || t.kind === 'building' || t.inv > 0) return; const K = k(u), f = t.fires && t.fires.by === u ? t.fires : (t.fires = { by: u }); if (form) f[form] = w.t;
      const was = (t.burns || []).some(b => b.id === 'smokey' && b.by === u && b.hot), hot = was || (t.kind === 'champ' && 'qwer'.split('').filter(q => f[q] != null && w.t - f[q] <= K.pBoth).length >= 2);
      ablaze(t, 'smokey', { from: 'passive', by: u, left: K.pTime, dps: dm(u, hot ? 'p2' : 'p'), hot: hot ? 1 : 0, magic: 1 }); }, hurts = (u, t, d, form, o) => { damage(u, t, d, { spell: 1, ...o }); burn(u, t, form); };
    /* oil: 'oil' is a W puddle (the can lies in it), 'slick' a spot of the E trail */
    const oils = u => w.zones.filter(z => (z.k === 'oil' || z.k === 'slick') && z.own === u && !z.done);
    /* fire is anything burning on the ground: oil on fire, the cigarette's circle, the dragon's breath and the burning part of an R */
    const burning = (f, o) => { if (f === o || f.done) return false; const d = Math.hypot(f.x - o.x, f.y - o.y); if (d >= f.r + o.r) return false; if (f.k === 'flame') return f.t >= .06; /* a moment before oil on fire lights the next, so fire runs along a trail */ if (f.k === 'ember' || f.fire) return true;
      if (f.k !== 'spill') return false; const m = Math.min(1, Math.max(0, d - o.r) / (d || 1)); return spill(f, f.x + (o.x - f.x) * m, f.y + (o.y - f.y) * m).lit >= 0; };
    /* one fire tick per half second on each enemy, however many burning spots they stand in */
    const scorch = (u, t, key) => { /* key: the damage in dmg, its first letter says which fire */ const m = u.scorch || (u.scorch = new Map()); if ((m.get(t) || 0) > w.t) return; m.set(t, w.t + .45); hurts(u, t, dm(u, key), key[0]); };
    const light = (u, z) => { if (z.done) return; z.done = 1; const trail = z.k === 'slick', key = z.hurt || (trail ? 'e' : 'w'); show(u, trail ? (z.fx != null ? 'jerrycatch' /* the slide of his second kit, fx/jerry-e.js */ : 'spread') : 'ignite', { v: z.fx != null ? 'none' : 'flare', x: z.x, y: z.y, r: trail ? z.r * .5 : z.r });
      zone(u, 'flame', z.x, z.y, z.r, z.burns || (trail ? k(u).eFire : k(u).wFire), { half: trail ? 1 : 0 /* drawn without a ring */, fx: z.fx, fy: z.fy /* where the slide of his second kit came from, for its drawing */, every: .5, run: (f, all) => { for (const t of all()) scorch(u, t, key); } }); };
    /* is anything burning here: fire on the ground, or a shot of his that is alight (lit: 1, size w) */
    const hot = (u, o) => w.zones.some(f => burning(f, o)) || w.shots.some(s => s.lit && s.by === u && !s.done && Math.hypot(s.x - o.x, s.y - o.y) < s.w + o.r);
    /* every oil looks for fire ten times a second, so it catches whenever fire touches it, before or after it was poured.
       more, for his second kit: fuse, seconds until it lights by itself. hurt, its damage in dmg. burns, how long the fire stays */
    const pour = (u, kind, x, y, r, life, by, more = {}) => { let n = 0; return zone(u, kind, x, y, r, life, { every: .1, ...more, run(z, all) { if ((z.fuse > 0 && z.t >= z.fuse) || hot(u, z)) return light(u, z); if (n++ % 2) return; for (const t of all()) slow(t, by / 100, .35); } }); };
    const lands = (u, x, y) => { const K = k(u); zone(u, 'ember', x, y, K.qSpot, K.qStay, { every: .25, run: (z, all) => { for (const t of all()) burn(u, t, 'q'); } }); show(u, 'cigpop', { v: 'flare', x, y, r: K.qSpot }); for (const z of oils(u)) if (Math.hypot(z.x - x, z.y - y) < z.r + K.qSpot * .5) light(u, z); hits(u, x, y, K.qSpot, t => hurts(u, t, dm(u, 'q'), 'q')); };
    /* E: eS is 1 while he pours, 2 while he can still light it. eT counts down either one */
    const drip = u => { const K = k(u); if (u.eLx != null && Math.hypot(u.x - u.eLx, u.y - u.eLy) < K.eStep) return; u.eLx = u.x; u.eLy = u.y; pour(u, 'slick', u.x, u.y, K.eWide, K.eOil, K.eSlow); };
    const cans = u => u.rank.w > 0 && k(u).vKind !== 2; // his second kit has one W at a time, without cans
    const doneE = u => { u.eS = 0; u.eT = 0; u.eLx = null; cd(u, 'e'); };
    return { oil: { burn, hurts, scorch, light, pour, oils, hot }, own: 'we', again: (u, q) => q === 'e' && u.eS ? u.eT + (u.eS === 1 ? k(u).eLight : 0) : 0, tags: u => [cans(u) && { a: 'w', n: u.wN ?? Math.round(k(u).wCans), t: u.wN < Math.round(k(u).wCans) ? u.wR : 0, of: w.cool(u, 'w') }], note: u => cans(u) && (u.wN ?? 2) < k(u).wCans ? `${u.wN} can${u.wN === 1 ? '' : 's'} of oil` : '',
    done: u => rest(u, k(u).rRest), /* the spin ran its course. A stun that cuts it short does not come here */
    need: u => u.stT > 0 ? 'Not while he is spinning' : '', speed: (u, v) => u.stT > 0 ? v * k(u).rWalk / 100 : u.eS === 1 ? v * (1 + k(u).eFast / 100) : v,
    tick(u) { const K = k(u);
      /* W holds cans. The cooldown only shows once both are gone. wR is the time to the next can */
      if (cans(u)) { const N = Math.max(1, Math.round(K.wCans)); if (u.wN == null || u.wN > N) u.wN = N; if (u.wN === 0 && !(u.cd.w > 0) && u.wR > 2 * T) { u.wN = N; u.wR = 0; } /* a tool emptied the cooldown */
        if (u.wN < N) { if (!(u.wR > 0)) u.wR = w.cool(u, 'w'); if ((u.wR -= T) <= 0) { u.wN++; u.wR = u.wN < N ? w.cool(u, 'w') : 0; } } u.cd.w = u.wN > 0 ? 0 : u.wR; }
      if (u.eS) { u.eT -= T; if (u.eS === 1) { if (!CL) drip(u); if (u.eT <= 0) { u.eS = 2; u.eT = K.eLight; } } else if (u.eT <= 0) doneE(u); }
      if (!(u.stT > 0)) return; u.wind = null; u.atk = Math.max(u.atk, .15); if (u.stun > 0 || u.up > 0 || u.charm || u.knock) u.stT = 0; },
    q(u, c) { const K = k(u), a = aim(u, c); move(u, 'flick', .22); cast(u, a, .22, () => { rest(u, K.qRest); show(u, 'flick'); beam(u, 'cig', a, { v: K.qFast, w: K.qWide, len: K.qLen, step(s) { for (const z of oils(u)) if (Math.hypot(z.x - s.x, z.y - s.y) < z.r) light(u, z); }, finish: s => lands(u, s.x, s.y), hit: (t, s) => lands(u, s.x, s.y) }); }); },
    w(u, c) { const K = k(u), p = at(u, c, K.wLen), a = aim(u, c); u.wN = Math.max(0, (u.wN ?? K.wCans) - 1); if (!(u.wR > 0)) u.wR = w.cool(u, 'w'); u.cd.w = u.wN > 0 ? 0 : u.wR;
      move(u, 'lob', .22); cast(u, a, .22, () => { rest(u, K.wRest); show(u, 'lob'); zone(u, 'can', p.x, p.y, K.wSize, .5, { lob: 1, end() { show(u, 'splash', { v: 'none', x: p.x, y: p.y }); pour(u, 'oil', p.x, p.y, K.wSize, K.wOil, K.wSlow); } }); }); },
    /* first press: run and pour. Second press, while pouring or a little after: the lighter, on whatever oil of his he stands in */
    e(u, c) { const K = k(u); if (u.eS) { rest(u, K.eRest); move(u, 'flick', .15); if (!CL) { const mine = oils(u).filter(z => Math.hypot(z.x - u.x, z.y - u.y) < z.r + u.r * .5); show(u, 'flick', { v: 'flare', x: u.x, y: u.y, r: 50 }); for (const z of mine) light(u, z); } doneE(u); return; }
      u.eS = 1; u.eT = K.eTime; u.eLx = null; u.cd.e = 0; show(u, 'pour'); if (!CL) drip(u); },
    /* not a cast, because he keeps walking. u.stT counts the two spins down */
    r(u, c) { const K = k(u), a = aim(u, c), T1 = K.rOil, seen = new Map(); u.stT = T1 + K.rFire; u.fx = a[0]; u.fy = a[1]; show(u, 'pour');
      zone(u, 'spill', u.x, u.y, K.rSize, T1 + K.rFire + K.rBurn, { fx: Math.atan2(a[1], a[0]), fy: K.rFire, half: T1, every: .1, run(z, all) { if (z.t < T1 && (u.dead || !(u.stT > 0))) { z.done = 1; return; }
        if (!z.said && z.t >= T1) { z.said = 1; show(u, 'breath', { v: 'none', x: z.x, y: z.y }); }
        for (const t of all()) { const d = dist(t, z) || 1, m = Math.max(0, d - t.r * .5) / d, q = spill(z, z.x + (t.x - z.x) * m, z.y + (t.y - z.y) * m); if (q.lit >= 0) { const n = seen.get(t) || 0; if (z.t >= n) { seen.set(t, z.t + .5); hurts(u, t, dm(u, n ? 'r2' : 'r'), 'r'); } } else if (q.wet >= 0) slow(t, K.rSlow / 100, .25); } } }); } }; },
  plan: ['hpmanaap1', 'msmp', 'hpap2', 'hpap1', ['apar1', 'apmrten1'], 'ap1'],
  snd: { loose: 'ash', hit: 'ashhit' }, ai: { r: ['at', 330], w: ['lead', 600, 900, .3, .7], q: ['lead', 800, 1700, .22], e: ['away', 260] },
  look: { attack: ['attack', 'attack3', 'attack2'], rest: ['smoke', 'sway'], spin: 'ult', shot: 'ash' } }));

/* ---------- 4. Snorkel, the pool kid with the water guns. Cameron's, brought over from cameron-legacy ---------- */
/* st is how many shots of her R are left, stT how long she has for them, rG the wait between two */
add('snorkel', { name: 'Snorkel', role: 'Ranged. Pool kid with two water guns', hp: 630, hpG: 107, ad: 64, adG: 3.4, armor: 27, arG: 4.5, mr: 22, mrG: 2.2, as: .7, asG: 3, ms: 330, range: 525, body: 58, regen: 3.5, mana: 350, manaG: 45, mreg: 1.6, mregG: .1, wind: .18, shot: 1900,
  passive: ['Goggles', 'Champions she hits are Revealed: her whole team sees them for a while, unless they are invisible.'], q: ['Squirt', 'Shot that stops on the first enemy hit. Recast for a second shot before the cooldown starts. The first shot marks an enemy champion. If the second one hits them too, it pops the mark and both shots together deal double damage.'], w: ['No running!', 'Slows all nearby enemies.'],
  /* her second kit (vKind 2), the one she has from the start. The first is still there: a switch in the testing tools under Practice while you play her */
  passive2: ['Soaked', 'Her abilities mark enemy champions. The next ability that hits a marked champion deals bonus damage and uses up the mark.'], q2: ['Squirt', 'Shot that stops on the first enemy hit. Recast for a second shot before the cooldown starts.'], w2: ['Wet floor', 'Throws a water bomb that damages enemies where it lands and leaves a slippery puddle. Enemy champions who move in it or walk into it slip and are stunned, once for each puddle. Standing still is safe.'],
  only: { pSee: 1, qMark: 1, qPop: 1, wLen: 1, wSlow: 1, wMore: 1, wTime: 1, pMark: 2, pDmg: 2, pUp: 2, pAd: 2, w: 2, wFar: 2, wSize: 2, wFly: 2, wStay: 2, wStun: 2, wGrace: 2 }, per: { wStun: 'wStunUp' },
  e: ['Blowback', 'Shot that damages and slows the first enemy hit. Knocks her backward. A netted champion can be attacked from much further away, and her next basic attack on them is bigger and deals double damage.'], r: ['Super soaker', 'Two shots. First: wide, slows, less damage at long range. Second: longer range, more damage the lower the target\'s health.'],
  r2: ['Super soaker', 'Two shots. First: wide, slows, less damage at long range, and leaves a mark on every champion it hits, even if it used one up. Second: longer range, more damage the lower the target\'s health.'],
  cost: { q: [40, 3], w: [50, 3], e: [45, 3], r: [80, 0] }, cd: { q: [7, 6.5, 6, 5.5, 5], w: [15, 14, 13, 12, 11], e: [15, 14, 13, 12, 11], r: [110, 95, 80] }, dmg: { q: ['Each shot', [35, 57, 79, 101, 123], { ad: .85 }], w: ['Where it lands', [50, 80, 110, 140, 170], { ad: .5 }], e: ['Damage', [80, 125, 170, 215, 260], { ad: .6 }], r: ['First shot', [95, 150, 205], { plus: .55 }], r3: ['Sniper shot', [150, 225, 300], { plus: .9, more: '20 / 25 / 30% of the health they are missing' }] },
  kit: { vKind: ['Kit (the new one is 2)', 2, ' of 2'], pSee: ['Passive Revealed lasts', 3, ' s'], pMark: ['Passive mark lasts', 4, ' s'], pDmg: ['Passive bonus damage at level 1', 45, '', [0, 400, 5]], pUp: ['Passive bonus damage each level after', 11, '', [0, 60, 1]], pAd: ['Passive bonus damage, of her damage', 40, '%'], qTime: ['Q time for the second shot', 3.5, ' s'], qGap: ['Q wait between shots', 1, ' s'], qLen: ['Q range', 970, ' units'], qWide: ['Q width', 42, ' units'], qFast: ['Q speed at the start', 2300, ''], qEnd: ['Q speed at the end of its range', 45, '%'], qCurve: ['Q slows down early (below 1) or late (above 1)', 1, ' x'], qMark: ['Q mark lasts', 4, ' s'], qPop: ['Q both shots when the mark pops', 200, '% damage', [100, 400, 5]], qRest: ['Q stands still after each shot', .1, ' s', [0, 1, .05]], wLen: ['W reaches', 450, ' units'], wSlow: ['W slow at rank 1', 35, '%'], wMore: ['W slow each rank after', 5, '%'], wTime: ['W slow lasts', 2, ' s'], wRest: ['W stands still after', .1, ' s', [0, 1, .05]],
    wFar: ['W throw range', 850, ' units'], wSize: ['W puddle size', 200, ' units'], wFly: ['W flies for, at full range', .7, ' s', [.1, 3, .05]], wStay: ['W puddle stays', 3, ' s'], wStun: ['W stun', 1, ' s', [0, 4, .05]], wStunUp: ['W stun each rank after', .15, ' s', [0, 1, .05]], wSlide: ['W slides them', 90, ' units'], wGrace: ['W time to stop when it lands on you', .25, ' s', [0, 1, .05]],
    eLen: ['E range', 610, ' units'], eWide: ['E net to each side', 95, ' units'], eFast: ['E speed', 1240, ''], eBack: ['E throws her back', 375, ' units'], eSlow: ['E slow', 50, '%'], eTime: ['E slow lasts', 1, ' s'], eSpare: ['E bigger attack reaches past the furthest net hit by', 50, ' units', [0, 400, 10]], eNet: ['E net and the bigger attack last', 4, ' s'], eAuto: ['E bigger attack', 200, '% damage', [100, 400, 5]], eShot: ['E bigger attack speed', 7000, '', [1000, 9000, 100]], eRest: ['E stands still after she lands', .05, ' s', [0, 1, .05]], rLen: ['R range, first shot', 1310, ' units'], r3Len: ['R sniper shot range', 1800, ' units'], r1Wide: ['R first shot to each side', 12, ' degrees'], r1Slow: ['R first shot slow', 40, '%'], rFar: ['R first shot at full range', 40, '% damage'], rGap: ['R wait between shots', 1.25, ' s'], rTime: ['R time for both shots', 8, ' s'], rRest: ['R stands still after each shot', .1, ' s', [0, 1, .05]] }, quiet: ['qRest', 'wRest', 'wStunUp', 'wSlide', 'eSpare', 'eRest', 'rRest'],
  make: ({ w, k, dm, at, aim, cast, rest, beam, zone, hits, cone, damage, shove, stun, slow, march, show, move, cd, dist, clamp, CL, reveal }) => {
    const shots = u => u.st > 0 ? 3 - u.st : 1, empty = u => { u.st = 0; u.stT = u.rG = 0; cd(u, 'r'); };
    const NET = 14; // how far the front of her net is ahead of its middle
    /* two signs on a champion, each { by: her id, t: seconds left }, kept by the server: snQ is the mark of her first Q, snE her net. The engine lets them run out.
       netT: her own page has just fired the big attack and the server has not said so yet */
    const mine = (u, m) => !!m && m.by === u.id && m.t > 0, soaked = (u, t) => mine(u, t.snQ), netted = (u, t) => mine(u, t.snE) && !(u.netT > 0), far = u => w.champs.find(t => t.team !== u.team && !t.dead && netted(u, t));
    /* her second kit: every ability marks a champion (the same sign snQ), and the next one that hits them uses the mark up. Gives the bonus damage, 0 without a mark. dx, dy: the way the hit came from. stay: it leaves a new mark right after using one up (first shot of R) */
    const neu = u => k(u).vKind === 2;
    const soak = (u, t, dx, dy, stay) => { if (!neu(u) || t.kind !== 'champ' || t.dead || t.inv > 0) return 0; const K = k(u), o = { t, sly: 1, x: t.x, y: t.y, dx, dy };
      if (!soaked(u, t)) { t.snQ = { by: u.id, t: K.pMark }; show(u, 'pqmark', { v: 'none', ...o }); return 0; }
      t.snQ = stay ? { by: u.id, t: K.pMark } : null; show(u, 'pqpop', { v: 'squirt', p: 'r', ...o }); return K.pDmg + K.pUp * (u.level - 1) + K.pAd / 100 * u.ad; };
    /* the puddle of her second W. Champions only, once each. Whoever stands in it as it lands gets a moment to stop. Being pushed, pulled or in the air is not walking */
    const puddle = (u, x, y, wet) => { const K = k(u), K0 = { stay: K.wStay, size: K.wSize }, slipped = new Set(), under = new Set(w.champs.filter(t => Math.hypot(t.x - x, t.y - y) < K0.size));
      zone(u, 'slip', x, y, K0.size, K0.stay, { every: T, run(z) { for (const t of w.champs) { if (t.team === u.team || t.dead || slipped.has(t)) continue;
        if (Math.hypot(t.x - x, t.y - y) >= z.r) { under.delete(t); continue; } if (under.has(t) && z.t < K.wGrace || !(t.moving || t.dash) || t.leap || t.knock || t.up > 0 || t.stun > 0 || t.inv > 0) continue;
        slipped.add(t); const p = t.dash || (t.path && t.path[0] ? { dx: t.path[0].x - t.x, dy: t.path[0].y - t.y } : { dx: t.fx, dy: t.fy }), l = Math.hypot(p.dx, p.dy) || 1, dx = p.dx / l, dy = p.dy / l;
        shove(t, dx, dy, K.wSlide, { v: 520, ease: 1 }); stun(t, K.wStun + K.wStunUp * Math.max(0, u.rank.w - 1)); show(u, 'pwslip', { v: 'none', t, sly: 1, x: t.x, y: t.y, dx, dy });
        /* one W counts as one hit for the mark, so the bomb and the slip never set each other off */
        if (!wet.has(t)) { const more = soak(u, t, dx, dy); if (more) damage(u, t, more, { spell: 1 }); } } } }); };
    return { own: 'qr', again: (u, q) => q === 'q' ? Math.max(0, u.qT) : q === 'r' && u.st > 0 ? u.stT : 0, gap: (u, q) => q === 'q' ? u.qG : q === 'r' ? u.rG || 0 : 0, tags: u => { const q = w.champs.find(t => !t.dead && soaked(u, t)), e = far(u), K = k(u); return [q && (neu(u) ? { a: 'passive', t: q.snQ.t, of: K.pMark } : { a: 'q', t: q.snQ.t, of: K.qMark }), e && { a: 'e', t: e.snE.t, of: K.eNet }, u.st > 0 && { a: 'r', n: u.st }]; },
    lit: (u, q) => q === 'q' && u.qT > 0 && w.champs.some(t => !t.dead && soaked(u, t)), note: u => u.st > 0 ? `Super soaker shot ${shots(u)} of 2` : '',
    dealt(u, t) { if (t.kind === 'champ' && !neu(u)) { t.wetT = Math.max(t.wetT || 0, k(u).pSee); reveal(t, k(u).pSee); } /* wet is only how they look */ }, done: u => { if (u.st > 0) empty(u); }, fatal(u) { if (u.st > 0) empty(u); return false; },
    /* the netted champion: she reaches them from further away, and the next basic attack on them is the big one. It is used up as it leaves the gun */
    /* That reach follows from the E: the furthest apart they can be after a net that just hit (a shot starts 40 units in front of her, flies its range, catches whoever its front or its far corner touches,
       and she is thrown back), and a little more. Attack range counts from edge to edge, so both bodies come off */
    far, stretch: (u, t) => { if (!netted(u, t)) return 0; const K = k(u), apart = Math.hypot(40 + K.eLen + NET + t.r + K.eBack, K.eWide + t.r / 2); return Math.max(0, apart + K.eSpare - u.r - t.r - u.range); }, power: (u, t, d) => netted(u, t) ? d * k(u).eAuto / 100 : d,
    loosed(u, t, s) { if (!netted(u, t)) return; s.big = 1; s.v = k(u).eShot; show(u, 'pabig', { v: 'none' }); if (CL) u.netT = .6; else t.snE = null; }, landed(u, t, d, s) { if (s && s.big) show(u, 'pabighit', { v: 'none', x: t.x, y: t.y }); },
    /* bots: the second Q once the first has landed, sooner if it left a mark, and the big attack before anything else */
    leads: 'q', wait: (u, q, t) => q === 'q' && u.qT > 0 ? !soaked(u, t) && u.qT > k(u).qTime - 1.1 : q === 'r' && u.st > 0 ? Math.random() > .35 : netted(u, t) && !(u.atk > .3) && dist(u, t) < w.rangeTo(u, t) + u.r + t.r,
    tick(u) { if (u.netT > 0) u.netT -= T; if (u.rG > 0 && (u.rG -= T) <= 0) { u.rG = 0; if (u.sbuf && u.sbuf.k === 'r') { const c = u.sbuf; u.sbuf = null; w.send(u.pid, c); } } },
    /* how far the sniper shot will go from here, for the line on the street */
    scope: u => k(u).r3Len,
    q(u, c) { const K = k(u), two = u.qT > 0; if (two) cd(u, 'q'); else { u.qT = K.qTime; u.qG = K.qGap; u.cd.q = 0; } show(u, 'ppump'); move(u, 'squirt', .2); cast(u, aim(u, c), .2, () => { rest(u, K.qRest); const a = aim(u, c); show(u, two ? 'pq2' : 'pq'); beam(u, 'squirt', a, { v: K.qFast, w: K.qWide, len: K.qLen, step(s) { s.v = K.qFast * (1 - (1 - K.qEnd / 100) * Math.min(1, (s.gone || 0) / Math.max(1, K.qLen)) ** Math.max(.05, K.qCurve)); }, hit(t) { const alt = neu(u), pop = !alt && two && soaked(u, t), at = { x: t.x, y: t.y, dx: a[0], dy: a[1] }; const first = !alt && !two && t.kind === 'champ'; show(u, 'pqhit', { v: 'squirt', ...at, hush: pop || first || (alt && t.kind === 'champ') ? 1 : 0 }); // the mark and the pop have their own sound
        /* the first shot did its damage already, so the second one brings all the rest */
        if (pop) { t.snQ = null; show(u, 'pqpop', { v: 'squirt', p: 'r', ...at }); } else if (first) { t.snQ = { by: u.id, t: K.qMark }; show(u, 'pqmark', { v: 'none', ...at }); }
        damage(u, t, dm(u, 'q') * (pop ? Math.max(1, 2 * K.qPop / 100 - 1) : 1) + soak(u, t, a[0], a[1]), { spell: 1 }); } }); }); },
    /* the zone is only the rings on the street, the slow happens at once */
    w(u, c) { const K = k(u);
      if (neu(u)) { const p = at(u, c, K.wFar), a = aim(u, c), fly = K.wFly * (.5 + .5 * Math.min(1, Math.hypot(p.x - u.x, p.y - u.y) / Math.max(1, K.wFar)));
        move(u, 'blast', .15); cast(u, a, .15, () => { rest(u, K.wRest); show(u, 'pwlob', { v: 'none' }); zone(u, 'wbomb', p.x, p.y, K.wSize, fly, { lob: 1, end() { const wet = new Set(); show(u, 'pwland', { v: 'splash', x: p.x, y: p.y, n: 26 });
          hits(u, p.x, p.y, K.wSize, t => { wet.add(t); const l = dist(t, p) || 1; damage(u, t, dm(u, 'w') + soak(u, t, (t.x - p.x) / l, (t.y - p.y) / l), { spell: 1 }); }); puddle(u, p.x, p.y, wet); } }); }); return; }
      move(u, 'whistle', .15); cast(u, [u.fx, u.fy], .15, () => { rest(u, K.wRest); const by = Math.min(95, K.wSlow + K.wMore * Math.max(0, u.rank.w - 1)) / 100; show(u, 'pw'); zone(u, 'toot', u.x, u.y, K.wLen, .6, {}); hits(u, u.x, u.y, K.wLen, t => { slow(t, by, K.wTime); if (t.kind === 'champ' && !(t.inv > 0)) show(u, 'pmope', { v: 'toot', t, sly: 1, x: t.x, y: t.y }); }); }); },
    /* the shot goes to the cursor, she goes the other way. It catches as wide and as flat as the net is drawn, and only until the net is half faded: the picture flies on a little (past in fx/snorkel.js) */
    e(u, c) { const K = k(u), a = aim(u, c); move(u, 'blast', .12); cast(u, a, .12, () => { show(u, 'pe');
      beam(u, 'blob', a, { v: K.eFast, w: NET, flat: K.eWide, len: K.eLen, hit(t) { show(u, 'pehit', { v: 'squirt', p: 'e', x: t.x, y: t.y, dx: a[0], dy: a[1] }); slow(t, K.eSlow / 100, K.eTime); if (t.kind === 'champ') { t.snE = { by: u.id, t: K.eNet }; show(u, 'penet', { v: 'none', x: t.x, y: t.y }); } damage(u, t, dm(u, 'e') + soak(u, t, a[0], a[1]), { spell: 1 }); } });
      u.path = null; if (u.order && u.order.k !== 'attack') u.order = null; u.dash = { dx: -a[0], dy: -a[1], left: Math.max(1, march(u, -a[0], -a[1], K.eBack)), v: 1300, step() { if (u.dash.left <= .01) rest(u, K.eRest); } }; }); },
    r(u, c) { const K = k(u), a = aim(u, c), n = shots(u); if (n === 1) { u.st = 1; u.stT = K.rTime; u.rG = K.rGap; u.cd.r = 0; } else empty(u);
      if (n === 1) { const deg = K.r1Wide, by = K.r1Slow / 100, len = K.rLen; show(u, 'ppump'); move(u, 'soak', .2); cast(u, a, .2, () => { rest(u, K.rRest); show(u, 'pr1', { v: 'spray', p: 'rs', dx: a[0], dy: a[1], r: len, deg, n });
        let wet = null; cone(u, u.x, u.y, a[0], a[1], len, deg, t => { if (!wet || (t.kind === 'champ' && wet.kind !== 'champ')) wet = t; const far = clamp((Math.max(0, dist(t, u) - t.r) - 120) / Math.max(1, len - 120), 0, 1); if (by) slow(t, by, 1.5); damage(u, t, dm(u, 'r') * (1 - (1 - K.rFar / 100) * far) + soak(u, t, a[0], a[1], 1), { spell: 1 }); });
        if (wet) show(u, 'prhit', { v: 'none', t: wet, x: wet.x, y: wet.y }); /* one splash for everyone it hit */ }); return; }
      show(u, 'pr3c'); move(u, 'ult', .55); cast(u, a, .55, () => { rest(u, K.rRest); show(u, 'pr3'); beam(u, 'snipe', a, { v: 4200, w: 50, len: K.r3Len, big: 1, hit(t) { const miss = [.2, .25, .3][Math.max(1, u.rank.r) - 1] * (t.max - t.hp); show(u, 'pr3hit', { v: 'squirt', p: 'r', x: t.x, y: t.y, dx: a[0], dy: a[1] }); damage(u, t, dm(u, 'r3') + (t.kind === 'champ' ? miss : Math.min(400, miss)) + soak(u, t, a[0], a[1]), { spell: 1 }); } }); }); u.cast.big = 1; } }; },
  plan: ['adl2', 'mshaste', 'adlhaste1', 'adcritl1', 'adpen1', ['adar2', 'admr1']],
  snd: { loose: 'sa', hit: 'sh' }, ai: { r: ['lead', 1150, 4200, .3, .9, 'low'], w: ['at', 420, 0, 0, .6], e: ['lead', 600, 1240, .12, .6], q: ['lead', 900, 1700, .2] }, ai2: { w: ['lead', 800, 1200, .2, .6] },
  look: { attack: ['attack'], rest: ['twirl', 'flair'], shot: 'water' } });

/* ---------- 5. Goro (key nue), the monkey with a snake for a tail, who brings the storm. Cameron's ---------- */
/* his R leap: up fast, hangs at the top, then drops like a stone. Gives [how far along, how high] for k from 0 to 1 */
const SKY = k => {
  const e = q => 1 - (1 - q) ** 3;
  if (k < .25) return [.35 * e(k / .25), e(k / .25)];
  if (k < .6) {
    const q = (k - .25) / .35;
    return [.35 + .35 * q, 1 + .06 * Math.sin(q * Math.PI)];
  }
  const q = (k - .6) / .4;
  return [.7 + .3 * q, 1 - q ** 3];
};

add('nue', { name: 'Goro', role: 'Fighter. Lunges in and bites', hp: 640, hpG: 105, ad: 64, adG: 3.3, armor: 32, arG: 4.5, mr: 26, mrG: 2.2, as: .68, asG: 2.8, ms: 340, range: 150, body: 64, regen: 5, mana: 300, manaG: 40, mreg: 1.6, mregG: .08, wind: .2,
  passive: ['Frenzy', 'Basic attacks within a few seconds of each other give attack speed, stacking up to 5 times.'], q: ['Lunge', 'After a short wind up, lunge forward. Minions and monsters on the way take the full damage. Bites the first enemy champion hit, dealing damage, holding them in place briefly and healing him. If he hits nothing, he slides a little further and is slowed for a moment.'], w: ['Screech', 'Removes slows from him and gives a burst of movement speed. For a few seconds, his basic attacks deal more damage to everyone in front of him and all his damage heals him. Nearby enemies take damage.'],
  e: ['Sting', 'After a wind up, strikes a target area, damaging and stunning enemies in a small circle. The further away it is, the longer it takes to land.'], r: ['Thunderfall', 'Leap into the air and can\'t be targeted, then crash down at the target area, damaging and stunning enemies there.'],
  cost: { q: [20, 0], w: [25, 0], e: [20, 0], r: [50, 0] }, cd: { q: [12, 11, 10, 9, 8], w: [14, 13, 12, 11, 10], e: [13, 12, 11, 10, 9], r: [100, 85, 70] }, dmg: { q: ['Bite', [85, 125, 165, 205, 245], { ad: .9 }], w: ['Scream', [40, 65, 90, 115, 140], { ad: .3 }], e: ['Tail', [60, 95, 130, 165, 200], { ad: .6 }], r: ['The crash', [200, 320, 440], { ad: .8 }] },
  kit: { pUp: ['Passive each', 8, '% attack speed'], pTime: ['Passive lasts', 3, ' s'], qWind: ['Q coils for', .15, ' s'], qLen: ['Q lunge', 320, ' units'], qFast: ['Q speed', 2300, ''], qHold: ['Q bite holds', .6, ' s'], qSlide: ['Q slide when it misses', 150, ' units'], qMiss: ['Q miss slows him', 30, '%'], qMissT: ['Q miss slow lasts', 1, ' s'], qHeal: ['Q bite heals', 60, '%'], qRest: ['Q stands still after the lunge', .1, ' s', [0, 1, .05]], wTime: ['W lasts', 5, ' s'], wDmg: ['W attack damage', 30, '%'], wReach: ['W attacks reach', 215, ' units'], wSpill: ['W attacks deal to the others', 100, '%'], wHeal: ['W heals', 20, '%'], wSize: ['W size', 300, ' units'], wFast: ['W movement speed', 25, '%'], wFastT: ['W speed lasts', 1.25, ' s'], wWind: ['W screeches after', .1, ' s', [0, 1, .05]],
    eWind: ['E tail cocks for', .12, ' s', [.05, 1, .01]], eFar: ['E takes longer at full range by', .18, ' s', [0, 1, .01]], eLock: ['E stays planted', .15, ' s'], eLen: ['E range', 420, ' units'], eMin: ['E closest spot', 160, ' units'], eSize: ['E circle size', 122, ' units'], eStun: ['E stun', .75, ' s'], rLen: ['R range', 750, ' units'], rWind: ['R crouch', .3, ' s'], rFall: ['R time in the air', .6, ' s'], rHigh: ['R height', 650, ' units'], rWide: ['R crash size', 320, ' units'], rStun: ['R stun', 1, ' s'], rRest: ['R stands still after the crash', .1, ' s', [0, 1, .05]] }, quiet: ['qRest', 'rRest'],
  make: ({ w, k, dm, aim, cast, rest, jump, hits, cone, damage, heal, slow, stun, hold, show, move, at, zone, march, dist, clamp, CL }) => { const up = u => { u.force = Math.min(5, (u.force || 0) + 1); u.forceT = k(u).pTime; };
    /* a basic attack lands. While W lasts it hits everyone the red slash passes, half a circle in front of him. The others take the same damage, without crits or what items do on a hit */
    const landed = (u, t, d) => { up(u); if (u.wT > 0) cone(u, u.x, u.y, u.fx, u.fy, k(u).wReach, 80, o => { if (o !== t) damage(u, o, d * k(u).wSpill / 100); }); };
    /* Q goes through minions and monsters: each takes the damage once. The page only remembers them, so that it knows this was no miss */
    const rake = u => { const D = u.dash; for (const t of w.units) if ((t.kind === 'minion' || t.kind === 'monster') && foe(u, t) && !D.raked.has(t) && dist(u, t) < u.r + t.r + 10) { D.raked.add(t); damage(u, t, dm(u, 'q'), { spell: 1 }); } };
    const foe = (u, t) => t.team !== u.team && !t.dead && !(t.inv > 0) && w.sees(u.team, t);
    const screech = u => { const r = k(u).wSize; show(u, 'roar', { v: 'ring', r, tint: '#ff6a4a' }); hits(u, u.x, u.y, r, t => { damage(u, t, dm(u, 'w'), { spell: 1 }); }); };
    return {
    rate: u => u.as + u.def.as * k(u).pUp / 100 * (u.force || 0), tags: u => [u.force > 0 && { a: 'passive', n: u.force, t: u.forceT, of: k(u).pTime }, u.wT > 0 && { a: 'w', t: u.wT, of: k(u).wTime }, u.slow > 0 && u.qMissT > 0 && { a: 'q', t: Math.min(u.slow, u.qMissT), of: k(u).qMissT, bad: 1 }], note: u => [u.force ? `Frenzy ${u.force} of 5` : '', u.wT > 0 ? 'Worked up' : ''].filter(Boolean).join(', '), landed,
    power: (u, t, d) => u.wT > 0 ? d * (1 + k(u).wDmg / 100) : d, drain: u => u.wT > 0 ? k(u).wHeal : 0, down(u) { u.wGo = 0; }, tick(u) { if (u.wGo > 0 && (u.wGo -= T) <= 1e-6) { u.wGo = 0; screech(u); } if (u.wT > 0) u.wT -= T; if (u.wFastT > 0) u.wFastT -= T; if (u.qMissT > 0) u.qMissT -= T; }, speed: (u, v) => u.wFastT > 0 ? v * (1 + k(u).wFast / 100) : v,
    /* like a wolf: he coils, then goes the full length, unless he runs into a champion on the way */
    q(u, c) { const K = k(u), a = aim(u, c); u.fx = a[0]; u.fy = a[1]; move(u, 'lunge', K.qWind); show(u, 'coil', { v: 'none' }); cast(u, a, K.qWind, () => { show(u, 'rush', { v: 'none', dx: a[0], dy: a[1] }); u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
      u.dash = { dx: a[0], dy: a[1], left: Math.max(1, march(u, a[0], a[1], K.qLen)), v: K.qFast, raked: new Set(), step() { if (u.dash.skid) { u.dash.v = Math.max(260, u.dash.v * .9); if (u.dash.left <= .01) rest(u, K.qRest); return; } /* missed: sliding to a stop, slower every step */ rake(u); const t = w.champs.find(t => foe(u, t) && dist(u, t) < u.r + t.r + 10);
        if (!t) { if (u.dash.left <= .01) { if (u.dash.raked.size) { rest(u, K.qRest); return; } if (!u.dash.missed) { u.dash.missed = 1; slow(u, K.qMiss / 100, K.qMissT); u.qMissT = K.qMissT; } const more = march(u, a[0], a[1], K.qSlide); if (more > 5) { u.dash.left = more; u.dash.v = K.qFast * .55; u.dash.skid = 1; move(u, 'skid', .05); show(u, 'skid', { v: 'none', dx: a[0], dy: a[1] }); } else rest(u, K.qRest); } return; } u.dash.left = 0; rest(u, K.qRest); u.fx = t.x - u.x; u.fy = t.y - u.y; const d = Math.hypot(u.fx, u.fy) || 1; u.fx /= d; u.fy /= d;
        hold(t, K.qHold); move(u, 'bite', .12); show(u, 'bite', { v: 'none', x: t.x, y: t.y, dx: u.fx, dy: u.fy }); if (!CL) { const hp = t.hp; damage(u, t, dm(u, 'q'), { spell: 1 }); heal(u, Math.max(0, hp - t.hp) * K.qHeal / 100); } } }; }); },
    /* never stops him: he keeps walking, and wGo counts down to the screech, which comes from wherever he is then */
    w(u) { const K = k(u); u.wT = K.wTime; u.slow = 0; u.slowBy = 0; u.slows = null; u.wFastT = K.wFastT; /* shakes off slows and gets a burst of speed */ move(u, 'screech', Math.max(.05, K.wWind)); show(u, 'inhale', { v: 'none' }); u.wGo = K.wWind; if (!(u.wGo > 0)) screech(u); },
    /* a circle where the cursor is. The tail comes over his head, so it lands on a spot, not in a line. Three moves reach near, middle and far: the closest one plays. The further the spot, the later it lands (wait): eWind up close, eFar more at full range. The move, the circle and the hit all go by it */
    e(u, c) { const K = k(u), a = aim(u, c), d = clamp(a[2], K.eMin, K.eLen), wait = K.eWind + K.eFar * clamp((d - K.eMin) / Math.max(1, K.eLen - K.eMin), 0, 1), p = { x: u.x + a[0] * d, y: u.y + a[1] * d }, reach = [200, 300, 400], n = reach.reduce((b, r, i) => Math.abs(r - d) < Math.abs(reach[b] - d) ? i : b, 0); u.fx = a[0]; u.fy = a[1];
      move(u, 'sting' + (n + 1), wait); show(u, 'tail', { v: 'none' }); zone(u, null, p.x, p.y, K.eSize, wait, {}); cast(u, a, wait, () => { show(u, 'slap', { v: 'blast', x: p.x, y: p.y, r: K.eSize, tint: '#f3ecc8' }); hits(u, p.x, p.y, K.eSize, t => { damage(u, t, dm(u, 'e'), { spell: 1 }); stun(t, K.eStun); }); cast(u, a, K.eLock, () => {}); /* the tail stays planted a moment, and so does he */ }); },
    /* a crouch where he stands, then up into the sky where nothing can touch him, a moment at the top, and down as a bolt. The circle on the street shows where */
    r(u, c) { const K = k(u), a = aim(u, c), p = at(u, c, K.rLen); u.fx = a[0]; u.fy = a[1]; move(u, 'skyfall', K.rWind + K.rFall); show(u, 'charge', { v: 'none' }); zone(u, null, p.x, p.y, K.rWide, K.rWind + K.rFall, {});
      cast(u, a, K.rWind, () => { u.inv = K.rFall; show(u, 'rise', { v: 'none' }); jump(u, () => p, K.rFall, K.rHigh, () => { u.inv = 0; rest(u, K.rRest); show(u, 'thunder', { v: 'blast', x: u.x, y: u.y, r: K.rWide, tint: '#9fd8ff' }); hits(u, u.x, u.y, K.rWide, t => { damage(u, t, dm(u, 'r'), { spell: 1 }); stun(t, K.rStun); }); }, SKY); }); u.cast.big = 1; } }; },
  plan: ['hpadhaste1', ['msar', 'msmrten'], 'hpad1', 'hpad2', ['adar2', 'admrten1'], 'adls2'],
  snd: { wind: 'nswing', swing: 'nattack' }, ai: { q: ['at', 320, 0, .15, .7], e: ['at', 420, 0, .22], w: ['at', 280], r: ['at', 700, 0, .9, 1, 'low'] },
  look: { attack: ['attack', 'attack2'], tail: 1 /* its end can light up and leaves a trail, see E in fx/goro-cel.js */ } });

/* ---------- 6. Gimbal, a laser arm on wheels. Stage 1.5: the rules, drawn as a stand-in capsule. The plan:
   people/Omie/designs/gimbal.md ---------- */
const GIMBAL_NAME = 'Gimbal',
  GIMBAL_NEAR = 90;
/* Gimbal's longer reach. u.lk: whom he is locked onto, u.ext: how much further he reaches now, u.lkG: seconds the lock has left without contact, u.lkA: where the arm points (radians).
   How much further than his attack range he can hit t. pReach 1: never, 2: only the one he is locked onto, 3: whoever stands in the cone round his arm. The rules, the arm and the marks on the street all ask this */
const TURN = Math.PI * 2;
const apart = (a, b) => {
  const d = Math.abs(a - b) % TURN;
  return d > Math.PI ? TURN - d : d;
};

const inArm = (u, t) => apart(Math.atan2(t.y - u.y, t.x - u.x), u.lkA || 0) <= (u.def.kit.pCone * Math.PI) / 360;

// GIVE: the one tolerance, for shooting and for keeping the lock. He often stands exactly on the edge (shot from as far
// as he can, then drove back), and there a rounded number from the server must not send him driving in
const GIVE = 2;
const OWE = 25;

const stretch = (u, t) => {
  const m = u.def.kit.pReach;
  if (m < 2 || !(u.lkG > 0) || !t || t.kind === 'building') return 0;
  return (m === 2 ? u.lk === t : inArm(u, t)) ? (u.ext || 0) + GIVE : 0;
};

add('gimbal', {
  name: GIMBAL_NAME,
  role: 'Marksman. Fast bolts that fire faster the more they land',
  hp: 620,
  hpG: 100,
  ad: 54,
  adG: 2.5,
  armor: 24,
  arG: 4.2,
  mr: 19,
  mrG: 2.1,
  as: .65,
  asG: 2,
  ms: 330,
  range: 550, // pHead + pShot below: how far his head reaches out, and how far it shoots. reach() adds them up, this is only what he starts with
  body: 56,
  regen: 3.5, mana: 350, manaG: 45, mreg: 1.6, mregG: .1,
  wind: .15,
  passive: [
    'Emitters',
    'Every attack that lands on anything lights one of six emitters, and each one lit makes him attack faster. When he stops landing them they go dark one by one. His range starts at his head: he reaches out with it and shoots from there. His arm also stays on whoever he shot last: driving away from them stretches it, so he can keep shooting them from further out.'
  ],
  q: [
    'Overload',
    'Resets his attack. The next one hits harder for every lit emitter, and harder still the more health they are missing. The emitters stay lit, and landing it lights one more.'
  ],
  w: [
    'Meltdown',
    'Draws a laser across the street, straight away from him to where you point when you press it, while he keeps driving. It goes through everyone and through walls, and hits each enemy once as it passes. The street it melts turns to tar, which slows enemies standing in it.'
  ],
  e: [
    'Paddle',
    'Hold to aim: where you point is the middle of the swing. Pull the mouse to one side to choose which way he swings, then let go. His head sweeps through the cone while he keeps driving, hits every enemy once and knocks them the way it swings. It slows them for a moment, and everyone E hit gets stuck when they touch his tar, also when he melts it afterwards. Use Meltdown while you aim and he swings at once, then draws the laser where you pointed when you pressed it. Press S to call it off, or Esc.'
  ],
  r: [
    'Convergence',
    'Opens his barrel for 6 seconds. His basic attacks become lasers that hit at once and go on far past the target, through everyone on the line. He drives, builds emitters and uses everything else as usual. Q fires one much wider beam.'
  ],
  cost: { q: [40, 3], w: [45, 3], e: [50, 3], r: [80, 0] }, cd: { q: [10, 9, 8, 7, 6], w: [9, 8.5, 8, 7.5, 7], e: [16, 15, 14, 13, 12], r: [100, 85, 70] },
  /* the cards of the new kit (kitNew 2): the words, and rows instead of the ones made from dmg and kit. [label, value by rank, what follows it] */
  alt: d => {
    const K = d.kit;
    if (K.kitNew !== 2) return null;
    const by = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    const dmg = (label, q, n) => ({ n: label, v: by(n, i => K[`n${q}Dmg`] + K[`n${q}Up`] * i), dmg: 1, ad: K[`n${q}Ad`] / 100 });
    const row = (n, v, u = '') => ({ n, v: Array.isArray(v) ? v : [v], u });
    return {
      passive: [
        'Telescoping joints',
        'His range starts at his head: he reaches out with it and shoots from there. After he shoots somebody, driving away from them stretches his arm, so he can keep shooting them from further out. Driving toward them pulls it back in. Shooting somebody else starts over, and it ends when they stay out of reach for a moment.'
      ],
      q: [
        'Overload',
        'Always on: every attack that lands lights one of six emitters, and each one lit makes him attack faster. When he stops landing them they go dark one by one. Use it to reset his attack: the next one is a beam that goes on past the target, through everyone on the line, and hits harder for every lit emitter. Everyone behind a champion or a monster takes all of the damage, everyone behind a minion takes less. A beam through two or more champions hits each of them harder and lights more emitters.'
      ],
      w: d.w,
      e: [
        'Paddle',
        'Sweeps his head through a quarter turn that ends where you point, while he keeps driving. It comes from the side of the nearest enemy champion. Everyone it catches is carried round onto the line you point at, then slides straight out along it. It slows them for a moment, and everyone E hit gets stuck when they touch his tar. Use Meltdown while he sweeps and he draws the laser right after, where you pointed when you pressed it. His next shot is ready as the sweep ends.'
      ],
      r: [
        'Convergence',
        'Opens his barrel for 6 seconds. His attacks become lasers that hit at once and go on far past the target, through everyone on the line. Every sixth one is much wider. Every champion a laser hits charges a last shot. Use it again to aim that shot at the mouse, or it goes off at the last champion he hit when the time runs out. A stun while he aims stops it.'
      ],
      cd: { e: by(5, i => Math.max(.5, K.neCd - K.neCdUp * i)) },
      rows: {
        passive: [row('Head reaches past his body by', K.pHead, ' units'), row('Head shoots', K.pShot, ' units'), row('Arm stretches up to', K.pMax, ' units')],
        q: [
          dmg('Each lit emitter', 'q', 5),
          row('Attacks a second with none lit', d.as, '/s'),
          row('Attacks a second per emitter', K.nqPerUp ? by(5, i => +(K.nqPer + K.nqPerUp * i).toFixed(3)) : K.nqPer, '/s'),
          row('Emitters stay lit after the last hit', K.nqHold, ' s'),
          row('Behind a minion', K.nqMin, '%'),
          row('Two or more champions take', K.nqLine, '% more'),
          row('Beam reaches', K.nqLen, ' units'),
          row('Beam width', K.nqWide, ' units'),
          row('Waits for the next attack', K.qLast, ' s')
        ],
        e: [dmg('Damage', 'e', 5), row('Reach', K.neReach, ' units'), row('Slides them out', K.neOut, ' units'), row('Stuck in tar, slow', K.eCatch, '%'), row('Stuck in tar for', K.eCatchT, ' s'), row('Slows whoever it hits by', K.eSlow, '%'), row('Slows for', K.eSlowT, ' s'), row('Then tar sticks within', K.eThen, ' s')],
        r: [
          dmg('Last shot', 'r', 3),
          row('Last shot, each charge', K.nrPer, '% more'),
          row('Last shot, at most', K.nrMax, '% more'),
          row('Last shot aims for', K.nrAim, ' s'),
          row('Last shot width', K.nrWide, ' units'),
          row('Lasts', K.rTime, ' s'),
          row('Lasers reach', K.rLen, ' units'),
          row('Others on the line take', K.rSide, '%')
        ]
      }
    };
  },
  dmg: { q: ['Each lit emitter', [14, 19, 24, 29, 34], { ad: .1 }], w: ['Damage', [70, 110, 150, 190, 230], { ad: .6 }], e: ['Damage', [90, 130, 170, 210, 250], { ad: .6 }] },
  kit: { pHead: ['Passive head reaches past his body by', 185, ' units', [0, 300, 5]], pShot: ['Passive head shoots', 365, ' units', [100, 900, 5]], // his range is the two together
    pPer: ['Passive attacks a second per emitter', .115, '/s', [0, .4, .005]], pWait: ['Passive stays lit after the last hit', 2.5, ' s'], pDrop: ['Passive then one goes dark every', .5, ' s'], pBolt: ['Passive bolt speed', 3000, ''],
    pMax: ['Passive arm stretches up to', 150, ' units', [0, 250, 5]], pReach: ['Passive reach: 1 off, 2 target, 3 cone', 2, ' of 3'], pGain: ['Passive stretch for each unit driven away', 1, '', [0, 2, .05]], pGrace: ['Passive lock lasts without contact', .75, ' s', [.1, 3, .05]], pCone: ['Passive cone, only with reach 3', 60, ' degrees', [10, 180, 5]], pTurn: ['Passive cone turns, only with reach 3', 90, ' degrees a second', [0, 720, 10]],
    qExec: ['Q missing health per emitter', 1.5, '%'], qLast: ['Q waits for the next attack', 6, ' s'],
    wWind: ['W wind up', .12, ' s', [.05, .4, .01]], wLen: ['W length', 600, ' units', [400, 900, 10]], wWide: ['W width', 220, ' units', [120, 350, 5]], wSweep: ['W laser takes', .25, ' s', [.1, .6, .01]], wLast: ['W tar lasts', 2, ' s', [1, 4, .1]], wSlow: ['W tar slow', 30, '%', [10, 60, 1]],
    eWind: ['E wind up', .19, ' s', [.05, .3, .01]], eReach: ['E reach', 450, ' units', [260, 525, 5]] /* further than that his arm is not long enough at the size he is drawn (ANIM.size in gimbal.js) */, eArc: ['E swings through', 90, ' degrees', [15, 180, 1]], eTime: ['E swing takes', .15, ' s', [.05, .25, .01]], eKnock: ['E knock', 300, ' units', [100, 500, 10]], eOut: ['E knock leans outward', 0, ' degrees', [0, 45, 1]], eKnockV: ['E knock speed', 1300, '', [600, 2400, 50]], eCatch: ['E stuck in tar, slow', 70, '%', [40, 90, 1]], eCatchT: ['E stuck in tar for', .8, ' s', [.3, 1.5, .05]], eSlow: ['E slows whoever it hits by', 35, '%', [0, 80, 1]], eSlowT: ['E slows for', 1.25, ' s', [.1, 3, .05]], eThen: ['E then tar sticks within', 1.5, ' s', [.2, 4, .1]], eRec: ['E arm settles in', .29, ' s', [.05, .3, .01]], eDrag: ['E mouse pull to pick a side', 14, ' pixels', [4, 60, 1]],
    /* the new kit, to try with kitNew 2. Everything that starts with n belongs to it, the letter after it is the key */
    kitNew: ['Kit: 1 today, 2 new', 1, ' of 2', [1, 2, 1]],
    nqPer: ['New Q attacks a second per emitter', .115, '/s', [0, .4, .005]], nqPerUp: ['New Q more of that per rank', 0, '/s', [0, .1, .005]], nqHold: ['New Q emitters stay lit after the last hit', 2.5, ' s', [.5, 6, .1]], nqDrop: ['New Q then one goes dark every', .5, ' s', [.1, 2, .05]],
    nqWind: ['New Q beam winds up for at least', .15, ' s', [0, .4, .01]], nqLen: ['New Q beam reaches', 800, ' units', [500, 1200, 10]], nqWide: ['New Q beam width', 50, ' units', [10, 200, 5]], nqDmg: ['New Q damage per emitter', 14, '', [0, 60, 1]], nqUp: ['New Q more of that per rank up', 5, '', [0, 20, 1]], nqAd: ['New Q your damage per emitter', 10, '%', [0, 30, 1]], nqMin: ['New Q share behind a minion', 60, '%', [0, 100, 5]], nqLine: ['New Q two or more champions take more', 50, '%', [0, 100, 5]], nqMore: ['New Q emitters for each further champion', 1, '', [0, 3, 1]],
    neWind: ['New E wind up', .15, ' s', [.05, .4, .01]], neTime: ['New E sweep takes', .15, ' s', [.05, .4, .01]], neArc: ['New E sweeps through', 90, ' degrees', [30, 180, 5]], neReach: ['New E reach', 400, ' units', [250, 525, 5]], neDmg: ['New E damage', 90, '', [0, 300, 5]], neUp: ['New E more damage per rank up', 40, '', [0, 100, 5]], neAd: ['New E your damage', 60, '%', [0, 200, 5]], neOut: ['New E slides them out', 200, ' units', [0, 400, 10]], neOutV: ['New E slide speed', 1300, '', [400, 2400, 50]], neCd: ['New E cooldown', 16, ' s', [1, 40, .5]], neCdUp: ['New E cooldown less per rank up', 1, ' s', [0, 4, .25]],
    nrSix: ['New R one wide laser every', 6, ' lasers', [2, 12, 1]], nrGap: ['New R again only after', .5, ' s', [0, 2, .05]], nrAim: ['New R last shot aims for', .5, ' s', [.1, 1.5, .05]], nrLen: ['New R last shot reaches', 850, ' units', [400, 1500, 25]], nrWide: ['New R last shot width', 220, ' units', [40, 500, 10]], nrDmg: ['New R last shot damage', 100, '', [0, 600, 5]], nrUp: ['New R more of that per rank up', 75, '', [0, 300, 5]], nrAd: ['New R last shot your damage', 60, '%', [0, 200, 5]], nrPer: ['New R last shot more per charge', 8, '%', [0, 30, 1]], nrMax: ['New R last shot at most', 100, '% more', [0, 300, 10]],
    rTime: ['R lasts', 6, ' s', [2, 15, .5]], rLen: ['R beam reaches', 850, ' units', [400, 1500, 25]], rSide: ['R others on the line take', 70, '%', [0, 100, 5]], rLine: ['R beam width', 30, ' units', [10, 160, 5]], rBeam: ['R Q beam width', 40, ' units'], rBeamPer: ['R Q beam width per emitter', 14, ' units'] },
  make: ({ w, CL, k, dm, aim, cast, send, zone, hits, damage, slow, shove, show, move, dist, free }) => {
    const TAU = Math.PI * 2;
    const MAX = 6;
    const wrap = a => {
      a %= TAU;
      return a < 0 ? a + TAU : a;
    };
    /* the full width of Q's beam in R. The hit and the drawing both use this */
    const wide = (u, n) => k(u).rBeam + k(u).rBeamPer * n;

    /* ---------- the new kit (kitNew 2) ---------- */
    const neo = u => k(u).kitNew === 2;
    /* a damage of the new kit from its sliders: 'q' reads nqDmg, nqUp and nqAd */
    const deals = (u, q) => {
      const K = k(u);
      return K[`n${q}Dmg`] + K[`n${q}Up`] * (Math.max(1, u.rank[q]) - 1) + (K[`n${q}Ad`] / 100) * u.ad;
    };
    /* somebody touches a line that starts at x, y. half: half its width */
    const onLine = (x, y, dx, dy, len, half, q) => {
      const on = (q.x - x) * dx + (q.y - y) * dy;
      return on > 0 && on <= len + q.r && Math.abs((q.x - x) * dy - (q.y - y) * dx) < half + q.r;
    };
    /* the arm does something that W, E and the last shot have to wait for */
    const armed = u => !!(u.wUp || u.beam || u.eUp || u.sweep || u.fin);
    /* R's time is over by itself, but pressing it again still turns the last shot to the mouse until this long after its aim starts. Over a slow line the press gets here late */
    const LATE = .2;
    /* how long R can still be pressed a second time */
    const again = u => {
      if (!neo(u)) return 0;
      if (u.sen > 0) return u.sen;
      if (u.fin) return u.fin.auto ? Math.max(0, LATE - u.fin.t) : 0;
      return u.due ? LATE : u.reT > 0 ? u.reT : 0;
    };
    const JUMP = 60; // nobody drives this far in one step: he used Blink, or something else moved him
    const PAST = 200; // a target who is gone before the beam leaves makes it at most this much longer
    const beamLen = (u, d) => {
      const len = u.sen > 0 ? k(u).rLen : k(u).nqLen;
      return Math.max(len, Math.min(len + PAST, d));
    };
    /* nothing can hurt them, so they do not count as hit */
    const safe = q => q.inv > 0;

    const light = u => {
      if (neo(u) && !u.rank.q) return; // the emitters are part of Q there
      u.em = Math.min(MAX, (u.em || 0) + 1);
      u.emIdle = 0;
      u.emDrop = 0;
    };

    const log = (u, o) => {
      if (CL) return;
      (u.log || (u.log = [])).push({ t: w.t, ...o });
      if (u.log.length > 8) u.log.shift();
    };
    /* what stops an ability he uses while driving. Orders do not: he can go anywhere */
    const stopped = u => u.stun > 0 || u.up > 0 || !!u.charm || !!u.knock || !!u.cast || !!u.leap || u.dead;
    /* W. First a short wind up (wUp), then the laser melts a straight strip, the zone 'gimbaltar': it starts at fx, fy, z.x and z.y is its middle, half is half its width, v how fast the laser runs.
       Where it lies is fixed when the laser starts. z.len is how much of it there is: less if he is stopped halfway */
    const NEAR = GIMBAL_NEAR; // the laser touches down this far in front of him

    function windW(u, K) {
      const W = u.wUp;
      if (!W) return;
      if (stopped(u)) {
        u.wUp = null;
        return;
      }
      W.t += T;
      u.atk = Math.max(u.atk, W.d - W.t + T);
      if (W.t >= W.d - 1e-9) {
        u.wUp = null;
        melt(u, K, W);
      }
    }

    /* W.a: the way the mouse was from him as the key was pressed. It starts where he is by now and nothing else turns it. Houses do not stop it */
    function melt(u, K, W) {
      const dx = Math.cos(W.a);
      const dy = Math.sin(W.a);
      const x = u.x + dx * NEAR;
      const y = u.y + dy * NEAR;
      const v = K.wLen / K.wSweep;
      const len = K.wLen;

      const z = (u.beam = zone(u, 'gimbaltar', x + (dx * len) / 2, y + (dy * len) / 2, len / 2, len / v + K.wLast, {
        fx: x,
        fy: y,
        half: K.wWide / 2,
        len,
        v,
        dx,
        dy,
        on: 0,
        hit: new Set(),
        every: T,
        run: z => burnt(u, z)
      }));
      show(u, 'gimbalw', { x, y, dx, dy });
      return z;
    }
    /* one step of the strip, only on the server: the laser's front hurts whoever it passes, once, and the tar behind it
       slows. A body counts as in the tar when a good part of it is over the edge */
    const at = (z, q) => [
      (q.x - z.fx) * z.dx + (q.y - z.fy) * z.dy,
      Math.abs((q.x - z.fx) * z.dy - (q.y - z.fy) * z.dx)
    ];
    const frontOf = z => Math.min(z.len, z.t * z.v);
    function burnt(u, z) {
      const K = k(u);
      const was = z.on;
      const f = (z.on = frontOf(z));
      hits(u, z.x, z.y, z.r + z.half, q => {
        const [on, off] = at(z, q);

        if (was < z.len && !z.hit.has(q) && off < z.half + q.r && on > -q.r && on - q.r * .5 <= f && on + q.r >= was) {
          z.hit.add(q);
          damage(u, q, dm(u, 'w'), { spell: 1 });
          show(u, 'gimbalwhit', { x: q.x, y: q.y, t: q });
        }

        // today's E throws them: whoever still flies over tar is snare's business
        const flies = !neo(u) && q.knock;
        if (!flies && on > -q.r && on <= f + q.r && off < z.half + q.r) (u.tarT || (u.tarT = new Map())).set(q, w.t);

        // a quarter second, like every ground slow: shorter, and over a slow line it would be over before the page of
        // whoever is slowed hears of it
        if (on > -q.r * .5 && on <= f + q.r * .5 && off < z.half + q.r * .5) slow(q, K.wSlow / 100, .25);
      });
    }
    /* the laser runs while he drives. A stun, a knock or his death ends it there: what is already melted stays */
    function lase(u) {
      const z = u.beam;
      if (!z) return;
      const f = frontOf(z);
      if (f >= z.len) {
        u.beam = null;
        return;
      }
      if (stopped(u)) return quench(u);
      u.atk = Math.max(u.atk, (z.len - f) / z.v + T);
    }

    function quench(u) {
      const z = u.beam;
      u.wUp = u.beam = null;
      if (!z || CL) return;
      z.len = Math.max(1, frontOf(z));
      z.on = z.len;
      z.d = z.t + k(u).wLast;
      show(u, 'gimbalwstop', { x: z.fx, y: z.fy, n: z.len, d: z.d });
    }
    /* the longer reach. A basic attack that leaves locks him onto its target, and only from there on driving away earns reach. What counts is how much further from them his OWN driving takes him in this step,
       so driving in circles or back and forth earns nothing over all, and what the enemy does never earns any. Being thrown, or blinking, earns nothing either, but coming nearer always costs.
       Up to 53 degrees to the side the whole way back counts, then it fades to nothing at 72: two who both dance from side to side would hand it to him for free. Closing a gap from out of reach costs half: at the full price the edge would run away as fast as he drives. The other half he owes, but never more than OWE: enough that clicking in and out quickly gains nothing, too little to feel after a chase.
       lkO: how far he drove back with the 125 already full. Driving that bit in again costs nothing. Below 0: what he owes. lkS: where they were last seen, lkX and lkY: where he was a step ago, lkV: how fast they run from him */
    const letGo = u => {
      u.lk = null;
      u.lkS = null;
      u.ext = u.lkO = u.lkG = 0;
    };

    function lockOn(u, t) {
      const m = k(u).pReach;
      if (m < 2 || t.kind === 'building') return letGo(u);
      if (u.lk !== t) {
        const same = m === 3 && u.lkG > 0 && inArm(u, t);
        u.lkO = 0;
        if (!same) {
          u.ext = 0;
          u.lkA = Math.atan2(t.y - u.y, t.x - u.x);
        }
        u.lk = t;
      }
      u.lkS = { x: t.x, y: t.y };
      u.lkG = k(u).pGrace;
    }
    function hold(u, K) { const gx = u.wentX || 0, gy = u.wentY || 0, x0 = u.lkX ?? u.x, y0 = u.lkY ?? u.y; u.wentX = u.wentY = 0; u.lkX = u.x; u.lkY = u.y; if (!(u.lkG > 0)) return; let t = u.lk; if (!u.lkS) return letGo(u);
      if (K.pReach < 2 || (t && !CL && !w.units.includes(t))) return letGo(u); if (t && (t.dead || t.gone)) { if (K.pReach === 2) return letGo(u); t = u.lk = null; } // their death ends it. With the cone the arm stays out a moment for the next one
      const see = !!t && w.units.includes(t) && w.sees(u.team, t) && !(t.inv > 0), S = u.lkS; u.lkV = see ? (Math.hypot(u.x - t.x, u.y - t.y) - Math.hypot(u.x - S.x, u.y - S.y)) / T : 0; if (see) { S.x = t.x; S.y = t.y; } // out of sight nothing more is known of them than where they were
      const far = (x, y) => Math.hypot(x - S.x, y - S.y), d = far(u.x, u.y), own = d - far(u.x - gx, u.y - gy), other = CL ? 0 : Math.min(0, d - far(x0, y0) - own), max = K.pMax, body = u.range + u.r + (t ? t.r : 0);
      let e = Math.min(max, u.ext || 0), o = u.lkO || 0; const g = own + other;
      if (g > 0) { const c = Math.min(1, Math.max(0, (own / Math.hypot(gx, gy) - .3) / .3)), n = see && !(K.pReach === 3 && !inArm(u, t)) ? g * K.pGain * c * c * (3 - 2 * c) : 0, to = Math.min(max, e + Math.max(0, n + Math.min(0, o))); o += n - (to - e); e = to; } // with the cone, only from somebody the arm points at
      else if (g < 0) { const b = Math.min(Math.max(0, o), -g), left = -g - b, half = Math.min(left, 2 * Math.max(0, d - g - b - body - e)) / 2; o = Math.max(-OWE, o - b - half); e = Math.max(0, e - left + half); }
      u.ext = e; const gap = d - body - e; u.lkO = Math.min(o, Math.max(0, gap)); if (see) { const a = Math.atan2(t.y - u.y, t.x - u.x), turn = K.pTurn * Math.PI / 180 * T, off = apart(a, u.lkA); if (K.pReach === 2 || off <= turn) u.lkA = a; else u.lkA += (Math.sin(a - u.lkA) >= 0 ? 1 : -1) * turn; }
      if (see && gap <= GIVE + .01) u.lkG = K.pGrace; else if ((u.lkG -= T) <= 0) letGo(u); }
    /* one hit of a basic attack. used: emitters that were lit when Q's shot left, 0 for a plain one. Missing health is read when it lands */
    const hurt = (u, q, base, used, share) => damage(u, q, (base + (used ? used * dm(u, 'q') + k(u).qExec / 100 * used * Math.max(0, q.max - q.hp) : 0)) * share, { basic: share === 1 ? 1 : 0 });
    /* W and E together: an enemy the paddle knocks into his own tar gets stuck in it. Looked at before every step of their flight, with exact lines, so nobody flies over it between two steps.
       They stop where their own path crosses the middle of the strip's width. If it never does (they only clip a corner, fly along it, or were already in it and are leaving), they stop a little way in.
       Only tar that is there already counts, they never fly further than the knock would have, and a wall still stops them first */
    function snare(u, t, kn) { const h0 = kn.v * T; if (kn.tar) { kn.v = Math.max(520, kn.v0 * Math.sqrt(Math.max(0, kn.left / kn.far))); return; }
      for (const z of w.zones) { if (z.k !== 'gimbaltar' || z.own !== u || z.done || z.d - z.t < .08) continue; const ready = Math.min(z.len, (z.t - .05) * z.v); if (ready < 40) continue;
        const a = (t.x - z.fx) * z.dx + (t.y - z.fy) * z.dy, b = (t.y - z.fy) * z.dx - (t.x - z.fx) * z.dy, da = kn.dx * z.dx + kn.dy * z.dy, db = kn.dy * z.dx - kn.dx * z.dy; // along the strip and off its middle: where they are and which way they fly
        let i = 0, o = kn.left; for (const [p, d, lo, hi] of [[a, da, 0, ready], [b, db, -z.half, z.half]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) o = -1; continue; } const x = (lo - p) / d, y = (hi - p) / d; i = Math.max(i, Math.min(x, y)); o = Math.min(o, Math.max(x, y)); } // from how far to how far their path is over tar
        const lands = o >= kn.left - 1e-6; // the knock ends in the tar by itself
        if (o <= i || i > h0 || (!lands && o - i < Math.min(36, z.half * .4))) continue; // not there yet, or only grazes it and flies on
        const c = Math.abs(db) > 1e-6 ? -b / db : -1, ea = a + da * i, eb = b + db * i, go = Math.min(z.half, o - i); let sa, sb;
        if (c >= i && c <= o && c - i < z.half * 2) { sa = a + da * c; sb = 0; } // straight on to the middle
        else if (lands && eb * db < 0) { sa = a + da * o; sb = b + db * o; } // it does not carry them that far: where it ends
        else if (eb * db > 0 && i < 1) { const q = Math.min(45, (o - i) * .5); sa = ea + da * q; sb = eb + db * q; } // was in it already and on the way out
        else { sa = ea + da * go * .8; sb = eb * .25; }
        sa = Math.min(Math.max(sa, Math.min(26, ready / 2)), Math.max(ready - 26, ready / 2)); const x = z.fx + z.dx * sa - z.dy * sb - t.x, y = z.fy + z.dy * sa + z.dx * sb - t.y, far = Math.hypot(x, y);
        kn.tar = z; kn.v0 = kn.v; if (far > 1) { kn.dx = x / far; kn.dy = y / far; } kn.left = kn.far = Math.max(1, Math.min(kn.left, far)); return; } }

    function stuck(u, t, kn) {
      const z = kn.tar;
      if (!z || t.dead) return;
      const K = k(u);
      const [on, off] = at(z, t);
      if (on < -t.r || on > z.len + t.r || off > z.half + t.r * .5) return;
      if (u.eTag) u.eTag.delete(t); // once for each E
      slow(t, K.eCatch / 100, K.eCatchT);
      show(u, 'gimbalcatch', { x: t.x, y: t.y, dx: kn.dx, dy: kn.dy, t });
    }
    /* E, the paddle. a0 is the middle of the cone and never moves, dir which way he swings: 1 is counterclockwise. A
       short wind up, then the head sweeps from one edge of the cone to the other */
    const half = K => ((K.kitNew === 2 ? K.neArc : K.eArc) * Math.PI) / 360;
    const swingTime = K => (K.kitNew === 2 ? K.neTime : K.eTime);
    const near = a => {
      a = wrap(a);
      return a > Math.PI ? TAU - a : a;
    };

    // from the edge he faces the most
    const swingWay = (u, a) => {
      const f = Math.atan2(u.fy, u.fx);
      const h = half(k(u));
      return near(f - (a - h)) <= near(f - (a + h)) + 1e-6 ? 1 : -1;
    };

    /* the new E. The head turns a quarter and ends where the mouse points (to). It comes from the side with the nearest enemy it could catch, champions first, or else from the side he faces.
       Whoever it catches is carried round onto that line, as far from him as they were, and then slides straight out along it */
    const sideOf = (u, to) => {
      const K = k(u);
      let best = null;
      for (const t of w.units) {
        if (t.team === u.team || t.dead || t.gone || t.kind === 'building' || t.inv > 0 || !w.sees(u.team, t)) continue;
        const d = dist(u, t);
        if (d > K.neReach + t.r) continue;
        const a = turn(Math.atan2(t.y - u.y, t.x - u.x) - to);
        if (Math.abs(a) > 2 * half(K) + (d > t.r ? Math.asin(t.r / d) : Math.PI)) continue;
        const far = d + (t.kind === 'champ' ? 0 : 1e4);
        if (Math.abs(a) > 1e-3 && (!best || far < best.far)) best = { far, a };
      }
      return (best ? best.a : turn(Math.atan2(u.fy, u.fx) - to)) > 0 ? -1 : 1;
    };
    const turn = a => {
      a = wrap(a);
      return a > Math.PI ? a - TAU : a;
    };
    /* what the page sends along as the key is pressed, so the server swings to the same end from the same side */
    const press = (u, c) => {
      const a = aim(u, c);
      const to = Math.atan2(a[1], a[0]);
      return { a: to, s: sideOf(u, to) };
    };
    /* the edge of his attack range, without what the arm stretches */
    const slide = (u, t, d) => Math.min(k(u).neOut, Math.max(0, u.range + u.r + t.r - d));

    /* drives a body from x, y in small steps until a wall: where it gets to */
    function slideTo(at, px, py) {
      const n = Math.max(1, Math.ceil(Math.hypot(px - at[0], py - at[1]) / 20));
      for (let i = 0, sx = (px - at[0]) / n, sy = (py - at[1]) / n; i < n; i++) {
        if (!free(at[0] + sx, at[1] + sy)) return false;
        at[0] += sx;
        at[1] += sy;
      }
      return true;
    }
    /* today's E: straight the way the head hit them */
    function landOld(u, t, kx, ky) {
      const at = [t.x, t.y];
      const K = k(u);
      slideTo(at, t.x + kx * K.eKnock, t.y + ky * K.eKnock);
      return at;
    }
    /* the new E: round onto the line at the angle to, then out along it. s: which way the head goes */
    function landNew(u, t, to, s) {
      const d = dist(u, t);
      const left = turn(to - Math.atan2(t.y - u.y, t.x - u.x)) * s;
      const at = [t.x, t.y];
      const n = Math.max(1, Math.ceil(Math.abs(left) / .1));
      for (let i = n - 1; i >= 0; i--) {
        const g = to - (s * left * i) / n;
        if (!slideTo(at, u.x + Math.cos(g) * d, u.y + Math.sin(g) * d)) return at;
      }
      const m = slide(u, t, d);
      slideTo(at, at[0] + Math.cos(to) * m, at[1] + Math.sin(to) * m);
      return at;
    }

    /* where the champions E would catch would land, for the marks on his own page. c: the mouse, or a and s, the angle and the side of a swing that is aimed or going */
    function landings(u, c) {
      const K = k(u);
      const isNew = neo(u);
      const P = Number.isFinite(c.a) ? c : isNew ? press(u, c) : { a: Math.atan2(c.y - u.y, c.x - u.x) };
      const to = P.a;
      const s = P.s || (isNew ? sideOf(u, to) : swingWay(u, to));
      const out = [];
      for (const t of w.champs) {
        if (t.team === u.team || t.dead || t.inv > 0 || !w.sees(u.team, t)) continue;
        const d = dist(u, t);
        const pad = d > t.r ? Math.asin(t.r / d) : Math.PI;
        const a = Math.atan2(t.y - u.y, t.x - u.x);
        const left = turn(to - a) * s; // how far round to the line the new one ends at, along the sweep. Today's: to the middle of the cone
        if (isNew ? d > K.neReach + t.r || left < -pad || left > 2 * half(K) + pad : d > K.eReach + t.r || Math.abs(left) > half(K) + pad) continue;
        const o = (K.eOut * Math.PI) / 180;
        const g = a + s * (Math.PI / 2 - o);
        const [x, y] = isNew ? landNew(u, t, to, s) : landOld(u, t, Math.cos(g), Math.sin(g));
        out.push({ t, x, y });
      }
      return { to, s, out };
    }

    /* the head has caught q: S is the sweep, p0 how far through it is. Their knock is steered step by step: round with the head while it sweeps, then straight out. A wall ends either */
    function carry(u, S, q) {
      const K = k(u);
      const to = S.a0 + S.dir * half(K);
      const r = Math.max(1, dist(u, q));
      const a = Math.atan2(q.y - u.y, q.x - u.x);
      const by = turn(to - a);
      const p0 = whip((S.t - T) / S.d);
      let [ux, uy] = [u.x, u.y];
      shove(q, Math.cos(to), Math.sin(to), 1, {
        v: 0,
        round: 1,
        on(t, kn) {
          if (!kn.round) return;
          const jumped = Math.hypot(u.x - ux, u.y - uy) > JUMP;
          ux = u.x;
          uy = u.y;
          // he was stopped, or is suddenly somewhere else: whoever he carried drops there
          if (jumped || (u.sweep !== S && !S.end)) {
            kn.left = 0;
            t.knock = null;
            return;
          }
          if (kn.there) {
            kn.round = 0;
            kn.dx = Math.cos(to);
            kn.dy = Math.sin(to);
            kn.v = K.neOutV;
            kn.left = kn.len = slide(u, t, dist(u, t));
            if (kn.left < 1) {
              kn.left = 0;
              t.knock = null;
            }
            return;
          }
          const p = whip(S.t / S.d);
          const f = p0 < 1 ? Math.min(1, Math.max(0, (p - p0) / (1 - p0))) : 1;
          const g = a + by * f;
          const x = u.x + Math.cos(g) * r - t.x;
          const y = u.y + Math.sin(g) * r - t.y;
          const l = Math.hypot(x, y);
          if (l > .01) {
            kn.dx = x / l;
            kn.dy = y / l;
          }
          kn.v = Math.max(l, 1e-4) / T; // 0 would mean the usual speed
          kn.left = l + .01; // never used up: the next step says where to go from there
          if (S.end) kn.there = 1;
        }
      });
    }

    /* E and his tar: whoever E hit and who touches the tar within eThen seconds after it is stuck, once for each E. It starts when they stop flying. In the new kit tar they touched so long before it counts
       too (in today's that is snare above). A W pressed inside that time gets until its laser is through (eLate): it must not be for nothing because they were far away */
    function sticky(u, K) {
      if (CL || !u.eTag || !u.eTag.size) return;
      for (const [q, t] of u.eTag) {
        const c = u.tarT && u.tarT.get(q);
        const end = Math.max(t + K.eThen, u.eLate || 0);
        const on = c != null && c >= t - (neo(u) ? K.eThen : 0) - 1e-6 && c <= end + 1e-6;
        if (q.dead || q.gone || (!on && w.t > end + T)) {
          u.eTag.delete(q);
        } else if (on && !q.knock) {
          u.eTag.delete(q);
          slow(q, K.eCatch / 100, K.eCatchT);
          const d = dist(u, q) || 1;
          show(u, 'gimbalcatch', { x: q.x, y: q.y, dx: (q.x - u.x) / d, dy: (q.y - u.y) / d, t: q });
        }
      }
    }

    function windE(u, K) {
      const E = u.eUp;
      if (!E) return;
      if (stopped(u)) {
        u.eUp = null;
        return;
      }
      E.t += T;
      u.atk = Math.max(u.atk, E.d - E.t + swingTime(K) + T);

      if (E.t >= E.d - 1e-9) {
        u.eUp = null;
        u.sweep = {
          a0: E.a0,
          dir: E.dir,
          t: 0,
          d: swingTime(K),
          at: E.a0 - E.dir * half(K),
          hit: new Set(),
          was: new Map(),
          go: 0
        };
        show(u, 'gimbale', { a0: E.a0, dir: E.dir });
      }
    }
    /* one step of the swing. Between two steps the head turns up to 10 degrees and everyone moves, so it is looked at in small slices: an enemy is hit when the arm's line touches the circle of their body.
       They fly the way the head swings, seen from where they stand: straight along the tangent, or turned outward by eOut */
    // the step it was started in
    function swingE(u, K) {
      const S = u.sweep;
      if (!S) return;
      if (stopped(u)) {
        u.sweep = null;
        return;
      }
      if (!S.go) {
        S.go = 1;
        return;
      }

      S.t = Math.min(S.d, S.t + T);
      u.atk = Math.max(u.atk, S.d - S.t + T);
      const from = S.at;
      const isNew = neo(u);
      const reach = isNew ? K.neReach : K.eReach;
      const to = (S.at = S.a0 + S.dir * half(K) * (2 * (isNew ? whip : swing)(S.t / S.d) - 1));
      const n = Math.max(1, Math.ceil(Math.abs(to - from) / .06));
      const slice = ((to - from) * S.dir) / n;

      hits(u, u.x, u.y, reach + 80, q => {
        if (S.hit.has(q)) return;
        const nx = q.x - u.x;
        const ny = q.y - u.y;
        const w0 = S.was.get(q) || [nx, ny];
        S.was.set(q, [nx, ny]);

        for (let i = 0; i < n; i++) {
          const m = (i + 1) / n;
          const dx = w0[0] + (nx - w0[0]) * m;
          const dy = w0[1] + (ny - w0[1]) * m;
          const d = Math.hypot(dx, dy);
          if (d > reach + q.r) continue;

          const pad = d > q.r ? Math.asin(q.r / d) : Math.PI;
          const f = from + S.dir * slice * i;
          let rel = wrap((Math.atan2(dy, dx) - f) * S.dir);
          if (rel > slice + pad && rel < TAU - pad) continue;
          if (rel > Math.PI) rel -= TAU;

          const at = Math.atan2(dy, dx);
          const out = (K.eOut * Math.PI) / 180;
          const c = Math.cos(at);
          const s = Math.sin(at);
          const kx = -s * S.dir * Math.cos(out) + c * Math.sin(out);
          const ky = c * S.dir * Math.cos(out) + s * Math.sin(out);

          S.hit.add(q);
          const [x0, y0] = [q.x, q.y];
          damage(u, q, isNew ? deals(u, 'e') : dm(u, 'e'), { spell: 1 });
          if (!q.dead) {
            (u.eTag || (u.eTag = new Map())).set(q, w.t);
            slow(q, K.eSlow / 100, K.eSlowT); // so a W after it still reaches somebody who runs straight away
          }
          const [lx, ly] = isNew ? landNew(u, q, S.a0 + S.dir * half(K), S.dir) : landOld(u, q, kx, ky);
          if (!q.dead && isNew) {
            carry(u, S, q);
          } else if (!q.dead) {
            shove(q, kx, ky, K.eKnock, {
              v: K.eKnockV,
              on: (t, kn) => snare(u, t, kn),
              done: (t, kn) => stuck(u, t, kn)
            });
          }
          show(u, 'gimbalehit', { x: x0, y: y0, dx: kx, dy: ky, t: q, lx, ly });
          return;
        }
      });

      if (S.t >= S.d - 1e-9) {
        u.eEnd = w.t;
        if (!CL) u.eLog = [...S.hit].map(q => q.id);
        if (isNew) {
          S.end = 1;
          u.atk = 0; // the next shot is the end of the move
        }
        u.sweep = null;
      }
    }
    /* ---------- the new Q beam and every laser of the new R ----------
       A laser that hits at once, fixed as it leaves: from him through the target and on to its end. Who was clicked decides what the others take. The lock stays on whom he holds when Q's beam goes through them too */
    function ray(u, t) {
      const K = k(u);
      const d0 = dist(u, t) || 1;
      const dx = (t.x - u.x) / d0;
      const dy = (t.y - u.y) / d0;
      const lit = u.em || 0;
      const ap = (u.emA || 0) % Math.max(1, lit);
      const emp = u.ovArm ? 1 : 0;
      const inR = u.sen > 0;
      if (inR) u.rN = (u.rN || 0) + 1;
      const six = inR && !(u.rN % K.nrSix) ? 1 : 0;
      const width = beamWide(u, emp, six);
      const len = beamLen(u, d0 + t.r); // it gets to the target, wherever they walked meanwhile
      const on = q => onLine(u.x, u.y, dx, dy, len, width / 2, q);

      u.emA = ap + 1;
      u.ovArm = u.ovN = 0;
      const old = u.lkG > 0 && u.lk;
      if (emp && old && old !== t && !old.dead && on(old)) {
        u.lkS = { x: old.x, y: old.y };
        u.lkG = K.pGrace;
      } else {
        lockOn(u, t);
      }

      if (!CL) {
        (u.fired || (u.fired = [])).push(w.t);
        if (u.fired.length > 8) u.fired.shift();
      }
      show(u, 'gimbalshot', { mode: 'laser', ap, lit, emp, used: emp ? lit : 0, six, t, dx, dy, x: u.x, y: u.y, r: d0, n: len, wide: width / 2 });

      const got = d0 <= len + t.r ? [t] : [];
      hits(u, u.x + (dx * len) / 2, u.y + (dy * len) / 2, len / 2 + width, q => {
        if (q !== t && on(q)) got.push(q);
      });
      const champs = got.filter(q => q.kind === 'champ' && !safe(q));
      const landed = got.some(q => !safe(q));
      const base = u.ad + (emp ? lit * deals(u, 'q') : 0);
      const rest = emp ? (t.kind === 'champ' || t.kind === 'monster' ? 1 : K.nqMin / 100) : K.rSide / 100;
      let dealt = 0;
      for (const q of got) {
        const more = emp && champs.length > 1 && q.kind === 'champ' ? 1 + K.nqLine / 100 : 1;
        dealt += damage(u, q, base * (q === t ? 1 : rest) * more, { basic: q === t ? 1 : 0 });
        if (q !== t) show(u, 'gimbalpierce', { x: q.x, y: q.y, dx, dy, t: q, used: emp ? lit : 0, emp });
      }

      if (CL) return;
      for (let i = !landed ? 0 : emp ? 1 + K.nqMore * Math.max(0, champs.length - 1) : 1; i > 0; i--) light(u);
      if (inR && champs.length) {
        u.rCh = (u.rCh || 0) + champs.length;
        u.rHit = { t: champs[0], x: champs[0].x, y: champs[0].y };
      }
      log(u, { d: Math.round(dealt), n: got.length, emp: emp ? lit : -1, mode: 'laser' });
    }
    const beamWide = (u, emp, six) => {
      const K = k(u);
      return (emp && u.sen > 0) || six ? wide(u, u.em || 0) : emp ? K.nqWide : K.rLine;
    };
    /* Q's beam through t from here: its line and everybody on it, for the marks on his own page */
    function beamAt(u, t) {
      const d = dist(u, t) || 1;
      const dx = (t.x - u.x) / d;
      const dy = (t.y - u.y) / d;
      const len = beamLen(u, d + t.r);
      const half = beamWide(u, 1, 0) / 2;
      const seen = q => q.team !== u.team && !q.dead && !q.gone && !safe(q) && q.kind !== 'building' && w.sees(u.team, q);
      return { dx, dy, len, half, got: w.units.filter(q => q === t || (seen(q) && onLine(u.x, u.y, dx, dy, len, half, q))) };
    }

    /* R's last shot. u.fin: a the direction, fixed as he starts to aim, t and d how far along he is, auto: the time ran out.
       u.due: the time ran out and the last shot waits until the arm is free. A stun meanwhile loses it, like one while he aims. Only the server knows whom he hit, so it starts that one */
    function lastShot(u, K) {
      if ((u.due || u.reT > 0) && stopped(u)) {
        u.due = null;
        u.reT = 0;
        waiting(u);
      }
      if (u.reT > 0 && !armed(u)) u.reT -= T;
      if (u.due && !armed(u) && !u.wind) {
        const h = waiting(u) || u.due;
        u.due = null;
        u.fin = { t: 0, d: K.nrAim, a: Math.atan2(h.y - u.y, h.x - u.x), auto: 1 };
        show(u, 'gimballastup', { a0: u.fin.a, d: K.nrAim });
      }
      if (u.rHit && !u.rHit.t.dead && w.sees(u.team, u.rHit.t)) {
        u.rHit.x = u.rHit.t.x;
        u.rHit.y = u.rHit.t.y;
      }
      const L = u.fin;
      if (!L) return;
      if (stopped(u)) {
        u.fin = null;
        return;
      }
      L.t += T;
      u.atk = Math.max(u.atk, L.d - L.t + T);
      if (L.t < L.d - 1e-9) return;
      u.fin = null;
      if (CL && L.auto) return; // the server says when
      const dx = Math.cos(L.a);
      const dy = Math.sin(L.a);
      const half = K.nrWide / 2;
      show(u, 'gimballast', { x: u.x, y: u.y, dx, dy, r: K.nrLen * .6, n: K.nrLen, wide: half });
      const d = deals(u, 'r') * (1 + Math.min(K.nrMax, K.nrPer * (u.rCh || 0)) / 100);
      hits(u, u.x + (dx * K.nrLen) / 2, u.y + (dy * K.nrLen) / 2, K.nrLen / 2 + half, q => {
        if (!onLine(u.x, u.y, dx, dy, K.nrLen, half, q)) return;
        damage(u, q, d, { spell: 1 });
        show(u, 'gimbalpierce', { x: q.x, y: q.y, dx, dy, t: q, used: 0, emp: 1 });
      });
      u.rCh = 0;
    }
    /* the six seconds are over by themselves */
    function ranOut(u) {
      const c = waiting(u);
      if (CL) return;
      u.due = c ? { x: c.x, y: c.y } : u.rHit;
      u.reT = LATE;
    }
    /* R pressed again while the arm was busy: takes that press out of the queue */
    function waiting(u) {
      const c = u.sbuf && u.sbuf.k === 'r' ? u.sbuf : null;
      if (c) u.sbuf = null;
      return c;
    }
    return {
      late: (u, over, v) => {
        const s = v / 2 - (u.lkV || 0);
        return s > 0 && over / s + .05 < Math.min(u.atk, (u.lkG || 0) - k(u).pGrace / 2);
      },
      /* attack ordered with them a little out of reach: he only drives in when the next shot is nearly ready, not while it still loads. The gap closes at half his speed (closing costs half), less what they run. From somebody faster than that he never waits, and with half of the lock's time gone he goes in whatever happens, or it runs out while he waits */ rate: u =>
        // levels and items speed up what he has with nothing lit, like everyone's. What the emitters add comes on top, or two attack speed items would count double for him
        u.def.as * (u.asUp || 1) + (neo(u) ? k(u).nqPer + k(u).nqPerUp * (Math.max(1, u.rank.q) - 1) : k(u).pPer) * (u.em || 0),
      /* his range starts at his head: how far it reaches past his body, and how far it shoots from there. Still edge to edge, like everyone's */
      reach: u => k(u).pHead + k(u).pShot,
      wide,
      stretch,
      held: u => u.lk,
      // the arm is busy. Q only loads the next shot and R only opens the barrel, so they never wait
      tied: (u, q) =>
        ((q === 'w' || q === 'e') && !!(u.wUp || u.beam || u.eUp || u.sweep)) ||
        // the new kit: the last shot needs the arm too, and E, with a W pressed right after it, lets a shot that is winding up go out first
        (neo(u) && ((q === 'r' ? (u.fin ? !again(u) : again(u) > 0 && armed(u)) : q !== 'q' && armed(u)) || (!!u.wind && (q === 'e' || (q === 'w' && !!u.sbuf && u.sbuf.k === 'e'))))),
      /* the new kit's own: see where the engine asks for them */
      cds: (u, q) => (neo(u) && q === 'e' ? Math.max(.5, k(u).neCd - k(u).neCdUp * (Math.max(1, u.rank.e) - 1)) : null),
      queue: (u, c) => (c.k === 'w' && u.sbuf && u.sbuf.k === 'e' ? { ...u.sbuf, then: c } : c),
      // W goes the way he pointed as he pressed it, also when it has to wait for E
      fixed: 'w',
      windFor: (u, d) => (neo(u) && u.ovArm ? Math.max(d, k(u).nqWind + (u.late || 0)) : d),
      rolls: u => neo(u) && !!u.ovArm && !!u.wind,
      again: (u, q) => (q === 'r' ? again(u) : 0),
      // pressing R twice by accident must not use up the last shot: too early is never kept for later
      gap: (u, q) => (q === 'r' && neo(u) && u.sen > k(u).rTime - k(u).nrGap ? Math.max(.4, u.sen - k(u).rTime + k(u).nrGap) : 0),
      tags: u => [neo(u) && u.sen > 0 && { a: 'r', n: u.rCh || 0, t: u.sen, of: k(u).rTime }],
      // bots let the last shot go off by itself, and only press E when it reaches
      wait: (u, q, t) => neo(u) && ((q === 'r' && (again(u) > 0 || !!u.fin)) || (q === 'e' && dist(u, t) - t.r > k(u).neReach)),
      tap: (u, q) => q === 'e' && neo(u),
      press,
      landings,
      beamAt,
      lit: (u, q) => (q === 'q' && !!u.ovArm) || (q === 'r' && u.sen > 0),
      note: u =>
        `Emitters ${u.em || 0} of ${MAX}` +
        (u.ovArm ? `, overload ready (${u.ovN || 0})` : '') +
        (u.sen > 0 ? `, convergence ${u.sen.toFixed(1)} s` : '') +
        (neo(u) && u.rCh ? `, last shot ${u.rCh} charges` : ''),
      fatal(u) {
        quench(u);
        letGo(u);
        Object.assign(u, { em: 0, emA: 0, ovArm: 0, ovN: 0, sen: 0, sweep: null, eUp: null, fin: null, due: null, reT: 0, rHit: null, rCh: 0, rN: 0, eTag: null, tarT: null, eLate: 0 });
        return false;
      },
      tick(u) {
        const K = k(u);
        hold(u, K);
        if (u.sen > 0) {
          u.sen = Math.max(0, u.sen - T);
          if (!u.sen && neo(u)) ranOut(u);
        }
        windE(u, K);
        windW(u, K);
        lase(u);
        swingE(u, K);
        sticky(u, K);
        if (neo(u)) {
          lastShot(u, K);
        } else if (u.fin || u.due) {
          u.fin = u.due = null; // the slider went back to today's kit meanwhile
        }

        // while Q waits it counts along with the emitters
        if (u.ovArm) {
          u.ovN = u.em || 0;
          if ((u.ovT -= T) <= 0 && !(neo(u) && u.wind)) u.ovArm = u.ovN = 0;
        }
        if (!CL && u.em > 0 && (u.emIdle = (u.emIdle || 0) + T) >= (neo(u) ? K.nqHold : K.pWait) && (u.emDrop = (u.emDrop || 0) - T) <= 0) {
          u.em--;
          u.emDrop = neo(u) ? K.nqDrop : K.pDrop;
        }
        if (!u.em) u.emA = 0;
      },
      /* a basic attack leaves. Outside R: a bolt that flies to the target, and everything about it is decided now except the missing health.
         In R: a laser that hits at once. Its line is fixed as it leaves, from him through the target and on to the end of its reach. Everyone on it is hit once, and all of it together lights one emitter */
      fire(u, t) {
        if (neo(u) && (u.ovArm || u.sen > 0)) return ray(u, t);
        const K = k(u);
        const d0 = dist(u, t) || 1;
        const dx = (t.x - u.x) / d0;
        const dy = (t.y - u.y) / d0;
        const lit = u.em || 0;
        const ap = (u.emA || 0) % Math.max(1, lit);
        const used = u.ovArm ? lit : 0;
        const emp = u.ovArm ? 1 : 0;
        const laser = u.sen > 0;
        const base = u.ad;

        u.emA = ap + 1;
        u.ovArm = u.ovN = 0;
        lockOn(u, t);

        // when each one left, for the readout
        if (!CL) {
          (u.fired || (u.fired = [])).push(w.t);
          if (u.fired.length > 8) u.fired.shift();
        }
        const o = { mode: laser ? 'laser' : 'bolt', ap, lit, emp, used, t, dx, dy };
        if (!laser) {
          show(u, 'gimbalshot', { ...o, x: u.x + dx * 40, y: u.y + dy * 40 });

          const s = send(
            u,
            t,
            emp ? 'gimbalemp' : 'gimbalbolt',
            K.pBolt,
            q => {
              const none = neo(u) && safe(q);
              const d = hurt(u, q, base, used, 1);
              if (!none) light(u);
              log(u, { d: Math.round(d), n: 1, emp: emp ? used : -1, mode: 'bolt' });
              show(u, 'gimballand', { v: 'none', x: q.x, y: q.y, t: q, emp, used });
            },
            0,
            { x: u.x + dx * 40, y: u.y + dy * 40 }
          );

          s.used = used;
          s.lost = () => show(u, 'gimballost', { v: 'none', x: s.x, y: s.y, emp, used });
          return;
        }
        const width = emp ? wide(u, used) : K.rLine;
        const len = Math.max(K.rLen, d0 + t.r); // it always gets to the target
        show(u, 'gimbalshot', { ...o, x: u.x, y: u.y, r: d0, n: len, wide: width / 2 });
        let dealt = hurt(u, t, base, used, 1);
        let more = 0;

        hits(u, u.x + (dx * len) / 2, u.y + (dy * len) / 2, len / 2 + width, q => {
          if (q === t) return;
          const on = (q.x - u.x) * dx + (q.y - u.y) * dy;
          const off = Math.abs((q.x - u.x) * dy - (q.y - u.y) * dx);
          if (on > 0 && on <= len + q.r && off < width / 2 + q.r) {
            more++;
            dealt += hurt(u, q, base, used, K.rSide / 100);
            show(u, 'gimbalpierce', { x: q.x, y: q.y, dx, dy, t: q, used, emp });
          }
        });

        if (!CL) light(u);
        log(u, { d: Math.round(dealt), n: 1 + more, emp: emp ? used : -1, mode: 'laser' });
      },
      /* no cast time: the reset has to let a normal attack and the strong one go out back to back */
      q(u) {
        u.ovN = u.em || 0;
        u.ovArm = 1;
        u.ovT = k(u).qLast;
        u.atk = 0;
        show(u, 'gimbalq', { n: u.ovN });
      },
      w(u, c) {
        const K = k(u);
        const d = K.wWind;
        // pressed while E's hit still counts: then it counts until this laser is through, however far away they are
        if (u.eTag && [...u.eTag.values()].some(t => w.t <= t + K.eThen)) u.eLate = w.t + d + K.wSweep + .1;
        u.wUp = { t: 0, d, a: c.a };
        u.atk = Math.max(u.atk, d + T);
        show(u, 'gimbalwc');
      },
      /* c.a: the direction the key was pressed in, c.s: the side the mouse was pulled to. A bot only gives a spot */
      swingWay,
      e(u, c) {
        const K = k(u);
        const a = aim(u, c);
        if (u.tarT) for (const [q, t] of u.tarT) if (w.t - t > 5) u.tarT.delete(q);
        if (neo(u)) {
          const to = Number.isFinite(c.a) ? c.a : Math.atan2(a[1], a[0]);
          const s = c.s === 1 || c.s === -1 ? c.s : sideOf(u, to);
          u.eUp = { t: 0, d: K.neWind, a0: wrap(to - s * half(K)), dir: s };
          u.atk = Math.max(u.atk, K.neWind + K.neTime + T);
          if (c.then) u.sbuf = c.then;
          show(u, 'gimbaleup', { a0: u.eUp.a0, dir: s, d: K.neWind });
          return;
        }
        const a0 = Number.isFinite(c.a) ? c.a : Math.atan2(a[1], a[0]);
        const dir = c.s === 1 || c.s === -1 ? c.s : swingWay(u, a0);
        u.eUp = { t: 0, d: K.eWind, a0, dir };
        u.atk = Math.max(u.atk, K.eWind + K.eTime + T);
        if (c.then) u.sbuf = c.then;
        show(u, 'gimbaleup', { a0, dir, d: K.eWind });
      },
      /* no cast time and nothing he cannot do meanwhile: what you see him do is only looks */
      r(u, c) {
        if (again(u) > 0) {
          const [dx, dy] = aim(u, c);
          u.sen = u.reT = 0;
          u.due = null;
          u.fin = { t: 0, d: k(u).nrAim, a: Math.atan2(dy, dx), auto: 0 };
          u.atk = Math.max(u.atk, u.fin.d + T);
          show(u, 'gimballastup', { a0: u.fin.a, d: u.fin.d });
          return;
        }
        Object.assign(u, { fin: null, due: null, reT: 0, rHit: null, rCh: 0, rN: 0 });
        u.sen = k(u).rTime;
        show(u, 'gimbalr');
      }
    };
  },
  quiet: ['eRec', 'eDrag', 'kitNew',
    'nqPer', 'nqPerUp', 'nqHold', 'nqDrop', 'nqWind', 'nqLen', 'nqWide', 'nqDmg', 'nqUp', 'nqAd', 'nqMin', 'nqLine', 'nqMore',
    'neWind', 'neTime', 'neArc', 'neReach', 'neDmg', 'neUp', 'neAd', 'neOut', 'neOutV', 'neCd', 'neCdUp',
    'nrSix', 'nrGap', 'nrAim', 'nrLen', 'nrWide', 'nrDmg', 'nrUp', 'nrAd', 'nrPer', 'nrMax',
    'pReach', 'pGain', 'pGrace', 'pCone', 'pTurn'],
  snd: {},
  plan: ['critasms1', 'msas', 'adcrit2', 'adcritpen1', 'adls2', 'adcrit1'],
  ai: { w: ['lead', 560, 2400, .15], q: ['at', 525, 0, 0, .5], e: ['at', 'eReach'], r: ['at', 550, 0, 0, .7] },
  look: { stub: 'gimbal', near: GIMBAL_NEAR, /* the ability aimed by holding its key: see swing in game.js */ swing: 'e', after: 'w' /* and the one that can be pressed meanwhile, to follow it */ }
});

/* ---------- Beebo, not finished: his basic attack, the bomb (Q) and the bat (W). dev: nobody can pick him, the Workshop is the only way to him. Omie's, in a file of his own ---------- */
(root.Beebo || require('./beebo.js')).add(add);

/* ---------- 7. Slick (Ike in files and code), a greaser who moved to Japan. His moves are the ones his model already has: box and kick for basic attacks, slash for stabs and katana cuts, swagger for walking (arms toned down). He carries his katana in its sheath in his right hand ---------- */
/* Ike has two kits (vKind). The same rules and drawings run for both, only the keys and the numbers differ. These say which.
   stabOf: his sneak and stab, on Q in the first kit and on W in the second. bladeOf: his katana, on E or on Q. markOf: the mark, W or the passive */
const stabOf = u => { const K = u.def.kit; return K.vKind === 2 ? { key: 'w', qMax: K.wMax, qKeep: K.wKeep, qMin: K.wMin, qLen: K.wLen, qFront: K.wFront, qSide: K.wSide, qFast: K.wFast, qSlow: K.wSlow, qMore: K.wMore, qHide: K.wHide, qRest: K.wRest } : { ...K, key: 'q' }; };
const bladeOf = u => { const K = u.def.kit; return K.vKind === 2 ? { key: 'q', hits: K.qHits, time: K.qTime, as: K.qAs, range: K.qReach } : { key: 'e', hits: K.eHits, time: K.eTime, as: K.eAs, range: K.eRange }; };
const markOf = u => { const K = u.def.kit; return K.vKind === 2 ? { time: K.pTime, ready: K.pReady, ms: K.pMs, msFor: K.pMsFor } : { time: K.wTime, ready: K.wReady, ms: K.wMs, msFor: K.wMsFor }; };
add('ike', { name: 'Slick', role: 'Assassin. Sizes you up, then cashes in', hp: 610, hpG: 100, ad: 62, adG: 3.2, armor: 28, arG: 4.3, mr: 22, mrG: 2.1, as: .66, asG: 2.8, ms: 340, range: 150, body: 60, regen: 5, mana: 300, manaG: 40, mreg: 1.6, mregG: .08, wind: .1,
  passive: ['Side hustle', 'Every minion he kills pays a random amount of extra gold. Killing an enemy champion pays extra gold too.'],
  q: ['Switchblade', 'Hold to charge, release to dash forward through enemies, then stab once in front of where he lands. The stab hits the first enemy in its way, the dash itself hurts nobody. The longer the charge, the longer the dash and the harder the stab. It pops a full Sized up mark, but adds no hits to it. After 1.2 s of charging he is invisible to enemies until he lets go. Releases by itself after a while.'],
  w: ['Sized up', 'Always on. Three hits on the same enemy champion mark them. Basic attacks, Katana attacks and his E dash count as one each. His next basic attack, Q or R on a marked champion pops the mark for bonus damage and gives him a burst of move speed that fades out.'],
  e: ['Katana', 'A short dash that cuts every enemy he passes through and counts as a hit for Sized up. His next three basic attacks pull out a katana: faster, longer reach and bonus damage. Each of those counts as a hit too.'],
  r: ['Heart rip', 'Blink behind an enemy champion, hit them and heal himself. Point clearly to one side of them to land on that side instead. It pops a full Sized up mark first. Kills them outright if they are below 15% of their max health. A kill makes it ready again for a few seconds.'],
  /* his second kit (vKind 2), the one he has from the start. The first is still there: a switch in the testing tools under Practice while you play him. The mark is his passive, Q the katana, W the sneak and stab, E a kick off an enemy, R is the same. Which kit numbers a hook reads: stabOf() and bladeOf() */
  passive2: ['Sized up', 'Three hits on the same enemy champion mark them. Basic attacks and Katana attacks count. His next basic attack, E or R on a marked champion pops the mark for bonus damage and gives him a burst of move speed that fades out. Every minion he kills pays a random amount of extra gold, and an enemy champion pays extra gold too.'],
  q2: ['Katana', 'His next basic attack comes right away. His next three basic attacks use a katana: faster, longer reach and bonus damage. Each one counts as a hit for Sized up.'],
  w2: ['Switchblade', 'Hold to charge, release to dash forward through enemies, then stab once in front of where he lands. The stab hits the first enemy in its way, the dash itself hurts nobody. The longer the charge, the longer the dash and the harder the stab. After a moment of charging he is invisible to enemies until he lets go. Releases by itself after a while. It does not touch Sized up marks.'],
  e2: ['Kick off', 'Dash to the enemy nearest the cursor and kick them, then spring back off them, the way he came from, also over walls. Damages and slows them, and pops a full Sized up mark. Works on minions and monsters too, and on dead champions of both teams.'],
  pics2: { passive: 'ike.w', q: 'ike.e', w: 'ike.q', e: 'ike.e2' }, cd2: { q: [9, 8.5, 8, 7.5, 7], w: [10, 9.5, 9, 8.5, 8], e: [12, 11, 10, 9, 8], r: [90, 75, 60] },
  only: { ...Object.fromEntries('q w e e2 wTime wReady wMs wMsFor qMax qKeep qMin qLen qFront qSide qFast qSlow qMore qHide eDash eHits eTime eAs eRange'.split(' ').map(n => [n, 1])), ...Object.fromEntries('q2 w2 e3 pDmg pUp pAd pTime pReady pMs pMsFor qHits qTime qAs qReach wMax wKeep wMin wLen wFront wSide wFast wSlow wMore wHide eFar eBack eSlow eSlowT'.split(' ').map(n => [n, 2])) },
  cost: { q: [20, 0], w: [20, 0], e: [15, 0], r: [50, 0] }, cd: { q: [10, 9.5, 9, 8.5, 8], w: [0, 0, 0, 0, 0], e: [12, 11.5, 11, 10.5, 10], r: [90, 75, 60] }, dmg: { q: ['Stab', [60, 95, 130, 165, 200], { ad: .8 }], w: ['Popping the mark', [50, 85, 120, 155, 190], { ad: .6 }], e: ['Each katana attack', [15, 25, 35, 45, 55], { ad: .25 }], e2: ['The dash', [50, 75, 100, 125, 150], { ad: .4 }], r: ['Heart rip', [150, 250, 350], { ad: .9 }], r2: ['Heals him', [60, 100, 140], { ad: .3 }],
    q2: ['Each katana attack', [15, 25, 35, 45, 55], { ad: .25 }], w2: ['Stab', [60, 95, 130, 165, 200], { ad: .8 }], e3: ['The kick', [50, 80, 110, 140, 170], { ad: .4 }] },
  kit: { vKind: ['Kit (the new one is 2)', 2, ' of 2'], pDmg: ['Passive pop damage at level 1', 50, '', [0, 400, 5]], pUp: ['Passive pop damage each level after', 9, '', [0, 60, 1]], pAd: ['Passive pop damage, of his damage', 60, '%'], pTime: ['Passive marks last', 4, ' s'], pReady: ['Passive stays ready to pop', 6, ' s'], pMs: ['Passive move speed after the pop', 30, '%'], pMsFor: ['Passive move speed fades out over', 3, ' s'],
    qHits: ['Q katana attacks', 3, ' attacks'], qTime: ['Q katana lasts', 6, ' s'], qAs: ['Q attack speed', 50, '%'], qReach: ['Q extra reach', 125, ' units'],
    wMax: ['W full charge', 1, ' s'], wKeep: ['W releases by itself after', 1.2, ' s'], wMin: ['W shortest dash', 110, ' units'], wLen: ['W longest dash', 280, ' units'], wFront: ['W stabs in front of him', 150, ' units', [0, 400, 5]], wSide: ['W stab to each side', 45, ' units', [0, 200, 5]], wFast: ['W dash speed', 2000, ''], wSlow: ['W charging slows him', 16, '%'], wMore: ['W full charge damage', 50, '% more'], wHide: ['W makes him invisible after', .9, ' s of charging'], wRest: ['W stands still after the dash', .05, ' s', [0, 1, .05]],
    eFar: ['E range', 500, ' units'], eFast: ['E dash speed', 2000, ''], eBack: ['E springs back', 450, ' units'], eAir: ['E spring takes', .32, ' s', [.1, 1, .02]], eSlow: ['E slow', 40, '%'], eSlowT: ['E slow lasts', 1, ' s'], eLand: ['E stands still after he lands', .05, ' s', [0, 1, .05]],
    pMin: ['Passive extra gold per minion, at least', 1, ' gold', [0, 100, 1]], pMax: ['Passive extra gold per minion, at most', 12, ' gold', [0, 100, 1]], pKill: ['Passive extra gold per champion kill', 100, ' gold', [0, 1000, 10]],
    qMax: ['Q full charge', 1, ' s'], qKeep: ['Q releases by itself after', 1.2, ' s'], qMin: ['Q shortest dash', 110, ' units'], qLen: ['Q longest dash', 280, ' units'], qFront: ['Q stabs in front of him', 150, ' units', [0, 400, 5]], qSide: ['Q stab to each side', 45, ' units', [0, 200, 5]], qFast: ['Q dash speed', 1900, ''], qSlow: ['Q charging slows him', 30, '%'], qMore: ['Q full charge damage', 50, '% more'], qHide: ['Q makes him invisible after', 1.2, ' s of charging'], qRest: ['Q stands still after the dash', .05, ' s', [0, 1, .05]],
    wTime: ['W marks last', 4, ' s'], wReady: ['W stays ready to pop', 6, ' s'], wMs: ['W move speed after the pop', 30, '%'], wMsFor: ['W move speed fades out over', 3, ' s'],
    eDash: ['E dash', 300, ' units'], eHits: ['E katana attacks', 3, ' attacks'], eTime: ['E katana lasts', 6, ' s'], eAs: ['E attack speed', 50, '%'], eRange: ['E extra reach', 125, ' units'], eRest: ['E stands still after the dash', .05, ' s', [0, 1, .05]],
    rRange: ['R range', 450, ' units'], rHit: ['R hits after the blink', .1, ' s', [0, .6, .02]], rExec: ['R kills below max health', 15, '%'], rWin: ['R ready again after a kill for', 6, ' s'], rRest: ['R stands still after the hit', .1, ' s', [0, 1, .05]] }, quiet: ['vKind', 'qRest', 'eRest', 'rRest', 'wRest', 'eFast', 'eAir', 'eLand'],
  make: ({ w, CL, k, dm, aim, march, rest, damage, heal, zip, show, move, cd, dist, clamp, slow, jump, ghost, put, cast }) => {
    const neu = u => k(u).vKind === 2, S = stabOf, blade = bladeOf;
    const foe = (u, t) => t.team !== u.team && !t.dead && !(t.inv > 0) && w.sees(u.team, t);
    /* W, the mark: three hits make it ready, from basic attacks, katana attacks and the E dash. Q and R only pop it, they add nothing. Nothing before he has learned it. Only the server counts */
    const sized = (u, t) => { if (CL || !(neu(u) || u.rank.w) || t.kind !== 'champ' || !foe(u, t)) return; const K = markOf(u), m = t.ike && t.ike.by === u ? t.ike : (t.ike = { by: u, n: 0, left: 0 }); if (m.n >= 3) return; m.n++; m.left = m.n >= 3 ? K.ready : K.time; if (m.n >= 3) show(u, 'ikemark', { v: 'none', x: t.x, y: t.y }); };
    const full = (u, t) => !!t.ike && t.ike.by === u && t.ike.n >= 3;
    const pop = (u, t) => { if (CL || !full(u, t) || t.dead) return; const K = markOf(u); t.ike = null; zip(u, K.ms, K.msFor, 'ike', true); ghost(u, K.msFor); /* the pale copies, for as long as the speed */ show(u, 'ikepop', { v: 'blast', x: t.x, y: t.y, r: 110, tint: '#ff4a6e' }); damage(u, t, neu(u) ? k(u).pDmg + k(u).pUp * (u.level - 1) + k(u).pAd / 100 * u.ad : dm(u, 'w'), { spell: 1 }); };
    const struck = (u, t) => full(u, t) ? pop(u, t) : sized(u, t); /* a basic attack or a katana attack landed: the one that fills the mark does not pop it, the next one does */
    /* Q: a charge that runs while he walks, slowed. The release is Q again (letting go of the key on a player's page) */
    const release = (u, c) => { const K = S(u), f = clamp(u.ikQ / K.qMax, 0, 1), a = aim(u, c && c.x != null ? c : u.swing || { x: u.x + u.fx * 100, y: u.y + u.fy * 100 }), len = K.qMin + (K.qLen - K.qMin) * f; u.ikQ = 0; u.swing = null; cd(u, K.key); u.fx = a[0]; u.fy = a[1]; u.path = null; if (u.order && u.order.k !== 'attack') u.order = null;
      show(u, 'ikeqgo', { v: 'none', dx: a[0], dy: a[1], f }); const hurt = dm(u, neu(u) ? 'w2' : 'q') * (1 + K.qMore / 100 * f);
      /* he dashes all the way, through enemies and without hurting anybody. Where he lands he stabs once, straight ahead: the closest one in the box in front of him (qFront past his body, qSide to each side). Somebody he stands on counts. A stun on the way takes the stab away */
      const ahead = t => { const x = t.x - u.x, y = t.y - u.y, f = x * a[0] + y * a[1], s = Math.abs(y * a[0] - x * a[1]); return f > -t.r && f < u.r + K.qFront + t.r && s < K.qSide + t.r; };
      const stab = () => { if (u.stun > 0 || u.up > 0) return; show(u, 'ikeqstab', { v: 'none', dx: a[0], dy: a[1] }); let t = null; for (const q of w.units) if ((q.kind === 'champ' || q.kind === 'minion' || q.kind === 'monster') && foe(u, q) && ahead(q) && (!t || dist(u, q) < dist(u, t))) t = q; if (!t) return; show(u, 'ikeqhit', { v: 'none', x: t.x, y: t.y }); damage(u, t, hurt, { spell: 1 }); if (!neu(u)) pop(u, t); };
      const go = Math.max(1, march(u, a[0], a[1], len)); move(u, 'q_stab', Math.max(.06, go / K.qFast)); /* the blade lands as he does */ show(u, 'ikeq', { v: 'none', x: u.x, y: u.y, dx: a[0], dy: a[1], r: go });
      u.dash = { dx: a[0], dy: a[1], left: go, v: K.qFast, step() { if (u.dash.left <= .01) { rest(u, K.qRest); stab(); } } }; };
    /* the charge of the sneak, on Q or on W */
    const charge = (u, c) => { if (u.ikQ > 0) return release(u, c); u.ikQ = T; u.swing = { x: c.x, y: c.y }; show(u, 'ikeqon', { v: 'none' }); };
    /* the kick of his second kit, after Quinn's Vault: to an enemy, a hit and a slow, then back off them to the side he came from, over walls too. Anybody of the other team: the one nearest the cursor, champions from further away. A dead champion of either team works too, as something to push off. Somebody who dies while he is on his way is one then */
    const wall = (u, c) => { let b = null, bd = 1e9, far = false; for (const t of w.units) { const dead = w.body(t); if (t === u || !w.sees(u.team, t) || (!dead && ((t.kind !== 'champ' && t.kind !== 'minion' && t.kind !== 'monster') || !foe(u, t)))) continue; const d = Math.hypot(t.x - c.x, t.y - c.y) - t.r; if (d > (t.kind === 'champ' && !dead ? 300 : 120)) continue; if (dist(u, t) - t.r > k(u).eFar) { far = true; continue; } if (d < bd) { bd = d; b = t; } } return b || (far ? 'Out of range' : 'Point at an enemy'); };
    const vault = (u, c) => { const K = k(u), t = wall(u, c); if (typeof t === 'string') { show(u, 'no', { say: t }); return false; }
      const l = dist(u, t), sx = l > 1 ? (u.x - t.x) / l : -u.fx, sy = l > 1 ? (u.y - t.y) / l : -u.fy, gap = () => w.body(t) ? 25 : u.r + t.r, len = Math.max(1, l - gap()); let body = w.body(t); u.fx = -sx; u.fy = -sy; u.path = null; u.order = null; let time = 0;
      move(u, 'vault', len / K.eFast); show(u, 'ikerdash', { v: 'none', dx: -sx, dy: -sy, r: len });
      const kick = () => { if (u.stun > 0 || u.up > 0) return; show(u, 'ikekick', { v: 'none', x: t.x, y: t.y, dx: -sx, dy: -sy }); if (!w.body(t)) { damage(u, t, dm(u, 'e3'), { spell: 1 }); if (!CL && !t.dead) slow(t, K.eSlow / 100, K.eSlowT); pop(u, t); }
        const x = t.x + sx * K.eBack, y = t.y + sy * K.eBack; move(u, 'backflip', K.eAir); jump(u, () => ({ x, y }), K.eAir, 90, () => rest(u, K.eLand)); };
      u.dash = { dx: -sx, dy: -sy, left: len, v: K.eFast, step() { const D = u.dash, there = D.left <= .01; /* as in R */ if (w.body(t)) body = true; else if (body || t.dead) { D.left = 0; return; } if (t.gone || t.inv > 0 || (time += T) > .6) { D.left = 0; return; } const d = dist(u, t), on = d - gap(); if (on > (there ? 60 : .5)) { D.dx = u.fx = (t.x - u.x) / d; D.dy = u.fy = (t.y - u.y) / d; D.left = on; } else { D.left = 0; kick(); } } }; };
    /* R, Heart rip: the enemy champion nearest the cursor (within 300 of it) and in range, or why there is none */
    const prey = (u, c) => { const K = k(u); let b = null, bd = 1e9, far = false; for (const t of w.champs) { if (t.kind !== 'champ' || !foe(u, t)) continue; const dc = Math.hypot(t.x - c.x, t.y - c.y) - t.r; if (dc > 300) continue; if (dist(u, t) - t.r > K.rRange) { far = true; continue; } if (dc < bd) { bd = dc; b = t; } } return b || (far ? 'Out of range' : 'Point at an enemy champion'); };
    /* he lands: he heals, a full mark pops first, and that can bring them below the line. Below it, it kills, true damage worth all their health and shield, so the kill is his */
    const rip = (u, t) => { if (CL || t.dead) return; const K = k(u); heal(u, dm(u, 'r2')); show(u, 'ikewheal', { v: 'none' }); pop(u, t);
      if (t.dead) show(u, 'ikerip', { v: 'none', x: t.x, y: t.y }); else if (t.hp < t.max * K.rExec / 100) { show(u, 'ikerip', { v: 'none', x: t.x, y: t.y }); for (let i = 0; i < 2 && !t.dead && t.hp > 0; i++) damage(u, t, i ? 1e7 : t.hp + t.shield + 1, { pure: 1, spell: 1 }); }
      else { show(u, 'ikerhit', { v: 'none', x: t.x, y: t.y }); damage(u, t, dm(u, 'r'), { spell: 1 }); }
      if (t.dead) { u.ikRleft = u.cd.r; u.cd.r = 0; u.ikRw = K.rWin; } }; /* a kill: R is ready again for rWin seconds, then the rest of its cooldown comes back */
    return { target: (u, key, c) => key === 'r' ? prey(u, c) : key === 'e' && neu(u) ? wall(u, c) : null, own: 'qw', /* with the first kit W is never used */
      again: (u, key) => u.ikQ > 0 && key === S(u).key ? Math.max(.05, S(u).qMax + S(u).qKeep - u.ikQ) : 0, hold: 'qw', /* the time left before the charge lets go by itself */
      charged: (u, key, t) => { const K = S(u); if (key !== K.key) return null; const d = dist(u, t), len = K.qMin + (K.qLen - K.qMin) * clamp(u.ikQ / K.qMax, 0, 1); return d <= len + u.r + K.qFront * .7 && (u.ikQ >= K.qMax || len >= d - 50); }, /* for bots: true lets go of the charge. As full as it can be without landing behind them, and once the stab reaches them. If it never does, it lets go by itself, full */
      /* bots: the kick is for a marked champion, or to get away */
      wait: (u, key, t) => key === 'e' && neu(u) && !full(u, t) && u.hp > u.max * .4,
      need: (u, key) => key === 'w' && !neu(u) ? 'Sized up is always on' : u.ikQ > 0 && key !== S(u).key ? 'Not while charging the stab' : '',
      lit: (u, key) => (u.ikQ > 0 && key === S(u).key) || (u.ikK > 0 && key === blade(u).key) || (key === (neu(u) ? 'e' : 'w') && w.champs.some(t => t.team !== u.team && t.ike && t.ike.n >= 3 && (CL || t.ike.by === u))),
      hid: u => u.ikQ >= S(u).qHide, /* invisible to enemies, see w.hid in the engine */
      fades: u => u.ikQ > S(u).qHide - .15, /* about to be. An enemy's page is not told when it happens, it only stops hearing of him, so this is how it knows to fade him out (world.js) */
      exec: u => u.rank.r ? k(u).rExec / 100 : 0, /* the line game.js draws on enemy health bars */
      rate: u => u.as + (u.ikK > 0 ? u.def.as * blade(u).as / 100 : 0), reach: u => u.def.range + (u.ikK > 0 ? blade(u).range : 0),
      speed: (u, v) => v * (u.ikQ > 0 ? 1 - S(u).qSlow / 100 : 1),
      power: (u, t, d) => u.ikK > 0 ? d + dm(u, neu(u) ? 'q2' : 'e') : d,
      landed(u, t) { if (u.ikK > 0) { show(u, 'ikeslash', { v: 'none', x: t.x, y: t.y }); /* only the one it hits, no cone */ struck(u, t); if (--u.ikK <= 0) u.ikK = 0; } else { show(u, 'ikestab', { v: 'none', x: t.x, y: t.y }); struck(u, t); } }, /* a switchblade stab plays its own sound (ikestab) */
      tags: u => [u.ikK > 0 && { a: blade(u).key, n: u.ikK, t: u.ikKT, of: blade(u).time }, u.ikRw > 0 && { a: 'r', t: u.ikRw, of: k(u).rWin }, u.ikQ > 0 && { a: S(u).key, t: Math.max(0, S(u).qMax - u.ikQ), of: S(u).qMax }],
      note: u => [u.ikK > 0 ? `Katana ${u.ikK} of 3` : '', u.ikQ > 0 ? (u.ikQ >= S(u).qHide ? 'Invisible, charging the stab' : 'Charging the stab') : ''].filter(Boolean).join(', '),
      /* his passive: what a last hit or a kill pays on top */
      extra(u, t) { const K = k(u); return t.kind === 'champ' ? K.pKill : t.kind === 'minion' ? Math.round(K.pMin + Math.random() * Math.max(0, K.pMax - K.pMin)) : 0; },
      fatal(u) { Object.assign(u, { ikQ: 0, ikK: 0, ikRw: 0, swing: null }); return false; },
      tick(u) { const K = k(u), Z = S(u); if (u.ikK > 0 && (u.ikKT -= T) <= 0) u.ikK = 0; if (u.ikRw > 0 && (u.ikRw -= T) <= 0) { u.ikRw = 0; u.cd.r = Math.max(u.cd.r, (u.ikRleft || 0) - K.rWin); } u.range = u.def.range + (u.ikK > 0 ? blade(u).range : 0);
        if (u.ikQ > 0) { if (u.stun > 0 || u.up > 0 || u.charm || u.knock) { u.ikQ = 0; u.swing = null; cd(u, Z.key); } else { u.ikQ += T; u.atk = Math.max(u.atk, 2 * T); if (u.ikQ >= Z.qMax + Z.qKeep) release(u); } }
        if (!CL) { for (const t of w.champs) if (t.ike && t.ike.by === u && (t.dead || (t.ike.left -= T) <= 0)) t.ike = null; } },
      /* the second kit: the katana without a dash, on the move. His next basic attack comes at once */
      q(u, c) { if (!neu(u)) return charge(u, c); const a = aim(u, c); u.ikK = blade(u).hits; u.ikKT = blade(u).time; u.atk = 0; cd(u, 'q'); show(u, 'ikekatana', { v: 'none', dx: a[0], dy: a[1], cut: 1 }); },
      w: (u, c) => neu(u) ? charge(u, c) : false, /* the first kit: always on, the press is stopped by need */
      e(u, c) { if (neu(u)) return vault(u, c); const K = k(u), a = aim(u, c); u.ikK = K.eHits; u.ikKT = K.eTime; u.atk = 0; show(u, 'ikekatana', { v: 'none' });
        u.fx = a[0]; u.fy = a[1]; u.path = null; const go = Math.max(1, march(u, a[0], a[1], K.eDash)); move(u, 'dash', go / 1500 + .03); /* he lands as the dash ends */ show(u, 'ikee', { v: 'box', x: u.x, y: u.y, dx: a[0], dy: a[1], r: K.eDash, wide: 30, tint: '#9be8ff' }); const cut = new Set(); u.dash = { dx: a[0], dy: a[1], left: go, v: 1500, step() { if (u.dash.left <= .01) rest(u, K.eRest); if (CL) return; for (const t of w.units) if ((t.kind === 'champ' || t.kind === 'minion' || t.kind === 'monster') && !cut.has(t) && foe(u, t) && dist(u, t) < u.r + t.r + 25) { cut.add(t); const got = damage(u, t, dm(u, 'e2'), { spell: 1 }); sized(u, t); /* one hit for the mark. It never pops a full one */ if (got > 0) show(u, 'ikeecut', { v: 'none', x: t.x, y: t.y, dx: a[0], dy: a[1] }); } } }; }, /* every enemy he passes is cut once, with blood if it hurt */
      /* a blink behind them (the side away from him), then the hit a moment later (rHit). With the cursor clearly past their body he picks that side instead. A wall there: the nearest side that has room. A stun in that moment takes the hit away */
      r(u, c) { const K = k(u), t = prey(u, c); if (typeof t === 'string') { show(u, 'no', { say: t }); return false; } u.ikRw = 0; /* used again inside the window after a kill: its normal cooldown starts */
        const gap = u.r + t.r + 10, away = dist(u, t), off = Math.hypot(c.x - t.x, c.y - t.y), x = u.x, y = u.y, own = off > t.r + 10, l = own ? off : away || 1, bx = own ? (c.x - t.x) / l : away ? (t.x - x) / l : -t.fx, by = own ? (c.y - t.y) / l : away ? (t.y - y) / l : -t.fy;
        let room = -1, sx = bx, sy = by; for (const g of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { const dx = bx * Math.cos(g) - by * Math.sin(g), dy = bx * Math.sin(g) + by * Math.cos(g), m = march({ x: t.x, y: t.y }, dx, dy, gap); if (m > room + 1) { room = m; sx = dx; sy = dy; } if (room >= gap - 1) break; }
        put(u, t.x + sx * room, t.y + sy * room); show(u, 'ikeblink', { v: 'none', x: u.x, y: u.y, x2: x, y2: y, d: K.rHit * .6 }); move(u, 'q_stab', K.rHit);
        cast(u, [-sx, -sy], K.rHit, () => { rest(u, K.rRest); if (t.dead || t.gone || t.inv > 0 || !w.champs.includes(t)) return; const d = dist(u, t) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d; rip(u, t); }); } }; },
  plan: ['adl1', 'mshaste', 'adlhaste1', 'adl2', 'adpen1', ['adar2', 'admr1']],
  snd: {}, ai: { q: ['at', 520, 0, .3, .7], e: ['at', 350], r: ['at', 450, 0, 0, .8, 'low'] }, ai2: { q: ['at', 320, 0, 0, .9], w: ['at', 520, 0, .3, .7], e: ['at', 'eFar', 0, 0, .9] },
  look: { attack: ['stab', 'stab2'], follow: .3, /* the stab's follow through takes at most .3 s, then he is back in his stance */ armed: u => u.ikK > 0 ? ['katana1', 'katana2'] : null, loop: u => u.ikQ > 0 ? 'sneak' : null, /* creeping while Q charges */ hide: u => u.ikK > 0 ? ['katanaS', 'knife'] : ['katana'], /* the katana is in its sheath on his right hip (katanaS) until E, then in his left hand (katana) instead of the switchblade */ run: 'swagger', calm: { from: 'idle', k: .75, re: /^(shoulder|arm|fore|hand)[LR]$/, pin: 'hips' } } });

/* ---------- 8. Porter (Roamer in files and code), a traveller with a suitcase full of ghosts. Cameron's. How his abilities look is in fx/roamer.js ---------- */
/* the shape of his W: how far it goes at angle a from the way he faces (to the left is plus), as a share of its reach. A circle pushed a little ahead, the same as quakeEdge in fx/quake.js, which draws it. test/roamer.js checks that they stay the same */
const oval = a => .94 + .06 * Math.cos(a); let wide = 0; for (let i = 0; i < 720; i++) wide = Math.max(wide, oval(i / 360 * Math.PI)); const quakeEdge = a => oval(a) / wide;
add('roamer', { name: 'Porter', role: 'Mage. A traveller with ghosts in his suitcase', magic: 1, hp: 600, hpG: 101, ad: 58, adG: 3, armor: 24, arG: 4.2, mr: 19, mrG: 2.1, as: .65, asG: 2.6, ms: 330, range: 550, body: 58, regen: 3.5, mana: 400, manaG: 50, mreg: 1.8, mregG: .12, wind: .2, shot: 1700,
  passive: ['No passive yet', 'He does not have one yet.'], q: ['Black cats', 'Throw a swarm of black cats out of his suitcase in a narrow cone, after a moment of standing still. They damage every enemy they run through and push them back. A stun during that moment stops it.'], w: ['Tremor', 'Stand still for a moment, then stomp the ground. The street shakes in a circle that reaches a little further in front of him, damaging enemies and scaring them: they run away from him, slower than usual, and can do nothing else.'],
  e: ['Round trip', 'Throw out a ghostly cat with his train ticket in its mouth. It walks in circles where it lands. Use this again while the cat is there to travel back to that spot, over walls. Enemies can see the cat.'], r: ['End of the line', 'Chain up an enemy champion near him. They are damaged and stunned.'],
  /* his second kit (vKind 2), a mage support, the one he has from the start. The first is still there: a switch in the testing tools under Practice while you play him. Q also fears, W is two small slams, E is a lantern an ally can take, R is the same */
  q2: ['Black cats', 'Throw a swarm of black cats out of his suitcase in a narrow cone, after a moment of standing still. They damage every enemy they run through, push them back a little and scare them: they run away from him and can do nothing else. A stun during that moment stops it.'], w2: ['Aftershock', 'Stomp the ground. The street breaks open in a small circle at his feet, and right after it in another one where you aimed. Enemies can see where the second one will land from the start. Each damages enemies and slows them heavily, and stuns enemy champions for a very short moment.'],
  e2: ['Night light', 'Throw out a ghostly cat that sets down a lantern. The first ally champion to right click it gets a shield and is pulled to him, over walls. The lantern goes out if he moves too far away from it.'],
  only: { qFear: 2, qPace: 2, qNudge: 2, qPush: 1, w: 1, wSize: 1, wFear: 1, wPace: 1, w2: 2, wFar: 2, wPit: 2, wGap: 2, wHeavy: 2, wHeavyT: 2, wJolt: 2, e: 2, eLen: 1, eTime: 1, eFar: 2, eStay: 2, eTake: 2, eHold: 2, eLeash: 2 },
  cost: { q: [65, 5], w: [60, 5], e: [70, 5], r: [120, 0] }, cd: { q: [8, 7.5, 7, 6.5, 6], w: [13, 12, 11, 10, 9], e: [20, 18, 16, 14, 12], r: [110, 95, 80] }, dmg: { q: ['Damage', [70, 110, 150, 190, 230], { ap: .7 }], w: ['Damage', [60, 95, 130, 165, 200], { ap: .6 }], w2: ['Each slam', [45, 75, 105, 135, 165], { ap: .45 }], e: ['Shield', [50, 80, 110, 140, 170], { ap: .3, pct: .03 }], r: ['Damage', [150, 250, 350], { ap: .8 }] },
  kit: { vKind: ['Kit (the new one is 2)', 2, ' of 2'], qNudge: ['Q pushes back', 90, ' units'], qFear: ['Q fear lasts', 1, ' s'], qPace: ['Q feared enemies run at', 60, '% of their speed', [0, 150, 5]],
    wFar: ['W second slam reaches', 600, ' units'], wPit: ['W size of each slam', 175, ' units'], wGap: ['W second slam comes after', .3, ' s', [0, 3, .05]], wHeavy: ['W slow', 60, '%'], wHeavyT: ['W slow lasts', 1.5, ' s'], wJolt: ['W stuns for', .15, ' s', [0, 1, .05]],
    eFar: ['E range', 900, ' units'], eStay: ['E lantern stays for', 6, ' s'], eTake: ['E ally can take it from', 300, ' units'], eHold: ['E shield lasts', 3, ' s'], eLeash: ['E lantern goes out past', 1500, ' units', [300, 5000, 50]], ePull: ['E pull speed', 1500, '', [300, 4000, 50]],
    qLen: ['Q range', 650, ' units'], qDeg: ['Q to each side', 11, ' degrees'], qWait: ['Q wind up', .4, ' s'], qRest: ['Q stands still after', .2, ' s', [0, 1, .05]], qPush: ['Q pushes back', 200, ' units'], qTime: ['Q cats reach the end after', .55, ' s'],
    wSize: ['W reach in front', 340, ' units'], wWait: ['W wind up', .15, ' s'], wRest: ['W stands still after', .2, ' s', [0, 1, .05]], wTime: ['W reaches the edge after', .2, ' s'], wFear: ['W fear lasts', 1, ' s'], wPace: ['W feared enemies run at', 60, '% of their speed', [0, 150, 5]],
    eLen: ['E range', 650, ' units'], eWait: ['E wind up', .1, ' s', [0, 1, .05]], eFly: ['E cat flies for', .3, ' s'], eTime: ['E cat stays for', 6, ' s'], eGo: ['E travel wind up', .2, ' s'], eRest: ['E stands still after the throw', .1, ' s', [0, 1, .05]],
    rRange: ['R range', 500, ' units'], rWait: ['R wind up', .2, ' s'], rRest: ['R stands still after', .2, ' s', [0, 1, .05]], rFly: ['R chains arrive after', .18, ' s'], rStun: ['R stun', 1.75, ' s'] }, quiet: ['vKind', 'ePull', 'qWait', 'qRest', 'qTime', 'wWait', 'wRest', 'wTime', 'eWait', 'eFly', 'eGo', 'eRest', 'rWait', 'rRest', 'rFly'],
  make: ({ w, CL, k, dm, at, aim, cast, rest, cone, hits, damage, shove, fear, stun, slow, shield, jump, zone, spotAt, put, mine, after, show, move, cd, dist, clamp }) => {
    const neu = u => k(u).vKind === 2, foe = (u, t) => t.team !== u.team && !t.dead && !(t.inv > 0) && w.sees(u.team, t), ticket = u => mine(u, 'ticket').find(z => !z.done);
    /* something that runs outward for so many seconds: f(share of the way, 0 to 1) every step. Only the server hurts anyone */
    const spread = (time, f) => { if (CL) return; let t = 0; const step = () => { t += T; f(Math.min(1, t / Math.max(T, time))); if (t < time) after(T, step); }; step(); };
    /* the enemy champion nearest the cursor (within 300 of it) and in range, or why there is none */
    const prey = (u, c) => { let b = null, bd = 1e9, far = false; for (const t of w.champs) { if (!foe(u, t)) continue; const d = Math.hypot(t.x - c.x, t.y - c.y) - t.r; if (d > 300) continue; if (dist(u, t) - t.r > k(u).rRange) { far = true; continue; } if (d < bd) { bd = d; b = t; } } return b || (far ? 'Out of range' : 'Point at an enemy champion'); };
    /* one shake of the street: runs out from x, y to its edge, the shape that is drawn. Everyone in it once */
    const tremor = (u, x, y, a, size, time, id, then) => { const face = Math.atan2(a[1], a[0]), hit = new Set();
      spread(time, f => hits(u, x, y, size * f, t => { const d = Math.hypot(t.x - x, t.y - y); if (hit.has(t) || d - t.r > size * f * quakeEdge(Math.atan2(t.y - y, t.x - x) - face)) return; hit.add(t); show(u, 'roamshake', { v: 'none', t, x: t.x, y: t.y }); damage(u, t, dm(u, id), { spell: 1 }); if (!t.dead) then(t); })); };
    const lamps = u => mine(u, 'lantern').filter(z => !z.done), POP = .1; // POP: seconds each small slam needs to reach its edge
    return { target: (u, key, c) => key === 'r' ? prey(u, c) : null, own: 'r', // stT: how long the ticket can still be used
      again: (u, key) => key === 'e' && u.stT > 0 && ticket(u) ? u.stT : 0, gap: (u, key) => key === 'e' ? Math.max(0, u.stT - k(u).eTime) : 0, /* it has to land first */
      lit: (u, key) => key === 'e' && u.stT > 0 && !!ticket(u), wait: (u, key, t) => key === 'e' && neu(u) ? /* bots: only for a hurt friend who is some way off */ !w.champs.some(q => q !== u && q.team === u.team && !q.dead && q.hp < q.max * .6 && dist(u, q) > 350 && dist(u, q) < k(u).eFar) : key === 'e' && u.stT > 0 && dist(ticket(u) || u, t) < dist(u, t), /* bots: never back toward whoever they run from */
      tags: u => [u.stT > 0 && ticket(u) && { a: 'e', n: 0, t: Math.min(u.stT, k(u).eTime), of: k(u).eTime }],
      /* the cats run out through the cone, everyone is hurt once, as they reach them */
      q(u, c) { const K = k(u), a = aim(u, c); move(u, 'attack', K.qWait); show(u, 'roamcall', { v: 'none', d: K.qWait, key: 'q' }); cast(u, a, K.qWait, () => { const x = u.x, y = u.y, hit = new Set(); rest(u, K.qRest); show(u, 'roamcats', { v: 'none', dx: a[0], dy: a[1], r: K.qLen, deg: K.qDeg, d: K.qTime });
        spread(K.qTime, f => cone(u, x, y, a[0], a[1], K.qLen * (1 - (1 - f) ** 1.45) /* fast at first, like the cats */, K.qDeg, t => { if (hit.has(t)) return; hit.add(t); show(u, 'roamcathit', { v: 'none', t, x: t.x, y: t.y }); damage(u, t, dm(u, 'q'), { spell: 1 }); if (t.dead) return; const l = Math.hypot(t.x - x, t.y - y) || 1; shove(t, (t.x - x) / l, (t.y - y) / l, neu(u) ? K.qNudge : K.qPush, { v: 700, ease: 1 }); if (neu(u)) fear(t, u, K.qFear, K.qPace / 100, x, y); })); }); },
      w(u, c) { const K = k(u), a = aim(u, c); move(u, 'stomp', K.wWait); show(u, 'roamcall', { v: 'none', d: K.wWait, key: 'w' });
        /* the second kit: a small slam at his feet, and another one where he aimed, right after it. The spot of the second one is fixed and marked the moment he presses the key (Cameron). spot: whoever can see that place is told, also when they cannot see him (tells() in server.js) */
        const two = neu(u), p = two && at(u, c, K.wFar); let begun = false;
        if (two) show(u, 'roamspot', { v: 'none', x: p.x, y: p.y, dx: a[0], dy: a[1], r: K.wPit, d: K.wWait + K.wGap, spot: 1 });
        cast(u, a, K.wWait, () => { begun = true; const x = u.x, y = u.y; rest(u, K.wRest);
        if (two) { const slam = (x, y, more) => { show(u, 'roamquake', { v: 'none', x, y, dx: a[0], dy: a[1], r: K.wPit, ...more }); tremor(u, x, y, a, K.wPit, POP, 'w2', t => { slow(t, K.wHeavy / 100, K.wHeavyT); if (t.kind === 'champ' && K.wJolt > 0) stun(t, K.wJolt); }); };
          slam(x, y); after(K.wGap, () => slam(p.x, p.y, { far: 1, spot: 1 })); return; }
        show(u, 'roamquake', { v: 'none', dx: a[0], dy: a[1], r: K.wSize });
        tremor(u, x, y, a, K.wSize, K.wTime, 'w', t => fear(t, u, K.wFear, K.wPace / 100, x, y)); });
        /* stopped during the wind up (stunned, pushed, scared, dead): nothing lands, so the mark goes */
        if (two) { const mine = u.cast, look = () => { if (begun) return; if (u.cast !== mine || u.dead) show(u, 'roamspotoff', { v: 'none', x: p.x, y: p.y, spot: 1 }); else after(T, look); }; after(T, look); } },
      /* the lantern of his second kit. lamp: the zone an ally can take with a right click. The engine asks take() whether they can from where they are, and grab() pulls t to him. Both also run on the page of whoever takes it */
      lamp: 'lantern', take: (u, z, t) => z.t >= k(u).eFly && dist(z, t) <= k(u).eTake + t.r,
      grab(u, z, t) { const K = k(u), x = t.x, y = t.y, d = dist(u, t), gap = u.r + t.r + 15, time = clamp(d / K.ePull, .15, .8); z.done = 1; Object.assign(t, { order: null, path: null, wind: null, cast: null, dash: null, recall: 0 });
        if (!CL) { shield(t, dm(u, 'e'), K.eHold, u); show(u, 'roamtake', { v: 'none', t, x: z.x, y: z.y, x2: u.x, y2: u.y, d: time }); }
        /* to the side of him they come from, wherever he goes meanwhile. Somebody closer than that stays where they are */
        jump(t, () => { const l = Math.hypot(x - u.x, y - u.y) || 1; return d <= gap ? { x, y } : { x: u.x + (x - u.x) / l * gap, y: u.y + (y - u.y) / l * gap }; }, time, 45, () => {}); },
      e(u, c) { const K = k(u), old = ticket(u);
        if (neu(u)) { const q = spotAt(u, c, K.eFar), a = aim(u, q); move(u, 'attack', K.eWait); u.path = null; cast(u, a, K.eWait, () => { rest(u, K.eRest); for (const z of lamps(u)) z.done = 1; show(u, 'roamlamp', { v: 'none', x: q.x, y: q.y, d: K.eFly, n: K.eStay });
          const out = z => show(u, 'roamlost', { v: 'none', x: z.x, y: z.y }); zone(u, 'lantern', q.x, q.y, 110, K.eFly + K.eStay, { every: .1, run(z) { if (u.dead || dist(u, z) > K.eLeash) { z.done = 1; out(z); } }, end: out }); }); return; }
        /* back to the ticket. It waits for him while he winds up, and stays if a stun stops him */
        if (u.stT > 0 && old) { u.stT = Math.max(u.stT, K.eGo + .1); old.d = Math.max(old.d, old.t + K.eGo + .1); show(u, 'roamgo', { v: 'none', x2: old.x, y2: old.y, d: K.eGo }); u.path = null;
          cast(u, [u.fx, u.fy], K.eGo, () => { if (old.done) return; old.done = 1; u.stT = 0; put(u, old.x, old.y); show(u, 'roamcome', { v: 'none', x: old.x, y: old.y }); }); u.cast.lock = 1; return; }
        const q = spotAt(u, c, K.eLen), a = aim(u, q); move(u, 'attack', K.eWait); u.path = null; cast(u, a, K.eWait, () => { u.stT = K.eFly + K.eTime; rest(u, K.eRest); show(u, 'roamticket', { v: 'none', x: q.x, y: q.y, d: K.eFly, n: K.eTime });
        zone(u, 'ticket', q.x, q.y, 60, K.eFly + K.eTime, { every: .1, run(z) { if (!u.dead) return; z.done = 1; u.stT = 0; show(u, 'roamlost', { v: 'none', x: z.x, y: z.y }); }, end(z) { u.stT = 0; show(u, 'roamlost', { v: 'none', x: z.x, y: z.y }); } }); }); },
      /* the chains follow whoever they were meant for, however they dodge. The cooldown starts when they leave his hand */
      r(u, c) { const K = k(u), t = prey(u, c); if (typeof t === 'string') { show(u, 'no', { say: t }); return false; } const a = aim(u, t); move(u, 'attack', K.rWait);
        cast(u, a, K.rWait, () => { rest(u, K.rRest); if (t.dead) return; cd(u, 'r'); show(u, 'roamchain', { v: 'none', t, x: t.x, y: t.y, d: K.rFly + K.rStun }); if (CL) return;
          after(K.rFly, () => { if (t.dead || t.inv > 0 || !w.champs.includes(t)) return; stun(t, K.rStun); show(u, 'roambind', { v: 'none', t, x: t.x, y: t.y }); damage(u, t, dm(u, 'r'), { spell: 1 }); }); }); } }; },
  plan: ['aphastemana1', 'mshaste', 'apmp1', ['apar1', 'apmrten1'], 'ap1', 'apmpen1'],
  snd: { loose: 'ratk', over: 'rmew', hit: 'rhit', hitOver: 'rhmew' }, ai: { r: ['at', 480], w: ['at', 300, 0, 0, .8], q: ['lead', 600, 1200, .4, .8], e: ['away', 450, 0, 0, .5, 'hurt'] }, ai2: { w: ['lead', 560, 99999, .5, .8], e: ['ally', 'eFar', 0, 0, .8, 'hurt'] },
  look: { run: 'walk', goo: {} /* basic attacks are the ghost magic of fx/hex.js, from the bone handtip. What is in here differs from its sliders, like { size: 1.2 } */ } });

/* ---------- 9. Lush (Drunk in files and code), the tipsy support. Cameron's. Her moves are rough first versions (people/Cameron/drunk/moves.json) ---------- */
/* R is on its own (tie and yank below), so it can be swapped for another ult without touching the rest */
add('drunk', { name: 'Lush', role: 'Support. Gets faster the more she helps', magic: 1, hp: 590, hpG: 98, ad: 52, adG: 2.5, armor: 27, arG: 4.3, mr: 22, mrG: 2.1, as: .64, asG: 2.2, ms: 330, range: 425, body: 58, regen: 4.5, mana: 400, manaG: 50, mreg: 1.8, mregG: .12, wind: .19, shot: 1500,
  passive: ['Tipsy', 'Healing an ally champion or damaging an enemy champion with an ability gives move speed. Pulling one back with E counts too. It stacks. Basic attacks do not count.'], q: ['On the house', 'Send out a slow, wide orb. It passes through everyone and heals each ally champion it touches. It bounces off the first wall it meets, and then it can heal everyone again. It heals her too, if it touches her after it left her hands. Enemies it touches take damage once each, minions a little less. Champions are also slowed a little.'], w: ['Liquid courage', 'Toss a drink to the champion nearest the cursor, or drink it herself: point at her or press Alt+W. She or an ally gets a shield, move speed and attack speed. When it wears off they are hungover and slowed for a moment. An enemy gets a bad one: they move and attack a little slower for a short time, without taking damage.'],
  e: ['Kicked out', 'A sudden, hard kick in a narrow line. Damages enemies and sends them flying back. If it hits, press E again within a moment to pull them back to her. Both end in a very short stun. She needs a moment to find her feet again, hit or miss, but the pull does not have to wait for it.'], r: ['Pay your tab', 'Tie a rope of liquor to every enemy champion around her. They are slowed while it holds, and she can move and use her other abilities. Then she yanks them all in and damages them. Getting far enough away breaks the rope.'],
  r2: ['Pay your tab', 'Everyone has had enough. Every enemy champion around her is poisoned and takes damage over time, however far they run. It stops short of killing them.'], only: { r: 1, r2: 2, rTime: 1, rSlow: 1, rSnap: 1, rLast: 2 } /* on the ability card with which kind of R */,
  cost: { q: [65, 5], w: [75, 5], e: [55, 5], r: [120, 0] }, cd: { q: [8, 7.5, 7, 6.5, 6], w: [14, 13, 12, 11, 10], e: [12, 11, 10, 9, 8], r: [120, 105, 90] }, dmg: { q: ['Heals each ally', [50, 75, 100, 125, 150], { ap: .25, pct: .04 }], q2: ['Damage to enemies', [40, 60, 80, 100, 120], { ap: .3 }], w: ['Shield', [60, 90, 120, 150, 180], { ap: .3, pct: .04 }], e: ['Damage', [60, 95, 130, 165, 200], { ap: .5 }], r: ['Damage', [150, 225, 300], { ap: .7 }], r2: ['Damage in all', [225, 350, 475], { ap: 1 }] },
  kit: { pUp: ['Passive each', 6, '% move speed'], pMax: ['Passive stacks up to', 5, ' times', [1, 10, 1]], pTime: ['Passive lasts', 4, ' s'],
    qLen: ['Q range', 900, ' units'], qWide: ['Q to each side', 90, ' units'], qFast: ['Q speed', 425, ''], qBank: ['Q bounces off walls', 1, ' times', [0, 5, 1]], qLess: ['Q damage to minions', 75, '%', [0, 200, 5]], qSlow: ['Q slows enemies', 15, '%'], qSlowT: ['Q slow lasts', 1, ' s'], qWait: ['Q wind up', .2, ' s', [0, 1, .05]], qRest: ['Q stands still after', .1, ' s', [0, 1, .05]],
    wRange: ['W range', 650, ' units'], wTime: ['W lasts', 4, ' s'], wMs: ['W move speed', 25, '%'], wAs: ['W attack speed', 35, '%'], wSlow: ['W hangover slow', 30, '%'], wSick: ['W hangover lasts', 1.75, ' s'], wFoeMs: ['W slows an enemy', 15, '%'], wFoeAs: ['W enemy attacks slower', 20, '%'], wFoeT: ['W on an enemy lasts', 2, ' s'], wWait: ['W wind up', .1, ' s', [0, 1, .05]], wRest: ['W stands still after', .05, ' s', [0, 1, .05]],
    eLen: ['E range', 480, ' units'], eWide: ['E to each side', 50, ' units'], ePush: ['E knocks back', 400, ' units'], eFast: ['E knock back speed', 2600, '', [600, 5000, 100]], eHold: ['E holds them before they fly', .05, ' s', [0, .3, .01]], eWait: ['E wind up', .08, ' s', [0, 1, .01]], eRest: ['E stands still after', .5, ' s', [0, 1, .05]], eStun: ['E stuns at the end of either', .35, ' s', [0, 2, .05]],
    eAgain: ['E time to press it again', .75, ' s', [0, 5, .05]], ePull: ['E pulls them back', 400, ' units'], eGap: ['E pull stops at', 130, ' units from her'], eSpan: ['E pull reaches', 1000, ' units'], eReel: ['E pull speed', 2600, '', [600, 5000, 100]], eTug: ['E pull wind up', .14, ' s', [0, 1, .01]], eCalm: ['E stands still after the pull', .3, ' s', [0, 1, .05]],
    rSize: ['R size', 450, ' units'], rTime: ['R ropes hold for', 2, ' s'], rSlow: ['R slow', 35, '%'], rSnap: ['R rope breaks at', 900, ' units'], rGap: ['R yanks them to', 160, ' units from her'], rKind: ['R: 1 ropes, 2 poison', 2, ' of 2'], rLast: ['R poison lasts', 10, ' s'], rBeat: ['R poison hurts every', .5, ' s', [.1, 2, .1]], rWait: ['R wind up', .4, ' s', [0, 1, .05]], rRest: ['R stands still after', .1, ' s', [0, 1, .05]] }, quiet: ['qWait', 'qRest', 'wWait', 'wRest', 'eFast', 'eHold', 'eWait', 'eRest', 'eGap', 'eSpan', 'eReel', 'eTug', 'eCalm', 'rGap', 'rKind', 'rBeat', 'rWait', 'rRest'],
  make: ({ w, CL, k, dm, aim, cast, rest, beam, line, damage, heal, shield, zip, pep, shove, stun, slow, dull, show, move, dist }) => {
    const up = u => { const K = k(u); if (CL) return; u.force = Math.min(K.pMax, (u.force || 0) + 1); u.forceT = K.pTime; };
    /* who her W is for: the friend under the mouse or herself (c.id, see pals), else the champion nearest the cursor (within 300 of it) and in range,
       a friend or an enemy she can see. Herself only with the cursor right on her, or with Alt. Or why there is nobody */
    const pal = (u, c) => { let b = null, bd = 1e9, far = false; for (const t of w.champs) { if (t.dead || (t.team !== u.team && (t.inv > 0 || !w.sees(u.team, t)))) continue; const mine = c.id === t.id && t.team === u.team, d = mine ? -1e9 : Math.hypot(t.x - c.x, t.y - c.y) - t.r;
      if (d > (t === u ? 0 : 300)) continue; if (t !== u && dist(u, t) - t.r > k(u).wRange) { far = true; continue; } if (d < bd) { bd = d; b = t; } } return b || (far ? 'Out of range' : 'Point at a champion'); };
    const near = u => w.champs.filter(t => t.team !== u.team && !t.dead && !(t.inv > 0) && dist(u, t) - t.r < k(u).rSize);
    /* Q bounces the way Clug's Boulder does (public/boulder.js): off the true line of walls and towers, and off his wall. What is left of its
       range goes on the new way. s.left: bounces to go. Without any it ends at the wall. True when it bounced just now */
    const curves = (x, y) => w.zones.filter(z => z.k === 'bouldercurve' && !z.done).map(z => (root.Boulder || require('./boulder.js')).wallAt(z, x, y));
    const bank = s => { const { dx, dy } = s; if (!w.bounce(s, Math.max(30, s.v * T + 6), curves)) return false;
      if (s.left < 1) { s.len = 0; s.dx = dx; s.dy = dy; return false; }
      s.left--; return true; };
    /* R: tied holds who is on a rope. Only the server knows. stT is how long the ropes still hold */
    const tie = u => { const K = k(u); u.stT = K.rTime; if (CL) return; u.hauled = 0; u.tied = near(u); for (const t of u.tied) show(u, 'drunktie', { v: 'none', sly: 1, t, d: K.rTime }); };
    const HAUL = .3; // seconds
    /* the poison (rKind 2, the one she starts with), after Pocket's: everyone near is poisoned, wherever they go, also when she dies. It never kills.
       u.sick: { t, n: beats left, at: the next one, each: its damage }. st is 2 while it runs, so ropes and poison are told apart.
       Only the first beat counts as her attacking them, or towers would turn on her for all of it */
    const spike = u => { const K = k(u); u.st = 2; u.stT = K.rLast; if (CL) return; const n = Math.max(1, Math.round(K.rLast / K.rBeat)), all = near(u);
      u.sick = [...(u.sick || []).filter(q => !all.includes(q.t)), ...all.map(t => ({ t, n, at: w.t + K.rBeat, gap: K.rBeat, each: dm(u, 'r2') / n, first: 1, cause: u.cause }))]; for (const t of all) { up(u); show(u, 'drunkpoison', { v: 'none', sly: 1, t, d: K.rLast }); } };
    const ache = u => { if (CL || !u.sick) return; for (const q of u.sick) { if (q.t.dead || !w.champs.includes(q.t)) q.n = 0; else if (w.t >= q.at - 1e-6) { q.at += q.gap; q.n--; show(u, 'drunkache', { v: 'none', sly: 1, t: q.t }); damage(u, q.t, q.each, { spell: 1, burn: 1, spare: 1, back: !q.first, cause: q.cause }); q.first = 0; } }
      if (!(u.sick = u.sick.filter(q => q.n > 0)).length) u.sick = null; };
    /* E twice: the kick, then the pull. eS is how long she can still press it again, from the first press on, and the page of whoever plays her is told.
       eNow is the same on her own page only, until the server's answer gets there. booted: who the kick hit, only the server knows */
    const twice = u => Math.max(u.eS || 0, CL ? u.eNow || 0 : 0), over = u => { u.eS = u.eNow = 0; u.booted = null; }, caught = u => (u.booted || []).filter(t => !t.dead && w.units.includes(t) && !(t.inv > 0) && dist(u, t) - t.r < k(u).eSpan);
    const reel = (u, t) => { const K = k(u), d = dist(u, t) || 1, dx = (u.x - t.x) / d, dy = (u.y - t.y) / d, len = Math.min(K.ePull, d - K.eGap), daze = () => stun(t, K.eStun); if (t.kind === 'champ') up(u); /* no damage, so dealt() does not count it */ show(u, 'drunkreeled', { v: 'none', sly: 1, t, x: t.x, y: t.y, dx, dy, r: Math.max(0, len) }); if (len > 0) shove(t, dx, dy, len, { v: K.eReel, ease: 1, hold: K.eHold, done: daze }); else daze(); };
    const free = (u, t) => show(u, 'drunksnap', { v: 'none', sly: 1, t });
    const yank = u => { const K = k(u), all = (u.tied || []).filter(t => !t.dead && w.champs.includes(t)); u.tied = null; if (!all.length) return; show(u, 'drunkyank', { v: 'none' });
      for (const t of all) { damage(u, t, dm(u, 'r'), { spell: 1 }); if (t.dead) continue; const d = dist(u, t) || 1; if (d > K.rGap) shove(t, (u.x - t.x) / d, (u.y - t.y) / d, d - K.rGap, { v: 1700, ease: 1 }); } };
    return { target: (u, key, c) => key === 'w' ? pal(u, c) : null, pals: 'w', again: (u, key) => key === 'e' ? twice(u) : 0, speed: (u, v) => v * (1 + k(u).pUp / 100 * (u.force || 0)),
      dealt(u, t, d, o) { if (t.kind === 'champ' && t.team !== u.team && !(o && (o.item || o.burn || o.basic))) up(u); },
      tags: u => [u.force > 0 && { a: 'passive', n: u.force, t: u.forceT, of: k(u).pTime }, u.stT > 0 && { a: 'r', n: 0, t: u.stT, of: u.st === 2 ? k(u).rLast : k(u).rTime }], note: u => u.force ? `Tipsy ${u.force} of ${k(u).pMax}` : '',
      need: (u, key) => key === 'e' ? !CL && u.eS > 0 && !caught(u).length ? 'Nobody to pull back' : '' : key !== 'r' ? '' : u.stT > 0 && u.st !== 2 ? 'The ropes are already out' : near(u).some(t => w.sees(u.team, t)) ? '' : 'No enemy champion close enough',
      tick(u) { ache(u);
        /* the pull does not wait until she stands again. A second press after a kick that hit nobody is forgotten */
        if (twice(u) > 0) { if (u.sbuf && u.sbuf.k === 'e' && u.rest > 0 && !u.cast) u.rest = 0; u.eNow = Math.max(0, (u.eNow || 0) - T); if ((u.eS = (u.eS || 0) - T) <= 0) { u.eS = 0; u.booted = null; } } else if (u.sbuf && u.sbuf.k === 'e' && u.cd.e > .3) u.sbuf = null;
        if (CL || !u.tied) return; const K = k(u); u.tied = u.tied.filter(t => { if (t.dead || !w.champs.includes(t)) return false; if (dist(u, t) > K.rSnap) { free(u, t); return false; } slow(t, K.rSlow / 100, .15); return true; });
        /* she takes hold just before the ropes come in, so the haul lands with the yank. Never over another ability */
        if (u.tied.length && !u.hauled && u.stT <= HAUL && !u.cast) { u.hauled = 1; move(u, 'pull', u.stT); } },
      done(u) { u.st = 0; yank(u); }, down(u) { u.st = u.stT = 0; over(u); ache(u); if (u.tied) for (const t of u.tied) free(u, t); u.tied = null; },
      /* it flies through everybody. healed: who was already healed by this one, forgotten when it bounces. She is in there until it has left her, so throwing it never heals her. stung: enemies it already hurt, never forgotten */
      q(u, c) { const K = k(u); move(u, 'q', K.qWait); cast(u, aim(u, c), K.qWait, () => { rest(u, K.qRest); show(u, 'drunkq', { v: 'none' }); let healed = new Set([u]), gone = false; const stung = new Set();
        beam(u, 'booze', aim(u, c), { v: K.qFast, w: K.qWide, len: K.qLen, champs: 1, fly: 1, seen: new Set(), left: K.qBank, hit() {}, step(s) { if (bank(s)) { healed = new Set(); gone = true; show(u, 'drunkbounce', { v: 'none', x: s.x, y: s.y }); } if (CL) return; if (!gone && dist(s, u) > K.qWide + u.r) { gone = true; healed.delete(u); }
          for (const t of w.units) { if (t.dead || (t.kind !== 'champ' && (t.kind !== 'minion' || t.team === u.team)) || dist(s, t) > K.qWide + t.r) continue;
          if (t.team !== u.team) { if (stung.has(t) || t.inv > 0) continue; stung.add(t); show(u, 'drunksting', { v: 'none', sly: 1, t }); const small = t.kind !== 'champ'; damage(u, t, dm(u, 'q2') * (small ? K.qLess / 100 : 1), { spell: 1 }); if (!t.dead && !small) slow(t, K.qSlow / 100, K.qSlowT); continue; }
          if (healed.has(t)) continue; healed.add(t); heal(t, dm(u, 'q'), u); if (t !== u) up(u); show(u, 'drunkheal', { v: 'none', t }); } } }); }); },
      w(u, c) { const K = k(u), t = pal(u, c); if (typeof t === 'string') { show(u, 'no', { say: t }); return false; } move(u, 'w', K.wWait);
        cast(u, aim(u, t), K.wWait, () => { rest(u, K.wRest); if (t.dead) return;
          if (t.team !== u.team) { show(u, 'drunkw', { v: 'zap', x2: t.x, y2: t.y, tint: '#e8a33a', foe: 1 }); slow(t, K.wFoeMs / 100, K.wFoeT); dull(t, K.wFoeAs / 100, K.wFoeT); return; }
          show(u, 'drunkw', { v: 'zap', x2: t.x, y2: t.y, tint: '#e8a33a', own: t === u ? 1 : 0 }); shield(t, dm(u, 'w'), K.wTime, u); zip(t, K.wMs, K.wTime);
          pep(t, K.wAs / 100, K.wTime, () => { slow(t, K.wSlow / 100, K.wSick); show(u, 'drunkhang', { v: 'none', t }); }); }); },
      e(u, c) { const K = k(u); if (twice(u) > 0) { const all = caught(u); over(u); move(u, 'pull', K.eTug); show(u, 'drunkhook', { v: 'none' }); for (const t of all) show(u, 'drunkreel', { v: 'none', sly: 1, t, d: K.eTug + .3 });
          cast(u, [u.fx, u.fy], K.eTug, () => { rest(u, K.eCalm); for (const t of all) if (!t.dead) reel(u, t); }); return; }
        const a = aim(u, c); u.eS = K.eWait + K.eAgain; u.eNow = CL ? K.eWait + .3 : 0; u.booted = null; move(u, 'e', K.eWait);
        cast(u, a, K.eWait, () => { rest(u, K.eRest); show(u, 'drunke', { v: 'box', dx: a[0], dy: a[1], r: K.eLen, wide: K.eWide, tint: '#e8a33a' }); if (CL) return; u.booted = []; u.eS = K.eAgain;
          line(u, u.x, u.y, a[0], a[1], K.eLen, K.eWide, t => { show(u, 'drunkkicked', { v: 'none', sly: 1, t, x: t.x, y: t.y, dx: a[0], dy: a[1] }); damage(u, t, dm(u, 'e'), { spell: 1 }); if (t.dead || t.kind === 'building') return; u.booted.push(t); shove(t, a[0], a[1], K.ePush, { v: K.eFast, ease: 1, hold: K.eHold, done: () => stun(t, K.eStun) }); }); if (!u.booted.length) over(u); }); },
      r(u, c) { const K = k(u); move(u, 'ult', K.rWait); cast(u, [u.fx, u.fy], K.rWait, () => { rest(u, K.rRest); show(u, 'drunkr', { v: 'ring', r: K.rSize, tint: '#e8a33a', kind: K.rKind }); if (K.rKind === 2) spike(u); else tie(u); }); } }; },
  plan: ['aphsp1', 'mshaste', 'aphsp5', 'aphsp2', ['arhastemana1', 'mrhastemana1'], 'aphsp4'],
  snd: { loose: 'da', hit: 'dh' }, ai: { r: ['at', 400, 0, 0, .7], q: ['ally', 'qLen', 425, .2, .8, 'hurt', 500], w: ['ally', 'wRange', 0, 0, .5, 0, 550], e: ['at', 440, 0, 0, .7] },
  look: { attack: ['attack', 'attack2'], shot: 'booze', run: 'walk', rest: ['idle2'], pace: 'dr.pace' /* a slider in public/fx/drunk.js */ } });
/* ---------- 10. Boulder. Clug's, in a file of his own ---------- */
(root.Boulder || require('./boulder.js')).add(add);
/* ---------- 11. the tarot champion. Clug's, in a file of her own ---------- */
(root.Tarot || require('./tarot.js')).add(add);
/* ---------- 12. the cowgirl with the repeater: Rook, called Crow in files and code. Her gun, her passive and her abilities are in crow.js and the folder crow. Cameron's ---------- */
add('crow', (root.Crow || require('./crow.js')).kit({ name: 'Rook', role: 'Marksman. A cowgirl gunslinger', hp: 600, hpG: 101, ad: 60, adG: 3, armor: 24, arG: 4.2, mr: 19, mrG: 2.1, as: .65, asG: 3, ms: 330, range: 500, body: 58, regen: 3.5, mana: 350, manaG: 45, mreg: 1.6, mregG: .1, cost: { q: [40, 3], w: [45, 3], e: [40, 3], r: [80, 0] }, wind: .19, shot: 2400,
  plan: ['adcritl1', 'msas', 'adcrit2', 'adcritpen1', 'critasms1', 'adls2'],
  snd: { loose: 'crowshot', hit: 'crowhit' } /* all the others: fx/crow-sound.js */,
  look: { attack: ['attack'], mix: .1 /* the rifle comes up to her shoulder instead of being there at once */, run: 'walk' /* Cameron's rifle run, both hands on the gun */,
    /* her second Q: the pistol is out, the repeater put away */ armed: u => root.Crow.six(u) /* the revolver: one hand, and at her waist for Q */ ? u.crP > 0 ? (u.crP === 1 ? ['hipend'] : ['hip', 'hip2', 'hip3']) : ['gunshot', 'gunshot2'] : u.crPT > 0 ? (u.crP === 1 ? ['pistolend'] : ['pistol', 'pistol2', 'pistol3']) : null,
    gait: u => root.Crow.six(u) ? u.crPT > 0 ? ['hipidle', 'hipwalk'] : ['gunidle', 'pistolwalk'] : u.crPT > 0 ? ['pistolidle', 'pistolwalk'] : null, upper: ['draw', 'holster', 'hipdraw', 'hipup', 'gunload'], flip: ['hipup'] /* between her quick shots and the special bullet it goes on while she already aims */,
    /* o: the move that lies over her. Her hand is empty until it is at the holster, and again on the way back to the repeater */
    hide: (u, o) => { const coat = root.Crow.bare(u) ? ['long cape'] : []; if (root.Crow.six(u)) return ['repeater', 'pistol', ...coat]; const c = o && o.k > 0 ? o.clip : '', p = c === 'draw' ? o.t >= .07 : c === 'holster' ? o.t < .37 : u.crPT > 0; return [...(p ? ['repeater'] : c === 'draw' || (c === 'holster' && o.t < .46) ? ['repeater', 'pistol'] : ['pistol']), 'revolver', ...coat]; } } }));

const round = v => { const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p) * p; };
const champs = {}, sliders = [];
/* the order the game suggests for spending points: first one in each from left to right, then the left one is filled up first.
   R is always taken when it opens. Bots level up the same way (advise() in engine.js) */
const LEARN = {
  clobber: 'qew', eon: 'qwe', smokey: 'qwe', snorkel: 'qew', nue: 'qew', gimbal: 'wqe',
  ike: 'qwe', roamer: 'qwe', drunk: 'qew', boulder: 'qew', tarot: 'qew', crow: 'qew'
};
for (const key in LEARN) LIST[key].learn = LEARN[key];
for (const [key, o] of Object.entries(LIST)) { const { kit, make, ai, ai2, snd, plan, dmg, look, quiet, alt, ...c } = o; champs[key] = { ...c, kit: Object.fromEntries(Object.entries(kit).map(([k, v]) => [k, v[1]])) };
  for (const [k, [name, v, unit, range]] of Object.entries(kit)) { if (range) { sliders.push({ key, k, name, min: range[0], max: range[1], step: range[2], unit }); continue; } const of = /^ of (\d+)$/.exec(unit); /* ' of 3': pick one of three */ sliders.push(of ? { key, k, name, min: 1, max: +of[1], step: 1, unit } : { key, k, name, min: unit === ' s' ? .05 : unit === '' ? 100 : 0, max: unit === '%' && v <= 100 ? Math.max(100, round(v * 3)) : round(v * 4), step: v >= 100 ? 10 : v >= 8 ? 1 : v >= 2 ? .1 : .05, unit: unit.length < 10 ? unit : '' }); } }

/* tuneCd: a slider for the cooldown at every rank */
for (const [key, o] of Object.entries(LIST)) if (o.tuneCd) for (const k of 'qwer') for (const [at, l] of [['cd', o.cd[k]], ['cd2', (o.cd2 && o.cd2[k]) || []]]) l.forEach((v, i) => sliders.push({ key, path: `${at}.${k}.${i}`, name: `${k.toUpperCase()} ${at === 'cd2' ? 'second kind ' : ''}cooldown at rank ${i + 1}`, min: .5, max: round(v * 3), step: .5, unit: ' s' }));

/* how far through his swing Gimbal's head is, for a share of its time: it speeds up all the way. The hit and the drawing both use this */
const swing = p => { p = Math.min(1, Math.max(0, p)); return .35 * p + .65 * p * p; };

/* the same turned round, for his new E: fastest at the start */
const whip = p => 1 - swing(1 - p);

root.Cast = { stabOf, quakeEdge, stretch, LIST, champs, sliders, swing, whip, spill, flood, FIRELAG };
if (typeof module !== 'undefined') module.exports = root.Cast;
})(typeof window !== 'undefined' ? window : globalThis);
