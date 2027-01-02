/* The client: draws what the engine lets this team see, and turns mouse and keys into commands. */
(() => {
const { World, CHAMPS, ITEMS, TICK, xpFor, clamp, dist } = Moba;
const PF = window.Perf; // where the time goes, perf.js

const $ = id => document.getElementById(id);

const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.textContent = h;
  return e;
};

const cv = $('view');
const top2 = cv.getContext('2d');
let g = top2;
const mini = $('map');
const mg = mini.getContext('2d');

const C = { fg: '#f4f4f4', mut: '#9a9a9a', blu: '#3b5bff', red: '#ff3b2f', yel: '#ffd60a', grn: '#35c463', street: '#7b8098', alley: '#565b72', square: '#7f849c', base: '#8c91aa', rail: '#6f6a70', wall: '#272a3a', smog: '#9aa2d0' };
Load.step('setup', 'Setting up the 3D picture');
const W3 = PF.span('Setting up 3D', () => World3D($('world')));
const pen = W3 && W3.pen; // the 3D picture, and the pen for marks on its ground

/* ---------- small pictures ---------- */
// assets/face/<champion>.jpg
document.documentElement.classList.add('game');

// the splash arts have the face lower down: where the wide pictures in the menu look, in % from the top
const FACE_AT = { clobber: 72, snorkel: 60, drunk: 45, ike: 50, smokey: 62, roamer: 85, nue: 25, gimbal: 50, boulder: 30, tarot: 60, crow: 75, eon: 62 };

const face = k => {
  const i = el('i', 'face');
  if (FACE_AT[k]) i.style.setProperty('--at', FACE_AT[k] + '%');
  i.style.backgroundImage = `url(${at(`assets/face/${k}.jpg`)})`;
  return i;
};

// assets/item/<item>.svg
const itemPic = k => {
  const i = el('i', 'ii');
  i.style.backgroundImage = `url(${at(`assets/item/${k}.svg`)})`;
  return i;
};

const kindOf = Items.mainOf; // an item's color comes from the first thing it gives

/* ---------- saved choices ---------- */
let o = {
  chromas: {}, // Rook's picked weapon and coat (chromas.js), by number
  champ: Moba.ROSTER[0],
  spells: ['blink', 'rush'],
  map: 'city',
  custom: null,
  vol: 50,
  sens: 100,
  range: false,
  circles: false,
  hold: true,
  fps: true,
  shade: '',
  bars: 'framed', // the look of the health bars (hpbars.js)
  click: 'ring', // the mark where you clicked to walk (clicks.js)
  cursor: 'dot', // the cursor (clicks.js)
  follow: false,
  rook2: 1, // what is saved knows Rook's new numbers, see load()
  keys: {}, // the keys you changed under Controls (keys.js)
  tune: {}
};

/* the weapon and coat somebody picked for a champion, or 0 */
const worn = k => Chromas.clean(k, o.chromas[k]);

const load = d => {
  if (d && typeof d === 'object') {
    o = { ...o, ...d };
    delete o.gold;
    if (!Moba.ROSTER.includes(o.champ)) o.champ = Moba.ROSTER[0];
    o.spells = Moba.pickSpells(o.spells);
    if (d.only && !d.keys) o.keys = { c: d.only }; // the one key that could be changed before keys.js
    delete o.only;
    if (!o.chromas || typeof o.chromas !== 'object') o.chromas = {};
    if (!d.rook2) delete o.chromas.crow; // saved before Rook started with her revolver and the shawl, when the numbers meant something else
    if (!MAPS[o.map] && !(o.map === 'mine' && o.custom) && !String(o.map).startsWith('saved:')) {
      o.map = 'city';
    }
  }
};

try {
  load(JSON.parse((localStorage.mobaTwo || 'null').replace(/\bservo\b/g, 'gimbal'))); // Gimbal was called Servo until 2026-12-31: his pick and his numbers stay
} catch {}
Keys.load(o.keys);
if (o.custom) {
  o.custom = Moba.cleanMap(o.custom);
  if (!o.custom && o.map === 'mine') o.map = 'city';
}
if (!o.tune || typeof o.tune !== 'object') o.tune = {};

Looks.set(o.shade);
/* the look of the whole picture (looks.js), only for you: a list left of the small map, the same choices are in Settings */
const pickLook = k => {
  o.shade = k;
  Looks.set(k);
  save();
  lookList();
};
const lookName = () => (Looks.key ? Looks.LOOKS[Looks.key].name : 'Normal');
/* how houses in front of you get out of the way (houses.js), only for you */
const setHouses = k => {
  Houses.set(k);
  W3.keep();
  say(`Houses in front of you: ${Houses.MODES[Houses.key].name}`);
};
/* the next look in the list, or the one before, round and round */
const stepLook = by => {
  const all = ['', ...Object.keys(Looks.LOOKS)];
  pickLook(all[(all.indexOf(Looks.key) + by + all.length) % all.length]);
  say(`Look: ${lookName()}`);
};
function lookList() {
  const all = [['', { name: 'Normal', about: 'The game as it is made' }], ...Object.entries(Looks.LOOKS)];
  const make = done =>
    all.map(([k, L]) => {
      const b = el('button', Looks.key === k ? 'on' : '', L.name);
      b.title = L.about;
      b.onclick = () => {
        b.blur();
        pickLook(k);
        done();
      };
      return b;
    });
  const shut = v => {
    $('lookl').hidden = v;
    $('lookb').setAttribute('aria-expanded', !v);
  };
  $('shades').replaceChildren(...all.map(([k, L]) => new Option(L.name, k, false, Looks.key === k)));
  $('shades').onchange = e => pickLook(e.target.value);
  $('shadenote').textContent = `${Looks.key ? Looks.LOOKS[Looks.key].about : 'The game as it is made'}. Changes the picture of a match, only for you. In a match the same list is left of the map, and ${Keys.name('k')} goes to the next one.`;
  $('lookl').replaceChildren(...make(() => shut(true)));
  $('lookn').textContent = lookName();
  $('lookb').onclick = () => {
    $('lookb').blur();
    shut(!$('lookl').hidden);
  };
}
const save = () => {
  try {
    localStorage.mobaTwo = JSON.stringify(o);
  } catch {}
};

/* maps saved in the map editor: localStorage['moba-maps'] = [{ id, name, doc, at }], newest first. o.map is 'saved:' +
   id for one of them */
const savedMaps = () => {
  try {
    const a = JSON.parse(localStorage['moba-maps'] || '[]');
    return Array.isArray(a) ? a.filter(q => q && q.id && q.doc) : [];
  } catch {
    return [];
  }
};

const savedDoc = key => {
  const q = key && key.startsWith('saved:') && savedMaps().find(q => 'saved:' + q.id === key);
  return q ? Moba.cleanMap(q.doc) : null;
};

const mapList = () => [
  ['city', 'City'],
  ...(MAPS.drawn ? [['drawn', 'Drawn example']] : []),
  ...(MAPS.train ? [['train', 'Train map']] : []),
  ...(MAPS.coast ? [['coast', 'Coast']] : []),
  ['lane', 'One lane'],
  ...(o.custom ? [['mine', 'Edited map']] : []),
  ...savedMaps().map(q => ['saved:' + q.id, q.name || 'Saved map'])
];

// a map sent from the map maker or the map editor in another tab (a drawn map is taken as it is)
addEventListener('storage', e => {
  if (e.key === 'moba-maps' && mode === 'menu') return build();
  if (e.key !== 'mobaTwo') return;
  try {
    const d = JSON.parse(e.newValue || 'null');
    const m = d && d.custom && Moba.cleanMap(d.custom.draw ? d.custom : { ...MAPS.city, ...d.custom });
    if (!m || JSON.stringify(m) === JSON.stringify(o.custom)) return;
    o.custom = m;
    o.map = 'mine';
    if (mode === 'menu') build();
  } catch {}
});

Snd.vol = o.vol;

/* ---------- camera, same lens as the trainers ---------- */
const D0 = 2250,
  NEAR = .42;
let PS = Math.sin((56 * Math.PI) / 180);
let PC = Math.cos((56 * Math.PI) / 180);
let ZT = D0;
let zAt = null;
let DD = D0;
let VW = 1;
let VH = 1;
let F = 1;
let cam = { x: 0, y: 0 };
let locked = false;
let centering = false;

function size() {
  VW = innerWidth;
  VH = innerHeight;
  const d = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(5e6 / (VW * VH))));
  cv.width = VW * d;
  cv.height = VH * d;
  top2.setTransform(d, 0, 0, d, 0, 0);
  if (W3) W3.quality(o.pic || 'auto');
  F = Math.max(Math.min(VH / 2 / Math.tan(Math.PI / 9), (VW / 2912) * D0), VH * .95);
}

addEventListener('resize', size);

const P = (x, y, z = 0) => {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const q = F / Math.max(350, dy * PC + DD - z * PS);
  return [VW / 2 + dx * q, VH / 2 - (dy * PS + z * PC) * q, q];
};

const near = () => clamp(D0 / DD, .3, 1); // how small bars and letters get when the camera is far away

const G = (sx, sy) => {
  const v = (VH / 2 - sy) / F;
  const dy = clamp((v * DD) / Math.max(.05, PS - v * PC), (-4000 * DD) / D0, (4000 * DD) / D0);
  return { x: cam.x + ((sx - VW / 2) / F) * (dy * PC + DD), y: cam.y + dy };
};

/* ---------- match ---------- */
let w = null;
let me = null;
let art = null;
let mode = 'menu';
let view = { units: [], shots: [], zones: [] };
let fx = [];
let marks = [];
let acc = 0;
let al = 0;
let news = [];
let hover = null;
let mouse = { x: 0, y: 0, in: false };
let rmb = false;
let rmbT = 0;
let aim = false;
let shake = 0;
let flash = {};
let fogA = null;
let fogT = null;
let fogN = -1;
let fogV = null;
let fogC = null;
let fogI = null;
let recallS = null;
let shopOpen = false;
let net = null,
  wire = null,
  room = null,
  joinNote = ''; // playing on a server

const settings = () =>
  o.map === 'mine'
    ? o.custom
    : String(o.map).startsWith('saved:')
      ? savedDoc(o.map) || Moba.cleanMap(MAPS.city)
      : Moba.cleanMap(MAPS[o.map]);

const items = () => (w ? w.num.ITEMS : ITEMS);
const icon = id => (ICONS[id] ? `url(${ICONS[id]})` : ''); // some abilities have no picture yet
let rate = 1,
  paused = false,
  skip = 0,
  jam = false,
  panel = null;

function begin() {
  if (room) {
    if (room.host === room.you) wire.send({ k: 'start' });
    return;
  }
  if (document.activeElement) document.activeElement.blur();
  Snd.wake();
  net = null;
  rate = 1;
  paused = false;
  skip = 0;
  try {
    w = PF.span('Making the match', () => World(settings()));
    w.setAll(o.tune);
    jam = !w.joined();
  } catch (e) {
    $('mapnote').textContent = 'That map could not be loaded. Pick another one.';
    return;
  }

  me = w.join('me', 0, o.champ, { name: 'You', spells: o.spells, chroma: worn(o.champ) });
  ready();
  tell('Minions in 5 seconds. Spend your gold, then head to a lane');
  say(shopHint());
  play();
}

function ground() {
  art = PF.span('Drawing the small map', () => mapArt(w.map));
  if (W3) {
    W3.map(w.map);
    backed = false;
  }
  const n = w.map.nav;
  fogN = -1;
  if (fogC && fogA && fogA.length === n.W * n.H && fogC.width === n.W) return;
  fogA = new Float32Array(n.W * n.H).fill(1);
  fogT = new Float32Array(n.W * n.H).fill(1);
  fogV = W3 && W3.fog(n);
  fogC = document.createElement('canvas');
  fogC.width = n.W;
  fogC.height = n.H;
  fogI = fogC.getContext('2d').createImageData(n.W, n.H);
}

function ready() {
  Tips.num = w.num;
  DD = ZT = D0;
  tilt();
  panel.close();
  target.clear();
  death.clear();
  fogA = null;
  ground();
  if (W3) W3.reset();

  $('ttl').textContent = $('sub').textContent = '';
  recap.set(null);
  $('row').dataset.k = '';
  home0 = null;
  scores(false);
  fx = [];
  marks = [];
  news = [];
  $('news').replaceChildren();
  delete $('news').dataset.t;
  Pings.clear();
  pinging = null;
  acc = 0;
  toMe();
  shop(false);
  if (innerWidth < 900) panel.S.open = false;
  panel.draw();
  bar();
  size();
}

/* asking for a change: alone it happens here, online the server decides and tells everyone */
function ask(m) {
  if (m.k === 'pt' && m.a === 'champ') m = { ...m, c: worn(m.key) };
  if (m.k === 'pt' && m.a === 'chroma' && me) {
    o.chromas = { ...o.chromas, [me.key]: m.n };
    save();
    if (net) wire.hello.chroma = m.n;
  }
  if (net) {
    wire.send(m);
    if (m.k === 'pt' && m.a === 'champ') {
      o.champ = m.key;
      save();
      wire.hello.champ = m.key;
      wire.hello.chroma = m.c;
    }
    if (m.k === 'pt' && m.a === 'spells') {
      o.spells = [m.d, m.f];
      save();
      wire.hello.spells = o.spells;
    }
    if (m.k === 'pt' && m.a === 'port' && me) {
      me.order = null;
      me.path = null;
    }
    return;
  }
  if (!w || !me) return;

  if (m.k === 'pt') {
    if (m.a === 'champ') {
      me = w.swap(me, m.key, 0, m.c);
      if (!CHAMPS[m.key].dev) o.champ = m.key;
      save();
      $('row').dataset.k = '';
    } else {
      if (m.a === 'spells') {
        o.spells = [m.d, m.f];
        save();
      }
      const e = w.tool(me, m);
      if (e) {
        say(e, 'red');
        Snd.play('no');
      }
      if (paused) w.flush().forEach(react);
      if (m.a === 'port') toMe();
    }
    bar();
  } else if (m.k === 'clock') {
    if (m.reset) return begin();
    if (m.rate) rate = m.rate;
    if (typeof m.paused === 'boolean') paused = m.paused;
    if (m.skip) skip += m.skip * 60;
  } else if (m.k === 'tune') {
    if (m.all) {
      w.setAll(m.all);
    } else {
      for (const id in m.set) w.set(id, m.set[id]);
    }
    o.tune = { ...w.tuned };
    save();
    bar();
    if (shopOpen) shop(true);
  } else if (m.k === 'map') {
    const q = w.mapOp(m);
    if (q.err) {
      say(q.err, 'red');
      Snd.play('no');
    } else {
      ground();
      jam = !w.joined();
      o.custom = w.doc;
      o.map = 'mine';
      save();
    }
  }
  panel.sync();
}

/* the camera goes to you once and then stays free, or keeps following if you chose that with Y. It stays on you for a
   moment, because online the new spot can come just after the news */
let show = null; // the effects page, show.js
const muffle = k => Snd.muffle(k);

let seekT = 0;

function toMe() {
  cam = { x: me.x, y: me.y };
  seekT = .25;
  if (!panel.wide) locked = !!o.follow;
}

/* the wheel zooms like League: in toward your champion, never further out than normal in play. Closer in, the camera
   tips down a little */
function tilt() {
  const k = clamp((D0 - DD) / (D0 * (1 - NEAR)), 0, 1);
  const a = ((56 - 10 * k * (2 - k)) * Math.PI) / 180;
  PS = Math.sin(a);
  PC = Math.cos(a);
}

function lens(far) {
  if (far) {
    locked = false;
    seekT = 0;
    if (ZT <= D0) DD = ZT = D0 * 2;
  } else if (ZT > D0) {
    DD = ZT = D0;
    if (me) toMe();
  }
}

function whole() {
  const b = w.map.box;
  locked = false;
  const L = panel.widthOf();
  DD = ZT = clamp(Math.max(((b.x1 - b.x0) * F) / ((VW - L) * .9), ((b.y1 - b.y0) * PS * F) / (VH * .66)), D0, D0 * 7);
  cam = { x: (b.x0 + b.x1) / 2 - ((L / 2) * DD) / F, y: (b.y0 + b.y1) / 2 - (VH * .06 * DD) / F };
}

function play() {
  mode = 'play';
  where();
  $('menu').hidden = true;
  $('hud').hidden = false;
  last = 0;
  clearTimeout(lostT);
  hold();
  /* another map than the one that stands there: the loading screen comes back until its city is made, see arrive() */
  if (W3 && came && Works.busy) {
    came = false;
    shown = 0;
    had = null;
    movedAt = performance.now();
    W3.R.dry = true;
    Load.show(room ? (room.arena ? 'Testing arena' : 'Match') : 'Practice', room && room.arena ? 'tool' : 'slate');
    Load.step('place', 'Building the city');
  }
}

function menu() {
  mode = 'menu';
  pingStop();
  letGo();
  rmb = false;
  $('menu').hidden = false;
  $('hud').hidden = true;
  scores(false);
  $('resume').hidden = !w || !!w.over;
  tab('play');
  cursor('n');
  build();
}

const tab = t => {
  $('menu').dataset.tab = t;
  for (const b of $('tabs').children) {
    b.classList.toggle('on', b.dataset.t === t);
    b.setAttribute('aria-pressed', b.dataset.t === t);
  }
  $('side').scrollTop = 0;
};

for (const b of $('tabs').children) b.onclick = () => tab(b.dataset.t);

const say = (t, c) => {
  $('msg').textContent = t;
  $('msg').style.color = c ? `var(--${c})` : '';
};
const tell = (t, c = '') => news.push({ t, c, left: 2.6 });

/* the little map */
function mapArt(m) {
  const a = {};

  const c = document.createElement('canvas');
  const bw = m.box.x1 - m.box.x0;
  const bh = m.box.y1 - m.box.y0;
  const s = Math.min(620 / bw, 440 / bh);
  const W = (c.width = Math.round(bw * s + 20));
  const H = (c.height = Math.round(bh * s + 20));
  const k = c.getContext('2d');
  mini.width = W;
  mini.height = H;
  mini.parentElement.style.setProperty('--a', W / H);
  const cx = (m.box.x0 + m.box.x1) / 2;
  const cy = (m.box.y0 + m.box.y1) / 2;
  a.T = (x, y) => [W / 2 + (x - cx) * s, H / 2 - (y - cy) * s];
  a.U = (x, y) => ({ x: (x - W / 2) / s + cx, y: cy - (y - H / 2) / s });
  a.s = s;

  const draw = (ps, f, st) => {
    k.beginPath();
    for (const p of ps) {
      p.forEach((v, i) => {
        const [x, y] = a.T(v.x, v.y);
        if (i) {
          k.lineTo(x, y);
        } else {
          k.moveTo(x, y);
        }
      });
      k.closePath();
    }
    k.fillStyle = f;
    k.fill('evenodd');
    if (st) {
      k.strokeStyle = st;
      k.lineWidth = 1.5;
      k.stroke();
    }
  };

  draw(m.ground, C.street, '#fff');
  draw(m.bases, C.base);
  draw(m.jungle, C.alley);
  draw(m.clear, C.square);
  draw(m.river, C.rail);
  draw(m.walls, C.wall);
  draw(m.brush, C.smog);
  for (const g of m.gates || []) {
    k.beginPath();
    k.moveTo(...a.T(g.a.x, g.a.y));
    k.lineTo(...a.T(g.b.x, g.b.y));
    k.strokeStyle = hue(g.team ? 'red' : 'blu');
    k.lineWidth = 3;
    k.stroke();
  }
  for (const v of m.vents || []) {
    const [x, y] = a.T(v.x, v.y);
    k.beginPath();
    k.arc(x, y, v.r * s, 0, 7);
    k.strokeStyle = C.smog;
    k.lineWidth = 1.5;
    k.setLineDash([3, 3]);
    k.stroke();
    k.setLineDash([]);
  }
  a.mini = c;
  return a;
}

/* ---------- what happened this tick ---------- */
const seen = e => {
  const q = e.t || e.u || e.c || e;
  return !q || q.x == null || q === me || q.team === 0 || w.sees(0, q.kind ? q : { x: q.x, y: q.y });
};

const pops = (x, y, z, n, size, v, u) => W3 && W3.pop(x, y, z, n, size, v, u && u.team ? 1 : 0);
// Ike's show events and the sounds they play (sound.js, assets/ike.sfx)
const IKE = { ikeqon: 'iqon', ikeqgo: 'iq', ikepop: 'ipop', ikemark: 'imark', ikekatana: 'idraw', ikeslash: 'islash', ikestab: 'istab', ikewmark: 'iwmark', ikewstab: 'iwstab', ikewheal: 'iwheal', ikerdash: 'irdash', ikeblink: 'irdash', ikekick: 'irhit', ikerip: 'irip', ikerhit: 'irhit' };
// Clobber's show events. His first two Q presses sound different, and so do the slams of his E (a cone) and his R
const CLOB = { glove: 'cjab', hook: 'chook', qtell: 'ctell', upper: 'cupper', whiff: 'cmiss', swish: 'cdash', shieldbreak: 'cdodge', leap: 'cwarp' };
const clobSound = e => (e.s === 'qbuff' ? (e.n === 1 ? 'cload' : 'cload2') : e.s === 'slam' ? (e.v === 'cone' ? 'cslam' : 'crslam') : CLOB[e.s]);
// Snorkel's. The mark, its pop and the big attack replace the plain hit sound, they do not play on top of it
const SNORK = { ppump: 'spump', pq: 'sq', pq2: 'sq2', pqmark: 'smark', pqpop: 'spop', pqgone: 'slost', penetgone: 'slost', penet: 'none', pabig: 'sbig', pabighit: 'sbighit', pw: 'sw', pmope: 'slegs', pwlob: 'spump', pwland: 'snet', pwslip: 'slegs', /* the three of her second W are stand ins */ pehit: 'snet', pr1: 'sr1', prhit: 'none', pr3c: 'saim', pr3: 'ssnipe', pr3hit: 'ssnipehit' };
const snorkSound = e => (e.s === 'pqhit' && e.hush ? 'none' : SNORK[e.s]);
const snorkHeard = e => {
  if (e.s === 'pe') Snd.play('sback', e.u); // the shot throws her back
  if (e.s === 'prhit') Snd.play('srhit', e.t || e, 1, e.t && e.t.kind === 'champ' ? 1 : .4); // quieter when it only hit minions
};
// Nue's sounds have their own names, so his rush and roar are not the summoner spell and the boss
// Gimbal's shots: Q's strong one and R's laser sound different. Everything else of his is named like what happens
const gimbalSays = e =>
  e.s === 'gimbalshot' && (e.emp || e.mode === 'laser')
    ? e.emp
      ? 'gimbalbig'
      : 'gimballaser'
    : e.s === 'gimballand' && e.emp
      ? 'gimbalbighit'
      : e.s === 'gimballast'
        ? 'gimbalbig'
        : e.s === 'gimballastup'
          ? 'gimbalwc'
          : e.s;
const NUE = { coil: 'ncoil', rush: 'nrush', bite: 'nbite', charge: 'ncharge', rise: 'nrise', thunder: 'nthunder', skid: 'nskid', inhale: 'ninhale', roar: 'nroar', tail: 'ntail', slap: 'nsting' };
// Boulder's, picked by Clug on the sound boards (BOULD2 in sound.js)
const BOULD = { pull: 'bqup', boulderq: 'bq', rockhit: 'none', bouncew: 'bbounce', bounces: 'bagain', stamp: 'bwall', wallcrack: 'bcrack', wallbreak: 'bwboom', charge: 'bdash', swing: 'bswing', swinghit: 'none', redden: 'bspikes', rockblast: 'bboom', heave: 'brup', lob: 'bthrow', rockland: 'bland', thump: 'none' };
const BOULDUP = { stomp: 'bwup', sweep: 'beup' }; // his wind ups, by the move that starts
// his boulder rolls over somebody, or his swing hits. Quieter on minions, or a whole wave drowns out the rest
const bouldHeard = e => {
  if (e.s === 'rockhit' || e.s === 'swinghit') Snd.play(e.s === 'rockhit' ? 'bqhit' : 'bswhit', e, 1, e.t && e.t.kind === 'champ' ? 1 : .4);
};
/* what has no event: a boulder or a wall whose time is up, and the giant rock on its way down. Only what was in the last picture counts.
   Something that goes with time left was broken or went into the fog, and says nothing here */
const rocky = { seen: new Map(), lobs: new WeakSet(), t: 0 };
function rockTimes() {
  const now = new Map();
  for (const s of view.shots) if (s.k === 'boulder' && !s.done) now.set(s, { n: 'bend', x: s.x, y: s.y, left: s.left ?? (s.v > 0 ? s.len / s.v : 9) });
  for (const z of view.zones) {
    if (z.done) continue;
    if (z.k === 'bouldercurve') now.set(z, { n: 'bsink', x: z.x, y: z.y, left: z.d - z.t });
    if (z.k === 'giantrock' && !rocky.lobs.has(z)) {
      rocky.lobs.add(z);
      if (z.t < .25) Snd.play('bfall', z);
    }
  }
  const since = clamp(w.t - rocky.t, 0, .5); // after a slow picture it was longer ago. The server can also be a moment ahead
  for (const [q, o] of rocky.seen) if (!now.has(q) && o.left < since + .3) Snd.play(o.n, o);
  rocky.seen = now;
  rocky.t = w.t;
}
/* Eon's loaded star has no recordings of its own yet: it leaves like his Q and lands like his mark */
const EONS = { eonbig: 'eonq', eonbighit: 'eonpop', eonrhit: 'eonqhit' };
const BEEB = { bbhit: 'bbcrack', bbhome: 'bbcrack', bbthru: 'bbcrack', bbbonk: 'bbcrack', bbswing: 'bbrush', bbtoss: 'bbrush', bbcall: 'bbrush', bbdive: 'bbrush', bbrip: 'bbrush', bbpull: 'bbrush', bbland: 'thump', bbslam: 'thump', bbgo: 'bbrush', bbrocket: 'bbcrack', bbboom: 'bboom', bbcatch: 'thump', bbwind: 'none', bbcut: 'none', bbmark: 'none', bbnew: 'none', bbtwo: 'bbtwo' };
// Roamer's, Cameron's mixes from the sound board. Those that say none play from roamHeard or from fx/roamer.js
const ROAM = { roamcall: 'none', roamcats: 'rq', roamcathit: 'none', roamshake: 'none', roamquake: 'rw', roamspot: 'none', roamspotoff: 'none', roamticket: 'rthrow', roamgo: 'rback', roamcome: 'none', roamlamp: 'rthrow', roamtake: 'rback', roamlost: 'rgone', roamchain: 'none', roambind: 'none' };
// his Q and W reaching someone. Minions are quieter, or a whole wave drowns out the rest
const roamHeard = e => {
  if (e.s !== 'roamcathit' && e.s !== 'roamshake') return;
  const champ = e.t && e.t.kind === 'champ';
  Snd.play(e.s === 'roamcathit' ? 'rqhit' : 'rwhit', e.t || e.u, 1, champ ? 1 : .35);
  if (champ && e.s === 'roamshake') Snd.play('rfear', e.t);
};
// Drunk's, Cameron's mixes from her sound board. Those that say none play from drunkHeard, or from fx/drunk.js when the picture gets there
const DRUNK = { drunkq: 'none', drunkbounce: 'dh', drunkheal: 'none', drunksting: 'none', drunkw: 'dw', drunkhang: 'none', drunke: 'de', drunkkicked: 'none', drunkpoison: 'none', drunkache: 'none', drunktie: 'none', drunksnap: 'none', drunkyank: 'dyank', drunkhook: 'none', drunkreel: 'none', drunkreeled: 'none' };
const drunkSound = e => (e.s === 'drunkr' ? (e.kind === 2 ? 'dr' : 'dropes') : DRUNK[e.s]);
const DRUNKAT = { drunkheal: 'dheal', drunksting: 'dh', drunkhang: 'dhang', drunkkicked: 'dehit', drunkache: '' /* each beat of the poison. Quiet for now, Cameron's wish: write 'dache' here to hear it again */, drunksnap: 'dsnap' }; // heard at whoever it happens to
const drunkHeard = e => {
  if (e.s === 'drunkhook') Snd.play('dropes', e.u, 1.2, .5); // the pull of her E: the whips of her ropes, and a smaller haul
  if (e.s === 'drunkreeled' && e.t && e.t.x != null) Snd.play('dyank', e.t, 1.15, e.t.kind === 'champ' ? .55 : .2);
  if (DRUNKAT[e.s] && e.t && e.t.x != null) Snd.play(DRUNKAT[e.s], e.t, 1, e.t.kind === 'champ' ? 1 : .35);
};
const DRUNKUP = { q: 'dqup', e: 'deup', ult: 'drup' }; // her wind ups, by the move that starts
let mewed = 0; // the last pitch of the mew in his attack, in half tones, so the next one is always clearly different
const mew = () => (mewed = ((mewed + 7 + Math.random() * 6) % 10) - 5);
const climb = u => (u.key === 'drunk' || u.key === 'eon' ? 1 : 1 + (u.force || 0) * .012); // Drunk's force is Tipsy, and that has its own hiccup
const said = u => (Cast.LIST[u.key] || {}).snd || {}; // the sounds of someone from champs.js
// stand in sounds until there are recordings
const SUMMON = { ignite: 'ignite', heal: 'buff', barrier: 'counter', exhaust: 'dust', cleanse: 'hop', teleport: 'recall' };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const ring = (x, y, r, c = 'fg', k = 'ring') => fx.push({ k, x, y, r, c, t: 0 });
const gooey = u => W3 && W3.goo(u.key);
const fancy = u => W3 && W3.styled(u.key); // has the new effects, see look.fx in champs.js
// Gimbal's hits flash the body a deep cyan (linear colour), so his own white-hot impact still reads on top
const SVHITW = { r: .45, g: .13, b: .012 },
  SVHIT = { r: .1, g: .42, b: .55 };

// captures only
/* who got the bounty of somebody who died, for the line at the top */
const shutdown = e =>
  !e.prize ? '' : e.t === me ? `. ${e.to.name} gets your bounty, ${e.prize} gold` : e.by && e.to.id === e.by.id ? `. Shutdown, ${e.prize} gold` : `. ${e.to === me ? 'You get' : e.to.name + ' gets'} the bounty, ${e.prize} gold`;
/* the gold on somebody's head, worked out by the server when there is one */
const bountyOf = u => (net ? (net.score.find(q => q.id === u.id) || {}).bounty || 0 : w.bounty(u));

function react(e) {
  const mine = e.u === me;
  const S = Snd.play;
  if (window.SVLOG && ((e.u && e.u.key === 'gimbal') || (e.by && e.by.key === 'gimbal'))) {
    SVLOG.push(['ev ' + e.k + (e.s ? ' ' + e.s : ''), +w.t.toFixed(4), +((W3 && W3.now) || 0).toFixed(4)]);
  }
  if (e.k === 'show' && W3) shake = Math.max(shake, W3.boulder.react(e, view, me));
  if (e.k === 'show' && W3) W3.tarot.react(e);
  if (e.k === 'show' && W3) W3.crowKit.react(e, mine, S);
  if (e.k === 'show' && W3) W3.jerryKit.react(e, mine, S);
  switch (e.k) {
    case 'catch':
      // an enemy caught it: it goes to them, without a sound
      if (!mine) {
        if (W3) W3.coinLanded(e.c, e.u);
        return;
      }
      S('coin', null, 2 ** (SCALE[Math.min(8, e.streak - 1)] / 12));
      if (W3) W3.coinLanded(e.c, me);
      ring(e.c.x, e.c.y, w.circle(me), 'yel');
      fx.push({ k: 'num', x: e.c.x, y: e.c.y, z: 110, s: '+' + Math.round(e.g), c: 'gold', t: 0 });
      pops(e.c.x, e.c.y, 40, 8, .9, 260);
      flash.gold = .3;
      return;
    case 'loot':
      // gold for a kill or a last hit (m) flies to you by itself
      if (mine) {
        S(e.m ? 'coin' : 'loot');
        const u = me;
        const num = { k: 'num', z: 170, c: 'gold', bump: 1 };
        // once for each coin that gets to you: k is the share of the gold so far, and the number goes up with it
        const got = (k, last) => {
          if (u !== me) return;
          const [x, y] = pos(me);
          Object.assign(num, { x, y, s: '+' + Math.round(e.g * k), t: 0 });
          if (!fx.includes(num)) fx.push(num);
          pops(x, y, e.m ? 50 : 90, last ? 5 : 2, last ? .9 : .5, 240);
          flash.gold = e.m ? .2 : .4;
        };
        if (W3) {
          W3.loot(e.x, e.y, me, got, e.m ? 'last' : ['kill', 'camp', 'boss'][e.camp || 0]);
        } else {
          got(1, true);
        }
      }
      return;
    case 'toss':
      if (e.c.own === me) {
        S('toss', e.c);
        if (e.keep >= 1) {
          fx.push({ k: 'num', x: e.c.x0, y: e.c.y0, z: 90, s: '+' + Math.round(e.keep), c: 'mut', t: 0 });
        }
      }
      return;
    case 'miss':
      if (mine) {
        S('miss', e.c);
        if (W3) W3.coinLanded(e.c, null);
        ring(e.c.x, e.c.y, w.circle(me), 'red', 'shrink');
      } else if (W3) {
        W3.coinLanded(e.c, null);
      }
      return;
    case 'no':
      if (mine) {
        say(e.s, 'red');
        S('no');
      }
      return;
    case 'cancel':
      if (mine) {
        say('Cancelled. You moved too early', 'red');
      }
      return;
    case 'blocked':
      if (mine && !(flash.blk > 0)) {
        flash.blk = 1;
        say('That building is protected. Break the one in front first', 'yel');
        S('no');
      }
      return;
    case 'buy':
      if (mine) {
        S('buy');
        shop(shopOpen);
        bar();
      }
      return;
    case 'rank':
      if (mine) {
        S('buy', null, 1.2);
        bar();
        say(`${CHAMPS[me.key][e.a][0]}, rank ${me.rank[e.a]}`);
      }
      return;
    case 'level':
      if (mine) {
        S('level');
        ring(me.x, me.y, 200);
        say(`Level ${me.level}. Shift and an ability key to learn it`);
        bar();
      }
      return;
    case 'recall':
      if (mine) {
        recallS = S('recall');
        say('Going home. Moving or getting hit stops it');
      }
      return;
    case 'home':
      if (mine) {
        S('home');
        toMe();
      }
      ring(e.from.x, e.from.y, 160);
      return;
    case 'over':
      tell(e.team === 0 ? 'Victory' : 'Defeat', e.team ? 'bad' : 'good');
      S(e.team ? 'die' : 'win');
      if (W3 && !e.team) W3.coinRain();
      ring(e.t.x, e.t.y, 700);
      shake = 1;
      const from = net; // the lobby can come first and take net away
      setTimeout(() => {
        if (w && w.over && me) {
          const all = from ? from.recap : { ...w.recap(), you: me.id };
          $('ttl').textContent = e.team ? 'Defeat' : 'Victory';
          $('sub').textContent =
            `${Math.floor(w.t / 60)} minutes, level ${me.level}, ${Math.round(me.score.earned)} gold, caught ${me.score.caught} of ${me.score.caught + me.score.missed}.`;
          if (net || room) {
            const t = $('ttl').textContent;
            const s = $('sub').textContent;
            net = null;
            w = null;
            me = null;
            menu();
            $('ttl').textContent = t;
            $('sub').textContent = s;
          } else {
            menu();
          }
          if (all) {
            recap.set(all);
            recap.open();
          }
        }
      }, 3500);
      return;
    case 'fall':
      S('fall', e.t);
      ring(e.t.x, e.t.y, 420);
      if (seen(e)) shake = Math.max(shake, .8);
      tell(
        `${e.t.team ? 'Enemy' : 'Your'} ${e.t.name.toLowerCase()} fell${e.t.type === 'inhib' ? `. Super minions for ${w.num.rules.inhibDown / 60} minutes` : ''}`,
        e.t.team ? 'good' : 'bad'
      );
      return;
    case 'rise':
      tell(`${e.t.team ? 'Enemy' : 'Your'} inhibitor tower is back`);
      return;
    case 'boss':
      tell(
        e.t.type === 'dragon'
          ? `${e.u.team ? 'They' : 'You'} killed the dragon. 6% more damage for good`
          : `${e.u.team ? 'They' : 'You'} killed baron. Stronger champions and minions for 150 seconds`,
        e.u.team ? 'bad' : 'good'
      );
      S('roar', e.t);
      return;
    case 'buff':
      if (mine) {
        S(e.b === 'ember' ? 'buffember' : 'buffflow');
        tell(
          e.b === 'ember' ? 'Ember buff. Your attacks burn and slow' : 'Flow buff. Faster abilities and healing',
          'good'
        );
      }
      return;
    case 'slain':
      if (W3 && seen(e)) W3.slain(e.t, e.by && e.by.kind === 'champ' ? e.by : null);
      if (e.by === me && e.t !== me && me.key !== 'beebo') shake = Math.max(shake, (.35 * Juice.J.shake) / 100);
      S(e.t === me ? 'dead' : 'crash', e.t);
      /* your own death has the whole screen, see death.js */
      if (e.t !== me)
        tell(
          (e.by && e.by.kind === 'champ' ? `${e.by === me ? 'You' : e.by.name} killed ${e.t.name}` : `${e.t.name} died`) + shutdown(e),
          e.t.team ? 'good' : 'bad'
        );
      else if (e.prize) tell(shutdown(e).slice(2), 'bad');
      if (e.t === me) shop(shopOpen);
      return;
    case 'grave':
      if (mine) death.take(e.rc);
      return;
    case 'wanted':
      tell(`${mine ? 'You have' : e.u.name + ' has'} a bounty of ${e.g} gold`);
      return;
    case 'back':
      if (mine) {
        S('back');
        toMe();
      }
      return;
    case 'camp':
      if (e.c.def.of[0] === 'dragon' || e.c.def.of[0] === 'baron') {
        tell(e.c.def.of[0] === 'dragon' ? 'The dragon is up' : 'Baron is up');
      }
      return;
  }
  if (!seen(e)) return;
  switch (e.k) {
    case 'num':
      if (e.by === me && e.t !== me) panel.hit(e.n);
      if (e.by && e.by !== e.t && W3) W3.tag(e.by, e.t, e.by === me);
      if (e.by === me || e.t === me) {
        const side = Math.random() < .5 ? -1 : 1;
        fx.push({
          k: 'num',
          x: e.t.x + side * (18 + Math.random() * 20),
          y: e.t.y,
          z: 130,
          vx: side * 70,
          big: e.crit ? Math.max(.75, clamp(e.n / 200, 0, 1.4)) : clamp(e.n / 260, 0, 1),
          s: Math.max(1, Math.round(e.n)) + (e.crit ? '!' : ''),
          c: e.crit ? 'crit' : e.spell ? 'spell' : 'hit',
          t: 0
        });
      }
      // no sound for getting hurt yourself, Cameron's call. The old one is still in sound.js as `hurt`
      return;
    case 'wind': {
      const n = said(e.u).wind;
      if (n) S(n, e.u);
      return;
    }
    case 'move':
      if (W3) W3.act(e.u, e.s, e.d);
      if (e.u.key === 'drunk' && DRUNKUP[e.s]) S(DRUNKUP[e.s], e.u);
      if (e.u.key === 'boulder' && BOULDUP[e.s]) S(BOULDUP[e.s], e.u);
      return;
    /* your own hits are louder than everyone else's, and some climb a little in pitch with their stacks */
    case 'loose':
      if (W3 && e.u.key === 'crow') W3.crowKit.basic('loose', e, mine, S);
      else S(said(e.u).loose, e.u, climb(e.u), mine ? 1 : .55);
      if (said(e.u).over) S(said(e.u).over, e.u, 2 ** (mew() / 12), mine ? 1 : .55); // a second sound on top, at another pitch every time
      if (W3 && W3.restyled('loose', e)) return;
      if (fancy(e.u)) {
        W3.loose(e.u);
      } else if (!gooey(e.u)) {
        pops(e.u.x + e.u.fx * 60, e.u.y + e.u.fy * 60, 90, 2, .5, 160, e.u);
      }
      return;
    case 'struck':
      /* Snorkel's big attack brings its own hit sound, so the normal one stays out of it */
      if (w.t - e.u.bigShot < 1.5) e.u.bigShot = null;
      else if (W3 && e.u.key === 'crow') W3.crowKit.basic('struck', e, mine, S);
      else S(said(e.u).hit, e.t, climb(e.u), mine ? 1 : .5);
      if (said(e.u).hitOver) S(said(e.u).hitOver, e.t, 2 ** ((mewed - 4) / 12), mine ? 1 : .5); // answers the attack, always four half tones lower
      if (mine && fancy(e.u) && e.t.kind === 'champ') S('meat', e.t);
      /* Eon's own: the others have recorded hits */
      if (W3) W3.hit(e.u, e.t, 1, mine);
      if (W3 && W3.restyled('hit', e)) return;
      if (W3 && e.u.key === 'boulder') W3.boulder.punch(e.t);
      if (gooey(e.u)) W3.gooHit(e.u, e.t);
      else if (W3 && e.u.key === 'drunk') W3.drunkHit(e.u, e.t);
      else if (!fancy(e.u)) pops(e.t.x, e.t.y, 70, 4, .7, 240, e.u);
      return;
    case 'show':
      const drawn = !!(W3 && W3.restyled('show', e)); // a style has drawn it (fx/restyle.js). Sounds, shakes and the flinch stay
      const made = drawn || (W3 && W3.show(e.s, e.u, e));
      /* Clobber's R can take you across the map: the camera goes along, and you hear it where you land */
      if (mine && e.s === 'leap' && Math.hypot(e.x - e.x2, e.y - e.y2) > 1200) {
        toMe();
        cam = { x: e.x, y: e.y };
        Snd.ear = { ...cam };
      }
      if (
        W3 &&
        e.u &&
        e.u.key === 'gimbal' &&
        (e.s === 'gimballand' ||
          e.s === 'gimbalwhit' ||
          e.s === 'gimbalehit' ||
          e.s === 'gimbalpierce' ||
          (e.s === 'gimbalshot' && e.mode === 'laser'))
      ) {
        const q = e.t && typeof e.t === 'object' ? e.t : view.units.find(u => u.id === e.t);
        if (q) {
          W3.hit(
            e.u,
            q,
            e.s === 'gimbalehit' ? 1.8 : e.s === 'gimbalpierce' ? .8 : e.emp && e.mode === 'laser' ? 1.7 : 1.2,
            mine,
            e.s,
            e.s === 'gimbalehit' ? undefined : e.s === 'gimbalwhit' ? SVHITW : SVHIT
          );
        }
        if (mine && e.s === 'gimbalehit') shake = Math.max(shake, .22);
        if (mine && e.emp && e.mode === 'laser') shake = Math.max(shake, .18);
      }
      if (mine && e.s === 'gimballast') shake = Math.max(shake, .35);
      S(
        (e.u &&
          ((e.u.key === 'nue' && NUE[e.s]) ||
            (e.u.key === 'ike' && IKE[e.s]) ||
            (e.u.key === 'clobber' && clobSound(e)) ||
            (e.u.key === 'snorkel' && snorkSound(e)) ||
            (e.u.key === 'eon' && EONS[e.s]) ||
            (e.u.key === 'beebo' && BEEB[e.s]) ||
            (e.u.key === 'drunk' && drunkSound(e)) ||
            (e.u.key === 'roamer' && ROAM[e.s]) ||
            (e.u.key === 'boulder' && BOULD[e.s]) ||
            (e.u.key === 'gimbal' && gimbalSays(e)))) ||
          e.s,
        e.v && e.v !== 'zap' ? e : e.u,
        1,
        e.u && e.u.key === 'gimbal' && !mine ? .55 : 1
      );
      if (e.u && e.u.key === 'roamer') roamHeard(e);
      if (e.u && e.u.key === 'boulder') bouldHeard(e);
      if (e.u && e.u.key === 'beebo' && W3) {
        const B = W3.beebo; // no shake of the screen in any of his: Omie's word
        if (e.s === 'bbhit') { B.hit(e); B.gone(e); }
        if (e.s === 'bbbonk' || e.s === 'bbthru' || e.s === 'bbland' || e.s === 'bbslam' || e.s === 'bbboom') B.hop(e);
        if (e.s === 'bbcatch') B.caught(e);
        if (e.s === 'bbtoss') B.gone(e);
        if (e.s === 'bbtwo') S('bbping', e, 1, 1);
      }
      if (e.u && e.u.key === 'snorkel') snorkHeard(e);
      if (e.u && e.u.key === 'drunk') drunkHeard(e);
      if (e.s === 'pabig') e.u.bigShot = w.t;
      if (e.u && (e.s === 'glove' || e.s === 'hook')) e.u.powered = w.t;
      if (e.say && mine) say(e.say);
      {
        const own =
          drawn ||
          (W3 &&
          e.u &&
          ((e.u.key === 'clobber' && W3.clob(e)) ||
            (e.u.key === 'nue' && W3.nue(e)) ||
            (e.u.key === 'smokey' && W3.smoked(e)) ||
            (e.u.key === 'ike' && W3.ike(e)) ||
            (e.u.key === 'snorkel' && W3.soaked(e)) ||
            (e.u.key === 'drunk' && W3.drunk(e)) ||
            (e.u.key === 'roamer' && W3.roam(e))));
        if (W3 && e.u && e.u.key === 'roamer') {
          if (e.t && e.t.x != null && e.s !== 'roamchain') W3.hit(e.u, e.t, e.s === 'roambind' ? 1.6 : 1, mine);
          if (e.s === 'roamquake' && dist(e, me) < 1100) shake = Math.max(shake, mine ? .3 : .15);
        }
        /* Drunk's kick lands: whoever is hit flashes, freezes and flinches hard, and the camera feels it */
        if ((e.s === 'drunkkicked' || e.s === 'drunkreeled') && e.t && e.t.x != null) {
          const champ = e.t.kind === 'champ';
          if (W3 && e.s === 'drunkkicked') W3.hit(e.u, e.t, champ ? 2.4 : 1.6, mine || e.t === me);
          if (mine || e.t === me) shake = Math.max(shake, ((champ && e.s === 'drunkkicked' ? .5 : .25) * Juice.J.shake) / 100);
        }
        /* Boulder's chips of rock stand in for the plain sparks, and his flat marks have a switch in Effects */
        if (e.v && !own && !(e.u && e.u.key === 'boulder' && (e.v === 'spark' || !W3 || !W3.boulder.circles(e.v === 'curve' ? 'boom' : 'hit')))) fx.push({ ...e, k: 'show', t: 0 });
      }
      if (W3 && !drawn && e.v === 'splash') W3.splash(e.x, e.y, e.n);
      if (W3 && !drawn && e.v === 'toot') W3.tooted(e.x, e.y);
      if (W3 && !drawn && e.v === 'squirt') W3.squirtHit(e.x, e.y, e.dx, e.dy, e.p);
      if (W3 && e.v === 'spray') {
        if (drawn) {
          // only the shake
        } else if (e.p) {
          W3.blast(e);
        } else {
          W3.spray(e.x, e.y, e.dx, e.dy, e.r, e.deg, e.n === 1 ? 110 : 80, 125);
        }
        if (e.n && dist(e, me) < 1100) shake = Math.max(shake, mine ? .3 : .15);
      }
      if (e.s === 'pr3' && mine) shake = Math.max(shake, .35);
      if (e.v === 'flare' && e.r > 150 && dist(e, me) < 1100) shake = Math.max(shake, .25);
      if (e.v === 'spark' && W3) {
        const q =
          view.units.find(q => !q.dead && Math.hypot(q.x - e.x, q.y - e.y) < 40 && q.team !== e.u.team) ||
          { x: e.x, y: e.y, r: 50, kind: '', stub: 1 };
        W3.hit(e.u, q, 2, mine, e.s);
        if (mine) shake = Math.max(shake, (.22 * Juice.J.shake) / 100);
      }
      if (!drawn && (e.v === 'punch' || (e.v === 'spark' && !fancy(e.u)))) pops(e.x, e.y, 90, 7, 1, 340, e.u);
      if (!drawn && e.v === 'box' && !(e.u && e.u.key === 'drunk')) pops(e.x + e.dx * e.r * .85, e.y + e.dy * e.r * .85, 95, 6, .9, 260, e.u);
      if (e.v === 'blink' && !made) {
        pops(e.x2, e.y2, 80, 9, 1, 320, e.u);
        pops(e.x, e.y, 70, 7, .9, 240, e.u);
      }
      if (!drawn && e.v === 'cone') pops(e.x + e.dx * e.r * .6, e.y + e.dy * e.r * .6, 90, 9, 1.3, 420, e.u);
      if (e.v === 'blast' && dist(e, me) < 900) shake = Math.max(shake, .4);
      if (e.s === 'stomp' || e.s === 'slam') shake = Math.max(shake, .3);
      if (e.s === 'thunder' && dist(e, me) < 1400) shake = Math.max(shake, .75);
      if (e.s === 'slap' && e.u && e.u.key === 'nue' && dist(e, me) < 1200) shake = Math.max(shake, .45);
      if (e.s === 'flurry' && dist(e, me) < 1200) shake = Math.max(shake, .22);
      if (e.s === 'shieldbreak' && mine) {
        say('Shield broken. Your next Q is the uppercut');
      }
      return;
    /* an active item was used */
    case 'use':
      S(e.s === 'sip' ? 'sip' : 'buff', e.u);
      ring(e.u.x, e.u.y, ((e.s === 'rally' || e.s === 'whirl' || e.s === 'gust') && e.u.eff && e.u.eff[e.s] && e.u.eff[e.s].reach) || 150, e.u.team ? 'red' : 'blu');
      return;
    /* an item did something by itself that everybody should notice: words over their head */
    case 'perk':
      S('wall', e.u, 1, .6);
      ring(e.u.x, e.u.y, 110, '#c79bff');
      fx.push({ k: 'num', x: e.u.x, y: e.u.y, z: 190, s: e.s, c: 'mend', t: 0 });
      return;
    /* Rebirth: they fall down, and get up again */
    case 'felled':
      S('crash', e.u);
      ring(e.u.x, e.u.y, 200, '#ffc72c');
      return;
    case 'mend':
      fx.push({
        k: 'num',
        x: e.u.x + (Math.random() - .5) * 50,
        y: e.u.y,
        z: 170,
        s: '+' + Math.round(e.n),
        c: 'mend',
        t: 0
      });
      return;
    case 'swing':
      /* Clobber's jab and hook bring their own sound, so his normal hit stays out of it */
      if (!(Math.abs(w.t - e.u.powered) < .05)) S(said(e.u).swing, e.t, 1, mine ? 1 : .5);
      if (W3 && W3.landed(e.u, e.t, mine)) return;
      if (W3 && e.u.key !== 'gimbal') W3.hit(e.u, e.t, 1.2, mine);
      /* everyone hit flashes, freezes and flinches. Gimbal's shots travel: his hit shows when it lands (gimballand), or
         at once for R's lasers (gimbalshot) */
      if (W3 && W3.restyled('hit', e)) return;
      if (W3 && e.u.key === 'clobber') {
        W3.clHit(e.t.x - e.u.fx * e.t.r * .6, e.t.y - e.u.fy * e.t.r * .6, e.u.fx, e.u.fy);
      } else if (W3 && e.u.key === 'nue') {
        W3.nueHit(e.t.x - e.u.fx * e.t.r * .5, e.t.y - e.u.fy * e.t.r * .5, e.u.fx, e.u.fy);
        if (e.u === me) shake = Math.max(shake, .12);
      } else if (!fancy(e.u)) {
        pops(e.t.x - e.u.fx * e.t.r * .6, e.t.y - e.u.fy * e.t.r * .6, 95, 5, .8, 260, e.u);
      }
      return;
    case 'crash':
      S(e.fire ? 'fire' : e.soft ? 'thump' : 'crash', e);
      ring(e.x, e.y, e.r, e.fire ? 'red' : 'fg', 'blast');
      if (dist(e, me) < 900) shake = Math.max(shake, e.soft ? .3 : .8);
      return;
    case 'wall':
      S('cwall', e.t); // only Clobber's E throws people into walls
      if (W3 && !W3.restyled('wall', e)) W3.clob({ s: 'wallhit', x: e.t.x, y: e.t.y });
      if (e.t !== me) say('Stunned against the wall');
      shake = .6;
      return;
    case 'blink':
      S('blink', e.u);
      if (!W3 || !W3.restyled('summon', e)) {
        ring(e.from.x, e.from.y, 90);
        ring(e.u.x, e.u.y, 130);
      }
      if (mine && e.port) toMe();
      return;
    case 'rush':
      S('rush', e.u);
      if (W3) W3.restyled('summon', e); // the current look has nothing for it
      return;
    case 'ping':
      Pings.add(e, me);
      S('ping' + e.s); // from no place, so it is as loud wherever the ping is
      return;
    case 'scout':
      S('counter', e); // a stand in until it has a sound of its own
      return;
    case 'summon': {
      const u = e.u;
      const t = e.t;
      S(SUMMON[e.s] || 'buff', u);
      if (W3 && W3.restyled('summon', e)) {
        if (mine && t && t.name && e.s !== 'heal') say(`${e.s === 'ignite' ? 'Ignite' : 'Exhaust'} on ${t.name}`);
        if (mine && e.s === 'teleport') say('Teleporting. Press it again or ' + Keys.name('s') + ' to stop');
        return;
      }
      if (W3) W3.summonFx(e);
      if (e.s === 'ignite' || e.s === 'exhaust') {
        const c = e.s === 'ignite' ? '#ff6a2a' : '#c9a07a';
        fx.push({ k: 'cut', x: u.x, y: u.y, x2: t.x, y2: t.y, t: 0, c });
        ring(t.x, t.y, 110, c);
        if (mine) say(`${e.s === 'ignite' ? 'Ignite' : 'Exhaust'} on ${t.name}`);
      } else if (e.s === 'heal') {
        for (const q of t ? [u, t] : [u]) ring(q.x, q.y, 120, '#8ee07a');
      } else if (e.s === 'barrier') {
        ring(u.x, u.y, 110, '#ffd27a');
      } else if (e.s === 'cleanse') {
        ring(u.x, u.y, 90, '#7fe6ff');
        ring(u.x, u.y, 140, '#7fe6ff');
      } else if (e.s === 'teleport') {
        ring(u.x, u.y, 120, '#b48cff');
        if (mine) say('Teleporting. Press it again or ' + Keys.name('s') + ' to stop');
      }
      return;
    }
    case 'portin':
      S('home', e.u);
      e.u.port = null;
      if (!W3 || !W3.restyled('summon', e)) {
        if (W3) W3.summonFx(e);
        ring(e.from.x, e.from.y, 130, '#b48cff');
        ring(e.u.x, e.u.y, 170, '#b48cff');
      }
      if (mine) toMe();
      return;
    case 'portstop':
      if (W3 && !W3.restyled('summon', e)) W3.summonFx(e);
      e.u.port = null;
      if (mine) say('Teleport stopped', 'red');
      return;
    case 'tshot':
      S('tower', e.t);
      if (e.at === me) say('A tower is shooting you', 'red');
      return;
    case 'warn':
      if (mine) S('warn');
      return;
    case 'mshot':
      S('pew', e.u);
      return;
    case 'mhit':
      S('tick', e.u);
      return;
    case 'wake':
      S('growl', e.t);
      return;
    case 'breath':
      S(e.u.type === 'dragon' ? 'growl' : 'roar', e.u);
      return;
    case 'bite':
      S('thump', e.u, 1.3, .6);
      if (W3) W3.bite(e.u);
      return;
  }
}

/* ---------- mouse and keys ---------- */
const held = () => document.pointerLockElement === cv;
const vc = () => {
  $('vc').style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
};

async function hold() {
  if (!o.hold || !document.fullscreenElement || held() || mode !== 'play') return;
  try {
    await cv.requestPointerLock();
  } catch {} /* the browser can refuse for a second after Esc. The next click asks again */
}

const letGo = () => {
  if (held()) document.exitPointerLock();
};
/* Esc and alt tab both take the mouse away and look the same at first. A moment later only Esc still has the window in
   front, and only that opens the menu */
let away = false,
  lostT = 0;

const lost = () => {
  clearTimeout(lostT);
  if (mode === 'play' && !away) {
    lostT = setTimeout(() => {
      if (mode === 'play' && !away && !held() && document.hasFocus() && !document.hidden) menu();
    }, 150);
  }
};

document.addEventListener('pointerlockchange', () => {
  const h = held();
  $('vc').hidden = !h;
  if (h) {
    mouse.x = clamp(mouse.x, 2, innerWidth - 2);
    mouse.y = clamp(mouse.y, 2, innerHeight - 2);
    mouse.in = true;
    vc();
    if (mode !== 'play') letGo();
  } else {
    lost();
  }
});

async function full() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
      navigator.keyboard?.lock?.(['Escape']).catch(() => {});
      hold();
    }
  } catch {
    $('fullt').textContent = 'Blocked';
    $('full2t').textContent = 'Full screen is blocked here';
  }
}

document.addEventListener('fullscreenchange', () => {
  $('fullt').textContent = document.fullscreenElement ? 'Leave' : 'Full';
  $('full2t').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen';
  if (!document.fullscreenElement) lost();
  size();
});

let cur = '';

function cursor(k, fresh) {
  if (k === cur && !fresh) return;
  cur = k;
  const [x, y] = Clicks.cursorOf(o.cursor).spot;
  const url = `url("${Clicks.picture(o.cursor, k)}")`;
  document.documentElement.style.setProperty('--cur', `${url} ${x} ${y}, crosshair`);
  /* full screen holds the mouse, so there the page draws the cursor itself */
  $('vc').style.backgroundImage = url;
  $('vc').style.margin = `${-y}px 0 0 ${-x}px`;
}

const tallOf = u =>
  u.kind === 'building'
    ? u.type === 'nexus'
      ? 220
      : 330
    : u.kind === 'champ'
      ? 150
      : u.kind === 'monster'
        ? u.k.tall
        : u.type === 'super'
          ? 100
          : 60;

function under(ally, only, self) {
  let b = null,
    m = 1e9;
  for (const u of view.units) {
    if ((u.team === 0 && ally !== 'all' && (!ally || (u === me && !self) || u.kind === 'building')) || u.dead || u.gone || (only && !only(u))) continue;
    /* ally: also your own team, for the blue outline, yourself only with self. 'all': just everybody, for the target frame */
    const a = P(u.x, u.y);
    const h = P(u.x, u.y, tallOf(u));
    const dy = h[1] - a[1];
    const t = clamp((mouse.y - a[1]) / dy, 0, 1);
    const d = Math.hypot(mouse.x - a[0], mouse.y - a[1] - dy * t) / a[2];
    const R = Math.max(u.r * 1.15, u.kind === 'champ' ? 85 : 48);
    if (d < R && d / R < m) {
      m = d / R;
      b = u;
    }
  }
  return b;
}

/* Target champions only: while its key (C at first) is held, clicks and attack moves go past minions, monsters and towers.
   onlyBy is the key that is down, by its place, since Shift changes the letter of some keys */
let onlyBy = '';
const champOnly = () => (onlyBy ? u => u.kind === 'champ' : undefined);
const foeUnder = () => under(false, champOnly());

const shopHint = () => `Press ${Keys.name('p')} for the shop. Shift and ${Keys.name('q')}, ${Keys.name('w')} or ${Keys.name('e')} learns an ability`;

const send = c => (net ? net.ready && net.cmd(c) : w.send('me', c));
const mark = (p, c) => marks.push({ x: p.x, y: p.y, t: 0, c });

function right(first) {
  const u = first && foeUnder();
  if (u) {
    send({ k: 'attack', id: u.id });
    lock(u);
    return true;
  }
  const p = G(mouse.x, mouse.y);
  /* an ally's lantern: takes it, or walks there first */
  const z = first && w.lampAt(me, p, 130);
  if (z) {
    send({ k: 'grab', x: z.x, y: z.y });
    mark(z, 'fg');
    Snd.play('lock');
    return true;
  }
  send({ k: 'move', ...p });
  if (first) mark(p, 'fg');
}

function amove() {
  aim = false;
  const u = foeUnder();
  const p = G(mouse.x, mouse.y);
  send(u ? { k: 'attack', id: u.id } : { k: 'amove', ...p, ...(onlyBy ? { only: 1 } : {}) });
  mark(p, 'red');
}

/* an ability aimed by holding its key (look.swing in champs.js, Gimbal's E). Where you point when you press it is the middle of the swing and stays that way in the world, wherever you drive.
   Pulling the mouse sideways, as seen on the screen, picks the side, and pulling back changes it again. How far you pull means nothing. Let go to swing */
let swingIt = null;
// a kit can say that its key goes off as it is pressed after all, and send along what it saw then (tap and press)
const taps = k => {
  const H = w.hook(me);
  return !!(H.tap && H.tap(me, k));
};
const swings = k => (Cast.LIST[me.key].look || {}).swing === k && !taps(k);

function swingStart(k) {
  const p = G(mouse.x, mouse.y);
  const [x, y] = pos(me);
  swingIt = {
    k,
    a: Math.hypot(p.x - x, p.y - y) > 5 ? Math.atan2(p.y - y, p.x - x) : Math.atan2(me.fy, me.fx),
    mx: mouse.x,
    my: mouse.y,
    s: 0,
    top: 0
  };
}

function swingPull() {
  const S = swingIt;
  if (!S) return;
  if (me.dead || mode !== 'play' || !swings(S.k)) {
    swingIt = null;
    return;
  }
  const [x, y] = pos(me);
  const a = P(x, y);
  const b = P(x + Math.cos(S.a) * 200, y + Math.sin(S.a) * 200);
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const l = Math.hypot(ux, uy) || 1;

  // v: pixels to the right of the way you point
  const v = ((mouse.x - S.mx) * -uy + (mouse.y - S.my) * ux) / l;
  const dead = me.def.kit.eDrag || 14;

  if (!S.s) {
    if (Math.abs(v) > dead) {
      S.s = v > 0 ? -1 : 1;
      S.top = v;
    }
  } else {
    const r = -S.s;
    if (v * r > S.top * r) {
      S.top = v;
    } else if ((S.top - v) * r > dead * 1.5) {
      S.s = -S.s;
      S.top = v;
    }
  }
}

function swingGo() {
  const S = swingIt;
  if (!S) return;
  swingPull();
  if (swingIt) {
    swingIt = null;
    if (me.cd[S.k] > 0 && !w.again(me, S.k)) flash[S.k] = .18;
    send({ k: S.k, x: me.x + Math.cos(S.a) * 300, y: me.y + Math.sin(S.a) * 300, a: S.a, ...(S.s ? { s: S.s } : {}) });
  }
}

/* the cone on the street: what it hits, the edge he starts from, which way he swings, and about where they fly */
function swingDraw(x, y) {
  const S = swingIt;
  const K = me.def.kit;
  const h = (K.eArc * Math.PI) / 360;
  const R = K.eReach;
  const H = w.hook(me);
  const s = S.s || (H.swingWay ? H.swingWay(me, S.a) : 1);
  const a0 = S.a - s * h;
  const A = (r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const c = '#ffc861';
  const on = S.s ? 1 : .55;

  const arrow = (px, py, a, z) => {
    const q = (b, r) => [px + Math.cos(a + b) * r, py + Math.sin(a + b) * r];
    pen.poly([q(0, z), q(2.45, z * .8), q(-2.45, z * .8)]);
    pen.fill('#ffffff', on);
  };

  pen.wedge(x, y, R, S.a - h, S.a + h, 24);
  pen.fill(c, .2);
  pen.st(c + 'aa', 2);
  pen.line(...A(40, a0), ...A(R, a0), c, 5);

  const r1 = R + 34; /* outside, where nobody stands on it */
  const b0 = a0 + s * h * .3;
  const b1 = a0 + s * h * 1.62;
  pen.alpha = on;
  pen.circ(x, y, r1, 18, 0, Math.min(b0, b1), Math.max(b0, b1));
  pen.st('#ffffff', 5);
  pen.alpha = 1;
  arrow(...A(r1, b1), b1 + (s * Math.PI) / 2, 26);

  const o = (K.eOut * Math.PI) / 180;
  const kn = S.a + s * (Math.PI / 2 - o);
  const m0 = A(R * .72, S.a + s * h * .5);
  const m = [m0[0] + Math.cos(kn) * 45, m0[1] + Math.sin(kn) * 45];
  const e = [m0[0] + Math.cos(kn) * 170, m0[1] + Math.sin(kn) * 170];
  pen.alpha = on * .8;
  pen.line(...m, ...e, c, 3);
  pen.alpha = 1;
  const q = (b, r) => [e[0] + Math.cos(kn + b) * r, e[1] + Math.sin(kn + b) * r];
  pen.poly([q(0, 17), q(2.45, 14), q(-2.45, 14)]);
  pen.fill(c, on);
  if (H.landings && W3) W3.svLands(pen, H.landings(me, { a: S.a, s }).out, pos);
}

/* Shift and an ability: it is shown on the street first (aims.js) and goes off with a left click. Right click, Esc or S calls it off.
   k is the ability. held: it is charging already (Ike), so letting go of the key does nothing and the click lets go of the charge */
let aimed = null;

function castStart(k) {
  if (me.dead) return;
  const what = Aims.of(w, me, k, G(mouse.x, mouse.y));
  const again = w.again(me, k) > 0;
  const why = k === 't'
    ? me.cd.t > 0 ? 'Trinket is not ready' : ''
    : !me.rank[k]
    ? me.pts ? 'That one cannot be learned yet' : 'No points to spend'
    : (me.cd[k] > .3 && !again ? `${Keys.name(k)} is not ready` : w.need(me, k) || (w.short(me, k) ? 'Not enough mana' : ''));
  if (why) {
    if (me.cd[k] > 0 && !again) flash[k] = .18;
    say(why, 'red');
    return;
  }
  if (swings(k)) {
    swingStart(k);
    swingIt.click = 1;
  } else if (what === 'hold') {
    if (!again) fire(k);
    aimed = { k, held: 1, t: performance.now() };
  } else if (what === 'now') {
    fire(k);
  } else {
    aimed = { k };
  }
}

/* the left click */
function castGo() {
  const { k, held } = aimed;
  if (held) {
    aimed = null;
    if (w.again(me, k) > 0) fire(k);
    return;
  }
  /* nobody there to use it on: say so and keep aiming */
  const H = w.hook(me);
  const t = H.target && H.target(me, k, spotFor(k));
  if (typeof t === 'string') return say(t, 'red');
  aimed = null;
  fire(k);
}

/* every picture: is there still something to aim? */
function castCheck() {
  if (!aimed) return;
  const over = aimed.held && performance.now() - aimed.t > 300 && !(w.again(me, aimed.k) > 0); // the charge let go by itself
  if (me.dead || mode !== 'play' || over) aimed = null;
}

function castDraw(x, y) {
  if (aimed.held) return; // drawn as always while he charges
  const c = G(mouse.x, mouse.y);
  const l = Aims.of(w, me, aimed.k, c);
  if (typeof l === 'string') aimed = null; // it turned into something without an aim, like the second press of an ability
  else Aims.draw(pen, l, x, y, c);
}

/* Clobber's R reaches the whole map, so it can be aimed on the small map too */
const byMap = k => k === 'r' && me.key === 'clobber' && onMap(mouse.x, mouse.y);
const spotFor = k => (byMap(k) ? miniAt(mouse.x, mouse.y) : G(mouse.x, mouse.y));

function act(k, shift, own) {
  aim = false;
  // W while E is aimed: he swings now and W goes right after it (look.after)
  if (swingIt && !shift && (Cast.LIST[me.key].look || {}).after === k && me.rank[k] && !(me.cd[k] > .3)) swingGo();
  swingIt = aimed = null;
  if ('qwer'.includes(k)) {
    /* a point to spend goes first, with Shift or on an ability that is not learned yet */
    if (w.canRank(me, k) && (shift || !me.rank[k])) return send({ k: 'rank', a: k });
    if (shift) return castStart(k);
  }
  if (k === 't' && shift) return castStart(k);
  if (me.rank[k] && swings(k) && !(me.cd[k] > .3) && !me.dead) return swingStart(k);
  fire(k, own);
}

/* the way from where you see yourself to the mouse, for an ability that keeps it (fixed in a kit) */
function wayTo(at) {
  const [x, y] = pos(me);
  return Math.hypot(at.x - x, at.y - y) < 1 ? {} : { a: Math.atan2(at.y - y, at.x - x) };
}

function fire(k, own) {
  if (me.cd[k] > 0 && !w.again(me, k)) flash[k] = .18;
  const at = spotFor(k);
  /* an ability for the ally under the mouse, or yourself: pals in a kit says which keys. own: with Alt, always yourself */
  const H = w.hook(me);
  const pals = H && H.pals && H.pals.includes(k);
  if (own && !pals) return;
  const pal = own ? me : pals && under(true, u => u.team === 0 && u.kind === 'champ', true);
  send({ k, ...at, ...(pal ? { id: pal.id } : {}), ...(taps(k) ? H.press(me, at) : H.fixed && H.fixed.includes(k) ? wayTo(at) : {}) });
  if ('qwer'.includes(k) && !(me.cd[k] > 0) && me.rank[k]) {
    const t = foeUnder();
    if (t) lock(t);
  }
}

/* picking an enemy, with a right click or an ability aimed at them: their outline swells for a moment, with the tiniest tick */
let picked = null;
const lock = u => {
  picked = { u, t: 0 };
  Snd.play('lock');
};

/* Pings (pings.js): the key G or Alt and left click. Let go at once and it is a plain ping, hold it or pull to a side and the wheel opens.
   The spot is where the cursor was at the start, on the street or on the small map */
let pinging = null; // { at, id, x, y: where on the screen, t, by: 'key' or 'mouse' }
function pingAt() {
  const far = onMap(mouse.x, mouse.y);
  const t = !far && under(true, u => u.kind !== 'minion');
  return { ...(far ? miniAt(mouse.x, mouse.y) : G(mouse.x, mouse.y)), ...(t ? { id: t.id } : {}) };
}
function ping(s, at) {
  if (!w || !me || w.over) return;
  if (!w.canPing(me)) return say('Too many pings. Wait a moment');
  send({ k: 'ping', s, ...at });
}
const pingStart = by => (pinging ||= { at: pingAt(), x: mouse.x, y: mouse.y, t: performance.now(), by, open: false });
const pingStop = () => {
  pinging = null;
  Pings.shut();
};
const pingWay = () => Pings.pick(mouse.x - pinging.x, mouse.y - pinging.y);
function pingEnd(by) {
  if (!pinging || pinging.by !== by) return;
  const { at } = pinging;
  const s = pingWay();
  pingStop();
  ping(s, at);
}
// once a picture, while the key is down
function pingLook() {
  if (!pinging) return;
  const s = pingWay();
  if (s !== 'here' || performance.now() - pinging.t > 200) pinging.open = true;
  if (pinging.open) Pings.wheel(pinging.x, pinging.y, s);
}

let slide = null;

const slideTo = (i, x) => {
  const b = i.getBoundingClientRect();
  const v = +i.min + clamp((x - b.left) / b.width, 0, 1) * (i.max - i.min);
  i.value = v;
  i.dispatchEvent(new Event('input'));
};

cv.addEventListener('pointerdown', e => {
  away = false;
  if (mode !== 'play') return;
  if (show) show.take();
  e.preventDefault();
  Snd.wake();
  if (document.activeElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }

  if (held()) {
    const t = document.elementsFromPoint(mouse.x, mouse.y);
    const b = t.find(x => x.matches('button'));
    const f = t.find(x => x.matches('input,textarea'));
    if (f && e.button === 0) {
      if (f.type === 'range') {
        slide = f;
        slideTo(f, mouse.x);
      } else {
        f.focus();
      }
      return;
    }
    if (b) {
      if (e.button === 0) b.click();
      else if (e.button === 2 && b.matches('#shop [data-item]')) store.buy(b.dataset.item);
      return;
    }
    if (t.includes(mini)) {
      if (e.altKey && e.button === 0) return void pingStart('mouse');
      onMini(e.button, mouse.x, mouse.y);
      return;
    }
    if (t.some(x => x.matches('#shop,#tools,#bar,#dock,#looks,#score,#chat.open'))) return;
  } else {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    mouse = { x: e.clientX, y: e.clientY, in: true };
    hold();
  }
  if (pinging && e.button === 2) return pingStop(); // called off
  if (e.altKey && e.button === 0 && e.pointerType !== 'touch') return void pingStart('mouse');
  if (panel.down(e)) return;

  if (e.button === 2 || e.pointerType === 'touch') {
    if (e.shiftKey && !aimed && !swingIt) return amove();
    aim = false;
    if (aimed && !aimed.held) aimed = null; // a charge goes on, he can walk meanwhile
    if (swingIt && swingIt.click) swingIt = null;
    rmb = !right(true);
    rmbT = .18;
  } else if (e.button === 0 && aim) {
    amove();
  } else if (e.button === 0 && aimed) {
    castGo();
  } else if (e.button === 0 && swingIt && swingIt.click) {
    swingGo();
  } else if (e.button === 0 && !target.hits(mouse.x, mouse.y)) {
    /* a plain left click: whoever it is on goes into the frame at the top left, the street empties it. Nobody attacks */
    const u = me && under('all', champOnly());
    if (u && u !== target.u) picked = { u, t: 0 }; // their outline swells
    target.pick(u);
  }
});

let dragMini = false;

// the spot in the world under the cursor on the small map
const miniAt = (x, y) => {
  const r = mini.getBoundingClientRect();
  return art.U(((x - r.left) / r.width) * mini.width, ((y - r.top) / r.height) * mini.height);
};
const onMap = (x, y) => {
  const r = mini.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
};

const onMini = (b, x, y) => {
  const p = miniAt(x, y);
  if (b === 0 && !dragMini && aimed && byMap(aimed.k)) return castGo();
  if (aimed && b === 2 && !aimed.held) aimed = null;
  if (panel.S.place && b === 0 && !dragMini) return panel.use(p);
  if (b === 2) {
    send({ k: 'move', ...p });
    mark(p, 'fg');
  } else {
    locked = false;
    cam = { x: p.x, y: p.y };
    dragMini = true;
  }
};

mini.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (pinging && e.button === 2) return pingStop();
  if (e.altKey && e.button === 0) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    return void pingStart('mouse');
  }
  onMini(e.button, e.clientX, e.clientY);
});

const up = e => {
  if (e.button === 0) pingEnd('mouse');
  if (e.type === 'pointercancel') pingStop();
  if (slide) {
    slide.dispatchEvent(new Event('change'));
    slide = null;
  }
  dragMini = false;
  if (e.type === 'pointercancel') {
    panel.cancel();
  } else {
    panel.up();
  }
  if (e.button === 2 || e.pointerType === 'touch' || e.type === 'pointercancel') rmb = false;
};

addEventListener('pointerup', up);
addEventListener('pointercancel', up);

addEventListener('pointermove', e => {
  if (held()) {
    const k = o.sens / 100;
    mouse.x = clamp(mouse.x + e.movementX * k, 0, innerWidth - 1);
    mouse.y = clamp(mouse.y + e.movementY * k, 0, innerHeight - 1);
    mouse.in = true;
    vc();
  } else {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.in = !away && (e.target === cv || rmb);
  }
  if (slide) return slideTo(slide, mouse.x);
  if (dragMini) {
    onMini(0, mouse.x, mouse.y);
  } else if (mode === 'play' && w && me) {
    panel.move();
  }
});

addEventListener(
  'wheel',
  e => {
    if (mode !== 'play') return;
    if (show) {
      if (e.target === cv) show.zoom(Math.exp(e.deltaY * .0012));
      return;
    }
    if (held()) {
      const q = document
        .elementsFromPoint(mouse.x, mouse.y)
        .find(x => x.scrollHeight > x.clientHeight + 2 && x.matches('.in,.shelves,#about .mid,#lookl,#chat.open .log'));
      if (q) {
        q.scrollTop += e.deltaY;
        return;
      }
    } else if (e.target !== cv) {
      return;
    }
    e.preventDefault();
    ZT = clamp(ZT * Math.exp(e.deltaY * .0012), D0 * NEAR, panel.wide ? D0 * 7 : Math.max(D0, ZT));
    zAt = panel.wide ? { x: mouse.x, y: mouse.y } : null;
    if (panel.wide) locked = false;
  },
  { passive: false }
);
document.documentElement.addEventListener('pointerleave', () => {
  if (!held()) mouse.in = false;
});
addEventListener('contextmenu', e => {
  if (e.target.id !== 'paste') e.preventDefault();
  const b = e.target.closest && e.target.closest('#shop [data-item]');
  if (b) store.buy(b.dataset.item);
});
/* the mouse buttons besides left and right work like keys, see keys.js */
for (const [a, b] of [['mousedown', 'keydown'], ['mouseup', 'keyup']]) {
  addEventListener(a, e => {
    const n = [0, 2, 0, 4, 5][e.button];
    if (!n || !(picking || Keys.of({ code: 'mouse' + n }))) return;
    e.preventDefault(); // or the browser goes back a page
    (document.activeElement || document.body).dispatchEvent(
      new KeyboardEvent(b, { key: 'Mouse' + n, code: 'Mouse' + n, shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, bubbles: true, cancelable: true })
    );
  });
}

/* k is the start key of the job the pressed key does now (keys.js), so every letter below is a job and not the key itself */
addEventListener('keydown', e => {
  const k = Keys.of(e);
  const real = Keys.raw(e);
  if (
    k === 'l' &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.matches('textarea,input:not([type=range])')
  ) {
    e.preventDefault();
    full();
    return;
  }
  /* one key for full screen, in the menu and in a match */
  if (
    k === 'n' &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    W3 &&
    !e.target.matches('textarea,input:not([type=range])')
  ) {
    e.preventDefault();
    W3.setMood(W3.moodName() === 'Day' ? 'Night' : 'Day');
    if (mode !== 'play') build();
    return;
  }
  /* N: day or night, only for you */
  if (show) {
    if (k.length !== 1 || !'qwerdfas'.includes(k) || e.target.matches('textarea,input:not([type=range])')) {
      return;
    }
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) show.take();
  }
  if (mode !== 'play') {
    if (e.target.matches('textarea,input:not([type=range])') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    if ((k === 'escape' || k === 'm') && w && !w.over) {
      e.preventDefault();
      play();
    }
    return;
  }
  const typing = e.target.matches('textarea,input:not([type=range])');
  if (k === 'tab' && (!typing || real === 'tab')) {
    e.preventDefault();
    if (!e.altKey && !e.repeat) panel.toggle();
    return;
  }
  if (typing) return;
  if (real === 'tab') e.preventDefault(); // it would walk through the buttons
  /* K: the next look, Shift and K the one before, only for you */
  if (k === 'k' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    stepLook(e.shiftKey ? -1 : 1);
    return;
  }
  /* J: the same for houses in front of you (houses.js) */
  if (k === 'j' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && W3) {
    e.preventDefault();
    setHouses(Houses.next(e.shiftKey ? -1 : 1));
    return;
  }
  if ((e.ctrlKey || e.metaKey) && panel.wide && (real === 'z' || real === 'y')) {
    e.preventDefault();
    ask({ k: 'map', [real === 'y' || e.shiftKey ? 'redo' : 'undo']: 1 });
    return;
  }
  /* Alt and an ability: on yourself, for those that can go on a friend */
  const own = e.altKey && !e.ctrlKey && !e.metaKey && k.length === 1 && 'qwer'.includes(k);
  if (own) {
    e.preventDefault();
    if (!e.repeat) act(k, false, true);
    return;
  }
  if (e.key === 'Alt') e.preventDefault(); // or the browser opens its own menu after Alt and a click
  if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'c') {
    e.preventDefault();
    onlyBy = e.code || real;
    return;
  }
  if (k === 'escape' && panel.cancel()) {
    e.preventDefault();
    return;
  }
  e.preventDefault();
  if (k === ' ') {
    centering = true;
    return;
  }
  if (e.repeat) return;

  if (k === '4') {
    act('t', e.shiftKey);
  } else if (BAGKEYS.includes(k)) {
    if (!e.shiftKey) useSlot(BAGKEYS.indexOf(k));
  } else if ('qwerdf'.includes(k)) {
    act(k, e.shiftKey);
  } else if (k === 'g') {
    pingStart('key');
  } else if (k === 'v') {
    ping('danger', pingAt());
  } else if (k === 'a') {
    aim = true;
    swingIt = aimed = null;
  } else if (k === 's') {
    aim = false;
    if (swingIt || (aimed && !aimed.held)) {
      swingIt = aimed = null;
      return;
    }
    send({ k: 'stop' });
  } else if (k === 'b') {
    send({ k: 'recall' });
  } else if (k === 'p') {
    shop(!shopOpen);
  } else if (k === 'o') {
    scores(true); // until the key comes up
  } else if (k === 't') {
    panel.port();
  } else if (k === 'm') {
    menu();
  } else if (k === 'y') {
    o.follow = locked = !locked;
    save();
    if (locked) DD = D0;
    say(locked ? 'Camera follows you' : 'Camera free. Push the edge of the screen to pan');
  } else if (k === 'escape') {
    if (pinging) return pingStop();
    if (swingIt || (aimed && !aimed.held)) {
      swingIt = aimed = null;
    } else if (shopOpen) {
      shop(false);
    } else {
      menu();
    }
  }
});

// the match goes on while you are in another window
addEventListener('keyup', e => {
  const k = Keys.of(e);
  if (k === ' ') centering = false;
  if (k === 'g') pingEnd('key');
  if (k === 'o' && mode === 'play') scores(false);
  if (e.key === 'Alt' && mode === 'play') e.preventDefault();
  if (onlyBy && (e.code || Keys.raw(e)) === onlyBy) onlyBy = '';
  if (swingIt && !swingIt.click && k === swingIt.k) swingGo();
  const H = mode === 'play' && me && w && w.hook && w.hook(me);
  /* a kit with let() always hears it, also after a tap so short that nothing has started yet */
  if (H && H.let && H.hold.includes(k)) {
    if (!e.target.matches('textarea,input:not([type=range])')) send({ k: 'let', a: k, ...G(mouse.x, mouse.y), n: H.held(me) });
    return;
  }
  if (
    H &&
    k &&
    H.hold &&
    H.hold.includes(k) &&
    !(aimed && aimed.held && aimed.k === k) &&
    w.again(me, k) > 0 &&
    !e.target.matches('textarea,input:not([type=range])')
  ) {
    act(k);
  }
});

/* an ability that charges while its key is held (Ike's Q) goes when the key comes up */
const quiet = () => {
  pingStop();
  away = true;
  clearTimeout(lostT);
  scores(false);
  swingIt = aimed = null;
  onlyBy = '';
  rmb = centering = aim = dragMini = mouse.in = false;
  if (slide) {
    slide.dispatchEvent(new Event('change'));
    slide = null;
  }
  panel.up();
};

addEventListener('blur', quiet);
addEventListener('focus', () => {
  away = false;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    quiet();
  } else {
    away = !document.hasFocus();
  }
});

/* changing keys, under Controls: click one in the list or on the drawn keyboard, then press the new one, or click it on the
   keyboard. A key that has a job already swaps with it. Every key named somewhere on the page is a <kbd data-k="p"> with
   its job letter, and keyNames() writes the right one in all of them */
let picking = ''; // the job that gets another key now,
let pickSlot = 0; // and which of its two
const keyNames = () => {
  for (const b of document.querySelectorAll('kbd[data-k],b[data-k]')) b.textContent = Keys.short(b.dataset.k);
  for (const b of document.querySelectorAll('#keylist [data-key]')) {
    const k = b.dataset.key, slot = +b.dataset.slot, to = Keys.both(k)[slot];
    const now = k === picking && slot === pickSlot;
    const none = !slot && !Keys.at(k);
    b.textContent = now ? 'Press a key' : to ? Keys.call(to) : none ? 'No key' : '+';
    b.className = 'btn' + (now ? ' on' : none ? ' none' : to ? '' : ' free');
    b.setAttribute('aria-label', `${keyJob(k)}, ${slot ? 'second' : 'first'} key: ${now ? 'press a key' : to ? Keys.call(to) : 'none'}`);
  }
  for (const b of document.querySelectorAll('#keylist [data-back]')) b.hidden = !Keys.changed(b.dataset.back);
  for (const b of document.querySelectorAll('#board [data-cap]')) {
    const k = Keys.job(b.dataset.cap);
    b.className = 'cap' + (k ? ' g' + keyGroup(k) : '') + (k && k === picking ? ' on' : '');
    b.dataset.job = k;
    b.lastChild.textContent = k ? keyJob(k) : '';
    b.disabled = !k && !picking;
  }
  $('board').classList.toggle('waits', !!picking);
  $('full').title = `Full screen (${Keys.name('l')})`;
  $('keyback').hidden = !Object.keys(Keys.mine).length;
  $('keyno').hidden = $('keydel').hidden = !picking;
  if (picking && !Keys.both(picking)[pickSlot]) $('keydel').hidden = true;
};
const keyNote = s => ($('keynote').textContent = s || 'Click an action or a key, then press the new key. Mouse buttons work too. Changes are saved in this browser.');
const keyJob = k => Keys.LIST.flatMap(g => g[1]).find(r => r[0] === k)[1];
const keyGroup = k => Keys.LIST.findIndex(g => g[1].some(r => r[0] === k));
const pick = (k, slot = 0, s = '') => {
  picking = k;
  pickSlot = slot;
  keyNames();
  keyNote(s || (k && `Press the new key for ${keyJob(k)}, or click it on the keyboard. Esc leaves it as it is.`));
};
const keysChanged = s => {
  o.keys = Keys.mine;
  save();
  pick('', 0, s);
  $('row').dataset.k = ''; // the ability bar has the keys on it
  bar();
  lookList();
  if (panel.draw) panel.draw();
};
/* where somebody else's key went */
const keyMoved = l => l.map(k => (Keys.at(k) ? `${keyJob(k)} is on ${Keys.name(k)} now.` : `${keyJob(k)} has no key now.`)).join(' ');
const pickKey = to => {
  const k = picking, slot = pickSlot, no = Keys.not(to);
  if (no) return keyNote(`${no}. Press another key for ${keyJob(k)}, or Esc to leave it.`);
  const other = Keys.set(k, to, slot);
  keysChanged(`${keyJob(k)} is on ${Keys.call(to)}. ${other ? keyMoved([other]) : ''}`);
};
/* the list: a name, what it does, its two keys, and a way back once it was changed */
const keyBoxes = Keys.LIST.map(([name, rows], g) => {
  const box = el('section', 'g' + g);
  box.append(el('h3', '', name));
  for (const [k, what, more] of rows) {
    const r = el('div', 'kr'), t = el('div'), back = el('button', 'kb', 'Reset');
    t.append(el('b', '', what));
    if (more) t.append(el('span', '', more));
    back.dataset.back = k;
    back.setAttribute('aria-label', 'Reset ' + what);
    back.onclick = () => {
      const were = Keys.back(k);
      keysChanged(`${what} is back on ${Keys.both(k).filter(Boolean).map(Keys.call).join(' and ')}. ${keyMoved(were)}`);
    };
    r.append(t, back);
    for (const slot of [0, 1]) {
      const b = el('button', 'btn');
      b.dataset.key = k;
      b.dataset.slot = slot;
      b.onclick = () => {
        b.blur();
        if (picking === k && pickSlot === slot) pick('');
        else pick(k, slot);
      };
      r.append(b);
    }
    /* its keys light up on the keyboard while the mouse is on it */
    r.onpointerenter = () => keyLight(k);
    r.onpointerleave = () => keyLight('');
    box.append(r);
  }
  return box;
});
/* two columns: fighting and the testing tools on the left, the rest on the right */
for (const side of [[0, 3], [1, 2]]) {
  const d = el('div');
  d.append(...side.map(g => keyBoxes[g]));
  $('keylist').append(d);
}
const keyLight = k => {
  for (const b of document.querySelectorAll('#board [data-cap]')) b.classList.toggle('lit', !!k && b.dataset.job === k);
};
/* the keyboard: [key as Keys.raw() names it, how wide, what is on it when nobody can change it] */
const BOARD = [
  [['backquote'], ...'1234567890'.split('').map(c => [c]), ['minus'], ['equal'], ['backspace', 2]],
  [['tab', 1.5], ...'qwertyuiop'.split('').map(c => [c]), ['bracketleft'], ['bracketright'], ['backslash', 1.5]],
  [['capslock', 1.75], ...'asdfghjkl'.split('').map(c => [c]), ['semicolon'], ['quote'], ['enter', 2.25, 'Chat']],
  [['shift', 2.25, 'With an ability: aim it first or level it up'], ...'zxcvbnm'.split('').map(c => [c]), ['comma'], ['period'], ['slash'], ['shift', 2.75, '']],
  [['control', 1.5, ''], ['alt', 1.5, 'On yourself'], [' ', 6], ['alt', 1.5, ''], ['control', 1.5, ''], ['mouse2', 1], ['mouse4', 1], ['mouse5', 1]]
];
$('board').replaceChildren(
  ...BOARD.map(row => {
    const r = el('div');
    for (const [to, wide = 1, fixed] of row) {
      const b = el(fixed == null ? 'button' : 'span', 'cap' + (fixed == null ? '' : ' fixed'));
      b.style.flexGrow = wide;
      b.append(el('b', '', { control: 'Ctrl', mouse2: 'Wheel', backspace: 'Back' }[to] || Keys.call(to)), el('i', '', fixed || ''));
      if (fixed == null) {
        b.dataset.cap = to;
        b.onclick = () => {
          b.blur();
          if (picking) pickKey(to);
          else if (Keys.job(to)) pick(Keys.job(to), Keys.both(Keys.job(to)).indexOf(to));
        };
      }
      r.append(b);
    }
    return r;
  })
);
$('keyback').onclick = () => {
  Keys.reset();
  keysChanged('Every key is back where it started.');
};
$('keyno').onclick = () => pick('');
$('keydel').onclick = () => {
  const k = picking;
  Keys.clear(k, pickSlot);
  keysChanged(Keys.at(k) ? `${keyJob(k)} is only on ${Keys.name(k)} now.` : `${keyJob(k)} has no key now.`);
};
addEventListener('pointerdown', e => picking && (e.button === 0 || e.button === 2) && !(e.target.closest && e.target.closest('#keylist .btn,#board .cap,#keybar')) && pick(''), true);
addEventListener(
  'keydown',
  e => {
    if (!picking) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const to = Keys.raw(e);
    if (to === 'escape') pick('');
    else pickKey(to);
  },
  true
);
keyNames();
keyNote();

$('full').onclick = e => {
  e.currentTarget.blur();
  full();
};
$('full2').onclick = full;
$('pause').onclick = menu;
$('d-shop').onclick = e => {
  e.currentTarget.blur();
  shop(!shopOpen);
};
$('d-score').onclick = e => {
  e.currentTarget.blur();
  scores($('score').hidden);
};
$('d-tools').onclick = e => {
  e.currentTarget.blur();
  panel.toggle();
};
$('go').onclick = () => (room ? begin() : open('Practice', 'slate', 'Building the city', begin));
$('resume').onclick = play;

/* ---------- panels ---------- */
/* the shop, see shop.js */
const sum = v => Math.ceil(v).toLocaleString('en-US');
const store = Shop({
  el, itemPic,
  send: c => send(c),
  close: () => shop(false),
  get w() { return w; },
  get me() { return me; }
});
function shop(open) {
  shopOpen = open;
  $('d-shop').classList.toggle('on', open);
  store.draw(open);
}

/* an ability button that changes picture: Clobber's Q follows the combo (jab, hook, uppercut), Smokey's E turns into
   the lighter while it can be lit */
const ALTPIC = {
  clobber: { q: u => ['', '2', '3'][(u.st || 0) - (u.qbuf > 0 ? 1 : 0)] || '' },
  smokey: { e: u => (u.eS ? '2' : '') },
  /* Tarot's Q is the card that is up */
  tarot: { q: u => (u.taQ > 0 ? w.hook(u).held(u) + 1 : u.taR > 0 ? u.taN + 1 : '') },
  drunk: { e: u => (w.again(u, 'e') > 0 ? '2' : '') }
};
// the bar is built again only when one of these changes
const barKey = () => me.key + (me.chroma || 0) + (me.def.kit && me.def.kit.vKind || '') + w.map.lanes + (me.spells ? me.spells.d + me.spells.f : '');

function bar() {
  const r = $('row');
  if (!me) return;
  const mk = (k, sm) => {
    const b = el('button', 'ab' + (sm ? ' sm' : ''));
    b.dataset.a = k;
    b.append(el('s'), el('b', '', k === 'passive' ? '' : Keys.short(k === 't' ? '4' : k)), el('i'), el('u'));
    if (sm) b.lastChild.remove();
    else b.append(el('em')); // what it costs
    const t = Tips.get(me, k, w.cool);
    b.style.backgroundImage = icon(t.id);
    b.setAttribute('aria-label', `${keyOf(t)}. ${t.name}. ${Keys.words(t.text)}`);
    if (k === 'passive') {
      b.classList.add('pas');
      b.onpointerdown = e => e.preventDefault();
      b.onclick = () => b.blur();
      return b;
    }
    b.onpointerdown = e => {
      e.preventDefault();
    };
    b.onclick = () => {
      b.blur();
      if (w.canRank(me, k)) {
        send({ k: 'rank', a: k });
      } else {
        act(k);
      }
    };
    return b;
  };

  const bk = barKey();
  if (r.dataset.k !== bk) {
    r.dataset.k = bk;
    const life = el('div', 'life');
    life.innerHTML =
      '<div><i id="hp"></i><em id="sh"></em><u id="hl"></u><span id="hpn"></span><b id="hpb"></b></div><div class="mana"><i id="mp"></i><span id="mpn"></span><b id="mpb"></b></div><div class="xp"><i id="xp"></i></div>';
    const gap = el('span', 'gap');
    const abilities = me.def.bare ? [] : [mk('passive', 1), mk('q'), mk('w'), mk('e'), mk('r'), gap];
    r.replaceChildren(...abilities, mk('d', 1), mk('f', 1), mk('t', 1), life);
    // your champion's face, left of it all. The level and the seconds until you are back sit on it (page.html)
    const mug = $('mug');
    if (mug.firstChild.className === 'face') mug.firstChild.remove();
    mug.prepend(face(me.key));
  }

  const bag = $('bag');
  bag.replaceChildren(
    ...Array.from({ length: 6 }, (_, i) => {
      const k = me.items[i];
      const it = items()[k];
      const b = el('button', it ? 'slot full ' + kindOf(it) : 'slot');
      if (it) {
        b.append(itemPic(k), el('s'), el('em', it.stack ? 'many' : ''));
        if (Items.extrasOf(it).some(q => q.use)) b.append(el('kbd', '', Keys.short(BAGKEYS[i])));
        b.dataset.item = k;
      }
      b.setAttribute('aria-label', it ? `Sell ${it.name}` : 'Empty slot');
      b.onclick = () => {
        b.blur();
        if (it) {
          if (me.home || me.dead) {
            send({ k: 'sell', slot: i });
          } else {
            useSlot(i, 1);
          }
        }
      };
      return b;
    }),
    (() => {
      const b = el('button', '', '');
      b.id = 'shopb';
      b.onclick = () => {
        b.blur();
        shop(!shopOpen);
      };
      return b;
    })()
  );
}

/* what is in the bag is used with these keys. 4 is the trinket, like in League */
const BAGKEYS = '123567';
function useSlot(i, click) {
  const it = items()[me.items[i]];
  if (!it) {
    if (!click) say('That slot is empty', 'red');
    return;
  }
  if (Items.extrasOf(it).some(q => q.use)) {
    send({ k: 'use', slot: i, ...G(mouse.x, mouse.y) });
  } else {
    say(`${it.name} works by itself`);
  }
}

/* cooldowns, stacks and what is ready, drawn on the bag */
function bagLive() {
  const all = items();
  [...$('bag').children].forEach((b, i) => {
    const k = me.items[i];
    const it = all[k];
    if (!it || !b.children[1]) return;
    const cd = me.icd[k] || 0;
    /* stacks, and whether it is going or ready. For potions how many there are, and whether one is working */
    const q = it.stack ? { n: w.count(me, k), on: (it.sip ? me.potH : me.potM) > 0 } : (me.tally && me.tally[k]) || { n: 0, on: false };
    const of = Math.max(.1, ...Object.keys(Items.EXTRAS).map(x => (it[x] && it[x].cd) || 0));
    css(b.children[1], 'height', (clamp(cd / of, 0, 1) * 100).toFixed(0) + '%');
    txt(b.children[2], cd > 0 && of >= 5 ? Math.ceil(cd) + '' : q.n ? q.n + '' : '');
    if (b.classList.contains('lit') !== q.on) b.classList.toggle('lit', q.on);
  });
}

/* every stat you have right now: [name, value, what it means]. They are always on show left of your face in the bottom bar (#mine),
   and pointing there or at your face opens a card with what they mean. A new stat is a new line here and in
   stats() in net.js. The target frame shows the same for whoever you clicked */
function sheet(s = Net.stats(w, me), def = me.def) {
  const f = v => String(+v.toFixed(1));
  const cut = v => `Takes ${Math.round(100 - 1e4 / (100 + v))}% off`;
  const drains = ['basic attacks', ...Object.keys((def && def.steals) || {}).map(k => k.toUpperCase())].join(', ');
  return [
    ['Damage', s.ad, f, ''],
    ['Ability power', s.ap, f, ''],
    ['Attack speed', s.rate, v => String(+v.toFixed(2)), 'Attacks a second'],
    ['Crit', s.crit, v => f(v) + '%', `Basic attacks crit for ${s.critBy}% damage`],
    ['Flat armor pen', s.fpen, f, 'Ignores this much armor, before armor pen in %'],
    ['Flat magic pen', s.fmpen, f, 'Ignores this much magic resist, before magic pen in %'],
    ['Armor pen', s.pen, v => f(v) + '%', 'Ignores this share of the armor that is left'],
    ['Magic pen', s.mpen, v => f(v) + '%', 'Ignores this share of the magic resist that is left'],
    ['Life steal', s.steal, v => f(v) + '%', `Works on ${drains} only`],
    ['Heal and shield', s.hsp, v => f(v) + '%', 'Makes yours this much bigger'],
    ['Armor', s.armor, f, `${cut(s.armor)} physical damage`],
    ['Magic resist', s.mr, f, `${cut(s.mr)} magic damage`],
    ['Tenacity', s.ten, v => f(v) + '%', 'Stuns and slows are this much shorter'],
    ['Haste', s.haste, f, 'Shorter cooldowns'],
    ['Attack range', s.range, v => String(Math.round(v)), 'How far basic attacks reach'],
    ['Move speed', s.ms, v => String(Math.round(v)), 'Right now, with everything that speeds you up or slows you']
  ].filter(q => q[1] != null).map(([n, v, say, more]) => [n, say(v), more]); // a minion has only some of them
}
/* what comes back a second, at the right end of the health and mana bars, here and in the target frame */
const aSec = v => v > 0 ? `+${+v.toFixed(1)}/s` : '';
const sheetTip = () => ({ key: `Level ${me.level}`, name: me.def.name, text: me.def.role, rank: 1, rows: sheet().map(([n, v, more]) => ({ n, say: more ? `${v}. ${more}` : v })) });
function mine() {
  const box = $('mine');
  const rows = sheet();
  if (box.children.length !== rows.length) box.replaceChildren(...rows.map(([n]) => { const d = el('div'); d.append(el('span', '', n), el('b')); return d; }));
  rows.forEach(([, v], i) => txt(box.children[i].lastChild, v));
}
/* an ability card is headed by the key it is on now. t.key is the start key, or a word like Passive */
const keyOf = t => (/^[QWERDF]$/.test(t.key) ? Keys.name(t.key.toLowerCase()) : t.key === 'Trinket, key 4' ? `Trinket, ${Keys.name('4')}` : t.key);

/* what the cursor is resting on. Works from the cursor position, so it also works while full screen holds the mouse */
let tipOn = null;

function tip() {
  const box = $('tip');
  const hit = mode === 'play' && !rmb && !dragMini ? document.elementFromPoint(mouse.x, mouse.y) : null;
  /* clicks go through your face and your stats to the street, so the page never says the cursor is on them */
  const over = q => { const r = q.getBoundingClientRect(); return mouse.x >= r.left && mouse.x < r.right && mouse.y >= r.top && mouse.y < r.bottom; };
  const own = hit && hit.id === 'view' && (over($('mug')) || over($('mine')));
  const far = !own && hit && hit.id === 'view' ? target.tip(mouse.x, mouse.y) : null; // on the target frame
  const b = own ? $('mug') : far ? far.e : hit && hit.closest('[data-a],[data-item]');
  tipOn = null;
  if (!b) {
    box.hidden = true;
    box.dataset.k = '';
    return;
  }

  const ik = far ? far.item : b.dataset.item;
  const it = items()[ik];
  const t = far && far.t ? far.t : it
    ? {
        key: `${sum(it.cost)} gold`,
        name: it.name,
        gives: it,
        rank: 1,
        rows: [],
        foot: far || b.closest('#shop') ? '' : `Click at home to sell ${it.stack ? 'one ' : ''}for ${sum(Math.round(it.cost * .7))} gold${Items.extrasOf(it).some(q => q.use) ? `. Press ${Keys.name(BAGKEYS[me.items.indexOf(b.dataset.item)])} to use it` : ''}`
      }
    : b.id === 'mug'
      ? sheetTip()
      : Tips.get(me, b.dataset.a, w.cool);
  tipOn = t;
  const k = [
    t.id || t.name,
    far && (far.item || t.text),
    t.rank,
    me.ad,
    me.ap,
    me.hsp,
    b.id === 'mug' && t.rows.map(q => q.say).join(),
    me.max,
    me.haste,
    me.pts,
    !!me.buffs.hour,
    me.free,
    Object.keys(w.tuned).length,
    w.num.rules.spell,
    w.num.rules.cool,
    me.def.spx
  ].join();

  if (box.dataset.k !== k) {
    box.dataset.k = k;
    const head = el('div', 'th');
    const nm = el('div');
    if (t.id) {
      const i = el('i', 'pic');
      i.style.backgroundImage = icon(t.id);
      head.append(i);
    } else if (it) {
      head.append(itemPic(ik));
    }
    nm.append(
      el('b', '', t.name),
      el('div', 'mut', t.max ? `${keyOf(t)}, ${t.rank ? `rank ${t.rank} of ${t.max}` : 'not learned yet'}` : keyOf(t))
    );
    head.append(nm);
    const dl = el('dl');

    const f = v => String(+v.toFixed(v < 10 ? 2 : 1));
    for (const q of t.rows) {
      const dd = el('dd');
      if (q.say) {
        dd.append(q.say);
      } else {
        const many = q.v.length > 1;
        q.v.forEach((v, i) => {
          if (i) dd.append(el('span', 'mut', ' / '));
          dd.append(el('span', !many ? '' : i === t.rank - 1 ? 'cur' : 'mut', f(v)));
        });
        if (q.u) dd.append(el('span', many ? 'mut' : '', q.u));
        const add = [
          q.ad && `${+(q.ad * 100).toFixed(1)}% of your damage`,
          q.ap && `${+(q.ap * 100).toFixed(1)}% of your ability power`,
          q.plus && `${+(q.plus * 100).toFixed(1)}% of your bonus damage`,
          q.hp && `${+(q.hp * 100).toFixed(1)}% of your max health`,
          q.more
        ].filter(Boolean);
        if (add.length) dd.append(el('span', 'mut', ' + ' + add.join(' + ')));
        if (t.rank && ((q.dmg && (q.ad || q.ap || q.plus || q.hp)) || q.now)) {
          dd.append(
            el(
              'em',
              '',
              `${f(q.now ? q.now(me, t.rank - 1) : Math.round(Tips.value(me, q, t.rank) * (/^(Shield|Heals)/.test(q.n) ? 1 + me.hsp / 100 : (w.num.rules.spell * me.def.spx) / 1e4)))}${q.n === 'Cooldown' ? ' s' : ''} now`
            )
          );
        }
      }
      dl.append(el('dt', 'mut', q.n), dd);
    }

    const can = !far && t.max && w.canRank(me, b.dataset.a);
    const foot =
      t.foot ||
      (can
        ? `${w.advise(me) === b.dataset.a ? 'Suggested next. ' : ''}Click or press Shift and ${keyOf(t)} to ${t.rank ? 'level it up' : 'learn it'}`
        : t.key === 'R' && !t.rank && me.level < 6
          ? 'Opens at level 6'
          : '');
    box.replaceChildren(
      head,
      ...(t.gives ? [store.gives(it), ...store.perks(it)] : [el('p', '', Keys.words(t.text))]),
      ...(t.rows.length ? [dl] : []),
      ...(foot ? [el('p', can ? 'can' : 'mut', foot)] : [])
    );
  }

  box.hidden = false;
  const a = b.getBoundingClientRect();
  const z = box.getBoundingClientRect();
  const y = $('bar').getBoundingClientRect().top;
  box.style.left =
    clamp(
      Math.min(a.left + a.width / 2 - z.width / 2, innerWidth / 2 - 80 - z.width),
      12,
      Math.max(12, innerWidth - z.width - 12)
    ) + 'px';
  box.style.top = Math.max(8, y - z.height - 10) + 'px';
  /* in the shop: beside the item, on the side with more room */
  if (b.closest('#shop')) {
    box.style.left = (a.right + 10 + z.width < innerWidth ? a.right + 10 : a.left - z.width - 10) + 'px';
    box.style.top = clamp(a.top, 8, Math.max(8, innerHeight - z.height - 8)) + 'px';
  }
  if (far) {
    box.style.left = clamp(a.left, 12, Math.max(12, innerWidth - z.width - 12)) + 'px';
    box.style.top = $('target').getBoundingClientRect().bottom + 10 + 'px';
  }
}

/* the screen after a match, see recap.js */
const recap = Recap({ el, face, itemPic });

/* the target frame, see target.js */
const target = Target({
  el, face, itemPic, icon, sheet, aSec,
  txt: (e, t) => txt(e, t),
  css: (e, k, v) => css(e, k, v),
  look: id => wire && wire.send({ k: 'look', id }),
  get w() { return w; },
  get net() { return net; },
  get view() { return view; }
});

/* the gray screen and the recap while you are dead, see death.js */
const death = Death({
  el, face, itemPic, icon,
  STATES: target.STATES,
  txt: (e, t) => txt(e, t),
  css: (e, k, v) => css(e, k, v),
  get w() { return w; },
  get me() { return me; }
});

panel = Panel({
  houses: setHouses,
  el,
  P,
  G,
  say,
  ask,
  lens,
  whole,
  get mouse() {
    return mouse;
  },
  get w() {
    return w;
  },
  get room() {
    return room;
  },
  get me() {
    return me;
  },
  get net() {
    return net;
  },
  get on() {
    return !!w && (!net || net.mode === 'practice');
  },
  get can() {
    return !net || net.can;
  },
  get speed() {
    return net ? net.speed : rate;
  },
  get paused() {
    return net ? net.paused : paused;
  },
  get jam() {
    return net ? net.jam : jam;
  },
  pan(x, y) {
    locked = false;
    cam = { x: cam.x + x, y: cam.y + y };
  },
  keep() {
    o.custom = w.doc;
    o.tune = { ...w.tuned };
    save();
    say('This map and these numbers are kept in this browser');
  }
});

/* ---------- playing together ---------- */
/* an enemy's ult on the scoreboard, for Tarot's team: its picture, and the seconds left. left is from w.ults in engine.js */
function ultOf(key, left) {
  const d = (w.num.CHAMPS || CHAMPS)[key];
  const b = el('span', 'ult ' + (left < 0 ? 'none' : left ? 'wait' : 'up'));
  const pic = el('i');
  pic.style.backgroundImage = icon((d.kit && d.kit.vKind === 2 && d.pics2 && d.pics2.r) || key + '.r');
  b.append(pic, left < 0 ? 'Not learned' : left ? left + ' s' : 'Ready');
  return b;
}

function scores(on) {
  const s = $('score');
  on = on && !!w;
  s.hidden = !on;
  $('d-score').classList.toggle('on', on);
  if (!on) return;
  const rows = net ? net.score : w.champs.filter(c => c === me || !c.dummy).map(c => ({ id: c.id, name: c.name, key: c.key, team: c.team, level: c.level, ...c.score, bounty: w.bounty(c) }));
  const ults = net ? net.ults : w.ults(me.team); // only when somebody on your team is Tarot
  s.classList.toggle('ults', !!ults);
  const mine = net && room ? room.all.find(p => p.id === room.you) : null;

  const out = [];
  for (const team of [0, 1]) {
    const l = rows.filter(q => q.team === team);
    if (!l.length && !net) continue;
    const h = el('div', 'sc hd' + (team ? ' r' : ''));
    for (const t of ['', team ? 'Red team' : 'Blue team', 'Level', 'Kills', 'Deaths', 'Assists', 'Bounty', 'Minions', 'Caught', 'Ping']) {
      h.append(el('span', '', t));
    }
    if (ults) h.children[1].after(el('span', 'ult', team === me.team ? '' : 'Ult'));
    out.push(h);

    for (const p of l) {
      const r = el(
        'div',
        'sc' + ((net ? mine && p.name === mine.name && p.key === me.key && team === me.team : p.id === me.id) ? ' me' : '')
      );
      r.append(
        face(p.key),
        el('b', '', p.name),
        el('span', '', p.level),
        el('span', 'k', p.kills),
        el('span', 'd', p.deaths)
      );
      for (const v of [p.assists, p.bounty || '', p.minions, `${p.caught} of ${p.caught + p.missed}`, p.ping != null ? p.ping + ' ms' : '']) {
        r.append(el('span', '', v));
      }
      if (ults) r.children[1].after(ults[p.id] != null ? ultOf(p.key, ults[p.id]) : el('span', 'ult'));
      out.push(r);
    }
  }
  s.replaceChildren(...out);
}

const gone = () => {
  death.clear();
  room = null;
  net = null;
  w = null;
  me = null;
  wire = null;
  calls++; // whatever the old line still says is not for us
  $('hud').hidden = true;
  history.replaceState(null, '', location.pathname);
};

let calls = 0; // goes up with every new line and when one is given up

function dial(code, kind) {
  const name = $('nick').value.trim() || 'Player';
  o.name = $('nick').value.trim();
  save();
  Snd.wake();
  joinNote = code ? 'Joining' : 'Opening a room';
  build();
  /* a second press while the first is still on its way: only the newest line counts, the other one is closed */
  if (wire) wire.close();
  const call = ++calls;
  const old = () => call !== calls;
  wire = Online.connect(
    `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
    { name, champ: o.champ, chroma: worn(o.champ), spells: o.spells, code, mode: kind },
    {
      line(open, end) {
        if (old()) return;
        if (open) {
          joinNote = '';
          return;
        }
        if (end) {
          if (room) {
            gone();
            joinNote = joinNote || 'The connection was lost';
            menu();
          }
          build();
          return;
        }
        if (net) {
          tell('Connection lost. Trying again', 'bad');
        } else {
          joinNote = 'Cannot reach the server. Trying again';
          build();
        }
      },
      bin(d) {
        if (net && !old()) {
          net.bin(d);
          if (!me && net.ready) {
            me = net.me;
            const same = swapped;
            swapped = false;
            ready();
            if (same) return bar();
            say(
              room && room.arena
                ? Items.SHELVES.length ? `Testing arena. The shop works anywhere, press ${Keys.name('p')}` : room && room.duel
                  ? `Press ${Keys.name('tab')} to pick another opponent`
                  : 'Testing arena. ' + shopHint()
                : shopHint()
            );
            play();
          }
        }
      },
      msg(m) {
        if (old()) return;
        if (m.k === 'in') {
          let seen = '';
          try {
            seen = sessionStorage.mobaVer;
            sessionStorage.mobaVer = m.ver;
          } catch {}
          if (window.VER && m.ver && m.ver !== VER && seen !== m.ver) {
            history.replaceState(null, '', '#' + m.code);
            return location.reload();
          }
          lanUrl = (/^(localhost|127\.|\[::1\])/.test(location.hostname) && m.lan) || '';
          try {
            sessionStorage.mobaRoom = JSON.stringify({ code: m.code, token: m.token });
          } catch {}
          history.replaceState(null, '', '#' + m.code);
        } else if (m.k === 'lobby') {
          const was = room && room.on;
          room = m;
          const map = { City: 'city', 'Train map': 'train', 'Drawn map': 'drawn', 'One lane': 'lane', 'Bot arena': 'duel' }[m.mapName];
          if (map && !m.on) Works.map(Moba.cleanMap(MAPS[map])); // so it is ready when the match starts
          if (was && !m.on) {
            net = null;
            if (!(w && w.over && me)) {
              if (w) joinNote = 'The match was ended';
              w = null;
              me = null;
              menu();
              return;
            }
          } else if (m.on) {
            joinNote = '';
          }
          if (mode === 'menu') build();
        } else if (m.k === 'go') {
          me = null;
          net = Online.Match(m, m.map, x => wire.send(x));
          w = net.w;
          if (mode === 'play') swapped = true;
        } else if (m.k === 'map') {
          if (net) {
            const e = net.map(m);
            if (e) say(e, 'red');
            ground();
            panel.sync();
          }
        } else if (m.k === 'tune') {
          if (net) {
            net.tune(m);
            if (me) bar();
            if (shopOpen) shop(true);
            panel.sync();
          }
        } else if (m.k === 'clock') {
          if (net) {
            net.clock(m);
            panel.sync();
          }
        } else if (m.k === 'can') {
          if (net) {
            net.can = m.can;
            panel.draw();
          }
        } else if (m.k === 'note') {
          if (net && mode === 'play') {
            say(m.s, m.bad ? 'red' : '');
            if (m.bad) Snd.play('no');
          } else {
            joinNote = m.s;
            build();
          }
        } else if (m.k === 't') {
          if (net) {
            net.text(m);
            if (net.bag && me) {
              net.bag = false;
              bar();
            }
          }
        } else if (m.k === 'bad') {
          joinNote = m.s;
          if (m.gone) {
            gone();
            menu();
          } else {
            build();
          }
        }
      }
    }
  );

  try {
    const s = JSON.parse(sessionStorage.mobaRoom || 'null');
    if (s && s.code === code) wire.setToken(s.token);
  } catch {}
}

function leave() {
  if (wire) {
    wire.send({ k: 'bye' });
    wire.close();
  }
  try {
    delete sessionStorage.mobaRoom;
  } catch {}
  gone();
  joinNote = '';
  $('ttl').textContent = $('sub').textContent = '';
  recap.set(null);
  menu();
}

let list = null;

async function look() {
  if (!window.ONLINE || room || mode !== 'menu' || document.hidden) return;
  try {
    list = await (await fetch('/rooms', { cache: 'no-store' })).json();
  } catch {
    list = null;
  }
  if (!room && mode === 'menu') rooms();
}

setInterval(look, 3000);

function rooms() {
  const b = $('rooms');
  b.hidden = !!room || !window.ONLINE;
  if (b.hidden) return;
  const sig = JSON.stringify(list);
  if (b.dataset.s === sig) return;
  b.dataset.s = sig;
  const rows = (list || []).map(q => {
    const d = el('div', 'rw');
    const full = q.n >= q.max;
    const j = el('button', 'btn', full ? 'Full' : 'Join');
    j.disabled = full;
    j.onclick = () => dial(q.code);
    d.append(
      el('b', '', `${q.host}'s ${q.duel ? 'bot arena' : q.mode === 'practice' ? 'practice' : 'match'}`),
      el('span', '', `${q.n} of ${q.max}${q.on ? ', playing' : ', waiting'}${q.lanes === 1 ? ', one lane' : ''}`),
      j
    );
    return d;
  });
  b.replaceChildren(...(rows.length ? rows : [el('p', 'mut', list ? 'No open rooms right now' : 'Looking for rooms')]));
}

const crew = t => {
  const d = el('div', 'team');
  d.append(el('div', 'th2' + (t ? ' r' : ''), t ? 'Red team' : 'Blue team'));
  return d;
};

const seat = (p, note) => {
  const d = el('div', 'seat' + (p ? (p.id === room.you ? ' me' : '') : ' none'));
  if (p) d.append(face(p.champ), el('b', '', p.name));
  d.append(el('span', '', note));
  return d;
};

/* a bot in the lobby: the host picks who it plays, everybody else reads it. '' is random */
const botSeat = (key, f) => {
  const d = el('div', 'seat');
  const level = Bots.SKILL[room.skill].name.toLowerCase();
  d.append(key ? face(key) : el('i', 'face any', '?'), el('b', '', 'Bot'));
  if (!f) {
    d.append(el('span', '', `${key ? CHAMPS[key].name : 'Random champion'}, ${level}`));
    return d;
  }
  const s = el('select', 'drop');
  s.setAttribute('aria-label', 'Champion of this bot');
  for (const k of ['', ...Moba.ROSTER]) {
    const q = el('option', '', k ? CHAMPS[k].name : 'Random champion');
    q.value = k;
    q.selected = k === key;
    s.append(q);
  }
  s.onchange = () => f(s.value);
  d.append(s);
  return d;
};

function together() {
  const box = $('net');
  const host = room && room.host === room.you;
  const prac = room && room.mode === 'practice';
  const I = room && room.all.find(p => p.id === room.you);
  $('netsec').hidden = !window.ONLINE;
  $('go').hidden = room ? !host || room.on : !!window.ONLINE;
  /* online, the big button only starts a room's match. Playing alone is gone */
  $('go').textContent = room
    ? room.duel
      ? 'Start fight'
      : prac
      ? 'Start practice'
      : 'Start match'
    : w
      ? 'Start a new practice'
      : window.ONLINE
        ? 'Practice alone'
        : 'Start practice';
  $('resume').textContent =
    room && room.arena
      ? 'Back to the arena'
      : w && (!net || net.mode === 'practice')
        ? 'Back to practice'
        : 'Back to match';
  $('mapsec').hidden = !!room;
  rooms();
  if (!window.ONLINE) return;

  $('nick').disabled = !!room && !room.arena;
  $('nickrow').hidden = !!room;
  $('netnote').textContent = joinNote;
  if (!room) {
    box.replaceChildren();
    return;
  }

  if (room.arena) {
    const lv = el('button', 'btn stop', 'Leave');
    lv.onclick = leave;
    const top = el('div', 'wrap');
    top.append(el('span', 'code', 'Testing arena'), lv);
    const who = el('div', 'teams');
    for (const t of [0, 1]) {
      const d = crew(t);
      const l = room.all.filter(q => q.team === t);
      for (const p of l) d.append(seat(p, p.here ? '' : 'away'));
      if (!l.length) d.append(seat(null, 'Nobody yet'));
      who.append(d);
    }
    box.replaceChildren(
      top,
      who,
      el(
        'p',
        'mut',
        'Everyone who opens this link lands here. Pick another champion below to swap. Switch sides is in the testing tools.'
      )
    );
    return;
  }

  const set = m => wire.send({ k: 'room', ...m });
  const url = (lanUrl || location.origin) + '/#' + room.code;
  const top = el('div', 'wrap');
  const cp = el('button', 'btn', 'Copy invite link');
  const link = el('span', 'link', url);
  cp.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      cp.textContent = 'Copied';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(link);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      cp.textContent = 'Press Ctrl C';
    }
  };
  const lv = el('button', 'btn stop', 'Leave');
  lv.onclick = leave;
  top.append(el('span', 'code', room.code), cp, lv);
  if (host && room.on) {
    const st = el('button', 'btn', prac ? 'End practice' : 'End match');
    st.onclick = () => wire.send({ k: 'stop' });
    top.append(st);
  }
  if (!host && !room.on) {
    const b = el('button', 'btn' + (I.ready ? ' on' : ' go'), I.ready ? 'Ready' : 'Press when ready');
    b.setAttribute('aria-pressed', I.ready);
    b.onclick = () => wire.send({ k: 'ready', v: !I.ready });
    top.append(b);
  }

  const pick = (n, opts, v, f, drop) => {
    const d = el('div', 'opt');
    if (drop || opts.length > 4) {
      const s = el('select', 'drop');
      for (const [k, t] of opts) {
        const q = el('option', '', t);
        q.value = String(k);
        q.selected = k === v;
        s.append(q);
      }
      s.onchange = () => f(opts.find(q => String(q[0]) === s.value)[0]);
      d.append(el('span', 'mut', n), s);
      return d;
    }
    const s = el('div', 'seg');
    for (const [k, t] of opts) {
      const b = el('button', k === v ? 'on' : '', t);
      b.setAttribute('aria-pressed', k === v);
      b.onclick = () => f(k);
      s.append(b);
    }
    d.append(el('span', 'mut', n), s);
    return d;
  };
  const yes = [[true, 'Yes'], [false, 'No']];
  const o0 = el('div', 'opts');

  if (host) {
    if (!room.on && !room.duel) {
      o0.append(
        pick('Mode', [['match', 'Match'], ['practice', 'Practice']], room.mode, k => set({ mode: k })),
        pick(
          'Map',
          mapList(),
          (mapList().find(
            ([k, n]) =>
              n === room.mapName ||
              (k === 'city' && room.mapName === 'City') ||
              (k === 'drawn' && room.mapName === 'Drawn map')
          ) || [])[0],
          k =>
            wire.send(
              k === 'mine'
                ? { k: 'map', doc: o.custom, name: 'Edited map' }
                : k.startsWith('saved:')
                  ? { k: 'map', doc: savedDoc(k), name: (mapList().find(q => q[0] === k) || [])[1] }
                  : { k: 'map', key: k }
            ),
          true
        )
      );
    }
    if (prac) {
      o0.append(pick('Tools for', [[true, 'Everyone'], [false, 'Only me']], room.open, v => set({ open: v })));
    }
    if (!room.on && !room.duel) o0.append(pick('Bots fill up to', [[0, 'No bots'], [1, '1v1'], [2, '2v2'], [3, '3v3']], room.bots, v => set({ bots: v })));
    if (!room.on && room.bots) o0.append(pick('Bot difficulty', Object.entries(Bots.SKILL).map(([k, s]) => [k, s.name]), room.skill, v => set({ skill: v })));
    o0.append(pick('Show in the room list', yes, room.listed, v => set({ listed: v })));
  } else {
    o0.append(
      el(
        'p',
        '',
        `${prac ? 'Practice' : 'Match'}. ${room.mapName}${room.duel ? '' : `, ${room.lanes} ${room.lanes === 1 ? 'lane' : 'lanes'}`}.${prac ? (room.open ? ' Everyone can use the tools.' : ' Only the host can use the tools.') : ''}${room.bots ? ` Bots fill up to ${room.bots}v${room.bots}, ${Bots.SKILL[room.skill].name.toLowerCase()}.` : ''}`
      )
    );
  }

  const nt = room.tuned;
  const mineN = Object.keys(o.tune).length;
  if (!room.on && (nt || (host && mineN))) {
    const d = el('div', 'opt');
    d.append(el('span', 'mut', 'Numbers'), el('span', '', nt ? `${nt} changed` : 'Standard'));
    if (host && mineN) {
      const b = el('button', 'btn', `Use my ${mineN} changed`);
      b.onclick = () => wire.send({ k: 'tune', all: o.tune });
      d.append(b);
    }
    if (host && nt) {
      const b = el('button', 'btn', 'Back to standard');
      b.onclick = () => wire.send({ k: 'tune', all: {} });
      d.append(b);
    }
    o0.append(d);
  }

  const teams = el('div', 'teams');
  for (const t of [0, 1]) {
    const c = crew(t);
    const mine = room.all.filter(p => p.team === t);
    let canSwitch = !room.on && I && I.team !== t && mine.length < 3;
    const toSide = () => {
      const d = seat(null, '');
      const b = el('button', 'btn', 'Switch to this side');
      b.onclick = () => wire.send({ k: 'team', v: t });
      d.replaceChildren(b);
      return d;
    };
    for (let i = 0; i < 3; i++) {
      const p = mine[i];
      if (p) {
        const d = seat(
          p,
          [p.id === room.host ? 'host' : p.ready && !room.on ? 'ready' : '', p.here ? '' : 'away']
            .filter(Boolean)
            .join(', ')
        );
        if (host && p.id !== room.you) {
          const k = el('button', 'kick', 'Remove');
          k.setAttribute('aria-label', `Remove ${p.name}`);
          k.onclick = () => wire.send({ k: 'kick', id: p.id });
          d.append(k);
        }
        c.append(d);
      } else if (room.duel ? !i && !mine.length : i < room.bots) {
        const key = room.duel ? room.foe : room.picks[t][i];
        c.append(botSeat(key, host && !room.on && (v => set(room.duel ? { foe: v } : { pick: { t, i, v } }))));
      } else if (canSwitch) {
        canSwitch = false;
        c.append(toSide());
      } else {
        c.append(seat(null, 'Empty'));
      }
    }
    if (canSwitch) c.append(toSide()); // every seat has a bot
    teams.append(c);
  }

  const others = room.all.filter(p => p.id !== room.host);
  const rd = others.filter(p => p.ready).length;
  box.replaceChildren(
    top,
    link,
    ...(lanUrl ? [el('span', 'mut', 'This link works for people on your network.')] : []),
    o0,
    teams,
    el(
      'p',
      'mut',
      room.on
        ? `${prac ? 'Practice' : 'A match'} is running.`
        : host
          ? others.length
            ? `${rd} of ${others.length} ready. You can start at any time.`
            : 'You are the host. Send the link, or start and let people join later.'
          : 'Waiting for the host to start. Pick your champion below.'
    )
  );
}

let swapped = false,
  lanUrl = '';

/* where you are, said plainly: a sign at the top of the menu column, the menu dimmed over a match, a chip in the match
   and the browser tab */
function where() {
  const live = w && !w.over;
  const over = w && w.over;
  const host = room && room.host === room.you;
  const prac = room && room.mode === 'practice';
  const [t, s, c] =
    mode === 'play'
      ? [
          room ? (room.arena ? 'Testing arena' : `${room.duel ? 'Bot arena, room' : room.mapName === 'One lane' ? 'One lane, room' : prac ? 'Practice room' : 'Match'} ${room.code}`) : 'Practice alone',
          '',
          room ? (room.arena ? 'tool' : 'ink') : 'slate'
        ]
      : over
        ? ['Match over', 'Pick a champion and play again', $('ttl').textContent === 'Defeat' ? 'red' : 'blue']
        : room && room.arena
          ? live
            ? ['Testing arena, menu', `The arena keeps going behind this. Press ${Keys.name('m')} to go back`, 'tool']
            : ['Testing arena', 'Joining', 'tool']
          : room && !room.on
            ? [
                `Lobby, room ${room.code}`,
                host ? 'You are the host. Start when everyone is in' : 'Waiting for the host to start',
                'teal'
              ]
            : room
              ? [
                  `${prac ? 'Practice' : 'Match'} menu`,
                  `The ${prac ? 'practice' : 'match'} keeps going behind this. Press ${Keys.name('m')} to go back`,
                  'slate'
                ]
              : live
                ? ['Paused', `Your practice waits here. Press ${Keys.name('m')} to go back`, 'slate']
                : ['Main menu', '', 'ink'];

  if (mode === 'play') {
    const c2 = $('where2');
    c2.textContent = t;
    c2.style.background = `var(--${c})`;
    document.title = `${t} - League 3`;
    return;
  }

  $('wt').textContent = t;
  $('ws').textContent = s;
  $('menu').style.setProperty('--c', `var(--${c})`);
  $('menu').classList.toggle('over', !!w && mode === 'menu');
  document.title = `${t} - League 3`;
}

/* the picked champion's abilities. Point at one to read it */
function skills() {
  const s = $('skills');
  const key = o.champ + worn(o.champ); // another weapon of Rook's has other words
  if (s.dataset.k === key) return;
  s.dataset.k = key;
  const c = CHAMPS[o.champ];
  /* what she is played with from the start: some abilities come in two kinds, like in Tips.get */
  const two = a => (c.kit[a + 'Kind'] || c.kit.vKind) === 2;
  const said = ((c.worn && c.worn[worn(o.champ)]) || {}).text || {};
  const words = a => (two(a) && (said[a + '2'] || c[a + '2'])) || said[a] || c[a];
  const waits = a => ((two(a) && c.cd2 && c.cd2[a]) || c.cd[a])[0];
  const h = el('h3');
  const say = el('p');
  const row = el('div', 'sk');
  const [kind, ...rest] = c.role.split('. ');

  const read = (b, a) => {
    for (const q of row.children) q.classList.toggle('on', q === b);
    h.replaceChildren(words(a)[0], el('span', '', a === 'passive' ? 'Passive' : waits(a) + ' s' + (c.cost[a][0] ? `, ${c.cost[a][0]} mana` : '')));
    say.textContent = words(a)[1];
  };

  row.append(
    ...['passive', 'q', 'w', 'e', 'r'].map(a => {
      const b = el('button');
      const p = el('i', 'pic');
      p.style.backgroundImage = icon((two(a) && c.pics2 && c.pics2[a]) || o.champ + '.' + a);
      if (a !== 'passive') {
        const b = el('b', '', Keys.short(a));
        b.dataset.k = a;
        p.append(b);
      }
      b.setAttribute('aria-label', words(a)[0]);
      b.append(p);
      b.onpointerenter = b.onfocus = b.onclick = () => read(b, a);
      return b;
    })
  );

  if (c.bare) {
    s.replaceChildren(el('p', '', 'No abilities yet. Only basic attacks work.'));
  } else {
    s.replaceChildren(row, h, say);
    read(row.children[0], 'passive');
  }
  $('champ').replaceChildren(
    el('span', 'kind ' + kind.toLowerCase(), kind),
    el('h2', '', c.name),
    el('p', '', rest.join('. '))
  );
  if (Splash.has(o.champ)) {
    const b = el('button', 'btn seeart', 'Splash art'); // only where the list on the right does not fit
    const k = o.champ;
    b.onclick = () => Splash.show(k);
    $('champ').append(b);
  }
}

/* summoner spells in the menu: a row for D and one for F. Picking the one the other key has swaps them */
function spells(fixed) {
  const s = $('spells');
  const key = o.spells.join() + (fixed ? 1 : 0);
  if (s.dataset.k === key) return;
  s.dataset.k = key;
  const tip = el('p');
  const read = v => {
    const t = Tips.spell(v, '', 1);
    tip.replaceChildren(el('b', '', t.name + '. '), t.text);
  };

  const row = (slot, i) => {
    const r = el('div', 'spl');
    r.append(el('b', 'slot', slot));
    for (const v of Moba.SPELL) {
      const b = el('button');
      b.style.backgroundImage = icon('spell.' + v);
      b.title = Moba.SPELL_NAME[v];
      b.setAttribute('aria-label', `${slot}: ${Moba.SPELL_NAME[v]}`);
      b.setAttribute('aria-pressed', o.spells[i] === v);
      b.classList.toggle('on', o.spells[i] === v);
      b.disabled = fixed;
      b.onpointerenter = b.onfocus = () => read(v);
      b.onclick = () => {
        b.blur();
        pickSpell(i, v);
      };
      r.append(b);
    }
    return r;
  };

  s.replaceChildren(el('h3', '', 'Summoner spells'), row('D', 0), row('F', 1), tip);
  read(o.spells[0]);
}

/* Rook's weapon and coat in the menu, for a champion who has such a choice (chromas.js) */
function colors(fixed) {
  const s = $('chromas');
  const k = o.champ;
  const on = worn(k);
  const key = k + on + (fixed ? 1 : 0);
  if (s.dataset.k === key) return;
  s.dataset.k = key;
  if (!Chromas.has(k)) return s.replaceChildren();
  const h = el('h3', '', 'Weapon');
  h.append(el('span', '', Chromas.nameOf(k, on)));
  const row = el('div', 'chr');
  row.append(...Chromas.buttons(k, on, pickChroma, fixed));
  s.replaceChildren(h, row);
  if (!Chromas.LIST[k].coat) return;
  const coat = el('div', 'chr');
  coat.append(...Chromas.buttons(k, on, pickChroma, fixed, true));
  s.append(el('h3', '', 'Coat'), coat);
}

function pickChroma(n) {
  if (room && room.on && !room.arena && !room.duel) return;
  if (w && me && !w.over && me.key === o.champ) {
    ask({ k: 'pt', a: 'chroma', n }); // you are in a match behind this menu: it changes there too
  } else {
    o.chromas = { ...o.chromas, [o.champ]: n };
    save();
    if (room) wire.send({ k: 'chroma', v: n });
  }
  build();
}

function pickSpell(i, v) {
  const a = o.spells.slice();
  if (a[1 - i] === v) a[1 - i] = a[i];
  a[i] = v;
  if (room && (room.arena || room.duel) && room.on) {
    ask({ k: 'pt', a: 'spells', d: a[0], f: a[1] });
    return build();
  }
  if (room && room.on) return;
  o.spells = a;
  save();
  if (wire) wire.hello.spells = a;
  if (room) wire.send({ k: 'spells', v: a });
  build();
}

function pickChamp(k) {
  if (room && (room.arena || room.duel) && room.on) {
    ask({ k: 'pt', a: 'champ', key: k });
    return build();
  }
  if (room && room.on) return;
  o.champ = k;
  save();
  if (room) wire.send({ k: 'champ', v: k, c: worn(k) });
  build();
}

function build() {
  // nobody changes champion in the middle of a match
  together();
  where();
  const fixed = !!room && room.on && !room.arena && !room.duel;

  if (!$('cols').children.length) {
    for (const k of Object.keys(CHAMPS)) { // the unfinished ones too: they only show in the testing arena
      const b = el('button', 'pick');
      b.dataset.k = k;
      b.append(face(k), CHAMPS[k].name);
      b.onclick = () => pickChamp(k);
      $('cols').append(b);
    }
    Splash.start({ keys: Moba.ROSTER, name: k => CHAMPS[k].name, face, pick: pickChamp }); // the same choice, as a list of splash arts on the right
  }

  for (const b of $('cols').children) {
    b.classList.toggle('on', b.dataset.k === o.champ);
    b.setAttribute('aria-pressed', b.dataset.k === o.champ);
    b.disabled = fixed;
    b.hidden = !!CHAMPS[b.dataset.k].dev && !(room && room.arena && room.on);
  }
  Splash.set(o.champ, fixed);
  skills();
  colors(fixed);
  spells(fixed);

  const list = room ? [['city', 'City']] : mapList();
  if (!room && !list.some(q => q[0] === o.map)) o.map = 'city';
  {
    const s = el('select', 'drop');
    for (const [k, n] of list) {
      const q = el('option', '', n);
      q.value = k;
      q.selected = o.map === k;
      s.append(q);
    }
    s.onchange = () => {
      o.map = s.value;
      save();
      build();
    };
    $('maps').replaceChildren(s);
  }
  if (!$('mapnote').dataset.hold) {
    $('mapnote').textContent =
      o.map === 'mine'
        ? 'Your last edited or pasted map, kept in this browser.'
        : String(o.map).startsWith('saved:')
          ? 'A map you saved in the map editor, kept in this browser.'
          : o.map === 'drawn'
            ? 'The example map drawn in the map editor.'
            : o.map === 'lane'
              ? 'One straight lane with towers and no jungle.'
            : 'Streets, alleys and a railway down the middle.';
  }
  delete $('mapnote').dataset.hold;

  const sl = (box, label, min, max, step, get, set, f) => {
    const l = el('label', 'sl');
    const i = el('input');
    const out = el('output');
    Object.assign(i, { type: 'range', min, max, step });
    i.id = 's-' + label.replace(/\W/g, '');
    i.value = get();
    const sh = () => {
      i.style.setProperty('--p', ((i.value - min) / (max - min)) * 100 + '%');
      out.textContent = f(+i.value);
    };
    i.oninput = () => {
      set(+i.value);
      sh();
      save();
    };
    sh();
    l.append(el('span', '', label), i, out);
    box.append(l);
  };

  if (W3) {
    const now = W3.moodName();
    $('moods').replaceChildren(
      ...Object.keys(W3.MOODS).map(n => {
        const b = el('button', now === n ? 'on' : '', n);
        b.onclick = () => {
          W3.setMood(n);
          build();
        };
        return b;
      })
    );
  }

  $('pics').replaceChildren(
    ...[['auto', 'Auto'], ['sharp', 'Sharp'], ['fast', 'Fast']].map(([k, n]) => {
      const b = el('button', (o.pic || 'auto') === k ? 'on' : '', n);
      b.onclick = () => {
        o.pic = k;
        save();
        if (W3) W3.quality(k);
        build();
      };
      return b;
    })
  );

  lookList();

  $('clicks').replaceChildren(
    ...Object.entries(Clicks.MARKS).map(([k, M]) => {
      const b = el('button', Clicks.markOf(o.click) === M ? 'on' : '', M.name);
      b.onclick = () => {
        o.click = k;
        save();
        build();
      };
      return b;
    })
  );

  $('hpbars').replaceChildren(
    ...Object.entries(HpBars.LOOKS).map(([k, l]) => {
      const b = el('button', HpBars.lookOf(o.bars) === l ? 'on' : '', l.name);
      b.type = 'button';
      b.onclick = () => {
        o.bars = k;
        save();
        build();
      };
      return b;
    })
  );
  $('cursors').replaceChildren(
    ...Object.entries(Clicks.CURSORS).map(([k, C]) => {
      const b = el('button', Clicks.cursorOf(o.cursor) === C ? 'on' : '', C.name);
      b.onclick = () => {
        o.cursor = k;
        save();
        cursor(cur, 1);
        build();
      };
      return b;
    })
  );

  const op = $('opts');
  op.replaceChildren(
    ...[['range', 'Attack range ring'], ['circles', 'Circles under champions'], ['hold', 'Full screen keeps the mouse inside'], ['fps', 'Show frames per second']].map(([k, n]) => {
      const b = el('button', 'ln' + (o[k] ? ' on' : ''));
      b.append(el('span', '', n));
      const t = el('span', 'track');
      t.append(el('i'));
      b.append(t);
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', o[k]);
      b.onclick = () => {
        o[k] = !o[k];
        save();
        build();
      };
      return b;
    })
  );
  sl(
    op,
    'Sound',
    0,
    100,
    5,
    () => o.vol,
    v => {
      o.vol = v;
      Snd.vol = v;
    },
    v => (v ? v + '%' : 'Off')
  );
  sl(
    op,
    'Mouse speed',
    30,
    250,
    5,
    () => o.sens,
    v => {
      o.sens = v;
    },
    v => v + '%'
  );
}

$('paste').addEventListener('input', e => {
  const t = e.target.value.trim();
  const note = m => {
    $('mapnote').textContent = m;
    $('mapnote').dataset.hold = 1;
  };
  if (!t) return;
  let d;
  try {
    d = JSON.parse(t);
  } catch {
    return note('That does not look like map settings. Use Copy settings in the map maker.');
  }

  try {
    const full = Moba.cleanMap({ ...MAPS.city, ...d, pins: d.pins || [], edits: d.edits || [] });
    const m = Moba.loadMap(full);
    if (!m.towers.length) throw 0;
    o.custom = full;
    o.map = 'mine';
    save();
    e.target.value = '';
    note(`Loaded: ${m.lanes} lanes, ${m.towers.length / 2} buildings per team, ${m.camps.length} camps and pits.`);
    build();
  } catch {
    note('Those settings did not make a playable map.');
  }
});

/* ---------- drawing helpers ---------- */
const circ = (x, y, r, n = 48, z = 0, a0 = 0, a1 = 6.2832) => {
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const q = P(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
    if (i) {
      g.lineTo(q[0], q[1]);
    } else {
      g.moveTo(q[0], q[1]);
    }
  }
};

let halo = false; // a dark edge under every line, so white reads on the green lanes

const st = (c, lw = 1.5, d) => {
  if (halo) {
    g.strokeStyle = 'rgb(0 0 0/.55)';
    g.lineWidth = lw + 2.5;
    if (d) g.setLineDash(d);
    g.stroke();
    if (d) g.setLineDash([]);
  }
  g.strokeStyle = C[c] || c;
  g.lineWidth = lw;
  if (d) {
    g.setLineDash(d);
    g.stroke();
    g.setLineDash([]);
  } else {
    g.stroke();
  }
};

const fill = (c, a = 1) => {
  g.globalAlpha *= a;
  g.fillStyle = C[c] || c;
  g.fill();
  g.globalAlpha /= a;
};

const line = (a, b, c, lw) => {
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
  st(c, lw);
};

/* more: what only a champion's bar shows, for the looks in hpbars.js */
function hp(u, x, y, z, W, H, c, seg, more) {
  const nr = near();
  const look = HpBars.lookOf(o.bars);
  const q = over(u, x, y, z);
  const X = Math.round(q[0] - (W * nr) / 2);
  const Y = Math.round(q[1]);
  const sh = u.shield || 0;
  const s = u.max > 4000 ? 500 : u.max > 2500 ? 200 : 100; // health for each tick
  const S = { w: W, h: H, hp: Math.max(0, u.hp), max: u.max, shield: sh, was: Hurt.at(u, w.t).v, tone: c, seg: seg ? s : 0 };
  g.save();
  g.translate(X, Y);
  g.scale(nr, nr);
  if (more) look.champ(g, Object.assign(S, more));
  else look.small(g, S);
  /* what was just lost lights up, then shrinks away (hurtbar.js). The looks that lean draw it themselves */
  if (look.straight) Hurt.draw(g, u, w.t, { x: 0, y: 0, w: W, h: H, tot: Math.max(u.max, u.hp + sh), big: seg }, c);
  g.restore();
  return [X, Y];
}

const dots = (h) => {
  for (let i = 0; i < 3; i++) {
    const q = w.t * 5 + i * 2.09;
    g.beginPath();
    g.arc(h[0] + Math.cos(q) * 24, h[1] + Math.sin(q) * 7, 5, 0, 7);
    fill('yel');
  }
};

/* a purple bubble with a shaking exclamation mark: feared */
const scared = ([X, Y]) => {
  const s = Math.sin(w.t * 45) * 1.5;
  g.beginPath();
  g.arc(X, Y, 14, 0, 7);
  g.fillStyle = '#2a0b57';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#a877ff';
  g.stroke();
  g.fillStyle = '#ffffff';
  g.fillRect(X - 2 + s, Y - 8, 4, 9);
  g.fillRect(X - 2 + s, Y + 4, 4, 4);
};

/* ---------- what is drawn over the 3D picture: bars and names ---------- */
const hue = c => C[c] || c;
const HIGH = { melee: 78, caster: 74, cannon: 104, super: 130 };

/* A champion's health bar: at least `least` over the street, and always `gap` over how high he comes up on the screen (W3.reach).
   Most champions get `least`, only the ones that reach far up get more */
const BAR = { least: 290, gap: 50 };
/* a spot this far up the screen and this high looks as high as this, seen from the normal camera */
const RISE = { s: Math.sin((56 * Math.PI) / 180), c: Math.cos((56 * Math.PI) / 180) };
const rise = (y, z) => {
  const v = (y * RISE.s + z * RISE.c) / (D0 + y * RISE.c - z * RISE.s);
  return (v * D0) / (RISE.c + v * RISE.s);
};
const barOf = u => Math.max(BAR.least, u.prop ? 0 : W3.reach(u.key, rise) + BAR.gap);

const highOf = u =>
  u.kind === 'champ'
    ? barOf(u) * (u.sz || 1)
    : u.kind === 'minion'
      ? HIGH[u.type]
      : u.kind === 'monster'
        ? u.k.tall + (u.k.boss ? 120 : 50)
        : u.type === 'nexus'
          ? 480
          : 400;

/* The higher something is the closer it is to the camera, so at its own height a bar slides off to the side when the picture moves.
   So it is drawn as high as z, but straight over the body on the screen: over the spot midOf() high. Towers are as high as their bars */
const midOf = u => (u.z || 0) + (u.kind === 'champ' ? 110 * (u.sz || 1) : highOf(u) * (u.kind === 'building' ? 1 : .4));
const over = (u, x, y, z) => {
  const q = P(x, y, z);
  q[0] = P(x, y, midOf(u))[0];
  return q;
};
/* the same for something in the 3D picture: where to put it so that, z high, it shows straight over the spot h high */
const beside = (x, y, z, h) => {
  const d = (y - cam.y) * PC + DD;
  return cam.x + ((x - cam.x) * Math.max(350, d - z * PS)) / Math.max(350, d - h * PS);
};

/* how high something has to be to show over a health bar, this many units and pixels over it. The same at every zoom: P() the other way round */
const aboveBar = (u, x, y, units, px) => {
  const [, Y, q] = P(x, y, highOf(u) + (u.z || 0));
  const up = (VH / 2 - Y + px + units * q) / F;
  const dy = y - cam.y;
  return (up * (dy * PC + DD) - dy * PS) / (PC + up * PS);
};

/* where to put something in the 3D picture that belongs to a health bar: the stun chicks, the heart, the eyes, Tarot's cards. units and px
   over the bar (below 0: under it), and in the middle of it everywhere on the screen, because it stands over the same spot of the body.
   nearer: so much closer to the camera, on the very same spot of the picture. k: multiply its size with this, so it does not look bigger */
const mount = (u, x, y, units, px, nearer = 0) => {
  const z = aboveBar(u, x, y, units, px);
  const at = { x: beside(x, y, z, midOf(u)), y, z, k: 1 };
  if (!nearer) return at;
  const to = [cam.x - at.x, cam.y - DD * PC - y, DD * PS - z]; // to the camera
  const f = Math.min(.5, nearer / Math.hypot(...to));
  return { x: at.x + to[0] * f, y: y + to[1] * f, z: z + to[2] * f, k: 1 - f };
};

const word = (t, x, y, c = C.fg) => {
  g.font = '700 14px Overpass,Arial,sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = '#000';
  g.strokeText(t, x, y);
  g.fillStyle = c;
  g.fillText(t, x, y);
};

// when somebody was last in the middle of an ability, for the bar under their health
const timer = new WeakMap();
const casting = new WeakMap();

function bars(u, x, y) {
  const z = highOf(u) + (u.z || 0);
  const mine = u === me;
  /* stunned is drawn by fx/dizzy.js */
  const free = !(u.stun > 0);
  const mark = over(u, x, y, z + (u.kind === 'champ' ? 60 : 30));
  if (free && u.up > 0) dots(mark);
  else if (free && u.charm && u.charm.fear) scared(mark);
  if (u.kind === 'minion') {
    return hp(u, x, y, z, u.type === 'super' ? 78 : 54, 4, u.team ? 'red' : 'blu');
  }
  if (u.kind === 'monster') {
    return hp(
      u,
      x,
      y,
      z,
      u.k.boss ? 170 : u.k.buff ? 110 : u.type === 'pup' ? 48 : 70,
      u.k.boss ? 10 : 6,
      'yel',
      u.k.boss || u.k.buff
    );
  }

  if (u.kind === 'building') {
    if (u.gone) return;
    const b = hp(u, x, y, z, 140, 9, u.team ? 'red' : 'blu', 0);
    if (!w.open(u) && u.team && near() > .7) word('Protected', b[0] + 70, b[1] - 7, C.mut);
    return;
  }

  const look = HpBars.lookOf(o.bars);
  const tone = mine ? 'grn' : u.team === 0 ? 'blu' : 'red';
  const full = near() >= .9; // from far away only the bar itself
  const q = over(u, x, y, z);
  if ((net || u.bot) && near() > .45) {
    word(u.name, q[0], q[1] - look.up);
    const gold = bountyOf(u);
    if (gold) word(gold + ' gold', q[0], q[1] - look.up - 17, C.yel); // the bounty on them
  }

  /* an execute line, like Pyke's: Ike's R kills enemies below it */
  const H = me && u.team !== me.team && !u.dead && w.hook && w.hook(me);
  const exec = (H && H.exec && H.exec(me)) || 0;
  const glow = u.hp < u.max * exec ? HpBars.pulse(w.t) : 0; // in reach of the execute: the bar glows red, pulsing

  /* every move with a cast time fills a bar until it goes off. It stays full and white for a blink, so even a quick one
     can be seen. eUp, wUp, fin: Gimbal's E, W and last shot wind up while he moves, with the same quick bar */
  const c = u.cast || u.eUp || u.wUp || u.fin;
  const seen = casting.get(u);
  const cast = full && c && c.d < 5 ? clamp((c.t + al * TICK) / c.d, 0, 1) : 0;
  if (cast) casting.set(u, { at: w.t, k: cast });
  const done = full && !cast && !!seen && w.t - seen.at < .07 && seen.k > .85;

  // your own attack timer is above it and never hidden, so it is clear that a spell does not restart it
  let atk = null;
  if (full && mine && u.atk > 0) {
    const was = timer.get(u) || { atk: 0, k: 0 };
    /* getting faster halfway never moves it back */
    atk = Math.max(u.atk <= was.atk ? was.k : 0, 1 - clamp(u.atk * w.rate(u), 0, 1));
    timer.set(u, { atk: u.atk, k: atk });
  }
  const pips = u.key === 'clobber' && u.force > 0 ? u.force : 0;
  /* Crow's shots, for everybody to count. load: how far a reload is, last: the special bullet waits in the last one */
  const mag = full && u.key === 'crow' && !u.dead && !(u.crL > 0) /* then fx/crow-r.js counts */ ? u.crP > 0 && !Crow.six(u) ? { n: u.crP, of: Math.round(u.def.kit.qPMag), load: 0 } /* the pistol of her second Q */ : { n: u.crN ?? Crow.size(u), of: Crow.size(u), load: u.crT > 0 ? clamp(1 - u.crT / u.def.kit.pLoad, .01, 1) : 0 } : null;
  const named = net || u.bot;

  hp(u, x, y, z, 110, 10, tone, 1, { level: u.level, exec, ex: glow, cast, done, atk, pips, mag, mana: u.manaMax > 0 ? clamp(u.mana / u.manaMax, 0, 1) : null, named, full });
}

/* ---------- marks on the street, under everyone's feet ---------- */
function feet(u, x, y, t) {
  const foe = u === hover && u.team !== 0;
  const r = u.r;
  const aimed = me.order && me.order.t === u && !GimbalLock.hides(me, u);
  /* Gimbal's lock-on replaces this ring when a new look is picked */
  if (u.kind === 'building') {
    if (u.gone) {
      if (u.type === 'inhib') {
        pen.circ(x, y, r + 20, 40, 0, 1.57, 1.57 + 6.283 * (1 - u.back / w.num.rules.inhibDown));
        pen.st(hue(u.team ? 'red' : 'blu'), 4);
      }
      return;
    }
    if (u.range && (u.tgt === me || (u.team && dist(u, me) < 1150 && !me.dead))) {
      pen.circ(x, y, u.range + r, 90);
      pen.st(hue(u.tgt === me || u.team ? 'red' : 'blu'), u.tgt === me ? 4 : 2, u.tgt === me ? null : [6, 6]);
    }
    if (foe) {
      pen.circ(x, y, r + 12, 32);
      pen.st(C.red, 4);
    }
    return;
  }

  const k = 1 - clamp((u.z || 0) / 600, 0, .6);
  if (!(u.key === 'gimbal' && W3 && W3.svShade(pen, u, x, y, k))) {
    pen.circ(x, y, r * .85 * k, 20);
    pen.fill('#0a0c1c', .38 * k);
  }
  if (o.circles && (foe || aimed)) {
    pen.circ(x, y, r + 8, 28);
    pen.st(C.red, aimed ? 4 : 2.5, aimed ? null : [5, 5]);
  }

  if (u.kind === 'champ') {
    if (o.circles) {
      pen.circ(x, y, r, 32);
      pen.st(hue(u === me ? 'fg' : u.team ? 'red' : 'blu'), u === me ? 3.5 : 2.5);
      for (const [b, c, d] of [['ember', 'red', 12], ['flow', 'blu', 18], ['baron', '#b48cff', 26]]) {
        if (u.buffs[b]) {
          pen.circ(x, y, r + d, 28);
          pen.st(hue(c), 2.5, [4, 5]);
        }
      }
    }
    /* off by default: the outline on hover does the job */
    if (u.recall > 0) {
      pen.circ(x, y, 150, 60, 0, 1.57, 1.57 + 6.283 * (1 - u.recall / 6));
      pen.st(C.blu, 6);
      pen.circ(x, y, 150, 60);
      pen.st(C.blu, 1.5, [4, 4]);
    }
    if (u.shield > 0 && !(u.key === 'clobber' && u.stT > 0)) {
      /* Clobber's W makes his body glow instead, in fx/clobber.js */
      pen.circ(x, y, r + 24, 36);
      pen.st(C.yel, 5);
    }
  }

  /* what their items reach, and the ally they take damage for */
  if (u.kind === 'champ' && !u.dead) {
    if (u.blz > 0) {
      pen.circ(x, y, u.blz, 60);
      pen.st('#ff9a3c', 2, [10, 8]);
    }
    if (u.nmb > 0) {
      pen.circ(x, y, u.nmb, 70);
      pen.st('#9fd4ff', 2, [10, 8]);
    }
    if (u.ward) {
      pen.circ(x, y, r + 30, 6, 0, t * .6, t * .6 + 6.283);
      pen.st('#c79bff', 4);
    }
    if (u.statue > 0) {
      pen.circ(x, y, r + 26, 36);
      pen.fill('#ffc72c', .35);
      pen.st('#ffc72c', 6);
    }
    if (u.rise > 0) {
      const of = Math.max(u.rise, (u.eff && u.eff.rebirth && u.eff.rebirth.dur) || 4);
      pen.circ(x, y, 120, 60);
      pen.fill('#ffc72c', .18);
      pen.circ(x, y, 120, 60, 0, 1.57, 1.57 + 6.283 * (1 - u.rise / of));
      pen.st('#ffc72c', 7);
    }
    if (u.poison) {
      pen.circ(x, y, r + 24, 24);
      pen.st('#6fbf3a', 3, [6, 6]);
    }
    const pal = u.bondTo && u.team === 0 && w.champs.find(q => q.id === u.bondTo);
    if (pal && !pal.dead) {
      pen.line(x, y, pal.x, pal.y, C.yel, 3);
    }
  }

  if (u.slow > 0) {
    pen.circ(x, y, r + 14, 28);
    pen.st(C.yel, 3, [4, 4]);
  }
  if (u.root > 0) {
    pen.circ(x, y, r + 14, 30);
    pen.st(C.yel, 5);
  }
  if (u.port) {
    const T = t;
    pen.circ(x, y, r + 22, 32);
    pen.st('#b48cff', 4, [6, 5]);
    pen.circ(x, y, r + 22 + 18 * ((T * 1.5) % 1), 32);
    pen.st('#d9c6ff', 2);
  }
  if (u.burn) {
    pen.circ(x, y, r + 20, 20);
    pen.st(C.red, 2.5, [3, 6]);
  }
  if (u.charm && u.charm.fear) {
    pen.circ(x, y, r + 20, 28);
    pen.st('#a877ff', 4, [6, 5]);
  }
  /* feared: a purple ring, with scared() over their head. Charmed is the heart of fx/charmed.js */
  if (u.marks && !(W3 && W3.off('eon', 'mark'))) {
    pen.circ(x, y, r + 34, 30);
    pen.st('#9be8ff', 4);
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.094;
      pen.circ(x + Math.cos(a) * (r + 34), y + Math.sin(a) * (r + 34), 10, 10);
      pen.fill('#ffffff');
    }
  }
}

/* a burst that fades in under half a second */
function burst(f) {
  const k = Math.min(1, f.t * 7);
  const a0 = Math.atan2(f.dy || 0, f.dx == null ? 1 : f.dx);
  if (f.v === 'ring') {
    pen.circ(f.x, f.y, f.r * (.45 + .55 * k), 48);
    pen.st(hue(f.tint), 6);
  } else if (f.v === 'none' || f.v === 'splash' || f.v === 'squirt' || f.v === 'toot') {
    return;
  } else if (f.v === 'spray' && f.p) {
    return;
  } else if (f.v === 'spray') {
    const h = (f.deg * Math.PI) / 180;
    pen.wedge(f.x, f.y, f.r * k, a0 - h, a0 + h);
    pen.fill('#58b9ee', .42);
    pen.st('#dff5ff', 4);
  } else if (f.v === 'flare') {
    pen.circ(f.x, f.y, f.r * (.5 + .6 * k), 40);
    pen.st('#ffc23a', 6);
  } else if (f.v === 'blast') {
    pen.circ(f.x, f.y, f.r * k, 48);
    pen.fill(hue(f.tint), .3);
    pen.st(hue(f.tint), 5);
  } else if (f.v === 'box') {
    const q = (a, s) => [f.x + f.dx * a - f.dy * s, f.y + f.dy * a + f.dx * s];
    const L = f.r * Math.min(1, .4 + f.t * 12);
    pen.poly([q(30, -f.wide), q(L, -f.wide), q(L, f.wide), q(30, f.wide)]);
    pen.fill(f.tint, .5);
    pen.st(f.tint, 4);
  } else if (f.v === 'curve') {
    W3.boulder.blast(f, k);
  } else if (f.v === 'cone' && f.deg >= 180) {
    pen.circ(f.x, f.y, f.r * k);
    pen.fill(hue(f.tint), .4);
    pen.st(hue(f.tint), 4);
  } else if (f.v === 'cone') {
    const h = (f.deg * Math.PI) / 180;
    pen.wedge(f.x, f.y, f.r * k, a0 - h, a0 + h);
    pen.fill(hue(f.tint), .4);
    pen.st(hue(f.tint), 4);
  } else if (f.v === 'zap') {
    pen.line(f.x, f.y, f.x2, f.y2, hue(f.tint || '#9be8ff'), 5);
  }
}

/* ---------- the frame ---------- */
const pos = u => {
  const n = net && u === me ? net.off : null;
  return [u.px + (u.x - u.px) * al + (n ? n.x : 0), u.py + (u.y - u.py) * al + (n ? n.y : 0)];
};

/* walking into the smoke of the brush or a vent, and out of it. Only for a champion this page drew in the picture before too, so
   no sound ever tells that somebody hidden is in there */
const inSmoke = new WeakMap();
const tips = new WeakMap(); // the same for Drunk and Boulder: how tipsy she was in the last picture, and how much Momentum he had
let smokeN = 0;
function smoky() {
  smokeN++;
  const now = performance.now();
  for (const u of view.units) {
    if (u.kind !== 'champ' || u.dead || W3.away(u)) continue;
    if (u.key === 'drunk') {
      // a hiccup when she gets tipsier, a laugh instead when that is all she can take
      const old = tips.get(u);
      const now = u.force || 0;
      tips.set(u, { n: smokeN, now });
      if (old && old.n === smokeN - 1 && now > old.now) Snd.play(now >= w.num.CHAMPS.drunk.kit.pMax ? 'dfull' : 'dhic', u, 1, u === me ? 1 : .5);
    }
    if (u.key === 'boulder') {
      // a little higher with every step, a sound of its own for the last one
      const old = tips.get(u);
      const now = u.force || 0;
      const full = now >= w.num.CHAMPS.boulder.kit.pMax;
      tips.set(u, { n: smokeN, now });
      if (old && old.n === smokeN - 1 && now > old.now) Snd.play(full ? 'bfull' : 'bmom', u, full ? 1 : 1 + now * .05, u === me ? 1 : .5);
    }
    const on = !!w.bushAt(u.x, u.y);
    const s = inSmoke.get(u);
    if (!s || s.n !== smokeN - 1 || Math.hypot(u.x - s.x, u.y - s.y) > 900) inSmoke.set(u, { on, n: smokeN, x: u.x, y: u.y, t: 0 });
    else {
      s.n = smokeN;
      s.x = u.x;
      s.y = u.y;
      // along the edge it would go in and out all the time
      if (on === s.on || now - s.t < 300) continue;
      s.on = on;
      s.t = now;
      Snd.play(on ? 'ventin' : 'ventout', u, 1, u === me ? 1 : .5);
    }
  }
  // inside, you hear everything else without its high end
  const s = inSmoke.get(me);
  muffle(s && s.n === smokeN && s.on && window.FX ? FX.get('smog.muffle') : 0);
}
/* what the team sees changes ten times a second, the edge of the fog eases there every picture */
function fog(dt) {
  PF.in('Fog of war');
  fogged(dt);
  PF.out();
}

function fogged(dt) {
  const n = w.map.nav;
  const W = n.W;
  const H = n.H;
  const N = W * H;
  const now = w.lookN * 2 + (w.bare[0] ? 1 : 0);
  if (fogN !== now) {
    fogN = now;
    if (w.bare[0]) {
      fogT.fill(0);
    } else {
      const v = w.vis[0];
      const B = n.bush;
      const S = w.inBush[0];
      const T = fogT;
      T.fill(1);
      for (let c = 0; c < N; c++) {
        if (v[c] && (!B[c] || S.has(B[c]) || w.scout[0][c])) {
          T[c] -= .5;
          if (c > 0) T[c - 1] -= .125;
          if (c < N - 1) T[c + 1] -= .125;
          if (c >= W) T[c - W] -= .125;
          if (c < N - W) T[c + W] -= .125;
        }
      }
    }
  }

  const k = 1 - Math.exp(-dt * 14);
  const d = fogV && fogV.data;
  let moved = false;
  for (let c = 0; c < N; c++) {
    const a = (fogA[c] += (fogT[c] - fogA[c]) * k);
    if (!d) continue;
    const grey = (a * 255) | 0;
    if (d[c] === grey) continue;
    d[c] = grey;
    moved = true;
  }
  if (fogV) fogV.show(panel.wide ? .2 : .55, moved);
}

/* the reach and size of abilities, for a champion whose block has rings() */
function rings(list) {
  for (const u of list) {
    const H = u.kind === 'champ' && !u.dead && w.hook(u); if (!H || !H.rings || (u.key === 'boulder' && !W3.boulder.circles('aim'))) continue;
    const [x, y] = pos(u);
    for (const q of H.rings(u, u === me)) {
      pen.alpha = q.soft ? .75 : 1;
      pen.circ(q.x ?? x, q.y ?? y, q.r, 80);
      pen.st(q.c, q.soft ? 2 : 3, q.soft ? [8, 6] : null);
    }
  }
  pen.alpha = 1;
}
/* a swing that is aimed: h to each side of a, or a full circle */
const sweep = (x, y, r, a, h) => h >= Math.PI ? pen.circ(x, y, r) : pen.wedge(x, y, r, a - h, a + h);

function draw(dt) {
  const t = w.t;
  const [mx, my] = pos(me);
  const shk = shake * (window.FX ? FX.get('game.shake') : 1);
  const sh = shk > 0 ? [(Math.random() - .5) * shk * 9, (Math.random() - .5) * shk * 9] : [0, 0];
  const a = G(0, 0);
  const b = G(VW, 0);
  const c0 = G(VW / 2, VH + 60);
  const X0 = Math.min(a.x, b.x) - 250;
  const X1 = Math.max(a.x, b.x) + 250;
  const Y1 = a.y + 150;
  const Y0 = c0.y - 500;
  const sees = (x, y) => x > X0 && x < X1 && y > Y0 && y < Y1;
  const L = view.units.filter(u => sees(u.x, u.y));
  /* first the marks that lie on the street */
  if (!pen) return;
  PF.in('Marks on the street');
  pen.begin(DD / F);
  pen.halo = true;

  for (const s of w.map.duel ? [] : [0, 1]) {
    const p = w.map['pad' + s];
    pen.circ(p.x, p.y, w.map['padR' + s] > 620 ? 560 : 260, 50);
    pen.st(hue(s ? 'red' : 'blu'), 2, [8, 6]);
  }

  // the champions page asks for reach rings
  if ((o.range && !me.dead) || aim) {
    pen.circ(mx, my, me.range + w.longer(me) + (w.hook(me).more ? w.hook(me).more(me) : 0) + me.r, 60);
    pen.st(hue(aim ? 'red' : 'mut'), aim ? 3 : 1.5, aim ? null : [4, 4]);
  }
  if (tipOn && tipOn.reach && !me.dead) {
    pen.circ(mx, my, tipOn.reach, 60);
    pen.st(C.blu, 3);
  }
  if (show && show.rings) {
    for (const [r, c] of show.rings()) {
      pen.circ(mx, my, r, 72);
      pen.st(hue(c), 3, [8, 6]);
    }
  }
  if (show && show.mark) show.mark(pen);

  if (swingIt && !me.dead) swingDraw(mx, my);
  if (aimed && !me.dead) castDraw(mx, my);

  // how far Ike's stab will dash if he lets go now
  if (me.ikQ > 0 && !me.dead) {
    const K = Cast.stabOf(me);
    const f = clamp(me.ikQ / K.qMax, 0, 1);
    const len = K.qMin + (K.qLen - K.qMin) * f;
    const g = G(mouse.x, mouse.y);
    const d = Math.hypot(g.x - mx, g.y - my) || 1;
    const dx = (g.x - mx) / d;
    const dy = (g.y - my) / d;
    if (!W3.restyled('show', { u: me, s: 'aim', x: mx, y: my, dx, dy, len, f })) {
      pen.line(mx, my, mx + dx * len, my + dy * len, '#ffd9a0', 5 + 5 * f);
      pen.circ(mx + dx * len, my + dy * len, 18 + 10 * f, 16);
      pen.st('#ffd9a0', 3);
      // and the stab in front of him from there
      const far = len + me.r + K.qFront;
      pen.line(mx + dx * len, my + dy * len, mx + dx * far, my + dy * far, '#ffd9a0', 2 * K.qSide * .5);
    }
  }

  // where Fungo's bat would send the ball while he winds up, and where a call would
  if (me.key === 'beebo' && !me.dead && W3) W3.beebo.aim(me, mx, my, G(mouse.x, mouse.y), view.zones);

  // where the tarot champion's cards will land
  if (me.key === 'tarot' && !me.dead) W3.tarot.aim(me, mx, my, G(mouse.x, mouse.y), view.zones);

  // where the Haymaker and Boulder's swing will land
  if (me.swing && !me.dead && ((me.key === 'clobber' && !(W3 && W3.restyled('show', { s: 'aim', u: me }))) || (me.key === 'boulder' && W3.boulder.circles('aim')))) {
    const a = Math.atan2(me.swing.y - my, me.swing.x - mx);
    const h = (me.def.kit.eDeg * Math.PI) / 180;
    sweep(mx, my, me.def.kit.eLen, a, h);
    pen.fill('#ff9d3c', .22);
    pen.st('#ff9d3c', 3);
  }

  // where the sniper shot will go
  {
    const H = w.hook && w.hook(me);
    if (me.cast && me.cast.big && !me.dead && H && H.scope) {
      const n = H.scope(me);
      const q = clamp(me.cast.t / me.cast.d, 0, 1);
      if (!W3.restyled('show', { u: me, s: 'scope', x: mx, y: my, dx: me.fx, dy: me.fy, len: n, t: me.cast.t, k: q })) {
        pen.alpha = .35 + q * .5;
        pen.line(mx + me.fx * 70, my + me.fy * 70, mx + me.fx * n, my + me.fy * n, '#9fdcf8', 2 + q * 3);
        pen.alpha = 1;
      }
    }
  }
  W3.wetFeet(paused ? 0 : dt);

  for (const z of view.zones) {
    if (z.k ? W3.ground(z, hue(z.team === 0 ? 'blu' : 'red'), t) : W3.restyled('ground', z)) continue; // a zone without a name can have a look of its own in style 2
    const k = clamp(z.t / z.d, 0, 1);
    const c = z.team === 0 ? 'blu' : z.up ? 'yel' : 'red';
    pen.circ(z.x, z.y, z.r, 44);
    pen.st(hue(c), 2.5, [5, 4]);
    pen.circ(z.x, z.y, z.r * k, 44);
    pen.fill(hue(c), .35);
  }

  // oil on fire keeps burning out loud
  if (!paused) {
    const hot = view.zones
      .filter(z => !z.done && (z.k === 'flame' || (z.k === 'spill' && z.t > z.half)))
      .map(z => ({ x: z.x, y: z.y, k: clamp((z.d - z.t) * 3, 0, 1) }));
    if (hot.length) Snd.hum('burnloop', hot);
    // Roamer's ticket hums while it lies there
    const lying = view.zones.filter(z => !z.done && (z.k === 'ticket' || z.k === 'lantern') && z.t > .3).map(z => ({ x: z.x, y: z.y, k: 1 }));
    if (lying.length) Snd.hum('rwait', lying);
    // Boulder's boulders, as long as they roll
    const rolling = view.shots.filter(s => !s.done && s.k === 'boulder').map(s => ({ x: s.x, y: s.y, k: 1 }));
    if (rolling.length) Snd.hum('broll', rolling);
    rockTimes();
  }

  for (const u of L) {
    if (u.burn && !u.burnt && !u.dead) Snd.play('catchfire', u, 1, u.kind === 'champ' ? 1 : .45);
    u.burnt = !!u.burn && !u.dead;
    if (u.burn && u.burn.hot && !u.hott && !u.dead) {
      Snd.play('ignite', u, 1.1, u.kind === 'champ' ? .8 : .4);
    }
    u.hott = !!(u.burn && u.burn.hot) && !u.dead;
  }

  // Clobber hears when his combo is full and when his R can be used
  if (me.key === 'clobber') {
    const full = me.force >= 10 && !me.dead;
    const ready = !me.dead && !(me.inv > 0) && !!w.state(me, 'r').on;
    if (full && !me.wasFull && !(me.inv > 0)) Snd.play('cfull', me);
    if (ready && !me.wasReady) Snd.play('cready', me);
    me.wasFull = full;
    me.wasReady = ready;
  }

  /* yours, and those the enemies have to catch */
  const coins = w.coins.filter(c => c.own === me || c.foe);
  for (const c of coins) {
    const k = clamp(c.t / c.fly, 0, 1);
    const R = w.circle(c.own);
    if (c.foe) {
      // an enemy has to catch this one: only a thin red circle where it lands
      if (!c.ride) {
        pen.circ(c.x, c.y, R);
        pen.alpha = .55;
        pen.st(hue('red'), 1.5);
        pen.alpha = 1;
      }
    } else if (!c.ride) {
      pen.circ(c.x, c.y, R);
      if (c.inside) pen.fill(C.yel, .25);
      pen.alpha = .8;
      pen.st(hue(c.inside ? 'yel' : 'fg'), c.inside ? 2.5 : 1.8);
      pen.circ(c.x, c.y, R * (1 + (1 - k) * .6));
      pen.alpha = .15 + k * .45;
      pen.st(hue(c.inside ? 'yel' : 'fg'), 1.2);
      pen.alpha = 1;
    }
    /* a coin that joined another lands in its circle */
    pen.circ(c.x0 + (c.x - c.x0) * k, c.y0 + (c.y - c.y0) * k, 13, 12);
    pen.fill('#0a0c1c', .45);
  }

  pen.halo = false;
  for (const u of L)
    if (!u.dead) {
      const [x, y] = pos(u);
      feet(u, x, y, t);
    }
  pen.halo = true;

  rings(L);
  W3.boulder.under(view.shots);
  W3.tarot.under(L, pos);
  W3.crowKit.under(L, pos);
  W3.jerryKit.under(L, pos);

  // Gimbal's lock-on (lock.js), only what this picture shows. Its arc also shows how far Snorkel reaches somebody she netted
  const farOne = w.hook(me).far && w.hook(me).far(me);
  GimbalLock.update(
    paused ? 0 : dt,
    me,
    view.units,
    W3.gimbal && W3.gimbal(me),
    pos,
    view.zones.some(z => z.k === 'gimbaltar' && !z.done && z.own && (z.own.id != null ? z.own.id : z.own) === me.id),
    farOne && { t: farOne, ext: w.rangeTo(me, farOne) - me.range }
  );
  GimbalLock.ground(pen);
  W3.svAims(pen, L, pos, me, w.hook(me), w.rangeTo, hover, G(mouse.x, mouse.y));
  if (W3.svPools) W3.svPools(pen);
  /* the true size of everything: a shot hits when its circle touches a body's circle */
  if (Juice.P.areas) {
    for (const u of L) {
      if (!u.dead && u.kind !== 'building') {
        const [x, y] = pos(u);
        pen.circ(x, y, (u.r * w.num.rules.hurt) / 100, 32);
        pen.fill(u.team ? C.red : C.blu, .4);
        pen.st('#ffffff', 3);
      }
    }
    for (const s of view.shots) {
      if (!s.f) {
        const k = s.by && s.by.def && s.by.def.kit;
        const r = s.w || (k && { star: k.qWide, orb: k.wWide, wave: k.rWide }[s.k]);
        if (r) {
          if (s.flat) pen.poly([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [s.x + s.dx * r * a - s.dy * s.flat * b, s.y + s.dy * r * a + s.dx * s.flat * b]));
          else pen.circ(s.x, s.y, r, 32);
          pen.fill(C.yel, .5);
          pen.st('#ffffff', 3);
        }
      }
    }
  }

  const click = Clicks.markOf(o.click);
  for (const m of marks) {
    m.t += dt;
    const k = m.t / click.time;
    if (k < 1 && click.draw) Clicks.draw(pen, o.click, m);
    else if (k < 1) {
      pen.circ(m.x, m.y, 70 * (1 - k) + 8, 24);
      pen.alpha = 1 - k * .5;
      pen.st(hue(m.c), 3);
      pen.alpha = 1;
    }
  }
  marks = marks.filter(m => m.t < click.time);

  Pings.step(dt, view.units);
  Pings.ground(pen);
  pingLook();

  for (const f of fx) {
    if (f.k === 'num') continue;
    pen.alpha = clamp(1 - f.t * 2.4, 0, 1);
    if (f.k === 'ring') {
      pen.circ(f.x, f.y, f.r * (.4 + f.t * 2));
      pen.st(hue(f.c), 5);
    } else if (f.k === 'shrink') {
      pen.circ(f.x, f.y, f.r * (1 - f.t * .6));
      pen.st(hue(f.c), 3);
    } else if (f.k === 'blast') {
      pen.circ(f.x, f.y, f.r * clamp(.5 + f.t * 5, 0, 1), 56);
      pen.fill(hue(f.c), .25);
      pen.st(hue(f.c), 5);
    } else if (f.k === 'cut') {
      pen.line(f.x, f.y, f.x2, f.y2, f.c || C.fg, 4);
    } else if (f.k === 'show') {
      burst(f);
    }
  }
  pen.alpha = 1;
  /* then the 3D picture */
  // the air just before a bat lands
  PF.out();
  fog(dt);
  W3.frame({
    cam,
    dist: DD,
    pitch: Math.atan2(PS, PC),
    F,
    t,
    dt,
    shake: sh,
    rate: w.rate,
    units: view.units,
    mount,
    beside,
    midOf,
    shots: view.shots,
    zones: view.zones,
    coins,
    vents: w.map.vents,
    gates: w.map.gates,
    clock: w.t,
    ventEvery: w.rules.ventEvery,
    pos,
    sees,
    al,
    me: [mx, my],
    self: me,
    hover,
    locked: picked,
    hid: w.hid,
    eyed: u => !!show || !!u.eyed, // the eyes over somebody Revealed. The Workshop always shows them
    fades: w.fades
  });
  W3.kills.length = 0;
  PF.in('Bars and numbers');
  /* a last hit is heard as its coin */
  for (const u of W3.cues.splice(0)) Snd.play('bbrush', u, 1, u === me ? 1 : .5);
  smoky();
  /* last, over everything: fog, bars, numbers */
  g = top2;
  g.clearRect(0, 0, VW, VH);
  g.save();
  g.translate(sh[0], sh[1]);
  panel.paint({ circ, st, fill, g });
  for (const u of L.slice().sort((p, q) => q.y - p.y)) {
    if (u.dead || W3.away(u)) continue;
    const [x, y] = pos(u);
    g.globalAlpha = u.kind === 'building' && u.team && !w.sees(0, u) ? .5 : 1;
    bars(u, x, y);
  }
  g.globalAlpha = 1;

  for (const b of view.units) {
    if (b.kind === 'building' && b.tgt === me && !b.gone) {
      g.globalAlpha = .6;
      line(P(b.x, b.y, 300), P(mx, my, 70), 'red', 2);
      g.globalAlpha = 1;
    }
  }

  Pings.over(g, P, tallOf, near());

  g.textAlign = 'center';
  for (const f of fx) {
    f.t += dt; // already at the game's speed, see draw(dt * spd)
    if (f.k !== 'num') continue;
    g.globalAlpha = clamp((.85 - f.t) * 4, 0, 1);
    const hit = f.big != null;
    const q = hit ? P(f.x + f.vx * f.t, f.y, f.z + 230 * f.t - 190 * f.t * f.t) : P(f.x, f.y, f.z + f.t * 120);
    const size = Math.round(
      (hit ? (15 + 13 * f.big) * (1 + .55 * Math.max(0, 1 - f.t / .09)) : f.bump ? 15 + 5 * Math.max(0, 1 - f.t / .1) : 14) * (hit ? Juice.J.numbers / 100 : 1)
    );
    g.font = `700 ${size}px Overpass,Arial,sans-serif`;
    if (f.c === 'gold' || f.c === 'mend') {
      const wd = g.measureText(f.s).width + 10;
      g.fillStyle = f.c === 'gold' ? C.yel : '#2f9e44';
      g.fillRect(q[0] - wd / 2, q[1] - 14, wd, 19);
      g.fillStyle = f.c === 'gold' ? '#000' : '#fff';
      g.fillText(f.s, q[0], q[1]);
    } else {
      g.lineWidth = 4;
      g.strokeStyle = '#000';
      g.strokeText(f.s, q[0], q[1]);
      g.fillStyle = f.c === 'mut' ? C.yel : f.c === 'spell' ? '#8fdcff' : f.c === 'crit' ? '#ff9a3d' : C.fg;
      g.fillText(f.s, q[0], q[1]);
    }
  }
  g.globalAlpha = 1;
  fx = fx.filter(f => f.t < (f.life || (f.k === 'num' ? .85 : .42)));
  halo = false;
  PF.out();
  g.restore();
}

let miniN = 0;

/* where you are walking, for the small map: the corners still ahead of you, or null when you are not on your way
   anywhere. The engine makes its route one step after the click, and none while an ability is cast, so until then it is
   asked for here, once for each click */
const way = { to: null, pts: null };

function heading() {
  const next = me.buf && (me.buf.k === 'move' || me.buf.k === 'amove') ? me.buf : null; // clicked during an ability
  const a = next || me.order;
  if (me.dead || me.charm || me.recall > 0 || me.port || !a) return null;
  if (!next && me.path && me.path.length) {
    way.to = a;
    way.pts = me.path;
  } else if (a.k !== 'move' && (a.k !== 'amove' || a.t)) {
    return null; // standing still, or hitting somebody in reach
  } else if (way.to !== a) {
    way.to = a;
    way.pts = w.nav.route(me, a);
  }
  return way.pts.length ? way.pts : null;
}

function minimap() {
  if (miniN++ % 2 === 0) {
    const d = fogI.data;

    for (let c = 0; c < fogA.length; c++) d[c * 4 + 3] = fogA[c] * 165;

    fogC.getContext('2d').putImageData(fogI, 0, 0);
  }
  const T = art.T;
  const dot = (u, r, c, sq) => {
    const [x, y] = T(u.x, u.y);
    mg.fillStyle = C[c] || c;
    mg.beginPath();
    if (sq) {
      mg.rect(x - r, y - r, r * 2, r * 2);
    } else {
      mg.arc(x, y, r, 0, 7);
    }
    mg.fill();
  };
  mg.clearRect(0, 0, mini.width, mini.height);
  mg.drawImage(art.mini, 0, 0);
  const n = w.map.nav;
  const a = T(n.ox, n.oy);
  const k = art.s * n.D;
  mg.save();
  mg.globalCompositeOperation = 'source-atop';
  mg.translate(a[0], a[1]);
  mg.scale(1, -1);
  mg.imageSmoothingEnabled = true;
  mg.drawImage(fogC, 0, 0, n.W * k, n.H * k);
  mg.restore();

  for (const c of w.camps) {
    if (c.known[0]) {
      const big = c.type === 'baron' || c.type === 'dragon' || c.type === 'pit';
      dot(
        c,
        big ? 9 : c.type === 'ember' || c.type === 'flow' ? 7 : 5,
        c.type === 'ember' ? 'red' : c.type === 'flow' ? 'blu' : 'yel'
      );
    }
  }

  for (const u of view.units) {
    if (u.kind === 'building') {
      if (u.gone) continue;
      const [x, y] = T(u.x, u.y);
      const r = u.type === 'nexus' ? 13 : 9;
      mg.fillStyle = u.team ? C.red : C.blu;
      mg.strokeStyle = C.fg;
      mg.lineWidth = 2;
      if (u.type === 'tower') {
        mg.fillRect(x - r, y - r, r * 2, r * 2);
        mg.strokeRect(x - r, y - r, r * 2, r * 2);
      } else {
        mg.beginPath();
        mg.moveTo(x, y - r * 1.4);
        mg.lineTo(x + r * 1.4, y);
        mg.lineTo(x, y + r * 1.4);
        mg.lineTo(x - r * 1.4, y);
        mg.closePath();
        mg.fill();
        mg.stroke();
      }
    } else if (u.kind === 'minion' && !u.dead) {
      dot(u, 4, u.team ? 'red' : 'blu');
    }
  }

  /* your own path, under the champions: a thin white line like League's, with a dark edge for bright streets */
  const ahead = heading();
  if (ahead) {
    mg.beginPath();
    mg.moveTo(...T(me.x, me.y));
    for (const q of ahead) mg.lineTo(...T(q.x, q.y));
    mg.lineJoin = mg.lineCap = 'round';
    mg.strokeStyle = 'rgba(0, 0, 0, .55)';
    mg.lineWidth = 6;
    mg.stroke();
    mg.strokeStyle = C.fg;
    mg.lineWidth = 3;
    mg.stroke();
    mg.lineJoin = 'miter';
    mg.lineCap = 'butt';
  }

  for (const u of view.units) {
    if (u.kind === 'champ' && !u.dead) {
      dot(u, 12, '#000');
      dot(u, 9, u === me ? 'fg' : u.team ? 'red' : 'blu');
    }
  }

  Pings.mini(mg, T);

  /* what the screen shows, as a plain rectangle like League's. The camera is tilted, so it really sees more at the
     top than at the bottom: top and bottom are exact, the width is the one at the middle of the screen */
  const at = (sx, sy) => {
    const q = G(sx, sy);
    return T(q.x, q.y);
  };
  const left = at(0, VH / 2)[0];
  const right = at(VW, VH / 2)[0];
  const top = at(VW / 2, 0)[1];
  const low = at(VW / 2, VH)[1];
  mg.beginPath();
  mg.rect(left, top, right - left, low - top);
  mg.strokeStyle = C.fg;
  mg.lineWidth = 2;
  mg.stroke();
}

const css = (e, k, v) => {
  if (e['_' + k] !== v) {
    e['_' + k] = v;
    e.style[k] = v;
  }
};

const txt = (e, t) => {
  if (e && e.textContent !== t) e.textContent = t;
};
const mmss = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
/* little boxes over the ability bar, like League's: stacks with their number, and a timer that runs round like a clock
   for anything that runs out (a recast, a buff) */
const tagMax = {};

function tags() {
  const box = $('tags');
  const list = me.dead ? [] : w.tags(me).map(q => ({ ...q }));
  const seen = new Set(list.map(q => q.a));

  for (const k of 'qwer') {
    const re = w.again(me, k);
    if (!(re > 0)) {
      delete tagMax[k];
      continue;
    }
    tagMax[k] = Math.max(tagMax[k] || 0, re);
    const q = list.find(q => q.a === k);
    if (q) {
      if (!(q.t > 0)) {
        q.t = re;
        q.of = tagMax[k];
      }
    } else if (!seen.has(k)) {
      list.push({ a: k, t: re, of: tagMax[k] });
    }
  }

  const key = list.map(q => q.a + (q.bad ? '!' : '')).join();
  if (box.dataset.k !== key) {
    box.dataset.k = key;
    box.replaceChildren(
      ...list.map(q => {
        const d = el('i', 'tg' + (q.bad ? ' bad' : ''));
        const t = Tips.get(me, q.a, w.cool);
        d.style.backgroundImage = icon(t.id);
        d.append(el('s'), el('b'));
        return d;
      })
    );
  }

  list.forEach((q, i) => {
    const d = box.children[i];
    d.children[0].style.setProperty('--p', q.t > 0 && q.of > 0 ? clamp(q.t / q.of, 0, 1).toFixed(3) : 1);
    txt(d.children[1], q.n != null ? q.n + '' : '');
  });
}

/* Firefox needs 150 ms the first time it turns a picture grey, and that was everyone's first ability in a match. So
   they are grey for the first few pictures, when nothing is going on yet */
let greyN = 0;
let firstN = 0; // what the count to the first minions said in the last picture

function hud(dt) {
  if (greyN < 4) greyN++;
  txt($('clock'), mmss(w.t));
  // how long until the first minions, in every mode that has them
  const first = w.opt.waves && !w.map.duel ? Math.ceil(w.rules.firstWave - w.t) : 0;
  $('first').hidden = first <= 0;
  if (first > 0) txt($('first'), `Minions in ${first}`);
  else if (firstN > 0 && firstN < 3 && w.opt.waves) tell('The minions are on their way');
  firstN = first;
  $('shopb').classList.toggle('lit', flash.gold > 0);
  $('reset').hidden = !w.map.duel;
  // the bot arena has no towers, so the top counts kills there
  for (const t of [0, 1]) {
    txt($('t' + t), (w.map.duel ? w.team[t].kills : w.team[t].towers) + '');
    txt($('t' + t).parentNode.querySelector('small'), w.map.duel ? 'Kills' : 'Towers');
  }
  txt(
    $('caught'),
    `Caught ${me.score.caught} of ${me.score.caught + me.score.missed}${me.streak > 2 ? `, streak ${me.streak}` : ''}`
  );
  txt($('kda'), w.team[0].dragons ? `Dragons ${w.team[0].dragons}` : '');

  txt($('ping'), [o.fps && `${fps} fps`, net && `${wire.rtt.toFixed(0)} ms`].filter(Boolean).join(', '));
  {
    const p = net ? net.paused || net.skip : paused || skip;
    const v = net ? net.speed : rate;
    const t = (net ? net.skip : skip) ? 'Skipping ahead' : p ? 'Paused' : v !== 1 ? `${v}x` : '';
    txt($('state'), t);
    $('state').hidden = !t;
  }

  const next = w.advise(me); // where the game would put the point
  for (const b of $('row').children) {
    if (!b.dataset.a || b.dataset.a === 'passive') continue;
    {
      const alt = (ALTPIC[me.key] || {})[b.dataset.a];
      const id = alt && me.key + '.' + b.dataset.a + alt(me);
      if (alt && b.dataset.pic !== id && ICONS[id]) {
        b.dataset.pic = id;
        b.style.backgroundImage = icon(id);
      }
    }
    /* abilities whose picture changes as they go: see ALTPIC */
    const k = b.dataset.a;
    const spell = 'qwer'.includes(k);
    const cd = me.cd[k];
    const rank = spell ? me.rank[k] : 1;
    const can = spell && w.canRank(me, k);
    const q = spell ? w.state(me, k) : {};
    const gp = spell ? w.gap(me, k) : 0;
    const re = gp > 0 ? 0 : w.again(me, k);
    if (!(gp > 0)) {
      b.g0 = 0;
    } else {
      b.g0 = Math.max(b.g0 || 0, gp);
    }
    const cls =
      'ab' +
      (spell ? '' : ' sm') +
      (rank ? '' : ' not') +
      (flash[k] > 0
        ? ' up'
        : re || q.on || (k === 'f' && me.buffs.rush)
          ? ' act'
          : rank && cd <= 0 && !(gp > 0) && !(spell && (w.need(me, k) || w.short(me, k)))
            ? ' rdy'
            : '') +
      (spell && rank && w.short(me, k) ? ' low' : '') +
      (can ? (k === next ? ' up next' : ' can') : '') +
      (can && !(cd > 0) && !re && !q.t ? ' plus' : '') +
      ((rank && (gp > 0 || (cd > 0 && !re))) || greyN < 4 ? ' cd' : '');
    /* cd: on cooldown, the whole picture goes grey */
    if (b.className !== cls) b.className = cls;
    txt(
      b.children[2],
      gp > 0
        ? gp.toFixed(1)
        : re
          ? re.toFixed(1)
          : q.t
            ? q.t
            : cd > 0
              ? cd < 3
                ? cd.toFixed(1)
                : Math.ceil(cd) + ''
              : can
                ? '+'
                : ''
    );
    if (spell && b.n0 !== rank) {
      b.n0 = rank;
      b.children[3].style.setProperty('--n', rank);
    }
    if (spell) {
      const c = rank ? w.cost(me, k) : 0;
      txt(b.children[4], c ? c + '' : '');
      const poor = !!rank && w.short(me, k);
      if (b.children[4].classList.contains('poor') !== poor) b.children[4].classList.toggle('poor', poor);
    }
  }

  bagLive();
  target.draw(dt);
  death.draw(dt);
  tags();
  if ($('row').dataset.k !== barKey()) bar();

  const tot = Math.max(me.max, me.hp + me.shield);
  css($('hp'), 'width', ((me.hp / tot) * 100).toFixed(1) + '%');
  css($('sh'), 'left', ((me.hp / tot) * 100).toFixed(1) + '%');
  css($('sh'), 'width', ((me.shield / tot) * 100).toFixed(1) + '%');
  const lost = Hurt.at(me, w.t); // the same piece as over your head
  const gone = Math.min(tot, lost.v + me.shield) - Math.min(tot, me.hp + me.shield);
  css($('hl'), 'display', gone > 0 ? 'block' : 'none');
  if (gone > 0) {
    css($('hl'), 'left', (((me.hp + me.shield) / tot) * 100).toFixed(1) + '%');
    css($('hl'), 'width', ((gone / tot) * 100).toFixed(1) + '%');
    css($('hl'), 'background', Hurt.color('grn', lost.lit));
  }
  txt($('hpn'), me.dead ? `Back in ${Math.ceil(me.respawn)}` : `${Math.ceil(me.hp)} / ${me.max}`);
  css($('mp'), 'width', ((me.mana / Math.max(1, me.manaMax)) * 100).toFixed(1) + '%');
  txt($('mpn'), me.manaMax ? `${Math.floor(me.mana)} / ${me.manaMax}` : '');
  txt($('hpb'), me.dead ? '' : aSec(w.heals(me)));
  txt($('mpb'), me.dead || !me.manaMax ? '' : aSec(w.manaBack(me)));
  css($('xp'), 'width', me.level >= 18 ? '100%' : ((me.xp / xpFor(me.level)) * 100).toFixed(1) + '%');
  txt($('lv'), me.level + '');
  mine();
  $('mug').classList.toggle('dead', !!me.dead);
  txt($('back'), me.dead ? Math.ceil(me.respawn) + '' : '');
  txt(
    $('info'),
    [me.cxp >= 1 && `${me.cxp}% more experience`, me.pts && `${me.pts} to spend`, w.note(me)]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, q => q.toUpperCase())
  );
  txt($('shopb'), `${Math.floor(me.gold)} gold`);
  if (shopOpen) {
    store.live();
  }
  if (!$('score').hidden && Math.floor(w.t * 2) !== scT) {
    scT = Math.floor(w.t * 2);
    scores(true);
  }

  if (news.length) {
    const q = news[0];
    q.left -= dt;
    const N = $('news');
    if (N.dataset.t !== q.t) {
      N.dataset.t = q.t;
      N.replaceChildren(el('span', q.c, q.t));
    }
    if (q.left <= 0 || (news.length > 2 && q.left < 1.6)) {
      news.shift();
      if (!news.length) {
        N.replaceChildren();
        delete N.dataset.t;
      }
    }
  }
}

/* captures only: SIMSTEP() draws exactly one 60th of a second and stops the normal loop, so a slow machine still
   records every picture */
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let fps = 0,
  fpsN = 0,
  fpsT = 0,
  backed = false,
  backM = null;
let syncN = 0,
  aimT = 0,
  scT = 0,
  last = 0,
  hudT = 0,
  home0 = null;

let stepT = 0;

window.SIMSTEP = n => {
  if (!stepT) stepT = last || performance.now();
  for (let i = 0; i < (n || 1); i++) {
    step((stepT += 1000 / 60));
    if (window.SVLOG && W3) SVLOG.push(['step', +W3.now.toFixed(4)]);
  }
  return stepT;
};

// captures only: move the dummy, pause
window.CAP = {
  get w() {
    return w;
  },
  get me() {
    return me;
  },
  pause(v) {
    paused = v;
  }
};

function frame(t) {
  requestAnimationFrame(frame);
  if (stepT) return;
  /* under the loading screen nobody sees the game, and in Firefox the shaders are ready sooner when the page leaves the browser alone */
  if (W3 && W3.R.dry && W3.R.unready() && t - last < 250) return;
  PF.frame(t);
  if (window.Speed) Speed.before();
  step(t);
  arrive();
  if (window.Speed) Speed.after();
  PF.done();
}

/* opens a screen behind the loading screen. fn makes the match or the place. The page stands still while it does, so the loading screen is shown first */
let made = true; // fn has run
function open(name, color, what, fn) {
  if (!Load.up || came) Load.show(name, color);
  came = false;
  made = false;
  shown = 0;
  had = null;
  Load.step('place', what);
  if (name === 'Practice') Works.map(settings());
  /* the models are asked for now, so they arrive while the page is busy building */
  if (W3) for (const k of name === 'Main menu' ? Moba.ROSTER : [o.champ]) W3.expect(k);
  const go = () => {
    if (made || Works.wait(go)) return; // the map is still being made behind the page
    made = true;
    movedAt = performance.now();
    if (W3) W3.R.dry = true;
    fn();
  };
  requestAnimationFrame(() => requestAnimationFrame(go));
  setTimeout(go, 300); // a tab in the background has no pictures
}

/* what the 3D still has to load for who is here now, and the moment everything is there */
let came = false;
let shown = 0; // real pictures drawn behind the loading screen: the first ones still send everything to the graphics card
let left = ''; // what was missing in the picture before, and since when that did not change
let movedAt = 0;
let had = null; // shaders that were there before this screen asked for its own
const SLOW = 15000; // after this long without any progress the screen opens anyway
let touched = 0;
addEventListener('pointerdown', () => (touched = performance.now()), true);
addEventListener('keydown', () => (touched = performance.now()), true);

function arrive() {
  if (!W3) return Load.hide();
  if (!made) return;
  if (joining()) return Load.step('place', 'Joining');
  const here = w && me ? [...new Set(w.champs.map(u => u.key))] : [];
  /* what may be needed later is loaded while a short stop bothers nobody: on the home screen when you do nothing, online when you are at home, dead or in the shop */
  const idle = performance.now() - touched > 1500;
  W3.soon(here, came && idle && (!w || (!!net && (shopOpen || !me || me.dead || me.atPad))), w ? Moba.ROSTER : [o.champ], me ? me.key : '');
  if (came) return Load.later(W3.later ? `Loading behind the game: ${W3.later}` : '');
  const keys = w && me ? here : Moba.ROSTER;
  const m = W3.missing(keys, !!(w && me));
  if (!(w && me)) m.surfaces = 0; // the home screen has no street to try them on
  const now = [m.models.length, m.shaders, m.all, m.surfaces, m.sheets[0]].join();
  if (now !== left) {
    left = now;
    movedAt = performance.now();
  }
  const late = performance.now() - movedAt > SLOW;
  if (!late && (m.place || m.models.length)) return Load.step('models', `Loading ${m.models[0] || 'the city'}`, keys.length - m.models.length, keys.length);
  if (!late && m.shaders) {
    had ??= m.all - m.shaders;
    return Load.step('shaders', 'Preparing the graphics', m.all - m.shaders - had, m.all - had);
  }
  if (!late && m.sheets[0]) return Load.step('sheets', 'Loading the effects', m.sheets[1] - m.sheets[0], m.sheets[1]);
  W3.R.dry = false;
  Load.step('last', 'Almost there');
  if (shown++ < 2 || (!late && m.surfaces)) return;
  if (late) console.warn('The loading screen gave up waiting', m);
  PF.mark('First picture');
  came = true;
  touched = performance.now(); // first let them play, then load the rest
  PF.mark('Everything is there');
  Load.hide();
  Snd.go();
}

/* nobody sees a stop in a tab that is not in front, so that is the best moment to load the rest */
setInterval(() => {
  if (document.hidden && came && W3) W3.soon([], true, Moba.ROSTER);
}, 1000);

/* the page opens straight into a room: until the server has answered there is nothing to draw, and the home screen would only be in the way */
let dialT = 0;
const joining = () => !!dialT && !(w && me) && !!wire && (!room || room.arena || room.on) && performance.now() - dialT < 4000;

function step(t) {
  const dt = last ? Math.min(.05, (t - last) / 1000) : 0;
  if (last) {
    fpsN++;
    fpsT += t - last;
    if (fpsT > 500) {
      fps = Math.round((fpsN * 1000) / fpsT);
      fpsN = fpsT = 0;
    }
    if (W3 && mode === 'play' && w) W3.pace(t - last);
  }
  last = t;
  if (!w || !me) {
    muffle(0);
    if (W3 && made && !joining()) {
      if (!backed && !backM) Works.map(Moba.cleanMap(MAPS.city));
      if (!backed && !Works.making) {
        backed = true;
        top2.clearRect(0, 0, VW, VH);
        backM = backM || PF.span('Making the map', () => Moba.loadMap(Moba.cleanMap(MAPS.city)));
        W3.map(backM);
      }
      W3.menu(Moba.ROSTER, o.champ, innerWidth < 960 ? 0 : $('rail').offsetLeft + Math.min(400, $('rail').offsetWidth), /* wider under Controls, the champions stay where they are */ dt, 0, o.chromas, $('splash').offsetWidth && $('splash').offsetWidth + 16);
    }
    return;
  }

  if (mode === 'play' || net) {
    PF.in('Rules');
    if (!net && skip > 0) {
      const a = performance.now();
      while (skip > 0 && !w.over && performance.now() - a < 12) {
        w.tick();
        skip--;
      }
      if (w.over) skip = 0;
    }
    const spd = net ? net.rate : paused || skip ? 0 : rate;
    acc += dt * spd;
    let n = 0;
    while (acc >= TICK && n++ < 16) {
      acc -= TICK;
      if (net) {
        net.tick().forEach(react);
      } else {
        w.tick();
        for (const e of w.events) react(e);
      }
    }
    if (n > 15) acc = 0;
    if (net) net.frame(dt).forEach(react);
    PF.out();
    if (!w || !me) return;
    al = clamp(acc / TICK, 0, 1);
    if (recallS && !(me.recall > 0)) {
      try {
        recallS.stop();
      } catch {}
      recallS = null;
    }
    if (home0 !== (me.home || me.dead)) {
      home0 = me.home || me.dead;
      if (shopOpen) shop(true);
    }

    if (spd && mode === 'play' && rmb && (rmbT -= dt) <= 0) {
      rmbT = .1;
      right(false);
    }
    for (const k in flash) flash[k] -= dt;
    shake = Math.max(0, shake - dt * 4);
    if (calm.matches) shake = 0;

    // the slam follows the cursor until it lands
    if (mouse.in && t - aimT > 30 && me.swing) {
      aimT = t;
      send({ k: 'aim', ...G(mouse.x, mouse.y) });
    }

    tilt();
    if (DD !== ZT) {
      const a = zAt && G(zAt.x, zAt.y);
      DD += (ZT - DD) * (1 - Math.exp(-dt * 14));
      if (Math.abs(ZT - DD) < 1) DD = ZT;
      tilt();
      if (a) {
        const b = G(zAt.x, zAt.y);
        cam.x += a.x - b.x;
        cam.y += a.y - b.y;
      }
    }

    if (locked || centering || (seekT -= dt) > 0) {
      const [x, y] = pos(me);
      cam.x = x;
      cam.y = y;
    } else if (mouse.in && mode === 'play') {
      const v = 2400 * dt;
      const m = 14;
      const b = w.map.box;
      if (mouse.x < m) cam.x -= v;
      if (mouse.x > VW - m) cam.x += v;
      if (mouse.y < m) cam.y += v;
      if (mouse.y > VH - m) cam.y -= v;
      cam.x = clamp(cam.x, b.x0, b.x1);
      cam.y = clamp(cam.y, b.y0, b.y1);
    }

    if (swingIt) swingPull();
    castCheck();
    if (show) show.step();

    Snd.ear = { x: cam.x, y: cam.y };
    view = w.view(0);
    hover = mouse.in && !me.dead ? under(true, champOnly()) : null;
    cursor(aim || aimed ? 'a' : hover ? (hover.team !== 0 ? 't' : 'f') : 'n');
    if (picked && ((picked.t += dt) > .5 || picked.u.dead)) picked = null;
    draw(dt * spd);
    PF.in('Buttons, map and tips');
    hud(dt);
    /* the match picture runs at the game's speed, the screen around it does not */
    if ((hudT += dt) > .06) {
      hudT = 0;
      minimap();
      if ((syncN = (syncN + 1) % 4) === 0) panel.sync();
      tip();
    }
    PF.out();
  }
}

function effects() {
  const keep = o.map;
  const was = o.tune;
  o.map = 'city';
  o.tune = {};
  begin();
  o.map = keep;
  o.tune = was;
  if (!w) return;
  news = [];
  $('hud').hidden = true;
  document.body.classList.add('showing');

  show = PF.span('Opening the Workshop', () => Show({
    el,
    ask,
    W3,
    react,
    mark: p => mark(p, 'fg'),
    pick: lock,
    /* for the effects library */
    feel: () => panel.feel(),
    spot: () => pos(me),
    now: () => (W3 ? W3.now : 0),
    get w() {
      return w;
    },
    get me() {
      return me;
    },
    speed(v) {
      rate = v;
    },
    /* left and low: how many pixels the page covers there, so the fight stays in the middle of what is free */ look(
      x,
      y,
      far,
      left,
      low,
      yaw = null
    ) {
      seekT = 0;
      locked = false;
      DD = ZT = D0 * far;
      tilt();
      const off = ((left / 2) * DD) / F;
      cam =
        yaw == null
          ? { x: x - off, y: y - ((low / 2) * DD) / F / PS }
          : { x: x - off * Math.cos(yaw), y: y + off * Math.sin(yaw) };
    }
  }));
}

const start = d => {
  if (d && d.o) load(d.o);
  $('nick').value = o.name || '';
  for (const { v, what } of (window.PATCH || []).slice(0, 2).reverse()) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = 'v' + v;
    p.append(b, what.join(', '));
    for (const box of document.querySelectorAll('.patch')) box.append(p.cloneNode(true)); // above the map, and at the bottom right of the menu
  }
  if (window.BUILD) {
    $('build').hidden = false;
    $('build').textContent = `Branch ${BUILD.branch}, ${BUILD.commit}. ${BUILD.note}`;
  }
  $('open').onclick = () => dial('', 'match');
  $('lane').onclick = () => dial('', 'lane');
  $('reset').onclick = () => {
    $('reset').blur();
    ask({ k: 'pt', a: 'reset' });
  };
  $('duel').onclick = () => dial('', 'duel');
  $('arena').onclick = () => {
    dialT = performance.now();
    open('Testing arena', 'tool', 'Joining', () => dial('ARENA'));
  };
  /* the Workshop opens in this page, so everything that is loaded already stays. Going back in the browser loads the page again */
  const workshop = () => {
    if (wire) {
      wire.send({ k: 'bye' });
      wire.close();
    }
    gone();
    history.pushState(null, '', '/?effects');
    addEventListener('popstate', () => location.reload());
    open('Workshop', 'tool', 'Building the city', effects);
  };
  addEventListener('workshop', workshop);
  document.querySelector('a[href="/?effects"]').onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !W3) return;
    e.preventDefault();
    workshop();
  };
  let first = null; // where this page opens, if not on the home screen. Done at the end, so the home screen is never built for nothing
  $('nick').onchange = () => {
    if (room && room.arena) {
      o.name = $('nick').value.trim();
      save();
      wire.hello.name = o.name;
      wire.send({ k: 'name', v: o.name });
    }
  };
  setTimeout(look, 50);
  $('join').onclick = () => {
    const c = $('code').value.trim().toUpperCase();
    if (c.length === 4) {
      dial(c);
    } else {
      joinNote = 'A room code has four letters';
      build();
    }
  };
  $('code').onkeydown = e => {
    if (e.key === 'Enter') $('join').click();
  };
  if (/^\?effects/.test(location.search)) {
    first = effects;
  } else if (
    window.ONLINE &&
    (/^#arena$/i.test(location.hash) ||
      (!/^#([A-Za-z]{4}|bathhouse)$/.test(location.hash) && window.BUILD && BUILD.branch !== 'main'))
  ) {
    first = () => dial('ARENA');
  } /* every branch except main opens in the testing arena */ else if (
    window.ONLINE &&
    /^#[A-Za-z]{4}$/.test(location.hash)
  ) {
    $('code').value = location.hash.slice(1).toUpperCase();
    if (o.name) {
      first = () => dial($('code').value);
    } else {
      joinNote = 'Type your name and press Join';
    }
  }
  if (!W3) {
    $('sub').textContent = 'This browser has no WebGL 2, so the game cannot draw.';
  }
  cursor('n');
  size();
  tab('play');
  build();
  if (first === effects) {
    open('Workshop', 'tool', 'Building the city', effects);
  } else if (first) {
    dialT = performance.now();
    open('Testing arena', 'tool', 'Joining', first);
  } else {
    open('Main menu', 'ink', 'Building the bathhouse', () => {});
  }
  requestAnimationFrame(frame);
  setTimeout(() => Snd.bake(), 300);
  document.fonts?.ready.then(() => build());
  if (window.ONLINE) {
    Chat.start({
      name: () => o.name || '',
      rename(name) {
        o.name = $('nick').value = name;
        save();
        if (!wire) return;
        wire.hello.name = name;
        wire.send({ k: 'name', v: name });
      },
      playing: () => mode === 'play' && !show,
      /* keys that were down when the chat opened come up in there, so let go of them here */
      open() {
        centering = aim = false;
        swingIt = aimed = null;
      },
      used() {
        if (room && wire) wire.send({ k: 'here' }); // writing in the fountain of the arena is not being away
      }
    });
  }
};

window.claude?.hot?.snapshot?.(() => ({ o }));
if (window.claude?.hot?.ready) {
  window.claude.hot.ready(start);
} else {
  start(window.claude?.hot?.data ?? {});
}

window.__m = {
  get W3() {
    return W3;
  },
  get w() {
    return w;
  },
  get me() {
    return me;
  },
  P,
  get mode() {
    return mode;
  },
  get net() {
    return net;
  },
  get room() {
    return room;
  },
  get cam() {
    return cam;
  }
};
})();
