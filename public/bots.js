'use strict';
/* The champion bots: how they think. Only the server uses this. They press the same buttons as a player (obey in engine.js) and only know what
   their team can see. A difficulty changes how well they play, never their numbers: no extra health, damage, gold or speed.

   How League of Legends does it, and what is taken from there:
     Riot's "Making a more human bot" (2014): they weigh their strength against yours (health and what is ready), not only the damage they just took,
     last hit, use real combos, dodge skillshots now and then, and easier ones look around less often. "Leveling up bots" (2023) and "New bot AI"
     (14.6): one list from most to least important (escape, fight, farm, move), group for objectives, take camps, go where they are needed.
     Beginner bots never use summoner spells.

   One look around (think), from the most important down:
     1 points, shopping    2 out from under a tower    3 run and go home    4 fight or poke    5 help a friend, dragon and baron
     6 coins, last hits, towers, camps    7 walk with the wave
   edge is the heart of it: their side's strength against the other side's, for everybody close by. 1 is even, 2 is twice as strong.

   SKILL has the difficulties, PLAY how each champion is played. A champion who is not in PLAY uses the ai line in champs.js.
   Measure a change with  node tools/botmatch.js map=city n=4 a=hard b=medium */
(root => {
const T = 1 / 60;
/* jungle camps, kept apart because they may change: on: 0 switches them off for every bot. Only right after pushing a wave away (within `soon` seconds), one
   every `rest` seconds at most, no further than `reach`, and never the camp closest to their own base */
const CAMPS = { on: 1, soon: 8, rest: 120, reach: 1500 };
const SKILL = {
  /* look: seconds between two thoughts. aim: how far off a skillshot is, in radians. lead: how much of somebody's walking they aim ahead. last: how sure
     a last hit is. judge: how wrong they are about who is stronger. press: chance to use an ability the moment it makes sense. kite: chance to walk
     between two attacks. dodge: chance to see a shot coming. brave: the edge they start a fight at. spells: 0 none, 1 to stay alive and to
     finish, 2 blinks too. team: dragon, grouping, helping. camps: takes jungle camps */
  easy: { name: 'Beginner', look: [.45, .8], aim: .15, lead: .1, last: .5, judge: .5, press: .4, kite: .1, dodge: 0, brave: 1.3, spells: 0, team: 0, camps: 0, run: .23 },
  medium: { name: 'Intermediate', look: [.28, .5], aim: .09, lead: .65, last: .8, judge: .35, press: .65, kite: .35, dodge: .25, brave: 1, spells: 1, team: 1, camps: 1, run: .23 },
  hard: { name: 'Advanced', look: [.1, .16], aim: .015, lead: 1, last: 1, judge: .05, press: 1, kite: .8, dodge: .8, brave: .8, spells: 2, team: 1, camps: 1, run: .22 }
};
const LEVELS = Object.keys(SKILL);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rr = (a, b) => a + Math.random() * (b - a), some = p => Math.random() < p;
const SPELLS = { snorkel: ['blink', 'heal'], gimbal: ['blink', 'heal'], crow: ['blink', 'barrier'], drunk: ['blink', 'exhaust'], clobber: ['blink', 'ignite'], nue: ['blink', 'ignite'], ike: ['blink', 'ignite'] };
const spellsFor = (key, range) => SPELLS[key] || ['blink', range > 300 ? 'heal' : 'ignite'];
const CALM = new Set(['toot', 'tp', 'lamp', 'scout']); // zones that hurt nobody

/* X: what the engine hands over, see the call in engine.js */
const Brain = X => {
  const { w, rules, obey, busy, foes, speed, rate, rangeTo, hook, take, CAST, ITEMS, lampFor, march } = X;
  const gapOf = (a, b) => dist(a, b) - a.r - b.r, ranged = u => u.def.range > 300;
  const skillOf = u => SKILL[u.skill] || SKILL.medium;

  /* ---------- how strong is somebody ---------- */
  const number = (u, id) => {
    const q = (CAST.LIST[u.key].dmg || {})[id];
    if (!q) return 0;
    const [, v, o = {}] = q, K = u.def.kit, r = clamp(u.rank[id[0]] || 1, 1, 5);
    if (!Array.isArray(v)) return o.kit ? (K[o.kit + 'Dmg'] || 0) + (K[o.kit + 'Up'] || 0) * (r - 1) : v && v.kit ? (K[v.kit + 'Dmg'] || 0) + (K[v.kit + 'Up'] || 0) * (r - 1) : 0;
    return v[Math.min(r, v.length) - 1] + (o.ad || 0) * u.ad + (o.ap || 0) * (u.ap || 0) + (o.plus || 0) * (u.ad - u.def.ad) + (o.pct || 0) * u.max;
  };
  const hits = (u, k) => PLAY[u.key] && PLAY[u.key].hurts && PLAY[u.key].hurts[k] ? PLAY[u.key].hurts[k](u, id => number(u, id)) : number(u, k);
  const up = (u, k, soon = .5) => u.rank[k] > 0 && (u.cd[k] <= soon || w.again(u, k) > 0);
  const burst = u => { let n = 0; for (const k of 'qwer') if (up(u, k)) n += hits(u, k); return n; };
  const dps = u => u.ad * rate(u) * (1 + (u.crit || 0) / 130);
  const tough = u => (u.hp + (u.shield || 0)) * (100 + Math.max(0, u.armor)) / 100;
  /* what somebody can do in the next four seconds or so */
  const might = u => (burst(u) + dps(u) * (ranged(u) ? 3.4 : 2.8)) * (u.stun > 0 || u.up > 0 ? .6 : 1) * (u.buffs && u.buffs.baron ? 1.15 : 1);

  /* ---------- a team: who goes where, and what they do together ---------- */
  const teams = [0, 1].map(() => ({ t: -9, lane: new Map(), goes: new Map(), plan: null, till: 0, rest: 0, seen: new Map(), side: new Map(), push: 0, pushT: -99 }));
  const alone = c => (PLAY[c.key]?.support ? -2 : 0) - (ranged(c) ? 1 : 0);
  const towersOf = team => w.units.filter(b => b.kind === 'building' && b.team === team && !b.gone);
  const nearLane = u => { let b = 0, bd = 1e9; w.map.paths.forEach((l, i) => { for (let j = 0; j < l.pts.length; j += l.pts.length > 40 ? 6 : 1) { const q = l.pts[j], p = l.pts[Math.min(l.pts.length - 1, j + 1)], d = Math.min(dist(u, q), dist(u, { x: (q.x + p.x) / 2, y: (q.y + p.y) / 2 })); if (d < bd) { bd = d; b = i; } } }); return b; };
  function team(id) {
    const P = teams[id];
    if (w.t - P.t < 1) return P;
    P.t = w.t;
    const us = w.champs.filter(c => c.team === id && !c.dummy), them = w.champs.filter(c => c.team !== id && !c.dummy), lanes = w.map.paths.length;
    for (const c of them) if (!c.dead && w.sees(id, c)) P.seen.set(c, { x: c.x, y: c.y, t: w.t });
    const bots = us.filter(c => c.bot), alive = us.filter(c => !c.dead), foe = them.filter(c => !c.dead), smart = bots.some(c => skillOf(c).team);
    P.adv = alive.length - foe.length;
    const own = towersOf(id), other = towersOf(1 - id);
    const early = w.t < 600 && w.map.towers.length === own.length + other.length;
    /* lanes: two at the top and one at the bottom, people included. A person counts where they play, and after they have been in the other lane for a while */
    for (const c of us) if (!c.bot) {
      const g = P.goes.get(c) || { l: -1, to: -1, t: 0 }, l = w.t < rules.firstWave + 20 || c.dead || c.atPad ? g.l : nearLane(c);
      if (l !== g.to) { g.to = l; g.t = w.t; }
      if (g.l < 0 || w.t - g.t > 6) g.l = l;
      P.goes.set(c, g);
    }
    for (const c of P.lane.keys()) if (!us.includes(c)) P.lane.delete(c);
    const fresh = early || !smart ? bots : bots.filter(c => !P.lane.has(c));
    if (fresh.length) {
      const full = Array(lanes).fill(0), room = Array(lanes).fill(0), who = fresh.slice().sort((a, b) => alone(b) - alone(a) || a.id - b.id);
      for (const c of us) { const l = c.bot ? (fresh.includes(c) ? -1 : P.lane.get(c)) : P.goes.get(c).l; if (!c.bot) { if (l >= 0) P.lane.set(c, l); else P.lane.delete(c); } if (l >= 0) full[l]++; }
      for (const c of fresh) { /* an empty lane first, then the one that is further from its share */
        let l = 0;
        for (let i = 1; i < lanes; i++) if ((full[i] ? 1 + full[i] / (i ? 1 : 2) : 0) < (full[l] ? 1 + full[l] / (l ? 1 : 2) : 0)) l = i;
        full[l]++; room[l]++;
      }
      /* whoever is good alone goes to the bottom, a supporter stays with somebody */
      for (let l = lanes - 1; l >= 0; l--) while (room[l]-- > 0) P.lane.set(who.shift(), l);
    }
    if (!smart) { P.plan = null; return P; }
    const mean = (l, f) => l.reduce((n, c) => n + f(c), 0) / Math.max(1, l.length), able = alive.filter(c => c.bot && c.hp > c.max * .5 && !(c.ai && c.ai.run));
    const far = (q, r) => foe.every(c => { const s = P.seen.get(c); return s && w.t - s.t < 12 && dist(s, q) > r; });
    /* the boss: go when the others are fewer or far away, stop when it turns bad */
    const pit = w.camps.filter(c => c.up && c.known[id] !== false && (c.def.of[0] === 'dragon' || c.def.of[0] === 'baron'));
    const live = P.plan && P.plan.k === 'boss' ? P.plan : null;
    if (live) {
      const B = live.c, here = able.filter(c => dist(c, B) < 1300).length, bad = foe.filter(c => w.sees(id, c) && dist(c, B) < 1500).length;
      if (!B.up || w.t > P.till || able.length < 2 || bad > here) { P.plan = null; P.rest = w.t + (B.up ? 40 : 10); }
    }
    if (!P.plan && w.t > P.rest) for (const c of pit) {
      const baron = c.def.of[0] === 'baron', lv = mean(able, q => q.level);
      if (able.length < Math.min(baron ? 3 : 2, us.length) || (us.length < 2) || lv < (baron ? 12 : 6) || mean(able, q => q.hp / q.max) < .65) continue;
      if (!(foe.length < alive.length || far(c, 2600) || lv > mean(them, q => q.level) + 1.5)) continue;
      if (foe.some(q => w.sees(id, q) && dist(q, c) < 1200) && foe.length >= able.length) continue;
      P.plan = { k: 'boss', c }; P.till = w.t + 60; break;
    }
    /* the nexus is open: that ends it, before camps and lanes, as long as they are not more than us */
    const end = other.find(b => b.type === 'nexus' && w.open(b));
    P.end = end && foe.length <= alive.length && able.length >= Math.min(2, us.length) ? end : null;
    if (P.end && P.plan) P.plan = null;
    /* somebody at our tower and nobody of us there */
    P.guard = null;
    for (const b of own) {
      if (b.hit > 6 && !(b.tgt && b.tgt.kind === 'champ')) continue;
      const near = w.units.filter(q => q.team === 1 - id && !q.dead && (q.kind === 'minion' || (q.kind === 'champ' && w.sees(id, q))) && dist(q, b) < 950), n = near.filter(q => q.kind === 'champ').length;
      if (!n && near.length < 3) continue;
      const have = alive.filter(c => dist(c, b) < 1300).length;
      if (have >= Math.max(1, n)) continue;
      const go = able.filter(c => dist(c, b) >= 1300).sort((a, c) => dist(a, b) - dist(c, b)).slice(0, Math.max(1, n) - have);
      P.guard = { b, who: new Set(go) };
    }
    /* somebody in the base: nothing is more important than that, and whoever is far away goes home by recall */
    const nexus = own.find(b => b.type === 'nexus'), in1 = nexus && own.filter(b => !b.guard && b.type !== 'nexus').length < 1 + lanes ? foe.filter(q => w.sees(id, q) && dist(q, nexus) < 2000).length : 0;
    if (in1) { const have = alive.filter(c => dist(c, nexus) < 1700).length, far1 = able.filter(c => dist(c, nexus) >= 1700).sort((a, b) => dist(a, nexus) - dist(b, nexus)).slice(0, Math.max(0, in1 + 1 - have)); if (far1.length) { P.guard = { b: nexus, who: new Set(far1), home: 1 }; if (P.plan) { P.plan = null; P.rest = w.t + 30; } } }
    /* after the laning: all down one lane together, where the next tower is the weakest or the wave stands the furthest */
    if (!early) {
      if (w.t - P.pushT > 45 || !other.some(b => b.lane === P.push && !b.guard)) {
        let best = -1e9;
        for (let l = 0; l < lanes; l++) {
          const b = other.filter(q => q.lane === l && w.open(q)).sort((x, y) => y.out - x.out)[0], m = w.units.filter(q => q.kind === 'minion' && q.team === id && q.lane === l && !q.dead).length, s = (b ? 1 - b.hp / b.max : .3) + m * .04 + (l === P.push ? .15 : 0) + (b && b.type === 'inhib' ? .25 : 0);
          if (s > best) { best = s; P.push = l; }
        }
        P.pushT = w.t;
      }
      const all = foe.length < alive.length || w.t > 780;
      for (const c of bots) if (all || !P.lane.has(c)) P.lane.set(c, P.push);
      /* the other lane is not left alone while the enemies are all alive: the best one alone keeps its wave away */
      for (let l = 0; l < lanes && alive.length > 1; l++) {
        if (l === P.push) continue;
        const own1 = own.filter(b => b.lane === l && !b.guard).sort((a, b) => b.out - a.out)[0] || w.map['pad' + id], deep = w.units.filter(q => q.kind === 'minion' && q.team !== id && q.lane === l && !q.dead && dist(q, own1) < 1900).length, at = P.side.get(l);
        if (at && !at.dead && deep > 0) { P.lane.set(at, l); continue; }
        P.side.delete(l);
        if (deep < 3) continue;
        const c = bots.filter(q => !PLAY[q.key]?.support && !q.dead && !(q.ai && q.ai.run) && ![...P.side.values()].includes(q)).sort((a, b) => dist(a, own1) - dist(b, own1))[0];
        if (c) { P.side.set(l, c); P.lane.set(c, l); }
      }
    }
    return P;
  }

  /* ---------- walking ---------- */
  const go = (u, p, near = 60) => { if (!u.order || u.order.k !== 'move' || dist(u.order, p) > near) obey(u, { k: 'move', x: p.x, y: p.y }); return true; };
  const hitIt = (u, t) => { if (!u.order || u.order.t !== t || u.order.k !== 'attack') obey(u, { k: 'attack', id: t.id }); return true; };
  const away = (u, p, by) => { const d = dist(u, p) || 1; return { x: u.x + (u.x - p.x) / d * by, y: u.y + (u.y - p.y) / d * by }; };
  const reachOf = (b, u) => b.range + b.r + u.r + 45;

  /* ---------- skillshots that come at them ---------- */
  function inZone(u, z, more = 0) {
    if (z.k === 'gimbaltar') { const on = (u.x - z.fx) * z.dx + (u.y - z.fy) * z.dy, off = Math.abs((u.x - z.fx) * z.dy - (u.y - z.fy) * z.dx); return on > -more && on < z.len + more && off < z.half + more; }
    return dist(u, z) < z.r + more;
  }
  const bad = (u, z) => z.team !== u.team && !z.done && !CALM.has(z.k) && z.r < 620 && (z.k || z.n || z.end || z.run || z.own) && w.lit(u.team, z.x, z.y);
  function dodge(u, A, S) {
    if (A.step) {
      if (w.t < A.step.at) return false;
      if (!A.step.go) { A.step.go = 1; obey(u, { k: 'move', x: A.step.x, y: A.step.y }); }
      if (w.t > A.step.till || dist(u, A.step) < 15) A.step = null;
      return !!A.step;
    }
    if ((A.peek -= T) > 0) return false;
    A.peek = .05;
    /* in the middle of winning a fight the next attack is worth more than the step aside */
    if (A.go && A.t && u.hp > u.max * .5 && (u.atk < .3 || !ranged(u) || A.edge > 1.5)) return false;
    if (busy(u) || u.wind || u.stun > 0 || u.up > 0 || u.root > 0 || u.charm || u.recall > 0) return false;
    const v = Math.max(60, speed(u));
    const aside = (sx, sy, dx, dy, wide, time, chance) => {
      const off = (u.x - sx) * dy - (u.y - sy) * dx, need = wide + u.r * .9 + 12 - Math.abs(off);
      if (need <= 0 || !some(chance) || need / v > time + .12) return false;
      const s = off >= 0 ? 1 : -1, x = u.x + dy * s * (need + 25), y = u.y - dx * s * (need + 25);
      if (!w.nav.walkable(x, y)) return false;
      const at = w.t + Math.min(rr(.08, .2), Math.max(0, time - need / v));
      A.step = { x, y, at, till: at + (need + 25) / v + .05 };
      return true;
    };
    for (const s of w.shots) {
      if (s.team === u.team || s.f || s.home || (!s.dx && !s.dy) || A.saw.has(s) || !(s.v > 0) || !w.lit(u.team, s.x, s.y)) continue;
      const on = (u.x - s.x) * s.dx + (u.y - s.y) * s.dy;
      if (on < 0 || on > Math.min((s.len ?? 2000) + 60, s.v * .9)) continue;
      const wide = s.flat || s.w || 40;
      if (Math.abs((u.x - s.x) * s.dy - (u.y - s.y) * s.dx) > wide + u.r) continue;
      A.saw.add(s);
      if (aside(s.x, s.y, s.dx, s.dy, wide, on / s.v, S.dodge)) return false;
    }
    for (const t of w.champs) {
      if (!foes(u, t) || !t.cast || A.saw.has(t.cast) || dist(u, t) > 620 || !w.sees(u.team, t)) continue;
      const d = dist(u, t) || 1;
      if (((u.x - t.x) * t.fx + (u.y - t.y) * t.fy) / d < .9 || t.cast.d - t.cast.t < .12) continue;
      A.saw.add(t.cast);
      if (aside(t.x, t.y, t.fx, t.fy, 75, t.cast.d - t.cast.t, S.dodge * .6)) return false;
    }
    for (const z of w.zones) {
      if (!bad(u, z) || A.saw.has(z) || !inZone(u, z, u.r * .5)) continue;
      A.saw.add(z);
      if (!some(S.dodge)) continue;
      /* standing still on the wet floor is safe, walking is not */
      if (z.k === 'slip') { obey(u, { k: 'stop' }); A.step = { x: u.x + 99, y: u.y, at: w.t, go: 1, till: w.t + Math.max(.2, Math.min(3, z.d - z.t)) }; return true; }
      const d = dist(u, z) || 1, out = z.k === 'gimbaltar' ? z.half + u.r + 20 : z.r + u.r * .6 + 20 - d, x = z.k === 'gimbaltar' ? -z.dy : (u.x - z.x) / d, y = z.k === 'gimbaltar' ? z.dx : (u.y - z.y) / d;
      for (const s of [1, -1]) if (w.nav.walkable(u.x + x * s * out, u.y + y * s * out)) { const at = w.t + rr(.08, .2); A.step = { x: u.x + x * s * out, y: u.y + y * s * out, at, till: at + Math.min(.7, out / v) }; break; }
      return false;
    }
    return false;
  }

  /* ---------- one look around ---------- */
  function scan(u, A, S) {
    const B = { u, A, S, K: u.def.kit, foe: [], pal: [], wave: [], mine: [], lane: [], camp: [], towers: [], t: null, d: 1e9, edge: 9, go: false, kill: false };
    for (const q of w.units) {
      if (q.dead || q.gone || q === u) continue;
      const d = Math.abs(q.x - u.x) + Math.abs(q.y - u.y);
      if (q.kind === 'minion') {
        if (q.team === u.team) { if (q.lane === u.lane) B.lane.push(q); if (d < 1900) B.mine.push(q); }
        else if (d < 1700 && w.sees(u.team, q)) B.wave.push(q);
      } else if (q.kind === 'champ') {
        if (d > 2600 || q.prop && q.team === u.team) continue;
        if (q.team === u.team) { if (!q.dummy) B.pal.push(q); } else if (!(q.inv > 0) && w.sees(u.team, q)) B.foe.push(q);
      } else if (q.kind === 'building' && q.team !== u.team && q.range && w.opt.towers && d < 2600) B.towers.push(q);
    }
    B.foe.sort((a, b) => dist(u, a) - dist(u, b));
    /* a tower shoots the minions first: with enough of them there it is safe to come closer */
    B.cover = b => B.mine.reduce((n, m) => n + (dist(m, b) < b.range + b.r + m.r - 20 ? (m.hp > m.max * .35 ? 1 : .5) : 0), 0);
    /* their own tower, when it is close */
    B.near1 = w.units.find(b => b.kind === 'building' && b.team === u.team && !b.gone && dist(b, u) < 1300);
    B.hot = B.towers.filter(b => b.tgt === u || B.cover(b) < (S.look[0] > .4 ? 1.5 : 2));
    B.under = (p, l = B.hot) => l.find(b => dist(p, b) < reachOf(b, u));
    return B;
  }
  /* go there, but never into a tower's reach without minions */
  function walk(B, p, near) {
    const { u } = B;
    if (!B.dive) {
      const b = B.under(p) || B.under(u);
      if (b) { const R = reachOf(b, u) + 25; if (dist(u, b) < R - 20) { const q = away(u, b, 260); return go(u, q, near); } const d = dist(p, b) || 1; p = { x: b.x + (p.x - b.x) / d * R, y: b.y + (p.y - b.y) / d * R }; if (d < 5) return false; }
      if (B.S.dodge) for (const z of w.zones) if (bad(u, z) && inZone(p, z, 20) && !inZone(u, z)) return false;
    }
    const q = w.free(p.x, p.y);
    return dist(u, q) > 25 ? go(u, q, near) : false;
  }

  /* how the two sides compare around t */
  function weigh(B, t) {
    const { u, A, S } = B;
    let mine = 0, mineHp = 0, theirs = 0, theirHp = 0;
    for (const c of [u, ...B.pal]) { const d = dist(c, t); if (c !== u && (d > 1000 || c.hp < c.max * .25)) continue; const k = c === u || d < 650 ? 1 : .6; mine += might(c) * k; mineHp += tough(c) * k; }
    for (const c of B.foe) { const d = Math.min(dist(c, t), dist(c, u)); if (d > 1000) continue; const k = d < 650 ? 1 : .6; theirs += might(c) * k; theirHp += tough(c) * k; }
    for (const m of B.wave) if (dist(m, t) < 450) theirs += m.ad * m.as * 1.7;
    for (const m of B.mine) if (dist(m, t) < 450) mine += m.ad * m.as * 1.7;
    for (const b of B.towers) if (dist(t, b) < reachOf(b, u)) theirs += b.ad * b.as * 4.5;
    for (const b of w.units) if (b.kind === 'building' && b.team === u.team && !b.gone && b.range && w.opt.towers && dist(t, b) < b.range + b.r + t.r) mine += b.ad * b.as * 3.5;
    if (!(A.biasT > w.t)) { A.biasT = w.t + 5; A.bias = Math.exp(rr(-1, 1) * S.judge); }
    return mine * mineHp / Math.max(1, theirs * theirHp) * A.bias;
  }
  function choose(B) {
    const { u, A, S } = B;
    let best = null, bs = 1e9;
    const hitHard = burst(u) * .8 + dps(u) * 1.6;
    for (const c of B.foe) {
      const d = gapOf(u, c), joined = S.team && B.pal.some(p => dist(p, c) < 700 && (p.hurtT < 2.5 || c.hurtT < 2));
      if (d > (joined || w.map.duel ? 1700 : 1150)) continue;
      const s = tough(c) / Math.max(1, hitHard) * .6 + Math.max(0, d - u.range) / 420 - (c === A.t ? .25 : 0) + (B.under(c, B.towers) ? .8 : 0) - (rangeTo(u, c) > u.range ? .4 : 0);
      if (s < bs) { bs = s; best = c; }
    }
    if (!best) return;
    B.t = best; B.d = gapOf(u, best);
    A.edge = B.edge = weigh(B, best);
    const v = tough(best);
    B.kill = v < hitHard && B.d < (ranged(u) ? u.range + 300 : 560) && !(best.inv > 0);
    /* under their tower only to finish somebody, with enough health to walk out again */
    const tower = B.under(best, B.towers), risk = tower ? tower.ad * 5 : 0;
    B.dive = !!tower && B.kill && S.spells > 0 && v < hitHard * .7 && u.hp > risk * 1.1 && B.edge > .9;
    const was = A.go && A.t === best;
    /* a short trade: everything ready and not weaker */
    if (!was && w.t > (A.trade || 0) + 9 && B.edge > S.brave * .82 && u.hp > u.max * .55 && 'qwe'.split('').every(k => !u.rank[k] || u.cd[k] <= .3) && B.wave.filter(m => dist(m, best) < 450).length < 5) A.trade = w.t + 3.5;
    B.go = (B.kill || B.edge > (was ? S.brave * .7 : S.brave) * (u.hp < u.max * .4 ? 1.3 : 1) * (u.crP > 0 ? .7 : 1) || (A.trade > w.t && B.edge > .7)) && (!tower || B.dive || (B.under(best) ? false : B.cover(tower) > 2 && tower.tgt !== u && B.edge > 2.2));
    A.t = best;
  }

  /* ---------- pressing keys ---------- */
  /* not enough mana, or not enough for R after it while R is ready */
  const thrift = (u, k) => w.short(u, k) || (k !== 'r' && !(w.again(u, k) > 0) && w.cost(u, k) > 0 && u.rank.r > 0 && !(u.cd.r > 0) && !w.need(u, 'r') && u.mana - w.cost(u, k) < w.cost(u, 'r'));
  const ready = (u, k) => u.rank[k] > 0 && (w.again(u, k) > 0 ? !(w.gap(u, k) > 0) : !(u.cd[k] > 0)) && !w.need(u, k) && !thrift(u, k) && !(hook(u).tied && hook(u).tied(u, k));
  function hands(B) {
    const { u, S } = B;
    const wobble = (p, by = 1) => { if (!S.aim) return p; const a = (Math.random() + Math.random() - 1) * 1.6 * S.aim * by, x = p.x - u.x, y = p.y - u.y, c = Math.cos(a), s = Math.sin(a); return { ...p, x: u.x + x * c - y * s, y: u.y + x * s + y * c }; };
    B.ready = k => ready(u, k);
    B.press = (k, p = u) => { if (!ready(u, k) || (!(w.again(u, k) > 0) && !some(S.press))) return false; obey(u, { k, x: p.x, y: p.y, id: p.id }); return true; };
    /* where somebody will be: wait seconds of wind up, then a shot with speed v */
    B.ahead = (t, v = 0, wait = 0, off = 1) => {
      const held = Math.max(t.stun || 0, t.root || 0, t.cast ? t.cast.d - t.cast.t : 0), vel = t.moving && !(t.stun > 0) && !(t.root > 0) ? speed(t) : 0;
      let p = { x: t.x, y: t.y };
      for (let i = 0; i < 3; i++) { const s = Math.max(0, wait + (v ? dist(u, p) / v : 0) - held) * vel * S.lead; p = { x: t.x + t.fx * s, y: t.y + t.fy * s }; }
      return { ...wobble(p, off), id: t.id };
    };
    /* nobody else in the way of a shot that stops on the first one it meets */
    B.clear = (p, wide, but) => { const d = dist(u, p) || 1, dx = (p.x - u.x) / d, dy = (p.y - u.y) / d; for (const l of [B.wave, B.foe]) for (const m of l) { if (m === but) continue; const on = (m.x - u.x) * dx + (m.y - u.y) * dy; if (on > 0 && on < d - 20 && Math.abs((m.x - u.x) * dy - (m.y - u.y) * dx) < wide + m.r) return false; } return true; };
    /* a skillshot at t. len: how far it gets, pass: it goes through minions */
    B.shoot = (k, t, { v = 0, wait = 0, len = 600, wide = 40, pass = false }) => { if (!ready(u, k)) return false; const p = B.ahead(t, v, wait); if (dist(u, p) > len + t.r * .6 || (!pass && S.lead > .5 && !B.clear(p, wide, t))) return false; return B.press(k, p); };
    B.num = id => number(u, id);
    B.near = (p, r, l = B.foe) => l.filter(q => dist(q, p) < r + q.r);
    /* the spot that catches the most of a list */
    B.best = (l, r, far) => { let b = null, n = 0; for (const q of l) { if (dist(u, q) > far) continue; const c = l.filter(o => dist(o, q) < r + o.r * .5).length; if (c > n) { n = c; b = q; } } return b ? { x: b.x, y: b.y, n, id: b.id } : { n: 0 }; };
    B.back = by => { const t = B.t, pad = w.map['pad' + u.team], d = dist(u, pad) || 1, a = t ? away(u, t, 1) : u; let x = (pad.x - u.x) / d * .8 + (a.x - u.x), y = (pad.y - u.y) / d * .8 + (a.y - u.y); const l = Math.hypot(x, y) || 1; x /= l; y /= l; let b = { x: u.x + x * by, y: u.y + y * by }, bm = -1; for (const g of [0, .5, -.5, 1, -1, 1.5, -1.5]) { const dx = x * Math.cos(g) - y * Math.sin(g), dy = x * Math.sin(g) + y * Math.cos(g), m = march(u, dx, dy, by); if (m > bm + 20) { bm = m; b = { x: u.x + dx * by, y: u.y + dy * by }; } if (m >= by - 15) break; } return b; };
  }

  /* ---------- how each champion is played ---------- */
  /* hurts: what a key does in all, for weighing. fight: in a fight. poke: from a
     safe distance. flee: to get away. farm: on a wave or a camp, list l. True means a key was pressed */
  const clobR = B => { const { u } = B; if (!B.ready('r')) return false; const t = w.champs.filter(q => foes(u, q) && q.rT > 0 && q.rBy === u && w.sees(u.team, q) && dist(u, q) < 1700).sort((a, b) => a.hp - b.hp)[0]; if (!t) return false; const does = B.num('r') + B.num('r2'), tower = B.towers.find(b => dist(t, b) < reachOf(b, u)); if (tough(t) > does * 1.2 && (tower || t.hp > t.max * .75 && B.edge < 1.3 || tough(t) < u.ad * 1.5)) return false; return B.press('r', t); };
  const PLAY = {
    clobber: {
      finish(B, m) { const { u } = B; return !(w.again(u, 'q') > 0 && u.st === 2) && !(u.qbuf > 0) && u.atk > .25 && gapOf(u, m) < u.range && m.hp < u.ad + B.num('q') && B.ready('q') && B.press('q', m); },
      hurts: { q: (u, d) => d('q') * 3.5, w: () => 0, r: (u, d) => (d('r') + d('r2')) * .8 },
      fight(B) {
        const { u, t, K, S } = B, far = dist(u, t);
        if (clobR(B)) return true;
        /* the slam: into a wall it stuns and opens his R. Else to catch somebody who runs, or to finish */
        if (B.ready('e') && far < K.eDash + K.eLen - 30) {
          const p = B.ahead(t, 0, .45), d = dist(u, p) || 1, dx = (p.x - u.x) / d, dy = (p.y - u.y) / d, left = Math.max(u.r, d - K.eDash), push = K.ePush + (K.eFar - K.ePush) * clamp((left - u.r) / (K.eLen - u.r), 0, 1), wall = march(t, dx, dy, push) < push - 25;
          if (wall || S.press < .5 || (B.d > u.range + 40 && t.moving && (t.x - u.x) * t.fx + (t.y - u.y) * t.fy > 0) || tough(t) < B.num('e') * 1.1) { if (B.press('e', p)) return true; }
        }
        if (w.again(u, 'q') > 0 && u.st === 2 || u.clean > 0) { if (far < K.qBig * .9 && (u.qPlain || u.qT < 1.5 || u.clean > 0) && B.ready('q')) return B.press('q', B.ahead(t, 0, K.qWait)); }
        else if (B.ready('q') && B.d <= rangeTo(u, t) + 15 && (u.atk > .2 || S.press < .5) && !(u.st === 1 && !u.qPlain && u.qT > 1)) return B.press('q', t);
        /* in with the shield up, when they are just out of reach, or into the hit that is coming */
        if (B.ready('w') && B.d > u.range + 50 && B.d < K.wLen + u.range + 60) return B.press('w', B.ahead(t, 0, .2));
        if (B.ready('w') && u.hurtT < .3 && u.hp < u.max * .7 && B.d < 200) return B.press('w', { x: t.x + t.fy * 140, y: t.y - t.fx * 140 });
        return false;
      },
      flee(B) { const { u, t, K } = B; if (clobR(B)) return true; if (B.ready('e') && B.d < 170) return B.press('e', t); return B.ready('w') && B.d < 420 && B.press('w', B.back(K.wLen)); },
      farm(B, l) { const { u } = B, n = l.filter(m => gapOf(u, m) < u.range + 20); return n.length > 1 && B.ready('q') && u.atk > .2 && !(u.qbuf > 0) && B.press('q', B.best(l, 120, 360)); }
    },
    snorkel: {
      finish(B, m) { const { u, K } = B; return !B.t && m.hp < B.num('q') && dist(u, m) < K.qLen - 40 && B.clear(m, K.qWide, m) && B.ready('q') && B.press('q', m); },
      hurts: { q: (u, d) => d('q') * 2, r: (u, d) => d('r') + d('r3') + 60 * (u.rank.r || 1) },
      fight(B) { return this.water(B, true); },
      poke(B) { return this.water(B, false); },
      water(B, all) {
        const { u, t, K } = B, mark = t.snQ && t.snQ.by === u.id, net = t.snE && t.snE.by === u.id;
        /* the big attack first, it reaches far */
        if (net && u.atk <= .25 && B.d < rangeTo(u, t)) return hitIt(u, t);
        if (u.st > 0) { if (B.shoot('r', t, { v: 4200, wait: .55, len: K.r3Len, pass: true })) return true; }
        else if (all && B.ready('r') && dist(u, t) < 1000 && (tough(t) < (B.num('r') + B.num('r3')) * 2 || B.near(t, 300).length > 1) && !(t.hp < u.ad * 1.5)) { if (B.shoot('r', t, { wait: .2, len: 1100, pass: true })) return true; }
        if (dist(u, t) < K.eLen - 20 && (all || B.d > 300) && B.shoot('e', t, { v: K.eFast, wait: .12, len: K.eLen, wide: 50 })) return true;
        if (B.shoot('q', t, { v: K.qFast * .78, wait: .2, len: K.qLen - 20, wide: K.qWide })) return true;
        /* the puddle where they are going, best when they cannot stop or are being chased */
        if (K.vKind === 2) { if ((all || mark) && dist(u, t) < K.wFar && (t.moving || t.stun > 0 || t.slow > 0 || some(.12)) && B.ready('w')) return B.press('w', B.ahead(t, 0, .15 + K.wFly * (.5 + .5 * dist(u, t) / K.wFar))); }
        else if (B.d < K.wLen - 60 && B.ready('w')) return B.press('w');
        return false;
      },
      /* the shot of E throws her back, away from whoever is on her. The puddle goes between them */
      flee(B) { const { u, t, K } = B; if (B.d < 330 && B.ready('e')) return B.press('e', t); if (B.ready('w') && B.d < 600) return B.press('w', K.vKind === 2 ? { x: t.x + (u.x - t.x) * .5, y: t.y + (u.y - t.y) * .5 } : u); return B.d < 800 && B.shoot('q', t, { v: K.qFast * .78, wait: .2, len: K.qLen, wide: K.qWide }); },
      farm(B, l) { const { u, K } = B, b = B.best(l, K.wSize || 180, K.wFar || 400); return b.n > 3 && K.vKind === 2 && B.ready('w') && !B.foe.length && B.press('w', b); }
    },
    nue: {
      finish(B, m) { const { u, K } = B; return (!B.t || B.edge > 1.1) && m.hp < B.num('q') && gapOf(u, m) < K.qLen - 20 && !B.under(m) && B.ready('q') && B.press('q', m); },
      hurts: { w: (u, d) => d('w') + u.ad * 1.5 },
      fight(B) {
        const { u, t, K } = B, far = dist(u, t), held = Math.max(t.stun || 0, t.root || 0);
        /* the storm: onto several, onto somebody held, to finish, or to get out of a bad spot for a moment */
        if (B.ready('r') && far < K.rLen + 150 && (B.near(t, K.rWide).length > 1 || held > .3 || tough(t) < B.num('r') * 1.9 || u.hp < u.max * .35) && !(tough(t) < u.ad * 1.3) && !(B.under(t) && !B.dive)) { if (B.press('r', B.ahead(t, 0, K.rWind + K.rFall))) return true; }
        /* sting, then bite while they stand, then the screech in the middle of it */
        if (!(held > .25) && far < K.eLen + 60 && B.ready('e')) { const wait = K.eWind + K.eFar * clamp((far - K.eMin) / (K.eLen - K.eMin), 0, 1), p = B.ahead(t, 0, wait); if (dist(u, p) < K.eLen + K.eSize * .6 && B.press('e', p)) return true; }
        if (B.ready('q') && B.d < K.qLen - 15 && (B.d > u.range || held > 0 || u.atk > .2) && B.shoot('q', t, { v: K.qFast, wait: K.qWind, len: K.qLen + u.r + t.r, pass: true })) return true;
        if (B.ready('w') && B.d < 260) return B.press('w');
        return B.ready('w') && B.d < 650 && (u.slow > 0 || t.hp < t.max * .4) && B.press('w');
      },
      poke(B) { const { u, t, K } = B; if (B.ready('e') && dist(u, t) < K.eLen + 40 && B.d > 150) return B.press('e', B.ahead(t, 0, .25)); return false; },
      flee(B) { const { u, t, K } = B; if (B.ready('e') && B.d < 300) return B.press('e', B.ahead(t, 0, .2)); if (B.ready('w') && B.d < 600) return B.press('w'); return B.ready('q') && B.press('q', B.back(K.qLen)); },
      farm(B, l) { const { u, K } = B; if (B.ready('q')) for (const m of l) { const d = dist(u, m); if (d > K.qLen + 40 || d < 60) continue; const dx = (m.x - u.x) / d, dy = (m.y - u.y) / d, n = l.filter(q => { const on = (q.x - u.x) * dx + (q.y - u.y) * dy; return on > 0 && on < K.qLen + 60 && Math.abs((q.x - u.x) * dy - (q.y - u.y) * dx) < u.r + q.r; }).length; if (n > 2 || q1(m)) { if (!B.under({ x: u.x + dx * K.qLen, y: u.y + dy * K.qLen }) && !(B.t && B.edge < 1.1)) return B.press('q', m); } } return B.ready('w') && l.filter(m => gapOf(u, m) < K.wSize - 40).length > (B.foe.length ? 9 : 2) && B.press('w'); }
    },
    gimbal: {
      hurts: { q: (u, d) => d('q') * Math.max(3, u.em || 0) + u.ad * .5, r: u => dps(u) * 1.5 },
      /* the paddle knocks away whoever is right at him, also when he is shooting at somebody else */
      peel(B) {
        const { u, K } = B, on = q => gapOf(u, q) - (ranged(q) ? 240 : 200), c = B.ready('e') && B.foe.filter(q => on(q) < 0 && dist(u, q) < K.eReach - 20).sort((a, b) => on(a) - on(b))[0];
        return !!c && B.press('e', B.ahead(c, 0, K.eWind + .07));
      },
      fight(B) {
        const { u, t, K } = B, lit = u.em || 0, tar = w.zones.find(z => z.k === 'gimbaltar' && z.own === u && !z.done && inZone(t, z, 20));
        if (B.ready('r') && B.d < rangeTo(u, t) + 40 && (lit > 2 || B.near(t, 350).length > 1) && tough(t) > u.ad * 3) { if (B.press('r', t)) return true; }
        /* Q right after a shot has left, with the arm lit, or whenever it finishes them */
        if (B.ready('q') && !u.ovArm && u.atk > .08 && B.d < rangeTo(u, t) && (lit > 3 || tough(t) < B.num('q') * Math.max(1, lit) + u.ad * 2)) { if (B.press('q', t)) return true; }
        /* somebody in his tar gets stuck in it when the paddle hits them */
        if (this.peel(B)) return true;
        if (B.ready('e') && dist(u, t) < K.eReach - 20 && (tar || B.S.press < .5)) { if (B.press('e', B.ahead(t, 0, K.eWind + .07))) return true; }
        return B.shoot('w', t, { v: K.wLen / K.wSweep, wait: K.wWind, len: K.wLen + 40, pass: true });
      },
      poke(B) { const { K, t } = B; return this.peel(B) || B.shoot('w', t, { v: K.wLen / K.wSweep, wait: K.wWind, len: K.wLen, pass: true }); },
      flee(B) { const { u, t, K } = B; if (B.ready('w') && B.d < 480) return B.press('w', t); return B.ready('e') && dist(u, t) < K.eReach - 30 && B.press('e', t); },
      farm(B, l) { const { u, K } = B; if (!B.ready('w')) return false; for (const m of l) { const d = dist(u, m) || 1, dx = (m.x - u.x) / d, dy = (m.y - u.y) / d; if (l.filter(q => { const on = (q.x - u.x) * dx + (q.y - u.y) * dy; return on > 60 && on < K.wLen + 90 && Math.abs((q.x - u.x) * dy - (q.y - u.y) * dx) < K.wWide / 2 + q.r * .5; }).length > 3) return B.press('w', m); } return false; }
    },
    ike: {
      finish(B, m) { const { u, K } = B; return K.vKind === 2 && u.atk > .2 && gapOf(u, m) < u.range + K.qReach - 20 && m.hp < u.ad && B.ready('q') && B.press('q', m); },
      hurts: { q: (u, d) => u.def.kit.vKind === 2 ? d('q2') * 3 + u.ad : d('q'), w: (u, d) => u.def.kit.vKind === 2 ? d('w2') * 1.3 : d('w'), e: (u, d) => u.def.kit.vKind === 2 ? d('e3') + 50 + 9 * u.level + u.ad * .6 : d('e2') + d('e') * 3, r: (u, d) => d('r') + 60 },
      fight(B) {
        const { u, t, K } = B, full = t.ike && t.ike.by === u && t.ike.n >= 3, kill = tough(t) < B.num('r') * 1.02 + (full ? K.pDmg + K.pUp * u.level + u.ad * .6 : 0) + t.max * K.rExec / 100;
        if (B.ready('r') && B.d < K.rRange && (kill || tough(t) < burst(u) * .9 && B.d > 200) && (!B.under(t) || B.dive)) { if (B.press('r', { x: t.x, y: t.y, id: t.id })) return true; }
        /* his first kit: the charge needs room, or he ends up behind them. Close by it is the katana */
        if (K.vKind !== 2) return !(u.ikK > 0) && B.ready('e') && B.d < (K.eReach || 300) ? B.press('e', t) : B.d > 90 && B.d < K.qLen + 40 && B.ready('q') && B.press('q', t);
        /* the katana resets his attack: three quick hits make the mark, the kick pops it and takes him out again */
        if (B.ready('q') && B.d <= u.range + K.qReach - 30 && !(u.ikK > 0) && (u.atk > .15 || B.d > u.range)) { if (B.press('q', t)) return true; }
        if (K.vKind === 2 && full && B.ready('e') && B.d < K.eFar - 20 && (u.ikK <= 0 || B.edge < 1.2 || B.d > u.range + K.qReach || tough(t) < B.num('e3') * 2)) { if (B.press('e', t)) return true; }
        if (K.vKind === 2 && !(u.ikQ > 0) && B.ready('w') && B.d > 130 && B.d < 620 && !(u.ikK > 0)) return B.press('w', t);
        return false;
      },
      /* creeping in from further out, when it may turn into a trade */
      poke(B) { const { u, t, K } = B; return K.vKind === 2 && B.edge > .75 && B.d < 560 && B.d > 200 && u.hp > u.max * .5 && B.wave.filter(m => dist(m, t) < 350).length < 3 && B.ready('w') && B.press('w', t); },
      flee(B) {
        const { u, t, K } = B;
        if (K.vKind !== 2) return false;
        /* kicking off somebody close throws him 450 units back the way he came from */
        if (B.ready('e') && B.d < 230) { const pad = w.map['pad' + u.team]; if (dist(u, pad) < dist(t, pad) + 60) return B.press('e', t); }
        if (!(u.ikQ > 0) && B.ready('w') && B.d < 700 && B.d > 150) return B.press('w', B.back(300));
        return false;
      },
      farm(B, l) { const { u } = B; return B.ready('q') && !B.foe.length && u.atk > .15 && l.filter(m => gapOf(u, m) < u.range + 100).length > 2 && B.press('q', l[0]); }
    },
    drunk: {
      support: 1, hurts: { q: (u, d) => d('q2'), w: () => 60, r: (u, d) => u.def.kit.rKind === 2 ? d('r2') * .7 : d('r') },
      fight(B) {
        const { u, t, K } = B, pal = B.pal.filter(p => dist(u, p) - p.r < K.wRange - 30);
        if (B.ready('r') && (B.near(u, K.rSize - 40).length > 1 || B.d < K.rSize - 70 && (B.edge > 1 || u.hp < u.max * .4) && t.hp > t.max * .25)) { if (B.press('r')) return true; }
        /* she kicks and pulls: two stuns, and they end up at her side. Somebody who is on a friend only gets kicked away */
        if (w.again(u, 'e') > 0) { const keep = B.pal.find(p => p.hp < p.max * .35 && dist(p, t) < 500); if (!keep && B.edge > .8 && u.hp > u.max * .3 && B.ready('e')) return B.press('e', t); }
        else if (B.shoot('e', t, { wait: K.eWait, len: K.eLen - 15, wide: K.eWide, pass: true })) return true;
        /* the drink for whoever is hitting or being hit */
        if (B.ready('w')) { const p = pal.filter(q => q.hurtT < 1.5 || gapOf(q, t) < rangeTo(q, t) + 80).sort((a, b) => (b.hurtT < 1.5) - (a.hurtT < 1.5) || dps(b) - dps(a))[0]; if (p) { if (B.press('w', p)) return true; } else if (B.d < 420) return B.press('w', u.hurtT < 1 ? u : t); }
        return this.round(B);
      },
      poke(B) { return this.round(B); },
      /* the orb goes through everybody: at a hurt friend, best with an enemy behind them, or at an enemy */
      round(B) {
        const { u, t, K } = B; if (!B.ready('q')) return false;
        const hurt = B.pal.filter(p => p.hp < p.max * .8 && dist(u, p) < K.qLen - 100).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (hurt) return B.press('q', B.ahead(hurt, K.qFast, K.qWait));
        return t && B.d < 380 && B.press('q', B.ahead(t, K.qFast, K.qWait));
      },
      flee(B) { const { u, t, K } = B; if (!(w.again(u, 'e') > 0) && B.ready('e') && B.d < 300) return B.press('e', B.ahead(t, 0, K.eWait)); return B.ready('w') && B.d < 700 && B.press('w', u); },
      heal(B) { const { u } = B; return B.pal.some(p => p.hp < p.max * .75) ? this.round(B) : false; },
      farm(B, l) { const { K } = B, b = B.best(l, K.qWide + 60, 500); return b.n > 3 && !B.foe.length && B.ready('q') && !B.pal.some(p => !p.dead && dist(p, b) < 700) && B.press('q', b); }
    },
    crow: {
      finish(B, m) { const { u, K } = B; return K.qKind !== 2 && m.hp < B.num('q') && gapOf(u, m) < (K.qLen || 550) - 10 && !hook(u).gun.special(u) && B.ready('q') && B.press('q', m); },
      hurts: { q: (u, d) => u.def.kit.qKind === 2 ? (d('q2') - u.ad * .4) * 3 : d('q') * 1.2, r: (u, d) => d('r') * 1.9 },
      fight(B) {
        const { u, t, K } = B, gun = hook(u).gun, left = gun.left(u), armed = gun.armed(u), last = gun.special(u), soon = armed && !last;
        /* the last bullet goes in when it will be what ends it */
        if (!armed && B.ready('r') && B.d < rangeTo(u, t) + 120 && (tough(t) < u.ad * 4 + B.num('r') * 2.4 || t.hp < t.max * .7 || B.near(t, 500).length > 1) && tough(t) > u.ad * 1.2) { if (B.press('r', t)) return true; }
        /* loaded: shoot, roll, shoot, roll, and it is next. Without it the roll is for an empty gun, or when they are on her */
        if (B.ready('e')) {
          const d = dist(u, t) || 1, s = B.A.side < 0 ? -1 : 1, keep = rangeTo(u, t) * .8, k = clamp((keep - B.d) / 260, -1, 1), x = (u.x - t.x) / d, y = (u.y - t.y) / d; let p = { x: u.x + (x * k - y * s * (1 - Math.abs(k) * .5)) * 300, y: u.y + (y * k + x * s * (1 - Math.abs(k) * .5)) * 300 };
          if (march(u, (p.x - u.x) / dist(u, p), (p.y - u.y) / dist(u, p), 250) < 200) p = { x: u.x + (x * k + y * s * (1 - Math.abs(k) * .5)) * 300, y: u.y + (y * k - x * s * (1 - Math.abs(k) * .5)) * 300 };
          if (w.again(u, 'e') > 0) { if (soon && (u.atk > .1 || u.crE < .16)) { if (B.press('e', p)) return true; } }
          else if (!(B.under(p) && !B.dive) && (soon && u.atk > .12 && left < gun.size(u) || !armed && (gun.loading(u) > .8 || left < 2 && u.atk > .15) || B.d < 200 && !ranged(t) && u.atk > .1)) { if (B.press('e', p)) return true; }
        }
        if (dist(u, t) < (K.wLen || 430) + 60 && B.shoot('w', t, { v: K.wFast || 2200, wait: .12, len: (K.wLen || 430) + 100, wide: K.wWide || 45, pass: dist(u, t) > (K.wLen || 430) - 60 && B.clear(t, 30, t) })) return true;
        /* her second Q: the pistol, when somebody is that close or about to be. What is left of it is then shot, by her normal attacks */
        if (K.qKind === 2) return !gun.pistol(u) && !last && B.ready('q') && B.d < K.qFar + (t.moving && (t.x - u.x) * t.fx + (t.y - u.y) * t.fy < 0 ? 60 : 10) && B.press('q');
        return !last && B.ready('q') && B.d < (K.qLen || 550) - 10 && (u.atk > .15 || gun.loading(u) > 0) && B.press('q', t);
      },
      poke(B) {
        const { u, t, K } = B; if (K.qKind === 2 || !B.ready('q')) return false;
        if (B.d < (K.qLen || 550) - 10) return B.press('q', t);
        /* off a minion: it jumps to the closest one, so one with the champion right behind it */
        const m = B.wave.find(q => gapOf(u, q) < K.qLen - 10 && gapOf(q, t) < (K.qJump || 450) * .5 && !B.wave.some(o => o !== q && dist(o, q) < dist(t, q)));
        return !!m && B.press('q', m);
      },
      flee(B) { const { u, t, K } = B; if (B.d < 380 && B.ready('w') && B.shoot('w', t, { v: 2200, wait: .12, len: (K.wLen || 430) + 40, wide: 45 })) return true; if (B.ready('e') && B.d < 600) return B.press('e', B.back(300));
        /* caught by somebody close: the pistol is the best answer left */
        return K.qKind === 2 && B.d < K.qFar && u.hurtT < 1 && !hook(u).gun.pistol(u) && B.ready('q') && B.press('q'); },
      farm(B, l) { const { u, K } = B;
        if (K.qKind === 2) return !B.foe.length && l.some(m => q1(m) && gapOf(u, m) < K.qFar + 20) && !hook(u).gun.pistol(u) && !hook(u).gun.special(u) && B.ready('q') && B.press('q');
        const weak = l.filter(m => gapOf(u, m) < (K.qLen || 550) - 10 && m.hp < B.num('q')); return K.qKind !== 2 && !B.foe.length && B.ready('q') && weak.length > 1 && B.press('q', weak[0]); }
    }
  };
  const K0 = u => u.def.kit || {};
  const q1 = m => m.kind === 'monster';

  /* everybody else: the ai line of their block in champs.js */
  function plain(B, all) {
    const { u, t, S } = B, d = B.d + u.r, low = t.hp / t.max, spec = CAST.LIST[u.key], ai = u.def.kit && u.def.kit.vKind === 2 && spec.ai2 ? { ...spec.ai, ...spec.ai2 } : spec.ai || {}, H = hook(u), hold = H.wait, at0 = { x: t.x, y: t.y, id: t.id };
    const c = (k, p) => { obey(u, { k, x: p.x, y: p.y, id: p.id }); return true; };
    for (const k of 'qwer') {
      if (!(w.again(u, k) > 0) || w.gap(u, k) > 0) continue;
      if (hold ? !hold(u, k, t) : some(.35)) { const [how, , v, wait] = ai[k] || []; return c(k, how === 'lead' && (H.leads || '').includes(k) ? B.ahead(t, v, wait) : at0); }
    }
    for (const k of ['r', ...Object.keys(ai).filter(q => q !== 'r')]) {
      if (!ai[k]) continue;
      const [how, range, v = 0, wait = 0, p = .8, when, foe = 0] = ai[k];
      if (!(u.rank[k] > 0) || u.cd[k] > 0 || w.again(u, k) > 0 || w.need(u, k) || thrift(u, k) || (hold && hold(u, k, t))) continue;
      if (!all && (k === 'r' || (how !== 'lead' && how !== 'ally'))) continue; // from afar only what can be thrown
      const far = typeof range === 'string' ? u.def.kit[range] : range, chance = p * S.press;
      if (how === 'ally') {
        const pal = w.champs.filter(q => q !== u && q.team === u.team && !q.dead && dist(u, q) - q.r < far).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (!pal || (when === 'hurt' && pal.hp > pal.max * .85)) { if (d > foe || !some(chance)) continue; return c(k, v ? B.ahead(t, v, wait) : at0); }
        if (!some(chance)) continue;
        return c(k, v ? B.ahead(pal, v, wait) : { x: pal.x, y: pal.y, id: pal.id });
      }
      if (d > far || (when === 'low' && low > .6) || (when === 'hurt' && u.hurtT > 1) || !some(chance)) continue;
      return c(k, how === 'lead' ? B.ahead(t, v, wait) : how === 'away' ? away(u, t, dist(u, t) || 1) : at0);
    }
    return false;
  }
  /* a charge that is held (charged in a champion's block): aimed at them until it says let go. null: nothing is held */
  function charge(B) {
    const { u, t } = B, H = hook(u).charged;
    if (!H) return null;
    for (const k of 'qwer') {
      if (!(w.again(u, k) > 0)) continue;
      const p = t || B.A.t, on = p && !p.dead && foes(u, p) && w.sees(u.team, p) ? p : null, let1 = on ? H(u, k, on) : B.A.run ? true : false;
      if (let1 == null) continue;
      const aim = B.A.run ? B.back(300) : on ? B.ahead(on, 2000, .05, .3) : null;
      if (B.A.run ? u.ikQ > .5 : let1) { if (aim) { obey(u, { k, x: aim.x, y: aim.y }); return true; } }
      if (aim) obey(u, { k: 'aim', x: aim.x, y: aim.y });
      return false;
    }
    return null;
  }
  const press = (B, how) => { const P = PLAY[B.u.key]; if (!P) return how === 'farm' || how === 'heal' ? false : plain(B, how !== 'poke'); return P[how] ? P[how](B) : false; };

  /* ---------- summoner spells ---------- */
  function summon(B) {
    const { u, t, S, A } = B;
    if (!S.spells || !t) return false;
    const key = s => { const k = u.spells.d === s ? 'd' : u.spells.f === s ? 'f' : null; return k && !(u.cd[k] > 0) ? k : null; }, hp = u.hp / u.max, hit = u.hurtT < .8;
    let k;
    const say = (k, p = u) => { obey(u, { k, x: p.x, y: p.y, id: p.id }); return true; };
    if (hp < .32 && hit && B.foe.some(c => gapOf(u, c) < 650)) {
      if ((k = key('barrier'))) return say(k);
      if ((k = key('heal'))) return say(k);
    }
    if (B.pal.some(p => p.hp < p.max * .25 && p.hurtT < .8 && dist(p, u) < 800) && (k = key('heal'))) return say(k);
    if (A.run) {
      if (B.d < 600 && (k = key('rush'))) return say(k);
      if (B.d < 450 && (k = key('exhaust'))) return say(k, t);
      if (S.spells > 1 && hit && hp < .25 && hp > .06 && B.d < 420 && (k = key('blink'))) { const p = B.back(400); return say(k, p); }
      return false;
    }
    if (!B.go) return false;
    if (B.d < 560 && tough(t) < might(u) * .9 + 120 && t.hp > u.ad * 1.5 && (k = key('ignite'))) return say(k, t);
    if (B.d < 600 && B.edge > .5 && B.edge < 1.8 && (hit || B.pal.some(p => p.hurtT < .8)) && (k = key('exhaust'))) { const c = B.foe.filter(q => gapOf(u, q) < 600).sort((a, b) => dps(b) - dps(a))[0]; return say(k, c || t); }
    if (B.kill && B.d > rangeTo(u, t) + 130 && (k = key('rush'))) return say(k);
    if (S.spells > 1 && B.kill && B.edge > .8 && tough(t) < u.ad * 2.2 + burst(u) * .5 && B.d > rangeTo(u, t) + 160 && B.d < rangeTo(u, t) + 420 && (!B.under(t, B.towers) || B.dive) && (k = key('blink'))) { const d = dist(u, t), m = Math.min(400, B.d - rangeTo(u, t) + 60); return say(k, { x: u.x + (t.x - u.x) / d * m, y: u.y + (t.y - u.y) / d * m }); }
    return false;
  }

  /* the trinket: somebody they just saw went into smoke close by. Beginners keep forgetting they have one */
  function scout({ u, S }, P) {
    if (u.cd.t > 0 || !some(S.press * .6)) return;
    for (const c of w.champs) {
      const s = P.seen.get(c), ago = s ? w.t - s.t : 9;
      if (!foes(u, c) || c.dead || c.dummy || ago < .4 || ago > 3 || dist(u, s) > w.num.TRINKET.range + 150) continue;
      const spot = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: s.x + i * 160, y: s.y + j * 160 })).find(p => w.bushAt(p.x, p.y) && !w.lit(u.team, p.x, p.y));
      if (spot) return void obey(u, { k: 't', ...spot });
    }
  }

  /* ---------- attack and walk in turns ---------- */
  function dance(B) {
    const { u, t, A, S } = B, far = rangeTo(u, t), inside = B.d <= far;
    if (!inside) { if (B.under(t) && !B.dive) return false; if (!B.go) return false; if (ranged(u) && hook(u).late) return hitIt(u, t); return u.ikQ > 0 ? walk(B, t) : hitIt(u, t); }
    if (u.atk <= .04) return hitIt(u, t);
    if (!(A.danceT > w.t)) { A.danceT = w.t + .3; A.dance = some(S.kite); }
    if (!A.dance) return hitIt(u, t);
    const d = dist(u, t) || 1, x = (u.x - t.x) / d, y = (u.y - t.y) / d;
    if (!ranged(u)) { /* stays on them while they walk */ if (t.moving && B.d > 20) return walk(B, { x: t.x + t.fx * 90 + x * (u.r + t.r), y: t.y + t.fy * 90 + y * (u.r + t.r) }, 30); return hitIt(u, t); }
    let keep = Math.max(far - 35, 120), threat = reachFrom(t), want = B.kill && t.moving && (t.fx * -x + t.fy * -y) > .3 ? keep - 120 : threat < far - 60 || B.edge < 1.2 ? keep : Math.min(keep, far * .8);
    /* no block in PLAY: closer for a ready ability that does not reach as far as their attack */
    if (!PLAY[u.key]) { const ai = CAST.LIST[u.key].ai || {}; for (const k in ai) { const r = typeof ai[k][1] === 'string' ? K0(u)[ai[k][1]] : ai[k][1]; if (ai[k][0] !== 'away' && ai[k][0] !== 'ally' && ready(u, k) && r - u.r - 25 < want) want = Math.max(60, r - u.r - 25); } }
    const step = Math.min(160, speed(u) * u.atk * .9);
    if (step < 12) return hitIt(u, t);
    const k = clamp((want - B.d) / 60, -1, 1), s = A.side < 0 ? -1 : 1, q = 1 - Math.abs(k) * .75;
    return walk(B, { x: u.x + (x * k - y * s * q) * step, y: u.y + (y * k + x * s * q) * step }, 20) || hitIt(u, t);
  }
  /* how far somebody is dangerous */
  const reachFrom = t => ranged(t) ? t.range + 60 : up(t, 'q', 1) || up(t, 'e', 1) || up(t, 'w', 1) ? 430 : 250;

  /* ---------- farming ---------- */
  /* how much health a minion has left in s seconds, from who is hitting it */
  function later(B, m, s) {
    let hp = m.hp;
    for (const q of B.mine) if (q.tgt === m && gapOf(q, m) < q.range + 30) { const every = 1 / q.as, next = q.wind ? q.wind.d - q.wind.t + (q.k.shot ? dist(q, m) / q.k.shot : 0) : q.atk + .28 * every + (q.k.shot ? dist(q, m) / q.k.shot : 0); if (next <= s) hp -= q.ad * (1 + Math.floor((s - next) / every)); }
    for (const a of w.shots) if (a.f === m && a.by !== B.u) hp -= a.by.kind === 'building' ? a.n || 0 : (a.n || 0);
    return hp;
  }
  function farm(B, shy) {
    const { u, S, A } = B, max = rangeTo(u, u) + (ranged(u) ? 160 : 330), v = u.def.shot || 0;
    const danger = B.foe.filter(c => !(B.edge > 1.2)), ok = m => !B.under(stand(m)) && !(shy && danger.some(c => dist(stand(m), c) < reachFrom(c) + c.r + 20));
    /* where he would stand to hit it */
    const stand = m => { const d = dist(u, m) || 1, k = Math.max(0, d - u.range - u.r - m.r); return { x: u.x + (m.x - u.x) / d * k, y: u.y + (m.y - u.y) / d * k }; };
    const l = B.wave.filter(m => gapOf(u, m) < max);
    if (!l.length) return false;
    const hit = m => u.ad * 100 / (100 + Math.max(0, m.armor || 0)), mine = B.mine.length, who = B.pal.some(p => dist(p, u) < 900 && !PLAY[p.key]?.support);
    /* a supporter leaves the last hits to a friend who is there */
    const leave = PLAY[u.key]?.support && who;
    if (S.last < .6 && some(.3)) return false;
    let last = null, soon = null, ls = 1e9, ss = 1e9;
    if (!leave) for (const m of l) {
      const wind = u.def.wind / rate(u), walkT = Math.max(0, gapOf(u, m) - u.range) / speed(u), s = Math.max(u.atk, walkT) + wind + (v ? Math.min(dist(u, m), u.range + u.r) / v : 0), hp = later(B, m, s);
      if (hp <= 0) { /* an attack comes too late for this one: an ability may not */ if (S.last >= 1 && PLAY[u.key]?.finish && !shy && later(B, m, .22) > 0 && ok(m) && PLAY[u.key].finish(B, m)) return true; continue; }
      if (hp <= hit(m) * (S.last < .6 ? rr(.8, 1.9) : S.last < 1 ? rr(.85, 1.2) : .98)) { const c = s - (m.k.gold || 0) / 90; if (c < ls && ok(m)) { ls = c; last = m; } }
      else if (ok(m)) { /* the next one that can be taken: nothing else is hit in the meantime */ const n = later(B, m, s + 1 / rate(u) + .25); if (n <= hit(m) && n < ss) { ss = n; soon = m; } }
    }
    if (last) { if (u.atk > .25 && gapOf(u, last) <= u.range) { if (u.moving) obey(u, { k: 'stop' }); return true; } return hitIt(u, last); }
    /* push when nobody is there to stop it, when the wave is theirs, or after the first few minutes. Else only the last hits, like in a lane */
    const home = B.near1 && l.some(m => dist(m, B.near1) < 1200), push = home || !B.foe.length || w.t > 240 || l.length > mine + 1 || B.edge > 1.35 || S.last < .6;
    if (push && PLAY[u.key]?.farm && !shy && PLAY[u.key].farm(B, l)) return true;
    if (soon && S.last > .6) { const d = gapOf(u, soon) - u.range + 25; if (d > 0) return walk(B, stand(soon), 25) || true; if (!u.moving || d > -60) { if (u.moving) obey(u, { k: 'stop' }); return true; } return false; }
    if (push && u.atk <= .05 && !(leave && mine)) {
      const m = l.filter(q => ok(q) && later(B, q, .6) > hit(q) * (mine ? 1.9 : 0)).sort((a, b) => gapOf(u, a) - gapOf(u, b) + (a.hp - b.hp) * .3)[0] || (S.last < .6 && l.filter(ok)[0]);
      if (m && gapOf(u, m) < max) return hitIt(u, m);
    }
    /* with the minions that go down next, not behind them: whoever fights up close has to be there when it happens */
    if (!ranged(u) && !leave && !shy && S.last > .6) { const m = l.filter(ok).sort((a, b) => a.hp - b.hp + (gapOf(u, a) - gapOf(u, b)) * .25)[0]; if (m && m.hp < m.max * .8) { const p = stand(m); return dist(u, p) > 30 ? walk(B, p, 30) || true : true; } }
    return false;
  }
  /* a camp beside the lane while there is nothing to do in it */
  function jungle(B) {
    const { u, A, S } = B;
    let c = A.camp;
    const fine = c => c && c.up && c.alive.length && c.def.of[0] !== 'dragon' && c.def.of[0] !== 'baron';
    if (!fine(c) || u.hp < u.max * .38 || B.foe.some(f => dist(f, u) < 900)) c = A.camp = null;
    if (!c) {
      if (!CAMPS.on || !S.camps || !(w.t - A.pushT < CAMPS.soon) || (teams[u.team].adv > 1 && w.t > 420) || PLAY[u.key]?.support || w.t < A.campT || u.hp < u.max * .6 || u.level < 3 || B.foe.length || B.wave.length > 2) return false;
      const good = dps(u) * 1.15 + burst(u) / 9;
      const pad = w.map['pad' + u.team], home = w.camps.slice().sort((a, b) => dist(a, pad) - dist(b, pad))[0];
      c = w.camps.filter(c => c !== home && fine(c) && c.known[u.team] !== false && dist(c, u) < CAMPS.reach && !w.champs.some(q => q.team === u.team && q !== u && (q.ai?.camp === c || (!q.dead && dist(q, c) < 500)))).filter(c => { const hp = c.alive.reduce((n, m) => n + m.hp, 0) * 1.22, hurt = c.alive.reduce((n, m) => n + m.ad * m.as, 0) * 100 / (100 + u.armor); return hp / good * hurt * .75 < u.hp * .6 && hp / good < 32; }).sort((a, b) => dist(a, u) - dist(b, u))[0];
      A.campT = w.t + 4;
      if (!c) return false;
      A.camp = c; A.calmT = w.t + 25; A.campT = w.t + CAMPS.rest;
    }
    const m = c.alive.slice().sort((a, b) => dist(u, a) - dist(u, b) + (a.hp - b.hp) * .3)[0];
    if (dist(u, c) > 700 || !w.sees(u.team, m)) return walk(B, c) || true;
    if (c.calm > 0) { if (w.t > A.calmT) A.camp = null; return true; }
    A.calmT = w.t + 8;
    if (c.foe && PLAY[u.key]?.farm && PLAY[u.key].farm({ ...B, foe: [], best: l => ({ x: m.x, y: m.y, n: 9, id: m.id }) }, c.alive)) return true;
    return hitIt(u, m);
  }
  function boss(B, c) {
    const { u, A } = B, here = w.champs.filter(q => q.team === u.team && !q.dead && dist(q, c) < 900).length, m = c.alive[0];
    if (!m) return false;
    if (dist(u, c) > 750) return go(u, w.free(c.x + (u.x - c.x) / dist(u, c) * 480, c.y + (u.y - c.y) / dist(u, c) * 480), 200);
    if (!c.foe && here < 2) { /* waiting for the others, but not for long */ if (!(A.bossT > w.t - 30)) A.bossT = w.t; if (w.t - A.bossT > 10) { const P = teams[u.team]; P.plan = null; P.rest = w.t + 40; } return true; }
    A.bossT = 0;
    if (u.hp < u.max * .3) return go(u, away(u, c, 500));
    if (c.calm > 0 || !w.sees(u.team, m)) return true;
    if (c.foe && PLAY[u.key]?.farm && PLAY[u.key].farm({ ...B, foe: [], best: () => ({ x: m.x, y: m.y, n: 9, id: m.id }) }, c.alive)) return true;
    return hitIt(u, m);
  }

  /* ---------- where to stand with the wave ---------- */
  function front(B) {
    let f = null, b = -1;
    for (const m of B.lane) { const k = m.i * 1e5 - dist(m, m.pts[Math.min(m.i, m.pts.length - 1)]); if (k > b) { b = k; f = m; } }
    return f;
  }
  /* the bot arena: nobody in sight. To where they were last seen, then through every bush, then to their side, and round again */
  function hunt(B, P) {
    const { u, A } = B, foe = w.champs.filter(c => foes(u, c) && !c.dead && !c.dummy);
    if (!foe.length) return false;
    A.why = 'hunt';
    const l = foe.map(c => P.seen.get(c)).filter(s => s && w.t - s.t < 6).sort((a, b) => b.t - a.t)[0];
    if (!A.hunt || !A.hunt.length || (l && l.t > A.huntT)) {
      const from = l || u, bush = w.map.brush.map(p => ({ x: p.reduce((n, v) => n + v.x, 0) / p.length, y: p.reduce((n, v) => n + v.y, 0) / p.length })).sort((a, b) => dist(a, from) - dist(b, from));
      A.huntT = w.t;
      A.hunt = [...(l ? [l] : []), ...bush, w.map['pad' + (1 - u.team)]];
    }
    if (dist(u, A.hunt[0]) < 90) A.hunt.shift();
    return A.hunt.length ? go(u, A.hunt[0], 60) : true;
  }
  function hover(B, shy) {
    const { u, A } = B, f = front(B), pad = w.map['pad' + u.team], path = w.map.paths[u.lane] || w.map.paths[0];
    if (!(A.sideT > w.t)) { A.sideT = w.t + rr(.9, 2.4); A.side = rr(-150, 150); }
    let g, dx, dy;
    if (f) {
      const a = f.pts[Math.max(0, f.i - 1)], b = f.pts[Math.min(f.i, f.pts.length - 1)], l = dist(a, b) || 1;
      dx = (b.x - a.x) / l; dy = (b.y - a.y) / l;
      const back = ranged(u) ? u.range * .55 : shy ? 260 : 120, sup = PLAY[u.key]?.support ? 120 : 0;
      g = { x: f.x - dx * (back + sup) - dy * A.side, y: f.y - dy * (back + sup) + dx * A.side };
    } else {
      const own = w.units.filter(q => q.kind === 'building' && q.team === u.team && !q.gone && q.lane === u.lane && !q.guard).sort((a, c) => c.out - a.out)[0], at = own || (u.team ? path.pts[path.pts.length - 1] : path.pts[0]), l = dist(at, pad) || 1;
      dx = (at.x - pad.x) / l; dy = (at.y - pad.y) / l;
      g = { x: at.x - dx * 150 - dy * A.side * .7, y: at.y - dy * 150 + dx * A.side * .7 };
    }
    /* out of reach of whoever is stronger */
    if (B.S.lead > .5) for (const c of B.foe) { const R = (shy ? reachFrom(c) : Math.min(reachFrom(c), 330)) + c.r + u.r + 50; if ((shy || B.edge < .85) && dist(g, c) < R) { const l = dist(pad, c) || 1; g = { x: c.x + (pad.x - c.x) / l * R, y: c.y + (pad.y - c.y) / l * R }; g.x -= dy * A.side; g.y += dx * A.side; } }
    if (dist(u, g) > 70) walk(B, g, 70);
    return true;
  }

  /* ---------- what bots buy: plan in champs.js ---------- */
  /* the other team deals mostly magic damage, going by who is in it */
  const partsOf = i => [].concat(i.from || []), PARTS = new Set(Object.values(ITEMS).flatMap(partsOf));
  const facesMagic = u => {
    const them = w.champs.filter(q => q.team !== u.team && !q.dummy);
    return them.filter(q => q.def.magic).length * 2 > them.length;
  };
  /* the first item of the plan they do not have yet. Of a pair, either one counts as having it */
  const wants = u => {
    const next = (CAST.LIST[u.key].plan || []).find(i => ![].concat(i).some(k => u.items.includes(k)));
    return Array.isArray(next) ? next[facesMagic(u) ? 1 : 0] : next;
  };
  /* what they started with and potions, which make room for something better */
  const spare = u => u.items.findIndex(k => !PARTS.has(k) && (ITEMS[k].stack || ITEMS[k].tier === 1));
  /* the item itself if the gold is enough, or else the biggest part of it that is missing. has: parts that are already put to use */
  const nextBuy = (u, k, has = u.items.slice()) => {
    const q = w.deal(u, k);
    if (u.gold >= q.cost && (!q.why || (u.items.length >= 6 && !q.own && !q.pair && spare(u) >= 0))) return k;
    for (const p of partsOf(ITEMS[k])) {
      const n = has.indexOf(p);
      if (n >= 0) {
        has.splice(n, 1);
        continue;
      }
      const got = nextBuy(u, p, has);
      if (got) return got;
    }
    return null;
  };
  function shop(u) {
    const get = k => {
      if (w.deal(u, k).why && spare(u) >= 0) obey(u, { k: 'sell', slot: spare(u) });
      const q = w.deal(u, k);
      if (q.why || u.gold < q.cost) return false;
      take(u, k, q);
      return true;
    };
    const first = wants(u);
    if (!first) return;
    /* the start of a match: one of the three items to start with */
    const magic = u.def.magic;
    if (!u.items.length && u.level < 3 && u.gold < ITEMS[first].cost / 2) get(magic ? 'aphpreg' : 'adhpls');
    for (let goal, k; (goal = wants(u)) && (k = nextBuy(u, goal)); ) if (!get(k)) break;
    /* what is left goes into potions, until they have something better than parts */
    if (!u.items.some(k => ITEMS[k].tier > 1) && u.items.length < 5) {
      for (const k of ['hppot', magic ? 'manapot' : 'hppot']) if (w.count(u, k) < (magic ? 1 : 2) && u.gold >= ITEMS[k].cost) get(k);
    }
  }
  /* the gold worth going home for: enough for a good piece of the next item, or for the rest of it */
  const price = u => { const k = wants(u); return k && nextBuy(u, k) ? Math.max(600, Math.min(1200, w.deal(u, k).cost)) : 1e9; };
  /* when a bot uses an active or a potion. t: the closest enemy champion they see, d: how far, hp: their share of health. True means now, a spot means there */
  const PRESS = {
    sip: (u, x, t, d, hp) => hp < .65 && !(u.potH > 0) && !u.atPad,
    gulp: u => u.mana < u.manaMax * .5 && !(u.potM > 0) && !u.atPad,
    whirl: (u, x, t, d, hp) => d < x.reach && hp < .85,
    venom: (u, x, t, d) => d < u.range + 250,
    blight: (u, x, t, d) => d < 650,
    sprint: (u, x, t, d, hp) => d < 900 && (hp < .3 || (d > u.range + 100 && t.hp < t.max * .5)),
    longshot: (u, x, t, d) => d < u.range + x.more + t.r,
    statue: (u, x, t, d, hp) => hp < .25 && d < 700 && u.hurtT < 1 && !u.leap,
    unshackle: (u, x, t, d) => d < 1000 && (u.stun > .4 || !!u.charm),
    gust: (u, x, t, d) => d < 900,
    font: (u, x) => w.champs.filter(q => q.team === u.team && !q.dead && q.hp < q.max * .5 && q.hurtT < 3 && dist(q, u) < x.reach).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
  };
  w.presses = Object.keys(PRESS);
  function gear(u, t) {
    if (u.recall > 0 || u.port) return;
    for (let n = 0; n < u.items.length; n++) {
      const i = ITEMS[u.items[n]];
      const x = Object.keys(PRESS).find(q => i[q]);
      if (!x || u.icd[u.items[n]] > 0 || (!t && x !== 'sip' && x !== 'gulp' && x !== 'font')) continue;
      const at = PRESS[x](u, i[x], t, t ? dist(u, t) : Infinity, u.hp / u.max);
      if (at) return obey(u, { k: 'use', slot: n, x: at.x ?? u.x, y: at.y ?? u.y });
    }
  }
  /* too little mana for any of their basic abilities: home for more */
  const dry = u => u.mana < u.manaMax * .5 && 'qwe'.split('').every(k => !u.rank[k] || !w.cost(u, k) || w.short(u, k));
  function learn(u) {
    while (u.pts > 0) {
      const k = w.advise(u); // the same order the bar suggests to players (LEARN in champs.js)
      if (!k) return;
      u.pts--; u.rank[k]++;
    }
  }

  /* ---------- home ---------- */
  /* they fall to what can be used right now, and can be reached */
  const finish = B => { const { u, t } = B, now = u.ad * 1.3 + 'qwer'.split('').reduce((n, k) => n + (ready(u, k) ? hits(u, k) * .6 : 0), 0); return !!t && !(t.inv > 0) && tough(t) < now && B.d < rangeTo(u, t) + 60 && (!B.under(t, B.towers) || u.hp > 400); };
  function run(B) {
    const { u, A, t, S } = B, pad = w.map['pad' + u.team];
    if (u.recall > 0) { if (!t || B.d > 1100) return true; }
    if (charge(B) === true) return true;
    if (t && B.d < 750) { if (summon(B)) return true; if (press(B, 'flee')) return true; /* nowhere to go, and one more hit ends it */ if (u.atk <= .05 && B.d < rangeTo(u, t) && !B.under(u, B.towers)) {
        /* one more hit ends it, or they are faster and hitting already: then it is better to hit back on the way */
        const caught = u.hurtT < 1 && B.d < rangeTo(t, u) + 60 && speed(t) >= speed(u) * .97 && dist(u, pad) > 1200;
        if (B.kill || caught || u.crP > 0 && B.d < K0(u).qFar || (ranged(u) && B.d > rangeTo(t, u) + 90)) return hitIt(u, t);
      } }
    if (A.home && !u.atPad && u.hurtT > 2.5 && !B.foe.some(c => gapOf(u, c) < 1250) && !B.wave.some(m => m.tgt === u || gapOf(u, m) < m.range + 150) && !B.under(u, B.towers)) { obey(u, { k: 'recall' }); return true; }
    const b = B.under(u, B.towers);
    return go(u, b && dist(u, b) < reachOf(b, u) ? { x: away(u, b, 300).x * .6 + pad.x * .4, y: away(u, b, 300).y * .6 + pad.y * .4 } : pad, 200);
  }

  /* where somebody stands to hit b */
  const stop = (u, b) => { const d = dist(u, b) || 1, k = Math.max(0, d - u.range - u.r - b.r + 10) / d; return { x: u.x + (b.x - u.x) * k, y: u.y + (b.y - u.y) * k }; };
  /* nobody stands like a statue while they wait for something: a few small steps now and then, like a player */
  function think(u) {
    look(u);
    const A = u.ai;
    /* caught on a corner: a step to somewhere else, then on */
    if (A && u.order && u.order.k === 'move' && u.moving && !busy(u) && !(u.stun > 0) && !(u.root > 0) && !(u.up > 0)) {
      if (!A.spot || dist(A.spot, u) > 12) A.spot = { x: u.x, y: u.y, t: w.t };
      else if (w.t - A.spot.t > 1) { const a = rr(0, 6.283), q = w.free(u.x + Math.cos(a) * 170, u.y + Math.sin(a) * 170); A.spot = null; A.step = { x: q.x, y: q.y, at: w.t, till: w.t + .5, go: 1 }; obey(u, { k: 'move', x: q.x, y: q.y }); return; }
    } else if (A) A.spot = null;
    if (!A || u.moving || u.order || u.wind || u.dead || u.atPad || busy(u) || u.stun > 0 || u.up > 0 || u.root > 0 || u.recall > 0 || u.port || u.swing || A.why === 'dodge' || (A.step && A.step.go)) { if (A) A.idle = w.t + rr(.8, 2.2); return; }
    if (w.t < (A.idle || 0)) return;
    A.idle = w.t + rr(.8, 2.2);
    const a = rr(0, 6.283), q = { x: u.x + Math.cos(a) * 65, y: u.y + Math.sin(a) * 65 };
    if (w.nav.walkable(q.x, q.y) && !w.units.some(b => b.kind === 'building' && b.team !== u.team && !b.gone && b.range && dist(q, b) < reachOf(b, u)) && !w.zones.some(z => bad(u, z) && inZone(q, z, 30))) obey(u, { k: 'move', x: q.x, y: q.y });
  }
  function look(u) {
    const S = skillOf(u), A = (u.ai ||= { saw: new WeakSet(), peek: 0, side: rr(-150, 150), campT: 0 });
    if (u.dead) { A.step = A.camp = A.t = null; A.run = A.home = A.go = false; return; }
    if ((S.dodge || A.step) && dodge(u, A, S)) { A.why = 'dodge'; return; }
    if (A.why === 'dodge') A.why = 'after';
    if ((u.wait -= T) > 0) return;
    u.wait = rr(...S.look);
    /* an attack that is about to be ready is not slept through */
    if (A.go && S.kite > .5 && u.atk > 0) u.wait = Math.min(u.wait, Math.max(.05, u.atk));
    if (lampFor(u)) return;
    if (u.pts > 0) learn(u);
    if (u.home) shop(u);
    if (u.items.length) gear(u, w.champs.filter(c => foes(u, c) && !(c.inv > 0) && w.sees(u.team, c) && dist(u, c) < 1700).sort((a, b) => dist(u, a) - dist(u, b))[0]);
    /* a swing that can still be aimed follows them */
    if (u.swing && (u.dash || u.cast) && A.t && S.lead > .5 && !A.t.dead && w.sees(u.team, A.t)) obey(u, { k: 'aim', x: A.t.x, y: A.t.y });
    if (busy(u) || u.stun > 0 || u.up > 0 || u.charm || u.wind || u.port) return;
    const P = team(u.team), hp = u.hp / u.max;
    u.lane = P.lane.get(u) ?? u.lane;
    /* healing at home, unless somebody is there */
    const siege = u.atPad && w.champs.some(c => foes(u, c) && dist(c, u) < 1000 && w.sees(u.team, c));
    if (u.atPad && (hp < .9 || u.mana < u.manaMax * .9) && !w.map.arena && !siege) { A.why = 'base'; A.run = A.home = false; A.go = false; return; }
    /* before the first minions nobody needs to be out there yet. They leave one after the other, and reach their tower about when the minions come out */
    if (!w.wave && w.opt.waves && u.atPad !== false && !siege && !w.map.arena && !w.map.duel && w.t < rules.firstWave - (A.out ||= rr(11, 17))) { A.why = 'start'; A.go = false; return; }
    const B = scan(u, A, S);
    hands(B);
    choose(B);
    const { t } = B;

    /* run: low, or about to be. Not if it can be won first */
    /* the last stand: with the nexus open there is nowhere to run to */
    const nx = w.units.find(b => b.kind === 'building' && b.type === 'nexus' && b.team === u.team), last1 = t && nx && w.open(nx) && dist(t, nx) < 1300;
    if (last1 && B.edge > .3 && hp > .12) B.go = true;
    const risk = !last1 && t && B.edge < .55 && hp < .5 && B.d < 700;
    /* in the bot arena there is no home and nothing else to do: they fight */
    const ring = w.map.duel;
    if (ring && t && (B.edge > .3 || B.d < 450)) B.go = true;
    if (!t) scout(B, P);
    if (ring && !t && hunt(B, P)) return;
    if (ring) A.run = A.home = false;
    else {
    /* Low is no reason to leave by itself. Two kinds of running: out of a fight that is being lost, which ends as soon as nobody is after them, and
       home, only when one more fight would be the last. Neither while the other one goes down first */
    const wins = t && (B.edge > 2 || finish(B)), soonOver = S.team && B.wave.length + B.mine.length > 0 && !t && B.towers.some(b => b.hp < b.max * .2 && gapOf(u, b) < u.range + 200 && !B.hot.includes(b));
    if (A.home ? hp > .6 || (wins && B.d < rangeTo(u, t) + 150) : false) A.home = false;
    if (!A.home && hp < (last1 ? .12 : risk || B.foe.length > 1 ? S.run + .14 : S.run) && !wins && !soonOver && !(w.map.arena && !t)) A.home = true;
    if (risk && !wins) A.runT = w.t + 3;
    const lost = (A.runT || 0) > w.t && !wins;
    A.run = A.home || lost;
    if (A.run) { A.go = false; A.camp = null; A.why = A.home ? 'run' : 'back off'; return void run(B); }
    }
    if (u.recall > 0) { if (!t || B.d > 1000) return; }

    /* the towers that still stand over an open nexus come first. Together and with few enemies left they are taken without waiting for a wave */
    const end = S.team && P.end, over = end && B.towers.find(b => w.open(b) && dist(b, end) < b.range + b.r + u.range + 100);
    const with1 = over ? B.pal.filter(p => dist(p, over) < 1300 && p.hp > p.max * .45).length : 0, rush = over && hp > .45 && with1 > (P.adv > 0 ? 0 : 1) && !(t && B.edge < 1);
    if (rush) { A.go = false; A.why = 'end'; A.camp = null; return void hitIt(u, over); }
    /* past a tower on the way that does not reach the nexus: a few hits are worth it */
    const pass = end && !over && hp > .6 && dist(u, end) < 3000 && !(t && B.edge < .8);
    if (pass && B.towers.length) { A.go = false; A.why = 'end'; A.camp = null; return void (gapOf(u, end) < u.range + 60 ? hitIt(u, end) : go(u, stop(u, end), 60)); }
    /* out from under a tower */
    const hot = B.towers.find(b => dist(u, b) < reachOf(b, u) && (b.tgt === u || B.hot.includes(b)));
    if (hot && !(B.dive && u.hp > hot.ad * 2.6)) {
      const pad = w.map['pad' + u.team], d = dist(u, pad) || 1, q = away(u, hot, 320);
      A.go = false; A.why = 'tower';
      if (t && B.d < 350 && hp < .5 && press(B, 'flee')) return;
      return void go(u, { x: q.x + (pad.x - u.x) / d * 160, y: q.y + (pad.y - u.y) / d * 160 });
    }

    const held = charge(B);
    if (held != null) u.wait = Math.min(u.wait, .05); // letting go is a matter of moments
    A.why = 'charge';
    if (held) return;
    const under = !!B.under(u, B.towers) && !B.dive; // hitting a champion here makes the tower turn
    let shy = false;
    A.go = false;
    if (t) {
      if (B.go && !under) {
        A.go = true; A.camp = null; A.why = 'fight';
        if (held == null) { if (summon(B)) return; if (press(B, 'fight')) return; }
        if (dance(B)) return;
      } else {
        shy = B.edge < (u.hp > u.max * .6 ? .6 : u.hp > u.max * .45 ? .85 : 1.3); A.why = 'poke';
        if (!under && held == null) {
          if (B.edge > .4 && B.d < 1100 && press(B, 'poke')) return;
          /* a free hit in passing */
          if (ranged(u) && u.atk <= .05 && B.d <= rangeTo(u, t) && B.edge > .65 && B.wave.filter(m => dist(m, u) < 450).length < 4) return void hitIt(u, t);
        }
        if (shy && B.edge < .45 && B.d < reachFrom(t) + 80) { A.why = 'keep away'; const pad = w.map['pad' + u.team], d = dist(u, pad) || 1, q = away(u, t, 200); return void walk(B, { x: q.x + (pad.x - u.x) / d * 200, y: q.y + (pad.y - u.y) / d * 200 }); }
      }
    }
    A.why = 'heal';
    if (PLAY[u.key]?.heal && PLAY[u.key].heal(B)) return;

    A.why = 'boss';
    if (S.team && P.plan && P.plan.k === 'boss' && P.plan.c.up && !(t && B.edge < .8)) { if (boss(B, P.plan.c)) return; }
    A.why = 'guard';
    if (S.team && P.guard && P.guard.who.has(u) && dist(u, P.guard.b) > 700) { A.camp = null; if (P.guard.home && !t && u.hurtT > 2 && dist(u, P.guard.b) > 3200 && u.recall <= 0) { obey(u, { k: 'recall' }); return; } const b = P.guard.b, pad = w.map['pad' + u.team], d = dist(b, pad) || 1; return void go(u, w.free(b.x + (pad.x - b.x) / d * 220, b.y + (pad.y - b.y) / d * 220), 150); }

    if (S.team && P.end && !(t && B.edge < .7 && B.d < 900)) {
      const b = P.end;
      A.why = 'end'; A.camp = null;
      if (over && B.cover(over) > 1 && over.tgt !== u) return void hitIt(u, over);
      if (gapOf(u, b) < 700) { if (!B.under(stop(u, b))) return void hitIt(u, b); } // a tower still stands over it: with the wave, below
      else if (dist(u, b) > 1500 || !B.hot.length) return void walk(B, b, 150);
    }
    A.why = 'coin';
    /* only coins they can still reach */
    const step = w.circle(u) - 15, coin = w.coins.find(c => c.own === u && dist(c, u) < step + speed(u) * (c.fly - c.t));
    if (coin && !B.under(coin) && !(t && (B.edge < .5 || B.d < 260 && !B.kill && shy)) && (A.coin === coin || some(S.last))) { A.coin = coin; if (dist(coin, u) > step) return void go(u, coin, 20); if (coin.fly - coin.t < .35) return; }

    /* shopping: enough for the next thing, and the wave is not wasted */
    A.why = 'home';
    if (!t && !u.home && u.hurtT > 4 && !A.camp && !w.map.arena && dry(u)) { A.why = 'mana'; obey(u, { k: 'recall' }); return; }
    if (!t && !u.home && u.hurtT > 4 && !A.camp && u.gold >= price(u) && (B.wave.length < 2 || u.gold > price(u) + 900)) { obey(u, { k: 'recall' }); return; }
    if (!t && !u.home && u.hurtT > 4 && hp < .3 && !B.wave.length && S.team) { obey(u, { k: 'recall' }); return; }

    /* a wave was here and is gone, and ours walks on */
    if (B.wave.length > 1) A.waveT = w.t;
    else if (!B.wave.length && w.t - A.waveT < 4 && B.mine.some(m => m.kind === 'minion')) { A.pushT = w.t; A.waveT = -99; }
    A.why = 'camp';
    if (A.camp && jungle(B)) return;
    A.why = 'farm';
    if (farm(B, shy)) return;
    A.why = 'siege';
    const b = w.units.find(q => q.kind === 'building' && foes(u, q) && w.open(q) && dist(q, u) < 1200);
    if (b && (!b.range || !w.opt.towers || (!B.hot.includes(b) && b.tgt !== u)) && (!b.range || B.cover(b) > 1) && !(t && B.edge < 1.1 && B.d < 800)) { if (!B.wave.some(m => gapOf(u, m) < 350) || B.cover(b) > 3 || !b.range) if (u.key === 'crow' && K0(u).qKind === 2 && !t && !(u.crP > 0) && u.order && u.order.t === b && gapOf(u, b) < u.range + 40 && B.ready('q') && B.cover(b) > 2) { B.press('q'); return; } return void hitIt(u, b); }
    A.why = 'camp';
    if (jungle(B)) return;
    A.why = 'hover';
    if (!u.ikQ && u.order && u.order.k === 'attack' && u.order.t.kind === 'minion' && u.atk > .25 && gapOf(u, u.order.t) < u.range && !S.team) return;
    hover(B, shy);
  }
  return { presses: Object.keys(PRESS), think };
};
root.Bots = { Brain, SKILL, LEVELS, spellsFor };
if (typeof module !== 'undefined') module.exports = root.Bots;
})(typeof window !== 'undefined' ? window : globalThis);
