'use strict';
/* Boulder, the earth shaper. Clug's.
   His numbers, cards and rules. champs.js adds him to the cast, its guide at the top says what each part of a block is.
   How he looks is in fx/boulder.js.

     1  the shape of his curved wall, for the rules and the drawing
     2  rules           what his keys do
     3  his numbers and cards */
(root => {
const T = 1 / 60;

/* ---------- 1. the curved wall ---------- */
/* One wall is the zone `bouldercurve`: x, y is its peak, r the radius of the curve, fx the way the peak points,
   fy half its angle and half its half thickness */
const isWall = z => z.k === 'bouldercurve';
const mid = z => [z.x - Math.cos(z.fx) * z.r, z.y - Math.sin(z.fx) * z.r];

/* how far a spot is from a wall (under 0 is inside) and which way is out */
const wallAt = (z, x, y) => {
  const [cx, cy] = mid(z), b = Math.atan2(y - cy, x - cx) - z.fx;
  const a = z.fx + Math.max(-z.fy, Math.min(z.fy, Math.atan2(Math.sin(b), Math.cos(b))));
  const nx = x - (cx + Math.cos(a) * z.r), ny = y - (cy + Math.sin(a) * z.r), d = Math.hypot(nx, ny);
  return { d: d - z.half, nx: d ? nx / d : 1, ny: d ? ny / d : 0 };
};

/* the outline, k times as thick: the outer edge, a round end, the inner edge, a round end */
const curveLine = (z, k = 1) => {
  const [cx, cy] = mid(z), n = Math.max(6, Math.ceil(z.r * z.fy / 14)), m = 8, h = z.half * k, out = [];
  const arc = r => i => { const a = z.fx - z.fy + i / n * 2 * z.fy; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const spine = arc(z.r), outer = arc(z.r + h), inner = arc(Math.max(0, z.r - h));
  const end = (i, a0) => { const [x, y] = spine(i); for (let j = 1; j < m; j++) { const a = a0 + j / m * Math.PI; out.push([x + Math.cos(a) * h, y + Math.sin(a) * h]); } };
  for (let i = 0; i <= n; i++) out.push(outer(i));
  end(n, z.fx + z.fy);
  for (let i = n; i >= 0; i--) out.push(inner(i));
  end(0, z.fx - z.fy + Math.PI);
  return { out, n, m, a: spine(0), b: spine(n) };
};

/* ---------- 2. the rules ---------- */
/* He can have several boulders out: Q bounces all that are in the circle around him (ripe), else it throws a new one, up to qMost at once.
   s.canSelfBounce is true while Q may bounce a boulder. E turns it red (s.red): faster, and it explodes at the first enemy.
   R throws a giant rock at the cursor, the zone `giantrock`. r is its outer circle, half the inner one */
const rules = ({ w, k, aim, cast, beam, zone, hits, cone, damage, stun, lift, slow, show, move, put, march, CL, dist, free, at }) => {
  /* the passive is u.force and u.forceT, like Clobber's combo: both are sent to players and run out by themselves */
  const gain = u => { u.force = Math.min(Math.round(k(u).pMax), (u.force || 0) + 1); u.forceT = k(u).pTime; };
  const gainOn = (u, t) => { if (t.kind === 'champ') gain(u); };
  const quick = u => 1 + (u.force || 0) * k(u).pUp / 100;
  const dm = (u, id, n = id) => { const K = k(u); return K[n + 'Dmg'] + K[n + 'Up'] * (Math.max(1, u.rank[id]) - 1) + K[n + 'Ad'] / 100 * u.ad; };

  /* ----- what a boulder bounces off ----- */
  /* the city and towers by the squares of the map, his walls by their true shape, so it leaves a curve cleanly.
     The squares under his walls are 2, under a tower 1 */
  const hard = (x, y) => {
    const n = w.map.nav, i = Math.floor((x - n.ox) / n.D), j = Math.floor((y - n.oy) / n.D), c = j * n.W + i;
    return i < 0 || j < 0 || i >= n.W || j >= n.H || n.clr[c] < 1 || n.block[c] === 1;
  };
  const GAP = 18;
  const touch = (x, y, gap = GAP) => {
    let best = null;
    for (const z of w.zones) if (isWall(z) && !z.done) { const q = wallAt(z, x, y); if (q.d < gap && (!best || q.d < best.d)) best = Object.assign(q, { z }); }
    return best;
  };
  const wayOut = s => {
    for (let r = 10; r <= 400; r += 10) for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, x = Math.cos(a), y = Math.sin(a);
      if (!hard(s.x + x * r, s.y + y * r) && !touch(s.x + x * r, s.y + y * r)) return { r, x, y };
    }
    return null;
  };
  /* ----- Q, the boulder ----- */
  const inCircle = (u, s) => dist(u, s) < k(u).qRing + s.w;
  /* every boulder he has out, those in his circle, those of them Q can bounce, and how long until Q may bounce again */
  const rocks = u => w.shots.filter(s => s.by === u && s.k === 'boulder' && !s.done && s.len > 0);
  const inside = u => rocks(u).filter(s => inCircle(u, s));
  const ripe = u => inside(u).filter(s => s.canSelfBounce);
  const held = u => Math.max(0, ...rocks(u).map(s => s.hold || 0));
  /* Q's damage from this boulder. Each time it hits the same target again it does less, down to qLeast, whatever it bounced off since.
     s.struck counts its hits on each target by itself, for as long as it rolls.
     One that E made red counts as a new boulder: explode() always deals all of Q's damage */
  const rockDmg = (u, t, s) => { const K = k(u), n = s.struck.get(t) || 0; s.struck.set(t, n + 1); return dm(u, 'q') * (n ? Math.max(K.qLeast / 100, (1 - K.qFall / 100) ** n) : 1); };
  /* a red one does Q's damage and a bonus from E on top, so it is never weaker than a normal one. It explodes where its edge touches the enemy, not around its own middle */
  const explode = (u, s, e) => {
    const K = k(u), r = Math.max(K.eBlast, s.w), d = dist(s, e), q = d ? Math.min(1, s.w / d) : 0, x = s.x + (e.x - s.x) * q, y = s.y + (e.y - s.y) * q; s.done = 1;
    show(u, 'rockblast', { v: 'blast', x, y, r, tint: '#ff3b30' });
    let champ = 0; // a champion in it takes time off E, once for each explosion
    hits(u, x, y, r, t => { if (t.kind === 'champ') champ = 1; damage(u, t, dm(u, 'q') + dm(u, 'e', 'eB'), { spell: 1 }); if (t.dead) return; slow(t, K.eSlow / 100, K.eSlowT); gainOn(u, t); });
    if (champ) u.cd.e = Math.max(0, u.cd.e - K.eBack);
  };
  /* a throw. The page also makes one with this when the server says there is a boulder it missed (see adopt) */
  const far = (s, K) => { s.len = Math.max(s.len, K.qBack); };
  const rock = (u, a, K, more) => beam(u, 'boulder', a, { v: K.qSpeed, w: K.qWide, len: K.qLen, fly: 1, seen: new Set(), struck: new Map(), canSelfBounce: true, sure: true, step: s => rollOn(u, s, K), hit: (t, s) => rockHit(u, t, s), ...more });
  /* one step of a boulder: bounce off his walls, then off the city */
  const rollOn = (u, s, K) => {
    const bounced = () => { s.canSelfBounce = true; s.seen = new Set(); show(u, 'bouncew', { v: 'spark', x: s.x, y: s.y }); };
    if (s.hold > 0) s.hold = Math.max(0, s.hold - T); // until Q can bounce it again
    const look = Math.max(GAP, s.v * T + 6); // a fast one looks further ahead

    /* his own walls: off the true surface. One that rises on top of it pushes it out of the closest side */
    const q = touch(s.x, s.y, look);
    if (q) {
      s.x += q.nx * (look - q.d); s.y += q.ny * (look - q.d);
      const into = s.dx * q.nx + s.dy * q.ny;
      if (into < 0) { s.dx -= 2 * into * q.nx; s.dy -= 2 * into * q.ny; bounced(); far(s, K); crack(u, q.z); }
    }
    /* squeezed between a wall and the city: to the closest open spot, and on from there */
    const out = (hard(s.x, s.y) || (q && touch(s.x, s.y, look)?.d < look - 1)) && wayOut(s);
    if (out) { s.x += out.x * out.r; s.y += out.y * out.r; s.dx = out.x; s.dy = out.y; bounced(); }

    /* the city */
    const dx = s.dx, dy = s.dy, nx = s.x + dx * look, ny = s.y + dy * look;
    if (hard(nx, ny)) {
      const hitX = hard(nx, s.y), hitY = hard(s.x, ny);
      if (hitX) s.dx = -s.dx;
      if (hitY) s.dy = -s.dy;
      if ((!hitX && !hitY) || hard(s.x + s.dx * look, s.y + s.dy * look)) { s.dx = -dx; s.dy = -dy; } // a corner sends it back the way it came
      bounced();
    }
  };
  const rockHit = (u, t, s) => {
    if (CL || s.done) return;
    if (s.red) return explode(u, s, t);
    show(u, 'rockhit', { v: 'none', x: t.x, y: t.y, t }); // its sound
    damage(u, t, rockDmg(u, t, s), { spell: 1 });
    gainOn(u, t);
  };

  /* ----- W, the wall ----- */
  /* a wall blocks the street in circles, 25 units further than the size given to stamp. When one goes, what is left is marked again,
     so it opens nothing under another wall or a tower */
  const lay = () => {
    for (const z of w.zones) if (z.walls && !z.done) for (const q of z.walls) w.stamp(q, 2);
    for (const b of w.units) if (b.kind === 'building' && !b.gone) w.stamp(b, 1);
  };
  const raise = (u, z, time, walls, spots) => {
    zone(u, z.k, z.x, z.y, z.r, time, { walls, fx: z.fx, fy: z.fy, half: z.half, spots, end() { for (const q of walls) w.stamp(q, 0); lay(); } });
    lay();
  };
  /* his boulder hit a wall, which makes it last longer. The last time it can take, the wall is gone at once and everyone around it is hurt and stunned */
  const crack = (u, z) => {
    const K = k(u), most = Math.round(K.wBreak);
    z.hits = (z.hits || 0) + 1;
    if (z.hits < most) { z.d += K.wMore; return show(u, 'wallcrack', { v: 'none', x: z.x, y: z.y, n: z.hits / most, last: z.hits === most - 1 ? 1 : 0 }); } // last: the next one breaks it
    z.done = 1; if (z.end) z.end(); // a wall that only the server made has none on this page
    show(u, 'wallbreak', { v: 'curve', x: z.x, y: z.y, r: z.r, a: z.fx, h: z.fy, half: z.half + K.wBlast, wide: z.half });
    const [cx, cy] = mid(z);
    hits(u, cx, cy, z.r + z.half + K.wBlast, t => {
      if (wallAt(z, t.x, t.y).d > K.wBlast + t.r) return;
      damage(u, t, dm(u, 'w'), { spell: 1 });
      if (!t.dead) { stun(t, K.wStun); gainOn(u, t); }
    });
  };

  return {
    own: '',

    /* ----- what the engine and the page ask about him ----- */
    need(u, q) {
      if (q !== 'q' || ripe(u).length) return '';
      const n = rocks(u).length;
      return inside(u).length ? 'It has to hit a wall first' : n >= Math.round(k(u).qMost) ? `You already have ${n} boulder${n > 1 ? 's' : ''} out` : '';
    },
    again(u, q) { const s = q === 'q' && ripe(u)[0]; return s ? s.len / s.v : 0; },
    /* the page only: the server has a boulder of his that this page never threw */
    adopt: (u, s) => { rock(u, [s.dx, s.dy], k(u), { x: s.x, y: s.y, w: s.w, sid: s.id }); },
    gap: (u, q) => q === 'q' && ripe(u).length ? held(u) : 0,
    rings(u, own) {
      const K = k(u), B = ripe(u)[0] || inside(u)[0], can = q => u.rank[q] && !(u.cd[q] > 0);
      /* his bounce circle: green when Q would bounce a boulder now, gray when it needs a wall or a moment first */
      const out = [{ r: K.qRing, c: !B ? '#4ff0ff' : !B.canSelfBounce || held(u) > 0 ? '#8a90a8' : '#6dff6a' }];
      if (!own) return out;
      if (can('w')) out.push({ r: K.wLen, c: '#c8a86a', soft: 1 });
      if (can('r')) out.push({ r: K.rLen, c: '#ff9d3c', soft: 1 });
      if (can('e')) out.push({ r: K.eDash, c: '#7be0a0', soft: 1 });
      return out;
    },
    tags: u => [u.force > 0 && { a: 'passive', n: u.force, t: u.forceT, of: k(u).pTime }],
    note: u => u.force ? `Momentum ${u.force}` : '',
    speed: (u, v) => v * quick(u),
    tick(u) {
      if (u.swing && !u.dash && !u.cast) u.swing = null;
      if (u.sbuf && u.sbuf.k === 'q' && u.cd.q > .3 && !ripe(u).length) u.sbuf = null; // it rolled out of the circle before he could: do not throw one much later
    },

    /* ----- the keys ----- */
    q(u, c) {
      const K = k(u), a = aim(u, c), again = ripe(u);
      for (const B of again) { // pressed again: toward the cursor
        const x = c.x - B.x, y = c.y - B.y, l = Math.hypot(x, y), g = l > 30 ? [x / l, y / l] : a;
        Object.assign(B, { dx: g[0], dy: g[1], canSelfBounce: false, hold: K.qAgain, seen: new Set() }); far(B, K);
        gain(u); show(u, 'bounces', { v: 'spark', x: B.x, y: B.y });
      }
      if (again.length) { // a flick of the hand for the bounce. Looks only: it never cuts into another ability's move
        if (!u.cast) { if (!u.path) { u.fx = a[0]; u.fy = a[1]; } move(u, 'bounce', .12); }
        return;
      }
      move(u, 'throw', K.qWait);
      show(u, 'pull', { v: 'none', dx: a[0], dy: a[1], d: K.qWait }); // the street behind him comes loose
      cast(u, a, K.qWait, () => { show(u, 'boulderq', { v: 'none' }); rock(u, a, K); });
    },

    w(u, c) {
      const K = k(u), a = aim(u, c), p = at(u, c, K.wLen);
      move(u, 'stomp', K.wWait);
      cast(u, a, K.wWait, () => { // one curve, its peak at the cursor and its ends going away from him
        show(u, 'stamp', { v: 'none' }); // his foot lands
        const z = { k: 'bouldercurve', x: p.x, y: p.y, r: Math.max(1, K.wArc), fx: Math.atan2(a[1], a[0]) + Math.PI, fy: Math.min(360, K.wDeg) * Math.PI / 360, half: Math.max(1, K.wWide / 2) };
        const [cx, cy] = mid(z), way = i => { const b = z.fx + i * z.fy; return { x: cx + Math.cos(b) * z.r, y: cy + Math.sin(b) * z.r }; };
        const N = Math.min(400, Math.ceil(2 * z.r * z.fy / Math.max(8, z.half / 4))) || 1;
        raise(u, z, K.wTime, Array.from({ length: N + 1 }, (_, i) => ({ ...way(i / N * 2 - 1), r: z.half - 25 })), [-1, -.5, .5, 1].map(way));
        if (!CL) hits(u, cx, cy, z.r + z.half + 60, t => { if (wallAt(z, t.x, t.y).d < 60) { put(t, t.x, t.y); gainOn(u, t); } });
        if (!free(u.x, u.y)) put(u, u.x, u.y);
      });
    },

    /* a dash that stops at the cursor, then the swing. The page sends 'aim' while u.swing is set, so it goes where the cursor is at that moment.
       The circle on the street (a part of one under 180 degrees) is drawn by game.js from eLen and eDeg */
    e(u, c) {
      const K = k(u), a = aim(u, c), deg = Math.min(180, K.eDeg);
      const way = () => { const b = u.swing ? aim(u, u.swing) : a; return b[2] > 20 ? b : a; };
      u.swing = { x: c.x, y: c.y }; u.fx = a[0]; u.fy = a[1]; u.path = null;
      if (u.order && u.order.k !== 'attack') u.order = null;
      show(u, 'charge', { v: 'none' });

      const reached = (s, b) => { // any part of the boulder in the swing counts
        const x = s.x - u.x, y = s.y - u.y, d = Math.hypot(x, y), off = Math.abs(Math.atan2(x * b[1] - y * b[0], x * b[0] + y * b[1]));
        return d <= K.eLen + s.w && (d <= s.w || off <= deg * Math.PI / 180 + Math.asin(s.w / d));
      };
      const send = (s, to, b) => { // toward the cursor. With the cursor right on the boulder: straight on
        const x = to.x - s.x, y = to.y - s.y, l = Math.hypot(x, y), [dx, dy] = l > 60 ? [x / l, y / l] : b;
        Object.assign(s, { dx, dy, seen: new Set(), v: K.eFast, len: K.qLen, w: Math.max(s.w, K.eWide), red: 1 });
        gain(u); show(u, 'redden', { v: 'none', x: s.x, y: s.y, r: s.w }); // r: its new size, for the other players. A red one has its own ring, see under() in fx/boulder.js
      };
      const swing = () => {
        const b = way(), to = u.swing || c; u.swing = null; u.fx = b[0]; u.fy = b[1];
        show(u, 'swing', { v: 'cone', dx: b[0], dy: b[1], r: K.eLen, deg, tint: '#ffd23f' });
        let hit = null; // whose hit is heard: a champion before a minion
        cone(u, u.x, u.y, b[0], b[1], K.eLen, deg, t => { if (!hit || (t.kind === 'champ' && hit.kind !== 'champ')) hit = t; damage(u, t, dm(u, 'e'), { spell: 1 }); gainOn(u, t); });
        if (hit && !CL) show(u, 'swinghit', { v: 'none', x: hit.x, y: hit.y, t: hit }); // its sound
        for (const s of w.shots) if (s.by === u && s.k === 'boulder' && reached(s, b)) send(s, to, b);
      };
      u.dash = { dx: a[0], dy: a[1], left: Math.max(1, march(u, a[0], a[1], Math.min(K.eDash, a[2]))), v: K.eSpeed, step() {
        if (u.dash.left > .01) return;
        if (!free(u.x, u.y)) put(u, u.x, u.y);
        move(u, 'sweep', K.eWait);
        cast(u, way(), K.eWait, swing);
        u.cast.step = () => { const b = way(); u.fx = b[0]; u.fy = b[1]; };
      } };
    },

    r(u, c) { // a giant rock at the cursor. Big damage, a knock up and then a stun in the inner circle, less and a slow in the outer one
      const K = k(u), p = at(u, c, K.rLen), inner = Math.max(1, K.rIn), outer = Math.max(inner, K.rOut);
      move(u, 'ult', K.rWait);
      show(u, 'heave', { v: 'none', d: K.rWait, r: inner }); // the street around him comes loose
      cast(u, aim(u, c), K.rWait, () => {
        show(u, 'lob', { v: 'none' });
        zone(u, 'giantrock', p.x, p.y, outer, K.rAir, { lob: 1, half: inner, end() {
          show(u, 'rockland', { v: 'blast', x: p.x, y: p.y, r: inner, tint: '#ff5a2f' });
          show(u, 'thump', { v: 'blast', x: p.x, y: p.y, r: outer, tint: '#c8a86a' });
          if (!CL) hits(u, p.x, p.y, outer, t => {
            const mid = dist(t, p) <= inner + t.r;
            damage(u, t, dm(u, 'r', mid ? 'r' : 'rO'), { spell: 1 });
            if (!t.dead) { if (mid) lift(t, K.rAloft, K.rStun); else slow(t, K.rSlow / 100, K.rSlowT); gainOn(u, t); }
          });
        } });
      });
    },
  };
};

/* ---------- the blocks ---------- */
/* three sliders for one damage number: at rank 1, added per rank, and from attack damage. They start as the numbers in dmg */
const hurts = (id, name, base, up, ad) => ({ [id + 'Dmg']: [`${name} damage at rank 1`, base, ' damage'], [id + 'Up']: [`${name} damage added per rank`, up, ' damage'], [id + 'Ad']: [`${name} damage from attack damage`, ad, '%'] });
/* a number that is counted: whole steps from 1 up */
const count = (name, v, unit) => [name, v, unit, [1, v * 4, 1]];
/* those sliders are in the damage rows of the cards already, so the cards do not list them again */
const inRows = dmg => Object.values(dmg).flatMap(([, , q]) => ['Dmg', 'Up', 'Ad'].map(e => q.kit + e));

const add = put => {
/* ---------- 3. his numbers and cards ---------- */
const dmg = {
  q: ['First hit', [50, 80, 110, 140, 170], { ad: .9, kit: 'q' }],
  w: ['Explosion', [80, 120, 160, 200, 240], { ad: .6, kit: 'w' }],
  e: ['Swing', [45, 70, 95, 120, 145], { ad: .4, kit: 'e' }],
  e2: ['Spiked boulder, on top of Q', [30, 50, 70, 90, 110], { ad: .2, kit: 'eB' }],
  r: ['Inner circle', [225, 340, 455], { ad: .8, kit: 'r' }],
  r2: ['Outer circle', [150, 235, 320], { ad: .6, kit: 'rO' }] };
put('boulder', {
  name: 'Boulder', role: 'Fighter. Keeps boulders bouncing, and drops a giant rock',
  hp: 640, hpG: 105, ad: 62, adG: 3.2, armor: 32, arG: 4.5, as: .62, asG: 2.2, ms: 335, range: 100, body: 58, regen: 5, wind: .2,
  passive: ['Momentum', 'Each time one of his abilities hits an enemy champion, or he bounces or swings his own boulder, he moves faster for a while. This stacks.'],
  q: ['Rolling boulder', 'Throws a boulder that rolls through enemies, bouncing off walls. Press Q while boulders are inside the circle around him to bounce them all toward the cursor, also during the cooldown. Each boulder can be bounced once, and once more after every wall it hits, with a short wait in between. That, and bouncing off his own wall, also lets it roll on for longer. With no boulder in the circle, Q throws another one, up to three at once. Each bounce lets it hit the same enemies again, but the same boulder hurts the same enemy less each time. A new boulder, or one powered up by E, does full damage.'],
  w: ['Rock wall', 'Raises a curved wall of rock at the cursor, curving away from him. It blocks movement and his boulders bounce off it. Each bounce makes it last a second longer. After three of those bounces it explodes, hurting and stunning every enemy around it.'],
  e: ['Dash and swing', 'A short dash that stops at the cursor, then he swings in a full circle around himself, hurting enemies. A boulder it hits grows bigger, with metal spikes, and flies toward the cursor, faster and with its full range again. It still bounces off walls and with Q, and explodes at the first enemy it touches, slowing everyone close by and dealing the damage of Q plus a bonus. It counts as a new boulder, so it does full damage to enemies it already hit. If the explosion hits an enemy champion, E is ready 2 seconds sooner.'],
  r: ['Giant rock', 'Throws a giant rock high into the air at the cursor. When it lands, everyone in the inner circle takes heavy damage, is thrown into the air and is stunned after landing. Everyone in the bigger circle around it takes less damage and is slowed.'],
  cd: { q: [9, 8.5, 8, 7.5, 7], w: [14, 13, 12, 11, 10], e: [11, 10.5, 10, 9.5, 9], r: [100, 85, 70] },
  dmg, quiet: inRows(dmg), make: rules,
  snd: { wind: 'batk', swing: 'bhit' }, plan: ['boots', 'blade', 'vest', 'riot', 'stone', 'runners', 'cutter', 'bright', 'spiked', 'prism', 'opener', 'booth'],
  ai: { q: ['lead', 1200, 700, .3, .8], w: ['at', 600, 0, 0, .5], e: ['at', 520, 0, 0, .5], r: ['at', 900, 0, 0, .6] },
  tuneCd: true, look: { shape: 'dummy', glide: { clip: 'run', t: .4 } },
  kit: {
    ...hurts('q', 'Q', 50, 30, 90),
    qFall: ['Q damage lost each time the same boulder hits the same target again', 50, '%', [0, 100, 5]],
    qLeast: ['Q damage never drops below', 20, '% of the first hit', [0, 100, 5]],
    ...hurts('w', 'W explosion', 80, 40, 60),
    ...hurts('e', 'E swing', 45, 25, 40),
    pUp: ['Passive each', 5, '% move speed'],
    pMax: count('Passive stacks up to', 6, ' times'),
    pTime: ['Passive lasts', 4, ' s'],
    qLen: ['Q range', 2000, ' units'],
    qWide: ['Q boulder radius', 75, ' units'],
    qSpeed: ['Q speed', 700, ''],
    qWait: ['Q wind up', .3, ' s'],
    wLen: ['W cast range', 700, ' units'],
    wArc: ['W curve radius', 210, ' units'],
    wDeg: ['W curve angle', 120, ' degrees'],
    wWide: ['W wall thickness', 80, ' units'],
    wTime: ['W wall lasts', 5, ' s'],
    wMore: ['W wall lasts longer per bounce', 1, ' s'],
    wWait: ['W wind up', .35, ' s'],
    wBreak: count('W wall explodes after Q hits it', 3, ' times'),
    wBlast: ['W explosion reach from the wall', 150, ' units'],
    wStun: ['W explosion stun', 1, ' s'],
    eDash: ['E dash length', 350, ' units'],
    eSpeed: ['E dash speed', 1200, ''],
    eWait: ['E wind up of the swing', .2, ' s'],
    eLen: ['E swing reach', 260, ' units'],
    eDeg: ['E swing to each side (180 is a full circle)', 180, ' degrees'],
    ...hurts('eB', 'E spiked boulder bonus', 30, 20, 20),
    qAgain: ['Q wait before it can be bounced again', 1, ' s'],
    qBack: ['Q range left at least, after his wall or Q again', 2000, ' units'],
    eFast: ['E spiked boulder speed', 1400, ''],
    eWide: ['E spiked boulder radius', 100, ' units'],
    eBlast: ['E spiked boulder explosion reach', 200, ' units'],
    eBack: ['E ready sooner when the explosion hits a champion', 2, ' s'],
    eSlow: ['E spiked boulder explosion slow', 40, '%'],
    eSlowT: ['E spiked boulder explosion slow lasts', 1.5, ' s'],
    qRing: ['Q bounce circle', 150, ' units'],
    qMost: count('Q boulders out at once, at most', 3, ' boulders'),
    ...hurts('r', 'R inner circle', 225, 115, 80),
    ...hurts('rO', 'R outer circle', 150, 85, 60),
    rLen: ['R range', 900, ' units'],
    rWait: ['R wind up', .5, ' s'],
    rAir: ['R time in the air', .7, ' s'],
    rIn: ['R inner circle', 180, ' units'],
    rOut: ['R outer circle', 350, ' units'],
    rAloft: ['R knock up in the inner circle', .5, ' s'],
    rStun: ['R stun after the knock up', 1, ' s'],
    rSlow: ['R slow in the outer circle', 40, '%'],
    rSlowT: ['R slow lasts', 2, ' s'] } });
};

root.Boulder = { add, wallAt, curveLine };
if (typeof module !== 'undefined') module.exports = root.Boulder;
})(typeof window !== 'undefined' ? window : globalThis);
