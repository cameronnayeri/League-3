'use strict';
/* What you see while you are dead: the street goes gray with dark edges, who killed you and when you are back, and the death recap at the left.
   game.js makes it with Death(), take() gets what killed you (grave() in engine.js, sent only to you) and draw() runs with the rest of the HUD.
   The recap lists everybody who hurt you or held you back, each ability with its damage and how long it held you, and draws your health over the
   fight. It closes when you are back, and its button stays for a while. The bars and numbers of the match keep their colors */
const Death = o => {
  const { el, txt, css, face, itemPic, icon, STATES } = o;
  const $ = id => document.getElementById(id);
  const sum = n => Math.round(n).toLocaleString('en-US');
  const sec = s => (s < 9.95 ? Math.max(.1, s).toFixed(1) : Math.round(s)) + ' s';
  const TYPE = ['Physical', 'Magic', 'True'];
  const LATE = 30; // seconds the button stays after you are back
  /* name, and the line of STATES in target.js its picture comes from. 1: it takes the controls away */
  const CC = {
    up: ['Knocked up', 1], stun: ['Stunned', 1], charm: ['Charmed', 1], fear: ['Afraid', 1], push: ['Pushed', 1],
    root: ['Rooted'], slow: ['Slowed'], dull: ['Slow hands'], weak: ['Weakened']
  };
  const SIGN = {
    a: '<path d="M4 20l4-4M6 14l4 4M9 15L20 4v0l0 0M9 15l-1-1L18 4h2v2L10 16z"/>',
    many: '<path d="M5 20v-8a7 7 0 0 1 14 0v8h-5v-6h-4v6z" fill="currentColor" stroke="none"/>',
    tower: '<path d="M6 21l2-11H5V3h3v3h2V3h4v3h2V3h3v7h-3l2 11z" fill="currentColor" stroke="none"/>',
    beast: '<path d="M12 12c4 0 6 3 6 6 0 2-3 3-6 2-3 1-6 0-6-2 0-3 2-6 6-6zM5 7a2 2.500 0 1 0 .1 0zM19 7a2 2.500 0 1 0 .1 0zM10 3a2 2.500 0 1 0 .1 0zM15 3a2 2.500 0 1 0 .1 0z" fill="currentColor" stroke="none"/>',
    clock: '<path d="M7 3h10M7 21h10M8 3c0 5 3 6 4 9-1 3-4 4-4 9M16 3c0 5-3 6-4 9 1 3 4 4 4 9"/>'
  };
  const sign = s => {
    const i = el('i', 'sign');
    i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">${s}</svg>`;
    return i;
  };

  const pall = $('pall'), fell = $('fell'), box = $('grave'), again = $('gravebtn');
  let rc = null, open = false, was = false, left = 0, drawn = null;

  /* ---------- names and pictures ---------- */
  const nameOf = W =>
    W.k === 'champ' ? W.nm
      : W.k === 'minion' ? 'Minions'
        : W.k === 'building' ? (W.ty === 'nexus' ? 'Nexus' : 'Tower')
          : W.k === 'monster' ? W.nm || W.ty.replace(/^./, c => c.toUpperCase())
            : 'Something else';
  const champOf = W => o.w.num.CHAMPS[W.key] || Moba.CHAMPS[W.key];
  const faceOf = W => (W.k === 'champ' ? face(W.key) : sign(W.k === 'building' ? SIGN.tower : W.k === 'monster' ? SIGN.beast : SIGN.many));
  /* somebody you cannot see has no unit on this page, so the card is asked for with a stand in */
  const cardOf = (W, k) => Tips.get({ key: W.key, def: champOf(W), level: W.lv, ad: 0, ap: 0, max: 0, rank: { q: 1, w: 1, e: 1, r: 1 } }, k, () => 0);
  const KEYS = ['passive', 'q', 'w', 'e', 'r'];
  /* an ability, an item, a spell or a basic attack: its name, its picture and the letter on it */
  function about(W, a) {
    if (KEYS.includes(a) && W.k === 'champ') {
      const t = cardOf(W, a);
      return { name: t.name, pic: ICONS[t.id] && icon(t.id), key: a === 'passive' ? '' : Keys.short(a), sign: SIGN.a };
    }
    if (a.startsWith('spell.')) return { name: Tips.spell(a.slice(6), '').name, pic: icon(a) };
    if (a === 'ember') return { name: 'Ember buff', sign: STATES.ember[2] };
    if (a === 'held') return { name: 'Held back by Delay', sign: SIGN.clock };
    if (a === 'bond') return { name: 'Taken for an ally', sign: STATES.bond[2] };
    if (Moba.ITEMS[a]) return { name: Moba.ITEMS[a].name, item: a };
    return { name: W.k === 'champ' ? 'Basic attacks' : 'Hits', sign: SIGN.a };
  }
  const picOf = A => {
    const i = el('div', 'pc');
    if (A.pic) i.style.backgroundImage = A.pic;
    else i.append(A.item ? itemPic(A.item) : sign(A.sign));
    if (A.key) i.append(el('b', '', A.key));
    return i;
  };
  const allOf = R => R.d[0] + R.d[1] + R.d[2];

  /* ---------- the recap ---------- */
  const split = (d, of) => {
    const b = el('div', 'split');
    d.forEach((v, i) => {
      if (!(v > 0)) return;
      const s = el('i', 't' + i);
      s.style.width = ((v / of) * 100).toFixed(2) + '%';
      b.append(s);
    });
    return b;
  };
  const chip = c => {
    const s = el('span', 'cc' + (CC[c.k][1] ? ' hard' : ''));
    s.append(el('b', '', CC[c.k][0]), ` ${sec(c.s)}${c.by > 0 ? `, ${Math.round(c.by * 100)}%` : ''}`);
    return s;
  };
  /* your health over the fight, a step down for every hit in the color of its damage, and under it what held you back */
  function graph() {
    const W = 344, H = 64, T = Math.max(1, rc.span), x = s => ((1 - s / T) * W).toFixed(1), y = h => (H - (Math.min(h, rc.max) / rc.max) * H).toFixed(1);
    const kind = ([, , , w, r]) => { const d = rc.who[w].rows[r].d; return d.indexOf(Math.max(...d)); };
    let line = `M0 ${y(rc.hp)}`;
    const falls = [];
    for (const h of rc.hits) {
      line += `L${x(h[0])} ${y(h[1])}V${y(h[2])}`;
      falls.push(`<path data-r="${h[3]}.${h[4]}" class="t${kind(h)}" d="M${x(h[0])} ${y(h[1])}V${Math.max(+y(h[1]) + 2, +y(h[2])).toFixed(1)}"/>`);
    }
    const bands = rc.cc.map(([k, a, b, w, r]) => {
      const hard = CC[k][1];
      return `<rect data-r="${w}.${r}" class="${hard ? 'hard' : 'soft'}" x="${x(a)}" width="${Math.max(2, x(b) - x(a)).toFixed(1)}" y="${H + (hard ? 4 : 11)}" height="5"/>`;
    });
    const g = el('div', 'graph');
    g.innerHTML = `<svg viewBox="0 0 ${W} ${H + 17}" aria-hidden="true"><path class="area" d="${line}V${H}H0Z"/><path class="line" d="${line}"/>${falls.join('')}${bands.join('')}</svg>`;
    const f = el('p');
    f.append(el('span', '', `${sec(T)} before`), el('span', '', `Started at ${sum(rc.hp)} of ${sum(rc.max)} health`), el('span', '', 'Death'));
    g.append(f);
    return g;
  }
  function build() {
    drawn = rc;
    const rows = rc.who.flatMap(W => W.rows);
    const d = [0, 1, 2].map(i => rows.reduce((a, R) => a + R.d[i], 0));
    const all = d[0] + d[1] + d[2];
    const most = Math.max(1, ...rows.map(allOf));
    const out = [];

    const h = el('div', 'ph', 'Death recap');
    const x = el('button', 'x', 'Close');
    x.onclick = () => show(false);
    h.append(x);

    const body = el('div', 'gb');
    /* how much, of what kind, and what it was up against */
    const top = el('div', 'sum');
    const big = el('p', 'big');
    big.append(el('b', '', sum(all)), ` damage in ${sec(Math.max(.1, rc.span))}`);
    top.append(big, split(d, Math.max(1, all)));
    const kinds = el('p', 'kinds');
    d.forEach((v, i) => {
      if (!(v > 0)) return;
      const s = el('span', 't' + i);
      s.append(el('i'), el('b', '', sum(v)), ` ${TYPE[i].toLowerCase()}`);
      kinds.append(s);
    });
    top.append(kinds);
    const facts = el('dl');
    const fact = (k, v) => v && facts.append(el('dt', '', k), el('dd', '', v));
    const end = rc.hits.at(-1); // somebody can die without a hit, with the testing tools
    fact('Killing blow', end && `${about(rc.who[end[3]], rc.who[end[3]].rows[end[4]].a).name.replace(/^(Basic attack|Hit)s$/, '$1')}, ${sum(end[5])}`);
    fact('Could do nothing for', rc.held > .05 && sec(rc.held));
    fact('Stopped by shields', rows.reduce((a, R) => a + R.shield, 0) > 0 && sum(rows.reduce((a, R) => a + R.shield, 0)));
    fact('Stopped by armor and magic resist', rows.reduce((a, R) => a + R.less, 0) > 0 && sum(rows.reduce((a, R) => a + R.less, 0)));
    const lost = rc.hits.reduce((a, q) => a + q[1] - q[2], 0);
    fact('Healed during the fight', lost - rc.hp > 5 && sum(lost - rc.hp));
    if (facts.children.length) top.append(facts);
    body.append(top);
    if (rc.hits.length) body.append(graph());

    /* everybody, the most damage first */
    rc.who.map((W, w) => ({ W, w, n: W.rows.reduce((a, R) => a + allOf(R), 0) })).sort((a, b) => b.n - a.n).forEach(({ W, w, n }) => {
      const s = el('section');
      const t = el('div', 'by');
      t.append(faceOf(W), el('b', '', nameOf(W)));
      const who = W.k === 'champ' ? champOf(W).name : '';
      t.append(el('span', '', who && who !== W.nm ? `${who}, level ${W.lv}` : who ? `Level ${W.lv}` : ''));
      t.append(el('em', '', n > 0 ? `${sum(n)}, ${Math.round((n / Math.max(1, all)) * 100)}%` : ''));
      s.append(t);
      W.rows.map((R, r) => ({ R, r })).sort((a, b) => allOf(b.R) - allOf(a.R)).forEach(({ R, r }) => {
        const A = about(W, R.a), q = el('div', 'gr'), m = el('div', 'nm'), v = allOf(R);
        q.dataset.r = `${w}.${r}`;
        const nm = el('p');
        nm.append(el('b', '', A.name));
        if (R.n > 1) nm.append(el('span', '', `${R.n} hits${R.crit ? `, ${R.crit} ${R.crit === 1 ? 'crit' : 'crits'}` : ''}`));
        else if (R.crit) nm.append(el('span', '', 'Crit'));
        m.append(nm);
        if (v > 0) m.append(split(R.d, most));
        if (R.cc.length) {
          const c = el('div', 'ccs');
          c.append(...R.cc.map(chip));
          m.append(c);
        }
        q.append(picOf(A), m, el('em', '', v > 0 ? sum(v) : R.shield > 0 ? `${sum(R.shield)} on shields` : ''));
        s.append(q);
      });
      body.append(s);
    });
    out.push(h, body);
    box.replaceChildren(...out);
    /* pointing at an ability shows its hits in the health line, and the other way around */
    const mark = e => {
      const k = e.type === 'mouseleave' ? null : (e.target.closest('[data-r]') || { dataset: {} }).dataset.r;
      box.classList.toggle('sel', !!k);
      for (const q of box.querySelectorAll('[data-r]')) q.classList.toggle('on', q.dataset.r === k);
    };
    body.onmouseover = mark;
    body.onmouseleave = mark;
  }
  function show(on) {
    open = !!(on && rc);
    if (open && drawn !== rc) build();
    box.hidden = !open;
    again.hidden = open || !rc;
  }
  again.onclick = () => show(true);

  /* ---------- the screen ---------- */
  function title() {
    const B = rc && rc.by;
    fell.querySelector('.fb').replaceChildren();
    if (!B) return;
    const p = fell.querySelector('.fb');
    if (B.k === 'champ') p.append(face(B.key));
    const s = el('span', '', B.k === 'none' ? 'You died' : 'Killed by ');
    if (B.k !== 'none') s.append(el('b', '', B.k === 'minion' ? 'a minion' : B.k === 'building' ? 'a tower' : nameOf(B)));
    p.append(s);
  }
  function take(r) {
    rc = r;
    drawn = null;
    left = LATE;
    title();
    show(true);
  }
  function clear() {
    rc = drawn = null;
    was = false;
    document.documentElement.classList.remove('dead');
    pall.hidden = fell.hidden = true;
    show(false);
  }
  function draw(dt) {
    const me = o.me, dead = !!me.dead;
    if (dead !== was) {
      was = dead;
      document.documentElement.classList.toggle('dead', dead);
      pall.hidden = fell.hidden = !dead;
      if (!dead) show(false);
    }
    if (dead) {
      /* the testing tools can hold somebody dead for good */
      txt($('fellt'), Number.isFinite(me.respawn) && me.respawn < 1e4 ? `Back in ${Math.max(1, Math.ceil(me.respawn))}` : '');
    } else if (rc && !open && (left -= dt) <= 0) {
      rc = null;
      show(false);
    }
  }
  return { take, draw, clear };
};
if (typeof module !== 'undefined') module.exports = Death;
