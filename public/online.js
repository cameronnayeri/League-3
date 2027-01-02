'use strict';
/* Playing against a server. Your own champion runs here the moment you press a key, and is then checked against
   the server's answer for that same moment. Everyone else is drawn a few hundredths of a second in the past, so they move smoothly. */
(root => {
const { TICK, clamp, MINION, MONSTER } = Moba;
const { C, P, Reader, blank, idx, S } = Net;
const c = idx(C);
const p = idx(P);
const MS = 1000 / 60;
const now = () => performance.now();
/* things the local copy of your champion already showed, so the server's echo of them stays quiet */
const LOCAL = new Set(['wind', 'loose', 'swing', 'blink', 'rush', 'summon', 'portstop', 'recall', 'cancel', 'no', 'wall', 'show', 'move', 'struck', 'use', 'scout', 'ping']);

function Match(go, settings, send) {
  const flip = go.team === 1;
  const side = t => (t > 1 ? t : flip ? 1 - t : t);
  const w = Moba.World(settings, { client: true, flip });
  w.t = go.t;
  w.setAll(go.tune);
  if (go.ids)
    w.units.forEach((u, i) => {
      u.id = go.ids[i];
    });

  const M = {
    w,
    me: null,
    ready: false,
    off: { x: 0, y: 0 },
    stats: { fix: 0, fixes: 0, snaps: 0, delay: 0 },
    score: [],
    ults: null, // enemy ult cooldowns by id, only sent to a team with a Tarot (w.ults in engine.js)
    rate: go.paused ? 0 : go.rate || 1,
    speed: go.rate || 1,
    paused: !!go.paused,
    mode: go.mode,
    can: !!go.can
  };
  const byId = new Map();
  const raw = new Map();
  const buf = new Map();
  const mine = Net.blank(P.length);
  const shots = new Map();
  const late = [];
  for (const u of w.units) byId.set(u.id, u);
  let n = 0;
  let seq = 0;
  let ran = 0;
  let queue = [];
  let touch = 0;
  let touchS = 0; // the newest command at that time. On a shaky line the server can be past that step without having heard of it yet
  let rt = 0;
  let clock = null;
  let jit = 0;
  let newest = 0;
  let items = [];
  let echo = [];
  let odd = {};
  const anchor = new Map();
  const hist = new Map();
  const pend = { s: [], z: [] };

  /* ---------- commands ---------- */
  const again = () => {
    anchor.clear();
    hist.clear();
    queue = [];
    M.lag = null;
    clock = null;
    syncT = 0;
    touch = n;
  };

  M.clock = m => {
    M.speed = m.rate;
    M.paused = m.paused;
    M.skip = m.skip;
    M.rate = m.paused || m.skip ? 0 : m.rate;
    w.t = m.t;
    for (const q of w.coins) q.t = Math.min(q.t, q.fly);
    again();
  };

  M.map = m => {
    const doc = m.add ? { ...w.doc, edits: [...(w.doc.edits || []), m.add] } : m.doc;
    const e = w.remap(doc, m.ids);
    for (const [id, u] of byId) if (u.kind === 'building') byId.delete(id);
    for (const u of w.units) if (u.kind === 'building') byId.set(u.id, u);
    M.jam = m.jam;
    return e;
  };

  M.tune = m => {
    if (m.all) {
      w.setAll(m.all);
    } else {
      for (const id in m.set) w.set(id, m.set[id]);
    }
  };

  M.cmd = cmd => {
    if (M.rate === 0) return;
    seq++;
    send({ s: seq, c: cmd });
    queue.push({ s: seq, c: cmd });
  };

  let syncT = 0;

  /* ---------- one local step ---------- */
  M.tick = () => {
    if (!M.ready) return [];
    const me = M.me;
    if (!w.over && --syncT <= 0) {
      syncT = 20;
      M.cmd({ k: 'sync' });
    }
    n++;
    for (const { s, c: cmd } of queue) {
      ran = s;
      anchor.set(s, n);
      if (!['sync', 'rank', 'buy', 'sell'].includes(cmd.k)) w.send('me', cmd);
    }
    queue = [];
    const had = { s: new Set(w.shots), z: new Set(w.zones) };

    w.clientTick(me);
    for (const q of w.shots) if (!had.s.has(q)) pend.s.push({ q, n, k: q.k });
    for (const q of w.zones) if (!had.z.has(q)) pend.z.push({ q, n, k: 'z' });
    for (const { q, n: from } of pend.s) if (q.sure && !q.sid && n - from >= 90) q.gone0 = 1; // the server never had it
    for (const k in pend) pend[k] = pend[k].filter(q => n - q.n < 90);
    for (const q of w.shots) {
      if (!q.sure) continue;
      (q.log ||= new Map()).set(n, rockOf(q));
      q.log.delete(n - 240);
    }

    w.shots = w.shots.filter(q => !q.gone0);
    const ev = w.events.filter(e => LOCAL.has(e.k));
    for (const e of ev) {
      if (e.k !== 'no' && e.k !== 'cancel' && e.k !== 'struck' && e.k !== 'ping') { touch = n; touchS = ran; }
      echo.push({ k: e.k + (e.s || ''), n });
    }
    echo = echo.filter(e => n - e.n < 90);

    hist.set(n, {
      lx: me.lx,
      ly: me.ly,
      x: me.x,
      y: me.y,
      atk: me.atk,
      cd: { ...me.cd },
      mana: me.mana,
      lk: me.lk ? me.lk.id : 0,
      ext: me.ext || 0,
      halt: me.halt || 0
    });
    hist.delete(n - 240);
    for (const [s, t] of anchor) {
      if (n - t > 400) {
        anchor.delete(s);
      } else {
        break;
      }
    }
    for (const q of w.rshots)
      if (q.f == null) {
        q.gone = 1;
      }
    return ev;
  };

  /* ---------- the server's words: new things, gone things, what happened ---------- */
  const unitOf = v =>
    byId.get(v.i) || {
      id: v.i,
      x: v.x,
      y: v.y,
      px: v.x,
      py: v.y,
      team: side(v.tm),
      kind: v.kd,
      type: v.ty,
      name: v.nm,
      r: 50,
      key: v.key || '',
      stub: 1
    };

  M.text = m => {
    for (const b of m.a || []) {
      const [id, kind, type, tm, ex, bot] = b;
      const team = side(tm);
      let u = byId.get(id);
      if (!u) {
        if (kind === 'champ') {
          u = w.join('p' + id, team, type, { name: ex });
          u.gold = 0;
          u.bot = !!bot;
          u.dummy2 = bot > 1;
          u.prop = bot === 3 ? 1 : 0;
        } else {
          const k = kind === 'minion' ? MINION[type] : MONSTER[type];
          u = w.unit({
            kind,
            type,
            k,
            name: k.name || type,
            team,
            x: 0,
            y: 0,
            r: k.r,
            max: ex,
            ad: 0,
            range: k.range,
            camp: kind === 'monster' ? { foe: null } : null,
            fresh: 1
          });
        }
        u.id = id;
        byId.set(id, u);
      } else if (!w.units.includes(u)) {
        w.units.push(u);
      }
      if (kind === 'champ') u.name = ex;
      u.fresh = 1;
      u.hit = 9;
      raw.set(id, blank(C.length));
      buf.set(id, []);
      if (id === go.you) {
        M.me = u;
        u.pid = 'me';
      }
    }

    if (m.it) {
      items = m.it;
      if (M.me) {
        M.me.items = items.slice();
        M.me.packs = m.pk || {};
        w.refresh(M.me);
        M.bag = true;
      }
    }

    for (const s of m.s || []) {
      const i = s.by === go.you ? pend.s.findIndex(q => q.k === s.k) : -1;
      if (i >= 0) {
        const [{ q }] = pend.s.splice(i, 1);
        if (q.sure) q.sid = s.id;
        shots.set(s.id, null);
        continue;
      }
      if (s.sure && s.by === go.you && M.me && w.hook(M.me).adopt) {
        w.hook(M.me).adopt(M.me, s);
        shots.set(s.id, null);
        continue;
      }
      const o = {
        ...s,
        team: side(s.team),
        px: s.x,
        py: s.y,
        f: s.f ? byId.get(s.f) || { x: s.x + 1, y: s.y } : null,
        buf: []
      };
      if (!o.f) delete o.f;
      shots.set(s.id, o);
      w.rshots.push(o);
    }

    for (const z of m.z || []) {
      const zi = z.own === go.you ? pend.z.findIndex(q => (q.q.k || '') === (z.k || '')) : -1;
      if (zi >= 0) {
        pend.z.splice(zi, 1)[0].q.sid = z.id;
        continue;
      }
      const q = { ...z, team: side(z.team), sid: z.id, own: z.own === go.you ? M.me : z.own };
      if (z.net) { z.net.forEach((k, i) => (q[k] = z.st[i])); q.far = 1; } // somebody else's moving zone: the drawing carries it on from here
      w.zones.push(q);
    }

    for (const [id, x, y, ...st] of m.zs || []) { // a moving zone changed its way. Your own is worked out on this page
      const z = w.zones.find(q => q.sid === id);
      if (z && z.far) { z.x = x; z.y = y; z.net.forEach((k, i) => (z[k] = st[i])); z.farT = null; }
    }

    for (const [id, d] of m.zd || []) { // only ever longer: your own page may be a bounce ahead
      const z = w.zones.find(q => q.sid === id);
      if (z) z.d = Math.max(z.d, d);
    }

    if (m.x) {
      const g = new Set(m.x);
      gone(g);
      for (const id of g) {
        const s = shots.get(id);
        if (s) w.rshots = w.rshots.filter(q => q !== s);
        shots.delete(id);
      }
      w.zones = w.zones.filter(z => !z.k || !z.sid || !g.has(z.sid) || (z.lob && z.own));
    }
    /* gold lands on your clock: it is ready when the server checks the spot where you stand now */
    for (const q of m.c || []) {
      // an enemy's: only to look at, on the server's clock
      if (q.by) w.coins.push({ ...q, own: byId.get(q.by) || { id: q.by, team: 1, dead: true }, foe: 1, sid: q.id });
      else w.coins.push({ ...q, own: M.me, t: q.t + Math.max(0, M.lag || 0) * TICK, sid: q.id });
    }
    for (const e of m.e || []) {
      const o = {};
      for (const k in e) {
        const v = e[k];
        o[k] = v && typeof v === 'object' ? (v.i ? unitOf(v) : v.of ? { x: v.x, y: v.y, def: { of: v.of } } : v) : v;
      }
      if (o.k === 'over') o.team = side(o.team);
      if (e.c && e.c.id) {
        o.c = w.coins.find(q => q.sid === e.c.id) || { x: e.c.x, y: e.c.y, x0: e.c.x, y0: e.c.y, own: M.me };
        if (e.k !== 'toss') w.coins = w.coins.filter(q => q.sid !== e.c.id);
      }

      if (o.u === M.me && LOCAL.has(o.k)) {
        // a very close server answers before this page took its next step: that step still shows your own
        if (o.k === 'ping' && queue.some(q => q.c.k === 'ping' && q.c.s === o.s)) continue;
        const i = echo.findIndex(q => q.k === o.k + (o.s || ''));
        if (i >= 0) {
          echo.splice(i, 1);
          continue;
        }
      }
      if (o.k === 'fall' || o.k === 'rise') {
        const b = o.t;
        if (b.kind === 'building') {
          b.gone = o.k === 'fall';
          w.stamp(b, b.gone ? 0 : 1);
        }
      }

      const theirs = o.u !== M.me && o.t !== M.me && o.by !== M.me && o.c == null;
      late.push({ e: o, at: theirs ? m.n : 0 });
    }

    if (m.tg) M.tg = m.tg; // whoever you clicked, for the target frame

    if ('ul' in m) M.ults = m.ul;

    /* the match is over: everything for the recap, with you on team 0 */
    if (m.rc) M.recap = { ...m.rc, you: go.you, win: side(m.rc.win), team: flip ? [m.rc.team[1], m.rc.team[0]] : m.rc.team, all: m.rc.all.map(q => ({ ...q, team: side(q.team) })) };

    if (m.st) {
      Object.assign(w.opt, m.st.opt);
      w.bare[0] = !!m.st.bare;
      M.jam = !!m.st.jam;
      m.st.c.forEach((v, i) => {
        const q = w.camps[i];
        if (!q) return;
        q.known[0] = !!v;
        if (v && q.type !== 'pit') q.type = v;
      });
      w.team = flip ? [m.st.tm[1], m.st.tm[0]] : m.st.tm;
      if (m.st.over) w.over = { win: side(m.st.over.win) };
      M.score = m.st.sc.map(q => ({
        id: q[0],
        name: q[1],
        key: q[2],
        team: side(q[3]),
        level: q[4],
        kills: q[5],
        deaths: q[6],
        minions: q[7],
        caught: q[8],
        missed: q[9],
        earned: q[10],
        ping: q[11],
        assists: q[12],
        bounty: q[13]
      }));
      if (M.me) {
        const q = M.score.find(v => v.id === go.you);
        if (q) {
          Object.assign(M.me.score, { kills: q.kills, deaths: q.deaths, assists: q.assists, caught: q.caught, missed: q.missed, earned: q.earned, minions: q.minions });
        }
      }
    }
  };

  /* things of your own that only the server ends */
  function gone(ids) {
    w.shots = w.shots.filter(q => !q.sid || !ids.has(q.sid)); // a shot with `sure`, like a boulder that explodes at someone
    for (const z of w.zones) if (z.walls && !z.done && ids.has(z.sid)) { z.done = 1; z.end(); } // a wall that broke: the street opens on this page too
  }
  /* a shot with `sure` that both the page and the server roll. s is the server's, at is the step of this page it belongs to. Something that
     happens a few steps apart is fine, so only what stays different is put right: the server's shot, moved up to the present */
  const rockOf = q => Object.fromEntries(Net.ROCK.map(f => [f, +q[f] || 0]));
  function rock(q, s, at) {
    const h = at != null && q.log && q.log.get(at); if (!h) return;
    const turned = Math.hypot(s.dx - h.dx, s.dy - h.dy) > .02 || s.red !== h.red || s.canSelfBounce !== h.canSelfBounce || Math.abs(s.w - h.w) > 1;
    if (!turned && Math.hypot(s.x - h.x, s.y - h.y) < Math.max(8, s.v * TICK * 2.5) /* a step or two apart */ && Math.abs(s.len - h.len) < 40) { q.wrong = 0; return; }
    if ((q.wrong = (q.wrong || 0) + 1) < 6) return;
    const l = rockOf(q); if (Math.hypot(l.dx - h.dx, l.dy - h.dy) > .02 || l.red !== h.red) return; // it turned again since then: wait for the server's answer to that
    q.wrong = 0; M.stats.rocks = (M.stats.rocks || 0) + 1; Object.assign(q, s, { red: s.red ? 1 : 0, canSelfBounce: !!s.canSelfBounce, seen: new Set() }); q.log.set(at, rockOf(q));
    for (let i = at + 1; i <= n; i++) { const m = q.v * TICK, x = q.x + q.dx * m, y = q.y + q.dy * m, f = w.free(x, y); if (Math.hypot(f.x - x, f.y - y) < 1) { q.x = x; q.y = y; q.len -= m; q.hold = Math.max(0, q.hold - TICK); } q.log.set(i, rockOf(q)); }
  }

  /* ---------- a champion as the server sees it ---------- */
  function dress(u, a, all) {
    u.hp = a[c.hp];
    u.max = a[c.max];
    u.manaMax = a[c.manaMax];
    if (u.pid !== 'me') u.mana = a[c.mana]; // your own is spent at once by your page, see fixMe
    u.level = a[c.level];
    u.shield = a[c.shield];
    u.as = a[c.as];
    u.burn = a[c.burn] ? { left: 1, hot: a[c.blaze] ? 1 : 0 } : null;
    u.ign = a[c.ign] ? { left: 1 } : null;

    const was = u.dead;
    u.dead = !!a[c.dead];
    if (was && !u.dead) u.hit = 9;
    for (const k of ['ember', 'flow', 'baron']) {
      if (a[c[k]] > 0) {
        u.buffs[k] = a[c[k]];
      } else {
        delete u.buffs[k];
      }
    }
    u.inv = a[c.inv];
    u.sz = a[c.sz];
    u.wetT = a[c.wetT] ? 1 : 0;
    u.revT = a[c.rev] ? 1 : 0;
    u.eyed = a[c.rev] > 1;
    if (u.pid !== 'me') u.hg = a[c.hg] || 0;
    if (all) u.ghT = a[c.gh] || 0; // your own comes at once from your page
    u.dull = a[c.dull] || 0;
    u.dullBy = a[c.dullBy] || 0;
    u.pep = a[c.pep] || 0;
    u.pepBy = a[c.pepBy] || 0;
    u.r = u.def.body * u.sz;
    u.marks = a[c.marks] ? { n: a[c.marks], left: 1 } : null;

    // your own Q is shown at once and kept by your page
    u.em = a[c.em] || 0;
    u.emA = a[c.emA] || 0;
    if (all) {
      u.sen = a[c.sen] || 0;
      u.rN = a[c.rN] || 0;
    }
    u.rCh = a[c.rCh] || 0;
    /* your own R starts at once: what the server said before it heard of it does not count */
    if (u.pid !== 'me') {
      u.ovArm = a[c.ovArm] || 0;
      u.ovN = a[c.ovN] || 0;
      u.beamA = a[c.qbA] ? a[c.qbA] - 10 : null;
      u.fin = a[c.lsK] ? { a: a[c.lsA], t: a[c.lsT], d: u.def.kit.nrAim, auto: a[c.lsK] > 1 ? 1 : 0 } : null;
    }

    // charmed, and Ike's: the hits of his W on this champion; your own charge is kept by your page
    u.charm = a[c.chm] > 0 ? { left: a[c.chm], by: null, fear: a[c.frP], x: a[c.frX], y: a[c.frY] } : null;
    u.ike = a[c.ikS] > 0 ? { n: a[c.ikS] } : null;
    u.ikK = a[c.ikK] || 0;
    // Snorkel's: her Q mark and her net on this champion
    u.snQ = a[c.snQ] ? { by: a[c.snQ], t: a[c.snQt] } : null;
    u.snE = a[c.snE] ? { by: a[c.snE], t: a[c.snEt] } : null;
    u.rT = a[c.clb] > 0 ? 1 : 0;
    u.rTeam = a[c.clb] - 1;
    if (u.pid !== 'me') u.ikQ = a[c.ikQ] || 0;

    u.crC = a[c.crC] || 0;

    if (!all) return;
    /* the tarot champion's cards. Your own page keeps its own, see fixMe */
    if (u.pid !== 'me') {
      u.taQ = a[c.taQ] || 0;
      u.taR = a[c.taR] || 0;
      u.taN = a[c.taN] || 0;
    }
    u.chroma = a[c.chr] || 0;
    if (u.key === 'crow') for (const k of ['crN', 'crT', 'crL', 'crE', 'crR', 'crP', 'crPT']) u[k] = a[c[k]] || 0; // her gun: her own page keeps it, this puts it right
    for (const k of ['rush', 'zip', 'aura']) {
      if (a[c[k]] > 0) {
        u.buffs[k] = a[c[k]];
      } else {
        delete u.buffs[k];
      }
    }
    u.recall = a[c.recall];
    if (!(a[c.tp] > 0)) {
      u.port = null;
    } else if (u.port) {
      u.port.t = Math.max(u.port.t, .01);
    } else {
      u.port = { t: a[c.tp], to: {}, x: u.x, y: u.y };
    }
    u.st = a[c.st];
    u.stT = a[c.stT];
    u.force = a[c.force];
    u.blz = a[c.blz] || 0;
    u.nmb = a[c.nmb] || 0;
    u.bondTo = a[c.bd] || 0;
    u.statue = a[c.sta] || 0;
    u.longT = a[c.lng] || 0;
    u.insT = a[c.ins] || 0;
    u.insBy = a[c.insBy] || 0;
    /* down with Rebirth: your own page drops what it was doing, like when you die */
    if (a[c.rse] > 0 && !(u.rise > 0) && u.pid === 'me') Object.assign(u, { order: null, path: null, dash: null, cast: null, leap: null, wind: null, buf: null, sbuf: null, knock: null, z: 0 });
    u.rise = a[c.rse] || 0;
    u.ward = a[c.wrd] || 0;
    u.hidT = a[c.hdn] || 0;
    u.poison = a[c.psn] ? { by: 0, left: 1 } : null;
  }

  function other(u, a) {
    dress(u, a, true);
    Object.assign(u, {
      lx: a[c.lx],
      ly: a[c.ly],
      stun: a[c.stun],
      halt: a[c.halt],
      up: a[c.up],
      slow: a[c.slow],
      slowBy: a[c.slowBy],
      root: a[c.root],
      atk: a[c.atk],
      moving: !!a[c.moving],
      z: a[c.z],
      fx: a[c.fx],
      fy: a[c.fy]
    });
    u.wind = a[c.windD] ? { t: a[c.windT], d: a[c.windD] } : null;
    u.cast = a[c.castD] ? { t: a[c.castT], d: a[c.castD], big: !!a[c.castBig] } : null;
    u.dash = a[c.dash] ? { dx: a[c.dashX], dy: a[c.dashY] } : null;
    u.sweep = a[c.swD] ? { a0: a[c.swA], dir: a[c.swS], t: a[c.swT], d: a[c.swD] } : null;
    u.eUp = a[c.euD] ? { a0: a[c.euA], dir: a[c.euS], t: a[c.euT], d: a[c.euD] } : null;
    u.wUp = a[c.wuD]
      ? { x: a[c.x] + Math.cos(a[c.wuA]) * 700, y: a[c.y] + Math.sin(a[c.wuA]) * 700, t: a[c.wuT], d: a[c.wuD] }
      : null;
    u.lase = !!a[c.lase];
    hold(u, a);
  }

  function hold(u, a) {
    const own = u === M.me;
    /* the time left is only for himself: it would tell the other one whether he sees them */
    u.lk = byId.get(a[c.lk]) || null;
    u.ext = a[c.ext] || 0;
    u.lkG = own ? mine[p.lkG] : u.lk ? 1 : 0;
    u.lkA = own ? mine[p.lkA] : 0;
    if (u.lk) u.lkS = { x: u.lk.x, y: u.lk.y };
  }

  function fixMe(a, T, ack, ackT) {
    const u = M.me;
    const at0 = anchor.get(ack);
    if (u.level !== a[c.level]) {
      u.level = a[c.level];
      w.refresh(u);
    }
    /* attack speed from levels and items is worked out here too */
    Object.assign(u, {
      gold: mine[p.gold],
      xp: mine[p.xp],
      pts: mine[p.pts],
      haste: mine[p.haste],
      ad: mine[p.ad],
      ms: mine[p.ms],
      armor: mine[p.armor],
      ap: mine[p.ap],
      mr: mine[p.mr],
      streak: mine[p.streak],
      cxp: mine[p.cxp],
      respawn: mine[p.respawn],
      free: !!mine[p.free],
      god: !!mine[p.god],
      lock: !!mine[p.lock],
      eS: mine[p.eS]
    });
    {
      const sp = Net.spOf(mine[p.sp]);
      if (sp) u.spells = sp;
    }
    u.rank.q = mine[p.rq];
    u.rank.w = mine[p.rw];
    u.rank.e = mine[p.re];
    u.rank.r = mine[p.rr];

    const was = u.dead;
    let at = at0 == null ? null : at0 + (T - ackT);
    M.at = at;
    if (at != null && at > n) {
      for (let i = 0; i < 30 && n < at; i++) for (const e of M.tick()) late.push({ e, at: 0 });
    }
    if (at != null) M.lag = M.lag == null ? n - at : M.lag + (n - at - M.lag) * .1;

    const quiet = at == null || (at >= touch && ack >= touchS);
    if (quiet) {
      u.qbuf = mine[p.qbuf];
      if (mine[p.zipBy] > 0) u.zipBy = mine[p.zipBy];
      for (const k of ['potH', 'potHn', 'potM', 'potMn']) u[k] = mine[p[k]] || 0;
      u.icd = {};
      for (let i = 0; i < 6; i++) {
        if (mine[p['ic' + i]] > 0 && u.items[i]) u.icd[u.items[i]] = mine[p['ic' + i]];
      }
    }
    u.tally = {};
    for (let i = 0; i < 6; i++) {
      const v = mine[p['is' + i]];
      if (v > 0 && u.items[i]) u.tally[u.items[i]] = { n: v % 1000, on: v >= 1000 };
    }
    const age = at == null ? 0 : Math.max(0, n - at);
    const h = at != null && hist.get(at);
    dress(u, a, quiet);
    /* the card in her hand and her R run on this page. The server's word counts once it has been another one for a while: right after a key
       it may not have heard of it yet */
    if (u.key === 'tarot') {
      const q = a[c.taQ] || 0;
      const r = a[c.taR] || 0;
      const off = u.taQ > 0 !== q > 0 || u.taR > 0 !== r > 0 || (u.taN || 0) !== (a[c.taN] || 0);
      u.taOff = off && quiet ? (u.taOff || 0) + 1 : 0;
      if (u.taOff > 12) Object.assign(u, { taQ: q > 0 ? q + age * TICK : 0, taR: r > 0 ? Math.max(TICK, r - age * TICK) : 0, taN: a[c.taN] || 0, taOff: 0 });
    }
    u.range = w.reach(u);
    /* homeguard, moved up to the present. Full on the server means it still waits in the fountain: this page may have walked out already */
    const hg = a[c.hg] || 0;
    if (hg < w.rules.hgT) u.hg = Math.max(0, hg - age * TICK);
    else if (!(u.hg > 0)) u.hg = hg;

    // too soon after a respawn to compare
    const sx = a[c.x];
    const sy = a[c.y];
    if (!h && !u.dead && was === u.dead && at != null && n - at < 200) return;

    if (u.dead || was !== u.dead || !h) {
      if (u.dead && !was) {
        Object.assign(u, { order: null, path: null, dash: null, cast: null, leap: null, wind: null, buf: null, sbuf: null, knock: null, stun: 0, root: 0, slow: 0, up: 0, rest: 0, halt: 0, z: 0, qT: 0, qG: 0, st: 0, stT: 0, taQ: 0, taR: 0, taN: 0, lk: null, ext: 0, lkG: 0, fin: null, ...(u.def.kit && u.def.kit.kitNew === 2 ? { ovArm: 0, ovN: 0 } : {}) });
      }
      u.x = u.px = sx;
      u.y = u.py = sy;
      M.off.x = M.off.y = 0;
      for (const k of 'qwerdft') u.cd[k] = mine[p['cd' + k]];
      u.mana = a[c.mana];
      hist.clear();
      if (was && !u.dead) {
        u.order = null;
        u.path = null;
      }
      return;
    }
    /* effects from others always come from the server, moved up to the present */
    const left = v => Math.max(0, v - age * TICK);
    for (const k of ['stun', 'up', 'root', 'slow']) {
      const v = a[c[k]];
      u[k] = v > 0 ? left(v) : 0;
    }
    /* held still. It always ends in the engine's own step, so what was pressed meanwhile is not forgotten.
       One that starts on this page first only counts as wrong when we were already held a few steps before the server's word */
    if (a[c.halt] > 0) {
      const v = left(a[c.halt]);
      /* already over here, a step or two before the server: not once more */
      if (u.halt > 0 || (v > 0 && !(h.halt > 0))) u.halt = Math.max(v, .001);
    } else if (quiet && u.halt > 0 && h.halt > 0 && (hist.get(at - 6) || h).halt > 0) {
      u.halt = .001;
    }
    u.slowBy = a[c.slowBy];
    if (u.charm && !((u.charm.left -= age * TICK) > 0)) u.charm = null;
    if (mine[p.knL] > 0 && !u.leap) {
      const fresh = !u.knock;
      if (fresh) {
        u.dash = null;
        u.cast = null;
        u.wind = null;
      }
      u.knock = {
        dx: mine[p.knX],
        dy: mine[p.knY],
        v: mine[p.knV],
        left: mine[p.knL],
        len: mine[p.knN],
        ease: mine[p.knN] > 0,
        hold: mine[p.knH]
      };
      /* up to the present, the same way the rules do it */
      let gone = 0;
      for (let i = 1; i <= age; i++) {
        if (u.knock.hold > 1e-6) u.knock.hold -= TICK;
        else {
          const s = w.flung(u.knock);
          gone += s;
          u.knock.left = Math.max(.1, u.knock.left - s);
        }
        /* the page did not know of the push in these steps, so they are made up for here */
        const o = fresh && gone && hist.get(at + i);
        if (o) {
          o.x += u.knock.dx * gone;
          o.y += u.knock.dy * gone;
        }
      }
      if (fresh && gone) {
        const q = w.free(u.x + u.knock.dx * gone, u.y + u.knock.dy * gone);
        const mx = q.x - u.x;
        const my = q.y - u.y;
        u.x += mx;
        u.y += my;
        u.px += mx;
        u.py += my;
        M.off.x -= mx;
        M.off.y -= my;
      }
    } else if (quiet) {
      u.knock = null;
    }

    let ex = sx - h.x;
    let ey = sy - h.y;
    let d = Math.hypot(ex, ey);
    if (d > 150 && hopped(at, n, sx, sy)) return;
    if (d > .6) {
      M.stats.fixes++;
      M.stats.fix += d;
      M.stats.big = Math.max(M.stats.big || 0, d);
      const q = d > 700 ? { x: sx, y: sy } : w.free(u.x + ex, u.y + ey);
      ex = q.x - u.x;
      ey = q.y - u.y;
      u.x += ex;
      u.y += ey;
      u.px += ex;
      u.py += ey;
      if (u.leap) {
        u.leap.x += ex;
        u.leap.y += ey;
      }
      if (d < 500) {
        M.off.x -= ex;
        M.off.y -= ey;
      } else {
        M.off.x = M.off.y = 0;
      }
      const gx = sx - h.x;
      const gy = sy - h.y;
      for (let i = at; i <= n; i++) {
        const o = hist.get(i);
        if (o) {
          o.x += gx;
          o.y += gy;
        }
      }
    }

    const even = (k, s, l, put) => {
      const e = s - l;
      if (Math.abs(e) < .08) {
        odd[k] = 0;
        return;
      }
      if ((odd[k] = (odd[k] || 0) + 1) < 5) return;
      odd[k] = 0;
      put(e);
      for (let i = at; i <= n; i++) {
        const o = hist.get(i);
        if (o) {
          if (k === 'atk' || k === 'mana') {
            o[k] = Math.max(0, o[k] + e);
          } else {
            o.cd[k] = Math.max(0, o.cd[k] + e);
          }
        }
      }
    };

    even('atk', a[c.atk], h.atk, e => {
      u.atk = Math.max(0, u.atk + e);
    });
    even('mana', a[c.mana], h.mana, e => {
      u.mana = Math.min(u.manaMax, Math.max(0, u.mana + e));
    });
    for (const k of 'qwerdft') {
      even(k, mine[p['cd' + k]], h.cd[k], e => {
        u.cd[k] = Math.max(0, u.cd[k] + e);
      });
    }
    /* Gimbal's lock and reach: the server's word. The same lock: only the difference is put right. Another one: only
       once the server has said so a few times, it may lock on a step or two later over there */
    if (u.lk || a[c.lk] || h.lk) {
      const id = u.lk ? u.lk.id : 0;
      if (id === a[c.lk]) {
        odd.lk = 0;
        if (h.lk === id) {
          const e = a[c.ext] - h.ext;
          if (Math.abs(e) > .5) {
            u.ext = Math.max(0, u.ext + e);
            for (let i = at; i <= n; i++) {
              const o = hist.get(i);
              if (o) o.ext += e;
            }
          }
        }
      } else if (h.lk === a[c.lk]) {
        odd.lk = 0;
      } /* over there it is still a moment ago */ else if (quiet && (odd.lk = (odd.lk || 0) + 1) >= 5) {
        odd.lk = 0;
        hold(u, a);
      }
    }

    /* the last shot of Gimbal's R. His own press aims at once, but as soon as the server has heard of it (heard) its word
       counts: it may have been too late, and then the shot goes at the last champion he hit, which only the server knows */
    if (a[c.lsK] || u.fin) {
      const F = u.fin;
      const d = u.def.kit.nrAim || 0;
      const t = a[c.lsT] + age * TICK;
      const heard = !F || F.auto || at == null || at >= n - Math.round(F.t / TICK) + 2;
      if (!a[c.lsK]) {
        /* it may start a few steps later over there */
        if (F && (F.auto ? quiet : at == null || at >= n - Math.round(F.t / TICK) + 8)) u.fin = null;
      } else if (heard && t < d) {
        // auto: it leaves when the server says so
        const mine = F && !F.auto && a[c.lsK] === 1;
        u.fin = { a: a[c.lsA], t: F && Math.abs(F.t - t) < .1 ? F.t : t, d, auto: mine ? 0 : 1 };
      }
    }

    if (quiet) {
      if (u.cast && !a[c.castD] && age < 60 && u.cast.t - age * TICK > .05) u.cast = null;
      /* it may start a step or two later over there */
      if (u.wind && !a[c.windD] && n - touch > 2 && at > touch) u.wind = null;
      u.qT = left(mine[p.qT]);
      u.qG = left(mine[p.qG]);
      u.forceT = mine[p.forceT];
    }
  }

  /* somebody who jumps from one spot to another in one step (Roamer's ticket) may do it a few steps earlier or later on
     the server. Then the server's spot is one we were at just before or after, and putting it right would throw them
     back for a moment. If it is a real difference, the next messages still say so */
  function hopped(at, n, x, y) {
    let near = false;
    let hop = false;
    let o = null;
    for (let i = at - 6; i <= Math.min(n, at + 6); i++) {
      const p = hist.get(i);
      if (p && o && Math.hypot(p.x - o.x, p.y - o.y) > 150) hop = true;
      if (p && Math.hypot(p.x - x, p.y - y) < 30) near = true;
      if (p) o = p;
    }
    return hop && near;
  }

  M.bin = data => {
    const r = new Reader(data);
    const t = now();
    r.u8();
    const T = r.u32();
    const ack = r.u32();
    const ackT = r.u32();
    const cn = r.u8();
    const here = new Set();
    let mineRaw = null;
    M.stats.snaps++;
    M.stats.bytes = (M.stats.bytes || 0) + data.byteLength;
    /* how far behind to draw: one picture, plus whatever the line wobbles */
    const o = T - (t / MS) * M.rate;
    if (clock == null || Math.abs(o - clock) > 60) {
      clock = o;
      rt = T - 3 * Math.max(1, M.rate);
      jit = 0;
    }
    const e = o - clock;
    clock += e * (e > 0 ? .25 : .02);
    jit += (Math.abs(e) - jit) * .05;
    newest = T;

    for (let i = 0; i < cn; i++) {
      const id = r.u16();
      const a = r.delta(raw.get(id) || raw.set(id, blank(C.length)).get(id));
      const u = byId.get(id);
      here.add(id);
      if (!u) continue;
      if (id === go.you) {
        mineRaw = a;
      } else {
        other(u, a);
        push(u, T, a[c.x], a[c.y]);
      }
    }
    r.delta(mine);
    if (M.me && mineRaw) {
      if (!M.ready) {
        M.ready = true;
        M.me.x = M.me.px = mineRaw[c.x];
        M.me.y = M.me.py = mineRaw[c.y];
      }
      fixMe(mineRaw, T, ack, ackT);
    }

    const sn = r.u8();
    for (let i = 0; i < sn; i++) {
      const id = r.u32();
      const x = r.i16() / S;
      const y = r.i16() / S;
      const left = r.u8() / 50;
      const s = shots.get(id);
      if (s) { put(s.buf, T, x, y); s.left = left; }
    }
    // your own boulders, in full
    for (let i = r.u8(); i > 0; i--) {
      const id = r.u32();
      const s = {};
      for (const f of Net.ROCK) s[f] = r.f32();
      const q = w.shots.find(q => q.sid === id);
      if (q) rock(q, s, M.at);
    }

    if (r.u8()) {
      const un = r.u16();
      for (let i = 0; i < un; i++) {
        const id = r.u16();
        const x = r.i16() / S;
        const y = r.i16() / S;
        const hp = r.u16() / 65535;
        const fx = r.i8() / 127;
        const fy = r.i8() / 127;
        const f = r.u8();
        const wd = r.u8();
        const u = byId.get(id);
        here.add(id);
        if (!u) continue;
        const h = hp * u.max;
        if (h < u.hp - .5) u.hit = 0;
        u.hp = h;
        const dead = !!(f & 1);
        if (dead && !u.dead) u.hit = 0;
        u.dead = dead;
        u.fx = fx;
        u.fy = fy;
        u.stun = f & 2 ? 1 : 0;
        u.slow = f & 4 ? 1 : 0;
        u.slowBy = 0;
        u.root = f & 8 ? 1 : 0;
        u.burn = f & 16 ? { left: 1 } : null;
        if (u.camp) u.camp.foe = f & 32 ? 1 : null;
        u.marks = f & 64 ? { n: 1, left: 1 } : null;
        u.charm = f & 128 ? { left: 1, by: null, fear: 1, x, y } : null;
        u.wind = wd ? { t: wd / 255, d: 1 } : null;
        push(u, T, x, y);
      }

      w.units = w.units.filter(
        u =>
          u.kind === 'building' || u.kind === 'champ' || here.has(u.id) || (byId.delete(u.id), buf.delete(u.id), false)
      );
    }
    w.units = w.units.filter(u => u.kind !== 'champ' || here.has(u.id) || u === M.me || ((u.fresh = 1), false));
    w.champs = w.units.filter(u => u.kind === 'champ');

    const bn = r.u8();
    for (let i = 0; i < bn; i++) {
      const u = byId.get(r.u16());
      const hp = (r.u16() / 65535) * u.max;
      const g = !!r.u8();
      const tg = r.u16();
      const bk = r.f32();
      if (hp < u.hp - .5) u.hit = 0;
      u.hp = hp;
      if (g !== !!u.gone) {
        u.gone = g;
        w.stamp(u, g ? 0 : 1);
      }
      u.tgt = tg ? byId.get(tg) || null : null;
      u.back = bk;
    }
  };

  const put = (b, T, x, y) => {
    b.push({ T, x, y });
    if (b.length > 40) b.shift();
  };
  const push = (u, T, x, y) => {
    const b = buf.get(u.id);
    if (!b) return;
    if (u.fresh) {
      u.fresh = 0;
      b.length = 0;
      u.x = u.px = x;
      u.y = u.py = y;
    }
    put(b, T, x, y);
  };

  function at(b, T) {
    if (!b.length) return null;
    let i = b.length - 1;
    while (i > 0 && b[i].T > T) i--;
    const a = b[i];
    const z = b[i + 1];
    if (!z || T <= a.T) {
      const q = b[i - 1];
      const k = Math.min(3, T - a.T);
      if (!z && q && k > 0 && Math.hypot(a.x - q.x, a.y - q.y) < 30 * (a.T - q.T)) {
        const f = k / (a.T - q.T);
        return { x: a.x + (a.x - q.x) * f, y: a.y + (a.y - q.y) * f };
      }
      return a;
    }
    if (Math.hypot(z.x - a.x, z.y - a.y) > 60 * (z.T - a.T)) return T - a.T > (z.T - a.T) / 2 ? z : a;
    const k = (T - a.T) / (z.T - a.T);
    return { x: a.x + (z.x - a.x) * k, y: a.y + (z.y - a.y) * k };
  }
  /* ---------- once per drawn frame: place everyone else, ease out small corrections ---------- */
  M.frame = dt => {
    if (clock == null) return [];
    const back = clamp(1.6 + jit * 2.5, 1.6, 14) * Math.max(1, M.rate);
    const run = (dt / TICK) * M.rate;
    const want = (now() / MS) * M.rate + clock - back;
    const e = want - rt - run;
    rt += run + (Math.abs(e) > 25 ? e : clamp(e * .08, -.5, .5));
    M.stats.delay = back * MS;
    M.stats.jit = jit * MS;

    for (const u of w.units) {
      if (u !== M.me && u.kind !== 'building') {
        const b = buf.get(u.id);
        const q = b && at(b, rt);
        if (q) {
          u.x = u.px = q.x;
          u.y = u.py = q.y;
        }
      }
    }
    for (const s of w.rshots) {
      const q = at(s.buf, rt);
      if (q) {
        s.x = q.x;
        s.y = q.y;
      }
    }

    const k = Math.exp(-dt / .07);
    M.off.x *= k;
    M.off.y *= k;
    const out = [];
    const keep = [];
    for (const q of late) (q.at <= rt ? out : keep).push(q);
    late.length = 0;
    late.push(...keep);
    return out.map(q => q.e);
  };

  M.byId = byId;
  M.settings = settings;
  return M;
}

/* ---------- the line to the server ---------- */
function connect(url, hello, on) {
  let ws;
  let shut = false;
  let tries = 0;
  let token = '';
  let code = hello.code || '';
  let beat;
  let seen = 0;
  const L = {
    hello,
    rtt: 0,
    open: false,
    send: m => {
      if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
    },
    close() {
      shut = true;
      clearInterval(beat);
      if (ws) {
        ws.close();
      }
    }
  };

  const dial = () => {
    if (shut) return; // closed while it was waiting for the next try
    ws = new WebSocket(url);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      tries = 0;
      seen = now();
      L.open = true;
      L.send({ k: 'join', ...hello, code, token });
      on.line(true);
    };

    ws.onmessage = e => {
      seen = now();
      if (typeof e.data !== 'string') return on.bin(e.data);
      const m = JSON.parse(e.data);
      if (m.k === 'pong') {
        const r = now() - m.p;
        L.rtt = L.rtt ? L.rtt + (r - L.rtt) * .2 : r;
        return;
      }
      if (m.k === 'in') {
        token = m.token;
        code = m.code;
      }
      if (m.k === 'bad' && m.gone) shut = true;
      on.msg(m);
    };

    ws.onclose = e => {
      L.open = false;
      const over = shut || e.code === 4001;
      if (!over) on.line(false);
      if (over || ++tries > 20) {
        clearInterval(beat);
        return on.line(false, true);
      }
      setTimeout(dial, Math.min(3000, 200 * tries));
    };
    ws.onerror = () => {};
  };

  dial();
  beat = setInterval(() => {
    L.send({ p: now(), ms: Math.round(L.rtt) });
    if (L.open && now() - seen > 5000) {
      seen = now();
      ws.close();
    }
  }, 400);
  L.setToken = t => {
    token = t;
  };
  return L;
}

root.Online = { Match, connect };
if (typeof module !== 'undefined') module.exports = root.Online;
})(typeof window !== 'undefined' ? window : globalThis);
