'use strict';
/* The tarot champion, a fortune teller between support and mage. Clug's. "Tarot" is only her working name.
   Her numbers, cards and rules. champs.js adds her to the cast, its guide at the top says what each part of a block is.
   How she looks is in fx/tarot.js. The design is in people/Clug/designs/tarot.md.

     1  where the three cards of Q land, for the rules and the drawing
     2  rules           what her keys do
     3  her numbers and cards

   What is kept on others: t.fore (Foretold, see told() below and sick() in engine.js), u.inv with u.fool (W: until when it was the Fool),
   t.judged (R: she is calling it right now, good: it will heal them. Only for the drawing),
   t.took (R: the damage they took lately, [when, how much], written by damage() in engine.js) */
(root => {

/* ---------- 1. where the cards land ---------- */
/* The first lands at the cursor, the next two bounce on the same way. Each bounce has its own share of the throw, but never
   goes less than its own shortest length. A fixed length, when that slider is above 0, counts before both */
const bounceOf = (K, far, n) => K['qFix' + n] > 0 ? K['qFix' + n] : Math.max(K['qLeast' + n], far * K['qShare' + n] / 100);
const spots = (K, x, y, a) => {
  const far = Math.max(Math.min(K.qMin, K.qLen), Math.min(K.qLen, a[2])), hop = [far, bounceOf(K, far, 1), bounceOf(K, far, 2)];
  let to = 0;
  return hop.map(from => { to += from; return { x: x + a[0] * to, y: y + a[1] * to, from }; });
};
/* does a card touch somebody's body, a circle of t.r: half across the way it goes, r along it. The same as the areas of other champions */
const touches = (z, t) => {
  const x = t.x - z.x, y = t.y - z.y;
  return Math.hypot(Math.max(0, Math.abs(x * z.fx + y * z.fy) - z.r), Math.max(0, Math.abs(x * z.fy - y * z.fx) - z.half)) <= t.r;
};
/* ---------- 2. the rules ---------- */
const NAMES = ['star', 'moon', 'sun'];
const rules = ({ w, CL, k, aim, at, cast, beam, zone, mine, hits, line, damage, shove, slow, stun, charm, meet, shield, heal, zip, show, move, cd, dist, halt, after, reveal }) => {
  const dm = (u, id, n) => { const K = k(u); return K[n + 'Dmg'] + K[n + 'Up'] * (Math.max(1, u.rank[id]) - 1) + K[n + 'Ad'] / 100 * u.ad; };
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
  const strike = (u, t, n, f) => { damage(u, t, n, { spell: 1 }); if (t.dead || t.inv > 0) return; if (f) f(); foretell(u, t); reveal(t, k(u).pSee); };

  /* ----- Q, one card that lands three times ----- */
  /* every landing does the same, each stronger than the last. Somebody hit before by this throw only gets what is missing up to
     the stronger one: 200 and then 300 is 200 and then 100 more. got: what each of them had from this throw, damage or shield */
  const PARTS = [['qStar', 'qStarS'], ['qMoon', 'qMoonS'], ['qSun', 'qSunS']];
  const missing = (got, t, n) => { const had = got.get(t) || 0; got.set(t, Math.max(had, n)); return Math.max(0, n - had); };
  const fly = (u, K, all, a, i, got = new Map()) => {
    const p = all[i];
    /* r is half its depth, half its half width, v says which card it is and how far it flies: 1000000 for each card, then units */
    zone(u, 'tarotcard', p.x, p.y, K.qDeep / 2, i ? K.qHop : Math.max(.05, p.from / Math.max(100, K.qSpeed)), { fx: a[0], fy: a[1], half: K.qWide / 2, v: (i + 1) * 1e6 + Math.round(p.from), lob: 1, end(z) {
      show(u, 'tarot' + NAMES[i], { v: 'none', x: p.x, y: p.y, dx: a[0], dy: a[1], r: z.r, wide: z.half });
      if (i < 2) fly(u, K, all, a, i + 1, got);
      if (CL) return;
      const [hurt, guard] = PARTS[i].map(n => dm(u, 'q', n));
      for (const t of team(u)) if (touches(z, t)) { const more = missing(got, t, guard); if (more) shield(t, more, K.qShieldT); } // each landing is a shield with its own time
      hits(u, p.x, p.y, Math.hypot(z.r, z.half), t => { if (touches(z, t) && !(t.inv > 0)) strike(u, t, missing(got, t, hurt)); });
    } });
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

  return {
    own: 'e',

    /* ----- what the engine and the page ask about her ----- */
    /* somebody of her team hurt t, who is Foretold: her own basic attacks and anything from the others use the bonus up. She gets the credit */
    told(u, t, src, o) {
      if (src === u && !o.basic) return;
      const K = k(u);
      t.fore = null;
      show(u, 'fated', { v: 'none', t, x: t.x, y: t.y });
      damage(u, t, K.pDmg + K.pUp * (u.level - 1) + K.pAd / 100 * u.ad, { spell: 1, nocrit: 1 });
    },
    again: (u, q) => q === 'e' && u.stT > 0 && first(u) ? u.stT : 0,
    lit: (u, q) => q === 'e' && u.stT > 0 && !!first(u),
    leads: 'e',
    pals: 'w',
    tags: u => [u.stT > 0 && first(u) && { a: 'e', n: 0, t: Math.min(u.stT, k(u).eHold), of: k(u).eHold }],
    /* while she calls Judgement everybody it will reach has a card over them. It is kept alive from here, so it is gone when she is stopped,
       and players who cannot see her still see the card over themselves */
    tick(u) {
      if (CL || !u.judge) return;
      if (u.cast !== u.judge) return void (u.judge = null);
      for (const t of w.champs) if (!t.dead) t.judged = { left: .1, good: t.team === u.team };
    },
    /* the second card never came: part of the cooldown is given back */
    done(u) { cd(u, 'e'); u.cd.e *= 1 - k(u).eBack / 100; },
    rings: (u, own) => own && u.stT > 0 && first(u) ? [{ r: k(u).eLen, c: '#ff7ab8', soft: 1 }] : [],

    /* ----- the keys ----- */
    q(u, c) {
      const K = k(u), a = aim(u, c);
      move(u, 'attack', K.qWait);
      cast(u, a, K.qWait, () => { show(u, 'tarotthrow', { v: 'none' }); fly(u, K, spots(K, u.x, u.y, a), a, 0); });
    },

    /* the champion under the mouse, c.id, sent by the page (pals above). With nobody under it: whoever of her team is closest to the
       cursor and within wNear of it, she counts too. With nobody there either: herself.
       It is a card that always takes wFly to get there and follows them, also when it is for herself */
    w(u, c) {
      const K = k(u), off = t => Math.hypot(t.x - c.x, t.y - c.y) - t.r;
      const t = team(u).find(t => t.id === c.id) || team(u).filter(t => off(t) <= K.wNear).sort((a, b) => off(a) - off(b))[0] || u;
      if (t !== u && dist(t, u) > K.wLen + t.r) { show(u, 'no', { say: 'Out of range' }); return false; } // not wasted on herself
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

    /* hurts every enemy champion on the map and heals every ally, and looks back at the damage each of them took lately, after armor:
       enemies take a part of it again, allies heal for a part. Nothing of this counts for the next one (again).
       Her passive reaches every enemy twice: when she starts to call it, and again when it goes off */
    r(u, c) {
      const K = k(u);
      const mark = t => { if (K.rTell > .5) foretell(u, t); if (K.rSee > .5) reveal(t, K.pSee); };
      if (!CL) for (const t of w.champs) if (t.team !== u.team) mark(t);
      move(u, 'attack', K.rWait);
      show(u, 'tarotcall', { v: 'none', d: K.rWait });
      cast(u, aim(u, c), K.rWait, () => {
        show(u, 'tarotjudge', { v: 'none', x: u.x, y: u.y });
        if (CL) return;
        const up = Math.max(1, u.rank.r) - 1;
        for (const t of w.champs) {
          const good = t.team === u.team;
          if (t.dead || (!good && t.inv > 0)) continue;
          const sum = (t.took || []).reduce((n, q) => n + (w.t - q[0] <= K.rBack ? q[1] : 0), 0);
          const n = sum * (good ? K.rHeal + K.rHealUp * up : K.rPop + K.rPopUp * up) / 100;
          show(u, 'tarotpop', { v: 'none', sly: 1, t, x: t.x, y: t.y, good: good ? 1 : 0 });
          if (good) heal(t, dm(u, 'r', 'rMend') + n);
          else {
            damage(u, t, dm(u, 'r', 'rHit'), { spell: 1, again: 1 });
            if (n > 0) damage(u, t, n, { pure: 1, item: 1, again: 1 });
          }
          if (!good) mark(t);
        }
      });
      if (!CL) u.judge = u.cast;
    },
  };
};

/* ---------- the block ---------- */
/* three sliders for one number: at rank 1, added per rank, and from her damage. They start as the numbers in dmg */
const three = (id, name, base, up, ad) => ({ [id + 'Dmg']: [`${name} at rank 1`, base, ''], [id + 'Up']: [`${name} added per rank`, up, ''], [id + 'Ad']: [`${name} from her damage`, ad, '%'] });
const whole = v => [0, Math.max(100, v * 4), 5];
const parts = {
  q: ['Star damage', 'qStar', 50, 20, 35, 5], q2: ['Star shield', 'qStarS', 40, 20, 20, 5],
  q3: ['Moon damage', 'qMoon', 80, 30, 50, 5], q4: ['Moon shield', 'qMoonS', 65, 30, 30, 5],
  q5: ['Sun damage', 'qSun', 120, 45, 70, 5], q6: ['Sun shield', 'qSunS', 90, 40, 40, 5],
  e: ['Snap damage', 'e', 60, 30, 40, 5],
  r: ['Damage', 'rHit', 100, 75, 40, 3], r2: ['Heal', 'rMend', 80, 60, 30, 3] };
const dmg = {}, nums = {}, rows = [];
for (const [id, [name, kit, base, up, ad, n]] of Object.entries(parts)) {
  dmg[id] = [name, Array.from({ length: n }, (_, i) => base + up * i), { ad: ad / 100, kit }];
  for (const [q, v] of Object.entries(three(kit, `${id[0].toUpperCase()} ${name[0].toLowerCase() + name.slice(1)}`, base, up, ad))) { nums[q] = v[2] ? v : [...v, whole(v[1])]; rows.push(q); }
}

/* ---------- 3. her numbers and cards ---------- */
const add = put => put('tarot', {
  name: 'Tarot', role: 'Support and mage. Her cards help allies and hurt enemies',
  hp: 570, hpG: 98, ad: 50, adG: 2.8, armor: 22, arG: 4, as: .65, asG: 2, ms: 335, range: 525, body: 56, regen: 3.5, wind: .22, shot: 1500,
  passive: ['The High Priestess', 'Her abilities make enemy champions Foretold and Revealed. Foretold: the next basic attack from her, or any damage from an ally, deals bonus damage and uses it up. Revealed: her whole team sees them for a while, unless they are invisible. Hitting them with another ability starts both over.'],
  q: ['Star, moon, sun', 'Throws a card to the cursor. It bounces on twice, further the further she threw it, but always at least a short way. Each landing hurts enemies on it and shields allies on it, and her too. The Moon is stronger than the Star, and the Sun is the strongest. Somebody hit more than once only gets the rest, up to the strongest landing that hit them.'],
  w: ['The Fool', 'Throws a card to the ally under or near the mouse, or up over herself if there is none. When it gets there, for a moment nothing can touch them, but they cannot move or do anything either. What they already started goes on, like a recall, and so do burns they already have.'],
  e: ['The Lovers', 'Throws a card that stays where it lands. Use it again to throw a second one, anywhere in range. The line between them then snaps and hurts the enemies on it. One champion caught is stunned. Two or more are charmed: they walk to each other, slowed by half. Without a second card, part of the cooldown is given back.'],
  r: ['Judgement', 'Makes all enemy champions Foretold and Revealed as soon as she starts, and again when it goes off. After a long wind up, hurts all enemy champions on the whole map and heals her and all her allies. Enemies also take part of the damage they took in the last few seconds again, as true damage, and she and her allies also heal for part of theirs. Shields count as damage taken.'],
  cd: { q: [9, 8.5, 8, 7.5, 7], w: [14, 13, 12, 11, 10], e: [16, 15, 14, 13, 12], r: [110, 95, 80] },
  dmg, make: rules, per: { eStun: 'eStunUp', eCharm: 'eCharmUp' } /* these grow with the rank, for the cards */, quiet: [...rows, 'pDmg', 'qMin', 'qShare1', 'qShare2', 'qLeast1', 'qLeast2', 'qFix1', 'qFix2', 'qWait', 'qSpeed', 'qHop', 'wNear', 'eWait', 'eSpeed', 'eBack', 'eStunUp', 'eCharmUp', 'rWait', 'rTell', 'rSee', 'rPopUp', 'rHealUp'],
  snd: {}, plan: ['blade', 'boots', 'gloves', 'wraps', 'tooth', 'fang', 'speedbag', 'dice', 'jaws', 'belt'],
  ai: { q: ['lead', 750, 1e6, .65, .7], w: ['away', 900, 0, 0, .6, 'hurt'] /* away from the enemy nobody is near the cursor, so it is for herself */, e: ['lead', 750, 1e6, .5, .7], r: ['at', 700, 0, 0, .5] },
  tuneCd: true, look: { run: 'idle', attack: ['idle'], shot: 'card' }, // she only has an idle so far
  kit: {
    pTime: ['Passive Foretold lasts', 4, ' s'],
    pSee: ['Passive Revealed lasts', 4, ' s'],
    pDmg: ['Passive bonus damage at level 1', 20, '', [0, 200, 5]],
    pUp: ['Passive bonus added per level', 5, ' damage', [0, 40, 1]],
    pAd: ['Passive bonus from her damage', 15, '%'],
    qLen: ['Q longest throw', 750, ' units'],
    qMin: ['Q shortest throw', 0, ' units', [0, 1000, 10]],
    qWide: ['Q card width', 280, ' units'],
    qDeep: ['Q card depth', 170, ' units'],
    qShare1: ['Q 1st bounce length, share of the throw', 40, '%', [0, 150, 5]],
    qShare2: ['Q 2nd bounce length, share of the throw', 30, '%', [0, 150, 5]],
    qLeast1: ['Q 1st bounce shortest length', 170, ' units', [0, 1000, 10]],
    qLeast2: ['Q 2nd bounce shortest length', 170, ' units', [0, 1000, 10]],
    qFix1: ['Q 1st bounce fixed length (0 is off)', 0, ' units', [0, 1200, 10]],
    qFix2: ['Q 2nd bounce fixed length (0 is off)', 0, ' units', [0, 1200, 10]],
    qWait: ['Q wind up', .25, ' s', [0, 1, .05]],
    qSpeed: ['Q throw speed', 1400, '', [200, 6000, 50]],
    qHop: ['Q time in the air, each bounce', .5, ' s', [.05, 2, .05]],
    qShieldT: ['Q shield lasts', 2.5, ' s'],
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
    rWait: ['R wind up', 2, ' s', [0, 5, .1]],
    rTell: ['R makes enemies Foretold (1 is on)', 1, '', [0, 1, 1]],
    rSee: ['R makes enemies Revealed (1 is on)', 1, '', [0, 1, 1]],
    rBack: ['R looks back', 5, ' s', [.5, 15, .5]],
    rPop: ['R enemies take again, of the damage they took', 15, '%', [0, 200, 1]],
    rPopUp: ['R enemies take again, added per rank', 0, '%', [0, 50, 1]],
    rHeal: ['R allies heal, of the damage they took', 30, '%', [0, 200, 1]],
    rHealUp: ['R allies heal, added per rank', 0, '%', [0, 50, 1]],
    ...nums } });

root.Tarot = { add, spots, touches, bounceOf };
if (typeof module !== 'undefined') module.exports = root.Tarot;
})(typeof window !== 'undefined' ? window : globalThis);
