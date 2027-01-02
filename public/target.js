'use strict';
/* The target frame at the top left: whoever you left clicked. Their face, health, stats, items and score, and under it everything that is on
   them. Clicking the street takes it away. game.js makes one with Target(), pick() is the click and draw() runs with the rest of the HUD.
   What it shows is a card from net.js: made in this page when you play alone, sent by the server online, and then only while you can see
   them. Out of sight it goes gray and keeps the last you saw.
   Something new that can be on a champion: a line in STATES here and one in states() in net.js */
const Target = o => {
  const { el, txt, css, face, itemPic, icon } = o;
  const P = (d, more = '') => `<path d="${d}"${more}/>`;
  const fill = ' fill="currentColor" stroke="none"';
  /* name, what it means (n is its number), the picture, and 1 for a bad one */
  const STATES = {
    ember: ['Ember buff', () => 'Basic attacks burn and slow', P('M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', fill)],
    flow: ['Flow buff', () => 'Shorter cooldowns and more health back', P('M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', fill)],
    baron: ['Baron buff', () => 'More damage and ability power', P('M3 18V7l5 5 4-8 4 8 5-5v11z', fill)],
    rush: ['Rush', () => 'Moves much faster', P('M4 5l7 7-7 7M12 5l7 7-7 7')],
    fast: ['Faster', n => `Moves ${n}% faster`, P('M4 5l7 7-7 7M12 5l7 7-7 7')],
    brisk: ['Brisk', n => `${n} more move speed`, P('M4 5l7 7-7 7M12 5l7 7-7 7')],
    chase: ['Chase', n => `${n} more move speed`, P('M4 5l7 7-7 7M12 5l7 7-7 7')],
    glide: ['Glide', n => `${n} more move speed`, P('M4 5l7 7-7 7M12 5l7 7-7 7')],
    potH: ['Health potion', n => `${n || 0} more health to come`, P('M9 3h6M10 3v5l-4 7a4 4 0 0 0 3.500 6h5a4 4 0 0 0 3.500-6l-4-7V3M7 14h10')],
    potM: ['Mana potion', n => `${n || 0} more mana to come`, P('M9 3h6M10 3v5l-4 7a4 4 0 0 0 3.500 6h5a4 4 0 0 0 3.500-6l-4-7V3M7 14h10', fill)],
    venom: ['Venom', () => 'Whoever they damage gets smaller shields', P('M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', fill)],
    blight: ['Blight', () => 'Whoever their magic damage hits gets less healing', P('M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM3 21L21 3')],
    delay: ['Delay', n => `Takes less physical damage now. ${n || 0} held back for the end`, P('M7 3h10M7 21h10M8 3c0 5 3 6 4 9-1 3-4 4-4 9M16 3c0 5-3 6-4 9 1 3 4 4 4 9')],
    surge: ['Surge', n => `${n} stacks. Abilities deal more damage`, P('M13 2L5 14h6l-1 8 9-13h-6z', fill)],
    hidden: ['Invisible', () => 'Enemies cannot see them', P('M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM3 21L21 3')],
    recharge: ['Recharge', () => 'The next basic attack on a champion gives mana', P('M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', fill)],
    longshot: ['Longshot', () => 'Basic attacks reach further', P('M3 12h17M14 5l7 7-7 7')],
    inspire: ['Inspire', n => `Attacks ${n}% faster, from an ally`, P('M12 3v18M3 12h18M6 6l12 12M18 6L6 18')],
    rise: ['Rebirth', () => 'Gets up again soon. Nothing can hurt them', P('M12 21V6M5 12l7-7 7 7M5 21h14')],
    siege: ['Siege', () => 'The next basic attack on a tower, the dragon or baron hurts much more', P('M6 21l2-11H5V3h3v3h2V3h4v3h2V3h3v7h-3l2 11z', fill)],
    spellshield: ['Spell shield', () => 'The next enemy ability does nothing to them', P('M12 2l8 5v10l-8 5-8-5V7z')],
    lifeline: ['Magic shield', n => `Stops ${n} more magic damage`, P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12h8')],
    barbs: ['Barbs', () => 'Whoever hurts them gets less healing', P('M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z', fill)],
    hard: ['Harden', n => `${n} stacks. At full stacks, more armor and magic resist`, P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z')],
    bond: ['Bond', () => 'Takes some damage for an ally close by', P('M9 12h6M10 7H7a5 5 0 0 0 0 10h3M14 7h3a5 5 0 0 1 0 10h-3')],
    kept: ['Protected', () => 'An ally takes some damage for them', P('M9 12h6M10 7H7a5 5 0 0 0 0 10h3M14 7h3a5 5 0 0 1 0 10h-3')],
    pep: ['Quick hands', n => `Attacks ${n}% faster`, P('M5 19L19 5M12 5h7v7M5 12v7h7')],
    bold: ['Bold', n => `Deals ${n}% more damage`, P('M12 20V5M5 12l7-7 7 7')],
    ghost: ['Ghosted', () => 'Walks through everybody', P('M5 21V11a7 7 0 0 1 14 0v10l-3.500-3-3.500 3-3.500-3z')],
    inv: ['Untouchable', () => 'Nothing can hurt them', P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', fill)],
    ten: ['Cleansed', () => 'New stuns and slows are shorter', P('M12 3v18M3 12h18M6 6l12 12M18 6L6 18')],
    port: ['Teleport', () => 'About to appear somewhere else', P('M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4')],
    recall: ['Going home', () => 'Any hit stops it', P('M3 12l9-8 9 8M6 10v10h12V10')],
    up: ['Knocked up', () => 'In the air, can do nothing', P('M12 16V3M6 9l6-6 6 6M4 21h16'), 1],
    stun: ['Stunned', () => 'Can do nothing', P('M12 2l3 7 7 .5-5.500 4.500L18.500 21 12 17l-6.500 4 2-7L2 9.500 9 9z', fill), 1],
    root: ['Rooted', () => 'Cannot walk', P('M12 3v18M5 12a7 7 0 0 0 14 0M8 6h8'), 1],
    slow: ['Slowed', n => `Moves ${n}% slower`, P('M20 5l-7 7 7 7M12 5l-7 7 7 7'), 1],
    dull: ['Slow hands', n => `Attacks ${n}% slower`, P('M5 5l14 14M19 12v7h-7'), 1],
    charm: ['Charmed', () => 'Walks to whoever charmed them', P('M12 21C2 13 3 5 8 5c2 0 3 1 4 3 1-2 2-3 4-3 5 0 6 8-4 16z', fill), 1],
    fear: ['Afraid', () => 'Runs away', P('M12 3v11M12 19v2', ' stroke-width="4"'), 1],
    burn: ['Burning', () => 'Loses health over time', P('M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', fill), 1],
    ignite: ['Ignite', () => 'Loses health over time and is shown to enemies', '', 1, 'spell.ignite'],
    cut: ['Less healing', n => `Every heal is ${n}% smaller`, P('M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM3 21L21 3'), 1],
    poison: ['Venom', n => `Shields they get are ${n}% smaller`, P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM3 21L21 3'), 1],
    rend: ['Rend', n => `${n}% less armor`, P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM13 3l-3 6 4 3-3 8'), 1],
    erode: ['Erode', n => `${n}% less magic resist`, P('M12 2l8 5v10l-8 5-8-5V7zM13 3l-3 6 4 3-3 8'), 1],
    weak: ['Exhaust', n => `Deals ${n}% less damage`, '', 1, 'spell.exhaust'],
    ike: ['Sized up', () => 'At three, the next hit from Ike hurts more', '', 1, 'ike.passive'],
    wet: ['Soaked', () => 'The next ability from Snorkel hurts more', '', 1, 'snorkel.passive'],
    net: ['In the net', () => 'Snorkel can hit them from far away', '', 1, 'snorkel.e'],
    pop: ['Marked', () => 'More damage once it pops', P('M12 4v16M4 12h16M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0'), 1]
  };
  /* a face for everything that is not a champion */
  const SIGNS = {
    minion: P('M5 20v-8a7 7 0 0 1 14 0v8h-5v-6h-4v6z', fill),
    monster: P('M12 12c4 0 6 3 6 6 0 2-3 3-6 2-3 1-6 0-6-2 0-3 2-6 6-6zM5 7a2 2.500 0 1 0 .1 0zM19 7a2 2.500 0 1 0 .1 0zM10 3a2 2.500 0 1 0 .1 0zM15 3a2 2.500 0 1 0 .1 0z', fill),
    tower: P('M6 21l2-11H5V3h3v3h2V3h4v3h2V3h3v7h-3l2 11z', fill),
    nexus: P('M12 2l8 10-8 10-8-10z', fill)
  };
  const svg = s => { const i = el('i', 'sign'); i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">${s}</svg>`; return i; };
  const MINIONS = { melee: 'Melee minion', caster: 'Caster minion', cannon: 'Cannon minion', super: 'Super minion' };
  const nameOf = u => u.kind === 'minion' ? MINIONS[u.type] || 'Minion' : u.name || u.type;

  const box = document.getElementById('target');
  let u = null; // who it is
  let card = null, at = 0; // the last card, and the time in the match it is from
  let asked = 0, lost = 0, now = 0; // now: the match's time, which stands still for them while they are out of sight
  let most = {}; // the longest each thing was seen to last, for its little clock
  let parts = null;

  const clear = () => { if (u && o.net) o.look(null); u = card = parts = null; most = {}; box.hidden = true; };
  const pick = q => {
    if (!q) return clear();
    if (q === u) return;
    u = q; card = parts = null; most = {}; asked = lost = 0;
    if (o.net) o.look(u.id);
    draw(0);
  };
  const keyOf = q => q.a || q.s;
  const take = c => {
    card = c; at = o.w.t;
    for (const q of c.fx) { const k = keyOf(q); if (!(q.t > 0)) delete most[k]; else if (!most[k] || q.t > most[k].last + .15) most[k] = { of: q.t, last: q.t }; else most[k].last = q.t; }
    for (const k in most) if (!c.fx.some(q => keyOf(q) === k)) delete most[k];
  };

  function build() {
    box.replaceChildren();
    const champ = u.kind === 'champ';
    box.className = (u.team === 0 ? 'ally' : u.team === 1 ? 'foe' : 'wild') + (champ ? '' : ' small');
    const mug = el('div', 'mug'), lv = el('b'), main = el('div', 'main'), top = el('div', 'nm'), name = el('b', '', nameOf(u)), note = el('span');
    mug.append(champ ? face(u.key) : svg(u.kind === 'building' ? SIGNS[u.type === 'nexus' ? 'nexus' : 'tower'] : SIGNS[u.kind]));
    if (champ) mug.append(lv);
    top.append(name, note);
    const bar = c => { const d = el('div', c), a = el('i'), s = el('em'), t = el('span'); d.append(a, s, t, el('b')); return d; };
    const hp = bar('hp'), mana = bar('mana'), bag = el('div', 'bag'), st = el('div', 'st'), fx = el('div', 'fx');
    mana.hidden = true;
    main.append(top, hp, mana);
    if (champ) main.append(bag);
    box.append(st, mug, main, fx);
    parts = { u, lv, name, note, hp, mana, bag, st, fx };
  }
  const fillBar = (d, v, max, shield = 0) => {
    const tot = Math.max(1, max, v + shield), pc = x => ((Math.max(0, x) / tot) * 100).toFixed(1) + '%';
    css(d.children[0], 'width', pc(v)); css(d.children[1], 'left', pc(v)); css(d.children[1], 'width', pc(shield));
    txt(d.children[2], `${Math.ceil(Math.max(0, v))} / ${Math.round(max)}`);
  };
  /* name, words and picture of one thing on them */
  const about = q => {
    if (q.a) { const t = Tips.get(u, q.a, () => 0); return { name: t.name, text: t.text, pic: t.id, bad: q.bad }; }
    const [name, text, sign, bad, pic] = STATES[q.s];
    return { name, text: text(q.n || 0), sign, bad, pic };
  };

  function draw(dt) {
    if (!u) return;
    const champ = u.kind === 'champ', seen = o.view.units.includes(u);
    if (!champ && (u.dead || u.gone)) return clear();
    /* away for good: a minion nobody has seen for a while, or a player who left or changed champion */
    lost = seen ? 0 : lost + dt;
    if (lost > (champ ? 1 : 10) && (!champ || !(o.net ? o.net.score.some(q => q.id === u.id) : o.w.champs.includes(u)))) return clear();

    if (o.net) {
      const c = o.net.tg;
      if (c && c !== card && c.id === u.id) take(c);
    } else if (seen && (asked -= dt) <= 0) {
      asked = .1;
      take(Net.card(o.w, u));
    }
    if (!parts || parts.u !== u) build();
    const D = parts, off = !seen || u.dead;
    if (box.hidden) box.hidden = false;
    if (box.classList.contains('off') !== !!off) box.classList.toggle('off', !!off);
    txt(D.note, u.dead ? 'Dead' : !seen ? 'Out of sight' : card && card.sc ? card.sc.join(' / ') : '');
    if (seen || !D.hp.children[2].textContent) {
      fillBar(D.hp, u.hp, u.max, u.shield || 0);
      if (champ) txt(D.lv, u.level + '');
    }
    if (!card) return;
    if (D.mana.hidden !== !card.mana) D.mana.hidden = !card.mana;
    if (card.mana) fillBar(D.mana, ...card.mana);
    txt(D.hp.lastChild, u.dead ? '' : o.aSec(card.st.regen));
    txt(D.mana.lastChild, u.dead ? '' : o.aSec(card.st.mreg));

    Target.stats(D.st, o.sheet(card.st, u.def), txt);

    if (champ) {
      const k = card.it.join();
      if (D.bag.dataset.k !== k) {
        D.bag.dataset.k = k;
        D.bag.replaceChildren(...Array.from({ length: 6 }, (_, i) => { const d = el('div'), it = card.it[i]; if (it) { d.dataset.it = it; d.append(itemPic(it)); } return d; }));
      }
    }

    if (seen) now = o.w.t;
    const gone = Math.max(0, now - at);
    const list = card.fx.filter(q => q.a || STATES[q.s]).map(q => ({ ...q, t: q.t > 0 ? Math.max(0, q.t - gone) : 0 }));
    const k = list.map(keyOf).join();
    if (D.fx.dataset.k !== k) {
      D.fx.dataset.k = k;
      D.fx.replaceChildren(...list.map(q => {
        const a = about(q), d = el('i', 'tg' + (a.bad ? ' bad' : ''));
        d.dataset.on = keyOf(q);
        if (a.pic && ICONS[a.pic]) d.style.backgroundImage = icon(a.pic); else d.append(svg(a.sign || STATES.pop[2]));
        d.append(el('s'), el('b'));
        return d;
      }));
    }
    list.forEach((q, i) => {
      const d = D.fx.children[i], of = q.of || (most[keyOf(q)] || {}).of;
      d.querySelector('s').style.setProperty('--p', q.t > 0 && of > 0 ? Math.min(1, q.t / of).toFixed(3) : 1);
      txt(d.lastChild, q.n ? q.n + '' : '');
    });
  }

  /* clicks go through the frame to nobody, and the page never says the cursor is on it, so the card for what the cursor rests on is found by place */
  const on = (e, x, y) => { const r = e.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom; };
  const hits = (x, y) => !!parts && !box.hidden && on(box, x, y);
  function tip(x, y) {
    if (!card || !hits(x, y)) return null;
    for (const e of box.querySelectorAll('[data-it],[data-on],[data-n],.mug')) {
      if (!on(e, x, y)) continue;
      // their face has every stat, like yours
      if (e.className === 'mug') return { e, t: { key: u.level ? `Level ${u.level}` : 'Stats', name: nameOf(u), text: (u.def && u.def.role) || '', rank: 1, rows: o.sheet(card.st, u.def).map(([n, v, more]) => ({ n, say: more ? `${v}. ${more}` : v })) } };
      if (e.dataset.it) return { e, item: e.dataset.it };
      if (e.dataset.n) { const r = o.sheet(card.st, u.def).find(q => q[0] === e.dataset.n); return r && { e, t: { key: nameOf(u), name: `${r[0]} ${r[1]}`, text: r[2], rank: 1, rows: [] } }; }
      const q = card.fx.find(q => keyOf(q) === e.dataset.on);
      if (q) { const a = about(q); return { e, t: { key: a.bad ? 'Bad for them' : 'Good for them', name: a.name, text: a.text, rank: 1, rows: [], foot: '' } }; }
    }
    return null;
  }
  return { pick, clear, draw, tip, hits, STATES, get u() { return u; }, get card() { return card; } };
};
/* the eight stats that are always on show, for you and in the target frame: the class that gives the color, and the picture. In this order, two a line */
Target.STAT = {
  Damage: ['ad', 'M20 3l-1 6-9 9-4-4 9-9zM4 13l7 7M8 16l-5 5'],
  'Ability power': ['ap', 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z'],
  Armor: ['armor', 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z'],
  'Magic resist': ['mr', 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM12 7v9M8 11.500h8'],
  'Attack speed': ['as', 'M4 20L15 9M9 4h11v11M3 12l5-5M12 21l5-5'],
  Haste: ['haste', 'M5 2h14M5 22h14M7 2c0 6 4 7 5 10-1 3-5 4-5 10M17 2c0 6-4 7-5 10 1 3 5 4 5 10'],
  Crit: ['crit', 'M12 1v6M12 17v6M1 12h6M17 12h6M12 5a7 7 0 1 0 .1 0'],
  'Move speed': ['ms', 'M7 2h8v10l6 4v5H5V12z']
};
Target.stats = (box, all, txt) => {
  const rows = Object.keys(Target.STAT).map(n => all.find(q => q[0] === n)).filter(Boolean), key = rows.map(q => q[0]).join();
  if (box.dataset.k !== key) {
    box.dataset.k = key;
    box.replaceChildren(...rows.map(([n]) => {
      const d = document.createElement('div'), [c, path] = Target.STAT[n];
      d.className = 'num1 ' + c;
      d.dataset.n = n;
      d.innerHTML = `<svg viewBox="0 0 24 24" fill="${/^(ap|armor|ms)$/.test(c) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.800" aria-hidden="true"><path d="${path}"/></svg><b></b>`;
      d.setAttribute('aria-label', n);
      return d;
    }));
  }
  // whole numbers here, the card has the rest. Attack speed needs its two
  rows.forEach(([n, v], i) => txt(box.children[i].lastChild, n === 'Attack speed' ? v : Math.round(parseFloat(v)) + (v.endsWith('%') ? '%' : '')));
};
if (typeof module !== 'undefined') module.exports = Target;
