'use strict';
/* The tarot champion, a fortune teller between support and mage. Clug's. "Tarot" is only her working name.
   Her numbers, cards and rules. champs.js adds her to the cast, its guide at the top says what each part of a block is.
   How she looks is in fx/tarot.js. The design is in people/Clug/designs/tarot.md.

     1  the five cards of Q, for the rules and the drawing
     2  rules           what her keys do
     3  her numbers and cards

   What is kept on others: t.fore (Foretold, see told() below and sick() in engine.js), u.inv with u.fool (W: until when it was the Fool),
   t.boldT (they deal more damage: her fifth card, bold() in engine.js).
   On her: u.taQ how long Q is held (0: not held), u.taR what is left of R, u.taN how many cards she placed in it, u.taG time to the next one */
(root => {

/* ---------- 1. the five cards ---------- */
/* always in this order. good: for her team, the others are for enemies. what: for the line over the ability bar */
const CARDS = [{ name: 'The Chariot', what: 'shield', good: 1 }, { name: 'The Tower', what: 'damage' }, { name: 'The Star', what: 'heal', good: 1 }, { name: 'The Hanged Man', what: 'slow' }, { name: 'The Sun', what: 'more damage', good: 1 }];
const LAST = CARDS.length - 1;
/* the card in her hand after holding Q for t seconds. It stays on the last one */
const cardOf = (K, t) => Math.min(LAST, Math.floor(t / Math.max(.05, K.qStep) + 1e-6));
/* does a card touch somebody's body, a circle of t.r: half across the way it goes, r along it. The same as the areas of other champions */
const touches = (z, t) => {
  const x = t.x - z.x, y = t.y - z.y;
  return Math.hypot(Math.max(0, Math.abs(x * z.fx + y * z.fy) - z.r), Math.max(0, Math.abs(x * z.fy - y * z.fx) - z.half)) <= t.r;
};
/* ---------- 2. the rules ---------- */
const NAMES = ['chariot', 'tower', 'star', 'hanged', 'sun'], T = 1 / 60;
const rules = ({ w, CL, k, aim, at, cast, beam, zone, mine, hits, line, damage, shove, slow, stun, charm, meet, shield, heal, bold, show, move, cd, dist, halt, after, reveal }) => {
  const dm = (u, id, n) => { const K = k(u); return K[n + 'Dmg'] + K[n + 'Up'] * (Math.max(1, u.rank[id]) - 1) + K[n + 'Ap'] / 100 * u.ap; };
  const team = u => w.champs.filter(t => t.team === u.team && !t.dead);

  /* ----- the passive ----- */
  /* an ability hit does two things, each with its own time. Foretold: the mark with the bonus damage, gone once it is used. Revealed: her
     team sees them (reveal() in engine.js) */
  const foretell = (u, t) => {
    if (CL || t.kind !== 'champ' || t.dead || t.inv > 0) return;
    if (!t.fore) show(u, 'foretold', { v: 'none', t, x: t.x, y: t.y });
    t.fore = { by: u, left: k(u).pTime };
  };
  /* one of her abilities reaches somebody. f: what else it does to them */
  const touched = (u, t) => { foretell(u, t); reveal(t, k(u).pSee); };
  const strike = (u, t, n, f) => { damage(u, t, n, { spell: 1 }); if (t.dead || t.inv > 0) return; if (f) f(); touched(u, t); };

  /* ----- Q, one of five cards that stays on the street ----- */
  /* what a card does. burst: once, to everybody on it when it lands. pulse: twice a second to whoever stands on it. stay: all the time they
     stand on it. Only a burst makes enemies Foretold, or standing on a card would bring the bonus damage back again and again */
  const DOES = [
    { burst: (u, t, K) => shield(t, dm(u, 'q', 'qWard'), K.qShieldT, u), pulse: (u, t, K) => shield(t, dm(u, 'q', 'qWardS') * PULSE, K.qShieldT, u) },
    { burst: (u, t) => strike(u, t, dm(u, 'q', 'qBlow')), pulse: (u, t) => damage(u, t, dm(u, 'q', 'qBlowS') * PULSE, { spell: 1 }) },
    { burst: (u, t) => heal(t, dm(u, 'q', 'qMend'), u), pulse: (u, t) => heal(t, dm(u, 'q', 'qMendS') * PULSE, u) },
    { burst: (u, t, K) => { slow(t, K.qSlow / 100, K.qSlowT); touched(u, t); }, stay: (u, t, K) => slow(t, K.qSlowS / 100, .2) },
    { stay: (u, t, K) => bold(t, K.qBold / 100, Math.max(.2, K.qBoldT)) }];
  const PULSE = .5;
  /* everybody of the right side whose body touches the card. Champions of her team, every enemy */
  const on = (u, z, i, f) => {
    if (!f || CL) return;
    if (CARDS[i].good) { for (const t of team(u)) if (touches(z, t)) f(u, t, k(u)); } else hits(u, z.x, z.y, Math.hypot(z.r, z.half), t => { if (touches(z, t) && !(t.inv > 0)) f(u, t, k(u)); });
  };
  const land = (u, i, p, shape) => {
    const K = k(u), D = DOES[i];
    let next = PULSE, soon = 0;
    show(u, 'tarot' + NAMES[i], { v: 'none', x: p.x, y: p.y, dx: shape.fx, dy: shape.fy, r: K.qDeep / 2, wide: K.qWide / 2 });
    const z = zone(u, 'tarotlay', p.x, p.y, K.qDeep / 2, K.qStay, { ...shape, every: 0, run(z) {
      if (z.t >= soon) { soon += .1; on(u, z, i, D.stay); }
      if (z.t >= next - .01) { next += PULSE; on(u, z, i, D.pulse); }
    } });
    on(u, z, i, D.burst);
  };
  const toss = (u, i, c) => {
    const K = k(u), a = aim(u, c), p = at(u, c, K.qLen), far = Math.hypot(p.x - u.x, p.y - u.y);
    /* r is half its depth, half its half width, v says which card it is and how far it flies: 1000000 for each card, then units */
    const shape = { fx: a[0], fy: a[1], half: K.qWide / 2, v: (i + 1) * 1e6 + Math.round(far) };
    show(u, 'tarotthrow', { v: 'none' });
    zone(u, 'tarotcard', p.x, p.y, K.qDeep / 2, Math.max(.05, far / Math.max(100, K.qSpeed)), { ...shape, lob: 1, end() { land(u, i, p, shape); } });
  };
  /* she lets go: the card goes to the cursor, and Q goes on cooldown */
  const place = (u, i, c) => {
    const K = k(u);
    u.taQ = 0; u.taLet = null;
    cd(u, 'q');
    move(u, 'attack', K.qWait);
    if (K.qWait > 0) cast(u, aim(u, c), K.qWait, () => toss(u, i, c)); else toss(u, i, c);
  };
  const tied = u => u.halt > 0 || u.cast || u.dash || u.leap || u.rest > 0;
  /* R is over. Q starts its cooldown, unless she never placed a card */
  const over = u => { if (u.taN > 0) cd(u, 'q'); u.taR = u.taN = u.taG = 0; };

  /* ----- bots ----- */
  const weakest = u => team(u).filter(t => dist(t, u) <= k(u).qLen).sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || u;
  const wants = u => { const t = weakest(u); return t.hp < t.max * .6 ? 2 : u.hurtT < 1 ? 0 : Math.random() < .7 ? 1 : 3; };
  const spotFor = (u, i, c) => {
    if (CARDS[i].good) { const t = weakest(u); return { x: t.x, y: t.y }; }
    const t = w.champs.filter(t => t.team !== u.team && !t.dead && w.sees(u.team, t) && dist(t, u) <= k(u).qLen + 100).sort((a, b) => dist(a, u) - dist(b, u))[0];
    return t ? { x: t.x, y: t.y } : c;
  };

  /* ----- E, two cards and the line between them ----- */
  const first = u => mine(u, 'tarotlover').find(z => !z.done && !z.used);
  const snap = (u, z, K) => {
    const x = z.x - z.fx, y = z.y - z.fy, l = Math.hypot(x, y), d = l > 1 ? [x / l, y / l] : [1, 0], got = [];
    show(u, 'tarotsnap', { v: 'none', x: z.fx, y: z.fy, x2: z.x, y2: z.y, wide: K.eWide });
    line(u, z.fx, z.fy, d[0], d[1], l, K.eWide / 2, t => { if (!(t.inv > 0)) got.push(t); });
    if (CL) return;
    /* only champions count. One is stunned, more of them walk to the middle of the group, around walls */
    const lasts = id => K[id] + K[id + 'Up'] * (Math.max(1, u.rank.e) - 1);
    const who = got.filter(t => t.kind === 'champ'), mid = who.length > 1 && meet(who);
    for (const t of got) strike(u, t, dm(u, 'e', 'e'), () => {
      if (t.kind !== 'champ') return;
      if (who.length < 2) return stun(t, lasts('eStun'));
      charm(t, mid, lasts('eCharm'));
    });
  };

  /* who her W goes to, see w below. Or why it cannot */
  const whom = (u, c) => {
    const K = k(u), off = t => Math.hypot(t.x - c.x, t.y - c.y) - t.r;
    const t = team(u).find(t => t.id === c.id) || team(u).filter(t => off(t) <= K.wNear).sort((a, b) => off(a) - off(b))[0] || u;
    return t !== u && dist(t, u) > K.wLen + t.r ? 'Out of range' : t;
  };

  return {
    own: 'eq',
    hold: 'q',
    target: (u, key, c) => key === 'w' ? whom(u, c) : null,

    /* ----- what the engine and the page ask about her ----- */
    /* somebody of her team hurt t, who is Foretold: her own basic attacks and anything from the others use the bonus up. She gets the credit */
    told(u, t, src, o) {
      if (src === u && !o.basic) return;
      const K = k(u);
      t.fore = null;
      show(u, 'fated', { v: 'none', t, x: t.x, y: t.y });
      damage(u, t, K.pDmg + K.pUp * (u.level - 1) + K.pAp / 100 * u.ap, { spell: 1, nocrit: 1 });
    },
    again: (u, q) => q === 'q' ? Math.max(0, u.taR || 0) : q === 'e' && u.stT > 0 && first(u) ? u.stT : 0,
    gap: (u, q) => q === 'q' ? Math.max(0, u.taG || 0) : 0,
    lit: (u, q) => q === 'q' ? u.taQ > 0 : q === 'r' ? u.taR > 0 : q === 'e' && u.stT > 0 && !!first(u),
    need: (u, q) => u.taQ > 0 && q !== 'q' ? 'Let go of Q first' : '',
    /* which card is up: the one in her hand, or the next one of R */
    held: u => u.taQ > 0 ? cardOf(k(u), u.taQ) : 0,
    note(u) { const c = u.taQ > 0 ? CARDS[cardOf(k(u), u.taQ)] : u.taR > 0 ? CARDS[u.taN] : null; return c ? `${c.name}: ${c.what}` : ''; },
    /* bots: hold Q until the card they want is up (tick, below), and do not throw the second card of E at once */
    wait: (u, q) => q === 'q' ? u.taQ > 0 : q === 'e' && u.stT > 0 && Math.random() > .35,
    leads: 'e',
    pals: 'w',
    tags: u => [u.taQ > 0 && { a: 'q', n: cardOf(k(u), u.taQ) + 1, t: Math.max(0, k(u).qStep * LAST - u.taQ), of: k(u).qStep * LAST }, u.taR > 0 && { a: 'q', n: u.taN + 1, t: u.taR, of: k(u).rTime }, u.stT > 0 && first(u) && { a: 'e', n: 0, t: Math.min(u.stT, k(u).eHold), of: k(u).eHold }],
    /* Q is held while she walks. A stun and anything else that takes her out of it only puts the card away, without a cooldown */
    tick(u) {
      const K = k(u);
      if (u.taG > 0) u.taG = Math.max(0, u.taG - T);
      if (u.taR > 0 && (u.taR -= T) <= 1e-6) over(u);
      if (!(u.taQ > 0)) return;
      if (u.stun > 0 || u.up > 0 || u.charm || u.knock || u.recall > 0 || u.port) { u.taQ = 0; u.taLet = null; return; }
      u.taQ = Math.min(u.taQ + T, K.qStep * LAST + T);
      u.atk = Math.max(u.atk, 2 * T); // no basic attacks meanwhile
      if (u.taLet && !tied(u)) return place(u, u.taLet.i, u.taLet.c);
      if (u.bot && !CL && cardOf(K, u.taQ) >= u.taWant) { const i = u.taWant; if (!tied(u)) place(u, i, spotFor(u, i, { x: u.x + u.fx * 300, y: u.y + u.fy * 300 })); }
    },
    fatal(u) { u.taQ = u.taR = u.taN = u.taG = 0; u.taLet = null; return false; },
    /* the second card never came: part of the cooldown is given back */
    done(u) { cd(u, 'e'); u.cd.e *= 1 - k(u).eBack / 100; },
    rings: (u, own) => own && u.stT > 0 && first(u) ? [{ r: k(u).eLen, c: '#ff7ab8', soft: 1 }] : [],

    /* ----- the keys ----- */
    /* Q goes down: the first card is up, and the next ones come by while it is held. In R every press places the next card at once */
    q(u, c) {
      if (u.taR > 0) {
        const i = u.taN;
        toss(u, i, u.bot ? spotFor(u, i, c) : c);
        u.taN++;
        u.taG = k(u).rGap;
        if (i >= LAST) over(u);
        return;
      }
      if (u.taQ > 0) return place(u, cardOf(k(u), u.taQ), c); // the key came up unnoticed, in another window: a second press places it
      if (c.let) return place(u, 0, c.let); // up again before she could start: a tap
      u.taQ = T; u.taLet = null;
      show(u, 'tarothold', { v: 'none' }); // also tells her own page that it is ahead of the server
      if (u.bot) u.taWant = wants(u);
    },
    /* the key comes up. c.n is the card the player saw. It counts when it is at most one off, so a slow line never changes the card */
    let(u, c) {
      if (!(u.taQ > 0)) { if (u.sbuf && u.sbuf.k === 'q') u.sbuf.let = c; return; }
      const i = cardOf(k(u), u.taQ), n = Number.isInteger(c.n) && c.n >= 0 && c.n <= LAST && Math.abs(c.n - i) <= 1 ? c.n : i;
      if (tied(u)) u.taLet = { i: n, c }; else place(u, n, c);
    },

    /* the champion under the mouse, c.id, sent by the page (pals above). With nobody under it: whoever of her team is closest to the
       cursor and within wNear of it, she counts too. With nobody there either: herself.
       It is a card that always takes wFly to get there and follows them, also when it is for herself */
    w(u, c) {
      const K = k(u), t = whom(u, c);
      if (typeof t === 'string') { show(u, 'no', { say: t }); return false; } // not wasted on herself
      const land = () => {
        if (t.dead) return;
        show(u, 'tarotfool', { v: 'none', t, x: t.x, y: t.y, d: K.wTime });
        if (CL && t !== u) return;
        t.inv = Math.max(t.inv || 0, K.wTime);
        t.fool = w.t + K.wTime; // told apart from being untouchable for another reason: burns go on
        t.dodged = 0;
        halt(t, K.wTime);
      };
      if (!(K.wFly > 0)) return void land();
      show(u, 'tarotfoolfly', { v: 'none', t, x: u.x, y: u.y, d: K.wFly });
      after(K.wFly, land);
    },

    /* both cards are thrown and fly at the same speed, so a near one is there sooner. The first waits from when it lands */
    e(u, c) {
      const K = k(u), one = u.stT > 0 && first(u);
      if (one) { u.stT = Math.max(u.stT, K.eWait + .1); one.d = Math.max(one.d, one.t + K.eWait + .1); } // it waits while she winds up
      move(u, 'attack', K.eWait);
      cast(u, aim(u, c), K.eWait, () => {
        const p = at(u, c, K.eLen), x = p.x - u.x, y = p.y - u.y, far = Math.hypot(x, y), air = Math.max(.05, far / Math.max(100, K.eSpeed)), way = { fx: far > 1 ? x / far : 1, fy: far > 1 ? y / far : 0, v: far };
        if (one && !one.done) {
          const more = Math.max(0, one.half - one.t - air); // the first card is still in the air when the second lands
          one.used = 1; one.d = Math.max(one.d, one.t + air + more + K.eSnap + .1); u.stT = 0; cd(u, 'e');
          zone(u, 'tarottoss', p.x, p.y, 45, air, { ...way, end() {
            zone(u, 'tarotline', p.x, p.y, 45, K.eSnap + more, { fx: one.x, fy: one.y, half: K.eWide / 2, spots: [one, { x: (p.x + one.x) / 2, y: (p.y + one.y) / 2 }], end(z) { one.done = 1; snap(u, z, K); } });
          } });
        } else {
          u.stT = air + K.eHold;
          zone(u, 'tarotlover', p.x, p.y, 45, air + K.eHold, { ...way, half: air, every: .1, run(z) { if (u.dead && !z.used) z.done = 1; } }); // half: how long it flies, v: how far
        }
        show(u, 'tarotplace', { v: 'none', x: p.x, y: p.y });
      });
    },

    /* Q is ready at once and places all five cards in their order, one a press, with no holding and no wind up */
    r(u) {
      const K = k(u);
      u.taQ = 0; u.taLet = null;
      u.cd.q = 0;
      u.taR = K.rTime; u.taN = 0; u.taG = 0;
      show(u, 'tarotwheel', { v: 'none', d: K.rTime });
    },
  };
};

/* ---------- the block ---------- */
/* three sliders for one number: at rank 1, added per rank, and from her ability power. They start as the numbers in dmg */
const three = (id, name, base, up, ap) => ({ [id + 'Dmg']: [`${name} at rank 1`, base, ''], [id + 'Up']: [`${name} added per rank`, up, ''], [id + 'Ap']: [`${name} from her ability power`, ap, '%'] });
const whole = v => [0, Math.max(100, v * 4), 5];
const parts = {
  q: ['Shield', 'qWard', 60, 25, 30, 5], q2: ['Shield each second', 'qWardS', 14, 6, 8, 5],
  q3: ['Damage', 'qBlow', 70, 30, 50, 5], q4: ['Damage each second', 'qBlowS', 20, 8, 14, 5],
  q5: ['Heal', 'qMend', 45, 20, 25, 5], q6: ['Heal each second', 'qMendS', 14, 6, 8, 5],
  e: ['Snap damage', 'e', 60, 30, 40, 5] };
const dmg = {}, nums = {}, rows = [];
for (const [id, [name, kit, base, up, ap, n]] of Object.entries(parts)) {
  dmg[id] = [name, Array.from({ length: n }, (_, i) => base + up * i), { ap: ap / 100, kit }];
  for (const [q, v] of Object.entries(three(kit, `${id[0].toUpperCase()} ${name[0].toLowerCase() + name.slice(1)}`, base, up, ap))) { nums[q] = v[2] ? v : [...v, whole(v[1])]; rows.push(q); }
}

/* ---------- 3. her numbers and cards ---------- */
const add = put => put('tarot', {
  name: 'Tarot', role: 'Support and mage. Her cards help allies and hurt enemies', magic: 1,
  hp: 570, hpG: 98, ad: 50, adG: 2.8, armor: 22, arG: 4, mr: 18, mrG: 2, as: .65, asG: 2, ms: 335, range: 525, body: 56, regen: 3.5, mana: 400, manaG: 50, mreg: 1.8, mregG: .12, wind: .22, shot: 1500,
  passive: ['The High Priestess', 'Her abilities make enemy champions Foretold and Revealed. Foretold: the next basic attack from her, or any damage from an ally, deals bonus damage and uses it up. Revealed: her whole team sees them for a while, unless they are invisible. Hitting them with another ability starts both over.'],
  q: ['The spread', 'Tap to place the Chariot. Hold to go through the cards, always in the same order, and let go to place the one that is up: the Chariot shields allies, the Tower damages enemies, the Star heals allies, the Hanged Man slows enemies, the Sun makes allies deal more damage. A card stays on the street for a while. The first four do a lot when they land and the rest over time to whoever stands on them. Her own cards help her too. She can walk while holding.'],
  w: ['The Fool', 'Throws a card to the ally under or near the mouse, or up over herself if there is none. When it gets there, for a moment nothing can touch them, but they cannot move or do anything either. What they already started goes on, like a recall, and so do burns they already have.'],
  e: ['The Lovers', 'Throws a card that stays where it lands. Use it again to throw a second one, anywhere in range. The line between them then snaps and hurts the enemies on it. One champion caught is stunned. Two or more are charmed: they walk to each other, slowed by half. Without a second card, part of the cooldown is given back.'],
  r: ['Wheel of Fortune', 'Makes Q ready at once. For a while Q needs no holding and has no cooldown: each press places the next card right away, in the same order, starting with the Chariot. Ends after the fifth card.'],
  cost: { q: [65, 5], w: [75, 5], e: [70, 5], r: [120, 0] }, cd: { q: [9, 8.5, 8, 7.5, 7], w: [14, 13, 12, 11, 10], e: [16, 15, 14, 13, 12], r: [110, 95, 80] },
  dmg, make: rules, per: { eStun: 'eStunUp', eCharm: 'eCharmUp' } /* these grow with the rank, for the cards */, quiet: [...rows, 'pDmg', 'qWait', 'qSpeed', 'wNear', 'eWait', 'eSpeed', 'eBack', 'eStunUp', 'eCharmUp', 'rGap'],
  snd: {}, plan: ['blade', 'boots', 'gloves', 'wraps', 'tooth', 'fang', 'speedbag', 'dice', 'jaws', 'belt'],
  ai: { q: ['at', 750, 0, 0, .7] /* which card and where: wants and spotFor */, w: ['away', 900, 0, 0, .6, 'hurt'] /* away from the enemy nobody is near the cursor, so it is for herself */, e: ['lead', 750, 1e6, .5, .7], r: ['at', 700, 0, 0, .5] },
  tuneCd: true, look: { run: 'idle', attack: ['idle'], shot: 'card' }, // she only has an idle so far
  kit: {
    pTime: ['Passive Foretold lasts', 4, ' s'],
    pSee: ['Passive Revealed lasts', 4, ' s'],
    pDmg: ['Passive bonus damage at level 1', 20, '', [0, 200, 5]],
    pUp: ['Passive bonus added per level', 5, ' damage', [0, 40, 1]],
    pAp: ['Passive bonus from her ability power', 15, '%'],
    qLen: ['Q range', 750, ' units'],
    qWide: ['Q card width', 280, ' units'],
    qDeep: ['Q card depth', 170, ' units'],
    qStep: ['Q next card after holding', .4, ' s', [.1, 2, .05]],
    qStay: ['Q card stays', 4, ' s', [.5, 15, .5]],
    qWait: ['Q wind up', .15, ' s', [0, 1, .05]],
    qSpeed: ['Q throw speed', 2000, '', [200, 6000, 50]],
    qShieldT: ['Q shield lasts', 2.5, ' s'],
    qSlow: ['Q slow when it lands', 50, '%'],
    qSlowT: ['Q that slow lasts', 1, ' s'],
    qSlowS: ['Q slow while they stand on it', 25, '%'],
    qBold: ['Q allies on the Sun deal', 20, '% more damage', [0, 100, 1]],
    qBoldT: ['Q that lasts after they step off', 1, ' s', [.2, 6, .1]],
    wLen: ['W range', 800, ' units'],
    wTime: ['W lasts', .5, ' s', [.05, 2, .05]],
    wFly: ['W card takes to get there', .25, ' s', [0, 2, .05]],
    wNear: ['W finds an ally this close to the cursor', 100, ' units', [0, 500, 10]],
    eLen: ['E range', 800, ' units'],
    eWait: ['E wind up of each card', .15, ' s', [0, 1, .05]],
    eSpeed: ['E card speed', 1600, '', [200, 6000, 50]],
    eHold: ['E first card waits', 4, ' s', [.5, 12, .5]],
    eBack: ['E cooldown given back without a second card', 50, '%'],
    eSnap: ['E line snaps after', .5, ' s', [.05, 3, .05]],
    eWide: ['E line width', 100, ' units'],
    eStun: ['E stun on one champion', 1.2, ' s'],
    eStunUp: ['E stun added per rank', .1, ' s', [0, 1, .025]],
    eCharm: ['E charm on more of them', 1.2, ' s'],
    eCharmUp: ['E charm added per rank', .1, ' s', [0, 1, .025]],
    rTime: ['R lasts', 8, ' s', [1, 30, .5]],
    rGap: ['R time between cards', .3, ' s', [0, 2, .05]],
    ...nums } });

root.Tarot = { add, touches, cardOf, CARDS };
if (typeof module !== 'undefined') module.exports = root.Tarot;
})(typeof window !== 'undefined' ? window : globalThis);
