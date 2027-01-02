'use strict';

/* The side panel of a practice room: Practice, Numbers and Map. It never changes the game itself, it asks (c.ask) and is told. */
window.Panel = c => {
const { el } = c, { TUNE, GEN, PICK, CHAMPS, noteOf, clamp, dist } = Moba, box = document.getElementById('tools'), P = c.P;
const S = { tab: 'go', open: false, place: null, dummy: { key: Moba.ROSTER[0], mode: 'still', side: 1, level: 1, skill: 'medium' }, groups: { Towers: 1 }, find: '', only: false, gen: {}, tool: 'add', on: 'wall', cut: 'all', w: 320, mirror: true, free: false, stroke: null, drag: null, hot: null, kind: 'store', sel: null };
try { const q = JSON.parse(localStorage.mobaTools || 'null'); if (q) { S.open = !!q.open; S.tab = ['num', 'fx'].includes(q.tab) ? q.tab : 'go'; } } catch {} // whether the tools were open last time
const keep0 = () => { try { localStorage.mobaTools = JSON.stringify({ open: S.open, tab: S.tab }); } catch {} };
  let rows = [];
  let meter = { last: 0, sum: 0, n: 0, t0: 0, t: 0 };

  /* ---------- small parts ---------- */
  const widthOf = () => (S.open && c.on && innerWidth >= 900 ? box.getBoundingClientRect().right : 0);

  const btn = (n, f, cls = '') => {
    const b = el('button', 'btn ' + cls, n);
    b.onclick = () => {
      b.blur();
      f(b);
    };
    return b;
  };
  const grid = (...a) => {
    const d = el('div', 'g' + (a.length === 2 ? ' g2' : a.length === 4 ? ' g4' : ''));
    d.append(...a);
    return d;
  };
  const sws = (...a) => {
    const d = el('div', 'sws');
    d.append(...a);
    return d;
  };
  const head = t => el('h3', '', t);

  const sw = (n, get, set) => {
    const b = el('button', 'ln');
    const t = el('span', 'track');
    t.append(el('i'));
    b.append(el('span', '', n), t);
    b.setAttribute('role', 'switch');
    const up = () => {
      const v = !!get();
      b.classList.toggle('on', v);
      b.setAttribute('aria-checked', v);
    };
    b.onclick = () => {
      b.blur();
      set(!get());
      up();
    };
    up();
    rows.push(up);
    return b;
  };

  const seg = (opts, get, set, cls) => {
    const s = el('div', cls || 'seg');
    for (const [v, n, c2] of opts) {
      const b = el('button', c2 || '');
      if (cls === 'faces') {
        const i = el('i', 'face');
        i.style.backgroundImage = `url(${at(`assets/face/${v}.jpg`)})`;
        b.append(i);
      }
      b.append(n);
      b.onclick = () => {
        b.blur();
        set(v);
        up();
      };
      b._v = v;
      s.append(b);
    }
    const up = () => {
      for (const b of s.children) {
        b.classList.toggle('on', b._v === get());
        b.setAttribute('aria-pressed', b._v === get());
      }
    };
    up();
    rows.push(up);
    return s;
  };
  /* a slider with a number you can also type */
  function dial(name, min, max, step, unit, get, set, was) {
    const d = el('div', 'nr');
    const top = el('div', 'nt');
    const lab = el('span', 'nl', name);
    const num = el('input');
    const r = el('input');
    const back = el('button', 'nb', 'Undo');
    num.type = 'text';
    num.inputMode = 'decimal';
    num.setAttribute('aria-label', name);
    Object.assign(r, { type: 'range', min, max, step });
    r.setAttribute('aria-label', name);
    let busy = false,
      sent = 0,
      wait = 0;

    const paint = v => {
      r.style.setProperty('--p', ((v - min) / (max - min)) * 100 + '%');
      if (document.activeElement !== num) num.value = +(+v).toFixed(3);
    };
    const up = () => {
      if (busy) return;
      const v = get();
      r.value = v;
      paint(v);
      const ch = was != null && v !== was();
      d.classList.toggle('ch', ch);
      back.hidden = !ch;
    };

    const go = (v, more) => {
      clearTimeout(wait);
      const t = performance.now();
      if (more && t - sent < 110) {
        wait = setTimeout(() => go(+r.value, true), 110);
        return;
      }
      sent = t;
      set(v, more);
    };
    r.oninput = () => {
      busy = true;
      paint(+r.value);
      go(+r.value, true);
    };
    r.onchange = () => {
      busy = false;
      go(+r.value, false);
      r.blur();
      setTimeout(up, 0);
    };

    num.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        num.blur();
      } else if (e.key === 'Escape') {
        num.value = get();
        num.blur();
      }
    };
    num.onchange = () => {
      const v = parseFloat(num.value);
      if (Number.isFinite(v)) set(clamp(v, min, max), false);
      setTimeout(up, 0);
    };
    back.onclick = () => {
      back.blur();
      set(was(), false);
      setTimeout(up, 0);
    };

    top.append(lab, back, num);
    {
      const q = (unit || '').trim();
      if (q) r.title = num.title = q;
      top.append(
        el('span', 'nu', q === 'units' ? '' : q === 'degrees' ? 'deg' : q.length > 4 ? (q[0] === '%' ? '%' : '') : q)
      );
    }
    d.append(top, r);
    up();
    rows.push(up);
    return d;
  }

  const pasteBox = (label, f) => {
    const t = el('textarea');
    t.placeholder = label;
    t.setAttribute('aria-label', label);
    t.spellcheck = false;
    t.onkeydown = e => e.stopPropagation();
    t.oninput = () => {
      const v = t.value.trim();
      if (!v) return;
      let d;
      try {
        d = JSON.parse(v);
      } catch {
        return c.say('That could not be read. Paste exactly what Copy gave you', 'red');
      }
      t.value = '';
      t.blur();
      f(d);
    };
    return t;
  };

  const copy = async (d, b, n) => {
    const t = JSON.stringify(d);
    try {
      await navigator.clipboard.writeText(t);
      b.textContent = 'Copied';
    } catch {
      const a = el('textarea');
      a.value = t;
      document.body.append(a);
      a.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {}
      a.remove();
      b.textContent = ok ? 'Copied' : 'Copy failed';
    }
    setTimeout(() => {
      b.textContent = n;
    }, 1500);
  };

  const pt = (a, x) => c.ask({ k: 'pt', a, ...x });

  /* ---------- practice ---------- */
  /* D and F, a row each. Picking the one the other key has swaps them */
  function spl() {
    const d = el('div');
    const mine = () => (c.me && c.me.spells) || { d: 'blink', f: 'rush' };
    for (const [i, slot] of [[0, 'D'], [1, 'F']]) {
      const r = el('div', 'spl');
      r.append(el('b', 'slot', slot));
      for (const v of Moba.SPELL) {
        const b = el('button');
        b.style.backgroundImage = `url(${ICONS['spell.' + v]})`;
        b.title = Moba.SPELL_NAME[v];
        b.setAttribute('aria-label', `${slot}: ${Moba.SPELL_NAME[v]}`);
        b._v = v;
        b.onclick = () => {
          b.blur();
          const s = mine();
          const a = [s.d, s.f];
          if (a[1 - i] === v) a[1 - i] = a[i];
          a[i] = v;
          pt('spells', { d: a[0], f: a[1] });
        };
        r.append(b);
      }

      const up = () => {
        const on = mine()[slot.toLowerCase()];
        for (const b of r.querySelectorAll('button')) {
          b.classList.toggle('on', b._v === on);
          b.setAttribute('aria-pressed', b._v === on);
        }
      };
      up();
      rows.push(up);
      d.append(r);
    }
    return d;
  }
  /* Rook's weapon and coat, while you play her (chromas.js) */
  function chr() {
    const d = el('div', 'chr');
    let was = '';
    const up = () => {
      const { key, chroma = 0 } = c.me || {};
      d.hidden = !Chromas.has(key);
      if (d.hidden || was === key + chroma) return;
      was = key + chroma;
      const pick = n => pt('chroma', { n });
      d.replaceChildren(...Chromas.buttons(key, chroma, pick));
      if (Chromas.LIST[key].coat) d.append(el('i', 'br'), ...Chromas.buttons(key, chroma, pick, false, true)); // on a row of their own
    };
    up();
    rows.push(up);
    return d;
  }
  /* every ability in the current look or style 2 (fx/restyle.js). Only on this computer */
  function looks() {
    const s = window.W3 && W3.styleSwitch;
    if (!s) return [];
    return [
      head('Ability effects'),
      seg(
        s.NAMES.map((n, i) => [i, n]),
        () => s.i,
        v => {
          s.i = v;
        }
      ),
      el('p', 'mut', 'Only what you see on this computer. Abilities that have no style 2 yet stay the way they are.'),
      sws(
        sw(
          'Hit areas on the ground',
          () => W3.marks.on,
          v => {
            W3.marks.on = v;
          }
        )
      ),
      el('p', 'mut', 'A mark where an ability hits: Clobber Q and E, Porter Q and Lush E. For Clobber and Porter in style 2.')
    ];
  }

  /* an ability of whoever you play that comes in two kinds: a kit number like rKind, 1 or 2. For everybody in this match */
  const KINDS = { smokey: [["Jerry's kit", 'CHAMPS.smokey.kit.vKind', ['Old', 'New']], ["Jerry's new Q", 'CHAMPS.smokey.kit.qMode', ['Straight', 'Turns', 'Waits']]], ike: [["Slick's kit", 'CHAMPS.ike.kit.vKind', ['Old', 'New']]], snorkel: [["Snorkel's kit", 'CHAMPS.snorkel.kit.vKind', ['Old', 'New']]], roamer: [["Porter's kit", 'CHAMPS.roamer.kit.vKind', ['Old', 'New']]], drunk: [["Lush's R", 'CHAMPS.drunk.kit.rKind', ['Ropes', 'Poison']]], crow: [["Rook's Q", 'CHAMPS.crow.kit.qKind', ['Bounce shot', 'Quick draw']], ["Rook's passive", 'CHAMPS.crow.kit.passiveKind', ['Lookout', 'Parting shot']]] };
  /* a pick of the Effects tab that belongs beside them: only a look, and only on this computer */
  const LOOKS = { drunk: ['dr.liquor'] };
  function kinds() {
    const d = el('div');
    let was = '';
    const up = () => {
      const key = (c.me || {}).key;
      if (was === key) return;
      was = key;
      d.replaceChildren();
      for (const [name, id, names] of KINDS[key] || []) {
        const now = () => c.w.tuned[id] ?? c.w.was(id);
        const pick = seg(
          names.map((n, i) => [i + 1, n]),
          now,
          v => c.ask({ k: 'tune', set: { [id]: v } })
        );
        d.append(head(name), pick);
      }
      for (const id of LOOKS[key] || []) {
        const t = window.FX && FX.list.find(q => q.id === id);
        if (!t) {
          was = '';
          continue;
        }
        const pick = seg(t.unit.map((n, i) => [i, n]), () => FX.get(id), v => FX.set(id, v));
        pick.style.flexWrap = 'wrap';
        d.append(head(`${t.group}: ${t.name.toLowerCase()}`), pick);
      }
    };
    up();
    rows.push(up);
    return d;
  }

  function practice() {
    const m = () => c.me || {};
    const W = () => c.w.opt;
    const D = S.dummy;
    const place = b => {
      S.place = b;
      c.say(
        b === 'port' ? 'Click where you want to go. Esc cancels' : `Click where it should ${D.mode === 'dead' ? 'lie' : 'stand'}. Esc cancels`,
        'yel'
      );
    };

    const who = (get, set, all) => // all: the unfinished ones too. With the testing tools you can play them
      seg(
        (all ? Object.keys(CHAMPS) : Moba.ROSTER).map(k => [k, CHAMPS[k].name]),
        get,
        set,
        'faces'
      );
    const tele = btn('Teleport', () => place('port'));
    const tk = el('kbd', '', Keys.short('t'));
    tk.dataset.k = 't'; // keyNames() in game.js writes the key you picked
    tele.append(tk);
    const list = [
      head('You'),
      grid(
        btn('Level 6, ready', () => pt('six'), 'go'),
        btn('+1000 gold', () => pt('gold', { n: 1000 }), 'gold'),
        btn('+1 level', () => pt('level')),
        btn('Level 6', () => pt('level', { n: 6 })),
        btn('Level 18', () => pt('level', { n: 18 })),
        tele,
        btn('Refill', () => pt('refill')),
        btn('Revive', () => pt('revive')),
        btn('Start over', () => pt('fresh'), 'stop')
      ),
      sws(
        sw(
          'No cooldowns or mana costs',
          () => m().free,
          v => pt('free', { v })
        ),
        sw(
          'Cannot be hurt',
          () => m().god,
          v => pt('god', { v })
        ),
        sw(
          'Ghosted',
          () => m().ghT > 0,
          v => pt('ghosted', { v })
        ),
        sw(
          'Stay at this level',
          () => m().lock,
          v => pt('lock', { v })
        ),
        sw(
          'No fog of war',
          () => c.w.bare[0],
          v => pt('fog', { v })
        )
      ),
      head('Play as'),
      who(
        () => m().key,
        k => k !== m().key && pt('champ', { key: k }),
        1
      ),
      chr(),
      kinds(),
      ...looks(),
      btn(
        'Champions: abilities, looks and feel',
        () => {
          dispatchEvent(new Event('workshop'));
        },
        'wide'
      )
    ];
    if (c.net) list.push(btn('Switch sides', () => pt('side'), 'wide'));

    /* the bot arena: who you fight, and no dummies */
    const duel = !!c.w.map.duel;
    const foe = () => c.w.champs.find(u => c.me && u.team !== c.me.team && /^Bot /.test(u.name));
    if (duel) {
      list.push(
        head('Opponent'),
        who(
          () => (foe() || {}).key,
          k => pt('foe', { key: k })
        ),
        seg(
          Object.entries(Bots.SKILL).map(([k, s]) => [k, s.name]),
          () => (foe() || {}).skill || (c.room && c.room.skill) || D.skill,
          v => {
            D.skill = v;
            pt('skill', { skill: v });
            c.say(`Bot: ${Bots.SKILL[v].name.toLowerCase()}`);
          }
        ),
        grid(
          btn('Surprise me', () => pt('foe', { key: '' })),
          btn('Reset', () => pt('reset'), 'go')
        )
      );
    } else {
      list.push(
        head('Dummies and bots'),
        who(
          () => D.key,
          v => {
            D.key = v;
            sync();
          }
        ),
        grid(
          seg(
            [['still', 'Stands'], ['walk', 'Walks'], ['fight', 'Fights'], ['dead', 'Dead']],
            () => D.mode,
            v => {
              D.mode = v;
            }
          ),
          seg(
            [[1, 'Enemy', 'foe'], [0, 'Ally', 'ally']],
            () => D.side,
            v => {
              D.side = v;
            }
          )
        ),
        /* also changes the bots who are there already */
        seg(
          Object.entries(Bots.SKILL).map(([k, s]) => [k, s.name]),
          () => D.skill,
          v => {
            D.skill = v;
            pt('skill', { skill: v });
            c.say(`Bots: ${Bots.SKILL[v].name.toLowerCase()}`);
          }
        ),
        dial(
          'Level',
          1,
          18,
          1,
          '',
          () => D.level,
          v => {
            D.level = Math.round(v);
          }
        ),
        grid(
          btn('Place one', () => place('dummy'), 'go'),
          btn('Remove all', () => pt('nobots'), 'stop')
        )
      );
    }

    list.push(
      head('Damage you deal, until four quiet seconds'),
      (() => {
        const d = el('div', 'meter');
        const v = [0, 1, 2].map(i => {
          const q = el('div');
          q.append(el('b', '', '0'), el('span', 'mut', ['Last hit', 'Total', 'A second'][i]));
          d.append(q);
          return q.firstChild;
        });
        rows.push(() => {
          v[0].textContent = Math.round(meter.last);
          v[1].textContent = Math.round(meter.sum);
          v[2].textContent = Math.round(meter.sum / Math.max(1, meter.t - meter.t0));
        });
        return d;
      })()
    );

    if (!duel) list.push(
      head('Match'),
      sws(
        sw(
          'Minion waves',
          () => W().waves,
          v => pt('waves', { v })
        ),
        sw(
          'Jungle camps',
          () => W().jungle,
          v => pt('jungle', { v })
        ),
        sw(
          'Camps return at once',
          () => W().quick,
          v => pt('quick', { v })
        ),
        sw(
          'Towers shoot',
          () => W().towers,
          v => pt('towers', { v })
        ),
        sw(
          'Buildings cannot break',
          () => W().safe,
          v => pt('safe', { v })
        )
      ),
      grid(
        btn('Send a wave', () => pt('wave')),
        btn('Clear minions', () => pt('sweep')),
        btn('Dragon now', () => pt('boss', { boss: 'dragon' })),
        btn('Baron now', () => pt('boss', { boss: 'baron' })),
        btn('Camps now', () => pt('camps')),
        btn('Fix buildings', () => pt('mend'))
      )
    );

    const about = el('p', 'mut');
    rows.push(() => {
      const t = Houses.MODES[Houses.key].about;
      if (about.textContent !== t) about.textContent = t;
    });
    list.push(
      head('Houses in front of you (J)'),
      seg(Object.entries(Houses.MODES).map(([k, m]) => [k, m.name]), () => Houses.key, c.houses, 'seg hs'),
      about
    );
    list.push(
      head('Time'),
      seg(
        [[.25, '1/4'], [.5, '1/2'], [1, '1x'], [2, '2x'], [4, '4x']],
        () => c.speed,
        v => c.ask({ k: 'clock', rate: v })
      )
    );
    const pz = btn('Pause', () => c.ask({ k: 'clock', paused: !c.paused }));
    rows.push(() => {
      pz.textContent = c.paused ? 'Resume' : 'Pause';
      pz.classList.toggle('go', !!c.paused);
    });
    list.push(
      grid(
        pz,
        btn('Skip 30 s', () => c.ask({ k: 'clock', skip: 30 })),
        btn('Restart', b => sure(b, 'Restart', () => c.ask({ k: 'clock', reset: 1 })), 'stop')
      )
    );
    list.push(head('Summoner spells'), spl());
    return list;
  }
  /* a button that asks for a second press */
  function sure(b, n, f) {
    if (b._sure) {
      clearTimeout(b._sure);
      b._sure = 0;
      b.textContent = n;
      b.classList.remove('warn');
      return f();
    }
    b.textContent = 'Press again';
    b.classList.add('warn');
    b._sure = setTimeout(() => {
      b._sure = 0;
      b.textContent = n;
      b.classList.remove('warn');
    }, 2500);
  }

  /* ---------- numbers ---------- */
  function numbers() {
    const find = el('input', 'find');
    find.type = 'search';
    find.placeholder = 'Find a number';
    find.setAttribute('aria-label', 'Find a number');
    find.value = S.find;
    find.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        find.value = S.find = '';
        list();
        find.blur();
      }
    };
    const body = el('div');
    const base = rows;

    function list() {
      rows = base.slice(0, keep);
      body.replaceChildren();
      const by = new Map();
      for (const t of TUNE.values()) {
        const k = t.id.split('.');
        if (k[0] === 'CHAMPS' && CHAMPS[k[1]].dev && (c.me || {}).key !== k[1]) continue; // unless you are playing him, in the testing arena
        /* not finished: his numbers are in the Workshop */
        if (!by.has(t.group)) by.set(t.group, []);
        by.get(t.group).push(t);
      }
      const words = S.find.toLowerCase().split(/\s+/).filter(Boolean);
      let any = false;

      for (const [g, all] of by) {
        const list0 = all.filter(
          t => words.every(q => (g + ' ' + t.name).toLowerCase().includes(q)) && (!S.only || c.w.tuned[t.id] != null)
        );
        if (!list0.length) continue;
        any = true;
        const open = words.length || S.only || S.groups[g];
        const h = el('button', 'gh');
        const n = el('span', 'cnt');
        h.append(el('span', '', g), n, el('span', 'mut', open ? '-' : '+'));
        rows.push(() => {
          const k = all.filter(t => c.w.tuned[t.id] != null).length;
          n.textContent = k ? k + ' changed' : '';
        });
        h.onclick = () => {
          h.blur();
          if (words.length || S.only) return;
          S.groups[g] = !S.groups[g];
          list();
        };
        body.append(h);
        if (open) {
          for (const t of list0) {
            body.append(
              dial(
                t.name,
                t.min,
                t.max,
                t.step,
                t.unit,
                () => c.w.tuned[t.id] ?? c.w.was(t.id),
                v => c.ask({ k: 'tune', set: { [t.id]: v } }),
                () => c.w.was(t.id)
              )
            );
          }
        }
      }

      if (!any) {
        body.append(el('p', 'mut', S.only ? 'Nothing is changed yet.' : 'No number by that name.'));
      }
      rows.forEach(f => f());
    }

    find.oninput = () => {
      S.find = find.value.trim();
      list();
    };
    const only = sw(
      'Only show changed',
      () => S.only,
      v => {
        S.only = v;
        list();
      }
    );
    const keep = rows.length;
    setTimeout(list, 0);
    const out = el('div', 'foot');
    const cp = btn('Copy', b => copy({ numbers: c.w.tuned }, b, 'Copy'));
    out.append(
      grid(
        cp,
        btn('Reset all', b => sure(b, 'Reset all', () => c.ask({ k: 'tune', all: {} })), 'stop')
      ),
      pasteBox('Paste copied numbers here', d => {
        const a = d.numbers || d;
        c.ask({ k: 'tune', all: a });
      })
    );
    return [find, only, body, out];
  }

  /* ---------- effects: how things look, from window.FX in world.js. Only on this computer, so anyone can change them,
     host or not ---------- */
function effects() { const X = window.FX; if (!X) return [el('p', 'mut', 'Effects load with the 3D view.')]; const find = el('input', 'find'); find.type = 'search'; find.placeholder = 'Find an effect'; find.setAttribute('aria-label', 'Find an effect'); find.value = S.fxFind || ''; find.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { find.value = S.fxFind = ''; list(); find.blur(); } };
  const body = el('div'), base = rows, keep = rows.length, open = S.fxOpen || (S.fxOpen = {});
  /* an Effects setting with a list of names as its unit is a pick: its value is the index of the name */
  const choice = t => { const d = el('div', 'nr'), top = el('div', 'nt'), back = el('button', 'nb', 'Undo'), s = el('div', 'seg'); top.append(el('span', 'nl', t.name), back); d.append(top, s);
    const up = () => { const v = X.get(t.id); s.replaceChildren(...t.unit.map((n, i) => { const b = el('button', i === v ? 'on' : '', n); b.onclick = () => { b.blur(); X.set(t.id, i); up(); }; return b; })); const ch = v !== t.def; d.classList.toggle('ch', ch); back.hidden = !ch; }; back.onclick = () => { back.blur(); X.set(t.id, null); up(); }; s.style.flexWrap = 'wrap'; up(); rows.push(up); return d; };
  const color = t => { const d = el('div', 'nr'), top = el('div', 'nt'), lab = el('span', 'nl', t.name), back = el('button', 'nb', 'Undo'), i = el('input'); i.type = 'color'; i.setAttribute('aria-label', t.name); i.style.cssText = 'width:44px;height:22px;padding:0;border:1px solid currentColor;background:none';
    const up = () => { i.value = X.get(t.id); const ch = X.get(t.id) !== t.def; d.classList.toggle('ch', ch); back.hidden = !ch; }; i.oninput = () => X.set(t.id, i.value); i.onchange = () => { i.blur(); up(); }; back.onclick = () => { back.blur(); X.set(t.id, null); up(); }; top.append(lab, back, i); d.append(top); up(); rows.push(up); return d; };
  function list() { rows = base.slice(0, keep); body.replaceChildren(); const words = (S.fxFind || '').toLowerCase().split(/\s+/).filter(Boolean), by = new Map(); for (const t of X.list) { if (!by.has(t.group)) by.set(t.group, []); by.get(t.group).push(t); }
    for (const [g, all] of by) { const l = all.filter(t => words.every(q => (g + ' ' + t.name).toLowerCase().includes(q))); if (!l.length) continue; const on = words.length || open[g], h = el('button', 'gh'), n = el('span', 'cnt'); h.append(el('span', '', g), n, el('span', 'mut', on ? '-' : '+')); rows.push(() => { const k = all.filter(t => X.get(t.id) !== t.def).length; n.textContent = k ? k + ' changed' : ''; }); h.onclick = () => { h.blur(); if (words.length) return; open[g] = !open[g]; list(); }; body.append(h);
      if (on) for (const t of l) body.append(t.unit === 'color' ? color(t) : Array.isArray(t.unit) ? choice(t) : dial(t.name, t.min, t.max, t.step, t.unit, () => X.get(t.id), v => X.set(t.id, v), () => t.def)); }
    if (!body.children.length) body.append(el('p', 'mut', 'No effect by that name.')); rows.forEach(f => f()); }
  find.oninput = () => { S.fxFind = find.value.trim(); list(); }; setTimeout(list, 0); const out = el('div', 'foot');
  out.append(grid(btn('Copy effects', b => copy({ effects: X.changed() }, b, 'Copy effects')), btn('Reset all', b => sure(b, 'Reset all', () => { X.all({}); list(); }), 'stop')), pasteBox('Paste copied effects here', d => { X.all(d.effects || d); list(); }));
  return [el('p', 'mut', 'How things look, only on this computer. Changes show right away and are kept in this browser. Copy sends them to Claude to make them the starting values.'), find, body, out]; }

/* ---------- the map ---------- */
const doc = () => c.w.doc, edits = () => (doc().edits || []).length;
/* ---------- buildings by hand: doc.bld, and city lots left empty: doc.off. The city's own buildings come from W3.lots ---------- */
let KIT = null, pensNow = null; try { fetch(at('assets/bld/bld.json')).then(r => r.ok ? r.json() : null).then(j => { KIT = j; }).catch(() => {}); } catch {}
const natural = k => { const q = KIT && KIT[k]; return q && q.w ? { w: clamp(Math.round(q.w), 80, 1600), l: clamp(Math.round(q.l), 80, 1600), h: clamp(Math.round(q.h), 60, 900) } : { w: 300, l: 300, h: 220 }; };

  const wrap = a => ((((a + 180) % 360) + 360) % 360) - 180;
  const uv = p => {
    const [u, v] = share(p);
    return { u, v };
  };

  const corners = (x, y, w, l, f) => {
    const dx = Math.cos(f);
    const dy = Math.sin(f);
    return [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => ({
      x: x + (dx * a - dy * b) / 2,
      y: y + (dy * a + dx * b) / 2
    }));
  };
  const lotP = q => corners(q.x, q.y, q.w, q.l, (q.a * Math.PI) / 180);
const lots = () => window.W3 && Array.isArray(W3.lots) ? W3.lots : [], bldAt = p => (c.w.map.bld || []).find(b => inside(b.p, p)), lotAt = p => lots().find(q => !(doc().off || []).includes(q.key) && inside(lotP(q), p));
/* the lists as they will be once what was just sent comes back, so quick changes never undo each other */
const bodies = () => { const B = (doc().bld || []).slice(), O = (doc().off || []).slice(), s = S.sel; if (s && s.now && performance.now() - s.at < 700) { if (s.i < B.length) B[s.i] = s.now; else if (s.i === B.length) B.push(s.now); } if (s && s.key && !O.includes(s.key)) O.push(s.key); return { B, O }; };
const fromLot = q => ({ k: q.k, ...uv(q), w: Math.round(q.w), l: Math.round(q.l), h: Math.round(q.h), s: 1, a: wrap(Math.round(q.a)), one: 1 }), cur = () => { const s = S.sel; return !s ? null : s.lot ? fromLot(s.lot) : bodies().B[s.i] || null; };
/* a city building becomes one of yours the first time it is changed */
function change(o, more) { const s = S.sel; if (!s) return; const { B, O } = bodies(); if (s.lot) { s.i = B.length; s.key = s.lot.key; B.push(fromLot(s.lot)); if (!O.includes(s.key)) O.push(s.key); s.lot = null; } if (!B[s.i]) return; B[s.i] = { ...B[s.i], ...o }; s.now = B[s.i]; s.at = performance.now(); c.ask({ k: 'map', set: { bld: B, off: O }, more: more ? 1 : undefined }); }

  function place(p) {
    const { B, O } = bodies();
    if (B.length >= 200) return c.say('Two hundred buildings is the most. Delete some first', 'red');
    const e = { k: S.kind, ...uv(p), ...natural(S.kind), s: 1, a: -90 };
    if (!S.mirror) e.one = 1;
    S.sel = { i: B.length, now: e, at: performance.now() };
    B.push(e);
    c.ask({ k: 'map', set: { bld: B, off: O } });
    if (pensNow) {
      pensNow();
    }
  }

  function remove() {
    const s = S.sel;
    if (!s) return;
    const { B, O } = bodies();
    if (s.lot) {
      if (!O.includes(s.lot.key)) O.push(s.lot.key);
    } else {
      B.splice(s.i, 1);
    }
    S.sel = S.drag = null;
    S.warn = false;
    c.ask({ k: 'map', set: { bld: B, off: O } });
    if (pensNow) {
      pensNow();
    }
  }
  /* the sliders of the building that is picked */
  function chosen() {
    const v = k => () => {
      const q = cur();
      return q ? q[k] : 0;
    };
    const set = k => (x, more) => change({ [k]: k === 's' ? +(+x).toFixed(2) : Math.round(x) }, more);
    const nat = k => () => natural((cur() || {}).k)[k];

    const del = btn('Delete', remove, 'stop');
    del.onmouseenter = () => {
      S.warn = true;
    };
    del.onmouseleave = () => {
      S.warn = false;
    };
    rows.push(() => {
      if (S.sel && !cur()) {
        S.sel = null;
        setTimeout(() => pensNow && pensNow(), 0);
      }
    });

    const say = el('p', 'mut');
    rows.push(() => {
      const t =
        S.sel && S.sel.lot
          ? 'Part of the city. Change it and it becomes yours to edit.'
          : 'Your building. Drag it on the map to move it.';
      if (say.textContent !== t) say.textContent = t;
    });

    return [
      say,
      dial('Size', .3, 3, .05, '', v('s'), set('s'), () => 1),
      dial('Width', 80, 1600, 10, ' units', v('w'), set('w'), nat('w')),
      dial('Length', 80, 1600, 10, ' units', v('l'), set('l'), nat('l')),
      dial('Height', 60, 900, 10, ' units', v('h'), set('h'), nat('h')),
      dial('Turn', -180, 180, 1, ' degrees', v('a'), set('a'), () => -90),
      grid(
        btn('Turn 90', () => {
          const q = cur();
          if (q) change({ a: wrap(q.a + 90) });
        }),
        del,
        btn('Done', () => {
          S.sel = null;
          S.warn = false;
          if (pensNow) {
            pensNow();
          }
        })
      )
    ];
  }
function map() { const hint = el('p', 'mut'), pen = el('div'), tools = seg([['add', 'Draw'], ['cut', 'Erase'], ['move', 'Move'], ['del', 'Delete'], ['bld', 'Buildings'], ...(doc().draw ? [['lock', 'Lock']] : []), ['', 'Off']], () => S.tool, v => { S.tool = v; S.stroke = S.drag = S.hot = S.sel = null; pens(); }), base = () => rows.slice(0, keep); let keep = 0;
  function pens() { rows = base(); pen.replaceChildren(); if (S.tool === 'bld') pen.append(seg(Moba.BLD.map(k => [k, Moba.BLD_NAME[k]]), () => (cur() || {}).k || S.kind, v => { S.kind = v; if (S.sel) change({ k: v }); })); if (S.tool === 'add') pen.append(seg([['wall', 'Wall'], ['brush', 'Brush'], ['river', 'River']], () => S.on, v => { S.on = v; pens(); })); if (S.tool === 'cut') pen.append(seg([['all', 'All'], ['wall', 'Wall'], ['brush', 'Brush'], ['river', 'River']], () => S.cut, v => { S.cut = v; })); if (S.tool === 'add' || S.tool === 'cut') pen.append(dial('Pen width', 100, 1200, 10, ' units', () => S.w, v => { S.w = v; })); if (S.tool) pen.append(sw('Mirror across the map', () => S.mirror, v => { S.mirror = v; })); if (S.tool === 'add' && S.on === 'wall') pen.append(sw('Walls may stand anywhere', () => S.free, v => { S.free = v; })); if (S.tool === 'bld' && S.sel) pen.append(...chosen()); hint.textContent = { bld: 'Click the ground to place a building. Click one to change it. Drag to move it.', add: 'Drag on the map to draw. Right click still moves you.', cut: 'Drag over terrain to remove it.', move: doc().draw ? 'Drag a wall, a camp, a tower or a steam vent. Random walls make room.' : 'Drag a wall or a camp. Walls around a camp make room for it.', del: 'Click a wall to remove it.', lock: 'Click a wall to lock or unlock it. New walls leaves the yellow ones alone.', '': 'The map is only being looked at.' }[S.tool]; rows.forEach(f => f()); }
  pensNow = pens; const jam = el('p', 'jam', 'A lane is blocked. Minions cannot get through.'); rows.push(() => { jam.hidden = !c.jam; }); keep = rows.length; setTimeout(pens, 0);
  const un = btn('Undo', () => c.ask({ k: 'map', undo: 1 })), re = btn('Redo', () => c.ask({ k: 'map', redo: 1 })), clr = btn('Clear', b => sure(b, 'Clear', () => c.ask({ k: 'map', clear: 1 })), 'stop'), view = btn('Whole map', () => c.whole()); rows.push(() => { clr.disabled = !edits(); }); keep = rows.length;
  const gen = el('div'), set = (o, more) => c.ask({ k: 'map', set: o, more: more ? 1 : undefined }), starts = grid(btn('The city', () => c.ask({ k: 'map', doc: MAPS.city })), btn('The drawn map', () => c.ask({ k: 'map', doc: MAPS.drawn })), btn('The train map', () => c.ask({ k: 'map', doc: MAPS.train })), btn('The coast', () => c.ask({ k: 'map', doc: MAPS.coast })), btn('One lane', () => c.ask({ k: 'map', doc: MAPS.lane })));
  if (doc().draw) { drawn(gen, set, starts); keep = rows.length; const out = el('div', 'foot'); out.append(grid(btn('Copy map', b => copy(c.w.doc, b, 'Copy map')), btn('Keep here', () => c.keep())), pasteBox('Paste a map here, also from the map editor', d => c.ask({ k: 'map', doc: d.map || d }))); return [head('Draw on the map'), tools, pen, hint, jam, grid(un, re, clr, view), gen, out]; }
  gen.append(head('Start from'), starts, grid(btn('New jungle', () => set({ seed: 1 + Math.floor(Math.random() * 99999), pins: [], free: doc().free || 70 })), btn('New walls only', () => set({ seed: 1 + Math.floor(Math.random() * 99999), free: doc().free || 70 }))), el('p', 'mut', 'Drawings stay when you change these. New walls come in any shape, Wall angles under Jungle sets how far from square.'));
  { const [k, , n, min, max, st, u] = GEN.find(q => q[0] === 'gap'); gen.append(dial(n, min, max, st, u, () => doc()[k] || 0, (v, more) => set({ [k]: v }, more), () => 0)); const d = el('p', 'mut'); rows.push(() => { const T = c.w.map.towers, f = t => T.filter(q => q.team === t && q.lane === 0 && !q.guard && q.kind === 'tower').sort((a, b) => b.out - a.out)[0], a = f(0), b = f(1); d.textContent = a && b ? `Opposing first towers stand ${Math.round(dist(a, b))} units apart. The rest of the map stays as it is.` : ''; }); gen.append(d); }
  for (const g of [...new Set(GEN.map(q => q[1]))]) { const h = el('button', 'gh'), b = el('div'), show = () => { b.hidden = !S.gen[g]; h.lastChild.textContent = S.gen[g] ? '-' : '+'; }; h.append(el('span', '', g === 'River' ? 'River' : g), el('span', 'cnt'), el('span', 'mut', '+')); h.onclick = () => { h.blur(); S.gen[g] = !S.gen[g]; show(); }; const pick = (k, n, o) => { b.append(el('p', 'mut', n), seg(o, () => doc()[k], v => set({ [k]: v }))); };
    if (g === 'Size') pick('lanes', 'Lanes', [[2, '2'], [3, '3']]); if (g === 'Shape') { pick('symmetry', 'Symmetry', [['mirror', 'Mirror'], ['rotate', 'Rotate']]); pick('baseShape', 'Bases', [['diamond', 'Diamond'], ['square', 'Square'], ['octagon', 'Octagon'], ['round', 'Round']]); } if (g === 'River') pick('river', 'Runs', [['none', 'None'], ['along', 'Base to base'], ['across', 'Lane to lane']]); if (g === 'Jungle') pick('corners', 'Corners', [['angular', 'Angular'], ['round', 'Round'], ['city', 'City blocks']]); if (g === 'Towers and camps') b.append(sw('Middle inhibitor tower', () => doc().midInhib, v => set({ midInhib: v })));
    for (const [k, gg, n, min, max, st, u] of GEN) if (gg === g && k !== 'gap') b.append(dial(n, min, max, st, u, () => doc()[k], (v, more) => set({ [k]: v }, more))); show(); gen.append(h, b); }
  keep = rows.length; const out = el('div', 'foot'); out.append(grid(btn('Copy map', b => copy(c.w.doc, b, 'Copy map')), btn('Keep here', () => c.keep())), pasteBox('Paste a map here, also from the map maker', d => c.ask({ k: 'map', doc: d.map || d }))); return [head('Draw on the map'), tools, pen, hint, jam, grid(un, re, clr, view), gen, out]; }

/* a map drawn in the editor: no generator sliders, its shapes are changed in the editor. What is wrong with it is listed here */
function drawn(gen, set, starts) {
  if (doc().shapes.some(s => s.k === 'plaza' && s.fill) && window.scatter) { const again = (o, more) => set({ ...scatter(doc(), o), what: 'made new walls' }, more), F = () => ({ ...FILL, ...doc().fill });
    gen.append(head('Random walls'), btn('New walls', () => again({ seed: 1 + Math.floor(Math.random() * 99999), gaps: [] }), 'wide'), el('p', 'mut', 'Shuffles every wall that is not locked. Use Lock above for the ones you like. A wall you move is locked by that.'));
    for (const [k, n, a, b, st, u] of [['size', 'Building size', 400, 1500, 10, ' units'], ['street', 'Street width', 190, 500, 5, ' units'], ['full', 'How full', 30, 100, 1, '%'], ['rough', 'Uneven', 0, 100, 5, '%']]) gen.append(dial(n, a, b, st, u, () => F()[k], (v, more) => again({ [k]: v }, more))); }
  const open = () => { try { localStorage['moba-editor'] = JSON.stringify(c.w.doc); } catch { return c.say('The browser would not keep the map. Use Copy map instead', 'red'); } window.open('/editor', '_blank'); };
  const notes = el('div'); rows.push(() => { const t = (c.w.map.notes || []).filter(q => q.say).map(q => q.say); if (notes.dataset.t === t.join('|')) return; notes.dataset.t = t.join('|'); notes.replaceChildren(...t.map(x => el('p', 'jam', x))); });
  gen.append(head('Drawn map'), btn('Open in the editor', open, 'wide'), el('p', 'mut', 'Change its streets, lanes, camps and towers in the editor, then Use in the game brings it back here. What you draw here and your buildings stay with it.'), notes,
    grid(btn('New city look', () => set({ seed: 1 + Math.floor(Math.random() * 99999) }))), el('p', 'mut', 'Symmetry'), seg([['mirror', 'Mirror'], ['sides', 'Two sides'], ['rotate', 'Rotate']], () => doc().symmetry, v => set({ symmetry: v })));
  for (const k of ['turn', 'lane', 'midLane']) { const [, , n, min, max, st, u] = GEN.find(q => q[0] === k); gen.append(dial(k === 'lane' ? 'Lane width, where a lane has none of its own' : k === 'midLane' ? 'Middle lane width, where it has none of its own' : n, min, max, st, u, () => doc()[k], (v, more) => set({ [k]: v }, more))); }
  gen.append(head('Start from'), starts);
}
  /* ---------- how hits feel, from juice.js. Shown on the effects page (show.js). Only in this browser, for nobody else
     ---------- */
  function feel() {
    const { LIST, J, FIRST } = Juice;
    const out = el('div', 'foot');
    out.append(
      grid(
        btn('Copy hit feel', b =>
          copy({ feel: { ...J }, picks: { ...Juice.P }, qlook: Vfx.changed() }, b, 'Copy hit feel')
        ),
        btn('Reset all', () => {
          Juice.reset();
          Vfx.reset();
          sync();
        })
      ),
      pasteBox('Paste copied feel numbers here', d => {
        const v = d.feel || d;
        for (const q of LIST) if (Number.isFinite(v[q[0]])) Juice.set(q[0], clamp(v[q[0]], q[3], q[4]));
        for (const k in d.picks || {}) Juice.pick(k, d.picks[k]);
        if (d.qlook) Vfx.paste(d.qlook);
        sync();
      })
    );
    const picks = Juice.PICKS.flatMap(([k, n, of]) => [
      el('p', 'mut', n),
      seg(
        of,
        () => Juice.P[k],
        v => Juice.pick(k, v)
      )
    ]);
    return [
      head('Pick by playing'),
      el('p', 'mut', 'Try each one, keep what you like, then press Copy and send it.'),
      ...picks,
      head('How hits feel'),
      el('p', 'mut', 'Looks only. They change nothing about the match and stay in this browser.'),
      ...LIST.map(([k, n, , a, b, st, u]) =>
        dial(
          n,
          a,
          b,
          st,
          u,
          () => J[k],
          v => Juice.set(k, v),
          () => FIRST[k]
        )
      ),
      out
    ];
  }

  /* ---------- the frame around it ---------- */
  const TABS = [['go', 'Practice'], ['num', 'Numbers'], ['fx', 'Effects'], ['map', 'Map']];
  const dock = document.getElementById('d-tools');

  function toggle(v = !S.open) {
    if (!c.on || lone) return;
    S.open = v;
    S.place = S.stroke = S.drag = S.hot = null;
    c.lens(S.open && S.tab === 'map');
    draw();
  }

  function draw() {
    rows = [];
    keep0();
    const open = !!c.on && S.open;
    box.hidden = !open;
    dock.hidden = !c.on;
    dock.classList.toggle('on', open);
    document.body.classList.toggle('tl', open);
    if (!open) return;
    const top = el('div', 'ph', 'Testing tools');
    const tabs = el('div', 'seg');
    for (const [k, n] of TABS) {
      const b = el('button', S.tab === k ? 'on' : '', n);
      b.setAttribute('aria-pressed', S.tab === k);
      b.onclick = () => {
        b.blur();
        if (S.tab === k) return;
        S.tab = k;
        S.place = S.stroke = S.drag = S.hot = null;
        c.lens(k === 'map');
        draw();
      };
      tabs.append(b);
    }
    const x = el('button', 'x', Keys.short('tab'));
    x.setAttribute('aria-label', 'Close the testing tools');
    x.onclick = () => toggle(false);
    top.append(x);

    const in0 = el('div', 'in');
    if (S.tab === 'fx') {
      in0.append(...effects());
    } else if (c.can) {
      in0.append(...(S.tab === 'go' ? practice() : S.tab === 'num' ? numbers() : map()));
    } else {
      in0.append(el('p', 'mut', 'Only the host can change things in this room.'));
    }
    const y = S.scroll && S.scroll[0] === S.tab ? S.scroll[1] : 0;
    in0.onscroll = () => {
      S.scroll = [S.tab, in0.scrollTop];
    };
    box.replaceChildren(top, tabs, in0);
    setTimeout(() => {
      in0.scrollTop = y;
    }, 1);
  }
  const parts = {}; // the rows of each part the Workshop builds again and again, see part() below
  let lone = false; // the effects page has borrowed the Feel controls and there are no tools beside it
  const sync = () => {
    if (!lone && !(S.open && c.on && c.w)) return;
    rows.forEach(f => f());
    for (const name in parts) parts[name].forEach(f => f());
  };

  /* ---------- drawing on the ground ---------- */
  const editing = () => S.open && c.on && c.can && S.tab === 'map' && !!S.tool;
  const gen = () => c.w.map.gen;
  const share = p => {
    const g = gen();
    const q = g.un(p);
    return [q.x / g.raw.reach.x, q.y / g.raw.reach.y];
  };
  const copies = one => (one ? [[1, 1]] : gen().raw.sym);
  const twin = (p, g) => {
    const q = gen().un(p);
    return gen().T({ x: q.x * g[0], y: q.y * g[1] });
  };
  const under = () => c.G(c.mouse.x, c.mouse.y); // the spot under the mouse. Not called at(): that name is the shared at(file), which makes picture addresses

  const campAt = p =>
    c.w.camps.findIndex((k, i) => dist(k, p) < Math.max(140, c.w.map.camps[i] ? c.w.map.camps[i].r * .8 : 140));

  const inside = (q, p) => {
    let k = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const a = q[i];
      const b = q[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) k = !k;
    }
    return k;
  };
  /* a drawn map: its own shapes are picked and moved, so what you do here is the same as in the editor. ownAt finds the
     camp, tower, vent or block under p, g is the copy that was hit */
  const ownAt = p => {
    const g = gen();
    const d = doc();
    if (!d.draw || !S.mirror) return null;
    const q = g.un(p);
    let best = null,
      bd = 1e9;

    if (S.tool === 'move') {
      for (const s of d.shapes) {
        if (['camp', 'tower', 'inhib', 'nexus', 'vent'].includes(s.k)) {
          for (const a of drawCopies(d, s)) {
            const e = dist(a[0], q);
            if (e < bd && e < (s.k === 'camp' ? Math.max(140, (s.r || 230) * .8) : 150)) {
              bd = e;
              best = { id: s.id, g: a.g, k: s.k, r: s.r || 140 };
            }
          }
        }
      }
    }
    if (best) return best;

    for (let i = d.shapes.length - 1; i >= 0; i--) {
      const s = d.shapes[i];
      if (s.k !== 'block') continue;
      for (const a of drawCopies(d, s)) {
        if (inside(a, q)) return { id: s.id, g: a.g, k: 'block', auto: s.auto };
      }
    }
    return null;
  };

  const ringsOf = (id, dx = 0, dy = 0) => {
    const s = doc().shapes.find(q => q.id === id);
    return s ? drawCopies(doc(), s).map(a => a.map(v => gen().T({ x: v.x + dx * a.g[0], y: v.y + dy * a.g[1] }))) : [];
  };

  const slid = (o, d) => {
    const a = gen().un(d.from);
    const b = gen().un(d.to);
    return [(b.x - a.x) * o.g[0], (b.y - a.y) * o.g[1]];
  };

  function own(o, d) {
    const D = doc();
    const r1 = v => Math.round(v * 10) / 10;
    const put = (shapes, what, refit) => {
      const n = { ...D, shapes };
      c.ask({
        k: 'map',
        set: {
          ...(refit && D.fill && window.scatter ? scatter(n) : { shapes, ...(n.fill ? { fill: n.fill } : {}) }),
          what
        }
      });
    };

    if (S.tool === 'lock') {
      return put(
        D.shapes.map(s => {
          if (s.id !== o.id) return s;
          const q = { ...s };
          if (q.auto) {
            delete q.auto;
          } else {
            q.auto = 1;
          }
          return q;
        }),
        o.auto ? 'locked a wall' : 'unlocked a wall'
      );
    }

    if (S.tool === 'del') {
      const s = D.shapes.find(q => q.id === o.id);
      const rest = D.shapes.filter(q => q !== s);
      if (s.auto && D.fill) {
        const n = s.pts.length;
        c.ask({
          k: 'map',
          set: {
            shapes: rest,
            fill: {
              ...D.fill,
              gaps: [
                ...(D.fill.gaps || []),
                [r1(s.pts.reduce((a, q) => a + q[0] / n, 0)), r1(s.pts.reduce((a, q) => a + q[1] / n, 0))]
              ].slice(-100)
            },
            what: 'deleted a wall'
          }
        });
      } else {
        put(rest, 'deleted a wall', true);
      }
      return;
    }

    const [dx, dy] = slid(o, d);
    put(
      D.shapes.map(s => {
        if (s.id !== o.id) return s;
        const q = { ...s, pts: s.pts.map(p => [r1(p[0] + dx), r1(p[1] + dy), ...p.slice(2)]) };
        delete q.auto;
        return q;
      }),
      { block: 'moved a wall', vent: 'moved a steam vent', camp: 'moved a camp' }[o.k] || 'moved a tower',
      true
    );
  }

  function use(p) {
    const k = S.place;
    S.place = null;
    if (k === 'port') {
      pt('port', p);
      c.say('Teleported');
    } else {
      pt('dummy', { ...p, ...S.dummy });
      c.say({ fight: 'Bot added', dead: 'Body placed' }[S.dummy.mode] || 'Dummy placed');
    }
  }

  function down(e) {
    if (e.button === 2 && S.place) {
      S.place = null;
      c.say('Cancelled');
      return true;
    }
    if (e.button === 1 && editing()) {
      S.pan = { x: c.mouse.x, y: c.mouse.y };
      return true;
    }
    if (e.button !== 0) return false;
    const p = under();
    if (S.place) {
      use(p);
      return true;
    }
    if (!editing()) return false;

    if (S.tool === 'add' || S.tool === 'cut') {
      S.stroke = [p];
      return true;
    }

    if (S.tool === 'bld') {
      const b = bldAt(p);
      const q = b ? null : lotAt(p);
      const s = S.sel;
      if (b) {
        if (!s || s.lot || s.i !== b.i) S.sel = { i: b.i };
      } else if (q) {
        if (!s || !s.lot || s.lot.key !== q.key) S.sel = { lot: q };
      } else {
        place(p);
        return true;
      }
      if (S.sel !== s) {
        if (pensNow) {
          pensNow();
        }
      }
      S.drag = { bld: b || q, from: p, to: p };
      return true;
    }

    if ((S.tool === 'move' || S.tool === 'del') && bldAt(p)) {
      c.say('Use Buildings to change a building', 'yel');
      return true;
    }
    {
      const o = ownAt(p);
      if (o && S.tool === 'move') {
        S.drag = { own: o, from: p, to: p };
        return true;
      }
      if (o) {
        own(o);
        return true;
      }
      if (S.tool === 'lock') return true;
    }
    if (S.tool === 'move') {
      const i = campAt(p);
      if (i >= 0) {
        S.drag = { camp: i, from: p, to: p };
        return true;
      }
    }
    const g = gen();
    const q = g.un(p);
    const k = grabWall(g.raw, g.walls, q, S.mirror);
    if (!k) return true;
    if (S.tool === 'del') {
      c.ask({ k: 'map', add: { kind: 'shape', from: k.from, rings: [], one: k.one, free: k.free } });
      return true;
    }
    if (k.spin || (k.mx && k.my)) {
      c.say('This wall sits in the exact middle. Turn mirroring off to move it', 'yel');
      return true;
    }
    S.drag = { wall: k, from: p, to: p };
    return true;
  }

  function move() {
    if (S.pan) {
      const a = c.G(S.pan.x, S.pan.y);
      const b = under();
      c.pan(a.x - b.x, a.y - b.y);
      S.pan = { x: c.mouse.x, y: c.mouse.y };
      return;
    }
    if (!editing()) return;
    const p = under();
    if (S.stroke) {
      const l = S.stroke[S.stroke.length - 1];
      if (dist(l, p) > Math.max(45, S.w * .12) && S.stroke.length < 235) S.stroke.push(p);
    } else if (S.drag) {
      S.drag.to = p;
    } else if (S.tool === 'move' || S.tool === 'del' || S.tool === 'bld' || S.tool === 'lock') {
      S.hot = p;
    }
  }

  function shifted(k, d) {
    const g = gen();
    const a = g.un(d.from);
    const b = g.un(d.to);
    const dx = k.mx ? 0 : (b.x - a.x) / g.raw.reach.x;
    const dy = k.my ? 0 : (b.y - a.y) / g.raw.reach.y;
    return k.rings.map(r => ({ hole: r.hole, p: r.p.map(([u, v]) => [u + dx, v + dy]) }));
  }
  function up() {
    S.pan = null;
    if (S.stroke) {
      const line = S.stroke.map(share);
      const e = { kind: S.tool, on: S.tool === 'add' ? S.on : S.cut, line, w: S.w };
      if (!S.mirror) e.one = 1;
      if (S.tool === 'add' && S.on === 'wall' && S.free) e.free = 1;
      S.stroke = null;
      c.ask({ k: 'map', add: e });
    } else if (S.drag) {
      const d = S.drag;
      S.drag = null;
      if (dist(d.from, d.to) < 25) return;
      if (d.own) return own(d.own, d);
      const g = gen();
      if (d.bld) {
        const b = d.bld;
        const G0 = b.g || [1, 1];
        const q = g.un({ x: b.x + d.to.x - d.from.x, y: b.y + d.to.y - d.from.y });
        return change({ u: (q.x * G0[0]) / g.raw.reach.x, v: (q.y * G0[1]) / g.raw.reach.y });
      }
      if (d.wall) {
        return c.ask({
          k: 'map',
          add: { kind: 'shape', from: d.wall.from, rings: shifted(d.wall, d), one: d.wall.one, free: d.wall.free }
        });
      }

      const m = c.w.map.camps[d.camp];
      const orb = g.raw.orbits[m.orbit];
      // a drawn camp: its shape moves
      if (g.raw.draw) {
        const q = g.un({ x: m.x + d.to.x - d.from.x, y: m.y + d.to.y - d.from.y });
        const r1 = v => Math.round(v * 10) / 10;
        return c.ask({
          k: 'map',
          set: {
            shapes: doc().shapes.map(s =>
              s.id === orb.id ? { ...s, pts: [[r1(q.x * m.g[0]), r1(q.y * m.g[1]), 0, 0, 0, 0]] } : s
            )
          }
        });
      }

      const pins = g.raw.orbits.map(q => ({ type: q.type, id: q.id, u: q.u, v: q.v, line: q.line || '' }));
      if (orb.line === 'c') return c.say('The pit in the middle has to stay there', 'yel');
      const q = g.un({ x: m.x + d.to.x - d.from.x, y: m.y + d.to.y - d.from.y });
      const h = (g.raw.gap || 0) / 2;
      const r0 = g.raw.pinReach || g.raw.reach;
      const qx = Math.abs(q.x) <= h ? Math.sign(q.x) : q.x - Math.sign(q.x) * h;
      pins[m.orbit].u = (qx * m.g[0]) / r0.x;
      pins[m.orbit].v = (q.y * m.g[1]) / r0.y;
      c.ask({ k: 'map', set: { pins } });
    }
  }
  /* called while the ground is being painted, before the units */
  function paint(d) {
    const { circ, st, fill, g } = d;
    if (!c.on) return;
    const p = under();
    const ring = (a, close) => {
      g.beginPath();
      a.forEach((v, i) => {
        const q = P(v.x, v.y, 70);
        if (i) {
          g.lineTo(q[0], q[1]);
        } else {
          g.moveTo(q[0], q[1]);
        }
      });
      if (close) g.closePath();
    };

    if (S.place && c.mouse.in) {
      circ(p.x, p.y, 60, 28);
      st('yel', 3);
      circ(p.x, p.y, 14, 12);
      fill('yel');
    }
    if (!editing()) return;
    const one = !S.mirror;
    const G2 = copies(one);

    if (S.tool === 'add' || S.tool === 'cut') {
      const col = S.tool === 'cut' ? 'red' : 'yel';
      G2.forEach((s, i) => {
        if (S.stroke) {
          g.beginPath();
          S.stroke.concat(p).forEach((v, j) => {
            const t = twin(v, s);
            const q = P(t.x, t.y);
            if (j) {
              g.lineTo(q[0], q[1]);
            } else {
              g.moveTo(q[0], q[1]);
            }
          });
          const t0 = twin(S.stroke[0], s);
          const q0 = P(t0.x, t0.y);
          g.lineCap = g.lineJoin = 'round';
          g.strokeStyle =
            S.tool === 'cut'
              ? 'rgb(255 59 47/.35)'
              : S.on === 'wall'
                ? 'rgb(63 54 47/.75)'
                : S.on === 'brush'
                  ? 'rgb(27 74 40/.75)'
                  : 'rgb(44 148 170/.7)';
          g.lineWidth = Math.max(2, q0[2] * S.w * .9);
          g.stroke();
          g.lineCap = g.lineJoin = 'miter';
          g.lineCap = 'butt';
        }
        if (c.mouse.in || S.stroke) {
          const t = twin(p, s);
          circ(t.x, t.y, S.w / 2, 40);
          st(col, i ? 1.5 : 3, i ? [5, 5] : null);
        }
      });
      return;
    }

    if (S.tool === 'bld') {
      const col = S.warn ? 'red' : 'yel';
      const sel = S.sel;
      const d = S.drag;
      const B = bodies().B;

      if (d && d.bld && dist(d.from, d.to) >= 25) {
        const b = d.bld;
        const a = (b.p || lotP(b)).map(v => ({ x: v.x + d.to.x - d.from.x, y: v.y + d.to.y - d.from.y }));
        copies(!b.p || (B[b.i] && B[b.i].one)).forEach((s, i) => {
          ring(
            a.map(v => twin(v, s)),
            true
          );
          if (!i) fill('yel', .25);
          st('yel', i ? 1.5 : 3, i ? [5, 5] : null);
        });
        return;
      }

      if (sel && sel.lot) {
        ring(lotP(sel.lot), true);
        fill(col, .2);
        st(col, 3);
      } else if (sel) {
        for (const b of c.w.map.bld || []) {
          if (b.i === sel.i) {
            ring(b.p, true);
            fill(col, .2);
            st(col, 3);
          }
        }
      }

      if (!c.mouse.in) return;
      const h = bldAt(p) || lotAt(p);
      if (h) {
        if (!(sel && (h.p ? !sel.lot && h.i === sel.i : sel.lot && sel.lot.key === h.key))) {
          ring(h.p || lotP(h), true);
          st('yel', 1.5);
        }
        return;
      }
      const n = natural(S.kind);
      ring(corners(p.x, p.y, n.w, n.l, -Math.PI / 2), true);
      st('yel', 1.5, [5, 5]);
      return;
    }

    if (S.tool === 'lock' && doc().draw) {
      for (const s of doc().shapes) {
        if (s.k === 'block') {
          for (const a of ringsOf(s.id)) {
            ring(a, true);
            if (s.auto) {
              st('fg', 1.2, [4, 5]);
            } else {
              fill('yel', .16);
              st('yel', 2.5);
            }
          }
        }
      }
    }

    if (S.drag && S.drag.own) {
      const o = S.drag.own;
      const [dx, dy] = slid(o, S.drag);
      ringsOf(o.id, dx, dy).forEach(a => {
        if (a.length > 1) {
          ring(a, true);
          fill('yel', .25);
          st('yel', 3);
        } else {
          circ(a[0].x, a[0].y, o.r, 48);
          st('yel', 3);
        }
      });
      return;
    }

    if (c.mouse.in && !S.drag) {
      const o = ownAt(p);
      if (o) {
        const col = S.tool === 'del' ? 'red' : 'yel';
        ringsOf(o.id).forEach(a => {
          if (a.length > 1) {
            ring(a, true);
            fill(col, .2);
            st(col, 3);
          } else {
            circ(a[0].x, a[0].y, o.r, 48);
            st(col, 3);
          }
        });
        return;
      }
    }
    if (S.tool === 'lock') return;

    if (S.drag && S.drag.camp != null) {
      const m = c.w.map.camps[S.drag.camp];
      const t = { x: m.x + S.drag.to.x - S.drag.from.x, y: m.y + S.drag.to.y - S.drag.from.y };
      gen().raw.sym.forEach((s, i) => {
        const q = twin(t, s);
        circ(q.x, q.y, m.r, 48);
        st('yel', i ? 1.5 : 3, i ? [5, 5] : null);
      });
      return;
    }

    if (S.drag && S.drag.wall) {
      const r0 = gen().raw.reach;
      const rs = shifted(S.drag.wall, S.drag);
      copies(S.drag.wall.one).forEach((s, i) => {
        for (const r of rs) {
          ring(
            r.p.map(([u, v]) => gen().T({ x: u * r0.x * s[0], y: v * r0.y * s[1] })),
            true
          );
          if (!i) fill('yel', .25);
          st('yel', i ? 1.5 : 3, i ? [5, 5] : null);
        }
      });
      return;
    }

    if (!c.mouse.in) return;
    const i = S.tool === 'move' ? campAt(p) : -1;
    if (i >= 0) {
      const m = c.w.map.camps[i];
      circ(m.x, m.y, m.r, 48);
      st('yel', 3);
      return;
    }
    const w = !bldAt(p) && c.w.map.walls.find(q => inside(q, p));
    if (w) {
      ring(w, true);
      fill(S.tool === 'del' ? 'red' : 'yel', .2);
      st(S.tool === 'del' ? 'red' : 'yel', 3);
    }
  }

  return {
    S,
    draw,
    toggle,
    feel() {
      lone = true;
      rows = [];
      const out = feel();
      const first = rows;
      return {
        out,
        dial,
        sw,
        btn,
        grid,
        /* Cameron's effect sliders, opened at one champion */ effects(find) {
          S.fxFind = find;
          return effects();
        },
        /* a part of the page that is built again and again: forget the sliders it had before */ again() {
          rows = first.slice();
        },
        /* the same for a part with a name: its new sliders take the place of its old ones */ part(name, build) {
          const others = rows;
          rows = [];
          build();
          parts[name] = rows;
          rows = others;
        }
      };
    },
    widthOf,
    sync,
    down,
    move,
    up,
    paint,
    use,
    editing,
    get busy() {
      return !!(S.place || S.stroke || S.drag);
    },
    cancel() {
      if (S.place || S.stroke || S.drag) {
        S.place = S.stroke = S.drag = null;
        c.say('Cancelled');
        return true;
      }
      return false;
    },
    port() {
      if (!c.on || !c.can) return;
      S.place = S.place === 'port' ? null : 'port';
      c.say(S.place ? 'Click where you want to go. Esc cancels' : 'Cancelled', S.place ? 'yel' : '');
    },
    hit(n) {
      const t = c.w.t;
      if (t - meter.t > 4 || t < meter.t) meter = { last: 0, sum: 0, n: 0, t0: t, t };
      meter.last = n;
      meter.sum += n;
      meter.n++;
      meter.t = t;
    },
    close() {
      S.place = S.stroke = S.drag = null;
      if (S.tab === 'map') {
        S.tab = 'go';
        c.lens(false);
      }
    },
    get wide() {
      return S.open && c.on && S.tab === 'map';
    }
  };
};
