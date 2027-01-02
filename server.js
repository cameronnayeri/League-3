'use strict';
/* The game server. It owns every match: pages only send commands and draw what they are told.
   Run: node server.js    Port: PORT (8787)    Needs: npm install */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const here = f => [path.join(__dirname, 'public', f), path.join(__dirname, f)].find(p => fs.existsSync(p));

globalThis.ClipperLib = require(here('clipper.js'));
const mm = require(here('mapgen.js'));
globalThis.makeMap = mm;
globalThis.editMap = mm.editMap;

const Chromas = require(here('chromas.js'));
const Perf = (globalThis.Perf = require(here('perf.js'))); // how long every step takes, shown by /status and F8
const Moba = require(here('engine.js'));
const MAPS = require(here('maps.js'));
const Net = require(here('net.js'));
const { CHAMPS, ROSTER, ITEMS, TICK } = Moba;
/* everything a player sends goes through these. A list or an object where a word belongs counts as nothing */
const text = v => (typeof v === 'string' ? v : '');
const own = (o, k, arena) => {
  if (typeof k !== 'string' || !Object.prototype.hasOwnProperty.call(o, k)) return false;
  return !(o[k] || {}).dev || !!arena || !!process.env.MOBA_TEST; // dev: a champion who is not finished. Only the testing arena and the tests may pick them
};
const PORT = +process.env.PORT || 8787, SIZE = 3, AFK = +process.env.AFK_MS || 45000, log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

/* ---------- the page ---------- */
const BUILD = process.env.BUILD_BRANCH ? { branch: process.env.BUILD_BRANCH, commit: process.env.BUILD_COMMIT || '', note: process.env.BUILD_NOTE || '' } : null; // filled in by deploy/moba
/* the version and the last changes above the map, for the branch this is. tools/push.js writes it with every push */
const PATCH = (() => { try { const b = BUILD ? BUILD.branch : fs.readFileSync(path.join(__dirname, '.git', 'HEAD'), 'utf8').trim().replace('ref: refs/heads/', ''); return JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'patch', b.replace(/[^\w.-]/g, '-') + '.json'), 'utf8')); } catch { return []; } })();

const TYPES = { js: 'text/javascript', html: 'text/html; charset=utf-8', woff2: 'font/woff2', glb: 'model/gltf-binary', json: 'application/json', wav: 'audio/wav', css: 'text/css', jpg: 'image/jpeg', svg: 'image/svg+xml', sfx: 'application/octet-stream', wasm: 'application/wasm', png: 'image/png', pack: 'application/octet-stream' };
const files = {};
for (const f of ['perf.js', 'load.js', 'speed.js', 'clipper.js', 'mapgen.js', 'coast.js', 'maps.js', 'champs.js', 'items.js', 'chromas.js', 'holds.js', 'bots.js', 'engine.js', 'icons.js', 'tips.js', 'sound.js', 'net.js', 'online.js', 'panel.js', 'keys.js', 'clicks.js', 'pings.js', 'target.js', 'shop.js', 'recap.js', 'death.js', 'aims.js', 'hurtbar.js', 'hpbars.js', 'splash.js', 'game.js', 'pieces.js', 'works.js', 'houses.js', 'gfx.js', 'looks.js', 'metal.js', 'fro.js', 'dangle.js', 'tails.js', 'hair.js', 'grip.js', 'held.js', 'hold-page.js', 'lid.js', 'models.js', 'anims.js', 'city.js', 'bath.js', 'juice.js', 'vfx.js', 'show-human.js', 'show.js', 'gimbal.js', 'human.js', 'moves/beebo.json', 'channel.js', 'moves/channel.json', 'lock.js', 'world.js', 'chat.js', 'ui.css', 'favicon.svg', 'favicon.png', 'overpass.woff2']) {
  files['/' + f] = fs.readFileSync(here(f));
}
files['/maker'] = fs.readFileSync(here('maker.html')); // the map maker
files['/editor'] = fs.readFileSync(here('editor.html')); // the map editor: draw a map with curves, shapes and brushes
files['/hold'] = fs.readFileSync(here('hold.html')); // the held items tool: puts guns and other things in hands
const three = f => path.join(__dirname, 'node_modules', 'three', f); // three.js draws the 3D, served from the installed package
for (const [u, f] of [['three.module.js', 'build/three.module.js'], ['three.core.js', 'build/three.core.js'], ['addons/loaders/GLTFLoader.js', 'examples/jsm/loaders/GLTFLoader.js'], ['addons/utils/BufferGeometryUtils.js', 'examples/jsm/utils/BufferGeometryUtils.js'], ['addons/utils/SkeletonUtils.js', 'examples/jsm/utils/SkeletonUtils.js']]) files['/three/' + u] = fs.readFileSync(three(f));
// the glow on the effects layer (vfx.js)
for (const f of [
  'postprocessing/Pass.js',
  'postprocessing/UnrealBloomPass.js',
  'shaders/CopyShader.js',
  'shaders/LuminosityHighPassShader.js'
]) {
  files['/three/addons/' + f] = fs.readFileSync(three('examples/jsm/' + f));
}
// only for the held items tool
const HOLD = ['controls/OrbitControls.js', 'controls/TransformControls.js', 'loaders/FBXLoader.js', 'curves/NURBSCurve.js', 'curves/NURBSUtils.js', 'libs/fflate.module.js'];
for (const f of HOLD) files['/three/addons/' + f] = fs.readFileSync(three('examples/jsm/' + f));
// pictures for the effects
for (const f of fs.readdirSync(here('vfx'))) {
  if (/\.png$/.test(f)) files['/vfx/' + f] = fs.readFileSync(here('vfx/' + f));
}
// how each champion's abilities look, a file each
for (const f of fs.readdirSync(here('fx'))) files['/fx/' + f] = fs.readFileSync(here('fx/' + f));
// surfaces on the street, and their test bench in the Workshop
for (const f of ['glsl.js', 'strips.js', 'ground.js', 'fronts.js', 'tar.js', 'oil.js', 'blade.js', 'hex.js', 'grounddemo.js']) {
  files['/' + f] = fs.readFileSync(here(f));
}
// finished models from the Blender pipeline
const assets = path.join(__dirname, 'public', 'assets');
if (fs.existsSync(assets)) {
  for (const f of fs.readdirSync(assets)) {
    if (/\.(glb|json|sfx)$/.test(f)) files['/assets/' + f] = fs.readFileSync(path.join(assets, f));
  }
}
for (const d of ['face', 'item', 'fx', 'bld', 'theme', 'splash', 'held']) { const p = path.join(assets, d); if (fs.existsSync(p)) for (const f of fs.readdirSync(p)) if (/\.(jpg|svg|png)$/.test(f) || (d === 'bld' && /\.json$/.test(f)) || (d === 'held' && /\.glb$/.test(f))) files[`/assets/${d}/${f}`] = fs.readFileSync(path.join(p, f)); } // pictures of champions and items for the menus
files['/boulder.js'] = fs.readFileSync(here('boulder.js'));
files['/tarot.js'] = fs.readFileSync(here('tarot.js'));
files['/beebo.js'] = fs.readFileSync(here('beebo.js'));
files['/crow.js'] = fs.readFileSync(here('crow.js'));
files['/jerry.js'] = fs.readFileSync(here('jerry.js'));
for (const d of ['crow', 'jerry']) for (const f of fs.readdirSync(here(d))) files[`/${d}/` + f] = fs.readFileSync(here(`${d}/` + f));
files['/assets/index.json'] = Buffer.from(JSON.stringify(Object.keys(files).filter(k => /^\/assets\/[^/]+\.json$/.test(k) && k !== '/assets/index.json').map(k => JSON.parse(files[k])).sort((a, b) => a.name < b.name ? -1 : 1))); // the list the lab shows
files['/'] = Buffer.from('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="/favicon.png" sizes="48x48" type="image/png"><link rel="icon" href="/favicon.svg" sizes="any" type="image/svg+xml"><style>body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style><script>window.ONLINE=1;window.BUILD=' + JSON.stringify(BUILD).replace(/</g, '\\u003c') + ';window.PATCH=' + JSON.stringify(PATCH).replace(/</g, '\\u003c') + '</script></head><body>' + fs.readFileSync(here('page.html'), 'utf8') + '</body></html>');

// pages that are older than the server load again
const VER = crypto.createHash('sha1');
for (const k in files) VER.update(files[k]);
const ver = VER.digest('hex').slice(0, 12);

const tags = {};
const zipped = {};
const seal = k => {
  tags[k] = crypto.createHash('sha1').update(files[k]).digest('hex').slice(0, 12);
  if (!k.endsWith('woff2')) zipped[k] = zlib.gzipSync(files[k]);
};
for (const k in files) if (k !== '/') seal(k);

/* a browser keeps every file for good, under an address with its version in it (?v=), and asks for nothing twice. Before this, every visit asked the
   server about 140 files one after the other whether they had changed. The page itself is always asked for, and it knows all the versions:
   scripts and styles get theirs here, everything the scripts load goes through at('assets/...') */
const stamped = k => k + '?v=' + tags[k];
const MODULES = Object.keys(files).filter(k => /^\/three\//.test(k) || (/^\/[\w-]+\.js$/.test(k) && /^(import|export) /m.test(String(files[k]))));
{
  const imports = { three: stamped('/three/three.module.js') };
  for (const k of MODULES) {
    imports[k] = stamped(k);
    if (k.startsWith('/three/addons/')) imports[k.slice(1)] = stamped(k);
  }
  const seen = Object.fromEntries(Object.keys(files).filter(k => /^\/(assets|moves|vfx)\//.test(k)).map(k => [k.slice(1), tags[k]]));
  const toolOnly = k => k === '/hold-page.js' || HOLD.some(f => k === '/three/addons/' + f); // the game itself does not need these
  const whole = (f, ahead) => String(files[f])
    .replace('window.ONLINE=1;', () => `window.ONLINE=1;window.VER='${ver}';window.TAGS=${JSON.stringify(seen)};window.at=p=>TAGS[p]?p+'?v='+TAGS[p]:p;`)
    .replace(/<script type="importmap">.*?<\/script>/, () => `<script type="importmap">${JSON.stringify({ imports })}</script>` + MODULES.filter(ahead).map(k => `<link rel="modulepreload" href="${stamped(k)}">`).join(''))
    .replace(/(<script[^>]* src=|<link rel="stylesheet" href=)"([\w/.-]+)"/g, (all, tag, f) => (tags['/' + f] ? `${tag}"${stamped('/' + f)}"` : all));
  files['/'] = Buffer.from(whole('/', k => !/grounddemo/.test(k) && !toolOnly(k)));
  files['/hold'] = Buffer.from(whole('/hold', k => toolOnly(k) && !/FBX|curves|fflate/.test(k)));
  seal('/');
  seal('/hold');
}
// the old model lab: the Workshop does its job now
const web = http.createServer((q, s) => {
  const p = q.url.split('?')[0];
  if (p === '/health') {
    s.end('ok');
    return;
  }
  if (p === '/lab') {
    s.writeHead(302, { location: '/?effects' });
    s.end();
    return;
  }

  if (p === '/status') {
    s.end(
      JSON.stringify({
        playing: [...rooms.values()].filter(q => q.w && [...q.all.values()].some(v => v.ws)).length,
        people: wss.clients.size,
        /* the last 600 steps of the rules, 10 seconds of one match: ms for a step, and for each part of it */
        steps: Perf.sum()
      })
    );
    return;
  }
  if (p === '/rooms') {
    s.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    s.end(
      JSON.stringify(
        [...rooms.values()]
          .filter(q => q.listed && [...q.all.values()].some(v => v.ws))
          .slice(0, 40)
          .map(q => ({
            code: q.code,
            host: (q.all.get(q.host) || {}).name || '',
            mode: q.mode,
            n: q.all.size,
            max: cap(q) * 2,
            on: !!q.w,
            duel: !!q.doc.duel,
            lanes: q.doc.lanes
          }))
      )
    );
    return;
  }
  if (!own(files, p) || q.method !== 'GET') {
    s.writeHead(404);
    s.end('Not found');
    return;
  }

  const etag = `"${tags[p]}"`;
  const h = {
    'content-type': TYPES[p === '/' || p === '/maker' || p === '/editor' || p === '/hold' ? 'html' : p.split('.').pop()],
    etag,
    'cache-control': q.url.endsWith('?v=' + tags[p]) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff'
  };
  if (q.headers['if-none-match'] === etag) {
    s.writeHead(304, h);
    s.end();
    return;
  }

  const z = zipped[p] && /gzip/.test(q.headers['accept-encoding'] || '');
  if (z) h['content-encoding'] = 'gzip';
  s.writeHead(200, h);
  s.end(z ? zipped[p] : files[p]);
});

/* ---------- rooms ---------- */
const rooms = new Map();
const LET = 'ABCDEFGHJKMNPQRSTUVWXYZ';

const code = () => {
  for (;;) {
    const c = Array.from({ length: 4 }, () => LET[crypto.randomInt(LET.length)]).join('');
    if (!rooms.has(c)) return c;
  }
};

const num = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);

const clean = s =>
  text(s)
    .replace(/[^\p{L}\p{N} _.'-]/gu, '')
    .trim()
    .slice(0, 14) || 'Player';

const say = (p, m) => {
  if (p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(m));
};

const lobby = r => {
  const m = {
    k: 'lobby',
    code: r.code,
    arena: !!r.arena,
    mode: r.mode,
    open: r.open,
    listed: r.listed,
    bots: r.bots,
    duel: !!r.doc.duel,
    foe: r.foe,
    picks: r.picks,
    skill: r.skill,
    on: !!r.w,
    host: r.host,
    lanes: r.doc.lanes,
    mapName: r.mapName,
    tuned: Object.keys(r.w ? r.w.tuned : r.tune).length,
    all: [...r.all.values()].map(p => ({ id: p.id, name: p.name, team: p.team, champ: p.champ, here: !!p.ws, ping: p.ping, ready: p.ready }))
  };
  for (const p of r.all.values()) say(p, { ...m, you: p.id });
};

const room = c => {
  const r = {
    code: c,
    all: new Map(),
    host: null,
    mode: 'match',
    open: true,
    listed: true,
    bots: 0, // how many a side they fill up to
    foe: '', // in the bot arena: which champion the bot plays, '' is a surprise
    picks: [Array(SIZE).fill(''), Array(SIZE).fill('')], // which champion a bot on each seat plays, '' is random
    skill: 'medium', // how well they play, see SKILL in public/bots.js
    doc: Moba.cleanMap(MAPS.train || MAPS.city),
    mapName: MAPS.train ? 'Train map' : 'City',
    tune: {},
    w: null,
    empty: 0
  };
  rooms.set(c, r);
  log('room', c, 'opened');
  return r;
};

/* One Lane: one straight lane to fight each other on, with the testing tools. Alone you meet a bot, a friend takes its place */
const lane = r => Object.assign(r, { mode: 'practice', bots: 1, doc: Moba.cleanMap(MAPS.lane), mapName: 'One lane' });

/* Bot arena: a tiny room with one bot and nothing else. It plays rounds, see round() in engine.js */
const duel = r => Object.assign(r, { mode: 'practice', bots: 1, listed: false, doc: Moba.cleanMap(MAPS.duel), mapName: 'Bot arena' });
/* a side without people gets a bot, a side with people has none */
function rival(r) {
  if (!r.w || !r.doc.duel) return;
  const on = [...r.all.values()].filter(p => p.u);
  for (const t of [0, 1]) {
    const bots = r.w.champs.filter(u => u.seat && u.team === t);
    if (on.some(p => p.team === t) || !on.length) {
      for (const u of bots) r.w.leave(u);
    } else if (!bots.length) {
      const free = ROSTER.filter(k => k !== r.met && !on.some(p => p.champ === k));
      r.met = r.foe || free[crypto.randomInt(free.length)];
      r.w.addBot(t, r.met, { mode: 'fight', skill: r.skill, level: 6 }).seat = true;
    }
  }
  r.w.tool(on[0] && on[0].u, { a: 'round' });
}

/* the testing arena: one room that is always running, open to everyone who visits. It starts fresh once it has been
   empty for a minute */
const cap = r => (r.arena ? 5 : SIZE);
const HALL = Moba.cleanMap(MAPS.arena);
const arena = () => Object.assign(room('ARENA'), { arena: true, mode: 'practice', listed: false, doc: HALL, mapName: 'Testing arena' });

const side = r => {
  if (r.arena) return [...r.all.values()].filter(p => p.team === 0).length < cap(r) ? 0 : 1;
  const n = t => [...r.all.values()].filter(p => p.team === t).length;
  return n(0) <= n(1) ? 0 : 1;
};

function begin(r) {
  r.w = Moba.World(r.doc);
  r.w.setAll(r.tune);
  Object.assign(r, { tick: 0, feeds: 0, next: performance.now(), done: 0, rate: 1, paused: false, skip: 0 });
  if (r.arena) r.mapName = 'Testing arena';
  r.jam = r.doc.edits.length > 0 && !r.w.joined(); // drawn walls that shut a lane
  if (r.arena) {
    const w = r.w;
    const d = { mode: 'still', level: 6 };
    w.opt.waves = false;
    w.bare[0] = w.bare[1] = true;
    w.addBot(1, ROSTER[0], { ...d, x: 150, y: 0, prop: 'Training dummy' });
    w.addBot(0, ROSTER[0], { ...d, x: -800, y: -260, prop: 'Friendly dummy' });
  }
  for (const p of r.all.values()) {
    p.ready = false;
    enter(r, p);
  }
  rival(r);
  /* bots play what the host picked for their seat, the others somebody different every time who nobody has yet */
  const seats = [];
  for (const t of r.doc.duel ? [] : [0, 1]) {
    for (let i = [...r.all.values()].filter(p => p.team === t).length; i < r.bots; i++) seats.push([t, r.picks[t][i]]);
  }
  const free = ROSTER.filter(k => ![...r.all.values()].some(p => p.champ === k) && !seats.some(q => q[1] === k));
  for (const [t, k] of seats) {
    const key = k || free.splice(crypto.randomInt(free.length), 1)[0];
    r.w.addBot(t, key, { mode: 'fight', skill: r.skill }).seat = true;
  }
  log('room', r.code, r.mode, 'started,', r.all.size, 'players');
  lobby(r);
  wake();
}

function enter(r, p) {
  /* whoever joins later takes the seat of a bot */
  const bot = r.w.champs.find(u => u.seat && u.team === p.team);
  if (bot) r.w.leave(bot);
  p.u = r.w.join(p.id, p.team, p.champ, { name: p.name, spells: p.spells, chroma: p.chroma });
  if (r.arena) {
    p.u.y = p.u.py += ((r.all.size % 5) - 2) * 90;
    r.w.tool(p.u, { a: 'six' });
    r.w.tool(p.u, { a: 'free', v: true });
    r.w.flush();
  }
  if (r.doc.duel) {
    r.w.tool(p.u, { a: 'six' });
    r.w.flush();
  }
  /* the arena starts with No cooldowns on */
  hello(r, p);
}

function hello(r, p) {
  Object.assign(p, {
    ack: 0,
    ackTick: r.tick,
    base: new Map(),
    priv: Net.blank(Net.P.length),
    known: new Set(),
    extra: new Map(),
    coins: new Set(),
    items: '',
    st: '',
    ul: 'null', // enemy ult cooldowns, as last sent
    look: null, // whom they clicked, for the target frame
    card: '',
    full: true
  });
  say(p, {
    k: 'go',
    map: r.w.doc,
    tune: r.w.tuned,
    ids: r.w.ids(),
    mode: r.mode,
    can: may(r, p),
    rate: r.rate,
    paused: r.paused,
    you: p.u.id,
    team: p.team,
    t: r.w.t,
    tick: r.tick
  });
}

const may = (r, p) => r.mode === 'practice' && (r.open || p.id === r.host);
const all = (r, m) => {
  for (const p of r.all.values()) say(p, m);
};

function end(r) {
  if (r.arena) {
    r.doc = HALL;
    r.tune = {};
    return begin(r);
  }
  if (r.w) {
    r.doc = r.w.doc;
    r.tune = { ...r.w.tuned };
  }
  r.w = null;
  for (const p of r.all.values()) {
    p.u = null;
    p.ready = false;
  }
  lobby(r);
}

function out(r, p) {
  if (r.all.get(p.id) !== p) return;
  r.all.delete(p.id);
  if (r.w && p.u) {
    r.w.leave(p.u);
    p.u = null;
    rival(r);
  }
  if (r.host === p.id) {
    const n = [...r.all.values()].find(q => q.ws);
    if (n) r.host = n.id;
  }
  lobby(r);
}

/* ---------- what each player is sent ---------- */
const PRIV = new Set(['catch', 'toss', 'miss', 'loot', 'grave', 'no', 'cancel', 'blocked', 'buy', 'rank', 'level', 'recall', 'buff', 'warn']);
const ALL = new Set(['over', 'fall', 'rise', 'boss', 'slain', 'wanted']);
const SKIP = new Set(['land', 'die', 'spell', 'calm']);
const r1 = v => Math.round(v * 10) / 10;
let ids = 1;
const sid = o => o.sid || (o.sid = ids++);
/* a coin somebody on the other team has to catch: you see it too, where you can see */
const theirs = (w, p, c) => c.own.team !== p.team && (w.cheat.map || w.bare[p.team] || w.lit(p.team, c.x0, c.y0) || w.lit(p.team, c.x, c.y));

const lights = (w, p, e) => w.cheat.map || w.bare[p.team] || w.lit(p.team, e.x, e.y);
/* they see the spot but not who did it. They are told which champion, and nothing about where: the spot stands in for that,
   and the direction, which would point back to them, is always the same */
const blind = (w, p, e) => e.spot && !w.sees(p.team, e.u) && { u: { i: e.u.id, x: r1(e.x), y: r1(e.y), tm: e.u.team, kd: e.u.kind, nm: e.u.name, key: e.u.key }, ...(e.dx != null ? { dx: 0, dy: 1 } : {}) };

function tells(w, p, e) {
  if (SKIP.has(e.k)) return false;
  if (e.k === 'ping') return e.u.team === p.team; // only your own team, wherever it is
  const o = e.u || (e.c && e.c.own);
  // how an enemy coin ends, if you saw it and still see who it was for
  if ((e.k === 'catch' || e.k === 'miss') && o !== p.u) return p.coins.has(e.c.sid) && w.sees(p.team, o);
  if (PRIV.has(e.k)) return o === p.u;
  if (ALL.has(e.k)) return true;
  if (e.k === 'camp') return ['dragon', 'baron'].includes(e.c.def.of[0]);
  if (e.k === 'num') return e.by === p.u || e.t === p.u;
  /* sly: your own ability reached somebody you cannot see, and it must not give them away */
  if (e.u === p.u && !e.sly) return true;
  /* spot: it happens at x, y, away from whoever did it. Seeing that place is enough, see blind() */
  if (e.spot && lights(w, p, e)) return true;
  const q = e.t || e.u;
  return q ? w.sees(p.team, q) : w.lit(p.team, e.x, e.y);
}

function pack(w, p, e) {
  const o = {};
  for (const k in e) {
    if (e.k === 'catch' && e.u !== p.u && (k === 'g' || k === 'streak')) continue; // what an enemy earned is their business
    const v = e[k];
    if (v && typeof v === 'object') {
      if (v.kind) {
        o[k] =
          w.sees(p.team, v) || ALL.has(e.k)
            ? { i: v.id, x: r1(v.x), y: r1(v.y), tm: v.team, kd: v.kind, ty: v.type, nm: v.name }
            : { i: v.id };
      } else if (k === 'rc') {
        o[k] = v; // what killed them, see grave() in engine.js
      } else if (k === 'c') {
        o[k] = v.own ? { id: sid(v), x: r1(v.x), y: r1(v.y) } : { x: r1(v.x), y: r1(v.y), of: v.def.of };
      } else if (v.x != null) {
        o[k] = { x: r1(v.x), y: r1(v.y) };
      }
    } else {
      o[k] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    }
  }
  return Object.assign(o, blind(w, p, e));
}

const bornOf = u =>
  u.kind === 'champ'
    ? [u.id, u.kind, u.key, u.team, u.name, u.prop ? 3 : u.dummy ? 2 : u.bot ? 1 : 0]
    : [u.id, u.kind, u.type, u.team, u.max];

function shotOf(s) {
  const o = { id: sid(s), k: s.k, team: s.team, by: s.by ? s.by.id : 0, x: r1(s.x), y: r1(s.y), big: s.big ? 1 : 0 };
  if (s.f) {
    o.f = s.f.id;
  } else {
    Object.assign(o, { dx: s.dx, dy: s.dy, w: s.w, ox: s.ox, oy: s.oy });
  }
  if (s.key) o.key = s.key;
  if (s.used) o.used = s.used;
  if (s.red) o.red = 1;
  if (s.sure) o.sure = 1;
  return o;
}

const W = new Net.Writer();

function feed(r, p, evs) {
  const w = r.w;
  const u = p.u;
  const T = p.team;
  const v = w.view(T);
  const m = {};
  const now = new Set();
  const add = (k, x) => (m[k] || (m[k] = [])).push(x);
  const even = r.feeds % 2 === 0 || p.full;
  const slow = r.feeds % 10 === 0 || p.full;
  if (!p.ws || p.ws.readyState !== 1) return;

  for (const q of v.units) {
    if (q.kind !== 'building') {
      now.add(q.id);
      if (!p.known.has(q.id)) {
        p.known.add(q.id);
        add('a', bornOf(q));
      }
    }
  }
  for (const id of p.known) {
    if (!now.has(id)) {
      p.known.delete(id);
      p.base.delete(id);
    }
  }

  const ex = new Set();
  for (const s of v.shots) {
    const id = sid(s);
    ex.add(id);
    if (!p.extra.has(id)) {
      p.extra.set(id, 's');
      add('s', shotOf(s));
    }
  }
  for (const z of v.zones) {
    const id = sid(z);
    ex.add(id);
    if (!p.extra.has(id)) {
      p.extra.set(id, z.d);
      add('z', {
        id,
        x: r1(z.x),
        y: r1(z.y),
        r: z.r,
        t: z.t,
        d: z.d,
        team: z.team,
        up: z.up ? 1 : 0,
        own: z.own ? z.own.id : 0,
        ...(z.k ? { k: z.k, fx: z.fx, fy: z.fy, half: z.half, lob: z.lob, v: z.v } : {}),
        ...(z.net ? { net: z.net, st: z.net.map(k => z[k]) } : {}) // a zone that moves (Beebo's ball): what it is doing now
      });
      if (z.net) (p.revs ||= new Map()).set(id, z.rev);
    } else if (p.extra.get(id) !== z.d) { // it lasts longer now, like Boulder's wall after a bounce
      p.extra.set(id, z.d);
      add('zd', [id, z.d]);
    }
    if (z.net && p.revs.get(id) !== z.rev) { // it was hit or changed its way: where it is and what it does from here
      p.revs.set(id, z.rev);
      add('zs', [id, r1(z.x), r1(z.y), ...z.net.map(k => z[k])]);
    }
  }

  for (const id of p.extra.keys()) {
    if (!ex.has(id)) {
      p.extra.delete(id);
      if (p.revs) p.revs.delete(id);
      add('x', id);
    }
  }
  for (const c of w.coins) {
    if (!p.coins.has(sid(c)) && (c.own === u || theirs(w, p, c))) {
      p.coins.add(c.sid);
      add('c', {
        id: c.sid,
        x0: r1(c.x0),
        y0: r1(c.y0),
        x: r1(c.x),
        y: r1(c.y),
        t: c.t,
        fly: c.fly,
        big: c.big ? 1 : 0,
        ride: c.ride ? 1 : 0,
        ...(c.own === u ? {} : { by: c.own.id })
      });
    }
  }
  for (const e of evs) if (tells(w, p, e)) add('e', pack(w, p, e));

  const it = u.items.join() + JSON.stringify(u.packs);
  if (it !== p.items) {
    p.items = it;
    m.it = u.items;
    m.pk = u.packs; // how many potions
  }
  if (slow) {
    const st = JSON.stringify({
      c: w.camps.map(c => (c.known[T] ? (c.type === 'pit' ? c.def.of[0] : c.type) : 0)),
      tm: w.team,
      over: w.over,
      opt: w.opt,
      bare: w.bare[T],
      jam: r.jam ? 1 : 0,
      sc: w.champs
        .filter(c => !c.dummy)
        .map(c => [
          c.id,
          c.name,
          c.key,
          c.team,
          c.level,
          c.score.kills,
          c.score.deaths,
          c.score.minions,
          c.score.caught,
          c.score.missed,
          Math.round(c.score.earned),
          r.all.get(c.pid) && r.all.get(c.pid).ping,
          c.score.assists,
          w.bounty(c)
        ])
    });
    if (st !== p.st) {
      p.st = st;
      m.st = JSON.parse(st);
    }
  }

  if (w.over && p.recap !== w) {
    p.recap = w; // once, for the screen after the match
    m.rc = w.recap();
  }

  /* enemy ult cooldowns, only for a team with a Tarot. A message of its own, so the seconds do not send all the scores again */
  if (slow) {
    const ul = JSON.stringify(w.ults(T));
    if (ul !== p.ul) {
      p.ul = ul;
      m.ul = JSON.parse(ul);
    }
  }

  /* the target frame (public/target.js): everything about the one unit this player clicked, only while they can see it */
  if (p.look != null && (slow || !p.card)) {
    const q = v.units.find(q => q.id === p.look);
    const c = q ? JSON.stringify(Net.card(w, q)) : p.card;
    if (c !== p.card) {
      p.card = c;
      m.tg = JSON.parse(c);
    }
  }

  if (Object.keys(m).length) {
    m.k = 't';
    m.n = r.tick;
    p.ws.send(JSON.stringify(m));
  }

  if (p.ws.bufferedAmount > 40000) return; // their line is full: skip a picture instead of queueing old ones

  W.o = 0;
  W.u8(1);
  W.u32(r.tick);
  W.u32(p.ack);
  W.u32(p.ackTick);
  const cs = v.units.filter(q => q.kind === 'champ');
  W.u8(cs.length);
  for (const c of cs) {
    let b = p.base.get(c.id);
    if (!b) p.base.set(c.id, (b = Net.blank(Net.C.length)));
    W.u16(c.id);
    W.delta(Net.champ(c), b);
  }
  W.delta(Net.priv(u), p.priv);

  const sh = v.shots.slice(0, 250);
  W.u8(sh.length);
  for (const s of sh) {
    W.u32(s.sid);
    W.i16(s.x * Net.S);
    W.i16(s.y * Net.S);
    W.u8(s.sure ? Math.round(Math.max(0, Math.min(5.1, s.len / s.v)) * 50) : 0); // how many seconds a boulder has left, up to 5.1
  }
  // yours that the page also rolls itself: everything needed to put it right
  const own = v.shots.filter(s => s.sure && s.by === u).slice(0, 20);
  W.u8(own.length);
  for (const s of own) {
    W.u32(s.sid);
    for (const f of Net.ROCK) W.f32(+s[f] || 0);
  }

  const us = even ? v.units.filter(q => q.kind === 'minion' || q.kind === 'monster') : null;
  W.u8(us ? 1 : 0);
  if (us) {
    W.u16(us.length);
    for (const q of us) {
      W.u16(q.id);
      W.i16(q.x * Net.S);
      W.i16(q.y * Net.S);
      W.u16(Math.ceil((Math.max(0, q.hp) / q.max) * 65535));
      W.i8(q.fx * 127);
      W.i8(q.fy * 127);
      W.u8(
        (q.dead ? 1 : 0) |
          (q.stun > 0 || q.up > 0 ? 2 : 0) |
          (q.slow > 0 ? 4 : 0) |
          (q.root > 0 ? 8 : 0) |
          (q.burn ? 16 : 0) |
          (q.camp && q.camp.foe ? 32 : 0) |
          (q.marks ? 64 : 0) |
          (q.charm && q.charm.fear ? 128 : 0)
      );
      W.u8(q.wind ? Math.max(1, Math.min(255, (q.wind.t / q.wind.d) * 255)) : 0);
    }
  }

  const bs =
    slow || evs.some(e => e.k === 'fall' || e.k === 'rise') || r.feeds % 3 === 0 || p.full
      ? w.units.filter(q => q.kind === 'building')
      : null;
  W.u8(bs ? bs.length : 0);
  if (bs) {
    for (const q of bs) {
      W.u16(q.id);
      W.u16(Math.ceil((Math.max(0, q.hp) / q.max) * 65535));
      W.u8(q.gone ? 1 : 0);
      W.u16(q.tgt && w.sees(T, q.tgt) ? q.tgt.id : 0);
      W.f32(q.back || 0);
    }
  }

  p.full = false;
  p.ws.send(W.done());
}
/* buildings can leave a tick late, so a fallen one is always sent */

function step(r, times = 1) {
  const w = r.w;
  const evs = [];
  for (let i = 0; i < times && !(w.over && i); i++) {
    r.tick++;
    if (!i) {
      for (const p of r.all.values()) {
        if (p.box.length) {
          for (const { s, c } of p.box) {
            if (c.k !== 'sync') w.send(p.id, c);
            p.ack = s;
          }
          p.ackTick = r.tick;
          p.box.length = 0;
        }
      }
    }
    w.tick();
    evs.push(...w.events);
  }
  show(r, evs);
  if (w.over && ++r.done > 60 * 5) end(r);
}

function show(r, evs) {
  r.feeds++;
  Perf.in('Telling the players');
  for (const p of r.all.values()) if (p.u) feed(r, p, evs);
  Perf.out();
}

/* a look at the game while it stands still */
const still = r => {
  if (!r.paused || !r.w) return;
  for (const p of r.all.values()) p.full = true;
  show(r, r.w.flush());
};

/* ---------- the clock: 60 steps a second, as even as the computer allows ---------- */
let running = false;
const WIN = process.platform === 'win32';

function wake() {
  if (!running) {
    running = true;
    loop();
  }
}

function loop() {
  const t = performance.now();
  let soon = Infinity,
    any = false;
  for (const r of rooms.values()) {
    if (r.w) {
      any = true;
      if (r.paused && !r.skip) {
        r.next = t;
        soon = Math.min(soon, t + 16);
        continue;
      }
      if (r.skip > 0) {
        const a = performance.now();
        try {
          while (r.skip > 0 && !r.w.over && performance.now() - a < 14) {
            r.tick++;
            r.skip--;
            r.w.tick();
          }
          if (r.w.over) r.skip = 0;
          if (!r.skip) {
            clock(r);
            for (const p of r.all.values()) p.full = true;
            show(r, []);
          }
        } catch (e) {
          log(e.stack);
          r.skip = 0;
        }
        r.next = performance.now() + 2;
        soon = Math.min(soon, r.next);
        continue;
      }
      if (t - r.next > 250) r.next = t;
      let n = 0;
      while (r.w && !r.paused && performance.now() >= r.next && n++ < 8) {
        try {
          Perf.frame(performance.now());
          step(r, r.rate > 1 ? r.rate : 1);
          Perf.done();
        } catch (e) {
          log('room', r.code, 'stopped:', e.stack);
          for (const p of r.all.values()) say(p, { k: 'bad', s: 'The match hit an error and had to stop' });
          end(r);
        }
        r.next += (1000 * TICK) / Math.min(1, r.rate);
      }
      soon = Math.min(soon, r.next);
    }
  }
  if (!any) {
    running = false;
    return;
  }
  const left = soon - performance.now();
  if (left > (WIN ? 17 : 2.5)) {
    setTimeout(loop, 1);
  } else {
    setImmediate(loop);
  }
}

/* ---------- commands: check everything before the engine sees it ---------- */
const KINDS = new Set(['move', 'amove', 'attack', 'grab', 'stop', 'recall', 'q', 'w', 'e', 'r', 'd', 'f', 't', 'aim', 'let', 'rank', 'buy', 'sell', 'use', 'ping', 'sync']);

function check(c) {
  if (!c || !KINDS.has(c.k)) return null;
  const o = { k: c.k };
  if ('qwerdft'.includes(c.k) || c.k === 'move' || c.k === 'amove' || c.k === 'grab' || c.k === 'aim' || c.k === 'let' || c.k === 'ping') {
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return null;
    o.x = num(c.x, -2e4, 2e4, 0);
    o.y = num(c.y, -2e4, 2e4, 0);
  }
  // the way they pointed as they pressed it. And the side of Gimbal's swing
  if ((c.k === 'e' || c.k === 'w') && Number.isFinite(c.a)) o.a = num(c.a, -7, 7, 0);
  if (c.k === 'e' && (c.s === 1 || c.s === -1)) o.s = c.s;
  if ('qwer'.includes(c.k) && Number.isInteger(c.id)) o.id = c.id; // the ally under the mouse, see friend() in game.js
  if (c.k === 'ping') {
    if (!Moba.PINGS.kinds.includes(c.s)) return null;
    o.s = c.s;
    if (Number.isInteger(c.id)) o.id = c.id;
  }
  /* a held key comes up: which one, and the card the player saw */
  if (c.k === 'let') {
    if (!['q', 'w', 'e', 'r'].includes(c.a)) return null;
    o.a = c.a;
    if (Number.isInteger(c.n)) o.n = num(c.n, 0, 9, 0);
  }
  if (c.k === 'amove' && c.only) o.only = 1; // champions only
  if (c.k === 'attack') {
    if (!Number.isInteger(c.id)) return null;
    o.id = c.id;
  }
  if (c.k === 'rank') {
    if (!['q', 'w', 'e', 'r'].includes(c.a)) return null;
    o.a = c.a;
  }
  if (c.k === 'buy') {
    if (typeof c.item !== 'string' || !own(ITEMS, c.item)) return null;
    o.item = c.item;
  }
  if (c.k === 'sell' || c.k === 'use') {
    if (!Number.isInteger(c.slot) || c.slot < 0 || c.slot > 5) return null;
    o.slot = c.slot;
    if (c.k === 'use' && Number.isFinite(c.x) && Number.isFinite(c.y)) {
      o.x = num(c.x, -2e4, 2e4, 0);
      o.y = num(c.y, -2e4, 2e4, 0);
    }
  }
  return o;
}

const clock = r => {
  for (const p of r.all.values()) {
    p.box.length = 0;
    p.ackTick = r.tick;
  }
  all(r, { k: 'clock', rate: r.rate, paused: r.paused, skip: r.skip > 0, t: r.w.t });
};

/* ---------- practice and playtest. Same checks for everyone, then everyone is told ---------- */
const LEVELS = Object.keys(require('./public/bots.js').SKILL); // the difficulties of the bots
const TOOLS = new Set(['spells', 'skill', 'chroma', 'gold', 'level', 'six', 'refill', 'revive', 'round', 'reset', 'free', 'god', 'ghosted', 'lock', 'port', 'fresh', 'dummy', 'nobots', 'waves', 'wave', 'sweep', 'towers', 'safe', 'mend', 'jungle', 'quick', 'camps', 'boss', 'fog']);

function practice(r, p, m) {
  const w = r.w;
  const c = { a: m.a };
  const no = s => say(p, { k: 'note', s, bad: 1 });
  const who = p.name;
  if (m.k === 'pt') {
    if (m.a === 'champ' || m.a === 'side') {
      const key = m.a === 'champ' ? m.key : p.champ;
      const team = m.a === 'side' ? 1 - p.team : p.team;
      if (!own(CHAMPS, key, true)) return; // with the testing tools an unfinished champion can be played
      if (m.a === 'side' && [...r.all.values()].filter(q => q.team === team).length >= cap(r)) {
        return no('The other side is full');
      }
      p.champ = key;
      p.team = team;
      if (m.a === 'champ') p.chroma = Chromas.clean(key, m.c);
      p.u = w.swap(p.u, key, team, p.chroma);
      rival(r);
      hello(r, p);
      lobby(r);
      return still(r);
    }

    /* the bot arena: fight somebody else */
    if (m.a === 'foe') {
      if (!r.doc.duel) return;
      r.foe = ROSTER.includes(m.key) ? m.key : '';
      for (const u of w.champs.filter(q => q.seat)) w.leave(u);
      rival(r);
      lobby(r);
      return still(r);
    }

    if (!TOOLS.has(m.a)) return;
    if (m.n != null) c.n = Math.round(num(m.n, 0, 99999, 0));
    if (typeof m.v === 'boolean') c.v = m.v;
    if (m.a === 'port' || m.a === 'dummy') {
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      c.x = num(m.x, -2e4, 2e4, 0);
      c.y = num(m.y, -2e4, 2e4, 0);
    }
    if (m.a === 'dummy') {
      c.key = own(CHAMPS, m.key) ? m.key : ROSTER[0];
      c.mode = ['still', 'walk', 'fight', 'dead'].includes(m.mode) ? m.mode : 'still';
      c.side = m.side ? 1 : 0;
      c.level = Math.round(num(m.level, 1, 18, 1));
    }
    if (m.a === 'dummy' || m.a === 'skill') c.skill = LEVELS.includes(m.skill) ? m.skill : 'medium';
    if (m.a === 'skill' && !r.arena) r.skill = c.skill;
    if (m.a === 'chroma') c.n = p.chroma = Chromas.clean(p.champ, m.n);
    if (m.a === 'boss') c.boss = m.boss === 'baron' ? 'baron' : 'dragon';
    if (m.a === 'spells') {
      p.spells = Moba.pickSpells([m.d, m.f]);
      [c.d, c.f] = p.spells;
    }

    const err = w.tool(p.u, c);
    if (err) no(err);
    return still(r);
  }

  if (m.k === 'clock') {
    if (m.reset) {
      r.doc = r.arena ? HALL : w.doc;
      r.tune = { ...w.tuned };
      return begin(r);
    }
    if ([.25, .5, 1, 2, 4].includes(m.rate)) r.rate = m.rate;
    if (typeof m.paused === 'boolean') r.paused = m.paused;
    if (m.skip) r.skip = Math.min(60 * 120, r.skip + 60 * Math.round(num(m.skip, 1, 120, 30)));
    r.next = performance.now();
    clock(r);
    all(r, {
      k: 'note',
      s: `${who}: ${m.skip ? `skipped ${Math.round(num(m.skip, 1, 120, 30))} seconds` : m.rate ? `speed ${m.rate}x` : r.paused ? 'paused' : 'resumed'}`
    });
    return;
  }

  if (m.k === 'tune') {
    const set = {};
    let n = 0,
      last = '';
    if (m.all) {
      w.setAll(null);
      if (typeof m.all === 'object') {
        for (const id in m.all) {
          if (Moba.TUNE.has(id) && Number.isFinite(m.all[id]) && n++ < 400) w.set(id, m.all[id]);
        }
      }
      all(r, { k: 'tune', all: w.tuned });
      all(r, { k: 'note', s: `${who}: ${n ? `loaded ${n} numbers` : 'reset every number'}` });
      return still(r);
    }

    if (!m.set || typeof m.set !== 'object') return;
    for (const id in m.set) {
      if (Moba.TUNE.has(id) && (m.set[id] === null || Number.isFinite(m.set[id])) && n++ < 400) {
        set[id] = w.set(id, m.set[id]);
        last = id;
      }
    }
    if (!n) return;
    all(r, { k: 'tune', set, by: p.u.id });
    const T = Moba.TUNE.get(last);
    all(r, {
      k: 'note',
      tune: last,
      s:
        n > 1
          ? `${who}: changed ${n} numbers`
          : `${who}: ${['Towers', 'Minions', 'Jungle', 'Items', 'Items tier 1', 'Items tier 2', 'Items tier 3', 'Items tier 4', 'Gold and levels', 'Gold catch', 'All champions', 'Summoner spells'].includes(T.group) ? '' : T.group + ' '}${T.name} ${set[last]}${T.unit}`
    });
    return still(r);
  }

  if (m.k === 'map') {
    if (m.set != null && (typeof m.set !== 'object' || Array.isArray(m.set))) return;
    if ((r.arena || r.doc.duel) && (m.doc || (m.set && !Object.keys(m.set).every(k => k === 'bld' || k === 'off')))) {
      return no('The arena keeps its shape, but you can draw on it and add buildings');
    }
    const t = Date.now();
    if (m.more && t - (r.mapT || 0) < 90) return;
    r.mapT = t;
    const ids = w.ids().join();
    const q = w.mapOp(m);
    if (q.err) return no(q.err);
    if (m.doc) {
      r.mapName = 'Loaded map';
    } else if (!/edited$/.test(r.mapName)) {
      r.mapName += ', edited';
    }
    r.jam = !w.joined();
    all(r, { k: 'map', ...q.msg, ids: w.ids().join() === ids ? undefined : w.ids(), jam: r.jam });
    if (!m.more) all(r, { k: 'note', s: `${who}: ${q.what}` });
    return still(r);
  }
}

/* one message that goes wrong is that message's problem. Without this it would end the whole server and every match */
const safely =
  f =>
  (...a) => {
    try {
      f(...a);
    } catch (e) {
      log('a message went wrong:', e.stack);
    }
  };

/* ---------- the chat: one for everyone who has the page open, in the menu or in a match (public/chat.js) ---------- */
const talk = new WebSocketServer({ noServer: true, maxPayload: 4000, perMessageDeflate: false });
const said = []; // the last lines, for whoever comes in later. They are gone when the server starts again
const BOOT = crypto.randomBytes(4).toString('hex'); // so the numbers of two starts never look the same
const pace = new Map(); // how much each address may still send: 6 lines at once, then one a second
let lines = 0;

const line = s =>
  Array.from(
    text(s)
      .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, c => (c === '\u200d' ? c : ' ')) // nothing invisible, except what holds an emoji together
      .replace(/\s+/g, ' ')
      .trim()
  )
    .slice(0, 200)
    .join('');

const paced = who => {
  const t = Date.now();
  const q = pace.get(who) || { n: 6, t };
  q.n = Math.min(6, q.n + (t - q.t) / 1000);
  q.t = t;
  pace.set(who, q);
  if (q.n < 1) return false;
  q.n--;
  return true;
};

talk.on('connection', (ws, q) => {
  const via = text(q.headers['x-forwarded-for']).split(',').pop().trim(); // the server's own proxy adds the last one
  const who = via || q.socket.remoteAddress;
  ws.alive = true;
  ws.on('pong', () => {
    ws.alive = true;
  });
  ws.on('error', () => {});
  ws.send(JSON.stringify({ k: 'old', all: said }));
  ws.on(
    'message',
    safely((d, bin) => {
      if (bin) return;
      let m;
      try {
        m = JSON.parse(d);
      } catch {
        return;
      }
      if (!m || typeof m !== 'object') return;
      if (m.k === 'hi') return ws.send('{"k":"hi"}');
      if (m.k !== 'say') return;
      const s = line(m.s);
      if (!s) return;
      if (!paced(who)) return ws.send('{"k":"slow"}');
      const o = { id: `${BOOT}.${++lines}`, name: clean(m.name), s };
      said.push(o);
      if (said.length > 50) said.shift();
      for (const c of talk.clients) {
        if (c.readyState === 1 && c.bufferedAmount < 100000) c.send(JSON.stringify({ k: 'say', ...o, ...(c === ws ? { me: 1 } : {}) }));
      }
    })
  );
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1500000, perMessageDeflate: false });
web.on('upgrade', (q, sock, head) => {
  const p = q.url.split('?')[0];
  const to = p === '/ws' ? wss : p === '/chat' && talk.clients.size < 300 ? talk : null;
  if (!to) return sock.destroy();
  to.handleUpgrade(q, sock, head, ws => to.emit('connection', ws, q));
});
wss.on('connection', ws => {
  let p = null;
  let r = null;
  let tokens = 240;
  let last = Date.now();
  ws.alive = true;
  ws.on('pong', () => {
    ws.alive = true;
  });
  ws.on('error', () => {});
  ws._socket.setNoDelay(true);

  ws.on(
    'message',
    safely((d, bin) => {
      const t = Date.now();
      tokens = Math.min(240, tokens + (t - last) * .15);
      last = t;
      tokens -= 1 + d.length / 8000;
      if (tokens < 0 || bin) return;
      let m;
      try {
        m = JSON.parse(d);
      } catch {
        return;
      }
      if (!m || typeof m !== 'object') return;

      if ('p' in m) {
        if (Number.isFinite(m.p)) ws.send(`{"k":"pong","p":${m.p}}`);
        if (p && Number.isFinite(m.ms)) p.ping = Math.round(num(m.ms, 0, 9999, 0));
        return;
      }

      if (m.k === 'join' && !p) {
        const c = text(m.code).toUpperCase();
        if (c) {
          r = rooms.get(c) || (c === 'ARENA' ? arena() : undefined);
        } else if (rooms.size < 50) {
          r = room(code());
          if (m.mode === 'practice') r.mode = 'practice';
          if (m.mode === 'lane') lane(r);
          if (m.mode === 'duel') duel(r);
        }
        if (!r) {
          ws.send(
            JSON.stringify({
              k: 'bad',
              s: c ? `There is no room called ${c.slice(0, 8).replace(/[^A-Z0-9]/g, '')}` : 'The server is full',
              gone: 1
            })
          );
          return;
        }

        const key = text(m.token);
        p = key.length >= 16 ? [...r.all.values()].find(q => q.token === key) : null;

        if (p) {
          const old = p.ws;
          p.ws = ws;
          if (old && old !== ws) old.close(4001);
          p.name = clean(m.name);
        } else {
          if (r.all.size >= cap(r) * 2) {
            ws.send(JSON.stringify({ k: 'bad', s: 'That room is full', gone: 1 }));
            r = null;
            return;
          }
          const team = side(r);
          p = {
            id: crypto.randomBytes(5).toString('hex'),
            token: crypto.randomBytes(16).toString('hex'),
            name: r.arena && clean(m.name) === 'Player' ? 'Guest ' + (r.all.size + 1) : clean(m.name),
            team,
            champ: own(CHAMPS, m.champ, r.arena) ? m.champ : ROSTER[0],
            spells: Moba.pickSpells(m.spells),
            chroma: 0,
            ready: false,
            ws,
            ping: 0,
            box: [],
            u: null,
            act: 0,
            pad: 0
          };
          p.chroma = Chromas.clean(p.champ, m.chroma);
          r.all.set(p.id, p);
          if (!r.host) r.host = p.id;
        }

        p.box = [];
        p.act = t;
        say(p, {
          k: 'in',
          code: r.code,
          ver,
          token: p.token,
          lan: /^(::1|::ffff:127\.|127\.)/.test(ws._socket.remoteAddress || '') ? lan()[0] : undefined
        });
        if (r.w) {
          if (p.u) {
            hello(r, p);
          } else {
            enter(r, p);
            rival(r);
          }
          still(r);
        } else if (r.arena) {
          begin(r);
        }
        if (!r.all.has(r.host)) r.host = p.id;
        /* the last host may be long gone */
        log('room', r.code, p.name, 'joined');
        lobby(r);
        return;
      }
      if (!p || p.ws !== ws) return; // a socket that was removed or replaced has no say any more

      if ('s' in m) {
        if (!r.w || !p.u || !Number.isInteger(m.s)) return;
        const c = check(m.c);
        if (c && !AUTO.has(c.k)) p.act = t;
        if (c && p.box.length < 40) p.box.push({ s: m.s >>> 0, c });
        return;
      }

      // only for the automatic tests
      if (process.env.MOBA_TEST && m.k === 'hack' && r.w && p.u) {
        if (m.coin) return void r.w.coins.push({ own: p.u, x0: p.u.x + 200, y0: p.u.y, x: p.u.x + m.coin, y: p.u.y, t: 0, fly: 1, g: 9 });
        if (m.die) return void Object.assign(p.u, { inv: 0, ign: { by: [...r.all.values()].find(q => q.u && q.u !== p.u).u, left: .1, dps: 99999, tick: 0 } });
        if (m.win) {
          for (const q of r.w.units) {
            if (q.kind === 'building' && q.team !== p.team) {
              if (q.type === 'nexus') {
                q.hp = 1;
                m.x = q.x + 300 * (q.x > 0 ? -1 : 1);
                m.y = q.y;
              } else {
                q.gone = true;
              }
            }
          }
        }

        for (let i = 0; i < 11; i++) r.w.hack.level(p.u);

        for (let i = 0; i < 30; i++) {
          for (const k of ['r', 'q', 'w', 'e']) {
            if (r.w.canRank(p.u, k)) {
              p.u.pts--;
              p.u.rank[k]++;
            }
          }
        }
        p.u.x = p.u.px = m.x;
        p.u.y = p.u.py = m.y;
        p.u.path = null;
        p.u.order = null;
        r.w.shots = r.w.shots.filter(q => q.f !== p.u);
        return;
      }

      if (TOUCH.has(m.k)) p.act = t;

      /* whom they clicked, or nobody. Only what they see is ever answered, see feed() */
      if (m.k === 'look') {
        if (!r.w || !p.u) return;
        p.look = Number.isInteger(m.id) ? m.id : null;
        p.card = '';
        if (r.paused) feed(r, p, []);
        return;
      }

      if (r.arena && m.k === 'name') {
        p.name = clean(m.v);
        if (p.u) {
          p.u.name = p.name;
          for (const q of r.all.values()) {
            q.known.delete(p.u.id);
            q.base.delete(p.u.id);
          }
        }
        return lobby(r);
      }

      const host = p.id === r.host && !r.arena;
      if (m.k === 'bye') {
        p.ws = null;
        ws.close();
        return out(r, p);
      }
      if (m.k === 'kick' && host) {
        const q = r.all.get(m.id);
        if (q && q !== p) {
          say(q, { k: 'bad', s: 'The host removed you from the room', gone: 1 });
          const old = q.ws;
          q.ws = null;
          if (old) old.close();
          out(r, q);
        }
        return;
      }
      if (m.k === 'room' && host) {
        for (const k of ['open', 'listed']) if (typeof m[k] === 'boolean') r[k] = m[k];
        if (Number.isInteger(m.bots)) r.bots = num(m.bots, 0, SIZE, 0);
        if (LEVELS.includes(m.skill)) r.skill = m.skill;
        if (m.foe === '' || ROSTER.includes(m.foe)) r.foe = m.foe;
        /* { t: side, i: seat, v: champion or '' for random } */
        const b = m.pick;
        if (b && [0, 1].includes(b.t) && Number.isInteger(b.i) && b.i >= 0 && b.i < SIZE && (b.v === '' || ROSTER.includes(b.v))) r.picks[b.t][b.i] = b.v;
        if (!r.w && !r.doc.duel && ['match', 'practice'].includes(m.mode)) r.mode = m.mode;
        if ('open' in m && r.w) for (const q of r.all.values()) say(q, { k: 'can', can: may(r, q) });
        return lobby(r);
      }

      // the rest is for the lobby
      if (r.w) {
        if (m.k === 'stop' && host) return end(r);
        if (['pt', 'clock', 'tune', 'map'].includes(m.k)) {
          if (!p.u || !may(r, p)) {
            return say(p, {
              k: 'note',
              s:
                r.mode === 'practice' ? 'Only the host can change things in this room' : 'Tools are for practice rooms',
              bad: 1
            });
          }
          return practice(r, p, m);
        }
        return;
      }

      if (m.k === 'champ' && own(CHAMPS, m.v)) {
        p.champ = m.v;
        p.chroma = Chromas.clean(m.v, m.c);
      } else if (m.k === 'chroma') {
        p.chroma = Chromas.clean(p.champ, m.v);
      } else if (m.k === 'spells') {
        p.spells = Moba.pickSpells(m.v);
      } else if (m.k === 'name') {
        p.name = clean(m.v);
      } else if (m.k === 'team' && (m.v === 0 || m.v === 1)) {
        if ([...r.all.values()].filter(q => q.team === m.v && q !== p).length < SIZE) p.team = m.v;
      } else if (m.k === 'ready') {
        p.ready = !!m.v;
      } else if (m.k === 'map' && host) {
        if (r.doc.duel) return;
        const d = m.key && own(MAPS, m.key) ? MAPS[m.key] : m.doc;
        const q = Moba.cleanMap(d);
        if (!q) return;
        if (q.draw) {
          try {
            Moba.loadMap(q);
          } catch {
            return say(p, { k: 'note', s: 'That drawn map could not be built', bad: 1 });
          }
        }
        r.doc = q;
        const nm =
          typeof m.name === 'string'
            ? m.name
                .replace(/[^\p{L}\p{N} _.'-]/gu, '')
                .trim()
                .slice(0, 32)
            : '';
        r.mapName =
          !m.key && nm
            ? nm
            : m.key === 'drawn'
              ? 'Drawn map'
              : m.key === 'train'
                ? 'Train map'
                : m.key === 'coast'
                  ? 'Coast'
                : m.key === 'lane'
                  ? 'One lane'
                : !m.key && q.draw
                  ? 'Drawn map'
                  : m.key
                    ? 'City'
                    : 'Edited map';
      } /* a drawn map is built once here, so a broken one never reaches a match */ else if (m.k === 'tune' && host) {
        r.tune = {};
        for (const id in m.all || {}) {
          if (Moba.TUNE.has(id) && Number.isFinite(m.all[id])) r.tune[id] = m.all[id];
        }
      } else if (m.k === 'start' && p.id === r.host) {
        return begin(r);
      } else {
        return;
      }
      lobby(r);
    })
  );

  ws.on('close', () => {
    if (!p || p.ws !== ws) return;
    p.ws = null;
    p.left = Date.now();
    p.box = [];
    log('room', r.code, p.name, 'left');
    if (!r.w) {
      const q = p;
      setTimeout(() => {
        if (!q.ws && !r.w) drop(r, q);
      }, 10500);
    }
    if (p.id === r.host) {
      const n = [...r.all.values()].find(q => q.ws);
      if (n) r.host = n.id;
    }
    lobby(r);
  });
});
const drop = out;

setInterval(() => {
  for (const [who, q] of pace) if (Date.now() - q.t > 10000) pace.delete(who);
  for (const ws of [...wss.clients, ...talk.clients]) {
    if (!ws.alive) {
      ws.terminate();
      continue;
    }
    ws.alive = false;
    ws.ping();
  }
  for (const r of rooms.values()) {
    const on = [...r.all.values()].some(p => p.ws);
    r.empty = on ? 0 : r.empty + 5;
    if (r.empty >= 60) {
      rooms.delete(r.code);
      log('room', r.code, 'closed');
    } else {
      for (const p of [...r.all.values()]) {
        if (!p.ws && Date.now() - p.left > (r.w ? 60000 : 10000)) drop(r, p);
      }
    }
  }
}, 5000).unref();
/* the arena makes room: whoever stands in the fountain without touching anything for 45 seconds has to leave. Time counts from the last input, from walking in, or from coming back, whichever is later.
   Nothing counts while you are dead, or while the game is paused, because a paused page sends no commands */
// AUTO: what the page sends by itself
const AUTO = new Set(['sync', 'aim']);
const TOUCH = new Set(['here', 'pt', 'clock', 'tune', 'map', 'champ', 'chroma', 'spells', 'name']);

setInterval(
  () => {
    const t = Date.now();
    const r = rooms.get('ARENA');
    if (!r || !r.w) return;
    for (const p of [...r.all.values()]) {
      if (!p.ws || !p.u || p.u.dead || !p.u.atPad || r.paused) {
        p.pad = 0;
        continue;
      }
      if (!p.pad) p.pad = t;
      if (t - Math.max(p.act, p.pad) < AFK) continue;
      say(p, { k: 'bad', s: `You were away for ${Math.round(AFK / 1000)} seconds, so you left the arena`, gone: 1 });
      const old = p.ws;
      p.ws = null;
      old.close();
      log('room', r.code, p.name, 'was away');
      out(r, p);
    }
  },
  Math.min(1000, AFK / 4)
).unref();

// what others on the same network can open
const lan = () =>
  Object.values(require('os').networkInterfaces())
    .flat()
    .filter(a => a.family === 'IPv4' && !a.internal)
    .map(a => `http://${a.address}:${PORT}`);

web.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the server already running?` : e.message);
  process.exit(1);
});

web.listen(PORT, () => {
  const n = lan();
  console.log(
    `\nMOBA server is running\n  On this computer:    http://localhost:${PORT}${n.map(a => `\n  On the same network: ${a}`).join('')}\n\nKeep this window open while you play.\n`
  );
});
