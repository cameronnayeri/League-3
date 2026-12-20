'use strict';
/* The effects page, /?effects, from Workshop in the menu. The real game with one champion and one dummy, repeating one ability.
   Nothing is drawn here: it presses the keys and holds the camera, so what you see is exactly what a match shows.
   c is what game.js lends it: w, me, ask, look(x, y, distance) and speed(n). Call step() every picture. */
window.Show = c => {
  const { el } = c;
  const S = { key: c.me.key, what: 'q', far: .5, rate: 1 };
  const MOVES = [['a', 'Attack'], ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['all', 'One after another']];
  const LONG = { a: 2.4, q: 1.9, w: 2.2, e: 2.2, r: 4.6 }; // seconds before it starts over
  const street = { x: c.w.map.pad0.x + 620, y: 0 }; // the open square in front of the fountain
  let dummy = null, start = 0, done = 0, turn = 0, now = 'q';

  for (const a of ['waves', 'jungle', 'towers']) c.ask({ k: 'pt', a, v: false });
  c.ask({ k: 'pt', a: 'fog', v: true });

  const put = (u, x, y) => { u.x = u.px = x; u.y = u.py = y; };
  function ready() {
    const me = c.me;
    if (dummy) c.w.leave(dummy);
    c.ask({ k: 'pt', a: 'level', n: 18 });
    c.ask({ k: 'pt', a: 'god', v: true });
    for (let i = 0; i < 18; i++) for (const k of 'rqwe') if (c.w.canRank(me, k)) { me.pts--; me.rank[k]++; }
    dummy = c.w.hack.dummy(street.x + 300, street.y, me.key === 'eon' ? 'clobber' : 'eon');
    again();
  }
  const apart = () => c.me.key === 'clobber' ? (now === 'e' ? 300 : 165) : 330;
  function again() {
    const me = c.me;
    const order = ['a', 'q', 'w', 'e', 'r'];
    now = S.what === 'all' ? order[turn++ % order.length] : S.what;
    put(me, street.x, street.y);
    put(dummy, street.x + apart(), street.y);
    dummy.post = { x: dummy.x, y: dummy.y };
    dummy.max = dummy.hp = 5000;
    Object.assign(dummy, { knock: null, stun: 0, up: 0, slow: 0, burn: null, marks: null, wetT: 0, dead: false });
    Object.assign(me, { order: null, path: null, dash: null, cast: null, wind: null, sbuf: null, fx: 1, fy: 0, st: 0, stT: 0, qT: 0, qG: 0, rG: 0, inv: 0, atk: 0 });
    for (const k of 'qwer') me.cd[k] = 0;
    c.w.zones.length = c.w.shots.length = 0;
    start = c.w.t;
    done = 0;
  }
  const press = k => c.w.send('me', { k, x: dummy.x, y: dummy.y });
  /* what to press and when, in seconds after it starts */
  function plan() {
    const key = c.me.key;
    if (now === 'a') return [[.3, () => c.w.send('me', { k: 'attack', id: dummy.id })]];
    if (key === 'clobber' && now === 'r') return [[.3, () => { dummy.stun = 2; press('r'); }]];
    if (key === 'clobber' && now === 'q') return [[.3, () => press('q')], [1.4, () => press('q')], [2.5, () => press('q')]];
    if (key === 'snorkel' && now === 'q') return [[.3, () => press('q')], [1, () => press('q')]];
    if (key === 'snorkel' && now === 'r') return [[.3, () => press('r')], [1.3, () => press('r')], [2.3, () => press('r')]];
    if (key === 'smokey' && now === 'w') return [[.3, () => press('w')], [1.5, () => press('q')]]; // oil, then lit
    return [[.3, () => press(now)]];
  }
  const lasts = () => c.me.key === 'clobber' && now === 'q' ? 3.6 : c.me.key === 'smokey' && now === 'w' ? 4.4 : LONG[now];

  /* ---------- the panel ---------- */
  const box = el('div', 'pn');
  box.id = 'show';
  const seg = (list, get, set, cls = 'seg') => {
    const row = el('div', cls);
    const paint = () => { for (const b of row.children) b.classList.toggle('on', b.value === String(get())); };
    for (const [v, name] of list) {
      const b = el('button', '');
      b.value = v;
      if (cls === 'faces') { const i = el('i', 'face'); i.style.backgroundImage = `url(assets/face/${v}.jpg)`; b.append(i); }
      b.append(name);
      b.onclick = () => { b.blur(); set(v); paint(); };
      row.append(b);
    }
    paint();
    return row;
  };
  const top = el('h2', 'ph', 'Effects');
  const back = el('a', 'x', 'Back to the menu');
  back.href = '/#bathhouse';
  top.append(back);
  const body = el('div', 'in');
  body.append(
    seg(Moba.ROSTER.map(k => [k, Moba.CHAMPS[k].name]), () => S.key, k => { S.key = k; c.ask({ k: 'pt', a: 'champ', key: k }); ready(); }, 'faces'),
    el('h3', '', 'Move'), seg(MOVES, () => S.what, v => { S.what = v; turn = 0; again(); }),
    el('h3', '', 'Speed'), seg([[.1, '1/10'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']], () => S.rate, v => { S.rate = v; c.speed(v); }),
    el('h3', '', 'Camera'), seg([[.32, 'Close'], [.5, 'Near'], [1, 'As in a match']], () => S.far, v => { S.far = v; }));
  box.append(top, body);
  document.body.append(box);
  ready();

  return { step() {
    const t = c.w.t - start, list = plan();
    while (done < list.length && t >= list[done][0]) list[done++][1]();
    if (t > lasts()) again();
    c.look(street.x + 130 * Math.max(.6, S.far), street.y, S.far);
  } };
};
