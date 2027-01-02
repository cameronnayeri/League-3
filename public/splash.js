/* The splash arts in the menu: the list on the right where you pick a champion, and the big view of one art.
   The pictures are assets/splash/<key>.jpg and <key>.small.jpg, made by people/Cameron/face/splash.py. A champion without them shows the portrait.
   On a window under 1200 wide the list is hidden, the faces in the left column do the picking (ui.css) */
(root => {
/* where the face is, from the top of the picture (0 to 1): a closed row shows that part */
const SPOT = { clobber: .22, snorkel: .27, drunk: .2, nue: .31, ike: .18, roamer: .27, smokey: .34, gimbal: .33, boulder: .19, tarot: .29, crow: .32, eon: .24 };
const SLICE = .2; // a closed row is about this much of the picture

const file = (k, small) => `assets/splash/${k}${small ? '.small' : ''}.jpg`;
const has = k => !!(root.TAGS && root.TAGS[file(k)]);
const make = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.textContent = h;
  if (t === 'button') e.type = 'button';
  return e;
};

let S = null, // { keys, name(k), face(k), pick(k) }
  rows = {},
  stuck = false,
  open = null, // whose art is shown big
  before = null;

function start(s) {
  S = s;
  const list = make('div', 'arts');
  for (const k of S.keys) {
    const row = (rows[k] = make('div', 'art'));
    const b = make('button', 'all');
    b.setAttribute('aria-label', S.name(k));
    b.onclick = () => (row.classList.contains('on') || stuck ? show(k) : S.pick(k));
    if (has(k)) {
      const i = make('img');
      i.alt = '';
      i.loading = 'lazy';
      i.draggable = false;
      i.src = at(file(k, 1));
      const p = ((SPOT[k] ?? .3) - SLICE / 2) / (1 - SLICE);
      i.style.objectPosition = `50% ${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`;
      b.append(i);
    } else {
      const back = S.face(k);
      back.classList.add('back');
      b.append(back, S.face(k));
    }
    b.append(make('b', '', S.name(k)));
    row.append(b);
    if (has(k)) {
      const see = make('button', 'btn see', 'Full art');
      see.onclick = () => show(k);
      row.append(see);
    }
    list.append(row);
  }
  $('splash').append(make('h2', 'ph', 'Pick your champion'), list);

  /* the version and the chat button sit at the bottom right: the list ends above them */
  const patch = document.querySelector('#menu>.patch');
  const foot = () => {
    const r = patch.getBoundingClientRect();
    if (innerWidth >= 1200) $('splash').style.bottom = (r.height ? Math.round(innerHeight - r.top) + 40 : 56) + 'px';
  };
  new ResizeObserver(foot).observe(patch);
  addEventListener('resize', foot);

  const v = $('artview');
  v.onclick = e => {
    if (!e.target.closest('button')) close();
  };
  $('artprev').onclick = () => step(-1);
  $('artnext').onclick = () => step(1);
  $('artx').onclick = close;
  /* while an art is big the keys belong to it, not to the menu behind */
  addEventListener('keydown', e => {
    if (!open) return;
    if (v.offsetParent === null && !v.offsetWidth) return close(); // a match started and took the menu away
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab') return e.stopImmediatePropagation();
    else if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}

/* who is picked, and whether that can change now. In a running match a click only shows the art */
function set(k, fixed) {
  stuck = fixed;
  const fresh = rows[k] && !rows[k].classList.contains('on');
  for (const q in rows) {
    rows[q].classList.toggle('on', q === k);
    rows[q].firstChild.setAttribute('aria-pressed', q === k);
  }
  if (fresh) setTimeout(() => rows[k].scrollIntoView({ block: 'nearest' }), 220); // only on a very low window does the list scroll
}

const seen = () => S.keys.filter(has);

function show(k) {
  if (!has(k)) return;
  if (!open) before = document.activeElement;
  open = k;
  const l = seen();
  $('artname').textContent = S.name(k);
  $('artof').textContent = `${l.indexOf(k) + 1} of ${l.length}`;
  const i = $('artpic');
  i.alt = `Splash art of ${S.name(k)}`;
  i.style.backgroundImage = `url(${at(file(k, 1))})`; // the small one is there already, until the full one has loaded
  i.removeAttribute('src');
  i.src = at(file(k));
  const fresh = $('artview').hidden;
  $('artview').hidden = false;
  if (fresh) $('artx').focus({ preventScroll: true });
}

function step(d) {
  const l = seen();
  show(l[(l.indexOf(open) + d + l.length) % l.length]);
}

function close() {
  open = null;
  $('artview').hidden = true;
  if (before && before.isConnected) before.focus({ preventScroll: true });
  before = null;
}

const $ = id => document.getElementById(id);
root.Splash = { start, set, show, close, has };
})(window);
