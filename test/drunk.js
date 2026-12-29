/* Drunk: Tipsy, the heal, the drink for an ally, the kick and the ropes */
const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;
/* kind: 1 gives her the ropes for R instead of the poison */
const mk = (x = 0, kind) => {
  const w = M.World(MAPS.city);
  w.rules.firstWave = w.nextWave = 1e9;
  for (const c of w.camps) c.next = 1e9;
  for (const q of w.units) if (q.kind === 'building') q.range = 0;
  const u = w.join('me', 0, 'drunk');
  if (kind) w.set('CHAMPS.drunk.kit.rKind', kind);
  const ev = [];
  w.tool(u, { a: 'level', n: 18 });
  u.x = u.px = -500;
  u.y = u.py = Y;
  const d = w.hack.dummy(x, Y, 'eon');
  d.post = { x, y: Y };
  d.max = d.hp = 9e4;
  const pal = (x, y = Y) => {
    const a = w.addBot(0, 'clobber', { mode: 'still', level: 10, x, y });
    a.hp = 400;
    a.def = { ...a.def, regen: 0 };
    return a;
  };
  const t = { w, u, d, ev, pal, K: u.def.kit, s: c => w.send('me', c), go(s) { for (let i = 0; i < Math.round(s * 60); i++) { w.tick(); for (const e of w.events) if (e.s) ev.push(e.s); } } };
  t.go(.05);
  return t;
};
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

{
  const t = mk(-250), a = t.pal(-300), b = t.pal(-50), v0 = t.w.speed(t.u), hp = t.d.hp;
  t.s({ k: 'q', x: 0, y: Y });
  t.go(1.8); // before it can come back off a wall
  ok('Q goes through allies and enemies and heals every ally once', a.hp > 450 && b.hp > 450 && t.ev.filter(s => s === 'drunkheal').length === 2, a.hp | 0, b.hp | 0);
  ok('it hurts an enemy once and slows them a little', t.d.hp < hp && t.ev.filter(s => s === 'drunksting').length === 1, hp - t.d.hp | 0);
  ok('two heals and a hit, three stacks of Tipsy, faster', t.u.force === 3 && t.w.speed(t.u) > v0 * 1.05, v0 | 0, t.w.speed(t.u) | 0);
  t.go(4.1);
  ok('Tipsy wears off', !t.u.force && Math.abs(t.w.speed(t.u) - v0) < 1);
}
{
  const t = mk(600), a = t.pal(-200), v = t.w.speed(a), r = t.w.rate(a);
  t.s({ k: 'w', x: 200, y: Y + 500 });
  t.go(.3);
  ok('W needs a champion at the cursor', !t.u.cd.w);
  t.s({ k: 'w', x: 600, y: Y });
  t.go(.3);
  ok('and in range', !t.u.cd.w);
  t.s({ k: 'w', x: -200, y: Y });
  t.go(.3);
  ok('W: shield, move speed and attack speed', a.shield > 60 && t.w.speed(a) > v * 1.1 && Math.abs(t.w.rate(a) / r - 1 - t.K.wAs / 100) < .01, a.shield | 0);
  t.go(t.K.wTime);
  ok('then a hangover', a.slow > 0 && t.w.speed(a) < v * .8 && Math.abs(t.w.rate(a) - r) < .01, t.w.speed(a) | 0, v | 0);
  t.go(t.K.wSick + .1);
  ok('that ends too', !a.slow && Math.abs(t.w.speed(a) - v) < 1);
}
{
  const t = mk(-100), a = t.pal(-300), v = t.w.speed(t.d), r = t.w.rate(t.d), hp = t.d.hp;
  t.s({ k: 'w', x: -80, y: Y });
  t.go(.3);
  ok('W on an enemy: a little slower on foot and in attacks', Math.abs(t.w.speed(t.d) / v - 1 + t.K.wFoeMs / 100) < .02 && Math.abs(t.w.rate(t.d) / r - 1 + t.K.wFoeAs / 100) < .01, t.w.speed(t.d) / v, t.w.rate(t.d) / r);
  ok('no damage, no Tipsy, and nothing for the friend beside them', t.d.hp === hp && !t.u.force && !(t.d.shield > 0) && !(a.shield > 0) && t.u.cd.w > 0);
  t.go(t.K.wFoeT);
  ok('and it ends', Math.abs(t.w.speed(t.d) - v) < 1 && Math.abs(t.w.rate(t.d) - r) < .01);
}
for (const how of ['cursor', 'Alt']) {
  const t = mk(300), a = t.pal(-380), v = t.w.speed(t.u), r = t.w.rate(t.u);
  t.s(how === 'Alt' ? { k: 'w', x: 300, y: Y, id: t.u.id } : { k: 'w', x: -500, y: Y });
  t.go(.3);
  ok('W on herself, ' + how, t.u.shield > 60 && t.w.speed(t.u) > v * 1.1 && t.w.rate(t.u) > r * 1.3 && !(a.shield > 0) && !(t.d.slow > 0));
  t.go(t.K.wTime);
  ok('and the hangover is hers', t.u.slow > 0 && !(t.u.pep > 0));
}
{
  const t = mk(-300), v = t.w.speed(t.d);
  t.s({ k: 'q', x: 0, y: Y });
  t.go(.75);
  ok('the slow of Q', Math.abs(t.w.speed(t.d) / v - 1 + t.K.qSlow / 100) < .02, t.w.speed(t.d) / v);
  t.go(1.8);
  ok('ends too', Math.abs(t.w.speed(t.d) - v) < 1);
}
{
  const t = mk(-300), hp = t.d.hp, x = t.d.x;
  t.s({ k: 'e', x: 0, y: Y });
  t.go(.7);
  ok('E hurts, sends them flying and counts for Tipsy', t.d.hp < hp && Math.abs(t.d.x - x - t.K.ePush) < 12 && t.u.force === 1, t.d.x - x | 0);
  const s = mk(-300);
  s.d.y = s.d.py = Y + 200;
  s.go(.02);
  s.s({ k: 'e', x: 0, y: Y });
  s.go(.5);
  ok('it is narrow', s.d.hp === s.d.max);
}
/* E twice: the pull. Both end in a short stun */
{
  const minion = (t, x, team = 1) => t.w.unit({ kind: 'minion', type: 'melee', k: M.MINION.melee, team, x, y: Y, px: x, py: Y, r: 40, max: 9e4, hp: 9e4, ad: 0, range: 60, as: 1, ms: 0, lane: 0, pts: [{ x: 0, y: Y }, { x: 1, y: Y }], i: 1, side: 0, think: 9e9, aggro: 0, skip: 0, miss: 0 });
  const t = mk(-300), x = t.d.x, e = () => t.s({ k: 'e', x: 0, y: Y });
  let first = 0, last = 0;
  e();
  for (let i = 0; i < 46; i++) { t.go(1 / 60); if (t.d.knock || t.d.stun > 0) { first ||= t.w.t; last = t.w.t; } }
  ok('a short stun after the push, all of it under a second like Milio\'s', last - first > t.K.eStun + .2 && last - first < 1, last - first);
  const was = t.d.x, tipsy = t.u.force;
  ok('E can be pressed again for a while', t.w.again(t.u, 'e') > 0 && t.u.cd.e > 0, t.w.again(t.u, 'e'));
  e();
  t.go(.6);
  ok('and pulls them back to her, stunned at the end', Math.abs(was - t.d.x - t.K.ePull) < 15 && t.d.stun > 0 && t.ev.includes('drunkreeled'), was - t.d.x | 0, t.d.stun);
  ok('push and pull each count for Tipsy', tipsy === 1 && t.u.force === 2, tipsy, t.u.force);
  t.go(.5);
  ok('that ends, and there is no third press', !(t.d.stun > 0) && !(t.w.again(t.u, 'e') > 0) && t.u.cd.e > 0);

  const q = mk(-300), at = [];
  q.s({ k: 'e', x: 0, y: Y });
  q.go(.03);
  q.s({ k: 'e', x: 0, y: Y }); // twice at once: during the wind up
  for (let i = 0; i < 40; i++) { q.w.tick(); for (const v of q.w.events) if (v.s === 'drunkreeled') at.push(q.w.t); }
  ok('pressed twice at once it pulls without waiting for her stumble, and stops short of her', at.length === 1 && at[0] < .5 && far(q.u, q.d) >= q.K.eGap - 5, at[0], far(q.u, q.d) | 0);

  const n = mk(400);
  n.s({ k: 'e', x: 0, y: Y });
  n.go(.03);
  n.s({ k: 'e', x: 0, y: Y });
  n.go(1);
  ok('a kick that hits nobody has no pull', !(n.w.again(n.u, 'e') > 0) && !n.ev.includes('drunkhook') && n.u.sbuf == null);

  const g = mk(-300);
  g.s({ k: 'e', x: 0, y: Y });
  g.go(.5);
  ok('there is still time to press it again', g.w.again(g.u, 'e') > 0);
  g.d.x = g.d.px = 1100;
  g.d.post = { x: 1100, y: Y };
  g.s({ k: 'e', x: 0, y: Y });
  g.go(.4);
  ok('nor is somebody who got far away pulled', g.d.x > 1050 && !g.ev.includes('drunkhook'));
  g.go(1.5);
  ok('the time to press it again runs out', !(g.w.again(g.u, 'e') > 0));

  const l = mk(400), lm = minion(l, -200);
  l.s({ k: 'e', x: 0, y: Y });
  l.go(.5);
  l.s({ k: 'e', x: 0, y: Y });
  l.go(.5);
  ok('a minion pushed and pulled gives no Tipsy', l.ev.includes('drunkreeled') && !l.u.force && !!lm, l.u.force);

  const m = mk(-350), k = minion(m, -200), mate = minion(m, -100, 0);
  m.d.def = { ...m.d.def, armor: k.k.armor || 0 };
  m.go(.05);
  const h = k.hp, H = m.d.hp;
  m.s({ k: 'q', x: 0, y: Y });
  m.go(1.8);
  ok('Q hurts enemy minions too, once, without a slow or Tipsy for them', h - k.hp > 20 && !(k.slow > 0) && m.u.force === 1 && mate.hp === mate.max && H > m.d.hp, h - k.hp, H - m.d.hp);
}
{
  const t = mk(-300), hp = t.d.hp;
  t.s({ k: 'attack', id: t.d.id });
  t.go(2);
  ok('basic attacks hurt, but never make her tipsy', t.d.hp < hp && !t.u.force, hp - t.d.hp | 0);
}
{
  const t = mk(900, 1);
  t.s({ k: 'r', x: 0, y: Y });
  t.go(.5);
  ok('R needs an enemy champion near her', !t.u.cd.r);
  const q = mk(-150, 1), v = q.w.speed(q.d);
  q.s({ k: 'r', x: 0, y: Y });
  q.go(.5);
  const hp = q.d.hp;
  ok('R ties and slows', q.u.tied.length === 1 && q.w.speed(q.d) < v * .7 && hp > q.d.max - 1);
  q.s({ k: 'move', x: -600, y: Y });
  q.go(1);
  ok('she can walk meanwhile', q.u.x < -560);
  q.go(1.3);
  ok('then yanks them in and hurts them', q.d.hp < hp && far(q.u, q.d) < q.K.rGap + 25 && !q.u.tied, far(q.u, q.d) | 0);
  const s = mk(-150, 1);
  s.s({ k: 'r', x: 0, y: Y });
  s.go(.5);
  s.d.x = s.d.px = 600;
  s.go(2.2);
  ok('far enough away the rope breaks', s.d.hp === s.d.max && s.ev.includes('drunksnap') && !s.ev.includes('drunkyank'));
}
{
  const t = mk(-150), seen = new Set();
  t.w.leave(t.d);
  const b = t.w.addBot(0, 'drunk', { mode: 'fight', level: 18, x: -400, y: Y }), a = t.pal(-600);
  const foe = t.w.hack.dummy(-100, Y, 'eon');
  foe.post = { x: -100, y: Y };
  foe.max = foe.hp = 9e4;
  for (let i = 0; i < 60 * 40; i++) {
    a.hp = Math.min(a.hp, 500);
    if (!foe.knock) foe.x = foe.px = -100; // her kick throws them out of reach of the rest
    t.w.tick();
    for (const e of t.w.events) if (e.k === 'spell' && e.u === b) seen.add(e.s);
  }
  ok('a bot uses all four', seen.size === 4, [...seen].join(''));
}
{
  const t = mk(-150, 1), at = {};
  const go = s => { for (let i = 0; i < Math.round(s * 60); i++) { t.w.tick(); for (const e of t.w.events) if (e.k === 'move' || e.s === 'drunkyank') (at[e.s] ||= []).push(t.w.t); } };
  t.s({ k: 'r', x: 0, y: Y });
  go(2.6);
  const lead = at.drunkyank?.[0] - at.pull?.[0];
  ok('she hauls once, just before the ropes come in', at.pull?.length === 1 && lead > .2 && lead < .35, lead);
  const glb = require('fs').readFileSync(require('path').join(__dirname, '../public/assets/drunk.glb'));
  const clips = JSON.parse(glb.slice(20, 20 + glb.readUInt32LE(12))).animations.map(a => a.name);
  const want = ['attack', 'attack2', 'q', 'w', 'e', 'ult', 'pull'], { events } = require('../public/assets/drunk.json');
  ok('her model has every move, and each says when it hits', want.every(k => clips.includes(k) && events[k] > 0), want.filter(k => !clips.includes(k)).join(' '));
}

/* the R she starts with: poison */
{
  const t = mk(-150), far0 = { x: 1200, y: Y };
  t.s({ k: 'r', x: 0, y: Y });
  t.go(1.2);
  const early = t.d.max - t.d.hp;
  ok('the poison starts, without ropes', early > 0 && t.ev.includes('drunkpoison') && !t.ev.includes('drunktie'), early);
  ok('it counts once for Tipsy', t.u.force === 1, t.u.force);
  Object.assign(t.d, { x: far0.x, px: far0.x });
  t.d.post = far0;
  t.go(4);
  const mid = t.d.max - t.d.hp;
  ok('running away does not end it', mid > early * 2, mid);
  t.go(6);
  const all = t.d.max - t.d.hp;
  t.go(2);
  ok('it ends after its time, and nobody is yanked', all > mid && t.d.max - t.d.hp <= all && !t.ev.includes('drunkyank') && t.d.x > 1100, all);
}
{
  const t = mk(-150);
  t.d.def = { ...t.d.def, regen: 0 };
  t.d.hp = 40;
  t.s({ k: 'r', x: 0, y: Y });
  t.go(5);
  ok('it does not kill', !t.d.dead && t.d.hp >= 1 && t.d.hp < 40, t.d.hp);
  const T = globalThis.Tips || require('../public/tips.js'), card = T.get(t.u, 'r', () => 100);
  ok('the card is about the poison', /poison/.test(card.text) && card.rows.some(r => r.kit === 'rLast') && !card.rows.some(r => r.kit === 'rSlow' || r.id === 'r'));
  t.w.set('CHAMPS.drunk.kit.rKind', 1);
  const back = T.get(t.u, 'r', () => 100);
  ok('and about the ropes once she has them', /rope/.test(back.text) && back.rows.some(r => r.kit === 'rSlow') && !back.rows.some(r => r.kit === 'rLast' || r.id === 'r2'));
}

/* Q off a wall: turned the way Boulder's Q is, once, and it heals again after that */
{
  const t = mk(2000), u = t.u, w = t.w, a = t.pal(-500);
  const n = w.map.nav, open = (x, y) => { const i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D), c = j * n.W + i; return i >= 0 && j >= 0 && i < n.W && j < n.H && n.clr[c] >= 1 && !n.block[c]; };
  /* a spot with a wall 300 to 450 above it, met head on, and open street under it */
  const reach = (x, y, dy) => { let d = 0; while (d < 1000 && open(x, y + dy * d)) d += 5; return d; };
  let P = null;
  for (let x = -1500; x < 1500 && !P; x += 20) for (let y = Y - 600; y < Y + 600 && !P; y += 20) { const up = reach(x, y, -1); if (up > 300 && up < 450 && reach(x, y, 1) > 60 && w.nav.walkable(x, y) && [-40, 40].every(o => Math.abs(reach(x + o, y, -1) - up) < 11)) P = { x, y, up }; }
  const go = kit => {
    if (kit) for (const k in kit) w.set('CHAMPS.drunk.kit.' + k, kit[k]);
    Object.assign(u, { x: P.x, y: P.y, px: P.x, py: P.y, force: 0 });
    u.cd.q = 0;
    Object.assign(a, { x: P.x, y: P.y - 170, px: P.x, py: P.y - 170, hp: 300 });
    a.post = { x: a.x, y: a.y };
    const o = { turns: 0, heals: 0, own: 0, t: 0, inside: 0 };
    w.send('me', { k: 'q', x: P.x, y: P.y - 300 });
    for (let i = 0; i < 60 * 4; i++) {
      w.tick();
      for (const e of w.events) { if (e.s === 'drunkheal') e.t === u ? o.own++ : o.heals++; if (e.s === 'drunkbounce') o.turns++; }
      const s = w.shots.find(s => s.k === 'booze');
      if (!s) continue;
      o.t += 1 / 60;
      o.end = s;
      if (!open(s.x, s.y)) o.inside++;
    }
    return o;
  };
  ok('there is a wall to try it on', !!P, JSON.stringify(P));
  const o = go();
  ok('Q bounces off a wall once and comes back', o.turns === 1 && o.end.dy === 1 && o.end.dx === 0 && !o.inside, o.turns);
  ok('and heals the same friend again', o.heals === 2, o.heals);
  ok('it heals her when it comes back, not when she throws it', o.own === 1, o.own);
  ok('the bounce does not make it reach further', Math.abs(o.t - t.K.qLen / t.K.qFast) < .06 || !open(o.end.x, o.end.y + 40), o.t);
  const none = go({ qBank: 0 });
  ok('without a bounce it ends at the wall', none.turns === 0 && none.heals === 1 && none.own === 0 && none.t < P.up / t.K.qFast, none.t);
}
