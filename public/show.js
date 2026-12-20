'use strict';
/* The effects page, /?effects, from Workshop in the menu. The real game with one champion and one dummy, repeating one ability,
   or played by hand: a click on the ground or a key takes over,
   and next to it everything about how hits feel (feel() in panel.js, numbers in juice.js).
   Nothing is drawn here: it presses the keys and holds the camera, so what you see is exactly what a match shows.
   c is what game.js lends it: w, me, ask, feel(), spot() where the champion is, look(x, y, distance, ...) and speed(n). Call step() every picture. */
window.Show = c => {
  const { el } = c;
  const S = { key: c.me.key, what: 'q', far: 1, rate: 1, play: true };
  const MOVES = [['run', 'Run'], ['a', 'Attack'], ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['all', 'All']];
  const LONG = { run: 4.4, a: 2.4, q: 1.9, w: 2.2, e: 2.2, r: 4.6 }; // seconds before it starts over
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
    c.ask({ k: 'pt', a: 'free', v: S.play });
    dummy = c.w.hack.dummy(street.x + 300, street.y, me.key === 'eon' ? 'clobber' : 'eon');
    again();
  }
  const apart = () => c.me.key === 'clobber' ? (now === 'e' ? 300 : 165) : 330;
  function again() {
    const me = c.me;
    const order = ['a', 'q', 'w', 'e', 'r'];
    now = S.what === 'all' ? order[turn++ % order.length] : S.what;
    put(me, street.x - (now === 'run' ? 380 : 0), street.y);
    put(dummy, street.x + apart(), street.y + (now === 'run' ? 420 : 0));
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
  /* by hand, or back to repeating. Cooldowns are nearly gone while playing by hand */
  function hand(v) {
    if (S.play === v) return;
    S.play = v;
    c.ask({ k: 'pt', a: 'free', v });
    if (!v) again();
    for (const f of paints) f();
  }
  function pick(v) {
    if (S.play) return v === 'a' ? c.w.send('me', { k: 'attack', id: dummy.id }) : press(v); // once, at the dummy
    S.what = v;
    turn = 0;
    again();
  }
  /* what to press and when, in seconds after it starts */
  function plan() {
    const key = c.me.key;
    const go = x => () => c.w.send('me', { k: 'move', x: street.x + x, y: street.y });
    if (now === 'run') return [[.1, go(480)], [2.2, go(-380)]];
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
  const paints = [];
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
    paints.push(paint);
    return row;
  };
  const top = el('h2', 'ph', 'Effects');
  const back = el('a', 'x', 'Back to the menu');
  back.href = '/#bathhouse';
  top.append(back);
  const body = el('div', 'in');
  /* ---------- the layers of an effect, from fx.js ---------- */
  const kit = c.feel();
  const layers = el('div', 'layers');
  const PARTS = { eon: [['shot', 'Q flies'], ['eon_q_release', 'Q leaves'], ['eon_q_hit', 'Q hits'], ['eon_e_left', 'E leaves'], ['eon_e_arrive', 'E lands']] };
  const E = { part: 'shot', open: '' };
  const fileOf = () => E.part === 'shot' ? Juice.P.q : Juice.lookOf(E.part);
  function picture(name) {
    const row = el('div', 'mypic'), img = el('img'), file = el('input'), put = kit.btn('Use my picture', () => file.click()), drop = kit.btn('Put back', () => Effects.picture(name).then(paint));
    img.alt = '';
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;
    const paint = () => { img.src = Effects.pics.show(name); drop.hidden = !Effects.pics.has(name); };
    file.onchange = async () => {
      if (!file.files[0]) return;
      try { put.textContent = await Effects.picture(name, file.files[0]) ? 'Use my picture' : 'Shown, but too big to keep'; } catch { put.textContent = 'That did not work. Try another'; }
      file.value = '';
      paint();
    };
    paint();
    row.append(img, put, drop, file);
    return row;
  }
  function drawLayers() {
    kit.again();
    layers.replaceChildren(el('h3', '', 'Layers of the effect'));
    if (!PARTS[c.me.key]) return layers.append(el('p', 'mut', 'Only for Eon so far. The others have effects made in code.'));
    layers.append(seg(PARTS[c.me.key], () => E.part, v => { E.part = v; E.open = ''; drawLayers(); }));
    const file = fileOf(), list = Effects.layers(file), T = Effects.tune;
    if (!list.length) return setTimeout(drawLayers, 500); // still loading
    for (const l of [{ name: 'Everything', pics: [], id: file }, ...list.map(l => ({ ...l, id: `${file}/${l.name}` }))]) {
      const row = el('div', 'layer'), more = kit.btn(E.open === l.id ? 'Close' : 'Change', () => { E.open = E.open === l.id ? '' : l.id; drawLayers(); });
      row.append(kit.sw(l.name, () => T.get(l.id, 'on'), v => T.set(l.id, 'on', v ? 1 : 0)), more);
      layers.append(row);
      if (E.open !== l.id) continue;
      const box = el('div', 'deep');
      for (const [k, n, min, max] of Effects.DIALS) box.append(kit.dial(n, min, max, 1, '%', () => T.get(l.id, k), v => T.set(l.id, k, Math.round(v)), () => T.was(l.id, k)));
      for (const name of new Set(l.pics.map(Effects.pics.base))) box.append(picture(name));
      layers.append(box);
    }
  }

  const how = el('p', 'mut');
  paints.push(() => { how.textContent = S.play ? 'Right click or tap the ground to move, right click the dummy to attack. Q, W, E and R aim at your mouse, the buttons below cast once at the dummy.' : 'The move you pick repeats. Click or tap the ground, or press a key, to take over.'; });
  const moves = seg(MOVES, () => S.play ? '' : S.what, pick);
  paints.push(() => { for (const b of moves.children) b.hidden = S.play && (b.value === 'run' || b.value === 'all'); }); // those two only make sense on repeat
  body.append(
    seg(Moba.ROSTER.map(k => [k, Moba.CHAMPS[k].name]), () => S.key, k => { S.key = k; c.ask({ k: 'pt', a: 'champ', key: k }); ready(); drawLayers(); }, 'faces'),
    seg([[true, 'You play'], [false, 'On repeat']], () => S.play, hand),
    how,
    el('h3', '', 'Move'), moves,
    el('h3', '', 'Speed'), seg([[.1, '1/10'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']], () => S.rate, v => { S.rate = v; c.speed(v); }),
    el('h3', '', 'Camera'), seg([[1, 'As in a match'], [.7, 'Closer'], [.4, 'Close up']], () => S.far, v => { S.far = v; }),
    layers,
    ...kit.out);
  box.append(top, body);
  document.body.append(box);
  for (const f of paints) f();
  ready();
  drawLayers();
  for (const b of kit.out.flatMap(q => [...(q.children || [])])) b.addEventListener('click', () => { if (E.part === 'shot' || /^eon_q/.test(E.part)) setTimeout(drawLayers, 0); }); // another Q look has other layers

  return { take() { hand(true); }, step() {
    const r = box.getBoundingClientRect(), wide = innerWidth > 700, left = wide ? r.right : 0, low = wide ? 0 : innerHeight - r.top;
    if (S.play) {
      if (dummy.hp < 1500) dummy.hp = dummy.max;
      const [x, y] = c.spot();
      return c.look(x, y + 60, S.far, left, low);
    }
    const t = c.w.t - start, list = plan();
    while (done < list.length && t >= list[done][0]) list[done++][1]();
    if (t > lasts()) again();
    c.look(street.x + (now === 'run' ? 50 : apart() / 2), street.y + 60, S.far, left, low);
  }, zoom(by) { S.far = Math.min(1.6, Math.max(.3, S.far * by)); } };
};
