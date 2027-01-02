'use strict';
/* The shop. game.js makes one with Shop(), draw(open) shows or hides it and draws what changed, live() runs with the rest of the HUD. What is sold,
   and where it stands, is in items.js.
   On the left the items: Recommended (what bots buy for this champion, plan in champs.js), and one shelf for each tier, where nothing ever moves. A
   picked stat or a typed word finds items of every tier. On the right everything about the picked item: what it gives, what it is built from
   and what it goes into. Clicks work like in League: a click picks an item, a right click or a double click buys it, pointing shows a card (tip() in game.js).
   The frame is made once, so typing goes on while gold comes in */
const Shop = o => {
  const { el, itemPic, send } = o;
  const box = document.getElementById('shop');
  const sum = v => Math.ceil(v).toLocaleString('en-US');
  const { TIERS } = Shop;
  /* the stat buttons: [name, the stats it finds, the item that lends its picture] */
  const FIND = [
    ['Damage', ['ad'], 't1ad'], ['Attack speed', ['as'], 't1as'], ['Crit', ['crit'], 't1crit'], ['Armor pen', ['pen', 'fpen'], 't2adpen'], ['Life steal', ['steal'], 't1ls'], ['Haste', ['haste'], 't1haste'], ['Move speed', ['ms', 'msp'], 't1boots'],
    ['Ability power', ['ap'], 't1ap'], ['Magic pen', ['mpen', 'fmpen'], 't2apmpen'], ['Mana', ['mana', 'mreg', 'breg'], 't1mana'], ['Healing', ['hsp'], 't1hsp'], ['Health', ['hp', 'hreg', 'regen'], 't1hp'], ['Armor', ['armor'], 't1ar'], ['Magic resist', ['mr'], 't1mr'],
  ];
  const all = () => o.w.num.ITEMS;
  const P = {}; // the pieces of the frame
  let tab = 0; // 0 is Recommended, 1 to 3 a tier
  let stat = -1, word = '';
  let at = '', key = '', open = false;
  let last = '', when = 0; // the last click, for a double click

  const here = () => o.me.home || o.me.dead;
  /* what can be bought right now. Everything is drawn again when this changes */
  const now = () => (here() ? 1 : 0) + o.me.key + o.me.items.join() + JSON.stringify(o.me.packs) + plan().join() +
    Object.keys(all()).map(k => { const q = o.w.deal(o.me, k); return q.why ? 'x' : o.me.gold >= q.cost ? 1 : 0; }).join('');

  /* ---------- Recommended ---------- */
  const listed = () => ((Cast.LIST[o.me.key] || {}).plan || []).filter(i => [].concat(i).every(k => all()[k]));
  /* of a pair, the one against the damage the other team deals more of, as bots do. One they own counts first */
  const magic = () => { const them = o.w.champs.filter(q => q.team !== o.me.team && !q.dummy); return them.filter(q => q.def.magic).length * 2 > them.length; };
  const pick = i => (Array.isArray(i) ? i.find(k => o.me.items.includes(k)) || i[magic() ? 1 : 0] : i);
  const plan = () => listed().map(pick);
  /* the parts still missing for an item, the big ones first */
  const missing = k => {
    const bag = o.me.items.slice(), big = [], small = [];
    const go = (i, out) => { for (const p of Items.partsOf(all()[i])) { const n = bag.indexOf(p); if (n >= 0) { bag.splice(n, 1); continue; } out.push(p); go(p, small); } };
    go(k, big);
    return [...new Set([...big, ...small])];
  };
  function forYou() {
    const mine = plan();
    if (!mine.length) return [['', [], 'No build for this champion yet. Look through the other tabs.']];
    const next = mine.find(k => !o.me.items.includes(k));
    const other = listed().filter(Array.isArray).map(i => i.find(k => k !== pick(i))).filter(Boolean);
    const out = [];
    const start = Items.SHELVES.filter(s => s[2] === 1 && /^(Start|Potions)$/.test(s[0])).flatMap(s => s[1].flat()).filter(k => all()[k] && !all()[k][o.me.def.magic ? 'ad' : 'ap']);
    if (next) { const parts = missing(next); out.push([`Next: ${all()[next].name}`, [next, ...parts].slice(0, 8)]); }
    out.push(['The full build, in order', mine, '', 1]);
    if (other.length) out.push([`If they deal more ${magic() ? 'physical' : 'magic'} damage`, other]);
    /* the starting items go to the top while the bag is empty */
    out[o.me.items.length ? 'push' : 'unshift'](['To start with', start]);
    return out;
  }

  /* ---------- what stands on the left: [heading, items, a note, 1 to number them] ---------- */
  function rows() {
    const A = all();
    const w = word.trim().toLowerCase();
    if (stat < 0 && !w) {
      return tab ? Items.SHELVES.filter(s => s[2] === tab).map(([n, r]) => [n, r.flat().filter(k => A[k])]) : forYou();
    }
    const says = i => [i.name, Items.noteOf(i), ...Items.extrasOf(i).map(q => q.name + ' ' + q.text)].join(' ').toLowerCase();
    const fits = k => (stat < 0 || FIND[stat][1].some(s => A[k][s])) && (!w || says(A[k]).includes(w));
    /* a name that fits comes before one where only the words do */
    const order = ks => (w ? [...ks.filter(k => A[k].name.toLowerCase().includes(w)), ...ks.filter(k => !A[k].name.toLowerCase().includes(w))] : ks);
    const out = [3, 2, 1].map(t => [TIERS[t], order(Items.SHELVES.filter(s => s[2] === t).flatMap(s => s[1].flat()).filter(k => A[k] && fits(k)))]).filter(r => r[1].length);
    return out.length ? out : [['', [], 'Nothing like that. Try another word or stat.']];
  }

  const buy = k => send({ k: 'buy', item: k });
  function click(b, k) {
    b.blur();
    const t = performance.now(), twice = k === last && t - when < 350;
    last = k;
    when = twice ? 0 : t;
    if (twice) buy(k);
    else about(k);
  }

  function tile(k, n) {
    const i = all()[k];
    const q = o.w.deal(o.me, k);
    const many = o.w.count(o.me, k);
    const can = !q.why && o.me.gold >= q.cost && here();
    const b = el('button', `it t${i.tier}${q.own ? ' own' : can ? ' can' : ' poor'}`);
    b.dataset.item = k;
    b.append(itemPic(k), el('b', '', i.name), el('span', 'p' + (!q.own && q.uses.length ? ' less' : ''), q.own ? 'Owned' : sum(q.cost)));
    if (n) b.append(el('u', '', n + ''));
    if (many && !q.own) b.append(el('em', '', many + ''));
    b.setAttribute('aria-label', `${i.name}, ${q.own ? 'owned' : sum(q.cost) + ' gold'}${many && !q.own ? `, you have ${many}` : ''}. ${Items.noteOf(i)}`);
    b.onclick = () => click(b, k);
    return b;
  }

  /* ---------- the frame ---------- */
  function frame() {
    const x = P.x = el('button', 'x');
    x.setAttribute('aria-label', 'Close the shop');
    x.onclick = () => o.close();
    P.gold = el('b');
    P.word = el('input');
    P.word.placeholder = 'Find an item';
    P.word.setAttribute('aria-label', 'Find an item');
    P.word.autocomplete = 'off';
    P.word.spellcheck = false;
    P.word.oninput = () => { word = P.word.value; list(1); };
    P.word.onkeydown = e => {
      e.stopPropagation(); // the keys of the game rest while you type
      if (e.key === 'Escape') { if (word) clear(); else P.word.blur(); }
      if (e.key === 'Enter') P.word.blur();
    };
    const head = el('h2', 'ph', 'Shop');
    head.append(P.word, P.gold, x);
    P.away = el('p', 'away');

    P.tabs = el('div', 'tiers');
    ['Recommended', TIERS[1], TIERS[2], TIERS[3]].forEach((name, t) => {
      const b = el('button', t ? 't' + t : '', name);
      b.onclick = () => { b.blur(); tab = t; clear(); };
      P.tabs.append(b);
    });
    P.stats = el('div', 'stats');
    FIND.forEach(([name, , pic], n) => {
      const b = el('button');
      b.append(itemPic(pic), el('span', '', name));
      b.onclick = () => { b.blur(); stat = stat === n ? -1 : n; list(1); };
      P.stats.append(b);
    });
    P.grid = el('div', 'shelves');
    P.about = el('div');
    P.about.id = 'about';
    const left = el('div', 'aisle');
    left.append(P.away, P.tabs, P.stats, P.grid);
    const body = el('div', 'body');
    body.append(left, P.about);
    box.replaceChildren(head, body);
  }

  function clear() {
    stat = -1;
    word = P.word.value = '';
    list(1);
  }

  function list(top) {
    const finding = stat >= 0 || word.trim();
    [...P.tabs.children].forEach((b, t) => b.classList.toggle('on', !finding && t === tab));
    [...P.stats.children].forEach((b, n) => b.classList.toggle('on', n === stat));
    P.away.hidden = !!here();
    P.away.textContent = `You have to be home to buy. Press ${Keys.name('b')} to go home.`;
    P.x.textContent = Keys.short('p');
    const was = P.grid.scrollTop;
    P.grid.replaceChildren(...rows().flatMap(([name, ks, note, count]) => {
      const g = el('div', 'rack');
      g.append(...ks.map((k, n) => tile(k, count ? n + 1 : 0)));
      return [...(name ? [el('h3', '', name)] : []), ...(note ? [el('p', 'none', note)] : [g])];
    }));
    P.grid.scrollTop = top ? 0 : was; // buying something does not scroll the shop back up
    about(at);
  }

  /* ---------- the right side: everything about one item ---------- */
  function about(k) {
    if (!P.about) return;
    const A = all();
    /* with nothing picked yet: what to buy next */
    at = k = A[k] ? k : plan().find(q => !o.me.items.includes(q)) || '';
    const kin = k ? [...Items.below(A, k), ...Items.above(A, k)] : [];
    for (const b of P.grid.querySelectorAll('.it')) {
      b.classList.toggle('at', b.dataset.item === k);
      b.classList.toggle('kin', kin.includes(b.dataset.item));
    }
    if (!k) return P.about.replaceChildren(el('p', 'mut', 'Click an item to see what it does.'));

    const i = A[k];
    const q = o.w.deal(o.me, k);
    const head = el('div', 'ah');
    const name = el('div');
    const cost = el('p', 'cost');
    if (q.uses.length && !q.own) cost.append(el('s', '', sum(i.cost)), ' ');
    cost.append(el('b', '', sum(q.own ? i.cost : q.cost)), ' gold');
    name.append(el('b', '', i.name), el('span', 'tier t' + i.tier, TIERS[i.tier]), cost);
    head.append(itemPic(k), name);

    const mid = el('div', 'mid');
    mid.append(gives(i), ...perks(i));

    /* the tree of parts. A black one is in your bag already */
    const bag = o.me.items.slice();
    const own = v => bag.includes(v) && !!bag.splice(bag.indexOf(v), 1);
    const node = (v, have, big) => {
      const b = el('button', 'nd' + (have ? ' have' : ''));
      b.dataset.item = v;
      b.append(itemPic(v), el('span', '', have ? 'Yours' : sum(A[v].cost)));
      b.setAttribute('aria-label', A[v].name);
      b.onclick = () => click(b, v);
      const box = el('div', 'br' + (big ? ' root' : ''));
      const parts = Items.partsOf(A[v]);
      box.append(b);
      if (parts.length) { const r = el('div', 'kids'); r.append(...parts.map(p => node(p, big && have ? 0 : have ? 1 : own(p)))); box.append(r); }
      return box;
    };
    if (Items.partsOf(i).length) mid.append(el('h3', '', 'Built from'), node(k, q.own, 1));
    const into = Items.above(A, k);
    if (into.length) {
      const r = el('div', 'into');
      r.append(...into.map(v => {
        const b = el('button');
        b.dataset.item = v;
        b.append(itemPic(v));
        b.setAttribute('aria-label', A[v].name);
        b.onclick = () => click(b, v);
        return b;
      }));
      mid.append(el('h3', '', 'Goes into'), r);
    }

    const why = q.own ? 'You have it' : q.pair ? 'You have boots already' : q.many ? `You have ${i.stack}` : q.why ? 'Your bag is full' : !here() ? 'Go home to buy' : o.me.gold < q.cost ? `${sum(q.cost - o.me.gold)} gold short` : '';
    const go = el('button', 'btn' + (why ? '' : ' go'), why || `Buy for ${sum(q.cost)}`);
    go.disabled = !!why;
    go.onclick = () => { go.blur(); buy(k); };
    P.about.replaceChildren(head, mid, el('p', 'pin mut', 'Right click or double click an item to buy it'), go);
  }

  /* what an item gives, a line for each stat in its color, and its passive or active. The card over the bag uses them too */
  function gives(i) {
    const d = el('div', 'gives');
    for (const s of Object.keys(Items.STATS)) if (i[s]) d.append(el('p', s, Items.STATS[s][5](i[s])));
    return d;
  }
  const perks = i => Items.extrasOf(i).map(q => {
    const p = el('p', 'perk');
    p.append(el('b', '', q.name), ...(q.use ? [el('i', '', 'Active')] : []), ' ' + q.text);
    return p;
  });

  return {
    gives, perks,
    draw(on) {
      open = on;
      box.hidden = !on;
      if (!on || !o.me) { if (P.word) P.word.blur(); return; }
      if (!P.grid) frame();
      key = now();
      P.gold.textContent = `${sum(Math.floor(o.me.gold))} gold`;
      list();
    },
    /* the gold, and a new look at everything when something can be bought that could not before */
    live() {
      if (!open) return;
      const g = `${sum(Math.floor(o.me.gold))} gold`;
      if (P.gold.textContent !== g) P.gold.textContent = g;
      if (now() !== key) this.draw(true);
    },
    buy, pick: about
  };
};
/* the names of the tiers. Their colors are in ui.css, t1 to t3 */
Shop.TIERS = { 1: 'Basic', 2: 'Epic', 3: 'Legendary' };
