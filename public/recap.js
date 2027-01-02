'use strict';
/* The screen after a match: who won, and for everybody their kills, damage, gold and items. game.js makes it with Recap() and shows it on top of
   the menu, and "See the recap" in the menu opens it again until the next match starts. What it shows is w.recap() in engine.js: made in this
   page when you play alone, sent once by the server when a match ends. A new number: count it in u.score in engine.js and add a line to COLS */
const Recap = ({ el, face, itemPic }) => {
  const $ = id => document.getElementById(id);
  const sum = n => Math.round(n).toLocaleString('en-US');
  /* title, number, what it means when you point at it, and 1 for a bar that compares everybody */
  const COLS = [
    ['Damage', 'dmg', 'Damage to champions, also what shields stopped', 1],
    ['Taken', 'taken', 'Damage taken, also what shields stopped', 1],
    ['Healed', 'healed', 'Health given back to yourself and others, and damage stopped by shields you gave', 1],
    ['Minions', 'minions', 'Minions and monsters with the last hit'],
    ['Gold', 'earned', 'All the gold earned in this match']
  ];
  const SLOTS = 6;
  const val = (p, k) => (k === 'minions' ? p.minions + p.monsters : p[k]);
  let data = null, before = null;

  function row(p, you, most) {
    const r = el('div', 'rc' + (p.id === you ? ' me' : ''));
    const who = el('div', 'who');
    const pic = el('div', 'mug');
    pic.append(face(p.key), el('b', '', p.level));
    const n = el('div');
    const champ = Moba.CHAMPS[p.key].name;
    n.append(el('b', '', p.name));
    if (!p.name.endsWith(champ)) n.append(el('span', '', champ));
    who.append(pic, n);

    const kda = el('div', 'kda');
    kda.append(el('b', '', `${p.kills} / ${p.deaths} / ${p.assists}`));
    r.append(who, kda);

    for (const [, k, , bar] of COLS) {
      const v = val(p, k);
      const c = el('div', 'num' + (v > 0 && v === most[k] ? ' top' : ''));
      c.append(el('span', '', sum(v)));
      if (bar) {
        const b = el('i');
        b.style.setProperty('--w', most[k] ? (v / most[k]) * 100 + '%' : '0%');
        c.append(b);
      }
      r.append(c);
    }

    const bag = el('div', 'its');
    for (let i = 0; i < Math.max(SLOTS, p.items.length); i++) {
      const k = p.items[i];
      const q = k && Moba.ITEMS[k] ? itemPic(k) : el('i', 'ii no');
      if (k && Moba.ITEMS[k]) q.title = Moba.ITEMS[k].name;
      bag.append(q);
    }
    r.append(bag);
    return r;
  }

  function draw() {
    const { all, team, win, t, you } = data;
    const most = {};
    for (const [, k] of COLS) most[k] = Math.max(0, ...all.map(p => val(p, k)));

    const out = [];
    for (const T of [0, 1]) {
      const l = all.filter(p => p.team === T).sort((a, b) => b.kills + b.assists - a.kills - a.assists || b.dmg - a.dmg);
      const h = el('div', 'rc hd' + (T ? ' r' : ''));
      const gold = l.reduce((a, p) => a + p.earned, 0);
      const c = el('div');
      c.append(el('b', '', T ? 'Red team' : 'Blue team'), el('span', '', `${sum(gold)} gold, ${team[T].towers} ${team[T].towers === 1 ? 'tower' : 'towers'}, ${team[T].dragons} ${team[T].dragons === 1 ? 'dragon' : 'dragons'}`));
      const k = el('div', 'kda', 'K / D / A');
      k.title = 'Kills, deaths and assists';
      h.append(c, k);
      for (const [n, , say] of COLS) {
        const q = el('div', 'num', n);
        q.title = say;
        h.append(q);
      }
      h.append(el('div', 'its', 'Items'));
      out.push(h, ...l.map(p => row(p, you, most)));
    }

    const won = win === 0;
    $('recap').style.setProperty('--c', `var(--${won ? 'blue' : 'red'})`);
    $('rctitle').textContent = won ? 'Victory' : 'Defeat';
    $('rctime').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    $('rckills').textContent = `${team[0].kills} to ${team[1].kills} in kills`;
    $('rcrows').replaceChildren(...out);
  }

  const shown = () => !$('recap').hidden;
  function open() {
    if (!data) return;
    draw();
    if (!shown()) before = document.activeElement;
    $('recap').hidden = false;
    $('rcclose').focus({ preventScroll: true });
  }
  function close() {
    if (!shown()) return;
    $('recap').hidden = true;
    if (before && before.isConnected) before.focus({ preventScroll: true });
    before = null;
  }
  /* r: what w.recap() gave, with you: the id of your champion */
  const set = r => {
    data = r;
    $('rcopen').hidden = !r;
    if (!r) close();
  };

  $('rcclose').onclick = close;
  $('rcopen').onclick = open;
  $('recap').onclick = e => {
    if (e.target === $('recap')) close();
  };
  /* while it is open the keys belong to it, not to the menu behind */
  addEventListener('keydown', e => {
    if (!shown()) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return;
    e.stopImmediatePropagation();
    if (e.key === 'Enter' || e.key === ' ') return; // presses the button
    e.preventDefault();
    if (e.key === 'Escape') close();
  }, true);

  return { set, open, close };
};
