const { M, MAPS, ok } = require('./lib.js');
const Y = 2130;

const mk = () => {
  const w = M.World(MAPS.city);
  const u = w.join('me', 0, 'eon');
  w.nextWave = 1e9;
  w.set('rules.trickle', 0);
  for (const c of w.camps) c.next = 1e9;
  Object.assign(u, {x:-500,px:-500,y:Y,py:Y});
  w.tick();
  return {w,u};
};

const hurt = (w, u, t) => {
  t.hp = 1;
  t.armor = 0;
  w.shots.push({k:'t',by:u,team:0,x:t.x,y:t.y,f:t,v:9999,n:999,pure:true});
};

const body = (w, u) => {
  const m = w.unit({
    kind: 'minion',
    type: 'melee',
    k: M.MINION.melee,
    team: 1,
    x: u.x + 150,
    y: u.y,
    r: 40,
    max: 1,
    ad: 0,
    range: 60,
    as: 1,
    ms: 0,
    lane: 0,
    pts: [{x:0,y:Y},{x:1,y:Y}],
    i: 1,
    side: 0,
    think: 9e9,
    aggro: 0,
    skip: 0,
    miss: 0
  });
  hurt(w, u, m);
};

/* gold for a kill is all yours at once */
for (const how of ['stands by', 'is dead', 'is far away']) {
  const { w, u } = mk();
  const d = w.hack.dummy(-300, Y, 'clobber');
  w.tick();
  if (how === 'is dead') {
    u.dead = true;
    u.respawn = 9;
  }
  if (how === 'is far away') u.x = u.px = -4000;
  const g = u.gold;
  const s = (u.streak = 3);
  let loot = [];
  let other = 0;
  hurt(w, u, d);
  for (let i = 0; i < 90; i++) {
    w.tick();
    for (const e of w.events) {
      if (e.k === 'loot') loot.push(e);
      if (['toss', 'catch', 'miss'].includes(e.k)) other++;
    }
  }
  ok(
    'a kill pays 300 when the killer ' + how,
    u.gold - g === 300 &&
      loot.length === 1 &&
      loot[0].g === 300 &&
      loot[0].u === u &&
      !w.coins.length &&
      !other &&
      u.streak === s &&
      !u.score.caught &&
      !u.score.missed,
    u.gold - g
  );
}
/* a minion you last hit pays you at once */
{
  const { w, u } = mk();
  const g = u.gold;
  let loot = [];
  let other = 0;
  body(w, u);
  for (let i = 0; i < 90; i++) {
    w.tick();
    for (const e of w.events) {
      if (e.k === 'loot') loot.push(e);
      if (['toss', 'catch', 'miss'].includes(e.k)) other++;
    }
  }
  ok(
    'a last hit pays 21 at once, no coin',
    Math.abs(u.gold - g - 21) < .01 && loot.length === 1 && loot[0].m && !other && !w.coins.length,
    u.gold - g
  );
}

/* minions that die near you, killed by someone else, throw you a coin */
const ally = w => {
  const a = w.join('ally', 0, 'eon');
  Object.assign(a, {x:-6000,px:-6000,y:Y,py:Y});
  return a;
};

const mob = (w, u, by, dx = 150) => {
  const m = w.unit({
    kind: 'minion',
    type: 'melee',
    k: M.MINION.melee,
    team: 1,
    x: u.x + dx,
    y: u.y,
    r: 40,
    max: 1,
    ad: 0,
    range: 60,
    as: 1,
    ms: 0,
    lane: 0,
    pts: [{x:0,y:Y},{x:1,y:Y}],
    i: 1,
    side: 0,
    think: 9e9,
    aggro: 0,
    skip: 0,
    miss: 0
  });
  hurt(w, by, m);
  return m;
};

for (const [f, want] of [[1.4,1],[1.6,0]]) {
  const { w, u } = mk();
  const a = ally(w);
  w.tick();
  const d = f * u.range + u.r + 40;
  let toss = 0;
  mob(w, u, a, d);
  for (let i = 0; i < 20; i++) {
    w.tick();
    for (const e of w.events) if (e.k === 'toss' && e.c.own === u) toss++;
  }
  ok(`a minion ${f} times your range away ${want ? 'throws' : 'does not throw'} a coin`, toss === want, toss);
}
/* six at once all land together, in one circle */
{
  const { w, u } = mk();
  const a = ally(w);
  w.tick();
  const g = u.gold;

  for (let i = 0; i < 6; i++) mob(w, u, a, 150 + i * 10);

  let lands = [];
  let spots = new Set();
  for (let i = 0; i < 40; i++) {
    w.tick();
    for (const e of w.events) {
      if (e.k === 'toss') spots.add(Math.round(e.c.x) + ',' + Math.round(e.c.y));
    }
  }

  const c = w.coins.find(q => !q.ride);
  Object.assign(u, {x:c.x,px:c.x,y:c.y,py:c.y,order:null,path:null});
  for (let i = 0; i < 120; i++) {
    w.tick();
    for (const e of w.events) if (e.k === 'catch' || e.k === 'miss') lands.push(e);
  }

  ok(
    'six minions at once land on one spot as one catch',
    spots.size === 1 && lands.length === 1 && lands[0].k === 'catch' && Math.abs(u.gold - g - 6 * 21) < .01,
    spots.size,
    lands.length,
    (u.gold - g).toFixed(1)
  );
}
/* with joining off they stagger */
{
  const { w, u } = mk();
  const a = ally(w);
  w.set('rules.gold.join', 0);
  w.tick();
  for (let i = 0; i < 3; i++) mob(w, u, a, 150);
  w.tick();
  w.tick();
  const L = w.coins
    .filter(q => q.own === u)
    .map(q => q.fly - q.t)
    .sort((x, y) => x - y);
  ok(
    'with joining off, three land one after another',
    L.length === 3 && L[1] - L[0] > .7 && L[2] - L[1] > .7,
    L.map(x => x.toFixed(2)).join(' ')
  );
}
/* a monster's gold is split evenly by the whole team that killed it, near or far, with nothing to catch */
for (const type of ['wolf', 'dragon']) {
  const { w, u } = mk();
  const a = ally(w);
  const f = w.join('far', 0, 'eon');
  const e = w.join('foe', 1, 'eon');
  Object.assign(f, {x:-6200,px:-6200,y:0,py:0});
  for (const c of w.camps) if (c.def.of.includes(type) || (type === 'dragon' && c.type === 'pit')) c.next = 0;
  w.tick();
  const t = w.units.find(q => q.type === type && !q.dead);
  const g = [u, a, f, e].map(q => q.gold);
  const L = [];
  let coins = 0;
  if (!t) {
    ok('a ' + type + ' is there', false);
    continue;
  }
  hurt(w, u, t);
  for (let i = 0; i < 60; i++) {
    w.tick();
    coins += w.coins.length;
    for (const q of w.events) if (q.k === 'loot') L.push(q);
  }

  const want = M.MONSTER ? M.MONSTER[type].gold / 3 : t.k.gold / 3;
  const got = [u, a, f, e].map((q, i) => q.gold - g[i]);
  ok(
    `a ${type} pays each of the three ${want.toFixed(1)}, the other team nothing`,
    got.slice(0, 3).every(v => Math.abs(v - want) < .01) && !got[3] && L.length === 3 && !coins,
    got.map(v => v.toFixed(1)).join(' ')
  );
}

/* a shared lane: a minion pays one of the two. Real basic attacks, then a hit by nobody's champion finishes it */
{
  const play = (hits, { key = 'eon', killer = null, alone = 0, claim = 1 } = {}) => {
    const w = M.World(MAPS.city), a = w.join('a', 0, key), b = w.join('b', 0, key);
    w.nextWave = 1e9;
    w.set('rules.trickle', 0);
    w.set('rules.gold.claim', claim);
    for (const c of w.camps) c.next = 1e9;
    const put = (u, x, y) => Object.assign(u, { x, px: x, y, py: y, order: null, path: null });
    put(a, -500, Y - 30);
    put(b, alone ? -6000 : -500, Y + 30);
    w.tick();
    const m = w.unit({ kind: 'minion', type: 'melee', k: M.MINION.melee, team: 1, x: -380, y: Y, r: 40, max: 9999, ad: 0, range: 60, as: 1, ms: 0, lane: 0, pts: [{ x: 0, y: Y }, { x: 1, y: Y }], i: 1, side: 0, think: 9e9, aggro: 0, skip: 0, miss: 0 });
    w.tick();
    const us = { a, b }, g = [a.gold, b.gold], got = { a: 0, b: 0 };
    for (const who of hits) {
      const u = us[who], was = m.hp;
      u.atk = 0;
      w.send(who, { k: 'attack', id: m.id });
      for (let i = 0; i < 90 && m.hp === was; i++) w.tick();
      w.send(who, { k: 'stop' });
      ok(`${key} ${who} hits it`, m.hp < was);
    }
    m.hp = 1;
    w.shots.push({ k: 't', by: us[killer] || null, team: 0, x: m.x, y: m.y, f: m, v: 9999, n: 999, pure: true });
    for (let i = 0; i < 90; i++) {
      w.tick();
      for (const e of w.events) if (e.k === 'toss') got[e.c.own === a ? 'a' : 'b']++;
      for (const c of w.coins) if (!c.ride) put(c.own, c.x, c.y); // both would catch whatever is theirs
    }
    return { gold: [a.gold - g[0], b.gold - g[1]].map(v => Math.round(v * 10) / 10).join(' '), coins: got.a + ' ' + got.b };
  };
  const say = (name, r, gold, coins) => ok(name, r.gold === gold && r.coins === coins, r.gold, '|', r.coins);
  say('shared lane: only the one who attacked it gets the coin, all of it', play('a'), '21 0', '1 0');
  say('both attacked: the last one to attack', play('ab'), '0 21', '0 1');
  say('nobody attacked: nobody gets it', play(''), '0 0', '0 0');
  say('a last hit is all there is, the other one gets no coin for having attacked', play('a', { killer: 'b' }), '0 21', '0 0');
  say('alone in a lane nothing changed: a coin without an attack', play('', { alone: 1 }), '21 0', '1 0');
  say('switched off: a coin each, as before', play('', { claim: 0 }), '14.7 14.7', '1 1');
  for (const key of ['gimbal', 'snorkel', 'clobber', 'nue', 'crow']) say(key + ' claims with a basic attack', play('a', { key }), '21 0', '1 0');
}
